// Arena 5: die Sturmfeste.
import { UNLOCK_WAVE } from '../data/waves';
import { GISCHT, sturmSprites } from '../../art/sturm';
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { ArenaDef, FixedLight, LightDef, PropDef } from '../arena-def';
import { type Arena, type CellType, LINTEL, type Seg, WATER_DEPTH, h2 } from '../arena';
import { AMBER, AQUA, GHOST, VIOLET, torch } from './common';

/** Mauern der Feste sind vier Einheiten hoch, Kerker und Arkaden zwei, Hallen und das Tor drei */
const FORT_H = 4;
const CASE_H = 2;
const HALL_H = 3;
/** So hoch steht die Bordwand über dem Strand, so hoch ist der Laderaum */
const HULL_H = 3.25;
const HOLD_H = 2;
/** Schwefelgelb: Wicklungen der Blitzableiter, Male der Blitze */
const VOLT: RGB = [1.0, 0.88, 0.3];

/**
 * Die Sturmfeste: eine verfallene Seefestung, über die ein Gewitter zieht. In der Mitte liegt der Burghof, eine weite freie
 * Fläche um den Altar; alles, was eng ist, liegt an seinen Rändern:
 *
 *   Norden   zwei Freitreppen und der Überlauf des Regenbeckens führen auf die Seeterrasse; dort steht der Leuchtturm, der
 *            noch brennt, dahinter kommt nur noch die See. An ihren Enden die Wetterhalle und die alte Batterie.
 *   Westen   hinter der Arkade der Kerker: Folterkammer, Zisterne, Zellen – und die Blitzkammer, ein offener Schacht, in dem
 *            sie Gefangene an den Blitzableiter ketteten.
 *   Osten    der Sturm hat ein Schiff über die Klippe geworfen: es liegt quer durch die Mauer, der Bug im Hof, das Heck in
 *            der Wrackbucht. Man geht durch den Laderaum hindurch. Über der Bucht läuft der Wehrgang zur Terrasse hinauf.
 *   Süden    durch das Torhaus oder eine der beiden Breschen hinab aufs Galgenfeld mit Wachstube und Kapellenruine.
 *
 * Kerker, Wehrgang und Terrasse, Galgenfeld und Hof hängen so zusammen, dass von jeder Seite ein Rundweg zurückführt.
 * Unter freiem Himmel regnet es, und dort schlagen die Blitze ein – nur die Blitzableiter fangen sie ab.
 *
 * Kartenzeichen:
 *   # Mauer          Z Zinne          _ Bordstein an der Klippe      b Brüstung    s Sockel eines Standbilds
 *   U Seeturm        T Torturm        L l Leuchtturm: Fuß und Schaft M Trümmer
 *   I Blitzableiter  O Turmstumpf     P Pfeiler der Arkade           Q Pfeiler der Wetterhalle      B Altar
 *   . Hofpflaster    : Runenring      t Terrasse      w Wehrgang      g Erde und Strand
 *   ~ Wasser         V Überlauf       q Zisterne       , Arkade         a Kerkergang  c Kammer      y Blitzkammer
 *   k Wetterhalle    G Torhaus, Wachstube             K Treppe im Tor
 *   ^ Treppe, steigt nach Norden      n dasselbe im Kerker           < steigt nach Westen
 *   H Bordwand       h Laderaum       u Ladung         d Steg
 *   r R Mauern der Kapelle, niedrig und hoch           f ihr Boden
 */
const MAP = [
  '#_Z___Z___Z___Z___Z___Z___Z___Z___Z___Z___Z___Z___Z___Z___Z___Z___Z___ZZ',
  '#tttttttttttttttttttttttttttttttttLLLLttttttttttttttttttttttttttttttttt_',
  '#ttQkkkQkkkQtttMtttttttttttttttttLllllLtttttttttMttttttttttttttMMtttttt_',
  '#ttkkkkkkkkkttMMtttttttttttttttttLllllLtttttttttMMttttttttttttttMtttttt_',
  '#ttkkkkkkkkktttttttttttttttttttttLllllLttttttttttttttttttttttttttttttttZ',
  '#ttkkkkkkkkktttttttttttttttttttttLllllLttttttttttttttIttttttttttttttttt_',
  '#ttQkkkQkkkQtttttttMMtttttItttttttLLLLttttttttttttttttttMMMtttttttttttt_',
  '#ttttttttttttttttttMttttttttttttttttttttttttttttttttttttttMtttttttttttt_',
  '#ttttttttttttttMMttttttttttttttttt~~~~tttttttttttttttttttttttttttttttttZ',
  '#tttttttttttttttttttttttttttttttt~~~~~~tttttttttttttttttttttttttttttttt_',
  '#tttttttttttttUUUbbbbbstttttttsbsVVVVVVsbstttttttsbbbbbUUUttttttttttttt_',
  '##nn##########UUU......^^^^^^^..~~~~~~~~..^^^^^^^......UUU##########www_',
  '##nn###cccccc#UUU......^^^^^^^..~~~~~~~~..^^^^^^^......UUU##########wwwZ',
  '##nn###cccccc#,,,......^^^^^^^..~~~~~~~~..^^^^^^^......,,,#ggggg~~~~www_',
  '#aaa###cccccca,,,................~~~~~~................,,,#ggggg~~~~www_',
  '#aaaaaacccccca,,P......................................P,,#gg~~~~~~~www_',
  '#aaaaaacccccc#,,,......................................,,,<ggddddd~~wwwZ',
  '#aa###########,,,..M...................................,,,<ggddddd~~www_',
  '#aa#######aaaa,,P.MM.............................OO....P,,#gg~~~dd~~www_',
  '#aaaaaaaaaaaaa,,,................................OO....,,,#gg~~~dd~~www_',
  '#aaaaaaaaa####,,,.............................M........,,,#gg~~~dd~~wwwZ',
  '#aa###aa######,,P......................................P,,#gggggdd~~www_',
  '#aaaa#aaccccc#,,,......I...............................,,,#gggg~~~~~www_',
  '#aaaa#aaccqqc#,,,......................................MMM#ggggg~~~~www_',
  '##aa##aa#cqqcc,,P......................................HHHHHHhhHHHHHwwwZ',
  '##yyyyy##cqqcc,,,................::::::.............HHHhhhhhhhhhhhhHwww_',
  '#yyyyyyy#cccc#,,,.......~........:....:...........HHHhhhhhhuhhhhhhhHwww_',
  '#yyyyyyy######,,P.....~~~~~......:.BB.:..........HHHHhhhhhhhhhhhhhhHwww_',
  '#yyyIyyyaaaaaa,,,....~~~~~~~.....:.BB.:...........HHHhhhhhhhhhhhuuhHwwwZ',
  '#yyyyyyyaaaaaa,,,......~~~.......:....:.............HhhhhhhhhhhhhhhHwww_',
  '#yyyyyyy#aa###,,P................::::::................HHHHHHHHhhHHHwww_',
  '##yyyyy##aa###,,,...OO.................................MMM#gggggggggwww_',
  '##aa#####aa###,,,...OO.................................,,,#ggg~~~~~gwwwZ',
  '#aaaaaaaaaa###,,P......................................,,,#ggg~~~~~~www_',
  '#aaaaaaaaaa###,,,......................................P,,#gg~~~~~~~www_',
  '#aa##aa##aa###,,,........................~~~~~..I......,,,<ggg~~~~~gwww_',
  '#aa#cccc#aa###,,P........MM..............~~~~~.........,,,<ggggg~~gg^^^#',
  '#aa#cccc#aa###,,,.........M..............~~~~~.........P,,#ggggggggg^^^#',
  '#aa#ccccaaaaaa,,,......................................,,,#ggggggggg^^^#',
  '#aa#ccccaaaaaa,,,......................................,,,#ggggggggg^^^#',
  '#aa#################...#######TTTGGGGGGTTT#######...#######gg#######ggg#',
  '#aa#################...#######TTTGGGGGGTTT#######...#######gg#######ggg#',
  '#aa#################...#######TTTGGGGGGTTT#######...#######gg#######ggg#',
  '#nn#################^^^#######TTTKKKKKKTTT#######^^^#######gg#######ggg#',
  '#gggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggg#',
  '#gggggggggggMMgggggggggggggggggggggggggggggggggggggggggMggggggggggggggg#',
  '#ggggggggggggMgggggggggggggggggg~~~~~~~~gggggggggggggggMMMggggggggggggg#',
  '####GG####gggMMMMgggggggggggggg~~~~~~~~~~gggggggggggggggggggrrrrffrrMMrr',
  '#GGGGGGGG#ggggggMgggggggggggggg~~~~~~~~~~gggggggggggggggggggrffffffffff#',
  '#GGGGGGGG#gggggggggggggggggIgggggggggggggggggIggggggggggggggMffffffffff#',
  '#GGGGGGGGGggggggggggggggggggggggggggggggggggggggggggMMggggggRffffffffff#',
  '#GGGGGGGGGggggggggMMggggggggggggggggggggggggggggggggMgggggggfffffffffff#',
  '#GGGGGGGG#ggggMggggMgggggggggggggggggggggggggggg~gggggggggggfffffffffff#',
  '#GGGGGGGG#ggMMMggggg~~~~~ggggggggggggggggggggg~~~~~ggggMMMggRffffffffff#',
  '#GGGGGGGG#ggggggggg~~~~~~~gggggggggggggggggggg~~~~~gggggggggrffffffffff#',
  '#GGGGGGGG#gggggggggg~~~~~gggggggggggggggggggggggggggggggggggMffffffffff#',
  '########################################################################',
];

const at = (x: number, z: number): string => MAP[z]?.[x] ?? '#';
/** Ab hier (nach Norden) liegt die Seeterrasse, ab hier (nach Süden) das Galgenfeld, ab hier (nach Osten) Bucht und Wehrgang */
const RIM = 10;
const FIELD = 43;
const BAY = 58;
const WALK = 68;
/** Mitte von Hof, Altar und Leuchtturm */
const C = 36;
/** Bodenhöhen: Hof und Kerker, Terrasse */
const YARD = 0.5;
const UP = 2;

/** Höhe einer Zelle in Viertelschritten: Terrasse und Wehrgang 8, Hof und Kerker 2, Laderaum 1, Bucht und Galgenfeld 0 */
const heightAt = (c: string, x: number, z: number): number => {
  if (c === 'U' || c === 'T') return 2;
  if (c === 'H') return 0;
  if (c === 'h' || c === 'u') return 1;
  if (z <= RIM) return 8;
  if (x >= WALK) {
    // der Wehrgang und seine Treppe hinab in die Bucht
    if (c === '^') return 6 - (z - 36) * 2;
    if (c === '#') return 2;
    if (z < 36) return 8;
    return 0;
  }
  if (z <= RIM + 3 && (c === '^' || c === 'n')) return 6 - (z - RIM - 1) * 2;
  if (c === '#' && z < FIELD + 1) return 2;
  if (z >= FIELD || x >= BAY) return 0;
  if ('gd~'.includes(c) && z >= 40) return 0;
  return 2;
};
const HEIGHTS = MAP.map((row, z) => [...row].map((c, x) => heightAt(c, x, z)).join(''));

// ---------------------------------------------------------------- Böden

/** Wo das Regenwasser steht: Mitte und Halbmesser je Pfütze. Mit Bedacht gesetzt – dort, wo es etwas zu spiegeln gibt. */
const PUDDLES: [number, number, number, number][] = [
  // vor dem Altar, wo man beginnt: Kristall, Überlauf, Leuchtturm
  [35.7, 34.2, 3.5, 1.9],
  [31.6, 31.8, 1.8, 1.1],
  // hinter dem Altar bis zum Becken unter dem Überlauf
  [36.8, 20.4, 3.2, 2.1],
  // am Fuß der Freitreppen und vor den Arkaden
  [27.4, 16.4, 2.6, 1.3],
  [45.6, 16, 2.2, 1.2],
  [19.6, 23.6, 1.7, 2.4],
  [44.6, 26, 2.7, 1.6],
  [30.2, 37.4, 2.2, 1.2],
  // auf der Terrasse: rings um den Leuchtturm und vor Wetterhalle und Batterie
  [30.4, 5.4, 1.7, 2],
  [41.2, 4.6, 1.6, 2.2],
  [14.6, 5.6, 1.9, 1.3],
  [56.4, 3.6, 2.4, 1.2],
];
const puddle = (x: number, z: number): boolean => PUDDLES.some(([px, pz, rx, rz]) => ((x - px) / rx) ** 2 + ((z - pz) / rz) ** 2 < 1);
const wetCorner = (x: number, z: number): number => (puddle(x, z) ? 1 : 0);
/** Ringe zieht nur, wer im Wasser steht */
const wet = (x: number, z: number): boolean => {
  const c = at(Math.floor(x), Math.floor(z));
  return c === '~' || ('.tw'.includes(c) && puddle(x, z));
};
const pave = (x: number, z: number): number => {
  const bits = wetCorner(x, z) | (wetCorner(x + 1, z) << 1) | (wetCorner(x, z + 1) << 2) | (wetCorner(x + 1, z + 1) << 3);
  return bits ? T.SF_WET0 + bits : T.SF_PAVE0 + Math.floor(h2(x + 5, z + 13) * 5);
};
/** Erde auf dem Galgenfeld, Kies und Tang in der Bucht */
const ground = (x: number, z: number): number => {
  const r = h2(x + 11, z + 7);
  if (x >= BAY && z < 44) return r < 0.62 ? T.SF_SAND : T.SF_SAND2;
  return r < 0.5 ? T.FORT_MUD : r < 0.8 ? T.FORT_MUD2 : T.FORT_MUD3;
};
const caseFloor = (x: number, z: number): number => (h2(x + 23, z + 3) < 0.7 ? T.FORT_CASE : T.FORT_CASE2);
const deckFloor = (x: number, z: number): number => (h2(x + 7, z + 41) < 0.8 ? T.SF_DECK : T.SF_DECK2);

// ---------------------------------------------------------------- Mauern

/** Wer die Mauer sieht, entscheidet, wie sie aussieht: im Kerker schwarzer Bruchstein, sonst nasse Quader */
const GAOL = 'acnG';
const fortBase = (x: number, z: number, dx: number, dz: number): number => {
  const r = h2(x * 3 + 1 + dx, z * 5 + 2 + dz);
  if (GAOL.includes(at(x - dx, z - dz))) return r < 0.13 ? T.FORT_RING : r < 0.24 ? T.SF_TALLY : T.FORT_BRICK;
  return r < 0.1 ? T.SF_NICHE : r < 0.45 ? T.FORT_WALL2 : T.FORT_WALL;
};
const fortMid = (x: number, z: number, dx: number, dz: number): number => {
  const r = h2(x * 7 + 3 + dx, z * 3 + 5 + dz);
  if (GAOL.includes(at(x - dx, z - dz))) return r < 0.09 ? T.SF_BARRED : T.FORT_BRICK;
  return r < 0.1 ? T.SF_LIT : r < 0.26 ? T.FORT_SLIT : r < 0.55 ? T.FORT_WALL2 : T.FORT_WALL;
};
const fortHigh = (x: number, z: number): number => (h2(x * 5 + 9, z * 11 + 1) < 0.5 ? T.FORT_WALL : T.FORT_WALL2);

/** Über der Arkade läuft ein Wehrgang mit Zwillingsluken, hinter manchen steht noch Licht */
const lit = (x: number, z: number): boolean => h2(x * 5 + 9, z * 11 + 1) < 0.3;
const OVER_CASE: Seg[] = [
  { y0: CASE_H, y1: CASE_H + LINTEL, tex: T.FORT_TRIM },
  { y0: CASE_H + LINTEL, y1: 3, tex: (x, z) => (lit(x, z) ? T.SF_STOREY_LIT : T.SF_STOREY) },
  { y0: 3, y1: FORT_H, tex: T.FORT_TOP },
];
/** ... über Tor und Wachstube, und über der Wetterhalle */
const OVER_HALL: Seg[] = [{ y0: HALL_H, y1: FORT_H, tex: T.FORT_TOP }];
/** Bordwand über den Lecks; die Zahlen zählen ab dem Boden des Laderaums */
const OVER_HOLD: Seg[] = [
  { y0: HOLD_H, y1: HULL_H - 0.5, tex: T.SF_HULL3 },
  { y0: HULL_H - 0.5, y1: HULL_H - 0.25, tex: T.SF_HULL1 },
];
const OVER_SHELTER: Seg[] = [{ y0: HALL_H, y1: HALL_H + LINTEL, tex: T.FORT_TRIM }];

/** Turm aus Einheiten: unten Quader, dann im Wechsel, was `mid` nennt, oben der Kranz */
const tower = (h: number, mid: (x: number, z: number, y: number) => number, top: number): Seg[] =>
  Array.from({ length: Math.ceil(h) }, (_, y) => ({ y0: y, y1: Math.min(h, y + 1), tex: (x: number, z: number) => (y >= h - 1 ? top : mid(x, z, y)) }));
const fortTower = (x: number, z: number, y: number): number => {
  const r = h2(x * 3 + y * 17, z * 7 + y * 5);
  return y > 1 && r < 0.2 ? T.FORT_SLIT : y > 2 && r < 0.34 ? T.SF_LIT : r < 0.65 ? T.FORT_WALL2 : T.FORT_WALL;
};
/** Der Leuchtturm: Eckquader, geteerte Streifen, in der Mitte jeder Seite übereinander die Fenster der Treppe */
const LIGHT_H = 3.5;
const SHAFT_H = 7;
const lightFoot = (x: number, z: number, y: number): number => (x === 33 || x === 38 || z === 1 || z === 6 ? (y === 1 ? T.SF_LIGHT_EDGE : T.SF_LIGHT0) : T.SF_LIGHT0);
const lightShaft = (x: number, z: number, y: number): number => {
  if (y === 4) return T.SF_LIGHT1;
  if (x === 34 || x === 37 || z === 2 || z === 5) return y > 3 && (x === 35 || z === 3) ? T.SF_LIGHT2 : T.SF_LIGHT_EDGE;
  return y === 5 ? T.SF_LIGHT2 : T.SF_LIGHT0;
};

/** Bordwand: außen Planken mit Stückpforten, innen die Spanten */
const hull = (y: number) => (x: number, z: number, dx: number, dz: number): number => {
  if (at(x - dx, z - dz) === 'h' || at(x - dx, z - dz) === 'u') return T.SF_RIBS;
  const r = h2(x * 3 + y * 7, z * 5 + y);
  if (y === 0) return r < 0.12 ? T.SF_HULL4 : T.SF_HULL0;
  if (y === 1) return (x & 1) === 0 && dz !== 0 ? T.SF_HULL2 : r < 0.2 ? T.SF_HULL4 : T.SF_HULL1;
  return T.SF_HULL3;
};

const block = (h: number, side: number, top?: CellType['topTex']): CellType => ({ solid: true, height: h, ceil: 0, segs: [{ y0: 0, y1: h, tex: side }], topTex: top });
const rodSegs: Seg[] = [
  { y0: 0, y1: 1, tex: T.FORT_ROD },
  { y0: 1, y1: 2, tex: T.FORT_ROD2 },
  { y0: 2, y1: 3, tex: T.FORT_ROD2 },
  { y0: 3, y1: FORT_H, tex: T.FORT_ROD3 },
];

const CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: FORT_H,
    ceil: 0,
    footTex: T.SF_PLINTH,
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
  _: block(0.25, T.FORT_LOW),
  b: block(0.5, T.SF_BALU),
  s: block(0.5, T.SF_SOCKEL),
  M: block(1, T.FORT_LOW),
  U: { solid: true, height: 7, ceil: 0, footTex: T.SF_PLINTH, segs: tower(7, fortTower, T.SF_FRIES) },
  T: { solid: true, height: 5.5, ceil: 0, footTex: T.SF_PLINTH, segs: tower(5.5, fortTower, T.SF_FRIES) },
  L: { solid: true, height: LIGHT_H, ceil: 0, segs: tower(LIGHT_H, lightFoot, T.SF_LIGHT_TOP) },
  l: { solid: true, height: SHAFT_H, ceil: 0, segs: tower(SHAFT_H, lightShaft, T.SF_LIGHT_TOP) },
  I: { solid: true, height: FORT_H, ceil: 0, rod: true, segs: rodSegs },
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
    segs: [{ y0: 0, y1: 1, tex: T.FORT_PILLAR }, { y0: 1, y1: 2, tex: T.FORT_PILLAR }, { y0: 2, y1: HALL_H, tex: T.FORT_PILLAR_TOP }, ...OVER_SHELTER],
  },
  B: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.ALTAR }], topTex: T.ALTARTOP },
  H: {
    solid: true,
    height: HULL_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: hull(0) },
      { y0: 1, y1: 2, tex: hull(1) },
      { y0: 2, y1: 3, tex: hull(2) },
      { y0: 3, y1: HULL_H, tex: T.SF_HULL1 },
    ],
  },
  u: { ...block(0.9, T.SF_CRATE, T.SF_CRATETOP), roofTex: T.SF_BEAMS, shade: -0.3, over: HULL_H - 0.25, lintel: OVER_HOLD },
  r: {
    solid: true,
    height: 2,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.SF_CHAPEL },
      { y0: 1, y1: 2, tex: T.SF_CHAPEL2 },
    ],
  },
  R: {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.SF_CHAPEL },
      { y0: 1, y1: 2, tex: T.SF_LIGHT0 },
      { y0: 2, y1: 3, tex: T.SF_CHAPEL2 },
    ],
  },
  '.': { solid: false, height: 0, ceil: 0, floorTex: pave },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.FORT_RUNE },
  t: { solid: false, height: 0, ceil: 0, floorTex: pave },
  // (seine Mauer steht im Wasser der Bucht: dort soll kein Ufer sein, sondern Stein)
  w: { solid: false, height: 0, ceil: 0, floorTex: pave, riserTex: T.SF_RETAIN },
  g: { solid: false, height: 0, ceil: 0, floorTex: ground },
  f: { solid: false, height: 0, ceil: 0, floorTex: (x, z) => ((x + z) & 1 ? T.SF_CHECK : T.SF_CHECK2) },
  d: { solid: false, height: 0, ceil: 0, floorTex: deckFloor, riserTex: T.SF_HULL0 },
  '~': { solid: false, height: 0, ceil: 0, floorTex: T.WATER, water: true },
  V: { solid: false, height: 0, ceil: 0, floorTex: T.WATER, water: true, riserTex: T.WATERFALL },
  q: { solid: false, height: 0, ceil: CASE_H, floorTex: T.WATER, water: true, ceilTex: T.FORT_VAULT, shade: -0.6, over: FORT_H, lintel: OVER_CASE },
  y: { solid: false, height: 0, ceil: 0, floorTex: caseFloor, shade: 0.4 },
  ',': { solid: false, height: 0, ceil: CASE_H, floorTex: (x, z) => ((x + z) & 1 ? T.FORT_SLAB : T.FORT_SLAB2), ceilTex: T.FORT_VAULT, over: FORT_H, lintel: OVER_CASE },
  a: { solid: false, height: 0, ceil: CASE_H, floorTex: caseFloor, ceilTex: T.FORT_VAULT, shade: -0.45, over: FORT_H, lintel: OVER_CASE },
  c: { solid: false, height: 0, ceil: CASE_H, floorTex: caseFloor, ceilTex: T.FORT_VAULT, shade: -0.6, over: FORT_H, lintel: OVER_CASE },
  k: { solid: false, height: 0, ceil: HALL_H, floorTex: caseFloor, ceilTex: T.SF_BEAMS, over: HALL_H + LINTEL, lintel: OVER_SHELTER },
  G: { solid: false, height: 0, ceil: HALL_H, floorTex: caseFloor, ceilTex: T.FORT_VAULT, shade: -0.2, over: FORT_H, lintel: OVER_HALL },
  h: { solid: false, height: 0, ceil: HOLD_H, floorTex: deckFloor, ceilTex: T.SF_BEAMS, shade: -0.35, riserTex: T.SF_HULL0, over: HULL_H - 0.25, lintel: OVER_HOLD },
  K: { solid: false, height: 0, ceil: HALL_H, floorTex: T.SF_STEP, ceilTex: T.FORT_VAULT, stair: [0, -1], riserTex: T.SF_RISER, over: FORT_H, lintel: OVER_HALL },
  '^': { solid: false, height: 0, ceil: 0, floorTex: T.SF_STEP, stair: [0, -1], riserTex: T.SF_RISER },
  '<': { solid: false, height: 0, ceil: CASE_H, floorTex: T.SF_STEP, ceilTex: T.FORT_VAULT, stair: [-1, 0], riserTex: T.SF_RISER, over: FORT_H, lintel: OVER_CASE },
  n: { solid: false, height: 0, ceil: CASE_H, floorTex: T.SF_STEP, ceilTex: T.FORT_VAULT, stair: [0, -1], riserTex: T.SF_RISER, shade: -0.45, over: FORT_H, lintel: OVER_CASE },
};

// ---------------------------------------------------------------- Licht

const dim = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
/** Fahles Seelenlicht im Schiff und das kalte Licht des Leuchtturms */
const SEA: RGB = [0.42, 0.72, 1.0];
const WRAITH: RGB = [0.28, 0.72, 0.62];
/** Was vom Gewitter in den Mauern hängen bleibt */
const HAZE: RGB = [0.4, 0.38, 1.0];

/** Wo Glutbecken stehen */
const BRAZIERS: [number, number][] = [
  [21.4, 14.8],
  [50.6, 14.8],
  [32.5, 38.6],
  [39.5, 38.6],
  [24.6, 46.2],
  [47.6, 46.4],
];

function lights(a: Arena): LightDef[] {
  const L: LightDef[] = [];
  /** Fackel oder Elmsfeuer an einer Wand; die Höhe zählt ab dem Boden davor */
  const flame = (x: number, z: number, dx: number, dz: number, kind: 'o' | 'v' | 'g', y = 0.82): void => void L.push(torch(x, z, dx, dz, kind, a.baseAt(x + dx * 0.5, z + dz * 0.5) + y));
  /** Sturmlaterne unter einer Decke */
  const lantern = (x: number, z: number, ceil: number, col: RGB = AMBER): void => {
    const g = a.baseAt(x, z);
    L.push({ x, y: g + ceil - 0.7, z, radius: 6, col: dim(col, 0.9), sprite: 'lantern', sx: x, sy: g + ceil - 14 / 32, sz: z, phase: x + z });
  };
  /** nur der Schein von etwas, das als Requisite dasteht */
  const shine = (x: number, y: number, z: number, radius: number, col: RGB, k: number): void => void L.push({ x, y, z, radius, col: dim(col, k), sprite: '', sx: x, sy: 0, sz: z, phase: x * 1.7 + z });

  // Kristall über dem Altar
  L.push({ x: C, y: 2.5, z: 28, radius: 10, col: VIOLET, sprite: 'crystal', sx: C, sy: 1.72, sz: 28, phase: 0 });
  // der Überlauf stürzt in den Hof
  shine(C, 1.4, 12, 7, AQUA, 0.75);
  // der Schaft des Leuchtturms, im Widerschein seiner eigenen Laterne
  shine(C, UP + 5.6, 9.4, 7.5, SEA, 0.9);
  // Blitzableiter: ihre Wicklung glimmt, an der Spitze sitzt die Fangstange
  for (const r of a.rods) {
    L.push({ x: r.x, y: r.top - 1.4, z: r.z, radius: 5.5, col: dim(VOLT, 0.55), sprite: 'rod', sx: r.x, sy: r.top, sz: r.z, phase: r.x * 1.7 + r.z });
  }

  // ---- Seeterrasse: Elmsfeuer am Leuchtturm und an den Seetürmen
  flame(33.5, 6, 0, 1, 'v', 1);
  flame(38.5, 6, 0, 1, 'v', 1);
  lantern(7, 4, HALL_H);
  flame(1, 8.5, 1, 0, 'v');
  // ---- Hof: Elmsfeuer an Turmstümpfen, Seetürmen und Torhaus
  flame(17, 12, 1, 0, 'v', 1);
  flame(55, 12, -1, 0, 'v', 1);
  flame(22, 32, 1, 0, 'v', 1);
  flame(49, 19, -1, 0, 'v', 1);
  flame(31.5, 40, 0, -1, 'v', 1);
  flame(40.5, 40, 0, -1, 'v', 1);
  // Glutbecken an Treppen, Tor und Galgen: das einzige Feuer im Freien
  for (const [x, z] of BRAZIERS) shine(x, a.baseAt(x, z) + 1.5, z, 6.4, [1, 0.5, 0.14], 1.25);
  // ---- Arkaden: Laternen unter der Decke
  for (const z of [16.5, 25.5, 34.5]) lantern(15, z, CASE_H);
  for (const z of [16.5, 35.5]) lantern(57, z, CASE_H);
  // ---- Kerker: Fackeln an den Kreuzungen, in Folterkammer, Zellen, Zisterne
  flame(1, 15.5, 1, 0, 'o');
  flame(9.5, 12, 0, 1, 'o');
  flame(5.5, 21, 0, -1, 'o');
  flame(11, 18, 0, 1, 'o');
  flame(1, 23.5, 1, 0, 'o');
  flame(9.5, 28, 0, 1, 'o');
  flame(1, 34.5, 1, 0, 'o');
  flame(8, 37.5, -1, 0, 'o');
  flame(11, 40, 0, -1, 'o');
  shine(11, 1.1, 24.5, 5, AQUA, 0.6);
  shine(7.8, 1.6, 13, 5.5, [1, 0.5, 0.14], 1.1);
  // ---- Schiff und Bucht: im Laderaum brennt etwas, das kein Feuer ist
  lantern(56.5, 27.5, HOLD_H, GHOST);
  lantern(62.5, 27, HOLD_H, GHOST);
  flame(59, 20.5, 1, 0, 'v');
  flame(59, 33.5, 1, 0, 'v');
  // ---- Galgenfeld, Wachstube, Kapelle
  flame(31.5, 44, 0, 1, 'v', 1);
  flame(40.5, 44, 0, 1, 'v', 1);
  flame(14.5, 44, 0, 1, 'v');
  flame(56.5, 44, 0, 1, 'v');
  flame(29.5, 56, 0, -1, 'v', 1);
  flame(43.5, 56, 0, -1, 'v', 1);
  lantern(4.5, 51.5, HALL_H);
  shine(69, 0.9, 52, 5.5, AMBER, 0.85);
  return L;
}

/** Festes Licht: der Schein, der Mauern und Turm vom Nachthimmel löst, und das, was aus Fenstern und Lecks fällt */
function fixed(): FixedLight[] {
  const L: FixedLight[] = [];
  const spot = (x: number, y: number, z: number, dx: number, dy: number, dz: number, cone: number, radius: number, col: RGB, k: number): void => {
    const l = Math.hypot(dx, dy, dz);
    L.push({ x, y, z, radius, col: dim(col, k), dir: [dx / l, dy / l, dz / l], cone });
  };
  // der Leuchtturm, von unten angestrahlt
  spot(C, UP + 0.2, 9.8, 0, 1, -0.75, 1.1, 13, SEA, 0.8);
  spot(30.4, UP + 0.2, 3.5, 0.8, 1, 0, 1.0, 10, SEA, 0.65);
  spot(41.6, UP + 0.2, 3.5, -0.8, 1, 0, 1.0, 10, SEA, 0.65);
  // Seetürme und Freitreppen: Violett; dazwischen liegt auf der Stützmauer ein Widerschein des Beckens
  for (const [x, s] of [[15.5, 1], [56.5, -1]]) spot(x + s * 3.2, YARD + 0.2, 14.8, -s * 0.8, 1, -0.7, 1.1, 11, HAZE, 1.9);
  for (const x of [20, 30.5, 41.5, 52]) spot(x, YARD + 0.2, 15.4, 0, 0.7, -1, 1.1, 10, SEA, 1.5);
  // die Mauern über den Arkaden, und unter jeder erleuchteten Luke ein Schimmer auf dem Pflaster
  for (const z of [17, 24, 31, 38]) spot(20.4, YARD + 0.2, z, -1, 0.9, 0, 1.0, 9, HAZE, 1.6);
  for (const z of [17, 37]) spot(51.6, YARD + 0.2, z, 1, 0.9, 0, 1.0, 9, HAZE, 1.6);
  for (let z = 13; z < 40; z++) {
    if (at(16, z) === ',' && lit(16, z)) spot(17.1, 3.1, z + 0.5, 0.7, -1, 0, 0.8, 4.6, VIOLET, 0.6);
    if (at(55, z) === ',' && lit(55, z)) spot(54.9, 3.1, z + 0.5, -0.7, -1, 0, 0.8, 4.6, VIOLET, 0.6);
  }
  // die Torwand, zum Hof und zum Galgenfeld hin
  for (const x of [24.5, C, 47.5]) spot(x, YARD + 0.2, 36, 0, 0.8, 1, 1.1, 10, HAZE, 1.7);
  for (const x of [16, 26, 46, 56]) spot(x, 0.2, 47.4, 0, 0.8, -1, 1.1, 10, HAZE, 1.5);
  for (const x of [15, 29.5, 43.5]) spot(x, 0.2, 52.4, 0, 0.7, 1, 1.1, 10, HAZE, 1.4);
  // Galgen, Räder und Bäume stehen in fahlem Licht, dazwischen ist es schwarz
  for (const [x, z] of [[19.4, 48.4], [52.8, 48.8], [13, 51.6], [25.6, 52.4], [50.2, 53], [57.4, 53.4]]) spot(x, 4.6, z, 0, -1, 0.15, 0.85, 8, SEA, 1.0);
  // das Schiff: fahles Seelicht auf Bug und Bordwand
  spot(47.2, YARD + 0.2, 31.6, 0.9, 0.8, -0.8, 1.1, 10, WRAITH, 1.5);
  spot(47.4, YARD + 0.2, 23, 0.9, 0.8, 0.8, 1.1, 10, WRAITH, 1.3);
  spot(62.5, 0.2, 19.6, 0, 0.6, 1, 1.1, 9, WRAITH, 1.2);
  spot(62.5, 0.2, 35.2, 0, 0.6, -1, 1.1, 9, WRAITH, 1.2);
  // das Gewitter steht über der Blitzkammer
  spot(4.5, 4.4, 28.5, 0, -1, 0, 1.0, 7, [0.62, 0.6, 1], 1.3);
  // grünes Licht sickert aus den Lecks des Schiffs
  spot(54, 1.5, 28.6, -0.2, -0.25, 1, 0.8, 7, GHOST, 0.9);
  spot(62, 1.5, 25.4, 0, -0.25, -1, 0.8, 7, GHOST, 0.8);
  spot(64, 1.5, 29.6, 0, -0.25, 1, 0.8, 7, GHOST, 0.8);
  // der Kapelle leuchtet nur der Himmel
  spot(65.5, 0.3, 50.5, 0, 1, -0.8, 1.2, 7, [0.35, 0.5, 0.75], 0.8);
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

function props(a: Arena): PropDef[] {
  const P: PropDef[] = [];
  /** steht frei und dreht sich zur Kamera */
  const put = (sprite: string, x: number, y: number, z: number, w: number, more: Partial<PropDef> = {}): void => void P.push({ sprite, x, y, z, w: px(w), ...more });
  /** hängt flach an einer Wand */
  const wall = (sprite: string, x: number, y: number, z: number, w: number, face: [number, number], more: Partial<PropDef> = {}): void => void P.push({ sprite, x, y, z, w: px(w), face, ...more });
  const emit = (kind: PropDef['emit'], x: number, y: number, z: number, rate = 0): void => void P.push({ sprite: '', x, y, z, w: 0, emit: kind, rate, phase: x * 1.37 + z });
  const far = { far: true };
  const hang = { hang: true };
  /** was im Sturm flattert oder schwingt */
  const blown = (rate: number, phase: number): Partial<PropDef> => ({ frames: 4, rate, phase, wind: true });
  const elms = (x: number, y: number, z: number): void => put('st_elmsfeuer', x, y, z, 18, { ...far, frames: 3, rate: 9, phase: x + z });
  const victim = (x: number, y: number, z: number, kind: 'a' | 'b', face: [number, number]): void => wall('st_opfer' + kind, x, y, z, 38, face, { frames: 3, rate: 6, phase: x + z });

  // ---- Seeterrasse: der Leuchtturm. Die Tür ist vernagelt, der Wärter hängt in seinem Licht
  put('st_laterne', C, UP + SHAFT_H - 0.06, 4, 148, { ...far, glow: 0.12 });
  wall('st_tor', C, UP, 7.04, 68, SOUTH, far);
  put('st_spiesse', 31.8, UP, 7.8, 50);
  // Sturmwächter auf der Brüstung, zu beiden Seiten der Treppen und des Überlaufs
  put('st_waechter0', 22.5, UP + 0.5, RIM + 0.5, 62, { ...far, glow: 0.1 });
  put('st_waechter1', 32.5, UP + 0.5, RIM + 0.5, 62, { ...far, glow: 0.1 });
  put('st_waechter0', 39.5, UP + 0.5, RIM + 0.5, 62, { ...far, glow: 0.1 });
  put('st_waechter0', 49.5, UP + 0.5, RIM + 0.5, 62, { ...far, glow: 0.1 });
  put('kh_speier', 30.5, UP + 0.5, RIM + 0.5, 58);
  put('kh_speier', 41.5, UP + 0.5, RIM + 0.5, 58);
  // Wetterhalle: Waffen, Vorräte, zwei in Käfigen
  wall('st_hellebarden', 1.04, UP, 4.2, 68, EAST);
  put('st_fracht0', 9.9, UP, 5.2, 74);
  put('st_kaefig', 5, UP + HALL_H, 3.6, 46, { ...hang, ...blown(1.6, 0) });
  put('st_kaefig', 9.2, UP + HALL_H, 3.2, 46, { ...hang, ...blown(1.6, 2) });
  put('st_toter0', 13.4, UP, 3.7, 46);
  // die Sturmglocke läutet der Wind
  put('st_glocke', 21.4, UP, 3.6, 72, blown(2, 0));
  // die alte Batterie
  put('st_kanone0', 45.2, UP, 1.7, 68);
  put('st_kanone0', 51.6, UP, 1.7, 68);
  put('st_kanone0', 60.6, UP, 1.7, 68);
  put('st_kanone1', 61.6, UP, 5.4, 88);
  put('st_fracht0', 57.6, UP, 5.3, 74);
  put('st_toter0', 50.3, UP, 3.9, 46);
  put('st_toter1', 55.2, UP, 8.4, 62);
  // die See schlägt über die Zinnen
  for (const [x, z, k] of [
    [9.5, -0.5, 0],
    [24, -0.5, 9],
    [44.5, -0.5, 4],
    [58.5, -0.5, 15],
    [72.4, 7.5, 12],
    [72.4, 19.5, 6],
    [72.4, 30.5, 18],
  ]) {
    put('st_gischt', x, UP - 0.7, z, 128, { ...far, h: px(118), frames: GISCHT, rate: 8, phase: k });
  }
  // Felsnadeln vor der Küste: an ihnen ist schon manches Schiff zerschellt
  put('st_fels0', 17, 0.2, -4, 170, far);
  put('st_fels1', 29.5, 0.3, -5, 150, far);
  put('st_fels1', 50, 0.2, -4, 180, far);
  put('st_fels0', 64, 0.4, -5, 150, far);
  // Elmsfeuer sitzt auf allem, was in den Himmel ragt
  elms(16.8, YARD + 7, 12.8);
  elms(55.2, YARD + 7, 12.8);
  elms(30.3, YARD + 5.5, 40.3);
  elms(41.7, YARD + 5.5, 40.3);

  // ---- Banner der Feste, an Seetürmen und Torhaus
  for (const [x, z, y, face, k] of [
    [17.05, 11.5, 6.6, EAST, 0],
    [54.95, 11.5, 6.6, WEST, 1],
    [31.5, 39.95, 5.3, NORTH, 2],
    [40.5, 39.95, 5.3, NORTH, 0],
    [31.5, 44.05, 5.3, SOUTH, 3],
    [40.5, 44.05, 5.3, SOUTH, 1],
  ] as [number, number, number, [number, number], number][]) {
    wall('st_banner', x, y, z, 40, face, { ...hang, ...far, ...blown(3.4, k) });
  }

  // ---- Hof: alles am Rand
  wall('kh_maul', 19.5, YARD + 0.5, 11.05, 24, SOUTH);
  wall('kh_maul', 52.5, YARD + 0.5, 11.05, 24, SOUTH);
  emit('drip', 19.5, YARD + 0.62, 11.3, 1.3);
  emit('drip', 52.5, YARD + 0.62, 11.3, 1.1);
  emit('mist', C, YARD, 13);
  put('st_toter2', 33.6, YARD - WATER_DEPTH, 13.4, 92);
  put('st_toter0', 20.2, YARD, 19.2, 46);
  put('st_toter1', 24.2, YARD, 37.4, 62);
  put('st_spiesse', 21, YARD + 2, 32, 50);
  put('kh_speier', 50, YARD + 2, 19, 58);
  put('bh_haufen0', 47.4, YARD, 21, 50);
  for (const [x, z] of BRAZIERS) put('st_glut', x, a.baseAt(x, z), z, 44, { frames: 3, rate: 8, phase: x });
  // an die Ableiter gekettet: wen der Rat der Feste dem Sturm versprach
  victim(24.04, YARD + 0.1, 22.5, 'a', EAST);
  victim(47.96, YARD + 0.1, 35.5, 'a', WEST);
  victim(26.5, UP + 0.1, 7.04, 'b', SOUTH);
  victim(27.5, 0.1, 48.96, 'b', NORTH);
  victim(45.5, 0.1, 48.96, 'a', NORTH);
  // wo der Sturm schon getroffen hat, ist der Stein verästelt aufgerissen
  for (const [x, y, z, r] of [
    [28.6, YARD, 24.6, 0.4],
    [42.6, YARD, 31.4, 2.1],
    [40.4, YARD, 18.4, 3.6],
    [25.4, YARD, 32.4, 5],
    [48.4, YARD, 21.6, 1.2],
    [20.4, UP, 7.6, 2.8],
    [46.6, UP, 6.8, 0.9],
    [6, YARD, 27.4, 4.2],
    [3, YARD, 30.2, 1.7],
  ]) {
    P.push({ sprite: 'st_brandmal', x, y: y + 0.012, z, w: 2.1, flat: true, rot: r, glow: 0.05 });
  }
  // Efeu vom Wehrgang
  for (const [z, k] of [
    [20.4, 1],
    [29, 0],
    [36.8, 1],
  ]) {
    wall('kh_efeu' + k, 17.05, YARD + 2.3, z, k ? 60 : 44, EAST, hang);
  }
  wall('kh_efeu1', 54.95, YARD + 2.3, 17.2, 60, WEST, hang);
  wall('kh_efeu0', 54.95, YARD + 2.3, 36.4, 44, WEST, hang);
  for (const [x, z, k] of [
    [18.2, 12.4, 0],
    [53.4, 13.2, 1],
    [17.7, 26.4, 1],
    [18, 34.8, 0],
    [26.8, 39.3, 1],
    [46.8, 39.2, 0],
    [53.8, 33.4, 1],
    [24.6, 35.6, 0],
    [19.4, 31.4, 1],
  ]) {
    put('kh_gras' + k, x, YARD, z, 24);
  }

  // ---- Arkaden: ein Bogenlauf in jedem Joch, zum Hof hin
  for (let z = RIM + 1; z < 40; z++) {
    if (at(16, z) === 'P' && at(16, z + 3) === 'P') wall('st_bogen', 16.96, YARD + CASE_H, z + 2, 64, EAST, hang);
    if (at(55, z) === 'P' && at(55, z + 3) === 'P') wall('st_bogen', 55.04, YARD + CASE_H, z + 2, 64, WEST, hang);
  }
  wall('st_hellebarden', 14.04, YARD, 20.6, 60, EAST);
  wall('hgerippe', 14.04, YARD + 0.5, 32.4, 24, EAST);
  put('hkette', 15.3, YARD + CASE_H, 23.2, 8, hang);
  put('hkette', 14.9, YARD + CASE_H, 29.8, 8, hang);
  put('st_fracht0', 14.8, YARD, 37.2, 66);
  put('st_toter0', 14.7, YARD, 27.4, 46);
  wall('st_zelle0', 57.96, YARD, 19.6, 40, WEST);
  put('st_fracht1', 57.3, YARD, 14, 38);
  wall('hgerippe', 57.96, YARD + 0.5, 38.2, 24, WEST);
  wall('st_netz', 57.95, YARD + 1.7, 36.2, 60, WEST, hang);

  // ---- Kerker: die Folterkammer
  put('st_streckbank', 9.8, YARD, 13.1, 104);
  put('st_jungfrau', 12.2, YARD, 12.7, 60);
  put('st_glut', 7.8, YARD, 12.8, 44, { frames: 3, rate: 8 });
  put('hkette', 8.8, YARD + CASE_H, 14.8, 8, hang);
  put('bh_haken1', 11.4, YARD + CASE_H, 14.6, 34, hang);
  put('hkette', 10.4, YARD + CASE_H, 15.8, 8, hang);
  put('bh_haufen1', 12.3, YARD, 16.4, 46);
  // ... Zellentüren in den Gängen, hinter denen noch jemand steht
  wall('st_zelle0', 5.5, YARD, 19.04, 40, SOUTH);
  wall('st_zelle1', 8.3, YARD, 19.04, 40, SOUTH);
  wall('st_zelle1', 11.5, YARD, 19.96, 40, NORTH);
  wall('st_zelle0', 12.4, YARD, 28.04, 40, SOUTH);
  wall('st_zelle1', 9.04, YARD, 32.4, 40, EAST);
  wall('st_zelle0', 10.96, YARD, 33.6, 40, WEST);
  wall('st_zelle0', 2.96, YARD, 37.6, 40, WEST);
  wall('st_zelle1', 2.96, YARD, 40.4, 40, WEST);
  wall('hgerippe', 4.4, YARD + 0.5, 20.96, 24, NORTH);
  wall('hgerippe', 1.04, YARD + 0.5, 21.4, 24, EAST);
  put('bh_haufen1', 1.8, YARD, 16.4, 46);
  put('bh_haufen0', 12.6, YARD, 19.4, 46);
  put('bh_haufen1', 9.6, YARD, 36.4, 46);
  put('hkette', 6.6, YARD + CASE_H, 22.4, 8, hang);
  put('hkette', 2, YARD + CASE_H, 33.6, 8, hang);
  // ... die offene Zelle
  wall('hgerippe', 4.04, YARD + 0.5, 37.6, 24, EAST);
  put('bh_haufen0', 4.8, YARD, 39.2, 50);
  put('st_toter1', 6.4, YARD, 36.7, 62);
  // ... die Zisterne: über dem Wasser hängt, wer nicht reden wollte
  put('st_kaefig', 11, YARD + CASE_H, 24.4, 32, { ...hang, frames: 4, rate: 1.1 });
  emit('drip', 10.4, YARD + 1.9, 23.5, 0.4);
  emit('drip', 11.6, YARD + 1.9, 25.3, 0.3);
  // ... die Blitzkammer
  victim(4.5, YARD + 0.1, 29.04, 'a', SOUTH);
  victim(4.5, YARD + 0.1, 27.96, 'b', NORTH);
  victim(5.04, YARD + 0.1, 28.5, 'a', EAST);
  victim(3.96, YARD + 0.1, 28.5, 'b', WEST);
  victim(1.04, YARD + 0.1, 27.2, 'b', EAST);
  victim(7.96, YARD + 0.1, 30.4, 'a', WEST);
  put('bh_haufen0', 2.2, YARD, 30.4, 50);

  // ---- das Schiff: Mast, Bugspriet und Galionsfigur ragen in den Hof
  put('st_mast', 58.6, HULL_H - 0.3, 27.5, 236, { ...far, glow: 0.16 });
  elms(59.4, HULL_H + 7.5, 27.4);
  wall('st_spriet', 47.1, 1.9, 27.5, 144, SOUTH, far);
  put('st_galion', 48.7, 0.8, 27.5, 66, far);
  put('st_anker', 51.2, YARD - 0.05, 22.8, 76);
  put('st_fracht1', 51.8, YARD, 31.2, 38);
  put('st_toter1', 49.8, YARD, 30.2, 62);
  wall('st_tang1', 52.4, 2.3, 24.95, 48, NORTH, hang);
  wall('st_tang0', 51, 2.4, 29.05, 48, SOUTH, hang);
  // ... im Laderaum
  put('st_fracht0', 56.4, 0.25, 25.7, 66);
  wall('st_netz', 58.8, 0.25 + HOLD_H, 25.05, 66, SOUTH, hang);
  put('st_fracht1', 60.2, 0.25, 29.3, 38);
  put('st_toter2', 65.6, 0.25, 26, 84);
  wall('hgerippe', 58, 0.8, 29.95, 24, NORTH);
  put('hkette', 60.8, 0.25 + HOLD_H, 26.6, 8, hang);
  put('hkette', 63.3, 0.25 + HOLD_H, 27.2, 8, hang);
  emit('drip', 57.6, 2.1, 28.2, 0.5);
  emit('drip', 63.2, 2.1, 26.4, 0.35);
  // ---- Wrackbucht
  wall('st_tang0', 60, 2.4, 23.95, 48, NORTH, hang);
  wall('st_tang1', 65.4, 2.5, 23.95, 48, NORTH, hang);
  wall('st_tang1', 60.4, 2.4, 31.05, 48, SOUTH, hang);
  wall('st_tang0', 67.95, UP - 0.1, 15.5, 48, WEST, hang);
  wall('st_tang0', 67.95, UP - 0.1, 33.5, 48, WEST, hang);
  put('st_poller', 63.9, 0, 18.1, 26);
  put('st_poller', 66.1, 0, 16.2, 26);
  put('st_poller', 63.9, 0, 21, 26);
  put('st_fels0', 66.9, -0.3, 13.9, 88);
  put('st_fels1', 61.2, -0.3, 19.7, 80);
  put('st_fels1', 65.6, -0.3, 34.2, 88);
  put('st_toter2', 60.8, 0, 22.4, 84);
  put('st_toter1', 62.6, 0, 37.6, 62);
  put('st_anker', 60.2, -0.05, 38.8, 70);
  put('bh_haufen1', 66, 0, 38.6, 46);
  wall('st_netz', 59.05, 1.9, 21.8, 66, EAST, hang);
  put('st_fracht1', 66.4, -0.12, 22.8, 38);
  for (const [x, z, k] of [
    [60.4, 14, 0],
    [59.6, 22.6, 1],
    [62.6, 21.4, 0],
    [59.6, 31.8, 1],
    [66.6, 36.8, 0],
    [61.4, 36.4, 1],
    [67.4, 31.6, 0],
    [59.6, 42.4, 1],
  ]) {
    put('st_halm' + k, x, 0, z, 38);
  }
  emit('mist', 62.4, 0, 18.6);
  emit('mist', 65, 0, 14.4);
  emit('mist', 64.6, 0, 34.4);
  // ---- Wehrgang
  put('st_toter0', 70.5, UP, 20.8, 46);
  put('st_spiesse', 70.4, UP, 27.6, 50);
  put('st_kanone1', 69.4, UP, 12.4, 88);
  put('st_spiesse', 70.4, UP, 16.4, 50);
  wall('st_tang1', 67.95, UP - 0.1, 21.5, 48, WEST, hang);

  // ---- Torhaus: zwei Käfige unter dem Gewölbe, darunter geht man hindurch
  put('st_kaefig', 33.9, YARD + HALL_H, 41.3, 34, { ...hang, ...blown(1.4, 1) });
  put('st_kaefig', 38.1, YARD + HALL_H, 41.3, 34, { ...hang, ...blown(1.4, 3) });

  // ---- Galgenfeld
  put('st_galgen', 19.4, 0, 47.4, 150, { ...far, ...blown(1.5, 0), frames: 3 });
  put('st_galgen', 52.8, 0, 47.8, 150, { ...far, ...blown(1.5, 1), frames: 3 });
  put('st_rad', 12, 0, 49.8, 84);
  put('st_rad', 25.6, 0, 51.4, 84);
  put('st_rad', 50.2, 0, 52.2, 84);
  put('st_baum', 16.6, 0, 54.4, 176, far);
  put('st_baum', 57.4, 0, 54.8, 176, far);
  put('kh_baum0', 33.4, 0, 55, 118);
  put('st_spiesse', 29.4, 0, 45.2, 50);
  put('st_spiesse', 42.6, 0, 45.2, 50);
  put('st_toter1', 40.6, 0, 52.6, 62);
  put('bh_haufen0', 30.4, 0, 52.4, 50);
  for (const [k, x, z] of [
    [0, 57.8, 48.4],
    [3, 58.7, 46.3],
    [1, 59, 50],
    [2, 55.4, 50.6],
    [4, 53.4, 55],
    [0, 59, 54],
    [3, 57.2, 47.2],
    [2, 58.9, 48.8],
    [0, 55.6, 55.2],
    [1, 11.2, 45.4],
    [0, 10.9, 47.8],
    [2, 13.2, 51.4],
    [4, 11, 54.6],
  ]) {
    put('kh_grab' + k, x, 0, z, [28, 24, 26, 24, 22][k]);
  }
  for (const [x, z, k] of [
    [15.8, 46.4, 0],
    [18.4, 52.6, 1],
    [27, 54.8, 0],
    [31.4, 49.8, 1],
    [41.4, 46.2, 0],
    [37.6, 54.6, 1],
    [44.4, 52.4, 0],
    [54.4, 45.4, 1],
    [58.4, 52.6, 0],
    [24.4, 45.1, 1],
    [47.8, 45, 0],
  ]) {
    put('kh_gras' + k, x, 0, z, 24);
  }
  for (const [x, z, k] of [
    [14.6, 48.6, 0],
    [21.4, 45, 1],
    [23.2, 52.2, 0],
    [28.4, 55.4, 1],
    [36.6, 55.2, 0],
    [40, 55, 1],
    [44.2, 55.3, 0],
    [48.2, 51.6, 1],
    [51.6, 45.2, 0],
    [56.4, 52.2, 1],
    [31, 46.2, 0],
    [42.2, 47.8, 1],
    [66.4, 45, 0],
  ]) {
    put('st_halm' + k, x, 0, z, 38);
  }
  // Efeu an der Torwand und an der Ringmauer
  for (const [x, k] of [
    [17.6, 1],
    [27.4, 0],
    [45.2, 1],
    [58, 0],
  ]) {
    wall('kh_efeu' + k, x, 3, 44.05, k ? 60 : 44, SOUTH, hang);
  }
  wall('kh_efeu1', 24.6, 3, 55.95, 60, NORTH, hang);
  wall('kh_efeu1', 50.4, 3, 55.95, 60, NORTH, hang);
  emit('mist', C, 0, 47.6);
  emit('mist', 22.5, 0, 54);
  emit('mist', 48.4, 0, 53.8);
  // Wachstube: die Wache hat ihren Posten nicht verlassen
  wall('st_hellebarden', 1.04, 0, 50.6, 68, EAST);
  put('st_fracht0', 7.2, 0, 54.6, 74);
  put('st_toter0', 1.7, 0, 54.4, 46);
  put('hkette', 3, HALL_H, 49.6, 8, hang);
  put('hkette', 6.2, HALL_H, 52.4, 8, hang);
  // Kapelle: vom Giebel steht ein Bogen, davor warten die Eingenähten auf ein Begräbnis
  wall('st_masswerk', 60.5, 3, 52, 128, WEST, far);
  put('kh_engel', 69.5, 0, 52, 66, { tint: [0.68, 0.92, 0.86] });
  put('kh_kerzen', 69.3, 0, 50.4, 38, { frames: 3, rate: 8 });
  put('kh_kerzen', 69.3, 0, 53.6, 38, { frames: 3, rate: 8, phase: 1 });
  for (const [x, z] of [
    [63.2, 49.4],
    [66, 49.6],
    [63.6, 50.4],
    [63.4, 54.2],
    [66.2, 54.3],
  ]) {
    put('st_leichentuch', x, 0, z, 66);
  }
  wall('kh_efeu1', 62.4, 1.98, 48.05, 60, SOUTH, hang);
  wall('kh_efeu0', 59.95, 1.98, 54.4, 44, WEST, hang);
  return P;
}

/** Wo Raben hocken: auf Zinnen, Brüstung, Trümmern, Rädern und dem Galgen */
const RAVENS: [number, number, number][] = [
  [19.3, 3.5, 47.4],
  [18.5, UP + 1.5, 0.5],
  [35.4, YARD + 0.5, 27.4],
  [46.5, UP + 1.5, 0.5],
  [25.5, YARD + 1, 36.5],
  [71.5, UP + 1.5, 12.5],
  [12, 3.4, 49.8],
  [20.4, UP + 0.5, RIM + 0.5],
  [52.6, 3.5, 47.8],
  [46.5, YARD + 1, 20.5],
  [62.5, 2, 47.5],
  [71.5, UP + 1.5, 24.5],
  [25.6, 3.4, 51.4],
  [51.6, UP + 0.5, RIM + 0.5],
  [18.6, YARD + 1, 18.5],
  [50.2, 3.4, 52.2],
  [67.5, 2, 47.5],
  [15.5, 1, 47.5],
];

export const STURMFESTE: ArenaDef = {
  id: 'sturmfeste',
  name: 'DIE STURMFESTE',
  where: 'IN DER STURMFESTE',
  unlockWave: UNLOCK_WAVE,
  cells: CELLS,
  map: MAP,
  heights: HEIGHTS,
  lintelTex: T.FORT_TRIM,
  rimTex: T.SF_RETAIN,
  bankTex: T.WATERRIM,
  capTex: T.FORT_CAP,
  flanks: true,
  stacked: true,
  glowReach: 2.2,
  storm: true,
  // im Süden des Hofs: über Pfütze und Altar geht der Blick zum Überlauf und zum Leuchtturm hinauf, über ihm steht der Mond
  start: { x: C, z: 37.2, yaw: -Math.PI / 2 },
  altar: { x: C, z: 28 },
  tip: 'BLITZE TREFFEN NUR UNTER FREIEM HIMMEL - AUCH DIE BRUT',
  tipCol: [1, 0.92, 0.45],
  // (enger als in anderen großen Arenen: im weiten Hof hätte man sonst zu viel Zeit)
  spawnPath: 32,
  mix: { skull: 1.2, leaper: 1.15, bat: 1.2, marauder: 1.35 },
  musicKey: -2,
  boss: 'DER STURMFÜRST',
  bossKind: 'storm',
  // vom Südende des Hofs aus soll man den Leuchtturm noch brennen sehen
  lightReach: 33,
  lightBudget: 38,
  wet,
  ravens: RAVENS,
  // das Totenlicht: der Turm brennt noch, nur kommt niemand mehr
  beacon: { x: C, y: UP + SHAFT_H + 1.7, z: 4, speed: 0.07, reach: 34, col: [0.5, 0.78, 1.0] },
  mirrors: [
    { y: UP, x0: 0, z0: 0, x1: 72, z1: 11, k: 0.95, sky: true },
    { y: YARD, x0: 13, z0: 10.4, x1: 59, z1: 43, k: 0.95, sky: true },
  ],
  falls: [{ x: C, z: 11, y: YARD - WATER_DEPTH, dx: 0, dz: 1, w: 6 }],
  theme: {
    fog: [0.035, 0.042, 0.075],
    fogDensity: 0.021,
    ambient: [0.17, 0.178, 0.265],
    moonDir: [0.3, 0.84, 0.45],
    moonCol: [0.2, 0.22, 0.35],
    // Becken und Bucht werfen nur einen matten Schimmer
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
  lights,
  fixed,
  props,
  scenery: sturmSprites,
};
