// Wie der Wiedergänger klingt: Man hört ihn, bevor man ihn sieht, denn er schleift sein Schwert hinter sich her. Holt er aus, knarrt
// die Rüstung; sein Schild trifft dumpf wie eine Kellertür. Fällt er endgültig, scheppert es, und das Licht geht mit einem Seufzer aus.
// Dass er zerfällt und wieder aufsteht, klingt in audio.ts (bones, arise). Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Die Schwertspitze schleift über den Stein */
export const drag =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.9 + Math.random() * 0.25;
    k.burst('bandpass', 2700 * p, 7, t, 0.2, 0.2 * vol, out, 3900 * p);
    k.burst('bandpass', 5200 * p, 11, t + 0.03, 0.12, 0.09 * vol, out, 4300 * p);
    k.tone('sawtooth', 1240 * p, 1480 * p, t, 0.16, 0.012 * vol, out, 0.02);
  };

/** Rost in den Gelenken: er holt aus */
export const grate =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.85 + Math.random() * 0.3;
    for (let i = 0; i < 4; i++) k.tone('sawtooth', (210 + i * 46) * p, (250 + i * 60) * p, t + i * 0.045, 0.05, 0.05 * vol, out, 0.006);
    k.burst('bandpass', 1500 * p, 5, t, 0.2, 0.14 * vol, out, 2300 * p);
  };

/** Der Schild kracht ihm entgegen, und die Pfeile darin klappern */
export const bash =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 900, 0.9, t, 0.12, 0.5 * vol, out, 180);
    k.tone('triangle', 190, 70, t, 0.14, 0.34 * vol, out);
    k.tone('triangle', 1320, 1260, t + 0.01, 0.12, 0.06 * vol, out);
    for (let i = 0; i < 3; i++) k.burst('bandpass', 1900 + i * 260, 6, t + 0.05 + i * 0.04, 0.02, 0.14 * vol, out);
  };

/** Der eigene Kopf, am Helmbusch geschwungen: ein hohler Topf, in dem die Zähne klappern */
export const toll =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (const [i, f] of [392, 655, 1010].entries()) k.tone('triangle', f, f * 0.97, t + i * 0.004, 0.3 - i * 0.07, (0.16 - i * 0.04) * vol, out);
    k.burst('bandpass', 1700, 3, t, 0.04, 0.34 * vol, out, 800);
    for (let i = 0; i < 4; i++) k.burst('bandpass', 2700 + Math.random() * 500, 8, t + 0.07 + i * 0.035, 0.014, 0.14 * vol, out);
  };

/** Blech auf Stein: er schlägt hin, der Helm rollt davon, der Harnisch bleibt liegen */
export const clank =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.9 + Math.random() * 0.2;
    k.burst('lowpass', 1300, 0.8, t, 0.12, 0.34 * vol, out, 240);
    for (const [i, d] of [0, 0.05, 0.13, 0.19].entries()) {
      k.tone('triangle', (520 + i * 290) * p, (490 + i * 280) * p, t + d, 0.13 - i * 0.02, (0.15 - i * 0.028) * vol, out);
      k.burst('bandpass', (2400 + i * 420) * p, 4, t + d, 0.028, (0.26 - i * 0.05) * vol, out);
    }
  };

/** Das Leichenlicht geht aus: ein langer Atemzug, der nicht wiederkommt */
export const fade =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 1100, 1.6, t, 0.55, 0.16 * vol, out, 240);
    k.tone('sine', 660, 165, t, 0.6, 0.1 * vol, out, 0.03);
    k.tone('sine', 667, 172, t + 0.02, 0.6, 0.07 * vol, out, 0.03);
  };
