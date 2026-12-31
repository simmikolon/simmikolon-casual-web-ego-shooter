// Womit HUD und Menüs zeichnen, gleich in welchem Spiel: Farben, Schriftzug, Kästen, Zeilen aus Taste und Wirkung,
// die Reihe der Segen. Benutzt von hud.ts und arena.ts.
import type { Game } from '../game/game';
import { PERKS } from '../game/data/perks';
import type { Renderer, RGB, SpriteBatch } from '../gfx/renderer';
import { ASH, BONE, IRON, plate, STEEL_INK, word } from './eisen';
import type { Frame } from './frame';

export const WHITE: RGB = [1, 1, 1];
export const DIM: RGB = [0.55, 0.5, 0.7];
export const LAV: RGB = [0.78, 0.72, 0.95];
export const YELLOW: RGB = [1, 0.92, 0.35];
export const PINK: RGB = [1, 0.3, 0.55];
export const RED: RGB = [1, 0.2, 0.25];
export const INK: RGB = [0.03, 0.01, 0.06];
export const OFF: RGB = [0.3, 0.24, 0.42];
export const EMBER: RGB = [1, 0.6, 0.2];
export const CYAN: RGB = [0.55, 0.95, 1];
export const BLOOD: RGB = [1, 0.22, 0.26];
export const CURSE: RGB = [1, 0.3, 0.92];
export const PANEL: RGB = [0.07, 0.04, 0.13];
/** Startseite, Pause, Einstellungen, Ergebnis: alles steht in einer Spalte dieser Breite */
export const COL_W = 232;

export const mmss = (t: number): string => {
  const m = Math.floor(t / 60),
    s = Math.floor(t % 60);
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
};

export function dim(r: Renderer): void {
  for (let y = 0; y < r.H; y += 64) for (let x = 0; x < r.W; x += 64) r.hud.sprite2d('dither', x, y);
}

/** Überschrift eines Menüs in gemeißelten Lettern: Stahl, die Kante in der Farbe dessen, worum es geht */
export function title(r: Renderer, text: string, y: number, edge: RGB = STEEL_INK.edge): void {
  word(r.hud, text, r.W / 2, y, { ...STEEL_INK, edge }, 0.12);
}

/** Schrift mit dunklem Rand ringsum: bleibt auch vor hellen Wänden und mitten im Getümmel lesbar */
export function inked(hud: SpriteBatch, text: string, x: number, y: number, scale: number, col: RGB, align = 0, glow = 0): void {
  x -= hud.textWidth(text, scale) * align;
  for (const [dx, dy] of RING) hud.text(text, x + dx * scale, y + dy * scale, scale, INK, 0, 0, false);
  hud.text(text, x, y, scale, col, 0, glow, false);
}
const RING = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [1, 1],
] as const;

/**
 * Eine Zeile oben in der Mitte, höchstens room breit: ist sie länger, werden am Gedankenstrich zwei daraus – erst, was ist,
 * darunter, was zu tun ist.
 */
export function headline({ r, cx }: Frame, text: string, y: number, room: number, col: RGB, glow: number): void {
  const cut = r.hud.textWidth(text) > room ? text.indexOf(' - ') : -1;
  inked(r.hud, cut > 0 ? text.slice(0, cut) : text, cx, y, 1, col, 0.5, glow);
  if (cut > 0) inked(r.hud, text.slice(cut + 3), cx, y + 10, 1, col, 0.5, glow);
}

/** Bricht einen Text in Zeilen von höchstens n Zeichen um; dashed: am liebsten am Gedankenstrich, der dann entfällt */
export function wrap(text: string, n: number, dashed = false): string[] {
  if (text.length <= n) return text ? [text] : [];
  const dash = dashed ? text.indexOf(' - ') : -1;
  if (dash > 0) return [...wrap(text.slice(0, dash), n, true), ...wrap(text.slice(dash + 3), n, true)];
  let cut = text.lastIndexOf(' ', n);
  if (cut <= 0) cut = n;
  // (kein Gedankenstrich am Anfang einer Zeile: er bleibt oben stehen)
  if (text.startsWith(' - ', cut) && cut + 2 <= n) cut += 2;
  return [text.slice(0, cut), ...wrap(text.slice(cut).trimStart(), n, dashed)];
}

/** Rahmen mit Füllung: 1 Pixel Kante außen herum, die Ecken abgeschlagen */
export function box(r: Renderer, x: number, y: number, w: number, h: number, edge: RGB, inner: RGB, glow = 0): void {
  r.hud.fill(x, y - 1, w, h + 2, edge, glow);
  r.hud.fill(x - 1, y, w + 2, h, edge, glow);
  r.hud.fill(x, y, w, h, inner);
}

/** Eine Zeile aus Paaren „Taste Wirkung“: die Taste hell, die Wirkung matt; zentriert um cx. */
export function keyLine(r: Renderer, pairs: readonly (readonly [string, string, RGB?])[], cx: number, y: number, key: RGB = BONE, act: RGB = ASH): void {
  const hud = r.hud;
  const SP = 16;
  let w = -SP;
  for (const [k, a] of pairs) w += hud.textWidth(k) + 6 + hud.textWidth(a) + SP;
  let x = Math.round(cx - w / 2);
  for (const [k, a, c] of pairs) {
    hud.text(k, x, y, 1, key);
    x += hud.textWidth(k) + 6;
    hud.text(a, x, y, 1, c ?? act);
    x += hud.textWidth(a) + SP;
  }
}

/** Schneide der Klingen neben einer Unterzeile */
const BLADE: RGB = [0.62, 0.62, 0.72];

/** Unterzeile unter einem Schriftzug: Textstücke in eigenen Farben zwischen zwei feinen Klingen, so breit wie die Spalte. */
export function tagline(r: Renderer, parts: readonly (readonly [string, RGB])[], y: number): void {
  const hud = r.hud;
  const cx = r.W / 2;
  const x0 = Math.round(cx - COL_W / 2);
  let w = -6;
  for (const [t] of parts) w += hud.textWidth(t) + 6;
  let x = Math.round(cx - w / 2);
  for (const [t, c] of parts) {
    hud.text(t, x, y, 1, c);
    x += hud.textWidth(t) + 6;
  }
  const lw = Math.round((COL_W - w) / 2) - 8;
  if (lw < 4) return;
  // (zwei Klingen, die Spitze zum Text)
  hud.fill(x0, y + 3, lw, 1, IRON);
  hud.fill(x0, y + 2, lw - 5, 1, BLADE);
  hud.fill(x0 + COL_W - lw, y + 3, lw, 1, IRON);
  hud.fill(x0 + COL_W - lw + 5, y + 2, lw - 5, 1, BLADE);
}

/** Die Segen der Partie als Reihe kleiner Symbole; Punkte darunter zählen die Stufen. */
export function perkRow(r: Renderer, g: Game, x0: number, y: number, perRow: number, center = false): void {
  const n = g.perkList.length;
  for (let i = 0; i < n; i++) {
    const id = g.perkList[i];
    const p = PERKS[id];
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, n - row * perRow);
    const x = (center ? x0 - (inRow * 12 - 3) / 2 : x0) + (i % perRow) * 12,
      yy = y + row * 14;
    // ein verbrauchter Phönix bleibt als Asche stehen
    const spent = id === 'phoenix' && g.phoenixUsed;
    r.hud.sprite2d('perk_' + id, x + 1, yy + 1, 1, INK);
    r.hud.sprite2d('perk_' + id, x, yy, 1, spent ? OFF : p.col, spent ? 0 : 0.35);
    if (p.max > 1) for (let k = 0; k < g.perks[id]; k++) r.hud.fill(x + k * 3, yy + 10, 2, 1, p.col, 0.3);
  }
}

/** Reiter mittig auf der Oberkante einer Karte; der Text in Stücken, jedes in eigener Farbe. */
export function cardTab(r: Renderer, cx: number, y: number, parts: readonly (readonly [string, RGB])[]): void {
  const hud = r.hud;
  let w = 0;
  for (const [t] of parts) w += hud.textWidth(t) + 6;
  w -= 6;
  plate(r, Math.round(cx - w / 2 - 6), y - 6, w + 12, 10);
  let x = Math.round(cx - w / 2);
  for (const [t, c] of parts) {
    hud.text(t, x, y - 4, 1, c, 0, 0, false);
    x += hud.textWidth(t) + 6;
  }
}

/** So viel Bild (Pixel) ist auf dem Radar ein Schritt */
export const RADAR_SCALE = 20 / 15;

/** Wo (x, z) auf dem Radar liegt, gemessen von dessen Mitte; was weiter weg ist, bleibt als Richtung am Rand hängen. */
export function radarSpot(g: Game, x: number, z: number, out: { x: number; y: number }): void {
  const fx = Math.cos(g.yaw),
    fz = Math.sin(g.yaw);
  const dx = x - g.x,
    dz = z - g.z;
  out.x = (-fz * dx + fx * dz) * RADAR_SCALE;
  out.y = -(fx * dx + fz * dz) * RADAR_SCALE;
  const l = Math.hypot(out.x, out.y);
  if (l > 19) {
    out.x *= 19 / l;
    out.y *= 19 / l;
  }
}
