// Glöckner: greift nie selbst an. Er hält sich im Hintergrund und läutet – wer die Glocke hört, rennt
// und schlägt eine Weile schneller. Fällt er, bricht der Bann, und die Aufgepeitschten taumeln.
//
// Wie lange einer noch rast, steht am Monster selbst (e.frenzy); die Schleife über die Brut und
// das Bild (draw/brood.ts) lesen es dort.
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { clamp, rand } from '../../core/util';
import { S_CHASE, S_DYING, S_RECOVER, S_SPAWN, S_WINDUP } from '../common';
import { BRASS } from '../data/enemies';
import { tmpDir } from './common';

/** So lange rast, wer seine Glocke hört */
const FRENZY_TIME = 4.5;
/** Fällt er, bricht der Bann: so lange taumelt, wen er aufgepeitscht hat */
const DAZE_TIME = 2.6;

export class Ringer {
  constructor(private readonly g: Game) {}

  /** Hört dieses Monster auf die Glocke? Der Fürst nicht, andere Glöckner nicht – und der Langfinger hat anderes im Sinn. */
  private hears(o: Enemy): boolean {
    return o.state !== S_DYING && o.type !== 'lord' && o.type !== 'ringer' && o.type !== 'thief';
  }

  /**
   * Glöckner: greift nie selbst an. Er hält sich im Hintergrund und läutet – und wer die Glocke
   * hört, rennt und schlägt eine Weile schneller. Schreibt die Wunschbewegung nach tmpDir.
   */
  step(e: Enemy, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean): void {
    const g = this.g;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    if (e.state === S_CHASE) {
      const side = Math.sin(e.anim * 0.35 + e.seed) > 0 ? 1 : -1;
      if (!see || dist > 8.5) {
        tmpDir.x = nx * spd;
        tmpDir.z = nz * spd;
      } else if (dist < 5) {
        tmpDir.x = (-ux * 0.8 - uz * side * 0.5) * spd;
        tmpDir.z = (-uz * 0.8 + ux * side * 0.5) * spd;
      } else {
        tmpDir.x = -uz * side * spd * 0.5;
        tmpDir.z = ux * side * spd * 0.5;
      }
      if (e.cool > 0 || g.dead || dist > 14) return;
      // er läutet nur, wenn jemand zuhört
      let n = 0;
      for (const o of g.enemies) if (o !== e && this.hears(o) && o.frenzy < 1 && Math.hypot(o.x - e.x, o.z - e.z) < d.reach) n++;
      if (n >= 2) {
        e.state = S_WINDUP;
        e.t = 0;
      } else e.cool = 0.4;
      return;
    }
    if (e.state === S_WINDUP) {
      if (e.t < d.windup) return;
      this.chime(e);
      e.state = S_RECOVER;
      e.t = 0;
      e.cool = rand(5.5, 7.5);
      return;
    }
    if (e.t >= d.recover) e.state = S_CHASE;
  }

  /** Der Glockenschlag: ein Ring aus Bronze rollt durch den Raum und peitscht auf, wen er erreicht. */
  private chime(e: Enemy): void {
    const g = this.g;
    const d = e.def;
    const R = d.reach;
    const dp = Math.hypot(e.x - g.x, e.z - g.z);
    // gedämpft: der Ring soll zeigen, wie weit die Glocke trägt – nicht blenden
    g.rings.push({ x: e.x, z: e.z, radius: R, col: [0.5, 0.33, 0.13], t: 0, life: 0.6, glow: 1.2 });
    g.rings.push({ x: e.x, z: e.z, radius: R * 0.55, col: [0.3, 0.2, 0.08], t: -0.12, life: 0.5, glow: 0 });
    g.flashes.push({ x: e.x, y: e.y + 1, z: e.z, radius: 6, col: BRASS, t: 0, life: 0.35, ball: 0 });
    g.shake = Math.min(2.5, g.shake + 0.6 / (1 + dp * 0.25));
    g.sfx.bell(clamp(1.25 - dp / 14, 0.25, 1));
    for (const o of g.enemies) {
      if (o === e || !this.hears(o) || Math.hypot(o.x - e.x, o.z - e.z) > R + o.def.radius) continue;
      o.frenzy = FRENZY_TIME;
      g.parts.burst(o.x, o.y + o.def.fly + o.def.h * 0.6, o.z, 5, BRASS, 2, 0.4, 0.045, 0.5);
    }
  }

  /**
   * Der Glöckner fällt: sein Bann bricht. Wen er aufgepeitscht hat, der taumelt benommen – und fiel
   * er mitten im Ausholen, erschrickt alles, was ihm gerade zuhörte.
   */
  falls(e: Enemy, tolling: boolean): void {
    const g = this.g;
    const R = e.def.reach;
    let n = 0;
    for (const o of g.enemies) {
      if (o === e || !this.hears(o) || o.state === S_SPAWN) continue;
      if (!(o.frenzy > 0 || (tolling && Math.hypot(o.x - e.x, o.z - e.z) < R + o.def.radius))) continue;
      o.frenzy = 0;
      // was es gerade vorhatte, ist vergessen
      g.brood.stun(o, DAZE_TIME * (tolling ? 1 : 0.65));
      g.parts.burst(o.x, o.y + o.def.fly + o.def.h, o.z, 5, BRASS, 1.6, 0.5, 0.045, 0.3);
      n++;
    }
    if (!n) return;
    g.sfx.hush(g.volAt(e.x, e.z));
    g.learn('bann');
    if (tolling) {
      g.rings.push({ x: e.x, z: e.z, radius: R, col: [0.45, 0.45, 0.5], t: 0, life: 0.5, glow: 0.6 });
      g.popup = 'VERSTUMMT!';
      g.popupCol = BRASS;
      g.popupT = 1.4;
    }
  }
}
