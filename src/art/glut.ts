// Woraus die Glut gemalt wird: kein fertiges Bild, sondern vier Felder aus Zahlen je Bildpunkt. Welche Farbe daraus wird, entscheidet der
// Shader in jedem Bild neu (gfx/glut.ts) – darum wandert die Hitze, Adern schwellen an und Risse gehen auf und wieder zu, ohne dass die
// Bildpunkte verschwimmen. Das Muster kachelt erst nach vier Schritten und ist so fein wie die feinen Kacheln (64 Bildpunkte je Schritt).
//
// Lage 0, die Fläche: r = wie heiß (Adern), g = Relief der Kruste, b = Haarrisse, a = Schlieren, die in den Adern treiben
// Lage 1, der Fall:   r = breite Strähnen, g = dünne Fäden, b = Fetzen erkalteter Haut, a = wie sich die Strähnen winden
import { clamp } from '../core/util';
import { tileNoise } from './tiles/common';

/** Kantenlänge des Musters in Bildpunkten, und so viele Stufen für die Ferne hat es */
export const GLUT = 256;
export const GLUT_STUFEN = 5;
/** r der Fläche: Hitze von -1.2 bis 1.2 */
export const HITZE = 1.2;

type Feld = (u: number, v: number) => number;
const byte = (v: number): number => Math.round(clamp(v, 0, 1) * 255);

function flaeche(put: (x: number, y: number, r: number, g: number, b: number, a: number) => void): void {
  const n1 = tileNoise(301, 15, 15),
    n2 = tileNoise(302, 30, 30),
    n3 = tileNoise(306, 64, 64),
    gross = tileNoise(309, 5, 5),
    w1 = tileNoise(303, 12, 12),
    w2 = tileNoise(304, 12, 12),
    korn = tileNoise(305, 128, 128),
    buckel = tileNoise(308, 44, 44),
    falten = tileNoise(311, 90, 26),
    riss = tileNoise(307, 27, 27),
    riss2 = tileNoise(312, 52, 52),
    s1 = tileNoise(313, 40, 40),
    s2 = tileNoise(314, 84, 84);
  // Stricklava: Falten, die sich mit der Strömung krümmen, dazu Buckel und Korn
  const ruecken: Feld = (u, v) => {
    const k = (gross(u + 0.31, v) - 0.5) * 0.3;
    return buckel(u, v) * 0.42 + falten(u + k, v + (w1(u, v) - 0.5) * 0.09) * 0.36 + korn(u, v) * 0.22;
  };
  const e = 1.5 / GLUT;
  for (let y = 0; y < GLUT; y++) for (let x = 0; x < GLUT; x++) {
    const u = (x + 0.5) / GLUT,
      v = (y + 0.5) / GLUT;
    const wu = u + (w1(u, v) - 0.5) * 0.1,
      wv = v + (w2(u, v) - 0.5) * 0.1;
    const n = n1(wu, wv) * 0.62 + n2(wu, wv) * 0.31 + n3(wu, wv) * 0.07;
    // wo gross hoch ist, liegen die Adern dicht und breit; wo es tief ist, treiben große Schollen
    const g = gross(u, v);
    const ader = 1 - Math.abs(n - 0.5) * (13 - 4.6 * g) + (korn(u, v) - 0.5) * 0.14 + (g - 0.5) * 0.3;
    const ab = korn(u, v) - 0.5;
    const r = Math.min(Math.abs(riss(u + ab * 0.008, v) - 0.5), Math.abs(riss2(u, v + ab * 0.006) - 0.5) * 1.7 + 0.01);
    const relief = 0.5 - (ruecken(u, v) - ruecken(u - e, v - e)) * 1.7;
    put(x, y, (ader / HITZE + 1) / 2, relief, 1 - r * 11, s1(u, v) * 0.6 + s2(u, v) * 0.4);
  }
}

function fall(put: (x: number, y: number, r: number, g: number, b: number, a: number) => void): void {
  const lang = tileNoise(321, 26, 3),
    blob = tileNoise(322, 11, 6),
    schmal = tileNoise(323, 58, 7),
    faden = tileNoise(324, 118, 10),
    haut = tileNoise(325, 74, 13),
    haut2 = tileNoise(326, 30, 9),
    wind = tileNoise(327, 10, 9);
  for (let y = 0; y < GLUT; y++) for (let x = 0; x < GLUT; x++) {
    const u = (x + 0.5) / GLUT,
      v = (y + 0.5) / GLUT;
    put(x, y, lang(u, v) * 0.66 + blob(u, v) * 0.34, schmal(u, v) * 0.56 + faden(u, v) * 0.44, haut(u, v) * 0.62 + haut2(u, v) * 0.38, wind(u, v));
  }
}

let fertig: Uint8Array[] | null = null;

/** Beide Lagen hintereinander, je Stufe ein Feld. In der Ferne gewinnt das Heiße: sonst verschwänden die Adern zuerst. */
export function glutMuster(): Uint8Array[] {
  if (fertig) return fertig;
  const erst = new Uint8Array(GLUT * GLUT * 4 * 2);
  [flaeche, fall].forEach((malen, lage) =>
    malen((x, y, r, g, b, a) => {
      const k = (lage * GLUT * GLUT + y * GLUT + x) * 4;
      erst[k] = byte(r);
      erst[k + 1] = byte(g);
      erst[k + 2] = byte(b);
      erst[k + 3] = byte(a);
    }),
  );
  const out = [erst];
  for (let s = 1, w = GLUT / 2; s < GLUT_STUFEN; s++, w /= 2) {
    const von = out[s - 1],
      zu = new Uint8Array(w * w * 4 * 2);
    for (let l = 0; l < 2; l++) for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) {
      const at = (i: number, j: number): number => von[((l * w * 2 + y * 2 + j) * w * 2 + x * 2 + i) * 4 + c];
      const q = [at(0, 0), at(1, 0), at(0, 1), at(1, 1)];
      const mittel = (q[0] + q[1] + q[2] + q[3]) / 4;
      zu[((l * w + y) * w + x) * 4 + c] = Math.round(l === 0 && (c === 0 || c === 2) ? mittel * 0.55 + Math.max(...q) * 0.45 : mittel);
    }
    out.push(zu);
  }
  return (fertig = out);
}
