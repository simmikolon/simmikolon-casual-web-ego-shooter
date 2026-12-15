// Winziges Pixel-Art-Zeichenbrett. Alle Grafiken des Spiels entstehen hier zur
// Laufzeit aus Code – es gibt keine Bilddateien.
//
// Alpha-Kodierung der Texel (wird von den Shadern ausgewertet):
//   0   = transparent
//   128 = leuchtend (emissiv: ignoriert Beleuchtung, speist den Bloom)
//   255 = normal beleuchtet

export type Col = number;
export const EMI = 0x1000000;

export const hex = (s: string): Col => parseInt(s.replace('#', ''), 16);
export const ramp = (...c: string[]): Col[] => c.map(hex);
export const emi = (c: Col | string): Col => (typeof c === 'string' ? hex(c) : c) | EMI;

// Lichtrichtung für die Kugel-Schattierung (von oben links, leicht von vorn)
const LX = -0.5,
  LY = -0.62,
  LZ = 0.6;

function shade(nx: number, ny: number, n: number, x: number, y: number, dither: number): number {
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  const s = nx * LX + ny * LY + nz * LZ;
  let t = (s + 0.35) / 1.4;
  if (dither > 0) t += ((((x + y) & 1) ? 0.5 : -0.5) * dither) / n;
  return Math.max(0, Math.min(n - 1, Math.floor(t * n)));
}

export class Pix {
  readonly d: Uint8Array;

  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.d = new Uint8Array(w * h * 4);
  }

  set(x: number, y: number, c: Col): void {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    this.d[i] = (c >> 16) & 255;
    this.d[i + 1] = (c >> 8) & 255;
    this.d[i + 2] = c & 255;
    this.d[i + 3] = c & EMI ? 128 : 255;
  }

  erase(x: number, y: number): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.d[(y * this.w + x) * 4 + 3] = 0;
  }

  has(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
    return this.d[(y * this.w + x) * 4 + 3] > 0;
  }

  rect(x: number, y: number, w: number, h: number, c: Col): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }

  /** Schattierte Ellipse („Kugel“) mit Farbrampe dunkel -> hell. */
  ball(cx: number, cy: number, rx: number, ry: number, r: Col[], dither = 0): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx,
          ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny > 1) continue;
        this.set(x, y, r[shade(nx, ny, r.length, x, y, dither)]);
      }
    }
  }

  /** Einfarbige Ellipse. */
  disc(cx: number, cy: number, rx: number, ry: number, c: Col): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx,
          ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) this.set(x, y, c);
      }
    }
  }

  /** Schattierte Kapsel (dicke Linie mit runden Enden) – für Gliedmaßen. */
  capsule(x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, r: Col[], dither = 0): void {
    const rm = Math.max(r0, r1);
    const minX = Math.floor(Math.min(x0, x1) - rm),
      maxX = Math.ceil(Math.max(x0, x1) + rm);
    const minY = Math.floor(Math.min(y0, y1) - rm),
      maxY = Math.ceil(Math.max(y0, y1) + rm);
    const dx = x1 - x0,
      dy = y1 - y0;
    const len2 = dx * dx + dy * dy || 1;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5,
          py = y + 0.5;
        const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / len2));
        const rad = r0 + (r1 - r0) * t;
        const nx = (px - (x0 + dx * t)) / rad,
          ny = (py - (y0 + dy * t)) / rad;
        if (nx * nx + ny * ny > 1) continue;
        this.set(x, y, r[shade(nx, ny, r.length, x, y, dither)]);
      }
    }
  }

  /** Einfarbig gefülltes Dreieck. */
  tri(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c: Col): void {
    const minX = Math.floor(Math.min(ax, bx, cx)),
      maxX = Math.ceil(Math.max(ax, bx, cx));
    const minY = Math.floor(Math.min(ay, by, cy)),
      maxY = Math.ceil(Math.max(ay, by, cy));
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (area === 0) return;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5,
          py = y + 0.5;
        const w0 = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / area;
        const w1 = ((cx - bx) * (py - by) - (cy - by) * (px - bx)) / area;
        const w2 = ((ax - cx) * (py - cy) - (ay - cy) * (px - cx)) / area;
        if (w0 >= 0 && w1 >= 0 && w2 >= 0) this.set(x, y, c);
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, c: Col): void {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0),
      dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1,
      sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  /** Dunkle 1-Pixel-Kontur um alles Deckende. */
  outline(c: Col): void {
    const todo: number[] = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.has(x, y)) continue;
        if (this.has(x - 1, y) || this.has(x + 1, y) || this.has(x, y - 1) || this.has(x, y + 1)) todo.push(x, y);
      }
    }
    for (let i = 0; i < todo.length; i += 2) this.set(todo[i], todo[i + 1], c);
  }

  /** Handgesetzte Pixel aus ASCII-Zeilen; '.' und ' ' bleiben unberührt. */
  stamp(x0: number, y0: number, rows: string[], pal: Record<string, Col>): void {
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      for (let i = 0; i < row.length; i++) {
        const c = pal[row[i]];
        if (c !== undefined) this.set(x0 + i, y0 + j, c);
      }
    }
  }

  blit(src: Pix, dx: number, dy: number): void {
    for (let y = 0; y < src.h; y++) {
      for (let x = 0; x < src.w; x++) {
        const si = (y * src.w + x) * 4;
        if (src.d[si + 3] === 0) continue;
        const X = dx + x,
          Y = dy + y;
        if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue;
        const di = (Y * this.w + X) * 4;
        this.d[di] = src.d[si];
        this.d[di + 1] = src.d[si + 1];
        this.d[di + 2] = src.d[si + 2];
        this.d[di + 3] = src.d[si + 3];
      }
    }
  }
}
