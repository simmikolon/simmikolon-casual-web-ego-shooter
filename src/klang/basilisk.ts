// Wie der Basilisk klingt: Man hört ihn schleifen, bevor man ihn sieht, und wenn er sich aufrichtet, rasseln die versteinerten Köpfe an
// seinem Schwanz. Dann quietschen die Eisenklappen vor seinen Augen auf. Bricht der Blick, schlagen sie zu. Reißt ihm das Eisen ab, springen
// erst die Nieten. Und wer ihn mitten im Starren fällt, hört, wie Stein durch ihn hindurchkriecht und birst.
// Der Blick selbst steht in audio.ts (gaze, stare, gazeBreak, gazeFire). Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Die Rassel: hohle Steine, die aneinanderschlagen, erst zögernd, dann schnell */
export const bones =
  (vol: number, long = 0.62) =>
  (k: Kit): void => {
    const { t, out } = k;
    let at = 0,
      i = 0;
    while (at < long) {
      const f = 1500 + 900 * Math.random();
      k.burst('bandpass', f, 7, t + at, 0.022, (0.2 + 0.1 * (i & 1)) * vol, out, f * 0.7);
      if (i % 3 === 0) k.tone('square', f * 0.31, f * 0.22, t + at, 0.02, 0.035 * vol, out);
      at += Math.max(0.026, 0.062 - i * 0.004);
      i++;
    }
  };

/** Schuppen auf Stein: ein Zug, und das Kettenende schleift mit */
export const slither =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.9 + Math.random() * 0.2;
    k.burst('bandpass', 1150 * p, 1.4, t, 0.36, 0.1 * vol, out, 2300 * p);
    k.burst('lowpass', 420, 0.8, t, 0.3, 0.09 * vol, out, 200);
    if (Math.random() < 0.4) k.burst('bandpass', 4200 * p, 9, t + 0.12, 0.05, 0.05 * vol, out);
  };

/** Die Klappen gehen auf: rostige Scharniere, eine nach der anderen */
export const shutters =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (const [i, d] of [0.06, 0.24].entries()) {
      k.tone('sawtooth', 620 + i * 90, 1180 + i * 140, t + d, 0.2, 0.045 * vol, out, 0.03);
      k.burst('bandpass', 1900 + i * 300, 11, t + d, 0.2, 0.16 * vol, out, 3100);
      k.tone('square', 240, 130, t + d + 0.2, 0.03, 0.09 * vol, out);
    }
  };

/** ... und schlagen zu, und er zischt */
export const clapShut =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (const [i, d] of [0.07, 0.11].entries()) {
      k.burst('bandpass', 2400 - i * 500, 4, t + d, 0.04, 0.4 * vol, out, 900);
      k.tone('square', 390 - i * 70, 170, t + d, 0.07, 0.12 * vol, out);
      k.tone('sine', 1720 - i * 240, 1650 - i * 240, t + d, 0.2, 0.05 * vol, out);
    }
    k.burst('highpass', 3400, 0.8, t + 0.16, 0.5, 0.12 * vol, out, 5600);
  };

/** Die Nieten springen, das Band reißt – und er schreit */
export const rivets =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < 6; i++) k.tone('square', 900 - i * 60, 420, t + i * 0.035, 0.03, 0.12 * vol, out);
    k.burst('bandpass', 1500, 2, t + 0.2, 0.12, 0.5 * vol, out, 420);
    k.tone('sine', 1240, 1190, t + 0.2, 0.6, 0.11 * vol, out);
    k.tone('sine', 2010, 1960, t + 0.2, 0.42, 0.06 * vol, out);
    k.tone('sawtooth', 300, 760, t + 0.26, 0.5, 0.09 * vol, out, 0.06);
    k.burst('bandpass', 2300, 1.6, t + 0.26, 0.62, 0.26 * vol, out, 4300);
  };

/** Der eigene Blick trifft ihn: es knistert vom Kopf zum Schwanz */
export const petrify =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 2600, 1.4, t, 0.6, 0.2 * vol, out, 420);
    for (let i = 0; i < 14; i++) k.burst('bandpass', 2900 - i * 150, 6, t + i * 0.042 + 0.015 * Math.random(), 0.03, (0.32 - i * 0.012) * vol, out, 900);
    k.tone('triangle', 210, 52, t, 0.62, 0.16 * vol, out, 0.05);
  };

/** ... und dann birst er */
export const rubble =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 1700, 2, t, 0.06, 0.6 * vol, out, 500);
    for (let i = 0; i < 9; i++) {
      const d = 0.08 + i * 0.055 + 0.03 * Math.random();
      k.burst('lowpass', 900 - i * 50, 1.2, t + d, 0.09, (0.5 - i * 0.04) * vol, out, 160);
      k.tone('triangle', 130 - i * 7, 48, t + d, 0.08, (0.2 - i * 0.015) * vol, out);
    }
  };

/** Er stirbt: der Atem geht ihm aus, und die Rassel läuft nach */
export const lastHiss =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 3600, 1.1, t, 0.85, 0.24 * vol, out, 900);
    k.tone('sawtooth', 260, 74, t, 0.5, 0.06 * vol, out, 0.03);
    bones(vol * 0.5, 0.5)({ ...k, t: t + 0.35 });
  };

/** So viel Schlange fällt nicht auf einmal: erst der Hals, dann der Rest */
export const coils =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (const [i, d] of [0, 0.1, 0.24].entries()) {
      k.burst('lowpass', 420 - i * 70, 1, t + d, 0.16, (0.6 - i * 0.15) * vol, out, 90);
      k.tone('sine', 104 - i * 14, 40, t + d, 0.14, (0.4 - i * 0.1) * vol, out);
    }
    k.burst('bandpass', 1300, 1.2, t + 0.12, 0.3, 0.1 * vol, out, 700);
  };
