// Station 3: der Beinbaum. Das Gewölbe dieser Rundkirche ist eingestürzt, und unter dem Loch im Dach wächst, was die Mönche aus ihren Toten
// zusammensetzten. Um den Mittelkreis läuft ein Umgang auf zwölf Pfeilern; in seinen Nischen stehen sie selbst. Hinaus geht es nach Osten.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, type Tex, h2 } from '../../arena';
import { GHOST, VIOLET } from '../common';
import { KERZE, KNOCHEN } from '../level/farben';
import { ALTAR, block, durchgang, mauer, offen, reihen, streu } from '../level/stein';
import { type Bau, EAST, NORTH, SOUTH, WEST } from '../level/werk';
import { haengt, klettert, kriecht } from './bewuchs';
import { brennt, feucht, graeber, kerzen, type Lache, platten } from './gebein';

/**
 *   # Mauer   V Fallgitter   O Fallgitter nach Osten   s Umgang   P Pfeiler   . Kirchenboden   Y Beet des Baums   : Runenring   B Altar   S Totenkiste
 */
const MAP = [
  '############################',
  '############ssssss##########',
  '#########ssssssssssss#######',
  '########ssssssssssssss######',
  '#######sssssPs..sPsssss#####',
  '######sssss........sssss####',
  '#####sssP....YYYY....Psss###',
  '####ssss.....YYYY.....ssss##',
  '####ssss..............ssss##',
  '####sss................sss##',
  '###sssP................Psss#',
  '###Ssss.....::::::.....sssS#',
  '###sss......::::::......ssss',
  '###sss......::BB::......ssss',
  '###Ssss.....::BB::.....sssS#',
  '###sssP.....::::::.....Psss#',
  '####sss.....::::::.....sss##',
  '####ssss..............ssss##',
  '####ssss..............ssss##',
  '#####sssP............Psss###',
  '######sssss........sssss####',
  '#######sssssPs..sPsssss#####',
  '########ssssssssssssss######',
  '#########ssssssssssss#######',
  '############ssssss##########',
  '##############VV############',
].map((r, z) => (z === 12 || z === 13 ? r.slice(0, 27) + 'O' : r));
const C = 15,
  CZ = 14;
const UMGANG = 3,
  WAND = 7;

/** Durch das Loch im Dach regnet es herein, und im Umgang läuft es zusammen */
export const BEINBAUM_LACHEN: Lache[] = [[5.2, 15.8, 1.2, 2.2], [25, 9.6, 1.1, 1.8], [11.4, 3, 2.2, 1.1], [19, 22.8, 2.4, 1.1], [7.6, 20.4, 1.7, 1.4], [22.6, 5.6, 1.7, 1.3], [25, 13, 1.6, 1.1], [14.6, 23, 1.6, 1.1]];

const blende = (k: number) => (x: number, z: number): number =>
  k === WAND - 1 ? T.BH_FRIESF : k === 3 ? T.BH_RETAIN : k === 4 ? T.BH_BLIND : (x * 3 + z) % 4 === 0 ? T.BH_LISENE : T.BH_FACE;
/** Im Umgang stehen die Mönche in ihren Nischen, je zwei Kacheln hoch */
const wand = (k: number) => (x: number, z: number): number => {
  const r = h2(x * 5 + 1, z * 3 + 8);
  if (k > 2) return blende(k)(x, z);
  if (k === 2) return T.BH_FRIES;
  return r < 0.6 ? T.BH_MOENCH0 + (Math.floor(r * 30) % 3) * 2 + (k === 0 ? 1 : 0) : k ? T.BH_BLIND : T.BH_SKULLS0 + (Math.floor(r * 50) % 3);
};
const chor = (x: number, z: number): number => (Math.hypot(x + 0.5 - C, z + 0.5 - 13) > 7.2 ? T.BH_CAP : (x + z) & 1 ? T.BH_CHOIR : streu(x, z) < 0.3 ? T.BH_CHOIR2 : T.BH_CHOIR);
const empore = reihen(WAND, blende, UMGANG);
const umgang = (floorTex: Tex): CellType => offen(floorTex, { ceil: UMGANG, ceilTex: T.BH_VAULT, over: WAND, lintel: empore });

const cells: Record<string, CellType> = {
  '#': mauer(WAND, wand),
  V: durchgang(WAND, T.BH_STONE, platten, true),
  O: durchgang(WAND, T.BH_STONE, platten, true, true),
  P: mauer(WAND, (k) => (k < 2 ? T.BH_PIER0 + k : k === 2 ? T.BH_PIER0 + 2 : blende(k))),
  S: block(0.5, T.BH_BOX, T.BH_CAP, { roofTex: T.BH_VAULT, roofY: UMGANG }),
  Y: block(0.25, T.BH_EARTH0, T.BH_EARTH0 + 1),
  B: ALTAR,
  '.': offen(chor),
  ':': offen((x, z) => (x === 12 || x === 17 || z === 11 || z === 16 ? T.BH_RUNE : chor(x, z))),
  s: umgang(feucht(BEINBAUM_LACHEN, graeber(0.24))),
};

const MOND: RGB = [0.78, 0.9, 0.72];

export const BEINBAUM: Bau = {
  map: MAP,
  cells,
  richte: (w) => {
    const fern = { far: true };
    w.lampe('crystal', C, CZ, 0.72, 0.78, 9, VIOLET);

    // ---- der Baum: in seinen Zweigen hängen Lichter
    w.hoch('bh_baum', C, 0.22, 7, 200, { ...brennt(1), rate: 5, tint: [0.86, 0.82, 0.72], ...fern });
    w.schein(C, 8.6, 3.4, 11, KERZE, 0.85, { far: true });
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      const innen = s < 0 ? EAST : WEST;
      w.hoch('bh_lichtc', m(13.6), 0.25, 7.6, 46, brennt(s));
      w.schein(m(13), 8.6, 0.8, 6, KERZE, 0.6);
      // ---- an den Pfeilern Totenlichter, im Umgang Kerzen vor den Mönchen
      w.fackel(m(9), 6.5, s < 0 ? 1 : -1, 0, 'g', 1.15);
      w.fackel(m(9), 19.5, s < 0 ? 1 : -1, 0, 'g', 1.15);
      w.fackel(m(13), 4.9, 0, 1, 'g', 1.15);
      for (const [x, z] of [[5.5, 8.4], [5.6, 18.2], [9.6, 2.7], [9.6, 23.2]]) kerzen(w, z < 12 ? 'c' : 'b', m(x), z, 0.9);
      w.fackel(m(3), 12.9, -s, 0, 'o', 1.05);
      for (const z of [8.2, 17.8]) w.wand('bh_girlande4', m(7.4), UMGANG - 0.02, z, 110, innen, { hang: true });
      w.hoch('bh_fiale', m(8.5), WAND, 6.5, 34, fern);
      w.hoch('hkaefig', m(10.6), 6.6, 17.4, 26, { hang: true, ...fern });
      w.hoch('hkette', m(10.6), 8.4, 17.4, 8, { hang: true, ...fern });
      w.put('bh_haufen0', m(6.2), 20.2, 50);
      w.put('kh_moench' + (s < 0 ? 0 : 1), m(11), 5.9, 42, fern);
    }
    // ---- der Ausgang im Osten
    w.wand('hschaedel', 26.94, 2.04, 13, 60, WEST, { glow: 0.1 });
    w.fackel(27, 11.5, -1, 0, 'c', 1.05);
    w.put('bh_grab1', 10.3, 8.4, 34);
    w.put('bh_grab2', 19.8, 8.8, 34);
    w.put('hleiche1', 17.9, 8.6, 34);
    w.put('hleiche0', 9.6, 15.4, 42);
    w.put('hleiche2', 20.2, 16.9, 44);
    w.put('hrest0', 18.4, 19, 40);
    w.put('hrest1', 11.8, 19.8, 40);
    w.put('hkrone1', 21.4, 11.2, 42);
    w.put('hopfer0', 13.4, 10.2, 30);
    w.put('hopfer1', 16.6, 10.2, 30);

    // ---- was unter dem Loch im Dach wächst: Ranken um das Beet des Baums, Wurzeln am Rand des Gewölbes, im Umgang Moos an den Wänden
    kriecht(w, 'kriech0', 13.9, 8, SOUTH, 1.1);
    kriecht(w, 'polster0', 16.3, 8, SOUTH);
    kriecht(w, 'kriech1', 17, 6.9, EAST);
    kriecht(w, 'polster1', 13, 7.1, WEST);
    klettert(w, 'ranke1', 4, 17, EAST);
    klettert(w, 'moos0', 4, 18.2, EAST);
    klettert(w, 'moos1', 26, 8.4, WEST);
    kriecht(w, 'kriech1', 26, 8.2, WEST);
    klettert(w, 'moos2', 13.2, 1, SOUTH);
    klettert(w, 'moos0', 16.9, 25, NORTH);
    klettert(w, 'ranke0', 10.6, 24, NORTH);
    haengt(w, 'wurzel1', 6, UMGANG + 0.06, 11.9, EAST, 1, { far: true });
    haengt(w, 'wurzel0', 24, UMGANG + 0.06, 14.2, WEST, 1, { far: true });

    // ---- festes Licht: der Mond fällt durch das Loch im Dach auf den Baum
    w.strahl(C, 12, 11, 18, MOND, 1.5, [0, -1, -0.28], 0.46);
    w.strahl(C, 0.6, 9.6, 11, KERZE, 0.9, [0, 1, -0.9], 0.8);
    for (const s of [-1, 1]) {
      w.strahl(C + s * 10, 1.4, 13, 9, KERZE, 0.55);
      w.strahl(C + s * 4, 1, 13, 12, GHOST, 0.6, [s, 1, 0], 0.9);
    }
    w.strahl(C, 2, 20, 9, KNOCHEN, 0.5, [0, 0.6, 1], 1);
  },
};
