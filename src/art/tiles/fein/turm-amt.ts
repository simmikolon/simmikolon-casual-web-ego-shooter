// Corvin Tower, die Büroetagen: die Personalabteilung (Creme, Petrol, Senf) und die Bank mit ihrem Tresor (grüner Marmor, Messing, Stahl).
import { emi, hex, Pix, ramp, type Col } from '../../../gfx/pix';
import { mulberry32 } from '../../../core/util';
import { POLISHED, T } from '../ids';
import { schrift } from '../../deko/buero';
import { fahnen, flaeche, lache, platte, riss, schwall, ton } from './buero-werk';
import { spiegel } from './krypta-boeden';
import { rauschen } from './meissel';
import type { Fein } from './werk';

const CREME = ramp('#332d22', '#4d4534', '#665c45', '#7e7357', '#968a6a', '#aea281');
const PETROL = ramp('#071a20', '#0c2a33', '#134049', '#1c5964', '#2a7682', '#4599a2');
const SENF = ramp('#3a2609', '#5f3f10', '#8a5f19', '#b38127', '#d6a641', '#f0cd7c');
const GRAU = ramp('#15191f', '#1f252d', '#2c343e', '#3c4651', '#515d69', '#6b7884');
const NUSS = ramp('#140b07', '#25140d', '#3b2215', '#553220', '#70462d', '#8d5f3f');
const OLIV = ramp('#15180f', '#242a1a', '#363f28', '#4b5638', '#65724c', '#879568');
const PAPIER = ramp('#6a665c', '#938e81', '#b8b3a5', '#d5d1c5', '#ebe8df', '#fbfaf5');
const MESSING = ramp('#3d2a0e', '#6b4c19', '#9a7126', '#c8983a', '#ecc664', '#fff0b0');
const MARMOR = ramp('#04100c', '#081d16', '#0e2e23', '#174334', '#235c48', '#3a7c64');
const STAHL = ramp('#121519', '#20252c', '#313842', '#46505b', '#616d79', '#85929d', '#b0bcc5');
const SCHWARZ = hex('#050608');
const BLUT = hex('#520c10');

// ---------------------------------------------------------------- Personalabteilung

/** Nadelfilz in Platten, jede gegen die nächste gedreht; ein senfgelber Faden zieht sich hindurch */
function filz(blut: boolean): Pix {
  const k = rauschen(801, 32),
    a = rauschen(802, 4);
  const p = flaeche(GRAU, (x, y) => {
    const quer = (x >> 5) ^ (y >> 5);
    return 0.5 + ((quer ? x : y) % 4 < 2 ? 0.07 : -0.07) + (k(x, y) - 0.5) * 0.3 + (a(x, y) - 0.5) * 0.2 - (x % 32 === 0 || y % 32 === 0 ? 0.18 : 0);
  });
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if ((((x >> 5) ^ (y >> 5) ? x : y) & 31) === 21 && k(x, y) > 0.3) p.set(x, y, ton(SENF, 0.42, x, y));
  if (blut) lache(p, 30, 33, 26, 803);
  return p;
}
/** Wand: unten Nussbaum, darüber Creme, dazwischen ein Streifen Petrol */
function wand(unten: boolean, art: 0 | 1 | 2 = 0): Pix {
  const k = rauschen(811, 22),
    n = rauschen(812, 4, 26);
  const p = flaeche(CREME, (x, y) => 0.56 + (k(x, y) - 0.5) * 0.13);
  if (unten) {
    for (const x of [0, 32]) platte(p, x, 32, 32, 27, NUSS, 0.5, n);
    p.rect(0, 59, 64, 5, NUSS[0]), p.rect(0, 59, 64, 1, NUSS[4]);
    for (let x = 0; x < 64; x++) for (let y = 22; y < 31; y++) p.set(x, y, ton(PETROL, y === 22 ? 0.9 : y === 30 ? 0.1 : 0.56 + (k(x, y) - 0.5) * 0.2, x, y));
  }
  fahnen(p, 813 + art, art ? 0.4 : 0.2);
  if (art === 1) schwall(p, 30, 15, 12, 815);
  if (art === 2) {
    // ein Plakat: der Rabe, und was er von einem hält
    p.rect(12, 6, 40, 52, NUSS[1]), p.rect(14, 8, 36, 48, PETROL[1]);
    for (let y = 8; y < 40; y++) for (let x = 14; x < 50; x++) p.set(x, y, ton(SENF, 0.9 - Math.hypot(x - 32, y - 24) / 26, x, y));
    p.ball(31, 26, 9, 11, [SCHWARZ]), p.ball(34, 17, 6, 6, [SCHWARZ]), p.tri(38, 14, 47, 18, 38, 20, SCHWARZ), p.rect(35, 16, 2, 2, emi('#ffe070'));
    schrift(p, 'SMILE', 18, 44, 1, () => PAPIER[5]);
  }
  return p;
}
/** Aktenschrank: je Schritt zwei Schubladen; `auf`: eine steht offen, und zwischen den Mappen steckt eine Hand */
function akte(auf: boolean): Pix {
  const k = rauschen(821, 24);
  const p = flaeche(OLIV, () => 0.05);
  for (const x of [1, 33]) for (const y of [1, 33]) {
    platte(p, x, y, 30, 30, OLIV, 0.56, k);
    p.rect(x + 9, y + 6, 12, 6, PAPIER[4]), p.rect(x + 10, y + 8, 8, 1, GRAU[2]);
    platte(p, x + 9, y + 17, 12, 4, STAHL, 0.7);
  }
  fahnen(p, 823, 0.24);
  if (auf) {
    p.rect(33, 1, 30, 30, SCHWARZ);
    for (let i = 0; i < 9; i++) p.rect(35 + i * 3, 9 + ((i * 7) % 5), 2, 20, [PAPIER[3], SENF[4], PAPIER[4], PETROL[4]][i % 4]);
    platte(p, 32, 24, 32, 9, OLIV, 0.74), p.rect(43, 27, 10, 3, STAHL[5]);
    for (let i = 0; i < 4; i++) p.capsule(44 + i * 2.6, 20, 42 + i * 3.4, 29, 1.3, 1.1, CREME);
    for (const x of [45, 50]) p.rect(x, 30, 1, 14, BLUT);
  }
  return p;
}
const akteOben = (): Pix => {
  const k = rauschen(831, 24),
    rng = mulberry32(832);
  const p = flaeche(OLIV, (x, y) => 0.6 + (k(x, y) - 0.5) * 0.16 - (x === 0 || y === 0 ? 0.3 : 0));
  for (let i = 0; i < 5; i++) {
    const x = 4 + rng() * 38,
      y = 4 + rng() * 34;
    p.rect(x + 1, y + 2, 20, 24, OLIV[1]), p.rect(x, y, 20, 24, PAPIER[3 + (i % 3)]);
    for (let j = 4; j < 20; j += 3) p.rect(x + 3, y + j, 8 + ((i * 5 + j) % 7), 1, GRAU[4]);
  }
  p.disc(44, 46, 6, 6, BLUT);
  return p;
};
/** Stellwand, mit Stoff bespannt; oben klemmen Zettel */
const stellwand = (oben: boolean): Pix => {
  const k = rauschen(841, 32),
    a = rauschen(842, 5);
  if (oben) return flaeche(GRAU, (x, y) => 0.7 + (k(x, y) - 0.5) * 0.14 - (x % 32 === 0 ? 0.3 : 0));
  const p = flaeche(PETROL, (x, y) => 0.52 + ((x + y) & 1 ? 0.07 : -0.07) + (k(x, y) - 0.5) * 0.26 + (a(x, y) - 0.5) * 0.2);
  p.rect(0, 0, 64, 3, STAHL[4]), p.rect(0, 3, 64, 1, STAHL[1]), p.rect(0, 58, 64, 6, STAHL[2]), p.rect(0, 58, 64, 1, STAHL[5]);
  for (const x of [0, 62]) p.rect(x, 0, 2, 64, STAHL[3]);
  for (const [x, y, w, h, c] of [[9, 9, 13, 15, PAPIER[4]], [26, 12, 10, 10, SENF[4]], [41, 8, 14, 18, PAPIER[3]]] as [number, number, number, number, Col][]) {
    p.rect(x + 1, y + 1, w, h, PETROL[0]), p.rect(x, y, w, h, c), p.set(x + (w >> 1), y + 1, emi('#58e0ff'));
    for (let j = 4; j < h - 2; j += 3) p.rect(x + 2, y + j, w - 5, 1, GRAU[3]);
  }
  return p;
};
/** Empfangspult: Seite und Platte mit Stempel, Formularen, Fingerspuren */
const pult = (oben: boolean): Pix => {
  const n = rauschen(851, 4, 28);
  const p = flaeche(NUSS, (x, y) => 0.58 + (n(oben ? y : x, oben ? x : y) - 0.5) * 0.34);
  if (!oben) {
    p.rect(0, 0, 64, 4, NUSS[5]), p.rect(0, 4, 64, 2, NUSS[0]);
    for (let x = 0; x < 64; x++) for (let y = 16; y < 26; y++) p.set(x, y, ton(PETROL, y === 16 ? 0.9 : 0.5, x, y));
    p.rect(0, 58, 64, 6, NUSS[0]);
    return p;
  }
  for (const [x, y] of [[6, 8], [14, 12], [36, 30]]) {
    p.rect(x + 1, y + 1, 20, 26, NUSS[1]), p.rect(x, y, 20, 26, PAPIER[4]);
    for (let j = 4; j < 22; j += 3) p.rect(x + 3, y + j, 13 - (j % 5), 1, GRAU[3]);
    p.disc(x + 14, y + 20, 3.4, 3.4, PETROL[4]), p.disc(x + 14, y + 20, 2.2, 2.2, PAPIER[4]);
  }
  p.ball(48, 14, 6, 6, NUSS), p.ball(48, 13, 3, 3, MESSING);
  lache(p, 16, 52, 10, 853);
  return p;
};
/** Das Organigramm des Hauses: Kästchen an Linien, die meisten durchgestrichen (zwei Kacheln hoch: 0 oben, 1 unten) */
function organigramm(teil: 0 | 1): Pix {
  const p = flaeche(PAPIER, () => 0.74);
  const k = rauschen(861, 14);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) p.set(x, y, ton(PAPIER, 0.72 + (k(x, y) - 0.5) * 0.14, x, y));
  const kasten = (x: number, y: number, tot: boolean): void => {
    p.rect(x, y, 15, 12, GRAU[2]), p.rect(x + 1, y + 1, 13, 10, PAPIER[5]), p.disc(x + 4, y + 5, 2, 2.4, GRAU[4]), p.rect(x + 8, y + 3, 5, 1, GRAU[3]), p.rect(x + 8, y + 6, 4, 1, GRAU[3]);
    if (tot) for (let i = 0; i < 15; i++) p.rect(x + i, y + Math.round(i * 0.8), 2, 2, BLUT), p.rect(x + 14 - i, y + Math.round(i * 0.8), 2, 2, BLUT);
  };
  if (teil === 0) {
    p.rect(0, 0, 64, 3, STAHL[4]);
    p.rect(31, 20, 1, 44, GRAU[2]), p.rect(8, 34, 48, 1, GRAU[2]);
    p.rect(22, 7, 20, 15, MESSING[3]), p.rect(23, 8, 18, 13, SCHWARZ), p.ball(32, 15, 4, 4.5, GRAU), p.tri(35, 13, 41, 15, 35, 17, MESSING[4]), p.set(33, 14, emi('#ffd24a'));
    for (const [x, t] of [[1, 1], [24, 1], [47, 0]]) p.rect(x + 7, 34, 1, 8, GRAU[2]), kasten(x, 42, !!t);
  } else {
    p.rect(0, 61, 64, 3, STAHL[3]);
    p.rect(8, 0, 1, 24, GRAU[2]), p.rect(31, 0, 1, 24, GRAU[2]), p.rect(54, 0, 1, 24, GRAU[2]);
    for (const [x, y, t] of [[1, 6, 1], [24, 6, 1], [47, 6, 1], [1, 26, 1], [24, 26, 0], [47, 26, 1]]) kasten(x, y, !!t);
    for (const [x, l] of [[10, 18], [34, 12], [52, 22]]) p.rect(x, 38, 1, l, BLUT);
  }
  return p;
}

// ---------------------------------------------------------------- Bank und Tresor

/** Schalterhalle: dunkelgrüner Marmor, Messing in den Fugen */
const halle = (rosette: boolean): Pix => {
  const a = rauschen(901, 3),
    b = rauschen(902, 8);
  const p = flaeche(MARMOR, (x, y) => 0.44 + (a(x, y) - 0.5) * 0.5);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    if (Math.abs(a(x, y) + b(x, y) * 0.3 - 0.64) < 0.012) p.set(x, y, MARMOR[5]);
    if (x < 2 || y < 2) p.set(x, y, MESSING[x === 0 || y === 0 ? 3 : 1]);
    const r = Math.abs(x - 32.5) + Math.abs(y - 32.5);
    if (rosette && ((r > 22 && r < 25) || r < 7)) p.set(x, y, MESSING[r < 4 ? 4 : 3]);
  }
  return spiegel(p, POLISHED);
};
function hallenwand(art: 0 | 1 | 2): Pix {
  const a = rauschen(911, 3),
    b = rauschen(912, 9);
  const p = flaeche(MARMOR, (x, y) => 0.5 + (a(x, y) - 0.5) * 0.44 + (b(x, y) - 0.5) * 0.1);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (Math.abs(a(x, y) - b(y, x) * 0.3 - 0.33) < 0.01) p.set(x, y, MARMOR[5]);
  for (const x of [0, 32]) p.rect(x, 0, 1, 64, MARMOR[0]), p.rect(x + 1, 0, 1, 64, MARMOR[4]);
  if (art === 0) platte(p, 0, 50, 64, 14, [SCHWARZ, MARMOR[0], MARMOR[1], MARMOR[2]], 0.5), p.rect(0, 48, 64, 2, MESSING[3]);
  if (art === 2) {
    for (let y = 0; y < 20; y++) for (let x = 0; x < 64; x++) p.set(x, y, ton(MESSING, 0.46 + Math.sin((y / 20) * 9.4) * 0.28, x, y));
    for (let x = 4; x < 64; x += 16) p.ball(x + 4, 10, 4, 4, MESSING), p.rect(x + 3, 9, 1, 1, SCHWARZ), p.rect(x + 5, 9, 1, 1, SCHWARZ);
  }
  return p;
}
/** Panzerstahl: genietete Platten, in der Mitte ein Riegel */
function panzer(art: 0 | 1): Pix {
  const k = rauschen(921, 26),
    a = rauschen(922, 3);
  const p = flaeche(STAHL, () => 0.08);
  platte(p, 1, 1, 62, 62, STAHL, 0.44, (x, y) => k(x, y) * 0.7 + a(x, y) * 0.5);
  platte(p, 7, 7, 50, 50, STAHL, 0.56, (x, y) => k(x, y) * 0.7 + a(x, y) * 0.5);
  for (const u of [4, 18, 32, 46, 60]) for (const [x, y] of [[u, 4], [u, 60], [4, u], [60, u]]) p.disc(x, y, 1.8, 1.8, STAHL[5]), p.set(x - 1, y - 1, STAHL[6]), p.set(x + 1, y + 1, STAHL[1]);
  if (art === 1) {
    platte(p, 0, 24, 64, 16, STAHL, 0.68, k);
    p.ball(32, 32, 11, 11, STAHL), p.ball(32, 32, 7, 7, MESSING), p.rect(31, 27, 2, 10, SCHWARZ);
  }
  fahnen(p, 925 + art, 0.24);
  return p;
}
const panzerboden = (): Pix => {
  const k = rauschen(931, 20);
  const p = flaeche(STAHL, (x, y) => 0.3 + (k(x, y) - 0.5) * 0.14 + (x === 0 || y === 0 ? -0.2 : x === 1 || y === 1 ? 0.2 : 0));
  for (let y = 4; y < 62; y += 8) for (let x = 4; x < 62; x += 8) for (let i = -2; i < 3; i++) p.set(x + i, y + (((x + y) >> 3) & 1 ? i : -i), STAHL[4]);
  return spiegel(p, POLISHED);
};
/** Kurstafel über die ganze Wand: bernsteinfarbene und grüne Ziffern, die meisten fallen */
function kurse(seed: number): Pix {
  const p = flaeche(STAHL, () => 0.02),
    rng = mulberry32(seed);
  const NAMEN = ['CRVN', 'BONE', 'ASH', 'SOUL', 'GOLD', 'MEAT', 'RAVN', 'DUST'];
  for (let j = 0; j < 6; j++) {
    const y = 4 + j * 10,
      steigt = rng() < 0.25;
    schrift(p, NAMEN[(j + seed) % 8], 2, y, 1, () => emi('#c87a1c'));
    schrift(p, String(Math.floor(rng() * 899 + 100)), 30, y, 1, () => emi(steigt ? '#2ec070' : '#d89a2c'));
    if (steigt) p.tri(54, y + 6, 61, y + 6, 57.5, y, emi('#2ec070'));
    else p.tri(54, y, 61, y, 57.5, y + 6, emi('#4a8cc8'));
  }
  return p;
}
/** Kurve auf einem Schirm: Sie geht seit Heiligabend nur noch nach unten */
const kurve = (rechts: boolean): Pix => {
  const p = flaeche(STAHL, () => 0.02),
    k = rauschen(951, 9);
  for (let x = 0; x < 64; x++) for (let y = 0; y < 64; y++) if (x % 16 === 0 || y % 16 === 0) p.set(x, y, hex('#0c2a30'));
  for (let x = 0; x < 64; x++) {
    const u = (x + (rechts ? 64 : 0)) / 128;
    const y = 8 + u * u * 42 + (k(x, rechts ? 40 : 9) - 0.5) * 14;
    for (let q = y; q < 62; q++) if ((q + x) % 3 === 0) p.set(x, q, emi('#0e4a58'));
    p.rect(x, y, 2, 2, emi('#48d8f0'));
  }
  return p;
};
/** Schalter: Marmor, oben das Messinggitter */
const schalter = (oben: boolean): Pix => {
  const p = hallenwand(1);
  if (oben) {
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (x < 2 || x > 61 || y < 2 || y > 61) p.set(x, y, MESSING[3]);
    for (let i = 0; i < 9; i++) p.disc(12 + ((i * 17) % 42), 10 + ((i * 23) % 44), 3, 3, MESSING[3 + (i & 1)]);
    p.rect(20, 26, 22, 12, PAPIER[3]), p.rect(23, 29, 14, 1, GRAU[3]), p.rect(23, 32, 10, 1, GRAU[3]);
    lache(p, 46, 46, 11, 963);
    return p;
  }
  p.rect(0, 0, 64, 5, MESSING[4]), p.rect(0, 5, 64, 1, MESSING[0]);
  for (let x = 4; x < 64; x += 7) p.rect(x, 9, 2, 40, MESSING[x % 14 < 7 ? 4 : 2]);
  for (const y of [9, 28, 48]) p.rect(2, y, 60, 2, MESSING[3]);
  return p;
};
const lichtraster = (): Pix => {
  const k = rauschen(971, 20);
  const p = flaeche(STAHL, (x, y) => (x % 32 < 2 || y % 32 < 2 ? 0.5 : 0.16 + (k(x, y) - 0.5) * 0.1));
  for (const [x, y] of [[16, 16], [48, 48]]) p.rect(x - 7, y, 15, 2, emi('#8cd8e8'));
  riss(p, 40, 10, 20, 973, STAHL[0]);
  return p;
};

export const turmAmtFein: Fein = {
  [T.TU_HR_TEPPICH]: () => filz(false),
  [T.TU_HR_TEPPICH_BLUT]: () => filz(true),
  [T.TU_HR_WAND0]: () => wand(true),
  [T.TU_HR_WAND1]: () => wand(false),
  [T.TU_HR_WAND_BLUT]: () => wand(true, 1),
  [T.TU_HR_PLAKAT]: () => wand(false, 2),
  [T.TU_HR_AKTE]: () => akte(false),
  [T.TU_HR_AKTE_AUF]: () => akte(true),
  [T.TU_HR_AKTEP]: akteOben,
  [T.TU_HR_STELL]: () => stellwand(false),
  [T.TU_HR_STELLP]: () => stellwand(true),
  [T.TU_HR_PULT]: () => pult(false),
  [T.TU_HR_PULTP]: () => pult(true),
  [T.TU_HR_TAFEL0]: () => organigramm(0),
  [T.TU_HR_TAFEL1]: () => organigramm(1),
  [T.TU_VA_HALLE]: () => halle(false),
  [T.TU_VA_ROSETTE]: () => halle(true),
  [T.TU_VA_WAND0]: () => hallenwand(0),
  [T.TU_VA_WAND1]: () => hallenwand(1),
  [T.TU_VA_WAND2]: () => hallenwand(2),
  [T.TU_VA_PANZER0]: () => panzer(0),
  [T.TU_VA_PANZER1]: () => panzer(1),
  [T.TU_VA_BODEN]: panzerboden,
  [T.TU_VA_KURSE0]: () => kurse(1),
  [T.TU_VA_KURSE1]: () => kurse(4),
  [T.TU_VA_KURVE0]: () => kurve(false),
  [T.TU_VA_KURVE1]: () => kurve(true),
  [T.TU_VA_SCHALTER]: () => schalter(false),
  [T.TU_VA_SCHALTERP]: () => schalter(true),
  [T.TU_VA_DECKE]: lichtraster,
};
