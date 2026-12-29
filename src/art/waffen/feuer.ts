// Was aus einer Waffe kommt: Mündungsfeuer, Pulverrauch und die leere Hülse, die sich im Flug überschlägt – alles im
// selben groben Korn wie die Waffe (bank.ts).
import { EMI, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { add, noise, norm, mul, type V3 } from '../puppe';
import { Bank, type Bild, type Stoff } from './bank';

/** außen nach innen */
const GLUT: Col[] = ['#a8300c', '#ff6a14', '#ffb434', '#fff0a0', '#ffffff'].map((c) => hex(c) | EMI);
const RAUCH = ramp('#66636f', '#8a8794', '#b0adb9', '#d2cfd9');

export const FEUER_ARTEN = 3;

/**
 * Mündungsfeuer, von hinten gesehen: ein zerrissener Stern mit weißem Kern. `alter` 0 = im Augenblick des Schusses, 1 = schon
 * am Verlöschen (der Kern ist weg, es bleiben Zungen). `R` = halbe Größe in Punkten, `glut` = seine fünf Farben von außen nach innen.
 */
export function feuer(art: number, alter: number, R = 23, glut: readonly Col[] = GLUT): Pix {
  const p = new Pix(R * 2, R * 2);
  const zacken = [7, 6, 8][art];
  const dreh = [0.35, 0.9, 0.1][art];
  // Länge jeder Zunge; eine zeigt immer steil nach oben (dort lässt die Mündung am meisten heraus)
  const L = Array.from({ length: zacken }, (_, i) => 0.52 + 0.48 * noise(i * 3 + art * 11, 5 + art));
  for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) {
    const dx = x + 0.5 - R,
      dy = y + 0.5 - R;
    const d = Math.hypot(dx, dy) / R;
    const a = ((Math.atan2(dy, dx) / 6.2832 + 1) * zacken + dreh * zacken) % zacken;
    const i = Math.floor(a),
      f = Math.abs(a - i - 0.5) * 2;
    const up = dy < 0 ? 0.12 * (1 - Math.abs(dx) / R) : 0;
    // spitz zulaufende Zungen auf einem runden Bauch, der Rand vom Druck zerrissen
    const zunge = (L[i] + up) * Math.pow(1 - f, 1.35) * (0.92 + 0.16 * noise(Math.floor(a * 5), art + 3));
    const bauch = 0.34 + 0.05 * noise(Math.floor(a * 3), art);
    const rand = Math.max(bauch, zunge);
    if (alter === 0) {
      const k = d / rand;
      if (k >= 1) continue;
      const lv = d < 0.17 || k < 0.3 ? 4 : k < 0.52 ? 3 : k < 0.74 ? 2 : k < 0.9 ? 1 : 0;
      p.set(x, y, glut[lv]);
    } else {
      // nur die Zungen, abgelöst von der Mündung
      const k = d / (rand * 0.86);
      if (k >= 1 || d < 0.12 + 0.1 * noise(i, 8)) continue;
      const loch = noise(x >> 1, (y >> 1) + art * 7);
      if (loch > 1.15 - k * 0.55) continue;
      p.set(x, y, glut[k < 0.35 ? 3 : k < 0.6 ? 2 : k < 0.82 ? 1 : 0]);
    }
  }
  return p;
}

/** Glut in einer anderen Farbe (0..1): der geladene Munitionskern färbt das Feuer */
export function glutIn([r, g, b]: readonly [number, number, number]): Col[] {
  // (so hell, und so weit zu Weiß hin)
  return [[0.4, 0], [0.72, 0], [1, 0.06], [1, 0.5], [1, 0.9]].map(([k, w]) => {
    const c = (v: number): number => Math.round(255 * (v * k * (1 - w) + w));
    return (c(r) << 16) | (c(g) << 8) | c(b) | EMI;
  });
}

export const RAUCH_BILDER = 5;
/** Ein Wölkchen, das aufquillt und zerfasert, so viel mal größer (in Punkten) */
export function rauch(i: number, mal = 1): Pix {
  const R = (2.4 + i * 0.9) * mal;
  const p = new Pix(Math.ceil(R * 2) + 3, Math.ceil(R * 2) + 3);
  const n = 6;
  const f = i / (RAUCH_BILDER - 1);
  for (let lage = 0; lage < 3; lage++) {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.2832 + noise(k, i) * 0.9;
      const w = R * (0.34 + 0.34 * noise(k, 4));
      const r = R * (0.42 - lage * 0.11) * (0.7 + 0.5 * noise(k, 9));
      p.disc(R + 1 + Math.cos(a) * w - lage, R + 1 + Math.sin(a) * w - lage * 1.2, r, r, RAUCH[Math.max(0, lage + 1 - (f > 0.7 ? 1 : 0))]);
    }
  }
  // von innen her löst es sich auf: runde Löcher, die wachsen
  if (f > 0.4) for (let k = 0; k < 9; k++) {
    const a = k * 2.4 + i,
      w = R * 0.95 * Math.sqrt(noise(k, 21)),
      r = R * (f - 0.25) * (0.22 + 0.3 * noise(k, 17));
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y < r * r) p.erase(Math.round(R + 1 + Math.cos(a) * w + x), Math.round(R + 1 + Math.sin(a) * w + y));
  }
  return p;
}

export const HUELSE_BILDER = 12;
/** Eine Hülse in der Phase i ihres Überschlags. `z` = Entfernung (cm), davon hängt ihre Größe ab. `boden`: ihr Fuß ist aus anderem Stoff. */
export function huelse(stoff: Stoff, i: number, z: number, L = 3.3, r = 0.72, boden?: Stoff): Bild {
  const a = (i / HUELSE_BILDER) * 6.2832;
  const d = norm([Math.cos(a), Math.sin(a), Math.sin(a) * 0.55 - 0.25]);
  const c: V3 = [0, 0, z];
  const b = new Bank();
  const k = b.teil({ m: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], o: [0, 0, 0] }, stoff, { group: 1 });
  const p = (t: number): V3 => add(c, mul(d, t * L));
  b.rohr(k, p(-0.38), p(0.5), r, r * 0.96, 12);
  // Boden mit Rille
  const u = boden ? b.teil({ m: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], o: [0, 0, 0] }, boden, { group: 1 }) : k;
  if (boden) b.rohr(u, p(-0.4), p(-0.16), r * 1.04, r * 1.04, 12);
  b.rohr(u, p(-0.5), p(-0.43), r * 1.08, r * 1.08, 12);
  b.rohr(u, p(-0.43), p(-0.38), r * 0.8, r * 0.8, 12);
  // offene Mündung
  const loch = b.teil({ m: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], o: [0, 0, 0] }, { ramp: ramp('#0c0502', '#1a0c04', '#3a1e08'), blank: 0 }, { group: 1 });
  b.rohr(loch, p(0.49), p(0.512), r * 0.66, r * 0.66, 12);
  return b.zeichne();
}
