// Station 6: das Höllentor. Unter offenem Feuerhimmel, vor einer Mauer aus Verdammten, über die sich ein Titan heraufzieht. Hier
// treibt Funkenflug, und immer wieder bricht der Funkensturm los – Schutz geben die Torhalle und die beiden Baldachine.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, type Seg, h2 } from '../../arena';
import { basalt, type Emit, felsbrocken, feuerschale, haufen, splitter, titanenhand } from '../../formen';
import { VIOLET } from '../common';
import { FEUER, KNOCHEN, SEELE } from '../level/farben';
import { ALTAR, durchgang } from '../level/stein';
import { type Bau, NORTH } from '../level/werk';

/**
 *   # Fels   G Höllentor   C seine Türme   X Obsidiannadel   F Glutfall   V Fallgitter   , Dach   P Pfeiler
 *   . Asche   k Knochen   p Pflaster am Tor   t Podest   : Runenring   B Altar   ~ Glut   Y Feuerschale   O Obelisk   M Fels   K Gebein   R Basalt
 */
const MAP = [
  '################VV################',
  '##........,,,,,,,,,,,,,,........##',
  '##........,,,,,,,,,,,,,,........##',
  '##........P,,P,,,,,,P,,P........##',
  '#................................#',
  '#..K.........................O...#',
  '#................................#',
  '#..P,,P....................P,,P..#',
  '#..,,,,....................,,,,..#',
  '#..,,,,....................,,,,..#',
  '#..P,,P....................P,,P..#',
  '#......Y..................Y......#',
  '#............tttttttt............#',
  '#...........tt::::::tt...........#',
  '#...........tt:tttt:tt...........#',
  '#...........tt:tBBt:tt...........#',
  '#...........tt:tBBt:tt...........#',
  '#...........tt:tttt:tt...........#',
  '#...........tt::::::tt...........#',
  '#............tttttttt............#',
  '#......Y..................Y......#',
  '#.O............................K.#',
  '#..M...kkkkkkkkkkkkkkkkkkkkk.....#',
  '#~~~~~~~kkkkkkkkkkkkkkkkkk~~~~~~~#',
  'F~~~~R~~~kkkkkkkkkkkkkkkk~~~~~~~~F',
  'F~~~~~~~~~pppppppppppppp~~~R~~~~~F',
  'F~~~~~~~~~~pppppppppppp~~~~~~~~~~F',
  '#~~~~~~~~~~pppppppppppp~~~~~~~~~~#',
  '#~~~~~~~XXCGGGGGGGGGGGGCXX~~~~~~~#',
  '##########CGGGGGGGGGGGGC##########',
  '##################################',
];
const C = 17;
const FELS = 5,
  DACH = 2,
  TOR = 9;

const fels =
  (k: number) =>
  (x: number, z: number): number => {
    const r = h2(x * 7 + 3 + k * 11, z * 3 + 5);
    return r < 0.1 ? T.HELL_FACES : r < 0.22 ? T.HELL_VEIN : r < 0.6 ? T.HELL_ROCK : T.HELL_ROCK2;
  };
/** Das Tor: unten die Flügel, darüber Reihen von Verdammten, oben die Fangzähne */
const TORWAND: Seg[] = [
  { y0: 0, y1: 1, tex: T.HELL_GATE },
  { y0: 1, y1: 2, tex: T.HELL_GATE2 },
  { y0: 2, y1: 3, tex: T.HELL_GATE2 },
  { y0: 3, y1: 4, tex: T.HELL_GATE_TOP },
  { y0: 4, y1: 5, tex: T.HELL_RELIEF },
  { y0: 5, y1: 6, tex: T.HELL_FACES },
  { y0: 6, y1: 7, tex: (x, z) => (h2(x, z) < 0.5 ? T.HELL_FACES : T.HELL_BRICK) },
  { y0: 7, y1: 8, tex: T.HELL_FACES },
  { y0: 8, y1: TOR, tex: T.HELL_CROWN },
];
const DACHSTEIN: Seg[] = [
  { y0: DACH, y1: DACH + 1, tex: T.HELL_ROOF },
  { y0: DACH + 1, y1: 3.5, tex: T.HELL_TRIM },
];
const HALLE: Seg[] = [
  { y0: 3, y1: 4, tex: T.HELL_FACES },
  { y0: 4, y1: FELS, tex: T.HELL_CROWN },
];
const decke = (x: number, z: number): number => (h2(x * 7 + 1, z * 3 + 8) < 0.16 ? T.HELL_DECKE2 : T.HELL_DECKE);
const nadel = (k: number) => (x: number, z: number): number => (h2(x * 3 + k * 7, z * 5 + k) < 0.3 ? T.HELL_SPIRE2 : T.HELL_SPIRE);
const asche = (x: number, z: number): number => {
  const r = h2(x + 11, z + 7);
  return r < 0.55 ? T.HELL_ASH2 : r < 0.88 ? T.HELL_ASH : T.HELL_ASH3;
};
const gebein = (x: number, z: number): number => {
  const r = h2(x + 5, z + 13);
  return r < 0.36 ? T.HELL_BONES : r < 0.58 ? T.HELL_BONES2 : T.HELL_ASH2;
};
const pflaster = (x: number, z: number): number => (h2(x + 23, z + 3) < 0.66 ? T.HELL_PAVE : T.HELL_PAVE2);
/** Torhalle im Norden (drei hoch) oder Baldachin */
const halle = (z: number): boolean => z < 4;

const cells: Record<string, CellType> = {
  '#': { solid: true, height: FELS, ceil: 0, segs: [0, 1, 2, 3, 4].map((k) => ({ y0: k, y1: k + 1, tex: k === 4 ? T.HELL_CROWN : fels(k) })) },
  F: {
    solid: true,
    height: FELS,
    ceil: 0,
    footTex: T.LAVAFALL,
    segs: [
      { y0: 0, y1: 4, tex: T.LAVAFALL },
      { y0: 4, y1: FELS, tex: T.FALLMOUTH },
    ],
  },
  G: { solid: true, height: TOR, ceil: 0, segs: TORWAND },
  C: { solid: true, height: TOR + 1, ceil: 0, segs: Array.from({ length: TOR + 1 }, (_, k) => ({ y0: k, y1: k + 1, tex: k === TOR ? T.HELL_CROWN : k % 3 === 2 ? T.HELL_RELIEF : k % 3 ? T.HELL_CHAINS : T.HELL_BRICK })) },
  X: { solid: true, height: 11, ceil: 0, segs: [...Array.from({ length: 10 }, (_, k): Seg => ({ y0: k, y1: k + 1, tex: nadel(k) })), { y0: 10, y1: 11, tex: T.HELL_SPIRE_TOP }] },
  V: durchgang(FELS, T.HELL_FACES, T.HELL_PAVE, true),
  P: {
    solid: true,
    height: FELS,
    ceil: 0,
    segs: [{ y0: 0, y1: 1, tex: T.HELL_PILLAR }, { y0: 1, y1: 2, tex: T.HELL_PILLAR }, { y0: 2, y1: 3, tex: T.HELL_PILLAR_TOP }, ...HALLE],
  },
  p: { solid: false, height: 0, ceil: 0, floorTex: pflaster, riserTex: T.HELL_CLIFF },
  '.': { solid: false, height: 0, ceil: 0, floorTex: asche },
  k: { solid: false, height: 0, ceil: 0, floorTex: gebein },
  t: { solid: false, height: 0, ceil: 0, floorTex: (x, z) => (h2(x + 2, z + 19) < 0.8 ? T.HELL_SLAB : T.HELL_SLAB2), riserTex: T.HELL_TIER },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.HELL_RUNE },
  '~': { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true },
  ',': { solid: false, height: 0, ceil: 3, floorTex: pflaster, ceilTex: decke, lintel: HALLE, over: FELS },
  B: ALTAR,
  Y: { solid: true, height: 1, ceil: 0, form: feuerschale(T.HELL_SPIRE, T.HELL_EISEN, T.HELL_KOHLE) },
  O: { solid: true, height: 3, ceil: 0, form: splitter(3, (_x, _z, k) => (k === 1 ? T.HELL_SPIRE2 : T.HELL_SPIRE)) },
  M: { solid: true, height: 1, ceil: 0, form: felsbrocken(() => T.HELL_ROCK) },
  K: { solid: true, height: 0.5, ceil: 0, form: haufen(T.OSS_BONES, T.HELL_BONES) },
  R: { solid: true, height: 1, ceil: 0, form: basalt(1, T.HELL_COLUMN, T.HELL_COLUMN_TOP) },
  // Baldachin: niedriger als die Torhalle
  d: { solid: false, height: 0, ceil: DACH, floorTex: pflaster, ceilTex: decke, lintel: DACHSTEIN },
  D: { solid: true, height: 3.5, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.TE_PFEILER }, { y0: 1, y1: DACH, tex: T.TE_PFEILER_TOP }, ...DACHSTEIN] },
};

export const HOELLENTOR: Bau = {
  // (auf der Karte oben heißen Torhalle und Baldachine gleich; hier bekommt jedes sein Zeichen)
  map: MAP.map((row, z) => (halle(z) ? row : row.replaceAll(',', 'd').replaceAll('P', 'D'))),
  hoehe: (c) => (c === 't' || c === ':' || c === 'B' ? 1 : 0),
  cells,
  richte: (w) => {
    const fern = { far: true };
    w.lampe('crystal', C, 16, 0.97, 0.78, 11, VIOLET);
    for (const x of [7.5, 26.5]) for (const z of [11.5, 20.5]) w.lampe('hfire', x, z, 0.98, 0.67, 8, FEUER, 1.3);
    // Seelenlaternen unter jedem Dach: dort ist man vor dem Sturm sicher
    for (const x of [5, 29]) w.lampe('hseele', x, 9, DACH - 18 / 32, 0.1, 6, SEELE, 1);
    for (const x of [12, 22]) w.lampe('hseele', x, 2.4, 3 - 18 / 32, 0.1, 6.5, SEELE, 1);
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      w.fackel(m(10.5), 28, 0, -1, 'o', 1.4);
      w.schein(m(2.4), 25, 2, 10, FEUER, 1.4);
      w.schein(m(9), 25.4, 1, 8, FEUER, 0.8);
      w.fackel(m(1), 6, -s, 0, 'o', 1);
      w.fackel(m(1), 17, -s, 0, 'o', 1);
      w.fackel(m(8.5), 1, 0, 1, 'g', 1);
      w.schein(m(11), 24.5, 6.5, 14, KNOCHEN, 1.1, { mode: 'steady', far: true });
      w.wand('hfahne', m(15.2), 8, 27.97, 26, NORTH, { ...fern, hang: true, frames: 3, rate: 4, wind: true, phase: s });
      w.wand('hfahne', m(12), 3.8, 4.03, 24, [1, 0], { hang: true, frames: 3, rate: 4, wind: true, phase: s });
      w.put('hgeruest0', m(8.6), 26.4, 61, fern);
      w.put('htitanhand', m(3.4), 13.6, 134, fern);
      w.put('hpfahl0', m(11.4), 20.8, 15);
      w.put('hpfahl1', m(11.6), 11.4, 15);
      w.dunst('fume', m(5.5), 24.4);
      w.dunst('fume', m(3), 26.6);
    }
    w.wand('hschaedel', C, 6, 27.9, 150, NORTH, { ...fern, glow: 0.15 });
    w.put('hgalgen', 3.6, 19.4, 80, fern);
    w.put('hrad', 30.6, 19.2, 60, fern);
    w.put('hgalgen', 29.6, 13, 76, fern);
    w.put('hkreuz', 4.4, 5.4, 46);
    w.put('htot0', 25, 5.6, 108);
    w.put('htot1', 8.6, 5.4, 104);
    w.put('hwirbel0', 12, 22.6, 82);
    w.put('hwirbel1', 22.4, 23.4, 82);
    w.put('hleiche0', 13.4, 25.4, 48);
    w.put('hleiche1', 20.4, 24.6, 34);
    w.put('hleiche2', 9.6, 14.4, 46);
    w.put('hleiche1', 25, 17.4, 34);
    w.put('hopfer0', 14.6, 27.2, 30);
    w.put('hopfer1', 19.4, 27.2, 30);
    w.put('hrest0', 24.4, 9.4, 40);
    w.put('hrest1', 8.4, 17.6, 42);
    w.put('hwaffen0', 20.8, 21, 34);
    w.put('hwaffen1', 13, 10.6, 34);
    w.put('hschwefel0', 7.4, 22.6, 38);
    w.put('hschwefel1', 27.2, 22.4, 38);
    w.put('hkrone0', 3.5, 5.5, 38, {}, -0.26);
    w.put('hkrone1', 31.5, 21.5, 38, {}, -0.26);
    for (const [x, z] of [[4.5, 23.6], [30, 25], [7.5, 26.6], [25.5, 26.2]]) w.put('hhand', x, z, 16, { frames: 2, rate: 0.9, phase: x }, -0.25);

    for (const s of [-1, 1]) {
      w.strahl(C + s * 4, 0.4, 25.4, 13, FEUER, 1.8, [0, 1, 0.7], 1);
      w.strahl(C + s * 9, 7, 18, 16, KNOCHEN as RGB, 1.1, [-s * 0.2, 0, 1], 0.9);
    }
    w.strahl(C, 4.5, 26.6, 13, FEUER, 1.3, [0, -0.7, -1], 0.8);
  },
};

/** Der Titan zieht sich über das Tor herauf: seine Hände, gegenüber denen der Hölle um die Hochachse gedreht. (x, z) = Mitte der Felswand, y = ihr Boden */
export function titan(x: number, y: number, z: number, emit: Emit): void {
  const tex = { bein: T.TITAN_BEIN, russ: T.TITAN_RUSS, horn: T.TITAN_HORN };
  const gedreht: Emit = (p, uv, t, n) => emit(p.map(([a, b, c]) => [2 * x - a, b, 2 * z - c]), uv, t, [-n[0], n[1], -n[2]]);
  for (const s of [-1, 1] as const) titanenhand(x + s * 12.6, y, z, s === 1 ? -1 : 1, tex, gedreht);
}
