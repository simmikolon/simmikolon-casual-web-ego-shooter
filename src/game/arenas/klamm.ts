// Arena 5: die Nebelklamm.
import { UNLOCK_WAVE } from '../data/waves';
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { ArenaDef, LightDef, PropDef } from '../arena-def';
import { type CellType, DIRS, type Seg, type Tex, WATER_DEPTH, floorMix, h2 } from '../arena';
import { DOOR_H, ossBase, ossFloor } from './beinhaus';
import { AMBER, AQUA, CYAN, GHOST, LIME, MAGENTA, ORANGE, VIOLET, torch } from './common';
import { HELLFIRE, hellAsh, hellBones } from './hoelle';
import { EMBER, ashMix, basaltBase, basaltMid } from './krypta';

// ---------------------------------------------------------------- Die Nebelklamm

const KL_W = 128;
const KL_D = 104;

/** Schein der Leuchtpilze (Gelbgrün, Türkis), des Mondsteins und der Kristalle */
const KL_LIME: RGB = [0.56, 1.0, 0.26];
const KL_TEAL: RGB = [0.16, 0.92, 0.8];
const KL_SILVER: RGB = [0.62, 0.82, 1.0];
const KL_AMETHYST: RGB = [0.72, 0.4, 1.0];
/** Tönung für Tropfsteine im Glutfels */
const KL_SCORCH: RGB = [1.0, 0.62, 0.46];

/**
 * Bereiche der Klamm. Jeder hat sein eigenes Mauerwerk, seinen Boden und seine Höhe – die Wände
 * zeigen jedem Raum das Gesicht, das zu ihm gehört.
 */
const KZ = {
  MAIN: 0,
  PNW: 1,
  PNE: 2,
  PSW: 3,
  PSE: 4,
  GORGE: 5,
  CAVE: 6,
  CRYS: 7,
  SHROOM: 8,
  FORGE: 9,
  GLUT: 10,
  ASH: 11,
  GRAVE: 12,
  MAUS: 13,
  CATA: 14,
  MOON: 15,
  RUNE: 16,
  CORR: 17,
  SHAFT: 18,
} as const;

interface KlZone {
  /** Deckenhöhe (0 = offener Himmel) */
  ceil: number;
  /**
   * Unter freiem Himmel: Höhe der Mauern ringsum – und wie stark ihre Krone zackt. Unter einem Dach:
   * 0 = der Bereich liegt im Gebirge (dessen Höhe gilt), sonst steht er als Gebäude so hoch im Hof.
   */
  wall: number;
  jag: number;
  floor: Tex;
  ceilTex: number;
  /** Gesims über einem niedrigeren Durchgang */
  trim: number;
  /** 1 = Glutfels statt grauem Fels, wo das Gebirge über das Mauerwerk hinauswächst */
  glut: number;
  /** Mauerwerk: Reihe r (0 = unten); `top` = die Krone unter freiem Himmel */
  tex: (r: number, top: boolean, x: number, z: number) => number;
  /** Himmelslicht unter dem Dach (siehe CellType.shade) */
  shade?: number;
  dark?: boolean;
}

/** Pflaster, Platten und Gassen der verlassenen Stadt */
const cobble = (x: number, z: number): number => {
  const r = h2(x + 3, z + 17);
  return r < 0.55 ? T.COBBLE : r < 0.85 ? T.COBBLE2 : T.COBBLE3;
};
const flags = (x: number, z: number): number => (h2(x + 9, z + 4) < 0.7 ? T.FLAGS : T.FLAGS2);
const lane = (x: number, z: number): number => (h2(x + 21, z + 2) < 0.62 ? T.ALLEY_FLOOR : T.ALLEY_FLOOR2);

/** Grauer Fels der Klamm: Bänder und Fugen, am Fuß Moos, hier und da eine Ader – und Rinnsale */
const klRock = (r: number, top: boolean, x: number, z: number): number => {
  if (top) return T.KL_ROCK_TOP;
  // ein Rinnsal läuft die ganze Wand hinab: die Spalte entscheidet, nicht die Reihe
  if (h2(x * 11 + 5, z * 17 + 9) < 0.085) return T.KL_ROCK_WET;
  const q = h2(x * 7 + r * 13 + 3, z * 5 + r * 3 + 1);
  if (r === 0) return q < 0.3 ? T.KL_ROCK_MOSS : q < 0.64 ? T.KL_ROCK : T.KL_ROCK2;
  return q < 0.07 ? T.KL_ROCK_VEIN : q < 0.56 ? T.KL_ROCK : T.KL_ROCK2;
};
/** Glutfels der Esse: schwarz, von glimmenden Rissen durchzogen */
const klGlutRock = (r: number, top: boolean, x: number, z: number): number => {
  if (top) return T.KL_GLUTROCK_TOP;
  const q = h2(x * 7 + r * 13 + 3, z * 5 + r * 3 + 1);
  return q < 0.13 ? T.KL_GLUTROCK_VEIN : q < 0.6 ? T.KL_GLUTROCK : T.KL_GLUTROCK2;
};
/** Mauerwerk der Höfe: unten Runensteine, darüber Masken, oben der Zinnenkranz */
const klCourt =
  (runeA: number, runeB: number, cren: number, mask: number) =>
  (r: number, top: boolean, x: number, z: number): number => {
    if (top) return cren;
    if (r === 0) {
      const q = h2(x * 3 + 1, z * 5 + 2);
      return q < 0.1 ? runeA : q < 0.2 ? runeB : T.BRICK;
    }
    if (r === 1) return h2(x * 7 + 3, z * 3 + 5) < 0.07 ? mask : T.BRICK2;
    return T.BLOCKS;
  };
/** Gebeinmauern der Gruft und der Finstergänge */
const klBone = (r: number, top: boolean, x: number, z: number): number => (top ? T.KL_CREN_G : r === 0 ? ossBase(x, z) : r === 1 ? T.OSS_BONES : T.OSS_STONE);

const klMoss = (x: number, z: number): number => {
  const r = h2(x + 3, z + 17);
  return r < 0.5 ? T.KL_MOSS_FLOOR : r < 0.84 ? T.KL_MOSS_FLOOR2 : T.KL_MOSS_FLOOR3;
};
const klCave = (x: number, z: number): number => {
  const r = h2(x + 11, z + 7);
  return r < 0.5 ? T.KL_CAVE_FLOOR : r < 0.92 ? T.KL_CAVE_FLOOR2 : T.KL_CAVE_FLOOR3;
};
const klSpore = (x: number, z: number): number => {
  const r = h2(x + 5, z + 23);
  return r < 0.3 ? T.KL_SHROOM_FLOOR : r < 0.52 ? T.KL_SHROOM_FLOOR2 : r < 0.8 ? T.KL_MOSS_FLOOR2 : T.KL_MOSS_FLOOR3;
};
const klEarth = (x: number, z: number): number => {
  const r = h2(x + 13, z + 29);
  return r < 0.52 ? T.KL_EARTH : r < 0.88 ? T.KL_EARTH2 : T.KL_EARTH_BONES;
};
const klAsh = (x: number, z: number): number => (h2(x * 3 + 7, z * 5 + 31) < 0.16 ? hellBones(x, z) : hellAsh(x, z));

const KL_ZONES: KlZone[] = [
  // MAIN – der Altarhof: Mauerwerk und Kreuzgang wie im Klosterhof
  { ceil: 0, wall: 4, jag: 0, floor: floorMix, ceilTex: T.CEIL, trim: T.TRIM, glut: 0, tex: klCourt(T.RUNE_C, T.RUNE_M, T.KL_CREN, T.KL_MASK) },
  // PNW, PNE, PSW, PSE – die vier kleinen Höfe: Brunnen (Türkis), Kristall (Violett), Pilze (Gelbgrün), Feuer (Bernstein)
  { ceil: 0, wall: 4, jag: 0, floor: floorMix, ceilTex: T.CEIL, trim: T.TRIM, glut: 0, tex: klCourt(T.RUNE_C, T.RUNE_C, T.KL_CREN, T.KL_MASK) },
  { ceil: 0, wall: 4, jag: 0, floor: floorMix, ceilTex: T.CEIL, trim: T.TRIM, glut: 0, tex: klCourt(T.KL_RUNE_V, T.RUNE_M, T.KL_CREN, T.KL_MASK) },
  { ceil: 0, wall: 4, jag: 0, floor: floorMix, ceilTex: T.CEIL, trim: T.TRIM, glut: 0, tex: klCourt(T.KL_RUNE_L, T.KL_RUNE_L, T.KL_CREN, T.KL_MASK) },
  { ceil: 0, wall: 4, jag: 0, floor: floorMix, ceilTex: T.CEIL, trim: T.TRIM, glut: 1, tex: klCourt(T.KL_RUNE_A, T.KL_RUNE_A, T.KL_CREN, T.KL_MASK) },
  // GORGE – die Quellklamm: hohe, zackige Felswände, Moos, Runennischen, Leuchtpilze
  {
    ceil: 0,
    wall: 7,
    jag: 2,
    floor: klMoss,
    ceilTex: T.KL_CAVE_CEIL,
    trim: T.KL_ROCK,
    glut: 0,
    tex: (r, top, x, z) => {
      if (!top && r === 0) {
        const q = h2(x * 5 + 2, z * 9 + 4);
        if (q < 0.07) return T.KL_ROCK_RUNE;
        if (q < 0.13) return T.KL_ROCK_FUNGUS;
      }
      return klRock(r, top, x, z);
    },
  },
  // CAVE – Tropfsteinhöhle, Wurzelkeller, Quellgrotte
  { ceil: 3, wall: 0, jag: 0, floor: klCave, ceilTex: T.KL_CAVE_CEIL, trim: T.KL_ROCK, glut: 0, tex: klRock, shade: -0.5 },
  // CRYS – die Kristallgrotte: violette Adern im Fels
  {
    ceil: 3,
    wall: 0,
    jag: 0,
    floor: klCave,
    ceilTex: T.KL_CAVE_CEIL,
    trim: T.KL_ROCK,
    glut: 0,
    shade: -0.45,
    tex: (r, top, x, z) => {
      if (!top) {
        const q = h2(x * 5 + 2 + r * 7, z * 9 + 4);
        if (q < 0.2) return T.KL_ROCK_VEIN_V;
        if (r === 0 && q < 0.3) return T.KL_ROCK_RUNE2;
      }
      return klRock(r, top, x, z);
    },
  },
  // SHROOM – der Pilzhof: Fels, an dem die Leuchtpilze in Konsolen sitzen
  {
    ceil: 0,
    wall: 6,
    jag: 1,
    floor: klSpore,
    ceilTex: T.KL_CAVE_CEIL,
    trim: T.KL_ROCK,
    glut: 0,
    tex: (r, top, x, z) => {
      if (!top && r < 2) {
        const q = h2(x * 5 + 2 + r * 3, z * 9 + 4);
        if (q < 0.26) return T.KL_ROCK_FUNGUS;
        if (r === 0 && q < 0.6) return T.KL_ROCK_MOSS;
      }
      return klRock(r, top, x, z);
    },
  },
  // FORGE – die Glutesse: Basalt wie in der Glutkrypta, unter der Decke ein Glutband
  {
    ceil: 5,
    wall: 0,
    jag: 0,
    floor: ashMix,
    ceilTex: T.VAULT,
    trim: T.EMBER_TRIM,
    glut: 1,
    shade: -0.15,
    tex: (r, top, x, z) => (top ? T.KL_GLUTROCK_TOP : r === 0 ? basaltBase(x, z) : r === 4 ? T.EMBER_TRIM : r > 4 ? klGlutRock(r, false, x, z) : r === 2 && h2(x * 5 + 9, z * 11 + 1) < 0.22 ? T.KL_GLUTROCK_VEIN : basaltMid(x, z)),
  },
  // GLUT – Glutkammer und die Gänge um den Aschehof
  { ceil: 3, wall: 0, jag: 0, floor: ashMix, ceilTex: T.KL_CAVE_CEIL, trim: T.KL_GLUTROCK, glut: 1, tex: klGlutRock, shade: -0.4 },
  // ASH – der Aschehof
  {
    ceil: 0,
    wall: 5,
    jag: 1,
    floor: klAsh,
    ceilTex: T.KL_CAVE_CEIL,
    trim: T.KL_GLUTROCK,
    glut: 1,
    tex: (r, top, x, z) => (!top && r === 0 && h2(x * 5 + 2, z * 9 + 4) < 0.08 ? T.EMBER_RUNE : klGlutRock(r, top, x, z)),
  },
  // GRAVE – die Nebelgräber: Friedhofsmauer mit Totenrunen, Masken und einem Fries aus Gebein
  {
    ceil: 0,
    wall: 4,
    jag: 0,
    floor: klEarth,
    ceilTex: T.OSS_VAULT,
    trim: T.OSS_STONE,
    glut: 0,
    tex: (r, top, x, z) => {
      if (top) return T.KL_CREN_G;
      if (r === 0) return h2(x * 3 + 1, z * 5 + 2) < 0.12 ? T.KL_RUNE_G : T.OSS_STONE;
      if (r === 1) return h2(x * 7 + 3, z * 3 + 5) < 0.09 ? T.KL_MASK_G : T.OSS_STONE;
      return T.OSS_BONES;
    },
  },
  // MAUS – das Mausoleum (ein Gebäude: fünf Reihen hoch); CATA – die Finstergänge. Hier brennt nur die Lampe.
  { ceil: 3, wall: 5, jag: 0, floor: ossFloor, ceilTex: T.OSS_VAULT, trim: T.OSS_STONE, glut: 0, tex: klBone, dark: true },
  { ceil: 2.5, wall: 0, jag: 0, floor: ossFloor, ceilTex: T.OSS_VAULT, trim: T.OSS_STONE, glut: 0, tex: klBone, dark: true },
  // MOON – der Mondhof: bleicher Stein
  { ceil: 0, wall: 4, jag: 0, floor: flags, ceilTex: T.CEIL, trim: T.TOWN_TRIM, glut: 0, tex: (r, top) => (top ? T.KL_CREN_M : r === 0 ? T.TOWN_BLOCKS : T.TOWN_STONE) },
  // RUNE – der Runenhof
  { ceil: 0, wall: 4, jag: 0, floor: floorMix, ceilTex: T.CEIL, trim: T.TRIM, glut: 0, tex: klCourt(T.KL_RUNE_V, T.RUNE_M, T.KL_CREN_V, T.KL_MASK) },
  // CORR – Gänge, Torhaus, Totengräberkammer
  { ceil: 2.5, wall: 0, jag: 0, floor: lane, ceilTex: T.CEIL, trim: T.TRIM, glut: 0, tex: (r, top) => (top ? T.KL_CREN : r === 0 ? T.BLOCKS : T.BRICK2), shade: -0.4 },
  // SHAFT – der Schlot über dem Glutsee der Esse: ein Krater aus Glutfels
  { ceil: 0, wall: 7, jag: 1, floor: ashMix, ceilTex: T.KL_CAVE_CEIL, trim: T.KL_GLUTROCK, glut: 1, tex: klGlutRock },
];

/** Bodenbeläge, die vom Boden des Bereichs abweichen: Runenringe, Stege, Wege */
const KF = { RUNE: 1, BRIDGE: 2, GRATE: 3, OSS: 4, OSSRUNE: 5, ASHRUNE: 6, COBBLE: 7, TOWNRUNE: 8, PUDDLE: 9, MOSS: 10, BONES: 11, PLAZA: 12 } as const;
const KL_FLOORS: Tex[] = [0, T.RUNEFLOOR, T.BRIDGE, T.GRATE, ossFloor, T.OSS_RUNE, T.ASH_RUNE, cobble, T.TOWN_RUNE, T.KL_CAVE_FLOOR3, T.KL_MOSS_FLOOR3, T.KL_EARTH_BONES, floorMix];

/** Was in der Klamm im Weg steht: Pfeiler, Findlinge, Grabmale – und die beiden Kolosse */
interface KlBlock {
  height: number;
  segs: Seg[];
  topTex?: Tex;
  footTex?: number;
}
const KB = {
  PIL: 1,
  PILV: 2,
  TPIL: 3,
  BIG: 4,
  LOW: 5,
  ALTAR: 6,
  WELL: 7,
  BOULDER: 8,
  MOUND: 9,
  ROCK: 10,
  MENHIR: 11,
  MOONSTONE: 12,
  OBSID: 13,
  OSSPIL: 14,
  SARC: 15,
  TOMB: 16,
  BOX: 17,
  TOWER: 18,
  TLOW: 19,
  OBEL: 20,
  BRAZ: 21,
  ROCKPIL: 22,
  GLUTPIL: 23,
  FACEW: 24,
  FACEW_MID: 25,
  FACEL: 26,
  FACEL_MID: 27,
  FALL: 28,
  MAUSW: 29,
  PLINTH: 30,
  STUB: 31,
} as const;

/** Arkadenpfeiler: Schaft, Kapitell unter der Decke, Gesims, darüber der Zinnenkranz des Hofs */
const klPillar = (shaft: number, cap: number, trim: number, cren: number): KlBlock => ({
  height: 4,
  segs: [
    { y0: 0, y1: 1, tex: shaft },
    { y0: 1, y1: 2, tex: cap },
    { y0: 2, y1: 2.5, tex: cap },
    { y0: 2.5, y1: 3, tex: trim },
    { y0: 3, y1: 4, tex: cren },
  ],
});
/** Die Kolosse: vier Zellen breit, fünf Reihen hoch – aus dem Maul stürzt Wasser bzw. Glut */
const klFace = (first: number, fall: number, mid: boolean, x0: number, flip: boolean, height: number, glut: boolean): KlBlock => {
  const segs: Seg[] = [];
  for (let r = 0; r < height; r++) {
    const row = r;
    segs.push({
      y0: r,
      y1: r + 1,
      tex: (x, z) => {
        if (row >= 5) return glut ? klGlutRock(row, row === height - 1, x, z) : klRock(row, row === height - 1, x, z);
        if (row === 0 && mid) return fall;
        return first + (4 - row) * 4 + (flip ? x0 + 3 - x : x - x0);
      },
    });
  }
  return mid ? { height, segs, footTex: fall } : { height, segs };
};

const KL_BLOCKS: KlBlock[] = [
  { height: 0, segs: [] },
  klPillar(T.PILLAR, T.PILLAR_TOP, T.TRIM, T.KL_CREN),
  klPillar(T.PILLAR, T.PILLAR_TOP, T.TRIM, T.KL_CREN_V),
  klPillar(T.TOWN_PILLAR, T.TOWN_PILLAR_TOP, T.TOWN_TRIM, T.KL_CREN_M),
  // BIG: die großen Pfeiler des Altarhofs
  {
    height: 3.5,
    segs: [
      { y0: 0, y1: 1, tex: T.BIGPILLAR },
      { y0: 1, y1: 2, tex: T.BIGPILLAR2 },
      { y0: 2, y1: 3, tex: T.BIGPILLAR2 },
      { y0: 3, y1: 3.5, tex: T.TRIM },
    ],
  },
  { height: 1, segs: [{ y0: 0, y1: 1, tex: T.LOWWALL }], topTex: T.BLOCKS },
  { height: 0.5, segs: [{ y0: 0, y1: 0.5, tex: T.ALTAR }], topTex: T.ALTARTOP },
  { height: 0.6, segs: [{ y0: 0, y1: 0.6, tex: T.KL_WELL }], topTex: T.KL_WELL_TOP },
  { height: 1, segs: [{ y0: 0, y1: 1, tex: T.KL_BOULDER }], topTex: T.KL_BOULDER_TOP },
  // MOUND: Moospolster – darauf stehen Riesenpilze, Bäume, Kristalle
  { height: 0.25, segs: [{ y0: 0, y1: 0.25, tex: T.KL_BOULDER }], topTex: T.KL_MOSS_FLOOR3 },
  // ROCK: Felsnadel
  {
    height: 2,
    segs: [
      { y0: 0, y1: 1, tex: T.KL_ROCK_MOSS },
      { y0: 1, y1: 2, tex: T.KL_ROCK_TOP },
    ],
  },
  {
    height: 2,
    segs: [
      { y0: 0, y1: 1, tex: T.KL_MENHIR },
      { y0: 1, y1: 2, tex: T.KL_MENHIR2 },
    ],
  },
  {
    height: 2,
    segs: [
      { y0: 0, y1: 1, tex: T.KL_MOONSTONE },
      { y0: 1, y1: 2, tex: T.KL_MOONSTONE2 },
    ],
  },
  // OBSID: Obsidiansäulen der Esse, bis unter die Decke
  {
    height: 5,
    segs: [
      { y0: 0, y1: 1, tex: T.OBSIDIAN },
      { y0: 1, y1: 2, tex: T.OBSIDIAN2 },
      { y0: 2, y1: 3, tex: T.OBSIDIAN2 },
      { y0: 3, y1: 4, tex: T.OBSIDIAN2 },
      { y0: 4, y1: 5, tex: T.EMBER_TRIM },
    ],
  },
  {
    height: 3,
    segs: [
      { y0: 0, y1: 1, tex: T.OSS_PILLAR },
      { y0: 1, y1: 2, tex: T.OSS_PILLAR_TOP },
      { y0: 2, y1: 3, tex: T.OSS_PILLAR_TOP },
    ],
  },
  { height: 0.5, segs: [{ y0: 0, y1: 0.5, tex: T.SARC }], topTex: T.SARCTOP },
  { height: 0.5, segs: [{ y0: 0, y1: 0.5, tex: T.KL_TOMB }], topTex: T.KL_TOMB_TOP },
  { height: 0.5, segs: [{ y0: 0, y1: 0.5, tex: T.OSS_BOX }], topTex: T.OSS_BOXTOP },
  // TOWER: Beinturm
  {
    height: 3,
    segs: [
      { y0: 0, y1: 1, tex: T.OSS_SKULLS_LIT },
      { y0: 1, y1: 2, tex: T.OSS_BONES },
      { y0: 2, y1: 3, tex: T.OSS_SKULLS },
    ],
  },
  { height: 1, segs: [{ y0: 0, y1: 1, tex: T.TOWN_LOW }], topTex: T.TOWN_CAP },
  {
    height: 3,
    segs: [
      { y0: 0, y1: 1, tex: T.TOWN_OBELISK },
      { y0: 1, y1: 2, tex: T.TOWN_OBELISK2 },
      { y0: 2, y1: 3, tex: T.TOWN_TRIM },
    ],
  },
  { height: 1, segs: [{ y0: 0, y1: 1, tex: T.HELL_BRAZIER }], topTex: T.HELL_BRAZIER_TOP },
  // ROCKPIL, GLUTPIL: Felssäulen, die eine Höhlendecke tragen
  { height: 3, segs: [0, 1, 2].map((r) => ({ y0: r, y1: r + 1, tex: (x: number, z: number) => klRock(r, false, x, z) })) },
  { height: 3, segs: [0, 1, 2].map((r) => ({ y0: r, y1: r + 1, tex: (x: number, z: number) => klGlutRock(r, false, x, z) })) },
  klFace(T.KL_FACE, T.WATERFALL, false, 62, false, 9, false),
  klFace(T.KL_FACE, T.WATERFALL, true, 62, false, 9, false),
  klFace(T.KL_GLUTFACE, T.LAVAFALL, false, 62, true, 6, true),
  klFace(T.KL_GLUTFACE, T.LAVAFALL, true, 62, true, 6, true),
  // FALL: Glutfall aus der Wand
  {
    height: 6,
    footTex: T.LAVAFALL,
    segs: [
      { y0: 0, y1: 1, tex: T.LAVAFALL },
      { y0: 1, y1: 2, tex: T.LAVAFALL },
      { y0: 2, y1: 3, tex: T.FALLMOUTH },
      { y0: 3, y1: 4, tex: T.KL_GLUTROCK },
      { y0: 4, y1: 5, tex: T.KL_GLUTROCK2 },
      { y0: 5, y1: 6, tex: T.KL_GLUTROCK_TOP },
    ],
  },
  // MAUSW: die Mauern des Mausoleums
  {
    height: 5,
    segs: [
      { y0: 0, y1: 1, tex: ossBase },
      { y0: 1, y1: 2, tex: T.OSS_BONES },
      { y0: 2, y1: 3, tex: T.OSS_STONE },
      { y0: 3, y1: 4, tex: T.OSS_STONE },
      { y0: 4, y1: 5, tex: T.KL_CREN_G },
    ],
  },
  { height: 0.5, segs: [{ y0: 0, y1: 0.5, tex: T.TOWN_LOW }], topTex: T.TOWN_CAP },
  // STUB: Obsidianstumpf
  {
    height: 2,
    segs: [
      { y0: 0, y1: 1, tex: T.OBSIDIAN },
      { y0: 1, y1: 2, tex: T.OBSIDIAN2 },
    ],
  },
];

const KL_GATE = 1,
  KL_DOOR = 2,
  KL_DARK = 4,
  /** Durchgang verläuft entlang x (sonst entlang z) */
  KL_AXIS_X = 8;
/** kein eigener Wert: es gilt das Himmelslicht des Bereichs */
const KL_AUTO = 9;

/** Abweichungen einer Zelle von ihrem Bereich */
interface KlRoom {
  ceil?: number;
  dark?: boolean;
  shade?: number;
  mist?: number;
  tint?: number;
}

interface KlPlan {
  map: string[];
  cells: Record<string, CellType>;
  lights: LightDef[];
  props: PropDef[];
  /** Farbe der Rune, je Türzelle */
  doorHue: Map<number, RGB>;
}

/** Weiches Rauschen (-1..1): daraus bekommen die Felskronen ihre Zacken */
const klJag = (x: number, z: number): number => {
  const fx = x / 2.6,
    fz = z / 2.6;
  const ix = Math.floor(fx),
    iz = Math.floor(fz);
  const tx = fx - ix,
    tz = fz - iz;
  const sx = tx * tx * (3 - 2 * tx),
    sz = tz * tz * (3 - 2 * tz);
  const a = h2(ix * 7 + 11, iz * 13 + 5),
    b = h2(ix * 7 + 18, iz * 13 + 5),
    c = h2(ix * 7 + 11, iz * 13 + 18),
    d = h2(ix * 7 + 18, iz * 13 + 18);
  const n = a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
  return Math.max(-1, Math.min(1, (n - 0.5) * 3.2));
};
/** So hoch steht die Mauer eines Bereichs an dieser Stelle */
const klWallAt = (zn: number, x: number, z: number): number => KL_ZONES[zn].wall + Math.round(klJag(x, z) * KL_ZONES[zn].jag);

/**
 * Der Grundriss der Nebelklamm entsteht aus Rechtecken und Ovalen statt aus
 * getippten Zeilen; dazu kommt hier für jede Zelle ihr Bereich (KZ). Am Ende wird daraus die Karte:
 * jede Mauer bekommt die Höhe, die der Raum davor verlangt, und zeigt ihm sein Mauerwerk; das
 * Gebirge dahinter steigt in Stufen an.
 *
 * In der Mitte liegt der Altarhof mit Kreuzgängen, einem Wasser- und einem Glutgraben. Um ihn herum
 * ein Ring aus acht Bereichen: Quellklamm (Nord), Runenhof und Kristallgrotte (Nordost), die
 * Finstergänge (Ost), Aschehof und Glutkammer (Südost), die Glutesse (Süd), Pilzhof und Quellgrotte
 * (Südwest), die Nebelgräber (West), Mondhof und Tropfsteinhöhle (Nordwest). Sechzehn Fallgitter
 * verbinden sie; in den Ecken des Altarhofs liegen hinter Steintüren vier kleine Höfe.
 */
function planKlamm(): KlPlan {
  const W = KL_W,
    D = KL_D,
    N = W * D;
  /** 0 = Fels, 1 = offen, 2 = Block */
  const kind = new Uint8Array(N);
  const zone = new Uint8Array(N);
  const ceil = new Float32Array(N);
  const floorId = new Uint8Array(N);
  /** 1 = Wasser, 2 = Glut */
  const liquid = new Uint8Array(N);
  const flag = new Uint8Array(N);
  const mistV = new Float32Array(N);
  const tint = new Uint8Array(N);
  const shadeV = new Float32Array(N).fill(KL_AUTO);
  const block = new Uint8Array(N);
  /** Fallgitter: die Mitte des Durchgangs, quer zur Laufrichtung */
  const mid = new Float32Array(N);
  const lights: LightDef[] = [];
  const props: PropDef[] = [];
  const doorHue = new Map<number, RGB>();

  // ---------------- Werkzeug: Räume
  const cell = (x: number, z: number, zn: number, o: KlRoom = {}): void => {
    const i = z * W + x;
    const Z = KL_ZONES[zn];
    kind[i] = 1;
    zone[i] = zn;
    block[i] = 0;
    liquid[i] = 0;
    floorId[i] = 0;
    ceil[i] = o.ceil ?? Z.ceil;
    flag[i] = (o.dark ?? Z.dark ?? false) ? KL_DARK : 0;
    shadeV[i] = o.shade ?? KL_AUTO;
    mistV[i] = o.mist ?? 0;
    tint[i] = o.tint ?? 0;
  };
  const box = (x0: number, z0: number, x1: number, z1: number, zn: number, o: KlRoom = {}): void => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) cell(x, z, zn, o);
  };
  /** alle Zellen, deren Mitte im Oval liegt */
  const inOval = (cx: number, cz: number, rx: number, rz: number, f: (x: number, z: number, i: number) => void): void => {
    for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        if (((x + 0.5 - cx) / rx) ** 2 + ((z + 0.5 - cz) / rz) ** 2 <= 1) f(x, z, z * W + x);
      }
    }
  };
  const oval = (cx: number, cz: number, rx: number, rz: number, zn: number, o: KlRoom = {}): void => inOval(cx, cz, rx, rz, (x, z) => cell(x, z, zn, o));
  const roof = (x0: number, z0: number, x1: number, z1: number, c: number): void => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (kind[z * W + x] === 1) ceil[z * W + x] = c;
  };
  const wet = (x0: number, z0: number, x1: number, z1: number, what: number): void => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (kind[z * W + x] === 1) liquid[z * W + x] = what;
  };
  const wetOval = (cx: number, cz: number, rx: number, rz: number, what: number): void =>
    inOval(cx, cz, rx, rz, (_x, _z, i) => {
      if (kind[i] === 1) liquid[i] = what;
    });
  /** trockener Boden: Inseln, Dämme, Stege */
  const dry = (x0: number, z0: number, x1: number, z1: number, floor = 0): void => {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const i = z * W + x;
        if (kind[i] !== 1) continue;
        liquid[i] = 0;
        floorId[i] = floor;
      }
    }
  };
  /** anderer Belag, wo der Boden trocken ist */
  const fl = (x0: number, z0: number, x1: number, z1: number, floor: number): void => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (kind[z * W + x] === 1 && !liquid[z * W + x]) floorId[z * W + x] = floor;
  };
  const put = (x: number, z: number, b: number): void => {
    const i = z * W + x;
    kind[i] = 2;
    block[i] = b;
    liquid[i] = 0;
  };
  const puts = (x0: number, z0: number, x1: number, z1: number, b: number): void => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) put(x, z, b);
  };
  /** Block mitten im Fels (ein Koloss, ein Glutfall): er gehört zum Bereich davor */
  const putWall = (x: number, z: number, b: number, zn: number): void => {
    put(x, z, b);
    zone[z * W + x] = zn;
    ceil[z * W + x] = 0;
  };

  // ---------------- Werkzeug: Fallgitter und Türen
  /** Höhe des Vorraums vor einem Fallgitter: unter freiem Himmel offen, sonst hoch genug für den ganzen Sturz */
  const gap = (zn: number): number => (KL_ZONES[zn].ceil === 0 ? 0 : Math.max(3, KL_ZONES[zn].ceil));
  /** Zelle eines Fallgitters bzw. einer Tür zwischen den Zellen a und b: sie gehört zum Bereich mit der höheren Mauer */
  const portal = (x: number, z: number, a: number, b: number, f: number): void => {
    const zn = KL_ZONES[zone[a]].wall >= KL_ZONES[zone[b]].wall ? zone[a] : zone[b];
    cell(x, z, zn, { ceil: DOOR_H, dark: (flag[a] & KL_DARK) !== 0 && (flag[b] & KL_DARK) !== 0 });
    flag[z * W + x] |= f;
  };
  /** Fallgitter in einer Mauer, die von West nach Ost läuft: davor und dahinter je eine Reihe Vorraum */
  const gateNS = (x0: number, x1: number, z: number, zn: number, zs: number, on: KlRoom = {}, os: KlRoom = {}): void => {
    for (let x = x0; x <= x1; x++) {
      cell(x, z - 1, zn, { ceil: gap(zn), ...on });
      cell(x, z + 1, zs, { ceil: gap(zs), ...os });
      portal(x, z, (z - 1) * W + x, (z + 1) * W + x, KL_GATE);
      mid[z * W + x] = (x0 + x1 + 1) / 2;
    }
  };
  /** ... und in einer Mauer, die von Nord nach Süd läuft */
  const gateEW = (x: number, z0: number, z1: number, zw: number, ze: number, ow: KlRoom = {}, oe: KlRoom = {}): void => {
    for (let z = z0; z <= z1; z++) {
      cell(x - 1, z, zw, { ceil: gap(zw), ...ow });
      cell(x + 1, z, ze, { ceil: gap(ze), ...oe });
      portal(x, z, z * W + x - 1, z * W + x + 1, KL_GATE | KL_AXIS_X);
      mid[z * W + x] = (z0 + z1 + 1) / 2;
    }
  };
  /** Steintür, durch die man von Nord nach Süd geht (die Zellen davor und dahinter müssen schon offen sein) */
  const doorNS = (x0: number, x1: number, z: number, hue: RGB): void => {
    for (let x = x0; x <= x1; x++) {
      portal(x, z, (z - 1) * W + x, (z + 1) * W + x, KL_DOOR);
      doorHue.set(z * W + x, hue);
    }
  };
  /** ... und von West nach Ost */
  const doorEW = (x: number, z0: number, z1: number, hue: RGB): void => {
    for (let z = z0; z <= z1; z++) {
      portal(x, z, z * W + x - 1, z * W + x + 1, KL_DOOR | KL_AXIS_X);
      doorHue.set(z * W + x, hue);
    }
  };

  // ---------------- Werkzeug: Licht und Kulisse
  const tor = (x: number, z: number, dx: number, dz: number, k: 'm' | 'c' | 'o' | 'g' | 'v', y?: number, radius?: number): void => {
    const t = torch(x, z, dx, dz, k, y);
    if (radius !== undefined) t.radius = radius;
    lights.push(t);
  };
  /** Lichtquelle ohne Sprite: Kristalle und Pilze glimmen ruhig, Kerzen (`flicker`) flackern */
  const glim = (x: number, y: number, z: number, radius: number, col: RGB, k = 1, flicker = false): void => {
    lights.push({ x, y, z, radius, col: [col[0] * k, col[1] * k, col[2] * k], sprite: '', sx: x, sy: 0, sz: z, phase: (x * 0.7 + z * 1.3) % 6.28, mode: flicker ? undefined : 'steady' });
  };
  /** Laterne unter einer Decke der Höhe c */
  const lamp = (x: number, z: number, c: number, col: RGB, radius = 5.2, k = 0.8): void => {
    lights.push({ x, y: c - 0.8, z, radius, col: [col[0] * k, col[1] * k, col[2] * k], sprite: 'lamp', sx: x, sy: c - 14 / 32, sz: z, phase: x + z });
  };
  /** Seelenlaterne */
  const soul = (x: number, z: number, c: number): void => {
    lights.push({ x, y: c - 0.62, z, radius: 5.8, col: KL_SILVER, sprite: 'hseele', sx: x, sy: c - 18 / 32, sz: z, phase: x * 1.3 + z });
  };
  /** Feuerschale */
  const fire = (x: number, z: number, radius = 7): void => {
    put(x, z, KB.BRAZ);
    lights.push({ x: x + 0.5, y: 1.65, z: z + 0.5, radius, col: [HELLFIRE[0] * 1.3, HELLFIRE[1] * 1.3, HELLFIRE[2] * 1.3], sprite: 'hfire', sx: x + 0.5, sy: 0.98, sz: z + 0.5, phase: x * 1.9 + z * 0.7 });
  };
  const prop = (sprite: string, x: number, y: number, z: number, w: number, o: Partial<PropDef> = {}): void => {
    props.push({ sprite, x, y, z, w, ...o });
  };
  /**
   * An einer Wand: (x, z) ist die Mitte auf der Wandfläche, y die Unterkante (bei `hang` die
   * Oberkante), `from` die Himmelsrichtung, aus der man draufschaut.
   */
  const on = (sprite: string, x: number, y: number, z: number, w: number, from: 'n' | 's' | 'w' | 'e', o: Partial<PropDef> = {}): void => {
    const e = 0.03;
    if (from === 's') props.push({ sprite, x, y, z: z + e, w, face: [1, 0], ...o });
    else if (from === 'n') props.push({ sprite, x, y, z: z - e, w, face: [-1, 0], ...o });
    else if (from === 'w') props.push({ sprite, x: x - e, y, z, w, face: [0, 1], ...o });
    else props.push({ sprite, x: x + e, y, z, w, face: [0, -1], ...o });
  };
  /** Riesenpilz auf einem Moospolster: er leuchtet ('' = Türkis, g = Gelbgrün, v = Violett) */
  const shroom = (x: number, z: number, k: '' | 'g' | 'v', w: number, radius = 5.4): void => {
    put(x, z, KB.MOUND);
    prop('klpilz' + k, x + 0.5, 0.25, z + 0.5, w, { frames: 2, rate: 1.1, phase: x * 0.9 + z, glow: 0.7 });
    if (radius > 0) glim(x + 0.5, 0.25 + w * 0.85, z + 0.5, radius, k === 'g' ? KL_LIME : k === 'v' ? KL_AMETHYST : KL_TEAL, 0.9);
  };
  /** Kristalldruse – auf einem Polster (`on` = true) oder am Boden */
  const crystal = (x: number, z: number, w: number, radius: number, col: RGB, k = 0.85, mound = false): void => {
    if (mound) put(Math.floor(x), Math.floor(z), KB.MOUND);
    const y = mound ? 0.25 : 0;
    prop('klkristall', x, y, z, w, { frames: 2, rate: 1.4, phase: x + z * 0.7, glow: 0.85 });
    if (radius > 0) glim(x, y + w * 0.7, z, radius, col, k);
  };
  /** toter Baum auf seinem Wurzelstock */
  const tree = (x: number, z: number, v: number): void => {
    put(x, z, KB.MOUND);
    prop('klbaum' + v, x + 0.5, 0.2, z + 0.5, 2.3);
  };
  /** steinerne Gestalt auf einem Sockel: ihre Augen glimmen */
  const statue = (x: number, z: number): void => {
    put(x, z, KB.PLINTH);
    prop('klstatue', x + 0.5, 0.5, z + 0.5, 0.8);
  };
  /** Kerzen, die etwas Licht geben */
  const candles = (x: number, y: number, z: number, radius = 3): void => {
    prop('klkerzen', x, y, z, 0.5, { frames: 2, rate: 6, phase: x * 3 + z, glow: 0.3 });
    if (radius > 0) glim(x, y + 0.45, z, radius, ORANGE, 0.75, true);
  };

  // ================================================================ Räume

  // ---- der Altarhof, an beiden Längsseiten ein Kreuzgang; in seinen Ecken, hinter Türen, vier kleine Höfe
  box(48, 38, 79, 65, KZ.MAIN);
  roof(48, 38, 51, 65, 2.5);
  roof(76, 38, 79, 65, 2.5);
  box(38, 34, 44, 42, KZ.PNW);
  box(83, 34, 89, 42, KZ.PNE);
  box(38, 61, 44, 69, KZ.PSW);
  box(83, 61, 89, 69, KZ.PSE);
  for (const z of [39, 63]) {
    box(45, z, 45, z + 1, z === 39 ? KZ.PNW : KZ.PSW);
    box(47, z, 47, z + 1, KZ.MAIN, { ceil: 2.5 });
    box(82, z, 82, z + 1, z === 39 ? KZ.PNE : KZ.PSE);
    box(80, z, 80, z + 1, KZ.MAIN, { ceil: 2.5 });
  }

  // ---- die Quellklamm im Norden: das Becken, der Hals zum Hof, zwei Buchten
  oval(64, 15.5, 16, 10.5, KZ.GORGE, { mist: 0.5 });
  box(60, 4, 67, 6, KZ.GORGE, { mist: 0.5 });
  box(59, 24, 68, 34, KZ.GORGE, { mist: 0.3 });
  oval(50.5, 27.5, 5, 4.5, KZ.GORGE, { mist: 0.35 });
  oval(77.5, 27.5, 5, 4.5, KZ.GORGE, { mist: 0.35 });
  box(54, 25, 59, 29, KZ.GORGE, { mist: 0.3 });
  box(68, 25, 73, 29, KZ.GORGE, { mist: 0.3 });

  // ---- Tropfsteinhöhle (finster) im Nordwesten, Kristallgrotte im Nordosten; Stollen führen zu den Eckhöfen
  oval(37.5, 26, 5.5, 5, KZ.CAVE, { dark: true });
  box(35, 15, 36, 21, KZ.CAVE, { ceil: 2.5, dark: true });
  box(31, 15, 36, 16, KZ.CAVE, { ceil: 2.5, dark: true });
  box(40, 29, 41, 30, KZ.CAVE, { ceil: 2.5, dark: true });
  oval(90.5, 26, 5.5, 5, KZ.CRYS);
  box(91, 15, 92, 21, KZ.CRYS, { ceil: 2.5 });
  box(91, 15, 96, 16, KZ.CRYS, { ceil: 2.5 });
  box(86, 29, 87, 30, KZ.CRYS, { ceil: 2.5 });

  // ---- Mondhof (Nordwest) und Runenhof (Nordost), je mit einem Kreuzgang an der Außenseite
  box(8, 6, 29, 25, KZ.MOON);
  roof(8, 6, 10, 25, 2.5);
  box(98, 6, 119, 25, KZ.RUNE);
  roof(117, 6, 119, 25, 2.5);
  // ... der Gang vom Mondhof nach Süden, die Kammer des Totengräbers
  box(13, 26, 14, 31, KZ.CORR);
  box(13, 30, 22, 31, KZ.CORR);
  box(19, 33, 27, 38, KZ.CORR, { ceil: 3 });
  // ... der Stollen vom Runenhof nach Süden
  box(113, 26, 114, 30, KZ.CRYS, { ceil: 2.5 });
  box(109, 29, 114, 30, KZ.CRYS, { ceil: 2.5 });
  box(109, 29, 110, 35, KZ.CRYS, { ceil: 2.5 });
  box(109, 34, 114, 35, KZ.CRYS, { ceil: 2.5 });

  // ---- die Nebelgräber im Westen, in ihrer Mitte das Mausoleum (finster)
  box(8, 42, 35, 61, KZ.GRAVE, { mist: 0.8, tint: 1 });
  puts(18, 46, 29, 54, KB.MAUSW);
  box(19, 47, 28, 53, KZ.MAUS, { mist: 0.3, tint: 1 });
  // ... der Gang zum Torhaus vor dem Westtor des Altarhofs
  box(36, 51, 39, 52, KZ.CORR);
  box(40, 49, 44, 54, KZ.CORR, { ceil: 3 });
  // ... der Gang von den Gräbern nach Süden, der Wurzelkeller
  box(19, 65, 20, 68, KZ.CORR);
  box(19, 67, 28, 68, KZ.CORR);
  box(27, 67, 28, 71, KZ.CORR);
  box(24, 72, 31, 76, KZ.CAVE);
  box(25, 77, 26, 80, KZ.CAVE, { ceil: 2.5 });

  // ---- der Pilzhof im Südwesten und die Quellgrotte, von der es zur Esse geht
  oval(19.5, 88.5, 11, 9, KZ.SHROOM, { mist: 0.45, tint: 1 });
  oval(30.5, 84.5, 6, 5, KZ.SHROOM, { mist: 0.45, tint: 1 });
  box(33, 81, 36, 83, KZ.SHROOM, { mist: 0.3, tint: 1 });
  oval(40, 81, 4.6, 4.1, KZ.CAVE);
  box(40, 73, 41, 77, KZ.CAVE, { ceil: 2.5 });

  // ---- die Glutesse im Süden: eine hohe Halle, davor die Vorhalle
  box(50, 72, 77, 97, KZ.FORGE);
  box(61, 69, 66, 71, KZ.FORGE, { ceil: 3 });
  box(48, 80, 49, 81, KZ.FORGE, { ceil: 3 });
  box(78, 80, 79, 81, KZ.FORGE, { ceil: 3 });

  // ---- Glutkammer und Aschehof im Südosten, der Stollen zu den Finstergängen
  oval(88, 81, 4.6, 4.1, KZ.GLUT);
  box(86, 73, 87, 77, KZ.GLUT, { ceil: 2.5 });
  box(92, 80, 95, 81, KZ.GLUT, { ceil: 2.5 });
  box(96, 80, 119, 97, KZ.ASH);
  box(107, 76, 108, 79, KZ.GLUT, { ceil: 2.5 });
  box(101, 75, 108, 76, KZ.GLUT, { ceil: 2.5 });
  box(101, 70, 102, 76, KZ.GLUT, { ceil: 2.5 });
  box(101, 70, 108, 71, KZ.GLUT, { ceil: 2.5 });
  box(107, 69, 108, 71, KZ.GLUT, { ceil: 2.5 });

  // ---- die Finstergänge im Osten: ein Ring, ein Kreuz, in der Mitte die Halle, in den Vierteln vier Kammern
  box(83, 49, 87, 54, KZ.CATA, { ceil: 3, dark: false, shade: -0.55 });
  box(88, 51, 90, 52, KZ.CATA);
  box(91, 40, 119, 41, KZ.CATA);
  box(91, 62, 119, 63, KZ.CATA);
  box(91, 40, 92, 63, KZ.CATA);
  box(118, 40, 119, 63, KZ.CATA);
  box(93, 51, 101, 52, KZ.CATA);
  box(110, 51, 117, 52, KZ.CATA);
  box(105, 42, 106, 47, KZ.CATA);
  box(105, 56, 106, 61, KZ.CATA);
  box(102, 48, 109, 55, KZ.CATA, { ceil: 3, mist: 0.3, tint: 1 });
  for (const x of [94, 111]) for (const z of [43, 55]) box(x, z, x + 6, z + 5, KZ.CATA, { ceil: 3 });
  for (const x of [97, 113]) {
    box(x, 49, x + 1, 49, KZ.CATA);
    box(x, 54, x + 1, 54, KZ.CATA);
  }
  box(113, 39, 114, 39, KZ.CATA);
  box(107, 64, 108, 65, KZ.CATA);

  // ================================================================ Fallgitter und Türen

  // ---- vier Tore am Altarhof: zur Klamm, zur Esse, zu den Gräbern, zu den Finstergängen
  gateNS(61, 66, 36, KZ.GORGE, KZ.MAIN, { mist: 0.3 });
  gateNS(61, 66, 67, KZ.MAIN, KZ.FORGE, {}, { ceil: 3 });
  gateEW(46, 51, 52, KZ.CORR, KZ.MAIN, {}, { ceil: 2.5 });
  gateEW(81, 51, 52, KZ.MAIN, KZ.CATA, { ceil: 2.5 }, { dark: false, shade: -0.55 });
  // ---- vier an den kleinen Höfen: jeder hat einen zweiten Ausgang nach draußen
  gateNS(40, 41, 32, KZ.CAVE, KZ.PNW, { dark: true });
  gateNS(86, 87, 32, KZ.CRYS, KZ.PNE);
  gateNS(40, 41, 71, KZ.PSW, KZ.CAVE);
  gateNS(86, 87, 71, KZ.PSE, KZ.GLUT);
  // ---- acht im äußeren Ring
  gateEW(44, 26, 27, KZ.CAVE, KZ.GORGE, { dark: true }, { mist: 0.35 });
  gateEW(83, 26, 27, KZ.GORGE, KZ.CRYS, { mist: 0.35 });
  gateNS(23, 24, 40, KZ.CORR, KZ.GRAVE, {}, { mist: 0.8, tint: 1 });
  gateNS(19, 20, 63, KZ.GRAVE, KZ.CORR, { mist: 0.8, tint: 1 });
  gateEW(46, 80, 81, KZ.CAVE, KZ.FORGE, {}, { ceil: 3 });
  gateEW(81, 80, 81, KZ.FORGE, KZ.GLUT, { ceil: 3 });
  gateNS(107, 108, 67, KZ.CATA, KZ.GLUT);
  gateNS(113, 114, 37, KZ.CRYS, KZ.CATA);

  // ---- Steintüren: zu den kleinen Höfen, an Mond- und Runenhof, am Mausoleum, in den Finstergängen
  doorEW(46, 39, 40, AQUA);
  doorEW(81, 39, 40, KL_AMETHYST);
  doorEW(46, 63, 64, KL_LIME);
  doorEW(81, 63, 64, AMBER);
  doorEW(30, 15, 16, KL_SILVER);
  doorNS(13, 14, 27, KL_SILVER);
  doorEW(97, 15, 16, MAGENTA);
  doorNS(113, 114, 27, MAGENTA);
  doorNS(21, 22, 32, AMBER);
  doorNS(23, 24, 46, GHOST);
  doorNS(23, 24, 54, GHOST);
  for (const x of [97, 113]) for (const z of [42, 50, 53, 61]) doorNS(x, x + 1, z, GHOST);

  // ================================================================ Wasser und Glut

  // ---- Quellteich der Klamm; sein Abfluss läuft durch das Nordtor in den Wassergraben des Altarhofs
  wetOval(64, 9.5, 9.5, 4.6, 1);
  wet(60, 4, 67, 6, 1);
  wet(63, 14, 64, 45, 1);
  wet(58, 46, 69, 51, 1);
  // ---- Glutsee der Esse; seine Rinne läuft durch das Südtor in den Glutgraben
  wet(58, 52, 69, 57, 2);
  wet(63, 58, 64, 86, 2);
  wetOval(64, 90.5, 9.2, 5.2, 2);
  wet(61, 94, 66, 97, 2);
  wet(50, 90, 54, 91, 2);
  wet(73, 90, 77, 91, 2);
  // ---- die Altarinsel zwischen Wasser und Glut, zwei Dämme, Stege über Bach und Rinne
  dry(61, 49, 66, 54, KF.RUNE);
  dry(62, 50, 65, 53);
  dry(58, 51, 60, 52);
  dry(67, 51, 69, 52);
  for (const z of [20, 30, 41]) dry(63, z, 64, z + 1, KF.BRIDGE);
  for (const z of [61, 75, 81]) dry(63, z, 64, z + 1, KF.GRATE);
  dry(52, 90, 53, 91, KF.GRATE);
  dry(74, 90, 75, 91, KF.GRATE);
  // ---- Teiche im Mondhof und im Pilzhof, ein Tümpel in der Tropfsteinhöhle, die Quelle der Quellgrotte
  wetOval(18.5, 15.5, 5.2, 3.6, 1);
  wetOval(15, 91.5, 3.6, 2.6, 1);
  wetOval(35.5, 27.5, 1.7, 1.3, 1);
  wetOval(40, 83, 1.9, 1.0, 1);
  // ---- Glutpfuhl der Glutkammer, Glutsee und Risse im Aschehof
  wetOval(88, 83, 1.9, 1.0, 2);
  wetOval(108, 89.5, 4.2, 3.1, 2);
  wet(107, 93, 108, 97, 2);
  wet(100, 85, 103, 85, 2);
  wet(113, 83, 113, 86, 2);
  wet(99, 93, 101, 93, 2);
  wet(113, 94, 116, 94, 2);
  // über dem Glutsee der Esse steht der Schlot offen: ein Krater, durch den man den Himmel sieht
  inOval(64, 90.5, 5.2, 3.2, (_x, _z, i) => {
    if (kind[i] !== 1) return;
    ceil[i] = 0;
    zone[i] = KZ.SHAFT;
  });

  // ================================================================ Einrichtung

  // ---- Altarhof
  for (const z of [40, 43, 46, 49, 54, 57, 60, 63]) {
    put(51, z, KB.PIL);
    put(76, z, KB.PIL);
  }
  for (const x of [54, 72]) for (const z of [42, 60]) puts(x, z, x + 1, z + 1, KB.BIG);
  puts(63, 51, 64, 52, KB.ALTAR);
  for (const x of [58, 67]) for (const z of [44, 59]) puts(x, z, x + 2, z, KB.LOW);
  for (const x of [60, 67]) for (const z of [38, 65]) statue(x, z);
  // Runenplatten vor den Toren
  fl(61, 38, 66, 38, KF.RUNE);
  fl(61, 65, 66, 65, KF.RUNE);
  fl(48, 51, 51, 52, KF.RUNE);
  fl(76, 51, 79, 52, KF.RUNE);
  // Kristall über dem Altar
  lights.push({ x: 64, y: 1.5, z: 52, radius: 10, col: VIOLET, sprite: 'crystal', sx: 64, sy: 0.72, sz: 52, phase: 0 });
  // Fackeln an jedem zweiten Arkadenpfeiler, dem Hof zugewandt – Magenta und Türkis im Wechsel
  [43, 49, 54, 60].forEach((z, k) => {
    tor(52, z + 0.5, 1, 0, k & 1 ? 'c' : 'm');
    tor(76, z + 0.5, -1, 0, k & 1 ? 'm' : 'c');
  });
  // Glutfackeln an den vier großen Pfeilern
  tor(55, 44, 0, 1, 'o', 1.0);
  tor(73, 44, 0, 1, 'o', 1.0);
  tor(55, 60, 0, -1, 'o', 1.0);
  tor(73, 60, 0, -1, 'o', 1.0);
  // Laternen in den Kreuzgängen
  for (const z of [41.5, 47.5, 56.5, 62.5]) {
    lamp(49.5, z, 2.5, LIME);
    lamp(78.5, z, 2.5, LIME);
  }

  // ---- Brunnenhof (Nordwest): ein Brunnen, aus dem es türkis heraufscheint
  put(41, 38, KB.WELL);
  fl(40, 37, 42, 39, KF.RUNE);
  glim(41.5, 1.2, 38.5, 5.4, AQUA, 0.95);
  tor(38, 36.5, 1, 0, 'c');
  tor(41.5, 43, 0, -1, 'c');
  puts(38, 41, 38, 42, KB.LOW);
  // ---- Kristallhof (Nordost)
  fl(85, 37, 87, 39, KF.RUNE);
  crystal(86.5, 38.5, 1.5, 5.8, KL_AMETHYST, 1, true);
  tor(83, 36.5, 1, 0, 'v');
  tor(85.5, 43, 0, -1, 'v');
  puts(89, 41, 89, 42, KB.LOW);
  // ---- Pilzgarten (Südwest)
  shroom(40, 64, 'g', 1.3, 5.6);
  shroom(42, 67, 'g', 0.95, 4.6);
  shroom(39, 68, '', 0.8, 0);
  tor(41.5, 61, 0, 1, 'g');
  // ---- Feuerhof (Südost)
  fl(84, 64, 86, 66, KF.RUNE);
  fire(85, 65, 6.4);
  tor(83, 67.5, 1, 0, 'o');
  puts(89, 61, 89, 62, KB.LOW);

  // ---- Quellklamm: der Wasserkoloss im Norden – aus seinem Maul stürzt der Quell in den Teich
  for (let x = 62; x <= 65; x++) putWall(x, 3, x === 62 || x === 65 ? KB.FACEW : KB.FACEW_MID, KZ.GORGE);
  glim(64, 3.1, 4.7, 7.5, CYAN, 0.8);
  glim(64, 0.6, 9.5, 8, KL_TEAL, 0.5);
  tor(60.5, 35, 0, -1, 'c');
  tor(67.5, 35, 0, -1, 'c');
  tor(46, 25.5, 1, 0, 'c');
  tor(46, 28.5, 1, 0, 'c');
  tor(82, 25.5, -1, 0, 'c');
  tor(82, 28.5, -1, 0, 'c');
  shroom(52, 11, '', 1.5);
  shroom(75, 11, '', 1.3);
  shroom(50, 19, '', 1.1);
  shroom(77, 18, '', 1.6);
  shroom(49, 29, '', 1.2);
  shroom(78, 26, '', 1.2);

  // ---- Tropfsteinhöhle: zwei Säulen, ein Tümpel, zwei Kristalle – sonst nur die Lampe
  put(36, 24, KB.ROCKPIL);
  put(39, 28, KB.ROCKPIL);
  crystal(33.7, 25.6, 0.7, 3, KL_TEAL, 0.5);
  crystal(40.6, 24.3, 0.6, 2.6, KL_AMETHYST, 0.5);
  // ---- Kristallgrotte: Drusen in Violett, dazwischen zwei Säulen
  put(91, 24, KB.ROCKPIL);
  put(88, 28, KB.ROCKPIL);
  crystal(87.5, 23.6, 1.1, 6.6, KL_AMETHYST, 1.15);
  crystal(93.4, 25.2, 0.9, 6, KL_AMETHYST, 1.1);
  crystal(89.3, 29.2, 0.8, 5.4, MAGENTA, 0.8);
  crystal(92.3, 28.1, 1.3, 6.8, KL_AMETHYST, 1.15);
  crystal(92.6, 18.5, 0.6, 4.6, KL_AMETHYST, 0.9);
  crystal(111.5, 29.4, 0.6, 4.6, KL_AMETHYST, 0.9);
  crystal(110.6, 34.6, 0.7, 4.6, MAGENTA, 0.7);

  // ---- Mondhof: Kreuzgang im Westen, in der Mitte der Teich mit dem Mondstein
  for (const z of [8, 11, 14, 17, 20, 23]) put(10, z, KB.TPIL);
  inOval(18.5, 15.5, 6.7, 5.1, (_x, _z, i) => {
    if (kind[i] === 1 && !liquid[i]) floorId[i] = KF.COBBLE;
  });
  fl(18, 11, 19, 11, KF.TOWNRUNE);
  fl(18, 19, 19, 19, KF.TOWNRUNE);
  fl(12, 15, 12, 16, KF.TOWNRUNE);
  fl(24, 15, 24, 16, KF.TOWNRUNE);
  put(18, 15, KB.MOONSTONE);
  glim(18.5, 1.6, 15.5, 8.5, KL_SILVER, 1.1);
  for (const x of [13, 23]) for (const z of [9, 22]) puts(x, z, x + 1, z, KB.TLOW);
  put(27, 8, KB.OBEL);
  put(27, 23, KB.OBEL);
  for (const z of [9.5, 15.5, 21.5]) soul(9, z, 2.5);
  tor(16.5, 6, 0, 1, 'v');
  tor(23.5, 6, 0, 1, 'v');
  tor(18.5, 26, 0, -1, 'v');
  tor(24.5, 26, 0, -1, 'v');
  statue(8, 6);
  statue(8, 25);
  tree(27, 19, 0);

  // ---- Runenhof: Kreuzgang im Osten, ein Steinkreis um den großen Kristall
  for (const z of [8, 11, 14, 17, 20, 23]) put(117, z, KB.PILV);
  inOval(108.5, 15.5, 3.2, 3.2, (_x, _z, i) => {
    if (kind[i] === 1) floorId[i] = KF.RUNE;
  });
  for (const [x, z] of [
    [113, 17],
    [110, 20],
    [106, 20],
    [103, 17],
    [103, 13],
    [106, 10],
    [110, 10],
    [113, 13],
  ]) {
    put(x, z, KB.MENHIR);
  }
  crystal(108.5, 15.5, 1.8, 9, MAGENTA, 0.95, true);
  for (const z of [9.5, 15.5, 21.5]) lamp(118.5, z, 2.5, VIOLET, 5.6, 0.9);
  tor(103.5, 6, 0, 1, 'm');
  tor(111.5, 6, 0, 1, 'm');
  tor(103.5, 26, 0, -1, 'm');
  tor(109.5, 26, 0, -1, 'm');
  puts(100, 9, 101, 9, KB.LOW);
  puts(100, 22, 101, 22, KB.LOW);
  statue(119, 6);
  statue(119, 25);

  // ---- Gang und Kammer des Totengräbers: Kisten, ein Sarg, Kerzen
  tor(18.5, 30, 0, 1, 'o');
  lamp(23, 35.5, 3, GHOST, 5.4, 0.7);
  puts(26, 33, 27, 33, KB.BOX);
  put(19, 37, KB.TOMB);
  put(19, 38, KB.TOMB);
  candles(26.5, 0.5, 33.5);
  prop('klschaedel', 26.4, 0, 37.6, 0.8);
  on('hgerippe', 28, 0.5, 36, 0.8, 'w');

  // ---- Nebelgräber: Grabplatten in Reihen, am Kopf jeder ein Stein – keiner wie der andere
  for (const gx of [10, 13, 16, 31, 34]) {
    for (const gz of [44, 47, 50, 53, 56, 59]) {
      const r = h2(gx * 7 + 3, gz * 5 + 1);
      if (r < 0.18) continue;
      put(gx, gz, KB.TOMB);
      const v = Math.floor(r * 53) % 4;
      prop('klgrab' + v, gx + 0.5, 0, gz - 0.05, v === 3 ? 0.62 : v === 1 ? 0.72 : 0.85);
    }
  }
  for (const gx of [22, 25, 28]) {
    put(gx, 58, KB.TOMB);
    prop('klgrab' + (gx % 4), gx + 0.5, 0, 57.95, 0.8);
  }
  // Wege aus Gebeinpflaster: vom Nordtor zum Mausoleum, um es herum, zum Torhaus und zum Südtor
  fl(23, 41, 24, 45, KF.OSS);
  fl(17, 45, 30, 45, KF.OSS);
  fl(17, 55, 30, 55, KF.OSS);
  fl(17, 45, 17, 55, KF.OSS);
  fl(30, 45, 30, 55, KF.OSS);
  fl(31, 51, 35, 52, KF.OSS);
  fl(19, 56, 20, 62, KF.OSS);
  // Beintürme in den Ecken, an jedem ein Totenlicht
  for (const z of [43, 60]) {
    put(9, z, KB.TOWER);
    put(34, z, KB.TOWER);
    tor(10, z + 0.5, 1, 0, 'g', 1.0);
    tor(34, z + 0.5, -1, 0, 'g', 1.0);
  }
  statue(22, 44);
  statue(25, 44);
  tree(15, 51, 0);
  tree(32, 45, 1);
  tree(11, 57, 1);
  tree(32, 57, 0);
  candles(13.5, 0.5, 50.5, 2.8);
  candles(31.5, 0.5, 47.5, 2.8);
  candles(25.5, 0.5, 58.5, 2.8);
  // vor den Türen des Mausoleums glimmt es – gerade so weit, dass man sie findet
  glim(24, 1.5, 45.3, 3.6, GHOST, 0.8);
  glim(24, 1.5, 55.7, 3.6, GHOST, 0.8);
  // ---- im Mausoleum: vier Pfeiler, in der Mitte der Sarkophag
  for (const x of [21, 26]) for (const z of [48, 52]) put(x, z, KB.OSSPIL);
  puts(23, 50, 24, 50, KB.TOMB);
  candles(23.5, 0.5, 50.5, 0);
  glim(24, 1.3, 50.5, 3.6, GHOST, 0.35);
  prop('klschaedel', 19.6, 0, 52.6, 0.8);
  prop('klschaedel', 27.5, 0, 47.6, 0.7);
  on('hgerippe', 19, 0.5, 50, 0.8, 'e');
  on('hgerippe', 29, 0.5, 51, 0.8, 'w');
  // ---- Torhaus vor dem Westtor
  put(40, 49, KB.BOX);
  put(44, 54, KB.BOX);
  tor(42.5, 49, 0, 1, 'o');
  tor(42.5, 55, 0, -1, 'o');
  prop('hkette', 41.5, 3, 53.4, 0.25, { hang: true });
  prop('hkette', 43.5, 3, 50.4, 0.25, { hang: true });

  // ---- Gang nach Süden, Wurzelkeller
  tor(21, 65.5, -1, 0, 'g');
  tor(24.5, 67, 0, 1, 'g');
  shroom(30, 73, 'g', 0.9, 4.4);
  shroom(24, 76, '', 0.8, 4.2);
  put(31, 76, KB.BOX);
  put(24, 72, KB.BOX);

  // ---- Pilzhof: Riesenpilze in drei Farben, jeder ein Licht
  shroom(13, 84, 'g', 2.0, 6.2);
  shroom(21, 83, '', 1.5);
  shroom(27, 88, 'g', 1.4);
  shroom(10, 90, '', 1.3);
  shroom(22, 93, 'g', 1.9, 6);
  shroom(14, 95, 'v', 1.2);
  shroom(31, 84, '', 1.6);
  shroom(33, 87, 'g', 1.1, 4.8);
  shroom(18, 87, 'v', 1.0, 4.6);
  // ---- Quellgrotte
  put(37, 79, KB.ROCKPIL);
  put(43, 82, KB.ROCKPIL);
  glim(40, 0.5, 83, 4.6, KL_TEAL, 0.8);
  shroom(37, 82, '', 0.8, 0);

  // ---- Glutesse: acht Obsidiansäulen, im Süden der Glutsee unter dem Schlot – und über ihm der Glutkoloss
  for (const x of [55, 59, 68, 72]) for (const z of [76, 82]) put(x, z, KB.OBSID);
  for (let x = 62; x <= 65; x++) putWall(x, 98, x === 62 || x === 65 ? KB.FACEL : KB.FACEL_MID, KZ.FORGE);
  for (const z of [90, 91]) {
    putWall(49, z, KB.FALL, KZ.FORGE);
    putWall(78, z, KB.FALL, KZ.FORGE);
  }
  fl(61, 72, 62, 73, KF.ASHRUNE);
  fl(65, 72, 66, 73, KF.ASHRUNE);
  glim(64, 3.1, 97.2, 8, EMBER, 1.0);
  glim(50.4, 1.7, 91, 5.6, EMBER, 0.8);
  glim(77.6, 1.7, 91, 5.6, EMBER, 0.8);
  fire(52, 74, 9.5);
  fire(75, 74, 9.5);
  fire(52, 95, 9.5);
  fire(75, 95, 9.5);
  for (const z of [77.5, 85.5]) {
    tor(50, z, 1, 0, 'o', 1.3, 7);
    tor(78, z, -1, 0, 'o', 1.3, 7);
  }
  tor(56.5, 72, 0, 1, 'o', 1.3, 7);
  tor(71.5, 72, 0, 1, 'o', 1.3, 7);
  tor(60, 76.5, 1, 0, 'o', 1.2);
  tor(68, 76.5, -1, 0, 'o', 1.2);
  tor(60, 82.5, 1, 0, 'o', 1.2);
  tor(68, 82.5, -1, 0, 'o', 1.2);
  tor(61, 70.5, 1, 0, 'o');
  tor(67, 70.5, -1, 0, 'o');
  puts(54, 96, 55, 96, KB.SARC);
  puts(72, 96, 73, 96, KB.SARC);
  puts(51, 78, 51, 79, KB.SARC);
  puts(76, 78, 76, 79, KB.SARC);
  prop('hamboss', 54.5, 0, 74.6, 1.06, { tint: [0.62, 0.62, 0.68] });
  prop('hamboss', 73.5, 0, 74.6, 1.06, { tint: [0.62, 0.62, 0.68] });
  for (const [x, z] of [
    [57.5, 73.5],
    [70.5, 73.5],
    [53.5, 85.5],
    [74.5, 85.5],
    [57.3, 79.4],
    [70.7, 79.4],
  ]) {
    prop('hkette', x, 5, z, 0.25, { hang: true });
  }
  prop('hkaefig', 61.5, 5, 79.5, 0.72, { hang: true });
  prop('hkaefig', 66.5, 5, 79.5, 0.72, { hang: true });
  // durch den Schlot fällt das Licht des Himmels auf die Glut; Schwefeldampf steigt hinauf
  props.push({ sprite: '', x: 64, y: 0, z: 90.5, w: 1.2, h: 9, role: 'shaft', tint: [1.0, 0.42, 0.14], glow: 1.1 });
  props.push({ sprite: '', x: 62.5, y: 0, z: 90.5, w: 0, emit: 'fume' });
  props.push({ sprite: '', x: 66, y: 0, z: 91.5, w: 0, emit: 'fume' });

  // ---- Glutkammer
  put(90, 79, KB.GLUTPIL);
  put(84, 82, KB.GLUTPIL);
  tor(93.5, 80, 0, 1, 'o');
  // ---- Aschehof: ein Glutfall speist den See; Feuerschalen, Obsidianstümpfe, Gebein
  putWall(107, 98, KB.FALL, KZ.ASH);
  putWall(108, 98, KB.FALL, KZ.ASH);
  glim(108, 1.7, 97.4, 6.4, EMBER, 0.9);
  fire(98, 82, 9);
  fire(117, 82, 9);
  fire(98, 95, 9);
  fire(117, 95, 9);
  tor(96, 88.5, 1, 0, 'o', 1.3, 6.4);
  tor(120, 89.5, -1, 0, 'o', 1.3, 6.4);
  for (const [x, z] of [
    [101, 89],
    [115, 88],
    [103, 96],
    [112, 82],
    [118, 91],
  ]) {
    put(x, z, KB.STUB);
  }
  puts(97, 88, 97, 89, KB.SARC);
  tor(106.5, 80, 0, 1, 'o');
  tor(109.5, 80, 0, 1, 'o');
  props.push({ sprite: 'rippen', x: 104.5, y: 0, z: 82.6, w: 3.0, face: [1, 0] });
  prop('hschaedel', 116.2, 0, 96.2, 2.45, { glow: 0.12 });
  on('hgerippe', 120, 0.5, 86.5, 0.8, 'w');
  on('hgerippe', 96, 0.5, 91.5, 0.8, 'e');
  for (const [x, z] of [
    [101.5, 85.5],
    [113.5, 84.5],
    [114.5, 94.5],
  ]) {
    props.push({ sprite: '', x, y: 0, z, w: 0, emit: 'fume' });
  }
  tor(104.5, 75, 0, 1, 'o');

  // ---- Finstergänge: die Vorkammer hat noch Licht – dahinter brennt nur die Lampe
  tor(85.5, 49, 0, 1, 'g');
  tor(85.5, 55, 0, -1, 'g');
  put(83, 49, KB.BOX);
  put(87, 54, KB.BOX);
  prop('klschaedel', 86.5, 0, 49.5, 0.8);
  prop('klschaedel', 83.5, 0, 53.6, 0.7);
  // die Halle in der Mitte: vier Knochenpfeiler, ein Sarkophag, auf dem Kerzen brennen
  for (const x of [103, 108]) for (const z of [49, 54]) put(x, z, KB.OSSPIL);
  puts(105, 51, 106, 52, KB.TOMB);
  candles(106, 0.5, 52, 0);
  glim(106, 1.4, 52, 4.8, GHOST, 0.5);
  // die vier Kammern: Gebeinkisten, eine Grabplatte, Schädelhaufen – und je eine Kerze
  for (const x0 of [94, 111]) {
    for (const z0 of [43, 55]) {
      const k = (x0 === 94 ? 0 : 1) + (z0 === 43 ? 0 : 2);
      put(x0, z0, KB.BOX);
      put(x0 + 6, z0 + 5, KB.BOX);
      put(x0 + (k & 1 ? 0 : 6), z0 + (k & 2 ? 0 : 5), KB.BOX);
      puts(x0 + (k & 1 ? 6 : 0), z0 + 2, x0 + (k & 1 ? 6 : 0), z0 + 3, KB.TOMB);
      candles(x0 + (k & 1 ? 6.5 : 0.5), 0.5, z0 + 2.5 + (k & 2 ? 0.5 : 0), 2.6);
      prop('klschaedel', x0 + 1.4 + (k & 1) * 3.4, 0, z0 + 0.5 + (k & 2 ? 0 : 4.9), 0.8);
      prop('klschaedel', x0 + 5.3 - (k & 1) * 4, 0, z0 + 3.4, 0.7);
    }
  }
  // Gerippe an den Wänden des Rings, Ketten von der Decke
  for (const x of [96.5, 102.5, 109.5, 116.5]) {
    on('hgerippe', x, 0.5, 40, 0.8, 's');
    on('hgerippe', x + 0.6, 0.5, 64, 0.8, 'n');
  }
  for (const z of [45.5, 58.5]) {
    on('hgerippe', 91, 0.5, z, 0.8, 'e');
    on('hgerippe', 120, 0.5, z + 1, 0.8, 'w');
  }
  for (const [x, z] of [
    [91.6, 40.6],
    [119.4, 40.6],
    [91.6, 63.4],
    [119.4, 63.4],
    [105.6, 44.5],
    [106.4, 58.5],
    [96.5, 51.4],
    [113.5, 52.6],
  ]) {
    prop('hkette', x, 2.5, z, 0.25, { hang: true });
  }

  // ================================================================ Streugut: Findlinge, Farn, Tropfsteine

  const dryAt = (i: number): boolean => kind[i] === 1 && !liquid[i] && !(flag[i] & (KL_GATE | KL_DOOR)) && !floorId[i];
  /** Steht die Zelle frei – ringsum nur trockener Boden desselben Bereichs? Dann versperrt ein Block dort keinen Weg. */
  const lone = (x: number, z: number): boolean => {
    const i = z * W + x;
    if (!dryAt(i)) return false;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (!dryAt(i + dz * W + dx) || zone[i + dz * W + dx] !== zone[i]) return false;
    return true;
  };
  // Findlinge und Felsnadeln in der Klamm, Findlinge im Pilzhof
  for (let z = 2; z < D - 2; z++) {
    for (let x = 2; x < W - 2; x++) {
      const i = z * W + x;
      if (zone[i] !== KZ.GORGE && zone[i] !== KZ.SHROOM) continue;
      if (!lone(x, z)) continue;
      const r = h2(x * 31 + 7, z * 17 + 3);
      if (r < 0.03) put(x, z, KB.BOULDER);
      else if (r < 0.05 && zone[i] === KZ.GORGE) put(x, z, KB.ROCK);
    }
  }
  for (let z = 2; z < D - 2; z++) {
    for (let x = 2; x < W - 2; x++) {
      const i = z * W + x;
      if (kind[i] !== 1) continue;
      const zn = zone[i];
      const r = h2(x * 13 + 5, z * 29 + 11),
        r2 = h2(x * 19 + 2, z * 7 + 23),
        r3 = h2(x * 5 + 31, z * 11 + 13);
      const px = x + 0.2 + 0.6 * r2,
        pz = z + 0.2 + 0.6 * r3;
      const gate = (flag[i] & (KL_GATE | KL_DOOR)) !== 0;
      if (liquid[i]) {
        // Seerosen auf den stillen Teichen
        const pond = zn === KZ.MOON || zn === KZ.SHROOM || (zn === KZ.GORGE && z <= 13 && z >= 6);
        if (liquid[i] === 1 && pond && r < 0.15) props.push({ sprite: 'klseerose' + (r2 < 0.4 ? 1 : 0), x: px, y: -WATER_DEPTH + 0.02, z: pz, w: 0.5 + 0.2 * r3, flat: true, rot: r2 * 6.28 });
        continue;
      }
      if (gate || floorId[i] === KF.BRIDGE || floorId[i] === KF.GRATE) continue;
      // Schilf am Ufer
      let shore = -1;
      for (let k = 0; k < 4; k++) {
        const j = i + DIRS[k][1] * W + DIRS[k][0];
        if (kind[j] === 1 && liquid[j] === 1) shore = k;
      }
      const green = zn === KZ.GORGE || zn === KZ.SHROOM || zn === KZ.MOON || zn === KZ.CAVE;
      if (shore >= 0 && green && r < 0.2) {
        prop('klschilf', x + 0.5 + DIRS[shore][0] * 0.34, 0, z + 0.5 + DIRS[shore][1] * 0.34, 0.6 + 0.25 * r2);
        continue;
      }
      if (ceil[i] > 0 && (zn === KZ.CAVE || zn === KZ.CRYS || zn === KZ.GLUT)) {
        // unter Fels: Tropfsteine an der Decke, hier und da einer am Boden; im Wurzelkeller hängen Wurzeln herab
        const cellar = zn === KZ.CAVE && z >= 72 && z <= 76 && x <= 31;
        if (r < 0.24) {
          if (cellar) prop('klranke' + (r2 < 0.5 ? 0 : 1), px, ceil[i], pz, 0.55 + 0.2 * r3, { hang: true });
          else {
            const v = r2 < 0.4 ? 0 : r2 < 0.7 ? 1 : 2;
            prop('kltropf' + v, px, ceil[i], pz, (v === 1 ? 0.44 : v === 0 ? 0.32 : 0.25) * (0.9 + 0.5 * r3), zn === KZ.GLUT ? { hang: true, tint: KL_SCORCH } : { hang: true });
          }
        } else if (r < 0.31 && !floorId[i]) prop('klstalag' + (r2 < 0.6 ? 0 : 1), px, 0, pz, r2 < 0.6 ? 0.36 : 0.5, zn === KZ.GLUT ? { tint: KL_SCORCH } : {});
        else if (r < 0.36 && zn === KZ.CAVE && !(flag[i] & KL_DARK)) prop('klbusch' + (r2 < 0.5 ? '' : 'g'), px, 0, pz, 0.6, { frames: 2, rate: 1.3, phase: r3 * 6, glow: 0.7 });
        continue;
      }
      if (floorId[i]) continue;
      if (zn === KZ.GORGE) {
        if (r < 0.05) prop('klfarn', px, 0, pz, 0.7 + 0.3 * r2);
        else if (r < 0.085) prop('klbusch', px, 0, pz, 0.6 + 0.2 * r2, { frames: 2, rate: 1.2, phase: r3 * 6, glow: 0.7 });
      } else if (zn === KZ.SHROOM) {
        if (r < 0.1) prop('klbusch' + (r2 < 0.6 ? 'g' : ''), px, 0, pz, 0.6 + 0.3 * r3, { frames: 2, rate: 1.2, phase: r3 * 6, glow: 0.7 });
        else if (r < 0.14) prop('klfarn', px, 0, pz, 0.7 + 0.3 * r2);
      } else if (zn === KZ.PSW) {
        if (r < 0.12) prop('klbuschg', px, 0, pz, 0.55 + 0.2 * r3, { frames: 2, rate: 1.2, phase: r3 * 6, glow: 0.7 });
      } else if (zn === KZ.PNW) {
        if (r < 0.07) prop('klfarn', px, 0, pz, 0.7);
      } else if (zn === KZ.GRAVE) {
        if (r < 0.03) prop('klschaedel', px, 0, pz, 0.6 + 0.2 * r2);
        else if (r < 0.05) prop('klfarn', px, 0, pz, 0.7);
      } else if (zn === KZ.CATA || zn === KZ.MAUS) {
        if (r < 0.035 && ceil[i] <= 2.5) prop('klschaedel', x + (r2 < 0.5 ? 0.3 : 0.7), 0, z + (r3 < 0.5 ? 0.3 : 0.7), 0.6);
      } else if (zn === KZ.ASH) {
        if (r < 0.025) prop('klschaedel', px, 0, pz, 0.7);
      }
      // Ranken an den Felswänden unter freiem Himmel
      if ((zn === KZ.GORGE || zn === KZ.SHROOM || zn === KZ.PNW || zn === KZ.PSW) && ceil[i] === 0 && r3 < 0.1) {
        const k = Math.floor(r2 * 4);
        const j = i + DIRS[k][1] * W + DIRS[k][0];
        if (kind[j] !== 0) continue;
        const y = 2.3 + 1.2 * r;
        const v = 'klranke' + (r < 0.5 ? 0 : 1);
        if (k === 0) on(v, x + 1, y, z + 0.5, 0.6, 'w', { hang: true });
        else if (k === 1) on(v, x, y, z + 0.5, 0.6, 'e', { hang: true });
        else if (k === 2) on(v, x + 0.5, y, z + 1, 0.6, 'n', { hang: true });
        else on(v, x + 0.5, y, z, 0.6, 's', { hang: true });
      }
    }
  }

  // ================================================================ aus dem Plan wird die Karte

  /**
   * Das Gebirge. Jede Zelle, über der kein Himmel steht – Fels, aber auch Höhlen, Gänge und Arkaden
   * samt allem, was darin steht –, bekommt eine Höhe: am Rand eines Hofs die seiner Mauer, dahinter
   * steigt es in Stufen an. So steht es lückenlos, von welchem Hof aus man auch hinaufsieht (die
   * Engine zieht über jedem Dach die Flanken, siehe CellType.over). Gebäude – überdachte Bereiche
   * mit eigener Mauerhöhe – behalten die ihre.
   */
  const hOf = new Uint8Array(N),
    ownOf = new Uint8Array(N),
    baseOf = new Uint8Array(N);
  const dist = new Int16Array(N).fill(-1);
  const queue: number[] = [];
  const massif = (i: number): boolean => kind[i] === 0 || ceil[i] > 0;
  const building = (i: number): boolean => kind[i] !== 0 && ceil[i] > 0 && KL_ZONES[zone[i]].ceil > 0 && KL_ZONES[zone[i]].wall > 0;
  /** über einer Decke steht mindestens eine volle Reihe: für Gesims oder Sturz */
  const need = (i: number): number => (kind[i] !== 0 ? Math.floor(ceil[i]) + 1 : 0);
  for (let z = 0; z < D; z++) {
    for (let x = 0; x < W; x++) {
      const i = z * W + x;
      if (!massif(i)) continue;
      if (building(i)) {
        hOf[i] = baseOf[i] = KL_ZONES[zone[i]].wall;
        ownOf[i] = zone[i];
        dist[i] = 0;
        continue;
      }
      // am Rand eines Hofs: so hoch wie dessen Mauer – grenzen zwei an, die höhere
      let h = 0,
        own = 0;
      for (const [dx, dz] of DIRS) {
        const nx = x + dx,
          nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= W || nz >= D) continue;
        const j = nz * W + nx;
        if (kind[j] !== 1 || ceil[j] > 0) continue;
        const hj = klWallAt(zone[j], x, z);
        if (hj > h) {
          h = hj;
          own = zone[j];
        }
      }
      if (h === 0) continue;
      hOf[i] = baseOf[i] = Math.max(h, need(i));
      ownOf[i] = own;
      dist[i] = 0;
      queue.push(i);
    }
  }
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k];
    const x = i % W,
      z = (i / W) | 0;
    const d = dist[i] + 1;
    // jede zweite Reihe eine Stufe höher, drei Stufen weit
    const up = d >= 2 && d <= 6 && d % 2 === 0 ? 1 : 0;
    for (const [dx, dz] of DIRS) {
      const nx = x + dx,
        nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= W || nz >= D) continue;
      const j = nz * W + nx;
      if (!massif(j) || building(j)) continue;
      const h = Math.max(hOf[i] + up, need(j));
      if (dist[j] < 0) {
        dist[j] = d;
        queue.push(j);
      } else if (dist[j] !== d || h <= hOf[j]) continue;
      // gleich weit von zwei Rändern: der höhere gewinnt
      hOf[j] = h;
      ownOf[j] = ownOf[i];
      baseOf[j] = baseOf[i];
    }
  }
  for (let i = 0; i < N; i++) if (massif(i) && dist[i] < 0) hOf[i] = baseOf[i] = Math.max(4, need(i));

  /**
   * Textur der Reihe r des Mauerwerks in Zelle i, vom Nachbarn vi aus gesehen. Einem Raum zeigt es
   * dessen Mauerwerk – unter einem Dach bis an die Decke, unter freiem Himmel bis zur Krone seiner
   * Mauer; was darüber hinausragt, und jede Flanke im Gebirge, ist das eigene Gestein der Zelle.
   */
  const face = (r: number, i: number, vi: number): number => {
    const x = i % W,
      z = (i / W) | 0;
    const h = hOf[i];
    if (kind[vi] !== 0) {
      // Laibung von Fallgittern und Türen: Pfosten mit Führungsnut
      if (r < DOOR_H && kind[vi] === 1 && flag[vi] & (KL_GATE | KL_DOOR)) return T.OSS_JAMB;
      const zn = zone[vi];
      if (ceil[vi] > 0) {
        if (r < ceil[vi]) return KL_ZONES[zn].tex(r, false, x, z);
      } else if (!building(i)) {
        const H = klWallAt(zn, x, z);
        if (r < H) return KL_ZONES[zn].tex(r, h === H && r === H - 1, x, z);
      }
    }
    const Z = KL_ZONES[ownOf[i]];
    if (r < baseOf[i]) return Z.tex(r, r === h - 1, x, z);
    return Z.glut ? klGlutRock(r, r === h - 1, x, z) : klRock(r, r === h - 1, x, z);
  };
  const rowTex =
    (r: number): Tex =>
    (x, z, dx, dz) =>
      face(r, z * W + x, (z - dz) * W + x - dx);

  const cells: Record<string, CellType> = {};
  const chars = new Map<string, string>();
  const charOf = (key: string, make: () => CellType): string => {
    let c = chars.get(key);
    if (c === undefined) {
      c = key === '#' ? '#' : String.fromCharCode(0x100 + chars.size);
      chars.set(key, c);
      cells[c] = make();
    }
    return c;
  };
  // jenseits des Kartenrands steht Fels (zu sehen ist er nie)
  charOf('#', () => ({ solid: true, height: 4, ceil: 0, segs: [{ y0: 0, y1: 4, tex: T.KL_ROCK }] }));
  const wallType = (h: number): CellType => ({ solid: true, height: h, ceil: 0, segs: Array.from({ length: h }, (_, r) => ({ y0: r, y1: r + 1, tex: rowTex(r) })) });
  const blockType = (B: KlBlock): CellType => {
    const c: CellType = { solid: true, height: B.height, ceil: 0, segs: B.segs };
    if (B.topTex !== undefined) c.topTex = B.topTex;
    if (B.footTex !== undefined) c.footTex = B.footTex;
    return c;
  };

  /** Sturz des Fallgitters: der Schädel sitzt auf den beiden mittleren Zellen, außen läuft nur der Fries weiter */
  const archTex = (x: number, z: number, dx: number, dz: number): number => {
    const i = z * W + x;
    const off = ((flag[i] & KL_AXIS_X ? z : x) + 0.5 - mid[i]) * (dz === -1 || dx === 1 ? 1 : -1);
    return off === -0.5 ? T.OSS_ARCH_L : off === 0.5 ? T.OSS_ARCH_R : T.KL_ARCH_PLAIN;
  };
  /** Gesims über einer Arkade: das des Raums, aus dem man hinsieht */
  const trimTex = (x: number, z: number, dx: number, dz: number): number => KL_ZONES[zone[(z - dz) * W + x - dx]].trim;
  /** Mauerwerk über einer Decke der Höhe c, bis hinauf auf t: Sturz (1 = Fallgitter, 2 = Tür) oder Gesims, darüber Reihe um Reihe */
  const lintelOf = (c: number, t: number, special: number): Seg[] => {
    const segs: Seg[] = [];
    let r = Math.floor(c);
    if (special) {
      segs.push({ y0: c, y1: c + 1, tex: special === 1 ? archTex : T.KL_DOOR_ARCH });
      r++;
    } else if (c > r) {
      segs.push({ y0: c, y1: r + 1, tex: trimTex });
      r++;
    }
    for (; r < t; r++) segs.push({ y0: r, y1: r + 1, tex: rowTex(r) });
    return segs;
  };

  const rows: string[] = [];
  for (let z = 0; z < D; z++) {
    let row = '';
    for (let x = 0; x < W; x++) {
      const i = z * W + x;
      const zn = zone[i];
      const Z = KL_ZONES[zn];
      const h = hOf[i];
      if (kind[i] === 0) {
        row += charOf(`w${h}`, () => wallType(h));
        continue;
      }
      const c0 = ceil[i];
      const dark = (flag[i] & KL_DARK) !== 0;
      const sh = shadeV[i] !== KL_AUTO ? shadeV[i] : c0 > 0 ? Z.shade : undefined;
      if (kind[i] === 2) {
        const B = KL_BLOCKS[block[i]];
        if (c0 === 0) row += charOf(`b${block[i]}`, () => blockType(B));
        else if (B.height < c0) {
          // niedrig, unter einem Dach: die Decke zieht sich über den Block hinweg – und über ihr steht das Gebirge
          row += charOf(`u${block[i]}:${zn}:${dark ? 'd' : sh}:${c0}:${h}`, () => ({ ...blockType(B), roofTex: Z.ceilTex, shade: dark ? -1 : (sh ?? 0), over: h, lintel: lintelOf(c0, h, 0) }));
        } else {
          // trägt die Decke: über ihr wächst der Pfeiler als Fels weiter
          row += charOf(`t${block[i]}:${h}`, () => {
            const segs = [...B.segs];
            for (let r = Math.ceil(B.height); r < h; r++) segs.push({ y0: r, y1: r + 1, tex: rowTex(r) });
            return { ...blockType(B), height: Math.max(B.height, h), segs };
          });
        }
        continue;
      }
      const f = flag[i];
      const special = f & KL_GATE ? 1 : f & KL_DOOR ? 2 : 0;
      const m = Math.round(mistV[i] * 20);
      row += charOf(`o${zn}:${c0}:${c0 > 0 ? h : 0}:${floorId[i]}:${liquid[i]}:${f}:${sh}:${m}:${tint[i]}`, () => {
        const sill = f & KL_AXIS_X ? T.OSS_SILL_V : T.OSS_SILL_H;
        const c: CellType = {
          solid: false,
          height: 0,
          ceil: c0,
          floorTex: liquid[i] === 1 ? T.WATER : liquid[i] === 2 ? T.LAVA : special ? sill : floorId[i] ? KL_FLOORS[floorId[i]] : Z.floor,
        };
        if (c0 > 0) {
          c.ceilTex = special ? sill : Z.ceilTex;
          c.over = h;
          c.lintel = lintelOf(c0, h, special);
        }
        if (liquid[i] === 1) c.water = true;
        if (liquid[i] === 2) c.lava = true;
        if (floorId[i] === KF.BRIDGE) c.riserTex = T.BRIDGE;
        if (f & KL_GATE) c.gate = true;
        if (f & KL_DOOR) c.door = true;
        if (dark) c.dark = true;
        else if (sh !== undefined) c.shade = sh;
        if (m > 0) {
          c.mist = m / 20;
          c.mistTint = tint[i];
        }
        return c;
      });
    }
    rows.push(row);
  }
  return { map: rows, cells, lights, props, doorHue };
}

const KLAMM = planKlamm();

export const NEBELKLAMM: ArenaDef = {
  id: 'klamm',
  name: 'DIE NEBELKLAMM',
  where: 'IN DER NEBELKLAMM',
  fein: true,
  unlockWave: UNLOCK_WAVE,
  cells: KLAMM.cells,
  map: KLAMM.map,
  rimTex: T.BLOCKS,
  bankTex: T.WATERRIM,
  // Mauern, Felswände und Dächer stehen verschieden hoch nebeneinander – und die Kolosse sind Bilder aus vielen Kacheln
  stacked: true,
  flanks: true,
  readable: true,
  // an die 140 Lichter: es brennen die nächsten
  lightReach: 22,
  lightBudget: 40,
  glowReach: 4.6,
  // sechzehn Fallgitter um neun Bereiche: damit der Wechsel auffällt, sind mehr unten als anderswo
  gatesDown: [3, 5, 6],
  mistTide: true,
  doorCol: (x, z) => KLAMM.doorHue.get(Math.floor(z) * KL_W + Math.floor(x)) ?? AMBER,
  falls: [{ x: 64, z: 4, y: -WATER_DEPTH, dx: 0, dz: 1, w: 2 }],
  // auf dem Rost über der Glutrinne: der Blick geht über den Glutgraben zum Altar – und durch das Nordtor in die Klamm
  start: { x: 64, z: 62, yaw: -Math.PI / 2 },
  altar: { x: 64, z: 52 },
  tip: 'IM FINSTERN BRENNT DIE LAMPE - DER NEBEL KOMMT IN FLUTEN',
  tipCol: [0.6, 1, 0.9],
  // die Klamm ist weitläufig: der Nachschub kommt aus der Nähe
  spawnPath: 34,
  // mehr von dem, was aus Nebel und Finsternis kommt: Irrlichter, Schädel, Springer – und Blutschwingen
  mix: { wraith: 1.3, skull: 1.15, leaper: 1.15, alb: 1.35, bat: 1.25 },
  musicKey: -1,
  boss: 'DER NEBELFÜRST',
  bossKind: 'mist',
  theme: {
    fog: [0.02, 0.045, 0.055],
    fogDensity: 0.036,
    ambient: [0.12, 0.148, 0.18],
    moonDir: [0.42, 0.78, 0.46],
    moonCol: [0.165, 0.225, 0.31],
    // die Glut scheint rot, das Wasser türkis
    glow: [1.25, 0.4, 0.07],
    glow2: [0.08, 0.5, 0.62],
    // Schwaden: kühl über dem Wasser der Klamm, fahlgrün über Gräbern und Pilzen
    mist: { a: [0.15, 0.3, 0.33], b: [0.24, 0.33, 0.19], k: 0.3 },
    sky: {
      top: [0.008, 0.016, 0.035],
      horizon: [0.06, 0.2, 0.24],
      auroraA: [0.1, 0.95, 0.8],
      auroraB: [0.55, 0.3, 0.95],
      moon: [0.75, 0.86, 0.9],
      moonDark: [0.45, 0.56, 0.68],
      halo: [0.2, 0.38, 0.5],
      ridge: [0.012, 0.03, 0.04],
    },
  },
  lights: () => KLAMM.lights.map((l) => ({ ...l })),
  props: () => KLAMM.props.map((p) => ({ ...p })),
};
