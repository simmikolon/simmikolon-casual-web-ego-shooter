// Wie die Flinte klingt: der Knall, der Vorderschaft, eine Patrone, die ins Rohr gleitet, und die Hülse am Boden. Die Bausteine
// leiht audio.ts.
import type { Kit } from '../audio';

/** Kaliber 12: breiter und tiefer als die Pistole, ein Schlag vor die Brust, der im Raum lange nachrollt */
export function shot(k: Kit): void {
  const { t, out } = k;
  const p = 1 + (Math.random() - 0.5) * 0.06;
  k.burst('highpass', 3000, 0.6, t, 0.03, 0.42, out);
  k.burst('lowpass', 4200 * p, 0.6, t, 0.24, 1, out, 240);
  k.burst('bandpass', 900 * p, 0.7, t + 0.004, 0.18, 0.55, out, 260);
  k.tone('sine', 132 * p, 30, t, 0.34, 0.95, out);
  k.tone('square', 88 * p, 34, t, 0.1, 0.22, out);
  // der Raum antwortet
  k.burst('lowpass', 850, 0.5, t + 0.06, 0.85, 0.2, out, 100);
  k.burst('bandpass', 480, 0.9, t + 0.14, 0.46, 0.08, out, 200);
}

/** Durchladen: der Vorderschaft zurück (0) – und wieder vor (1) */
export function pump(k: Kit, step: 0 | 1): void {
  const { t, out } = k;
  if (step === 0) {
    k.burst('bandpass', 1300, 1.8, t, 0.06, 0.34, out, 800);
    k.burst('bandpass', 2300, 2.6, t + 0.06, 0.035, 0.46, out, 1500);
    k.tone('square', 230, 130, t + 0.06, 0.045, 0.15, out);
    k.tone('sine', 140, 80, t + 0.06, 0.06, 0.2, out);
  } else {
    k.burst('bandpass', 1500, 1.8, t, 0.045, 0.3, out, 2100);
    k.burst('bandpass', 2900, 2, t + 0.04, 0.045, 0.55, out, 1300);
    k.tone('square', 280, 120, t + 0.04, 0.05, 0.2, out);
    k.tone('triangle', 1250, 860, t + 0.045, 0.07, 0.1, out);
    k.tone('sine', 165, 72, t + 0.04, 0.08, 0.28, out);
  }
}

/** Eine Patrone: sie setzt an (0) – und rutscht am Halter vorbei ins Rohr (1) */
export function shell(k: Kit, step: 0 | 1): void {
  const { t, out } = k;
  if (step === 0) k.burst('bandpass', 1100, 1.5, t, 0.07, 0.17, out, 1700);
  else {
    const p = 1 + (Math.random() - 0.5) * 0.08;
    k.burst('bandpass', 2500 * p, 2.6, t, 0.03, 0.42, out, 1400);
    k.tone('square', 300 * p, 170, t, 0.03, 0.13, out);
    k.tone('sine', 190 * p, 110, t, 0.05, 0.18, out);
    k.burst('bandpass', 3500, 5, t + 0.04, 0.015, 0.16, out);
  }
}

/** Die leere Hülse hüpft über den Boden: Pappe und Kunststoff, dumpf, nur der Messingboden klingt mit */
export function hop(k: Kit, vol: number, pitch: number): void {
  const { t, out } = k;
  k.burst('bandpass', 1050 * pitch, 2.2, t, 0.035, 0.3 * vol, out, 620);
  k.tone('triangle', 410 * pitch, 300, t, 0.04, 0.12 * vol, out);
  k.tone('sine', 2100 * pitch, 2060, t, 0.06, 0.025 * vol, out, 0.001);
}
