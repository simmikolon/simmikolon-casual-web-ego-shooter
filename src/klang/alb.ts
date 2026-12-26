// Wie der Alb klingt: Er hat einem Schläfer den Wecker gestohlen, und der tickt – wer hinhört, hört ihn kommen. Schlägt er den Mantel um sich,
// rauscht Stoff, und ein paar Sterne klirren. Fällt er, klingelt der Wecker: der Traum ist aus. Und wer ihn mitten im Aufrichten fällt, hört
// zuletzt noch sein Gebiss auf dem Boden klappern.
// Das Atmen und das Fauchen stehen in audio.ts (albBreath, albHiss). Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Der Wecker: tick – und beim nächsten Mal tack */
export const tick =
  (vol: number, tock: boolean) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', tock ? 2300 : 3100, 9, t, 0.018, 0.2 * vol, out);
    k.tone('square', tock ? 720 : 960, tock ? 560 : 760, t, 0.014, 0.022 * vol, out);
  };

/** Er zieht sich die Nacht über den Kopf: ein Rauschen, das hinter ihm zufällt, und ein paar Sterne klirren */
export const enfold =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 420, 1.1, t, 0.3, 0.34 * vol, out, 1900);
    k.burst('lowpass', 1500, 0.8, t + 0.24, 0.32, 0.3 * vol, out, 140);
    for (let i = 0; i < 5; i++) {
      const f = [2093, 2637, 3136, 3951, 4699][i] * (0.99 + 0.02 * Math.random());
      k.tone('sine', f, f, t + 0.12 + i * 0.05, 0.26, 0.026 * vol, out);
    }
  };

/** Der Mantel fliegt auf */
export const unfold =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 1700, 1.2, t + 0.1, 0.24, 0.3 * vol, out, 380);
    k.burst('lowpass', 520, 1, t + 0.3, 0.1, 0.4 * vol, out, 110);
  };

/** ... und schlägt über einem zusammen */
export const clasp =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 380, 1.2, t, 0.1, 0.36 * vol, out, 1500);
    k.burst('lowpass', 900, 0.9, t + 0.07, 0.16, 0.6 * vol, out, 90);
    k.tone('sine', 120, 46, t + 0.07, 0.16, 0.3 * vol, out);
  };

/** Er wetzt sich die Krallen hinter dem Rücken: fünf Messer aneinander */
export const knives =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < 5; i++) {
      const f = 3300 + 420 * i;
      k.burst('bandpass', f, 14, t + 0.12 + i * 0.045, 0.05, 0.22 * vol, out, f * 1.3);
      k.tone('sine', f * 0.8, f * 0.82, t + 0.12 + i * 0.045, 0.09, 0.02 * vol, out);
    }
  };

/** Es klingelt: zwei Glocken und der Hammer dazwischen, bis die Feder abgelaufen ist */
export const alarm =
  (vol: number, long = 1) =>
  (k: Kit): void => {
    const { t, out } = k;
    const n = Math.floor(long * 24);
    for (let i = 0; i < n; i++) {
      // (gegen Ende wird der Hammer müde)
      const at = t + (i / 24) * (1 + 0.5 * (i / n) * (i / n)),
        s = (1 - 0.5 * (i / n)) * vol;
      const f = i & 1 ? 2490 : 2217;
      k.tone('triangle', f, f * 0.995, at, 0.09, 0.075 * s, out);
      k.tone('sine', f * 2.76, f * 2.75, at, 0.05, 0.028 * s, out);
      k.burst('bandpass', 4200, 6, at, 0.012, 0.11 * s, out);
    }
  };

/** Der Wecker schlägt auf, hüpft und steht: ein letztes Ping */
export const clunk =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (const [i, d] of [0, 0.11, 0.18].entries()) {
      k.burst('bandpass', 1500 - i * 200, 4, t + d, 0.035, (0.42 - 0.12 * i) * vol, out, 600);
      k.tone('triangle', 2217, 2200, t + d, 0.16, (0.07 - 0.018 * i) * vol, out);
    }
    k.tone('sine', 3322, 3300, t + 0.24, 0.5, 0.035 * vol, out);
  };

/** Die Mütze fliegt davon – und darunter schlagen sie alle auf einmal die Augen auf */
export const wideAwake =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 700, 2, t, 0.1, 0.5 * vol, out, 2600);
    for (let i = 0; i < 9; i++) k.burst('bandpass', 1500 + 260 * i, 12, t + 0.14 + i * 0.034, 0.022, 0.24 * vol, out, 900);
    k.tone('sawtooth', 380, 1240, t + 0.16, 0.42, 0.075 * vol, out, 0.05);
    k.tone('sawtooth', 403, 1290, t + 0.16, 0.42, 0.05 * vol, out, 0.05);
    k.burst('highpass', 3000, 0.9, t + 0.2, 0.44, 0.16 * vol, out, 6200);
  };

/** Er wird müde: ein Gähnen, das in ein Seufzen fällt */
export const yawn =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sawtooth', 210, 330, t, 0.36, 0.06 * vol, out, 0.14);
    k.tone('sawtooth', 330, 98, t + 0.34, 0.72, 0.075 * vol, out, 0.03);
    k.burst('bandpass', 620, 2.4, t, 0.38, 0.14 * vol, out, 1250);
    k.burst('bandpass', 1250, 2, t + 0.36, 0.8, 0.17 * vol, out, 320);
  };

/** Er fällt in seinen eigenen Mantel, und der ist tief */
export const plummet =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sawtooth', 640, 92, t + 0.2, 1.15, 0.085 * vol, out, 0.04);
    k.tone('sine', 655, 88, t + 0.24, 1.25, 0.07 * vol, out, 0.04);
    k.burst('bandpass', 2600, 1.4, t + 0.2, 1.1, 0.16 * vol, out, 260);
  };

/** Er löst sich auf wie ein Traum am Morgen */
export const evaporate =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('highpass', 1200, 0.7, t, 0.66, 0.2 * vol, out, 8200);
    for (let i = 0; i < 7; i++) {
      const f = 880 * Math.pow(1.19, i);
      k.tone('sine', f, f * 1.12, t + i * 0.07, 0.24, 0.035 * vol, out, 0.02);
    }
  };

/** ... und das Gebiss, das eben noch in der Luft hing, fällt klappernd herunter */
export const dentures =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    let at = 0;
    for (let i = 0; i < 8; i++) {
      const f = (i & 1 ? 1900 : 2500) * (0.94 + 0.12 * Math.random());
      k.burst('bandpass', f, 9, t + at, 0.024, (0.44 - 0.045 * i) * vol, out, f * 0.7);
      k.tone('square', f * 0.24, f * 0.2, t + at, 0.02, (0.05 - 0.005 * i) * vol, out);
      at += 0.1 - 0.009 * i;
    }
  };

/** Leerer Stoff sackt zusammen */
export const slump =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 1100, 0.8, t, 0.34, 0.4 * vol, out, 130);
    k.burst('bandpass', 900, 1, t + 0.05, 0.26, 0.12 * vol, out, 300);
  };
