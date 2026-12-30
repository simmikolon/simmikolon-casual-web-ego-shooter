// Schattenkarte des Leuchtfeuers (ArenaDef.fanal): Die Lampe steht fest, also steht auch fest, wohin ihr Licht nie kommt. Beim Laden der Karte
// wird für jeden Punkt am Boden ausgerechnet, ab welcher Höhe man von dort aus die Lampe sieht. Der Strahl selbst braucht dann keine Schatten
// mehr zu rechnen: Shader (FANAL in gfx/shaders.ts), Spiel und Bot schlagen alle in derselben Karte nach – was hell aussieht, ist auch gefährlich.
//
// Von außen: fanalKarte() (Arena ruft es, wenn die Karte ein Leuchtfeuer hat), seen(), lee().
import type { FanalDef, FanalRod } from './arena-def';
import type { Arena } from './arena';

/** Punkte je Zelle, in jeder Richtung */
const RES = 4;
/** so hoch reicht die Karte: ein Byte je Punkt, 255 = dort kommt nie Licht hin (Dach) */
export const FANAL_TOP = 16;
/** Schrittweite beim Abtasten des Wegs zur Lampe (Zellen) */
const STEP = 0.24;

export interface FanalKarte {
  /** Punkte nach Osten und nach Süden */
  w: number;
  d: number;
  /** zwei Bytes je Punkt: ab dieser Höhe sieht man die Lampe (mal FANAL_TOP / 255) – und wie viel dünnes Gestänge am Boden durchlässt */
  data: Uint8Array;
}

const done = new Map<string, FanalKarte>();

export function fanalKarte(a: Arena, f: FanalDef): FanalKarte {
  const old = done.get(a.def.id);
  if (old) return old;
  const w = a.w * RES,
    d = a.h * RES;
  const data = new Uint8Array(w * d * 2);
  // ---- Oberkante dessen, was in jeder Zelle steht: Mauer, Block, Dach – sonst der Boden
  const top = new Float32Array(a.w * a.h);
  const roof = new Uint8Array(a.w * a.h);
  let high = 0;
  for (let z = 0; z < a.h; z++) for (let x = 0; x < a.w; x++) {
    const i = z * a.w + x;
    top[i] = a.crown(x, z);
    roof[i] = a.openSky(x + 0.5, z + 0.5) || a.isSolid(x + 0.5, z + 0.5) ? 0 : 1;
    // (der Turm der Lampe selbst zählt nicht mit)
    if (Math.hypot(x + 0.5 - f.x, z + 0.5 - f.z) > 2.6) high = Math.max(high, top[i]);
  }
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
    const x = (i + 0.5) / RES,
      z = (j + 0.5) / RES;
    const c = Math.floor(z) * a.w + Math.floor(x);
    const k = (j * w + i) * 2;
    data[k + 1] = 255;
    if (roof[c]) {
      data[k] = 255;
      continue;
    }
    const dx = f.x - x,
      dz = f.z - z;
    const far = Math.hypot(dx, dz);
    if (far < 1.8) continue;
    // Eine Kante der Höhe h im Abstand s verdeckt alles unter der Geraden, die von der Lampe über sie hinweg bis hierher läuft
    const end = Math.min(far - 1.8, (far * high) / f.y);
    let min = 0;
    for (let s = STEP; s < end; s += STEP) {
      const q = Math.floor(z + (dz * s) / far) * a.w + Math.floor(x + (dx * s) / far);
      if (q === c) continue;
      const t = s / far;
      const y = (top[q] - f.y * t) / (1 - t);
      if (y > min) min = y;
    }
    // (wer auf diesem Boden steht, für den zählt nur, was darüber hinausragt)
    data[k] = min <= a.baseAt(x, z) + 0.04 ? 0 : Math.min(254, Math.ceil((min / FANAL_TOP) * 255));
  }
  for (const r of f.rods?.(a) ?? []) shadow(a, f, r, w, d, data);
  const out = { w, d, data };
  done.set(a.def.id, out);
  return out;
}

/** Der Schatten einer Stange (Rippe, Mast, Galgen) am Boden: Für jeden Punkt in seiner Nähe der Abstand zwischen seinem Lichtweg und der Stange */
function shadow(a: Arena, f: FanalDef, r: FanalRod, w: number, d: number, data: Uint8Array): void {
  const { a: A, b: B } = r;
  // wohin die Lampe ihre Enden wirft, auf dem tiefsten und auf einem hohen Boden
  const xs: number[] = [],
    zs: number[] = [];
  for (const p of [A, B]) for (const y0 of [0, 2]) {
    const t = Math.min(8, (f.y - y0) / Math.max(0.6, f.y - p[1]));
    xs.push(f.x + (p[0] - f.x) * t);
    zs.push(f.z + (p[2] - f.z) * t);
  }
  const m = r.r * 2.5 + 0.4;
  const i0 = Math.max(0, Math.floor((Math.min(...xs) - m) * RES)),
    i1 = Math.min(w - 1, Math.ceil((Math.max(...xs) + m) * RES)),
    j0 = Math.max(0, Math.floor((Math.min(...zs) - m) * RES)),
    j1 = Math.min(d - 1, Math.ceil((Math.max(...zs) + m) * RES));
  const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
  const uu = u[0] * u[0] + u[1] * u[1] + u[2] * u[2] || 1e-6;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = (i + 0.5) / RES,
      z = (j + 0.5) / RES,
      y = a.baseAt(x, z);
    const v = [f.x - x, f.y - y, f.z - z];
    const vv = v[0] * v[0] + v[1] * v[1] + v[2] * v[2],
      uv = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const p = [A[0] - x, A[1] - y, A[2] - z];
    const pu = p[0] * u[0] + p[1] * u[1] + p[2] * u[2],
      pv = p[0] * v[0] + p[1] * v[1] + p[2] * v[2];
    const det = uu * vv - uv * uv;
    let s = det > 1e-6 ? Math.min(1, Math.max(0, (uv * pv - vv * pu) / det)) : 0;
    const t = Math.min(1, Math.max(0, (pv + uv * s) / vv));
    s = Math.min(1, Math.max(0, (uv * t - pu) / uu));
    const gap = Math.hypot(p[0] + u[0] * s - v[0] * t, p[1] + u[1] * s - v[1] * t, p[2] + u[2] * s - v[2] * t);
    if (t <= 0 || gap > r.r + 0.14) continue;
    const k = (j * w + i) * 2 + 1;
    data[k] = Math.min(data[k], Math.round(255 * Math.max(0, (gap - r.r + 0.1) / 0.24)));
  }
}

/** Sieht man von diesem Punkt aus die Lampe? (y = Höhe des Auges; dünnes Gestänge zählt nur, wer genau in seinem Schatten steht) */
export function seen(k: FanalKarte, x: number, y: number, z: number): boolean {
  const i = Math.floor(x * RES),
    j = Math.floor(z * RES);
  if (i < 0 || j < 0 || i >= k.w || j >= k.d) return false;
  const q = (j * k.w + i) * 2;
  return k.data[q] !== 255 && (k.data[q] / 255) * FANAL_TOP < y && k.data[q + 1] > 110;
}

/** Zellen, in denen man ganz im Schatten steht, wohin die Lampe auch leuchtet (1 = ja); dort sucht man Deckung */
export function lee(a: Arena, k: FanalKarte, eye: number): Uint8Array {
  const out = new Uint8Array(a.w * a.h);
  for (let z = 0; z < a.h; z++) for (let x = 0; x < a.w; x++) {
    let safe = !a.isSolid(x + 0.5, z + 0.5);
    for (const [u, v] of [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]]) if (safe && seen(k, x + u, a.baseAt(x + 0.5, z + 0.5) + eye, z + v)) safe = false;
    out[z * a.w + x] = safe ? 1 : 0;
  }
  return out;
}
