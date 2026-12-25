// Wie das Rippenmaul klingt: die Rippen, die knackend aufklappen, das Speien, die Schlacke am Boden, das Würgen und sein Ende.
// Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Die Brust klappt auf: Rippe um Rippe knackt, darunter schwillt ein Grollen an – so lange, bis er speit (dur) */
export const gape =
  (vol: number, dur: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < 4; i++) {
      const at = t + i * 0.075 + Math.random() * 0.02;
      k.burst('bandpass', 1500 + i * 260, 5, at, 0.045, 0.42 * vol, out, 700);
      k.tone('triangle', 520 - i * 50, 210, at, 0.05, 0.14 * vol, out);
    }
    k.tone('sawtooth', 46, 118, t, dur, 0.17 * vol, out, dur * 0.7);
    k.tone('square', 49, 126, t, dur, 0.07 * vol, out, dur * 0.8);
    k.burst('bandpass', 260, 1.1, t + 0.1, dur, 0.3 * vol, out, 1500);
  };

/** Er speit: ein nasses Röhren, das nach vorn herausbricht */
export const spew =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 2100, 0.8, t, 0.3, 0.5 * vol, out, 220);
    k.burst('bandpass', 620, 1.4, t, 0.26, 0.36 * vol, out, 240);
    k.tone('sawtooth', 190, 58, t, 0.3, 0.22 * vol, out);
    k.tone('sine', 120, 40, t, 0.24, 0.32 * vol, out);
  };

/** Schlacke klatscht auf und zischt nach */
export const slag =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 1300, 0.8, t, 0.09, 0.26 * vol, out, 300);
    k.burst('highpass', 4200, 0.8, t + 0.03, 0.24, 0.1 * vol, out);
  };

/** Verschluckt: es geht in ihm hoch, dann würgt und hustet er */
export const choke =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 1500, 0.8, t, 0.26, 0.6 * vol, out, 120);
    k.tone('sine', 105, 34, t, 0.28, 0.5 * vol, out);
    [0.24, 0.5, 0.82].forEach((d, i) => {
      k.tone('sawtooth', 170 - i * 18, 74, t + d, 0.17, 0.2 * vol, out, 0.02);
      k.burst('bandpass', 760 - i * 90, 2.4, t + d, 0.15, 0.3 * vol, out, 320);
    });
  };

/** Er fällt: ein Brüllen, das in die Tiefe rutscht. burst: es reißt ihm die Brust auf */
export const roar =
  (vol: number, burst: boolean) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.92 + Math.random() * 0.16;
    k.tone('sawtooth', 215 * p, 44, t, 0.75, 0.24 * vol, out, 0.03);
    k.tone('square', 143 * p, 36, t, 0.65, 0.1 * vol, out, 0.03);
    k.burst('bandpass', 680 * p, 1.6, t, 0.6, 0.36 * vol, out, 170);
    if (!burst) return;
    k.burst('lowpass', 2600, 0.7, t, 0.3, 0.6 * vol, out, 130);
    k.tone('sine', 92, 28, t, 0.42, 0.6 * vol, out);
    for (let i = 0; i < 5; i++) k.burst('bandpass', 1700 + Math.random() * 900, 5, t + 0.03 + i * 0.045, 0.04, 0.26 * vol, out);
  };
