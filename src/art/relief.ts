// Bildhauer: Standbilder, Masken und Throne aus Stein. Man setzt eine Figur aus Kugeln, Walzen und Quadern zusammen, die
// verschieden weit aus der Fläche ragen, meißelt Vertiefungen hinein und lässt sie beleuchten – heraus kommt ein Pixelbild
// in wenigen Steintönen. Kein Raytracer (dafür gibt es model.ts): gemerkt wird je Pixel nur, wie weit der Stein vorsteht.
import { Pix, type Col } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';

const NONE = -1e3;

export class Relief {
  readonly h: Float32Array;
  readonly w: number;
  readonly hh: number;

  /** w × hh ist das Maß, in dem man arbeitet; das Bild hat davon das k-fache an Bildpunkten */
  constructor(
    w: number,
    hh: number,
    ground = NONE,
    readonly k = 1,
  ) {
    this.w = w * k;
    this.hh = hh * k;
    this.h = new Float32Array(this.w * this.hh).fill(ground);
  }

  /** Geht alle Pixel eines Rechtecks durch; fn bekommt die Mitte des Pixels und den bisherigen Stand, gibt den neuen zurück */
  each(x0: number, y0: number, x1: number, y1: number, fn: (x: number, y: number, h: number) => number): this {
    const k = this.k;
    for (let y = Math.max(0, Math.floor(y0 * k)); y < Math.min(this.hh, Math.ceil(y1 * k)); y++) {
      for (let x = Math.max(0, Math.floor(x0 * k)); x < Math.min(this.w, Math.ceil(x1 * k)); x++) this.h[y * this.w + x] = fn((x + 0.5) / k, (y + 0.5) / k, this.h[y * this.w + x]);
    }
    return this;
  }

  /** Halbe Kugel (oder Ei), die bis z vorsteht; `rz` ist ihre Tiefe */
  ball(cx: number, cy: number, rx: number, ry: number, z: number, rz = Math.min(rx, ry)): this {
    return this.each(cx - rx, cy - ry, cx + rx, cy + ry, (x, y, h) => {
      const r = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      return r > 1 ? h : Math.max(h, z - rz + rz * Math.sqrt(1 - r));
    });
  }

  /** Walze von a nach b, an den Enden rund: Glieder, Zöpfe, Wülste. z ist ihr höchster Grat */
  rod(ax: number, ay: number, bx: number, by: number, ra: number, rb: number, z: number, zb = z): this {
    const R = Math.max(ra, rb);
    const dx = bx - ax,
      dy = by - ay,
      l2 = dx * dx + dy * dy || 1;
    return this.each(Math.min(ax, bx) - R, Math.min(ay, by) - R, Math.max(ax, bx) + R, Math.max(ay, by) + R, (x, y, h) => {
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1);
      const r = ra + (rb - ra) * t;
      const d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
      return d > r ? h : Math.max(h, z + (zb - z) * t - r + Math.sqrt(r * r - d * d));
    });
  }

  /** Quader mit gebrochenen Kanten (`edge` Pixel breit) */
  box(x0: number, y0: number, w: number, h: number, z: number, edge = 2): this {
    return this.each(x0, y0, x0 + w, y0 + h, (x, y, old) => {
      const d = Math.min(x - x0, x0 + w - x, y - y0, y0 + h - y);
      return Math.max(old, z - Math.max(0, edge - d));
    });
  }

  /** Vieleck mit gebrochenen Kanten; Ecken im Uhrzeigersinn */
  poly(pts: [number, number][], z: number, edge = 2): this {
    const xs = pts.map((p) => p[0]),
      ys = pts.map((p) => p[1]);
    return this.each(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y, old) => {
      let d = 1e9;
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i],
          [bx, by] = pts[(i + 1) % pts.length];
        const l = Math.hypot(bx - ax, by - ay) || 1;
        d = Math.min(d, ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / l);
      }
      return d < 0 ? old : Math.max(old, z - Math.max(0, edge - d));
    });
  }

  /** Meißelt: überall, wo schon Stein ist, kommt fn(x, y) dazu (negativ = tiefer) */
  add(x0: number, y0: number, x1: number, y1: number, fn: (x: number, y: number) => number): this {
    return this.each(x0, y0, x1, y1, (x, y, h) => (h === NONE ? h : h + fn(x, y)));
  }

  /** Ovale Mulde */
  dent(cx: number, cy: number, rx: number, ry: number, depth: number): this {
    return this.add(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => {
      const r = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      return r > 1 ? 0 : -depth * (1 - r * r);
    });
  }

  /** Spiegelt die linke Hälfte nach rechts */
  mirror(): this {
    for (let y = 0; y < this.hh; y++) for (let x = this.w >> 1; x < this.w; x++) this.h[y * this.w + x] = this.h[y * this.w + this.w - 1 - x];
    return this;
  }

  solid(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.hh && this.h[y * this.w + x] !== NONE;
  }

  /**
   * Beleuchtet den Stein: `R` sind seine Töne vom Schatten zum Licht (das von links oben kommt). Mit `under` fällt von
   * unten ein zweites Licht darauf – Feuerschein –, das ihn in diesen Tönen färbt. `base` hebt oder senkt alles.
   */
  carve(R: Col[], o: { under?: Col[]; base?: number; seed?: number; grain?: number; outline?: Col } = {}): Pix {
    const { w, hh, h, k } = this;
    const p = new Pix(w, hh);
    const rng = mulberry32(o.seed ?? 1);
    const at = (x: number, y: number, or: number): number => (this.solid(x, y) ? h[y * w + x] : or);
    // wie tief ein Pixel gegenüber seiner Umgebung liegt: in Falten und Höhlen ist es dunkel
    const RAD = 5 * k;
    const soft = new Float32Array(w * hh),
      tmp = new Float32Array(w * hh);
    /** Mittel über RAD Punkte zu beiden Seiten; das Fenster wandert mit: vorn kommt ein Punkt dazu, hinten fällt einer weg */
    const blur = (src: Float32Array, dst: Float32Array, step: number, n: number, lines: number, next: number): void => {
      for (let l = 0; l < lines; l++) {
        const o = l * next;
        let s = 0,
          count = 0;
        for (let i = -RAD; i < n; i++) {
          const a = i + RAD,
            z = i - RAD - 1;
          if (a < n && h[o + a * step] !== NONE) {
            s += src[o + a * step];
            count++;
          }
          if (z >= 0 && h[o + z * step] !== NONE) {
            s -= src[o + z * step];
            count--;
          }
          if (i >= 0) dst[o + i * step] = count ? s / count : 0;
        }
      }
    };
    blur(h, tmp, 1, w, hh, w);
    blur(tmp, soft, w, hh, w, 1);
    for (let y = 0; y < hh; y++) {
      for (let x = 0; x < w; x++) {
        if (!this.solid(x, y)) continue;
        const c = h[y * w + x];
        const lim = (v: number): number => clamp(v, -3, 3);
        // außen fällt die Figur ab (nur nach unten nicht: dort steht sie auf etwas)
        const out = c - 2 / k;
        const gx = lim((at(x + 1, y, out) - at(x - 1, y, out)) * 0.5 * k),
          gy = lim((at(x, y + 1, y + 1 < hh ? out : c) - at(x, y - 1, out)) * 0.5 * k);
        const l = Math.hypot(gx, gy, 1.15);
        const top = (gx * 0.5 + gy * 0.92 + 0.62 * 1.15) / l / 1.22;
        const low = (gx * -0.15 - gy * 0.95 + 0.12) / l;
        const cave = clamp((c - soft[y * w + x]) * 0.16, -1.6, 0.7);
        let i = 0.7 + top * 3.7 + cave + (o.base ?? 0) + (rng() < (o.grain ?? 0.1) ? (rng() < 0.6 ? -0.8 : 0.8) : 0) + ((x + y) & 1 ? 0.18 : -0.18);
        if (o.under && low > 0.3 && low * 4.4 > i) {
          i = low * 4.2 + cave * 0.6;
          p.set(x, y, o.under[clamp(Math.round(i), 0, o.under.length - 1)]);
        } else p.set(x, y, R[clamp(Math.round(i), 0, R.length - 1)]);
      }
    }
    if (o.outline !== undefined) p.outline(o.outline);
    return p;
  }
}
