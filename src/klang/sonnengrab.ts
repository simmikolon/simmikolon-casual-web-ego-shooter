// Wie das Sonnengrab klingt: ein Kreis schleudert einen davon, die Leere verschlingt die Brut und speit den Spieler wieder aus, und das
// Schwarze Loch holt Atem.
import type { Kit } from '../audio';

/** Ein Wurfkreis: ein Schlag von unten, dann pfeift die Luft */
export const wurf =
  (vol: number) =>
  ({ t, out, tone, burst }: Kit): void => {
    tone('sine', 62, 210, t, 0.34, 0.5 * vol, out);
    tone('triangle', 330, 1180, t, 0.42, 0.14 * vol, out);
    tone('triangle', 495, 1770, t + 0.03, 0.42, 0.08 * vol, out);
    burst('lowpass', 900, 0.8, t, 0.16, 0.5 * vol, out, 120);
    burst('bandpass', 700, 0.7, t + 0.05, 0.75, 0.3 * vol, out, 2400);
  };

/** ... und der Aufschlag drüben */
export const landung =
  () =>
  ({ t, out, tone, burst }: Kit): void => {
    tone('sine', 120, 38, t, 0.3, 0.45, out);
    burst('lowpass', 700, 0.9, t, 0.22, 0.4, out, 90);
    for (let i = 0; i < 4; i++) burst('highpass', 2400 + 900 * i, 1.6, t + 0.03 + i * 0.045, 0.03, 0.1, out);
  };

/** Einer von der Brut stürzt: sein Schrei wird tiefer und leiser. vol = so nah, h = so groß ist er */
export const sturz =
  (vol: number, h: number) =>
  ({ t, out, tone, burst }: Kit): void => {
    const f = 760 / (0.5 + h);
    tone('sawtooth', f, f * 0.22, t, 1.1, 0.13 * vol, out, 0.05);
    tone('sawtooth', f * 1.52, f * 0.31, t + 0.02, 1, 0.07 * vol, out, 0.05);
    burst('bandpass', f * 2.4, 2.5, t, 0.9, 0.2 * vol, out, f * 0.5);
  };

/** Die Leere speit den Spieler aus: rückwärts gesogene Luft, dann ein Schlag */
export const wiederkehr =
  () =>
  ({ t, out, tone, burst }: Kit): void => {
    tone('sine', 420, 52, t, 0.7, 0.5, out);
    tone('triangle', 880, 1320, t + 0.04, 0.9, 0.08, out);
    tone('triangle', 1108, 1662, t + 0.09, 0.9, 0.06, out);
    burst('bandpass', 2600, 0.8, t, 0.5, 0.4, out, 240);
  };

/** Das Loch holt Atem, `secs` Sekunden lang: ein Grollen steigt, darüber ein Chor aus dem Nichts */
export const sogRuf =
  (secs: number) =>
  ({ t, out, tone, burst }: Kit): void => {
    tone('sine', 31, 58, t, secs, 0.5, out, secs * 0.8);
    tone('sawtooth', 62, 93, t, secs, 0.09, out, secs * 0.8);
    for (const [i, f] of [220, 261.6, 311.1, 370].entries()) tone('sine', f * 0.98, f * 1.06, t + i * 0.12, secs - i * 0.12, 0.05, out, secs * 0.75);
    burst('lowpass', 90, 0.7, t, secs, 0.5, out, 520);
  };

/** ... und zieht: ein Orkan, der in ein Loch stürzt */
export const sogZug =
  (secs: number) =>
  ({ t, out, tone, burst }: Kit): void => {
    tone('sine', 74, 24, t, 1.1, 0.6, out);
    tone('sine', 36, 29, t, secs, 0.5, out, 0.3);
    tone('sawtooth', 55, 41, t, secs, 0.1, out, 0.3);
    burst('bandpass', 480, 0.6, t, secs, 0.55, out, 260);
    burst('bandpass', 1500, 1.4, t + 0.1, secs * 0.95, 0.2, out, 620);
    // Böen, die pfeifen
    for (let i = 0; i < 4; i++) burst('bandpass', 1900 + 500 * (i % 2), 6, t + 0.4 + i * secs * 0.21, secs * 0.24, 0.18, out, 950);
  };
