// Das Logo: HELLSPAM, in Stahl gemeißelt. Von oben fällt kaltes Licht darauf, von unten der Schein der Hölle; auf den
// Lettern hockt ein gehörnter Schädel, und von dort läuft das Blut.
//
// Gemessen wird in Spielpixeln (Maße: LOGO); `k` sagt, wie viele Bildpunkte einer davon bekommt. So gibt es dasselbe Logo
// grob (k = 1), fein für den Titel (k = 2) und für die Bilddateien (scripts/logo.mjs).
import { Pix, ramp, emi, type Col } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';

type P = [number, number];

/** Größe des Logos in Spielpixeln; der Schriftzug sitzt mittig, unter `foot` ragen nur noch Klingen und Tropfen */
export const LOGO = { w: 320, h: 120, foot: 78 };
const CX = LOGO.w / 2;
/** Der Schädel: Nasenwurzel und Größe */
const SKULL = { x: CX, y: 21.5, size: 38 };

const INK: Col = 0x07030a;
const STEEL = ramp('#0b0812', '#1a1626', '#302c44', '#4c4b68', '#727793', '#9ca8bb', '#ccd8df', '#f6fcff');
const FIRE = ramp('#1a0508', '#3d0b0a', '#74180a', '#b5350a', '#ea6a12', '#ffa62e', '#ffdc70', '#fff8d8');
const SIDE = ramp('#070308', '#15070d', '#2c0c10', '#4e1510', '#8f2f0e');
const GORE = ramp('#240206', '#4c0509', '#7d0910', '#b01116', '#dc2622', '#ff7a66', '#fff2ea');
const BONE = ramp('#120b10', '#30231f', '#574436', '#867052', '#b8a27c', '#e2d3ae', '#fffbe8');
const HORN = ramp('#0a070b', '#1d1517', '#382a26', '#5b473a', '#8a7055', '#c0a67e', '#f0dfb8');

/** Raster 4 × 4: an den Übergängen zweier Töne wechseln sich die Punkte ab */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const grid = (x: number, y: number): number => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5;
const tone = (R: Col[], v: number, x: number, y: number, dither = 0.7): Col => R[clamp(Math.round(v * (R.length - 1) + grid(x, y) * dither), 0, R.length - 1)];

// ---------------------------------------------------------------- Lettern

/** Eine Letter: Umrisse (der erste außen, weitere sind Löcher) in einem Feld, das 100 hoch ist; w = Breite, wide = Breite im Bild */
interface Letter {
  w: number;
  wide: number;
  rings: P[][];
}
const H: Letter = {
  w: 100,
  wide: 47,
  rings: [
    [[-20, -22], [6, -8], [31, 3], [31, 36], [42, 36], [50, 27], [58, 36], [69, 36], [69, 6], [82, 0], [108, -14], [100, 10], [100, 88], [109, 113], [84, 101], [69, 97], [69, 63], [58, 63], [50, 73], [42, 63], [31, 63], [31, 101], [12, 122], [-12, 162], [-3, 118], [0, 84], [0, 6]],
  ],
};
const E: Letter = {
  w: 76,
  wide: 32,
  rings: [
    [[-9, -10], [12, 0], [58, 0], [82, -12], [73, 29], [58, 23], [31, 23], [31, 38], [47, 38], [62, 30], [57, 49], [62, 69], [47, 61], [31, 61], [31, 77], [58, 77], [74, 68], [84, 112], [60, 100], [12, 100], [-9, 111], [0, 88], [0, 12]],
  ],
};
const L: Letter = {
  w: 68,
  wide: 30,
  rings: [[[-9, -13], [10, 0], [38, -8], [31, 12], [31, 76], [50, 76], [67, 58], [66, 84], [76, 112], [52, 100], [12, 100], [-9, 111], [0, 88], [0, 10]]],
};
const S: Letter = {
  w: 76,
  wide: 28.5,
  rings: [
    [[80, -12], [73, 33], [59, 23], [37, 23], [31, 28], [31, 33], [37, 38], [61, 38], [76, 52], [76, 87], [62, 100], [16, 100], [-8, 113], [2, 66], [16, 77], [39, 77], [45, 72], [45, 67], [39, 62], [15, 62], [0, 48], [0, 13], [14, 0], [56, 0]],
  ],
};
const Pe: Letter = {
  w: 78,
  wide: 28.5,
  rings: [
    [[-9, -10], [12, 0], [62, 0], [78, 14], [78, 54], [62, 68], [31, 68], [31, 96], [14, 132], [6, 108], [0, 88], [0, 12]],
    [[31, 23], [42, 23], [48, 29], [48, 39], [42, 45], [31, 45]],
  ],
};
const A: Letter = {
  w: 90,
  wide: 33.5,
  rings: [
    [[45, -20], [54, 0], [64, 4], [88, 86], [100, 113], [74, 100], [60, 100], [56, 80], [34, 80], [30, 100], [16, 100], [-10, 113], [2, 86], [26, 4], [36, 0]],
    [[45, 30], [51, 58], [39, 58]],
  ],
};
const M: Letter = {
  w: 116,
  wide: 45,
  rings: [
    [[-9, -12], [35, 2], [58, 40], [81, 3], [108, -8], [136, -22], [116, 6], [116, 84], [119, 118], [128, 162], [102, 122], [80, 101], [80, 53], [62, 83], [58, 98], [54, 83], [36, 53], [36, 98], [16, 102], [-9, 113], [0, 88], [0, 10]],
  ],
};
/** Der Schriftzug und der Abstand hinter jeder Letter */
const WORD: [Letter, number][] = [[H, 3.5], [E, 3], [L, 2.5], [L, 8], [S, 3], [Pe, 1], [A, 2.5], [M, 0]];

/** Ober- und Grundlinie: zur Mitte hin duckt sich der Schriftzug unter den Schädel */
const bend = (x: number): number => Math.abs((x - CX) / 138) ** 1.6;
const topAt = (x: number): number => 37 - 19 * bend(x);
const footAt = (x: number): number => 72 + 3 * bend(x);

interface Edge {
  ax: number;
  ay: number;
  dx: number;
  dy: number;
  l2: number;
}
/** Eine Letter an ihrem Platz: verbogen, in kurze Kanten zerlegt */
interface Placed {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  edges: Edge[];
}

function setWord(): Placed[] {
  let total = 0;
  for (const [l, gap] of WORD) total += l.wide + gap;
  let x = CX - total / 2;
  return WORD.map(([l, gap]) => {
    const s = l.wide / l.w;
    const put = ([u, v]: P): P => {
      const X = x + u * s,
        t = topAt(X);
      return [X, t + ((footAt(X) - t) * v) / 100];
    };
    const o: Placed = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, edges: [] };
    for (const ring of l.rings) {
      const pts: P[] = [];
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length];
        const n = Math.max(1, Math.ceil(Math.abs(b[0] - a[0]) / 14));
        for (let q = 0; q < n; q++) pts.push(put([a[0] + ((b[0] - a[0]) * q) / n, a[1] + ((b[1] - a[1]) * q) / n]));
      });
      pts.forEach(([ax, ay], i) => {
        const [bx, by] = pts[(i + 1) % pts.length];
        o.edges.push({ ax, ay, dx: bx - ax, dy: by - ay, l2: (bx - ax) ** 2 + (by - ay) ** 2 || 1 });
        o.x0 = Math.min(o.x0, ax);
        o.y0 = Math.min(o.y0, ay);
        o.x1 = Math.max(o.x1, ax);
        o.y1 = Math.max(o.y1, ay);
      });
    }
    x += l.wide + gap;
    return o;
  });
}

/** Liegt (x, y) in der Letter, wie weit ist es bis zu ihrem Rand – und in welche Richtung? */
function probe(o: Placed, x: number, y: number, out: { d: number; nx: number; ny: number }): boolean {
  let inside = false,
    best = 1e9;
  for (const e of o.edges) {
    const px = x - e.ax,
      py = y - e.ay;
    if (e.ay > y !== e.ay + e.dy > y && px < (py * e.dx) / e.dy) inside = !inside;
    const t = clamp((px * e.dx + py * e.dy) / e.l2, 0, 1);
    const qx = px - e.dx * t,
      qy = py - e.dy * t;
    const d2 = qx * qx + qy * qy;
    if (d2 < best) {
      best = d2;
      out.nx = qx;
      out.ny = qy;
    }
  }
  out.d = Math.sqrt(best);
  if (out.d > 0) {
    out.nx /= -out.d;
    out.ny /= -out.d;
  }
  return inside;
}

/** Rauschen aus zufälligen Stützstellen, dazwischen weich */
function cloud(seed: number): (x: number, y: number) => number {
  const rng = mulberry32(seed);
  const N = 64;
  const v = Float32Array.from({ length: N * N }, () => rng());
  return (x, y) => {
    const xi = Math.floor(x),
      yi = Math.floor(y);
    const fx = x - xi,
      fy = y - yi;
    const u = fx * fx * (3 - 2 * fx),
      w = fy * fy * (3 - 2 * fy);
    const at = (a: number, b: number): number => v[(b & (N - 1)) * N + (a & (N - 1))];
    return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - w) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * w;
  };
}

/** Breite der Schräge vom Rand bis zum Grat */
const BEVEL = 4.6;
/** Tiefe der Lettern nach unten */
const DEPTH = 5;

/** Die Lettern: erst die Tiefe, dann das Gesicht. mask bekommt je Punkt 1, wo ein Gesicht ist */
function drawWord(p: Pix, k: number, mask: Uint8Array): void {
  const word = setWord();
  const rough = cloud(1993),
    fine = cloud(666);
  const q = { d: 0, nx: 0, ny: 0 };
  const { w, h } = p;
  const face = new Pix(w, h);
  word.forEach((o, id) => {
    for (let y = Math.max(0, Math.floor(o.y0 * k)); y < Math.min(h, Math.ceil(o.y1 * k)); y++) {
      for (let x = Math.max(0, Math.floor(o.x0 * k)); x < Math.min(w, Math.ceil(o.x1 * k)); x++) {
        const X = (x + 0.5) / k,
          Y = (y + 0.5) / k;
        if (!probe(o, X, Y, q)) continue;
        // Scharten: hier und da ist die Kante ausgebrochen
        const n = rough(X * 0.42, Y * 0.42);
        if (n > 0.74 && q.d < (n - 0.74) * 9) continue;
        const slope = clamp(1 - Math.max(0, q.d - BEVEL + 0.8) / 0.8, 0, 1);
        const grain = fine(X * 0.9, Y * 0.9) - 0.5;
        const s = 0.8 * slope;
        const nx = q.nx * s + grain * 0.2,
          ny = q.ny * s + (fine(Y * 0.8 + 9, X * 0.8) - 0.5) * 0.12,
          nz = Math.sqrt(Math.max(0.05, 1 - s * s));
        const t = clamp((Y - topAt(X)) / (footAt(X) - topAt(X)), 0, 1);
        // Mond von links oben, Feuer von unten – je tiefer, desto mehr davon
        let cold = 0.12 + 0.95 * Math.max(0, nx * -0.42 + ny * -0.72 + nz * 0.42) * (1.1 - 0.4 * t);
        let hot = Math.max(0, nx * 0.42 * t + ny * 0.88 + nz * 0.2 * t * t) * (0.5 + 0.44 * t) + 0.12 * t;
        if (q.d < 0.75 && ny < -0.2) cold += 0.22;
        if (q.d < 0.75 && ny > 0.3) hot += 0.16;
        // Narben
        const pit = rough(X * 0.7 + 20, Y * 0.7 + 7);
        if (pit > 0.8) {
          cold -= 0.2;
          hot -= 0.16;
        }
        face.set(x, y, hot > cold + 0.06 ? tone(FIRE, hot, x, y) : tone(STEEL, cold, x, y));
        mask[y * w + x] = id + 1;
      }
    }
  });
  // wo zwei Lettern sich berühren, trennt sie eine dunkle Fuge
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const m = mask[y * w + x];
      for (let i = 1; m && i <= k; i++) {
        const a = x + i < w ? mask[y * w + x + i] : 0,
          b = y + i < h ? mask[(y + i) * w + x] : 0;
        if ((a && a !== m) || (b && b !== m)) face.set(x, y, INK);
      }
    }
  const deep = DEPTH * k;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (mask[y * w + x]) continue;
      for (let s = 1; s <= deep; s++) {
        // (die Tiefe flieht zur Mitte)
        const X = Math.round(x + ((x / k - CX) / 150) * s * 0.5);
        if (y - s < 0 || X < 0 || X >= w || !mask[(y - s) * w + X]) continue;
        const v = s <= k * 0.9 ? 1 : 0.62 * (1 - s / deep) + 0.1;
        p.set(x, y, tone(SIDE, v, x, y, 0.8));
        break;
      }
    }
  p.blit(face, 0, 0);
}

// ---------------------------------------------------------------- Schädel

const ball = (x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): number => {
  const a = (x - cx) / rx,
    b = (y - cy) / ry,
    c = (z - cz) / rz;
  const q = Math.sqrt(a * a + b * b + c * c);
  const g = Math.sqrt((a / rx) ** 2 + (b / ry) ** 2 + (c / rz) ** 2);
  return g > 0 ? (q * (q - 1)) / g : -Math.min(rx, ry, rz);
};
type V = [number, number, number];
/** Kegel von a nach b mit runden Enden */
const rod = (x: number, y: number, z: number, a: V, b: V, ra: number, rb = ra): number => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2];
  const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - ra - (rb - ra) * t;
};
const blend = (a: number, b: number, k: number): number => {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return b + (a - b) * h - k * h * (1 - h);
};

/** Zähne des Oberkiefers: Winkel im Bogen, Länge, Dicke */
const FANGS: [number, number, number][] = [[0.17, 0.12, 0.036], [0.5, 0.11, 0.034], [0.86, 0.27, 0.05], [1.28, 0.12, 0.036]];
/** Augenhöhlen: Mitte, Neigung (innen tief, außen hoch), halbe Breite und Höhe */
const EYE = { x: 0.175, y: -0.03, c: Math.cos(0.42), s: Math.sin(0.42), rx: 0.135, ry: 0.105 };
const eyeU = (x: number, y: number): number => (x - EYE.x) * EYE.c + (y - EYE.y) * EYE.s;
const eyeV = (x: number, y: number): number => (y - EYE.y) * EYE.c - (x - EYE.x) * EYE.s;
/** Einschussloch in der Stirn */
const HOLE = { x: 0.15, y: 0.29, r: 0.048 };

/** Abstand zum Knochen; x rechts, y oben, z nach vorn. Der Unterkiefer fehlt: der Schädel beißt in die Lettern */
function bone(x: number, y: number, z: number): number {
  x = Math.abs(x);
  let d = blend(ball(x, y, z, 0, 0.2, -0.06, 0.41, 0.3, 0.46), ball(x, y, z, 0, -0.12, 0.14, 0.25, 0.32, 0.27), 0.12);
  // zornige Brauen: über der Nase tief, zur Schläfe hin hoch
  d = blend(d, rod(x, y, z, [0.03, 0.03, 0.42], [0.33, 0.17, 0.27], 0.07, 0.06), 0.05);
  // Jochbeine: von der Schläfe unter dem Auge entlang zum Kiefer
  d = blend(d, rod(x, y, z, [0.36, -0.04, 0.02], [0.3, -0.19, 0.25], 0.045, 0.07), 0.05);
  d = blend(d, rod(x, y, z, [0.3, -0.19, 0.25], [0.16, -0.32, 0.32], 0.065, 0.05), 0.05);
  // Oberkiefer
  d = blend(d, ball(x, y, z, 0, -0.38, 0.2, 0.21, 0.13, 0.2), 0.05);
  d = Math.max(d, -ball(eyeU(x, y), eyeV(x, y), z, 0, 0, 0.42, EYE.rx, EYE.ry, 0.24));
  d = Math.max(d, -rod(x, y, z, [0.01, -0.13, 0.5], [0.05, -0.25, 0.46], 0.025, 0.042));
  // eingefallen: Schläfen und Wangen
  d = Math.max(d, -(Math.hypot(x - 0.5, y - 0.08, z - 0.2) - 0.13));
  d = Math.max(d, -(Math.hypot(x - 0.31, (y + 0.4) * 0.8, z - 0.3) - 0.11));
  for (const [a, l, r] of FANGS) {
    const X = Math.sin(a) * 0.21,
      Z = 0.15 + Math.cos(a) * 0.215;
    d = Math.min(d, rod(x, y, z, [X, -0.46, Z], [X * 0.97, -0.48 - l, Z], r, r * (l > 0.2 ? 0.12 : 0.5)));
  }
  return d;
}

/** Der Schädel: (cx, cy) ist die Nasenwurzel, s die Bildpunkte je Einheit (er ist rund 1,2 hoch) */
function drawSkull(p: Pix, cx: number, cy: number, s: number): void {
  const pitch = 0.12;
  const cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const at = (x: number, y: number, z: number): number => bone(x, y * cp + z * sp, z * cp - y * sp);
  const e = 0.014;
  const rough = cloud(13);
  const skull = new Pix(p.w, p.h);
  for (let py = Math.max(0, Math.floor(cy - 0.7 * s)); py < Math.min(p.h, cy + 0.9 * s); py++)
    for (let px = Math.max(0, Math.floor(cx - 0.5 * s)); px < Math.min(p.w, cx + 0.5 * s); px++) {
      const X = (px + 0.5 - cx) / s,
        Y = -(py + 0.5 - cy) / s;
      let z = 0.75,
        hit = false;
      for (let i = 0; i < 48 && z > -0.6; i++) {
        const r = at(X, Y, z);
        if (r < 0.005) {
          hit = true;
          break;
        }
        z -= r * 0.8;
      }
      if (!hit) continue;
      let nx = at(X + e, Y, z) - at(X - e, Y, z),
        ny = at(X, Y + e, z) - at(X, Y - e, z),
        nz = at(X, Y, z + e) - at(X, Y, z - e);
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l;
      ny /= l;
      nz /= l;
      // in Höhlen und Winkeln bleibt es dunkel
      const free = clamp(at(X + nx * 0.13, Y + ny * 0.13, z + nz * 0.13) / 0.13, 0, 1);
      const by = Y * cp + z * sp,
        bz = z * cp - Y * sp,
        ax = Math.abs(X);
      const socket = (eyeU(ax, by) / (EYE.rx + 0.012)) ** 2 + (eyeV(ax, by) / (EYE.ry + 0.012)) ** 2;
      // Nasenloch: ein umgedrehtes Herz
      const nose = bz > 0 && (Math.hypot(ax - 0.036, by + 0.245) < 0.042 || (by < -0.1 && by > -0.245 && ax < (-0.1 - by) * 0.52));
      let cold = (0.02 + 1.02 * Math.max(0, nx * -0.5 + ny * 0.66 + nz * 0.42)) * (0.3 + 0.7 * free);
      let hot = Math.max(0, nx * 0.15 - ny * 0.95) * (0.3 + 0.7 * free) * (by > -0.1 && ax < 0.08 ? 0.2 : 0.62);
      // Zähne: unten heller, oben am Kiefer dunkle Wurzeln
      if (by < -0.45) cold = cold * 0.7 + clamp((-0.45 - by) * 3.2, 0, 0.4);
      if ((socket < 1 && bz > 0) || nose) {
        cold = bz < 0.35 || nose ? 0 : cold * 0.35;
        hot = 0;
      }
      // Flecken, eine Naht über den Schädel
      if (rough(X * 9 + 30, by * 9 + 30) > 0.72) cold -= 0.1;
      if (Math.abs(X + 0.1 + 0.05 * Math.sin(by * 34) + (by - 0.3) * 0.5) < 0.45 / s + 0.004 && by > 0.16) cold -= 0.26;
      const shot = Math.hypot(X - HOLE.x, by - HOLE.y) / HOLE.r;
      if (bz > 0 && shot < 1.7) cold = shot < 1 ? 0 : cold + 0.18;
      skull.set(px, py, hot > cold ? tone(FIRE, hot, px, py) : tone(BONE, cold, px, py, 0.8));
    }
  // Glut in den Höhlen: schmal, wie ein Blick
  const HEAT = ['#8a1a04', '#e0480a', '#ff9a24', '#ffe07a', '#ffffff'].map((c) => emi(c));
  const ey0 = -(EYE.y * cp - 0.36 * sp);
  for (const side of [-1, 1])
    for (let y = Math.floor(cy + (ey0 - 0.1) * s); y <= cy + (ey0 + 0.1) * s; y++)
      for (let x = Math.floor(cx + side * EYE.x * s - 0.13 * s); x <= cx + side * EYE.x * s + 0.13 * s; x++) {
        const dx = ((x + 0.5 - cx) / s) * side - EYE.x,
          dy = -((y + 0.5 - cy) / s - ey0);
        const u = (dx * EYE.c + dy * EYE.s + 0.012) / 0.1,
          v = (dy * EYE.c - dx * EYE.s + 0.012) / 0.05;
        const r = Math.hypot(u, v);
        if (r < 1 && skull.has(x, y)) skull.set(x, y, HEAT[clamp(Math.floor((1 - r) * 6.2), 0, 4)]);
      }
  p.blit(ringed(skull), 0, 0);
}
/** Zieht einen dunklen Rand ringsum, n Punkte breit */
function ringed(src: Pix, n = 1): Pix {
  for (let i = 0; i < n; i++) src.outline(INK);
  return src;
}

/** Ein Horn: Stützpunkte seiner Mitte, vom Schädel zur Spitze; r0 = Dicke an der Wurzel. Quer darüber laufen Wülste. */
function drawHorn(p: Pix, k: number, pts: P[], r0: number): void {
  const horn = new Pix(p.w, p.h);
  // die Linie durch die Stützpunkte, weich gebogen (Catmull-Rom)
  const line: { x: number; y: number; r: number; s: number }[] = [];
  let s = 0;
  const g = (i: number): P => pts[clamp(i, 0, pts.length - 1)];
  const N = 40;
  for (let i = 0; i < pts.length - 1; i++)
    for (let j = 0; j < N; j++) {
      const t = j / N;
      const f = (a: number, b: number, c: number, d: number): number => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      const x = f(g(i - 1)[0], g(i)[0], g(i + 1)[0], g(i + 2)[0]),
        y = f(g(i - 1)[1], g(i)[1], g(i + 1)[1], g(i + 2)[1]);
      const last = line[line.length - 1];
      if (last) s += Math.hypot(x - last.x, y - last.y);
      const T = (i + t) / (pts.length - 1);
      line.push({ x, y, r: r0 * (1 - T) ** 0.72 + 0.35, s });
    }
  // je Punkt die Stelle der Linie, der er (gemessen an ihrer Dicke) am nächsten liegt
  const { w, h } = p;
  const near = new Float32Array(w * h).fill(1),
    who = new Int16Array(w * h).fill(-1);
  line.forEach((q, i) => {
    for (let y = Math.max(0, Math.floor((q.y - q.r) * k)); y < Math.min(h, (q.y + q.r) * k); y++)
      for (let x = Math.max(0, Math.floor((q.x - q.r) * k)); x < Math.min(w, (q.x + q.r) * k); x++) {
        const d = Math.hypot((x + 0.5) / k - q.x, (y + 0.5) / k - q.y) / q.r;
        if (d >= near[y * w + x]) continue;
        near[y * w + x] = d;
        who[y * w + x] = i;
      }
  });
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (who[y * w + x] < 0) continue;
      const best = near[y * w + x],
        at = line[who[y * w + x]];
      const X = (x + 0.5) / k,
        Y = (y + 0.5) / k;
      const nx = (X - at.x) / at.r,
        ny = (Y - at.y) / at.r,
        nz = Math.sqrt(Math.max(0, 1 - best * best));
      // Wülste: dicht an der Wurzel, zur Spitze hin glatt
      const wave = Math.sin(at.s * 2.1) * clamp((at.r - 1.2) / 2.2, 0, 1);
      const cold = 0.06 + 0.92 * Math.max(0, nx * -0.35 + ny * -0.76 + nz * 0.42) + wave * 0.16;
      const hot = Math.max(0, ny * 0.9 + nz * 0.05) * 0.62 + wave * 0.1;
      horn.set(x, y, hot > cold ? tone(FIRE, hot, x, y) : tone(HORN, cold, x, y));
    }
  p.blit(ringed(horn), 0, 0);
}

// ---------------------------------------------------------------- Blut

/** Blut als Höhenfeld: Tropfen, die ineinanderlaufen */
class Blood {
  readonly f: Float32Array;
  constructor(
    readonly w: number,
    readonly h: number,
    readonly k: number,
  ) {
    this.f = new Float32Array(w * h).fill(-9);
  }
  drop(x: number, y: number, r: number): void {
    const { k, w, h } = this;
    const R = r + 1.4;
    for (let j = Math.max(0, Math.floor((y - R) * k)); j < Math.min(h, (y + R) * k); j++)
      for (let i = Math.max(0, Math.floor((x - R) * k)); i < Math.min(w, (x + R) * k); i++) {
        const d = r - Math.hypot((i + 0.5) / k - x, (j + 0.5) / k - y);
        const q = j * w + i;
        // weiches Maximum: wo zwei sich berühren, wächst eine Brücke
        const a = this.f[q];
        const t = clamp(0.5 + (0.5 * (d - a)) / 0.9, 0, 1);
        this.f[q] = a + (d - a) * t + 0.9 * t * (1 - t);
      }
  }
  /** Ein Rinnsal von (x, y) hinab bis y1: oben breit, dann schmal, unten der Tropfen */
  run(x: number, y: number, y1: number, r: number, rng: () => number): void {
    const n = Math.ceil((y1 - y) * 1.6);
    let X = x,
      v = 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      v = v * 0.8 + (rng() - 0.5) * 0.12;
      X += v;
      this.drop(X, y + (y1 - y) * t, r * (t < 0.2 ? 1.25 - t * 2.2 : 0.8 - 0.22 * Math.sin(t * 3)));
    }
    this.drop(X, y1 - 0.2, r * 1.2);
    this.drop(X, y1 + r * 0.45, r * 1.02);
  }
  paint(p: Pix): void {
    const { f, w, h, k } = this;
    const at = (x: number, y: number): number => Math.max(-0.4, f[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)]);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const v = f[y * w + x];
        if (v <= 0) continue;
        const gx = (at(x + 1, y) - at(x - 1, y)) * 0.5 * k,
          gy = (at(x, y + 1) - at(x, y - 1)) * 0.5 * k;
        const flat = clamp(v / 1.6, 0, 1);
        const nz = 0.35 + flat;
        const l = Math.hypot(gx, gy, nz);
        // (das Feld steigt zur Mitte an: sein Gefälle zeigt nach außen)
        const lit = (gx * 0.45 + gy * 0.7 + nz * 0.5) / l;
        const spec = Math.max(0, (gx * 0.42 + gy * 0.62 + nz * 0.66) / l) ** 14;
        let c = 0.16 + 0.5 * Math.max(0, lit);
        if (v < 0.75 / k) c -= 0.16;
        p.set(x, y, spec > 0.62 && v > 0.5 ? GORE[spec > 0.86 ? 6 : 5] : tone(GORE, c, x, y, 0.5));
      }
  }
}

/** Wo es hinter dem Schriftzug an die Wand gespritzt ist: Mitte und Wucht */
const HITS: [number, number, number][] = [[CX - 4, 56, 19], [CX - 90, 56, 15], [CX + 80, 60, 16], [CX - 44, 68, 11], [CX + 136, 52, 9], [CX + 42, 48, 12], [CX - 130, 66, 8]];

/** Ein Treffer an der Wand: ein Klecks, aus dem Zungen schießen, jede mit einem Tropfen am Ende – und was davon abriss */
function splash(p: Pix, k: number): void {
  const rng = mulberry32(6);
  const b = new Blood(p.w, p.h, k);
  for (const [cx, cy, R] of HITS) {
    for (let i = 0; i < 7; i++) b.drop(cx + (rng() - 0.5) * R * 1.4, cy + (rng() - 0.5) * R * 0.9, R * (0.35 + rng() * 0.3));
    const n = 13;
    for (let i = 0; i < n; i++) {
      const a = ((i + rng() * 0.8) / n) * Math.PI * 2;
      const far = R * (0.9 + rng() ** 2 * 1.5);
      const r = 0.8 + rng() * R * 0.09;
      const c = Math.cos(a) * 1.25,
        s = Math.sin(a);
      for (let t = 0.4; t <= 1; t += 0.4 / far) b.drop(cx + c * far * t, cy + s * far * t, r * (1.7 - 1.35 * t));
      b.drop(cx + c * far, cy + s * far, r * 0.95);
      let d = far;
      for (let q = 0; q < 3 && rng() < 0.7; q++) {
        d += 2.5 + rng() * R * 0.3;
        b.drop(cx + c * d, cy + s * d, r * (0.85 - q * 0.2) * (0.5 + rng() * 0.5));
      }
    }
  }
  const DARK = ramp('#16020a', '#2b040b', '#45060d', '#640910');
  const wet = cloud(5);
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      const v = b.f[y * p.w + x];
      if (v > 0) p.set(x, y, tone(DARK, v < 0.8 / k ? 0.95 : clamp(0.62 - v * 0.05 + (wet((x / k) * 0.2, (y / k) * 0.2) - 0.5) * 0.5, 0.1, 0.7), x, y, 0.8));
    }
}

/** Wo Blut auf dem Schriftzug liegt: von x bis x, wie dick, wie viele Rinnsale und wie weit sie reichen */
const POOLS: [number, number, number, number, number][] = [
  [CX - 146, CX - 136, 2, 3, 40],
  [CX - 88, CX - 69, 2.2, 4, 28],
  [CX - 29, CX - 19, 2, 3, 30],
  [CX - 10, CX - 1, 1.8, 3, 26],
  [CX + 27, CX + 34, 1.7, 2, 24],
  [CX + 47, CX + 60, 2, 4, 26],
  [CX + 79, CX + 86, 1.6, 2, 18],
  [CX + 104, CX + 115, 1.8, 3, 20],
  [CX + 130, CX + 142, 2.2, 3, 42],
];

/** Hier lösen sich im Titel Tropfen (hud/logo.ts): unter dem Maul und an den Spitzen der Klingen */
export const LOGO_DRIPS: [number, number][] = [[154, 83], [203, 88], [7, 113], [312, 113]];

export interface LogoArt {
  logo: Pix;
  /** nur die Glut in den Augen, im selben Feld */
  eyes: Pix;
}

/** Das ganze Logo; k = Bildpunkte je Spielpixel (gebrochene gehen auch) */
export function buildLogo(k: number): LogoArt {
  const w = Math.round(LOGO.w * k),
    h = Math.round(LOGO.h * k);
  const p = new Pix(w, h);
  const mask = new Uint8Array(w * h);
  const word = new Pix(w, h);
  drawWord(word, k, mask);

  splash(p, k);
  for (const m of [-1, 1]) {
    const f = (x: number, y: number): P => [CX + m * x, y];
    drawHorn(p, k, [f(9, 14), f(20, 8), f(38, 9), f(58, 17), f(80, 20), f(98, 13), f(106, 1.5)], 7.4);
  }
  p.blit(ringed(word, k), 0, 0);

  const rng = mulberry32(77);
  const blood = new Blood(w, h, k);
  const solid = (x: number, y: number): boolean => mask[clamp(Math.floor(y * k), 0, h - 1) * w + clamp(Math.floor(x * k), 0, w - 1)] > 0;
  /** erste Zeile von oben, in der bei x eine Letter steht */
  const roof = (x: number): number => {
    for (let y = 0; y < LOGO.h; y += 1 / k) if (solid(x, y)) return y;
    return -1;
  };
  for (const [x0, x1, thick, n, reach] of POOLS) {
    for (let x = x0; x <= x1; x += 0.7) {
      const y = roof(x);
      const edge = Math.min(1, (x - x0) / 3, (x1 - x) / 3);
      if (y >= 0) blood.drop(x, y + thick * 0.4, thick * (0.45 + 0.55 * edge) + rng() * 0.5);
    }
    for (let i = 0; i < n; i++) {
      const x = x0 + ((i + 0.25 + rng() * 0.5) / n) * (x1 - x0);
      const y = roof(x);
      if (y < 0) continue;
      let end = y + reach * (0.3 + 0.7 * rng() ** 1.4);
      // (im Freien hängt ein Tropfen höchstens ein Stück unter der Kante)
      let last = end;
      while (last > y && !solid(x, last)) last -= 0.5;
      end = Math.min(end, last + 3 + rng() * 5);
      blood.run(x, y + 1, end, 1 + rng() * 0.9, rng);
    }
  }
  blood.paint(p);

  const { x: sx, y: sy, size } = SKULL;
  drawSkull(p, sx * k, sy * k, size * k);
  // aus dem Loch in der Stirn, und was ihm aus dem Maul läuft
  const wound = new Blood(w, h, k);
  wound.drop(sx + HOLE.x * size, sy - (HOLE.y - 0.04) * size, 1);
  wound.run(sx + HOLE.x * size, sy - (HOLE.y - 0.05) * size, sy - 0.02 * size, 0.75, rng);
  for (let i = -7; i <= 7; i++) wound.drop(sx + i * 1.05, sy + size * (0.57 + 0.03 * Math.sin(i * 1.7)) + rng() * 0.8, 0.8 + rng() * 0.6);
  for (const [x, y, len, r] of [[-6.2, 0.62, 13, 1], [-3, 0.58, 6, 0.8], [0.8, 0.58, 17, 1.1], [3.6, 0.58, 4, 0.8], [6.3, 0.62, 10, 1]]) wound.run(sx + x, sy + y * size, sy + y * size + len, r, rng);
  wound.paint(p);

  const eyes = new Pix(w, h);
  for (let i = 0; i < p.d.length; i += 4) if (p.d[i + 3] === 128) eyes.d.set(p.d.subarray(i, i + 4), i);
  return { logo: p, eyes };
}

/** Das Zeichen: der Schädel allein, die Hörner steil hinauf – für Reiter im Browser und Symbole. size = Kantenlänge in Bildpunkten */
export function buildIcon(size: number): Pix {
  const k = size / 64;
  const p = new Pix(size, size);
  for (const m of [-1, 1]) {
    const f = (x: number, y: number): P => [32 + m * x, y];
    drawHorn(p, k, [f(11, 22), f(20, 21), f(26.5, 15.5), f(28, 9), f(24, 1.5)], 6.2);
  }
  drawSkull(p, 32 * k, 30.5 * k, 41 * k);
  return p;
}
