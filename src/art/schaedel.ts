// Der Schädel: einmal als Körper beschrieben, aus jeder Richtung und in jeder Größe gezeichnet. Das Beinhaus besteht
// daraus – die Schädel in den Mauern und Regalen, die, die sich nach einem umdrehen, und der des Riesen.
//
// Gerechnet wird mit einer Abstandsfunktion: von jedem Pixel aus tastet sich ein Strahl bis zum Knochen vor. Was dabei
// herauskommt (Lage, Neigung, Tiefe), wird je Größe und Drehung nur einmal bestimmt; Farbe und Glut kommen danach.
import { Pix, emi, type Col } from '../gfx/pix';
import { clamp } from '../core/util';
import { BONE, GHOST, GHOST_HI } from './tiles/common';

/** Halbe Höhe und Breite des Körpers in seinen eigenen Einheiten, mit Unterkiefer */
const REACH = 0.7;

const ball = (x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): number => {
  const a = (x - cx) / rx,
    b = (y - cy) / ry,
    c = (z - cz) / rz;
  const k = Math.sqrt(a * a + b * b + c * c);
  const g = Math.sqrt((a / rx) ** 2 + (b / ry) ** 2 + (c / rz) ** 2);
  return g > 0 ? (k * (k - 1)) / g : -Math.min(rx, ry, rz);
};
/** (Math.hypot rechnet genauer und ein Vielfaches langsamer; gerufen wird das hier millionenfach) */
const len = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z);
const rod = (x: number, y: number, z: number, a: number[], b: number[], r: number): number => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2];
  const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  return len(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - r;
};
const blend = (a: number, b: number, k: number): number => {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return b + (a - b) * h - k * h * (1 - h);
};

const BROW = [[0.07, 0.05, 0.37], [0.27, 0.05, 0.27]];
const JAW = [[0.24, -0.28, -0.04], [0.19, -0.55, 0.08], [0, -0.6, 0.29]];

/** Abstand zum Knochen; x rechts, y oben, z nach vorn (dorthin schaut er) */
function bone(x: number, y: number, z: number, jaw: boolean): number {
  x = Math.abs(x);
  let d = blend(ball(x, y, z, 0, 0.18, -0.08, 0.4, 0.4, 0.5), ball(x, y, z, 0, -0.16, 0.15, 0.28, 0.3, 0.27), 0.1);
  d = blend(d, rod(x, y, z, BROW[0], BROW[1], 0.06), 0.05);
  d = blend(d, ball(x, y, z, 0.26, -0.17, 0.2, 0.1, 0.07, 0.16), 0.05);
  d = blend(d, ball(x, y, z, 0, -0.36, 0.23, 0.17, 0.13, 0.17), 0.05);
  if (jaw) d = Math.min(d, blend(rod(x, y, z, JAW[0], JAW[1], 0.05), rod(x, y, z, JAW[1], JAW[2], 0.075), 0.04));
  // ausgehöhlt: Augen, Nase, Schläfen
  d = Math.max(d, -(len(x - 0.155, (y + 0.045) * 1.05, z - 0.4) - 0.128));
  d = Math.max(d, -ball(x, y, z, 0, -0.22, 0.45, 0.055, 0.1, 0.13));
  return Math.max(d, -(len(x - 0.49, y - 0.01, z - 0.17) - 0.14));
}

/** Was an einem Pixel zu sehen ist: Helligkeit (−1 = nichts), und ob es Augenhöhle oder Zahn ist */
export interface Cast {
  w: number;
  h: number;
  lum: Float32Array;
  /** 0 Knochen, 1 Höhle, 2 Fuge zwischen Zähnen, 3 Tiefe der Augenhöhle */
  what: Uint8Array;
  /** wo auf dem Schädel das ist */
  at: Float32Array;
}
const casts = new Map<string, Cast>();

/** Relief auf dem Knochen, so hoch wie die Funktion sagt (Ort im Raum des Schädels): es wirkt nur auf das Licht, nicht auf den Umriss */
export interface Relief {
  name: string;
  h: (x: number, y: number, z: number) => number;
}

export function cast(size: number, yaw: number, pitch: number, jaw: boolean, relief?: Relief): Cast {
  const key = [size, yaw.toFixed(2), pitch.toFixed(2), jaw, relief?.name].join();
  const old = casts.get(key);
  if (old) return old;
  const s = size / (2 * REACH);
  const w = Math.ceil(size * 0.92),
    h = size;
  const c: Cast = { w, h, lum: new Float32Array(w * h).fill(-1), what: new Uint8Array(w * h), at: new Float32Array(w * h * 3) };
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  // Blick -> Schädel: erst neigen, dann drehen
  const turn = (x: number, y: number, z: number): [number, number, number] => {
    const Y = y * cp + z * sp,
      Z = z * cp - y * sp;
    return [x * cy - Z * sy, Y, Z * cy + x * sy];
  };
  const L = [-0.46, 0.72, 0.52];
  const e = 0.012;
  /** tastet sich von z aus vor: wo er ankommt, oder nichts und wie knapp er vorbeiging */
  const strahl = (X: number, Y: number, z: number): { z: number; hit: boolean; knapp: number } => {
    let knapp = 9;
    const xc = X * cy + Y * sp * sy,
      yc = Y * cp,
      zc = X * sy - Y * sp * cy;
    for (let k = 0; k < 40; k++) {
      const r = bone(xc - z * cp * sy, yc + z * sp, zc + z * cp * cy, jaw);
      if (r < 0.006) return { z, hit: true, knapp: 0 };
      knapp = Math.min(knapp, r);
      z -= r * 0.85;
      if (z < -0.75) break;
    }
    return { z, hit: false, knapp };
  };
  // Große Schädel: erst ein grobes Netz, dann fängt jeder Strahl kurz davor an – oder gar nicht erst
  const M = size > 100 ? 6 : 0,
    netz = new Map<number, { z: number; hit: boolean; knapp: number }>();
  const knoten = (i: number, j: number): { z: number; hit: boolean; knapp: number } => {
    let n = netz.get(j * 999 + i);
    if (!n) netz.set(j * 999 + i, (n = strahl((i * M - w / 2) / s, REACH - 0.09 - (j * M) / s, 0.75)));
    return n;
  };
  /** ab hier lohnt es, im Feld (i, j) zu suchen; -9 = da ist nichts */
  const felder = new Map<number, number>();
  const feld = (i: number, j: number): number => {
    let ab = felder.get(j * 999 + i);
    if (ab === undefined) {
      const N = [knoten(i, j), knoten(i + 1, j), knoten(i, j + 1), knoten(i + 1, j + 1)];
      const nah = Math.max(...N.map((n) => n.z));
      // liegen alle vier Ecken auf derselben Fläche, wölbt sie sich dazwischen kaum vor; springt sie, fängt er weiter vorn an
      ab = N.every((n) => !n.hit && n.knapp > (M * 1.5) / s) ? -9 : N.every((n) => n.hit) ? Math.min(0.75, nah + (N.every((n) => nah - n.z < 0.1) ? 0.018 : (M * 2) / s)) : 0.75;
      felder.set(j * 999 + i, ab);
    }
    return ab;
  };
  // erst wo jeder Strahl ankommt und wie hoch das Relief dort steht, dann das Licht: das Gefälle des Reliefs ergibt sich aus den Nachbarn
  const tief = new Float32Array(w * h).fill(NaN),
    hoch = new Float32Array(relief ? w * h : 0);
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const X = (px + 0.5 - w / 2) / s,
        Y = REACH - 0.09 - (py + 0.5) / s;
      let ab = 0.75;
      if (M) {
        const i = Math.floor(px / M),
          j = Math.floor(py / M);
        ab = feld(i, j);
        if (ab < -1) continue;
      }
      const { z, hit } = strahl(X, Y, ab);
      if (!hit) continue;
      tief[py * w + px] = z;
      if (relief) hoch[py * w + px] = relief.h(...turn(X, Y, z));
    }
  }
  /** Gefälle zwischen zwei Nachbarn von i, die n auseinanderliegen; am Rand und wo der Knochen dahinter zurückspringt, gilt nur, was auf derselben Fläche liegt */
  const gefaelle = (i: number, n: number): number => {
    const a = Math.abs(tief[i - n] - tief[i]) < 0.05 ? i - n : i,
      b = Math.abs(tief[i + n] - tief[i]) < 0.05 ? i + n : i;
    return a === b ? 0 : ((hoch[a] - hoch[b]) * s) / ((b - a) / n);
  };
  const at = (x: number, y: number, z: number): number => {
    const Z = z * cp - y * sp;
    return bone(x * cy - Z * sy, y * cp + z * sp, Z * cy + x * sy, jaw);
  };
  /** Wohin schaut die Fläche, und wie frei liegt sie? In Höhlen und Winkeln bleibt es dunkel */
  const licht = (px: number, py: number): number[] => {
    const X = (px + 0.5 - w / 2) / s,
      Y = REACH - 0.09 - (py + 0.5) / s,
      z = tief[py * w + px];
    let nx = at(X + e, Y, z) - at(X - e, Y, z),
      ny = at(X, Y + e, z) - at(X, Y - e, z),
      nz = at(X, Y, z + e) - at(X, Y, z - e);
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    return [nx, ny, nz, clamp(at(X + nx * 0.14, Y + ny * 0.14, z + nz * 0.14) / 0.14, 0, 1)];
  };
  // Große Schädel: nur in jedem vierten Punkt gerechnet, dazwischen gemittelt – außer an Kanten, dort jeder für sich
  const ecken = new Map<number, number[]>();
  const ecke = (i: number): number[] => {
    let o = ecken.get(i);
    if (!o) ecken.set(i, (o = licht(i % w, Math.floor(i / w))));
    return o;
  };
  const licht4 = (px: number, py: number): number[] => {
    const i = py * w + px,
      a = i - (px % 2) - (py % 2) * w;
    if (a === i) return ecke(i);
    const N = [a, a + 2, a + 2 * w, a + 2 * w + 2];
    for (const n of N) if (!(Math.abs(tief[n] - tief[i]) < 0.04)) return licht(px, py);
    const u = (px % 2) / 2,
      v = (py % 2) / 2;
    const [A, B, C, D] = N.map(ecke);
    if (A[0] * D[0] + A[1] * D[1] + A[2] * D[2] < 0.9 || B[0] * C[0] + B[1] * C[1] + B[2] * C[2] < 0.9) return licht(px, py);
    return A.map((q, k) => (q * (1 - u) + B[k] * u) * (1 - v) + (C[k] * (1 - u) + D[k] * u) * v);
  };
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const X = (px + 0.5 - w / 2) / s,
        Y = REACH - 0.09 - (py + 0.5) / s,
        z = tief[py * w + px];
      if (Number.isNaN(z)) continue;
      const o = M ? licht4(px, py) : licht(px, py);
      let nx = o[0],
        ny = o[1],
        nz = o[2];
      if (relief) {
        // (streift der Blick die Fläche, liegen die Nachbarn weit auseinander: dort zählt es weniger)
        const g = clamp(nz * 1.7, 0, 1);
        nx += gefaelle(py * w + px, 1) * g;
        ny -= gefaelle(py * w + px, w) * g;
        const m = Math.hypot(nx, ny, nz);
        nx /= m;
        ny /= m;
        nz /= m;
      }
      const i = py * w + px;
      c.lum[i] = clamp(0.2 + 0.8 * Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), 0, 1) * (0.35 + 0.65 * o[3]);
      const [bx, by, bz] = turn(X, Y, z);
      c.at.set([bx, by, bz], i * 3);
      const ax = Math.abs(bx);
      const eye = Math.hypot(ax - 0.155, by + 0.045, bz - 0.4);
      if (eye < 0.142 && bz > 0.1) c.what[i] = bz < 0.345 ? 3 : 1;
      else if (Math.hypot(bx / 0.07, (by + 0.22) / 0.115) < 1 && bz > 0.15) c.what[i] = 1;
      else if (by < -0.36 && by > -0.55 && bz > 0.16 && ax < 0.2) {
        const t = Math.atan2(bx, bz - 0.05) * 6.4;
        if (Math.abs(by + 0.455) < 0.7 / s || t - Math.floor(t) < Math.min(0.5, 2.2 / s / 0.07)) c.what[i] = 2;
      }
    }
  }
  casts.set(key, c);
  return c;
}

export interface SkullLook {
  /** Höhe in Pixeln */
  size: number;
  /** Drehung um die Hochachse (positiv: er schaut nach rechts) und Neigung (positiv: er senkt den Blick) */
  yaw?: number;
  pitch?: number;
  R?: Col[];
  /** in den Augenhöhlen glimmt es: Schein und Kern */
  glow?: [Col, Col];
  jaw?: boolean;
  /** hebt oder senkt alles (Stufen der Rampe) */
  base?: number;
  /** Zeichnung auf dem Knochen (Ort im Raum des Schädels): um so viele Stufen heller oder dunkler – für große Schädel, dann ohne Raster (art/deko) */
  skin?: (x: number, y: number, z: number) => number;
}

export const GREEN_EYES: [Col, Col] = [GHOST, GHOST_HI];
export const EMBER_EYES: [Col, Col] = [emi('#ff8a2a'), emi('#ffe6a0')];

/** Zeichnet einen Schädel; (cx, y) ist die Mitte seiner Oberkante. Gibt es keinen Unterkiefer, bleibt unten Platz. */
export function drawSkull(p: Pix, cx: number, y: number, o: SkullLook): void {
  const R = o.R ?? BONE;
  const c = cast(o.size, o.yaw ?? 0, o.pitch ?? 0.1, o.jaw !== false);
  const x0 = Math.round(cx - c.w / 2),
    y0 = Math.round(y);
  const top = R.length - 1;
  for (let j = 0; j < c.h; j++) {
    for (let i = 0; i < c.w; i++) {
      const k = j * c.w + i;
      if (c.lum[k] < 0) continue;
      const what = c.what[k];
      let q = c.lum[k] * (top + 0.9) + 0.35 + (o.base ?? 0) + (o.skin ? 0 : (i + j) & 1 ? 0.2 : -0.2);
      if (o.skin && what === 0) q += o.skin(c.at[k * 3], c.at[k * 3 + 1], c.at[k * 3 + 2]);
      if (what === 1) q = Math.min(q * 0.3, 1);
      else if (what === 2) q -= 1.7;
      else if (what === 3) q = 0;
      p.set(x0 + i, y0 + j, what === 3 && o.glow ? o.glow[0] : R[clamp(Math.round(q), what === 0 ? 1 : 0, top)]);
    }
  }
  if (o.glow) {
    // der hellste Punkt sitzt in der Mitte jeder Höhle
    for (const s of [-1, 1]) {
      let n = 0,
        sx = 0,
        syy = 0;
      for (let j = 0; j < c.h; j++) {
        for (let i = 0; i < c.w; i++) {
          if (c.what[j * c.w + i] !== 3) continue;
          if (Math.sign(i + 0.5 - c.w / 2 - Math.sin(o.yaw ?? 0) * o.size * 0.26) !== s) continue;
          n++;
          sx += i;
          syy += j;
        }
      }
      if (n > 3) p.disc(x0 + sx / n + 0.5, y0 + syy / n + 0.5, Math.max(0.6, o.size * 0.035), Math.max(0.6, o.size * 0.035), o.glow[1]);
    }
  }
}

/** ... als eigenes Bild, mit Kontur */
export function skullPix(o: SkullLook, outline?: Col): Pix {
  const p = new Pix(Math.ceil(o.size * 0.92) + 2, o.size + 2);
  drawSkull(p, p.w / 2, 1, o);
  if (outline !== undefined) p.outline(outline);
  return p;
}
