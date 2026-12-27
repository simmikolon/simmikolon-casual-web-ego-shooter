// Was aus wem herausläuft: die Sorten, ihre Farben und wer woran zu erkennen ist. Fleisch blutet rot, gleich welche
// Farbe seine Art auf dem Radar hat; was keins hat, verliert etwas anderes – Galle, Laich, Licht, Knochenmehl.
//
// Jede Sorte hat vier Farben (getrocknet, Rand, satt, Glanz) und zwei Eigenschaften: wie sehr sie von selbst leuchtet,
// solange sie frisch ist, und wie nass sie glänzt. Der Level-Shader liest sie als kleine Textur (gfx/stains.ts).
import type { RGB } from '../../gfx/renderer';
import type { EType } from '../data/enemies';
import type { Enemy } from '../entities';
import type { Game } from '../game';

export interface Juice {
  dry: RGB;
  rim: RGB;
  body: RGB;
  shine: RGB;
  /** 0..1: leuchtet von selbst, solange es frisch ist */
  glow: number;
  /** 0..1: so nass glänzt es */
  gloss: number;
  /** so zäh läuft es an Wänden herab und tropft von Decken (0 = gar nicht: Staub) */
  runs: number;
}

export const BLUT = 0,
  GALLE = 1,
  EITER = 2,
  EKTO = 3,
  LAICH = 4,
  TRAUM = 5,
  TRAENEN = 6,
  STAUB = 7,
  GLUT = 8,
  OEL = 9;

export const JUICES: readonly Juice[] = [
  { dry: [0.2, 0.028, 0.024], rim: [0.3, 0.0, 0.016], body: [0.62, 0.012, 0.026], shine: [1, 0.5, 0.46], glow: 0, gloss: 1, runs: 1 },
  { dry: [0.11, 0.17, 0.04], rim: [0.14, 0.3, 0.03], body: [0.38, 0.78, 0.1], shine: [0.9, 1, 0.6], glow: 0.35, gloss: 0.9, runs: 1 },
  { dry: [0.3, 0.2, 0.06], rim: [0.42, 0.24, 0.05], body: [0.84, 0.62, 0.18], shine: [1, 0.96, 0.7], glow: 0.08, gloss: 0.9, runs: 0.7 },
  { dry: [0.03, 0.1, 0.13], rim: [0.05, 0.3, 0.38], body: [0.2, 0.72, 0.85], shine: [0.8, 1, 1], glow: 0.55, gloss: 0.6, runs: 0.6 },
  { dry: [0.03, 0.11, 0.09], rim: [0.02, 0.2, 0.16], body: [0.06, 0.5, 0.38], shine: [0.6, 1, 0.86], glow: 0.12, gloss: 1, runs: 1 },
  { dry: [0.09, 0.04, 0.16], rim: [0.15, 0.05, 0.3], body: [0.4, 0.17, 0.72], shine: [0.86, 0.7, 1], glow: 0.35, gloss: 0.8, runs: 0.8 },
  { dry: [0.07, 0.09, 0.14], rim: [0.13, 0.2, 0.34], body: [0.36, 0.5, 0.76], shine: [0.94, 0.98, 1], glow: 0.12, gloss: 1, runs: 1.3 },
  { dry: [0.36, 0.31, 0.23], rim: [0.3, 0.25, 0.18], body: [0.5, 0.44, 0.33], shine: [0.7, 0.66, 0.54], glow: 0, gloss: 0, runs: 0 },
  { dry: [0.05, 0.042, 0.04], rim: [0.55, 0.1, 0.01], body: [1, 0.42, 0.07], shine: [1, 0.9, 0.5], glow: 0.9, gloss: 0.3, runs: 0.6 },
  { dry: [0.03, 0.045, 0.05], rim: [0.012, 0.03, 0.034], body: [0.05, 0.12, 0.13], shine: [0.5, 1, 0.9], glow: 0.05, gloss: 1, runs: 1.1 },
];

/** Hauptsache – und was sich in diesem Anteil daruntermischt */
type Mix = readonly [main: number, side?: number, share?: number];
const FLOWS: Partial<Record<EType, Mix>> = {
  skull: [EKTO],
  wraith: [EKTO],
  spitter: [GALLE, BLUT, 0.25],
  familiar: [GALLE],
  bloater: [BLUT, EITER, 0.4],
  toad: [LAICH],
  alb: [TRAUM],
  banshee: [TRAENEN],
  revenant: [STAUB],
  rattler: [STAUB],
  pyro: [GLUT, BLUT, 0.3],
};
const FLESH: Mix = [BLUT];

export function mixOf(g: Game, e: Enemy): Mix {
  if (e.type === 'lord') return g.lord.ash || g.lord.hell ? [GLUT, BLUT, 0.4] : g.lord.tech ? [OEL, BLUT, 0.35] : FLESH;
  return FLOWS[e.type] ?? FLESH;
}

/** Welche Lache unter einem Toten aus welcher Sorte ist (die Namen: figur.ts, poolSprite). Brandfleck und Wachs sind keine: sie bleiben Bilder. */
export const POOLS: Readonly<Record<string, number>> = { lache: BLUT, galle: GALLE, traenen: TRAENEN, traum: TRAUM, laich: LAICH, oel: OEL };
