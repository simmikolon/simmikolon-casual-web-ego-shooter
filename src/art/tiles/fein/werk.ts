// Werkzeug für die feinen Kacheln: 64 Bildpunkte je Schritt statt 32, so fein wie Gegner und Kulisse.
//
// Von Hand gezeichnet ist, was ein Gesicht hat, Gebein oder Kerzen, was fließt oder brennt. Das Mauerwerk darum herum kommt aus dem Meißel (meissel.ts)
// wie das der Nachbarn, in der Hölle noch aus der groben Kachel (`grund`), verfeinert (verfeinern.ts): so geht es ohne Bruch in sie über. Auch
// Gesimse und Bänder liegen, wo sie nebenan liegen.
import { Pix, type Col } from '../../../gfx/pix';
import { Bildwerk, cloud, plate, type V3 } from '../../deko/werkzeug';
import { inArch } from '../common';
import { GLUTFLUSS, TILE } from '../ids';
import { STEIN, verfeinern, type Stoff } from './verfeinern';

export const FEIN = 64;

/** Wer eine feine Kachel zeichnet, nach ihrer Nummer – erst, wenn eine Karte sie braucht */
export type Fein = Record<number, () => Pix>;

/** Grobe Kacheln (eine oder mehrere in einem Bild) als Untergrund einer feinen, verfeinert wie die Mauer nebenan */
export function grund(p: Pix, stoff: Stoff = STEIN, seed = 77): Pix {
  const o = new Pix(p.w * 2, p.h * 2);
  for (let y0 = 0; y0 < p.h; y0 += TILE) for (let x0 = 0; x0 < p.w; x0 += TILE) {
    const t = new Uint8Array(TILE * TILE * 4);
    for (let y = 0; y < TILE; y++) t.set(p.d.subarray(((y0 + y) * p.w + x0) * 4, ((y0 + y) * p.w + x0 + TILE) * 4), y * TILE * 4);
    o.blit(verfeinern(t, stoff, seed + x0 + y0 * 3), x0 * 2, y0 * 2);
  }
  return o;
}

/** Ein Bild aus mehreren Kacheln: gezeichnet wird es einmal, first + n ist seine n-te Kachel (zeilenweise von oben links) */
export function tafelbild(first: number, cols: number, rows: number, make: () => Pix): Fein {
  let whole: Pix | null = null;
  const out: Fein = {};
  for (let n = 0; n < cols * rows; n++) out[first + n] = () => stueck((whole ??= make()), (n % cols) * FEIN, Math.floor(n / cols) * FEIN);
  return out;
}

/** Die Kachel, deren linke obere Ecke bei (x0, y0) liegt */
export function stueck(p: Pix, x0: number, y0: number): Pix {
  const o = new Pix(FEIN, FEIN);
  for (let y = 0; y < FEIN; y++) o.d.set(p.d.subarray(((y0 + y) * p.w + x0) * 4, ((y0 + y) * p.w + x0 + FEIN) * 4), y * FEIN * 4);
  return o;
}

/** Ort im Bild (x nach rechts, y nach unten, z zum Betrachter) → Ort in der Puppe */
export const ort = (h: number) => (x: number, y: number, z = 0): V3 => [x, h - y, z];

/** Eine Puppe, die vor der Wand steht: gerade von vorn gesehen, (0, h) ist die linke untere Ecke des Bilds */
export const vorn = (p: Bildwerk, w: number, h: number): Pix => plate(p, w, h, { ax: 0, ay: h, tilt: 0 });

/** Macht eine Stelle dunkler (k < 1); was leuchtet, bleibt */
export function dunkler(p: Pix, x: number, y: number, k: number): void {
  if (x < 0 || y < 0 || x >= p.w || y >= p.h) return;
  const i = (y * p.w + x) * 4;
  if (p.d[i + 3] === 128) return;
  for (let c = 0; c < 3; c++) p.d[i + c] = Math.round(p.d[i + c] * k);
}

/** Setzt eine Figur vor den Untergrund: nach rechts unten fällt ihr Schatten, eng um sie herum ist es am dunkelsten */
export function davor(p: Pix, fig: Pix, x0 = 0, y0 = 0, o: { dx?: number; dy?: number; k?: number } = {}): Pix {
  const dx = o.dx ?? 3,
    dy = o.dy ?? 4,
    k = o.k ?? 0.5;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const X = x - x0,
      Y = y - y0;
    if (fig.has(X, Y)) continue;
    if (fig.has(X - dx, Y - dy) || fig.has(X - (dx >> 1), Y - (dy >> 1))) dunkler(p, x, y, k);
    else if (fig.has(X - 1, Y) || fig.has(X + 1, Y) || fig.has(X, Y - 1) || fig.has(X, Y + 1)) dunkler(p, x, y, 0.72);
  }
  p.blit(fig, x0, y0);
  return p;
}

/** Weiches Rauschen 0..1 entlang einer Kachel, das links und rechts aneinanderpasst; ein Buckel ist etwa s Punkte breit */
export function rund(x: number, s: number, y = 0, seed = 0): number {
  const a = (x / FEIN) * Math.PI * 2,
    r = FEIN / s / (Math.PI * 2);
  return cloud(50 + Math.cos(a) * r, 50 + Math.sin(a) * r, y, seed);
}

/** Der Schein eines Lichts bei (cx, cy) auf dem Stein ringsum: bis r Punkte weit, in Stufen; tint = wie viel Rot, Grün, Blau im Kern dazukommt, nur = wohin er fällt */
export function schein(p: Pix, cx: number, cy: number, r: number, tint: [number, number, number], nur?: (x: number, y: number) => boolean): void {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    if (x < 0 || y < 0 || x >= p.w || y >= p.h) continue;
    const i = (y * p.w + x) * 4;
    const d = 1 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
    if (d <= 0 || p.d[i + 3] === 128 || (nur && !nur(x + 0.5, y + 0.5))) continue;
    const k = Math.ceil(d * 4 + ((x + y) & 1 ? 0.3 : -0.3)) / 4;
    for (let c = 0; c < 3; c++) p.d[i + c] = Math.min(255, Math.round(p.d[i + c] * (1 + (tint[c] - 1) * k)));
  }
}

/** Nimmt einem Schädel ohne Unterkiefer (deko/gebein.ts) unter den Zähnen, ab Zeile y0, den schwarzen Schlund: dort ist wieder Wand */
export function ohneSchlund(fig: Pix, y0: number): Pix {
  for (let y = y0; y < fig.h; y++) for (let x = 0; x < fig.w; x++) {
    const i = (y * fig.w + x) * 4;
    if (fig.d[i] + fig.d[i + 1] + fig.d[i + 2] < 30) fig.erase(x, y);
  }
  return fig;
}

/** Spitzbogen: Gewände (`edge`, ein Punkt je Ton, von außen nach innen), dahinter `fill`. Wie arch in common.ts, nur fein */
export function bogen(p: Pix, cx: number, half: number, ys: number, bottom: number, edge: Col[], fill: (x: number, y: number) => Col): void {
  for (let y = 0; y < bottom; y++) for (let x = 0; x < p.w; x++) {
    const X = x + 0.5,
      Y = y + 0.5;
    if (!inArch(X, Y, cx, half, ys)) continue;
    const k = edge.findIndex((_, i) => !inArch(X, Y, cx, half - i - 1, ys));
    p.set(x, y, k < 0 ? fill(x, y) : edge[k]);
  }
}

/** Waagrechter Strich über die ganze Breite, zwei Punkte hoch: eine Zeile der groben Kachel daneben */
export function zeile(p: Pix, y32: number, c: Col): void {
  p.rect(0, y32 * 2, p.w, 2, c);
}

/** Dieselbe Kachel für die Ferne: vier Punkte werden einer. Glut mischt sich nicht mit Stein, sonst wäre beides Matsch */
export function fern(p: Pix): Pix {
  const o = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const sum = [0, 0, 0, 0, 0, 0, 0, 0];
    // Wasser und blanker Stein tragen ihren Spiegel im Alphawert (POLISHED, WET in ids.ts)
    let matt = 255,
      strom = 0;
    for (let k = 0; k < 4; k++) {
      const i = ((y * 2 + (k >> 1)) * p.w + x * 2 + (k & 1)) * 4,
        s = p.d[i + 3] === 128 || p.d[i + 3] === GLUTFLUSS ? 4 : 0;
      for (let c = 0; c < 3; c++) sum[s + c] += p.d[i + c];
      sum[s + 3]++;
      if (!s) matt = p.d[i + 3] || 255;
      if (p.d[i + 3] === GLUTFLUSS) strom++;
    }
    const s = sum[7] >= 2 ? 4 : 0,
      j = (y * TILE + x) * 4;
    for (let c = 0; c < 3; c++) o.d[j + c] = Math.round(sum[s + c] / sum[s + 3]);
    o.d[j + 3] = s ? (strom >= 2 ? GLUTFLUSS : 128) : matt;
  }
  return o;
}
