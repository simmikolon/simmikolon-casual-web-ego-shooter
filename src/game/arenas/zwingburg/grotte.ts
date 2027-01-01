// Station 2: die Pilzgrotte. Unter der Burg wächst, was sich von den Toten nährt. Kein Himmel; Licht geben die Pilze und das Wasser.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, type Tex, WATER_DEPTH, h2 } from '../../arena';
import { VIOLET } from '../common';
import { KNOCHEN } from '../level/farben';
import { ALTAR, block, durchgang, mauer, offen } from '../level/stein';
import { type Bau, SOUTH } from '../level/werk';
import { fels, hoehlengrund } from './fels';

/**
 *   R Fels   Q Felssäule   P Polster mit Riesenpilz   . Höhlengrund   " Pilzrasen   ~ Wasser   : Runenring   B Altar   O V Fallgitter
 */
const MAP = [
  'RRRRRRRRRRRROORRRRRRRRRRRR',
  'RRRRRRR............RRRRRRR',
  'RRRR...P........P...""RRRR',
  'RRR"......""..........""RR',
  'RR"".~~~.............P""RR',
  'RR".~~~~~...............RR',
  'R..~~~~~...........~~....R',
  'R...~~~...::::::..~~~~...R',
  'R.........:....:..~~~~~..R',
  'RQ.......":.BB.:"..~~~..QR',
  'RR......"":.BB.:"".......R',
  'R.........:....:.........R',
  'R"".......::::::.......""R',
  'R""P..................P""R',
  'RR"...Q..........Q....""RR',
  'RR................~~~...RR',
  'RRR..""..........~~~~..RRR',
  'RRRR"""...........~~..RRRR',
  'RRRRRR..............RRRRRR',
  'RRRRRRRRRRRRVVRRRRRRRRRRRR',
];
const C = 13;
const DECKE = 3.5,
  WAND = 4.5;

/** Hier sitzt es überall im Fels: unten Moos und Leuchtpilze, oben blaue Adern */
const wand = (k: number) => (x: number, z: number): number => {
  const q = h2(x * 5 + 2 + k * 3, z * 9 + 4);
  if (k < 2 && q < 0.3) return T.KL_ROCK_FUNGUS;
  if (k > 0 && q > 0.86) return T.KL_ROCK_VEIN;
  return fels(k)(x, z);
};
const rasen = (x: number, z: number): number => (h2(x + 5, z + 23) < 0.6 ? T.KL_SHROOM_FLOOR : T.KL_SHROOM_FLOOR2);
const unter = (floorTex: Tex, more: Partial<CellType> = {}): CellType => offen(floorTex, { ceil: DECKE, ceilTex: T.KL_CAVE_CEIL, shade: -0.35, ...more });

const cells: Record<string, CellType> = {
  R: mauer(WAND, wand),
  Q: mauer(WAND, (k) => fels(k)),
  O: durchgang(WAND, T.KL_ROCK, T.KL_CAVE_FLOOR, true),
  V: durchgang(WAND, T.KL_ROCK, T.KL_CAVE_FLOOR, true),
  P: block(0.25, T.KL_BOULDER, T.KL_MOSS_FLOOR3, { roofTex: T.KL_CAVE_CEIL }),
  B: { ...ALTAR, roofTex: T.KL_CAVE_CEIL },
  '.': unter(hoehlengrund),
  '"': unter(rasen),
  ':': unter(T.TOWN_RUNE),
  '~': unter(T.WATER, { water: true }),
};

const TUERKIS: RGB = [0.16, 0.92, 0.85],
  GRUEN: RGB = [0.56, 1, 0.26],
  LILA: RGB = [0.72, 0.4, 1];
/** Die Riesen: Art, Ort, Größe */
const RIESEN: [string, number, number, number][] = [
  ['v', 7.5, 2.5, 100],
  ['v', 16.5, 2.5, 100],
  ['', 21.5, 4.5, 88],
  ['g', 3.5, 13.5, 92],
  ['', 22.5, 13.5, 96],
];
const ART: Record<string, RGB> = { '': TUERKIS, g: GRUEN, v: LILA };

export const GROTTE: Bau = {
  map: MAP,
  cells,
  richte: (w) => {
    w.lampe('crystal', C, 10, 0.72, 0.78, 9, VIOLET);
    for (const [art, x, z, gross] of RIESEN) {
      w.put('klpilz' + art, x, z, gross, { frames: 2, rate: 1.1, phase: x + z, glow: 0.7 });
      w.schein(x, z, 1.6, 8, ART[art], 1.15);
    }
    for (const [art, x, z] of [['', 9.4, 3.6], ['g', 3.4, 4.6], ['', 22.6, 2.8], ['g', 8.6, 10.5], ['', 17.4, 10.5], ['g', 2.4, 12.6], ['', 23.5, 13], ['g', 5.8, 16.6], ['', 4.6, 17.3], ['g', 22.4, 15.4]] as const)
      w.put('klbusch' + art, x, z, 30, { frames: 2, rate: 1.3, phase: x * 2 + z, glow: 0.7 });
    w.schein(4, 4, 0.7, 5, GRUEN, 0.7);
    w.schein(5.4, 16.8, 0.7, 5.5, GRUEN, 0.85);
    // das Wasser leuchtet von innen
    for (const [x, z] of [[6, 5.6], [20.4, 8], [19.4, 15.8]]) {
      w.schein(x, z, 0.5, 6.5, TUERKIS, 0.8);
      w.dunst('drip', x + 0.4, z, { rate: 0.8, phase: x }, DECKE);
      w.dunst('mist', x, z, {}, -WATER_DEPTH);
    }

    // ---- der Ausgang: zwischen den violetten Riesen, darüber der Schädel eines Trolls
    w.wand('hschaedel', C, 2.06, 1.04, 80, SOUTH, { glow: 0.1 });
    w.fackel(10.5, 1, 0, 1, 'v', 1.1);
    w.fackel(15.5, 1, 0, 1, 'v', 1.1);
    w.fackel(9, 19, 0, -1, 'c', 1);
    w.fackel(17, 19, 0, -1, 'c', 1);

    // ---- Tropfsteine, und die, von denen die Pilze leben
    for (const [k, x, z, b] of [[1, 9.2, 4.4, 20], [0, 11.4, 6, 14], [2, 17.2, 4.8, 12], [1, 20.6, 9.4, 20], [0, 5.4, 9.2, 14], [2, 8.2, 13, 12], [1, 15, 15.4, 18], [0, 19.4, 12.4, 14], [2, 12.2, 3, 12], [0, 3, 7.5, 14]])
      w.hoch('kltropf' + k, x, DECKE, z, b, { hang: true });
    for (const [k, x, z] of [[1, 9.4, 16.8], [0, 20.4, 17], [1, 2.6, 8], [0, 23, 10.6], [1, 18.6, 3]]) w.put('klstalag' + k, x, z, k ? 18 : 14);
    for (const [x, z] of [[6.6, 2.2], [20, 2.3], [5, 15.4]]) w.hoch('klranke0', x, DECKE, z, 30, { hang: true });
    w.put('hleiche0', 9, 12.6, 42);
    w.put('hleiche2', 18, 12.8, 44);
    w.put('hrest0', 6.6, 8.9, 40);
    w.put('hrest1', 17.6, 14.4, 40);
    w.put('hkrone0', 18.6, 5.6, 44);
    w.put('hhand1', 5.5, 6.4, 17, {}, -WATER_DEPTH);
    w.put('hhand0', 20.6, 8.5, 17, {}, -WATER_DEPTH);

    // ---- festes Licht
    for (const s of [-1, 1]) {
      w.strahl(C + s * 4, 0.6, 3.4, 9, LILA, 1.3, [0, 0.8, -1], 1);
      w.strahl(C + s * 9, 0.6, 12, 9, s < 0 ? GRUEN : TUERKIS, 0.9);
    }
    w.strahl(C, 2.6, 10, 8, KNOCHEN, 0.5, [0, -1, 0], 0.9);
  },
};
