// Werkzeug für die Bürokacheln des Corvin Tower: glatte, moderne Flächen statt gemeißelten Steins. Ein Ton (0..1) wählt die Stufe einer
// Farbrampe, ein Punktraster bricht die Stufen – so bleiben auch große, leere Wände Pixelbilder.
import { Pix, type Col } from '../../../gfx/pix';
import { clamp, mulberry32 } from '../../../core/util';
import { rauschen } from './meissel';
import { FEIN } from './werk';

const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Stufe der Rampe zum Ton t (0..1), an den Übergängen gerastert */
export const ton = (R: Col[], t: number, x: number, y: number): Col => R[clamp(Math.floor(t * R.length + ((B[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5) * 0.7), 0, R.length - 1)];

/** Füllt eine Kachel (oder ein größeres Bild) Punkt für Punkt: der Ton, und aus welcher Rampe */
export function flaeche(R: Col[], f: (x: number, y: number) => number, w = FEIN, h = FEIN): Pix {
  const p = new Pix(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) p.set(x, y, ton(R, f(x, y), x, y));
  return p;
}

/** Erhabene Platte mit hellem Saum oben und links, dunklem unten und rechts */
export function platte(p: Pix, x: number, y: number, w: number, h: number, R: Col[], t = 0.5, korn?: (x: number, y: number) => number): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let k = t + (korn ? (korn(x + i, y + j) - 0.5) * 0.25 : 0);
    if (i === 0 || j === 0) k += 0.22;
    if (i === w - 1 || j === h - 1) k -= 0.28;
    p.set(x + i, y + j, ton(R, k, x + i, y + j));
  }
}

const BLUT = [0x1c0406, 0x33070a, 0x520c10, 0x7a1418];

/** Blut: eine Lache (am Boden) – wo das Rauschen hoch genug steht und die Mitte nahe ist */
export function lache(p: Pix, cx: number, cy: number, r: number, seed: number): void {
  const n = rauschen(seed, 6),
    m = rauschen(seed + 1, 14);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const d = Math.hypot(x - cx, y - cy) / r + (n(x, y) - 0.5) * 1.1 + (m(x, y) - 0.5) * 0.3;
    if (d < 0.82) p.set(x, y, BLUT[d < 0.3 ? 2 : d < 0.68 ? (m(x, y) > 0.6 ? 3 : 2) : 1]);
  }
}

/** Blut an der Wand: ein Schwall Spritzer, aus dem es herabläuft */
export function schwall(p: Pix, cx: number, cy: number, r: number, seed: number): void {
  const rng = mulberry32(seed);
  lache(p, cx, cy, r, seed);
  for (let i = 0; i < 26; i++) {
    const a = rng() * 6.283,
      d = r * (0.6 + rng() * 1.3);
    const s = rng() < 0.3 ? 2 : 1;
    p.rect(Math.floor(cx + Math.cos(a) * d), Math.floor(cy + Math.sin(a) * d * 0.8), s, s, BLUT[1 + Math.floor(rng() * 3)]);
  }
  for (let i = 0; i < 6; i++) {
    const x = Math.floor(cx + (rng() - 0.5) * r * 1.3),
      l = 8 + Math.floor(rng() * 30);
    for (let y = 0; y < l; y++) p.set(x, Math.floor(cy) + y, BLUT[y > l - 3 ? 3 : 2]);
  }
}

/** Dunkle Fahnen, die von oben herablaufen (Wasserschaden, Ruß) */
export function fahnen(p: Pix, seed: number, k: number, von = 0): void {
  const n = rauschen(seed, 9, 1),
    m = rauschen(seed + 1, 20, 3);
  for (let y = von; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const s = n(x, 0) * 1.2 - (y - von) / p.h * 0.55 + (m(x, y) - 0.5) * 0.3;
    if (s < 0.5) continue;
    const i = (y * p.w + x) * 4;
    if (p.d[i + 3] === 128) continue;
    const f = s > 0.72 ? 1 - k : 1 - k * 0.5;
    for (let c = 0; c < 3; c++) p.d[i + c] = Math.round(p.d[i + c] * f);
  }
}

/** Hakenschlagender Riss */
export function riss(p: Pix, x: number, y: number, n: number, seed: number, c: Col): void {
  const rng = mulberry32(seed);
  let a = rng() * 6.283;
  for (let i = 0; i < n; i++) {
    p.set(((Math.floor(x) % p.w) + p.w) % p.w, ((Math.floor(y) % p.h) + p.h) % p.h, c);
    a += (rng() - 0.5) * 1.1;
    x += Math.cos(a);
    y += Math.sin(a);
  }
}
