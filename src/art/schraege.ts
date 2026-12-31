// Schrägen: Aus einer flachen Form wird geschmiedetes Blech. Für jeden Punkt darin steht fest, wie weit es bis zum Rand ist und wohin die Schräge
// dort zeigt – daraus macht der Zeichner Licht und Schatten. So entstehen die Ziffern der Pforte (art/pforte.ts) und der
// Controller der Einstellungen (art/knoepfe.ts).
import { Pix, type Col } from '../gfx/pix';

type P = readonly [number, number];

/** Ein Punkt der Form: Abstand zum Rand (ab 1, höchstens reach) und die Richtung, in die es dort hinabgeht (Länge 1; in der ebenen Mitte 0) */
export interface Spot {
  d: number;
  nx: number;
  ny: number;
}

export function bevel(w: number, h: number, inside: (x: number, y: number) => boolean, reach: number, paint: (x: number, y: number, s: Spot) => Col): Pix {
  const on = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) on[y * w + x] = inside(x + 0.5, y + 0.5) ? 1 : 0;
  const out = new Pix(w, h);
  const s: Spot = { d: 0, nx: 0, ny: 0 };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!on[y * w + x]) continue;
      // der Schwerpunkt dessen, was rundum fehlt, zeigt, wohin es hinabgeht
      let best = reach + 1,
        mx = 0,
        my = 0;
      for (let j = -reach; j <= reach; j++)
        for (let i = -reach; i <= reach; i++) {
          const X = x + i,
            Y = y + j;
          if (X >= 0 && Y >= 0 && X < w && Y < h && on[Y * w + X]) continue;
          const l = Math.hypot(i, j);
          if (l > reach + 0.5) continue;
          best = Math.min(best, l);
          mx += i / (l * l * l);
          my += j / (l * l * l);
        }
      const l = Math.hypot(mx, my);
      s.d = best;
      s.nx = l > 0 ? mx / l : 0;
      s.ny = l > 0 ? my / l : 0;
      out.set(x, y, paint(x, y, s));
    }
  return out;
}

/** Liegt (x, y) in der Fläche zwischen diesen Umrissen? (der erste außen, weitere sind Löcher) */
export function within(rings: readonly (readonly P[])[], x: number, y: number): boolean {
  let odd = false;
  for (const ring of rings)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[i],
        [bx, by] = ring[j];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
    }
  return odd;
}
