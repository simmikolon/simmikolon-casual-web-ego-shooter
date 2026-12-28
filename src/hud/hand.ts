// Was alle Waffen in der Hand im Bild gemeinsam haben: wo sie gerade hängen (Gehen, Schwenken, Atmen), wie das Licht am Ort des
// Spielers auf sie fällt, Mündungsfeuer, Rauch und die Hülsen, die vor der Kamera fliegen. Jede Waffe hat dazu ihre eigene Datei
// (pistol.ts, shotgun.ts, smg.ts); welche dran ist, entscheidet belt.ts.
import { EYE } from '../game/common';
import { CORES } from '../game/data/arms';
import type { Case, Casings } from '../game/weapons/casings';
import { casePhase } from '../game/weapons/casings';
import { MESSING } from '../art/waffen/adler';
import { feuer, FEUER_ARTEN, glutIn, huelse, rauch, RAUCH_BILDER } from '../art/waffen/feuer';
import { PAPPROT } from '../art/waffen/keiler';
import { type Bild, F, korn } from '../art/waffen/bank';
import type { Wirt } from '../art/waffen/waffe';
import { hex, Pix } from '../gfx/pix';
import type { Renderer, RGB } from '../gfx/renderer';
import type { Ui } from '../hud';
import type { Frame } from './face';
import { WHITE } from './kit';

export const HOT: RGB = [1, 0.36, 0.2];

// ---- Bilder, die einmal gezeichnet und bei Bedarf in den Atlas gelegt werden
const drawn = new Map<string, Bild>();
export function sprite(r: Wirt, name: string, make: () => Bild): { name: string; x: number; y: number } | null {
  let b = drawn.get(name);
  if (!b) drawn.set(name, (b = make()));
  if (!r.rects[name] && !r.addSprite(name, b.pix)) return null;
  return { name, x: b.x, y: b.y };
}
const mid = (pix: Pix): Bild => ({ pix, x: -Math.round(pix.w / 2), y: -Math.round(pix.h / 2) });
/** Was fein gezeichnet ist, kommt im Atlas in den Streifen für die Hände: dort ist Platz dafür */
export const place = (r: Renderer): Wirt => (korn === 1 ? r.held : r);
const smoke = (r: Renderer, n: number) => sprite(place(r), `rauch${n}_${korn}`, () => mid(rauch(n, 2 / korn)));
const CASE: Record<Case, (n: number) => Bild> = {
  case: (n) => huelse(MESSING, n, 36),
  shell: (n) => huelse(PAPPROT, n, 40, 6.2, 1.15, MESSING),
  small: (n) => huelse(MESSING, n, 42, 2.7, 0.62),
};

/** Ein kleines Bild aus Zeichen, je Farbe eines */
export function icon(rows: string[], ink: Record<string, string>): Bild {
  const p = new Pix(rows[0].length, rows.length);
  rows.forEach((s, y) => [...s].forEach((c, x) => ink[c] && p.set(x, y, hex(ink[c]))));
  return { pix: p, x: 0, y: 0 };
}

/** Alles, was der Spieler in Händen hält, hat dasselbe Korn: Abstände rasten darauf ein */
export const grid = (v: number): number => Math.round(v / korn) * korn;

/** Im Helm ragt unten in der Mitte der Nasenbügel ins Bild: dort rückt alles um so viel höher */
export const nose = (ui: Ui): number => (ui.helm ? 14 : 0);

/** Das Licht auf Waffe und Händen: wie am Ort des Spielers – aber blankes Metall darf nie ausbrennen, und kräftige Farben färben es nur halb */
export const lit: [number, number, number] = [1, 1, 1];
export function light({ r, g }: Frame): void {
  r.lights.sample(g.x, EYE, g.z, lit, 0.36);
  const top = Math.max(lit[0], lit[1], lit[2]);
  const k = top > 0.86 ? (0.86 + 0.1 * (1 - Math.exp(-(top - 0.86) * 1.5))) / top : 1;
  const grey = (lit[0] + lit[1] + lit[2]) / 3;
  for (let i = 0; i < 3; i++) lit[i] = (lit[i] * 0.65 + grey * 0.35) * k;
}

/**
 * Wo eine Waffe gerade hängt. Gehen wiegt sie, ein Schwenk lässt sie nachziehen; im Stehen atmet er. Ihr Platz hängt an der
 * Bildmitte und nicht am Rand: in Ruhe laufen ihre Kanten damit auf jedem Schirm aufs Fadenkreuz zu (zielen in
 * art/waffen/bank.ts). `side` −1: die in der linken Hand schwingt gegen die rechte und atmet eine Spur später.
 */
export function hang({ g, H, cx }: Frame, side: 1 | -1 = 1): { x: number; y: number; bobX: number; bobY: number } {
  const bobX = Math.cos(g.bobT * 0.5) * 6 * g.bobAmp;
  const bobY = Math.abs(side > 0 ? Math.sin(g.bobT * 0.5) : Math.cos(g.bobT * 0.5)) * 5 * g.bobAmp;
  const breath = 0.9 * (1 - Math.min(1, g.bobAmp * 2));
  const drop = g.dead ? g.deadT * g.deadT * 600 : 0;
  return {
    x: Math.round(cx + bobX + g.sway * 1.15),
    y: Math.round(H / 2 + bobY + Math.sin(g.time * 1.7 - (side > 0 ? 0 : 0.7)) * breath + drop + Math.max(-4, Math.min(8, -g.vy * 1.5))),
    bobX,
    bobY,
  };
}

/** Mündungsfeuer an der Stelle (x, y): `t` Sekunden nach dem Schuss, `n` = der wievielte. R = halbe Größe, je zwei Bildpunkte. Ein geladener Kern färbt es. */
export function flash({ r, g }: Frame, t: number, n: number, x: number, y: number, R = 23): void {
  if (t >= 0.07) return;
  const { core } = g;
  // (in jeder Farbe nur zwei verschiedene: das genügt, und der Atlas ist nicht endlos)
  const art = n % (core ? 2 : FEUER_ARTEN),
    age = t < 0.035 ? 0 : 1;
  const f = sprite(place(r), `feuer${art}_${age}_${R}_${korn}${core ?? ''}`, () => mid(feuer(art, age, (R * 2) / korn, core ? glutIn(CORES[core].col) : undefined)));
  if (f) r.hands.sprite2d(f.name, x + f.x * korn, y + f.y * korn, korn, WHITE, 1);
}

/** Rauch aus der Mündung: drei Wölkchen nach dem Schuss, dann ein Faden, solange der Lauf heiß ist. `since` = Zeit seit dem Schuss. */
export function smokes({ r, g }: Frame, since: number, x: number, y: number, side: 1 | -1 = 1, big = 1): void {
  const out = r.hands;
  for (let i = 0; i < 3; i++) {
    const k = (since - 0.06 - i * 0.045) / ((0.34 + i * 0.05) * big);
    if (k <= 0 || k >= 1) continue;
    const s = smoke(r, Math.min(RAUCH_BILDER - 1, Math.floor(k * RAUCH_BILDER)));
    if (s) out.sprite2d(s.name, x + s.x * korn + grid(([-9, 7, 1][i] * k * big + 2) * side), y + s.y * korn - grid((20 + i * 9) * k * big + 6 + i * 3), korn, WHITE, 0, 1, lit);
  }
  if (since <= 0.4 || since >= 1.9) return;
  const fade = Math.min(1, (1.9 - since) / 0.8);
  for (let h = 0; h < 32; h += korn) {
    const dx = Math.sin(g.time * 3.1 - h * 0.16 + (side > 0 ? 0 : 2)) * (1 + h * 0.09);
    out.fill(x + grid(dx), y - 4 - h, korn, korn, [0.62 * lit[0] * fade, 0.62 * lit[1] * fade, 0.68 * lit[2] * fade]);
  }
}

/** Hülsen im Flug: vor allem anderen */
export function flying(f: Frame, cases: Casings): void {
  const { x, y, bobX, bobY } = hang(f);
  for (const c of cases.flight) {
    const n = casePhase(c.phase);
    const s = sprite(place(f.r), `huelse_${c.kind}${n}_${korn}`, () => CASE[c.kind](n));
    if (s) f.r.hands.sprite2d(s.name, x + grid((c.p[0] / c.p[2]) * F - bobX) + s.x * korn, y - grid((c.p[1] / c.p[2]) * F + bobY) + s.y * korn, korn, WHITE, 0.06, 1, lit);
  }
}
