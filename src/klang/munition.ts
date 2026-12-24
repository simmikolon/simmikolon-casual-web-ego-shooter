// Wie Munition klingt: aufheben, zu Boden fallen. Die Bausteine leiht audio.ts.
import type { Kit } from '../audio';

/** Aufgehoben: ein Griff, Messing klimpert – je mehr, desto länger –, und es rastet in der Tasche ein */
export function take(k: Kit, size: 0 | 1 | 2): void {
  const { t, out } = k;
  k.burst('bandpass', 1500, 1.4, t, 0.05, 0.22, out, 900);
  const n = 3 + size * 2;
  for (let i = 0; i < n; i++) {
    const at = t + 0.02 + i * 0.032,
      f = 2700 * [1, 1.19, 0.94, 1.33, 1.12, 1.5, 1.26][i];
    k.tone('sine', f, f * 0.98, at, 0.09, 0.06, out, 0.001);
    k.tone('triangle', f * 0.5, f * 0.49, at, 0.03, 0.045, out, 0.001);
  }
  const end = t + 0.04 + n * 0.032;
  k.burst('bandpass', 2300, 2.2, end, 0.035, 0.34, out, 1100);
  k.tone('square', 260, 150, end, 0.035, 0.1, out);
}

/** Zu Boden gefallen: Patronen klimpern, ein Magazin schlägt auf, eine Schachtel plumpst dumpf hin */
export function land(k: Kit, size: 0 | 1 | 2, vol: number): void {
  const { t, out } = k;
  if (size === 2) {
    k.burst('lowpass', 700, 0.8, t, 0.08, 0.4 * vol, out, 240);
    k.tone('sine', 130, 70, t, 0.08, 0.22 * vol, out);
  } else if (size === 1) {
    k.burst('bandpass', 1500, 2.4, t, 0.05, 0.3 * vol, out, 800);
    k.tone('triangle', 520, 380, t, 0.06, 0.12 * vol, out);
  }
  for (let i = 0; i < 3; i++) {
    const f = 3100 * (1 + 0.17 * i);
    k.tone('sine', f, f * 0.985, t + 0.01 + i * 0.05, 0.1, 0.05 * vol, out, 0.001);
  }
}
