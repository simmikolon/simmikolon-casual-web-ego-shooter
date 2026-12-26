// Was die Gegner-KI (ai/) gemeinsam braucht: Arbeitsspeicher, über den die Methoden ihr Ergebnis
// zurückgeben, ohne je Monster und Bild ein Objekt anzulegen – und der Satz, den mehrere können. Kein Zufall, kein Spielstand.
import type { Arena } from '../arena';
import type { Enemy } from '../entities';
import { DASH_STEP } from '../common';

/** Die Wunschbewegung (Einheiten je Sekunde), die eine KI für ihr Monster zuletzt gewählt hat */
export const tmpDir = { x: 0, z: 0 };
/** Der Luftraum an einer Stelle: so tief (lo) und so hoch (hi) darf ein Flieger dort sein */
export const tmpAir = { lo: 0, hi: 0 };

/**
 * Im Satz (S_LEAP): ein Stück weiter in Richtung leapX/leapZ, in kleinen Schritten, damit er nicht durch eine Mauer schlägt. Er trägt über die
 * Glut und eine halbe Etage hinauf. true, wenn es an einer Mauer nicht weiterging. Zählt leapT herunter.
 */
export function glide(A: Arena, e: Enemy, speed: number, dt: number): boolean {
  let left = speed * Math.min(dt, e.leapT);
  e.leapT -= dt;
  const r = e.def.radius * 0.8;
  let bumped = false;
  while (left > 0 && !bumped) {
    const s = Math.min(0.2, left);
    const x0 = e.x,
      z0 = e.z;
    if (A.hasHeights) A.moveStep(e, e.leapX * s, e.leapZ * s, r, DASH_STEP);
    else A.move(e, e.leapX * s, e.leapZ * s, r);
    // eine Ecke streifen bremst ihn nicht – erst eine Mauer, an der es nicht weitergeht
    bumped = Math.hypot(e.x - x0, e.z - z0) < s * 0.4;
    left -= s;
  }
  if (A.hasHeights) {
    e.y = Math.max(e.y, A.groundBox(e.x, e.z, r));
    e.vy = 0;
  }
  e.vx = e.vz = 0;
  return bumped;
}
