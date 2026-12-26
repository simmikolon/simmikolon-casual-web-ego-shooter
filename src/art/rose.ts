// Die Rose des Beinhauses: das große Fenster in der Schauseite, das ganze Maßwerk aus Knochen. Seine zwölf Blätter
// stehen für die zwölf Fallgitter – oben ist Norden, wie auf dem Radar. In den Blättern sitzt gefärbtes Glas; welche Farbe
// es hat, entscheidet das Spiel (mechanics/orgel.ts). Zwischen den Scherben sieht man den Himmel.
//
// Bild und Spiel teilen sich hier die Maße: ROSE Pixel breit und hoch, Blatt k zeigt nach k × 30° (0 = oben, im Uhrzeigersinn).
import { Pix, ramp, hex, type Col } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';
import { GREEN_EYES, drawSkull } from './schaedel';
import { BONE } from './tiles/common';
import { CHALK } from './tiles/ossuar';

/** Kantenlänge in Pixeln (sechs Schritte) */
export const ROSE = 192;
export const PETALS = 12;
const C = ROSE / 2;
const OUT = hex('#07090a');

/** Halbe Breite eines Blatts im Abstand r von der Mitte (0 = dort ist keins) */
const petalHalf = (r: number): number => {
  const t = (r - 25) / 47;
  if (t <= 0 || t >= 1) return 0;
  // unten schmal, oben rund
  return Math.min(r * 0.2618 - 3.4, 13.5 * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.62) / 0.38) ** 2)));
};
/** In welchem Blatt liegt der Pixel – und wie weit vom Rand entfernt? */
function petalAt(x: number, y: number): { k: number; r: number; side: number; e: number } | null {
  const dx = x + 0.5 - C,
    dy = y + 0.5 - C;
  const r = Math.hypot(dx, dy);
  const a = Math.atan2(dx, -dy) / (Math.PI / 6);
  const k = ((Math.round(a) % PETALS) + PETALS) % PETALS;
  const side = Math.sin((a - Math.round(a)) * (Math.PI / 6)) * r;
  const e = petalHalf(r) - Math.abs(side);
  return e > 0 ? { k, r, side, e } : null;
}
/** kleine Rundfenster zwischen den Spitzen der Blätter */
const roundel = (x: number, y: number): number => {
  const dx = x + 0.5 - C,
    dy = y + 0.5 - C;
  const a = Math.atan2(dx, -dy) / (Math.PI / 6) - 0.5;
  const q = (Math.round(a) + 0.5) * (Math.PI / 6);
  return 4.6 - Math.hypot(dx - Math.sin(q) * 74, dy + Math.cos(q) * 74);
};

/** Das Maßwerk, ohne Glas: quadratisch, außen Mauerwerk mit einer Fischblase in jedem Zwickel */
export function roseFrame(): Pix {
  const p = new Pix(ROSE, ROSE);
  const rng = mulberry32(1701);
  const hole = (x: number, y: number): boolean => {
    if (petalAt(x, y) || roundel(x, y) > 0) return true;
    const u = Math.abs(x + 0.5 - C),
      v = Math.abs(y + 0.5 - C);
    return Math.hypot(u - 81, v - 81) < 6.2 || Math.hypot(u - 70, v - 84) < 2.8 || Math.hypot(u - 84, v - 70) < 2.8;
  };
  for (let y = 0; y < ROSE; y++) {
    for (let x = 0; x < ROSE; x++) {
      if (hole(x, y)) continue;
      const dx = x + 0.5 - C,
        dy = y + 0.5 - C;
      const r = Math.hypot(dx, dy);
      // Kanten zum Glas: oben links liegen sie im Schatten, unten rechts im Licht
      const lit = hole(x, y - 1) || hole(x - 1, y),
        dark = hole(x, y + 1) || hole(x + 1, y);
      let c: Col;
      if (r > 88) {
        const course = Math.floor(y / 16),
          joint = y % 16 === 15 || (x + (course & 1) * 16) % 32 === 31;
        c = CHALK[joint ? 0 : clamp(2 + (y % 16 === 0 ? 1 : 0) + (rng() < 0.1 ? 1 : 0) - (rng() < 0.12 ? 1 : 0) + (lit ? 1 : 0), 0, 5)];
      } else {
        // äußerer Wulst, dann Knochen
        const ring = r > 82 ? 1 - Math.abs(r - 85) / 3 : 0;
        if (ring > 0) c = CHALK[clamp(Math.round(2 + ring * 3 - (dx + dy) / 130), 0, 5)];
        else {
          // Reihen von Gelenkköpfen, rings um die Mitte gelegt
          const row = Math.floor(r / 4.2),
            q = (Math.atan2(dx, -dy) * r) / 4.6 + (row & 1) * 0.5;
          const f = q - Math.floor(q),
            g = r / 4.2 - row;
          const knob = f < 0.16 || g < 0.2 ? 1 : f < 0.55 && g > 0.5 ? 4 : 3;
          c = BONE[clamp((lit ? 5 : dark ? 1 : knob) + (rng() < 0.08 ? -1 : 0), 0, 5)];
        }
      }
      p.set(x, y, c);
    }
  }
  // Stege zwischen den Blättern: Schenkelknochen, dazwischen Gelenke; Bögen über den Blättern als Rippen
  for (let k = 0; k < PETALS; k++) {
    const a = (k + 0.5) * (Math.PI / 6);
    const sx = Math.sin(a),
      cy = -Math.cos(a);
    p.capsule(C + sx * 26, C + cy * 26, C + sx * 64, C + cy * 64, 1.5, 2.3, BONE);
    p.ball(C + sx * 27, C + cy * 27, 2.6, 2.6, BONE);
    for (const s of [-1, 1]) p.ball(C + sx * 66 + cy * s * -2.2, C + cy * 66 + sx * s * 2.2, 3, 3, BONE);
  }
  // Perlkranz aus kleinen Schädeln auf dem Wulst
  for (let k = 0; k < 24; k++) {
    const a = (k + 0.5) * (Math.PI / 12);
    p.ball(C + Math.sin(a) * 85, C - Math.cos(a) * 85, 2.2, 2.2, BONE);
  }
  // Mitte: der Schädel im Strahlenkranz
  p.disc(C, C, 24, 24, BONE[1]);
  for (let k = 0; k < 24; k++) {
    const a = k * (Math.PI / 12);
    p.capsule(C + Math.sin(a) * 15, C - Math.cos(a) * 15, C + Math.sin(a) * 22, C - Math.cos(a) * 22, 1.1, 1.7, BONE);
  }
  p.disc(C, C, 15.5, 15.5, OUT);
  drawSkull(p, C, C - 15, { size: 32, pitch: 0.12, glow: GREEN_EYES });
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
  for (let y = 0; y < ROSE; y++) for (let x = 0; x < ROSE; x++) if (petalAt(x, y)?.k === k) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x + 1);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y + 1);
  }
  const pix = new Pix(x1 - x0, y1 - y0);
  const rng = mulberry32(1711 + k);
  const R = ramp('#5a5a5a', '#8a8a8a', '#bcbcbc', '#f4f4f4');
  const gone = Math.floor(rng() * 7);
  const tone = Array.from({ length: 16 }, () => rng());
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const q = petalAt(x, y);
      if (q?.k !== k) continue;
      const row = Math.floor((q.r - 25) / 9.5),
        col = q.side > 0 ? 1 : 0;
      const pane = row * 2 + col;
      const lead = Math.abs((q.r - 25) % 9.5) < 1 || (Math.abs(q.side) < 0.6 && q.r > 34);
      if (lead) {
        pix.set(x - x0, y - y0, OUT);
        continue;
      }
      if (pane === gone + 2 || (pane === gone + 3 && q.e < 4)) continue;
      // Glas im Raster: durch die Lücken scheinen Himmel und Mond
      if ((x + y) & 1 && q.e > 1.6) continue;
      pix.set(x - x0, y - y0, R[clamp(Math.floor(1 + tone[pane & 15] * 1.8 + (q.e < 2 ? 1 : 0)), 0, 3)]);
    }
  }
  for (let i = 3; i < pix.d.length; i += 4) if (pix.d[i] && pix.d[i - 1] > 40) pix.d[i] = 128;
  return { pix, x: x0, y: y0 };
}
