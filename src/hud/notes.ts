// Zeichnet, was das Spiel dem Spieler sagt (game/notes.ts), jedes an seinem Platz: den Titel auf der Bühne, den Zuruf am
// Fadenkreuz, den Ticker unter dem Radar, die Karte links und die Extrapunkte neben dem Punktestand.
import { LETTER_H } from '../art/lettering';
import { clamp } from '../core/util';
import { CARD_OUT, BONUS_TIME, TICK_OUT, TITLE_OUT } from '../game/notes';
import type { RGB, SpriteBatch } from '../gfx/renderer';
import type { Frame } from './frame';
import { DIM, INK, inked, PANEL, WHITE, wrap, YELLOW } from './kit';
import { drawWord, type Ink, inkOf, landed, wordWidth } from './lettering';

/** Der große Titel in den Farben des Schriftzugs HELLSPAM */
const NEON: Ink = { face: [0.5625, 1, 1], edge: [0.85, 0.12, 0.75], gloss: WHITE, blood: false };
/** Oberkante der Bühne: unter der Kopfzeile, über dem Fadenkreuz */
const STAGE_Y = 47;
/** Der Ticker beginnt unter dem Radar – in schmalen Bildern (und im Visier) tiefer: dort reicht die Bühne bis zu ihm herüber */
const TICK_Y = 60,
  TICK_Y_NARROW = 98,
  NARROW = 400,
  TICK_H = 10,
  /** dieser Anteil der Zeit, die eine Zeile zum Gehen hat, gehört dem Nachrücken */
  TICK_CLOSE = 0.4;
/** ... am rechten Rand; mit Touch-Steuerung sitzen dort deren Knöpfe, dann links davon */
const TICK_EDGE = 8,
  TICK_EDGE_TOUCH = 66;
/** Die Karte: so breit ist ihr Text in Zeichen */
const CARD_CHARS = 22;
/** ... und hier beginnt sie frühestens: unter dem, was auf der Bühne steht – im breiten Bild eines Handys daneben, über dem Stick zum Laufen */
const CARD_Y = 96,
  CARD_Y_TOUCH = 62,
  WIDE = 480;

/** So viele Zeichen stehen schon da, wenn t Sekunden getippt wurde – und so viele noch, wenn es zu Ende geht */
const typed = (n: number, t: number, left = 1): number => Math.min(n, Math.floor(t * 70), Math.floor(left * 160));

/** Eine Zeile, die sich von der Mitte her aufbaut: jedes Zeichen steht gleich an seinem Platz, das neueste leuchtet */
function unfold(hud: SpriteBatch, text: string, cx: number, y: number, col: RGB, t: number, left: number): void {
  const n = text.length;
  const half = typed(Math.ceil(n / 2), t, left);
  if (half <= 0) return;
  const a = Math.max(0, Math.floor(n / 2) - half),
    b = Math.min(n, Math.ceil(n / 2) + half);
  const x0 = Math.round(cx - hud.textWidth(text) / 2);
  inked(hud, text.slice(a, b), x0 + a * 6, y, 1, col, 0, 0.45);
  if (a > 0) {
    hud.text(text[a], x0 + a * 6, y, 1, WHITE, 0, 0.9, false);
    hud.text(text[b - 1], x0 + (b - 1) * 6, y, 1, WHITE, 0, 0.9, false);
  }
}

/** Die Bühne: der Titel, darüber und darunter je eine Zeile */
export function drawStage({ r, g, W, cx }: Frame): void {
  const T = g.notes.title;
  if (!T) return;
  const { hud } = r;
  const left = T.end - T.t;
  const y = STAGE_Y + (T.over ? 9 : 0) + (g.boss ? 6 : 0);
  const w = wordWidth(T.text);
  const ink = T.look === 'neon' ? NEON : inkOf(T.col, T.look === 'blood');
  if (w !== null && w <= W - 12) drawWord(hud, T.text, cx, y, ink, T.t, left, TITLE_OUT, T.sub ? 6 : 17);
  else if (left > 0.4 || Math.floor(left * 18) & 1) {
    // (passt das Wort nicht ins Bild, steht es in der gewöhnlichen Schrift)
    const s = hud.textWidth(T.text, 2) <= W - 12 ? 2 : 1;
    hud.text(T.text, cx, y + (LETTER_H - 7 * s) / 2, s, ink.face, 0.5, 0.7);
  }
  // die Zeilen kommen, wenn das Wort steht
  const t = T.t - landed(T.text);
  if (T.over) unfold(hud, T.over, cx, y - 13, T.look === 'neon' ? YELLOW : ink.gloss, T.t, left - 0.1);
  if (T.sub) {
    const rows = wrap(T.sub, Math.min(46, Math.floor((W - 16) / 6)), true);
    rows.forEach((row, i) => unfold(hud, row, cx, y + LETTER_H + (ink.blood ? 12 : 9) + i * 10, T.subCol, t - 0.05 - i * 0.12, left - 0.1));
  }
}

/** Am Fadenkreuz: ein Zuruf, der kurz zittert – mit einem Schatten aus Rot und Cyan, als risse das Bild */
export function drawCry({ g, r, H, cx }: Frame): boolean {
  const { text, col, t, time } = g.notes.cry;
  if (t >= time) return false;
  const left = time - t;
  if (left < 0.3 && Math.floor(left * 22) & 1) return true;
  const { hud } = r;
  const fits = hud.textWidth(text, 2) < 250;
  const s = fits ? (t < 0.05 ? 3 : 2) : 1;
  const k = clamp(1 - t / 0.32, 0, 1);
  const beat = Math.floor(t * 30);
  const jx = Math.round(Math.sin(beat * 2.7) * 4 * k),
    jy = Math.round(Math.cos(beat * 3.9) * 2 * k);
  const y = H / 2 + 26 - (s - 2) * 4;
  if (k > 0) {
    const d = 1 + Math.round(2 * k);
    hud.text(text, cx + jx - d, y + jy, s, [0.9, 0.1, 0.2], 0.5, 0.4, false);
    hud.text(text, cx + jx + d, y + jy, s, [0.1, 0.7, 0.9], 0.5, 0.4, false);
  }
  inked(hud, text, cx + jx, y + jy, s, t < 0.1 ? WHITE : col, 0.5, 0.6);
  return true;
}

/** Der Ticker: Zeilen, die von rechts hereinfahren; ein farbiger Strich führt sie an */
export function drawTicker({ g, r, ui, W }: Frame): void {
  const { hud } = r;
  const edge = W - (ui.touch ? TICK_EDGE_TOUCH : TICK_EDGE);
  let y = W < NARROW ? TICK_Y_NARROW : TICK_Y;
  for (const k of g.notes.ticks) {
    const left = k.end - k.t;
    const text = k.n > 1 ? k.n + 'x ' + k.text : k.text;
    const w = hud.textWidth(text);
    // herein mit Schwung, hinaus ebenso – und erst wenn eine Zeile draußen ist, rücken die unteren weich nach
    const inn = clamp(k.t / 0.16, 0, 1),
      gone = clamp(left / TICK_OUT, 0, 1),
      out = clamp((gone - TICK_CLOSE) / (1 - TICK_CLOSE), 0, 1);
    const off = Math.round(((1 - inn) ** 3 + (1 - out) ** 2) * (W - edge + w + 12));
    const x = edge - w + off;
    const fresh = clamp(1 - (k.t - k.hit) / 0.3, 0, 1);
    const c: RGB = fresh > 0.4 ? WHITE : k.col;
    hud.fill(x - 6, y - 1, 2, 9, INK);
    hud.fill(x - 7, y - 2, 2, 9, k.col, 0.5 + 0.4 * fresh);
    inked(hud, text, x, y, 1, c, 0, 0.35 + 0.5 * fresh);
    y += Math.round(TICK_H * Math.min(1, gone / TICK_CLOSE));
  }
}

/** Die Karte links: Titel in seiner Farbe, darunter die Erklärung. top: so weit reicht, was darüber steht */
export function drawCard({ g, r, ui, W, H }: Frame, top: number): void {
  const C = g.notes.card;
  if (!C) return;
  const { hud } = r;
  const head = wrap(C.title, CARD_CHARS),
    body = wrap(C.tip, CARD_CHARS);
  let most = 0;
  for (const row of [...head, ...body]) most = Math.max(most, row.length);
  const w = most * 6 + 13,
    h = (head.length + body.length) * 9 + 9;
  const inn = clamp(C.t / 0.18, 0, 1),
    out = clamp((C.time - C.t) / CARD_OUT, 0, 1);
  const x = 8 - Math.round(((1 - inn) ** 3 + (1 - out) ** 2) * (w + 40));
  const y = Math.min(Math.max(top, ui.touch && W >= WIDE ? CARD_Y_TOUCH : CARD_Y), H - 62 - h);
  // dunkle Tafel mit abgeschlagenen Ecken, links ein Streifen in der Farbe des Themas
  hud.fill(x + 1, y, w - 2, h, INK);
  hud.fill(x, y + 1, w, h - 2, INK);
  hud.fill(x + 1, y + 1, w - 2, h - 2, PANEL);
  const flash = clamp(1 - (C.t - 0.1) / 0.3, 0, 1);
  hud.fill(x + 1, y + 1, 2, h - 2, flash > 0.3 ? WHITE : C.col, 0.6 + 0.4 * flash);
  // (die Zeit, die sie noch steht, läuft als feine Linie unten ab)
  hud.fill(x + 3, y + h - 2, Math.round((w - 4) * clamp(1 - C.t / C.time, 0, 1)), 1, [C.col[0] * 0.5, C.col[1] * 0.5, C.col[2] * 0.5], 0.2);
  let n = typed(999, C.t - 0.12),
    ty = y + 4;
  const line = (row: string, col: RGB, glow: number): void => {
    if (n > 0) hud.text(row.slice(0, n), x + 8, ty, 1, col, 0, glow, false);
    n -= row.length;
    ty += 9;
  };
  for (const row of head) line(row, C.col, 0.6);
  ty += 1;
  for (const row of body) line(row, WHITE, 0.1);
}

/** Neben dem Punktestand: die Extrapunkte springen auf und ziehen in ihn hinein */
export function drawBonus({ g, r }: Frame, x: number, y: number): void {
  const { points, t } = g.notes.bonus;
  if (t <= 0) return;
  const age = BONUS_TIME - t;
  const pull = clamp(1 - t / 0.25, 0, 1);
  const col: RGB = age < 0.08 ? WHITE : pull > 0 ? DIM : YELLOW;
  r.hud.text('+' + points, Math.round(x + 6 - pull * 14 + 10 * clamp(1 - age / 0.1, 0, 1)), y + 4, 1, col, 0, 0.7);
}
