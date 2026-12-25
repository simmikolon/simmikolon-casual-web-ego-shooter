// Wie der Schinder klingt: Eisen und nasses Fleisch. Der Haken schleift hinter ihm über das Pflaster, und ist er noch weit weg, wetzt er
// sein Beil daran. Holt er aus, knurrt er durch die zusammengenähten Lippen; reißt ihm die Kette, sitzt er mit einem Schlag auf dem
// Hosenboden. Die Kette selbst – wie sie kreist, fliegt, anschlägt und reißt – und das Beil, das in den Boden fährt, klingen in
// audio.ts (chainWhirl, chainThrow, chainClank, chainSnap, chop). Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Der Haken holpert über den Stein, und die Kette rasselt hinterher */
export const trawl =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.85 + Math.random() * 0.3;
    k.burst('bandpass', 1500 * p, 4, t, 0.22, 0.16 * vol, out, 2100 * p);
    for (let i = 0; i < 4; i++) k.burst('bandpass', (2500 + Math.random() * 900) * p, 8, t + 0.03 + i * 0.045 + Math.random() * 0.015, 0.018, 0.16 * vol, out);
    k.tone('triangle', 410 * p, 380 * p, t + 0.02, 0.07, 0.05 * vol, out);
  };

/** Stahl auf Stahl, einmal vom Griff bis zur Spitze */
export const whet =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.94 + Math.random() * 0.12;
    k.burst('bandpass', 3300 * p, 9, t, 0.26, 0.24 * vol, out, 6200 * p);
    k.burst('highpass', 5200, 1.2, t + 0.04, 0.2, 0.06 * vol, out);
    k.tone('triangle', 2300 * p, 2900 * p, t + 0.02, 0.3, 0.03 * vol, out, 0.03);
  };

/** Er knurrt durch die Naht: er holt aus. Ohne den Balg klingt es offener */
export const growl =
  (vol: number, bare = false) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = (bare ? 1.16 : 0.96) + Math.random() * 0.1;
    k.tone('sawtooth', 74 * p, 118 * p, t, 0.34, 0.2 * vol, out, 0.03);
    k.tone('square', 49 * p, 71 * p, t, 0.32, 0.08 * vol, out, 0.03);
    k.burst('bandpass', (bare ? 760 : 420) * p, 2.4, t, 0.32, 0.26 * vol, out, (bare ? 1300 : 700) * p);
  };

/** Er zieht: ein Ächzen, und die Kette rückt drei Glieder weiter */
export const heave =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.92 + Math.random() * 0.16;
    k.tone('sawtooth', 128 * p, 86 * p, t, 0.2, 0.13 * vol, out, 0.03);
    k.burst('bandpass', 560 * p, 2, t, 0.2, 0.18 * vol, out, 330 * p);
    for (let i = 0; i < 3; i++) k.burst('bandpass', 2700 + i * 340, 7, t + 0.03 + i * 0.05, 0.02, 0.2 * vol, out);
  };

/** Die Kette ist weg, und er sitzt */
export const rump =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sawtooth', 210, 95, t, 0.22, 0.14 * vol, out, 0.02);
    k.burst('lowpass', 420, 1, t + 0.2, 0.2, 0.62 * vol, out, 90);
    k.tone('sine', 92, 38, t + 0.2, 0.24, 0.5 * vol, out);
    k.burst('bandpass', 900, 1.2, t + 0.22, 0.09, 0.2 * vol, out, 300);
    for (let i = 0; i < 5; i++) k.burst('bandpass', 2300 + Math.random() * 1200, 7, t + 0.24 + i * 0.05, 0.02, 0.13 * vol, out);
  };

/** Der Balg reißt ihm vom Buckel: ein langer, nasser Riss, und er brüllt */
export const flay =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < 7; i++) k.burst('bandpass', 1100 + i * 260 + Math.random() * 300, 2.2, t + i * 0.034, 0.04, (0.3 + 0.05 * i) * vol, out, 700);
    k.burst('lowpass', 900, 0.9, t + 0.22, 0.16, 0.36 * vol, out, 160);
    k.tone('sawtooth', 150, 232, t + 0.12, 0.5, 0.2 * vol, out, 0.05);
    k.tone('sawtooth', 157, 221, t + 0.12, 0.5, 0.12 * vol, out, 0.05);
    k.burst('bandpass', 1250, 2, t + 0.12, 0.5, 0.26 * vol, out, 820);
  };

/** Der Haken an der kurzen Kette saust herab und schlägt Funken */
export const lash =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 700, 1.2, t, 0.12, 0.3 * vol, out, 2100);
    k.burst('bandpass', 2600, 5, t + 0.06, 0.07, 0.42 * vol, out, 1700);
    k.tone('triangle', 1180, 1090, t + 0.06, 0.2, 0.1 * vol, out);
    for (let i = 0; i < 4; i++) k.burst('bandpass', 2900 + Math.random() * 700, 8, t + 0.1 + i * 0.03, 0.016, 0.16 * vol, out);
  };

/** Er platzt: erst der nasse Knall, dann regnet es */
export const spatter =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 1000, 0.8, t, 0.18, 0.6 * vol, out, 120);
    for (let i = 0; i < 9; i++) k.burst('lowpass', 700 + Math.random() * 700, 1.4, t + 0.05 + i * 0.05 + Math.random() * 0.03, 0.05, (0.34 - i * 0.026) * vol, out, 180);
  };

/** Das Beil fährt in den Boden und singt nach */
export const lodge =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 2300, 3, t, 0.06, 0.4 * vol, out, 1100);
    k.tone('triangle', 740, 726, t, 0.42, 0.12 * vol, out);
    k.tone('triangle', 1873, 1850, t, 0.24, 0.05 * vol, out);
  };
