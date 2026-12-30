// Wie der Vorspann klingt (hud/logo.ts sagt, wann was geschieht): Die Augen glimmen auf, der Schädel tritt aus dem Dunkel, dann
// fällt für jede Letter ein Hammer auf den Amboss. Mit der letzten reißt alles auf – und die Musik setzt ein. Zu hören ist das nur,
// wenn der Browser schon Ton erlaubt, also nach einem Klick auf die Pforte. Die Bausteine leiht audio.ts.
import type { Kit } from '../audio';
import { clang } from './pforte';

/** Zwei Augen im Dunkel: es knistert, und darunter schwillt etwas an */
export function eyes(k: Kit): void {
  const { t, out } = k;
  for (const [at, p] of [[0, 1], [0.07, 0.6], [0.19, 0.9], [0.31, 0.5]]) k.burst('bandpass', 2600 + at * 3000, 4, t + at, 0.03, 0.12 * p, out);
  k.tone('sine', 41, 55, t, 0.9, 0.34, out, 0.45);
  k.tone('sine', 1244, 1318, t + 0.1, 0.9, 0.018, out, 0.5);
}

/** Der Schädel: ein Atem tief aus der Kehle */
export function skull(k: Kit): void {
  const { t, out } = k;
  k.tone('sawtooth', 54, 43, t, 0.7, 0.1, out, 0.18);
  k.tone('sawtooth', 57, 45, t, 0.7, 0.08, out, 0.22);
  k.burst('bandpass', 260, 1.6, t + 0.05, 0.75, 0.4, out, 420);
}

/** Ein Schlag auf den Amboss; mit jeder Letter etwas höher und härter */
export function blow(k: Kit, i: number): void {
  const { t, out } = k;
  const up = 1 + i * 0.045;
  clang(k, t, 392 * up, 0.34, 0.1 + i * 0.006);
  k.burst('bandpass', 3000, 1.2, t, 0.035, 0.3, out, 1700);
  k.tone('sine', 150, 46, t, 0.14, 0.34, out);
  k.burst('highpass', 5200, 0.7, t + 0.02, 0.12, 0.05, out);
}

/** Der letzte Schlag: Es kracht, etwas Großes schwingt nach, und es beginnt zu tropfen */
export function crash(k: Kit): void {
  const { t, out } = k;
  k.tone('sine', 128, 24, t, 1.2, 0.95, out);
  k.burst('lowpass', 3400, 0.7, t, 1.15, 0.85, out, 60);
  k.burst('bandpass', 2600, 1.1, t, 0.07, 0.5, out, 1200);
  clang(k, t, 73.4, 2.2, 0.26);
  clang(k, t + 0.01, 220, 1.1, 0.12);
  // Trümmer und Funken
  for (let i = 0; i < 8; i++) k.burst('highpass', 3600 + Math.random() * 2600, 1, t + 0.12 + i * 0.05 + Math.random() * 0.03, 0.05, 0.07, out);
  for (const at of [0.62, 0.86, 1.05]) k.tone('sine', 620 + Math.random() * 160, 210, t + at, 0.07, 0.1, out);
}
