// Arena 3: das Beinhaus.
import { UNLOCK_WAVE } from '../data/waves';
import { ORGEL_W, T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { ArenaDef, FixedLight, LightDef, PropDef } from '../arena-def';
import { type CellType, type Seg, h2 } from '../arena';
import { AMBER, GHOST, VIOLET, torch } from './common';
import { VAULT_H } from './krypta';

/** Höhe der Durchgänge – darüber sitzt der Sturz mit dem Schädel */
export const DOOR_H = 2;
// (Sockel und Boden der alten Gruft: die Nebelklamm hat davon noch einen Keller)
export const ossBase = (x: number, z: number): number => (h2(x * 3 + 1, z * 5 + 2) < 0.16 ? T.OSS_SKULLS_LIT : T.OSS_SKULLS);
export const ossFloor = (x: number, z: number): number => {
  const r = h2(x + 5, z + 13);
  return r < 0.5 ? T.OSS_FLOOR : r < 0.82 ? T.OSS_FLOOR2 : T.OSS_FLOOR3;
};

/**
 * Neun Kammern, drei mal drei, jede mit ihren Nachbarn durch ein Fallgitter verbunden – zwölf Stück. Jede Kammer ist ein
 * Ort für sich, und sie liegen verschieden hoch (0, 1 und 2 Schritte):
 *
 *   Kerzengarten 2 │ Chor 2          │ Riesengrab 2 (die Grube 1)
 *   Mönchsgruft  1 │ Altarhof 0 (Terrasse 2) │ Schädelarchiv 1
 *   Siederei     1 │ Vorhalle 1      │ Totenwasser 0
 *
 * In der Achse liegt der Aufgang: aus der Vorhalle hinab in den Altarhof und über die Freitreppe hinauf zur Schauseite der
 * eingestürzten Kirche, hinter der im Chor die Knochenorgel steht. Die Rose in der Schauseite zeigt mit ihren zwölf Blättern den
 * Stand der zwölf Gitter (siehe mechanics/orgel.ts). Offen sind Altarhof, Chor, die beiden oberen Höfe und das Totenwasser.
 *
 * Kartenzeichen:
 *   # Mauer   H Mauer des Chors   F f Schauseite (hoch, niedrig)   E ... neben und unter der Rose   I Feuerstelle   O Orgel
 *   G V Q Fallgitter, d y n der Gang dahinter (V y zum Chor, Q n im Portal)
 *   . Altarhof   : Runenring   B Altar   U Beinturm   t Terrasse   b Brüstung   D Wange der Freitreppe
 *   s Vorhalle   m Mönchsgruft   a Archiv   k Siederei   P p Pfeiler   S Gebeinkiste   X Regal   T Tisch   C Kessel
 *   c Chor   r Läufer   e Podium   o Schemel des Organisten   K Säule   W Chorgestühl
 *   g Kerzengarten   Y Baum   q Sockel   h Riesengrab   j Grube   Z der Riese   R Erdhügel
 *   w Totenwasser   i Insel   A Grabstein   N Nachen
 *   ^ v < > Treppen (sie steigen nach Nord, Süd, West, Ost)
 */
const MAP = [
  '###############HHHHHHHHHHHHHHHHHHHH###############',
  '###############HHHHHOOOOOOOOOOHHHHH###############',
  '##gggggggggggggHHccceeeeooeeeecccHHhhhhhhhhhhhhh##',
  '##gggggggggggggHHccceeeeeeeeeecccHHhhhhhhhhhhhhh##',
  '##gggggggggggggHHcWcccccrrcccccccHHhqhhjjZZZjjhh##',
  '##ggggggggggqggHHcWcccccrrcccccccyVhhhhjjZZZjjhh##',
  '##gggggggggggggHHcWcKcccrrcccKcccyVhhhhRjjjjjRhh##',
  '##gggggggggggggHHcWcccccrrcccccccHHhhhhjjjjjjjhh##',
  '##gggggggYgggggHHcccccccrrcccccWcHHhhh<<jjjjjjhq##',
  '##gggggggggggggVycccccccrrcccccWcHHhhh<<jjjjjjhh##',
  '##ggggqggggggggVycccccccrrcccccWcHHhhhhjjjjjjRhh##',
  '##gggggggggggggHHcccKcccrrcccKcWcHHhhhhRjjjjjjhh##',
  '##ggggggggggqggHHcccccccrrcccccccHHhqhhjvvjjjjhh##',
  '##ggg^^ggggggggHHcWcccccrrcccccWcHHhhhhhvvhjjhhh##',
  '##ggg^^ggggggggHHcccccccrrcccccccHHhhhhhhhhjjhhh##',
  '#####GG########HHffFFFEnnnnEFFFffHH########GG#####',
  '#####dd########HHffFFFEQQQQEFFFffHH########dd#####',
  '##mmmmmmmmmmmmm##tttttttttttttttt##aaaaaaaaaaaaa##',
  '##mmmmmmmmmmmmm##bbbttttttttttbbb##aaaaaaaaaaaaa##',
  '##mmmmmmmmmmmmm##..D^^^^^^^^^^D..##aaXaaXaaaaaXa##',
  '##mmmmPmmmPmmmm##..D^^^^^^^^^^D..##aaXaaXaaXaaXa##',
  '##mmmmmmmmmmmmm##..D^^^^^^^^^^D..##aaaaaaaaaaaaa##',
  '####mmmmSmmmmmm##..D^^^^^^^^^^D..##aaXaaXaaXaaaa##',
  '##mmmmmmSmmmm####................##aaXaaXaaXaaaa##',
  '##mmmmmmmmmmmmm##................##aaaaaaaaaaaaa##',
  '##mSmmPmmmPmmmm##...U.::::::.U..>>GaaaaaaaaaaTaa##',
  '##mmmmmmmmmmmmm##.....:....:....>>GaaaaaaaaaaTaa##',
  '##mmmmmmmmmmmmm##.....:.BB.:.....##aaaaaaaaaaaaa##',
  '####mmmmSmmmmmm##.....:.BB.:.....##aaXaaXaaXaaaa##',
  '##mmmmmmSmmmmmmG<<....:....:.....##aaXaaXaaXaaaa##',
  '##mmmmmmmmmmmmmG<<..U.::::::.U...##aaaaaaaaaaaaa##',
  '##mmmmPmmmPmmmm##................##aaXaaXaaXaaXa##',
  '##mmmmmmmmmmmmm##................##aaaaaXaaXaaXa##',
  '##mmmmmmmmmmmmm##................##aaaaaaaaaaaaa##',
  '##mmmmmmmmmmmmm###.....vvvv.....###aaaaaaaaaaaaa##',
  '##########GG###########vvvv###########GG##########',
  '##########dd###########GGGG###########dd##########',
  '##kXXXkkkkkkkkk##ssssssssssssssss##www^^wwwwwwww##',
  '##kkkkkkkkkkkkk##ssssssssssssssss##www^^wwwwwwww##',
  '##kkkkTTTkkkkkk##ssssssssssssssss##wwwwwwwwwwwAw##',
  '##kkkkkkkkkkkkk##sssPssssssssPsss##wwwwwwwwwwwww##',
  '##kkkkkkkkkkkkk##ssssssssssssssssdG<<wwwwwwwwwww##',
  '#Ikkkkkkkpkkkkk##TssssssssssssssTdG<<wwwwiiiiwww##',
  '#IkkkCCkkkkkkkk##ssssssssssssssss##wwwwwwiiAiwww##',
  '#IkkkCCkkkkkkkkGdssssssssssssssss##wwwwwwiiiiwww##',
  '#IkkkkkkkkkkkkkGdsssPssssssssPsss##wwwwwwiiiiwqw##',
  '##kkkkkkkTkkkkk##ssssssssssssssss##wwwNNNwwwwwww##',
  '##kkkCkkkkkkTTk##sssssssSSsssssss##wwwwwwwwwwwww##',
  '##kkkkkkkkkkkkk##sSSssssssssssSSs##wAwwwwwwwwAww##',
  '##kkkkkkkkkkkkk##ssssssssssssssss##wwwwwwwwwwwww##',
  '##################################################',
  '##################################################',
];
/** Höhen dazu, in Viertelschritten (nach 9 geht es mit : und ; weiter: die obersten Stufen des Kerzengartens) */
const HEIGHTS = [
  '88888888888888888888888888888888888888888888888888',
  '88888888888888888888888888888888888888888888888888',
  '88;;;;;;;;;;;;;88888999999999988888888888888888888',
  '88;::::::::::::88888999999999988888888888888888888',
  '88;:9999999999988888888888888888888888844444448888',
  '88;:9888888888888888888888888888888888844444448888',
  '88;:9888888888888888888888888888888888844444448888',
  '88;:9888888888888888888888888888888888844444448888',
  '88;:9888888888888888888888888888888888644444448888',
  '88;:9888888888888888888888888888888888644444448888',
  '88;:9888888888888888888888888888888888844444448888',
  '88;:9888888888888888888888888888888888844444448888',
  '88;:9888888888888888888888888888888888844444448888',
  '88;:9668888888888888888888888888888888886684488888',
  '88;:9448888888888888888888888888888888888884488888',
  '88888448888888888888888888888888888888888884488888',
  '88888448888888888888888888888888888888888884488888',
  '44444444444444444888888888888888844444444444444444',
  '44444444444444444888888888888888844444444444444444',
  '44444444444444444000666666666600044444444444444444',
  '44444444444444444000444444444400044444444444444444',
  '44444444444444444000222222222200044444444444444444',
  '44444444444444444000000000000000044444444444444444',
  '44444444444444444000000000000000044444444444444444',
  '44444444444444444000000000000000044444444444444444',
  '44444444444444444000000000000000024444444444444444',
  '44444444444444444000000000000000024444444444444444',
  '44444444444444444000000000000000044444444444444444',
  '44444444444444444000000000000000044444444444444444',
  '44444444444444442000000000000000044444444444444444',
  '44444444444444442000000000000000044444444444444444',
  '44444444444444444000000000000000044444444444444444',
  '44444444444444444000000000000000044444444444444444',
  '44444444444444444000000000000000044444444444444444',
  '44444444444444444400000000000000444444444444444444',
  '44444444444444444444444222244444444444444444444444',
  '44444444444444444444444444444444444444444444444444',
  '44444444444444444444444444444444444000220000000044',
  '44444444444444444444444444444444444000000000000044',
  '44444444444444444444444444444444444000000000000044',
  '44444444444444444444444444444444444000000000000044',
  '44444444444444444444444444444444444200000000000044',
  '44444444444444444444444444444444444200000111100044',
  '44444444444444444444444444444444444000000111100044',
  '44444444444444444444444444444444444000000111100044',
  '44444444444444444444444444444444444000000111100044',
  '44444444444444444444444444444444444000000000000044',
  '44444444444444444444444444444444444000000000000044',
  '44444444444444444444444444444444444000000000000044',
  '44444444444444444444444444444444444000000000000044',
  '44444444444444444444444444444444444444444444444444',
  '44444444444444444444444444444444444444444444444444',
];
/** Mitte des Altarhofs */
const C = 25,
  CZ = 28;
/** Vorhalle, Mönchsgruft, Archiv, Siederei; Chor, Terrasse und die oberen Höfe */
const MID = 1,
  TOP = 2;

const at = (x: number, z: number): string => MAP[z]?.[x] ?? '#';

// ---------------------------------------------------------------- Böden

/** Pfützen im Altarhof: Mitte und Halbachsen. Sie liegen, wo die Rose sich spiegelt: vor der Freitreppe und beiderseits des Altars */
const PUDDLES: [number, number, number, number][] = [
  [24.6, 32.2, 3.6, 1.5],
  [20.3, 28, 1.7, 1.9],
  [29.6, 27.4, 1.7, 1.7],
  [25.6, 23.9, 3.7, 1],
  [31, 32.4, 1.3, 1.2],
  [18.4, 23.6, 1.3, 1.4],
];
const puddle = (x: number, z: number): boolean => PUDDLES.some(([px, pz, rx, rz]) => ((x - px) / rx) ** 2 + ((z - pz) / rz) ** 2 < 1);
const wet = (x: number, z: number): boolean => {
  const c = at(Math.floor(x), Math.floor(z));
  return c === 'w' || (c === '.' && puddle(x, z));
};
const court = (x: number, z: number): number => {
  const w = (a: number, b: number): number => (puddle(a, b) ? 1 : 0);
  const bits = w(x, z) | (w(x + 1, z) << 1) | (w(x, z + 1) << 2) | (w(x + 1, z + 1) << 3);
  return bits ? T.BH_WET0 + bits : T.BH_FLAG0 + Math.floor(h2(x + 5, z + 11) * 4);
};
/** Platten, dazwischen hier und da ein Grab */
const flags = (x: number, z: number): number => (h2(x * 3 + 7, z * 5 + 1) < 0.13 ? T.BH_GRAVE0 + Math.floor(h2(x, z + 3) * 3) : T.BH_FLAG0 + Math.floor(h2(x + 5, z + 11) * 4));
const plain = (x: number, z: number): number => T.BH_FLAG0 + Math.floor(h2(x + 5, z + 11) * 4);
const earth = (x: number, z: number): number => {
  const r = h2(x + 3, z + 17);
  return T.BH_EARTH0 + (r < 0.16 ? 0 : r < 0.6 ? 1 : 2);
};
const water = (x: number, z: number): number => {
  const r = h2(x + 1, z + 7);
  return r < 0.16 ? T.BH_WATER2 : r < 0.3 ? T.BH_WATER3 : T.BH_WATER;
};
const choir = (x: number, z: number): number => ((x + z) & 1 ? T.BH_CHOIR : T.BH_CHOIR2);

// ---------------------------------------------------------------- Mauern

/** Mauern stehen so hoch über ihrem Sockel */
const WALL_H = 4,
  CHOIR_H = 5,
  FRONT_H = 8.5;
/** In welcher Kammer steht, wer die Mauer (x,z) aus der Richtung (dx,dz) ansieht? Reihe und Spalte, je 0..2 */
const room = (x: number, z: number): string => ((z < 16 ? 0 : z < 36 ? 1 : 2) * 3 + (x < 16 ? 0 : x < 34 ? 1 : 2)).toString();
const skulls = (r: number): number => T.BH_SKULLS0 + (r < 0.2 ? 1 : r < 0.6 ? 0 : 2);
const wall = (level: number) => (x: number, z: number, dx: number, dz: number): number => {
  const r = h2(x * 7 + 3 + level * 13, z * 3 + 5);
  /** laufende Nummer entlang der Wand */
  const n = dx !== 0 ? z : x;
  switch (room(x - dx, z - dz)) {
    case '3': // Mönchsgruft: zwei Nischen, dazwischen ein Pfeiler aus Gebein
      if (level > 1) return T.BH_STONE;
      if (n % 3 !== 2) return T.BH_MOENCH0 + ((n * 5 + (dx !== 0 ? x : z)) % 3) * 2 + (level === 0 ? 1 : 0);
      return level === 0 ? skulls(r) : T.BH_LOCULI2;
    case '5': // Archiv: Regale bis unter die Decke
      return T.BH_REGAL0 + (r < 0.42 ? 0 : r < 0.8 ? 1 : 2);
    case '6': // Siederei
      return level === 1 ? (r < 0.5 ? T.BH_HAKEN : T.BH_STONE) : level === 0 && r < 0.4 ? T.BH_SHINS0 : T.BH_STONE;
    case '7': // Vorhalle
      return level === 0 ? (r < 0.3 ? T.BH_SHINS0 + 1 : T.BH_SHINS0) : level === 1 ? (n % 2 ? T.BH_LOCULI : T.BH_LOCULI2) : T.BH_STONE;
    case '1': // Chor
      return level === 0 ? T.BH_BLIND : level === CHOIR_H - 1 ? T.BH_FRIESF : n % 3 === 0 ? T.BH_LISENE : T.BH_FACE;
    default: // unter freiem Himmel: Schädel, Gräber, Verband, Fries
      return level === 0 ? skulls(r) : level === 1 ? (r < 0.5 ? T.BH_LOCULI : T.BH_LOCULI2) : level === 2 ? T.BH_SHINS0 + (r < 0.4 ? 2 : 0) : T.BH_FRIES;
  }
};
const courses = (h: number): Seg[] => Array.from({ length: h }, (_, k) => ({ y0: k, y1: k + 1, tex: wall(k) }));
/** Schauseite, von unten nach oben; nach innen dieselben Steine */
const front = (h: number): Seg[] =>
  Array.from({ length: Math.ceil(h) }, (_, y) => ({
    y0: y,
    y1: Math.min(h, y + 1),
    tex: (x: number): number => (y >= h - 1.5 && y < h - 0.5 ? T.BH_FRIESF : x === 19 || x === 21 || x === 28 || x === 30 ? T.BH_LISENE : y === 0 || y === 2 || y === 4 ? T.BH_BLIND : T.BH_FACE),
  }));

const arch = (x: number, z: number, _dx: number, dz: number): number => {
  // das Tor zum Altarhof ist vier Zellen breit; aus der Vorhalle liest man die Inschrift
  if (x >= 23 && x <= 26 && z >= 35) return (dz === -1 ? T.BH_INSCR0 : T.BH_PORTAL0) + x - 23;
  // quer zum Gang: auf der Achse x liegen die Hälften nebeneinander, auf z hintereinander
  const same = (a: number, b: number): boolean => at(a, b) === at(x, z);
  return T.BH_ARCH0 + (same(x - 1, z) && dz !== 0 ? 1 : dz === 0 && same(x, z - 1) ? 1 : 0);
};
/** Die Schiene des Gitters läuft quer zum Gang */
const sill = (x: number, z: number): number => (at(x - 1, z) === at(x, z) || at(x + 1, z) === at(x, z) ? T.OSS_SILL_H : T.OSS_SILL_V);
const passage = (top: number, more: Partial<CellType>): CellType => ({
  solid: false,
  height: 0,
  ceil: DOOR_H,
  floorTex: plain,
  ceilTex: T.BH_STONE,
  over: top,
  lintel: [
    { y0: DOOR_H, y1: 3, tex: arch },
    { y0: 3, y1: top, tex: T.BH_STONE },
  ],
  ...more,
});
const portal = (more: Partial<CellType>): CellType => ({
  solid: false,
  height: 0,
  ceil: DOOR_H,
  floorTex: T.BH_CAP,
  ceilTex: T.BH_STONE,
  over: FRONT_H,
  lintel: [{ y0: DOOR_H, y1: 2.5, tex: (x) => T.BH_PORTAL0 + x - 23 }],
  ...more,
});

const block = (h: number, side: CellType['topTex'], top: CellType['topTex'], more: Partial<CellType> = {}): CellType => ({ solid: true, height: h, ceil: 0, segs: [{ y0: 0, y1: h, tex: side! }], topTex: top, ...more });
/** Decke über dem Möbel, je nach Raum: Balken über Archiv und Siederei, sonst Gewölbe */
const ceiling = (x: number, z: number): number => ('5' === room(x, z) || '6' === room(x, z) ? T.BH_BEAMS : T.BH_VAULT);
const stairs = (dx: number, dz: number): CellType => ({ solid: false, height: 0, ceil: 0, floorTex: T.BH_STEP, riserTex: T.BH_RISER, stair: [dx, dz] });
const vaulted = (floorTex: CellType['floorTex'], ceil: number, ceilTex: number): CellType => ({ solid: false, height: 0, ceil, floorTex, ceilTex, over: WALL_H, lintel: [{ y0: ceil, y1: WALL_H, tex: T.BH_STONE }] });
const open = (floorTex: CellType['floorTex'], riserTex: number = T.BH_RETAIN): CellType => ({ solid: false, height: 0, ceil: 0, floorTex, riserTex });

const CELLS: Record<string, CellType> = {
  '#': { solid: true, height: WALL_H, ceil: 0, segs: courses(WALL_H) },
  H: { solid: true, height: CHOIR_H, ceil: 0, segs: courses(CHOIR_H) },
  F: { solid: true, height: FRONT_H, ceil: 0, segs: front(FRONT_H) },
  f: { solid: true, height: 6, ceil: 0, segs: front(6) },
  // hier klafft über dem Sturz die Öffnung, in der die Rose steht
  E: {
    solid: true,
    height: FRONT_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.OSS_JAMB },
      { y0: 1, y1: 2, tex: T.OSS_JAMB },
      { y0: 2, y1: 2.5, tex: T.BH_PORTAL0 },
    ],
  },
  I: {
    solid: true,
    height: WALL_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: (_x, z) => T.BH_HERD + 4 + z - 42 },
      { y0: 1, y1: 2, tex: (_x, z) => T.BH_HERD + z - 42 },
      { y0: 2, y1: WALL_H, tex: T.BH_STONE },
    ],
  },
  O: {
    solid: true,
    height: 6,
    ceil: 0,
    segs: [0, 1, 2, 3, 4, 5].map((y) => ({ y0: y, y1: y + 1, tex: y === 5 ? T.BH_FRIESF : (x: number): number => T.BH_ORGEL + (4 - y) * ORGEL_W + x - 20 })),
  },
  G: passage(WALL_H, { gate: true, floorTex: sill, ceilTex: sill }),
  d: passage(WALL_H, {}),
  V: passage(CHOIR_H, { gate: true, floorTex: sill, ceilTex: sill }),
  y: passage(CHOIR_H, {}),
  Q: portal({ gate: true, floorTex: T.OSS_SILL_H, ceilTex: T.OSS_SILL_H }),
  n: portal({}),
  // ---- Pfeiler und Blöcke
  P: {
    solid: true,
    height: WALL_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.BH_PIER0 },
      { y0: 1, y1: 2, tex: T.BH_PIER0 + 1 },
      { y0: 2, y1: VAULT_H, tex: T.BH_PIER0 + 2 },
      { y0: VAULT_H, y1: WALL_H, tex: T.BH_STONE },
    ],
  },
  // ... und unter den Balken der Siederei
  p: {
    solid: true,
    height: WALL_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.BH_PIER0 },
      { y0: 1, y1: 2, tex: T.BH_PIER0 + 1 },
      { y0: 2, y1: 3, tex: T.BH_SHINS0 },
      { y0: 3, y1: WALL_H, tex: T.BH_STONE },
    ],
  },
  K: {
    solid: true,
    height: 3.5,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.BH_PIER0 },
      { y0: 1, y1: 3, tex: T.BH_PIER0 + 1 },
      { y0: 3, y1: 3.5, tex: T.BH_PIER0 + 2 },
    ],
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
  D: block(2, 0, T.BH_CAP, {
    segs: [
      { y0: 0, y1: 1, tex: T.BH_RETAIN },
      { y0: 1, y1: 2, tex: T.BH_BLIND },
    ],
  }),
  S: block(0.5, T.BH_BOX, T.BH_CAP, { roofTex: ceiling }),
  T: block(0.5, T.BH_TABLE, T.BH_TABLETOP, { roofTex: ceiling }),
  X: block(2, T.BH_REGAL0, T.BH_CAP, { roofTex: ceiling, segs: [0, 1].map((y) => ({ y0: y, y1: y + 1, tex: (x: number, z: number): number => T.BH_REGAL0 + (Math.floor(h2(x * 3 + y, z * 7 + 2) * 2.6) % 3) })) }),
  C: block(0.75, T.BH_POT, T.BH_BREW, { roofTex: ceiling }),
  b: block(0.5, T.BH_BALU, T.BH_CAP),
  q: block(0.5, T.BH_BOX, T.BH_CAP),
  W: block(0.5, T.BH_BOX, T.BH_TABLETOP),
  o: block(0.25, T.BH_TABLE, T.BH_CAP),
  A: block(0.5, T.BH_BOX, T.BH_GRAVE0),
  Y: block(0.25, T.BH_EARTH0, T.BH_EARTH0 + 1),
  R: block(0.5, T.BH_EARTH0 + 1, T.BH_EARTH0),
  Z: block(0.5, T.BH_EARTH0 + 1, T.BH_EARTH0 + 1),
  N: block(0.5, T.BH_BOAT, T.BH_BOATTOP),
  // ---- im Freien
  '.': open(court),
  ':': open(T.BH_RUNE),
  t: open(T.BH_CAP),
  c: open(choir),
  r: open((x) => (x === 24 ? T.BH_RUN_L : T.BH_RUN_R)),
  e: open(T.BH_CAP, T.BH_RISER),
  g: open(earth),
  h: open(earth),
  j: open(earth),
  w: open(water),
  i: open(flags),
  '^': stairs(0, -1),
  v: stairs(0, 1),
  '<': stairs(-1, 0),
  '>': stairs(1, 0),
  // ---- unter Dach
  s: vaulted(flags, VAULT_H, T.BH_VAULT),
  m: vaulted(flags, VAULT_H, T.BH_VAULT),
  a: vaulted(plain, 3, T.BH_BEAMS),
  k: vaulted(plain, 3, T.BH_BEAMS),
};

// ---------------------------------------------------------------- Licht

const dim = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
/** Schein von Kerzen, Glut und Gebräu, die als Requisiten dastehen */
const shine = (x: number, y: number, z: number, radius: number, col: RGB, k: number): LightDef => ({ x, y, z, radius, col: dim(col, k), sprite: '', sx: x, sy: 0, sz: z, phase: x * 1.7 + z });
const CANDLE: RGB = [1, 0.66, 0.28];

/** Kerzengruppen: Ort, Höhe des Bodens und Art (a = eine, b = viele, c = drei) */
const CANDLES: [number, number, number, 'a' | 'b' | 'c'][] = [
  // Kerzengarten: auf den Stufen der Ecke und zwischen den Gräbern
  [2.6, 2.75, 2.7, 'b'],
  [4.6, 2.75, 2.5, 'c'],
  [6.7, 2.75, 2.6, 'b'],
  [9, 2.75, 2.5, 'c'],
  [11.4, 2.75, 2.6, 'b'],
  [13.8, 2.75, 2.5, 'c'],
  [2.5, 2.75, 5, 'c'],
  [2.6, 2.75, 7.4, 'b'],
  [2.5, 2.75, 9.8, 'c'],
  [2.6, 2.75, 12.4, 'b'],
  [3.6, 2.5, 3.7, 'a'],
  [5.6, 2.5, 3.5, 'a'],
  [8, 2.5, 3.6, 'a'],
  [10.4, 2.5, 3.5, 'a'],
  [3.5, 2.5, 6.2, 'a'],
  [3.6, 2.5, 8.6, 'a'],
  [3.5, 2.5, 11.2, 'a'],
  [4.6, 2.25, 4.6, 'c'],
  [7.8, 2, 9.6, 'c'],
  [10.6, 2, 7.4, 'c'],
  [10.4, 2, 9.4, 'a'],
  // Terrasse und Wangen der Freitreppe
  [19.5, 2, 19.5, 'c'],
  [19.5, 2, 21.5, 'b'],
  [30.5, 2, 19.5, 'c'],
  [30.5, 2, 21.5, 'b'],
  [17.6, 2, 17.5, 'b'],
  [32.4, 2, 17.5, 'b'],
  // Chor
  [18.5, 2.5, 4.5, 'c'],
  [18.5, 2.5, 7.4, 'a'],
  [31.5, 2.5, 8.5, 'c'],
  [31.5, 2.5, 11.4, 'a'],
  [20.6, 2.25, 2.6, 'b'],
  [29.4, 2.25, 2.6, 'b'],
  // Vorhalle
  [17.5, 1.5, 42.5, 'c'],
  [32.5, 1.5, 42.5, 'c'],
  [24.2, 1.5, 47.5, 'a'],
  [25.8, 1.5, 47.5, 'a'],
  [21.6, 1, 49.4, 'b'],
  [28.4, 1, 49.4, 'b'],
  // Mönchsgruft
  [2.6, 1, 19.4, 'c'],
  [2.6, 1, 25, 'b'],
  [2.6, 1, 32.4, 'c'],
  [14.4, 1, 20.6, 'c'],
  [14.4, 1, 26, 'b'],
  [8.5, 1, 34.4, 'b'],
  [8.5, 1.5, 22.6, 'a'],
  [8.5, 1.5, 29.4, 'a'],
  // Archiv
  [45.5, 1.5, 25.5, 'c'],
  [41.5, 1, 21.5, 'c'],
  [41.7, 1, 30.4, 'c'],
  [35.6, 1, 33.4, 'b'],
  [47.3, 1, 17.6, 'b'],
  [38.6, 1, 17.6, 'c'],
  // Siederei
  [9.5, 1.5, 46.5, 'a'],
  [13, 1.5, 47.5, 'c'],
  [14.3, 1, 39, 'b'],
  // Insel im Totenwasser
  [41.6, 0.25, 42.7, 'c'],
  [44.4, 0.25, 45.4, 'b'],
];

function lights(): LightDef[] {
  const L: LightDef[] = [];
  /** Fackel samt Gegenstück auf der anderen Seite der Achse */
  const pair = (x: number, z: number, dx: number, dz: number, kind: 'g' | 'o', y: number): void => void L.push(torch(x, z, dx, dz, kind, y), torch(2 * C - x, z, -dx, dz, kind, y));
  const both = (x: number, y: number, z: number, radius: number, col: RGB, k: number): void => void L.push(shine(x, y, z, radius, col, k), shine(2 * C - x, y, z, radius, col, k));
  // Kristall über dem Altar
  L.push({ x: C, y: 1.5, z: CZ, radius: 9, col: VIOLET, sprite: 'crystal', sx: C, sy: 0.72, sz: CZ, phase: 0 });
  // Altarhof: Totenlichter an den Türmen und am Fuß der Schauseite
  pair(21, 25.5, 1, 0, 'g', 0.9);
  pair(21, 30.5, 1, 0, 'g', 0.9);
  pair(21.5, 17, 0, 1, 'g', TOP + 1);
  pair(21.5, 35, 0, -1, 'g', 1.2);
  both(19.5, TOP + 1, 21, 7.5, CANDLE, 1.1);
  both(17.8, TOP + 1, 18, 6, CANDLE, 0.8);
  // Chor: der Leuchter, die Kerzen am Gestühl, das Grün der Pfeifen
  L.push(shine(C, TOP + 3, 6.6, 10, CANDLE, 1.5), shine(C - 3, TOP + 2.2, 3.4, 7, GHOST, 0.8), shine(C + 3, TOP + 2.2, 3.4, 7, GHOST, 0.8));
  both(18.8, TOP + 1.2, 5.4, 5.5, CANDLE, 0.8);
  both(18.8, TOP + 1.2, 12, 5.5, CANDLE, 0.7);
  // Kerzengarten
  for (const [x, z] of [
    [3.6, 3.6],
    [8.4, 3.8],
    [12.6, 3.6],
    [3.6, 8.4],
    [3.6, 12.4],
  ]) {
    L.push(shine(x, TOP + 1.5, z, 6.5, CANDLE, 1.05));
  }
  L.push(shine(9.5, TOP + 3, 8.6, 9, CANDLE, 1.2));
  // Riesengrab: kaltes Licht aus der Grube
  L.push(shine(42.5, MID + 1.6, 6.8, 7, GHOST, 0.45), shine(42.5, MID + 1, 11.4, 5.5, GHOST, 0.3), torch(35, 11.5, 1, 0, 'g', TOP + 1), torch(48, 5.5, -1, 0, 'g', TOP + 1));
  // Vorhalle
  pair(21.6, 37, 0, 1, 'o', MID + 0.95);
  pair(21, 40.5, 1, 0, 'o', MID + 0.95);
  pair(20.5, 45, 0, -1, 'o', MID + 0.95);
  both(18, MID + 1, 42.5, 5.5, CANDLE, 0.8);
  both(21.6, MID + 0.9, 48.8, 5.5, CANDLE, 0.8);
  // Mönchsgruft
  for (const [x, z] of [
    [3.2, 19.4],
    [3.4, 25],
    [3.2, 32],
    [13.8, 20.6],
    [13.8, 26],
    [8.5, 33.8],
    [8.5, 24.6],
    [8.5, 30.6],
  ]) {
    L.push(shine(x, MID + 1.3, z, 6.6, CANDLE, x === 8.5 && z < 33 ? 0.65 : 1.1));
  }
  L.push(torch(10, 20.5, -1, 0, 'g', MID + 0.95), torch(7, 31.5, 1, 0, 'g', MID + 0.95));
  // Archiv
  for (const [x, z] of [
    [45.4, 25.5],
    [41.5, 21.4],
    [41.7, 30.2],
    [36, 33],
    [47, 18],
    [38.6, 18],
    [38.4, 25.5],
  ]) {
    L.push(shine(x, MID + 1.3, z, 6, x === 38.4 ? GHOST : CANDLE, 0.95));
  }
  // Siederei: das Feuer und zweimal grünes Gebräu
  L.push(shine(3.2, MID + 1, 44, 11, AMBER, 2), shine(6.4, MID + 1.7, 44, 8, [0.3, 1, 0.55], 1.3), shine(5.5, MID + 1.4, 47.4, 5, [0.3, 1, 0.55], 0.8));
  L.push(shine(13, MID + 1.3, 47, 7, CANDLE, 0.95), shine(13.6, MID + 1.3, 39.4, 7, CANDLE, 0.95), torch(9.5, 42, 0, -1, 'o', MID + 0.95));
  // Totenwasser
  L.push(shine(43.5, 1.6, 44, 7, CANDLE, 0.9), shine(37.4, 1.8, 46.2, 6, [0.3, 1, 0.6], 1), shine(38, 0.8, 40.4, 5, CANDLE, 0.6), shine(45.6, 0.8, 47.6, 5, CANDLE, 0.6), torch(41.5, 37, 0, 1, 'g', MID + 0.7), torch(48, 41.5, -1, 0, 'g', MID + 0.7));
  return L;
}

/** Festes Licht: was durch die Rose fällt, Mondlicht auf Schauseite, Riese und Wasser, der Schein der Orgel */
function fixed(): FixedLight[] {
  const L: FixedLight[] = [];
  const spot = (x: number, y: number, z: number, dx: number, dy: number, dz: number, cone: number, radius: number, col: RGB, k: number): void => {
    const l = Math.hypot(dx, dy, dz);
    L.push({ x, y, z, radius, col: dim(col, k), dir: [dx / l, dy / l, dz / l], cone });
  };
  const MOON: RGB = [0.62, 0.86, 0.78];
  // die Rose wirft ihr Licht über Terrasse und Freitreppe
  spot(C, TOP + 5.5, 16.9, 0, -0.75, 1, 0.62, 17, [0.32, 1, 0.66], 1.5);
  for (const s of [-1, 1]) {
    spot(C + s * 8, TOP + 9, 27, -s * 0.25, -0.35, -1, 0.7, 20, MOON, 1.5);
    spot(C + s * 5.5, TOP + 0.3, 18.6, 0, 1, -0.7, 0.85, 11, CANDLE, 1.3);
    // im Chor strahlt es von den Pfeifen auf die Rückwand und den Boden
    spot(C + s * 3, TOP + 0.6, 4.4, 0, 0.9, -1, 0.9, 9, CANDLE, 1.3);
  }
  spot(42.5, TOP + 7, 14, 0, -0.8, -1, 0.7, 18, MOON, 1.4);
  spot(40, 8, 48, 0.1, -1, -0.5, 0.8, 14, MOON, 0.8);
  spot(9, TOP + 8, 13, 0, -1, -0.5, 0.8, 14, MOON, 0.7);
  spot(C, 9, 33, 0, -1, -0.3, 0.75, 14, MOON, 0.8);
  return L;
}

// ---------------------------------------------------------------- Kulisse

/** Richtungen für Bilder an der Wand (PropDef.face): wohin sie schauen */
const SOUTH: [number, number] = [1, 0],
  NORTH: [number, number] = [-1, 0],
  EAST: [number, number] = [0, -1];
/** Größe eines Sprites in Schritten: 32 Pixel sind einer */
const px = (n: number): number => n / 32;
/** Die Rose: Mitte über dem Portal */
const ROSE = { x: C, y: TOP + 5.5, z: 16.72, w: 6 };

function props(): PropDef[] {
  const P: PropDef[] = [];
  const put = (sprite: string, x: number, y: number, z: number, w: number, more: Partial<PropDef> = {}): void => void P.push({ sprite, x, y, z, w: px(w), ...more });
  const panel = (sprite: string, x: number, y: number, z: number, w: number, face: [number, number], more: Partial<PropDef> = {}): void => void P.push({ sprite, x, y, z, w: px(w), face, ...more });
  const far = { far: true };
  // was dicht an seinem eigenen Licht steht, dämpft die Tönung – sonst bliche es aus
  const burn = (phase: number, rate = 7): Partial<PropDef> => ({ frames: 3, rate, phase, tint: [0.68, 0.63, 0.57] });
  const dull: Partial<PropDef> = { tint: [0.66, 0.62, 0.56] };
  const boil = (phase: number): Partial<PropDef> => ({ frames: 4, rate: 5, phase });

  // ---- Schauseite
  panel('bh_rose', ROSE.x, ROSE.y - 3, ROSE.z, 192, SOUTH, far);
  panel('bh_giebel', C, TOP + FRONT_H, 16.6, 384, SOUTH, far);
  for (const x of [17.6, 32.4]) put('bh_fiale', x, TOP + 6, 16.4, 36, far);

  for (const [x, y, z, k] of CANDLES) put('bh_licht' + k, x, y, z, k === 'a' ? 22 : 58, burn(x * 3.1 + z));

  // ---- Chor: zwei Gurtbögen stehen noch, am ersten hängt der Leuchter
  panel('bh_gurt0', C, TOP + 3.5, 6.5, 320, SOUTH, far);
  panel('bh_gurt1', C, TOP + 3.5, 11.5, 320, SOUTH, far);
  put('bh_leuchter', C, TOP + 6.1, 6.5, 132, { hang: true, ...burn(0), ...far, tint: [0.74, 0.7, 0.64] });
  put('bh_haufen0', 21.4, TOP, 13.4, 50);
  put('bh_haufen1', 30.4, TOP, 13.6, 50);
  put('bh_haufen0', 18, TOP, 9.4, 50);

  // ---- Altarhof: Pyramiden in den Nischen neben der Treppe, Kreuze, Gebein
  for (const x of [17.9, 32.1]) put('bh_pyramide', x, 0, 21, 76, burn(x));
  for (const [k, x, z] of [
    [2, 17.7, 25],
    [0, 32.3, 29.2],
    [1, 32.2, 31.2],
    [0, 17.8, 32.3],
  ]) {
    put('bh_grab' + k, x, 0, z, 34);
  }
  put('bh_haufen1', 19.2, 0, 33.4, 50);
  put('bh_haufen0', 30.6, 0, 33.5, 50);

  // ---- Kerzengarten
  put('bh_baum', 9.5, TOP + 0.02, 8.55, 176, { ...burn(1, 5), ...far });
  for (const [k, x, z] of [
    [0, 6, 6.6],
    [1, 12.4, 7],
    [2, 7.4, 11.8],
    [1, 10.6, 12.6],
    [0, 13.6, 11.6],
    [2, 13.4, 5],
    [1, 3.6, 14.2],
  ]) {
    put('bh_grab' + k, x, z > 14 ? TOP + 0.25 : TOP, z, 34, dull);
  }
  for (const [x, z] of [
    [12.5, 5.5],
    [6.5, 10.5],
  ]) {
    put('bh_lichtb', x, TOP + 0.5, z, 58, burn(x));
  }

  // ---- Riesengrab: Rippe hinter Rippe, dazwischen das Rückgrat
  for (const [k, z] of [
    [0, 6.7],
    [1, 7.8],
    [0, 10],
    [2, 11.1],
    [0, 12.2],
  ]) {
    panel('bh_rippe' + k, 42.5, MID - 0.1, z, 256, SOUTH, far);
  }
  for (let k = 0; k < 6; k++) put('bh_wirbel', 42.5, MID - 0.12, 6.9 + k * 1.05, 56);
  for (const [k, x, z] of [
    [0, 36.4, 7.6],
    [2, 47.3, 3],
    [1, 37, 2.6],
    [0, 46.8, 12],
    [1, 36, 13.8],
    [2, 38.4, 2.5],
  ]) {
    put('bh_grab' + k, x, TOP, z, 34);
  }
  for (const [x, z] of [
    [36.5, 4.5],
    [36.5, 12.5],
  ]) {
    put('bh_haufen1', x, TOP + 0.5, z, 50);
  }

  // ---- Vorhalle: Pyramiden auf den Kisten, Girlanden zwischen den Pfeilern
  for (const s of [-1, 1]) {
    const m = (x: number): number => C + s * (C - x);
    put('bh_pyramide', m(19), MID + 0.5, 48.4, 76, burn(s));
    panel('bh_girlande4', m(20.5), MID + VAULT_H - 0.02, 43, 128, EAST, { hang: true });
    panel('bh_girlande4', C + s * 2, MID + VAULT_H - 0.02, 45.5, 128, SOUTH, { hang: true });
    put('bh_haufen0', m(18), MID, 38.2, 50);
  }

  // ---- Mönchsgruft
  for (const x of [8.5]) for (const z of [20.5, 25.5, 31.5]) panel('bh_girlande3', x, MID + VAULT_H - 0.02, z, 96, SOUTH, { hang: true, ...dull });
  for (const [k, x, z] of [
    [0, 12.6, 33.6],
    [1, 4.2, 28.9],
    [0, 13.4, 18],
  ]) {
    put('bh_haufen' + k, x, MID, z, 50);
  }

  // ---- Siederei
  put('bh_kessel', 6, MID + 0.58, 44, 88, boil(0));
  put('bh_topf', 5.5, MID + 0.6, 47.5, 44, boil(1));
  P.push({ sprite: '', x: 6, y: MID + 1.4, z: 44, w: 0, emit: 'steam' }, { sprite: '', x: 5.5, y: MID + 1.2, z: 47.5, w: 0, emit: 'steam' });
  for (const [k, x, z] of [
    [0, 9.4, 39.4],
    [1, 11.6, 42.6],
    [0, 3.4, 40.6],
    [1, 8.6, 48],
    [0, 12.4, 45.2],
  ]) {
    put('bh_haken' + k, x, MID + 3, z, 38, { hang: true, ...dull });
  }
  put('bh_haufen1', 3.6, MID, 41, 50);
  put('bh_haufen0', 3.4, MID, 47.6, 50);
  put('bh_haufen1', 12.6, MID, 40, 50);

  // ---- Totenwasser: der Nachen, treibende Lichter, Grabsteine auf der Insel
  put('bh_bug', 37.6, 0.1, 46.5, 48, burn(0));
  for (const [x, z] of [
    [37.4, 39.6],
    [40.7, 40.4],
    [38.6, 43.6],
    [45.8, 42.4],
    [47.4, 46.6],
    [42.6, 47.4],
    [45.8, 47.6],
    [40.4, 48.6],
    [36.4, 45],
    [43.4, 38.6],
    [47.2, 38.2],
  ]) {
    put('bh_treiblicht', x, -0.05, z, 20, burn(x * 2.3));
  }
  for (const [k, x, y, z] of [
    [1, 43.5, 0.75, 43.5],
    [0, 46.5, 0.5, 39.5],
    [2, 36.5, 0.5, 48.5],
    [1, 45.5, 0.5, 48.5],
  ]) {
    put('bh_grab' + k, x, y, z, 34);
  }
  P.push({ sprite: '', x: 41, y: 0, z: 39.6, w: 0, emit: 'mist' }, { sprite: '', x: 46, y: 0, z: 46.6, w: 0, emit: 'mist' }, { sprite: '', x: 38.6, y: 0, z: 48, w: 0, emit: 'mist' });
  P.push({ sprite: '', x: 41.4, y: MID, z: 9.2, w: 0, emit: 'mist' }, { sprite: '', x: 43.6, y: MID, z: 12, w: 0, emit: 'mist' });
  return P;
}

/** Schädel, die einem nachsehen: Ort, Höhe und Blick in Ruhe (Winkel; -π/2 = Nord) */
const N = -Math.PI / 2,
  S = Math.PI / 2,
  W = Math.PI,
  O = 0;
const GAZERS: NonNullable<ArenaDef['gazers']> = [
  // der Riese in seiner Grube
  { x: 42.5, y: MID + 0.1, z: 5.2, yaw: S, h: 3.5, giant: true },
  // Archiv: vorn auf den Regalen und auf dem Pult
  { x: 37.8, y: MID + 2, z: 20, yaw: O },
  { x: 40.2, y: MID + 2, z: 22.6, yaw: W },
  { x: 43.5, y: MID + 2, z: 20.8, yaw: S },
  { x: 40.5, y: MID + 2, z: 28.2, yaw: N },
  { x: 43.8, y: MID + 2, z: 31.4, yaw: O },
  { x: 37.5, y: MID + 2, z: 31.2, yaw: N },
  { x: 45.5, y: MID + 0.5, z: 26.5, yaw: W },
  // Vorhalle
  { x: 24.5, y: MID + 0.5, z: 47.2, yaw: W },
  { x: 25.5, y: MID + 0.5, z: 47.2, yaw: O },
  // Mönchsgruft
  { x: 8.5, y: MID + 0.5, z: 23.4, yaw: S },
  { x: 8.5, y: MID + 0.5, z: 28.6, yaw: N },
  { x: 3.5, y: MID + 0.5, z: 25.6, yaw: O },
  // Altarhof: auf der Brüstung
  { x: 18.5, y: TOP + 0.5, z: 18.5, yaw: S },
  { x: 31.5, y: TOP + 0.5, z: 18.5, yaw: S },
  // Siederei
  { x: 7.5, y: MID + 0.5, z: 39.5, yaw: S },
  // Kerzengarten, Chor, Totenwasser
  { x: 12.5, y: TOP + 0.5, z: 12.5, yaw: W },
  { x: 18.5, y: TOP + 0.5, z: 13.5, yaw: O },
  { x: 31.5, y: TOP + 0.5, z: 13.5, yaw: W },
  { x: 47.5, y: TOP + 0.5, z: 8.5, yaw: W },
  { x: 46.5, y: 0.5, z: 45.5, yaw: W },
  { x: 40.5, y: 0.45, z: 46.5, yaw: O },
];

export const BEINHAUS: ArenaDef = {
  id: 'beinhaus',
  name: 'DAS BEINHAUS',
  where: 'IM BEINHAUS',
  fein: true,
  unlockWave: UNLOCK_WAVE,
  cells: CELLS,
  map: MAP,
  heights: HEIGHTS,
  lintelTex: T.BH_FRIES,
  rimTex: T.BH_RETAIN,
  capTex: T.BH_CAP,
  flanks: true,
  stacked: true,
  // in der Vorhalle: durch das Tor geht der Blick über den Altar die Freitreppe hinauf zur Rose, durch die der Mond scheint
  start: { x: C, z: 39.4, yaw: -Math.PI / 2 },
  altar: { x: C, z: CZ },
  tip: 'DIE ROSE ZEIGT DIE GITTER - JEDE WELLE FALLEN ANDERE',
  tipCol: [0.6, 1, 0.8],
  spawnPath: 34,
  lightBudget: 40,
  gatesDown: [2, 3, 4],
  wet,
  gazers: GAZERS,
  organ: {
    x: C,
    y: TOP + 0.4,
    z: 2.7,
    pipes: [
      [C, TOP + 1.9, 2.1],
      [C - 2.2, TOP + 1.8, 2.1],
      [C + 2.2, TOP + 1.8, 2.1],
      [C - 4, TOP + 1.9, 2.1],
      [C + 4, TOP + 1.9, 2.1],
    ],
    rose: ROSE,
  },
  // Spiegel, mit Bedacht: der polierte Boden des Chors, das Totenwasser – und im Altarhof nur die Pfützen
  mirrors: [
    { y: TOP, x0: 16, z0: 0, x1: 34, z1: 16, k: 0.95, sky: true },
    { y: 0, x0: 34, z0: 36, x1: 49, z1: 51, k: 0.95, sky: true },
    { y: 0, x0: 16, z0: 16, x1: 34, z1: 37, k: 0.95, sky: true },
  ],
  mix: { skull: 1.3, wraith: 1.3, revenant: 1.4 },
  musicKey: 2,
  boss: 'DER GEBEINFÜRST',
  bossKind: 'bone',
  // blankes Gebein in engen Gängen: hier blendet es schneller als anderswo
  flare: 0.8,
  theme: {
    fog: [0.02, 0.048, 0.044],
    fogDensity: 0.036,
    ambient: [0.1, 0.13, 0.12],
    moonDir: [0.42, 0.78, 0.46],
    moonCol: [0.13, 0.18, 0.16],
    glow: [0, 0, 0],
    // Totennacht: grünschwarzer Himmel, fahles Polarlicht, ein beinbleicher Mond
    sky: {
      top: [0.006, 0.02, 0.022],
      horizon: [0.05, 0.2, 0.15],
      auroraA: [0.25, 1.0, 0.55],
      auroraB: [0.75, 0.95, 0.4],
      moon: [0.9, 0.88, 0.7],
      moonDark: [0.6, 0.58, 0.42],
      halo: [0.3, 0.42, 0.26],
      ridge: [0.01, 0.03, 0.028],
    },
  },
  lights,
  fixed,
  props,
};
