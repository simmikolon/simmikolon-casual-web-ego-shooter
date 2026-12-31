// Der Mond steht im Auge des Sturms wie eine Regenbogenhaut: fahles Gestein, dessen Rinnen alle auf die Mitte zulaufen, außen ein dunkler Saum.
// Die Pupille setzt der Shader hinein, denn sie bewegt sich. Steigt der Fürst herauf, füllen sich die Rinnen.
import { clamp } from '../../../core/util';
import { rausch, stufe } from '../feld';
import { IRIS, IRIS_R } from './masse';

/** Krater: Ort und Halbmesser (Mondradien) */
const KRATER = [
  [-0.5, 0.52, 0.16], [0.62, 0.3, 0.13], [0.3, -0.66, 0.15], [-0.7, -0.2, 0.12], [0.12, 0.78, 0.1], [-0.3, -0.76, 0.09], [0.78, -0.24, 0.08],
] as const;

/** Punkt des Bildes, y nach oben: wie hell das Gestein ist und wie viel Glut in seinen Rinnen steht – null = nicht mehr Mond */
export function iris(i: number, j: number): { hell: number; glut: number } | null {
  const x = (i + 0.5 - IRIS / 2) / IRIS_R,
    y = (j + 0.5 - IRIS / 2) / IRIS_R;
  const d = Math.hypot(x, y);
  if (d > 1) return null;
  const w = (Math.atan2(y, x) / (Math.PI * 2) + 1) % 1;
  // Rinnen: grobe und feine Fasern, die zur Mitte laufen und dabei zittern
  const z = 0.012 * Math.sin(d * 16 + w * 30);
  const grob = rausch((w + z) * 34, d * 2.2, 34, 401),
    fein = rausch((w - z) * 76, d * 4, 76, 402);
  let hell = 0.42 + 0.42 * grob + 0.22 * fein;
  // die Krause um die Pupille ist am hellsten, der Rand am dunkelsten
  hell *= 0.72 + 0.5 * stufe(0.72, 0.4, d);
  hell *= 1 - 0.72 * stufe(0.8, 0.97, d);
  for (const [kx, ky, r] of KRATER) {
    const k = Math.hypot(x - kx, y - ky) / r;
    if (k < 1.25) hell += k < 1 ? (x - kx + y - ky) / r * -0.12 - 0.1 : 0.12;
  }
  const glut = stufe(0.62, 0.86, 1 - grob) * stufe(0.98, 0.8, d);
  return { hell: clamp(hell, 0.06, 1), glut };
}
