// Packt alle Sprites in eine einzige Textur (einfacher Regal-Packer).
import type { Pix } from './pix';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Atlas {
  size: number;
  data: Uint8Array;
  rects: Record<string, Rect>;
}

/**
 * Packt in die kleinste quadratische Textur (Zweierpotenz ab `size`), in die alles passt. `late` kommt in einem
 * zweiten Durchgang hinter alles andere: was neu dazukommt, verschiebt so keines der bisherigen Bilder. An deren
 * Platz in der Textur hängt bis aufs Pixel, wie die kleinsten von ihnen gezeichnet werden – und damit der Rauchtest.
 */
export function buildAtlas(sprites: Record<string, Pix>, late: Record<string, Pix> = {}, size = 512): Atlas {
  for (; size < 4096; size *= 2) {
    const atlas = pack(sprites, late, size);
    if (atlas) return atlas;
  }
  throw new Error('Atlas zu klein');
}

function pack(sprites: Record<string, Pix>, late: Record<string, Pix>, size: number): Atlas | null {
  const data = new Uint8Array(size * size * 4);
  const rects: Record<string, Rect> = {};
  const PAD = 1;
  let x = PAD,
    y = PAD,
    shelf = 0;
  for (const set of [sprites, late]) {
    // (jeder Durchgang beginnt ein neues Regal)
    if (x > PAD) {
      x = PAD;
      y += shelf + PAD;
      shelf = 0;
    }
    const names = Object.keys(set).sort((a, b) => set[b].h - set[a].h);
    for (const name of names) {
      const s = set[name];
      if (x + s.w + PAD > size) {
        x = PAD;
        y += shelf + PAD;
        shelf = 0;
      }
      if (y + s.h + PAD > size) return null;
      for (let j = 0; j < s.h; j++) {
        data.set(s.d.subarray(j * s.w * 4, (j + 1) * s.w * 4), ((y + j) * size + x) * 4);
      }
      rects[name] = { x, y, w: s.w, h: s.h };
      x += s.w + PAD;
      shelf = Math.max(shelf, s.h);
    }
  }
  return { size, data, rects };
}
