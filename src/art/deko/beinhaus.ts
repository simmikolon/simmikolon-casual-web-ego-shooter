// Kulisse des Beinhauses in voller Feinheit: der Organist, der Baum aus Gebein, der Leuchter, Schädelpyramiden, Totenlichter, Girlanden, was am
// Haken hängt, Grabzeichen, der Nachen und das Gerippe des Riesen. Rose, Giebel, Gurtbögen und Kessel stehen in art/beinhaus.ts.
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { drawSkull, GREEN_EYES } from '../schaedel';
import { BONE, IRON as FE } from '../tiles/common';
import { CHALK } from '../tiles/ossuar';
import { Gebein, lumpen } from './gebein';
import { chain } from './hoelle';
import { kerze, lit, WACHS, type Docht } from './licht';
import { add, along, bark, Bildwerk, cloud, crack, folds, iron, mix, mul, norm, plate, rot, stalk, stone, sub, TAU, turn, zig, type Deko, type Skin, type V3 } from './werkzeug';

const OUT = hex('#080a09');
const VOID: Col = hex('#070605');
const DARK: Col[] = [VOID, VOID];
const black: Skin = () => VOID;
/** altes Gebein: gelber und dunkler */
const OLD = ramp('#15110c', '#2e251a', '#4f412c', '#746345', '#9c8a63', '#c4b48a');
const OAK = ramp('#0f0b09', '#1f1611', '#33251b', '#4b3828', '#6a5139', '#8d7050');
const TUCH = ramp('#07080a', '#101317', '#1b2025', '#292f36', '#3c444c', '#566069');
const IRON = [...FE, hex('#8a8aa0')];
const RUST = ramp('#110c0b', '#241711', '#3c261b', '#59392a', '#795340');
const MOOS = ramp('#0f1d18', '#1b3229', '#2c4c3c', '#436a50', '#648c6c');
const GRAS = ramp('#0e1a16', '#18302a', '#24493a', '#37654e', '#558668');
const FLAME = ['#c9601a', '#ff9a2e', '#ffd070', '#fff4cc'].map((c) => emi(c));
const BREW = ['#0f6a3c', '#1fc070', '#6dffb0', '#dcffe9'].map((c) => emi(c));
const EYES: [Col, Col] = GREEN_EYES;
const pair = [1, -1] as const;

// ---------------------------------------------------------------- Der Organist

/**
 * Der Organist, von hinten: ein Gerippe im zerschlissenen Frack, das vor den Manualen sitzt. 0 = der Kopf ist ihm auf die Brust gesunken,
 * 1..4 = er spielt
 */
function organist(n: number): Pix {
  const play = n > 0,
    beat = play ? [0, 1, 0, -1][n - 1] : 0;
  const p = new Bildwerk();
  const K = 2.06;
  const G = new Gebein(p, BONE, K, 41, { much: 0.5 });
  const sit = 17.6;
  const lift = (s: number): number => (play ? (s * beat > 0 ? 9 : s * beat < 0 ? -2 : 3) : -9);
  const B = G.ganz(
    {
      hip: [0, sit, 0], hr: [0, play ? 4 : 10, 0], cr: [beat * 5, play ? 2 : 14, beat * 2], nr: [beat * 14, play ? -6 : 34, beat * 6],
      fl: [6, 3, 12], fr: [-6, 3, 12], kl: [0.3, 0.4, 1], kr: [-0.3, 0.4, 1],
      hl: [play ? 20 + beat : 9, sit + 20 + lift(1), 9], hd: [play ? -20 + beat : -9, sit + 20 + lift(-1), 9], el: [1, -0.5, -0.3], er: [-1, -0.5, -0.3],
    },
    { head: 1.3, jaw: 0.3, curl: play ? 0.45 : 0.8, wide: 1.2, hole: [-1.6, 8.4, -4, 1.3] },
  );
  // ---- der Frack: ein Rücken mit Naht und Falten; rechts ist er aufgerissen, dort liegen die Rippen bloß
  const M = B.C,
    o = B.waist;
  const at = (x: number, y: number, z: number): V3 => add(o, turn(M, [x * K, y * K, z * K]));
  const cloth: Skin = (t, w) => {
    const v = turn([[M[0][0], M[1][0], M[2][0]], [M[0][1], M[1][1], M[2][1]], [M[0][2], M[1][2], M[2][2]]], sub(w, o));
    const x = v[0] / K,
      y = v[1] / K;
    // Falten laufen von den Schultern zur Taille, in der Mitte die Naht, an den Rändern abgewetzt
    const f = Math.sin((x * 1.2) / (0.4 + y / 22) + Math.sin(y * 0.4) * 0.5);
    t.l += f > 0.62 ? 0.12 : f < -0.6 ? -0.12 : 0;
    if (Math.abs(x) < 0.3) t.l -= 0.2;
    if (cloud(x / 2.4, y / 2.4, 0, 9) > 0.76) t.l += 0.08;
  };
  const torn = (x: number, y: number): boolean => {
    // (x, y) im Raum des Oberkörpers: der Riss verläuft schräg über das Schulterblatt; seine Ränder sind ausgefranst
    const u = x + 4.4 + (y - 10) * 0.16,
      e = 1 + 0.18 * zig(Math.atan2(y - 9.6, u) * 3.1) + 0.1 * zig(y * 1.3);
    return Math.hypot(u / 3, (y - 9.6) / 5.4) < e;
  };
  const back = (c: V3, h: V3, g: number): void =>
    p.orb(at(...c), [h[0] * K, h[1] * K, h[2] * K], TUCH, (t, w, up) => {
      const x = t.x / K + c[0],
        y = t.y / K + c[1];
      if (!torn(x, y) && torn(x + 0.5, y - 0.3)) t.l += 0.2;
      return cloth(t, w, up);
    }, { m: M, group: g, clip: (x, y, z) => z > 0 || !torn(x / K + c[0], y / K + c[1]) });
  back([0, 10.4, -0.4], [9.8, 9.4, 7.6], 700);
  back([0, 2.6, 0], [8, 6.4, 7], 700);
  for (const s of pair) p.orb(at(s * 8.6, 16.6, -0.8), [3.6 * K, 3.2 * K, 3.6 * K], TUCH, cloth, { m: M, group: 700 });
  // hinter dem Riss ist es dunkel
  p.orb(at(0, 10, 0.6), [8 * K, 8 * K, 2 * K], DARK, black, { m: M, group: 699 });
  // ---- Ärmel; der linke ist am Ellbogen durch, aus den Stulpen ragt der Knochen
  for (const a of B.arms) {
    const cuff = mix(a.e, a.hand, 0.72);
    p.path([a.sh, mix(a.sh, a.e, 0.5), a.e], [3.2 * K, 2.5 * K], TUCH, folds(2, a.s, 0.12), { group: 710 + a.s, step: 3 });
    p.path([a.e, mix(a.e, cuff, 0.5), cuff], [2.5 * K, 2.3 * K], TUCH, (t, w, up) => {
      if (a.left && Math.hypot(t.x, t.y - 2) < 2.4 && t.nz < 0) return BONE[3];
      return folds(2, a.s + 3, 0.14)(t, w, up);
    }, { group: 713 + a.s, step: 3 });
    p.bar(cuff, mix(a.e, a.hand, 0.82), 2 * K, 2.1 * K, WACHS, (t) => void (t.l = t.l * 0.62 + (zig(t.y * 0.9) > 0 ? 0.06 : 0)), { group: 716 + a.s });
  }
  // ---- Kragen: steif und vergilbt, darüber der Frackkragen
  const ring = (r: number, y: number): V3[] => Array.from({ length: 13 }, (_, i): V3 => at(Math.sin((i / 12) * TAU) * r, y, Math.cos((i / 12) * TAU) * r * 0.9 + 0.4));
  p.path(ring(3, 18.8), [1.1 * K, 1.1 * K], WACHS, (t) => void (t.l = t.l * 0.7 + 0.1), { group: 720, step: 1 });
  p.path(ring(4, 17.4), [1.2 * K, 1.2 * K], TUCH, (t) => void (t.l += 0.1), { group: 721, step: 1 });
  // ---- Schemel und Schöße: zwei lange Zipfel, unten zerschlissen
  const seat = sit * K - 9;
  p.slab([0, seat, 0], [27, 2.6, 13], OAK, (t, w, up) => (up > 0.5 ? void (t.l += 0.06) : zig(w[0] * 0.16 + cloud(w[0] / 9, w[1], 0, 3) * 2) > 0.7 ? void (t.l -= 0.16) : undefined), { group: 730 });
  for (const x of pair) for (const z of pair) p.path([[x * 23, seat - 2, z * 9], [x * 21, seat * 0.6, z * 9], [x * 24, 0, z * 10]], (t) => 2.4 + 1.2 * Math.abs(Math.sin(t * 7)), OAK, bark(5, 2), { group: 731 + x + z * 3, step: 4 });
  for (const s of pair) lumpen(p, add(at(s * 0.4, 1, -7), [0, 0, -2]), add(at(s * 7.4, 0.4, -5.6), [0, 0, -2]), 34 + s * 2, TUCH, 3 + s, { flare: 1.1, belly: -3 });
  p.orb(at(0, -0.6, -1), [9 * K, 4.4 * K, 6.4 * K], TUCH, cloth, { m: M, group: 700 });
  for (const s of pair) p.orb(at(s * 1.6, 1.2, -7.4), [1.7, 1.7, 1], WACHS, (t) => void (t.l = t.l * 0.6 + 0.1), { m: M, group: 735 });
  return plate(p, 124, 132, { yaw: 180, tilt: 6, ay: 128 });
}

// ---------------------------------------------------------------- Der Riese

/** alter, großer Knochen: Maserung längs, Moos am Fuß */
function gross(R: Col[], seed: number, high: number): Skin {
  return (t, w) => {
    const n = cloud(w[0] / 11, w[1] / 11, w[2] / 11, seed);
    t.l += n > 0.64 ? 0.05 : n < 0.34 ? -0.09 : 0;
    const g = cloud(Math.atan2(t.nx, t.nz) * 4 + 20, w[1] / 30 + w[0] / 30, 0, seed + 1);
    if (Math.abs(g - 0.5) < 0.05) t.l -= 0.16;
    else if (g > 0.74) t.l += 0.07;
    const c = crack(w, seed + 2, 24, 1.3);
    if (c > 0) return R[c > 1 ? 0 : 1];
    if (c < 0) t.l += 0.1;
    const m = cloud(w[0] / 6, w[1] / 6, w[2] / 6, seed + 3) * 0.7 + cloud(w[0] / 2, w[1] / 2, w[2] / 2, seed + 4) * 0.3 + (1 - w[1] / high) * 0.5;
    if (w[1] < high && m > 0.72) {
      t.ramp = MOOS;
      t.l = Math.max(0.06, t.l * 0.8 + (m > 0.86 ? 0.14 : -0.14));
    } else if (w[1] < 14) t.l -= 0.16 * (1 - w[1] / 14);
  };
}

/**
 * Ein Rippenpaar des Riesen, der auf dem Rücken liegt: acht Schritte breit, aus der Erde heraus und nach innen gebogen.
 * kind 1: rechts abgebrochen, 2: links nur ein Stumpf
 */
function riesenrippe(kind: number): Pix {
  const W = 512,
    H = 252;
  const p = new Bildwerk();
  const skin = gross(BONE, 60 + kind, 60);
  for (const s of [-1, 1]) {
    const end = kind === 1 && s > 0 ? 0.58 : kind === 2 && s < 0 ? 0.34 : 1;
    const N = 44;
    const pts: V3[] = [];
    for (let i = 0; i <= N * end; i++) {
      const t = i / N;
      const a = -0.3 + t * 2.45;
      pts.push([s * (44 + 192 * Math.cos(a - 0.12) + (t > 0.6 ? (t - 0.6) * 28 : 0)), 6 + 224 * Math.max(0, Math.sin(Math.min(3, Math.max(0, a + 0.3)) * 0.72)), s * 2]);
    }
    p.path(pts, (u) => 15.4 - 9.4 * u * end, BONE, skin, { group: 1 + s, step: 2 });
    if (end < 1) {
      // gesplittert: Zacken um das dunkle Mark
      const e = pts[pts.length - 1],
        d = norm(sub(e, pts[pts.length - 3]));
      const r = 15.4 - 9.4 * end;
      const m = along([0, 0, 0], d, [0, 0, 1]);
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * TAU,
          L = r * (0.9 + 1.1 * cloud(k * 1.7, kind, 0, 77));
        const b = add(e, turn(m, [Math.cos(a) * r * 0.74, 0, Math.sin(a) * r * 0.74]));
        p.bar(add(b, mul(d, -3)), add(b, mul(d, L)), r * 0.36, 0.5, BONE, (t) => void (t.l += 0.12), { group: 20 + k });
      }
      p.orb(e, [r * 0.66, r * 0.66, r * 0.66], OLD, (t) => void (t.l = cloud(t.x / 2, t.y / 2, t.z / 2, 5) > 0.5 ? 0.24 : 0.08), { group: 19 });
    }
  }
  return plate(p, W, H, { ay: H - 1 });
}

/** Ein Wirbel des Riesen: Körper mit Rand, Bogen, drei Fortsätze */
function wirbel(): Pix {
  const p = new Bildwerk();
  const S = gross(BONE, 71, 26);
  p.orb([0, 20, 0], [25, 19, 16], BONE, (t, w, up) => {
    const d = Math.hypot(w[0] / 25, (w[1] - 20) / 19);
    if (d > 0.8 && d < 0.9) t.l -= 0.12;
    else if (d < 0.8 && t.nz > 0) t.l += Math.sin(d * 26) > 0.4 ? -0.08 : 0.03;
    return S(t, w, up);
  }, { group: 1 });
  p.orb([0, 38, -4], [11, 8, 9], BONE, S, { group: 2 });
  p.orb([0, 36.5, 5], [6.4, 6, 4], DARK, black, { group: 3 });
  for (const s of pair) {
    p.path([[s * 9, 36, -2], [s * 24, 31, -3], [s * 38, 28, -2], [s * 45, 26, 0]], (t) => 7.4 - 6 * t + 8.4 * t * t, BONE, S, { group: 4 + s, step: 4 });
    p.path([[s * 7, 42, 0], [s * 11, 50, 1], [s * 13, 54, 2]], [4, 2.8], BONE, S, { group: 7 + s, step: 3 });
  }
  p.path([[0, 42, -5], [1, 54, -7], [-0.6, 62, -8]], [7, 4.4], BONE, S, { group: 10, step: 4 });
  p.orb([-0.8, 62.4, -8], [5.4, 3.6, 5], BONE, S, { group: 10 });
  return plate(p, 112, 68);
}

// ---------------------------------------------------------------- Lichter

/** ein Schädel mit einer Kerze darauf, der ihr Wachs über die Stirn gelaufen ist */
function lampe(p: Bildwerk, G: Gebein, c: V3, s: number, h: number, o: { yaw?: number; pitch?: number; roll?: number; jaw?: boolean; r?: number; seed: number; glow?: boolean }): Docht {
  const m = rot((o.yaw ?? 0) * 57, o.pitch ?? 4, o.roll ?? 0);
  // c = Mitte der Oberkante
  const n = sub(c, turn(m, [0, 10.7 * s, -0.4 * s]));
  G.schaedel(m, n, s, { jaw: o.jaw === false ? undefined : 0.1 + 0.3 * cloud(o.seed * 1.3, 0), gaps: [o.seed % 9], glow: o.glow ? EYES : undefined });
  const r = o.r ?? 0.95 * s;
  p.orb(add(c, [0, -0.6, 0.6]), [r * 2.6, r * 1, r * 2.3], WACHS, (t) => void (t.l = t.l * 0.8 + 0.12), { group: 39000 + o.seed });
  return kerze(p, add(c, [0, 0, 0.6]), h, r, o.seed, { run: 5.4 * s, flame: 5 + r * 2.2 });
}

/** Totenlichter: 0 = eine Kerze auf einem Schädel, 1 und 2 = ganze Gruppen */
const lichter = (kind: number): ((f: number) => Pix) => {
  const [W, H] = [[44, 72], [116, 92], [116, 76]][kind];
  return lit(() => {
    const p = new Bildwerk();
    const dochte: Docht[] = [];
    const A = new Gebein(p, OLD, 1, 51 + kind, { much: 0.4 }),
      B = new Gebein(p, BONE, 1, 57 + kind, { much: 0.4 });
    const rng = mulberry32(1801 + kind);
    // (x, y) im alten Bild: Mitte der Oberkante; dazu Höhe des Schädels und der Kerze
    const set: number[][] = kind === 0 ? [[11, 15, 20, 8, 0]] : kind === 1 ? [[14, 20, 18, 7, -1], [44, 20, 18, 5, -1], [29, 12, 22, 9, -0.4], [6, 28, 17, 4, 1], [22, 27, 18, 6, 1], [37, 27, 18, 8, 1], [51, 28, 17, 5, 1]] : [[10, 18, 18, 8, 0], [47, 17, 19, 6, 0], [28, 15, 22, 7, 0]];
    set.forEach(([x, y, size, h, z], i) => {
      dochte.push(lampe(p, i % 2 || kind === 0 ? A : B, [2 * x - W / 2, H - 2 * y - (kind === 1 ? 3 : 7), z * 13], (size * 2) / 15.8, h * 1.7, { yaw: kind ? (rng() - 0.5) * 1.3 : 0.12, roll: (rng() - 0.5) * 12, seed: i + kind * 7 + 1 }));
    });
    if (kind) for (const [x, h] of [[20, 5], [35, 7], [40, 4]]) dochte.push(kerze(p, [2 * x - W / 2 - 1, 2, 24], h * 2, 2, x, { flame: 8 }));
    // Wachs, das am Boden zusammengelaufen ist
    for (let i = 0; i < (kind ? 9 : 3); i++) p.orb([(i - (kind ? 4 : 1)) * (kind ? 11 : 8) + rng() * 4, 1, 6 + rng() * 8], [6 + rng() * 4, 1.6 + rng() * 2, 6], WACHS, (t) => void (t.l = t.l * 0.6 + 0.1), { group: 38000 + i });
    return { p, dochte };
  }, W, H, FLAME, { tilt: 3 });
};

/** Pyramide aus Schädeln, oben brennt ein Licht */
const pyramide = lit(() => {
  const p = new Bildwerk();
  const rng = mulberry32(1811);
  const A = new Gebein(p, OLD, 1, 61, { much: 0.5 }),
    B = new Gebein(p, BONE, 1, 62, { much: 0.5 });
  const dochte: Docht[] = [];
  const s = 2.56;
  for (let r = 0; r < 5; r++) {
    const n = 5 - r;
    // dahinter liegt eine zweite Lage: zwischen den Schädeln sieht man keine Lücken
    if (r < 4) for (let k = 0; k < n - 1; k++) p.orb([(k - (n - 2) / 2) * 29, 23 + r * 25, -14], [13, 12, 12], OLD, (t) => void (t.l = Math.min(0.3, t.l * 0.45)), { group: 30 + r * 6 + k });
    for (let k = 0; k < n; k++) {
      const c: V3 = [(k - (n - 1) / 2) * 29 + (rng() - 0.5) * 2, 27 + r * 25, 10 - r * 4 + rng() * 2];
      const yaw = (rng() - 0.5) * 1.1,
        G = rng() < 0.32 ? A : B,
        glow = r === 0 && k === 1;
      if (r === 4) dochte.push(lampe(p, G, [c[0], c[1] + 2, c[2]], s, 12, { yaw: 0.1, seed: 5, jaw: false, r: 2.8 }));
      else {
        const m = rot(yaw * 57, 4 + rng() * 6, (rng() - 0.5) * 16);
        G.schaedel(m, sub(c, turn(m, [0, 10.6 * s, 0])), s, { gaps: [Math.floor(rng() * 10), Math.floor(rng() * 10)], glow: glow ? EYES : undefined, hole: rng() < 0.3 ? [rng() * 5 - 2.5, 9.4, 1.6, 1.1 + rng() * 0.6] : undefined });
      }
    }
  }
  return { p, dochte };
}, 152, 168, FLAME, { tilt: 2, ay: 164 });

/** Der Leuchter: aus jedem Knochen des Menschen wenigstens einer. Zwei Ränge Kerzen auf Schädeln, dazwischen Ketten aus Wirbeln */
const leuchter = lit(() => {
  const W = 264,
    H = 276;
  const p = new Bildwerk();
  const at = (x: number, y: number, z = 0): V3 => [2 * x - W / 2, H - 2 * y, z];
  const G = new Gebein(p, BONE, 2, 81, { much: 0.4 }),
    O = new Gebein(p, OLD, 1.1, 82, { much: 0 });
  const C = 66;
  const dochte: Docht[] = [];
  const I = rot(0, 0, 0);
  /** eine Kette aus kleinen Wirbeln */
  const kette = (a: V3, b: V3, sag: number): void => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6);
    let q = a;
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const e = add(mix(a, b, t), [0, -Math.sin(t * Math.PI) * sag, 0]);
      O.wirbel(along(q, e, [0, 0, 1]), mix(q, e, 0.5), 1.15, 2.2);
      q = e;
    }
  };
  chain(p, at(C, 37), at(C, 0), 2.6, IRON, iron(8, RUST, 0.3));
  for (const s of pair) {
    kette(at(C, 26, -4), at(C + s * 34, 58, -2), -6);
    kette(at(C + s * 34, 64, 2), at(C + s * 58, 88, 2), 14);
    kette(at(C + s * 58, 90, 4), at(C + s * 6, 112, 6), 18);
    kette(at(C + s * 34, 66, 5), at(C, 70, 8), 18);
  }
  // ---- Schaft: oben ein Becken, darunter die Wirbelsäule, unten ein Bündel Rippen und Finger
  for (let k = 0; k < 18; k++) G.wirbel(I, at(C, 42 + k * 3.7), 1.36 - Math.abs(k - 9) * 0.03, 1.36);
  const Q = new Gebein(p, BONE, 3.6, 83, { much: 0.4 });
  Q.becken(rot(0, 0, 0), at(C, 34, 2));
  for (let k = -4; k <= 4; k++) {
    const a = at(C + k * 1.7, 108, 4 - Math.abs(k)),
      b = at(C + k * 4.8, 127 - Math.abs(k) * 2.2, 6 - Math.abs(k));
    G.shaft(a, b, 1.15);
  }
  lampe0(G, at(C, 101, 13), 2.6);
  // ---- Arme: Oberschenkel, dann Schienbein, am Gelenk eine Kniescheibe
  const arm = (s: number, x: number, y: number, y0: number, z: number): void => {
    const el = at(C + s * x * 0.55, y0 + 8, z);
    G.shaft(at(C + s * 4, y0, 0), el, 1.5);
    G.shaft(el, at(C + s * x, y, z), 1.3);
    G.knob(add(el, [0, 0, 4]), [5, 5, 3.4], undefined, undefined, 0.08);
  };
  for (const s of pair) {
    arm(s, 34, 58, 62, 2);
    arm(s, 58, 86, 88, 4);
    arm(s, 27, 90, 86, 9);
  }
  let i = 0;
  const lamp = (x: number, y: number, h: number, yaw: number, z: number, s = 2.16): void => void dochte.push(lampe(p, G, at(x, y - 13, z), s, h * 1.9, { yaw, seed: ++i, jaw: false, r: 2.3 }));
  for (const s of pair) {
    lamp(C + s * 34, 60, 8, s * 0.5, 4);
    lamp(C + s * 58, 88, 8, s * 0.6, 6);
    lamp(C + s * 27, 92, 7, s * 0.3, 14);
  }
  lamp(C, 84, 9, 0, 16, 2.4);
  return { p, dochte };
}, 264, 276, FLAME, { ay: 276 });
/** der Schädel unten am Leuchter: grüne Augen */
function lampe0(G: Gebein, top: V3, s: number): void {
  const m = rot(0, 8, 0);
  G.schaedel(m, sub(top, turn(m, [0, 10.7 * s, 0])), s, { jaw: 0.4, glow: EYES, gaps: [3] });
}

/** Ein Licht, das auf dem Wasser treibt: die Kerze in einer Schädeldecke */
const treiblicht = lit(() => {
  const p = new Bildwerk();
  const G = new Gebein(p, BONE, 1, 91, { much: 0.7 });
  p.lathe(rot(0, 0, 0), [0, 0, 0], [0, 0, 0], [[0, 6], [2.6, 11], [7, 15], [12, 16.4], [14, 16.6]], BONE, {
    group: 1,
    tex: (t) => {
      if (t.t < 0) return BONE[1];
      return G.B(t, [t.x, t.y, t.z], 0);
    },
  });
  p.path(Array.from({ length: 17 }, (_, i): V3 => [Math.sin((i / 16) * TAU) * 16.4, 14 + 0.7 * zig(i * 1.3), Math.cos((i / 16) * TAU) * 16.4]), [1.1, 1.1], BONE, (t) => void (t.l += 0.1), { group: 2, step: 1 });
  p.orb([0, 12, 0], [14, 2, 14], WACHS, (t) => void (t.l = t.l * 0.5 + 0.06), { group: 3 });
  const d = kerze(p, [-0.5, 12, 2], 9, 3, 7, { flame: 12 });
  return { p, dochte: [d] };
}, 40, 40, FLAME, { tilt: 14, ay: 36 });

// ---------------------------------------------------------------- Höfe

/** Der Baum im Kerzengarten: der Stamm ein Bündel aus Schenkelknochen, die Äste Knochen an Knochen, daran Lichter in kleinen Käfigen */
const baum = lit(() => {
  const W = 352,
    H = 372;
  const p = new Bildwerk();
  const rng = mulberry32(1861);
  const B = new Gebein(p, BONE, 1, 101, { much: 0.4 }),
    O = new Gebein(p, OLD, 1, 102, { much: 0.4 });
  const fe = iron(6, RUST, 0.3);
  const tips: V3[] = [];
  const grow = (a: V3, d: V3, L: number, r: number, depth: number): void => {
    // was auf den Bildrand zuliefe, dreht vorher ab
    let e = d;
    const wide = 164 - rng() * 14,
      high = 358 - rng() * 14 - Math.abs(a[0]) * 0.24;
    let b = add(a, mul(e, L));
    if (Math.abs(b[0]) > wide) e = norm([(Math.sign(b[0]) * wide - a[0]) / L, Math.abs(e[1]) * 0.6 + 0.3, e[2] + 0.4]);
    if (b[1] > high) e = norm([e[0] + Math.sign(e[0] || 1) * 0.5, (high - a[1]) / L, e[2]]);
    b = add(a, mul(e, L * (e === d ? 1 : 0.72)));
    const G = depth > 1 && rng() < 0.5 ? O : B;
    // der Knochen: zwei Gelenkköpfe, dazwischen schlank
    G.shaft(a, b, r, [0, 0, 1], { l: a[2] < -14 ? -0.14 : 0 });
    if (depth >= 5 || r < 1) {
      tips.push(b);
      // am Ende greifen Finger
      for (let i = 0; i < 3; i++) {
        const w = Math.atan2(e[1], e[0]) + (i - 1) * 0.6 + (rng() - 0.5) * 0.3;
        const c = add(b, [Math.cos(w) * 8, Math.sin(w) * 8, 1]);
        G.p.bar(b, c, 1, 0.8, G.R, G.B, { group: 9000 + tips.length });
        G.p.bar(c, add(c, [Math.cos(w - 0.4 * Math.sign(e[0])) * 6, Math.sin(w - 0.4 * Math.sign(e[0])) * 6, 0]), 0.8, 0.5, G.R, undefined, { group: 9000 + tips.length });
      }
      return;
    }
    const n = depth === 0 ? 4 : 2;
    for (let k = 0; k < n; k++) {
      const w = Math.atan2(e[1], e[0]) + (k - (n - 1) / 2) * (depth === 0 ? 0.82 : 0.86) + (rng() - 0.5) * 0.4;
      grow(b, norm([Math.cos(w), Math.sin(w), 0.55 * Math.sin(k * 2.4 + depth * 1.7 + rng())]), depth === 0 ? 50 + rng() * 9 : L * (0.66 + rng() * 0.14), depth === 0 ? 7.4 : r * (0.68 + rng() * 0.06), depth + 1);
    }
  };
  // ---- Wurzeln: Unterarme und Hände, die sich in die Erde krallen
  for (const [x, z] of [[-60, 6], [-36, 24], [40, 24], [66, 6], [4, 30], [-50, -10], [52, -10]]) {
    const el: V3 = [x * 0.62, 17, z * 0.7],
      w: V3 = [x * 0.94, 6, z];
    O.shaft([x * 0.2, 44, z * 0.2], el, 5);
    O.shaft(el, w, 3.4);
    for (let i = 0; i < 4; i++) {
      const s = (i - 1.5) * 0.4;
      const c = add(w, [Math.sign(x || 1) * 9 * Math.cos(s), 0.6, 9 * Math.sin(s) + 3]);
      p.path([w, add(mix(w, c, 0.5), [0, 3, 0]), c, add(c, [Math.sign(x || 1) * 3, -6, 1])], [2.2, 1], OLD, O.B, { group: 9500 + i + x, step: 2 });
    }
  }
  // ---- der Stamm: Schenkel an Schenkel, in drei Lagen, in sich gedreht und mit Sehnen verschnürt
  for (let lay = 0; lay < 3; lay++) for (let k = 0; k < 9; k++) {
    const y0 = 20 + lay * 58,
      y1 = y0 + 72 + ((k * 7) % 5) * 3;
    const a0 = (k / 9) * TAU + lay * 0.5,
      a1 = a0 + 0.45;
    const r0 = 30 - lay * 5.4,
      r1 = r0 - 4.4;
    (((k + lay) % 3 ? B : O)).shaft([Math.sin(a0) * r0, y0, Math.cos(a0) * r0 * 0.6], [Math.sin(a1) * r1, y1, Math.cos(a1) * r1 * 0.6], 7.2 - lay * 0.7, [0, 0, 1]);
  }
  p.orb([0, 100, 0], [20, 98, 10], DARK, black, { group: 9100 });
  for (const y of [62, 118, 174]) for (let i = 0; i < 3; i++) {
    const r = 33 - y * 0.075;
    p.path(Array.from({ length: 13 }, (_, k): V3 => [Math.sin((k / 12) * TAU) * (r + 2), y + i * 3 + 2 * Math.sin((k / 12) * TAU + i), Math.cos((k / 12) * TAU) * (r * 0.62 + 5)]), [1.5, 1.5], OAK, (t, w) => void (t.l += zig((w[0] + w[1]) * 0.5) * 0.14 + 0.1), { group: 9200 + i, step: 1 });
  }
  grow([0, 196, 0], [0, 1, 0], 26, 13, 0);
  // ---- im Stamm der Schädel; Rippen halten ihn
  const m = rot(4, 7, 0);
  B.schaedel(m, sub([3, 202, 27], turn(m, [0, 10.7 * 3.7, 0])), 3.7, { jaw: 0.5, glow: EYES, gaps: [2, 6], hole: [-2.4, 8.8, 2.2, 1.2] });
  for (const s of pair) for (let i = 0; i < 3; i++) p.path([[s * 27, 196 - i * 16, 4], [s * 30, 190 - i * 16, 18], [s * 20, 184 - i * 15, 27]], [2.8, 1.4], BONE, B.B, { group: 9300 + i + s, step: 3 });
  // ---- Lichter an den Spitzen
  const dochte: Docht[] = [];
  tips.forEach((q, k) => {
    if (k % 3 !== 1) return;
    const l = 10 + (k % 4) * 6;
    const z = q[2] + 4,
      y = q[1] - l;
    p.bar([q[0], q[1], z], [q[0], y, z], 0.7, 0.7, IRON, (t, w) => void (t.l += zig(w[1] * 0.7) * 0.2), { group: 9400 + k });
    p.path([[q[0] - 4.4, y - 2, z], [q[0], y + 1, z], [q[0] + 4.4, y - 2, z]], [1, 1], IRON, fe, { group: 9450 + k, step: 2 });
    p.orb([q[0], y - 14, z], [5.4, 1.4, 4], IRON, fe, { group: 9450 + k });
    p.bar([q[0], y - 13.6, z], [q[0], y - 10, z], 1.8, 1.6, WACHS, undefined, { group: 9500 + k });
    for (const x of pair) p.bar([q[0] + x * 4.6, y - 14, z + 1], [q[0] + x * 4.6, y - 2, z + 1], 0.6, 0.6, IRON, fe, { group: 9450 + k });
    dochte.push({ at: [q[0], y - 9.6, z], h: 8, ph: k });
  });
  return { p, dochte };
}, 352, 372, FLAME, { ay: 368 });

/** Grabzeichen: 0 = Eisenkreuz mit Ring, 1 = schiefer Stein mit Schädel, 2 = Kreuz aus Knochen */
function grab(kind: number): Pix {
  const W = 68,
    H = 100;
  const p = new Bildwerk();
  const at = (x: number, y: number, z = 0): V3 => [2 * x - W / 2, H - 2 * y, z];
  const rng = mulberry32(1875 + kind);
  if (kind === 0) {
    const fe = iron(11, RUST, 0.42);
    p.path([at(17, 50), at(16.6, 28), at(16, 7)], [3, 2.6], IRON, fe, { group: 1, step: 3 });
    p.path([at(6, 18), at(16.4, 17), at(27, 16)], [2.6, 2.6], IRON, fe, { group: 2, step: 3 });
    for (const [x, y, dx, dy] of [[16, 5.4, 0, -1], [4.5, 18, -1, 0], [28.5, 16, 1, 0]]) {
      // Lilienenden: Knauf und zwei Blätter
      p.orb(at(x, y), [4.4, 4.4, 3.6], IRON, fe, { group: 3 });
      for (const s of pair) p.path([at(x, y), add(at(x, y), [dx * 3 + dy * s * 5, -dy * 3 + dx * s * 5, 0]), add(at(x, y), [-dx * 1 + dy * s * 7, dy * 1 + dx * s * 7, 0])], [1.7, 0.8], IRON, fe, { group: 4, step: 2 });
    }
    p.path(Array.from({ length: 25 }, (_, i): V3 => add(at(16.4, 17), [Math.cos((i / 24) * TAU) * 14, Math.sin((i / 24) * TAU) * 14, 0])), [1.5, 1.5], IRON, fe, { group: 5, step: 1 });
    p.orb(at(16.4, 17, 2), [4, 4, 3], IRON, fe, { group: 6 });
    // ein Rosenkranz aus Fingerknochen hängt daran
    const G = new Gebein(p, BONE, 1, 5, { much: 0 });
    for (let i = 0; i < 15; i++) {
      const t = i / 14;
      G.knob(add(at(9 + t * 14, 17.4 - t * 1, 3.6), [0, -Math.sin(t * Math.PI) * 26, 0]), [1.3, 1.1, 1.1]);
    }
  } else if (kind === 1) {
    const S = stone(21, { moss: MOOS, high: 34, cracks: 1.2 });
    const m = rot(0, 0, 3);
    // oben eingesunken und ausgebrochen
    p.slab([1, 42, 0], [23, 46, 6], CHALK, (t, w, up) => {
      if (t.nz > 0.5) {
        const e = Math.min(23 - Math.abs(t.x), 46 - Math.abs(t.y));
        t.l = 0.5 + (e < 2 ? (t.x < 0 || t.y > 40 ? 0.24 : -0.22) : e < 5 ? -0.1 : 0);
      }
      return S(t, w, up);
    }, { m, group: 1, clip: (x, y) => y < 46 - Math.max(0, Math.abs(x + 2) - 9) * 0.82 - 1.4 * Math.abs(zig(x * 0.3)) && !(x > 17 && y > 14 && y < 24) });
    // die Nische, darin der Schädel halb aus dem Stein
    p.orb([1, 63, 5], [15, 15, 3], CHALK, (t) => void (t.l = 0.16 + (t.y < -9 ? 0.2 : 0)), { m, group: 2 });
    const C = new Gebein(p, CHALK, 1, 7, { much: 0.4 });
    const q = rot(-4, 4, 4);
    C.schaedel(q, sub([1.6, 76, 6], turn(q, [0, 10.7 * 1.9, 0])), 1.9, { gaps: [4] });
    for (const s of pair) p.path([[1 - s * 12, 48, 7], [1, 51, 9], [1 + s * 12, 55, 7]], [1.6, 1.4], CHALK, C.B, { group: 5 + s, step: 3 });
  } else {
    // zwei Schenkelknochen, mit Sehnen verschnürt, oben ein kleiner Schädel als Bekrönung war nie da: nur der Knauf
    const G = new Gebein(p, BONE, 1, 121, { much: 0.7 });
    G.shaft(at(17, 53), at(16.2, 6), 3.4);
    G.shaft(at(5.4, 18.4, 3), at(27.6, 16, 3), 3);
    for (let i = 0; i < 5; i++) p.path([at(13.4, 14 + i * 1.5, 4), at(16.6, 14.4 + i * 1.5 + (i & 1), 8), at(19.6, 14.6 + i * 1.5, 4)], [1.3, 1.3], OAK, (t, w) => void (t.l += zig((w[0] - w[1]) * 0.8) * 0.16 + 0.16), { group: 60 + i, step: 2 });
    for (const [a, b] of [[[13.6, 21.6], [19.6, 13.4]], [[13.6, 13.6], [19.6, 21]]] as [number, number][][]) p.bar(at(a[0], a[1], 8), at(b[0], b[1], 8), 1.4, 1.4, OAK, (t, w) => void (t.l += zig(w[0] * 0.9) * 0.16 + 0.2), { group: 70 });
    lumpen(p, at(14, 21, 8), at(17.6, 21, 8), 16, OAK, 9, { flare: 1.3, belly: 1 });
  }
  for (let i = 0; i < 7; i++) p.orb([(i - 3) * 8.6, -1, 5 + (i & 1) * 3], [8, 4 + (i % 3), 5], OAK, (t, w) => void (t.l += cloud(w[0] / 3, w[1] / 2, 0, i) > 0.6 ? 0.06 : -0.14), { group: 500 + i });
  const o = plate(p, W, H);
  if (kind === 1) {
    const cut = (x: number, y: number): void => {
      if (!o.has(x, y)) return;
      o.set(x, y, CHALK[1]);
      if (o.has(x + 1, y + 1)) o.set(x + 1, y + 1, CHALK[4]);
    };
    for (const [y, n] of [[58, 26], [65, 18], [72, 23]]) for (let x = 0; x < n; x++) if ((x * 5 + y) % 7 < 4) for (let j = 0; j < 4; j++) if ((x * 3 + j * 5 + y) % 4 !== 1) cut(22 + x, y + j);
  }
  for (let k = 0; k < 40; k++) stalk(o, 6 + rng() * 56, H - 1, (rng() - 0.5) * 7, -4 - rng() * 11, (rng() - 0.5) * 3, 1.8, 0.9, GRAS, rng() * 1.2, 1.6 + rng() * 2);
  o.outline(OUT);
  return o;
}

/** Bug des Nachens: hochgezogen, ein Schädel als Galionsfigur, daran eine Laterne */
const bug = lit(() => {
  const W = 96,
    H = 168;
  const p = new Bildwerk();
  const at = (x: number, y: number, z = 0): V3 => [2 * x - W / 2, H - 2 * y, z];
  // ---- Planken, die nach oben zusammenlaufen, dazwischen Pech
  for (let k = 0; k < 5; k++) p.path([at(41 - k * 1.7, 85, k * 2 - 4), at(33 - k * 1.2, 58, k * 1.4 - 3), at(22 - k * 0.6, 31, k * 0.6), at(15, 14, 0)], [5, 3], OAK, bark(31 + k, 3), { group: 10 + k, step: 5 });
  const G = new Gebein(p, BONE, 1, 133, { much: 0.2 });
  for (let i = 0; i < 7; i++) {
    const y = 80 - i * 6.4,
      x = 43 - (80 - y) * 0.3;
    G.shaft(at(x + 2, y, 8), at(x - 12 + i * 0.6, y + 1, 8), 1.3);
    // Nägel und Stricke
    for (const q of [0, -9]) p.orb(at(x + q, y + 0.4, 10.4), [1.4, 1.4, 1], IRON, undefined, { group: 40 + i });
  }
  const m = rot(-44, 6, 0);
  G.schaedel(m, sub(at(15, 2.4, 4), turn(m, [0, 10.7 * 2.7, 0])), 2.7, { jaw: 0.5, glow: EYES, gaps: [5], hole: [2.8, 8.8, 0.4, 1.2] });
  // ---- die Laterne am Ausleger
  const fe = iron(9, RUST, 0.34);
  p.path([at(24, 32, 4), at(31, 25, 4), at(37.4, 24, 4), at(37.6, 28, 4)], [1.7, 1.1], IRON, fe, { group: 50, step: 4 });
  for (const [y, w] of [[29.6, 4.4], [31, 5], [41.6, 5]]) p.slab(at(37.5, y, 4), [w * 2, 1.4, 6], IRON, fe, { group: 51 + w });
  p.slab(at(37.5, 36.2, 4), [7.4, 9.6, 4], BREW, (_t, w) => {
    const c = at(37.5, 36.6, 4);
    const d = Math.hypot(w[0] - c[0], (w[1] - c[1]) * 0.8);
    return BREW[d < 2.6 ? 3 : d < 5 ? 2 : d < 7.4 + zig(w[1]) ? 1 : 0];
  }, { group: 55 });
  for (const x of [-7.6, 0, 7.6]) p.bar(add(at(37.5, 41, 4), [x, 0, 5]), add(at(37.5, 31, 4), [x, 0, 5]), 0.9, 0.9, IRON, fe, { group: 56 });
  p.orb(at(37.5, 43, 4), [3, 2.4, 3], IRON, fe, { group: 57 });
  return { p, dochte: [] };
}, 96, 168, BREW, {
  ay: 168,
  after: (o, f) => {
    // in der Laterne zieht es Schlieren
    for (let k = 0; k < 7; k++) {
      const x = 69 + ((k * 5 + f * 3) % 13),
        y = 66 + ((k * 7 + f * 5) % 15);
      if (x !== 75) o.rect(x, y, 1, 2, BREW[(k + f) % 3 === 0 ? 3 : 0]);
    }
  },
});

// ---------------------------------------------------------------- Gewölbe

/** Was von der Decke hängt: 0 = Schenkel und Schienbeine zum Trocknen, 1 = ein Brustkorb */
function haken(kind: number): Pix {
  const W = 76,
    H = 116;
  const p = new Bildwerk();
  const fe = iron(15, RUST, 0.4);
  const at = (x: number, y: number, z = 0): V3 => [2 * x - W / 2, H - 2 * y, z];
  chain(p, at(18.6, 13), at(18.6, 0), 2, IRON, fe);
  p.path([at(6, 14.4), at(19, 13.6), at(32, 14.4)], [1.9, 1.9], IRON, fe, { group: 1, step: 3 });
  for (const x of [6, 32]) p.path([at(x, 14.4), at(x + (x < 19 ? -1.4 : 1.4), 12.4), at(x, 10.6)], [1.5, 0.5], IRON, fe, { group: 1, step: 2 });
  if (kind === 0) {
    const G = new Gebein(p, BONE, 1, 141, { much: 0.7 }),
      O = new Gebein(p, OLD, 1, 142, { much: 0.7 });
    [[9, 30], [15, 37], [22, 33], [28.4, 28]].forEach(([x, l], i) => {
      const z = (i & 1) * 3;
      p.path([at(x - 1, 14, z), at(x + 0.6, 17, z + 2), at(x, 20, z + 1)], [0.9, 0.9], OAK, (t, w) => void (t.l += zig(w[1]) * 0.2 + 0.2), { group: 20 + i, step: 2 });
      (i === 1 ? O : G).shaft(at(x, 20.6, z), at(x + (i - 1.5) * 0.4, 13 + l, z), 1.9 + (i === 1 ? 0.5 : 0), [i & 1 ? 0.4 : -0.3, 0, 1], { head: i === 1 });
      for (let j = 0; j < 2; j++) p.path([at(x - 1.6, 22 + j, z + 1), at(x, 22.4 + j, z + 3.6), at(x + 1.6, 22 + j, z + 1)], [0.9, 0.9], OAK, (t) => void (t.l += 0.16), { group: 30 + i, step: 2 });
    });
  } else {
    // ein Brustkorb am Fleischerhaken, das Rückgrat hängt lang herunter
    const G = new Gebein(p, BONE, 3.1, 151, { much: 0.6 });
    p.path([at(19, 14.6), at(18.4, 18, 2), at(20.6, 20.6, 4), at(21.6, 18, 6)], [1.6, 0.8], IRON, fe, { group: 2, step: 3 });
    const m = rot(-14, 4, 3);
    const o = at(19, 47, 0);
    G.korb(m, o, [2, 13, 14]);
    G.saeule(m, at(19, 57), at(19, 43, -6), 5, 0.92);
  }
  return plate(p, W, H, { ay: H, tilt: 2 });
}

/** Girlande aus Wirbeln und Schädeln, von Pfeiler zu Pfeiler: `cells` Schritte */
function girlande(cells: number): Pix {
  const W = cells * 64,
    H = 76;
  const p = new Bildwerk();
  const O = new Gebein(p, OLD, 1.9, 161, { much: 0 }),
    B = new Gebein(p, BONE, 1.9, 162, { much: 0.4 });
  const at = (t: number): V3 => [t * W - W / 2, H - 10 - Math.sin(t * Math.PI) * 34, 0];
  const n = Math.round(W / 7.2);
  for (let i = 0; i < n; i++) {
    const a = at(i / n),
      b = at((i + 1) / n);
    (i % 5 === 2 ? O : B).wirbel(along(a, b, [0, 0, 1]), mix(a, b, 0.5), 1, 1.7);
  }
  const m0 = cells * 1.5;
  for (let k = 1; k < m0; k++) {
    const t = k / m0,
      big = k % 2 === 1;
    const s = big ? 1.95 : 1.6;
    const q = add(at(t), [0, 3, 6]);
    const m = rot((t - 0.5) * 70, 6, (t - 0.5) * -16);
    (big ? B : O).schaedel(m, sub(q, turn(m, [0, 10.7 * s, 0])), s, { jaw: big ? 0.5 : undefined, gaps: [k % 8] });
    // mit Draht an der Kette fest
    p.path([add(q, [-2, 1, 1]), add(q, [0, 4, 2]), add(q, [2, 1, 1])], [0.8, 0.8], IRON, undefined, { group: 70 + k, step: 2 });
  }
  return plate(p, W, H, { ay: H });
}

/** Häuflein Gebein auf dem Boden */
function haufen(kind: number): Pix {
  const p = new Bildwerk();
  const rng = mulberry32(1891 + kind);
  const B = new Gebein(p, BONE, 1.7, 171 + kind, { much: 0.5 }),
    O = new Gebein(p, OLD, 1.7, 173 + kind, { much: 0.5 });
  // hinten Rippen, die aus dem Haufen ragen, davor lange Knochen kreuz und quer
  for (let i = 0; i < 6; i++) {
    const x = -30 + i * 11 + rng() * 5,
      s = rng() < 0.5 ? -1 : 1;
    p.path([[x, 3, -6], [x + s * 5, 15 + rng() * 5, -5], [x + s * 13, 20 + rng() * 5, -3]], [1.7, 0.9], i & 1 ? BONE : OLD, B.B, { group: 5 + i, step: 3 });
  }
  for (let i = 0; i < 15; i++) {
    const u = rng() * 2 - 1;
    const c: V3 = [u * 32, 3 + rng() * 13 * (1 - Math.abs(u)), -4 + rng() * 14];
    const a = (rng() - 0.5) * 1.1,
      b = rng() * 0.9 - 0.45,
      l = 9 + rng() * 6;
    const d: V3 = [Math.cos(a) * l, Math.sin(a) * l * 0.5, Math.sin(b) * l * 0.6];
    (rng() < 0.4 ? O : B).shaft(sub(c, d), add(c, d), 0.95 + rng() * 0.4);
  }
  for (let i = 0; i < 6; i++) B.wirbel(rot(rng() * 90, rng() * 90, rng() * 90), [-36 + rng() * 72, 2.4, 10 + rng() * 5], 0.9);
  for (const [x, y, w, r] of kind ? [[-18, 32, 0.6, -10], [16, 30, -0.5, 14]] : [[0, 37, 0.3, -7]]) {
    const m = rot(w * 57, 8, r),
      s = kind ? 2.3 : 2.5;
    B.schaedel(m, sub([x, y, 9], turn(m, [0, 10.7 * s, 0])), s, { gaps: [1, 7], hole: kind ? undefined : [2.6, 8.4, 2, 1.3] });
  }
  return plate(p, 100, 48, { tilt: 8, ay: 44 });
}

/** Kesselrand von vorn: geschmiedetes Eisen mit Nieten, der Sud ist übergelaufen und festgebacken */
function rand(p: Bildwerk, w: number, h: number, runs: number[][]): void {
  const fe = iron(23, RUST, 0.34);
  p.slab([0, h / 2 - 2, 0], [w, h / 2, 6], IRON, (t, q, up) => {
    // der Bauch rundet sich weg: links Licht, rechts Schatten
    t.l = 0.78 - ((q[0] + w) / (2 * w)) * 0.6 + (cloud(q[0] / 5, q[1] / 4, 0, 24) - 0.5) * 0.2;
    return fe(t, q, up);
  }, { group: 1 });
  p.path([[-w, h - 2.6, 5], [0, h - 2.6, 9], [w, h - 2.6, 5]], [2.8, 2.8], IRON, (t, q, up) => ((t.l += 0.12 - ((q[0] + w) / (2 * w)) * 0.24), fe(t, q, up)), { group: 2, step: 9 });
  for (let i = 0; i < Math.round(w / 9); i++) p.orb([-w + 5 + i * 18, h - 9, 6.4], [1.6, 1.6, 1.4], IRON, undefined, { group: 3 });
  for (const [x, n] of runs) {
    p.path([[x, h, 10], [x + 0.8, h - n * 0.5, 10], [x, h - n, 9]], [1.7, 1.2], BREW, () => BREW[1], { group: 4, step: 4 });
    p.orb([x, h - n, 9.4], [2, 2.8, 2], BREW, (t) => BREW[t.x < 0 && t.y > 0 ? 3 : 1], { group: 4 });
  }
}
/** Schaum: Blasen in drei Reihen, die mit f wachsen und platzen */
function schaum(p: Bildwerk, w: number, y: number, r: number, f: number, seed: number): void {
  const n = Math.round((w * 2) / (r * 1.15));
  for (let lay = 0; lay < 3; lay++) for (let k = 0; k <= n; k++) {
    const u = cloud(k * 1.7 + 0.5, lay * 3.1, 0, seed);
    const q = r * (0.5 + 0.62 * Math.abs(Math.sin(k * 1.9 + lay * 1.3 + f * (Math.PI / 4) * (k & 1 ? 1 : -1))));
    const x = -w + 2 + ((k + 0.5 * (lay & 1)) / (n + 0.5)) * (w * 2 - 4);
    p.orb([x, y + (2 - lay) * r * 0.5 + u * 1.6, -8 + lay * 6], [q, q * 0.92, q], BREW, (t) => {
      // eine Blase: dunkle Haut, heller Rand unten, ein Glanzpunkt
      const e = Math.hypot(t.x, t.y) / q;
      if (Math.hypot(t.x + q * 0.36, t.y - q * 0.4) < q * 0.24) return BREW[3];
      return BREW[e > 0.8 ? (t.y > 0 && t.x < q * 0.3 ? 2 : 0) : e > 0.56 && t.y < 0 && t.x > 0 ? 2 : t.y > q * 0.1 - t.x * 0.5 ? 2 : 1];
    }, { group: 10 + lay * 40 + k });
  }
}

/** Der große Kessel: über dem Rand kocht es, daraus ragen ein Schädel und zwei Knochen */
function kessel(f: number): Pix {
  const p = new Bildwerk();
  const B = new Gebein(p, BONE, 2.6, 181, { much: 0.5 });
  const bob = f & 1 ? -1.6 : 0;
  B.shaft([-34, 22, -9], [-61, 77, -9], 1.2);
  B.shaft([31, 22, -9], [57, 71, -9], 1.2);
  const m = rot(24, -12, 4),
    s = 2.9;
  B.schaedel(m, sub([-1, 69 + bob, 0], turn(m, [0, 10.7 * s, 0])), s, { gaps: [2, 5], hole: [3, 8, 2.4, 1.5] });
  // der Sud läuft ihm aus den Augen
  for (const [x, y, n] of [[-2, 47, 11], [12, 45, 8]]) p.path([[x, y + bob, 19], [x + 1, y - n * 0.6 + bob, 20], [x, y - n + bob, 19]], [1.4, 1.1], BREW, () => BREW[1], { group: 5, step: 3 });
  schaum(p, 82, 25, 7.4, f, 25);
  rand(p, 80, 25, [[-56, 16], [-18, 10], [28, 20], [60, 12]]);
  const o = plate(p, 176, 88, { ay: 87 });
  // Spritzer
  for (let k = 0; k < 14; k++) {
    const x = 20 + k * 10.4 + 4 * Math.sin(k * 5),
      y = 46 - ((k * 11 + f * 7) % 26);
    if (!o.has(x, y)) o.disc(x, y, 1.2, 1.2, BREW[k & 1 ? 2 : 1]);
  }
  return o;
}
/** ... und der kleine: darin steckt der Rührstock */
function kochtopf(f: number): Pix {
  const p = new Bildwerk();
  p.path([[10, 12, -4], [17, 28, -4], [26, 43, -4]], [3.2, 3], OAK, bark(26, 3), { group: 5, step: 5 });
  p.orb([26.4, 43.6, -4], [3.4, 3.2, 3.2], OAK, undefined, { group: 5 });
  schaum(p, 38, 16, 5.4, f, 27);
  rand(p, 38, 15, [[-20, 9], [9, 12]]);
  return plate(p, 88, 52, { ay: 51 });
}

// ---------------------------------------------------------------- Schädel, die sich umdrehen

/** doppelt so groß wie bisher, derselbe Körper wie in den Mauern (schaedel.ts), dazu Sprünge und Flecken, die mit ihm mitwandern */
function gaffer(k: number, glow: boolean): Pix {
  const size = 40;
  const p = new Pix(Math.ceil(size * 0.92) + 2, size + 2);
  drawSkull(p, p.w / 2, 1, {
    size,
    yaw: (k / 8) * TAU,
    pitch: 0.08,
    glow: glow ? EYES : undefined,
    skin: (x, y, z) => {
      const w: V3 = [x * 29, y * 29, z * 29];
      const c = crack(w, 17, 12, 1, 0.034);
      if (c > 0) return c > 1 ? -4 : -2.6;
      // Kranznaht und Pfeilnaht
      if (y > 0.26 && Math.abs(z + 0.02 - 0.03 * zig(x * 22)) < 0.018) return -2;
      if (y > 0.2 && z < 0 && Math.abs(x - 0.03 * zig(z * 22)) < 0.018) return -2;
      const n = cloud(w[0] / 7, w[1] / 7, w[2] / 7, 18);
      return n < 0.32 ? -0.9 : n > 0.7 ? 0.3 : 0;
    },
  });
  p.outline(OUT);
  return p;
}

export const beinhausDeko: Deko = {
  ...Object.fromEntries([0, 1, 2, 3, 4].map((k) => ['bh_organist' + k, () => organist(k)])),
  ...Object.fromEntries([0, 1, 2].flatMap((k) => {
    const L = lichter(k);
    return [0, 1, 2].map((f) => [`bh_licht${'abc'[k]}${f}`, () => L(f)]);
  })),
  ...Object.fromEntries([0, 1, 2].flatMap((k) => [
    ['bh_rippe' + k, () => riesenrippe(k)],
    ['bh_grab' + k, () => grab(k)],
    ['bh_pyramide' + k, () => pyramide(k)],
    ['bh_leuchter' + k, () => leuchter(k)],
    ['bh_baum' + k, () => baum(k)],
    ['bh_treiblicht' + k, () => treiblicht(k)],
    ['bh_bug' + k, () => bug(k)],
  ])),
  ...Object.fromEntries([0, 1, 2, 3].flatMap((k) => [
    ['bh_kessel' + k, () => kessel(k)],
    ['bh_topf' + k, () => kochtopf(k)],
  ])),
  bh_wirbel: wirbel,
  bh_haken0: () => haken(0),
  bh_haken1: () => haken(1),
  bh_haufen0: () => haufen(0),
  bh_haufen1: () => haufen(1),
  bh_girlande3: () => girlande(3),
  bh_girlande4: () => girlande(4),
  ...Object.fromEntries([0, 1].flatMap((g) => Array.from({ length: 8 }, (_, k) => [`bh_gaffer${g}${k}`, () => gaffer(k, g === 1)]))),
};
