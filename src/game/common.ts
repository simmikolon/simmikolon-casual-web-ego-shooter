// Was Game und die Mechaniken der Arenen (mechanics/) gemeinsam brauchen: der Körper des
// Spielers, die Zustände der Brut und Grundfarben. Nur Werte – keine Logik, kein Zufall.
import type { RGB } from '../gfx/renderer';

export const PLAYER_R = 0.28;

/** Zustände eines Monsters (Enemy.state) */
export const S_SPAWN = 0,
  S_CHASE = 1,
  S_WINDUP = 2,
  S_RECOVER = 3,
  S_DYING = 4,
  // der Häscher im Satz; der Schemen, während er sich auflöst
  S_LEAP = 5,
  S_FADE = 6;

export const WHITE: RGB = [1, 1, 1];
export const SPARK: RGB = [1, 0.85, 0.4];
/** Staub, wo etwas aufschlägt oder aufsetzt */
export const DUST: RGB = [0.6, 0.62, 0.56];
