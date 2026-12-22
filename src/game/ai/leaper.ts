// Häscher: umkreist den Spieler, duckt sich – und setzt in gerader Bahn dorthin, wo der eben noch
// stand (S_LEAP), über Glut und halbe Etagen hinweg. Was von der Brut im Weg steht, reißt er um.
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { clamp, rand } from '../../core/util';
import { DASH_STEP, DUST, PLAYER_R, S_CHASE, S_DOWN, S_DYING, S_LEAP, S_RECOVER, S_SPAWN, S_WINDUP } from '../common';
import { tmpDir } from './common';

/** Tempo und größte Weite seines Satzes */
const LEAP_SPEED = 13,
  LEAP_MAX = 6.5;
/** Was in seiner Bahn steht, reißt er um – und verfehlt er den Spieler, steckt es diesen Schlag ein */
const BUMP_DMG = 3,
  BUMP_PUSH = 6.5;

export class Leaper {
  constructor(private readonly g: Game) {}

  /**
   * Häscher: schleicht auf Sprungweite um den Spieler, duckt sich – und springt ihn in gerader
   * Linie an. Wer rechtzeitig zur Seite tritt, an dem fliegt er vorbei; wer springt, durch den
   * hindurch. Schreibt die Wunschbewegung nach tmpDir.
   */
  step(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, level: boolean, fast: boolean): void {
    const g = this.g;
    const A = g.arena;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    if (e.state === S_CHASE) {
      // zu Fuß muss er um die Glut herum – sein Satz aber trägt darüber hinweg
      const clear = see || (A.hasLava && dist < d.reach && A.los(e.x, e.z, g.x, g.z, A.solid));
      if (!see || dist > 5.5) {
        tmpDir.x = nx * spd;
        tmpDir.z = nz * spd;
      } else {
        // umkreist ihn und hält dabei Abstand
        const side = Math.sin(e.anim * 0.3 + e.seed) > 0 ? 1 : -1;
        const pull = clamp((dist - 3.6) * 0.6, -0.8, 0.8);
        tmpDir.x = (ux * pull - uz * side * 0.75) * spd;
        tmpDir.z = (uz * pull + ux * side * 0.75) * spd;
      }
      if (clear && level && e.cool <= 0 && dist < d.reach && dist > 1 && !g.dead) {
        e.state = S_WINDUP;
        e.t = 0;
        g.sfx.leapWarn(g.volAt(e.x, e.z));
      }
      return;
    }
    if (e.state === S_WINDUP) {
      if (e.t < d.windup * (fast ? 0.7 : 1)) return;
      // der Satz geht dorthin, wo der Spieler jetzt steht – und ein Stück darüber hinaus
      e.leapX = ux;
      e.leapZ = uz;
      let far = Math.min(dist + 1.3, LEAP_MAX);
      // über die Glut hinweg, aber nie mitten hinein: dann lieber kürzer
      if (A.hasLava) while (far > 1 && A.inLava(e.x + ux * far, e.z + uz * far)) far -= 0.5;
      e.leapD = e.leapT = far / LEAP_SPEED;
      e.struck = false;
      e.swept = null;
      e.state = S_LEAP;
      e.t = 0;
      g.sfx.leap(g.volAt(e.x, e.z));
      g.parts.burst(e.x, e.y + 0.08, e.z, 6, DUST, 2, 0.4, 0.05, 2, 0.2);
      return;
    }
    if (e.state === S_LEAP) {
      // in kleinen Schritten, damit der Satz nicht durch eine Mauer schlägt
      let left = LEAP_SPEED * Math.min(dt, e.leapT);
      e.leapT -= dt;
      const r = d.radius * 0.8;
      let bumped = false;
      while (left > 0 && !bumped) {
        const s = Math.min(0.2, left);
        const x0 = e.x,
          z0 = e.z;
        // der Satz trägt über die Glut und eine halbe Etage hinauf
        if (A.hasHeights) A.moveStep(e, e.leapX * s, e.leapZ * s, r, DASH_STEP);
        else A.move(e, e.leapX * s, e.leapZ * s, r);
        // eine Ecke streifen bremst ihn nicht – erst eine Mauer, an der es nicht weitergeht
        bumped = Math.hypot(e.x - x0, e.z - z0) < s * 0.4;
        left -= s;
      }
      if (A.hasHeights) {
        e.y = Math.max(e.y, A.groundBox(e.x, e.z, r));
        e.vy = 0;
      }
      e.vx = e.vz = 0;
      // trifft, wen er im Flug streift – ein Mal
      if (!e.struck && !g.dead && Math.hypot(g.x - e.x, g.z - e.z) < d.radius + PLAYER_R + 0.22 && Math.abs(e.y - g.y) < 0.9) {
        e.struck = true;
        g.hurt(d.damage, e.x - e.leapX * 0.5, e.z - e.leapZ * 0.5, e.type);
      }
      this.plough(e);
      if (e.leapT <= 0 || bumped) {
        // gelandet: er schlittert aus und braucht einen Moment
        this.crash(e);
        e.leapT = 0;
        e.state = S_RECOVER;
        e.t = 0;
        e.vx = e.leapX * 2.5;
        e.vz = e.leapZ * 2.5;
        e.cool = rand(1.6, 2.4) * (fast ? 0.7 : 1);
        g.parts.burst(e.x, e.y + 0.08, e.z, 8, DUST, 2.2, 0.4, 0.05, 2, 0.2);
      }
      return;
    }
    if (e.t >= d.recover) e.state = S_CHASE;
  }

  /**
   * Der Häscher im Satz reißt um, was in seiner Bahn steht: es fliegt zur Seite. Ob es dabei auch
   * einen Schlag einsteckt, entscheidet sich bei der Landung (siehe crash).
   */
  private plough(e: Enemy): void {
    const g = this.g;
    const d = e.def;
    for (const o of g.enemies) {
      if (o === e || o.jolt > 0 || o.state === S_DYING || o.state === S_SPAWN || o.state === S_DOWN || o.type === 'lord' || o.type === 'wraith' || o.def.fly > 0.3) continue;
      if (Math.abs(o.y - e.y) > 0.9) continue;
      const bx = o.x - e.x,
        bz = o.z - e.z;
      if (Math.hypot(bx, bz) > d.radius + o.def.radius + 0.12) continue;
      o.jolt = 0.9;
      // zur Seite weg – auf die Seite, auf der es ohnehin stand
      const side = bz * e.leapX - bx * e.leapZ >= 0 ? 1 : -1;
      const push = BUMP_PUSH * Math.min(1, o.def.knock / 3);
      o.kx += (e.leapX * 0.45 - e.leapZ * side * 0.9) * push;
      o.kz += (e.leapZ * 0.45 + e.leapX * side * 0.9) * push;
      g.parts.burst(o.x, o.y + 0.08, o.z, 4, DUST, 2, 0.4, 0.05, 2, 0.2);
      g.sfx.bump(g.volAt(o.x, o.z));
      (e.swept ??= []).push(o);
    }
  }

  /**
   * Der Häscher landet. Hat er den Spieler verfehlt, war der Satz ein Eigentor: alles, was er dabei
   * umgerissen hat, steckt einen Schlag ein (ein Schild zerspringt stattdessen). Wer ausweicht,
   * lässt die Brut die Arbeit tun.
   */
  private crash(e: Enemy): void {
    const g = this.g;
    const swept = e.swept;
    e.swept = null;
    if (!swept || e.struck || g.dead) return;
    let felled = false;
    for (const o of swept) {
      if (o.state === S_DYING || o.gone) continue;
      const hy = o.y + o.def.fly + o.def.h * 0.5;
      g.parts.burst(o.x, hy, o.z, 7, o.def.gore, 2.8, 0.5, 0.055, 1.4);
      if (o.ward > 0) {
        o.ward = 0;
        o.wardFlash = 1;
        g.sfx.shatter();
        continue;
      }
      o.hp -= BUMP_DMG;
      o.flash = 1;
      if (o.hp <= 0) {
        g.brood.ownGoal(o);
        felled = true;
      }
    }
    if (felled) g.learn('satz');
  }
}
