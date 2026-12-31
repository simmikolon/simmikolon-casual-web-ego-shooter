// Der Mond über dem Klosterhof: Krater, Meere, Risse, und wer länger hinsieht, dem schaut ein Schädel entgegen. Es gibt ihn zweimal: heil und,
// wenn der Fürst kommt, aufgerissen. Dazwischen liegt eine Karte, die sagt, wann welcher Punkt umspringt (der Riss frisst sich von innen nach außen).
import { clamp } from '../../../core/util';
import { rausch, stufe } from '../feld';
import { MOND } from './masse';

/** Halbmesser in Himmelspunkten */
const R = 21.5;
const M = (MOND - 1) / 2;
/** Der Schädel hängt etwas schief */
const NEIGE = 0.13;

/** Krater: Ort und Halbmesser (Mondradien), Tiefe */
const KRATER = [
  [-0.52, 0.66, 0.15, 0.8],
  [0.1, 0.8, 0.12, 0.7],
  [0.42, 0.62, 0.19, 0.9],
  [-0.12, 0.52, 0.09, 0.7],
  [-0.84, 0.22, 0.11, 0.8],
  [0.82, 0.12, 0.13, 0.7],
  [-0.76, -0.3, 0.13, 0.7],
  [0.7, -0.36, 0.1, 0.8],
  [-0.36, -0.82, 0.12, 0.7],
  [0.44, -0.76, 0.14, 0.8],
  [0.16, 0.34, 0.06, 0.6],
  [-0.3, 0.86, 0.06, 0.6],
] as const;

/** Höhe des Bodens: Kraterränder stehen auf, ihr Grund liegt tief */
function boden(x: number, y: number): number {
  let h = (rausch(x * 5 + 20, y * 5 + 20, 99, 3) - 0.5) * 0.1 + (rausch(x * 11 + 20, y * 11 + 20, 99, 4) - 0.5) * 0.06;
  for (const [kx, ky, r, t] of KRATER) {
    const d = Math.hypot(x - kx, y - ky) / r;
    if (d < 1.5) h += t * r * (d < 1 ? 0.55 * (d * d * 1.5 - 1) : 0.28 * (1.5 - d) * 2);
  }
  return h;
}

const oval = (x: number, y: number, cx: number, cy: number, rx: number, ry: number): number => Math.hypot((x - cx) / rx, (y - cy) / ry);

/** Augenhöhle links oder rechts: < 1 = darin */
function auge(x: number, y: number): number {
  const s = x < 0 ? -1 : 1;
  // (außen hängen sie tiefer: der Blick wird böse)
  const Y = y - 0.02 + (Math.abs(x) - 0.36) * 0.34 * (y > 0.02 ? -1 : 0.4);
  return oval(x, Y, s * 0.37, 0, 0.255, 0.215);
}

/** Das Gesicht: wie dunkel das Gestein hier ist, 0..1 */
function schaedel(X: number, Y: number): number {
  const c = Math.cos(NEIGE),
    s = Math.sin(NEIGE);
  const x = X * c + Y * s,
    y = Y * c - X * s;
  const n = (rausch(x * 7 + 40, y * 7 + 40, 99, 5) - 0.5) * 0.9;
  let d = stufe(1.3, 0.7, auge(x, y) + n * 0.6);
  // Nase: ein umgekehrtes Herz
  const nase = Math.min(oval(x, y, -0.065, -0.31, 0.075, 0.12), oval(x, y, 0.065, -0.31, 0.075, 0.12), oval(x, y, 0, -0.23, 0.06, 0.11));
  d = Math.max(d, 0.95 * stufe(1.25, 0.8, nase + n * 0.4));
  // eingefallene Wangen und Schläfen
  d = Math.max(d, 0.5 * stufe(1.2, 0.6, oval(x, y, x < 0 ? -0.56 : 0.56, -0.44, 0.17, 0.2) + n));
  // Zähne: eine Reihe dunkler Fugen unter der Nase, darunter der Spalt des Mundes
  if (Math.abs(x) < 0.42) {
    // (die Mundwinkel hängen: kein Lächeln)
    const biegung = y + 0.57 + x * x * 0.55;
    if (Math.abs(biegung) < 0.13) d = Math.max(d, 0.75 * stufe(0.42, 0.3, Math.abs(((x / 0.115 + 20.5) % 1) - 0.5) < 0.17 ? 0 : 1));
    d = Math.max(d, 0.7 * stufe(0.055, 0.02, Math.abs(biegung)));
  }
  return clamp(d, 0, 1);
}

/** Der große Riss: wo er auf Höhe y liegt */
const BRUCH = [
  [1.1, 0.2],
  [0.78, 0.1],
  [0.6, 0.2],
  [0.36, -0.02],
  [0.18, 0.07],
  [-0.08, -0.05],
  [-0.3, 0.06],
  [-0.5, -0.08],
  [-0.72, 0.09],
  [-1.1, 0.0],
];
function bruch(y: number): number {
  for (let i = 1; i < BRUCH.length; i++) {
    const [y0, x0] = BRUCH[i - 1],
      [y1, x1] = BRUCH[i];
    if (y >= y1) return x0 + ((x1 - x0) * (y0 - y)) / (y0 - y1);
  }
  return 0;
}
/** Nebenrisse: Strecken in Mondradien */
const ADERN = [
  [0.2, 0.6, 0.55, 0.72, 0.8, 0.5],
  [-0.02, 0.36, -0.3, 0.42, -0.5, 0.7],
  [0.6, 0.0, 0.8, -0.12, 0.95, -0.05],
  [-0.6, -0.02, -0.78, 0.12, -0.96, 0.05],
  [-0.08, -0.5, -0.36, -0.6, -0.5, -0.8],
  [0.09, -0.72, 0.4, -0.66, 0.6, -0.5],
];
const strecke = (x: number, y: number, ax: number, ay: number, bx: number, by: number): number => {
  const dx = bx - ax,
    dy = by - ay;
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
};
const ader = (x: number, y: number): number => Math.min(...ADERN.map(([a, b, c, d, e, f]) => Math.min(strecke(x, y, a, b, c, d), strecke(x, y, c, d, e, f))));

/** Helligkeit des Gesteins 0..1, oder −1: da ist kein Mond */
function gestein(x: number, y: number): number {
  const rr = x * x + y * y;
  if (rr > 1) return -1;
  const z = Math.sqrt(1 - rr),
    e = 0.05;
  // Licht von links oben: rechts unten versinkt die Kugel weich im Schatten
  const gx = boden(x + e, y) - boden(x - e, y),
    gy = boden(x, y + e) - boden(x, y - e);
  const nx = x - gx * 3.6,
    ny = y - gy * 3.6,
    l = Math.hypot(nx, ny, z);
  const licht = clamp((nx * -0.5 + ny * 0.5 + z * 0.72) / l + 0.1, 0, 1);
  // Meere: große dunkle Flecken, in denen sich das Gesicht versteckt
  const meer = stufe(0.42, 0.64, rausch(x * 2.9 + 31, y * 2.9 + 30, 99, 6) * 0.7 + rausch(x * 7 + 31, y * 7 + 30, 99, 7) * 0.3) * 0.34;
  const dunkel = schaedel(x, y);
  return clamp((0.1 + 0.9 * licht) * (1 - meer) * (1 - 0.56 * dunkel), 0.05, 1);
}

export interface Mondpunkt {
  /** Helligkeit des Gesteins, −1 = kein Mond */
  heil: number;
  /** ab diesem Stand des Blutmonds (0..1) gilt hier das aufgerissene Bild */
  ab: number;
  offen: number;
  /** Glut im Riss und in den Augenhöhlen */
  glut: number;
}

export function mond(i: number, j: number): Mondpunkt {
  const x = (i - M) / R,
    y = (j - M) / R;
  const heil = gestein(x, y);
  // ---- aufgerissen: zwei Hälften sind auseinandergerückt, dazwischen glüht das Innere
  // (oben klafft er weit, unten hängen sie fast noch zusammen)
  const L = [x + (1.5 + 1.1 * y) / R, y + 0.4 / R],
    dreh = -0.1,
    rx = x - 2.6 / R,
    ry = y + 1.2 / R;
  const Q = [rx * Math.cos(dreh) - ry * Math.sin(dreh), ry * Math.cos(dreh) + rx * Math.sin(dreh)];
  const wild = (rausch(x * 14 + 60, y * 14 + 60, 99, 8) - 0.5) * 0.06;
  let offen = -1,
    glut = 0,
    p = L;
  const links = L[0] - bruch(L[1]) + wild,
    rechts = Q[0] - bruch(Q[1]) + wild;
  if (links < 0) offen = gestein(L[0], L[1]);
  if (offen < 0 && rechts > 0) {
    offen = gestein(Q[0], Q[1]);
    p = Q;
  }
  const rand = offen < 0 ? 0 : p === L ? -links : rechts;
  if (offen >= 0) {
    // Bruchkante: erst hell angestrahlt, dahinter Ruß
    if (rand < 0.05) glut = 0.42;
    else if (rand < 0.12) offen *= 0.45;
    const c = Math.cos(NEIGE),
      s = Math.sin(NEIGE);
    const a = auge(p[0] * c + p[1] * s, p[1] * c - p[0] * s);
    glut = Math.max(glut, stufe(0.86, 0.2, a + wild * 2));
    const f = ader(p[0], p[1]) + wild * 0.5;
    if (f < 0.035) glut = Math.max(glut, 0.5);
    else if (f < 0.08) offen *= 0.6;
  } else if (x * x + y * y < 1.02) {
    // das Innere: am heißesten in der Mitte des Spalts
    offen = 0.1;
    glut = clamp(0.62 + 5 * Math.min(links, -rechts), 0.55, 1);
  }
  // Splitter treiben aus dem Spalt
  for (const [sx, sy, sr] of [[0.3, 1.13, 0.06], [0.14, 1.24, 0.035], [0.12, -1.12, 0.055], [0.26, -1.2, 0.035], [1.2, 0.34, 0.045], [1.14, -0.42, 0.055], [-1.12, 0.5, 0.04]]) {
    const d = Math.abs(x - sx) + Math.abs(y - sy) * 0.8;
    if (d < sr * 1.5 && offen < 0) {
      offen = 0.62 - (x - sx + (sy - y)) * 5;
      glut = 0;
    }
  }
  // ---- wann es umspringt: am Riss und tief in den Augen zuerst
  const weg = Math.min(Math.abs(x - bruch(y)), ader(x, y) * 1.3 + 0.25, Math.max(0, auge(x, y) - 0.2) * 0.35 + 0.18);
  const ab = clamp(0.12 + weg * 0.85 + (rausch(x * 7 + 80, y * 7 + 80, 99, 9) - 0.5) * 0.16, 0.05, 0.86);
  return { heil, ab, offen: offen < 0 ? -1 : clamp(offen, 0.03, 1), glut };
}
