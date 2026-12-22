// Geister-Kern: was mit ihm fällt, kehrt als Geist zurück, jagt die nächste Brut durch Mauern hindurch
// und vergeht an ihr.
//
// Von außen: kill() in Game ruft sie herbei (haunt) – außer ein Geist selbst hat getötet (haunted) –, die
// Kern-Entladung eine ganze Schar. Game.draw() ruft lights und draw an ihrer Stelle.
import type { Enemy, Wisp } from '../entities';
import type { Game } from '../game';
import type { LightSet, Renderer } from '../../gfx/renderer';
import { rand } from '../../core/util';
import { WHITE } from '../common';
import { CORES } from '../data/arms';

/**
 * Geister: was mit geladenem Kern fällt, kehrt als Geist zurück, sucht sich die nächste Brut –
 * durch Mauern hindurch – und trifft sie mit diesem Schaden. So viele sind höchstens unterwegs.
 */
const GHOST_DMG = 1.75,
  GHOST_SPEED = 12.5,
  GHOST_RANGE = 15,
  GHOST_MAX = 20;
/** ... und so lange */
const GHOST_LIFE = 3.2;

export class Wisps {
  list: Wisp[] = [];
  /** gerade schlägt ein Geist zu (was dabei fällt, kehrt nicht wieder) */
  haunted = false;

  constructor(private readonly g: Game) {}

  /** Geister-Kern: ein Gefallener kehrt als Geist zurück. kick = wie heftig er aus dem Leib fährt. */
  haunt(x: number, y: number, z: number, kick = 2.6): void {
    const g = this.g;
    if (this.list.length >= GHOST_MAX) return;
    const a = Math.random() * 6.283;
    this.list.push({ x, y, z, vx: Math.cos(a) * kick, vy: rand(2.4, 3.6), vz: Math.sin(a) * kick, t: 0, target: null, seed: a });
    g.sfx.wisp();
  }

  /** Die nächste Brut, die nicht schon genug Geister am Hals hat. */
  private target(w: Wisp): Enemy | null {
    const g = this.g;
    let best: Enemy | null = null;
    let bd = GHOST_RANGE * GHOST_RANGE;
    for (const e of g.enemies) {
      if (!g.solidFoe(e)) continue;
      const d2 = (e.x - w.x) * (e.x - w.x) + (e.z - w.z) * (e.z - w.z);
      if (d2 >= bd) continue;
      let due = 0;
      for (const o of this.list) if (o.target === e) due += GHOST_DMG;
      if (due >= e.hp + e.ward) continue;
      bd = d2;
      best = e;
    }
    return best;
  }

  /** Einmal je Bild. */
  update(dt: number): void {
    if (!this.list.length) return;
    const g = this.g;
    const col = CORES.ghost.col;
    for (const w of this.list) {
      w.t += dt;
      if (w.t < 0.2) {
        // fährt erst aus dem Gefallenen auf
        w.vy -= 7 * dt;
      } else {
        let tg = w.target;
        if (tg && !g.solidFoe(tg)) tg = null;
        if (!tg) tg = w.target = this.target(w);
        if (tg) {
          // jagt sein Ziel und wird dabei schneller – Mauern halten ihn nicht auf
          const dx = tg.x - w.x,
            dy = tg.y + tg.def.fly + tg.def.h * 0.55 - w.y,
            dz = tg.z - w.z;
          const d = Math.hypot(dx, dy, dz) || 0.001;
          const sp = Math.min(GHOST_SPEED, 4 + w.t * 16);
          const k = 1 - Math.exp(-10 * dt);
          w.vx += ((dx / d) * sp - w.vx) * k;
          w.vy += ((dy / d) * sp - w.vy) * k;
          w.vz += ((dz / d) * sp - w.vz) * k;
          if (d < tg.def.radius + 0.35) {
            w.t = GHOST_LIFE;
            g.parts.burst(w.x, w.y, w.z, 9, col, 3.2, 0.35, 0.05, 1.5);
            g.flashes.push({ x: w.x, y: w.y, z: w.z, radius: 3.2, col, t: 0, life: 0.16, ball: 0 });
            g.sfx.wispHit();
            // was ein Geist erlegt, kehrt nicht selbst wieder: sonst nähme die Kette kein Ende
            this.haunted = true;
            g.damage(tg, GHOST_DMG, (dx / d) * 0.4, (dz / d) * 0.4, w.x, w.y, w.z, true);
            this.haunted = false;
            continue;
          }
        } else {
          // niemand in Reichweite: er steigt auf und verweht
          const k = 1 - Math.exp(-3 * dt);
          w.vx -= w.vx * k;
          w.vz -= w.vz * k;
          w.vy += (0.9 - w.vy) * k;
        }
      }
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.z += w.vz * dt;
      if (Math.random() < dt * 34) g.parts.spawn(w.x + rand(-0.06, 0.06), w.y + rand(-0.06, 0.06), w.z + rand(-0.06, 0.06), 0, rand(-0.2, 0.3), 0, rand(0.2, 0.36), 0.05, [col[0] * 0.7, col[1] * 0.7, col[2] * 0.7], 0, 1);
    }
    this.list = this.list.filter((w) => w.t < GHOST_LIFE);
  }

  /** Fahles Leuchten: nur jeder dritte Geist wirft Licht, sonst sind die Lichter schnell aufgebraucht. */
  lights(L: LightSet): void {
    for (let i = 0; i < this.list.length; i += 3) L.add(this.list[i].x, this.list[i].y, this.list[i].z, 2.8, 0.28, 0.8, 0.38);
  }

  /** Der Geist und sein Schein. */
  draw(r: Renderer, rx: number, rz: number): void {
    for (const w of this.list) {
      const c = CORES.ghost.col;
      // erscheint aus dem Gefallenen und verweht am Ende
      const fade = Math.min(1, w.t * 8, (GHOST_LIFE - w.t) * 2.5);
      r.world.billboard(r.rects[Math.floor(w.t * 9 + w.seed) & 1 ? 'wisp1' : 'wisp0'], rx, rz, w.x, w.y - 0.22, w.z, 0.33, 0.42, WHITE, WHITE, fade, 0, 1);
      r.add.disc(rx, rz, w.x, w.y, w.z, 0.38, c[0], c[1], c[2], 0.26 * fade);
    }
  }
}
