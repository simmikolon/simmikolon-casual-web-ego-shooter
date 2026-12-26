// Wie die Unke klingt: tief unten in einem Brunnen. Sie ruft nicht laut, sondern hohl, immer denselben Ton, und nach einer Weile antwortet ihr
// etwas – die Köpfchen auf ihrem Rücken, dünn und einen Hauch zu hoch. Holt sie Galle hoch, schreien sie alle mit. Sonst ist alles an ihr nass:
// Sie klatscht auf, sie gluckst, sie läuft aus. Nur was sie verschluckt hat, klingt noch nach Gold.
// Das Quaken zur Warnung, der Schwall und das Zischen der Galle stehen in audio.ts (croak, lob, bile). Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Der Unkenruf: ein hohler Ton aus dem Brunnen, und sein Echo. off = so tief ruft diese eine (jede hat ihren Ton) */
export const unk =
  (vol: number, off = 0) =>
  (k: Kit): void => {
    const { t, out } = k;
    const f = 392 * 2 ** (off / 12);
    for (const [at, v] of [[0, 1], [0.21, 0.28], [0.4, 0.1]]) {
      k.tone('sine', f * 0.94, f, t + at, 0.24, 0.15 * v * vol, out, 0.03);
      k.tone('sine', f * 0.47, f * 0.5, t + at, 0.2, 0.09 * v * vol, out, 0.03);
    }
  };

/** Die Brut antwortet: n dünne Stimmen, jede ein bisschen daneben. scream = sie flüstern nicht, sie schreien */
export const chorus =
  (vol: number, n = 3, scream = false) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < n; i++) {
      const at = t + i * (scream ? 0.035 : 0.09) + 0.05 * Math.random(),
        f = 760 + 520 * Math.random();
      const len = scream ? 0.4 : 0.14;
      k.tone('triangle', f, f * (scream ? 1.7 : 1.12), at, len, (scream ? 0.05 : 0.035) * vol, out, 0.03);
      k.tone('sine', f * 2.02, f * (scream ? 3.3 : 2.2), at, len, 0.02 * vol, out, 0.03);
      k.burst('bandpass', f * 2.6, 6, at, len, 0.05 * vol, out, f * (scream ? 4 : 2.8));
    }
  };

/** Sie reißt sich mit beiden Händen das Maul auf: die Haut spannt sich, dahinter gurgelt es */
export const pry =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < 5; i++) k.burst('bandpass', 700 + 160 * i, 9, t + 0.06 + i * 0.07, 0.03, 0.2 * vol, out);
    k.burst('lowpass', 240, 3, t + 0.1, 0.5, 0.4 * vol, out, 900);
    k.tone('sawtooth', 58, 96, t + 0.08, 0.5, 0.09 * vol, out, 0.1);
  };

/** Sie landet: ein nasser Sack auf Stein */
export const plop =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', 150, 62, t, 0.12, 0.2 * vol, out);
    k.burst('lowpass', 900, 1.4, t, 0.07, 0.22 * vol, out, 260);
    k.burst('bandpass', 1500, 3, t + 0.03, 0.05, 0.08 * vol, out, 700);
  };

/** ... und der letzte Sprung: sie schlägt mit dem ganzen Bauch auf */
export const slap =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', 120, 38, t, 0.26, 0.42 * vol, out);
    k.burst('lowpass', 1800, 1, t, 0.12, 0.44 * vol, out, 220);
    k.burst('bandpass', 620, 2, t + 0.07, 0.2, 0.2 * vol, out, 240);
  };

/** Gold auf Stein: die Krone kreiselt, die Kugel springt. n = so oft */
export const gold =
  (vol: number, n = 4) =>
  (k: Kit): void => {
    const { t, out } = k;
    let at = t;
    for (let i = 0; i < n; i++) {
      const f = 1870 * (1 + 0.012 * i);
      k.tone('sine', f, f, at, 0.5 - 0.06 * i, (0.11 - 0.018 * i) * vol, out);
      k.tone('sine', f * 2.76, f * 2.76, at, 0.2, 0.05 * vol, out);
      k.burst('highpass', 5200, 1, at, 0.012, 0.1 * vol, out);
      at += 0.2 * 0.66 ** i;
    }
  };

/** Die Krone reißt ab, die Waben gehen auf: Fleisch, Gold, und alle schreien */
export const uncrown =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 420, 2, t, 0.22, 0.5 * vol, out, 1500);
    k.burst('lowpass', 1500, 1, t + 0.05, 0.2, 0.3 * vol, out, 300);
    k.tone('sawtooth', 190, 88, t + 0.04, 0.6, 0.12 * vol, out, 0.04);
    chorus(vol * 1.1, 6, true)(k);
  };

/** Der Kehlsack platzt */
export const pop =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('highpass', 900, 0.7, t, 0.035, 0.7 * vol, out);
    k.tone('sine', 420, 60, t, 0.14, 0.4 * vol, out);
    k.burst('lowpass', 2600, 1, t + 0.03, 0.4, 0.4 * vol, out, 260);
    for (let i = 0; i < 6; i++) k.burst('bandpass', 900 + 900 * Math.random(), 6, t + 0.16 + 0.07 * i, 0.03, 0.12 * vol, out);
  };

/** Ihr geht die Luft aus: ein langer, nasser Seufzer, und unten gluckst es noch */
export const deflate =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 900, 3, t, 1.1, 0.3 * vol, out, 180);
    k.tone('square', 128, 44, t, 1, 0.07 * vol, out, 0.05);
    for (let i = 0; i < 4; i++) k.tone('sine', 210 - 26 * i, 330 - 30 * i, t + 0.7 + i * 0.14, 0.06, 0.09 * vol, out);
  };

/** Die Brut schlüpft: es reißt, und dann sind es viele */
export const hatch =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < 7; i++) k.burst('bandpass', 500 + 700 * Math.random(), 4, t + i * 0.09, 0.06, 0.22 * vol, out, 1500);
    chorus(vol, 8)(k);
    for (let i = 0; i < 9; i++) k.tone('sine', 900 + 500 * Math.random(), 1300, t + 0.7 + i * 0.13 * (0.7 + 0.6 * Math.random()), 0.05, 0.03 * vol, out);
  };
