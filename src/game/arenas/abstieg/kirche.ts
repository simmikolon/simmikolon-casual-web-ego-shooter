// Station 2: die Klosterkirche von innen. Das Gewölbe über der Vierung ist eingestürzt, durch das Loch fällt der Mond auf den Altar. Wer
// hier Zuflucht suchte, hängt zwischen den Säulen. Unter dem Chorfenster führt das nächste Gitter hinab zu den Gebeinen.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, type Seg, h2 } from '../../arena';
import { AMBER, CYAN, VIOLET } from '../common';
import { ALTAR, block, durchgang } from '../level/stein';
import { type Bau, EAST, SOUTH, WEST } from '../level/werk';

/**
 *   H Kirchenwand   Q V Fallgitter   n Gang   c Chor   C Bündelpfeiler   k Schrein   a Seitenschiff   m Marmor   r Läufer
 *   u Marmor unter dem Loch im Gewölbe   : Runenring   B Altar   p umgestürzte Bank   s Schutt
 */
const MAP = [
  'HHHHHHHHHHHHHHHHQQHHHHHHHHHHHHHHHH',
  'HHHHHHHHHHccccccccccccccHHHHHHHHHH',
  'HHHHHHHHHHccccccccccccccHHHHHHHHHH',
  'HHHHHHHHHHckkcccccccckkcHHHHHHHHHH',
  'HHHHHHHHHHccccccccccccccHHHHHHHHHH',
  'HHHaaaaaaCccccccccccccccCaaaaaaHHH',
  'HHHaaaaaaammmmmmmmmmmmmmaaaaaaaHHH',
  'HHHaaaaaaammmmmrrrrmmmmmaaaaaaaHHH',
  'HHHaaaaaaammmmmrrrrmmmmmaaaaaaaHHH',
  'HHHaaaaaaCmmmmmrrrrmmmmmCaaaaaaHHH',
  'HHHaaaaaaammuuuuuuuuuummaaaaaaaHHH',
  'HHHaaaaaaamuuuuuuuuuuuumaaaaaaaHHH',
  'HHHaaaaaaamuuu::::::uuumaaaaaaaHHH',
  'HHHaaaaaaCmuuu:uuuu:uuumCaaaaaaHHH',
  'HHHaaaaaaamuuu:uBBu:uuumaaaaaaaHHH',
  'HHHaaaaaaamuuu:uBBu:uuumaaaaaaaHHH',
  'HHHaaaaaaammuu:uuuu:uummaaaaaaaHHH',
  'HHHaaaaaaCmmuu::::::uussCaaaaaaHHH',
  'HHHaaaaaaammuuuuuuuuuussaaaaaaaHHH',
  'HHHaaaaaaammmuuuuuuuummmaaaaaaaHHH',
  'HHHaaaaaaammmmmrrrrmmmmmaaaaaaaHHH',
  'HHHaaaaaaCmmmmmrrrrmmmmmCaaaaaaHHH',
  'HHHaaaaaaapppmmrrrrmmpppaaaaaaaHHH',
  'HHHaaaaaaammmmmrrrrmmmmmaaaaaaaHHH',
  'HHHaaaaaaamppmmrrrrmmmppaaaaaaaHHH',
  'HHHaaaaaaCmmmmmrrrrmmmmmCaaaaaaHHH',
  'HHHaaaaaaammmmmrrrrmmmmmaaaaaaaHHH',
  'HHHaaaaaaammmmmrrrrmmmmmaaaaaaaHHH',
  'HHHHHHHHHHHHHHHHVVHHHHHHHHHHHHHHHH',
  'HHHHHHHHHHHHHHHHnnHHHHHHHHHHHHHHHH',
];
const C = 17;
/** Scheitel des Mittelschiffs und der Seitenschiffe */
const HOCH = 5.5,
  SEITE = 3;

const marmor = (x: number, z: number): number => ((x + z) & 1 ? T.KH_MARBLE : T.KH_MARBLE2);
const laeufer = (x: number): number => (x === C - 2 ? T.KH_RUG_L : x === C + 1 ? T.KH_RUG_R : T.KH_RUG);
/** Wand über den Seitenschiffen: Blendbögen, darüber die Fenster des Obergadens, hinter manchen brennt noch etwas */
const obergaden = (x: number, z: number): number => (h2(x * 5 + 9, z * 11 + 1) < 0.4 ? T.KH_STOREY_LIT : T.KH_STOREY);
const HOCHWAND: Seg[] = [
  { y0: SEITE, y1: 3.5, tex: T.TRIM },
  { y0: 3.5, y1: 4.5, tex: T.KH_BLIND },
  { y0: 4.5, y1: HOCH, tex: obergaden },
];
/** wo das Gewölbe fehlt, sieht man in seinen Bruch */
const BRUCH: Seg[] = [
  { y0: HOCH, y1: 6, tex: T.KH_EAVE },
  { y0: 6, y1: 6.5, tex: T.BRICK2 },
];
const schiff = (floorTex: CellType['floorTex'], ceil = HOCH): CellType => ({ solid: false, height: 0, ceil, floorTex, ceilTex: T.KH_VAULT, over: 6.5, lintel: BRUCH });

const cells: Record<string, CellType> = {
  H: {
    solid: true,
    height: 6.5,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.KH_NAVE },
      { y0: 1, y1: 2, tex: T.KH_NAVE2 },
      { y0: 2, y1: 3, tex: T.KH_NAVE2 },
      { y0: 3, y1: 4, tex: T.KH_NAVE2 },
      { y0: 4, y1: 5, tex: T.KH_NAVE3 },
      { y0: 5, y1: 6.5, tex: T.KH_FACE },
    ],
  },
  C: {
    solid: true,
    height: 6.5,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.KH_COL },
      { y0: 1, y1: 4, tex: T.KH_SHAFT },
      { y0: 4, y1: HOCH, tex: T.KH_CAPITAL },
      { y0: HOCH, y1: 6.5, tex: T.KH_FACE },
    ],
  },
  Q: durchgang(6.5, T.KH_NAVE2, T.KH_DAIS, true),
  V: durchgang(6.5, T.KH_NAVE2, T.KH_DAIS, true),
  n: durchgang(6.5, T.KH_NAVE2, T.KH_DAIS),
  c: schiff((x, z) => (x >= C - 2 && x <= C + 1 && z > 1 ? laeufer(x) : T.KH_DAIS), HOCH - 0.25),
  m: schiff(marmor),
  r: schiff(laeufer),
  a: { solid: false, height: 0, ceil: SEITE, floorTex: (x, z) => ((x + z) & 1 ? T.KH_WALK : T.KH_WALK2), ceilTex: T.KH_VAULT, over: 6.5, lintel: [...HOCHWAND, { y0: HOCH, y1: 6.5, tex: T.KH_FACE }] },
  u: { solid: false, height: 0, ceil: 0, floorTex: marmor, shade: 0.7 },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.RUNEFLOOR, shade: 0.7 },
  B: ALTAR,
  k: block(0.5, T.KH_SHRINE, T.KH_SHRINETOP, { roofTex: T.KH_VAULT }),
  p: block(0.5, T.KH_PEW, T.KH_PEWTOP, { roofTex: T.KH_VAULT }),
  s: block(0.75, T.KH_FACE2, T.KH_CAP),
};

const SCHEIBEN: RGB[] = [
  [0.55, 0.3, 1],
  [0.15, 0.75, 1],
  [1, 0.2, 0.75],
];
/** Fenster der Seitenschiffe: z und Art */
const FENSTER: [number, number][] = [
  [7.5, 0],
  [11.5, 1],
  [15.5, 0],
  [19.5, 2],
  [23.5, 1],
];

export const KIRCHE: Bau = {
  map: MAP,
  hoehe: (c, _x, z) => (z > 0 && (c === 'c' || c === 'k') ? 1 : 0),
  cells,
  richte: (w) => {
    const wachs = (phase: number) => ({ frames: 3, rate: 8, phase });
    const haengt = { hang: true };
    w.lampe('crystal', C, 15, 0.72, 0.78, 9, VIOLET);

    // ---- Chor: das große Fenster über dem Gitter, davor die, die nicht mehr hinauskamen
    w.wand('kh_chor', C, 2.75, 1.03, 128, SOUTH, { glow: 0.35, far: true });
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      w.put('kh_leuchter', m(11.4), 1.7, 38, wachs(s));
      w.put('kh_kerzen', m(12), 3.5, 38, wachs(s + 1));
      w.schein(m(11.6), 2.2, 1.7, 6.5, AMBER, 1);
      w.wand('kh_banner', m(13.6), 5, 1.05, 34, SOUTH, { ...haengt, frames: 4, rate: 1.4, phase: s });
      w.put('hkreuz', m(10.8), 4.6, 46);
      // Lüster über dem Schiff, zwischen den Säulen hängen Käfige und Ketten
      w.hoch('hkaefig', m(9.5), 3, 7.5, 24, haengt);
      w.hoch('hkaefig', m(9.5), 3, 19.5, 24, haengt);
      w.hoch('hkette', m(9.5), 3, 11.6, 8, haengt);
      w.hoch('hhalb', m(12.4), HOCH, 8.4, 30, { ...haengt, frames: 3, rate: 3, phase: s });
      w.fackel(m(10), 13.5, s < 0 ? 1 : -1, 0, 'o', 1.2);
      w.fackel(m(10), 21.5, s < 0 ? 1 : -1, 0, 'c', 1.2);
      w.fackel(m(9), 5.5, s < 0 ? -1 : 1, 0, 'c', 1.2);
      w.wand('kh_banner', m(9.5), 4.4, 14.04, 34, SOUTH, { ...haengt, frames: 4, rate: 1.4, phase: s + 2 });
      w.wand('kh_banner', m(9.5), 4.4, 22.04, 34, SOUTH, { ...haengt, frames: 4, rate: 1.4, phase: s + 3 });
      for (const [z, k] of FENSTER) {
        const art = s < 0 ? k : (k + 1) % 3;
        w.wand('kh_lanz' + art, m(3.03), 1.1, z, 30, s < 0 ? EAST : WEST, { glow: 0.25 });
        w.strahl(m(3.2), 2.8, z, 9, SCHEIBEN[art], 1.5, [-s, -0.8, 0], 0.55);
      }
      w.put('kh_kerzen', m(3.6), 26.6, 38, wachs(s));
      w.schein(m(4), 26.4, 0.9, 5, AMBER, 0.85);
    }
    for (const z of [7, 21.5]) {
      w.hoch('kh_luester', C, HOCH, z, 84, { ...haengt, ...wachs(z) });
      w.schein(C, z, 3.6, 10.5, AMBER, 1.1);
    }

    // ---- unter dem Loch: Schutt, Regenwasser tropft, Mondlicht
    w.dunst('drip', 13.4, 11.6, { rate: 0.5, phase: 0.2 }, 5.4);
    w.dunst('drip', 20.4, 16.4, { rate: 0.38, phase: 0.6 }, 5.4);
    w.dunst('drip', 14.6, 18.4, { rate: 0.3, phase: 0.9 }, 5.4);
    w.put('kh_masswerk', 22.9, 19.4, 58, {}, -0.3);
    w.put('hrest1', 12.2, 18.6, 40);
    w.put('hleiche0', 21.6, 12.4, 42);
    w.put('hleiche2', 13.2, 24, 46);
    w.put('hleiche1', 20.4, 7.4, 34);
    w.put('kh_pult', 14.4, 4.4, 38, { tint: [0.42, 0.4, 0.46] });
    // ---- Seitenschiffe
    w.put('hgeruest0', 5.4, 9.6, 58);
    w.put('hrest0', 4.4, 17.6, 40);
    w.put('hleiche0', 7, 22.6, 42);
    w.put('hkreuz', 29.6, 13.4, 46);
    w.put('hrest0', 28, 24.4, 40);
    w.put('hleiche1', 27.4, 9, 34);
    w.wand('hgerippe', 3.04, 0.5, 13.5, 26, EAST);
    w.wand('hgerippe', 30.96, 0.5, 21.5, 26, WEST);
    w.put('hpfahl0', 5, 25.4, 15);
    w.put('hpfahl1', 29.4, 6.6, 15);

    // ---- festes Licht
    w.strahl(C, 9, 15, 13, [0.42, 0.52, 0.95], 1.8, [0.1, -1, 0], 0.62);
    w.strahl(C, 4.4, 1.3, 14, [1, 0.35, 0.8], 0.8, [0, -0.5, 1], 0.75);
    for (const s of [-1, 1]) w.strahl(C + s * 1.6, 4, 1.3, 9, CYAN, 0.9, [s * 0.4, -0.8, 1], 0.55);
    w.strahl(C, 3.4, 26.4, 9, AMBER, 0.6);
  },
};
