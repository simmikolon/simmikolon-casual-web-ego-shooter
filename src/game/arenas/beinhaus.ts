// Arena 3: das Beinhaus.
import { UNLOCK_WAVE } from '../data/waves';
import { T } from '../../art/tiles/ids';
import type { ArenaDef, LightDef } from '../arena-def';
import { type CellType, h2 } from '../arena';
import { GHOST, VIOLET, torch4 } from './common';
import { VAULT_H } from './krypta';

// ---------------------------------------------------------------- Arena 3

/** Höhe der Durchgänge – darüber sitzt der Sturz mit dem Schädel */
export const DOOR_H = 2;

/**
 * Das Beinhaus: neun Kammern im Quadrat – der Altarhof in der Mitte, vier Höfe mit Beintürmen
 * in den Ecken, dazwischen vier Grüfte unter dem Gewölbe. Zwölf Durchgänge verbinden die
 * Nachbarn, jeder mit einem Fallgitter. Drehsymmetrisch wie die Glutkrypta.
 *
 * Kartenzeichen:
 *   G Durchgang mit Fallgitter   J Türpfosten mit Führungsnut   S Gebeinkiste (niedrige Deckung)
 *   O Beinturm                   P Knochenpfeiler unter dem Gewölbe
 */
const BEIN_MAP = [
  '################################',
  '#........#,,,,,,,,,,,,#........#',
  '#.S......#,,,,,SS,,,,,#......S.#',
  '#........J,,,P,,,,P,,,J........#',
  '#...OO...G,,,,,,,,,,,,G...OO...#',
  '#...OO...G,,,,,,,,,,,,G...OO...#',
  '#........J,,,P,,,,P,,,J........#',
  '#........#,,,,,,,,,,,,#........#',
  '#........#,,,,,,,,,,,,#........#',
  '###JGGJ#######JGGJ#######JGGJ###',
  '#,,,,,,,,#............#,,,,,,,,#',
  '#,,,,,,,,#.O........O.#,,,,,,,,#',
  '#,,,,,,,,#............#,,,,,,,,#',
  '#,,P,,P,,#...::::::...#,,P,,P,,#',
  '#,,,,,,,,J...:....:...J,,,,,,,,#',
  '#,S,,,,,,G...:.BB.:...G,,,,,,S,#',
  '#,S,,,,,,G...:.BB.:...G,,,,,,S,#',
  '#,,,,,,,,J...:....:...J,,,,,,,,#',
  '#,,P,,P,,#...::::::...#,,P,,P,,#',
  '#,,,,,,,,#............#,,,,,,,,#',
  '#,,,,,,,,#.O........O.#,,,,,,,,#',
  '#,,,,,,,,#............#,,,,,,,,#',
  '###JGGJ#######JGGJ#######JGGJ###',
  '#........#,,,,,,,,,,,,#........#',
  '#........#,,,,,,,,,,,,#........#',
  '#........J,,,P,,,,P,,,J........#',
  '#...OO...G,,,,,,,,,,,,G...OO...#',
  '#...OO...G,,,,,,,,,,,,G...OO...#',
  '#........J,,,P,,,,P,,,J........#',
  '#.S......#,,,,,SS,,,,,#......S.#',
  '#........#,,,,,,,,,,,,#........#',
  '################################',
];

const beinAt = (x: number, z: number): string => BEIN_MAP[z]?.[x] ?? '#';
export const ossBase = (x: number, z: number): number => (h2(x * 3 + 1, z * 5 + 2) < 0.16 ? T.OSS_SKULLS_LIT : T.OSS_SKULLS);
export const ossFloor = (x: number, z: number): number => {
  const r = h2(x + 5, z + 13);
  return r < 0.5 ? T.OSS_FLOOR : r < 0.82 ? T.OSS_FLOOR2 : T.OSS_FLOOR3;
};
/** Schwelle und Schlitz darüber: die Schiene läuft quer zum Durchgang */
const sillTex = (x: number, z: number): number => (beinAt(x - 1, z) !== '.' && beinAt(x - 1, z) !== ',' ? T.OSS_SILL_H : T.OSS_SILL_V);
/** Der Sturz ist zwei Zellen breit: linke und rechte Hälfte des Schädels */
export const archTex = (x: number, z: number): number => (beinAt(x - 1, z) === 'G' || beinAt(x, z - 1) === 'G' ? T.OSS_ARCH_R : T.OSS_ARCH_L);

const BEIN_CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: ossBase },
      { y0: 1, y1: 2, tex: T.OSS_BONES },
      { y0: 2, y1: 3, tex: T.OSS_STONE },
    ],
  },
  J: {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.OSS_JAMB },
      { y0: 1, y1: 2, tex: T.OSS_JAMB },
      { y0: 2, y1: 3, tex: T.OSS_STONE },
    ],
  },
  G: {
    solid: false,
    height: 0,
    ceil: DOOR_H,
    gate: true,
    floorTex: sillTex,
    ceilTex: sillTex,
    lintel: [{ y0: DOOR_H, y1: 3, tex: archTex }],
  },
  P: {
    solid: true,
    height: VAULT_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.OSS_PILLAR },
      { y0: 1, y1: 2, tex: T.OSS_PILLAR_TOP },
      { y0: 2, y1: VAULT_H, tex: T.OSS_PILLAR_TOP },
    ],
  },
  O: {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.OSS_SKULLS_LIT },
      { y0: 1, y1: 2, tex: T.OSS_BONES },
      { y0: 2, y1: 3, tex: T.OSS_SKULLS },
    ],
  },
  S: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.OSS_BOX }], topTex: T.OSS_BOXTOP },
  '.': { solid: false, height: 0, ceil: 0, floorTex: ossFloor },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.OSS_RUNE },
  ',': { solid: false, height: 0, ceil: VAULT_H, floorTex: ossFloor, ceilTex: T.OSS_VAULT },
};

export const BEINHAUS: ArenaDef = {
  id: 'beinhaus',
  name: 'DAS BEINHAUS',
  where: 'IM BEINHAUS',
  unlockWave: UNLOCK_WAVE,
  cells: BEIN_CELLS,
  map: BEIN_MAP,
  // in der Südgruft, mit Blick durch den Durchgang auf den Altar
  start: { x: 16, z: 27, yaw: -Math.PI / 2 },
  altar: { x: 16, z: 16 },
  tip: 'MIT JEDER WELLE FALLEN ANDERE GITTER',
  tipCol: [0.6, 1, 0.8],
  spawnPath: 34,
  mix: { skull: 1.3, wraith: 1.3, revenant: 1.4 },
  musicKey: 2,
  boss: 'DER GEBEINFÜRST',
  bossKind: 'bone',
  bossTint: [0.82, 1, 0.8],
  theme: {
    fog: [0.02, 0.048, 0.044],
    fogDensity: 0.056,
    ambient: [0.085, 0.115, 0.105],
    moonDir: [0.42, 0.78, 0.46],
    moonCol: [0.13, 0.17, 0.15],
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
  lights: () => {
    const L: LightDef[] = [];
    const C = 16;
    // Kristall über dem Altar
    L.push({ x: C, y: 1.5, z: C, radius: 9, col: VIOLET, sprite: 'crystal', sx: C, sy: 0.72, sz: C, phase: 0 });
    // Totenlichter an den Beintürmen der Höfe
    torch4(L, C, 6, 5, 1, 0, 'g', 1.0);
    torch4(L, C, 4, 5, -1, 0, 'g', 1.0);
    // Kerzenschein in den Grüften: an zwei Pfeilern über Kreuz ...
    torch4(L, C, 14, 3.5, 1, 0, 'o', 1.0);
    torch4(L, C, 18, 6.5, -1, 0, 'o', 1.0);
    // ... und eine Totenlaterne unter dem Gewölbe, vor dem Durchgang zum Altar
    let x = C,
      z = 5.5;
    for (let k = 0; k < 4; k++) {
      L.push({ x, y: 1.6, z, radius: 6, col: [GHOST[0] * 0.8, GHOST[1] * 0.8, GHOST[2] * 0.8], sprite: 'lamp', sx: x, sy: VAULT_H - 14 / 32, sz: z, phase: k * 1.9 });
      [x, z] = [2 * C - z, x];
    }
    return L;
  },
};
