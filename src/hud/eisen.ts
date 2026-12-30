// Womit die Menüs zeichnen: Platten aus Eisen, die markierte im Feuer; Worte aus gemeißelten Lettern; die Schädel, die auf die
// gewählte Zeile starren. Die Bilder dazu stehen in art/menue.ts.
import { LETTERS, LETTER_TOP, SMALL_LETTERS, SMALL_TOP } from '../art/lettering';
import { GRAVE, NIGHT, PLATE, POINTER } from '../art/menue';
import { clamp } from '../core/util';
import type { Renderer, RGB, SpriteBatch } from '../gfx/renderer';
import { type Ink, SPACE_SMALL, wordWidth } from './lettering';

/** Schrift auf kaltem Eisen, Beiwerk, das Markierte, seine Glut, der Rand einer Karte, Kohle */
export const BONE: RGB = [0.8, 0.75, 0.66];
export const ASH: RGB = [0.5, 0.47, 0.53];
export const HOT: RGB = [1, 0.88, 0.5];
export const GLOW: RGB = [1, 0.58, 0.18];
export const IRON: RGB = [0.3, 0.29, 0.38];
export const COAL: RGB = [0.05, 0.045, 0.07];

/** Lettern aus Stahl, aus Stahl, der im Feuer lag, und hinter Schloss und Riegel */
export const STEEL_INK: Ink = { face: [0.56, 0.58, 0.68], edge: [0.17, 0.15, 0.22], gloss: [0.82, 0.85, 0.92], blood: false };
export const HOT_INK: Ink = { face: [1, 0.72, 0.26], edge: [0.5, 0.13, 0.03], gloss: [1, 0.97, 0.74], blood: false };
export const DULL_INK: Ink = { face: [0.42, 0.41, 0.5], edge: [0.13, 0.11, 0.17], gloss: [0.6, 0.6, 0.68], blood: false };

const part = { x: 0, y: 0, w: 0, h: 0 };
/** Stücke einer Seite: woher, wohin, wie lang. Die Ränder bleiben, die Mitte wiederholt sich */
const cuts: number[] = [];
const rows: number[] = [];
function slice(out: number[], n: number, src: number): void {
  const { cap } = PLATE;
  const a = Math.min(cap, Math.ceil(n / 2)),
    b = Math.min(cap, Math.floor(n / 2));
  out.length = 0;
  out.push(0, 0, a);
  for (let at = a; at < n - b; at += src - 2 * cap) out.push(cap, at, Math.min(src - 2 * cap, n - b - at));
  out.push(src - b, n - b, b);
}

/** Eine Platte, so groß wie nötig; der dunkle Rand liegt außen herum (wie bei kit.box). heat: 0 = kalt, sonst wie hell sie glüht */
export function plate(r: Renderer, x: number, y: number, w: number, h: number, heat = 0): void {
  const { hud } = r;
  const { band } = PLATE;
  const name = heat > 0 ? 'm_glut' : 'm_platte';
  const tint: RGB = heat > 0 ? [heat, heat, heat] : [1, 1, 1];
  slice(cuts, w + 2, PLATE.w);
  slice(rows, h + 2, PLATE.h);
  for (let j = 0; j < rows.length; j += 3)
    // (ein Stück reicht oft über mehrere Streifen)
    for (let at = 0; at < rows[j + 2]; at += part.h) {
      const v = rows[j] + at;
      const src = hud.rects[name + Math.floor(v / band)];
      part.y = src.y + (v % band);
      part.h = Math.min(band - (v % band), rows[j + 2] - at);
      for (let i = 0; i < cuts.length; i += 3) {
        part.x = src.x + cuts[i];
        part.w = cuts[i + 2];
        hud.rect2d(part, x - 1 + cuts[i + 1], y - 1 + rows[j + 1] + at, part.w, part.h, tint);
      }
    }
}

/** So flackert die Glut in der markierten Zeile */
export const ember = (clock: number): number => 0.86 + 0.09 * Math.sin(clock * 5.3) + 0.05 * Math.sin(clock * 13.7 + Math.sin(clock * 3.1));

/** Eine Zeile zum Auswählen: Platte mit Nieten, die markierte glüht */
export function row(r: Renderer, x: number, y: number, w: number, h: number, on: boolean, clock: number): void {
  plate(r, x, y, w, h, on ? ember(clock) : 0);
  const ny = y + Math.round(h / 2) - 2;
  for (const nx of [x + 3, x + w - 7]) r.hud.sprite2d(on ? 'm_niete_heiss' : 'm_niete', nx, ny);
}

/** Die Schädel links und rechts der gewählten Zeile (sie steht in Zeile y bis y + h) */
export function pointers(r: Renderer, x: number, y: number, w: number, h: number, clock: number): void {
  const sway = Math.round(Math.sin(clock * 5) * 1.4);
  const eyes = 0.65 + 0.35 * Math.sin(clock * 9 + Math.sin(clock * 4.3));
  const top = y + Math.round((h - POINTER) / 2) - 1;
  for (const px of [x - POINTER - 5 + sway, x + w + 5 - sway]) {
    r.hud.sprite2d('m_kopf', px, top, 1, [0.92, 0.92, 0.92]);
    r.hud.sprite2d('m_blick', px, top, 1, [0.5 + 0.5 * eyes, 0.5 * eyes + 0.4, 0.4 * eyes + 0.3], eyes);
  }
}

/** Die kleinen Zeiger niedriger Zeilen: zwei Pfeilspitzen aus Glut */
export function ticks(r: Renderer, x: number, y: number, w: number, h: number, clock: number): void {
  const n = Math.round(Math.sin(clock * 6) * 1.5);
  const ty = y + Math.round((h - 7) / 2);
  for (let i = 0; i < 4; i++) {
    const c: RGB = i === 3 ? HOT : GLOW;
    r.hud.fill(x - 10 + n + i, ty + i, 1, 7 - 2 * i, c, 0.6);
    r.hud.fill(x + w + 9 - n - i, ty + i, 1, 7 - 2 * i, c, 0.6);
  }
}

/** Ein Wort in Lettern (small: in den kleinen), mittig um cx, Oberkante der Großbuchstaben bei y. Fehlt eine Letter, steht es in der einfachen Schrift da */
export function word(hud: SpriteBatch, text: string, cx: number, y: number, ink: Ink, glow = 0, small = false): void {
  const w = wordWidth(text, small);
  if (w === null) {
    hud.text(text, cx, y + (small ? 2 : 3), small ? 1 : 2, ink.face, 0.5, glow);
    return;
  }
  const x0 = Math.round(cx - w / 2);
  const book = small ? SMALL_LETTERS : LETTERS;
  const up = (small ? SMALL_TOP : LETTER_TOP) + 1;
  for (const [layer, col, k] of [
    ['K', ink.edge, 0.5],
    ['L', ink.face, 1],
    ['G', ink.gloss, 0.6],
  ] as const) {
    let x = x0;
    for (const ch of text) {
      if (ch === ' ') {
        x += small ? SPACE_SMALL + 2 : 10;
        continue;
      }
      hud.sprite2d(layer + (small ? 'K_' : '_') + ch, x - 1, y - up, 1, col, glow * k);
      x += book[ch].w + 2;
    }
  }
}

/** Pfeilspitze zum Blättern, Mitte bei (x, y) */
export function barb(r: Renderer, x: number, y: number, left: boolean, hot: boolean, clock: number): void {
  const n = Math.round(Math.sin(clock * 5) * 1.5) * (left ? -1 : 1);
  r.hud.sprite2d('m_pfeil_' + (left ? 'l' : 'r') + (hot ? '_heiss' : ''), x - 6 + n, y - 9);
}

/** Ein Grabstein, untere Mitte bei (x, y). look wie in art/menue.ts */
export function grave(r: Renderer, i: number, look: number, x: number, y: number, on: boolean, clock: number): void {
  const { hud } = r;
  const px = Math.round(x - GRAVE.w / 2),
    py = y - GRAVE.h + (on ? -3 : 0);
  const k = on ? 1.1 : 0.78;
  if (on) {
    // davor liegt Glut
    const e = ember(clock);
    hud.fill(px + 1, y - 4, GRAVE.w - 2, 2, [GLOW[0] * e, GLOW[1] * e, GLOW[2] * e], 0.7);
    hud.fill(px + 4, y - 5, GRAVE.w - 8, 1, HOT, 0.8);
  }
  hud.sprite2d('m_grab' + i + '_' + look, px, py, 1, [k, k, k]);
}

/** n kleine Totenköpfe von max, die übrigen nur als Schatten */
export function tally(hud: SpriteBatch, x: number, y: number, n: number, max: number, col: RGB, glow = 0): void {
  for (let i = 0; i < max; i++) hud.sprite2d('m_tote', x + i * 8, y, 1, i < n ? col : [0.16, 0.14, 0.2], i < n ? glow : 0);
}

/** Tiefe Nacht über dem ganzen Bild; k = 1: nichts dringt durch, darunter löst sie sich punktweise auf */
export function night(r: Renderer, k: number, y0 = 0, y1 = r.H): void {
  if (k <= 0) return;
  const { x: sx, y: sy } = r.hud.rects.m_nacht;
  for (let y = y0; y < y1; y += NIGHT)
    for (let x = 0; x < r.W; x += NIGHT) {
      part.x = sx;
      part.y = sy;
      part.w = NIGHT;
      part.h = Math.min(NIGHT, y1 - y);
      r.hud.rect2d(part, x, y, NIGHT, part.h, [1, 1, 1], 0, Math.min(1, k));
    }
}

/** 0 → 1 mit Schwung, der am Ende ausläuft */
export const ease = (k: number): number => 1 - (1 - clamp(k, 0, 1)) ** 3;
