// Station 4: die Glutgruft. Eine Insel aus Obsidian in kochender Glut, dahinter ist ein Totengesicht in die Wand gehauen, so hoch wie ein
// Haus. Aus seinen Augen läuft die Glut in den See. Weiter geht es nur durch seinen Mund.
import { MASK_W, T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, type Seg, h2 } from '../../arena';
import { AMBER, CYAN, VIOLET } from '../common';
import { GLUT } from '../level/farben';
import { ALTAR, block, durchgang, treppe } from '../level/stein';
import { type Bau, EAST, NORTH, SOUTH, WEST } from '../level/werk';

/**
 *   # Mauer   N X A M K Schauseite (immer höher)   Y Glutfall aus den Augen   G Mund   Q V Fallgitter
 *   , Halle   P Pfeiler   . Ufer und Vorhof   = Steg   ~ Glut   v Glutrinne   g Rost   o Obsidian   : Runenring   B Altar   I Stele
 *   R r Säulenstümpfe   s Stufen   q Brüstung   D Sockel   S Sarkophag
 */
const MAP = [
  '################VV################',
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#',
  '#,,SS,,,,,,,,,,,,,,,,,,,,,,,,SS,,#',
  '#,,,P,,,,,P,,,,,,,,,,,,P,,,,,P,,,#',
  '#................................#',
  '#................................#',
  '#...~~~~~~~~~~======~~~~~~~~~~...#',
  '#...~~~~~~~~~~======~~~~~~~~~~...#',
  '#...~~r~~~~~oooooooooo~~~~~R~~...#',
  '#...~~~~~~oooooooooooooo~~~~~~...#',
  '#...~~~~~~oooo::::::oooo~~~~~~...#',
  '#...~~~~~Iooooo::::ooooI~~~~~~...#',
  '#....====ooooo:oBBo:ooooo====....#',
  '#....====ooooo:oBBo:ooooo====....#',
  '#...~~~~~Iooooo::::ooooI~~~~~~...#',
  '#...~~~~~~oooo::::::oooo~~~~~~...#',
  '#...~~~~~~oooooooooooooo~~~~~~...#',
  '#...~~R~~~~~oooooooooo~~~~~r~~...#',
  '#...~~~~~~~~~~~====~~~~~~~~~~~...#',
  '#...~~~~~~~~~~~====~~~~~~~~~~~...#',
  '#.............g....g.............#',
  '#.............v....v.............#',
  '#qqqqqqsssssssvssssvsssssssqqqqqq#',
  '#D............g....g............D#',
  '#D............v....v............D#',
  '#NNNNXXXAAAMMMYGGGGYMMMAAAXXXNNNN#',
  '#NNNNXXXAAAMMMMKQQKMMMMAAAXXXNNNN#',
];
const C = 17;
const at = (x: number, z: number): string => MAP[z]?.[x] ?? '#';
/** Höhe des Vorhofs vor der Maske */
const UP = 0.5;

const pflaster = (x: number, z: number): number => {
  const r = h2(x + 5, z + 11);
  return z > 21 ? (r < 0.6 ? T.KR_FORE : T.KR_FORE2) : T.KR_PAVE0 + (r < 0.32 ? 0 : r < 0.62 ? 2 : r < 0.8 ? 4 : r < 0.9 ? 1 : 3);
};
const MAUER = 4,
  GEWOELBE = 2.5,
  MASKE = 10;
const mauer =
  (k: number) =>
  (x: number, z: number, dx: number, dz: number): number => {
    const r = h2(x * 7 + 3 + k * 13, z * 3 + 5);
    if (at(x - dx, z - dz) === ',') return k === 0 ? (r < 0.4 ? T.KR_URNS : r < 0.7 ? T.KR_URNS2 : T.BASALT) : k === 1 ? (r < 0.35 ? T.KR_BLIND_LIT : T.KR_BLIND) : T.BASALT2;
    if (k === 0) return r < 0.14 ? T.KR_FLAME : r < 0.3 ? T.BASALT_CRACK : r < 0.36 ? T.EMBER_RUNE : T.BASALT;
    return k === 3 ? T.KR_FRIES : k === 1 ? (r < 0.25 ? T.KR_BLIND_LIT : T.KR_BLIND) : r < 0.14 ? T.BASALT_CRACK : T.BASALT2;
  };
const attika = (x: number, z: number): number => ((x + z) % 3 === 0 ? T.KR_ATTIC : T.KR_ATTIC_LIT);
const STURZ: Seg[] = [
  { y0: GEWOELBE, y1: 3, tex: T.EMBER_TRIM },
  { y0: 3, y1: MAUER, tex: attika },
];
/** Schauseite der Höhe h; `maske`: hier sitzt das Gesicht, zwölf Kacheln breit und zehn hoch */
const schau = (h: number, von = 0, maske = false): Seg[] =>
  Array.from({ length: h - Math.floor(von) }, (_, i) => {
    const y = Math.floor(von) + i;
    return {
      y0: Math.max(y, von),
      y1: y + 1,
      tex: (x: number, _z: number, dx: number): number => (maske && dx === 0 ? T.KR_MASK + (h - 1 - y) * MASK_W + (x - C + MASK_W / 2) : y === h - 1 ? T.KR_FRIES : dx === 0 && [7, 10, 23, 26].includes(x) ? T.KR_LISENE : T.KR_FACE),
    };
  });
const front = (h: number, maske = false): CellType => ({ solid: true, height: h, ceil: 0, segs: schau(h, 0, maske) });
const stumpf = (h: number): CellType =>
  block(h, 0, T.KR_STUMPTOP, {
    footTex: T.LAVARIM,
    segs: [
      { y0: 0, y1: 1, tex: T.KR_STUMP },
      { y0: 1, y1: h, tex: T.KR_STUMP2 },
    ],
  });

const cells: Record<string, CellType> = {
  '#': { solid: true, height: MAUER, ceil: 0, segs: [0, 1, 2, 3].map((k) => ({ y0: k, y1: k + 1, tex: mauer(k) })) },
  N: front(5),
  X: front(6),
  A: front(8),
  M: front(MASKE, true),
  K: front(MASKE, true),
  Y: { solid: true, height: MASKE, ceil: 0, footTex: T.LAVAFALL, segs: [{ y0: 0, y1: 6, tex: T.LAVAFALL }, ...schau(MASKE, 6, true)] },
  G: { solid: false, height: 0, ceil: GEWOELBE, floorTex: (x) => (x === 15 ? T.KR_PATH_L : x === 18 ? T.KR_PATH_R : T.KR_PATH), ceilTex: T.KR_COFFER, over: MASKE, lintel: schau(MASKE, GEWOELBE, true) },
  Q: durchgang(MASKE, T.BASALT2, T.KR_DAIS, true),
  V: durchgang(MAUER, T.BASALT2, T.KR_DAIS, true),
  P: {
    solid: true,
    height: MAUER,
    ceil: 0,
    segs: [{ y0: 0, y1: 1, tex: T.KR_PIER }, { y0: 1, y1: 2, tex: T.KR_PIER2 }, { y0: 2, y1: GEWOELBE, tex: T.KR_PIER3 }, ...STURZ],
  },
  S: block(0.5, T.SARC, T.SARCTOP, { roofTex: T.VAULT }),
  q: block(0.5, T.KR_BALU, T.KR_CAP),
  D: block(0.5, T.KR_SOCKEL, T.KR_CAP),
  I: block(1.5, T.OBSIDIAN, T.KR_OBS),
  R: stumpf(1.25),
  r: stumpf(2),
  B: ALTAR,
  ',': { solid: false, height: 0, ceil: GEWOELBE, floorTex: pflaster, ceilTex: T.VAULT, over: MAUER, lintel: STURZ },
  '.': { solid: false, height: 0, ceil: 0, floorTex: pflaster, riserTex: T.KR_RETAIN },
  '=': { solid: false, height: 0, ceil: 0, floorTex: T.KR_BRIDGE },
  g: { solid: false, height: 0, ceil: 0, floorTex: T.GRATE, riserTex: T.KR_RETAIN },
  o: { solid: false, height: 0, ceil: 0, floorTex: (x, z) => (h2(x + 3, z + 17) < 0.24 ? T.KR_OBS2 : T.KR_OBS) },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.KR_OBS_RUNE },
  '~': { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true },
  v: { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true, riserTex: T.LAVAFALL },
  s: treppe(0, 1, T.KR_STEP, T.KR_RISER),
};

export const GLUTGRUFT: Bau = {
  map: MAP,
  hoehe: (c, _x, z) => (z > 22 || c === 'q' ? 2 : 0),
  cells,
  richte: (w) => {
    const fern = { far: true };
    const feuer = (phase: number) => ({ frames: 4, rate: 9, phase });
    const wachs = (phase: number) => ({ frames: 3, rate: 8, phase, tint: [0.62, 0.56, 0.5] as RGB });
    w.lampe('crystal', C, 13, 0.72, 0.78, 9, VIOLET);

    // ---- die Maske: ihr Zackenkranz, Banner, Wächter und Becken
    w.wand('kr_krone', C, UP + MASKE, 24.97, 384, NORTH, fern);
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      const innen = s < 0 ? EAST : WEST;
      w.wand('kr_banner', m(9.5), UP + 6.2, 24.95, 36, NORTH, { ...fern, hang: true, frames: 4, rate: 3, phase: s, wind: true });
      w.wand('kr_banner', m(6.5), UP + 4.6, 24.95, 36, NORTH, { ...fern, hang: true, frames: 4, rate: 3, phase: s + 2, wind: true });
      w.put('kr_waechter', m(8.6), 24.2, 64, fern);
      w.put('kr_becken', m(1.5), 24, 84, { ...fern, ...feuer(s) });
      w.schein(m(2), 23.7, 1.3, 8.5, AMBER, 1.2);
      w.schein(m(14.5), 23.6, 3, 8, GLUT, 0.8);
      w.dunst('fume', m(14.5), 24.4);
      // kalte Flammen auf den Stelen der Insel, Fackeln an den Mauern
      w.put('kr_kalt', m(9.5), 11.5, 40, feuer(s));
      w.schein(m(9.8), 11.5, 0.8, 6.5, CYAN, 1);
      w.put('kr_schale', m(9.5), 14.5, 40, feuer(s + 1));
      w.schein(m(9.8), 14.5, 0.8, 6.5, AMBER, 0.95);
      w.fackel(m(1), 7.5, -s, 0, 'c', 1);
      w.fackel(m(1), 13, -s, 0, 'o', 1);
      w.fackel(m(1), 18.5, -s, 0, 'c', 1);
      // Halle: Könige auf ihren Särgen, Ampeln, Urnen
      w.wand('kr_liegend', m(4), 0.5, 2.5, 62, SOUTH);
      w.wand('kr_maske', m(4), 1.2, 1.04, 30, SOUTH, { glow: 0.12 });
      w.put('kh_kerzen', m(5.6), 1.7, 38, wachs(s));
      w.hoch('kr_ampel', m(7.5), GEWOELBE, 2, 26, { hang: true, ...feuer(s) });
      w.hoch('kr_ampel', m(13), GEWOELBE, 2, 26, { hang: true, ...feuer(s + 1) });
      w.schein(m(7.5), 2, 1.5, 5.6, AMBER, 0.85);
      w.schein(m(13), 2, 1.5, 5.6, AMBER, 0.85);
      w.wand('kr_bogen4', m(8), GEWOELBE, 4.03, 128, SOUTH, { hang: true });
      w.put('kr_urne0', m(1.6), 1.5, 26);
      w.put('kr_urne2', m(2.2), 1.5, 26);
      w.put('hhand0', m(6.6), 10.4, 17, {}, -0.2);
      w.put('hhand1', m(12.2), 18.5, 17, {}, -0.2);
      w.wand('hgerippe', m(1.03), 0.6, 10.4, 26, innen);
      w.wand('hrechen', m(1.03), 1.1, 16, 54, innen);
    }
    w.put('hopfer1', 12.4, 16.4, 30);
    w.put('hopfer0', 21.8, 10, 30);
    w.put('kr_asche0', 20.6, 16, 46);
    w.put('kr_asche1', 12.6, 9.4, 46);
    w.put('hrest0', 30.4, 5.2, 40);
    w.put('hleiche0', 2.8, 20.6, 42);
    w.put('hleiche1', 27.4, 20.8, 34);
    w.put('hkreuz', 30.8, 20.4, 46);
    w.put('hrad', 3.2, 5.2, 54, fern);
    w.put('kr_asche1', 24.6, 23.6, 46);
    w.put('hrest1', 9.6, 23.4, 40);
    w.put('hpfahl0', 12.6, 23.4, 15);
    w.put('hpfahl1', 21.4, 23.4, 15);

    // ---- festes Licht: das Feuer holt die Maske von unten heraus, der Mond streift ihre Stirn
    for (const s of [-1, 1]) {
      w.strahl(C + s * 2.5, UP + 1.2, 21.6, 13, GLUT, 1.9, [s * 0.1, 1, 0.6], 0.95);
      w.strahl(C + s * 7, UP + 0.9, 21.4, 12, GLUT, 1.5, [0, 1, 0.65], 1);
      w.strahl(C + s * 2.5, UP + 6.2, 24.2, 14, [1, 0.5, 0.14], 0.9, [s * 0.12, -1, -1], 0.6);
      w.strahl(C + s * 6, 7.8, 17, 14, [0.42, 0.46, 0.8], 1.6, [-s * 0.2, 0, 1], 0.95);
    }
  },
};
/** Wo Glutechsen am Ufer sitzen */
export const ECHSEN: [number, number][] = [[3.6, 7.6], [10.5, 9.4], [23.5, 9.5], [30.4, 8.6], [12.4, 17.4], [21.6, 17.4], [3.6, 16.4], [30.4, 17.6], [8.4, 12.4], [25.6, 13.6], [13.4, 20.4], [20.6, 20.5]];
