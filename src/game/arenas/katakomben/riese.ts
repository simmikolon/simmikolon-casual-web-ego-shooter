// Station 6: das Riesengrab. Um ihn herum hat man die Katakomben gebaut: Er liegt auf dem Rücken, seine Rippen wölben sich über die Grube, und
// der Altar steht, wo sein Herz war. Ringsum läuft eine Galerie, vier Treppen führen hinab. Hinaus geht es nach Osten, auf halber Höhe.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import type { ArenaDef } from '../../arena-def';
import type { CellType, Tex } from '../../arena';
import { GHOST, VIOLET } from '../common';
import { KERZE, KNOCHEN, SUD } from '../level/farben';
import { ALTAR, block, durchgang, mauer, offen, reihen, streu, treppe } from '../level/stein';
import { type Bau, EAST, NORTH, SOUTH, WEST } from '../level/werk';
import { haengt, klettert, kriecht } from './bewuchs';
import { brennt, erde, feucht, graeber, kerzen, type Lache, nischen, platten, schaedel, schiefer } from './gebein';

/**
 *   # Mauer   V Fallgitter   O Fallgitter nach Osten   s Galerie   P Pfeiler   e Grube   ^ < > Treppen   : Runenring   B Altar   Z unter dem Schädel   S Totenkiste
 */
const MAP = [
  '############VV###########',
  '##ssssssssssssssssssssss#',
  '##SssssssssssssssssssssS#',
  '##ssPeeeee^^^^^^eeeeePss#',
  '##ssseeeeeeeeeeeeeeeesss#',
  '##ssseeeeeeeeeeeeeeeesss#',
  '##ssseeeeeeeeeeeeeeeesss#',
  '##ssPeeeeeeeeeeeeeeeePss#',
  '##ssseeeee::::::eeeeesss#',
  '##ssseeeee:eeee:eeeeesss#',
  '##ssseeeee:eBBe:eeeeesss#',
  '##sss<eeee:eBBe:eeee>sss#',
  '##sss<eeee:eeee:eeee>sssO',
  '##sss<eeee::::::eeee>sssO',
  '##sss<eeeeeeeeeeeeee>sss#',
  '##ssseeeeeeeeeeeeeeeesss#',
  '##ssPeeeeeeeeeeeeeeeePss#',
  '##ssseeeeeeeeeeeeeeeesss#',
  '##ssseeeeeeZZZZeeeeeesss#',
  '###ss#eeeeeZZZZeeeee#ss##',
  '###ss##eeeeeeeeeeee##ss##',
  '#########################',
];
const C = 13,
  CZ = 11;
const DECKE = 8,
  GALERIE = 3,
  WAND = 9;
/** So hoch liegt die Galerie über der Grube */
const UP = 0.5;

/** Wasser auf dem alten Pflaster: davor stehen die Rippen darin, dahinter der Schädel */
export const RIESE_LACHEN: Lache[] = [[13, 5.9, 3.4, 1.2], [13, 16, 3.2, 1.2], [8.1, 11.4, 1.3, 2.4], [18, 10.6, 1.3, 2.2]];
/** Ausgegraben hat man nur, was um den Altar liegt: blanker Stein, darum Pflaster, das am Rand in der Erde verschwindet */
const grund = (x: number, z: number): number => {
  const dx = Math.abs(x + 0.5 - C),
    dz = Math.abs(z + 0.5 - CZ);
  if (Math.max(dx, dz) < 4) return schiefer(x, z);
  return Math.hypot(dx / 7.2, dz / 7.4) < 0.94 + streu(x, z, 2) * 0.14 ? feucht(RIESE_LACHEN, platten)(x, z) : erde(x, z);
};

const wand = (k: number) => (x: number, z: number): number =>
  k === 0 ? schaedel(x, z) : k === 1 ? nischen(x, z, 1) : k === 2 || k === 5 ? T.BH_FRIES : k === 3 || k === 6 ? T.BH_BLIND : streu(x, z, k) < 0.5 ? T.TE_SCHAEDEL : T.BH_STONE;
const empore = reihen(DECKE, (k) => (k === 3 ? T.BH_RETAIN : k === 4 ? T.BH_BLIND : k === 5 ? T.BH_FRIES : T.BH_STONE), GALERIE);
const galerie = (floorTex: Tex): CellType => offen(floorTex, { ceil: GALERIE, ceilTex: T.BH_VAULT, riserTex: schaedel, over: DECKE, lintel: empore });
const grube = (floorTex: Tex, more: Partial<CellType> = {}): CellType => offen(floorTex, { ceil: DECKE, ceilTex: T.KL_CAVE_CEIL, ...more });
const stufen = (dx: number, dz: number): CellType => treppe(dx, dz, T.BH_STEP, T.BH_RISER, { ceil: DECKE - UP, ceilTex: T.KL_CAVE_CEIL });

const cells: Record<string, CellType> = {
  '#': mauer(WAND, wand),
  V: durchgang(WAND, T.BH_STONE, platten, true),
  O: durchgang(WAND, T.BH_STONE, platten, true, true),
  P: mauer(DECKE, (k) => (k < 2 ? T.BH_PIER0 + k : k === 2 ? T.BH_PIER0 + 2 : k === 3 ? T.BH_RETAIN : k === 4 ? T.BH_BLIND : T.BH_STONE)),
  S: block(0.5, T.BH_BOX, T.BH_CAP, { roofTex: T.BH_VAULT, roofY: GALERIE + UP }),
  Z: block(0.5, T.BH_EARTH0 + 1, T.BH_EARTH0 + 1, { roofTex: T.KL_CAVE_CEIL, roofY: DECKE }),
  B: { ...ALTAR, roofTex: T.KL_CAVE_CEIL, roofY: DECKE },
  s: galerie(graeber(0.18)),
  e: grube(grund),
  ':': grube(T.BH_RUNE),
  '^': stufen(0, -1),
  '<': stufen(-1, 0),
  '>': stufen(1, 0),
};

/** Sein Schädel; und ein paar kleinere auf den Kisten */
export const RIESE_GAFFER: NonNullable<ArenaDef['gazers']> = [
  { x: 13, y: 0.45, z: 18.9, yaw: -Math.PI / 2, h: 4.6, giant: true },
  { x: 2.5, y: UP + 0.5, z: 2.5, yaw: 0 },
  { x: 23.5, y: UP + 0.5, z: 2.5, yaw: Math.PI },
];

const GIFT: RGB = [0.42, 1, 0.56];

export const RIESE: Bau = {
  map: MAP,
  hoehe: (c) => ('#VOsPS'.includes(c) ? 2 : 0),
  cells,
  richte: (w) => {
    const fern = { far: true };
    w.lampe('crystal', C, CZ, 0.72, 0.78, 9, VIOLET);

    // ---- der Riese: Rippe hinter Rippe; was von seinem Rückgrat noch da ist, liegt verstreut
    for (const [k, z, b] of [[0, 5.4, 372], [1, 7.2, 400], [0, 14.6, 400], [2, 16.2, 372]]) w.wand('bh_rippe' + k, C, -0.1, z, b, [1, 0], fern);
    for (const [x, z] of [[9.2, 5.6], [18.2, 13.2], [8.2, 17]]) w.put('bh_wirbel', x, z, 56, {}, -0.12);
    w.put('htitanhand', 7.4, 15.8, 96, fern);
    w.put('htitanhand', 18.8, 6.4, 96, fern);
    w.put('hwirbel0', 9.6, 19.4, 60);
    w.put('hwirbel1', 16.8, 19.6, 60);

    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      const innen = s < 0 ? EAST : WEST;
      // ---- um den Schädel brennt, was man ihm brachte
      w.hoch('bh_lichtb', m(11.5), 0.5, 18.5, 46, brennt(s));
      kerzen(w, 'c', m(9), 20.2, 1);
      w.schein(m(11), 17.6, 1.1, 7, KERZE, 1.1);
      // ---- kaltes Feuer an den Pfeilern, Kerzen auf der Galerie
      for (const z of [7.5, 16.5]) w.fackel(m(5), z, -s, 0, 'g', 1.35);
      w.fackel(m(5), 3.5, -s, 0, 'g', 1.35);
      for (const z of [5.4, 15]) w.lampe('hseele', m(3.4), z, UP + GALERIE - 18 / 32, 0.1, 5.5, GHOST, 0.85);
      kerzen(w, s < 0 ? 'b' : 'c', m(2.7), 9.4, 0.9);
      kerzen(w, 'c', m(3.6), 19, 0.9);
      w.wand('bh_girlande4', m(4.98), UP + GALERIE - 0.02, 5.5, 118, innen, { hang: true });
      w.wand('bh_girlande4', m(4.98), UP + GALERIE - 0.02, 9.6, 118, innen, { hang: true });
      w.wand('hgerippe', m(2.05), UP + 0.5, 12.4, 28, innen);
      w.put('bh_haufen0', m(6.4), 8.8, 50);
      w.put('bh_haufen1', m(7.8), 18.4, 50);
      w.hoch('hkaefig', m(8), DECKE - 1.6, 10, 26, { hang: true, ...fern });
      w.hoch('hkette', m(8), DECKE, 10, 8, { hang: true, ...fern });
      w.put('hgeruest' + (s < 0 ? 0 : 1), m(8.6), 1.7, 60, fern);
    }
    // ---- der Ausgang im Osten
    w.wand('hschaedel', 23.94, UP + 2.04, 13, 50, WEST, { glow: 0.1 });
    w.fackel(24, 11.5, -1, 0, 'o', 1.05);
    w.put('hleiche0', 8.4, 12.4, 42);
    w.put('hleiche2', 17.6, 9, 44);
    w.put('hleiche1', 19.2, 14.8, 34);
    w.put('hrest0', 10.2, 6.6, 40);
    w.put('hrest1', 16.4, 15, 40);
    w.put('hhand0', 18, 12, 17);
    w.put('hhand1', 7.2, 10.8, 17);
    w.put('hopfer0', 12, 8.9, 28);
    w.put('hopfer1', 14, 8.9, 28);
    for (const [x, z] of [[9, 15], [17, 5]]) w.dunst('mist', x, z);

    // ---- die Galerie ist undicht: Wurzeln hängen über ihren Rand und von ihrer Decke, unten ist alte Erde feucht geblieben
    haengt(w, 'wurzel1', 5, UP, 9.4, EAST, 0.9);
    haengt(w, 'wurzel0', 21, UP + GALERIE, 9.2, EAST, 1, fern);
    kriecht(w, 'polster1', 21, 9.4, WEST);
    kriecht(w, 'polster0', 5, 17.9, EAST);
    kriecht(w, 'kriech0', 9, 21, NORTH);
    klettert(w, 'moos1', 2, 7.2, EAST);
    klettert(w, 'ranke0', 2, 15.6, EAST);
    klettert(w, 'moos0', 24, 9.2, WEST);
    klettert(w, 'moos2', 24, 17, WEST);

    // ---- festes Licht: Grün aus der Erde unter den Rippen, Kerzen von unten an den Schädel
    w.strahl(C, 0.7, 16, 10, KERZE, 2, [0, 0.55, 1], 0.9);
    for (const s of [-1, 1]) {
      w.strahl(C + s * 4, 0.3, 6.4, 12, GIFT, 1.3, [-s * 0.2, 1, 0], 1);
      w.strahl(C + s * 4, 0.3, 15.4, 12, SUD, 1.3, [-s * 0.2, 1, 0], 1);
      w.strahl(C + s * 6, 5, 11, 11, KNOCHEN, 0.5, [s, 0.1, 0], 1);
    }
    w.strahl(C, 7.6, 11, 12, GIFT, 0.9, [0, -1, 0], 0.7);
  },
};
