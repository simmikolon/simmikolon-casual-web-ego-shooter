// Feine Kacheln der Nebelklamm, erster Teil: der Fels – nass und grau in der Schlucht, schwarz und verbrannt um die Esse. Er liegt in Bänken:
// jede springt nach unten hin vor und wirft ihren Schatten auf die nächste, Klüfte teilen sie in Blöcke. Am Rand jeder Kachel laufen Bänke und
// Bruchflächen nach demselben Rauschen, in der Mitte nach dem eigenen: so stoßen alle Felskacheln in jeder Reihenfolge ohne Naht aneinander.
import { emi, hex, Pix, ramp, type Col } from '../../../gfx/pix';
import { clamp, mulberry32 } from '../../../core/util';
import { cell, cloud } from '../../deko/werkzeug';
import { AQUA, ASHES, CYAN, FOAM, VIOLET } from '../common';
import { T } from '../ids';
import { GLUTROCK, KLROCK } from '../klamm';
import { Meissel, rauschen, zellen, ZEICHEN } from './meissel';
import { dunkler, FEIN, schein, type Fein } from './werk';

/** Moos der Klamm: satt, aber nicht grell */
export const KLAMMOOS = ramp('#0c2017', '#143421', '#205030', '#357341', '#5f9f58');
const HUT = ramp('#1f2f34', '#33484e', '#526a6f', '#7d9799', '#a9c0bf');
export const SPOREN = ['#0b4a50', '#148a80', '#2fd2bd', '#a8fff0'].map((c) => emi(c));
const LIMONE = ['#24480c', '#5a9c16', '#a2e63c', '#e4ffb0'].map((c) => emi(c));
export const AMETHYST = ['#36186e', '#6d34bc', '#ab6cf4', '#e6ccff'].map((c) => emi(c));
const EISLICHT = [emi('#0f5a74'), emi('#1f9ec0'), CYAN, emi('#9cf6ff')];
const VEILCHEN = [emi('#4a2290'), emi('#7d43d0'), VIOLET, emi('#e6c8ff')];

/** wie weit ein Punkt vom Rand der Kachel weg ist: 0 am Rand, 1 in der Mitte */
export const mitte = (x: number, y: number, w = 13): number => {
  const t = clamp(Math.min(x, FEIN - x, y, FEIN - y) / w, 0, 1);
  return t * t * (3 - 2 * t);
};
/** Rauschen, das am Rand für alle Kacheln gleich ist und innen eigen */
export function randgleich(gemein: number, eigen: number, nx: number, ny = nx): (x: number, y: number) => number {
  const a = rauschen(gemein, nx, ny),
    b = rauschen(eigen, nx, ny);
  return (x, y) => {
    const g = mitte(x, y);
    return g <= 0 ? a(x, y) : g >= 1 ? b(x, y) : a(x, y) * (1 - g) + b(x, y) * g;
  };
}
/** Bruchflächen: gibt [Ton der Fläche -1..1, Abstand zu ihrer Kante in Zellen]. Am Rand gleich, innen eigen – umgesprungen wird entlang einer
 *  zackigen Linie, das ist nur eine Bruchkante mehr */
export function flaechen(gemein: number, eigen: number, n: number, ny = n): (x: number, y: number) => [number, number] {
  const a = zellen(gemein, n, ny),
    b = zellen(eigen, n, ny),
    z = rauschen(gemein + 1, 11);
  return (x, y) => {
    const innen = mitte(x, y) + (z(x, y) - 0.5) * 0.5 > 0.5,
      [p, q, k, dx, dy] = innen ? b(x, y) : a(x, y);
    const s = innen ? eigen : gemein;
    // jede Fläche hat ihre Neigung: eine Seite heller, eine dunkler
    return [(cell(k, 1, 0, s) - 0.5) * 2 - (dx * (cell(k, 2, 0, s) - 0.2) + dy * (cell(k, 3, 0, s) - 0.1)) * 0.9, q - p];
  };
}

/** Zeilen, an denen die Bänke am Rand der Kachel enden */
const BANK = [0, 19, 43, 64];

export interface Fels {
  m: Meissel;
  /** 1 = auf der Oberseite eines Simses */
  sims: Float32Array;
}
/** Gewachsener Fels; schroff = wie hart die Bruchflächen gegeneinander stehen */
export function fels(seed: number, R: Col[][], schroff = 1): Fels {
  const m = new Meissel(R),
    sims = new Float32Array(FEIN * FEIN);
  const welle = randgleich(8901, seed + 1, 3, 4),
    fein = randgleich(8902, seed + 2, 12, 10),
    gross = flaechen(8903, seed + 3, 4, 6),
    klein = flaechen(8905, seed + 4, 9, 12),
    korn = randgleich(8907, seed + 5, 26),
    fleck = randgleich(8908, seed + 6, 5, 6);
  const rng = mulberry32(seed + 7);
  // Klüfte je Bank, nie am Rand der Kachel; die Blöcke am Rand sehen darum überall gleich aus
  const kluft = [0, 1, 2].map(() => {
    const n = 1 + Math.floor(rng() * 1.9),
      o: { x: number; s: number }[] = [];
    for (let k = 0; k < n; k++) o.push({ x: 13 + ((k + 0.25 + rng() * 0.5) / n) * 38, s: (rng() - 0.5) * 0.8 });
    return o;
  });
  m.alle((x, y, i) => {
    const v = (((y + (welle(x, y) - 0.5) * 19 + (fein(x, y) - 0.5) * 3.4) % 64) + 64) % 64;
    const b = v < BANK[1] ? 0 : v < BANK[2] ? 1 : 2,
      dt = v - BANK[b],
      db = BANK[b + 1] - v,
      f = dt / (BANK[b + 1] - BANK[b]);
    // welcher Block?
    let n = 0,
      d = 99;
    for (const q of kluft[b]) {
      const u = x - q.x - (dt - 10) * q.s - (fein(y, x) - 0.5) * 6;
      if (u > 0) n++;
      if (Math.abs(u) < Math.abs(d)) d = u;
    }
    const eigen = n > 0 && n < kluft[b].length,
      z = (k: number): number => (eigen ? cell(b, n, k, seed) : cell(b, 9, k, 8909));
    const [G, g] = gross(x, y),
      [K, k] = klein(x, y);
    // die Bank: erst steil, dann wölbt sie sich vor; darunter liegt die nächste im Schatten
    let h = 2.6 + 2.4 * Math.max(0, (f - 0.45) / 0.55) ** 1.4 + (dt < 2.6 ? -2 : 0) + (db < 1.4 ? -0.6 : 0);
    // Kanten: um die großen Flächen läuft hier und da eine Kerbe, hier und da eine Scharte
    if (g < 0.07 && fein(x, y) > 0.42) h -= 0.9;
    if (k < 0.06 && fein(y, x) > 0.6) h -= 0.6;
    if (korn(x, y) > 0.86) h -= 0.9;
    // Klüfte klaffen mal, mal sind sie nur ein Haarriss; ihre rechte Kante steht hier und da vor
    const breit = 0.5 + fein(x * 0.7, y + 31) * 1.7;
    if (Math.abs(d) < breit) h -= 2.2 * (breit - Math.abs(d)) + 0.5;
    else if (d > 0 && d < 3 && fein(y, x + 17) > 0.52) h += 0.4 * (3 - d);
    m.h[i] = h;
    sims[i] = db < 6 ? 1 - db / 6 : dt < 3 ? 0.35 : 0;
    const schatten = dt < 9 ? (1 - dt / 9) * 2.2 : 0;
    m.ton[i] = (z(2) - 0.5) * 0.8 + (G * 0.95 + K * 0.42) * schroff + (fleck(x, y) > 0.64 ? 0.4 : fleck(x, y) < 0.34 ? -0.4 : 0) - schatten + (db < 6 ? 1 - db / 8 : 0);
  });
  // Nässe und Ruß laufen herab, in allen Kacheln an denselben Stellen
  m.fahnen(8911, -0.5, 0, 999, 0.26);
  return { m, sims };
}

/** Moos in Polstern: auf den Simsen, in den Klüften – und mit `fuss` kriecht es vom Boden herauf */
export function bewuchs(o: Pix, { m, sims }: Fels, seed: number, viel: number, fuss = 0, R: Col[] = KLAMMOOS): Pix {
  const n = randgleich(8921, seed, 8),
    f = randgleich(8922, seed + 1, 27);
  const v = (x: number, y: number): number => n(x, y) * 0.62 + f(x, y) * 0.38;
  m.alle((x, y, i) => {
    if (m.fest[i] >= 0) return;
    const k = v(x, y) + sims[i] * 0.27 + (m.h[i] < 1.2 ? 0.08 : 0) + viel - 0.9 + (fuss ? Math.max(0, (y - 64 + fuss) / fuss) ** 1.6 * 0.42 * Math.min(1, 0.25 + Math.min(x, 64 - x) / 16) : 0);
    if (k <= 0) return;
    // jedes Polster ist oben hell und liegt unten im eigenen Schatten
    const oben = k - (v(x, y - 2) + viel - 0.9) > 0.05 ? 0.8 : 0,
      unten = v(x, y + 2) < v(x, y) - 0.07 ? -0.9 : 0;
    o.set(x, y, R[clamp(Math.floor(0.9 + Math.min(0.3, k) * 5 + oben + unten + (f(x + 9, y) > 0.7 ? 0.9 : 0) - (f(x, y + 7) < 0.36 ? 0.8 : 0)), 0, 4)]);
  });
  return o;
}

const GRAU = 2.45,
  SCHWARZ = 2.2;
export const klammfels = (seed: number, viel: number, fuss = 0): Pix => {
  const F = fels(seed, [KLROCK]);
  return bewuchs(F.m.bild({ base: GRAU }), F, seed + 40, viel, fuss);
};
export const glutfels = (seed: number, russ: number): Pix => {
  const F = fels(seed, [GLUTROCK], 1.35);
  if (russ) F.m.riss(20, 8, 1.3, 30, seed + 20, { ast: 0.14 }).length;
  if (russ) F.m.fahnen(seed + 21, -0.5, 0, 999, 0.3);
  return F.m.bild({ base: SCHWARZ + russ * 0.1 });
};

// ---------------------------------------------------------------- Kronen

/** Felskrone unter freiem Himmel: ein Polster liegt auf der Kante, Gras und Wurzeln hängen darüber herab */
function krone(): Pix {
  const F = fels(9001, [KLROCK]);
  const o = bewuchs(F.m.bild({ base: GRAU }), F, 9041, 0.1);
  const rng = mulberry32(9002),
    saum = rauschen(9003, 9, 1),
    f = rauschen(9004, 26);
  // Wurzeln: dünn, verdreht, tot
  const WURZEL = ramp('#0a0a0a', '#191715', '#2c2723', '#403831');
  for (let k = 0; k < 7; k++) {
    let x = rng() * 64;
    const L = 16 + rng() * 26,
      a = (rng() - 0.5) * 0.3;
    for (let y = 2; y < L; y += 0.7) {
      x += a + (cloud(y / 3, k, 0, 9005) - 0.5) * 0.9;
      const X = ((Math.floor(x) % 64) + 64) % 64,
        dick = y < L * 0.5;
      o.set(X, y, WURZEL[y > L - 5 ? 1 : 3]);
      if (dick) o.set((X + 1) % 64, y, WURZEL[1]);
      dunkler(o, (X + 2) % 64, Math.floor(y) + 1, 0.7);
    }
  }
  // Halme: hinten dunkel, vorn hell; jeder biegt sich am Ende
  for (let reihe = 0; reihe < 3; reihe++) for (let k = 0; k < 44; k++) {
    let x = rng() * 64;
    const L = (reihe === 0 ? 13 : reihe === 1 ? 9 : 6) * (0.5 + rng() * 0.8) * (0.7 + saum(x, 0) * 0.7),
      a = (rng() - 0.5) * 0.36;
    for (let y = 3; y < 3 + L; y++) {
      x += a * ((y - 3) / L);
      o.set(((Math.floor(x) % 64) + 64) % 64, y, KLAMMOOS[clamp(reihe + (y < 3 + L * 0.4 ? 1 : 0), 0, 3)]);
    }
  }
  // das Polster selbst
  for (let x = 0; x < 64; x++) {
    const d = 3 + saum(x, 0) * 4.4;
    for (let y = 0; y < d; y++) o.set(x, y, KLAMMOOS[clamp(Math.floor(3.3 - (y / d) * 1.8 + (f(x, y) - 0.5) * 3), 1, 4)]);
  }
  return o;
}
/** ... über der Glut wächst nichts: Asche liegt in Wächten auf der Kante und rinnt durch die Klüfte */
function aschekrone(): Pix {
  const F = fels(9011, [GLUTROCK], 1.35);
  const o = F.m.bild({ base: SCHWARZ });
  const saum = rauschen(9012, 7, 1),
    f = rauschen(9013, 24),
    rng = mulberry32(9014);
  const A = [...ramp('#2a2224', '#3a2f31'), ...ASHES];
  for (let k = 0; k < 11; k++) {
    let x = rng() * 64;
    const L = 10 + rng() * 26,
      w = 1 + rng() * 2;
    for (let y = 2; y < L; y++) {
      x += (cloud(y / 4, k, 0, 9015) - 0.5) * 0.8;
      for (let u = 0; u < w * (1 - y / L) + 0.6; u++) {
        const X = ((Math.floor(x + u) % 64) + 64) % 64;
        if (f(X, y) > 0.36 + (y / L) * 0.2) o.set(X, y, A[f(X, y) > 0.62 && y < L * 0.6 ? 2 : u ? 0 : 1]);
      }
    }
  }
  for (let x = 0; x < 64; x++) {
    const d = 2 + saum(x, 0) * 6;
    for (let y = 0; y < d; y++) o.set(x, y, A[clamp(Math.floor(4.3 - (y / d) * 3.2 + (f(x, y) - 0.5) * 2), 0, 4)]);
    dunkler(o, x, Math.ceil(d), 0.62);
  }
  return o;
}

// ---------------------------------------------------------------- was im Fels steckt

/** Rinnsale: ein dünner Film läuft über den schwarzen Fels, in ihm ein paar Fäden, die auf den Simsen zerstäuben und versetzt weiterlaufen */
function rinnsal(): Pix {
  const F = fels(9021, [KLROCK]);
  const LAUF = [{ x: 14, w: 5.4 }, { x: 35, w: 3 }, { x: 51, w: 4 }];
  const rand = rauschen(9022, 9, 7),
    faden = rauschen(9023, 30, 4),
    glanz = rauschen(9024, 32, 13);
  // oben und unten kommt jeder Lauf an derselben Stelle an
  const mittelpunkt = (k: number, y: number): number => LAUF[k].x + Math.sin((y / 64) * 6.283 + k * 2) * 1.6 + (rand(k * 21, y) - 0.5) * 5;
  F.m.alle((x, y, i) => {
    LAUF.forEach((l, k) => {
      if (Math.abs(x - mittelpunkt(k, y)) < l.w + 3) F.m.ton[i] -= 1;
    });
  });
  const o = bewuchs(F.m.bild({ base: GRAU }), F, 9041, 0.1);
  F.m.alle((x, y, i) => {
    LAUF.forEach((l, k) => {
      const u = (x - mittelpunkt(k, y)) / (l.w * (0.6 + rand(x, y) * 0.8));
      const sims = F.sims[i];
      if (Math.abs(u) > 1) {
        // Gischt neben dem Lauf, wo er aufschlägt
        if (sims > 0.7 && Math.abs(u) < 1.9 && cell(Math.floor(x), Math.floor(y), k, 9025) > 0.72) o.set(x, y, AQUA[3]);
        return;
      }
      const t = faden(x + (rand(x, y) - 0.5) * 4, y) - Math.abs(u) * 0.22;
      if (t < 0.32) return;
      let n = t > 0.62 ? 4 : t > 0.47 ? 3 : t > 0.4 ? 2 : 1;
      if (sims > 0.75) n = Math.min(5, n + 1);
      else if (F.m.h[i] < 1.6) n = Math.max(1, n - 1);
      o.set(x, y, t > 0.6 && glanz(x, y) > 0.74 ? FOAM : AQUA[n]);
    });
  });
  return o;
}

/** Ein Kristall: Spitze in Richtung a, L lang; die linke Fläche hell, die rechte dunkel, die Spitze am hellsten */
function kristall(o: Pix, x: number, y: number, a: number, L: number, r: number, G: Col[]): void {
  const c = Math.cos(a),
    s = Math.sin(a);
  for (let Y = Math.floor(y - L - 2); Y <= y + L + 2; Y++) for (let X = Math.floor(x - L - 2); X <= x + L + 2; X++) {
    const dx = X + 0.5 - x,
      dy = Y + 0.5 - y,
      t = dx * c + dy * s,
      u = -dx * s + dy * c;
    const w = t < L * 0.6 ? r : r * Math.max(0, 1 - (t - L * 0.6) / (L * 0.4));
    if (t < -1 || t > L || Math.abs(u) > w) continue;
    const licht = -s * c >= 0 ? u < 0 : u > 0;
    if (X >= 0 && Y >= 0 && X < 64 && Y < 64) o.set(X, Y, G[t > L * 0.82 ? 3 : Math.abs(u) < 0.6 && r > 2.2 && t > L * 0.3 ? 3 : licht ? 2 : t < L * 0.3 ? 0 : 1]);
  }
}
/** Kristallader: eine Kluft klafft, aus ihr wachsen Drusen; zu den Rändern der Kachel hin schließt sie sich wieder */
function ader(seed: number, G: Col[], y0: number): Pix {
  const F = fels(seed, [KLROCK]);
  const rng = mulberry32(seed + 8);
  const weg: [number, number][] = [];
  let y = y0;
  for (let x = 7; x < 58; x++) {
    y += (rng() - 0.5) * 1.8 + (y0 - y) * 0.05 + 0.1;
    weg.push([x, y]);
    const r = Math.sin(((x - 7) / 51) * Math.PI) * 3.6 + (rng() - 0.5);
    for (let q = -6; q <= 6; q++) {
      const i = F.m.i(x, Math.floor(y + q));
      if (Math.abs(q) < r) (F.m.h[i] = -1.2), (F.m.fest[i] = Math.abs(q) < r * 0.4 ? G[0] : KLROCK[0]);
      else if (Math.abs(q) < r + 1.4) F.m.h[i] += 1.1;
    }
  }
  const o = bewuchs(F.m.bild({ base: GRAU }), F, seed + 40, 0.03);
  for (const [cx, cy] of [weg[13], weg[27], weg[39]]) schein(o, cx, cy, 17, G === SPOREN ? [0.8, 1.35, 1.3] : [1.12, 0.92, 1.45]);
  for (let k = 0; k < 10; k++) {
    const [cx, cy] = weg[Math.floor(6 + ((k + rng() * 0.6) / 10) * 40)],
      auf = rng() < 0.62;
    const mitteK = Math.sin((cx / 64) * Math.PI);
    kristall(o, cx, cy + (auf ? 1.5 : -1), (auf ? -Math.PI / 2 : Math.PI / 2) + (rng() - 0.5) * 1.2, 4 + mitteK * (3 + rng() * 9), 1.3 + mitteK * (0.4 + rng() * 1.7), G);
  }
  return o;
}
/** Glutader im verbrannten Fels */
function glutader(): Pix {
  const F = fels(9051, [GLUTROCK], 1.35);
  F.m.glutriss(8, 24, 0.25, 50, 9052, { heiss: 3.7, ast: 0.16, krumm: 0.8 });
  F.m.glutriss(30, 32, 1.4, 24, 9053, { heiss: 2.5, ast: 0.1 });
  return F.m.bild({ base: SCHWARZ });
}

/** Grob in den Fels gehauene Nische, darin ein Zeichen, das glimmt */
function felsrune(seed: number, n: number, G: Col[]): Pix {
  const F = fels(seed, [KLROCK]);
  const { m } = F;
  const zack = rauschen(seed + 9, 14),
    hieb = rauschen(seed + 10, 24, 12);
  m.alle((x, y, i) => {
    const d = Math.min(x - 17, 47 - x, y - 13, 51 - y) + (zack(x, y) - 0.5) * 3.4;
    if (d <= -1.6) return;
    F.sims[i] = 0;
    if (d < 0) return void (zack(y, x) > 0.4 && (m.h[i] = Math.max(m.h[i], 3.6)));
    // der Grund zeigt noch die Hiebe des Pickels
    m.h[i] = 0.7 + (((x + y * 1.6 + hieb(x, y) * 6) % 6) + 6) % 6 * 0.16;
    m.ton[i] = -0.4;
  });
  m.zeichen(25, 22, ZEICHEN[n], 2.1, G, { r: 1.5, hof: 1.2 });
  m.riss(44, 40, 1, 14, seed + 11);
  const o = bewuchs(m.bild({ base: GRAU }), F, seed + 40, 0.09);
  schein(o, 32, 31, 20, G === EISLICHT ? [0.86, 1.3, 1.36] : [1.12, 0.94, 1.4], (x, y) => x > 17 && x < 47 && y > 13 && y < 51);
  return o;
}

/** Leuchtpilze sitzen wie Konsolen am Fels: fahle Hüte mit Jahresringen, darunter glimmen die Lamellen */
function konsolen(): Pix {
  const F = fels(9071, [KLROCK]);
  const o = bewuchs(F.m.bild({ base: GRAU }), F, 9111, 0.12);
  const P: [number, number, number][] = [[16, 15, 8], [27, 21, 5], [47, 25, 9], [36, 31, 6], [13, 39, 6], [24, 47, 9], [50, 46, 7], [40, 55, 5], [55, 12, 4]];
  for (const [cx, cy, r] of P) {
    schein(o, cx, cy + 3, r * 1.9, [1, 1.2, 0.84]);
    // Schatten an der Wand
    for (let y = 0; y < r + 3; y++) for (let x = -r; x <= r; x++) if (Math.abs(x) < r * (1 - (y / (r + 3)) ** 2)) dunkler(o, cx + x + 1, cy + 2 + y, y < 3 ? 0.6 : 0.8);
  }
  for (const [n, [cx, cy, r]] of P.entries()) {
    const flach = 0.52;
    for (let x = -r; x <= r; x++) {
      const k = Math.sqrt(Math.max(0, 1 - (x / (r + 0.3)) ** 2));
      // Lamellen
      const tief = Math.max(1, Math.round(k * r * 0.34));
      for (let y = 0; y < tief; y++) o.set(cx + x, cy + 1 + y, LIMONE[(x + 40) % 2 ? (y === 0 ? 2 : 1) : y === 0 && Math.abs(x) < r * 0.6 ? 3 : 1]);
      o.set(cx + x, cy + 1 + tief, LIMONE[0]);
      // Hut: Ringe um den Ansatz an der Wand
      const hoch = Math.max(1, Math.round(k * r * flach));
      for (let y = 0; y < hoch; y++) {
        const d = Math.hypot(x, (hoch - y) / flach - r * 0.1) / r,
          ring = Math.sin(d * r * 1.7 + n) > 0.55;
        o.set(cx + x, cy - y, HUT[clamp(Math.floor((y === 0 ? 3.6 : y === hoch - 1 ? 3 : 2) - (x / r) * 1.1 - (ring ? 1 : 0) + (cloud((cx + x) / 1.6, (cy - y) / 1.6, 0, 9072) - 0.5) * 1.4), 0, 4)]);
      }
      o.set(cx + x, cy - hoch, hex('#0b1214'));
    }
  }
  return o;
}

// ---------------------------------------------------------------- Höhlendecke und Findlinge

/** Höhlendecke von unten: Schollen, dazwischen Spalten, und die nassen Stümpfe junger Tropfsteine */
function hoehlendecke(): Pix {
  const m = new Meissel([KLROCK]);
  const gross = zellen(9081, 4),
    klein = zellen(9082, 9),
    korn = rauschen(9083, 26),
    fleck = rauschen(9084, 5),
    w = rauschen(9085, 7);
  m.alle((x, y, i) => {
    const X = x + (w(x, y) - 0.5) * 12,
      Y = y + (w(y, x) - 0.5) * 12;
    const [a, b, k, dx, dy] = gross(X, Y),
      [c, d, q, ex, ey] = klein(X, Y);
    // Schollen hängen verschieden tief; an ihren Rändern klafft es hier und da
    m.h[i] = 2.6 + cell(k, 1, 0, 9081) * 1.6 - (b - a < 0.07 ? 1.6 : 0) - (d - c < 0.06 && w(y, x) > 0.5 ? 0.7 : 0) - (korn(x, y) > 0.86 ? 0.9 : 0);
    m.ton[i] = (cell(k, 2, 0, 9081) - 0.5) * 1.5 - (dx + dy) * 0.7 + (cell(q, 1, 0, 9082) - 0.5) * 0.9 - (ex + ey) * 0.3 + (fleck(x, y) > 0.62 ? 0.4 : fleck(x, y) < 0.36 ? -0.5 : 0);
  });
  m.riss(6, 10, 0.6, 40, 9086, { ast: 0.12 });
  for (const [cx, cy, r, a] of [[17, 41, 6.6, 0.4], [43, 17, 7.6, -0.5], [48, 51, 4.6, 1], [28, 60, 3.4, 0]]) {
    m.feld(cx - 13, cy - 13, 26, 26, (x, y, i) => {
      // länglich, zerfurcht; die Spitze sitzt nicht in der Mitte
      const u = (x - cx) * Math.cos(a) + (y - cy) * Math.sin(a),
        v = -(x - cx) * Math.sin(a) + (y - cy) * Math.cos(a),
        q = Math.hypot(u, v * 1.35) + (w(x * 1.7, y * 1.7) - 0.5) * 3.4,
        s = Math.hypot(x - cx + 1.2, y - cy + 1.2);
      if (q < r) {
        m.h[i] = 3.2 + (1 - q / r) * 2.6 - (Math.sin(Math.atan2(v, u) * 7) > 0.6 && s > 2 ? 0.8 : 0);
        m.ton[i] = -0.2 + (s < 1.7 ? 1.5 : 0) - (q > r * 0.7 ? 0.5 : 0);
      } else if (q < r + 1.4) (m.h[i] -= 1.4), (m.ton[i] -= 0.4);
    });
  }
  return m.bild({ base: 1.9, ref: 3 });
}

/** Findling, Seite: oben hängt das Moos über, unten kriecht es herauf */
function findling(): Pix {
  const F = fels(9091, [KLROCK]);
  const o = bewuchs(F.m.bild({ base: 2.05 }), F, 9131, 0.1, 20);
  const saum = rauschen(9092, 10, 1),
    f = rauschen(9093, 26);
  for (let x = 0; x < 64; x++) {
    const d = 2 + saum(x, 0) * 8;
    for (let y = 0; y < d; y++) o.set(x, y, KLAMMOOS[clamp(Math.floor(3.8 - (y / d) * 3 + (f(x, y) - 0.5) * 2.6), 0, 4)]);
    dunkler(o, x, Math.ceil(d), 0.62);
  }
  return o;
}

export const klammFels: Fein = {
  [T.KL_ROCK]: () => klammfels(8930, 0.04),
  [T.KL_ROCK2]: () => klammfels(8950, 0.12),
  [T.KL_ROCK_MOSS]: () => klammfels(8970, 0.12, 40),
  [T.KL_ROCK_TOP]: krone,
  [T.KL_ROCK_WET]: rinnsal,
  [T.KL_ROCK_VEIN]: () => ader(9031, SPOREN, 31),
  [T.KL_ROCK_VEIN_V]: () => ader(9036, AMETHYST, 33),
  [T.KL_ROCK_RUNE]: () => felsrune(9061, 0, EISLICHT),
  [T.KL_ROCK_RUNE2]: () => felsrune(9066, 1, VEILCHEN),
  [T.KL_ROCK_FUNGUS]: konsolen,
  [T.KL_GLUTROCK]: () => glutfels(8990, 0),
  [T.KL_GLUTROCK2]: () => glutfels(8995, 1),
  [T.KL_GLUTROCK_VEIN]: glutader,
  [T.KL_GLUTROCK_TOP]: aschekrone,
  [T.KL_CAVE_CEIL]: hoehlendecke,
  [T.KL_BOULDER]: findling,
};
