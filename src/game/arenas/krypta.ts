// Arena 2: die Glutkrypta.
import { UNLOCK_WAVE } from '../data/waves';
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { ArenaDef, LightDef } from '../arena-def';
import { type CellType, LINTEL, h2 } from '../arena';
import { VIOLET, torch4 } from './common';

// ---------------------------------------------------------------- Arena 2

export const EMBER: RGB = [1.0, 0.42, 0.1];
export const VAULT_H = 2.5;

export const basaltBase = (x: number, z: number): number => {
  const r = h2(x * 3 + 1, z * 5 + 2);
  return r < 0.1 ? T.EMBER_RUNE : r < 0.26 ? T.BASALT_CRACK : T.BASALT;
};
export const basaltMid = (x: number, z: number): number => (h2(x * 7 + 3, z * 3 + 5) < 0.14 ? T.BASALT_CRACK : T.BASALT2);
export const ashMix = (x: number, z: number): number => {
  const r = h2(x + 11, z + 7);
  return r < 0.5 ? T.ASH : r < 0.82 ? T.ASH2 : T.ASH3;
};

/**
 * Kartenzeichen der Glutkrypta:
 *   ~ Glut unter freiem Himmel   ^ Glut unter dem Gewölbe   F Glutfall (Wand)
 *   = Steg unter freiem Himmel   + Steg unter dem Gewölbe   S Sarkophag (niedrige Deckung)
 */
const KRYPTA_CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: basaltBase },
      { y0: 1, y1: 2, tex: basaltMid },
      { y0: 2, y1: 3, tex: T.EMBER_TRIM },
    ],
  },
  F: {
    solid: true,
    height: 3,
    ceil: 0,
    footTex: T.LAVAFALL,
    segs: [
      { y0: 0, y1: 1, tex: T.LAVAFALL },
      { y0: 1, y1: 2, tex: T.LAVAFALL },
      { y0: 2, y1: 3, tex: T.FALLMOUTH },
    ],
  },
  P: {
    solid: true,
    height: VAULT_H + LINTEL,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.EMBER_PILLAR },
      { y0: 1, y1: 2, tex: T.EMBER_PILLAR_TOP },
      { y0: 2, y1: VAULT_H, tex: T.EMBER_PILLAR_TOP },
      { y0: VAULT_H, y1: VAULT_H + LINTEL, tex: T.EMBER_TRIM },
    ],
  },
  O: {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.OBSIDIAN },
      { y0: 1, y1: 2, tex: T.OBSIDIAN2 },
      { y0: 2, y1: 3, tex: T.EMBER_TRIM },
    ],
  },
  S: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.SARC }], topTex: T.SARCTOP },
  '.': { solid: false, height: 0, ceil: 0, floorTex: ashMix },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.ASH_RUNE },
  ',': { solid: false, height: 0, ceil: VAULT_H, floorTex: ashMix, ceilTex: T.VAULT },
  '~': { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true },
  '^': { solid: false, height: 0, ceil: VAULT_H, floorTex: T.LAVA, ceilTex: T.VAULT, lava: true },
  '=': { solid: false, height: 0, ceil: 0, floorTex: T.GRATE },
  '+': { solid: false, height: 0, ceil: VAULT_H, floorTex: T.GRATE, ceilTex: T.VAULT },
};

/**
 * Die Glutkrypta: der Altar steht auf einer Insel unter freiem Himmel, umgeben von einem
 * Glutgraben. Vier Glutfälle speisen Rinnen, die das Gewölbe ringsum in vier Räume teilen.
 * Jeder Raum hat einen Steg zur Insel und je einen zu den beiden Nachbarräumen – alles
 * drehsymmetrisch wie ein Windrad.
 */
export const KRYPTA: ArenaDef = {
  id: 'krypta',
  name: 'DIE GLUTKRYPTA',
  where: 'IN DER GLUTKRYPTA',
  unlockWave: UNLOCK_WAVE,
  cells: KRYPTA_CELLS,
  lintelTex: T.EMBER_TRIM,
  map: [
    '###############FF###############',
    '####,,,,,,,,,,,^^,,,,,,,,,,,####',
    '###,,,,,,,,,,,,^^,,,,,,,,,,,,###',
    '##,,,,,,,,,,,,,^^,,,,,,,,,,,,,##',
    '#,,,OO,,,,,,,,,++,,,SS,,,,OO,,,#',
    '#,,,OO,,,,,SS,,++,,,,,,,,,OO,,,#',
    '#,,,,,,,,,,,,,,++,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,^^,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,^^,,,,,,,,,,,,,,#',
    '#,,,,,,,,P~~~==~~~~~~~P,,,,,,,,#',
    '#,,,S,,,,~~~~==~~~~~~~~,,,,,,,,#',
    '#,,,S,,,,~~~~==~~~~~~~~,,,S,,,,#',
    '#,,,,,,,,~~~........~~~,,,S,,,,#',
    '#,,,,,,,,~~~.::::::.===,,,,,,,,#',
    '#,,,,,,,,~~~.:....:.===,,,,,,,,#',
    'F^^^+++^^~~~.:.BB.:.~~~^^+++^^^F',
    'F^^^+++^^~~~.:.BB.:.~~~^^+++^^^F',
    '#,,,,,,,,===.:....:.~~~,,,,,,,,#',
    '#,,,,,,,,===.::::::.~~~,,,,,,,,#',
    '#,,,,S,,,~~~........~~~,,,,,,,,#',
    '#,,,,S,,,~~~~~~~~==~~~~,,,,S,,,#',
    '#,,,,,,,,~~~~~~~~==~~~~,,,,S,,,#',
    '#,,,,,,,,P~~~~~~~==~~~P,,,,,,,,#',
    '#,,,,,,,,,,,,,,^^,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,^^,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,++,,,,,,,,,,,,,,#',
    '#,,,OO,,,,,,,,,++,,SS,,,,,OO,,,#',
    '#,,,OO,,,,SS,,,++,,,,,,,,,OO,,,#',
    '##,,,,,,,,,,,,,^^,,,,,,,,,,,,,##',
    '###,,,,,,,,,,,,^^,,,,,,,,,,,,###',
    '####,,,,,,,,,,,^^,,,,,,,,,,,####',
    '###############FF###############',
  ],
  // im Südost-Raum, mit Blick über den Steg auf die Insel
  start: { x: 18, z: 27.2, yaw: -Math.PI / 2 },
  altar: { x: 16, z: 16 },
  tip: 'GLUT VERBRENNT - BODENMONSTER MÜSSEN AUSSEN HERUM',
  tipCol: [1, 0.6, 0.2],
  spawnPath: 30,
  mix: { skull: 1.35, spitter: 1.2, toad: 1.25, pyro: 1.3 },
  musicKey: -3,
  boss: 'DER ASCHEFÜRST',
  bossKind: 'ash',
  theme: {
    fog: [0.06, 0.02, 0.026],
    fogDensity: 0.05,
    ambient: [0.125, 0.085, 0.1],
    moonDir: [0.42, 0.78, 0.46],
    moonCol: [0.14, 0.15, 0.24],
    glow: [1.25, 0.4, 0.07],
    // Glutnacht: dunkelroter Himmel, Feuerschein statt Polarlicht, ein bleicher Mond
    sky: {
      top: [0.03, 0.006, 0.012],
      horizon: [0.34, 0.075, 0.03],
      auroraA: [1.0, 0.5, 0.1],
      auroraB: [0.95, 0.12, 0.2],
      moon: [0.9, 0.86, 0.74],
      moonDark: [0.62, 0.5, 0.42],
      halo: [0.5, 0.22, 0.12],
      ridge: [0.04, 0.012, 0.016],
    },
  },
  lights: () => {
    const L: LightDef[] = [];
    // alles steht viermal da, jeweils um 90° um die Mitte gedreht
    const C = 16;
    const turn = (k: number, x: number, z: number): [number, number] => {
      for (let i = 0; i < k; i++) [x, z] = [2 * C - z, x];
      return [x, z];
    };
    // Kristall über dem Altar
    L.push({ x: C, y: 1.5, z: C, radius: 9, col: VIOLET, sprite: 'crystal', sx: C, sy: 0.72, sz: C, phase: 0 });
    // Glutfälle: unsichtbare Lichtquellen davor
    for (let k = 0; k < 4; k++) {
      const [x, z] = turn(k, C, 1.7);
      L.push({ x, y: 1.2, z, radius: 8.5, col: [EMBER[0] * 1.5, EMBER[1] * 1.5, EMBER[2] * 1.5], sprite: '', sx: x, sy: 0, sz: z, phase: k * 1.7 });
    }
    // kalte Flammen an den Eckpfeilern des Grabens, den Räumen zugewandt
    torch4(L, C, 22.5, 9, 0, -1, 'c', 1.0);
    torch4(L, C, 23, 9.5, 1, 0, 'c', 1.0);
    // ... und an den Außenwänden jedes Raums
    torch4(L, C, 21.5, 1, 0, 1, 'c');
    torch4(L, C, 31, 8.5, -1, 0, 'c');
    // Glutfackeln an den großen Pfeilern, zur Raummitte hin
    torch4(L, C, 26, 5, -1, 0, 'o', 1.0);
    torch4(L, C, 27, 6, 0, 1, 'o', 1.0);
    return L;
  },
};
