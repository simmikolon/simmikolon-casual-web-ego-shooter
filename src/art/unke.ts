// Die Unke: Sie saß im Brunnen unter dem Schloss, und was hineinfiel, gehörte ihr. Erst die goldene Kugel, dann die Krone, dann die, die
// danach suchten. Geküsst hat sie keiner. Die Krone ist ihr angewachsen, die Kugel liegt ihr im Magen, und ihre Vorderbeine hören als
// Menschenhände auf. Auf dem Rücken trägt sie ihre Brut in Waben, wie es Wabenkröten tun: Aus jeder sieht ein kleiner Kopf heraus. Wenn sie
// Galle hochholt, kommen sie alle ein Stück heraus und schreien mit. Oben ist sie Schlamm, unten schwarz mit Flecken wie Glut: So warnen Unken.
//
// Vier Beine, aber anders als der Häscher hockt sie; darum auch hier ein eigenes Skelett (frame). Orte und Winkel wie immer: x = ihre Linke,
// y = oben, z = vorn; [Gier, Nick (+ = Nase nach unten), Roll]. Die Felder heißen hier: hip, hr = der Leib, nr = Kopf gegen den Leib,
// fl, fr = Füße, hl, hd = Hände (fm, hm = 1: sie hängen am Leib), tl, tr, el, er = wie sie stehen, kl, kr = wohin die Knie zeigen,
// al, ar = 1: diese Hand reißt den Mundwinkel auf, slide = Maul (0..1), fire = so hell steht die Galle in ihr (0..3),
// lp = [Kehlsack (0..1), so weit sehen die Köpfe heraus (0..1), Augen eingezogen (0..1)], lr = [Zunge (0..1), Zunge zur Seite, Lider zu (0..1)],
// gr = [so platt ist sie (0..1), Atem (−1..1), die Pupillen (−1..1)], shells = seit so vielen Bildern, solo = was von ihr zu sehen ist (siehe dress).
import { emi, ramp, type Col } from '../gfx/pix';
import { at, between, eight, Figur, film, loop, pose, spray, TAU, toss, type Key, type Move, type MoveName, type Part, type Pose } from './figur';
import { add, cross, dot, joint, len, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type V3 } from './puppe';

/** Oben: Brunnenschlamm. Unten: schwarz, mit Flecken wie Glut */
const MUD = ramp('#090c0a', '#161c15', '#272f20', '#3c462b', '#57613a', '#7a8252', '#a3a777');
const DEEP = ramp('#050707', '#0d110f', '#181e19', '#262e24', '#394234');
const BELLY = ramp('#060609', '#101117', '#1c1e26', '#2e313a', '#474b54', '#686c72');
const GLUT = ramp('#3a0c06', '#74200a', '#b03c12', '#df611f', '#f88d3c', '#ffb469');
/** Was einmal Menschen waren: Hände, Köpfe, Zähne */
const DROWNED = ramp('#1a201f', '#36413c', '#5d695d', '#8a937f', '#b5b99f', '#dad8bf');
const NAIL = ramp('#1c1712', '#4a3c2a', '#7e6a48', '#b09c70');
const TOOTH = ramp('#2a2119', '#5e4c33', '#978054', '#c8b483', '#ebdfb4');
const MAW = ramp('#0d0308', '#2a0a14', '#521421', '#842a34', '#b34c4c', '#d8806f');
const GOLD = ramp('#2c1a06', '#5f3b0c', '#9a6714', '#d09a2a', '#f3cb58', '#fff0aa');
export const BROTH = ramp('#02100e', '#052420', '#0a4239', '#116a5a', '#1d9a80', '#4fd0ae');
/** Die Galle: hell nach dunkel (im Spiel leuchtet jede Stufe noch einmal doppelt so hell: Weiß bliebe da nur ein Loch) */
const GALL = emi('#62d6b2'),
  GALL2 = emi('#22a884'),
  GALL3 = emi('#127560'),
  GALL4 = emi('#0a4c40'),
  GALL5 = emi('#06332c');
const AMBER = emi('#e09a1c'),
  AMBER2 = emi('#a8620e');
const PUPIL: Col = 0x0a0708;

const K = 1.06;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));
const ease = (x: number): number => ((x = clamp01(x)), x * x * (3 - 2 * x));
const si = (ph: number, o = 0): number => Math.sin((ph + o) * TAU);

// ---------------------------------------------------------------- Das Skelett einer Hocke

interface Limb {
  s: 1 | -1;
  /** Hüfte oder Schulter, Knie oder Ellbogen, Knöchel oder Handwurzel; wie Fuß oder Hand steht */
  a: V3;
  b: V3;
  c: V3;
  T: M3;
}
interface Frame {
  H: M3;
  o: V3;
  N: M3;
  neck: V3;
  J: M3;
  hinge: V3;
  hind: Limb[];
  fore: Limb[];
}
const low = (o: V3, y: number): V3 => (o[1] < y * K ? [o[0], y * K, o[2]] : o);
function frame(q: Pose): Frame {
  const H = rot(...q.hr),
    o = mul(q.hip, K);
  const N = times(H, rot(...q.nr)),
    neck = at(H, o, v(0, 3.4, 13));
  const J = times(N, rot(0, 2 + q.slide * 40, 0)),
    hinge = at(N, neck, v(0, -2.4, -3));
  const leg = (s: 1 | -1, root: V3, foot: V3, turnOf: V3, own: number, l1: number, l2: number, pole: V3, y: number): Limb => {
    const a = at(H, o, root);
    let T = rot(...turnOf),
      c = mul(foot, K);
    if (own) {
      c = at(H, o, c);
      T = times(H, T);
    }
    c = low(c, y);
    const b = low(joint(a, c, l1 * K, l2 * K, turn(H, pole)), 2.4);
    // (reicht das Bein nicht so weit, bleibt der Fuß davor)
    const d = len(sub(c, b)),
      far = l2 * K * 1.05;
    return { s, a, b, c: d > far ? mix(b, c, far / d) : c, T };
  };
  const hind = ([1, -1] as const).map((s) => leg(s, v(12.6 * s, -3.4, -12), s > 0 ? q.fl : q.fr, s > 0 ? q.tl : q.tr, q.fm, 17.5, 18, s > 0 ? q.kl : q.kr, 2.2));
  const fore = ([1, -1] as const).map((s) => {
    const l = leg(s, v(14.4 * s, -3.6, 10.6), s > 0 ? q.hl : q.hd, s > 0 ? q.el : q.er, q.hm, 10.4, 12.4, [0.75 * s, 0.05, -0.75], 2);
    if (!(s > 0 ? q.al : q.ar)) return l;
    // (sie reißt sich selbst das Maul auf)
    const c = at(N, neck, v(22.5 * s, -4 - 7 * q.slide, 14));
    const z = norm([-s, 0.1, -0.24]),
      x = norm(cross([0.1 * s, 0.35, 1], z));
    return { ...l, c, b: joint(l.a, c, 10.4 * K, 12.4 * K, turn(H, [1.2 * s, -0.5, -0.1])), T: times(N, [x, cross(z, x), z]) };
  });
  return { H, o, N, neck, J, hinge, hind, fore };
}

// ---------------------------------------------------------------- Haut

/** Warzen und Schlamm: seed gegen Wiederholung */
const warty =
  (seed: number, dark = 0) =>
  (s: Spot): void => {
    const a = Math.floor(s.x * 0.42 + seed * 7 + 60),
      b = Math.floor((s.z + s.y * 0.6 + s.t * 12) * 0.42 + seed * 3 + 60);
    const n = noise(a, b);
    s.l -= dark;
    if (n > 0.84) s.l += 0.17;
    else if (n > 0.76) s.l -= 0.16;
    else if (n < 0.12) s.ramp = DEEP;
  };
/** Flecken wie Glut auf Schwarz: so zeigt eine Unke, dass man sie besser nicht frisst */
const ember = (s: Spot, u: number, w: number, k = 0.52): void => {
  const n = Math.sin(u * 0.55 + 1.3 * Math.sin(w * 0.4 + 1)) + Math.sin(w * 0.62 - 1.1 * Math.sin(u * 0.36 + 2));
  s.ramp = n > k ? GLUT : BELLY;
  if (n > k && n < k + 0.22) s.l -= 0.3;
};
const under =
  (seed: number) =>
  (s: Spot): void => {
    // (die Grenze zwischen oben und unten franst aus)
    if (s.ny < -0.12 + 0.2 * Math.sin(s.x * 0.5 + s.z * 0.6 + seed)) ember(s, s.x + seed * 9, s.z + s.y);
    else warty(seed)(s);
  };

// ---------------------------------------------------------------- Die Brut

/** Ein kleines Gesicht: zwei Löcher und ein Mund. r = so groß, cry = so weit schreit es, lit = Galle steht darin */
const tiny =
  (r: number, cry: number, lit: number) =>
  (s: Spot): Col | void => {
    const x = Math.abs(s.x) / r,
      y = s.y / r;
    if (s.nz < 0.1) {
      s.l -= 0.12;
      return;
    }
    if (Math.abs(x - 0.42) < 0.24 && y > -0.06 && y < 0.44 + 0.08 * cry) return lit > 1 ? GALL2 : lit > 0 ? GALL4 : 0x0b0d0d;
    if (x < 0.2 + 0.14 * cry && y < -0.28 && y > -0.42 - 0.44 * cry) return lit > 0 && cry > 0.3 ? (lit > 1 ? GALL : GALL2) : 0x140a0c;
    s.l += 0.12;
  };
/** Ein Köpfchen mit Schwanz, wie es aus der Wabe fällt. o = Ort, M = wohin es sieht, w = wie es sich windet */
function brat(p: Puppet, M: M3, o: V3, r: number, w: number, tail: number, cry = 0.4): void {
  p.ball(M, o, [0, 0, 0], [r, r * 1.08, r * 0.95], DROWNED, { group: 200, tex: tiny(r, cry, 0) });
  let a = at(M, o, [0, -r * 0.2, -r * 0.6]);
  for (let i = 0; i < 4; i++) {
    const b = low(add(a, turn(M, [Math.sin(w * TAU - i * 1.1) * r * 0.75, -0.3, -r * 0.8 * tail])), 0.7);
    p.limb(a, b, r * (0.52 - i * 0.12), r * (0.4 - i * 0.12), [0, 1, 0], DROWNED, { group: 201, tex: (s) => void (s.l -= 0.1 + i * 0.05) });
    a = b;
  }
}
/** Wo die Waben sitzen: quer, längs (auf dem Leib), und ob noch einer darin steckt, wenn der Rücken aufgeplatzt ist */
const COMB: [number, number, number][] = [
  [-5, 9.5, 1], [4.6, 10, 0], [13, 6.4, 1], [-13, 5.6, 0],
  [0, 3.4, 0], [9, 0.6, 1], [-9, 0, 1], [16, -2.6, 0], [-16.4, -3, 1],
  [0.4, -5, 1], [8.6, -8, 0], [-8.6, -8.4, 0], [0, -13.4, 1], [15, -11, 1], [-14.6, -11.4, 0],
];

// ---------------------------------------------------------------- Kleinigkeiten, die sie verschluckt hat

/** Die Krone: ein Reif mit fünf Zacken. M = ihre Achsen, o = Mitte des unteren Rands */
function crown(p: Puppet, M: M3, o: V3, sc = 1): void {
  const F = times(M, rot(0, 180, 0)),
    R = 6 * K * sc,
    H = 7 * K * sc;
  p.lathe(F, at(M, o, [0, H, 0]), [0, 0, 0], [[0, R * 1.18], [H * 0.6, R], [H, R * 0.98]], GOLD, {
    group: 210,
    clip: (x, y, z) => {
      const a = ((Math.atan2(x, z) / TAU) * 5 + 10) % 1;
      return y > H * 0.62 * Math.abs(a - 0.5) * 2 && y < H * 0.99;
    },
    tex: (s) => {
      if (s.t < 0) s.l -= 0.35;
      else if (s.t < 0.36) {
        const a = (((Math.atan2(s.nx, s.nz) / TAU) * 5 + 10.5) % 1) - 0.5;
        if (Math.abs(a) < 0.12 && s.t > 0.1) return GLUT[4];
        s.l -= 0.12;
      } else s.l += 0.12;
    },
  });
}
const gilt = (s: Spot): Col | void => {
  if (Math.abs(s.y) < 0.6 * K) s.l -= 0.3;
  if (s.l > 0.92) return 0xfff6c8;
};
/** Der Schädel der Königstochter, mit dem, was von ihrem Haar übrig ist */
function relic(p: Puppet, M: M3, o: V3, sc: number, w: number): void {
  const u = (x: number, y: number, z: number): V3 => [x * sc, y * sc, z * sc];
  p.ball(M, o, u(0, 1, -0.4), u(5, 5, 5.4), DROWNED, { group: 220, tex: (s) => {
    const x = Math.abs(s.x) / sc,
      y = s.y / sc;
    if (s.nz > 0.2 && Math.hypot(x - 2, (y + 0.6) * 0.9) < 1.5) return 0x0b0d0d;
    if (s.nz > 0.5 && x < 0.7 && y < -2 && y > -3.6) return 0x0b0d0d;
    s.l += 0.08;
  } });
  p.box(M, o, u(0, -4.4, 1.6), u(2.7, 1.7, 2.4), DROWNED, { group: 220, tex: (s) => (s.nz > 0.5 && Math.floor(s.x / sc + 40) & 1 ? DROWNED[1] : undefined) });
  for (let i = 0; i < 7; i++) {
    let a = at(M, o, u((i - 3) * 1.5, 4.4 - Math.abs(i - 3) * 0.6, -2.4));
    for (let k = 0; k < 4; k++) {
      const b = low(add(a, [Math.sin(w * TAU + i + k) * 0.9 * sc, -2.4 * sc, -0.8 * sc]), 0.6);
      p.limb(a, b, 0.9 * sc, 0.6 * sc, [0, 0, 1], GLUT, { group: 221, tex: (s) => void (s.l -= 0.25 + 0.05 * (i & 1)) });
      a = b;
    }
  }
}

// ---------------------------------------------------------------- Glieder

/** Wo sie auseinandergerissen ist: Fleisch, Galle, in der Mitte der Knochen */
const stump = (s: Spot): Col => (s.ny < -0.93 ? TOOTH[3] : noise(Math.floor(s.x * 0.7 + 30), Math.floor(s.z * 0.7 + 30)) > 0.62 ? BROTH[3] : MAW[s.f > 0.7 ? 3 : 2]);
/** Ein Schwimmfuß: vier lange Zehen, dazwischen Haut. up = so weit sind sie gespreizt */
function flipper(p: Puppet, l: Limb, g: number, splay: number): void {
  const heel = l.c,
    ball = low(at(l.T, heel, v(0, 0, 8)), 1.6);
  p.limb(heel, ball, 2.7 * K, 2.6 * K, turn(l.T, [0, 1, 0]), MUD, { group: g, tex: warty(4) });
  const tips: V3[] = [];
  for (let i = 0; i < 4; i++) {
    const a = ((i - 1.2) * 17 * splay * l.s * Math.PI) / 180,
      L = [7, 10, 12, 9.4][i];
    const m = low(at(l.T, ball, v(Math.sin(a) * L * 0.55, 0.9, Math.cos(a) * L * 0.55)), 1.6),
      e = low(at(l.T, ball, v(Math.sin(a) * L, -0.6, Math.cos(a) * L)), 0.9);
    p.limb(ball, m, 1.6 * K, 1.15 * K, turn(l.T, [0, 1, 0]), MUD, { group: g + 1, tex: warty(5) });
    p.limb(m, e, 1.15 * K, 0.8 * K, turn(l.T, [0, 1, 0]), MUD, { group: g + 1, tex: (s) => void (s.l += s.t > 0.7 ? 0.16 : 0) });
    p.ball(l.T, e, [0, 0, 0], v(1.25, 1, 1.25), MUD, { group: g + 1, tex: (s) => void (s.l += 0.12) });
    tips.push(e);
  }
  for (let i = 0; i < 3; i++) p.skin(ball, mix(ball, tips[i], 0.82), ball, mix(ball, tips[i + 1], 0.82), [0, 0.2, 0], 0.3, DEEP, { group: g, tex: (s) => (s.z < 0 ? void (s.ramp = GLUT) : void (s.l += 0.05)) });
}

/** Eine Hand, wie sie im Brunnen liegt: vier Finger, ein Daumen, die Nägel zu lang. grip: 0 = flach am Boden, 1 = greift */
function hand(p: Puppet, l: Limb, g: number, grip: number): void {
  const T = l.T,
    s = l.s;
  p.ball(T, l.c, v(0, 0.2, 2.2), v(2.9, 1.7, 3), DROWNED, { group: g, tex: (t) => void (t.ny > 0.3 && Math.abs((t.x / K + 6) % 1.5) < 0.45 ? (t.l -= 0.14) : 0) });
  for (let i = 0; i < 5; i++) {
    const thumb = i === 4;
    const a = thumb ? -62 * s : (i - 1.5) * 15 * s,
      L = thumb ? 4.6 : [6.4, 7.6, 7, 5.6][i];
    const F = times(T, rot(a, thumb ? 6 : -14 + 40 * grip, 0));
    const r: V3 = at(T, l.c, thumb ? v(-1.8 * s, 0.2, 1) : v((i - 1.5) * 1.5 * s, 0.3, 3.8));
    const m = low(at(F, r, v(0, thumb ? 0 : 0.7, L * 0.5)), 1.1),
      e = low(at(times(F, rot(0, 34 + 34 * grip, 0)), m, v(0, 0, L * 0.55)), 0.7);
    p.limb(r, m, 1.05 * K, 0.95 * K, turn(T, [0, 1, 0]), DROWNED, { group: g + 1 + (i & 1), tex: (t) => void (t.t > 0.75 ? (t.l -= 0.16) : 0) });
    p.limb(m, e, 0.95 * K, 0.6 * K, turn(T, [0, 1, 0]), DROWNED, { group: g + 1 + (i & 1), tex: (t) => (t.t > 0.55 && t.nz > -0.2 ? void (t.ramp = NAIL) : undefined) });
  }
}

// ---------------------------------------------------------------- Das Ganze

/** Was von ihr zu sehen ist: 1 = Krone und Köpfchen, die davonfliegen, 2 = ihre Galle im Flug, 3 = der Kehlsack ist geplatzt, 4 = die Brut schlüpft, 5 = es zerreißt sie */
function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = BROTH;
  p.sparks = [GALL2, GALL3];
  if (q.solo === 1) return lost(p, q);
  if (q.solo === 2) return glob(p, q);
  const F = frame(q);
  if (q.solo === 5) return burst(p, q, F);
  build(p, q, F);
  if (q.solo === 3) popped(p, q, F);
  if (q.solo === 4) hatched(p, q, F);
  // (sinkt sie zusammen, wird alles platt und läuft auseinander – nur Gold nicht)
  const flat = q.gr[0],
    c = F.o;
  const press = (o: V3): { at: V3; k: number } => {
    const y = o[1] * (1 - 0.72 * flat),
      k = 1 + 0.16 * flat * clamp01(1 - o[1] / (40 * K));
    return { at: [c[0] + (o[0] - c[0]) * k, Math.max(y, Math.min(o[1], 1)), c[2] + (o[2] - c[2]) * k], k: 1 - 0.34 * flat };
  };
  if (flat > 0) p.warp(press);
  if (!q.worn) crown(p, times(F.N, rot(12, -14, -13)), press(at(F.N, F.neck, v(-1.4, 7.4, 1.4))).at);
  return p;
}

function build(p: Puppet, q: Pose, F: Frame): void {
  const { H, o, N, neck, J, hinge } = F;
  const dead = q.off > 0;
  const lit = dead ? 0 : q.fire;
  const [sac, out, sunk] = q.lp;
  const breath = q.gr[1];
  const torn = q.worn > 0;

  // ================================================================ Beine
  F.hind.forEach((l, i) => {
    const g = 10 + i * 8,
      f = turn(H, [0, 1, 0]);
    p.ball(H, at(H, o, v(12.2 * l.s, -2.4, -12)), [0, 0, 0], v(5.6, 7.4, 7.6), MUD, { group: 1, tex: under(6 + i) });
    p.limb(l.a, l.b, 6.6 * K, 4.6 * K, f, MUD, { group: g, tex: (s) => (s.nz < -0.35 ? ember(s, s.t * 16, s.x) : warty(2 + i)(s)) });
    p.limb(l.b, l.c, 4.5 * K, 2.6 * K, f, MUD, { group: g + 1, tex: (s) => {
      warty(3 + i)(s);
      if (Math.abs(((s.t * 4 + 0.2) % 1) - 0.5) < 0.2) s.l -= 0.16;
    } });
    flipper(p, l, g + 2, q.off ? 1.3 : 1);
  });
  F.fore.forEach((l, i) => {
    const g = 30 + i * 8,
      f = turn(H, [0, 0, 1]);
    const caught = l.s > 0 ? q.al : q.ar;
    p.ball(H, l.a, v(0, 0.6, 0), v(4.6, 5.4, 5), MUD, { group: 1, tex: warty(8 + i) });
    p.limb(l.a, l.b, 4.2 * K, 3.2 * K, f, MUD, { group: g, tex: warty(9 + i) });
    // (dort, wo die Kröte aufhört und der Mensch anfängt, ist die Haut wie ein Ärmel)
    p.limb(l.b, l.c, 3.2 * K, 1.9 * K, f, MUD, { group: g, tex: (s) => {
      if (s.t > 0.42 + 0.12 * Math.sin(Math.atan2(s.nx, s.nz) * 3)) {
        s.ramp = DROWNED;
        s.l -= s.t < 0.6 ? 0.2 : 0.04;
      } else warty(10 + i)(s);
    } });
    hand(p, l, g + 2, caught ? 0.9 : dead ? 0.5 : q.hm ? 0.4 : 0);
  });

  // ================================================================ Rumpf: ein Sack voll Brunnenwasser
  const w = 1 + 0.03 * breath;
  // (biegt sie den Kopf zurück, darf ihr der eigene Bauch nicht ins offene Maul ragen)
  const free = (c: V3): ((x: number, y: number, z: number) => boolean) | undefined =>
    q.slide < 0.1
      ? undefined
      : (x, y, z) => {
          const o3 = at(H, o, add(c, [x, y, z])),
            n = sub(o3, neck);
          return dot(n, N[2]) < -1.5 * K || dot(n, N[1]) > -2.6 * K || dot(sub(o3, hinge), J[1]) < 0;
        };
  p.ball(H, o, v(0, 0, 0), v(20 * w, 14.2 * w, 22), MUD, { group: 1, tex: under(1), clip: free([0, 0, 0]) });
  p.ball(H, o, v(0, -4.6, 3), v(18.4 * w, 10.6 * w, 18), BELLY, { group: 1, tex: (s) => ember(s, s.x, s.z, 0.35), clip: free(v(0, -4.6, 3)) });
  p.ball(H, o, v(0, -1, -15), v(13, 10, 10), MUD, { group: 1, tex: under(2) });
  p.ball(H, o, v(0, 3.4, 8), v(17.4, 10.8, 12), MUD, { group: 1, tex: under(3), clip: free(v(0, 3.4, 8)) });
  // zwei Wülste hinter den Augen: darin steht das Gift
  for (const s of [1, -1]) p.ball(H, o, v(12.4 * s, 8.6, 9), v(4.6, 3.4, 7.4), MUD, { group: 2, tex: (t) => {
    warty(12)(t);
    t.l += 0.06;
    if (lit > 0 && noise(Math.floor(t.x * 0.6 + 40), Math.floor(t.z * 0.6 + 40)) > 0.78) return lit > 1 ? GALL3 : GALL4;
  } });

  // ================================================================ Die Waben: ein Wulst, ein Loch, und darin ein Kopf
  COMB.forEach(([x, z, stays], i) => {
    // (auf der Haut: die höhere der beiden Kuppen, die den Rücken ausmachen)
    const dome = (cy: number, cz: number, hx: number, hy: number, hz: number): number => {
      const k = 1 - (x / hx) ** 2 - ((z - cz) / hz) ** 2;
      return k > 0 ? cy + hy * Math.sqrt(k) : -99;
    };
    const y = Math.max(dome(0, 0, 20, 14.2, 22), dome(3.4, 8, 17.4, 10.8, 12));
    if (y < -20) return;
    const n = norm([x / 26, y / 15, (z - 2) / 34]);
    const c = at(H, o, v(x, y - 0.5, z)),
      up = turn(H, n);
    // die Achse des Köpfchens: z aus der Wabe heraus, y möglichst nach oben
    const face = norm(add(up, turn(H, [n[0] * 0.5, 0, z > 6 ? 0.8 : z < -4 ? -0.7 : 0])));
    let X = cross([0, 1, 0], face);
    if (len(X) < 0.2) X = turn(H, [z > 0 ? 1 : -1, 0, 0]);
    X = norm(X);
    const M: M3 = [X, cross(face, X), face];
    const R = norm(cross(up, [0.3, 0.1, 1]));
    const L: M3 = [R, up, cross(R, up)];
    const empty = torn && !stays;
    const big = (empty ? 4.7 : 4) - Math.abs(x) * 0.03;
    p.ball(L, c, [0, 0, 0], v(big, 1.7, big), MUD, { group: 60 + i, tex: (s) => void (s.l += 0.1 + (empty ? 0.06 : 0)) });
    p.ball(L, c, v(0, 0.7, 0), v(big - 1.4, 1.5, big - 1.4), DEEP, { group: 60 + i, tex: () => (lit > 1 ? (lit > 2 ? GALL2 : GALL3) : lit > 0 ? GALL4 : empty ? (noise(i, 4) > 0.4 ? BROTH[2] : BROTH[1]) : DEEP[0]) });
    if (empty || (q.solo === 4 && q.shells > 2 + (i % 5))) return;
    // (jeder kommt ein bisschen anders heraus)
    const h = clamp01(out * 1.25 - 0.25 * noise(i, 2)) * 4.2 + 0.5 * si(q.wave, i * 0.37) * (dead ? 0 : 1) - 0.4;
    const hr = 2.7 * K;
    if (out > 0.2) p.limb(c, at(L, c, v(0, h - 0.6, 0)), 1.7 * K, 1.5 * K, face, DROWNED, { group: 80 + i, tex: (s) => void (s.l -= 0.16) });
    p.ball(M, at(L, c, v(0, h + 0.6, 0)), [0, 0, 0], [hr, hr * 1.06, hr], DROWNED, { group: 80 + i, tex: dead ? tiny(hr, 0.25, 0) : tiny(hr, clamp01(out * 1.3 - 0.3) * (0.7 + 0.3 * si(q.wave * 2, i * 0.4)), lit) });
  });

  // ================================================================ Kopf: breit wie ein Brunnenrand
  const skull = (s: Spot): void => {
    if (s.ny < -0.1) {
      s.ramp = DEEP;
      return;
    }
    warty(14)(s);
  };
  const Y = -2.6 * K;
  p.ball(N, neck, v(0, 0.4, 7), v(17.4, 8.4, 13.6), MUD, { group: 3, tex: skull, clip: (_x, y) => y > Y });
  // die Lippe: ein heller Wulst rundherum, die Winkel hängen
  const lip = (M: M3, c: V3, y: number, g: number, droop: number, rx: number, rz: number): void => {
    let a: V3 | null = null;
    for (let i = 0; i <= 12; i++) {
      const t = ((i - 6) / 6) * 1.62,
        e = at(M, c, v(Math.sin(t) * rx, y - droop * Math.max(0, Math.abs(t) - 1) ** 2, 7 + Math.cos(t) * rz));
      if (a) p.limb(a, e, 1.15 * K, 1.15 * K, turn(M, [0, 1, 0]), MUD, { group: g, tex: (s) => void (s.l += 0.16) });
      a = e;
    }
  };
  lip(N, neck, -2.3, 4, 5, 17, 13.2);
  const jaw = at(J, hinge, v(0, -0.6, 3));
  p.ball(J, jaw, v(0, 0, 7), v(16.4, 5.6, 12.8), MUD, { group: 5, tex: (s) => (s.ny < -0.25 ? ember(s, s.x + 4, s.z, 0.6) : warty(15)(s)), clip: (_x, y) => y < 0.6 * K });
  if (q.slide > 0.06) lip(J, jaw, 0.2, 6, 0, 16, 12.4);
  // Rachen, Zähne, Zunge
  const gape = q.slide;
  if (gape > 0.04) {
    const deep = (s: Spot): Col | void => {
      const k = Math.hypot(s.x / (14 * K), (s.z - 2) / (12 * K));
      if (lit > 0 && k < 0.5 + 0.1 * lit) return k < 0.24 ? (lit > 2 ? GALL : GALL2) : k < 0.42 ? GALL3 : GALL4;
      s.l = 0.55 - k * 0.5;
    };
    p.ball(N, neck, v(0, -2.8, 6), v(15.6, 1.3, 11.6), MAW, { group: 7, tex: deep });
    p.ball(J, jaw, v(0, 0.4, 6), v(15, 1, 11), MAW, { group: 7, tex: deep });
    p.ball(N, neck, v(0, -3 - gape * 5, -1.6), v(14, 2 + gape * 7, 3), MAW, { group: 7, tex: (s) => (lit > 0 ? (Math.abs(s.x) < 8 * K ? (lit > 1 ? GALL2 : GALL3) : GALL4) : MAW[1]) });
    for (let i = 0; i < 13; i++) {
      const t = ((i - 6) / 6) * 1.24,
        gap = i === 4 || i === 9;
      const x = Math.sin(t),
        z = Math.cos(t);
      if (!gap) p.limb(at(N, neck, v(x * 15.4, -2.4, 7 + z * 11.6)), at(N, neck, v(x * 15.2, -5.2 - 0.5 * (i & 1), 7 + z * 11.5)), 1.35 * K, 1.1 * K, turn(N, [x, 0, z]), TOOTH, { group: 8 + (i & 1), tex: (s) => void (s.l += s.t > 0.75 ? 0.12 : 0) });
      if (i > 0 && i < 12 && i !== 6) p.limb(at(J, jaw, v(x * 14.6, 0.2, 7 + z * 11)), at(J, jaw, v(x * 14.5, 2.5 + 0.6 * ((i >> 1) & 1), 7 + z * 11)), 1.2 * K, 0.95 * K, turn(J, [x, 0, z]), TOOTH, { group: 48 + (i & 1), tex: (s) => void (s.l -= 0.04) });
    }
  }
  if (q.lr[0] > 0) {
    // (vorn angewachsen, wie bei allen Kröten, breit wie ein Lappen und am Ende gespalten; ist sie tot, hängt sie nur noch)
    const n = 5,
      side = turn(J, [1.5 * K, 0, 0]);
    let a = at(J, jaw, v(0, 1.4, 13));
    let ends: V3[] = [sub(a, side), add(a, side)];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      let d = norm(turn(times(J, rot(q.lr[1] * (0.4 + t), 12 + 30 * t, 0)), [0, 0.12, 1]));
      if (dead || q.hurt > 0) d = norm(add(d, [0, -0.4 - 1.1 * t, 0]));
      a = low(add(a, mul(d, 4 * q.lr[0] * K)), 1.2);
      const w = 1 + (i > 2 ? (i - 2) * 0.75 : 0),
        next: V3[] = [low(sub(a, mul(side, w)), 1), low(add(a, mul(side, w)), 1)];
      next.forEach((e, k) => p.limb(ends[k], e, (2.3 - 0.36 * i) * K, (i === n - 1 ? 0.5 : 2.3 - 0.36 * (i + 1)) * K, turn(J, [0, 1, 0]), MAW, { group: 9, tex: (s) => void (s.l += (s.x * (k ? -1 : 1) > 0.9 * K && i < 4 ? -0.2 : 0) + (noise(i * 3 + Math.floor(s.t * 4), k) > 0.7 ? 0.2 : 0.02)) }));
      ends = next;
    }
  }

  // ================================================================ Kehlsack: dünn wie eine Blase, und darin treibt, was sie nicht verdauen kann
  {
    const r = 0.2 + 0.8 * sac;
    const C = times(N, rot(0, -4 * sac, 0)),
      c = at(J, jaw, v(0, -3.6 - 9 * sac, 7 + 4 * sac));
    const h = v(9 + 9.6 * r, 3.8 + 11 * r, 6.4 + 9 * r);
    if (sac > 0.02 && q.solo !== 3) p.ball(C, c, [0, 0, 0], h, BELLY, { group: 49, tex: (s) => {
      const x = s.x / h[0],
        y = s.y / h[1];
      if (sac < 0.3 || !lit) {
        ember(s, s.x + 2, s.y * 1.4 + 3, 0.5);
        s.l += 0.1 + 0.2 * sac;
        return;
      }
      // das Gesicht der Königstochter: es drückt sich von innen gegen die Haut (von jeder Seite)
      const u = s.nz > 0.35 ? x : (s.z / h[2]) * 1.1,
        a = Math.abs(u + 0.03),
        b = y + 0.02;
      const inHead = Math.hypot(a / 0.5, (b - 0.06) / 0.58) < 1 || (a < 0.26 && b < -0.3 && b > -0.72);
      if (inHead) {
        if (Math.hypot((a - 0.21) / 0.13, (b - 0.08) / 0.15) < 1) return GALL5;
        if (a < 0.06 && b < -0.12 && b > -0.26) return GALL5;
        if (a < 0.13 && b < -0.4 && b > -0.64) return GALL5;
        return GALL4;
      }
      if (Math.abs(Math.sin(Math.atan2(y, x) * 4 + s.f * 5)) < 0.13) return GALL4;
      return s.f > 0.9 ? (lit > 1 ? GALL : GALL2) : s.f > 0.62 ? (lit > 1 ? GALL2 : GALL3) : lit > 1 ? GALL3 : GALL4;
    } });
    // (und zeigt sie einem den Rücken, kommt es von dort)
    p.muzzle = out > 0.5 && sac < 0.2 && gape < 0.35 ? at(H, o, v(0, 17, -4)) : sac > 0.3 && gape < 0.3 ? at(C, c, [0, 0, h[2] * 0.9]) : at(N, neck, v(0, -5, 17));
  }

  // ================================================================ Augen: zwei Kuppeln, die Pupille liegt quer. Beim Schlucken drückt sie sie in den Schädel
  for (const s of [1, -1] as const) {
    const gone = torn && s > 0;
    const e = at(N, neck, v(10.6 * s, 7.6 - 5.2 * sunk, 7.4));
    const E = times(N, rot(30 * s, -8, 0));
    p.ball(E, e, [0, 0, 0], v(5.4, 5.2, 5.4), MUD, { group: 40, tex: warty(16) });
    if (gone) {
      // eins hängt ihr am Nerv über die Lippe
      p.ball(E, e, v(0, 0.4, 2.4), v(3.9, 3.6, 3.6), MAW, { group: 41, tex: (t) => MAW[t.f > 0.8 ? 0 : 2] });
      const a = at(E, e, v(0, -1, 5)),
        b = at(N, neck, v(13.6, -4, 17)),
        c = add(b, add(v(0.6 * si(q.wave), -6, 0), mul(q.wind, 2)));
      if (q.solo !== 4 || q.shells < 6) {
        p.limb(a, b, 0.75 * K, 0.6 * K, [0, 0, 1], MAW, { group: 42, tex: (t) => void (t.l += 0.1) });
        p.limb(b, low(c, 3), 0.6 * K, 0.6 * K, [0, 0, 1], MAW, { group: 42, tex: (t) => void (t.l += 0.1) });
        p.ball(times(N, rot(10, 30 + 14 * si(q.wave, 0.2), 0)), low(c, 3), [0, 0, 0], v(3.4, 3.4, 3.4), DROWNED, { group: 43, tex: (t) => (t.nz > 0.6 ? (Math.abs(t.y) < 1.1 && Math.abs(t.x) < 2.6 ? PUPIL : dead ? GOLD[2] : AMBER2) : void (t.l += 0.1)) });
      }
      continue;
    }
    const lid = Math.max(q.lr[2], sunk * 0.7, dead ? 0.55 : 0);
    p.ball(E, e, v(0, 0.6, 1.4), v(4.5, 4.3, 4.6), GOLD, { group: 41, tex: (t) => {
      const y = t.y / K,
        x = t.x / K - q.gr[2] * 1.4;
      if (y > 3.6 - 6.4 * lid) {
        t.ramp = MUD;
        t.l += 0.04;
        return;
      }
      if (t.nz > 0.3 && Math.abs(y + 0.2) < 1 && Math.abs(x) < 3.2) return PUPIL;
      if (dead) {
        t.l -= 0.2;
        return;
      }
      if (x < -1.2 && y > 1 && t.nz > 0.4) return 0xfff2c0;
      return t.f > 0.62 ? AMBER : AMBER2;
    } });
  }

  // ================================================================ Schleim: Fäden zwischen den Kiefern, Tropfen vom Kinn
  if (gape > 0.3 && !dead) for (let i = 0; i < 4; i++) {
    const x = [-9, -3.4, 4.6, 10][i],
      z = 7 + Math.sqrt(1 - (x / 17) ** 2) * 12;
    p.limb(at(N, neck, v(x, -4.6, z)), at(J, jaw, v(x * 0.94 + si(q.wave, i * 0.3), 1.4, z - 0.6)), 0.45 * K, 0.35 * K, [0, 0, 1], BROTH, { group: 50, tex: () => (lit > 1 ? GALL2 : BROTH[5]) });
  }

  // ================================================================ Was sie trifft
  const hit = at(H, o, v(-8, 4, 18));
  if (q.hurt > 0) {
    p.wounds.push({ at: hit, r: q.hurt });
    if (q.hurt > 3) p.wounds.push({ at: at(H, o, v(19, 0, 2)), r: q.hurt * 0.9 }, { at: at(H, o, v(-18, 3, -6)), r: q.hurt * 0.8 });
  }
  if (torn) p.wounds.push({ at: at(H, o, v(-15, 4, -8)), r: 4 }, { at: at(H, o, v(15, 7, -4)), r: 3.4 }, { at: at(N, neck, v(8, 4, 16)), r: 2.6 });
  if (q.spray > 0) spray(p, H, hit, q.spray);
}

// ---------------------------------------------------------------- Was sie speit

/** Galle im Flug (f = 0..7, gp = wohin sie fliegt): eine Blase, darin dreht sich einer aus der Brut */
function glob(p: Puppet, q: Pose): Puppet {
  const f = q.shells / 8,
    R = 12 * K,
    wob = 0.1 * si(f * 2);
  const skin = (s: Spot): Col => (s.f > 0.93 ? GALL3 : s.f > 0.45 ? GALL4 : GALL3);
  p.ball(rot(f * 360, 40 * si(f), 0), [0, 0, 0], [0, 0, 0], [R * (1 + wob), R * (1 - wob), R * (1 + wob * 0.5)], BROTH, { group: 1, tex: (s) => {
    // (das Gesicht scheint durch, von beiden Seiten)
    const M = Math.abs(s.x / R),
      y = s.y / R;
    if (Math.hypot(M / 0.6, y / 0.68) < 1) {
      if (Math.hypot((M - 0.26) / 0.17, (y - 0.1) / 0.2) < 1 || (M < 0.17 && y < -0.24 && y > -0.56)) return GALL5;
      return s.f > 0.6 ? GALL2 : GALL3;
    }
    return skin(s);
  } });
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + f * TAU,
      d = R * (1.12 + 0.36 * ((f * 2 + i * 0.37) % 1));
    const c: V3 = [Math.cos(a) * d * 0.7, Math.sin(a) * d * 0.7 + 1, -Math.abs(Math.sin(a * 1.7)) * 4];
    p.ball(rot(0, 0, 0), c, [0, 0, 0], [2.8 - i * 0.3, 2.8 - i * 0.3, 2.4], BROTH, { group: 2, tex: skin });
  }
  return p;
}

// ---------------------------------------------------------------- Was von ihr abfällt

/** Bei halbem Leben: Die Krone reißt ab, und aus den Waben fällt, was noch nicht so weit war */
function lost(p: Puppet, q: Pose): Puppet {
  const t = q.shells;
  const c = toss(v(-2, 42, 16), [-3.4, 9, 2.4], 1, t);
  const rest = c.k >= 1;
  crown(p, rest ? rot(40, 62, 14) : rot(t * 34, -14 + t * 47, t * 22), rest ? [c.at[0], 4.4 * K, c.at[2]] : c.at);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.4;
    const o = toss(v(8 * Math.cos(a), 30, -8 + 7 * Math.sin(a)), [4.2 * Math.cos(a), 6 + 3 * noise(i, 1), 3.4 * Math.sin(a)], 2.6, t - (i % 3) * 0.5);
    const down = o.k >= 1;
    // (sie zappeln noch, ein bisschen)
    const w = down ? 0.25 * si(t / 6, i * 0.3) * clamp01((11 - t) / 5) : t / 5 + i * 0.2;
    brat(p, down ? times(rot(i * 63, -24, 0), rot(0, 0, 50 * (i & 1 ? 1 : -1))) : rot(i * 63 + t * 30, t * 40, i * 30), o.at, 2.8 * K, w, 1, down ? 0.7 : 0.9);
  }
  if (t < 4) for (let i = 0; i < 12; i++) p.drops.push({ at: add(v(0, 32 - t * 2, -6), [Math.cos(i * 2.4) * (4 + t * 5), 4 + 9 * noise(i, 2) - t * t, Math.sin(i * 2.4) * (4 + t * 4)]), size: i % 3 ? 1 : 2 });
  return p;
}

/** Der Kehlsack ist geplatzt: Fetzen, ein Schwall Galle, und heraus fallen die Kugel und die Königstochter */
function popped(p: Puppet, q: Pose, F: Frame): void {
  const { N, J, hinge, H } = F,
    t = q.shells;
  const c = at(J, hinge, v(0, -5, 12));
  for (let i = 0; i < 7; i++) {
    const a = ((i - 3) / 3) * 1.5;
    const r = at(J, hinge, v(Math.sin(a) * 13, -3.6, 9 + Math.cos(a) * 9)),
      fly = Math.max(0, 1 - t / 4),
      e = low(add(r, add(turn(N, v(Math.sin(a) * 9 * fly, -6 + 13 * fly, 3 + Math.cos(a) * 9 * fly)), [0.8 * si(t / 4, i * 0.2), 0, 0])), 1);
    p.limb(r, e, 2.4 * K, 0.5 * K, turn(N, [0, 0, 1]), BELLY, { group: 230, tex: (s) => (t < 3 && s.t > 0.6 ? GALL3 : ember(s, s.t * 9 + i * 3, i, 0.2)) });
  }
  if (t < 5) for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      r = (5 + 6 * t) * (0.4 + 0.6 * noise(i, 5));
    p.drops.push({ at: add(c, turn(H, [Math.cos(a) * r, 5 * t * noise(i, 6) - 1.7 * t * t + Math.sin(a) * r * 0.4, 6 + r * 0.7])), size: i % 3 ? 1 : 2 });
  }
  const b = toss(add(c, v(3, 0, 8)), [2.6, 5, 5.4], 4.4 * K, t);
  p.ball(rot(20, t * 50 * (b.k < 1 ? 1 : 0) + 20, 14), b.at, [0, 0, 0], v(4.4, 4.4, 4.4), GOLD, { group: 231, tex: gilt });
  const s = toss(add(c, v(-4, -1, 7)), [-3, 3.6, 4], 4.6 * K, t);
  relic(p, s.k < 1 ? rot(-20 + t * 16, t * 44, 20) : rot(-24, -10, 34), s.at, 0.94 * K, s.k < 1 ? t / 6 : 0.3);
}

/** Die Brut schlüpft: erst einer, dann alle. Sie kriechen davon, kommen aber nicht weit */
function hatched(p: Puppet, q: Pose, F: Frame): void {
  const { H, o } = F,
    t = q.shells;
  COMB.forEach(([x, z, stays], i) => {
    if (q.worn && !stays) return;
    const born = 2 + (i % 5),
      u = t - born;
    if (u <= 0) return;
    const a = Math.atan2(x + 0.01, z + 2),
      go = Math.min(u, 9 - (i % 3)) / 9;
    const r = 12 + 25 * ease(go) + 3 * noise(i, 8);
    const from = at(H, o, v(x, 14, z));
    const c: V3 = mix(from, [o[0] + Math.sin(a) * r * K, 2.7 * K, o[2] + Math.cos(a) * r * 0.8 * K], ease(u / 3));
    if (u < 3) c[1] += 7 * Math.sin((Math.PI * u) / 3);
    const live = t < 14;
    brat(p, times(rot((a * 180) / Math.PI + 14 * si(t / 5, i * 0.3), live ? -16 : 24, 0), rot(0, 0, live ? 0 : 60 * (i & 1 ? 1 : -1))), c, 2.7 * K, live ? t / 3 + i * 0.3 : 0.1 * i, 1.1, live ? 0.6 : 0.3);
  });
}

/** Es zerreißt sie: Beine, Hände, das Maul, die Krone, die Kugel – und ein Regen aus kleinen Köpfen */
function burst(p: Puppet, q: Pose, F: Frame): Puppet {
  const t = q.shells,
    { o } = F;
  const spin = (i: number, k: number): number => (k < 1 ? t * (28 + 9 * i) : (28 + 9 * i) * 5);
  F.hind.forEach((l, i) => {
    const c = toss(l.b, [l.s * 5, 9 - i, -3.6 - i], 3.4 * K, t);
    const M = times(rot(l.s * 60 + spin(i, c.k), c.k < 1 ? t * 30 : 0, 0), rot(0, 90, 0));
    const a = low(at(M, c.at, v(0, -12, 0)), 3),
      b = low(at(M, c.at, v(0, 3, c.k < 1 ? 6 : 0)), 3.4),
      e = low(at(M, c.at, v(l.s * 9, 13, 0)), 2);
    p.limb(a, b, 6 * K, 4.6 * K, [0, 1, 0], MUD, { group: 10 + i * 8, tex: (s) => (s.ny < -0.45 && s.t < 0.1 ? stump(s) : s.nz < -0.2 ? ember(s, s.t * 16, s.x) : warty(2 + i)(s)) });
    p.limb(b, e, 4.4 * K, 2.6 * K, [0, 1, 0], MUD, { group: 11 + i * 8, tex: warty(3 + i) });
    flipper(p, { ...l, c: e, T: times(rot(l.s * 40 + spin(i, c.k), 0, 0), rot(0, c.k < 1 ? 30 : 0, 0)) }, 12 + i * 8, 1.3);
  });
  F.fore.forEach((l, i) => {
    const c = toss(l.c, [l.s * 4.4, 10 + i * 1.6, 5 - i * 2], 2 * K, t);
    const T = rot(l.s * 50 + spin(i + 2, c.k), c.k < 1 ? t * 44 : 176, 0);
    const e = low(at(T, c.at, v(0, 0, -9)), 2);
    p.limb(e, c.at, 3 * K, 1.9 * K, [0, 1, 0], MUD, { group: 30 + i * 8, tex: (s) => (s.ny < -0.45 && s.t < 0.1 ? stump(s) : void (s.t > 0.4 ? (s.ramp = DROWNED) : warty(10)(s))) });
    hand(p, { ...l, c: c.at, T }, 32 + i * 8, 0.7);
  });
  // der Oberkiefer mit einem Auge
  {
    const c = toss(F.neck, [-1.4, 11, 3], 5 * K, t);
    const M = c.k < 1 ? rot(t * 18, -t * 38, t * 14) : rot(150, -8, 10);
    p.ball(M, c.at, [0, 0, 0], v(16, 7.4, 12), MUD, { group: 3, clip: (_x, y) => y > -2 * K, tex: (s) => (s.ny < -0.3 ? MAW[2] : warty(14)(s)) });
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.3;
      if (i !== 3) p.limb(at(M, c.at, v(Math.sin(a) * 14, -1.6, Math.cos(a) * 10)), at(M, c.at, v(Math.sin(a) * 14, -4.4, Math.cos(a) * 10)), 1.3 * K, 1 * K, turn(M, [0, 0, 1]), TOOTH, { group: 8 });
    }
    for (const s of [1, -1]) p.ball(M, at(M, c.at, v(9.6 * s, 5.6, 2)), [0, 0, 0], v(4.8, 4.8, 4.8), GOLD, { group: 41, tex: (e) => (Math.abs(e.y) < 1.1 && e.nz > 0.2 ? PUPIL : e.y > 2 * K || (s > 0 && q.worn) ? void (e.ramp = MUD) : void (e.l -= 0.2)) });
  }
  // Fetzen vom Rücken, die Waben noch darin
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3,
      c = toss(add(o, v(9 * Math.cos(a), 4, 9 * Math.sin(a))), [5.6 * Math.cos(a), 6 + 4 * noise(i, 3), 4.4 * Math.sin(a)], 1.6 * K, t);
    const M = c.k < 1 ? rot(i * 50 + t * 33, t * 41, i * 40) : rot(i * 50, 0, 0);
    const big = 4.6 + 3 * noise(i, 4);
    p.ball(M, c.at, [0, 0, 0], v(big, 1.7, big * 0.8), MUD, { group: 100 + i, tex: (s) => (s.ny < -0.2 ? (noise(Math.floor(s.x * 0.6 + 30), Math.floor(s.z * 0.6 + 30)) > 0.6 ? BROTH[2] : MAW[2]) : Math.hypot(s.x, s.z) < 2 * K ? DEEP[0] : i & 1 ? warty(i)(s) : ember(s, s.x + i * 7, s.z)) });
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      c = toss(add(o, v(6 * Math.cos(a), 12, -4 + 6 * Math.sin(a))), [5.4 * Math.cos(a), 7.6 + 5 * noise(i, 6), 4.6 * Math.sin(a)], 2.6 * K, t);
    brat(p, c.k < 1 ? rot(i * 70 + t * 40, t * 50, 0) : times(rot(i * 70, -20, 0), rot(0, 0, 60 * (i & 1 ? 1 : -1))), c.at, 2.7 * K, i * 0.3 + (c.k < 1 ? t / 3 : 0), 1, 0.8);
  }
  const b = toss(add(o, v(2, 2, 6)), [2, 8, 6.2], 4.4 * K, t);
  p.ball(rot(20, b.k < 1 ? t * 50 : 30, 14), b.at, [0, 0, 0], v(4.4, 4.4, 4.4), GOLD, { group: 231, tex: gilt });
  if (!q.worn) {
    const c = toss(add(F.neck, v(0, 10, 0)), [-4, 10.5, -1.6], 1, t);
    crown(p, c.k < 1 ? rot(t * 34, t * 47, t * 22) : rot(120, 62, 14), c.k < 1 ? c.at : [c.at[0], 4.4 * K, c.at[2]]);
  }
  if (t < 7) for (let i = 0; i < 40; i++) {
    const a = i * 2.4,
      r = (6 + 6.4 * t) * (0.3 + 0.7 * noise(i, 5));
    const y = o[1] + (4 + 9 * noise(i, 6)) * t - 1.3 * t * t;
    if (y > 0) p.drops.push({ at: [o[0] + Math.cos(a) * r, y, o[2] + Math.sin(a) * r * 0.7], size: i % 3 ? 1 : 2 });
  }
  return p;
}

// ---------------------------------------------------------------- Bewegungen

/** Sie hockt: vorn auf den Händen, hinten auf den Schenkeln, und die Kehle geht auf und ab */
const squat = (...o: Part[]): Pose =>
  pose(
    {
      hip: [0, 19, 0],
      hr: [0, -15, 0],
      nr: [0, 9, 0],
      fl: [18, 2.2, -9],
      fr: [-18, 2.2, -9],
      tl: [34, 0, 0],
      tr: [-34, 0, 0],
      fm: 0,
      kl: [0.8, 0.55, 0.75],
      kr: [-0.8, 0.55, 0.75],
      hl: [16.5, 2, 18],
      hd: [-16.5, 2, 18],
      el: [-26, 0, 0],
      er: [26, 0, 0],
      hm: 0,
      al: 0,
      ar: 0,
      lp: [0.12, 0, 0],
      lr: [0, 0, 0],
      gr: [0, 0, 0],
      slide: 0,
      fire: 0,
      wind: [0, 0, 0],
      wave: 0,
    },
    ...o,
  );

/** Wache: 0–3 die Kehle pumpt, 4 sie leckt sich über das eigene Auge, 5 sie ruft: unk */
const guard = (f: number): Pose => {
  const b = [0, 0.7, 1, 0.4, 0.3, 0.6][f];
  const o: Part = { hip: [0, 19 + 0.5 * b, 0], gr: [0, b, 0], lp: [0.08 + 0.12 * b, 0.1 * b, 0], wave: f / 4 };
  if (f === 4) return squat(o, { nr: [-8, 4, -8], slide: 0.24, lr: [1, 74, 0.25], lp: [0.1, 0.1, 0.2] });
  if (f === 5) return squat(o, { hip: [0, 20, -1], hr: [0, -21, 0], nr: [0, 4, 0], lp: [0.6, 0.35, 0.1], lr: [0, 0, 0.5] });
  return squat(o);
};

/** Bahn von Hand oder Fuß im Kriechen: so lange steht er, so weit greift er aus. [nach vorn, Höhe, Neigung] */
const tread = (ph: number, duty: number, reach: number, lift: number): V3 => {
  ph -= Math.floor(ph);
  if (ph < duty) return [reach * (1 - (2 * ph) / duty), 0, 16 * Math.max(0, ph / duty - 0.6)];
  const u = (ph - duty) / (1 - duty),
    m = u * u * (3 - 2 * u);
  return [reach * (2 * m - 1), lift * Math.sin(Math.PI * u), 30 * Math.sin(Math.PI * u)];
};
/** Sie kriecht, über Kreuz, und der Bauch schleift dabei von einer Seite zur anderen. look = so weit dreht sie den Kopf (Grad) */
const crawl = (ph: number, look = 0): Pose => {
  const s = si(ph),
    c = Math.cos(ph * 2 * TAU);
  const [a, b, d, e] = [0, 0.5, 0.55, 0.05].map((o, i) => tread(ph + o, 0.62, i < 2 ? 10.5 : 10, i < 2 ? 5 : 7));
  return squat({
    hip: [1.6 * s, 18.4 + 0.7 * c, 0],
    hr: [-6 * s, -11 + 1.4 * c, 5 * s],
    nr: [5 * s + look, 8, -3 * s - look * 0.12],
    fl: [18 + 1.5 * (a[1] / 5), 2.2 + a[1], -9 + a[0]],
    fr: [-18 - 1.5 * (b[1] / 5), 2.2 + b[1], -9 + b[0]],
    tl: [30, a[2], 0],
    tr: [-30, b[2], 0],
    hl: [16.5 + 1.4 * (d[1] / 7), 2 + d[1], 17 + d[0]],
    hd: [-16.5 - 1.4 * (e[1] / 7), 2 + e[1], 17 + e[0]],
    el: [-22, d[2], 0],
    er: [22, e[2], 0],
    lp: [0.14 + 0.08 * c, 0.12, 0],
    gr: [0, 0.6 * c, look ? Math.sign(look) * 0.8 : 0],
    wave: ph,
  });
};
/** Ein Satz: sie landet auf den Händen, der Hintern kommt nach, sie duckt sich und stößt sich wieder ab. Die Spalten: Höhe, vor, Nick; Fuß vor, hoch, Neigung; Hand vor, hoch, Neigung; Kopf; Maul; Köpfe */
const HOP = [
  [0, 22, 3, 14, -12, 9, 34, 26, 0.4, 0, -14, 0.25, 0.7],
  [0.13, 17.4, 2, 2, 6, 0.4, 4, 17, 0, 0, 4, 0.05, 0.3],
  [0.28, 15.4, 1, -8, -2, 0, 0, 10, 0, 6, 9, 0, 0],
  [0.42, 19, 2, -24, -13, 0.6, 14, 6, 2.5, 44, 12, 0, 0.1],
  [0.52, 27, 3, -24, -26, 5, 62, 8, 9, 70, 10, 0.12, 0.4],
  [0.68, 33, 2, -7, -33, 17, 84, 16, 17, 40, 2, 0.3, 0.9],
  [0.86, 29.5, 2, 9, -24, 17, 62, 27, 10, 8, -8, 0.36, 1],
];
const hop = (ph: number): Pose => {
  const [y, z, p, fz, fy, fp, hz, hy, hp, n, g, out] = loop(HOP, ph);
  const air = clamp01((y - 20) / 10);
  return squat({
    hip: [0, y, z],
    hr: [0, p, 0],
    nr: [0, n, 0],
    fl: [18 - 5 * air, 2.2 + Math.max(0, fy), fz],
    fr: [-18 + 5 * air, 2.2 + Math.max(0, fy) + 1.4 * air, fz + 2 * air],
    tl: [34 - 22 * air, fp, 0],
    tr: [-34 + 22 * air, fp - 6 * air, 0],
    hl: [16 + 2 * air, 2 + Math.max(0, hy), hz],
    hd: [-16 - 2 * air, 2 + Math.max(0, hy) + 1.6 * air, hz - 2 * air],
    el: [-26 + 20 * air, hp, 0],
    er: [26 - 20 * air, hp, 0],
    lp: [0.1 + 0.2 * (1 - air), clamp01(out), 0.3 * (1 - air) * (ph < 0.3 ? 1 : 0)],
    slide: clamp01(g),
    wind: [0, 0.5 * air, -0.8 * air],
    wave: ph * 2,
  });
};

/** ... und steht einer vor ihr: sie wiegt sich, und die Köpfe tuscheln */
const wait_ = (f: number): Pose => squat({ hip: [0.8 * si(f / 4), 19.4, 0], hr: [2 * si(f / 4), -17, 2 * si(f / 4)], nr: [0, 8, 0], lp: [0.12 + 0.12 * (f & 1), 0.45, 0], gr: [0, si(f / 4, 0.25), 0.7 * si(f / 4)], lr: [0, 0, f === 3 ? 0.9 : 0], wave: f / 4 });

// ---- Sie holt Galle hoch. Einmal im Sitzen: die Kehle wird zum Ballon ...
const FILL = [0.15, 0.26, 0.5, 0.72, 0.88, 0.97, 1.04, 0.94];
const swell = (f: number): Pose => {
  const s = FILL[f],
    j = f > 5 ? (f & 1 ? 1 : -1) : 0;
  return squat({
    hip: [0.5 * j, f === 0 ? 16 : 18 + 3.4 * s, -2 - 3 * s],
    hr: [0, f === 0 ? -4 : -12 - 17 * s, 1.4 * j],
    nr: [2 * j, f === 0 ? 14 : 8 - 2 * s, 0],
    hl: [18, 2, 17],
    hd: [-18, 2, 17],
    lp: [s, f === 0 ? 0 : clamp01((s - 0.1) * 1.3), f === 1 ? 1 : f === 2 ? 0.75 : 0.35],
    lr: [0, 0, f > 1 ? 0.35 : 0.8],
    fire: f < 2 ? 0 : f < 4 ? 1 : f < 6 ? 2 : 3,
    wave: f * 0.31,
  });
};
/** ... und dann reißt es ihr das Maul auf */
const SPIT = squat({ hip: [0, 22, 4], hr: [0, -30, 0], nr: [0, -4, 0], hl: [17, 2, 19], hd: [-17, 2, 19], lp: [0.3, 1, 0.9], lr: [0.7, 0, 0.9], slide: 1, fire: 3, spray: 0, wind: [0, 0.4, 0.6], wave: 0.1 });
const SPENT = squat({ hip: [0, 16.4, 3], hr: [0, -4, 0], nr: [0, 14, 0], lp: [0.04, 0.5, 0.6], lr: [1, 8, 0.7], slide: 0.7, fire: 1, wave: 0.5 });
/** sie schluckt nach: die Augen drücken es hinunter */
const GULP = squat({ hip: [0, 18, 0], hr: [0, -13, 0], nr: [0, 12, 0], lp: [0.22, 0.2, 1], lr: [0, 0, 1], slide: 0.04, wave: 0.8 });

// ---- Oder sie richtet sich auf wie ein Mensch und reißt sich mit beiden Händen das Maul auf
const rear = (f: number): Pose => {
  const u = ease([0.1, 0.4, 0.75, 1, 1, 1, 1, 1][f]),
    g = [0, 0, 0.1, 0.4, 0.7, 0.86, 1, 0.9][f],
    j = f > 5 ? (f & 1 ? 1 : -1) : 0;
  return squat({
    hip: [0.5 * j, 19 + 6 * u, -1 - 4 * u],
    hr: [0, -15 - 46 * u, 1.6 * j],
    nr: [2 * j, 9 + 40 * u - 10 * g, 0],
    fl: [19, 2.2, -4],
    fr: [-19, 2.2, -4],
    hl: f < 2 ? [17, 6 + 12 * u, 19] : [16, 34, 14],
    hd: f < 2 ? [-17, 6 + 12 * u, 19] : [-16, 34, 14],
    al: f > 1 ? 1 : 0,
    ar: f > 1 ? 1 : 0,
    lp: [[0.15, 0.3, 0.42, 0.5, 0.56, 0.6, 0.66, 0.58][f], u, 0.6 * (1 - u)],
    lr: [0, 0, 0.3],
    slide: g,
    fire: f < 2 ? 0 : f < 4 ? 1 : f < 6 ? 2 : 3,
    wave: f * 0.31,
  });
};
const HEAVE = squat({ hip: [0, 24, 5], hr: [0, -38, 0], nr: [0, 10, 0], fl: [19, 2.2, -4], fr: [-19, 2.2, -4], al: 1, ar: 1, lp: [0.16, 1, 0.9], lr: [0.8, 0, 0.9], slide: 1.1, fire: 3, wind: [0, 0.4, 0.6], wave: 0.1 });
const HEAVED = squat({ hip: [0, 20, 5], hr: [0, -12, 0], nr: [0, 12, 0], hl: [18, 6, 24], hd: [-18, 9, 25], el: [-10, -30, 0], er: [10, -34, 0], lp: [0.04, 0.6, 0.6], lr: [1, -10, 0.7], slide: 0.8, fire: 1, wave: 0.5 });

// ---- Oder sie dreht einem den Rücken zu, macht ihn breit, und die Köpfe besorgen es
const moon = (f: number): Pose => {
  const u = ease([0.15, 0.45, 0.8, 1, 1, 1, 1, 1][f]),
    j = f > 5 ? (f & 1 ? 1 : -1) : 0;
  return squat({
    hip: [0.6 * j, 19 + 3 * u, 2 + 2 * u],
    hr: [0, -15 - 21 * u, 2.4 * j],
    nr: [0, 9 + 42 * u, 3 * j],
    hl: [19, 2, 19],
    hd: [-19, 2, 19],
    lp: [0.1, [0.15, 0.4, 0.7, 0.9, 1, 1.1, 1.24, 1.05][f], 0.3],
    lr: [0, 0, 0.8],
    fire: f < 1 ? 0 : f < 3 ? 1 : f < 6 ? 2 : 3,
    gr: [0, f > 3 ? 1.6 : u, 0],
    wave: f * 0.29,
  });
};
const BUCK = squat({ hip: [0, 23, -3], hr: [0, -52, 0], nr: [0, 30, 0], hl: [19, 12, 17], hd: [-19, 14, 16], lp: [0.05, 1.5, 0.8], lr: [0, 0, 1], slide: 0.3, fire: 3, gr: [0, 2, 0], wave: 0.2 });
const BUCKED = squat({ hip: [0, 16, 2], hr: [0, 4, 0], nr: [0, 0, 0], lp: [0.1, 0.4, 0.3], lr: [0, 0, 0.6], fire: 1, gr: [0, -1.4, 0], wave: 0.6 });

/** Zugeschlagen in sechs Bildern: der Schwall, der Rückstoß, und dann sitzt sie wieder da */
const blow = (a: Pose, b: Pose, c: Pose, z: Pose): Pose[] => [a, pose(a, { fire: 2, wave: 0.3, slide: a.slide * 0.9 }), between(a, b, 0.7), b, c, z];

/** Benommen: der Unkenreflex. Sie biegt sich durch, dreht die Handflächen nach oben, kneift die Augen zu und zeigt, wie giftig sie ist */
const reflex = (f: number): Pose => {
  const ph = f / 8;
  return squat({
    hip: [2 * si(ph), 12.6 + 0.6 * si(2 * ph), 0],
    hr: [6 * si(ph), 6, 5 * si(ph, 0.1)],
    nr: [8 * si(ph, 0.2), -44 + 4 * si(2 * ph), 6 * si(ph)],
    fl: [22, 13 + 2 * si(ph), -17],
    fr: [-22, 13 + 2 * si(ph, 0.5), -17],
    tl: [40, -30, 100],
    tr: [-40, -30, -100],
    hl: [22, 15 + 2 * si(ph, 0.2), 20],
    hd: [-22, 15 + 2 * si(ph, 0.7), 20],
    el: [10, -40, 170],
    er: [-10, -40, -170],
    lp: [0.24 + 0.1 * si(2 * ph), 0.7, 0.6],
    lr: [0.6, 30 * si(ph), 1],
    slide: 0.2,
    wave: ph,
  });
};
/** Die Krone ist ab, der Rücken aufgeplatzt: sie bäumt sich auf, schüttelt sich und brüllt mit allen Mäulern, die sie noch hat */
const shriek = (f: number): Pose => {
  const s = f & 1 ? 1 : -1,
    k = 1 - f / 9;
  return squat({
    hip: [s * 1.6 * k, 21 + 3 * k, -3 * k],
    hr: [s * 9 * k, -20 - 20 * k, s * 9 * k],
    nr: [s * 14 * k, 12 * k, s * 12 * k],
    hl: [17, 2 + (f < 3 ? 16 - f * 5 : 0), 20],
    hd: [-17, 2 + (f < 2 ? 12 - f * 6 : 0), 20],
    lp: [0.1, 0.5 + 0.5 * k, 0],
    lr: [0.4 * k, 20 * s, 0.2],
    slide: 0.95 * k + 0.1,
    fire: 1,
    wind: [s * k, 0.6 * k, 0],
    wave: f * 0.4,
  });
};

// ---- Treffer: rechte Schulter, linke Flanke, in den Bauch
const RIGHT = squat({ hip: [2, 17.6, -4], hr: [-20, -12, 12], nr: [-16, 0, 8], hd: [-15, 9, 14], hl: [20, 2, 13], slide: 0.5, lp: [0.1, 0.8, 0.5], lr: [0.3, -30, 0.7], wind: [0.7, 0.4, 0.4], hurt: 3.4, wave: 0.2 });
const LEFT = squat({ hip: [-2, 17.6, -4], hr: [20, -12, -12], nr: [16, 0, -8], hl: [15, 9, 14], hd: [-20, 2, 13], slide: 0.5, lp: [0.1, 0.8, 0.5], lr: [0.3, 30, 0.7], wind: [-0.7, 0.4, 0.4], hurt: 3.4, wave: 0.6 });
const GUT = squat({ hip: [0, 24, -8], hr: [0, -44, 0], nr: [0, 34, 0], hl: [19, 14, 16], hd: [-19, 16, 15], fl: [19, 2.2, -8], fr: [-19, 2.2, -8], slide: 0.8, lp: [0.3, 1, 0.8], lr: [0.7, 0, 1], wind: [0, 0.6, 0.6], hurt: 3.8, wave: 0.4 });

// ---------------------------------------------------------------- Sterben
// (die Glieder hängen von Anfang an am Leib: so lässt sie sich drehen, wie man will)
const DEAD: Part = { fm: 1, hm: 1, fire: 0, lp: [0.05, 0.4, 0.2], lr: [0.5, 14, 0.5] };
const SPLAY: Part = { fl: [21, 9, -16], fr: [-22, 8, -14], tl: [40, -40, 0], tr: [-50, -50, 0], hl: [22, 8, 17], hd: [-21, 9, 19], el: [10, -60, 0], er: [-20, -70, 0] };
/** Rücklings: es wirft sie um, sie strampelt noch, und dann liegt sie da und zeigt die Glut auf ihrem Bauch */
const OVER: Key[] = [
  [0, squat(DEAD, { hip: [0, 23, -6], hr: [0, -46, 0], nr: [0, 10, 0], fl: [18, -18, -2], fr: [-18, -18, -2], hl: [19, -3, 18], hd: [-19, -1, 18], slide: 0.7, hurt: 3.6, spray: 0.8, wind: [0, 0.6, 0.8], wave: 0.1 })],
  [1.4, squat(DEAD, { hip: [0, 24, -14], hr: [2, -98, 6], nr: [0, -10, 0], fl: [19, -17, 3], fr: [-19, -18, 0], hl: [21, 2, 18], hd: [-21, 4, 17], slide: 0.9, hurt: 4.2, spray: 1.2, wind: [0, 1, 0.8], wave: 0.4 })],
  [2.8, squat(DEAD, { hip: [0, 14, -20], hr: [4, -160, 4], nr: [0, -14, 0], fl: [21, -9, -8], fr: [-21, -12, -14], tl: [30, 40, 0], tr: [-30, 60, 0], hl: [21, -10, 14], hd: [-21, -8, 16], slide: 0.6, hurt: 4.8, spray: 0.4, wind: [0, 1, 0], wave: 0.7 })],
  [4, squat(DEAD, { hip: [0, 11.4, -21], hr: [5, -184, -3], nr: [0, -4, 0], fl: [20, -14, -14], fr: [-19, -8, -4], tl: [30, 70, 0], tr: [-30, 20, 0], hl: [19, -14, 10], hd: [-22, -8, 18], slide: 0.3, hurt: 5.2, wave: 0.9 })],
  [5.4, squat(DEAD, { hip: [0, 11.4, -21], hr: [5, -178, 4], nr: [0, -8, 0], fl: [19, -8, -5], fr: [-20, -14, -15], tl: [30, 20, 0], tr: [-30, 70, 0], hl: [22, -7, 18], hd: [-19, -14, 10], slide: 0.7, hurt: 5.4, wave: 1.1 })],
  [6.8, squat(DEAD, { off: 1, hip: [0, 11, -21], hr: [6, -180, 0], nr: [0, -8, 0], fl: [21, -9, -9], fr: [-21, -9, -11], tl: [40, 40, 0], tr: [-40, 46, 0], hl: [21, -9, 14], hd: [-21, -9, 13], lp: [0.03, 0.1, 0.2], slide: 0.45, lr: [0.9, 20, 0.5], hurt: 5.6, wave: 1.2 })],
  [8.4, squat(DEAD, { off: 1, hip: [0, 10.4, -21], hr: [6, -180, 0], nr: [0, -10, 0], fl: [24, -2, -12], fr: [-24, -1, -14], tl: [50, 20, 0], tr: [-50, 24, 0], hl: [24, -1, 15], hd: [-24, 0, 14], lp: [0.03, 0, 0.2], slide: 0.5, lr: [1, 24, 0.5], hurt: 5.8, wave: 1.3 })],
];
/** Ihr geht die Luft aus: sie sackt zusammen wie ein Weinschlauch, bis nur noch die Augen und die Krone herausstehen */
const SAG: Key[] = [
  [0, squat({ hip: [0, 20, -3], hr: [0, -24, 0], nr: [0, 16, 0], slide: 0.8, lp: [0.5, 0.9, 0.3], lr: [0.5, 0, 0.6], fire: 1, hurt: 3.8, spray: 0.7, wave: 0.1 })],
  [1.6, squat({ hip: [0, 16, 0], hr: [0, -8, 0], nr: [0, 4, 0], hl: [20, 2, 20], hd: [-20, 2, 20], slide: 0.4, lp: [0.75, 0.6, 0], lr: [0, 0, 0.2], fire: 1, gr: [0.05, 1, 0], hurt: 4.4, wave: 0.4 })],
  [3.4, squat({ hip: [0, 14, 1], hr: [0, 0, 4], nr: [0, 2, 0], hl: [23, 2, 22], hd: [-22, 2, 23], fl: [23, 2.2, -13], fr: [-23, 2.2, -12], slide: 0.5, lp: [0.3, 0.3, 0.4], lr: [0.6, 14, 0.5], fire: 1, gr: [0.3, -1, 0], hurt: 5, wave: 0.7 })],
  [5.4, squat({ off: 1, hip: [0, 13, 2], hr: [0, 2, 3], nr: [0, 0, 4], hl: [25, 2, 23], hd: [-24, 2, 25], fl: [26, 2.2, -16], fr: [-26, 2.2, -15], tl: [60, 0, 0], tr: [-60, 0, 0], slide: 0.36, lp: [0.1, 0.1, 0.5], lr: [0.9, 18, 0.7], gr: [0.62, -1, 0], hurt: 5.4, wave: 0.9 })],
  [7.4, squat({ off: 1, hip: [0, 13, 2], hr: [0, 2, 3], nr: [0, 0, 4], hl: [26, 2, 23], hd: [-25, 2, 26], fl: [28, 2.2, -17], fr: [-28, 2.2, -16], tl: [70, 0, 0], tr: [-70, 0, 0], slide: 0.3, lp: [0.02, 0, 0.6], lr: [1, 20, 0.8], gr: [0.8, -1, 0], hurt: 5.8, wave: 1 })],
];
/** Mitten im Satz getroffen: Bauchklatscher, und sie rutscht auf dem eigenen Schleim aus */
const FLOP: Key[] = [
  [0, squat(DEAD, { hip: [0, 32, 2], hr: [0, -10, 6], nr: [0, 8, 0], fl: [15, -8, -36], fr: [-14, -10, -34], tl: [12, 84, 0], tr: [-12, 80, 0], hl: [18, -2, 22], hd: [-19, 4, 18], slide: 0.6, hurt: 3.6, spray: 0.9, wind: [0, 0.6, -0.8], wave: 0.1 })],
  [1.2, squat(DEAD, { hip: [0, 24, 9], hr: [4, 22, 10], nr: [0, -8, 0], fl: [16, 4, -37], fr: [-15, 0, -36], tl: [12, 90, 0], tr: [-12, 90, 0], hl: [23, 4, 18], hd: [-23, 7, 14], slide: 0.8, hurt: 4.2, spray: 0.6, wind: [0, 1.2, -0.6], wave: 0.4 })],
  [2.2, squat(DEAD, SPLAY, { hip: [0, 11, 16], hr: [6, 8, 2], nr: [0, -16, 0], fl: [20, -2, -34], fr: [-20, -4, -33], tl: [20, 80, 0], tr: [-20, 80, 0], hl: [27, -4, 13], hd: [-27, -2, 10], slide: 0.3, lp: [0.3, 1, 1], lr: [0.4, 0, 1], gr: [0.42, 0, 0], hurt: 5, spray: 1.3, wave: 0.6 })],
  [3.2, squat(DEAD, { hip: [0, 14, 22], hr: [8, 2, 0], nr: [0, -8, 0], fl: [22, -4, -31], fr: [-22, -6, -30], tl: [30, 60, 0], tr: [-30, 60, 0], hl: [26, -5, 6], hd: [-26, -4, 3], slide: 0.6, lp: [0.1, 0.8, 0.4], lr: [0.9, 10, 0.6], gr: [0.14, 0, 0], hurt: 5.2, wave: 0.8 })],
  [4.6, squat(DEAD, { off: 1, hip: [0, 12.4, 27], hr: [10, 3, 3], nr: [0, 0, 4], fl: [24, -8, -28], fr: [-24, -8, -28], tl: [40, 40, 0], tr: [-40, 40, 0], hl: [25, -8, 1], hd: [-26, -8, -2], slide: 0.4, lp: [0.06, 0.3, 0.3], lr: [1, 16, 0.6], gr: [0.26, 0, 0], hurt: 5.6, wave: 1 })],
  [6.4, squat(DEAD, { off: 1, hip: [0, 12, 29], hr: [11, 3, 4], nr: [0, 2, 5], fl: [25, -9, -27], fr: [-25, -9, -27], tl: [40, 30, 0], tr: [-40, 30, 0], hl: [25, -9, 0], hd: [-26, -9, -3], slide: 0.34, lp: [0.03, 0, 0.4], lr: [1, 18, 0.7], gr: [0.34, 0, 0], hurt: 5.8, wave: 1.1 })],
];
/** Mitten im Hochholen getroffen: der Kehlsack platzt */
const POP: Key[] = [
  [0, squat({ hip: [0, 22, -7], hr: [0, -34, 0], nr: [0, 0, 0], hl: [20, 9, 16], hd: [-20, 11, 15], slide: 0.7, lp: [0, 1, 0], lr: [0, 0, 0], fire: 3, hurt: 3, spray: 0.4, wind: [0, 0.6, 0.9], wave: 0.1 })],
  [1.6, squat({ hip: [0, 23, -10], hr: [6, -42, 6], nr: [0, 14, 0], hl: [21, 18, 14], hd: [-20, 14, 13], slide: 1, lp: [0, 1, 0.2], lr: [0.5, 0, 0.2], fire: 2, hurt: 4, wave: 0.4 })],
  [3.2, squat({ hip: [0, 17, -5], hr: [2, -10, -6], nr: [6, 20, 0], hl: [20, 2, 17], hd: [-20, 2, 19], slide: 0.7, lp: [0, 0.7, 0.5], lr: [0.8, 10, 0.6], fire: 1, hurt: 4.6, wave: 0.7 })],
  [5, squat({ hip: [0, 13.6, -2], hr: [0, 6, -4], nr: [4, 10, 0], hl: [23, 2, 19], hd: [-23, 2, 21], fl: [22, 2.2, -11], fr: [-22, 2.2, -11], slide: 0.5, lp: [0, 0.3, 0.6], lr: [1, 16, 0.7], gr: [0.2, 0, 0], hurt: 5.2, wave: 0.9 })],
  [7, squat({ off: 1, hip: [0, 12.6, -2], hr: [0, 6, -4], nr: [4, 6, 0], hl: [24, 2, 19], hd: [-24, 2, 21], fl: [24, 2.2, -13], fr: [-24, 2.2, -13], tl: [50, 0, 0], tr: [-50, 0, 0], slide: 0.4, lp: [0, 0, 0.7], lr: [1, 18, 0.8], gr: [0.4, 0, 0], hurt: 5.6, wave: 1 })],
];
/** Die Brut schlüpft: Sie krümmt sich, der Rücken reißt auf, und was darin war, geht seiner Wege. Übrig bleibt die Haut */
const HATCH: Key[] = [
  [0, squat({ hip: [0, 18, -3], hr: [0, 4, 0], nr: [0, 12, 0], slide: 0.6, lp: [0.1, 1, 0.6], lr: [0.3, 0, 1], fire: 1, hurt: 3.6, spray: 0.7, wave: 0.1 })],
  [2, squat({ hip: [0, 20, -1], hr: [0, 12, 4], nr: [0, 14, 0], hl: [19, 2, 15], hd: [-19, 2, 15], slide: 0.9, lp: [0.05, 1.2, 0.8], lr: [0.6, 0, 1], fire: 2, gr: [0, 1, 0], hurt: 4.4, wave: 0.6 })],
  [5, squat({ hip: [0, 16, 0], hr: [0, 6, -3], nr: [0, 8, 0], hl: [22, 2, 19], hd: [-22, 2, 18], slide: 0.7, lp: [0, 1, 0.8], lr: [0.8, 12, 0.8], fire: 1, gr: [0.2, 0, 0], hurt: 5, wave: 1.4 })],
  [8, squat({ off: 1, hip: [0, 13.6, 1], hr: [0, 3, -3], nr: [0, 4, 0], hl: [24, 2, 21], hd: [-24, 2, 20], fl: [24, 2.2, -13], fr: [-24, 2.2, -13], slide: 0.4, lp: [0, 0.5, 0.8], lr: [1, 16, 0.8], gr: [0.55, -1, 0], hurt: 5.4, wave: 2 })],
  [12, squat({ off: 1, hip: [0, 13, 1], hr: [0, 3, -3], nr: [0, 4, 0], hl: [25, 2, 21], hd: [-25, 2, 20], fl: [27, 2.2, -14], fr: [-27, 2.2, -14], tl: [60, 0, 0], tr: [-60, 0, 0], slide: 0.3, lp: [0, 0, 0.9], lr: [1, 18, 0.9], gr: [0.84, -1, 0], hurt: 5.8, wave: 2.4 })],
];
/** Schlüsselbilder zu n Bildern, eines je Schritt; solo und shells zählen mit */
const reel = (keys: Key[], n: number, solo: number, step = 1): Pose[] => film(keys, Array.from({ length: n }, (_, i) => i * step)).map((q, i) => pose(q, { solo, shells: i }));
const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

function moves(): Partial<Record<MoveName, Move>> {
  const rest = wait_(0);
  const all = (poses: Pose[]): Move => ({ dirs: 8, poses });
  return {
    wache: all(upTo(6).map(guard)),
    gehen: all(eight((ph) => crawl(ph))),
    rennen: all(eight(hop)),
    seit: all([...eight((ph) => crawl(ph, 40)), ...eight((ph) => crawl(ph, -40))]),
    bereit: all(upTo(4).map(wait_)),
    hoch: all(upTo(8).map(swell)),
    hieb: all(blow(SPIT, SPENT, GULP, rest)),
    quer: all(upTo(8).map(rear)),
    schwung: all(blow(HEAVE, HEAVED, GULP, rest)),
    maehen: all([...upTo(8).map(moon), ...blow(BUCK, BUCKED, pose(BUCKED, { hip: [0, 18.6, 0], hr: [0, -10, 0], fire: 0 }), squat())]),
    taumel: all(upTo(8).map(reflex)),
    toben: all(upTo(8).map(shriek)),
    treffer: all([pose(RIGHT, { spray: 0.6 }), between(RIGHT, rest, 0.55), pose(LEFT, { spray: 0.6 }), between(LEFT, rest, 0.55), pose(GUT, { spray: 0.6 }), between(GUT, rest, 0.5)]),
    ball: { dirs: 3, poses: upTo(8).map((i) => pose({ solo: 2, shells: i })) },
    todR: all(film(OVER, [0, 0.7, 1.4, 2.1, 2.8, 3.4, 4, 4.7, 5.4, 6.1, 6.8, 7.6, 8.4])),
    todK: all(film(SAG, [0, 0.8, 1.6, 2.5, 3.4, 4.1, 4.8, 5.5, 6.2, 6.8, 7.4])),
    todS: all(film(FLOP, [0, 0.6, 1.2, 1.7, 2.2, 2.7, 3.2, 3.9, 4.6, 5.5, 6.4])),
    todD: all(reel(HATCH, 16, 4, 0.8)),
    todM: all(reel(POP, 13, 3, 0.58)),
    todX: all(upTo(13).map((i) => squat({ solo: 5, shells: 0.4 + i * 1.08 }))),
    hut: all(upTo(12).map((i) => squat({ solo: 1, shells: i }))),
  };
}

export const UNKE = new Figur('un', { rennen: 1.3, gehen: 0.55, seit: 0.55 }, moves, dress);
