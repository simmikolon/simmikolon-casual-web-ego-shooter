// Die Konzernzentrale ACHERON als Karte: Stimmung, Licht, das sich regt, und die fünf Abteile – wer dort Posten steht, woher
// Verstärkung kommt, welche Wellen man übersteht und wo das Terminal steht. Der Grundriss steht in plan.ts, was darin herumsteht, in
// kulisse.ts, wie Wände und Möbel aussehen, in kit.ts; den Ablauf macht mechanics/raid.ts.
import { acheronSprites } from '../../art/acheron';
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { ArenaDef, FloorWave, LightDef, RaidDef, SectorDef } from '../arena-def';
import type { EType } from '../data/enemies';
import { TOWER_THEME } from '../tower/common';
import { kulisse } from './kulisse';
import { bauplan, BERN, CORE, EIS, FLUCHT, GIFT, LILA, LOCKS, TAG, WARM } from './plan';
import { F } from './zeichen';

const P = bauplan();

/** Ein Licht, das sich regt: 'swell' schwillt träge an und ab, 'broken' hat einen Wackelkontakt */
function licht(): LightDef[] {
  const L: LightDef[] = [];
  const on = (x: number, y: number, z: number, radius: number, c: RGB, k: number, mode: LightDef['mode'] = 'steady'): void => {
    L.push({ x, y, z, radius, col: [c[0] * k, c[1] * k, c[2] * k], sprite: '', sx: x, sy: 0, sz: z, phase: x * 1.3 + z * 0.7, mode });
  };
  // Empfang: die Röhren vor den Aufzügen, die Bar im Café
  on(35.5, 2.4, 75.5, 5, TAG, 0.8, 'broken');
  on(34.5, 2.4, 65.5, 4.5, TAG, 0.7, 'broken');
  on(8.5, 1.6, 80.4, 3.6, WARM, 0.25);
  // Großraum
  on(54.5, 2.2, 79.5, 5, TAG, 0.75, 'broken');
  on(66.5, 2.2, 73.5, 5, TAG, 0.7, 'broken');
  on(64.5, 2.2, 88.5, 5, TAG, 0.6, 'broken');
  on(49.5, 1.4, 67.2, 4, EIS, 0.5, 'swell');
  // Labor
  on(61.5, 1.2, 44.5, 5, EIS, 0.7, 'swell');
  on(47.5, 2, 50.5, 5, LILA, 0.6, 'broken');
  on(74.4, 1.9, 42.6, 4, TAG, 0.7, 'broken');
  on(74.5, 1.4, 52.5, 4.4, EIS, 0.5, 'swell');
  // Rechenzentrum
  on(33.5, 1.4, 36, 4, BERN, 0.6, 'swell');
  on(20.5, 1.2, 46.5, 4.4, GIFT, 0.5, 'broken');
  on(31.5, 1.2, 51.5, 4.4, EIS, 0.5, 'broken');
  on(10, 1.6, 35.2, 4.4, BERN, 0.6, 'broken');
  // Reaktor: er atmet
  for (const [dx, dz] of [[4.6, 0], [-4.6, 0], [0, 4.6], [0, -4.6]]) on(CORE.x + dx, 2.2, CORE.z + dz, 11, GIFT, 0.62, 'swell');
  for (const [x, z] of [[21, 25], [60.5, 6.5], [60.5, 25]]) on(x, 2.2, z, 5, BERN, 0.6, 'swell');
  // Schleusen
  for (const [x, z] of [[41, 66], [67, 59.5], [40.5, 33], [23, 29.5]]) on(x, 2.1, z, 4, FLUCHT, 0.4, 'swell');
  return L;
}

const w = (grade: number, cost: number, rate: number, room: number, shape: FloorWave['plan']['shape'], cast: [EType, number, number][], tip?: string, more: Partial<FloorWave> = {}): FloorWave => ({
  grade,
  plan: { cost, rate, room, shape },
  cast: cast.map(([type, weight, max]) => ({ type, weight, max })),
  tip,
  ...more,
});
const post = (...list: [EType, number, number][]): SectorDef['posts'] => list.map(([type, x, z]) => ({ type, x, z }));
const at = (...list: [number, number][]): { x: number; z: number }[] => list.map(([x, z]) => ({ x, z }));

const N = -Math.PI / 2;

const ABTEILE: SectorDef[] = [
  {
    name: 'EMPFANG',
    tip: 'WILLKOMMEN BEI ACHERON. BITTE LEGEN SIE IHRE SEELE AB.',
    area: [5, 62, 38, 85],
    open: [],
    seal: at([20, 85.5], [23, 85.5]),
    start: { x: 21.5, z: 91.4, yaw: N },
    mid: { x: 21.5, z: 70.5 },
    posts: post(['thug', 16.5, 75.5], ['thug', 26.5, 71.5], ['gunner', 21.5, 65.6], ['thug', 9.5, 76.5], ['thug', 35.5, 72.5]),
    entries: at([39.9, 71.5], [39.9, 82.5], [2.4, 69.9], [2.4, 63.4]),
    waves: [
      w(2, 8, 0.5, 0.42, 'steady', [['thug', 5, 4], ['gunner', 2, 2]]),
      w(2, 14, 0.55, 0.46, 'surges', [['thug', 5, 5], ['gunner', 2.6, 3], ['merc', 0.6, 1]], 'DURCHSAGE: UNANGEMELDETER BESUCH IM EMPFANG'),
    ],
    term: { x: 21.5, z: 65.8, box: [21.5, 0.5, 67.4], time: 2.4, name: 'BESUCHERLISTE LADEN', done: 'BESUCHERLISTE: 11.402 KAMEN, NIEMAND GING' },
    depot: { x: 35, z: 63 },
    view: { x: 21.5, z: 82.4, deg: -90, up: 1.1 },
  },
  {
    name: 'GROSSRAUM',
    tip: 'HIER ARBEITET NIEMAND MEHR. SIE SITZEN NUR NOCH DA.',
    area: [44, 62, 77, 91],
    open: at([LOCKS[0].from.x, LOCKS[0].from.z], [LOCKS[0].to.x, LOCKS[0].to.z]),
    seal: at([LOCKS[0].to.x, LOCKS[0].to.z]),
    start: { x: 40.8, z: 67, yaw: 0 },
    mid: { x: 54.5, z: 68.5 },
    posts: post(['thug', 50.5, 68.5], ['gunner', 61.5, 69.5], ['thug', 62, 79.5], ['gunner', 66.5, 83.5], ['thug', 73.5, 79.5], ['merc', 48.5, 84.6]),
    entries: at([48.5, 59.5], [74.5, 59.5], [41.9, 78]),
    waves: [
      w(3, 10, 0.6, 0.5, 'steady', [['thug', 5, 6], ['gunner', 3, 3], ['trooper', 0.6, 1]]),
      w(4, 15, 0.65, 0.54, 'surges', [['thug', 5, 7], ['gunner', 3, 4], ['merc', 0.9, 1], ['trooper', 1, 1]], 'DURCHSAGE: BITTE BLEIBEN SIE AN IHREM PLATZ'),
      w(4, 20, 0.7, 0.58, 'swell', [['thug', 5, 7], ['gunner', 3, 4], ['merc', 1, 2], ['trooper', 1, 1], ['heavy', 0.6, 1]], 'DURCHSAGE: ÜBERSTUNDEN SIND ANGEORDNET'),
    ],
    term: { x: 60.5, z: 63.5, box: [60.5, 0, 62.4], time: 2.6, name: 'PERSONALAKTEN LADEN', done: 'PERSONALAKTEN: VERTRÄGE BIS ÜBER DEN TOD' },
    depot: { x: 71, z: 63 },
    view: { x: 62, z: 65.4, deg: 90, up: 0.7 },
  },
  {
    name: 'BIOLABOR',
    tip: 'PROBANDEN 1 BIS 11.402. KEINER HAT ÜBERLEBT.',
    area: [43, 32, 77, 57],
    open: at([LOCKS[1].from.x, LOCKS[1].from.z], [LOCKS[1].to.x, LOCKS[1].to.z]),
    seal: at([LOCKS[1].to.x, LOCKS[1].to.z]),
    start: { x: 66, z: 59.6, yaw: N },
    mid: { x: 61.5, z: 42 },
    posts: post(['thug', 57.5, 54.5], ['gunner', 61.5, 41.5], ['thug', 67.2, 47.5], ['trooper', 47.4, 47.5], ['thug', 74.5, 36.6], ['thug', 72.5, 51.5]),
    entries: at([54.5, 59.5], [59.9, 29.5], [79.5, 51], [79.5, 34.9]),
    waves: [
      w(5, 12, 0.65, 0.52, 'steady', [['thug', 4, 7], ['gunner', 3, 4], ['merc', 0.8, 1], ['trooper', 0.9, 1]]),
      w(5, 17, 0.7, 0.57, 'surges', [['thug', 4, 7], ['gunner', 3.2, 4], ['merc', 1, 2], ['trooper', 1, 2], ['heavy', 0.7, 1]], 'DURCHSAGE: BITTE DIE PROBANDEN NICHT BESCHÄDIGEN'),
      w(6, 23, 0.75, 0.62, 'swell', [['thug', 4, 8], ['gunner', 3.2, 5], ['merc', 1.2, 2], ['trooper', 1.2, 2], ['heavy', 1, 2]], 'DURCHSAGE: DIE BELEGSCHAFT MELDET SICH ALS ERSATZ'),
    ],
    term: { x: 64.5, z: 33.6, box: [64.5, 0, 32.45], time: 2.8, name: 'VERSUCHSREIHE LADEN', done: 'VERSUCHSREIHE: SEELE BRENNT BESSER ALS URAN' },
    depot: { x: 69, z: 56 },
    view: { x: 60, z: 51.4, deg: -62, up: 0.6 },
  },
  {
    name: 'RECHENZENTRUM',
    tip: 'IN JEDEM SCHRANK EIN GEDÄCHTNIS. ES SCHREIT AUF 40 HERTZ.',
    area: [4, 32, 38, 57],
    open: at([LOCKS[2].from.x, LOCKS[2].from.z], [LOCKS[2].to.x, LOCKS[2].to.z]),
    seal: at([LOCKS[2].to.x, LOCKS[2].to.z]),
    start: { x: 40.6, z: 34, yaw: Math.PI },
    mid: { x: 26.5, z: 42 },
    posts: post(['thug', 26.5, 36.5], ['gunner', 26.5, 46.5], ['thug', 21.5, 41.5], ['gunner', 8.5, 50.5], ['merc', 31.5, 51.5], ['thug', 9.5, 35.4]),
    entries: at([1.9, 35], [9.5, 29.5], [17.5, 59.5], [35.5, 59.5]),
    waves: [
      w(6, 13, 0.7, 0.54, 'steady', [['thug', 4, 7], ['gunner', 3, 4], ['merc', 1, 1], ['trooper', 1, 2]]),
      w(6, 16, 0.7, 0.55, 'surges', [['thug', 5, 8], ['gunner', 2.4, 3], ['merc', 1, 2], ['trooper', 0.8, 1]], 'SIE KAPPEN DEN STROM', { dark: true }),
      w(7, 24, 0.78, 0.63, 'swell', [['thug', 4, 8], ['gunner', 3.4, 5], ['merc', 1.3, 2], ['trooper', 1.3, 2], ['heavy', 1.2, 2]], 'DURCHSAGE: DATENSCHUTZ HAT VORRANG'),
    ],
    term: { x: 5.7, z: 50.5, box: [4.5, 0.5, 50.5], time: 3, name: 'STEUERCODES LADEN', done: 'STEUERCODES: DER REAKTOR LÄSST SICH ÜBERLADEN' },
    depot: { x: 17, z: 33 },
    view: { x: 34.6, z: 46.5, deg: 180, up: 0.5 },
  },
  {
    name: 'REAKTOR',
    tip: 'HIER BRINGEN SIE SIE HINÜBER. ALLE. JEDEN TAG.',
    area: [17, 3, 65, 27],
    open: at([LOCKS[3].from.x, LOCKS[3].from.z], [LOCKS[3].to.x, LOCKS[3].to.z]),
    seal: at([LOCKS[3].to.x, LOCKS[3].to.z]),
    start: { x: 24, z: 29.6, yaw: N },
    mid: { x: 30.5, z: 16 },
    posts: post(['trooper', 30.5, 8.5], ['gunner', 41, 6.4], ['heavy', 41, 24.8], ['thug', 24.5, 17.5], ['thug', 57.5, 16.5], ['gunner', 51.5, 9], ['merc', 52, 21.5]),
    entries: at([14.5, 8.9], [67.4, 20], [67.4, 9], [41, 2.4], [46.4, 29.4]),
    waves: [
      w(6, 14, 0.7, 0.55, 'steady', [['thug', 4, 7], ['gunner', 3, 4], ['merc', 1, 1], ['trooper', 1, 2]]),
      w(7, 18, 0.75, 0.6, 'surges', [['thug', 4, 8], ['gunner', 3.4, 5], ['merc', 1.2, 2], ['trooper', 1.3, 2], ['heavy', 1, 2]], 'DURCHSAGE: DER KERN BRAUCHT NACHSCHUB'),
      w(7, 24, 0.8, 0.65, 'swell', [['thug', 4, 8], ['gunner', 3.4, 5], ['merc', 1.4, 2], ['trooper', 1.4, 3], ['heavy', 1.4, 2]], 'DURCHSAGE: SIE SIND BEREITS EINGEPLANT'),
      w(8, 34, 0.95, 0.78, 'swell', [['thug', 3, 9], ['gunner', 3.6, 6], ['merc', 2, 3], ['trooper', 2.2, 4], ['heavy', 4, 3]], 'DURCHSAGE: ALLE KRÄFTE ZUM KERN'),
    ],
    term: { x: 41, z: 6.2, box: [41, 0.25, 7.45], time: 4, name: 'KERN ÜBERLADEN', done: 'ACHERON SAGT DANKE FÜR IHREN BESUCH' },
    depot: { x: 60, z: 26 },
    view: { x: CORE.x, z: 25.6, deg: -90, up: 1.4 },
  },
];

/** Prüft, was sich im Plan leicht vertippt: Starts, Posten, Zugänge, Schotten, Terminale und Depots liegen, wo sie sollen. */
function check(list: SectorDef[]): SectorDef[] {
  const bad = (s: SectorDef, what: string, x: number, z: number): never => {
    throw new Error(`ACHERON ${s.name}: ${what} bei ${x},${z} liegt falsch`);
  };
  for (const s of list) {
    for (const [what, p] of [['Start', s.start], ['Mitte', s.mid], ['Terminal', s.term], ...s.posts.map((q) => ['Posten ' + q.type, q])] as [string, { x: number; z: number }][]) if (!P.free(p.x, p.z)) bad(s, what, p.x, p.z);
    for (const p of s.entries) if (P.floor(Math.floor(p.x), Math.floor(p.z)) !== F.schacht) bad(s, 'Zugang', p.x, p.z);
    for (const p of [...s.open, ...s.seal]) if (P.at(Math.floor(p.x), Math.floor(p.z)) !== 'D') bad(s, 'Schott', p.x, p.z);
    const { x, z } = s.depot;
    for (const dx of [-1, 0]) for (const dz of [-1, 0]) if (P.at(x + dx, z + dz) !== 'B') bad(s, 'Depot', x + dx, z + dz);
  }
  return list;
}

const RAID: Omit<RaidDef, 'from'> = { sectors: check(ABTEILE), core: CORE };

const HAUS: Omit<ArenaDef, 'name' | 'where' | 'start' | 'altar' | 'raid'> = {
  id: 'acheron',
  unlockWave: 0,
  cells: P.cells(),
  map: P.map,
  heights: P.heights,
  lintelTex: T.AC_LINTEL,
  capTex: T.AC_LINTEL,
  rimTex: T.AC_STEELW2,
  bankTex: T.AC_STEELW2,
  stacked: true,
  readable: true,
  doorSlide: true,
  doorCol: () => [0.5, 0.9, 1],
  doorLook: (x, z) => P.doorLook(x, z),
  lightReach: 26,
  lightBudget: 26,
  rain: true,
  sheet: { name: 'acheron', make: acheronSprites },
  mirrors: [
    { y: 0, x0: 4, z0: 85.5, x1: 41, z1: 93, k: 0.95, sky: true },
    { y: 0, x0: 5, z0: 62, x1: 38, z1: 85.5, k: 0.8 },
    { y: 0, x0: 43, z0: 32, x1: 77, z1: 57, k: 0.6 },
    { y: 0, x0: 17, z0: 3, x1: 65, z1: 27, k: 0.6 },
  ],
  fixed: () => P.fixed,
  lights: licht,
  props: () => kulisse(P),
  tanks: [
    { x: 57.5, z: 40.5, kind: 0 },
    { x: 65.5, z: 40.5, kind: 1 },
    { x: 57.5, z: 48.5, kind: 2 },
    { x: 65.5, z: 48.5, kind: 3 },
    { x: 24.5, z: 9.5, kind: 2 },
    { x: 57.5, z: 9.5, kind: 1 },
    { x: 57.5, z: 23.5, kind: 0 },
  ],
  tipCol: GIFT,
  musicKey: -3,
  flare: 0.8,
  theme: {
    ...TOWER_THEME,
    fog: [0.016, 0.022, 0.03],
    fogDensity: 0.014,
    ambient: [0.115, 0.125, 0.155],
    moonCol: [0.09, 0.11, 0.16],
    // (das Kühlwasser des Reaktors leuchtet in der Hausfarbe)
    glow: [0.3, 0.62, 0.06],
    sky: { ...TOWER_THEME.sky, top: [0.008, 0.012, 0.024], horizon: [0.06, 0.11, 0.1], auroraA: [0.08, 0.2, 0.06], auroraB: [0.04, 0.12, 0.14], halo: [0.1, 0.18, 0.14], ridge: [0.01, 0.016, 0.018] },
  },
};

/** Dieselbe Karte, je nachdem, in welchem Abteil man beginnt */
export const SECTORS: ArenaDef[] = ABTEILE.map((s, from) => ({ ...HAUS, name: s.name, where: 'BEI ACHERON', start: s.start, altar: s.depot, raid: { ...RAID, from } }));
