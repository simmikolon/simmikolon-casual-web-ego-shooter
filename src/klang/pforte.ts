// Wie die Pforte klingt: Der Riegel fällt und schlägt auf, dann fahren zwei Tonnen Eisen über Stein. Bleibt sie zu, rasseln
// Ketten davor. Die Bausteine leiht audio.ts.
import type { Kit } from '../audio';

/** Eisen auf Eisen: kurz, hart, mit Teiltönen, die nicht zueinander passen */
export const clang = (k: Kit, at: number, f: number, len: number, peak: number): void => {
  for (const [q, d, p] of [[1, 1, 1], [1.47, 0.7, 0.7], [2.09, 0.5, 0.6], [2.56, 0.35, 0.4], [3.93, 0.2, 0.3]]) k.tone('triangle', f * q, f * q * 0.985, at, len * d, peak * p, k.out, 0.002);
};

/** Der Riegel fällt, die Flügel fahren auf (Dauer: hud/pforte.ts) */
export function open(k: Kit): void {
  const { t, out } = k;
  k.burst('bandpass', 1500, 1.4, t, 0.06, 0.3, out);
  // er schlägt unten auf und springt noch einmal
  clang(k, t + 0.26, 146, 0.8, 0.2);
  k.tone('sine', 110, 32, t + 0.26, 0.4, 0.6, out);
  k.burst('lowpass', 900, 0.8, t + 0.26, 0.24, 0.5, out, 120);
  clang(k, t + 0.42, 172, 0.4, 0.08);
  // das Tor mahlt über den Stein und ächzt in den Angeln
  for (let i = 0; i < 9; i++) {
    const at = t + 0.34 + i * 0.1,
      p = i < 7 ? 1 : 0.55;
    k.burst('lowpass', 240, 1.2, at, 0.34, 0.75 * p, out, 110);
    k.tone('triangle', 47 + (i & 1) * 5, 41, at, 0.2, 0.3 * p, out, 0.03);
    k.burst('bandpass', 420 + i * 40, 3, at + Math.random() * 0.03, 0.11, 0.34 * p, out, 240);
  }
  k.tone('sawtooth', 62, 88, t + 0.36, 0.9, 0.06, out, 0.2);
  k.tone('sawtooth', 93, 141, t + 0.5, 0.6, 0.035, out, 0.15);
}

/** Es bleibt zu: ein Schlag, dann spannen sich die Ketten */
export function shut(k: Kit): void {
  const { t, out } = k;
  k.tone('sine', 92, 28, t, 0.5, 0.7, out);
  k.burst('lowpass', 700, 0.8, t, 0.3, 0.5, out, 80);
  clang(k, t, 98, 1.1, 0.16);
  for (let i = 0; i < 9; i++) {
    const at = t + 0.05 + i * 0.036;
    k.burst('bandpass', 2500 + Math.random() * 1700, 7, at, 0.03, 0.22, out);
    k.tone('triangle', 1250 + Math.random() * 900, 1100, at, 0.05, 0.05, out);
  }
  clang(k, t + 0.4, 330, 0.3, 0.07);
}
