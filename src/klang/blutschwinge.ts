// Wie die Blutschwinge klingt, wenn sie nicht gerade schreit (Flattern, Schrei, Sturz und Todesfiepen stehen in audio.ts: die hatte sie
// schon immer): Alles an ihr ist Haut. Sie schluckt, sie klatscht auf, sie platzt. Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Sie hat zugebissen: zwei gierige Schlucke */
export const gulp =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.9 + Math.random() * 0.25;
    for (let i = 0; i < 2; i++) {
      const at = t + 0.06 + i * 0.13;
      k.tone('sine', 230 * p, 520 * p, at, 0.07, 0.34 * vol, out, 0.012);
      k.burst('bandpass', 700 * p, 3, at, 0.06, 0.24 * vol, out, 1500);
    }
  };

/** Ein Überschlag: die Haut knattert wie ein Segel */
export const ruffle =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < 4; i++) k.burst('bandpass', 380 + Math.random() * 260, 1.2, t + i * 0.055 + Math.random() * 0.012, 0.04, (0.3 - 0.05 * i) * vol, out, 160);
  };

/** Sie schlägt auf: ein nasses Tuch auf Stein */
export const flop =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.9 + Math.random() * 0.2;
    k.burst('lowpass', 1300 * p, 0.8, t, 0.07, 0.5 * vol, out, 240);
    k.burst('bandpass', 2300 * p, 1.4, t + 0.012, 0.035, 0.24 * vol, out, 900);
    k.tone('sine', 150 * p, 62, t, 0.09, 0.34 * vol, out);
  };

/** Der volle Beutel platzt */
export const spill =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', 320, 70, t, 0.1, 0.5 * vol, out);
    k.burst('lowpass', 2600, 0.7, t, 0.16, 0.55 * vol, out, 320);
    for (let i = 0; i < 6; i++) k.burst('bandpass', 900 + Math.random() * 1500, 4, t + 0.1 + i * 0.055 + Math.random() * 0.03, 0.03, (0.2 - 0.022 * i) * vol, out, 500);
  };

/** Kopfüber in den Boden: der Nasendorn steckt, und sie wippt nach */
export const stick =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', 210, 80, t, 0.08, 0.5 * vol, out);
    k.burst('bandpass', 1700, 2.4, t, 0.03, 0.4 * vol, out, 700);
    for (let i = 0; i < 4; i++) k.tone('triangle', 190 - 14 * i, 150 - 10 * i, t + 0.05 + i * 0.07, 0.05, (0.2 - 0.045 * i) * vol, out);
  };

/** Sie pflügt durch den Staub */
export const scrape =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    flop(vol)(k);
    k.burst('bandpass', 900, 0.9, t + 0.04, 0.34, 0.26 * vol, out, 320);
  };
