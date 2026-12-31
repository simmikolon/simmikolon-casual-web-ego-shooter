// Formen: was in der Karte einen Block einnimmt, aber kein Würfel ist – Felsbrocken, Knochenhaufen, Feuerschalen, Obelisken, Basaltsäulen;
// dazu die Hände des Titanen, die zu keinem Block gehören (ArenaDef.bodies).
// Weg, Schuss, Deckung und Blick rechnen weiter mit dem Block (CellType.height); nur gezeichnet wird statt seiner Wände ein Körper aus Ringen.
//
// Ein Körper ist ein Stapel Ringe um eine Achse, dazwischen Vierecke, jedes mit eigener Normale: das Licht fällt kantig darauf, wie auf die
// Mauern. Die Texel bleiben so groß wie überall (ein Schritt = eine Kachel).
import { h2 } from './arena';

export type P3 = [number, number, number];
/** Nimmt ein Viereck entgegen: Ecken, ihr Ort auf der Kachel, die Kachel, die Normale */
export type Emit = (p: P3[], uv: [number, number][], tex: number, n: P3) => void;
/** Baut die Form der Zelle (x, z); y = der Boden, auf dem sie steht */
export type Form = (x: number, z: number, y: number, emit: Emit) => void;

export interface Ring {
  /** Höhe über dem Boden und Halbmesser (0 = Spitze) */
  y: number;
  r: number;
  /** Kachel der Fläche von hier bis zum nächsten Ring */
  tex: number;
  /** die Fläche bis zum nächsten Ring liegt eher flach: ihre Kachel wird von oben aufgelegt */
  top?: boolean;
}

export interface Body {
  /** Mitte */
  x: number;
  y: number;
  z: number;
  /** so viele Seiten */
  n: number;
  rings: Ring[];
  seed: number;
  /** so ungleich sind die Ecken (Anteil des Halbmessers) */
  rough?: number;
  /** ... und so weit rutschen sie in der Höhe */
  slip?: number;
  /** gestreckt in x und z */
  sx?: number;
  sz?: number;
  /** Drehung; geneigt um so viele Schritte je Schritt Höhe */
  turn?: number;
  lean?: [number, number];
}

const rnd = (seed: number, a: number, b: number): number => h2(seed * 13 + a * 7 + 5, b * 31 + seed + 11);

export function body(b: Body, emit: Emit): void {
  const { n, rings, seed } = b;
  const rough = b.rough ?? 0,
    slip = b.slip ?? 0,
    sx = b.sx ?? 1,
    sz = b.sz ?? 1,
    turn = b.turn ?? 0,
    [lx, lz] = b.lean ?? [0, 0];
  const at = rings.map((q, k) => Array.from({ length: n }, (_, i): P3 => {
    const a = turn + ((i + (rnd(seed, i, 99) - 0.5) * rough * 1.6) / n) * Math.PI * 2;
    const r = q.r * (1 + (rnd(seed, i, k) - 0.5) * 2 * rough);
    const y = q.y + (k && q.r > 0 ? (rnd(seed, i, k + 40) - 0.5) * 2 * slip : 0);
    return [b.x + Math.cos(a) * r * sx + lx * y, b.y + y, b.z + Math.sin(a) * r * sz + lz * y];
  }));
  // die Kachel läuft rundherum: ganze Male, sonst klaffte hinten eine Naht
  const wide = Math.max(...rings.map((q) => q.r));
  const around = Math.max(1, Math.round(Math.PI * wide * (sx + sz) * 0.9));
  let v = 0;
  for (let k = 0; k + 1 < rings.length; k++) {
    const dv = Math.hypot(rings[k + 1].y - rings[k].y, rings[k + 1].r - rings[k].r);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const q: P3[] = [at[k + 1][i], at[k + 1][j], at[k][j], at[k][i]];
      // Normale aus den Diagonalen: so stimmt sie auch, wo oben zwei Ecken zusammenfallen
      const d: P3 = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]],
        e: P3 = [q[3][0] - q[1][0], q[3][1] - q[1][1], q[3][2] - q[1][2]];
      const m: P3 = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
      const L = Math.hypot(...m) || 1;
      const uv: [number, number][] = rings[k].top
        ? q.map((c) => [c[0], c[2]])
        : [[(i / n) * around, -v - dv], [((i + 1) / n) * around, -v - dv], [((i + 1) / n) * around, -v], [(i / n) * around, -v]];
      emit(q, uv, rings[k].tex, [m[0] / L, m[1] / L, m[2] / L]);
    }
    v += dv;
  }
}

/** Felsbrocken: neun ungleiche Seiten, oben schief abgebrochen, daneben zwei Splitter */
export const felsbrocken =
  (tex: (x: number, z: number) => number): Form =>
  (x, z, y, emit) => {
    const s = Math.floor(h2(x * 5 + 3, z * 7 + 1) * 9999),
      t = tex(x, z);
    const h = 1 + 0.26 * rnd(s, 1, 1),
      fat = 0.94 + 0.12 * rnd(s, 2, 1);
    body({
      x: x + 0.5, y, z: z + 0.5, n: 9, seed: s, rough: 0.13, slip: 0.05, turn: s, sx: 1.04, sz: 0.96, lean: [(rnd(s, 3, 1) - 0.5) * 0.16, (rnd(s, 4, 1) - 0.5) * 0.16],
      rings: [
        { y: -0.03, r: 0.56 * fat, tex: t },
        { y: h * 0.3, r: 0.58 * fat, tex: t },
        { y: h * 0.66, r: 0.47 * fat, tex: t },
        { y: h * 0.9, r: 0.3 * fat, tex: t, top: true },
        { y: h, r: 0, tex: t },
      ],
    }, emit);
    for (let k = 0; k < 2; k++) {
      const a = rnd(s, 5, k) * Math.PI * 2,
        r = 0.13 + 0.07 * rnd(s, 6, k);
      body({ x: x + 0.5 + Math.cos(a) * 0.62, y, z: z + 0.5 + Math.sin(a) * 0.62, n: 6, seed: s + k + 1, rough: 0.2, slip: 0.02, turn: a, rings: [{ y: -0.02, r, tex: t }, { y: r * 0.9, r: r * 0.8, tex: t, top: true }, { y: r * 1.3, r: 0, tex: t }] }, emit);
    }
  };

/** Haufen aus Schutt oder Gebein: flach, ungleich, so hoch wie der Block */
export const haufen =
  (side: number, top: number, o: { h?: number; rx?: number; rz?: number; cx?: number } = {}): Form =>
  (x, z, y, emit) => {
    const s = Math.floor(h2(x * 3 + 11, z * 5 + 7) * 9999),
      h = o.h ?? 0.5,
      rx = o.rx ?? 0.62,
      rz = o.rz ?? 0.62;
    body({
      x: x + (o.cx ?? 0.5), y, z: z + 0.5, n: rx > 1 ? 16 : 11, seed: s, rough: 0.1, slip: 0.03, turn: s, sx: rx, sz: rz,
      rings: [
        { y: -0.03, r: 1, tex: side },
        { y: h * 0.3, r: 0.86, tex: side },
        { y: h * 0.7, r: 0.6, tex: side },
        { y: h * 0.93, r: 0.3, tex: top, top: true },
        { y: h, r: 0, tex: top },
      ],
    }, emit);
  };

/** Feuerschale: ein Fuß aus Stein, darauf eine Schale aus Eisen mit Dornen am Rand, darin die Kohlen */
export const feuerschale =
  (stein: number, eisen: number, kohle: number): Form =>
  (x, z, y, emit) => {
    const c = { x: x + 0.5, y, z: z + 0.5, seed: 1 };
    body({ ...c, n: 8, turn: Math.PI / 8, rings: [
      { y: 0, r: 0.46, tex: stein },
      { y: 0.13, r: 0.46, tex: stein, top: true },
      { y: 0.17, r: 0.34, tex: stein },
      { y: 0.4, r: 0.24, tex: stein },
      { y: 0.52, r: 0.26, tex: stein },
    ] }, emit);
    body({ ...c, n: 10, rings: [
      { y: 0.48, r: 0.3, tex: eisen },
      { y: 0.6, r: 0.43, tex: eisen },
      { y: 0.84, r: 0.54, tex: eisen },
      { y: 0.97, r: 0.51, tex: eisen, top: true },
      { y: 0.97, r: 0.45, tex: eisen },
      { y: 0.88, r: 0.42, tex: kohle, top: true },
      { y: 0.96, r: 0.24, tex: kohle, top: true },
      { y: 0.99, r: 0, tex: kohle },
    ] }, emit);
    // sechs Dornen, nach außen gebogen
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) / 6) * Math.PI * 2,
        dx = Math.cos(a),
        dz = Math.sin(a);
      body({ x: x + 0.5 + dx * 0.5, y: y + 0.86, z: z + 0.5 + dz * 0.5, n: 3, seed: i, turn: a, lean: [dx * 0.42, dz * 0.42], rings: [{ y: 0, r: 0.07, tex: eisen }, { y: 0.14, r: 0.05, tex: eisen }, { y: 0.3, r: 0, tex: eisen }] }, emit);
    }
  };

/** Obelisk aus Obsidian: ein Splitter mit fünf Flächen, nach oben schmal, die Spitze schräg gebrochen */
export const splitter =
  (h: number, tex: (x: number, z: number, k: number) => number): Form =>
  (x, z, y, emit) => {
    const s = Math.floor(h2(x * 7 + 1, z * 3 + 9) * 9999);
    const rings: Ring[] = [];
    for (let k = 0; k < h; k++) rings.push({ y: k ? k : -0.03, r: 0.58 - 0.4 * (k / h) ** 1.35, tex: tex(x, z, k) });
    rings.push({ y: h + 0.3 * rnd(s, 1, 2), r: 0, tex: tex(x, z, h) });
    body({ x: x + 0.5, y, z: z + 0.5, n: 5, seed: s, rough: 0.1, slip: 0.04, turn: s, lean: [(rnd(s, 2, 2) - 0.5) * 0.09, (rnd(s, 3, 2) - 0.5) * 0.09], rings }, emit);
    // am Fuß stehen zwei kürzere
    for (let k = 0; k < 2; k++) {
      const a = rnd(s, 4, k) * Math.PI * 2,
        l = 0.5 + 0.5 * rnd(s, 5, k);
      body({ x: x + 0.5 + Math.cos(a) * 0.5, y, z: z + 0.5 + Math.sin(a) * 0.5, n: 4, seed: s + k, rough: 0.12, turn: a, lean: [Math.cos(a) * 0.25, Math.sin(a) * 0.25], rings: [{ y: -0.03, r: 0.16, tex: tex(x, z, 1) }, { y: l * 0.7, r: 0.1, tex: tex(x, z, 1) }, { y: l, r: 0, tex: tex(x, z, 1) }] }, emit);
    }
  };

/** Basaltsäulen: sieben sechseckige Schäfte dicht an dicht, jeder anders hoch */
export const basalt =
  (h: number, side: number, top: number): Form =>
  (x, z, y, emit) => {
    const s = Math.floor(h2(x * 9 + 5, z * 11 + 3) * 9999);
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.2,
        d = i === 6 ? 0 : 0.35;
      const l = h * (i === 6 ? 1.12 : 0.5 + 0.55 * rnd(s, i, 3));
      body({ x: x + 0.5 + Math.cos(a) * d, y, z: z + 0.5 + Math.sin(a) * d, n: 6, seed: s + i, turn: 0.2 + Math.PI / 6, rings: [{ y: -0.4, r: 0.2, tex: side }, { y: l, r: 0.195, tex: top, top: true }, { y: l + 0.01, r: 0, tex: top }] }, emit);
    }
  };

// ---------------------------------------------------------------- Glieder

const plus = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const kreuz = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const einheit = (a: P3): P3 => {
  const L = Math.hypot(...a) || 1;
  return [a[0] / L, a[1] / L, a[2] / L];
};

/** Ein Schlauch durch die Punkte, weich gebogen; r = Halbmesser an der Stelle t = 0..1. Die Kachel läuft der Länge nach mit. */
export function glied(pts: P3[], r: (t: number) => number, tex: (t: number) => number, emit: Emit, o: { n?: number; step?: number } = {}): void {
  const n = o.n ?? 8,
    m = pts.length - 1;
  let lang = 0;
  for (let i = 0; i < m; i++) lang += Math.hypot(...plus(pts[i + 1], pts[i], -1));
  const S = Math.max(2, Math.ceil(lang / (o.step ?? 0.6)));
  // Catmull-Rom durch die Punkte
  const at = (t: number): P3 => {
    const u = Math.min(t * m, m - 1e-6),
      i = Math.floor(u),
      f = u - i;
    const p = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(m, i + 2)]];
    return [0, 1, 2].map((k) => 0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * f + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * f * f + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * f ** 3)) as P3;
  };
  const line = Array.from({ length: S + 1 }, (_, i) => at(i / S));
  // die Achsen des Querschnitts wandern mit, ohne sich zu verdrehen
  let side: P3 = [0, 0, 0];
  const rings = line.map((c, i) => {
    const d = einheit(plus(line[Math.min(S, i + 1)], line[Math.max(0, i - 1)], -1));
    const s0: P3 = i ? side : Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const q = s0[0] * d[0] + s0[1] * d[1] + s0[2] * d[2];
    side = einheit(plus(s0, d, -q));
    const up = kreuz(d, side),
      R = r(i / S);
    return Array.from({ length: n }, (_, k): P3 => {
      const a = (k / n) * Math.PI * 2;
      return plus(plus(c, side, Math.cos(a) * R), up, Math.sin(a) * R);
    });
  });
  const wide = Math.max(...Array.from({ length: 9 }, (_, i) => r(i / 8)));
  const around = Math.max(1, Math.round(Math.PI * 2 * wide * 0.9));
  let v = 0;
  for (let i = 0; i < S; i++) {
    const dv = Math.hypot(...plus(line[i + 1], line[i], -1)),
      t = tex((i + 0.5) / S);
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const q: P3[] = [rings[i + 1][k], rings[i + 1][j], rings[i][j], rings[i][k]];
      let N = einheit(kreuz(plus(q[2], q[0], -1), plus(q[3], q[1], -1)));
      // nach außen, gleich wie herum der Schlauch läuft
      const out = plus(plus(q[0], q[2]), plus(line[i], line[i + 1]), -1);
      if (N[0] * out[0] + N[1] * out[1] + N[2] * out[2] < 0) N = [-N[0], -N[1], -N[2]];
      emit(q, [[(k / n) * around, v + dv], [((k + 1) / n) * around, v + dv], [((k + 1) / n) * around, v], [(k / n) * around, v]], t, N);
    }
    v += dv;
  }
}

/** Knolle: Gelenkkopf oder Handwurzelknochen */
const knolle = (c: P3, r: number, tex: number, emit: Emit, seed: number, flach = 0.9): void =>
  body({ x: c[0], y: c[1], z: c[2], n: 8, seed, rough: 0.05, turn: seed, rings: [-1, -0.7, 0, 0.7, 1].map((y) => ({ y: y * r * flach, r: Math.sqrt(1 - y * y) * r, tex })) }, emit);

/**
 * Hand des Titanen: Er steht draußen im Feuermeer und krallt sich über den Kraterrand. (x, y, z) = Boden an der Innenseite der Brüstung; die Finger
 * greifen nach +z herein, der Unterarm verschwindet hinter dem Rand in der Tiefe. s = 1 ist seine linke Hand, -1 die rechte (gespiegelt).
 */
export function titanenhand(x: number, y: number, z: number, s: 1 | -1, tex: { bein: number; russ: number; horn: number }, emit: Emit): void {
  const q = (a: number, b: number, c: number): P3 => [x + a * s, y + b, z + c];
  const bein = (): number => tex.bein;
  /** ein Röhrenknochen: an den Enden dick, in der Mitte schlank */
  const knochen = (pts: P3[], r: number, o: { n?: number; tex?: (t: number) => number } = {}): void =>
    glied(pts, (t) => r * (0.74 + 0.3 * Math.abs(2 * t - 1) ** 2.4), o.tex ?? bein, emit, { n: o.n });
  // Speiche und Elle: aus der Glut herauf, unten schwarz gebrannt
  const ab = (t: number): number => (t < 0.62 ? tex.russ : tex.bein);
  knochen([q(3.4, -9, -7), q(3.1, -2, -5.2), q(2.2, 3.2, -3.7), q(1.0, 6.6, -2.5)], 0.72, { n: 10, tex: ab });
  knochen([q(4.7, -9, -7.4), q(4.3, -2, -5.6), q(3.3, 3, -4.1), q(2.0, 6.3, -2.8)], 0.56, { n: 10, tex: ab });
  // Handwurzel
  const W: [number, number, number, number][] = [[0.5, 7.0, -2.2, 0.62], [1.45, 7.0, -2.4, 0.64], [2.3, 6.6, -2.6, 0.52], [0, 6.75, -1.5, 0.56], [0.9, 6.75, -1.6, 0.6], [1.8, 6.45, -1.8, 0.56]];
  W.forEach(([a, b, c, r], i) => knolle(q(a, b, c), r, tex.bein, emit, 11 + i));
  // vier Finger: Mittelhand, zwei Glieder, die Kralle
  const F: { kn: [number, number, number]; k: number; tip: [number, number] }[] = [
    { kn: [-3.3, 5.5, 0.1], k: 0.94, tip: [-3.5, 0.15] },
    { kn: [-1.5, 6.15, 0.35], k: 1.06, tip: [-1.55, -0.02] },
    { kn: [0.5, 6.05, 0.3], k: 1.04, tip: [0.55, 0] },
    { kn: [2.3, 5.4, -0.1], k: 0.9, tip: [2.6, 0.3] },
  ];
  F.forEach(({ kn, k, tip }, i) => {
    const K = q(...kn),
      A = q(-0.05 + i * 0.62, 6.8 - i * 0.08, -1.5);
    const mid = plus(plus(A, plus(K, A, -1), 0.5), [0, 0.42, 0.1]);
    knochen([A, mid, K], 0.44 * k);
    knolle(K, 0.55 * k, tex.bein, emit, 21 + i);
    const a = kn[0] + (tip[0] - kn[0]) * 0.4;
    const P = q(a, kn[1] - 2.0 * k, 1.25),
      D = q(kn[0] + (tip[0] - kn[0]) * 0.8, kn[1] - 3.65 * k, 1.42);
    knochen([K, plus(plus(K, plus(P, K, -1), 0.5), [0, 0.12, 0.3]), P], 0.4 * k);
    knolle(P, 0.46 * k, tex.bein, emit, 31 + i);
    knochen([P, D], 0.34 * k);
    knolle(D, 0.38 * k, tex.bein, emit, 41 + i);
    // die Kralle biegt sich nach innen und steckt im Pflaster
    const E = q(tip[0], tip[1], 1.02);
    glied([D, plus(plus(D, plus(E, D, -1), 0.5), [0, 0.1, 0.24]), E], (t) => 0.36 * k * (1 - t) ** 0.62 + 0.02, () => tex.horn, emit, { n: 7, step: 0.4 });
  });
  // der Daumen stemmt sich zur Seite ab
  const T0 = q(1.9, 6.3, -1.7),
    T1 = q(4.1, 5.0, -0.2),
    T2 = q(4.75, 2.9, 0.95);
  knochen([T0, q(3.2, 6.0, -0.9), T1], 0.48);
  knolle(T1, 0.54, tex.bein, emit, 51);
  knochen([T1, q(4.6, 4.0, 0.6), T2], 0.42);
  knolle(T2, 0.44, tex.bein, emit, 52);
  glied([T2, q(4.75, 1.5, 1.25), q(4.45, 0.1, 1.05)], (t) => 0.4 * (1 - t) ** 0.62 + 0.02, () => tex.horn, emit, { n: 7, step: 0.4 });
}
