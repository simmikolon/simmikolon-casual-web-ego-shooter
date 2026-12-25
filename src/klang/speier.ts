// Wie der Speier klingt: Es gurgelt in seinem Bleirohr, wenn die Galle steigt – immer höher, bis sie oben ist. Bricht ihm ein
// Flügel, knackt der Stein; fällt er, poltert ein Haufen Steine auf den Boden. (Das Speien selbst: audio.ts, spit.) Die Bausteine
// leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Die Galle steigt: Blasen im Rohr, jede ein Stück höher als die vorige, darunter ein hohles Saugen */
export const gurgle =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.92 + Math.random() * 0.16;
    k.burst('bandpass', 210 * p, 5, t, 0.5, 0.26 * vol, out, 640 * p);
    for (let i = 0; i < 9; i++) {
      const at = t + 0.02 + i * 0.05 + Math.random() * 0.02,
        f = (150 + 34 * i) * p * (0.9 + Math.random() * 0.2);
      k.tone('sine', f, f * 1.9, at, 0.05, (0.13 + 0.012 * i) * vol, out, 0.012);
    }
  };

/** Ein Flügel bricht ab: der Stein knackt, dann reißt er durch */
export const crack =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 3100, 2.2, t, 0.03, 0.5 * vol, out, 1500);
    k.burst('bandpass', 1500, 1.4, t + 0.05, 0.09, 0.6 * vol, out, 420);
    k.tone('triangle', 240, 88, t + 0.05, 0.12, 0.3 * vol, out);
    for (let i = 0; i < 5; i++) k.burst('bandpass', 1700 + Math.random() * 2200, 6, t + 0.14 + i * 0.04 + Math.random() * 0.02, 0.025, (0.14 - i * 0.02) * vol, out);
  };

/** Ein Brocken schlägt auf und kippt noch einmal nach (Flügel, Kopf) */
export const knock =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    [0, 0.11].forEach((d, i) => {
      k.tone('sine', 150 - 30 * i, 60, t + d, 0.09, (0.4 - 0.2 * i) * vol, out);
      k.burst('bandpass', 1250 - 200 * i, 2.6, t + d, 0.05, (0.42 - 0.22 * i) * vol, out, 520);
    });
  };

/** Er ist unten: Stein auf Stein, ein Stoß im Boden, dann rollen die Brocken aus */
export const crumble =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', 112, 36, t, 0.2, 0.55 * vol, out);
    k.burst('lowpass', 1100, 0.8, t, 0.14, 0.5 * vol, out, 190);
    k.burst('bandpass', 2000, 3, t, 0.04, 0.34 * vol, out, 800);
    for (let i = 0; i < 9; i++) k.burst('bandpass', 700 + Math.random() * 1900, 4, t + 0.06 + i * 0.042 + Math.random() * 0.03, 0.035, (0.24 - i * 0.022) * vol, out);
  };
