// Arena 2: der Mahlstrom – die ertrunkene Abtei am Grund des Meeres.
import type { ArenaDef, BellDef, FixedLight, LightDef, PropDef, StarDef } from '../arena-def';
import { CEIL_H, type CellType, LINTEL, type Seg, h2 } from '../arena';
import { T } from '../../art/tiles/ids';
import { UNLOCK_WAVE } from '../data/waves';
import type { RGB } from '../../gfx/renderer';
import { AMBER, AQUA, CYAN, GHOST, MAGENTA, ORANGE, VIOLET, torch } from './common';

/**
 * Das Schwesterkloster des Klosterhofs. Ein Mahlstrom hat es verschlungen: Es steht am Grund seines Trichters, und ringsum kreist das Meer
 * als Wand. In der Mitte der Spiegelhof: ein Ring aus stillem Wasser um die Insel mit dem Altar, an den Ecken vier Glockentürme (siehe
 * mechanics/glocken.ts und `bells`), an drei Seiten der Kreuzgang. Im Norden steigt die Freitreppe zur Terrasse, dort steht die Abteikirche. Links
 * und rechts des Portals bricht das Meer aus ihrer Mauer, läuft über die Terrasse und stürzt neben der Treppe in den Hof. Ihr Schiff ist aufgerissen,
 * die Nordwand eingestürzt: Über dem Hochaltar steht der Wirbel mit dem Mond (art/himmel/mahlstrom).
 *
 * Die Nebenräume sind klein, und jeder hat am Ende seiner Achse genau einen Blickfang, dem alles andere dient: in der Schreibstube neben der Kirche
 * das große Fenster zwischen den Schädelregalen, in der Grotte der Kristall im See, auf dem Friedhof (Westen) der Schädel des Riesen, der einem aus
 * dem Flutgrab nachsieht (`gazers`), im Hafen (Osten, ein Stockwerk tiefer) der Engel vor dem Wassersturz, im überfluteten Saal (Süden) der König vor
 * der Rose. Von jedem führen mindestens zwei Wege zurück.
 *
 * Kartenzeichen:
 *   # Mauer   % Hafenmauer   F ... durch die das Meer bricht   H Mauer von Kirche und Saal   2 3 4 5 ... eingestürzt, so hoch
 *   G J U T Schauseite (Mauer, Giebel, Türme)   V ... aus der das Wasser stürzt   x Rinne   X ihr Fall neben der Treppe
 *   . Pflaster   y Insel   : Runenring   B Altar   O Glockenturm   W Mäuerchen   l Erde, Gras   n Wurzelstock
 *   , Kreuzgang   P sein Pfeiler   a v Durchgang   t Terrasse   b Brüstung   w Treppenwange   ^ < Treppen
 *   o Mittelschiff   m Seitenschiff   r Läufer   c Chor   k Hochaltar   C Bündelpfeiler   p Bank   d Portal   e Seitentür   q Grabmal
 *   s Schreibstube   M ihr Mittelgang   R Regal   g Grotte   L ihr See   E der Fels darin   j Torkapelle   Q ihr Pfeiler   ~ Flutgrab   Z Hügel
 *   i Kai   = Hafenbecken   u Steg   N Schiff   Y Sockel   f der Saal, überflutet   1 sein Dammweg   6 Estrade   z Tafel   I A seine Türen
 */
const MAP = [
  '#################HHHHHH54322222222345HHHHHH##############',
  '#################HmmmmmCcccckkkkccccCmmmmmH##############',
  '####ssRRsssRRss##HmmqmmoccccccccccccommqmmH####ggggggg###',
  '####ssRRsssRRss##HmmqmmCccccccccccccCmmqmmH##gggggggLLLg#',
  '####MMMMMMMMMMM##HmmmmmooooorrrrooooommmmmH##ggggggLLLLL#',
  '####MMMMMMMMMMMvvvmmmmmooooorrrrooooommmmmvvvggggggLLLEE#',
  '####MMMMMMMMMMMvvvmmmmmCopporrrroppoCmmmmmvvvggggggLLLEE#',
  '####MMMMMMMMMMM##HmmmmmooooorrrrooooommmmmH##ggggggLLLLL#',
  '####ssRRsssRRss##HmmmmmoopporrrroppoommmmmH##gggggggLLLg#',
  '####ssRRsssRRss##HmmmmmCoooorrrrooooCmmmmmH###ggggggggg##',
  '########vvv######HmmmmmooooorrrrooooommmmmH######vvv#####',
  '########vvv##TTTTTmmmmmooooorrrrooooommmmmTTTTT##vvv#####',
  '########vvv##TTTTTGGeeGVVJUddddddUJVVGeeGGTTTTT##vvv#####',
  '########vvv##TTTTTGGeeGVVJUddddddUJVVGeeGGTTTTT##vvv#####',
  '#####ttttttttTTTTTtttttxxttttttttttxxtttttTTTTTtttttttt##',
  '#####ttttttttttttttttttxxttttttttttxxtttttttttttttttxxx##',
  '#####ttttttttttttttttttxxttttttttttxxtttttttttttttttxYx##',
  '#####ttttttttttttttttttxxttttttttttxxtttttttttttttttxxx##',
  '#####ttttttttttttttttttxxtSttttttStxxtttttttttttttttttt##',
  '#####w^^^^wbbbbbbbbbbbwXX^^^^^^^^^^XXwbbbbbbbbbbb%^^^^%%%',
  '#####w^^^^w##,,,......wXX^^^^^^^^^^XXw......,,,%%%^^^^%%%',
  '#####w^^^^w##,,P......wXX^^^^^^^^^^XXw......P,,%%%^^^^%%%',
  '#####ll..ll##,,,.......xx..........xx.......,,,%%%^^^^%%%',
  '#####ll..ll##,,,...llll..WW......WW..llll...,,,%%%^^^^%%%',
  '#####nl..ll##,,P..llllll............llllll..P,,%%iiiiii%%',
  '#####ll..llaa,,,..llOOll............llOOll..,,,%%iii===%%',
  '#####ll..llaa,,,..llOOl..............lOOll..,,,%%iii===%%',
  '#####ll..ll##,,P..llll................llll..P,,%%iii===%%',
  '#####ll..ln##,,,...ll........yy........ll...,,,<<iii==N%%',
  '#####QjjjjQ##,,,...........yyyyyy...........,,,<<iii=NN%%',
  '#####qjjjjq##,,P..........y::::::y..........P,,%%iii=NN%%',
  '#####qjjjjq##,,,..........y:yyyy:y..........,,,%%iii=NN%%',
  '#####QjjjjQ##,,,...W.....yy:yBBy:yy.....W...,,,%%iii==N%%',
  '#####ll..ll##,,P...W.....yy:yBBy:yy.....W...P,,%%iiiuu=%%',
  '#####ll..ll##,,,..........y:yyyy:y..........,,,%%iiiuu=%%',
  '#####ll..ln##,,,..........y::::::y..........,,,%%iii===%%',
  '#####ll..ll##,,P...........yyyyyy...........P,,%%iii===%%',
  '#####llllll##,,,...ll........yy........ll...,,,%%iii===%%',
  '#####nlllllaa,,,..llll................llll..,,,<<iii===%%',
  '#####llllllaa,,P..llOOl..............lOOll..P,,<<iii===%%',
  '#####l~~~~l##,,,..llOOll............llOOll..,,,%%======%%',
  '#####~~~~~~##,,,..llllll............llllll..,,,%%======%%',
  '#####~~~~~~##,,P...llll..............llll...P,,%%======%%',
  '#####~~ZZ~~##,,,........WW........WW........,,,%%======%%',
  '#####~~ZZ~~##,,,............................,,,%%==YY==%%',
  '#####~~~~~~##,,P,,P,,P,,P,,P....P,,P,,P,,P,,P,,%%======%%',
  '#############,,,,,,,,,,,,,,,....,,,,,,,,,,,,,,,%%FFFFFF%%',
  '#############,,,,,,,,,,,,,,,....,,,,,,,,,,,,,,,%%%%%%%%%%',
  '#####################HHAAHHHIIIIHHHAAHH##################',
  '#####################Hffffff1111ffffffH##################',
  '#####################Hffffff1111ffffffH##################',
  '#####################HfCffzf1111fzffCfH##################',
  '#####################Hffffzf1111fzffffH##################',
  '#####################Hffffzf1111fzffffH##################',
  '#####################HfCffzf1111fzffCfH##################',
  '#####################Hffffff1111ffffffH##################',
  '#####################Hff666666666666ffH##################',
  '#####################Hff666666666666ffH##################',
  '#####################HHHHHHHHHHHHHHHHHH##################',
];
/** Höhen dazu, in Viertelschritten (nach 9 geht es mit : ; weiter): Hafen 0, Hof 4, Terrasse und Kirche 10, der Chor eine Stufe darüber */
const HEIGHTS = [
  ':::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::;;;;;;;;;;;;:::::::::::::::::::::',
  '::::::::::::::::::::::::;;;;;;;;;;;;:::::::::::::::::::::',
  '::::::::::::::::::::::::;;;;;;;;;;;;::::::::::::::::999::',
  ':::::::::::::::::::::::::::::::::::::::::::::::::::99999:',
  ':::::::::::::::::::::::::::::::::::::::::::::::::::99999:',
  ':::::::::::::::::::::::::::::::::::::::::::::::::::99999:',
  ':::::::::::::::::::::::::::::::::::::::::::::::::::99999:',
  '::::::::::::::::::::::::::::::::::::::::::::::::::::999::',
  ':::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  ':::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  ':::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  ':::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  ':::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  ':::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  ':::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  ':::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  ':::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  ':::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  ':::::488884:::::::::::4448888888888444:::::::::::08888000',
  '444444666644444444444444466666666664444444444440006666000',
  '444444444444444444444444444444444444444444444440004444000',
  '444444444444444444444444444444444444444444444440002222000',
  '444444444444444444444444444444444444444444444440000000000',
  '444444444444444444444444444444444444444444444440000000000',
  '444444444444444444444444444444444444444444444440000000000',
  '444444444444444444444444444444444444444444444440000000000',
  '444444444444444444444444444444444444444444444440000000000',
  '444444444444444444444444444445544444444444444442000000000',
  '444444444444444444444444444555555444444444444442000000000',
  '444444444444444444444444445555555544444444444440000000000',
  '444444444444444444444444445555555544444444444440000000000',
  '444444444444444444444444455555555554444444444440000000000',
  '444444444444444444444444455555555554444444444440000000000',
  '444444444444444444444444445555555544444444444440000000000',
  '444444444444444444444444445555555544444444444440000000000',
  '444444444444444444444444444555555444444444444440000000000',
  '444444444444444444444444444445544444444444444440000000000',
  '444444444444444444444444444444444444444444444442000000000',
  '444444444444444444444444444444444444444444444442000000000',
  '444444333344444444444444444444444444444444444440000000000',
  '444443222234444444444444444444444444444444444440000000000',
  '444442222224444444444444444444444444444444444440000000000',
  '444442222224444444444444444444444444444444444440000000000',
  '444442222224444444444444444444444444444444444440000000000',
  '444442222224444444444444444444444444444444444440000000000',
  '444444444444444444444444444444444444444444444440000000000',
  '444444444444444444444444444444444444444444444440000000000',
  '444444444444444444444444444444444444444444444444444444444',
  '444444444444444444444433333344443333334444444444444444444',
  '444444444444444444444433333344443333334444444444444444444',
  '444444444444444444444433333344443333334444444444444444444',
  '444444444444444444444433333344443333334444444444444444444',
  '444444444444444444444433333344443333334444444444444444444',
  '444444444444444444444433333344443333334444444444444444444',
  '444444444444444444444433333344443333334444444444444444444',
  '444444444444444444444433555555555555334444444444444444444',
  '444444444444444444444433555555555555334444444444444444444',
  '444444444444444444444444444444444444444444444444444444444',
];
/** Mittelachse: Hof und Kirche sind spiegelgleich */
const C = 30;
/** Der Hof mit allem, was ihn umgibt; die Terrasse mit der Kirche. Der Hafen liegt auf null */
const MID = 1,
  TOP = 2.5;

const at = (x: number, z: number): string => MAP[z]?.[x] ?? '#';
/** Höhe des Bodens in der Zelle, in der dieser Punkt liegt (bei Treppen ihr Fuß) */
const ground = (x: number, z: number): number => (HEIGHTS[Math.floor(z)].charCodeAt(Math.floor(x)) - 48) / 4;

// ---------------------------------------------------------------- Wasser und Böden

/** Der Ring aus Wasser um die Insel: Mitte und Halbachsen */
const RING = { x: C, z: 33, rx: 10, rz: 8.6 };
/** Wo es sonst steht: Mitte und Halbmesser je Pfütze */
const PUDDLES: [number, number, number, number][] = [
  // vor den beiden Fällen neben der Treppe: von hier läuft es in den Ring
  [24, 23.8, 1.7, 2.4],
  [36, 23.8, 1.7, 2.4],
  // im eingestürzten Joch, auf dem Weg über den Friedhof, am Kai
  [30, 46.2, 1.8, 1.7],
  [8, 26.6, 0.95, 2.6],
  [8, 34.8, 0.95, 1.9],
  [50.4, 25.4, 1.3, 1.9],
  [50.6, 36, 1.2, 2.2],
];
const puddle = (x: number, z: number): boolean => ((x - RING.x) / RING.rx) ** 2 + ((z - RING.z) / RING.rz) ** 2 < 1 || PUDDLES.some(([px, pz, rx, rz]) => ((x - px) / rx) ** 2 + ((z - pz) / rz) ** 2 < 1);
/** Ringe zieht nur, wer im Wasser steht */
const wet = (x: number, z: number): boolean => {
  const c = at(Math.floor(x), Math.floor(z));
  return '~=xfL'.includes(c) || ((c === '.' || c === 'i') && puddle(x, z));
};
const pave = (x: number, z: number): number => {
  const w = (a: number, b: number): number => (puddle(a, b) ? 1 : 0);
  const bits = w(x, z) | (w(x + 1, z) << 1) | (w(x, z + 1) << 2) | (w(x + 1, z + 1) << 3);
  return bits ? T.KH_WET0 + bits : T.KH_PAVE0 + Math.floor(h2(x + 5, z + 11) * 5);
};
/** Seiten der Zelle, an denen etwas anderes liegt: dort sitzt der Randstein */
const sides = (x: number, z: number, same: string): number =>
  (same.includes(at(x, z - 1)) ? 0 : 1) | (same.includes(at(x + 1, z)) ? 0 : 2) | (same.includes(at(x, z + 1)) ? 0 : 4) | (same.includes(at(x - 1, z)) ? 0 : 8);
/** Erde: im Hof als Beet mit Randstein, auf dem Friedhof rasig, mit Knochen darin */
const soil = (x: number, z: number): number => {
  const yard = x > 12;
  const s = yard ? sides(x, z, 'lOn') : 0;
  if (s) return T.KH_BED0 + s;
  const r = h2(x + 2, z + 31);
  if (yard) return r < 0.3 ? T.KH_TURF : r < 0.7 ? T.KH_TURF2 : T.KH_TURF3;
  return T.BH_EARTH0 + (r < 0.12 ? 0 : r < 0.56 ? 1 : 2);
};
const grave = (x: number, z: number): number => {
  const r = h2(x + 1, z + 7);
  return r < 0.2 ? T.BH_WATER2 : r < 0.36 ? T.BH_WATER3 : T.BH_WATER;
};
const marble = (x: number, z: number): number => ((x + z) & 1 ? T.KH_MARBLE : T.KH_MARBLE2);
const rug = (x: number): number => (x === C - 2 ? T.KH_RUG_L : x === C + 1 ? T.KH_RUG_R : T.KH_RUG);
const reef = (x: number, z: number): number => {
  const r = h2(x + 9, z + 4);
  return r < 0.34 ? T.KL_CAVE_FLOOR : r < 0.6 ? T.KL_CAVE_FLOOR2 : r < 0.74 ? T.KL_CAVE_FLOOR3 : r < 0.88 ? T.KL_MOSS_FLOOR : T.KL_SHROOM_FLOOR2;
};
const walk = (x: number, z: number): number => ((x + z) & 1 ? T.KH_WALK : T.KH_WALK2);
const flags = (x: number, z: number): number => (h2(x + 1, z + 7) < 0.6 ? T.KH_TERR : T.KH_TERR2);
/** Der Damm durch den Saal: an den Rändern Stein, in der Mitte eingelegter Marmor */
const causeway = (x: number, z: number): number => (x === C - 2 || x === C + 1 ? flags(x, z) : z & 1 ? T.KH_MARBLE2 : T.KH_MARBLE);

// ---------------------------------------------------------------- Mauern

/** Mauern und Kreuzgang sind gleich hoch: das Dach läuft rings um den Hof durch */
const EAVES = 3.5;
/** Mauer in der Höhe `level`, von der Zelle davor aus gesehen. Jeder Raum hat seine eigene: Regale voller Schädel in der Schreibstube, Fels mit leuchtenden Adern in der Grotte, sonst der Bruch des Klosterhofs – unten Nischen, in denen es brennt, darüber Fenster, hinter denen noch Licht ist */
const wall = (level: number) => (x: number, z: number, dx: number, dz: number): number => {
  const c = at(x - dx, z - dz);
  const r = h2(x * 7 + 3 + level * 13, z * 3 + 5);
  const stein = level === 0 ? T.BRICK : T.BRICK2;
  // (hinter dem Fenster am Ende des Mittelgangs steht die Mauer der Kirche)
  if (c === 'M') return [T.KH_NAVE, T.KH_NAVE2, T.KH_NAVE3, T.TRIM][level];
  if (c === 's') return level < 3 ? T.BH_REGAL0 + (Math.floor(r * 30) % 3) : T.TRIM;
  if ('gL'.includes(c)) {
    if (level === 0) return r < 0.3 ? T.KL_ROCK_VEIN : r < 0.55 ? T.KL_ROCK_VEIN_V : r < 0.75 ? T.KL_ROCK_WET : T.KL_ROCK_MOSS;
    return level === 1 ? (r < 0.2 ? T.KL_ROCK_VEIN_V : r < 0.4 ? T.KL_ROCK_VEIN : r < 0.52 ? T.KL_ROCK_RUNE : T.KL_ROCK) : r < 0.5 ? T.KL_ROCK_WET : T.KL_ROCK_MOSS;
  }
  if ('i=uNY'.includes(c)) {
    if (level === 0) return r < 0.4 ? T.KH_RETAIN : r < 0.7 ? T.KH_IVY : stein;
    if (level === 1) return r < 0.3 ? T.KH_NICHE : r < 0.36 ? T.RUNE_C : r < 0.56 ? T.KH_IVY : stein;
    return r < 0.26 ? (level === 2 ? T.KH_LIT : T.KH_STOREY_LIT) : r < 0.6 ? T.KH_BLIND : stein;
  }
  if (level === 0) return r < 0.32 ? T.KH_NICHE : r < 0.38 ? T.RUNE_C : r < 0.44 ? T.RUNE_M : r < 0.62 ? T.KH_IVY : stein;
  if (c === ',') return level === 1 && r < 0.34 ? T.KH_LIT : stein;
  if (level === 1) return r < 0.22 ? T.KH_LIT : r < 0.52 ? T.KH_BLIND : r < 0.66 ? T.KH_IVY : stein;
  return r < 0.3 ? T.KH_STOREY_LIT : r < 0.62 ? T.KH_STOREY : stein;
};
/** Obergeschoss des Kreuzgangs: über jedem Bogen ein Zwillingsfenster, hinter manchem brennt noch Licht, als wäre jemand zu Hause */
const lit = (x: number, z: number): boolean => h2(x * 5 + 9, z * 11 + 1) < 0.34;
const storey = (x: number, z: number): number => (lit(x, z) ? T.KH_STOREY_LIT : T.KH_STOREY);
const UPPER: Seg[] = [
  { y0: CEIL_H, y1: CEIL_H + LINTEL, tex: T.TRIM },
  { y0: CEIL_H + LINTEL, y1: 3, tex: storey },
  { y0: 3, y1: EAVES, tex: T.KH_EAVE },
];
/** Wand der Kirche in der Höhe y, von innen gesehen */
const inner = (y: number): number => (y === 0 ? T.KH_NAVE : y === 3 ? T.KH_NAVE3 : T.KH_NAVE2);
/** Schauseite der Kirche von der Höhe h: außen Quader, Lisenen und oben der Fries, nach innen (man blickt nach Süden) das Schiff */
const front = (h: number, from = 0): Seg[] => {
  const segs: Seg[] = [];
  for (let y = Math.floor(from); y < h; y++) {
    segs.push({
      y0: Math.max(y, from),
      y1: Math.min(h, y + 1),
      tex: (x, _z, dx, dz) => {
        if (dz === 1) return inner(y);
        const a = Math.min(x, 59 - x);
        if (y >= h - 1) return T.KH_FRIES;
        if (dx === 0 && (a === 13 || a === 17 || a === 18 || a === 25 || a === 26)) return T.KH_LISENE;
        return y & 1 ? T.KH_FACE2 : T.KH_FACE;
      },
    });
  }
  return segs;
};
/** So hoch sind das Mittelschiff (offen, hier endete sein Gewölbe) und die Decke der Seitenschiffe */
const NAVE_H = 4,
  AISLE = 2.5;
/** ... die der Torkapelle (niedriger käme der Fürst nicht hindurch), der Schreibstube und der Grotte, des Saals im Süden */
const HALL = 2.5,
  LIB = 3,
  SAAL = 4,
  SAAL_TOP = 5;

const block = (h: number, side: CellType['topTex'], top: CellType['topTex'], more: Partial<CellType> = {}): CellType => ({ solid: true, height: h, ceil: 0, segs: [{ y0: 0, y1: h, tex: side! }], topTex: top, ...more });
const open = (floorTex: CellType['floorTex'], more: Partial<CellType> = {}): CellType => ({ solid: false, height: 0, ceil: 0, floorTex, ...more });
const roofed = (floorTex: CellType['floorTex'], ceil: number, ceilTex: CellType['ceilTex'], over: number, lintel: Seg[], more: Partial<CellType> = {}): CellType => ({ solid: false, height: 0, ceil, floorTex, ceilTex, over, lintel, ...more });
/** Über einem Durchgang: Gesims, darüber die Mauer */
const above = (from: number, to: number, tex: number): Seg[] => [
  { y0: from, y1: from + 0.5, tex: T.TRIM },
  ...(to > from + 0.5 ? [{ y0: from + 0.5, y1: to, tex }] : []),
];
/** Eingestürzte Nordwand: innen das Schiff, so hoch sie noch steht */
const stump = (h: number): CellType => ({ solid: true, height: h, ceil: 0, segs: [0, 1, 2, 3].filter((y) => y < h).map((y) => ({ y0: y, y1: Math.min(h, y + 1), tex: inner(y) })), topTex: T.KH_CAP });
/** Pfeiler bis unter die Decke, darüber Mauerwerk */
const post = (ceil: number, over: number): CellType => ({
  solid: true,
  height: over,
  ceil: 0,
  segs: [{ y0: 0, y1: 1, tex: T.PILLAR }, { y0: 1, y1: ceil - 1, tex: T.PILLAR }, { y0: ceil - 1, y1: ceil, tex: T.PILLAR_TOP }, { y0: ceil, y1: over, tex: T.BRICK2 }],
});

const CELLS: Record<string, CellType> = {
  '#': { solid: true, height: EAVES, ceil: 0, segs: [...[0, 1, 2].map((k) => ({ y0: k, y1: k + 1, tex: wall(k) })), { y0: 3, y1: EAVES, tex: T.KH_EAVE }] },
  // (der Hafen liegt einen Schritt tiefer: seine Mauer ist um so viel höher)
  '%': { solid: true, height: EAVES + MID, ceil: 0, segs: [...[0, 1, 2, 3].map((k) => ({ y0: k, y1: k + 1, tex: wall(k) })), { y0: 4, y1: EAVES + MID, tex: T.KH_EAVE }] },
  F: {
    solid: true,
    height: EAVES + MID,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.WATERFALL },
      { y0: 1, y1: 2, tex: T.WATERFALL },
      { y0: 2, y1: 3, tex: T.WATERFALL },
      { y0: 3, y1: 4, tex: T.KH_IVY },
      { y0: 4, y1: EAVES + MID, tex: T.KH_EAVE },
    ],
  },
  P: {
    solid: true,
    height: EAVES,
    ceil: 0,
    segs: [{ y0: 0, y1: 1, tex: T.PILLAR }, { y0: 1, y1: CEIL_H, tex: T.PILLAR_TOP }, ...UPPER],
  },
  Q: post(HALL, EAVES),
  // ---- die Kirche
  H: { solid: true, height: 5, ceil: 0, segs: [...[0, 1, 2, 3].map((y) => ({ y0: y, y1: y + 1, tex: inner(y) })), { y0: 4, y1: 5, tex: T.KH_FACE }] },
  '2': stump(1.5),
  '3': stump(2),
  '4': stump(2.75),
  '5': stump(4),
  G: { solid: true, height: 6, ceil: 0, segs: front(6) },
  J: { solid: true, height: 7, ceil: 0, segs: front(7) },
  U: { solid: true, height: 8.5, ceil: 0, segs: front(8.5) },
  T: { solid: true, height: 9, ceil: 0, segs: front(9) },
  // neben dem Portal bricht das Meer aus der Mauer ...
  V: { solid: true, height: 6, ceil: 0, segs: front(6).map((q) => ({ ...q, tex: (x: number, z: number, dx: number, dz: number): number => (dz === -1 && q.y0 < 4 ? T.WATERFALL : (q.tex as (a: number, b: number, c: number, d: number) => number)(x, z, dx, dz)) })) },
  // ... läuft in zwei Rinnen über die Terrasse und stürzt neben der Treppe in den Hof
  x: open((x, z) => T.KH_POOL0 + sides(x, z, 'xXV.')),
  X: { solid: true, height: TOP - MID, ceil: 0, segs: [0, 1].map((y) => ({ y0: y, y1: Math.min(TOP - MID, y + 1), tex: (_x: number, _z: number, _dx: number, dz: number): number => (dz === -1 ? T.WATERFALL : T.KH_RETAIN) })), topTex: (x, z) => T.KH_POOL0 + sides(x, z, 'xXV.') },
  C: {
    solid: true,
    height: NAVE_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.KH_COL },
      { y0: 1, y1: 3, tex: T.KH_SHAFT },
      { y0: 3, y1: NAVE_H, tex: T.KH_CAPITAL },
    ],
  },
  d: roofed(rug, 2.5, T.KH_VAULT, 8.5, front(8.5, 2.5)),
  e: roofed(T.KH_DAIS, 2, T.CEIL, 6, front(6, 2)),
  o: open(marble),
  r: open(rug),
  m: roofed(marble, AISLE, T.KH_VAULT, NAVE_H, [
    { y0: AISLE, y1: 3, tex: T.TRIM },
    { y0: 3, y1: NAVE_H, tex: T.KH_BLIND },
  ]),
  c: open((x) => (x >= C - 2 && x <= C + 1 ? rug(x) : T.KH_DAIS), { riserTex: T.KH_RISER }),
  k: block(0.5, T.KH_SHRINE, T.KH_SHRINETOP),
  p: block(0.5, T.KH_PEW, T.KH_PEWTOP),
  // ---- Schreibstube und Durchgänge: außen Regale, in der Mitte ein Gang aus blankem Marmor, in dem sich das Fenster spiegelt
  s: roofed(walk, LIB, T.BH_BEAMS, EAVES, above(LIB, EAVES, T.BRICK2)),
  M: roofed(marble, LIB, T.BH_BEAMS, EAVES, above(LIB, EAVES, T.BRICK2)),
  R: block(LIB, T.BH_REGAL0, T.BH_CAP, { segs: [0, 1, 2].map((y) => ({ y0: y, y1: y + 1, tex: (x: number, z: number): number => T.BH_REGAL0 + (Math.floor(h2(x * 3 + y, z * 7 + 2) * 2.6) % 3) })) }),
  v: roofed(walk, 2, T.CEIL, EAVES, above(2, EAVES, T.BRICK2)),
  a: roofed(walk, CEIL_H, T.CEIL, EAVES, above(CEIL_H, EAVES, T.BRICK2)),
  // ---- Terrasse und Treppen
  t: open(flags),
  b: block(0.5, T.KH_BALU, T.KH_CAP),
  w: block(2, T.BRICK2, T.KH_CAP),
  '^': open(T.KH_STEP, { stair: [0, -1], riserTex: T.KH_RISER }),
  '<': { ...roofed(T.KH_STEP, CEIL_H, T.CEIL, EAVES, above(CEIL_H, EAVES, T.BRICK2)), stair: [-1, 0], riserTex: T.KH_RISER },
  // ---- der Hof
  '.': open(pave),
  y: open((x, z) => (h2(x + 2, z + 19) < 0.6 ? T.KH_TERR : T.KH_TERR2), { riserTex: T.KH_RISER }),
  ':': open(T.RUNEFLOOR, { riserTex: T.KH_RISER }),
  B: block(0.5, T.ALTAR, T.ALTARTOP),
  O: {
    solid: true,
    height: EAVES,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.KH_FACE2 },
      { y0: 1, y1: 2, tex: T.KH_FACE },
      { y0: 2, y1: 3, tex: T.KH_FACE2 },
      { y0: 3, y1: EAVES, tex: T.TRIM },
    ],
  },
  W: block(1, T.BRICK, T.KH_CAP),
  l: open(soil, { riserTex: T.BH_EARTH0 + 1 }),
  n: block(0.25, T.KH_TURF3, T.KH_TURF3),
  ',': roofed(walk, CEIL_H, T.CEIL, EAVES, UPPER),
  // ---- Friedhof
  '~': open(grave, { riserTex: T.BH_EARTH0 + 1 }),
  j: roofed(walk, HALL, T.KH_VAULT, EAVES, [
    { y0: HALL, y1: 3, tex: T.BRICK2 },
    { y0: 3, y1: EAVES, tex: T.KH_EAVE },
  ]),
  q: block(0.5, T.KH_GRAVE, (x, z) => (at(x, z - 1) === 'q' ? T.KH_EFFIGY2 : T.KH_EFFIGY), { roofTex: T.KH_VAULT }),
  Z: block(0.25, T.KH_TURF3, T.KH_TURF3),
  // ---- Hafen
  i: open(pave),
  '=': open((x, z) => T.KH_POOL0 + sides(x, z, '=NuF')),
  u: open(T.BRIDGE, { riserTex: T.BH_TABLE }),
  N: block(0.75, T.BH_BOAT, T.BH_BOATTOP),
  Y: block(0.5, T.KH_SOCKEL, T.KH_CAP),
  // ---- der Saal: Das Wasser steht unter den Tafeln, trocken ist nur der Damm zur Estrade
  f: roofed(grave, SAAL, T.KH_VAULT, SAAL_TOP, above(SAAL, SAAL_TOP, T.KH_FACE), { riserTex: T.KH_RISER }),
  '1': roofed(causeway, SAAL, T.KH_VAULT, SAAL_TOP, above(SAAL, SAAL_TOP, T.KH_FACE), { riserTex: T.KH_RISER }),
  '6': roofed(T.KH_DAIS, SAAL, T.KH_VAULT, SAAL_TOP, above(SAAL, SAAL_TOP, T.KH_FACE), { riserTex: T.KH_RISER }),
  I: roofed(causeway, 3, T.KH_VAULT, SAAL_TOP, above(3, SAAL_TOP, T.KH_FACE)),
  A: roofed(walk, CEIL_H, T.CEIL, SAAL_TOP, above(CEIL_H, SAAL_TOP, T.KH_NAVE2)),
  z: block(0.75, T.BH_TABLE, T.BH_TABLETOP, { roofTex: T.KH_VAULT }),
  S: block(0.5, T.KH_SOCKEL, T.KH_CAP),
  // ---- die Grotte
  g: roofed(reef, LIB, T.KL_CAVE_CEIL, EAVES, above(LIB, EAVES, T.KL_ROCK)),
  L: roofed(grave, LIB, T.KL_CAVE_CEIL, EAVES, above(LIB, EAVES, T.KL_ROCK), { riserTex: T.KL_ROCK }),
  E: block(0.5, T.KL_ROCK_VEIN, T.KL_MOSS_FLOOR2, { roofTex: T.KL_CAVE_CEIL }),
};

// ---------------------------------------------------------------- Glocken

/** Die vier Glockentürme im Hof: Mitte und Halbmesser, so weit trägt ihr Schlag */
const BELLS: BellDef[] = [
  { x: 21, z: 26, half: 1, h: 1.4 },
  { x: 39, z: 26, half: 1, h: 1.4 },
  { x: 21, z: 40, half: 1, h: 1.4 },
  { x: 39, z: 40, half: 1, h: 1.4 },
];

// ---------------------------------------------------------------- Licht

const dim = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
/** Das Licht, das aus dem Wirbel fällt */
const DEEP: RGB = [0.2, 0.62, 0.86];
/** Licht aus Flammen, Korallen und Kristallen, das als Requisite dasteht (hier nur der Schein) */
const shine = (x: number, y: number, z: number, radius: number, col: RGB, k: number, more: Partial<LightDef> = {}): LightDef => ({ x, y, z, radius, col: dim(col, k), sprite: '', sx: x, sy: 0, sz: z, phase: x * 1.7 + z, ...more });
/** ... was wächst, atmet: sein Licht schwillt an und ab */
const glimm = (x: number, y: number, z: number, radius: number, col: RGB, k: number): LightDef => shine(x, y, z, radius, col, k, { mode: 'atmet' });
/** Seelenlaterne: ein Licht, in dem noch jemand steckt */
const seele = (x: number, y: number, z: number, col: RGB): LightDef => ({ x, y: y + 0.4, z, radius: 5.4, col, sprite: 'hseele', sx: x, sy: y, sz: z, phase: x + z });

/** Glutschalen: Ort und Farbe (h = heiß, k = kalt). Die heißen stehen dort, wo gekämpft wird, die kalten, wo die Toten liegen */
const SCHALEN: [x: number, z: number, art: 'h' | 'k'][] = [
  // rings um die Insel im Wasser
  [24.6, 29.4, 'h'],
  [35.4, 29.4, 'h'],
  [24.6, 36.6, 'h'],
  [35.4, 36.6, 'h'],
  // vor den Seitentüren der Kirche
  [19, 15.2, 'k'],
  [41, 15.2, 'k'],
  // Terrasse: vor dem Engel im Westen
  [5.6, 14.5, 'h'],
  // am Kai, neben dem König
  [49.7, 26.6, 'h'],
  [49.7, 36.4, 'h'],
  [26.4, 57.2, 'k'],
  [33.6, 57.2, 'k'],
];
/** Hängeampeln: im Kreuzgang und wo sonst eine Decke ist (Höhe der Decke über null) */
const AMPELN: [x: number, y: number, z: number][] = [
  [14, MID + CEIL_H, 23.5],
  [46, MID + CEIL_H, 23.5],
  [14, MID + CEIL_H, 42.5],
  [46, MID + CEIL_H, 42.5],
  [21.5, MID + CEIL_H, 46.5],
  [38.5, MID + CEIL_H, 46.5],
];
/** Drusen: was im Dunkeln violett und türkis glüht */
const DRUSEN: [x: number, z: number, w: number, art: 0 | 1, col: RGB][] = [
  [23.4, 27.8, 46, 0, VIOLET],
  [36.6, 27.8, 46, 1, VIOLET],
  [23.4, 38.2, 46, 1, CYAN],
  [36.6, 38.2, 46, 0, CYAN],
];

/** Lichter, die niemand trägt: Sie ziehen über dem Ring aus Wasser um den Altar, über dem Friedhof, durchs Hafenbecken und über dem See in der Grotte, und im Wasser zieht ihr Spiegel mit */
const STARS: StarDef[] = [
  ...([CYAN, MAGENTA, AMBER, GHOST, VIOLET] as RGB[]).map((col, k): StarDef => ({ x: C, z: 33, r: 7.4, y: MID + 2.3 + 0.3 * (k & 1), col, turn: 0.16, phase: (k / 5) * Math.PI * 2, bob: 0.45 })),
  { x: 8, z: 35.6, r: 1.9, y: 2.6, col: [0.12, 0.4, 0.3], turn: -0.4, phase: 0, bob: 0.35 },
  { x: 52, z: 42, r: 2.1, y: 1.5, col: AMBER, turn: 0.36, phase: 1, bob: 0.4 },
  { x: 52.6, z: 6, r: 2.2, y: TOP + 1.6, col: AQUA, turn: -0.3, phase: 1, bob: 0.3 },
  { x: C, z: 7, r: 4.2, y: TOP + 3, col: VIOLET, turn: 0.3, phase: 2, bob: 0.5 },
];

function lights(): LightDef[] {
  const L: LightDef[] = [];
  /** Fackel samt Gegenstück auf der anderen Seite des Hofs – dort brennt sie in der anderen Farbe */
  const pair = (x: number, z: number, dx: number, dz: number, kind: 'm' | 'c' | 'o' | 'v', y = MID + 0.82): void => {
    L.push(torch(x, z, dx, dz, kind, y));
    L.push(torch(2 * C - x, z, -dx, dz, kind === 'm' ? 'c' : kind === 'c' ? 'm' : kind, y));
  };
  // Kristall über dem Altar
  L.push({ x: C, y: MID + 1.75, z: 33, radius: 9, col: VIOLET, sprite: 'crystal', sx: C, sy: MID + 0.97, sz: 33, phase: 0 });
  // die großen Feuerbecken oben an der Treppe: das wärmste und hellste Licht der Karte, von überall zu sehen
  for (const s of [-1, 1]) L.push(shine(C + s * 3.5, TOP + 1.7, 19.4, 7.5, ORANGE, 1.7, { far: true }));
  // Schalen, Ampeln, Drusen
  for (const [x, z, k] of SCHALEN) L.push(shine(x, ground(x, z) + 1.4, z, k === 'h' ? 7 : 6.2, k === 'h' ? ORANGE : CYAN, k === 'h' ? 1.35 : 1.15));
  for (const [x, y, z] of AMPELN) L.push(shine(x, y - 0.9, z, 6, AMBER, 1.1));
  for (const [x, z, , , col] of DRUSEN) L.push(glimm(x, ground(x, z) + 0.9, z, 5.4, col, 0.85));
  // Fackeln am Kreuzgang, dem Hof zugewandt
  pair(16, 21.5, 1, 0, 'm');
  pair(16, 30.5, 1, 0, 'c');
  pair(16, 36.5, 1, 0, 'm');
  pair(16, 42.5, 1, 0, 'c');
  pair(21.5, 45, 0, -1, 'm');
  pair(27.5, 45, 0, -1, 'c');
  // am Portal, an den Türmen und auf der Terrasse
  pair(26, 14, 0, 1, 'o', TOP + 1);
  pair(15.5, 15, 0, 1, 'm', TOP + 0.9);
  L.push(torch(7.3, 14, 0, 1, 'c', TOP + 0.82), torch(11.7, 14, 0, 1, 'o', TOP + 0.82), torch(48.2, 14, 0, 1, 'm', TOP + 0.82), torch(52.6, 14, 0, 1, 'o', TOP + 0.82));
  // der Brunnen am Ende der Terrasse leuchtet von unten
  L.push(shine(52.9, TOP + 1.3, 16.5, 6, CYAN, 1.2));
  // die beiden Mönche im Süden des Hofs tragen Laternen
  L.push(shine(25, MID + 1.8, 43.9, 5, AMBER, 0.95), shine(35, MID + 1.8, 43.9, 5, AMBER, 0.95));
  // die blühenden Bäume
  L.push(glimm(22.4, MID + 2.3, 24.4, 5.2, MAGENTA, 0.8), glimm(37.6, MID + 2.3, 24.4, 5.2, MAGENTA, 0.8), glimm(18.6, MID + 2.2, 41.4, 4.8, VIOLET, 0.75), glimm(41.4, MID + 2.2, 41.4, 4.8, VIOLET, 0.75));
  // die Kirche: Leuchter am Hochaltar, Kronleuchter in Mittel- und Seitenschiff, Kerzen an den Pfeilern
  L.push(shine(26.4, TOP + 1.8, 1.9, 5, AMBER, 0.9), shine(33.6, TOP + 1.8, 1.9, 5, AMBER, 0.9), shine(C, TOP + 1.3, 2.4, 4.6, AMBER, 0.7));
  L.push(shine(20.5, TOP + 1.7, 3.6, 7, AMBER, 1.05), shine(39.5, TOP + 1.7, 3.6, 7, AMBER, 1.05), shine(20.5, TOP + 1.7, 9, 7, AMBER, 0.95), shine(39.5, TOP + 1.7, 9, 7, AMBER, 0.95));
  // Schreibstube: Das Fenster wirft Violett in den Gang, an den Regalen brennen Kerzen
  L.push(shine(5, TOP + 1.9, 6, 7, MAGENTA, 0.9), shine(12.6, TOP + 2, 6, 6.5, AMBER, 1.1), shine(5.6, TOP + 0.8, 4.4, 4, AMBER, 0.8), shine(5.6, TOP + 0.8, 7.6, 4, AMBER, 0.8), shine(13.8, TOP + 0.8, 3, 4, AMBER, 0.8), shine(9.4, TOP + 0.8, 2.8, 3.6, AMBER, 0.7));
  // Grotte: der Kristall im See, die Pilze am Ufer
  L.push(glimm(53.6, TOP + 1.4, 6, 8.5, VIOLET, 1.5), glimm(54.6, TOP + 0.9, 3.8, 5, CYAN, 1.1), glimm(54.6, TOP + 0.9, 8.2, 5, MAGENTA, 0.95), glimm(47.6, TOP + 0.5, 3.6, 5, CYAN, 0.6), glimm(48.4, TOP + 0.5, 8.4, 5, GHOST, 0.55));
  // Seitenschiffe: Kerzen an den Gräbern der Äbte
  L.push(shine(20.5, TOP + 1, 1.5, 4.5, AMBER, 0.85), shine(39.5, TOP + 1, 1.5, 4.5, AMBER, 0.85));
  // Kreuzgang: an den vier Enden brennt es, im Westen und Osten über Kreuz warm und kalt
  L.push(shine(13.9, MID + 0.9, 47, 5.4, AMBER, 1.15), shine(46.1, MID + 0.9, 47, 5.4, CYAN, 1.1), shine(14, MID + 0.9, 20.8, 5, CYAN, 1), shine(46, MID + 0.9, 20.8, 5, AMBER, 1));
  // Friedhof: Seelenlaternen links und rechts des Wegs, Kerzen in der Torkapelle, am Ende das Leuchten aus dem Flutgrab
  L.push(seele(6.2, MID + 0.5, 23.6, GHOST), seele(9.8, MID + 0.6, 27.2, AMBER), seele(6.2, MID + 0.5, 34.2, AMBER), seele(10.5, MID + 0.6, 37.4, GHOST));
  L.push(torch(5, 26.5, 1, 0, 'm', MID + 0.82), torch(11, 35.5, -1, 0, 'v', MID + 0.82));
  L.push(shine(6.3, MID + 1.2, 31, 5, AMBER, 1), shine(9.7, MID + 1.2, 31, 5, AMBER, 1), glimm(6, 0.8, 40.6, 4.4, GHOST, 0.5), glimm(10, 0.8, 40.6, 4.4, CYAN, 0.45));
  // Hafen: Am Ende leuchtet der Sturz, davor steht der Engel als Schattenriss; an der Mauer über dem Wasser Laternen, am Bug des Wracks noch eine
  L.push(shine(50, 1.5, 45.3, 7, CYAN, 1.3), shine(54, 1.5, 45.3, 7, CYAN, 1.3));
  L.push(torch(49, 31.5, 1, 0, 'o'), torch(49, 41.6, 1, 0, 'm'), seele(54.5, 0.3, 26.2, AMBER), seele(54.5, 0.3, 36.4, AMBER), shine(53.6, 1.7, 27.4, 5.6, GHOST, 1.1));
  // Saal: die Kerzen der Tafeln, die Leuchter darüber, vorn das kalte Feuer am König und die Rose hinter ihm
  L.push(shine(26.5, MID + 1.1, 51.8, 5.5, AMBER, 1), shine(33.5, MID + 1.1, 51.8, 5.5, AMBER, 1), shine(26.5, MID + 1.1, 54, 5.5, AMBER, 1), shine(33.5, MID + 1.1, 54, 5.5, AMBER, 1), shine(C, MID + 2.6, 57, 7, VIOLET, 1.3));
  L.push(torch(25.5, 49, 0, 1, 'o', MID + 0.9), torch(34.5, 49, 0, 1, 'o', MID + 0.9));
  return L;
}

/** Wo Mondlicht als Schacht hereinfällt: Fuß, Radius, Höhe */
const SCHAECHTE: [x: number, z: number, w: number, h: number][] = [
  [C, 2.6, 1.5, 11],
  [27, 8.2, 0.8, 11],
  [33.2, 5.6, 0.7, 11],
  // vor dem Engel im Hafen und durch das eingestürzte Joch
  [50.6, 41, 0.9, 10],
  [30.4, 46.2, 1, 10],
];

/** Festes Licht: Mond in den Schächten, der Schein aus den Fenstern, kaltes Licht von unten an die Schauseite, der Widerschein des Wassers */
function fixed(): FixedLight[] {
  const L: FixedLight[] = [];
  const spot = (x: number, y: number, z: number, dx: number, dy: number, dz: number, cone: number, radius: number, col: RGB, k: number): void => {
    const l = Math.hypot(dx, dy, dz);
    L.push({ x, y, z, radius, col: dim(col, k), dir: [dx / l, dy / l, dz / l], cone });
  };
  const pool = (x: number, y: number, z: number, radius: number, col: RGB, k: number): void => void L.push({ x, y, z, radius, col: dim(col, k) });
  const BLAU: RGB = [0.2, 0.42, 1],
    LILA: RGB = [0.5, 0.24, 0.95];
  // Schein von unten auf Türme und Schauseite – sonst wäre die Kirche nur ein Schattenriss
  for (const s of [-1, 1]) {
    spot(C + s * 14.5, TOP + 0.2, 18, 0, 1, -0.7, 1.1, 12, LILA, 1.7);
    spot(C + s * 9, TOP + 0.2, 17.4, 0, 1, -0.8, 1.1, 10, BLAU, 1.5);
    // das Wasser leuchtet die Mauer an, aus der es kommt, und die Stufen daneben
    pool(C + s * 6, TOP + 1.4, 15.2, 5, [0.2, 0.85, 1], 1);
    pool(C + s * 6, MID + 0.9, 22.8, 5, [0.2, 0.85, 1], 0.9);
    // die Fenster der Türme werfen ihre Farben auf die Terrasse
    spot(C + s * 14.5, TOP + 3.4, 15.3, 0, -1, 0.7, 0.62, 7.5, s < 0 ? [0.95, 0.3, 0.95] : [0.15, 0.75, 1], 1.3);
    // unter jeder Glocke liegt ein Schimmer
    for (const z of [26, 40]) pool(C + s * 7.4, MID + 1.6, z, 4.6, VIOLET, 0.75);
    // die Seitenschiffe: buntes Licht durch die Lanzetten, quer über den Marmor
    spot(C + s * 11.6, TOP + 2, 2.6, -s, -0.9, 0.1, 0.5, 7, s < 0 ? [0.15, 0.75, 1] : [1, 0.2, 0.75], 1.3);
    spot(C + s * 11.6, TOP + 2, 8.8, -s, -0.9, 0.1, 0.5, 7, s < 0 ? [1, 0.2, 0.75] : [0.55, 0.3, 1], 1.3);
  }
  // (der Giebel bekommt am meisten: gegen die Feuerbecken bliebe er sonst braun)
  for (const x of [C - 3, C + 3]) spot(x, TOP + 0.2, 17.6, 0, 1, -0.62, 1.1, 14, [0.24, 0.34, 1], 2);
  pool(C, TOP + 7, 15.4, 6, LILA, 1.2);
  // die Rose leuchtet auf Terrasse und Treppe hinaus
  spot(C, TOP + 5.6, 14.4, 0, -1, 0.78, 0.7, 13, [0.42, 0.36, 1], 1.15);
  // Mondlicht in den Schächten; durch das offene Schiff fällt es bis auf die Treppe
  for (const [x, z, w] of SCHAECHTE) spot(x, ground(x, z) + 6, z, 0, -1, 0.05, 0.28 + 0.12 * w, 9, [0.5, 0.86, 1], 1.7);
  spot(C, TOP + 4.5, 0.6, 0, -0.42, 1, 0.55, 16, DEEP, 1.5);
  // Obergeschoss: ein Schimmer unter jedem erleuchteten Fenster
  for (let z = 20; z < 45; z++) {
    if (lit(15, z)) spot(16.1, MID + 2.6, z + 0.5, 0.7, -1, 0, 0.8, 4.6, VIOLET, 0.55);
    if (lit(44, z)) spot(43.9, MID + 2.6, z + 0.5, -0.7, -1, 0, 0.8, 4.6, VIOLET, 0.55);
  }
  for (let x = 16; x < 44; x++) if (lit(x, 45)) spot(x + 0.5, MID + 2.6, 44.9, 0, -1, -0.7, 0.8, 4.6, VIOLET, 0.55);
  // ... und unter jedem Fenster in den Mauern von Friedhof, Hafen und Kreuzgang, dazu der Schein aus den Nischen
  for (let z = 20; z < 48; z++) {
    for (let x = 4; x < 56; x++) {
      if (!'#%'.includes(at(x, z))) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const c = at(x + dx, z + dz);
        if (!'l.~i=,'.includes(c)) continue;
        for (let k = 0; k < 4; k++) {
          const t = wall(k)(x, z, -dx, -dz);
          const y = ground(x, z) + k;
          if (t === T.KH_LIT || t === T.KH_STOREY_LIT) spot(x + 0.5 + dx * 0.6, y + 0.6, z + 0.5 + dz * 0.6, dx * 0.7, -1, dz * 0.7, 0.8, 4.2, t === T.KH_LIT ? AMBER : VIOLET, 0.6);
          if (t === T.KH_NICHE) pool(x + 0.5 + dx * 0.75, y + 0.35, z + 0.5 + dz * 0.75, 1.9, AMBER, 0.5);
        }
      }
    }
  }
  // das Fenster der Schreibstube malt seine Farben auf den Marmor
  for (const [z, col] of [[5, [0.15, 0.75, 1]], [6, [1, 0.2, 0.75]], [7, [0.15, 0.75, 1]]] as [number, RGB][]) spot(4.3, TOP + 2.4, z, 1, -0.62, 0, 0.42, 9, col, 1.3);
  // Grotte: Der Fels nimmt das Licht des Kristalls an
  pool(50, TOP + 1.4, 6, 7, VIOLET, 0.45);
  pool(47, TOP + 1.2, 5, 5, DEEP, 0.4);
  // Saal: warmer Widerschein an den Wänden, die Rose färbt Estrade und Damm
  for (const s of [-1, 1]) pool(C + s * 7, MID + 1.8, 52.8, 7, AMBER, 0.65);
  spot(C, MID + 3.4, 57.6, 0, -0.7, -1, 0.6, 11, [0.55, 0.34, 1], 1.5);
  // der Sturz am Ende des Hafens leuchtet so weit, dass man ihn schon von der Treppe sieht
  for (const x of [50, 52, 54]) spot(x, 2.2, 44.4, 0, -0.1, 1, 1, 5, [0.3, 0.9, 1], 2);
  // im Hafen steht der Widerschein des Wassers an den Mauern, vom Sturz her wird es heller
  for (const [z, k] of [[25, 0.45], [31, 0.55], [37, 0.8], [43, 1.3]]) pool(52.6, 1.2, z, 7, DEEP, k);
  // die Flügel der Terrasse
  pool(7, TOP + 1.8, 16.4, 6, BLAU, 0.7);
  pool(52, TOP + 1.6, 16.5, 6, LILA, 0.6);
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
/** Unter Wasser verlieren Farben ihr Rot: Steine, Statuen, das Laub der Korallen */
const NASS: RGB = [0.5, 0.9, 1],
  KORALLE: RGB = [0.5, 0.75, 1.5],
  ALGE: RGB = [0.55, 1, 0.9];

function props(): PropDef[] {
  const P: PropDef[] = [];
  /** steht frei und dreht sich zur Kamera */
  const put = (sprite: string, x: number, y: number, z: number, w: number, more: Partial<PropDef> = {}): void => void P.push({ sprite, x, y, z, w: px(w), ...more });
  /** ... auf dem Boden der Zelle (dy darüber, etwa auf einem Block) */
  const on = (sprite: string, x: number, z: number, w: number, dy = 0, more: Partial<PropDef> = {}): void => put(sprite, x, ground(x, z) + dy, z, w, more);
  /** hängt flach an einer Wand */
  const flat = (sprite: string, x: number, y: number, z: number, w: number, face: [number, number], more: Partial<PropDef> = {}): void => void P.push({ sprite, x, y, z, w: px(w), face, ...more });
  const far = { far: true };
  const hang = { hang: true };
  const kerzen = { frames: 3, rate: 8 };
  const feuer = (x: number): Partial<PropDef> => ({ frames: 4, rate: 9, phase: x * 1.3 });
  const banner = (s: number): Partial<PropDef> => ({ hang: true, frames: 4, rate: 2.2, phase: s, wind: true });

  // ---- die Kirche von außen: über dem Portal der Wimperg, darüber die Rose, auf dem Giebel das Kreuz
  flat('kh_wimperg', C, TOP + 2.42, 14.08, 150, SOUTH, far);
  flat('kh_rosette', C, TOP + 4.35, 14.03, 108, SOUTH, { ...far, glow: 0.4 });
  put('kh_kreuz', C, TOP + 8.5, 13, 36, far);
  for (const s of [-1, 1]) {
    const m = (x: number): number => C + s * (C - x);
    // Türme: unten die Lanzette, darüber die Rose, oben die Glocke, die niemand mehr läutet
    flat('kh_lanz' + (s < 0 ? 2 : 1), m(15.5), TOP + 1.9, 15.03, 30, SOUTH, { ...far, glow: 0.25 });
    flat('kh_rosette', m(15.5), TOP + 3.9, 15.03, 66, SOUTH, { ...far, glow: 0.35 });
    flat('kh_glocke', m(15.5), TOP + 6.2, 15.03, 66, SOUTH, { ...far, glow: 0.1 });
    put('kh_helm', m(15.5), TOP + 9, 13, 150, far);
    for (const [x, z] of [
      [13.3, 14.7],
      [17.7, 14.7],
    ]) {
      put('kh_fiale', m(x), TOP + 9, z, 20, far);
    }
    // über dem Seitenportal eine Lanzette, eine zweite im Giebel; das Wasser bricht aus einem steinernen Maul
    flat('kh_lanz0', m(21), TOP + 2.7, 14.03, 30, SOUTH, { ...far, glow: 0.25 });
    flat('kh_lanz' + (s < 0 ? 1 : 2), m(26), TOP + 3.3, 14.03, 30, SOUTH, { ...far, glow: 0.3 });
    flat('kh_maul', m(24), TOP + 3.6, 14.06, 44, SOUTH, far);
    for (const [x, y] of [
      [18.6, 6],
      [22.5, 6],
      [25.4, 7],
      [26.4, 8.5],
    ]) {
      put('kh_fiale', m(x), TOP + y, 13.2, 20, far);
    }
    flat('kh_efeu1', m(19), TOP + 5.2, 14.05, 60, SOUTH, { ...hang, tint: ALGE });
    // ---- Terrasse: die großen Feuerbecken an der Treppe, Mönche an der Mauer, Banner, Tang über der Brüstung
    put('kr_becken', m(26.5), TOP + 0.5, 18.5, 60, { ...feuer(s), ...far });
    on('kh_moench', m(25), 43.5, 34, 1, { frames: 2, rate: 5, phase: s });
    put('kh_moench', m(12.2), TOP, 14.8, 34, { frames: 2, rate: 5, phase: s, tint: NASS });
    flat('kh_banner', m(18.6), TOP + 3.3, 14.06, 34, SOUTH, banner(s));
    flat('kh_banner', m(11), TOP + 2.95, 14.04, 34, SOUTH, banner(s + 2));
    flat('kh_efeu1', m(12.4), TOP + 0.52, 20.05, 60, SOUTH, { ...hang, tint: ALGE });
    flat('kh_efeu0', m(18.2), TOP + 0.52, 20.05, 44, SOUTH, { ...hang, tint: ALGE });
    flat('kh_maul', m(16.6), MID + 0.5, 20.06, 24, SOUTH);
    P.push({ sprite: '', x: m(16.6), y: MID + 0.6, z: 20.3, w: 0, emit: 'drip', rate: 1.3, phase: s * 0.37 });
    put('kh_speier', m(22.5), MID + 2, 21.5, 66);

    // ---- die Glockentürme: auf jeder Seite ein Bogen mit der Glocke, oben der Helm
    for (const b of BELLS.slice(s < 0 ? 0 : 1).filter((_, i) => i % 2 === 0)) {
      const o = b.half + 0.03;
      for (const [dx, dz, face] of [
        [0, 1, SOUTH],
        [0, -1, NORTH],
        [1, 0, EAST],
        [-1, 0, WEST],
      ] as const) {
        flat('kh_glocke', b.x + dx * o, MID + 0.45, b.z + dz * o, 58, face, { glow: 0.12 });
      }
      put('kh_helm', b.x, MID + EAVES, b.z, 66, far);
    }

    // ---- am Kreuzgang hängt der Tang
    for (const [z, k] of [
      [22.4, 1],
      [28.6, 0],
      [34.4, 1],
      [40.6, 0],
    ]) {
      flat('kh_efeu' + k, m(16.04), MID + (k ? 2.06 : 1.56), z + s * 0.4, k ? 60 : 44, s < 0 ? EAST : WEST, { ...hang, tint: ALGE });
    }
  }
  // Maßwerk in den Bögen, zum Hof hin
  for (let z = 21; z < 45; z += 3) {
    flat('kh_masswerk', 15.96, MID + CEIL_H, z + 2, 64, EAST, hang);
    flat('kh_masswerk', 44.04, MID + CEIL_H, z + 2, 64, WEST, hang);
  }
  for (let x = 16; x < 44; x++) if (at(x - 1, 45) === 'P' && at(x + 2, 45) === 'P') flat('kh_masswerk', x + 1, MID + CEIL_H, 45.04, 64, NORTH, hang);

  // ---- der Hof: Er blüht noch, auch ertrunken. Bäume, Rosen und Drusen in den Beeten, Schalen im Wasser, Seerosen auf dem Spiegel
  on('kh_baum1', 22.4, 24.4, 118);
  on('kh_baum1', 37.6, 24.4, 118);
  on('kh_baum1', 18.6, 41.4, 112, 0, { tint: KORALLE });
  on('kh_baum1', 41.4, 41.4, 112, 0, { tint: KORALLE });
  for (const [x, z, w, k, col] of DRUSEN) on('klkristall' + k, x, z, w, 0, { glow: 0.2, tint: [0.4 + 0.5 * col[0], 0.4 + 0.5 * col[1], 0.4 + 0.5 * col[2]] });
  for (const [x, z, k] of SCHALEN) on(k === 'h' ? 'kr_schale' : 'kr_kalt', x, z, 42, 0, feuer(x + z));
  for (const [x, y, z] of AMPELN) put('kr_ampel', x, y, z, 24, { ...hang, ...feuer(x) });
  for (const [x, z, w, h] of SCHAECHTE) P.push({ sprite: '', role: 'mond', x, y: ground(x, z), z, w, h, tint: [0.4, 0.82, 1] });
  for (const [k, x, z] of [
    [0, 19.4, 23.8],
    [1, 19.2, 28.2],
    [1, 40.6, 23.8],
    [0, 40.8, 28.2],
    [1, 22.3, 42.3],
    [0, 19.4, 37.6],
    [0, 37.7, 42.3],
    [1, 40.6, 37.6],
  ]) {
    on('kh_rosen' + k, x, z, 40, 0, { glow: 0.1 });
  }
  for (const [k, x, z] of [
    [1, 23.4, 30.2],
    [0, 24.2, 31],
    [0, 36.8, 35.8],
    [1, 35.4, 36.9],
    [0, 26.4, 39.4],
    [1, 34.6, 26.6],
    [0, 22.9, 35.2],
    [0, 37.3, 30.4],
  ]) {
    P.push({ sprite: 'klseerose' + k, x, y: MID + 0.012, z, w: 0.62, flat: true, rot: x * 2.1 });
  }
  for (const [x, z, f] of [
    [24.6, 34.6, 0],
    [35.7, 32.2, 1.4],
    [28.2, 25.9, 2.2],
    [37.4, 39.8, 0.7],
  ]) {
    on('bh_treiblicht', x, z, 20, 0, { ...kerzen, phase: f });
  }
  // was das Meer im Hof liegen ließ
  on('hhand0', 26.6, 26.8, 17);
  on('hhand0', 33.6, 39.3, 17);
  on('hhand0', 22.6, 32.6, 17);
  on('hleiche0', 17.6, 34.4, 42);
  on('hrest0', 42.2, 31.6, 38);
  on('hleiche1', 25.4, 42.4, 32);
  on('bh_haufen0', 35.6, 22.6, 44);
  for (const [x, y, z, rate] of [
    [16.4, MID + 3.4, 25.4, 0.6],
    [43.6, MID + 3.4, 35.4, 0.5],
    [25.6, MID + 3.4, 44.6, 0.45],
  ]) {
    P.push({ sprite: '', x, y, z, w: 0, emit: 'drip', rate, phase: x * 1.37 });
  }

  // ---- die Kirche von innen
  for (const s of [-1, 1]) {
    const m = (x: number): number => C + s * (C - x);
    put('kh_leuchter', m(26.4), TOP + 0.25, 1.9, 38, { ...kerzen, phase: s });
    on('kh_kerzen', m(24.6), 3.5, 38, 0, { ...kerzen, phase: s + 1 });
    on('kh_moench', m(24.6), 1.6, 34, 0, { frames: 2, rate: 5, phase: s, tint: NASS });
    put('kh_luester', m(20.5), TOP + AISLE, 3.6, 66, { ...hang, ...kerzen, phase: s });
    put('kh_luester', m(20.5), TOP + AISLE, 9, 66, { ...hang, ...kerzen, phase: s + 1 });
    for (const z of [2.6, 8.8]) flat('kh_lanz' + ((z > 5 ? 1 : 0) + (s > 0 ? 1 : 0)), m(18.03), TOP + 0.8, z, 30, s < 0 ? EAST : WEST, { glow: 0.25 });
    flat('kh_banner', m(23.5), TOP + 3.7, 4.05, 34, SOUTH, banner(s));
    flat('kh_banner', m(23.5), TOP + 3.7, 10.05, 34, SOUTH, banner(s + 1));
    // an den Bruchkanten steht, was vom Maßwerk übrig ist
    put('kh_fiale', m(23.5), TOP + 4, 0.5, 20, far);
    put('klkristall0', m(25), TOP + 2, 0.5, 34, { ...far, glow: 0.2 });
    on('hrest0', m(33.6), 10.2, 38);
    on('klbusch', m(24.4), 11.4, 24, 0, { frames: 2, rate: 1.1, phase: s, glow: 0.12 });
  }
  put('kh_kerzen', 28, TOP + 0.75, 1.5, 38, kerzen);
  put('kh_kerzen', 32, TOP + 0.75, 1.5, 38, { ...kerzen, phase: 2 });
  on('hleiche2', 27.2, 5.4, 44);
  on('hleiche1', 33.2, 9.4, 32);

  // die Rose auch von innen, darunter hängen Banner; in jedem Seitenschiff liegt ein Abt zwischen seinen Kerzen
  flat('kh_rosette', C, TOP + 3.3, 10.96, 108, NORTH, { ...far, glow: 0.4 });
  for (const s of [-1, 1]) {
    const m = (x: number): number => C + s * (C - x);
    flat('kh_banner', m(26.8), TOP + 3.4, 10.95, 34, NORTH, banner(s + 3));
    flat('kh_lanz' + (s < 0 ? 0 : 2), m(19.4), TOP + 0.15, 1.03, 29, SOUTH, { glow: 0.35 });
    flat('kh_lanz1', m(21.6), TOP + 0.15, 1.03, 29, SOUTH, { glow: 0.35 });
    on('bh_lichtb', m(20.5), 1.5, 44, 0, { ...kerzen, phase: s });
  }

  // ---- Schreibstube: Am Ende des Gangs steht das Fenster, davor das Pult mit dem Buch, zwischen den Regalen Kerzen und die Schreiber
  flat('kh_chor', 4.04, TOP + 0.1, 6, 100, EAST, { glow: 0.35 });
  put('kh_pult', 6.5, TOP, 6, 36, { tint: [0.42, 0.4, 0.46] });
  put('bh_lichtb', 5, TOP, 4.3, 44, { ...kerzen, phase: 1 });
  put('bh_lichtb', 5, TOP, 7.7, 44, { ...kerzen, phase: 2 });
  put('kh_luester', 12.6, TOP + LIB, 6, 54, { ...hang, ...kerzen });
  put('bh_lichtc', 14, TOP, 2.7, 40, { ...kerzen, phase: 3 });
  put('bh_lichtc', 9.5, TOP, 2.5, 40, { ...kerzen, phase: 1.5 });
  put('hkaefig', 9.5, TOP + LIB, 8.8, 24, hang);
  on('hgerippe', 14.2, 9.2, 26);
  on('hleiche1', 12.6, 7.3, 32);
  on('bh_haufen0', 5, 9.4, 40);

  // ---- die Grotte: Durch zwei Rippenbögen blickt man auf den Kristall, der aus dem See wächst; am Ufer Pilze, aus dem Wasser greift eine Hand
  for (const x of [46.3, 48.6]) flat('rippen', x, TOP, 6, 92, EAST, { tint: [0.42, 0.5, 0.66] });
  on('klkristall0', 54.9, 6, 88, 0.45, { glow: 0.35 });
  on('klkristall1', 55.2, 4, 52, 0, { glow: 0.25, tint: [0.5, 0.95, 1.2] });
  on('klkristall1', 55.2, 8, 48, 0, { glow: 0.25, tint: [1.2, 0.7, 1.1] });
  for (const [k, x, z, w] of [
    ['klpilz', 47.6, 2.8, 68],
    ['klpilzv', 48.9, 9, 62],
    ['klbusch', 49.7, 3.4, 26],
    ['klbusch', 52.8, 9.4, 26],
    ['klfarn', 46, 3.5, 28],
  ] as const) {
    on(k, x, z, w, 0, k === 'klfarn' ? {} : { frames: 2, rate: 1.1, phase: x, glow: 0.04, tint: [0.72, 0.8, 0.9] });
  }
  on('htitanhand0', 52.4, 8, 74, -0.05, { tint: [0.75, 0.85, 1] });
  for (const [k, x, z] of [
    [0, 51.6, 4.6],
    [1, 52.6, 3.6],
    [0, 53, 5],
  ]) {
    P.push({ sprite: 'klseerose' + k, x, y: ground(x, z) + 0.012, z, w: 0.6, flat: true, rot: x * 2.1 });
  }

  // ---- die Enden der Terrasse: im Westen der Engel vor den Fenstern, im Osten der Brunnen, aus dem das Meer steigt
  put('kh_engel', 5.7, TOP, 16.4, 116, { tint: [0.4, 0.62, 0.78] });
  flat('kh_lanz1', 5.03, TOP + 0.5, 15.1, 34, EAST, { glow: 0.3 });
  flat('kh_lanz2', 5.03, TOP + 0.5, 17.7, 34, EAST, { glow: 0.3 });
  put('kh_brunnen', 53.5, TOP + 0.4, 16.5, 78, { frames: 3, rate: 9, glow: 0.06 });
  on('kh_rosen1', 54.4, 14.6, 40, 0, { glow: 0.1 });
  on('kh_rosen0', 54.4, 18.4, 40, 0, { glow: 0.1 });

  // ---- der Kreuzgang: An jedem Ende steht ein Licht, auf das man zugeht
  put('bh_pyramide', 13.8, MID, 47.2, 42, kerzen);
  put('bh_pyramide', 46, MID, 20.6, 40, { ...kerzen, phase: 1 });
  put('kr_kalt', 46.2, MID, 47.2, 29, feuer(1));
  put('kr_kalt', 14, MID, 20.6, 29, feuer(2));
  on('hleiche0', 13.8, 33.6, 40);
  // das eingestürzte Joch: Schutt, Tang, darüber die Schauseite des Saals
  on('bh_haufen0', 28.7, 45.6, 44);
  flat('kh_wimperg', C, MID + 3.1, 47.94, 150, NORTH, far);
  put('kh_kreuz', C, MID + SAAL_TOP, 48.5, 40, far);
  for (const s of [-1, 1]) flat('kh_efeu1', C + s * 2.02, MID + 3, 46.5, 60, s < 0 ? EAST : WEST, { ...hang, tint: ALGE });

  // ---- der Friedhof: ein Weg zwischen Gräbern und Laternen, durch die Torkapelle, auf das Flutgrab zu – darin der Schädel des Riesen (siehe GAZERS)
  for (const [k, x, z] of [
    [0, 5.8, 22.8],
    [4, 10.3, 23.4],
    [1, 9.7, 24.8],
    [3, 5.7, 26.2],
    [4, 5.8, 33.4],
    [0, 10.2, 33.6],
    [1, 5.8, 36],
    [2, 6.4, 38.4],
    [0, 9.8, 40.2],
  ]) {
    on('kh_grab' + k, x, z, [32, 28, 30, 27, 25][k], 0, { tint: NASS });
  }
  on('kh_baum0', 5.5, 24.5, 118, 0.22);
  on('htot0', 10.5, 28.5, 92, 0.22);
  on('kh_baum0', 10.5, 35.5, 116, 0.22);
  on('kh_baum0', 5.5, 38.5, 104, 0.22);
  for (const [k, x, z] of [
    ['kh_gras0', 6.4, 25.2],
    ['kh_gras1', 6.6, 37.2],
    ['klschilf', 6, 40.6],
    ['klschilf', 5.5, 44.6],
  ] as const) {
    on(k, x, z, k === 'klschilf' ? 26 : 24, 0, { tint: ALGE });
  }
  // die Torkapelle: An den Wänden liegen die Toten auf ihren Tumben, die Mönche davor halten Wache, vom Gewölbe hängt die Knochenkrone
  put('bh_leuchter', 8, MID + HALL, 31, 38, { ...hang, ...kerzen });
  put('kh_kreuz', 8, MID + EAVES, 29.2, 44, far);
  for (const [x, f] of [
    [5.8, 0],
    [10.2, 1],
  ]) {
    put('bh_lichta', x, MID + 0.5, 30.2, 20, { ...kerzen, phase: f });
    put('bh_lichta', x, MID + 0.5, 31.8, 20, { ...kerzen, phase: f + 2 });
  }
  for (const [x, z] of [
    [6.4, 41.6],
  ]) {
    on('hhand0', x, z, 17);
  }
  for (const [x, z, f] of [
    [7.4, 41.4, 0],
    [9.8, 43.4, 0.6],
  ]) {
    on('bh_treiblicht', x, z, 20, 0, { ...kerzen, phase: f });
  }

  // ---- der Hafen: am Ende der Sturz, davor der Engel; rechts das Wrack auf Grund, am Bug noch die Laterne
  put('kh_engel', 52, 0.5, 44.5, 124, { tint: [0.22, 0.32, 0.42], far: true });
  put('bh_bug', 53.7, 0.2, 27.5, 52, kerzen);
  put('hgerippe', 53.8, 0.75, 29.7, 26);
  put('hpfahl0', 54.4, 0.75, 31.4, 17);
  put('hleiche0', 53.8, 0.75, 30.8, 40);
  for (const [x, z] of [
    [54.5, 25.6],
    [49.6, 41],
    [54.5, 40.6],
    [49.5, 44.6],
  ]) {
    on('klschilf', x, z, 28, 0, { tint: ALGE });
  }
  for (const [k, x, z] of [
    [0, 53, 26],
    [1, 53.4, 36.4],
    [0, 51.4, 40.6],
  ]) {
    P.push({ sprite: 'klseerose' + k, x, y: 0.012, z, w: 0.7, flat: true, rot: x * 1.7 + z });
  }
  on('hhand0', 50.8, 41.4, 17);
  on('hbottich', 49.6, 24.2, 34);
  on('hopfer0', 49.6, 34, 32);
  on('hgalgen', 49.8, 30.2, 74);
  flat('kh_efeu1', 54.96, 3.9, 25.6, 60, WEST, { ...hang, tint: ALGE });
  flat('klranke0', 54.96, 4.1, 37, 46, WEST, { ...hang, tint: ALGE });
  flat('kh_efeu1', 49.04, 3.9, 42.8, 60, EAST, { ...hang, tint: ALGE });

  // ---- der Saal: Das letzte Mahl steht noch auf den Tafeln, ringsum Wasser. Wer daran saß, sitzt noch da; am Ende des Damms der König, hinter ihm die Rose
  put('kr_koenig1', C, MID + 0.25, 57.4, 80, { tint: [0.62, 0.86, 1], far: true });
  flat('kh_rosette', C, MID + 0.6, 57.96, 118, NORTH, { ...far, glow: 0.45 });
  for (const s of [-1, 1]) {
    const m = (x: number): number => C + s * (C - x);
    flat('kh_lanz' + (s < 0 ? 0 : 2), m(24.4), MID + 0.6, 57.96, 38, NORTH, { ...far, glow: 0.35 });
    put('bh_leuchter', m(26.5), MID + SAAL - 0.25, 53, 74, { ...hang, ...kerzen, phase: s });
    put('bh_lichtc', m(26.5), MID + 0.5, 51.7, 42, { ...kerzen, phase: s });
    put('bh_lichtc', m(26.5), MID + 0.5, 54.1, 42, { ...kerzen, phase: s + 1 });
    put('hopfer0', m(26.5), MID + 0.5, 52.9, 22);
    for (const z of [51.9, 53, 54.1]) on('hstuhl0', m(25.3), z, 33, 0, { tint: [0.8, 0.9, 1] });
    flat('kh_banner', m(22.04), MID + 3.5, 52.9, 40, s < 0 ? EAST : WEST, banner(s));
    on('bh_treiblicht', m(27.3), 50.2, 20, 0, { ...kerzen, phase: s + 2 });
  }
  on('hleiche2', 34.6, 55.6, 44);
  for (const [x, z, rate] of [
    [24.2, 50.6, 0.4],
    [35.6, 53, 0.5],
    [28, 55.4, 0.35],
  ]) {
    P.push({ sprite: '', x, y: MID + SAAL - 0.25, z, w: 0, emit: 'drip', rate, phase: x * 1.37 });
  }
  // wo das Wasser steht, dampft es kalt
  for (const [x, z] of [
    [6.6, 42],
    [9.4, 44.4],
    [52.6, 43],
    [53, 7.4],
    [24.4, 34],
    [35.6, 32.6],
  ]) {
    P.push({ sprite: '', x, y: ground(x, z), z, w: 0, emit: 'mist' });
  }
  return P;
}

/** Wo Raben hocken: auf Glockentürmen, Mauerkronen, Standbildern, Gräbern und am Altar */
const RAVENS: [number, number, number][] = [
  [20.4, MID + 3.5, 26.8],
  [39.6, MID + 3.5, 26.8],
  [19.5, MID + 1, 32.8],
  [40.5, MID + 1, 33.2],
  [20.4, MID + 3.5, 39.2],
  [39.6, MID + 3.5, 39.2],
  [29.4, MID + 0.75, 32.4],
  [24.8, MID + 1, 43.5],
  [35.2, MID + 1, 43.5],
  [11.5, TOP + 0.5, 19.5],
  [15.4, TOP + 0.5, 19.5],
  [44.6, TOP + 0.5, 19.5],
  [48.4, TOP + 0.5, 19.5],
  [28.4, TOP + 1.5, 0.5],
  [31.8, TOP + 1.5, 0.5],
  [11.5, MID + 3.5, 28.5],
  [11.6, MID + 3.5, 42.4],
  [48.4, 4.5, 35.4],
  [53.6, 0.8, 29.4],
  [26.6, MID + 5, 48.6],
];

/** Schädel, die sich nach einem umdrehen (mechanics/gaffer.ts): der des Riesen im Flutgrab, kleine auf dem Pult und den Tumben */
const GAZERS: NonNullable<ArenaDef['gazers']> = [
  { x: 8, y: -0.7, z: 44, yaw: -Math.PI / 2, h: 5.6, giant: true },
  { x: 5.8, y: MID + 0.5, z: 31, yaw: 0 },
  { x: 10.2, y: MID + 0.5, z: 31, yaw: Math.PI },
];

export const MAHLSTROM: ArenaDef = {
  id: 'mahlstrom',
  name: 'DER MAHLSTROM',
  where: 'IM MAHLSTROM',
  fein: true,
  himmel: 'mahlstrom',
  unlockWave: UNLOCK_WAVE,
  cells: CELLS,
  map: MAP,
  heights: HEIGHTS,
  lintelTex: T.TRIM,
  rimTex: T.KH_RETAIN,
  capTex: T.KH_CAP,
  flanks: true,
  stacked: true,
  // im Süden des Hofs: der Blick geht über den Spiegel und den Altar die Treppe hinauf zur Kirche, über ihr steht der Wirbel mit dem Mond
  start: { x: C, z: 42.6, yaw: -Math.PI / 2 },
  altar: { x: C, z: 33 },
  spawnPath: 34,
  lightBudget: 40,
  wet,
  ravens: RAVENS,
  bells: BELLS,
  gazers: GAZERS,
  stars: STARS,
  falls: [
    // aus der Kirche auf die Terrasse, von dort neben der Treppe in den Hof
    { x: 24, z: 14, y: TOP, dx: 0, dz: 1, w: 2 },
    { x: 36, z: 14, y: TOP, dx: 0, dz: 1, w: 2 },
    { x: 24, z: 22, y: MID, dx: 0, dz: 1, w: 2 },
    { x: 36, z: 22, y: MID, dx: 0, dz: 1, w: 2 },
    // am Ende des Hafens
    { x: 52, z: 46, y: 0, dx: 0, dz: -1, w: 6 },
  ],
  mirrors: [
    // Schreibstube, Kirche und Grotte; der Brunnen auf der Terrasse; Hafen, Flutgrab und Saal; der Weg über den Friedhof; der Hof (von der Terrasse aus sieht man seinen Spiegel auch)
    { y: TOP, x0: 3, z0: 1, x1: 16.6, z1: 11, k: 0.9 },
    { y: TOP, x0: 16.6, z0: 0, x1: 43, z1: 13.4, k: 0.95, sky: true },
    { y: TOP - 0.25, x0: 43.6, z0: 1, x1: 57, z1: 11, k: 0.95 },
    { y: TOP, x0: 46, z0: 13, x1: 57, z1: 19.4, k: 0.9, sky: true },
    { y: 0, x0: 48, z0: 21, x1: 56, z1: 47, k: 0.95, sky: true },
    { y: 0.5, x0: 4, z0: 35.6, x1: 11.6, z1: 47, k: 0.95, sky: true },
    { y: MID, x0: 4, z0: 21, x1: 11.6, z1: 36.6, k: 0.9, sky: true },
    { y: MID - 0.25, x0: 20.6, z0: 47.6, x1: 39.4, z1: 59, k: 0.95 },
    { y: MID, x0: 11, z0: 13, x1: 48, z1: 48.6, k: 0.95, sky: true },
  ],
  musicKey: 2,
  boss: 'DER ERTRUNKENE ABT',
  bossKind: 'bell',
  tip: 'SCHIESS AUF DIE GLOCKEN: IHR SCHLAG BETÄUBT DIE BRUT',
  tipCol: AQUA,
  theme: {
    fog: [0.018, 0.028, 0.075],
    fogDensity: 0.033,
    ambient: [0.1, 0.12, 0.215],
    moonDir: [0.16, 0.82, -0.55],
    moonCol: [0.13, 0.25, 0.4],
    glow: [0, 0, 0],
    // tiefblaue Nacht, am Horizont Petrol; der Wirbel türkis und violett
    sky: {
      top: [0.005, 0.012, 0.038],
      horizon: [0.03, 0.15, 0.235],
      auroraA: [0.12, 0.9, 0.86],
      auroraB: [0.62, 0.26, 1],
      moon: [0.6, 0.76, 0.86],
      moonDark: [0.24, 0.4, 0.58],
      halo: [0.13, 0.34, 0.52],
      ridge: [0.006, 0.012, 0.032],
    },
  },
  lights,
  fixed,
  props,
};
