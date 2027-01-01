// Wie ein Söldner klingt, der nicht man selbst ist: Stiefel auf Stein und das Eisen an seinem Leib, Glas, das springt, ein Brüllen durch den
// Maulkorb. Seine Waffen klingen wie die eigenen (arsenal.ts), nur so weit weg, wie er steht. Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';
import type { WaffenId } from '../game/data/arsenal';
import { knall, schwung } from './arsenal';

/** Derselbe Klang, nur leiser – und von weitem bleibt vor allem der Bauch davon übrig */
const fern = (k: Kit, vol: number): Kit => ({
  t: k.t,
  out: k.out,
  tone: (type, f0, f1, t, dur, peak, out, attack) => k.tone(type, f0, f1, t, dur, peak * vol, out, attack),
  burst: (filter, freq, q, t, dur, peak, out, end) => k.burst(filter, freq, q, t, dur, peak * (filter === 'highpass' ? vol * vol : vol), out, end),
});

/** Ein Schuss aus seiner Waffe */
export const schuss =
  (vol: number, was: Exclude<WaffenId, 'machete'>) =>
  (k: Kit): void =>
    knall(fern(k, vol), was, 1);

/** Ein Hieb mit seiner Machete, schwer = von oben */
export const hieb =
  (vol: number, schwer: boolean) =>
  (k: Kit): void =>
    schwung(fern(k, vol), schwer ? 2 : 0);

/** Ein Schritt: der Absatz, und bei jedem zweiten klirrt, was er am Harnisch trägt */
export const stiefel =
  (vol: number, beat: boolean) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', beat ? 104 : 90, 46, t, 0.08, 0.15 * vol, out);
    k.burst('lowpass', 900, 1.3, t, 0.05, 0.13 * vol, out, 300);
    if (beat) k.burst('bandpass', 3300 + 900 * Math.random(), 9, t + 0.025, 0.05, 0.045 * vol, out);
  };

/** Der Schub: Leder reißt an der Luft, die Hacken schleifen */
export const schub =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 620, 1.1, t, 0.22, 0.5 * vol, out, 2100);
    k.burst('highpass', 2600, 1, t + 0.14, 0.12, 0.2 * vol, out, 5200);
  };

/** Das Glas vor seinen Augen springt, der Maulkorb reißt ab */
export const springt =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('highpass', 3400, 0.9, t, 0.08, 0.5 * vol, out, 8200);
    for (let i = 0; i < 5; i++) {
      const f = 2300 + 2600 * Math.random();
      k.tone('triangle', f, f * 0.97, t + 0.02 + 0.16 * Math.random(), 0.09, 0.09 * vol, out, 0.001);
    }
    k.tone('square', 420, 260, t + 0.03, 0.05, 0.12 * vol, out, 0.001);
  };

/** Getroffen: ein Grunzen durch Eisen */
export const grunzt =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const f = 120 + 50 * Math.random();
    k.tone('sawtooth', f * 1.5, f * 0.8, t, 0.11, 0.16 * vol, out, 0.01);
    k.burst('bandpass', 760, 2.4, t, 0.1, 0.2 * vol, out, 420);
  };

/** Er fällt: ein Schrei, der im Maulkorb hängen bleibt (ohne Kopf gurgelt es nur noch) */
export const schreit =
  (vol: number, ohneKopf = false) =>
  (k: Kit): void => {
    const { t, out } = k;
    const f = 190 + 60 * Math.random();
    if (!ohneKopf) {
      k.tone('sawtooth', f * 1.35, f * 0.45, t, 0.42, 0.2 * vol, out, 0.02);
      k.tone('square', f * 2.02, f * 0.7, t + 0.01, 0.34, 0.05 * vol, out, 0.02);
      k.burst('bandpass', 1150, 2.2, t, 0.34, 0.26 * vol, out, 380);
      return;
    }
    for (let i = 0; i < 4; i++) k.burst('bandpass', 420 + 260 * Math.random(), 4, t + 0.07 * i, 0.06, 0.32 * vol, out, 240);
  };

/** Er hat einen erwischt und brüllt */
export const jubelt =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const f = 128 + 24 * Math.random();
    k.tone('sawtooth', f, f * 1.5, t, 0.5, 0.18 * vol, out, 0.06);
    k.tone('sawtooth', f * 1.5, f * 0.9, t + 0.42, 0.3, 0.14 * vol, out, 0.02);
    k.burst('bandpass', 900, 1.8, t, 0.7, 0.24 * vol, out, 600);
  };

/** Er schlägt hin, und alles Eisen mit ihm; zuletzt klappert die Waffe */
export const schlaegtHin =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', 88, 34, t, 0.2, 0.5 * vol, out);
    k.burst('lowpass', 620, 0.8, t, 0.16, 0.42 * vol, out, 140);
    for (const [d, f] of [
      [0.01, 1500],
      [0.07, 2100],
      [0.19, 1250],
      [0.24, 1800],
    ]) {
      k.burst('bandpass', f, 6, t + d, 0.05, 0.26 * vol, out);
      k.tone('triangle', f * 0.42, f * 0.4, t + d, 0.09, 0.07 * vol, out, 0.001);
    }
  };

/** Die Kappe mit den Lampen scheppert über den Stein */
export const scheppert =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < 4; i++) {
      k.burst('bandpass', 2300 - 260 * i, 7, t + 0.09 * i, 0.04, (0.26 - 0.05 * i) * vol, out);
      k.tone('triangle', 940 - 90 * i, 880 - 90 * i, t + 0.09 * i, 0.1, (0.1 - 0.02 * i) * vol, out, 0.001);
    }
  };

/** Ein neuer tritt an: Luft stürzt zusammen, etwas schließt sich */
export const trittAn =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', 60, 420, t, 0.3, 0.3 * vol, out, 0.12);
    k.burst('bandpass', 400, 1.6, t, 0.3, 0.28 * vol, out, 3200);
    k.tone('sine', 210, 48, t + 0.3, 0.24, 0.45 * vol, out);
  };
