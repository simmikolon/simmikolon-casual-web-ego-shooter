// Wie das Gerippe klingt: trocken. Man hört Knochen auf Stein klappern, wenn es rennt, und das ist nie weit weg. Bevor es schießt, spannt es durch –
// zwei harte Schläge, der zweite tiefer: Wer die hört, läuft. Das Maschinengewehr hämmert dunkler und langsamer als jede Waffe der Bande.
// Und wenn es zerfällt, klingt es wie ein umgekippter Korb voll Holz. Die Bausteine leiht audio.ts. vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Ein Knochen schlägt an einen anderen (oder auf den Stein): kurz, hohl, jedes Mal anders hoch */
const knuckle = (k: Kit, t: number, vol: number, low = 1): void => {
  const f = (820 + 900 * Math.random()) * low;
  k.tone('triangle', f, f * 0.82, t, 0.035, 0.34 * vol, k.out, 0.001);
  k.burst('bandpass', f * 2.1, 5, t, 0.022, 0.4 * vol, k.out);
};

/** Ein Schritt: die nackten Zehen auf dem Stein, und darüber klappert der Rest */
export const clack =
  (vol: number, beat: boolean) =>
  (k: Kit): void => {
    knuckle(k, k.t, 0.34 * vol, beat ? 0.8 : 1);
    knuckle(k, k.t + 0.03 + 0.03 * Math.random(), 0.16 * vol, 1.4);
    if (beat) k.burst('bandpass', 3900, 9, k.t + 0.02, 0.04, 0.06 * vol, k.out);
  };

/** Es bremst: die Hacken kratzen über den Stein */
export const skid =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 2300, 3, t, 0.2, 0.26 * vol, out, 1100);
    for (let i = 0; i < 3; i++) knuckle(k, t + 0.03 + i * 0.045, 0.2 * vol, 0.9);
  };

/** Es spannt durch: Ratsch – klack. Das ist die Warnung */
export const cock =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 1700, 3, t, 0.09, 0.6 * vol, out, 3400);
    k.tone('square', 640, 420, t, 0.03, 0.12 * vol, out, 0.001);
    k.tone('triangle', 1250, 1190, t + 0.02, 0.12, 0.1 * vol, out, 0.002);
    k.burst('lowpass', 2600, 1, t + 0.15, 0.05, 0.85 * vol, out, 500);
    k.tone('square', 310, 150, t + 0.15, 0.05, 0.3 * vol, out, 0.001);
    k.tone('triangle', 980, 930, t + 0.15, 0.16, 0.12 * vol, out, 0.002);
  };

/** Ein Schuss: dumpf und schwer, und der Verschluss schlägt mit */
export const hammer =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    const p = 0.94 + 0.12 * Math.random();
    k.burst('lowpass', 3000 * p, 0.7, t, 0.07, 0.42 * vol, out, 420);
    k.burst('bandpass', 1500 * p, 1.2, t, 0.045, 0.24 * vol, out, 700);
    k.tone('square', 150 * p, 52, t, 0.06, 0.2 * vol, out);
    k.tone('triangle', 1650 * p, 1500, t + 0.03, 0.03, 0.05 * vol, out, 0.001);
  };

/** Der letzte Schuss ist heraus: die Hülsen klingeln nach, und der Lauf knistert */
export const cooling =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < 5; i++) {
      const f = 3100 + 1500 * Math.random();
      k.tone('sine', f, f * 0.98, t + 0.05 + 0.4 * Math.random(), 0.07, 0.05 * vol, out, 0.001);
    }
    k.burst('highpass', 5200, 1, t + 0.05, 0.5, 0.05 * vol, out, 7600);
  };

/** Die Rolle: es poltert über die Schulter, und die Waffe schlägt mit auf */
export const tumble =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (const [i, d] of [0, 0.07, 0.13, 0.18, 0.26, 0.31, 0.42, 0.45].entries()) knuckle(k, t + d, (i % 3 ? 0.3 : 0.5) * vol, 0.75 + 0.05 * i);
    k.tone('sine', 130, 60, t + 0.16, 0.09, 0.24 * vol, out);
    k.burst('bandpass', 1900, 5, t + 0.2, 0.05, 0.24 * vol, out, 1300);
  };

/** Getroffen: ein Knochen bricht */
export const crackle =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('highpass', 1900, 1.2, t, 0.03, 0.5 * vol, out, 5200);
    knuckle(k, t, 0.5 * vol, 0.7);
    knuckle(k, t + 0.05, 0.26 * vol, 1.2);
  };

/** Das Fleisch reißt ab, nass, und was es hielt, klappert */
export const strip =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 1500, 2.4, t, 0.22, 0.6 * vol, out, 300);
    k.burst('bandpass', 700, 2, t + 0.05, 0.14, 0.3 * vol, out, 1900);
    for (let i = 0; i < 3; i++) knuckle(k, t + 0.12 + i * 0.05, 0.3 * vol);
  };

/** Es zerfällt: erst die Knie, dann alles, zuletzt der Schädel */
export const collapse =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < 14; i++) knuckle(k, t + 0.05 + i * 0.04 + 0.03 * Math.random(), (0.52 - 0.022 * i) * vol, 0.6 + 0.6 * Math.random());
    k.burst('lowpass', 900, 0.9, t + 0.2, 0.24, 0.3 * vol, out, 200);
  };

/** Die Waffe schlägt auf: das Einzige an ihm, das schwer ist */
export const clunk =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.tone('sine', 120, 45, t, 0.12, 0.44 * vol, out);
    k.burst('bandpass', 1400, 4, t, 0.05, 0.5 * vol, out, 800);
    k.tone('triangle', 720, 690, t, 0.22, 0.14 * vol, out, 0.002);
    k.burst('bandpass', 2300, 6, t + 0.11, 0.035, 0.24 * vol, out);
  };

/** Der Schädel kullert davon: immer kleinere Schläge */
export const bowl =
  (vol: number) =>
  (k: Kit): void => {
    let at = k.t;
    for (let i = 0; i < 6; i++) {
      k.tone('triangle', 420 - 12 * i, 330, at, 0.06, (0.4 - 0.05 * i) * vol, k.out, 0.001);
      k.burst('bandpass', 1300, 4, at, 0.025, (0.34 - 0.045 * i) * vol, k.out);
      at += 0.19 - 0.022 * i;
    }
  };

/** Kopfschuss: der Schädel zerspringt wie ein Krug */
export const jug =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('highpass', 1500, 0.8, t, 0.09, 0.7 * vol, out, 4200);
    k.tone('triangle', 520, 190, t, 0.08, 0.4 * vol, out, 0.001);
    for (let i = 0; i < 7; i++) knuckle(k, t + 0.06 + 0.24 * Math.random(), 0.3 * vol, 1.3);
  };
