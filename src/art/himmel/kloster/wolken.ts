// Wolken und Sternenband des Panoramas, als Dichte 0..1. Farbe und Licht bekommen sie erst im Shader (gfx/himmel/kloster.ts): Dort ziehen sie, und
// der Mond fällt auf ihre Ränder.
import { HOCH, lagen, rausch, RUND, stufe } from '../feld';

/** Zerrissene Fetzen, die über den Hof ziehen: zum Horizont hin flacher und dichter */
export function fetzen(x: number, y: number): number {
  const u = x / RUND;
  // die Decke liegt über dem Betrachter: weiter unten ist sie weiter weg und staucht sich
  const fern = 34 / (y + 20);
  const v = 9 * fern;
  // verwirbelt, damit die Ränder ausfransen
  const w = rausch(u * 30, v * 3, 30, 11) - 0.5,
    q = rausch(u * 30 + 7, v * 3 + 5, 30, 12) - 0.5;
  const n = lagen(u + w * 0.016, v * 1.5 + q * 0.4, 14, 5, 21);
  // große Lücken: der Himmel soll meist frei sein
  const luecke = rausch(u * 7 + w * 0.3, v * 0.8 + 3, 7, 41);
  const d = n + (luecke - 0.5) * 0.5;
  return stufe(0.52, 0.84, d) * stufe(HOCH, HOCH - 40, y);
}

/** Bänke in der Ferne, dicht über dem Horizont */
export function baenke(x: number, y: number): number {
  if (y > 96) return 0;
  const u = x / RUND;
  const w = rausch(u * 18, y * 0.05, 18, 51) - 0.5;
  const n = lagen(u + w * 0.03, y * 0.055 + w, 8, 4, 61);
  return stufe(0.44, 0.8, n) * stufe(96, 40, y);
}

/** Das Sternenband: ein Bogen quer über den Himmel, von dunklem Staub zerfressen */
export function band(x: number, y: number): number {
  const u = x / RUND;
  const mitte = 96 + 52 * Math.sin((u - 0.17) * Math.PI * 2);
  const breit = 19 + 9 * rausch(u * 9, 0, 9, 71);
  const d = (y - mitte) / breit;
  const n = lagen(u, y * 0.05, 40, 4, 81),
    staub = lagen(u, y * 0.07 + 9, 30, 3, 91);
  return Math.exp(-d * d) * (0.35 + 0.9 * n) * (1 - 0.8 * stufe(0.5, 0.68, staub) * Math.exp(-d * d * 3));
}
