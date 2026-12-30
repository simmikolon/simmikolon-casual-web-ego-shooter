// Feine Kacheln der Glutkrypta, zweiter Teil: was steht – Bündelpfeiler, die Säulen der Königshalle, die Stümpfe im Glutsee, die Stelen der
// Insel, dazu Brüstung, Sockel, Sarkophag und Altar.
import { emi, Pix, ramp, type Col } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { flamme } from '../../deko/licht';
import { cloud, zig } from '../../deko/werkzeug';
import { BASALT, CINDER, CYAN, DARK, HEAT, IRON } from '../common';
import { T } from '../ids';
import { BRASS, KING, OBSIDIAN } from '../koenige';
import { bruch, Meissel, rauschen, ZEICHEN, type Strich } from './meissel';
import { FEIN, rund, schein, type Fein } from './werk';

const GLUT = [HEAT[0], HEAT[1], HEAT[2], HEAT[3], HEAT[4]];
const FEUER = [HEAT[1], HEAT[2], HEAT[3], HEAT[5]];
const PFEILER = ramp('#0f0a0d', '#21171b', '#38282b', '#543f3f', '#785f5a', '#a48b80');
const EIS = [emi('#0f5a74'), emi('#1f9ec0'), CYAN, emi('#d8fbff')];

/** Rundstäbe nebeneinander: Höhe an der Stelle x; je Stab b breit mit Halbmesser r, dazwischen eine Kehle */
const staebe = (x: number, b: number, r: number, c = b / 2): number => {
  const u = (((x % b) + b) % b) - c;
  return Math.abs(u) < r ? Math.sqrt(1 - (u / r) ** 2) * r : -1.6;
};

/** Verwitterung eines Schafts: Narben, ausgebrochene Stellen, zwei Töne */
function schaft(m: Meissel, seed: number, y0: number, y1: number, h: (x: number, y: number) => number, o: { ton?: (x: number, y: number) => number; narben?: number } = {}): void {
  const korn = rauschen(seed, 24, 20),
    gross = rauschen(seed + 1, 9, 6),
    fleck = rauschen(seed + 2, 7, 4);
  const lim = o.narben ?? 0.8;
  m.feld(0, y0, FEIN, y1 - y0, (x, y, i) => {
    let q = h(x, y);
    if (gross(x, y) > lim) q -= 1.7;
    if (korn(x, y) > 0.87) q -= 1.1;
    m.h[i] = q;
    m.ton[i] = (o.ton?.(x, y) ?? 0) + (fleck(x, y) > 0.66 ? 0.5 : fleck(x, y) < 0.32 ? -0.5 : 0);
  });
}

// ---------------------------------------------------------------- Bündelpfeiler der Galerien

/** 0 = Sockel mit einer Nische, in der auf Kohlen ein Feuer brennt, 1 = Schaft mit Schaftring, 2 = Kapitell aus Flammenzungen (untere Hälfte) */
function pfeiler(teil: number): Pix {
  const m = new Meissel([PFEILER]);
  /** die rechte Seite liegt im Schatten: so wirkt der Pfeiler rund */
  const seite = (x: number): number => (x > 48 ? -0.9 : 0);
  schaft(m, 9400 + teil * 5, 0, 64, (x) => 3 + staebe(x, 16, 5.6, 5.8), { ton: seite });
  m.fahnen(9402 + teil, -0.7, 0, 999, 0.34);
  const band = (y: number, H: number[], seed: number): void => {
    m.profil(y, H, { ton: 0.5, seed, rau: 0.9 });
    m.feld(48, y, 16, H.length, (_x, _y, i) => void (m.ton[i] -= 0.8));
  };
  if (teil === 1) {
    m.riss(21, 26, 1.5, 24, 9411);
    m.riss(54, 40, 1.7, 14, 9412);
    // Schaftring: Wulst zwischen zwei Plättchen
    band(8, [3.4, 5.6, 5.6, 7, 7.8, 7.8, 7, 5.2, 5.2, 1.6], 11);
    return m.bild({ ref: 6, base: 2.5 });
  }
  if (teil === 2) {
    // ---- Zungen, die sich nach oben öffnen und deren Spitzen sich überschlagen
    m.feld(0, 38, 64, 18, (x, y, i) => {
      const k = Math.floor(x / 16),
        u = x - k * 16 - 8,
        v = (56 - y) / 18;
      const w = 2.6 + 5.6 * Math.sin(v * 1.5) - (v > 0.86 ? (v - 0.86) * 26 : 0);
      const hinten = 2.2 + 5.4 * Math.sin(v * 1.4),
        U = Math.abs(Math.abs(u) - 8);
      m.ton[i] = 0.3 + seite(x);
      if (Math.abs(u) < w) m.h[i] = 5 + v * 2.6 - (Math.abs(u) / w) ** 2 * 1.9 + (Math.abs(u) < 0.9 ? 1 : 0) - (Math.abs(Math.abs(u) - w * 0.55) < 0.6 ? 0.9 : 0);
      else if (U < hinten && v < 0.8) (m.h[i] = 3.2 + v * 2 - (U / hinten) ** 2 * 1.4), (m.ton[i] -= 0.4);
      else m.h[i] = 0;
    });
    band(32, [3.4, 6.4, 7.6, 7.6, 7, 6, 3, 1], 12);
    band(54, [4.6, 6.8, 7.2, 6.2, 4.6, 2.2], 13);
    return m.bild({ ref: 6, base: 2.5 });
  }
  // ---- Sockel: Platte mit Kehle, darin die Nische
  const flach = bruch(9421, 8),
    korn = rauschen(9422, 24);
  m.feld(0, 32, 64, 26, (x, y, i) => {
    const d = Math.min(x + 0.4, 64.4 - x, y - 31, 59 - y);
    m.h[i] = 5.2 + Math.min(1.4, d) + flach(x, y) * 0.2 - (korn(x, y) > 0.86 ? 1.2 : 0);
    m.ton[i] = 0.2 + (x > 58 ? -1 : 0);
    const n = Math.min(x - 17, 47 - x, y - 32);
    if (n > 0) (m.h[i] = n < 1.4 ? 7.6 : n < 2.8 ? 6 : 0), (m.ton[i] = 0.4);
  });
  m.riss(7, 36, 1.4, 18, 9423);
  m.riss(56, 38, 1.8, 16, 9424);
  m.profil(24, [4.6, 6.8, 7.6, 7.2, 6, 4.4, 2.6, 0.8], { ton: 0.5, seed: 14, rau: 0.9 });
  m.profil(58, [6.8, 7.4, 6.8, 5.4, 4, 2], { ton: 0.5, seed: 15, rau: 0.9 });
  const o = m.bild({ ref: 6, base: 2.5 });
  const DUNKEL = ramp('#0f0a0d', '#1c1114');
  for (let y = 35; y < 57; y++) for (let x = 20; x < 44; x++) o.set(x, y, DUNKEL[cloud(x / 4, y / 4, 0, 9425) > 0.62 && y < 50 ? 1 : 0]);
  // ein Rost, darauf Kohlen, darauf das Feuer
  for (let x = 20; x < 44; x++) {
    const n = rund(x, 3, 0, 7101),
      h = 3 + Math.round(n * 3 - Math.abs(x - 31.5) * 0.1);
    for (let k = 0; k < h; k++) o.set(x, 55 - k, k === h - 1 ? (n > 0.62 ? HEAT[3] : HEAT[1]) : rund(x, 2, k, 7104) > 0.52 ? HEAT[2] : IRON[0]);
    o.set(x, 56, x % 4 < 2 ? IRON[3] : IRON[1]);
  }
  for (const [x, h, ph] of [[25, 9, 2], [38, 11, 3], [32, 19, 3], [29, 13, 4], [35, 12, 1]]) flamme(o, x, 53, h, ph, FEUER);
  schein(o, 32, 46, 27, [1.7, 1.12, 0.8]);
  return o;
}

// ---------------------------------------------------------------- Säulen der Königshalle

/** Säule aus schwarzem Glas: 0 = Fuß, 1 = Schaft mit einem Band aus Glut, das sich hinaufwindet, 2 = Kapitell (untere Hälfte) */
function saeule(teil: number): Pix {
  const m = new Meissel([OBSIDIAN, BRASS, KING]);
  const flach = bruch(9431, 7, 5),
    schliere = rauschen(9432, 6, 3);
  // zwei Dienste, muschelig gebrochen; die Glasflächen spiegeln in senkrechten Streifen
  const h = (x: number): number => (x < 32 ? 12 * Math.sqrt(Math.max(0, 1 - ((x - 18) / 18.6) ** 2)) : 9 * Math.sqrt(Math.max(0, 1 - ((x - 48) / 16.6) ** 2)));
  m.alle((x, y, i) => {
    m.h[i] = h(x) * 0.7 + flach(x, y) * 0.24;
    const glanz = Math.abs(x - 11.4 - schliere(x, y) * 2) < 1.5 ? 2 : Math.abs(x - 42.6 - schliere(x + 30, y)) < 1 ? 1.4 : 0;
    m.ton[i] = -0.6 + glanz - (x > 54 || x < 3 ? 1 : 0);
  });
  if (teil < 2) m.alle((x, y, i) => {
    // das Band: eine Rinne im Glas, in der die Glut steht; an den Rändern platzt es
    const s = (((x + y) % 64) + 64) % 64 - 5 + (cloud(x / 4, y / 4, 0, 9433) - 0.5) * 2.4;
    const d = Math.abs(s);
    if (d < 5.4) m.h[i] -= 3;
    if (d < 3) m.fest[i] = GLUT[clamp(Math.floor((3 - d) * 1.5 + (rund(x, 4, y / 5, 9434) - 0.5) * 2.4), 0, 4)];
    else if (d < 6.4) m.ton[i] += s < 0 ? 1.4 : 0.4;
  });
  if (teil === 0) {
    m.profil(42, [6, 9, 9.6, 9, 7.4, 4], { stoff: 1, ton: 0.7, seed: 21 });
    m.feld(0, 48, 64, 16, (x, y, i) => {
      m.stoff[i] = 2;
      m.fest[i] = -1;
      const v = y - 48;
      m.h[i] = [6.6, 8.6, 9.6, 9.8, 9.6, 8.8, 7, 7.6, 10, 10, 10, 10, 10, 10, 9, 6][Math.floor(v)] + flach(x, y) * 0.16 + (v > 7 && x % 32 > 30.6 ? -2.4 : 0);
      m.ton[i] = -0.2 + (x > 46 ? -0.8 : x < 14 ? 0.4 : 0);
    });
    m.riss(24, 50, 1.2, 12, 9435);
  } else if (teil === 2) {
    // ---- Kapitell: Platte, darunter Zungen, darunter ein Messingring
    m.feld(0, 32, 64, 12, (x, y, i) => {
      const v = y - 32,
        u = (((x % 8) + 8) % 8) - 4;
      m.stoff[i] = 2;
      m.h[i] = v < 4 ? [7, 10, 10, 8][Math.floor(v)] : Math.abs(u) < 3.6 - (v - 4) * 0.24 ? 8.4 - Math.abs(u) * 0.7 : 4;
      m.ton[i] = (v < 4 ? 0.2 : 0) + (x > 46 ? -0.8 : x < 14 ? 0.4 : 0);
    });
    m.profil(44, [6, 9, 9.6, 9, 7.4, 4], { stoff: 1, ton: 0.7, seed: 22 });
  }
  if (teil !== 1) m.feld(46, teil ? 44 : 42, 18, 6, (_x, _y, i) => void (m.ton[i] -= 0.9));
  return m.bild({ ref: 6.6, k: 0.9, schatten: 0.7, base: 2.7 });
}

// ---------------------------------------------------------------- Stümpfe im Glutsee

/** Abgebrochene Säule: 0 = der Fuß, an dem die Glut leckt, 1 = Schaft, 2 = Bruchfläche */
function stumpf(teil: number): Pix {
  if (teil === 2) {
    const m = new Meissel([BASALT]);
    const flach = bruch(9441, 5),
      fein = bruch(9442, 11),
      korn = rauschen(9443, 22);
    m.alle((x, y, i) => {
      m.h[i] = 3 + flach(x, y) * 0.5 + fein(x, y) * 0.24 - (korn(x, y) > 0.86 ? 1 : 0);
      if (Math.min(x, y, 64 - x, 64 - y) < 2) m.h[i] -= 1.4;
    });
    m.glutriss(6, 22, 0.35, 48, 9444, { heiss: 3.4, ast: 0.14 });
    m.glutriss(36, 40, 1.9, 22, 9445, { heiss: 2.6 });
    return m.bild({ base: 2.6 });
  }
  const m = new Meissel([BASALT]);
  const seite = (x: number): number => (x < 8 || x > 54 ? -0.8 : 0);
  schaft(m, 9450 + teil * 5, 0, 64, (x, y) => 2 + staebe(x, 16, 7, 6.8) * 0.8 - (teil && Math.abs(y - 30 - Math.sin(x / 9) * 2 - cloud(x / 4, 3, 0, 9456) * 3) < 0.9 ? 3 : 0), { ton: seite, narben: 0.74 });
  if (teil) {
    m.riss(9, 6, 1.3, 26, 9461);
    m.riss(38, 34, 1.8, 26, 9462);
    m.riss(56, 10, 1.7, 18, 9463);
    m.fahnen(9464, -0.7, 0, 999, 0.36);
    return m.bild({ ref: 5, base: 2.6 });
  }
  // ---- am Fuß: der Stein ist verkohlt, dann rot vor Hitze, zuletzt fließt er
  const kante = rauschen(9465, 11, 5);
  m.riss(26, 2, 1.7, 26, 9467);
  m.alle((x, y, i) => {
    const k = (y - 34) / 30 + (kante(x, y) - 0.5) * 0.6;
    if (k > 0) m.ton[i] -= Math.min(1.6, 0.4 + k * 2);
    if (k > 0.86) m.fest[i] = HEAT[clamp(Math.floor((k - 0.86) * 9 + cloud(x / 3, y / 2, 0, 9468) * 2), 1, 4)];
  });
  // von unten reißt die Hitze den Stein auf
  for (const [x, L, h] of [[7, 26, 3.6], [22, 17, 3], [36, 30, 3.8], [47, 14, 2.8], [58, 21, 3.4]]) m.glutriss(x, 62, -1.55, L, 9469 + x, { heiss: h, krumm: 0.5 });
  return m.bild({ ref: 5, base: 2.6 });
}

// ---------------------------------------------------------------- Stelen der Insel

/** Stele aus schwarzem Stein: unten ein Fußband, oben ein umlaufendes Band aus kaltem Licht */
function stele(oben: boolean): Pix {
  const m = new Meissel([CINDER, IRON]);
  m.quader(Meissel.verband(32, 32), oben ? 9471 : 9470, { rau: 1.2, platten: 6, scharten: 2 });
  m.fahnen(9473, -0.7, 0, 999, 0.34);
  if (oben) {
    m.riss(44, 40, 1.3, 18, 9474);
    // ---- eine Rinne im Stein; darin Zeichen an Zeichen, die von innen leuchten
    m.profil(22, [2.4, 4.6, 5, 2, 0.4, 0.4, 0.4, 0.4, 0.4, 2, 4.8, 4.4, 3, 1], { ton: 0.5, seed: 31 });
    const GLYPHEN: Strich[][] = [[[1.3, 0, 1.3, 3], [0, 1.2, 1.3, 0], [2.6, 1.2, 1.3, 0]], [[1.3, 0, 1.3, 3], [0, 3, 1.3, 1.7], [2.6, 3, 1.3, 1.7]], [[0, 1.5, 1.3, 0], [1.3, 0, 2.6, 1.5], [2.6, 1.5, 1.3, 3], [1.3, 3, 0, 1.5]], [[0, 0, 1.3, 1.4], [2.6, 0, 1.3, 1.4], [1.3, 1.4, 1.3, 3]]];
    for (let k = 0; k < 8; k++) m.zeichen(k * 8 + 1.8, 27, GLYPHEN[(k * 3 + (k >> 2)) % 4], 1.55, EIS, { r: 1.05, hof: 0 });
    const o = m.bild();
    // der Schein auf dem Stein darüber und darunter, in Stufen
    for (let y = 16; y < 43; y++) for (let x = 0; x < FEIN; x++) {
      const j = (y * FEIN + x) * 4,
        k = Math.ceil((1 - Math.abs(y + 0.5 - 29) / 13.5) * 3 + ((x + y) & 1 ? 0.25 : -0.25)) / 3;
      if (o.d[j + 3] === 128 || k <= 0) continue;
      [0.88, 1.16, 1.28].forEach((t, c) => (o.d[j + c] = Math.min(255, Math.round(o.d[j + c] * (1 + (t - 1) * k)))));
    }
    return o;
  }
  m.riss(18, 6, 1.2, 28, 9475);
  m.riss(50, 14, 1.9, 20, 9476);
  const flach = bruch(9477, 8);
  m.profil(46, [1, 3.4, 5.6, 5.2], { ton: 0.8, seed: 32 });
  m.feld(0, 50, 64, 11, (x, y, i) => {
    // Fußband aus Blöcken, je einen halben Schritt lang
    const u = x % 16,
      d = Math.min(u, 16 - u, y - 49);
    m.h[i] = d < 0.9 ? 1.6 : 4.4 + Math.min(1, d - 1) + flach(x, y) * 0.2;
    m.ton[i] = 0.7 + (Math.floor(x / 16) & 1 ? -0.6 : 0.2);
  });
  m.profil(61, [4, 2, 0.4], { ton: 0.2, seed: 33 });
  return m.bild();
}

// ---------------------------------------------------------------- Brüstung, Platten, Sockel

/** Glatte Platte mit gebrochenem Rand, abgetreten und gesprungen (auch für den Boden vor dem Thron) */
export function platte(seed: number, R: Col[], o: { ton?: number; base?: number; risse?: [number, number, number, number][] } = {}): Pix {
  const m = new Meissel([R]);
  m.quader([{ x: 0, y: 0, w: 64, h: 64, ton: o.ton ?? 0 }], seed, { rau: 0.55, platten: 5, kante: 2.4, ton: 0, scharten: 2.4, fuge: 1.6 });
  // innen läuft eine Rille mit, die Mitte ist blank getreten
  const blank = rauschen(seed + 5, 4),
    korn = rauschen(seed + 6, 26);
  m.alle((x, y, i) => {
    const d = Math.min(x, y, 64 - x, 64 - y);
    if (Math.abs(d - 6.4) < 0.8) m.h[i] -= 1.1;
    if (d > 8 && blank(x, y) > 0.58) m.ton[i] += 0.5;
    if (blank(y, x) < 0.36) m.ton[i] -= 0.5;
    if (korn(x, y) > 0.88) m.h[i] -= 0.9;
  });
  (o.risse ?? [[14, 60, -1.1, 34]]).forEach(([x, y, a, L], k) => m.riss(x, y, a, L, seed + 11 + k, { tief: 1.8 }));
  return m.bild({ base: o.base ?? 2.6 });
}

/** Brüstung (untere Hälfte): zwischen Handlauf und Fußleiste stehen Klingen; durch die Lücken scheint, was dahinter brennt */
function bruestung(): Pix {
  const m = new Meissel([KING]);
  m.quader([{ x: 0, y: 0, w: 64, h: 64 }], 9481, { rau: 0.8, ton: 0 });
  const korn = rauschen(9482, 24),
    flach = bruch(9483, 9);
  const lueck = new Float32Array(FEIN * FEIN);
  m.feld(0, 32, 64, 32, (x, y, i) => {
    const u = Math.abs((x % 16) - 8),
      v = (y - 37.4) / 20.6;
    const half = v > 0 && v < 1 ? 5.6 * Math.sin(Math.min(1, v) * 2.7 + 0.15) : 0;
    const d = half - u;
    lueck[i] = d;
    m.h[i] = d > 0 ? -3 : Math.min(4.6, 2.4 - d * 1.1) + (d > -1.8 ? 0.6 : 0) + flach(x, y) * 0.12 - (korn(x, y) > 0.86 ? 1 : 0);
    m.ton[i] = 0.2;
  });
  m.profil(32, [4.6, 5.8, 6, 5.4, 4, 1.2], { ton: 0.6, seed: 41 });
  m.profil(57, [4.8, 5.6, 5, 4, 3, 1.8, 0.4], { ton: 0.5, seed: 42 });
  m.kerbe(39, 32, 38, 37, 1, -2.4);
  const o = m.bild({ base: 2.5 });
  for (let y = 38; y < 57; y++) for (let x = 0; x < FEIN; x++) {
    const d = lueck[y * FEIN + x];
    if (d <= 0) continue;
    const t = (y - 50) / 8 + (rund(x, 2.4, y / 2.6, 9484) - 0.5) * 1.1;
    o.set(x, y, t > 0.24 ? HEAT[clamp(Math.floor((t - 0.24) * 2.6), 0, 2)] : ramp('#0a0608', '#1a0c0c', '#2e100c')[t > 0.02 ? 2 : t > -0.4 ? 1 : 0]);
  }
  return o;
}

/** Sockel (untere Hälfte): Gesims, glatter Stein, in der Mitte eine Tafel mit einer glimmenden Rune */
function sockel(): Pix {
  const m = new Meissel([KING, CINDER]);
  m.quader([{ x: 0, y: 0, w: 64, h: 64 }], 9491, { rau: 0.8, ton: 0 });
  const korn = rauschen(9492, 24),
    flach = bruch(9493, 8);
  m.feld(0, 38, 64, 20, (x, y, i) => {
    const d = Math.min(x, 64 - x);
    m.h[i] = 3 + flach(x, y) * 0.24 - (korn(x, y) > 0.86 ? 1.1 : 0) + (d < 3 ? 1.6 : d < 4.4 ? -1.6 : 0);
    const e = Math.min(x - 19, 45 - x, y - 36, 60 - y);
    if (e > 0) (m.h[i] = e < 2 ? 5 : e < 3 ? 2 : 0.8 + flach(x, y) * 0.12), (m.stoff[i] = e < 2 ? 0 : 1);
  });
  m.riss(9, 40, 1.2, 18, 9494);
  m.riss(56, 39, 1.8, 16, 9495);
  m.profil(32, [4.6, 5.8, 6, 5, 2.6, 0.6], { ton: 0.7, seed: 43 });
  m.profil(58, [4.4, 5.2, 4.8, 3.6, 2.4, 0.6], { ton: 0.5, seed: 44 });
  m.zeichen(25.6, 40.4, ZEICHEN[0].map(([a, b, c, d]) => [a, b * 0.82, c, d * 0.82]), 2.2, GLUT, { r: 1.3, hof: 1 });
  const o = m.bild();
  schein(o, 32, 48, 17, [1.4, 1.08, 0.86]);
  return o;
}

// ---------------------------------------------------------------- Sarkophag und Altar

/** Siegel auf den Sarkophagen: Hörner über einem Rückgrat, von dem Rippen abgehen */
const SIEGEL: Strich[] = [[0, 1.3, 1, 0], [1, 0, 2.5, 1.8], [2.5, 1.8, 4, 0], [4, 0, 5, 1.3], [2.5, 1.8, 2.5, 5.4], [2.5, 2.4, 0.5, 3.4], [0.5, 3.4, 1.3, 4.6], [2.5, 2.4, 4.5, 3.4], [4.5, 3.4, 3.7, 4.6]];

/** Sarkophag von der Seite (untere Hälfte): der Deckel steht über, darunter zwei Felder mit leuchtendem Siegel zwischen kleinen Säulen; hof = dessen Schein auf dem Stein */
export function sarg(seed = 9501, R: Col[] = BASALT, D: Col[] = CINDER, F: Col[] = EIS, hof: [number, number, number] = F === EIS ? [0.86, 1.3, 1.45] : [0.84, 1.3, 1.04], siegel = SIEGEL): Pix {
  const m = new Meissel([R, D]);
  m.quader([{ x: 0, y: 0, w: 64, h: 64 }], seed, { rau: 0.9, ton: 0 });
  const korn = rauschen(seed + 1, 24),
    flach = bruch(seed + 2, 9);
  m.feld(0, 40, 64, 20, (x, y, i) => {
    m.ton[i] = 0;
    // je Feld 32 breit: außen Säulchen, innen eine vertiefte Tafel mit Spitzbogen
    const u = Math.abs((x % 32) - 16),
      s = 3 - Math.abs(u - 13.4);
    if (u > 10.2) {
      m.h[i] = s > 0 ? 2.6 + Math.sqrt(s * 3) + (Math.floor(x + y) % 7 === 0 ? -0.8 : 0) : 0.6;
      if (y < 43 || y > 56.6) m.h[i] = 5.4;
      m.ton[i] = 0.4;
      return;
    }
    const e = Math.min(9.4 - u, y - 40.6, 59 - y);
    m.h[i] = e < 0 ? 4 : e < 1.4 ? 4.6 : e < 2.4 ? 2 : 0.7 + flach(x, y) * 0.14;
    m.stoff[i] = e < 1.4 ? 0 : 1;
    if (korn(x, y) > 0.87) m.h[i] -= 0.9;
  });
  m.profil(32, [4.8, 6, 6.2, 6, 5.4, 4.6, 2, 0.4], { ton: 0.8, seed: 51 });
  m.profil(60, [3.6, 2.4, 1.2, 0.2], { ton: 0.2, seed: 52 });
  // Risse im Deckel; eine Ecke fehlt
  m.riss(20, 32, 1.5, 9, seed + 3, { ast: 0 });
  m.riss(45, 33, 1.8, 24, seed + 4);
  for (const cx of [16, 48]) m.zeichen(cx - 5, 44.6, siegel, 2, F, { r: 1.05, hof: 0.8 });
  const o = m.bild();
  for (const cx of [16, 48]) schein(o, cx, 50, 12, hof);
  return o;
}

/** Deckplatte des Sarkophags: ein erhabenes Kreuz auf Stufen, in der Vierung ein Stein */
export function sargdeckel(seed = 9511, R: Col[] = BASALT, F: Col[] = EIS, hof: [number, number, number] = F === EIS ? [0.86, 1.24, 1.36] : [0.86, 1.26, 1.04]): Pix {
  const m = new Meissel([R]);
  m.quader([{ x: 0, y: 0, w: 64, h: 64 }], seed, { rau: 0.9, ton: 0, kante: 3, scharten: 2.6 });
  const korn = rauschen(seed + 1, 24);
  const kreuz = (x: number, y: number): number => {
    // Balken, die sich zu den Enden hin verbreitern
    const v = Math.min(4.2 + Math.max(0, Math.abs(y - 28) - 10) * 0.16 - Math.abs(x - 31), 22 + (y > 28 ? 4 : -2) - Math.abs(y - 28)),
      h = Math.min(4.2 + Math.max(0, Math.abs(x - 31) - 6) * 0.2 - Math.abs(y - 24), 17 - Math.abs(x - 31));
    return Math.max(v, h);
  };
  m.alle((x, y, i) => {
    const d = Math.min(x, y, 64 - x, 64 - y);
    if (d > 4.6 && d < 6.4) m.h[i] = 1;
    else if (d >= 6.4) (m.h[i] -= 0.9), (m.ton[i] -= 0.2);
    const k = kreuz(x, y);
    if (k > 0) {
      m.h[i] = 5.4 + Math.min(1.8, k) - (Math.abs(k - 2.2) < 0.6 ? 1 : 0) - (korn(x, y) > 0.86 ? 1.2 : 0);
      m.ton[i] = 0.7;
    }
  });
  m.riss(50, 6, 2.2, 40, seed + 2, { tief: 3 });
  m.riss(12, 44, 0.4, 16, seed + 3);
  // Steinmetzzeichen am Rand: eine Zeile, die keiner mehr liest
  for (let k = 0; k < 9; k++) if (k !== 4) m.kerbe(11 + k * 5.2, 56, 12.4 + k * 5.2 + (k % 3), 58.4, 0.9, -1.6);
  const o = m.bild({ base: 2.5 });
  for (let y = 18; y < 31; y++) for (let x = 25; x < 38; x++) {
    const u = x + 0.5 - 31,
      v = y + 0.5 - 24,
      d = Math.hypot(u, v);
    if (d < 3.6) o.set(x, y, d < 1.2 ? F[3] : F[u + v < 0 ? 2 : d > 2.7 ? 0 : 1]);
    else if (d < 4.8) o.set(x, y, R[u + v < 0 ? 5 : 1]);
  }
  schein(o, 31, 24, 13, hof);
  return o;
}

const VEIL = [emi('#4a2280'), emi('#7a3cc4'), emi('#a05ce6'), emi('#bd82f6')];

/** Der Altar von der Seite (untere Hälfte): Platte, zwei Tafeln mit violett glimmenden Zeichen */
function altar(): Pix {
  const m = new Meissel([DARK]);
  m.quader(Meissel.verband(32, 16), 9521, { rau: 0.9 });
  const korn = rauschen(9522, 24),
    flach = bruch(9523, 9);
  m.feld(0, 38, 64, 23, (x, y, i) => {
    const u = Math.abs((x % 32) - 17),
      e = Math.min(10.6 - u, y - 38.4, 59.6 - y);
    m.h[i] = (e < 0 ? 3.4 : e < 1.6 ? 4.8 : e < 2.6 ? 2 : 0.7) + flach(x, y) * 0.14 - (korn(x, y) > 0.87 ? 1 : 0);
    m.ton[i] = e < 0 ? 0 : e < 1.6 ? 0.6 : -0.6;
  });
  m.profil(32, [4.6, 5.8, 6, 5.4, 3, 0.6], { ton: 0.7, seed: 61 });
  m.profil(60, [3, 2, 1, 0.2], { seed: 62 });
  // was darüberlief, hat dunkle Bahnen hinterlassen
  m.fahnen(9524, -0.9, 36, 26, 0.5);
  m.riss(33, 38, 1.6, 20, 9525);
  for (const k of [0, 1]) m.zeichen(k * 32 + 10.8, 41.2, ZEICHEN[k + 1].map(([a, b, c, d]) => [a, b * 0.86, c, d * 0.86]), 2.1, VEIL, { r: 1.25, hof: 1 });
  const o = m.bild();
  for (const cx of [17, 49]) schein(o, cx, 49, 14, [1.2, 0.98, 1.36]);
  return o;
}

/** Die Platte des Altars: eine Rinne, in der es violett steht, in der Mitte ein Stern aus Rillen, dunkel von altem Blut */
function altarplatte(): Pix {
  const m = new Meissel([DARK, ramp('#0c060c', '#1c0c18', '#331628', '#4a2238')]);
  m.quader(Meissel.verband(32, 32), 9531, { rau: 0.8, platten: 7 });
  const fleck = rauschen(9532, 5),
    rand = rauschen(9533, 16);
  m.alle((x, y, i) => {
    const X = x - 32,
      Y = y - 32,
      d = Math.max(Math.abs(X), Math.abs(Y)),
      r = Math.hypot(X, Y);
    if (d > 22 && d < 28) m.h[i] = d < 23.2 || d > 26.8 ? 4.6 : 0.4;
    if (d > 24.2 && d < 25.9) m.fest[i] = VEIL[clamp(Math.floor(1 + rand(x, y) * 2.6), 0, 3)];
    if (d <= 22) {
      // Rillen laufen zur Mitte
      const a = Math.atan2(Y, X);
      if (r > 5 && Math.abs(zig((a / Math.PI) * 4 + 1)) > 1 - 1.5 / r) m.h[i] -= 2;
      if (Math.abs(r - 13) < 0.9 || Math.abs(r - 4.6) < 0.8) m.h[i] -= 2;
      if (fleck(x, y) + (rand(x, y) - 0.5) * 0.34 + (22 - r) * 0.012 > 0.64) m.stoff[i] = 1;
    }
  });
  m.riss(48, 12, 2.3, 26, 9534);
  return m.bild({ base: 1.7 });
}

export const kryptaPfeiler: Fein = {
  [T.KR_PIER]: () => pfeiler(0),
  [T.KR_PIER2]: () => pfeiler(1),
  [T.KR_PIER3]: () => pfeiler(2),
  [T.KR_COL]: () => saeule(0),
  [T.KR_SHAFT]: () => saeule(1),
  [T.KR_CAPITAL]: () => saeule(2),
  [T.KR_STUMP]: () => stumpf(0),
  [T.KR_STUMP2]: () => stumpf(1),
  [T.KR_STUMPTOP]: () => stumpf(2),
  [T.OBSIDIAN]: () => stele(false),
  [T.OBSIDIAN2]: () => stele(true),
  [T.KR_BALU]: bruestung,
  [T.KR_CAP]: () => platte(9541, KING, { ton: 0.6 }),
  [T.KR_SOCKEL]: sockel,
  [T.SARC]: () => sarg(),
  [T.SARCTOP]: () => sargdeckel(),
  [T.ALTAR]: altar,
  [T.ALTARTOP]: altarplatte,
};
