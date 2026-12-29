// Gebein der Kulisse: Schädel, Brustkorb, Becken, lange Knochen, Hände und Füße als Gliederpuppe – einmal beschrieben, dann in jeder Haltung,
// Größe und Farbe zu haben. Der Knochenbau ist der des Gerippes (art/gerippe.ts), nur ohne Fleisch, ohne Waffe und ohne rote Augen.
import type { Col } from '../../gfx/pix';
import { armAxes, bones, pose, type Bones, type Build, type Part } from '../figur';
import { add, along, bone, Bildwerk, mix, mul, norm, rot, sub, turn, zig, type M3, type Skin, type V3 } from './werkzeug';

const VOID: Col = 0x070405;
const DARK: Col[] = [VOID, VOID];
const black: Skin = () => VOID;
const pair = [1, -1] as const;
const times = (a: M3, b: M3): M3 => [turn(a, b[0]), turn(a, b[1]), turn(a, b[2])];
const at = (m: M3, o: V3, v: V3): V3 => add(o, turn(m, v));

export interface Kopf {
  /** so weit steht der Mund offen (0..1); fehlt es, fehlt auch der Unterkiefer */
  jaw?: number;
  /** in den Höhlen glimmt es: Schein und Kern */
  glow?: [Col, Col];
  /** welche Zähne fehlen */
  gaps?: number[];
  /** ein Loch im Schädeldach: wo (x, y, z in Einheiten des Schädels) und wie groß */
  hole?: [number, number, number, number];
  /** er liegt oder steht auf etwas, ohne Kiefer: unter den Zähnen bleibt kein schwarzer Schlund */
  lose?: boolean;
}

/** Ein Rippenbogen von vorn nach hinten: Höhe vorn, halbe Breite, Tiefe vorn und hinten, wo er vorn anfängt */
const RIBS: [number, number, number, number, number][] = [
  [16, 4.9, 3.6, -3, 0.9],
  [13.2, 6.4, 4.7, -3.9, 0.9],
  [10.3, 7.2, 5.2, -4.4, 1.2],
  [7.4, 7.4, 5, -4.5, 3],
  [4.6, 6.7, 4, -4.1, 4.4],
];

export class Gebein {
  private g = 1000;
  readonly B: Skin;
  /** R = Farben des Knochens (dunkel nach hell), k = Bildpunkte je Einheit (der Mensch ist 63 Einheiten hoch) */
  constructor(
    readonly p: Bildwerk,
    readonly R: Col[],
    readonly k: number,
    seed = 1,
    o: { dirt?: number; much?: number } = {},
  ) {
    this.B = bone(seed, { much: 0.6, ...o });
  }

  /** ein Knorren */
  knob(c: V3, h: V3, m?: M3, g = this.g++, l = 0): void {
    this.p.orb(c, h, this.R, (t, w, up) => ((t.l += l), this.B(t, w, up)), { m, group: g });
  }

  /** Ein langer Knochen: in der Mitte schlank, vorn ein Grat, an den Enden je zwei Knorren. r in Einheiten */
  shaft(a: V3, b: V3, r: number, front: V3 = [0, 0, 1], o: { head?: boolean; l?: number } = {}): void {
    const { p, R, B } = this;
    const g = this.g++,
      q = Math.max(0.85, r * this.k),
      c = mix(a, b, 0.5);
    const skin: Skin = (t, w, up) => {
      const col = B(t, w, up);
      if (col !== undefined) return col;
      t.l += (o.l ?? 0) + (Math.abs(t.nx) < 0.26 && t.nz > 0 ? 0.12 : 0);
    };
    p.bar(a, c, q * 1.22, q * 0.84, R, skin, { front, group: g });
    p.bar(c, b, q * 0.84, q * 1.22, R, skin, { front, group: g });
    const m = along(a, b, front);
    for (const e of [a, b]) for (const s of pair) p.orb(add(e, turn(m, [s * q * 0.9, 0, 0])), [q * 1.18, q * 1.34, q * 1.4], R, skin, { m, group: g });
    // der Kopf des Schenkelknochens sitzt schräg auf seinem Hals
    if (o.head) p.orb(add(a, turn(m, [q * 1.9, -q * 0.6, 0])), [q * 1.5, q * 1.5, q * 1.5], R, skin, { m, group: g });
  }

  /** Der Schädel: o = Nacken, m = seine Achsen, s = Bildpunkte je Einheit (vom Kinn zum Scheitel sind es 15,8) */
  schaedel(m: M3, o: V3, s: number, k: Kopf = {}): void {
    const { p, R, B } = this;
    const g = (this.g += 12);
    const h = (x: number, y: number, z: number): V3 => at(m, o, [x * s, y * s, z * s]);
    const H = (x: number, y: number, z: number): V3 => [x * s, y * s, z * s];
    const f = { m, group: g };
    /** Stelle im Raum des Schädels */
    const dome =
      (cx: number, cy: number, cz: number, M?: M3): Skin =>
      (t, w, up) => {
        const v: V3 = M ? turn(M, [t.x, t.y, t.z]) : [t.x, t.y, t.z];
        const x = v[0] / s + cx,
          y = v[1] / s + cy,
          z = v[2] / s + cz;
        if (k.hole) {
          const d = Math.hypot(x - k.hole[0], y - k.hole[1], (z - k.hole[2]) * 0.8);
          const r = k.hole[3] * (1 + 0.24 * zig(Math.atan2(y - k.hole[1], x - k.hole[0]) * 1.9));
          if (d < r) return VOID;
          if (d < r + 0.5) t.l += 0.22;
        }
        const col = B(t, w, up);
        if (col !== undefined) return col;
        // Kranznaht und Pfeilnaht: gezackte Linien, erst ab einer gewissen Größe zu sehen
        if (s > 2.6 && y > 6.6) {
          if (Math.abs(z + 1.2 - 0.34 * zig(x * 1.9)) < 0.5 / s) return R[1];
          if (z < -1.2 && Math.abs(x - 0.3 * zig(z * 1.9)) < 0.5 / s) return R[1];
        }
        // Schläfe: eingefallen, mit einer Kante nach oben
        if (Math.abs(x) > 2.8 && z > -1 && z < 2.6 && y > 4.4 && y < 7.4) t.l = Math.min(t.l * 0.66, 0.44);
        else if (Math.abs(x) > 2.8 && z > -1.4 && z < 2.8 && y >= 7.4 && y < 8.1) t.l += 0.12;
      };
    // ---- Hirnschädel, Stirn, Gesicht
    p.orb(h(0, 7.1, -0.8), H(4.5, 3.8, 4.7), R, dome(0, 7.1, -0.8), f);
    const M = rot(0, -10, 0);
    p.orb(h(0, 7.9, 1.4), H(3.5, 2.2, 2.7), R, dome(0, 7.9, 1.4, M), { m: times(m, M), group: g });
    p.orb(h(0, 4.4, -0.8), H(2.8, 1.8, 2.8), R, (t) => void (t.l = Math.min(0.4, t.l * 0.7)), f);
    p.orb(h(0, 4, 1.5), H(2.7, 1.9, 2.6), R, B, f);
    p.slab(h(0, 3.4, 2.7), H(2.1, 0.9, 1.1), R, B, f);
    p.bar(h(0, 6.8, 3.7), h(0, 5, 4.2), 0.6 * s, 0.45 * s, R, (t) => void (t.l += 0.14), { front: m[2], group: g });
    if (!k.lose) p.orb(h(0, 0.9, 0.4), H(2.2, 2, 2.6), DARK, black, { m, group: g + 1 });
    // das Nasenloch ist ein umgedrehtes Herz
    for (const q of pair) p.orb(h(q * 0.46, 3.9, 3.8), H(0.56, 0.9, 0.5), DARK, black, { m, group: g + 2 });
    p.orb(h(0, 4.6, 3.95), H(0.5, 0.7, 0.4), DARK, black, { m, group: g + 2 });
    for (const q of pair) {
      p.orb(h(q * 1.95, 5.45, 2.3), H(1.72, 1.72, 1.8), DARK, black, { m, group: g + 2 });
      if (k.glow) {
        const [lo, hi] = k.glow;
        p.orb(h(q * 1.9, 5.3, 3.5), H(0.8, 0.8, 0.8), [lo, hi], (t) => (t.f > 0.86 ? hi : lo), { m, group: g + 3 });
      }
      p.path([h(q * 0.5, 7, 3.9), h(q * 2, 7.5, 3.6), h(q * 3.7, 7.1, 2)], [0.62 * s, 0.56 * s], R, (t, w, up) => ((t.l += 0.12), B(t, w, up)), { front: m[2], group: g, step: 2 });
      p.path([h(q * 3.7, 7.1, 1.9), h(q * 3.9, 5.6, 2), h(q * 3.3, 3.9, 2.5)], [0.46 * s, 0.6 * s], R, B, { front: m[2], group: g, step: 2 });
      p.orb(h(q * 2.7, 3.7, 2.6), H(1.4, 0.8, 1.2), R, (t, w, up) => ((t.l += 0.08), B(t, w, up)), f);
      p.path([h(q * 3.3, 3.9, 2.2), h(q * 4.4, 4.2, 0.4), h(q * 4.3, 4.7, -1.8)], [0.6 * s, 0.46 * s], R, (t) => void (t.l += 0.06), { front: m[2], group: g + 4, step: 2 });
    }
    this.zaehne(m, o, s, 2.05, 2.45, 0.7, 3.05, 1.05, g + 5, k.gaps ?? [1]);
    if (k.jaw !== undefined) this.kiefer(times(m, rot(0, 1 + 30 * k.jaw, 0)), h(0, 3.4, -0.5), s, k.gaps ?? []);
  }

  /** Zähne auf einem Bogen, je einer ein kleiner Quader. y = ihre Mitte, (rx, rz) = der Bogen um z0 */
  private zaehne(m: M3, o: V3, s: number, y: number, rx: number, z0: number, rz: number, tall: number, g: number, gaps: number[]): void {
    const n = s > 1.9 ? 10 : s > 1.2 ? 8 : 6;
    for (let i = 0; i < n; i++) {
      if (gaps.includes(i)) continue;
      const r = (((i + 0.5) / n - 0.5) * 196 * Math.PI) / 180;
      const t = tall * (0.84 + 0.16 * Math.cos(i * 2.7 + y));
      this.p.slab(at(m, o, [rx * Math.sin(r) * s, (y + (tall - t) * Math.sign(y)) * s, (z0 + rz * Math.cos(r)) * s]), [(3.3 / n) * s, t * 0.92 * s, 0.45 * s], this.R, (q) => {
        const top = this.R.length - 1;
        return this.R[q.nz < 0.4 || Math.abs(q.x) > (3.3 / n) * s - 0.55 ? top - 2 : q.y * Math.sign(y) > t * 0.5 * s ? top - 1 : top];
      }, { m: times(m, rot((r * 180) / Math.PI, 0, 0)), group: g + (i & 1) });
    }
  }

  /** Der Unterkiefer, an seinem Gelenk aufgehängt */
  kiefer(m: M3, o: V3, s: number, gaps: number[] = []): void {
    const { p, R, B } = this;
    const g = (this.g += 3);
    const h = (x: number, y: number, z: number): V3 => at(m, o, [x * s, y * s, z * s]);
    for (const q of pair) {
      p.path([h(q * 3.1, 0.4, -0.6), h(q * 2.9, -2.6, 0), h(q * 1.9, -4, 2.2), h(0, -4.4, 3.7)], [0.7 * s, 0.86 * s], R, B, { front: m[2], group: g, step: 3 });
      p.orb(h(q * 3.1, 0.3, -0.6), [0.8 * s, 0.9 * s, 0.8 * s], R, B, { m, group: g });
    }
    p.orb(h(0, -4.4, 3.5), [1.5 * s, 0.86 * s, 0.8 * s], R, (t) => (Math.abs(t.x) < 0.24 * s && t.y < 0.1 * s ? void (t.l -= 0.3) : void (t.l += 0.06)), { m, group: g });
    this.zaehne(m, o, s, -3, 2.2, 0.7, 2.95, 0.84, g + 1, gaps);
  }

  /** ein Wirbel: Körper, zwei Querfortsätze, hinten der Dorn; tall = so viel höher ist er, damit er an den nächsten reicht */
  wirbel(m: M3, c: V3, r = 1, tall = 1.2): void {
    const k = this.k * r,
      g = this.g++;
    this.p.orb(c, [1.9 * k, 1.05 * k * tall, 1.7 * k], this.R, (t, w, up) => ((t.l += t.y > 0 ? 0.08 : -0.12), this.B(t, w, up)), { m, group: g });
    for (const s of pair) this.p.bar(c, at(m, c, [s * 2.9 * k, 0.3 * k, -0.8 * k]), 0.75 * k, 0.55 * k, this.R, this.B, { front: m[2], group: g });
    this.p.bar(c, at(m, c, [0, -0.9 * k, -3.2 * k]), 0.9 * k, 0.55 * k, this.R, this.B, { front: m[0], group: g });
  }

  /** Wirbel an Wirbel von a nach b */
  saeule(m: M3, a: V3, b: V3, n: number, r = 1): void {
    for (let i = 0; i < n; i++) this.wirbel(m, mix(a, b, (i + 0.5) / n), r);
  }

  /** Brustkorb: man sieht hinein. gone = diese Rippen (0 oben .. 4 unten; + links, - rechts mit 10 dazu) sind gebrochen */
  korb(m: M3, o: V3, gone: number[] = []): void {
    const { p, R, B, k } = this;
    const v = (x: number, y: number, z: number): V3 => at(m, o, [x * k, y * k, z * k]);
    const g = (this.g += 6);
    for (let i = 0; i < 6; i++) this.wirbel(m, v(0, 3 + i * 2.7, -3.2 - (i > 0 && i < 4 ? 0.5 : 0)), 0.9);
    p.orb(v(0, 10.4, -1), [6 * k, 7.2 * k, 2.4 * k], DARK, (t) => {
      const x = Math.abs(t.x) / k,
        y = (t.y / k + 20) / 2.7;
      if (t.nz < 0.1 || x > 2.6) return VOID;
      const u = y - Math.floor(y);
      if (x < 1.4) return u < 0.3 ? VOID : R[t.x < 0.4 ? (u > 0.7 ? 3 : 2) : 1];
      return u > 0.4 && u < 0.8 ? R[1] : VOID;
    }, { m, group: g });
    RIBS.forEach(([y, w, f, b, x0], i) => {
      for (const s of pair) {
        const way = [
          v(s * x0, y - 0.5, x0 > 1 ? f * Math.sqrt(1 - (x0 / w) ** 2) + 0.3 : f), v(s * w * 0.62, y - 0.9, f * 0.84), v(s * w * 0.92, y - 0.9, f * 0.42), v(s * w, y - 0.2, -0.6),
          v(s * w * 0.8, y + 0.8, b * 0.76), v(s * w * 0.38, y + 1.6, b), v(s * 0.8, y + 1.9, b + 0.6),
        ];
        if (x0 > w * 0.55) way.splice(1, 1);
        const snap = gone.includes(s > 0 ? i : i + 10);
        if (snap) way.splice(0, way.length - 5 + (i & 1));
        p.path(way, (t) => (t < 0.06 && (snap || x0 > 2) ? 0.5 : 0.86 - 0.1 * t) * k, R, (t, q, up) => {
          // oben die Lichtkante, unten der Schatten: so bleibt jede Rippe für sich
          t.l = (up > 0.35 ? 0.86 : up > -0.4 ? 0.66 : 0.34) - (t.l < 0.3 ? 0.2 : 0);
          return B(t, q, up);
        }, { front: m[2], group: g + 1, step: 2 });
      }
    });
    // Brustbein, Schlüsselbeine, Schulterblätter
    p.path([v(0, 16.6, 3.5), v(0.1, 13.4, 4.8), v(0.2, 9, 5.3)], [1.35 * k, 0.8 * k], R, (t, w, up) => (zig(w[1] / k / 1.5) > 0.7 ? void (t.l -= 0.22) : B(t, w, up)), { front: m[2], group: g + 2, step: 2 });
    for (const s of pair) {
      p.path([v(s * 0.9, 17, 3.6), v(s * 4.6, 18.3, 3), v(s * 8.2, 18, 0)], [0.8 * k, 0.95 * k], R, B, { front: m[2], group: g + 3, step: 2 });
      p.orb(v(s * 5, 13.4, -4.9), [3.1 * k, 4.4 * k, 1 * k], R, (t, w, up) => {
        const x = (t.x / k) * s,
          y = t.y / k;
        if (Math.abs(y - 1.9 - x * 0.24) < 0.5) t.l += 0.2;
        else if (y > 0.4 && y < 1.5) t.l -= 0.2;
        return B(t, w, up);
      }, { m: times(m, rot(s * 16, 8, s * 14)), group: g + 4, clip: (x, y) => y > (Math.abs(x) - 2.4 * k) * 1.8 - 0.6 * k });
      p.bar(v(s * 3.2, 15.8, -5.2), v(s * 8.4, 17.6, -1), 0.9 * k, 1.1 * k, R, B, { front: m[2], group: g + 4 });
    }
  }

  /** Becken: zwei Schaufeln mit hellem Kamm, das Kreuzbein, unten zwei Ringe, durch die man hindurchsieht */
  becken(m: M3, o: V3): void {
    const { p, R, B, k } = this;
    const v = (x: number, y: number, z: number): V3 => at(m, o, [x * k, y * k, z * k]);
    const g = (this.g += 4);
    for (const s of pair) {
      p.orb(v(s * 3.3, 1.6, -0.6), [3.2 * k, 3.2 * k, 1.3 * k], R, (t, w, up) => {
        if (t.nz > 0 && Math.hypot(t.x / k + 0.2 * s, t.y / k - 0.2) < 1.7) t.l -= 0.24;
        return B(t, w, up);
      }, { m: times(m, rot(s * 26, -8, -s * 20)), group: g });
      p.path([v(s * 1.6, 3, -2.4), v(s * 4.6, 4, -0.9), v(s * 6, 2.6, 1), v(s * 5.6, 0.4, 1.7)], [0.86 * k, 0.86 * k], R, (t, w, up) => ((t.l += 0.1), B(t, w, up)), { front: m[2], group: g, step: 2 });
      p.path([v(s * 4.6, -0.8, 1.4), v(s * 0.7, -1.6, 2.7), v(s * 1.1, -3.6, 2), v(s * 3.4, -4.4, 0.4), v(s * 4.6, -1.4, 0)], [0.86 * k, 0.86 * k], R, B, { front: m[2], group: g, step: 2 });
    }
    p.orb(v(0, -0.4, -0.6), [3.4 * k, 2.8 * k, k], DARK, black, { m, group: g + 1 });
    p.orb(v(0, 0.8, -2.1), [2.2 * k, 3.2 * k, 1.3 * k], R, B, { m, group: g + 2 });
    p.bar(v(0, -1.8, -2.5), v(0, -4.4, -1.8), k, 0.6 * k, R, B, { front: m[0], group: g + 2 });
  }

  /** Hand am Ende des Unterarms: M = seine Achsen (y zeigt zu den Fingern), curl = wie krumm die Finger sind (0..1), wide = wie weit gespreizt */
  hand(M: M3, o: V3, s: number, curl = 0.7, wide = 1, long = 1): void {
    const { p, R, B, k } = this;
    const g = (this.g += 6);
    const v = (x: number, y: number, z: number): V3 => at(M, o, [x * k, y * k, z * k]);
    p.orb(v(0, 0.6, 0), [1.9 * k, 1.5 * k, 1.2 * k], R, B, { m: M, group: g });
    for (let i = 0; i < 4; i++) {
      const x = -1.8 + i * 1.2,
        L = [2.3, 2.7, 2.5, 1.9][s > 0 ? 3 - i : i] * long;
      const a = x * 0.26 * wide;
      const joint: V3[] = [v(x * 0.7, 1, 0.1)];
      let bend = 0;
      let c: V3 = [x * 0.7, 1, 0.1];
      for (let j = 0; j < 3; j++) {
        const l = j ? L * (0.9 - j * 0.12) : 2.1 * long;
        bend += j ? curl * 1.25 : curl * 0.3;
        c = [c[0] + Math.sin(a) * l, c[1] + Math.cos(a) * Math.cos(bend) * l, c[2] + Math.sin(bend) * l];
        joint.push(v(...c));
      }
      for (let j = 0; j < 3; j++) {
        p.bar(joint[j], joint[j + 1], (0.78 - j * 0.08) * k, (0.7 - j * 0.12) * k, R, (t, w, up) => (t.t > 0.84 || t.t < 0.1 ? void (t.l += 0.14) : B(t, w, up)), { front: M[2], group: g + 1 + ((i + j) & 1) });
        p.orb(joint[j + 1], [0.84 * k, 0.8 * k, 0.8 * k].map((q) => q * (1 - j * 0.12)) as V3, R, undefined, { m: M, group: g + 1 + ((i + j) & 1) });
      }
    }
    p.path([v(-1.6 * s, 0.4, 0.4), v(-2.8 * s * (0.6 + 0.4 * wide), 2, 1), v(-3 * s * (0.5 + 0.5 * wide), 3.8, 1.2 + 1.4 * curl)], [0.78 * k, 0.55 * k], R, B, { front: M[2], group: g + 4, step: 2 });
  }

  arm(sh: V3, el: V3, wrist: V3, s: number, front: V3, curl = 0.7, wide = 1): void {
    const { p, R, B, k } = this;
    this.knob(sh, [1.9 * k, 1.9 * k, 1.9 * k]);
    this.shaft(sh, el, 1, front);
    this.knob(el, [1.5 * k, 1.5 * k, 1.6 * k]);
    const M = armAxes(el, wrist, front);
    const g = (this.g += 3);
    for (const x of [-1.2, 1.2]) p.bar(at(M, el, [x * 0.8 * k, 0.4 * k, 0]), at(M, wrist, [x * 0.9 * k, -0.4 * k, 0]), 0.84 * k, 0.78 * k, R, B, { front, group: g + (x > 0 ? 1 : 0) });
    this.hand(M, wrist, s, curl, wide);
  }

  bein(j: V3, kn: V3, an: V3, T: M3, front: V3): void {
    const { p, R, B, k } = this;
    this.shaft(j, kn, 1.24, front);
    this.knob(at(along(j, kn, front), kn, [0, 0, 1.6 * k]), [1.7 * k, 1.9 * k, 1.2 * k], undefined, undefined, 0.06);
    this.shaft(kn, an, 1.08, front);
    const M = along(kn, an, front);
    p.bar(at(M, kn, [2.6 * k, 1.6 * k, -0.8 * k]), at(M, an, [2.2 * k, -1.2 * k, -0.4 * k]), 0.68 * k, 0.6 * k, R, (t, w, up) => ((t.l -= 0.14), B(t, w, up)), { front, group: this.g++ });
    const g = (this.g += 3);
    const v = (x: number, y: number, z: number): V3 => at(T, an, [x * k, y * k, z * k]);
    p.orb(v(0, -1.6, -1.1), [1.5 * k, 1.4 * k, 2 * k], R, B, { m: T, group: g });
    for (const x of [-1.8, -0.6, 0.6, 1.8]) {
      p.bar(v(x * 0.6, -1.1, 0.6), v(x * 1.1, -2.4, 4), 0.78 * k, 0.7 * k, R, B, { front: T[1], group: g + 1 });
      p.bar(v(x * 1.1, -2.4, 4), v(x * 1.35, -2.9, 6.6 - Math.abs(x) * 0.5), 0.72 * k, 0.5 * k, R, (t) => void (t.l += 0.06), { front: T[1], group: g + 2 });
    }
  }

  /**
   * Ein ganzes Gerippe in einer Haltung (figur.ts; alle Orte in Einheiten). head = Maßstab des Schädels gegenüber dem Leib;
   * curl und wide = die Finger; without = was fehlt
   */
  ganz(q: Part, o: Kopf & { head?: number; curl?: number; wide?: number; gone?: number[]; without?: ('kopf' | 'beinL' | 'beinR' | 'armL' | 'armR')[] } = {}): Bones {
    const k = this.k;
    const build: Build = { k, hip: [4.4 * k, -1.2 * k, 0], shoulder: [8.5 * k, 17.6 * k, -0.6 * k], left: [0, 0, 0], right: [0, 0, 0], knee: -999, hand: -999 };
    const S = bones(pose({ al: 0, ar: 0, hm: 0 }, q), build);
    const no = new Set(o.without ?? []);
    for (const l of S.legs) if (!no.has(l.left ? 'beinL' : 'beinR')) this.bein(l.j, l.k, l.a, l.T, l.front);
    this.becken(S.H, S.hip);
    const mid = at(S.H, S.hip, [0, 3.4 * k, -1.8 * k]);
    this.saeule(S.C, mid, at(S.C, S.waist, [0, 3.4 * k, -2.6 * k]), 2);
    this.korb(S.C, S.waist, o.gone);
    for (const a of S.arms) if (!no.has(a.left ? 'armL' : 'armR')) this.arm(a.sh, a.e, a.hand, a.s, turn(S.C, [0, 0, 1]), o.curl, o.wide);
    const s = k * (o.head ?? 1.3);
    if (!no.has('kopf')) {
      const top = add(S.neck, turn(S.C, [0, 2.6 * k, 1.2 * k]));
      this.saeule(S.C, at(S.C, S.waist, [0, 17 * k, -1.8 * k]), at(S.N, top, [0, 3 * s, -2 * s]), 3, 0.86);
      this.schaedel(S.N, top, s, o);
    }
    return S;
  }
}

/** Dürres Gewebe zwischen zwei Knochen: Sehnen, die trocken geworden sind */
export function sehne(p: Bildwerk, a: V3, b: V3, r: number, R: Col[], sag = 0): void {
  p.path([a, add(mix(a, b, 0.5), [0, -sag, 0.6]), b], (t) => r * (1 - 0.7 * Math.sin(Math.PI * t)), R, (t) => void (t.l += Math.abs(t.nx) < 0.3 ? 0.12 : -0.08), { step: 3 });
}

/** Zerschlissenes Tuch, das von einer Linie herabhängt: a..b oben, L lang; Falten längs, unten ausgefranst, mit Löchern */
export function lumpen(p: Bildwerk, a: V3, b: V3, L: number, R: Col[], seed: number, o: { flare?: number; belly?: number } = {}): void {
  const n = 5,
    flare = o.flare ?? 1.15;
  const c = mix(a, b, 0.5);
  const row = (e: V3, i: number): V3 => {
    const t = i / n;
    const q = add(c, mul(sub(e, c), 1 + (flare - 1) * t));
    return add(q, [Math.sin(seed + t * 3) * L * 0.05, -L * t, (o.belly ?? 3) * Math.sin(t * 2.6)]);
  };
  for (let i = 0; i < n; i++) p.cloth(row(a, i), row(a, i + 1), row(b, i), row(b, i + 1), R, {
    group: 5000 + seed,
    clip: (x, y) => {
      const t = (i + x) / n;
      const hem = 0.86 + 0.14 * zig(y * 5.3 + seed) + 0.1 * zig(y * 2.1 + seed * 2);
      const edge = 0.04 + 0.03 * zig(t * 9 + seed);
      if (t > hem || y < edge || y > 1 - edge) return false;
      return Math.hypot((t - 0.62) * 1.6, y - 0.36) > 0.09 && Math.hypot((t - 0.4) * 1.6, y - 0.74) > 0.06;
    },
    tex: (t) => void (t.l = 0.42 + 0.3 * Math.sin(t.y * 11 + seed + (i + t.x) * 0.5) - ((i + t.x) / n) * 0.16),
  });
}
export { norm };
