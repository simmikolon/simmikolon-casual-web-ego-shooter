// Wie der Fürst klingt: zwei Stimmen in einem Leib. Unten der, der geht: Hufe auf Stein, Ketten, ein Atem wie ein Blasebalg, und wenn er brüllt, eine
// Quinte und ein halber Ton daneben. Oben der, den er trägt: ein Mensch, der seit sehr langer Zeit schreit und dafür keine Luft mehr braucht.
// Was er zaubert, steht in audio.ts (bossSpawn, bossCast, bossBlink, bossDie, omen, erupt). Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Ein Huf: Eisen auf Stein, und darunter das Gewicht. run = er kommt gelaufen */
export const hoofbeat =
  (vol: number, run = false) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.94 + 0.12 * Math.random();
    k.tone('sine', 92 * p, 34, t, 0.2, (run ? 0.5 : 0.36) * vol, out);
    k.burst('lowpass', 520, 1.2, t, 0.09, 0.4 * vol, out, 140);
    k.burst('bandpass', 2400 * p, 5, t + 0.004, 0.03, 0.2 * vol, out);
    k.tone('triangle', 1180 * p, 900, t + 0.004, 0.05, 0.05 * vol, out);
  };

/** Ketten: n Glieder straffen sich, eins nach dem andern */
export const chainPull =
  (vol: number, n = 7) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < n; i++) {
      const at = t + i * 0.034 + 0.012 * Math.random(),
        f = 2100 + 900 * Math.random();
      k.tone('triangle', f, f * 0.96, at, 0.07, 0.05 * vol, out);
      k.burst('bandpass', f * 1.6, 9, at, 0.022, 0.16 * vol, out);
    }
  };

/** Er schnaubt */
export const snort =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 340, 1.6, t, 0.34, 0.3 * vol, out, 900);
    k.burst('lowpass', 700, 1, t + 0.4, 0.5, 0.2 * vol, out, 180);
    k.tone('sawtooth', 52, 44, t, 0.4, 0.09 * vol, out, 0.05);
  };

/** Das Gesicht am Bauch schreit: mehrere Stimmen, die sich nicht einig werden. len = so lange */
export const wailing =
  (vol: number, len = 0.6) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (const [f, d, v] of [[430, 0, 1], [452, 0.02, 0.8], [610, 0.05, 0.6], [905, 0.03, 0.35]]) {
      k.tone('sawtooth', f * 0.7, f * 1.5, t + d, len * 0.45, 0.08 * v * vol, out, 0.03);
      k.tone('sawtooth', f * 1.5, f * 0.86, t + d + len * 0.42, len * 0.6, 0.075 * v * vol, out, 0.01);
    }
    k.burst('bandpass', 1250, 4, t, len, 0.4 * vol, out, 2100);
    k.burst('bandpass', 2900, 7, t + 0.03, len * 0.9, 0.18 * vol, out, 1700);
  };

/** Und der andere brüllt */
export const bellow =
  (vol: number, len = 0.9) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (const [f, v] of [[58, 1], [61.5, 0.9], [87, 0.7], [29, 0.8]]) k.tone('sawtooth', f * 1.6, f, t, len, 0.17 * v * vol, out, 0.06);
    k.tone('square', 118, 70, t + 0.04, len * 0.8, 0.09 * vol, out, 0.05);
    k.burst('bandpass', 420, 1.4, t, len, 0.55 * vol, out, 180);
    k.burst('bandpass', 1300, 3, t + 0.05, len * 0.7, 0.16 * vol, out, 700);
  };

/** Zwei Fäuste, ein Boden */
export const quake =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', 110, 22, t, 0.7, 0.8 * vol, out);
    k.burst('lowpass', 1500, 0.9, t, 0.28, 0.8 * vol, out, 90);
    k.burst('highpass', 2600, 0.7, t, 0.05, 0.3 * vol, out);
    for (let i = 0; i < 9; i++) k.burst('bandpass', 500 + 1500 * Math.random(), 5, t + 0.12 + 0.05 * i + 0.04 * Math.random(), 0.03, 0.14 * vol, out);
  };

/** Der Mantel: schwerer Stoff, und darin wird geflüstert. open = er geht auf, und sie flüstern nicht mehr */
export const shroud =
  (vol: number, open = false) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', open ? 700 : 1900, 0.8, t, 0.4, 0.4 * vol, out, open ? 2600 : 380);
    for (let i = 0; i < (open ? 12 : 8); i++) {
      const at = t + 0.05 + (open ? 0.03 : 0.07) * i,
        f = 1500 + 2400 * Math.random();
      k.burst('bandpass', f, 11, at, open ? 0.32 : 0.09, (open ? 0.17 : 0.1) * vol, out, f * (open ? 0.6 : 1.1));
    }
    if (open) for (const f of [196, 207.6, 233]) k.tone('triangle', f * 2, f * 3.1, t + 0.04, 0.5, 0.05 * vol, out, 0.05);
  };

/** Er ruft den Himmel an: eine leere Quinte, die nicht aufhören will zu steigen */
export const invoke =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (const [f, v] of [[73.4, 1], [110, 0.8], [146.8, 0.5], [155.5, 0.4]]) k.tone('sawtooth', f, f * 1.34, t, 0.9, 0.1 * v * vol, out, 0.2);
    k.burst('bandpass', 380, 3, t, 0.9, 0.3 * vol, out, 1700);
    bellow(vol * 0.6, 0.6)(k);
  };

/** Das Horn bricht: Knochen, und dann reißen die Nähte, Stich um Stich */
export const hornbreak =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('highpass', 1500, 0.8, t, 0.03, 0.9 * vol, out);
    k.burst('bandpass', 700, 2.4, t + 0.012, 0.14, 0.7 * vol, out, 240);
    k.tone('square', 210, 60, t, 0.12, 0.2 * vol, out);
    for (let i = 0; i < 9; i++) k.burst('bandpass', 1900 + 140 * i, 8, t + 0.3 + i * 0.05, 0.026, 0.26 * vol, out);
    k.burst('bandpass', 420, 1.4, t + 0.08, 0.7, 0.4 * vol, out, 200);
  };

/** Er verschluckt sich selbst – rückwärts klingt es genauso. out = er kommt wieder heraus */
export const gulped =
  (vol: number, back = false) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', back ? 60 : 330, back ? 360 : 48, t, 0.3, 0.4 * vol, out);
    k.burst('bandpass', back ? 260 : 1500, 2, t, 0.3, 0.4 * vol, out, back ? 1700 : 200);
    k.tone('sine', 96, 170, t + 0.3, 0.09, 0.26 * vol, out);
    k.burst('lowpass', 420, 2, t + 0.3, 0.09, 0.3 * vol, out);
  };

/** Der Boden bricht auf, und jemand zieht sich daran hoch */
export const unearthed =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', 34, 58, t, 1.2, 0.5 * vol, out, 0.2);
    for (let i = 0; i < 14; i++) k.burst('bandpass', 260 + 700 * Math.random(), 3, t + i * 0.07 + 0.03 * Math.random(), 0.08, 0.3 * vol, out, 140);
    for (const at of [0.16, 0.3]) k.burst('lowpass', 900, 1, t + at, 0.12, 0.5 * vol, out, 160);
    chainPull(vol * 0.8, 12)({ ...k, t: t + 0.6 });
  };

/** Sie holen ihn: Nägel auf Stein, und viele Stimmen, die nur atmen */
export const summoned =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', 40, 26, t, 2, 0.5 * vol, out, 0.3);
    for (let i = 0; i < 10; i++) k.burst('bandpass', 700 + 900 * Math.random(), 5, t + 0.1 + i * 0.16, 0.3, 0.16 * vol, out, 420);
    for (let i = 0; i < 6; i++) k.burst('bandpass', 3400 - 260 * i, 12, t + 1 + i * 0.08, 0.16, 0.14 * vol, out, 2200);
  };

/** Ein Riese fällt um */
export const toppled =
  (vol: number) =>
  (k: Kit): void => {
    quake(vol)(k);
    chainPull(vol, 9)({ ...k, t: k.t + 0.08 });
  };

/** Das Gesicht atmet aus. Zum ersten Mal seit wann? */
export const absolved =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 620, 2.4, t, 1.3, 0.22 * vol, out, 300);
    for (const [i, f] of [293.7, 370, 440, 587.3].entries()) k.tone('sine', f, f, t + 0.25 + i * 0.16, 1.1, 0.05 * vol, out, 0.12);
  };

/** Quer durchgerissen */
export const sundered =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 900, 1.2, t, 0.3, 0.7 * vol, out, 2800);
    for (let i = 0; i < 8; i++) k.burst('bandpass', 420 + 600 * Math.random(), 3, t + 0.05 + i * 0.045, 0.06, 0.34 * vol, out, 200);
    k.tone('sawtooth', 300, 40, t + 0.04, 0.5, 0.2 * vol, out);
  };
