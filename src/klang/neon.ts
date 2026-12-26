// Klänge des Neonviertels: die Anlage im Club (läuft auf dem Takt der Musik mit), Gasflaschen, Trafos, Fesseln, das Boot.
import type { Kit } from '../audio';

const midi = (n: number): number => 440 * Math.pow(2, (n - 69) / 12);
/** vier Takte: Grundton der Stabs über D */
const ROOT = [0, 0, 3, -2];
const STAB = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0];

/** Ein Sechzehntel der Clubmusik. near: 0 = man hört nur den Bass durch die Wand, 1 = man steht davor; key: Tonart der Musik */
export function club(k: Kit, step: number, dur: number, near: number, key: number): void {
  const s = step & 15,
    bar = step >> 4;
  const { t, out } = k;
  if (s % 4 === 0) {
    k.tone('sine', 128, 36, t, 0.2, 0.34 + 0.4 * near, out);
    if (near > 0.5) k.burst('lowpass', 1400, 0.6, t, 0.02, 0.18 * near, out);
  }
  // der Bass drückt auf den Nebenschlägen nach
  if (s % 4 === 2) k.tone('sawtooth', midi(38 + key + ROOT[bar]), midi(26 + key + ROOT[bar]), t, dur * 1.7, 0.1 + 0.14 * near, out);
  if (near < 0.35) return;
  if (s % 4 === 2) k.burst('highpass', 6800, 0.6, t, 0.075, 0.13 * near, out);
  if (s === 4 || s === 12) k.burst('bandpass', 1500, 0.8, t, 0.12, 0.22 * near, out);
  if (STAB[s]) for (const n of [0, 3, 7, 10]) k.tone('sawtooth', midi(62 + key + ROOT[bar] + n), midi(62 + key + ROOT[bar] + n), t, dur * 0.9, 0.028 * near, out, 0.004);
  // alle vier Takte läuft es an
  if (bar === 3 && s >= 8) k.burst('bandpass', 700 + s * 240, 3, t, dur, 0.012 * (s - 7) * near, out);
}

/** Gasflasche: das Ventil pfeift (sie ist getroffen und geht gleich hoch) */
export function hiss(k: Kit, vol: number): void {
  k.burst('highpass', 3200, 1.2, k.t, 0.7, 0.3 * vol, k.out, 7200);
  k.tone('square', 1900, 2600, k.t, 0.05, 0.08 * vol, k.out);
}

/** Kugel auf Blech */
export function clank(k: Kit, vol: number): void {
  k.tone('triangle', 1240, 820, k.t, 0.12, 0.22 * vol, k.out);
  k.tone('sine', 2710, 2600, k.t, 0.18, 0.08 * vol, k.out);
}

/** Trafokasten: der Lichtbogen springt über */
export function arcing(k: Kit, vol: number): void {
  for (let i = 0; i < 9; i++) k.burst('bandpass', 2400 + (i % 3) * 1300, 4, k.t + i * 0.045 + (i % 2) * 0.013, 0.035, 0.34 * vol, k.out);
  k.tone('sawtooth', 100, 96, k.t, 0.46, 0.22 * vol, k.out);
  k.tone('square', 200, 60, k.t + 0.4, 0.3, 0.12 * vol, k.out);
}

/** Seil, das reißt – beim Losbinden, Ruck um Ruck */
export function tug(k: Kit): void {
  k.burst('bandpass', 900, 2.4, k.t, 0.09, 0.26, k.out, 420);
  k.tone('triangle', 170, 120, k.t, 0.08, 0.14, k.out);
}

/** Frei */
export function freed(k: Kit): void {
  k.burst('bandpass', 1400, 1.4, k.t, 0.14, 0.34, k.out, 500);
  [0, 4, 7, 12].forEach((n, i) => k.tone('triangle', midi(64 + n), midi(64 + n), k.t + 0.08 + i * 0.085, 0.42, 0.16, k.out, 0.006));
}

/** Der Bootsmotor springt an und zieht davon */
export function engine(k: Kit, vol: number): void {
  for (let i = 0; i < 3; i++) k.tone('sawtooth', 52, 38, k.t + i * 0.2, 0.15, 0.26 * vol, k.out);
  k.tone('sawtooth', 44, 92, k.t + 0.62, 5.2, 0.24 * vol, k.out, 0.3);
  k.tone('square', 88, 186, k.t + 0.62, 5.2, 0.05 * vol, k.out, 0.4);
  k.burst('lowpass', 500, 0.7, k.t + 0.6, 5.4, 0.3 * vol, k.out, 1500);
}

/** Die große Reklame fällt aus: ein Knall, dann geht Röhre um Röhre */
export function blackout(k: Kit): void {
  k.burst('lowpass', 900, 0.7, k.t, 0.4, 0.5, k.out, 120);
  k.tone('sawtooth', 120, 40, k.t, 0.9, 0.28, k.out);
  for (let i = 0; i < 12; i++) k.burst('highpass', 3000 + (i % 4) * 900, 2, k.t + 0.15 + i * 0.13, 0.05, 0.2, k.out);
}
