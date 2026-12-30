// Woraus das Relikt gebaut ist (relikt.ts): seine Stoffe, das Licht der Kammer, Rosette, Rippen, Magazin, Krone, Orgelpfeifen –
// und die Hände, die es halten.
//
// Was an der Waffe an- und ausgeht – die Blätter der Rosette, die Ampullen, das Glas –, wird nicht gefärbt, sondern markiert (marke): Beim
// Zerlegen (relikt.ts) wird aus jeder Marke ein eigenes kleines Bild, und im Spiel genügt es, die richtigen darüberzulegen.
//
// Raum der Waffe (cm): x rechts, y oben, z zur Mündung; Ursprung hinten auf der Laufachse.
import { emi, hex, ramp, type Col } from '../../gfx/pix';
import { noise, type Spot, type Tex, type V3 } from '../puppe';
import { alterKnochen, FUENF, niete, schramme, strichliste } from './alter';
import { at, type Bank, type Ort, type Stoff } from './bank';
import { EISEN, LEDER, MESSING, faust, narben, stulpe, type Griff } from './faust';
import { Fleisch } from './fleisch';

export const KNOCHEN: Stoff = { ramp: ramp('#1c1413', '#463630', '#7a6757', '#ae9b80', '#d9cbab', '#f7efd6'), blank: 0.35, tief: 0.12, alt: alterKnochen };
export const STAHL: Stoff = { ramp: ramp('#1c212c', '#3e4859', '#6e7b90', '#a3b1c4', '#dbe5ef', '#ffffff'), blank: 0.4 };
export const SCHWARZ: Stoff = { ramp: ramp('#040307', '#0a0911', '#13111d', '#201d2e'), blank: 0.1, tief: 0.25 };

/** Farben des Lichts in der Kammer, dunkel nach hell */
export type Licht = [Col, Col, Col, Col];
const licht = (a: string, b: string, c: string, d: string): Licht => [emi(a), emi(b), emi(c), emi(d)];
export const LICHT = {
  /** ohne Kern: blasses Mondlicht */
  leer: licht('#15173a', '#29327a', '#4a5fbc', '#93a8ea'),
  arc: licht('#06264a', '#0d5f98', '#20a8dc', '#a8ecff'),
  blast: licht('#4c2203', '#9c5606', '#dc9612', '#ffe27a'),
  plasma: licht('#3c0842', '#861a80', '#d23cba', '#ffb4ee'),
  saw: licht('#3e0a14', '#8a1c2c', '#d84a4c', '#ffb09a'),
  burn: licht('#401404', '#9a3404', '#ee7414', '#ffcf8c'),
  /** das Grün echter Leuchtspurgeschosse */
  lead: licht('#0e2c0a', '#2f7012', '#86cc26', '#e8ffa0'),
};

/** Marken für das, was an- und ausgeht: welche Sorte, das wievielte Stück, welcher Ton des Lichts (0..3) */
export const BLATT = 1,
  GLAS = 2,
  AMPULLE = 3;
export const marke = (sorte: number, nr: number, ton: number): Col => emi((sorte << 16) | (nr << 8) | ton);
/** So sehen Blatt und Ampulle aus, wenn sie dunkel sind */
export const DUNKEL: Record<number, Col> = { [BLATT]: hex('#2b2846'), [AMPULLE]: hex('#23213a') };

// ---------------------------------------------------------------- Bausteine

export type P2 = [number, number];
export const achteck = (r: number, cy = 0, a = 0.42, cx = 0): P2[] => {
  const k = r * a;
  return [[cx - k, cy + r], [cx + k, cy + r], [cx + r, cy + k], [cx + r, cy - k], [cx + k, cy - r], [cx - k, cy - r], [cx - r, cy - k], [cx - r, cy + k]];
};
/** Achtkant von z0 bis z1, dazu eine Glanzkante oben links */
export function kant(b: Bank, k: number, z0: number, z1: number, r0: number, r1: number, cx = 0, cy = 0, glanz = 1): void {
  b.strang(k, [{ z: z0, q: achteck(r0, cy, 0.42, cx) }, { z: z1, q: achteck(r1, cy, 0.42, cx) }]);
  if (glanz) b.strich(k, [cx - r0 * 0.42, cy + r0, z0 + 0.1], [cx - r1 * 0.42, cy + r1, z1 - 0.1], glanz);
}

/** Ein Sprung im Glas: gerade Stücke von (z, x) nach (z, x); einer läuft durch, nach beiden Seiten zweigt je einer ab */
const SPRUNG = [[1.2, 0.05, 2.2, 0.3], [2.2, 0.3, 4.4, 0.08], [4.4, 0.08, 5.2, 0.34], [5.2, 0.34, 8.4, -0.12], [8.4, -0.12, 9.4, 0.18], [9.4, 0.18, 13.4, -0.05], [2.2, 0.3, 3.6, 0.74], [5.2, 0.34, 7.6, 0.7], [8.4, -0.12, 11, -0.6]];
/** Glas, durch das es leuchtet: innen hell, zu den Rändern dunkel, dazu Schlieren und eine Glanzkante. `riss`: Es ist gesprungen */
export const glas = (r: number, y: number, riss = false): Tex => (s) => {
  const c = (ton: number): Col => marke(GLAS, 0, ton);
  if (riss && s.ny > -0.2) {
    for (const [z0, x0, z1, x1] of SPRUNG) {
      if (s.z < z0 || s.z > z1) continue;
      const d = s.nx - (x0 + ((x1 - x0) * (s.z - z0)) / (z1 - z0));
      if (Math.abs(d) < 0.1) return c(3);
      if (d > 0 && d < 0.26) return c(0);
    }
  }
  // (der Boden der Kammer, dem Spieler zugewandt)
  if (s.nz < -0.8) return c(Math.hypot(s.x, s.y - y) > r * 0.72 ? 1 : Math.hypot(s.x, s.y - y) > r * 0.36 ? 2 : 3);
  const f = s.f + (noise(Math.floor(s.z * 1.2), Math.floor(s.nx * 3 + 9)) - 0.5) * 0.2;
  const x = s.nx;
  if (x < -0.5 && x > -0.72) return c(3);
  const k = 1 - Math.abs(x) + (f - s.f);
  return c(k > 0.88 ? 3 : k > 0.58 ? 2 : k > 0.28 ? 1 : 0);
};

/** Abstand zum Rand eines nach außen gewölbten Umrisses, innen positiv */
const randweit = (um: P2[], x: number, y: number): number => {
  let d = 9;
  for (let i = 0; i < um.length; i++) {
    const [a, b] = [um[i], um[(i + 1) % um.length]];
    const [ex, ey] = [b[0] - a[0], b[1] - a[1]];
    d = Math.min(d, ((y - a[1]) * -ex + (x - a[0]) * ey) / Math.hypot(ex, ey));
  }
  return d;
};
/** Das Eisen um die Rosette: am Rand Scharten von Hieben, innen eine gravierte Linie, um den Reif Strahlen wie um ein Heiligenbild */
const gravur = (s: Spot, um: P2[], r: number, w: number): Col | void => {
  const d = randweit(um, s.x, s.y);
  s.l += 0.07;
  if (d < 0.32 && noise(Math.floor(s.x * 1.7 + 40), Math.floor(s.y * 1.9 + 40)) > 0.8) return EISEN.ramp[0];
  if (d > 0.36 && d < 0.52) s.l -= 0.2;
  else if (d >= 0.52 && d < 0.68) s.l += 0.17;
  else if (d > 0.7 && r > 1.36 && (w * 3) % 1 < 0.3) s.l -= 0.18;
};
/** Rosette in der Rückplatte, wie das Fenster einer Kirche */
const rosette = (c: Licht, cy: number, R: number, um: P2[]): Tex => (s) => {
  if (s.nz > -0.9) return;
  const x = s.x,
    y = s.y - cy,
    r = Math.hypot(x, y) / R;
  const w = ((Math.atan2(x, y) / 6.2832 + 1 + 1 / 16) % 1) * 8;
  if (r > 1.28) return gravur(s, um, r, w);
  if (r > 1) {
    // (der Reif: ein Perlstab, zwischen den Perlen sitzt der Schmutz; an einer Stelle hat ihn ein Hieb getroffen)
    const p = (w * 2.5) % 1;
    s.ramp = MESSING.ramp;
    s.l = 0.5 + (y - x) * 0.2 + (r < 1.08 ? -0.2 : 0);
    if (p < 0.24) s.l -= 0.34;
    else if (p > 0.45 && p < 0.7 && r > 1.08 && r < 1.2) s.l += 0.14;
    if (Math.abs(w - 1.15) < 0.12) return EISEN.ramp[0];
    return;
  }
  if (r < 0.27) return c[3];
  const n = Math.floor(w),
    q = Math.abs(w - n - 0.5);
  // (die Stege zwischen den Blättern)
  if (r < 0.4 || r > 0.93 || q > 0.5 - 0.14 / r) return hex('#0e0c17');
  return marke(BLATT, n, r > 0.7 ? 2 : 1);
};

/**
 * Eine Rippe: aus der Seite des Kastens über die Kammer, zur Spitze hin dünner. `c` = Mitte des Bogens, `r` = Halbmesser (quer, hoch),
 * `von`…`bis` Grad ab der Waagrechten (Seite 1 = rechts, −1 = links gespiegelt); `schub` = so weit schwingt die Spitze nach vorn.
 */
export function rippe(b: Bank, k: number, z: number, breit: number, c: P2, r: P2, von: number, bis: number, dick: number, seite: 1 | -1, schub = 0): void {
  const n = 6;
  const ring = (t: number): V3[] => {
    const w = ((von + (bis - von) * t) * Math.PI) / 180;
    const d = dick * (1 - t * 0.55),
      h = breit * (1 - t * 0.5),
      zz = z + schub * t * t;
    const p = (rr: number, dz: number): V3 => [seite * (c[0] + Math.cos(w) * (r[0] + rr)), c[1] + Math.sin(w) * (r[1] + rr), zz + dz];
    return [p(0, -h / 2), p(d, -h / 2), p(d, h / 2), p(0, h / 2)];
  };
  for (let i = 0; i < n; i++) b.koerper(k, ring(i / n), ring((i + 1) / n));
}

/** Leitung aus Messing: ein Zug aus geraden Rohren */
export function leitung(b: Bank, k: number, p: V3[], r: number): void {
  for (let i = 0; i + 1 < p.length; i++) b.rohr(k, p[i], p[i + 1], r, r, 8);
}

/** Rückplatte: ein Spitzbogen, `w` breit, von `u` bis `o` hoch; mit Fialen daneben, wenn sie größer wird */
export function rueckplatte(b: Bank, q: Ort, c: Licht, w: number, u: number, o: number, fialen: number): void {
  const cy = u + (o - u) * 0.5,
    R = Math.min(w * 0.58, (o - u) * 0.31);
  const s = o - (o - u) * 0.36;
  const um: P2[] = [[-w, u], [-w, s], [-w * 0.62, o - (o - u) * 0.13], [0, o], [w * 0.62, o - (o - u) * 0.13], [w, s], [w, u]];
  const k = b.teil(q, EISEN, { group: 22, tex: rosette(c, cy, R, um) });
  b.strang(k, [{ z: -0.9, q: um }, { z: 0.3, q: um }]);
  // (eine Fase aus Licht am Bogen, Nieten in den Ecken)
  for (let i = 1; i < 5; i++) b.strich(k, [um[i][0] * 0.98, um[i][1] - 0.03, -0.92], [um[i + 1][0] * 0.98, um[i + 1][1] - 0.03, -0.92], i < 3 ? 2 : 1);
  const ni = b.teil(q, MESSING, { group: 23 });
  for (const x of [-1, 1]) for (const [X, Y] of [[w * 0.8, u + 0.45], [w * 0.8, s - 0.1], [w * 0.4, o - (o - u) * 0.12]]) niete(b, ni, [x * X, Y, -0.9], [0, 0, -1], 0.22);
  // (Hiebe, die sie abgefangen hat)
  schramme(b, k, [-w * 0.92, cy + R * 1.05, -0.92], [-w * 0.5, cy + R * 1.62, -0.92]);
  schramme(b, k, [w * 0.55, u + 0.75, -0.92], [w * 0.95, u + 1.5, -0.92]);
  if (!fialen) return;
  const f = b.teil(q, EISEN, { group: 24 }),
    kn = b.teil(q, KNOCHEN, { group: 25 });
  for (const x of [-1, 1]) {
    const X = x * (w + 0.45);
    b.strang(f, [-0.8, 0.2].map((z) => ({ z, q: [[X - 0.5, u + 0.4], [X - 0.5, s + 0.2], [X + 0.5, s + 0.2], [X + 0.5, u + 0.4]] as P2[] })));
    // (zwei Kehlen laufen herab, oben hält ihn eine Niete)
    b.strich(f, [X - 0.16, s - 0.4, -0.8], [X - 0.16, u + 0.5, -0.8], 2);
    b.strich(f, [X + 0.22, s - 0.4, -0.8], [X + 0.22, u + 0.5, -0.8], 1);
    niete(b, ni, [X, s - 0.12, -0.8], [0, 0, -1], 0.2);
    b.koerper(kn, [[X - 0.5, s + 0.2, -0.8], [X + 0.5, s + 0.2, -0.8], [X + 0.5, s + 0.2, 0.2], [X - 0.5, s + 0.2, 0.2]], [0, 0, 0, 0].map((): V3 => [X + x * 0.15, s + 0.2 + fialen, -0.3]));
  }
}

/** Magazin außen: ein Kasten mit `n` Ampullen in einer Rinne, jede `ab` breit */
export function magazin(b: Bank, q: Ort, seite: 1 | -1, x0: number, z0: number, n: number, ab: number, t = 3): void {
  const k = b.teil(q, EISEN, { group: 50, tex: (s) => {
      // (vorn eine eingelassene Tafel; ihr oberer Rand wirft Schatten)
      if (s.nz > -0.8 || s.y > 0 || s.y < -1.24) return;
      s.l += s.y > -0.16 ? -0.2 : -0.06;
    } }),
    kappe = b.teil(q, MESSING, { group: 52 }),
    amp = b.teil(q, SCHWARZ, { group: 54, tex: (s) => {
      const i = Math.floor((Math.abs(s.x) - x0 - 0.35) / ab),
        r = (Math.abs(s.x) - x0 - 0.35) / ab - i;
      if (s.ny < 0.8 || i < 0 || i >= n || r > 0.72) return;
      const v = (s.z - z0 - 0.5) / (t - 1);
      if (v < 0.18) return MESSING.ramp[3];
      return marke(AMPULLE, i, v > 0.82 ? 1 : r < 0.36 ? 3 : 2);
    } });
  const x1 = x0 + 0.7 + n * ab;
  const X = (x: number): number => seite * x;
  const [a, e] = seite > 0 ? [X(x0), X(x1)] : [X(x1), X(x0)];
  b.quader(k, a, e, -1.7, 0.35, z0, z0 + t);
  b.quader(amp, a + 0.15, e - 0.15, 0.3, 0.42, z0 + 0.5, z0 + t - 0.5);
  b.quader(kappe, Math.min(X(x1), X(x1 + 0.7)), Math.max(X(x1), X(x1 + 0.7)), -1.95, 0.6, z0 - 0.2, z0 + t + 0.2);
  b.strich(k, [a, 0.35, z0], [e, 0.35, z0], 1);
  b.strich(k, [a, -1.3, z0], [e, -1.3, z0], 2);
  // Nieten auf der unteren Leiste, und in die Tafel hat er gezählt
  for (let x = x0 + 0.55; x < x1; x += 1.3) niete(b, k, [X(x), -1.52, z0], [0, 0, -1], 0.15);
  const mal = Math.max(1, Math.floor((x1 - x0 - 0.2) / FUENF));
  strichliste(b, k, X((x0 + x1) / 2) - (mal * FUENF) / 2 + 0.7, -0.3, z0, 0.8, mal * 5 - (mal > 1 ? 2 : 0));
  // die Kappe: zwei Nieten, dazwischen Kerben
  const xk = X(x1 + 0.35);
  for (const y of [0.22, -1.56]) niete(b, kappe, [xk, y, z0 - 0.2], [0, 0, -1], 0.17);
  for (const y of [-0.45, -0.85]) b.strich(kappe, [xk - 0.34, y - 0.1, z0 - 0.2], [xk + 0.34, y + 0.1, z0 - 0.2], -2);
}

/** Mündung wie eine Krone: Das Eisen weitet sich, ein Messingreif hält es, davor stehen Zacken nach außen */
export function krone(b: Bank, q: Ort, c: Licht, z: number, r0: number, r1: number, L: number, zacken: number, cx = 0): void {
  const k = b.teil(q, EISEN, { group: 41 }),
    m = b.teil(q, MESSING, { group: 42 });
  b.strang(m, [{ z: z - 0.6, q: achteck(r0 * 1.16, 0, 0.42, cx) }, { z, q: achteck(r0 * 1.16, 0, 0.42, cx) }]);
  b.strang(k, [{ z, q: achteck(r0 * 1.02, 0, 0.42, cx) }, { z: z + L, q: achteck(r1, 0, 0.42, cx) }]);
  // (Schlitze, durch die es glimmt)
  for (const x of [-0.24, 0.24]) b.strich(k, [cx + x * r0, r0 * 1.02, z + 0.4], [cx + x * r1, r1, z + L - 0.3], 0, c[1]);
  b.strang(m, [{ z: z + L, q: achteck(r1 * 1.1, 0, 0.42, cx) }, { z: z + L + 0.7, q: achteck(r1 * 1.12, 0, 0.42, cx) }]);
  if (!zacken) return;
  const e = achteck(r1 * 1.12, 0, 0.42, cx);
  const zz = z + L + 0.7;
  for (let i = 0; i < 8; i++) {
    const w = e[i],
      v = e[(i + 1) % 8];
    const M: P2 = [(w[0] + v[0]) / 2, (w[1] + v[1]) / 2];
    const t = (p: P2, u: number): P2 => [M[0] + (p[0] - M[0]) * u, M[1] + (p[1] - M[1]) * u];
    const [w1, v1] = [t(w, 0.8), t(v, 0.8)];
    const innen = (p: P2): V3 => [cx + (p[0] - cx) * 0.8, p[1] * 0.8, zz];
    const sp: V3 = [cx + (M[0] - cx) * 1.3, M[1] * 1.3, zz + zacken];
    b.koerper(m, [[...w1, zz], [...v1, zz], innen(v1), innen(w1)], [sp, sp, sp, sp]);
  }
}

/** Korn: ein Dorn, dessen Spitze leuchtet */
export function dorn(b: Bank, q: Ort, c: Licht, z: number, y: number, h: number): void {
  const k = b.teil(q, KNOCHEN, { group: 46, tex: (s) => (s.y > y + h * 0.62 ? c[3] : undefined) });
  b.koerper(k, [[-0.32, y, z - 0.5], [0.32, y, z - 0.5], [0.32, y, z + 0.5], [-0.32, y, z + 0.5]], [[-0.16, y + h, z], [0.16, y + h, z], [0.16, y + h, z + 0.2], [-0.16, y + h, z + 0.2]]);
}

/** Orgelpfeifen neben dem Lauf: je Seite `n`, nach außen kürzer. Beim Schuss atmen sie aus. */
export function orgel(b: Bank, q: Ort, c: Licht, n: number, x0: number, y0: number, z0: number, L: number, r: number, kurz: number): void {
  const k = b.teil(q, MESSING, { group: 44 }),
    mund = b.teil(q, SCHWARZ, { group: 44 });
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const x = s * (x0 + i * r * 1.75),
      y = y0 - i * r * 0.95,
      z1 = z0 + L - i * kurz;
    b.rohr(k, [x, y, z0], [x, y, z1 - 0.8], r, r, 10);
    b.rohr(k, [x, y, z1 - 0.8], [x, y, z1], r * 1.22, r * 1.22, 10);
    // (der Schlitz, aus dem sie klingt)
    b.quader(mund, x - r * 0.42, x + r * 0.42, y + r * 0.9, y + r * 1.02, z1 - 3.4, z1 - 2.2);
    b.strich(mund, [x - r * 0.3, y + r * 1.02, z1 - 2.3], [x + r * 0.3, y + r * 1.02, z1 - 2.3], 0, c[1]);
  }
}

// ---------------------------------------------------------------- Hände

/** Rechte Hand am Griff: von hinten sieht man die Gabel zwischen Daumen und Zeigefinger, den Daumen links, den Handrücken rechts */
const AM_GRIFF: Griff = {
  k: [2.75, -4.9, 3.4],
  hin: [0.2, 0.16, 0.96],
  ruecken: [0.93, 0.3, -0.24],
  finger: [[14, 26, 16, 5], [42, 92, 50, 0], [46, 94, 50, -2], [50, 94, 50, -5]],
  daumen: [[0.55, 0.62, -0.62], [0.42, 0.86, -0.2], [0.2, 0.96, 0.05]],
  nagel: [0.6, -0.3, -0.75],
};
/** Linke Hand an der Stange, die links aus der Waffe ragt: Handrücken und Knöchel oben, der Daumen darunter durch (Ursprung: Mitte der Stange) */
const AN_STANGE: Griff = {
  k: [0, 1.9, 0.9],
  hin: [0.1, 0.62, 0.78],
  ruecken: [0, 0.78, -0.62],
  finger: [[58, 86, 48, 3], [62, 88, 48, 0], [65, 88, 48, -2], [68, 86, 48, -5]],
  daumen: [[0.55, 0.72, -0.45], [0.2, 0.62, -0.76], [-0.2, 0.55, -0.8]],
  nagel: [0.6, 0.55, 0.5],
};

function griff(b: Bank, q: Ort): void {
  const g = b.teil(q, LEDER, { group: 10 });
  b.platte(g, [[-0.8, -1.8], [4.6, -1.8], [3.2, -11], [-2.6, -11]], -1.35, 1.35);
}


/** Eine Hand am Griff (1 = rechte, −1 = linke) */
export function amGriff(b: Bank, q: Ort, seite: 1 | -1 = 1): void {
  const f = new Fleisch();
  griff(b, q);
  const um = ([x, y, z]: V3): V3 => [seite * x, y, z];
  const h: Griff = { ...AM_GRIFF, k: um(AM_GRIFF.k), hin: um(AM_GRIFF.hin), ruecken: um(AM_GRIFF.ruecken) };
  const hand = faust(f, q, seite, h),
    gruppe = seite > 0 ? 100 : 120;
  stulpe(b, f, hand, [q.o[0] + seite * 10, -44, 18], 60);
  b.fleisch(f, gruppe);
  narben(b, hand, gruppe);
}
/** Die linke Hand an der Stange (`leer`: nur die Stange, die Hand ist gerade woanders) */
export function anStange(b: Bank, q: Ort, z: number, w: number, leer = false): void {
  const f = new Fleisch();
  // die Stange: Eisen, in Leder gewickelt, mit einem Knauf
  const x0 = -w - 5.4;
  const st = b.teil(q, EISEN, { group: 70 }),
    le = b.teil(q, LEDER, { group: 72 }),
    kn = b.teil(q, MESSING, { group: 74 });
  b.rohr(st, [-w * 0.5, -0.9, z], [x0 - 5.2, -0.9, z], 0.9, 0.9, 10);
  b.rohr(le, [-w - 1.1, -0.9, z], [x0 - 4.6, -0.9, z], 1.3, 1.3, 12);
  b.rohr(kn, [-w - 0.4, -0.9, z], [-w - 1.1, -0.9, z], 1.6, 1.6, 12);
  b.rohr(kn, [x0 - 4.6, -0.9, z], [x0 - 5.8, -0.9, z], 1.65, 1.35, 12);
  if (leer) return;
  const hand = faust(f, { m: q.m, o: at(q, [x0, -0.9, z]) }, -1, AN_STANGE);
  stulpe(b, f, hand, [-30, -46, 22], 80);
  b.fleisch(f, 120);
  narben(b, hand, 120);
}
