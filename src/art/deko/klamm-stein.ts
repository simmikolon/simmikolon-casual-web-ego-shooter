// Was in den Höhlen der Nebelklamm aus dem Fels wächst, in voller Feinheit: Kristalldrusen, Tropfsteine an der Decke, Stalagmiten am Boden.
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { clamp } from '../../core/util';
import { Bildwerk, cell, cloud, plate, TAU, zig, type Deko, type V3 } from './werkzeug';

const OUT = hex('#06080b');
const ROCK = ramp('#0a0f12', '#151d21', '#222e33', '#33444a', '#4a5f64', '#688286', '#8fa9aa');
const NASS: Col = hex('#bfe8ea');
/** Amethyst, der von innen leuchtet; die oberste Stufe nur für Kanten und Funkeln */
const VIOLETT = ['#22104e', '#3c1d80', '#5e30b4', '#8a4ae4', '#b888ff', '#ecdcff'].map((c) => emi(c));

/** Eine Druse: drei große Spitzen, zwischen ihnen Splitter, der Fuß aus Fels. Im zweiten Bild schlägt das Licht im Innern höher */
function kristall(f: number): Pix {
  const W = 120,
    H = 132;
  const p = new Pix(W, H);
  /** ein sechseckiger Stab von (bx, unten) zur Spitze (tx, ty), halb so breit wie w; drei Flächen sind zu sehen */
  const stab = (bx: number, tx: number, ty: number, w: number, seed: number): void => {
    const L = 122 - ty,
      nx = (bx - tx) / L;
    for (let y = ty; y < 124; y++) {
      const t = (y - ty) / L,
        cx = tx + 0.5 + nx * (y - ty);
      // die Pyramide an der Spitze, dann gleich breit, unten ein wenig schmaler
      const spitz = w * 2.1,
        half = y - ty < spitz ? 0.6 + (w * (y - ty)) / spitz : w * (1 - Math.max(0, t - 0.6) * 0.24);
      for (let x = Math.floor(cx - half); x <= cx + half; x++) {
        const u = (x + 0.5 - cx) / half;
        if (Math.abs(u) > 1) continue;
        const k0 = -0.42,
          k1 = 0.34,
          fl = u < k0 ? 0 : u < k1 ? 1 : 2;
        // die Schultern: jede Fläche knickt woanders ab
        const schulter = ty + spitz * [1.12 - (u + 1) * 0.3, 0.98, 0.92 + (u - k1) * 0.5][fl],
          oben = y < schulter;
        let l = oben ? [3.5, 3, 1.5][fl] : [3.1, 2.2, 0.8][fl];
        const n = cloud(x / 3.4 + fl * 9 + seed, y / 13 + fl * 5, 0, 1901);
        l += n > 0.67 ? 0.8 : n < 0.33 ? -0.8 : 0;
        // tief unten steht das Licht, und es schlägt
        l += Math.max(0, 1 - Math.hypot(u * 0.9, (t - 0.62) / (f ? 0.42 : 0.32))) * (f ? 2.3 : 1.5);
        // Wachstumsstreifen quer, Sprünge schräg
        if (!oben && cell(Math.floor((y + x * 0.2) / 2.2), fl, seed, 1902) > 0.88) l -= 0.8;
        if (Math.abs(((x * 0.7 + y + seed * 13) % 37) - cloud(x / 4, y / 9, seed, 1903) * 6) < 0.6) l += l > 2.6 ? -1.6 : 1.4;
        const kante = 1.1 / half;
        if (Math.abs(u - k0) < kante * 0.55 || (Math.abs(y - schulter) < 0.7 && fl < 2)) l = Math.max(l, 4.2);
        else if (Math.abs(u - k1) < kante * 0.55 || Math.abs(y - schulter) < 0.7) l += 1.2;
        if (u < -1 + kante) l = Math.max(l, 3.6);
        // was am Rand liegt, trennt den Stab von dem dahinter
        p.set(x, y, u > 1 - kante * 1.2 ? VIOLETT[0] : VIOLETT[clamp(Math.floor(l + 0.35), 0, 5)]);
      }
    }
  };
  // Splitter hinten, dann die drei großen, vorn die kleinen
  stab(42, 30, 62, 6, 1);
  stab(76, 88, 74, 5.4, 2);
  stab(30, 17, 48, 12.6, 3);
  stab(89, 103, 36, 11.6, 4);
  stab(60, 60, 2, 17.4, 5);
  stab(45, 40, 88, 6.4, 6);
  stab(77, 84, 94, 5.6, 7);
  stab(16, 6, 98, 4.6, 8);
  stab(103, 113, 100, 4.4, 9);
  // ---- Fels, aus dem sie gebrochen sind: Brocken, auf denen das Licht liegt
  const fels = (cx: number, cy: number, rx: number, ry: number, s: number): void => {
    for (let y = Math.floor(cy - ry); y < H; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
      const X = (x + 0.5 - cx) / rx,
        Y = (y + 0.5 - cy) / ry,
        r = Math.hypot(X, Math.min(Y, 0)) + (cloud(x / 4, y / 4, s, 1904) - 0.5) * 0.36;
      if (r > 1) continue;
      const fl = cell(Math.floor((x + y * 0.7) / 7), Math.floor((y - x * 0.4) / 6), s, 1905);
      let l = 2.7 - X * 0.9 - Y * 1.5 + (fl - 0.5) * 1.4 - (r > 0.88 && Y > -0.3 ? 1 : 0);
      if (cloud(x / 2.4, y / 2.4, s, 1906) > 0.72) l -= 1;
      // oben schlägt das Violett an
      if (Y < -0.45 && r > 0.72) p.set(x, y, VIOLETT[l > 2.8 ? 2 : 1]);
      else p.set(x, y, ROCK[clamp(Math.round(l), 0, 5)]);
    }
  };
  fels(24, 128, 18, 11, 1);
  fels(96, 128, 19, 12, 2);
  fels(44, 129, 14, 9, 3);
  fels(76, 129, 15, 8, 4);
  fels(60, 131, 13, 7, 5);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x < 6 || x > 113) && y > 116) p.erase(x, y);
  // Funkeln
  const stern = (cx: number, cy: number, r: number): void => {
    for (let k = -r; k <= r; k++) for (const [x, y] of [[k, 0], [0, k]]) if (p.has(cx + x, cy + y)) p.set(cx + x, cy + y, VIOLETT[Math.abs(k) < r ? 5 : 4]);
  };
  if (f) stern(53, 30, 4), stern(98, 66, 2), stern(22, 84, 1);
  else stern(66, 56, 3), stern(17, 70, 2), stern(104, 50, 1);
  p.outline(OUT);
  return p;
}

/** Tropfstein: Schicht um Schicht gewachsen, mit Wülsten, an denen das Wasser hängt. hoch = er steht am Boden */
function tropfstein(w: number, h: number, hoch: boolean, seed: number): Pix {
  const p = new Bildwerk();
  const S = hoch ? 1 : -1;
  /** ein Zapfen am Ansatz x, halb so breit wie r, L lang */
  const zapfen = (x: number, z: number, r: number, L: number, g: number): void => {
    const pts: V3[] = [];
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      pts.push([x + (cloud(t * 2.4, g, seed, 1911) - 0.5) * r * 0.9 * t, S * (t * L - 1), z]);
    }
    p.path(pts, (t) => Math.max(0.55, r * ((1 - t) ** (hoch ? 0.62 : 0.86) * (1 + 0.1 * Math.sin(t * L * 0.62 + g)) + (t < 0.12 ? (0.12 - t) * 2.2 : 0))), ROCK, (t, o) => {
      const y = Math.abs(o[1]) + (cloud(o[0] / 4, o[2] / 4, seed, 1912) - 0.5) * 3;
      // Sinterringe: unter jedem Wulst eine dunkle Rille
      const q = zig(y * 0.2 + g);
      t.l += q > 0.62 ? 0.14 : q < -0.66 ? -0.26 : 0;
      // Rinnen, in denen es herabläuft
      const a = (Math.atan2(t.nx, t.nz) / TAU) * 9;
      if (cloud(a * 1.3 + 20, y / 16, seed, 1913) > 0.68) t.l -= 0.18;
      if (Math.abs(cloud(o[0] / 3, o[1] / 9, seed, 1914) - 0.5) < 0.03) return ROCK[1];
      // nass: ein schmaler Glanz
      if (t.nx < -0.24 && t.nx > -0.5 && cloud(y / 5, g, seed, 1915) > 0.52) t.l += 0.34;
    }, { group: 10 + g, step: 4 });
  };
  const R = w / 2 - 2.4;
  zapfen(-R * 0.62, -4, R * 0.36, h * 0.46, 1);
  zapfen(R * 0.66, -3, R * 0.32, h * 0.6, 2);
  zapfen(0, 0, R * 0.74, h - 4, 3);
  zapfen(-R * 0.4, 6, R * 0.26, h * 0.3, 4);
  if (w > 24) zapfen(R * 0.34, 7, R * 0.24, h * 0.26, 5);
  const o = plate(p, w, h, { ay: hoch ? h : 0 });
  o.outline(OUT);
  // der Tropfen an der Spitze (am Boden: die nasse Kuppe)
  let tip = -1;
  for (let y = hoch ? 0 : h - 1; tip < 0 && y >= 0 && y < h; y += S) for (let x = 0; x < w; x++) if (o.has(x, y) && ((o.d[(y * w + x) * 4] << 16) | (o.d[(y * w + x) * 4 + 1] << 8) | o.d[(y * w + x) * 4 + 2]) !== OUT) {
    tip = y;
    o.set(x, y, NASS);
    if (!hoch) o.set(x, Math.min(h - 1, y + 1), NASS);
    break;
  }
  return o;
}

export const klammStein: Deko = {
  klkristall0: () => kristall(0),
  klkristall1: () => kristall(1),
  kltropf0: () => tropfstein(25, 55, false, 1),
  kltropf1: () => tropfstein(35, 75, false, 2),
  kltropf2: () => tropfstein(20, 35, false, 3),
  klstalag0: () => tropfstein(24, 36, true, 4),
  klstalag1: () => tropfstein(32, 56, true, 5),
};
