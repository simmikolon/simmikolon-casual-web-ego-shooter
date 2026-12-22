// Schemen: schwebt durch jede Mauer heran, löst sich auf (S_FADE) und setzt sich ein Stück näher
// wieder zusammen. Seine Berührung zehrt am Rausch.
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { clamp, lerp, rand } from '../../core/util';
import { S_CHASE, S_FADE, S_RECOVER, S_SPAWN, S_WINDUP } from '../common';
import { WISP } from '../data/enemies';
import { tmpDir } from './common';

/** So lange löst er sich auf, bevor er näher wieder erscheint – Treffer (rayHit, solidFoe) und draw/brood.ts lesen mit */
export const FADE_TIME = 0.28;
/** ... und so viel Rausch zehrt seine Berührung */
const WRAITH_DRAIN = 0.18;

export class Wraith {
  constructor(private readonly g: Game) {}

  /**
   * Schemen: schwebt geradewegs auf den Spieler zu, durch jede Mauer. Alle paar Sekunden löst er
   * sich auf und setzt sich ein Stück näher wieder zusammen. Seine Berührung zehrt am Rausch.
   * Schreibt die Wunschbewegung nach tmpDir.
   */
  step(e: Enemy, dt: number, dist: number, ux: number, uz: number, spd: number, level: boolean, fast: boolean): void {
    const g = this.g;
    const A = g.arena;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    const cy = e.y + d.fly + d.h * 0.5;
    if (e.state === S_FADE) {
      if (e.t < FADE_TIME) return;
      // näher heran, leicht versetzt – wenn es geht, nicht mitten in eine Mauer
      const far = Math.max(1.9, dist - rand(2.2, 3));
      const back = Math.atan2(-uz, -ux);
      let x = e.x,
        z = e.z;
      for (let tries = 0; tries < 6; tries++) {
        const a = back + rand(-0.6, 0.6);
        x = g.x + Math.cos(a) * far;
        z = g.z + Math.sin(a) * far;
        if (!A.isSolid(x, z)) break;
      }
      e.x = clamp(x, 1.2, A.w - 1.2);
      e.z = clamp(z, 1.2, A.h - 1.2);
      if (A.hasHeights) e.y = A.groundBox(e.x, e.z, 0.7);
      e.vx = e.vz = e.kx = e.kz = 0;
      e.state = S_SPAWN;
      e.t = 0;
      e.spawnT = 0.3;
      e.fuse = rand(2.4, 3.6) * (fast ? 0.7 : 1);
      g.parts.burst(e.x, e.y + d.fly + d.h * 0.5, e.z, 10, WISP, 2, 0.5, 0.05, 0.4);
      g.sfx.wraith(g.volAt(e.x, e.z));
      return;
    }
    if (e.state === S_CHASE) {
      // in leichtem Bogen, wie vom Wind getragen
      const sway = Math.sin(e.anim * 1.7 + e.seed) * 0.45;
      tmpDir.x = (ux - uz * sway) * spd;
      tmpDir.z = (uz + ux * sway) * spd;
      e.fuse -= dt;
      // aus der Mauer heraus greift er nicht an: wer zupackt, lässt sich auch treffen
      if (dist < d.reach && level && e.cool <= 0 && !g.dead && A.los(e.x, e.z, g.x, g.z, A.shot)) {
        e.state = S_WINDUP;
        e.t = 0;
      } else if (e.fuse <= 0 && dist > 3.2 && !g.dead) {
        e.state = S_FADE;
        e.t = 0;
        g.parts.burst(e.x, cy, e.z, 10, WISP, 2, 0.5, 0.05, 0.4);
      }
      return;
    }
    if (e.state === S_WINDUP) {
      tmpDir.x = ux * spd * 0.5;
      tmpDir.z = uz * spd * 0.5;
      if (e.t < d.windup * (fast ? 0.7 : 1)) return;
      if (dist < d.reach + 0.45 && level && A.los(e.x, e.z, g.x, g.z, A.shot)) {
        const before = g.hp;
        g.hurt(d.damage, e.x, e.z, e.type);
        // die Kälte zieht den Rausch aus den Adern – nur, wenn die Berührung wirklich ankam
        if (g.hp < before && !g.dead) {
          g.heat = Math.max(0, g.heat - WRAITH_DRAIN);
          g.popup = 'AUSGEZEHRT!';
          g.popupCol = WISP;
          g.popupT = 1.2;
          for (let i = 0; i < 12; i++) {
            const k = rand(0.15, 0.9);
            g.parts.spawn(lerp(g.x, e.x, k), g.y + rand(0.3, 0.9), lerp(g.z, e.z, k), -ux * rand(1, 3), rand(-0.2, 0.6), -uz * rand(1, 3), rand(0.3, 0.6), 0.05, WISP, 0, 1);
          }
          g.sfx.chillTouch();
        }
      }
      e.state = S_RECOVER;
      e.t = 0;
      return;
    }
    if (e.t >= d.recover) {
      e.state = S_CHASE;
      e.cool = 0.3;
    }
  }
}
