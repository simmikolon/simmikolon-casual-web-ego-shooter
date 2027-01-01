// Station 3: das Totenwasser. Unter der Kirche öffnet sich ein Hof, in dem die Mönche ihre Toten auswuschen, ehe sie die Mauern aus ihnen
// bauten. In der Mitte ein trockener Damm mit dem Altar, links und rechts steht das Wasser, ringsum laufen Arkaden aus Gebein.
import { PETALS, ROSE, rosePetal } from '../../../art/rose';
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, type Seg, h2 } from '../../arena';
import { VIOLET } from '../common';
import { KERZE, SUD } from '../level/farben';
import { ALTAR, block, durchgang, pfuetzen, treppe } from '../level/stein';
import { type Bau, EAST, NORTH, SOUTH, WEST } from '../level/werk';

/**
 *   # Mauer   F f Schauseite (hoch, niedrig)   K neben dem Gitter   Q V Fallgitter   n Portal   t Terrasse   b Brüstung   ^ Stufen
 *   . Hof   : Runenring   B Altar   w Totenwasser   A Grabstein   R Erdhügel   U Beinturm   S Gebeinkiste   P Pfeiler   m Arkade
 */
const MAP = [
  '####ffffFFFFFFFKQQKFFFFFFFffff####',
  '####ffffFFFFFFFnnnnFFFFFFFffff####',
  '#tttttttttttttttttttttttttttttttt#',
  '#tttttttttttttttttttttttttttttttt#',
  '#bbbbbbbbbbb^^^^^^^^^^bbbbbbbbbbb#',
  '#mmmP........................Pmmm#',
  '#mmmm........................mmmm#',
  '#mmmmwwwwwww..........wwwwwwwmmmm#',
  '#mmmmwwwwwwww........wwwwwwwwmmmm#',
  '#mmmPwwwwwwww........wwwwwwwwPmmm#',
  '#mmmmwwwAwwww........wwwwRwwwmmmm#',
  '#mmmmwwwwwww..::::::..wwwwwwwmmmm#',
  '#mmmmwwwwww...:....:...wwwwwwmmmm#',
  '#mmmP.........:.BB.:.........Pmmm#',
  '#mmmm.........:.BB.:.........mmmm#',
  '#mmmmwwwwww...:....:...wwwwwwmmmm#',
  '#mmmmwwwwwww..::::::..wwwwwwwmmmm#',
  '#mmmPwwwwwwww........wwwwwwwwPmmm#',
  '#mmmmwwwwRwww........wwwAwwwwmmmm#',
  '#mmmmwwwwwwww........wwwwwwwwmmmm#',
  '#mmmmwwwwwww..........wwwwwwwmmmm#',
  '#mmmP..U..................U..Pmmm#',
  '#mmmm........................mmmm#',
  '#mmmm..S..................S..mmmm#',
  '#mmmm........................mmmm#',
  '#mmmPmmmmPmmmmmmmmmmmmmmPmmmmPmmm#',
  '#mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm#',
  '#mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm#',
  '################VV################',
];
const C = 17;
const at = (x: number, z: number): string => MAP[z]?.[x] ?? '#';

const { nass, bits } = pfuetzen([
  [16.4, 22.6, 3.4, 1.2],
  [17.8, 9, 2.4, 1.2],
  [12.6, 6.2, 1.6, 0.8],
]);
export const gebeinNass = (x: number, z: number): boolean => {
  const c = at(Math.floor(x), Math.floor(z));
  return c === 'w' || (c === '.' && nass(x, z));
};
const platten = (x: number, z: number): number => T.BH_FLAG0 + Math.floor(h2(x + 5, z + 11) * 4);
const hof = (x: number, z: number): number => {
  const b = bits(x, z);
  return b ? T.BH_WET0 + b : platten(x, z);
};
const graeber = (x: number, z: number): number => (h2(x * 3 + 7, z * 5 + 1) < 0.14 ? T.BH_GRAVE0 + Math.floor(h2(x, z + 3) * 3) : platten(x, z));
const wasser = (x: number, z: number): number => {
  const r = h2(x + 1, z + 7);
  return r < 0.16 ? T.BH_WATER2 : r < 0.3 ? T.BH_WATER3 : T.BH_WATER;
};

const MAUER = 4;
export const schaedel = (r: number): number => T.BH_SKULLS0 + (r < 0.2 ? 1 : r < 0.6 ? 0 : 2);
/** Von den Arkaden aus sieht man die Mönche in ihren Nischen, sonst Schädel und Gräber */
const mauer =
  (k: number) =>
  (x: number, z: number, dx: number, dz: number): number => {
    const r = h2(x * 7 + 3 + k * 13, z * 3 + 5);
    const n = dx !== 0 ? z : x;
    if (at(x - dx, z - dz) === 'm') {
      if (k > 1) return T.BH_STONE;
      if (n % 3 !== 2) return T.BH_MOENCH0 + ((n * 5 + (dx !== 0 ? x : z)) % 3) * 2 + (k === 0 ? 1 : 0);
      return k === 0 ? schaedel(r) : T.BH_LOCULI2;
    }
    return k === 0 ? schaedel(r) : k === 1 ? (r < 0.5 ? T.BH_LOCULI : T.BH_LOCULI2) : k === 2 ? T.BH_SHINS0 + (r < 0.4 ? 2 : 0) : T.BH_FRIES;
  };
const FRONT = 8,
  GEWOELBE = 2.5;
const schau = (h: number): Seg[] =>
  Array.from({ length: h }, (_, y) => ({
    y0: y,
    y1: y + 1,
    tex: (x: number): number => (y === h - 1 ? T.BH_FRIESF : [8, 14, 19, 25].includes(x) ? T.BH_LISENE : y & 1 ? T.BH_FACE : T.BH_BLIND),
  }));
const front = (h: number): CellType => ({ solid: true, height: h, ceil: 0, segs: schau(h) });
const STURZ: Seg[] = [
  { y0: GEWOELBE, y1: 3, tex: T.BH_STONE },
  { y0: 3, y1: MAUER, tex: T.BH_FRIES },
];

const cells: Record<string, CellType> = {
  '#': { solid: true, height: MAUER, ceil: 0, segs: [0, 1, 2, 3].map((k) => ({ y0: k, y1: k + 1, tex: mauer(k) })) },
  F: front(FRONT),
  f: front(6),
  K: front(FRONT),
  Q: durchgang(FRONT, T.BH_STONE, T.BH_CAP, true),
  V: durchgang(MAUER, T.BH_STONE, T.BH_CAP, true),
  n: {
    solid: false,
    height: 0,
    ceil: 2.5,
    floorTex: T.BH_CAP,
    ceilTex: T.BH_STONE,
    over: FRONT,
    lintel: [{ y0: 2.5, y1: 3, tex: (x) => T.BH_PORTAL0 + x - 15 }, ...schau(FRONT).slice(3)],
  },
  P: {
    solid: true,
    height: MAUER,
    ceil: 0,
    segs: [{ y0: 0, y1: 1, tex: T.BH_PIER0 }, { y0: 1, y1: 2, tex: T.BH_PIER0 + 1 }, { y0: 2, y1: GEWOELBE, tex: T.BH_PIER0 + 2 }, ...STURZ],
  },
  U: {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.BH_SKULLS0 + 1 },
      { y0: 1, y1: 2, tex: T.BH_SHINS0 + 1 },
      { y0: 2, y1: 3, tex: T.BH_SKULLS0 },
    ],
  },
  b: block(0.5, T.BH_BALU, T.BH_CAP),
  S: block(0.5, T.BH_BOX, T.BH_CAP),
  A: block(0.5, T.BH_BOX, T.BH_GRAVE0),
  R: block(0.5, T.BH_EARTH0 + 1, T.BH_EARTH0),
  B: ALTAR,
  '.': { solid: false, height: 0, ceil: 0, floorTex: hof },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.BH_RUNE },
  t: { solid: false, height: 0, ceil: 0, floorTex: T.BH_CAP, riserTex: T.BH_RETAIN },
  w: { solid: false, height: 0, ceil: 0, floorTex: wasser },
  '^': treppe(0, -1, T.BH_STEP, T.BH_RISER),
  m: { solid: false, height: 0, ceil: GEWOELBE, floorTex: graeber, ceilTex: T.BH_VAULT, over: MAUER, lintel: STURZ },
};

/** Breite der Rose (Bildpunkte einer Kachel zu 32) */
const ROSE_W = 144;
/** Höhe der Terrasse */
const UP = 0.5;

export const GEBEIN: Bau = {
  map: MAP,
  hoehe: (c, _x, z) => (z <= 4 && c !== '^' ? 2 : 0),
  cells,
  richte: (w) => {
    const fern = { far: true };
    const brennt = (phase: number, rate = 7) => ({ frames: 3, rate, phase, tint: [0.68, 0.63, 0.57] as RGB });
    const licht = (art: 'a' | 'b' | 'c', x: number, z: number, k = 0): void => {
      w.put('bh_licht' + art, x, z, art === 'a' ? 22 : 58, brennt(x * 3.1 + z));
      if (k) w.schein(x, z, 1, 5.8, KERZE, k);
    };
    w.lampe('crystal', C, 14, 0.72, 0.78, 9, VIOLET);

    // ---- Schauseite: die Rose, der Giebel; davor Pyramiden aus Schädeln
    w.wand('bh_rose', C, UP + 3.1, 2.05, ROSE_W, SOUTH, fern);
    for (let k = 0; k < PETALS; k++) {
      const { pix, x, y } = rosePetal(k);
      const s = ROSE_W / ROSE;
      w.wand('bh_blatt' + k, C + ((x + pix.w / 2) * s - ROSE_W / 2) / 32, UP + 3.1 + (ROSE_W - (y + pix.h) * s) / 32, 2.04, pix.w * s, SOUTH, { ...fern, tint: [0.3, 0.95, 0.6], glow: 0.5 });
    }
    w.wand('bh_giebel', C, UP + FRONT, 1.9, 384, SOUTH, fern);
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      const innen = s < 0 ? EAST : WEST;
      w.hoch('bh_fiale', m(5.6), UP + 6, 1.4, 36, fern);
      w.fackel(m(13), 2, 0, 1, 'g', 1.05);
      w.fackel(m(9.5), 2, 0, 1, 'o', 1);
      w.put('bh_pyramide', m(6), 3, 76, brennt(s));
      w.schein(m(6), 3.4, 1.2, 6, KERZE, 0.95);
      w.put('hgalgen', m(2.6), 3.2, 74, fern);
      // Arkaden: Girlanden, Kerzen in den Winkeln
      for (const z of [7.5, 11.5, 15.5, 19.5]) w.wand('bh_girlande3', m(4.98), GEWOELBE - 0.02, z, 96, innen, { hang: true });
      licht(s < 0 ? 'b' : 'c', m(1.7), 5.8, 0.95);
      licht('c', m(1.7), 13.6, 0.95);
      licht('b', m(1.7), 21.6, 0.95);
      w.fackel(m(5), 9.5, s < 0 ? 1 : -1, 0, 'g', 1);
      w.fackel(m(5), 17.5, s < 0 ? 1 : -1, 0, 'g', 1);
      // auf den Türmen und Kisten brennt es
      w.hoch('bh_lichtb', m(7.5), 3, 21.5, 58, { ...brennt(s), ...fern });
      w.schein(m(7.5), 22.3, 2.6, 6, KERZE, 0.8);
      licht('c', m(7.5), 23.5);
      w.wand('bh_girlande4', m(11.5), GEWOELBE - 0.02, 25.02, 128, NORTH, { hang: true });
      licht('c', m(12.6), 27.5, 1);
      w.put('bh_haufen0', m(11.4), 24.2, 50);
    }

    // ---- im Wasser treibt, was sie losließen
    for (const [x, z] of [[6.4, 8], [10.4, 9.4], [8.2, 12], [6.2, 16.6], [10.6, 19], [7.4, 19.6], [23.4, 8.6], [27, 9.6], [25.6, 12.2], [23.6, 17.4], [27.4, 16.2], [26, 19.6]]) {
      w.put('bh_treiblicht', x, z, 20, brennt(x * 2.3), -0.05);
    }
    w.schein(8, 9.6, 0.8, 6, SUD, 0.85);
    w.schein(26, 17.6, 0.8, 6, SUD, 0.85);
    w.schein(8.4, 17.6, 0.8, 5.5, SUD, 0.6);
    w.schein(26, 9.4, 0.8, 5.5, SUD, 0.6);
    w.put('bh_grab1', 8.5, 10.5, 34);
    w.put('bh_grab2', 24.5, 18.5, 34);
    w.put('hhand0', 9.5, 18.4, 17);
    w.put('hhand1', 7.2, 15.6, 17, {}, -0.1);
    w.put('hhand0', 25.4, 10.4, 17);
    w.put('hhand1', 22.8, 8.2, 17, {}, -0.1);
    w.put('bh_wirbel', 10, 8.2, 50, {}, -0.2);
    w.put('hleiche2', 26.8, 11.6, 46, {}, -0.12);
    w.put('hleiche0', 6.4, 11.4, 42, {}, -0.12);
    for (const [x, z] of [[7.6, 13], [26.4, 14], [8, 18.6], [25, 8]]) w.dunst('mist', x, z);

    // ---- der Damm und der Süden
    w.put('hrest0', 13.4, 7, 40);
    w.put('bh_haufen1', 20.6, 19.4, 50);
    w.put('hleiche1', 13.2, 18.4, 34);
    w.put('bh_grab0', 5.8, 24, 34);
    w.put('hkreuz', 27.6, 24, 46);
    w.put('hrad', 28.3, 6, 54, fern);
    w.put('hpfahl0', 5.7, 6, 15);
    w.put('hpfahl1', 6.5, 5.6, 15);
    for (const [k, x, z] of [[0, 1.8, 9.6], [1, 1.6, 17.6], [0, 32.2, 9.4], [1, 32.3, 18]]) w.put('bh_haufen' + k, x, z, 50);
    w.hoch('hkette', 3, GEWOELBE, 24, 8, { hang: true });
    w.hoch('bh_haken1', 31, GEWOELBE, 23, 32, { hang: true });
    w.hoch('bh_haken0', 6.6, GEWOELBE, 26.6, 32, { hang: true });

    // ---- festes Licht: Mondlicht über die Schauseite, die Rose wirft Grün auf Damm und Wasser
    w.strahl(C, UP + 5, 2.4, 16, [0.32, 1, 0.66], 1.2, [0, -0.7, 1], 0.68);
    for (const s of [-1, 1]) {
      w.strahl(C + s * 6, 6.6, 14, 17, [0.62, 0.86, 0.78], 1, [-s * 0.2, -0.2, -1], 0.8);
      w.strahl(C + s * 5.5, UP + 0.3, 3.8, 10, KERZE, 1.2, [0, 1, -0.7], 0.9);
      w.strahl(C + s * 9, 6.5, 13, 12, [0.4, 0.8, 0.7], 0.8, [0, -1, 0.1], 0.9);
    }
  },
};
