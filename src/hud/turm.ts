// Der Turm im Bild: die Seite im Titel (Schwierigkeit, Etage) und die Tafel danach. Was Tasten und Klicks bewirken, steht in app/menus/turm.ts.
import { DIFFICULTIES } from '../game/difficulty';
import type { Game } from '../game/game';
import type { Renderer, RGB } from '../gfx/renderer';
import { GELD } from '../game/turm/kasse';
import type { Ui } from '../hud';
import type { Frame } from './frame';
import { ASH, barb, BONE, ease, ember, HOT, HOT_INK, IRON, plate, pointers, row, STEEL_INK, tally, ticks, word } from './eisen';
import { COL_W, dim, inked, keyLine, mmss, tagline, WHITE } from './kit';
import { badge } from './knoepfe';
import { drawWord, inkOf } from './lettering';

const NEON: RGB = [0.45, 0.86, 1],
  ROT: RGB = [1, 0.36, 0.42];

export interface TurmUi {
  /** gewählte Etage (Name) und die wievielte von wie vielen */
  etage: string;
  nr: number;
  von: number;
  /** ein angefangener Aufstieg ist gewählt: das hat man bei sich (sonst null) */
  stand: { hp: number; waffen: number; score: number; geld: number } | null;
  sel: number;
  nachSel: number;
}

// ---------------------------------------------------------------- Vorher

export const TURM_STUFE = 0,
  TURM_ETAGE = 1,
  TURM_ROWS = 2,
  TURM_GO = 2,
  TURM_BACK = 3;
const NAMES = ['DIFFICULTY', 'START AT'] as const;
const W0 = 292,
  ROW_Y = 92,
  ROW_H = 22,
  ROW_GAP = 6,
  WERT_X = 188,
  ARROW = 92;
const FOOT_Y = ROW_Y + TURM_ROWS * (ROW_H + ROW_GAP) + 26,
  FOOT_H = 27,
  BACK_W = 66;

/** Welche Zeile liegt dort (−1: keine), und auf welchem Pfeil? */
export function turmHit(W: number, H: number, fx: number, fy: number): { row: number; dir: number } {
  const x = fx * W - Math.round(W / 2 - W0 / 2),
    y = fy * H;
  if (x < -6 || x > W0 + 6) return { row: -1, dir: 0 };
  if (y >= FOOT_Y - 3 && y < FOOT_Y + FOOT_H + 3) return { row: x < BACK_W + 2 ? TURM_BACK : TURM_GO, dir: 0 };
  const i = Math.floor((y - ROW_Y + ROW_GAP / 2) / (ROW_H + ROW_GAP));
  return i >= 0 && i < TURM_ROWS ? { row: i, dir: x < WERT_X ? -1 : 1 } : { row: -1, dir: 0 };
}

export function drawTurm(r: Renderer, ui: Ui): void {
  const { hud } = r;
  const { etage, nr, von, stand, sel } = ui.turm;
  const { clock, pageT: t, diff } = ui;
  const cx = r.W / 2,
    x0 = Math.round(cx - W0 / 2);
  tagline(r, [['CHRISTMAS EVE', NEON], ['ONE WAY: UP', BONE]], 15);
  drawWord(hud, 'CORVIN TOWER', cx, 33, STEEL_INK, t, 9, 1, 8);
  for (let i = 0; i < TURM_ROWS; i++) {
    const y = ROW_Y + i * (ROW_H + ROW_GAP),
      on = i === sel;
    const x = x0 + Math.round((i & 1 ? 1 : -1) * (1 - ease((t - 0.06 * i) / 0.24)) * (cx + W0 / 2));
    row(r, x, y, W0, ROW_H, on, clock);
    if (on && t > 0.4) ticks(r, x, y, W0, ROW_H, clock);
    const ty = y + 8,
      vx = x + WERT_X;
    hud.text(i === TURM_ETAGE && stand ? 'YOUR CLIMB' : NAMES[i], x + 14, ty, 1, on ? WHITE : ASH, 0, on ? 0.3 : 0);
    if (i === TURM_STUFE) {
      const w = hud.textWidth(diff.name) + 50;
      tally(hud, vx - w / 2, ty, DIFFICULTIES.indexOf(diff) + 1, DIFFICULTIES.length, diff.col, 0.4);
      hud.text(diff.name, vx - w / 2 + 50, ty, 1, diff.col, 0, 0.3);
    } else hud.text(etage, vx, ty, 1, stand ? NEON : on ? WHITE : BONE, 0.5, on ? 0.3 : 0);
    if (on) {
      barb(r, vx - ARROW, y + 11, true, true, clock);
      barb(r, vx + ARROW, y + 11, false, true, clock);
    }
  }
  if (t > 0.35) {
    // der Turm im Aufriss: je Etage ein Fenster, die gewählte brennt
    const y = FOOT_Y - 20;
    for (let i = 0; i < von; i++) {
      const X = Math.round(cx - (von * 14) / 2 + i * 14);
      hud.fill(X, y, 11, 6, [0.03, 0.03, 0.05]);
      hud.fill(X + 1, y + 1, 9, 4, i === nr ? NEON : i < nr ? [0.16, 0.2, 0.26] : [0.3, 0.27, 0.2], i === nr ? 0.7 : 0);
    }
    inked(hud, sel === TURM_STUFE ? diff.desc : stand ? `${stand.hp} HEALTH - $${stand.geld} - ${stand.waffen} WEAPONS - ${stand.score} POINTS` : nr ? 'YOU ARRIVE ARMED FOR THIS FLOOR' : 'PISTOL, MACHETE - THE REST LIES UPSTAIRS', cx, y + 10, 1, ASH, 0.5);
  }
  const back = sel === TURM_BACK,
    go = sel === TURM_GO;
  plate(r, x0, FOOT_Y, BACK_W, FOOT_H, back ? ember(clock) : 0);
  hud.text('BACK', x0 + BACK_W / 2 - (ui.pad ? 7 : 0), FOOT_Y + 10, 1, back ? HOT : BONE, 0.5, back ? 0.3 : 0);
  const gx = x0 + BACK_W + 5,
    gw = W0 - BACK_W - 5;
  row(r, gx, FOOT_Y, gw, FOOT_H, go, clock);
  word(hud, stand ? 'CONTINUE' : 'GO IN', gx + gw / 2, FOOT_Y + 3, go ? HOT_INK : STEEL_INK, go ? 0.35 : 0);
  if (!ui.pad) return;
  badge(r, 'B', x0 + BACK_W - 4, FOOT_Y + FOOT_H / 2);
  if (go) badge(r, 'A', gx + gw - 4, FOOT_Y + FOOT_H / 2);
}

// ---------------------------------------------------------------- Unterwegs

/** Oben links neben der Zeit: was er hat – und daneben, was eben dazukam */
export function drawGeld({ r, g }: Frame, x: number, y: number): void {
  const { zeigt, neu } = g.turm!.kasse;
  const da = '$' + zeigt,
    k = Math.min(1, neu.t * 2);
  r.hud.text(da, x, y, 1, GELD, 0, 0.15 + 0.5 * k);
  if (k > 0) r.hud.text('+' + neu.n, x + r.hud.textWidth(da) + 6, y, 1, [GELD[0] * k, GELD[1] * k, GELD[2] * k], 0, 0.5 * k);
}

// ---------------------------------------------------------------- Danach

export const ENDE_AGAIN = 0,
  ENDE_CHANGE = 1,
  ENDE_ROWS = 3;
const ENDE_H = [27, 17, 17] as const;
const endeTop = (H: number, i: number): number => H - 12 - ENDE_H.slice(i).reduce((a, b) => a + b + 4, -4);

/** Welche Zeile unter der Tafel liegt dort? −1: keine */
export function endeHit(W: number, H: number, fx: number, fy: number): number {
  if (Math.abs(fx * W - W / 2) > COL_W / 2 + 4) return -1;
  for (let i = 0; i < ENDE_ROWS; i++) if (fy * H >= endeTop(H, i) - 2 && fy * H < endeTop(H, i) + ENDE_H[i] + 2) return i;
  return -1;
}

export function drawTurmEnde(r: Renderer, g: Game, ui: Ui): void {
  const { hud } = r;
  const { label } = g.turm!.def;
  const cx = r.W / 2,
    x0 = Math.round(cx - COL_W / 2);
  const t = ui.overT;
  const { won } = ui;
  if (t < 0.5) return;
  dim(r);
  const h = 74,
    y = Math.max(48, Math.round(40 + (endeTop(r.H, 0) - 40 - h) / 2));
  drawWord(hud, won ? 'YOU MADE IT OUT' : 'FIRED!', cx, y - 34, inkOf(won ? NEON : ROT, !won), t - 0.5, 9, 1, 8);
  if (t > 0.8) {
    inked(hud, won ? 'THE TOWER IS SILENT' : 'YOUR CAREER ENDED ON: ' + label, cx, y - 9, 1, won ? NEON : BONE, 0.5, 0.2);
    plate(r, x0, y + 4, COL_W, h - 4);
    hud.text(String(g.score), cx, y + 12, 3, WHITE, 0.5, 0.3);
    hud.fill(x0 + 16, y + 38, COL_W - 32, 1, IRON);
    keyLine(r, [['TIME', mmss(g.rules.clock)], ['KILLS', '' + g.kills], ['LORDS', '' + g.lord.kills]], cx, y + 45, ASH, BONE);
    keyLine(r, [['SHOTS', '' + (g.rules.arsenal?.log.shots ?? 0)], ['BOONS', '' + g.perkList.length], ['', g.diff.name, g.diff.col]], cx, y + 56, ASH, BONE);
  }
  if (t < 1.1) return;
  const names = [won ? 'ONCE MORE' : 'TRY AGAIN', 'CHOOSE A FLOOR', 'MAIN MENU'];
  for (let i = 0; i < ENDE_ROWS; i++) {
    const ry = endeTop(r.H, i),
      on = i === ui.turm.nachSel;
    row(r, x0, ry, COL_W, ENDE_H[i], on, ui.clock);
    if (i === ENDE_AGAIN) {
      if (on) pointers(r, x0, ry, COL_W, ENDE_H[i], ui.clock);
      word(hud, names[i], cx, ry + 3, on ? HOT_INK : STEEL_INK, on ? 0.35 : 0);
    } else {
      if (on) ticks(r, x0, ry, COL_W, ENDE_H[i], ui.clock);
      hud.text(names[i], cx, ry + 5, 1, on ? WHITE : BONE, 0.5, on ? 0.3 : 0);
    }
    if (ui.pad && on) badge(r, 'A', x0 + COL_W - 4, ry + ENDE_H[i] / 2);
  }
}
