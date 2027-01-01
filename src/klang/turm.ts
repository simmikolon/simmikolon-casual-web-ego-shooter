// Der Corvin Tower: Glas, das springt und zu Boden klirrt, und der Gong des Aufzugs.
import type { Kit } from '../audio';

/** Eine Scheibe zerspringt: der Knall, dann regnen die Scherben */
export function klirr({ t, out, tone, burst }: Kit, vol: number): void {
  burst('highpass', 3600, 0.6, t, 0.09, 0.5 * vol, out);
  burst('bandpass', 1700, 1.4, t, 0.06, 0.4 * vol, out);
  burst('highpass', 5600, 0.5, t + 0.05, 0.5, 0.16 * vol, out, 8800);
  for (let i = 0; i < 9; i++) {
    const s = t + 0.05 + Math.random() * 0.55,
      f = 2300 + Math.random() * 4200;
    tone('triangle', f, f * 0.94, s, 0.05 + Math.random() * 0.1, 0.07 * vol * (1 - (s - t)), out);
  }
}

/** Der Aufzug ist da */
export function gong({ t, out, tone }: Kit): void {
  for (const [d, f] of [[0, 880], [0.34, 698.5]] as const) {
    tone('sine', f, f, t + d, 0.9, 0.2, out);
    tone('sine', f * 2.01, f * 2.01, t + d, 0.4, 0.05, out);
  }
}
