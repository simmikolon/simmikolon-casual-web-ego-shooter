// Wie der Koloss klingt: er brummt durch das zugebundene Maul, wenn er ausholt, sein Grabstein kracht auf den Boden, und wenn ihm
// ein Reifen springt, singt das Eisen. Alles tief und schwer – er kommt selten, aber man soll ihn hören. Die Bausteine leiht
// audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Er holt aus: ein Brummen durch die Zähne, das anschwillt; ist die Binde gerissen (open), brüllt er */
export const groan =
  (vol: number, open: boolean) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.9 + Math.random() * 0.2;
    k.tone('sawtooth', 58 * p, 84 * p, t, 0.46, 0.26 * vol, out, 0.08);
    k.tone('triangle', 117 * p, 166 * p, t, 0.44, 0.2 * vol, out, 0.08);
    k.burst('bandpass', open ? 620 * p : 260 * p, open ? 1.4 : 3, t + 0.02, 0.44, (open ? 0.42 : 0.24) * vol, out, open ? 1100 * p : 340 * p);
    if (open) k.tone('sawtooth', 172 * p, 98 * p, t + 0.05, 0.4, 0.13 * vol, out, 0.04);
  };

/** Der Grabstein schlägt auf: ein Stoß im Boden, Stein auf Stein, danach rieselt es */
export const slam =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', 96, 27, t, 0.34, 0.8 * vol, out);
    k.burst('lowpass', 1300, 0.8, t, 0.16, 0.6 * vol, out, 160);
    k.burst('bandpass', 1750, 3.2, t, 0.05, 0.42 * vol, out, 700);
    for (let i = 0; i < 6; i++) k.burst('bandpass', 1300 + Math.random() * 1900, 5, t + 0.09 + i * 0.045 + Math.random() * 0.02, 0.03, (0.15 - i * 0.02) * vol, out);
  };

/** Ein Fassreifen springt: das Eisen reißt und singt nach */
export const twang =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 2600, 1.6, t, 0.06, 0.5 * vol, out, 900);
    k.tone('triangle', 1180, 690, t, 0.42, 0.24 * vol, out);
    k.tone('sine', 1790, 1240, t + 0.01, 0.55, 0.12 * vol, out);
    k.burst('lowpass', 700, 0.8, t + 0.06, 0.2, 0.34 * vol, out, 160);
  };
