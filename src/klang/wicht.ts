// Wie der Wicht klingt: Er ist aus Holz und Saft. Beißt er zu, schnappt es trocken wie eine Astschere. Spaltet ihn eine Kugel, kracht er
// wie ein Scheit, und bohrt er sich zurück in die Erde, knirscht es. Keckern und Quieken stehen in audio.ts: die hatte er schon immer.
// Sie kommen zu fünft: alles ist kurz und leise. Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Er duckt sich zum Sprung: das Holz knarrt */
export const creak =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.9 + Math.random() * 0.3;
    for (let i = 0; i < 5; i++) k.burst('bandpass', (620 + 110 * i) * p, 9, t + i * 0.026, 0.02, (0.16 + 0.03 * i) * vol, out);
    k.tone('sawtooth', 210 * p, 330 * p, t, 0.15, 0.05 * vol, out, 0.03);
  };

/** Die Dornen schlagen aufeinander */
export const nip =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.9 + Math.random() * 0.25;
    k.burst('bandpass', 1700 * p, 4, t, 0.03, 0.42 * vol, out, 900);
    k.tone('triangle', 520 * p, 170 * p, t, 0.045, 0.3 * vol, out);
    k.burst('highpass', 3600, 0.8, t + 0.012, 0.03, 0.12 * vol, out);
  };

/** Er reißt der Länge nach auf: ein Knacken, dann die Fasern */
export const cleave =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.88 + Math.random() * 0.26;
    k.burst('bandpass', 1250 * p, 2.4, t, 0.05, 0.5 * vol, out, 420);
    k.tone('triangle', 330 * p, 95 * p, t, 0.07, 0.4 * vol, out);
    for (let i = 0; i < 4; i++) k.burst('bandpass', (900 + Math.random() * 1300) * p, 7, t + 0.05 + i * 0.03 + Math.random() * 0.02, 0.022, (0.2 - 0.03 * i) * vol, out);
    k.burst('lowpass', 700, 1.4, t + 0.03, 0.12, 0.16 * vol, out, 240);
  };

/** Er bohrt sich in den Boden: es knirscht, und die Erde poltert nach */
export const burrow =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.9 + Math.random() * 0.2;
    k.tone('sine', 150 * p, 55 * p, t, 0.12, 0.42 * vol, out);
    for (let i = 0; i < 6; i++) k.burst('bandpass', (420 + Math.random() * 420) * p, 2.2, t + i * 0.034, 0.045, (0.3 - 0.035 * i) * vol, out, 260);
    k.burst('lowpass', 520, 0.8, t + 0.12, 0.2, 0.12 * vol, out, 160);
  };

/** Er schlägt auf: eine Rübe fällt vom Wagen */
export const tumble =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.9 + Math.random() * 0.25;
    for (const [d, v] of [[0, 0.4], [0.085, 0.2], [0.15, 0.1]] as const) {
      k.tone('triangle', 240 * p, 90 * p, t + d, 0.06, v * vol, out);
      k.burst('lowpass', 900, 1.2, t + d, 0.04, v * 0.7 * vol, out, 300);
    }
  };
