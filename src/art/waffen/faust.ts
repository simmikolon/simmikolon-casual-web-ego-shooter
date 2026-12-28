// Die Hände des Spielers an seiner eigenen Waffe (relikt.ts): bloße Haut, um die Mittelhand ein Lederband, am Unterarm eine Stulpe
// aus Eisen.
//
// Was eine Hand echt aussehen lässt, ist ihr Skelett. Jeder Finger hat drei Glieder mit echten Längen, an den Gelenken ist er dicker als
// dazwischen, und gebeugt wird er nur dort. Die vier Knöchel liegen auf einem Bogen, der mittlere am höchsten und am weitesten vorn. Eine
// Haltung (Griff) sagt nur, wo die Hand liegt und wie weit jeder Finger gebeugt ist; aus dem Umfassen folgt der Rest.
//
// Raum der Hand (cm): x zur Daumenseite, y zu den Fingern, z zum Handrücken; Ursprung = Handgelenk.
import { ramp } from '../../gfx/pix';
import { add, cross, dot, mix, mul, norm, sub, type M3, type Tex, type V3 } from '../puppe';
import type { Bank, Ort, Stoff } from './bank';
import type { Fleisch } from './fleisch';

export const HAUT: Stoff = { ramp: ramp('#34151a', '#65302b', '#955041', '#bd7858', '#dda07a', '#f3c8a2'), blank: 0.12, tief: 0.13 };
export const LEDER: Stoff = { ramp: ramp('#0e0a0c', '#1f1715', '#362822', '#533e31', '#7a5d46'), blank: 0.2, tief: 0.04 };
const NAGEL = ramp('#7c4638', '#b57a66', '#e0ab95', '#ffe2d2');

/** Beugung je Gelenk (Grad): Knöchel, Mitte, Ende; und zur Seite gespreizt */
export type Beugung = [knoechel: number, mitte: number, ende: number, spreizen?: number];
export interface Griff {
  /** Knöchel des Mittelfingers (Raum dessen, was sie hält): den legt man an, das Handgelenk folgt daraus */
  k: V3;
  /** dorthin zeigt die Mittelhand; dorthin der Handrücken */
  hin: V3;
  ruecken: V3;
  finger: [Beugung, Beugung, Beugung, Beugung];
  /** Daumen: Richtung seiner drei Glieder und seines Nagels (Raum der Hand) */
  daumen: [V3, V3, V3];
  nagel: V3;
}

interface Finger {
  /** Wurzel an der Handwurzel, Knöchel, Längen der Glieder, halbe Dicke am Knöchel und an der Kuppe */
  w: V3;
  k: V3;
  l: V3;
  r: number;
  e: number;
}
const FINGER: Finger[] = [
  { w: [1.5, 1.2, 0.1], k: [3.0, 8.9, 0.1], l: [4.3, 2.6, 2.1], r: 0.98, e: 0.74 },
  { w: [0.5, 1.2, 0.3], k: [0.95, 9.3, 0.45], l: [4.8, 3.0, 2.2], r: 1.0, e: 0.77 },
  { w: [-0.5, 1.2, 0.2], k: [-1.05, 8.8, 0.3], l: [4.4, 2.8, 2.2], r: 0.95, e: 0.74 },
  { w: [-1.4, 1.2, -0.1], k: [-2.85, 7.9, -0.15], l: [3.4, 2.0, 1.9], r: 0.84, e: 0.64 },
];
const DAUMEN = { w: [1.9, 1.6, -0.7] as V3, l: [4.4, 3.4, 2.5] as V3 };

/** Auch im Schatten bleibt Haut warm: das Blut darunter scheint durch */
const haut = (tex?: Tex): Tex => (s) => {
  s.l = 0.17 + s.l * 0.76;
  return tex?.(s);
};
const nagel = (r: number, L: number): Tex => (s) => {
  const v = s.y / L;
  if (s.nz < 0.45 || Math.abs(s.x) > r * 0.68) return;
  if (v > 0.42 && v < 1.15) {
    s.ramp = NAGEL;
    s.l += 0.06;
  } else if (v > 0.2 && v <= 0.42) s.l -= 0.12;
};
/** Falten quer über dem Gelenk */
const falte: Tex = (s) => {
  if (s.nz > 0.3 && (s.t < 0.1 || (s.t > 0.2 && s.t < 0.27))) s.l -= 0.13;
};
/** Handrücken: Sehnen zu den Knöcheln, dazwischen Mulden; quer darüber das Lederband mit einer Naht an jedem Rand */
const ruecken = (r: number, band: boolean): Tex => (s) => {
  if (band && s.y > 2.1 && s.y < 5.3) {
    s.ramp = LEDER.ramp;
    if (s.y < 2.5 || s.y > 4.9) s.l -= 0.2;
    return;
  }
  if (s.nz < 0.2 || s.y < 2) return;
  const x = Math.abs(s.x) / r;
  if (x > 0.72) s.l -= 0.14;
  else if (x < 0.2 && s.y > 5.4) s.l += 0.07;
};

/** `seite`: 1 = rechte Hand, −1 = linke. Liefert das Handgelenk (Raum der Kamera) und die Achsen der Hand. */
export function faust(f: Fleisch, q: Ort, seite: 1 | -1, h: Griff): Ort {
  const wo = (m: M3, v: V3): V3 => add(add(mul(m[0], v[0]), mul(m[1], v[1])), mul(m[2], v[2]));
  const y = norm(wo(q.m, h.hin));
  let z = wo(q.m, h.ruecken);
  z = norm(sub(z, mul(y, dot(z, y))));
  const m: M3 = [mul(cross(y, z), seite), y, z];
  const o = sub(add(q.o, wo(q.m, h.k)), wo(m, FINGER[1].k));
  const p = (v: V3): V3 => add(o, wo(m, v));
  const d = (v: V3): V3 => wo(m, v);

  // ---- Mittelhand: vier Strahlen, die zu den Knöcheln hin auseinanderlaufen
  f.kette();
  f.glied(p([1.0, -1.4, 0]), p([1.0, 2.0, 0]), 1.6, 1.5, 1.2, z, HAUT, haut());
  f.glied(p([-1.0, -1.4, 0]), p([-1.0, 2.0, 0]), 1.55, 1.45, 1.2, z, HAUT, haut());
  for (const g of FINGER) f.glied(p(g.w), p(mix(g.w, g.k, 0.97)), 1.25, g.r * 1.06, 0.6, z, HAUT, haut(ruecken(g.r, true)));
  // Handkante, Polster unter den Fingern
  f.glied(p([-2.3, 2, -0.8]), p([-2.8, 6.6, -0.8]), 1.3, 1.0, 1.1, z, HAUT, haut(ruecken(9, true)));
  f.glied(p([0, 3, -0.8]), p([0.2, 7.4, -0.6]), 1.2, 1.1, 1.2, z, HAUT, haut(ruecken(9, false)));
  // ---- Daumenballen, und die Haut bis zum Zeigefinger
  const t0 = DAUMEN.w;
  const t1 = add(t0, mul(norm(h.daumen[0]), DAUMEN.l[0]));
  const t2 = add(t1, mul(norm(h.daumen[1]), DAUMEN.l[1]));
  const t3 = add(t2, mul(norm(h.daumen[2]), DAUMEN.l[2] - 0.6));
  f.glied(p(add(t0, [-0.3, 0.2, -0.2])), p(t1), 1.55, 1.18, 1.2, z, HAUT, haut());
  f.glied(p(mix(t0, t1, 0.8)), p(mix(FINGER[0].w, FINGER[0].k, 0.7)), 0.7, 0.8, 1.6, z, HAUT, haut());

  // ---- Finger
  h.finger.forEach(([a, b, c, s = 0], i) => {
    const g = FINGER[i];
    const dir = (grad: number): V3 => {
      const w = (grad * Math.PI) / 180,
        k = (s * Math.PI) / 180;
      return [Math.sin(k) * Math.cos(w), Math.cos(k) * Math.cos(w), -Math.sin(w)];
    };
    const oben = (grad: number): V3 => {
      const w = (grad * Math.PI) / 180;
      return d([0, Math.sin(w), Math.cos(w)]);
    };
    const k0 = g.k,
      k1 = add(k0, mul(dir(a), g.l[0])),
      k2 = add(k1, mul(dir(a + b), g.l[1])),
      k3 = add(k2, mul(dir(a + b + c), g.l[2] - 0.5));
    const rr = (t: number): number => g.r + (g.e - g.r) * t;
    f.kette(0.55);
    // (der Knöchel selbst steht ein wenig vor)
    f.glied(p(add(k0, [0, -0.2, 0.14])), p(mix(k0, k1, 0.45)), g.r * 1.1, g.r * 0.95, 0.35, oben(a), HAUT, haut());
    f.glied(p(mix(k0, k1, 0.45)), p(k1), g.r * 0.95, rr(0.3) * 1.06, 0.3, oben(a), HAUT, haut());
    f.glied(p(k1), p(mix(k1, k2, 0.5)), rr(0.3) * 1.07, rr(0.5) * 0.98, 0.25, oben(a + b), HAUT, haut(falte));
    f.glied(p(mix(k1, k2, 0.5)), p(k2), rr(0.5) * 0.98, rr(0.7) * 1.05, 0.25, oben(a + b), HAUT, haut());
    f.glied(p(k2), p(k3), rr(0.7) * 1.05, rr(1), 0.25, oben(a + b + c), HAUT, haut(nagel(rr(0.9), g.l[2] - 0.5)));
  });
  // ---- Daumen
  const weg = d(norm(h.nagel));
  f.kette(0.8);
  f.glied(p(mix(t0, t1, 0.6)), p(t1), 1.2, 1.12, 0.4, weg, HAUT, haut());
  f.glied(p(t1), p(t2), 1.12, 0.94, 0.4, weg, HAUT, haut());
  f.glied(p(t2), p(t3), 1.02, 0.76, 0.3, weg, HAUT, haut((s) => {
    falte(s);
    nagel(0.96, DAUMEN.l[2] - 0.6)(s);
  }));
  return { m, o };
}

export const EISEN: Stoff = { ramp: ramp('#07070e', '#141624', '#25293c', '#3c435c', '#5d6785', '#94a0bc'), blank: 0.4, tief: 0.17 };
export const MESSING: Stoff = { ramp: ramp('#241407', '#553210', '#8d5b1c', '#c98f35', '#f5cf74'), blank: 0.5 };
export const TUCH: Stoff = { ramp: ramp('#0b0a14', '#171527', '#26233d', '#393558', '#524d78'), blank: 0.1, tief: 0.05 };

/** Unterarm vom Handgelenk zum Ellbogen (Raum der Kamera): Riemen, eine Stulpe aus drei Eisenringen mit Messingrand, dahinter der Ärmel (`lang` cm weit ab dem Handgelenk) */
export function stulpe(b: Bank, f: Fleisch, h: Ort, bis: V3, gruppe: number, lang = 34): void {
  const von = add(h.o, mul(h.m[1], -0.4));
  const L = Math.hypot(...sub(bis, von));
  const p = (cm: number): V3 => mix(von, bis, cm / L);
  f.kette(1.2);
  f.glied(p(0), p(5), 2.1, 2.9, 1.6, h.m[2], HAUT, haut());
  const q: Ort = { m: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], o: [0, 0, 0] };
  const rand = b.teil(q, MESSING, { group: gruppe }),
    ring = b.teil(q, EISEN, { group: gruppe + 1 }),
    tuch = b.teil(q, TUCH, { group: gruppe + 2 });
  b.rohr(rand, p(2.2), p(3.1), 4.15, 4.1, 14);
  b.rohr(ring, p(3.0), p(7.5), 3.75, 4.3, 14);
  b.rohr(ring, p(7.2), p(12), 4.5, 5.0, 14);
  b.rohr(tuch, p(11.5), p(lang), 5.2, 6.6, 14);
}
