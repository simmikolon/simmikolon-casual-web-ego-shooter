// Hände und Arme des Spielers. Eine Hand hat hier ein Skelett mit echten Maßen: vier Mittelhandknochen, Finger aus drei
// Gliedern, ein Daumen mit Ballen, dazu Handkante und die Haut zwischen Daumen und Zeigefinger. Eine Handform sagt nur,
// wo das Handgelenk sitzt, wohin die Hand zeigt und wie weit jeder Finger gebeugt ist – deshalb bleibt jede Form eine Hand.
//
// Raum der Hand (cm): x zur Daumenseite, y zu den Fingern, z zum Handrücken; Ursprung = Handgelenk.
import { ramp } from '../../gfx/pix';
import { add, cross, dot, mix, mul, norm, sub, type M3, type Tex, type V3 } from '../puppe';
import type { Ort, Stoff } from './bank';
import type { Fleisch } from './fleisch';

export const HAUT: Stoff = { ramp: ramp('#3a1518', '#6e2f27', '#a35339', '#cf7f54', '#eaa878', '#fbd0a4'), blank: 0.25, tief: 0.17 };
const HEMD: Stoff = { ramp: ramp('#1a2030', '#2b354c', '#43526e', '#64769a', '#8ea1bd', '#bccad9'), blank: 0.1, tief: 0 };
const BAND: Stoff = { ramp: ramp('#0a090d', '#17151d', '#2a2631', '#443e4b'), blank: 0 };
const UHR: Stoff = { ramp: ramp('#2a303c', '#4e596c', '#8492a6', '#c3cedb', '#f4f8fc'), blank: 0.4 };

export type Beugung = [knoechel: number, mitte: number, ende: number, spreizen: number];
export interface Handform {
  /** Handgelenk (Raum dessen, was sie hält) */
  o: V3;
  /** dorthin zeigt die Mittelhand; dorthin der Handrücken */
  hin: V3;
  ruecken: V3;
  /** Zeige-, Mittel-, Ring-, kleiner Finger (Grad) */
  finger: [Beugung, Beugung, Beugung, Beugung];
  /** Daumen: Richtung seiner drei Glieder (Raum der Hand) */
  daumen: [V3, V3, V3];
  /** dorthin zeigt sein Nagel: weg von dem, was er drückt (Raum der Hand) */
  nagel: V3;
}

/** je Finger: Wurzel am Handgelenk, Knöchel, Längen der Glieder, Radius am Knöchel und an der Kuppe */
const FINGER: { w: V3; k: V3; l: V3; r: number; e: number }[] = [
  { w: [1.3, 1.0, 0.1], k: [2.95, 8.8, 0.15], l: [4.4, 2.7, 2.4], r: 1.0, e: 0.84 },
  { w: [0.5, 1.0, 0.25], k: [0.95, 9.1, 0.4], l: [4.9, 3.1, 2.5], r: 1.04, e: 0.87 },
  { w: [-0.4, 1.0, 0.2], k: [-1.05, 8.6, 0.2], l: [4.5, 2.9, 2.5], r: 0.98, e: 0.84 },
  { w: [-1.2, 1.0, 0], k: [-2.85, 7.8, -0.2], l: [3.6, 2.2, 2.1], r: 0.88, e: 0.74 },
];
const DAUMEN = { w: [1.7, 1.5, -0.7] as V3, l: [4.5, 3.3, 2.6] as V3 };

const zahl = (a: number, b: number, t: number): number => a + (b - a) * t;
export const zwischen = (a: Handform, b: Handform, t: number): Handform =>
  t <= 0
    ? a
    : t >= 1
      ? b
      : {
          o: mix(a.o, b.o, t),
          hin: mix(a.hin, b.hin, t),
          ruecken: mix(a.ruecken, b.ruecken, t),
          finger: a.finger.map((f, i) => f.map((v, j) => zahl(v, b.finger[i][j], t))) as Handform['finger'],
          daumen: a.daumen.map((d, i) => mix(d, b.daumen[i], t)) as Handform['daumen'],
          nagel: mix(a.nagel, b.nagel, t),
        };

const NAGEL = ramp('#8a4c40', '#bd7f70', '#e6b3a2', '#ffe4d8');
/** Der Nagel: ein heller Fleck auf dem Rücken des letzten Glieds, davor ein dunkler Rand */
const nagel = (r: number, L: number): Tex => (s) => {
  const v = s.y / L;
  if (s.nz < 0.4 || Math.abs(s.x) > r * 0.66) return;
  if (v > 0.45 && v < 1.2) {
    s.ramp = NAGEL;
    s.l += 0.1;
  } else if (v > 0.15 && v <= 0.45) s.l -= 0.16;
};
/** Gelenkfalte: quer über den Rücken des Fingers */
const falte: Tex = (s) => {
  if (s.nz > 0.25 && s.t < 0.12) s.l -= 0.17;
};

/** `seite`: 1 = rechte Hand, −1 = linke. Liefert das Handgelenk (Raum der Kamera) und die Achsen der Hand. */
export function hand(f: Fleisch, q: Ort, seite: 1 | -1, h: Handform): Ort {
  const wo = (m: M3, v: V3): V3 => [m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]];
  const y = norm(wo(q.m, h.hin));
  let z = wo(q.m, h.ruecken);
  z = norm(sub(z, mul(y, dot(z, y))));
  const x = mul(cross(y, z), seite);
  const m: M3 = [x, y, z];
  const o = add(q.o, wo(q.m, h.o));
  const p = (v: V3): V3 => add(o, wo(m, v));
  const d = (v: V3): V3 => wo(m, v);

  // ---- Mittelhand: vier Knochen nebeneinander, Handballen, Handkante
  f.kette();
  f.glied(p([1.0, -1.2, 0]), p([0.9, 2.2, 0]), 1.55, 1.5, 1.4, z, HAUT);
  f.glied(p([-0.9, -1.2, 0]), p([-0.9, 2.2, 0]), 1.5, 1.45, 1.4, z, HAUT);
  for (const g of FINGER) f.glied(p(g.w), p(g.k), 1.35, g.r * 1.12, 0.9, z, HAUT);
  // Handkante und die Polster in der Hand
  f.glied(p([-2.2, 2, -0.7]), p([-2.7, 6.4, -0.7]), 1.35, 1.05, 1.2, z, HAUT);
  f.glied(p([0, 3, -0.7]), p([0.2, 7.2, -0.5]), 1.2, 1.1, 1.2, z, HAUT);
  // ---- Daumenballen und die Haut bis zum Zeigefinger
  const t0 = DAUMEN.w;
  const t1 = add(t0, mul(norm(h.daumen[0]), DAUMEN.l[0]));
  const t2 = add(t1, mul(norm(h.daumen[1]), DAUMEN.l[1]));
  const t3 = add(t2, mul(norm(h.daumen[2]), DAUMEN.l[2] - 0.6));
  f.glied(p(add(t0, [-0.3, 0.2, -0.2])), p(t1), 1.6, 1.22, 1.3, z, HAUT);
  f.glied(p(mix(t0, t1, 0.75)), p(mix(FINGER[0].w, FINGER[0].k, 0.72)), 0.75, 0.8, 1.6, z, HAUT);

  // ---- Finger
  h.finger.forEach(([a, b, c, s], i) => {
    const g = FINGER[i];
    const dir = (grad: number): V3 => {
      const w = (grad * Math.PI) / 180,
        k = (s * Math.PI) / 180;
      return [Math.sin(k) * Math.cos(w), Math.cos(k) * Math.cos(w), -Math.sin(w)];
    };
    // (Rücken des Glieds: senkrecht zu ihm, in der Ebene der Beugung)
    const oben = (grad: number): V3 => {
      const w = (grad * Math.PI) / 180;
      return d([0, Math.sin(w), Math.cos(w)]);
    };
    const k0 = g.k,
      k1 = add(k0, mul(dir(a), g.l[0])),
      k2 = add(k1, mul(dir(a + b), g.l[1])),
      k3 = add(k2, mul(dir(a + b + c), g.l[2] - 0.5));
    const rr = (t: number): number => zahl(g.r, g.e, t);
    f.kette(0.75);
    f.glied(p(k0), p(k1), g.r * 1.04, rr(0.4) * 1.02, 0.3, oben(a), HAUT);
    f.glied(p(k1), p(k2), rr(0.4) * 1.03, rr(0.75), 0.3, oben(a + b), HAUT, falte);
    f.glied(p(k2), p(k3), rr(0.75), rr(1), 0.3, oben(a + b + c), HAUT, nagel(rr(0.9), g.l[2] - 0.5));
  });
  // ---- Daumen
  const weg = d(norm(h.nagel));
  f.kette(1);
  f.glied(p(mix(t0, t1, 0.6)), p(t1), 1.2, 1.12, 0.4, weg, HAUT);
  f.glied(p(t1), p(t2), 1.13, 0.96, 0.4, weg, HAUT);
  f.glied(p(t2), p(t3), 1.02, 0.8, 0.35, weg, HAUT, (s) => {
    falte(s);
    nagel(0.98, DAUMEN.l[2] - 0.6)(s);
  });
  return { m, o };
}

/** Unterarm vom Handgelenk zum Ellbogen (Raum der Kamera): Elle und Speiche, Muskeln, der gekrempelte Ärmel – und links eine Uhr */
export function arm(f: Fleisch, h: Ort, bis: V3, uhr = false): void {
  const von = add(h.o, mul(h.m[1], -0.6));
  const y = norm(sub(bis, von));
  const x = norm(sub(h.m[0], mul(y, dot(h.m[0], y))));
  const z = h.m[2];
  const p = (t: number, s = 0, r = 0): V3 => add(mix(von, bis, t), add(mul(x, s), mul(z, r)));
  f.kette(1.6);
  f.glied(p(0, 0.95), p(0.42, 1.5), 1.5, 2.7, 1.5, z, HAUT);
  f.glied(p(0, -0.95), p(0.42, -1.4), 1.45, 2.6, 1.5, z, HAUT);
  f.glied(p(0.4, 0, 0), p(0.7), 3.6, 4, 1.5, z, HAUT);
  // Ärmel: ein dicker Umschlag, dahinter weiter Stoff
  f.kette();
  f.glied(p(0.4), p(0.46), 4.9, 5, 0.3, z, HEMD);
  f.glied(p(0.52), p(1.1), 4.6, 5.6, 0.3, z, HEMD, (s) => void (s.l -= Math.sin(s.y * 0.9 + s.x * 0.5) > 0.6 ? 0.16 : 0));
  if (!uhr) return;
  f.kette();
  const L = Math.hypot(...sub(bis, von));
  const a = 2.4 / L;
  f.glied(p(a, 1.05), p(a + 1.3 / L, 1.1), 1.95, 2, 0.8, z, BAND);
  f.glied(p(a, -1.05), p(a + 1.3 / L, -1.1), 1.9, 1.95, 0.8, z, BAND);
  f.kette();
  // (Zifferblatt: hell, mit einem dunklen Zeiger, im Stahlring)
  f.glied(p(a + 0.65 / L, 0.1, 1.1), p(a + 0.65 / L, 0.1, 1.5), 1.45, 1.4, 0.2, x, UHR, (s) => {
    const r = Math.hypot(s.x, s.z);
    if (s.ny < 0.3 || r > 0.98) s.l = Math.min(s.l, 0.62) - 0.25;
    else if (r < 0.75 && Math.abs(s.x) < 0.2 && s.z > -0.15) return 0x1c2130;
    else s.l = 0.9;
  });
}
