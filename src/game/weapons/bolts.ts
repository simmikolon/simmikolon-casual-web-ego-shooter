// Plasmabolzen: schnelle Kugeln aus Licht, die Schilde brechen, vom Lauf bis zum Einschlag. Sprengen tun sie nichts.
//
// Von außen: das Relikt und die Kern-Entladung feuern sie ab (fire), Game.draw() ruft lights und draw an ihrer Stelle; die Kugeln der
// Plasmakanone (plasma.ts) fragen hier nach Ziel und Mauern.
import type { Bolt, Enemy, V3 } from '../entities';
import type { Game } from '../game';
import type { LightSet, Renderer, RGB } from '../../gfx/renderer';
import { rand } from '../../core/util';
import { FLUG_BILDER } from '../../art/deko/geschosse';
import { away, EYE, WHITE } from '../common';

const SPEED = 28,
  LIFE = 1.3;

export class Bolts {
  list: Bolt[] = [];

  constructor(private readonly g: Game) {}

  /** Ein Bolzen in Richtung a, aus der Mündung (im Kameraraum) */
  fire(a: number, mz: V3, dmg: number, col: RGB): void {
    const g = this.g;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    let x = g.x + fx * mz[2] - fz * mz[0],
      z = g.z + fz * mz[2] + fx * mz[0];
    const y = g.eyeY + EYE + mz[1];
    // wer mit der Nase an der Mauer steht, feuert von dort, wo er steht
    if (this.solidAt(x, z, y)) {
      x = g.x;
      z = g.z;
    }
    const aim = this.aimAt(dx, dz);
    this.list.push({
      x,
      y,
      z,
      vx: dx * SPEED,
      vz: dz * SPEED,
      t: 0,
      life: LIFE,
      y0: y,
      ty: aim ? aim.y : y,
      td: aim ? Math.max(0.5, aim.t) : 1,
      s: 0,
      hit: null,
      seed: Math.random() * 6.283,
      dmg,
      col,
    });
  }

  /** Einmal je Bild. */
  update(dt: number): void {
    if (!this.list.length) return;
    const g = this.g;
    for (const m of this.list) {
      let left = dt;
      while (left > 0 && m.t < m.life) {
        const h = Math.min(left, 0.2 / SPEED);
        left -= h;
        m.t += h;
        m.s += SPEED * h;
        m.y = m.y0 + (m.ty - m.y0) * Math.min(1, m.s / m.td);
        const nx = m.x + m.vx * h,
          nz = m.z + m.vz * h;
        if (this.solidAt(nx, nz, m.y)) {
          m.life = m.t;
          break;
        }
        m.x = nx;
        m.z = nz;
        for (const e of g.enemies) {
          if (!g.solidFoe(e)) continue;
          const ex = e.x - m.x,
            ez = e.z - m.z;
          const rr = e.def.hitR + 0.22;
          if (ex * ex + ez * ez > rr * rr) continue;
          if (Math.abs(e.y + e.def.fly + e.def.h * 0.5 - m.y) > e.def.h * 0.5 + 0.55) continue;
          m.hit = e;
          m.life = m.t;
          break;
        }
      }
      if (m.t >= m.life) this.ends(m);
      else if (Math.random() < dt * 22) {
        g.parts.spawn(m.x, m.y, m.z, rand(-0.5, 0.5), rand(-0.3, 0.6), rand(-0.5, 0.5), rand(0.12, 0.22), 0.024, m.col, 0, 1, true);
      }
    }
    this.list = this.list.filter((m) => m.t < m.life);
  }

  /** Einschlag oder Ende seines Flugs */
  private ends(m: Bolt): void {
    const g = this.g;
    const { col } = m;
    if (m.hit) g.damage(m.hit, m.dmg, (m.vx / SPEED) * 0.3, (m.vz / SPEED) * 0.3, m.x, m.y, m.z, true, true);
    g.parts.burst(m.x, m.y, m.z, 6, col, 3.2, 0.3, 0.026, 1.2, 1, true);
    g.fumes.spark(m.x, m.y, m.z, col, 0.6);
    g.flashes.push({ x: m.x, y: m.y, z: m.z, radius: 2.6, col, t: 0, life: 0.12, ball: 0.12 });
    g.sfx.plasmaHit(1 / (1 + Math.hypot(g.x - m.x, g.z - m.z) * 0.1));
  }

  /** Wohin zielt das Fadenkreuz? Höhe und Abstand des vordersten Monsters – oder null, wenn dort keins steht. */
  aimAt(dx: number, dz: number): { y: number; t: number } | null {
    const g = this.g;
    const A = g.arena;
    const maxT = A.ray(g.x, g.z, dx, dz, 40, A.shot);
    let best: Enemy | null = null,
      bt = maxT;
    for (const e of g.enemies) {
      const t = g.rayHit(e, dx, dz, bt);
      if (t >= 0) {
        best = e;
        bt = t;
      }
    }
    return best ? { y: best.y + best.def.fly + best.def.h * 0.5, t: bt } : null;
  }

  /** Steckt an dieser Stelle auf Höhe y eine Mauer oder das Gelände? */
  solidAt(x: number, z: number, y: number): boolean {
    const g = this.g;
    const A = g.arena;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= A.w || cz >= A.h || A.shot[cz * A.w + cx] === 1) return true;
    return A.hasHeights && A.groundAt(x, z) > y + 0.05;
  }

  /** Nur jeder dritte wirft Licht, sonst sind die Lichter schnell aufgebraucht. */
  lights(L: LightSet): void {
    for (let i = 0; i < this.list.length; i += 3) {
      const { x, y, z, col } = this.list[i];
      L.add(x, y, z, 3, col[0] * 0.9, col[1] * 0.9, col[2] * 0.9);
    }
  }

  draw(r: Renderer, rx: number, rz: number): void {
    for (const m of this.list) {
      const f = Math.floor(m.t * 16 + m.seed) % FLUG_BILDER,
        d = Math.hypot(m.x - this.g.x, m.z - this.g.z),
        k = away(d);
      r.world.billboard(r.prop('bolt' + f, d)!, rx, rz, m.x, m.y - 0.16, m.z, 0.32, 0.32, WHITE, WHITE, 1, 0, 0.7 * k);
      r.add.disc(rx, rz, m.x, m.y, m.z, 0.42, m.col[0], m.col[1], m.col[2], 0.12 + 0.18 * k);
    }
  }
}
