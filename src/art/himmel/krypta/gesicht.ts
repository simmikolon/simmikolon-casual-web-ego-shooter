// Die Aschekönige in den Wolken: Manchmal ballt sich die Asche für ein paar Atemzüge zu einem gekrönten Schädel, der das Maul aufreißt. Gemalt ist nur,
// wo sie heller wird und wo sie fehlt (0.5 = wie sonst).
import { clamp } from '../../../core/util';
import { rausch, stufe } from '../feld';
import { GESICHT_H, GESICHT_W } from './masse';

const oval = (x: number, y: number, cx: number, cy: number, rx: number, ry: number): number => Math.hypot((x - cx) / rx, (y - cy) / ry);

/** Schräge der Augen, wie weit das Maul offen steht, Neigung des Kopfes */
const KOEPFE = [
  { schraeg: 0.4, maul: 0.24, neigung: 0.08 },
  { schraeg: 0.2, maul: 0.31, neigung: -0.14 },
  { schraeg: 0.55, maul: 0.17, neigung: 0.2 },
] as const;

/** wie stark die Asche hier vom Gesicht geprägt ist (−1 = Loch, 1 = hell); y nach oben */
export function gesicht(k: number, i: number, j: number): number {
  const K = KOEPFE[k];
  const Y = (j + 0.5 - GESICHT_H / 2) / (GESICHT_H / 2),
    x = (i + 0.5 - GESICHT_W / 2) / (GESICHT_H / 2) + Y * K.neigung,
    a = Math.abs(x);
  let v = 0;
  if (Y > 0.4) {
    // Krone: Reif und fünf Zacken
    const q = Math.round(x / 0.25);
    if (Y < 0.54) v = a < 0.62 ? 0.75 : 0;
    else if (Math.abs(q) <= 2) v = 0.7 * stufe(0.02, -0.03, Math.abs(x - q * 0.25) - 0.1 * (1 - (Y - 0.54) / (0.44 - Math.abs(q) * 0.08)));
    if (Y > 0.44 && Y < 0.5 && Math.abs(((x / 0.2 + 9.5) % 1) - 0.5) < 0.22 && a < 0.55) v = -0.4;
  } else {
    const breit = Y > -0.2 ? 0.56 : 0.56 - (-0.2 - Y) * 0.42;
    const drin = stufe(0.05, -0.08, a - breit) * stufe(-1, -0.8, Y);
    v = 0.3 * drin;
    v += 0.5 * drin * stufe(0.1, 0, Math.abs(Y - 0.27 - a * K.schraeg * 0.25));
    v += 0.6 * drin * stufe(1, 0.3, oval(a, Y, 0.38, -0.12, 0.17, 0.1));
    v -= 1.7 * stufe(1.15, 0.65, oval(a, Y - (a - 0.26) * K.schraeg, 0.26, 0.08, 0.16, 0.14));
    v -= 1.3 * stufe(1.2, 0.7, oval(a, Y, 0.045, -0.16, 0.05, 0.09));
    v -= 1.8 * stufe(1.1, 0.75, oval(x, Y, 0, -0.42 - K.maul * 0.5, 0.25, K.maul));
    // Zähne am Rand des Mauls
    if (Math.abs(Y + 0.4 - K.maul * 0.42) < 0.05 && a < 0.24 && ((x + 3) / 0.09) % 1 < 0.6) v = 0.7;
  }
  v *= 0.72 + 0.56 * rausch(i * 0.2, j * 0.2, 999, 161 + k);
  return clamp(v, -1, 1);
}
