// Arena 10: die Katakomben – das dritte Level (mechanics/stationen.ts). Acht Orte tief hinab, mit zwölf Wellen; nach der dritten, der sechsten und
// der letzten Station steht ein Fürst.
//
// Die Inschrift über dem ersten Tor sagt, was dahinter kommt. Anders als in den übrigen Leveln hat jeder Ort nicht nur seine Farben, sondern auch
// seinen eigenen Grundriss: ein runder Schacht, fünf enge Gänge, eine Rundkirche mit Umgang, ein Säulenwald im Wasser, finstere Kammern, eine Grube
// unter Rippen, eine Halle mit Glutrinnen – und am Ende der geborstene Boden über dem Nichts. Gebaut ist alles aus vorhandenen Kacheln und Bildern.
//
//   x  0              33            65
//      3 Beinbaum ──→ 4 Zisterne    8 Abgrund
//      2 Grabgänge    5 Lichtlose
//      1 Grube        6 Riese ────→ 7 Aschekammer
import { T } from '../../art/tiles/ids';
import type { Theme } from '../../gfx/renderer';
import type { ArenaDef, MirrorDef, StationDef } from '../arena-def';
import { UNLOCK_WAVE } from '../data/waves';
import { ABGRUND, urgestein } from './katakomben/abgrund';
import { ASCHEKAMMER } from './katakomben/asche';
import { BEINBAUM, BEINBAUM_LACHEN } from './katakomben/beinbaum';
import { GAENGE, GAENGE_GAFFER, GAENGE_LACHEN } from './katakomben/gaenge';
import type { Lache } from './katakomben/gebein';
import { GRUBE, GRUBE_LACHEN } from './katakomben/grube';
import { LICHTLOS, LICHTLOS_GAFFER, LICHTLOS_LACHEN } from './katakomben/lichtlos';
import { RIESE, RIESE_GAFFER, RIESE_LACHEN } from './katakomben/riese';
import { ATEMSPALT, BRUCH, EINSTIEG, RINNE, SCHLACKE, SCHWELLE, TIEFE, WURZELGANG } from './katakomben/stollen';
import { ZISTERNE, ZISTERNE_FAELLE, zisterneNass } from './katakomben/zisterne';
import { pfuetzen } from './level/stein';
import { einrichtung, plan, type Bau, type Platz } from './level/werk';

/** Wo jeder Teil liegt; y = sein Boden in Viertelschritten. Jeder Stollen führt um TIEFE hinab */
const tief = (n: number): number => (7 - n) * TIEFE;
const platz = (bau: Bau, x: number, z: number, y: number): Platz => ({ bau, x, z, y });
// (an seiner Außenwand liegt das Tor der Grube höher als ihr Grund, ebenso die Galerie des Riesen: um zwei Viertel)
const GRUBEP = platz(GRUBE, 2, 58, tief(0) - 2),
  GAENGEP = platz(GAENGE, 2, 31, tief(1)),
  BAUMP = platz(BEINBAUM, 0, 0, tief(2)),
  WASSERP = platz(ZISTERNE, 33, 2, tief(3) - 1),
  LICHTLOSP = platz(LICHTLOS, 35, 29, tief(4)),
  RIESEP = platz(RIESE, 35, 56, tief(5) - 2),
  ASCHEP = platz(ASCHEKAMMER, 65, 58, tief(6)),
  ABGRUNDP = platz(ABGRUND, 65, 0, tief(7));
const TEILE: Platz[] = [
  GRUBEP,
  platz(EINSTIEG, 11, 53, tief(1)),
  GAENGEP,
  platz(WURZELGANG, 12, 26, tief(2)),
  BAUMP,
  platz(RINNE, 28, 10, tief(3)),
  WASSERP,
  platz(SCHWELLE, 45, 24, tief(4)),
  LICHTLOSP,
  platz(ATEMSPALT, 45, 51, tief(5)),
  RIESEP,
  platz(SCHLACKE, 60, 66, tief(6)),
  ASCHEP,
  platz(BRUCH, 77, 53, tief(7)),
  ABGRUNDP,
];
const W = 95,
  H = 83;
const { map, heights, cells } = plan(W, H, TEILE);
const { lichter, fest, deko } = einrichtung(TEILE);

const MOND: Theme['moonDir'] = [0.42, 0.78, 0.46];
const NORDEN = -Math.PI / 2,
  OSTEN = 0,
  SUEDEN = Math.PI / 2;
const GLUTSCHEIN: Theme['glow'] = [1.1, 0.38, 0.07];

/** Farbstimmungen: Mondblau, Honig, altes Gold und Grün, Türkis, Schwarz, Totengrün, Glut, Sternenviolett */
const STIMMUNG: Record<'grube' | 'gaenge' | 'baum' | 'wasser' | 'lichtlos' | 'riese' | 'asche' | 'abgrund', Theme> = {
  grube: {
    fog: [0.022, 0.034, 0.06],
    fogDensity: 0.026,
    ambient: [0.112, 0.136, 0.19],
    moonDir: [0.1, 0.97, 0.2],
    moonCol: [0.2, 0.28, 0.44],
    glow: GLUTSCHEIN,
    sky: {
      top: [0.006, 0.012, 0.034],
      horizon: [0.07, 0.13, 0.26],
      auroraA: [0.2, 0.5, 0.95],
      auroraB: [0.5, 0.6, 0.9],
      moon: [0.78, 0.86, 0.96],
      moonDark: [0.44, 0.54, 0.72],
      halo: [0.2, 0.32, 0.54],
      ridge: [0.01, 0.016, 0.036],
    },
  },
  gaenge: {
    fog: [0.046, 0.03, 0.014],
    fogDensity: 0.034,
    ambient: [0.146, 0.118, 0.084],
    moonDir: MOND,
    moonCol: [0.12, 0.11, 0.1],
    glow: GLUTSCHEIN,
    sky: {
      top: [0.014, 0.01, 0.006],
      horizon: [0.2, 0.13, 0.04],
      auroraA: [0.8, 0.6, 0.2],
      auroraB: [0.6, 0.5, 0.2],
      moon: [0.9, 0.84, 0.66],
      moonDark: [0.56, 0.5, 0.38],
      halo: [0.4, 0.3, 0.14],
      ridge: [0.024, 0.016, 0.01],
    },
  },
  baum: {
    fog: [0.03, 0.04, 0.022],
    fogDensity: 0.024,
    ambient: [0.126, 0.138, 0.112],
    moonDir: [0.02, 0.96, -0.28],
    moonCol: [0.32, 0.36, 0.24],
    glow: GLUTSCHEIN,
    sky: {
      top: [0.01, 0.02, 0.012],
      horizon: [0.24, 0.22, 0.07],
      auroraA: [0.6, 0.9, 0.35],
      auroraB: [0.9, 0.75, 0.3],
      moon: [0.96, 0.92, 0.7],
      moonDark: [0.62, 0.58, 0.4],
      halo: [0.42, 0.4, 0.2],
      ridge: [0.018, 0.024, 0.014],
    },
  },
  wasser: {
    fog: [0.01, 0.04, 0.052],
    fogDensity: 0.03,
    ambient: [0.094, 0.14, 0.16],
    moonDir: MOND,
    moonCol: [0.1, 0.17, 0.2],
    glow: GLUTSCHEIN,
    sky: {
      top: [0.004, 0.018, 0.026],
      horizon: [0.04, 0.18, 0.22],
      auroraA: [0.15, 0.9, 0.95],
      auroraB: [0.3, 0.6, 1],
      moon: [0.7, 0.84, 0.9],
      moonDark: [0.4, 0.54, 0.62],
      halo: [0.16, 0.36, 0.44],
      ridge: [0.008, 0.026, 0.034],
    },
  },
  lichtlos: {
    fog: [0.006, 0.007, 0.012],
    fogDensity: 0.06,
    ambient: [0.058, 0.062, 0.08],
    moonDir: MOND,
    moonCol: [0.05, 0.055, 0.075],
    glow: GLUTSCHEIN,
    sky: {
      top: [0.002, 0.003, 0.006],
      horizon: [0.02, 0.022, 0.04],
      auroraA: [0.1, 0.12, 0.2],
      auroraB: [0.1, 0.1, 0.2],
      moon: [0.4, 0.42, 0.5],
      moonDark: [0.2, 0.22, 0.3],
      halo: [0.06, 0.07, 0.12],
      ridge: [0.004, 0.004, 0.008],
    },
  },
  riese: {
    fog: [0.014, 0.05, 0.032],
    fogDensity: 0.026,
    ambient: [0.104, 0.146, 0.116],
    moonDir: MOND,
    moonCol: [0.12, 0.19, 0.14],
    glow: GLUTSCHEIN,
    sky: {
      top: [0.006, 0.022, 0.014],
      horizon: [0.05, 0.22, 0.1],
      auroraA: [0.3, 1, 0.5],
      auroraB: [0.75, 0.95, 0.4],
      moon: [0.86, 0.92, 0.7],
      moonDark: [0.52, 0.6, 0.42],
      halo: [0.26, 0.44, 0.24],
      ridge: [0.01, 0.03, 0.018],
    },
  },
  asche: {
    fog: [0.036, 0.028, 0.036],
    fogDensity: 0.026,
    ambient: [0.116, 0.122, 0.156],
    moonDir: MOND,
    moonCol: [0.14, 0.12, 0.13],
    glow: [1.2, 0.42, 0.08],
    sky: {
      top: [0.022, 0.01, 0.008],
      horizon: [0.34, 0.14, 0.04],
      auroraA: [1, 0.5, 0.14],
      auroraB: [0.9, 0.4, 0.14],
      moon: [0.9, 0.84, 0.72],
      moonDark: [0.6, 0.5, 0.42],
      halo: [0.5, 0.28, 0.14],
      ridge: [0.036, 0.018, 0.014],
    },
  },
  abgrund: {
    fog: [0.03, 0.018, 0.055],
    fogDensity: 0.011,
    ambient: [0.16, 0.132, 0.236],
    moonDir: [0.02, 0.62, -0.78],
    moonCol: [0.42, 0.33, 0.24],
    glow: GLUTSCHEIN,
    sky: {
      top: [0.01, 0.008, 0.03],
      horizon: [0.2, 0.07, 0.28],
      auroraA: [0.12, 0.62, 0.72],
      auroraB: [0.8, 0.2, 0.62],
      moon: [1, 0.86, 0.56],
      moonDark: [0.86, 0.42, 0.1],
      halo: [0.62, 0.34, 0.12],
      ridge: [0.012, 0.01, 0.028],
    },
  },
};

/** Ort in den Koordinaten seines Baus → auf der Karte */
const ort = (p: Platz, x: number, z: number): { x: number; z: number } => ({ x: x + p.x, z: z + p.z });
const gitter = (p: Platz, x: number, z: number): [number, number] => [x + p.x, z + p.z];

const STATIONEN: StationDef[] = [
  // auf dem Grund der Grube: über den Altar hinweg liest man die Inschrift
  { name: 'DIE LEICHENGRUBE', waves: 1, start: { ...ort(GRUBEP, 13, 21.5), yaw: NORDEN }, altar: ort(GRUBEP, 13, 13), forth: gitter(GRUBEP, 12, 0), theme: STIMMUNG.grube },
  { name: 'DIE GRABGÄNGE', waves: 1, start: { ...ort(GAENGEP, 13, 19), yaw: NORDEN }, altar: ort(GAENGEP, 13, 11), back: gitter(GAENGEP, 12, 21), forth: gitter(GAENGEP, 12, 0), theme: STIMMUNG.gaenge },
  { name: 'DER BEINBAUM', waves: 2, start: { ...ort(BAUMP, 15, 22.5), yaw: NORDEN }, altar: ort(BAUMP, 15, 14), back: gitter(BAUMP, 14, 25), forth: gitter(BAUMP, 27, 12), theme: STIMMUNG.baum, boss: 'DER GRUFTFÜRST' },
  { name: 'DIE ZISTERNE', waves: 1, start: { ...ort(WASSERP, 3, 11), yaw: OSTEN }, altar: ort(WASSERP, 15, 11), back: gitter(WASSERP, 0, 10), forth: gitter(WASSERP, 14, 21), theme: STIMMUNG.wasser },
  { name: 'DIE LICHTLOSEN', waves: 1, start: { ...ort(LICHTLOSP, 13, 3), yaw: SUEDEN }, altar: ort(LICHTLOSP, 13, 11), back: gitter(LICHTLOSP, 12, 0), forth: gitter(LICHTLOSP, 12, 21), theme: STIMMUNG.lichtlos, tip: 'HIER BRENNT NUR DEINE LAMPE' },
  { name: 'DAS RIESENGRAB', waves: 2, start: { ...ort(RIESEP, 13, 2.6), yaw: SUEDEN }, altar: ort(RIESEP, 13, 11), back: gitter(RIESEP, 12, 0), forth: gitter(RIESEP, 24, 12), theme: STIMMUNG.riese, boss: 'DER GEBEINFÜRST', bossKind: 'bone' },
  { name: 'DIE ASCHEKAMMER', waves: 2, start: { ...ort(ASCHEP, 3, 11), yaw: OSTEN }, altar: ort(ASCHEP, 15, 11), back: gitter(ASCHEP, 0, 10), forth: gitter(ASCHEP, 14, 0), theme: STIMMUNG.asche },
  {
    name: 'DER ABGRUND',
    waves: 2,
    start: { ...ort(ABGRUNDP, 15, 49), yaw: NORDEN },
    altar: ort(ABGRUNDP, 15, 38),
    back: gitter(ABGRUNDP, 14, 52),
    theme: STIMMUNG.abgrund,
    himmel: 'sonnengrab',
    boss: 'DER SONNENFRESSER',
    bossKind: 'sun',
    pull: true,
    tip: 'ATMET DAS LOCH EIN, HINTER EINE MAUER! WEG VOM RAND!',
  },
];

const gaffer = (p: Platz, list: NonNullable<ArenaDef['gazers']>): NonNullable<ArenaDef['gazers']> => list.map((g) => ({ ...g, ...ort(p, g.x, g.z), y: g.y + p.y / 4 }));

/** Wo man durch Wasser läuft: die Pfützen der Orte und die ganze Zisterne */
const PFUETZEN = ([[GRUBEP, GRUBE_LACHEN], [GAENGEP, GAENGE_LACHEN], [BAUMP, BEINBAUM_LACHEN], [LICHTLOSP, LICHTLOS_LACHEN], [RIESEP, RIESE_LACHEN]] as [Platz, Lache[]][]).map(([p, l]) => pfuetzen(l.map(([x, z, rx, rz]): Lache => [x + p.x, z + p.z, rx, rz])).nass);
/** Jeder Ort hat seinen Spiegel: so weit wie seine Karte, dazu der Stollen, durch den man kommt (`n`, `w`: so viele Zellen davor, `s`: dahinter) */
const spiegel = (p: Platz, k: number, sky = false, { n = 0, w = 0, s = 0 } = {}): MirrorDef => ({ y: p.y / 4, x0: p.x - w, z0: p.z - n, x1: p.x + p.bau.map[0].length, z1: p.z + p.bau.map.length + s, k, sky });

export const KATAKOMBEN: ArenaDef = {
  id: 'katakomben',
  name: 'DIE KATAKOMBEN',
  where: 'IN DEN KATAKOMBEN',
  fein: true,
  himmel: 'kloster',
  unlockWave: UNLOCK_WAVE,
  stations: STATIONEN,
  start: STATIONEN[0].start,
  altar: STATIONEN[0].altar,
  theme: STIMMUNG.grube,
  tip: 'ACHT STATIONEN HINAB - BIS NICHTS MEHR DARUNTER IST',
  tipCol: [0.9, 0.84, 0.66],
  map,
  heights,
  cells,
  lintelTex: T.BH_FRIES,
  rimTex: T.BH_RETAIN,
  capTex: T.BH_CAP,
  rockTex: urgestein,
  flanks: true,
  stacked: true,
  spawnPath: 30,
  lightBudget: 38,
  lightReach: 26,
  falls: ZISTERNE_FAELLE.map(([x, z]) => ({ ...ort(WASSERP, x, z), y: WASSERP.y / 4, dx: -1, dz: 0, w: 4 })),
  gazers: [...gaffer(GAENGEP, GAENGE_GAFFER), ...gaffer(LICHTLOSP, LICHTLOS_GAFFER), ...gaffer(RIESEP, RIESE_GAFFER)],
  musicKey: -5,
  boss: 'DREI FÜRSTEN',
  wet: (x, z) => zisterneNass(x - WASSERP.x, z - WASSERP.z) || PFUETZEN.some((f) => f(x, z)),
  // Spiegel: der blanke Stein um die Altäre, die Pfützen, das Wasser der Zisterne, das Glas der Aschekammer, der Marmor über dem Abgrund
  mirrors: [
    spiegel(GRUBEP, 1, true),
    spiegel(GAENGEP, 0.95, false, { s: 5 }),
    spiegel(BAUMP, 0.95, true, { s: 5 }),
    spiegel(WASSERP, 0.95),
    spiegel(LICHTLOSP, 1, false, { n: 5 }),
    spiegel(RIESEP, 0.95),
    spiegel(ASCHEP, 0.95, false, { w: 5 }),
    spiegel(ABGRUNDP, 1, true, { s: 5 }),
  ],
  mix: { skull: 1.2, wraith: 1.2, revenant: 1.3, rattler: 1.2 },
  lights: () => lichter,
  fixed: () => fest,
  props: () => deko,
};
