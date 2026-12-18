// Prozedural erzeugte 32x32-Texturen für Wände, Böden und Decken.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';
import { buildFont } from './font';

export const TILE = 32;

export const T = {
  BRICK: 0,
  BRICK2: 1,
  RUNE_C: 2,
  RUNE_M: 3,
  BLOCKS: 4,
  PILLAR: 5,
  PILLAR_TOP: 6,
  TRIM: 7,
  FLOOR: 8,
  FLOOR2: 9,
  FLOOR3: 10,
  RUNEFLOOR: 11,
  CEIL: 12,
  ALTAR: 13,
  ALTARTOP: 14,
  LOWWALL: 15,
  BIGPILLAR: 16,
  BIGPILLAR2: 17,
  // Glutkrypta
  BASALT: 18,
  BASALT2: 19,
  BASALT_CRACK: 20,
  EMBER_RUNE: 21,
  EMBER_TRIM: 22,
  ASH: 23,
  ASH2: 24,
  ASH3: 25,
  ASH_RUNE: 26,
  VAULT: 27,
  LAVA: 28,
  LAVAFALL: 29,
  LAVARIM: 30,
  FALLMOUTH: 31,
  GRATE: 32,
  SARC: 33,
  SARCTOP: 34,
  EMBER_PILLAR: 35,
  EMBER_PILLAR_TOP: 36,
  OBSIDIAN: 37,
  OBSIDIAN2: 38,
  // Beinhaus
  OSS_SKULLS: 39,
  OSS_SKULLS_LIT: 40,
  OSS_BONES: 41,
  OSS_STONE: 42,
  OSS_FLOOR: 43,
  OSS_FLOOR2: 44,
  OSS_FLOOR3: 45,
  OSS_RUNE: 46,
  OSS_VAULT: 47,
  OSS_JAMB: 48,
  OSS_ARCH_L: 49,
  OSS_ARCH_R: 50,
  OSS_PILLAR: 51,
  OSS_PILLAR_TOP: 52,
  OSS_BOX: 53,
  OSS_BOXTOP: 54,
  OSS_SILL_H: 55,
  OSS_SILL_V: 56,
  // Stufenstadt
  TOWN_STONE: 57,
  TOWN_BLOCKS: 58,
  TOWN_DOOR: 59,
  TOWN_FRAME: 60,
  TOWN_WINDOW: 61,
  TOWN_SHUTTER: 62,
  TOWN_ROOF: 63,
  COBBLE: 64,
  COBBLE2: 65,
  COBBLE3: 66,
  TOWN_RUNE: 67,
  FLAGS: 68,
  FLAGS2: 69,
  ALLEY_FLOOR: 70,
  ALLEY_FLOOR2: 71,
  ALLEY_WALL: 72,
  STEP: 73,
  LEDGE: 74,
  WATERRIM: 75,
  WATER: 76,
  WATERFALL: 77,
  WATERMOUTH: 78,
  BRIDGE: 79,
  DRAIN: 80,
  FLOOD: 81,
  TOWN_PILLAR: 82,
  TOWN_PILLAR_TOP: 83,
  TOWN_TRIM: 84,
  TOWN_OBELISK: 85,
  TOWN_OBELISK2: 86,
  TOWN_LOW: 87,
  TOWN_CAP: 88,
  // Sturmfeste
  FORT_WALL: 89,
  FORT_WALL2: 90,
  FORT_SLIT: 91,
  FORT_TOP: 92,
  FORT_BANNER: 93,
  FORT_BRICK: 94,
  FORT_RING: 95,
  FORT_FLOOR: 96,
  FORT_FLOOR2: 97,
  FORT_FLOOR3: 98,
  FORT_MUD: 99,
  FORT_MUD2: 100,
  FORT_MUD3: 101,
  FORT_CASE: 102,
  FORT_CASE2: 103,
  FORT_SLAB: 104,
  FORT_SLAB2: 105,
  FORT_RUNE: 106,
  FORT_VAULT: 107,
  FORT_PILLAR: 108,
  FORT_PILLAR_TOP: 109,
  FORT_TRIM: 110,
  FORT_LOW: 111,
  FORT_CAP: 112,
  FORT_ROD: 113,
  FORT_ROD2: 114,
  FORT_ROD3: 115,
  FORT_STUMP: 116,
  FORT_STUMP2: 117,
  // Frostwarte
  ICE_WALL: 118,
  ICE_WALL2: 119,
  ICE_VEIN: 120,
  ICE_TOP: 121,
  ROCK: 122,
  ROCK2: 123,
  ROCK_TOP: 124,
  SNOW: 125,
  SNOW2: 126,
  SNOW3: 127,
  SNOW_PATH: 128,
  ICE: 129,
  ICE2: 130,
  ICE3: 131,
  ICE_RUNE: 132,
  FROST_FLOOR: 133,
  FROST_FLOOR2: 134,
  ICE_CEIL: 135,
  ICE_PILLAR: 136,
  ICE_PILLAR_TOP: 137,
  STATION: 138,
  STATION_WIN: 139,
  STATION_DOOR: 140,
  STATION_TOP: 141,
  DECK: 142,
  CRATE: 143,
  CRATE_TOP: 144,
  MAST: 145,
  MAST_TOP: 146,
  CRYPT_ICE: 147,
  CRYPT_RUNE: 148,
  CRYPT_FLOOR: 149,
  CRYPT_FLOOR2: 150,
  CRYPT_VAULT: 151,
  ICE_JAMB: 152,
  ICE_ARCH: 153,
  ICE_SILL: 154,
  ICE_LEDGE: 155,
  ICE_STEP: 156,
  SNOW_LOW: 157,
  SNOW_CAP: 158,
  ICE_BLOCK: 159,
  FROZEN_SARC: 160,
  FROZEN_SARCTOP: 161,
  STATION_ROOF: 162,
  ICE_BROOD: 163,
  ICE_BROOD2: 164,
  ICE_FALL: 165,
  ICE_FALL_TOP: 166,
  ICE_STRATA: 167,
  ICE_TOP2: 168,
  STATION_NUM: 169,
  STATION_DARK: 170,
  STATION_VENT: 171,
  BOX_B: 172,
  BOX_B_DOOR: 173,
  BOX_B_TOP: 174,
  BOX_Y: 175,
  BOX_Y_DOOR: 176,
  BOX_Y_TOP: 177,
  BARREL: 178,
  BARREL_TOP: 179,
  SNOW_BANK: 180,
  SNOW4: 181,
  SNOW5: 182,
  TRACK_NS: 183,
  TRACK_EW: 184,
  ICE4: 185,
  ICE5: 186,
  DECK2: 187,
  DECK3: 188,
  FROZEN_MAN: 189,
  TOWER: 190,
  TOWER_RED: 191,
  TOWER_WIN: 192,
  TOWER_DOOR: 193,
  TOWER_LAMP: 194,
  TOWER_CAP: 195,
  CAT_TRACK: 196,
  CAT_FRONT: 197,
  CAT_CAB: 198,
  CRYPT_RELIEF: 199,
  SARC_OPEN: 200,
  BOX_B0: 201,
  BOX_Y0: 202,
  // ---- Die Hölle
  HELL_ROCK: 203,
  HELL_ROCK2: 204,
  HELL_VEIN: 205,
  HELL_FACES: 206,
  HELL_CROWN: 207,
  HELL_BRICK: 208,
  HELL_RELIEF: 209,
  HELL_CHAINS: 210,
  HELL_CELL: 211,
  HELL_FORGE: 212,
  HELL_TRIM: 213,
  HELL_ROOF: 214,
  HELL_PILLAR: 215,
  HELL_PILLAR_TOP: 216,
  HELL_ASH: 217,
  HELL_ASH2: 218,
  HELL_ASH3: 219,
  HELL_BONES: 220,
  HELL_BONES2: 221,
  HELL_SLAB: 222,
  HELL_SLAB2: 223,
  HELL_RUNE: 224,
  HELL_PAVE: 225,
  HELL_PAVE2: 226,
  HELL_TIER: 227,
  HELL_CLIFF: 228,
  HELL_LEDGE: 229,
  HELL_STEP: 230,
  HELL_SPIRE: 231,
  HELL_SPIRE2: 232,
  HELL_SPIRE_TOP: 233,
  HELL_BRAZIER: 234,
  HELL_BRAZIER_TOP: 235,
  HELL_GATE: 236,
  HELL_GATE_TOP: 237,
  HELL_COLUMN: 238,
  HELL_COLUMN_TOP: 239,
  HELL_LOW: 240,
  HELL_SARC: 241,
  HELL_SARCTOP: 242,
  HELL_GATE2: 243,
  // ---- Das Tech-Labor
  LAB_WALL: 244,
  LAB_WALL2: 245,
  LAB_MID: 246,
  LAB_STRIP: 247,
  LAB_TOP: 248,
  LAB_PIPES: 249,
  LAB_WINDOW: 250,
  LAB_SERVER: 251,
  LAB_SERVER2: 252,
  LAB_GEN: 253,
  LAB_GEN2: 254,
  LAB_MONITOR: 255,
  LAB_DOOR: 256,
  LAB_MARK_N: 257,
  LAB_MARK_S: 258,
  LAB_MARK_W: 259,
  LAB_MARK_E: 260,
  LAB_TANK: 261,
  LAB_TANK2: 262,
  LAB_EMITTER: 263,
  LAB_FLOOR: 264,
  LAB_FLOOR2: 265,
  LAB_FLOOR3: 266,
  LAB_CORR: 267,
  LAB_LANE_NS: 268,
  LAB_LANE_EW: 269,
  LAB_HAZARD: 270,
  LAB_GRATE: 271,
  LAB_RUNE: 272,
  LAB_CEIL: 273,
  LAB_CEIL_LAMP: 274,
  LAB_CEIL_VENT: 275,
  LAB_PILLAR: 276,
  LAB_PILLAR_TOP: 277,
  LAB_SOCKET: 278,
  LAB_SOCKET_TOP: 279,
  LAB_BENCH: 280,
  LAB_BENCH_TOP: 281,
  LAB_CORE: 282,
  LAB_CORE2: 283,
  LAB_LINTEL: 284,
  LAB_DOOR2: 285,
  // ---- Die Nebelklamm
  KL_ROCK: 286,
  KL_ROCK2: 287,
  KL_ROCK_MOSS: 288,
  KL_ROCK_WET: 289,
  KL_ROCK_VEIN: 290,
  KL_ROCK_RUNE: 291,
  KL_ROCK_FUNGUS: 292,
  KL_ROCK_TOP: 293,
  KL_GLUTROCK: 294,
  KL_GLUTROCK2: 295,
  KL_GLUTROCK_VEIN: 296,
  KL_GLUTROCK_TOP: 297,
  KL_CAVE_CEIL: 298,
  KL_CAVE_FLOOR: 299,
  KL_CAVE_FLOOR2: 300,
  KL_CAVE_FLOOR3: 301,
  KL_MOSS_FLOOR: 302,
  KL_MOSS_FLOOR2: 303,
  KL_MOSS_FLOOR3: 304,
  KL_SHROOM_FLOOR: 305,
  KL_SHROOM_FLOOR2: 306,
  KL_EARTH: 307,
  KL_EARTH2: 308,
  KL_EARTH_BONES: 309,
  KL_CREN: 310,
  KL_WELL: 311,
  KL_WELL_TOP: 312,
  KL_ARCH_PLAIN: 313,
  KL_DOOR_ARCH: 314,
  KL_MASK: 315,
  KL_MASK_G: 316,
  KL_MOONSTONE: 317,
  KL_MOONSTONE2: 318,
  KL_MENHIR: 319,
  KL_MENHIR2: 320,
  KL_RUNE_V: 321,
  KL_RUNE_G: 322,
  KL_RUNE_L: 323,
  KL_RUNE_A: 324,
  KL_BOULDER: 325,
  KL_BOULDER_TOP: 326,
  KL_ROCK_RUNE2: 327,
  KL_ROCK_VEIN_V: 328,
  /** der Wasserkoloss: 20 Kacheln, vier breit und fünf hoch (Reihe 0 oben) */
  KL_FACE: 329,
  /** der Glutkoloss: ebenso */
  KL_GLUTFACE: 349,
  KL_CREN_G: 369,
  KL_CREN_M: 370,
  KL_CREN_V: 371,
  KL_TOMB: 372,
  KL_TOMB_TOP: 373,
  COUNT: 374,
} as const;

const STONE = ramp('#17131f', '#2a2638', '#423d55', '#5e5975', '#7f7a96', '#a5a1ba');
const STONE_RAMP = STONE;
const DARK = ramp('#120f1a', '#221d2e', '#353046', '#4c4662', '#676080', '#8a83a3');
const DARK_RAMP = DARK;
const SLATE = ramp('#10121a', '#1d222e', '#2e3645', '#424d5e', '#5a677a', '#7a889e');
const SLATE_RAMP = SLATE;
const WOOD = ramp('#150d13', '#2b1a22', '#46282e', '#663c38', '#875846', '#a87a5c');
const MOSS = ramp('#1d3a2a', '#2f6a3a', '#5fa046');
// Glutkrypta: warmer, rußiger Stein und Eisen
const BASALT = ramp('#130b0e', '#23161a', '#392629', '#533b3a', '#725852', '#967a6e');
const BASALT_RAMP = BASALT;
const CINDER = ramp('#0f0a0d', '#1c1417', '#2c2124', '#413234', '#5a4847', '#776460');
const IRON = ramp('#0b0a0f', '#17161e', '#272631', '#3c3b49', '#59586e');
const ASHES = ramp('#4a3d3f', '#6b5a58', '#8d7b74');
// Glut von dunkelrot bis weißgelb – alles leuchtend
const HEAT = ['#7a1408', '#b5270a', '#e2480e', '#ff7a18', '#ffab2e', '#ffdc66', '#fff4b8'].map((c) => emi(c));
const CRUST = ramp('#1c0907', '#2e100a', '#43190e');

// Beinhaus: Gebein, kühler grünlicher Stein, dunkle Bodenplatten
const BONE = ramp('#1b1812', '#3b3528', '#625944', '#8d8266', '#b9ad8b', '#e0d7b8');
const CRYPT = ramp('#0d1312', '#19231f', '#28362f', '#3b4d43', '#536a5c', '#718a79');
const FLAG = ramp('#0b1113', '#141e21', '#1f2d31', '#2e4045', '#41585c', '#5a7478');
const GHOST = emi('#3dffa6');
const GHOST_HI = emi('#d4ffe9');

// Stufenstadt: heller Sandstein im Mondlicht, Fachwerk, nasses Pflaster, Wasser
const TOWN = ramp('#1a1d2b', '#2f3447', '#4a5068', '#697089', '#8d94aa', '#b4bacb');
const TOWN_DARK = ramp('#12141f', '#212534', '#343a4e', '#4b526a', '#666e88', '#8890a8');
const PLASTER = ramp('#3d3c4c', '#5c5a6c', '#7d7a8a', '#9d99a6', '#bab5bd', '#d4cecf');
const SHINGLE = ramp('#0c0e16', '#161a26', '#232938', '#33394d', '#474e66', '#5f6781');
const COB = ramp('#151722', '#262b3a', '#3b4254', '#545d71', '#707a8f', '#929cae');
const WET = ramp('#0a0c12', '#141822', '#1f2531', '#2c3442', '#3d4757', '#536072');
const AQUA = ramp('#0a2230', '#0f3344', '#16485c', '#1f6076', '#2b7d92', '#49a3b4');
const FOAM = emi('#9fe8f2');
const FOAM_HI = emi('#ecffff');
const WINDOW = ['#b8621a', '#f09a2e', '#ffc45a', '#ffe9a8'].map((c) => emi(c));
const CURSED = ramp('#160828', '#27104a', '#3d1870', '#57239a');
const CURSED_GLOW = ['#8a3fe0', '#c45cff', '#f0c8ff'].map((c) => emi(c));

// Sturmfeste: kalter, nasser Granit, Kupfer mit Grünspan, schwefelgelbes Elmsfeuer
const FORT = ramp('#0f1418', '#1e272e', '#323f49', '#4b5b67', '#6a7c89', '#93a4ae');
const FORT_DARK = ramp('#0a0e12', '#151c22', '#232e36', '#35434d', '#4c5d68', '#687b86');
const COPPER = ramp('#1c0e09', '#38190e', '#5c2c14', '#874520', '#b36a30', '#da984e');
const PATINA = ramp('#0e2925', '#184a40', '#28705d', '#429a7d', '#6ec4a2');
const MUD = ramp('#0c0d0e', '#17181a', '#252624', '#36372f', '#4a4a3c', '#63624f');
const GRASS = ramp('#13231c', '#1f3d2a', '#31603a');
const CLOTH = ramp('#170a26', '#2b1247', '#45206e', '#63329a');
const VOLT = emi('#ffe04a');
const VOLT_HI = emi('#fffbd2');
const VOLT_LO = emi('#c98a1c');

// Frostwarte: Schnee im Polarlicht, blaues Gletschereis, dunkler Fels, das Signalrot der Station
const SNOW = ramp('#36476a', '#566d93', '#7c95b8', '#a3bad6', '#c8dbee', '#ecf5ff');
const GLACIER = ramp('#081a30', '#0f2d4c', '#18476f', '#286896', '#4a93bf', '#8ecbe6');
const ICE = ramp('#0a2444', '#103b6a', '#1a5a92', '#3382b8', '#66afd9', '#b4e0f6');
const ROCK = ramp('#0b0d13', '#171b25', '#262c3a', '#394253', '#515c6f', '#707c91');
const HULL = ramp('#1c0909', '#3a100e', '#611a14', '#8c281c', '#b53d28', '#d8623d');
const HULL_RAMP = HULL;
// Frachtcontainer: verblichenes Blau und Postgelb
const CARGO_B = ramp('#07131c', '#0d2738', '#164460', '#22678a', '#3a8fb0', '#62b5cf');
const CARGO_Y = ramp('#1c1405', '#3a2a0a', '#61470f', '#8c6a16', '#b58f22', '#d8b545');
const FUR = ramp('#1a1410', '#3a2c20', '#5c4832', '#80684a');
const FROZEN = ramp('#0b1420', '#16263a', '#243c56', '#375875', '#507896', '#7099b5');
const RIME = emi('#5fe6ff');
const RIME_HI = emi('#e2fdff');
const RIME_LO = emi('#1f8fc9');
const BEACON = emi('#ff3b30');

const CYAN = emi('#4df3ff');
const MAGENTA = emi('#ff3df0');
const VIOLET = emi('#b56bff');
const VIOLET_HI = emi('#e6c8ff');

function bricks(seed: number, R: Col[], bw: number, bh: number, noise = 0.1, cracks = 2): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(TILE, TILE);
  const rows = TILE / bh;
  for (let r = 0; r < rows; r++) {
    const off = r & 1 ? bw >> 1 : 0;
    for (let b = 0; b < TILE / bw; b++) {
      const base = 2 + (rng() < 0.3 ? 1 : 0) - (rng() < 0.25 ? 1 : 0);
      for (let py = 0; py < bh; py++) {
        for (let px = 0; px < bw; px++) {
          const X = (off + b * bw + px) % TILE,
            Y = r * bh + py;
          let i: number;
          if (py === bh - 1 || px === bw - 1) i = 0;
          else {
            i = base;
            if (py === 0 || px === 0) i++;
            else if (py === bh - 2 || px === bw - 2) i--;
            if (rng() < noise) i += rng() < 0.5 ? -1 : 1;
            i = clamp(i, 1, R.length - 1);
          }
          p.set(X, Y, R[i]);
        }
      }
    }
  }
  // Risse: kurze dunkle Zufallspfade
  for (let c = 0; c < cracks; c++) {
    let x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * TILE);
    const n = 4 + Math.floor(rng() * 6);
    for (let i = 0; i < n; i++) {
      p.set((x + TILE) % TILE, (y + TILE) % TILE, R[0]);
      x += rng() < 0.5 ? 1 : rng() < 0.5 ? -1 : 0;
      y += rng() < 0.7 ? 1 : 0;
    }
  }
  return p;
}

function moss(p: Pix, seed: number, amount: number): void {
  const rng = mulberry32(seed);
  for (let i = 0; i < amount; i++) {
    const x = Math.floor(rng() * TILE);
    const y = TILE - 1 - Math.floor(rng() * rng() * 14);
    p.set(x, y, MOSS[Math.floor(rng() * 3)]);
    if (rng() < 0.5) p.set(x + 1, y, MOSS[Math.floor(rng() * 2)]);
  }
}

const RUNES: string[][] = [
  ['..X.X..', '.X.X.X.', 'X..X..X', '...X...', '..XXX..', '.X.X.X.', 'X..X..X', '...X...', '...X...'],
  ['X.....X', '.X...X.', '..X.X..', '...X...', '..X.X..', '.X...X.', 'X..X..X', '...X...', '..XXX..'],
  ['...X...', '..XXX..', '.X.X.X.', 'X..X..X', '...X...', '...X...', '.XXXXX.', '...X...', '..X.X..'],
];

function runeWall(seed: number, glyph: number, col: Col, R: Col[] = STONE, D: Col[] = DARK): Pix {
  const p = bricks(seed, R, 16, 8, 0.1, 1);
  // vertiefte Platte mit leuchtender Glyphe
  p.rect(10, 8, 12, 16, D[0]);
  p.rect(11, 9, 10, 14, D[1]);
  for (let x = 10; x < 22; x++) p.set(x, 24, R[4]);
  for (let y = 8; y < 24; y++) p.set(22, y, R[4]);
  p.stamp(12, 11, RUNES[glyph], { X: col });
  return p;
}

function pillar(top: boolean, STONE: Col[] = STONE_RAMP): Pix {
  const rng = mulberry32(top ? 91 : 90);
  const p = new Pix(TILE, TILE);
  const prof = [1, 2, 3, 4, 4, 3, 2, 1];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let i = prof[x & 7];
      if (x < 2 || x > 29) i -= 1;
      if (rng() < 0.06) i -= 1;
      p.set(x, y, STONE[clamp(i, 0, 5)]);
    }
  }
  const band = (y: number, h: number): void => {
    for (let x = 0; x < TILE; x++) {
      p.set(x, y, STONE[5]);
      for (let j = 1; j < h - 1; j++) p.set(x, y + j, STONE[(x >> 2) & 1 ? 3 : 4]);
      p.set(x, y + h - 1, STONE[0]);
    }
  };
  if (top) {
    band(16, 5); // Kapitell (sichtbar direkt unter dem Gesims)
  } else {
    band(26, 6); // Sockel
    band(12, 3); // Zierring
  }
  return p;
}

function trim(STONE: Col[] = STONE_RAMP, DARK: Col[] = DARK_RAMP, gemA: Col = MAGENTA, gemB: Col = CYAN): Pix {
  // vertikal 16er-periodisch: das Gesims wird immer nur halb hoch gezeigt
  const p = new Pix(TILE, TILE);
  for (let half = 0; half < 2; half++) {
    const o = half * 16;
    for (let x = 0; x < TILE; x++) {
      p.set(x, o, STONE[0]);
      p.set(x, o + 1, STONE[5]);
      p.set(x, o + 2, STONE[4]);
      p.set(x, o + 3, STONE[3]);
      p.set(x, o + 4, STONE[1]);
      for (let y = 5; y <= 10; y++) p.set(x, o + y, DARK[2 - ((x + y) % 7 === 0 ? 1 : 0)]);
      p.set(x, o + 11, STONE[1]);
      p.set(x, o + 12, STONE[4]);
      p.set(x, o + 13, STONE[3]);
      p.set(x, o + 14, STONE[2]);
      p.set(x, o + 15, STONE[0]);
    }
    // leuchtende Rauten und Punkte im Fries
    for (let k = 0; k < 4; k++) {
      const cx = 4 + k * 8;
      const c = k & 1 ? gemB : gemA;
      p.set(cx, o + 6, c);
      p.set(cx - 1, o + 7, c);
      p.set(cx, o + 7, emi('#ffffff'));
      p.set(cx + 1, o + 7, c);
      p.set(cx, o + 8, c);
    }
  }
  return p;
}

function floor(seed: number, mossAmt: number, SLATE: Col[] = SLATE_RAMP, speck: Col[] = MOSS): Pix {
  const p = bricks(seed, SLATE, 16, 16, 0.16, 3);
  const rng = mulberry32(seed * 7 + 1);
  // kleine Kiesel / Abplatzer
  for (let i = 0; i < 10; i++) {
    const x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * TILE);
    p.set(x, y, SLATE[rng() < 0.5 ? 1 : 4]);
  }
  if (mossAmt > 0) {
    for (let i = 0; i < mossAmt; i++) {
      p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), speck[Math.floor(rng() * 2)]);
    }
  }
  return p;
}

function runeFloor(p: Pix = floor(31, 0), SLATE: Col[] = SLATE_RAMP): Pix {
  // eingelassene, leuchtende Raute
  const cx = 15.5,
    cy = 15.5;
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.abs(x - cx) + Math.abs(y - cy);
      if (d > 9.5 && d < 12.5) p.set(x, y, SLATE[0]);
      if (d > 10.2 && d < 11.8) p.set(x, y, VIOLET);
      if (d < 2.2) p.set(x, y, VIOLET_HI);
      else if (d < 3.6) p.set(x, y, SLATE[0]);
    }
  }
  for (const [x, y] of [
    [15, 7],
    [16, 7],
    [15, 24],
    [16, 24],
    [7, 15],
    [7, 16],
    [24, 15],
    [24, 16],
  ]) {
    p.set(x, y, VIOLET);
  }
  return p;
}

function ceiling(): Pix {
  const rng = mulberry32(57);
  const p = new Pix(TILE, TILE);
  for (let pl = 0; pl < 4; pl++) {
    const base = 2 + (pl % 2);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < TILE; x++) {
        let i = base;
        if (y === 0) i++;
        if (y === 7) i = 0;
        else if (rng() < 0.18) i--;
        p.set(x, pl * 8 + y, WOOD[clamp(i, 0, 5)]);
      }
    }
    // Maserung
    for (let g = 0; g < 3; g++) {
      const y = pl * 8 + 2 + Math.floor(rng() * 4);
      const x0 = Math.floor(rng() * TILE),
        len = 5 + Math.floor(rng() * 12);
      for (let x = 0; x < len; x++) p.set((x0 + x) % TILE, y, WOOD[1]);
    }
    // Nägel
    p.set(3 + (pl & 1) * 16, pl * 8 + 3, hex('#8f8aa6'));
    p.set(19 - (pl & 1) * 16 + 8, pl * 8 + 3, hex('#8f8aa6'));
  }
  return p;
}

function altarSide(): Pix {
  const p = bricks(71, DARK, 16, 8, 0.08, 0);
  // sichtbar ist nur die untere Hälfte (der Altar ist 0,5 hoch)
  for (let x = 0; x < TILE; x++) {
    p.set(x, 16, DARK[5]);
    p.set(x, 17, DARK[4]);
    p.set(x, 18, DARK[1]);
    p.set(x, 30, DARK[1]);
    p.set(x, 31, DARK[0]);
  }
  for (let k = 0; k < 2; k++) {
    const x0 = 4 + k * 16;
    p.rect(x0, 20, 9, 9, DARK[0]);
    p.stamp(x0 + 1, 20, RUNES[k + 1].slice(0, 9), { X: VIOLET });
  }
  return p;
}

function altarTop(): Pix {
  const p = bricks(72, DARK, 16, 16, 0.1, 1);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.max(Math.abs(x - 15.5), Math.abs(y - 15.5));
      if (d > 11 && d < 14) p.set(x, y, DARK[0]);
      if (d > 12 && d < 13) p.set(x, y, VIOLET);
    }
  }
  return p;
}

function lowWall(STONE: Col[] = STONE_RAMP, seed = 81): Pix {
  const p = bricks(seed, STONE, 16, 8, 0.12, 3);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, STONE[5]);
    p.set(x, 1, STONE[4]);
    p.set(x, 2, STONE[4]);
    p.set(x, 3, x % 16 === 15 ? STONE[1] : STONE[3]);
    p.set(x, 4, STONE[0]);
  }
  moss(p, seed + 1, 26);
  return p;
}

function bigPillar(upper: boolean, DARK: Col[] = DARK_RAMP, band: Col = emi('#ff9a2e'), mossy = true): Pix {
  const p = bricks(upper ? 96 : 95, DARK, 16, 16, 0.1, 2);
  for (let x = 0; x < TILE; x++) {
    if (upper) {
      // umlaufendes Leuchtband
      p.set(x, 13, DARK[0]);
      p.set(x, 14, x % 4 === 3 ? DARK[1] : band);
      p.set(x, 15, DARK[0]);
    } else {
      p.set(x, 24, DARK[5]);
      for (let y = 25; y < 31; y++) p.set(x, y, DARK[(x >> 3) & 1 ? 3 : 4]);
      p.set(x, 31, DARK[0]);
    }
  }
  if (!upper && mossy) moss(p, 97, 14);
  return p;
}

// ---------------------------------------------------------------- Glutkrypta

/** Kachelbares Wertrauschen: Zufallsgitter mit Periode perX x perY, weich interpoliert. u,v in Kacheln. */
function tileNoise(seed: number, perX: number, perY: number): (u: number, v: number) => number {
  const rng = mulberry32(seed);
  const g = new Float32Array(perX * perY);
  for (let i = 0; i < g.length; i++) g[i] = rng();
  const ease = (t: number): number => t * t * (3 - 2 * t);
  return (u, v) => {
    const fx = (((u % 1) + 1) % 1) * perX,
      fy = (((v % 1) + 1) % 1) * perY;
    const x0 = Math.floor(fx) % perX,
      y0 = Math.floor(fy) % perY;
    const x1 = (x0 + 1) % perX,
      y1 = (y0 + 1) % perY;
    const tx = ease(fx - Math.floor(fx)),
      ty = ease(fy - Math.floor(fy));
    const a = g[y0 * perX + x0],
      b = g[y0 * perX + x1],
      c = g[y1 * perX + x0],
      d = g[y1 * perX + x1];
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
}

/** Ruß und Asche, die sich am Wandfuß sammeln. */
function soot(p: Pix, seed: number, amount: number): void {
  const rng = mulberry32(seed);
  for (let i = 0; i < amount; i++) {
    const x = Math.floor(rng() * TILE);
    const y = TILE - 1 - Math.floor(rng() * rng() * 12);
    p.set(x, y, rng() < 0.75 ? BASALT[0] : ASHES[0]);
    if (rng() < 0.4) p.set(x + 1, y, BASALT[1]);
  }
}

/** Mauerwerk mit einem glühenden Riss. */
function basaltCrack(seed: number): Pix {
  const p = bricks(seed, BASALT, 16, 8, 0.1, 1);
  const rng = mulberry32(seed * 3 + 7);
  let x = 10 + Math.floor(rng() * 12);
  const y0 = 3 + Math.floor(rng() * 6),
    y1 = 26 + Math.floor(rng() * 5);
  for (let y = y0; y <= y1; y++) {
    // zur Mitte hin breiter und heißer
    const k = 1 - Math.abs((y - y0) / (y1 - y0) - 0.55) * 1.8;
    p.set(x - 1, y, BASALT[0]);
    p.set(x + 1, y, BASALT[0]);
    p.set(x, y, k > 0.55 ? HEAT[4] : k > 0.2 ? HEAT[2] : HEAT[0]);
    if (k > 0.6 && rng() < 0.6) {
      const side = rng() < 0.5 ? -1 : 1;
      p.set(x + side, y, HEAT[1]);
      p.set(x + side * 2, y, BASALT[0]);
    }
    const r = rng();
    if (r < 0.3) x--;
    else if (r < 0.6) x++;
    x = clamp(x, 4, 27);
  }
  soot(p, seed + 1, 12);
  return p;
}

function ashFloor(seed: number, ash: number, sparks: number): Pix {
  const p = floor(seed, ash, CINDER, ASHES);
  const rng = mulberry32(seed * 5 + 3);
  // Glutreste in den Fugen
  for (let i = 0; i < sparks; i++) {
    const x = rng() < 0.5 ? 15 : Math.floor(rng() * TILE);
    const y = x === 15 ? Math.floor(rng() * TILE) : rng() < 0.5 ? 15 : 31;
    p.set(x, y, rng() < 0.3 ? HEAT[2] : HEAT[0]);
  }
  return p;
}

/** Deckengewölbe: Steinplatten mit Kreuzrippen, die sich in jeder Zellenmitte treffen. */
function vault(slab: Col[] = CINDER, rib: Col[] = BASALT, seed = 57): Pix {
  const p = bricks(seed, slab, 16, 16, 0.12, 2);
  for (let i = 0; i < TILE; i++) {
    for (const x of [i, TILE - 1 - i]) {
      p.set(x, i, rib[4]);
      p.set(x + 1, i, rib[2]);
      p.set(x - 1, i, slab[0]);
    }
  }
  // Schlussstein
  p.disc(16, 16, 3.4, 3.4, rib[1]);
  p.disc(16, 16, 2.4, 2.4, rib[4]);
  p.disc(15.6, 15.6, 1.2, 1.2, rib[5]);
  return p;
}

/** Glut: dunkle Krustenplatten, dazwischen glühende Adern. In beide Richtungen kachelbar. */
function lava(): Pix {
  const p = new Pix(TILE, TILE);
  const n1 = tileNoise(301, 4, 4),
    n2 = tileNoise(302, 8, 8),
    w1 = tileNoise(303, 3, 3),
    w2 = tileNoise(304, 3, 3),
    grain = tileNoise(305, 16, 16);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      // verzerrtes Rauschen; wo es durch die Mitte läuft, liegt eine Ader
      const wu = u + (w1(u, v) - 0.5) * 0.4,
        wv = v + (w2(u, v) - 0.5) * 0.4;
      const n = n1(wu, wv) * 0.65 + n2(wu, wv) * 0.35;
      const vein = 0.96 - Math.abs(n - 0.5) * 8.2 + (grain(u, v) - 0.5) * 0.24;
      let c: Col;
      if (vein > 0.86) c = HEAT[6];
      else if (vein > 0.7) c = HEAT[5];
      else if (vein > 0.52) c = HEAT[4];
      else if (vein > 0.34) c = HEAT[3];
      else if (vein > 0.16) c = HEAT[2];
      else if (vein > -0.02) c = HEAT[1];
      else if (vein > -0.2) c = HEAT[0];
      else c = CRUST[vein > -0.5 ? 2 : grain(v, u) > 0.5 ? 1 : 0];
      p.set(x, y, c);
    }
  }
  return p;
}

/** Glutfall: senkrechte Strähnen, nach oben und unten kachelbar (die Textur läuft im Shader). */
function lavaFall(): Pix {
  const p = new Pix(TILE, TILE);
  const streak = tileNoise(311, 8, 2),
    fine = tileNoise(312, 16, 4),
    blob = tileNoise(313, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      let n = streak(u, v) * 0.6 + fine(u, v) * 0.25 + blob(u, v) * 0.3;
      // zu den Seiten hin kühler, damit der Fall wie eine runde Säule wirkt
      n -= Math.pow(Math.abs(u - 0.5) * 2, 3) * 0.12;
      p.set(x, y, HEAT[clamp(Math.floor(n * 6.5), 1, 6)]);
    }
  }
  return p;
}

/** Rand der Glutrinne: sichtbar sind nur die obersten 8 Zeilen (die Glut liegt 0,25 tief). */
function lavaRim(): Pix {
  const rng = mulberry32(321);
  const p = new Pix(TILE, TILE);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, BASALT[x % 16 === 15 ? 2 : 5]); // Kante des Bodens
    p.set(x, 1, BASALT[3]);
    p.set(x, 2, BASALT[rng() < 0.3 ? 1 : 2]);
    p.set(x, 3, rng() < 0.35 ? HEAT[0] : BASALT[1]);
    p.set(x, 4, rng() < 0.75 ? HEAT[0] : BASALT[0]);
    p.set(x, 5, rng() < 0.3 ? HEAT[2] : HEAT[1]);
    p.set(x, 6, rng() < 0.3 ? HEAT[3] : HEAT[2]);
    for (let y = 7; y < TILE; y++) p.set(x, y, HEAT[rng() < 0.3 ? 4 : 3]);
  }
  return p;
}

/** Öffnung, aus der der Glutfall strömt. Sichtbar ist die untere Hälfte (das Gewölbe ist 2,5 hoch). */
function fallMouth(): Pix {
  const p = bricks(331, BASALT, 16, 8, 0.1, 1);
  const fall = lavaFall();
  for (let x = 0; x < TILE; x++) {
    // Sturz über der Öffnung
    p.set(x, 16, BASALT[5]);
    p.set(x, 17, BASALT[4]);
    p.set(x, 18, BASALT[3]);
    p.set(x, 19, BASALT[1]);
    for (let y = 20; y < TILE; y++) {
      // Bogen: an den Seiten setzt die Glut tiefer an
      const edge = Math.abs(x - 15.5);
      const top = 20 + Math.max(0, edge - 9) * 1.4;
      if (y < top) p.set(x, y, BASALT[0]);
      else if (y < top + 1.5) p.set(x, y, HEAT[6]);
      else {
        const i = (y * TILE + x) * 4;
        p.d[i] = fall.d[i];
        p.d[i + 1] = fall.d[i + 1];
        p.d[i + 2] = fall.d[i + 2];
        p.d[i + 3] = fall.d[i + 3];
      }
    }
  }
  return p;
}

/** Steg: Eisenrost, durch dessen Löcher die Glut heraufscheint. */
function grate(): Pix {
  const p = new Pix(TILE, TILE);
  const n = tileNoise(341, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const hole = x % 4 >= 1 && x % 4 <= 2 && y % 4 >= 1 && y % 4 <= 2;
      if (hole) {
        const h = n((x + 0.5) / TILE, (y + 0.5) / TILE);
        p.set(x, y, h > 0.62 ? HEAT[2] : h > 0.4 ? HEAT[1] : HEAT[0]);
      } else {
        p.set(x, y, x % 4 === 0 && y % 4 === 0 ? IRON[4] : x % 4 === 3 || y % 4 === 3 ? IRON[1] : IRON[3]);
      }
    }
  }
  // schwere Träger am Rand und in der Mitte, mit Nieten
  for (let i = 0; i < TILE; i++) {
    for (const k of [0, 15, 16, 31]) {
      const c = k === 0 || k === 16 ? IRON[4] : IRON[1];
      p.set(i, k, c);
      p.set(k, i, c);
    }
    for (const k of [1, 14, 17, 30]) {
      p.set(i, k, IRON[2]);
      p.set(k, i, IRON[2]);
    }
  }
  for (const a of [1, 14, 17, 30]) for (const b of [1, 14, 17, 30]) p.set(a, b, IRON[4]);
  return p;
}

/** Sarkophag von der Seite – sichtbar ist die untere Hälfte (er ist 0,5 hoch). */
function sarcSide(BASALT: Col[] = BASALT_RAMP, glyph: Col = CYAN, seed = 351): Pix {
  const p = bricks(seed, BASALT, 32, 16, 0.08, 1);
  for (let x = 0; x < TILE; x++) {
    // überstehender Deckel
    p.set(x, 16, BASALT[5]);
    p.set(x, 17, BASALT[4]);
    p.set(x, 18, BASALT[4]);
    p.set(x, 19, BASALT[0]);
    for (let y = 20; y < 30; y++) p.set(x, y, BASALT[x % 16 === 0 ? 1 : 3]);
    p.set(x, 30, BASALT[1]);
    p.set(x, 31, BASALT[0]);
  }
  for (let k = 0; k < 2; k++) {
    // vertieftes Feld mit kalt leuchtender Rune
    const x0 = 3 + k * 16;
    p.rect(x0, 21, 10, 8, BASALT[1]);
    p.rect(x0 + 1, 22, 8, 6, BASALT[0]);
    p.stamp(x0 + 2, 22, ['.X..X.', 'X.XX.X', '..XX..', 'X.XX.X', '.X..X.', '..XX..'], { X: glyph });
  }
  return p;
}

/** Deckplatte des Sarkophags mit erhabenem Kreuz. */
function sarcTop(BASALT: Col[] = BASALT_RAMP, gem: Col = CYAN, seed = 352): Pix {
  const p = bricks(seed, BASALT, 32, 32, 0.1, 2);
  for (let i = 0; i < TILE; i++) {
    for (const k of [0, 31]) {
      p.set(i, k, BASALT[1]);
      p.set(k, i, BASALT[1]);
    }
    for (const k of [1, 30]) {
      p.set(i, k, BASALT[5]);
      p.set(k, i, BASALT[5]);
    }
    for (const k of [3, 28]) {
      if (i < 3 || i > 28) continue;
      p.set(i, k, BASALT[1]);
      p.set(k, i, BASALT[1]);
    }
  }
  // Kreuz als Relief: helle Oberseite, dunkle Schattenkante
  p.rect(14, 6, 5, 21, BASALT[0]);
  p.rect(8, 11, 17, 5, BASALT[0]);
  p.rect(13, 5, 5, 21, BASALT[4]);
  p.rect(7, 10, 17, 5, BASALT[4]);
  p.rect(13, 5, 4, 1, BASALT[5]);
  p.rect(7, 10, 16, 1, BASALT[5]);
  p.rect(14, 11, 3, 3, gem);
  p.set(15, 12, emi('#ffffff'));
  return p;
}

// ---------------------------------------------------------------- Beinhaus

/** Ein Schädel von vorn, 7x7 Pixel. */
const SKULL = ['.AABBB.', 'AABBBBC', 'AooBooC', 'BooBooC', 'BBBoBCC', '.BCBCB.', '.CoCoC.'];

/** Schädelwand: versetzt gestapelte Schädel. `lit`: aus einigen Augenhöhlen glimmt es. */
function skullWall(seed: number, lit: boolean): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, BONE[rng() < 0.2 ? 1 : 0]);
  for (let r = 0; r < 4; r++) {
    for (let k = 0; k < 4; k++) {
      const x0 = (k * 8 + (r & 1 ? 4 : 0)) % TILE,
        y0 = r * 8;
      // manche sind älter und dunkler
      const o = rng() < 0.3 ? 1 : 0;
      const glow = lit && rng() < 0.28;
      const pal: Record<string, Col> = { A: BONE[5 - o], B: BONE[4 - o], C: BONE[2], o: glow ? GHOST : BONE[0] };
      for (let j = 0; j < 7; j++) {
        for (let i = 0; i < 7; i++) {
          const c = pal[SKULL[j][i]];
          if (c !== undefined) p.set((x0 + i) % TILE, y0 + j, c);
        }
      }
      if (glow) {
        p.set((x0 + 1) % TILE, y0 + 2, GHOST_HI);
        p.set((x0 + 4) % TILE, y0 + 2, GHOST_HI);
      }
    }
  }
  return p;
}

/** Gestapelte Langknochen: abwechselnd liegende Schäfte und eine Reihe Gelenkköpfe von vorn. */
function boneWall(seed: number): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, BONE[rng() < 0.15 ? 1 : 0]);
  for (let r = 0; r < 8; r++) {
    const y0 = r * 4;
    if (r & 1) {
      // Gelenkköpfe
      for (let k = 0; k < 8; k++) {
        const x0 = k * 4 + (r & 2 ? 2 : 0);
        const o = rng() < 0.3 ? 1 : 0;
        p.set((x0 + 1) % TILE, y0, BONE[5 - o]);
        p.set((x0 + 2) % TILE, y0, BONE[4 - o]);
        p.set(x0 % TILE, y0 + 1, BONE[5 - o]);
        p.set((x0 + 1) % TILE, y0 + 1, rng() < 0.5 ? BONE[2] : BONE[3]);
        p.set((x0 + 2) % TILE, y0 + 1, BONE[3 - o]);
        p.set(x0 % TILE, y0 + 2, BONE[3]);
        p.set((x0 + 1) % TILE, y0 + 2, BONE[3 - o]);
        p.set((x0 + 2) % TILE, y0 + 2, BONE[2]);
      }
    } else {
      // zwei liegende Knochen je Reihe, mit verdickten Enden
      for (let k = 0; k < 2; k++) {
        const x0 = k * 16 + (r & 2 ? 8 : 0);
        const o = rng() < 0.35 ? 1 : 0;
        for (let i = 0; i < 15; i++) {
          const end = i < 3 || i > 11;
          const X = (x0 + i) % TILE;
          if (end) p.set(X, y0, BONE[5 - o]);
          p.set(X, y0 + 1, BONE[(end ? 4 : 5) - o]);
          p.set(X, y0 + 2, BONE[end ? 3 : 2]);
          if (end && i !== 2 && i !== 12) p.set(X, y0 + 3, BONE[2]);
        }
        p.set((x0 + 1) % TILE, y0 + 1, BONE[2]);
        p.set((x0 + 13) % TILE, y0 + 1, BONE[2]);
      }
    }
  }
  return p;
}

/** Türpfosten: Quader mit der Führungsnut, in der das Fallgitter läuft. */
function jamb(): Pix {
  const p = bricks(441, CRYPT, 32, 16, 0.08, 1);
  for (let y = 0; y < TILE; y++) {
    p.set(13, y, CRYPT[5]);
    p.set(14, y, CRYPT[1]);
    p.set(15, y, CRYPT[0]);
    p.set(16, y, CRYPT[0]);
    p.set(17, y, CRYPT[1]);
    p.set(18, y, CRYPT[4]);
    // Eisenbeschlag
    if (y % 8 === 3) for (const x of [12, 19]) p.set(x, y, IRON[4]);
  }
  return p;
}

/**
 * Sturz über einem Fallgitter, zwei Zellen breit: oben Quader, unten ein Fries mit einem großen
 * Schädel als Schlussstein. Unter dem Gewölbe ist nur die untere Hälfte zu sehen. Seine
 * Augenhöhlen bleiben dunkel – das Spiel lässt sie je nach Zustand des Gitters glühen.
 */
function arch(): [Pix, Pix] {
  const W = TILE * 2;
  const p = new Pix(W, TILE);
  const top = bricks(451, CRYPT, 32, 16, 0.08, 2);
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < 16; y++) {
      const i = (y * TILE + (x % TILE)) * 4,
        o = (y * W + x) * 4;
      for (let k = 0; k < 4; k++) p.d[o + k] = top.d[i + k];
    }
    // Fries: Wulst, vertieftes Band mit Gelenkköpfen, Wulst
    p.set(x, 16, CRYPT[0]);
    p.set(x, 17, BONE[5]);
    p.set(x, 18, BONE[3]);
    p.set(x, 19, CRYPT[0]);
    for (let y = 20; y <= 27; y++) p.set(x, y, CRYPT[(x + y) % 9 === 0 ? 1 : 2]);
    p.set(x, 28, CRYPT[0]);
    p.set(x, 29, BONE[4]);
    p.set(x, 30, BONE[2]);
    p.set(x, 31, CRYPT[0]);
  }
  for (let k = 0; k < 8; k++) {
    const x = 4 + k * 8;
    if (Math.abs(x - 32) < 14) continue;
    p.rect(x - 1, 23, 3, 3, BONE[2]);
    p.rect(x - 1, 23, 2, 2, BONE[4]);
  }
  // Schlussstein-Schädel über der Fuge
  p.ball(32, 22.5, 10.5, 6, BONE.slice(1), 0.6);
  p.rect(26, 27, 12, 4, BONE[3]);
  for (let x = 26; x < 38; x++) {
    p.set(x, 27, BONE[4]);
    p.set(x, 30, BONE[1]);
    if (x % 2 === 1) for (let y = 28; y < 30; y++) p.set(x, y, BONE[0]);
  }
  p.set(25, 27, BONE[2]);
  p.set(38, 27, BONE[2]);
  // Augenhöhlen und Nase
  p.rect(26, 20, 4, 5, BONE[0]);
  p.rect(34, 20, 4, 5, BONE[0]);
  p.rect(25, 21, 1, 3, BONE[0]);
  p.rect(38, 21, 1, 3, BONE[0]);
  p.rect(31, 24, 2, 3, BONE[0]);
  p.set(30, 26, BONE[0]);
  p.set(33, 26, BONE[0]);
  const half = (x0: number): Pix => {
    const h = new Pix(TILE, TILE);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const i = (y * W + x0 + x) * 4,
          o = (y * TILE + x) * 4;
        for (let k = 0; k < 4; k++) h.d[o + k] = p.d[i + k];
      }
    }
    return h;
  };
  return [half(0), half(TILE)];
}

/** Schwelle unter einem Fallgitter: Bodenplatte mit der Eisenschiene, auf der es aufsetzt. */
function sill(across: boolean): Pix {
  const p = floor(461, 0, FLAG, [BONE[3], BONE[4]]);
  for (let i = 0; i < TILE; i++) {
    const put = (k: number, c: Col): void => (across ? p.set(i, k, c) : p.set(k, i, c));
    put(13, IRON[4]);
    put(14, IRON[2]);
    put(15, IRON[0]);
    put(16, IRON[0]);
    put(17, IRON[2]);
    put(18, IRON[3]);
    // Löcher für die Dornen
    if (i % 8 === 3 || i % 8 === 4) {
      put(15, CRYPT[0]);
      put(16, CRYPT[0]);
    } else if (i % 8 === 7) put(14, IRON[4]);
  }
  return p;
}

// ---------------------------------------------------------------- Stufenstadt

/** Fachwerk: Putzfelder zwischen dunklen Balken. win: 0 = Strebe, 1 = erleuchtetes Fenster, 2 = Fensterladen. */
function fachwerk(seed: number, win: number): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let i = 3 + (rng() < 0.12 ? 1 : 0) - (rng() < 0.14 ? 1 : 0);
      // Putz dunkelt zum Balken darunter hin nach
      if (y > 26) i--;
      p.set(x, y, PLASTER[clamp(i, 1, 5)]);
    }
  }
  const beamH = (y: number, h: number): void => {
    for (let x = 0; x < TILE; x++) {
      for (let j = 0; j < h; j++) p.set(x, y + j, WOOD[j === 0 ? 3 : j === h - 1 ? 0 : rng() < 0.2 ? 1 : 2]);
    }
  };
  const beamV = (x: number, w: number, y0 = 0, y1 = TILE): void => {
    for (let y = y0; y < y1; y++) {
      for (let j = 0; j < w; j++) p.set(x + j, y, WOOD[j === 0 ? 3 : j === w - 1 ? 0 : rng() < 0.2 ? 1 : 2]);
    }
  };
  if (win === 0) {
    // Streben: ein liegendes Kreuz im linken Feld, eine Schräge im rechten
    for (let k = 0; k < 13; k++) {
      const y = 4 + Math.round((k * 24) / 12);
      for (let j = 0; j < 2; j++) {
        p.set(3 + k, y + j, WOOD[2 - j]);
        p.set(15 - k, y + j, WOOD[2 - j]);
        p.set(19 + k, 28 - Math.round((k * 24) / 12) + j, WOOD[2 - j]);
      }
    }
    beamV(16, 3);
  } else {
    // Fenster mit Rahmen, Kreuz und Bank
    const x0 = 9,
      y0 = 7,
      w = 14,
      h = 16;
    p.rect(x0 - 1, y0 - 1, w + 2, h + 2, WOOD[1]);
    if (win === 1) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          // das Licht sitzt unten in der Stube: oben dunkler, dazu der Schatten eines Vorhangs
          const k = y / h + (rng() - 0.5) * 0.25 - (x < 3 || x > w - 4 ? 0.3 : 0);
          p.set(x0 + x, y0 + y, WINDOW[clamp(Math.floor(k * 3.6) + 1, 0, 3)]);
        }
      }
      for (let y = 0; y < h; y++) p.set(x0 + 6, y0 + y, WOOD[0]), p.set(x0 + 7, y0 + y, WOOD[1]);
      for (let x = 0; x < w; x++) p.set(x0 + x, y0 + 7, WOOD[0]);
    } else {
      // geschlossene Läden: Bretter mit Querriegeln
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) p.set(x0 + x, y0 + y, x === 6 || x === 7 ? WOOD[0] : WOOD[x % 3 === 0 ? 2 : 3]);
      }
      for (const y of [3, 12]) for (let x = 0; x < w; x++) if (x !== 6 && x !== 7) p.set(x0 + x, y0 + y, WOOD[4]), p.set(x0 + x, y0 + y + 1, WOOD[1]);
    }
    for (let x = x0 - 2; x < x0 + w + 2; x++) {
      p.set(x, y0 + h + 1, WOOD[4]);
      p.set(x, y0 + h + 2, WOOD[1]);
    }
  }
  beamV(0, 3);
  beamH(0, 3);
  return p;
}

/** Dachkante: Traufe mit Rinne, darüber Schindeln. */
function roof(): Pix {
  const rng = mulberry32(511);
  const p = new Pix(TILE, TILE);
  for (let row = 0; row < 5; row++) {
    const off = row & 1 ? 4 : 0;
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < TILE; x++) {
        const k = (x + off) % 8;
        let i = 2 + (((x + off) >> 3) + row) % 2;
        if (y === 0) i += 1;
        if (y === 4) i = k === 0 || k === 7 ? 0 : 1;
        else if (k === 7) i = 0;
        else if (rng() < 0.12) i--;
        p.set(x, row * 5 + y, SHINGLE[clamp(i, 0, 5)]);
      }
    }
  }
  for (let x = 0; x < TILE; x++) {
    // Rinne, Stirnbrett, Schatten unter dem Überstand
    p.set(x, 25, SHINGLE[5]);
    p.set(x, 26, SHINGLE[3]);
    p.set(x, 27, WOOD[x % 8 === 0 ? 1 : 3]);
    p.set(x, 28, WOOD[2]);
    p.set(x, 29, WOOD[0]);
    p.set(x, 30, PLASTER[1]);
    p.set(x, 31, PLASTER[2]);
  }
  return p;
}

/** Mauerwerk mit einer Bohlentür im Rundbogen. */
function door(): Pix {
  const p = bricks(521, TOWN, 16, 8, 0.1, 1);
  for (let y = 5; y < TILE; y++) {
    for (let x = 7; x < 25; x++) {
      // Rundbogen: oben schmaler
      const dy = Math.max(0, 14 - y);
      const half = Math.sqrt(Math.max(0, 81 - dy * dy));
      const d = Math.abs(x - 15.5);
      if (d > half) continue;
      if (d > half - 1.6 || y < 6) p.set(x, y, TOWN[d > half - 0.8 ? 5 : 1]);
      else {
        const plank = (x - 8) % 4;
        p.set(x, y, WOOD[plank === 3 ? 0 : plank === 0 ? 3 : 2]);
      }
    }
  }
  for (const y of [13, 24]) {
    for (let x = 9; x < 23; x++) {
      p.set(x, y, IRON[4]);
      p.set(x, y + 1, IRON[1]);
    }
  }
  // Ring und Schwelle
  p.set(20, 19, IRON[4]);
  p.set(21, 19, IRON[4]);
  p.set(20, 20, IRON[2]);
  for (let x = 6; x < 26; x++) p.set(x, 31, TOWN[1]);
  return p;
}

/** Kopfsteinpflaster: runde Steine in versetzten Reihen, in beide Richtungen kachelbar. */
function cobble(seed: number, R: Col[], n: number, mossAmt: number, wet = 0): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(TILE, TILE);
  const cs = TILE / n;
  const pts: number[][] = [];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      pts.push([(i + (j & 1 ? 0.5 : 0) + 0.5 + (rng() - 0.5) * 0.35) * cs, (j + 0.5 + (rng() - 0.5) * 0.35) * cs, rng()]);
    }
  }
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let d1 = 1e9,
        d2 = 1e9,
        best = pts[0];
      for (const q of pts) {
        // über den Kachelrand hinweg
        let dx = Math.abs(x + 0.5 - q[0]),
          dy = Math.abs(y + 0.5 - q[1]);
        if (dx > TILE / 2) dx = TILE - dx;
        if (dy > TILE / 2) dy = TILE - dy;
        const d = Math.hypot(dx, dy * 1.12);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          best = q;
        } else if (d < d2) d2 = d;
      }
      let i: number;
      if (d2 - d1 < 1.15) i = 0;
      else {
        i = 2 + Math.floor(best[2] * 2.2);
        // Licht von oben links: der Stein ist gewölbt
        let sx = x + 0.5 - best[0],
          sy = y + 0.5 - best[1];
        if (sx > TILE / 2) sx -= TILE;
        if (sx < -TILE / 2) sx += TILE;
        if (sy > TILE / 2) sy -= TILE;
        if (sy < -TILE / 2) sy += TILE;
        const k = -(sx + sy) / cs;
        if (k > 0.28) i++;
        else if (k < -0.3) i--;
        if (rng() < 0.08) i--;
      }
      p.set(x, y, R[clamp(i, 0, R.length - 1)]);
    }
  }
  for (let k = 0; k < mossAmt; k++) p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), MOSS[Math.floor(rng() * 2)]);
  // Nässe: einzelne Steine glänzen
  for (let k = 0; k < wet; k++) {
    const q = pts[Math.floor(rng() * pts.length)];
    p.set(Math.floor(q[0] - 1 + TILE) % TILE, Math.floor(q[1] - 1 + TILE) % TILE, R[R.length - 1]);
    p.set(Math.floor(q[0] + TILE) % TILE, Math.floor(q[1] - 1 + TILE) % TILE, R[R.length - 2]);
  }
  return p;
}

/** Feuchte Gassenmauer: dunkler Backstein, Moos am Fuß, Rinnsale von oben. */
function alleyWall(): Pix {
  const p = bricks(551, WET, 16, 8, 0.12, 3);
  const rng = mulberry32(552);
  for (let k = 0; k < 4; k++) {
    let x = Math.floor(rng() * TILE);
    const len = 8 + Math.floor(rng() * 16);
    for (let y = 0; y < len; y++) {
      p.set(x, y, WET[0]);
      if (rng() < 0.2) x = clamp(x + (rng() < 0.5 ? -1 : 1), 0, TILE - 1);
    }
  }
  moss(p, 553, 30);
  return p;
}

/** Tritt einer Treppe: Platten im Stufenraster, damit jede Stufe ihre eigene Reihe zeigt. */
function step(): Pix {
  const rng = mulberry32(561);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 7,
        ly = y & 7;
      let i = 3 + ((((x >> 3) * 5 + (y >> 3) * 3) % 3) === 0 ? 1 : 0);
      if (lx === 7 || ly === 7) i = 1;
      else if (lx === 0 || ly === 0) i++;
      else if (rng() < 0.12) i--;
      p.set(x, y, TOWN[clamp(i, 0, 5)]);
    }
  }
  return p;
}

/**
 * Stirnseite von Stufen, Kanten und Terrassen: oben die helle Trittkante (an einer Stufe sieht man
 * nur diese vier Zeilen), darunter Quader.
 */
function ledge(): Pix {
  const p = bricks(571, TOWN_DARK, 16, 8, 0.1, 2);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, TOWN[5]);
    p.set(x, 1, TOWN[x % 8 === 7 ? 2 : 4]);
    p.set(x, 2, TOWN[x % 8 === 7 ? 2 : 3]);
    p.set(x, 3, TOWN[0]);
  }
  moss(p, 572, 16);
  return p;
}

/** Ufer vom Wasser aus: Kante, nasser Stein, Moos, Schaum an der Wasserlinie (sichtbar sind die obersten Zeilen). */
function waterRim(): Pix {
  const rng = mulberry32(581);
  const p = new Pix(TILE, TILE);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, TOWN[x % 16 === 15 ? 2 : 5]);
    p.set(x, 1, TOWN[3]);
    p.set(x, 2, rng() < 0.3 ? MOSS[1] : TOWN[2]);
    p.set(x, 3, rng() < 0.5 ? MOSS[0] : WET[2]);
    p.set(x, 4, rng() < 0.3 ? MOSS[0] : WET[1]);
    p.set(x, 5, rng() < 0.4 ? FOAM : AQUA[3]);
    for (let y = 6; y < TILE; y++) p.set(x, y, AQUA[rng() < 0.3 ? 2 : 1]);
  }
  return p;
}

/** Wasser: dunkle Fläche mit hellen Wellenkämmen quer zur Strömung; einzelne Glanzlichter leuchten. */
function water(seed: number, R: Col[], glint: Col[], crest: number): Pix {
  const p = new Pix(TILE, TILE);
  const n1 = tileNoise(seed, 4, 8),
    n2 = tileNoise(seed + 1, 8, 16),
    wob = tileNoise(seed + 2, 4, 4),
    grain = tileNoise(seed + 3, 16, 16);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const wv = v + (wob(u, v) - 0.5) * 0.22;
      const n = n1(u, wv) * 0.6 + n2(u, wv) * 0.4;
      // wo das Rauschen durch die Mitte läuft, liegt ein Wellenkamm
      const k = 1 - Math.abs(n - 0.5) * 7.5 + (grain(u, v) - 0.5) * 0.3;
      let c: Col;
      if (k > crest + 0.16) c = glint[glint.length - 1];
      else if (k > crest) c = glint[0];
      else if (k > 0.55) c = R[R.length - 1];
      else if (k > 0.2) c = R[R.length - 2];
      else if (k > -0.3) c = R[R.length - 3];
      else c = R[grain(v, u) > 0.55 ? R.length - 4 : Math.max(0, R.length - 5)];
      p.set(x, y, c);
    }
  }
  return p;
}

/** Wasserfall: senkrechte Strähnen, dazwischen leuchtende Gischt. Läuft im Shader nach unten. */
function waterFall(): Pix {
  const p = new Pix(TILE, TILE);
  const streak = tileNoise(601, 8, 2),
    fine = tileNoise(602, 16, 4),
    blob = tileNoise(603, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const n = streak(u, v) * 0.6 + fine(u, v) * 0.3 + blob(u, v) * 0.25;
      const i = Math.floor(n * 7.2);
      p.set(x, y, i >= 6 ? FOAM_HI : i === 5 ? FOAM : AQUA[clamp(i + 1, 2, 5)]);
    }
  }
  return p;
}

/** Wasserspeier: die Öffnung in der Mauer, aus der der Fall stürzt. */
function waterMouth(): Pix {
  const p = bricks(611, TOWN, 32, 16, 0.08, 2);
  const fall = waterFall();
  for (let x = 0; x < TILE; x++) {
    for (let y = 9; y < TILE; y++) {
      const edge = Math.abs(x - 15.5);
      const top = 12 + Math.max(0, edge - 8) * 1.3;
      if (y < top - 3) continue;
      if (y < top - 2) p.set(x, y, TOWN[5]);
      else if (y < top) p.set(x, y, TOWN[1]);
      else if (y < top + 1.5) p.set(x, y, FOAM_HI);
      else {
        const i = (y * TILE + x) * 4;
        for (let k = 0; k < 4; k++) p.d[i + k] = fall.d[i + k];
      }
    }
  }
  return p;
}

/** Brücke: Bohlen quer zum Weg, mit Eisenbändern an den Rändern. */
function bridge(): Pix {
  const rng = mulberry32(621);
  const p = new Pix(TILE, TILE);
  for (let x = 0; x < TILE; x++) {
    const lx = x & 7;
    const tone = 3 + (((x >> 3) * 3) % 2);
    for (let y = 0; y < TILE; y++) {
      let i = tone;
      if (lx === 7) i = 0;
      else if (lx === 0) i++;
      else if (rng() < 0.16) i--;
      p.set(x, y, WOOD[clamp(i, 0, 5)]);
    }
  }
  for (const y of [2, 28]) {
    for (let x = 0; x < TILE; x++) {
      p.set(x, y, IRON[4]);
      p.set(x, y + 1, IRON[2]);
      if ((x & 7) === 3) p.set(x, y, hex('#9aa3b8'));
    }
  }
  return p;
}

/** Abfluss: Rundbogen mit Eisenstäben, dahinter verschwindet der Kanal im Dunkeln. */
function drain(): Pix {
  const p = bricks(631, TOWN, 16, 8, 0.1, 1);
  for (let y = 6; y < TILE; y++) {
    for (let x = 3; x < 29; x++) {
      const dy = Math.max(0, 18 - y);
      const half = Math.sqrt(Math.max(0, 144 - dy * dy));
      const d = Math.abs(x - 15.5);
      if (d > half) continue;
      if (d > half - 1.6) p.set(x, y, TOWN[d > half - 0.8 ? 5 : 1]);
      else if (x % 5 === 1) p.set(x, y, IRON[4]);
      else if (x % 5 === 2) p.set(x, y, IRON[1]);
      else p.set(x, y, y > 25 ? AQUA[1] : hex('#06080d'));
    }
  }
  for (let x = 5; x < 27; x++) if (x % 5 !== 1 && x % 5 !== 2 && (x * 7) % 3 !== 0) p.set(x, 25, FOAM);
  return p;
}

/** Baut alle Kacheln und liefert sie als ein RGBA-Puffer (Layer hintereinander). */
// ---------------------------------------------------------------- Sturmfeste

/** Regen läuft an der Mauer herab: dunkle Bahnen, am Fuß Flechten. */
function drenched(p: Pix, seed: number, runs: number, R: Col[], lichen: number): Pix {
  const rng = mulberry32(seed);
  for (let k = 0; k < runs; k++) {
    let x = Math.floor(rng() * TILE);
    const y0 = Math.floor(rng() * 10);
    const len = 10 + Math.floor(rng() * 20);
    for (let y = y0; y < Math.min(TILE, y0 + len); y++) {
      p.set(x, y, R[y === y0 ? 1 : 0]);
      if (rng() < 0.16) x = clamp(x + (rng() < 0.5 ? -1 : 1), 0, TILE - 1);
    }
  }
  for (let i = 0; i < lichen; i++) {
    const x = Math.floor(rng() * TILE);
    const y = TILE - 1 - Math.floor(rng() * rng() * 13);
    p.set(x, y, rng() < 0.6 ? PATINA[Math.floor(rng() * 2)] : MOSS[Math.floor(rng() * 2)]);
    if (rng() < 0.4) p.set(x + 1, y, PATINA[0]);
  }
  return p;
}

/** Schießscharte: ein schmaler Schlitz mit Kreuzbalken, tiefschwarz, darunter eine nasse Bahn. */
function arrowSlit(): Pix {
  const p = drenched(bricks(705, FORT, 16, 8, 0.1, 1), 706, 2, FORT, 12);
  p.rect(13, 5, 6, 20, FORT[1]);
  p.rect(14, 6, 4, 18, FORT[0]);
  p.rect(15, 7, 2, 16, 0x05070a);
  p.rect(11, 12, 10, 4, FORT[1]);
  p.rect(12, 13, 8, 2, 0x05070a);
  for (let x = 12; x < 20; x++) p.set(x, 4, FORT[5]);
  for (let y = 25; y < TILE; y++) p.set(15 + (y & 1), y, FORT[0]);
  return p;
}

/** Zinnenkranz: Kupferband mit Grünspan, darüber Zinnen vor schwarzen Scharten. */
function battlement(): Pix {
  const p = bricks(707, FORT, 16, 8, 0.1, 1);
  const rng = mulberry32(708);
  for (let x = 0; x < TILE; x++) {
    // Scharten: zwei je Kachel
    const gap = x % 16 >= 10;
    for (let y = 0; y < 11; y++) {
      if (gap) p.set(x, y, y === 10 ? FORT[1] : 0x06080c);
      else if (y === 0) p.set(x, y, FORT[5]);
      else if (x % 16 === 0 || x % 16 === 9) p.set(x, y, FORT[x % 16 === 0 ? 4 : 1]);
    }
    // Kupferband
    p.set(x, 15, FORT[0]);
    p.set(x, 16, rng() < 0.3 ? PATINA[3] : COPPER[4]);
    p.set(x, 17, rng() < 0.45 ? PATINA[2] : COPPER[3]);
    p.set(x, 18, x % 8 === 3 ? COPPER[5] : rng() < 0.5 ? PATINA[1] : COPPER[2]);
    p.set(x, 19, FORT[0]);
    if (rng() < 0.22) for (let y = 20; y < 20 + Math.floor(rng() * 8); y++) p.set(x, y, PATINA[y & 1]);
  }
  return p;
}

/** Zerfetztes Banner an der Mauer: violettes Tuch mit dem Blitz der Feste. */
function banner(): Pix {
  const p = drenched(bricks(709, FORT, 32, 16, 0.09, 2), 710, 2, FORT, 8);
  const rng = mulberry32(711);
  p.rect(7, 2, 18, 2, COPPER[2]);
  for (let x = 7; x < 25; x++) p.set(x, 2, COPPER[x % 6 === 0 ? 5 : 4]);
  for (let x = 9; x < 23; x++) {
    // unten ausgefranst
    const len = 21 + Math.floor(rng() * 6) - (x === 9 || x === 22 ? 3 : 0);
    for (let y = 4; y < 4 + len; y++) {
      const fold = (x + (y >> 3)) % 5 === 0 ? 1 : (x + (y >> 2)) % 7 === 0 ? 3 : 2;
      p.set(x, y, CLOTH[y > 2 + len ? 0 : fold]);
    }
  }
  // der Blitz
  const Z = ['...XX.', '..XX..', '.XX...', 'XXXXX.', '..XX..', '.XX...', 'XX....', 'X.....'];
  Z.forEach((row, j) =>
    [...row].forEach((c, i) => {
      if (c !== 'X') return;
      p.rect(13 + i, 8 + j * 2, 1, 2, j < 4 ? VOLT : VOLT_LO);
    }),
  );
  p.set(15, 14, VOLT_HI);
  p.set(16, 14, VOLT_HI);
  return p;
}

/** Eisenring mit Kette in der Kasemattenmauer. */
function ironRing(): Pix {
  const p = bricks(715, FORT_DARK, 16, 8, 0.12, 2);
  p.rect(14, 6, 4, 4, IRON[1]);
  p.rect(15, 7, 2, 2, IRON[4]);
  for (let a = 0; a < 16; a++) {
    const x = Math.round(15.5 + Math.cos((a / 16) * 6.283) * 4),
      y = Math.round(14 + Math.sin((a / 16) * 6.283) * 4);
    p.set(x, y, IRON[a < 8 ? 2 : 4]);
  }
  for (let y = 19; y < 30; y++) p.set(15 + ((y >> 1) & 1), y, IRON[y & 1 ? 4 : 2]);
  moss(p, 716, 14);
  return p;
}

/** Nasses Hofpflaster: Platten, in deren Fugen das Wasser steht; einzelne Glanzlichter. */
function wetFlags(seed: number, pools: number, mossAmt: number): Pix {
  const p = floor(seed, mossAmt, FORT_DARK, [PATINA[0], MOSS[0]]);
  const rng = mulberry32(seed * 5 + 3);
  const n = tileNoise(seed + 9, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const v = n(x / TILE, y / TILE);
      if (v > 0.74 - pools * 0.05) {
        // Wasserfilm: dunkel und glatt, am Rand ein matter Saum, darin ein, zwei Glanzlichter
        const edge = v < 0.775 - pools * 0.05;
        p.set(x, y, edge ? FORT_DARK[3] : rng() < 0.025 ? FORT[4] : FORT_DARK[(x + (y >> 1)) % 9 === 0 ? 2 : 1]);
      } else if (rng() < 0.004) p.set(x, y, FORT[4]);
    }
  }
  return p;
}

/** Aufgeweichter Boden der Vorburg: Schlamm, Kiesel, Grasbüschel, kleine Lachen. */
function mud(seed: number, grass: number, stones: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 4, 4),
    b = tileNoise(seed + 2, 8, 8);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const v = a(x / TILE, y / TILE) * 0.65 + b(x / TILE, y / TILE) * 0.35;
      let i = v < 0.3 ? 1 : v < 0.5 ? 2 : v < 0.72 ? 3 : 4;
      if (rng() < 0.1) i += rng() < 0.5 ? -1 : 1;
      p.set(x, y, v < 0.2 ? ((x + y) % 7 === 0 ? FORT[3] : FORT_DARK[1]) : MUD[clamp(i, 1, 5)]);
    }
  }
  for (let k = 0; k < stones; k++) {
    const x = Math.floor(rng() * (TILE - 3)),
      y = Math.floor(rng() * (TILE - 2));
    p.rect(x, y, 2 + Math.floor(rng() * 2), 2, FORT[2 + Math.floor(rng() * 2)]);
    p.set(x, y, FORT[5]);
    p.set(x + 1, y + 1, FORT[1]);
  }
  for (let k = 0; k < grass; k++) {
    const x = 1 + Math.floor(rng() * (TILE - 2)),
      y = 2 + Math.floor(rng() * (TILE - 3));
    p.set(x, y, GRASS[1]);
    p.set(x, y - 1, GRASS[2]);
    p.set(x - 1, y, GRASS[0]);
    if (rng() < 0.5) p.set(x + 1, y - 1, GRASS[1]);
  }
  return p;
}

/**
 * Blitzableiter: ein Pfeiler aus genieteten Kupferplatten, von Grünspan überlaufen.
 * part 0 = Sockel, 1 = Schaft mit glimmender Wicklung, 2 = Fangkorb an der Spitze.
 */
function rod(part: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(731 + part);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 15,
        ly = y & 15;
      let i = 3 + (((x >> 4) + (y >> 4)) & 1 ? 0 : 1);
      if (lx === 15 || ly === 15) i = 0;
      else if (lx === 0 || ly === 0) i++;
      else if (rng() < 0.1) i--;
      p.set(x, y, COPPER[clamp(i, 0, 5)]);
    }
  }
  // Nieten
  for (let y = 2; y < TILE; y += 16) {
    for (let x = 2; x < TILE; x += 16) {
      for (const [dx, dy] of [
        [0, 0],
        [10, 0],
        [0, 10],
        [10, 10],
      ]) {
        p.set(x + dx, y + dy, COPPER[5]);
        p.set(x + dx + 1, y + dy + 1, COPPER[1]);
      }
    }
  }
  // Grünspan läuft von den Fugen herab
  for (let k = 0; k < 14; k++) {
    let x = Math.floor(rng() * TILE);
    const y0 = rng() < 0.5 ? 0 : 16;
    const len = 4 + Math.floor(rng() * 11);
    for (let y = y0; y < y0 + len; y++) {
      p.set(x, y, PATINA[y - y0 < 2 ? 3 : y & 1 ? 2 : 1]);
      if (rng() < 0.2) x = clamp(x + (rng() < 0.5 ? -1 : 1), 0, TILE - 1);
    }
  }
  if (part === 0) {
    // Sockel: Stein mit Kupferkante
    for (let x = 0; x < TILE; x++) {
      p.set(x, 21, COPPER[5]);
      p.set(x, 22, COPPER[1]);
      for (let y = 23; y < TILE; y++) p.set(x, y, y === 23 ? FORT[5] : y === 31 ? FORT[0] : FORT[(x >> 3) & 1 ? 2 : 3]);
    }
    drenched(p, 741, 0, FORT, 12);
  } else if (part === 1) {
    // Wicklung: drei glimmende Windungen zwischen Isolatoren
    for (const y of [5, 14, 23]) {
      for (let x = 0; x < TILE; x++) {
        p.set(x, y - 1, COPPER[0]);
        p.set(x, y, (x + y) % 6 < 4 ? VOLT : VOLT_LO);
        p.set(x, y + 1, (x + y) % 6 === 1 ? VOLT_HI : VOLT_LO);
        p.set(x, y + 2, COPPER[0]);
      }
    }
  } else {
    // Fangkorb: Gitterstäbe vor dem Dunkel, in der Mitte der glühende Kern
    for (let y = 3; y < 22; y++) {
      for (let x = 0; x < TILE; x++) {
        const bar = x % 8 === 0 || x % 8 === 1;
        p.set(x, y, bar ? COPPER[x % 8 === 0 ? 5 : 2] : y > 8 && y < 17 ? ((x + y) & 1 ? VOLT : VOLT_LO) : 0x07090c);
      }
    }
    for (let x = 0; x < TILE; x++) {
      p.set(x, 0, COPPER[5]);
      p.set(x, 1, PATINA[3]);
      p.set(x, 2, COPPER[1]);
      p.set(x, 22, COPPER[5]);
      p.set(x, 23, COPPER[1]);
      if (x % 8 > 1) {
        p.set(x, 12, VOLT_HI);
        p.set(x, 13, VOLT_HI);
      }
    }
  }
  return p;
}

/** Abgebrochener Turmstumpf: oben ausgebrochenes Mauerwerk mit einem Band aus Grünspan. */
function stump(upper: boolean): Pix {
  const p = drenched(bricks(upper ? 752 : 751, FORT_DARK, 16, 16, 0.1, 3), upper ? 754 : 753, 3, FORT_DARK, upper ? 4 : 16);
  for (let x = 0; x < TILE; x++) {
    if (upper) {
      p.set(x, 0, FORT[5]);
      p.set(x, 1, FORT[x % 5 === 0 ? 1 : 4]);
      p.set(x, 12, FORT_DARK[0]);
      p.set(x, 13, x % 4 === 3 ? PATINA[1] : PATINA[3]);
      p.set(x, 14, x % 4 === 1 ? PATINA[4] : PATINA[2]);
      p.set(x, 15, FORT_DARK[0]);
    } else {
      p.set(x, 24, FORT[5]);
      for (let y = 25; y < 31; y++) p.set(x, y, FORT_DARK[(x >> 3) & 1 ? 3 : 4]);
      p.set(x, 31, FORT_DARK[0]);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Frostwarte

/** Raureif: helle Kristalle – oben auf Simsen und Kanten oder über die ganze Kachel verstreut. */
function rime(p: Pix, seed: number, amount: number, top = true): Pix {
  const rng = mulberry32(seed);
  for (let i = 0; i < amount; i++) {
    const x = Math.floor(rng() * TILE);
    const y = top ? Math.floor(rng() * rng() * 14) : Math.floor(rng() * TILE);
    p.set(x, y, SNOW[3 + Math.floor(rng() * 3)]);
    if (rng() < 0.35) p.set(x + 1, y, SNOW[3]);
  }
  return p;
}

/** Schneewechte auf einer Mauerkrone: hängt über, darunter Eiszapfen. Seitlich kachelbar. */
function cornice(p: Pix, seed: number, depth = 6, ice = 0.28, long = 6): Pix {
  const rng = mulberry32(seed);
  for (let x = 0; x < TILE; x++) {
    const t = (x / TILE) * 6.283;
    const edge = depth + Math.round(Math.sin(t * 2 + seed) * 1.5 + Math.sin(t * 5 + 1) * 0.9);
    for (let y = 0; y < edge; y++) {
      const i = y === 0 ? 5 : y >= edge - 1 ? 2 : y >= edge - 2 ? 3 : rng() < 0.18 ? 5 : 4;
      p.set(x, y, SNOW[i]);
    }
    p.set(x, edge, GLACIER[0]);
    if (rng() < ice) {
      const len = 2 + Math.floor(rng() * long);
      for (let y = edge; y < edge + len; y++) p.set(x, y, y === edge + len - 1 ? SNOW[5] : GLACIER[5]);
    }
  }
  return p;
}

/**
 * Gletschereis: gewellte Jahresschichten, helle Sprünge, eingeschlossene Luft. In beide Richtungen
 * kachelbar. Mit `vein` zieht sich eine leuchtende Ader hindurch – gefrorenes Polarlicht.
 */
function glacier(seed: number, cracks: number, vein = false, R: Col[] = GLACIER): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 4, 4),
    b = tileNoise(seed + 2, 8, 8),
    warp = tileNoise(seed + 3, 2, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const band = (((v * 4 + (warp(u, v) - 0.5) * 1.4) % 1) + 1) % 1;
      let k = a(u, v) * 0.5 + b(u, v) * 0.3 + 0.12;
      if (band < 0.1) k -= 0.2;
      else if (band > 0.82) k += 0.12;
      let i = Math.floor(k * 6);
      if (rng() < 0.05) i += rng() < 0.5 ? -1 : 1;
      p.set(x, y, R[clamp(i, 0, 5)]);
    }
  }
  for (let c = 0; c < cracks; c++) {
    let x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * TILE);
    const len = 8 + Math.floor(rng() * 18);
    const dir = rng() < 0.5 ? -1 : 1;
    for (let s = 0; s < len; s++) {
      p.set((x + TILE * 4) % TILE, y % TILE, R[5]);
      p.set((x + 1 + TILE * 4) % TILE, y % TILE, R[1]);
      y++;
      const r = rng();
      if (r < 0.5) x += dir;
      else if (r < 0.62) x -= dir;
    }
  }
  for (let i = 0; i < 9; i++) p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), SNOW[4]);
  if (vein) {
    let x = 9 + Math.floor(rng() * 14);
    for (let y = 1; y < TILE - 1; y++) {
      const k = 1 - Math.abs(y / TILE - 0.5) * 1.7;
      p.set(x - 2, y, R[4]);
      p.set(x + 2, y, R[4]);
      p.set(x - 1, y, k > 0.35 ? RIME_LO : R[5]);
      p.set(x + 1, y, k > 0.35 ? RIME_LO : R[5]);
      p.set(x, y, k > 0.55 ? RIME_HI : RIME);
      // Seitenäste
      if (k > 0.3 && rng() < 0.16) {
        const side = rng() < 0.5 ? -1 : 1;
        const n = 2 + Math.floor(rng() * 4);
        for (let j = 1; j <= n; j++) p.set(x + side * (1 + j), y - (j >> 1), j === n ? RIME_LO : RIME);
      }
      const r = rng();
      if (r < 0.28) x--;
      else if (r < 0.56) x++;
      x = clamp(x, 5, 26);
    }
  }
  return p;
}

/** Fels: geklüftetes, fast schwarzes Gestein; auf den Absätzen über den Klüften bleibt Schnee liegen. */
function crag(seed: number, snowAmt: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 4, 4),
    b = tileNoise(seed + 2, 8, 8),
    w = tileNoise(seed + 3, 4, 2);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const k = a(u, v) * 0.6 + b(u, v) * 0.4;
      const f = (((u * 2 + v * 3 + (w(u, v) - 0.5) * 1.3) % 1) + 1) % 1;
      let i = 1 + Math.floor(k * 4.6);
      if (f < 0.07) i = 0;
      else if (f < 0.15) i++;
      if (rng() < 0.06) i--;
      p.set(x, y, ROCK[clamp(i, 0, 5)]);
      if (f > 0.88 && rng() < snowAmt) p.set(x, y, SNOW[f > 0.95 ? 2 : 3 + Math.floor(rng() * 2)]);
    }
  }
  return p;
}

/**
 * Schnee: weiche Wehen, Windrippen, hier und da ein Funkeln. `stones` Brocken ragen heraus,
 * `tracks` Fußspuren ziehen hindurch; `packed` = festgetretener, dunklerer Schnee.
 */
function snowField(seed: number, stones: number, tracks: number, packed = false): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 2, 2),
    b = tileNoise(seed + 2, 4, 4),
    c = tileNoise(seed + 3, 16, 16);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const rip = Math.sin((u * 2 + v * 5 + b(u, v) * 0.9) * 6.283);
      const k = a(u, v) * 0.5 + b(u, v) * 0.3 + rip * 0.09 + (c(u, v) - 0.5) * 0.16;
      const i = packed ? 1 + Math.floor(k * 3.6) : 2 + Math.floor(k * 4.3);
      p.set(x, y, SNOW[clamp(i, 0, 5)]);
    }
  }
  for (let i = 0; i < (packed ? 4 : 11); i++) p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), SNOW[5]);
  for (let k = 0; k < stones; k++) {
    const x = 1 + Math.floor(rng() * (TILE - 5)),
      y = 1 + Math.floor(rng() * (TILE - 4));
    const w = 2 + Math.floor(rng() * 2);
    p.rect(x, y, w, 2, ROCK[2 + Math.floor(rng() * 2)]);
    p.set(x, y, ROCK[5]);
    p.rect(x, y + 2, w + 1, 1, SNOW[1]);
    p.rect(x, y - 1, w, 1, SNOW[5]);
  }
  for (let k = 0; k < tracks; k++) {
    // eine Reihe Tritte quer über die Kachel
    let x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * TILE);
    const dx = rng() < 0.5 ? 6 : -6,
      dy = 3 + Math.floor(rng() * 3);
    for (let s = 0; s < 5; s++) {
      const ox = (x + (s & 1 ? 2 : -2) + TILE * 4) % TILE,
        oy = (y + TILE * 4) % TILE;
      p.rect(ox, oy, 2, 3, SNOW[1]);
      p.set(ox, oy, SNOW[0]);
      p.rect(ox, (oy + 3) % TILE, 2, 1, SNOW[5]);
      x += dx;
      y += dy;
    }
  }
  return p;
}

/**
 * Blankes Eis: tiefes Blau, darin ein Netz feiner Sprünge, Schleifspuren und verwehter Schnee.
 * In beide Richtungen kachelbar.
 */
function iceSheet(seed: number, cracks: boolean, drift: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 2, 2),
    b = tileNoise(seed + 2, 4, 4),
    g = tileNoise(seed + 3, 16, 16),
    d = tileNoise(seed + 4, 4, 4);
  const pts: number[][] = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) pts.push([(i + 0.5 + (rng() - 0.5) * 0.8) * (TILE / 3), (j + 0.5 + (rng() - 0.5) * 0.8) * (TILE / 3)]);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const k = a(u, v) * 0.55 + b(u, v) * 0.35 + (g(u, v) - 0.5) * 0.14;
      let i = 1 + Math.floor(k * 3.2);
      if (cracks) {
        let d1 = 1e9,
          d2 = 1e9;
        for (const q of pts) {
          let dx = Math.abs(x + 0.5 - q[0]),
            dy = Math.abs(y + 0.5 - q[1]);
          if (dx > TILE / 2) dx = TILE - dx;
          if (dy > TILE / 2) dy = TILE - dy;
          const dd = Math.hypot(dx, dy);
          if (dd < d1) {
            d2 = d1;
            d1 = dd;
          } else if (dd < d2) d2 = dd;
        }
        if (d2 - d1 < 0.75) i = 5;
        else if (d2 - d1 < 1.7) i++;
      }
      p.set(x, y, ICE[clamp(i, 0, 5)]);
      // verwehter Schnee
      const s = d(u, v) + (g(v, u) - 0.5) * 0.25;
      if (s > 1.02 - drift * 0.085) p.set(x, y, SNOW[s > 1.1 - drift * 0.085 ? 4 : 3]);
    }
  }
  // Schleifspuren: flache, gerade Kratzer
  for (let k = 0; k < 5; k++) {
    let x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * TILE);
    const len = 6 + Math.floor(rng() * 10);
    const slope = (rng() - 0.5) * 0.7;
    for (let s = 0; s < len; s++) p.set((x + s) % TILE, (Math.round(y + s * slope) + TILE) % TILE, ICE[4]);
    x = y;
  }
  for (let i = 0; i < 5; i++) p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), SNOW[5]);
  return p;
}

/** Decke der Eishöhle: dunkles Eis, aus dem Zapfen herabhängen (man sieht ihre hellen Spitzen). */
function iceCeiling(): Pix {
  const p = glacier(811, 1, false, [GLACIER[0], GLACIER[0], GLACIER[1], GLACIER[2], GLACIER[3], GLACIER[4]]);
  const rng = mulberry32(812);
  for (let k = 0; k < 9; k++) {
    const x = 1 + Math.floor(rng() * (TILE - 3)),
      y = 1 + Math.floor(rng() * (TILE - 3));
    p.rect(x, y, 2, 2, GLACIER[4]);
    p.set(x, y, SNOW[5]);
    p.set(x + 1, y + 1, GLACIER[1]);
  }
  return p;
}

/**
 * Wand eines Stationscontainers: signalrotes Wellblech mit weißem Streifen, unten eingeschneit.
 * kind 0 = blank, 1 = Bullauge mit warmem Licht, 2 = Schott mit Handrad, 3 = Kennung in
 * Schablonenschrift, 4 = erloschenes, zugefrorenes Bullauge, 5 = Lüftungsgitter.
 * `HULL` = Farbe des Blechs (die Frachtcontainer im Depot sind blau und gelb).
 */
function container(seed: number, kind: number, HULL: Col[] = HULL_RAMP, mark = 'FW-07'): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let i = [4, 3, 2, 3][x & 3];
      if (y < 2 || y > 29) i = y === 0 || y === 30 ? 5 : 1;
      else if (y >= 8 && y <= 10) i = -1;
      else if (rng() < 0.05) i--;
      p.set(x, y, i < 0 ? SNOW[[4, 3, 2, 3][x & 3]] : HULL[clamp(i, 0, 5)]);
    }
  }
  // Roststreifen von den Nieten herab
  for (let k = 0; k < 5; k++) {
    const x = Math.floor(rng() * TILE),
      y0 = 2 + Math.floor(rng() * 8);
    const len = 3 + Math.floor(rng() * 9);
    for (let y = y0; y < y0 + len; y++) p.set(x, y, HULL[y === y0 ? 0 : 1]);
  }
  if (kind === 1) {
    // Bullauge
    const cx = 15.5,
      cy = 18;
    for (let y = 9; y < 28; y++) {
      for (let x = 6; x < 26; x++) {
        const dd = Math.hypot(x + 0.5 - cx - 0.5, y + 0.5 - cy);
        if (dd > 7.2) continue;
        if (dd > 5.6) p.set(x, y, IRON[dd > 6.5 ? 1 : y < cy ? 4 : 3]);
        else p.set(x, y, WINDOW[dd < 2.2 ? 3 : dd < 3.8 ? 2 : y > cy + 1 ? 0 : 1]);
      }
    }
    p.rect(15, 13, 2, 11, IRON[1]);
    p.rect(10, 17, 12, 2, IRON[1]);
    for (const [x, y] of [
      [9, 12],
      [22, 12],
      [9, 24],
      [22, 24],
    ]) {
      p.set(x, y, IRON[4]);
    }
  } else if (kind === 4) {
    // dasselbe Bullauge, aber dahinter ist es dunkel: Eisblumen auf dem Glas
    const cx = 15.5,
      cy = 18;
    for (let y = 9; y < 28; y++) {
      for (let x = 6; x < 26; x++) {
        const dd = Math.hypot(x - cx, y + 0.5 - cy);
        if (dd > 7.2) continue;
        if (dd > 5.6) p.set(x, y, IRON[dd > 6.5 ? 1 : y < cy ? 4 : 3]);
        else p.set(x, y, rng() < 0.3 + (y - 12) * 0.035 ? SNOW[1 + Math.floor(rng() * 3)] : GLACIER[rng() < 0.5 ? 0 : 1]);
      }
    }
    p.rect(15, 13, 2, 11, IRON[1]);
    p.rect(10, 17, 12, 2, IRON[1]);
  } else if (kind === 3) {
    // Kennung, mit der Schablone aufgespritzt
    const w = mark.length * 6 - 1;
    stencil(p, mark, Math.floor((TILE - w) / 2), 15, SNOW[4], seed + 7);
  } else if (kind === 5) {
    // Lüftungsgitter: Lamellen, darüber ein Rußstreifen
    p.rect(8, 13, 16, 12, IRON[0]);
    for (let y = 14; y < 24; y += 2) {
      p.rect(9, y, 14, 1, IRON[3]);
      p.rect(9, y + 1, 14, 1, IRON[1]);
    }
    for (let x = 10; x < 22; x++) for (let y = 11 - Math.floor(rng() * 5); y < 13; y++) p.set(x, y, HULL[y < 9 ? 1 : 0]);
    for (const [x, y] of [
      [8, 13],
      [23, 13],
      [8, 24],
      [23, 24],
    ]) {
      p.set(x, y, IRON[4]);
    }
  } else if (kind === 2) {
    // Schott: eingelassene Stahltür mit Handrad und Warnstreifen
    p.rect(5, 3, 22, 29, IRON[0]);
    p.rect(6, 4, 20, 28, IRON[2]);
    p.rect(7, 5, 18, 26, IRON[3]);
    for (let x = 7; x < 25; x++) for (let y = 5; y < 8; y++) p.set(x, y, (x + y) % 6 < 3 ? VOLT_LO : IRON[0]);
    for (let a = 0; a < 20; a++) {
      const x = Math.round(15.5 + Math.cos((a / 20) * 6.283) * 4.5),
        y = Math.round(18.5 + Math.sin((a / 20) * 6.283) * 4.5);
      p.set(x, y, IRON[a < 10 ? 4 : 1]);
    }
    p.rect(15, 14, 2, 10, IRON[4]);
    p.rect(11, 18, 10, 2, IRON[4]);
    p.rect(15, 18, 2, 2, HULL[4]);
    for (const y of [9, 28]) {
      p.set(8, y, IRON[4]);
      p.set(23, y, IRON[4]);
    }
  }
  // unten eingeschneit
  for (let x = 0; x < TILE; x++) {
    const h = 3 + Math.round(Math.sin((x / TILE) * 6.283 * 2 + seed) * 1.6 + Math.sin((x / TILE) * 6.283 * 3) * 0.8);
    for (let y = TILE - h; y < TILE; y++) p.set(x, y, SNOW[y === TILE - h ? 5 : rng() < 0.2 ? 3 : 4]);
  }
  return p;
}

/** Stahlboden der Station: Riffelblech-Platten, in den Rillen sitzt der Reif. */
function deck(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(831);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 15,
        ly = y & 15;
      let i = 2;
      if (lx === 15 || ly === 15) i = 0;
      else if (lx === 0 || ly === 0) i = 4;
      else if ((lx + ly) % 4 === 0 && ((lx - ly + 32) % 8 < 3 || (lx - ly + 32) % 8 > 5)) i = 3;
      else if (rng() < 0.05) i = 1;
      p.set(x, y, IRON[i]);
    }
  }
  for (let k = 0; k < 4; k++) {
    p.set(2 + (k & 1) * 16, 2 + (k >> 1) * 16, SNOW[2]);
    p.set(13 + (k & 1) * 16, 13 + (k >> 1) * 16, SNOW[2]);
  }
  return rime(p, 832, 16, false);
}

/** Versorgungskiste: Bretter im Stahlrahmen, eine weiße Schablonenmarke; oben liegt Schnee. */
function crate(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 842 : 841);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 15;
      let i = 3 + ((y >> 3) & 1);
      if ((y & 7) === 7) i = 0;
      else if ((y & 7) === 0) i++;
      else if (rng() < 0.14) i--;
      if (lx < 2 || lx > 13) i = lx === 0 || lx === 15 ? 0 : 2;
      p.set(x, y, WOOD[clamp(i, 0, 5)]);
    }
  }
  if (top) {
    const n = tileNoise(843, 4, 4);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) if (n(x / TILE, y / TILE) > 0.36) p.set(x, y, SNOW[n(x / TILE, y / TILE) > 0.46 ? (rng() < 0.2 ? 5 : 4) : 3]);
    return p;
  }
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, IRON[4]);
    p.set(x, 1, IRON[2]);
    p.set(x, 30, IRON[3]);
    p.set(x, 31, IRON[0]);
  }
  // Schablone: ein Pfeil nach oben und zwei Balken
  for (const ox of [3, 19]) {
    p.stamp(ox, 11, ['..XX..', '.XXXX.', 'XXXXXX', '..XX..', '..XX..', '......', 'XXXXXX'], { X: SNOW[4] });
  }
  return rime(p, 844, 22);
}

/** Funkmast: Fachwerk aus Stahlrohr vor dem Dunkel, rot-weiß gebändert; oben das rote Warnlicht. */
function mast(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  p.rect(0, 0, TILE, TILE, 0x05070c);
  const tube = (x: number, y: number, c: number): void => {
    p.set((x + TILE) % TILE, y, c);
  };
  for (let y = 0; y < TILE; y++) {
    const red = (y >> 3) & 1;
    const hi = red ? HULL[5] : SNOW[5],
      mid = red ? HULL[3] : SNOW[3],
      lo = red ? HULL[1] : SNOW[1];
    // Eckrohre
    for (const x of [0, 15, 16, 31]) tube(x, y, x === 0 || x === 16 ? hi : lo);
    tube(1, y, mid);
    tube(17, y, mid);
    // Kreuzstreben
    const t = y & 15;
    for (const o of [0, 16]) {
      tube(o + 2 + Math.round((t / 15) * 11), y, mid);
      tube(o + 13 - Math.round((t / 15) * 11), y, lo);
    }
    if (t === 0 || t === 15) for (let x = 0; x < TILE; x++) tube(x, y, t === 0 ? hi : lo);
  }
  if (top) {
    // Warnlicht in seinem Käfig
    p.rect(0, 0, TILE, 3, IRON[1]);
    for (let x = 0; x < TILE; x++) p.set(x, 0, IRON[4]);
    for (const o of [3, 19]) {
      p.rect(o, 5, 10, 8, IRON[0]);
      p.rect(o + 1, 6, 8, 6, BEACON);
      p.rect(o + 3, 7, 4, 3, emi('#ffb3a8'));
      p.rect(o + 5, 5, 1, 8, IRON[1]);
    }
  }
  return p;
}

/** Tor im Eis: Pfosten mit Führungsnut, darin ein Band leuchtender Frostrunen. */
function iceJamb(): Pix {
  const p = pillar(false, GLACIER);
  p.rect(12, 0, 8, TILE, GLACIER[0]);
  p.rect(13, 0, 6, TILE, GLACIER[1]);
  const glyphs = [
    ['.X.X.', '..X..', 'XXXXX', '..X..', '.X.X.'],
    ['..X..', '.XXX.', 'X.X.X', '..X..', '..X..'],
    ['X...X', '.X.X.', '..X..', '.X.X.', 'X...X'],
    ['..X..', '.X.X.', 'X.X.X', '.X.X.', '..X..'],
  ];
  glyphs.forEach((g, k) => p.stamp(14, 2 + k * 8, g, { X: k & 1 ? RIME_LO : RIME }));
  return rime(p, 851, 18);
}

/** Sturz über dem Tor: Eis mit einer großen Frostrune – dem Siegel. Seitlich kachelbar. */
function iceArch(): Pix {
  const p = cornice(glacier(853, 1), 854, 5);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 30, GLACIER[5]);
    p.set(x, 31, GLACIER[0]);
  }
  // Schneestern: sechs Strahlen mit Widerhaken
  const cx = 15.5,
    cy = 18.5;
  for (let a = 0; a < 6; a++) {
    const dx = Math.cos((a / 6) * 6.283 + 0.5236),
      dy = Math.sin((a / 6) * 6.283 + 0.5236);
    for (let r = 1; r <= 8; r++) {
      p.set(Math.round(cx + dx * r), Math.round(cy + dy * r), r < 4 ? RIME_HI : RIME);
      if (r === 5 || r === 7) {
        for (const s of [-1, 1]) {
          const bx = Math.cos((a / 6) * 6.283 + 0.5236 + s * 1.05),
            by = Math.sin((a / 6) * 6.283 + 0.5236 + s * 1.05);
          p.set(Math.round(cx + dx * r + bx * 1.5), Math.round(cy + dy * r + by * 1.5), RIME_LO);
        }
      }
    }
  }
  p.rect(15, 18, 2, 2, RIME_HI);
  return p;
}

/** Schwelle und Laibung des Tors: blankes Eis mit der Nut, in der der Pfropf saß. */
function iceSill(): Pix {
  const p = iceSheet(857, false, 2);
  for (let i = 0; i < TILE; i++) {
    for (const [k, c] of [
      [13, GLACIER[5]],
      [14, GLACIER[0]],
      [15, GLACIER[1]],
      [16, GLACIER[1]],
      [17, GLACIER[0]],
      [18, GLACIER[4]],
    ]) {
      p.set(i, k, c);
      p.set(k, i, c);
    }
  }
  return p;
}

/** Stirn von Stufen und Terrassen: oben die verschneite Trittkante (vier Zeilen), darunter Firn in Schichten. */
function iceLedge(): Pix {
  const p = glacier(861, 2, false, [GLACIER[1], GLACIER[2], GLACIER[3], GLACIER[4], GLACIER[5], SNOW[3]]);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, SNOW[5]);
    p.set(x, 1, SNOW[x % 7 === 3 ? 3 : 4]);
    p.set(x, 2, SNOW[x % 5 === 1 ? 2 : 3]);
    p.set(x, 3, GLACIER[0]);
  }
  return p;
}

/** Tritt einer ins Eis gehauenen Treppe: festgetretener Schnee im Stufenraster. */
function iceStep(): Pix {
  const p = snowField(863, 0, 0, true);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 7,
        ly = y & 7;
      if (lx === 7 || ly === 7) p.set(x, y, SNOW[0]);
      else if (lx === 0 || ly === 0) p.set(x, y, SNOW[4]);
    }
  }
  return p;
}

/** Aus Schneeblöcken gesetzte Mauer, wie ein Iglu. */
function snowBlocks(seed: number, bw: number, bh: number): Pix {
  const p = bricks(seed, [SNOW[0], SNOW[1], SNOW[2], SNOW[3], SNOW[4], SNOW[5]], bw, bh, 0.07, 0);
  const rng = mulberry32(seed + 5);
  for (let i = 0; i < 12; i++) p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), SNOW[5]);
  return p;
}

/** Dach eines Containers, von innen: Wellblech und Spanten. */
function stationRoof(): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let i = [2, 1, 0, 1][y & 3];
      if ((x & 15) < 2) i = (x & 15) === 0 ? 4 : 2;
      p.set(x, y, (x & 15) < 2 ? IRON[i] : HULL[i]);
    }
  }
  return p;
}

const FONT = buildFont();
/** Schablonenschrift, halb abgeblättert. */
function stencil(p: Pix, text: string, x: number, y: number, c: Col, seed: number): void {
  const rng = mulberry32(seed);
  let cx = x;
  for (const ch of text) {
    const g = FONT['f_' + ch];
    if (g) {
      for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) if (g.has(i, j) && rng() > 0.12) p.set(cx + i, y + j, c);
    }
    cx += 6;
  }
}

/**
 * Brut im Eis: hinter der Wand steckt etwas, das der Gletscher vor langer Zeit verschluckt hat.
 * kind 0 = ein Ghul, die Klaue gegen das Eis gepresst; 1 = ein Schwarm Irrlichter.
 */
function frozenBrood(seed: number, kind: number): Pix {
  const p = glacier(seed, 1);
  const rng = mulberry32(seed + 9);
  const m = new Pix(TILE, TILE);
  const X = 0xffffff;
  const eyes: [number, number][] = [];
  if (kind === 0) {
    m.ball(16, 12, 5.2, 5, [X]);
    m.tri(11, 9, 9, 3, 13, 8, X);
    m.tri(21, 9, 23, 3, 19, 8, X);
    m.capsule(16, 18, 16, 31, 6.5, 7.5, [X]);
    m.capsule(10, 19, 5, 12, 2.2, 1.8, [X]);
    m.capsule(22, 20, 26, 27, 2.2, 1.8, [X]);
    // die Klaue: gespreizte Finger am Eis
    for (const a of [-0.9, -0.3, 0.3]) m.line(5, 12, Math.round(5 + Math.sin(a) * 5), Math.round(12 - Math.cos(a) * 5), X);
    eyes.push([14, 11], [18, 11]);
  } else {
    for (const [cx, cy, r] of [
      [10, 10, 4.2],
      [22, 16, 5],
      [12, 24, 3.6],
    ]) {
      m.ball(cx, cy, r, r, [X]);
      m.rect(Math.round(cx - r * 0.5), Math.round(cy + r * 0.6), Math.round(r), 2, X);
      eyes.push([Math.round(cx - r * 0.4), Math.round(cy - r * 0.1)], [Math.round(cx + r * 0.4), Math.round(cy - r * 0.1)]);
    }
  }
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      if (!m.has(x, y)) continue;
      // das Eis davor ist nicht klar: Schlieren bleiben stehen
      if (rng() < 0.16) continue;
      const edge = !m.has(x - 1, y) || !m.has(x + 1, y) || !m.has(x, y - 1) || !m.has(x, y + 1);
      p.set(x, y, edge ? GLACIER[1] : rng() < 0.25 ? GLACIER[1] : GLACIER[0]);
    }
  }
  for (const [x, y] of eyes) p.set(x, y, kind === 0 ? emi('#b89a30') : emi('#3aa0c8'));
  return p;
}

/** Gefrorener Wasserfall: Eisvorhänge, Strähne neben Strähne. Nach oben und unten kachelbar. */
function iceFall(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 881 : 880);
  const n = tileNoise(882, 8, 2);
  for (let x = 0; x < TILE; x++) {
    const u = (x / TILE) * 6.283;
    const col = Math.sin(u * 3) * 0.9 + Math.sin(u * 7 + 1) * 0.6 + Math.sin(u * 13 + 2) * 0.3;
    for (let y = 0; y < TILE; y++) {
      // Wülste: das Wasser ist in Schüben erstarrt
      const bulge = Math.sin((y / TILE) * 6.283 * 2 + Math.sin(u * 2) * 2.2);
      let k = 0.5 + col * 0.2 + bulge * 0.14 + (n(x / TILE, y / TILE) - 0.5) * 0.4;
      if (rng() < 0.04) k += 0.25;
      p.set(x, y, k > 0.95 ? SNOW[5] : ICE[clamp(Math.floor(k * 6), 1, 5)]);
    }
  }
  return top ? cornice(p, 883, 5, 0.1) : p;
}

/** Altes Eis mit Moränenbändern: Staub und Geröll aus Jahrtausenden. */
function strata(seed: number): Pix {
  const p = glacier(seed, 1, false, [GLACIER[0], GLACIER[0], GLACIER[1], GLACIER[2], GLACIER[3], GLACIER[4]]);
  const rng = mulberry32(seed + 1);
  for (const y0 of [9, 22]) {
    for (let x = 0; x < TILE; x++) {
      const y = y0 + Math.round(Math.sin((x / TILE) * 6.283 * 2 + y0) * 1.5);
      p.set(x, y, ROCK[rng() < 0.5 ? 2 : 1]);
      if (rng() < 0.5) p.set(x, y + 1, ROCK[2]);
      if (rng() < 0.12) {
        p.rect(x, y - 1, 2, 2, ROCK[3]);
        p.set(x, y - 1, ROCK[5]);
      }
    }
  }
  return p;
}

/** Fässer, Seite an Seite: eines mit Treibstoff, eines mit Warnraute. */
function barrel(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 891 : 890);
  if (top) {
    const s = snowField(892, 0, 0, true);
    p.blit(s, 0, 0);
    for (const [cx, cy, R] of [
      [8, 8, HULL],
      [24, 8, CARGO_B],
      [8, 24, CARGO_B],
      [24, 24, HULL],
    ] as [number, number, Col[]][]) {
      for (let y = cy - 8; y < cy + 8; y++) {
        for (let x = cx - 8; x < cx + 8; x++) {
          const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
          if (d > 7.4) continue;
          p.set(x, y, d > 6.3 ? R[1] : d > 5.3 ? R[4] : rng() < 0.3 ? SNOW[4] : R[3]);
        }
      }
      p.rect(cx + 2, cy - 4, 2, 2, IRON[4]);
      p.set(cx - 3, cy + 2, IRON[1]);
    }
    return p;
  }
  p.rect(0, 0, TILE, TILE, 0x05070c);
  ([HULL, CARGO_B] as Col[][]).forEach((R, k) => {
    const x0 = k * 16;
    for (let y = 0; y < TILE; y++) {
      for (let x = 1; x < 15; x++) {
        const t = (x - 1) / 13;
        let i = t < 0.12 ? 2 : t < 0.3 ? 4 : t < 0.5 ? 5 : t < 0.72 ? 3 : t < 0.9 ? 2 : 1;
        if (y % 11 === 8) i = Math.min(5, i + 1);
        else if (y % 11 === 9) i = Math.max(0, i - 2);
        else if (rng() < 0.05) i--;
        p.set(x0 + x, y, R[clamp(i, 0, 5)]);
      }
    }
    // Deckelrand (auf Höhe 0,75 endet das Fass)
    p.rect(x0 + 1, 8, 14, 1, R[5]);
    p.rect(x0 + 1, 9, 14, 1, R[0]);
    if (k === 0) {
      // Warnraute
      for (let j = -3; j <= 3; j++) for (let i = -(3 - Math.abs(j)); i <= 3 - Math.abs(j); i++) p.set(x0 + 7 + i, 21 + j, Math.abs(i) + Math.abs(j) === 3 ? IRON[0] : VOLT_LO);
      p.rect(x0 + 7, 19, 1, 3, IRON[0]);
      p.set(x0 + 7, 23, IRON[0]);
    } else stencil(p, 'H', x0 + 5, 17, SNOW[4], 3);
  });
  for (let x = 0; x < TILE; x++) {
    const h = 2 + Math.round(Math.sin((x / TILE) * 6.283 * 2 + 1) * 1.2);
    for (let y = TILE - h; y < TILE; y++) p.set(x, y, SNOW[y === TILE - h ? 5 : 4]);
  }
  return p;
}

/** Stirn einer Schneewehe: oben der weiche Rand, darunter – bei hohen Kanten – das Eis der Terrasse. */
function snowBank(): Pix {
  const p = iceLedge();
  const rng = mulberry32(895);
  for (let x = 0; x < TILE; x++) {
    const d = 8 + Math.round(Math.sin((x / TILE) * 6.283 * 2) * 1.2 + Math.sin((x / TILE) * 6.283 * 5 + 1) * 0.8);
    for (let y = 0; y < d; y++) {
      const i = y === 0 ? 5 : y < 2 ? 4 : y >= d - 1 ? 1 : y >= d - 3 ? 2 : rng() < 0.2 ? 4 : 3;
      p.set(x, y, SNOW[i]);
    }
  }
  return p;
}

/** Sastrugi: vom Wind zu scharfen Rippen geschliffener Schnee. */
function sastrugi(seed: number): Pix {
  const p = snowField(seed, 0, 0);
  const w = tileNoise(seed + 1, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = x / TILE,
        v = y / TILE;
      const f = (((u * 3 + v * 1 + (w(u, v) - 0.5) * 0.9) % 1) + 1) % 1;
      if (f < 0.1) p.set(x, y, SNOW[5]);
      else if (f < 0.2) p.set(x, y, SNOW[4]);
      else if (f > 0.9) p.set(x, y, SNOW[1]);
      else if (f > 0.8) p.set(x, y, SNOW[2]);
    }
  }
  return p;
}

/** Spuren im Schnee: die Dreizehen der Pinguine, kreuz und quer. */
function pawTracks(seed: number): Pix {
  const p = snowField(seed, 0, 0);
  const rng = mulberry32(seed + 3);
  for (let k = 0; k < 3; k++) {
    let x = rng() * TILE,
      y = rng() * TILE;
    const a = rng() * 6.283;
    for (let s = 0; s < 7; s++) {
      const ox = Math.round(x + (s & 1 ? 1.5 : -1.5) * Math.sin(a)),
        oy = Math.round(y - (s & 1 ? 1.5 : -1.5) * Math.cos(a));
      const put = (i: number, j: number, c: Col): void => p.set((((ox + i) % TILE) + TILE) % TILE, (((oy + j) % TILE) + TILE) % TILE, c);
      put(0, 0, SNOW[0]);
      put(1, 0, SNOW[1]);
      put(0, 1, SNOW[1]);
      put(-1, -1, SNOW[1]);
      x += Math.cos(a) * 4.4;
      y += Math.sin(a) * 4.4;
    }
  }
  return p;
}

/** Schlittenspur auf dem Trampelpfad: zwei Rillen, dazwischen Tritte. `ew` = verläuft von West nach Ost. */
function sledTrack(ew: boolean): Pix {
  const p = snowField(897, 0, 1, true);
  for (let t = 0; t < TILE; t++) {
    for (const o of [9, 22]) {
      const w = Math.round(Math.sin((t / TILE) * 6.283) * 0.6);
      const put = (a: number, c: Col): void => (ew ? p.set(t, a, c) : p.set(a, t, c));
      put(o + w - 1, SNOW[4]);
      put(o + w, SNOW[0]);
      put(o + w + 1, SNOW[1]);
      put(o + w + 2, SNOW[4]);
    }
  }
  return p;
}

/** Eis mit eingefrorenen Blasen: Perlenschnüre, die auf dem Weg nach oben erstarrt sind. */
function bubbleIce(seed: number): Pix {
  const p = iceSheet(seed, false, 1);
  const rng = mulberry32(seed + 5);
  for (let k = 0; k < 7; k++) {
    const cx = 3 + Math.floor(rng() * 26),
      cy = 3 + Math.floor(rng() * 26);
    const r = 1 + Math.floor(rng() * 3);
    for (let a = 0; a < 16; a++) {
      const x = Math.round(cx + Math.cos((a / 16) * 6.283) * r),
        y = Math.round(cy + Math.sin((a / 16) * 6.283) * r);
      p.set(x, y, a < 8 ? ICE[5] : ICE[4]);
    }
    if (r > 1) p.set(cx - 1, cy - 1, SNOW[5]);
  }
  return p;
}

/** Tiefes, klares Eis: darunter ist es schwarz – und ein Fisch ist mit eingefroren. */
function deepIce(seed: number): Pix {
  const p = iceSheet(seed, true, 0);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.hypot(x - 15.5, y - 15.5);
      if (d < 11 + Math.sin(Math.atan2(y - 15.5, x - 15.5) * 5) * 1.5) {
        const i = y * TILE * 4 + x * 4;
        // dunkler, aber die Sprünge bleiben
        if (p.d[i] < 0x60) p.set(x, y, d < 7 ? hex('#061630') : ICE[0]);
      }
    }
  }
  // Fischgerippe
  p.rect(11, 15, 10, 1, SNOW[3]);
  for (let x = 12; x < 20; x += 2) {
    p.set(x, 14, SNOW[2]);
    p.set(x, 16, SNOW[2]);
  }
  p.rect(20, 14, 3, 3, SNOW[3]);
  p.set(21, 15, hex('#061630'));
  p.set(10, 14, SNOW[2]);
  p.set(10, 16, SNOW[2]);
  return p;
}

/** Stahlboden mit Markierung: gelbe Winkel für eine Stellfläche – oder eine Bodenluke. */
function deckMark(hatch: boolean): Pix {
  const p = deck();
  if (hatch) {
    p.rect(5, 5, 22, 22, IRON[0]);
    p.rect(6, 6, 20, 20, IRON[2]);
    for (let y = 8; y < 24; y += 3) p.rect(8, y, 16, 1, IRON[0]);
    p.rect(6, 6, 20, 1, IRON[4]);
    p.rect(14, 24, 4, 1, VOLT_LO);
    for (const [x, y] of [
      [6, 6],
      [25, 6],
      [6, 25],
      [25, 25],
    ]) {
      p.set(x, y, IRON[4]);
    }
    return p;
  }
  const Y = hex('#c9a227'),
    YD = hex('#7c6414');
  for (let i = 2; i < 11; i++) {
    for (const [x, y] of [
      [i, 2],
      [2, i],
      [TILE - 1 - i, 2],
      [TILE - 3, i],
      [i, TILE - 3],
      [2, TILE - 1 - i],
      [TILE - 1 - i, TILE - 3],
      [TILE - 3, TILE - 1 - i],
    ]) {
      p.set(x, y, (i * 7 + x) % 5 === 0 ? YD : Y);
    }
  }
  return p;
}

/**
 * Der Letzte der Besatzung: im Eisblock erstarrt, die Laterne noch in der Hand – und sie brennt.
 */
function frozenMan(): Pix {
  const p = glacier(901, 2, false, [GLACIER[1], GLACIER[2], GLACIER[3], GLACIER[4], GLACIER[5], SNOW[4]]);
  const rng = mulberry32(902);
  const m = new Pix(TILE, TILE);
  // Parka mit Kapuze, ein Arm hält die Laterne vor sich
  m.ball(15, 8, 4.6, 4.8, [1]);
  m.capsule(15, 15, 15, 24, 5.6, 5, [1]);
  m.capsule(12, 25, 12, 31, 2.4, 2.2, [1]);
  m.capsule(18, 25, 18, 31, 2.4, 2.2, [1]);
  m.capsule(10, 15, 8, 22, 2, 1.8, [1]);
  m.capsule(20, 15, 24, 19, 2, 1.8, [1]);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      if (!m.has(x, y)) continue;
      if (rng() < 0.1) continue;
      const edge = !m.has(x - 1, y) || !m.has(x + 1, y) || !m.has(x, y - 1);
      p.set(x, y, edge ? HULL[1] : y < 13 ? HULL[2] : rng() < 0.2 ? HULL[1] : HULL[2]);
    }
  }
  // Pelzrand der Kapuze, darin das Gesicht im Schatten; die Schneebrille spiegelt
  for (let a = 0; a < 16; a++) p.set(Math.round(15 + Math.cos((a / 16) * 6.283) * 3.4), Math.round(8.5 + Math.sin((a / 16) * 6.283) * 3.4), FUR[2 + (a & 1)]);
  p.rect(13, 7, 5, 4, 0x05070c);
  p.rect(13, 8, 5, 1, GLACIER[4]);
  // die Laterne
  p.rect(24, 19, 3, 1, IRON[4]);
  p.rect(24, 20, 3, 4, WINDOW[2]);
  p.rect(25, 21, 1, 2, WINDOW[3]);
  p.rect(24, 24, 3, 1, IRON[3]);
  // Sprünge im Eis davor
  for (let k = 0; k < 3; k++) {
    let x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * 8);
    for (let s2 = 0; s2 < 20; s2++) {
      p.set(((x % TILE) + TILE) % TILE, y, SNOW[4]);
      y++;
      x += rng() < 0.4 ? 1 : rng() < 0.5 ? -1 : 0;
      if (y >= TILE) break;
    }
  }
  return cornice(p, 903, 3, 0.2, 4);
}

/**
 * Die Warte: ein stählerner Leuchtturm, weiß mit roten Bauchbinden. kind 0 = weißes Blech,
 * 1 = rote Binde, 2 = Bullauge, 3 = Fuß mit Tür, 4 = Laternenraum, 5 = Galerie und Dachkante.
 */
function tower(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(910 + kind);
  const base = kind === 1 ? HULL : [SNOW[0], SNOW[0], SNOW[1], SNOW[2], SNOW[3], SNOW[4]];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 15;
      let i = 4;
      if (lx === 0) i = 5;
      else if (lx === 15) i = 2;
      else if ((y & 15) === 15) i = 2;
      else if ((y & 15) === 0) i = 5;
      else if (rng() < 0.06) i = 3;
      p.set(x, y, base[i]);
    }
  }
  // Nieten und Rostfahnen
  for (let y = 3; y < TILE; y += 16) for (let x = 3; x < TILE; x += 5) p.set(x, y, base[2]);
  for (let k = 0; k < 4; k++) {
    const x = Math.floor(rng() * TILE),
      y0 = Math.floor(rng() * 20);
    for (let y = y0; y < y0 + 4 + rng() * 8; y++) p.set(x, y, kind === 1 ? HULL[1] : hex('#6b5a4c'));
  }
  if (kind === 2) {
    for (let y = 8; y < 24; y++) {
      for (let x = 8; x < 24; x++) {
        const d = Math.hypot(x - 15.5, y - 15.5);
        if (d > 6.6) continue;
        p.set(x, y, d > 5 ? IRON[d > 5.9 ? 1 : 4] : WINDOW[d < 2 ? 3 : d < 3.6 ? 2 : 1]);
      }
    }
    p.rect(15, 11, 1, 10, IRON[1]);
    p.rect(11, 15, 10, 1, IRON[1]);
  } else if (kind === 3) {
    p.rect(8, 6, 16, 26, IRON[0]);
    p.rect(9, 7, 14, 25, IRON[2]);
    p.rect(10, 8, 12, 10, IRON[3]);
    p.rect(10, 20, 12, 10, IRON[3]);
    p.rect(12, 10, 8, 5, WINDOW[0]);
    p.rect(13, 11, 6, 3, WINDOW[1]);
    p.rect(20, 19, 2, 3, IRON[4]);
    for (let x = 8; x < 24; x++) p.set(x, 5, (x & 3) < 2 ? VOLT_LO : IRON[0]);
    for (let x = 0; x < TILE; x++) {
      const h = 3 + Math.round(Math.sin((x / TILE) * 6.283 * 2) * 1.4);
      for (let y = TILE - h; y < TILE; y++) p.set(x, y, SNOW[y === TILE - h ? 5 : 4]);
    }
  } else if (kind === 4) {
    // Laternenraum: Glas rundum, dahinter das Feuer
    p.rect(0, 0, TILE, TILE, IRON[1]);
    for (let x = 0; x < TILE; x++) {
      for (let y = 3; y < 28; y++) {
        if ((x & 7) === 0) continue;
        const t = Math.abs(y - 15) / 13;
        p.set(x, y, t < 0.25 ? emi('#fffbe0') : t < 0.55 ? emi('#ffe9a8') : t < 0.8 ? emi('#ffc45a') : emi('#f09a2e'));
      }
    }
    p.rect(0, 0, TILE, 2, IRON[3]);
    p.rect(0, 28, TILE, 1, IRON[4]);
    p.rect(0, 29, TILE, 3, IRON[2]);
  } else if (kind === 5) {
    // Galerie: Geländer vor dunklem Dach, oben die Schneehaube
    p.rect(0, 0, TILE, TILE, IRON[1]);
    for (let y = 0; y < 14; y++) for (let x = 0; x < TILE; x++) p.set(x, y, HULL[[3, 2, 1, 2][x & 3]]);
    p.rect(0, 14, TILE, 2, IRON[4]);
    for (let x = 0; x < TILE; x += 4) p.rect(x, 16, 1, 14, IRON[3]);
    p.rect(0, 22, TILE, 1, IRON[3]);
    p.rect(0, 30, TILE, 2, IRON[4]);
    cornice(p, 915, 4, 0.3, 5);
  }
  return kind === 0 || kind === 1 || kind === 2 ? rime(p, 916 + kind, 18) : p;
}

/**
 * Die Pistenraupe, bis über die Ketten eingeschneit. kind 0 = Seite mit Laufwerk,
 * 1 = Bug bzw. Heck, 2 = Kabine.
 */
function snowcat(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(920 + kind);
  const O = ramp('#2a1204', '#552608', '#8c4410', '#c2661a', '#e88a2a', '#f5b25a');
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let i = 3;
      if (y === 0) i = 5;
      else if (y === 31 || (x & 15) === 15) i = 1;
      else if ((x & 15) === 0) i = 4;
      else if (rng() < 0.06) i = 2;
      p.set(x, y, O[i]);
    }
  }
  if (kind === 0) {
    // Laufwerk: Kette, Laufrollen
    p.rect(0, 15, TILE, 17, IRON[0]);
    for (let x = 0; x < TILE; x++) {
      p.set(x, 15, x % 4 < 2 ? IRON[3] : IRON[1]);
      p.set(x, 16, IRON[1]);
    }
    for (const cx of [5, 16, 27]) {
      for (let y = 18; y < 29; y++) {
        for (let x = cx - 5; x <= cx + 5; x++) {
          const d = Math.hypot(x - cx, y - 23);
          if (d < 4.6) p.set(x, y, d < 1.5 ? IRON[4] : d > 3.6 ? IRON[3] : IRON[2]);
        }
      }
    }
    p.rect(2, 4, 28, 2, SNOW[4]);
    stencil(p, 'FW 3', 4, 7, SNOW[4], 5);
  } else if (kind === 1) {
    // Bug: Kühlergrill, zwei tote Scheinwerfer, der Räumschild
    p.rect(9, 5, 14, 8, IRON[0]);
    for (let y = 6; y < 12; y += 2) p.rect(10, y, 12, 1, IRON[3]);
    for (const cx of [4, 27]) {
      p.rect(cx - 2, 6, 5, 5, IRON[1]);
      p.rect(cx - 1, 7, 3, 3, GLACIER[4]);
      p.set(cx - 1, 7, SNOW[5]);
    }
    p.rect(0, 17, TILE, 15, IRON[2]);
    p.rect(0, 17, TILE, 1, IRON[4]);
    for (let x = 0; x < TILE; x++) for (let y = 19; y < 22; y++) p.set(x, y, (x + y) % 8 < 4 ? VOLT_LO : IRON[0]);
  } else {
    // Kabine: Scheiben voller Eisblumen, darüber die Dachkante
    p.rect(2, 6, 12, 18, IRON[0]);
    p.rect(18, 6, 12, 18, IRON[0]);
    for (const x0 of [3, 19]) {
      for (let y = 7; y < 23; y++) for (let x = x0; x < x0 + 10; x++) p.set(x, y, rng() < 0.2 + (y - 7) * 0.035 ? SNOW[2 + Math.floor(rng() * 3)] : GLACIER[rng() < 0.6 ? 0 : 1]);
    }
    cornice(p, 925, 4, 0.2, 4);
    return p;
  }
  for (let x = 0; x < TILE; x++) {
    const h = 5 + Math.round(Math.sin((x / TILE) * 6.283 * 2 + kind) * 2 + Math.sin((x / TILE) * 6.283 * 3) * 1);
    for (let y = TILE - h; y < TILE; y++) p.set(x, y, SNOW[y === TILE - h ? 5 : rng() < 0.2 ? 3 : 4]);
  }
  return p;
}

/** Relief in der Gruftwand: eine verhüllte Gestalt, die Hände über der Brust – halb im Eis. */
function cryptRelief(): Pix {
  const p = bricks(931, FROZEN, 16, 8, 0.08, 1);
  p.rect(7, 2, 18, 30, FROZEN[0]);
  p.rect(8, 3, 16, 29, FROZEN[1]);
  const body = [FROZEN[2], FROZEN[3], FROZEN[4], FROZEN[5]];
  p.capsule(16, 16, 16, 31, 5.5, 6.5, body, 0.5);
  p.ball(16, 9, 4.4, 4.8, body, 0.5);
  // Kapuze: das Gesicht ist ein Loch, darin zwei kalte Funken
  p.ball(16, 10, 2.6, 3, [FROZEN[0]]);
  p.set(15, 10, RIME_LO);
  p.set(17, 10, RIME_LO);
  p.line(11, 19, 16, 22, FROZEN[5]);
  p.line(21, 19, 16, 22, FROZEN[5]);
  p.line(11, 20, 16, 23, FROZEN[1]);
  p.line(21, 20, 16, 23, FROZEN[1]);
  for (let y = 24; y < 32; y += 3) p.line(12, y, 20, y + 1, FROZEN[2]);
  return rime(p, 932, 60);
}

/** Deckel eines Sarkophags, von innen aufgebrochen: ein gezacktes Loch, Reif an den Rändern. */
function sarcOpen(): Pix {
  const p = sarcTop(FROZEN, RIME, 871);
  const rng = mulberry32(935);
  for (let y = 4; y < 28; y++) {
    for (let x = 4; x < 28; x++) {
      const a = Math.atan2(y - 15.5, x - 15.5);
      const d = Math.hypot((x - 15.5) * 0.8, y - 15.5);
      const r = 8 + Math.sin(a * 5) * 2.2 + Math.sin(a * 9 + 1) * 1.1;
      if (d < r - 1.2) p.set(x, y, d < r - 4 ? 0x020409 : 0x070c16);
      else if (d < r) p.set(x, y, rng() < 0.5 ? SNOW[4] : FROZEN[5]);
    }
  }
  return rime(p, 936, 30, false);
}

// ---------------------------------------------------------------- Die Hölle

// verbrannter, blutroter Fels; Obsidian mit violettem Schimmer; versengte Erde
const HELLR = ramp('#0e0607', '#1d0c0d', '#301514', '#48201b', '#653226', '#8a4d39');
const OBSID = ramp('#07060b', '#110e19', '#1d192a', '#2d2840', '#453e5c', '#6f688d');
const SCORCH = ramp('#0b0808', '#181011', '#281a19', '#3b2723', '#523830', '#6d4d40');

/** Glühender Riss: läuft von (x, y0) hinab bis y1 – zur Mitte hin breiter und heißer, mit kurzen Seitenästen. */
function emberCrack(p: Pix, rng: () => number, x: number, y0: number, y1: number, dark: Col): void {
  for (let y = y0; y <= y1; y++) {
    const k = 1 - Math.abs((y - y0) / Math.max(1, y1 - y0) - 0.5) * 1.9;
    p.set(x - 1, y, dark);
    p.set(x + 1, y, dark);
    p.set(x, y, k > 0.6 ? HEAT[5] : k > 0.3 ? HEAT[3] : k > 0 ? HEAT[1] : HEAT[0]);
    if (k > 0.45 && rng() < 0.3) {
      const side = rng() < 0.5 ? -1 : 1;
      const n = 1 + Math.floor(rng() * 3);
      for (let j = 1; j <= n; j++) p.set(x + side * j, y - (j >> 1), j === n ? HEAT[0] : HEAT[2]);
      p.set(x + side * (n + 1), y - (n >> 1), dark);
    }
    const r = rng();
    if (r < 0.3) x--;
    else if (r < 0.6) x++;
    x = clamp(x, 3, 28);
  }
}

/** Höllenfels: in Säulen geklüftetes, verbranntes Gestein; mit `veins` ziehen sich glühende Risse hindurch. */
function hellRock(seed: number, veins = 0, R: Col[] = HELLR): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 4, 4),
    b = tileNoise(seed + 2, 8, 8),
    w = tileNoise(seed + 3, 2, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const k = a(u, v) * 0.6 + b(u, v) * 0.4;
      const f = (((u * 3 + (w(u, v) - 0.5) * 1.2) % 1) + 1) % 1;
      let i = 1 + Math.floor(k * 4.4);
      if (f < 0.08) i = 0;
      else if (f < 0.17) i++;
      if (rng() < 0.06) i--;
      p.set(x, y, R[clamp(i, 0, 5)]);
    }
  }
  for (let k = 0; k < veins; k++) emberCrack(p, rng, 6 + Math.floor(rng() * 20), 1 + Math.floor(rng() * 5), 23 + Math.floor(rng() * 8), R[0]);
  return p;
}

/** Ein schreiendes Gesicht, das aus dem Fels drängt. */
const FACE = ['..AAAAA..', '.ABBBBBA.', 'ABBBBBBBC', 'AeeBBeeBC', 'AeeBBeeBC', 'ABBBnBBBC', '.ABBBBBC.', '.ABmmmBC.', '.ABmmmBC.', '..BmmmC..', '...CCC...'];

/** Fels, aus dem die Verdammten schreien: in manchen Augenhöhlen glimmt es noch. */
function hellFaces(seed: number): Pix {
  const p = hellRock(seed);
  const rng = mulberry32(seed * 3 + 1);
  for (const [x0, y0] of [
    [2, 2],
    [18, 6],
    [9, 18],
  ]) {
    const lit = rng() < 0.55;
    const o = rng() < 0.4 ? 1 : 0;
    p.stamp(x0 + Math.floor(rng() * 3), y0 + Math.floor(rng() * 2), FACE, { A: HELLR[5 - o], B: HELLR[4 - o], C: HELLR[2], n: HELLR[1], m: HELLR[0], e: lit ? HEAT[rng() < 0.5 ? 2 : 3] : HELLR[0] });
  }
  return p;
}

/** Krone des Kraterrands: ein Fries aus Fangzähnen, darunter ein Band, in dem es glimmt. */
function hellCrown(seed: number): Pix {
  const p = hellRock(seed, 0);
  const rng = mulberry32(seed + 9);
  for (let x = 0; x < TILE; x++) {
    const lx = x % 8;
    const tip = Math.abs(lx - 3.5);
    for (let y = 0; y < 10; y++) {
      // Zahn: oben spitz, unten breit
      const inside = tip <= 0.5 + y * 0.36;
      p.set(x, y, inside ? HELLR[lx < 3 ? 5 : lx > 4 ? 3 : 4] : HELLR[0]);
    }
    p.set(x, 10, HELLR[0]);
    p.set(x, 11, rng() < 0.75 ? HEAT[rng() < 0.3 ? 3 : 1] : HELLR[1]);
    p.set(x, 12, HELLR[0]);
  }
  return p;
}

/** Geschwärztes Mauerwerk der Hallen. */
function hellBrick(seed: number): Pix {
  const p = bricks(seed, SCORCH, 16, 8, 0.1, 2);
  soot(p, seed + 1, 22);
  return p;
}

/** Relief: eine gehörnte Fratze, in deren Augen und Maul es glüht. */
function hellRelief(): Pix {
  const p = hellBrick(911);
  p.rect(5, 4, 22, 24, SCORCH[0]);
  p.rect(6, 5, 20, 22, SCORCH[1]);
  p.stamp(7, 6, ['A................A', 'AA..............AA', '.AA............AA.', '.AAA..BBBBBB..AAA.', '..AAABBBBBBBBAAA..', '...ABBBBBBBBBBA...', '...BBBBBBBBBBBC...', '...BeeBBBBBBeeC...', '...BBeeBBBBeeBC...', '...BBBBBCCBBBBC...', '...BBBBBCCBBBBC...', '....BBBCCCCBBC....', '....BmBmBBmBmC....', '....BmmmmmmmmC....', '....BBmBmmBmBC....', '.....BBBBBBBC.....', '......BBBBCC......', '.......CCCC.......'], {
    A: SCORCH[5],
    B: SCORCH[4],
    C: SCORCH[2],
    e: HEAT[4],
    m: HEAT[1],
  });
  return p;
}

/** Kerkermauer: zwei Ketten hängen herab, unten die Schellen. */
function hellChains(): Pix {
  const p = hellBrick(913);
  for (const x of [9, 22]) {
    p.rect(x - 1, 2, 3, 2, IRON[4]);
    for (let y = 4; y < 22; y++) {
      const l = (y - 4) % 4;
      if (l === 0 || l === 3) p.set(x, y, IRON[4]);
      else {
        p.set(x - 1, y, IRON[3]);
        p.set(x + 1, y, IRON[2]);
      }
    }
    // Schelle
    p.rect(x - 2, 22, 5, 1, IRON[4]);
    p.rect(x - 2, 23, 1, 3, IRON[3]);
    p.rect(x + 2, 23, 1, 3, IRON[2]);
    p.rect(x - 2, 26, 5, 1, IRON[2]);
  }
  return p;
}

/** Kerkernische: hinter den Stäben glimmt ein Augenpaar. */
function hellCell(): Pix {
  const p = hellBrick(915);
  p.rect(7, 6, 18, 21, SCORCH[5]);
  p.rect(8, 7, 16, 19, hex('#050304'));
  p.set(13, 15, HEAT[3]);
  p.set(14, 15, HEAT[1]);
  p.set(18, 15, HEAT[3]);
  p.set(17, 15, HEAT[1]);
  for (let x = 10; x < 24; x += 4) {
    for (let y = 7; y < 26; y++) {
      p.set(x, y, IRON[4]);
      p.set(x + 1, y, IRON[2]);
    }
  }
  p.rect(8, 16, 16, 1, IRON[3]);
  p.rect(7, 26, 18, 1, SCORCH[1]);
  return p;
}

/** Esse: ein Maul in der Wand, hinter dessen Zähnen die Glut steht. */
function hellForge(): Pix {
  const p = hellBrick(917);
  const fall = lava();
  for (let y = 9; y < 29; y++) {
    for (let x = 6; x < 26; x++) {
      const e = Math.abs(x - 15.5);
      const top = 9 + Math.max(0, e - 5) * 1.3;
      if (y < top) continue;
      if (y < top + 1.5 || e > 8.6) {
        p.set(x, y, SCORCH[5]);
        continue;
      }
      // oben Schwärze, nach unten hin Glut
      if (y < 17) p.set(x, y, hex('#070304'));
      else if (y < 20) p.set(x, y, HEAT[y - 17]);
      else {
        const i = (y * TILE + x) * 4;
        p.d.set(fall.d.subarray(i, i + 4), i);
      }
    }
  }
  // Zähne
  for (let x = 8; x < 24; x += 4) {
    p.rect(x, 11, 2, 4, SCORCH[4]);
    p.set(x, 15, SCORCH[4]);
    p.rect(x + 1, 26, 2, 3, SCORCH[3]);
  }
  p.rect(5, 29, 22, 1, SCORCH[5]);
  p.rect(5, 30, 22, 1, SCORCH[1]);
  return p;
}

/** Pfeiler aus Obsidian: in den Kanneluren steht die Glut. */
function hellPillar(top: boolean): Pix {
  const p = pillar(top, OBSID);
  for (let x = 3; x < TILE; x += 8) {
    for (let y = top ? 0 : 2; y < (top ? 14 : 10); y++) p.set(x, y, y % 5 === 4 ? OBSID[1] : HEAT[y % 5 === 2 ? 2 : 1]);
    if (!top) for (let y = 17; y < 24; y++) p.set(x, y, y % 5 === 4 ? OBSID[1] : HEAT[y % 5 === 1 ? 2 : 0]);
  }
  return p;
}

/**
 * Verbrannte Erde: aufgerissener Boden – in manchen Rissen glimmt es. `glow`: wie viel der Risse
 * (0..1); `bones`: so viel Gebein liegt in der Asche.
 */
function scorched(seed: number, glow: number, bones = 0): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const n1 = tileNoise(seed + 1, 4, 4),
    n2 = tileNoise(seed + 2, 8, 8),
    w1 = tileNoise(seed + 3, 3, 3),
    w2 = tileNoise(seed + 4, 3, 3),
    hot = tileNoise(seed + 5, 2, 2),
    grain = tileNoise(seed + 6, 16, 16);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const wu = u + (w1(u, v) - 0.5) * 0.35,
        wv = v + (w2(u, v) - 0.5) * 0.35;
      const n = n1(wu, wv) * 0.6 + n2(wu, wv) * 0.4;
      // wo das Rauschen durch die Mitte läuft, klafft ein Riss
      const crack = 1 - Math.abs(n - 0.5) * 16;
      let c: Col;
      if (crack > 0.3) {
        const h = hot(u, v);
        c = h > 1 - glow ? (crack > 0.75 ? HEAT[h > 1 - glow * 0.5 ? 3 : 2] : HEAT[0]) : SCORCH[0];
      } else {
        let i = 1 + Math.floor((n * 0.6 + grain(u, v) * 0.5) * 3.6);
        if (crack > 0) i--;
        if (rng() < 0.05) i++;
        c = SCORCH[clamp(i, 1, 4)];
      }
      p.set(x, y, c);
    }
  }
  // Ascheflocken
  for (let i = 0; i < 12; i++) p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), ASHES[rng() < 0.6 ? 0 : 1]);
  for (let i = 0; i < bones; i++) {
    const x = 2 + Math.floor(rng() * 26),
      y = 2 + Math.floor(rng() * 26);
    if (i % 3 === 0) {
      // Schädel von oben
      p.rect(x, y, 4, 4, BONE[3]);
      p.rect(x, y, 3, 3, BONE[4]);
      p.set(x + 1, y + 3, BONE[0]);
      p.set(x + 3, y + 3, BONE[0]);
      p.set(x + 4, y + 1, BONE[2]);
    } else {
      // Langknochen, schräg
      const dx = rng() < 0.5 ? 1 : -1,
        len = 4 + Math.floor(rng() * 4);
      for (let k = 0; k < len; k++) p.set(x + k * dx, y + (k >> 1), k === 0 || k === len - 1 ? BONE[5] : BONE[3]);
      p.set(x, y + 1, BONE[4]);
      p.set(x + (len - 1) * dx, y + ((len - 1) >> 1) - 1, BONE[4]);
    }
  }
  return p;
}

/** Obsidianplatten der Stufenpyramide; mit `glyph` ist ein Zeichen eingelassen, das schwach glimmt. */
function hellSlab(seed: number, glyph = false): Pix {
  const p = bricks(seed, OBSID, 16, 16, 0.1, 2);
  const rng = mulberry32(seed + 5);
  // der Glanz des Glases: kurze helle Schrammen
  for (let i = 0; i < 7; i++) {
    const x = Math.floor(rng() * 28),
      y = Math.floor(rng() * 30);
    for (let k = 0; k < 3; k++) p.set(x + k, y + k, OBSID[5]);
  }
  if (glyph) p.stamp(20, 4, RUNES[2], { X: HEAT[1] });
  return p;
}

/** Runenring um den Altar: eine Raute, in der die Glut steht. */
function hellRune(): Pix {
  const p = bricks(931, OBSID, 16, 16, 0.08, 0);
  const cx = 15.5,
    cy = 15.5;
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.abs(x - cx) + Math.abs(y - cy);
      if (d > 9.5 && d < 12.5) p.set(x, y, OBSID[0]);
      if (d > 10.2 && d < 11.8) p.set(x, y, HEAT[3]);
      if (d < 2.2) p.set(x, y, HEAT[5]);
      else if (d < 3.6) p.set(x, y, OBSID[0]);
    }
  }
  for (const [x, y] of [
    [15, 7],
    [16, 7],
    [15, 24],
    [16, 24],
    [7, 15],
    [7, 16],
    [24, 15],
    [24, 16],
  ]) {
    p.set(x, y, HEAT[2]);
  }
  return p;
}

/**
 * Stirn der Pyramidenstufen: Obsidianquader, durch die ein Band aus Glut läuft. Von einer Stufe
 * sieht man die obere Hälfte – das Band liegt dort, damit die Pyramide von weitem in Ringen glüht.
 */
function hellTier(): Pix {
  const p = bricks(933, OBSID, 16, 16, 0.08, 1);
  for (let half = 0; half < 2; half++) {
    const o = half * 16;
    for (let x = 0; x < TILE; x++) {
      p.set(x, o, OBSID[5]);
      p.set(x, o + 1, OBSID[x % 16 === 15 ? 1 : 4]);
      p.set(x, o + 5, OBSID[0]);
      p.set(x, o + 6, x % 8 === 7 ? OBSID[1] : HEAT[x % 8 === 3 ? 4 : 2]);
      p.set(x, o + 7, x % 8 === 7 ? OBSID[1] : HEAT[0]);
      p.set(x, o + 8, OBSID[0]);
      p.set(x, o + 15, OBSID[0]);
    }
    // Zeichen zwischen den Fugen
    for (let k = 0; k < 2; k++) p.stamp(4 + k * 16, o + 10, ['X.X.X', '.XXX.', 'X.X.X'], { X: HEAT[0] });
  }
  return p;
}

/** Klippe der Terrassen und Kanten im Fels: oben die Trittkante, darunter Gestein. */
function hellCliff(seed: number, veins: number): Pix {
  const p = hellRock(seed, veins);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, HELLR[5]);
    p.set(x, 1, HELLR[x % 8 === 7 ? 2 : 4]);
    p.set(x, 2, HELLR[x % 8 === 7 ? 1 : 3]);
    p.set(x, 3, HELLR[0]);
  }
  return p;
}

/** Stufen aus Obsidian. */
function hellStep(): Pix {
  const rng = mulberry32(937);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 7,
        ly = y & 7;
      let i = 3 + ((((x >> 3) * 5 + (y >> 3) * 3) % 3) === 0 ? 1 : 0);
      if (lx === 7 || ly === 7) i = 1;
      else if (lx === 0 || ly === 0) i++;
      else if (rng() < 0.12) i--;
      p.set(x, y, OBSID[clamp(i, 0, 5)]);
    }
  }
  return p;
}

/**
 * Obsidiannadel: 0 = glatte Facetten, 1 = mit einem Schlitz, hinter dem es glüht, 2 = die Spitze
 * mit ihrem Zackenkranz.
 */
function hellSpire(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(941 + kind);
  const prof = [1, 2, 4, 5, 3, 2, 3, 4, 2, 1, 2, 3, 5, 4, 2, 1];
  const warp = tileNoise(945 + kind, 2, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const sx = Math.floor(x + (warp(x / TILE, y / TILE) - 0.5) * 5 + TILE) % 16;
      let i = prof[sx];
      if (rng() < 0.05) i--;
      p.set(x, y, OBSID[clamp(i, 0, 5)]);
    }
  }
  if (kind === 1) {
    // Schlitz mit Glut: ein schmales, hohes Auge
    for (let y = 6; y < 26; y++) {
      const k = 1 - Math.abs(y - 15.5) / 10;
      const hw = k > 0.5 ? 2 : 1;
      p.rect(15 - hw, y, hw * 2 + 2, 1, OBSID[0]);
      p.rect(16 - hw, y, hw * 2, 1, k > 0.6 ? HEAT[4] : k > 0.25 ? HEAT[2] : HEAT[0]);
    }
    p.rect(15, 14, 2, 4, HEAT[6]);
  } else if (kind === 2) {
    for (let x = 0; x < TILE; x++) {
      const lx = x % 8;
      const tip = Math.abs(lx - 3.5);
      for (let y = 0; y < 12; y++) p.set(x, y, tip <= 0.5 + y * 0.3 ? OBSID[lx < 3 ? 5 : lx > 4 ? 2 : 4] : OBSID[0]);
      p.set(x, 12, OBSID[0]);
      p.set(x, 13, x % 4 === 3 ? OBSID[1] : HEAT[3]);
      p.set(x, 14, x % 4 === 3 ? OBSID[1] : HEAT[1]);
      p.set(x, 15, OBSID[0]);
    }
  }
  return p;
}

/** Feuerschale: ein Block aus Obsidian mit vergitterter Öffnung, hinter der die Kohlen glühen – bzw. ihre Oberseite. */
function hellBrazier(top: boolean): Pix {
  const p = bricks(951, OBSID, 16, 16, 0.08, 0);
  const coals = lava();
  if (top) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const d = Math.max(Math.abs(x - 15.5), Math.abs(y - 15.5));
        if (d > 13.5) p.set(x, y, IRON[d > 15 ? 1 : 4]);
        else if (d > 11.5) p.set(x, y, IRON[2]);
        else {
          const i = (y * TILE + x) * 4;
          p.d.set(coals.d.subarray(i, i + 4), i);
          // dunkle Kruste wird zu glühender Kohle
          if (p.d[i + 3] === 255) p.set(x, y, HEAT[(x * 7 + y * 3) % 3]);
        }
      }
    }
    return p;
  }
  for (let x = 0; x < TILE; x++) {
    // eiserner Rand der Schale
    p.set(x, 0, IRON[4]);
    p.set(x, 1, IRON[3]);
    p.set(x, 2, IRON[1]);
    p.set(x, 3, x % 4 === 1 ? IRON[4] : IRON[2]);
    p.set(x, 4, IRON[0]);
    p.set(x, 30, OBSID[4]);
    p.set(x, 31, OBSID[0]);
  }
  p.rect(7, 9, 18, 15, OBSID[0]);
  for (let y = 10; y < 23; y++) {
    for (let x = 8; x < 24; x++) {
      const i = (y * TILE + x) * 4;
      p.d.set(coals.d.subarray(i, i + 4), i);
      if (p.d[i + 3] === 255) p.set(x, y, HEAT[(x + y) % 2]);
    }
  }
  for (let x = 10; x < 24; x += 4) p.rect(x, 10, 1, 13, IRON[3]);
  p.rect(8, 16, 16, 1, IRON[2]);
  return p;
}

/**
 * Das Höllentor: eiserne Torflügel mit Nieten und Bändern – unter ihnen dringt Licht hervor.
 * `top`: der Sturz darüber, von dem Fangzähne herabhängen.
 */
function hellGate(top: boolean, upper = false): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 961 : upper ? 964 : 962);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const plank = x % 8;
      let i = plank === 0 ? 0 : plank === 1 ? 3 : plank === 7 ? 1 : 2;
      if (rng() < 0.07) i = Math.max(0, i - 1);
      p.set(x, y, IRON[i]);
    }
  }
  if (top) {
    const r = hellBrick(963);
    for (let y = 0; y < 16; y++) for (let x = 0; x < TILE; x++) p.d.set(r.d.subarray((y * TILE + x) * 4, (y * TILE + x) * 4 + 4), (y * TILE + x) * 4);
    for (let x = 0; x < TILE; x++) {
      p.set(x, 14, HEAT[x % 6 === 2 ? 3 : 1]);
      p.set(x, 15, SCORCH[0]);
      p.set(x, 16, SCORCH[5]);
      p.set(x, 17, SCORCH[3]);
      // Fangzähne
      const lx = x % 8;
      const len = 9 - Math.abs(lx - 3.5) * 2.3;
      for (let y = 18; y < 18 + len; y++) p.set(x, y, BONE[lx < 3 ? 4 : lx > 4 ? 2 : 3]);
    }
    return p;
  }
  // Bänder mit Nieten
  for (const y of [4, 15, 25]) {
    for (let x = 0; x < TILE; x++) {
      p.set(x, y, IRON[4]);
      p.set(x, y + 1, IRON[2]);
      p.set(x, y + 2, IRON[0]);
    }
    for (let x = 3; x < TILE; x += 8) p.set(x, y + 1, hex('#8a8aa6'));
  }
  if (upper) {
    // der obere Torflügel: ein großer gehörnter Schädel aus Eisen, in dessen Augen es glüht
    p.stamp(
      6,
      6,
      [
        'A..................A',
        'AA................AA',
        'AAB..............BAA',
        '.AAB............BAA.',
        '.AAABBBBBBBBBBBBAAA.',
        '..ABBCCCCCCCCCCBBA..',
        '..BCCCCCCCCCCCCCCB..',
        '..BCeeeCCCCCCeeeCB..',
        '..BCeEeeCCCCeeEeCB..',
        '..BCCeeeCCCCeeeCCB..',
        '..BCCCCCCmmCCCCCCB..',
        '...BCCCCmmmmCCCCB...',
        '...BCCCCCCCCCCCCB...',
        '....BCmCmCCmCmCB....',
        '....BCmCmCCmCmCB....',
        '.....BBBBBBBBBB.....',
      ],
      { A: IRON[5], B: IRON[4], C: IRON[3], e: HEAT[2], E: HEAT[5], m: IRON[0] },
    );
    return p;
  }
  // Beschlag: ein gehörnter Schädel
  p.stamp(11, 7, ['A........A', 'AA......AA', '.ABBBBBBA.', '.BeeBBeeB.', '.BBBCCBBB.', '..BmBBmB..', '...BBBB...'], { A: IRON[4], B: IRON[3], C: IRON[1], e: HEAT[2], m: IRON[0] });
  // unter dem Tor dringt es hervor
  for (let x = 0; x < TILE; x++) {
    p.set(x, 28, IRON[0]);
    p.set(x, 29, HEAT[0]);
    p.set(x, 30, HEAT[rng() < 0.4 ? 3 : 2]);
    p.set(x, 31, HEAT[rng() < 0.4 ? 5 : 4]);
  }
  return p;
}

/** Basaltsäulen im Glutsee: sechseckige Stängel von der Seite (unten leckt die Glut) bzw. von oben. */
function hellColumn(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 971 : 972);
  if (top) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        // Wabenmuster: versetzte Reihen
        const row = Math.floor(y / 8);
        const lx = (x + (row & 1 ? 5 : 0)) % 10,
          ly = y % 8;
        const edge = ly === 0 || lx === 0 || (ly === 7 && (lx < 2 || lx > 8));
        const i = 2 + ((row * 3 + Math.floor((x + (row & 1 ? 5 : 0)) / 10)) % 3);
        p.set(x, y, edge ? BASALT[0] : BASALT[clamp(i - (rng() < 0.1 ? 1 : 0), 1, 5)]);
      }
    }
    return p;
  }
  let x = 0;
  while (x < TILE) {
    const w = Math.min(TILE - x, 4 + Math.floor(rng() * 4));
    const sh = 2 + Math.floor(rng() * 3);
    const cut = Math.floor(rng() * 5);
    for (let i = 0; i < w; i++) {
      for (let y = 0; y < TILE; y++) {
        let c = BASALT[i === 0 ? 0 : i === 1 ? Math.min(5, sh + 1) : i === w - 1 ? sh - 1 : sh];
        if (y < cut) c = BASALT[0];
        else if (y === cut) c = BASALT[5];
        // am Fuß glüht der Stein
        if (y > 27 && i > 0) c = HEAT[y - 28 + (rng() < 0.3 ? 1 : 0)];
        p.set(x + i, y, c);
      }
    }
    x += w;
  }
  return p;
}

/** Brüstung und Bordstein der Terrassen: dunkle Quader mit heller Kante. */
function hellLow(): Pix {
  const p = bricks(981, OBSID, 16, 8, 0.1, 2);
  for (let x = 0; x < TILE; x++) {
    for (const o of [0, 16, 24]) {
      p.set(x, o, OBSID[5]);
      p.set(x, o + 1, OBSID[x % 16 === 15 ? 1 : 4]);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Das Tech-Labor

/** Stahl der Sockel und Böden, helle Verkleidung der Wände, dunkle Gehäuse */
const LABR = ramp('#0a0f16', '#141d29', '#22303f', '#34475a', '#4c6278', '#6d859b');
const PANEL = ramp('#1b242e', '#2e3b48', '#465564', '#62727f', '#8494a0', '#aebbc4');
const LABD = ramp('#06090e', '#0d131b', '#161f2a', '#22303d', '#314353', '#455a6d');
const HAZ = ramp('#5c440c', '#96721a', '#c99a1e', '#ecc23e');
/** Lichtbänder und Kernglühen – und das Grün der Nährlösung */
const TEAL = ['#0a3a44', '#12677a', '#1fb4d2', '#4df3ff', '#d8fdff'].map((c) => emi(c));
const BIO = ['#06301c', '#0c5a35', '#18a05a', '#4dff8c', '#d2ffe2'].map((c) => emi(c));
const LED = [emi('#4dff8c'), emi('#4df3ff'), emi('#ffb52e'), emi('#ff3b30')];

/** Warnstreifen: schräg, gelb auf schwarz */
function hazard(p: Pix, x0: number, y0: number, w: number, h: number): void {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) p.set(x, y, (x + y) % 8 < 4 ? HAZ[2] : LABD[0]);
}

/**
 * Wandverkleidung des Labors: Stahlplatten mit Fugen und Nieten. kind 0 = Sockel mit dem Lichtband
 * am Boden, 1 = Sockel mit Lüftungsgitter, 2 = helles Mittelfeld, 3 = Mittelfeld mit Lichtband,
 * 4 = dunkle Rippen (im unteren Teil das Lichtband, das die Korridore unter der Decke säumt),
 * 5 = Rippen mit Rohren davor.
 */
function labWall(seed: number, kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const R = kind >= 4 ? LABD : kind >= 2 ? PANEL : LABR;
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 15;
      let i = 3;
      if (lx === 0) i = 4;
      else if (lx === 15) i = 1;
      else if (lx === 14 || rng() < 0.05) i = 2;
      p.set(x, y, R[i]);
    }
  }
  const rivets = (y: number): void => {
    for (const x of [2, 12, 18, 28]) {
      p.set(x, y, R[5]);
      p.set(x, y + 1, R[1]);
    }
  };
  if (kind <= 1) {
    p.rect(0, 0, TILE, 1, R[5]);
    p.rect(0, 1, TILE, 1, R[1]);
    rivets(4);
    p.rect(0, 13, TILE, 1, R[1]);
    p.rect(0, 14, TILE, 1, R[4]);
    // Fußleiste: dunkel, darin das Lichtband
    p.rect(0, 24, TILE, 8, LABD[1]);
    p.rect(0, 24, TILE, 1, LABD[4]);
    for (let x = 0; x < TILE; x++) {
      if (x % 8 >= 6) continue;
      p.set(x, 27, TEAL[2]);
      p.set(x, 28, TEAL[1]);
    }
    p.rect(0, 31, TILE, 1, LABD[0]);
    if (kind === 1) {
      p.rect(8, 16, 16, 7, LABD[0]);
      for (let y = 17; y < 22; y += 2) {
        p.rect(9, y, 14, 1, LABD[4]);
        p.rect(9, y + 1, 14, 1, LABD[1]);
      }
      for (const [x, y] of [
        [8, 16],
        [23, 16],
        [8, 22],
        [23, 22],
      ]) {
        p.set(x, y, R[5]);
      }
    } else rivets(18);
  } else if (kind <= 3) {
    p.rect(0, 0, TILE, 1, R[1]);
    p.rect(0, 1, TILE, 1, R[5]);
    p.rect(0, 30, TILE, 1, R[2]);
    p.rect(0, 31, TILE, 1, R[0]);
    rivets(4);
    rivets(26);
    if (kind === 3) {
      p.rect(0, 13, TILE, 6, LABD[1]);
      p.rect(0, 13, TILE, 1, LABD[4]);
      p.rect(0, 15, TILE, 1, TEAL[3]);
      p.rect(0, 16, TILE, 1, TEAL[2]);
      for (let x = 7; x < TILE; x += 16) p.rect(x, 14, 2, 4, LABD[3]);
    } else {
      // ein Typenschild und ein paar Kratzer
      p.rect(19, 12, 8, 5, R[1]);
      p.rect(20, 13, 6, 3, HAZ[2]);
      p.rect(21, 14, 4, 1, LABD[0]);
      for (let k = 0; k < 3; k++) {
        const x = 2 + Math.floor(rng() * 10),
          y = 8 + Math.floor(rng() * 16);
        p.line(x, y, x + 2, y + 2, R[2]);
      }
    }
  } else {
    for (let y = 0; y < TILE; y += 4) {
      p.rect(0, y, TILE, 1, R[4]);
      p.rect(0, y + 3, TILE, 1, R[0]);
    }
    if (kind === 4) {
      p.rect(0, 16, TILE, 1, R[5]);
      p.rect(0, 19, TILE, 7, LABD[0]);
      p.rect(0, 21, TILE, 1, TEAL[2]);
      p.rect(0, 22, TILE, 1, TEAL[3]);
      p.rect(0, 23, TILE, 1, TEAL[1]);
      for (let x = 15; x < TILE; x += 16) p.rect(x, 19, 2, 7, R[3]);
    } else {
      // ein dickes Rohr aus Kupfer, ein dünnes aus Stahl, zwei Schellen
      for (let y = 5; y < 11; y++) p.rect(0, y, TILE, 1, COPPER[[1, 3, 5, 4, 2, 0][y - 5]]);
      for (let y = 14; y < 17; y++) p.rect(0, y, TILE, 1, IRON[[4, 3, 1][y - 14]]);
      for (const x of [6, 22]) {
        p.rect(x, 4, 3, 8, COPPER[2]);
        p.rect(x, 4, 1, 8, COPPER[4]);
        p.rect(x + 1, 13, 2, 5, IRON[2]);
      }
    }
  }
  return p;
}

/** Beobachtungsfenster: dahinter ein dunkler Raum, in dem etwas grün glimmt. */
function labWindow(): Pix {
  const p = labWall(2101, 2);
  p.rect(3, 5, 26, 21, LABD[0]);
  p.rect(4, 6, 24, 19, LABD[3]);
  const night = hex('#04100c');
  for (let y = 7; y < 24; y++) {
    for (let x = 5; x < 27; x++) {
      const d = Math.hypot(x - 19, (y - 17) * 1.3);
      p.set(x, y, d < 2.6 ? BIO[2] : d < 5 ? BIO[1] : d < 8 ? BIO[0] : night);
    }
  }
  // Spiegelung im Glas, Mittelsprosse
  p.line(7, 20, 12, 9, hex('#1a3a34'));
  p.line(9, 21, 13, 12, hex('#12261f'));
  p.rect(15, 6, 2, 19, LABD[2]);
  p.rect(15, 6, 1, 19, LABD[4]);
  return p;
}

/** Serverschrank: Einschübe mit Lüftungsschlitzen und Lämpchen; `upper` ist die obere Hälfte mit dem Deckel. */
function labServer(seed: number, upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  for (const ox of [0, 16]) {
    p.rect(ox, 0, 16, TILE, LABD[2]);
    p.rect(ox, 0, 1, TILE, LABD[4]);
    p.rect(ox + 15, 0, 1, TILE, LABD[0]);
    for (let y = upper ? 4 : 1; y < TILE - (upper ? 1 : 5); y += 4) {
      p.rect(ox + 2, y, 12, 3, LABD[0]);
      p.rect(ox + 2, y, 12, 1, LABD[3]);
      for (let x = ox + 7; x < ox + 13; x += 2) p.set(x, y + 1, LABD[2]);
      const n = rng();
      p.set(ox + 3, y + 1, LED[n < 0.5 ? 0 : n < 0.78 ? 1 : n < 0.92 ? 2 : 3]);
      if (rng() < 0.5) p.set(ox + 5, y + 1, LED[rng() < 0.6 ? 1 : 0]);
    }
  }
  if (upper) {
    p.rect(0, 0, TILE, 2, LABD[4]);
    p.rect(0, 2, TILE, 1, LABD[0]);
  } else {
    p.rect(0, 28, TILE, 4, LABD[1]);
    p.rect(0, 28, TILE, 1, LABD[3]);
    for (let x = 2; x < TILE; x += 8) p.rect(x, 30, 4, 1, TEAL[1]);
  }
  return p;
}

/** Generator: Kupferwicklungen hinter Gitterstäben; oben ein Bernsteinlicht, unten Warnstreifen. */
function labGen(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  p.rect(0, 0, TILE, TILE, LABD[2]);
  p.rect(0, 0, 1, TILE, LABD[4]);
  p.rect(31, 0, 1, TILE, LABD[0]);
  const y0 = upper ? 7 : 1,
    y1 = upper ? 31 : 23;
  p.rect(4, y0 - 1, 24, y1 - y0 + 2, LABD[0]);
  for (let y = y0; y < y1; y++) for (let x = 5; x < 27; x++) p.set(x, y, COPPER[[1, 3, 5, 3][y & 3] - (x === 5 || x === 26 ? 1 : 0)]);
  for (const x of [10, 16, 21]) p.rect(x, y0 - 1, 1, y1 - y0 + 2, LABD[1]);
  if (upper) {
    p.rect(0, 0, TILE, 2, LABD[4]);
    p.rect(0, 2, TILE, 1, LABD[0]);
    p.rect(13, 3, 6, 2, LED[2]);
  } else {
    hazard(p, 1, 25, 30, 4);
    p.rect(0, 29, TILE, 3, LABD[1]);
  }
  return p;
}

/** Konsole in der Wand: ein Schirm mit Messkurve, darunter das Pult. */
function labMonitor(): Pix {
  const p = labWall(2111, 0);
  p.rect(5, 3, 22, 15, LABD[0]);
  p.rect(6, 4, 20, 13, emi('#062a2e'));
  for (let x = 7; x < 25; x++) p.set(x, 11 + Math.round(Math.sin(x * 0.9) * (x > 12 && x < 20 ? 3.4 : 1)), BIO[3]);
  for (let k = 0; k < 3; k++) p.rect(7, 5 + k * 2, 4 + ((k * 7) % 5), 1, TEAL[2]);
  p.rect(22, 5, 3, 2, LED[3]);
  p.rect(4, 19, 24, 3, LABD[3]);
  p.rect(4, 19, 24, 1, LABD[5]);
  for (let x = 6; x < 26; x += 2) p.set(x, 20, x % 6 === 0 ? LED[2] : LABD[1]);
  return p;
}

/** Schott: zwei Stahlflügel mit Riegeln; unten Warnstreifen, oben (`upper`) das rote Sperrlicht. */
function labDoor(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) p.set(x, y, x === 15 || x === 16 ? LABR[0] : x === 14 || x === 17 ? LABR[4] : LABR[(y >> 2) & 1 ? 3 : 2]);
  }
  p.rect(0, 0, 2, TILE, LABD[1]);
  p.rect(30, 0, 2, TILE, LABD[1]);
  p.rect(2, 0, 1, TILE, LABD[4]);
  if (upper) {
    p.rect(0, 0, TILE, 4, LABD[1]);
    p.rect(0, 4, TILE, 1, LABD[4]);
    p.rect(9, 7, 14, 3, LABD[0]);
    p.rect(10, 8, 12, 1, BEACON);
  } else {
    hazard(p, 3, 22, 27, 6);
    p.rect(0, 28, TILE, 4, LABD[1]);
  }
  for (const y of upper ? [15, 25] : [5, 14]) {
    p.rect(10, y, 12, 3, LABD[4]);
    p.rect(10, y + 2, 12, 1, LABD[0]);
    p.rect(15, y, 2, 3, LABD[2]);
  }
  return p;
}

/** Sektorschild: Schablonenschrift auf hellem Feld, darunter ein Balken in der Farbe des Sektors. */
function labMark(text: string, bar: Col, seed: number): Pix {
  const p = labWall(seed, 2);
  p.rect(1, 7, 30, 17, LABD[1]);
  p.rect(2, 8, 28, 15, PANEL[5]);
  let cx = Math.floor((TILE - (text.length * 6 - 1)) / 2);
  for (const ch of text) {
    const g = FONT['f_' + ch];
    if (g) for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) if (g.has(i, j)) p.set(cx + i, 10 + j, LABD[0]);
    cx += 6;
  }
  p.rect(3, 19, 26, 3, bar);
  return p;
}

/**
 * Brutbehälter in der Wand: Nährlösung hinter Glas, darin hängt, was das Labor gezüchtet hat.
 * Zwei Kacheln hoch – unten Rumpf und Sockel, oben (`upper`) Kopf, Schläuche und Deckel.
 */
function labTank(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(upper ? 2122 : 2121);
  for (let y = 0; y < TILE; y++) {
    for (let x = 3; x < 29; x++) {
      const d = Math.abs(x - 15.5) / 13;
      p.set(x, y, d < 0.35 ? BIO[2] : d < 0.75 ? BIO[1] : BIO[0]);
    }
  }
  p.rect(0, 0, 3, TILE, LABD[2]);
  p.rect(2, 0, 1, TILE, LABD[4]);
  p.rect(29, 0, 3, TILE, LABD[2]);
  p.rect(29, 0, 1, TILE, LABD[0]);
  const dark = hex('#03170d');
  if (upper) {
    p.rect(0, 0, TILE, 5, LABD[2]);
    p.rect(0, 4, TILE, 1, LABD[4]);
    p.rect(0, 5, TILE, 1, LABD[0]);
    for (let x = 4; x < 28; x += 4) p.rect(x, 1, 2, 2, x & 4 ? HAZ[2] : LABD[0]);
    p.line(12, 6, 14, 13, dark);
    p.line(20, 6, 18, 13, dark);
    p.disc(16, 17, 5, 5.5, dark);
    p.rect(13, 16, 2, 2, BIO[4]);
    p.rect(18, 16, 2, 2, BIO[4]);
    p.disc(16, 28, 8, 5, dark);
  } else {
    p.disc(16, 5, 7.5, 8, dark);
    for (const [ax, bx] of [
      [8, 6],
      [9, 7],
      [23, 25],
      [24, 26],
    ]) {
      p.line(ax, 0, bx, 13, dark);
    }
    p.rect(12, 11, 3, 10, dark);
    p.rect(17, 11, 3, 10, dark);
    p.rect(11, 20, 4, 2, dark);
    p.rect(17, 20, 4, 2, dark);
    p.rect(0, 25, TILE, 7, LABD[2]);
    p.rect(0, 25, TILE, 1, LABD[4]);
    for (let x = 0; x < TILE; x++) if ((x + 1) % 8 < 5) p.set(x, 28, BIO[3]);
    p.rect(0, 31, TILE, 1, LABD[0]);
  }
  // Blasen steigen an den Rändern auf
  for (let k = 0; k < 8; k++) {
    const x = rng() < 0.5 ? 4 + Math.floor(rng() * 3) : 25 + Math.floor(rng() * 3);
    p.set(x, (upper ? 7 : 1) + Math.floor(rng() * 22), BIO[k % 3 === 0 ? 4 : 3]);
  }
  return p;
}

/** Sender einer Laserschranke: ein Gehäuse mit zwei roten Linsen zwischen Warnstreifen. */
function labEmitter(): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, LABR[x === 0 ? 4 : x === 31 ? 1 : 3]);
  hazard(p, 2, 0, 5, TILE);
  hazard(p, 25, 0, 5, TILE);
  p.rect(9, 0, 14, TILE, LABD[1]);
  p.rect(9, 0, 1, TILE, LABD[4]);
  p.rect(22, 0, 1, TILE, LABD[0]);
  for (const cy of [9.5, 23.5]) {
    p.disc(16, cy, 4.5, 4.5, LABD[4]);
    p.disc(16, cy, 3.4, 3.4, LABD[0]);
    p.disc(16, cy, 2.3, 2.3, emi('#a8140e'));
    p.disc(16, cy, 1.2, 1.2, BEACON);
  }
  return p;
}

/** Bodenplatten: vier je Kachel, verschraubt. kind 1 = Schleifspuren, 2 = Bodenklappe mit Warnecken. */
function labFloor(seed: number, kind: number, R: Col[] = LABR): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 15,
        ly = y & 15;
      let i = 2;
      if (lx === 15 || ly === 15) i = 0;
      else if (lx === 0 || ly === 0) i = 3;
      else if (rng() < 0.07) i = 1;
      p.set(x, y, R[i]);
    }
  }
  for (const ox of [0, 16]) {
    for (const oy of [0, 16]) {
      for (const [a, b] of [
        [2, 2],
        [13, 2],
        [2, 13],
        [13, 13],
      ]) {
        p.set(ox + a, oy + b, R[4]);
      }
    }
  }
  if (kind === 1) {
    for (let k = 0; k < 5; k++) {
      const x = 3 + Math.floor(rng() * 20),
        y = 3 + Math.floor(rng() * 24);
      p.line(x, y, x + 4 + Math.floor(rng() * 5), y + (rng() < 0.5 ? 1 : -1), R[1]);
    }
  } else if (kind === 2) {
    p.rect(8, 8, 16, 16, R[0]);
    p.rect(9, 9, 14, 14, R[3]);
    p.rect(10, 10, 12, 12, R[2]);
    for (const [x, y] of [
      [9, 9],
      [20, 9],
      [9, 20],
      [20, 20],
    ]) {
      p.rect(x, y, 3, 3, HAZ[2]);
    }
    p.rect(14, 15, 4, 2, R[0]);
  }
  return p;
}

/** Korridorboden mit Leitlinie: ein gestricheltes Lichtband, längs (`ew`: quer) durch die Kachel. */
function labLane(ew: boolean): Pix {
  const p = labFloor(2141, 0, LABD);
  for (let t = 0; t < TILE; t++) {
    const on = t % 16 < 11;
    for (const k of [14, 15, 16, 17]) {
      const c = k === 14 || k === 17 ? LABD[0] : on ? TEAL[k === 15 ? 3 : 2] : LABD[1];
      if (ew) p.set(t, k, c);
      else p.set(k, t, c);
    }
  }
  return p;
}

/** Schwelle einer Laserschranke: Warnstreifen, abgewetzt. */
function labHazard(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(2145);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) p.set(x, y, (x + y) % 16 < 8 ? HAZ[rng() < 0.14 ? 1 : 2] : LABD[rng() < 0.1 ? 2 : 1]);
  }
  for (let k = 0; k < 30; k++) p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), LABD[2]);
  return p;
}

/** Gitterrost über dem Kühlkreislauf: darunter glimmt es türkis. */
function labGrate(): Pix {
  const p = new Pix(TILE, TILE);
  const n = tileNoise(2147, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const hole = x % 4 >= 1 && x % 4 <= 2 && y % 4 >= 1 && y % 4 <= 2;
      if (hole) {
        const h = n((x + 0.5) / TILE, (y + 0.5) / TILE);
        p.set(x, y, TEAL[h > 0.62 ? 2 : h > 0.42 ? 1 : 0]);
      } else p.set(x, y, x % 4 === 0 && y % 4 === 0 ? LABD[5] : x % 4 === 3 || y % 4 === 3 ? LABD[1] : LABD[3]);
    }
  }
  for (let i = 0; i < TILE; i++) {
    for (const k of [0, 15, 16, 31]) {
      const c = k === 0 || k === 16 ? LABD[5] : LABD[0];
      p.set(i, k, c);
      p.set(k, i, c);
    }
  }
  return p;
}

/** Decke: Kassetten. kind 1 = mit Leuchte, 2 = mit Lüftungsgitter. */
function labCeil(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(2150 + kind);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 15,
        ly = y & 15;
      p.set(x, y, LABD[lx === 0 || ly === 0 ? 0 : lx === 1 || ly === 1 ? 3 : rng() < 0.05 ? 1 : 2]);
    }
  }
  if (kind === 1) {
    p.rect(5, 9, 22, 14, LABD[4]);
    p.rect(6, 10, 20, 12, emi('#9fe9f5'));
    p.rect(7, 11, 18, 10, emi('#ecffff'));
    p.rect(15, 10, 2, 12, emi('#9fe9f5'));
  } else if (kind === 2) {
    p.rect(8, 8, 16, 16, LABD[0]);
    for (let y = 10; y < 23; y += 3) {
      p.rect(9, y, 14, 1, LABD[4]);
      p.rect(9, y + 1, 14, 1, LABD[1]);
    }
  }
  return p;
}

/** Stahlstütze, rund und von links beleuchtet; unten Warnband und Fuß. */
function labPillar(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const sh = [1, 2, 3, 4, 5, 5, 4, 4, 3, 3, 3, 2, 2, 1, 1, 0];
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, LABR[sh[x >> 1]]);
  if (top) {
    p.rect(0, 5, TILE, 1, LABR[5]);
    p.rect(0, 6, TILE, 2, LABD[1]);
    p.rect(0, 24, TILE, 1, LABD[1]);
  } else {
    for (let y = 15; y < 21; y++) for (let x = 0; x < TILE; x++) p.set(x, y, (x + y) % 8 < 4 ? HAZ[x < 8 ? 3 : x > 22 ? 1 : 2] : LABD[0]);
    p.rect(0, 26, TILE, 6, LABD[2]);
    p.rect(0, 26, TILE, 1, LABD[4]);
    p.rect(0, 31, TILE, 1, LABD[0]);
    for (const x of [4, 12, 20, 28]) p.set(x, 28, LABD[5]);
  }
  return p;
}

/** Sockel eines Versuchstanks (ein halber Schritt hoch: von der Seite sieht man die untere Hälfte). */
function labSocket(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  p.rect(0, 0, TILE, TILE, LABD[2]);
  if (top) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const d = Math.hypot(x - 15.5, y - 15.5);
        if (x === 0 || y === 0) p.set(x, y, LABD[4]);
        else if (x === 31 || y === 31) p.set(x, y, LABD[0]);
        else if (d < 9.5) p.set(x, y, LABD[1]);
        else if (d < 11) p.set(x, y, LABD[0]);
        else if (d < 13) p.set(x, y, LABD[4]);
      }
    }
    for (const [x, y] of [
      [3, 3],
      [28, 3],
      [3, 28],
      [28, 28],
    ]) {
      p.set(x, y, TEAL[2]);
    }
  } else {
    p.rect(0, 16, TILE, 1, LABD[5]);
    p.rect(0, 17, TILE, 1, LABD[3]);
    for (let x = 0; x < TILE; x++) {
      if (x % 8 >= 5) continue;
      p.set(x, 21, TEAL[3]);
      p.set(x, 22, TEAL[1]);
    }
    for (let x = 4; x < 28; x += 3) p.rect(x, 25, 1, 4, LABD[0]);
    p.rect(0, 31, TILE, 1, LABD[0]);
  }
  return p;
}

/** Labortisch: von der Seite Schranktüren (untere Hälfte), von oben die Arbeitsfläche mit Gerät. */
function labBench(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 2162 : 2161);
  if (top) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) p.set(x, y, PANEL[x === 0 || y === 0 ? 5 : x === 31 || y === 31 ? 2 : rng() < 0.04 ? 3 : 4]);
    }
    // Petrischale, ein Ständer mit Röhrchen, Papier, ein Messkopf
    p.disc(8, 9, 4, 4, PANEL[2]);
    p.disc(8, 9, 3, 3, BIO[1]);
    p.set(7, 8, BIO[3]);
    p.rect(17, 5, 10, 7, LABD[2]);
    p.rect(18, 6, 8, 5, LABD[4]);
    [BIO[3], TEAL[3], VOLT].forEach((c, k) => p.rect(19 + k * 3, 7, 1, 3, c));
    p.rect(5, 19, 9, 8, PANEL[5]);
    for (let k = 0; k < 3; k++) p.rect(6, 21 + k * 2, 5 + k, 1, PANEL[2]);
    p.disc(23, 23, 3.5, 3.5, LABD[3]);
    p.disc(23, 23, 2, 2, TEAL[2]);
  } else {
    p.rect(0, 0, TILE, TILE, PANEL[2]);
    p.rect(0, 16, TILE, 2, PANEL[5]);
    p.rect(0, 18, TILE, 1, PANEL[1]);
    for (const ox of [0, 16]) {
      p.rect(ox + 1, 20, 14, 10, PANEL[3]);
      p.rect(ox + 1, 20, 14, 1, PANEL[4]);
      p.rect(ox + 14, 20, 1, 10, PANEL[1]);
      p.rect(ox + 10, 24, 3, 1, LABD[0]);
    }
    p.rect(0, 30, TILE, 2, LABD[1]);
  }
  return p;
}

/** Reaktorsäule: hinter einem Sichtschlitz glüht der Kern, darum liegen Spulenringe. */
function labCore(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, LABD[x < 2 ? 4 : x > 29 ? 0 : (x & 7) === 7 ? 1 : 2]);
  for (let y = 0; y < TILE; y++) {
    for (let x = 10; x < 22; x++) {
      const d = Math.abs(x - 15.5);
      p.set(x, y, TEAL[d < 1.5 ? 4 : d < 3.2 ? 3 : d < 4.8 ? 2 : 1]);
    }
  }
  p.rect(9, 0, 1, TILE, LABD[4]);
  p.rect(22, 0, 1, TILE, LABD[0]);
  for (const y of upper ? [4, 14, 24] : [3, 12]) {
    p.rect(5, y, 22, 3, LABD[3]);
    p.rect(5, y, 22, 1, LABD[5]);
    p.rect(5, y + 2, 22, 1, LABD[0]);
  }
  if (!upper) {
    p.rect(0, 20, TILE, 12, LABD[1]);
    p.rect(0, 20, TILE, 1, LABD[4]);
    hazard(p, 0, 23, TILE, 4);
    p.rect(0, 31, TILE, 1, LABD[0]);
  }
  return p;
}

/** Sturz über einer Korridormündung: ein dunkler Träger mit Warnstreifen. */
function labLintel(): Pix {
  const p = new Pix(TILE, TILE);
  p.rect(0, 0, TILE, TILE, LABD[2]);
  for (const y of [0, 16]) {
    p.rect(0, y, TILE, 1, LABD[5]);
    p.rect(0, y + 1, TILE, 1, LABD[3]);
    hazard(p, 0, y + 4, TILE, 8);
    p.rect(0, y + 15, TILE, 1, LABD[0]);
    for (let x = 3; x < TILE; x += 8) p.set(x, y + 13, LABD[5]);
  }
  return p;
}

// ---------------------------------------------------------------- Nebelklamm

// nasser Fels der Klamm, Moos, Graberde, glimmende Sporen
const KLROCK = ramp('#080c0f', '#121a1e', '#1f2b30', '#2f4046', '#45595e', '#62797c');
const KLMOSS = ramp('#0f2a1c', '#1b4a2c', '#2f7a3c', '#5aac4e', '#93d86a');
const EARTH = ramp('#0c0a09', '#181411', '#27201a', '#392f25', '#4e4133', '#675845');
const GLUTROCK = ramp('#0d0808', '#1b1011', '#2e1c1a', '#452c26', '#614236', '#85604c');
const SPORE = ['#0e5f66', '#1fc2b4', '#6dffe6', '#e2fff8'].map((c) => emi(c));
const LIMEGLOW = ['#2f5a10', '#78c81e', '#c4ff5a', '#f4ffd0'].map((c) => emi(c));
const MOONGLOW = ['#3a5a8c', '#7fb2e6', '#c9e6ff', '#f2fbff'].map((c) => emi(c));

/**
 * Klammfels: nasses, waagrecht geschichtetes Gestein. Jede Schicht springt als Sims vor (heller
 * Grat, darunter Schatten) und ist von Klüften in Blöcke geteilt; auf den Simsen sitzt Moos.
 */
function klRock(seed: number, mossAmt = 0, R: Col[] = KLROCK): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 4, 4),
    b = tileNoise(seed + 2, 8, 8),
    w = tileNoise(seed + 3, 4, 2),
    j = tileNoise(seed + 4, 2, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const k = a(u, v) * 0.6 + b(u, v) * 0.4;
      const s = v * 3 + (w(u, v) - 0.5) * 0.8;
      const f = ((s % 1) + 1) % 1;
      const layer = ((Math.floor(s) % 3) + 3) % 3;
      // Klüfte: in jeder Schicht versetzt
      const g = (((u * 2 + layer * 0.37 + (j(u, v) - 0.5) * 0.3) % 1) + 1) % 1;
      let i = 1 + Math.floor(k * 4.2);
      if (f < 0.1) i = 0;
      else if (f < 0.2) i--;
      else if (f > 0.86) i++;
      if (g < 0.045) i = Math.min(i, 1) - (f > 0.5 ? 0 : 1);
      if (rng() < 0.06) i--;
      p.set(x, y, R[clamp(i, 0, 5)]);
      if (f > 0.84 && rng() < mossAmt) p.set(x, y, KLMOSS[f > 0.93 ? 3 : 2]);
      else if (f < 0.12 && rng() < mossAmt * 0.6) p.set(x, y, KLMOSS[rng() < 0.5 ? 0 : 1]);
    }
  }
  return p;
}

/** Moospolster, das am Wandfuß hochkriecht. */
function klMossFoot(p: Pix, seed: number, amount: number): Pix {
  const rng = mulberry32(seed);
  for (let i = 0; i < amount; i++) {
    const x = Math.floor(rng() * TILE);
    const y = TILE - 1 - Math.floor(rng() * rng() * 16);
    p.set(x, y, KLMOSS[Math.floor(rng() * 3)]);
    if (rng() < 0.5) p.set(x + 1, y, KLMOSS[Math.floor(rng() * 2)]);
    if (rng() < 0.2) p.set(x, y - 1, KLMOSS[3]);
  }
  return p;
}

/** Rinnsale: Wasser läuft in glänzenden Bahnen über den Fels. */
function klRuns(p: Pix, seed: number, runs: number): Pix {
  const rng = mulberry32(seed);
  for (let k = 0; k < runs; k++) {
    const x0 = 3 + Math.floor(rng() * (TILE - 6));
    let x = x0;
    for (let y = 0; y < TILE; y++) {
      p.set(x, y, y % 7 === (k * 3) % 7 ? FOAM : AQUA[y % 3 === 0 ? 4 : 3]);
      if (rng() < 0.5) p.set(x + 1, y, KLROCK[0]);
      // der Lauf muss oben und unten an derselben Stelle ankommen, sonst reißt er zwischen den Kacheln
      if (y >= TILE - 8) x += Math.sign(x0 - x);
      else if (y > 1 && rng() < 0.22) x = clamp(x + (rng() < 0.5 ? -1 : 1), Math.max(1, x0 - 3), Math.min(TILE - 2, x0 + 3));
    }
  }
  return p;
}

/** Kristallader: ein glimmender Zickzack quer durch den Fels, mit kleinen Drusen. */
function klVein(p: Pix, seed: number, G: Col[], dark: Col = KLROCK[0]): Pix {
  const rng = mulberry32(seed);
  const y0 = 9 + Math.floor(rng() * 12);
  let y = y0;
  for (let x = 0; x < TILE; x++) {
    p.set(x, y - 1, dark);
    p.set(x, y + 1, dark);
    p.set(x, y, G[x % 5 === 2 ? 3 : 1 + (x & 1)]);
    if (rng() < 0.18) {
      const up = rng() < 0.5 ? -1 : 1;
      p.set(x, y + up, G[2]);
      p.set(x, y + up * 2, G[1]);
      p.set(x, y + up * 3, G[0]);
      p.set(x + 1, y + up, G[0]);
    }
    if (x >= TILE - 9) y += Math.sign(y0 - y);
    else if (x > 1) {
      const r = rng();
      if (r < 0.28) y--;
      else if (r < 0.56) y++;
    }
    y = clamp(y, 5, 26);
  }
  return p;
}

/** Fels mit einer grob behauenen Nische, in der ein Zeichen glimmt. */
function klRune(seed: number, glyph: number, col: Col, R: Col[] = KLROCK): Pix {
  const p = klRock(seed, 0.2, R);
  for (let y = 7; y < 25; y++) {
    for (let x = 9; x < 23; x++) p.set(x, y, R[y === 7 || x === 9 ? 0 : (x * 3 + y * 5 + seed) % 7 === 0 ? 2 : 1]);
  }
  for (let x = 9; x < 23; x++) p.set(x, 25, R[4]);
  for (let y = 7; y < 25; y++) p.set(23, y, R[4]);
  p.stamp(13, 11, RUNES[glyph], { X: col });
  return p;
}

/** Fels, an dem Leuchtpilze wie Konsolen sitzen: fahle Hüte, glimmende Unterseite. */
function klFungus(seed: number, G: Col[]): Pix {
  const p = klRock(seed, 0.5);
  const rng = mulberry32(seed + 9);
  const cap = ramp('#33484e', '#587076', '#86a0a2');
  for (let k = 0; k < 7; k++) {
    const cx = 4 + Math.floor(rng() * 24),
      cy = 6 + Math.floor(rng() * 22),
      r = 2 + Math.floor(rng() * 3);
    for (let dx = -r; dx <= r; dx++) {
      const h = Math.max(1, Math.round(Math.sqrt(r * r - dx * dx) * 0.6));
      p.set(cx + dx, cy + 1, G[0]);
      p.set(cx + dx, cy, G[dx === 0 ? 3 : 2]);
      for (let dy = 1; dy <= h; dy++) p.set(cx + dx, cy - dy, cap[dy === h ? 2 : dx > 0 ? 0 : 1]);
    }
  }
  return p;
}

/** Felskrone unter freiem Himmel: Gras und Moos hängen über die Kante. */
function klRockTop(seed: number, R: Col[] = KLROCK): Pix {
  const p = klRock(seed, 0.3, R);
  const rng = mulberry32(seed + 5);
  for (let x = 0; x < TILE; x++) {
    const d = 3 + Math.floor(rng() * 4);
    for (let y = 0; y < d; y++) p.set(x, y, KLMOSS[y === 0 ? 3 : y < d - 1 ? 2 : 1]);
    if (rng() < 0.3) for (let y = d; y < d + 2 + Math.floor(rng() * 6); y++) p.set(x, y, KLMOSS[y & 1]);
  }
  return p;
}

/** Höhlendecke: roher Fels, von unten gesehen – mit den Stümpfen kleiner Tropfsteine. */
function klCaveCeil(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(2301);
  const a = tileNoise(2302, 4, 4),
    b = tileNoise(2303, 8, 8);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      let i = Math.floor((a(u, v) * 0.65 + b(u, v) * 0.35) * 4.6);
      if (rng() < 0.07) i--;
      p.set(x, y, KLROCK[clamp(i, 0, 4)]);
    }
  }
  for (let n = 0; n < 5; n++) {
    const cx = 5 + rng() * 22,
      cy = 5 + rng() * 22,
      r = 1.5 + rng() * 1.8;
    p.disc(cx + 0.7, cy + 0.7, r + 0.9, r + 0.9, KLROCK[0]);
    p.disc(cx, cy, r, r, KLROCK[3]);
    p.disc(cx - 0.4, cy - 0.4, r * 0.5, r * 0.5, KLROCK[5]);
  }
  return p;
}

/** Höhlenboden: buckliger Fels mit Rillen und Kieseln; in `puddles` Mulden steht Wasser. */
function klCaveFloor(seed: number, puddles: number, R: Col[] = KLROCK): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 4, 4),
    b = tileNoise(seed + 2, 8, 8),
    c = tileNoise(seed + 3, 16, 16);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      let i = 1 + Math.floor((a(u, v) * 0.5 + b(u, v) * 0.3 + c(u, v) * 0.2) * 3.7);
      // Rillen: wo das grobe Rauschen durch die Mitte läuft
      if (Math.abs(a(u, v) - 0.5) < 0.03) i = 0;
      if (rng() < 0.07) i += rng() < 0.5 ? -1 : 1;
      p.set(x, y, R[clamp(i, 0, 4)]);
    }
  }
  for (let n = 0; n < 7; n++) {
    const x = Math.floor(rng() * (TILE - 2)),
      y = Math.floor(rng() * (TILE - 2));
    p.set(x, y, R[5]);
    p.set(x + 1, y, R[4]);
    p.set(x, y + 1, R[2]);
    p.set(x + 1, y + 1, R[0]);
  }
  for (let n = 0; n < puddles; n++) {
    const cx = 6 + rng() * 20,
      cy = 6 + rng() * 20,
      rx = 2.5 + rng() * 3,
      ry = 1.5 + rng() * 2;
    p.disc(cx, cy, rx + 0.9, ry + 0.9, R[0]);
    p.disc(cx, cy, rx, ry, AQUA[1]);
    p.disc(cx - rx * 0.3, cy - ry * 0.3, rx * 0.45, ry * 0.4, AQUA[3]);
    p.set(cx - rx * 0.4, cy - ry * 0.4, FOAM);
  }
  return p;
}

/** Moosboden: Fels, über den sich Polster ziehen; mit `glow` sprießen winzige Leuchtpilze darin. */
function klMossFloor(seed: number, amount: number, glow: Col[] | null = null, tufts = 6): Pix {
  const p = klCaveFloor(seed, 0);
  const rng = mulberry32(seed + 7);
  const m = tileNoise(seed + 8, 4, 4),
    d = tileNoise(seed + 9, 8, 8);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const k = m(u, v) * 0.7 + d(u, v) * 0.3;
      if (k <= 1 - amount) continue;
      const t = (k - (1 - amount)) / amount;
      let i = t < 0.1 ? 0 : 1 + Math.floor(d(v, u) * 2.6);
      if (rng() < 0.1) i++;
      p.set(x, y, KLMOSS[clamp(i, 0, 4)]);
    }
  }
  for (let k = 0; k < tufts; k++) {
    const x = 1 + Math.floor(rng() * (TILE - 2)),
      y = 2 + Math.floor(rng() * (TILE - 3));
    p.set(x, y, KLMOSS[2]);
    p.set(x, y - 1, KLMOSS[4]);
    p.set(x - 1, y, KLMOSS[1]);
    if (rng() < 0.5) p.set(x + 1, y - 1, KLMOSS[3]);
  }
  if (glow) {
    for (let n = 0; n < 5; n++) {
      const x = 2 + Math.floor(rng() * (TILE - 4)),
        y = 2 + Math.floor(rng() * (TILE - 4));
      p.set(x, y, glow[2]);
      p.set(x + 1, y, glow[1]);
      p.set(x, y + 1, glow[0]);
    }
  }
  return p;
}

/** Graberde: dunkler, schwerer Boden mit dürrem Gras; hier und da ragt Gebein heraus. */
function klEarth(seed: number, grass: number, bones: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 4, 4),
    b = tileNoise(seed + 2, 8, 8);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const v = a(x / TILE, y / TILE) * 0.6 + b(x / TILE, y / TILE) * 0.4;
      let i = 1 + Math.floor(v * 3.6);
      if (rng() < 0.12) i += rng() < 0.5 ? -1 : 1;
      p.set(x, y, EARTH[clamp(i, 0, 5)]);
    }
  }
  for (let k = 0; k < 5; k++) {
    const x = Math.floor(rng() * (TILE - 2)),
      y = Math.floor(rng() * (TILE - 2));
    p.set(x, y, FORT[4]);
    p.set(x + 1, y, FORT[3]);
    p.set(x, y + 1, FORT[1]);
  }
  for (let k = 0; k < grass; k++) {
    const x = 1 + Math.floor(rng() * (TILE - 2)),
      y = 2 + Math.floor(rng() * (TILE - 3));
    p.set(x, y, GRASS[1]);
    p.set(x, y - 1, GRASS[2]);
    p.set(x - 1, y, GRASS[0]);
    if (rng() < 0.5) p.set(x + 1, y - 1, GRASS[1]);
  }
  for (let k = 0; k < bones; k++) {
    const x = 3 + Math.floor(rng() * (TILE - 10)),
      y = 3 + Math.floor(rng() * (TILE - 8));
    if (k % 3 === 2) {
      // ein Schädeldach
      p.disc(x + 2, y + 2, 2.6, 2.2, BONE[3]);
      p.disc(x + 1.6, y + 1.6, 1.4, 1.1, BONE[5]);
      p.set(x + 1, y + 3, BONE[0]);
      p.set(x + 3, y + 3, BONE[0]);
    } else {
      const dy = rng() < 0.5 ? 1 : -1;
      p.line(x, y, x + 4, y + dy, BONE[4]);
      p.set(x, y, BONE[5]);
      p.set(x + 4, y + dy, BONE[5]);
      p.set(x + 2, y + (dy > 0 ? 1 : 0), BONE[2]);
    }
  }
  return p;
}

/** Zinnenkranz des Haupthofs: Scharten, darunter ein Band mit Leuchtsteinen. */
function klCren(R: Col[] = STONE, gemA: Col = MAGENTA, gemB: Col = CYAN): Pix {
  const p = bricks(2311, R, 16, 8, 0.1, 1);
  for (let x = 0; x < TILE; x++) {
    const gap = x % 16 >= 10;
    for (let y = 0; y < 11; y++) {
      if (gap) p.set(x, y, y === 10 ? R[1] : 0x07060c);
      else if (y === 0) p.set(x, y, R[5]);
      else if (x % 16 === 0 || x % 16 === 9) p.set(x, y, R[x % 16 === 0 ? 4 : 1]);
    }
    p.set(x, 13, R[5]);
    p.set(x, 14, R[3]);
    p.set(x, 15, R[0]);
    for (let y = 16; y < 19; y++) p.set(x, y, R[1]);
    p.set(x, 19, R[0]);
    p.set(x, 20, R[4]);
    if (x % 8 === 3 || x % 8 === 4) p.set(x, 17, x % 16 < 8 ? gemA : gemB);
  }
  return p;
}

/** Brunnenschacht von oben: ein Steinkranz, darin dunkles Wasser. */
function klWellTop(): Pix {
  const p = floor(2321, 0, STONE);
  const rng = mulberry32(2322);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.hypot(x - 15.5, y - 15.5);
      if (d > 15.2) continue;
      if (d > 14.2) p.set(x, y, STONE[0]);
      else if (d > 10.6) p.set(x, y, STONE[(Math.floor(Math.atan2(y - 15.5, x - 15.5) * 2.55 + 8) & 1 ? 3 : 4) + (d > 13.2 ? -1 : 0)]);
      else if (d > 9.6) p.set(x, y, STONE[0]);
      else p.set(x, y, Math.floor(d * 0.8 + 0.4) % 3 === 0 ? AQUA[2] : AQUA[rng() < 0.2 ? 1 : 0]);
    }
  }
  p.set(12, 11, FOAM);
  p.set(13, 11, FOAM);
  p.set(18, 19, FOAM);
  return p;
}

/** Sturz ohne Schlussstein: der Fries des Fallgitterbogens, für die äußeren Zellen breiter Tore. */
function archPlain(): Pix {
  const p = bricks(452, CRYPT, 32, 16, 0.08, 2);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 16, CRYPT[0]);
    p.set(x, 17, BONE[5]);
    p.set(x, 18, BONE[3]);
    p.set(x, 19, CRYPT[0]);
    for (let y = 20; y <= 27; y++) p.set(x, y, CRYPT[(x + y) % 9 === 0 ? 1 : 2]);
    p.set(x, 28, CRYPT[0]);
    p.set(x, 29, BONE[4]);
    p.set(x, 30, BONE[2]);
    p.set(x, 31, CRYPT[0]);
  }
  for (let k = 0; k < 4; k++) {
    const x = 4 + k * 8;
    p.rect(x - 1, 23, 3, 3, BONE[2]);
    p.rect(x - 1, 23, 2, 2, BONE[4]);
  }
  return p;
}

/** Sturz über einer Steintür: ein schwerer Balken mit Zickzackband. */
function klDoorArch(): Pix {
  const p = bricks(2331, DARK, 32, 16, 0.08, 2);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 16, DARK[0]);
    p.set(x, 17, STONE[5]);
    p.set(x, 18, STONE[4]);
    for (let y = 19; y < 29; y++) p.set(x, y, STONE[(x * 7 + y * 3) % 11 === 0 ? 2 : 3]);
    const zig = 22 + Math.abs((x % 8) - 4);
    p.set(x, zig - 1, STONE[5]);
    p.set(x, zig, STONE[1]);
    p.set(x, zig + 1, STONE[0]);
    p.set(x, 29, STONE[1]);
    p.set(x, 30, STONE[4]);
    p.set(x, 31, STONE[0]);
  }
  return p;
}

const MASK = ['....AAAAAA....', '..AABBBBBBAA..', '.ABBBBBBBBBBC.', '.AAAABBBBAAAC.', 'ABDDDDBBDDDDBC', 'ABDeeDBBDeeDBC', 'ABBDDBBBBDDBBC', 'ABBBBBAnBBBBBC', '.ABBBBAnBBBBC.', '.ABBBAAnnBBBC.', '.ABBBBBBBBBBC.', '..ABmmmmmmBC..', '..ABmtmtmtBC..', '..ABmmmmmmBC..', '...ABBBBBBC...', '....CCCCCC....'];

/** Mauer mit einer Nische, aus der eine steinerne Maske starrt; ihre Augen glimmen. */
function klMask(seed: number, eye: Col, R: Col[] = STONE, D: Col[] = DARK): Pix {
  const p = bricks(seed, R, 16, 8, 0.1, 1);
  p.rect(7, 5, 18, 22, D[0]);
  p.rect(8, 6, 16, 20, D[1]);
  for (let x = 7; x < 25; x++) p.set(x, 27, R[4]);
  for (let y = 5; y < 27; y++) p.set(25, y, R[4]);
  p.stamp(9, 8, MASK, { A: R[5], B: R[3], C: R[1], D: D[0], e: eye, n: R[1], m: D[0], t: R[4] });
  return p;
}

/** Mondstein: ein fahler Monolith, in den eine leuchtende Sichel gehauen ist. */
function klMoonstone(upper: boolean): Pix {
  const p = klRock(upper ? 2342 : 2341, 0, TOWN);
  if (upper) {
    for (let y = 4; y < 28; y++) {
      for (let x = 4; x < 28; x++) {
        const a = Math.hypot(x - 15.5, y - 15.5),
          b = Math.hypot(x - 19, y - 13);
        if (a < 9.6 && b >= 7.6) p.set(x, y, a > 8.4 ? TOWN[0] : MOONGLOW[b < 8.8 ? 3 : a > 7.2 ? 1 : 2]);
      }
    }
    for (let x = 0; x < TILE; x++) {
      p.set(x, 0, TOWN[5]);
      p.set(x, 1, TOWN[4]);
    }
  } else {
    for (const [x, y] of [
      [8, 7],
      [22, 5],
      [15, 13],
      [25, 16],
      [6, 18],
    ]) {
      p.set(x, y, MOONGLOW[2]);
      p.set(x - 1, y, MOONGLOW[0]);
      p.set(x + 1, y, MOONGLOW[0]);
      p.set(x, y - 1, MOONGLOW[0]);
      p.set(x, y + 1, MOONGLOW[0]);
    }
    klMossFoot(p, 2343, 34);
  }
  return p;
}

/** Menhir: ein roh behauener Stein, um den sich eine glühende Spirale windet. */
function klMenhir(upper: boolean): Pix {
  const p = klRock(upper ? 2346 : 2345, 0, DARK);
  if (upper) {
    // Spirale
    for (let t = 0; t < 400; t++) {
      const a = t * 0.045,
        r = 1 + a * 0.62;
      if (r > 10.5) break;
      const x = 15.5 + Math.cos(a) * r,
        y = 16 + Math.sin(a) * r;
      p.set(x, y, t % 9 < 2 ? VIOLET_HI : t % 2 ? MAGENTA : VIOLET);
    }
    for (let x = 0; x < TILE; x++) {
      p.set(x, 0, DARK[5]);
      p.set(x, 1, DARK[4]);
    }
  } else {
    p.stamp(5, 6, RUNES[0], { X: VIOLET });
    p.stamp(20, 12, RUNES[1], { X: MAGENTA });
    klMossFoot(p, 2347, 30);
  }
  return p;
}

/** Findling: Seite und moosige Oberseite. */
function klBoulder(top: boolean): Pix {
  if (top) return klMossFloor(2351, 0.62, null, 9);
  const p = klRock(2352, 0.35);
  for (let x = 0; x < TILE; x++) {
    const d = 1 + ((x * 7) % 3);
    for (let y = 0; y < d; y++) p.set(x, y, KLMOSS[y === 0 ? 4 : 2]);
    p.set(x, d, KLMOSS[1]);
  }
  return klMossFoot(p, 2353, 20);
}

/**
 * Der Koloss: ein Riesengesicht, aus der Felswand gehauen, vier Kacheln breit und fünf hoch
 * (Reihe 0 ist die oberste). Aus seinem Maul stürzt Wasser (kind 0) oder Glut (kind 1) – die
 * beiden mittleren Kacheln der untersten Reihe ersetzt die Arena durch den strömenden Fall. Das
 * Bild ist spiegelgleich, damit es von jeder Seite stimmt.
 */
function colossus(kind: number): Pix[] {
  const W = TILE * 4,
    H = TILE * 5;
  const R = kind ? GLUTROCK : KLROCK;
  const G = kind ? [HEAT[1], HEAT[3], HEAT[5], HEAT[6]] : SPORE;
  const TOOTH = kind ? ramp('#3d2c25', '#5d4636', '#86694f', '#b29472') : ramp('#34464a', '#52666a', '#7b9092', '#a9bcb9');
  const seed = kind ? 2420 : 2400;
  const rng = mulberry32(seed);
  const n1 = tileNoise(seed + 1, 8, 10),
    n2 = tileNoise(seed + 2, 16, 20),
    wob = tileNoise(seed + 3, 4, 10);
  const rock = klRock(seed + 4, kind ? 0 : 0.25, R);
  const fall = kind ? lavaFall() : waterFall();
  const sm = (t: number): number => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
  // Oberkante des Mauls: ein flacher Bogen
  const archY = (ax: number): number => 101 + (ax / 32) ** 2 * 13;
  const height = (X: number, Y: number): number => {
    const ax = Math.abs(X + 0.5 - 64),
      y = Y + 0.5;
    // Schädel: eine flache Kuppel
    const e = (ax / 58) ** 2 + ((y - 78) / 86) ** 2;
    let h = e < 1 ? 9 * Math.sqrt(1 - e) : -2;
    // Stirnwulst: fällt zur Mitte hin ab – der Koloss blickt finster
    if (ax > 3 && ax < 52) {
      const by = 50 - clamp((ax - 6) / 40, 0, 1) * 9;
      h += 6 * sm(1 - Math.abs(y - by) / 7) * sm((52 - ax) / 6);
    }
    // Augenhöhlen
    {
      const ex = (ax - 24) / 12.5,
        ey = (y - 60 + (ax - 24) * 0.12) / 7.5;
      const d = ex * ex + ey * ey;
      if (d < 1) h -= 10 * sm(1 - d);
    }
    // Nase
    if (y > 46 && y < 97) {
      const t = (y - 46) / 51;
      h += (4 + t * 8) * sm(1 - ax / (3.5 + t * 8)) * sm((97 - y) / 5);
    }
    // Nüstern
    {
      const d = Math.hypot(ax - 5.5, (y - 93) * 1.3);
      if (d < 3.2) h -= 5 * sm(1 - d / 3.2);
    }
    // Wangenknochen
    {
      const d = Math.hypot((ax - 36) / 15, (y - 84) / 12);
      if (d < 1) h += 4.5 * sm(1 - d);
    }
    // Oberlippe: ein Wulst über dem Maul
    if (ax < 40) h += 4.5 * sm(1 - Math.abs(y - (archY(Math.min(ax, 34)) - 4.5)) / 5) * sm((40 - ax) / 5);
    // Kiefer neben dem Maul
    if (ax >= 32 && ax < 47 && y > 106) h += 3.5 * sm(1 - Math.abs(ax - 39) / 8);
    // der Fels selbst
    h += (n1(X / W, Y / H) - 0.5) * 3 + (n2(X / W, Y / H) - 0.5) * 1.6;
    return h;
  };
  const p = new Pix(W, H);
  for (let Y = 0; Y < H; Y++) {
    for (let X = 0; X < W / 2; X++) {
      const ax = Math.abs(X + 0.5 - 64),
        y = Y + 0.5;
      const e = (ax / 58) ** 2 + ((y - 78) / 86) ** 2;
      let c: Col;
      if (ax < 32 && y > archY(ax)) {
        // das Maul: finster, unten quillt der Fall hervor
        if (Y >= H - TILE) {
          const i = ((Y % TILE) * TILE + (X % TILE)) * 4;
          c = (fall.d[i] << 16) | (fall.d[i + 1] << 8) | fall.d[i + 2] | (fall.d[i + 3] < 200 ? 0x1000000 : 0);
        } else if (Y >= H - TILE - 3) c = kind ? HEAT[rng() < 0.4 ? 6 : 5] : rng() < 0.45 ? FOAM_HI : rng() < 0.6 ? FOAM : AQUA[5];
        else if (y < archY(ax) + 2.5) c = R[0];
        else {
          const t = (y - 101) / (H - TILE - 101);
          if (kind) c = t > 0.8 ? HEAT[2] : t > 0.62 ? HEAT[1] : t > 0.4 ? HEAT[0] : rng() < t * 1.6 ? CRUST[1] : CRUST[0];
          else c = t > 0.8 ? AQUA[2] : t > 0.55 ? AQUA[1] : rng() < t * 1.3 ? AQUA[0] : 0x04090b;
        }
      } else if (e >= 1.07) {
        const i = ((Y % TILE) * TILE + (X % TILE)) * 4;
        c = (rock.d[i] << 16) | (rock.d[i + 1] << 8) | rock.d[i + 2];
      } else if (e >= 1) c = R[e > 1.035 ? 1 : 0];
      else {
        const h = height(X, Y);
        const gy = height(X, Y + 1) - height(X, Y - 1),
          gx = height(X + 1, Y) - height(X - 1, Y);
        // Licht von oben; steile Flanken (Nase, Wangen) liegen im Schatten
        let l = 0.43 + gy * 0.125 - Math.abs(gx) * 0.06 + (h - 4) * 0.024;
        // Schichtfugen laufen quer über das Gesicht
        const f = (((Y / H) * 15 + (wob(X / W, Y / H) - 0.5) * 0.6) % 1 + 1) % 1;
        if (f < 0.09) l -= 0.17;
        else if (f > 0.9) l += 0.06;
        c = R[clamp(Math.floor(l * 6 + (rng() - 0.5) * 0.9), 0, 5)];
        if (kind) {
          // von unten her glüht die Glut die Unterseiten an
          if (gy < -1.1 && Y > 30 && rng() < 0.5) c = gy < -2 ? 0x8a3312 : 0x5c2210;
        } else if (gy > 1.2 && rng() < 0.38) c = KLMOSS[gy > 2 ? 3 : 2];
        else if (gy < -1.6 && rng() < 0.2) c = KLMOSS[0];
      }
      p.set(X, Y, c);
    }
  }
  // Augen: tief in den Höhlen glimmt es
  for (let Y = 50; Y < 72; Y++) {
    for (let X = 28; X < 52; X++) {
      const d = Math.hypot((X + 0.5 - 40) / 5.6, (Y + 0.5 - 61.5) / 3.8);
      if (d < 1) p.set(X, Y, G[d < 0.3 ? 3 : d < 0.58 ? 2 : d < 0.82 ? 1 : 0]);
      else if (d < 1.25) p.set(X, Y, R[0]);
    }
  }
  // Tränen: aus den Augen rinnt es über die Wangen
  {
    let x = 40;
    for (let Y = 66; Y < 101; Y++) {
      p.set(x, Y, G[Y % 6 === 0 ? 2 : Y % 2 ? 1 : 0]);
      if (Y % 6 === 0) p.set(x - 1, Y, G[0]);
      if (rng() < 0.3 && x > 36) x--;
    }
  }
  // Zähne: Hauer, die von der Oberlippe ins Maul ragen
  for (const [tx, tw, tl] of [
    [5, 8, 15],
    [15, 9, 22],
    [25.5, 8, 12],
  ]) {
    for (let X = 32; X < 64; X++) {
      const ax = 63.5 - X;
      const k = Math.abs(ax - tx) / (tw / 2);
      if (k >= 1) continue;
      const y1 = archY(tx) + tl * (1 - k ** 1.6);
      for (let Y = Math.floor(archY(ax)) - 1; Y < y1; Y++) {
        if (Y >= H - TILE) break;
        p.set(X, Y, k > 0.78 || Y > y1 - 1.2 ? TOOTH[0] : k < 0.3 ? TOOTH[3] : k < 0.55 ? TOOTH[2] : TOOTH[1]);
      }
    }
  }
  // Risse
  for (let n = 0; n < 5; n++) {
    let x = 6 + Math.floor(rng() * 50),
      y = 6 + Math.floor(rng() * 80);
    const len = 8 + Math.floor(rng() * 14);
    for (let k = 0; k < len; k++) {
      const e = ((63.5 - x) / 58) ** 2 + ((y + 0.5 - 78) / 86) ** 2;
      if (e < 0.95 && Math.hypot((x - 40) / 9, (y - 61.5) / 7) > 1) p.set(x, y, kind && k % 4 === 1 ? HEAT[1] : R[0]);
      y++;
      if (rng() < 0.5) x += rng() < 0.5 ? -1 : 1;
    }
  }
  // spiegeln
  for (let Y = 0; Y < H; Y++) {
    for (let X = 0; X < W / 2; X++) {
      const i = (Y * W + X) * 4,
        o = (Y * W + (W - 1 - X)) * 4;
      for (let k = 0; k < 4; k++) p.d[o + k] = p.d[i + k];
    }
  }
  // das Zeichen auf der Stirn
  RUNES[2].forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      if (row[rx] !== 'X') continue;
      p.rect(57 + rx * 2, 14 + ry * 2, 2, 2, G[ry < 4 ? 2 : 1]);
    }
  });
  const out: Pix[] = [];
  for (let r = 0; r < 5; r++) {
    for (let cidx = 0; cidx < 4; cidx++) {
      const t = new Pix(TILE, TILE);
      for (let y = 0; y < TILE; y++) {
        for (let x = 0; x < TILE; x++) {
          const i = ((r * TILE + y) * W + cidx * TILE + x) * 4,
            o = (y * TILE + x) * 4;
          for (let k = 0; k < 4; k++) t.d[o + k] = p.d[i + k];
        }
      }
      out.push(t);
    }
  }
  return out;
}

/** Glutfelskrone unter freiem Himmel: Asche liegt auf der Kante, Ruß rinnt daran herab. */
function klAshTop(seed: number): Pix {
  const p = klRock(seed, 0, GLUTROCK);
  const rng = mulberry32(seed + 5);
  for (let x = 0; x < TILE; x++) {
    const d = 2 + Math.floor(rng() * 3);
    for (let y = 0; y < d; y++) p.set(x, y, ASHES[y === 0 ? 2 : y < d - 1 ? 1 : 0]);
    if (rng() < 0.3) for (let y = d; y < d + 2 + Math.floor(rng() * 7); y++) p.set(x, y, GLUTROCK[y & 1]);
  }
  return p;
}

export function buildTiles(): { data: Uint8Array; list: Pix[] } {
  const list: Pix[] = new Array(T.COUNT);
  const brick = bricks(11, STONE, 16, 8, 0.1, 2);
  moss(brick, 12, 18);
  list[T.BRICK] = brick;
  list[T.BRICK2] = bricks(13, STONE, 16, 8, 0.12, 3);
  list[T.RUNE_C] = runeWall(14, 0, CYAN);
  list[T.RUNE_M] = runeWall(15, 1, MAGENTA);
  list[T.BLOCKS] = bricks(16, DARK, 32, 16, 0.08, 3);
  list[T.PILLAR] = pillar(false);
  list[T.PILLAR_TOP] = pillar(true);
  list[T.TRIM] = trim();
  list[T.FLOOR] = floor(21, 0);
  list[T.FLOOR2] = floor(22, 6);
  list[T.FLOOR3] = floor(23, 14);
  list[T.RUNEFLOOR] = runeFloor();
  list[T.CEIL] = ceiling();
  list[T.ALTAR] = altarSide();
  list[T.ALTARTOP] = altarTop();
  list[T.LOWWALL] = lowWall();
  list[T.BIGPILLAR] = bigPillar(false);
  list[T.BIGPILLAR2] = bigPillar(true);

  // ---- Glutkrypta
  const basalt = bricks(111, BASALT, 16, 8, 0.1, 2);
  soot(basalt, 112, 22);
  list[T.BASALT] = basalt;
  list[T.BASALT2] = bricks(113, BASALT, 16, 8, 0.12, 3);
  list[T.BASALT_CRACK] = basaltCrack(114);
  list[T.EMBER_RUNE] = runeWall(115, 2, emi('#ff9a2e'), BASALT, CINDER);
  list[T.EMBER_TRIM] = trim(BASALT, CINDER, emi('#ff9a2e'), CYAN);
  list[T.ASH] = ashFloor(121, 0, 0);
  list[T.ASH2] = ashFloor(122, 8, 0);
  list[T.ASH3] = ashFloor(123, 14, 5);
  list[T.ASH_RUNE] = runeFloor(floor(131, 0, CINDER, ASHES), CINDER);
  list[T.VAULT] = vault();
  list[T.LAVA] = lava();
  list[T.LAVAFALL] = lavaFall();
  list[T.LAVARIM] = lavaRim();
  list[T.FALLMOUTH] = fallMouth();
  list[T.GRATE] = grate();
  list[T.SARC] = sarcSide();
  list[T.SARCTOP] = sarcTop();
  list[T.EMBER_PILLAR] = pillar(false, BASALT);
  list[T.EMBER_PILLAR_TOP] = pillar(true, BASALT);
  list[T.OBSIDIAN] = bigPillar(false, CINDER, CYAN, false);
  list[T.OBSIDIAN2] = bigPillar(true, CINDER, CYAN, false);

  // ---- Beinhaus
  const chips = [BONE[3], BONE[4]];
  list[T.OSS_SKULLS] = skullWall(411, false);
  list[T.OSS_SKULLS_LIT] = skullWall(412, true);
  list[T.OSS_BONES] = boneWall(413);
  list[T.OSS_STONE] = bricks(414, CRYPT, 32, 16, 0.08, 3);
  list[T.OSS_FLOOR] = floor(421, 0, FLAG, chips);
  list[T.OSS_FLOOR2] = floor(422, 5, FLAG, chips);
  list[T.OSS_FLOOR3] = floor(423, 12, FLAG, chips);
  list[T.OSS_RUNE] = runeFloor(floor(431, 0, FLAG, chips), FLAG);
  list[T.OSS_VAULT] = vault(CRYPT, BONE, 58);
  list[T.OSS_JAMB] = jamb();
  [list[T.OSS_ARCH_L], list[T.OSS_ARCH_R]] = arch();
  list[T.OSS_PILLAR] = pillar(false, BONE);
  list[T.OSS_PILLAR_TOP] = pillar(true, BONE);
  list[T.OSS_BOX] = sarcSide(CRYPT, GHOST, 471);
  list[T.OSS_BOXTOP] = sarcTop(CRYPT, GHOST, 472);
  list[T.OSS_SILL_H] = sill(true);
  list[T.OSS_SILL_V] = sill(false);

  // ---- Stufenstadt
  const townStone = bricks(501, TOWN, 16, 8, 0.1, 2);
  moss(townStone, 502, 22);
  list[T.TOWN_STONE] = townStone;
  list[T.TOWN_BLOCKS] = bricks(503, TOWN, 32, 16, 0.09, 3);
  list[T.TOWN_DOOR] = door();
  list[T.TOWN_FRAME] = fachwerk(505, 0);
  list[T.TOWN_WINDOW] = fachwerk(506, 1);
  list[T.TOWN_SHUTTER] = fachwerk(507, 2);
  list[T.TOWN_ROOF] = roof();
  list[T.COBBLE] = cobble(531, COB, 5, 0);
  list[T.COBBLE2] = cobble(532, COB, 5, 8);
  list[T.COBBLE3] = cobble(533, COB, 4, 16);
  list[T.TOWN_RUNE] = runeFloor(floor(534, 0, TOWN_DARK), TOWN_DARK);
  list[T.FLAGS] = floor(535, 0, TOWN);
  list[T.FLAGS2] = floor(536, 8, TOWN);
  list[T.ALLEY_FLOOR] = cobble(541, WET, 5, 4, 3);
  list[T.ALLEY_FLOOR2] = cobble(542, WET, 4, 12, 6);
  list[T.ALLEY_WALL] = alleyWall();
  list[T.STEP] = step();
  list[T.LEDGE] = ledge();
  list[T.WATERRIM] = waterRim();
  list[T.WATER] = water(591, AQUA, [FOAM, FOAM_HI], 0.9);
  list[T.WATERFALL] = waterFall();
  list[T.WATERMOUTH] = waterMouth();
  list[T.BRIDGE] = bridge();
  list[T.DRAIN] = drain();
  list[T.FLOOD] = water(641, CURSED, CURSED_GLOW, 0.62);
  list[T.TOWN_PILLAR] = pillar(false, TOWN);
  list[T.TOWN_PILLAR_TOP] = pillar(true, TOWN);
  list[T.TOWN_TRIM] = trim(TOWN, TOWN_DARK, emi('#ffc45a'), CYAN);
  list[T.TOWN_OBELISK] = bigPillar(false, TOWN_DARK, CYAN, true);
  list[T.TOWN_OBELISK2] = bigPillar(true, TOWN_DARK, CYAN, true);
  list[T.TOWN_LOW] = lowWall(TOWN, 651);
  list[T.TOWN_CAP] = bricks(653, TOWN, 16, 16, 0.1, 1);

  // ---- Sturmfeste
  list[T.FORT_WALL] = drenched(bricks(701, FORT, 16, 8, 0.1, 2), 702, 4, FORT, 26);
  list[T.FORT_WALL2] = drenched(bricks(703, FORT, 32, 16, 0.09, 3), 704, 3, FORT, 14);
  list[T.FORT_SLIT] = arrowSlit();
  list[T.FORT_TOP] = battlement();
  list[T.FORT_BANNER] = banner();
  const caseWall = bricks(713, FORT_DARK, 16, 8, 0.12, 3);
  moss(caseWall, 714, 20);
  list[T.FORT_BRICK] = caseWall;
  list[T.FORT_RING] = ironRing();
  list[T.FORT_FLOOR] = wetFlags(721, 0, 0);
  list[T.FORT_FLOOR2] = wetFlags(722, 2, 6);
  list[T.FORT_FLOOR3] = wetFlags(723, 4, 12);
  list[T.FORT_MUD] = mud(725, 5, 3);
  list[T.FORT_MUD2] = mud(726, 12, 2);
  list[T.FORT_MUD3] = mud(727, 2, 7);
  list[T.FORT_CASE] = floor(741, 0, FORT_DARK, [FORT[3], FORT[4]]);
  list[T.FORT_CASE2] = floor(742, 7, FORT_DARK, [FORT[3], MOSS[0]]);
  list[T.FORT_SLAB] = floor(745, 4, FORT, [PATINA[0], PATINA[1]]);
  list[T.FORT_SLAB2] = floor(746, 12, FORT, [PATINA[0], MOSS[0]]);
  list[T.FORT_RUNE] = runeFloor(floor(747, 0, FORT_DARK), FORT_DARK);
  list[T.FORT_VAULT] = vault(FORT_DARK, FORT, 59);
  list[T.FORT_PILLAR] = pillar(false, FORT);
  list[T.FORT_PILLAR_TOP] = pillar(true, FORT);
  list[T.FORT_TRIM] = trim(FORT, FORT_DARK, VOLT, CYAN);
  list[T.FORT_LOW] = lowWall(FORT, 761);
  list[T.FORT_CAP] = bricks(763, FORT, 16, 16, 0.1, 1);
  list[T.FORT_ROD] = rod(0);
  list[T.FORT_ROD2] = rod(1);
  list[T.FORT_ROD3] = rod(2);
  list[T.FORT_STUMP] = stump(false);
  list[T.FORT_STUMP2] = stump(true);

  // ---- Frostwarte
  list[T.ICE_WALL] = glacier(801, 2);
  list[T.ICE_WALL2] = glacier(802, 4);
  list[T.ICE_VEIN] = glacier(803, 1, true);
  list[T.ICE_TOP] = cornice(glacier(804, 2), 805);
  list[T.ROCK] = crag(806, 0.5);
  list[T.ROCK2] = crag(807, 0.85);
  list[T.ROCK_TOP] = cornice(crag(808, 0.7), 809, 7);
  list[T.SNOW] = snowField(813, 0, 0);
  list[T.SNOW2] = snowField(814, 1, 0);
  list[T.SNOW3] = snowField(815, 3, 0);
  list[T.SNOW_PATH] = snowField(816, 0, 2, true);
  list[T.ICE] = iceSheet(817, true, 1);
  list[T.ICE2] = iceSheet(818, false, 2);
  list[T.ICE3] = iceSheet(819, true, 3);
  list[T.ICE_RUNE] = runeFloor(snowField(820, 0, 0, true), GLACIER);
  list[T.FROST_FLOOR] = rime(cobble(821, ROCK, 4, 0), 822, 30, false);
  list[T.FROST_FLOOR2] = rime(cobble(823, ROCK, 5, 0), 824, 70, false);
  list[T.ICE_CEIL] = iceCeiling();
  list[T.ICE_PILLAR] = rime(pillar(false, GLACIER), 825, 20);
  list[T.ICE_PILLAR_TOP] = rime(pillar(true, GLACIER), 826, 12);
  list[T.STATION] = container(827, 0);
  list[T.STATION_WIN] = container(828, 1);
  list[T.STATION_DOOR] = container(829, 2);
  list[T.STATION_TOP] = cornice(container(830, 0), 833, 5);
  list[T.DECK] = deck();
  list[T.CRATE] = crate(false);
  list[T.CRATE_TOP] = crate(true);
  list[T.MAST] = mast(false);
  list[T.MAST_TOP] = mast(true);
  list[T.CRYPT_ICE] = rime(bricks(845, FROZEN, 16, 8, 0.1, 3), 846, 46);
  list[T.CRYPT_RUNE] = rime(runeWall(847, 0, RIME, FROZEN, [FROZEN[0], FROZEN[0], FROZEN[1], FROZEN[2], FROZEN[3], FROZEN[4]]), 848, 30);
  list[T.CRYPT_FLOOR] = floor(849, 10, FROZEN, [SNOW[3], SNOW[4]]);
  list[T.CRYPT_FLOOR2] = rime(floor(850, 16, FROZEN, [SNOW[2], SNOW[4]]), 852, 40, false);
  list[T.CRYPT_VAULT] = vault([FROZEN[0], FROZEN[0], FROZEN[1], FROZEN[2], FROZEN[3], FROZEN[4]], GLACIER, 855);
  list[T.ICE_JAMB] = iceJamb();
  list[T.ICE_ARCH] = iceArch();
  list[T.ICE_SILL] = iceSill();
  list[T.ICE_LEDGE] = iceLedge();
  list[T.ICE_STEP] = iceStep();
  list[T.SNOW_LOW] = snowBlocks(865, 16, 8);
  list[T.SNOW_CAP] = snowBlocks(866, 16, 16);
  list[T.ICE_BLOCK] = cornice(glacier(867, 3, false, [GLACIER[1], GLACIER[2], GLACIER[3], GLACIER[4], GLACIER[5], SNOW[4]]), 868, 3);
  list[T.FROZEN_SARC] = rime(sarcSide(FROZEN, RIME, 869), 870, 26);
  list[T.FROZEN_SARCTOP] = rime(sarcTop(FROZEN, RIME, 871), 872, 34, false);
  list[T.STATION_ROOF] = stationRoof();
  // ... und was sie lebendig macht: Brut im Eis, Eisfälle, Frachtcontainer, Fässer, die Warte
  list[T.ICE_BROOD] = frozenBrood(873, 0);
  list[T.ICE_BROOD2] = frozenBrood(874, 1);
  list[T.ICE_FALL] = iceFall(false);
  list[T.ICE_FALL_TOP] = iceFall(true);
  list[T.ICE_STRATA] = strata(875);
  list[T.ICE_TOP2] = cornice(glacier(876, 3), 877, 8, 0.5, 14);
  list[T.STATION_NUM] = container(878, 3);
  list[T.STATION_DARK] = container(879, 4);
  list[T.STATION_VENT] = container(884, 5);
  list[T.BOX_B] = container(885, 3, CARGO_B, 'C-112');
  list[T.BOX_B_DOOR] = container(886, 2, CARGO_B);
  list[T.BOX_B_TOP] = cornice(container(887, 0, CARGO_B), 888, 5);
  list[T.BOX_Y] = container(889, 3, CARGO_Y, 'P-48');
  list[T.BOX_Y_DOOR] = container(893, 2, CARGO_Y);
  list[T.BOX_Y_TOP] = cornice(container(894, 0, CARGO_Y), 896, 5);
  list[T.BARREL] = barrel(false);
  list[T.BARREL_TOP] = barrel(true);
  list[T.SNOW_BANK] = snowBank();
  list[T.SNOW4] = sastrugi(898);
  list[T.SNOW5] = pawTracks(899);
  list[T.TRACK_NS] = sledTrack(false);
  list[T.TRACK_EW] = sledTrack(true);
  list[T.ICE4] = bubbleIce(905);
  list[T.ICE5] = deepIce(906);
  list[T.DECK2] = deckMark(false);
  list[T.DECK3] = deckMark(true);
  list[T.FROZEN_MAN] = frozenMan();
  list[T.TOWER] = tower(0);
  list[T.TOWER_RED] = tower(1);
  list[T.TOWER_WIN] = tower(2);
  list[T.TOWER_DOOR] = tower(3);
  list[T.TOWER_LAMP] = tower(4);
  list[T.TOWER_CAP] = tower(5);
  list[T.CAT_TRACK] = snowcat(0);
  list[T.CAT_FRONT] = snowcat(1);
  list[T.CAT_CAB] = snowcat(2);
  list[T.CRYPT_RELIEF] = cryptRelief();
  list[T.SARC_OPEN] = sarcOpen();
  list[T.BOX_B0] = container(897, 0, CARGO_B);
  list[T.BOX_Y0] = container(898, 0, CARGO_Y);

  // ---- Die Hölle
  list[T.HELL_ROCK] = hellRock(901);
  list[T.HELL_ROCK2] = hellRock(905);
  list[T.HELL_VEIN] = hellRock(909, 2);
  list[T.HELL_FACES] = hellFaces(907);
  list[T.HELL_CROWN] = hellCrown(903);
  list[T.HELL_BRICK] = hellBrick(919);
  list[T.HELL_RELIEF] = hellRelief();
  list[T.HELL_CHAINS] = hellChains();
  list[T.HELL_CELL] = hellCell();
  list[T.HELL_FORGE] = hellForge();
  list[T.HELL_TRIM] = trim(HELLR, OBSID, HEAT[3], HEAT[5]);
  list[T.HELL_ROOF] = bigPillar(true, OBSID, HEAT[2], false);
  list[T.HELL_PILLAR] = hellPillar(false);
  list[T.HELL_PILLAR_TOP] = hellPillar(true);
  list[T.HELL_ASH] = scorched(921, 0.22);
  list[T.HELL_ASH2] = scorched(923, 0);
  list[T.HELL_ASH3] = scorched(925, 0.5);
  list[T.HELL_BONES] = scorched(927, 0, 7);
  list[T.HELL_BONES2] = scorched(929, 0.15, 4);
  list[T.HELL_SLAB] = hellSlab(935);
  list[T.HELL_SLAB2] = hellSlab(936, true);
  list[T.HELL_RUNE] = hellRune();
  list[T.HELL_PAVE] = floor(938, 9, HELLR, ASHES);
  list[T.HELL_PAVE2] = floor(939, 3, HELLR, ASHES);
  list[T.HELL_TIER] = hellTier();
  list[T.HELL_CLIFF] = hellCliff(943, 1);
  list[T.HELL_LEDGE] = hellCliff(947, 0);
  list[T.HELL_STEP] = hellStep();
  list[T.HELL_SPIRE] = hellSpire(0);
  list[T.HELL_SPIRE2] = hellSpire(1);
  list[T.HELL_SPIRE_TOP] = hellSpire(2);
  list[T.HELL_BRAZIER] = hellBrazier(false);
  list[T.HELL_BRAZIER_TOP] = hellBrazier(true);
  list[T.HELL_GATE] = hellGate(false);
  list[T.HELL_GATE_TOP] = hellGate(true);
  list[T.HELL_GATE2] = hellGate(false, true);
  list[T.HELL_COLUMN] = hellColumn(false);
  list[T.HELL_COLUMN_TOP] = hellColumn(true);
  list[T.HELL_LOW] = hellLow();
  list[T.HELL_SARC] = sarcSide(BASALT, HEAT[3], 983);
  list[T.HELL_SARCTOP] = sarcTop(BASALT, HEAT[4], 984);

  // ---- Das Tech-Labor
  list[T.LAB_WALL] = labWall(2001, 0);
  list[T.LAB_WALL2] = labWall(2002, 1);
  list[T.LAB_MID] = labWall(2003, 2);
  list[T.LAB_STRIP] = labWall(2004, 3);
  list[T.LAB_TOP] = labWall(2005, 4);
  list[T.LAB_PIPES] = labWall(2006, 5);
  list[T.LAB_WINDOW] = labWindow();
  list[T.LAB_SERVER] = labServer(2011, false);
  list[T.LAB_SERVER2] = labServer(2012, true);
  list[T.LAB_GEN] = labGen(false);
  list[T.LAB_GEN2] = labGen(true);
  list[T.LAB_MONITOR] = labMonitor();
  list[T.LAB_DOOR] = labDoor(false);
  list[T.LAB_DOOR2] = labDoor(true);
  list[T.LAB_MARK_N] = labMark('BRUT', BIO[3], 2021);
  list[T.LAB_MARK_S] = labMark('TOR', HAZ[3], 2022);
  list[T.LAB_MARK_W] = labMark('NETZ', TEAL[3], 2023);
  list[T.LAB_MARK_E] = labMark('VOLT', emi('#ffb52e'), 2024);
  list[T.LAB_TANK] = labTank(false);
  list[T.LAB_TANK2] = labTank(true);
  list[T.LAB_EMITTER] = labEmitter();
  list[T.LAB_FLOOR] = labFloor(2031, 0);
  list[T.LAB_FLOOR2] = labFloor(2032, 1);
  list[T.LAB_FLOOR3] = labFloor(2033, 2);
  list[T.LAB_CORR] = labFloor(2141, 0, LABD);
  list[T.LAB_LANE_NS] = labLane(false);
  list[T.LAB_LANE_EW] = labLane(true);
  list[T.LAB_HAZARD] = labHazard();
  list[T.LAB_GRATE] = labGrate();
  list[T.LAB_RUNE] = runeFloor(labFloor(2034, 0), LABR);
  list[T.LAB_CEIL] = labCeil(0);
  list[T.LAB_CEIL_LAMP] = labCeil(1);
  list[T.LAB_CEIL_VENT] = labCeil(2);
  list[T.LAB_PILLAR] = labPillar(false);
  list[T.LAB_PILLAR_TOP] = labPillar(true);
  list[T.LAB_SOCKET] = labSocket(false);
  list[T.LAB_SOCKET_TOP] = labSocket(true);
  list[T.LAB_BENCH] = labBench(false);
  list[T.LAB_BENCH_TOP] = labBench(true);
  list[T.LAB_CORE] = labCore(false);
  list[T.LAB_CORE2] = labCore(true);
  list[T.LAB_LINTEL] = labLintel();
  // ---- Die Nebelklamm
  list[T.KL_ROCK] = klRock(2201, 0.12);
  list[T.KL_ROCK2] = klRock(2202, 0.3);
  list[T.KL_ROCK_MOSS] = klMossFoot(klRock(2203, 0.5), 2204, 60);
  list[T.KL_ROCK_WET] = klRuns(klRock(2205, 0.15), 2206, 3);
  list[T.KL_ROCK_VEIN] = klVein(klRock(2207, 0.1), 2208, SPORE);
  list[T.KL_ROCK_RUNE] = klRune(2209, 0, CYAN);
  list[T.KL_ROCK_FUNGUS] = klFungus(2211, LIMEGLOW);
  list[T.KL_ROCK_TOP] = klRockTop(2213);
  list[T.KL_GLUTROCK] = klRock(2215, 0, GLUTROCK);
  const glutRock = klRock(2216, 0, GLUTROCK);
  soot(glutRock, 2217, 44);
  list[T.KL_GLUTROCK2] = glutRock;
  list[T.KL_GLUTROCK_VEIN] = klVein(klRock(2218, 0, GLUTROCK), 2219, [HEAT[1], HEAT[3], HEAT[5], HEAT[6]], GLUTROCK[0]);
  list[T.KL_GLUTROCK_TOP] = klAshTop(2220);
  list[T.KL_CAVE_CEIL] = klCaveCeil();
  list[T.KL_CAVE_FLOOR] = klCaveFloor(2221, 0);
  list[T.KL_CAVE_FLOOR2] = klCaveFloor(2222, 0);
  list[T.KL_CAVE_FLOOR3] = klCaveFloor(2223, 2);
  list[T.KL_MOSS_FLOOR] = klMossFloor(2225, 0.3);
  list[T.KL_MOSS_FLOOR2] = klMossFloor(2226, 0.5);
  list[T.KL_MOSS_FLOOR3] = klMossFloor(2227, 0.72, null, 10);
  list[T.KL_SHROOM_FLOOR] = klMossFloor(2228, 0.55, LIMEGLOW);
  list[T.KL_SHROOM_FLOOR2] = klMossFloor(2229, 0.45, SPORE);
  list[T.KL_EARTH] = klEarth(2231, 4, 0);
  list[T.KL_EARTH2] = klEarth(2232, 12, 0);
  list[T.KL_EARTH_BONES] = klEarth(2233, 5, 4);
  list[T.KL_CREN] = klCren();
  list[T.KL_WELL] = lowWall(STONE, 2235);
  list[T.KL_WELL_TOP] = klWellTop();
  list[T.KL_ARCH_PLAIN] = archPlain();
  list[T.KL_DOOR_ARCH] = klDoorArch();
  list[T.KL_MASK] = klMask(2237, CYAN);
  list[T.KL_MASK_G] = klMask(2238, GHOST, CRYPT, CRYPT);
  list[T.KL_MOONSTONE] = klMoonstone(false);
  list[T.KL_MOONSTONE2] = klMoonstone(true);
  list[T.KL_MENHIR] = klMenhir(false);
  list[T.KL_MENHIR2] = klMenhir(true);
  list[T.KL_RUNE_V] = runeWall(2241, 2, VIOLET, DARK, DARK);
  list[T.KL_RUNE_G] = runeWall(2242, 1, GHOST, CRYPT, CRYPT);
  list[T.KL_RUNE_L] = runeWall(2243, 0, emi('#b6ff3d'));
  list[T.KL_RUNE_A] = runeWall(2244, 2, emi('#ffb52e'));
  list[T.KL_BOULDER] = klBoulder(false);
  list[T.KL_BOULDER_TOP] = klBoulder(true);
  list[T.KL_ROCK_RUNE2] = klRune(2246, 1, VIOLET);
  list[T.KL_ROCK_VEIN_V] = klVein(klRock(2247, 0.1), 2248, ['#4a2496', '#9a56f6', '#d2a6ff', '#f4e6ff'].map((c) => emi(c)));
  colossus(0).forEach((p, i) => (list[T.KL_FACE + i] = p));
  colossus(1).forEach((p, i) => (list[T.KL_GLUTFACE + i] = p));
  list[T.KL_CREN_G] = klCren(CRYPT, GHOST, GHOST_HI);
  list[T.KL_CREN_M] = klCren(TOWN, MOONGLOW[1], MOONGLOW[2]);
  list[T.KL_CREN_V] = klCren(DARK, VIOLET, MAGENTA);
  list[T.KL_TOMB] = sarcSide(CRYPT, GHOST, 2251);
  list[T.KL_TOMB_TOP] = sarcTop(CRYPT, GHOST, 2252);

  for (let i = 0; i < T.COUNT; i++) if (!list[i]) throw new Error('Kachel ' + i + ' fehlt');
  const data = new Uint8Array(T.COUNT * TILE * TILE * 4);
  list.forEach((p, i) => data.set(p.d, i * TILE * TILE * 4));
  return { data, list };
}
