// Wasser: wie sehr es bremst, und die Gischt am Fuß der Wasserfälle.
import type { Game } from '../game';
import type { RGB } from '../../gfx/renderer';
import { rand } from '../../core/util';

/** Wasser bremst – den Spieler wenig, Läufer deutlich; Flieger gar nicht */
export const WATER_SLOW = 0.76,
  WATER_SLOW_MOB = 0.6;
export const SPRAY: RGB = [0.62, 0.9, 0.95];

/** Gischt am Fuß der Wasserfälle – nur in Sichtweite des Spielers. */
export function spray(g: Game, dt: number): void {
  for (const f of g.arena.falls) {
    const d = Math.hypot(f.x - g.x, f.z - g.z);
    if (d > 22) continue;
    if (Math.random() > dt * 46 * f.w) continue;
    const along = rand(-0.5, 0.5) * f.w;
    const x = f.x + (f.dz !== 0 ? along : f.dx * rand(0.05, 0.4)),
      z = f.z + (f.dx !== 0 ? along : f.dz * rand(0.05, 0.4));
    // feiner Dunst, der aufsteigt und abtreibt
    if (Math.random() < 0.6) g.parts.spawn(x, f.y + rand(0, 0.25), z, f.dx * rand(0.2, 1.3) + rand(-0.3, 0.3), rand(0.5, 2.2), f.dz * rand(0.2, 1.3) + rand(-0.3, 0.3), rand(0.4, 0.9), rand(0.035, 0.06), SPRAY, 4, 0.35);
    else g.parts.spawn(x, f.y + rand(0.1, 0.5), z, f.dx * rand(0.1, 0.5), rand(0.1, 0.5), f.dz * rand(0.1, 0.5), rand(0.7, 1.5), rand(0.05, 0.085), [0.5, 0.72, 0.8], -0.5, 0.2);
  }
}
