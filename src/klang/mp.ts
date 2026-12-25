// Wie die Maschinenpistole klingt: kurz und trocken je Schuss, damit eine Garbe rattert und nicht rauscht; der Hall kommt erst,
// wenn sie verstummt. Dazu der Verschluss und das Wirbeln um den Finger. Die Bausteine leiht audio.ts.
import type { Kit } from '../audio';

/** 9 mm: ein harter, heller Schlag mit wenig Bauch. `rest` = Schuss, die noch drin sind: bei den letzten klingt es hohler. Die linke (`side` −1) klingt etwas tiefer: so hört man, dass es zwei sind. */
export function shot(k: Kit, rest: number, side = 1): void {
  const { t, out } = k;
  const p = (side < 0 ? 0.88 : 1) + (Math.random() - 0.5) * 0.1;
  const hohl = rest < 6 ? (6 - rest) / 6 : 0;
  k.burst('highpass', 4200, 0.6, t, 0.014, 0.34, out);
  k.burst('lowpass', 4600 * p, 0.8, t, 0.062, 0.62, out, 620);
  k.burst('bandpass', 1650 * p, 1.1, t + 0.002, 0.045, 0.36, out, 640);
  k.tone('sine', 205 * p, 58, t, 0.075, 0.56, out);
  k.tone('square', 150 * p, 70, t, 0.03, 0.12, out);
  // der Verschluss schlägt mit
  k.burst('bandpass', 3000 * p, 4, t + 0.034, 0.014, 0.13 + 0.12 * hohl, out);
  if (hohl > 0) k.tone('triangle', 980 * p, 760, t + 0.03, 0.05, 0.1 * hohl, out);
}

/** Der Raum antwortet, wenn die Garbe zu Ende ist */
export function tail(k: Kit): void {
  const { t, out } = k;
  k.burst('lowpass', 1300, 0.5, t + 0.03, 0.55, 0.2, out, 150);
  k.burst('bandpass', 720, 0.9, t + 0.09, 0.36, 0.09, out, 280);
}

/** Der Spannknopf: zurück (0) – und wie der Verschluss vorschnellt (1) */
export function bolt(k: Kit, step: 0 | 1): void {
  const { t, out } = k;
  if (step === 0) {
    k.burst('bandpass', 2300, 2.4, t, 0.05, 0.28, out, 1400);
    k.tone('triangle', 560, 360, t + 0.045, 0.04, 0.1, out);
  } else {
    k.burst('bandpass', 3200, 2, t, 0.035, 0.46, out, 1600);
    k.tone('square', 360, 170, t, 0.035, 0.14, out);
    k.tone('sine', 190, 96, t, 0.055, 0.2, out);
  }
}

/** Einmal um den Finger: zwei Schwünge durch die Luft */
export function twirl(k: Kit): void {
  const { t, out } = k;
  k.burst('bandpass', 700, 1.3, t, 0.13, 0.16, out, 1700);
  k.burst('bandpass', 760, 1.3, t + 0.15, 0.12, 0.13, out, 1800);
}

/** Eine kleine Hülse springt über den Boden: heller und leiser als die der Pistole */
export function tink(k: Kit, vol: number, pitch: number): void {
  const { t, out } = k;
  const f = 4700 * pitch;
  k.tone('sine', f, f * 0.985, t, 0.08, 0.045 * vol, out, 0.001);
  k.tone('triangle', f * 0.61, f * 0.59, t, 0.03, 0.03 * vol, out, 0.001);
}
