// Asche, Qualm und Feuer über der Glutkrypta, als Dichten 0..1. Der Shader (gfx/himmel/krypta.ts) lässt die Wolken ziehen, den Qualm
// steigen und die Flammen lecken; darum schließen sich Qualm und Flammen auch in der Höhe.
import { HOCH, rausch, RUND, stufe } from '../feld';

/** geballt statt faserig: runde Buckel, dazwischen scharfe Falten */
function ballen(u: number, v: number, felder: number, saat: number): number {
  let sum = 0,
    k = 0.5,
    ges = 0;
  for (let n = 0; n < 4; n++) {
    sum += Math.abs(2 * rausch(u * felder, v, felder, saat + n) - 1) ** 0.8 * k;
    ges += k;
    k *= 0.52;
    felder *= 2;
    v *= 2;
  }
  return sum / ges;
}

/** Die Aschewolken: über dem Rand noch offen, nach oben hin eine schwere Decke, in der Löcher bleiben */
export function asche(x: number, y: number): number {
  if (y < 34) return 0;
  const u = x / RUND;
  // (sie liegen über dem Betrachter: weiter unten sind sie weiter weg und stauchen sich)
  const v = 975 / (y + 67);
  const w = rausch(u * 24, v * 0.7, 24, 111) - 0.5,
    q = rausch(u * 24 + 9, v * 0.7 + 5, 24, 112) - 0.5;
  // große Haufen, deren Oberfläche sich in immer kleinere Ballen teilt
  const lage = 0.68 * rausch(u * 14 + w * 0.7, v * 0.5 + 4 + q * 0.5, 14, 131) + 0.32 * rausch(u * 34 + w, v * 1.1 + q, 34, 132);
  const n = ballen(u + w * 0.008, v * 1.05 + q * 0.3, 34, 121);
  const d = 1.15 * (lage - 0.5) + 0.62 * (n - 0.3) + 0.26 * stufe(58, 126, y);
  return stufe(0, 0.92, d) * stufe(36, 60, y);
}

/** So breit sind Qualm und Flammen gemalt; danach wiederholen sie sich */
export const KACHEL = RUND / 4;

/** Qualm: Ballen, die sich nach HOCH Zeilen wiederholen */
export function qualm(x: number, y: number): number {
  const a = rausch(x / 12, y / 12, KACHEL / 12, 141, HOCH / 12),
    b = rausch(x / 6, y / 6, KACHEL / 6, 142, HOCH / 6),
    c = rausch(x / 3, y / 3, KACHEL / 3, 143, HOCH / 3);
  return 0.5 * Math.abs(2 * a - 1) + 0.3 * Math.abs(2 * b - 1) + 0.2 * c;
}

/** Flammen: schmale Zungen, höher als breit, ebenso wiederholt */
export function flammen(x: number, y: number): number {
  const a = rausch(x / 8, y / 24, KACHEL / 8, 151, HOCH / 24),
    b = rausch(x / 4, y / 12, KACHEL / 4, 152, HOCH / 12),
    c = rausch(x / 2, y / 6, KACHEL / 2, 153, HOCH / 6);
  return 0.5 * a + 0.32 * b + 0.18 * c;
}
