// Der Auftritt eines Titels: Die Lettern (art/lettering.ts) schlagen eine nach der anderen ein, Funken oder Blut spritzen,
// ein Glanz läuft darüber. Am Ende zerläuft das Wort – oder es zerfällt in Streifen.
//
// Alles folgt allein aus t (so lange steht der Titel schon) und left (so lange noch): Es gibt keinen Zustand und keinen
// Zufall, der irgendwo gewürfelt würde.
import { LETTER_H, LETTERS, LETTER_TOP, SMALL_LETTERS } from '../art/lettering';
import { clamp } from '../core/util';
import type { Rect } from '../gfx/atlas';
import type { RGB, SpriteBatch } from '../gfx/renderer';

/** Farben von Gesicht, Kante und Glanz; blood: es tropft, und am Ende zerläuft es */
export interface Ink {
  face: RGB;
  edge: RGB;
  gloss: RGB;
  blood: boolean;
}

const GAP = 2,
  SPACE = 8;
export const SPACE_SMALL = 5;
/** Abstand zwischen zwei Einschlägen; so lange fliegt eine Letter heran; so lange glüht sie nach (s) */
const STEP = 0.032,
  FLY = 0.09,
  GLOW = 0.16;
/** Der Glanz: wann nach dem letzten Einschlag, wie schnell (Pixel/s), wie breit */
const SHINE_AT = 0.3,
  SHINE_V = 460,
  SHINE_W = 9;

/** Immer dieselbe Zahl (0..1) für dieselbe Stelle */
const noise = (a: number, b: number): number => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const HOT: RGB = [1.5, 1.5, 1.5];

/** Farbiger Titel: Kante und Glanz ergeben sich aus der Farbe */
export const inkOf = (col: RGB, blood = false): Ink => ({
  face: col,
  edge: [col[0] * 0.42 + 0.02, col[1] * 0.26, col[2] * 0.34 + 0.03],
  gloss: mix(col, [1, 1, 1], 0.5),
  blood,
});

/** Breite des Wortes (small: in den kleinen Lettern) – null, wenn eine Letter fehlt */
export function wordWidth(text: string, small = false): number | null {
  const book = small ? SMALL_LETTERS : LETTERS;
  let w = -GAP;
  for (const ch of text) {
    if (ch !== ' ' && !book[ch]) return null;
    w += (ch === ' ' ? (small ? SPACE_SMALL : SPACE) : book[ch].w) + GAP;
  }
  return w;
}

/** So lange, bis die letzte Letter eingeschlagen ist (s) */
export const landed = (text: string): number => text.length * STEP + FLY;

const part = { x: 0, y: 0, w: 0, h: 0 };
/** Ein Ausschnitt eines Bildes, Pixel für Pixel */
function piece(hud: SpriteBatch, r: Rect, u: number, v: number, w: number, h: number, x: number, y: number, col: RGB, glow: number, alpha = 1): void {
  part.x = r.x + u;
  part.y = r.y + v;
  part.w = w;
  part.h = h;
  hud.rect2d(part, x, y, w, h, col, glow, alpha);
}

/** Zeichnet das Wort mittig um cx, Oberkante der Großbuchstaben bei y. out: so lange dauert sein Ende (s); room: so weit darf Blut herablaufen. */
export function drawWord(hud: SpriteBatch, text: string, cx: number, y: number, ink: Ink, t: number, left: number, out: number, room: number): void {
  const w = wordWidth(text)!;
  const x0 = Math.round(cx - w / 2);
  const gone = clamp(1 - left / out, 0, 1);
  const done = landed(text);
  // beim letzten Einschlag geht ein Ruck durch das ganze Wort
  const rock = t - done;
  const dy = rock > 0 && rock < 0.2 ? Math.round(2.6 * Math.cos(rock * 42) * (1 - rock / 0.2)) : 0;
  const shine = (t - done - SHINE_AT) * SHINE_V - SHINE_W;
  // (das Blut unter den Lettern, dann die Lettern, darüber die Funken)
  if (ink.blood && gone < 0.5) drip(hud, text, x0, y + dy, ink, t, room);
  let x = x0,
    i = -1;
  for (const ch of text) {
    i++;
    if (ch === ' ') {
      x += SPACE + GAP;
      continue;
    }
    const L = LETTERS[ch];
    const age = t - i * STEP;
    if (age < 0) break;
    const face = hud.rects['L_' + ch],
      edge = hud.rects['K_' + ch],
      gloss = hud.rects['G_' + ch];
    const px = x - 1,
      py = y - LETTER_TOP - 1 + dy;
    if (gone > 0) {
      if (ink.blood) melt(hud, [edge, face], [ink.edge, ink.face], px, py, i, gone);
      else shred(hud, [edge, face], [ink.edge, ink.face], px, py, i, gone);
    } else if (age < FLY) {
      // sie kommt von vorn: groß, weißglühend – und schlägt auf
      const k = 1 + 2.2 * (1 - age / FLY) ** 1.6;
      const fw = face.w * k,
        fh = face.h * k;
      hud.rect2d(face, Math.round(px + (face.w - fw) / 2), Math.round(py + (face.h - fh) / 2), Math.round(fw), Math.round(fh), mix(ink.face, HOT, 0.6), 0.9, 0.55 + 0.45 * (age / FLY));
    } else {
      const hot = clamp(1 - (age - FLY) / GLOW, 0, 1);
      hud.rect2d(edge, px, py, edge.w, edge.h, hot > 0 ? mix(ink.edge, ink.face, hot) : ink.edge, 0.12);
      hud.rect2d(face, px, py, face.w, face.h, hot > 0 ? mix(ink.face, HOT, hot) : ink.face, 0.1 + 0.6 * hot);
      hud.rect2d(gloss, px, py, gloss.w, gloss.h, ink.gloss, 0.2);
      // der Glanz läuft schräg über das Wort: in Streifen von vier Zeilen, jeder ein Stück versetzt
      const from = shine + x0 - x;
      if (from > -SHINE_W - 14 && from < face.w + 14)
        for (let v = 0; v < face.h; v += 4) {
          const u0 = Math.max(0, Math.round(from + 12 - v)),
            u1 = Math.min(face.w, Math.round(from + 12 - v + SHINE_W));
          if (u1 > u0) piece(hud, face, u0, v, u1 - u0, Math.min(4, face.h - v), px + u0, py + v, HOT, 0.55, 0.8);
        }
      sparks(hud, x + L.w / 2, y + LETTER_H, i, age - FLY, ink);
    }
    x += L.w + GAP;
  }
}

/** Funken (oder Blutstropfen), die eine Letter beim Einschlag aus dem Bild schlägt */
function sparks(hud: SpriteBatch, x: number, y: number, i: number, age: number, ink: Ink): void {
  const life = 0.42;
  if (age > life) return;
  for (let k = 0; k < 5; k++) {
    const a = noise(i, k),
      b = noise(i + 31, k);
    const vx = (a - 0.5) * 150,
      vy = -30 - 90 * b;
    const big = !ink.blood || b < 0.4 ? 1 : 2;
    const c = ink.blood ? mix(ink.face, ink.edge, a * 0.7) : mix(ink.gloss, ink.edge, age / life);
    if (age / life < 0.55 + 0.45 * b) hud.fill(Math.round(x + vx * age), Math.round(y - 4 + vy * age + 260 * age * age), big, big, c, 0.6);
  }
}

/** Blut läuft an den Lettern herab; was unten hängt, wird schwer und fällt */
function drip(hud: SpriteBatch, text: string, x0: number, y: number, ink: Ink, t: number, room: number): void {
  let x = x0,
    i = -1;
  const col = mix(ink.face, ink.edge, 0.3);
  for (const ch of text) {
    i++;
    if (ch === ' ') {
      x += SPACE + GAP;
      continue;
    }
    const { w, drips } = LETTERS[ch];
    for (let k = 0; k < 2 && drips.length; k++) {
      const n = noise(i * 3 + 7, k);
      const at = drips[Math.floor(noise(i + 3, k + 11) * drips.length)];
      const age = t - i * STEP - FLY - 0.05 - n * 0.55;
      if (age <= 0) continue;
      const most = 3 + noise(i + 5, k + 2) * (room - 3);
      const len = Math.min(most, age * (16 + 22 * n));
      const px = x + at.x,
        py = y + at.y + 1;
      hud.fill(px, py, 1, Math.round(len), col, 0.35);
      // der Tropfen hängt am Ende, bis der Faden nicht mehr länger wird
      const fall = age - most / (16 + 22 * n) - 0.12;
      const ty = py + len + (fall > 0 ? 170 * fall * fall : 0);
      if (fall < 0.5) hud.fill(px - (len > 5 ? 1 : 0), Math.round(ty), len > 5 ? 2 : 1, 2, ink.face, 0.5);
    }
    x += w + GAP;
  }
}

/** Das Wort zerläuft: Spalte für Spalte sackt es ab, jede in ihrem eigenen Tempo */
function melt(hud: SpriteBatch, layers: readonly Rect[], cols: readonly RGB[], x: number, y: number, i: number, k: number): void {
  const W = 2;
  for (let u = 0; u < layers[0].w; u += W) {
    const wait = noise(i, u + 50) * 0.45;
    const f = clamp((k - wait) / (1 - wait), 0, 1);
    if (f >= 1) continue;
    const drop = Math.round(f * f * 64);
    for (let n = 0; n < layers.length; n++) {
      const r = layers[n];
      piece(hud, r, u, 0, Math.min(W, r.w - u), r.h, x + u, y + drop, cols[n], 0.3 * (1 - f), f < 0.55 ? 1 : 1 - (f - 0.55) / 0.45);
    }
  }
}

/** Das Wort zerfällt in Streifen, die nach beiden Seiten davonschießen */
function shred(hud: SpriteBatch, layers: readonly Rect[], cols: readonly RGB[], x: number, y: number, i: number, k: number): void {
  const H = 3;
  for (let v = 0; v < layers[0].h; v += H) {
    // (derselbe Streifen reißt in allen Lettern zugleich ab)
    const n0 = noise(v, 9),
      wait = n0 * 0.5;
    const f = clamp((k - wait) / 0.5, 0, 1);
    if (f >= 1) continue;
    const slide = Math.round((n0 > 0.5 || v % 2 ? 1 : -1) * (f ** 1.7 * 90 + (f > 0 ? noise(v, i + Math.floor(k * 14)) * 4 : 0)));
    for (let n = 0; n < layers.length; n++) {
      const r = layers[n];
      piece(hud, r, 0, v, r.w, Math.min(H, r.h - v), x + slide, y + v, cols[n], 0.35 + 0.4 * f, 1 - f * f);
    }
  }
}
