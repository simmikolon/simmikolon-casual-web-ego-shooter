// Arena 9: die Zwingburg – das zweite Level (mechanics/stationen.ts), mit mehr und kleineren Orten als der Abstieg: neun Stationen, die
// meisten mit einer einzigen Welle. Am Ende jeder dritten wartet ein Fürst, und dort sind es zwei.
//
// Es geht hinauf: aus dem Moor durch die Grotte unter der Burg und das Maul eines Kolosses in die Küche, durch Schmiede und Orgelsaal zum
// Thron und über den Mondgarten aufs Dach des Rabenturms, wo es gewittert. Jeder Ort hat seine Steine, seine Farbstimmung und ein
// Bauwerk, auf das man beim Eintreten blickt – darin sitzt sein Ausgang. Gebaut ist alles aus den Kacheln und Bildern der übrigen Arenen.
//
//   x  0              28             56
//      ┌ Schlund ─────┐             9 Rabenturm
//      3 Schlucht     4 Küche       8 Mondgarten
//      2 Pilzgrotte   5 Schmiede    7 Thronsaal
//      1 Galgenmoor   6 Orgelsaal   ┘
//                     └ Königsgang ─┘
import { T } from '../../art/tiles/ids';
import type { Theme } from '../../gfx/renderer';
import type { ArenaDef, StationDef } from '../arena-def';
import { WATER_DEPTH } from '../arena';
import { UNLOCK_WAVE } from '../data/waves';
import { einrichtung, plan, type Bau, type Platz } from './level/werk';
import { DACH, dachNass, raeder } from './zwingburg/dach';
import { GARTEN } from './zwingburg/garten';
import { GROTTE } from './zwingburg/grotte';
import { KUECHE } from './zwingburg/kueche';
import { MOOR } from './zwingburg/moor';
import { ORGELSAAL } from './zwingburg/orgel';
import { FAELLE, SCHLUCHT } from './zwingburg/schlucht';
import { SCHMIEDE } from './zwingburg/schmiede';
import { THRONSAAL } from './zwingburg/thron';
import { AUFGANG, DARRE, ESSENGANG, HOEHLENMUND, KOENIGSGANG, SCHLUND, SPALT, WENDEL } from './zwingburg/wege';

/** Wo jeder Teil liegt; y = sein Boden in Viertelschritten. Jeder Ort liegt zwei höher als der davor. */
const A = 0,
  B = 28,
  D = 56;
const platz = (bau: Bau, x: number, z: number, y: number): Platz => ({ bau, x, z, y });
const SCHLUCHTP = platz(SCHLUCHT, A, 6, 4),
  GROTTEP = platz(GROTTE, A, 31, 2),
  MOORP = platz(MOOR, A, 54, 0),
  KUECHEP = platz(KUECHE, B, 6, 6),
  SCHMIEDEP = platz(SCHMIEDE, B, 28, 8),
  ORGELP = platz(ORGELSAAL, B, 50, 10),
  THRONP = platz(THRONSAAL, D, 51, 12),
  GARTENP = platz(GARTEN, D, 28, 14),
  DACHP = platz(DACH, D, 2, 16);
const TEILE: Platz[] = [
  MOORP,
  platz(HOEHLENMUND, A + 10, 51, 0),
  GROTTEP,
  platz(SPALT, A + 10, 28, 2),
  SCHLUCHTP,
  platz(SCHLUND, A + 10, 0, 4),
  KUECHEP,
  platz(DARRE, B + 10, 25, 6),
  SCHMIEDEP,
  platz(ESSENGANG, B + 10, 47, 8),
  ORGELP,
  platz(KOENIGSGANG, B + 10, 71, 10),
  THRONP,
  platz(AUFGANG, D + 10, 48, 12),
  GARTENP,
  platz(WENDEL, D + 10, 25, 14),
  DACHP,
];
const W = 82,
  H = 77;
const { map, heights, cells } = plan(W, H, TEILE);
const { lichter, fest, deko } = einrichtung(TEILE);

const MOND: Theme['moonDir'] = [0.42, 0.78, 0.46];
const NORDEN = -Math.PI / 2,
  SUEDEN = Math.PI / 2;

const GLUTSCHEIN: Theme['glow'] = [1.1, 0.38, 0.07],
  WASSERSCHEIN: Theme['glow2'] = [0.08, 0.5, 0.62];
/** Farbstimmungen: Moorgrün, Türkis, Eisblau, Gift, Eisen und Glut, Kerzenviolett, Schwarzgold, Amethyst, Stahl */
const STIMMUNG: Record<'moor' | 'grotte' | 'schlucht' | 'kueche' | 'schmiede' | 'orgel' | 'thron' | 'garten' | 'dach', Theme> = {
  moor: {
    fog: [0.04, 0.052, 0.026],
    fogDensity: 0.034,
    ambient: [0.118, 0.132, 0.094],
    moonDir: MOND,
    moonCol: [0.22, 0.26, 0.14],
    glow: GLUTSCHEIN,
    glow2: [0.16, 0.34, 0.14],
    sky: {
      top: [0.01, 0.016, 0.012],
      horizon: [0.2, 0.22, 0.05],
      auroraA: [0.55, 0.75, 0.2],
      auroraB: [0.3, 0.55, 0.28],
      moon: [0.86, 0.84, 0.56],
      moonDark: [0.54, 0.54, 0.34],
      halo: [0.36, 0.38, 0.14],
      ridge: [0.016, 0.022, 0.012],
    },
  },
  grotte: {
    fog: [0.016, 0.046, 0.056],
    fogDensity: 0.036,
    ambient: [0.108, 0.14, 0.158],
    moonDir: MOND,
    moonCol: [0.1, 0.16, 0.18],
    glow: GLUTSCHEIN,
    glow2: [0.08, 0.6, 0.6],
    sky: {
      top: [0.006, 0.018, 0.026],
      horizon: [0.04, 0.18, 0.2],
      auroraA: [0.2, 0.95, 0.85],
      auroraB: [0.6, 0.35, 1],
      moon: [0.7, 0.8, 0.9],
      moonDark: [0.4, 0.5, 0.6],
      halo: [0.16, 0.36, 0.42],
      ridge: [0.01, 0.026, 0.032],
    },
  },
  schlucht: {
    fog: [0.022, 0.044, 0.07],
    fogDensity: 0.032,
    ambient: [0.118, 0.145, 0.19],
    moonDir: MOND,
    moonCol: [0.19, 0.27, 0.4],
    glow: GLUTSCHEIN,
    glow2: WASSERSCHEIN,
    mist: { a: [0.14, 0.26, 0.34], b: [0.14, 0.26, 0.34], k: 0.3 },
    sky: {
      top: [0.008, 0.018, 0.045],
      horizon: [0.06, 0.18, 0.3],
      auroraA: [0.15, 0.85, 0.95],
      auroraB: [0.35, 0.45, 1],
      moon: [0.78, 0.88, 0.98],
      moonDark: [0.44, 0.56, 0.74],
      halo: [0.2, 0.38, 0.58],
      ridge: [0.012, 0.028, 0.046],
    },
  },
  kueche: {
    fog: [0.022, 0.044, 0.026],
    fogDensity: 0.03,
    ambient: [0.132, 0.15, 0.124],
    moonDir: MOND,
    moonCol: [0.12, 0.16, 0.12],
    glow: GLUTSCHEIN,
    sky: {
      top: [0.008, 0.018, 0.012],
      horizon: [0.06, 0.2, 0.08],
      auroraA: [0.3, 1, 0.4],
      auroraB: [0.7, 0.9, 0.3],
      moon: [0.8, 0.86, 0.66],
      moonDark: [0.5, 0.56, 0.4],
      halo: [0.24, 0.4, 0.2],
      ridge: [0.012, 0.026, 0.016],
    },
  },
  schmiede: {
    fog: [0.06, 0.028, 0.014],
    fogDensity: 0.028,
    ambient: [0.16, 0.124, 0.104],
    moonDir: MOND,
    moonCol: [0.14, 0.13, 0.14],
    glow: [1.25, 0.42, 0.07],
    sky: {
      top: [0.022, 0.01, 0.008],
      horizon: [0.34, 0.14, 0.03],
      auroraA: [1, 0.5, 0.12],
      auroraB: [0.9, 0.36, 0.1],
      moon: [0.9, 0.84, 0.7],
      moonDark: [0.6, 0.5, 0.4],
      halo: [0.5, 0.28, 0.12],
      ridge: [0.036, 0.016, 0.012],
    },
  },
  orgel: {
    fog: [0.034, 0.024, 0.06],
    fogDensity: 0.026,
    ambient: [0.146, 0.13, 0.176],
    moonDir: MOND,
    moonCol: [0.16, 0.15, 0.24],
    glow: GLUTSCHEIN,
    sky: {
      top: [0.014, 0.01, 0.034],
      horizon: [0.16, 0.08, 0.24],
      auroraA: [0.6, 0.4, 1],
      auroraB: [0.9, 0.7, 0.3],
      moon: [0.8, 0.78, 0.86],
      moonDark: [0.48, 0.46, 0.6],
      halo: [0.3, 0.26, 0.5],
      ridge: [0.02, 0.014, 0.04],
    },
  },
  thron: {
    fog: [0.018, 0.03, 0.048],
    fogDensity: 0.024,
    ambient: [0.15, 0.148, 0.166],
    moonDir: MOND,
    moonCol: [0.14, 0.17, 0.24],
    glow: GLUTSCHEIN,
    sky: {
      top: [0.008, 0.012, 0.024],
      horizon: [0.2, 0.15, 0.05],
      auroraA: [0.3, 0.7, 1],
      auroraB: [1, 0.75, 0.3],
      moon: [0.9, 0.84, 0.68],
      moonDark: [0.56, 0.52, 0.42],
      halo: [0.4, 0.34, 0.18],
      ridge: [0.016, 0.016, 0.024],
    },
  },
  garten: {
    fog: [0.044, 0.026, 0.076],
    fogDensity: 0.028,
    ambient: [0.13, 0.116, 0.186],
    moonDir: MOND,
    moonCol: [0.24, 0.24, 0.42],
    glow: GLUTSCHEIN,
    glow2: [0.3, 0.3, 0.75],
    sky: {
      top: [0.012, 0.008, 0.04],
      horizon: [0.2, 0.07, 0.28],
      auroraA: [0.7, 0.35, 1],
      auroraB: [0.35, 0.6, 1],
      moon: [0.86, 0.84, 0.98],
      moonDark: [0.5, 0.48, 0.74],
      halo: [0.36, 0.28, 0.62],
      ridge: [0.022, 0.014, 0.05],
    },
  },
  dach: {
    fog: [0.028, 0.042, 0.075],
    fogDensity: 0.026,
    ambient: [0.135, 0.17, 0.256],
    moonDir: [0.3, 0.8, -0.52],
    moonCol: [0.25, 0.34, 0.52],
    glow: GLUTSCHEIN,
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
};

const gitter = (p: Platz, z: number): [number, number] => [p.x + 12, p.z + z];
/**
 * Ein Ort zwischen seinen Gittern: Man kommt `rein` in dieser Zeile und geht `raus` in jener; der Altar liegt auf der Achse
 * zwischen den Zeilen `altar` - 1 und `altar`.
 */
const station = (p: Platz, name: string, rein: number, altar: number, raus: number, theme: Theme, more: Partial<StationDef> = {}): StationDef => {
  const nord = rein > altar;
  return {
    name,
    waves: 1,
    start: { x: p.x + 13, z: p.z + rein + (nord ? -2 : 3), yaw: nord ? NORDEN : SUEDEN },
    altar: { x: p.x + 13, z: p.z + altar },
    back: gitter(p, rein),
    forth: gitter(p, raus),
    theme,
    ...more,
  };
};
const DACHRAEDER = raeder(DACHP.x, DACHP.y / 4, DACHP.z);

const STATIONEN: StationDef[] = [
  station(MOORP, 'DAS GALGENMOOR', 20, 10, 0, STIMMUNG.moor, { back: undefined }),
  station(GROTTEP, 'DIE PILZGROTTE', 19, 10, 0, STIMMUNG.grotte),
  station(SCHLUCHTP, 'DIE KOLOSSSCHLUCHT', 21, 11, 0, STIMMUNG.schlucht, { waves: 2, himmel: 'krypta', boss: 'DER NEBELFÜRST', bossKind: 'mist' }),
  station(KUECHEP, 'DIE HEXENKÜCHE', 0, 10, 18, STIMMUNG.kueche),
  station(SCHMIEDEP, 'DIE SEELENSCHMIEDE', 0, 9, 18, STIMMUNG.schmiede),
  station(ORGELP, 'DER ORGELSAAL', 0, 10, 20, STIMMUNG.orgel, { waves: 2, boss: 'DER GEBEINFÜRST', bossKind: 'bone' }),
  station(THRONP, 'DER THRONSAAL', 19, 11, 0, STIMMUNG.thron),
  station(GARTENP, 'DER MONDGARTEN', 19, 9, 0, STIMMUNG.garten),
  station(DACHP, 'DER RABENTURM', 22, 11, 0, STIMMUNG.dach, {
    forth: undefined,
    waves: 2,
    himmel: 'rabenstein',
    boss: 'DER RABENFÜRST',
    bossKind: 'storm',
    rods: DACHRAEDER,
    tip: 'KNISTERT EIN RAD, SCHLÄGT DER BLITZ IN SEIN WASSER',
  }),
];

export const ZWINGBURG: ArenaDef = {
  id: 'zwingburg',
  name: 'DIE ZWINGBURG',
  where: 'IN DER ZWINGBURG',
  fein: true,
  himmel: 'kloster',
  unlockWave: UNLOCK_WAVE,
  stations: STATIONEN,
  start: STATIONEN[0].start,
  altar: STATIONEN[0].altar,
  theme: STIMMUNG.moor,
  tip: 'NEUN KLEINE STATIONEN HINAUF - OBEN WARTET DAS GEWITTER',
  tipCol: [0.62, 0.8, 1],
  map,
  heights,
  cells,
  rimTex: T.KH_RETAIN,
  bankTex: T.WATERRIM,
  capTex: T.KH_CAP,
  flanks: true,
  stacked: true,
  spawnPath: 30,
  lightBudget: 38,
  lightReach: 26,
  falls: FAELLE.map(([x, z]) => ({ x: SCHLUCHTP.x + x, z: SCHLUCHTP.z + z, y: SCHLUCHTP.y / 4 - WATER_DEPTH, dx: 0, dz: 1, w: 2 })),
  musicKey: -1,
  boss: 'DREI FÜRSTEN',
  wet: (x, z) => dachNass(x - DACHP.x, z - DACHP.z),
  // Spiegel: der schwarze Boden des Thronsaals, die Lachen auf dem Dach
  mirrors: [
    { y: THRONP.y / 4, x0: THRONP.x + 2, z0: THRONP.z, x1: THRONP.x + 24, z1: THRONP.z + 20, k: 0.9 },
    { y: DACHP.y / 4, x0: DACHP.x, z0: DACHP.z, x1: DACHP.x + 26, z1: DACHP.z + 23, k: 0.95, sky: true },
  ],
  mix: { skull: 1.2, wraith: 1.2, imp: 1.15 },
  lights: () => lichter,
  fixed: () => fest,
  props: () => deko,
};
