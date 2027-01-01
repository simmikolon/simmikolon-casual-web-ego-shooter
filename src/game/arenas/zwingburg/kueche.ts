// Station 4: die Hexenküche. Hinter dem Maul des Kolosses beginnt die Burg, und hier wird gekocht, was sie hinunterlässt. Zwei Herde brennen
// an der Südwand, in den Bottichen steht grüner Sud, und an den Balken hängt der Vorrat.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, type Tex, h2 } from '../../arena';
import { GHOST, VIOLET } from '../common';
import { GLUT, KERZE, SUD } from '../level/farben';
import { ALTAR, block, durchgang, mauer, offen, streu, wahl } from '../level/stein';
import { type Bau, EAST, NORTH, SOUTH, WEST } from '../level/werk';

/**
 *   H Wand   I Herd   p Pfosten   X Regal   T Tisch   C Bottich mit Sud   a Nische   . Platten   , Sudrinne   : Runenring   B Altar   V O Fallgitter
 */
const MAP = [
  'HHHHHHHHHHHHVVHHHHHHHHHHHH',
  'HHHXX................XXHHH',
  'HHHX..................XHHH',
  'HHH....................HHH',
  'HHH...p............p...HHH',
  'HHH.TT..............CC.HHH',
  'HHH.TT..............CC.HHH',
  'HHH.......::::::.......HHH',
  'Haa.......:....:.......aaH',
  'Haa.......:.BB.:.......aaH',
  'Haa.......:.BB.:.......aaH',
  'Haa.......:....:.......aaH',
  'HHH.......::::::.......HHH',
  'HHH.CC..............TT.HHH',
  'HHH.CC..............TT.HHH',
  'HHH...p............p...HHH',
  'HHH....................HHH',
  'HHHX..................XHHH',
  'HHHHHIIIIHHHOOHHHIIIIHHHHH',
];
const C = 13;
const DECKE = 3.5,
  WAND = 4.5,
  NISCHE = 2.25,
  HERDE = [5, 17];
const SUEDWAND = 18;

const wand = (k: number) => (x: number, z: number, _dx: number, dz: number): number => {
  const r = streu(x, z, k);
  if (z === SUEDWAND && dz === 1) return k === 0 ? T.BH_FACE : k === 1 ? (r < 0.5 ? T.BH_HAKEN : T.BH_STONE) : k === 2 ? T.BH_FRIES : T.BH_STONE;
  if (x === 0 || x === 25) return k === 0 ? T.BH_REGAL0 + (Math.floor(r * 3) % 3) : T.BH_STONE;
  if (k === 0) return r < 0.2 ? T.BH_REGAL0 + (Math.floor(r * 30) % 3) : r < 0.36 ? T.BH_HAKEN : T.BH_FACE;
  return k === 1 ? (r < 0.34 ? T.BH_HAKEN : r < 0.5 ? T.BH_BLIND : T.BH_STONE) : T.BH_STONE;
};
const platten = (x: number, z: number): number => T.BH_FLAG0 + Math.floor(h2(x + 5, z + 11) * 4);
const unter = (floorTex: Tex, more: Partial<CellType> = {}): CellType => offen(floorTex, { ceil: DECKE, ceilTex: T.BH_BEAMS, ...more });
const unterBalken = { roofTex: T.BH_BEAMS };

const cells: Record<string, CellType> = {
  H: mauer(WAND, wand),
  I: mauer(WAND, (k) => (k < 2 ? (x: number, _z: number, dx: number): number => (dx === 0 ? T.BH_HERD + (1 - k) * 4 + (x - HERDE[x > C ? 1 : 0]) : T.BH_STONE) : k === 2 ? T.BH_FRIES : T.BH_STONE)),
  V: durchgang(WAND, T.BH_STONE, platten, true),
  O: durchgang(WAND, T.BH_STONE, platten, true),
  p: mauer(WAND, (k) => (k === 0 ? T.BH_PIER0 : k === 1 ? T.BH_PIER0 + 1 : T.BH_SHINS0)),
  X: mauer(2, (k) => (x, z) => T.BH_REGAL0 + (Math.floor(h2(x * 3 + k, z * 7 + 2) * 2.6) % 3), { topTex: T.BH_CAP, ...unterBalken }),
  T: block(0.5, T.BH_TABLE, T.BH_TABLETOP, unterBalken),
  C: block(0.75, T.BH_POT, T.BH_BREW, unterBalken),
  B: { ...ALTAR, ...unterBalken },
  '.': unter(wahl(7, [T.BH_FLAG0, 0.3], [T.BH_FLAG1, 0.28], [T.BH_FLAG2, 0.22], [T.BH_FLAG3, 0.14], [T.GRATE, 1])),
  ':': unter(T.BH_RUNE),
  a: unter(platten, { ceil: NISCHE, ceilTex: T.BH_VAULT, lintel: [{ y0: NISCHE, y1: 3, tex: T.BH_FRIES }, { y0: 3, y1: WAND, tex: T.BH_STONE }] }),
};

const GIFT: RGB = [0.4, 1, 0.42];

export const KUECHE: Bau = {
  map: MAP,
  cells,
  richte: (w) => {
    const brennt = (phase: number) => ({ frames: 3, rate: 7, phase, tint: [0.68, 0.63, 0.57] as RGB });
    const kocht = (phase: number) => ({ frames: 4, rate: 5, phase });
    const fahl = { tint: [0.66, 0.62, 0.56] as RGB };
    w.lampe('crystal', C, 10, 0.72, 0.78, 9, VIOLET);

    // ---- Südwand: zwei Herde, darüber der Kopf dessen, der zuletzt in den Topf kam
    w.wand('hschaedel', C, 2.06, 17.96, 88, NORTH, { glow: 0.1 });
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      const innen = s < 0 ? EAST : WEST;
      w.schein(m(7), 17.2, 0.8, 9, GLUT, 1.35);
      w.put('hkette', m(7), 17.4, 8, {}, 1.2);
      w.fackel(m(10.5), 18, 0, -1, 'g', 1.15);
      w.fackel(m(3), 3.5, -s, 0, 'g', 1);
      w.fackel(m(3), 15.5, -s, 0, 'g', 1);
      w.fackel(m(10.5), 1, 0, 1, 'o', 1);
      // Nischen: am Ende steht, was die Köchin nicht teilt
      w.hoch('hseele', m(1.5), NISCHE - 18 / 32, 10, 12, { frames: 2, rate: 4, phase: s, glow: 0.7 });
      w.schein(m(1.7), 10, 1.5, 5, GHOST, 0.9);
      w.wand('hgerippe', m(1.04), 0.35, 8.9, 26, innen);
      w.wand('hgerippe', m(1.04), 0.35, 11.1, 26, innen);
      for (const [k, x, z] of [[0, 6, 3.2], [1, 9, 3.6], [1, 5, 9.6], [0, 8.6, 13.4], [1, 7.4, 16]]) w.hoch('bh_haken' + k, m(x), DECKE, z, 36, { hang: true, ...fahl });
      w.hoch('hkaefig', m(10.4), DECKE, 14.6, 24, { hang: true });
      w.hoch('hkette', m(10.8), DECKE, 5.4, 8, { hang: true });
      w.wand('bh_girlande4', m(8.5), DECKE - 0.02, 1.05, 128, SOUTH, { hang: true });
    }

    // ---- der Sud: er kocht über
    for (const [x, z, k] of [[21, 6, 0], [5, 14, 1]]) {
      w.put(k ? 'bh_topf' : 'bh_kessel', x, z, k ? 56 : 74, kocht(k), -0.1);
      w.schein(x, z, 0.9, 7.5, GIFT, 1.3);
      w.dunst('fume', x, z);
    }
    w.put('bh_kessel', 9, 16.4, 62, kocht(2));
    w.schein(9, 16.2, 0.9, 5.5, SUD, 0.9);
    w.put('bh_topf', 17.4, 3, 40, kocht(3));
    w.schein(17.4, 3.2, 0.7, 5, SUD, 0.85);

    // ---- auf den Tischen liegt, was noch zerteilt wird
    w.put('hblock', 5, 5.2, 46);
    w.put('hleiche2', 5, 6.3, 48);
    w.put('hleiche0', 21, 13.6, 48);
    w.put('hrest1', 21, 14.5, 40);
    for (const [art, x, z] of [['a', 4.4, 6.6], ['c', 21.6, 13.3], ['b', 8.4, 1.6]] as const) {
      w.put('bh_licht' + art, x, z, art === 'a' ? 20 : 50, brennt(x));
      w.schein(x, z, 0.8, 5, KERZE, 0.85);
    }
    w.wand('hrechen', 3.04, 1.1, 7.2, 54, EAST);
    w.wand('hrechen', 22.96, 1.1, 12.6, 54, WEST);
    w.put('hbottich', 17.6, 16.2, 36);
    w.put('bh_haufen0', 4, 12, 50);
    w.put('bh_haufen1', 21.8, 8, 50);
    w.put('hrest0', 9.6, 8.4, 40);
    w.put('hkrone1', 16.8, 11.6, 44);

    // ---- festes Licht: Glut auf den Platten vor den Herden, giftgrün an der Decke
    for (const s of [-1, 1]) w.strahl(C + s * 6, 0.9, 17.6, 9, GLUT, 1.5, [0, -0.25, -1], 1.05);
    w.strahl(21, 1, 6, 9, GIFT, 1.3, [0, 1, 0], 1.2);
    w.strahl(5, 1, 14, 9, GIFT, 1.3, [0, 1, 0], 1.2);
    w.strahl(C, 3.2, 10, 9, SUD, 0.9, [0, -1, 0], 0.8);
  },
};
