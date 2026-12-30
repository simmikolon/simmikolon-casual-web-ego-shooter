// Feuer in voller Feinheit: Lohen, wie sie in Schalen und auf dem Boden brennen (die Fackeln an den Wänden: fackel.ts). Die Flamme einer Kerze
// ist klein und ruhig (licht.ts); das hier züngelt. Gezeichnet wird nach Hitze: jede Zunge ist unten breit und heiß, oben zerfasert sie in ein
// Rauschen, das von Bild zu Bild aufsteigt.
import { emi, Pix, type Col } from '../../gfx/pix';
import { cloud } from './werkzeug';

/** Höllenfeuer, von der Glut am Rand bis zum weißen Kern */
export const LOHE = ['#8a1206', '#d8320a', '#ff7a18', '#ffc23a', '#fff3b0'].map(emi);
/** Seelenlicht: kalt und klar */
export const SEELE = ['#0d4a78', '#1f7fb0', '#5fd6ff', '#a6ecff', '#e6fbff'].map(emi);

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
