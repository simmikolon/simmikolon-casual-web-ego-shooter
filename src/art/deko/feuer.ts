// Feuer in voller Feinheit: Lohen, wie sie in Schalen und auf dem Boden brennen (die Fackeln an den Wänden: fackel.ts). Die Flamme einer Kerze
// ist klein und ruhig (licht.ts); das hier züngelt. Gezeichnet wird nach Hitze: jede Zunge ist unten breit und heiß, oben zerfasert sie in ein
// Rauschen, das von Bild zu Bild aufsteigt.
import { emi, Pix, type Col } from '../../gfx/pix';
import { cell, cloud, TAU } from './werkzeug';

/** Höllenfeuer, von der Glut am Rand bis zum weißen Kern */
export const LOHE = ['#8a1206', '#d8320a', '#ff7a18', '#ffc23a', '#fff3b0'].map(emi);
/** Seelenlicht: kalt und klar */
export const SEELE = ['#0d4a78', '#1f7fb0', '#5fd6ff', '#a6ecff', '#e6fbff'].map(emi);

/** Rauschen, das sich in y nach P Einheiten wiederholt: so schließt sich der Umlauf eines Feuers */
export function woge(x: number, y: number, P: number, s: number): number {
  const X = Math.floor(x),
    Y = Math.floor(y);
  const e = (t: number): number => t * t * (3 - 2 * t);
  const u = e(x - X),
    v = e(y - Y);
  const c = (i: number, j: number): number => cell(X + i, (((Y + j) % P) + P) % P, 0, s);
  return (c(0, 0) * (1 - u) + c(1, 0) * u) * (1 - v) + (c(0, 1) * (1 - u) + c(1, 1) * u) * v;
}

/** Eine Zunge: Mitte, Breite, Höhe; sway = so weit neigt sie sich, seed = ihr eigenes Muster */
export interface Zunge {
  x: number;
  w: number;
  h: number;
  sway?: number;
  seed?: number;
}

/** Wie heiß es in dieser Zunge ist (0 = kein Feuer, 1 = Kern); x zählt von ihrer Mitte, y vom Fuß nach oben, f = Bild */
export function hitze(z: Zunge, x: number, y: number, f: number): number {
  const t = y / z.h;
  if (t < 0 || t > 1.08) return 0;
  const s = z.seed ?? 1;
  const mx = z.w * t * ((z.sway ?? 0) * 0.3 + 0.17 * Math.sin(s * 2.3 + t * 3.4 - f * 2.09));
  const half = (z.w / 2) * Math.sin(Math.PI * Math.min(1, 0.22 + 0.78 * t ** 0.8)) ** 0.7 + 0.01;
  const d = Math.abs(x - mx) / half;
  if (d > 1.7) return 0;
  const n = cloud(x / Math.max(1.7, z.w * 0.13) + s * 7.7, (y - f * z.h * 0.33) / Math.max(2.8, z.h * 0.16) + 60, 0, 300 + s);
  return 1.06 - 0.78 * d ** 1.6 - 0.74 * t + (n - 0.5) * 1.15 * (0.22 + t);
}

/** Malt Zungen, die ineinander übergehen, mit dem Fuß auf Zeile `base` (sie ist die unterste, die noch brennt). wrap = das Bild kachelt seitlich */
export function lohe(p: Pix, base: number, Z: Zunge[], f: number, F: Col[] = LOHE, wrap = false): void {
  const top = Math.max(...Z.map((z) => z.h)) * 1.08;
  for (let y = Math.max(0, Math.floor(base - top)); y <= Math.min(p.h - 1, base); y++) for (let x = 0; x < p.w; x++) {
    let q = 0;
    for (const z of Z) for (const o of wrap ? [0, -p.w, p.w] : [0]) q = Math.max(q, hitze(z, x + 0.5 - z.x + o, base - y + 0.5, f));
    if (q > 0.09) p.set(x, y, F[q > 0.87 ? 4 : q > 0.66 ? 3 : q > 0.4 ? 2 : q > 0.2 ? 1 : 0]);
  }
}

/** Funken über dem Feuer: jeder steigt von Bild zu Bild und erlischt */
export function funken(p: Pix, n: number, seed: number, f: number, x0: number, x1: number, y0: number, y1: number, F: Col[] = LOHE): void {
  for (let k = 0; k < n; k++) {
    const a = cloud(k * 3.3, seed, 0, 41),
      b = cloud(k * 3.3, seed + 5, 0, 42);
    const t = (b * 3 + f / 3) % 1;
    const x = x0 + (x1 - x0) * a + Math.sin(t * 6 + k) * 1.6,
      y = y1 + (y0 - y1) * t;
    if (p.has(Math.floor(x), Math.floor(y))) continue;
    p.set(x, y, F[t < 0.4 ? 3 : t < 0.75 ? 2 : 1]);
    if (t < 0.4 && k & 1) p.set(x, y + 1, F[1]);
  }
}

/**
 * Großes Feuer mit geschlossenem Umlauf (ph = 0..1), fein genug, um davorzustehen: breite Schwaden steigen auf und nehmen die Zungen mit, kleine
 * laufen schneller hindurch und fransen den Rand aus; an der Spitze reißen Fetzen ab und verlöschen für sich. Zungen wie bei `lohe`, mit dem
 * Fuß auf Zeile `base`.
 */
export function lodern(p: Pix, base: number, Z: Zunge[], ph: number, F: Col[] = LOHE): void {
  for (let y = 0; y <= Math.min(p.h - 1, base + 1); y++) for (let x = 0; x < p.w; x++) {
    let q = 0;
    for (const z of Z) {
      const s = z.seed ?? 1,
        v = base + 0.5 - y,
        f = (ph + s * 0.31) % 1,
        // jede schießt hoch und sinkt wieder, eine nach der anderen
        t = v / (z.h * (0.88 + 0.16 * Math.sin(f * TAU))),
        T = Math.max(0, t);
      if (t > 1.3) continue;
      const a = woge(x / 6 + s * 9, v / 13 - f * 4, 4, 340 + s),
        b = woge(x / 2.7 + s * 9, v / 8 - f * 7, 7, 350 + s),
        c = woge(x / 1.5 + s * 9, v / 4.5 - f * 11, 11, 360 + s);
      // sie schwingt, und die Schwaden schieben sie zur Seite: unten steht sie fest
      const X = x + 0.5 - z.x - (z.sway ?? 0) * z.w * 0.25 * T - Math.sin(f * TAU + T * 4 + s) * z.w * 0.1 * T - (a - 0.5) * z.w * 0.6 * T;
      const half = (z.w / 2) * (t < 0.2 ? 0.8 + T : Math.max(0.03, 1.06 - T) ** 0.85 * 1.13);
      const d = Math.abs(X) / Math.max(0.8, half);
      let e = 1.2 - 0.82 * d ** 1.7 - 0.5 * T + (a - 0.5) * (0.3 + 0.7 * T) + (b - 0.5) * (0.5 + 0.4 * T) + (c - 0.5) * (0.16 + 0.24 * T);
      // oben reißt es auf
      if (T > 0.6) e -= (T - 0.6) * (b < 0.42 ? 1.7 : 0.1);
      // am Fuß schwelt es, dort liegt die Glut
      e -= Math.max(0, 0.16 - T) * 2.2 * (0.6 + c);
      q = Math.max(q, e);
    }
    if (q > 0.24) p.set(x, y, F[q > 1.14 ? 4 : q > 0.88 ? 3 : q > 0.6 ? 2 : q > 0.4 ? 1 : 0]);
  }
}

/** Funken mit geschlossenem Umlauf: jeder steigt einmal, erst hell, dann rot, und erlischt */
export function stieben(p: Pix, n: number, seed: number, ph: number, x0: number, x1: number, y0: number, y1: number, F: Col[] = LOHE): void {
  for (let k = 0; k < n; k++) {
    const t = (ph + cell(k, 1, 0, seed)) % 1;
    const x = x0 + (x1 - x0) * cell(k, 2, 0, seed) + Math.sin(t * 6 + k) * 2.2,
      y = y1 + (y0 - y1) * t;
    if (p.has(Math.floor(x), Math.floor(y))) continue;
    p.set(x, y, F[t < 0.45 ? 3 : t < 0.8 ? 2 : 1]);
    if (t < 0.45 && k % 3 === 0) p.set(x, y + 1, F[1]);
  }
}
