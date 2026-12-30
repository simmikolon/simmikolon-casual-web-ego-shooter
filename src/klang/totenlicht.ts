// Wie das Totenlicht klingt (mechanics/fanal.ts): Das Nebelhorn der Walstatt stöhnt wie ein Tier, das nicht sterben kann, die rostige Drehbühne der
// Lampe kreischt, wenn sie stehen bleibt – und wen der Strahl trifft, an dem knistert das Salz. Die Bausteine leiht audio.ts.
import type { Kit } from '../audio';

/** Das Nebelhorn: zwei Rohre, eine kleine Sekunde auseinander, das zweite sackt am Ende ab */
export const horn =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (const [f, d, v] of [[58, 0, 0.3], [61.5, 0.06, 0.22], [116, 0.02, 0.1], [174, 0.05, 0.05]]) {
      k.tone('sawtooth', f * 0.96, f, t + d, 0.5, v * 0.6 * vol, out, 0.3);
      k.tone('sawtooth', f, f * 0.985, t + d + 0.45, 1.5, v * vol, out, 0.1);
      k.tone('sawtooth', f * 0.985, f * 0.8, t + d + 1.9, 0.9, v * 0.7 * vol, out, 0.05);
    }
    k.burst('lowpass', 210, 1.4, t, 2.7, 0.3 * vol, out, 120);
    k.burst('bandpass', 900, 0.8, t + 0.1, 2.2, 0.05 * vol, out, 500);
  };

/** Die Lampe bleibt stehen, das Getriebe schreit */
export const halt = (k: Kit): void => {
  const { t, out } = k;
  for (let i = 0; i < 6; i++) {
    const p = 1 + Math.random() * 0.3;
    k.tone('sawtooth', 760 * p, 420 * p, t + i * 0.09, 0.14, 0.035, out, 0.03);
    k.burst('bandpass', 2300 * p, 7, t + i * 0.09, 0.12, 0.09, out, 1500);
  }
  k.tone('sine', 92, 44, t + 0.5, 0.5, 0.3, out);
};

/** Der Strahl trifft: Salz schießt aus der Haut */
export const salt =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('highpass', 5200, 0.8, t, 0.34, 0.16 * vol, out, 8200);
    for (let i = 0; i < 9; i++) k.burst('bandpass', 3000 + 3600 * Math.random(), 8, t + 0.03 + i * 0.034 * (1 + Math.random() * 0.4), 0.03, 0.15 * vol, out);
    k.tone('triangle', 1960, 2090, t, 0.4, 0.06 * vol, out, 0.02);
    k.tone('sine', 988, 940, t + 0.02, 0.5, 0.05 * vol, out, 0.04);
  };

/** Er streicht dicht vorüber: ein Atemzug kalter Luft */
export const pass =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 480, 1.4, t, 0.9, 0.13 * vol, out, 1500);
    k.tone('sine', 311, 277, t, 0.9, 0.035 * vol, out, 0.3);
  };
