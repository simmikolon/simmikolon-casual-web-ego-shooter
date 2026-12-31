// Das Gewitter: die Wolkendecke rundum, der Wirbel um das Auge, die Regenschleier – alles als Dichte 0..1. Ziehen, drehen und leuchten lässt sie
// erst der Shader (gfx/himmel/rabenstein.ts).
import { HOCH, lagen, rausch, RUND, stufe } from '../feld';

/** Aufgetürmte Decke: Ballen, die sich zum Horizont hin stauchen */
export function decke(x: number, y: number): number {
  const u = x / RUND;
  const v = 9 * (40 / (y + 26));
  const w = rausch(u * 26, v * 2.4, 26, 311) - 0.5,
    q = rausch(u * 26 + 5, v * 2.4 + 7, 26, 312) - 0.5;
  // (gefaltetes Rauschen gibt runde Ballen statt Schlieren)
  const b = 1 - Math.abs(2 * lagen(u + w * 0.02, v * 1.3 + q * 0.5, 17, 4, 321) - 1) * 1.7;
  const n = lagen(u + w * 0.01, v * 0.7 + q * 0.3, 9, 4, 331);
  return Math.max(0, Math.min(1, 0.46 * b + 0.72 * n - 0.06));
}

/** Der Wirbel als Polarbild: x läuft einmal um das Auge, y nach außen. Lange Bänder, die sich in der Drehung ziehen, dazwischen Risse */
export function wirbel(x: number, y: number): number {
  const u = x / RUND,
    v = y / HOCH;
  const w = rausch(u * 9, v * 7, 9, 341) - 0.5,
    q = rausch(u * 13 + 3, v * 9, 13, 342) - 0.5;
  const band = lagen(u + w * 0.05, v * 9 + q * 1.1, 5, 4, 351);
  const fein = lagen(u + q * 0.02, v * 26 + w * 2, 14, 3, 361);
  const riss = 1 - Math.abs(2 * lagen(u + w * 0.04, v * 6 + q * 0.8 + 11, 7, 3, 371) - 1);
  return Math.max(0, Math.min(1, 1.1 * band + 0.3 * (fein - 0.5) + 0.34 * (riss - 0.6)));
}

/** Wo es in der Ferne schüttet: Schleier, die bis zum Boden reichen */
export function schleier(x: number, y: number): number {
  const u = x / RUND;
  // vom Wind schräg gezogen
  const s = u + (y / RUND) * 0.34;
  return stufe(0.5, 0.74, lagen(s, y * 0.004, 11, 3, 381)) * (0.7 + 0.5 * rausch(s * 120, y * 0.02, 120, 391));
}
