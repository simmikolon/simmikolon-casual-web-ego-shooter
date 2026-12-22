// Sog-Kern: ein Schlund, der die Brut an sich reißt, in seinem Inneren zermalmt und am Ende in sich
// zusammenfällt.
//
// Von außen: der Schuss, die Kern-Entladung und ein berstender Versuchstank (mechanics/lab.ts) reißen ihn
// auf (open); Game.draw() ruft lights und draw an ihrer Stelle.
import type { Vortex } from '../entities';
import type { Game } from '../game';
import type { LightSet, Renderer } from '../../gfx/renderer';
import { rand } from '../../core/util';
import { S_DYING, S_SPAWN, WHITE } from '../common';
import { CORES } from '../data/arms';

/**
 * Sog: der Schlund zieht in diesem Umkreis, zermalmt in seinem Inneren im Takt und fällt nach
 * seiner Dauer in sich zusammen. Ein Schuss in einen offenen Schlund füttert ihn, statt einen
 * zweiten aufzureißen.
 */
const PULL_R = 3.6,
  PULL_CORE = 1.35,
  PULL_LIFE = 1.5,
  PULL_FORCE = 32,
  PULL_TICK = 0.4,
  PULL_END = 1,
  PULL_MERGE = 1.3;

export class Vortices {
  list: Vortex[] = [];

  constructor(private readonly g: Game) {}

  /** Sog-Kern: reißt am Einschlag einen Schlund auf – oder füttert den, der dort schon offen ist. */
  open(x: number, z: number, size = 1): void {
    const g = this.g;
    for (const v of this.list) {
      if (Math.hypot(v.x - x, v.z - z) > PULL_MERGE * v.size) continue;
      v.life = Math.max(v.life, Math.min(v.life + 0.45, v.t + PULL_LIFE));
      v.size = Math.min(1.45, Math.max(v.size, size) + 0.1);
      return;
    }
    const y = g.arena.groundAt(x, z);
    this.list.push({ x, y, z, t: 0, life: PULL_LIFE, tick: PULL_TICK * 0.5, size, seed: Math.random() * 6.283 });
    g.flashes.push({ x, y: y + 0.5, z, radius: 5, col: CORES.pull.col, t: 0, life: 0.3, ball: 0 });
    g.sfx.vortex(1 / (1 + Math.hypot(g.x - x, g.z - z) * 0.08));
  }

  /** Einmal je Bild. */
  update(dt: number): void {
    if (!this.list.length) return;
    const g = this.g;
    const A = g.arena;
    const col = CORES.pull.col;
    for (const v of this.list) {
      v.t += dt;
      const end = v.t >= v.life;
      const R = PULL_R * v.size,
        inner = PULL_CORE * v.size;
      v.tick -= dt;
      const bite = v.tick <= 0;
      if (bite) v.tick += PULL_TICK;
      for (const e of g.enemies) {
        if (e.state === S_DYING || e.state === S_SPAWN) continue;
        const dx = v.x - e.x,
          dz = v.z - e.z;
        const d = Math.hypot(dx, dz);
        if (d > R + e.def.radius || Math.abs(e.y - v.y) > 1.6 || !A.los(v.x, v.z, e.x, e.z, A.shot)) continue;
        const n = d || 1;
        const lord = e.type === 'lord';
        if (!lord && !end && d > 0.2) {
          // schwere Brocken zieht er langsamer; am Rand zerrt er schwächer als in der Mitte
          const f = PULL_FORCE * (0.35 + 0.65 * Math.min(1, e.def.knock / 3.2)) * (0.4 + 0.6 * (1 - d / (R + e.def.radius)));
          e.kx += (dx / n) * f * dt;
          e.kz += (dz / n) * f * dt;
        }
        if (d > inner + e.def.radius || !g.solidFoe(e)) continue;
        const cy = e.y + e.def.fly + e.def.h * 0.5;
        if (end) {
          // er fällt in sich zusammen: ein letzter Schlag, der alles wieder auseinanderwirft
          if (!lord) {
            e.kx -= (dx / n) * 3.5;
            e.kz -= (dz / n) * 3.5;
          }
          g.damage(e, PULL_END, 0, 0, e.x, cy, e.z, true);
          e.flash = Math.min(e.flash, 0.6);
        } else if (bite) {
          g.damage(e, 1, 0, 0, e.x, cy, e.z, true);
          e.flash = Math.min(e.flash, 0.4);
        }
      }
      const near = Math.hypot(v.x - g.x, v.z - g.z) < 20;
      if (end) {
        g.parts.burst(v.x, v.y + 0.5, v.z, 22, col, 5.5, 0.5, 0.055, 2);
        g.parts.burst(v.x, v.y + 0.5, v.z, 7, WHITE, 3, 0.35, 0.045, 2);
        g.flashes.push({ x: v.x, y: v.y + 0.5, z: v.z, radius: 6, col, t: 0, life: 0.28, ball: 0.45 });
        g.rings.push({ x: v.x, z: v.z, radius: inner * 1.7, col, t: 0, life: 0.3, glow: 0 });
        g.sfx.vortexEnd(1 / (1 + Math.hypot(g.x - v.x, g.z - v.z) * 0.08));
      } else if (near) {
        // Staub, der mit Drall hineinstürzt
        for (let k = dt * 80; k > Math.random(); k--) {
          const a = Math.random() * 6.283,
            rr = R * rand(0.4, 1);
          const sp = rr / 0.42;
          const c = Math.cos(a),
            s = Math.sin(a);
          const j = rand(0.6, 1.2);
          g.parts.spawn(v.x + c * rr, v.y + rand(0.05, 1.1), v.z + s * rr, (-c - s * 0.55) * sp, 0, (-s + c * 0.55) * sp, 0.4, 0.045, [col[0] * j, col[1] * j, col[2] * j], 0, 1);
        }
      }
    }
    this.list = this.list.filter((v) => v.t < v.life);
  }

  /** Violettes Glimmen. */
  lights(L: LightSet, time: number): void {
    for (const v of this.list) {
      const k = Math.min(1, v.t * 6, (v.life - v.t) * 5) * (0.8 + 0.2 * Math.sin(time * 23 + v.seed));
      L.add(v.x, v.y + 0.6, v.z, 4.6 * v.size, 0.55 * k, 0.32 * k, 0.95 * k);
    }
  }

  /** Der dunkle Grund, die Ringe, die hineinstürzen, und das grelle Auge. */
  draw(r: Renderer, time: number, rx: number, rz: number): void {
    const g = this.g;
    const A = g.arena;
    for (const v of this.list) {
      const c = CORES.pull.col;
      const k = Math.min(1, v.t * 6, (v.life - v.t) * 5);
      const R = PULL_R * v.size;
      const fy = Math.max(A.groundAt(v.x, v.z), g.flood.level) + 0.03;
      // ein dunkler Grund, in den Ring um Ring hineinstürzt
      r.shadows.floorDisc(v.x, fy - 0.01, v.z, PULL_CORE * v.size * 1.5, 0, 0, 0, 0.75 * k);
      for (let i = 0; i < 3; i++) {
        const ph = (time * 1.9 + i / 3 + v.seed) % 1;
        r.add.ring(v.x, fy, v.z, 0.25 + R * 0.8 * (1 - ph), c[0], c[1], c[2], 0.65 * k * ph);
      }
      // das Auge: ein greller Punkt, der pulsiert
      const pulse = v.size * (0.8 + 0.2 * Math.sin(time * 23 + v.seed));
      r.add.disc(rx, rz, v.x, v.y + 0.55, v.z, 0.36 * pulse, c[0], c[1], c[2], 0.8 * k);
      r.add.disc(rx, rz, v.x, v.y + 0.55, v.z, 0.15 * pulse, 1, 1, 1, 0.9 * k);
    }
  }
}
