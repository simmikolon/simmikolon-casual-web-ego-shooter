// Feine Kacheln des Klosterhofs, dritter Teil: worauf man geht und was darüber hängt – Hofpflaster und Pfützen, Beete aus Graberde, das
// Spiegelbecken, die Gänge und die Terrasse, Marmor und Läufer der Kirche, die Bohlendecke und das Sterngewölbe.
import { emi, hex, Pix, ramp, type Col } from '../../../gfx/pix';
import { clamp, mulberry32 } from '../../../core/util';
import { cell, cloud } from '../../deko/werkzeug';
import { STONE, tileNoise, TURF, WOOD } from '../common';
import { POLISHED, T, WET } from '../ids';
import { ABBEY, GOLD, LILA, platte } from './kloster-mauern';
import { maserung } from './kloster-pfeiler';
import { GEPFLASTERT, platten, spiegel, stufe } from './krypta-boeden';
import { bruch, Meissel, rauschen, zellen, type Hieb } from './meissel';
import { FEIN, type Fein } from './werk';

const PAVE = ramp('#0f1119', '#1c212d', '#2d3544', '#414c5d', '#596678', '#79879d');
export const SLATE = ramp('#10121a', '#1d222e', '#2e3645', '#424d5e', '#5a677a', '#7a889e');
const WASSER = ramp('#04050b', '#070a14', '#0c1120', '#131b30', '#1d2947');
const TUERKIS = ramp('#051217', '#0a2830', '#0f3a45', '#16505d', '#206d7c');
const LILAGRUND = ramp('#0d0719', '#1c1030', '#2a1748', '#3c2264', '#523086');
const ERDREICH = ramp('#0b0910', '#15111b', '#1f1927', '#2b2434', '#3a3145');
const NERO = ramp('#07070f', '#0c0d1a', '#131528', '#1d203a', '#2e3358', '#4a5285');
const HELL = ramp('#17162a', '#252440', '#353457', '#494872', '#64648f', '#8d8fb6');
const STOFF = ramp('#22061c', '#3d0c30', '#5e1445', '#84205c', '#ad3a78');
const NACHTBLAU = ramp('#04050f', '#070919', '#0b0e24', '#111637', '#1a204c');

/** einmal zeichnen, mehrfach verwenden (Pfützen liegen auf dem Pflaster, Beete auf derselben Erde) */
export const einmal = <K,>(f: (k: K) => Pix): ((k: K) => Pix) => {
  const hab = new Map<K, Pix>();
  return (k) => {
    let p = hab.get(k);
    if (!p) hab.set(k, (p = f(k)));
    return p;
  };
};
const kopie = (p: Pix): Pix => {
  const o = new Pix(p.w, p.h);
  o.d.set(p.d);
  return o;
};
const mal = (p: Pix, i: number, r: number, g: number, b: number): Col => hex('#000000') | (clamp(Math.round(p.d[i] * r), 0, 255) << 16) | (clamp(Math.round(p.d[i + 1] * g), 0, 255) << 8) | clamp(Math.round(p.d[i + 2] * b), 0, 255);

/** Ein Halm: dunkler Fuß, helle Spitze; er neigt sich nach a (-1..1) */
export function halm(o: Pix, x: number, y: number, h: number, a: number, k: number, R: Col[] = TURF): void {
  for (let j = 0; j < h; j++) {
    const t = j / h,
      X = Math.round(x + a * t * t * h * 0.7),
      Y = Math.round(y - j);
    if (X < 0 || Y < 0 || X >= FEIN || Y >= FEIN) return;
    o.set(X, Y, R[clamp(Math.floor(k + t * 2.6), 0, 4)]);
  }
}

// ---------------------------------------------------------------- Platten

interface Belag {
  base: number;
  risse?: number;
  /** wie viel in den Fugen wächst (0..1) */
  gras?: number;
  hieb?: Hieb;
  /** wie tief die Risse sind */
  tief?: number;
}

/** Plattenbelag: abgetreten, fleckig, gesprungen; in den Fugen Mörtel, Dreck und totes Gras */
export function belag(n: number, R: Col[], seed: number, o: Belag): Pix {
  const m = new Meissel([R]).quader(platten(n), seed, { ...GEPFLASTERT, rau: 0.5, ton: 0.6, ...o.hieb });
  const blank = rauschen(seed + 21, 5),
    nass = rauschen(seed + 22, 6, 5),
    zehr = rauschen(seed + 23, 15),
    zug = rauschen(8651, 6);
  const rng = mulberry32(seed + 24);
  for (let k = 0; k < (o.risse ?? 1); k++) m.riss(10 + rng() * 44, 8 + rng() * 40, rng() * 6.28, 16 + rng() * 18, seed + 31 + k, { tief: o.tief ?? 2.2 });
  m.alle((x, y, i) => {
    // (das Rauschen verzogen, sonst sieht man sein Raster)
    const X = x + (zug(x, y) - 0.5) * 20,
      Y = y + (zug(y, x) - 0.5) * 20;
    if (blank(X, Y) > 0.62) m.ton[i] += 0.5;
    if (nass(X, Y) * 0.74 + zehr(x, y) * 0.26 > 0.62) m.ton[i] -= 0.8;
  });
  const p = m.bild({ base: o.base });
  if (o.gras) {
    // Moos liegt flach in der Fuge, dazwischen stehen Halme
    const wuchs = rauschen(8652, 7);
    m.alle((x, y, i) => {
      if (m.fuge[i] && wuchs(x, y) > 1 - o.gras! && zehr(x, y) > 0.34) p.set(x, y, TURF[zehr(x + 1, y + 1) > 0.6 ? 2 : zehr(x, y) > 0.5 ? 1 : 0]);
    });
    for (let k = 0; k < 90; k++) {
      const x = 3 + Math.floor(rng() * 58),
        y = 8 + Math.floor(rng() * 54);
      if (m.fuge[m.i(x, y)] && wuchs(x, y) > 1 - o.gras) halm(p, x, y, 4 + rng() * 4, (rng() - 0.5) * 2, rng() * 1.6);
    }
  }
  return p;
}

const hofpflaster = einmal((k: number) => belag(k, PAVE, 8860 + k * 40, { base: k ? 2.6 : 3, risse: k ? 1 : 2, gras: 0.52 }));

interface Lache {
  /** Rauschen ihres Saums: derselbe wie in den groben Kacheln, er passt über die Kachelgrenzen hinweg */
  saum: [number, number];
  /** der Stein, auf dem sie steht; wie nasser Stein und wie der Grund unter Wasser getönt sind (Rot, Grün, Blau) */
  R: Col[];
  stein: [number, number, number];
  tief: [number, number, number];
}
/** Eine Pfütze auf Pflaster: Wasser steht um die Ecken der Kachel, die in `bits` genannt sind (1 = NW, 2 = NO, 4 = SW, 8 = SO) */
export function pfuetze(boden: Pix, bits: number, { saum: [s1, s2], R, stein, tief: grund }: Lache = { saum: [921, 922], R: PAVE, stein: [1, 1.03, 1.14], tief: [0.8, 0.95, 1.28] }): Pix {
  const o = kopie(boden);
  const rim = tileNoise(s1, 5, 5),
    fine = tileNoise(s2, 11, 11),
    zart = rauschen(8653, 26);
  const c = [bits & 1, (bits >> 1) & 1, (bits >> 2) & 1, (bits >> 3) & 1];
  const tief = (x: number, y: number): number => {
    const u = x / FEIN,
      v = y / FEIN;
    if (bits === 15) return 1 + (rim(u, v) - 0.5) * 0.62;
    return (c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[2] * (1 - u) + c[3] * u) * v + (rim(u, v) - 0.5) * 0.62 + (fine(u, v) - 0.5) * 0.16 + (zart(x, y) - 0.5) * 0.05;
  };
  const q = kopie(o);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const w = tief(x + 0.5, y + 0.5),
      i = (y * FEIN + x) * 4;
    if (w < 0.36) continue;
    if (w < 0.5) {
      // der Stein ist nass: je näher am Wasser, desto dunkler
      const k = w > 0.44 ? 0.54 : w > 0.39 ? 0.68 : 0.84;
      o.set(x, y, mal(q, i, k * stein[0], k * stein[1], k * stein[2]));
      continue;
    }
    // unter Wasser verschiebt sich, was man sieht, und versinkt, je tiefer es wird
    const deep = clamp((w - 0.5) * 2.4, 0, 1),
      X = clamp(Math.round(x + (fine(y / FEIN, x / FEIN) - 0.5) * 5 * deep), 0, FEIN - 1),
      j = (y * FEIN + X) * 4,
      k = 0.44 - 0.24 * deep;
    // der Rand des Wassers fängt das Licht, aber nicht überall
    const saum = w < 0.522 && zart(x + 9, y) > 0.36;
    o.set(x, y, saum ? R[zart(x, y + 7) > 0.6 ? 4 : 3] : mal(q, j, k * grund[0], k * grund[1], k * grund[2]));
    o.d[i + 3] = WET;
  }
  return o;
}

// ---------------------------------------------------------------- Graberde und Beete

/** Aufgeworfene Erde mit totem Gras; kind = wie viel Gras noch steht (0..2), dazu verwehte Blütenblätter */
const erde = einmal(([seed, kind]: [number, number]) => {
  const m = new Meissel([ERDREICH, TURF]);
  const n = tileNoise(931, 4, 4),
    f = tileNoise(932, 9, 9),
    scholle = zellen(8661, 9),
    krume = rauschen(8662, 30),
    zug = rauschen(8663, 9);
  m.alle((x, y, i) => {
    const X = x + (zug(x, y) - 0.5) * 11,
      Y = y + (zug(y, x) - 0.5) * 11;
    const g = n(X / FEIN, Y / FEIN) * 0.6 + f(X / FEIN, Y / FEIN) * 0.4 + kind * 0.09 + (krume(x, y) - 0.5) * 0.1;
    const [a, b, id] = scholle(X, Y);
    const gras = g > 0.5;
    // Erdschollen, dazwischen Spalten; wo Gras steht, ist es ein Polster
    m.stoff[i] = gras ? 1 : 0;
    m.h[i] = gras ? 2.4 + (g - 0.5) * 5 + (krume(x, y) > 0.62 ? 0.9 : krume(x, y) < 0.36 ? -0.9 : 0) : 0.8 + Math.min(1.3, (b - a) * 4.6) + (cell(id, 1, 0, 8664) - 0.5) + (krume(x, y) > 0.66 ? 0.8 : krume(x, y) < 0.3 ? -0.9 : 0);
    m.ton[i] = gras ? (krume(y, x) > 0.6 ? 0.5 : -0.3) : (cell(id, 2, 0, 8664) - 0.5) * 1.2;
  });
  const o = m.bild({ base: 1.9, ref: 1.8, k: 1.1 });
  const rng = mulberry32(seed);
  // Büschel: Halme, die aus einem Punkt kommen; ein paar einzelne
  const steht = (x: number, y: number): boolean => m.stoff[m.i(x, y)] === 1;
  for (let k = 0; k < 14 + kind * 16; k++) {
    const x = 5 + Math.floor(rng() * 54),
      y = 11 + Math.floor(rng() * 51);
    if (!steht(x, y) && rng() < 0.7) continue;
    const z = rng() < 0.6 ? 3 + Math.floor(rng() * 3) : 1;
    for (let j = 0; j < z; j++) halm(o, x + j - (z >> 1), y + (j & 1), 4 + rng() * (4 + kind), (j - (z - 1) / 2) * 0.55 + (rng() - 0.5) * 0.7, rng() * 1.5 + 0.4);
  }
  // Steinchen und Blütenblätter, jedes mit seinem Schatten
  for (let k = 0; k < 5; k++) {
    const x = 3 + Math.floor(rng() * 57),
      y = 3 + Math.floor(rng() * 57);
    o.set(x, y, ERDREICH[4]);
    o.set(x + 1, y, STONE[2]);
    o.set(x, y + 1, STONE[1]);
    o.set(x + 1, y + 1, ERDREICH[0]);
  }
  for (let k = 0; k < 5; k++) {
    const x = 3 + Math.floor(rng() * 57),
      y = 3 + Math.floor(rng() * 57),
      s = rng() < 0.5 ? 1 : -1;
    o.set(x, y + 1, ERDREICH[0]);
    o.set(x + s, y + 1, ERDREICH[0]);
    o.set(x, y, STOFF[4]);
    o.set(x + s, y, STOFF[3]);
    o.set(x, y - 1, STOFF[3]);
  }
  return o;
});
const ERDEN: [number, number][] = [[931, 1], [932, 1], [933, 1]];

/** Randsteine auf den genannten Seiten (1 = N, 2 = O, 4 = S, 8 = W), w Punkte breit, alle halbe Kachel eine Fuge */
function randstein(o: Pix, sides: number, w: number, R: Col[], seed: number): Pix {
  if (!sides) return o;
  const m = new Meissel([R]);
  const korn = rauschen(8671, 24),
    flach = bruch(8672, 9),
    kerb = rauschen(8673, 13);
  const drin = new Uint8Array(FEIN * FEIN);
  m.alle((x, y, i) => {
    const D = [sides & 1 ? y : 99, sides & 2 ? FEIN - x : 99, sides & 4 ? FEIN - y : 99, sides & 8 ? x : 99];
    const k = Math.min(...D),
      s = D.indexOf(k);
    const rauh = (kerb(x, y) - 0.5) * 2.2;
    if (k > w + 2 || k > w + 1.4 + rauh * 0.6) return;
    const i0 = i;
    drin[i0] = 1;
    if (k > w - 0.4 + rauh * 0.6) {
      // daneben liegt sein Schatten
      m.h[i] = -1.4;
      m.ton[i] = -1;
      return;
    }
    const l = s % 2 ? y : x,
      n = Math.floor(l / 32),
      fuge = Math.min(l - n * 32, n * 32 + 32 - l);
    const e = Math.min(k + 0.3, w - k + rauh * 0.6, fuge - 0.3);
    m.h[i] = e < 0.7 ? 0.8 : 1.6 + Math.min(1.8, e) + flach(x, y) * 0.14 - (korn(x, y) > 0.86 ? 1 : 0) - (kerb(x + 20, y) > 0.8 && e < 3 ? 1.6 : 0);
    m.ton[i] = (cell(n, s, 0, seed) - 0.5) * 1.3;
  });
  const p = m.bild({ base: 2.5, schatten: 0.6 });
  for (let i = 0; i < FEIN * FEIN; i++) if (drin[i]) o.d.set(p.d.subarray(i * 4, i * 4 + 4), i * 4);
  return o;
}

/** Das Mosaik auf dem Grund des Spiegelbeckens: vier Steinchen je grobem Stein, in der Mitte ein Kranz; Steinchen fehlen */
const mosaik = einmal((_k: 0) => {
  const m = new Meissel([WASSER, TUERKIS, LILAGRUND]);
  const korn = rauschen(8681, 26),
    licht = rauschen(8682, 6);
  m.alle((x, y, i) => {
    const cx = Math.floor(x / 8),
      cy = Math.floor(y / 8),
      u = x - cx * 8,
      v = y - cy * 8,
      id = cell(cx, cy, 0, 8683);
    const d = Math.abs(cx - 3.5) + Math.abs(cy - 3.5);
    m.stoff[i] = d === 3 ? 1 : d === 1 ? 2 : 0;
    // manche Steine sind schräg gebrochen, ein paar fehlen
    const e = Math.min(u, 7.4 - u, v, 7.4 - v),
      spalt = id > 0.84 ? Math.abs(u - v * (id > 0.92 ? 1 : -1) - (id > 0.92 ? 0 : 7.4)) : 9;
    if (e < 0.3 || (id < 0.05 && d > 3)) (m.h[i] = -0.6), (m.stoff[i] = 0);
    else m.h[i] = 1.4 + Math.min(1, e) - (spalt < 0.6 ? 1.6 : 0) - (korn(x, y) > 0.86 ? 0.8 : 0) + (u - 3.7) * (id - 0.5) * 0.3;
    m.ton[i] = (cell(cx, cy, 1, 8683) - 0.5) * 1.5 + (Math.abs(licht(x, y) - 0.5) < 0.035 ? 1 : 0);
  });
  return spiegel(m.bild({ base: 1.15, ref: 2.2 }), WET);
});
const becken = (sides: number): Pix => randstein(kopie(mosaik(0)), sides, 12, ABBEY, 8690 + sides);

// ---------------------------------------------------------------- Kirche

/** Polierter Marmor; `raute` = heller, mit einer Raute aus Messing darin */
function marmor(seed: number, hell: boolean): Pix {
  const m = new Meissel([hell ? HELL : NERO, GOLD]);
  const zug = rauschen(seed, 3),
    a = rauschen(seed + 1, 5),
    b = rauschen(seed + 2, 11),
    wolke = rauschen(seed + 3, 4),
    korn = rauschen(seed + 4, 28);
  m.alle((x, y, i) => {
    const X = x + (zug(x, y) - 0.5) * 22 + (b(x, y) - 0.5) * 5,
      Y = y + (zug(y, x) - 0.5) * 22 + (b(y, x) - 0.5) * 5;
    const e = Math.min(x, y, FEIN - x, FEIN - y);
    // Adern: ein breiter Hof, darin der helle Faden, der abreißt und dünner wird; dazu feine Nebenadern
    const n = Math.abs(a(X, Y) - 0.5),
      f = Math.abs(b(X * 0.9, Y * 0.9) - 0.5);
    let t = (wolke(X, Y) - 0.5) * 2.2;
    if (n < 0.05) t += 0.7;
    if (n < 0.014 + (korn(x, y) - 0.5) * 0.012) t += hell ? 2.2 : 2;
    else if (f < 0.012 && wolke(Y, X) > 0.5) t += 1;
    m.ton[i] = t;
    m.h[i] = e < 0.9 ? 0.8 : e < 1.8 ? 2.4 : 3;
    if (!hell) return;
    const d = Math.abs(x - 32) + Math.abs(y - 32);
    const ring = d > 18.6 && d < 22.8,
      kern = d < 5.4;
    if (ring || kern) {
      // Messing: ein Stück ist herausgebrochen, dort ist die Rille leer
      const fehlt = ring && x > 40 && y > 35 && cloud(x / 4, y / 4, 0, seed + 5) > 0.42;
      m.stoff[i] = fehlt ? 0 : 1;
      m.h[i] = fehlt ? 1.4 : ring ? 3.2 + Math.min(0.8, Math.min(d - 18.6, 22.8 - d)) : 4.2 - d * 0.2;
      m.ton[i] = fehlt ? -1.6 : (korn(x, y) > 0.7 ? -0.7 : 0) - (ring ? 0.3 : -0.3);
    } else if (d > 17.6 && d < 23.8) m.h[i] = 2.2;
  });
  m.riss(hell ? 8 : 12, hell ? 52 : 6, hell ? -0.7 : 0.8, hell ? 18 : 34, seed + 6, { tief: 1.5 });
  return spiegel(m.bild({ base: hell ? 2.05 : 1.6, k: 0.9, schatten: 0.4 }), POLISHED);
}

/** Läufer im Mittelgang, geknüpft; seite: -1 = linker Rand, 1 = rechter Rand. Über die Mitte sind Generationen gegangen */
function laeufer(seite: number): Pix {
  const o = new Pix(FEIN, FEIN);
  const abrieb = rauschen(8701, 5),
    fleck = rauschen(8702, 4),
    faser = rauschen(8703, 30);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    // Knoten: zwei Punkte breit, die Reihen versetzt; jeder hat eine helle und eine dunkle Seite
    const reihe = y >> 1,
      kn = (x + (reihe & 1)) >> 1,
      id = cell(kn & 31, reihe, 0, 8704);
    const an = (x + (reihe & 1)) & 1;
    let i = 1.65 + (an ? 0 : 0.7) + (id - 0.5) * 0.8;
    let R = STOFF;
    const e = seite < 0 ? x : seite > 0 ? FEIN - 1 - x : 99;
    if (e === 99) {
      // Rauten mit gezacktem Rand, darin eine schmalere, in der Mitte ein goldener Stern
      const X = Math.abs(Math.floor(x / 2) * 2 + 1 - 32),
        Y = Math.abs(Math.floor(y / 2) * 2 + 1 - 32),
        d = X + Y;
      if (d > 24 && d < 30.5) i += d > 28.5 || d < 26 ? 1.5 : 2.4;
      else if (d > 19 && d < 21.5) i -= 0.8;
      else if (d < 9) {
        const stern = Math.min(X, Y) < 1.5 ? 9 : 5;
        if (d < stern && d < 4.5) (R = GOLD), (i += 1.3);
        else i += d > 6.5 ? 0.6 : 1.7;
      }
      if (X + Y > 58) i += 0.7;
    } else if (e < 14) {
      // Borte: dunkle Kante, zwei goldene Schnüre, dazwischen ein Zickzack
      const z = Math.abs((((y >> 1) + 32) % 6) - 3);
      if (e < 2 || e > 11) i -= 1.4;
      else if (e === 4 || e === 5 || e === 8 || e === 9) (R = GOLD), (i = 1.6 + ((x + y) % 4 < 2 ? 0.8 : -0.2) + (id - 0.5));
      else if (e === 6 || e === 7) (R = z < 2 ? GOLD : STOFF), (i = z < 2 ? 3.3 : 2.6);
    }
    // abgewetzt: der Flor ist weg, man sieht die Kettfäden
    const w = abrieb(x, y) * 0.7 + faser(x, y) * 0.3;
    if (w > 0.72 && e > 1) i -= (x >> 1) & 1 ? 1.3 : 0.4;
    if (fleck(x, y) * 0.8 + faser(y, x) * 0.2 > 0.7) i -= 0.7;
    o.set(x, y, R[clamp(Math.floor(i), 0, 4)]);
  }
  return o;
}

// ---------------------------------------------------------------- Pflaster mit Rune

/** Schieferplatten, darin eingelassen eine Raute aus Licht: eine gemeißelte Rinne, auf deren Grund es glimmt */
export function runenboden(R: Col[] = SLATE, seed = 8711, base = 2.15): Pix {
  const m = new Meissel([R]).quader(Meissel.verband(32, 32), seed, { ...GEPFLASTERT, rau: 0.5, ton: 0.5 });
  const korn = rauschen(8712, 16);
  m.riss(8, 10, 0.9, 16, 8713);
  m.riss(56, 46, 2.4, 14, 8714);
  m.alle((x, y, i) => {
    const X = Math.abs(x - 32),
      Y = Math.abs(y - 32),
      d = X + Y + (korn(x, y) - 0.5) * 0.9;
    const tief = Math.min(Math.abs(d - 22), Math.abs(d - 5.6) + 0.8),
      zunge = Math.min(X, Y) < 2 && d > 13.4 && d < 19;
    // Rinne, erhabener Grat daneben
    if (Math.abs(d - 22) < 3.4 || d < 7.6 || zunge) (m.h[i] = tief < 3.4 ? -0.6 : 0.4), (m.fuge[i] = 0);
    else if (Math.abs(d - 22) < 4.8) (m.h[i] = 4), (m.ton[i] += 0.5);
    const g = korn(y, x);
    if (Math.abs(d - 22) < 1.7) m.fest[i] = LILA[clamp(Math.floor(2.8 - Math.abs(d - 22) * 0.9 + (g - 0.5) * 1.4), 0, 3)];
    else if (d < 4.6) m.fest[i] = LILA[clamp(Math.floor(3.7 - d * 0.5), 1, 3)];
    else if (zunge && d > 14.6 && d < 18 && Math.min(X, Y) < 1.2) m.fest[i] = LILA[d > 16.4 ? 2 : 1];
  });
  return m.bild({ base });
}

// ---------------------------------------------------------------- Decken

/** Vier Bohlen, verrußt, gerissen, mit Eisennägeln angeschlagen; zwischen ihnen ist es schwarz */
function bohlendecke(): Pix {
  const m = new Meissel([WOOD, ramp('#0b0a10', '#25222e', '#454152', '#6d687c', '#9a95ac')]);
  const holz = [0, 1, 2, 3].map((k) => maserung(8721 + k * 3, true)),
    russ = rauschen(8735, 5, 4),
    wurm = rauschen(8736, 30);
  m.alle((x, y, i) => {
    const k = Math.floor(y / 16),
      v = y - k * 16;
    const [h, t] = holz[k](x, y);
    const welle = (cloud(x / 9, k * 3, 0, 8737) - 0.5) * 1.6;
    m.h[i] = v < 1 + welle * 0.4 ? 1.4 : v > 14.4 + welle ? -1.4 : 2.8 + Math.min(0.8, v - 1, 14 - v) + h - (wurm(x, y) > 0.9 ? 1.4 : 0);
    m.ton[i] = t * 0.8 + (k & 1 ? 0.5 : -0.3) + (russ(x, y) > 0.58 ? -0.9 : 0);
  });
  // Äste, um die sich die Maserung legt
  for (const [ax, ay, r] of [[46, 7, 3], [13, 24, 2.6], [36, 40, 3.2], [55, 57, 2.6]]) m.feld(ax - 6, ay - 5, 12, 10, (x, y, i) => {
    const d = Math.hypot(x - ax, (y - ay) * 1.35);
    if (d < r) (m.h[i] = 2 - (d < 1 ? 1.2 : 0)), (m.ton[i] = -1);
    else if (d < r + 2.4) (m.h[i] = d < r + 1 ? 2.6 : 3.2), (m.ton[i] -= 0.4);
  });
  for (let k = 0; k < 4; k++) m.riss(6 + k * 13, k * 16 + 10, 0.02, 14 + (k & 1) * 10, 8741 + k, { ast: 0, krumm: 0.12, tief: 1.8 });
  // Nägel, zwei je Bohle; aus jedem ist Rost gelaufen
  for (let k = 0; k < 4; k++) for (const nx of [(k & 1 ? 19 : 3) * 2 + 1, (k & 1 ? 11 : 27) * 2 + 1]) {
    const ny = k * 16 + 7;
    m.feld(nx - 4, ny - 3, 9, 7, (x, y, i) => {
      const d = Math.hypot(x - nx, y - ny);
      if (d < 1.5) (m.stoff[i] = 1), (m.h[i] = 4.4 - d * 0.8), (m.ton[i] = -0.2);
      else if (d < 2.4) (m.h[i] -= 1), (m.ton[i] -= 0.8);
    });
  }
  return m.bild({ ref: 3, base: 1.75 });
}

/** Sterngewölbe, ein Joch je Kachel: goldene Rippen über Kreuz, in der Mitte ein leuchtender Schlussstein; in den blauen Kappen Sterne */
function sterngewoelbe(): Pix {
  const m = new Meissel([NACHTBLAU, GOLD]);
  const putz = rauschen(8751, 7),
    korn = rauschen(8752, 26),
    pinsel = rauschen(8753, 22, 6);
  m.alle((x, y, i) => {
    const X = x - 32,
      Y = y - 32,
      r = Math.hypot(X, Y);
    // nächste Diagonale und auf welcher Seite man steht
    const a = (X - Y) * Math.SQRT1_2,
      b = (X + Y) * Math.SQRT1_2,
      d = Math.min(Math.abs(a), Math.abs(b)),
      u = Math.abs(a) < Math.abs(b) ? a : b;
    if (r < 7.6) {
      // Schlussstein: Kranz aus acht Blättern um einen Knauf
      const w = Math.atan2(Y, X);
      m.stoff[i] = 1;
      m.h[i] = r < 3.2 ? 7.4 : r < 4 ? 4 : 5.4 + Math.abs(Math.cos(w * 4)) * 1.4 - (r > 6.8 ? 1.4 : 0);
      m.ton[i] = -0.2;
      if (r < 2.6) m.fest[i] = emi(r < 1.5 ? '#ffe9a8' : '#d99a3c');
    } else if (d < 2.5) {
      // Rippe: Grat zwischen zwei Kehlen, die Vergoldung blättert ab
      m.stoff[i] = putz(y, x) * 0.6 + korn(x, y) * 0.4 > 0.7 ? 0 : 1;
      m.h[i] = 5.6 - Math.abs(u) * 0.9 - (Math.abs(Math.abs(u) - 1.4) < 0.5 ? 0.6 : 0);
      m.ton[i] = m.stoff[i] ? -1.3 : 1.2;
    } else {
      m.h[i] = 1 + Math.min(1.6, (d - 2.5) * 0.3) + (korn(x, y) > 0.88 ? -0.9 : 0);
      m.ton[i] = (pinsel(x, y) > 0.62 ? 0.5 : 0) - (d < 4.6 ? 0.9 : 0) + (putz(x, y) > 0.68 ? -0.8 : 0);
    }
  });
  m.riss(28, 12, 0.2, 13, 8754, { tief: 1.6 });
  m.riss(50, 28, 1.6, 12, 8755, { tief: 1.6 });
  const o = m.bild({ ref: 2.4, base: 1.6, k: 0.9 });
  // Sterne: vier lange, vier kurze Strahlen
  const S = ['#4a3820', '#8a6a34', '#ffe08a'].map((c) => emi(c));
  for (const [x, y, n] of [[33, 11, 3], [11, 31, 3], [53, 35, 3], [31, 54, 3], [40, 5, 1], [6, 40, 1], [58, 24, 1], [22, 58, 1]]) {
    o.set(x, y, S[n > 1 ? 2 : 1]);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 1; k <= n; k++) if (n > 1) o.set(x + dx * k, y + dy * k, S[k === 1 ? 2 : k === 2 ? 1 : 0]);
    if (n > 1) for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) o.set(x + dx, y + dy, S[1]);
  }
  return o;
}

const reihe = (von: number, n: number, f: (k: number) => Pix, ab = 0): Fein => Object.fromEntries(Array.from({ length: n }, (_, k) => [von + k + ab, () => f(k + ab)]));

export const klosterBoeden: Fein = {
  ...reihe(T.KH_PAVE0, 5, hofpflaster),
  ...reihe(T.KH_WET0, 15, (bits) => pfuetze(hofpflaster(1 + (bits % 4)), bits), 1),
  ...reihe(T.KH_BED0, 16, (k) => randstein(kopie(erde(ERDEN[k % 3])), k, 10, STONE, 8720 + k)),
  ...reihe(T.KH_POOL0, 16, becken),
  [T.KH_TURF]: () => erde([934, 0]),
  [T.KH_TURF2]: () => erde([935, 1]),
  [T.KH_TURF3]: () => erde([936, 2]),
  [T.KH_WALK]: () => belag(3, STONE, 8760, { base: 2.8, risse: 2 }),
  [T.KH_WALK2]: () => belag(1, STONE, 8800, { base: 2.35, risse: 3 }),
  [T.KH_TERR]: () => belag(2, ABBEY, 8840, { base: 2.35, risse: 2, gras: 0.3 }),
  [T.KH_TERR2]: () => belag(4, ABBEY, 8880, { base: 2.55, risse: 3, gras: 0.42 }),
  [T.KH_DAIS]: () => platte(ABBEY, 8920, 3.4, { risse: 2 }),
  [T.KH_STEP]: () => stufe(ABBEY),
  [T.KH_MARBLE]: () => marmor(8930, false),
  [T.KH_MARBLE2]: () => marmor(8940, true),
  [T.KH_RUG]: () => laeufer(0),
  [T.KH_RUG_L]: () => laeufer(-1),
  [T.KH_RUG_R]: () => laeufer(1),
  [T.RUNEFLOOR]: () => runenboden(),
  [T.CEIL]: bohlendecke,
  [T.KH_VAULT]: sterngewoelbe,
};
