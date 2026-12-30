// Durchbrochener Stein: wie weit es von jedem Punkt bis zur nächsten Öffnung ist. Daraus bekommen Fenster, Bögen und Giebel ihr Profil –
// Kante, Kehle, Rundstab –, das den Öffnungen folgt, wie immer sie geformt sind. Geschnitten wird mit dem Meißel (tiles/fein/meissel.ts).
import type { Pix } from '../../gfx/pix';

export interface Abstand {
  /** 1 = Öffnung */
  frei: Uint8Array;
  /** Punkte bis zur nächsten Öffnung, höchstens R + 1 */
  d: Float32Array;
  /** wohin es dorthin geht: > 0 = nach unten bzw. rechts */
  dy: Float32Array;
  dx: Float32Array;
}

/** Abstand (bis R Punkte) jedes Punkts zur nächsten Öffnung */
export function abstand(w: number, h: number, offen: (x: number, y: number) => boolean, R: number): Abstand {
  const frei = new Uint8Array(w * h),
    d = new Float32Array(w * h).fill(R + 1),
    dx = new Float32Array(w * h),
    dy = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) frei[y * w + x] = offen(x + 0.5, y + 0.5) ? 1 : 0;
  // nur Randpunkte der Öffnungen zählen: alle anderen liegen weiter weg
  const N: [number, number, number][] = [];
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (i || j) N.push([i, j, Math.hypot(i, j)]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x;
    if (!frei[k]) continue;
    if (x && y && x < w - 1 && y < h - 1 && frei[k - 1] && frei[k + 1] && frei[k - w] && frei[k + w]) continue;
    for (const [i, j, q] of N) {
      const X = x + i,
        Y = y + j;
      if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const K = Y * w + X;
      if (frei[K] || q >= d[K]) continue;
      d[K] = q;
      dx[K] = -i / q;
      dy[K] = -j / q;
    }
  }
  return { frei, d, dx, dy };
}

/** Profil um eine Öffnung, q Punkte von ihr entfernt: scharfe Kante, Kehle, Rundstab, dann die Fläche */
export const gewaende = (q: number, flaeche = 2.4): number =>
  q < 1.6 ? 1.6 + q : q < 3 ? 1.8 : q < 6 ? 2.6 + Math.sqrt(Math.max(0, 2.4 - (q - 4.5) ** 2)) * 1.5 : flaeche;

/** löscht, was nicht zum Bild gehört */
export function ausschneiden(p: Pix, weg: (i: number) => boolean): Pix {
  for (let i = 0; i < p.w * p.h; i++) if (weg(i)) p.d[i * 4 + 3] = 0;
  return p;
}
