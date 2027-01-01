// Station 8: der Mondgarten. Ein Hof unter dem letzten Turm, in dem nur noch Kristalle wachsen – aus dem, was unter den Beeten liegt. Der Blick
// geht zum Turm hinauf, auf dessen Dach die Räder stehen.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, WATER_DEPTH } from '../../arena';
import { AMBER, VIOLET } from '../common';
import { ALTAR, block, durchgang, mauer, offen, streu, wahl } from '../level/stein';
import { type Bau, EAST, SOUTH, WEST } from '../level/werk';
import { moos } from './fels';

/**
 *   T Hofmauer   Z Turm   Y seine Strebepfeiler   O V Fallgitter   . Platten   g Beet   ~ Becken   M Mondstein   N Menhir   k Kristallbeet   s Sockel   : Runenring   B Altar
 */
const MAP = [
  'TTTTTTTZZZZZOOZZZZZTTTTTTT',
  'TT.....YY........YY.....TT',
  'TT......................TT',
  'TT..gg..............gg..TT',
  'TT.gkgg............ggkg.TT',
  'TT.gggN............Nggg.TT',
  'TT..gg....::::::....gg..TT',
  'TT........:....:........TT',
  'TT..s.....:.BB.:.....s..TT',
  'TT........:.BB.:........TT',
  'TT..~~....:....:....~~..TT',
  'TT.~~~~...::::::...~~~~.TT',
  'TT.~k~~............~~k~.TT',
  'TT.~~~~............~~~~.TT',
  'TT..~~..M........M..~~..TT',
  'TT......................TT',
  'TT..gg..............gg..TT',
  'TTT.gggk..........kggg.TTT',
  'TTTTT................TTTTT',
  'TTTTTTTTTTTTVVTTTTTTTTTTTT',
];
const C = 13;
const MAUER = 4,
  TURM = 9;

const hof = (k: number) => (x: number, z: number): number => {
  const r = streu(x, z, k);
  if (k === MAUER - 1) return T.KL_CREN_V;
  if (k === 0) return r < 0.1 ? T.KL_RUNE_V : r < 0.3 ? T.KL_ROCK_VEIN_V : r < 0.6 ? T.BRICK : T.BLOCKS;
  return k === 1 ? (r < 0.16 ? T.KL_MASK : r < 0.3 ? T.KL_RUNE_V : T.BRICK2) : T.BRICK2;
};
/** Der Turm: über dem Gitter Blenden, dahinter brennt Licht – oben die Zinnen, auf denen man gleich steht */
const turm = (k: number) => (x: number): number =>
  k >= TURM - 1 ? T.KL_CREN_V : k === TURM - 2 ? T.TRIM : k === 0 ? T.BIGPILLAR : (k === 3 || k === 5) && (x === 9 || x === 16) ? T.KH_STOREY_LIT : k === 5 && (x === 12 || x === 13) ? T.KH_LIT : k & 1 ? T.BRICK2 : T.BLOCKS;

const cells: Record<string, CellType> = {
  T: mauer(MAUER, hof),
  Z: mauer(TURM, turm),
  Y: mauer(TURM - 1.5, (k) => (k === 0 ? T.BIGPILLAR : k < 6 ? T.PILLAR : k === 6 ? T.PILLAR_TOP : T.TRIM)),
  O: durchgang(TURM, (x, z) => (z === 0 ? (streu(x, z) < 0.5 ? T.BLOCKS : T.BRICK2) : T.BLOCKS), T.KH_DAIS, true),
  V: durchgang(MAUER, T.BRICK2, T.KH_DAIS, true),
  M: mauer(2, (k) => (k ? T.KL_MOONSTONE2 : T.KL_MOONSTONE)),
  N: mauer(2, (k) => (k ? T.KL_MENHIR2 : T.KL_MENHIR)),
  k: block(0.25, T.KL_BOULDER, T.KL_MOSS_FLOOR2, { footTex: T.KL_BOULDER }),
  s: block(0.5, T.LOWWALL, T.KH_CAP),
  B: ALTAR,
  '.': offen(wahl(9, [T.KH_WALK, 0.34], [T.KH_WALK2, 0.3], [T.KH_TERR, 0.2], [T.KH_TERR2, 1])),
  g: offen(moos),
  ':': offen(T.RUNEFLOOR),
  '~': offen(T.WATER, { water: true }),
};

const SILBER: RGB = [0.62, 0.8, 1],
  AMETHYST: RGB = [0.72, 0.4, 1];

export const GARTEN: Bau = {
  map: MAP,
  cells,
  richte: (w) => {
    const fern = { far: true };
    w.lampe('crystal', C, 9, 0.72, 0.78, 9, VIOLET);

    // ---- der Turm: Speier, Banner, und oben schon die Räder
    w.wand('hschaedel', C, 3.02, 1.04, 88, SOUTH, { ...fern, glow: 0.1 });
    w.hoch('hrad', C, TURM, 0.6, 76, fern);
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      const innen = s < 0 ? EAST : WEST;
      w.hoch('hgalgen', m(9.4), TURM, 0.6, 84, fern);
      w.hoch('kh_speier', m(8), TURM - 1.5, 1.6, 66, fern);
      w.wand('kh_banner', m(10.9), 6.6, 1.05, 38, SOUTH, { ...fern, hang: true, frames: 3, rate: 3, phase: s, wind: true });
      w.wand('hgerippe', m(10.2), 0.8, 1.04, 28, SOUTH);
      w.fackel(m(11.2), 1, 0, 1, 'v', 1.15);
      w.fackel(m(5), 1, 0, 1, 'm', 1.1);
      w.schein(m(9.5), 1.7, 3.4, 6.5, AMETHYST, 0.9);
      w.schein(m(12.5), 1.6, 5.6, 5, AMBER, 0.6);

      // ---- die Beete: aus jedem wächst ein Kristall
      for (const [x, z, gross, k] of [[4.5, 4.5, 92, 1.2], [4.5, 12.5, 84, 1.1], [7.5, 17.5, 70, 1]]) {
        w.put('klkristall', m(x), z, gross, { frames: 2, rate: 1.4, phase: x + z * 0.7 + s, glow: 0.85 });
        w.schein(m(x), z, 1.4, 7.5, AMETHYST, k);
      }
      w.put('klstatue', m(4.5), 8.5, 44);
      w.schein(m(5.6), 8.5, 1.4, 4.5, SILBER, 0.7);
      w.schein(m(8.5), 14.5, 1.6, 6, SILBER, 1);
      w.fackel(m(2), 8, -s, 0, 'm', 1);
      w.fackel(m(2), 15.4, -s, 0, 'v', 1);
      w.wand('klranke0', m(2.05), 3.7, 11, 60, innen, { hang: true });
      w.wand('klranke1', m(2.05), 3.6, 4, 52, innen, { hang: true });
      w.put('hhand' + (s < 0 ? 0 : 1), m(5.5), 5.4, 18);
      w.put('hhand' + (s < 0 ? 1 : 0), m(4.6), 16.5, 18);
      w.put('hhand0', m(5.5), 11.5, 18, {}, -WATER_DEPTH);
      w.put('klseerose1', m(5.6), 13.4, 20, { flat: true, rot: s }, 0.02 - WATER_DEPTH);
      w.put('klseerose0', m(3.6), 11.4, 20, { flat: true, rot: s + 2 }, 0.02 - WATER_DEPTH);
      w.hoch('hpfahl' + (s < 0 ? 0 : 1), m(4.4), MAUER, 0.6, 17, fern);
    }
    w.put('htot1', 3.4, 2.4, 104, fern);
    w.put('klbaum0', 22.4, 2.4, 96, fern);
    w.put('klgrab1', 5.6, 3.2, 28);
    w.put('klgrab3', 20.4, 6.4, 24);
    w.put('klgrab2', 20.4, 16.2, 28);
    w.put('klgrab0', 5.4, 16, 28);
    w.put('hleiche0', 8.6, 7.4, 42);
    w.put('hleiche2', 17.8, 10.4, 44);
    w.put('hrest1', 10, 16.4, 40);
    w.put('hkrone2', 16.4, 3.6, 44);
    w.put('klfarn', 3.4, 6.6, 32);
    w.put('klfarn', 22.6, 17.2, 32);
    for (const [x, z] of [[5, 12.6], [21, 12.6]]) w.dunst('mist', x, z, {}, -WATER_DEPTH);

    // ---- festes Licht: violett von unten am Turm hinauf
    w.strahl(C, 0.6, 4, 13, AMETHYST, 1.5, [0, 1, -0.7], 0.95);
    for (const s of [-1, 1]) {
      w.strahl(C + s * 5, 0.6, 4, 12, [0.95, 0.36, 0.9], 0.9, [0, 1, -0.7], 1);
      w.strahl(C + s * 8.5, 0.5, 12, 8, SILBER, 0.7);
    }
  },
};
