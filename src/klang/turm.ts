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

/** Ein Ventil ist getroffen: es pfeift, immer höher */
export function zischt({ t, out, tone, burst }: Kit, vol: number): void {
  burst('highpass', 2400, 0.8, t, 0.4, 0.34 * vol, out, 7000);
  tone('sine', 900, 2600, t, 0.34, 0.07 * vol, out);
}

/** Der Lautsprecher: es knackt, er spricht (so viele Zeichen) – tief, blechern, ohne Worte –, es knackt */
export function funkt({ t, out, tone, burst }: Kit, zeichen: number): void {
  const knack = (s: number): void => {
    burst('highpass', 1800, 0.7, s, 0.05, 0.2, out);
    burst('bandpass', 1500, 1, s + 0.03, 0.22, 0.05, out);
  };
  knack(t);
  const silben = Math.min(26, Math.round(zeichen / 3.4));
  let s = t + 0.28;
  for (let i = 0; i < silben; i++) {
    const d = 0.07 + Math.random() * 0.08,
      // (am Ende des Satzes sinkt die Stimme)
      f = (96 + Math.random() * 26) * (1 - 0.22 * (i / silben));
    tone('sawtooth', f, f * 0.9, s, d, 0.05, out, 0.012);
    burst('bandpass', 620 + Math.random() * 1300, 5, s, d * 1.1, 0.17, out, 500 + Math.random() * 1100);
    if (Math.random() < 0.3) burst('highpass', 3200, 0.8, s + d, 0.04, 0.05, out);
    s += d + 0.018 + (Math.random() < 0.16 ? 0.2 : 0);
  }
  knack(s + 0.08);
}
