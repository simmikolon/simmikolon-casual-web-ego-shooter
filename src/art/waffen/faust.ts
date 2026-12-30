// Die Hände des Spielers an seiner eigenen Waffe (relikt.ts): bloße Haut, um die Mittelhand ein genietetes Lederband, am Unterarm eine
// Stulpe aus Eisen. Sie haben gegraben, geschossen und zugeschlagen: Ruß in den Falten, aufgeschürfte Knöchel, eine schlecht vernähte
// Narbe, an einem Finger ein abgegriffener Ring.
//
// Was eine Hand echt aussehen lässt, ist ihr Skelett. Jeder Finger hat drei Glieder mit echten Längen, an den Gelenken ist er dicker als
// dazwischen, und gebeugt wird er nur dort. Die vier Knöchel liegen auf einem Bogen, der mittlere am höchsten und am weitesten vorn. Eine
// Haltung (Griff) sagt nur, wo die Hand liegt und wie weit jeder Finger gebeugt ist; aus dem Umfassen folgt der Rest.
//
// Raum der Hand (cm): x zur Daumenseite, y zu den Fingern, z zum Handrücken; Ursprung = Handgelenk.
import { type Col, hex, ramp } from '../../gfx/pix';
import { add, cross, dot, mix, mul, noise, norm, sub, type M3, type Spot, type Tex, type V3 } from '../puppe';
import { altesEisen, altesLeder, altesMessing, niete, wolke } from './alter';
import type { Bank, Ort, Stoff } from './bank';
import type { Fleisch } from './fleisch';

export const HAUT: Stoff = { ramp: ramp('#2e1519', '#5a2f2b', '#87503f', '#ae7455', '#cd9872', '#e4bb93'), blank: 0.12, tief: 0.13 };
export const LEDER: Stoff = { ramp: ramp('#0e0a0c', '#1f1715', '#362822', '#533e31', '#7a5d46'), blank: 0.2, tief: 0.04, alt: altesLeder };
const NAGEL = ramp('#4a2c25', '#85604f', '#b08d78', '#d6b8a0');
/** wulstiges Narbengewebe */
const WULST = hex('#dfb3a0');
/** Haut unter Ruß und Erde; verschorft; das Metall des Rings */
const RUSS = ramp('#1d1214', '#3d2926', '#5f4339', '#80604d', '#9d7c63', '#b99a7d'),
  SCHORF = ramp('#1a0a0c', '#331417', '#532422', '#74392f'),
  RING = ramp('#120d0c', '#33291f', '#665339', '#a08657', '#dcc48c');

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

/** Auch im Schatten bleibt Haut warm: das Blut darunter scheint durch. In Flecken klebt Ruß */
const haut = (tex?: Tex): Tex => (s) => {
  s.l = 0.17 + s.l * 0.76;
  if (wolke(s.x * 0.8 + 4, s.y * 0.62 + s.z * 0.5 + 7) < 0.46) s.ramp = RUSS;
  return tex?.(s);
};
const nagel = (r: number, L: number): Tex => (s) => {
  const v = s.y / L;
  if (s.nz < 0.45 || Math.abs(s.x) > r * 0.68) return;
  if (v > 0.42 && v < 1.15) {
    s.ramp = NAGEL;
    s.l += v > 1 ? -0.4 : 0.06;
  } else if (v > 0.2 && v <= 0.42) s.l -= 0.12;
};
/** Falten quer über dem Gelenk */
const falte: Tex = (s) => {
  if (s.nz > 0.3 && (s.t < 0.1 || (s.t > 0.2 && s.t < 0.27))) s.l -= 0.13;
};
/** Der Knöchel ist aufgeschürft und wieder verschorft (`cm`: so weit ist es bis zu ihm) */
const wund = (s: Spot, cm: number): void => {
  if (s.nz > 0.2 && Math.hypot(s.x * 1.1, cm) < 0.5 + 0.35 * noise(Math.floor(s.x * 4), Math.floor(cm * 4))) s.ramp = SCHORF;
};
/** Ein Ring, so lange getragen, dass er dünn geworden ist */
const ring = (von: number, bis: number): Tex => (s) => {
  if (s.y < von - 0.12 || s.y > bis + 0.12) return;
  if (s.y < von || s.y > bis) return RING[0];
  s.ramp = RING;
  s.l = s.l * 0.9 - 0.04;
};
/** Handrücken: Sehnen zu den Knöcheln, dazwischen Mulden; quer darüber das Lederband mit einer Naht an jedem Rand */
const ruecken = (r: number, band: boolean, wunde = false): Tex => (s) => {
  if (band && s.y > 2.1 && s.y < 5.3) {
    // (rissig, an den Rändern eine Naht, auf jedem Strahl der Hand eine Niete)
    s.ramp = LEDER.ramp;
    const niet = Math.hypot(s.x, s.y - 3.7);
    if (niet < 0.32 && s.nz > 0.3) {
      s.ramp = EISEN.ramp;
      s.l = s.x + s.y - 3.7 > 0.1 ? 0.55 : 0.9;
    } else if (niet < 0.52 && s.nz > 0.3) s.l -= 0.25;
    else if (s.y < 2.36 || s.y > 5.04) s.l -= 0.24;
    else if ((s.y < 2.7 || s.y > 4.7) && ((s.x + 9) * 1.5) % 1 < 0.55) s.l += 0.2;
    else altesLeder(s);
    return;
  }
  if (s.nz < 0.2 || s.y < 2) return;
  const x = Math.abs(s.x) / r;
  if (x > 0.72) s.l -= 0.14;
  else if (x < 0.2 && s.y > 5.4) s.l += 0.07;
  if (wunde) wund(s, (1 - s.t) * 8);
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
  FINGER.forEach((g, i) => f.glied(p(g.w), p(mix(g.w, g.k, 0.97)), 1.25, g.r * 1.06, 0.6, z, HAUT, haut(ruecken(g.r, true, i !== 2))));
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
    f.glied(p(add(k0, [0, -0.2, 0.14])), p(mix(k0, k1, 0.45)), g.r * 1.1, g.r * 0.95, 0.35, oben(a), HAUT, haut(i === 2 ? undefined : (s) => wund(s, s.y - 0.2)));
    f.glied(p(mix(k0, k1, 0.45)), p(k1), g.r * 0.95, rr(0.3) * 1.06, 0.3, oben(a), HAUT, haut(i === 2 && seite < 0 ? ring(0.2, 0.85) : undefined));
    f.glied(p(k1), p(mix(k1, k2, 0.5)), rr(0.3) * 1.07, rr(0.5) * 0.98, 0.25, oben(a + b), HAUT, haut(falte));
    f.glied(p(mix(k1, k2, 0.5)), p(k2), rr(0.5) * 0.98, rr(0.7) * 1.05, 0.25, oben(a + b), HAUT, haut());
    f.glied(p(k2), p(k3), rr(0.7) * 1.05, rr(1), 0.25, oben(a + b + c), HAUT, haut(nagel(rr(0.9), g.l[2] - 0.5)));
  });
  // ---- Daumen
  const weg = d(norm(h.nagel));
  f.kette(0.8);
  f.glied(p(mix(t0, t1, 0.6)), p(t1), 1.2, 1.12, 0.4, weg, HAUT, haut());
  f.glied(p(t1), p(t2), 1.12, 0.94, 0.4, weg, HAUT, haut(seite > 0 ? ring(1.1, 1.8) : undefined));
  f.glied(p(t2), p(t3), 1.02, 0.76, 0.3, weg, HAUT, haut((s) => {
    falte(s);
    nagel(0.96, DAUMEN.l[2] - 0.6)(s);
  }));
  return { m, o };
}

export const EISEN: Stoff = { ramp: ramp('#07070e', '#141624', '#25293c', '#3c435c', '#5d6785', '#94a0bc'), blank: 0.4, tief: 0.17, alt: altesEisen };
export const MESSING: Stoff = { ramp: ramp('#241407', '#553210', '#8d5b1c', '#c98f35', '#f5cf74'), blank: 0.5, alt: altesMessing };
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
  // Was man von ihr sieht, ist die Seite zum Auge hin: `um` = Grad daneben
  const achse = norm(sub(bis, von)),
    auge = norm(sub(mul(von, -1), mul(achse, -dot(von, achse)))),
    quer = cross(achse, auge);
  const an = (cm: number, um: number, r: number): V3 => {
    const w = (um * Math.PI) / 180;
    return add(p(cm), add(mul(auge, Math.cos(w) * r), mul(quer, Math.sin(w) * r)));
  };
  for (const um of [-66, -22, 22, 66]) niete(b, rand, an(4.1, um, 3.88), sub(an(4.1, um, 5), an(4.1, um, 4)), 0.3);
  for (let um = -80; um < 80; um += 20) b.strich(ring, an(5.6, um, 4.05), an(5.6, um + 20, 4.05), -2);
  // (ein Hieb hat sie getroffen, die Kante ist eingekerbt)
  b.strich(ring, an(4.9, -44, 4), an(7, -8, 4.2), 2);
  b.strich(ring, an(5.1, -46, 4), an(7.2, -10, 4.2), -2);
  b.strich(rand, an(2.3, 38, 4.13), an(3, 42, 4.13), -3);
  b.strich(rand, an(2.3, -30, 4.13), an(3, -34, 4.13), -2);
}

/** Über das Gelenk läuft eine lange Narbe mit den Stichen, die sie hielten. `gruppe` wie bei Bank.fleisch; der Arm ist seine siebte Kette. */
export function narben(b: Bank, h: Ort, gruppe: number): void {
  const zug = [[2, 1.6], [0.9, 0.5], [0.5, -0.9], [-0.7, -2.1], [-1, -3.4]];
  const z = 1.6;
  for (const g of [gruppe, gruppe + 6]) {
    const k = b.teil(h, HAUT, { group: g });
    const strich = (x0: number, y0: number, x1: number, y1: number, stufe: number, farbe?: Col): void => b.strich(k, [x0, y0, z], [x1, y1, z], stufe, farbe, 5);
    for (let i = 0; i + 1 < zug.length; i++) {
      const [[x0, y0], [x1, y1]] = [zug[i], zug[i + 1]];
      strich(x0 - 0.15, y0 - 0.12, x1 - 0.15, y1 - 0.12, -2);
      strich(x0, y0, x1, y1, 0, WULST);
      const [x, y] = [(x0 + x1) / 2, (y0 + y1) / 2];
      strich(x - 0.45, y + 0.3, x + 0.35, y - 0.25, -2);
    }
  }
}
