// Der Schlag mit der leeren Waffe – für jede, die der Spieler im Turm in Händen hält: wen er träfe, und wie er trifft.
import { S_DYING } from '../common';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { blow } from '../../klang/pistole';

/** So weit reicht er, von Rand zu Rand */
const REACH = 1.15;

/** Alle vor ihm, die so nah sind (von Rand zu Rand) und so genau vor ihm (Kosinus des Winkels), ohne Wand dazwischen: der Nächste zuerst */
export function before(g: Game, reach: number, cone: number): Enemy[] {
  const fx = Math.cos(g.yaw),
    fz = Math.sin(g.yaw);
  const gap = (e: Enemy): number => Math.hypot(e.x - g.x, e.z - g.z) - e.def.radius;
  return g.enemies
    .filter((e) => {
      const dx = e.x - g.x,
        dz = e.z - g.z;
      const d = Math.hypot(dx, dz) || 0.01;
      return e.state !== S_DYING && Math.abs(e.y - g.y) <= 0.9 && gap(e) < reach && (dx * fx + dz * fz) / d >= cone && g.arena.los(g.x, g.z, e.x, e.z, g.arena.shot);
    })
    .sort((a, b) => gap(a) - gap(b));
}

/** Wen ein Schlag jetzt träfe */
export const foe = (g: Game): Enemy | null => before(g, REACH, 0.6)[0] ?? null;

/** Er trifft: Schaden, und so lange (s) ist der andere benommen. Laut ist er nicht: Posten nebenan hören ihn nicht. */
export function strike(g: Game, damage: number, daze: number): void {
  const e = foe(g);
  if (!e) return;
  const fx = Math.cos(g.yaw),
    fz = Math.sin(g.yaw);
  g.sfx.play(blow, 1);
  g.shake = Math.min(1.7, g.shake + 0.45);
  g.damage(e, damage + g.perks.heavy, fx * 2.2, fz * 2.2, e.x - fx * e.def.radius, e.y + e.def.h * 0.8, e.z - fz * e.def.radius, true);
  if (e.state !== S_DYING) g.brood.stun(e, daze);
}
