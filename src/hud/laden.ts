// Der Laden im Bild (game/turm/laden.ts). Seine Tafeln sind aus dunklem Glas: Die Stadt zieht dahinter weiter vorbei. Oben, was man hat, darunter die
// drei Bereiche nebeneinander, dann die Waren untereinander, unten geht es weiter. Was Tasten und Klicks bewirken, steht in app/menus/laden.ts.
import { clamp } from '../core/util';
import type { Game } from '../game/game';
import { GELD } from '../game/turm/kasse';
import { BEREICHE, type Bereich, type Ware, ZEILEN } from '../game/turm/laden';
import { Pix } from '../gfx/pix';
import type { Renderer, RGB } from '../gfx/renderer';
import type { Ui } from '../hud';
import { waffenbild } from './arsenal';
import { ASH, barb, BONE, HOT_INK, pointers, row, STEEL_INK, word } from './eisen';
import { inked, title, WHITE } from './kit';
import { badge } from './knoepfe';

export interface LadenUi {
  bereich: Bereich;
  /** markierte Zeile (WEITER: unten) */
  sel: number;
  /** die hat er eben gekauft (-1: keine), und so lange (s) leuchtet sie noch; so lange zeigt der Kontostand, dass es nicht reicht */
  eben: number;
  ebenT: number;
  arm: number;
}

export const WEITER = ZEILEN;
const NAMEN: Record<Bereich, string> = { waffen: 'WEAPONS', munition: 'AMMO', segen: 'BOONS' };
const NICHTS: Record<Bereich, readonly [string, string]> = {
  waffen: ['SOLD OUT', 'YOU CARRY EVERYTHING WE HAVE - SO FAR'],
  munition: ['NOTHING TO FILL', 'YOUR PISTOL NEVER RUNS DRY'],
  segen: ['SOLD OUT', 'EVERY BOON IS YOURS'],
};
const W0 = 296,
  TAB_Y = 53,
  TAB_H = 15,
  TAB_GAP = 4,
  ROW_Y = 74,
  ROW_H = 21,
  ROW_GAP = 4,
  GO_Y = 207,
  GO_H = 23,
  GO_W = 190;
/** links davon steht das Bild der Ware */
const BILD = 42;
const TAB_W = Math.round((W0 - 2 * TAB_GAP) / 3);
const GLAS: RGB = [0.02, 0.026, 0.05],
  KANTE: RGB = [0.2, 0.26, 0.34],
  BERNSTEIN: RGB = [1, 0.72, 0.24];

/** Was liegt dort? tab: welcher Bereich (-1: keiner), zeile: welche von n Waren, WEITER oder -1 */
export function ladenHit(W: number, H: number, fx: number, fy: number, n: number): { tab: number; zeile: number } {
  const x = fx * W - Math.round(W / 2 - W0 / 2),
    y = fy * H;
  if (y >= GO_Y - 2 && y < GO_Y + GO_H + 4) return { tab: -1, zeile: Math.abs(x - W0 / 2) < GO_W / 2 + 4 ? WEITER : -1 };
  if (x < 0 || x >= W0) return { tab: -1, zeile: -1 };
  if (y >= TAB_Y - 2 && y < TAB_Y + TAB_H + 2) return { tab: clamp(Math.floor(x / (TAB_W + TAB_GAP)), 0, BEREICHE.length - 1), zeile: -1 };
  const i = Math.floor((y - ROW_Y + ROW_GAP / 2) / (ROW_H + ROW_GAP));
  return { tab: -1, zeile: i >= 0 && i < n ? i : -1 };
}

/** Dunkles Glas: Durch jeden achten Bildpunkt scheint, was dahinter liegt */
const KACHEL = 32;
function kachel(): Pix {
  const p = new Pix(KACHEL, KACHEL);
  for (let y = 0; y < KACHEL; y++) for (let x = 0; x < KACHEL; x++) if (x & 1 || y & 1 || ((x + y) >> 1) & 1) p.d.fill(255, (y * KACHEL + x) * 4, (y * KACHEL + x) * 4 + 4);
  return p;
}
/** Eine Tafel daraus, mit Rand; `dicht`: Es scheint nichts durch */
function glas(r: Renderer, x: number, y: number, w: number, h: number, kante: RGB, dicht = false, col: RGB = GLAS): void {
  const { hud } = r;
  const name = 'laden_glas';
  if (dicht || (!r.rects[name] && !r.addSprite(name, kachel()))) hud.fill(x, y, w, h, col);
  else {
    const q = r.rects[name];
    for (let v = 0; v < h; v += KACHEL)
      for (let u = 0; u < w; u += KACHEL) {
        const pw = Math.min(KACHEL, w - u),
          ph = Math.min(KACHEL, h - v);
        hud.rect2d({ x: q.x, y: q.y, w: pw, h: ph }, x + u, y + v, pw, ph, col);
      }
  }
  hud.fill(x, y - 1, w, 1, kante);
  hud.fill(x, y + h, w, 1, kante);
  hud.fill(x - 1, y, 1, h, kante);
  hud.fill(x + w, y, 1, h, kante);
}

export function drawLaden(r: Renderer, g: Game, ui: Ui): void {
  const { hud } = r;
  const laden = g.turm?.laden;
  if (!laden) return;
  const { bereich, sel, eben, ebenT, arm } = ui.laden;
  const { clock } = ui;
  const cx = r.W / 2,
    x0 = Math.round(cx - W0 / 2),
    x1 = x0 + W0;
  title(r, 'COMPANY STORE', 6, [0.08, 0.34, 0.24]);
  const geld = '$' + laden.geld,
    knapp = arm > 0 && Math.floor(arm * 12) & 1;
  inked(hud, geld, cx, 34, 2, knapp ? BERNSTEIN : GELD, 0.5, 0.35);

  // ---- die Bereiche
  BEREICHE.forEach((b, i) => {
    const x = x0 + i * (TAB_W + TAB_GAP),
      on = b === bereich;
    glas(r, x, TAB_Y, TAB_W, TAB_H, on ? GELD : KANTE, on);
    hud.text(NAMEN[b], x + TAB_W / 2, TAB_Y + 4, 1, on ? WHITE : ASH, 0.5, on ? 0.35 : 0);
    if (on) hud.fill(x + 1, TAB_Y + TAB_H - 2, TAB_W - 2, 1, GELD, 0.6);
  });
  for (const links of [true, false]) barb(r, links ? Math.max(7, x0 - 12) : Math.min(r.W - 7, x1 + 12), TAB_Y + 8, links, true, clock);

  // ---- die Waren
  const waren = laden.waren[bereich];
  waren.forEach((w, i) => zeile(r, w, x0, ROW_Y + i * (ROW_H + ROW_GAP), laden.geht(w), i === sel, i === eben ? ebenT : 0, ui));
  if (!waren.length) {
    glas(r, x0, ROW_Y, W0, 44, KANTE);
    hud.text(NICHTS[bereich][0], cx, ROW_Y + 12, 1, BONE, 0.5);
    hud.text(NICHTS[bereich][1], cx, ROW_Y + 25, 1, ASH, 0.5);
  }

  // ---- weiter
  const on = sel === WEITER,
    gx = Math.round(cx - GO_W / 2);
  row(r, gx, GO_Y, GO_W, GO_H, on, clock);
  if (on) pointers(r, gx, GO_Y, GO_W, GO_H, clock);
  word(hud, 'CONTINUE', cx, GO_Y + 1, on ? HOT_INK : STEEL_INK, on ? 0.35 : 0);
  if (ui.pad) badge(r, on ? 'A' : 'B', gx + GO_W - 4, GO_Y + GO_H / 2);
}

function zeile(r: Renderer, w: Ware, x: number, y: number, geht: boolean, on: boolean, blitz: number, ui: Ui): void {
  const { hud } = r;
  const { col } = w;
  const frei = !w.fort;
  glas(r, x, y, W0, ROW_H, on ? col : KANTE, on, on ? [col[0] * 0.13 + 0.02, col[1] * 0.13 + 0.02, col[2] * 0.13 + 0.04] : GLAS);
  if (on) {
    const n = Math.round(Math.sin(ui.clock * 6) * 1.5);
    hud.text('>', x - 9 + n, y + 7, 1, col, 0, 0.5);
    hud.text('<', x + W0 + 4 - n, y + 7, 1, col, 0, 0.5);
  }
  // (was er sich nicht leisten kann oder schon hat, tritt zurück)
  const matt = frei ? (geht ? 1 : 0.55) : 0.35;
  const bild = w.segen ? 'perk_' + w.segen : w.waffe ? waffenbild(r, w.waffe) : 'perk_rob';
  if (bild) {
    const q = r.rects[bild],
      s = w.segen ? 1.5 : 1;
    const bx = Math.round(x + BILD / 2 - (q.w * s) / 2),
      by = Math.round(y + ROW_H / 2 - (q.h * s) / 2);
    const c: RGB = [col[0] * matt, col[1] * matt, col[2] * matt];
    if (w.paar) hud.sprite2d(bild, bx - 2, by - 3, s, [c[0] * 0.6, c[1] * 0.6, c[2] * 0.6]);
    hud.sprite2d(bild, bx + (w.paar ? 1 : 0), by + (w.paar ? 1 : 0), s, c, (on ? 0.5 : 0.2) * matt);
  }
  hud.text(w.name, x + BILD, y + 2, 1, blitz > 0 ? WHITE : frei ? (on ? WHITE : geht ? col : BONE) : ASH, 0, on ? 0.3 : 0.1);
  hud.text(w.desc, x + BILD, y + 11, 1, on ? BONE : ASH);
  hud.text(frei ? '$' + w.preis : w.fort, x + W0 - 7, y + 2, 1, blitz > 0 ? WHITE : frei && geht ? GELD : ASH, 1, blitz > 0 ? 1 : frei && geht ? 0.3 : 0);
  if (on && ui.pad && frei && geht) badge(r, 'A', x + W0 + 24, y + ROW_H / 2);
}
