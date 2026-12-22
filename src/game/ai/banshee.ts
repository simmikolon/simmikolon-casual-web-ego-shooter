// Klageweib: schwebt auf Abstand, holt Luft und schreit. Der Schrei ist ein Geschoss (Shot.kind ===
// WAIL), das dem Spieler folgt.
//
// Geflogen wird er mit den übrigen Geschossen der Brut (ai/shots.ts), abgeschossen von den Waffen
// (wailRay, popWail und quell in weapons/gun.ts); beide lesen WAIL, WAIL_TURN und WAIL_R, draw() zeichnet ihn.
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { rand } from '../../core/util';
import { S_CHASE, S_RECOVER, S_WINDUP } from '../common';
import { KEEN } from '../data/enemies';
import { tmpDir } from './common';

/** Klageschrei: die Art des Geschosses (Shot.kind) */
export const WAIL = 7;
/** ... seine Wendigkeit (rad/s) und der Trefferradius für die Kugeln des Spielers */
export const WAIL_TURN = 2.1,
  WAIL_R = 0.36;
/** ... Tempo und Lebensdauer */
const WAIL_SPEED = 4.5,
  WAIL_LIFE = 5.5;

export class Banshee {
  constructor(private readonly g: Game) {}

  /**
   * Klageweib: schwebt auf Abstand, holt Luft – und schreit. Der Schrei folgt dem Spieler: man
   * schießt ihn ab, lässt ihn gegen eine Mauer laufen oder hängt ihn ab, bis er verhallt.
   * Schreibt die Wunschbewegung nach tmpDir.
   */
  step(e: Enemy, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, fast: boolean): void {
    const g = this.g;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    if (e.state === S_CHASE) {
      const side = Math.sin(e.anim * 0.35 + e.seed) > 0 ? 1 : -1;
      if (!see || dist > 9) {
        tmpDir.x = nx * spd;
        tmpDir.z = nz * spd;
      } else if (dist < 5) {
        tmpDir.x = (-ux * 0.8 - uz * side * 0.5) * spd;
        tmpDir.z = (-uz * 0.8 + ux * side * 0.5) * spd;
      } else {
        tmpDir.x = -uz * side * spd * 0.55;
        tmpDir.z = ux * side * spd * 0.55;
      }
      if (e.cool > 0 || g.dead || !see || dist > d.reach || dist < 2) return;
      // solange ihr letzter Schrei noch jagt, schweigt sie
      for (const s of g.shots.list) {
        if (s.owner !== e) continue;
        e.cool = 0.4;
        return;
      }
      e.state = S_WINDUP;
      e.t = 0;
      g.sfx.inhale(g.volAt(e.x, e.z));
      return;
    }
    if (e.state === S_WINDUP) {
      if (e.t < d.windup * (fast ? 0.7 : 1)) return;
      const sv = WAIL_SPEED * g.diff.speed;
      const y0 = e.y + d.fly + d.h * 0.66;
      g.shots.list.push({ x: e.x + ux * 0.35, y: y0, z: e.z + uz * 0.35, vx: ux * sv, vy: 0.001, vz: uz * sv, life: WAIL_LIFE, kind: WAIL, dmg: d.damage, owner: e });
      g.rings.push({ x: e.x, z: e.z, radius: 2.4, col: [0.3, 0.4, 0.62], t: 0, life: 0.4, glow: 0.7 });
      g.flashes.push({ x: e.x, y: y0, z: e.z, radius: 4.5, col: KEEN, t: 0, life: 0.25, ball: 0 });
      g.sfx.wail(g.volAt(e.x, e.z));
      e.state = S_RECOVER;
      e.t = 0;
      e.cool = (Math.max(4.4, 6 - g.wave * 0.06) + rand(0, 1)) * (fast ? 0.7 : 1);
      return;
    }
    if (e.t >= d.recover) e.state = S_CHASE;
  }
}
