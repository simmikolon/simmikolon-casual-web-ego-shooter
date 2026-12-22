// Feuerteufel: hält Abstand, holt über dem Kopf aus und wirft einen Feuerball. Der verbrennt auch
// die Brut, die ihm in die Bahn läuft (scorch).
//
// Geflogen und gezeichnet wird der Feuerball mit den übrigen Geschossen der Brut (ai/shots.ts); dort wird
// FIREBALL gelesen.
import type { Enemy, Shot } from '../entities';
import type { Game } from '../game';
import { rand } from '../../core/util';
import { S_CHASE, S_RECOVER, S_WINDUP } from '../common';
import { BLAZE, MARKS } from '../data/enemies';
import { ALB_SHOWN } from './alb';
import { tmpDir } from './common';

/** Feuerball: die Art des Geschosses (Shot.kind) */
export const FIREBALL = 8;
/**
 * Bis hierhin rückt er heran, ab hier weicht er zurück; so hoch über seinen Füßen
 * verlässt der Feuerball die Hand – und so viel vom Weg des Spielers hält er mindestens und
 * höchstens vor (der Anteil wird bei jedem Wurf neu gewürfelt: mal fast dorthin, wo man steht, mal
 * dorthin, wo man ankäme – wer den Ball kommen sieht und die Richtung wechselt, entgeht ihm immer).
 */
const PYRO_FAR = 8.5,
  PYRO_NEAR = 3.4,
  PYRO_HAND = 0.95,
  PYRO_LEAD0 = 0.2,
  PYRO_LEAD1 = 1.1;
/**
 * Sein Feuerball: Trefferradius, Tempo (auf jeder Stufe langsamer, als der Spieler läuft), Lebensdauer – und was er
 * der Brut antut, die ihm in die Bahn läuft: Schaden und so lange brennt sie.
 */
export const BALL_R = 0.48;
const BALL_SPEED = 5,
  BALL_LIFE = 3.4,
  BALL_FOE = 2,
  BALL_BURN = 1.5;

export class Pyro {
  /** Feuerbälle: geworfen, in die Brut gegangen – und wie viele sie dabei auf der Stelle erschlugen (für die Auswertung) */
  thrown = 0;
  hits = 0;
  kills = 0;

  constructor(private readonly g: Game) {}

  /**
   * Feuerteufel: hält Abstand, holt über dem Kopf aus – und wirft einen Feuerball. Der fliegt
   * langsamer, als der Spieler läuft: wer ihn kommen sieht, weicht aus. Und er verbrennt auch die
   * Brut, die ihm in die Bahn läuft. Schreibt die Wunschbewegung nach tmpDir.
   */
  step(e: Enemy, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, fast: boolean): void {
    const g = this.g;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    if (e.state === S_CHASE) {
      const side = Math.sin(e.anim * 0.5 + e.seed) > 0 ? 1 : -1;
      if (!see || dist > PYRO_FAR) {
        tmpDir.x = nx * spd;
        tmpDir.z = nz * spd;
      } else if (dist < PYRO_NEAR) {
        tmpDir.x = (-ux * 0.8 - uz * side * 0.5) * spd;
        tmpDir.z = (-uz * 0.8 + ux * side * 0.5) * spd;
      } else {
        tmpDir.x = -uz * side * spd * 0.6;
        tmpDir.z = ux * side * spd * 0.6;
      }
      // er wirft, sobald die Bahn frei ist – auch über die Glut hinweg und von der Terrasse herab
      if (e.cool > 0 || g.dead || dist > d.reach || !g.arena.sight(e.x, e.y + PYRO_HAND, e.z, g.x, g.y + 0.5, g.z)) return;
      e.state = S_WINDUP;
      e.t = 0;
      g.sfx.kindle(g.volAt(e.x, e.z));
      return;
    }
    if (e.state === S_WINDUP) {
      if (e.t < d.windup * (fast ? 0.7 : 1)) return;
      const sv = BALL_SPEED * g.diff.speed;
      // mal fast dorthin, wo der Spieler steht, mal dorthin, wo er ankäme, wenn er so weiterliefe
      const lead = Math.min(1.6, dist / sv) * rand(PYRO_LEAD0, PYRO_LEAD1);
      const tx = g.x + g.pvx * lead - e.x,
        tz = g.z + g.pvz * lead - e.z;
      const tl = Math.hypot(tx, tz) || 1;
      const y0 = e.y + PYRO_HAND;
      // zielt auch in der Höhe; hinter dem Ziel schlägt er irgendwann auf dem Boden auf
      const vy = ((g.y + 0.5 - y0) * sv) / Math.max(tl, 1);
      g.shots.list.push({ x: e.x + (tx / tl) * 0.35, y: y0, z: e.z + (tz / tl) * 0.35, vx: (tx / tl) * sv, vy: vy || 0.001, vz: (tz / tl) * sv, life: BALL_LIFE, kind: FIREBALL, dmg: d.damage, owner: e });
      this.thrown++;
      g.flashes.push({ x: e.x, y: y0, z: e.z, radius: 4, col: BLAZE, t: 0, life: 0.2, ball: 0 });
      g.sfx.fireball(g.volAt(e.x, e.z));
      e.state = S_RECOVER;
      e.t = 0;
      e.cool = (Math.max(1.5, 2.5 - g.wave * 0.05) + rand(0, 0.7)) * (fast ? 0.6 : 1);
      return;
    }
    if (e.t >= d.recover) e.state = S_CHASE;
  }

  /**
   * Der Feuerball trifft die Brut: Schilde zerspringen, und was er nicht gleich erschlägt, brennt.
   * Erschlagene zählen als Eigentor.
   */
  scorch(o: Enemy, s: Shot): void {
    const g = this.g;
    const cy = o.y + o.def.fly + o.def.h * 0.5;
    if (o.ward > 0) {
      o.ward = 0;
      o.wardFlash = 1;
      g.parts.burst(o.x, cy, o.z, 14, MARKS.shield.col, 4, 0.5, 0.05, 2);
    }
    const sp = Math.hypot(s.vx, s.vz) || 1;
    o.hp -= BALL_FOE;
    o.flash = 1;
    o.burn = Math.max(o.burn, BALL_BURN);
    o.kx += (s.vx / sp) * o.def.knock * 0.6;
    o.kz += (s.vz / sp) * o.def.knock * 0.6;
    // (wen das Feuer erfasst, den sieht man – auch den Alb)
    if (o.type === 'alb') o.fuse = ALB_SHOWN;
    this.hits++;
    const near = Math.hypot(o.x - g.x, o.z - g.z) < 14;
    if (o.hp <= 0) {
      g.brood.ownGoal(o);
      this.kills++;
    }
    if (near) g.learn('feuer');
  }
}
