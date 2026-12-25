// Wie der Feuerteufel klingt: Alles an ihm ist trocken und knistert. Hat er geworfen, kichert er; bricht ihm der Pfahl, splittert es; und geht er
// aus, zischt es erst, dann klappert die Kohle. Das Fauchen beim Ausholen und der Feuerball selbst stehen in audio.ts: die hatte er schon
// immer. Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Er kichert: vier heisere Stöße, jeder etwas tiefer */
export const cackle =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.88 + Math.random() * 0.3;
    for (let i = 0; i < 4; i++) {
      const at = t + 0.05 + i * 0.075,
        f = (1 - i * 0.07) * p;
      k.tone('sawtooth', 430 * f, 300 * f, at, 0.05, 0.1 * vol, out, 0.006);
      k.burst('bandpass', 1500 * f, 5, at, 0.045, 0.24 * vol, out, 1100 * f);
    }
  };

/** Der Pfahl bricht: ein Knall, dann reißen die Fasern */
export const splinter =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.9 + Math.random() * 0.2;
    k.burst('bandpass', 1500 * p, 1.6, t, 0.06, 0.6 * vol, out, 380);
    k.tone('triangle', 260 * p, 70 * p, t, 0.1, 0.5 * vol, out);
    for (let i = 0; i < 5; i++) k.burst('bandpass', (800 + Math.random() * 1600) * p, 7, t + 0.04 + i * 0.032 + Math.random() * 0.02, 0.022, (0.26 - 0.04 * i) * vol, out);
  };

/** Er geht aus: ein Zischen, das immer dünner wird */
export const smother =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('highpass', 5200, 0.7, t, 0.5, 0.17 * vol, out, 2200);
    k.burst('bandpass', 900, 0.9, t, 0.22, 0.2 * vol, out, 300);
    for (let i = 0; i < 3; i++) k.burst('highpass', 3200 + Math.random() * 2600, 2, t + 0.16 + i * 0.13 + Math.random() * 0.05, 0.02, 0.1 * vol, out);
  };

/** Er zerfällt: Kohle klappert übereinander, und die Asche rieselt nach */
export const collapse =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.9 + Math.random() * 0.2;
    for (let i = 0; i < 8; i++) {
      const at = t + i * 0.045 + Math.random() * 0.025;
      k.tone('triangle', (560 + Math.random() * 520) * p, (300 + Math.random() * 120) * p, at, 0.035, (0.2 - 0.018 * i) * vol, out);
      k.burst('bandpass', (1700 + Math.random() * 1500) * p, 5, at, 0.022, (0.2 - 0.016 * i) * vol, out);
    }
    k.burst('lowpass', 1500, 0.6, t + 0.06, 0.55, 0.16 * vol, out, 300);
  };

/** Der Pfahl fährt in den Boden */
export const ram =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.92 + Math.random() * 0.16;
    k.tone('sine', 160 * p, 48 * p, t, 0.17, 0.6 * vol, out);
    k.burst('bandpass', 620 * p, 2, t, 0.07, 0.42 * vol, out, 240);
    k.tone('triangle', 330 * p, 250 * p, t + 0.012, 0.09, 0.2 * vol, out);
  };

/** Der Feuerball fällt auf ihn selbst: es faucht auf, und er lacht noch */
export const engulf =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 260, 0.8, t, 0.75, 0.5 * vol, out, 1900);
    k.burst('bandpass', 700, 0.7, t + 0.05, 0.6, 0.3 * vol, out, 2400);
    k.tone('sine', 90, 46, t, 0.5, 0.3 * vol, out);
    cackle(0.9 * vol)({ ...k, t: t + 0.16 });
  };

/** Er springt und dreht sich: das Feuer zieht einen Kreis */
export const whoosh =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.9 + Math.random() * 0.2;
    k.burst('bandpass', 420 * p, 1.4, t + 0.05, 0.22, 0.3 * vol, out, 1300 * p);
    k.burst('bandpass', 1300 * p, 1.4, t + 0.27, 0.24, 0.24 * vol, out, 360 * p);
    // er landet
    k.tone('sine', 130 * p, 62 * p, t + 0.55, 0.08, 0.2 * vol, out);
  };
