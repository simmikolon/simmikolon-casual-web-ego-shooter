// Wie das Klageweib klingt: Man hört sie schluchzen, bevor man sie sieht – ein Aufziehen, zwei, drei kurze Stöße, und jedes Mal liegt der
// Ton ein wenig tiefer. Wirbelt sie herum, rauscht das Hemd. Reißt ihr der Schleier, bricht die Binde gleich mit, und von da an knackt vor
// jedem Schrei der Kiefer. Dass sie Luft holt und schreit, steht in audio.ts (inhale, wail). Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Ein Schluchzer: sie zieht die Luft ein, und es stößt sie */
export const sob =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.94 + Math.random() * 0.14;
    k.burst('bandpass', 1500 * p, 4, t, 0.16, 0.07 * vol, out, 2300 * p);
    for (let i = 0; i < 3; i++) {
      const at = t + 0.2 + i * 0.17;
      k.tone('triangle', (640 - i * 58) * p, (500 - i * 60) * p, at, 0.13, (0.075 - i * 0.014) * vol, out, 0.02);
      k.tone('sine', (1290 - i * 116) * p, (1010 - i * 120) * p, at, 0.11, 0.022 * vol, out, 0.02);
      k.burst('bandpass', 1900 * p, 5, at, 0.09, 0.035 * vol, out, 1200 * p);
    }
  };

/** Nasses Tuch dreht sich mit */
export const swirl =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 520, 1.6, t, 0.5, 0.2 * vol, out, 1500);
    k.burst('highpass', 3800, 0.8, t + 0.08, 0.32, 0.05 * vol, out, 5600);
  };

/** Der Schleier reißt, die Kinnbinde bricht – und ihr entfährt ein Laut */
export const unveil =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < 9; i++) k.burst('bandpass', 2600 + 260 * i + 500 * Math.random(), 3, t + i * 0.022, 0.03, 0.24 * vol, out);
    k.burst('highpass', 3000, 0.9, t, 0.22, 0.16 * vol, out, 6400);
    k.tone('square', 190, 90, t + 0.2, 0.05, 0.14 * vol, out);
    k.tone('triangle', 520, 1080, t + 0.2, 0.34, 0.1 * vol, out, 0.05);
    k.tone('sawtooth', 536, 1050, t + 0.22, 0.3, 0.02 * vol, out, 0.06);
  };

/** Ohne Binde: der Kiefer knackt aus dem Gelenk, sooft sie Luft holt */
export const unhinge =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (const [i, d] of [0.05, 0.11, 0.26].entries()) {
      k.burst('bandpass', 1700 - i * 340, 5, t + d, 0.03, 0.34 * vol, out, 900);
      k.tone('square', 170 - i * 26, 80, t + d, 0.03, 0.09 * vol, out);
    }
    k.burst('bandpass', 340, 3, t + 0.1, 0.5, 0.12 * vol, out, 720);
  };

/** Sie zerfließt: es tropft, rinnt, und dann ist da nur noch Wasser */
export const dissolve =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 900, 1.2, t, 1, 0.2 * vol, out, 260);
    for (let i = 0; i < 11; i++) {
      const at = t + 0.05 + i * 0.085 + Math.random() * 0.04,
        f = 760 + 900 * Math.random();
      k.tone('sine', f, f * 1.7, at, 0.06, (0.11 - i * 0.006) * vol, out, 0.004);
    }
    k.tone('sine', 620, 210, t, 1.1, 0.05 * vol, out, 0.2);
  };

/** Der eigene Schrei geht nach innen los: ein Sog, ein Schnalzen, Stille */
export const implode =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 260, 2, t, 0.52, 0.42 * vol, out, 3400);
    k.tone('sine', 150, 980, t, 0.52, 0.12 * vol, out, 0.3);
    k.tone('sine', 420, 60, t + 0.53, 0.12, 0.4 * vol, out);
    k.burst('lowpass', 1400, 1, t + 0.53, 0.05, 0.4 * vol, out, 300);
  };

/** ... und das Krüglein, das sie noch in der Hand hatte, fällt zu Boden, rollt und bleibt ganz */
export const phial =
  (vol: number) =>
  (k: Kit): void => {
    for (const [i, d] of [0, 0.13, 0.22, 0.28].entries()) {
      k.tone('sine', 2350 + i * 120, 2300 + i * 120, k.t + d, 0.12, (0.13 - i * 0.03) * vol, k.out, 0.002);
      k.tone('sine', 4120 + i * 90, 4080, k.t + d, 0.05, (0.06 - i * 0.012) * vol, k.out, 0.002);
    }
  };

/** Sie stirbt noch einmal: ein langer Ton, der fällt und keine Antwort bekommt */
export const lament =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.95 + Math.random() * 0.1;
    k.tone('triangle', 780 * p, 330 * p, t, 0.95, 0.1 * vol, out, 0.05);
    k.tone('sine', 806 * p, 322 * p, t + 0.03, 0.9, 0.07 * vol, out, 0.06);
    k.burst('bandpass', 1500 * p, 4, t + 0.1, 0.8, 0.06 * vol, out, 520);
  };

/** Leichter Leib in viel nassem Tuch schlägt auf */
export const drape =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 480, 1, t, 0.13, 0.4 * vol, out, 110);
    k.burst('bandpass', 1300, 0.9, t + 0.02, 0.24, 0.13 * vol, out, 480);
    k.tone('triangle', 120, 58, t, 0.1, 0.2 * vol, out);
  };
