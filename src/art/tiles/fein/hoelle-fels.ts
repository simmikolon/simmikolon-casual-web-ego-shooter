// Feine Kacheln der Hölle, der Fels des Kraters: verbrannt, hochkant in Scherben gesprungen, dazwischen klaffen Spalten, in manchen steht noch die
// Glut. Am Rand jeder Kachel laufen Scherben und Spalten nach demselben Rauschen, in der Mitte nach dem eigenen (wie der Fels der Klamm,
// klamm-fels.ts): so stoßen Fels, Glutader, Gesichter und Schädel in jeder Reihenfolge ohne Naht aneinander.
import { Pix } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { cell, cloud } from '../../deko/werkzeug';
import { HEAT } from '../common';
import { HELLR } from '../hoelle';
import { T } from '../ids';
import { mitte, randgleich } from './klamm-fels';
import { Meissel, rauschen, zellen } from './meissel';
import { rund, type Fein } from './werk';

const BASE = 2.3;

/**
 * Scherben: hochkante Bruchflächen, n × ny je Kachel. Gibt [Ton der Fläche -1..1, Abstand zu ihrer Kante]; an den Enden einer Scherbe ist die Kante
 * weich, dort klafft nichts. (X, Y) = der Ort im verzogenen Muster. Wo das gemeinsame Muster des Randes aufhört, wandert: mal gleich, mal erst nach
 * zwanzig Punkten – sonst sähe man um jede Kachel einen Rahmen
 */
function scherbenfeld(gemein: number, eigen: number, n: number, ny: number): (x: number, y: number, X: number, Y: number) => [number, number] {
  const a = zellen(gemein, n, ny),
    b = zellen(eigen, n, ny),
    grenze = rauschen(9913, 6),
    zack = rauschen(9914, 21);
  return (x, y, X, Y) => {
    const innen = Math.min(x, 64 - x, y, 64 - y) > 1.5 + Math.max(0, grenze(x, y) - 0.25) * 26 + zack(x, y) * 3,
      s = innen ? eigen : gemein,
      [p, q, k, dx, dy] = innen ? b(X, Y) : a(X, Y);
    return [(cell(k, 1, 0, s) - 0.5) * 2 - dx * (cell(k, 2, 0, s) + 0.1) - dy * 0.5, q - p + Math.max(0, Math.abs(dy) - Math.abs(dx) * 1.2) * 0.5];
  };
}

/** Der Fels als Relief; wer etwas hineinsetzt, tut es, bevor er das Licht anmacht (kraterlicht). glut = wie heiß es in den Spalten ist: < 0 kalt */
export function kraterfels(seed: number, glut?: (x: number, y: number) => number): Meissel {
  const m = new Meissel([HELLR]);
  const zug = randgleich(9901, seed + 1, 4, 3),
    fein = randgleich(9902, seed + 2, 13, 9),
    korn = randgleich(9903, seed + 3, 27, 22),
    fleck = randgleich(9904, seed + 4, 4, 5),
    versatz = rauschen(9912, 7, 1),
    scherben = scherbenfeld(9965, seed + 5, 4, 2),
    splitter = scherbenfeld(9907, seed + 6, 11, 3),
    bruchk = scherbenfeld(9909, seed + 7, 15, 9);
  m.alle((x, y, i) => {
    // die Scherben stehen schief und keine endet auf der Höhe der nächsten, sonst liefe quer durch jede Wand eine Fuge
    const X = x + (zug(x, y) - 0.5) * 11 + (fein(x, y) - 0.5) * 2.4,
      Y = y + (zug(y, x) - 0.5) * 14 + (versatz(x, 0) - 0.5) * 50;
    const [G, g] = scherben(x, y, X, Y),
      [K, k] = splitter(x, y, X + 5, Y),
      [B, b] = bruchk(x, y, X, y);
    let h = 3 + G * 0.9 + K * 0.6 + B * 0.3;
    // Spalten: um die großen Scherben tief, um die kleinen nur hier und da eine Kerbe
    const klafft = zug(y + 9, x) > 0.34;
    if (g < 0.1 && klafft) h -= (1 - g / 0.1) * 3.4 + 0.6;
    else if (g < 0.16) h += 0.5;
    if (k < 0.045 && fein(y, x) > 0.6) h -= 1;
    if (b < 0.05 && fein(x + 20, y) > 0.7) h -= 0.6;
    if (korn(x, y) > 0.88) h -= 0.8;
    m.h[i] = h;
    m.ton[i] = G * (0.5 + mitte(x, y) * 0.35) + K * 0.55 + B * 0.3 + (fleck(x, y) > 0.62 ? 0.4 : fleck(x, y) < 0.36 ? -0.5 : 0);
    const t = glut ? glut(x, y) : -1;
    if (t <= 0) return;
    // die Glut steht im Spalt, in der Mitte am heißesten; der Stein daneben ist verkohlt
    const breit = 0.05 + Math.min(1, t) * 0.09,
      q = (1 - g / breit) * 2.2 + t * 2.6 - 1.4 + (korn(y, x) - 0.5) * 1.6;
    if (g < breit && q > -0.6) m.fest[i] = HEAT[clamp(Math.floor(q), 0, 4)];
    else if (g < breit + 0.1) m.ton[i] -= 1;
  });
  // Ruß läuft herab, in allen Kacheln an denselben Stellen
  m.fahnen(9911, -0.5, 0, 999, 0.28);
  return m;
}
export const kraterlicht = (m: Meissel): Pix => m.bild({ base: BASE, k: 1.05 });

/**
 * Glutader: in der Mitte der Kachel steht in den Spalten noch Glut, zu den Rändern hin ist sie erkaltet. Eine Wand hat davon oft mehrere; darum ist
 * nur ein kurzes Stück wirklich heiß – was von weitem ins Auge fällt, sähe man sonst überall
 */
function glutader(): Pix {
  const wo = rauschen(9932, 6);
  return kraterlicht(kraterfels(9931, (x, y) => 0.92 - Math.hypot((x - 33) / 25, (y - 33) / 29) + (wo(x, y) - 0.5) * 1.3));
}

/** Ein Kranz aus Zacken über die Kachel, die Zeilen 0 bis H. Je Zacke: Spitze (x, y), halbe Breite am Fuß, wohin sie sich neigt; dahinter ist es schwarz */
export function zacken(m: Meissel, H: number, Z: [number, number, number, number][], seed: number, schlank = 0.72): void {
  const flach = rauschen(seed, 11, 5),
    korn = rauschen(seed + 1, 25);
  m.feld(0, 0, 64, H, (x, y, i) => {
    m.h[i] = -4;
    m.ton[i] = 0;
    m.fest[i] = m.rampen[0][0];
    for (const [zx, zy, w, neig] of Z) for (const o of [-64, 0, 64]) {
      const t = (y - zy) / (H - zy);
      if (t < 0) continue;
      const u = x - zx - o + neig * t * 1.6,
        hw = w * t ** schlank + 0.4 + (flach(x, y) - 0.5) * 1.4;
      if (Math.abs(u) > hw) continue;
      // links die helle Flanke, rechts die dunkle, dazwischen der Grat
      const h = 4.4 + (1 - Math.abs(u) / hw) * hw * 0.55;
      if (h < m.h[i]) continue;
      m.h[i] = h - (korn(x, y) > 0.85 ? 1 : 0);
      m.ton[i] = (u < -hw * 0.1 ? 0.8 : -0.9) - Math.max(0, t - 0.75) * 2.4;
      m.fest[i] = -1;
    }
  });
}
/** Ein waagrechter Spalt um die Zeile y, r hoch, in dem es glimmt: mal steht die Glut darin, mal ist er schwarz. Am Rand der Kachel trifft er sich selbst */
export function glutnaht(m: Meissel, y0: number, r: number, seed: number, heiss = 0): void {
  m.feld(0, y0 - r - 3, 64, 2 * r + 6, (x, y, i) => {
    const d = Math.abs(y - y0 - (rund(x, 9, 0, seed) - 0.5) * 2.2);
    if (d > r + 1.4) return;
    m.h[i] = d > r ? Math.min(m.h[i], 1.2) : -1;
    if (d > r) return;
    const n = rund(x, 5, 0, seed + 1) * 0.6 + cloud(x / 2, y / 2, 0, seed + 2) * 0.4 + heiss;
    m.fest[i] = n > 0.4 ? HEAT[clamp(Math.floor((n - 0.4) * 9 - d * 0.6), 0, 4)] : m.rampen[0][0];
  });
}

/** Krone des Kraters: Zacken wie Fangzähne, keiner wie der andere; unter ihren Wurzeln ein Spalt, in dem es glimmt */
function krone(): Pix {
  const m = kraterfels(9941);
  zacken(m, 22, [[8, 0, 7.4, 1.6], [21, 7, 5, -1.2], [36, 1, 8.4, -2], [47, 13, 4, 1], [56, 3, 7, 1.6]], 9942);
  glutnaht(m, 24.5, 1.5, 9944);
  return kraterlicht(m);
}

/**
 * Stirn der Terrassen: oben die Kante aus behauenen, ausgetretenen Steinen, darunter der Fels. Mit `glut` steht sie in einem
 * breiten Streifen in den Spalten; am Rand trifft sie auf sich selbst, so läuft sie als eine einzige Ader um die ganze Terrasse
 */
function klippe(seed: number, glut: boolean): Pix {
  const wo = rauschen(9951, 5, 4),
    m = kraterfels(seed, glut ? (x, y) => 0.95 - Math.abs(y - 28) / 26 + (wo(x, y) - 0.5) * 1.7 : undefined);
  const kante = rauschen(9961, 9, 3);
  m.profil(0, [4.6, 5.6, 5.8, 5.8, 5.4, 4.6, 2.2, 0.2, 0.2], { ton: 0.5, seed: 91 });
  m.feld(0, 0, 64, 7, (x, y, i) => {
    // Steine der Kante, ungleich lang
    if ([9, 30, 45].some((f) => Math.abs(x - f - (kante(x, y) - 0.5) * 2) < 0.8)) (m.h[i] -= 2.4), (m.ton[i] -= 0.6);
    m.ton[i] += x < 9 || x > 45 ? 0.1 : x < 30 ? -0.4 : 0.3;
  });
  return kraterlicht(m);
}

export const hoelleFels: Fein = {
  [T.HELL_ROCK]: () => kraterlicht(kraterfels(9921)),
  [T.HELL_ROCK2]: () => kraterlicht(kraterfels(9926)),
  [T.HELL_VEIN]: glutader,
  [T.HELL_CROWN]: krone,
  [T.HELL_CLIFF]: () => klippe(9971, true),
  [T.HELL_LEDGE]: () => klippe(9976, false),
};
