// Wie die Konzernzentrale klingt (Modus Überfall): das Haus riegelt ab, ein Terminal gibt seine Daten her, der Reaktor stirbt.
// Alles sauber, künstlich, ein wenig zu freundlich – bis auf den Schluss. Die Bausteine leiht audio.ts.
import type { Kit } from '../audio';

/** Abriegelung: die Schotten schlagen zu, darüber die Zweitonsirene des Hauses */
export function lockdown(k: Kit): void {
  const { t, out } = k;
  k.burst('lowpass', 320, 1, t, 0.3, 0.8, out, 60);
  k.burst('bandpass', 900, 2, t + 0.05, 0.14, 0.4, out, 240);
  k.tone('sine', 70, 34, t, 0.5, 0.5, out);
  for (let i = 0; i < 3; i++) {
    const at = t + 0.28 + i * 0.5;
    k.tone('square', 622, 622, at, 0.2, 0.05, out, 0.01);
    k.tone('square', 466, 466, at + 0.22, 0.2, 0.05, out, 0.01);
    k.tone('sine', 311, 311, at, 0.42, 0.07, out, 0.02);
  }
}

/** Der Gong vor einer Durchsage: drei Töne, freundlich wie im Kaufhaus */
export function gong(k: Kit): void {
  const { t, out } = k;
  [783.99, 659.25, 523.25].forEach((f, i) => {
    k.tone('sine', f, f, t + i * 0.24, 0.8, 0.13, out, 0.004);
    k.tone('triangle', f * 2, f * 2, t + i * 0.24, 0.3, 0.035, out, 0.002);
  });
}

/** Daten fließen: ein kurzes Zirpen, mit jedem Schritt etwas höher */
export const bits =
  (step: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const f = 880 * 2 ** (step / 12);
    k.tone('square', f, f, t, 0.03, 0.045, out, 0.001);
    k.tone('square', f * 1.5, f * 1.5, t + 0.045, 0.03, 0.04, out, 0.001);
    k.burst('highpass', 5200, 1, t, 0.03, 0.05, out);
  };

/** Übertragen: ein heller Dreiklang aufwärts, ein Relais fällt */
export function granted(k: Kit): void {
  const { t, out } = k;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => k.tone('triangle', f, f, t + i * 0.07, 0.5, 0.13, out, 0.003));
  k.burst('lowpass', 700, 1.4, t + 0.34, 0.08, 0.5, out, 160);
}

/** Der Reaktor stirbt: die Turbinen laufen aus, ein Schlag durch das ganze Haus – und dann, was darin gefangen war */
export function meltdown(k: Kit): void {
  const { t, out } = k;
  k.tone('sawtooth', 220, 24, t, 2.4, 0.22, out, 0.02);
  k.tone('sine', 660, 40, t, 2.1, 0.12, out, 0.02);
  k.burst('bandpass', 1600, 0.8, t, 2.2, 0.16, out, 140);
  k.burst('lowpass', 420, 0.8, t + 1.5, 1.6, 1, out, 40);
  k.tone('sine', 62, 22, t + 1.5, 1.8, 0.7, out);
  for (let i = 0; i < 7; i++) {
    const f = [440, 523, 392, 587, 494, 659, 349][i];
    k.tone('sine', f * 0.97, f * (i & 1 ? 1.5 : 1.34), t + 1.9 + i * 0.33, 1.7, 0.055, out, 0.5);
  }
}
