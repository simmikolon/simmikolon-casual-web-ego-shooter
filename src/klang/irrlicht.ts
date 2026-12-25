// Wie das Irrlicht klingt: Kurz bevor es zubeißt, klappern die Zähne. Fällt es, faucht die Flamme auf, und Knöchlein klickern übers
// Pflaster. Steht es am Ende wieder aufrecht da, hört man, wie die Kerze ausgeht. Sie kommen in Scharen: alles ist kurz und leise.
// Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Es reißt den Rachen auf: die Zähne schlagen aufeinander, immer schneller */
export const chatter =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.86 + Math.random() * 0.3;
    for (const [i, d] of [0, 0.075, 0.135, 0.185, 0.225].entries()) {
      k.burst('bandpass', 2300 * p, 7, t + d, 0.018, (0.3 + 0.03 * i) * vol, out, 1500 * p);
      k.tone('triangle', 900 * p, 560 * p, t + d, 0.022, 0.13 * vol, out);
    }
    k.burst('bandpass', 900 * p, 1.6, t, 0.26, 0.1 * vol, out, 2600 * p);
  };

/** Es ist unten: Knochen auf Stein, ein paar Wirbel klickern hinterher */
export const rattle =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.9 + Math.random() * 0.25;
    k.tone('triangle', 420 * p, 190 * p, t, 0.05, 0.34 * vol, out);
    k.burst('bandpass', 1500 * p, 3, t, 0.035, 0.32 * vol, out, 700);
    for (let i = 0; i < 5; i++) k.burst('bandpass', (1900 + Math.random() * 1600) * p, 9, t + 0.05 + i * 0.045 + Math.random() * 0.03, 0.02, (0.2 - i * 0.03) * vol, out);
  };

/** Die Kerze geht aus: ein Hauch, ein Zischeln vom Docht */
export const snuff =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 900, 0.8, t, 0.12, 0.2 * vol, out, 260);
    k.burst('highpass', 4200, 0.7, t + 0.06, 0.3, 0.06 * vol, out, 6500);
  };
