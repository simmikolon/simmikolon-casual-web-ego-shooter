// Wie es klingt, wenn einer zerplatzt und das, was von ihm übrig ist, herunterkommt: ein nasser Schlag, Klatschen an den
// Wänden, ein Tropfen von der Decke. Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe. (Gewürfelt wird mit dem
// Zufall, den der Aufrufer mitgibt: die Partie soll davon nichts merken.)
import type { Kit } from '../audio';

type Dice = () => number;

/** Es reißt ihn auseinander: ein Schlag, darunter etwas Weiches, danach regnet es */
export const gush =
  (vol: number, dice: Dice) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.9 + dice() * 0.2;
    k.burst('lowpass', 900 * p, 1.2, t, 0.16, 0.42 * vol, out, 180);
    k.tone('sine', 130 * p, 46, t, 0.14, 0.32 * vol, out);
    for (let i = 0; i < 6; i++) k.burst('bandpass', (i % 2 ? 1300 : 480) * (0.8 + dice() * 0.5), i % 2 ? 6 : 2.4, t + 0.07 + i * 0.055 + dice() * 0.03, 0.04, (0.17 - i * 0.02) * vol, out);
  };

/** Ein Brocken klatscht auf Stein */
export const slap =
  (vol: number, dice: Dice) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.8 + dice() * 0.5;
    k.burst('lowpass', 1100 * p, 1.6, t, 0.06, 0.34 * vol, out, 240);
    k.tone('sine', 150 * p, 62, t, 0.07, 0.2 * vol, out);
    k.burst('bandpass', 1900 * p, 5, t + 0.025, 0.035, 0.12 * vol, out, 900);
  };

/** Ein Tropfen fällt in eine Lache */
export const plip =
  (vol: number, dice: Dice) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.8 + dice() * 0.6;
    k.tone('sine', 620 * p, 1180 * p, t, 0.035, 0.09 * vol, out);
    k.burst('bandpass', 1500 * p, 4, t, 0.02, 0.06 * vol, out);
  };
