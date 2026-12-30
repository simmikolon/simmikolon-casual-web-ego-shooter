// Das Logo: HELLSPAM, in Stahl gemeißelt. Von oben fällt kaltes Licht darauf, von unten der Schein der Hölle; auf den
// Lettern hockt ein gehörnter Schädel. Jemand hat darauf geschossen, und seitdem blutet es.
//
// Hier entsteht alles, was still steht. Das Blut fließt (hud/logoblut.ts) – dafür kommt zum Bild eine Karte mit, wo etwas
// ist, woran es haften kann. Gezeichnet wird so grob wie Schrift und Anzeige: ein Bildpunkt ist ein Spielpixel, wie beim
// Zeichen (buildIcon). Die Maße in dieser Datei sind feiner; `K` rechnet sie um.
import { Pix, ramp, emi, type Col } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';

type P = [number, number];

/** Bildpunkte je Maß */
const K = 0.82;
/** Die Maße, in denen hier gezeichnet wird */
const W = 320,
  H = 120;
const CX = W / 2;
/** Das Logo in Bildpunkten; der Schriftzug sitzt mittig, unter `foot` ragen nur noch die Klingen hinunter */
export const LOGO = { w: Math.round(W * K), h: Math.round(H * K), foot: Math.round(78 * K) };
/** Der Schädel: Nasenwurzel und Größe */
const SKULL = { x: CX, y: 23, size: 42 };

export const INK: Col = 0x07030a;
export const STEEL = ramp('#0b0812', '#1a1626', '#302c44', '#4c4b68', '#727793', '#9ca8bb', '#ccd8df', '#f6fcff');
export const FIRE = ramp('#1a0508', '#3d0b0a', '#74180a', '#b5350a', '#ea6a12', '#ffa62e', '#ffdc70', '#fff8d8');
const SIDE = ramp('#070308', '#15070d', '#2c0c10', '#4e1510', '#8f2f0e');
export const BONE = ramp('#120b10', '#30231f', '#574436', '#867052', '#b8a27c', '#e2d3ae', '#fffbe8');
const HORN = ramp('#0a070b', '#1d1517', '#382a26', '#5b473a', '#8a7055', '#c0a67e', '#f0dfb8');

/** Raster 4 × 4: an den Übergängen zweier Töne wechseln sich die Punkte ab */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const grid = (x: number, y: number): number => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5;
export const tone = (R: Col[], v: number, x: number, y: number, dither = 0.7): Col => R[clamp(Math.round(v * (R.length - 1) + grid(x, y) * dither), 0, R.length - 1)];

// ---------------------------------------------------------------- Lettern

/** Eine Letter: Umrisse (der erste außen, weitere sind Löcher) in einem Feld, das 100 hoch ist; w = Breite, wide = Breite im Bild */
interface Letter {
  w: number;
  wide: number;
  rings: P[][];
}
const Ha: Letter = {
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
const WORD: [Letter, number][] = [[Ha, 3.5], [E, 3], [L, 2.5], [L, 9], [S, 2.5], [Pe, 1], [A, 2.5], [M, 0]];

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
export function cloud(seed: number): (x: number, y: number) => number {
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

/** Breite der Schräge vom Rand bis zur ebenen Fläche */
const BEVEL = 4.9;
/** Tiefe der Lettern nach unten */
const DEPTH = 6;

/** Einschusslöcher in den Lettern: wo, wie groß */
const SHOTS: [number, number, number][] = [[18, 47, 2.5], [120.5, 63, 2.3], [183, 62.5, 2.2], [209, 55, 2.4], [296, 42, 2.6]];
/** Risse */
const CRACKS: P[][] = [
  [[18, 47], [22, 53], [20, 58], [24, 65]],
  [[50, 38], [47, 45], [50, 50]],
  [[62, 60], [66, 65], [64, 71]],
  [[98, 47], [102, 53], [99, 58]],
  [[136, 52], [139, 57], [137, 63], [140, 68]],
  [[209, 55], [206, 61], [208, 67]],
  [[233, 56], [230, 62], [232, 66]],
  [[270, 40], [266, 47], [269, 53], [266, 58]],
  [[296, 42], [299, 50], [297, 57], [301, 64], [299, 70]],
];

/** Abstand von (x, y) zum nächsten Riss */
function cracked(x: number, y: number): number {
  let best = 1e9;
  for (const c of CRACKS)
    for (let i = 1; i < c.length; i++) {
      const [ax, ay] = c[i - 1],
        dx = c[i][0] - ax,
        dy = c[i][1] - ay;
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
      best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
    }
  return best;
}

/** Woran Blut haftet: nichts, das Gesicht einer Letter, ihre Seite, der Schädel */
export const AIR = 0,
  FACE = 1,
  FLANK = 2,
  SKIN = 3;

/** Die Lettern: erst die Tiefe, dann das Gesicht. In surf steht danach, wo sie sind, in who, die wievielte es ist (ab 1) */
function drawWord(p: Pix, surf: Uint8Array, who: Uint8Array): void {
  const word = setWord();
  const rough = cloud(1993);
  const q = { d: 0, nx: 0, ny: 0 };
  const { w, h } = p;
  const face = new Pix(w, h);
  const mask = who.slice();
  /** ein Bildpunkt */
  const px = 1 / K;
  word.forEach((o, id) => {
    for (let y = Math.max(0, Math.floor(o.y0 * K)); y < Math.min(h, Math.ceil(o.y1 * K)); y++) {
      for (let x = Math.max(0, Math.floor(o.x0 * K)); x < Math.min(w, Math.ceil(o.x1 * K)); x++) {
        const X = (x + 0.5) / K,
          Y = (y + 0.5) / K;
        if (!probe(o, X, Y, q)) continue;
        // Scharten: hier und da ist die Kante ausgebrochen
        const n = rough(X * 0.3, Y * 0.3);
        if (n > 0.72 && q.d < (n - 0.72) * 11 && Y > topAt(X) && Y < footAt(X) + 3) continue;
        const s = q.d < BEVEL ? 0.8 : 0;
        const nx = q.nx * s,
          ny = q.ny * s,
          nz = Math.sqrt(1 - s * s);
        const t = clamp((Y - topAt(X)) / (footAt(X) - topAt(X)), 0, 1);
        // Mond von links oben, Feuer von unten – je tiefer, desto mehr davon. Große, ruhige Flecken wie auf altem Eisen
        const age = (rough(X * 0.11 + 5, Y * 0.13 + 9) - 0.5) * 0.3;
        let cold = 0.1 + 0.95 * Math.max(0, nx * -0.44 + ny * -0.72 + nz * 0.4) * (1.15 - 0.45 * t) + age * (s ? 0.5 : 1);
        let hot = Math.max(0, nx * 0.42 * t + ny * 0.88 + nz * 0.24 * t * t) * (0.5 + 0.44 * t) + 0.1 * t + age * 0.35;
        // die Kante: oben und links ein heller Grat, unten glüht sie
        if (q.d < px) {
          if (ny < -0.2 || nx < -0.5) cold += 0.2;
          else if (ny > 0.3) hot += 0.14;
          else cold -= 0.1;
        }
        // Risse: ein dunkler Strich, daneben eine helle Lippe
        const c = cracked(X, Y);
        const lip = cracked(X - px, Y - px * 0.4);
        if (c < px * 0.56) cold = hot = -1;
        else if (lip < px * 0.56) cold += 0.2;
        // Einschüsse: das Loch, ringsum aufgeworfenes Blech
        for (const [sx, sy, r] of SHOTS) {
          const d = Math.hypot(X - sx, Y - sy);
          if (d < r) cold = hot = -1;
          else if (d < r + px * 1.15) {
            cold += X - sx + Y - sy > 0 ? 0.36 : 0.12;
            hot -= 0.2;
          }
        }
        face.set(x, y, cold < 0 && hot < 0 ? INK : hot > cold + 0.06 ? tone(FIRE, hot, x, y) : tone(STEEL, cold, x, y));
        mask[y * w + x] = id + 1;
        surf[y * w + x] = FACE;
      }
    }
  });
  // wo zwei Lettern sich berühren, trennt sie eine dunkle Fuge
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const m = mask[y * w + x],
        a = x + 1 < w ? mask[y * w + x + 1] : 0,
        b = y + 1 < h ? mask[(y + 1) * w + x] : 0;
      if (m && ((a && a !== m) || (b && b !== m))) face.set(x, y, INK);
    }
  const deep = Math.round(DEPTH * K);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (mask[y * w + x]) continue;
      for (let s = 1; s <= deep; s++) {
        // (die Tiefe flieht zur Mitte)
        const X = Math.round(x + ((x / K - CX) / 150) * s * 0.5);
        if (y - s < 0 || X < 0 || X >= w || !mask[(y - s) * w + X]) continue;
        p.set(x, y, tone(SIDE, s === 1 ? 1 : 0.62 * (1 - s / deep) + 0.1, x, y, 0.8));
        surf[y * w + x] = FLANK;
        who[y * w + x] = mask[(y - s) * w + X];
        break;
      }
    }
  p.blit(face, 0, 0);
  for (let i = 0; i < mask.length; i++) if (mask[i]) who[i] = mask[i];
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

/** Der Schädel: (cx, cy) ist die Nasenwurzel, s die Bildpunkte je Einheit (er ist rund 1,2 hoch). Mit surf: dort steht danach, wo er ist */
function drawSkull(p: Pix, cx: number, cy: number, s: number, surf?: Uint8Array): void {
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
  if (surf) for (let i = 0; i < surf.length; i++) if (skull.d[i * 4 + 3]) surf[i] = SKIN;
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

// ---------------------------------------------------------------- Der Fleck an der Wand

/** Höhenfeld aus Tropfen, die ineinanderlaufen */
class Blood {
  readonly f: Float32Array;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.f = new Float32Array(w * h).fill(-9);
  }
  drop(x: number, y: number, r: number): void {
    const { w, h } = this;
    const R = r + 1.4;
    for (let j = Math.max(0, Math.floor((y - R) * K)); j < Math.min(h, (y + R) * K); j++)
      for (let i = Math.max(0, Math.floor((x - R) * K)); i < Math.min(w, (x + R) * K); i++) {
        const d = r - Math.hypot((i + 0.5) / K - x, (j + 0.5) / K - y);
        const q = j * w + i;
        // weiches Maximum: wo zwei sich berühren, wächst eine Brücke
        const a = this.f[q];
        const t = clamp(0.5 + (0.5 * (d - a)) / 0.9, 0, 1);
        this.f[q] = a + (d - a) * t + 0.9 * t * (1 - t);
      }
  }
}

/** Wo es hinter dem Schriftzug an die Wand gespritzt ist: Mitte und Wucht */
const HITS: [number, number, number][] = [[CX - 4, 56, 19], [CX - 90, 56, 15], [CX + 80, 60, 16], [CX - 44, 68, 11], [CX + 136, 52, 9], [CX + 42, 48, 12], [CX - 130, 66, 8]];

/** Ein Treffer an der Wand: ein Klecks, aus dem Zungen schießen, jede mit einem Tropfen am Ende – und was davon abriss */
function splash(p: Pix): void {
  const rng = mulberry32(6);
  const b = new Blood(p.w, p.h);
  for (const [cx, cy, R] of HITS) {
    for (let i = 0; i < 7; i++) b.drop(cx + (rng() - 0.5) * R * 1.4, cy + (rng() - 0.5) * R * 0.9, R * (0.35 + rng() * 0.3));
    const n = 13;
    for (let i = 0; i < n; i++) {
      const a = ((i + rng() * 0.8) / n) * Math.PI * 2;
      const far = R * (0.9 + rng() ** 2 * 1.5);
      const r = 1.2 + rng() * R * 0.1;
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
      if (v > 0) p.set(x, y, tone(DARK, v < 0.9 ? 0.95 : clamp(0.62 - v * 0.05 + (wet((x / K) * 0.2, (y / K) * 0.2) - 0.5) * 0.5, 0.1, 0.7), x, y, 0.8));
    }
}

/** Woher es fließt, in Bildpunkten. Über eine Kante quillt es auf ganzer Breite (x bis x1), aus einem Loch an einer Stelle */
export interface Spring {
  x: number;
  x1: number;
  y: number;
  kind: 'edge' | 'hole' | 'maw';
}
/** Kanten, über die es quillt: von x bis x */
const EDGES: P[] = [[CX - 145, CX - 135], [CX - 87, CX - 70], [CX - 29, CX - 19], [CX + 47, CX + 60], [CX + 79, CX + 86], [CX + 104, CX + 116], [CX + 130, CX + 142]];

export interface LogoArt {
  /** alles, was still steht */
  logo: Pix;
  /** nur die Glut in den Augen, im selben Feld */
  eyes: Pix;
  /** woran Blut haftet (AIR, FACE, FLANK, SKIN), je Bildpunkt */
  surf: Uint8Array;
  springs: Spring[];
  /** dasselbe in Lagen, für den Vorspann: der Fleck an der Wand, die Hörner, die Lettern (und zu welcher ein Punkt gehört, ab 1), der Schädel */
  layers: { wall: Pix; horns: Pix; word: Pix; who: Uint8Array; skull: Pix };
}
/** So viele Lettern hat der Schriftzug */
export const LETTER_COUNT = WORD.length;

/** Das ganze Logo, noch ohne frisches Blut */
export function buildLogo(): LogoArt {
  const { w, h } = LOGO;
  const surf = new Uint8Array(w * h),
    who = new Uint8Array(w * h);
  const [wall, horns, word, skull] = [new Pix(w, h), new Pix(w, h), new Pix(w, h), new Pix(w, h)];
  drawWord(word, surf, who);
  ringed(word);
  // (der dunkle Rand gehört zur Letter daneben)
  for (let i = 0; i < who.length; i++) if (word.d[i * 4 + 3] && !who[i]) who[i] = who[i - 1] || who[i + 1] || who[i - w] || who[i + w] || 0;

  splash(wall);
  for (const m of [-1, 1]) {
    const f = (x: number, y: number): P => [CX + m * x, y];
    drawHorn(horns, K, [f(9, 14), f(20, 8), f(38, 9), f(58, 17), f(80, 20), f(98, 13), f(106, 1.5)], 7.4);
  }

  const springs: Spring[] = [];
  const at = (v: number): number => Math.round(v * K);
  for (const [x, x1] of EDGES) springs.push({ x: at(x), x1: at(x1), y: -1, kind: 'edge' });
  for (const [x, y] of SHOTS) springs.push({ x: at(x - 0.5), x1: at(x - 0.5), y: at(y + 1), kind: 'hole' });
  const { x: sx, y: sy, size } = SKULL;
  drawSkull(skull, sx * K, sy * K, size * K, surf);
  springs.push({ x: Math.floor((sx + HOLE.x * size) * K), x1: Math.floor((sx + HOLE.x * size) * K), y: at(sy - (HOLE.y - 0.05) * size), kind: 'hole' });
  springs.push({ x: at(sx - 0.17 * size), x1: at(sx + 0.17 * size), y: at(sy + 0.5 * size), kind: 'maw' });

  const logo = new Pix(w, h);
  for (const layer of [wall, horns, word, skull]) logo.blit(layer, 0, 0);
  const eyes = new Pix(w, h);
  for (let i = 0; i < logo.d.length; i += 4) if (logo.d[i + 3] === 128) eyes.d.set(logo.d.subarray(i, i + 4), i);
  return { logo, eyes, surf, springs, layers: { wall, horns, word, who, skull } };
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
