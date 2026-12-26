// Wie die Ringbahn klingt (Turmsturm, Etage 3): Pfiff und Türen, die Schienenstöße unter dem Wagen, das Rollen, die Bremse –
// und der Gegenzug, der durch die Halle rauscht. Die Bausteine leiht audio.ts.
import type { Kit } from '../audio';

/** Abfahrt: zwei Töne aus der Pfeife, dann das Horn des Zuges */
export function whistle(k: Kit): void {
  const { t, out } = k;
  for (const [d, len] of [
    [0, 0.16],
    [0.22, 0.42],
  ]) {
    k.tone('square', 2350, 2420, t + d, len, 0.05, out, 0.01);
    k.tone('sine', 2362, 2436, t + d, len, 0.16, out, 0.01);
    k.burst('bandpass', 2600, 6, t + d, len, 0.12, out);
  }
  for (const f of [220, 277, 330]) k.tone('sawtooth', f, f * 0.985, t + 0.95, 0.9, 0.07, out, 0.05);
}

/** Läden aus Messing rattern vor die Fenster (0) – oder wieder hinauf (1) */
export function blinds(k: Kit, up: 0 | 1): void {
  const { t, out } = k;
  for (let i = 0; i < 9; i++) k.burst('bandpass', (up ? 1500 : 2300) + (up ? 90 : -90) * i, 3, t + i * 0.07, 0.05, 0.2, out, 900);
  k.burst('lowpass', 420, 0.8, t + 0.66, 0.16, 0.5, out, 90);
  k.tone('sine', 96, 50, t + 0.66, 0.14, 0.4, out);
}

/** Zwei Achsen über einem Schienenstoß; fast: 0..1 */
export function joint(k: Kit, fast: number): void {
  const { t, out } = k;
  const v = 0.1 + 0.1 * fast;
  const gap = 0.16 - 0.06 * fast;
  for (const d of [0, gap]) {
    k.burst('lowpass', 520, 1, t + d, 0.07, v, out, 130);
    k.burst('bandpass', 1700, 2.4, t + d, 0.03, v * 0.36, out, 900);
    k.tone('sine', 92, 46, t + d, 0.09, v * 0.9, out);
  }
}

/** Das Rollen zwischen den Stößen: ein Stück Rauschen, das an das nächste anschließt */
export function roll(k: Kit, fast: number, dur: number): void {
  const { t, out } = k;
  k.burst('lowpass', 120 + 130 * fast, 0.7, t, dur * 1.5, 0.1 + 0.12 * fast, out, 90 + 90 * fast);
  k.tone('triangle', 70 + 74 * fast, 72 + 76 * fast, t, dur * 1.3, 0.03 + 0.03 * fast, out, dur * 0.3);
}

/** Bremsen: Klötze greifen, es kreischt leise und steht mit einem Ruck */
export function brake(k: Kit, dur: number): void {
  const { t, out } = k;
  k.burst('bandpass', 3100, 9, t + 0.2, dur, 0.07, out, 1500);
  k.tone('sine', 1720, 980, t + dur * 0.3, dur * 0.7, 0.03, out, dur * 0.2);
  k.burst('lowpass', 700, 0.7, t, dur, 0.14, out, 100);
  k.burst('lowpass', 300, 0.8, t + dur, 0.24, 0.6, out, 70);
  k.burst('highpass', 3600, 0.7, t + dur + 0.1, 0.7, 0.12, out, 1800);
}

/** Der Hebel im Stellwerk rastet ein, draußen fällt der Arm des Signals */
export function signal(k: Kit): void {
  const { t, out } = k;
  k.burst('bandpass', 1500, 2, t, 0.06, 0.6, out, 700);
  k.tone('square', 210, 90, t, 0.1, 0.22, out);
  for (const d of [0.25, 0.42]) k.tone('sine', 1320, 1310, t + d, 0.7, 0.14, out);
  k.burst('lowpass', 480, 0.8, t + 0.5, 0.2, 0.3, out, 100);
}

/** Der Gegenzug schießt aus dem Tunnel: es schwillt an und verweht. near: 0..1 */
export function express(k: Kit, near: number): void {
  const { t, out } = k;
  k.burst('lowpass', 300, 0.6, t, 0.9, 0.24 * near, out, 1400);
  k.burst('bandpass', 700, 0.7, t + 0.5, 2.6, 0.3 * near, out, 240);
  k.burst('lowpass', 260, 0.6, t + 0.4, 3.4, 0.4 * near, out, 80);
  for (let i = 0; i < 9; i++) k.burst('lowpass', 560, 1, t + 0.6 + i * 0.26, 0.07, 0.24 * near, out, 120);
  for (const f of [311, 370]) k.tone('sawtooth', f, f * 0.9, t + 0.1, 0.9, 0.05 * near, out, 0.1);
}
