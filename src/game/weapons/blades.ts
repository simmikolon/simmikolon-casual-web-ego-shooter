// Säge-Kern: statt einer Kugel fliegt ein Sägeblatt. Es durchschlägt, was ihm im Weg steht, prallt von
// Mauern ab, folgt dem Gelände und zerspringt, wenn es stumpf ist. (Die Kettensäge: arms.ts.)
//
// Von außen: der Schuss und die Kern-Entladung werfen sie (throw), Game.draw() ruft lights und draw an ihrer Stelle.
import type { Blade } from '../entities';
import type { Game } from '../game';
import type { LightSet, Renderer } from '../../gfx/renderer';
import { clamp, rand } from '../../core/util';
import { SPARK, WHITE } from '../common';
import { CORES } from '../data/arms';
import { TANK_HP } from '../mechanics/lab';

/**
 * Säge: Tempo, Flugzeit und Schaden eines Blatts; so oft prallt es ab, frühestens nach dieser
 * Pause trifft es dasselbe Monster noch einmal, und nach so vielen Schnitten ist es stumpf.
 */
const SAW_SPEED = 13,
  SAW_LIFE = 2.2,
  SAW_DMG = 1.75,
  SAW_BOUNCES = 3,
  SAW_REHIT = 0.6,
  SAW_CUTS = 6;
/** So hoch über dem Boden fliegt es */
const SAW_Y = 0.45;

/** Ein Blatt, wie es die Waffe wirft: Schaden je Schnitt, so viele Schnitte, so groß */
export interface Blank {
  dmg: number;
  cuts: number;
  size: number;
}
const BLANK: Blank = { dmg: SAW_DMG, cuts: SAW_CUTS, size: 1 };

export class Blades {
  list: Blade[] = [];

  constructor(private readonly g: Game) {}

  /** Säge-Kern: wirft ein Sägeblatt in Richtung a. lat = seitlicher Versatz der feuernden Waffe. */
  throw(a: number, lat = 0, { dmg, cuts, size } = BLANK): void {
    const g = this.g;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const y = g.y + SAW_Y;
    let x = g.x + dx * 0.45 - dz * lat * 0.6,
      z = g.z + dz * 0.45 + dx * lat * 0.6;
    // wer mit der Nase an der Mauer steht, wirft es von dort, wo er steht
    if (this.blocked(x, z, y)) {
      x = g.x;
      z = g.z;
    }
    this.list.push({ x, y, z, vx: dx * SAW_SPEED, vz: dz * SAW_SPEED, t: 0, life: SAW_LIFE, bounces: SAW_BOUNCES, cuts, dmg: dmg + g.perks.heavy, size, hits: new Map(), seed: Math.random() * 6.283 });
  }

  /** Einmal je Bild. */
  update(dt: number): void {
    if (!this.list.length) return;
    const g = this.g;
    const A = g.arena;
    const col = CORES.saw.col;
    // in kleinen Schritten, damit kein Blatt durch eine Mauer oder ein Irrlicht hindurchspringt
    const step = 0.2 / SAW_SPEED;
    for (const b of this.list) {
      let left = dt;
      while (left > 0 && b.t < b.life) {
        const h = Math.min(left, step);
        left -= h;
        b.t += h;
        const nx = b.x + b.vx * h,
          nz = b.z + b.vz * h;
        let hit = false;
        if (this.blocked(nx, b.z, b.y)) {
          b.vx = -b.vx;
          hit = true;
        } else b.x = nx;
        if (this.blocked(b.x, nz, b.y)) {
          b.vz = -b.vz;
          hit = true;
        } else b.z = nz;
        if (hit) {
          // prallt ab – nach dem letzten Mal zerspringt es
          if (--b.bounces < 0) b.life = b.t;
          g.parts.burst(b.x, b.y, b.z, 6, SPARK, 3.2, 0.3, 0.04, 1.5);
          g.sfx.sawBounce(1 / (1 + Math.hypot(g.x - b.x, g.z - b.z) * 0.12));
        }
        // folgt dem Gelände: Treppen hinauf, über Kanten hinab
        if (A.hasHeights) b.y += clamp(A.groundAt(b.x, b.z) + SAW_Y - b.y, -8 * h, 8 * h);
        const l = Math.hypot(b.vx, b.vz) || 1;
        for (const e of g.enemies) {
          if (!g.solidFoe(e)) continue;
          const ex = e.x - b.x,
            ez = e.z - b.z;
          const rr = e.def.hitR + 0.24;
          if (ex * ex + ez * ez > rr * rr) continue;
          const cy = e.y + e.def.fly + e.def.h * 0.5;
          if (Math.abs(cy - b.y) > e.def.h * 0.5 + 0.45) continue;
          const last = b.hits.get(e);
          if (last !== undefined && b.t - last < SAW_REHIT) continue;
          b.hits.set(e, b.t);
          g.damage(e, b.dmg, (b.vx / l) * 0.45, (b.vz / l) * 0.45, b.x, b.y, b.z, true);
          // nach dem letzten Schnitt zerspringt es
          if (--b.cuts <= 0) {
            b.life = b.t;
            break;
          }
        }
        // am Glas eines Versuchstanks zerspringt es – und der Tank gleich mit
        if (b.t < b.life && g.lab.tanks.length) {
          const tk = g.lab.tankAt(b.x, b.z, 0.2);
          if (tk) {
            g.lab.hitTank(tk, TANK_HP);
            b.life = b.t;
          }
        }
      }
      if (b.t >= b.life) {
        g.parts.burst(b.x, b.y, b.z, 8, col, 3, 0.35, 0.045, 1.5);
        g.parts.burst(b.x, b.y, b.z, 4, WHITE, 2, 0.25, 0.04, 1.5);
      } else if (Math.random() < dt * 46) {
        // Funkenspur
        g.parts.spawn(b.x, b.y - 0.12, b.z, -b.vx * 0.12 + rand(-0.8, 0.8), rand(0.4, 1.8), -b.vz * 0.12 + rand(-0.8, 0.8), rand(0.18, 0.32), 0.035, Math.random() < 0.5 ? SPARK : col, 7, 1);
      }
    }
    this.list = this.list.filter((b) => b.t < b.life);
  }

  /** Rotes Glimmen: nur jedes zweite Blatt wirft Licht, sonst sind die Lichter schnell aufgebraucht. */
  lights(L: LightSet): void {
    for (let i = 0; i < this.list.length; i += 2) L.add(this.list[i].x, this.list[i].y, this.list[i].z, 2.6, 0.9, 0.2, 0.22);
  }

  /** Das wirbelnde Blatt, sein Schein und sein Schatten. */
  draw(r: Renderer, rx: number, rz: number): void {
    const A = this.g.arena;
    for (const b of this.list) {
      const c = CORES.saw.col;
      const sz = 0.46 * b.size;
      r.world.billboard(r.rects[Math.floor(b.t * 26 + b.seed) & 1 ? 'saw1' : 'saw0'], rx, rz, b.x, b.y - sz * 0.5, b.z, sz, sz, WHITE);
      r.add.disc(rx, rz, b.x, b.y, b.z, 0.34 * b.size, c[0], c[1] * 0.6, c[2] * 0.6, 0.22);
      r.shadows.floorDisc(b.x, A.groundAt(b.x, b.z) + 0.01, b.z, 0.17, 0, 0, 0, 0.4);
    }
  }

  /** Hält eine Mauer – oder eine Kante, die zu hoch ist – ein Sägeblatt auf Höhe y auf? */
  private blocked(x: number, z: number, y: number): boolean {
    const g = this.g;
    const A = g.arena;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= A.w || cz >= A.h || A.shot[cz * A.w + cx] === 1) return true;
    return A.hasHeights && A.groundAt(x, z) > y - SAW_Y + 0.4;
  }
}
