// Was alles, das langsam genug fliegt, um ihm nachzusehen, gemeinsam hat (plasma.ts, raketen.ts): wie es den Lauf verlässt, wen es berührt und
// wer in der Nähe steht, wenn es zerplatzt. Zielhöhe und Mauern fragt es bei den Bolzen des Relikts ab (bolts.ts), die im selben Raum fliegen.
import { EYE } from '../common';
import type { Enemy, V3 } from '../entities';
import type { Game } from '../game';

export interface Bahn {
  /** wo es losfliegt, und wohin (Einheitsvektor) */
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
  /** auf dieser Höhe ist das Ziel, so weit weg */
  ty: number;
  td: number;
}

/** Aus der Mündung (im Kameraraum) genau dorthin, wo das Fadenkreuz steht – oder, wenn `a` davon abweicht, daneben: Der Lauf liegt neben der Mitte */
export function abschuss(g: Game, a: number, mz: V3): Bahn {
  const dx = Math.cos(a),
    dz = Math.sin(a),
    vx = Math.cos(g.yaw),
    vz = Math.sin(g.yaw);
  let x = g.x + vx * mz[2] - vz * mz[0],
    z = g.z + vz * mz[2] + vx * mz[0];
  const y = g.eyeY + EYE + mz[1];
  // wer mit der Nase an der Mauer steht, feuert von dort, wo er steht
  if (g.bolts.solidAt(x, z, y)) {
    x = g.x;
    z = g.z;
  }
  const aim = g.bolts.aimAt(dx, dz);
  const td = Math.max(1.5, aim ? aim.t : g.arena.ray(g.x, g.z, dx, dz, 24, g.arena.shot));
  const zx = g.x + dx * td - x,
    zz = g.z + dz * td - z;
  const n = Math.hypot(zx, zz) || 1;
  return { x, y, z, dx: zx / n, dz: zz / n, ty: aim ? aim.y : y, td };
}

/** Berührt es ihn dort? `dick` = so dick ist es */
export function beruehrt(e: Enemy, x: number, y: number, z: number, dick: number): boolean {
  const ex = e.x - x,
    ez = e.z - z,
    rr = e.def.hitR + dick;
  return ex * ex + ez * ez <= rr * rr && Math.abs(e.y + e.def.fly + e.def.h * 0.5 - y) <= e.def.h * 0.5 + 0.6;
}

/** Jeder, den es dort in `R` Schritt Umkreis erwischt, sofern keine Mauer dazwischensteht: (dx, dz) = Richtung zu ihm, d = so weit weg, cy = seine Mitte */
export function rundum(g: Game, x: number, y: number, z: number, R: number, hoch: number, tut: (e: Enemy, dx: number, dz: number, d: number, cy: number) => void): void {
  for (const e of g.enemies) {
    if (!g.solidFoe(e)) continue;
    const dx = e.x - x,
      dz = e.z - z,
      d = Math.hypot(dx, dz);
    const cy = e.y + e.def.fly + e.def.h * 0.5;
    if (d > R + e.def.radius || Math.abs(cy - y) > hoch || !g.arena.los(x, z, e.x, e.z, g.arena.shot)) continue;
    const n = d || 1;
    tut(e, dx / n, dz / n, d, cy);
  }
}
