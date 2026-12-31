// Arena 8: der Abstieg – ein Level. Sechs Orte liegen hintereinander, jeder mit seinem Altar und zwei Wellen, und am Ende von jedem
// zweiten wartet ein Fürst. Dazwischen Fallgitter: Erst wenn ein Ort überstanden ist, geht es weiter (mechanics/stationen.ts).
//
// Es geht hinab: vom Friedhof durch die Kirche zu den Gebeinen, durch einen Stollen in die Glutgruft, durch den Mund der Totenmaske in
// den Marterkeller und hinaus vor das Höllentor. Jeder Ort hat eine Steinfamilie, seine eigene Farbstimmung und ein Bauwerk, auf das man
// beim Eintreten blickt – darin sitzt sein Ausgang. Gebaut ist alles aus den Kacheln und Bildern der übrigen Arenen.
//
//   x  0           34  38          72
//      ┌ Stollen ──────────┐
//      │ 3 Totenwasser     │ 4 Glutgruft
//      │ 2 Klosterkirche   │ 5 Marterkeller
//      └ 1 Totenacker        6 Höllentor
import { T } from '../../art/tiles/ids';
import type { Theme } from '../../gfx/renderer';
import type { ArenaDef, StationDef } from '../arena-def';
import { UNLOCK_WAVE } from '../data/waves';
import { FRIEDHOF, friedhofNass } from './abstieg/friedhof';
import { AUSLASS, GRUFTTREPPE, RACHEN, STOLLEN } from './abstieg/gaenge';
import { GEBEIN, gebeinNass } from './abstieg/gebein';
import { ECHSEN, GLUTGRUFT } from './abstieg/glutgruft';
import { HOELLENTOR, titan } from './abstieg/hoellentor';
import { KIRCHE } from './abstieg/kirche';
import { MARTER } from './abstieg/marter';
import { einrichtung, plan, type Platz } from './abstieg/werk';

/** Wo jeder Teil liegt; y = sein Boden in Viertelschritten */
const ACKER: Platz = { bau: FRIEDHOF, x: 0, z: 70, y: 12 },
  SCHIFF: Platz = { bau: KIRCHE, x: 0, z: 40, y: 16 },
  WASSER: Platz = { bau: GEBEIN, x: 0, z: 5, y: 8 },
  GLUT: Platz = { bau: GLUTGRUFT, x: 38, z: 8, y: 4 },
  KELLER: Platz = { bau: MARTER, x: 38, z: 39, y: 2 },
  TOR: Platz = { bau: HOELLENTOR, x: 38, z: 67, y: 0 };
const TEILE: Platz[] = [
  ACKER,
  SCHIFF,
  { bau: GRUFTTREPPE, x: 14, z: 34, y: 8 },
  WASSER,
  { bau: STOLLEN, x: 14, z: 0, y: 4 },
  GLUT,
  { bau: RACHEN, x: 52, z: 35, y: 2 },
  KELLER,
  { bau: AUSLASS, x: 52, z: 64, y: 0 },
  TOR,
];
const W = 72,
  H = 102;
const { map, heights, cells } = plan(W, H, TEILE);
const { lichter, fest, deko } = einrichtung(TEILE);

const MOND: Theme['moonDir'] = [0.42, 0.78, 0.46];
const NORDEN = -Math.PI / 2,
  SUEDEN = Math.PI / 2;

/** Farbstimmungen: Nachtblau, Violett, Totengrün, Glut, Schwefel, Höllenrot */
const STIMMUNG: Record<'acker' | 'schiff' | 'wasser' | 'glut' | 'keller' | 'tor', Theme> = {
  acker: {
    fog: [0.026, 0.034, 0.07],
    fogDensity: 0.03,
    ambient: [0.105, 0.125, 0.19],
    moonDir: MOND,
    moonCol: [0.17, 0.24, 0.4],
    glow: [1, 0.36, 0.07],
    sky: {
      top: [0.008, 0.012, 0.04],
      horizon: [0.07, 0.11, 0.26],
      auroraA: [0.15, 0.5, 0.95],
      auroraB: [0.4, 0.3, 0.95],
      moon: [0.66, 0.74, 0.86],
      moonDark: [0.38, 0.46, 0.66],
      halo: [0.2, 0.3, 0.55],
      ridge: [0.012, 0.014, 0.04],
    },
  },
  schiff: {
    fog: [0.045, 0.022, 0.08],
    fogDensity: 0.03,
    ambient: [0.125, 0.1, 0.18],
    moonDir: MOND,
    moonCol: [0.2, 0.24, 0.42],
    glow: [1, 0.36, 0.07],
    sky: {
      top: [0.012, 0.008, 0.04],
      horizon: [0.2, 0.05, 0.26],
      auroraA: [0.1, 0.7, 0.85],
      auroraB: [0.85, 0.2, 0.95],
      moon: [0.6, 0.66, 0.86],
      moonDark: [0.36, 0.42, 0.7],
      halo: [0.24, 0.26, 0.55],
      ridge: [0.022, 0.012, 0.045],
    },
  },
  wasser: {
    fog: [0.02, 0.05, 0.044],
    fogDensity: 0.034,
    ambient: [0.1, 0.13, 0.12],
    moonDir: MOND,
    moonCol: [0.13, 0.19, 0.17],
    glow: [1, 0.36, 0.07],
    sky: {
      top: [0.006, 0.02, 0.022],
      horizon: [0.05, 0.2, 0.15],
      auroraA: [0.25, 1, 0.55],
      auroraB: [0.75, 0.95, 0.4],
      moon: [0.9, 0.88, 0.7],
      moonDark: [0.6, 0.58, 0.42],
      halo: [0.3, 0.42, 0.26],
      ridge: [0.01, 0.03, 0.028],
    },
  },
  glut: {
    fog: [0.06, 0.024, 0.026],
    fogDensity: 0.032,
    ambient: [0.125, 0.088, 0.1],
    moonDir: MOND,
    moonCol: [0.14, 0.15, 0.24],
    glow: [1, 0.34, 0.06],
    sky: {
      top: [0.03, 0.008, 0.014],
      horizon: [0.34, 0.1, 0.03],
      auroraA: [1, 0.5, 0.1],
      auroraB: [0.95, 0.3, 0.12],
      moon: [0.9, 0.86, 0.74],
      moonDark: [0.62, 0.5, 0.42],
      halo: [0.5, 0.26, 0.12],
      ridge: [0.04, 0.014, 0.016],
    },
  },
  keller: {
    fog: [0.04, 0.04, 0.028],
    fogDensity: 0.026,
    ambient: [0.19, 0.18, 0.15],
    moonDir: MOND,
    moonCol: [0.12, 0.13, 0.13],
    glow: [1, 0.4, 0.07],
    sky: {
      top: [0.014, 0.012, 0.01],
      horizon: [0.2, 0.13, 0.04],
      auroraA: [0.6, 0.5, 0.14],
      auroraB: [0.5, 0.4, 0.2],
      moon: [0.8, 0.76, 0.6],
      moonDark: [0.5, 0.46, 0.36],
      halo: [0.36, 0.28, 0.12],
      ridge: [0.02, 0.016, 0.012],
    },
  },
  tor: {
    fog: [0.088, 0.024, 0.016],
    fogDensity: 0.02,
    ambient: [0.228, 0.168, 0.152],
    moonDir: MOND,
    moonCol: [0.36, 0.25, 0.18],
    glow: [1.25, 0.42, 0.07],
    sky: {
      top: [0.022, 0.004, 0.006],
      horizon: [0.5, 0.11, 0.024],
      auroraA: [0.055, 0.017, 0.013],
      auroraB: [1, 0.42, 0.1],
      moon: [0.012, 0.004, 0.006],
      moonDark: [0.035, 0.008, 0.006],
      halo: [1, 0.4, 0.09],
      ridge: [0.036, 0.011, 0.011],
      hell: 1,
    },
  },
};

/** Ort in den Koordinaten seines Baus → auf der Karte */
const ort = (p: Platz, x: number, z: number): { x: number; z: number } => ({ x: x + p.x, z: z + p.z });
const gitter = (p: Platz, x: number, z: number): [number, number] => [x + p.x, z + p.z];

const STATIONEN: StationDef[] = [
  // am verschlossenen Tor des Friedhofs: der Blick geht über Altar und Freitreppe zur Kirche
  { name: 'DER TOTENACKER', waves: 2, start: { ...ort(ACKER, 17, 28), yaw: NORDEN }, altar: ort(ACKER, 17, 18), forth: gitter(ACKER, 16, 0), theme: STIMMUNG.acker },
  { name: 'DIE KLOSTERKIRCHE', waves: 2, start: { ...ort(SCHIFF, 17, 26), yaw: NORDEN }, altar: ort(SCHIFF, 17, 15), back: gitter(SCHIFF, 16, 28), forth: gitter(SCHIFF, 16, 0), theme: STIMMUNG.schiff, boss: 'DER GRUFTFÜRST' },
  { name: 'DAS TOTENWASSER', waves: 2, start: { ...ort(WASSER, 17, 26), yaw: NORDEN }, altar: ort(WASSER, 17, 14), back: gitter(WASSER, 16, 28), forth: gitter(WASSER, 16, 0), theme: STIMMUNG.wasser, himmel: 'krypta' },
  { name: 'DIE GLUTGRUFT', waves: 2, start: { ...ort(GLUT, 17, 3), yaw: SUEDEN }, altar: ort(GLUT, 17, 13), back: gitter(GLUT, 16, 0), forth: gitter(GLUT, 16, 26), theme: STIMMUNG.glut, himmel: 'krypta', boss: 'DER ASCHEFÜRST', bossKind: 'ash' },
  { name: 'DER MARTERKELLER', waves: 2, start: { ...ort(KELLER, 17, 3), yaw: SUEDEN }, altar: ort(KELLER, 17, 13), back: gitter(KELLER, 16, 0), forth: gitter(KELLER, 16, 24), theme: STIMMUNG.keller },
  { name: 'DAS HÖLLENTOR', waves: 2, start: { ...ort(TOR, 17, 3), yaw: SUEDEN }, altar: ort(TOR, 17, 16), back: gitter(TOR, 16, 0), theme: STIMMUNG.tor, himmel: null, boss: 'DER HÖLLENFÜRST', bossKind: 'hell', embers: true, tip: 'IM FUNKENSTURM BRENNT, WER KEIN DACH FINDET' },
];

export const ABSTIEG: ArenaDef = {
  id: 'abstieg',
  name: 'DER ABSTIEG',
  where: 'IM ABSTIEG',
  fein: true,
  himmel: 'kloster',
  unlockWave: UNLOCK_WAVE,
  stations: STATIONEN,
  start: STATIONEN[0].start,
  altar: STATIONEN[0].altar,
  theme: STIMMUNG.acker,
  tip: 'SECHS STATIONEN - ERST WENN DIE WELLEN VORBEI SIND, GEHT DAS GITTER AUF',
  tipCol: [1, 0.82, 0.3],
  map,
  heights,
  cells,
  rimTex: T.KH_RETAIN,
  capTex: T.KH_CAP,
  flanks: true,
  stacked: true,
  spawnPath: 34,
  lightBudget: 38,
  lightReach: 28,
  musicKey: -2,
  boss: 'DREI FÜRSTEN',
  wet: (x, z) => friedhofNass(x - ACKER.x, z - ACKER.z) || gebeinNass(x - WASSER.x, z - WASSER.z),
  newts: ECHSEN.map(([x, z]) => gitter(GLUT, x, z)),
  // Spiegel, mit Bedacht: Pfützen auf dem Totenacker, der Marmor der Kirche, das Totenwasser, der Obsidian der Insel
  mirrors: [
    { y: 3, x0: 0, z0: 72, x1: 34, z1: 102, k: 0.95, sky: true },
    { y: 4, x0: 3, z0: 40, x1: 31, z1: 69, k: 0.9, sky: true },
    { y: 2, x0: 0, z0: 5, x1: 34, z1: 34, k: 0.95, sky: true },
    { y: 1, x0: 38, z0: 8, x1: 72, z1: 34, k: 0.95, sky: true },
  ],
  mix: { skull: 1.2, revenant: 1.2, imp: 1.2 },
  lights: () => lichter,
  fixed: () => fest,
  props: () => deko,
  bodies: (_a, emit) => titan(TOR.x + 17, 0, TOR.z + 29, emit),
};
