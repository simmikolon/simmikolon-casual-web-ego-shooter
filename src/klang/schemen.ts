// Wie der Schemen klingt: Er tanzt noch, also spielt es auch noch. Eine Spieluhr im Dreivierteltakt geht mit ihm, leise und eine Spur verstimmt, und
// auf jede Eins klingeln die Schellen. Nimmt er die Maske ab, reißt es einem die Luft weg; bricht sie, knackt Holz. Fällt er, klappert eine Maske auf
// den Boden – mehr war er nicht.
// Das Wispern, mit dem er näher wieder erscheint, und die Kälte seiner Berührung stehen in audio.ts (wraith, chillTouch). Die Bausteine leiht audio.ts.
// vol: 0..1 je nach Nähe.
import type { Kit } from '../audio';

/** Sein Walzer: acht Takte, drei Schläge (Halbtöne über dem Grundton, null = Pause); auf der Eins der Bass */
const TUNE: (number | null)[] = [12, 15, 19, 20, 19, 15, 14, 17, 20, 19, null, 15, 17, 14, 11, 12, 15, 8, 10, 14, 11, 12, null, null];
const BASS = [0, 0, 5, 0, 7, -4, 7, 0];
export const BEATS = TUNE.length;
const hz = (semi: number): number => 294 * 2 ** (semi / 12);

/** Ein Schlag aus der Spieluhr: der n-te. off = so verstimmt ist sie (jeder hat seine eigene) */
export const chime =
  (vol: number, n: number, off = 0) =>
  (k: Kit): void => {
    const { t, out } = k;
    const beat = ((n % BEATS) + BEATS) % BEATS,
      note = TUNE[beat];
    const det = 1 + 0.006 * off;
    if (note !== null) {
      const f = hz(note + 12) * det;
      k.tone('sine', f, f * 0.998, t, 0.5, 0.075 * vol, out);
      k.tone('triangle', f * 3.01, f * 3, t, 0.09, 0.02 * vol, out);
      k.burst('bandpass', 5200, 8, t, 0.012, 0.05 * vol, out);
    }
    if (beat % 3 === 0) {
      const f = hz(BASS[beat / 3]) * det;
      k.tone('sine', f, f, t, 0.6, 0.06 * vol, out);
    }
  };

/** Die Schellen am Gürtel: ein kurzes Rasseln, n Stück */
export const jingle =
  (vol: number, n = 4) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < n; i++) {
      const at = t + i * 0.021 + 0.012 * Math.random(),
        f = 3400 + 2300 * Math.random();
      k.tone('sine', f, f * 0.99, at, 0.1, 0.026 * vol, out);
      k.burst('highpass', 6800, 0.8, at, 0.02, 0.05 * vol, out);
    }
  };

/** Er nimmt die Maske ab: ein Band schnappt, und dann zieht es einem den Atem aus der Brust – es wird immer höher, bis er zugreift */
export const unmask =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 2100, 5, t, 0.03, 0.3 * vol, out);
    k.burst('bandpass', 260, 2.4, t + 0.03, 0.44, 0.55 * vol, out, 2600);
    k.tone('sine', 98, 196, t + 0.04, 0.42, 0.24 * vol, out, 0.3);
    k.tone('sine', 104, 220, t + 0.04, 0.42, 0.16 * vol, out, 0.3);
  };

/** Die Handschuhe fahren durch die Luft (und schließen sich) */
export const stroke =
  (vol: number, both: boolean) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 1900, 1.4, t, 0.16, 0.34 * vol, out, 500);
    if (both) k.burst('lowpass', 1300, 1, t + 0.07, 0.07, 0.6 * vol, out, 300);
    jingle(vol * 0.9, 3)(k);
  };

/** Er löst sich auf: Stoff, der aus allen Nähten geht */
export const unstitch =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (let i = 0; i < 6; i++) k.burst('bandpass', 1500 + 420 * i, 2.2, t + i * 0.036, 0.05, 0.2 * vol, out);
    k.burst('highpass', 3000, 0.7, t + 0.05, 0.26, 0.1 * vol, out, 7000);
  };

/** Die Maske bricht */
export const splitMask =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 1250, 3, t, 0.05, 0.8 * vol, out, 700);
    k.burst('bandpass', 2700, 5, t + 0.02, 0.04, 0.5 * vol, out);
    k.tone('triangle', 420, 160, t, 0.09, 0.2 * vol, out);
    k.tone('sine', 1180, 1140, t + 0.05, 0.5, 0.05 * vol, out);
    jingle(vol, 5)(k);
  };

/** Eine Maske fällt auf Stein: hohles Holz, das noch zweimal aufspringt (late = Sekunden, bis sie da ist) */
export const clack =
  (vol: number, late = 0, pitch = 1) =>
  (k: Kit): void => {
    const { t, out } = k;
    for (const [at, v] of [[0, 1], [0.11, 0.5], [0.18, 0.28], [0.225, 0.14]]) {
      k.burst('bandpass', 900 * pitch, 6, t + late + at, 0.035, 0.75 * v * vol, out);
      k.tone('triangle', 610 * pitch, 470 * pitch, t + late + at, 0.055, 0.22 * v * vol, out);
    }
  };

/** Sie kreiselt auf der Kante, immer schneller und flacher, bis sie liegt */
export const spinDown =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    let at = 0,
      gap = 0.13;
    for (let i = 0; i < 17 && at < 1.1; i++) {
      k.burst('bandpass', 1000 + 26 * i, 8, t + at, 0.022, 0.34 * vol * (1 - i / 22), out);
      k.tone('triangle', 560 + 14 * i, 520, t + at, 0.03, 0.09 * vol * (1 - i / 22), out);
      at += gap;
      gap *= 0.88;
    }
  };

/** Die Fäden sind durchgeschnitten: vier Saiten, eine nach der anderen */
export const severed =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    [19, 12, 8, 3].forEach((s, i) => {
      const f = hz(s);
      k.burst('highpass', 3500, 0.7, t + i * 0.05, 0.02, 0.24 * vol, out);
      k.tone('sawtooth', f, f * 0.5, t + i * 0.05, 0.24, 0.07 * vol, out);
      k.tone('triangle', f * 2, f * 0.94, t + i * 0.05, 0.3, 0.09 * vol, out);
    });
  };

/** Ein leeres Kostüm sackt zusammen: Stoff, und zuletzt die Schellen */
export const empty =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('lowpass', 1100, 0.8, t, 0.26, 0.6 * vol, out, 160);
    k.burst('bandpass', 2400, 1, t + 0.03, 0.2, 0.12 * vol, out, 700);
    jingle(vol * 1.4, 7)(k);
  };

/** Es war immer nur das Kostüm: es platzt, und Konfetti regnet */
export const confetti =
  (vol: number) =>
  (k: Kit): void => {
    const { t, out } = k;
    k.burst('bandpass', 800, 0.8, t, 0.09, 0.9 * vol, out, 2600);
    k.burst('highpass', 4200, 0.6, t + 0.05, 0.6, 0.12 * vol, out, 1800);
    for (let i = 0; i < 9; i++) k.tone('sine', 2600 + 2700 * Math.random(), 2600, t + 0.05 + i * 0.05 * Math.random() * 2, 0.12, 0.03 * vol, out);
  };
