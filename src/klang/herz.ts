// Der eigene Herzschlag, wenn kaum noch Leben da ist (game/feel.ts): zwei dumpfe Schläge, leise genug, dass alles andere
// darüber zu hören bleibt.
import type { Kit } from '../audio';

/** Ein Schlag und sein Nachschlag. k (0..1): wie knapp es steht – desto lauter, und desto dichter folgt der zweite */
export const herz =
  (k: number) =>
  (kit: Kit): void => {
    const { t, out } = kit;
    const v = 0.16 + 0.16 * k,
      gap = 0.26 - 0.1 * k;
    kit.tone('sine', 68, 40, t, 0.13, v, out);
    kit.tone('triangle', 96, 52, t, 0.05, v * 0.25, out);
    kit.tone('sine', 58, 36, t + gap, 0.15, v * 0.7, out);
  };
