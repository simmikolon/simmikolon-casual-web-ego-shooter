// Station 5: die Lichtlosen. Hier brennt nichts. Zwei Kammern liegen versetzt neben dem Altarraum, ringsum läuft ein Gang; was an den Wänden steht,
// zeigt erst der Kegel der Lampe – und manches davon dreht den Kopf.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import type { ArenaDef } from '../../arena-def';
import { type CellType, type Tex, h2 } from '../../arena';
import { VIOLET } from '../common';
import { ALTAR, block, durchgang, mauer, offen, streu } from '../level/stein';
import { type Bau, EAST, NORTH, SOUTH, WEST } from '../level/werk';
import { haengt, klettert } from './bewuchs';
import { feucht, graeber, type Lache, nischen, platten, schaedel, schiefer } from './gebein';

/**
 *   # Mauer   V O Fallgitter   d Gang, Kammern (finster)   k Altarraum (finster)   : Runenring   B Altar   S Totenkiste
 */
const MAP = [
  '############VV############',
  '#ddddddd##dddddd##ddddddd#',
  '#dddddddddddddddddddddddd#',
  '#dddddddddddddddddddddddd#',
  '#ddd########dd########ddd#',
  '#ddd#Sdd####dd####ddS#ddd#',
  '#ddddddd####dd####ddddddd#',
  '#ddd#ddd#kkkkkkkk#ddd#ddd#',
  '#ddd#ddd#k::::::k#ddd#ddd#',
  '#ddd#ddddk:kkkk:k#ddd#ddd#',
  '#ddd#ddddk:kBBk:k#ddd#Sdd#',
  '#ddS#ddd#k:kBBk:kdddd#ddd#',
  '#ddd#ddd#k:kkkk:kdddd#ddd#',
  '#ddd#ddd#k::::::k#ddd#ddd#',
  '#ddd#ddd#kkkkkkkk#ddd#ddd#',
  '#ddddddd####dd####ddddddd#',
  '#ddd#Sdd####dd####ddS#ddd#',
  '#ddd########dd########ddd#',
  '#dddddddddddddddddddddddd#',
  '#dddddddddddddddddddddddd#',
  '#ddddddd##dddddd##ddddddd#',
  '############OO############',
];
const C = 13,
  CZ = 11;
const GANG = 2.5,
  KAMMER = 3.5,
  WAND = 4.5;

const wand = (k: number) => (x: number, z: number, dx: number): number => {
  const r = h2(x * 5 + 1, z * 3 + 8);
  const n = dx !== 0 ? z : x;
  if (k > 1) return k === 2 ? T.BH_FRIES : T.KE_WAND;
  // jeder dritte steht in seiner Nische, dazwischen hinter Gittern, was nicht still lag
  if (n % 3 === 0) return T.BH_MOENCH0 + (Math.floor(r * 30) % 3) * 2 + (k === 0 ? 1 : 0);
  return k === 0 ? (r < 0.3 ? T.KE_ZELLE : r < 0.6 ? schaedel(x, z) : T.KE_WAND2) : r < 0.5 ? T.KE_KETTEN : nischen(x, z, 1);
};
/** Man hört sie, ehe man sie sieht: im Wasser stehen der Kegel der Lampe und was er findet */
export const LICHTLOS_LACHEN: Lache[] = [[6, 2.6, 2.6, 1.2], [20.4, 2.6, 2.2, 1.1], [2.5, 9, 1.1, 2.4], [6.4, 12.6, 1.1, 2], [23.4, 13.8, 1.1, 2.2], [19.6, 9, 1.1, 1.8], [13, 4.8, 1.1, 1.8], [13, 16.4, 1.1, 1.6], [8, 19.4, 2.6, 1.1], [18.6, 19, 2.2, 1.1]];
const boden = feucht(LICHTLOS_LACHEN, (x, z) => (streu(x, z, 4) < 0.3 ? T.KE_BODEN : graeber(0.2)(x, z)));
const finster = (floorTex: Tex, ceil: number): CellType => offen(floorTex, { ceil, ceilTex: T.BH_VAULT, dark: true });

const cells: Record<string, CellType> = {
  '#': mauer(WAND, wand),
  V: { ...durchgang(WAND, T.KE_WAND, platten, true), dark: true },
  O: { ...durchgang(WAND, T.KE_WAND, platten, true), dark: true },
  S: block(0.5, T.BH_BOX, T.BH_CAP, { roofTex: T.BH_VAULT, shade: -1 }),
  B: { ...ALTAR, roofTex: T.BH_VAULT, shade: -1 },
  d: { ...finster(boden, GANG), lintel: [{ y0: GANG, y1: WAND, tex: T.BH_FRIES }] },
  k: finster(schiefer, KAMMER),
  ':': finster(T.BH_RUNE, KAMMER),
};

const N = -Math.PI / 2,
  S = Math.PI / 2,
  W = Math.PI,
  O = 0;
/** Schädel auf den Kisten und am Boden: sie sehen einem nach */
export const LICHTLOS_GAFFER: NonNullable<ArenaDef['gazers']> = [
  { x: 5.5, y: 0.5, z: 5.5, yaw: S },
  { x: 20.5, y: 0.5, z: 5.5, yaw: S },
  { x: 5.5, y: 0.5, z: 16.5, yaw: N },
  { x: 20.5, y: 0.5, z: 16.5, yaw: N },
  { x: 3.5, y: 0.5, z: 11.5, yaw: W },
  { x: 22.5, y: 0.5, z: 10.5, yaw: O },
  { x: 9.5, y: 0, z: 7.5, yaw: S },
  { x: 16.5, y: 0, z: 14.5, yaw: N },
  { x: 10.4, y: 0, z: 1.5, yaw: S },
  { x: 15.6, y: 0, z: 20.5, yaw: N },
  { x: 1.5, y: 0, z: 1.6, yaw: O },
  { x: 24.4, y: 0, z: 20.4, yaw: W },
  { x: 24.4, y: 0, z: 1.6, yaw: W },
  { x: 1.5, y: 0, z: 20.4, yaw: O },
];

export const LICHTLOS: Bau = {
  map: MAP,
  cells,
  richte: (w) => {
    const kalt: RGB = [0.7, 0.72, 0.8];
    // das einzige Licht: der Kristall, und zwei Seelen, die den Ausgang hüten
    w.lampe('crystal', C, CZ, 0.72, 0.78, 8, VIOLET, 0.85);
    w.wand('hschaedel', C, 2.04, 20.95, 58, NORTH, { glow: 0.16 });
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      const innen = s < 0 ? EAST : WEST;
      w.lampe('hseele', m(11.2), 20.4, 1.5, 0.1, 3.6, [0.4, 0.7, 1], 0.55);
      // ---- was der Kegel findet
      for (const z of [7.5, 14.5]) w.wand('hgerippe', m(1.04), 0.3, z, 28, innen);
      w.wand('hgerippe', m(5.04), 0.3, 12.5, 28, innen);
      w.wand('hrechen', m(7.94), 1.1, 13, 54, s < 0 ? WEST : EAST);
      w.hoch('hhalb', m(6.4), GANG + 0.3, 8.4, 28, { hang: true, frames: 3, rate: 5, phase: s, tint: kalt });
      for (const [x, z] of [[2.4, 3], [6.6, 14], [2.6, 18.8]]) w.hoch('hkaefig', m(x), GANG, z, 22, { hang: true, tint: kalt });
      for (const [x, z] of [[7.4, 10.4], [3, 9.6], [9, 19.2]]) w.hoch('hkette', m(x), GANG, z, 8, { hang: true, tint: kalt });
      w.put('hjungfer' + (s < 0 ? 0 : 1), m(1.6), 5.4, s < 0 ? 26 : 38);
      w.put('hpfahl' + (s < 0 ? 0 : 1), m(11.3), 1.6, 16);
      w.wand('bh_girlande3', m(8.5), GANG - 0.02, 1.05, 96, SOUTH, { hang: true });
    }
    w.put('hstuhl', 6.4, 10.5, 32);
    w.put('hbank', 19.4, 9.4, 74);
    w.put('hblock', 23.4, 15.4, 50);
    w.put('hbottich', 1.7, 13.4, 34);
    w.put('hleiche0', 11.6, 2.7, 42);
    w.put('hleiche1', 14.4, 6.3, 34);
    w.put('hleiche2', 20, 3, 44);
    w.put('hleiche0', 10.2, 13.6, 42);
    w.put('hleiche1', 12.4, 16.2, 34);
    w.put('hrest0', 4.4, 19, 40);
    w.put('hrest1', 18.6, 19.2, 40);
    w.put('hrest0', 19.6, 13.4, 40);
    w.put('bh_haufen0', 23.6, 7.4, 50);
    w.put('bh_haufen1', 7, 18.6, 50);
    w.put('hhand0', 15.9, 7.8, 17);
    w.put('hhand1', 2.3, 16.3, 17);
    // ---- hier braucht nichts mehr Licht: bleiche Wurzeln, und im Moos glimmen Sporen, an denen man sich entlangtasten kann
    klettert(w, 'sporen0', 1, 10.6, EAST);
    klettert(w, 'sporen1', 25, 12.4, WEST);
    klettert(w, 'sporen1', 5.4, 21, NORTH);
    klettert(w, 'sporen0', 19.6, 1, SOUTH);
    klettert(w, 'sporen0', 12, 5.9, EAST, 0.9);
    haengt(w, 'wurzel0', 8, GANG, 13.2, WEST);
    haengt(w, 'wurzel1', 25, GANG, 8.8, WEST);

    for (const [x, z] of [[2.2, 10], [13, 4.6], [23.4, 12.6]]) w.dunst('drip', x, z, { rate: 0.5, phase: x }, GANG);
  },
};
