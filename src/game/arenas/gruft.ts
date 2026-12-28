// Arena 1: die Gruft – der Klosterhof.
import type { ArenaDef, FixedLight, LightDef, PropDef } from '../arena-def';
import { CEIL_H, type CellType, LINTEL, type Seg, h2 } from '../arena';
import { T } from '../../art/tiles/ids';
import { UNLOCK_WAVE } from '../data/waves';
import type { RGB } from '../../gfx/renderer';
import { AMBER, CYAN, GHOST, LIME, MAGENTA, VIOLET, torch } from './common';

/**
 * Der Klosterhof nach dem Regen. In der Mitte der Hof mit Altar, vier Beeten und vier großen Pfeilern, an drei Seiten der
 * Kreuzgang. Im Norden steigt eine Freitreppe auf die Terrasse, dort steht die Klosterkirche: drei Türen, ein Schiff mit
 * Marmorboden, im Chor das große Fenster. Hinter dem Kreuzgang liegen im Westen der Friedhof, im Osten der Brunnenhof;
 * von beiden führt eine eigene Treppe auf die Terrasse. So schließt sich auf jeder Seite ein Rundweg.
 *
 * Kartenzeichen:
 *   # Mauer         T Turm           F G J Giebel (fünf, sechs, sieben hoch)       H Kirchenwand
 *   . Pflaster      : Runenring      B Altar         O großer Pfeiler              W Mäuerchen
 *   , Kreuzgang     P sein Pfeiler   a Durchgang zu Friedhof und Brunnenhof        g Torhalle
 *   l Erde, Gras    ~ Becken         q Tumba         S Sockel eines Standbilds     n Wurzelstock eines Baums
 *   t Terrasse      b Brüstung       ^ Treppe        d Portal        e Seitentür
 *   m Marmor        r Läufer         c Chor          C Bündelpfeiler p Bank         k Hochaltar
 */
const MAP = [
  '##############HHHHHHHHHHHHHHHHHH##############',
  '##############HmmmmccckkcccmmmmH##############',
  '##############HmmmmccccccccmmmmH##############',
  '##############HmmmCccccccccCmmmH##############',
  '##############HmmmmmmrrrrmmmmmmH##############',
  '##############HmmmmpprrrrppmmmmH##############',
  '##############HmmmCmmrrrrmmCmmmH##############',
  '##############HmmmmmmrrrrmmmmmmH##############',
  '##############HmmmmpprrrrppmmmmH##############',
  '##############HmmmCmmrrrrmmCmmmH##############',
  '##############HmmmmmmrrrrmmmmmmH##############',
  '##############HmmmmmmrrrrmmmmmmH##############',
  '###########TTTTFeeGGJddddJGGeeFTTTT###########',
  '###########TTTTFeeGGJddddJGGeeFTTTT###########',
  '#ttttttStttTTTTttttttttttttttttTTTTtttStttttt#',
  '#tttttttttttttttttttttttttttttttttttttttttttt#',
  '#tttttttttttttttttttttttttttttttttttttttttttt#',
  '#tttttttttttttttttttttttttttttttttttttttttttt#',
  '#bttttbbbbbbbbbbbSttttttttttSbbbbbbbbbbbttttb#',
  '#l^^^^l#,,P.......^^^^^^^^^^.......P,,#.^^^^.#',
  '#l^^^^l#,,,.......^^^^^^^^^^.......,,,#.^^^^.#',
  '#......#,,,........................,,,#......#',
  '#ll..ll#,,P.....WW..........WW.....P,,#......#',
  '#ll..ll#,,,..llllll........llllll..,,,#......#',
  '#ll....a,,,..nlllll........llllll..,,,a......#',
  '#ll....a,,P..llOOll........llOOll..P,,a.~~~~.#',
  '#nl..ll#,,,..llOOll........llOOll..,,,#.~~~~.#',
  '#ll..ll#,,,..llllll........llllll..,,,#.~~~~.#',
  '#ll..ll#,,P..llllll.::::::.llllln..P,,#.~~~~.#',
  '#ll..ll#,,,.........:....:.........,,,#.~~~~.#',
  '#ql..lq#,,,.W.......:.BB.:.......W.,,,#.~~~~.#',
  '#ql..lq#,,P.W.......:.BB.:.......W.P,,#.~SS~.#',
  '#ll..ll#,,,.........:....:.........,,,#.~SS~.#',
  '#ll..ll#,,,.........::::::.........,,,#.~~~~.#',
  '#ll..ln#,,P..llllll........llllll..P,,#.~~~~.#',
  '#ll..ll#,,,..llllll........llllln..,,,#.~~~~.#',
  '#ll..ll#,,,..llOOll........llOOll..,,,#.~~~~.#',
  '#ll....a,,P..llOOll........llOOll..P,,a.~~~~.#',
  '#ll....a,,,..llllll........llllll..,,,a.~~~~.#',
  '#ll..ll#,,,..llllll........llllll..,,,#.~~~~.#',
  '#ll..ll#,,P........................P,,#......#',
  '#ll..ll#,,,.....WW..........WW.....,,,#......#',
  '#ll..ll#,,,........................,,,#......#',
  '#ll..ll#,,P,,P,,P,,P,,,,,,P,,P,,P,,P,,#S....S#',
  '#ll..ll#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#......#',
  '#Slllll#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#......#',
  '####################gggggg####################',
  '####################gggggg####################',
  '##############################################',
];
/** Mittelachse: Westen und Osten sind (fast) spiegelgleich */
const C = 23;
/** Unterkante der Terrasse nach Süden: bis hierher gilt die obere Höhe */
const RIM = 18;
/** Höhen dazu, in Viertelschritten: Hof, Friedhof und Brunnenhof 0, Terrasse und Kirche 4, der Chor eine Stufe darüber */
const HEIGHTS = MAP.map((row, z) => [...row].map((c) => (z > RIM ? (c === '^' && z === RIM + 1 ? 2 : 0) : c === 'c' || c === 'k' ? 5 : 4)).join(''));
/** Terrasse und Kirchenboden */
const UP = 1;

const at = (x: number, z: number): string => MAP[z]?.[x] ?? '#';

// ---------------------------------------------------------------- Böden

/** Wo das Regenwasser steht: Mitte und Halbmesser je Pfütze. Mit Bedacht gesetzt – dort, wo es etwas zu spiegeln gibt. */
const PUDDLES: [number, number, number, number][] = [
  // zu Füßen der Freitreppe: Rosette und Türme stehen darin kopf
  [23, 22.6, 4.6, 1.7],
  [19.6, 24.6, 1.5, 1.6],
  // vor dem Altar, wo man beginnt: der Kristall
  [23.6, 36.2, 2.6, 1.9],
  [20.8, 38.4, 1.5, 1.6],
  [27, 40.6, 1.5, 1.1],
  // links und rechts des Altars: Fackeln und Pfeiler
  [15.6, 31.6, 2.7, 1.5],
  [30.6, 30.6, 2.4, 1.5],
  // unter den Wasserspeiern der Stützmauer
  [13.4, 20, 2.4, 1.5],
  [33, 20.2, 2.2, 1.3],
  // vor dem südlichen Kreuzgang, auf dem Friedhof, am Becken
  [31.6, 41.6, 2.3, 1.2],
  [4, 28.6, 1, 1.7],
  [4, 40.4, 1.1, 1.3],
];
const puddle = (x: number, z: number): boolean => PUDDLES.some(([px, pz, rx, rz]) => ((x - px) / rx) ** 2 + ((z - pz) / rz) ** 2 < 1);
const wetCorner = (x: number, z: number): number => (puddle(x, z) ? 1 : 0);
/** Ringe zieht nur, wer im Wasser steht: in einer Pfütze (nicht im Gras daneben) oder im Becken */
const wet = (x: number, z: number): boolean => {
  const c = at(Math.floor(x), Math.floor(z));
  return c === '~' || (c === '.' && puddle(x, z));
};
const pave = (x: number, z: number): number => {
  const bits = wetCorner(x, z) | (wetCorner(x + 1, z) << 1) | (wetCorner(x, z + 1) << 2) | (wetCorner(x + 1, z + 1) << 3);
  return bits ? T.KH_WET0 + bits : T.KH_PAVE0 + Math.floor(h2(x + 5, z + 11) * 5);
};
/** Seiten der Zelle, an denen etwas anderes liegt: dort sitzt der Randstein (siehe tiles/abtei.ts) */
const sides = (x: number, z: number, same: string): number =>
  (same.includes(at(x, z - 1)) ? 0 : 1) | (same.includes(at(x + 1, z)) ? 0 : 2) | (same.includes(at(x, z + 1)) ? 0 : 4) | (same.includes(at(x - 1, z)) ? 0 : 8);
const soil = (x: number, z: number): number => {
  // auf dem Friedhof wächst das Gras bis an die Mauer, nur zum Weg hin liegt ein Stein
  const s = sides(x, z, x < 8 ? 'lOnqS#^' : 'lOnqS');
  if (s) return T.KH_BED0 + s;
  const r = h2(x + 2, z + 31);
  return r < 0.3 ? T.KH_TURF : r < 0.7 ? T.KH_TURF2 : T.KH_TURF3;
};
/** Unter dem Läufer und im Schachbrett daneben: Marmor */
const nave = (x: number, z: number): number => ((x + z) & 1 ? T.KH_MARBLE : T.KH_MARBLE2);
const rug = (x: number): number => (x === C - 2 ? T.KH_RUG_L : x === C + 1 ? T.KH_RUG_R : T.KH_RUG);

// ---------------------------------------------------------------- Mauern

const wallLow = (x: number, z: number): number => {
  const r = h2(x * 3 + 1, z * 5 + 2);
  return r < 0.09 ? T.RUNE_C : r < 0.18 ? T.RUNE_M : r < 0.3 ? T.KH_NICHE : r < 0.5 ? T.KH_IVY : T.BRICK;
};
const wallMid = (x: number, z: number): number => {
  const r = h2(x * 7 + 3, z * 3 + 5);
  return r < 0.4 ? T.KH_BLIND : r < 0.5 ? T.KH_LIT : r < 0.62 ? T.KH_IVY : T.BRICK2;
};
/** Obergeschoss des Kreuzgangs: über jedem Bogen ein Zwillingsfenster, hinter manchen brennt noch Licht */
const lit = (x: number, z: number): boolean => h2(x * 5 + 9, z * 11 + 1) < 0.34;
const storey = (x: number, z: number): number => (lit(x, z) ? T.KH_STOREY_LIT : T.KH_STOREY);
/** Mauern und Kreuzgang sind gleich hoch: das Dach läuft rings um den Hof durch */
const EAVES = 3.5;
const UPPER: Seg[] = [
  { y0: CEIL_H, y1: CEIL_H + LINTEL, tex: T.TRIM },
  { y0: CEIL_H + LINTEL, y1: 3, tex: storey },
  { y0: 3, y1: EAVES, tex: T.KH_EAVE },
];

/** Kirchenmauer von der Höhe h. Nach außen Quader und Lisenen, oben der Bogenfries – nach innen (man blickt nach Süden) das Schiff */
const church = (h: number, from = 0, edge: number[] = []): Seg[] => {
  const segs: Seg[] = [];
  for (let y = Math.floor(from); y < h; y++) {
    segs.push({
      y0: Math.max(y, from),
      y1: y + 1,
      tex: (x, _z, _dx, dz) => (dz === 1 ? (y === 0 ? T.KH_NAVE : y === 4 ? T.KH_NAVE3 : T.KH_NAVE2) : y === h - 1 ? T.KH_FRIES : edge.includes(x) ? T.KH_LISENE : y & 1 ? T.KH_FACE2 : T.KH_FACE),
    });
  }
  return segs;
};
const NAVE_H = 4.5;

const block = (h: number, side: number, top?: CellType['topTex']): CellType => ({ solid: true, height: h, ceil: 0, segs: [{ y0: 0, y1: h, tex: side }], topTex: top });

const CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: EAVES,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: wallLow },
      { y0: 1, y1: 2, tex: wallMid },
      { y0: 2, y1: 3, tex: T.BRICK2 },
      { y0: 3, y1: EAVES, tex: T.KH_EAVE },
    ],
  },
  P: {
    solid: true,
    height: EAVES,
    ceil: 0,
    segs: [{ y0: 0, y1: 1, tex: T.PILLAR }, { y0: 1, y1: CEIL_H, tex: T.PILLAR_TOP }, ...UPPER],
  },
  T: { solid: true, height: 8, ceil: 0, segs: church(8, 0, [11, 14, 31, 34]) },
  F: { solid: true, height: 5, ceil: 0, segs: church(5, 0, [15, 30]) },
  G: { solid: true, height: 6, ceil: 0, segs: church(6, 0, [18, 27]) },
  J: { solid: true, height: 7, ceil: 0, segs: church(7, 0, [20, 25]) },
  H: {
    solid: true,
    height: 5.5,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.KH_NAVE },
      { y0: 1, y1: 4, tex: T.KH_NAVE2 },
      { y0: 4, y1: NAVE_H, tex: T.KH_NAVE3 },
      { y0: NAVE_H, y1: 5.5, tex: T.KH_FACE },
    ],
  },
  C: {
    solid: true,
    height: NAVE_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.KH_COL },
      { y0: 1, y1: 4, tex: T.KH_SHAFT },
      { y0: 4, y1: NAVE_H, tex: T.KH_CAPITAL },
    ],
  },
  b: block(0.5, T.KH_BALU, T.KH_CAP),
  S: block(0.5, T.KH_SOCKEL, T.KH_CAP),
  q: block(0.5, T.KH_GRAVE, (_x, z) => (at(_x, z - 1) === 'q' ? T.KH_EFFIGY2 : T.KH_EFFIGY)),
  n: block(0.25, T.KH_TURF3, T.KH_TURF3),
  p: { ...block(0.5, T.KH_PEW, T.KH_PEWTOP), roofTex: T.KH_VAULT },
  k: { ...block(0.5, T.KH_SHRINE, T.KH_SHRINETOP), roofTex: T.KH_VAULT },
  '.': { solid: false, height: 0, ceil: 0, floorTex: pave },
  l: { solid: false, height: 0, ceil: 0, floorTex: soil },
  '~': { solid: false, height: 0, ceil: 0, floorTex: (x, z) => T.KH_POOL0 + sides(x, z, '~S') },
  ',': { solid: false, height: 0, ceil: CEIL_H, floorTex: (x, z) => ((x + z) & 1 ? T.KH_WALK : T.KH_WALK2), over: EAVES, lintel: UPPER },
  a: { solid: false, height: 0, ceil: CEIL_H, floorTex: T.KH_WALK, over: EAVES, lintel: UPPER },
  g: { solid: false, height: 0, ceil: 2.5, floorTex: T.KH_WALK2, over: EAVES, lintel: [{ y0: 2.5, y1: 3, tex: T.TRIM }, UPPER[2]] },
  t: { solid: false, height: 0, ceil: 0, floorTex: (x, z) => (h2(x + 1, z + 7) < 0.6 ? T.KH_TERR : T.KH_TERR2) },
  '^': { solid: false, height: 0, ceil: 0, floorTex: T.KH_STEP, stair: [0, -1], riserTex: T.KH_RISER },
  d: { solid: false, height: 0, ceil: 2.5, floorTex: rug, over: 7, lintel: church(7, 2.5) },
  e: { solid: false, height: 0, ceil: 1.75, floorTex: T.KH_DAIS, over: 5, lintel: church(5, 1.75) },
  m: { solid: false, height: 0, ceil: NAVE_H, floorTex: nave, ceilTex: T.KH_VAULT },
  r: { solid: false, height: 0, ceil: NAVE_H, floorTex: rug, ceilTex: T.KH_VAULT },
  c: { solid: false, height: 0, ceil: NAVE_H - 0.25, floorTex: (x, z) => (x >= C - 2 && x <= C + 1 && z > 1 ? rug(x) : T.KH_DAIS), ceilTex: T.KH_VAULT },
};

// ---------------------------------------------------------------- Licht

const dim = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
/** Licht aus Flammen und Fenstern, das als Requisite dasteht (sprite '' = hier nur der Schein) */
const shine = (x: number, y: number, z: number, radius: number, col: RGB, k: number): LightDef => ({ x, y, z, radius, col: dim(col, k), sprite: '', sx: x, sy: 0, sz: z, phase: x * 1.7 + z });

function lights(): LightDef[] {
  const L: LightDef[] = [];
  /** Fackel samt Gegenstück auf der anderen Seite des Hofs – dort brennt sie in der anderen Farbe */
  const pair = (x: number, z: number, dx: number, dz: number, kind: 'm' | 'c' | 'o', y = 0.82): void => {
    L.push(torch(x, z, dx, dz, kind, y));
    L.push(torch(2 * C - x, z, -dx, dz, kind === 'm' ? 'c' : kind === 'c' ? 'm' : 'o', y));
  };
  // Kristall über dem Altar
  L.push({ x: C, y: 1.5, z: 31, radius: 9, col: VIOLET, sprite: 'crystal', sx: C, sy: 0.72, sz: 31, phase: 0 });
  // Glutfackeln an den vier großen Pfeilern
  pair(17, 26, 1, 0, 'o', 1.0);
  pair(17, 37, 1, 0, 'o', 1.0);
  // Neonfackeln am Kreuzgang, dem Hof zugewandt
  pair(11, 22.5, 1, 0, 'm');
  pair(11, 28.5, 1, 0, 'c');
  pair(11, 34.5, 1, 0, 'm');
  pair(11, 40.5, 1, 0, 'c');
  pair(13.5, 43, 0, -1, 'm');
  pair(19.5, 43, 0, -1, 'c');
  // am Portal und an den Türmen
  pair(20.5, 14, 0, 1, 'c', UP + 1.05);
  pair(13, 15, 0, 1, 'm', UP + 0.82);
  // Laternen im Kreuzgang
  for (const [x, z] of [
    [9, 20.6],
    [9, 31.5],
    [37, 20.6],
    [37, 31.5],
    [9, 44.6],
    [37, 44.6],
    [16.5, 44.6],
    [29.5, 44.6],
  ]) {
    L.push({ x, y: 1.0, z, radius: 5.2, col: dim(LIME, 0.8), sprite: 'lamp', sx: x, sy: CEIL_H - 14 / 32, sz: z, phase: x + z });
  }
  // das Siegel am Tor
  L.push(shine(C, 1.3, 46.9, 5.5, VIOLET, 0.9));
  // Friedhof: Totenlichter in Geistergrün, die Laterne des Mönchs, Opferkerzen auf den Tumben
  L.push(torch(1, 23.5, 1, 0, 'g'), torch(1, 37.5, 1, 0, 'g'));
  // ... und je eine an den Seitentreppen: unten zum Hof hin, oben neben den Bannern
  L.push(torch(7, 20.5, -1, 0, 'c'), torch(39, 20.5, 1, 0, 'm'), torch(3.5, 14, 0, 1, 'o', UP + 0.82), torch(42.5, 14, 0, 1, 'o', UP + 0.82));
  L.push(shine(1.9, 0.9, 31, 4.2, AMBER, 0.75), shine(4.6, 0.7, 43.6, 4.6, GHOST, 0.6), shine(2, 1.4, 45, 4, CYAN, 0.55));
  // Brunnenhof: das Wasser leuchtet, an der Außenmauer brennen Fackeln
  L.push(shine(42, 1.7, 32, 7.5, CYAN, 1.15));
  L.push(torch(45, 26.5, -1, 0, 'm'), torch(45, 37.5, -1, 0, 'm'));
  L.push(shine(42, 0.9, 42.9, 5, AMBER, 0.7));
  // die blühenden Bäume
  L.push(shine(13.5, 2.2, 24.5, 4.6, MAGENTA, 0.6), shine(32.5, 2.2, 28.5, 4.6, MAGENTA, 0.6), shine(32.5, 2.2, 35.5, 4.6, MAGENTA, 0.6));
  // Laternen der beiden Mönche an der Treppe
  L.push(shine(17.6, UP + 1.3, 18.9, 5, AMBER, 0.9), shine(28.4, UP + 1.3, 18.9, 5, AMBER, 0.9));
  // Kirche: Kronleuchter, Standleuchter am Hochaltar, Opferkerzen am Eingang
  L.push(shine(C, UP + 2.5, 5, 10, AMBER, 1.15), shine(C, UP + 2.5, 9.4, 10, AMBER, 1.05));
  L.push(shine(19.6, UP + 1.9, 1.7, 4.8, AMBER, 0.8), shine(26.4, UP + 1.9, 1.7, 4.8, AMBER, 0.8));
  L.push(shine(15.7, UP + 0.8, 10.9, 3.6, AMBER, 0.7), shine(30.3, UP + 0.8, 10.9, 3.6, AMBER, 0.7));
  return L;
}

/** Die Farben der Lanzettfenster (kh_lanz0..2), wie sie auf den Boden fallen */
const PANES: RGB[] = [
  [0.55, 0.3, 1],
  [0.15, 0.75, 1],
  [1, 0.2, 0.75],
];
/** Fenster in den Seitenwänden des Schiffs: z und Art; im Osten sitzt gegenüber die nächste Farbe */
const NAVE_WINDOWS: [number, number][] = [
  [2.1, 1],
  [4.6, 2],
  [7.5, 0],
  [10.3, 1],
];

/** Festes Licht: was durch bunte Scheiben fällt – mit Schatten von Pfeilern und Bänken */
function fixed(): FixedLight[] {
  const L: FixedLight[] = [];
  const spot = (x: number, y: number, z: number, dx: number, dy: number, dz: number, cone: number, radius: number, col: RGB, k: number): void => {
    const l = Math.hypot(dx, dy, dz);
    L.push({ x, y, z, radius, col: dim(col, k), dir: [dx / l, dy / l, dz / l], cone });
  };
  for (const [z, kind] of NAVE_WINDOWS) {
    spot(15.2, UP + 3.4, z, 1, -1.05, 0, 0.5, 8, PANES[kind], 1.5);
    spot(30.8, UP + 3.4, z, -1, -1.05, 0, 0.5, 8, PANES[(kind + 1) % 3], 1.5);
  }
  // das Chorfenster wirft sein Bild den Mittelgang hinab
  spot(C, UP + 3.4, 1.2, 0, -0.55, 1, 0.75, 11, [1, 0.3, 0.8], 1.5);
  spot(C - 1.4, UP + 3, 1.2, -0.3, -0.9, 1, 0.55, 7, [0.2, 0.7, 1], 1.1);
  spot(C + 1.4, UP + 3, 1.2, 0.3, -0.9, 1, 0.55, 7, [0.2, 0.7, 1], 1.1);
  // Schein von unten auf die Schauseite: Violett an den Türmen, Blau am Giebel – sonst wäre die Kirche nur ein Schattenriss
  for (const s of [-1, 1]) {
    spot(C + s * 10, UP + 0.2, 17.4, 0, 1, -0.75, 1.1, 11, [0.5, 0.24, 0.95], 1.5);
    spot(C + s * 5, UP + 0.2, 17.2, 0, 1, -0.8, 1.1, 9, [0.2, 0.42, 0.95], 1.3);
  }
  spot(C, UP + 2.8, 16.6, 0, 1, -0.8, 1.0, 9, [0.45, 0.3, 1], 1.2);
  // die Rosette leuchtet auf Terrasse und Treppe hinaus
  spot(C, UP + 5, 14.4, 0, -1, 0.75, 0.75, 12, [0.95, 0.3, 0.95], 1.7);
  // die Schallöffnungen der Türme
  for (const x of [13, 33]) spot(x, UP + 4.6, 15.2, 0, -1, 0.5, 0.6, 8, VIOLET, 0.9);
  // Obergeschoss: ein violetter Schimmer unter jedem erleuchteten Fenster
  for (let z = RIM + 1; z < 46; z++) {
    if (lit(10, z)) spot(11.1, 2.6, z + 0.5, 0.7, -1, 0, 0.8, 4.4, VIOLET, 0.5);
    if (lit(35, z)) spot(34.9, 2.6, z + 0.5, -0.7, -1, 0, 0.8, 4.4, VIOLET, 0.5);
  }
  for (let x = 11; x < 35; x++) if (lit(x, 43)) spot(x + 0.5, 2.6, 42.9, 0, -1, -0.7, 0.8, 4.4, VIOLET, 0.5);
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
  /** hängt flach an einer Wand */
  const wall = (sprite: string, x: number, y: number, z: number, w: number, face: [number, number], more: Partial<PropDef> = {}): void => void P.push({ sprite, x, y, z, w: px(w), face, ...more });
  const far = { far: true };

  // ---- die Kirche von außen
  const FRONT = 14.03;
  wall('kh_rosette', C, UP + 3.5, FRONT, 92, SOUTH, { ...far, glow: 0.35 });
  wall('kh_wimperg', C, UP + 2.42, FRONT + 0.05, 150, SOUTH, far);
  put('kh_kreuz', C, UP + 7, 13.5, 36, far);
  for (const s of [-1, 1]) {
    const m = (x: number): number => C + s * (C - x);
    wall('kh_lanz0', m(17), UP + 2.1, FRONT, 30, SOUTH, { ...far, glow: 0.2 });
    wall('kh_lanz2', m(19), UP + 2.5, FRONT, 30, SOUTH, { ...far, glow: 0.2 });
    wall('kh_lanz1', m(13), UP + 2, 15.03, 30, SOUTH, { ...far, glow: 0.2 });
    wall('kh_glocke', m(13), UP + 4.5, 15.03, 66, SOUTH, { ...far, glow: 0.15 });
    put('kh_helm', m(13), UP + 8, 13.5, 122, far);
    put('kh_fiale', m(15.5), UP + 5, 13.5, 20, far);
    put('kh_fiale', m(18.5), UP + 6, 13.5, 20, far);
    put('kh_fiale', m(20.5), UP + 7, 13.5, 20, far);
    // Fialen an den Ecken der Türme
    put('kh_fiale', m(11.3), UP + 8, 14.7, 20, far);
    put('kh_fiale', m(14.7), UP + 8, 14.7, 20, far);

    // ---- Terrasse: Mönche an der Treppe, Engel vor der Mauer, Banner, Efeu über der Brüstung
    put('kh_moench', m(17.5), UP + 0.5, 18.5, 34, { frames: 2, rate: 5, phase: s });
    put('kh_engel', m(7.5), UP + 0.5, 14.5, 66);
    wall('kh_banner', m(9.7), UP + 2.95, 14.04, 34, SOUTH, { hang: true, frames: 4, rate: 3, phase: s, wind: true });
    wall('kh_banner', m(5.3), UP + 2.95, 14.04, 34, SOUTH, { hang: true, frames: 4, rate: 3, phase: s + 2, wind: true });
    wall('kh_efeu1', m(11.9), UP + 0.52, 19.05, 60, SOUTH, { hang: true });
    wall('kh_efeu0', m(16.6), UP + 0.52, 19.05, 44, SOUTH, { hang: true });
    wall('kh_maul', m(13.5), 0.34, 19.06, 24, SOUTH);
    P.push({ sprite: '', x: m(13.5), y: 0.44, z: 19.3, w: 0, emit: 'drip', rate: 1.3, phase: s * 0.37 });

    // ---- der Hof: auf jedem großen Pfeiler ein Wasserspeier, an den Schauseiten die Banner des Ordens
    for (const z of [26, 37]) {
      put('kh_speier', m(16), 2.5, z, 58);
      wall('kh_banner', m(16), 2.42, z + 1.04, 34, SOUTH, { hang: true, frames: 4, rate: 3, phase: s + z, wind: true });
      wall('kh_banner', m(16), 2.42, z - 1.04, 34, NORTH, { hang: true, frames: 4, rate: 3, phase: s + z + 1, wind: true });
    }
    // Rosen in den Ecken der Beete
    for (const [x, z, k] of [
      [18.3, 23.7, 0],
      [18.3, 28.3, 1],
      [13.7, 28.2, 0],
      [18.3, 34.7, 1],
      [18.3, 39.3, 0],
      [13.8, 34.6, 0],
      [13.8, 39.3, 1],
    ]) {
      put('kh_rosen' + (s > 0 ? 1 - k : k), m(x), 0, z, 40, { glow: 0.1 });
    }
    // Efeu vom Dach des Kreuzgangs
    for (const [z, k] of [
      [21.2, 1],
      [26.6, 0],
      [33, 1],
      [38.6, 0],
    ]) {
      wall('kh_efeu' + k, m(11.04), k ? 2.06 : 1.56, z + s * 0.4, k ? 60 : 44, s < 0 ? EAST : WEST, { hang: true });
    }
  }
  for (const [x, z, k] of [
    [13.4, 26, 0],
    [17.6, 25, 1],
    [14.6, 38.8, 0],
    [17.4, 36, 1],
    [28.5, 24.4, 0],
    [31.4, 26.9, 1],
    [28.6, 38, 1],
    [30.4, 34.6, 0],
    [2.6, 22.6, 0],
    [1.6, 28.7, 1],
    [5.6, 27, 0],
    [6.3, 29.3, 1],
    [2.5, 34, 1],
    [5.5, 36, 0],
    [1.5, 41, 0],
    [5.7, 41.4, 1],
    [2.4, 43.5, 0],
  ]) {
    put('kh_gras' + k, x, 0, z, 24);
  }
  // Bäume: zwei blühen im Osten, einer im Westen – ihre Blätter liegen auf dem Pflaster und im Wasser
  put('kh_baum1', 13.5, 0.22, 24.5, 118);
  put('kh_baum1', 32.5, 0.22, 28.5, 118);
  put('kh_baum1', 32.5, 0.22, 35.5, 118);
  for (const [x, z, r] of [
    [12, 26.4, 0],
    [14.6, 22.2, 1.3],
    [31.6, 30, 2.2],
    [33.6, 26.4, 0.7],
    [31, 33, 4],
    [33.7, 37.4, 3],
  ]) {
    P.push({ sprite: 'kh_blaetter', x, y: 0.012, z, w: 1.5, flat: true, rot: r });
  }
  // Maßwerk in jedem Bogen des Kreuzgangs, zum Hof hin
  for (let z = RIM + 1; z < 44; z++) {
    if (at(10, z) === 'P' && at(10, z + 3) === 'P') {
      wall('kh_masswerk', 10.96, CEIL_H, z + 2, 64, EAST, { hang: true });
      wall('kh_masswerk', 35.04, CEIL_H, z + 2, 64, WEST, { hang: true });
    }
  }
  for (let x = 9; x < 36; x++) if (at(x, 43) === 'P' && at(x + 3, 43) === 'P') wall('kh_masswerk', x + 2, CEIL_H, 43.04, 64, NORTH, { hang: true });
  // vom Dach tropft es noch in die Pfützen
  for (const [x, y, z, rate] of [
    [11.3, 3.4, 20.4, 0.55],
    [34.6, 3.4, 20.6, 0.42],
    [16.6, 2.4, 31, 0.36],
    [30.8, 2.6, 31.2, 0.5],
    [31.8, 3.2, 42.4, 0.45],
    [22.6, 4.2, 36.4, 0.3],
    [24.6, 4.2, 35.6, 0.23],
    [21.2, 4, 22.8, 0.27],
    [25.8, 4, 22.2, 0.33],
  ]) {
    P.push({ sprite: '', x, y, z, w: 0, emit: 'drip', rate, phase: x * 1.37 });
  }
  // das verschlossene Tor im Süden
  wall('kh_tor', C, 0, 47.96, 192, NORTH, { glow: 0.1 });

  // ---- Friedhof
  for (const [k, x, z] of [
    [0, 1.5, 22.7],
    [1, 2.4, 24.8],
    [4, 1.5, 28.4],
    [3, 5.7, 22.6],
    [1, 6.3, 27.6],
    [2, 5.4, 28.8],
    [0, 6.4, 33],
    [3, 2.4, 33.2],
    [1, 1.4, 35],
    [2, 2.5, 36.4],
    [0, 5.5, 39.6],
    [4, 6.4, 40.8],
    [1, 1.5, 39.8],
    [3, 2.6, 41.8],
    [1, 5.4, 43.2],
    [2, 6.3, 44.6],
  ]) {
    put('kh_grab' + k, x, 0, z, [28, 24, 26, 24, 22][k]);
  }
  put('kh_baum0', 1.6, 0.22, 26.5, 118);
  put('kh_baum0', 6.4, 0.22, 34.5, 118);
  put('kh_engel', 1.5, 0.5, 45.5, 66);
  put('kh_kerzen', 1.5, 0.5, 30.7, 38, { frames: 3, rate: 8 });
  put('kh_kerzen', 6.5, 0.5, 31.4, 38, { frames: 3, rate: 8, phase: 1 });
  put('kh_kerzen', 4.6, 0, 43.8, 38, { frames: 3, rate: 8, phase: 2 });
  for (const [x, z] of [
    [2, 33],
    [5.8, 40],
    [2.2, 23.6],
  ]) {
    P.push({ sprite: '', x, y: 0, z, w: 0, emit: 'mist' });
  }

  // ---- Brunnenhof: der Brunnen auf seinem Sockel im Becken, zwei Engel, Bänke aus Rosen
  put('kh_brunnen', 42, 0.5, 32, 72, { frames: 3, rate: 9, glow: 0.05 });
  // der Sockel läuft über
  for (const [x, z] of [
    [40.9, 31.4],
    [40.92, 32.7],
    [43.08, 31.6],
    [43.1, 32.4],
    [41.4, 33.1],
    [42.6, 33.08],
    [41.7, 30.9],
    [42.5, 30.92],
  ]) {
    P.push({ sprite: '', x, y: 0.5, z, w: 0, emit: 'drip', rate: 1.15 + ((x * 7) % 1) * 0.5, phase: x + z });
  }
  for (const [x, z] of [
    [41, 27.5],
    [43, 36.6],
    [41.4, 38.6],
  ]) {
    P.push({ sprite: '', x, y: 0, z, w: 0, emit: 'mist' });
  }
  put('kh_engel', 39.5, 0.5, 43.5, 66);
  put('kh_engel', 44.5, 0.5, 43.5, 66);
  put('kh_leuchter', 42, 0, 42.4, 38, { frames: 3, rate: 8 });
  for (const [x, z, k] of [
    [39.4, 22.4, 0],
    [44.5, 22.6, 1],
    [44.6, 28.8, 0],
    [44.6, 34.8, 1],
    [44.6, 40.6, 0],
    [39.4, 41, 1],
  ]) {
    put('kh_rosen' + k, x, 0, z, 40, { glow: 0.1 });
  }
  wall('kh_efeu1', 44.96, 2.6, 24.2, 60, WEST, { hang: true });
  wall('kh_efeu1', 44.96, 2.9, 31.5, 60, WEST, { hang: true });
  wall('kh_efeu1', 1.04, 2.8, 33, 60, EAST, { hang: true });
  wall('kh_efeu0', 1.04, 2.4, 42.4, 44, EAST, { hang: true });

  // ---- die Kirche von innen
  wall('kh_chor', C, UP + 0.85, 1.03, 128, SOUTH, { glow: 0.3 });
  for (const [z, kind] of NAVE_WINDOWS) {
    wall('kh_lanz' + kind, 15.03, UP + 1.5, z, 30, EAST, { glow: 0.25 });
    wall('kh_lanz' + ((kind + 1) % 3), 30.97, UP + 1.5, z, 30, WEST, { glow: 0.25 });
  }
  put('kh_luester', C, UP + NAVE_H, 5, 84, { hang: true, frames: 3, rate: 8 });
  put('kh_luester', C, UP + NAVE_H, 9.4, 84, { hang: true, frames: 3, rate: 8, phase: 1 });
  put('kh_kerzen', 22.4, UP + 0.75, 1.5, 38, { frames: 3, rate: 8 });
  put('kh_kerzen', 23.7, UP + 0.75, 1.5, 38, { frames: 3, rate: 8, phase: 2 });
  for (const s of [-1, 1]) {
    put('kh_leuchter', C + s * 3.4, UP + 0.25, 1.6, 38, { frames: 3, rate: 8, phase: s });
    put('kh_kerzen', C + s * 7.4, UP, 11.4, 38, { frames: 3, rate: 8, phase: s });
    for (const z of [3.5, 9.5]) wall('kh_banner', C + s * 4.5, UP + 3.6, z + 0.54, 34, SOUTH, { hang: true, frames: 4, rate: 1.4, phase: s + z });
  }
  put('kh_pult', C - 2.6, UP + 0.25, 3.3, 38, { tint: [0.42, 0.4, 0.46] });
  return P;
}

/** Wo Raben hocken: auf Mauerkronen, Standbildern, Grabsteinen, Brüstung und Altar */
const RAVENS: [number, number, number][] = [
  [1.5, 1.05, 28.45],
  [16, 4, 26.05],
  [6.3, 1.05, 27.65],
  [30, 4, 37.05],
  [7.6, 3.5, 30.5],
  [19.4, UP + 0.5, 18.5],
  [2.4, 1.1, 33.25],
  [13.5, UP + 0.5, 18.5],
  [38.4, 3.5, 28.6],
  [32.6, UP + 0.5, 18.5],
  [12.5, 1, 30.4],
  [22.4, 0.5, 30.4],
  [33.5, 1, 31.4],
  [16.5, 1, 41.5],
  [7.5, 3.5, 40.2],
  [29.4, 1, 22.5],
  [5.4, 0.95, 43.25],
  [29.5, 1, 41.5],
  [44.4, 3.5, 21.4],
  [38.6, 3.5, 40.4],
];

export const GRUFT: ArenaDef = {
  id: 'gruft',
  name: 'DER KLOSTERHOF',
  where: 'IM KLOSTERHOF',
  unlockWave: 0,
  // (zum Einstieg kürzer: mit dem zweiten Fürsten ist sie bezwungen, und die Glutkrypta steht offen)
  waves: UNLOCK_WAVE,
  // Spielprobe: hier trägt man als Erstes die neuen Waffen (docs/waffensystem.md, Schritt 1)
  belt: true,
  cells: CELLS,
  map: MAP,
  heights: HEIGHTS,
  lintelTex: T.TRIM,
  rimTex: T.KH_RETAIN,
  capTex: T.KH_CAP,
  flanks: true,
  stacked: true,
  // im Süden des Hofs: der Blick geht über Pfütze und Altar die Treppe hinauf zur Kirche, über ihr steht der Mond
  start: { x: C, z: 40, yaw: -Math.PI / 2 },
  altar: { x: C, z: 31 },
  spawnPath: 34,
  lightBudget: 36,
  wet,
  ravens: RAVENS,
  // Spiegel, mit Bedacht: im Freien nur, wo Wasser steht (Pfützen, Becken – von der Terrasse aus sieht man sie auch), und der Marmor der Kirche
  mirrors: [
    { y: 0, x0: 0, z0: 14, x1: 46, z1: 48, k: 0.95, sky: true },
    { y: UP, x0: 14, z0: 0, x1: 32, z1: 14, k: 0.95 },
  ],
  theme: {
    fog: [0.045, 0.022, 0.085],
    fogDensity: 0.034,
    ambient: [0.125, 0.11, 0.2],
    moonDir: [0.42, 0.78, 0.46],
    moonCol: [0.17, 0.22, 0.38],
    glow: [0, 0, 0],
    // fast schwarzer Zenit, violett glimmender Horizont, Polarlicht in Türkis -> Magenta
    sky: {
      top: [0.012, 0.008, 0.04],
      horizon: [0.2, 0.05, 0.26],
      auroraA: [0.1, 0.95, 0.65],
      auroraB: [0.85, 0.2, 0.95],
      moon: [0.56, 0.66, 0.86],
      moonDark: [0.36, 0.44, 0.7],
      halo: [0.2, 0.28, 0.55],
      ridge: [0.022, 0.012, 0.045],
    },
  },
  lights,
  fixed,
  props,
};
