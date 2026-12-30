// Feuer in voller Feinheit: Lohen, wie sie in Schalen, auf dem Boden und an Fackeln brennen. Die Flamme einer Kerze ist klein und ruhig
// (licht.ts); das hier züngelt. Gezeichnet wird nach Hitze: jede Zunge ist unten breit und heiß, oben zerfasert sie in ein Rauschen, das von
// Bild zu Bild aufsteigt.
import { emi, Pix, ramp, type Col } from '../../gfx/pix';
import { cloud, type Deko } from './werkzeug';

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

// ---------------------------------------------------------------- Fackeln

const HOLZ = ramp('#0d0807', '#20130e', '#3a2217', '#563422', '#764a30');
const EISEN = ramp('#08080b', '#1a1a21', '#30313c', '#4b4d5c', '#74778a');

/** Fackel im eisernen Halter: Schaft, Pechkranz, darüber die Lohe in ihrer Farbe (a = Rand, b = Mitte) */
function fackel(f: number, a: string, b: string): Pix {
  const p = new Pix(24, 36);
  const F = [emi(misch(a, '#000000', 0.42)), emi(a), emi(b), emi(misch(b, '#ffffff', 0.45)), emi('#ffffff')];
  // Schaft: läuft nach unten schmal zu, mit Maserung und Brandspuren
  for (let y = 17; y < 36; y++) {
    const w = y < 32 ? 2.4 - (y - 17) * 0.05 : 1.6 - (y - 32) * 0.3;
    for (let x = 8; x < 16; x++) {
      const u = (x + 0.5 - 12) / w;
      if (Math.abs(u) > 1) continue;
      const n = cloud(x / 1.2, y / 6, 0, 7);
      p.set(x, y, HOLZ[Math.max(0, Math.min(4, Math.round(2.4 - u * 1.5 + (n > 0.62 ? 0.8 : n < 0.34 ? -0.9 : 0) - (y < 21 ? 1.4 : 0))))]);
    }
  }
  // Pechkranz, darüber der Korb aus Eisen
  for (let x = 7; x < 17; x++) for (let y = 14; y < 19; y++) {
    const u = (x + 0.5 - 12) / 5;
    if (Math.abs(u) > 1 - Math.max(0, y - 16) * 0.16) continue;
    p.set(x, y, HOLZ[cloud(x / 1.4, y / 1.4, 0, 9) > 0.5 ? 1 : 0]);
  }
  for (const [y, w] of [[13, 5.4], [18, 4]]) for (let x = 0; x < 24; x++) {
    const u = (x + 0.5 - 12) / w;
    if (Math.abs(u) <= 1) p.set(x, y, EISEN[u < -0.5 ? 4 : u < 0.2 ? 3 : 2]);
  }
  for (const x of [7, 10, 13, 16]) for (let y = 13; y < 19; y++) p.set(x + (y > 15 ? Math.sign(12 - x) : 0), y, EISEN[x < 11 ? 3 : 2]);
  // Halter: Ring mit Dorn zur Wand
  for (let x = 8; x < 16; x++) for (let y = 26; y < 29; y++) p.set(x, y, EISEN[y === 26 ? 4 : y === 27 ? 2 : 1]);
  p.outline(HOLZ[0]);
  lohe(p, 15, [{ x: 12, w: 13, h: 15.6, seed: 3, sway: [0, 0.5, -0.5][f] }, { x: 8.4, w: 6, h: 8, seed: 5 }, { x: 15.6, w: 6, h: 9, seed: 6 }], f, F);
  return p;
}
const misch = (a: string, b: string, k: number): string => {
  const [x, y] = [a, b].map((s) => parseInt(s.slice(1), 16));
  return '#' + [16, 8, 0].map((q) => Math.round(((x >> q) & 255) * (1 - k) + ((y >> q) & 255) * k).toString(16).padStart(2, '0')).join('');
};

/** Rand und Mitte je Farbe; auch die kleinen Fackeln (art/sprites.ts) nehmen sie von hier */
export const TORCH_COLORS: Record<string, [string, string]> = {
  m: ['#ff3df0', '#ffa8f8'],
  c: ['#2fd6ff', '#b8f6ff'],
  o: ['#ff7a1e', '#ffd166'],
  // Totenlicht im Beinhaus
  g: ['#2fe89a', '#c4ffe4'],
  // Elmsfeuer der Sturmfeste
  v: ['#7a5cff', '#dcd4ff'],
};

export const feuerDeko: Deko = Object.fromEntries(Object.entries(TORCH_COLORS).flatMap(([k, [a, b]]) => [0, 1, 2].map((f) => [`ftorch_${k}${f}`, () => fackel(f, a, b)])));
