// Die Weite dahinter: Nebel in zwei Farben, dunkler Staub, das Band der Milchstraße, Galaxien und Sterne. y zählt ab dem Horizont und reicht unter ihn.
import { clamp, mulberry32 } from '../../../core/util';
import { HOCH, lagen, MOND_X, rausch, RUND, stufe } from '../feld';
import { UNTEN } from './masse';

const TAU = Math.PI * 2;
/** Mitte des Sternenbands: es zieht schräg um die ganze Arena, taucht im Osten auf und im Westen unter den Horizont */
const mitte = (x: number): number => 34 + 58 * Math.sin((x / RUND) * TAU + 2.5) + 14 * Math.sin((x / RUND) * TAU * 3 + 1);
const band = (x: number, y: number): number => {
  const d = (y - mitte(x)) / 30;
  return Math.exp(-d * d);
};

/** Nebel: der eine in Schwaden um das Band, der andere in Fahnen quer dazu */
export function nebelA(x: number, y: number): number {
  const u = x / RUND;
  const w = lagen(u + 0.3, y * 0.009, 9, 3, 601) - 0.5;
  const n = lagen(u + 0.05 * w, y * 0.0085 + w * 1.1, 9, 5, 611);
  return stufe(0.38, 0.88, n + 0.16 * band(x, y)) * (0.55 + 0.45 * band(x, y));
}
export function nebelB(x: number, y: number): number {
  const u = x / RUND;
  const w = lagen(u + 0.7, y * 0.009, 9, 3, 621) - 0.5;
  // gefaltet: Fäden statt Watte
  const n = 1 - Math.abs(2 * lagen(u + 0.05 * w, y * 0.0085 + w * 1.2, 7, 5, 631) - 1);
  return stufe(0.5, 1, n) * stufe(0.34, 0.68, lagen(u, y * 0.007 + 4, 6, 3, 641));
}
/** Staub, der verdeckt, was dahinter leuchtet: Rinnen in der Mitte des Bands, dazu Wolken */
export function staub(x: number, y: number): number {
  const u = x / RUND;
  const w = lagen(u, y * 0.03, 12, 3, 651) - 0.5;
  const rinne = 1 - Math.abs(2 * lagen(u + 0.02 * w, y * 0.03 + w * 1.2, 9, 5, 661) - 1);
  const d = Math.abs(y - mitte(x)) / 17;
  return clamp(stufe(0.5, 0.9, rinne) * Math.exp(-d * d) * 1.1 + 0.55 * stufe(0.6, 0.82, lagen(u + 0.4, y * 0.02, 8, 4, 671)), 0, 1);
}

interface Galaxie {
  x: number;
  y: number;
  r: number;
  /** wie flach man sie sieht (1 = von oben), wie schief, wie eng gewickelt, welche Richtung */
  flach: number;
  schief: number;
  eng: number;
  s: 1 | -1;
  k: number;
}
/** Die große steht im Süden, dem Loch gegenüber */
const GALAXIEN: Galaxie[] = [
  { x: MOND_X - RUND / 2 + 20, y: 68, r: 168, flach: 0.46, schief: 0.42, eng: 4.6, s: 1, k: 1 },
  { x: 118, y: 104, r: 58, flach: 0.8, schief: 1.1, eng: 3.8, s: -1, k: 0.8 },
  { x: 760, y: 92, r: 74, flach: 0.13, schief: -0.5, eng: 4, s: 1, k: 0.72 },
  { x: 700, y: -28, r: 34, flach: 0.6, schief: 0.2, eng: 3.4, s: 1, k: 0.7 },
  { x: 1430, y: -22, r: 48, flach: 0.32, schief: -0.9, eng: 4, s: -1, k: 0.8 },
];
/** Licht 0..1 und Farbe 0..1 (0 = blaue Arme, 0,5 = rosige Knoten, 1 = goldener Kern) der Galaxien an diesem Punkt */
export function galaxien(x: number, y: number): [licht: number, farbe: number] {
  let L = 0,
    F = 0;
  for (const [n, g] of GALAXIEN.entries()) {
    const dx = ((((x - g.x + RUND / 2) % RUND) + RUND) % RUND) - RUND / 2,
      dy = y - g.y;
    if (Math.abs(dx) > g.r * 1.2 || Math.abs(dy) > g.r * 1.2) continue;
    const c = Math.cos(g.schief),
      s = Math.sin(g.schief);
    const u = (dx * c + dy * s) / g.r,
      v = (dy * c - dx * s) / g.r / g.flach;
    const r = Math.hypot(u, v);
    // (der Kern ist eine Kugel: er bleibt rund, auch wo man auf die Kante blickt)
    const kern = Math.exp(-Math.hypot(u, (dy * c - dx * s) / g.r / Math.max(0.6, g.flach)) / 0.062);
    const a = Math.atan2(v, u);
    const korn = rausch((u + 4) * 26, (v + 4) * 26, 999, 681 + n),
      grob = rausch((u + 4) * 9, (v + 4) * 9, 999, 691 + n);
    const wickel = 2 * a - g.s * g.eng * 2 * Math.log(r + 0.05) + 1.1 * (grob - 0.5);
    const arm = (0.5 + 0.5 * Math.cos(wickel)) ** 1.7,
      rinne = (0.5 + 0.5 * Math.cos(wickel + 1.15 * g.s)) ** 5;
    const rand = 1 - stufe(0.62, 1.04, r + 0.16 * (grob - 0.5));
    let l = Math.exp(-r / 0.36) * (0.2 + 1.15 * arm * (0.45 + 0.9 * korn)) * rand * (1 - 0.75 * rinne * stufe(0.06, 0.2, r));
    // Knoten, in denen neue Sterne entstehen
    const knoten = arm > 0.5 && r > 0.16 && rausch((u + 7) * 34, (v + 7) * 34, 999, 701 + n) > 0.83 ? 0.34 * rand : 0;
    l += knoten;
    // von der Kante gesehen läuft ein Staubstreif quer hindurch
    if (g.flach < 0.2) l *= 1 - 0.85 * Math.exp(-(((v + 0.12) / 0.2) ** 2)) * stufe(0.95, 0.2, Math.abs(u));
    const ges = Math.min(1, (l + 1.15 * kern) * g.k);
    if (ges <= L) continue;
    L = ges;
    F = knoten > 0 && kern < 0.2 ? 0.5 : clamp(kern * 1.6 + 0.5 * (1 - stufe(0.05, 0.3, r)), 0, 1);
  }
  return [L, F];
}

/** Das Band selbst: Myriaden ferner Sterne, körnig */
export function milch(x: number, y: number): number {
  const u = x / RUND;
  const b = band(x, y);
  return b * (0.26 + 0.7 * lagen(u, y * 0.03, 36, 4, 711)) * (0.88 + 0.24 * rausch(x / 2, y / 2, RUND / 2, 721));
}

/** Setzt die Sterne: im Band dicht, die hellsten mit einem Kreuz aus Licht */
export function sterne(setze: (x: number, y: number, hell: number) => void): void {
  const r = mulberry32(731);
  for (let n = 0; n < 5200; n++) {
    const x = Math.floor(r() * RUND);
    let y = -UNTEN + Math.floor(r() * HOCH);
    if (r() < 0.45) y = Math.round(mitte(x) + (r() + r() + r() - 1.5) * 34);
    setze(x, y, 0.1 + 0.62 * r() ** 3);
  }
  for (let n = 0; n < 130; n++) {
    const x = Math.floor(r() * RUND),
      y = -UNTEN + 6 + Math.floor(r() * (HOCH - 12)),
      l = n < 26 ? 2 + Math.floor(r() * 3) : n < 70 ? 1 : 0;
    setze(x, y, 1);
    for (let k = 1; k <= l; k++) for (const [a, b] of [[k, 0], [-k, 0], [0, k], [0, -k]]) setze(x + a, y + b, 0.62 / k);
  }
}
