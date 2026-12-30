// Die Lettern der Bühne: eine wuchtige Schrift für die paar Worte, die groß im Bild stehen (WELLE 3, BLUTMOND, MASSAKER).
//
// Gezeichnet aus Balken, Stämmen und Schrägen, wie mit dem Meißel: abgeschlagene Ecken, und was unten frei endet, läuft in
// eine Klinge aus. Jede Letter besteht aus drei Lagen, die das Spiel übereinanderlegt und einzeln färbt
// (hud/lettering.ts): `K_` die dunkle Kante mit der Tiefe darunter, `L_` das Gesicht (in Grau, oben hell, unten dunkel),
// `G_` der Glanz auf den Kanten, die zum Licht zeigen. Die Pixel sind so groß wie die der übrigen Anzeige.
//
// Dieselben Lettern gibt es noch einmal klein (`LK_`, `KK_`, `GK_`), eigens gezeichnet: für Zeilen im Menü, von denen mehrere
// untereinander stehen.
import { Pix, type Col } from '../gfx/pix';

/** Höhe der Großbuchstaben */
export const LETTER_H = 20;
/** Darüber ist Platz für die Punkte der Umlaute, darunter für Klinge und Tiefe; ringsum für die Kante */
export const LETTER_TOP = 7;
const FOOT = 6,
  RIM = 1;
/** Stämme, Balken, gewöhnliche Breite */
const S = 5,
  B = 4,
  W = 14;

/** Die kleinen: Höhe der Großbuchstaben, Platz darüber, Stamm, gewöhnliche Breite */
export const SMALL_H = 12;
export const SMALL_TOP = 4;
const SS = 3,
  SW = 9;

/** Maße eines Satzes: Höhe, Platz darüber und darunter, Stamm, Länge der Klingen */
interface Cast {
  h: number;
  top: number;
  foot: number;
  stem: number;
  blade: number;
}
const BIG: Cast = { h: LETTER_H, top: LETTER_TOP, foot: FOOT, stem: S, blade: 3 };
const SMALL: Cast = { h: SMALL_H, top: SMALL_TOP, foot: 4, stem: SS, blade: 2 };

/** Je Letter: ihre Breite (ohne Kante) und die Spalten, in denen Blut von ihr tropfen kann, samt der Zeile, in der sie dort endet */
export interface Letter {
  w: number;
  drips: { x: number; y: number }[];
}
export const LETTERS: Record<string, Letter> = {};
export const SMALL_LETTERS: Record<string, Letter> = {};

/** Eine Letter im Rohbau: gesetzt oder nicht */
class Slab {
  readonly m: Uint8Array;
  /** Zeilen insgesamt */
  readonly rows: number;
  constructor(
    readonly w: number,
    readonly cast: Cast = BIG,
  ) {
    this.rows = cast.top + cast.h + cast.foot;
    this.m = new Uint8Array(w * this.rows);
  }
  at(x: number, y: number): boolean {
    return x >= 0 && x < this.w && y >= 0 && y < this.rows && this.m[y * this.w + x] > 0;
  }
  put(x: number, y: number, on = 1): void {
    if (x >= 0 && x < this.w && y >= 0 && y < this.rows) this.m[y * this.w + x] = on;
  }
  /** Balken; y zählt ab der Oberkante der Großbuchstaben */
  bar(x: number, y: number, w: number, h: number, on = 1): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, this.cast.top + y + j, on);
    return this;
  }
  /** Schräge von (x0, y0) nach (x1, y1), waagerecht w breit */
  slope(x0: number, y0: number, x1: number, y1: number, w = this.cast.stem): this {
    for (let y = y0; y < y1; y++) {
      const x = Math.round(x0 + ((x1 - x0) * (y - y0)) / Math.max(1, y1 - y0 - 1));
      this.bar(x, y, w, 1);
    }
    return this;
  }
  /** Schlägt Ecken ab: lo, ro, lu, ru – n Pixel tief */
  cut(where: string, n = 3): this {
    const { top, h } = this.cast;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n - j; i++) {
        if (where.includes('lo')) this.put(i, top + j, 0);
        if (where.includes('ro')) this.put(this.w - 1 - i, top + j, 0);
        if (where.includes('lu')) this.put(i, top + h - 1 - j, 0);
        if (where.includes('ru')) this.put(this.w - 1 - i, top + h - 1 - j, 0);
      }
    return this;
  }
  /** Was unten als Stamm frei endet, läuft in eine Klinge aus – die Schneide zeigt nach außen */
  blades(): this {
    const { top, h, stem, blade } = this.cast;
    const y = top + h - 1;
    for (let x = 0; x < this.w; x++) {
      if (!this.at(x, y) || this.at(x - 1, y)) continue;
      let n = 1;
      while (this.at(x + n, y)) n++;
      if (n > stem + 1) continue;
      const left = x + n / 2 < this.w / 2;
      for (let k = 1; k <= blade; k++) {
        const c = Math.round((k * n) / (blade + 0.4));
        for (let i = c; i < n; i++) this.put(left ? x + n - 1 - i : x + i, y + k);
      }
    }
    return this;
  }
}

const L = (s: Slab): Slab => s.bar(0, 0, S, LETTER_H);
const R = (s: Slab): Slab => s.bar(s.w - S, 0, S, LETTER_H);
const top = (s: Slab): Slab => s.bar(0, 0, s.w, B);
const mid = (s: Slab, w = s.w, y = 8): Slab => s.bar(0, y, w, B);
const low = (s: Slab): Slab => s.bar(0, LETTER_H - B, s.w, B);
/** freie Enden der Rundungen: oben und unten, rechts oder links */
const endRO = (s: Slab): Slab => s.bar(s.w - S, 0, S, 7);
const endRU = (s: Slab): Slab => s.bar(s.w - S, LETTER_H - 7, S, 7);
const endLO = (s: Slab): Slab => s.bar(0, 0, S, 7);
const endLU = (s: Slab): Slab => s.bar(0, LETTER_H - 7, S, 7);

const DRAW: Record<string, (s: Slab) => Slab> = {
  A: (s) => mid(top(R(L(s))), W, 9).cut('lo ro').blades(),
  B: (s) => low(mid(top(R(L(s))))).cut('ro ru').bar(W - 1, 9, 1, 2, 0),
  C: (s) => endRU(endRO(low(top(L(s))))).cut('lo ro lu ru'),
  D: (s) => low(top(R(L(s)))).cut('ro ru', 4),
  E: (s) => low(mid(top(L(s)), 11)).cut('ru', 2),
  F: (s) => mid(top(L(s)), 11).blades(),
  G: (s) => endRO(low(top(L(s)))).bar(W - S, 9, S, 11).bar(W - 7, 9, 7, B).cut('lo ro lu ru'),
  H: (s) => mid(R(L(s))).blades(),
  I: (s) => L(s).blades(),
  J: (s) => endLU(low(R(s))).cut('lu ru'),
  K: (s) => L(s).slope(W - S, 0, 4, 10).slope(4, 9, W - S, LETTER_H).blades(),
  L: (s) => endRU(low(L(s))).bar(W - S, LETTER_H - 7, 2, 3, 0).cut('ru', 2),
  M: (s) => R(L(s)).slope(1, 0, 6, 12, 6).slope(s.w - 7, 0, s.w - 12, 12, 6).blades(),
  N: (s) => R(L(s)).slope(0, 0, W - S, LETTER_H).blades(),
  O: (s) => low(top(R(L(s)))).cut('lo ro lu ru'),
  P: (s) => mid(top(L(s)), W, 9).bar(W - S, 0, S, 13).cut('ro').bar(W - 1, 12, 1, 1, 0).bar(W - 2, 12, 1, 1, 0).bar(W - 1, 11, 1, 1, 0).blades(),
  Q: (s) => low(top(R(L(s)))).cut('lo ro lu').slope(6, 11, W - S, LETTER_H, 5).blades(),
  R: (s) => mid(top(L(s)), W, 8).bar(W - S, 0, S, 12).slope(4, 10, W - S, LETTER_H).cut('ro').blades(),
  S: (s) => endLU(endRO(low(mid(top(s))))).bar(0, 0, S, 11).bar(W - S, 9, S, 11).cut('lo ro lu ru').bar(0, 11, 1, 1, 0).bar(W - 1, 8, 1, 1, 0),
  T: (s) => top(s).bar(Math.floor((W - S) / 2), 0, S, LETTER_H).bar(0, B, 3, 2).bar(W - 3, B, 3, 2).blades(),
  U: (s) => low(R(L(s))).cut('lu ru'),
  V: (s) => s.slope(0, 0, 6, LETTER_H + 2, 4).slope(s.w - 4, 0, s.w - 10, LETTER_H + 2, 4),
  W: (s) => low(R(L(s))).bar(8, 5, S, LETTER_H - 5).cut('lu ru').bar(6, LETTER_H - 1, 1, 1, 0).bar(s.w - 7, LETTER_H - 1, 1, 1, 0),
  X: (s) => s.slope(0, 0, W - S, LETTER_H).slope(W - S, 0, 0, LETTER_H).blades(),
  Y: (s) => s.slope(0, 0, 5, 11).slope(W - S, 0, 4, 11).bar(5, 9, S, 11).blades(),
  Z: (s) => low(top(s)).slope(W - S, 2, 0, LETTER_H - 2),
  '0': (s) => low(top(R(L(s)))).cut('lo ro lu ru'),
  '1': (s) => s.bar(4, 0, S, LETTER_H).bar(1, 3, 3, 4).bar(2, 2, 2, 1).blades(),
  '2': (s) => endLO(low(top(s))).bar(W - S, 0, S, 9).slope(W - S, 8, 0, LETTER_H - 2).cut('lo ro'),
  '3': (s) => endLU(endLO(low(top(R(s))))).bar(4, 8, W - 4, B).cut('lo ro lu ru').bar(W - 1, 9, 1, 2, 0),
  '4': (s) => R(s).bar(0, 0, S, 12).bar(0, 9, W, B).blades(),
  '5': (s) => endLU(low(mid(top(s)))).bar(0, 0, S, 11).bar(W - S, 9, S, 11).cut('ru lu').bar(W - 1, 8, 1, 1, 0),
  '6': (s) => endRO(low(mid(top(L(s))))).bar(W - S, 9, S, 11).cut('lo ro lu ru').bar(W - 1, 8, 1, 1, 0),
  '7': (s) => top(s).slope(W - S, 3, 3, LETTER_H).blades(),
  '8': (s) => low(mid(top(R(L(s))))).cut('lo ro lu ru').bar(0, 9, 1, 2, 0).bar(W - 1, 9, 1, 2, 0),
  '9': (s) => endLU(low(mid(top(R(s))))).bar(0, 0, S, 11).cut('lo ro lu ru').bar(0, 11, 1, 1, 0),
  '!': (s) => s.bar(0, 0, S, 9).bar(1, 9, 3, 4).bar(0, 15, S, S),
  '-': (s) => s.bar(0, 8, 8, B),
  '+': (s) => s.bar(0, 8, 12, B).bar(4, 4, B, 12),
  ':': (s) => s.bar(0, 4, S, S).bar(0, 13, S, S),
  '.': (s) => s.bar(0, 15, S, S),
  // (das Malzeichen vor einer Zahl)
  x: (s) => s.slope(0, 9, 7, LETTER_H, 4).slope(7, 9, 0, LETTER_H, 4),
};
const WIDTH: Record<string, number> = { I: S, M: 18, V: 16, W: 21, '1': 9, '!': S, '-': 8, '+': 12, ':': S, '.': S, x: 11 };
for (const [umlaut, plain] of [['Ä', 'A'], ['Ö', 'O'], ['Ü', 'U']])
  DRAW[umlaut] = (s) => {
    DRAW[plain](s);
    // zwei Rauten, die Spitze nach unten
    for (const x of [1, W - 6]) s.bar(x, -6, S, 2).bar(x + 1, -4, 3, 1).bar(x + 2, -3, 1, 1);
    return s;
  };

/** Die kleinen, aus denselben Teilen: Balken oben (t), in der Mitte (m), unten (u), Stamm links (l) und rechts (r) */
const l = (s: Slab): Slab => s.bar(0, 0, SS, SMALL_H);
const r = (s: Slab): Slab => s.bar(s.w - SS, 0, SS, SMALL_H);
const t = (s: Slab): Slab => s.bar(0, 0, s.w, 3);
const m = (s: Slab, w = s.w, y = 5): Slab => s.bar(0, y, w, 2);
const u = (s: Slab): Slab => s.bar(0, SMALL_H - 3, s.w, 3);
const DRAW_SMALL: Record<string, (s: Slab) => Slab> = {
  A: (s) => m(t(r(l(s))), SW, 6).cut('lo ro', 2).blades(),
  B: (s) => u(m(t(r(l(s))))).cut('ro ru', 2).bar(SW - 1, 5, 1, 2, 0),
  C: (s) => u(t(l(s))).bar(SW - SS, 0, SS, 4).bar(SW - SS, 8, SS, 4).cut('lo ro lu ru', 2),
  D: (s) => u(t(r(l(s)))).cut('ro ru', 3),
  E: (s) => u(m(t(l(s)), 7)).cut('ru', 1),
  F: (s) => m(t(l(s)), 7).blades(),
  G: (s) => u(t(l(s))).bar(SW - SS, 0, SS, 4).bar(SW - SS, 6, SS, 6).bar(5, 6, 4, 2).cut('lo ro lu ru', 2),
  H: (s) => m(r(l(s))).blades(),
  I: (s) => l(s).blades(),
  J: (s) => u(r(s)).bar(0, 8, SS, 4).cut('lu ru', 2),
  K: (s) => l(s).slope(SW - SS, 0, 2, 6).slope(2, 5, SW - SS, SMALL_H).blades(),
  L: (s) => u(l(s)).bar(SW - 2, 8, 2, 4).cut('ru', 1),
  M: (s) => r(l(s)).slope(1, 0, 4, 7, 4).slope(s.w - 5, 0, s.w - 8, 7, 4).blades(),
  N: (s) => r(l(s)).slope(1, 0, s.w - SS - 1, SMALL_H).blades(),
  O: (s) => u(t(r(l(s)))).cut('lo ro lu ru', 2),
  P: (s) => m(t(l(s)), SW, 6).bar(SW - SS, 0, SS, 8).cut('ro', 2).bar(SW - 1, 7, 1, 1, 0).blades(),
  Q: (s) => u(t(r(l(s)))).cut('lo ro lu', 2).slope(4, 7, SW - SS, SMALL_H).blades(),
  R: (s) => m(t(l(s)), SW, 5).bar(SW - SS, 0, SS, 7).slope(3, 6, SW - SS, SMALL_H).cut('ro', 2).blades(),
  S: (s) => u(m(t(s))).bar(0, 0, SS, 7).bar(SW - SS, 5, SS, 7).bar(SW - SS, 0, SS, 4).bar(0, 8, SS, 4).cut('lo ro lu ru', 2),
  T: (s) => t(s).bar(3, 0, SS, SMALL_H).bar(0, 3, 2, 1).bar(SW - 2, 3, 2, 1).blades(),
  U: (s) => u(r(l(s))).cut('lu ru', 2),
  V: (s) => s.slope(0, 0, 4, SMALL_H + 1).slope(s.w - SS, 0, s.w - SS - 4, SMALL_H + 1),
  W: (s) => u(r(l(s))).bar(5, 3, SS, SMALL_H - 3).cut('lu ru', 2),
  X: (s) => s.slope(0, 0, SW - SS, SMALL_H).slope(SW - SS, 0, 0, SMALL_H).blades(),
  Y: (s) => s.slope(0, 0, 3, 6).slope(SW - SS, 0, 3, 6).bar(3, 5, SS, 7).blades(),
  Z: (s) => u(t(s)).slope(SW - SS, 2, 0, SMALL_H - 2),
};
const WIDTH_SMALL: Record<string, number> = { I: SS, M: 13, N: 10, V: 11, W: 13 };
for (const [umlaut, plain] of [['Ä', 'A'], ['Ö', 'O'], ['Ü', 'U']])
  DRAW_SMALL[umlaut] = (s) => {
    DRAW_SMALL[plain](s);
    for (const x of [1, SW - 4]) s.bar(x, -4, SS, 2).bar(x + 1, -2, 1, 1);
    return s;
  };

const grey = (v: number): Col => {
  const c = Math.max(0, Math.min(255, Math.round(v * 255)));
  return (c << 16) | (c << 8) | c;
};
const WHITE: Col = 0xffffff;

/** So hell ist das Gesicht einer h hohen Letter in Zeile y: Himmel, Horizont, Boden – wie poliertes Metall */
function sheen(y: number, x: number, h: number): number {
  const k = y / (h - 1);
  const v = k < 0.52 ? 1 - 0.42 * (k / 0.52) ** 1.3 : 0.98 - 0.62 * ((k - 0.52) / 0.48) ** 0.8;
  // (in vier Stufen, an den Übergängen gerastert)
  const n = 7;
  return Math.round(v * n + ((x + y) & 1 ? 0.13 : -0.13)) / n;
}

/** Alle Lettern als Bilder; füllt nebenbei LETTERS */
export const lettering = (): Record<string, Pix> => carve(DRAW, WIDTH, W, BIG, '', LETTERS);
/** ... und die kleinen, samt SMALL_LETTERS */
export const smallLettering = (): Record<string, Pix> => carve(DRAW_SMALL, WIDTH_SMALL, SW, SMALL, 'K', SMALL_LETTERS);

function carve(draw: typeof DRAW, widths: Record<string, number>, usual: number, cast: Cast, tag: string, book: Record<string, Letter>): Record<string, Pix> {
  const out: Record<string, Pix> = {};
  for (const ch of Object.keys(draw)) {
    const w = widths[ch] ?? usual;
    const s = draw[ch](new Slab(w, cast));
    const CELL = s.rows;
    const face = new Pix(w + 2 * RIM, CELL + 2 * RIM),
      edge = new Pix(w + 2 * RIM, CELL + 2 * RIM),
      gloss = new Pix(w + 2 * RIM, CELL + 2 * RIM);
    for (let y = -RIM; y < CELL + RIM; y++)
      for (let x = -RIM; x < w + RIM; x++) {
        const px = x + RIM,
          py = y + RIM;
        if (s.at(x, y)) {
          const inner = s.at(x + 1, y) && s.at(x, y + 1);
          face.set(px, py, grey(sheen(y - cast.top, x, cast.h) * (inner ? 1 : 0.66)));
          if (!s.at(x, y - 1) || !s.at(x - 1, y)) gloss.set(px, py, WHITE);
        } else {
          // die Tiefe unter der Letter (zwei Pixel) bleibt etwas heller als die Kante ringsum
          const deep = s.at(x, y - 1) || s.at(x, y - 2);
          if (deep) edge.set(px, py, grey(0.8));
          else if (s.at(x - 1, y) || s.at(x + 1, y) || s.at(x, y + 1) || s.at(x, y - 3) || s.at(x - 1, y - 1) || s.at(x + 1, y - 1) || s.at(x - 1, y - 2) || s.at(x + 1, y - 2)) edge.set(px, py, grey(0.22));
        }
      }
    out['L' + tag + '_' + ch] = face;
    out['K' + tag + '_' + ch] = edge;
    out['G' + tag + '_' + ch] = gloss;
    const drips: Letter['drips'] = [];
    for (let x = 1; x < w - 1; x++) {
      let y = CELL - 1;
      while (y > 0 && !s.at(x, y)) y--;
      if (y > cast.top + cast.h * 0.6) drips.push({ x, y: y + 1 - cast.top });
    }
    book[ch] = { w, drips };
  }
  return out;
}
