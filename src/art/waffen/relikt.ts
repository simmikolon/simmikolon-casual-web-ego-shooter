// Das Relikt: die eigene Waffe des Spielers, aus der Gruft gehoben. Schwarzes Eisen, Messing, Knochen – und in der Mitte eine Kammer aus
// Glas, in der etwas leuchtet. Sie wächst mit ihm: Jede Stufe ist dieselbe Waffe, nur weiter aufgegangen (Entwurf, noch nicht im Spiel).
//
// Was man an ihr abliest:
//   - die Rosette hinten: so viele Blätter leuchten, wie der Weg zur nächsten Stufe weit ist
//   - die Rippen über der Kammer: Sie öffnen sich mit jeder Stufe weiter
//   - das Magazin außen: so viele Ampullen leuchten, wie Schüsse darin sind
//
// Raum der Waffe (cm): x rechts, y oben, z zur Mündung; Ursprung hinten auf der Laufachse.
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { noise, rot, type Tex, type V3 } from '../puppe';
import { at, Bank, zielen, type Bild, type Ort, type Stoff } from './bank';
import { EISEN, LEDER, MESSING, faust, stulpe, type Griff } from './faust';
import { Fleisch } from './fleisch';

const KNOCHEN: Stoff = { ramp: ramp('#1c1413', '#463630', '#7a6757', '#ae9b80', '#d9cbab', '#f7efd6'), blank: 0.35, tief: 0.12 };
const STAHL: Stoff = { ramp: ramp('#1c212c', '#3e4859', '#6e7b90', '#a3b1c4', '#dbe5ef', '#ffffff'), blank: 0.4 };
const SCHWARZ: Stoff = { ramp: ramp('#040307', '#0a0911', '#13111d', '#201d2e'), blank: 0.1, tief: 0.25 };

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
};

// ---------------------------------------------------------------- Bausteine

type P2 = [number, number];
const achteck = (r: number, cy = 0, a = 0.42, cx = 0): P2[] => {
  const k = r * a;
  return [[cx - k, cy + r], [cx + k, cy + r], [cx + r, cy + k], [cx + r, cy - k], [cx + k, cy - r], [cx - k, cy - r], [cx - r, cy - k], [cx - r, cy + k]];
};
/** Achtkant von z0 bis z1, dazu eine Glanzkante oben links */
function kant(b: Bank, k: number, z0: number, z1: number, r0: number, r1: number, cx = 0, cy = 0, glanz = 1): void {
  b.strang(k, [{ z: z0, q: achteck(r0, cy, 0.42, cx) }, { z: z1, q: achteck(r1, cy, 0.42, cx) }]);
  if (glanz) b.strich(k, [cx - r0 * 0.42, cy + r0, z0 + 0.1], [cx - r1 * 0.42, cy + r1, z1 - 0.1], glanz);
}

/** Glas, durch das es leuchtet: innen hell, zu den Rändern dunkel, dazu Schlieren und eine Glanzkante */
const glas = (c: Licht, r: number, y: number): Tex => (s) => {
  // (der Boden der Kammer, dem Spieler zugewandt)
  if (s.nz < -0.8) return c[Math.hypot(s.x, s.y - y) > r * 0.72 ? 1 : Math.hypot(s.x, s.y - y) > r * 0.36 ? 2 : 3];
  const f = s.f + (noise(Math.floor(s.z * 1.2), Math.floor(s.nx * 3 + 9)) - 0.5) * 0.2;
  const x = s.nx;
  if (x < -0.5 && x > -0.72) return c[3];
  const k = 1 - Math.abs(x) + (f - s.f);
  return k > 0.88 ? c[3] : k > 0.58 ? c[2] : k > 0.28 ? c[1] : c[0];
};

/** Rosette in der Rückplatte, wie das Fenster einer Kirche */
const rosette = (c: Licht, cy: number, R: number, voll: number): Tex => (s) => {
  if (s.nz > -0.9) return;
  const x = s.x,
    y = s.y - cy,
    r = Math.hypot(x, y) / R;
  if (r > 1.26) return;
  if (r > 1) {
    s.ramp = MESSING.ramp;
    s.l = 0.5 + (y - x) * 0.2;
    return;
  }
  if (r < 0.27) return c[3];
  const w = ((Math.atan2(x, y) / 6.2832 + 1 + 1 / 16) % 1) * 8;
  const n = Math.floor(w),
    q = Math.abs(w - n - 0.5);
  // (die Stege zwischen den Blättern)
  if (r < 0.4 || r > 0.93 || q > 0.5 - 0.14 / r) return hex('#0e0c17');
  return n < voll ? (r > 0.7 ? c[2] : c[1]) : hex('#2b2846');
};

/**
 * Eine Rippe: aus der Seite des Kastens über die Kammer, zur Spitze hin dünner. `c` = Mitte des Bogens, `r` = Halbmesser (quer, hoch),
 * `von`…`bis` Grad ab der Waagrechten (Seite 1 = rechts, −1 = links gespiegelt); `schub` = so weit schwingt die Spitze nach vorn.
 */
function rippe(b: Bank, k: number, z: number, breit: number, c: P2, r: P2, von: number, bis: number, dick: number, seite: 1 | -1, schub = 0): void {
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
function leitung(b: Bank, k: number, p: V3[], r: number): void {
  for (let i = 0; i + 1 < p.length; i++) b.rohr(k, p[i], p[i + 1], r, r, 8);
}

/** Rückplatte: ein Spitzbogen, `w` breit, von `u` bis `o` hoch; mit Fialen daneben, wenn sie größer wird */
function rueckplatte(b: Bank, q: Ort, c: Licht, w: number, u: number, o: number, voll: number, fialen: number): void {
  const cy = u + (o - u) * 0.5,
    R = Math.min(w * 0.58, (o - u) * 0.31);
  const k = b.teil(q, EISEN, { group: 22, tex: rosette(c, cy, R, voll) });
  const s = o - (o - u) * 0.36;
  const um: P2[] = [[-w, u], [-w, s], [-w * 0.62, o - (o - u) * 0.13], [0, o], [w * 0.62, o - (o - u) * 0.13], [w, s], [w, u]];
  b.strang(k, [{ z: -0.9, q: um }, { z: 0.3, q: um }]);
  // (eine Fase aus Licht am Bogen, Nieten in den Ecken)
  for (let i = 1; i < 5; i++) b.strich(k, [um[i][0] * 0.98, um[i][1] - 0.03, -0.92], [um[i + 1][0] * 0.98, um[i + 1][1] - 0.03, -0.92], i < 3 ? 2 : 1);
  if (!fialen) return;
  const f = b.teil(q, EISEN, { group: 24 }),
    kn = b.teil(q, KNOCHEN, { group: 25 });
  for (const x of [-1, 1]) {
    const X = x * (w + 0.45);
    b.strang(f, [-0.8, 0.2].map((z) => ({ z, q: [[X - 0.5, u + 0.4], [X - 0.5, s + 0.2], [X + 0.5, s + 0.2], [X + 0.5, u + 0.4]] as P2[] })));
    b.koerper(kn, [[X - 0.5, s + 0.2, -0.8], [X + 0.5, s + 0.2, -0.8], [X + 0.5, s + 0.2, 0.2], [X - 0.5, s + 0.2, 0.2]], [0, 0, 0, 0].map((): V3 => [X + x * 0.15, s + 0.2 + fialen, -0.3]));
  }
}

/** Magazin außen: ein Kasten mit Ampullen in einer Rinne; `voll` von `n` leuchten */
function magazin(b: Bank, q: Ort, c: Licht, seite: 1 | -1, x0: number, z0: number, n: number, voll: number, t = 3, ab = 0.62): void {
  const k = b.teil(q, EISEN, { group: 50 }),
    kappe = b.teil(q, MESSING, { group: 52 }),
    amp = b.teil(q, SCHWARZ, { group: 54, tex: (s) => {
      const i = Math.floor((Math.abs(s.x) - x0 - 0.35) / ab),
        r = (Math.abs(s.x) - x0 - 0.35) / ab - i;
      if (s.ny < 0.8 || i < 0 || i >= n || r > 0.72) return;
      const v = (s.z - z0 - 0.5) / (t - 1);
      if (v < 0.18) return MESSING.ramp[3];
      return i < voll ? (v > 0.82 ? c[1] : r < 0.36 ? c[3] : c[2]) : hex('#23213a');
    } });
  const x1 = x0 + 0.7 + n * ab;
  const X = (x: number): number => seite * x;
  const [a, e] = seite > 0 ? [X(x0), X(x1)] : [X(x1), X(x0)];
  b.quader(k, a, e, -1.7, 0.35, z0, z0 + t);
  b.quader(amp, a + 0.15, e - 0.15, 0.3, 0.42, z0 + 0.5, z0 + t - 0.5);
  b.quader(kappe, Math.min(X(x1), X(x1 + 0.7)), Math.max(X(x1), X(x1 + 0.7)), -1.95, 0.6, z0 - 0.2, z0 + t + 0.2);
  b.strich(k, [a, 0.35, z0], [e, 0.35, z0], 1);
  b.strich(k, [a, -1.3, z0], [e, -1.3, z0], 2);
  for (let x = x0 + 0.9; x < x1 - 0.3; x += 1.25) b.strich(k, [X(x), -0.35, z0], [X(x), -0.95, z0], 1);
}

/** Mündung wie eine Krone: Das Eisen weitet sich, ein Messingreif hält es, davor stehen Zacken nach außen */
function krone(b: Bank, q: Ort, c: Licht, z: number, r0: number, r1: number, L: number, zacken: number, cx = 0): void {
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
function dorn(b: Bank, q: Ort, c: Licht, z: number, y: number, h: number): void {
  const k = b.teil(q, KNOCHEN, { group: 46, tex: (s) => (s.y > y + h * 0.62 ? c[3] : undefined) });
  b.koerper(k, [[-0.32, y, z - 0.5], [0.32, y, z - 0.5], [0.32, y, z + 0.5], [-0.32, y, z + 0.5]], [[-0.16, y + h, z], [0.16, y + h, z], [0.16, y + h, z + 0.2], [-0.16, y + h, z + 0.2]]);
}

/** Orgelpfeifen neben dem Lauf: je Seite `n`, nach außen kürzer. Beim Schuss atmen sie aus. */
function orgel(b: Bank, q: Ort, c: Licht, n: number, x0: number, y0: number, z0: number, L: number, r: number, kurz: number): void {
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

/** Ein kleiner Schädel auf dem Kragen, dem Spieler zugewandt; in den Augen das Licht der Kammer */
const SCHAEDEL = [
  '....5554444....',
  '..55554444443..',
  '.5555444444433.',
  '.5554444444333.',
  '.5444444444333.',
  '.4oo4444444oo3.',
  '.4oooo444oooo2.',
  '.4oLLo444oLLo2.',
  '.34oo44o44oo32.',
  '..3444ooo4432..',
  '...44444433....',
  '...4o4o4o3o....',
  '...4o4o3o3o....',
  '...33333222....',
];
function schaedel(b: Bank, q: Ort, c: Licht, z: number, y: number, w: number): void {
  const [n, m] = [SCHAEDEL.length, 15];
  const h = (w * n) / m;
  const k = b.teil(q, KNOCHEN, { group: 48, kalt: true, tex: (s) => {
    if (s.nz > -0.5) {
      s.l = 0.86;
      return;
    }
    const f = SCHAEDEL[Math.max(0, Math.min(n - 1, Math.floor(((y + h - s.y) / h) * n)))][Math.max(0, Math.min(m - 1, Math.floor((s.x / w + 0.5) * m)))];
    if (f === 'L') return c[2];
    if (f === 'o') return hex('#0f0a12');
    if (f === '.') return hex('#1c1413');
    s.l = (Number(f) + 0.5) / 6;
  } });
  const p = (u: number, v: number): P2 => [(u / m - 0.5) * w, y + h - (v / n) * h];
  const um = [p(4, 0), p(11, 0), p(14, 2.5), p(14, 9), p(11, 14), p(4, 14), p(1, 9), p(1, 2.5)];
  b.strang(k, [{ z, q: um }, { z: z + 1.4, q: um.map(([x, v]): P2 => [x * 0.8, y + (v - y) * 0.82]) }]);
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

// ---------------------------------------------------------------- Leib: was jede Stufe und jede Form gemeinsam hat

const ort = (P: V3, neigung: number): Ort => {
  const r = zielen(P, [0, 0, 0], 0);
  return { m: rot(r[0], r[1] - neigung, 0), o: P };
};
export interface Zustand {
  c: Licht;
  /** leuchtende Blätter der Rosette (0..8), Schüsse im Magazin */
  blatt: number;
  schuss: number;
}
interface Leib {
  /** halbe Breite des Kastens, seine Länge */
  w: number;
  l: number;
  /** Kammer: Halbmesser, Höhe ihrer Achse */
  r: number;
  h: number;
  rippen: number[];
  /** Mitte und Halbmesser der Rippen (quer, hoch), so weit schließen sie sich (Grad), Dicke, Schwung nach vorn */
  rc?: P2;
  rr: P2;
  zu: number;
  /** ab hier (Grad) */
  ab0?: number;
  dick: number;
  schub: number;
  /** Rückplatte: halbe Breite, unten, oben; Höhe der Fialen */
  platte: [number, number, number];
  fialen: number;
  /** Magazin: Platz, Zahl der Ampullen */
  mz: number;
  n: number;
  /** ... und wie breit eine ist (cm) */
  ab?: number;
  seite: 1 | -1;
}
function leib(b: Bank, q: Ort, z: Zustand, d: Leib): void {
  const { c } = z;
  const { w, l } = d;
  const kasten = b.teil(q, EISEN, { group: 20 });
  const um = (u: number, k = 1): P2[] => [[-w * 0.7 * k, 0.9], [w * 0.7 * k, 0.9], [w * k, 0.1], [w * k, u], [w * 0.76 * k, u - 0.5], [-w * 0.76 * k, u - 0.5], [-w * k, u], [-w * k, 0.1]];
  b.strang(kasten, [{ z: 0, q: um(-2.2) }, { z: l, q: um(-1.7, 0.94) }]);
  b.strich(kasten, [-w * 0.7, 0.9, 0.4], [-w * 0.66, 0.9, l], 1);
  rueckplatte(b, q, c, ...d.platte, z.blatt, d.fialen);
  const kammer = b.teil(q, EISEN, { group: 30, tex: glas(c, d.r, d.h) });
  b.rohr(kammer, [0, d.h, 1.0], [0, d.h, l - 0.9], d.r, d.r, 14);
  // (Fassungen der Kammer)
  const fass = b.teil(q, MESSING, { group: 31 });
  b.rohr(fass, [0, d.h, l - 1.1], [0, d.h, l - 0.1], d.r * 1.14, d.r * 1.14, 14);
  const kn = b.teil(q, KNOCHEN, { group: 32 });
  for (const zz of d.rippen) for (const s of [-1, 1] as const) rippe(b, kn, zz, 1, d.rc ?? [0, 0.4], d.rr, d.ab0 ?? -5, d.zu, d.dick, s, d.schub);
  magazin(b, q, c, d.seite, w - 0.1, d.mz, d.n, z.schuss, 3, d.ab);
  // Leitung auf der anderen Seite, vom Fuß der Platte in den Kragen
  const s = -d.seite;
  leitung(b, b.teil(q, MESSING, { group: 56 }), [[s * w, -1.0, 0.4], [s * (w + 0.45), -0.9, 2.4], [s * (w + 0.45), -0.7, l - 2], [s * w * 0.9, 0, l + 0.4]], 0.32);
  b.schein = { at: [q.o[0], q.o[1] + d.h + 2.6, q.o[2] + l * 0.55], r: 3 + d.r, farbe: c[2] };
}

/** Eine Hand am Griff (1 = rechte, −1 = linke) */
function amGriff(b: Bank, q: Ort, seite: 1 | -1 = 1): void {
  const f = new Fleisch();
  griff(b, q);
  const um = ([x, y, z]: V3): V3 => [seite * x, y, z];
  const h: Griff = { ...AM_GRIFF, k: um(AM_GRIFF.k), hin: um(AM_GRIFF.hin), ruecken: um(AM_GRIFF.ruecken) };
  stulpe(b, f, faust(f, q, seite, h), [q.o[0] + seite * 10, -44, 18], 60);
  b.fleisch(f, seite > 0 ? 100 : 120);
}
/** Die linke Hand an der Stange */
function anStange(b: Bank, q: Ort, z: number, w: number): void {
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
  stulpe(b, f, faust(f, { m: q.m, o: at(q, [x0, -0.9, z]) }, -1, AN_STANGE), [-30, -46, 22], 80);
  b.fleisch(f, 120);
}

// ---------------------------------------------------------------- Die Stufen

/** Stufe I: kurz und verschlossen, in einer Hand */
function eins(z: Zustand): Bild {
  const b = new Bank(1);
  const q = ort([0, -12, 42], 13);
  leib(b, q, z, { w: 2.1, l: 9.4, r: 1.1, h: 1.35, rippen: [2.8, 5.1, 7.4], rr: [1.75, 1.7], zu: 74, dick: 0.6, schub: 0.3, platte: [2.45, -3, 1.9], fialen: 0, mz: 4.6, n: 6, seite: 1 });
  const lauf = b.teil(q, EISEN, { group: 40 });
  kant(b, lauf, 9, 10.2, 2.0, 2.0);
  kant(b, lauf, 10.2, 14, 1.5, 1.4);
  for (const zz of [11.3, 12.5]) b.strich(lauf, [-1.1, 1.2, zz], [1.1, 1.2, zz], -2);
  krone(b, q, z.c, 14, 1.4, 1.9, 1.7, 1.1);
  dorn(b, q, z.c, 13.7, 1.6, 1.4);
  amGriff(b, q);
  return b.zeichne();
}

/** Stufe II: länger, die Rippen gehen auf, neben dem Lauf zwei Orgelpfeifen; die Linke fasst mit an */
function zwei(z: Zustand): Bild {
  const b = new Bank(1);
  const q = ort([0, -13.3, 41], 12.5);
  leib(b, q, z, { w: 2.5, l: 12, r: 1.3, h: 1.5, rippen: [2.8, 5.3, 7.8, 10.3], rr: [2.3, 2.3], zu: 62, dick: 0.7, schub: 0.5, platte: [2.8, -3.2, 2.1], fialen: 1.6, mz: 5, n: 8, seite: 1 });
  const lauf = b.teil(q, EISEN, { group: 40 });
  kant(b, lauf, 11.6, 13, 2.6, 2.6);
  kant(b, lauf, 13, 18, 1.9, 1.75);
  for (const zz of [14.2, 15.6, 17]) b.strich(lauf, [-0.8, 1.9, zz], [0.8, 1.9, zz], 0, z.c[1]);
  orgel(b, q, z.c, 1, 2.6, 0.2, 13, 4.6, 0.75, 0);
  krone(b, q, z.c, 18, 1.75, 2.3, 2, 1.5);
  dorn(b, q, z.c, 17.7, 1.9, 1.6);
  amGriff(b, q);
  anStange(b, q, 12.4, 2.5);
  return b.zeichne();
}

/** Stufe III: offen wie ein Brustkorb, eine ganze Orgel neben dem Lauf, auf dem Kragen ein Schädel */
function drei(z: Zustand): Bild {
  const b = new Bank(1);
  const q = ort([0, -14.8, 41], 12);
  leib(b, q, z, { w: 2.9, l: 14, r: 1.6, h: 1.7, rippen: [2.8, 5.4, 8, 10.6], rc: [2.5, 3.6], rr: [2.9, 2.9], ab0: -92, zu: 12, dick: 0.85, schub: 0.8, platte: [3.1, -3.4, 2.2], fialen: 2.8, mz: 5.4, n: 10, seite: 1 });
  const lauf = b.teil(q, EISEN, { group: 40 });
  kant(b, lauf, 13.6, 15.4, 3.1, 3.1);
  kant(b, lauf, 15.4, 21, 2.2, 2);
  for (const zz of [17.4, 18.8, 20.2]) b.strich(lauf, [-1, 2.2, zz], [1, 2.2, zz], 0, z.c[2]);
  orgel(b, q, z.c, 3, 2.9, 0.6, 15, 6.4, 0.8, 1.7);
  krone(b, q, z.c, 21, 2, 2.8, 2.2, 2.4);
  dorn(b, q, z.c, 20.7, 2.2, 1.8);
  schaedel(b, q, z.c, 14.6, 3, 4.2);
  amGriff(b, q);
  anStange(b, q, 14.6, 2.9);
  return b.zeichne();
}

// ---------------------------------------------------------------- Zwilling

/** Eine von zweien: schmaler, ohne Stange, das Magazin außen */
function einer(z: Zustand, seite: 1 | -1): Bild {
  const b = new Bank(seite);
  const P: V3 = [seite * 13, -12.5, 40];
  const q: Ort = { m: rot(...nach(P, 170)), o: P };
  leib(b, q, z, { w: 2.3, l: 11, r: 1.2, h: 1.4, rippen: [2.8, 5.2, 7.6, 10], rr: [2.1, 2.1], zu: 62, dick: 0.7, schub: 0.5, platte: [2.6, -3.1, 2], fialen: 1.4, mz: 4.8, n: 8, seite });
  const lauf = b.teil(q, EISEN, { group: 40 });
  kant(b, lauf, 10.6, 12, 2.3, 2.3);
  kant(b, lauf, 12, 17, 1.75, 1.6);
  for (const zz of [13.2, 14.6, 16]) b.strich(lauf, [-0.8, 1.7, zz], [0.8, 1.7, zz], 0, z.c[1]);
  orgel(b, q, z.c, 1, 2.35, 0.2, 12, 4.6, 0.7, 0);
  krone(b, q, z.c, 17, 1.6, 2.1, 1.9, 1.4);
  dorn(b, q, z.c, 16.7, 1.75, 1.5);
  amGriff(b, q, seite);
  return b.zeichne();
}
/** Drehung, bei der die Laufachse die Blickrichtung in dieser Entfernung kreuzt: im Bild läuft sie genau durchs Fadenkreuz */
const nach = (p: V3, weit: number): V3 => {
  const d = weit - p[2];
  return [(Math.atan2(-p[0], d) * 180) / Math.PI, (Math.atan2(p[1], Math.hypot(p[0], d)) * 180) / Math.PI, 0];
};
export const zwilling = (z: Zustand): Bild => zusammen(einer(z, -1), einer(z, 1));
function zusammen(...l: Bild[]): Bild {
  const x = Math.min(...l.map((b) => b.x)),
    y = Math.min(...l.map((b) => b.y));
  const pix = new Pix(Math.max(...l.map((b) => b.x + b.pix.w)) - x, Math.max(...l.map((b) => b.y + b.pix.h)) - y);
  for (const b of l) for (let v = 0; v < b.pix.h; v++) for (let u = 0; u < b.pix.w; u++) {
    const i = (v * b.pix.w + u) * 4;
    if (b.pix.d[i + 3]) pix.d.set(b.pix.d.subarray(i, i + 4), ((v + b.y - y) * pix.w + u + b.x - x) * 4);
  }
  return { pix, x, y };
}

// ---------------------------------------------------------------- Kernformen: derselbe Leib, ein anderer Kopf

const FORM: Leib = { w: 2.6, l: 12, r: 1.4, h: 1.5, rippen: [2.8, 5.3, 7.8, 10.3], rr: [2.5, 2.5], zu: 58, dick: 0.75, schub: 0.5, platte: [2.9, -3.2, 2.1], fialen: 1.8, mz: 5, n: 8, seite: 1 };

/** Blitz: eine Stimmgabel aus Eisen, zwischen den Zinken springt es über */
function gabel(z: Zustand, samen = 1): Bild {
  const b = new Bank(1);
  const q = ort([0, -13.8, 41], 12.5);
  leib(b, q, z, FORM);
  const k = b.teil(q, EISEN, { group: 40 }),
    m = b.teil(q, MESSING, { group: 42 }),
    hell = b.teil(q, EISEN, { group: 90, tex: () => z.c[3] }),
    matt = b.teil(q, EISEN, { group: 92, tex: () => z.c[2] });
  kant(b, k, 11.6, 13.4, 2.7, 2.7);
  b.strang(m, [{ z: 13.4, q: achteck(2) }, { z: 14.2, q: achteck(1.7) }]);
  for (const s of [-1, 1]) {
    const sch = (x: number, r: number, y = 0.3): P2[] => ([[-r, -r * 0.8], [-r, r * 0.6], [-r * 0.5, r], [r * 0.5, r], [r, r * 0.6], [r, -r * 0.8]] as P2[]).map(([u, v]) => [s * x + u, y + v]);
    b.strang(k, [{ z: 13, q: sch(1.5, 0.9) }, { z: 15.2, q: sch(3.1, 0.85) }, { z: 23.4, q: sch(3.2, 0.66, 0.8) }, { z: 25.4, q: sch(2.6, 0.38, 1.1) }]);
    b.strich(k, [s * 3.1 - 0.42, 1.15, 15.3], [s * 3.2 - 0.3, 1.46, 23.4], 1);
    // Isolatoren: Ringe aus Messing
    for (const zz of [16.6, 19.2, 21.8]) b.strang(m, [{ z: zz, q: sch(3.12, 1.02, 0.36 + (zz - 15) * 0.05) }, { z: zz + 0.8, q: sch(3.13, 1.02, 0.4 + (zz - 15) * 0.05) }]);
    b.rohr(hell, [s * 2.55, 1.2, 25.2], [s * 2.45, 1.2, 26.2], 0.7, 0.4, 8);
  }
  // Funken: ein Zickzack von Zinke zu Zinke
  const zack = (a: V3, e: V3, n: number, w: number, r: number): void => {
    let p = a;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const j = i === n ? 0 : 1;
      const v: V3 = [a[0] + (e[0] - a[0]) * t + (noise(i, samen) - 0.5) * w * j * 0.6, a[1] + (e[1] - a[1]) * t + (noise(i, samen + 7) - 0.5) * w * j, a[2] + (e[2] - a[2]) * t + (noise(i, samen + 3) - 0.5) * w * 2 * j];
      b.rohr(hell, p, v, r, r, 6);
      b.rohr(matt, [p[0], p[1] - 0.1, p[2] + 0.12], [v[0], v[1] - 0.1, v[2] + 0.12], r * 2, r * 2, 6);
      p = v;
    }
  };
  zack([-2.4, 1.2, 25.6], [2.4, 1.2, 25.6], 7, 1.7, 0.17);
  zack([-2.4, 0.9, 20.8], [2.4, 1, 21.2], 6, 1.5, 0.14);
  zack([0, 1.2, 14.2], [2.3, 0.9, 18], 5, 1.2, 0.12);
  amGriff(b, q);
  anStange(b, q, 12.4, 2.6);
  return b.zeichne();
}

/** Spreng: ein kurzes, dickes Rohr mit einem Maul voller Zähne; ins Magazin passen nur wenige große */
function moerser(z: Zustand): Bild {
  const b = new Bank(1);
  const q = ort([0, -14, 41], 12);
  leib(b, q, z, { ...FORM, n: 4, ab: 1.35 });
  const k = b.teil(q, EISEN, { group: 40 }),
    m = b.teil(q, MESSING, { group: 42 }),
    kn = b.teil(q, KNOCHEN, { group: 44 });
  kant(b, k, 11.6, 13, 2.8, 3.4);
  kant(b, k, 13, 20, 3.5, 3.7);
  for (const zz of [13, 16.2, 19.4]) {
    b.strang(m, [{ z: zz, q: achteck(3.85) }, { z: zz + 1, q: achteck(3.9) }]);
    for (const x of [-1, 0, 1]) b.strich(m, [x, 3.9, zz + 0.5], [x, 3.9, zz + 0.6], -2);
  }
  for (const zz of [14.9, 18.1]) b.strich(k, [-1.1, 3.6, zz], [1.1, 3.6, zz], 0, z.c[2]);
  b.strang(k, [{ z: 20.4, q: achteck(3.7) }, { z: 21.6, q: achteck(4.4) }]);
  const e = achteck(4.4);
  for (let i = 0; i < 8; i++) for (const t of [0.27, 0.73]) {
    const w = e[i],
      v = e[(i + 1) % 8];
    const p = (u: number, g: number): V3 => [(w[0] + (v[0] - w[0]) * u) * g, (w[1] + (v[1] - w[1]) * u) * g, 21.6];
    const sp = p(t, 1.12);
    b.koerper(kn, [p(t - 0.2, 1), p(t + 0.2, 1), p(t + 0.2, 0.84), p(t - 0.2, 0.84)], [0, 0, 0, 0].map((): V3 => [sp[0], sp[1], 24]));
  }
  amGriff(b, q);
  anStange(b, q, 12.4, 2.6);
  return b.zeichne();
}

/** Plasma: aus zweien wird eine. Zwei Läufe, von Spulen zusammengehalten, dazwischen fließt es */
function plasma(z: Zustand): Bild {
  const b = new Bank(1);
  const q = ort([0, -13.8, 41], 12.5);
  leib(b, q, z, { ...FORM, n: 14, ab: 0.42 });
  const k = b.teil(q, EISEN, { group: 40 }),
    m = b.teil(q, MESSING, { group: 42 }),
    fluss = b.teil(q, EISEN, { group: 41, tex: (s) => (noise(Math.floor(s.z * 1.6), 3) > 0.5 || Math.abs(s.x) < 0.2 ? z.c[3] : z.c[2]) }),
    spule = b.teil(q, EISEN, { group: 44, tex: (s) => (s.nz < -0.8 ? undefined : s.ny > 0.5 ? z.c[2] : z.c[1]) });
  kant(b, k, 11.6, 13, 2.9, 2.9);
  const oval = (r: number, x: number): P2[] => {
    const a = achteck(r);
    return a.map(([u, v]) => [u + Math.sign(u) * x, v]);
  };
  for (const s of [-1, 1]) kant(b, k, 13, 27.5, 1.4, 1.25, s * 1.8);
  b.quader(fluss, -0.7, 0.7, -0.4, 1.1, 13, 26.4);
  // die Spulen: leuchtende Reifen um beide Läufe, davor je ein schmaler Reif aus Messing
  for (const zz of [15.4, 19.4, 23.4]) {
    b.strang(m, [{ z: zz, q: oval(1.75, 1.7) }, { z: zz + 0.35, q: oval(1.75, 1.7) }]);
    b.strang(spule, [{ z: zz + 0.35, q: oval(1.95, 1.7) }, { z: zz + 1.6, q: oval(1.95, 1.7) }]);
  }
  for (const s of [-1, 1]) b.strang(m, [{ z: 27, q: achteck(1.5, 0, 0.42, s * 1.85) }, { z: 28.2, q: achteck(1.7, 0, 0.42, s * 1.95) }]);
  amGriff(b, q);
  anStange(b, q, 12.4, 2.6);
  return b.zeichne();
}

/** Säge: ein Blatt so breit wie ein Teller, zwischen zwei Backen gespannt. Es fliegt, und das nächste rückt nach. */
function saege(z: Zustand, dreh = 0): Bild {
  const b = new Bank(1);
  const q = ort([0, -13.8, 41], 13.5);
  leib(b, q, z, { ...FORM, n: 5, ab: 1.05 });
  const k = b.teil(q, EISEN, { group: 40 }),
    m = b.teil(q, MESSING, { group: 42 }),
    M: P2 = [0, 19.6],
    R = 4.7;
  // das Blatt: blank, in Ringen geschliffen, mit Schlitzen; die Zähne weisen alle in eine Richtung
  const blatt = b.teil(q, STAHL, { group: 36, tex: (s) => {
    if (s.ny < 0.7) return;
    const r = Math.hypot(s.x - M[0], s.z - M[1]) / R;
    const w = ((Math.atan2(s.x - M[0], s.z - M[1]) / 6.2832 + dreh + 2 + r * 0.06) % (1 / 6)) * 6;
    if (r > 0.5 && r < 0.8 && w < 0.16) return hex('#12141c');
    s.l = r > 1.1 ? 0.92 : r > 0.94 ? 0.74 : r > 0.84 ? 0.4 : r > 0.36 ? (s.x < M[0] - 0.6 ? 0.74 : 0.58) : 0.4;
  } });
  b.rohr(blatt, [M[0], 0.9, M[1]], [M[0], 1.2, M[1]], R, R, 28);
  const n = 12;
  for (let i = 0; i < n; i++) {
    const w = ((i + dreh * n) / n) * 6.2832;
    const p = (u: number, r: number, y: number): V3 => [M[0] + Math.sin(w + u) * r, y, M[1] + Math.cos(w + u) * r];
    b.koerper(blatt, [p(0, R * 0.96, 0.92), p(0.4, R * 0.96, 0.92), p(0.36, R * 1.34, 1.05)], [p(0, R * 0.96, 1.18), p(0.4, R * 0.96, 1.18), p(0.36, R * 1.34, 1.05)]);
  }
  // die Backen halten es an der Nabe
  kant(b, k, 11.6, 13.4, 2.7, 2.9);
  b.strang(k, [{ z: 13.2, q: [[-1.5, 1.2], [-1.2, 2.1], [1.2, 2.1], [1.5, 1.2]] }, { z: 19.4, q: [[-0.8, 1.3], [-0.6, 1.95], [0.6, 1.95], [0.8, 1.3]] }]);
  b.rohr(m, [M[0], 1.2, M[1]], [M[0], 2.2, M[1]], 1.25, 1.1, 12);
  b.strich(k, [-1.1, 2.1, 13.4], [-0.6, 1.95, 18.6], 1);
  for (const s of [-1, 1]) b.strang(k, [{ z: 12.6, q: ([[-0.7, -1.4], [-0.7, 0.5], [0.7, 0.5], [0.7, -1.4]] as P2[]).map(([x, y]): P2 => [s * 2.9 + x, y]) }, { z: 17, q: ([[-0.45, -0.9], [-0.45, 0.6], [0.45, 0.6], [0.45, -0.9]] as P2[]).map(([x, y]): P2 => [s * 5.6 + x, y]) }]);
  amGriff(b, q);
  anStange(b, q, 12.4, 2.6);
  return b.zeichne();
}

const LEER: Zustand = { c: LICHT.leer, blatt: 3, schuss: 6 };
/** Was es bisher zu sehen gibt (?entwurf=…, hud/entwurf.ts), und wo im Bild die Mündung steht (ab der Bildmitte) */
export const ENTWUERFE: Record<string, { bild: () => Bild; muendung: P2[] }> = {
  eins: { bild: () => eins(LEER), muendung: [[0, 38]] },
  zwei: { bild: () => zwei({ ...LEER, blatt: 5, schuss: 7 }), muendung: [[0, 36]] },
  drei: { bild: () => drei({ ...LEER, blatt: 8, schuss: 10 }), muendung: [[0, 32]] },
  zwilling: { bild: () => zwilling({ ...LEER, blatt: 6, schuss: 8 }), muendung: [[52, 52], [-52, 52]] },
  blitz: { bild: () => gabel({ c: LICHT.arc, blatt: 4, schuss: 6 }), muendung: [[0, 30]] },
  spreng: { bild: () => moerser({ c: LICHT.blast, blatt: 5, schuss: 3 }), muendung: [[0, 34]] },
  plasma: { bild: () => plasma({ c: LICHT.plasma, blatt: 7, schuss: 11 }), muendung: [[0, 32]] },
  saege: { bild: () => saege({ c: LICHT.saw, blatt: 6, schuss: 4 }), muendung: [[0, 34]] },
};
