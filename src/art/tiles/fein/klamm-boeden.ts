// Feine Kacheln der Nebelklamm, zweiter Teil: worauf man geht – Höhlenfels, Moos, Graberde, verbrannte Erde, das Kopfsteinpflaster und die
// Platten der verlassenen Höfe, der Steg. Was gewachsen ist, läuft am Rand jeder Kachel nach demselben Rauschen (klamm-fels.ts, randgleich).
import { emi, Pix, ramp, type Col } from '../../../gfx/pix';
import { clamp, mulberry32 } from '../../../core/util';
import { cell, cloud } from '../../deko/werkzeug';
import { AQUA, BONE, CINDER, FOAM, FORT, HEAT, IRON, TOWN, WOOD } from '../common';
import { SCORCH } from '../hoelle';
import { T } from '../ids';
import { KLROCK } from '../klamm';
import { KLAMMOOS, mitte, randgleich, SPOREN } from './klamm-fels';
import { belag, einmal, halm, runenboden, SLATE } from './kloster-boeden';
import { maserung } from './kloster-pfeiler';
import { pflaster } from './krypta-boeden';
import { Meissel, rauschen } from './meissel';
import { dunkler, FEIN, schein, type Fein } from './werk';

const ERDE = ramp('#0b0908', '#171310', '#262019', '#382e24', '#4d4032', '#665644');
const DUERR = ramp('#10130e', '#1f2519', '#343a24', '#525236', '#746d4a');
const LIMONE = ['#24480c', '#5a9c16', '#a2e63c', '#e4ffb0'].map((c) => emi(c));
const TOWN_DARK = ramp('#12141f', '#212534', '#343a4e', '#4b526a', '#666e88', '#8890a8');
const COB = ramp('#12141d', '#212533', '#353c4d', '#4e5669', '#6b7587', '#8f99ab');
const GASSE = ramp('#090b11', '#131720', '#1e2430', '#2c3442', '#3f4959', '#576577');
const NASS = ramp('#070d18', '#0c1a2a', '#143046', '#285878');
export const FLIESE = ramp('#0b1113', '#141e21', '#1f2d31', '#2e4045', '#41585c', '#5a7478');

// ---------------------------------------------------------------- Fels und Moos

/**
 * Schollen, Polster, Krusten: n × ny Zellen je Kachel. Die am Rand liegen in allen Kacheln gleich, die inneren gehören der eigenen – so passt
 * jede an jede. Gibt [Abstand zur Mitte der Zelle, Abstand zu ihrem Rand, ihren Wurf (für cell), dx, dy], alles in Zellen
 */
function schollen(gemein: number, eigen: number, n: number, ny = n): (x: number, y: number) => [number, number, (k: number) => number, number, number] {
  const eigner = (I: number, J: number): number => (I > 0 && J > 0 && I < n - 1 && J < ny - 1 ? eigen : gemein);
  // wo die Mitten liegen, einmal ausgerechnet
  const P = new Float64Array(n * ny * 2);
  for (let J = 0; J < ny; J++) for (let I = 0; I < n; I++) for (const k of [0, 1]) P[(J * n + I) * 2 + k] = 0.12 + 0.76 * cell(I, J, k + 1, eigner(I, J));
  return (x, y) => {
    const u = (x / FEIN) * n,
      v = (y / FEIN) * ny;
    let a = 9,
      b = 9,
      I0 = 0,
      J0 = 0,
      dx = 0,
      dy = 0;
    for (let j = Math.floor(v) - 1; j <= v + 1; j++) for (let i = Math.floor(u) - 1; i <= u + 1; i++) {
      const I = ((i % n) + n) % n,
        J = ((j % ny) + ny) % ny,
        p = u - i - P[(J * n + I) * 2],
        q = v - j - P[(J * n + I) * 2 + 1],
        d = Math.sqrt(p * p + q * q);
      if (d < a) (b = a), (a = d), (I0 = I), (J0 = J), (dx = p), (dy = q);
      else if (d < b) b = d;
    }
    const s = eigner(I0, J0);
    return [a, b - a, (k) => cell(I0, J0, k + 3, s), dx, dy];
  };
}

/** Buckliger Fels, von Wasser rund gewaschen; hier und da ist eine Schale abgeplatzt */
function grundfels(m: Meissel, seed: number): void {
  const buckel = randgleich(9201, seed + 1, 4),
    welle = randgleich(9202, seed + 2, 9),
    korn = randgleich(9203, seed + 3, 28),
    zug = randgleich(9205, seed + 6, 10),
    schale = schollen(9204, seed + 4, 5);
  m.alle((x, y, i) => {
    const [, rand, k, dx, dy] = schale(x + (zug(x, y) - 0.5) * 9, y + (zug(y, x) - 0.5) * 9);
    const b = buckel(x, y),
      // nur manche Schale steht vor; an ihrem Rand bricht es ab
      vor = k(0) > 0.52 ? Math.min(1, rand * 7) * 0.9 : 0;
    m.h[i] = 2.6 + (b - 0.5) * 7 + (welle(x, y) - 0.5) * 3.6 + vor - (korn(x, y) > 0.86 ? 0.9 : 0);
    m.ton[i] = (k(1) - 0.5) * 1.1 - (dx * (k(2) - 0.2) + dy * (k(3) - 0.1)) * 0.8;
  });
}
/** Steine, jeder mit eigener Wölbung; sie liegen nie auf dem Rand */
function geroell(m: Meissel, seed: number, n: number, wo: (x: number, y: number) => boolean = () => true): void {
  const rng = mulberry32(seed);
  for (let k = 0; k < n; k++) {
    const cx = 6 + rng() * 52,
      cy = 6 + rng() * 52,
      r = 1.3 + rng() ** 2 * 2.6,
      e = 0.7 + rng() * 0.5,
      t = (rng() - 0.4) * 1.4;
    if (!wo(cx, cy)) continue;
    m.feld(cx - r - 1, cy - r - 1, 2 * r + 3, 2 * r + 3, (x, y, i) => {
      const d = Math.hypot((x - cx) * e, y - cy) / r;
      if (d < 1) (m.h[i] += 1 + Math.sqrt(1 - d * d) * r * 0.9), (m.ton[i] = t);
    });
  }
}

/** Höhlenboden; `lachen` = in so vielen Mulden steht Wasser */
function hoehlenboden(seed: number, lachen: number): Pix {
  const m = new Meissel([KLROCK]);
  grundfels(m, seed);
  geroell(m, seed + 11, 11);
  m.riss(14, 20, 0.5, 26, seed + 12, { ast: 0.12 });
  const o0 = lachen ? [[23, 24, 13, 8.4], [43, 45, 11, 7]].slice(0, lachen) : [];
  const saum = rauschen(seed + 13, 9),
    zart = rauschen(seed + 14, 24, 14);
  const nass = (x: number, y: number): number => Math.min(...o0.map(([cx, cy, a, b]) => Math.hypot((x - cx) / a, (y - cy) / b)), 9) + (saum(x, y) - 0.5) * 0.7;
  m.alle((x, y, i) => {
    const d = nass(x, y);
    if (d < 1.35) m.ton[i] -= d < 1.12 ? 1.2 : 0.6;
  });
  const p = m.bild({ base: 2.45, ref: 3 });
  if (lachen) m.alle((x, y) => {
    const d = nass(x, y);
    if (d >= 1) return;
    // am Rand fängt das Wasser Licht, in der Mitte sieht man nichts mehr
    const z = zart(x, y);
    p.set(x, y, d > 0.9 ? AQUA[z > 0.5 ? 3 : 2] : z > 0.76 ? AQUA[4] : z > 0.66 ? AQUA[2] : AQUA[d < 0.5 ? 0 : 1]);
    if (d < 0.8 && z > 0.86) p.set(x, y, FOAM);
  });
  return p;
}

/** Moos über Fels – oder über Erde: Polster an Polster, darin Büschel; mit `licht` stehen winzige Leuchtpilze darin */
export function moosboden(seed: number, viel: number, bueschel: number, licht: Col[] | null = null, { boden = KLROCK, moos = KLAMMOOS, erde = false, base = 2.15 } = {}): Pix {
  const m = new Meissel([boden, moos]);
  if (erde) schollenerde(m, seed);
  else grundfels(m, seed);
  geroell(m, seed + 11, 5);
  const n = randgleich(9211, seed + 21, 4),
    f = randgleich(9212, seed + 22, 11),
    korn = randgleich(9213, seed + 23, 30),
    zug = randgleich(9215, seed + 25, 12),
    satt = randgleich(9216, seed + 26, 3),
    gross = schollen(9214, seed + 24, 6),
    klein = schollen(9217, seed + 27, 12);
  const dicht = (x: number, y: number): number => {
    const g = mitte(x, y);
    return n(x, y) * 0.66 + f(x, y) * 0.34 - (1 - (0.5 * (1 - g) + viel * g));
  };
  m.alle((x, y, i) => {
    const X = x + (zug(x, y) - 0.5) * 7,
      Y = y + (zug(y, x) - 0.5) * 7;
    const [a, rand, k] = gross(X, Y),
      [e, , q] = klein(X, Y);
    // das Moos endet, wo ein Polster endet
    const t = dicht(x, y) + (k(0) - 0.5) * 0.12 - Math.max(0, a - 0.5) * 0.12 + (korn(x, y) - 0.5) * 0.04;
    if (t <= 0) return;
    m.stoff[i] = 1;
    // große, weiche Kissen, darauf kleine; dazwischen ist es dunkel und modrig
    const kissen = Math.sqrt(Math.max(0, 1 - (a / 0.8) ** 2)),
      kuppe = Math.sqrt(Math.max(0, 1 - (e / 0.72) ** 2));
    m.h[i] = m.h[i] * 0.2 + 0.4 + Math.min(1.2, t * 16) + kissen * (2.2 + k(1) * 1.6) + kuppe * 1.1;
    m.ton[i] = (satt(x, y) - 0.52) * 3 + (k(2) - 0.5) * 0.9 + (q(0) - 0.5) * 0.5 - (rand < 0.12 ? 0.6 : 0) + (korn(x, y) > 0.7 ? 0.5 : korn(x, y) < 0.3 ? -0.5 : 0);
  });
  // am Fuß des Polsters liegt sein Schatten auf dem Stein
  m.alle((x, y, i) => {
    if (m.stoff[i]) return;
    for (const [u, v] of [[-1, 0], [0, -1], [-1, -2], [-2, -1]]) if (x + u > 0 && y + v > 0 && m.stoff[m.i(Math.floor(x) + u, Math.floor(y) + v)]) return void (m.ton[i] -= 0.8);
  });
  const o = m.bild({ base, ref: 3.2, k: 1.05 });
  const rng = mulberry32(seed + 31);
  for (let k = 0; k < bueschel; k++) {
    const x = 6 + Math.floor(rng() * 52),
      y = 12 + Math.floor(rng() * 48);
    if (dicht(x, y) < 0) continue;
    dunkler(o, x + 1, y + 1, 0.6);
    dunkler(o, x + 2, y + 1, 0.7);
    for (let j = 0; j < 4; j++) halm(o, x + j - 1, y, 4 + rng() * 4, (j - 1.5) * 0.5 + (rng() - 0.5) * 0.5, 0.6 + rng() * 1.3, moos);
  }
  if (licht) for (let k = 0; k < 6; k++) {
    const x = 6 + Math.floor(rng() * 50),
      y = 8 + Math.floor(rng() * 48),
      g = 1 + Math.floor(rng() * 1.8);
    schein(o, x + 1, y + 1, 7 + g * 2, licht === LIMONE ? [1.05, 1.3, 0.85] : [0.85, 1.2, 1.25]);
    for (let u = -g; u <= g; u++) {
      o.set(x + u, y, licht[Math.abs(u) === g ? 1 : 2]);
      if (Math.abs(u) < g) o.set(x + u, y - 1, licht[u === 0 ? 3 : 2]);
      dunkler(o, x + u + 1, y + 3, 0.5);
    }
    o.set(x, y + 1, licht[1]);
    o.set(x, y + 2, licht[0]);
  }
  return o;
}

// ---------------------------------------------------------------- Erde und Asche

/** Erdschollen, dazwischen Krume */
function schollenerde(m: Meissel, seed: number): void {
  const zug = randgleich(9221, seed + 1, 9),
    hoch = randgleich(9222, seed + 2, 5),
    krume = randgleich(9223, seed + 3, 30),
    scholle = schollen(9224, seed + 4, 8);
  m.alle((x, y, i) => {
    const [a, rand, k] = scholle(x + (zug(x, y) - 0.5) * 9, y + (zug(y, x) - 0.5) * 9);
    m.h[i] = 0.6 + hoch(x, y) * 2.4 + Math.min(1, rand * 4) * (0.8 + k(0) * 0.9) + Math.max(0, 0.6 - a) + (krume(x, y) > 0.7 ? 0.7 : krume(x, y) < 0.28 ? -0.8 : 0);
    m.ton[i] = (k(1) - 0.5) * 1.5 + (hoch(x, y) > 0.6 ? 0.4 : hoch(x, y) < 0.38 ? -0.5 : 0);
  });
}
/** Schwere Graberde: Schollen, Steine, dürres Gras */
export function graberde(seed: number, gras: number): Pix {
  const m = new Meissel([ERDE, FORT]);
  schollenerde(m, seed);
  // Steine aus dem Aushub
  const rng = mulberry32(seed + 11);
  for (let k = 0; k < 5; k++) {
    const cx = 6 + rng() * 52,
      cy = 6 + rng() * 52,
      r = 1.2 + rng() * 1.6;
    m.feld(cx - 5, cy - 5, 10, 10, (x, y, i) => {
      const d = Math.hypot((x - cx) * 0.8, y - cy) / r;
      if (d < 1) (m.stoff[i] = 1), (m.h[i] += 1 + Math.sqrt(1 - d * d) * r), (m.ton[i] = -1.6);
    });
  }
  const o = m.bild({ base: 2.3, ref: 2.9 });
  // Gras in Büscheln, und Würzelchen
  for (let k = 0; k < gras; k++) {
    const x = 6 + Math.floor(rng() * 52),
      y = 12 + Math.floor(rng() * 48),
      z = 2 + Math.floor(rng() * 4);
    for (let j = 0; j < z; j++) halm(o, x + j - (z >> 1), y + (j & 1), 4 + rng() * 6, (j - (z - 1) / 2) * 0.6 + (rng() - 0.5) * 0.8, rng() * 1.6 + 0.3, DUERR);
  }
  for (let k = 0; k < 4; k++) {
    let x = 8 + rng() * 46,
      y = 8 + rng() * 46,
      a = rng() * 6.28;
    for (let s = 0; s < 9; s++) {
      if (x > 1 && x < 62 && y > 1 && y < 61) {
        o.set(x, y, ERDE[s % 4 ? 4 : 5]);
        dunkler(o, Math.floor(x), Math.floor(y) + 1, 0.55);
      }
      a += (rng() - 0.5) * 1.1;
      x += Math.cos(a);
      y += Math.sin(a);
    }
  }
  return o;
}

/** Verbrannte Erde: eine Kruste, in Platten zersprungen; in manchen Sprüngen steht noch Glut (glow = wie oft) */
export function brandboden(seed: number, glow: number): Pix {
  const m = new Meissel([SCORCH, ramp('#1c1514', '#2f2422', '#483a36', '#66544d', '#85716a')]);
  const zug = randgleich(9233, seed + 3, 7),
    wirr = randgleich(9232, seed + 2, 16),
    korn = randgleich(9234, seed + 4, 28),
    buckel = randgleich(9231, seed + 1, 4),
    asche = randgleich(9235, seed + 5, 5),
    klaff = randgleich(9237, seed + 8, 6),
    heiss = rauschen(seed + 6, 3),
    kruste = schollen(9236, seed + 7, 5),
    klein = schollen(9238, seed + 9, 11);
  m.alle((x, y, i) => {
    const X = x + (zug(x, y) - 0.5) * 15 + (wirr(x, y) - 0.5) * 4,
      Y = y + (zug(y, x) - 0.5) * 15 + (wirr(y, x) - 0.5) * 4;
    const [, rand, k, dx, dy] = kruste(X, Y),
      [, naht, q] = klein(X, Y);
    // zwischen den Krusten klafft es, mal weit, mal ist es nur ein Haarriss, mal sind zwei verbacken
    const breit = (klaff(x, y) - 0.36) * 0.62,
      riss = rand < breit;
    m.h[i] = riss ? -0.4 - (breit - rand) * 6 : 2.2 + (buckel(x, y) - 0.5) * 4 + Math.min(1, (rand - breit) * 6) * 1.1 + (dx * (k(0) - 0.5) + dy * (k(1) - 0.5)) * 3 + (q(0) > 0.6 ? Math.min(1, naht * 6) * 0.7 : 0) - (korn(x, y) > 0.84 ? 0.9 : 0);
    m.ton[i] = (k(2) - 0.5) * 1.5 + (q(1) - 0.5) * 0.6;
    // Asche hat sich in die Senken gelegt
    if (!riss && asche(x, y) * 0.62 + korn(x, y) * 0.2 + (1 - buckel(x, y)) * 0.18 > 0.6) (m.stoff[i] = 1), (m.h[i] = m.h[i] * 0.6 + 1), (m.ton[i] = -1.4 + (q(1) - 0.5) * 0.6);
    if (riss && glow) {
      const h = heiss(x, y) * mitte(x, y, 9);
      if (h > 0.8 - glow * 0.75) m.fest[i] = HEAT[clamp(Math.floor((breit - rand) * 26 + (h - 0.8 + glow * 0.75) * 2), 0, 3)];
    }
  });
  if (glow) m.alle((x, y, i) => {
    if (m.fest[i] >= 0) return;
    for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (m.fest[m.i(Math.floor(x) + a, Math.floor(y) + b)] >= 0) return void (m.ton[i] += 0.4);
  });
  return m.bild({ base: 2.2, ref: 2.8 });
}

/** Aschepflaster der Esse; in ein paar Fugen glimmt es noch */
function aschepflaster(n: number, seed: number, glimmen: number): Pix {
  const p = pflaster(n, false, seed, 2.3);
  const rng = mulberry32(seed + 77);
  for (let k = 0; k < glimmen; k++) {
    // eine dunkle Stelle suchen: dort ist eine Fuge
    let x = 0,
      y = 0;
    let gut = false;
    for (let v = 0; v < 200 && !gut; v++) {
      x = 4 + Math.floor(rng() * 56);
      y = 4 + Math.floor(rng() * 56);
      const i = (y * FEIN + x) * 4;
      gut = p.d[i] + p.d[i + 1] + p.d[i + 2] < 66;
    }
    if (!gut) continue;
    schein(p, x, y, 7, [1.7, 1.1, 0.8]);
    for (let s = -3; s <= 3; s++) for (const [a, b] of [[s, 0], [0, s]]) {
      const i = ((y + b) * FEIN + x + a) * 4;
      if (p.d[i] + p.d[i + 1] + p.d[i + 2] < 90) p.set(x + a, y + b, HEAT[Math.abs(s) < 1 ? 2 : Math.abs(s) < 3 ? 1 : 0]);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Pflaster und Platten

interface Kopfstein {
  base: number;
  /** was in den Fugen wächst (0..1); wie nass es ist (0..1) */
  moos?: number;
  nass?: number;
  fehlt?: number;
}
/** Kopfsteinpflaster: runde Steine in Reihen, immer dieselben – aber jeder anders verwittert; mancher fehlt */
function kopfstein(seed: number, R: Col[], o: Kopfstein): Pix {
  const m = new Meissel([R, KLAMMOOS, ERDE]);
  const N = 5,
    zug = rauschen(9241, 12),
    korn = randgleich(9242, seed + 1, 28),
    fleck = randgleich(9243, seed + 2, 6),
    wuchs = randgleich(9244, seed + 3, 7);
  const nass = new Uint8Array(FEIN * FEIN);
  m.alle((x, y, i) => {
    const X = ((x + (zug(x, y) - 0.5) * 3) / FEIN) * N,
      Y = ((y + (zug(y, x) - 0.5) * 3) / FEIN) * 6;
    let a = 9,
      b = 9,
      id = 0,
      drin = false,
      dx = 0,
      dy = 0;
    for (let j = Math.floor(Y) - 1; j <= Math.floor(Y) + 1; j++) for (let k = Math.floor(X) - 1; k <= Math.floor(X) + 1; k++) {
      const J = ((j % 6) + 6) % 6,
        I = ((k % N) + N) % N;
      const px = k + 0.5 + (J & 1 ? 0.5 : 0) + (cell(I, J, 1, 9246) - 0.5) * 0.36,
        py = j + 0.5 + (cell(I, J, 2, 9246) - 0.5) * 0.3;
      const u = X - px,
        v = Y - py,
        d = Math.hypot(u, v * 0.92);
      if (d < a) {
        b = a;
        a = d;
        id = J * N + I;
        drin = J > 0 && J < 5 && I > 0 && I < N - 1 - (J & 1);
        dx = u;
        dy = v;
      } else if (d < b) b = d;
    }
    const s = drin ? seed : 9247,
      e = b - a;
    const fehlt = drin && cell(id, 5, 0, seed) < (o.fehlt ?? 0.05);
    if (e < 0.13 || fehlt) {
      // Fuge: Dreck, Moos – oder Wasser
      m.fuge[i] = 1;
      m.h[i] = 0.4 + (korn(x, y) > 0.6 ? 0.7 : 0);
      m.stoff[i] = o.moos && wuchs(x, y) > 1 - o.moos ? 1 : 2;
      m.ton[i] = m.stoff[i] === 1 ? 0.5 : -0.4;
      if (o.nass && wuchs(y, x) < o.nass) nass[i] = 1;
      return;
    }
    // der Stein: gewölbt, oben von Rädern und Schuhen blank, hier und da ist eine Ecke weg
    m.h[i] = 1.4 + Math.sin(Math.min(1, (e - 0.13) / 0.42) * 1.571) * 2.3 + (cell(id, 1, 0, s) - 0.5) * 1.2 + (dx * (cell(id, 2, 0, s) - 0.5) + dy * (cell(id, 3, 0, s) - 0.5)) * 2 - (korn(x, y) > 0.84 ? 0.9 : 0);
    m.ton[i] = (cell(id, 4, 0, s) - 0.5) * 1.7 + (fleck(x, y) > 0.64 ? 0.4 : fleck(x, y) < 0.36 ? -0.5 : 0);
  });
  const p = m.bild({ base: o.base, ref: 3.4 });
  if (o.nass) m.alle((x, y, i) => {
    if (nass[i]) p.set(x, y, NASS[korn(x, y) > 0.74 ? 3 : korn(x, y) > 0.55 ? 2 : korn(x, y) > 0.36 ? 1 : 0]);
    // nasse Kuppen glänzen
    else if (!m.fuge[i] && m.h[i] > 3.9 && korn(y, x) > 0.76 && wuchs(x, y) < 0.5) p.set(x, y, R[5]);
  });
  return p;
}

/** Knochensplitter, von Schuhen in den Boden getreten */
export function splitter(o: Pix, seed: number, n: number): Pix {
  const rng = mulberry32(seed);
  for (let k = 0; k < n; k++) {
    const x = 4 + rng() * 54,
      y = 4 + rng() * 54,
      a = rng() * 6.28,
      L = 1 + rng() * 5;
    for (let s = 0; s < L; s++) {
      const X = Math.round(x + Math.cos(a) * s),
        Y = Math.round(y + Math.sin(a) * s);
      dunkler(o, X + 1, Y + 1, 0.5);
      if (X < FEIN && Y < FEIN) o.set(X, Y, BONE[s < 1 ? 4 : s > L - 1.4 ? 2 : 3]);
    }
  }
  return o;
}

/** Steg: Bohlen quer zum Weg, glitschig, die Kanten ausgefranst; zwei Eisenbänder halten sie */
function steg(): Pix {
  const m = new Meissel([WOOD, IRON, ramp('#120806', '#26110b', '#432013', '#66331b', '#8a4c2b')]);
  const holz = [0, 1, 2, 3].map((k) => maserung(9261 + k * 3, false)),
    nass = rauschen(9273, 5),
    wurm = rauschen(9274, 30);
  m.alle((x, y, i) => {
    const k = Math.floor(x / 16),
      u = x - k * 16;
    const [h, t] = holz[k](x, y),
      kante = (cloud(y / 5, k * 3, 0, 9275) - 0.5) * 1.8;
    m.h[i] = u < 0.8 + kante * 0.4 || u > 14.6 + kante * 0.6 ? -1.2 : 2.8 + Math.min(0.8, u - 0.8, 15 - u) + h - (wurm(x, y) > 0.9 ? 1.4 : 0);
    m.ton[i] = t * 0.8 + (k & 1 ? 0.4 : -0.3) + (nass(x, y) > 0.6 ? -0.9 : 0);
  });
  for (let k = 0; k < 4; k++) m.riss(k * 16 + 5 + (k & 1) * 4, 10 + k * 6, 1.571, 16 + (k & 1) * 12, 9281 + k, { ast: 0, krumm: 0.12, tief: 1.8 });
  // ein Stück ist herausgebrochen
  m.feld(33, 24, 9, 12, (x, y, i) => void (Math.hypot(x - 33, (y - 30) * 0.8) + (wurm(x, y) - 0.5) * 3 < 5 && ((m.h[i] = -1.4), (m.ton[i] = -1))));
  for (const y0 of [4, 56]) {
    m.feld(0, y0, 64, 4, (x, y, i) => {
      const r = cloud(x / 4, y / 3, 0, 9285);
      m.stoff[i] = r > 0.56 ? 2 : 1;
      m.h[i] = 4.6 - Math.abs(y - y0 - 1.8) * 0.5;
      m.ton[i] = -0.2;
    });
    for (let k = 0; k < 4; k++) m.feld(k * 16 + 5, y0, 5, 5, (x, y, i) => void (Math.hypot(x - k * 16 - 7, y - y0 - 2) < 1.6 && ((m.h[i] = 6), (m.stoff[i] = 1), (m.ton[i] = 0.6))));
  }
  return m.bild({ ref: 3, base: 2.6 });
}

const hof = einmal((k: number) => belag([4, 1, 3][k], SLATE, 9301 + k * 40, { base: 2.05, risse: 2, tief: 1.5, gras: [0.34, 0.5, 0.66][k] }));
const gruftboden = (k: number): Pix => splitter(belag([2, 4, 1][k], FLIESE, 9421 + k * 40, { base: 2.05, risse: 2, tief: 1.6 }), 9541 + k, [2, 7, 14][k]);

export const klammBoeden: Fein = {
  [T.KL_CAVE_FLOOR]: () => hoehlenboden(9341, 0),
  [T.KL_CAVE_FLOOR2]: () => hoehlenboden(9361, 0),
  [T.KL_CAVE_FLOOR3]: () => hoehlenboden(9381, 2),
  [T.KL_MOSS_FLOOR]: () => moosboden(9601, 0.3, 6),
  [T.KL_MOSS_FLOOR2]: () => moosboden(9641, 0.52, 9),
  [T.KL_MOSS_FLOOR3]: () => moosboden(9681, 0.72, 14),
  [T.KL_SHROOM_FLOOR]: () => moosboden(9721, 0.56, 8, LIMONE),
  [T.KL_SHROOM_FLOOR2]: () => moosboden(9761, 0.46, 8, SPOREN),
  [T.KL_BOULDER_TOP]: () => moosboden(9801, 0.64, 12),
  [T.KL_EARTH]: () => graberde(9841, 5),
  [T.KL_EARTH2]: () => graberde(9861, 13),
  [T.ASH]: () => aschepflaster(2, 9881, 0),
  [T.ASH2]: () => aschepflaster(4, 9891, 0),
  [T.ASH3]: () => aschepflaster(0, 9901, 5),
  [T.HELL_ASH]: () => brandboden(9911, 0.06),
  [T.HELL_ASH2]: () => brandboden(9921, 0),
  [T.HELL_ASH3]: () => brandboden(9931, 0.44),
  [T.ASH_RUNE]: () => runenboden(CINDER, 9941, 2),
  [T.TOWN_RUNE]: () => runenboden(TOWN_DARK, 9951, 1.75),
  [T.FLOOR]: () => hof(0),
  [T.FLOOR2]: () => hof(1),
  [T.FLOOR3]: () => hof(2),
  [T.OSS_FLOOR]: () => gruftboden(0),
  [T.OSS_FLOOR2]: () => gruftboden(1),
  [T.OSS_FLOOR3]: () => gruftboden(2),
  [T.FLAGS]: () => belag(2, TOWN, 9561, { base: 2.05, risse: 2, tief: 1.6 }),
  [T.FLAGS2]: () => belag(4, TOWN, 9581, { base: 2, risse: 2, tief: 1.6, gras: 0.44 }),
  [T.COBBLE]: () => kopfstein(9961, COB, { base: 2.7 }),
  [T.COBBLE2]: () => kopfstein(9971, COB, { base: 2.65, moos: 0.4 }),
  [T.COBBLE3]: () => kopfstein(9981, COB, { base: 2.6, moos: 0.62, fehlt: 0.2 }),
  [T.ALLEY_FLOOR]: () => kopfstein(9991, GASSE, { base: 2.5, moos: 0.3, nass: 0.36 }),
  [T.ALLEY_FLOOR2]: () => kopfstein(9996, GASSE, { base: 2.5, moos: 0.5, nass: 0.44, fehlt: 0.14 }),
  [T.BRIDGE]: steg,
};
