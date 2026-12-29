// Arena 10: der Weltenriss – ein Kloster im Schnee, unter dem die Hölle aufgebrochen ist.
import type { ArenaDef, FixedLight, LightDef, PropDef } from '../arena-def';
import { type CellType, type Seg, h2 } from '../arena';
import { SEAL_N, T } from '../../art/tiles/ids';
import { UNLOCK_WAVE } from '../data/waves';
import type { RGB } from '../../gfx/renderer';
import { AMBER, CYAN, GHOST, VIOLET, torch } from './common';

/**
 * Zwei Welten übereinander. Oben (Höhe 3) liegt ein Bergkloster in einem Winterabend, der nicht zu Ende geht: im Norden die
 * Ruine der Kirche, links und rechts Höfe, im Westen der Friedhof, im Osten ein toter Wald mit gefrorenem Teich. Dann ist
 * der Boden aufgerissen – und die Kirche mit ihm: durch ihre beiden Hälften steht die Sonne, und zwischen ihnen stürzt die
 * Glut hinab in den See. Unten (Höhe 0) ist die Hölle. Ihre beiden Hallen liegen unter dem Schnee der Höfe: im Westen das,
 * was unter dem Friedhof ist, im Osten die Schmelze, wo das Eis der Oberwelt hinabreicht. Genau dazwischen (Höhe 1,5) liegt
 * die Insel mit dem Siegel und dem Altar.
 *
 * Wege: von der Insel führt im Süden die große Treppe hinauf in den Schnee, im Norden steigen zwei Stege beiderseits des
 * Glutfalls zur Kirche, nach Westen und Osten geht es hinab ans Ufer. Aus jeder Halle führt vorn und hinten ein Graben
 * wieder nach oben. Wer in den See fällt, kommt an jedem Ufer heraus.
 *
 * Kartenzeichen:
 *   # w Klostermauer, hoch und niedrig   T t Türme, der zweite geborsten   J K G k Giebel, zum Riss hin abgebrochen
 *   H h l s Kirchenwand, immer weiter verfallen   e d Türen in der Schauseite   E Türen zu den Höfen
 *   . Schnee   m Kirchenboden   C c Säule, Stumpf   p Bank   A Hochaltar   v Glutspalte   = Bohlen darüber
 *   f Brüstung   q Grab   S Sockel   n Wurzelstock   i Eis des Teichs
 *   ^ V > < Treppen (steigen nach Norden, Süden, Osten, Westen)   x Steg   a Insel   B Altar   I Stele
 *   ~ Glutsee   O Ufer   P Pfeiler   , Halle unter dem Friedhof   u Glutloch darin   z Sarkophag   ; Schmelze   Y Eissäule
 */
const MAP = [
  '#wwwwwwwwwwwwwHHHHhhllssssssllhhhHHHwwwwwwwwwwwww#',
  '#.............HmAAAmmmmvvvvmmmmAAAmH.............#',
  '#.........S...HmmmmmmmmvvvvmmmmmmmmH...S.........#',
  '#..n..........HmmCmmcmmvvvvmmmmmCmmH.........n...#',
  '#.............EmmmmmmmmvvvvmmmmmmmmE.............#',
  '#.............Emmmmmmmm====mmmmmmmmE.............#',
  '#.....S.......Hmmmpppmm====mmpppmmmh.............#',
  '#.............HmmmmmmmmvvvvmmmmmmmmH.....n.......#',
  'w.............HmmCppmmmvvvvmmcmmCmmH.............w',
  'w.............HmmmmmmmmvvvvmmmmmmmmH.............w',
  'w.....f^^^f...TTTTeeJK.vvvv.kGeetttt...f^^^f.....w',
  '#.....f^^^f...TTTTeeJK.vvvv.kGeetttt...f^^^f.....#',
  '#.....f^^^f............vvvv............f^^^f.....#',
  '#...n.f^^^f............====............f^^^f...n.#',
  '#.....f^^^f............====............f^^^f.....#',
  '#.....f^^^fff..........vvvv..........fff^^^f.....#',
  '#.....f,,,,,POO~~~~^^^~~~~~~^^^~~~~OOP;;;;;f.....#',
  '#.q...f,,,,,,OO~~~~^^^~~~~~~^^^~~~~OO;;;;;;f.n...#',
  'w.q...fz,,,,,OO~~~~^^^~~~~~~^^^~~~~OO;;;;;;f.....w',
  'w.....f,,P,,POO~~~~xxx~~~~~~xxx~~~~OOP;;Y;zf.....w',
  'w...S.f,,,uu,OO~~~~xxx~~~~~~xxx~~~~OO;;;;;;f.....w',
  'w.....f,,,uu,OO~~~~xxx~~~~~~xxx~~~~OO;;;;;;f....nw',
  '#S....f,,,,,POO~~~aaaaaaaaaaaaaa~~~OOP;;;;;f.....#',
  '#.....f,,,,,,OO~~~aaIaaaaaaaaIaa~~~OO;;;;;;f.iiii#',
  '#...q.f,,P,,POO~~~aaaaaaaaaaaaaa~~~OOP;;Y;;f.iiii#',
  '#...q.f,,,,,,OO>>>aaaaaaaaaaaaaa<<<OO;;;;;;f.iiii#',
  '#.....f,,,,,,OO>>>aaaaaaBBaaaaaa<<<OO;;;;zzf.iiii#',
  '#.....fzz,,,,OO>>>aaaaaaBBaaaaaa<<<OO;;;;;;f.iiii#',
  '#.....f,,,,,,OO>>>aaaaaaaaaaaaaa<<<OO;;;;;;f.....#',
  '#.n...f,,P,,POO~~~aaaaaaaaaaaaaa~~~OOP;;Y;;f.n...#',
  'w.....f,,,,,,OO~~~aaIaaaaaaaaIaa~~~OO;;;;;;f.....w',
  'w.....f,,,,,POO~~~aaaaaaaaaaaaaa~~~OOP;;;;;f.....w',
  'w.....fuu,,,,OO~~~~~~~~xxxx~~~~~~~~OO;;z;;;f.....w',
  'w.....fuu,z,,OO~~~~~~~~xxxx~~~~~~~~OO;;;;;;f.....w',
  '#.....f,,P,,POO~~~~~~~~VVVV~~~~~~~~OOP;;Y;;f....n#',
  '#.q...f,,,,,,OO~~~~~~~~VVVV~~~~~~~~OO;;;;;;f.....#',
  '#.q...f,,,,,POO~~~~~~~~VVVV~~~~~~~~OOP;;;;;f.n...#',
  '#.....fVVVfff........................fffVVVf.....#',
  '#S....fVVVf.....S....S......S....S.....fVVVf.....#',
  '#.....fVVVf............................fVVVf.....#',
  '#...n.fVVVf............................fVVVf...n.#',
  '#.....fVVVf............................fVVVf.....#',
  '#.....fVVVf...n.................q......fVVVf.....#',
  '#................q..............q...n............#',
  '#................q...............................#',
  '#...........S........................S...........#',
  '#................................................#',
  '##################################################',
];
const HEIGHTS = [
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<:::<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<:::<<<<<<<',
  '<<<<<<<888<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<888<<<<<<<',
  '<<<<<<<666<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<666<<<<<<<',
  '<<<<<<<444<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<444<<<<<<<',
  '<<<<<<<222<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<222<<<<<<<',
  '<<<<<<<000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<000<<<<<<<',
  '<<<<<<<000000000000:::000000:::000000000000<<<<<<<',
  '<<<<<<<000000000000888000000888000000000000<<<<<<<',
  '<<<<<<<000000000000666000000666000000000000<<<<<<<',
  '<<<<<<<000000000000666000000666000000000000<<<<<<<',
  '<<<<<<<000000000000666000000666000000000000<<<<<<<',
  '<<<<<<<000000000000666000000666000000000000<<<<<<<',
  '<<<<<<<000000000006666666666666600000000000<<<<<<<',
  '<<<<<<<000000000006666666666666600000000000<<<<<<<',
  '<<<<<<<000000000006666666666666600000000000<<<<<<<',
  '<<<<<<<000000000246666666666666642000000000<<<<<<<',
  '<<<<<<<000000000246666666666666642000000000<<<<<<<',
  '<<<<<<<000000000246666666666666642000000000<<<<<<<',
  '<<<<<<<000000000246666666666666642000000000<<<<<<<',
  '<<<<<<<000000000006666666666666600000000000<<<<<<<',
  '<<<<<<<000000000006666666666666600000000000<<<<<<<',
  '<<<<<<<000000000006666666666666600000000000<<<<<<<',
  '<<<<<<<000000000000000066660000000000000000<<<<<<<',
  '<<<<<<<000000000000000066660000000000000000<<<<<<<',
  '<<<<<<<000000000000000066660000000000000000<<<<<<<',
  '<<<<<<<000000000000000088880000000000000000<<<<<<<',
  '<<<<<<<0000000000000000::::0000000000000000<<<<<<<',
  '<<<<<<<000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<000<<<<<<<',
  '<<<<<<<222<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<222<<<<<<<',
  '<<<<<<<444<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<444<<<<<<<',
  '<<<<<<<666<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<666<<<<<<<',
  '<<<<<<<888<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<888<<<<<<<',
  '<<<<<<<:::<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<:::<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
];
/** Mittelachse */
const C = 25;
/** Die beiden Welten und die Insel dazwischen */
const UP = 3,
  MID = 1.5;

const at = (x: number, z: number): string => MAP[z]?.[x] ?? '#';
const high = (x: number, z: number): number => ((HEIGHTS[z]?.charCodeAt(x) ?? 60) - 48) * 0.25;

// ---------------------------------------------------------------- Böden

/** Wo oben Eis im Schnee liegt: Mitte und Halbmesser. Vor den Füßen, wo man beginnt – darin stehen Kirche und Sonne kopf –, auf der Terrasse, und der Teich im Wald */
const PONDS: [number, number, number, number][] = [
  [24.6, 40.4, 5, 1.9],
  [29.4, 42.2, 2, 1.3],
  [19.2, 39.4, 1.9, 1.2],
  [18.4, 13.8, 2.6, 1.3],
  [31.8, 13.6, 2.8, 1.4],
  [46.9, 25.4, 2.4, 3],
  [7.4, 4.8, 2.2, 1.6],
  [41, 4.4, 2, 1.5],
];
/** Schmelzwasser in der Osthalle und an ihrem Ufer */
const MELTS: [number, number, number, number][] = [
  [40, 22, 2.3, 1.8],
  [39.4, 30.4, 1.9, 2.6],
  [41.4, 34.6, 1.9, 1.3],
  [36, 27, 1.2, 2.4],
  [41.6, 17.2, 1.6, 1],
];
const inside = (list: [number, number, number, number][], x: number, z: number): boolean => list.some(([px, pz, rx, rz]) => ((x - px) / rx) ** 2 + ((z - pz) / rz) ** 2 < 1);
const corners = (list: [number, number, number, number][], x: number, z: number): number =>
  (inside(list, x, z) ? 1 : 0) | (inside(list, x + 1, z) ? 2 : 0) | (inside(list, x, z + 1) ? 4 : 0) | (inside(list, x + 1, z + 1) ? 8 : 0);

/** Wo Blut im Schnee liegt: 0 = Spritzer, 1 = Lache, 2 = eine Schleifspur (läuft nach Süden) */
const BLOOD: Record<string, number> = {};
for (const [x, z, k] of [
  [22, 38, 0], [21, 39, 1], [27, 45, 0], [28, 44, 1],
  // jemand ist vom Friedhof zur Grube geschleift worden
  [3, 26, 1], [3, 27, 2], [3, 28, 2], [3, 29, 2], [3, 30, 2], [3, 31, 2], [3, 32, 0],
  // unter dem Galgen, am Richtrad, vor den Pfählen
  [5, 7, 1], [4, 7, 0], [8, 7, 0], [43, 6, 1], [44, 5, 0], [42, 7, 0],
  [15, 14, 1], [16, 13, 0], [34, 14, 0], [35, 13, 1], [12, 12, 0],
  [46, 32, 1], [46, 33, 2], [46, 34, 0], [47, 18, 0], [38, 41, 0], [12, 44, 1], [13, 43, 0], [36, 40, 1],
]) BLOOD[x + ',' + z] = k;

/** Ausgetretene Wege durch den Schnee */
const path = (x: number, z: number): boolean => {
  if (x >= 23 && x <= 26 && z >= 37 && z <= 46) return true;
  if ((z === 44 || z === 45) && x > 6 && x < 43) return true;
  if ((x === 4 || x === 45) && z > 10 && z < 44) return h2(x, z) < 0.6;
  return z === 13 && x > 10 && x < 39 && h2(x + 3, z) < 0.7;
};
/** Liegt gleich daneben der Abgrund? Dort taut es */
const brink = (x: number, z: number): boolean => {
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if ('~Ov'.includes(at(x + dx, z + dz)) || (high(x + dx, z + dz) < 2 && !',;PY'.includes(at(x + dx, z + dz)))) return true;
  return false;
};
const drift = (x: number, z: number): number => T.RS_SNOW0 + Math.floor(h2(x + 5, z + 11) * 5);
const snow = (x: number, z: number): number => {
  const ice = corners(PONDS, x, z);
  if (ice) return T.RS_POND0 + ice;
  const blood = BLOOD[x + ',' + z];
  if (blood !== undefined) return T.RS_BLOOD0 + blood;
  if (brink(x, z)) return T.RS_GRIME0 + Math.floor(h2(x + 1, z + 2) * 3);
  return path(x, z) ? T.RS_PATH0 + Math.floor(h2(x + 9, z + 4) * 3) : drift(x, z);
};
const marble = (x: number, z: number): number => (x === 22 || x === 27 ? T.RS_GRIME0 + ((x + z) % 3) : (h2(x, z) < 0.45 ? T.RS_MARBLE0 : T.KH_MARBLE) + ((x + z) & 1));
/** Die Insel: in der Mitte das Siegel, ringsum Platten – im Westen bereift, im Osten durchglüht */
const isle = (x: number, z: number): number => {
  const i = x - C + SEAL_N / 2,
    j = z - 27 + SEAL_N / 2;
  if (i >= 0 && j >= 0 && i < SEAL_N && j < SEAL_N) return T.RS_SEAL + j * SEAL_N + i;
  return (x < C ? T.RS_ISLE0 : T.RS_ISLE2) + (h2(x, z) < 0.5 ? 0 : 1);
};
const bones = (x: number, z: number): number => T.RS_FLOOR0 + Math.floor(h2(x + 7, z + 3) ** 1.6 * 3);
const slush = (x: number, z: number): number => T.RS_MELT0 + corners(MELTS, x, z);
/** Ringe zieht, wer unten im Schmelzwasser steht */
const wet = (x: number, z: number): boolean => x > 34.5 && z > 16 && z < 37 && inside(MELTS, x, z);

// ---------------------------------------------------------------- Mauern

const pick = (n: number, k: number) => (x: number, z: number): number => n + Math.floor(h2(x * 3 + k, z * 5 + k) * 4);
/** Die Klippe: unten Fels, durch den es glüht, darüber die Gräber, oben Erde und Schnee – im Osten steckt Eis darin */
const icy = (x: number, z: number): boolean => x > 34 && z > 14 && z < 38;
const CLIFF: Seg[] = [
  { y0: -1, y1: 1, tex: pick(T.RS_HELL0, 1) },
  { y0: 1, y1: 2, tex: (x, z) => (icy(x, z) ? (h2(x * 3, z * 7) < 0.4 ? T.ICE_BROOD : h2(x, z * 3) < 0.4 ? T.ICE_BROOD2 : T.ICE_STRATA) : pick(T.RS_DEAD0, 2)(x, z)) },
  { y0: 2, y1: UP, tex: (x, z) => (icy(x, z) ? T.RS_GLAC0 + ((x + z) & 1) : pick(T.RS_EARTH0, 3)(x, z)) },
];
/** Kante der Dächer über den Hallen: die Schneewechte des oberen Bodens */
const EAVES: Seg[] = [{ y0: 2.5, y1: UP, tex: CLIFF[2].tex }];

const low = (x: number, z: number): number => {
  const r = h2(x * 3 + 1, z * 5 + 2);
  return T.RS_WALL0 + (r < 0.5 ? 0 : r < 0.7 ? 1 : r < 0.88 ? 2 : 3);
};
/** Kirchenmauer von der Höhe h: außen Quader, oben der Bogenfries – innen das Schiff. `torn` = hier ist sie abgebrochen */
const church = (h: number, from = 0, torn = false): Seg[] => {
  const segs: Seg[] = [];
  for (let y = Math.floor(from); y < h; y++) {
    segs.push({
      y0: Math.max(y, from),
      y1: Math.min(h, y + 1),
      tex: (x, z, dx, dz) => {
        const nave = z === 0 || (x === 14 && dx === -1 && z < 10) || (x === 35 && dx === 1 && z < 10) || (z === 10 && dz === 1);
        if (nave && y < 3) return y === 0 ? T.RS_NAVE0 : T.RS_NAVE1;
        if (torn && (y === h - 1 || dx !== 0 || nave)) return y === h - 1 ? T.RS_TORN_TOP : T.RS_TORN;
        if (nave) return T.RS_NAVE2;
        return y === h - 1 ? T.RS_FRIES : dz !== 0 && (x === 14 || x === 17 || x === 32) ? T.RS_LISENE : y & 1 ? T.RS_FACE2 : T.RS_FACE;
      },
    });
  }
  return segs;
};
const tower = (h: number, torn = false): CellType => ({ solid: true, height: h, ceil: 0, segs: church(h, 0, torn), topTex: T.RS_CAP });
const block = (h: number, side: number, top?: CellType['topTex'], more: Partial<CellType> = {}): CellType => ({ solid: true, height: h, ceil: 0, segs: [{ y0: 0, y1: h, tex: side }], topTex: top, ...more });
const stairs = (dx: number, dz: number, more: Partial<CellType> = {}): CellType => ({ solid: false, height: 0, ceil: 0, floorTex: T.RS_STEP, riserTex: T.RS_RISER, stair: [dx, dz], ...more });
/** Halle unter dem Schnee: ihr Dach ist oben ein Stück vom Feld */
const hollow = (floorTex: CellType['floorTex'], ceilTex: CellType['ceilTex'], more: Partial<CellType> = {}): CellType => ({ solid: false, height: 0, ceil: 2.5, floorTex, ceilTex, over: UP, overTex: drift, lintel: EAVES, shade: -0.35, ...more });
const roots = (x: number, z: number): number => T.RS_UNDER0 + (h2(x * 5, z * 3) < 0.4 ? 0 : 1);
const door = (h: number): CellType => ({ solid: false, height: 0, ceil: 2, floorTex: T.RS_MARBLE0, ceilTex: T.KH_VAULT, over: h, overTex: T.RS_CAP, lintel: church(h, 2) });

const CELLS: Record<string, CellType> = {
  '#': { solid: true, height: 2, ceil: 0, segs: [{ y0: 0, y1: 1, tex: low }, { y0: 1, y1: 2, tex: T.RS_WALLTOP }], topTex: T.RS_CAP },
  w: block(1, T.RS_WALLTOP, T.RS_CAP),
  // ---- die Kirche
  T: tower(8),
  t: tower(5, true),
  J: tower(7),
  K: tower(5, true),
  G: tower(5),
  k: tower(4, true),
  H: tower(4),
  h: tower(3, true),
  l: tower(1, true),
  s: block(0.5, T.RS_SOCKEL, T.RS_CAP),
  e: door(6),
  d: door(5),
  E: { ...door(4), ceil: 2 },
  C: { solid: true, height: 4, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.RS_COL }, { y0: 1, y1: 3, tex: T.RS_SHAFT }, { y0: 3, y1: 4, tex: T.RS_CAPITAL }], topTex: T.RS_CAP },
  c: { solid: true, height: 2, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.RS_COL }, { y0: 1, y1: 2, tex: T.RS_SHAFT }], topTex: T.RS_CAP },
  p: block(0.5, T.RS_PEW, T.RS_PEWTOP),
  A: block(0.5, T.RS_SHRINE, T.RS_SHRINETOP),
  m: { solid: false, height: 0, ceil: 0, floorTex: marble },
  v: { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true, riserTex: T.LAVAFALL },
  '=': { solid: false, height: 0, ceil: 0, floorTex: T.RS_PLANKS },
  // ---- im Schnee
  '.': { solid: false, height: 0, ceil: 0, floorTex: snow },
  i: { solid: false, height: 0, ceil: 0, floorTex: snow, ice: true },
  f: block(0.5, T.RS_BALU, T.RS_CAP),
  q: block(0.5, T.RS_GRAVE, (x, z) => (at(x, z - 1) === 'q' ? T.RS_EFFIGY2 : T.RS_EFFIGY)),
  S: block(0.5, T.RS_SOCKEL, T.RS_CAP),
  n: block(0.25, T.RS_CAP, T.RS_CAP),
  '^': stairs(0, -1),
  V: stairs(0, 1),
  // ---- dazwischen
  '>': stairs(1, 0),
  '<': stairs(-1, 0),
  x: { solid: false, height: 0, ceil: 0, floorTex: (x, z) => (h2(x + 2, z + 9) < 0.5 ? T.RS_ISLE0 : T.RS_ISLE2) + ((x + z) & 1) },
  a: { solid: false, height: 0, ceil: 0, floorTex: isle },
  I: block(1, T.RS_PIER0 + 1, T.KR_OBS),
  // ---- die Hölle
  '~': { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true },
  O: { solid: false, height: 0, ceil: 0, floorTex: (x, z) => (x < C ? bones(x, z) : slush(x, z)), shade: 0.55 },
  P: { solid: true, height: UP, ceil: 0, segs: [0, 1, 2].map((k) => ({ y0: k, y1: k + 1, tex: T.RS_PIER0 + k })), topTex: drift },
  Y: { solid: true, height: UP, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.ICE_BROOD }, { y0: 1, y1: 2, tex: T.ICE_WALL2 }, { y0: 2, y1: UP, tex: T.RS_GLAC1 }], topTex: drift },
  ',': hollow(bones, roots),
  u: hollow(T.LAVA, roots, { lava: true }),
  ';': hollow(slush, T.ICE_CEIL),
  z: block(0.5, T.SARC, T.SARCTOP, { roofTex: (x, z) => (x < C ? roots(x, z) : T.ICE_CEIL), roofY: 2.5, over: UP, overTex: drift, lintel: EAVES }),
};

// ---------------------------------------------------------------- Licht

const dim = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
/** Schein ohne eigenes Bild: Glut, Kerzen, Seelenlichter, die als Requisite dastehen */
const shine = (x: number, y: number, z: number, radius: number, col: RGB, k: number): LightDef => ({ x, y, z, radius, col: dim(col, k), sprite: '', sx: x, sy: 0, sz: z, phase: x * 1.7 + z });
const GLUT: RGB = [1, 0.4, 0.1];
const FROST: RGB = [0.3, 0.62, 1];

function lights(): LightDef[] {
  const L: LightDef[] = [];
  // Kristall über dem Altar
  L.push({ x: C, y: MID + 1.5, z: 27, radius: 9, col: VIOLET, sprite: 'crystal', sx: C, sy: MID + 0.72, sz: 27, phase: 0 });
  // Feuerschalen an den Ecken des Siegels: im Westen brennen sie kalt
  for (const z of [22.6, 31.4]) L.push(shine(18.7, MID + 1.6, z, 5.5, CYAN, 0.9), shine(31.3, MID + 1.6, z, 5.5, GLUT, 1.1));
  // Titan: was ihm aus den Augen rinnt, scheint auf die Insel
  L.push(shine(C, 2.4, 20.8, 7.5, GLUT, 1));
  // Schauseite der Kirche: Glutfackeln am linken Portal, kalte am rechten
  L.push(torch(17.6, 12, 0, 1, 'o', UP + 1), torch(20.4, 12, 0, 1, 'o', UP + 1), torch(29.5, 12, 0, 1, 'c', UP + 1), torch(32.4, 12, 0, 1, 'c', UP + 1));
  L.push(torch(35.4, 12, 0, 1, 'v', UP + 1));
  // Kirche: Kerzen auf den Altären, Fackeln an den Seitenwänden
  L.push(shine(17.5, UP + 1.2, 2.4, 5, AMBER, 0.75), shine(33.5, UP + 1.2, 2.4, 5, GHOST, 0.8));
  L.push(torch(15, 6.5, 1, 0, 'o', UP + 0.9), torch(35, 6.5, -1, 0, 'c', UP + 0.9));
  // Südplateau: Feuerbecken an der großen Treppe, der Scheiterhaufen, Laternen an den Wegen
  L.push(shine(21.5, UP + 1.5, 38.5, 6, GLUT, 1.2), shine(28.5, UP + 1.5, 38.5, 6, GLUT, 1.2));
  L.push(shine(14.6, UP + 1.4, 41.8, 7, GLUT, 0.4), shine(35.2, UP + 1.5, 43.5, 4.6, CYAN, 0.8), shine(19.9, UP + 1.5, 45.3, 4.4, AMBER, 0.9), shine(9.6, UP + 1.5, 45.6, 4.4, AMBER, 0.8), shine(40.6, UP + 1.5, 45.6, 4.4, CYAN, 0.8));
  // Friedhof: Seelenlichter
  L.push(shine(1.7, UP + 1.5, 16.2, 4.6, CYAN, 0.8), shine(5.2, UP + 1.5, 22.4, 4.6, CYAN, 0.8), shine(1.6, UP + 1.5, 34.4, 4.6, CYAN, 0.8), shine(2.4, UP + 0.8, 26, 3.6, GHOST, 0.7), shine(4.4, UP + 0.8, 40.2, 4, AMBER, 0.7));
  // toter Wald: Seelenlichter am Teich, am Richtrad
  L.push(shine(44.8, UP + 1.5, 21.6, 4.6, CYAN, 0.8), shine(48.2, UP + 1.5, 29.2, 4.6, CYAN, 0.8), shine(45, UP + 1.5, 36.8, 4.6, AMBER, 0.8), shine(47, UP + 0.4, 25.4, 5, FROST, 0.9));
  // die beiden Höfe: Galgen und Richtrad, je ein Feuer
  L.push(shine(8.4, UP + 1.4, 8.4, 6.4, GLUT, 0.38), shine(1.7, UP + 1.5, 8, 4.4, CYAN, 0.7), shine(39.6, UP + 1.4, 8, 6.4, GLUT, 0.38), shine(48, UP + 1.5, 3, 4.4, CYAN, 0.7));
  L.push(torch(14, 8.5, -1, 0, 'o', UP + 1), torch(36, 8.5, 1, 0, 'c', UP + 1));
  // Westhalle, unter dem Friedhof: Glut, Totenlichter und Pech
  L.push(torch(7, 18.5, 1, 0, 'g', 0.8), torch(7, 24.5, 1, 0, 'o', 0.8), torch(7, 30.5, 1, 0, 'g', 0.8), torch(7, 36.4, 1, 0, 'o', 0.8));
  L.push(shine(10.5, 0.9, 21, 5, GLUT, 1), shine(8, 0.9, 33, 5, GLUT, 1), shine(11.2, 1.3, 27, 5, AMBER, 0.9));
  for (const z of [17.5, 23.3, 30.3, 35.6]) L.push(shine(13.6, 1.2, z, 4.6, GLUT, 0.8));
  // Osthalle: das Eis leuchtet von innen
  L.push(torch(43, 17.5, -1, 0, 'c', 0.8), torch(43, 25.5, -1, 0, 'v', 0.8), torch(43, 32.5, -1, 0, 'c', 0.8));
  L.push(shine(41.9, 1, 21.9, 5, FROST, 1.15), shine(41.9, 1, 29.6, 5, FROST, 1.15), shine(39, 1.2, 27, 5.5, CYAN, 0.8), shine(41.6, 1, 35.6, 4.6, FROST, 1.1));
  for (const z of [17.5, 23.3, 30.3, 35.6]) L.push(shine(36.4, 1.2, z, 4.6, FROST, 0.75));
  // in den Gräben zwischen den Welten
  for (const [x, z] of [[8.5, 11.4], [41.5, 11.4], [8.5, 40.6], [41.5, 40.6]]) L.push(shine(x, 2.6, z, 5, x < C ? GLUT : FROST, 0.8));
  return L;
}

/** Festes Licht, beim Laden mit Schatten ausgerechnet: der Schein aus dem Riss auf allem, was über ihm steht */
function fixed(): FixedLight[] {
  const L: FixedLight[] = [];
  const spot = (x: number, y: number, z: number, dx: number, dy: number, dz: number, cone: number, radius: number, col: RGB, k: number): void => {
    const l = Math.hypot(dx, dy, dz);
    L.push({ x, y, z, radius, col: dim(col, k), dir: [dx / l, dy / l, dz / l], cone });
  };
  // die Schauseite glüht von unten, außen ist sie schon kalt – sonst wäre die Kirche nur ein Schattenriss vor der Sonne
  spot(20.4, UP + 0.2, 15.4, 0, 1, -0.8, 1.1, 10, GLUT, 1.7);
  spot(29.6, UP + 0.2, 15.4, 0, 1, -0.8, 1.1, 9, GLUT, 1.6);
  spot(15.6, UP + 0.2, 15.2, 0, 1, -0.75, 1.1, 12, [0.5, 0.3, 0.95], 0.8);
  spot(34.4, UP + 0.2, 15.2, 0, 1, -0.75, 1.1, 9, [0.24, 0.42, 1], 1);
  // die Glut im Spalt leuchtet die Wände des Schiffs hinauf
  for (const z of [3.5, 8.5]) spot(23.4, UP + 0.3, z, -1, 0.7, 0, 0.9, 11, GLUT, 0.7), spot(26.6, UP + 0.3, z, 1, 0.7, 0, 0.9, 11, GLUT, 0.7);
  // was von der Rosette blieb, wirft sein Bild auf die Terrasse
  spot(21.2, UP + 4, 12.6, -0.2, -1, 0.7, 0.7, 8, [0.8, 0.3, 1], 1.4);
  spot(28.8, UP + 3, 12.6, 0.2, -1, 0.7, 0.7, 8, [0.3, 0.7, 1], 1.4);
  // unter der Insel hervor glüht es die Klippen hinauf
  for (const x of [16, C, 34]) spot(x, 0.4, 34.5, 0, 0.7, 1, 1.1, 8, GLUT, 1.2);
  for (const x of [15.5, 34.5]) spot(x, 0.4, 19, 0, 0.7, -1, 1.1, 8, GLUT, 1.2);
  return L;
}

// ---------------------------------------------------------------- Kulisse

/** Richtungen für Bilder an der Wand (PropDef.face): wohin sie schauen */
const SOUTH: [number, number] = [1, 0],
  NORTH: [number, number] = [-1, 0],
  EAST: [number, number] = [0, -1],
  WEST: [number, number] = [0, 1];
/** Größe eines Sprites in Schritten: 32 Pixel sind einer */
const px = (n: number): number => n / 32;

function props(): PropDef[] {
  const P: PropDef[] = [];
  /** steht frei und dreht sich zur Kamera */
  const put = (sprite: string, x: number, y: number, z: number, w: number, more: Partial<PropDef> = {}): void => void P.push({ sprite, x, y, z, w: px(w), ...more });
  /** steht fest im Raum, an einer Wand */
  const wall = (sprite: string, x: number, y: number, z: number, w: number, face: [number, number], more: Partial<PropDef> = {}): void => void P.push({ sprite, x, y, z, w: px(w), face, ...more });
  const far = { far: true };
  const hang = { hang: true };
  /** Totenschädel mit Kerzen: hier brennt nur, was brennt */
  const candle = (phase: number): Partial<PropDef> => ({ frames: 3, rate: 8, phase, glow: 0.05, tint: [0.8, 0.8, 0.8] });
  const burn = (phase: number, frames = 4): Partial<PropDef> => ({ frames, rate: 8, phase, glow: 0.35 });
  /** Schwaden, Dampf, Tropfen: nur was aufsteigt oder fällt */
  const emit = (kind: PropDef['emit'], x: number, y: number, z: number, rate?: number): void => void P.push({ sprite: '', x, y, z, w: 1, emit: kind, rate, phase: x + z });

  // ---- die Kirche von außen: Turmhelm, Fenster, die beiden Hälften der Rosette – die rechte ist mit ihrer Mauer abgesackt
  put('rs_helm', 16, UP + 7.9, 11, 132, far);
  wall('rs_rosel', 21.2, UP + 1.95, 12.04, 50, SOUTH, { ...far, glow: 0.3 });
  wall('rs_roser', 28.8, UP + 0.95, 12.04, 50, SOUTH, { ...far, glow: 0.3 });
  wall('rs_lanz0', 15, UP + 3.6, 12.03, 30, SOUTH, { ...far, glow: 0.2 });
  wall('rs_lanz2', 17, UP + 3.6, 12.03, 30, SOUTH, { ...far, glow: 0.2 });
  wall('kh_glocke', 16, UP + 5.6, 12.03, 66, SOUTH, { ...far, glow: 0.12 });
  wall('rs_lanz1', 34, UP + 2.3, 12.03, 30, SOUTH, { ...far, glow: 0.2 });
  put('rs_fiale', 14.3, UP + 7.9, 11.8, 20, far);
  put('rs_fiale', 17.7, UP + 7.9, 11.8, 20, far);
  put('rs_fiale', 20.4, UP + 6.9, 11, 20, far);
  put('rs_opfer1', 33, UP + 4.9, 11, 44, far);
  put('rs_opfer0', 34.7, UP + 4.9, 11, 44, far);
  wall('rs_speier', 22.3, UP + 3.4, 11.4, 46, EAST, far);
  put('rs_kaefig', 19.9, UP + 4.4, 12.7, 30, { ...hang, ...far });
  put('rs_kaefig', 30.6, UP + 4.6, 12.7, 30, { ...hang, ...far });
  put('rs_kaefig', 14.7, UP + 4.2, 12.7, 26, { ...hang, ...far });
  wall('kr_banner', 18, UP + 3.7, 12.04, 34, SOUTH, { ...hang, frames: 4, rate: 3, wind: true });
  wall('kr_banner', 32, UP + 3.7, 12.04, 34, SOUTH, { ...hang, frames: 4, rate: 3, phase: 2, wind: true });

  // ---- Terrasse: die Glocke, wo sie aufschlug, Pfähle beiderseits des Glutfalls
  put('rs_glocke', 36.6, UP, 13.4, 76);
  put('rs_opfer0', 15.3, UP, 14.8, 46);
  put('rs_opfer1', 17.3, UP, 15.3, 46);
  put('rs_opfer1', 32.9, UP, 15.3, 46);
  put('rs_opfer0', 34.8, UP, 14.7, 46);
  put('rs_leiche1', 16.2, UP, 13.4, 70);
  put('rs_haende0', 13.2, UP, 14.6, 40);
  put('rs_beter2', 21.6, UP, 14.6, 42);
  put('rs_beter1', 28.4, UP, 14.7, 42);
  put('rs_spiess0', 22.6, UP, 15.4, 16);
  put('rs_spiess1', 27.4, UP, 15.4, 16);

  // ---- im Schiff: erfroren im Gebet, der Schädel auf dem einen Altar, der König auf dem andern
  put('rs_riese', 17.5, UP + 0.5, 1.5, 74, far);
  put('bh_lichtb', 16.3, UP + 0.5, 1.7, 44, candle(0));
  put('bh_lichtc', 18.8, UP + 0.5, 1.7, 44, candle(1));
  put('rs_koenig0', 33.5, UP + 0.5, 1.5, 70, far);
  put('kr_lichter', 32.4, UP + 0.5, 1.8, 28, burn(1));
  put('kr_lichter', 34.6, UP + 0.5, 1.8, 28, burn(2));
  for (const [x, z, k] of [[16.5, 3.4, 0], [18.2, 3.3, 2], [21.3, 4.7, 0], [28.3, 4.4, 1], [31.1, 3.4, 0], [33.7, 3.6, 2], [19.6, 5.6, 1], [30.5, 5.5, 0]]) put('rs_beter' + k, x, UP, z, 42);
  put('rs_leiche0', 18.6, UP, 9.2, 70);
  put('rs_leiche1', 32.6, UP, 9.2, 70);
  put('rs_haende1', 21.2, UP, 7.4, 40);
  put('rs_haende0', 28.8, UP, 7.4, 40);
  put('rs_speier', 20.5, UP + 2, 3.5, 50);
  put('kh_leuchter', 15.6, UP, 2.7, 26, burn(0, 3));
  put('kh_leuchter', 34.4, UP, 2.7, 26, burn(1, 3));
  for (const [z, k] of [[2.6, 0], [4, 2], [7.6, 1]]) {
    wall('rs_lanz' + k, 15.03, UP + 1.3, z, 30, EAST, { glow: 0.2 });
    wall('rs_lanz' + ((k + 1) % 3), 34.97, UP + 1.3, z, 30, WEST, { glow: 0.2 });
  }
  put('rs_kreuz1', 28.4, UP, 1.6, 54, far);
  put('rs_kreuz0', 21.6, UP, 1.7, 54, far);
  put('rs_wehe0', 15.9, UP, 9.7, 60);
  put('rs_wehe1', 34, UP, 6.6, 60);
  for (const z of [2.5, 6, 9.3]) emit('fume', 24 + (z % 2), UP - 0.2, z);

  // ---- Nordwesthof: der Galgen, ein Feuer, der Engel ohne Gesicht
  put('rs_galgen', 4.6, UP, 6.4, 124, { frames: 4, rate: 2.2, ...far });
  put('rs_scheiter', 8.4, UP, 8.2, 66, { ...burn(0, 3), ...far });
  put('rs_engel', 10.5, UP + 0.5, 2.5, 66, far);
  put('rs_beter1', 6.5, UP + 0.5, 6.5, 40);
  put('rs_fichte2', 3.5, UP + 0.1, 3.5, 100, far);
  put('rs_fichte0', 1.5, UP, 1.6, 84, far);
  put('rs_fichte1', 6.4, UP, 1.5, 92, far);
  put('rs_seele', 1.7, UP, 8, 30, burn(1, 3));
  put('rs_leiche0', 5.6, UP, 9.1, 70);
  put('rs_haende0', 9.6, UP, 5.4, 40);
  put('rs_spiess1', 12.6, UP, 9.4, 16);
  put('rs_spiess0', 12.9, UP, 4.4, 16);
  put('rs_grab2', 12.4, UP, 1.8, 28);
  put('rs_wehe1', 11.8, UP, 1.4, 84);

  // ---- Nordosthof: das Richtrad, der zweite Scheiterhaufen, Gerippe großer Tiere im Schnee
  put('rs_rad', 43.4, UP, 5.2, 92, far);
  put('rs_scheiter', 39.6, UP, 8, 66, { ...burn(2, 3), ...far });
  put('rs_koenig0', 39.5, UP + 0.5, 2.5, 64, far);
  put('rs_fichte1', 45.5, UP + 0.1, 3.5, 100, far);
  put('rs_fichte0', 41.5, UP + 0.1, 7.5, 96, far);
  put('rs_fichte2', 48.2, UP, 7.8, 88, far);
  put('rs_seele', 48, UP, 3, 30, burn(0, 3));
  put('rs_rippe', 37.3, UP, 5.8, 72, far);
  put('rs_rippe', 38.3, UP, 5.2, 60, far);
  put('rs_leiche1', 44.8, UP, 6.8, 70);
  put('rs_opfer1', 47.4, UP, 5.4, 46);
  put('rs_haende1', 42.2, UP, 2.8, 40);
  put('rs_grab4', 46.4, UP, 1.6, 26);
  put('rs_wehe0', 41.2, UP, 1.3, 84);

  // ---- der Friedhof: Grabmäler zu Häupten jeder Platte, dazwischen, was herauswill
  for (let z = 10; z < 47; z++) for (let x = 1; x < 48; x++) if (at(x, z) === 'q' && at(x, z - 1) !== 'q') put('rs_grab' + ((x + z) % 5), x + 0.5, UP, z - 0.1, [28, 24, 26, 24, 22][(x + z) % 5]);
  for (const [x, z, k] of [[1.5, 13.4, 1], [5.2, 13.2, 3], [1.4, 15.2, 0], [5.3, 17.4, 4], [1.5, 22.6, 2], [5.4, 27.6, 0], [1.4, 28.6, 3], [5.3, 31.2, 1], [1.5, 33, 4], [5.2, 34.4, 2], [1.6, 40.5, 0], [5.3, 40.8, 3], [3, 43.2, 1]]) put('rs_grab' + k, x, UP, z, [28, 24, 26, 24, 22][k]);
  for (const [x, z, k] of [[2.4, 20.6, 0], [4.6, 27.2, 1], [1.6, 25.2, 1], [4, 33.4, 0], [4.7, 38.6, 1], [2.2, 44.6, 0]]) put('rs_haende' + k, x, UP, z, 40);
  put('rs_engel', 4.5, UP + 0.5, 20.5, 60, far);
  put('kh_moench', 1.5, UP + 0.5, 23.5, 34, { frames: 2, rate: 5 });
  put('rs_kreuz1', 1.5, UP + 0.5, 38.5, 56, far);
  put('rs_baum0', 4.5, UP + 0.1, 13.5, 124, far);
  put('rs_fichte0', 2.5, UP + 0.1, 29.5, 96, far);
  put('rs_fichte2', 4.5, UP + 0.1, 40.5, 100, far);
  for (const [x, z] of [[1.7, 16.2], [5.2, 22.4], [1.6, 34.4]]) put('rs_seele', x, UP, z, 30, burn(z, 3));
  put('bh_lichtc', 2.5, UP + 0.5, 25.6, 40, candle(2));
  put('kh_kerzen', 4.4, UP, 39.4, 30, burn(1, 3));
  put('rs_leiche0', 3, UP, 35.2, 66);

  // ---- der tote Wald: Fichten, der Teich, aus dem sie nicht herauskamen, ein Pfahl nach dem andern
  for (let z = 10; z < 45; z++) for (let x = 44; x < 49; x++) if (at(x, z) === 'n') put('rs_fichte' + ((x + z) % 3), x + 0.5, UP + 0.1, z + 0.5, 96 + ((x * 7 + z) % 4) * 6, far);
  for (const [x, z, k] of [[48.4, 11.2, 1], [44.6, 12.4, 0], [48.5, 15.4, 2], [44.5, 19.6, 1], [48.4, 21.4, 0], [48.5, 32.8, 1], [44.5, 39.4, 2], [48.4, 39, 0], [48.5, 44.6, 1]]) put('rs_fichte' + k, x, UP, z, 86 + k * 8, far);
  put('rs_haende0', 46.4, UP, 24.4, 42);
  put('rs_haende0', 47.6, UP, 26.6, 36);
  put('rs_haende1', 46, UP, 27.4, 38);
  put('stalag0', 45.2, UP, 23.1, 20);
  put('stalag1', 48.5, UP, 24, 24);
  put('stalag0', 48.4, UP, 28.2, 22);
  put('rippen', 46.8, UP, 25.6, 70, far);
  put('rs_seele', 44.8, UP, 21.6, 30, burn(0, 3));
  put('rs_seele', 48.2, UP, 29.2, 30, burn(1, 3));
  put('rs_laterne', 45, UP, 36.8, 30, burn(2, 3));
  put('rs_opfer0', 46.6, UP, 31.2, 46);
  put('rs_opfer1', 44.7, UP, 32.6, 46);
  put('rs_opfer0', 47.3, UP, 13.6, 46);
  put('rs_leiche1', 46.4, UP, 34.4, 70);
  put('rs_leiche0', 47, UP, 18.6, 70);
  put('rs_kreuz0', 48, UP, 41.6, 56, far);
  put('rs_spiess1', 44.6, UP, 16.4, 16);
  put('rs_spiess0', 44.7, UP, 28.8, 16);
  for (const z of [24.2, 26.2]) emit('mist', 47, UP, z);

  // ---- Südplateau: der Pilgerzug, der bis an den Rand kam und dort auf die Knie fiel
  for (const [x, z, k] of [[22.3, 38.9, 0], [27.8, 38.8, 1], [21.9, 40.9, 2], [28.1, 41.2, 0], [22.4, 43, 0], [27.7, 43.3, 2], [21.7, 45, 1], [28.4, 45.4, 0], [20.4, 42.3, 0], [30.2, 42.6, 1], [19.7, 40.6, 1], [31, 40.2, 0]]) put('rs_beter' + k, x, UP, z, 42);
  put('kr_becken', 21.5, UP + 0.5, 38.5, 52, burn(0));
  put('kr_becken', 28.5, UP + 0.5, 38.5, 52, burn(2));
  put('rs_engel', 16.5, UP + 0.5, 38.5, 62, far);
  put('rs_waechter', 33.5, UP + 0.5, 38.5, 48, far);
  put('rs_kreuz0', 12.5, UP + 0.5, 45.5, 60, far);
  put('rs_kreuz1', 37.5, UP + 0.5, 45.5, 60, far);
  put('rs_scheiter', 14.6, UP, 41.6, 70, { ...burn(1, 3), ...far });
  put('rs_galgen', 36.4, UP, 41.4, 112, { frames: 4, rate: 2, phase: 1, ...far });
  put('rs_fichte1', 14.5, UP + 0.1, 42.6, 92, far);
  put('rs_fichte2', 33.5, UP + 0.1, 43.5, 96, far);
  for (const [x, z, k] of [[18.4, 38.2, 0], [31.4, 38.1, 1], [14, 38.3, 1], [35.6, 38.2, 0]]) put('rs_opfer' + k, x, UP, z, 46);
  for (const [x, z, k] of [[12, 38.4, 0], [13.1, 38.2, 1], [15.2, 38.1, 0], [34.4, 38.2, 1], [37, 38.3, 0]]) put('rs_spiess' + k, x, UP, z, 16);
  put('rs_leiche1', 20.6, UP, 39.4, 70);
  put('rs_leiche0', 26.8, UP, 45.7, 64);
  put('rs_leiche1', 35.4, UP, 40.6, 70);
  put('rs_leiche0', 12.9, UP, 43.9, 66);
  put('rs_haende0', 24, UP, 39.6, 36);
  put('rs_haende1', 26.3, UP, 40.6, 38);
  put('rs_haende0', 18.6, UP, 44.4, 40);
  put('rs_laterne', 19.9, UP, 45.3, 30, burn(0, 3));
  put('rs_laterne', 9.6, UP, 45.6, 30, burn(1, 3));
  put('rs_seele', 35.2, UP, 43.5, 30, burn(2, 3));
  put('rs_seele', 40.6, UP, 45.6, 30, burn(0, 3));
  put('grab', 23.1, UP, 46.4, 20);
  put('rs_grab2', 30.6, UP, 46.3, 28);
  for (const [x, z, k] of [[6.4, 46.5, 0], [16.6, 46.6, 1], [33.4, 46.6, 0], [43.6, 46.5, 1]]) put('rs_wehe' + k, x, UP, z, 84);

  // ---- hinter der Mauer geht der Wald weiter
  for (let i = 0; i < 26; i++) {
    const r = h2(i * 3 + 1, i * 7 + 2),
      z = 1 + i * 1.85;
    put('rs_fichte' + (i % 3), -0.8 - r * 3, UP - 0.6, z, 110 + r * 46, far);
    put('rs_fichte' + ((i + 1) % 3), 50.8 + h2(i, 5) * 3, UP - 0.6, z + 0.7, 110 + h2(i, 9) * 46, far);
    if (i < 25) put('rs_fichte' + ((i * 2) % 3), 1.4 + i * 1.95, UP - 0.6, 49 + h2(i, 3) * 2, 110 + h2(i, 4) * 40, far);
  }

  // ---- der Titan: er steigt unter dem Glutfall aus dem See und hat die Insel schon gepackt
  put('rs_haupt', C, -0.55, 19.2, 190, { frames: 2, rate: 1.6, glow: 0.1, ...far });
  put('rs_pranke', 21.9, MID - 1.3, 21.8, 62, far);
  P.push({ sprite: 'rs_pranke', x: 28.1, y: MID - 1.3, z: 21.8, w: -px(62), h: px(62) * (110 / 132), far: true });
  for (let k = 0; k < 4; k++) put('kr_gischt', 23.4 + k * 1.05, -0.2, 16.5, 48, burn(k));

  // ---- die Insel: Wächter auf den Stelen, Feuer und Frost, Schädel um den Altar
  for (const z of [23.5, 30.5]) {
    put('rs_waechter', 20.5, MID + 1, z, 44, far);
    put('kr_waechter', 29.5, MID + 1, z, 44, far);
  }
  for (const z of [22.6, 31.4]) {
    put('kr_kalt', 18.7, MID, z, 36, burn(z));
    put('kr_schale', 31.3, MID, z, 36, burn(z + 1));
  }
  put('bh_lichtc', 22.4, MID, 25, 38, candle(0));
  put('bh_lichtb', 27.9, MID, 28.9, 40, candle(1));
  put('kr_lichter', 23.6, MID, 28.4, 28, burn(2));
  put('bh_haufen0', 26.6, MID, 25.4, 46);
  put('rs_leiche0', 19.6, MID, 28.2, 62);
  put('hgerippe', 28.6, MID, 22.6, 24);
  put('kr_asche1', 28.2, MID, 30.9, 40);
  put('kr_asche0', 30.6, MID, 25.2, 40);
  put('rs_haende0', 19.4, MID, 26.2, 38);
  put('rs_beter1', 22.6, MID, 31.2, 40);
  put('hpfahl0', 31.2, MID, 24.4, 16);
  put('rs_spiess1', 18.8, MID, 24.4, 16);
  put('rs_spiess0', 18.8, MID, 29.7, 16);
  put('hpfahl1', 31.2, MID, 29.7, 16);
  // Rippentore, wo man die Insel verlässt: Gebein nach Westen und Süden, Eis nach Osten
  wall('bh_rippe0', 14.7, 0, 27, 158, EAST, far);
  wall('bh_rippe1', 17.9, MID - 0.3, 27, 170, EAST, far);
  wall('rippen', 35.3, 0, 27, 136, WEST, far);
  wall('rippen', 32.1, MID - 0.3, 27, 150, WEST, far);
  wall('bh_rippe0', C, MID - 0.4, 32.3, 160, SOUTH, far);

  // ---- der Glutsee: was darin steckt und wieder herauswill
  for (const [x, z, w] of [[15.6, 21.4, 74], [17.2, 30.8, 66], [33.6, 20.4, 70], [32.6, 33.6, 74], [20.6, 34.8, 60]]) put('hrippe', x, -0.4, z, w, far);
  for (const [x, z] of [[16.6, 19.3], [22.9, 20.6], [27.4, 20.4], [33, 18.4], [16.3, 23.4], [34.1, 23.2], [33.8, 30], [16, 32.6], [20.9, 33.6], [28.6, 34.4], [31.4, 35.4], [18.4, 35.8], [22.1, 36.2]]) put('hhand', x, -0.22, z, 22, { frames: 2, rate: 1.6, phase: x * z });
  put('hschaedel', 17.6, -0.6, 34.4, 84, { ...far, glow: 0.1 });
  put('hgerippe', 32.6, -0.3, 23.2, 26);
  put('hschaedel', 33.4, -0.7, 31.8, 70, { ...far, glow: 0.1 });
  for (const [x, z] of [[15.8, 17], [34.4, 17.2], [17, 24.2], [33, 24.4], [17, 29.4], [33.6, 28.9], [21, 35], [29.6, 33.6], [C, 21.3]]) emit('fume', x, 0, z);

  // ---- die Klippen: Särge, die herausgebrochen sind, Wurzeln, Eis
  for (const [x, k] of [[13.6, 0], [15.4, 1], [18.2, 0], [20.6, 1], [28.4, 0], [30.6, 1], [33, 0], [35.6, 1]]) wall('rs_sarg' + k, x, 0.75 + (x % 1) * 0.3, 36.97, 50, NORTH);
  for (const x of [14.5, 16.8, 19.4, 22, 28, 29.6, 31.8, 34.4]) wall(x > 27 ? 'rs_zapfen' + (Math.floor(x) & 1) : 'rs_wurzel' + (Math.floor(x) & 1), x, UP + 0.03, 36.95, 56, NORTH, hang);
  for (const x of [14.2, 17.2, 32.2, 35.4]) wall('rs_sarg' + (Math.floor(x) & 1), x, 0.9, 16.03, 50, SOUTH);
  for (const x of [13.6, 15.8, 18.2, 22.5, 27.5, 31.8, 33.8, 35.8]) wall(x > 27 ? 'rs_zapfen' + (Math.floor(x) & 1) : 'rs_wurzel' + (Math.floor(x) & 1), x, UP + 0.03, 16.05, 54, SOUTH, hang);
  // über die Dächer der Hallen hinab: im Westen Wurzeln und Eis, das schon schmilzt, im Osten nur Eis
  for (let z = 17; z < 37; z += 2) {
    wall((z >> 1) & 1 ? 'rs_zapfen2' : 'rs_wurzel' + ((z >> 2) & 1), 13.03, UP + 0.02, z + 0.5, 58, EAST, hang);
    wall('rs_zapfen' + ((z >> 1) & 1), 36.97, UP + 0.02, z + 0.5, 62, WEST, hang);
  }

  // ---- unter dem Friedhof: Särge in der Wand, Gehenkte an Haken, ein Kessel, Gebein
  for (const [z, k] of [[17.5, 1], [21.5, 0], [23, 1], [26.5, 0], [28.6, 1], [32.4, 0], [34.6, 1]]) wall('rs_sarg' + k, 7.03, 0.95, z, 52, EAST);
  for (const [x, z, k] of [[8.4, 18.4, 0], [11.2, 18, 1], [8.2, 22.6, 1], [11, 25.4, 0], [8.4, 27.4, 1], [10.6, 30, 0], [8.2, 31.4, 0], [11.2, 34.8, 1], [8.4, 35.6, 1]]) put('rs_wurzel' + k, x, 2.5, z, 58, hang);
  for (const [x, z, k] of [[10.4, 18.8, 0], [9.6, 22.4, 1], [8.6, 25.8, 0], [10.8, 28.8, 1], [9.6, 31.8, 0], [10.4, 35.6, 1]]) put('bh_haken' + k, x, 2.48, z, 36, hang);
  put('hkaefig', 11.4, 2.45, 23.6, 26, hang);
  put('hkaefig', 8, 2.45, 29.8, 26, hang);
  put('kr_ampel', 9.5, 2.5, 26.4, 26, { ...hang, ...burn(0) });
  put('kr_ampel', 10.6, 2.5, 33.4, 26, { ...hang, ...burn(2) });
  put('bh_kessel', 8, -0.1, 33, 74, { frames: 4, rate: 8 });
  put('bh_pyramide', 11.3, 0, 26.6, 66, candle(1));
  put('bh_haufen0', 8, 0, 19.7, 48);
  put('bh_haufen1', 10.8, 0, 30.6, 48);
  put('bh_haufen0', 10.6, 0, 36.2, 48);
  put('bh_haufen1', 8, 0, 25, 44);
  put('hhand', 10.6, -0.2, 21, 22, { frames: 2, rate: 1.5 });
  put('hhand', 11.4, -0.2, 21.6, 20, { frames: 2, rate: 1.7, phase: 1 });
  put('hamboss', 8.4, 0, 30.6, 34);
  put('hrippe', 11.6, 0, 19.6, 52);
  put('kr_urne0', 7.5, 0, 23.8, 20);
  put('kr_urne2', 7.6, 0, 36.6, 20);
  wall('bh_girlande4', 13, 2.5, 21.5, 124, EAST, hang);
  wall('bh_girlande3', 13, 2.5, 26.5, 96, EAST, hang);
  wall('bh_girlande4', 13, 2.5, 33.5, 124, EAST, hang);
  // am Westufer
  put('bh_haufen1', 13.4, 0, 19.2, 48);
  put('bh_haufen0', 14.4, 0, 24.3, 48);
  put('hgerippe', 13.3, 0, 29.8, 26);
  put('bh_pyramide', 13.6, 0, 34.8, 60, candle(2));
  put('hpfahl1', 14.6, 0, 22.4, 16);
  put('hpfahl0', 14.6, 0, 31.8, 16);
  put('kr_asche1', 13.9, 0, 27.8, 40);
  put('hkette', 12.6, 2.5, 20.6, 10, hang);
  put('hkette', 12.6, 2.5, 32.6, 10, hang);
  for (const [x, z] of [[10.9, 21], [8, 33.2]]) emit('fume', x, 0, z);

  // ---- die Schmelze: im Eis steht, was die Kälte vor den Mönchen geholt hat
  for (const [x, z, k] of [[42.4, 18.9, 0], [42.5, 21.9, 1], [42.4, 24.4, 0], [42.5, 29.6, 1], [42.4, 31.3, 0], [42.5, 35.8, 1], [38.5, 19.4, 0], [38.6, 34.4, 0]]) put('rs_block' + k, x, 0, z, 50, { glow: 0.12 });
  for (const [x, z, k] of [[39.4, 17.6, 1], [41.4, 19.6, 0], [38.8, 21.8, 0], [41, 23.4, 1], [39.2, 25.6, 1], [41.6, 27.2, 0], [38.8, 29.2, 0], [41, 31.6, 1], [39.4, 33, 1], [41.4, 35, 0]]) put('rs_zapfen' + k, x, 2.52, z, 52, hang);
  for (const [x, z, k] of [[38.4, 17.4, 0], [42.4, 26.6, 1], [38.4, 26.2, 0], [41.8, 33.4, 1], [38.4, 31.6, 1], [40.4, 36.5, 0]]) put('stalag' + k, x, 0, z, 26);
  put('rs_beter0', 39.2, 0, 23.6, 40);
  put('rs_beter2', 39, 0, 28, 40);
  put('rs_leiche0', 41.3, 0, 30, 66);
  put('rs_leiche1', 40, 0, 20.4, 66);
  put('rs_haende0', 40.4, 0, 22.4, 38);
  put('rs_haende0', 39.8, 0, 31.6, 38);
  put('rs_haende1', 41.4, 0, 17.4, 36);
  put('rs_kaefig', 40, 2.48, 26.6, 28, hang);
  put('rs_kaefig', 39.6, 2.48, 35.4, 28, hang);
  put('bh_haken1', 41.4, 2.48, 21, 36, hang);
  put('bh_haken0', 39.6, 2.48, 30.4, 36, hang);
  put('kr_kalt', 39, 0, 26.9, 34, burn(0));
  put('kr_lichter', 41.4, 0.5, 26.6, 26, burn(1));
  // am Ostufer
  put('stalag1', 35.5, 0, 19, 24);
  put('stalag0', 36.4, 0, 25, 22);
  put('stalag1', 35.6, 0, 31.8, 26);
  put('rs_leiche1', 36, 0, 22.6, 62);
  put('rs_haende0', 36.3, 0, 28.4, 38);
  put('rippen', 36, 0, 34.2, 66);
  put('rs_spiess1', 35.4, 0, 28.9, 16);
  put('kr_kalt', 35.7, 0, 17.4, 34, burn(2));
  for (const [x, z] of [[40, 21.4], [39.4, 30], [41.4, 34.4], [36, 26.6], [41.6, 17.2], [40.6, 22.6], [38.9, 31.6]]) emit('drip', x, 2.4, z, 0.5 + (x % 1) * 0.4);
  for (const [x, z] of [[40, 24.4], [41, 29], [39.5, 35.4], [36, 20.4]]) emit('mist', x, 0, z);

  // ---- Liegefiguren auf den Sarkophagen
  for (let z = 16; z < 37; z++) {
    for (let x = 7; x < 43; x++) {
      if (at(x, z) !== 'z' || at(x - 1, z) === 'z') continue;
      const two = at(x + 1, z) === 'z';
      wall('kr_liegend', x + (two ? 1 : 0.5), 0.5, z + 0.5, two ? 62 : 32, SOUTH);
    }
  }

  // ---- in den Gräben, die hinaufführen: Schädel in der Wand, Wurzeln, Eis
  for (const [x, lo, hi, warm] of [[7, 10, 15, 1], [10, 10, 15, 1], [7, 37, 42, 1], [10, 37, 42, 1], [40, 10, 15, 0], [43, 10, 15, 0], [40, 37, 42, 0], [43, 37, 42, 0]]) {
    const west = x === 7 || x === 40;
    for (let z = lo + 1; z < hi; z += 2) wall(warm ? 'rs_wurzel' + (z & 1) : 'rs_zapfen' + ((z >> 1) & 1), x + (west ? 0.03 : -0.03), UP + 0.02, z + 0.5, 54, west ? EAST : WEST, hang);
  }
  for (const x of [6.5, 10.5, 39.5, 43.5]) {
    put('rs_spiess' + (x < C ? 1 : 0), x, UP + 0.5, 10.5, 16);
    put('rs_spiess' + (x < C ? 0 : 1), x, UP + 0.5, 42.5, 16);
  }
  return P;
}

/** Wo Raben sitzen: auf dem Galgen, am Richtrad, auf Grabsteinen, Brüstungen, Mauern */
const RAVENS: [number, number, number][] = [
  [3.6, UP + 5.1, 6.4], [36, UP + 4.6, 41.4], [6.5, UP + 0.5, 20.5], [6.5, UP + 0.5, 31.5], [43.5, UP + 0.5, 18.5], [43.5, UP + 0.5, 34.5],
  [22.5, UP + 0.5, 0.5], [27.5, UP + 0.5, 0.5], [1.5, UP + 0.5, 20.6], [12.5, UP + 0.5, 37.5], [37.5, UP + 0.5, 37.5], [19.5, UP + 0.5, 6.5], [30.5, UP + 0.5, 6.5], [0.6, UP + 1, 10.5], [49.4, UP + 1, 20.5], [32.5, UP + 0.5, 43.4],
];
/** Glutechsen am Ufer */
const NEWTS: [number, number][] = [[14.5, 19.5], [14.5, 30.5], [14.5, 35.5], [35.5, 21.5], [35.5, 33.5], [18.5, 25.4], [31.5, 28.6], [10.5, 22.5]];

/** Zur Sonne: sie steht tief im Norden, ein wenig nach Osten versetzt */
const SUN = ((): RGB => {
  const l = Math.hypot(0.1, 0.44, 1);
  return [0.1 / l, 0.44 / l, -1 / l];
})();

export const RISS: ArenaDef = {
  id: 'riss',
  name: 'DER WELTENRISS',
  where: 'IM WELTENRISS',
  unlockWave: UNLOCK_WAVE,
  cells: CELLS,
  map: MAP,
  heights: HEIGHTS,
  cliff: CLIFF,
  // (rimTex heißt hier: an dieser Kante zeigt sich die Klippe)
  rimTex: T.RS_HELL0,
  capTex: T.RS_CAP,
  flanks: true,
  stacked: true,
  // am Südrand des Risses: über Eis und Treppe hinweg geht der Blick zur Insel, zum Glutfall und zur Sonne zwischen den Kirchenhälften
  start: { x: C, z: 44.4, yaw: -Math.PI / 2 },
  altar: { x: C, z: 27 },
  spawnPath: 34,
  lightBudget: 36,
  lightReach: 27,
  glowReach: 4.2,
  flare: 0.75,
  musicKey: -2,
  boss: 'DER FIRNFÜRST',
  bossKind: 'frost',
  rival: { name: 'DER GLUTFÜRST', kind: 'ash' },
  snow: true,
  snowline: 1.4,
  scenery: 'riss',
  magma: true,
  sun: { dir: SUN, col: [1.12, 0.65, 0.235], top: 11 },
  wet,
  ravens: RAVENS,
  newts: NEWTS,
  mirrors: [
    { y: UP, x0: 0, z0: 37, x1: 50, z1: 48, k: 0.95, sky: true, deep: true },
    { y: UP, x0: 0, z0: 0, x1: 50, z1: 16, k: 0.95, sky: true, deep: true },
    { y: UP, x0: 43, z0: 14, x1: 50, z1: 40, k: 0.95, sky: true, deep: true },
    { y: 0, x0: 34, z0: 15, x1: 44, z1: 38, k: 0.95, sky: true },
  ],
  theme: {
    fog: [0.15, 0.085, 0.115],
    fogDensity: 0.021,
    ambient: [0.115, 0.1, 0.165],
    // kaltes Himmelslicht von Süden: sonst stünde alles, was man von vorn sieht, schwarz im Gegenlicht
    moonDir: [0.22, 0.72, 0.66],
    moonCol: [0.085, 0.1, 0.2],
    glow: [0.8, 0.28, 0.065],
    sky: {
      top: [0.05, 0.04, 0.13],
      horizon: [0.42, 0.2, 0.3],
      auroraA: [1.0, 0.5, 0.16],
      auroraB: [1.0, 0.5, 0.26],
      moon: [1.0, 0.93, 0.7],
      moonDark: [1.0, 0.5, 0.16],
      halo: [0.5, 0.26, 0.08],
      ridge: [0.72, 0.5, 0.56],
      peaks: 1,
      dusk: 1,
    },
  },
  lights,
  fixed,
  props,
};
