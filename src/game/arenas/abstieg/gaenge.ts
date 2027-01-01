// Die Wege dazwischen: Treppen hinab und ein Stollen durch das Gebein. Hier wird nicht gekämpft – man hört nur, was unten wartet.
import { T } from '../../../art/tiles/ids';
import { type CellType, type Seg, h2 } from '../../arena';
import { GLUT, KERZE } from '../level/farben';
import { schaedel } from './gebein';
import { treppe } from '../level/stein';
import type { Bau } from '../level/werk';

const DECKE = 2.5;
const waende = (h: number, unten: (r: number) => number, mitte: (r: number) => number): Seg[] =>
  Array.from({ length: h }, (_, k) => ({ y0: k, y1: k + 1, tex: (x: number, z: number): number => (k === 0 ? unten : mitte)(h2(x * 7 + k * 13, z * 3 + 5)) }));
const gebeinwand: CellType = { solid: true, height: 4, ceil: 0, segs: waende(4, schaedel, (r) => (r < 0.5 ? T.BH_LOCULI : T.BH_LOCULI2)) };
const kerkerwand: CellType = { solid: true, height: 4, ceil: 0, segs: waende(4, (r) => (r < 0.3 ? T.KE_WAND2 : T.KE_WAND), () => T.KE_WAND) };
const gang = (floorTex: CellType['floorTex'], ceilTex: number): CellType => ({ solid: false, height: 0, ceil: DECKE, floorTex, ceilTex });
const platten = (x: number, z: number): number => T.BH_FLAG0 + Math.floor(h2(x + 5, z + 11) * 4);

/** Von der Kirche hinab zum Totenwasser: oben (im Süden) liegt sie, vier Treppen tiefer das Wasser */
export const GRUFTTREPPE: Bau = {
  map: ['##nn##', '##ss##', '##ss##', '##ss##', '##ss##', '##nn##'],
  hoehe: (c, _x, z) => (c === 's' ? (z - 1) * 2 : z === 5 ? 8 : z >= 1 && z <= 4 ? (z - 1) * 2 : 0),
  cells: {
    '#': gebeinwand,
    n: gang(platten, T.BH_VAULT),
    s: treppe(0, 1, T.BH_STEP, T.BH_RISER, { ceil: DECKE, ceilTex: T.BH_VAULT }),
  },
  richte: (w) => {
    w.fackel(2, 3.5, 1, 0, 'g', 1);
  },
};

/** Vom Totenwasser nach Osten und wieder hinab: der Stollen, aus dem die Mönche ihre Schädel holten */
export const STOLLEN: Bau = {
  map: [
    '############################################',
    '##nnnnnnnnn#nnnnnnnnnnnnnnnnnnn#nnnnnnnnnn##',
    '##nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn##',
    '##nnnnn#nnnnnnnnnnnn#nnnnnnnnnnnnnn#nnnnnn##',
    '##nn####################################nn##',
    ' '.repeat(36) + '####^^##',
    ' '.repeat(36) + '####^^##',
    ' '.repeat(36) + '####nn##',
  ],
  hoehe: (_c, x, z) => (x < 36 || z < 5 ? 4 : z === 5 ? 2 : 0),
  cells: {
    '#': gebeinwand,
    n: gang((x, z) => (h2(x + 3, z + 17) < 0.5 ? T.BH_EARTH0 + 1 : platten(x, z)), T.BH_VAULT),
    '^': treppe(0, -1, T.BH_STEP, T.BH_RISER, { ceil: DECKE, ceilTex: T.BH_VAULT }),
  },
  richte: (w) => {
    const brennt = (phase: number) => ({ frames: 3, rate: 7, phase, tint: [0.68, 0.63, 0.57] as [number, number, number] });
    for (const [x, z, art] of [[10.5, 1.5, 'c'], [19.4, 1.4, 'b'], [27.6, 3.6, 'c'], [36.6, 1.5, 'b']] as const) {
      w.put('bh_licht' + art, x, z, 58, brennt(x));
      w.schein(x, z, 1, 6.5, KERZE, 0.95);
    }
    for (const [k, x, z] of [[0, 6.4, 3.4], [1, 15.6, 1.5], [0, 24.4, 3.5], [1, 33.4, 3.5]]) w.put('bh_haufen' + k, x, z, 50);
    w.put('hleiche1', 13, 3.4, 34);
    w.put('hleiche2', 30, 1.6, 44);
    w.hoch('hkaefig', 22.4, DECKE + 1, 1.8, 24, { hang: true });
    w.hoch('hkette', 8.6, DECKE + 1, 2.4, 8, { hang: true });
    w.hoch('bh_haken1', 34, DECKE + 1, 2.2, 32, { hang: true });
    w.fackel(3, 1, 0, 1, 'g', 1);
    // unten glüht schon, was als Nächstes kommt
    w.schein(41, 6.5, 1.2, 6.5, GLUT, 0.9);
  },
};

/** Aus dem Mund der Totenmaske hinab in den Keller */
export const RACHEN: Bau = {
  map: ['##nn##', '##^^##', '##^^##', '##nn##'],
  hoehe: (_c, _x, z) => [4, 2, 0, 0][z],
  cells: {
    '#': { solid: true, height: 4, ceil: 0, segs: waende(4, (r) => (r < 0.3 ? T.BASALT_CRACK : T.BASALT), () => T.BASALT2) },
    n: gang(T.KR_DAIS, T.KR_COFFER),
    '^': treppe(0, -1, T.KR_STEP, T.KR_RISER, { ceil: DECKE, ceilTex: T.KR_COFFER }),
  },
  richte: (w) => {
    w.fackel(2, 1.5, 1, 0, 'o', 1);
    w.fackel(4, 2.6, -1, 0, 'g', 1);
  },
};

/** Vom Keller hinaus vor das Tor */
export const AUSLASS: Bau = {
  map: ['##nn##', '##^^##', '##nn##'],
  hoehe: (_c, _x, z) => (z === 0 ? 2 : 0),
  cells: {
    '#': kerkerwand,
    n: gang(T.KE_BODEN, T.KE_DECKE),
    '^': treppe(0, -1, T.HELL_STEP, T.HELL_STEP, { ceil: DECKE, ceilTex: T.KE_DECKE }),
  },
  richte: (w) => w.fackel(2, 1.5, 1, 0, 'o', 1),
};
