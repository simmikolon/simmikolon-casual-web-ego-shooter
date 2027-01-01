// Deathmatch im Bild: die Seite mit der Aufstellung, was während des Kampfs am Rand steht (Stand, Uhr, Radar, wer wen), die Tafel, solange man liegt,
// und das Ergebnis. Was Tasten und Klicks bewirken, steht in app/menus/duell.ts.
import type { Renderer, RGB } from '../gfx/renderer';
import { lootColor } from '../game/draw/loot';
import { S_DYING } from '../game/common';
import type { Game } from '../game/game';
import { BOTS_MOST, GEGNER, LIEGT, STUFEN, ZIELE, type Aufstellung } from '../game/match/data';
import type { Kaempfer } from '../game/match/kaempfer';
import type { Match } from '../game/match/match';
import type { Ui } from '../hud';
import { ASH, barb, BONE, ease, ember, GLOW, HOT, HOT_INK, plate, pointers, row, STEEL_INK, tally, ticks, word } from './eisen';
import type { Frame } from './frame';
import { badge } from './knoepfe';
import { COL_W, dim, INK, inked, LAV, mmss, radarSpot, tagline, WHITE } from './kit';
import { drawWord, inkOf } from './lettering';

const GOLD: RGB = [1, 0.86, 0.36];

// ---------------------------------------------------------------- Die Aufstellung

/** Die Zeilen, und was jede ändert; darunter Zurück und Los */
export const DUELL_WAS = ['arena', 'bots', 'stufe', 'ende', 'ziel'] as const;
export const DUELL_ROWS = DUELL_WAS.length;
export const DUELL_GO = DUELL_ROWS,
  DUELL_BACK = DUELL_ROWS + 1;
const NAMES = ['ARENA', 'GEGNER', 'KÖNNEN', 'ENDE', 'BIS'] as const;
const W0 = 264,
  ROW_Y = 64,
  ROW_H = 20,
  ROW_GAP = 4,
  /** links vom Wert steht ein Pfeil, rechts auch: so weit von der Mitte des Felds */
  WERT_X = 172,
  ARROW = 74;
const FOOT_Y = ROW_Y + DUELL_ROWS * (ROW_H + ROW_GAP) + 16,
  FOOT_H = 27,
  BACK_W = 66;

export interface DuellUi {
  arena: string;
  wahl: Aufstellung;
  sel: number;
  nachSel: number;
}

/** Welche Zeile liegt dort (−1: keine), und auf welchem Pfeil? */
export function duellHit(W: number, H: number, fx: number, fy: number): { row: number; dir: number } {
  const x = fx * W - Math.round(W / 2 - W0 / 2),
    y = fy * H;
  if (x < -6 || x > W0 + 6) return { row: -1, dir: 0 };
  if (y >= FOOT_Y - 3 && y < FOOT_Y + FOOT_H + 3) return { row: x < BACK_W + 2 ? DUELL_BACK : DUELL_GO, dir: 0 };
  const i = Math.floor((y - ROW_Y + ROW_GAP / 2) / (ROW_H + ROW_GAP));
  return i >= 0 && i < DUELL_ROWS ? { row: i, dir: x > WERT_X - ARROW - 14 && x < WERT_X ? -1 : 1 } : { row: -1, dir: 0 };
}

export function drawDuell(r: Renderer, ui: Ui): void {
  const { hud } = r;
  const { arena, wahl, sel } = ui.duell;
  const cx = r.W / 2,
    x0 = Math.round(cx - W0 / 2);
  const { clock, pageT: t } = ui;
  tagline(r, [['JEDER GEGEN JEDEN', BONE]], 9);
  drawWord(hud, 'DEATHMATCH', cx, 25, STEEL_INK, t, 9, 1, 8);
  const k = STUFEN[wahl.stufe];
  for (let i = 0; i < DUELL_ROWS; i++) {
    const y = ROW_Y + i * (ROW_H + ROW_GAP),
      on = i === sel;
    const x = x0 + Math.round((i & 1 ? 1 : -1) * (1 - ease((t - 0.06 * i) / 0.24)) * (cx + W0 / 2));
    row(r, x, y, W0, ROW_H, on, clock);
    if (on && t > 0.5) ticks(r, x, y, W0, ROW_H, clock);
    const ty = y + 7,
      vx = x + WERT_X;
    hud.text(NAMES[i], x + 14, ty, 1, on ? WHITE : ASH, 0, on ? 0.3 : 0);
    const c = on ? WHITE : BONE;
    if (i === 1) {
      // für jeden ein Glas in seiner Farbe: So sehen sie einen nachher an
      for (let b = 0; b < BOTS_MOST; b++) {
        const gx = vx - 46 + b * 12,
          { col } = GEGNER[b];
        hud.fill(gx - 1, ty - 1, 9, 8, INK);
        hud.fill(gx, ty, 7, 6, [0.16, 0.15, 0.19]);
        hud.fill(gx + 1, ty + 1, 5, 3, b < wahl.bots ? col : [0.07, 0.065, 0.09], b < wahl.bots ? 0.6 : 0);
        if (b < wahl.bots) hud.fill(gx + 1, ty + 1, 2, 1, WHITE, 0.3);
      }
      hud.text(String(wahl.bots), vx + 50, ty, 1, c, 0.5, on ? 0.3 : 0);
    } else if (i === 2) {
      const w = hud.textWidth(k.name) + 38;
      tally(hud, vx - w / 2, ty, wahl.stufe + 1, STUFEN.length, k.col, 0.4);
      hud.text(k.name, vx - w / 2 + 38, ty, 1, k.col, 0, 0.3);
    } else {
      const z = ZIELE[wahl.ende][wahl.ziel];
      const was = i === 0 ? arena : i === 3 ? (wahl.ende === 'kills' ? 'NACH KILLS' : 'NACH ZEIT') : wahl.ende === 'kills' ? z + ' KILLS' : z + ' MINUTEN';
      hud.text(was, vx, ty, 1, c, 0.5, on ? 0.3 : 0);
    }
    if (on) {
      barb(r, vx - ARROW, y + 10, true, true, clock);
      barb(r, vx + ARROW, y + 10, false, true, clock);
    }
  }
  if (t > 0.4) inked(hud, sel === 2 ? k.desc : 'KLASSISCHE WAFFEN - WER FÄLLT, STEHT WIEDER AUF', cx, FOOT_Y - 13, 1, sel === 2 ? k.col : ASH, 0.5);
  const back = sel === DUELL_BACK,
    go = sel === DUELL_GO;
  plate(r, x0, FOOT_Y, BACK_W, FOOT_H, back ? ember(clock) : 0);
  hud.text('ZURÜCK', x0 + BACK_W / 2 - (ui.pad ? 7 : 0), FOOT_Y + 10, 1, back ? HOT : BONE, 0.5, back ? 0.3 : 0);
  const gx = x0 + BACK_W + 5,
    gw = W0 - BACK_W - 5;
  row(r, gx, FOOT_Y, gw, FOOT_H, go, clock);
  word(hud, 'KAMPF', gx + gw / 2, FOOT_Y + 3, go ? HOT_INK : STEEL_INK, go ? 0.35 : 0);
  if (ui.pad) {
    badge(r, 'B', x0 + BACK_W - 4, FOOT_Y + FOOT_H / 2);
    if (go) badge(r, 'A', gx + gw - 4, FOOT_Y + FOOT_H / 2);
  }
}

// ---------------------------------------------------------------- Die Tafel

const ZEILE = 11;
/** Name, Kills, Tode – der Spieler steht im Feuer */
function tafel(r: Renderer, m: Match, x: number, y: number, w: number, clock: number): number {
  const { hud } = r;
  const T = m.tafel;
  const h = 15 + T.length * ZEILE + 5;
  plate(r, x, y, w, h);
  const KI = x + w - 50,
    TO = x + w - 12;
  hud.text('KILLS', KI, y + 4, 1, ASH, 1);
  hud.text('TODE', TO, y + 4, 1, ASH, 1);
  T.forEach((o, i) => {
    const ry = y + 15 + i * ZEILE,
      ich = o === m.ich;
    if (ich) plate(r, x + 4, ry - 1, w - 8, ZEILE - 2, ember(clock));
    hud.text(i + 1 + '.', x + 10, ry, 1, ich ? WHITE : ASH);
    hud.fill(x + 26, ry + 1, 5, 4, o.col, 0.6);
    hud.text(o.name, x + 36, ry, 1, ich ? WHITE : o.col, 0, ich ? 0.3 : 0.15);
    hud.text(String(o.kills), KI, ry, 1, ich ? HOT : BONE, 1, ich ? 0.3 : 0);
    hud.text(String(o.tode), TO, ry, 1, ich ? BONE : ASH, 1);
  });
  return h;
}

/** Wer wen: zwei Namen, jeder in seiner Farbe */
function meldungen(r: Renderer, m: Match, x: number, y: number, eng: boolean): void {
  const { hud } = r;
  // (steht etwas groß auf der Bühne, bleibt daneben nur Platz für zwei)
  for (const { wer, wen, t } of [...m.meldungen].reverse().slice(0, eng ? 2 : 5)) {
    const k = Math.min(1, (5 - t) * 2);
    const c = (o: Kaempfer): RGB => [o.col[0] * k, o.col[1] * k, o.col[2] * k];
    const grau: RGB = [0.6 * k, 0.58 * k, 0.66 * k];
    let tx = x + Math.round(Math.max(0, 1 - t / 0.12) * -60);
    if (wer === wen) {
      inked(hud, wen.name, tx, y, 1, c(wen));
      inked(hud, 'IST HIN', tx + hud.textWidth(wen.name) + 6, y, 1, grau);
    } else {
      inked(hud, wer.name, tx, y, 1, c(wer), 0, wer === m.ich ? 0.4 : 0.1);
      tx += hud.textWidth(wer.name) + 5;
      inked(hud, '>', tx, y, 1, grau);
      inked(hud, wen.name, tx + 11, y, 1, c(wen));
    }
    y += 10;
  }
}

// ---------------------------------------------------------------- Während des Kampfs

/** Stand, Uhr, Radar und Meldungen */
export function drawKampf({ r, g, ui, W, cx }: Frame): void {
  const { hud } = r;
  const m = g.match!;
  const { ich } = m;
  const T = m.tafel;
  // ---- oben links: die eigenen Kills und der Rang
  hud.text(String(ich.kills), 8, 7, 2, WHITE, 0, 0.2);
  const kx = 14 + hud.textWidth(String(ich.kills)) * 2;
  inked(hud, ich.kills === 1 ? 'KILL' : 'KILLS', kx, 7, 1, LAV);
  inked(hud, 'PLATZ ' + m.rang + '/' + T.length, kx, 16, 1, m.rang === 1 ? GOLD : LAV, 0, m.rang === 1 ? 0.3 : 0);
  meldungen(r, m, 8, 32, g.notes.title !== null);

  // ---- oben Mitte: wie lange noch, und der, auf den es ankommt
  const { rest } = m;
  const eilt = rest !== null && rest < 30;
  if (rest !== null) hud.text(mmss(Math.ceil(rest)), cx, 6, 2, eilt && Math.floor(ui.clock * 4) & 1 ? HOT : WHITE, 0.5, eilt ? 0.5 : 0.1);
  else hud.text('BIS ' + m.bis, cx, 6, 2, WHITE, 0.5, 0.1);
  const o = T[0] === ich ? T[1] : T[0];
  if (o) {
    const txt = o.name + ' ' + o.kills,
      w = hud.textWidth(txt) + 9;
    hud.fill(Math.round(cx - w / 2), 24, 5, 4, o.col, 0.6);
    inked(hud, txt, Math.round(cx - w / 2) + 9, 23, 1, o.col);
  }

  radar(r, g, m, W - 30, 30, ui.clock);
}

const spot = { x: 0, y: 0 };
/** Es zeigt nicht alle: nur, wen man sieht oder schießen hört. Wer sich versteckt, bleibt versteckt – für einen selbst gilt dasselbe */
function radar(r: Renderer, g: Game, m: Match, x: number, y: number, clock: number): void {
  const { hud } = r;
  hud.sprite2d('radar', x - 22.5, y - 22.5, 1, [0.42, 0.42, 0.62]);
  const dot = (ox: number, oz: number, big: number, c: RGB, k: number, fern = true): void => {
    if (!fern && Math.hypot(ox - g.x, oz - g.z) > 14) return;
    radarSpot(g, ox, oz, spot);
    hud.fill(Math.round(x + spot.x - big / 2), Math.round(y + spot.y - big / 2), big, big, c, k);
  };
  for (const p of g.pickups) {
    if (p.kind === 'waffe' || p.kind === 'over') dot(p.x, p.z, 1, p.kind === 'over' ? GOLD : lootColor(p), 0.6, false);
    else if (p.kind === 'heart' && (g.hp >= g.maxHp * 0.6 || Math.floor(clock * 4) & 1)) dot(p.x, p.z, 2, [1, 0.5, 0.68], 0.8, g.hp < g.maxHp * 0.5);
  }
  for (const b of m.bots) if (b.leib && b.leib.state !== S_DYING && m.entdeckt(b)) dot(b.x, b.z, 3, b.col, 1);
  hud.fill(x - 1, y - 1, 2, 2, WHITE, 0.6);
  hud.fill(x - 0.5, y - 4, 1, 3, WHITE, 0.3);
}

/** Der Spieler liegt: wer es war, womit, wie es steht – und wann es weitergeht */
export function drawLiegt(r: Renderer, g: Game, ui: Ui): void {
  const { hud } = r;
  const m = g.match!;
  const cx = r.W / 2;
  if (g.deadT < 0.35) return;
  dim(r);
  const w = 200,
    h = 20 + m.alle.length * ZEILE;
  const y = Math.round(r.H / 2 - h / 2) + 14;
  const last = [...m.meldungen].reverse().find((o) => o.wen === m.ich);
  if (last && last.wer !== m.ich) {
    inked(hud, 'ERLEDIGT VON', cx, y - 45, 1, BONE, 0.5);
    drawWord(hud, last.wer.name, cx, y - 33, inkOf(last.wer.col), g.deadT, 9, 1, 6);
    inked(hud, last.womit, cx, y - 9, 1, BONE, 0.5);
  } else drawWord(hud, 'SELBST SCHULD', cx, y - 33, inkOf([0.7, 0.7, 0.8]), g.deadT, 9, 1, 6);
  const th = tafel(r, m, Math.round(cx - w / 2), y, w, ui.clock);
  // so lange noch
  const k = Math.max(0, 1 - m.liegt / LIEGT);
  hud.fill(Math.round(cx - w / 2), y + th + 6, w, 4, INK);
  hud.fill(Math.round(cx - w / 2) + 1, y + th + 7, Math.round((w - 2) * k), 2, GLOW, 0.6);
}

// ---------------------------------------------------------------- Danach

export const NACH_AGAIN = 0,
  NACH_CHANGE = 1,
  NACH_ROWS = 3;
const NACH_NAMES = ['NOCHMAL', 'AUFSTELLUNG', 'HAUPTMENÜ'] as const;
const NACH_H = [27, 17, 17] as const;
const nachTop = (H: number, i: number): number => H - 8 - NACH_H.slice(i).reduce((a, b) => a + b + 4, -4);

/** Welche Zeile unter der Tafel liegt dort? −1: keine */
export function nachHit(W: number, H: number, fx: number, fy: number): number {
  if (Math.abs(fx * W - W / 2) > COL_W / 2 + 4) return -1;
  for (let i = 0; i < NACH_ROWS; i++) if (fy * H >= nachTop(H, i) - 2 && fy * H < nachTop(H, i) + NACH_H[i] + 2) return i;
  return -1;
}

export function drawNach(r: Renderer, g: Game, ui: Ui): void {
  const { hud } = r;
  const m = g.match!;
  const cx = r.W / 2,
    x0 = Math.round(cx - COL_W / 2);
  const t = ui.overT;
  dim(r);
  const sieger = m.tafel[0],
    ich = sieger === m.ich;
  const h = 20 + m.alle.length * ZEILE;
  const platz = nachTop(r.H, 0) - 6;
  const y = Math.max(40, Math.round(40 + (platz - 40 - h) / 2));
  drawWord(hud, ich ? 'SIEG!' : m.rang === m.alle.length && m.alle.length > 2 ? 'LETZTER' : 'VERLOREN', cx, y - 32, ich ? inkOf(GOLD) : STEEL_INK, t, 9, 1, 8);
  inked(hud, (ich ? 'KEINER WAR BESSER' : sieger.name + ' GEWINNT') + ' - ' + mmss(m.zeit), cx, y - 10, 1, sieger.col, 0.5, 0.2);
  tafel(r, m, x0, y, COL_W, ui.clock);
  if (t < 1) return;
  for (let i = 0; i < NACH_ROWS; i++) {
    const ry = nachTop(r.H, i),
      on = i === ui.duell.nachSel;
    row(r, x0, ry, COL_W, NACH_H[i], on, ui.clock);
    if (i === NACH_AGAIN) {
      if (on) pointers(r, x0, ry, COL_W, NACH_H[i], ui.clock);
      word(hud, NACH_NAMES[i], cx, ry + 3, on ? HOT_INK : STEEL_INK, on ? 0.35 : 0);
    } else {
      if (on) ticks(r, x0, ry, COL_W, NACH_H[i], ui.clock);
      hud.text(NACH_NAMES[i], cx, ry + 5, 1, on ? WHITE : BONE, 0.5, on ? 0.3 : 0);
    }
    if (ui.pad && on) badge(r, 'A', x0 + COL_W - 4, ry + NACH_H[i] / 2);
  }
}
