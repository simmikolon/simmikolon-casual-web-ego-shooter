// Station 5: der Marterkeller. Niedrige Zellen links und rechts, in der Mitte die Halle, in der gearbeitet wurde. Es ist der einzige Ort
// ganz ohne Himmel; Licht geben nur die Kohlen, die Glut in den Ecken und das kalte Feuer in den Zellen.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, type Seg, h2 } from '../../arena';
import { feuerschale } from '../../formen';
import { AMBER, VIOLET } from '../common';
import { FEUER, KERZE, KNOCHEN, SEELE } from '../level/farben';
import { ALTAR, block, durchgang, wahl } from '../level/stein';
import { type Bau, EAST, NORTH, WEST } from '../level/werk';

/**
 *   # Wand   Q Pfeiler   h Halle   z Zelle   : Runenring   B Altar   % Glut   f Glutfall   V O Fallgitter   Y Kohlenschale   T Streckbank   C Sarg
 */
const MAP = [
  '################VV################',
  '##hhhhhhhhhhhhhhhhhhhhhhhhhhhhhh##',
  '##hhhhhhhhhhhhhhhhhhhhhhhhhhhhhh##',
  '##hhhhQhhhhhQhhhhhhhhQhhhhhQhhhh##',
  '##hhhhhhhhhhhhhhhhhhhhhhhhhhhhhh##',
  '#######hhhhhhhhhhhhhhhhhhhh#######',
  '#zzzzz#hhhhhhhhhhhhhhhhhhhh#zzzzz#',
  '#zzzzzzhhhYhhhhhhhhhhhhYhhhzzzzzz#',
  '#zzzzzzhhhhQhhhhhhhhhhQhhhhzzzzzz#',
  '#zzzzzzhhhhhhhhhhhhhhhhhhhhzzzzzz#',
  '#zzzzz#hhhhhhh::::::hhhhhhh#zzzzz#',
  '#######hhhhhhh:hhhh:hhhhhhh#######',
  '##zzzzhhhhhhhh:hBBh:hhhhhhhhzzzz##',
  '##zzzzhhhhhhhh:hBBh:hhhhhhhhzzzz##',
  '#######hhhhhhh:hhhh:hhhhhhh#######',
  '#zzzzz#hhhhhhh::::::hhhhhhh#zzzzz#',
  '#zzzzzzhhhhhhhhhhhhhhhhhhhhzzzzzz#',
  '#zzzzzzhhhhQhhhhhhhhhhQhhhhzzzzzz#',
  '#zzzzzzhhhYhhhhhhhhhhhhYhhhzzzzzz#',
  '#zzzzz#hhhhhhhhhhhhhhhhhhhh#zzzzz#',
  '#######hhhhhhhhhhhhhhhhhhhh#######',
  '##%%%%%%hhhhhhhhhhhhhhhhhh%%%%%%##',
  '##%%%%%%hhhhhhhhhhhhhhhhhh%%%%%%##',
  '##%%%%%%hhhhhhhhhhhhhhhhhh%%%%%%##',
  '##ffffff########OO########ffffff##',
];
const C = 17;
const at = (x: number, z: number): string => MAP[z]?.[x] ?? '#';
const HALLE = 4,
  ZELLE = 2.25,
  WAND = 5;

const wand =
  (k: number) =>
  (x: number, z: number, dx: number, dz: number): number => {
    const r = h2(x * 7 + 3 + k * 13, z * 3 + 5);
    // hinter dem Gitter am Südende sitzt das Tor zur Hölle: dort starren die Verdammten schon aus dem Stein
    if (z > 23 && k > 0) return k === 2 ? T.HELL_RELIEF : r < 0.35 ? T.HELL_FACES : T.KE_WAND;
    if (at(x - dx, z - dz) === 'z') return k === 0 ? (r < 0.4 ? T.KE_KETTEN : T.KE_WAND2) : T.KE_WAND;
    return k === 0 ? (r < 0.22 ? T.KE_ZELLE : r < 0.38 ? T.KE_KETTEN : r < 0.55 ? T.KE_WAND2 : T.KE_WAND) : r < 0.12 ? T.HELL_RELIEF : r < 0.26 ? T.KE_WAND2 : T.KE_WAND;
  };
const waende: Seg[] = [0, 1, 2, 3, 4].map((k) => ({ y0: k, y1: k + 1, tex: wand(k) }));
/** ein Rückgrat läuft unter der Decke von Pfeiler zu Pfeiler */
const decke = (x: number): number => (x === 11 || x === 22 ? T.KE_GRAT : T.KE_DECKE);
const boden = wahl(3, [T.KE_BODEN, 0.92], [T.GRATE, 1]);

const cells: Record<string, CellType> = {
  '#': { solid: true, height: WAND, ceil: 0, segs: waende },
  V: durchgang(WAND, T.KE_WAND, T.KE_BODEN, true),
  O: durchgang(WAND, T.HELL_FACES, T.KE_BODEN, true),
  Q: {
    solid: true,
    height: WAND,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.KE_PFEILER },
      { y0: 1, y1: 2, tex: T.KE_PFEILER },
      { y0: 2, y1: 3, tex: T.KE_PFEILER },
      { y0: 3, y1: HALLE, tex: T.KE_PFEILER_TOP },
      { y0: HALLE, y1: WAND, tex: T.KE_WAND },
    ],
  },
  f: {
    solid: true,
    height: WAND,
    ceil: 0,
    footTex: T.LAVAFALL,
    segs: [
      { y0: 0, y1: 2, tex: T.LAVAFALL },
      { y0: 2, y1: 3, tex: T.FALLMOUTH },
      { y0: 3, y1: WAND, tex: T.HELL_FACES },
    ],
  },
  Y: { solid: true, height: 1, ceil: 0, form: feuerschale(T.HELL_SPIRE, T.HELL_EISEN, T.HELL_KOHLE) },
  B: { ...ALTAR, roofTex: T.KE_DECKE },
  h: { solid: false, height: 0, ceil: HALLE, floorTex: boden, ceilTex: decke },
  ':': { solid: false, height: 0, ceil: HALLE, floorTex: T.HELL_RUNE, ceilTex: T.KE_DECKE },
  z: { solid: false, height: 0, ceil: ZELLE, floorTex: T.KE_BODEN, ceilTex: T.KE_DECKE, lintel: [{ y0: ZELLE, y1: 3, tex: T.KE_KETTEN }, { y0: 3, y1: HALLE, tex: T.KE_WAND }] },
  '%': { solid: false, height: 0, ceil: HALLE, floorTex: T.LAVA, ceilTex: T.KE_DECKE, lava: true },
};

export const MARTER: Bau = {
  map: MAP,
  cells,
  richte: (w) => {
    const kalt: RGB = [0.62, 0.62, 0.68];
    w.lampe('crystal', C, 13, 0.72, 0.78, 9, VIOLET);

    // ---- Kohlen, Glutfälle, kaltes Feuer
    for (const x of [10.5, 23.5]) for (const z of [7.5, 18.5]) w.lampe('hfire', x, z, 0.98, 0.67, 7.5, FEUER, 1.25);
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      const innen = s < 0 ? EAST : WEST;
      w.schein(m(5), 22.6, 1.5, 9.5, FEUER, 1.5);
      w.fackel(m(12.5), 24, 0, -1, 'o', 1.1);
      w.fackel(m(12.5), 1, 0, 1, 'o', 1.1);
      w.fackel(m(2), 3, -s, 0, 'g', 1);
      w.fackel(m(11), 8.5, s, 0, 'g', 1.1);
      w.fackel(m(12), 17.5, -s, 0, 'g', 1.1);
      // Seelenlichter in den Zellen
      for (const z of [8, 17]) w.lampe('hseele', m(3.5), z, ZELLE - 18 / 32, 0.1, 6, SEELE, 0.9);
      w.lampe('hseele', m(3.6), 13, ZELLE - 18 / 32, 0.1, 5, SEELE, 0.7);
      w.schein(m(7.5), 3, 2.6, 7, KNOCHEN, 0.7);
      w.schein(m(12.5), 6, 2.8, 8, KERZE, 0.8);

      // Zellen: an den Wänden hängt, wer nicht redete
      w.wand('hgerippe', m(1.03), 0.4, 8, 26, innen);
      w.wand('hgerippe', m(1.03), 0.4, 17.4, 26, innen);
      w.hoch('hkette', m(4.6), ZELLE, 7, 8, { hang: true, tint: kalt });
      w.hoch('hkette', m(2.6), ZELLE, 18.6, 8, { hang: true, tint: kalt });
      for (const [x, z] of [[9, 4.6], [14, 10.6], [9.4, 15.4], [13.4, 20.6]]) w.hoch('hkaefig', m(x), HALLE, z, 24, { hang: true, tint: kalt });
      w.hoch('hhalb', m(14.4), HALLE, 5.4, 28, { hang: true, frames: 3, rate: 5, phase: s, tint: kalt });
      w.wand('hrechen', m(7.03), 1.05, 11, 54, innen);
      w.put('hjungfer' + (s < 0 ? 0 : 1), m(2.8), 13, s < 0 ? 26 : 38);
      w.dunst('fume', m(5), 21.6);
    }
    w.put('hbank', 9.2, 10, 79);
    w.put('hbank', 24.6, 16, 79);
    w.put('hstuhl', 24.8, 10.4, 30);
    w.put('hblock', 9.4, 16.4, 54);
    w.put('hbottich', 28.6, 2, 33);
    w.put('hbottich', 5, 2.2, 33);
    w.put('hform', 30.2, 4, 50);
    w.put('hwaffen1', 3, 4.4, 34);
    w.put('hrad', 9.4, 21.4, 48);
    w.put('hkreuz', 24.8, 21.2, 42);
    w.put('hleiche0', 4.4, 9.2, 42);
    w.put('hleiche1', 29.6, 7.4, 34);
    w.put('hleiche2', 29.4, 18, 44);
    w.put('hrest0', 4.4, 16, 40);
    w.put('hrest1', 20.6, 4.6, 40);
    w.put('hrest0', 13.6, 17.8, 40);
    w.put('hpfahl0', 14.6, 23.4, 15);
    w.put('hpfahl1', 19.4, 23.4, 15);
    w.wand('hschaedel', C, 3.02, 23.96, 88, NORTH, { far: true, glow: 0.1 });

    // ---- festes Licht: Glut von unten an die Südwand, ein kalter Schacht über dem Altar
    w.strahl(C, 3.9, 13, 10, SEELE, 1.6, [0, -1, 0], 0.75);
    w.strahl(C, 1.2, 8, 9, KERZE, 0.8);
    w.strahl(C, 1.2, 18.6, 9, KERZE, 0.8);
    for (const s of [-1, 1]) {
      w.strahl(C + s * 11.5, 0.6, 21.6, 10, FEUER, 1.4, [-s * 0.5, 0.7, 0.7], 1);
      w.strahl(C + s * 2.4, 0.5, 21.4, 8, AMBER, 1, [0, 0.8, 1], 0.9);
    }
  },
};
