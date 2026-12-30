// Säge-Kern: statt einer Kugel fliegt ein Sägeblatt. Es durchschlägt, was ihm im Weg steht, prallt von
// Mauern ab, folgt dem Gelände und zerspringt, wenn es stumpf ist.
//
// Von außen: der Schuss und die Kern-Entladung werfen sie (throw), Game.draw() ruft lights und draw an ihrer Stelle.
import type { Blade } from '../entities';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { angDiff, clamp, rand } from '../../core/util';
import { caught } from '../../klang/relikt';
import { FLUG_BILDER } from '../../art/deko/geschosse';
import { away, S_DYING, SPARK, WHITE } from '../common';
import { CORES } from '../data/arms';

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
/**
 * Ein Blatt, das zurückkommt: So lange (s) fliegt es hinaus (oder bis zur ersten Mauer), dann wendet es in einem Bogen (rad/s), wird schneller und schneidet auf dem Rückweg noch einmal
 * jeden, bis zu so viele. Wer es kommen lässt, dem fliegt es in die Waffe.
 */
const HOME_OUT = 1.05,
  HOME_SPEED = 16,
  HOME_BEND = 9,
  HOME_LIFE = 2.4,
  HOME_CUTS = 8;
/** Dabei steigt es auf Brusthöhe, und so viele Punkte lang ist seine Spur */
const HOME_Y = 1,
  TRAIL = 7;

export class Blades {
  list: Blade[] = [];

  constructor(private readonly g: Game) {}

  /** Säge-Kern: wirft ein Sägeblatt in Richtung a. lat = seitlicher Versatz der feuernden Waffe; spec: was an ihm anders ist (das Relikt). */
  throw(a: number, lat = 0, spec?: Pick<Blade, 'dmg' | 'cuts' | 'bounces' | 'heal' | 'home'>): void {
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
    this.list.push({ x, y, z, vx: dx * SAW_SPEED, vz: dz * SAW_SPEED, t: 0, life: SAW_LIFE, bounces: SAW_BOUNCES, cuts: SAW_CUTS, dmg: SAW_DMG + g.perks.heavy, heal: 0, hits: new Map(), seed: Math.random() * 6.283, ...spec });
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
        if (b.home === 1 && b.t > HOME_OUT) this.turnBack(b);
        if (b.home === 2 && this.comes(b, h)) break;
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
          if (b.home === 1) this.turnBack(b);
          else if (b.home !== 2 && --b.bounces < 0) b.life = b.t;
          g.parts.burst(b.x, b.y, b.z, 6, SPARK, 3.2, 0.3, 0.026, 1.5, 1, true);
          g.fumes.spark(b.x, b.y, b.z, SPARK, 0.55);
          g.sfx.sawBounce(1 / (1 + Math.hypot(g.x - b.x, g.z - b.z) * 0.12));
        }
        // folgt dem Gelände: Treppen hinauf, über Kanten hinab
        if (A.hasHeights) b.y += clamp(A.groundAt(b.x, b.z) + SAW_Y - b.y, -8 * h, 8 * h);
        if (b.home === 2) b.y += clamp(A.groundAt(b.x, b.z) + HOME_Y - b.y, -9 * h, 9 * h);
        if (b.trail && Math.hypot(b.x - b.trail[0], b.z - b.trail[2]) > 0.24) {
          b.trail.unshift(b.x, b.y, b.z);
          b.trail.length = Math.min(b.trail.length, 3 * TRAIL);
        }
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
          if (b.heal && e.state === S_DYING) g.heal(b.heal);
          // nach dem letzten Schnitt zerspringt es (oder kehrt um)
          if (--b.cuts <= 0) {
            if (b.home === 1) {
              this.turnBack(b);
              continue;
            }
            b.life = b.t;
            break;
          }
        }
      }
      if (b.t >= b.life) {
        g.parts.burst(b.x, b.y, b.z, 8, col, 3, 0.35, 0.026, 1.5, 1, true);
        g.parts.burst(b.x, b.y, b.z, 4, WHITE, 2, 0.25, 0.024, 1.5, 1, true);
      } else if (Math.random() < dt * 46) {
        // Funkenspur
        g.parts.spawn(b.x, b.y - 0.12, b.z, -b.vx * 0.12 + rand(-0.8, 0.8), rand(0.4, 1.8), -b.vz * 0.12 + rand(-0.8, 0.8), rand(0.18, 0.32), 0.022, Math.random() < 0.5 ? SPARK : col, 7, 1, true);
      }
    }
    this.list = this.list.filter((b) => b.t < b.life);
  }

  /** Es kehrt um: Ab jetzt schneidet es jeden noch einmal */
  private turnBack(b: Blade): void {
    b.home = 2;
    b.cuts = HOME_CUTS;
    b.life = b.t + HOME_LIFE;
    b.trail = [b.x, b.y, b.z];
    for (const [e] of b.hits) b.hits.set(e, b.t - SAW_REHIT * 0.7);
  }

  /** Auf dem Rückweg dreht es zum Spieler. true: Es ist da */
  private comes(b: Blade, h: number): boolean {
    const g = this.g;
    const dx = g.x - b.x,
      dz = g.z - b.z;
    if (dx * dx + dz * dz < 0.36) {
      b.life = b.t;
      b.cuts = 1;
      g.sfx.play(caught);
      return true;
    }
    const a = Math.atan2(b.vz, b.vx);
    // (je länger es unterwegs ist, desto enger, sonst kreiste es um ihn)
    const bend = HOME_BEND * (1 + 2 * Math.max(0, 1 - (b.life - b.t) / HOME_LIFE)) * h;
    const to = a + clamp(angDiff(Math.atan2(dz, dx), a), -bend, bend);
    b.vx = Math.cos(to) * HOME_SPEED;
    b.vz = Math.sin(to) * HOME_SPEED;
    return false;
  }

  /** Rotes Glimmen: nur jedes zweite Blatt wirft Licht, sonst sind die Lichter schnell aufgebraucht. */
  lights(L: LightSet): void {
    for (let i = 0; i < this.list.length; i += 2) {
      const { x, y, z } = this.list[i],
        k = clamp(Math.hypot(x - this.g.x, z - this.g.z) / 3.5, 0.15, 1);
      L.add(x, y, z, 2.6, 0.9 * k, 0.2 * k, 0.22 * k);
    }
  }

  /** Das wirbelnde Blatt, sein Schein und sein Schatten. */
  draw(r: Renderer, cam: Camera, rx: number, rz: number): void {
    const A = this.g.arena;
    for (const b of this.list) {
      const c = CORES.saw.col;
      // (es kommt klein aus der Mündung und ist erst ein paar Schritte weiter ganz da: sonst stünde es als Klumpen vor dem Fadenkreuz)
      const d = Math.hypot(b.x - cam.x, b.z - cam.z),
        k = clamp((d + 0.1) / 3.4, 0.14, 1),
        sz = 0.52 * k,
        // (und solange das Mündungsfeuer steht, dunkel: Es brennte sonst zu einem weißen Fleck aus)
        h = (0.5 + 0.5 * k) * (1 - 0.72 * this.g.flare.glare(d)),
        L: RGB = [h, h, h];
      r.world.billboard(r.prop('saw' + (Math.floor(b.t * 26 + b.seed) % FLUG_BILDER), d, sz)!, rx, rz, b.x, b.y - sz * 0.5, b.z, sz, sz, L);
      // (das heimkehrende glänzt wie Stahl, nicht rot: So erkennt man, was zurückkommt)
      const l = b.trail;
      if (l) {
        r.add.disc(rx, rz, b.x, b.y, b.z, 0.4 * k, 0.7, 0.82, 1, 0.26);
        for (let i = 0; i + 3 < l.length; i += 3) {
          const q = 1 - i / (3 * TRAIL);
          r.add.beam(l[i], l[i + 1], l[i + 2], l[i + 3], l[i + 4], l[i + 5], cam.x, cam.y, cam.z, 0.16 * q * k, 0.6, 0.78, 1, 0.4 * q);
        }
      }
      else r.add.disc(rx, rz, b.x, b.y, b.z, 0.34, c[0], c[1] * 0.6, c[2] * 0.6, 0.05 + 0.17 * away(d));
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
