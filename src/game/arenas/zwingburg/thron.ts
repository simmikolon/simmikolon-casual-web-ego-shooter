// Station 7: der Thronsaal. Schwarz und Gold, und nur kaltes Feuer: Der König der Burg sitzt nicht mehr darauf, aber seine Vorgänger sehen
// noch zu. Hinter der Thronwand liegt der Ausgang.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, type Tex } from '../../arena';
import { AMBER, CYAN, VIOLET } from '../common';
import { KERZE, SEELE } from '../level/farben';
import { ALTAR, block, durchgang, mauer, offen, streu } from '../level/stein';
import { type Bau, EAST, SOUTH, WEST } from '../level/werk';

/**
 *   K Wand   W Thronwand   J Säule   O V Fallgitter   . Platten   d Thronstufe   l p q Läufer   u Sockel   : Runenring   B Altar
 */
const MAP = [
  'KKKKKKKKKKKKOOKKKKKKKKKKKK',
  'KKKK..................KKKK',
  'KKKK..................KKKK',
  'KKK.......WWWWWW.......KKK',
  'KKK.......dddddd.......KKK',
  'KKK.......dddddd.......KKK',
  'KKK...J....lppq....J...KKK',
  'KKK........lppq........KKK',
  'KKK.......::::::.......KKK',
  'KKu.......:....:.......uKK',
  'KKu.......:.BB.:.......uKK',
  'KKu.......:.BB.:.......uKK',
  'KKu.......:....:.......uKK',
  'KKK.......::::::.......KKK',
  'KKK...J....lppq....J...KKK',
  'KKK........lppq........KKK',
  'KKK........lppq........KKK',
  'KKK...J....lppq....J...KKK',
  'KKKK.......lppq.......KKKK',
  'KKKKKKKKKKKKVVKKKKKKKKKKKK',
];
const C = 13;
const DECKE = 5,
  WAND = 6,
  LEHNE = 4;

const wand = (k: number) => (x: number, z: number): number => {
  const r = streu(x, z, k);
  return k === 0 ? (r < 0.14 ? T.KR_FLAME : T.KR_HALLW) : k < 4 ? (k === 2 && r < 0.2 ? T.KR_BLIND : T.KR_HALLW2) : k === 4 ? T.KR_HALLW3 : T.BASALT2;
};
const platten = (x: number, z: number): number => ((x + z) % 4 === 0 ? T.KR_OBS2 : T.KR_HALL2);
const unter = (floorTex: Tex, more: Partial<CellType> = {}): CellType => offen(floorTex, { ceil: DECKE, ceilTex: T.KR_COFFER, ...more });

const cells: Record<string, CellType> = {
  K: mauer(WAND, wand),
  W: mauer(LEHNE, (k) => (k === 0 ? T.KR_SOCKEL : k === 3 ? T.KR_FRIES : T.KR_FACE), { topTex: T.KR_CAP, roofTex: T.KR_COFFER }),
  J: mauer(WAND, (k) => (k === 0 ? T.KR_COL : k < 4 ? T.KR_SHAFT : k === 4 ? T.KR_CAPITAL : T.BASALT2)),
  O: durchgang(WAND, T.BASALT2, T.KR_DAIS, true),
  V: durchgang(WAND, T.BASALT2, T.KR_DAIS, true),
  u: block(0.5, T.KR_SOCKEL, T.KR_CAP, { roofTex: T.KR_COFFER }),
  B: { ...ALTAR, roofTex: T.KR_COFFER },
  '.': unter(platten),
  d: unter(T.KR_DAIS, { riserTex: T.KR_RISER }),
  l: unter(T.KR_PATH_L),
  p: unter(T.KR_PATH),
  q: unter(T.KR_PATH_R),
  ':': unter(T.KR_OBS_RUNE),
};

const GOLD: RGB = [1, 0.74, 0.3];

export const THRONSAAL: Bau = {
  map: MAP,
  hoehe: (c) => (c === 'd' ? 1 : 0),
  cells,
  richte: (w) => {
    const fern = { far: true };
    const feuer = (phase: number) => ({ frames: 4, rate: 9, phase });
    const wachs = (phase: number) => ({ frames: 3, rate: 8, phase, tint: [0.7, 0.64, 0.56] as RGB });
    w.lampe('crystal', C, 11, 0.72, 0.78, 9, VIOLET);

    // ---- der Thron, darüber die Maske des Königs
    w.wand('kr_thron', C, 0.25, 4.05, 120, SOUTH, fern);
    w.wand('hschaedel', C, LEHNE - 0.35, 4.1, 84, SOUTH, { ...fern, glow: 0.1 });
    w.put('hleiche1', 11.4, 5.5, 34);
    w.put('hkrone1', 14.8, 5.4, 44);
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      const innen = s < 0 ? EAST : WEST;
      w.put('kr_waechter', m(9.2), 4.6, 64, fern);
      w.wand('kr_banner', m(10.9), 3.9, 4.06, 30, SOUTH, { ...fern, hang: true, frames: 4, rate: 1.4, phase: s });
      w.wand('kr_banner', m(6), 4.6, 1.05, 36, SOUTH, { ...fern, hang: true, frames: 4, rate: 1.4, phase: s + 1 });
      w.fackel(m(11), 1, 0, 1, 'c', 1.15);
      w.fackel(m(8), 1, 0, 1, 'o', 1.15);

      // ---- die Alten: Könige aus Stein, mit Feuer im Schoß
      w.wand('kr_koenig' + (s < 0 ? 0 : 2), m(2.1), 0.5, 11, 104, innen, fern);
      w.schein(m(3.4), 11, 1.5, 6.5, GOLD, 1);
      w.put('kh_kerzen', m(2.6), 9.5, 38, wachs(s));
      w.put('kh_kerzen', m(2.6), 12.5, 38, wachs(s + 2));

      // ---- kaltes Feuer zwischen den Säulen, Ampeln unter der Decke
      for (const z of [4.8, 15.8]) {
        w.put('kr_kalt', m(5), z, 44, feuer(z + s));
        w.schein(m(5.3), z, 1.1, 7.5, CYAN, 1.15);
      }
      for (const z of [7.6, 14.4]) {
        w.hoch('kr_ampelh', m(8.6), DECKE, z, 30, { hang: true, ...feuer(z), ...fern });
        w.schein(m(8.6), z, 2.4, 7, GOLD, 0.95);
      }
      w.put('kh_leuchter', m(10.3), 17.5, 40, wachs(s));
      w.schein(m(10.3), 17.3, 1.4, 5.5, KERZE, 0.9);
      w.wand('kr_maske', m(3.04), 1.3, 7.5, 32, innen, { glow: 0.12 });
      w.wand('kr_maske', m(3.04), 1.3, 14.6, 32, innen, { glow: 0.12 });
      w.put('kr_urne0', m(4.6), 2.2, 28);
      w.put('kr_urne1', m(5.5), 1.8, 26);
      w.hoch('hkaefig', m(6.6), DECKE, 11, 26, { hang: true, ...fern });
    }
    w.put('kr_urne2', 20.6, 2.4, 26);
    w.put('hleiche0', 8.4, 8.6, 42);
    w.put('hleiche2', 17.8, 13.4, 44);
    w.put('hrest0', 16.8, 6.6, 40);
    w.put('hrest1', 9.2, 16.2, 40);
    w.put('kr_asche0', 18.6, 7.8, 46);
    w.put('kr_asche1', 7.6, 13.4, 46);
    w.put('hopfer0', 15, 6.4, 30);
    w.put('hwaffen0', 20.6, 9.6, 34);
    w.put('hwaffen1', 5.2, 9.2, 34);

    // ---- festes Licht: kalt von unten an den Thron, Gold von den Ampeln
    w.strahl(C, 0.7, 7.4, 11, SEELE, 1.9, [0, 0.7, -1], 0.85);
    w.strahl(C, 4.6, 6, 9, GOLD, 1.2, [0, -0.8, -1], 0.7);
    for (const s of [-1, 1]) {
      w.strahl(C + s * 7, 0.8, 11, 9, AMBER, 1, [s, 0.5, 0], 1);
      w.strahl(C + s * 8, 0.8, 5, 9, CYAN, 0.8, [0, 1, -0.4], 1.2);
    }
  },
};
