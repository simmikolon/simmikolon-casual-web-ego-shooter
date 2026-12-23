// Arena 4: die Stufenstadt.
import { UNLOCK_WAVE } from '../data/waves';
import { T } from '../../art/tiles/ids';
import type { ArenaDef, LightDef } from '../arena-def';
import { type CellType, LINTEL, type Seg, WATER_DEPTH, h2 } from '../arena';
import { AMBER, AQUA, VIOLET, mirror, torch } from './common';

// ---------------------------------------------------------------- Arena 4

/** Häuser der Stadt sind vier Einheiten hoch, Laubengänge und Torbögen zwei */
const TOWN_H = 4;
const ARC_H = 2;
/** Himmelslicht in den Gassen: zwischen den Häusern kommt vom Mond kaum etwas an */
const ALLEY = -0.6;

/**
 * Die Stufenstadt: eine Stadt am Hang, spiegelgleich zu beiden Seiten des Kanals. Oben im Norden
 * die Terrasse mit dem großen Wasserfall und seinem Becken; über ein Wehr stürzt das Wasser auf
 * den Marktplatz hinab, fließt um die Altarinsel und weiter durch die Gracht der Unterstadt zum
 * Abfluss. Zwei Freitreppen führen vom Platz auf die Terrasse, Stufen in die erhöhten Laubengänge
 * im Westen und Osten – und dahinter, zwischen den Häusern, liegt das Gewirr der finsteren Gassen.
 * Hier steht nur die Westhälfte; die Osthälfte ist ihr Spiegelbild.
 *
 * Kartenzeichen:
 *   # Haus          X Stadtmauer     F Wasserfall    D Abfluss       P Pfeiler des Laubengangs
 *   O Obelisk       W Brüstung       M niedrige Mauer (Deckung)      B Altar
 *   . Pflaster      t Platten        : Runenring     , Laubengang    = Brücke
 *   ~ Wasser        V Wehr (Wasser, das über die Kante stürzt)       q Kai   u Gracht
 *   a Gasse         c Gasse unter einem Torbogen     y Hinterhof
 *   ^ < > Treppe, steigt nach Norden / Westen / Osten                N dasselbe im Laubengang
 *   n w e Treppe in der Gasse
 */
const STADT_MAP = mirror([
  'XXXXXXXXXXXXXXXXXXXXXXXFFF',
  '#aa######ttttttttttt~~~~~~',
  '#aa##yy##ttttttttOtt~~~~~~',
  '#aa##yy##ttttttttttt~~~~~~',
  '#aaaaaacctttttttttttt~~~~~',
  '#aaaaaacctttttttttttttttt~',
  '#aa######tttttttttttttttt=',
  '#aa######tttttttttttttttt~',
  '#aa######ttWWWOttttOWWWWtV',
  '#nn######NNP...^^^^......~',
  '#aa######,,,...^^^^......~',
  '#aa##yy##,,,.............~',
  '#aa##yy##,,P.............=',
  '#aaaaaacc,,,<............=',
  '#aaaaaacc,,,<............~',
  '#aa##aa##,,P...OO........~',
  '#aa##aa##,,,...OO.....~~~~',
  '#cc##aa##,,,.........~~~~~',
  '#cc##aa##,,P.....M..~~~ttt',
  '#aa##aa##,,,.....M..~~t:::',
  '#aa##aa##,,P........~~t:tt',
  '#aaaaaacc,,,<.......=>t:tB',
  '#aaaaaacc,,,<.......=>t:tB',
  '#aa#aa###,,P........~~t:tt',
  '#aa#aa###,,,.....M..~~t:::',
  '#cc#aa###,,,.....M..~~~ttt',
  '#cc#yyyy#,,P.........~~~~~',
  '#aa###aa#,,,...OO.....~~~~',
  '#aa###aa#,,P...OO........~',
  '#aaaaaacc,,,<............~',
  '#aaaaaacc,,,<............=',
  '#aa##yy##,,P.............=',
  '#aa##yy##,,,.............~',
  '#aa######,,,.............~',
  '#nn######NNP.............~',
  '#aa######cc#####cc#####qqu',
  '#aa######cc#####cc#####qqu',
  '#aaaaaaaaaaaaaaaaaaaaaaqq=',
  '#aaaaaaaaaaaaaaaaaaaaaaqq=',
  '#aa###aa#######aa######qqu',
  '#aa###aa###yyywaa######qqu',
  '#aa###aa###yyywaa######qqu',
  '#aa###aa#######aa######qqu',
  '#aaaaaaaaaaaaaaaaaaaaaaqq=',
  '#aaaaaaaaaaaaaaaaaaaaaaqq=',
  '#######################qqu',
  '#########################D',
]);

/** Höhen dazu, in Viertelschritten: Unterstadt und Platz 0, Laubengänge, Westgassen und Altarinsel 2, Terrasse 4 */
const STADT_HEIGHTS = mirror([
  '44444444444444444444444444',
  '44444444444444444444444444',
  '44444444444444444444444444',
  '44444444444444444444444444',
  '44444444444444444444444444',
  '44444444444444444444444444',
  '44444444444444444444444444',
  '44444444444444444444444444',
  '44444444444444444444444444',
  '22222222222200022220000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000222',
  '22222222222200000000002222',
  '22222222222200000000002222',
  '22222222222200000000002222',
  '22222222222200000000002222',
  '22222222222200000000002222',
  '22222222222200000000002222',
  '22222222222200000000000222',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
  '00000000000222000000000000',
  '00000000000222000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
]);

const stadtAt = (x: number, z: number): string => STADT_MAP[z]?.[x] ?? '#';
/** Was im Licht liegt: Platz, Terrasse, Laubengang, Höfe und Gracht – dorthin zeigen die Häuser ihre Schauseite */
const SHOWY = '.t:~V=<>^,Nyqu';
const front = (x: number, z: number): boolean => SHOWY.includes(stadtAt(x + 1, z)) || SHOWY.includes(stadtAt(x - 1, z)) || SHOWY.includes(stadtAt(x, z + 1)) || SHOWY.includes(stadtAt(x, z - 1));

const houseBase = (x: number, z: number): number => {
  const r = h2(x * 3 + 1, z * 5 + 2);
  if (!front(x, z)) return r < 0.07 ? T.TOWN_DOOR : T.ALLEY_WALL;
  return r < 0.17 ? T.TOWN_DOOR : r < 0.42 ? T.TOWN_BLOCKS : T.TOWN_STONE;
};
const houseMid = (x: number, z: number): number => {
  const r = h2(x * 7 + 3, z * 3 + 5);
  if (!front(x, z)) return r < 0.1 ? T.TOWN_WINDOW : r < 0.26 ? T.TOWN_SHUTTER : T.ALLEY_WALL;
  return r < 0.34 ? T.TOWN_WINDOW : r < 0.56 ? T.TOWN_SHUTTER : T.TOWN_FRAME;
};
const houseTop = (x: number, z: number): number => {
  const r = h2(x * 5 + 9, z * 11 + 1);
  return r < (front(x, z) ? 0.26 : 0.09) ? T.TOWN_WINDOW : r < 0.42 ? T.TOWN_SHUTTER : T.TOWN_FRAME;
};
export const cobble = (x: number, z: number): number => {
  const r = h2(x + 3, z + 17);
  return r < 0.55 ? T.COBBLE : r < 0.85 ? T.COBBLE2 : T.COBBLE3;
};
export const flags = (x: number, z: number): number => (h2(x + 9, z + 4) < 0.7 ? T.FLAGS : T.FLAGS2);
export const lane = (x: number, z: number): number => (h2(x + 21, z + 2) < 0.62 ? T.ALLEY_FLOOR : T.ALLEY_FLOOR2);

/** Über einem Torbogen geht das Haus weiter */
const ARCH: Seg[] = [
  { y0: ARC_H, y1: 3, tex: T.TOWN_FRAME },
  { y0: 3, y1: TOWN_H, tex: T.TOWN_ROOF },
];

const STADT_CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: TOWN_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: houseBase },
      { y0: 1, y1: 2, tex: houseMid },
      { y0: 2, y1: 3, tex: houseTop },
      { y0: 3, y1: TOWN_H, tex: T.TOWN_ROOF },
    ],
  },
  X: {
    solid: true,
    height: TOWN_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.TOWN_BLOCKS },
      { y0: 1, y1: 2, tex: T.TOWN_STONE },
      { y0: 2, y1: 3, tex: T.TOWN_BLOCKS },
      { y0: 3, y1: TOWN_H, tex: T.TOWN_TRIM },
    ],
  },
  F: {
    solid: true,
    height: TOWN_H,
    ceil: 0,
    footTex: T.WATERFALL,
    segs: [
      { y0: 0, y1: 1, tex: T.WATERFALL },
      { y0: 1, y1: 2, tex: T.WATERFALL },
      { y0: 2, y1: 3, tex: T.WATERFALL },
      { y0: 3, y1: TOWN_H, tex: T.WATERMOUTH },
    ],
  },
  D: {
    solid: true,
    height: TOWN_H,
    ceil: 0,
    footTex: T.DRAIN,
    segs: [
      { y0: 0, y1: 1, tex: T.DRAIN },
      { y0: 1, y1: 2, tex: T.ALLEY_WALL },
      { y0: 2, y1: 3, tex: T.TOWN_FRAME },
      { y0: 3, y1: TOWN_H, tex: T.TOWN_ROOF },
    ],
  },
  P: {
    solid: true,
    height: ARC_H + LINTEL,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.TOWN_PILLAR },
      { y0: 1, y1: ARC_H, tex: T.TOWN_PILLAR_TOP },
      { y0: ARC_H, y1: ARC_H + LINTEL, tex: T.TOWN_TRIM },
    ],
  },
  O: {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.TOWN_OBELISK },
      { y0: 1, y1: 2, tex: T.TOWN_OBELISK2 },
      { y0: 2, y1: 3, tex: T.TOWN_TRIM },
    ],
  },
  W: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.TOWN_LOW }] },
  M: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.TOWN_LOW }] },
  B: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.ALTAR }], topTex: T.ALTARTOP },
  '.': { solid: false, height: 0, ceil: 0, floorTex: cobble },
  t: { solid: false, height: 0, ceil: 0, floorTex: flags },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.TOWN_RUNE },
  ',': { solid: false, height: 0, ceil: ARC_H, floorTex: flags },
  '=': { solid: false, height: 0, ceil: 0, floorTex: T.BRIDGE, riserTex: T.BRIDGE },
  '~': { solid: false, height: 0, ceil: 0, floorTex: T.WATER, water: true },
  V: { solid: false, height: 0, ceil: 0, floorTex: T.WATER, water: true, riserTex: T.WATERFALL },
  u: { solid: false, height: 0, ceil: 0, floorTex: T.WATER, water: true, shade: 0.4 },
  q: { solid: false, height: 0, ceil: 0, floorTex: flags, shade: 0.4 },
  a: { solid: false, height: 0, ceil: 0, floorTex: lane, shade: ALLEY },
  c: { solid: false, height: 0, ceil: ARC_H, floorTex: lane, shade: -0.85, lintel: ARCH },
  y: { solid: false, height: 0, ceil: 0, floorTex: cobble, shade: 0.15 },
  '^': { solid: false, height: 0, ceil: 0, floorTex: T.STEP, stair: [0, -1] },
  '<': { solid: false, height: 0, ceil: 0, floorTex: T.STEP, stair: [-1, 0] },
  '>': { solid: false, height: 0, ceil: 0, floorTex: T.STEP, stair: [1, 0] },
  N: { solid: false, height: 0, ceil: ARC_H, floorTex: T.STEP, stair: [0, -1] },
  n: { solid: false, height: 0, ceil: 0, floorTex: T.STEP, stair: [0, -1], shade: ALLEY },
  w: { solid: false, height: 0, ceil: 0, floorTex: T.STEP, stair: [-1, 0], shade: ALLEY },
  e: { solid: false, height: 0, ceil: 0, floorTex: T.STEP, stair: [1, 0], shade: ALLEY },
};

export const STUFENSTADT: ArenaDef = {
  id: 'stufenstadt',
  name: 'DIE STUFENSTADT',
  where: 'IN DER STUFENSTADT',
  unlockWave: UNLOCK_WAVE,
  cells: STADT_CELLS,
  map: STADT_MAP,
  heights: STADT_HEIGHTS,
  lintelTex: T.TOWN_TRIM,
  rimTex: T.LEDGE,
  bankTex: T.WATERRIM,
  capTex: T.TOWN_CAP,
  glowReach: 2.6,
  // auf der Brücke über den Südkanal: der Blick geht über die Altarinsel hinauf zum Wasserfall
  start: { x: 26, z: 31, yaw: -Math.PI / 2 },
  altar: { x: 26, z: 22 },
  tip: 'WASSER BREMST - DIE MONSTER MEHR ALS DICH',
  tipCol: [0.5, 0.92, 1],
  spawnPath: 36,
  mix: { spitter: 1.25, skull: 1.2 },
  musicKey: 5,
  boss: 'DER FLUTFÜRST',
  bossKind: 'tide',
  bossTint: [0.74, 0.9, 1],
  falls: [
    { x: 26, z: 1, y: 0.8, dx: 0, dz: 1, w: 6 },
    { x: 26, z: 9, y: -WATER_DEPTH, dx: 0, dz: 1, w: 2 },
  ],
  theme: {
    fog: [0.03, 0.05, 0.1],
    fogDensity: 0.027,
    ambient: [0.16, 0.17, 0.25],
    moonDir: [0.42, 0.78, 0.46],
    moonCol: [0.24, 0.3, 0.42],
    // das Wasser wirft einen fahlen Schimmer auf Ufer und Kaimauern
    glow: [0.05, 0.17, 0.2],
    // helle Mondnacht: tiefblauer Zenit, türkis glimmender Horizont, ein großer weißer Mond
    sky: {
      top: [0.02, 0.035, 0.11],
      horizon: [0.14, 0.3, 0.42],
      auroraA: [0.2, 0.92, 0.8],
      auroraB: [0.45, 0.6, 1.0],
      moon: [0.95, 0.97, 1.0],
      moonDark: [0.6, 0.7, 0.86],
      halo: [0.3, 0.44, 0.66],
      ridge: [0.018, 0.03, 0.06],
    },
  },
  lights: (a) => {
    const L: LightDef[] = [];
    const W = a.w;
    /** Fackel samt Spiegelbild in der Osthälfte; die Höhe zählt ab dem Boden davor */
    const pair = (x: number, z: number, dx: number, dz: number, kind: 'm' | 'c' | 'o' | 'g', y = 0.82): void => {
      const g = a.baseAt(x + dx * 0.5, z + dz * 0.5);
      L.push(torch(x, z, dx, dz, kind, g + y));
      L.push(torch(W - x, z, -dx, dz, kind, g + y));
    };
    /** Laterne unter der Decke eines Laubengangs, samt Spiegelbild */
    const lantern = (x: number, z: number): void => {
      const g = a.baseAt(x, z);
      for (const lx of [x, W - x]) {
        L.push({ x: lx, y: g + 1.3, z, radius: 6, col: [AMBER[0] * 0.95, AMBER[1] * 0.95, AMBER[2] * 0.95], sprite: 'lantern', sx: lx, sy: g + ARC_H - 14 / 32, sz: z, phase: lx + z });
      }
    };
    /** unsichtbare Lichtquelle: der Schein von stürzendem Wasser */
    const shine = (x: number, y: number, z: number, radius: number, k: number): void => {
      L.push({ x, y, z, radius, col: [AQUA[0] * k, AQUA[1] * k, AQUA[2] * k], sprite: '', sx: x, sy: 0, sz: z, phase: x + z });
    };
    const C = W / 2;
    // Kristall über dem Altar
    L.push({ x: C, y: 2.0, z: 22, radius: 10, col: VIOLET, sprite: 'crystal', sx: C, sy: 1.22, sz: 22, phase: 0 });
    // der große Fall, das Wehr und der Abfluss
    shine(C, 2.7, 1.9, 10.5, 1.25);
    shine(C, 0.7, 9.8, 6.5, 0.9);
    shine(C, 0.7, 45.1, 5.5, 0.6);
    // Terrasse: kalte Flammen an den Obelisken der Freitreppen und am Becken, warme an den Häusern
    pair(15, 8.5, 1, 0, 'c', 1.0);
    pair(19, 8.5, -1, 0, 'c', 1.0);
    pair(17.5, 3, 0, 1, 'm', 1.0);
    pair(9, 2.5, 1, 0, 'o');
    // Platz: die vier Obelisken, dem Becken zugewandt
    pair(17, 16, 1, 0, 'm', 1.0);
    pair(17, 28, 1, 0, 'm', 1.0);
    // Laubengänge: Laternen unter der Decke
    lantern(10, 11.5);
    lantern(10, 21.9);
    lantern(10, 32.5);
    // Westgassen: Fackeln an den Kreuzungen und in den Höfen
    pair(1, 6.5, 1, 0, 'o');
    pair(1, 13.5, 1, 0, 'o');
    pair(1, 22, 1, 0, 'o');
    pair(1, 30, 1, 0, 'o');
    pair(6, 2, 0, 1, 'g');
    pair(6, 11, 0, 1, 'g');
    pair(5, 18, 1, 0, 'o');
    pair(7, 26, 0, 1, 'g');
    pair(6, 33, 0, -1, 'g');
    // Unterstadt: zwei Gassen, der erhöhte Hof und die Gracht
    pair(5.5, 37, 0, 1, 'o');
    pair(20.5, 37, 0, 1, 'o');
    pair(4.5, 45, 0, -1, 'o');
    pair(19.5, 45, 0, -1, 'o');
    pair(12.5, 40, 0, 1, 'g');
    pair(23, 40.5, 1, 0, 'c');
    return L;
  },
};
