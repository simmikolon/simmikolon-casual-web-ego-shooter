// Der Titel und seine Seiten: vorn die Startseite – nur das Logo und drei Zeilen –, dahinter die Arenen mit ihren
// Schwierigkeitsgraden und Bestwerten. Was Tasten und Klicks darauf bewirken, steht in app/menus/title.ts.
import { GRAVE } from '../art/menue';
import { LOGO } from '../art/logo';
import { DIFFICULTIES } from '../game/difficulty';
import { GOLD } from '../game/data/enemies';
import type { Renderer, RGB } from '../gfx/renderer';
import type { Ui } from '../hud';
import * as arena from './arena';
import { drawDuell } from './duell';
import { drawTurm } from './turm';
import { badge } from './knoepfe';
import { drawLegal } from './pforte';
import { ASH, barb, BONE, DULL_INK, ease, ember, GLOW, grave, HOT, HOT_INK, plate, pointers, row, STEEL_INK, tally, ticks, word } from './eisen';
import { COL_W, dim, inked, keyLine, mmss, tagline, WHITE, wrap } from './kit';
import { drawWord } from './lettering';
import { drawIntro, drawLogo, drawSpill } from './logo';

/** Die Seiten des Titels */
export type Page = 'start' | 'arenen' | 'duell' | 'turm';

// ---------------------------------------------------------------- Startseite

/** Oberkante des Logos */
const LOGO_Y = 14;
/** Einträge der Startseite */
export const START_PLAY = 0,
  START_TURM = 1,
  START_DUELL = 2,
  START_BROOD = 3,
  START_SETTINGS = 4,
  START_ITEMS = 5;
const START_NAMES = ['START GAME', 'THE TOWER', 'DEATHMATCH', 'THE HORDE', 'SETTINGS'] as const;
/** ... Breite, Höhe, Abstand. Sie stehen mittig zwischen den Klingen des Logos (Zeile 110) und den Kniffen: Bis zu fünf passen dorthin */
const BAR_W = 184,
  BAR_H = 17,
  BAR_GAP = 2,
  BAR_MID = 156;
const BAR_Y = Math.round(BAR_MID - (START_ITEMS * (BAR_H + BAR_GAP) - BAR_GAP) / 2);
/** Kniffe: Oberkante der ersten Zeile, so viele Zeichen gehen in eine, so lange steht einer da (s) */
const TIP_Y = 206,
  TIP_CHARS = 50,
  TIP_TIME = 6;
const barTop = (i: number): number => BAR_Y + i * (BAR_H + BAR_GAP);

/** Trifft (fx, fy), in Anteilen des Bildes, einen Eintrag der Startseite? Seine Nummer oder -1 */
export function startHit(W: number, H: number, fx: number, fy: number): number {
  const y = fy * H;
  if (Math.abs(fx * W - W / 2) > BAR_W / 2 + 4) return -1;
  for (let i = 0; i < START_ITEMS; i++) if (y >= barTop(i) - BAR_GAP / 2 && y < barTop(i) + BAR_H + BAR_GAP / 2) return i;
  return -1;
}

/** Die Oberkante der ersten Zeile, je Spalte des Bildes: darauf landet, was vom Logo tropft – daneben geht es hinab */
const ledge =
  (W: number, H: number) =>
  (x: number): number =>
    Math.abs(x + 0.5 - W / 2) < BAR_W / 2 + 1 ? BAR_Y - 1 : H;

function drawStart(r: Renderer, ui: Ui): void {
  const { hud } = r;
  const cx = r.W / 2;
  const x0 = Math.round(cx - BAR_W / 2);
  const t = ui.pageT;
  drawLogo(r, ui.clock, ui.sliders.gore, LOGO_Y, ledge(r.W, r.H));
  tagline(r, [['SURVIVE. UNTIL THE LAST LORD FALLS.', BONE]], LOGO_Y + LOGO.foot + 9);
  for (let i = 0; i < START_ITEMS; i++) {
    const y = barTop(i);
    const on = i === ui.menuSel;
    // sie schießen von beiden Seiten herein
    const x = x0 + Math.round((i & 1 ? 1 : -1) * (1 - ease((t - 0.08 * i) / 0.26)) * (cx + BAR_W / 2));
    row(r, x, y, BAR_W, BAR_H, on, ui.clock);
    word(hud, START_NAMES[i], x + BAR_W / 2, y + 2, on ? HOT_INK : STEEL_INK, on ? 0.35 : 0, true);
  }
  if (t < 0.3) return;
  drawSpill(r);
  pointers(r, x0, barTop(ui.menuSel), BAR_W, BAR_H, ui.clock);
  if (ui.pad) badge(r, 'A', x0 + BAR_W - 3, barTop(ui.menuSel) + BAR_H / 2);
  drawLegal(r, ui.legal);
  // unten, ganz leise, abwechselnd ein Kniff des Spiels
  const tips = arena.tips(ui);
  const at = ui.clock / TIP_TIME;
  const k = Math.min(1, (at % 1) * 12, (1 - (at % 1)) * 12) * Math.min(1, (t - 0.3) * 3);
  const col: RGB = [ASH[0] * k, ASH[1] * k, ASH[2] * k];
  wrap(tips[Math.floor(at) % tips.length][0], TIP_CHARS, true).forEach((l, i) => inked(hud, l, cx, TIP_Y + i * 10, 1, col, 0.5));
}

// ---------------------------------------------------------------- Arenen

/** Name der Arena: Oberkante der Lettern; so weit neben der Mitte stehen die Pfeile */
const NAME_Y = 23,
  ARROW_X = 134;
/** Darunter eine Zeile dazu */
const INFO_Y = 51;
/** Die Grabsteine: hier stehen sie, so weit auseinander */
const GRAVE_Y = 107,
  GRAVE_STEP = 27;
/** Die Tafel der Schwierigkeitsgrade: Oberkante, Höhe des Kopfes, einer Zeile, des Fußes */
const TABLE_W = 248,
  TABLE_Y = 111,
  TABLE_HEAD = 12,
  RANK_H = 13,
  TABLE_FOOT = 13;
const TABLE_H = TABLE_HEAD + DIFFICULTIES.length * RANK_H + TABLE_FOOT;
/** Unten: zurück und los */
const GO_Y = TABLE_Y + TABLE_H + 5,
  GO_H = 27,
  BACK_W = 66,
  GO_GAP = 5;

/** Was auf der Arenen-Seite getroffen ist: ein Pfeil (-1/1), eine Arena bzw. eine Stufe (ihre Nummer, sonst -1), los, zurück */
export interface ArenaSpot {
  pick: number;
  arena: number;
  diff: number;
  go: boolean;
  back: boolean;
}
export function arenaHit(W: number, H: number, fx: number, fy: number, arenas: number): ArenaSpot {
  const d = fx * W - W / 2,
    y = fy * H;
  const out: ArenaSpot = { pick: 0, arena: -1, diff: -1, go: false, back: false };
  if (y < INFO_Y) {
    if (y > 8 && Math.abs(d) > ARROW_X - 22 && Math.abs(d) < ARROW_X + 24) out.pick = d < 0 ? -1 : 1;
  } else if (y > GRAVE_Y - GRAVE.h - 6 && y < TABLE_Y - 1) {
    const i = Math.round(d / GRAVE_STEP + (arenas - 1) / 2);
    if (i >= 0 && i < arenas) out.arena = i;
  } else if (Math.abs(d) < TABLE_W / 2 + 3) {
    const i = Math.floor((y - TABLE_Y - TABLE_HEAD) / RANK_H);
    if (i >= 0 && i < DIFFICULTIES.length) out.diff = i;
    else if (y >= GO_Y - 3 && y < GO_Y + GO_H + 3) {
      out.back = d < BACK_W + GO_GAP / 2 - TABLE_W / 2;
      out.go = !out.back;
    }
  }
  return out;
}

function drawArenas(r: Renderer, ui: Ui): void {
  const { hud } = r;
  const cx = r.W / 2;
  const x0 = Math.round(cx - TABLE_W / 2),
    x1 = x0 + TABLE_W;
  const { pageT: t, clock } = ui;
  const warn = !ui.selOpen && ui.denyT > 0 && Math.floor(clock * 14) & 1;

  // oben: wohin es geht
  tagline(r, [['CHOOSE YOUR GRAVE', ASH]], 7);
  drawWord(hud, ui.selName, cx, NAME_Y, ui.selOpen ? STEEL_INK : DULL_INK, ui.selT, 9, 1, 0);
  barb(r, cx - ARROW_X, NAME_Y + 10, true, ui.spot.pick < 0, clock);
  barb(r, cx + ARROW_X, NAME_Y + 10, false, ui.spot.pick > 0, clock);
  if (ui.selOpen) keyLine(r, [['ARENA', ui.sel + 1 + '/' + ui.arenas], ['WAVES', '' + ui.selWaves], ['', ui.selLord, GLOW]], cx, INFO_Y, ASH, BONE);
  else {
    const col: RGB = warn ? WHITE : GLOW;
    const w = hud.textWidth(ui.selNeed) + 13;
    hud.sprite2d('lock', cx - w / 2, INFO_Y - 1, 1, col, 0.4);
    hud.text(ui.selNeed, cx - w / 2 + 13, INFO_Y, 1, col, 0, 0.3);
  }

  // die Grabsteine steigen hinter der Tafel auf
  for (let i = 0; i < ui.arenas; i++) {
    const up = ease((t - 0.1 - i * 0.05) / 0.3);
    grave(r, i, ui.beaten[i] ? 2 : ui.open[i] ? 0 : 1, cx + (i - (ui.arenas - 1) / 2) * GRAVE_STEP, GRAVE_Y + Math.round((1 - up) * 34), i === ui.sel || i === ui.spot.arena, clock);
  }

  // die Tafel: je Stufe eine Zeile mit dem, was man dort schon geschafft hat; die markierte gilt
  const drop = Math.round((1 - ease(t / 0.24)) * (r.H - TABLE_Y));
  const y = TABLE_Y + drop;
  plate(r, x0, y, TABLE_W, TABLE_H);
  const SCORE = x0 + 174,
    TIME = x1 - 12;
  hud.text('BEST SCORE', SCORE, y + 3, 1, ASH, 1);
  hud.text('BEST TIME', TIME, y + 3, 1, ASH, 1);
  DIFFICULTIES.forEach((d, i) => {
    const ry = y + TABLE_HEAD + i * RANK_H;
    const on = d === ui.diff;
    if (on) {
      plate(r, x0 + 4, ry + 1, TABLE_W - 8, RANK_H - 2, ember(clock));
      if (!drop) ticks(r, x0, ry, TABLE_W, RANK_H, clock);
    }
    const ty = ry + 3;
    const hover = i === ui.spot.diff;
    const { score, time } = ui.ranks[i];
    tally(hud, x0 + 10, ty, i + 1, DIFFICULTIES.length, on ? d.col : hover ? BONE : ASH, on ? 0.4 : 0);
    hud.text(d.name, x0 + 50, ty, 1, on ? WHITE : hover ? BONE : ASH, 0, on ? 0.3 : 0);
    hud.text(score > 0 ? '' + score : '-', SCORE, ty, 1, score > 0 ? (on ? HOT : BONE) : ASH, 1, on && score > 0 ? 0.3 : 0);
    hud.text(time > 0 ? mmss(time) : '-', TIME, ty, 1, time > 0 ? GOLD : ASH, 1, on && time > 0 ? 0.3 : 0);
  });
  hud.text(ui.diff.desc, cx, y + TABLE_H - 10, 1, BONE, 0.5);

  // zurück, und der Knopf, der ohnehin gilt: er glüht immer
  const by = GO_Y + drop;
  plate(r, x0, by, BACK_W, GO_H, ui.spot.back ? ember(clock) : 0);
  hud.text('BACK', x0 + BACK_W / 2 - (ui.pad ? 7 : 0), by + 10, 1, ui.spot.back ? HOT : BONE, 0.5, ui.spot.back ? 0.3 : 0);
  const gx = x0 + BACK_W + GO_GAP,
    gw = TABLE_W - BACK_W - GO_GAP;
  row(r, gx, by, gw, GO_H, ui.selOpen, clock);
  word(hud, ui.selOpen ? 'FIGHT' : 'LOCKED', gx + gw / 2, by + 3, ui.selOpen ? HOT_INK : warn ? STEEL_INK : DULL_INK, ui.selOpen ? 0.35 : 0);
  if (!ui.pad) return;
  badge(r, 'B', x0 + BACK_W - 4, by + GO_H / 2);
  if (ui.selOpen) badge(r, 'A', gx + gw - 4, by + GO_H / 2);
}

export function drawTitle(r: Renderer, ui: Ui): void {
  if (ui.intro >= 0) {
    dim(r);
    drawIntro(r, ui.intro, ui.clock, ui.sliders.gore, LOGO_Y);
    return;
  }
  // die Welt tritt zurück; eine gesperrte Arena sieht man noch dunkler, wie durch ein Gitter
  dim(r);
  if (ui.page === 'start') drawStart(r, ui);
  else if (ui.page === 'duell') drawDuell(r, ui);
  else if (ui.page === 'turm') drawTurm(r, ui);
  else {
    if (!ui.selOpen) dim(r);
    drawArenas(r, ui);
  }
}
