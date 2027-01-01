// Station 2: die Grabgänge. Fünf enge Gänge nebeneinander, in jeder Wand liegen die Toten bis unter die Decke; zwei Querstollen verbinden
// sie, und wo sie sich treffen, ist eine Kammer für den Altar herausgehauen. Man sieht weit, aber immer nur in eine Richtung.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import type { ArenaDef } from '../../arena-def';
import type { CellType, Tex } from '../../arena';
import { VIOLET } from '../common';
import { GLUT, KERZE } from '../level/farben';
import { ALTAR, block, durchgang, mauer, offen, streu } from '../level/stein';
import { type Bau, EAST, NORTH, SOUTH, WEST } from '../level/werk';
import { haengt, klettert, kriecht } from './bewuchs';
import { feucht, graeber, kerzen, type Lache, nischen, platten, schaedel, schiefer } from './gebein';

/**
 *   # Grabwand   V O Fallgitter   g Gang   n Mittelgang   k Kammer   : Runenring   B Altar   S Totenkiste im Gang
 */
const MAP = [
  '############OO############',
  '##gggggggggnnnnggggggggg##',
  '##gggggggggnnnnggggggggg##',
  '##ggg##ggg#nnnn#ggg##ggg##',
  '##ggg##Sgg#nnnn#ggg##ggS##',
  '##Sgg##ggg#nnnn#ggS##ggg##',
  '##ggg##ggg#nnnn#ggg##ggg##',
  '##ggg###kkkkkkkkkk###ggg##',
  '##ggg###kk::::::kk###ggg##',
  '##ggg###kk:kkkk:kk###ggg##',
  '##ggggggkk:kBBk:kkgggggg##',
  '##ggggggkk:kBBk:kkgggggg##',
  '##ggg###kk:kkkk:kk###ggg##',
  '##ggg###kk::::::kk###ggg##',
  '##ggg###kkkkkkkkkk###ggg##',
  '##ggg##ggg#nnnn#ggg##ggg##',
  '##ggS##ggg#nnnn#Sgg##ggg##',
  '##ggg##ggS#nnnn#ggg##Sgg##',
  '##ggg##ggg#nnnn#ggg##ggg##',
  '##gggggggggnnnnggggggggg##',
  '##gggggggggnnnnggggggggg##',
  '###########VVVV###########',
];
const C = 13,
  CZ = 11;
const GANG = 2.5,
  MITTE = 3,
  KAMMER = 4.5,
  WAND = 5.5;

/** Es tropft: in den Gängen steht das Wasser zwischen den Kerzen an ihren Enden */
export const GAENGE_LACHEN: Lache[] = [[3.4, 5.6, 1.2, 2.2], [3.2, 16.6, 1.1, 1.8], [22.8, 5.6, 1.1, 1.8], [22.6, 15.8, 1.2, 2.2], [8.4, 3.8, 1.2, 1.9], [17.6, 17.8, 1.2, 1.9], [8, 20, 2.4, 1.1], [18.4, 2, 2.4, 1.1], [5.6, 11, 1.8, 0.9], [20.4, 11, 1.8, 0.9]];

const wand = (k: number) => (x: number, z: number): number => {
  // die Ecken der Gänge fassen Schienbeine ein
  if ((x === 10 || x === 15) && k < 2) return k ? T.BH_PIER0 + 1 : T.BH_PIER0;
  return k === 0 ? (streu(x, z) < 0.24 ? schaedel(x, z) : nischen(x, z, 9)) : k === 1 ? nischen(x, z, 1) : k === 2 ? T.BH_FRIES : k === 4 ? T.BH_BLIND : T.BH_STONE;
};
const sturz = (von: number, bis: number): CellType['lintel'] => [
  { y0: von, y1: 3.5, tex: T.BH_FRIES },
  { y0: 3.5, y1: bis, tex: T.BH_BLIND },
];
const unter = (floorTex: Tex, ceil: number, more: Partial<CellType> = {}): CellType => offen(floorTex, { ceil, ceilTex: T.BH_VAULT, ...more });

const cells: Record<string, CellType> = {
  '#': mauer(WAND, wand),
  V: durchgang(WAND, T.BH_STONE, platten, true),
  O: durchgang(WAND, T.BH_STONE, platten, true),
  S: block(0.5, T.BH_BOX, T.BH_CAP, { roofTex: T.BH_VAULT, roofY: GANG }),
  B: { ...ALTAR, roofTex: T.BH_VAULT, roofY: KAMMER },
  g: unter(feucht(GAENGE_LACHEN, graeber(0.2)), GANG, { lintel: sturz(GANG, KAMMER) }),
  n: unter((x, z) => (x === 12 ? T.BH_RUN_L : x === 13 ? T.BH_RUN_R : platten(x, z)), MITTE, { lintel: sturz(MITTE, KAMMER) }),
  k: unter(schiefer, KAMMER),
  ':': unter(T.BH_RUNE, KAMMER),
};

const HONIG: RGB = [1, 0.62, 0.22];
const N = -Math.PI / 2,
  S = Math.PI / 2;
/** Auf den Totenkisten liegt je einer, der einem nachsieht */
export const GAENGE_GAFFER: NonNullable<ArenaDef['gazers']> = [
  { x: 7.5, y: 0.5, z: 4.5, yaw: 0 },
  { x: 2.5, y: 0.5, z: 5.5, yaw: 0 },
  { x: 18.5, y: 0.5, z: 5.5, yaw: Math.PI },
  { x: 23.5, y: 0.5, z: 4.5, yaw: Math.PI },
  { x: 4.5, y: 0.5, z: 16.5, yaw: S },
  { x: 9.5, y: 0.5, z: 17.5, yaw: N },
  { x: 16.5, y: 0.5, z: 16.5, yaw: S },
  { x: 21.5, y: 0.5, z: 17.5, yaw: 0 },
];

export const GAENGE: Bau = {
  map: MAP,
  cells,
  richte: (w) => {
    w.lampe('crystal', C, CZ, 0.72, 0.78, 9, VIOLET);
    // ---- die Kammer: ein Leuchter aus Gebein, in jeder Ecke Kerzen
    w.hoch('bh_leuchter', C, KAMMER, 9, 84, { hang: true, frames: 3, rate: 7, tint: [0.74, 0.69, 0.6], far: true });
    w.schein(C, 9, 2.7, 10, KERZE, 1.5);
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      const innen = s < 0 ? EAST : WEST;
      kerzen(w, 'b', m(8.6), 7.7, 0.95);
      kerzen(w, 'c', m(8.6), 14.4, 0.95);
      // ---- die Gänge: am Ende jeder Sicht brennt etwas, dazwischen ist es dunkel
      for (const z of [1, 20.5]) kerzen(w, z < 9 ? 'c' : 'b', m(3), z + 0.5, 1, 6.5);
      kerzen(w, 'a', m(7.5), 2.5, 0.8);
      w.fackel(m(5), 4.5, s, 0, 'o', 1);
      w.fackel(m(5), 17.5, s, 0, 'o', 1);
      w.fackel(m(2), 10.5, -s, 0, 'o', 1.05);
      w.fackel(m(10), 5.5, s, 0, 'o', 1);
      w.fackel(m(10), 16.5, s, 0, 'o', 1);
      w.wand('bh_girlande3', m(3.5), GANG - 0.02, 7.4, 96, SOUTH, { hang: true });
      w.wand('bh_girlande3', m(3.5), GANG - 0.02, 14.4, 96, SOUTH, { hang: true });
      w.wand('bh_girlande4', C, MITTE - 0.02, s < 0 ? 4.5 : 17.5, 128, SOUTH, { hang: true });
      w.wand('hgerippe', m(2.04), 0.5, 13, 26, innen);
      w.wand('hgerippe', m(2.04), 0.5, 8, 26, innen);
      w.put('bh_haufen0', m(9.3), 19.4, 50);
      w.put('bh_haufen1', m(4.4), 9, 50);
      w.hoch('bh_haken1', m(7.6), GANG, 1.6, 30, { hang: true, tint: [0.66, 0.62, 0.56] });
    }
    // ---- der Ausgang, darüber der Gehörnte
    w.wand('hschaedel', C, 2.04, 1.05, 58, SOUTH, { glow: 0.1 });
    w.fackel(11.3, 1, 0, 1, 'g', 1.05);
    w.fackel(14.7, 1, 0, 1, 'g', 1.05);
    w.put('hleiche1', 11.6, 6.3, 34);
    w.put('hleiche0', 9.4, 12.4, 42);
    w.put('hleiche2', 16.9, 9.2, 44);
    w.put('hrest0', 14.4, 16.4, 40);
    w.put('hrest1', 22.4, 11, 40);
    w.put('hrest0', 3.4, 18.4, 40);
    w.put('bh_pyramide', 22.6, 2.2, 58, { frames: 3, rate: 7 });
    w.put('hkrone0', 7.9, 6.4, 40);

    // ---- Wurzeln brechen durch die Gewölbe und greifen nach den Toten, darunter steht das Moos im Wasser
    haengt(w, 'wurzel0', 2, GANG, 4, EAST);
    klettert(w, 'moos0', 2, 15.9, EAST);
    klettert(w, 'moos2', 5, 15, WEST);
    haengt(w, 'wurzel1', 24, GANG, 15, WEST);
    klettert(w, 'moos1', 24, 7, WEST);
    kriecht(w, 'kriech1', 24, 7.2, WEST);
    klettert(w, 'ranke0', 21, 13.4, EAST, 0.9);
    haengt(w, 'wurzel0', 16, GANG, 4, EAST, 0.9);
    klettert(w, 'moos0', 8, 21, NORTH);
    kriecht(w, 'kriech0', 7, 21, NORTH);
    klettert(w, 'moos1', 18.6, 1, SOUTH);
    klettert(w, 'moos2', 8, 13.3, EAST);

    // ---- festes Licht: Kerzenschein auf den Grabwänden
    w.strahl(C, 4, CZ, 9, HONIG, 0.9, [0, -1, 0], 0.9);
    for (const s of [-1, 1]) for (const z of [2.4, 19.6]) w.strahl(C + s * 9.5, 1, z, 8, GLUT, 0.5);
  },
};
