// Der Raum der Brut im Bild: links steht er selbst (game/schau.ts), rechts die Tafel – Name, was er kann, wie man ihn übersteht – und
// darunter, was man mit ihm tun will. Was Tasten und Klicks bewirken, steht in app/menus/brut.ts.
import { BROOD, traits } from '../game/data/brut';
import type { Renderer, RGB } from '../gfx/renderer';
import type { Ui } from '../hud';
import { ASH, barb, BONE, ease, GLOW, HOT, HOT_INK, plate, row, STEEL_INK, ticks, word } from './eisen';
import { badge } from './knoepfe';
import { cardTab, inked, WHITE, wrap } from './kit';
import { drawWord, wordWidth } from './lettering';

/** Die Zeilen unter der Tafel */
export const BROOD_KILL = 0,
  BROOD_FIGHT = 1,
  BROOD_BACK = 2,
  BROOD_ROWS = 3;
const ROW_NAMES = ['TÖTEN', 'KÄMPFEN', 'ZURÜCK'] as const;

/** Was gerade zu sehen ist */
export interface BroodUi {
  /** der wievielte (BROOD) */
  at: number;
  /** so viele hat man schon erlegt; so viel hält dieser noch aus (0..1) */
  kills: number;
  left: number;
  /** markierte Zeile; der Pfeil, über dem der Zeiger steht (-1/1, sonst 0); so lange steht er schon da (s) */
  sel: number;
  pick: number;
  t: number;
}

const NAME_Y = 16,
  ALIAS_Y = 48,
  PLATE_Y = 68,
  LINE = 11;
const ROW_Y = 164,
  ROW_H = 19,
  ROW_GAP = 5;
/** Die Pfeile stehen links und rechts neben ihm, auf dieser Höhe */
const ARROW_Y = 122;
/** Balken: fünf Felder, so breit und hoch */
const CELL = { w: 5, h: 5, gap: 3 };
const FULL: RGB = [0.95, 0.55, 0.16],
  HOLLOW: RGB = [0.16, 0.15, 0.2];

/** Die Tafel: linker Rand und Breite. Im schmalen Bild (4:3) wird sie schmaler, damit er links noch Platz hat */
function board(W: number): { x: number; w: number } {
  const w = Math.min(196, W - 168);
  return { x: Math.round(W - w - (W > 380 ? 22 : 12)), w };
}
const rowTop = (i: number): number => ROW_Y + i * (ROW_H + ROW_GAP);

/** Was bei (fx, fy), in Anteilen des Bildes, liegt: eine Zeile (sonst -1), ein Pfeil (-1/1, sonst 0) – oder er selbst */
export function broodHit(W: number, H: number, fx: number, fy: number): { row: number; pick: number; foe: boolean } {
  const px = fx * W,
    py = fy * H;
  const { x, w } = board(W);
  const out = { row: -1, pick: 0, foe: false };
  if (px < x - 6) {
    if (Math.abs(py - ARROW_Y) < 26) out.pick = px < 30 ? -1 : px > x - 34 ? 1 : 0;
    out.foe = !out.pick;
  } else if (px <= x + w + 4) for (let i = 0; i < BROOD_ROWS; i++) if (py >= rowTop(i) - ROW_GAP / 2 && py < rowTop(i) + ROW_H + ROW_GAP / 2) out.row = i;
  return out;
}

/** 1284 → 1.284 */
const dotted = (n: number): string => ('' + n).replace(/\B(?=(\d{3})+$)/g, '.');

export function drawBrood(r: Renderer, ui: Ui, b: BroodUi): void {
  const { hud } = r;
  const { clock } = ui;
  const kin = BROOD[b.at];
  const { x, w } = board(r.W);
  const cx = x + w / 2;

  // wer es ist
  const wide = wordWidth(kin.name);
  if (wide !== null && wide <= w + 12) drawWord(hud, kin.name, cx, NAME_Y, STEEL_INK, b.t, 9, 1, 0);
  else word(hud, kin.name, cx, NAME_Y + 9, STEEL_INK, 0, true);
  inked(hud, kin.alias, cx, ALIAS_Y, 1, GLOW, 0.5, 0.2);

  // was er kann
  const tip = wrap(kin.tip, Math.floor((w - 18) / 6));
  const lines = w > 180 ? 2 : 3;
  const h = 4 * LINE + 17 + Math.max(lines, tip.length) * 10 + 4;
  plate(r, x, PLATE_Y, w, h);
  cardTab(r, cx, PLATE_Y, [[kin.from, BONE]]);
  const { life, pace, harm } = traits(kin);
  const unit = Math.min(20, Math.floor((w - 82) / 5));
  const bx = x + w - 10 - 5 * unit + CELL.gap;
  // (die Balken laufen voll, wenn er erscheint; das Leben läuft mit jedem Treffer wieder heraus)
  const grown = ease(b.t / 0.5);
  (
    [
      ['LEBEN', life * Math.min(grown, b.left)],
      ['TEMPO', pace * grown],
      ['SCHADEN', harm * grown],
    ] as const
  ).forEach(([name, v], i) => {
    const y = PLATE_Y + 10 + i * LINE;
    hud.text(name, x + 10, y, 1, ASH);
    for (let k = 0; k < 5; k++) {
      const cw = unit - CELL.gap,
        fill = Math.round(cw * Math.min(1, Math.max(0, v - k)));
      hud.fill(bx + k * unit, y + 1, cw, CELL.h, HOLLOW);
      if (fill > 0) hud.fill(bx + k * unit, y + 1, fill, CELL.h, FULL, 0.35);
    }
  });
  const ky = PLATE_Y + 10 + 3 * LINE;
  hud.text('IM KAMPF ERLEGT', x + 10, ky, 1, ASH);
  hud.text(dotted(b.kills), x + w - 10, ky, 1, b.kills > 0 ? HOT : ASH, 1, b.kills > 0 ? 0.2 : 0);
  tip.forEach((l, i) => hud.text(l, x + 10, ky + 17 + i * 10, 1, BONE));

  // was man mit ihm tun will
  for (let i = 0; i < BROOD_ROWS; i++) {
    const y = rowTop(i),
      on = i === b.sel;
    row(r, x, y, w, ROW_H, on, clock);
    word(hud, ROW_NAMES[i], cx, y + 3, on ? HOT_INK : STEEL_INK, on ? 0.35 : 0, true);
    if (on) ticks(r, x, y, w, ROW_H, clock);
    if (!ui.pad) continue;
    if (i === BROOD_KILL) badge(r, 'RT', x + w - 4, y + ROW_H / 2);
    else if (i === BROOD_BACK) badge(r, 'B', x + w - 4, y + ROW_H / 2);
    else if (on) badge(r, 'A', x + w - 4, y + ROW_H / 2);
  }

  // und wer noch wartet
  barb(r, 16, ARROW_Y, true, b.pick < 0, clock);
  barb(r, x - 20, ARROW_Y, false, b.pick > 0, clock);
  inked(hud, b.at + 1 + '/' + BROOD.length, Math.round(r.W * 0.25), 226, 1, ASH, 0.5);
}

/** Der Kampf im Raum der Brut: gegen wen es geht, und wie viele schon liegen */
export function drawTrial(r: Renderer, cx: number, name: string, kills: number): void {
  inked(r.hud, name, cx, 7, 1, BONE, 0.5);
  inked(r.hud, 'ERLEGT ' + kills, cx, 18, 1, kills > 0 ? HOT : WHITE, 0.5, 0.2);
}
