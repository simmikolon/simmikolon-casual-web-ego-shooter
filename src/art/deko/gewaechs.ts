// Gewächs der Kulisse: das Astwerk alter Bäume, Farn- und Palmwedel, Blütenkerzen, Moosbärte. Klosterhof, Klamm und Turm nehmen es von hier.
import { Pix, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { add, bark, Bildwerk, cloud, leaf, mix, mul, norm, TAU, type V3 } from './werkzeug';

export interface Astwerk {
  seed: number;
  R: Col[];
  moss?: Col[];
  /** bis hierhin (von der Mitte aus) reicht die Krone, so hoch wird sie */
  wide: number;
  high: number;
  /** Stamm: Länge bis zur ersten Gabel, Halbmesser, Neigung */
  trunk: number;
  r: number;
  lean?: number;
  depth?: number;
  /** so stark winden sich die Äste (1 = knorrig) */
  gnarl?: number;
  /** wie viele Äste am Stamm abgehen */
  fork?: number;
  /** Wurzeln: so weit greifen sie aus */
  root?: number;
  /** ein Astloch im Stamm: in dieser Höhe, so groß */
  hole?: { y: number; r: number; dark: Col };
}

/** Ein alter Baum ohne Laub: gewundener Stamm, Äste, die nach außen dünner und krummer werden, Stümpfe, Wurzeln. Gibt die Spitzen zurück. */
export function geaest(p: Bildwerk, o: Astwerk): V3[] {
  const rng = mulberry32(o.seed);
  const { R, moss, wide, high } = o;
  const gnarl = o.gnarl ?? 0.8,
    deep = o.depth ?? 5,
    k0 = o.r / 12.6;
  const tips: V3[] = [];
  let id = 1000;
  // am Rand des Bilds ist Schluss: Wer darauf zuwächst, bleibt kürzer und biegt sich sacht nach oben, oben zur Seite
  const steer = (at: V3, e: V3): V3 => {
    const x = Math.max(0, Math.abs(at[0]) / wide - 0.62),
      y = Math.max(0, at[1] / high - 0.74);
    const out = Math.sign(at[0]) === Math.sign(e[0]) ? 1 : 0;
    return norm([e[0] * (1 - out * x * 1.3) + Math.sign(e[0] || 1) * y * 0.9, e[1] * (1 - y * 1.8) + x * 0.5, e[2]]);
  };
  const room = (at: V3, e: V3): number => {
    const x = Math.abs(e[0]) < 0.05 ? 1e3 : (wide - Math.sign(e[0]) * at[0]) / Math.abs(e[0]),
      y = e[1] < 0.05 ? 1e3 : (high - Math.abs(at[0]) * 0.22 - at[1]) / e[1];
    return Math.max(3, Math.min(x, y));
  };
  const limb = (a: V3, d: V3, L: number, r: number, depth: number): void => {
    // jeder Ast knickt dreimal
    const kink = (e: V3, k: number): V3 => norm(add(e, [(rng() - 0.5) * k, (rng() - 0.4) * k, (rng() - 0.5) * k]));
    let e = steer(a, d);
    // (was nach diesem Ast noch kommt, braucht auch Platz)
    L = Math.min(L, Math.max(L * 0.3, room(a, e) / (1 + 0.42 * Math.min(3, depth))));
    const pts: V3[] = [a];
    for (const l of [0.4, 0.34, 0.34]) {
      pts.push(add(pts[pts.length - 1], mul(e, L * l)));
      e = steer(pts[pts.length - 1], kink(e, gnarl));
    }
    const b = pts[3];
    const r1 = Math.max(0.7, r * 0.66);
    const g = id++;
    const knots = [rng(), rng()];
    const line = p.path(pts, (t) => r + (r1 - r) * t + (r > 3 ? 0.04 * r * Math.sin(t * 9 + g) : 0), R, bark(o.seed + g, r, { moss, high: 30 * k0 + 4 }), { group: g, step: r > 2 ? 4 : 2 });
    if (depth === deep && o.hole) {
      const { y, r: q, dark } = o.hole;
      const k = line.reduce((best, c, i) => (Math.abs(c[1] - y) < Math.abs(line[best][1] - y) ? i : best), 0);
      astloch(p, add(line[k], [r * 0.12 * (o.seed & 1 ? -1 : 1), 0, (r + (r1 - r) * (k / line.length)) * 0.99]), q, R, dark);
    }
    // ein abgebrochener Aststumpf, innen hell
    if (r > 3 * k0 && r < 9 * k0 && knots[0] < 0.6) {
      const q = norm(add(d, [knots[1] < 0.5 ? -1.4 : 1.4, 0.2, 0.7]));
      const c = mix(pts[1], pts[2], 0.4);
      p.bar(c, add(c, mul(q, r * 1.6 + 3 * k0)), r * 0.5, r * 0.36, R, bark(o.seed + g + 1, r * 0.5), { group: id++ });
      p.orb(add(c, mul(q, r * 1.6 + 3.2 * k0)), [r * 0.4, r * 0.4, r * 0.4], R, (t) => void (t.l = 0.92), { group: id++ });
    }
    if (depth <= 1) tips.push(b);
    if (depth <= 0 || r < 1) return;
    const k = depth === deep ? (o.fork ?? 3) : depth > 3 ? 3 : 2;
    const turn0 = rng() * TAU;
    for (let i = 0; i < k; i++) {
      const w = (i - (k - 1) / 2) * (1.05 + rng() * 0.4) + (rng() - 0.5) * 0.4;
      const flat = Math.atan2(e[1], e[0]) + w;
      let q: V3 = [Math.cos(flat), Math.sin(flat), 0.5 * Math.sin(turn0 + i * 2.4)];
      // die Krone breitet sich aus, statt in den Himmel zu schießen – und hängt nicht herab
      if (q[1] < 0.08) q = [q[0], 0.08 + Math.abs(q[1]) * 0.35, q[2]];
      limb(b, norm(q), L * (0.66 + rng() * 0.16), r1 * (0.92 + rng() * 0.12), depth - 1);
    }
  };
  // ---- Wurzeln: sie greifen über den Boden, bevor sie hineinfahren
  const reach = (o.root ?? 1) * k0;
  for (const [x, z, r] of [[-34, 4, 6], [31, 6, 6.4], [-20, 14, 6.4], [17, 16, 6], [-3, 17, 5], [-26, -8, 5], [27, -8, 5]]) {
    p.path([[x * 0.16 * k0, 22 * k0, z * 0.2 * k0], [x * 0.42 * reach, 9 * k0, z * 0.6 * k0], [x * 0.75 * reach, (3.6 + rng() * 2) * k0, z * k0], [x * reach, -1.4, z * 1.2 * k0]], [(r + 2) * k0, 1.6 * k0], R, bark(o.seed + x, r * k0, { moss, high: 18 * k0 + 4 }), { group: id++ });
  }
  const lean = o.lean ?? (rng() - 0.5) * 0.24;
  limb([0, 4 * k0, 0], norm([lean, 1, 0]), o.trunk, o.r, deep);
  return tips;
}

/** Astloch: ein Wulst um das Dunkel */
export function astloch(p: Bildwerk, c: V3, r: number, R: Col[], dark: Col): void {
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU,
      b = ((i + 1) / 10) * TAU;
    p.bar(add(c, [Math.cos(a) * r, Math.sin(a) * r * 1.5, 0]), add(c, [Math.cos(b) * r, Math.sin(b) * r * 1.5, 0]), r * 0.38, r * 0.38, R, (t) => void (t.l += 0.06), { group: 900 });
  }
  p.orb(c, [r * 0.92, r * 1.4, r * 0.5], [dark, dark], () => dark, { group: 901 });
}

/**
 * Ein Wedel: eine Rippe, die sich unter ihrem Gewicht biegt, daran Fiedern in zwei Reihen. a = Richtung am Ansatz, sag = so weit dreht
 * sie sich bis zur Spitze (Bogenmaß), fold = Winkel der Fiedern zur Rippe, hang = so stark zieht es die Fiedern nach unten, k = Grundhelligkeit
 */
export function wedel(p: Pix, x: number, y: number, a: number, L: number, sag: number, o: { n: number; leaf: number; w: number; R: Col[]; k: number; fold?: number; stem?: Col[]; bare?: number; rip?: (i: number, side: number) => number; hang?: number }): void {
  const steps = Math.ceil(L);
  let cx = x,
    cy = y;
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      b = a + sag * t * t;
    pts.push([cx, cy, b]);
    cx += (Math.cos(b) * L) / steps;
    cy += (Math.sin(b) * L) / steps;
  }
  const bare = o.bare ?? 0.12;
  for (let i = o.n; i >= 0; i--) {
    const t = bare + (1 - bare) * (i / o.n);
    const [X, Y, b] = pts[Math.min(steps, Math.round(t * steps))];
    const shape = Math.sin(Math.PI * (0.14 + 0.8 * t)) ** 0.8;
    for (const s of [-1, 1]) {
      const rip = o.rip?.(i, s) ?? 1;
      if (rip <= 0) continue;
      const fold = (o.fold ?? 1.05) * (1 - 0.45 * t);
      const q = o.hang ? Math.atan2(Math.sin(b + s * fold) + o.hang, Math.cos(b + s * fold)) : b + s * fold;
      // was nach unten hängt, liegt im Schatten
      const dark = Math.sin(q) > 0.2 ? -0.7 : 0.35;
      leaf(p, X, Y, q, o.leaf * shape * rip, o.w, o.R, o.k + dark, { curl: s * 0.2 + 0.3 * Math.cos(q), shape: (u) => Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.88)) ** 0.7 });
    }
  }
  const S = o.stem ?? o.R;
  for (let i = 0; i < pts.length; i++) {
    const [X, Y] = pts[i];
    p.set(X, Y, S[Math.min(S.length - 1, Math.round(o.k + 1.3))]);
    if (i < steps * 0.55) p.set(X, Y + 1, S[Math.max(0, Math.round(o.k - 0.6))]);
  }
}

/** Seerosenblatt von oben: rund mit einem Schnitt in Richtung cut, Adern strahlen aus und gabeln sich, der Rand ist aufgebogen; dry = welke Stellen */
export function seeblatt(p: Pix, cx: number, cy: number, r: number, cut: number, k0: number, seed: number, R: Col[], dry?: Col[]): void {
  for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
    const dx = x + 0.5 - cx,
      dy = y + 0.5 - cy;
    const d = Math.hypot(dx, dy),
      a = Math.atan2(dy, dx) - cut;
    const w = Math.atan2(Math.sin(a), Math.cos(a));
    const edge = r * (0.95 + 0.05 * Math.sin(a * 7 + seed)) - (dry && cloud(x / 2.4, y / 2.4, seed) > 0.72 ? 1.4 : 0);
    if (d > edge || (Math.abs(w) < 0.24 && d > r * 0.12)) continue;
    const v = Math.abs((((w / TAU) * 13 + 40) % 1) - 0.5);
    let q = k0 + (cloud(x / 4, y / 4, seed + 1) > 0.6 ? 0.7 : 0);
    if (v < 0.07 + 0.3 / Math.max(3, d)) q += 1;
    else if (d > r * 0.55 && Math.abs(v - 0.28) < 0.05) q += 0.8;
    if (d > edge - 1.4) q = dx + dy < 0 ? 4 : 1;
    if (Math.abs(w) < 0.34 && d > r * 0.12) q -= 1;
    const brown = dry && cloud(x / 3, y / 3, seed + 2) > 0.8;
    p.set(x, y, brown ? dry[1 + (q > 2 ? 1 : 0)] : R[Math.max(0, Math.min(5, Math.round(q)))]);
  }
}

/** Seerosenblüte von oben: drei Kränze spitzer Blätter um ein gelbes Auge (s = 1: 22 Bildpunkte breit) */
export function seebluete(p: Pix, x: number, y: number, s: number, P: Col[], eye: Col, dust: Col): void {
  for (const [n, L, W, k, r] of [[9, 11, 3, 1, 0], [8, 8.6, 2.6, 2, 0.35], [6, 5.6, 2, 3, 0.1]]) for (let i = 0; i < n; i++) leaf(p, x, y, (i / n) * TAU + r, L * s, W * s, P, k, { rib: Math.max(0, k - 1) });
  p.disc(x, y, 2 * s, 2 * s, eye);
  for (let i = 0; i < 6; i++) p.set(x + Math.cos(i) * 1.8 * s, y + Math.sin(i) * 1.8 * s, dust);
}

/**
 * Ein Laubbausch: Blatt über Blatt auf einer Kugel, oben links im Licht, unten im Dunkeln. L, W = Größe eines Blatts, k = Grundhelligkeit,
 * dens = Blätter je Bildpunkt, hang = so stark hängen sie
 */
export function busch(p: Pix, cx: number, cy: number, r: number, R: Col[], seed: number, o: { L: number; W: number; k: number; dens?: number; flat?: number; hang?: number; bare?: boolean }): void {
  const rng = mulberry32(seed);
  const flat = o.flat ?? 0.9;
  if (!o.bare) for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    const dx = (x + 0.5 - cx) / r,
      dy = (y + 0.5 - cy) / (r * flat);
    if (Math.hypot(dx, dy) < 0.78 + 0.2 * cloud(x / 4, y / 4, 0, seed)) p.set(x, y, R[dy + dx * 0.4 > -0.1 ? 0 : 1]);
  }
  const n = Math.round(r * r * flat * (o.dens ?? 0.13));
  // von außen nach innen: was zum Betrachter zeigt, liegt obenauf
  for (let i = n; i > 0; i--) {
    const u = Math.sqrt(i / n) * 0.94,
      a = i * 2.39996 + rng() * 0.5;
    const nx = Math.cos(a) * u,
      ny = Math.sin(a) * u,
      nz = Math.sqrt(Math.max(0, 1 - u * u));
    const light = -nx * 0.42 - ny * 0.78 + nz * 0.34;
    // (es wächst durch seinen Ort hindurch, sonst bliebe die Mitte kahl)
    const a1 = Math.atan2(ny + (o.hang ?? 0.55), nx + (rng() - 0.5) * 0.9);
    leaf(p, cx + nx * r * 1.04 - Math.cos(a1) * o.L * 0.45, cy + ny * r * flat * 1.04 - Math.sin(a1) * o.L * 0.45, a1, o.L * (0.8 + rng() * 0.4), o.W, R, o.k + light * 1.9 + (rng() - 0.5) * 0.9, { curl: (rng() - 0.5) * 0.6 });
  }
}
