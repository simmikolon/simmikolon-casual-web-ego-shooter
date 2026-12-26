// Schinder: hackt aus der Nähe mit dem Beil, von weitem wirft er den Haken (hooks) und zieht den
// Spieler zu sich heran (hooked, drag). Ein Sprung oder eine Mauerecke reißt die Kette.
//
// Der Bot weicht den Haken aus; Game.draw() ruft draw für Haken und Kette an ihrer Stelle.
import type { Enemy, Hook } from '../entities';
import type { Game } from '../game';
import type { Camera, Renderer } from '../../gfx/renderer';
import { damp, lerp, rand } from '../../core/util';
import { FROST_SLOW, PLAYER_R, S_CHASE, S_DYING, S_RECOVER, S_WINDUP, SPARK, WHITE } from '../common';
import { GORY } from '../data/enemies';
import { chainHand, drawHook } from '../draw/bande';
import { TANK_Y1 } from '../mechanics/lab';
import { tmpDir } from './common';

/**
 * So lange schwingt er den Haken, so schnell und so weit fliegt der, so viel reißt er –
 * und so zieht die Kette: Tempo, längste Dauer und der Abstand, bei dem sie loslässt.
 */
export const HOOK_WINDUP = 0.65;
const HOOK_SPEED = 15,
  HOOK_RANGE = 9.5,
  HOOK_DMG = 6,
  HOOK_PULL = 9,
  HOOK_HOLD = 1.3,
  HOOK_NEAR = 1.75,
  HOOK_BACK = 24;

/** Dichter vor dem Auge zeichnet er weder Kette noch Haken */
const CHAIN_NEAR = 0.9;

const tmpL: [number, number, number] = [1, 1, 1];

export class Flayer {
  /** die fliegenden Haken – und der, an dem der Spieler gerade hängt */
  hooks: Hook[] = [];
  hooked: Hook | null = null;
  /** Auswertung: Hakentreffer */
  hits = 0;

  constructor(private readonly g: Game) {}

  /**
   * Schinder: stapft heran und hackt zu, wenn er den Spieler erreicht. Ist der noch fern, schwingt
   * er den Haken an der Kette und wirft ihn dorthin, wo der Spieler steht. Trifft er, zieht die
   * Kette den Spieler heran – bis ein Sprung sie reißt. Schreibt die Wunschbewegung nach tmpDir.
   */
  step(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, level: boolean, fast: boolean): void {
    const g = this.g;
    const A = g.arena;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    e.fuse -= dt;
    const mine = this.hookOf(e);
    if (e.state === S_CHASE) {
      tmpDir.x = nx * spd;
      tmpDir.z = nz * spd;
      if (g.dead) return;
      if (dist < d.reach && level && e.cool <= 0) {
        e.state = S_WINDUP;
        e.t = 0;
        e.act = 0;
      } else if (e.fuse <= 0 && !mine && !this.hooked && see && dist > 3.2 && dist < HOOK_RANGE - 1 && Math.abs(e.y - g.y) < 1 && A.los(e.x, e.z, g.x, g.z, A.shot)) {
        e.state = S_WINDUP;
        e.t = 0;
        e.act = 1;
        g.sfx.chainWhirl(g.volAt(e.x, e.z));
      }
      return;
    }
    if (e.state === S_WINDUP) {
      if (e.act === 1) {
        // er schwingt den Haken über dem Kopf – und wirft ihn dorthin, wo der Spieler jetzt steht
        if (e.t < HOOK_WINDUP * (fast ? 0.75 : 1)) return;
        this.hooks.push({ owner: e, x: e.x + ux * 0.5, y: e.y + 1, z: e.z + uz * 0.5, vx: ux, vz: uz, state: 0, t: 0, blind: 0 });
        e.state = S_RECOVER;
        e.t = 0;
        e.fuse = rand(6, 8) * (fast ? 0.7 : 1);
        g.sfx.chainThrow(g.volAt(e.x, e.z));
        return;
      }
      tmpDir.x = nx * spd * 0.3;
      tmpDir.z = nz * spd * 0.3;
      if (e.t < d.windup * (fast ? 0.7 : 1)) return;
      if (dist < d.reach + 0.4 && level) g.hurt(d.damage, e.x, e.z, e.type);
      // das Beil fährt in den Boden
      g.shake = Math.min(2.5, g.shake + 0.7 / (1 + dist * 0.3));
      g.parts.burst(e.x + ux * 0.8, e.y + 0.1, e.z + uz * 0.8, 10, SPARK, 3.4, 0.35, 0.045, 2.5, 0.6);
      g.sfx.chop(g.volAt(e.x, e.z));
      e.state = S_RECOVER;
      e.t = 0;
      return;
    }
    if (e.act === 1) {
      // der Haken ist draußen: er steht und holt ein. Hängt der Spieler daran und ist heran, hackt er gleich zu.
      if (mine) {
        if (mine.state === 1 && dist < d.reach + 0.3 && level) {
          e.state = S_WINDUP;
          e.t = 0;
          e.act = 0;
        }
        return;
      }
      if (e.t >= 0.3) {
        e.state = S_CHASE;
        e.act = 0;
        e.cool = Math.max(e.cool, 0.2);
      }
      return;
    }
    if (e.t >= d.recover) {
      e.state = S_CHASE;
      e.cool = 0.25;
    }
  }

  /** Der Haken dieses Schinders, solange er draußen ist */
  private hookOf(e: Enemy): Hook | null {
    for (const h of this.hooks) if (h.owner === e) return h;
    return null;
  }

  /** Haken der Schinder: fliegen, sitzen und ziehen – und werden wieder eingeholt. */
  update(real: number): void {
    if (!this.hooks.length) return;
    const g = this.g;
    const A = g.arena;
    // unter Raureif hängt auch der Haken fast still in der Luft
    const dt = g.frost > 0 ? real * FROST_SLOW : real;
    let done = false;
    for (const h of this.hooks) {
      const o = h.owner;
      h.t += real;
      // wer fällt oder taumelt, dem gleitet die Kette aus der Hand
      const lost = o.state === S_DYING || o.gone || o.daze > 0;
      if (h.state === 0) {
        if (lost) {
          h.state = 2;
          h.t = 0;
          continue;
        }
        // in kleinen Schritten, damit er nicht durch eine Mauer – oder den Spieler – schlägt
        let left = HOOK_SPEED * dt;
        while (left > 0 && h.state === 0) {
          const s = Math.min(0.25, left);
          left -= s;
          h.x += h.vx * s;
          h.z += h.vz * s;
          const cx = Math.floor(h.x),
            cz = Math.floor(h.z);
          const wall =
            cx < 0 ||
            cz < 0 ||
            cx >= A.w ||
            cz >= A.h ||
            A.shot[cz * A.w + cx] === 1 ||
            (A.hasHeights && A.groundAt(h.x, h.z) > h.y - 0.15) ||
            (g.lab.tanks.length > 0 && h.y < TANK_Y1 && g.lab.tankAt(h.x, h.z, 0.08) !== null);
          if (wall) {
            g.parts.burst(h.x - h.vx * s, h.y, h.z - h.vz * s, 7, SPARK, 3, 0.3, 0.04, 1.5);
            g.sfx.chainClank(g.volAt(h.x, h.z));
            h.state = 2;
            h.t = 0;
          } else if (Math.hypot(h.x - o.x, h.z - o.z) > HOOK_RANGE) {
            h.state = 2;
            h.t = 0;
          } else if (!g.dead && g.iframes <= 0 && Math.hypot(h.x - g.x, h.z - g.z) < 0.5 && Math.abs(h.y - (g.y + 0.8)) < 1.1) {
            // (im Sprung fliegt er durch einen hindurch)
            const hp = g.hp;
            g.hurt(HOOK_DMG, o.x, o.z, 'haken');
            // er greift nur, wenn er wirklich Fleisch findet – ein Schutzsiegel lässt ihn abgleiten
            if (g.hp < hp && !g.dead && !this.hooked) this.snag(h);
            else {
              h.state = 2;
              h.t = 0;
            }
          }
        }
      } else if (h.state === 1) {
        h.x = g.x;
        h.z = g.z;
        h.y = g.y + 0.75;
        const d = Math.hypot(o.x - g.x, o.z - g.z);
        h.blind = A.los(o.x, o.z, g.x, g.z, A.shot) ? 0 : h.blind + real;
        // ein Sprung reißt die Kette – und um eine Mauerecke hält sie auch nicht
        if (!g.dead && !lost && (g.dash.t > 0 || h.blind > 0.25)) this.unhook(h, true);
        else if (g.dead || lost || d < HOOK_NEAR || h.t > HOOK_HOLD) this.unhook(h, false);
      } else {
        // eingeholt: zurück in seine Hand
        const dx = o.x - h.x,
          dz = o.z - h.z;
        const d = Math.hypot(dx, dz);
        const step = HOOK_BACK * real;
        if (lost || d <= step + 0.45 || h.t > 1.2) {
          h.state = 3;
          done = true;
        } else {
          h.x += (dx / d) * step;
          h.z += (dz / d) * step;
          h.y = damp(h.y, o.y + 1, 8, real);
        }
      }
    }
    if (done) this.hooks = this.hooks.filter((h) => h.state !== 3);
  }

  /** Der Haken sitzt: ab jetzt zieht die Kette. */
  private snag(h: Hook): void {
    const g = this.g;
    h.state = 1;
    h.t = 0;
    h.blind = 0;
    this.hooked = h;
    this.hits++;
    g.popup = 'AM HAKEN!';
    g.popupCol = GORY;
    g.popupT = 1.2;
    g.shake = Math.min(2.5, g.shake + 0.8);
    g.sfx.hookHit();
  }

  /** Die Kette lässt los – oder reißt (torn): dann taumelt der Schinder, der eben noch zog. */
  private unhook(h: Hook, torn: boolean): void {
    const g = this.g;
    if (this.hooked === h) this.hooked = null;
    h.state = 2;
    h.t = 0;
    if (!torn) return;
    const o = h.owner;
    g.popup = 'LOSGERISSEN!';
    g.popupCol = WHITE;
    g.popupT = 1.1;
    for (let i = 0; i < 10; i++) {
      const k = rand(0.1, 0.6);
      g.parts.spawn(lerp(g.x, o.x, k), g.y + rand(0.5, 1), lerp(g.z, o.z, k), rand(-2, 2), rand(0.5, 2.5), rand(-2, 2), rand(0.25, 0.45), 0.04, SPARK, 6, 1);
    }
    g.sfx.chainSnap();
    if (o.state !== S_DYING) g.brood.stun(o, 0.9);
  }

  /** Am Haken des Schinders: die Kette zieht den Spieler heran. */
  drag(dt: number): void {
    const g = this.g;
    const o = this.hooked!.owner;
    const dx = o.x - g.x,
      dz = o.z - g.z;
    const d = Math.hypot(dx, dz) || 1;
    g.arena.moveStep(g, (dx / d) * HOOK_PULL * dt, (dz / d) * HOOK_PULL * dt, PLAYER_R);
    g.shake = Math.max(g.shake, 0.3);
  }

  /** Haken: die Kette hängt Glied für Glied zwischen seiner Hand und dem Haken (den und ihn selbst zeichnet draw/bande.ts). */
  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const L = r.lights;
    for (const h of this.hooks) {
      const o = h.owner;
      // (fällt er, reckt er keine Hand mehr vor)
      const hand = o.state === S_DYING ? null : chainHand(r, cam, o, time, rx, rz);
      const ax = hand ? hand.x : o.x,
        ay = hand ? hand.y : o.y + 0.8,
        az = hand ? hand.z : o.z;
      let bx = h.x,
        by = h.y,
        bz = h.z;
      if (h.state === 1) {
        // sitzt er im Spieler, läuft die Kette von unten ins Bild
        bx = cam.x + Math.cos(cam.yaw) * 0.45;
        by = cam.y - 0.46;
        bz = cam.z + Math.sin(cam.yaw) * 0.45;
      }
      const len = Math.hypot(bx - ax, by - ay, bz - az);
      const n = Math.max(2, Math.ceil(len / 0.2));
      // straff, wenn sie zieht – sonst hängt sie durch
      const sag = h.state === 1 ? 0.04 : Math.min(0.5, len * 0.06);
      L.sample((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, tmpL, 0.2);
      // (blankes Eisen: die Kette soll man auch im Dunkeln sehen – an ihr hängt, ob man springen muss)
      tmpL[0] += 0.2;
      tmpL[1] += 0.2;
      tmpL[2] += 0.25;
      for (let i = 1; i < n; i++) {
        const k = i / n;
        const x = lerp(ax, bx, k),
          y = lerp(ay, by, k) - Math.sin(k * Math.PI) * sag - 0.09,
          z = lerp(az, bz, k);
        // (fliegt der Haken am Spieler vorbei, läuft die Kette durch sein Auge: was dichter davor hängt, füllte das ganze Bild)
        if (Math.hypot(x - cam.x, y - cam.y, z - cam.z) < CHAIN_NEAR) continue;
        r.world.billboard(r.rects[i & 1 ? 'link1' : 'link0'], rx, rz, x, y, z, 0.1875, 0.1875, tmpL, WHITE);
      }
      if (h.state !== 1 && Math.hypot(h.x - cam.x, h.y - cam.y, h.z - cam.z) > CHAIN_NEAR) drawHook(r, cam, h.x, h.y, h.z, h.vx, h.vz, h.state === 0 ? h.t * 22 : 0, rx, rz, tmpL);
    }
  }
}
