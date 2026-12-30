// Feine Kacheln der Glutkrypta, erster Teil: die Mauern und was in ihnen steckt – Risse und Zeichen, in denen es glüht, die Fächer der
// Urnenhalle, Blendfenster, die Ufermauer am Glutsee, die Schauseite und die Wände der Königshalle. Fugen, Gesimse und Bögen liegen, wo sie in
// den groben Kacheln liegen (tiles/koenige.ts, tiles/krypta.ts), denn dort passen die Nachbarn an.
import { Pix, hex, ramp, type Col } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { flamme } from '../../deko/licht';
import { Bildwerk, cloud, crack, ID, zig, type Skin, type V3 } from '../../deko/werkzeug';
import { Gebein } from '../../deko/gebein';
import { BASALT, CINDER, CYAN, HEAT, IRON } from '../common';
import { GLUTFLUSS, T } from '../ids';
import { BRASS, KING, KING_WARM } from '../koenige';
import { bruch, Meissel, rauschen, ZEICHEN, type Hieb } from './meissel';
import { glutfall } from './fluss';
import { FEIN, davor, ort, rund, schein, vorn, type Fein } from './werk';

const PITCH = hex('#0a0608');
const GLUT = [HEAT[0], HEAT[1], HEAT[2], HEAT[3], HEAT[4]];
const FEUER = [HEAT[1], HEAT[2], HEAT[3], HEAT[5]];
/** Flämmchen, die nur noch schwelen */
const SCHWELEN = [HEAT[0], HEAT[1], HEAT[2], HEAT[3]];
/** Stein der Königshalle */
const HALLE = ramp('#0f090d', '#1e1318', '#322227', '#4b373a', '#6f5654', '#9a7f77');

/** Lage im Spitzbogen: Punkte bis zu seinem Rand (> 0 = darin). Mitte cx, halbe Breite, Kämpferhöhe ys */
const imBogen = (x: number, y: number, cx: number, half: number, ys: number): number =>
  y >= ys ? half - Math.abs(x - cx) : 2 * half - Math.max(Math.hypot(x - cx + half, y - ys), Math.hypot(x - cx - half, y - ys));

// ---------------------------------------------------------------- Basalt

const LAEUFER: Hieb = { rau: 1.1 };
const laeufer = (seed: number, R: Col[][] = [BASALT]): Meissel => new Meissel(R).quader(Meissel.verband(32, 16), seed, LAEUFER);

/** Basalt der Mauern: grob behauene Läufer, verrußt; kind 0 dazu Ruß am Fuß, 1 zersprungen */
function basalt(kind: number): Pix {
  const m = laeufer(9100 + kind).fahnen(9110 + kind, -0.7);
  if (kind) {
    m.riss(20, 6, 1.2, 30, 9121);
    m.riss(52, 34, 2.1, 22, 9122);
  } else {
    m.riss(41, 30, 1.8, 20, 9123);
    // Asche und Ruß haben sich am Fuß gefangen
    const n = rauschen(9124, 11, 6);
    m.alle((x, y, i) => void (n(x, y) + (y - 62) * 0.02 > 0.56 && (m.ton[i] -= 1)));
  }
  return m.bild({ base: kind ? 1.85 : 2.1 });
}

/** ... mit einem Riss, durch den die Glut dahinter scheint */
function basaltriss(): Pix {
  const m = laeufer(9102).fahnen(9112, -0.7);
  m.riss(12, 40, 1.1, 16, 9131);
  // schmal, fast die ganze Höhe hinab, unten ein Ausläufer
  m.glutriss(35, 3, 1.72, 60, 9133, { heiss: 2.9, ast: 0, krumm: 0.75 });
  m.glutriss(30, 33, 0.5, 17, 9134, { heiss: 1.9, ast: 0 });
  return m.bild();
}

/** Eingelassene Platte mit einem Zeichen, in dem es glüht */
function rune(): Pix {
  const m = laeufer(9104, [BASALT, CINDER]).fahnen(9114, -0.7);
  m.feld(18, 14, 28, 36, (x, y, i) => {
    const d = Math.min(x - 18, 46 - x, y - 14, 50 - y);
    m.stoff[i] = d < 3 ? 0 : 1;
    m.ton[i] = d < 3 ? 0.6 : 0;
    // ein erhabener Rahmen, dann fällt es tief hinein
    m.h[i] = d < 3 ? 4.6 - Math.abs(d - 1.4) * 0.8 : 1.2 + (cloud(x / 5, y / 5, 0, 9141) - 0.5) * 1.6;
  });
  m.riss(38, 47, -1.2, 14, 9142);
  m.zeichen(23.4, 20.4, ZEICHEN[2], 2.85, GLUT, { r: 1.5 });
  return m.bild();
}

// ---------------------------------------------------------------- Urnenhalle

type Urne = (p: Bildwerk, c: V3, g: number) => void;
const TON = ramp('#170d0c', '#2f1c19', '#4f322b', '#734a3c', '#966852', '#b98c72');
const alt = (seed: number): Skin => (t, w) => {
  const n = cloud(w[0] / 4, w[1] / 4, w[2] / 4, seed);
  t.l = t.l * 0.86 + 0.04 + (n > 0.64 ? 0.1 : n < 0.34 ? -0.12 : 0);
  if (cloud(w[0] / 1.6, w[1] / 9, 0, seed + 1) > 0.72) t.l -= 0.2;
  const c = crack(w, seed + 2, 10, 1.4, 0.03);
  if (c > 0) return t.ramp[0];
};
/** gedrehtes Gefäß: Profil in Bildpunkten, Streifen in diesen Höhen, Henkel ab dieser Höhe */
const gefaess = (prof: [number, number][], R: Col[], seed: number, o: { band?: number[]; henkel?: number; knauf?: Col[]; offen?: boolean; rippen?: number } = {}): Urne => (p, c, g) => {
  const S = alt(seed);
  const top = prof[prof.length - 1];
  p.lathe(ID, c, [0, 0, 0], prof, R, { group: g, tex: (t) => {
    if (t.t < 0) return R[0];
    for (const b of o.band ?? []) if (Math.abs(t.y - b) < 0.7) t.l -= 0.26;
      else if (Math.abs(t.y - b - 1.2) < 0.6) t.l += 0.14;
    if (o.rippen && zig(Math.atan2(t.x, t.z) * o.rippen) > 0.55) t.l -= 0.2;
    return S(t, [t.x + c[0], t.y + c[1], t.z], 0) as Col | undefined;
  } });
  if (o.offen) p.orb([c[0], c[1] + top[0] - 0.4, 0], [top[1] - 1, 0.8, top[1] - 1], [PITCH, PITCH], () => PITCH, { group: g + 1 });
  else {
    p.orb([c[0], c[1] + top[0], c[2]], [top[1] + 0.6, 2.2, top[1] + 0.6], o.knauf ?? R, S, { group: g + 1 });
    p.orb([c[0], c[1] + top[0] + 2.8, c[2]], [1.3, 1.5, 1.3], o.knauf ?? R, undefined, { group: g + 2 });
  }
  if (o.henkel) for (const s of [1, -1]) p.path([[c[0] + s * (top[1] - 0.6), c[1] + o.henkel + 3, c[2]], [c[0] + s * 7.4, c[1] + o.henkel + 2.6, c[2]], [c[0] + s * 7.6, c[1] + o.henkel - 3, c[2]], [c[0] + s * 6, c[1] + o.henkel - 5, c[2]]], [1.1, 1.1], R, S, { group: g + 3, step: 4 });
};
const AMPHORE = gefaess([[0, 3.6], [1.4, 4.4], [3, 3.4], [8, 6.2], [12, 6.8], [15.6, 4.6], [17.6, 2.8], [19.4, 2.8]], KING, 301, { band: [8.6, 14.4], henkel: 16 });
const BAUCHIG = gefaess([[0, 4.6], [1.6, 5.4], [3, 4.6], [6, 7.4], [9.6, 8.2], [12.8, 6.6], [14.6, 4.6]], TON, 304, { band: [6.4, 11.4], knauf: BASALT });
const MESSING = gefaess([[0, 4.8], [1.2, 5], [2.4, 2.6], [4.4, 2], [6.4, 5], [10, 6.8], [13.6, 6.4], [15, 5.2]], BRASS, 307, { band: [13], rippen: 7 });
const EISERN = gefaess([[0, 4], [1.4, 4.8], [3, 4], [7, 6.6], [11, 7], [15, 5.4], [17, 5.2]], IRON, 310, { band: [4.6, 10, 15.4], rippen: 5, knauf: BRASS });
/** eine ist geplatzt: die Asche läuft heraus */
const SCHERBEN: Urne = (p, c, g) => {
  const S = alt(313);
  p.lathe(ID, c, [0, 0, 0], [[0, 4.6], [1.6, 5.6], [5, 7.6], [9, 8], [13, 6.8]], TON, { group: g, clip: (x, y) => y < 7.4 + 5 * cloud(x / 3 + 9, 1, 0, 314) + (x < 0 ? 3.4 : -3), tex: (t) => (t.t < 0 ? TON[t.y > 6 ? 1 : 0] : (S(t, [t.x, t.y, t.z], 0) as Col | undefined)) });
  p.orb([c[0] + 1.4, c[1] + 4.4, c[2]], [5.4, 3, 4.6], CINDER, S, { group: g + 1 });
  p.orb([c[0] + 6, c[1] - 0.4, c[2] + 6], [5.6, 2.6, 4], CINDER, S, { group: g + 2 });
  for (const [x, y, a] of [[-8, 1.4, 0.5], [9.4, 2.6, -0.6]]) p.bar([c[0] + x, c[1] + y, 7], [c[0] + x + Math.cos(a) * 3.4, c[1] + y + Math.sin(a) * 2.6, 7], 1.5, 0.9, TON, undefined, { group: g + 3 });
};
/** ... und in einem Fach liegt, wessen Asche keinen Krug bekam */
const KOPF: Urne = (p, c) => new Gebein(p, ramp('#15100e', '#2c211d', '#4d3c33', '#705846', '#92765d', '#b39677'), 1, 316, { dirt: 0.8 }).schaedel([[0.96, 0, -0.26], [0, 1, 0], [0.26, 0, 0.96]], [c[0], c[1] - 1.6, c[2]], 1.9, { gaps: [1, 4, 5], lose: true, hole: [2, 9, 3, 1.5] });

/** Wand der Urnenhalle: vier Fächer mit gemauerten Bögen, in jedem ein Gefäß; `lit` sagt, in welchen die Asche noch glüht */
function urnen(seed: number, lit: number, was: Urne[]): Pix {
  const m = new Meissel([BASALT]);
  m.quader(Meissel.verband(64, 32), seed, { rau: 0.8 });
  const N = [0, 1, 2, 3].map((k) => ({ cx: k & 1 ? 47 : 17, y0: k > 1 ? 34 : 2, hot: !!((lit >> k) & 1) }));
  /** wie weit im Fach (> 0) */
  const fach = (x: number, y: number, n: (typeof N)[0]): number => Math.min(14 - Math.abs(x - n.cx), 28 - (y - n.y0), y >= n.y0 + 10 ? 99 : 14 - Math.hypot(x - n.cx, (y - n.y0 - 11) * 1.2) + 0.6);
  const korn = rauschen(seed + 5, 20);
  m.alle((x, y, i) => {
    for (const n of N) {
      const d = fach(x, y, n);
      if (d > 3) {
        m.h[i] = -4;
        return;
      }
      if (d > -0.4) {
        // Laibung: Keilsteine, zu jedem Fach hin gebrochen
        const a = Math.atan2(y - n.y0 - 12, x - n.cx),
          fuge = y < n.y0 + 12 ? Math.abs(zig((a / Math.PI) * 7)) > 0.86 : Math.floor(y - n.y0) % 8 === 7;
        m.h[i] = fuge ? 1.6 : 4.8 - Math.abs(d - 0.9) * 0.9 + (korn(x, y) > 0.8 ? -1 : 0);
        m.ton[i] = 0.5 + (cell2(Math.floor(a * 2.2), n.cx + n.y0) - 0.5);
        return;
      }
    }
  });
  // Bretter aus Stein, auf denen die Gefäße stehen: vorn abgetreten
  for (const n of N) m.feld(n.cx - 15, n.y0 + 27, 30, 4, (x, y, i) => {
    const e = y - n.y0 - 27;
    m.h[i] = [5.4, 5, 3.6, 0.8][Math.floor(e)] - (korn(x, y * 0.5) > 0.76 && e < 2 ? 1.4 : 0);
    m.ton[i] = 0.3;
  });
  m.fahnen(seed + 8, -0.7);
  const o = m.bild();
  // ---- in den Fächern: Finsternis, hinten eine Ahnung von Mauer; wo Glut liegt, brennt sie die Rückwand an
  for (const n of N) for (let y = n.y0; y < n.y0 + 28; y++) for (let x = n.cx - 14; x < n.cx + 14; x++) {
    if (fach(x + 0.5, y + 0.5, n) <= 3) continue;
    const q = cloud(x / 5, y / 4, 0, seed + 9);
    if (!n.hot) {
      o.set(x, y, q > 0.66 && (y - n.y0) % 9 !== 0 ? BASALT[0] : PITCH);
      continue;
    }
    const t = (y - n.y0 - 4) / 22 + (q - 0.5) * 0.5 - Math.abs(x + 0.5 - n.cx) * 0.012;
    o.set(x, y, t < 0.2 ? PITCH : t < 0.42 ? KING_WARM[0] : t < 0.66 ? KING_WARM[1] : t < 0.86 ? HEAT[0] : HEAT[1]);
  }
  const at = ort(FEIN);
  N.forEach((n, k) => {
    const p = new Bildwerk();
    was[k](p, at(n.cx, n.y0 + 27.4, 0), 10);
    const fig = vorn(p, FEIN, FEIN);
    if (n.hot) {
      // Glut liegt um den Fuß, Flämmchen lecken am Bauch hoch
      for (const [dx, h, ph] of [[-8.6, 9, 1], [-4, 14, 2], [5, 13, 0], [9, 8, 2]]) flamme(o, Math.round(n.cx + dx), n.y0 + 26, h, ph + k, SCHWELEN);
    }
    davor(o, fig, 0, 0, { dx: 2, dy: 1, k: 0.6 });
    if (n.hot) {
      for (let x = n.cx - 11; x < n.cx + 11; x++) {
        const q = cloud(x / 2.2, k * 5, 0, seed + 10),
          h = 1 + Math.round(q * 3.2 - Math.abs(x + 0.5 - n.cx) * 0.06);
        for (let j = 0; j < h; j++) o.set(x, n.y0 + 26 - j, q > 0.62 && j === h - 1 ? HEAT[3] : q > 0.4 ? HEAT[j ? 1 : 2] : j ? HEAT[0] : BASALT[0]);
      }
      schein(o, n.cx, n.y0 + 24, 20, [1.5, 1.06, 0.8]);
    }
  });
  return o;
}
const cell2 = (a: number, b: number): number => cloud(a * 3.7 + 0.5, b * 1.3 + 0.5, 0, 9150);

// ---------------------------------------------------------------- Blendfenster

/** Hoher Blendbogen mit steinernem Maßwerk: vermauert – oder ein Gitter, hinter dem es brennt */
function blende(lit: boolean): Pix {
  const m = laeufer(9106 + (lit ? 1 : 0), [BASALT, IRON]).fahnen(9116, -0.7);
  const cx = 32,
    half = 18,
    ys = 26,
    B = 62;
  const korn = rauschen(9161, 22),
    gross = rauschen(9162, 8),
    flach = bruch(9164, 9);
  const tief = new Uint8Array(FEIN * FEIN);
  m.alle((x, y, i) => {
    const d = Math.min(imBogen(x, y, cx, half + 3, ys), y > ys ? 99 : 99);
    if (d <= 0 || y > B + 1.4) return;
    if (d < 5.4) {
      // zwei Wülste und eine Kehle; im Bogen Keilsteine
      const a = Math.atan2(y - ys, x - cx);
      const fuge = y < ys ? Math.abs(zig((a / Math.PI) * 9)) > 0.88 : Math.floor(y) % 12 === 9;
      m.h[i] = [4.4, 5.2, 4.2, 1.8, 3, 2.2][Math.floor(d)] - (fuge ? 1.8 : 0) - (korn(x, y) > 0.84 ? 1.2 : 0);
      m.ton[i] = 0.3 + (cell2(y < ys ? Math.floor((a / Math.PI) * 9) : Math.floor(y / 12) + 20, x > cx ? 1 : 2) - 0.5) * 1.2;
      return;
    }
    // ---- Maßwerk: zwei Lanzetten, darüber ein Kreis mit drei Blättern
    const l = Math.abs(x - cx),
      lanz = imBogen(l, y, 7.6, 6.2, 36),
      r = Math.hypot(x - cx, y - 19.6);
    const pass = Math.max(...[-1.571, 0.524, 2.618].map((w) => 2.5 - Math.hypot(x - cx - Math.cos(w) * 2.1, y - 19.6 - Math.sin(w) * 2.1)));
    const offen = lanz > 0 ? lanz : pass > 0 ? pass : 0;
    if (offen <= 0) {
      // Stege: ein Rundstab um jede Öffnung, dazwischen glatter Stein, vom Feuchten gefleckt
      const stab = Math.max(1.9 - Math.abs(lanz + 1.5), 1.9 - Math.abs(r - 6.8));
      m.h[i] = 2 + flach(x, y) * 0.16 + Math.max(0, Math.min(1.5, stab * 1.2)) - (korn(x, y) > 0.84 ? 1 : 0);
      m.ton[i] = stab > 0 ? 0.4 : -0.2 + (gross(x, y) > 0.6 ? -0.8 : 0);
      return;
    }
    tief[i] = 1;
    if (!lit) {
      // vermauert mit Bruchstein
      const q = Math.floor(y / 6.4),
        f = Math.abs((((x + (q & 1) * 4) / 8) % 1) - 0.5) > 0.42 || (y / 6.4) % 1 > 0.84;
      m.h[i] = f ? -2.6 : -0.9 + (cloud(x / 3, y / 3, 0, 9163) - 0.5) * 1.2;
      m.ton[i] = -0.4 + (cell2(q, Math.floor((x + (q & 1) * 4) / 8)) - 0.5) * 0.8;
    } else m.h[i] = -4;
  });
  const o = m.bild();
  if (!lit) return o;
  // ---- dahinter das Feuer, davor geschmiedete Stäbe mit Ringen
  for (let y = 0; y < B; y++) for (let x = 0; x < FEIN; x++) {
    if (!tief[y * FEIN + x]) continue;
    const n = cloud(x / 2.6, y / 8, 0, 9165),
      t = (y - 16) / 46 + (n - 0.5) * 0.8;
    o.set(x, y, t < 0.02 ? PITCH : t < 0.16 ? KING_WARM[1] : HEAT[clamp(Math.floor((t - 0.16) * 5.6), 0, 4)]);
  }
  const E = [IRON[3], IRON[1], IRON[0]];
  for (const x of [21, 25, 37, 41]) for (let y = 30; y < B; y++) if (tief[y * FEIN + x]) o.set(x, y, E[1]), tief[y * FEIN + x + 1] && o.set(x + 1, y, E[2]);
  for (const y0 of [41, 53]) for (let x = 0; x < FEIN; x++) for (let k = 0; k < 2; k++) if (tief[(y0 + k) * FEIN + x]) o.set(x, y0 + k, E[k ? 2 : [21, 25, 37, 41].includes(x) ? 0 : 1]);
  // die Laibung fängt den Schein
  schein(o, cx, 54, 30, [1.6, 1.08, 0.8]);
  return o;
}

// ---------------------------------------------------------------- Ufer und Schauseite

/** Stützmauer über der Glut: grobe Quader unter einer Deckplatte, nach unten verkohlt; in den untersten Fugen steht die Glut */
function ufer(): Pix {
  const m = new Meissel([KING, KING_WARM]);
  m.quader(Meissel.verband(32, 32), 9108, { rau: 1.5, fuge: 2, platten: 6, scharten: 2 });
  const n = rauschen(9171, 9, 7),
    f = rauschen(9172, 24);
  m.riss(20, 12, 1.3, 26, 9173);
  m.alle((x, y, i) => {
    const t = (y - 26) / 38 + (n(x, y) - 0.5) * 0.7;
    if (t > 0.12) m.ton[i] -= Math.min(1.6, 0.4 + t * 1.2);
    // angeglüht: der Stein selbst wird warm
    if (t > 0.5) {
      m.stoff[i] = 1;
      m.ton[i] = -0.9 + (t - 0.5) * 1.1;
    }
    const k = (y - 40) / 24 + (n(x + 20, y) - 0.5) * 0.7;
    if (m.h[i] < 1.4 && k > 0.12) m.fest[i] = HEAT[clamp(Math.floor(k * 3.4 + (f(x, y) - 0.5) * 1.6), 0, 3)];
  });
  m.glutriss(47, 40, 1.5, 24, 9175, { heiss: 2.9 });
  m.profil(0, [4.6, 5.2, 5.2, 4.8, 4.4, 4.2, 1.4, 0.4], { ton: 0.9, stoff: 0, seed: 1 });
  m.kerbe(31, 0, 31, 5, 1, -2).kerbe(63.4, 0, 63.4, 5, 1, -2);
  return m.bild({ base: 1.75 });
}

const quaderwand = (seed: number, R: Col[][] = [KING]): Meissel => new Meissel(R).quader(Meissel.verband(64, 32), seed, { rau: 1, platten: 6, kante: 2.4, scharten: 2 });

/** Quader der Schauseite: große Blöcke mit Randschlag, von Regen und Ruß gestreift */
function schauseite(): Pix {
  const m = quaderwand(9181).fahnen(9182, -0.8, 0, 999, 0.4).fahnen(9184, 0.5, 0, 999, 0.3);
  m.riss(38, 5, 1.9, 24, 9185);
  m.riss(50, 38, 1.2, 18, 9186);
  // zwei Löcher, in denen einmal ein Gerüst steckte
  for (const [x0, y0] of [[12, 13], [45, 50]]) m.feld(x0, y0, 5, 5, (x, y, i) => void (m.h[i] = Math.min(m.h[i], Math.hypot(x - x0 - 2.5, y - y0 - 2.5) < 2.2 ? -2 : m.h[i])));
  const n = rauschen(9187, 10, 5);
  m.alle((x, y, i) => void (n(x, y) + (y - 64) * 0.022 > 0.52 && (m.ton[i] -= 1)));
  return m.bild({ base: 1.85 });
}

/** Zwei Lisenen vor der Mauer: Rundstab, Kehle, Rundstab; alle halbe Schritt eine Fuge */
function lisene(): Pix {
  const m = quaderwand(9191);
  const korn = rauschen(9192, 22),
    gross = rauschen(9193, 6, 10);
  for (const x0 of [4, 40]) m.feld(x0 - 2, 0, 24, 64, (x, y, i) => {
    const u = x - x0;
    if (u < 0 || u > 20) {
      m.ton[i] -= 0.5;
      m.h[i] = Math.min(m.h[i], 1.4);
      return;
    }
    const stab = (c: number, r: number): number => (Math.abs(u - c) < r ? Math.sqrt(1 - ((u - c) / r) ** 2) * r : -9);
    let h = 4 + Math.max(stab(4.4, 4.4), stab(16, 4), 1.4 - Math.abs(u - 10) * 0.12);
    if (y % 32 > 30.4) h -= 2.4;
    if (korn(x, y) > 0.85) h -= 1.2;
    if (gross(x, y) > 0.78) h -= 1.8;
    m.h[i] = h;
    m.ton[i] = 0.5 + (gross(x + 30, y) - 0.5) * 1.6;
  });
  m.riss(48, 8, 1.7, 18, 9194);
  m.fahnen(9195, -0.7, 0, 999, 0.3);
  return m.bild({ ref: 4.6 });
}

/** Abschluss der Schauseite: Gesims, ein Band aus Feuerrauten in eisernen Fassungen, Zahnschnitt */
function feuerfries(): Pix {
  const m = quaderwand(9201).fahnen(9202, -0.8, 34, 30, 0.44);
  m.profil(0, [5.4, 6, 6.2, 6, 5, 3.4, 1.2, 1.4, 2.4, 2.8, 2.8, 2.8, 2.8, 2.8, 2.8, 2.8, 2.8, 2.8, 2.4, 2.2, 4.8, 4.6, 3.4, 1.4], { ton: 0.4, seed: 2 });
  // Zahnschnitt: jeder Zahn ein kleiner Quader, einer ist ausgebrochen
  m.feld(0, 24, 64, 12, (x, y, i) => {
    const u = (((x - 9) % 16) + 16) % 16 - 7.5,
      k = Math.floor(((x - 1 + 64) % 64) / 16);
    const d = Math.min(5 - Math.abs(u), 35 - y);
    const fehlt = k === 2 && y > 28 + cloud(x / 2, 3, 0, 9203) * 4;
    m.h[i] = d > 0 && !fehlt ? 2 + Math.min(2.6, d * 1.6) + (cloud(x / 2, y / 2, 0, 9204) > 0.7 ? -0.8 : 0) : -1.6;
    m.ton[i] = d > 0 ? (cell2(k, 77) - 0.5) * 1.2 + 0.2 : -0.6;
  });
  const o = m.bild({ ref: 3.2 });
  raute(o, [8, 24, 40, 56], 14, 5.4, [HEAT[1], HEAT[3], HEAT[4], HEAT[5]], KING);
  return o;
}

/** Geschliffene Steine in Rautenform, gefasst: vier Facetten, die obere linke am hellsten. F = vom dunkelsten zum hellsten */
export function raute(o: Pix, X: number[], cy: number, r: number, F: Col[] | ((k: number) => Col[]), R: Col[]): void {
  X.forEach((cx, k) => {
    const G = typeof F === 'function' ? F(k) : F;
    for (let y = Math.floor(cy - r - 2); y <= cy + r + 2; y++) for (let x = Math.floor(cx - r - 2); x <= cx + r + 2; x++) {
      const u = x + 0.5 - cx,
        v = y + 0.5 - cy,
        d = Math.abs(u) + Math.abs(v);
      if (d > r + 1.8) continue;
      if (d > r + 0.4) o.set(x, y, R[u + v < 0 ? 4 : 1]);
      else if (d > r - 0.7) o.set(x, y, R[0]);
      else o.set(x, y, d < 1.4 ? G[3] : G[u + v < -0.6 ? 2 : u - v > 0.6 && u + v > 0.6 ? 0 : 1]);
    }
  });
}

/** Gesims über den Gewölben (zweimal derselbe Streifen, je nach Höhe sieht man nur einen): zwischen zwei Wülsten Rauten aus Glut und Eis */
function gesims(): Pix {
  const m = new Meissel([BASALT, CINDER]);
  const korn = rauschen(9211, 24, 24);
  for (const y0 of [0, 32]) {
    m.profil(y0, [0.4, 1.4, 5.4, 5.8, 5.6, 5, 4.2, 3.6, 1.6, 0.8], { ton: 0.6, seed: 3 });
    m.profil(y0 + 22, [0.8, 1.6, 4.6, 5, 4.8, 4.2, 3.4, 2.8, 2, 0.4], { ton: 0.5, seed: 4 });
    // das Band dazwischen: ein Flechtwerk aus zwei Strängen, die sich um jeden Stein legen
    m.feld(0, y0 + 10, 64, 12, (x, y, i) => {
      const a = (x / 16) * Math.PI,
        v = y - y0 - 16;
      const s = [Math.sin(a) * 4.4, -Math.sin(a) * 4.4].map((q) => 1.7 - Math.abs(v - q));
      const oben = Math.cos(a) > 0 ? 0 : 1;
      m.stoff[i] = 1;
      m.h[i] = s[oben] > 0 ? 3.4 + Math.min(1.2, s[oben]) : s[1 - oben] > 0 ? 2.6 + Math.min(1, s[1 - oben]) : 0.8;
      m.ton[i] = (s[0] > 0 || s[1] > 0 ? 1 : 0) + (korn(x, y) > 0.8 ? -0.6 : 0);
    });
  }
  m.fahnen(9212, -0.8, 0, 999, 0.3);
  const o = m.bild({ ref: 3.6 });
  const eis = [0x1f8fb0 | 0x1000000, 0x38cfe6 | 0x1000000, CYAN, 0xe8ffff | 0x1000000];
  for (const cy of [16, 48]) raute(o, [8, 24, 40, 56], cy, 3.4, (k) => (k & 1 ? eis : [HEAT[2], HEAT[3], HEAT[4], HEAT[5]]), BASALT);
  return o;
}

// ---------------------------------------------------------------- Königshalle

/** Sockel der Halle: zwei vertiefte Tafeln mit Zeichen aus Messing, oben eine Messingleiste, unten der Fuß */
function hallensockel(): Pix {
  const m = new Meissel([HALLE, BRASS]);
  m.quader(Meissel.verband(64, 32), 9221, { rau: 0.7 });
  for (const cx of [16, 48]) m.feld(cx - 13, 11, 26, 46, (x, y, i) => {
    const d = Math.min(x - cx + 13, cx + 13 - x, y - 11, 57 - y);
    // Rahmen mit Kehle; die Ecken der Tafel sind eingezogen
    const e = Math.min(d, Math.hypot(13 - Math.abs(x - cx), 23 - Math.abs(y - 34)) - 3.6);
    m.h[i] = e < 0 ? 4 : e < 1.4 ? 5 : e < 2.6 ? 4 : e < 3.6 ? 1.8 : 0.9 + (cloud(x / 4, y / 6, 0, 9222) - 0.5) * 1.3;
    m.ton[i] = e < 2.6 ? 0.4 : -0.2;
  });
  m.riss(21, 40, 1.2, 15, 9223);
  m.fahnen(9224, -0.7, 4, 40, 0.4);
  m.profil(0, [4.6, 5.4, 4.4, 1.6], { stoff: 1, ton: 1, seed: 5 });
  m.profil(56, [0.6, 3.6, 5.6, 5.8, 5.2, 4.2, 3.4, 1], { ton: 0.6, seed: 6 });
  const metall = [BRASS[1], BRASS[2], BRASS[3], BRASS[4]];
  m.zeichen(7.6, 23, ZEICHEN[1], 2.8, metall, { r: 1.35, hof: 1.2 });
  m.zeichen(39.6, 22, ZEICHEN[0], 2.8, metall, { r: 1.35, hof: 1.2 });
  return m.bild({ base: 1.8 });
}

/** Hohe Wand der Halle: glatte Quader, am linken Rand ein Pilaster mit Kehlen */
function hallenwand(): Pix {
  const m = new Meissel([HALLE]);
  m.quader(Meissel.verband(64, 32), 9231, { rau: 0.7, platten: 5, kante: 2.4, scharten: 1.6, ton: 0.4 });
  m.riss(34, 34, 1.1, 22, 9232);
  m.riss(52, 8, 2, 16, 9233);
  m.fahnen(9234, -0.8, 0, 999, 0.38);
  const korn = rauschen(9235, 20),
    gross = rauschen(9236, 5, 9);
  m.feld(0, 0, 14, 64, (x, y, i) => {
    if (x > 12) {
      m.h[i] = Math.min(m.h[i], 0.8);
      m.ton[i] -= 0.6;
      return;
    }
    const kehle = Math.max(0, 1.5 - Math.abs(x - 4.6)) + Math.max(0, 1.5 - Math.abs(x - 8.2));
    let h = 5.4 + Math.min(1.6, x * 1.2, (12 - x) * 1.2) - kehle * 1.7;
    if (y % 32 > 30.6) h -= 2;
    if (korn(x, y) > 0.86) h -= 1;
    if (gross(x, y) > 0.76) h -= 1.8;
    m.h[i] = h;
    m.ton[i] = 0.6 + (gross(x, y + 20) - 0.5);
  });
  return m.bild({ ref: 3.6, base: 2.4 });
}

/** Fries unter der Decke (untere Hälfte): Zunge an Zunge, aus einer Rinne voll Glut */
function flammenfries(): Pix {
  const m = new Meissel([HALLE]);
  m.quader(Meissel.verband(64, 32), 9241, { rau: 0.8 });
  m.profil(32, [0.4, 3.6, 5.6, 5.4, 4.2, 1.4], { ton: 0.7, seed: 7 });
  m.feld(0, 38, 64, 18, (x, y, i) => {
    m.h[i] = 0.8 + (rund(x, 4, y / 4, 9242) - 0.5) * 2;
    m.ton[i] = -0.6;
  });
  m.profil(56, [3.8, 5.6, 5.8, 5, 3.8, 3, 1.8, 0.3], { ton: 0.7, seed: 8 });
  const o = m.bild();
  for (let k = 0; k < 8; k++) flamme(o, k * 8 + 4, 54, k & 1 ? 10 : 16, k * 2 + (k >> 2), FEUER);
  for (let x = 0; x < FEIN; x++) {
    const n = rund(x, 2.6, 0, 7103);
    o.set(x, 53, n > 0.5 ? HEAT[4] : HEAT[2]);
    o.set(x, 54, n > 0.34 ? HEAT[3] : HEAT[1]);
    o.set(x, 55, n > 0.6 ? HEAT[2] : HEAT[0]);
  }
  return o;
}

// ---------------------------------------------------------------- der Mund, aus dem die Glut fällt

/** Mauer mit einem Schlitz unter dem Sturz: daraus stürzt die Glut; Steine und Sturz darüber sind geschwärzt und gerissen */
function glutmund(): Pix {
  const m = laeufer(9106).fahnen(9116, -0.8);
  const schlund = (x: number): number => 40 + Math.max(0, Math.abs(x - 32) - 18) * 1.4 + (rund(x, 2.6, 0, 9151) - 0.5) * 2.4;
  m.profil(31, [3.4, 4.8, 5.4, 5.4, 5, 4.2, 3, 1.4, 0.4], { ton: 0.4, stoff: 0, seed: 9152 });
  m.alle((x, y, i) => {
    if (y > schlund(x)) m.h[i] = -4;
    else if (y >= 40) (m.h[i] = -1.6), (m.ton[i] = -1.6);
    // Ruß steigt vom Schlitz auf
    else if (y > 18 && rund(x, 5, y / 8, 9153) > 0.94 - (y - 18) * 0.026) m.ton[i] -= 0.9;
  });
  m.riss(22, 30, -1.7, 14, 9154, { tief: 2.4 });
  m.riss(47, 39, -1.2, 12, 9155, { tief: 2.4 });
  const o = m.bild();
  const fall = glutfall();
  for (let x = 0; x < FEIN; x++) for (let y = 40; y < FEIN; y++) {
    const d = y - schlund(x);
    if (d <= 0) continue;
    if (d < 2.4) {
      o.set(x, y, HEAT[d < 1.2 ? 4 : 6]);
      continue;
    }
    const i = (y * FEIN + x) * 4;
    o.d.set(fall.d.subarray(i, i + 3), i);
    o.d[i + 3] = GLUTFLUSS;
  }
  // die Unterkante des Sturzes glüht mit
  for (let x = 9; x < 55; x++) if (rund(x, 3, 0, 9156) > 0.36) o.set(x, 39, HEAT[rund(x, 3, 0, 9156) > 0.62 ? 1 : 0]);
  return o;
}

/** Glattes Mauerwerk aus Basalt als Untergrund für Bildwerke */
export const basaltgrund = (seed: number): Pix => laeufer(seed).fahnen(seed + 9, -0.7).bild();

export const kryptaMauern: Fein = {
  [T.BASALT]: () => basalt(0),
  [T.BASALT2]: () => basalt(1),
  [T.BASALT_CRACK]: basaltriss,
  [T.EMBER_RUNE]: rune,
  [T.EMBER_TRIM]: gesims,
  [T.FALLMOUTH]: glutmund,
  [T.KR_URNS]: () => urnen(9301, 0, [AMPHORE, BAUCHIG, SCHERBEN, EISERN]),
  [T.KR_URNS2]: () => urnen(9302, 0b0110, [EISERN, MESSING, AMPHORE, BAUCHIG]),
  [T.KR_URNS3]: () => urnen(9303, 0b1000, [KOPF, AMPHORE, MESSING, EISERN]),
  [T.KR_BLIND]: () => blende(false),
  [T.KR_BLIND_LIT]: () => blende(true),
  [T.KR_RETAIN]: ufer,
  [T.KR_FACE]: schauseite,
  [T.KR_LISENE]: lisene,
  [T.KR_FRIES]: feuerfries,
  [T.KR_HALLW]: hallensockel,
  [T.KR_HALLW2]: hallenwand,
  [T.KR_HALLW3]: flammenfries,
};
