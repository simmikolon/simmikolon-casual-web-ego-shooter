// Wie der Blähling klingt: Es schwappt bei jedem Schritt. Holt er Luft, pfeift er wie ein Kessel, die Haut spannt sich, und zuletzt
// reißt der Strick. Fliegt ihm der Spund aus der Seite, knallt es wie im Keller, und dann entweicht der Dampf. Nach dem Knall
// (audio.ts, explode) klatscht herunter, was von ihm übrig ist. Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Er bläht sich auf: ein Kessel, der zu pfeifen anfängt, darunter knarrt die Haut – und kurz vor Schluss reißt der Strick (0,7 s) */
export const swell =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.94 + Math.random() * 0.12;
    k.tone('sine', 520 * p, 1650 * p, t + 0.08, 0.62, 0.12 * vol, out, 0.3);
    k.tone('triangle', 524 * p, 1690 * p, t + 0.16, 0.54, 0.06 * vol, out, 0.3);
    k.burst('bandpass', 700 * p, 3, t, 0.68, 0.24 * vol, out, 2600 * p);
    k.tone('sine', 66, 118, t, 0.68, 0.3 * vol, out, 0.2);
    // die Haut knarrt, immer schneller
    for (let i = 0; i < 9; i++) k.burst('bandpass', (340 + 50 * i) * p, 9, t + 0.6 * Math.sqrt(i / 9), 0.03, (0.16 + 0.012 * i) * vol, out, 520 * p);
    k.burst('bandpass', 2400, 1.6, t + 0.5, 0.05, 0.42 * vol, out, 700);
    k.tone('triangle', 300, 110, t + 0.5, 0.08, 0.22 * vol, out);
  };

/** Der Spund fliegt heraus: ein dumpfer Knall, dann faucht es aus dem Loch */
export const uncork =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', 190, 520, t, 0.05, 0.6 * vol, out);
    k.tone('sine', 420, 95, t + 0.03, 0.12, 0.4 * vol, out);
    k.burst('bandpass', 900, 1.4, t, 0.05, 0.55 * vol, out, 300);
    k.burst('highpass', 3400, 0.8, t + 0.05, 0.75, 0.2 * vol, out, 1500);
    k.tone('sine', 2100, 1250, t + 0.07, 0.6, 0.05 * vol, out, 0.05);
  };

/** Es schwappt in ihm (bei jedem Schritt, leise) */
export const slosh =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.85 + Math.random() * 0.3;
    k.burst('lowpass', 420 * p, 2.4, t, 0.17, 0.3 * vol, out, 150);
    k.tone('sine', 120 * p, 200 * p, t + 0.05, 0.09, 0.14 * vol, out, 0.03);
  };

/** Was von ihm übrig ist, kommt herunter: ein nasser Schlag, Tropfen, Knöchlein */
export const splat =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 760, 1, t, 0.13, 0.5 * vol, out, 160);
    k.tone('sine', 105, 48, t, 0.12, 0.4 * vol, out);
    for (let i = 0; i < 8; i++) k.burst('bandpass', i % 2 ? 1500 + Math.random() * 1200 : 420 + Math.random() * 300, i % 2 ? 7 : 2.5, t + 0.05 + i * 0.05 + Math.random() * 0.03, 0.035, (0.22 - i * 0.02) * vol, out);
    k.burst('highpass', 2600, 0.7, t + 0.08, 0.6, 0.07 * vol, out, 5200);
  };

/** Der Spund schlägt auf und kullert */
export const clonk =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    [0, 0.12, 0.2, 0.26].forEach((d, i) => k.tone('triangle', 620 - 40 * i, 380, t + d, 0.045, (0.3 - 0.07 * i) * vol, out));
  };
