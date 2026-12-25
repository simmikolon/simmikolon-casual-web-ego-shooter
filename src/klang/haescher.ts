// Wie der Häscher klingt: Die Kette klirrt bei jedem zweiten Schritt, daran hört man ihn kommen, noch ehe er sich duckt. Knurren und
// Absprung stehen in audio.ts (leapWarn, leap). Landet er, schnappt der Kiefer zu; springt ihm der Maulkorb ab, scheppert Eisen;
// und wenn er fällt, jault er auf. Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Ein paar Kettenglieder schlagen aneinander */
export const clink =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.9 + Math.random() * 0.25;
    for (let i = 0; i < 3; i++) {
      const d = t + i * 0.032 + Math.random() * 0.012;
      k.tone('triangle', (2600 + i * 540) * p, (2300 + i * 500) * p, d, 0.035, (0.09 - i * 0.02) * vol, out);
      k.burst('bandpass', (3600 + Math.random() * 1400) * p, 9, d, 0.02, 0.12 * vol, out);
    }
  };

/** Er landet, und der Kiefer schlägt zu: Zahn auf Eisen */
export const clap =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 1900, 2.6, t, 0.04, 0.5 * vol, out, 700);
    k.tone('triangle', 340, 120, t, 0.06, 0.26 * vol, out);
    k.tone('triangle', 1750, 1500, t + 0.012, 0.11, 0.07 * vol, out);
    k.burst('lowpass', 700, 0.8, t + 0.03, 0.16, 0.2 * vol, out, 160);
  };

/** Der Maulkorb springt ab: Eisen reißt und scheppert */
export const clang =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 2600, 2.2, t, 0.05, 0.42 * vol, out, 900);
    for (const [i, f] of [610, 987, 1490, 2230].entries()) k.tone('triangle', f, f * 0.97, t + i * 0.006, 0.26 - i * 0.04, (0.13 - i * 0.02) * vol, out);
    k.burst('lowpass', 1100, 0.8, t + 0.04, 0.12, 0.2 * vol, out, 220);
  };
/** ... und fällt aufs Pflaster */
export const clatter =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (const [i, d] of [0, 0.09, 0.15].entries()) {
      k.tone('triangle', 890 + i * 330, 820 + i * 310, t + d, 0.09, (0.14 - i * 0.035) * vol, out);
      k.burst('bandpass', 2900 - i * 300, 5, t + d, 0.025, (0.24 - i * 0.05) * vol, out);
    }
  };

/** Er fällt: ein Jaulen, das abbricht */
export const yelp =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.88 + Math.random() * 0.26;
    k.tone('sawtooth', 520 * p, 860 * p, t, 0.07, 0.1 * vol, out, 0.01);
    k.tone('sawtooth', 860 * p, 260 * p, t + 0.07, 0.24, 0.12 * vol, out, 0.01);
    k.burst('bandpass', 1300 * p, 2.4, t + 0.05, 0.26, 0.16 * vol, out, 500 * p);
  };
