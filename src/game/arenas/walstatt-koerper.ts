// Die großen Körper der Walstatt: der Leviathan (Schädel, Kiefer, Rippen, Rückgrat, Haut), die Schiffsrümpfe und der Leuchtturm. Alles nur zum
// Ansehen (ArenaDef.bodies): Weg, Schuss und Blick rechnen mit den Zellen darunter, siehe walstatt.ts.
import { T } from '../../art/tiles/ids';
import type { FanalRod } from '../arena-def';
import { h2 } from '../arena';
import { body, glied, type Emit } from '../formen';

export type P3 = [number, number, number];
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const stufen = (keys: [number, number][], s: number): number => {
  for (let i = 1; i < keys.length; i++) {
    if (s > keys[i][0]) continue;
    const t = Math.max(0, (s - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
    return mix(keys[i - 1][1], keys[i][1], t * t * (3 - 2 * t));
  }
  return keys[keys.length - 1][1];
};

/** Ein Netz aus Vierecken: at(i, j) ist ein Punkt, tex(i, j) die Kachel des Felds (0 = Loch); kern sagt, wo innen ist: die Flächen zeigen davon weg */
function netz(ni: number, nj: number, at: (i: number, j: number) => P3, tex: (i: number, j: number) => number, kern: (i: number, j: number) => P3, emit: Emit): void {
  const P = Array.from({ length: ni + 1 }, (_, i) => Array.from({ length: nj + 1 }, (_, j) => at(i, j)));
  const len = (a: P3, b: P3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // die Kachel läuft mit dem Weg über die Fläche: so bleiben die Texel überall gleich groß
  const V = P.map((r) => {
    let s = 0;
    return r.map((p, j) => (s += j ? len(r[j - 1], p) : 0));
  });
  const mid = Math.floor(nj / 2);
  let u = 0;
  for (let i = 0; i < ni; i++) {
    const du = len(P[i][mid], P[i + 1][mid]);
    for (let j = 0; j < nj; j++) {
      const t = tex(i, j);
      if (!t) continue;
      const q: P3[] = [P[i][j], P[i][j + 1], P[i + 1][j + 1], P[i + 1][j]];
      const d = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]],
        e = [q[3][0] - q[1][0], q[3][1] - q[1][1], q[3][2] - q[1][2]];
      let n: P3 = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
      const L = Math.hypot(...n) || 1;
      n = [n[0] / L, n[1] / L, n[2] / L];
      const k = kern(i, j),
        c = [0, 1, 2].map((a) => (q[0][a] + q[1][a] + q[2][a] + q[3][a]) / 4 - k[a]);
      const uv: [number, number][] = [[u, V[i][j]], [u, V[i][j + 1]], [u + du, V[i + 1][j + 1]], [u + du, V[i + 1][j]]];
      if (n[0] * c[0] + n[1] * c[1] + n[2] * c[2] < 0) {
        n = [-n[0], -n[1], -n[2]];
        emit([q[3], q[2], q[1], q[0]], [uv[3], uv[2], uv[1], uv[0]], t, n);
      } else emit(q, uv, t, n);
    }
    u += du;
  }
}

// ---------------------------------------------------------------- Der Leviathan: er liegt von Süden (Maul) nach Norden (Fluke) auf x = WAL.x

export const WAL = {
  x: 36,
  /** Rippenbögen unter freiem Himmel (z) – die Lücken dazwischen sind Wege */
  rippen: [22.5, 25.5, 28.5, 31.5, 34.5],
  /** abgebrochene davon: [Nummer, Seite] */
  brueche: [[1, 1], [3, -1]] as [number, number][],
  /** Haut: von hier bis hier */
  haut: [36.4, 50.6] as [number, number],
  /** Löcher in ihr, durch die man hineingeht: [Seite, z von, z bis] */
  loecher: [[-1, 38.6, 42.2], [1, 42.8, 46.4]] as [number, number, number][],
};

/** Stützpunkte einer Rippe; s = Seite */
const rippe = (z: number, s: number, kurz: boolean): P3[] => {
  const X = WAL.x;
  const P: P3[] = [[X + s * 6.5, -0.2, z], [X + s * 7.3, 1.7, z - 0.1], [X + s * 6.7, 3.6, z - 0.25], [X + s * 4.6, 5.3, z - 0.4], [X + s * 1.9, 6.1, z - 0.5], [X + s * 0.5, 6.15, z - 0.5]];
  return kurz ? [P[0], P[1], P[2], [X + s * 5.9, 4.4, z - 0.3]] : P;
};
const bricht = (k: number, s: number): boolean => WAL.brueche.some(([a, b]) => a === k && b === s);

export function leviathan(emit: Emit): void {
  const X = WAL.x;
  const bein = (): number => T.WA_BEIN;
  // Rippen
  WAL.rippen.forEach((z, k) => {
    for (const s of [-1, 1]) glied(rippe(z, s, bricht(k, s)), (t) => 0.4 * (1 - 0.42 * t) * (t < 0.12 ? 1.25 : 1), bein, emit, { n: 7, step: 0.5 });
  });
  // Rückgrat: über den Rippen schwebt es, nach Norden sinkt es in den Sand
  const hoch = (z: number): number => stufen([[4, 0.35], [12, 0.5], [19, 3.4], [23, 6.0], [37, 6.3]], z);
  for (let z = 6.5; z < 37; z += 1.05) {
    const y = hoch(z),
      r = stufen([[6, 0.32], [14, 0.55], [24, 0.72], [37, 0.8]], z);
    const zu = Math.sin(z * 3.1) * 0.12;
    glied([[X + zu, y, z - 0.42], [X + zu, y, z + 0.42]], () => r * 0.8, bein, emit, { n: 8, step: 0.9 });
    glied([[X + zu, y + r * 0.5, z], [X + zu * 1.6, y + r * 2.3, z + 0.34]], (t) => 0.17 * (1 - 0.5 * t), bein, emit, { n: 5, step: 0.8 });
    for (const s of [-1, 1]) glied([[X + zu + s * r * 0.5, y, z], [X + zu + s * r * 2.1, y + 0.12, z + 0.1]], (t) => 0.15 * (1 - 0.5 * t), bein, emit, { n: 5, step: 0.9 });
  }
  // die Fluke: zwei Lappen, noch mit Haut
  for (const s of [-1, 1]) netz(9, 8, (i, j) => {
    const t = i / 9,
      a = (j / 8) * Math.PI;
    const b = (1.5 - 1.1 * t) * Math.cos(a),
      h = (0.62 - 0.45 * t) * Math.sin(a) + 0.5 * Math.sin(t * Math.PI) * Math.sin(a);
    return [X + s * (0.2 + 5.6 * t), h, 5.4 - 2.1 * t * t + b];
  }, (i, j) => (h2(i * 3 + s, j) < 0.3 ? T.WA_HAUT_POCKEN : T.WA_HAUT0), (i) => [X + s * (0.2 + 5.6 * ((i + 0.5) / 9)), -0.6, 5.4 - 2.1 * ((i + 0.5) / 9) ** 2], emit);

  // ---- der Leib: Haut spannt sich noch über den Süden; am Rand hängt sie in Fetzen
  const [z0, z1] = WAL.haut;
  const breit = (z: number): number => stufen([[36, 6.5], [40, 6.75], [46, 6.4], [51, 5.2]], z);
  const top = (z: number): number => stufen([[36, 5.9], [40, 5.8], [46, 5.3], [51, 4.7]], z);
  const N = 20,
    M = 22;
  const zAt = (i: number, j: number): number => mix(z0 + 1.5 * h2(j * 5 + 1, 3) * (j > 2 && j < M - 2 ? 1 : 0.2), z1, i / N);
  const pos = (i: number, j: number): P3 => {
    const z = zAt(i, j),
      a = (j / M) * Math.PI;
    const c = Math.cos(a),
      q = Math.sin(a);
    const w = breit(z) * (1 + 0.05 * Math.sin(z * 2.1)),
      wulst = 0.12 * Math.sin(z * 2.09 + 0.6);
    return [X - Math.sign(c) * Math.abs(c) ** 0.72 * w * (1 + 0.05 * q), top(z) * q ** 0.8 + wulst * q - 0.05, z];
  };
  netz(N, M, pos, (i, j) => {
    const p = pos(i, j),
      q = pos(i + 1, j + 1);
    const y = (p[1] + q[1]) / 2,
      z = (p[2] + q[2]) / 2,
      s = j < M / 2 ? -1 : 1;
    if (WAL.loecher.some(([a, b, c]) => a === s && z > b - 0.25 && z < c + 0.25 && y < 2.75 + 0.5 * h2(i, 7))) return 0;
    const r = h2(i * 7 + 3, j * 5 + 1);
    return r < 0.16 && y < 4 ? T.WA_HAUT_POCKEN : r < 0.6 ? T.WA_HAUT0 : T.WA_HAUT1;
  }, (i) => [X, 1, mix(z0, z1, (i + 0.5) / N)], emit);
  // Lappen über den Löchern, herabhängend
  for (const [s, a, b] of WAL.loecher) for (let k = 0; k < 4; k++) {
    const z = mix(a, b, (k + 0.5) / 4),
      w = breit(z) + 0.25;
    glied([[X + s * w, 3.1, z], [X + s * (w + 0.25), 2.5 - 0.5 * h2(k, a), z + 0.1], [X + s * (w + 0.1), 2.1 - 0.7 * h2(k + 3, a), z]], (t) => 0.24 * (1 - 0.7 * t), () => T.WA_HAUT0, emit, { n: 5, step: 0.5 });
  }

  // ---- der Schädel: Hirnschale, Schnauze, Augenhöhlen
  const sw = (z: number): number => stufen([[49.4, 4.4], [52.5, 5.5], [56, 5.2], [59, 3.4], [62, 2.5], [66, 1.9], [69.4, 0.7]], z);
  const st = (z: number): number => stufen([[49.4, 4.6], [53, 6.1], [56, 5.6], [59, 4.4], [63, 3.9], [66, 3.6], [69.4, 3.0]], z);
  const sb = (z: number): number => stufen([[49.4, 2.5], [57, 2.5], [60, 2.55], [66, 2.35], [69.4, 2.6]], z);
  const SN = 26,
    SM = 16;
  const sz = (i: number): number => mix(49.4, 69.4, i / SN);
  netz(SN, SM, (i, j) => {
    const z = sz(i),
      a = (j / SM) * Math.PI * 2;
    const c = Math.cos(a),
      q = Math.sin(a);
    // ab der Mitte läuft ein Grat, davor liegt das Blasloch
    const m = (st(z) + sb(z)) / 2,
      h = (st(z) - sb(z)) / 2;
    const dell = q > 0 ? 0.35 * Math.exp(-((z - 57.5) ** 2) / 2) * Math.exp(-c * c * 9) : 0;
    return [X - Math.sign(c) * Math.abs(c) ** 0.8 * sw(z), m + Math.sign(q) * Math.abs(q) ** 0.8 * h - dell * h, z];
  }, (i, j) => (h2(i * 5 + 2, j * 3 + 7) < 0.13 ? T.WA_BEIN_KOPF : T.WA_BEIN), (i) => [X, (st(sz(i)) + sb(sz(i))) / 2, sz(i + 0.5)], emit);
  for (const s of [-1, 1]) {
    // die Wangen tragen den Schädel; in der Augenhöhle steht Dunkel (dort hängt eine Lampe)
    glied([[X + s * 4.9, -0.2, 51.2], [X + s * 5.3, 1.4, 51.8], [X + s * 5.1, 3.2, 52.6]], (t) => 0.95 - 0.2 * t, bein, emit, { n: 8, step: 0.7 });
    glied([[X + s * 4.7, -0.1, 55.6], [X + s * 5.2, 1.2, 55.4], [X + s * 4.9, 2.9, 55.0]], (t) => 0.6 + 0.2 * t, bein, emit, { n: 7, step: 0.7 });
    const ex = X + s * 4.35,
      ez = 57.6;
    const ring = Array.from({ length: 11 }, (_, k): P3 => {
      const a = (k / 10) * Math.PI * 2;
      return [ex + s * (0.28 - 0.42 * Math.cos(a) * 0.4), 3.5 + 0.86 * Math.sin(a), ez + 0.92 * Math.cos(a)];
    });
    glied(ring, () => 0.26, bein, emit, { n: 6, step: 0.5 });
    body({ x: ex - s * 0.32, y: 2.75, z: ez, n: 10, seed: 5, sx: 0.42, sz: 0.84, rings: [{ y: 0, r: 0.4, tex: T.WA_BALKEN_KOPF }, { y: 0.4, r: 1, tex: T.WA_OFEN }, { y: 1.1, r: 1, tex: T.WA_OFEN }, { y: 1.5, r: 0.4, tex: T.WA_OFEN }, { y: 1.52, r: 0, tex: T.WA_OFEN }] }, emit);
    // der Unterkiefer: gebrochen, seine Hälften liegen links und rechts des Wegs, voll Zähne
    const K: P3[] = [[X + s * 4.9, 1.7, 55.2], [X + s * 4.75, 0.7, 58.2], [X + s * 4.2, 0.28, 62], [X + s * 3.5, 0.2, 66], [X + s * 3.15, 0.35, 68.6]];
    glied(K, (t) => 0.62 - 0.3 * t, bein, emit, { n: 8, step: 0.7 });
    for (let k = 0; k < 9; k++) {
      const z = 58.6 + k * 1.12;
      if ((k === 4 && s < 0) || (k === 6 && s > 0)) continue;
      const x = X + s * stufen([[58, 4.7], [62, 4.2], [66, 3.5], [69, 3.15]], z),
        l = 0.95 + 0.4 * h2(k, s + 5);
      glied([[x, 0.3, z], [x - s * 0.1, 0.3 + l * 0.6, z + 0.02], [x - s * 0.34, 0.35 + l, z - 0.12]], (t) => 0.23 * (1 - 0.86 * t), bein, emit, { n: 6, step: 0.3 });
    }
    // oben hängen sie herab
    for (let k = 0; k < 9; k++) {
      const z = 58.4 + k * 1.16;
      if ((k === 2 && s < 0) || (k === 5 && s > 0) || k === 7) continue;
      const x = X + s * (sw(z) * 0.82),
        y = sb(z) + 0.22,
        l = 0.62 + 0.36 * h2(k + 9, s + 5);
      glied([[x, y, z], [x - s * 0.04, y - l * 0.6, z], [x - s * 0.16, y - l, z - 0.1]], (t) => 0.22 * (1 - 0.86 * t), bein, emit, { n: 6, step: 0.3 });
    }
  }
}

/** Was von ihm im Licht des Turms einen dünnen Schatten wirft */
export const walschatten = (): FanalRod[] => {
  const R: FanalRod[] = [];
  WAL.rippen.forEach((z, k) => {
    for (const s of [-1, 1]) {
      const P = rippe(z, s, bricht(k, s));
      for (let i = 1; i < P.length; i++) R.push({ a: P[i - 1], b: P[i], r: 0.4 - 0.05 * i });
    }
  });
  R.push({ a: [WAL.x, 6.1, 22], b: [WAL.x, 6.3, 37], r: 0.7 }, { a: [WAL.x, 0.5, 12], b: [WAL.x, 5.8, 22], r: 0.6 });
  // die Schnauze
  R.push({ a: [WAL.x, 3.2, 59], b: [WAL.x, 3, 69], r: 1.4 });
  return R;
};

// ---------------------------------------------------------------- Schiffe

export interface Schiff {
  /** Mitte des Hecks und des Bugs am Kiel */
  heck: [number, number];
  bug: [number, number];
  /** halbe Breite, Höhe der Bordwand mittschiffs */
  breit: number;
  hoch: number;
  /** Lecks: [Seite (-1/1, vom Heck zum Bug gesehen links/rechts), Anfang, Ende (0..1), bis in diese Höhe] */
  lecks: [number, number, number, number][];
  saat: number;
  /** das Heck fehlt: abgerissen */
  offen?: boolean;
}
/** Halbe Breite an der Stelle u (0 = Heck, 1 = Bug) */
export const spant = (s: Schiff, u: number): number => s.breit * (u < 0.12 ? 0.8 + 0.2 * (u / 0.12) : u < 0.62 ? 1 : Math.sqrt(Math.max(0, 1 - ((u - 0.62) / 0.4) ** 2)));

/** Bordwände, außen gewölbt, nach vorn hochgezogen; dazu Barkhölzer, Vorsteven und Bugspriet */
export function rumpf(s: Schiff, emit: Emit): void {
  const dx = s.bug[0] - s.heck[0],
    dz = s.bug[1] - s.heck[1],
    L = Math.hypot(dx, dz);
  const ux = dx / L,
    uz = dz / L,
    nx = -uz,
    nz = ux;
  const N = Math.ceil(L / 0.8),
    M = 6;
  const rand = (u: number): number => s.hoch * (1 + 0.42 * Math.max(0, (u - 0.6) / 0.4) ** 1.6 + (s.offen ? 0 : 0.34 * Math.max(0, (0.16 - u) / 0.16)));
  const at = (seite: number, u: number, v: number, d = 0): P3 => {
    const w = spant(s, u) * (0.86 + 0.2 * Math.sin(v * Math.PI * 0.62)) + d,
      l = u * L + (u > 0.9 ? v * 1.5 * ((u - 0.9) / 0.1) : 0);
    return [s.heck[0] + ux * l + nx * seite * w, v * rand(u) - 0.05, s.heck[1] + uz * l + nz * seite * w];
  };
  const leck = (seite: number, u: number, v: number, i: number, j: number): boolean =>
    s.lecks.some(([q, a, b, h]) => q === seite && u > a && u < b && v * rand(u) < h + 0.5 * h2(i + s.saat, j)) || (!!s.offen && u < 0.05 + 0.07 * h2(j * 3 + s.saat, 9)) || (v > 0.8 && h2(i * 5 + s.saat, 3) < 0.24);
  for (const seite of [-1, 1]) {
    netz(N, M, (i, j) => at(seite, i / N, j / M), (i, j) => {
      const u = (i + 0.5) / N,
        v = (j + 0.5) / M;
      if (leck(seite, u, v, i, j)) return 0;
      return v < 0.3 ? T.WA_RUMPF_FUSS : h2(i * 3 + s.saat, j * 7) < 0.5 ? T.WA_RUMPF0 : T.WA_RUMPF1;
    }, (i) => {
      const l = ((i + 0.5) / N) * L;
      return [s.heck[0] + ux * l, 1, s.heck[1] + uz * l];
    }, emit);
    // zwei Barkhölzer laufen außen entlang, wo kein Leck ist; oben der Handlauf
    for (const [v, r] of [[0.52, 0.09], [0.98, 0.13]]) {
      let run: P3[] = [];
      const flush = (): void => {
        if (run.length > 1) glied(run, () => r, () => T.WA_RUMPF1, emit, { n: 5, step: 1.2 });
        run = [];
      };
      for (let i = 0; i <= N; i++) {
        const u = Math.min(0.985, i / N);
        if (leck(seite, u, v - 0.02, i, Math.floor(v * M)) && v < 0.9) flush();
        else run.push(at(seite, u, v, 0.05));
      }
      flush();
    }
  }
  // Heck: eine gerade Wand
  if (!s.offen) netz(6, 5, (i, j) => {
    const a = at(-1, 0, j / 5),
      b = at(1, 0, j / 5),
      t = i / 6;
    return [mix(a[0], b[0], t) - ux * 0.02, mix(a[1], b[1], t), mix(a[2], b[2], t) - uz * 0.02];
  }, (i, j) => (j === 3 && i > 0 && i < 5 && h2(i, s.saat) < 0.75 ? T.WA_FENSTER : T.WA_RUMPF1), () => [s.heck[0] + ux * 2, 1, s.heck[1] + uz * 2], emit);
  // Vorsteven und Bugspriet
  const y = rand(1);
  const f = (l: number, h: number): P3 => [s.heck[0] + ux * (L + l), h, s.heck[1] + uz * (L + l)];
  glied([f(-0.5, -0.1), f(0.15, y * 0.4), f(1.2, y * 0.85), f(1.7, y * 1.06)], () => 0.24, () => T.WA_RUMPF1, emit, { n: 6, step: 0.8 });
  glied([f(0.2, y * 0.94), f(5.4, y * 1.5)], (t) => 0.17 - 0.07 * t, () => T.WA_RUMPF0, emit, { n: 6, step: 1.4 });
}

/** Ein Mast (oder sein Rest) von a nach b, mit Rahen: [Höhe entlang 0..1, halbe Länge, Schieflage] */
export interface Mast {
  a: P3;
  b: P3;
  r: number;
  rahen?: [number, number, number][];
  /** in diese Richtung stehen sie */
  quer?: [number, number];
}
const rahe = (m: Mast, [t, l, k]: [number, number, number]): [P3, P3] => {
  const [qx, qz] = m.quer ?? [1, 0];
  const c: P3 = [mix(m.a[0], m.b[0], t), mix(m.a[1], m.b[1], t), mix(m.a[2], m.b[2], t)];
  return [[c[0] - qx * l, c[1] - k * l, c[2] - qz * l], [c[0] + qx * l, c[1] + k * l, c[2] + qz * l]];
};
export function mast(m: Mast, emit: Emit): void {
  glied([m.a, m.b], (t) => m.r * (1 - 0.45 * t), () => T.WA_BALKEN_KOPF, emit, { n: 7, step: 1.4 });
  for (const q of m.rahen ?? []) {
    const [a, b] = rahe(m, q);
    glied([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], (t) => m.r * 0.55 * (1 - 0.9 * Math.abs(t - 0.5)), () => T.WA_RUMPF0, emit, { n: 5, step: 1.2 });
  }
}
export const mastschatten = (m: Mast): FanalRod[] => [{ a: m.a, b: m.b, r: m.r * 0.8 }, ...(m.rahen ?? []).map((q): FanalRod => {
  const [a, b] = rahe(m, q);
  return { a, b, r: m.r * 0.5 };
})];

/** Ein Schiff, von dem nur die Spanten stehen: Bögen quer zum Kiel */
export function gerippe(s: Schiff, emit?: Emit): FanalRod[] {
  const dx = s.bug[0] - s.heck[0],
    dz = s.bug[1] - s.heck[1],
    L = Math.hypot(dx, dz);
  const ux = dx / L,
    uz = dz / L;
  const R: FanalRod[] = [];
  const kiel: P3[] = [[s.heck[0], 0.12, s.heck[1]], [s.heck[0] + dx * 0.5, 0.05, s.heck[1] + dz * 0.5], [s.bug[0], 0.2, s.bug[1]], [s.bug[0] + ux * 1.4, s.hoch * 0.9, s.bug[1] + uz * 1.4]];
  if (emit) glied(kiel, () => 0.26, () => T.WA_RUMPF1, emit, { n: 6, step: 1 });
  const n = Math.round(L / 1.7);
  for (let i = 0; i <= n; i++) {
    const u = 0.03 + (i / n) * 0.9,
      w = spant(s, u),
      c = [s.heck[0] + dx * u, s.heck[1] + dz * u];
    for (const q of [-1, 1]) {
      const h = s.hoch * (0.45 + 0.75 * h2(i * 3 + s.saat, q + 4));
      const P: P3[] = [[c[0], 0.05, c[1]], [c[0] - uz * q * w * 0.7, 0.3, c[1] + ux * q * w * 0.7], [c[0] - uz * q * w, h * 0.55, c[1] + ux * q * w], [c[0] - uz * q * w * 1.02, h, c[1] + ux * q * w * 1.02]];
      if (emit) glied(P, (t) => 0.2 - 0.07 * t, () => T.WA_RUMPF0, emit, { n: 5, step: 0.7 });
      R.push({ a: P[1], b: P[2], r: 0.17 }, { a: P[2], b: P[3], r: 0.14 });
    }
  }
  return R;
}

// ---------------------------------------------------------------- Häuser und Turm

/** Satteldach über einem Rechteck; der First läuft längs; trauf und first sind Höhen */
export function dach(x0: number, z0: number, x1: number, z1: number, trauf: number, first: number, laengs: 'x' | 'z', emit: Emit): void {
  const o = 0.45;
  const X0 = x0 - o,
    X1 = x1 + o,
    Z0 = z0 - o,
    Z1 = z1 + o;
  const inn: P3 = [(x0 + x1) / 2, trauf - 1, (z0 + z1) / 2];
  const n = Math.ceil(laengs === 'x' ? X1 - X0 : Z1 - Z0);
  for (const s of [0, 1]) netz(n, 3, (i, j) => {
    const t = i / n,
      k = j / 3,
      y = mix(trauf - 0.12, first, k) - 0.16 * Math.sin(k * Math.PI) - 0.14 * Math.sin(t * Math.PI) * k;
    if (laengs === 'x') return [mix(X0, X1, t), y, mix(s ? Z1 : Z0, (Z0 + Z1) / 2, k)];
    return [mix(s ? X1 : X0, (X0 + X1) / 2, k), y, mix(Z0, Z1, t)];
  }, (i, j) => (h2(i * 5 + s, j * 3 + Math.floor(x0)) < 0.05 && j < 2 ? T.WA_INNEN : T.WA_DACH), () => inn, emit);
  // Giebel
  for (const s of [0, 1]) netz(4, 1, (i, j) => {
    const t = i / 4,
      y = j ? mix(trauf - 0.12, first, 1 - Math.abs(t - 0.5) * 2) - 0.03 : trauf - 0.15;
    return laengs === 'x' ? [s ? x1 + 0.02 : x0 - 0.02, y, mix(z0 - 0.2, z1 + 0.2, t)] : [mix(x0 - 0.2, x1 + 0.2, t), y, s ? z1 + 0.02 : z0 - 0.02];
  }, () => T.WA_WAND0, () => inn, emit);
}

export const TURM = { x: 62.5, z: 12.5, fuss: 2, lampe: 14.2 };

/** Der Leuchtturm: ein Schaft, der sich nach oben verjüngt, die Galerie, das Glas, die Kuppel */
export function leuchtturm(emit: Emit): void {
  const { x, z, fuss: y } = TURM;
  const r = (h: number): number => 2.62 - 0.105 * h + 0.32 * Math.exp(-h * 1.4);
  const ringe = Array.from({ length: 11 }, (_, h) => ({ y: h, r: r(h), tex: h === 3 || h === 7 ? T.WA_TURM_RING : h === 0 ? T.WA_TURM1 : (h * 7) % 3 ? T.WA_TURM0 : T.WA_TURM1 }));
  const n = 14;
  body({ x, y, z, n, seed: 1, turn: Math.PI / n, rings: [{ y: -0.05, r: r(0) + 0.35, tex: T.WA_PLATTE0 }, { y: 0.35, r: r(0) + 0.3, tex: T.WA_PLATTE0, top: true }, { y: 0.36, r: r(0), tex: T.WA_TURM1 }, ...ringe.slice(1), { y: 10.7, r: 1.62, tex: T.WA_TURM1 }, { y: 11, r: 2.3, tex: T.WA_BALKEN, top: true }, { y: 11.05, r: 1.2, tex: T.WA_TURM1 }] }, emit);
  // Geländer
  body({ x, y: y + 11, z, n, seed: 1, turn: Math.PI / n, rings: [{ y: 0, r: 2.28, tex: T.WA_GALERIE }, { y: 0.8, r: 2.3, tex: T.WA_GALERIE }] }, emit);
  // Lampenhaus
  body({ x, y: y + 11, z, n: 10, seed: 1, rings: [{ y: 0, r: 1.3, tex: T.WA_TURM1 }, { y: 0.35, r: 1.3, tex: T.WA_GLAS }, { y: 2.05, r: 1.3, tex: T.WA_KUPPEL }, { y: 2.1, r: 1.62, tex: T.WA_KUPPEL }, { y: 2.6, r: 1.25, tex: T.WA_KUPPEL }, { y: 3.05, r: 0.66, tex: T.WA_KUPPEL }, { y: 3.3, r: 0.2, tex: T.WA_KUPPEL }, { y: 4.5, r: 0, tex: T.WA_KUPPEL }] }, emit);
}

/** Ein Schild auf dem Schaft: Tor oder Scharte, a = Richtung, w = Breite */
export function turmschild(a: number, y0: number, y1: number, w: number, tex: number, emit: Emit): void {
  const { x, z, fuss } = TURM;
  const r = (h: number): number => 2.7 - 0.105 * h + 0.32 * Math.exp(-h * 1.4);
  const n = 3;
  const p = (i: number, h: number): P3 => {
    const b = a + ((i / n - 0.5) * w) / r(h);
    return [x + Math.cos(b) * r(h), fuss + h, z + Math.sin(b) * r(h)];
  };
  for (let i = 0; i < n; i++) {
    const b = a + (((i + 0.5) / n - 0.5) * w) / r(y0);
    emit([p(i + 1, y1), p(i, y1), p(i, y0), p(i + 1, y0)], [[1 - (i + 1) / n, 0], [1 - i / n, 0], [1 - i / n, 1], [1 - (i + 1) / n, 1]], tex, [Math.cos(b), 0.05, Math.sin(b)]);
  }
}

/** Ein Schiffsrumpf kieloben als Dach (die Kapelle auf der Düne): längs auf x, vorn spitz, hinten gerade */
export function kieldach(x0: number, z0: number, x1: number, z1: number, trauf: number, hoch: number, emit: Emit): void {
  const N = 11,
    M = 10,
    cz = (z0 + z1) / 2,
    hz = (z1 - z0) / 2 + 0.55;
  const w = (t: number): number => hz * (t > 0.62 ? Math.sqrt(Math.max(0.02, 1 - ((t - 0.62) / 0.6) ** 2)) : 1);
  const X = (t: number): number => mix(x0 - 0.7, x1 + 1.8, t);
  netz(N, M, (i, j) => {
    const t = i / N,
      a = (j / M) * Math.PI;
    return [X(t), trauf - 0.16 + hoch * Math.sin(a) ** 0.8 * (1 - 0.25 * Math.max(0, t - 0.7)), cz - Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * w(t)];
  }, (i, j) => (h2(i * 5 + 1, j * 3 + 2) < 0.04 ? 0 : h2(i, j * 7) < 0.5 ? T.WA_RUMPF0 : T.WA_RUMPF1), () => [(x0 + x1) / 2, trauf - 1, cz], emit);
  glied([[X(0) - 0.2, trauf + hoch - 0.1, cz], [X(0.5), trauf + hoch + 0.02, cz], [X(1) + 0.1, trauf + hoch * 0.86, cz], [X(1) + 0.5, trauf - 0.1, cz]], () => 0.17, () => T.WA_BALKEN_KOPF, emit, { n: 6, step: 1 });
  for (const s of [-1, 1]) glied(Array.from({ length: 7 }, (_, i): P3 => [X(i / 6.4), trauf - 0.08, cz + s * w(i / 6.4)]), () => 0.13, () => T.WA_RUMPF1, emit, { n: 5, step: 1 });
}

/** Eine Walrippe, aufgestellt als Pranger: sie krümmt sich über den, der daran steht */
export function pranger(x: number, z: number, a: number, emit: Emit): void {
  const u = Math.cos(a),
    v = Math.sin(a);
  glied([[x, -0.2, z], [x - u * 0.16, 1.1, z - v * 0.16], [x - u * 0.02, 2.3, z - v * 0.02], [x + u * 0.5, 3.2, z + v * 0.5], [x + u * 1.15, 3.6, z + v * 1.15]], (t) => 0.27 * (1 - 0.62 * t), () => T.WA_BEIN, emit, { n: 7, step: 0.5 });
}

/** Trankessel auf einem Ofen */
export function kessel(x: number, z: number, y: number, emit: Emit): void {
  body({ x, y, z, n: 10, seed: 1, rings: [{ y: 0, r: 0.3, tex: T.WA_KESSEL }, { y: 0.1, r: 0.48, tex: T.WA_KESSEL }, { y: 0.34, r: 0.54, tex: T.WA_KESSEL }, { y: 0.44, r: 0.58, tex: T.WA_KESSEL, top: true }, { y: 0.45, r: 0.5, tex: T.WA_KESSEL }, { y: 0.38, r: 0.49, tex: T.WA_TRAN, top: true }, { y: 0.39, r: 0, tex: T.WA_TRAN }] }, emit);
}
