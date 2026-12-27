// Wie der Gnadenstoß klingt: einer beginnt zu taumeln (ein Schlag, unter dem ein heller Ton aufgeht), und der Schub zerreißt ihn.
import type { Kit } from '../audio';

/** Er taumelt. big: ein Großer, eine Quarte tiefer */
export const reel =
  (vol: number, big: boolean) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = big ? 0.75 : 1;
    k.tone('sine', 150 * p, 62 * p, t, 0.24, 0.4 * vol, out);
    // zwei Töne, die gegeneinander schweben: so hört man ihn auch im Getümmel heraus
    k.tone('triangle', 494 * p, 740 * p, t + 0.02, 0.34, 0.11 * vol, out, 0.03);
    k.tone('triangle', 501 * p, 752 * p, t + 0.02, 0.4, 0.09 * vol, out, 0.03);
    k.tone('sine', 1480 * p, 1480 * p, t + 0.16, 0.3, 0.05 * vol, out, 0.02);
  };

/** Es zerreißt ihn: nass, schwer, und darüber geht es hinauf */
export const reap =
  (big: boolean) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = big ? 0.78 : 1;
    k.tone('sine', 190 * p, 34, t, big ? 0.42 : 0.3, 0.7, out);
    k.burst('lowpass', 2400 * p, 0.8, t, big ? 0.34 : 0.24, 0.6, out, 160);
    k.burst('bandpass', 1500 * p, 1.2, t + 0.03, 0.16, 0.34, out, 420);
    for (const [i, f] of [392, 587, 784].entries()) k.tone('triangle', f, f, t + 0.07 + i * 0.055, 0.2, 0.12 - i * 0.02, out, 0.006);
  };
