// Station 1: das Galgenmoor. Vor der Burg steht das Wasser, und wer hinauf wollte, hängt an den Bäumen. Der Blick geht über den Altar zum
// Torhaus: zwei Türme, erleuchtete Fenster, das Gitter unten im Fels.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, WATER_DEPTH } from '../../arena';
import { AMBER, GHOST, LIME, VIOLET } from '../common';
import { KERZE } from '../level/farben';
import { ALTAR, block, durchgang, mauer, offen, streu } from '../level/stein';
import { type Bau, EAST, SOUTH, WEST } from '../level/werk';
import { erde, fels, moos } from './fels';

/**
 *   M Burgmauer   T Turm   O Fallgitter   F Fels   . Moos   , Erde   ~ Wasser   = Steg   m Insel mit Baum   o Findling   : Runenring   B Altar
 */
const MAP = [
  'MMMMMMMTTMMMOOMMMTTMMMMMMM',
  'FFF....TT...,,...TT....FFF',
  'FF..........,,..........FF',
  'F....~~~....,,....~~~....F',
  'F..~~~~~~...,,...~~~~~~..F',
  'F..~~~~~~...,,...~~~m~~..F',
  'F..~~m~~~...,,....~~~~...F',
  'FF...~~~..::::::....~...FF',
  'F.........:....:......o..F',
  'F.o......,:.BB.:,........F',
  'F.......,,:.BB.:,,..~~~..F',
  'F..~~~....:....:...~~~~~.F',
  'F.~~~~~...::::::...~~m~~.F',
  'F.~~m~~.....,,.....~~~~~.F',
  'F..~~~~.....,,......~~~..F',
  'FF...~......,,..........FF',
  'FF....o.....,,.......o..FF',
  'FFF.........,,.......FFFFF',
  'FFFFF.......,,.....FFFFFFF',
  'FFFFFFFF....,,..FFFFFFFFFF',
  'FFFFFFFFFFFFFFFFFFFFFFFFFF',
];
const C = 13;
const MAUER = 7,
  TURM = 8.5;

/** Burgmauer: unten gewachsener Fels, darauf die Quader, oben Zinnen; aus drei Fenstern fällt Licht */
const burg = (h: number) => (k: number) => (x: number, z: number): number => {
  if (k >= h - 1) return T.KL_CREN_M;
  if (k < 2) return fels(k)(x, z);
  if (k === 4 && (x === 9 || x === 16 || x === 3 || x === 22)) return T.KH_LIT;
  if (k === 2) return streu(x, z, 2) < 0.5 ? T.TOWN_LOW : T.TOWN_BLOCKS;
  return streu(x, z, k) < 0.14 ? T.KE_WAND2 : k & 1 ? T.TOWN_BLOCKS : T.TOWN_STONE;
};

const cells: Record<string, CellType> = {
  M: mauer(MAUER, burg(MAUER)),
  T: mauer(TURM, (k) => (k === 5 ? (_x, _z, dx) => (dx === 0 ? T.KH_LIT : T.TOWN_BLOCKS) : k < 7 ? burg(TURM)(k) : k === 7 ? T.TOWN_TRIM : T.KL_CREN_M)),
  F: mauer(5, (k) => fels(k, k === 4)),
  O: durchgang(MAUER, (x, z) => (streu(x, z) < 0.5 ? T.TOWN_BLOCKS : T.TOWN_STONE), T.KL_EARTH, true),
  m: block(0.25, T.KL_BOULDER, T.KL_MOSS_FLOOR3, { footTex: T.KL_BOULDER }),
  o: block(1, T.KL_BOULDER, T.KL_BOULDER_TOP),
  B: ALTAR,
  '.': offen(moos),
  ',': offen(erde),
  ':': offen(T.RUNEFLOOR),
  '~': offen(T.WATER, { water: true }),
};

const IRRLICHT: RGB = [0.66, 0.95, 0.3];

export const MOOR: Bau = {
  map: MAP,
  cells,
  richte: (w) => {
    const fern = { far: true };
    w.lampe('crystal', C, 10, 0.72, 0.78, 9, VIOLET);

    // ---- das Torhaus: Pech am Gitter, Gehenkte an der Mauer, Räder auf den Türmen
    w.wand('hschaedel', C, 3.02, 1.04, 84, SOUTH, { ...fern, glow: 0.1 });
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      const innen = s < 0 ? EAST : WEST;
      w.fackel(m(11), 1, 0, 1, 'o', 1.15);
      w.fackel(m(8), 2, 0, 1, 'g', 1.2);
      w.fackel(m(5), 1, 0, 1, 'o', 1.1);
      w.fackel(m(1), 9.5, -s, 0, 'g', 1);
      w.fackel(m(1), 14, -s, 0, 'o', 1);
      w.wand('hfahne', m(9.7), 6.1, 1.05, 30, SOUTH, { ...fern, hang: true, frames: 3, rate: 4, wind: true, phase: s });
      w.wand('hgerippe', m(10), 0.9, 1.04, 26, SOUTH);
      w.hoch('hkaefig', m(8), 5.4, 2.25, 24, { hang: true, ...fern });
      w.hoch('hrad', m(8), TURM, 1, 56, fern);
      w.hoch('hpfahl' + (s < 0 ? 0 : 1), m(5.5), MAUER, 0.6, 17, fern);
      w.hoch('hpfahl1', m(3.2), MAUER, 0.6, 17, fern);
      w.schein(m(9.5), 1.6, 4.4, 6, AMBER, 0.75);
      w.wand('klranke0', m(1.04), 4.2, 12, 52, innen, { hang: true });
      w.wand('klranke1', m(1.04), 4, 5.4, 44, innen, { hang: true });
      w.hoch('hgerippe', m(14.2), 1, 19.02, 24, { face: [-1, 0] });
    }

    // ---- Galgen und Bäume, von denen noch Stricke hängen
    w.put('hgalgen', 4.6, 2.9, 84, fern);
    w.put('hgalgen', 21.8, 3, 80, fern);
    w.put('htot1', 5.5, 6.5, 112, fern);
    w.put('klbaum0', 20.5, 5.5, 90, fern);
    w.put('klbaum1', 4.5, 13.5, 92, fern);
    w.put('htot1', 21.5, 12.5, 116, fern);
    w.put('hgalgen', 7.6, 17.4, 76);
    w.put('hrad', 19.4, 16.8, 54);
    for (const [k, x, z] of [[0, 8.8, 7.6], [1, 18.6, 9.4], [0, 2.6, 15.6]]) w.put('hleiche' + k, x, z, k ? 34 : 42);
    w.put('hkrone1', 17.6, 15.4, 44);
    w.put('hhand0', 7.4, 5.4, 17, {}, -WATER_DEPTH);
    w.put('hhand1', 19.6, 11.6, 17, {}, -WATER_DEPTH);
    w.put('hhand0', 3.6, 11.9, 17, {}, -WATER_DEPTH);
    for (const [k, x, z] of [[2, 9.3, 3.6], [1, 16.8, 2.8], [0, 23, 7.5]]) w.put('klgrab' + k, x, z, 28);

    // ---- was im Wasser wächst
    for (const [x, z] of [[3.3, 4.6], [8.7, 5.6], [5.6, 7.7], [22.8, 4.5], [18.3, 6.6], [2.4, 12.4], [6.7, 13.4], [19.4, 12.6], [23.7, 11.4], [20.6, 14.6]]) w.put('klschilf', x, z, 24);
    for (const [k, x, z, rot] of [[0, 4.4, 5.3, 1], [1, 7.6, 4.6, 3], [0, 19.3, 4.3, 2], [1, 22.4, 11.3, 5], [0, 3.3, 13.8, 4], [0, 20.3, 13.4, 0.4]]) w.put('klseerose' + k, x, z, 20, { flat: true, rot }, 0.02 - WATER_DEPTH);
    for (const [x, z] of [[10.4, 2.6], [15.6, 16.4], [23.4, 16], [2.7, 8]]) w.put('klfarn', x, z, 32);

    // ---- Irrlichter überm Wasser, Kerzen für die Gehenkten
    w.schein(5.6, 5, 0.9, 6.5, IRRLICHT, 0.75);
    w.schein(20.4, 4.6, 0.9, 6.5, IRRLICHT, 0.7);
    w.schein(4.4, 12.6, 0.9, 6.5, GHOST, 0.7);
    w.schein(21.4, 12, 0.9, 6.5, IRRLICHT, 0.75);
    for (const [x, z] of [[9.4, 16.6], [16.6, 6.2]]) {
      w.put('bh_lichtc', x, z, 52, { frames: 3, rate: 7, phase: x, tint: [0.68, 0.63, 0.57] });
      w.schein(x, z, 0.8, 5, KERZE, 0.9);
    }
    for (const [x, z] of [[6, 4.4], [20, 5.4], [4, 12.4], [21.4, 11]]) w.dunst('mist', x, z, {}, -WATER_DEPTH);

    // ---- festes Licht: fahl von unten an Mauer und Türme
    for (const s of [-1, 1]) {
      w.strahl(C + s * 4.6, 0.4, 3.6, 12, IRRLICHT, 0.95, [0, 1, -0.8], 1.05);
      w.strahl(C + s * 9, 0.4, 4, 12, LIME, 0.55, [0, 0.9, -0.8], 1.1);
    }
    // ... und im Rücken, wo man herkam
    for (const s of [-1, 1]) w.strahl(C + s * 5, 0.5, 15.4, 11, GHOST, 0.75, [0, 0.9, 1], 1.2);
    w.strahl(C, 0.5, 3.4, 11, AMBER, 1, [0, 1, -0.9], 0.9);
  },
};
