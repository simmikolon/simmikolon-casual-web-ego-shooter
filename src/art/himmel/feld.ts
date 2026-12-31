// Maße des gemalten Himmels und das Rauschen, aus dem Wolken, Sternenband und Mauerwerk werden. In der Breite schließt sich alles nahtlos:
// Der Himmel ist ein Panorama rund um die Arena. Was nur eine Karte angeht, steht in ihrem Ordner (masse.ts).
import { clamp } from '../../core/util';

/** So viele Himmelspunkte hat das Panorama rundum und in der Höhe (Zeile 0 = Horizont) */
export const RUND = 1536;
export const HOCH = 192;
/** Hier steht der Mond: im Norden */
export const MOND_X = RUND * 0.75;

const streu = (x: number, y: number, saat: number): number => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(saat, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const glatt = (t: number): number => t * t * (3 - 2 * t);

/** Wertrauschen 0..1; in x wiederholt es sich nach `runde` Feldern, mit `rundeY` auch in y */
export function rausch(x: number, y: number, runde: number, saat: number, rundeY = 0): number {
  const i = Math.floor(x);
  let j = Math.floor(y);
  const u = glatt(x - i),
    v = glatt(y - j);
  const a = ((i % runde) + runde) % runde,
    b = (a + 1) % runde;
  let k = j + 1;
  if (rundeY) {
    j = ((j % rundeY) + rundeY) % rundeY;
    k = (j + 1) % rundeY;
  }
  return (streu(a, j, saat) * (1 - u) + streu(b, j, saat) * u) * (1 - v) + (streu(a, k, saat) * (1 - u) + streu(b, k, saat) * u) * v;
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
export const stufe = (a: number, b: number, v: number): number => glatt(clamp((v - a) / (b - a), 0, 1));

/** Ein Bild aus Zahlen: Breite, Höhe, vier Kanäle je Punkt, unterste Zeile zuerst */
export interface Flaeche {
  w: number;
  h: number;
  d: Uint8Array;
}

/** Füllt einen Kanal des Panoramas (HOCH Zeilen ab `ab`) mit etwas Weichem: gerechnet wird nur jeder vierte Punkt, dazwischen wird gemittelt */
export function weich(d: Uint8Array, ab: number, kanal: number, was: (x: number, y: number) => number): void {
  const gw = RUND / 2,
    gh = HOCH / 2 + 1;
  const g = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) g[y * gw + x] = Math.min(1, was(x * 2, y * 2)) * 255;
  for (let y = 0; y < HOCH; y++) {
    for (let x = 0; x < RUND; x++) {
      const a = (y >> 1) * gw,
        b = ((y + 1) >> 1) * gw,
        l = x >> 1,
        r = ((x + 1) >> 1) % gw;
      d[(((y + ab) * RUND + x) << 2) + kanal] = (g[a + l] + g[a + r] + g[b + l] + g[b + r]) / 4;
    }
  }
}
