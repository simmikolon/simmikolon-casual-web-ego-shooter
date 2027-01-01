// Corvin Tower, die vier Etagen mit eigenem Gesicht: das Bad (Türkis und Rosa), das Labor (Weiß und Giftgrün), der Rohbau (Beton, Schalholz,
// Planen) und der Dachgarten (Moos, Efeu, weißer Stahl).
import { emi, Pix, ramp, type Col } from '../../../gfx/pix';
import { mulberry32 } from '../../../core/util';
import { POLISHED, T, WET } from '../ids';
import { fahnen, flaeche, lache, platte, riss, schwall, ton } from './buero-werk';
import { spiegel } from './krypta-boeden';
import { rauschen } from './meissel';
import type { Fein } from './werk';

const TUERKIS = ramp('#06262b', '#0b3d44', '#13606a', '#1f8790', '#3aaeb2', '#7ad6d2');
const CREME = ramp('#4a4f50', '#737c7c', '#9caaa8', '#c0cecb', '#dbe6e2', '#f1f7f4');
const ROSA = ramp('#3a1030', '#6c1f57', '#a13a82', '#cf62aa', '#ee9ccd');
const ZEDER = ramp('#21110a', '#3b2012', '#5b341c', '#7e4c2a', '#a0683b', '#bf8a56');
const STAHL = ramp('#121519', '#20252c', '#313842', '#46505b', '#616d79', '#85929d', '#b0bcc5');
const WEISS = ramp('#3e474b', '#68757a', '#93a1a5', '#b8c5c8', '#d6e0e1', '#eef4f4');
const GIFT = ramp('#06200f', '#0b3d1a', '#15692a', '#27a03a', '#6ce04e', '#d0ff9a');
const BETON = ramp('#22242a', '#363a40', '#4e5358', '#686d70', '#838785', '#a09f99');
const SCHAL = ramp('#2c1e12', '#4b3520', '#6f5232', '#927046', '#b08d5e', '#cbab7b');
const ROST = ramp('#1c0b07', '#3a170c', '#632a13', '#8d421c', '#b4622c');
const PLANE = ramp('#071f33', '#0c3453', '#154f7c', '#2472a8', '#4d9bcd');
const MOOS = ramp('#06110a', '#0c2111', '#15361a', '#225026', '#387334', '#5f9a48');
const ERDE = ramp('#0b0806', '#17100b', '#271b12', '#3a2a1b', '#503b27');
const PFLASTER = ramp('#15181a', '#252a2b', '#393f3f', '#525957', '#6e7571', '#8f958e');

// ---------------------------------------------------------------- Bad

/** Mosaik: 8 × 8 Steinchen, jedes ein wenig anders */
function mosaik(R: Col[], seed: number, o: { t?: number; band?: Col[]; blut?: boolean } = {}): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(64, 64);
  p.rect(0, 0, 64, 64, R[0]);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) platte(p, i * 8, j * 8, 7, 7, o.band && (j === 2 || j === 3) ? o.band : R, (o.t ?? 0.5) + (rng() - 0.5) * 0.34);
  if (o.blut) lache(p, 32, 34, 26, seed + 3);
  return p;
}
/** Große weiße Wandfliesen, in Kopfhöhe läuft ein Streifen Türkis und Rosa um den Raum */
function bad(fuss: boolean, schaden = 0): Pix {
  const rng = mulberry32(201 + schaden);
  const p = new Pix(64, 64);
  p.rect(0, 0, 64, 64, CREME[1]);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) platte(p, i * 32, j * 16, 31, 15, CREME, 0.64 + (rng() - 0.5) * 0.12);
  if (fuss) {
    for (let i = 0; i < 8; i++) platte(p, i * 8, 2, 7, 7, TUERKIS, 0.45 + (i & 1) * 0.25), platte(p, i * 8, 10, 7, 3, ROSA, 0.5);
    for (let i = 0; i < 4; i++) platte(p, i * 16, 52, 15, 12, TUERKIS, 0.36);
  }
  fahnen(p, 205 + schaden, 0.16 + schaden * 0.1);
  if (schaden) {
    schwall(p, 30, 26, 13, 209);
    riss(p, 50, 12, 40, 5, CREME[0]);
  }
  return p;
}
/** Spind: zwei schmale Türen mit Lüftungsschlitzen und Nummer */
const spind = (offen: boolean): Pix => {
  const p = new Pix(64, 64);
  const k = rauschen(221, 24);
  for (const x of [0, 32]) {
    platte(p, x, 0, 32, 64, TUERKIS, 0.42, k);
    for (let y = 8; y < 20; y += 3) p.rect(x + 8, y, 16, 1, TUERKIS[0]), p.rect(x + 8, y + 1, 16, 1, TUERKIS[4]);
    p.rect(x + 12, 25, 8, 5, CREME[3]);
    p.rect(x + 25, 34, 3, 7, STAHL[5]);
    p.rect(x + 25, 41, 3, 1, STAHL[1]);
  }
  if (offen) {
    p.rect(34, 2, 26, 62, 0x050c0e);
    for (let y = 2; y < 64; y++) p.set(34, y, TUERKIS[5]), p.set(59, y, TUERKIS[1]);
    p.rect(38, 8, 18, 1, STAHL[5]);
    // darin hängt noch ein Bademantel
    for (let y = 9; y < 50; y++) for (let x = 0; x < 9 + y * 0.1; x++) p.set(41 + x - Math.floor(y * 0.05), y, CREME[(x + (y >> 3)) % 4 === 0 ? 2 : x < 3 ? 4 : 3]);
    schwall(p, 47, 26, 5, 223);
  }
  return p;
};
const sauna = (boden: boolean): Pix => {
  const n = rauschen(231, 3, 26);
  return flaeche(ZEDER, (x, y) => {
    const v = boden ? x : y,
      u = boden ? y : x;
    if (v % 11 > 8) return boden ? 0.02 : 0.12;
    return 0.5 + (((Math.floor(v / 11) * 37) % 7) / 7 - 0.5) * 0.3 + (n(v * 2, u) - 0.5) * 0.4 + (v % 11 === 0 ? 0.16 : 0);
  });
};
/** Beckenrand: geriffelte Steine, am Wasser ein Gitter */
const beckenrand = (): Pix =>
  flaeche(CREME, (x, y) => {
    if (x === 63 || y === 63) return 0.15;
    if (x % 32 === 31) return 0.3;
    return 0.58 + ((x + y * 2) % 8 < 2 ? -0.16 : 0) + (((x * 13 + y * 7) % 11) / 11 - 0.5) * 0.1;
  });

// ---------------------------------------------------------------- Labor

/** Gegossener weißer Boden, alle zwei Schritt eine Fuge; `art` 1: Giftpfütze, 2: gelbschwarze Kante */
function epoxid(art: 0 | 1 | 2): Pix {
  const a = rauschen(241, 4),
    b = rauschen(242, 18);
  const p = flaeche(WEISS, (x, y) => (x === 63 || y === 63 ? 0.3 : 0.6 + (a(x, y) - 0.5) * 0.2 + (b(x, y) - 0.5) * 0.1));
  spiegel(p, POLISHED);
  if (art === 1) for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const d = Math.hypot(x - 32, y - 32) / 27 + (a(x + 9, y + 3) - 0.5) * 0.9;
    if (d < 0.8) p.set(x, y, d < 0.35 ? emi('#4fe04a') : d < 0.62 ? emi('#2ba53a') : d < 0.74 ? GIFT[2] : GIFT[1]);
  }
  if (art === 2) for (let y = 24; y < 40; y++) for (let x = 0; x < 64; x++) p.set(x, y, (x + y) % 16 < 8 ? 0xc9a21e : 0x191a1c);
  return p;
}
/** Kühle weiße Kassetten, darin ein grüner Leuchtstreifen */
function kassette(art: 0 | 1 | 2): Pix {
  const p = new Pix(64, 64);
  const k = rauschen(251, 26);
  platte(p, 0, 0, 64, 64, WEISS, 0.58, k);
  if (art === 0) {
    platte(p, 0, 46, 64, 18, STAHL, 0.45, k);
    for (let x = 0; x < 64; x++) p.set(x, 44, GIFT[3]), p.set(x, 45, GIFT[2]);
  } else if (art === 1) {
    for (let x = 0; x < 64; x++) for (let y = 50; y < 56; y++) p.set(x, y, y === 50 || y === 55 ? WEISS[1] : emi(y < 53 ? '#a8ffb0' : '#48d868'));
  } else {
    platte(p, 0, 46, 64, 18, STAHL, 0.45, k);
    schwall(p, 30, 22, 12, 253);
  }
  for (const [x, y] of [[3, 3], [59, 3]]) p.rect(x, y, 2, 2, WEISS[1]);
  fahnen(p, 255 + art, 0.1);
  return p;
}
const labordecke = (): Pix => {
  const k = rauschen(257, 22);
  return flaeche(WEISS, (x, y) => (x < 2 || y < 2 ? 0.16 : x === 2 || y === 2 ? 0.7 : 0.44 + (k(x, y) - 0.5) * 0.12));
};
/** Der Tank reicht vom Boden zur Decke: Sockel, zwei Felder mit dem, was darin schwimmt, Deckel */
const tank = (): Pix => {
  const p = new Pix(64, 192);
  const n = rauschen(261, 5),
    rng = mulberry32(262);
  for (let y = 0; y < 192; y++) for (let x = 0; x < 64; x++) {
    const r = Math.abs(x - 31.5) / 32;
    if (y < 26 || y > 160) {
      p.set(x, y, ton(STAHL, 0.72 - r * 0.6 + (y % 13 === 0 ? -0.25 : y % 13 === 1 ? 0.15 : 0), x, y));
      continue;
    }
    const t = 0.3 + (1 - r) * 0.25 + (n(x, y % 64) - 0.5) * 0.35 + (y > 120 ? 0.1 : 0);
    const G = ['#0a3a18', '#12602a', '#1f8c38', '#36b848', '#7ae860'];
    p.set(x, y, r > 0.94 ? STAHL[3] : emi(G[Math.max(0, Math.min(4, Math.floor(t * 5)))]));
  }
  // der Insasse: Kopf, Brustkorb, zu lange Arme
  const H = ramp('#041208', '#0a2410', '#17401c', '#2f6430');
  p.ball(32, 58, 10, 12, H);
  p.capsule(32, 70, 32, 112, 11, 7, H);
  p.capsule(23, 76, 14, 126, 4, 2, H);
  p.capsule(41, 76, 47, 130, 4, 2, H);
  p.capsule(29, 112, 25, 148, 4, 2, H);
  p.capsule(35, 112, 40, 150, 4, 2, H);
  for (let y = 78; y < 100; y += 5) p.line(25, y, 39, y + 1, H[0]);
  for (const x of [27, 35]) p.rect(x, 56, 3, 2, emi('#f2ffb0'));
  for (let i = 0; i < 26; i++) p.disc(6 + rng() * 52, 30 + rng() * 126, 1 + rng() * 1.4, 1 + rng() * 1.4, emi('#c8ffb0'));
  // Glanz auf dem Glas
  for (let y = 26; y < 161; y++) p.set(7, y, emi('#c9ffd0')), p.set(8, y, emi('#8ff0a0')), y % 3 && p.set(54, y, emi('#5cc870'));
  for (let x = 20; x < 44; x += 6) p.rect(x, 170, 3, 3, emi(x % 4 ? '#ffc44a' : '#6dff9c'));
  return p;
};
const labortisch = (oben: boolean): Pix => {
  const k = rauschen(271, 28);
  const p = new Pix(64, 64);
  if (oben) {
    platte(p, 0, 0, 64, 64, STAHL, 0.72, k);
    for (let i = 0; i < 90; i++) p.set((i * 37) % 64, (i * 23) % 64, STAHL[6]);
    return p;
  }
  p.rect(0, 0, 64, 64, 0x0a0c0e);
  platte(p, 0, 0, 64, 6, STAHL, 0.75, k);
  for (const x of [1, 32]) {
    platte(p, x, 8, 30, 52, WEISS, 0.5, k);
    p.rect(x + 8, 14, 14, 2, STAHL[2]);
    p.rect(x, 30, 30, 1, WEISS[1]);
    p.rect(x + 8, 35, 14, 2, STAHL[2]);
  }
  return p;
};

// ---------------------------------------------------------------- Rohbau

/** Sichtbeton: Abdrücke der Schalung, Löcher der Anker; `art` 1: mit Aufmaß des Vermessers, 2: Bewehrung liegt frei */
function sichtbeton(art: 0 | 1 | 2): Pix {
  const a = rauschen(281, 5),
    b = rauschen(282, 24);
  const p = flaeche(BETON, (x, y) => (x === 0 || y === 0 ? 0.24 : x === 1 || y === 1 ? 0.7 : 0.5 + (a(x, y) - 0.5) * 0.3 + (b(x, y) - 0.5) * 0.16 - (y % 16 === 0 ? 0.1 : 0)));
  for (const [x, y] of [[13, 15], [49, 15], [13, 47], [49, 47]]) p.disc(x, y, 3, 3, BETON[1]), p.disc(x, y, 1.6, 1.6, 0x08090b), p.set(x - 2, y + 2, BETON[5]);
  fahnen(p, 283, 0.22);
  if (art === 1) {
    for (let x = 0; x < 64; x++) if (x % 5) p.set(x, 32, 0xd86a1e);
    for (const [x0, y0, x1, y1] of [[24, 20, 40, 28], [40, 20, 24, 28], [28, 38, 28, 46], [32, 38, 38, 38], [38, 38, 32, 46], [32, 46, 38, 46]]) p.line(x0, y0, x1, y1, 0xd86a1e);
  }
  if (art === 2) {
    for (let y = 8; y < 60; y++) for (let x = 10; x < 54; x++) if (a(x + 5, y + 9) + b(x, y) * 0.2 > 0.5 + Math.hypot(x - 32, y - 32) / 120) p.set(x, y, BETON[(x + y) & 1 ? 0 : 1]);
    for (const x of [20, 32, 44]) for (let y = 6; y < 60; y++) p.set(x, y, ROST[3]), p.set(x + 1, y, ROST[1]);
    for (const y of [18, 40]) for (let x = 10; x < 54; x++) p.set(x, y, ROST[2 + (x & 1)]);
  }
  return p;
}
function estrich(art: 0 | 1 | 2): Pix {
  const a = rauschen(291, 4),
    b = rauschen(292, 20);
  const p = flaeche(BETON, (x, y) => 0.4 + (a(x, y) - 0.5) * 0.42 + (b(x, y) - 0.5) * 0.24);
  riss(p, 50, 8, 50, 17, BETON[0]);
  if (art === 1) for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (a(x + 21, y + 15) > 0.48) {
    const i = (y * 64 + x) * 4;
    for (let c = 0; c < 3; c++) p.d[i + c] = Math.round(p.d[i + c] * (c === 2 ? 0.6 : 0.42));
    p.d[i + 3] = WET;
  }
  if (art === 2) for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    // hereingewehter Schnee
    const s = a(x + 40, y + 30) + b(x, y) * 0.3;
    if (s > 0.58) p.set(x, y, [0x7f93ad, 0xaabdd2, 0xd3e1ee][s > 0.76 ? 2 : s > 0.66 ? 1 : 0]);
  }
  return p;
}
/** Trapezblech unter der nächsten Decke */
const trapez = (): Pix => flaeche(STAHL, (x, y) => [0.1, 0.16, 0.2, 0.3, 0.6, 0.52, 0.48, 0.44, 0.44, 0.42, 0.4, 0.3, 0.14, 0.08, 0.06, 0.06][x % 16] + (y % 32 < 2 ? 0.1 : 0));
/** Stahlstütze, rostrot grundiert */
const traeger = (): Pix => {
  const k = rauschen(301, 16);
  const p = flaeche(ROST, (x, y) => (x < 12 ? 0.72 - x * 0.01 : x > 51 ? 0.5 : x < 16 ? 0.1 : x > 47 ? 0.16 : 0.34) + (k(x, y) - 0.5) * 0.3);
  for (const y of [8, 24, 40, 56]) for (const x of [5, 57]) p.disc(x, y, 2, 2, ROST[4]), p.set(x + 1, y + 1, ROST[0]);
  return p;
};
const schalholz = (): Pix => {
  const n = rauschen(311, 4, 22);
  const p = flaeche(SCHAL, (x, y) => (y % 32 === 31 ? 0.06 : y % 32 === 0 ? 0.74 : 0.52 + (n(x, y * 2) - 0.5) * 0.42));
  for (const [x, y] of [[4, 6], [59, 6], [4, 38], [59, 38], [4, 25], [59, 57]]) p.rect(x, y, 2, 2, STAHL[2]);
  return p;
};
/** Bauplane: blau, an Ösen gerafft, dahinter drückt der Wind */
const plane = (): Pix => {
  const a = rauschen(321, 3);
  const p = flaeche(PLANE, (x, y) => 0.46 + Math.sin(x * 0.34 + a(x, y) * 7) * 0.2 + (a(y, x) - 0.5) * 0.3);
  for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x++) if (x % 2) p.set(x, y, PLANE[1]);
  for (let x = 6; x < 64; x += 16) p.disc(x, 4, 2, 2, STAHL[6]), p.disc(x, 4, 1, 1, 0x05080b);
  return p;
};
const zement = (oben: boolean): Pix => {
  const p = new Pix(64, 64);
  const k = rauschen(331, 14);
  p.rect(0, 0, 64, 64, SCHAL[0]);
  if (oben) {
    for (const y of [0, 32]) platte(p, 0, y, 63, 31, BETON, 0.66, k);
    lache(p, 40, 20, 16, 334);
    return p;
  }
  for (let j = 0; j < 4; j++) for (let i = -1; i < 2; i++) platte(p, i * 32 + (j & 1) * 16, j * 13, 31, 12, BETON, 0.62 + ((i + j) & 1) * 0.1, k), p.rect(i * 32 + (j & 1) * 16 + 8, j * 13 + 4, 14, 3, 0x2472a8);
  for (let x = 0; x < 64; x++) for (let y = 53; y < 64; y++) p.set(x, y, y < 56 || y > 61 ? SCHAL[y === 53 ? 4 : 2] : x % 28 < 8 ? SCHAL[2] : 0x0a0806);
  return p;
};

// ---------------------------------------------------------------- Dachgarten

/** Gras und Moos über dunkler Erde */
function gras(seed: number, kahl: number): Pix {
  const a = rauschen(seed, 4),
    rng = mulberry32(seed + 1);
  const p = flaeche(ERDE, (x, y) => 0.5 + (a(x + 7, y + 3) - 0.5) * 0.7);
  for (let i = 0; i < 1500; i++) {
    const x = Math.floor(rng() * 64),
      y = Math.floor(rng() * 64);
    if (a(x, y) < kahl) continue;
    const c = Math.floor(1 + rng() * 2.6 + (a(x, y) - 0.5) * 3);
    for (let k = 0; k < 3; k++) p.set((x + (k === 2 ? 1 : 0)) & 63, (y - k) & 63, MOOS[Math.max(0, Math.min(5, c + k - 1))]);
  }
  return p;
}
/** Bruchsteinplatten, in den Fugen wächst es */
function pfad(moos: number): Pix {
  const a = rauschen(351, 5),
    b = rauschen(352, 20);
  const p = new Pix(64, 64),
    rng = mulberry32(353);
  p.rect(0, 0, 64, 64, MOOS[1]);
  for (const [x, y, w, h, t] of [[1, 1, 36, 26, 0.5], [39, 1, 24, 18, 0.62], [39, 21, 24, 28, 0.44], [1, 29, 20, 34, 0.58], [23, 29, 14, 20, 0.5], [23, 51, 40, 12, 0.6]]) platte(p, x, y, w, h, PFLASTER, t, (u, v) => b(u, v) * 0.7 + a(u, v) * 0.6);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (a(x + 30, y) > 1 - moos) p.set(x, y, MOOS[1 + Math.floor(rng() * 2.2 + b(x, y) * 1.8)]);
  return p;
}
/** Weißer Stahl und Milchglas, der Efeu holt es sich */
function gewaechs(art: 0 | 1 | 2): Pix {
  const p = new Pix(64, 64);
  const k = rauschen(361, 20),
    a = rauschen(362 + art, 4),
    rng = mulberry32(363 + art);
  platte(p, 0, 0, 64, 64, WEISS, 0.42, k);
  for (let y = 0; y < 64; y++) for (let x = 7; x < 57; x++) if (y % 32 > 3) p.set(x, y, ton(TUERKIS, 0.24 + (k(x, y) - 0.5) * 0.3 + ((x + y) % 32 < 6 ? 0.18 : 0), x, y));
  fahnen(p, 365, 0.3);
  const dicht = [0.47, 0.6, 0.34][art];
  for (let i = 0; i < 620; i++) {
    const x = rng() * 64,
      y = rng() * 64;
    if (a(x, y) + (art === 0 ? (y / 64) * 0.2 : 0) < dicht + 0.06) continue;
    const c = Math.floor(rng() * 3);
    for (const [u, v, d] of [[0, 0, 2], [1, 0, 1], [-1, 0, 2], [0, 1, 0], [0, -1, 3], [1, 1, 0]]) p.set((Math.floor(x) + u) & 63, (Math.floor(y) + v) & 63, MOOS[Math.min(5, c + d)]);
  }
  return p;
}
const hecke = (oben: boolean): Pix => {
  const rng = mulberry32(371 + (oben ? 1 : 0)),
    a = rauschen(372, 4);
  const p = flaeche(MOOS, () => 0.06 + rng() * 0.12);
  for (let i = 0; i < 700; i++) {
    const x = Math.floor(rng() * 64),
      y = Math.floor(rng() * 64),
      c = Math.floor(rng() * 2.4 + a(x, y) * 2.2 + (oben ? 0.8 : 0.9 - y / 48));
    for (const [u, v, d] of [[0, 0, 1], [1, 0, 0], [0, 1, 0], [-1, 0, 1], [0, -1, 2]]) p.set((x + u) & 63, (y + v) & 63, MOOS[Math.max(0, Math.min(5, c + d))]);
  }
  return p;
};
const beet = (): Pix => {
  const p = new Pix(64, 64);
  const n = rauschen(381, 24, 4);
  for (let j = 0; j < 4; j++) platte(p, 0, j * 16, 64, 15, ERDE, 0.7, n), p.rect(0, j * 16 + 15, 64, 1, ERDE[0]);
  for (const x of [3, 58]) for (let y = 4; y < 64; y += 16) p.rect(x, y, 2, 2, STAHL[4]);
  const rng = mulberry32(382);
  for (let x = 0; x < 64; x++) for (let y = 0, h = 3 + rng() * 9; y < h; y++) p.set(x, y, MOOS[1 + Math.floor(rng() * 4)]);
  return p;
};

const tankteile = ((): ((n: number) => Pix) => {
  let g: Pix | null = null;
  return (n) => {
    g ??= tank();
    const o = new Pix(64, 64);
    o.d.set(g.d.subarray(n * 64 * 64 * 4, (n + 1) * 64 * 64 * 4));
    return o;
  };
})();

export const turmNeuFein: Fein = {
  [T.TU_MOSAIK]: () => spiegel(mosaik(TUERKIS, 211, { t: 0.5 }), POLISHED),
  [T.TU_MOSAIK_BLUT]: () => spiegel(mosaik(TUERKIS, 213, { t: 0.46, blut: true }), POLISHED),
  [T.TU_MOSAIK_W]: () => mosaik(CREME, 215, { t: 0.6, band: ROSA }),
  [T.TU_BAD0]: () => bad(true),
  [T.TU_BAD1]: () => bad(false),
  [T.TU_BAD_BLUT]: () => bad(true, 1),
  [T.TU_SPIND]: () => spind(false),
  [T.TU_SPIND_AUF]: () => spind(true),
  [T.TU_SAUNA]: () => sauna(false),
  [T.TU_SAUNA_B]: () => sauna(true),
  [T.TU_RAND]: beckenrand,
  [T.TU_LAB]: () => epoxid(0),
  [T.TU_LAB_GIFT]: () => epoxid(1),
  [T.TU_LAB_KANTE]: () => epoxid(2),
  [T.TU_LAB0]: () => kassette(0),
  [T.TU_LAB1]: () => kassette(1),
  [T.TU_LAB_BLUT]: () => kassette(2),
  [T.TU_LAB_DECKE]: labordecke,
  [T.TU_LABTISCH]: () => labortisch(false),
  [T.TU_LABTISCHP]: () => labortisch(true),
  [T.TU_TANK0]: () => tankteile(2),
  [T.TU_TANK1]: () => tankteile(1),
  [T.TU_TANK2]: () => tankteile(0),
  [T.TU_ROH0]: () => sichtbeton(0),
  [T.TU_ROH1]: () => sichtbeton(1),
  [T.TU_ROH2]: () => sichtbeton(2),
  [T.TU_ESTRICH]: () => estrich(0),
  [T.TU_ESTRICH_NASS]: () => estrich(1),
  [T.TU_ESTRICH_SCHNEE]: () => estrich(2),
  [T.TU_TRAPEZ]: trapez,
  [T.TU_TRAEGER]: traeger,
  [T.TU_SCHAL]: schalholz,
  [T.TU_PLANE]: plane,
  [T.TU_ZEMENT]: () => zement(false),
  [T.TU_ZEMENTP]: () => zement(true),
  [T.TU_GRAS]: () => gras(341, 0.3),
  [T.TU_GRAS2]: () => gras(345, 0.52),
  [T.TU_PFAD]: () => pfad(0.3),
  [T.TU_PFAD2]: () => pfad(0.5),
  [T.TU_GRUEN0]: () => gewaechs(0),
  [T.TU_GRUEN1]: () => gewaechs(1),
  [T.TU_GRUEN2]: () => gewaechs(2),
  [T.TU_HECKE]: () => hecke(false),
  [T.TU_HECKEP]: () => hecke(true),
  [T.TU_BEET]: beet,
};
