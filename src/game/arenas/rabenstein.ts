// Arena 4: der Rabenstein – der Richtplatz im Gewitter.
import type { ArenaDef, FixedLight, LightDef, PropDef, RodDef } from '../arena-def';
import { CEIL_H, type CellType, LINTEL, type Seg, h2 } from '../arena';
import { T } from '../../art/tiles/ids';
import { UNLOCK_WAVE } from '../data/waves';
import type { RGB } from '../../gfx/renderer';
import { AMBER, GHOST, VIOLET, torch } from './common';

/**
 * Ein Richtplatz, über dem das Gewitter steht. Mitten auf dem Platz der Rabenstein: drei Stufen, oben der Altar. Ringsum stehen vier
 * Räder auf ihren Pfählen, jedes in einer großen Lache – in sie fährt der Blitz (siehe mechanics/gewitter.ts und `rods`). An drei Seiten
 * läuft der Laubengang, im Norden steigt die Freitreppe zur Terrasse vor dem Blutgericht. Hinter dem Laubengang liegen im Westen der
 * Galgenberg, im Osten, ein Stockwerk tiefer, der Kerker mit seinen Zellen, im Süden der Schädelkeller, dazwischen im Südwesten die
 * Pestgrube. Alles hängt aneinander: man kommt einmal ganz herum, ohne den Platz zu betreten.
 *
 * Kartenzeichen:
 *   # Mauer   % Kerkermauer   H Mauer der Halle   G J X Schauseite (Mauer, Pilaster, Türme)   d Portal   e Seitentür
 *   . Pflaster   x Stufen des Rabensteins   y oben   : Runenring   B Altar   S sein Pfosten   R Rad   O Schandturm   w Mäuerchen
 *   , Laubengang   P sein Pfeiler   a v Durchgang   t Terrasse   b 8 9 Brüstung   D Treppenwange   ^ u < Treppen
 *   m Marmor   r Läufer   c Richterbank   j Stuhl des Richters   K Säule   p Schranke
 *   l Erde   n Wurzelstock   ~ Pestgrube   s Schädelkeller   T Gebeinkiste   k Kerker   g Zellentür   q Q Pfeiler   z Henkerstube
 */
const MAP = [
  '####################################################################',
  '####################HHHHHHHHHHHHHHHHHHHHHHHHHHHH####################',
  '####################HHHHHHHHHHHHHHHHHHHHHHHHHHHH####################',
  '####################HHmmmmmmcccccjjcccccmmmmmmHH####################',
  '########lllllllll###HHmmmmmmccccccccccccmmmmmmHH###zzzzzzzzzz#######',
  '########lllllllll###HHmmmmmmccccccccccccmmmmmmHH###zzzzzzzzzz#######',
  '########lllllllll###HHmmmKmmmmmmmrrmmmmmmmKmmmHH###zzzzzzzzzz#######',
  '########llllnllllvvvvvmmmmmmmKmmmrrmmmKmmmmmmmvvvvvzzzQzzQzzz#######',
  '########lllllllllvvvvvmmppppmmmmmrrmmmmmppppmmvvvvvzzzzzzzzzz#######',
  '########lllllllll###HHmmmmmmmmmmmrrmmmmmmmmmmmHH###zzzzzzzzzz#######',
  '########lllllllll###HHmmmKmmmKmmmrrmmmKmmmKmmmHH###zzzQzzQzzz#######',
  '########nllllllll###HHmmmmmmmmmmmrrmmmmmmmmmmmHH###zzzzzzzzzz#######',
  '########lllllllllXXXXHmmmmmmmmmmmrrmmmmmmmmmmmHXXXXzzzzzzzzzz#######',
  '#########aa###aa#XXXXGGeeGGGGJJddddddJJGGGGeeGGXXXX#aa###aa#########',
  '#########aa###aa#XXXXGGeeGGGGJJddddddJJGGGGeeGGXXXX#aa###aa#########',
  '##tttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttt##',
  '##tttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttt##',
  '##tttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttt##',
  '##tttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttt##',
  '##tttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttt##',
  '##^^^Db9b8b9b8b9b8b9b8b9b8D^^^^^^^^^^^^^^D8b9b8b9b8b9b8b9b8b9uuu9b##',
  '##^^^Dlllllllll##,,P......D^^^^^^^^^^^^^^D......P,,%%%%%%%%%%uuu%%%%',
  '##^^^Dlllllllll##,,,......D^^^^^^^^^^^^^^D......,,,%%kkkkkk%%uuu%%%%',
  '##llllllllllnll##,,,....ww................ww....,,,%%kkkkkk%%uuu%%%%',
  '##lllllllllllll##,,P............................P,,%%kkk%%%%%uuu%%%%',
  '##lllllllllllll##,,,............................,,,%%kkk%kk%kk%kkk%%',
  '##lllllllllllll##,,,............................,,,%%kkkgkkgkkgkkk%%',
  '##lllllllllllll##,,P...R....................R...P,,%%kkkgkkgkkgkkk%%',
  '##lllllllllllllaa,,,........xxxxxxxxxxxx........,,,<<kkk%kk%kk%kkk%%',
  '##lllllllllllllaa,,,.......xSxxxxxxxxxxSx.......,,,<<kkk%%%%%%%kkk%%',
  '##lllllllllllll##,,P.......xxyyyyyyyyyyxx.......P,,%%kkk%kk%kk%kkk%%',
  '##lllllllllllll##,,,.......xxyy::::::yyxx.......,,,%%kkkgkkgkkgkkk%%',
  '##lllllllllllll##,,,.......xxyy:yyyy:yyxx.......,,,%%kkkgkkgkkgkkk%%',
  '##lllllllllllll##,,P..OO...xxyy:yBBy:yyxx...OO..P,,%%kkk%kk%kk%kkk%%',
  '##llllllllllnll##,,,..OO...xxyy:yBBy:yyxx...OO..,,,%%kkk%%%%%%%kkk%%',
  '##lllllllllllll##,,,.......xxyy:yyyy:yyxx.......,,,%%kkkkkkkkkkkkk%%',
  '##lllllllllllll##,,P.......xxyy::::::yyxx.......P,,%%kkkkkkkkkkkkk%%',
  '##lllllllllllll##,,,.......xxyyyyyyyyyyxx.......,,,%%kkkkkkkkkkkkk%%',
  '##lllllllllllll##,,,.......xSxxxxxxxxxxSx.......,,,%%kkkkkkkkkkkkk%%',
  '##lllllllllllll##,,P........xxxxxxxxxxxx........P,,%%kkkkkkkkkkkkk%%',
  '##lllllllllllllaa,,,...R....................R...,,,<<kkk%%%%%%%kkk%%',
  '##lllllllllllllaa,,,............................,,,<<kkk%kk%kk%kkk%%',
  '##lllllllllllll##,,P.........ww......ww.........P,,%%kkkgkkgkkgkkk%%',
  '##lnlllllllllll##,,,............................,,,%%kkkgkkgkkgkkk%%',
  '##lllllllllllll##,,P,,P,,P,,P,,P,,,,P,,P,,P,,P,,P,,%%kkk%kk%kk%kkk%%',
  '##lllllllnlllll##,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,%%kkk%%%%%%%kkk%%',
  '##lllllllllllll##,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,%%kkk%kk%kk%kkk%%',
  '######aaa###########aa####aa####aaaa####aa####aa###%%kkkgkkgkkgkkk%%',
  '######aaa###########aa####aa####aaaa####aa####aa###%%kkkgkkgkkgkkk%%',
  '##lllllllllllll#####aa####aa####aaaa####aa####aa###%%kkk%kk%kk%kkk%%',
  '##lllllllllllnl###ssssssssssssssssssssssssssssssss#%%kkk%%%%%%%kkk%%',
  '##lllllllllllll###ssssssssssssssssssssssssssssssss#%%%%kk%%%%%kk%%%%',
  '##lll~~~~~~llll###ssssssssssssssssssssssssssssssss#%%kkkkkkkkkkkkk%%',
  '##lll~~~~~~llllaassssQssssQssssQssssQssssQssssQssss<<kkkkkkkkkkkkk%%',
  '##lll~~~~~~llllaassssssssssssssssssssssssssssssssss<<kkkqkkkkkqkkk%%',
  '##lll~~~~~~llll###sssssssssssssssTTsssssssssssssss#%%kkkkkkkkkkkkk%%',
  '##lll~~~~~~llll###ssssssssssssssssssssssssssssssss#%%kkkkkkkkkkkkk%%',
  '##lll~~~~~~llll###sssQssssQssssQssssQssssQssssQsss#%%kkkkkkkkkkkkk%%',
  '##lllllllllllll###ssssssssssssssssssssssssssssssss#%%kkkqkkkkkqkkk%%',
  '##lllllllllllll###TssssssssssssssssssssssssssssssT#%%kkkkkkkkkkkkk%%',
  '##nllllllllllll###TssssTTsssTTssssssssTTsssTTssssT#%%kkkkkkkkkkkkk%%',
  '###################################################%%%%%%%%%%%%%%%%%',
  '###################################################%%%%%%%%%%%%%%%%%',
];
/** Höhen dazu, in Viertelschritten (nach 9 geht es mit : ; < weiter): Kerker 0, Platz 4, Terrasse und Halle 10 */
const HEIGHTS = [
  '::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::;;;<<<<<<;;;::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::;;;<<<<<<;;;::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::;;;;;;;;;;;;::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::',
  '448884::::::::::::::::::::4888888888888884:::::::::::::::::::888::44',
  '44666444444444444444444444466666666666666444444444400000000006660000',
  '44444444444444444444444444444444444444444444444444400000000004440000',
  '44444444444444444444444444444444444444444444444444400000000002220000',
  '44555555554444444444444444444444444444444444444444400000000000000000',
  '44566666655444444444444444444444444444444444444444400000000000000000',
  '44667777665544444444444444444444444444444444444444400000000000000000',
  '44677777766554444444444444444444444444444444444444400000000000000000',
  '44778888776654444444444444445555555555554444444444420000000000000000',
  '44788888877654444444444444456666666666665444444444420000000000000000',
  '44889999887655444444444444456777777777765444444444400000000000000000',
  '44899::9987665444444444444456777777777765444444444400000000000000000',
  '4489::::987765444444444444456777777777765444444444400000000000000000',
  '4489::::988765444444444444456777777777765444444444400000000000000000',
  '4489::::988765444444444444456777777777765444444444400000000000000000',
  '4489::::988765444444444444456777777777765444444444400000000000000000',
  '4489::::987765444444444444456777777777765444444444400000000000000000',
  '44899::9987665444444444444456777777777765444444444400000000000000000',
  '44889999887655444444444444456666666666665444444444400000000000000000',
  '44788888877654444444444444445555555555554444444444400000000000000000',
  '44778888776654444444444444444444444444444444444444420000000000000000',
  '44677777766554444444444444444444444444444444444444420000000000000000',
  '44667777665544444444444444444444444444444444444444400000000000000000',
  '44566666655444444444444444444444444444444444444444400000000000000000',
  '44555665554444444444444444444444444444444444444444400000000000000000',
  '44455555544444444444444444444444444444444444444444400000000000000000',
  '44444444444444444444444444444444444444444444444444400000000000000000',
  '44444444444444444444444444444444444444444444444444400000000000000000',
  '44444444444444444444444444444444444444444444444444400000000000000000',
  '44444444444444444444444444444444444444444444444444400000000000000000',
  '44443333333344444444444444444444444444444444444444400000000000000000',
  '44432222222234444444444444444444444444444444444444400000000000000000',
  '44432111111234444444444444444444444444444444444444400000000000000000',
  '44432111111234444444444444444444444444444444444444420000000000000000',
  '44432111111234444444444444444444444444444444444444420000000000000000',
  '44432111111234444444444444444444444444444444444444400000000000000000',
  '44432111111234444444444444444444444444444444444444400000000000000000',
  '44432111111234444444444444444444444444444444444444400000000000000000',
  '44432222222234444444444444444444444444444444444444400000000000000000',
  '44443333333344444444444444444444444444444444444444400000000000000000',
  '44444444444444444444444444444444444444444444444444400000000000000000',
  '44444444444444444444444444444444444444444444444444400000000000000000',
  '44444444444444444444444444444444444444444444444444400000000000000000',
];
/** Mittelachse */
const C = 34;
/** Der Platz samt Laubengang und Schädelkeller; die Terrasse mit allem, was auf ihr steht. Der Kerker liegt auf null */
const MID = 1,
  TOP = 2.5;

const at = (x: number, z: number): string => MAP[z]?.[x] ?? '#';
/** Höhe des Bodens in der Zelle, in der dieser Punkt liegt (bei Treppen ihr Fuß) */
const ground = (x: number, z: number): number => (HEIGHTS[Math.floor(z)].charCodeAt(Math.floor(x)) - 48) / 4;

// ---------------------------------------------------------------- Wasser und Böden

/** Die vier Räder: hier schlägt der Blitz ein, und so weit reicht die Lache ringsum, durch die er läuft (Halbachsen) */
const RODS: RodDef[] = [
  { x: 23.5, z: 27.5, top: 4.9, rx: 3.3, rz: 2.8 },
  { x: 44.5, z: 27.5, top: 4.9, rx: 3.3, rz: 2.8 },
  { x: 23.5, z: 40.5, top: 4.9, rx: 3.3, rz: 2.8 },
  { x: 44.5, z: 40.5, top: 4.9, rx: 3.3, rz: 2.8 },
];
/** Kleinere Lachen, durch die nichts fließt: vor der Freitreppe, wo sich die Schauseite spiegelt, und vor dem Altar */
const PUDDLES: [number, number, number, number][] = [
  [34.4, 25.2, 3.4, 1.5],
  [33.2, 41.6, 2, 1],
];
const puddle = (x: number, z: number): boolean =>
  RODS.some((r) => ((x - r.x) / r.rx) ** 2 + ((z - r.z) / r.rz) ** 2 < 1) || PUDDLES.some(([px, pz, rx, rz]) => ((x - px) / rx) ** 2 + ((z - pz) / rz) ** 2 < 1);
const wet = (x: number, z: number): boolean => {
  const c = at(Math.floor(x), Math.floor(z));
  return c === '~' || (c === '.' && puddle(x, z));
};
const pave = (x: number, z: number): number => {
  const w = (a: number, b: number): number => (puddle(a, b) ? 1 : 0);
  const bits = w(x, z) | (w(x + 1, z) << 1) | (w(x, z + 1) << 2) | (w(x + 1, z + 1) << 3);
  return bits ? T.KH_WET0 + bits : T.KH_PAVE0 + Math.floor(h2(x + 5, z + 11) * 5);
};
const flag = (x: number, z: number): number => T.BH_FLAG0 + Math.floor(h2(x + 5, z + 11) * 4);
/** ... dazwischen hier und da ein Grab */
const graves = (x: number, z: number): number => (h2(x * 3 + 7, z * 5 + 1) < 0.1 ? T.BH_GRAVE0 + Math.floor(h2(x, z + 3) * 3) : flag(x, z));
const earth = (x: number, z: number): number => {
  const r = h2(x + 3, z + 17);
  return T.BH_EARTH0 + (r < 0.1 ? 0 : r < 0.56 ? 1 : 2);
};
const water = (x: number, z: number): number => {
  const r = h2(x + 1, z + 7);
  return r < 0.2 ? T.BH_WATER2 : r < 0.4 ? T.BH_WATER3 : T.BH_WATER;
};
const marble = (x: number, z: number): number => ((x + z) & 1 ? T.KH_MARBLE : T.KH_MARBLE2);
const runner = (x: number): number => (x === C - 1 ? T.BH_RUN_L : T.BH_RUN_R);
const cellar = (x: number, z: number): number => (h2(x * 5 + 1, z * 3 + 2) < 0.3 ? T.KE_BODEN : flag(x, z));

// ---------------------------------------------------------------- Mauern

/** Mauern und Laubengang sind gleich hoch */
const EAVES = 3.5;
/** Halle: ihre Decke, ihre Mauern, die Schauseite davor und die Türme */
const HALL_H = 4,
  WALL_H = 5,
  FRONT_H = 5,
  DOOR_H = 6,
  TOWER_H = 8;
const wall = (level: number) => (x: number, z: number, dx: number, dz: number): number => {
  const c = at(x - dx, z - dz);
  const r = h2(x * 7 + 3 + level * 13, z * 3 + 5);
  if (c === 's') return level === 0 ? T.BH_SKULLS0 + (r < 0.2 ? 1 : r < 0.6 ? 0 : 2) : r < 0.5 ? T.BH_LOCULI : T.BH_LOCULI2;
  if (c === 'z') return level === 0 ? (r < 0.3 ? T.BH_HAKEN : T.SM_WAND) : r < 0.3 ? T.SM_ROHR : T.SM_WAND;
  if (c === '~' || c === 'l') return level === 0 ? (r < 0.2 ? T.BH_LOCULI2 : r < 0.36 ? T.KE_KETTEN : T.KE_WAND) : level === 1 && r < 0.24 ? T.KE_ZELLE : T.KE_WAND;
  if (level === 0) return r < 0.14 ? T.KE_ZELLE : r < 0.3 ? T.KE_KETTEN : r < 0.46 ? T.KE_WAND2 : T.KE_WAND;
  return level === 1 && r < 0.2 ? T.KE_ZELLE : T.KE_WAND;
};
/** Über dem Laubengang: Zellen, aus denen noch Arme hängen, und dazwischen ein Fenster, hinter dem Licht brennt */
const lit = (x: number, z: number): boolean => h2(x * 5 + 9, z * 11 + 1) < 0.2;
const storey = (x: number, z: number): number => {
  if ((z === 44 ? x - 1 : z) % 3 === 0) return T.KE_PFEILER;
  return lit(x, z) ? T.KH_LIT : h2(x * 3 + 1, z * 7) < 0.56 ? T.KE_ZELLE : T.KE_WAND2;
};
const UPPER: Seg[] = [
  { y0: CEIL_H, y1: CEIL_H + LINTEL, tex: T.KE_PFEILER_TOP },
  { y0: CEIL_H + LINTEL, y1: 3, tex: storey },
  { y0: 3, y1: EAVES, tex: T.KH_EAVE },
];
/** Wand der Halle in der Höhe y, nach innen */
const inner = (y: number): number => (y === 0 ? T.KH_NAVE : y < 3 ? T.KH_NAVE2 : T.KH_NAVE3);
/** Schauseite des Blutgerichts von der Höhe h: blauer Stein, Pilaster mit gelben Runen, oben der Fries aus Schädeln */
const front = (h: number, from = 0): Seg[] => {
  const segs: Seg[] = [];
  for (let y = Math.floor(from); y < h; y++) {
    segs.push({
      y0: Math.max(y, from),
      y1: Math.min(h, y + 1),
      tex: (x, _z, dx, dz) => {
        if (dz === 1) return inner(y);
        const a = Math.min(x, 67 - x);
        if (y === h - 1) return T.PY_FRIES;
        if (dx === 0 && (a === 21 || a === 25 || a === 29 || a === 30 || a === 17 || a === 20)) return y === h - 2 ? T.PY_PFEILER_TOP : T.PY_PFEILER;
        if (dx === 0 && (y === 2 || (y === 5 && a < 21)) && (a === 27 || a === 18 || a === 19)) return T.KH_LIT;
        return y === 0 ? T.HELL_LOW : T.HELL_SLAB;
      },
    });
  }
  return segs;
};

const block = (h: number, side: CellType['topTex'], top: CellType['topTex'], more: Partial<CellType> = {}): CellType => ({ solid: true, height: h, ceil: 0, segs: [{ y0: 0, y1: h, tex: side! }], topTex: top, ...more });
const open = (floorTex: CellType['floorTex'], riserTex: number = T.BH_RISER): CellType => ({ solid: false, height: 0, ceil: 0, floorTex, riserTex });
const stairs = (dx: number, dz: number, more: Partial<CellType> = {}): CellType => ({ solid: false, height: 0, ceil: 0, floorTex: T.BH_STEP, riserTex: T.BH_RISER, stair: [dx, dz], ...more });
const roofed = (floorTex: CellType['floorTex'], ceil: number, ceilTex: CellType['ceilTex'], over: number, lintel: Seg[]): CellType => ({ solid: false, height: 0, ceil, floorTex, ceilTex, over, lintel });

/** Der Kerker: so hoch seine Mauern, und so hoch die Decke in Kerker, Schädelkeller und Henkerstube – niedriger käme der Fürst nicht hinein */
const CELLAR_H = 4.5,
  CELLAR_CEIL = 2.5;
const cellarWall = (level: number) => (x: number, z: number): number => {
  const r = h2(x * 7 + 3 + level * 13, z * 3 + 5);
  return level > 0 ? (r < 0.2 ? T.KE_WAND2 : T.KE_WAND) : r < 0.24 ? T.KE_ZELLE : r < 0.44 ? T.KE_KETTEN : r < 0.6 ? T.KE_WAND2 : T.KE_WAND;
};
const ribs = (x: number): number => (x === 54 || x === 64 || x === 59 ? T.KE_GRAT : T.KE_DECKE);
const tower = (h: number, ceil: number, top: Seg[] = []): CellType => ({
  solid: true,
  height: h,
  ceil: 0,
  segs: [{ y0: 0, y1: ceil - 1, tex: T.KE_PFEILER }, { y0: ceil - 1, y1: ceil, tex: T.KE_PFEILER_TOP }, ...top],
});

/** Ein Pfeiler darin, bis unter die Decke */
const POST: Seg[] = [
  { y0: 0, y1: 1, tex: T.KE_PFEILER },
  { y0: 1, y1: CELLAR_CEIL - 1, tex: T.KE_PFEILER },
  { y0: CELLAR_CEIL - 1, y1: CELLAR_CEIL, tex: T.KE_PFEILER_TOP },
];

const CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: EAVES,
    ceil: 0,
    segs: [...[0, 1, 2].map((k) => ({ y0: k, y1: k + 1, tex: wall(k) })), { y0: 3, y1: EAVES, tex: T.KH_EAVE }],
  },
  '%': { solid: true, height: CELLAR_H, ceil: 0, segs: [...[0, 1, 2, 3].map((k) => ({ y0: k, y1: k + 1, tex: cellarWall(k) })), { y0: 4, y1: CELLAR_H, tex: T.KH_EAVE }] },
  P: tower(EAVES, CEIL_H, UPPER),
  // ---- Blutgericht
  H: { solid: true, height: WALL_H, ceil: 0, segs: [0, 1, 2, 3, 4].map((y) => ({ y0: y, y1: y + 1, tex: y < HALL_H ? inner(y) : T.HELL_SLAB })) },
  G: { solid: true, height: FRONT_H, ceil: 0, segs: front(FRONT_H) },
  J: { solid: true, height: DOOR_H, ceil: 0, segs: front(DOOR_H) },
  X: { solid: true, height: TOWER_H, ceil: 0, segs: front(TOWER_H) },
  d: { ...roofed((x) => (x === C - 1 || x === C ? runner(x) : T.KH_DAIS), 2.5, T.KE_DECKE, DOOR_H, front(DOOR_H, 2.5)) },
  e: { ...roofed(T.KH_DAIS, 2, T.KE_DECKE, FRONT_H, front(FRONT_H, 2)) },
  m: { solid: false, height: 0, ceil: HALL_H, floorTex: marble, ceilTex: T.KH_VAULT },
  r: { solid: false, height: 0, ceil: HALL_H, floorTex: runner, ceilTex: T.KH_VAULT },
  c: { solid: false, height: 0, ceil: HALL_H - 0.25, floorTex: T.KH_DAIS, ceilTex: T.KH_VAULT, riserTex: T.KH_RISER },
  j: block(0.25, T.KH_RISER, T.KH_CAP, { roofTex: T.KH_VAULT }),
  p: block(0.5, T.KH_PEW, T.KH_PEWTOP, { roofTex: T.KH_VAULT }),
  K: {
    solid: true,
    height: HALL_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.PY_PFEILER },
      { y0: 1, y1: 2, tex: T.PY_PFEILER },
      { y0: 2, y1: 3, tex: T.PY_PFEILER },
      { y0: 3, y1: HALL_H, tex: T.PY_PFEILER_TOP },
    ],
  },
  v: { ...roofed(flag, 1.75, T.KE_DECKE, EAVES, [{ y0: 1.75, y1: 2, tex: T.KE_PFEILER_TOP }, { y0: 2, y1: EAVES, tex: T.KH_NAVE2 }]) },
  // ---- der Rabenstein und was auf dem Platz steht
  B: block(0.5, T.ALTAR, T.ALTARTOP),
  S: block(0.75, T.KE_PFEILER_TOP, T.BH_CAP),
  R: block(0.5, T.HELL_EISEN, T.HELL_EISEN),
  O: tower(3, 3),
  w: block(0.75, T.HELL_LOW, T.BH_CAP),
  b: block(0.5, T.BH_BALU, T.BH_CAP, { footTex: T.KE_WAND }),
  '8': block(0.5, T.BH_BALU, T.BH_CAP, { footTex: T.KE_KETTEN }),
  '9': block(0.5, T.BH_BALU, T.BH_CAP, { footTex: T.KE_ZELLE }),
  D: block(2, 0, T.BH_CAP, {
    segs: [
      { y0: 0, y1: 1, tex: T.HELL_LOW },
      { y0: 1, y1: 2, tex: T.PY_FRIES },
    ],
  }),
  n: block(0.25, T.BH_EARTH0 + 1, T.BH_EARTH0 + 1),
  T: block(0.5, T.BH_BOX, T.BH_CAP, { roofTex: T.BH_VAULT }),
  q: { ...tower(CELLAR_H, CELLAR_CEIL), segs: [...POST, { y0: CELLAR_CEIL, y1: CELLAR_H, tex: T.KE_WAND }] },
  Q: { ...tower(EAVES, CELLAR_CEIL), segs: [...POST, { y0: CELLAR_CEIL, y1: EAVES, tex: T.KE_WAND }] },
  // ---- im Freien
  '.': open(pave),
  x: open((x, z) => (h2(x + 2, z + 19) < 0.86 ? T.HELL_SLAB : T.HELL_LOW)),
  y: open(T.HELL_SLAB),
  ':': open(T.RUNEFLOOR),
  t: open(flag),
  l: open(earth, T.BH_EARTH0 + 1),
  '~': open(water, T.BH_EARTH0 + 1),
  '^': stairs(0, -1),
  u: stairs(0, -1),
  // ---- unter Dach
  '<': stairs(-1, 0, { ceil: 1.75, ceilTex: T.KE_DECKE, over: 3.5, lintel: [{ y0: 1.75, y1: 3.5, tex: T.KE_WAND }] }),
  ',': roofed(flag, CEIL_H, T.KE_DECKE, EAVES, UPPER),
  a: roofed(flag, CEIL_H, T.KE_DECKE, EAVES, UPPER),
  s: roofed(graves, CELLAR_CEIL, T.BH_VAULT, EAVES, [{ y0: CELLAR_CEIL, y1: EAVES, tex: T.KE_WAND }]),
  z: roofed(T.SM_BODEN, CELLAR_CEIL, T.SM_DECKE, EAVES, [{ y0: CELLAR_CEIL, y1: EAVES, tex: T.SM_WAND }]),
  k: roofed(cellar, CELLAR_CEIL, ribs, CELLAR_H, [{ y0: CELLAR_CEIL, y1: CELLAR_H, tex: T.KE_WAND }]),
  g: roofed(cellar, 1.5, T.KE_DECKE, CELLAR_H, [{ y0: 1.5, y1: 2, tex: T.KE_PFEILER_TOP }, { y0: 2, y1: CELLAR_H, tex: T.KE_WAND }]),
};

// ---------------------------------------------------------------- Licht

const dim = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
/** Kaltes Feuer, stahlblau – und der Schwefel, der hinter den Fenstern brennt */
const STEEL: RGB = [0.3, 0.56, 1],
  SULPHUR: RGB = [1, 0.8, 0.3];
const shine = (x: number, y: number, z: number, radius: number, col: RGB, k: number): LightDef => ({ x, y, z, radius, col: dim(col, k), sprite: '', sx: x, sy: 0, sz: z, phase: x * 1.7 + z });
/** Pechfackel – oder eine mit kaltem Feuer */
const fackel = (x: number, z: number, dx: number, dz: number, cold = false, y = 0.82): LightDef => {
  const t = torch(x, z, dx, dz, cold ? 'c' : 'o', y);
  return cold ? { ...t, col: dim(STEEL, 1.35) } : t;
};

function lights(): LightDef[] {
  const L: LightDef[] = [];
  /** und ihr Gegenstück auf der anderen Seite des Platzes */
  const pair = (x: number, z: number, dx: number, dz: number, cold = false, y = MID + 0.82): void => void L.push(fackel(x, z, dx, dz, cold, y), fackel(2 * C - x, z, -dx, dz, cold, y));
  // Kristall über dem Altar
  L.push({ x: C, y: MID + 2.25, z: 34, radius: 9, col: VIOLET, sprite: 'crystal', sx: C, sy: MID + 1.47, sz: 34, phase: 0 });
  // Laubengang, dem Platz zugewandt; Schandtürme
  pair(20, 24.5, 1, 0);
  pair(20, 33.5, 1, 0, true);
  pair(20, 42.5, 1, 0);
  pair(25.5, 44, 0, -1, true);
  pair(31.5, 44, 0, -1);
  pair(24, 34, 1, 0, false, MID + 1.5);
  // Feuerschalen oben an der Freitreppe, Fackeln am Portal und an den Türmen
  L.push(shine(27.4, TOP + 1.4, 18.6, 6.5, STEEL, 1.3), shine(40.6, TOP + 1.4, 18.6, 6.5, STEEL, 1.3));
  pair(29.5, 15, 0, 1, false, TOP + 1.05);
  pair(18.5, 15, 0, 1, true, TOP + 0.9);
  // Terrasse: an den Mauern links und rechts
  pair(5.5, 15, 0, 1, false, TOP + 0.82);
  // unter dem Dach des Laubengangs glimmen Laternen
  for (const [x, z] of [
    [17.7, 22.6],
    [17.7, 37.5],
    [23.5, 46],
    [30, 46],
  ]) {
    for (const lx of [x, 2 * C - x]) L.push({ x: lx, y: MID + 1, z, radius: 5, col: dim(SULPHUR, 0.7), sprite: 'lamp', sx: lx, sy: MID + CEIL_H - 14 / 32, sz: z, phase: lx + z });
  }
  // Galgenberg: Totenlichter, eine Pechfackel an jedem Weg
  L.push(fackel(15, 26.5, -1, 0, false, MID + 0.82), fackel(15, 38.5, -1, 0, true, MID + 0.82), fackel(2, 38, 1, 0, true, TOP + 0.6), fackel(2, 25.5, 1, 0, false, MID + 1));
  L.push(shine(5.6, TOP + 0.8, 33.6, 6, SULPHUR, 0.55), shine(10.6, MID + 1, 44.4, 4, AMBER, 0.6));
  // Pestgrube: das Wasser fault
  L.push(shine(8, 0.9, 54.5, 6.5, GHOST, 0.42), fackel(2, 50.5, 1, 0, false, MID + 0.82), fackel(15, 57.5, -1, 0, false, MID + 0.82));
  // Schädelkeller: Kerzen auf den Kisten, Leuchter aus Gebein
  L.push(shine(C, MID + 0.9, 55.5, 6, AMBER, 0.95), shine(24, MID + 0.9, 59.8, 4.6, AMBER, 0.85), shine(44, MID + 0.9, 59.8, 4.6, AMBER, 0.85));
  L.push(shine(24, MID + 1.7, 54.5, 5.5, SULPHUR, 0.8), shine(44, MID + 1.7, 54.5, 5.5, SULPHUR, 0.8));
  L.push(fackel(18, 56.5, 1, 0, true, MID + 0.82), fackel(50, 56.5, -1, 0, true, MID + 0.82));
  // Kerker: im Gang brennt Pech, in den Zellen fast nichts
  for (const z of [32, 47]) L.push(fackel(53, z, 1, 0), fackel(66, z - 2, -1, 0, true));
  L.push(fackel(66, 37.5, -1, 0), fackel(56, 24.5, -1, 0, true), fackel(59.5, 35, 0, 1), fackel(58, 51.99, 0, 1), fackel(53, 58.5, 1, 0, true), fackel(66, 56.5, -1, 0), fackel(59.5, 61, 0, -1));
  L.push(shine(58, 0.8, 28.4, 3, GHOST, 0.5), shine(61, 0.8, 47.6, 3, GHOST, 0.5));
  // Halle: Leuchter, die Lichter am Richterstuhl
  L.push(shine(C, TOP + 2.4, 6.4, 9, AMBER, 1.05), shine(C, TOP + 2.4, 10.4, 9, AMBER, 0.95));
  L.push(shine(30, TOP + 2, 3.8, 4.8, SULPHUR, 0.8), shine(38, TOP + 2, 3.8, 4.8, SULPHUR, 0.8));
  L.push(fackel(22, 10.5, 1, 0, true, TOP + 0.9), fackel(46, 10.5, -1, 0, true, TOP + 0.9));
  // Armesünderacker, Henkerstube
  L.push(fackel(8, 7.5, 1, 0, true, TOP + 0.82), shine(14.4, TOP + 0.7, 4.8, 4.2, AMBER, 0.7));
  L.push(fackel(61, 6.5, -1, 0, false, TOP + 0.82), fackel(55.5, 13, 0, -1, false, TOP + 0.82), fackel(55.5, 4, 0, 1, true, TOP + 0.82));
  return L;
}

/** Festes Licht: der Schein aus den Fenstern, kaltes Licht von unten an die Schauseite */
function fixed(): FixedLight[] {
  const L: FixedLight[] = [];
  const spot = (x: number, y: number, z: number, dx: number, dy: number, dz: number, cone: number, radius: number, col: RGB, k: number): void => {
    const l = Math.hypot(dx, dy, dz);
    L.push({ x, y, z, radius, col: dim(col, k), dir: [dx / l, dy / l, dz / l], cone });
  };
  for (const s of [-1, 1]) {
    spot(C + s * 15, TOP + 0.2, 17.4, 0, 1, -0.75, 1.1, 11, STEEL, 1.7);
    spot(C + s * 8, TOP + 0.2, 17.2, 0, 1, -0.8, 1.1, 9, [0.34, 0.44, 1], 1.4);
    // die Fenster der Schauseite werfen gelbe Felder auf die Terrasse
    for (const a of [18.5, 27.5]) spot(C + s * (C - a), TOP + 2.6, 14.8, 0, -1, 0.7, 0.62, 7.5, SULPHUR, 1.2);
  }
  spot(C, TOP + 2.8, 16.6, 0, 1, -0.8, 1, 9, [0.4, 0.42, 1], 1.3);
  // durch das Portal fällt Licht aus der Halle die Treppe hinab
  spot(C, TOP + 2, 13, 0, -0.42, 1, 0.62, 14, SULPHUR, 1.5);
  // unter jedem erleuchteten Fenster über dem Laubengang ein Schimmer
  for (let z = 21; z < 45; z++) {
    if (storey(19, z) === T.KH_LIT) spot(20.1, MID + 2.6, z + 0.5, 0.7, -1, 0, 0.8, 5, SULPHUR, 0.7);
    if (storey(48, z) === T.KH_LIT) spot(47.9, MID + 2.6, z + 0.5, -0.7, -1, 0, 0.8, 5, SULPHUR, 0.7);
  }
  for (let x = 20; x < 48; x++) if (storey(x, 44) === T.KH_LIT) spot(x + 0.5, MID + 2.6, 43.9, 0, -1, -0.7, 0.8, 5, SULPHUR, 0.7);
  // Kerker und Henkerstube: was von den Fackeln an den Mauern hängen bleibt
  const pool = (x: number, y: number, z: number, radius: number, col: RGB, k: number): void => void L.push({ x, y, z, radius, col: dim(col, k) });
  for (const z of [26.5, 33, 40, 47.5]) pool(54.5, 1.3, z, 6.5, AMBER, 0.55), pool(64.5, 1.3, z, 6.5, STEEL, 0.5);
  pool(59.5, 1.3, 37, 7, AMBER, 0.6);
  pool(56.5, 1.4, 56.5, 8, AMBER, 0.7);
  pool(63, 1.4, 56.5, 7, SULPHUR, 0.5);
  pool(56, TOP + 1.5, 8.5, 8, AMBER, 0.75);
  // ... und der Schädelkeller
  for (const s of [-1, 1]) pool(C + s * 10, MID + 1.6, 55.5, 9, AMBER, 0.85);
  pool(C, MID + 1.4, 51.5, 7, STEEL, 0.5);
  // in den Schacht der Kerkertreppe fällt der Himmel
  spot(62.5, 4, 22, 0, -1, 0.25, 0.8, 8, STEEL, 1.2);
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
/** Die Fahnen des Gerichts: das Tuch des Klosterhofs, in Blau getaucht */
const FAHNE: RGB = [0.34, 0.62, 1];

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

  // ---- der Platz: vier Räder in ihren Lachen, Schandtürme mit Käfigen, Galgen an der Treppe
  for (const [k, r] of RODS.entries()) put('hrad', r.x, MID + 0.5, r.z, 66, { ...far, phase: k });
  for (const s of [-1, 1]) {
    const m = (x: number): number => C + s * (C - x);
    for (const [x, z] of [
      [23, 32.5],
      [21.5, 34],
      [23, 35.5],
    ]) {
      put('hkaefig', m(x), MID + 2.75, z, 24, hang);
    }
    put('hpfahl0', m(22.6), MID + 3, 33.6, 16, far);
    put('hpfahl0', m(23.5), MID + 3, 34.4, 16, far);
    put('hgalgen', m(21.8), MID, 22.6, 72);
    put('kh_speier', m(26.5), MID + 2, 21.4, 66);
    // auf den Pfosten des Rabensteins brennt nichts mehr – dort sitzen die Raben; daneben, was sie übrig ließen
    on('hrest0', m(29.6), 37.4, 36);
    on('hkrone0', m(24.6), 35.6, 38);
    on('hpfahl0', m(24.4), 23.5, 15, 0.75);
    on('hpfahl0', m(25.5), 23.5, 15, 0.75);
    on('hpfahl0', m(29.5), 42.5, 15, 0.75);
    // ---- Terrasse und Schauseite
    put('kr_waechter', m(30), TOP, 15.7, 74, { tint: [0.72, 0.84, 1] });
    put('kr_kalt', m(27.4), TOP, 18.6, 42, { frames: 4, rate: 9, phase: s });
    flat('kh_banner', m(26.1), TOP + 3.8, 15.04, 38, SOUTH, { ...hang, frames: 4, rate: 3, phase: s, wind: true, tint: FAHNE });
    flat('kh_banner', m(22.1), TOP + 3.8, 15.04, 38, SOUTH, { ...hang, frames: 4, rate: 3, phase: s + 2, wind: true, tint: FAHNE });
    put('hkaefig', m(27.6), TOP + 4.7, 15.4, 24, { ...hang, ...far });
    // auf den Türmen stehen Galgen und Rad gegen den Himmel
    put('hgalgen', m(18.4), TOP + TOWER_H, 13.6, 84, far);
    put('hrad', m(20.2), TOP + TOWER_H, 13.2, 56, far);
    put('hpfahl0', m(22), TOP + FRONT_H, 14.6, 17, far);
    put('hpfahl0', m(25.4), TOP + FRONT_H, 14.6, 17, far);
    put('kh_fiale', m(29.6), TOP + DOOR_H, 14.2, 24, far);
    on('hgalgen', m(12), 17, 68);
    on('hleiche0', m(8.6), 18.3, 42);
    // vom Dach des Laubengangs hängen Ketten und Tote
    flat('bh_haken1', m(20.05), MID + 2.9, 28.4 + s * 0.6, 32, s < 0 ? EAST : WEST, hang);
    flat('bh_haken1', m(20.05), MID + 2.9, 38.4 - s * 0.6, 32, s < 0 ? EAST : WEST, hang);
    put('hkette', m(18.4), MID + CEIL_H, 31, 8, hang);
    put('hkette', m(22.5), MID + CEIL_H, 45.4, 8, hang);
    on('hgerippe', m(17.6), 33.6, 26);
    on('hrest0', m(28.4), 45.9, 40);
  }
  flat('hschaedel', C, TOP + 4, 15.06, 150, SOUTH, far);
  on('hblock', 30.8, 34.6, 48);
  on('hrechen', 37.4, 32.2, 50);
  on('hleiche0', 37.4, 44.2, 42);
  on('hleiche1', 27.3, 25.2, 32);
  on('hrest0', 41.4, 36.4, 40);

  // ---- Galgenberg
  on('hgalgen', 5.4, 33.8, 92, 0, far);
  on('hgalgen', 8.4, 30.2, 76);
  on('hgalgen', 7.6, 38.2, 76);
  on('hrad', 3.4, 30, 58);
  on('hrad', 3.2, 37.6, 58);
  on('hkreuz', 10.6, 26.2, 46);
  on('hkreuz', 10.7, 41.6, 46);
  on('htot0', 12.5, 34.5, 108, 0.22);
  on('htot0', 12.5, 23.5, 104, 0.22);
  on('kh_baum0', 3.5, 43.5, 122, 0.22);
  on('htot0', 9.5, 45.5, 96, 0.22);
  for (const [k, x, z] of [
    [0, 7.4, 24.2],
    [2, 9.2, 23.2],
    [1, 13.4, 31.4],
    [0, 13.3, 37],
    [2, 11.4, 38.6],
    [1, 6.4, 43.6],
    [0, 5, 45.8],
  ]) {
    on('bh_grab' + k, x, z, 32);
  }
  for (const [x, z] of [
    [9.8, 33.4],
    [6.6, 26.8],
    [12.2, 44.2],
    [8.6, 41.6],
  ]) {
    on('hhand0', x, z, 17);
  }
  for (const [x, z] of [
    [13.4, 25.4],
    [11.6, 30.4],
    [2.6, 26.8],
    [13.5, 43],
    [7, 45.4],
    [2.7, 34.4],
  ]) {
    on('kh_gras0', x, z, 26, 0, { tint: [0.6, 0.86, 1] });
  }
  on('hleiche0', 6.8, 35.2, 42);
  on('bh_haufen0', 3.2, 33.4, 48);

  // ---- Pestgrube
  for (const [x, z] of [
    [5.6, 52.6],
    [9.6, 53],
    [8.6, 56.4],
    [6, 56.6],
  ]) {
    on('bh_haufen0', x, z, 56);
  }
  on('hleiche1', 7.6, 54.4, 32);
  on('hleiche0', 4.2, 58.8, 42);
  on('hhand0', 7, 53.6, 17);
  on('hhand0', 9.2, 55.2, 17);
  on('htot0', 13.5, 50.5, 104, 0.22);
  on('htot0', 2.5, 60.5, 104, 0.22);
  for (const [k, x, z] of [
    [1, 3, 49.6],
    [0, 5, 49.4],
    [2, 10.6, 49.5],
    [1, 13.6, 56],
    [0, 13.4, 59.8],
    [2, 8.6, 60.4],
  ]) {
    on('bh_grab' + k, x, z, 32);
  }
  for (const [x, z, f] of [
    [7.2, 55.4, 0],
    [9.4, 51.8, 1.3],
  ]) {
    on('hseele', x, z, 13, 0.7, { frames: 3, rate: 5, phase: f, glow: 0.7 });
  }

  // ---- Schädelkeller
  for (const [x, z, k] of [
    [33.6, 55.4, 'b'],
    [34.6, 55.6, 'b'],
    [23.6, 60.5, 'b'],
    [44.4, 60.5, 'b'],
    [18.5, 59.6, 'a'],
    [49.5, 60.4, 'a'],
    [28.8, 60.5, 'a'],
  ] as const) {
    on('bh_licht' + k, x, z, k === 'a' ? 20 : 46, 0.5, { ...kerzen, phase: x });
  }
  for (const s of [-1, 1]) {
    put('bh_leuchter', C + s * 10, MID + CELLAR_CEIL, 54.6, 62, { ...hang, ...kerzen, phase: s });
    flat('hgeruest0', C + s * 14, MID, 50.06, 58, SOUTH);
    flat('hgeruest0', C + s * 5.5, MID, 60.94, 58, NORTH);
    on('bh_pyramide', C + s * 13.4, 56, 58, 0, { ...kerzen, phase: s });
    flat('bh_girlande4', C + s * 5, MID + CELLAR_CEIL, 53.5, 128, SOUTH, hang);
  }
  on('hjungfer1', 38.6, 51, 38);
  on('hjungfer1', 29.4, 51, 38);
  on('hrest0', 40, 58.6, 40);
  on('hleiche1', 27, 57.4, 32);

  // ---- Kerker: angekettete Tote in den Zellen, Ketten und Käfige in den Gängen, im Süden die Folterkammer
  for (const [x, z] of [
    [57.4, 25.3],
    [61.6, 28.6],
    [57.4, 33.6],
    [60.4, 30.3],
    [61.6, 41.4],
    [57.4, 44.6],
    [60.5, 49.6],
  ]) {
    on('hgerippe', x, z, 26);
  }
  for (const [k, x, z] of [
    ['hrest0', 60.7, 26.2],
    ['hrest0', 58, 31.2],
    ['hleiche0', 57.8, 42.4],
    ['hrest0', 58, 47.4],
    ['hleiche0', 63.6, 33.4],
    ['hrest0', 54.4, 44],
    ['hleiche1', 53.6, 36.6],
  ] as const) {
    on(k, x, z, k === 'hleiche1' ? 32 : 40);
  }
  for (const [x, z] of [
    [54, 26.4],
    [64.4, 28],
    [58.4, 37],
    [54.2, 47.8],
    [64.6, 43.4],
    [60.6, 53],
    [57.4, 57.4],
  ]) {
    put('hkette', x, CELLAR_CEIL, z, 8, hang);
  }
  for (const [x, z] of [
    [56.6, 37.4],
    [62, 36.4],
    [59.5, 55.6],
  ]) {
    put('hkaefig', x, CELLAR_CEIL, z, 22, hang);
  }
  on('hbank', 59.5, 58, 78);
  on('hstuhl', 54.4, 57, 30);
  on('hkreuz', 64.6, 60, 42);
  on('hjungfer1', 59.5, 60.5, 38);
  flat('hrechen', 55, 0.62, 60.94, 50, NORTH);
  on('hbottich', 57.4, 59.8, 33);
  on('hbottich', 64.8, 52.8, 33);
  on('hblock', 62.9, 55.8, 50);
  on('hleiche0', 54, 52.6, 40);

  // ---- die Halle: der Blutrichter auf seinem Stuhl, das Schwert über den Knien; vor ihm der Stuhl für den, der gefragt wird
  put('kr_koenig0', C, TOP + 0.75, 3.7, 104, { tint: [0.74, 0.84, 1] });
  put('kh_luester', C, TOP + HALL_H, 6.4, 84, { ...hang, ...kerzen });
  put('kh_luester', C, TOP + HALL_H, 10.4, 84, { ...hang, ...kerzen, phase: 1 });
  on('hstuhl', C - 2.4, 8.6, 32);
  on('hblock', C + 2.6, 8.4, 50);
  for (const s of [-1, 1]) {
    on('kh_leuchter', C + s * 4, 3.8, 38, 0, { ...kerzen, phase: s });
    flat('kh_banner', C + s * 7.6, TOP + 3.7, 3.05, 34, SOUTH, { ...hang, frames: 4, rate: 1.4, phase: s, tint: FAHNE });
    flat('kh_banner', C + s * 10.6, TOP + 3.7, 3.05, 34, SOUTH, { ...hang, frames: 4, rate: 1.4, phase: s + 1, tint: FAHNE });
    on('hjungfer1', C + s * 11.4, 5.4, 38);
    put('hkaefig', C + s * 6.8, TOP + HALL_H, 5.4, 24, hang);
  }
  // ---- Armesünderacker
  on('kh_engel', 14.8, 5.4, 80);
  on('htot0', 12.5, 7.5, 104, 0.22);
  for (const [k, x, z] of [
    [0, 9.2, 5.2],
    [2, 11, 4.8],
    [2, 9, 9],
    [0, 11.2, 11.6],
    [0, 15.8, 11],
  ]) {
    on('kh_grab' + k, x, z, 28 - k);
  }
  on('hhand0', 14, 10, 17);
  // ---- Henkerstube
  flat('hrechen', 53, TOP + 0.7, 4.06, 54, SOUTH);
  flat('hrechen', 58.4, TOP + 0.7, 4.06, 54, SOUTH);
  on('hblock', 55.9, 8.9, 52);
  on('hwaffen0', 59.8, 11.6, 36);
  on('hwaffen0', 51.8, 5.2, 36);
  on('hbottich', 59.9, 5, 33);
  put('hkaefig', 55.6, TOP + CELLAR_CEIL, 6, 22, hang);

  // ---- was aufsteigt und was tropft
  for (const [x, z] of [
    [6, 28],
    [10, 40],
    [7, 54],
    [9.6, 56],
    [10, 10],
  ]) {
    P.push({ sprite: '', x, y: ground(x, z), z, w: 0, emit: 'mist' });
  }
  for (const [x, y, z, rate] of [
    [20.3, 4.4, 26.4, 0.6],
    [47.7, 4.4, 28.6, 0.5],
    [20.3, 4.4, 40.6, 0.45],
    [47.7, 4.4, 39.4, 0.55],
    [54.6, CELLAR_CEIL, 30.6, 0.4],
    [64.2, CELLAR_CEIL, 38.6, 0.5],
    [58, CELLAR_CEIL, 36.2, 0.35],
  ]) {
    P.push({ sprite: '', x, y, z, w: 0, emit: 'drip', rate, phase: x * 1.37 });
  }
  return P;
}

/** Wo Raben hocken: auf den Rädern, den Pfosten des Rabensteins, den Schandtürmen, Galgen, Brüstung und Gräbern */
const RAVENS: [number, number, number][] = [
  [23.2, 4.95, 27.5],
  [28.5, 2.25, 29.5],
  [39.5, 2.25, 38.5],
  [44.8, 4.95, 40.5],
  [28.5, 2.25, 38.5],
  [39.5, 2.25, 29.5],
  [22.5, 4, 34.5],
  [45.5, 4, 33.5],
  [33.4, 2.25, 33.5],
  [16.4, 3, 20.5],
  [22.4, 3, 20.5],
  [45.6, 3, 20.5],
  [52.4, 3, 20.5],
  [30.5, 1.75, 42.5],
  [38.4, 1.75, 42.5],
  [5.2, 5.3, 33.8],
  [8.2, 4.3, 30.2],
  [15.5, 4.5, 33.5],
  [18.4, 4.5, 30.5],
  [49.6, 4.5, 36.5],
  [44.5, 4.95, 27.4],
  [23.6, 4.95, 40.4],
];

export const RABENSTEIN: ArenaDef = {
  id: 'rabenstein',
  name: 'THE RAVENSTONE',
  where: 'AT THE RAVENSTONE',
  fein: true,
  himmel: 'rabenstein',
  unlockWave: UNLOCK_WAVE,
  cells: CELLS,
  map: MAP,
  heights: HEIGHTS,
  lintelTex: T.KE_PFEILER_TOP,
  rimTex: T.KE_WAND,
  capTex: T.BH_CAP,
  flanks: true,
  stacked: true,
  // im Süden des Platzes: der Blick geht über den Altar die Treppe hinauf zum Blutgericht, darüber steht das Auge des Sturms
  start: { x: C, z: 42.4, yaw: -Math.PI / 2 },
  altar: { x: C, z: 34 },
  spawnPath: 36,
  lightBudget: 40,
  wet,
  ravens: RAVENS,
  mirrors: [
    // im Freien, wo Wasser steht – und der Marmor der Halle
    { y: MID, x0: 17, z0: 15, x1: 51, z1: 47, k: 0.95, sky: true },
    { y: 0.25, x0: 1, z0: 48, x1: 16, z1: 61, k: 0.9, sky: true },
    { y: TOP, x0: 21, z0: 2, x1: 47, z1: 15, k: 0.95 },
  ],
  musicKey: -2,
  boss: 'THE RAVEN LORD',
  bossKind: 'storm',
  rods: RODS,
  tip: 'WHEN A WHEEL CRACKLES, LIGHTNING HITS ITS WATER',
  tipCol: STEEL,
  theme: {
    fog: [0.028, 0.042, 0.075],
    fogDensity: 0.03,
    ambient: [0.125, 0.16, 0.25],
    moonDir: [0.3, 0.8, -0.52],
    moonCol: [0.23, 0.32, 0.5],
    glow: [0, 0, 0],
    sky: {
      top: [0.012, 0.018, 0.04],
      horizon: [0.34, 0.27, 0.08],
      auroraA: [0.3, 0.45, 0.75],
      auroraB: [0.85, 0.75, 0.35],
      moon: [0.86, 0.88, 0.7],
      moonDark: [0.5, 0.52, 0.42],
      halo: [0.4, 0.42, 0.3],
      ridge: [0.012, 0.018, 0.03],
    },
  },
  lights,
  fixed,
  props,
};
