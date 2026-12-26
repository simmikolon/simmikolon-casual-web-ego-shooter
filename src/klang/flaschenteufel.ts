// Wie die Flaschenteufel klingen: klein, schnell und bester Laune. Sie kichern durch die Nase, sie quieken, und an ihnen ist noch alles nass.
// Das Glas, aus dem sie kommen, steht in marodeur.ts (flask). Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Er kichert. n = so viele Male; pitch: jeder hat seine Stimme */
export const giggle =
  (vol: number, n = 5, pitch = 1) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < n; i++) {
      const at = t + i * 0.062,
        f = (1050 + 130 * (i % 2) - 34 * i) * pitch;
      k.tone('square', f, f * 1.22, at, 0.035, 0.035 * vol, out, 0.004);
      k.tone('triangle', f * 0.5, f * 0.62, at, 0.04, 0.1 * vol, out, 0.004);
    }
  };

/** Er landet auf allen vieren: ein nasser Klatsch */
export const splosh =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 1500, 1.6, t, 0.1, 0.3 * vol, out, 320);
    k.tone('sine', 260, 110, t, 0.08, 0.16 * vol, out);
    k.burst('bandpass', 2400, 4, t + 0.05, 0.05, 0.08 * vol, out, 1100);
  };

/** Er sticht zu: ein Quieken, und die Luft pfeift */
export const jab =
  (vol: number, pitch = 1) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sawtooth', 880 * pitch, 1500 * pitch, t, 0.11, 0.07 * vol, out, 0.01);
    k.burst('bandpass', 2600, 2, t, 0.13, 0.22 * vol, out, 5200);
  };

/** Er stirbt: ein Schrei wie ein Luftballon */
export const squeal =
  (vol: number, pitch = 1) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sawtooth', 1500 * pitch, 520 * pitch, t, 0.3, 0.09 * vol, out, 0.008);
    k.tone('square', 1510 * pitch, 500 * pitch, t + 0.02, 0.26, 0.03 * vol, out, 0.008);
    k.burst('bandpass', 1900 * pitch, 4, t, 0.24, 0.12 * vol, out, 700);
  };

/** An der Luft trocknet er ein: Er knistert, und das letzte Wort ist ein Rülpser */
export const shrivel =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < 8; i++) k.burst('bandpass', 1600 + 1800 * Math.random(), 7, t + 0.09 * i + 0.03 * Math.random(), 0.02, 0.16 * vol, out);
    k.tone('sawtooth', 150, 62, t + 0.66, 0.2, 0.12 * vol, out, 0.02);
    k.burst('lowpass', 500, 3, t + 0.66, 0.22, 0.24 * vol, out, 180);
  };
