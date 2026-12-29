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
 * Legt Bilder dicht an dicht in einen Streifen fester Breite (die Kulisse einer Arena, siehe Renderer.setScenery): jedes dorthin,
 * wo der Rand des schon Belegten am tiefsten liegt. h = so viele Zeilen brauchen sie.
 */
export function stack(pics: Record<string, Pix>, width: number): { at: Record<string, { x: number; y: number }>; h: number } {
  const at: Record<string, { x: number; y: number }> = {};
  /** der Rand: von x aus w breit ist bis zur Zeile y alles belegt */
  let edge = [{ x: 1, w: width - 1, y: 0 }];
  let h = 0;
  for (const name of Object.keys(pics).sort((a, b) => pics[b].h - pics[a].h || pics[b].w - pics[a].w)) {
    const w = pics[name].w + 1;
    let best = -1,
      top = 0,
      score = 1e9;
    for (let i = 0; i < edge.length && edge[i].x + w <= width; i++) {
      const end = edge[i].x + w;
      let y = 0,
        lost = 0;
      for (let k = i; k < edge.length && edge[k].x < end; k++) y = Math.max(y, edge[k].y);
      for (let k = i; k < edge.length && edge[k].x < end; k++) lost += (y - edge[k].y) * (Math.min(end, edge[k].x + edge[k].w) - edge[k].x);
      const v = y + lost / w;
      if (v < score) [best, top, score] = [i, y, v];
    }
    const x = edge[best].x,
      end = x + w;
    at[name] = { x, y: top };
    const rest = edge.filter((e) => e.x + e.w > end && e.x >= x).map((e) => ({ x: Math.max(e.x, end), w: e.x + e.w - Math.max(e.x, end), y: e.y }));
    edge = [...edge.slice(0, best), { x, w, y: top + pics[name].h + 1 }, ...rest];
    h = Math.max(h, top + pics[name].h + 1);
  }
  return { at, h };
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
