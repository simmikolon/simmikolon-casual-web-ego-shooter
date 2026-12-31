// Wie die Glocken im Mahlstrom klingen: tief, mit langem Nachhall, als schlügen sie unter Wasser. Die Bausteine leiht audio.ts.
import type { Kit } from '../audio';

const midi = (n: number): number => 440 * Math.pow(2, (n - 69) / 12);
/** Die Teiltöne einer Glocke liegen nicht auf der Obertonreihe: Verhältnis, Dauer, Stärke */
const TEILE = [[0.5, 1, 0.62], [1, 0.8, 0.8], [1.19, 0.62, 0.5], [1.5, 0.45, 0.3], [2, 0.36, 0.34], [2.51, 0.24, 0.16], [2.74, 0.2, 0.2], [4.07, 0.1, 0.12]];

/** Der Schlag. vol 0..1: so nah; ton = um so viele Halbtöne höher */
export const schlag =
  (vol: number, ton: number) =>
  ({ t, out, tone, burst }: Kit): void => {
    const f = midi(45 + ton);
    // der Klöppel trifft, der Boden bebt
    burst('bandpass', 1900, 1.6, t, 0.06, 0.5 * vol, out, 700);
    tone('sine', 96, 34, t, 0.6, 0.55 * vol, out);
    burst('lowpass', 420, 0.8, t, 0.5, 0.4 * vol, out, 60);
    for (const [q, d, p] of TEILE) {
      tone('sine', f * q, f * q * 0.994, t, 4.2 * d, 0.32 * p * vol, out, 0.004);
      // eine zweite, einen Hauch daneben: sie schwebt
      tone('sine', f * q * 1.004, f * q, t + 0.02, 3.4 * d, 0.15 * p * vol, out, 0.03);
    }
    // ... und der Schall läuft davon
    burst('bandpass', 900, 0.7, t + 0.05, 0.8, 0.2 * vol, out, 190);
  };

/** Getroffen, aber sie schlägt nicht: ein kurzes Klirren – stumm = sie ist noch müde */
export const klirr =
  (vol: number, stumm: boolean) =>
  ({ t, out, tone, burst }: Kit): void => {
    const f = midi(57);
    burst('bandpass', 3000, 3, t, 0.03, 0.22 * vol, out, 1800);
    for (const [q, d, p] of TEILE.slice(1, 6)) tone('sine', f * q, f * q * 0.99, t, (stumm ? 0.16 : 0.9) * d, 0.09 * p * vol, out, 0.003);
  };

/** Sie klingt wieder: ein leiser, heller Anschlag */
export const anschlag =
  (vol: number) =>
  ({ t, out, tone }: Kit): void => {
    const f = midi(69);
    for (const [q, d, p] of TEILE.slice(1, 5)) tone('sine', f * q, f * q, t, 1.1 * d, 0.1 * p * vol, out, 0.03);
  };

/** Der Abt greift nach den Seilen, `secs` Sekunden lang: Taue ächzen, ein Chor schwillt an */
export const gelaeut =
  (secs: number) =>
  ({ t, out, tone, burst }: Kit): void => {
    for (const [i, n] of [45, 46, 52, 57].entries()) tone('sawtooth', midi(n) * 0.98, midi(n), t + i * 0.08, secs - i * 0.08, 0.035, out, secs * 0.8);
    tone('sine', 41, 73, t, secs, 0.3, out, secs * 0.85);
    burst('lowpass', 160, 0.8, t, secs, 0.32, out, 700);
    for (let i = 0; i < 9; i++) burst('bandpass', 520 + 60 * i, 9, t + (secs * i) / 9 + 0.05 * Math.random(), 0.08, 0.13, out, 760 + 70 * i);
  };
