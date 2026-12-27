// Was Game und die Mechaniken der Arenen (mechanics/) gemeinsam brauchen: der Körper des
// Spielers, die Zustände der Brut, Grundfarben und kleine Helfer dazu – kein Zufall.
import type { RGB } from '../gfx/renderer';
import { lerp } from '../core/util';

export const PLAYER_R = 0.28;
/** Augenhöhe des Spielers über seinen Füßen */
export const EYE = 0.6;
/** Unter diesem Anteil des Lebens steht es kritisch: das Herz blinkt, der Bildrand schlägt dunkelrot (feel.ts) */
export const LOW_HP = 0.3;
/** Im Sprung nimmt man auch eine halbe Etage: vom Markt auf die Arkaden – Spieler wie Häscher */
export const DASH_STEP = 0.56;
/** Wer über eine Kante tritt, fällt */
export const GRAVITY = 22;

/** So lange steht ein Hinweis (Einblendung mit Titel und Tipp) da. */
export const INTRO_TIME = 4.5;

/** Zustände eines Monsters (Enemy.state) */
export const S_SPAWN = 0,
  S_CHASE = 1,
  S_WINDUP = 2,
  S_RECOVER = 3,
  S_DYING = 4,
  // der Häscher im Satz; der Schemen, während er sich auflöst
  S_LEAP = 5,
  S_FADE = 6,
  // der Wiedergänger als Haufen Gebein: er rührt sich nicht – noch nicht
  S_DOWN = 7;

/** So viel Leben gibt ein Herz */
export const HEART_HEAL = 20;

export const WHITE: RGB = [1, 1, 1];
export const BLOOD: RGB = [1, 0.22, 0.26];
export const SPARK: RGB = [1, 0.85, 0.4];
/** Farbe der Eissiegel, ihres Lichts und der Zauber des Frostfürsten */
export const RIME: RGB = [0.45, 0.92, 1];
/** Farbe der Kälte, die die Brut erstarren lässt (Frosthauch, Raureif) */
export const FROST: RGB = [0.62, 0.9, 1];
/** Unter Raureif und Frosthauch lebt die Brut in Zeitlupe, samt ihren Geschossen: in diesem Bruchteil des Tempos */
export const FROST_SLOW = 0.25;
/** Farbe von Eis, das zerspringt: Splitter, Frostnova, der Kryotank */
export const ICE: RGB = [0.72, 0.9, 1];
/** Flammen und Glut: Funken der Lava, Brandherde, Feuer auf der Haut (je drei Töne von hell nach dunkel) */
export const FLAME: RGB[] = [
  [1, 0.85, 0.3],
  [1, 0.5, 0.12],
  [1, 0.25, 0.08],
];
export const EMBER_COLS: RGB[] = [
  [1, 0.85, 0.35],
  [1, 0.55, 0.14],
  [1, 0.3, 0.08],
];
/** So lange brennt ein Monster, das Feuer gefangen hat (s) */
export const BURN_TIME = 3;
/** Kerzenschein der Lebenslichter */
export const CANDLE: RGB = [1, 0.8, 0.42];
/** Farbe der Seelen: die Seelenschale und der Segen, der über dem Altar wartet */
export const SOUL: RGB = [0.86, 0.6, 1];
/** Staub, wo etwas aufschlägt oder aufsetzt */
export const DUST: RGB = [0.6, 0.62, 0.56];
/** Dorthin färben sich Nebel und Schneetreiben unter dem Blutmond */
export const BLOOD_VEIL: RGB = [0.42, 0.14, 0.17];

export const mix3 = (a: RGB, b: RGB, k: number): RGB => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
/** So lange fällt nach einem Lebenslicht keines mehr (s) */
export const LIFE_COOL = 120;
/** Höhe, in der der Kern über dem Altar (bzw. Depot) kreist */
export const ALTAR_Y = 0.66;
/** So lange steigt ein Monster aus dem Boden (s) */
export const SPAWN_TIME = 0.55;
/** Lauftempo des Spielers (Einheiten je Sekunde) */
export const SPEED = 5.4;
