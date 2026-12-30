// Die Rose des Beinhauses: das große Fenster in der Schauseite, das ganze Maßwerk aus Knochen. Seine zwölf Blätter
// stehen für die zwölf Fallgitter – oben ist Norden, wie auf dem Radar. In den Blättern sitzt gefärbtes Glas; welche Farbe
// es hat, entscheidet das Spiel (mechanics/orgel.ts). Wo Scherben fehlen, sieht man den Himmel.
//
// Bild und Spiel teilen sich hier die Maße: ROSE Bildpunkte breit und hoch (64 je Schritt), Blatt k zeigt nach k × 30° (0 = oben, im
// Uhrzeigersinn). Entworfen ist sie im halben Raster: die Maße in den Formeln zählen doppelte Bildpunkte.
import { emi, Pix, ramp, hex } from '../gfx/pix';
import { clamp } from '../core/util';
import { GREEN_EYES } from './schaedel';
import { BONE } from './tiles/common';
import { CHALK } from './tiles/ossuar';
import { Meissel, rauschen, type Quader } from './tiles/fein/meissel';
import { Gebein } from './deko/gebein';
import { abstand, ausschneiden } from './deko/masswerk';
import { Bildwerk, cell, cloud, plate, rot, type V3 } from './deko/werkzeug';

/** Kantenlänge in Bildpunkten (sechs Schritte) */
export const ROSE = 384;
export const PETALS = 12;
const C = ROSE / 4;
const OUT = hex('#07090a');

/** Halbe Breite eines Blatts im Abstand r von der Mitte (0 = dort ist keins) */
const petalHalf = (r: number): number => {
  const t = (r - 25) / 47;
  if (t <= 0 || t >= 1) return 0;
  // unten schmal, oben rund
  return Math.min(r * 0.2618 - 3.4, 13.5 * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.62) / 0.38) ** 2)));
};
/** In welchem Blatt liegt die Stelle (halbes Raster) – und wie weit vom Rand entfernt? */
function petalAt(x: number, y: number): { k: number; r: number; side: number; e: number } | null {
  const dx = x - C,
    dy = y - C;
  const r = Math.hypot(dx, dy);
  const a = Math.atan2(dx, -dy) / (Math.PI / 6);
  const k = ((Math.round(a) % PETALS) + PETALS) % PETALS;
  const side = Math.sin((a - Math.round(a)) * (Math.PI / 6)) * r;
  const e = petalHalf(r) - Math.abs(side);
  return e > 0 ? { k, r, side, e } : null;
}
/** kleine Rundfenster zwischen den Spitzen der Blätter */
const roundel = (x: number, y: number): number => {
  const a = Math.atan2(x - C, C - y) / (Math.PI / 6) - 0.5;
  const q = (Math.round(a) + 0.5) * (Math.PI / 6);
  return 4.6 - Math.hypot(x - C - Math.sin(q) * 74, y - C + Math.cos(q) * 74);
};

/** Das Maßwerk, ohne Glas: quadratisch, außen Mauerwerk mit einer Fischblase in jedem Zwickel */
export function roseFrame(): Pix {
  const N = ROSE;
  const hole = (X: number, Y: number): boolean => {
    const x = X / 2,
      y = Y / 2;
    if (petalAt(x, y) || roundel(x, y) > 0) return true;
    const u = Math.abs(x - C),
      v = Math.abs(y - C);
    return Math.hypot(u - 81, v - 81) < 6.2 || Math.hypot(u - 70, v - 84) < 2.8 || Math.hypot(u - 84, v - 70) < 2.8;
  };
  const { frei, d } = abstand(N, N, hole, 9);
  const m = new Meissel([CHALK, BONE], N, N);
  const Q: Quader[] = [];
  for (let r = 0; r < N / 32; r++) for (let c = -1; c < N / 64; c++) Q.push({ x: c * 64 + (r & 1 ? 32 : 0), y: r * 32, w: 64, h: 32 });
  m.quader(Q, 1701, { scharten: 1 });
  const korn = rauschen(1702, 26);
  m.alle((x, y, i) => {
    if (frei[i]) return void ((m.h[i] = -6), (m.ton[i] = 0));
    const dx = x / 2 - C,
      dy = y / 2 - C,
      r = Math.hypot(dx, dy);
    const w = Math.atan2(dx, -dy);
    if (r > 88) {
      // Gewände um die Fischblasen
      if (d[i] < 6) m.h[i] = d[i] < 1.6 ? 1.4 + d[i] : 3 + Math.sin(((d[i] - 1.6) / 4.4) * Math.PI) * 1.9;
      if (r < 89.4) m.h[i] = 0.6;
      return;
    }
    if (r > 81.6) {
      // der Wulst: aus Trommeln gesetzt
      const t = (r - 81.6) / 6.4,
        f = Math.abs((((w / (Math.PI / 12)) * 1 + 24) % 1) - 0.5) * r * 0.26 * 2;
      m.h[i] = 2 + Math.sin(t * Math.PI) * 4 - (f < 0.8 ? 1.8 : 0) - (korn(x, y) > 0.86 ? 1 : 0);
      m.ton[i] = (cell(Math.floor((w / (Math.PI / 12)) + 24), 1, 0, 1703) - 0.5) * 1.2;
      return;
    }
    m.stoff[i] = 1;
    if (d[i] < 5 && (r > 30 || roundel(x / 2, y / 2) > -4)) {
      // um jedes Fenster liegt eine Rippe
      m.h[i] = 2.4 + Math.sin((d[i] / 5) * Math.PI) * 3.4;
      m.ton[i] = 0.5 + (cloud(x / 5, y / 5, 0, 1704) - 0.5) * 1.6;
      return;
    }
    // Reihen von Gelenkköpfen, rings um die Mitte gelegt: jeder rund, in manchem sitzt noch die Grube
    const reihe = Math.floor(r / 5.4),
      n = Math.max(6, Math.round((r * Math.PI * 2) / 5.6)),
      q = ((w / (Math.PI * 2)) * n + n + (reihe & 1) * 0.5) % n,
      a = (q - Math.floor(q) - 0.5) * 11.2,
      b = (r / 5.4 - reihe - 0.5) * 10.8;
    const z = cell(Math.floor(q), reihe, 0, 1705),
      R = Math.hypot(a, b);
    m.h[i] = R < 5.3 ? 1.4 + Math.sqrt(28.1 - R * R) * 0.72 - (z > 0.62 && R < 2 ? 2.8 : 0) : 0;
    m.ton[i] = (z - 0.5) * 1.5 - (r < 32 ? 0.6 : 0);
  });
  const p = ausschneiden(m.bild({ ref: 3.2, base: 2.5 }), (i) => !!frei[i]);
  // die Mitte ist ein schwarzer Schacht
  for (let y = 140; y < 244; y++) for (let x = 140; x < 244; x++) {
    const r = Math.hypot(x + 0.5 - 192, y + 0.5 - 192);
    if (r < 49) p.set(x, y, r > 46.6 ? BONE[0] : cloud(x / 5, y / 5, 0, 1706) > 0.6 ? hex('#0d1010') : OUT);
  }
  // ---- was davor sitzt, ist echtes Gebein: Schenkelknochen als Stege, ein Kranz aus Schädeln, in der Mitte der große im Strahlenkranz
  const w = new Bildwerk();
  const G = new Gebein(w, BONE, 1, 1707, { dirt: 0.7 });
  const at = (r: number, a: number, z = 0): V3 => [Math.sin(a) * r * 2, Math.cos(a) * r * 2, z];
  for (let k = 0; k < PETALS; k++) {
    const a = (k + 0.5) * (Math.PI / 6);
    G.shaft(at(28.5, a), at(65, a), 3.5, [0, 0, 1]);
  }
  for (let k = 0; k < 24; k++) {
    const a = (k + 0.5) * (Math.PI / 12);
    const c = at(84.8, a, 4);
    G.schaedel(rot((cell(k, 1, 0, 1708) - 0.5) * 50, 6, (cell(k, 2, 0, 1708) - 0.5) * 24), [c[0], c[1] - 6, c[2]], 1.06, { lose: true, gaps: [k % 6] });
  }
  for (let k = 0; k < 24; k++) {
    const a = k * (Math.PI / 12);
    G.shaft(at(15.4, a, 2), at(k & 1 ? 22 : 24.4, a, 2), 1.7, [0, 0, 1]);
  }
  G.schaedel(rot(0, 7, 0), [0, -23, 14], 4, { jaw: 0.34, gaps: [2, 7], glow: GREEN_EYES, hole: [2.2, 9.6, 1.6, 1.2] });
  p.blit(plate(w, N, N, { ax: 192, ay: 192 }), 0, 0);
  return p;
}

export interface Petal {
  pix: Pix;
  /** Lage im Bild */
  x: number;
  y: number;
}
/** Das Glas eines Blatts, weiß und leuchtend – das Spiel färbt es. Bleiruten bleiben dunkel, ein Teil der Scherben fehlt. */
export function rosePetal(k: number): Petal {
  return (petals[k] ??= cutPetal(k));
}
const petals: Petal[] = [];
function cutPetal(k: number): Petal {
  let x0 = ROSE,
    y0 = ROSE,
    x1 = 0,
    y1 = 0;
  for (let y = 0; y < ROSE; y++) for (let x = 0; x < ROSE; x++) if (petalAt((x + 0.5) / 2, (y + 0.5) / 2)?.k === k) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x + 1);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y + 1);
  }
  const pix = new Pix(x1 - x0, y1 - y0);
  const G = ramp('#2e2e2e', '#565656', '#8a8a8a', '#c4c4c4', '#f6f6f6').map((c) => emi(c));
  // eine Scherbe ist ganz fort, von der daneben steht noch der Rand
  const fort = 1 + Math.floor(cell(k, 1, 0, 1711) * 3),
    seite = cell(k, 2, 0, 1711) > 0.5 ? 1 : 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const q = petalAt((x + 0.5) / 2, (y + 0.5) / 2);
    if (q?.k !== k) continue;
    // Reihen, nach außen gewölbt; ab der zweiten sind es zwei Scherben, ganz außen sitzt ein runder Knopf aus Glas
    const knopf = Math.hypot(q.side, q.r - 60) * 2;
    const v = (q.r - 25 + (q.side * q.side) / 40) / 9.5,
      row = Math.floor(v),
      col = row > 0 ? (q.side > 0 ? 1 : 0) : 0;
    let id = row * 2 + col,
      an = Math.min((v - row) * 19, (row + 1 - v) * 19, row > 0 ? Math.abs(q.side) * 2 : 9, q.e * 2 + 0.6);
    if (knopf < 12) {
      id = 20;
      an = 12 - knopf;
    } else an = Math.min(an, knopf - 12);
    if (an < 0.9) {
      pix.set(x - x0, y - y0, OUT);
      continue;
    }
    const zack = 2.6 + 4 * cloud(x / 2.4, y / 2.4, k, 1712);
    if (id === fort * 2 + seite && an > 1.3) continue;
    if (id === fort * 2 + 1 - seite && an > zack) {
      // der Bruch glänzt
      if (an < zack + 1) pix.set(x - x0, y - y0, G[4]);
      continue;
    }
    let t = 1.3 + cell(id, k, 0, 1713) * 1.5 + (cloud(x / 6 + id, y / 15, k, 1714) - 0.5) * 1.5 + (id === 20 ? 1.4 - knopf * 0.09 : 0);
    if (an < 2) t -= 0.9;
    // Ruß und Vogeldreck laufen herab; Blasen im Glas
    if (cloud(x / 2, y / 12, k, 1715) > 0.72) t -= 0.9;
    if (cloud(x / 1.5, y / 1.5, k, 1716) > 0.87) t += 1.2;
    pix.set(x - x0, y - y0, G[clamp(Math.floor(t), 0, 4)]);
  }
  return { pix, x: x0, y: y0 };
}
