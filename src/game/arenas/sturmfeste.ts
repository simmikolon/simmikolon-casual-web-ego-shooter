// Arena 5: die Sturmfeste.
import { UNLOCK_WAVE } from '../data/waves';
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { ArenaDef, LightDef } from '../arena-def';
import { type CellType, LINTEL, type Seg, WATER_DEPTH, h2 } from '../arena';
import { AMBER, AQUA, VIOLET, mirror, torch } from './common';

// ---------------------------------------------------------------- Arena 5

/** Mauern der Feste sind vier Einheiten hoch, Kasematten und Arkaden zwei, Hallen und das Tor drei */
const FORT_H = 4;
const CASE_H = 2;
const HALL_H = 3;
/** Schwefelgelb: Wicklungen der Blitzableiter, Male der Blitze */
const VOLT: RGB = [1.0, 0.88, 0.3];

/**
 * Die Sturmfeste: eine verfallene Festung auf der Klippe, über die ein Gewitter zieht –
 * spiegelgleich zu beiden Seiten der Mittelachse, in drei Stufen den Fels hinauf. Unten im Süden
 * die Vorburg, ein weites, aufgeweichtes Feld mit Lachen und Mauerresten; durch das Torhaus oder
 * die Bresche daneben geht es hinauf in den Burghof mit dem Altar; über die Freitreppen weiter auf
 * die Seeterrasse, hinter deren Zinnen die See liegt. Im Westen und Osten liegen unter Dach die
 * Arkaden und dahinter das Gewirr der Kasematten: Gänge, eine Waffenkammer, ein Lichthof.
 * Unter freiem Himmel regnet es, und dort schlagen die Blitze ein – nur die Blitzableiter fangen
 * sie ab. Hier steht nur die Westhälfte; die Osthälfte ist ihr Spiegelbild.
 *
 * Kartenzeichen:
 *   # Mauer          Z Zinne          _ Bordstein an der Klippe      W Brüstung    M Trümmer
 *   I Blitzableiter  O Turmstumpf     P Pfeiler der Arkade           Q Pfeiler der Halle   B Altar
 *   . Hofpflaster    : Runenring      t Terrasse      g Vorburg      ~ Wasser      V Wehr
 *   , Arkade         a Kasematte      c Kammer, Durchgang            y Lichthof
 *   k Halle auf der Terrasse          G Torhaus, Wachstube           K Treppe im Tor
 *   ^ Treppe, steigt nach Norden      n dasselbe in der Kasematte
 */
const STURM_MAP = mirror([
  '#' + 'Z__'.repeat(9) + 'Z_',
  '#ttttttttttttttttttttttttttttt',
  '#tttQkkQkkQttttttttttttttttttt',
  '#tttkkkkkkkttttttttttttttttttt',
  '#tttkkkkkkkttttttItttttttttttt',
  '#tttQkkQkkQttttttttttttttt~~~~',
  '#ttttttttttttttttttttttttt~~~~',
  '#tttttttttttMMtttttttttttt~~~~',
  '#tttttttttttttttttttttttttt~~~',
  '#nn###########WWWWWWttttWWWWVV',
  '#nn########,,P......^^^^...~~~',
  '#aa########,,,......^^^^...~~~',
  '#aaaaaaaaaa,,,..............~~',
  '#aaaaaaaaaa,,P................',
  '#aa###cc###,,,........OO......',
  '#aa#ccccc##,,,........OO......',
  '#aacccccc##,,P................',
  '#aacccccc##,,,..M.............',
  '#aa#ccccc##,,,..M..........:::',
  '#aa########,,P.............:..',
  '#aaaaaaaaaa,,,....I........:.B',
  '#aaaaaaaaaa,,,.............:.B',
  '#aa########,,P.............:..',
  '#aa#yyyyy##,,,..M..........:::',
  '#aacyyMyy##,,,..M.............',
  '#aacyyyyy##,,P................',
  '#aa#yyyyy##,,,........OO......',
  '#aa###cc###,,,........OO......',
  '#aaaaaaaaaa,,P..~~............',
  '#aaaaaaaaaa,,,.~~~~...........',
  '#aa########,,,..~~~...........',
  '#aa########,,P................',
  '#aa################...######GG',
  '#aa################...######GG',
  '#aa################^^^######GG',
  '#nn################ggg######KK',
  '#gggg,,,,,,,,,,ggggggggggggggg',
  '#ggggP,,P,,P,,Pggggggggggggggg',
  '#ggggggggggggggggggggggggggggg',
  '#gggggg~~~gggggggggMMggggggggg',
  '#ggggg~~~~~ggggggggggggggggggg',
  '#gggggg~~~~gggggggggggggggg~~~',
  '#gggggggggggggggIggggggggg~~~~',
  '#gggggggggggggggggggggggggg~~~',
  '#GGGGG#ggggggggggggg~~~ggggggg',
  '#GGGGGGgggggMgggggg~~~~~gggggg',
  '#GGGGGGgggggMggggggg~~~~gggggg',
  '#GGGGGGggggggggggggggggggggggg',
  '#GGGGGGggggggggggggggggggggggg',
  '#GGGGG#ggggggggggggggggggggggg',
  '##############################',
]);

/** Höhen dazu, in Viertelschritten: Vorburg 0, Burghof und Kasematten 2, Seeterrasse 6 */
const STURM_HEIGHTS = mirror([
  ...Array<string>(9).fill('6'.repeat(30)),
  '644' + '6'.repeat(27),
  '2'.repeat(20) + '4444' + '2'.repeat(6),
  ...Array<string>(23).fill('2'.repeat(30)),
  '2'.repeat(19) + '000' + '2'.repeat(8),
  '200' + '2'.repeat(16) + '000' + '2'.repeat(6) + '00',
  ...Array<string>(15).fill('0'.repeat(30)),
]);

const sturmAt = (x: number, z: number): string => STURM_MAP[z]?.[x] ?? '#';
/** Was man vom Hof, von der Terrasse oder aus Arkade und Halle sieht: dorthin zeigt die Feste ihre Quader */
const FORT_SHOWY = '.t:g~V^y,kGK';
const fortFront = (x: number, z: number): boolean => FORT_SHOWY.includes(sturmAt(x + 1, z)) || FORT_SHOWY.includes(sturmAt(x - 1, z)) || FORT_SHOWY.includes(sturmAt(x, z + 1)) || FORT_SHOWY.includes(sturmAt(x, z - 1));

const fortBase = (x: number, z: number): number => {
  const r = h2(x * 3 + 1, z * 5 + 2);
  if (!fortFront(x, z)) return r < 0.14 ? T.FORT_RING : T.FORT_BRICK;
  return r < 0.07 ? T.FORT_BANNER : r < 0.42 ? T.FORT_WALL2 : T.FORT_WALL;
};
const fortMid = (x: number, z: number): number => {
  if (!fortFront(x, z)) return T.FORT_BRICK;
  const r = h2(x * 7 + 3, z * 3 + 5);
  return r < 0.17 ? T.FORT_SLIT : r < 0.5 ? T.FORT_WALL2 : T.FORT_WALL;
};
const fortHigh = (x: number, z: number): number => (h2(x * 5 + 9, z * 11 + 1) < 0.5 ? T.FORT_WALL : T.FORT_WALL2);
const courtFloor = (x: number, z: number): number => {
  const r = h2(x + 5, z + 13);
  return r < 0.5 ? T.FORT_FLOOR : r < 0.8 ? T.FORT_FLOOR2 : T.FORT_FLOOR3;
};
const mudFloor = (x: number, z: number): number => {
  const r = h2(x + 11, z + 7);
  return r < 0.5 ? T.FORT_MUD : r < 0.8 ? T.FORT_MUD2 : T.FORT_MUD3;
};
const slabFloor = (x: number, z: number): number => (h2(x + 2, z + 19) < 0.65 ? T.FORT_SLAB : T.FORT_SLAB2);
const caseFloor = (x: number, z: number): number => (h2(x + 23, z + 3) < 0.7 ? T.FORT_CASE : T.FORT_CASE2);

/** Über Arkade, Kammer und Kasematte geht die Mauer weiter bis zum Zinnenkranz ... */
const OVER_CASE: Seg[] = [
  { y0: CASE_H, y1: CASE_H + LINTEL, tex: T.FORT_TRIM },
  { y0: CASE_H + LINTEL, y1: 3, tex: T.FORT_WALL2 },
  { y0: 3, y1: FORT_H, tex: T.FORT_TOP },
];
/** ... und über Tor und Wachstube */
const OVER_HALL: Seg[] = [{ y0: HALL_H, y1: FORT_H, tex: T.FORT_TOP }];

const STURM_CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: FORT_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: fortBase },
      { y0: 1, y1: 2, tex: fortMid },
      { y0: 2, y1: 3, tex: fortHigh },
      { y0: 3, y1: FORT_H, tex: T.FORT_TOP },
    ],
  },
  Z: {
    solid: true,
    height: 1.5,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.FORT_WALL },
      { y0: 1, y1: 1.5, tex: T.FORT_TRIM },
    ],
  },
  _: { solid: true, height: 0.25, ceil: 0, segs: [{ y0: 0, y1: 0.25, tex: T.FORT_LOW }] },
  W: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.FORT_LOW }] },
  M: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.FORT_LOW }] },
  I: {
    solid: true,
    height: FORT_H,
    ceil: 0,
    rod: true,
    segs: [
      { y0: 0, y1: 1, tex: T.FORT_ROD },
      { y0: 1, y1: 2, tex: T.FORT_ROD2 },
      { y0: 2, y1: 3, tex: T.FORT_ROD2 },
      { y0: 3, y1: FORT_H, tex: T.FORT_ROD3 },
    ],
  },
  O: {
    solid: true,
    height: 2,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.FORT_STUMP },
      { y0: 1, y1: 2, tex: T.FORT_STUMP2 },
    ],
  },
  P: {
    solid: true,
    height: FORT_H,
    ceil: 0,
    segs: [{ y0: 0, y1: 1, tex: T.FORT_PILLAR }, { y0: 1, y1: CASE_H, tex: T.FORT_PILLAR_TOP }, ...OVER_CASE],
  },
  Q: {
    solid: true,
    height: HALL_H + LINTEL,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.FORT_PILLAR },
      { y0: 1, y1: 2, tex: T.FORT_PILLAR },
      { y0: 2, y1: HALL_H, tex: T.FORT_PILLAR_TOP },
      { y0: HALL_H, y1: HALL_H + LINTEL, tex: T.FORT_TRIM },
    ],
  },
  B: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.ALTAR }], topTex: T.ALTARTOP },
  '.': { solid: false, height: 0, ceil: 0, floorTex: courtFloor },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.FORT_RUNE },
  t: { solid: false, height: 0, ceil: 0, floorTex: slabFloor },
  g: { solid: false, height: 0, ceil: 0, floorTex: mudFloor },
  '~': { solid: false, height: 0, ceil: 0, floorTex: T.WATER, water: true },
  V: { solid: false, height: 0, ceil: 0, floorTex: T.WATER, water: true, riserTex: T.WATERFALL },
  y: { solid: false, height: 0, ceil: 0, floorTex: courtFloor, shade: 0.55 },
  ',': { solid: false, height: 0, ceil: CASE_H, floorTex: slabFloor, ceilTex: T.FORT_VAULT, lintel: OVER_CASE },
  a: { solid: false, height: 0, ceil: CASE_H, floorTex: caseFloor, ceilTex: T.FORT_VAULT, shade: -0.45, lintel: OVER_CASE },
  c: { solid: false, height: 0, ceil: CASE_H, floorTex: caseFloor, ceilTex: T.FORT_VAULT, shade: -0.7, lintel: OVER_CASE },
  k: { solid: false, height: 0, ceil: HALL_H, floorTex: caseFloor, ceilTex: T.FORT_VAULT },
  G: { solid: false, height: 0, ceil: HALL_H, floorTex: caseFloor, ceilTex: T.FORT_VAULT, lintel: OVER_HALL },
  K: { solid: false, height: 0, ceil: HALL_H, floorTex: T.STEP, ceilTex: T.FORT_VAULT, stair: [0, -1], lintel: OVER_HALL },
  '^': { solid: false, height: 0, ceil: 0, floorTex: T.STEP, stair: [0, -1] },
  n: { solid: false, height: 0, ceil: CASE_H, floorTex: T.STEP, ceilTex: T.FORT_VAULT, stair: [0, -1], shade: -0.45, lintel: OVER_CASE },
};

export const STURMFESTE: ArenaDef = {
  id: 'sturmfeste',
  name: 'DIE STURMFESTE',
  where: 'IN DER STURMFESTE',
  unlockWave: UNLOCK_WAVE,
  cells: STURM_CELLS,
  map: STURM_MAP,
  heights: STURM_HEIGHTS,
  lintelTex: T.FORT_TRIM,
  rimTex: T.LEDGE,
  bankTex: T.WATERRIM,
  capTex: T.FORT_CAP,
  glowReach: 2.2,
  storm: true,
  // in der Vorburg, vor der großen Lache: der Blick geht durch das Tor hinauf in den Burghof
  start: { x: 30, z: 47.5, yaw: -Math.PI / 2 },
  altar: { x: 30, z: 21 },
  tip: 'BLITZE TREFFEN NUR UNTER FREIEM HIMMEL - AUCH DIE BRUT',
  tipCol: [1, 0.92, 0.45],
  spawnPath: 40,
  mix: { skull: 1.2, leaper: 1.15, bat: 1.2 },
  musicKey: -2,
  boss: 'DER STURMFÜRST',
  bossKind: 'storm',
  bossTint: [1, 0.93, 0.6],
  falls: [{ x: 30, z: 10, y: 0.5 - WATER_DEPTH, dx: 0, dz: 1, w: 4 }],
  theme: {
    fog: [0.035, 0.042, 0.075],
    fogDensity: 0.028,
    ambient: [0.17, 0.178, 0.265],
    moonDir: [0.3, 0.84, 0.45],
    moonCol: [0.2, 0.22, 0.35],
    // Lachen und Becken werfen nur einen matten Schimmer
    glow: [0.04, 0.09, 0.13],
    // Gewitternacht: der Himmel ist zugezogen, der Mond nur ein fahler Fleck hinter den Wolken;
    // auroraA/B sind hier die Wolken – ihr Dunkel und ihr Rand, wo das Wetterleuchten sie fasst
    sky: {
      top: [0.012, 0.016, 0.04],
      horizon: [0.14, 0.17, 0.3],
      auroraA: [0.04, 0.047, 0.09],
      auroraB: [0.62, 0.6, 0.95],
      moon: [0.6, 0.64, 0.8],
      moonDark: [0.36, 0.4, 0.56],
      halo: [0.16, 0.2, 0.34],
      ridge: [0.012, 0.016, 0.034],
    },
    storm: { cover: 1, flash: 0, dir: 0 },
  },
  lights: (a) => {
    const L: LightDef[] = [];
    const W = a.w;
    const C = W / 2;
    /** Fackel samt Spiegelbild in der Osthälfte; die Höhe zählt ab dem Boden davor */
    const pair = (x: number, z: number, dx: number, dz: number, kind: 'o' | 'v', y = 0.82): void => {
      const g = a.baseAt(x + dx * 0.5, z + dz * 0.5);
      L.push(torch(x, z, dx, dz, kind, g + y));
      L.push(torch(W - x, z, -dx, dz, kind, g + y));
    };
    /** Sturmlaterne unter einer Decke, samt Spiegelbild */
    const lantern = (x: number, z: number, ceil: number): void => {
      const g = a.baseAt(x, z);
      for (const lx of [x, W - x]) {
        L.push({ x: lx, y: g + ceil - 0.7, z, radius: 6.2, col: [AMBER[0] * 0.95, AMBER[1] * 0.95, AMBER[2] * 0.95], sprite: 'lantern', sx: lx, sy: g + ceil - 14 / 32, sz: z, phase: lx + z });
      }
    };
    // Kristall über dem Altar
    L.push({ x: C, y: 2.5, z: 21, radius: 10, col: VIOLET, sprite: 'crystal', sx: C, sy: 1.72, sz: 21, phase: 0 });
    // der Sturz vom Regenbecken der Terrasse in den Hof
    L.push({ x: C, y: 1.3, z: 10.7, radius: 6.5, col: [AQUA[0] * 0.7, AQUA[1] * 0.7, AQUA[2] * 0.7], sprite: '', sx: C, sy: 0, sz: 10.7, phase: 1 });
    // Blitzableiter: ihre Wicklung glimmt, an der Spitze sitzt die Fangstange
    for (const r of a.rods) {
      L.push({ x: r.x, y: r.top - 1.4, z: r.z, radius: 5.5, col: [VOLT[0] * 0.55, VOLT[1] * 0.55, VOLT[2] * 0.55], sprite: 'rod', sx: r.x, sy: r.top, sz: r.z, phase: r.x * 1.7 + r.z });
    }
    // Seeterrasse: Elmsfeuer an Turm und Mauer, eine Laterne unter jeder Halle
    pair(1, 4.5, 1, 0, 'v');
    pair(8.5, 9, 0, -1, 'v');
    lantern(7.5, 3.5, HALL_H);
    // Burghof: Elmsfeuer an den Turmstümpfen und am Torhaus
    pair(24, 15, 1, 0, 'v', 1.0);
    pair(24, 27, 1, 0, 'v', 1.0);
    pair(25.5, 32, 0, -1, 'v', 1.0);
    // Arkaden: Laternen unter der Decke
    lantern(12, 11.5, CASE_H);
    lantern(12, 20.5, CASE_H);
    lantern(12, 30, CASE_H);
    // Kasematten: warme Fackeln an den Kreuzungen, in der Waffenkammer, am Lichthof
    pair(1, 16.5, 1, 0, 'o');
    pair(1, 25.5, 1, 0, 'o');
    pair(6.5, 12, 0, 1, 'o');
    pair(5, 20, 0, 1, 'o');
    pair(4.5, 28, 0, 1, 'o');
    pair(9, 16.5, -1, 0, 'o');
    pair(1, 33, 1, 0, 'o');
    // Vorburg: Elmsfeuer am Torhaus und an der Ringmauer, Laternen unter Schleppdach und in der Wachstube
    pair(26.5, 36, 0, 1, 'v', 1.0);
    pair(1, 40.5, 1, 0, 'v');
    pair(14.5, 50, 0, -1, 'v');
    pair(24.5, 50, 0, -1, 'v');
    lantern(9.5, 36.5, CASE_H);
    lantern(3.5, 46.5, HALL_H);
    return L;
  },
};
