// Was ein Deathmatch von sich hören lässt: ein Kill, der eigene Tod, der Gong zu Beginn und am Ende, die letzten Sekunden.
import type { Kit } from '../audio';

/** Erwischt: zwei harte Schläge auf Eisen, dahinter ein tiefer Stoß – höher mit jedem weiteren in Folge */
export const erwischt =
  (serie: number) =>
  ({ t, out, tone, burst }: Kit): void => {
    const p = 1 + Math.min(serie, 7) * 0.07;
    tone('sine', 150, 52, t, 0.2, 0.34, out);
    burst('bandpass', 2400 * p, 5, t, 0.05, 0.22, out);
    for (const [f, a] of [[660, 0.11], [1324, 0.06], [2010, 0.03]]) {
      tone('triangle', f * p, f * p * 0.985, t + 0.02, 0.24, a, out);
      tone('triangle', f * p * 1.5, f * p * 1.48, t + 0.1, 0.34, a * 0.8, out);
    }
  };

/** Der Gong: Es geht los – oder es ist aus (tiefer, und er hallt länger) */
export const gong =
  (ende: boolean) =>
  ({ t, out, tone, burst }: Kit): void => {
    const f = ende ? 74 : 110,
      l = ende ? 3 : 1.6;
    burst('lowpass', 900, 0.8, t, 0.07, 0.4, out, 200);
    for (const [m, a, d] of [[1, 0.34, 1], [2.02, 0.17, 0.8], [2.74, 0.12, 0.6], [4.1, 0.07, 0.4], [5.43, 0.045, 0.3]]) tone('sine', f * m, f * m * 0.995, t, l * d, a, out, 0.004);
  };

/** Die letzten Sekunden: ein Schlag auf den Amboss */
export const tickt =
  (letzte: boolean) =>
  ({ t, out, tone, burst }: Kit): void => {
    burst('bandpass', 3200, 6, t, 0.03, 0.16, out);
    tone('square', letzte ? 880 : 590, letzte ? 870 : 584, t, 0.09, 0.07, out);
  };

/** Die Führung wechselt: hinauf oder hinab */
export const fuehrt =
  (ich: boolean) =>
  ({ t, out, tone }: Kit): void => {
    (ich ? [196, 294, 392] : [392, 294, 185]).forEach((f, i) => tone('sawtooth', f, f * 0.99, t + i * 0.09, 0.24, 0.07, out, 0.008));
  };

/** An einem Platz liegt wieder etwas */
export const fundLiegt =
  (vol: number, gross: boolean) =>
  ({ t, out, tone, burst }: Kit): void => {
    tone('sine', gross ? 220 : 330, gross ? 660 : 520, t, 0.22, 0.13 * vol, out, 0.02);
    burst('bandpass', 2600, 5, t + 0.05, 0.1, 0.07 * vol, out, 4200);
  };
