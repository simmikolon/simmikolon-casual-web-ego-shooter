// Wie der Glöckner klingt: Er selbst sagt kein Wort, um ihn herum knarrt, klirrt und krächzt es. Bei jedem Schritt ächzt das Joch, und der
// Klöppel streift die Bronze; holt er aus, spannt sich das Seil. Fällt ihm die Glocke über den Kopf, dröhnt es dumpf – und von da an trifft
// jeder Schuss auf Metall. Der Glockenschlag selbst steht in audio.ts (bell). Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Die Teiltöne einer Glocke liegen nicht auf der Obertonreihe: k = Tonhöhe, len = wie lange sie nachklingt, soft = gedämpft (jemand steckt darin) */
const bronze = (k: Kit, at: number, f: number, len: number, peak: number, soft = 0): void => {
  for (const [q, d, p] of [[0.5, 1, 0.5], [1, 0.8, 1], [1.19, 0.6, 0.55], [1.5, 0.45, 0.4], [2.02, 0.32, 0.42], [2.74, 0.2, 0.24]]) if (q < 2 || !soft) k.tone('sine', f * q, f * q * 0.994, at, d * len, p * peak, k.out, 0.003);
};

/** Das Joch ächzt unter ihr, der Klöppel streift den Rand */
export const sway =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.9 + Math.random() * 0.2;
    k.tone('sawtooth', 128 * p, 176 * p, t, 0.13, 0.05 * vol, out, 0.03);
    k.burst('bandpass', 900 * p, 9, t, 0.12, 0.12 * vol, out, 1300 * p);
    bronze(k, t + 0.11, 520 * p, 0.34, 0.05 * vol);
  };

/** Er holt aus: das Seil spannt sich, die Achse kreischt */
export const tug =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < 5; i++) k.burst('bandpass', 620 + i * 130, 8, t + i * 0.05, 0.05, 0.2 * vol, out, 760 + i * 150);
    k.tone('sawtooth', 210, 470, t + 0.2, 0.42, 0.045 * vol, out, 0.08);
    k.burst('bandpass', 2100, 12, t + 0.3, 0.34, 0.07 * vol, out, 3300);
  };

/** Blind: er hebt den Klöppel, und unter der Glocke hört man ihn keuchen */
export const wheeze =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 420, 2.4, t, 0.34, 0.26 * vol, out, 780);
    k.burst('bandpass', 760, 3, t + 0.36, 0.26, 0.16 * vol, out, 340);
  };

/** ... und schlägt sich damit auf den Kopf: Eisen auf Bronze, dicht am Ohr */
export const strike =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 3100, 2.4, t, 0.05, 0.5 * vol, out, 1500);
    k.tone('square', 880, 860, t, 0.05, 0.07 * vol, out);
    bronze(k, t + 0.07, 330, 0.5, 0.12 * vol, 1);
  };

/** Ein Schuss trifft die Glocke, und er steckt darin */
export const plink =
  (vol: number) =>
  (k: Kit): void => {
    const p = 0.92 + Math.random() * 0.2;
    k.burst('bandpass', 3600 * p, 5, k.t, 0.03, 0.34 * vol, k.out, 2400 * p);
    bronze(k, k.t, 610 * p, 0.42, 0.11 * vol, 1);
  };

/** Das Joch bricht, das Dach kommt herunter – und die Glocke fällt ihm über den Kopf */
export const yokeBreak =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 2600, 0.8, t, 0.09, 0.6 * vol, out, 500);
    k.tone('triangle', 240, 80, t, 0.12, 0.3 * vol, out);
    for (let i = 0; i < 5; i++) k.burst('bandpass', 1100 + 700 * Math.random(), 3, t + 0.03 + i * 0.045, 0.035, 0.3 * vol, out);
    bronze(k, t + 0.12, 208, 1.1, 0.3 * vol, 1);
    k.burst('lowpass', 420, 1, t + 0.12, 0.16, 0.5 * vol, out, 90);
  };

/** Balken und Schindeln schlagen auf */
export const wreckage =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (const [i, d] of [0, 0.05, 0.13, 0.17, 0.27].entries()) {
      k.burst('bandpass', 420 + i * 210, 1.6, t + d, 0.07, (0.44 - i * 0.06) * vol, out, 200);
      k.tone('triangle', 150 + i * 34, 70, t + d, 0.07, (0.2 - i * 0.03) * vol, out);
    }
  };

/** Die Glocke schlägt auf Stein und kullert */
export const topple =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    bronze(k, t, 262, 1.3, 0.34 * vol);
    k.burst('bandpass', 1900, 1.6, t, 0.06, 0.5 * vol, out, 600);
    for (const [i, d] of [0.19, 0.33, 0.43, 0.5, 0.55].entries()) bronze(k, t + d, 274 + i * 9, 0.5 - i * 0.08, (0.16 - i * 0.026) * vol, 1);
  };

/** Die Glocke zerspringt */
export const shatter =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('highpass', 1800, 0.7, t, 0.16, 0.5 * vol, out, 5200);
    // (ein Sprung in der Bronze: zwei Töne, die nicht zueinander passen)
    bronze(k, t, 330, 0.5, 0.24 * vol);
    bronze(k, t, 353, 0.4, 0.2 * vol);
    for (let i = 0; i < 6; i++) k.tone('triangle', 900 + 1500 * Math.random(), 800, t + 0.3 + i * 0.07, 0.1, 0.07 * vol, out);
  };

/** Sie schwingt aus: ein letzter, leiser Ton */
export const knell =
  (vol: number) =>
  (k: Kit): void =>
    bronze(k, k.t, 220, 1.6, 0.17 * vol);

/** Die Krähe fliegt auf */
export const caw =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (const [i, d] of [0, 0.2].entries()) {
      k.tone('sawtooth', 760 - i * 60, 470, t + d, 0.13, 0.1 * vol, out, 0.012);
      k.burst('bandpass', 1500 - i * 120, 3.4, t + d, 0.13, 0.26 * vol, out, 980);
    }
    for (let i = 0; i < 4; i++) k.burst('lowpass', 900, 0.8, t + 0.08 + i * 0.075, 0.035, 0.16 * vol, out, 300);
  };
