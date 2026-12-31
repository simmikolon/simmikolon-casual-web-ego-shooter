// Maße des gemalten Himmels und das Rauschen, aus dem Wolken, Sternenband und Mauerwerk werden. In der Breite schließt sich alles nahtlos:
// Der Himmel ist ein Panorama rund um die Arena.
import { clamp } from '../../core/util';

/** So viele Himmelspunkte hat das Panorama rundum und in der Höhe (Zeile 0 = Horizont) */
export const RUND = 1536;
export const HOCH = 192;
/** Kantenlänge der Mondbilder */
export const MOND = 64;
/** Ein Gesicht im Polarlicht, und so viele gibt es */
export const GESICHT_W = 48,
  GESICHT_H = 64,
  GESICHTER = 3;
/** Mitte des Mondes: im Norden, über der Kirche */
export const MOND_X = RUND * 0.75,
  MOND_Y = 98;

const streu = (x: number, y: number, saat: number): number => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(saat, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const weich = (t: number): number => t * t * (3 - 2 * t);

/** Wertrauschen 0..1; in x wiederholt es sich nach `runde` Feldern */
export function rausch(x: number, y: number, runde: number, saat: number): number {
  const i = Math.floor(x),
    j = Math.floor(y);
  const u = weich(x - i),
    v = weich(y - j);
  const a = ((i % runde) + runde) % runde,
    b = (a + 1) % runde;
  return (streu(a, j, saat) * (1 - u) + streu(b, j, saat) * u) * (1 - v) + (streu(a, j + 1, saat) * (1 - u) + streu(b, j + 1, saat) * u) * v;
}

/** Mehrere Lagen davon übereinander, jede doppelt so fein und halb so stark. x in Runden (0..1), `felder` = Felder rundum der gröbsten Lage */
export function lagen(x: number, y: number, felder: number, anzahl: number, saat: number): number {
  let sum = 0,
    k = 0.5,
    ges = 0;
  for (let n = 0; n < anzahl; n++) {
    sum += rausch(x * felder, y, felder, saat + n) * k;
    ges += k;
    k *= 0.5;
    felder *= 2;
    y *= 2;
  }
  return sum / ges;
}

/** 0 unterhalb von a, 1 oberhalb von b, dazwischen weich */
export const stufe = (a: number, b: number, v: number): number => weich(clamp((v - a) / (b - a), 0, 1));
