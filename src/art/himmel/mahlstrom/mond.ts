// Der Mond im Auge des Wirbels: groß, bleich, von Einschlägen zernarbt. Von einem gehen Strahlen über die halbe Kugel.
import { clamp } from '../../../core/util';
import { rausch, stufe } from '../feld';
import { MOND } from './masse';

/** Halbmesser in Himmelspunkten */
export const MOND_R = 29.5;
const M = (MOND - 1) / 2;

/** Krater: Ort und Halbmesser (Mondradien), Tiefe */
const KRATER = [
  [0.3, -0.46, 0.15, 1.1],
  [-0.5, 0.5, 0.2, 0.9],
  [-0.1, 0.72, 0.12, 0.8],
  [0.5, 0.52, 0.13, 0.9],
  [0.76, 0.1, 0.11, 0.8],
  [-0.8, 0.08, 0.13, 0.8],
  [-0.56, -0.5, 0.17, 0.9],
  [-0.14, -0.76, 0.11, 0.9],
  [0.68, -0.46, 0.09, 0.8],
  [0.04, 0.3, 0.08, 0.7],
  [-0.3, 0.16, 0.06, 0.7],
  [0.32, 0.16, 0.05, 0.6],
  [-0.2, -0.3, 0.07, 0.7],
  [0.1, -0.12, 0.045, 0.6],
] as const;

function boden(x: number, y: number): number {
  let h = (rausch(x * 6 + 20, y * 6 + 20, 99, 701) - 0.5) * 0.08 + (rausch(x * 13 + 20, y * 13 + 20, 99, 702) - 0.5) * 0.05;
  for (const [kx, ky, r, t] of KRATER) {
    const d = Math.hypot(x - kx, y - ky) / r;
    if (d < 1.5) h += t * r * (d < 1 ? 0.55 * (d * d * 1.5 - 1) : 0.56 * (1.5 - d));
  }
  return h;
}

/** Helligkeit des Gesteins 0..1, oder −1: da ist kein Mond */
export function mond(i: number, j: number): number {
  const x = (i - M) / MOND_R,
    y = (j - M) / MOND_R;
  const rr = x * x + y * y;
  if (rr > 1) return -1;
  const z = Math.sqrt(1 - rr),
    e = 0.04;
  // Licht von rechts oben: links unten versinkt die Kugel im Schatten
  const nx = x - (boden(x + e, y) - boden(x - e, y)) * 4,
    ny = y - (boden(x, y + e) - boden(x, y - e)) * 4,
    l = Math.hypot(nx, ny, z);
  const licht = clamp((nx * 0.52 + ny * 0.5 + z * 0.7) / l + 0.08, 0, 1);
  const meer = stufe(0.4, 0.62, rausch(x * 2.3 + 11, y * 2.3 + 10, 99, 703) * 0.7 + rausch(x * 6 + 11, y * 6 + 10, 99, 704) * 0.3) * 0.42;
  // die Strahlen des großen Einschlags
  const [kx, ky] = KRATER[0];
  const d = Math.hypot(x - kx, y - ky),
    w = Math.atan2(y - ky, x - kx);
  const strahl = stufe(0.62, 0.86, rausch((w / Math.PI + 1) * 9, 0.5, 18, 705)) * stufe(1.15, 0.2, d) * stufe(0.13, 0.2, d);
  return clamp((0.08 + 0.92 * licht) * (1 - meer * (1 - 0.7 * strahl)) + 0.16 * strahl * licht, 0.05, 1);
}
