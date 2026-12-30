// Feine Kacheln des Klosterhofs, erster Teil: die Mauern – Bruchstein mit Moos und Efeu, Zwillingsfenster, Traufe und Gesims, Terrasse und
// Brüstung, die Quader der Kirche mit Lisenen und Fries, die Wände des Schiffs. Fugen, Gesimse und Bögen liegen, wo sie in den groben Kacheln
// liegen (tiles/abtei.ts, tiles/kloster.ts), denn dort passen die Nachbarn an. Einen Teil davon benutzt auch die Nebelklamm.
import { emi, hex, Pix, ramp, type Col } from '../../../gfx/pix';
import { clamp, mulberry32 } from '../../../core/util';
import { cell, cloud, zig } from '../../deko/werkzeug';
import { CYAN, DARK, MAGENTA, STONE, VIOLET } from '../common';
import { T } from '../ids';
import { raute } from './krypta-mauern';
import { bruch, Meissel, rauschen, ZEICHEN, type Hieb } from './meissel';
import { FEIN, schein, type Fein } from './werk';

/** Stein der Kirche: heller und wärmer als der des Hofs */
export const ABBEY = ramp('#17131f', '#2b2539', '#433b57', '#5f5577', '#81769b', '#aca2c4');
/** ... und der dunkle in ihrem Innern */
const SCHIFF = ramp('#100e1a', '#1e1b2e', '#302b45', '#454060', '#625c82', '#8f88b0');
const SLATE = ramp('#0a0b14', '#141725', '#1f2438', '#2d344e', '#404a69', '#5b6688');
export const GOLD = ramp('#2a1a0c', '#553512', '#8a5c1e', '#c08a34', '#ecc56a');
const EFEU = ramp('#0a1716', '#143230', '#1e4d43', '#2e6e58', '#52987a', '#7dbd9a');
const WELK = ramp('#1a1410', '#3a2a1c', '#5e4426', '#866536');
export const MOOS = ramp('#12201c', '#1a3228', '#254c33', '#35683a', '#548a45');
const VIOLETT = ['#3a1a6c', '#5a2c9c', '#9a4be8', '#e0a8ff'].map((c) => emi(c));
const KERZE = ['#5c2a10', '#8a3f14', '#d07a26', '#ffc25a', '#ffeaa8'].map((c) => emi(c));
export const NACHT = hex('#0a0812');
export const EIS = [emi('#0f5a74'), emi('#1f9ec0'), CYAN, emi('#9cf6ff')];
export const PINK = [emi('#6c0f66'), emi('#b71fb0'), MAGENTA, emi('#ff8cf6')];
export const LILA = [emi('#4a2290'), emi('#7d43d0'), VIOLET, emi('#e6c8ff')];

/** Lage im Spitzbogen: Punkte bis zu seinem Rand (> 0 = darin). Mitte cx, halbe Breite, Kämpferhöhe ys */
export const imBogen = (x: number, y: number, cx: number, half: number, ys: number): number =>
  y >= ys ? half - Math.abs(x - cx) : 2 * half - Math.max(Math.hypot(x - cx + half, y - ys), Math.hypot(x - cx - half, y - ys));

// ---------------------------------------------------------------- Bruchstein

export const LAEUFER: Hieb = { rau: 1.15, wackel: 2.6, scharten: 1.5 };
export const laeufer = (seed: number, R: Col[][] = [STONE], o: Hieb = LAEUFER): Meissel => new Meissel(R).quader(Meissel.verband(32, 16), seed, o).fahnen(seed + 40, -0.6, 0, 999, 0.32);

/** Moos: sitzt in den Fugen und auf Kanten, in Polstern; viel = wie viel, von = ab dieser Zeile wächst es nach unten hin zu */
export function moos(m: Meissel, o: Pix, seed: number, viel: number, von = 20, R: Col[] = MOOS): Pix {
  const n = rauschen(seed, 9),
    f = rauschen(seed + 1, 26);
  m.alle((x, y, i) => {
    if (m.fest[i] >= 0 || m.h[i] < -2) return;
    const unten = Math.max(0, (y - von) / (64 - von));
    const v = n(x, y) * 0.62 + f(x, y) * 0.38 + (m.fuge[i] || m.h[i] < 1.4 ? 0.2 : 0) + unten * 0.13 + viel - 0.94;
    if (v <= 0 || (y < von && !m.fuge[i])) return;
    const oben = n(x, y - 2) * 0.62 + f(x, y - 2) * 0.38 < n(x, y) * 0.62 + f(x, y) * 0.38;
    o.set(x, y, R[clamp(Math.floor(0.7 + v * 9 + (oben ? 0.8 : 0) + (f(x + 9, y) > 0.68 ? 1 : 0)), 0, 4)]);
  });
  return o;
}

/** Bruchstein des Hofs: 0 mit Moos am Fuß, 1 zersprungen */
function bruchstein(kind: number): Pix {
  const m = laeufer(8500 + kind);
  if (kind) {
    m.riss(18, 4, 1.25, 34, 8511, { ast: 0.13 });
    m.riss(50, 36, 2, 22, 8512);
    m.riss(44, 14, 0.5, 13, 8513, { tief: 1.6 });
  } else m.riss(43, 22, 1.8, 20, 8514);
  return moos(m, m.bild({ base: kind ? 2.15 : 2.1 }), 8520 + kind, kind ? 0.03 : 0.13, kind ? 10 : 22);
}

/** ein Efeublatt: fünf Zacken, eine helle und eine dunkle Hälfte, in der Mitte die Ader; a = wohin es zeigt */
function blatt(o: Pix, cx: number, cy: number, a: number, s: number, R: Col[], k: number): void {
  const c = Math.cos(a),
    n = Math.sin(a);
  for (let y = Math.floor(cy - s - 1); y <= cy + s + 1; y++) for (let x = Math.floor(cx - s - 1); x <= cx + s + 1; x++) {
    const dx = x + 0.5 - cx,
      dy = y + 0.5 - cy,
      u = dx * c + dy * n,
      v = -dx * n + dy * c;
    const r = Math.hypot(u, v),
      w = Math.atan2(v, u);
    // vorn die lange Spitze, seitlich zwei kürzere
    const rand = s * (0.5 + 0.5 * Math.max(Math.cos(w) ** 3 * (Math.abs(w) < 1.57 ? 1 : 0), Math.max(0, Math.cos(Math.abs(w) - 1.15)) ** 6 * 0.72));
    if (r > rand || y < 0 || y >= FEIN) continue;
    const licht = -dx * 0.5 - dy * 0.8;
    const l = k + (v * (c > 0 ? 1 : -1) < 0 ? 0.7 : -0.5) + licht * 0.1 + (r > rand - 0.9 ? -0.4 : 0);
    o.set((x + FEIN * 2) % FEIN, y, R[Math.abs(v) < 0.5 && u > -s * 0.3 ? clamp(Math.round(k + 1.6), 0, R.length - 1) : clamp(Math.round(l), 0, R.length - 1)]);
  }
}

/** Efeu fällt über die Mauer: Stränge aus holzigen Trieben, daran Blatt an Blatt; ein Teil ist verdorrt */
function efeu(): Pix {
  const m = laeufer(8502);
  const o = moos(m, m.bild({ base: 1.95 }), 8522, 0.08, 20);
  const rng = mulberry32(8530);
  type Blatt = [number, number, number, number, Col[], number];
  const L: Blatt[] = [];
  for (let k = 0; k < 9; k++) {
    let x = k * 7.1 + rng() * 5;
    const len = 26 + rng() * rng() * 52,
      dicht = 0.34 + rng() * 0.4;
    let a = 0;
    for (let y = -2; y < len && y < 66; y++) {
      a = a * 0.9 + (rng() - 0.5) * 0.42;
      x += a;
      const X = ((Math.floor(x) % FEIN) + FEIN) % FEIN;
      if (y >= 0) {
        o.set(X, y, WELK[y % 5 ? 1 : 2]);
        if (y < len * 0.5) o.set((X + 1) % FEIN, y, WELK[0]);
      }
      if (rng() < dicht * (1 - Math.max(0, y / len - 0.5) * 0.6)) {
        const s = rng() < 0.5 ? -1 : 1,
          tot = rng() < 0.1;
        L.push([x + s * (1.4 + rng() * 2.4), y + rng() * 2, 1.57 - s * (0.35 + rng() * 0.8), 2.5 + rng() * 1.9 - (y / len) * 0.7, tot ? WELK : EFEU, tot ? 1.4 : 1.2 + rng() * 1.5]);
      }
    }
  }
  // erst die Schatten auf dem Stein, dann die Blätter: die hinteren dunkel, die vorderen hell
  for (const [x, y, , s] of L) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const X = (((Math.floor(x) + i + 1) % FEIN) + FEIN) % FEIN,
      Y = Math.floor(y + s * 0.6) + j;
    if (Y >= 0 && Y < FEIN && i * i + j * j < 2) o.set(X, Y, EFEU[0]);
  }
  L.sort((p, q) => p[5] - q[5]);
  for (const b of L) blatt(o, ...b);
  return o;
}

// ---------------------------------------------------------------- Zwillingsfenster

/** Zwillingsfenster unter Spitzbögen; licht: 0 = blind, 1 = Kerzenschein, 2 = violettes Licht. boden = Zeile der Fensterbank */
function zwilling(seed: number, licht: number, boden: number): Pix {
  const m = laeufer(seed);
  const korn = rauschen(seed + 5, 22);
  const in2 = new Uint8Array(FEIN * FEIN);
  m.alle((x, y, i) => {
    if (y >= boden) return;
    const cx = x < 32 ? 18 : 46,
      d = imBogen(x, y, cx, 13.6, 24);
    if (d <= 0) return;
    if (d < 4.6) {
      // Gewände: ein Wulst, dahinter die Kehle; im Bogen Keilsteine
      const a = Math.atan2(y - 24, x - cx),
        n = y < 24 ? Math.floor((a / Math.PI) * 7) : Math.floor(y / 11) + 20;
      const fuge = y < 24 ? Math.abs(zig((a / Math.PI) * 7)) > 0.9 : Math.floor(y) % 11 === 10;
      m.h[i] = [3.8, 5.4, 5, 2.4, 1.6][Math.floor(d)] - (fuge ? 1.8 : 0) - (korn(x, y) > 0.85 ? 1.1 : 0);
      m.ton[i] = 0.5 + (cell(n, cx, 0, seed) - 0.5) * 1.3;
      m.fuge[i] = 0;
      return;
    }
    in2[i] = 1;
    m.h[i] = -3;
  });
  // Fensterbank: vorn abgetreten, darunter ihr Schatten
  m.profil(boden, [4.4, 5.8, 5.6, 4.6, 3.4, 1.2], { ton: 0.5, seed: 31 });
  m.riss(31, 4, 1.6, 15, seed + 7, { tief: 2 });
  const o = moos(m, m.bild({ base: 2.15 }), seed + 9, 0.05, 40);
  // ---- hinter den Bleiruten
  const G = licht === 2 ? VIOLETT : KERZE;
  const BLEI = hex('#14101c');
  for (let y = 0; y < boden; y++) for (let x = 0; x < FEIN; x++) {
    if (!in2[y * FEIN + x]) continue;
    const cx = x < 32 ? 18 : 46,
      s = x < 32 ? 0 : 1;
    // ein Mittelsteg und zwei Querruten teilen den Flügel; dazwischen kleine Scheiben
    const u = x - cx + 9,
      q = Math.floor(u / 4.5),
      r = Math.floor((y + 2) / 7),
      id = cell(q + s * 9, r, seed, 8541);
    const rute = u % 4.5 < 1 || (y + 2) % 7 === 0;
    const steg = x === cx || x === cx - 1 || (y + 2) % 21 < 1.5;
    if (licht === 0) {
      // dahinter ist niemand: Finsternis, in ein paar Scheiben steht noch der Himmel, viele fehlen
      if (steg) o.set(x, y, DARK[x === cx - 1 ? 2 : 1]);
      else if (id > 0.56) o.set(x, y, cloud(x / 3, y / 5, s, 8542) > 0.72 ? NACHT : DARK[0]);
      else if (rute) o.set(x, y, NACHT);
      else o.set(x, y, id < 0.12 && (x + y) % 9 < 3 ? DARK[3] : cloud(x / 4, y / 9, s, 8543) > 0.6 ? DARK[1] : DARK[0]);
      continue;
    }
    if (steg) {
      o.set(x, y, x === cx - 1 && y > boden - 20 ? SCHIFF[1] : BLEI);
      continue;
    }
    if (rute && id < 0.8) {
      o.set(x, y, BLEI);
      continue;
    }
    // das Licht steht unten im Zimmer; jede Scheibe ein wenig anders, manche verrußt, manche ausgeschlagen
    if (id > 0.95) {
      o.set(x, y, (u % 4.5) + ((y + 2) % 7) * 0.6 < 2.6 ? G[2] : NACHT);
      continue;
    }
    const k = ((y - 6) / boden) * (licht === 2 ? 4.2 : 5.2) + (id - 0.5) + (cloud(x / 3, y / 9, s, 8544) - 0.5) * 1.4 - 0.2 - (cloud(x / 2, y / 14, s, 8545) > 0.74 ? 1 : 0);
    o.set(x, y, G[clamp(Math.floor(k), 0, G.length - 1)]);
  }
  if (licht) for (const cx of [18, 46]) schein(o, cx, boden - 8, 19, licht === 1 ? [1.5, 1.22, 0.86] : [1.24, 1.02, 1.42], (_x, y) => y < boden + 5);
  return o;
}

// ---------------------------------------------------------------- Traufe und Gesimse

/** Schieferreihen: Höhe an (x, y), die Tafeln b breit und t hoch; unten rund geschlagen */
function schiefer(m: Meissel, y0: number, y1: number, seed: number): void {
  m.feld(0, y0, 64, y1 - y0, (x, y, i) => {
    const r = Math.floor(y / 8),
      v = (y - r * 8) / 8,
      u = (x + (r & 1 ? 6 : 0) + (cell(r, 0, 0, seed) - 0.5) * 3 + 64) % 64,
      // elf Tafeln auf 64 Punkte: so geht es auf
      n = Math.floor((u / 64) * 5),
      q = (u / 64) * 5 - n - 0.5;
    const id = cell(n, r, 1, seed);
    let h = 1.6 + v * 2.6 + (id - 0.5) * 0.8,
      t = (cell(n, r, 2, seed) - 0.5) * 1.7 + 0.2;
    if (Math.abs(q) > 0.46 || v > 1 - Math.max(0, Math.abs(q) - 0.3) * 1.3) h = 0.4;
    // gerutscht oder gesprungen
    if (id > 0.9) h += q * 2 - 0.4;
    if (id < 0.1 && Math.abs(q * 12 + (v - 0.5) * 7) < 0.7) h -= 2;
    if (cloud(x / 6, y / 22, 0, seed + 1) > 0.66) t -= 0.7;
    m.h[i] = h;
    m.ton[i] = t;
    m.stoff[i] = 0;
  });
}

/** Traufe: Schieferdach über einem Konsolenfries (sichtbar ist nur die untere Hälfte der Kachel) */
function traufe(): Pix {
  const m = new Meissel([SLATE, STONE]);
  schiefer(m, 0, 46, 8551);
  // Rinne aus Blei, darunter die Konsolen: kleine Fratzen wären zu viel, es sind gekehlte Klötze
  m.profil(45, [3, 5.6, 6, 5.2, 3.2, 1.2], { ton: 0.8, seed: 32 });
  m.feld(0, 51, 64, 13, (x, y, i) => {
    const u = ((x + 64) % 16) - 8,
      a = Math.abs(u),
      v = y - 51,
      k = Math.floor(x / 16);
    m.stoff[i] = 1;
    const w = v < 4 ? 4.4 : v < 9 ? 4.4 - (v - 4) * 0.36 : 1.6 - (v - 9) * 0.6;
    const fehlt = k === 2 && v > 4 + cloud(x / 2, 1, 0, 8552) * 3;
    if (a < w && !fehlt) {
      m.h[i] = (v < 2 ? 6 : v < 4 ? 4.6 : 5.6 - (v - 4) * 0.42) - (a < 0.8 && v > 4 ? 1 : 0);
      m.ton[i] = 0.5 + (cell(k, 3, 0, 8553) - 0.5);
    } else {
      m.h[i] = v < 1 ? 0 : 0.6 + (cloud(x / 3, y / 3, 0, 8554) - 0.5) * 1.6;
      m.ton[i] = -0.8;
    }
    if (y > 62) m.h[i] = -1;
  });
  return m.bild({ ref: 3.2, base: 2.2 });
}

/** Gesims über den Galerien (zweimal derselbe Streifen, je nach Höhe sieht man nur einen): zwischen zwei Wülsten geschliffene Steine */
export function gesims(R: Col[] = STONE, D: Col[] = DARK, A: Col[] = PINK, B: Col[] = EIS): Pix {
  const m = new Meissel([R, D]);
  const korn = rauschen(8561, 24, 24);
  for (const y0 of [0, 32]) {
    m.profil(y0, [0.4, 1.2, 5.4, 5.9, 5.6, 5, 4, 3.4, 1.8, 0.8], { ton: 0.6, seed: 33 });
    m.profil(y0 + 22, [0.8, 1.6, 4.6, 5.2, 4.8, 4.2, 3.2, 2.6, 1.8, 0.4], { ton: 0.5, seed: 34 });
    // das Band: um jeden Stein ein Vierpass, dazwischen Dornenranken
    m.feld(0, y0 + 10, 64, 12, (x, y, i) => {
      const u = ((x + 64) % 16) - 8,
        v = y - y0 - 16;
      const pass = Math.min(Math.hypot(u - 2, v), Math.hypot(u + 2, v), Math.hypot(u, v - 2), Math.hypot(u, v + 2));
      const ranke = Math.abs(v - Math.sin(((x + 64) / 16) * Math.PI * 2 + 1.57) * 2.2);
      const dorn = Math.abs(((x + 64) % 4) - 2) < 0.8 && ranke < 2.2;
      m.stoff[i] = 1;
      m.h[i] = pass < 3 ? 0.4 : pass < 4.4 ? 4.2 : Math.abs(u) > 5.4 && (ranke < 1.1 || dorn) ? 3.6 : 0.9;
      m.ton[i] = (pass >= 3 && pass < 4.4 ? 1.2 : ranke < 1.1 ? 0.8 : 0) + (korn(x, y) > 0.8 ? -0.6 : 0);
    });
  }
  m.fahnen(8562, -0.8, 0, 999, 0.3);
  const o = m.bild({ ref: 3.6 });
  for (const cy of [16, 48]) raute(o, [8, 24, 40, 56], cy, 2.7, (k) => (k & 1 ? B : A), D);
  return o;
}

/** Niedrige Mauer: Deckplatten mit Kehle über Bruchstein, unten Moos */
export function mauerchen(seed = 8571, R: Col[] = STONE, base = 2.2, M: Col[] = MOOS, viel = 0.17): Pix {
  const m = laeufer(seed, [R]);
  m.profil(0, [4.6, 5.4, 5.6, 5.6, 5.2, 4.8, 3.8, 2.6, 1, 0.4], { ton: 0.7, seed: 35 });
  for (const x of [30.6, 62.8]) m.kerbe(x, 0, x, 7, 1.1, -2.4);
  m.riss(12, 12, 1.4, 24, seed + 1);
  m.riss(46, 28, 1.9, 22, seed + 2);
  return moos(m, m.bild({ base }), seed + 3, viel, 18, M);
}

// ---------------------------------------------------------------- Terrasse

/** Stützmauer der Terrasse: eine Blendnische, darin ein eingemeißeltes Kreuz, von dem es schwarz herabläuft */
function stuetzmauer(): Pix {
  const m = new Meissel([ABBEY]).quader(Meissel.verband(32, 16), 8581, LAEUFER);
  const korn = rauschen(8582, 22),
    flach = bruch(8583, 8);
  m.alle((x, y, i) => {
    if (y > 56) return;
    const d = imBogen(x, y, 32, 21.6, 30);
    if (d <= 0) return;
    const a = Math.atan2(y - 30, x - 32),
      fuge = y < 30 ? Math.abs(zig((a / Math.PI) * 9)) > 0.9 : Math.floor(y) % 12 === 11;
    m.fuge[i] = 0;
    if (d < 5.6) {
      m.h[i] = [4, 5.6, 5.4, 2.8, 3.6, 2.2][Math.floor(d)] - (fuge ? 1.8 : 0) - (korn(x, y) > 0.85 ? 1.1 : 0);
      m.ton[i] = 0.5 + (cell(y < 30 ? Math.floor((a / Math.PI) * 9) : Math.floor(y / 12) + 20, x > 32 ? 1 : 2, 0, 8584) - 0.5) * 1.2;
    } else {
      m.h[i] = 0.9 + flach(x, y) * 0.26 - (korn(x, y) > 0.86 ? 1 : 0);
      m.ton[i] = -0.1 + (cloud(x / 7, y / 9, 0, 8585) > 0.62 ? -0.6 : 0);
      // das Kreuz: Tatzen, tief geschnitten
      const X = Math.abs(x - 32),
        auf = 2.2 + Math.max(0, Math.abs(y - 36) - 10) * 0.42 - X,
        quer = X < 10 ? 2.2 + Math.max(0, X - 6) * 0.42 - Math.abs(y - 32) : -1;
      const k = Math.max(y > 21 && y < 51 ? auf : -1, quer);
      if (k > 0) m.h[i] = -0.6 - Math.min(2, k) * 1.4;
      else if (k > -1.2) m.h[i] += 1;
      if (X < 2.6 && y > 50 && cloud(x / 1.4, y / 9, 0, 8586) > 0.42) m.ton[i] -= 1;
    }
  });
  m.riss(11, 14, 1.4, 22, 8587);
  m.riss(56, 34, 1.8, 18, 8588);
  m.profil(0, [4.8, 5.8, 5.6, 4.6, 2.4, 0.6], { ton: 0.6, seed: 36 });
  m.profil(57, [0.8, 4, 5.4, 5, 3.6, 2.4, 0.6], { ton: 0.5, seed: 37 });
  m.fahnen(8589, -0.7, 0, 999, 0.34);
  return moos(m, m.bild({ base: 2 }), 8590, 0.1, 30);
}

/** Brüstung mit durchbrochenen Vierpässen (untere Hälfte der Kachel) */
function bruestung(): Pix {
  const m = new Meissel([ABBEY]).quader(Meissel.verband(32, 32), 8601, { rau: 0.9 });
  const korn = rauschen(8602, 24);
  const loch = new Uint8Array(FEIN * FEIN);
  m.feld(0, 38, 64, 20, (x, y, i) => {
    const u = ((x + 64) % 32) - 16,
      v = y - 48;
    const pass = Math.min(Math.hypot((u - 4.6) / 4.3, v / 3.9), Math.hypot((u + 4.6) / 4.3, v / 3.9), Math.hypot(u / 4.3, (v - 4) / 3.9), Math.hypot(u / 4.3, (v + 4) / 3.9));
    m.fuge[i] = 0;
    // zwischen zwei Feldern ein Pfosten
    const pf = 16 - Math.abs(u);
    m.ton[i] = (cloud(x / 6, y / 8, 0, 8603) - 0.5) * 1.6;
    m.h[i] = pf < 3 ? 4.6 : pf < 4.2 ? 1.6 : 3 - (korn(x, y) > 0.86 ? 1 : 0);
    if (pass < 1) {
      loch[i] = 1;
      m.h[i] = -4;
    } else if (pass < 1.5) m.h[i] = 5.2;
    else if (pass < 1.7) m.h[i] = 1.8;
  });
  // ein Zacken des Maßwerks ist herausgebrochen
  m.feld(48, 42, 8, 8, (x, y, i) => {
    if (Math.hypot(x - 52.4, y - 44.6) < 3 + cloud(x, y, 0, 8604)) (loch[i] = 1), (m.h[i] = -4);
  });
  m.profil(32, [4.8, 6, 6, 5.2, 3, 0.8], { ton: 0.6, seed: 38 });
  m.profil(58, [4.4, 5.6, 5.2, 3.8, 2.4, 0.6], { ton: 0.5, seed: 39 });
  const o = m.bild({ ref: 3.4, base: 2.5 });
  for (let i = 0; i < FEIN * FEIN; i++) if (loch[i]) o.set(i % FEIN, Math.floor(i / FEIN), cloud((i % FEIN) / 4, i / FEIN / 4, 0, 8605) > 0.72 ? hex('#14101e') : NACHT);
  return o;
}

/** Deckplatte: ein einziger Stein, von Schuhen und Regen blank; am Rand läuft eine Fuge */
export function platte(R: Col[], seed: number, base: number, o: { rand?: number; risse?: number } = {}): Pix {
  const m = new Meissel([R]).quader([{ x: 0, y: 0, w: 64, h: 64 }], seed, { rau: 0.9, platten: 6, ton: 0, scharten: 3, rund: 2 });
  const fleck = rauschen(seed + 3, 6);
  m.alle((x, y, i) => {
    const e = Math.min(x, y, 64 - x, 64 - y);
    if (o.rand && Math.abs(e - o.rand) < 1) m.h[i] -= 1.7;
    m.ton[i] += fleck(x, y) > 0.64 ? 0.5 : fleck(x, y) < 0.34 ? -0.6 : 0;
  });
  for (let k = 0; k < (o.risse ?? 1); k++) m.riss(14 + k * 26, 10 + k * 17, 0.9 + k, 26, seed + 6 + k);
  return m.bild({ base });
}

/** Stirnseiten der Stufen: vier je halbem Schritt, die Kanten abgetreten */
function stirn(): Pix {
  const m = new Meissel([ABBEY]);
  const flach = bruch(8621, 10),
    korn = rauschen(8622, 26),
    stoss = rauschen(8623, 13, 8);
  m.alle((x, y, i) => {
    const r = Math.floor(y / 8),
      v = Math.floor(y - r * 8);
    const fuge = Math.abs(((x + (r & 1) * 13 + 64) % 32) - 31) < 0.8;
    const ab = stoss(x, r * 8 + 4) > 0.72;
    let h = [4.8, 5.4, 3.6, 3, 3, 2.8, 1.6, 0][v];
    if (v < 2 && ab) h -= 2.2;
    if (v > 1 && v < 6) h += flach(x, y) * 0.1;
    if (fuge && v > 0) h = Math.min(h, 0.8);
    if (korn(x, y) > 0.86) h -= 1;
    m.h[i] = h;
    m.ton[i] = (cell(Math.floor((x + (r & 1) * 13 + 64) / 32), r, 0, 8624) - 0.5) * 0.9;
  });
    return m.bild({ base: 1.95 });
}

/** Sockel für Standbilder (untere Hälfte): eine Platte mit einer glimmenden Rune */
function sockel(): Pix {
  const m = new Meissel([ABBEY]).quader(Meissel.verband(64, 32), 8631, { rau: 0.9, scharten: 2 });
  const flach = bruch(8632, 9);
  m.feld(0, 37, 64, 21, (x, y, i) => {
    const e = Math.min(x, 64 - x);
    m.fuge[i] = 0;
    m.h[i] = e < 3 ? 4.6 : 3.2 + flach(x, y) * 0.24;
    m.ton[i] = (x > 59 ? -0.8 : x < 4 ? 0.6 : 0) + (cloud(x / 7, y / 7, 0, 8633) - 0.5);
    // vertieftes Feld in der Mitte
    const d = Math.min(x - 21, 43 - x, y - 37, 58.4 - y);
    if (d > 0) (m.h[i] = d < 1.6 ? 4.8 : d < 2.6 ? 2 : 0.6 + flach(x, y) * 0.14), (m.ton[i] = d < 1.6 ? 0.5 : -0.4);
  });
  m.riss(10, 38, 1.5, 17, 8634);
  m.riss(54, 40, 1.8, 16, 8635);
  m.profil(32, [4.8, 6, 6, 4.8, 2.6, 0.6], { ton: 0.6, seed: 40 });
  m.profil(58, [4.2, 5.6, 5, 3.6, 2.2, 0.4], { ton: 0.5, seed: 41 });
  m.zeichen(25.6, 39.6, ZEICHEN[2], 2.05, PINK, { r: 1.25, hof: 1 });
  return m.bild({ ref: 3.4, base: 2.4 });
}

// ---------------------------------------------------------------- Kirche, außen

const KIRCHE: Hieb = { rau: 0.75, platten: 5, kante: 2.2, scharten: 1.4, ton: 0.7 };

/** Quader der Kirche: 0 = lange, 1 = halbe, verwittert */
function kirchwand(kind: number): Pix {
  const m = new Meissel([ABBEY]).quader(kind ? Meissel.verband(32, 32) : Meissel.verband(64, 32), 8641 + kind, KIRCHE);
  m.fahnen(8643 + kind, -0.5, 0, 999, 0.27);
  if (kind) {
    m.riss(20, 6, 1.4, 24, 8647);
    m.riss(47, 40, 1.9, 18, 8648, { ast: 0.06 });
  } else {
    m.riss(37, 7, 1.8, 22, 8650);
    // ein Rüstloch, aus dem es herabgelaufen ist
    m.feld(12, 42, 6, 6, (x, y, i) => void (m.h[i] = Math.min(m.h[i], Math.hypot(x - 15, y - 45) < 2.4 ? -2 : m.h[i])));
    m.feld(12, 47, 6, 14, (x, y, i) => void (cloud(x / 1.2, y / 9, 0, 8651) > 0.46 && (m.ton[i] -= 0.9)));
  }
  return m.bild({ base: kind ? 2.05 : 2.5 });
}

/** Lisene: zwei flache Pfeiler vor der Mauer – Kante, Rundstab, Kehle, Fläche */
function lisene(): Pix {
  const m = new Meissel([ABBEY]).quader(Meissel.verband(32, 32), 8661, KIRCHE);
  const korn = rauschen(8662, 22),
    gross = rauschen(8663, 6, 10);
  for (const x0 of [6, 42]) m.feld(x0 - 2, 0, 20, 64, (x, y, i) => {
    const u = x - x0;
    m.fuge[i] = 0;
    if (u < 0 || u > 16) {
      m.ton[i] -= 0.6;
      m.h[i] = Math.min(m.h[i], 1.2);
      return;
    }
    const stab = (c: number, r: number): number => (Math.abs(u - c) < r ? Math.sqrt(1 - ((u - c) / r) ** 2) * r : -9);
    let h = 4 + Math.max(stab(3.4, 3.4), stab(12.8, 3.2), 0.9);
    if (y % 32 > 30.4) h -= 2.6;
    if (korn(x, y) > 0.85) h -= 1.1;
    if (gross(x, y) > 0.78) h -= 1.8;
    m.h[i] = h;
    m.ton[i] = 0.6 + (gross(x + 30, y) - 0.5) * 1.5 - (u > 13 ? 0.8 : 0);
  });
  m.riss(48, 10, 1.7, 18, 8664);
  m.fahnen(8665, -0.5, 0, 999, 0.26);
  return m.bild({ ref: 4.4, base: 2.55 });
}

/** Rundbogenfries: der Abschluss von Türmen und Giebelstufen; darüber eine Platte mit geschliffenen Steinen */
function fries(): Pix {
  const m = new Meissel([ABBEY]).quader(Meissel.verband(32, 32), 8671, KIRCHE).fahnen(8672, -0.6, 44, 24, 0.36);
  const korn = rauschen(8673, 24);
  m.profil(0, [4.8, 5.8, 6, 6, 5.4, 4, 1.6, 0.6], { ton: 0.6, seed: 42 });
  m.profil(8, [1.8, 2.4, 2.6, 2.6, 2.6, 2.6, 2.6, 2.6, 2.6, 2.6, 2.6, 2.6, 2.4, 2, 4.6, 5.2, 4.6, 2.4], { ton: 0, seed: 43 });
  m.feld(0, 26, 64, 18, (x, y, i) => {
    const u = ((x + 64) % 16) - 8,
      v = y - 36,
      r = Math.hypot(u, Math.min(0, v));
    m.fuge[i] = 0;
    // kleine Bögen, dazwischen hängen Konsolen
    if (r < 5) (m.h[i] = -1.6 + (cloud(x / 3, y / 3, 0, 8674) - 0.5)), (m.ton[i] = -1.2);
    else if (y < 41) (m.h[i] = r < 7 ? 5 : 3.6 - (korn(x, y) > 0.86 ? 1 : 0)), (m.ton[i] = 0.3 + (cell(Math.floor(x / 16), 1, 0, 8675) - 0.5));
    else if (Math.abs(u) > 5 + (y - 41) * 0.9) (m.h[i] = 4.6 - (y - 41) * 0.5), (m.ton[i] = 0.4);
  });
  const o = m.bild({ ref: 3.2, base: 2.2 });
  raute(o, [8, 24, 40, 56], 15, 4.2, (k) => (k & 1 ? EIS : PINK), ABBEY);
  return o;
}

// ---------------------------------------------------------------- Kirche, innen

/** Wand des Schiffs: 0 = Sockel mit Blendarkaden, 1 = Quader mit Diensten, 2 = Fries unter dem Gewölbe */
function schiff(kind: number): Pix {
  const m = new Meissel([SCHIFF, GOLD]).quader(Meissel.verband(64, 32), 8681 + kind, { rau: 0.85, platten: 5, kante: 2.4, scharten: 1.4, ton: 0.6 });
  const korn = rauschen(8684, 22),
    gross = rauschen(8685, 5, 9),
    flach = bruch(8686, 9);
  m.fahnen(8687 + kind, -0.5, 0, 999, 0.28);
  if (kind === 0) {
    m.alle((x, y, i) => {
      if (y > 56) return;
      const cx = x < 32 ? 16 : 48,
        d = imBogen(x, y, cx, 14, 28);
      if (d <= 0) return;
      const a = Math.atan2(y - 28, x - cx),
        fuge = y < 28 && Math.abs(zig((a / Math.PI) * 7)) > 0.92;
      m.fuge[i] = 0;
      m.h[i] = d < 5 ? [4, 5.6, 5, 2.4, 1.4][Math.floor(d)] - (fuge ? 1.6 : 0) - (korn(x, y) > 0.86 ? 1 : 0) : 0.9 + flach(x, y) * 0.24;
      m.ton[i] = d < 5 ? 0.6 : -0.2 + (cloud(x / 5, y / 8, 0, 8688) > 0.62 ? -0.6 : 0);
      // auf dem Kämpfer sitzt je ein Knauf
      if (d < 4 && Math.abs(y - 29) < 2.4) (m.h[i] = 6.2 - Math.abs(y - 29) * 0.6), (m.ton[i] = 0.8);
    });
    m.riss(20, 30, 1.4, 22, 8689, { tief: 2 });
    m.profil(0, [4.8, 5.6, 4.4, 1.4], { stoff: 1, ton: -0.6, seed: 44 });
    m.profil(56, [4.8, 5.8, 5.4, 4.2, 3.4, 3, 1.6, 0.4], { ton: 0.6, seed: 45 });
    return m.bild({ ref: 3.4, base: 2.65 });
  }
  if (kind === 1) {
    m.riss(36, 34, 1.1, 22, 8690);
    m.riss(54, 7, 2, 16, 8691);
    // der Dienst am linken Rand: ein dreiviertel Rundstab vor einer Kante
    m.feld(0, 0, 9, 64, (x, y, i) => {
      m.fuge[i] = 0;
      if (x > 7.6) return void ((m.h[i] = Math.min(m.h[i], 0.6)), (m.ton[i] -= 0.6));
      let h = 3 + Math.sqrt(Math.max(0, 1 - ((x - 3) / 4.8) ** 2)) * 4.4;
      if (y % 32 > 30.6) h -= 2;
      if (korn(x, y) > 0.86) h -= 1;
      if (gross(x, y) > 0.78) h -= 1.6;
      m.h[i] = h;
      m.ton[i] = 0.8 + (gross(x, y + 20) - 0.5);
    });
    return m.bild({ ref: 3.8, base: 2.4 });
  }
  m.profil(32, [0.4, 1.2, 4.6, 5.6, 4.4, 2, 1.6, 1.8, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1.8, 1.6, 2, 4.6, 5.6, 5, 3.6, 2.4, 1.6, 0.8, 0.3], { ton: 0.4, seed: 46 });
  // zwischen den Steinen Blattwerk, aus dem Grund geholt
  m.feld(0, 38, 64, 16, (x, y, i) => {
    const u = ((x + 64) % 32) - 16,
      v = y - 46;
    const w = Math.abs(Math.abs(u) - 16 + 8);
    const blatt = Math.min(Math.hypot((w - 3) / 3.4, (v - 1.6) / 2), Math.hypot((w - 3) / 3.4, (v + 2) / 2));
    if (blatt < 1) m.h[i] = 2.4 + (1 - blatt * blatt) * 2;
    else if (w < 0.9 && Math.abs(v) < 5) m.h[i] = 3.8;
  });
  const o = m.bild({ ref: 3, base: 2.2 });
  raute(o, [16, 48], 46, 5.6, LILA, GOLD);
  return o;
}

/** Glattes Mauerwerk aus Bruchstein als Untergrund für Bildwerke */
export const bruchgrund = (seed: number): Pix => {
  const m = laeufer(seed);
  return moos(m, m.bild({ base: 2.2 }), seed + 9, 0.05, 40);
};

export const klosterMauern: Fein = {
  [T.BRICK]: () => bruchstein(0),
  [T.BRICK2]: () => bruchstein(1),
  [T.LOWWALL]: () => mauerchen(),
  [T.TRIM]: () => gesims(),
  [T.KH_IVY]: efeu,
  [T.KH_BLIND]: () => zwilling(8541, 0, 52),
  [T.KH_LIT]: () => zwilling(8542, 1, 52),
  [T.KH_STOREY]: () => zwilling(8543, 0, 50),
  [T.KH_STOREY_LIT]: () => zwilling(8544, 2, 50),
  [T.KH_EAVE]: traufe,
  [T.KH_RETAIN]: stuetzmauer,
  [T.KH_BALU]: bruestung,
  [T.KH_CAP]: () => platte(ABBEY, 8611, 4.3, { rand: 5 }),
  [T.KH_RISER]: stirn,
  [T.KH_SOCKEL]: sockel,
  [T.KH_FACE]: () => kirchwand(0),
  [T.KH_FACE2]: () => kirchwand(1),
  [T.KH_LISENE]: lisene,
  [T.KH_FRIES]: fries,
  [T.KH_NAVE]: () => schiff(0),
  [T.KH_NAVE2]: () => schiff(1),
  [T.KH_NAVE3]: () => schiff(2),
};
