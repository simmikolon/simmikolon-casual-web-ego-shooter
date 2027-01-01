// Corvin Tower, Böden und Decken: blanker Marmor, Teppichfliesen, der nasse gelbe Teppich des Archivs, Rasterdecken und ihre Leuchtfelder.
import { Pix, emi, hex, ramp, type Col } from '../../../gfx/pix';
import { mulberry32 } from '../../../core/util';
import { POLISHED, T, WET } from '../ids';
import { flaeche, lache, platte, riss, ton } from './buero-werk';
import { spiegel } from './krypta-boeden';
import { rauschen } from './meissel';
import { type Fein } from './werk';

// ---------------------------------------------------------------- Farben

const MARMOR = ramp('#4c443c', '#786d5f', '#a19481', '#c2b69f', '#d9cfba', '#ece5d5');
const NERO = ramp('#08080c', '#101118', '#191b25', '#262935', '#3a3f4e', '#8a8674');
const GRANIT = ramp('#14161b', '#1e2128', '#2b2f38', '#3b404b', '#525865', '#737a88');
const TEPPICH = ramp('#171c24', '#1f2630', '#29323e', '#33404d', '#3f4e5c', '#4d5e6c');
const GELB = ramp('#3a2e12', '#55441a', '#6f5b24', '#877030', '#9d853e', '#b39b50');
const SAMT = ramp('#0b1512', '#10231d', '#173329', '#1f4436', '#2b5846', '#3d7059');
const GOLDF = ramp('#4a3412', '#7a571c', '#a87c2a', '#d0a341', '#ecc969');
const STAHL = ramp('#15181d', '#242931', '#363d47', '#4c5560', '#68737f', '#8b97a3', '#b3bec8');
const HELL = ramp('#4a4f55', '#6a7077', '#8a9198', '#a8afb5', '#c3c9cd', '#dbdfe1');
const PLATTE = ramp('#3a3d40', '#585b5d', '#777977', '#93948f', '#aaaaa3', '#bebdb4');
const DUNKEL = ramp('#0a0b0e', '#111318', '#191c22', '#23272e', '#30353d');
const EICHE = ramp('#1d120b', '#2f1d11', '#452b18', '#5c3b20', '#744d2b', '#8f6338');

// ---------------------------------------------------------------- Stein, in dem man sich spiegelt

/** Marmor: Platte mit Fuge, darin Adern – wo zwei Rauschfelder sich kreuzen */
function marmor(R: Col[], seed: number, grund: number, ader: number): Pix {
  const a = rauschen(seed, 4),
    b = rauschen(seed + 1, 9),
    c = rauschen(seed + 2, 3);
  return flaeche(R, (x, y) => {
    if (x === 63 || y === 63) return 0.02;
    if (x === 0 || y === 0) return grund + 0.1;
    const v = Math.abs(a(x + b(x, y) * 14, y + c(x, y) * 20) - 0.5);
    const w = Math.abs(c(x + 20 + b(y, x) * 18, y) - 0.52);
    let t = grund + (b(x, y) - 0.5) * 0.16;
    if (v < 0.022) t += ader;
    else if (v < 0.06) t += ader * 0.4;
    if (w < 0.012) t += ader * 0.75;
    return t;
  });
}

const granit = (): Pix => {
  const rng = mulberry32(21);
  const p = flaeche(GRANIT, (x, y) => (x === 63 || y === 63 ? 0 : x === 0 || y === 0 ? 0.6 : 0.34 + (rng() - 0.5) * 0.36));
  return p;
};

const marmorBlut = (): Pix => {
  const p = marmor(MARMOR, 11, 0.78, -0.36);
  lache(p, 30, 34, 26, 90);
  riss(p, 8, 50, 50, 4, MARMOR[0]);
  riss(p, 40, 4, 40, 7, MARMOR[0]);
  return p;
};

/** Parkett: Stäbe im Fischgrät, die halbe Kachel versetzt */
function parkett(): Pix {
  const n = rauschen(33, 30, 30);
  const p = new Pix(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    // vier Zacken je Kachel, jeder Stab acht Punkte breit
    const halb = Math.floor(x / 16) & 1,
      u = halb ? 15 - (x % 16) : x % 16,
      v = (y + u) % 64,
      stab = Math.floor(v / 8) + Math.floor(x / 16) * 9;
    const rand = v % 8 === 7 || x % 16 === 15;
    const hell = ((stab * 37) % 11) / 11;
    p.set(x, y, ton(EICHE, rand ? 0.08 : 0.34 + hell * 0.34 + (n(x * 0.5, y * 2) - 0.5) * 0.25 + (v % 8 === 0 ? 0.12 : 0), x, y));
  }
  return p;
}

// ---------------------------------------------------------------- Teppich

/** Schlingenware: jeder Punkt eine Masche, in Bahnen gestreift; `fliese` = mit Stoßkante */
function teppich(R: Col[], seed: number, o: { mitte?: number; streif?: number; fliese?: boolean; fleck?: number } = {}): Pix {
  const rng = mulberry32(seed),
    wolke = rauschen(seed + 3, 5),
    zeile = Array.from({ length: 64 }, () => rng());
  return flaeche(R, (x, y) => {
    let t = (o.mitte ?? 0.45) + (rng() - 0.5) * 0.42 + (wolke(x, y) - 0.5) * 0.22 + (zeile[x] - 0.5) * (o.streif ?? 0.12);
    if (o.fliese && (x === 63 || y === 63)) t -= 0.3;
    if (o.fleck) {
      const d = wolke(x + 9, y + 31);
      if (d > 0.55) t -= o.fleck * (d > 0.62 ? 1 : 0.5);
    }
    return t;
  });
}

const teppichBlut = (): Pix => {
  const p = teppich(TEPPICH, 41, { fliese: true });
  lache(p, 32, 30, 28, 52);
  return p;
};

/** Der Läufer der Chefetage: grüner Samt, darin ein goldenes Netz aus Rauten und Sechsecken */
function laeufer(kante: boolean): Pix {
  const p = teppich(SAMT, 61, { mitte: 0.42, streif: 0.05 });
  const gold = (x: number, y: number, t: number): void => p.set(x & 63, y & 63, ton(GOLDF, t, x, y));
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const X = Math.abs((x % 32) - 16),
      Y = Math.abs((y % 32) - 16);
    const d = X + Y;
    if (d === 15 || d === 16) gold(x, y, 0.42);
    else if (d === 6) gold(x, y, 0.3);
    else if (d < 3) gold(x, y, 0.62);
  }
  if (kante) for (let y = 0; y < 64; y++) for (const x of [0, 1, 2, 5, 58, 61, 62, 63]) gold(x, y, x === 1 || x === 62 ? 0.75 : 0.4);
  return p;
}

// ---------------------------------------------------------------- Doppelboden, Fliesen, Beton

function doppel(gitter: boolean): Pix {
  const p = new Pix(64, 64);
  const k = rauschen(71, 24);
  platte(p, 0, 0, 64, 64, STAHL, gitter ? 0.36 : 0.4, k);
  if (gitter) {
    for (let y = 6; y < 58; y += 6) for (let x = 6; x < 58; x += 8) {
      p.rect(x, y, 5, 3, 0x04070a);
      p.rect(x, y + 2, 5, 1, emi('#0c5f86'));
    }
  } else {
    for (const [x, y] of [[4, 4], [57, 4], [4, 57], [57, 57]]) p.rect(x, y, 3, 3, STAHL[1]), p.set(x, y, STAHL[6]);
    for (let i = 0; i < 120; i++) p.set((i * 37) % 60 + 2, (i * 53) % 60 + 2, STAHL[i & 1 ? 3 : 2]);
  }
  return p;
}

function fliesen(seed: number, blut: boolean): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(64, 64);
  p.rect(0, 0, 64, 64, HELL[0]);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) platte(p, i * 16, j * 16, 15, 15, HELL, 0.62 + (rng() - 0.5) * 0.16);
  if (blut) {
    lache(p, 34, 28, 24, 87);
    riss(p, 20, 20, 30, 3, HELL[0]);
  }
  return p;
}

function beton(nass: boolean): Pix {
  const a = rauschen(81, 5),
    b = rauschen(82, 22);
  const p = flaeche(PLATTE, (x, y) => 0.24 + (a(x, y) - 0.5) * 0.4 + (b(x, y) - 0.5) * 0.28);
  riss(p, 10, 12, 44, 9, PLATTE[0]);
  if (nass) for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (a(x + 11, y + 5) > 0.52) {
    const i = (y * 64 + x) * 4;
    for (let c = 0; c < 3; c++) p.d[i + c] = Math.round(p.d[i + c] * (c === 2 ? 0.55 : 0.42));
    p.d[i + 3] = WET;
  }
  return p;
}

const schwelle = (): Pix => {
  const p = flaeche(STAHL, (x, y) => (y % 8 === 0 ? 0.75 : y % 8 === 7 ? 0.15 : 0.45 + ((x * 7) % 5) * 0.02));
  for (let x = 0; x < 64; x++) for (let y = 26; y < 38; y++) p.set(x, y, (x + y) % 16 < 8 ? 0xb58a1e : 0x17161a);
  return p;
};

const kabine = (): Pix => {
  const p = marmor(NERO, 91, 0.34, 0.5);
  for (let i = 0; i < 64; i++) for (const k of [4, 59]) p.set(i, k, GOLDF[3]), p.set(k, i, GOLDF[3]);
  return spiegel(p, POLISHED);
};

const kies = (): Pix => {
  const rng = mulberry32(95);
  const p = flaeche(DUNKEL, () => 0.25 + rng() * 0.3);
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(rng() * 64),
      y = Math.floor(rng() * 64),
      t = Math.floor(rng() * 4);
    p.set(x, y, GRANIT[2 + t]);
    p.set((x + 1) & 63, y, GRANIT[1 + t]);
    p.set(x, (y + 1) & 63, GRANIT[0]);
  }
  return p;
};

// ---------------------------------------------------------------- Decken

/** Rasterdecke: eine Platte je Schritt, gelochter Gips in einer Schiene */
function raster(R: Col[], t: number, fleck = 0): Pix {
  const rng = mulberry32(101),
    w = rauschen(102, 4);
  const p = flaeche(R, (x, y) => {
    if (x < 2 || y < 2) return t + 0.3;
    if (x === 2 || y === 2 || x === 63 || y === 63) return 0.05;
    let k = t + (rng() - 0.5) * 0.1;
    if (fleck) {
      const d = w(x, y) - Math.hypot(x - 32, y - 32) / 90;
      if (d > 0.3) k -= d > 0.36 ? fleck : fleck * 1.5;
    }
    return k;
  });
  for (let i = 0; i < 150; i++) p.set(4 + Math.floor(rng() * 58), 4 + Math.floor(rng() * 58), R[1]);
  return p;
}

/** Leuchtfeld in der Rasterdecke: Wanne mit drei Röhren hinter dem Lamellenraster */
function leuchtfeld(hell: string, mitte: string, rand: string, an = true): Pix {
  const p = raster(PLATTE, 0.5);
  const H = an ? emi(hell) : hex('#3d4146'),
    M = an ? emi(mitte) : hex('#2e3135'),
    D = an ? emi(rand) : hex('#1e2023');
  for (let y = 5; y < 61; y++) for (let x = 5; x < 61; x++) {
    const r = Math.abs(((y - 5) % 19) - 9);
    p.set(x, y, (x - 5) % 8 === 7 ? D : r < 3 ? H : r < 6 ? M : D);
  }
  return p;
}

const dunkeldecke = (spot: boolean): Pix => {
  const n = rauschen(111, 20);
  const p = flaeche(DUNKEL, (x, y) => (x === 0 || y === 0 ? 0.1 : 0.42 + (n(x, y) - 0.5) * 0.25));
  if (spot) {
    p.disc(32, 32, 13, 13, STAHL[1]);
    p.disc(32, 32, 11, 11, STAHL[5]);
    p.disc(32, 32, 9, 9, emi('#ffcf82'));
    p.disc(32, 32, 6, 6, emi('#fff3d2'));
  }
  return p;
};

/** Offene Decke: Schächte, Rohre und Kabelbündel über dem Rechenzentrum */
function rohre(): Pix {
  const p = flaeche(DUNKEL, (x, y) => 0.12 + ((x ^ y) & 7) * 0.01);
  const rohr = (y0: number, h: number, R: Col[]): void => {
    for (let y = 0; y < h; y++) for (let x = 0; x < 64; x++) {
      const k = Math.sin(((y + 0.5) / h) * Math.PI);
      p.set(x, y0 + y, ton(R, k * 0.75 - (y / h) * 0.2 + (x % 32 < 2 ? 0.2 : 0), x, y));
    }
  };
  rohr(4, 16, STAHL);
  rohr(25, 5, ramp('#2a0f08', '#57210f', '#8b3a18', '#b9592a'));
  rohr(33, 5, ramp('#06202a', '#0c3a4a', '#16607a', '#2a89a6'));
  rohr(44, 14, STAHL);
  for (let y = 0; y < 64; y++) for (const x of [14, 15, 46, 47]) p.set(x, y, STAHL[x & 1 ? 1 : 3]);
  return p;
}

const loch = (): Pix => {
  const p = raster(PLATTE, 0.5);
  for (let y = 3; y < 63; y++) for (let x = 3; x < 63; x++) {
    const innen = x > 7 + ((y * 7) % 3) && y > 6 + ((x * 5) % 4) && x < 59 && y < 60;
    p.set(x, y, innen ? ((x + y * 3) % 29 === 0 ? 0x1a1d22 : 0x060709) : PLATTE[1]);
  }
  for (let y = 7; y < 60; y++) p.set(22 + Math.round(Math.sin(y / 7) * 3), y, 0x6d2a12), p.set(40 + Math.round(Math.sin(y / 5) * 4), y, 0x1d4a66);
  for (let x = 8; x < 59; x++) for (let y = 44; y < 50; y++) p.set(x, y, STAHL[y === 44 ? 4 : 2]);
  return p;
};

export const bueroFein: Fein = {
  [T.BU_MARMOR]: () => spiegel(marmor(MARMOR, 11, 0.78, -0.36), POLISHED),
  [T.BU_MARMOR_D]: () => spiegel(marmor(NERO, 15, 0.34, 0.6), POLISHED),
  [T.BU_MARMOR_BLUT]: () => spiegel(marmorBlut(), POLISHED),
  [T.BU_GRANIT]: () => spiegel(granit(), POLISHED),
  [T.BU_TEPPICH]: () => teppich(TEPPICH, 41, { fliese: true }),
  [T.BU_TEPPICH2]: () => teppich(TEPPICH, 43, { fliese: true, mitte: 0.36, fleck: 0.25 }),
  [T.BU_TEPPICH_BLUT]: teppichBlut,
  [T.BU_GELB]: () => teppich(GELB, 45, { mitte: 0.5, streif: 0.2 }),
  [T.BU_GELB2]: () => teppich(GELB, 47, { mitte: 0.42, streif: 0.2, fleck: 0.32 }),
  [T.BU_LAEUFER]: () => laeufer(false),
  [T.BU_LAEUFER2]: () => teppich(SAMT, 61, { mitte: 0.38, streif: 0.05 }),
  [T.BU_DOPPEL]: () => doppel(false),
  [T.BU_DOPPEL2]: () => doppel(true),
  [T.BU_FLIESE]: () => fliesen(51, false),
  [T.BU_FLIESE2]: () => fliesen(53, true),
  [T.BU_PARKETT]: () => spiegel(parkett(), POLISHED),
  [T.BU_BETON]: () => beton(false),
  [T.BU_BETON_NASS]: () => beton(true),
  [T.BU_SCHWELLE]: schwelle,
  [T.BU_KABINE]: kabine,
  [T.BU_KIES]: kies,
  [T.BU_DECKE]: () => raster(PLATTE, 0.52),
  [T.BU_DECKE2]: () => raster(PLATTE, 0.52, 0.22),
  [T.BU_DECKE_LOCH]: loch,
  [T.BU_DECKE_GELB]: () => raster(ramp('#3c3318', '#5d5128', '#7d7039', '#988a4b', '#aea05c', '#c1b46f'), 0.5, 0.18),
  [T.BU_LICHT_W]: () => leuchtfeld('#ffffff', '#dfeaf2', '#a9bccb'),
  [T.BU_LICHT_K]: () => leuchtfeld('#eafcff', '#a9ecff', '#58b6d8'),
  [T.BU_LICHT_G]: () => leuchtfeld('#fffbd0', '#f6e483', '#bfa545'),
  [T.BU_LICHT_O]: () => leuchtfeld('#fff0cc', '#ffcd7c', '#c98a35'),
  [T.BU_LICHT_B]: () => leuchtfeld('#cfe2ff', '#5c9cff', '#2a55c0'),
  [T.BU_LICHT_P]: () => leuchtfeld('#ffe0fb', '#ff78e0', '#a8329a'),
  [T.BU_LICHT_AUS]: () => leuchtfeld('', '', '', false),
  [T.BU_SPOT]: () => dunkeldecke(true),
  [T.BU_DECKE_D]: () => dunkeldecke(false),
  [T.BU_ROHRE]: rohre,
};
