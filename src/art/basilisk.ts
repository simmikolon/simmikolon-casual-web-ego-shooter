// Der Basilisk: Wen er ansieht, der wird zu Stein. Das wussten die, die ihn gefangen haben, und sie haben ihm zwei eiserne Klappen über die Augen
// genietet und ein Halseisen umgelegt. Die Kette ist längst gerissen, und die Klappen hebt er inzwischen selbst: Gehen sie auf, wird es Zeit, hinter
// eine Mauer zu kommen. An seinem Schwanz rasseln die versteinerten Köpfe derer, die zu langsam waren.
//
// Er hat keine Glieder, also auch kein Skelett wie die anderen: Eine Haltung ist ein Weg (`way`), den sein Leib vom Schwanz bis zum Nacken nimmt,
// und wohin der Kopf sieht (`look`). `frame` macht daraus Wirbel mit Rücken und Bauch. Von hinten sieht einen sein Nackenschild an: Darauf ist ein
// zweites Augenpaar gezeichnet, und es glüht mit, wenn er starrt.
import { emi, ramp, type Col } from '../gfx/pix';
import { at, eight, Figur, pose, spray, TAU, toss, type Move, type MoveName, type Pose } from './figur';
import { add, cross, dot, len, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type V3 } from './puppe';

const SCALE = ramp('#120509', '#2a0810', '#4a0d17', '#70131e', '#981e24', '#bd352c', '#d9614a');
const SADDLE = ramp('#060408', '#0e080e', '#1a0f18', '#2a1a24', '#3e2932', '#5a3d42');
const EDGE = ramp('#2e1a10', '#5c3a1c', '#93682e', '#c49a4a', '#e6c97c', '#f8ecb8');
const BELLY = ramp('#2c1e1e', '#574038', '#8a6e58', '#b89c7c', '#dcc6a2', '#f4e8cc');
const BONE = ramp('#251c22', '#4c3f42', '#84766a', '#b6a78c', '#dccfae', '#f6efd8');
const IRON = ramp('#090a0e', '#171a21', '#2a2f39', '#434a55', '#646c76', '#8d959b', '#bcc3c5');
const RUST = ramp('#1a0c08', '#3a1a10', '#62301a', '#8c4a26', '#b56c3c');
export const STONE = ramp('#1a1b1d', '#303235', '#4c4e50', '#6c6e6d', '#8f908b', '#b3b3aa', '#d4d3c8');
const MEAT = ramp('#1e0408', '#460a12', '#7a141e', '#ac2a30', '#d45a52');
const GAZE0 = emi('#a8180c'),
  GAZE1 = emi('#ff4a1a'),
  GAZE2 = emi('#ffb24a'),
  GAZE3 = emi('#fff0c0');
const MAW = 0x0c0308;

/** Eine Haltung: der Weg des Leibs vom Schwanz zum Nacken (WAY Orte in gleichem Abstand), wohin der Kopf sieht (yaw, pitch, roll – im Raum der Figur) … */
export interface Worm extends Pose {
  way: V3[];
  look: V3;
  /** wie weit der Nackenschild gespreizt ist und die Klappen über den Augen offen stehen (0..1), wie weit die Zunge heraushängt */
  hood: number;
  lids: number;
  tongue: number;
  /** Drehung des Leibs um sich selbst (Grad): am Schwanz, in der Mitte, am Hals – 180 = der Bauch liegt oben */
  twist: V3;
  /** so weit ist er vom Kopf her schon Stein (0..1) */
  stone: number;
}
const WAY = 26,
  SEG = 54,
  /** Maßstab des Kopfs */
  HK = 1.3;

// ---------------------------------------------------------------- Der Leib

/** Weiche Kurve durch die Orte, in gleichen Schritten abgelaufen */
function trace(P: V3[], n: number): V3[] {
  const fine: V3[] = [],
    L: number[] = [0];
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[Math.max(0, i - 1)],
      b = P[i],
      c = P[i + 1],
      d = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < 8; k++) {
      const t = k / 8,
        t2 = t * t,
        t3 = t2 * t;
      fine.push([0, 1, 2].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t3)) as V3);
    }
  }
  fine.push(P[P.length - 1]);
  for (let i = 1; i < fine.length; i++) L.push(L[i - 1] + len(sub(fine[i], fine[i - 1])));
  const out: V3[] = [];
  let k = 0;
  for (let i = 0; i < n; i++) {
    const s = (i / (n - 1)) * L[L.length - 1];
    while (k < L.length - 2 && L[k + 1] < s) k++;
    out.push(mix(fine[k], fine[k + 1], (s - L[k]) / (L[k + 1] - L[k] || 1)));
  }
  return out;
}

const GIRTH: [number, number][] = [
  [0, 1.5],
  [0.08, 2.7],
  [0.24, 5.2],
  [0.42, 7.2],
  [0.6, 7.6],
  [0.76, 6.2],
  [0.88, 5],
  [1, 4.7],
];
/** so dick ist er dort (u = 0 am Schwanz, 1 am Nacken) */
function girth(u: number): number {
  let i = 0;
  while (i < GIRTH.length - 2 && GIRTH[i + 1][0] < u) i++;
  const [a, x] = GIRTH[i],
    [b, y] = GIRTH[i + 1];
  return x + (y - x) * Math.min(1, Math.max(0, (u - a) / (b - a)));
}

/** Ein Wirbel: Ort, Richtung zum Kopf, Rücken, linke Seite, Dicke, Anteil und Weg vom Schwanz her */
interface Rib {
  at: V3;
  T: V3;
  D: V3;
  X: V3;
  r: number;
  u: number;
  s: number;
}

const about = (v: V3, axis: V3, a: number): V3 => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return add(add(mul(v, c), mul(cross(axis, v), s)), mul(axis, dot(axis, v) * (1 - c)));
};
/** Der Wirbel, der so weit (Bildpunkte) unter dem Nacken liegt */
function below(B: Rib[], d: number): Rib {
  const s = Math.max(0, B[SEG].s - d);
  let i = SEG - 1;
  while (i > 0 && B[i].s > s) i--;
  const a = B[i],
    b = B[i + 1],
    k = Math.min(1, Math.max(0, (s - a.s) / (b.s - a.s || 1)));
  return { at: mix(a.at, b.at, k), T: norm(mix(a.T, b.T, k)), D: norm(mix(a.D, b.D, k)), X: norm(mix(a.X, b.X, k)), r: a.r + (b.r - a.r) * k, u: a.u + (b.u - a.u) * k, s };
}
const flat = (v: V3, T: V3): V3 => norm(sub(v, mul(T, dot(v, T))));

function frame(q: Worm, faces: boolean): Rib[] {
  const P = trace(q.way, SEG + 1).map((p, i): V3 => [p[0], Math.max(p[1], girth(i / SEG) * 0.96), p[2]]);
  const T = P.map((_, i) => norm(sub(P[Math.min(SEG, i + 1)], P[Math.max(0, i - 1)])));
  const D: V3[] = [];
  // der Rücken: wo er am Boden liegt, oben; von dort läuft er mit, ohne sich zu verdrehen
  const root = Math.round(SEG * 0.42);
  D[root] = flat([0, 1, 0], T[root]);
  for (let i = root + 1; i <= SEG; i++) D[i] = flat(D[i - 1], T[i]);
  for (let i = root - 1; i >= 0; i--) D[i] = flat(D[i + 1], T[i]);
  // zum Nacken hin dreht sich der Hals so, dass Kinn und Bauch auf derselben Seite sind
  let last = 0;
  if (faces) {
    const want = flat(mul(rot(...q.look)[2], -1), T[SEG]);
    last = Math.atan2(dot(cross(D[SEG], want), T[SEG]), dot(D[SEG], want));
  }
  const k = Math.PI / 180;
  let s = 0;
  return P.map((p, i) => {
    const u = i / SEG,
      h = Math.min(1, Math.max(0, (u - 0.58) / 0.34));
    const w = u < 0.5 ? q.twist[0] + (q.twist[1] - q.twist[0]) * u * 2 : q.twist[1] + (q.twist[2] - q.twist[1]) * (u * 2 - 1);
    const d = about(D[i], T[i], w * k + last * h * h * (3 - 2 * h));
    if (i) s += len(sub(p, P[i - 1]));
    return { at: p, T: T[i], D: d, X: cross(T[i], d), r: girth(u), u, s };
  });
}

/** Schuppen, Sattelflecken, Bauchschienen – und wo der Stein schon hinkommt, Stein */
const hide =
  (a: Rib, b: Rib, whole: number, stone: number) =>
  (s: Spot): Col | void => {
    const S = a.s + (b.s - a.s) * s.t,
      w = Math.atan2(s.nx, s.nz),
      v = Math.abs(w),
      R = a.r;
    const grey = stone > 0 && whole - S < stone * whole * (1.06 + 0.1 * Math.sin(w * 3 + S * 0.4));
    if (v > 2.02) {
      s.ramp = BELLY;
      const c = (S / 4.2) % 1;
      s.l += c < 0.26 ? -0.3 : c > 0.74 ? 0.08 : 0;
      if (v < 2.2) s.l -= 0.16;
    } else {
      const m = Math.abs(((S / 21) % 1) - 0.5) * 2,
        d = m + v / 1.62;
      if (d < 0.66) s.ramp = SADDLE;
      else if (d < 0.9) (s.ramp = EDGE), (s.l -= 0.08);
      else if (v > 1.5 && m > 0.72) (s.ramp = SADDLE), (s.l += 0.04);
      const row = Math.floor((w * R) / 3 + 40),
        c = (S / 3.6 + (row & 1) * 0.5) % 1;
      s.l += c < 0.3 ? -0.14 : c > 0.72 ? 0.07 : 0;
    }
    if (grey) {
      s.ramp = STONE;
      s.l = s.l * 0.86 + 0.1 - (noise(Math.floor(S * 0.5), Math.floor(w * R * 0.45) + 9) > 0.86 ? 0.3 : 0);
      // (kurz bevor er birst, laufen Risse durch den Stein)
      if (stone > 0.9 && Math.abs(Math.sin(S * 0.17 + 1.7 * Math.sin(w * 1.9 + S * 0.06))) < 0.09) return STONE[0];
    }
  };

function body(p: Puppet, q: Worm, B: Rib[], from = 0, to = SEG): void {
  const whole = B[SEG].s;
  for (let i = from; i < to; i++) p.limb(B[i].at, B[i + 1].at, B[i].r, B[i + 1].r, B[i].D, SCALE, { group: 1 + Math.floor(i / 7), tex: hide(B[i], B[i + 1], whole, q.stone) });
  // Stacheln den Rücken hinunter
  const stone = (b: Rib): boolean => q.stone > 0 && whole - b.s < q.stone * whole;
  for (let i = Math.max(from, 14); i < Math.min(to, SEG - 2); i += 3) {
    const b = B[i],
      h = 1.6 + 2.4 * Math.min(1, Math.max(0, (b.u - 0.25) * 2));
    const o = add(b.at, mul(b.D, b.r * 0.9));
    p.limb(o, add(o, add(mul(b.D, h), mul(b.T, -h * 0.75))), 1.15, 0.35, b.X, stone(b) ? STONE : BONE, { group: 1 + Math.floor(i / 7) });
  }
}

/** Die Rassel: drei versteinerte Köpfe, einer kleiner als der andere */
function rattle(p: Puppet, B: Rib[], shake: number): void {
  let o = B[0].at,
    T = mul(B[0].T, -1);
  T = norm(add(T, mul(B[0].X, shake * 0.5)));
  const M: M3 = [B[0].X, T, cross(B[0].X, T)];
  for (let i = 0; i < 3; i++) {
    const r = 4 - i * 0.6;
    const c = add(o, mul(T, r * 0.9));
    p.ball(M, c, [0, 0, 0], [r, r * 1.08, r], STONE, {
      group: 40 + (i & 1),
      tex: (s): Col | void => {
        const a = Math.atan2(s.x, s.z),
          k = Math.abs((((a / (TAU / 2)) % 1) + 1) % 1 - 0.5) * 2;
        // (jeder schaut nach zwei Seiten)
        if (Math.hypot((k - 0.42) * 2.6, s.y / r + 0.12) < 0.42) return STONE[0];
        if (k < 0.4 && s.y / r > 0.45 && s.y / r < 0.72) return STONE[0];
        s.l += 0.06;
      },
    });
    o = add(c, mul(T, r * 0.8));
  }
}

// ---------------------------------------------------------------- Nackenschild, Halseisen

function shield(p: Puppet, q: Worm, B: Rib[]): void {
  const n = 8,
    wide = [0.04, 0.3, 0.62, 0.9, 1, 0.94, 0.7, 0.34],
    ribs = wide.map((_, j) => below(B, (31 + 4 * q.hood) * (1 - j / (n - 1)) - 1));
  const lit = q.fire >= 1 && q.off === 0;
  for (const s of [1, -1] as const) {
    const row = (j: number, k: number): V3 => {
      const b = ribs[j];
      const w = b.r * 0.72 + (2 + 17 * q.hood) * wide[j] * k;
      // (die Ränder wölben sich nach vorn, um den Kopf herum)
      return add(b.at, add(mul(b.X, s * w), mul(b.D, b.r * 0.35 * (1 - k) - 5 * q.hood * wide[j] * k * k)));
    };
    for (let j = 0; j + 1 < n; j++) for (let k = 0; k < 3; k++) {
      p.cloth(row(j, k / 3), row(j, (k + 1) / 3), row(j + 1, k / 3), row(j + 1, (k + 1) / 3), SCALE, {
        group: 46,
        clip: q.worn > 0 && s > 0 ? (x, y) => Math.hypot((j + y - 4.2) * 1.2, k + x - 3.1) > 1.25 && !(k + x > 1.6 && Math.abs(j + y - 2.1) < 0.3) : undefined,
        tex: (o): Col | void => {
          const J = j + o.y,
            W = (k + o.x) / 3,
            back = o.z * s > 0;
          if (q.stone > 0.12 + 0.1 * (1 - J / n)) (o.ramp = STONE), (o.l += 0.05);
          else if (!back) o.ramp = BELLY;
          o.l += back ? -0.02 : 0.02 + 0.08 * W;
          if (W > 0.88) o.l += 0.16;
          if (!back) {
            // Rippen unter der Haut; starrt er, scheint das zweite Augenpaar von hinten durch
            const glow = Math.hypot((J - 3.9) * 0.6, (W - 0.56) * 2.2);
            if (lit && q.fire >= 1 && glow < (q.fire > 1 ? 1.15 : 0.8) && (J * 1.6) % 1 >= 0.3) return glow < 0.55 && q.fire > 1 ? GAZE1 : GAZE0;
            if ((J * 1.6) % 1 < 0.3) o.l -= 0.24;
            if (W > 0.8 && q.stone < 0.1) o.ramp = SCALE;
            return;
          }
          // das falsche Augenpaar
          const d = Math.hypot((J - 3.9) * 0.6, (W - 0.52) * 2.5);
          if (d < 0.34) return lit ? GAZE2 : SADDLE[0];
          if (d < 0.78) return lit ? GAZE1 : void ((o.ramp = q.stone > 0.2 ? STONE : EDGE), (o.l += 0.14));
          if (d < 1.02) return lit ? GAZE0 : SADDLE[1];
        },
      });
    }
  }
}

/** Glieder einer Kette, die vom Halseisen hängen */
function collar(p: Puppet, q: Worm, B: Rib[]): void {
  const b = below(B, 42),
    c = below(B, 37.5);
  p.limb(b.at, c.at, b.r + 1.5, c.r + 1.5, b.D, IRON, {
    group: 60,
    tex: (s) => {
      const a = Math.atan2(s.nx, s.nz);
      if (s.t < 0.14 || s.t > 0.86) s.l -= 0.16;
      else if (Math.floor(a * 2.2 + 30) % 2 === 0 && Math.abs(s.t - 0.5) < 0.2) s.l += 0.24;
      if (noise(Math.floor(a * 3), Math.floor(s.t * 4) + 3) > 0.62) s.ramp = RUST;
    },
  });
  let o = add(b.at, mul(b.D, -(b.r + 1.8)));
  const pull = add([0, -1, 0] as V3, q.wind);
  for (let i = 0; i < 5; i++) {
    const w = 0.35 * Math.sin(q.wave * TAU - i * 0.8);
    let e = add(o, mul(norm(add(pull, add(mul(b.X, w), mul(b.D, -0.25 + 0.1 * i)))), 3.3));
    if (e[1] < 1) e = [e[0] + (e[0] < o[0] ? -1.5 : 1.5), 1, e[2]];
    const thin = i & 1;
    p.limb(o, e, thin ? 0.7 : 1.5, thin ? 0.7 : 1.5, b.X, IRON, { group: 61 + thin, tex: (s) => void (s.l += thin ? -0.1 : s.nx < 0 ? 0.2 : 0) });
    o = e;
  }
}

// ---------------------------------------------------------------- Der Kopf

/** o = der Nacken, M = wohin er sieht */
function head(p: Puppet, q: Worm, M: M3, o: V3): V3 {
  const lit = q.off === 0,
    bare = q.worn > 0;
  const stone = q.stone > 0.04;
  const skin = stone ? STONE : SCALE;
  const h = (x: number, y: number, z: number): V3 => at(M, o, [x, y, z]);
  const scales = (s: Spot): void => {
    const c = (s.z / 3 + (Math.floor(s.x / 2.6 + 40) & 1) * 0.5 + 40) % 1;
    s.l += c < 0.3 ? -0.12 : c > 0.75 ? 0.07 : 0;
  };
  // Schädel, Schnauze, Wangen
  p.ball(M, o, [0, 1.8, 3.6], [6.6, 4.9, 7.4], skin, { group: 70, tex: (s) => (scales(s), void (!stone && Math.abs(s.x) < 1.6 && s.y > 0 && (s.ramp = SADDLE))) });
  for (const s of [1, -1]) p.ball(M, o, [s * 4.9, -0.2, 2.6], [3.4, 3.2, 5], skin, { group: 70, tex: scales });
  p.ball(times(M, rot(0, 8, 0)), o, [0, 1.1, 11.2], [5, 2.7, 6.8], skin, {
    group: 70,
    clip: (_x, y) => y > -1.9,
    tex: (s): Col | void => {
      const X = Math.abs(s.x);
      if (s.z > 3 && s.y > 0.1 && s.y < 1.5 && Math.abs(X - 2.1) < 0.55) return stone ? STONE[0] : SADDLE[0];
      if (s.y < -1.1) return stone ? STONE[1] : MEAT[1];
      if (!stone && s.y < -0.2) (s.ramp = BELLY), (s.l += Math.floor(X * 0.8 + s.z * 0.5 + 20) % 2 ? -0.16 : -0.02);
      else if (!stone && X < 1.5) s.ramp = SADDLE;
      scales(s);
    },
  });
  // der Unterkiefer hängt am Schädel und klappt nach unten weg
  const J = times(M, rot(0, 4 + 52 * q.slide, 0)),
    jo = h(0, -1.4, 1.2);
  p.ball(J, jo, [0, -1.1, 7.4], [4.7, 1.9, 8.8], stone ? STONE : BELLY, { group: 72, clip: (_x, y) => y < 0.9, tex: (s): Col | void => {
    if (s.y > 0.4) return stone ? STONE[1] : MEAT[1];
    // (am Kinn Schuppen in Reihen, an den Seiten rot)
    if (Math.abs(s.x) > 2.7 && !stone) (s.ramp = SCALE), (s.l += 0.05);
    else s.l -= Math.abs(s.x) < 0.5 || ((s.z + 20) / 2.4) % 1 < 0.3 ? 0.2 : 0.02;
  } });
  if (q.slide > 0.12) {
    // der Mundboden, und zum Rachen hin glüht es
    p.ball(J, jo, [0, 0.5, 7], [4.1, 0.7, 7.8], stone ? STONE : MEAT, {
      group: 72,
      tex: (s): Col | void => {
        if (q.fire >= 2 && lit) return s.z < -2.5 ? GAZE1 : s.z < 2.5 ? GAZE0 : void (s.l -= 0.05);
        s.l += Math.abs(s.x) < 0.8 ? -0.2 : -0.04;
      },
    });
    // der Rachen
    p.ball(M, o, [0, -1.8, 5.6], [4, 2.4 + 3 * q.slide, 5.4], stone ? STONE : MEAT, {
      group: 73,
      tex: (s): Col | void => {
        const d = Math.hypot(s.x / 3, s.y / (2 + 2.4 * q.slide));
        if (q.fire >= 2 && lit) return d < 0.5 ? GAZE2 : GAZE1;
        return d < 0.75 ? MAW : void (s.l -= 0.1);
      },
    });
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) p.limb(at(J, jo, [s * (3.6 - i * 0.7), 0.2, 9 + i * 2.6]), at(J, jo, [s * (3.4 - i * 0.7), 2.4, 9.4 + i * 2.6]), 0.7, 0.3, M[0], BONE, { group: 74 });
  }
  // Giftzähne
  for (const s of [1, -1]) {
    const out = Math.min(1, 0.35 + q.slide * 1.6);
    p.limb(h(s * 3.2, -0.2, 15), h(s * 3.5, -0.4 - 3.6 * out, 15.8), 1.15, 1, M[2], stone ? STONE : BONE, { group: 75, tex: (t) => void (t.l += 0.06) });
    p.limb(h(s * 3.5, -0.4 - 3.6 * out, 15.8), h(s * 3.3, -0.4 - 7.4 * out, 14.8), 1, 0.35, M[2], stone ? STONE : BONE, { group: 75, tex: (t) => void (t.l += 0.14) });
  }
  if (q.tongue > 0.05 && !stone) {
    const a = h(0, -1.2, 14),
      b = h(0, -1.6 - 1.4 * Math.sin(q.wave * TAU), 14 + 6 * q.tongue);
    p.limb(a, b, 0.8, 0.7, M[1], MEAT, { group: 76, tex: (s) => void (s.l += 0.1) });
    for (const s of [1, -1]) p.limb(b, h(s * 2.2, -1 - 3 * Math.sin(q.wave * TAU + 0.6), 14 + 10 * q.tongue), 0.65, 0.4, M[1], MEAT, { group: 76, tex: (t) => void (t.l += 0.16) });
  }
  // die Krone aus Knochen
  const horns: [number, number, number, number, number][] = [
    [-5.6, 3.4, 0.4, 6.6, -40],
    [-3.8, 5, -0.4, 8.6, -24],
    [0, 5.8, -1, 10, 0],
    [3.8, 5, -0.4, 8.6, 24],
    [5.6, 3.4, 0.4, 6.6, 40],
    [-2, 5.8, 3.6, 4.4, -12],
    [2, 5.8, 3.6, 4.4, 12],
  ];
  horns.forEach(([x, y, z, l, lean], i) => {
    const snap = bare && (i === 3 || i === 0);
    const L = snap ? l * 0.36 : l,
      a = (lean * Math.PI) / 180;
    const up: V3 = [Math.sin(a), Math.cos(a), -0.62];
    const e = h(x + up[0] * L * 0.55, y + up[1] * L * 0.55, z + up[2] * L * 0.55),
      f = h(x + up[0] * L, y + up[1] * L * 1.02, z + up[2] * L * 0.55);
    p.limb(h(x, y - 1, z), e, 1.9, 1.35, M[2], stone ? STONE : BONE, { group: 78 + (i & 1), tex: (s) => void (s.l += Math.floor(s.t * 4) % 2 ? -0.08 : 0.04) });
    p.limb(e, f, 1.35, snap ? 1.2 : 0.35, M[2], stone ? STONE : BONE, { group: 78 + (i & 1), tex: (s) => (snap && s.t > 0.8 ? BONE[1] : void (s.l += 0.06)) });
  });
  // Augen, Brauen, Klappen
  for (const s of [1, -1]) {
    const E = h(s * 4.5, 2.9, 9.2);
    const open = bare ? 1 : q.lids;
    const hot = lit ? (q.fire >= 2 ? 2 : open > 0.3 ? 1 : 0) : -1;
    p.ball(M, E, [0, 0, 0], [2.3 + 0.35 * Math.max(0, hot), 2.3 + 0.35 * Math.max(0, hot), 2.3], EDGE, {
      group: 84,
      clip: (_x, _y, z) => z > -0.4,
      tex: (t): Col | void => {
        if (stone && !lit) return Math.hypot(t.x, t.y) < 1 ? STONE[1] : STONE[4];
        if (hot < 0) return Math.hypot(t.x - s * 0.4, t.y) < 1.1 ? SADDLE[0] : EDGE[2];
        const d = Math.hypot(t.x - s * 0.5, t.y * 0.9);
        if (hot === 2) return d < 1.2 ? GAZE3 : d < 2 ? GAZE2 : GAZE1;
        if (Math.abs(t.x - s * 0.5) < 0.55) return SADDLE[0];
        return hot ? GAZE2 : GAZE1;
      },
    });
    p.limb(h(s * 2.4, 5.4, 11.6), h(s * 6.6, 5, 5.4), 1.3, 1.6, M[1], skin, { group: 70, tex: (t) => void (t.l -= 0.06) });
    if (bare) {
      // wo das Eisen saß, ist die Haut fort
      p.wounds.push({ at: h(s * 5.6, 5.4, 7.6), r: 2.4 });
      continue;
    }
    // die Klappe: am Brauenbogen angeschlagen, sie schwingt nach oben auf
    const L = times(M, times(rot(s * 24, 0, 0), rot(0, -118 * open, 0)));
    const hinge = h(s * 4.7, 5.4, 10.4);
    p.box(L, hinge, [0, -2.7, 0.7], [3.1, 2.9, 0.75], IRON, {
      group: 86,
      clip: (x, y) => !(y < -1.6 && Math.abs(x) > 2.3),
      tex: (t): Col | void => {
        const X = Math.abs(t.x);
        if (lit && open < 0.25 && Math.abs(t.y + 0.4) < 0.55 && X < 1.9) return GAZE1;
        if (X > 2.2 && Math.abs(t.y) > 1.6) t.l += 0.3;
        else if (X > 2.5 || t.y < -2.2) t.l += 0.12;
        else if (noise(Math.floor(t.x + 9), Math.floor(t.y + 9) + (s > 0 ? 4 : 0)) > 0.6) t.ramp = RUST;
      },
    });
    p.limb(h(s * 2.2, 5.9, 11.4), h(s * 7, 5.5, 8.4), 1, 1, M[1], IRON, { group: 87, tex: (t) => void (t.l += Math.floor(t.t * 5) % 2 ? 0.16 : -0.1) });
  }
  if (!bare) {
    // das Band, das die Klappen hält, rund um den Schädel
    p.ball(M, o, [0, 1.6, 4.4], [7.4, 5.7, 7.6], IRON, {
      group: 88,
      clip: (_x, y, z) => Math.abs(z) < 1.25 && y > -4.4,
      tex: (t) => {
        const a = Math.atan2(t.x, t.y);
        if (Math.floor(a * 2.4 + 30) % 2 === 0 && Math.abs(t.z) < 0.7) t.l += 0.22;
        else if (noise(Math.floor(a * 4), 7) > 0.55) t.ramp = RUST;
      },
    });
  }
  return h(0, 3, 13);
}

// ---------------------------------------------------------------- Zusammen

/** Der Kopf am Nacken. Er ist in kleineren Schritten entworfen und wird um den Nacken herum vergrößert. */
function crown(p: Puppet, q: Worm, M: M3, nape: V3): V3 {
  const skull = new Puppet();
  const m = head(skull, q, M, nape);
  const f = (o: V3): V3 => add(nape, mul(sub(o, nape), HK));
  p.adopt(skull, (o) => ({ at: f(o), k: HK }));
  return f(m);
}

function dress(pq: Pose): Puppet {
  const q = pq as Worm;
  const p = new Puppet();
  p.blood = MEAT;
  if (q.solo === 1) return irons(p, q);
  if (q.solo === 3 || (q.solo === 4 && q.shells > 0)) return pieces(p, q);
  const off = q.solo === 2;
  const B = frame(q, !off);
  body(p, q, B);
  rattle(p, B, Math.sin(q.wave * TAU * 2) * (q.off ? 0 : q.hood > 0.4 ? 1 : 0.3));
  shield(p, q, B);
  collar(p, q, B);
  const M = rot(...q.look),
    nape = add(B[SEG].at, mul(B[SEG].T, 1.4));
  if (off) {
    stump(p, B[SEG], MEAT);
    lopped(p, q, nape);
    p.muzzle = nape;
  } else p.muzzle = crown(p, q, M, nape);
  const c = below(B, 26);
  if (q.hurt) p.wounds.push({ at: add(c.at, mul(c.D, -c.r)), r: q.hurt });
  if (q.spray) spray(p, M, add(c.at, mul(c.D, -c.r - 1)), q.spray);
  return p;
}

/** Die Schnittfläche: Fleisch (oder Stein), in der Mitte die Wirbelsäule */
function stump(p: Puppet, b: Rib, ramp: Col[], way = 1): void {
  const T = mul(b.T, way);
  p.limb(b.at, add(b.at, mul(T, b.r * 0.75)), b.r * 0.96, b.r * 0.72, b.D, ramp, { group: 95, tex: (s) => void (s.l += noise(Math.floor(s.x * 0.9 + 9), Math.floor(s.z * 0.9 + 9)) > 0.55 ? 0.12 : -0.12) });
  p.limb(add(b.at, mul(T, b.r * 0.6)), add(b.at, mul(T, b.r * 1.35)), b.r * 0.34, b.r * 0.26, b.D, ramp === MEAT ? BONE : STONE, { group: 96 });
  if (ramp === MEAT) for (let i = 0; i < 4; i++) {
    // (Rippen stehen heraus)
    const a = i * 1.57 + 0.6,
      e = add(mul(b.X, Math.sin(a)), mul(b.D, Math.cos(a)));
    const from = add(b.at, mul(e, b.r * 0.62));
    p.limb(from, add(from, add(mul(T, b.r * 0.95), mul(e, b.r * 0.22))), 0.75, 0.35, b.D, BONE, { group: 96 });
  }
}

/** Der abgeschlagene Kopf fliegt davon, und aus dem Hals schießt es noch eine Weile */
function lopped(p: Puppet, q: Worm, nape: V3): void {
  const T = q.shells;
  const f = toss([0, 58, 6], [4.6, 6.6, 2.4], 7, T * 1.1);
  const M = rot(-30 + 200 * f.k, 330 * f.k, f.k * 74);
  crown(p, { ...q, slide: 0.55, tongue: f.k, fire: 0, lids: 0.35, off: 1, worn: q.worn, stone: 0 }, M, add(f.at, turn(M, [0, 0, -7])));
  for (let i = 0; i < 16 && T < 8; i++) {
    const u = (i / 16 + T * 0.37) % 1,
      a = i * 2.399;
    p.drops.push({ at: add(nape, [Math.cos(a) * 7 * u, 12 * u - 17 * u * u, Math.sin(a) * 7 * u]), size: u < 0.4 ? 2 : 1 });
  }
}

/** Das Eisen ist ab: Band und Klappen fliegen davon und bleiben liegen */
function irons(p: Puppet, q: Worm): Puppet {
  // (im letzten Bild muss alles liegen: von da an steht es still)
  const T = q.shells * 1.2;
  for (const s of [1, -1]) {
    const f = toss([s * 6, 62, 14], [s * 2, 5.6 + s, 1.4], 0.8, T);
    const M = rot(s * 40 + 200 * f.k, 90 + 360 * (1 - f.k) * s, 0);
    p.box(M, f.at, [0, 0, 0], [4, 3.8, 0.9], IRON, {
      group: 10 + s,
      clip: (x, y) => !(y < -2.2 && Math.abs(x) > 3),
      tex: (t) => void (Math.abs(t.x) > 3 || Math.abs(t.y) > 2.9 ? (t.l += 0.16) : noise(Math.floor(t.x + 9), Math.floor(t.y + 9)) > 0.55 ? (t.ramp = RUST) : 0),
    });
  }
  const f = toss([0, 66, 6], [-1, 6.4, -1], 1, T);
  const M = rot(30 + 120 * f.k, 90 + 300 * (1 - f.k), 0);
  // (das Band, an einer Stelle aufgeplatzt)
  for (let i = 0; i < 11; i++) {
    const a = 0.5 + (i / 11) * (TAU - 1),
      b = 0.5 + ((i + 1) / 11) * (TAU - 1);
    p.limb(at(M, f.at, [Math.sin(a) * 9, Math.cos(a) * 7.4, 0]), at(M, f.at, [Math.sin(b) * 9, Math.cos(b) * 7.4, 0]), 1.25, 1.25, M[2], IRON, { group: 20, tex: (t) => void (i % 3 === 0 ? (t.ramp = RUST) : (t.l += i & 1 ? 0.14 : -0.04)) });
  }
  p.muzzle = f.at;
  return p;
}

/** In Stücken: gesprengt (solo 3) – oder erst zu Stein geworden und dann geborsten (solo 4). shells = seit so vielen Bildern */
function pieces(p: Puppet, q: Worm): Puppet {
  const stone = q.solo === 4,
    T = q.shells;
  const B = frame(q, true);
  const cuts = stone ? [0, 9, 17, 25, 32, 39, 46, SEG] : [0, 7, 13, 19, 25, 31, 36, 41, 46, 50, SEG];
  p.muzzle = B[SEG].at;
  const whole = { ...q, stone: stone ? 2 : 0, off: 1 };
  for (let c = 0; c + 1 < cuts.length; c++) {
    const i0 = cuts[c],
      i1 = cuts[c + 1],
      mid = B[(i0 + i1) >> 1].at,
      r = girth((i0 + i1) / 2 / SEG),
      way = c & 1 ? 1 : -1;
    // (der Stein fällt, wo er steht, und was schon unten lag, bleibt liegen; die Ladung wirft alles auseinander, nur nicht weit)
    const a = c * 2.399 + 0.4,
      high = c > 4 ? 1 : c > 3 ? 0.5 : 0;
    const f = toss(mid, stone ? [0, 0.4 * high, 0] : [0, 3.2 + 4.4 * noise(c, 3), 0], r, Math.max(0, stone ? (T - 0.5 * noise(c, 8)) * 1.15 : T * 1.15));
    const far = stone ? 9 * high * f.k : (14 + 34 * ((c * 0.618) % 1)) * (1 - Math.exp(-0.42 * T));
    const go: V3 = add(f.at, [Math.cos(a) * far * (stone ? 1 : 1.25), 0, Math.sin(a) * far * (stone ? 1 : 0.7)]);
    const R = stone ? rot(40 * high * f.k * way, 78 * high * f.k, 24 * f.k * high) : rot((60 + 150 * noise(c, 6)) * f.k * way, 0, (360 * way + 36 * ((c * 5) % 7) - 108) * (1 - (1 - f.k) * (1 - f.k)));
    // (liegt es, dann flach – ein paar Stücke lehnen auf den anderen)
    const lie = stone ? 0.85 * high : c % 3 === 1 ? 0.35 : 0.85;
    const part = B.map((b): Rib => {
      const d = turn(R, sub(b.at, mid));
      const y = go[1] + d[1] * (1 - lie * f.k);
      return { ...b, at: [go[0] + d[0], Math.max(b.r * 0.9, y), go[2] + d[2]], T: turn(R, b.T), D: turn(R, b.D), X: turn(R, b.X) };
    });
    body(p, whole, part, i0, i1);
    const raw = stone ? STONE : MEAT;
    if (i0) stump(p, part[i0], raw, -1);
    if (i1 < SEG) stump(p, part[i1], raw);
    else {
      const nape = add(part[SEG].at, mul(part[SEG].T, 1.4));
      const N = times(R, rot(...q.look));
      crown(p, { ...whole, fire: 0, tongue: 0, slide: stone ? q.slide : 0.5 }, stone ? times(rot(0, 50 * f.k, 40 * f.k), N) : N, [nape[0], Math.max(8, nape[1]), nape[2]]);
      // (der Schild bleibt am Nacken – die Ladung hat ihn zerrissen)
      shield(p, { ...whole, hood: stone ? q.hood : 0.8, worn: stone ? 0 : 1 }, part);
    }
    if (i0 <= SEG - 11 && i1 > SEG - 11) collar(p, whole, part);
    if (!c) rattle(p, part, 0);
  }
  if (!stone) for (let i = 0; i < 9; i++) {
    // Rippen und Fleischfetzen liegen dazwischen
    const a = i * 2.399 + 1,
      far = (18 + 30 * noise(i, 21)) * (1 - Math.exp(-0.5 * T));
    const f = toss([0, 22, 0], [0, 3 + 5 * noise(i, 22), 0], 1.2, T * 1.1),
      o: V3 = [Math.cos(a) * far * 1.2, f.at[1], Math.sin(a) * far * 0.8],
      M = rot(i * 77 + 200 * f.k, (1 - f.k) * 300, 0);
    if (i % 3) p.limb(at(M, o, [0, 0, -4]), at(M, o, [2, 0.6, 4]), 1, 0.45, M[1], BONE, { group: 98 });
    else p.ball(M, o, [0, 0, 0], [3.4, 1.6, 2.4], MEAT, { group: 97, tex: (s) => void (s.l += noise(Math.floor(s.x + 9), Math.floor(s.z + 9)) > 0.5 ? 0.16 : -0.08) });
  }
  if (T < 8) for (let i = 0; i < 26; i++) {
    const a = i * 2.399,
      far = (stone ? 6 : 10) + (stone ? 3 : 9) * T * (0.4 + noise(i, 3));
    p.drops.push({ at: [Math.cos(a) * far * 0.7, Math.max(1, 26 + 24 * noise(i, 4) + (stone ? 0 : 5 * T) - 1.6 * T * T), Math.sin(a) * far * 0.5], size: noise(i, 9) > 0.3 + T * 0.08 ? 2 : 1 });
  }
  if (stone) p.blood = STONE.slice(1);
  return p;
}

// ---------------------------------------------------------------- Haltungen

const worm = (...o: Partial<Worm>[]): Worm => Object.assign({}, pose(), { way: [] as V3[], look: [0, 4, 0] as V3, hood: 0.25, lids: 0, tongue: 0, twist: [0, 0, 0] as V3, stone: 0, wind: [0, 0, 0] as V3 }, ...o);

/** Wo der Schwanz aus den Windungen kommt und wohin er zeigt */
const RATTLE: V3[] = [[27, 25, -3], [27, 14, -2]];
/** Der zusammengerollte Leib: vom Schwanz, der mit der Rassel in die Höhe steht, eineinviertel Runden bis unter den Hals */
function coil(tail: V3[] = RATTLE, wide = 1, low = 0): V3[] {
  const o: V3[] = [...tail];
  const n = 13;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = ((66 + 474 * t) * Math.PI) / 180;
    const r = (23.5 - 13 * t * t) * wide,
      y = 6.4 + (9.5 - low) * Math.max(0, t - 0.5) * 2;
    o.push([Math.sin(a) * r, y, Math.cos(a) * r - 1]);
  }
  return o;
}
/** ... und der Hals darüber: ein S, oben der Kopf. h = so hoch, fwd = so weit vor, lean = zur Seite, bend = wie tief das S */
const rise = (h: number, fwd = 0, lean = 0, bend = 1): V3[] => [
  [lean * 0.1, 21, -11 * bend],
  [lean * 0.35, 21 + (h - 21) * 0.35, -13.5 * bend + fwd * 0.2],
  [lean * 0.7, 21 + (h - 21) * 0.68, -8 * bend + fwd * 0.6],
  [lean, h, fwd],
];
const rest = (c: V3[], n: V3[]): V3[] => trace([...c, ...n], WAY);

/** Wellenlänge seiner Spur (Bildpunkte) */
const BOW = 54;
/** Er gleitet: der Leib folgt der eigenen Spur. ph = 0..1 ein Bogen, z0 = dort hebt sich der Hals, neck = dessen Orte von da an */
function glide(ph: number, amp: number, neck: V3[], z0 = 12, long = 78): V3[] {
  const o: V3[] = [];
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      z = z0 - long * (1 - t);
    const A = amp * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 1.02 + 0.06))) * (t > 0.85 ? 1 - (t - 0.85) * 3 : 1);
    // (in jedem Bogen hebt er sich ein wenig vom Boden: so sieht man auch von der Seite, dass er läuft)
    const up = 4.4 * Math.max(0, Math.sin(TAU * (z / BOW + ph) * 2 + 0.6)) * Math.min(1, 4 * t * (1 - t));
    o.push([A * Math.sin(TAU * (z / BOW + ph)), 7.4 + up - (t < 0.1 ? 4 * (1 - t / 0.1) : 0), z]);
  }
  const end = o[o.length - 1];
  return trace([...o, ...neck.map((p, i): V3 => [p[0] + end[0] * (0.7 - (0.7 * (i + 1)) / neck.length), p[1], p[2]])], WAY);
}

/** Zwischen zwei Haltungen */
const NUM = ['hood', 'lids', 'tongue', 'stone', 'slide', 'wave', 'hurt', 'spray'] as const,
  VEC = ['look', 'twist', 'wind'] as const;
function tween(a: Worm, b: Worm, t: number): Worm {
  const o: Worm = { ...(t < 0.5 ? a : b), way: a.way.map((p, i) => mix(p, b.way[i], t)) };
  for (const k of NUM) o[k] = a[k] + (b[k] - a[k]) * t;
  for (const k of VEC) o[k] = mix(a[k], b[k], t);
  return o;
}
/** Ein Ablauf: Schlüsselhaltungen und in welchem Bild sie erreicht sind, dazu die Augenblicke */
type Beat = [number, Worm];
const play = (K: Beat[], n: number, pace = 1): Worm[] =>
  Array.from({ length: n }, (_, f) => {
    const t = f * pace;
    let i = 0;
    while (i < K.length - 2 && K[i + 1][0] <= t) i++;
    const [a, p] = K[i],
      [b, q] = K[i + 1];
    return tween(p, q, Math.max(0, Math.min(1, (t - a) / (b - a))));
  });

const breath = (k: number, o: Partial<Worm> = {}): Worm => worm({ way: rest(coil([[27 + k * 0.4, 25 + k, -3], RATTLE[1]]), rise(56 + k * 0.9, 5, 0.8 * k)), look: [0, 6 - k, 0], hood: 0.22 + 0.05 * k, wave: k * 0.2 }, o);

/** Er wiegt sich, der Schild halb offen, und die Rassel geht */
const swayed = (i: number): Worm => {
  const s = Math.sin((i / 4) * TAU),
    c = Math.cos((i / 4) * TAU);
  return worm({ way: rest(coil([[26 + s, 31 + c, -5], [27, 16, -3]]), rise(58 + 1.4 * c, 5 + c, 7 * s)), look: [-5 * s, 8, -8 * s], hood: 0.6 + 0.06 * c, wave: i / 4 + 0.1, wind: [0.2 * s, 0, 0], tongue: i === 1 ? 0.8 : 0 });
};

/** Seitwärts: der Leib gleitet, wohin er will, Hals und Kopf wenden sich dem Spieler zu (side 1 = er steht links) */
const flank = (ph: number, side: 1 | -1): Worm => {
  const s = Math.sin(ph * TAU);
  return worm({ way: glide(ph, 13, [[0, 13, 20], [0, 27, 20.5], [side * 0.6, 40, 17], [side * 4.5, 51 + s, 17]]), look: [side * (80 + 4 * s), 7, side * 3 * s], hood: 0.52, wave: ph, wind: [0, 0, -0.4] });
};
/** Fort von ihm – und der Kopf schaut über den eigenen Rücken zurück */
const flee = (ph: number, side: 1 | -1): Worm => {
  const s = Math.sin(ph * TAU);
  return worm({ way: glide(ph, 14, [[0, 12, 21], [0, 25, 24], [side * 1, 38, 22], [side * 3.4, 48 + s, 14]], 12, 80), look: [side * (150 + 5 * s), 8, side * 4], hood: 0.62, wave: ph, wind: [0, 0, -0.6], tongue: ph > 0.3 && ph < 0.6 ? 0.8 : 0 });
};
/** Er wirft sich herum: der Leib zieht sich zusammen, der Schwanz peitscht, dann steht er wieder auf (die Drehung selbst macht das Spiel) */
const whip = (i: number): Worm => {
  const u = i / 7,
    d = Math.sin(Math.PI * Math.min(1, u * 1.15));
  const a = -0.6 - u * 3.6;
  return worm({ way: rest(coil([[36 * Math.sin(a), 8 + 14 * d, 36 * Math.cos(a)], [28 * Math.sin(a + 0.5), 8 + 5 * d, 28 * Math.cos(a + 0.5)]], 1 - 0.16 * d), rise(55 - 17 * d, 6 + 9 * d, -10 * d * Math.cos(u * 3), 1 - 0.3 * d)), look: [-26 * d, 10 + 8 * d, 14 * d], hood: 0.3 * (1 - d) + 0.1, wave: u, wind: [0.9 * d, 0.2 * d, 0], slide: 0.3 * d });
};

// ---- Der Blick. Erst duckt er sich, dann wächst er, der Schild geht auf und zuletzt die Klappen. Bild 6 und 7: hält er ihn, bebt er
const stare = (h: number, hood: number, lids: number, fire: number, o: Partial<Worm> = {}, fwd = 0, lean = 0): Worm =>
  worm({ way: rest(coil([[25, 22 + h * 0.18, -8], [27, 15, -4]], 1 + 0.04 * hood, 2), rise(h, fwd, lean)), look: [0, 6 + 4 * hood, 0], hood, lids, fire }, o);
/** Halb noch lang ausgestreckt: so kommt er aus dem Gleiten in seine Windungen, und so wieder heraus */
const gather = (a: Worm, k: number): Worm => ({ ...tween(a, worm({ way: glide(0.3, 12, [[0, 13, 21], [0, 27, 22], [0, 40, 20], [0, 51, 23]], 14, 60), hood: a.hood }), k), look: a.look });
const GAZE: Worm[] = [
  gather(stare(48, 0.3, 0, 0, { look: [0, 14, 0], wave: 0 }, 9), 0.5),
  stare(56, 0.6, 0.12, 0, { wave: 0.3 }, 4),
  stare(64, 0.9, 0.42, 1, { wave: 0.6, slide: 0.08 }, 1),
  stare(69, 1.05, 0.78, 1, { wave: 0.9, slide: 0.16 }, 0),
  stare(72, 1.12, 1, 2, { wave: 1.2, slide: 0.26 }, -1),
  stare(73, 1.16, 1.06, 2, { wave: 1.5, slide: 0.34 }, -1),
  stare(73.4, 1.18, 1.08, 2, { wave: 1.8, slide: 0.38, look: [1.6, 10, 1.6] }, -1.2, 0.7),
  stare(73, 1.14, 1.04, 2, { wave: 2.05, slide: 0.36, look: [-1.6, 10, -1.6] }, -1.2, -0.7),
];
const BURN: Worm[] = [
  stare(66, 1.24, 1.1, 3, { slide: 1, look: [0, 4, 0], hurt: 0, wave: 0.2 }, 15),
  stare(64, 1.26, 1.1, 3, { slide: 1, look: [0, 5, 0], wave: 0.5 }, 18),
  stare(63, 1.1, 1, 2, { slide: 0.8, look: [0, 8, 0], wave: 0.8 }, 15),
  stare(60, 0.8, 0.5, 1, { slide: 0.4, look: [0, 14, 0], wave: 1.1 }, 10),
  stare(57, 0.5, 0, 0, { slide: 0.14, look: [0, 18, 0], wave: 1.4 }, 7),
  gather(stare(56, 0.32, 0, 0, { look: [0, 10, 0], wave: 1.7 }, 5), 0.45),
];
// ---- ... oder flach: der Leib macht sich breit, der Schwanz steigt hinter ihm auf wie der eines Skorpions, und der Kopf kommt tief heran.
// Dabei liegt der Leib schräg, und er sieht einen über die Flanke an (um so viel Grad: bande.ts, SLANT)
export const SLANT = 38;
const crouch = (h: number, up: number, hood: number, lids: number, fire: number, o: Partial<Worm> = {}, fwd = 8): Worm =>
  worm({ way: rest(coil([[9, up, -9], [15, up * 0.86, -19], [21, up * 0.5 + 4, -20], [27, 10, -8]], 1.1, 4), rise(h, fwd, 0.16 * fwd, 0.8)), look: [SLANT, 2, 0], hood, lids, fire }, o);
const LURK: Worm[] = [
  gather(crouch(50, 30, 0.3, 0, 0, { look: [SLANT, 8, 0], wave: 0 }, 6), 0.5),
  crouch(45, 44, 0.55, 0.1, 0, { look: [SLANT, 6, 6], wave: 0.3 }, 8),
  crouch(42, 58, 0.85, 0.4, 1, { look: [SLANT, 2, 9], wave: 0.6, slide: 0.12 }, 9),
  crouch(40, 70, 1.05, 0.78, 1, { look: [SLANT, -1, 10], wave: 0.9, slide: 0.26 }, 10),
  crouch(39, 77, 1.15, 1, 2, { look: [SLANT, -3, 11], wave: 1.2, slide: 0.42 }, 10),
  crouch(38.6, 80, 1.2, 1.06, 2, { look: [SLANT, -4, 11], wave: 1.5, slide: 0.52 }, 10),
  crouch(38.6, 81, 1.22, 1.08, 2, { look: [SLANT + 1.8, -4, 12.5], wave: 1.8, slide: 0.56 }, 10.4),
  crouch(38.4, 80, 1.18, 1.04, 2, { look: [SLANT - 1.8, -4, 9.5], wave: 2.05, slide: 0.54 }, 9.8),
];
const LUNGE: Worm[] = [
  stare(60, 1.26, 1.1, 3, { slide: 1, look: [SLANT, -6, -8], wave: 0.2 }, 19),
  stare(70, 1.28, 1.1, 3, { slide: 1, look: [SLANT, -4, -6], wave: 0.5 }, 13),
  stare(70, 1.1, 1, 2, { slide: 0.8, look: [SLANT, 4, -3], wave: 0.8 }, 9),
  stare(64, 0.8, 0.5, 1, { slide: 0.4, look: [SLANT, 12, 0], wave: 1.1 }, 7),
  stare(58, 0.5, 0, 0, { slide: 0.14, look: [SLANT, 16, 0], wave: 1.4 }, 6),
  gather(stare(56, 0.32, 0, 0, { look: [SLANT, 10, 0], wave: 1.7 }, 5), 0.45),
];
// ---- Der Blick ist gebrochen: die Klappen schlagen zu, und er schüttelt den Kopf, bis er wieder weiß, wo er ist
const DAZZLED: Worm[] = [
  stare(66, 0.9, 0.5, 1, { slide: 0.6, look: [0, -26, 0], wave: 0 }, -7),
  stare(60, 0.6, 0, 0, { slide: 0.3, look: [10, -8, 10], wave: 0.2 }, -4, 2),
  stare(55, 0.36, 0.2, 0, { slide: 0.1, look: [38, 18, 24], wave: 0.4 }, 3, 6),
  stare(53, 0.26, 0, 0, { look: [-40, 22, -26], wave: 0.6 }, 5, -6),
  stare(53, 0.2, 0.16, 0, { look: [32, 24, 20], wave: 0.8 }, 6, 5),
  stare(54, 0.2, 0, 0, { look: [-22, 20, -12], wave: 1 }, 6, -3),
  stare(55, 0.2, 0, 0, { look: [8, 14, 4], tongue: 1, wave: 1.1 }, 5, 1),
  gather(stare(56, 0.24, 0, 0, { look: [0, 8, 0], tongue: 0.7, wave: 1.6 }, 5), 0.45),
];
// ---- Das Eisen platzt ab: er wirft den Kopf hoch, windet sich – und sieht zum ersten Mal ohne
const FREED: Worm[] = [
  stare(52, 0.5, 1, 1, { slide: 0.5, look: [16, 34, 20], wave: 0 }, 9, 4),
  stare(66, 0.9, 1, 1, { slide: 1, look: [6, -34, 10], wave: 0.2 }, -6, 3),
  stare(71, 1.1, 1, 2, { slide: 1, look: [-26, -48, -16], wave: 0.4 }, -9, -5),
  stare(69, 1.12, 1, 2, { slide: 1, look: [28, -44, 18], wave: 0.6 }, -8, 6),
  stare(64, 0.9, 1, 1, { slide: 0.8, look: [-24, -14, -16], wave: 0.8 }, -2, -6),
  stare(56, 0.6, 1, 1, { slide: 0.4, look: [22, 22, 16], wave: 1 }, 6, 5),
  stare(54, 0.5, 1, 1, { slide: 0.2, look: [-10, 24, -6], wave: 1.2 }, 8, -2),
  stare(56, 0.4, 1, 1, { slide: 0.1, look: [0, 12, 0], wave: 1.4 }, 6),
];

const RIGHT = stare(54, 0.5, 0.1, 0, { slide: 0.7, look: [-34, -8, -26], hurt: 3, spray: 0.6, wave: 0.1 }, -3, -13);
const LEFT = stare(54, 0.5, 0.1, 0, { slide: 0.7, look: [34, -8, 26], hurt: 3, spray: 0.6, wave: 0.6 }, -3, 13);
const GUTTED = stare(48, 0.7, 0.2, 0, { slide: 1, look: [0, 34, 6], hurt: 3.4, spray: 0.6, wave: 0.3 }, 12, 2);
const still = breath(0);
const back = (a: Worm): Worm => ({ ...tween(a, still, 0.55), spray: 0 });

// ---- Wie er stirbt
const DEAD: Partial<Worm> = { off: 1, lids: 0.3, fire: 0 };
/** hintenüber: der Hals fällt über die eigenen Windungen, der Bauch kommt nach oben */
const OVER: Beat[] = [
  [0, stare(60, 0.8, 0.4, 0, { ...DEAD, slide: 1, look: [6, -30, 8], hurt: 3, spray: 0.6 }, -6)],
  [2, worm(DEAD, { way: rest(coil(RATTLE, 1.02, 2), [[2, 24, -10], [3, 42, -18], [2, 56, -27], [0, 62, -36]]), look: [8, -78, 10], hood: 0.7, slide: 1, hurt: 3.4, spray: 1.2, twist: [0, 0, 0] })],
  [4, worm(DEAD, { way: rest(coil([[30, 12, 2], [28, 8, 1]], 1.06, 4), [[2, 21, -14], [4, 30, -26], [3, 28, -40], [0, 19, -50]]), look: [10, -140, 14], hood: 0.5, slide: 0.8, hurt: 3.8, twist: [0, 20, 0] })],
  [6, worm(DEAD, { way: rest(coil([[33, 4, 6], [29, 5, 2]], 1.1, 6), [[3, 15, -17], [7, 13, -29], [9, 7, -40], [5, 6, -52]]), look: [16, -172, 8], hood: 0.75, slide: 0.45, tongue: 1, hurt: 4, twist: [0, 60, 0] })],
  [8, worm(DEAD, { way: rest(coil([[35, 3, 9], [30, 5, 3]], 1.14, 8), [[4, 12, -19], [10, 7, -30], [12, 6, -42], [5, 6, -53]]), look: [24, -176, 4], hood: 0.95, slide: 0.26, tongue: 1, hurt: 4, twist: [0, 80, 0] })],
  [11, worm(DEAD, { way: rest(coil([[35, 3, 9], [30, 5, 3]], 1.15, 8.6), [[4, 11, -19], [10, 6, -30], [12, 6, -42], [5, 6, -53]]), look: [25, -176, 4], hood: 1, slide: 0.2, tongue: 1, hurt: 4, twist: [0, 80, 0] })],
];
/** Kopf ab: der Leib hat es noch nicht gemerkt */
const HEADLESS: Beat[] = [
  [0, stare(56, 0.7, 0, 0, { ...DEAD, solo: 2 }, 2)],
  [2, stare(52, 0.9, 0, 0, { ...DEAD, solo: 2 }, -9, 10)],
  [4, stare(50, 0.7, 0, 0, { ...DEAD, solo: 2 }, 6, -16)],
  [6, stare(46, 0.8, 0, 0, { ...DEAD, solo: 2 }, 12, 15)],
  [8, stare(36, 0.6, 0, 0, { ...DEAD, solo: 2 }, 18, -14)],
  [10.4, worm(DEAD, { solo: 2, way: rest(coil([[33, 5, 7], [29, 5, 3]], 1.08, 7), [[-4, 17, -10], [-14, 19, -2], [-25, 12, 9], [-30, 5, 22]]), hood: 0.6, twist: [0, 0, 30] })],
  [13, worm(DEAD, { solo: 2, way: rest(coil([[34, 3, 8], [29, 5, 3]], 1.12, 8.4), [[-4, 13, -11], [-15, 13, -3], [-27, 6, 9], [-31, 5, 23]]), hood: 0.7, twist: [0, 0, 40] })],
];
/** er beißt um sich, verheddert sich in den eigenen Windungen und bleibt als Knoten liegen, der Kopf hängt vorn heraus */
const KNOT: Beat[] = [
  [0, stare(58, 0.5, 0.3, 0, { ...DEAD, slide: 1, look: [-40, -10, -20], hurt: 3, spray: 0.6 }, -2, -9)],
  [2, worm(DEAD, { way: rest(coil([[30, 26, -10], [28, 14, -5]], 0.98), [[4, 27, -8], [14, 40, -6], [20, 42, 6], [18, 34, 18]]), look: [30, 40, 30], hood: 0.4, slide: 1, hurt: 3.4, spray: 1.1 })],
  [4, worm(DEAD, { way: rest(coil([[14, 36, -16], [24, 20, -12]], 0.94), [[8, 28, -4], [16, 35, 8], [4, 38, 18], [-11, 30, 16]]), look: [-86, 34, -24], hood: 0.3, slide: 0.9, hurt: 3.6 })],
  [6, worm(DEAD, { way: rest(coil([[-6, 26, -20], [12, 20, -20]], 0.92), [[8, 26, -2], [13, 30, 10], [0, 30, 18], [-9, 22, 22]]), look: [-40, 46, -20], hood: 0.24, slide: 0.7, hurt: 3.8 })],
  [8, worm(DEAD, { way: rest(coil([[-18, 17, -12], [2, 19, -19]], 0.96, 3), [[7, 23, -2], [11, 26, 9], [2, 24, 18], [-3, 14, 25]]), look: [-12, 52, 6], hood: 0.3, slide: 0.5, tongue: 1, hurt: 4 })],
  [11, worm(DEAD, { way: rest(coil([[-22, 13, -8], [0, 17, -18]], 1, 4), [[7, 21, -2], [10, 23, 9], [3, 19, 19], [-2, 9, 27]]), look: [-8, 34, 14], hood: 0.36, slide: 0.42, tongue: 1, hurt: 4 })],
];
/** im Gleiten: der Kopf schlägt auf, der Leib schiebt nach, wirft sich auf und bleibt lang liegen */
const slump = (amp: number, ph: number, neck: V3[], o: Partial<Worm>, z0 = 12, long = 78): Worm => worm(DEAD, { way: glide(ph, amp, neck, z0, long) }, o);
const CRASH: Beat[] = [
  [0, slump(13, 0.1, [[0, 12, 22], [0, 22, 29], [0, 29, 35], [0, 32, 43]], { slide: 0.9, look: [10, 20, 10], hood: 0.4, hurt: 3, spray: 0.6 })],
  [2, slump(15, 0.24, [[2, 10, 22], [4, 13, 31], [5, 12, 40], [5, 8, 48]], { slide: 0.8, look: [16, 34, 24], hood: 0.5, hurt: 3.4, spray: 1 })],
  [4, slump(21, 0.36, [[4, 16, 20], [9, 20, 28], [12, 12, 37], [12, 6.5, 46]], { slide: 0.6, look: [40, 12, 50], hood: 0.6, hurt: 3.8, twist: [0, 60, 40] }, 10, 66)],
  [6, slump(25, 0.46, [[2, 13, 19], [9, 13, 27], [15, 7, 34], [17, 6.4, 43]], { slide: 0.5, look: [56, 4, 78], hood: 0.7, hurt: 4, tongue: 0.8, twist: [0, 120, 80] }, 9, 58)],
  [8, slump(27, 0.5, [[0, 8, 19], [8, 6.6, 27], [15, 6, 33], [18, 6.2, 41]], { slide: 0.5, look: [60, 2, 86], hood: 0.8, hurt: 4, tongue: 1, twist: [0, 150, 90] }, 9, 55)],
  [11, slump(27, 0.5, [[0, 7, 19], [8, 6.2, 27], [15, 6, 33], [18, 6, 41]], { slide: 0.46, look: [62, 2, 88], hood: 0.84, hurt: 4, tongue: 1, twist: [0, 154, 90] }, 9, 55)],
];

function moves(): Partial<Record<MoveName, Move>> {
  const all = (poses: Worm[]): Move => ({ dirs: 8, poses });
  const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
  return {
    wache: all([breath(0), breath(0.7), breath(1), breath(0.5), breath(0.3, { tongue: 1, wave: 0.1 }), breath(0.3, { tongue: 0.8, wave: 0.6, look: [14, 2, 8] })]),
    gehen: all(eight((ph) => worm({ way: glide(ph, 13, [[0, 13, 21], [0, 27, 22], [0, 40, 20], [0, 51, 25]]), look: [5 * Math.sin(ph * TAU), 6, 0], hood: 0.36, wave: ph, wind: [0, 0, -0.4] })) as Worm[]),
    rennen: all(eight((ph) => worm({ way: glide(ph, 14, [[0, 11, 22], [0, 22, 30], [0, 32, 34], [0, 40, 41]], 12, 84), look: [6 * Math.sin(ph * TAU), 8, 0], hood: 0.12, wave: ph, wind: [0, 0, -0.8], tongue: ph > 0.4 && ph < 0.7 ? 1 : 0 })) as Worm[]),
    // (0–7: der Spieler steht links von ihm, 8–15: rechts)
    seit: all([...eight((ph) => flank(ph, 1)), ...eight((ph) => flank(ph, -1))] as Worm[]),
    flucht: all([...eight((ph) => flee(ph, 1)), ...eight((ph) => flee(ph, -1))] as Worm[]),
    wirbel: all(upTo(8).map(whip)),
    bereit: all(upTo(4).map(swayed)),
    hoch: all(GAZE),
    hieb: all(BURN),
    quer: all(LURK),
    schwung: all(LUNGE),
    taumel: all(DAZZLED),
    toben: all(FREED),
    treffer: all([RIGHT, back(RIGHT), LEFT, back(LEFT), GUTTED, back(GUTTED)]),
    todR: all(play(OVER, 12)),
    todK: all(play(HEADLESS, 14).map((q, i) => ({ ...q, shells: i }))),
    todD: all(play(KNOT, 12)),
    todS: all(play(CRASH, 12)),
    // mitten im Starren gefällt, trifft ihn der eigene Blick: vom Kopf her wird er zu Stein, dann birst er
    todM: all(upTo(15).map((i) => ({ ...GAZE[i < 5 && i & 1 ? 7 : 6], solo: 4, stone: Math.min(1.1, 0.06 + i * 0.16), fire: i < 2 ? 2 : 0, off: i < 2 ? 0 : 1, shells: Math.max(0, i - 7.5) }))),
    todX: all(upTo(14).map((i) => ({ ...still, off: 1, solo: 3, shells: i + 0.4 }))),
    hut: all(upTo(10).map((i) => worm({ way: still.way, solo: 1, shells: i }))),
  };
}

export const BASILISK = new Figur('ba', { rennen: BOW / 64, gehen: BOW / 64, seit: BOW / 64, flucht: BOW / 64 }, moves, dress);
