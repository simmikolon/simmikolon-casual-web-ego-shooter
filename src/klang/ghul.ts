// Wie der Ghul klingt: er faucht, wenn er ausholt, die Kiefer klappen, ein Arm reißt ab, und am Ende rasselt es aus ihm heraus.
// Es kommen viele auf einmal: alles hier ist kurz und eher leise. Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Er holt aus: ein heiseres Fauchen, das ansteigt – daran hört man ihn auch im Rücken */
export const hiss =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.85 + Math.random() * 0.3;
    k.burst('bandpass', 1100 * p, 1.8, t, 0.24, 0.3 * vol, out, 2500 * p);
    k.tone('sawtooth', 145 * p, 235 * p, t, 0.22, 0.07 * vol, out, 0.03);
  };

/** Die Kiefer schlagen zu: Knochen auf Knochen, dahinter ein nasser Rest */
export const snap =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 2300, 3.4, t + 0.05, 0.035, 0.55 * vol, out, 900);
    k.tone('triangle', 430, 150, t + 0.05, 0.05, 0.24 * vol, out);
    k.burst('lowpass', 900, 0.8, t + 0.07, 0.09, 0.2 * vol, out, 260);
  };

/** Ein Arm reißt ab */
export const rip =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < 4; i++) k.burst('bandpass', 900 + Math.random() * 1300, 2.6, t + i * 0.028, 0.04, 0.34 * vol, out, 420);
    k.burst('lowpass', 1200, 0.8, t + 0.1, 0.14, 0.3 * vol, out, 180);
  };

/** Er fällt: der letzte Atem rasselt durch den offenen Hals */
export const rattle =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.85 + Math.random() * 0.3;
    k.tone('sawtooth', 250 * p, 62 * p, t, 0.34, 0.12 * vol, out, 0.02);
    for (let i = 0; i < 5; i++) k.burst('bandpass', (820 - i * 95) * p, 3, t + 0.04 + i * 0.05, 0.045, (0.26 - i * 0.03) * vol, out);
  };
