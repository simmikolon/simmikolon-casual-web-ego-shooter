// Station 3: die Kolossschlucht. Am Ende der Schlucht ist ein Gesicht in den Fels gehauen, und der Weg führt durch sein Maul. Links und rechts
// stürzt Wasser herab; in seinen Betten steht der Nebel, den der Fürst der Schlucht über alles legt.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, type Seg, WATER_DEPTH, h2 } from '../../arena';
import { AQUA, CYAN, VIOLET } from '../common';
import { ALTAR, block, durchgang, mauer, offen, reihen } from '../level/stein';
import { type Bau, EAST, SOUTH, WEST } from '../level/werk';
import { fels, hoehlengrund, moos } from './fels';

/**
 *   R Fels   F Gesicht   O sein Maul (Fallgitter)   W Wasserfall   . Kies   , Moos   ~ Wasserbett   = Steg   S Menhir   N Mondstein   : Runenring   B Altar
 */
const MAP = [
  'RRRRWWRRRRRFOOFRRRRRWWRRRR',
  'RR.~~~~............~~~~.RR',
  'R..~~~~~..........~~~~~..R',
  'R,.~~~~~..........~~~~~.,R',
  'R,,.~~~~..........~~~~.,,R',
  'R,,.~~~~..N....N..~~~~.,,R',
  'R,..,~~~..........~~~,..,R',
  'RR...~~~..........~~~...RR',
  'RR....~~..::::::..~~....RR',
  'R.....~~..:....:..~~.....R',
  'R..S..==..:.BB.:..==..S..R',
  'R.....==..:.BB.:..==.....R',
  'R.....~~..:....:..~~.....R',
  'RR....~~..::::::..~~....RR',
  'RR,..~~~..........~~~..,RR',
  'R,,.,~~,..........,~~,.,,R',
  'R,..~~~,..........,~~~..,R',
  'R...~~,...N....N...,~~...R',
  'R..,..................,..R',
  'RR,,..................,,RR',
  'RRRR..................RRRR',
  'RRRRRRRRRRRRVVRRRRRRRRRRRR',
];
const C = 13;
const WAND = 8,
  FALL = 6;

/** Das Gesicht: vier Kacheln breit, fünf hoch. Sein Kinn liegt eine Reihe über dem Boden, so steht das Gitter in seinem Maul, und die Zähne hängen darüber */
const gesicht = (k: number) => (x: number, z: number, dx: number): number =>
  dx === 0 && k >= 1 && k <= 5 && z === 0 ? T.KL_FACE + (5 - k) * 4 + (x - 11) : fels(k, k === WAND - 1)(x, z);
const wand = (k: number) => (x: number, z: number): number => {
  const q = h2(x * 5 + 2 + k * 7, z * 9 + 4);
  if (k === 1 && q < 0.12) return T.KL_ROCK_RUNE;
  if (k > 1 && k < 6 && q < 0.1) return T.KL_ROCK_VEIN;
  return fels(k, k === WAND - 1)(x, z);
};
const sturz: Seg[] = reihen(WAND, gesicht, 2);

const cells: Record<string, CellType> = {
  R: mauer(WAND, wand),
  F: mauer(WAND, gesicht),
  O: { ...durchgang(WAND, T.KL_ROCK, T.KL_CAVE_FLOOR, true), lintel: sturz },
  V: durchgang(WAND, (x, z) => fels(3)(x, z), T.KL_CAVE_FLOOR, true),
  W: mauer(WAND, (k) => (k < FALL ? T.WATERFALL : fels(k, k === WAND - 1)), { footTex: T.WATERFALL }),
  S: mauer(2, (k) => (k ? T.KL_MENHIR2 : T.KL_MENHIR)),
  N: mauer(2, (k) => (k ? T.KL_MOONSTONE2 : T.KL_MOONSTONE)),
  B: ALTAR,
  '.': offen(hoehlengrund),
  ',': offen(moos),
  ':': offen(T.TOWN_RUNE),
  '=': offen(T.BRIDGE),
  '~': offen(T.WATER, { water: true, mist: 0.42 }),
};
/** Die beiden Wasserfälle: Mitte ihres Fußes */
export const FAELLE: [number, number][] = [[5, 1], [21, 1]];

const EIS: RGB = [0.5, 0.78, 1];

export const SCHLUCHT: Bau = {
  map: MAP,
  cells,
  richte: (w) => {
    const fern = { far: true };
    w.lampe('crystal', C, 11, 0.72, 0.78, 9, VIOLET);
    // ---- das Gesicht: seine Augen leuchten, und vor dem Maul liegt, wer nicht schnell genug war
    w.schein(C, 1.7, 4.4, 8, CYAN, 1.1);
    w.schein(C, 2, 1.2, 6, AQUA, 0.8);
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      const innen = s < 0 ? EAST : WEST;
      w.hoch('hpfahl' + (s < 0 ? 0 : 1), m(10.4), 0, 1.5, 17);
      w.wand('hgerippe', m(9), 1.2, 1.04, 28, SOUTH);
      w.hoch('hrippe', m(9.9), -0.1, 2.3, 60, fern);
      w.fackel(m(8), 1, 0, 1, 'c', 1.1);
      w.fackel(m(1), 7, -s, 0, 'c', 1.1);
      w.fackel(m(1), 12, -s, 0, 'v', 1.1);
      w.fackel(m(1), 17, -s, 0, 'c', 1.1);
      w.fackel(m(8), 21, 0, -1, 'v', 1);
      // Gischt am Fuß der Fälle
      for (const x of [4.3, 5.7]) w.dunst('mist', m(x), 1.5, {}, -WATER_DEPTH);
      w.schein(m(5), 2.2, 1.4, 8, AQUA, 1.05);
      w.schein(m(6.6), 9, 0.5, 5.5, CYAN, 0.55);
      w.schein(m(5.8), 15.6, 0.5, 6, CYAN, 0.6);
      w.schein(m(10.5), 5.6, 1.7, 5, EIS, 0.85);
      w.schein(m(10.5), 17.6, 1.7, 5, EIS, 0.8);
      w.schein(m(3.6), 10.5, 1.6, 4.6, VIOLET, 0.8);
      w.wand('klranke1', m(1.05), 6, 4.6, 60, innen, { ...fern, hang: true });
      w.wand('klranke0', m(1.05), 5.4, 15, 56, innen, { ...fern, hang: true });
      w.put('klschilf', m(3.4), 6.4, 24);
      w.put('klschilf', m(8.4), 15.4, 24);
      w.put('klschilf', m(4.3), 17.6, 24);
      w.put('klfarn', m(2.2), 15.4, 34);
    }
    w.hoch('rippen', 7.6, 0, 19.2, 78, fern);
    w.put('klstatue', 2.4, 8.5, 40);
    w.put('klstatue', 23.6, 8.5, 40);
    w.put('klbusch', 2.3, 4.6, 30, { frames: 2, rate: 1.2, phase: 1, glow: 0.7 });
    w.put('klbusch', 23.6, 5.5, 30, { frames: 2, rate: 1.2, phase: 2, glow: 0.7 });
    w.put('klbusch', 2.4, 19.2, 30, { frames: 2, rate: 1.2, phase: 4, glow: 0.7 });
    w.schein(2.6, 4.8, 0.6, 4, AQUA, 0.6);
    w.schein(23.4, 5.2, 0.6, 4, AQUA, 0.6);
    w.put('hwirbel0', 20.6, 19, 66);
    w.put('hleiche0', 8.8, 9.2, 42);
    w.put('hleiche2', 17.6, 14.6, 44);
    w.put('hrest1', 9.2, 18.4, 40);
    w.put('hrest0', 15.9, 3.2, 40);
    w.put('hkrone2', 16.7, 7, 44);
    w.put('hhand0', 5.6, 4.4, 17, {}, -WATER_DEPTH);
    w.put('hhand1', 20.6, 6.5, 17, {}, -WATER_DEPTH);
    w.put('hhand0', 20.4, 16.4, 17, {}, -WATER_DEPTH);

    // ---- festes Licht: kalt von unten über das Gesicht, der Schein der Fälle auf dem Fels
    w.strahl(C, 1, 5.4, 16, [0.34, 0.86, 1], 3.4, [0, 0.8, -1], 0.6);
    w.strahl(C, 7.4, 5, 12, EIS, 1.4, [0, -0.5, -1], 0.6);
    for (const s of [-1, 1]) {
      w.strahl(C + s * 3.4, 0.5, 4, 12, EIS, 1.1, [-s * 0.2, 1, -0.7], 1);
      w.strahl(C + s * 8, 3, 3, 10, AQUA, 0.95, [0, 0.2, -1], 1.2);
      w.strahl(C + s * 9, 7, 15, 13, [0.4, 0.5, 0.95], 0.8, [-s * 0.3, -0.5, -1], 0.9);
    }
  },
};
