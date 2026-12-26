// Wie der Schub klingt, wenn er trifft: ein dumpfer Schlag, der mit jedem weiteren Getroffenen höher wird, der Einschlag am
// Ende und das leise Klicken, wenn eine Ladung wieder da ist. Das Fauchen beim Losstoßen steht in audio.ts (dash).
import type { Kit } from '../audio';

/** Der n-te Rammstoß dieses Schubs (ab 1). heavy: auf Panzer und Masse klingt es tiefer und nach Blech */
export const ram =
  (n: number, vol: number, heavy: boolean) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = Math.pow(2, Math.min(n - 1, 9) / 7) * (0.97 + Math.random() * 0.06) * (heavy ? 0.72 : 1);
    // die Masse
    k.tone('sine', 175 * p, 44 * p, t, 0.17, 0.62 * vol, out);
    k.burst('lowpass', 1500 * p, 0.8, t, 0.09, 0.55 * vol, out, 220);
    // Knochen und Leder
    k.burst('bandpass', 2300 * p, 1.6, t + 0.004, 0.045, 0.3 * vol, out, 900);
    // der Ton, der mitzählt
    k.tone('triangle', 330 * p, 300 * p, t + 0.01, 0.11, 0.13 * vol, out);
    if (heavy) for (const [i, f] of [420, 655, 1130].entries()) k.tone('triangle', f, f * 0.97, t + i * 0.005, 0.24 - i * 0.05, (0.12 - i * 0.03) * vol, out);
  };

/** Der Einschlag nach n Getroffenen: erst ein Knall, dann sackt der Boden weg */
export const burstUp =
  (n: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const w = Math.min(1, 0.6 + n * 0.05);
    k.burst('highpass', 3000, 0.6, t, 0.03, 0.35 * w, out);
    k.burst('lowpass', 2600, 0.7, t, 0.5 + n * 0.03, 0.8 * w, out, 80);
    k.tone('sine', 150, 26, t, 0.55 + n * 0.03, 0.9 * w, out);
    k.tone('sawtooth', 90, 30, t, 0.22, 0.24 * w, out);
    // Schutt rieselt nach
    k.burst('bandpass', 1300, 0.9, t + 0.14, 0.4, 0.1 * w, out, 500);
  };

/** Die n-te Ladung ist wieder da */
export const ready =
  (n: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const f = 760 * Math.pow(1.335, n - 1);
    k.tone('triangle', f, f, t, 0.05, 0.05, out);
    k.tone('triangle', f * 1.5, f * 1.5, t + 0.035, 0.07, 0.045, out);
  };
