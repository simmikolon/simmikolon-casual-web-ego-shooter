// Basilisk: hält Abstand und starrt den Spieler an (S_WINDUP); hält der Blick, brennt er. Mauern
// brechen ihn, und was sich dazwischenschiebt, fängt ihn ab.
//
// Das HUD liest gazes, update() den Ton des Blicks (stareVol, stareK); draw/brood.ts zeichnet den Strahl
// nach dem, was am Monster steht (e.struck, e.leapX/Z/D, e.act).
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { rand } from '../../core/util';
import { EYE, S_CHASE, S_DOWN, S_DYING, S_RECOVER, S_SPAWN, S_WINDUP } from '../common';
import { GAZE } from '../data/enemies';
import { tmpDir } from './common';

/**
 * So lange darf der Spieler beim Starren außer Sicht sein, ehe der Blick bricht; so viel
 * steckt die Brut ein, die ihm in den Blick läuft – und ab diesem Leibesumfang verdeckt sie den Spieler.
 */
const GAZE_BLIND = 0.3,
  GAZE_FOE = 6,
  GAZE_COVER = 0.38;

export class Basilisk {
  /** Blicke, die gerade auf dem Spieler liegen: Richtung – und wie weit sie sind (0..1); das HUD warnt davor */
  gazes: { a: number; k: number }[] = [];
  /** der Blick, der gerade am meisten droht: wie laut und wie weit – danach richtet sich sein Ton */
  stareVol = 0;
  stareK = 0;
  /** Auswertung: gebrochene Blicke */
  broken = 0;

  constructor(private readonly g: Game) {}

  /** Einmal je Bild, bevor die Brut an der Reihe ist: die Blicke werden neu gesammelt. */
  tick(): void {
    this.gazes.length = 0;
    this.stareVol = this.stareK = 0;
  }

  /**
   * Basilisk: hält Abstand und starrt. Der Blick braucht seine Zeit – eine Linie aus Glut zeigt,
   * wohin er geht –, dann brennt er. Wer die Sicht bricht, im rechten Augenblick springt oder
   * etwas Dickes zwischen sich und ihn bringt, bleibt heil. Schreibt die Wunschbewegung nach tmpDir.
   */
  step(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, fast: boolean): void {
    const g = this.g;
    const A = g.arena;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    // freier Blick: keine Mauer dazwischen – und keine Kante
    const clear = dist < d.reach && A.los(e.x, e.z, g.x, g.z, A.shot) && (!A.hasHeights || A.sight(e.x, e.y + d.h * 0.78, e.z, g.x, g.y + EYE, g.z));
    if (e.state === S_CHASE) {
      const side = Math.sin(e.anim * 0.4 + e.seed) > 0 ? 1 : -1;
      if (!clear || dist > 9.5) {
        tmpDir.x = nx * spd;
        tmpDir.z = nz * spd;
      } else if (dist < 4.5) {
        tmpDir.x = (-ux * 0.85 - uz * side * 0.45) * spd;
        tmpDir.z = (-uz * 0.85 + ux * side * 0.45) * spd;
      } else {
        tmpDir.x = -uz * side * spd * 0.5;
        tmpDir.z = ux * side * spd * 0.5;
      }
      if (e.cool <= 0 && clear && dist > 1.5 && !g.dead) {
        e.state = S_WINDUP;
        e.t = 0;
        e.fuse = 0;
        e.act = 0;
        e.struck = true;
        g.sfx.gaze(g.volAt(e.x, e.z));
      }
      return;
    }
    if (e.state === S_WINDUP) {
      const T = d.windup * (fast ? 0.75 : 1);
      e.fuse = clear ? 0 : e.fuse + dt;
      if (g.dead || e.fuse > GAZE_BLIND) {
        // der Blick bricht
        e.state = S_RECOVER;
        e.t = 0;
        e.cool = rand(2.2, 3.2);
        if (!g.dead) {
          this.broken++;
          g.sfx.gazeBreak(g.volAt(e.x, e.z));
        }
        return;
      }
      // worauf er starrt: auf den Spieler – oder auf das, was sich dazwischenschiebt
      const cover = this.coverOf(e, dist, ux, uz);
      e.struck = !cover;
      if (cover) {
        e.leapX = cover.x;
        e.leapZ = cover.z;
        e.leapD = cover.y + cover.def.fly + cover.def.h * 0.55;
      } else this.gazes.push({ a: Math.atan2(e.z - g.z, e.x - g.x), k: Math.min(1, e.t / T) });
      // der Ton des Blicks: starren mehrere, hört man den, der am meisten droht
      const k = Math.min(1, e.t / T);
      const v = g.volAt(e.x, e.z) * (cover ? 0.6 : 1);
      if (v * (0.3 + k) > this.stareVol * (0.3 + this.stareK)) {
        this.stareVol = v;
        this.stareK = k;
      }
      if (e.t < T) return;
      // ... und jetzt brennt er
      if (cover) {
        const cy = e.leapD;
        g.parts.burst(cover.x, cy, cover.z, 14, GAZE, 4, 0.5, 0.055, 1.6);
        g.flashes.push({ x: cover.x, y: cy, z: cover.z, radius: 4, col: GAZE, t: 0, life: 0.25, ball: 0 });
        if (Math.hypot(cover.x - g.x, cover.z - g.z) < 14) g.learn('blick');
        if (cover.ward > 0) {
          cover.ward = 0;
          cover.wardFlash = 1;
          g.sfx.shatter();
        } else {
          cover.hp -= GAZE_FOE;
          cover.flash = 1;
          if (cover.hp <= 0) g.brood.ownGoal(cover);
        }
      } else if (clear) {
        const hp = g.hp;
        g.hurt(d.damage, e.x, e.z, e.type);
        if (g.hp < hp && !g.dead) {
          g.screenFlash = Math.max(g.screenFlash, 0.22);
          g.parts.burst(g.x + ux * -0.5, g.y + EYE - 0.2, g.z + uz * -0.5, 12, GAZE, 3, 0.4, 0.045, 1.5);
        }
      }
      e.act = 1;
      e.state = S_RECOVER;
      e.t = 0;
      e.cool = (Math.max(3.6, 5 - g.wave * 0.05) + rand(0, 1)) * (fast ? 0.7 : 1);
      g.sfx.gazeFire(g.volAt(e.x, e.z));
      return;
    }
    if (e.t >= d.recover) {
      e.state = S_CHASE;
      e.act = 0;
    }
  }

  /**
   * Steht etwas Dickes zwischen Basilisk und Spieler? Dann fängt es den Blick ab – wer die Brut
   * vor sich herschiebt, lässt sie den Schlag einstecken.
   */
  private coverOf(e: Enemy, dist: number, ux: number, uz: number): Enemy | null {
    const g = this.g;
    let best: Enemy | null = null;
    let bt = dist - 0.35;
    for (const o of g.enemies) {
      if (o === e || o.type === 'lord' || o.def.radius < GAZE_COVER || o.def.fly > 0.3) continue;
      if (o.state === S_DYING || o.state === S_DOWN || (o.state === S_SPAWN && o.t < 0.2) || Math.abs(o.y - e.y) > 1) continue;
      const bx = o.x - e.x,
        bz = o.z - e.z;
      const t = bx * ux + bz * uz;
      if (t < 0.6 || t >= bt) continue;
      if (bx * bx + bz * bz - t * t >= o.def.radius * o.def.radius * 0.8) continue;
      best = o;
      bt = t;
    }
    return best;
  }
}
