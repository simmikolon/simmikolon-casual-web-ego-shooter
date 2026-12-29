// Wie die Totenuhr klingt: ihre Glocke, ihr Schlag, das Beil, die Seile – und was geschieht, wenn der Mond erlischt.
import type { Kit } from '../audio';

/** Die Glocke im Turm: ein Schlag, tief und lange */
export const strike =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    // Teiltöne einer großen Glocke: Unterton, Prime, Mollterz, Quinte, Oktave – die Terz macht sie traurig
    for (const [f, a, d] of [
      [55, 0.5, 3.6],
      [110, 0.42, 3],
      [131, 0.24, 2.2],
      [165, 0.15, 1.7],
      [220, 0.18, 1.5],
      [331, 0.07, 0.9],
      [587, 0.04, 0.5],
    ])
      k.tone('sine', f, f * 0.996, t, d, a * vol, out, 0.004);
    k.burst('bandpass', 900, 1.4, t, 0.09, 0.3 * vol, out, 260);
  };

/** Das Werk schlägt: ein schweres Tick, ein leichteres Tack */
export const tick =
  (vol: number, tock: boolean) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = tock ? 0.8 : 1;
    k.burst('bandpass', 1900 * p, 6, t, 0.035, 0.5 * vol, out, 900);
    k.tone('square', 96 * p, 60 * p, t, 0.05, 0.13 * vol, out);
    k.burst('bandpass', 640 * p, 9, t + 0.045, 0.06, 0.24 * vol, out, 420);
  };

/** Der Mond erlischt: es saugt den Klang aus der Welt */
export const eclipse = (k: Kit): void => {
  const { t, out } = k;
  k.tone('sawtooth', 220, 33, t, 2.4, 0.14, out, 0.4);
  k.tone('sine', 82, 29, t, 3.2, 0.5, out, 0.2);
  k.burst('bandpass', 2600, 1.2, t, 2.2, 0.26, out, 120);
  for (const [i, f] of [466, 440, 415, 392].entries()) k.tone('triangle', f, f * 0.94, t + 0.25 * i, 1.4, 0.06, out, 0.12);
};

/** Das Licht kehrt zurück: ein Akkord, der aufbricht */
export const dawn =
  (won: boolean) =>
  (k: Kit): void => {
    const { t, out } = k;
    const list = won ? [147, 220, 294, 370, 440, 587] : [147, 175, 220];
    list.forEach((f, i) => k.tone(i < 2 ? 'sawtooth' : 'triangle', f, f, t + i * 0.035, won ? 1.6 : 0.9, (won ? 0.12 : 0.06) / (1 + i * 0.12), out, 0.02));
    if (won) {
      k.tone('sine', 70, 34, t, 0.7, 0.7, out);
      k.burst('highpass', 2400, 0.7, t, 0.9, 0.2, out, 7000);
    }
  };

/** Das Beil zieht durch die Rinne */
export const swoosh =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 260, 1.1, t, 0.5, 0.62 * vol, out, 900);
    k.burst('bandpass', 900, 1.6, t + 0.28, 0.5, 0.42 * vol, out, 190);
    k.tone('sine', 62, 41, t, 0.8, 0.3 * vol, out, 0.2);
  };

/** ... und durch jemanden hindurch */
export const chop =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('highpass', 3200, 1, t, 0.05, 0.5 * vol, out, 1500);
    k.burst('lowpass', 1300, 1, t + 0.01, 0.26, 0.8 * vol, out, 120);
    k.tone('sine', 130, 38, t, 0.3, 0.6 * vol, out);
    k.tone('square', 2300, 2100, t, 0.35, 0.04 * vol, out);
  };

/** Eine Klappe fällt, ein Seil spannt sich, ein Genick */
export const drop =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 700, 1, t, 0.16, 0.6 * vol, out, 160);
    k.burst('bandpass', 1500, 5, t + 0.42, 0.05, 0.75 * vol, out, 600);
    k.tone('sine', 90, 44, t + 0.42, 0.24, 0.5 * vol, out);
    for (let i = 0; i < 3; i++) k.tone('sawtooth', 210 - i * 14, 150 - i * 9, t + 0.75 + i * 0.6, 0.34, 0.028 * vol, out, 0.1);
  };

/** Ein Seil knarrt */
export const creak =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < 7; i++) k.burst('bandpass', 420 + 60 * Math.sin(i * 1.7), 14, t + i * 0.055, 0.03, 0.24 * vol, out, 380);
    k.tone('sawtooth', 128, 96, t, 0.42, 0.02 * vol, out, 0.1);
  };

/** Einer, der noch lebt, irgendwo im Gemäuer */
export const moan =
  (vol: number, high: boolean) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = high ? 1.7 : 1;
    k.tone('sawtooth', 138 * p, 104 * p, t, 1.5, 0.045 * vol, out, 0.35);
    k.tone('sawtooth', 141 * p, 99 * p, t + 0.05, 1.6, 0.04 * vol, out, 0.4);
    k.burst('bandpass', 620 * p, 5, t, 1.5, 0.12 * vol, out, 430 * p);
  };
