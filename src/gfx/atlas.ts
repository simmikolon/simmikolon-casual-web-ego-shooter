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
  /** ab dieser Zeile ist nichts mehr belegt */
  foot: number;
}

/**
 * Packt in die kleinste quadratische Textur (Zweierpotenz ab 512), in die alles passt. Jeder Satz kommt in einem eigenen
 * Durchgang hinter die vorigen: was neu dazukommt, verschiebt so keines der bisherigen Bilder. An deren Platz in der
 * Textur hängt bis aufs Pixel, wie die kleinsten von ihnen gezeichnet werden – und damit der Rauchtest.
 * `gaps` kommt zuletzt und in die Lücken am Ende der Regale: so bleibt unten alles frei für die Bilder, die erst im
 * Spiel entstehen (Annex) – wird es dort eng, fehlt schon einmal einer für ein Bild.
 */
export function buildAtlas(sets: Record<string, Pix>[], gaps: Record<string, Pix> = {}): Atlas {
  for (let size = 512; size < 4096; size *= 2) {
    const atlas = pack(sets, gaps, size);
    if (atlas) return atlas;
  }
  throw new Error('Atlas zu klein');
}

function pack(sets: Record<string, Pix>[], gaps: Record<string, Pix>, size: number): Atlas | null {
  const data = new Uint8Array(size * size * 4);
  const rects: Record<string, Rect> = {};
  const PAD = 1;
  let x = PAD,
    y = PAD,
    shelf = 0;
  /** volle Regale: ab x ist noch etwas frei */
  const done: { x: number; y: number; h: number }[] = [];
  const next = (): void => {
    done.push({ x, y, h: shelf });
    x = PAD;
    y += shelf + PAD;
    shelf = 0;
  };
  const put = (name: string, s: Pix, px: number, py: number): void => {
    for (let j = 0; j < s.h; j++) {
      data.set(s.d.subarray(j * s.w * 4, (j + 1) * s.w * 4), ((py + j) * size + px) * 4);
    }
    rects[name] = { x: px, y: py, w: s.w, h: s.h };
  };
  for (const set of sets) {
    // (jeder Durchgang beginnt ein neues Regal)
    if (x > PAD) next();
    const names = Object.keys(set).sort((a, b) => set[b].h - set[a].h);
    for (const name of names) {
      const s = set[name];
      if (x + s.w + PAD > size) next();
      if (y + s.h + PAD > size) return null;
      put(name, s, x, y);
      x += s.w + PAD;
      shelf = Math.max(shelf, s.h);
    }
  }
  if (x > PAD) next();
  for (const name of Object.keys(gaps).sort((a, b) => gaps[b].h - gaps[a].h)) {
    const s = gaps[name];
    // das niedrigste Regal, in das es noch passt – sonst eben ein neues
    let best: { x: number; y: number; h: number } | null = null;
    for (const r of done) if (r.h >= s.h && r.x + s.w + PAD <= size && (!best || r.h < best.h)) best = r;
    if (!best) {
      if (y + s.h + PAD > size) return null;
      done.push((best = { x: PAD, y, h: s.h }));
      y += s.h + PAD;
    }
    put(name, s, best.x, best.y);
    best.x += s.w + PAD;
  }
  return { size, data, rects, foot: y };
}

/**
 * Legt einen Satz ab Zeile y in Regale, die höchsten Bilder zuerst; foot ist die erste Zeile darunter. Dasselbe Bild unter
 * zwei Namen (ein Pendel, das zweimal durch die Mitte geht) bekommt nur einen Platz.
 */
export function shelve(set: Record<string, Pix>, width: number, y: number): { at: Map<Pix, { x: number; y: number }>; foot: number } {
  const at = new Map<Pix, { x: number; y: number }>();
  let x = 1,
    shelf = 0;
  for (const s of Object.values(set).sort((a, b) => b.h - a.h)) {
    if (at.has(s)) continue;
    if (x + s.w + 1 > width) {
      x = 1;
      y += shelf + 1;
      shelf = 0;
    }
    at.set(s, { x, y });
    x += s.w + 1;
    shelf = Math.max(shelf, s.h);
  }
  return { at, foot: y + shelf + 1 };
}

/**
 * Der freie Rest des Atlas: Platz für Bilder, die erst im Spiel gezeichnet werden (die Bande im Turm). Regale nach
 * Höhe: ein Bild kommt in das niedrigste, in das es passt; ein neues gibt es, wenn es sonst zu viel verschenken würde.
 */
export class Annex {
  private shelves: { y: number; h: number; x: number }[] = [];

  constructor(
    private readonly width: number,
    private readonly height: number,
    private y: number,
  ) {}

  /** So viele Zeilen sind noch ganz frei */
  get left(): number {
    return this.height - this.y;
  }

  place(w: number, h: number): { x: number; y: number } | null {
    let best: { y: number; h: number; x: number } | null = null;
    for (const s of this.shelves) if (s.h >= h && s.x + w + 1 <= this.width && (!best || s.h < best.h)) best = s;
    const tall = Math.ceil(h / 5) * 5;
    if ((!best || best.h > tall + 5) && this.y + tall + 1 <= this.height) {
      best = { y: this.y, h: tall, x: 1 };
      this.shelves.push(best);
      this.y += tall + 1;
    }
    if (!best) return null;
    const at = { x: best.x, y: best.y };
    best.x += w + 1;
    return at;
  }
}
