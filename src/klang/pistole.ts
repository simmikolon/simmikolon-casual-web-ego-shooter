// Wie die Pistole klingt: der Schuss, Magazin und Schlitten, das Klimpern der Hülsen. Die Bausteine (Ton, Rauschen) leiht
// audio.ts – so bekommt jede Waffe ihre eigene Datei.
import type { Kit } from '../audio';

/** Kaliber .50: ein harter Schlag, darunter ein Stoß, den man im Bauch spürt, und ein langes Grollen im Raum */
export function shot(k: Kit): void {
  const { t, out } = k;
  const p = 1 + (Math.random() - 0.5) * 0.06;
  k.burst('highpass', 3800, 0.6, t, 0.022, 0.5, out);
  k.burst('lowpass', 5200 * p, 0.7, t, 0.13, 0.95, out, 420);
  k.burst('bandpass', 1250 * p, 0.8, t + 0.004, 0.12, 0.5, out, 380);
  k.tone('sine', 165 * p, 36, t, 0.24, 0.85, out);
  k.tone('square', 118 * p, 42, t, 0.07, 0.2, out);
  // der Raum antwortet
  k.burst('lowpass', 1100, 0.5, t + 0.05, 0.62, 0.17, out, 130);
  k.burst('bandpass', 640, 0.9, t + 0.11, 0.34, 0.07, out, 260);
}

/** Der Schlitten: zurück (0) – und wie er vorschnellt (1) */
export function slide(k: Kit, step: 0 | 1): void {
  const { t, out } = k;
  if (step === 0) {
    k.burst('bandpass', 1900, 2.2, t, 0.05, 0.3, out, 1100);
    k.burst('bandpass', 3100, 4, t + 0.055, 0.03, 0.22, out);
    k.tone('triangle', 420, 260, t + 0.05, 0.05, 0.12, out);
  } else {
    k.burst('bandpass', 2700, 1.8, t, 0.045, 0.5, out, 1300);
    k.tone('square', 310, 140, t, 0.045, 0.16, out);
    k.tone('triangle', 1650, 1180, t + 0.004, 0.09, 0.1, out);
    k.tone('sine', 150, 78, t, 0.07, 0.24, out);
  }
}

/** Das Magazin: 0 der Halter klickt und es rutscht heraus, 1 das neue gleitet hinein, 2 es rastet ein, 3 das alte schlägt auf */
export function mag(k: Kit, step: 0 | 1 | 2 | 3): void {
  const { t, out } = k;
  if (step === 0) {
    k.burst('bandpass', 3400, 5, t, 0.02, 0.26, out);
    k.burst('bandpass', 1300, 1.6, t + 0.02, 0.12, 0.16, out, 2300);
  } else if (step === 1) k.burst('bandpass', 1500, 1.5, t, 0.09, 0.2, out, 900);
  else if (step === 2) {
    k.burst('bandpass', 2100, 1.8, t, 0.04, 0.46, out, 900);
    k.tone('square', 240, 120, t, 0.04, 0.16, out);
    k.tone('sine', 175, 90, t, 0.06, 0.22, out);
    k.burst('bandpass', 3600, 5, t + 0.035, 0.018, 0.2, out);
  } else {
    k.burst('bandpass', 1500, 2.4, t, 0.05, 0.17, out, 800);
    k.tone('triangle', 520, 380, t, 0.06, 0.07, out);
    k.burst('bandpass', 1900, 3, t + 0.09, 0.035, 0.08, out);
  }
}

/** Eine Hülse springt über den Boden: helles Messing, jeder Sprung kürzer und höher */
export function clink(k: Kit, vol: number, pitch: number): void {
  const { t, out } = k;
  const f = 3300 * pitch;
  k.tone('sine', f, f * 0.985, t, 0.13, 0.075 * vol, out, 0.001);
  k.tone('sine', f * 1.51, f * 1.49, t, 0.07, 0.045 * vol, out, 0.001);
  k.tone('triangle', f * 0.52, f * 0.5, t, 0.03, 0.05 * vol, out, 0.001);
}

/** Leer: der Abzug klickt ins Nichts */
export function dry(k: Kit): void {
  const { t, out } = k;
  k.burst('bandpass', 2600, 4, t, 0.018, 0.34, out);
  k.tone('square', 480, 300, t, 0.02, 0.09, out);
  k.burst('bandpass', 1700, 3, t + 0.045, 0.02, 0.14, out);
}

/** Der Schlag mit der Waffe: sie pfeift durch die Luft (0) – und trifft (1) */
export function blow(k: Kit, step: 0 | 1): void {
  const { t, out } = k;
  if (step === 0) k.burst('bandpass', 520, 1.1, t, 0.16, 0.3, out, 1500);
  else {
    k.burst('lowpass', 1500, 0.8, t, 0.09, 0.7, out, 260);
    k.tone('sine', 150, 48, t, 0.13, 0.6, out);
    k.burst('bandpass', 2400, 2.4, t, 0.03, 0.26, out, 1200);
  }
}
