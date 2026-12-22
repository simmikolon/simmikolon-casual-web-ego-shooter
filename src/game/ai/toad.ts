// Unke und ihre Galle: sie hält Abstand und speit im hohen Bogen (globs); wo es aufschlägt, bleibt
// eine Pfütze (puddles), die den Spieler verätzt – und die Brut. Gallerte trinken sie und hinterlassen
// beim Zerplatzen ihre eigene (TOXIC_POOL, kill()).
//
// Der Bot weicht globs und puddles aus; Game.draw() ruft lights, drawPuddles (unter den Monstern) und drawGlobs
// an ihrer Stelle.
import type { Enemy, Glob, Puddle } from '../entities';
import type { Game } from '../game';
import type { LightSet, Renderer } from '../../gfx/renderer';
import { clamp, lerp, rand } from '../../core/util';
import { FROST_SLOW, PLAYER_R, S_CHASE, S_RECOVER, S_WINDUP, WHITE } from '../common';
import { BILE, type EType } from '../data/enemies';
import { tmpDir } from './common';

/** Radius von Einschlag und Pfütze – das Mal am Boden zeigt damit, wo die Galle landet */
const GLOB_R = 1.15;
/** ... Dauer der Pfütze, ihr Schaden und Takt – und so viele liegen höchstens da */
const PUDDLE_TIME = 5.5,
  PUDDLE_DMG = 4,
  PUDDLE_GRACE = 0.15,
  PUDDLE_TICK = 0.5,
  PUDDLE_MAX = 14;
/**
 * Zusammenspiel: die Brut kommt sich gegenseitig in die Quere. Galle verätzt auch Monster (so viel
 * je Schlag, in diesem Takt).
 */
const ACID_DMG = 1,
  ACID_TICK = 0.4;
/** Giftige Gallerte: Radius und Dauer der Pfütze, die sie beim Zerplatzen hinterlassen */
export const TOXIC_POOL: Partial<Record<EType, readonly [number, number]>> = { slime: [1, 4.5], slimeM: [0.75, 3.5], slimeS: [0.5, 2.5] };

export class Toad {
  /** Galle in der Luft und die Pfützen, die sie hinterlässt */
  globs: Glob[] = [];
  puddles: Puddle[] = [];
  /** Uhr für die Schläge der Galle (wie Game.lavaT) */
  private bileT = 0;
  /** Wie oft eine Pfütze den Spieler verätzt hat. */
  burns = 0;

  constructor(private readonly g: Game) {}

  /**
   * Unke: hält Abstand und speit Galle im hohen Bogen – über Glut, Gräben und niedrige Mauern
   * hinweg. Schreibt die Wunschbewegung nach tmpDir.
   */
  step(e: Enemy, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, fast: boolean): void {
    const g = this.g;
    const A = g.arena;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    if (e.state === S_CHASE) {
      const side = Math.sin(e.anim * 0.4 + e.seed) > 0 ? 1 : -1;
      // freie Wurfbahn genügt ihr – zu Fuß hinkommen muss sie nicht
      const clear = dist < d.reach && (see || A.los(e.x, e.z, g.x, g.z, A.shot));
      if (!clear || dist > 8.5) {
        tmpDir.x = nx * spd;
        tmpDir.z = nz * spd;
      } else if (dist < 4.2) {
        tmpDir.x = (-ux * 0.85 - uz * side * 0.4) * spd;
        tmpDir.z = (-uz * 0.85 + ux * side * 0.4) * spd;
      } else {
        tmpDir.x = -uz * side * spd * 0.45;
        tmpDir.z = ux * side * spd * 0.45;
      }
      if (e.cool <= 0 && clear && dist > 1.6 && !g.dead && A.los(e.x, e.z, g.x, g.z, A.shot)) {
        e.state = S_WINDUP;
        e.t = 0;
        g.sfx.croak(g.volAt(e.x, e.z));
      }
      return;
    }
    if (e.state === S_WINDUP) {
      if (e.t < d.windup * (fast ? 0.7 : 1)) return;
      this.lob(e, dist);
      e.state = S_RECOVER;
      e.t = 0;
      e.cool = (Math.max(2.6, 3.8 - g.wave * 0.06) + rand(0, 0.8)) * (fast ? 0.7 : 1);
      return;
    }
    if (e.t >= d.recover) e.state = S_CHASE;
  }

  /** Die Unke speit: die Galle fliegt dorthin, wo der Spieler gleich steht. */
  private lob(e: Enemy, dist: number): void {
    const g = this.g;
    const A = g.arena;
    const T = clamp(dist / 7.5, 0.6, 1.1) / g.diff.speed;
    // halb vorgehalten: wer geradeaus weiterläuft, kommt noch davon
    let tx = g.x + g.pvx * T * 0.55,
      tz = g.z + g.pvz * T * 0.55;
    if (A.isSolid(tx, tz)) {
      tx = g.x;
      tz = g.z;
    }
    const y0 = e.y + 0.6;
    const ty = A.surfaceAt(tx, tz);
    // unter Gewölben fliegt sie flach, im Freien im hohen Bogen
    let low = false;
    for (let k = 0; k <= 4 && !low; k++) {
      const cx = Math.floor(lerp(e.x, tx, k / 4)),
        cz = Math.floor(lerp(e.z, tz, k / 4));
      low = cx >= 0 && cz >= 0 && cx < A.w && cz < A.h && A.ceil[cz * A.w + cx] > 0;
    }
    const fall = low ? 5 : 10;
    this.globs.push({ x: e.x, y: y0, z: e.z, vx: (tx - e.x) / T, vy: (ty - y0) / T + 0.5 * fall * T, vz: (tz - e.z) / T, g: fall, tx, tz, T, t: 0, dmg: e.def.damage, done: false });
    g.flashes.push({ x: e.x, y: y0, z: e.z, radius: 3.5, col: BILE, t: 0, life: 0.2, ball: 0 });
    g.sfx.lob(g.volAt(e.x, e.z));
  }

  /** Galle in der Luft, Pfützen am Boden – und was sie dem antun, der darin steht. */
  update(real: number): void {
    if (!this.globs.length && !this.puddles.length && this.bileT === 0) return;
    const g = this.g;
    const A = g.arena;
    // unter Raureif hängt auch die Galle fast still in der Luft
    const dt = g.frost > 0 ? real * FROST_SLOW : real;
    for (const s of this.globs) {
      s.t += dt;
      s.vy -= s.g * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      const cx = Math.floor(s.x),
        cz = Math.floor(s.z);
      const wall = cx < 0 || cz < 0 || cx >= A.w || cz >= A.h || A.shot[cz * A.w + cx] === 1;
      const floor = wall ? 0 : A.inLava(s.x, s.z) ? A.surfaceAt(s.x, s.z) : Math.max(A.groundAt(s.x, s.z), g.flood.level);
      if (wall || s.y < floor - 0.08) {
        // an einer Mauer oder Kante zerplatzt: keine Pfütze
        s.done = true;
        g.parts.burst(s.x - s.vx * dt, s.y, s.z - s.vz * dt, 14, BILE, 3, 0.5, 0.05, 2);
        g.flashes.push({ x: s.x, y: s.y, z: s.z, radius: 3, col: BILE, t: 0, life: 0.18, ball: 0 });
      } else if (s.vy < 0 && s.y <= floor + 0.06) this.splat(s, floor);
      else if (Math.random() < dt * 30) g.parts.spawn(s.x, s.y, s.z, rand(-0.3, 0.3), rand(-0.6, 0.1), rand(-0.3, 0.3), 0.35, 0.045, BILE, 2, 1);
    }
    if (this.globs.length) this.globs = this.globs.filter((s) => !s.done);

    let inside = false;
    for (const p of this.puddles) {
      p.t += real;
      const k = Math.min(1, (p.life - p.t) / 1.2);
      // sie brodelt
      if (Math.random() < real * 9 * k) {
        const a = Math.random() * 6.283,
          r = Math.sqrt(Math.random()) * p.r * 0.85;
        g.parts.spawn(p.x + Math.cos(a) * r, p.y + 0.04, p.z + Math.sin(a) * r, 0, rand(0.3, 1), 0, rand(0.3, 0.6), 0.04, BILE, -0.3, 1);
      }
      if (!g.dead && g.dashT <= 0 && Math.abs(g.y - p.y) < 0.4 && Math.hypot(g.x - p.x, g.z - p.z) < p.r * (0.6 + 0.4 * k) - 0.08) inside = true;
    }
    if (this.puddles.some((p) => p.t >= p.life)) this.puddles = this.puddles.filter((p) => p.t < p.life);
    if (inside) {
      this.bileT += real;
      if (this.bileT >= PUDDLE_GRACE) {
        this.bileT -= PUDDLE_TICK;
        this.corrode();
      }
    } else {
      // draußen läuft die Uhr langsam auf null zurück – wie bei der Glut
      this.bileT = this.bileT > 0 ? Math.max(0, this.bileT - real * 0.5) : Math.min(0, this.bileT + real);
    }
  }

  /** Die Galle schlägt auf: sie trifft, wer dort steht, und bleibt als Pfütze liegen. */
  private splat(s: Glob, floor: number): void {
    const g = this.g;
    const A = g.arena;
    s.done = true;
    const dp = Math.hypot(g.x - s.x, g.z - s.z);
    if (!g.dead && dp < GLOB_R * 0.8 + PLAYER_R && Math.abs(g.y - floor) < 0.9) g.hurt(s.dmg, s.x, s.z, 'galle');
    g.parts.burst(s.x, floor + 0.15, s.z, 30, BILE, 4, 0.7, 0.055, 3, 0.4);
    g.flashes.push({ x: s.x, y: floor + 0.4, z: s.z, radius: 5, col: BILE, t: 0, life: 0.3, ball: 0 });
    g.rings.push({ x: s.x, z: s.z, radius: GLOB_R * 1.25, col: BILE, t: 0, life: 0.3, glow: 0 });
    g.shake = Math.min(2.5, g.shake + 0.5 / (1 + dp * 0.5));
    g.sfx.bile(g.volAt(s.x, s.z));
    // in Glut, Wasser und Flut verzischt sie – und auf Stufen und an Kanten fände sie keinen Halt
    if (!this.pool(s.x, s.z, floor, GLOB_R, PUDDLE_TIME)) {
      for (let i = 0; i < 10; i++) g.parts.spawn(s.x + rand(-0.5, 0.5), floor + 0.05, s.z + rand(-0.5, 0.5), rand(-0.3, 0.3), rand(0.8, 2), rand(-0.3, 0.3), rand(0.4, 0.8), 0.07, [0.6, 0.8, 0.75], -0.6, 0.4);
    }
  }

  /**
   * Legt eine Pfütze Galle ab. In Glut, Wasser und Flut verzischt sie, und auf Stufen und an Kanten
   * fände sie keinen Halt: dann false.
   */
  pool(x: number, z: number, y: number, r: number, life: number): boolean {
    const g = this.g;
    const A = g.arena;
    if (A.inLava(x, z) || A.inWater(x, z) || g.flood.level > A.groundAt(x, z) + 0.02 || Number.isNaN(A.levelAt(x, z, r * 0.5))) return false;
    if (this.puddles.length >= PUDDLE_MAX) this.puddles.shift();
    this.puddles.push({ x, y, z, r, t: 0, life, rot: Math.random() * 6.283 });
    return true;
  }

  /**
   * Ein Läufer steht in der Galle: sie verätzt ihn wie den Spieler. Unken macht die eigene Galle
   * nichts, Gallerte saugen sie auf und werden giftig. true, wenn das Monster daran zugrunde ging.
   */
  soak(e: Enemy, dt: number): boolean {
    const g = this.g;
    if (e.type === 'toad' || e.type === 'lord' || e.toxic) return false;
    let inside = false;
    for (const p of this.puddles) {
      const k = Math.min(1, (p.life - p.t) / 1.2);
      if (Math.abs(e.y - p.y) < 0.4 && Math.hypot(e.x - p.x, e.z - p.z) < p.r * (0.6 + 0.4 * k)) {
        inside = true;
        break;
      }
    }
    if (!inside) {
      e.acid = Math.max(0, e.acid - dt * 0.5);
      return false;
    }
    const d = e.def;
    if (d.hop) {
      // der Gallert trinkt sich voll
      e.toxic = true;
      e.flash = 0.8;
      g.parts.burst(e.x, e.y + d.h * 0.4, e.z, 12, BILE, 2.6, 0.5, 0.05, 1.5);
      g.sfx.squelch(e.type === 'slimeS');
      if (Math.hypot(e.x - g.x, e.z - g.z) < 12) g.learn('gift');
      return false;
    }
    e.acid += dt;
    if (e.acid < ACID_TICK) return false;
    e.acid -= ACID_TICK;
    e.hp -= ACID_DMG;
    e.flash = 0.7;
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * 6.283;
      g.parts.spawn(e.x + Math.cos(a) * 0.2, e.y + 0.05, e.z + Math.sin(a) * 0.2, Math.cos(a) * rand(0.2, 0.9), rand(1, 2.4), Math.sin(a) * rand(0.2, 0.9), rand(0.3, 0.5), 0.045, BILE, 4, 1);
    }
    if (Math.hypot(e.x - g.x, e.z - g.z) < 12) g.sfx.sizzle(false);
    if (e.hp > 0) return false;
    g.brood.ownGoal(e);
    g.learn('galle');
    return true;
  }

  /** Die Galle verätzt den Spieler. Wie die Glut kein Treffer von außen: keine Unverwundbarkeit, kein Richtungspfeil. */
  private corrode(): void {
    const g = this.g;
    if (g.dead) return;
    g.hp -= PUDDLE_DMG * g.toll;
    this.burns++;
    g.hurtFlash = Math.max(g.hurtFlash, 0.42);
    g.shake = Math.min(2.5, g.shake + 0.35);
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * 6.283;
      g.parts.spawn(g.x + Math.cos(a) * 0.3, g.y + 0.05, g.z + Math.sin(a) * 0.3, Math.cos(a) * rand(0.3, 1.2), rand(1.2, 2.8), Math.sin(a) * rand(0.3, 1.2), rand(0.3, 0.6), 0.05, BILE, 4, 1);
    }
    g.sfx.sizzle(true);
    if (g.hp <= 0) g.die();
  }

  /** Galle leuchtet in der Luft und am Boden. */
  lights(L: LightSet, time: number): void {
    for (const s of this.globs) L.add(s.x, s.y, s.z, 3.4, 0.12, 0.95, 0.7);
    for (const p of this.puddles) {
      const k = Math.min(1, p.t * 6, (p.life - p.t) / 1.2) * (0.55 + 0.08 * Math.sin(time * 9 + p.rot));
      L.add(p.x, p.y + 0.35, p.z, 2.4, 0.07 * k, 0.6 * k, 0.45 * k);
    }
  }

  /** Pfützen: ein leuchtender Fleck mit hellem Rand – wo der endet, ist man sicher. */
  drawPuddles(r: Renderer, time: number): void {
    for (let i = 0; i < this.puddles.length; i++) {
      const p = this.puddles[i];
      const k = Math.min(1, (p.life - p.t) / 1.2);
      const fade = Math.min(1, p.t * 6) * k;
      const rad = p.r * (0.6 + 0.4 * k);
      const pulse = 0.85 + 0.15 * Math.sin(time * 7 + p.rot * 3);
      r.decals.floorQuad(r.rects['splat' + (i % 3)], p.x, p.y + 0.014, p.z, rad * 2.4, p.rot, WHITE, BILE, fade * 0.7, 1);
      r.add.floorDisc(p.x, p.y + 0.02, p.z, rad, 0.04, 0.5, 0.36, 0.2 * fade * pulse);
      r.add.ring(p.x, p.y + 0.022, p.z, rad, BILE[0], BILE[1], BILE[2], 0.3 * fade * pulse);
    }
  }

  /** Galle im Flug – und am Boden das Mal, wo sie gleich aufschlägt. */
  drawGlobs(r: Renderer, time: number, rx: number, rz: number): void {
    const g = this.g;
    const A = g.arena;
    for (const s of this.globs) {
      const sz = 0.44 + 0.04 * Math.sin(time * 20 + s.tx);
      r.world.billboard(r.rects['bile' + (Math.floor(time * 12) & 1)], rx, rz, s.x, s.y - sz * 0.5, s.z, sz, sz, WHITE);
      const fy = (A.inLava(s.tx, s.tz) ? A.surfaceAt(s.tx, s.tz) : Math.max(A.groundAt(s.tx, s.tz), g.flood.level)) + 0.03;
      const k = clamp(s.t / s.T, 0, 1);
      const pulse = 0.65 + 0.35 * Math.sin(time * 26);
      r.add.ring(s.tx, fy, s.tz, GLOB_R * (1.8 - 0.8 * k), BILE[0], BILE[1], BILE[2], 0.3 + 0.5 * k);
      r.add.floorDisc(s.tx, fy - 0.005, s.tz, GLOB_R, 0.05, 0.7, 0.5, (0.08 + 0.3 * k) * pulse);
      r.shadows.floorDisc(s.x, A.groundAt(s.x, s.z) + 0.01, s.z, 0.16, 0, 0, 0, 0.4);
    }
  }
}
