// Wie der Marodeur klingt: Eisen, Leder und Pulver. Man hört ihn kommen, ein Stiefel und ein Huf. Beim Laden hört man jeden Handgriff, und
// wer die kennt, weiß, wie viel Zeit noch bleibt. Das Wichtigste aber ist das Zischen auf der Pfanne: Danach kracht es.
// Und wenn auf seinem Rücken das Glas bricht, sind zwei andere zu hören (flaschenteufel.ts). Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Ein Schritt: links klackt der Huf, rechts knarrt der Stiefel, und beide Male scheppert das Eisen ein wenig mit */
export const tramp =
  (vol: number, hoof: boolean) =>
  (k: Kit): void => {
    const { t, out } = k;
    if (hoof) {
      k.tone('triangle', 760, 420, t, 0.035, 0.09 * vol, out);
      k.burst('bandpass', 1900, 4, t, 0.025, 0.1 * vol, out);
    } else {
      k.tone('sine', 96, 48, t, 0.09, 0.13 * vol, out);
      k.burst('lowpass', 700, 1.4, t, 0.06, 0.1 * vol, out, 260);
    }
    k.burst('bandpass', 3600 + 900 * Math.random(), 9, t + 0.02, 0.05, 0.035 * vol, out);
  };

/** Er stößt die Gabel in den Boden und legt die Muskete hinein */
export const prop =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 1500, 5, t + 0.12, 0.04, 0.3 * vol, out, 800);
    k.tone('triangle', 240, 120, t + 0.12, 0.08, 0.2 * vol, out);
    k.burst('bandpass', 620, 6, t + 0.27, 0.05, 0.26 * vol, out, 380);
    k.tone('sine', 1480, 1400, t + 0.27, 0.16, 0.05 * vol, out, 0.002);
  };

/** Er bläst die Lunte an: ein langer Atem, und die Glut knistert */
export const blowOn =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 700, 1.1, t, 0.26, 0.22 * vol, out, 1700);
    for (let i = 0; i < 3; i++) k.burst('highpass', 4200 + 1800 * Math.random(), 3, t + 0.08 + i * 0.06, 0.012, 0.09 * vol, out);
  };

/** Das Pulver auf der Pfanne brennt: Jetzt! */
export const pan =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('square', 1900, 1200, t, 0.02, 0.1 * vol, out);
    k.burst('highpass', 2600, 0.8, t, 0.24, 0.46 * vol, out, 7800);
    k.burst('bandpass', 5200, 2, t + 0.02, 0.2, 0.24 * vol, out, 3000);
  };

/** Der Schuss: dumpfer und breiter als jedes Gewehr, und er rollt lange nach */
export const musket =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 4200, 0.5, t, 0.2, 0.7 * vol, out, 200);
    k.burst('bandpass', 850, 0.7, t, 0.12, 0.42 * vol, out, 300);
    k.tone('sine', 165, 32, t, 0.32, 0.62 * vol, out);
    k.burst('lowpass', 1100, 0.6, t + 0.09, 0.8, 0.2 * vol, out, 90);
    // (und in der Kugel kichert etwas)
    k.tone('sine', 1500, 2600, t + 0.03, 0.22, 0.035 * vol, out, 0.02);
  };

/** Er lacht: heiser, aus dem Bauch. loud = er hat getroffen */
export const guffaw =
  (vol: number, loud = false) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.92 + 0.16 * Math.random(),
      n = loud ? 6 : 3;
    for (let i = 0; i < n; i++) {
      const at = t + i * 0.13,
        f = (150 - 7 * i) * p;
      k.tone('sawtooth', f * 1.25, f * 0.8, at, 0.085, (loud ? 0.15 : 0.08) * vol, out, 0.012);
      k.burst('bandpass', 900 * p, 3, at, 0.08, (loud ? 0.2 : 0.11) * vol, out, 520);
    }
  };

/** Das Laden, Handgriff für Handgriff: 0 = er beißt die Hülse auf, 1 = das Pulver rieselt, 2 = er spuckt die Kugel in den Lauf, 3, 4 = der Ladestock stößt zu, 5 = der Hahn */
export const charge =
  (vol: number, step: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    if (step === 0) k.burst('bandpass', 2400, 5, t, 0.04, 0.2 * vol, out, 1200);
    else if (step === 1) for (let i = 0; i < 6; i++) k.burst('highpass', 3000 + 1600 * Math.random(), 2, t + i * 0.025, 0.02, 0.09 * vol, out);
    else if (step === 2) {
      k.burst('bandpass', 1300, 3, t, 0.04, 0.2 * vol, out, 2600);
      k.tone('triangle', 900, 340, t + 0.05, 0.14, 0.09 * vol, out);
    } else if (step < 5) {
      k.burst('bandpass', 2100, 7, t, 0.12, 0.13 * vol, out, 1100);
      k.tone('triangle', 330, 210, t + 0.12, 0.05, 0.26 * vol, out);
      k.burst('bandpass', 1100, 4, t + 0.12, 0.04, 0.24 * vol, out);
    } else {
      k.tone('square', 1500, 900, t, 0.018, 0.09 * vol, out);
      k.burst('bandpass', 2700, 6, t + 0.05, 0.03, 0.22 * vol, out);
    }
  };

/** Er holt aus und stöhnt dabei: der Kolben ist schwer */
export const heft =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sawtooth', 118, 176, t, 0.24, 0.12 * vol, out, 0.06);
    k.burst('bandpass', 640, 3, t, 0.24, 0.16 * vol, out, 1000);
  };

/** Der Helm fliegt ihm vom Kopf und scheppert davon */
export const helm =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.92 + 0.16 * Math.random();
    k.burst('bandpass', 2600 * p, 5, t, 0.05, 0.5 * vol, out);
    k.tone('triangle', 940 * p, 900 * p, t, 0.34, 0.16 * vol, out, 0.002);
    k.tone('sine', 1510 * p, 1470 * p, t, 0.26, 0.1 * vol, out, 0.002);
  };

/** Die Flasche auf seinem Rücken zerbricht: erst der Korken, dann das Glas, dann der Spiritus */
export const flask =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', 300, 760, t, 0.05, 0.36 * vol, out);
    k.burst('highpass', 3800, 0.8, t + 0.03, 0.16, 0.5 * vol, out);
    for (let i = 0; i < 9; i++) k.tone('sine', 2300 + 2600 * Math.random(), 2100 + 2200 * Math.random(), t + 0.04 + 0.4 * Math.random(), 0.09, 0.06 * vol, out, 0.001);
    k.burst('lowpass', 1300, 2, t + 0.07, 0.3, 0.32 * vol, out, 300);
  };

/** Das Papier wird fällig: Unter ihm reißt der Boden, etwas holt tief Luft */
export const due =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 160, 1.2, t, 1.1, 0.7 * vol, out, 520);
    k.tone('sawtooth', 44, 78, t, 1, 0.16 * vol, out, 0.2);
    k.tone('sawtooth', 330, 120, t + 0.12, 0.7, 0.1 * vol, out, 0.05);
    k.burst('bandpass', 900, 1.5, t + 0.12, 0.7, 0.16 * vol, out, 340);
  };

/** ... und schließt sich wieder. Der Helm bleibt liegen */
export const settled =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', 92, 30, t, 0.3, 0.5 * vol, out);
    k.burst('lowpass', 800, 0.8, t, 0.2, 0.36 * vol, out, 160);
    k.tone('triangle', 820, 790, t + 0.16, 0.3, 0.12 * vol, out, 0.002);
    k.tone('triangle', 850, 830, t + 0.36, 0.22, 0.07 * vol, out, 0.002);
  };

/** Er fällt: viel Eisen, viel Leder */
export const heap =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', 110, 40, t, 0.18, 0.4 * vol, out);
    k.burst('lowpass', 900, 0.9, t, 0.14, 0.32 * vol, out, 240);
    for (let i = 0; i < 4; i++) k.burst('bandpass', 1700 + 1500 * Math.random(), 8, t + 0.02 + i * 0.045, 0.06, (0.16 - 0.03 * i) * vol, out);
  };

/** Die zwölf Apostel: Es knallt nicht einmal, es knallt der Reihe nach */
export const apostles =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    let at = t;
    for (let i = 0; i < 9; i++) {
      at += 0.02 + 0.06 * Math.random();
      k.burst('bandpass', 1300 + 1700 * Math.random(), 1.6, at, 0.04, 0.32 * vol, out, 500);
      k.tone('triangle', 420, 120, at, 0.04, 0.16 * vol, out);
    }
  };

/** Das Pulver am Bandelier hat Feuer gefangen: Es zischt immer lauter */
export const hissing =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('highpass', 3200, 0.9, t, 0.55, 0.3 * vol, out, 8200);
    k.tone('sawtooth', 210, 420, t + 0.05, 0.45, 0.08 * vol, out, 0.1);
  };
