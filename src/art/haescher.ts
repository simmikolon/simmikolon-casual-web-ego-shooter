// Der Häscher: ein Kettenhund. Man hatte ihn am Tor der Gruft angebunden, damit keiner hineingeht, und ihn dann vergessen. Er hat
// den Maulkorb durchgebissen und die Kette zerrissen; die Stäbe stehen ihm seither um das Maul wie ein zweites Gebiss, und was von
// der Kette übrig ist, schleift er mit. Satt geworden ist er nie: vorn nur Schultern und Kiefer, hinten hört er fast auf, unter der
// aschfahlen Haut zählt man die Rippen. Duckt er sich, stellt sich die Mähne auf, und die Augen werden gelb: dann zur Seite.
//
// Er ist der einzige in der Brut, der auf vier Beinen läuft. Das Skelett aus figur.ts gehört Leuten auf zweien, darum hat er sein
// eigenes (frame). Alle Orte und Winkel sind wie dort: x = seine Linke, y = oben, z = vorn; [Gier, Nick (+ = Nase nach unten), Roll].
// Die Felder heißen hier: hip, hr = Becken, cr = Brust gegen das Becken, nr = Hals gegen die Brust, gr = Kopf gegen den Hals;
// fl, fr und hl, hd = Hinter- und Vorderpfoten (fm, hm = 1: sie hängen am Becken und an der Brust), tl, tr und el, er = wie sie stehen,
// lp = [Mähne, Ohren zurück, Glut der Augen] (je 0..1), lr = [Rute zur Seite, Rute hoch, wie steif], slide = Maul (0..1), solo = 1: nur der Maulkorb.
import { emi, ramp, type Col } from '../gfx/pix';
import { at, between, eight, Figur, film, pose, spray, TAU, type Key, type Move, type MoveName, type Part, type Pose } from './figur';
import { add, joint, mix, mul, noise, norm, Puppet, rot, times, turn, type M3, type Spot, type V3 } from './puppe';

const HIDE = ramp('#0f0c15', '#221d2d', '#3a3244', '#574c5c', '#786a75', '#988a8d', '#b7aaa4');
/** Kopf und Rücken sind dunkler: ein schwarzer Fang, darin leuchten Augen und Zähne */
const MASK = ramp('#07060b', '#13101a', '#221d2b', '#352e3f', '#4d4454', '#6b606a', '#8f8483');
const PALE = ramp('#17121b', '#332a37', '#564852', '#7f6d70', '#a8948f', '#d0beb2');
const MANE = ramp('#050409', '#0c0b13', '#171520', '#272432', '#3d3a4c');
const IRON = ramp('#0a0709', '#1a1114', '#31201f', '#533026', '#7f462c', '#aa663a', '#d29b68');
const HORN = ramp('#1d1510', '#4a3a28', '#85704e', '#bda87c', '#eadbb0');
const MEAT = ramp('#14040a', '#320910', '#571018', '#80201f', '#a83c30', '#cb6a50');
/** altes Blut an den Vorderläufen */
const CRUST = ramp('#0c0406', '#1b0709', '#300b0d', '#481211', '#651d18', '#843126');
const GORE = ramp('#100205', '#250308', '#40060b', '#620a0d', '#8a1212', '#b3241a');
const RED: Col[] = [emi('#ff2a1c'), emi('#ff8a52')],
  HOT: Col[] = [emi('#ffb21e'), emi('#fff0a0')];
const DEAD_EYE: Col = 0x2a1f24;

const K = 1.15;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
/** Der Kopf ist zu groß für ihn */
const S = K * 1.3;
const h = (x: number, y: number, z: number): V3 => [x * S, y * S, z * S];

// ---------------------------------------------------------------- Das Skelett eines Vierbeiners

interface Limb4 {
  s: 1 | -1;
  /** Hüfte oder Schulter, Knie oder Ellbogen, Ferse oder Handwurzel, Pfote; wie die Pfote steht */
  a: V3;
  b: V3;
  c: V3;
  d: V3;
  T: M3;
}
interface Frame4 {
  H: M3;
  hip: V3;
  C: M3;
  chest: V3;
  N: M3;
  nape: V3;
  D: M3;
  head: V3;
  hind: Limb4[];
  fore: Limb4[];
}
function frame(q: Pose): Frame4 {
  const H = rot(...q.hr),
    hip = mul(q.hip, K);
  const C = times(H, rot(...q.cr));
  const chest = at(C, at(H, hip, v(0, 0.8, 9)), v(0, 0.6, 9));
  const N = times(C, rot(...q.nr)),
    nape = at(C, chest, v(0, 3.6, 5.6));
  const D = times(N, rot(...q.gr)),
    head = at(N, nape, v(0, 0, 8.6));
  const low = (o: V3, y: number): V3 => (o[1] < y * K ? [o[0], y * K, o[2]] : o);
  const leg = (s: 1 | -1, M: M3, o: V3, root: V3, foot: V3, turnOf: V3, own: number, l1: number, l2: number, l3: number, pole: V3): Limb4 => {
    const a = at(M, o, root);
    let T = rot(...turnOf),
      d = mul(foot, K);
    if (own) {
      d = at(M, o, d);
      T = times(M, T);
    }
    d = low(d, 2);
    const c = low(at(T, d, v(0, l3, 0)), 1.8);
    const b = low(joint(a, c, l1 * K, l2 * K, turn(M, pole)), 1.8);
    // (reicht das Bein nicht bis dorthin, bleibt die Pfote davor)
    const far = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]),
      k = far > l2 * K * 1.04 ? (l2 * K) / far : 1;
    const c2 = k < 1 ? mix(b, c, k) : c;
    return { s, a, b, c: c2, d: add(d, mul(add(c, mul(c2, -1)), -1)), T };
  };
  const hind = ([1, -1] as const).map((s) => leg(s, H, hip, v(4.6 * s, -0.6, 0.4), s > 0 ? q.fl : q.fr, s > 0 ? q.tl : q.tr, q.fm, 11.2, 11.8, 7.6, [0.2 * s, 0.1, 1]));
  const fore = ([1, -1] as const).map((s) => leg(s, C, chest, v(7.6 * s, -2, 3.4), s > 0 ? q.hl : q.hd, s > 0 ? q.el : q.er, q.hm, 10.6, 13, 4.6, [0.5 * s, -0.05, -1]));
  return { H, hip, C, chest, N, nape, D, head, hind, fore };
}

// ---------------------------------------------------------------- Fell, Eisen, Zähne

/** Kurzes, räudiges Fell: Flecken, an den Gelenken Falten */
const hide =
  (seed: number, dark = 0) =>
  (s: Spot): void => {
    const n = noise(Math.floor(s.x * 0.4 + seed * 7 + 60), Math.floor(s.y * 0.4 + s.z * 0.4 + seed * 3 + 60));
    s.l -= dark;
    if (n > 0.86) s.l += 0.09;
    else if (n < 0.16) s.l -= 0.13;
    if (s.t > 0.82 && Math.sin(s.t * 46) > 0.4) s.l -= 0.12;
  };

/** ... mit Streifen wie bei einer Hyäne: u = wie viele Streifen weit diese Stelle weg ist */
const stripe = (s: Spot, u: number): void => {
  if (u - Math.floor(u) < 0.42) {
    s.ramp = MASK;
    s.l -= 0.2;
  }
};
const striped =
  (seed: number, n: number) =>
  (s: Spot): void => {
    if (s.t > 0.04) stripe(s, s.t * n + 0.22 * Math.sin(Math.atan2(s.nx, s.nz) * 2 + seed) + seed * 0.3);
  };
/** Vorderläufe: bis über die Handwurzel verkrustet */
const caked =
  (seed: number, from: number) =>
  (s: Spot): void => {
    hide(seed)(s);
    if (s.t > from + 0.14 * noise(Math.floor(Math.atan2(s.nx, s.nz) * 2.2 + 20), seed)) {
      s.ramp = CRUST;
    }
  };

/** Der Brustkorb: Rippe an Rippe drückt sich durch die Haut, oben ist er dunkel, unten blass */
const ribs = (s: Spot): void => {
  const y = s.y / K,
    z = s.z / K;
  hide(2)(s);
  if (y > 5) {
    s.ramp = MASK;
    return;
  }
  if (y < -5.4) s.ramp = PALE;
  if (z > 6 || Math.abs(s.nz) > 0.9) return;
  const u = ((((z + y * 0.34 + 40) / 2.75) % 1) + 1) % 1;
  if (u < 0.36) s.l += 0.18;
  else if (u > 0.56) s.l -= 0.42;
};

const rust =
  (seed: number) =>
  (s: Spot): void => {
    s.l += noise(Math.floor(s.t * 9 + seed * 5 + 30), Math.floor(s.x + 30)) > 0.7 ? 0.22 : 0.06;
  };
const iron = (s: Spot): Col | void => {
  // (ein Ring, keine Scheibe: innen ist er hohl)
  if (Math.abs(s.nz) > 0.8 && Math.hypot(s.x, s.y) < 2.9 * S) return IRON[0];
  s.l += Math.floor(Math.atan2(s.ny, s.nx) * 3.2 + 40) % 3 === 0 ? 0.2 : 0;
};

/** Der Maulkorb: oben und unten je eine Hälfte, die Stäbe sind durchgebissen und nach außen gebogen */
function basket(p: Puppet, D: M3, head: V3, J: M3, hinge: V3): void {
  const bar = (M: M3, o: V3, l: V3[], r: number, g: number): void => {
    for (let i = 1; i < l.length; i++) p.limb(at(M, o, l[i - 1]), at(M, o, l[i]), r * S, (i === l.length - 1 ? 0.3 : r) * S, turn(M, [0, 1, 0]), IRON, { group: g, tex: rust(i + g) });
  };
  p.tube(D, head, h(0, -0.4, 6.4), 3.7 * S, 0.7 * S, IRON, { group: 60, tex: iron, clip: (_x, y) => y > -2.2 * S });
  for (const x of [1, -1]) {
    bar(D, head, [h(x * 3.4, -0.5, 6.6), h(x * 3.5, -0.8, 11), h(x * 3.9, -1.8, 13.6), h(x * 4.7, -4.4, 14)], 0.62, 61);
    bar(D, head, [h(x * 1.5, 2.9, 6.6), h(x * 1.6, 2.5, 9.6), h(x * 2.4, 3.9, 12.6)], 0.5, 64);
  }
  p.tube(J, hinge, h(0, 0.4, 4.4), 3.4 * S, 0.7 * S, IRON, { group: 62, tex: iron, clip: (_x, y) => y < 0.4 * S });
  for (const x of [1, -1]) {
    bar(J, hinge, [h(x * 2.9, -1.2, 4.4), h(x * 3, -1.4, 8), h(x * 3.4, -0.4, 10.4), h(x * 4.2, 2.2, 10.8)], 0.62, 63);
    bar(J, hinge, [h(x * 1, -2.7, 4.4), h(x * 1.1, -2.6, 10), h(x * 1.3, -0.8, 12.8), h(x * 1.5, 1.8, 13)], 0.55, 65);
  }
}

function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = GORE;
  const F = frame(q);
  const { H, hip, C, chest, N, nape, D, head } = F;
  const dead = q.off > 0;
  const gape = q.slide;
  const J = times(D, rot(0, 4 + gape * 50, 0)),
    hinge = at(D, head, h(0, -1.9, 2));

  // ================================================================ nur der Maulkorb, der davonfliegt
  if (q.solo === 1) {
    const M = H,
      o = at(M, hip, h(0, 0, -9)),
      L = times(M, rot(0, 6, 0));
    basket(p, M, o, L, at(M, o, h(0, -1.9, 2)));
    return p;
  }

  // ================================================================ Beine
  const paw = (l: Limb4, g: number, big: number, col: Col[]): void => {
    p.ball(l.T, l.d, v(0, 0, 0.2), v(2.7 * big, 1.9, 2.5 * big), col, { group: g, tex: hide(9, col === CRUST ? -0.06 : 0.06) });
    for (const x of [-1.6, 0, 1.6]) {
      const a = at(l.T, l.d, v(x * 1.15 * big, -0.2, 1.7 * big)),
        b = at(l.T, l.d, v(x * 1.6 * big, -1.9, 5 * big - Math.abs(x) * 0.5));
      if (b[1] < 0.6) b[1] = 0.6;
      p.ball(l.T, a, [0, 0, 0], v(1.1 * big, 1.3, 1.4), col, { group: g + 1, tex: hide(9, col === CRUST ? -0.1 : 0.02) });
      p.limb(a, b, 0.8 * K, 0.3, turn(l.T, [0, 1, 0]), HORN, { group: g + 2, tex: (s) => void (s.l += 0.12) });
    }
  };
  F.hind.forEach((l, i) => {
    const g = 10 + i * 8,
      f = turn(H, [0, 0, 1]);
    p.ball(H, l.a, v(0.3 * l.s, -1.6, 0.4), v(2.9, 5.4, 4.6), HIDE, { group: g, tex: (s) => void stripe(s, (s.z + s.y * 0.4) / (6 * K) + 0.2) });
    p.limb(l.a, l.b, 4 * K, 2.5 * K, f, HIDE, { group: g, tex: striped(4 + i, 2.3) });
    p.limb(l.b, mix(l.b, l.c, 0.45), 2.5 * K, 2.1 * K, f, HIDE, { group: g, tex: hide(5 + i) });
    p.limb(mix(l.b, l.c, 0.45), l.c, 2.1 * K, 1.3 * K, f, HIDE, { group: g, tex: hide(5 + i) });
    p.limb(l.c, l.d, 1.55 * K, 1.5 * K, turn(l.T, [0, 0, 1]), HIDE, { group: g, tex: hide(6 + i) });
    paw(l, g + 1, 1, HIDE);
  });
  F.fore.forEach((l, i) => {
    const g = 30 + i * 8,
      f = turn(C, [0, 0, 1]);
    // das Schulterblatt steht über den Rücken hinaus
    p.limb(at(C, chest, v(4.6 * l.s, 8, -2.8)), l.a, 3 * K, 4.4 * K, turn(C, [l.s, 0, 0]), HIDE, { group: g, tex: striped(1, 2.2) });
    p.limb(l.a, l.b, 4.2 * K, 2.6 * K, f, HIDE, { group: g, tex: striped(5 + i, 1.7) });
    p.limb(l.b, l.c, 2.8 * K, 1.7 * K, f, HIDE, { group: g, tex: caked(5 + i, 0.62) });
    p.limb(l.c, l.d, 1.75 * K, 1.6 * K, turn(l.T, [0, 0, 1]), CRUST, { group: g, tex: hide(6 + i) });
    paw(l, g + 1, 1.18, CRUST);
  });

  // ================================================================ Rumpf: hinten hört er fast auf
  p.ball(H, hip, v(0, 0.6, -1), v(5, 4.9, 6), HIDE, { group: 1, tex: (s) => (s.ny > -0.4 ? stripe(s, (s.z + Math.abs(s.x) * 0.3) / (6.6 * K) + 0.15) : undefined) });
  p.limb(at(H, hip, v(0, 1.2, 0)), at(C, chest, v(0, 1, -5)), 4 * K, 4.8 * K, turn(H, [1, 0, 0]), HIDE, { group: 1, tex: striped(7, 2.6) });
  p.ball(C, chest, v(0, -0.8, 0), v(7.4, 8.8, 9.8), HIDE, { group: 1, tex: ribs });
  // vorn an der Brust ein blasser Latz
  p.ball(C, chest, v(0, -1.4, 5), v(5.4, 6.4, 5), PALE, { group: 2, tex: hide(8, 0.05) });
  // die Rute: ein kahler Strick
  {
    let a = at(H, hip, v(0, 2.6, -5.4));
    for (let i = 0; i < 6; i++) {
      const u = Math.sin(q.wave * TAU - i * 0.8) * (1 - q.lr[2]);
      const R = times(H, rot(q.lr[0] * (0.4 + i * 0.2) + 14 * u, 0, 0)),
        t = ((q.lr[1] + (i - 2) * 9 * (1 - q.lr[2])) * Math.PI) / 180;
      const b = add(a, mul(turn(R, [0, Math.sin(t), -Math.cos(t)]), 3.1 * K));
      // (liegt er, ist sie schlaff)
      if (dead && hip[1] < 12 * K) b[1] -= 1.5 * K;
      if (b[1] < 1) b[1] = 1;
      p.limb(a, b, (1.6 - i * 0.2) * K, (1.4 - i * 0.2) * K, turn(H, [0, 1, 0]), HIDE, { group: 5, tex: hide(i, 0.08) });
      a = b;
    }
  }

  // ================================================================ Hals und Halsband
  p.limb(at(C, chest, v(0, 2, 3)), at(N, nape, v(0, -0.6, 5)), 6.2 * K, 4.6 * K, turn(N, [0, 1, 0]), HIDE, { group: 3, tex: hide(10) });
  p.limb(at(N, nape, v(0, -0.6, 4)), head, 4.7 * K, 4.2 * K, turn(N, [0, 1, 0]), HIDE, { group: 3, tex: (s) => void (hide(11)(s), s.t > 0.45 && (s.ramp = MASK)) });
  p.tube(N, nape, v(0, -0.7, 3.4), 5.7 * K, 1.35 * K, IRON, { group: 50, tex: iron });
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.86,
      x = Math.sin(a),
      y = Math.cos(a);
    p.limb(at(N, nape, v(5.4 * x, 5.4 * y - 0.7, 3.4)), at(N, nape, v(8.4 * x, 8.4 * y - 0.7, 3.6)), 0.95 * K, 0.3, turn(N, [0, 0, 1]), IRON, { group: 51, tex: (s) => void (s.l += 0.24) });
  }
  // die Kette: mal sieht man ein Glied von der Seite, mal von der Kante
  {
    let a = at(N, nape, v(3.4, -5.6, 3.8));
    for (let i = 0; i < 6; i++) {
      const u = Math.sin(q.wave * TAU - i * 0.75);
      let d = norm(add([0.12 + 0.26 * u, -1, 0.1], mul(q.wind, 0.55 + i * 0.16)));
      if (a[1] < 1.5) d = norm([0.6, 0, q.wind[2] < 0 ? -1 : 0.6]);
      const b = add(a, mul(d, 2.7 * K));
      if (b[1] < 1) b[1] = 1;
      const m = mix(a, b, 0.5);
      if (i & 1) p.limb(a, b, 0.62 * K, 0.62 * K, [0, 0, 1], IRON, { group: 52, tex: (s) => void (s.l += 0.1) });
      else p.ball(rot(0, 0, 40 * u), m, [0, 0, 0], v(1.5, 1.95, 1), IRON, { group: 53, tex: (s) => (Math.abs(s.x) < 0.62 * K && Math.abs(s.y) < 1 * K ? IRON[0] : void (s.l += 0.16)) });
      a = b;
    }
  }

  // ================================================================ Mähne: von der Stirn bis zur Mitte des Rückens
  const up = q.lp[0];
  for (let i = 0; i < 10; i++) {
    const n = i / 9;
    const [M, o]: [M3, V3] = i < 4 ? [N, at(N, nape, v(0, 3.7, 8 - i * 2.6))] : [C, at(C, chest, v(0, 7 - 0.22 * (i - 4) ** 2 * 0.3, 3 - (i - 4) * 2.7))];
    const l = (3.4 + 3.2 * Math.sin(Math.PI * (0.18 + 0.72 * n))) * (0.78 + 0.62 * up);
    for (const x of [-1.5, 0, 1.5]) {
      const w = x + 0.7 * Math.sin(i * 2.3);
      p.limb(add(o, turn(M, v(w * 0.8, -1.4, 0))), add(o, turn(M, v(w * (1.3 + 0.8 * up), l * (0.5 + 0.5 * up) * (x ? 0.82 : 1), -l * (0.95 - 0.6 * up)))), 1.5 * K, 0.35, turn(M, [0, 0, 1]), MANE, { group: 4, tex: (s) => void (s.l += s.t > 0.55 ? 0.16 : 0) });
    }
  }

  // ================================================================ Kopf
  p.ball(D, head, h(0, 0.6, 1.4), h(4.5, 4.2, 4.9), MASK, { group: 40, tex: hide(12, -0.06) });
  // Kaumuskeln
  for (const s of [1, -1]) p.ball(D, head, h(3.1 * s, -1.3, 1.6), h(2, 3, 3.2), HIDE, { group: 40, tex: hide(13, 0.1) });
  // Schnauze: oben schmal, die Lefzen fehlen ihm
  p.limb(at(D, head, h(0, 0.4, 4)), at(D, head, h(0, -0.9, 12.4)), 3.2 * S, 2.3 * S, turn(D, [0, 1, 0]), MASK, { group: 41, tex: (s) => void (s.z > 0 && Math.sin(s.t * 19) > 0.55 ? (s.l -= 0.22) : hide(14)(s)) });
  p.ball(D, head, h(0, 0.1, 13.6), h(1.8, 1.4, 1.5), MANE, { group: 42, tex: (s) => void (s.l += 0.1) });
  // Rachen, Zunge
  p.ball(D, head, h(0, -2.4 - gape * 1.4, 5.4), h(2.5, 1.2 + gape * 2.4, 5), MEAT, { group: 43, tex: (s) => MEAT[s.nz > 0.5 ? 1 : 0] });
  p.limb(at(D, head, h(0, -2.1, 4)), at(D, head, h(0, -2.7, 12)), 2.5 * S, 1.9 * S, turn(D, [0, 1, 0]), MEAT, { group: 44, tex: (s) => void (s.l += 0.1) });
  p.limb(at(J, hinge, h(0, -0.9, 0)), at(J, hinge, h(0, -0.7, 10)), 2.5 * S, 1.7 * S, turn(J, [0, 1, 0]), HIDE, { group: 45, tex: (s) => void (s.nz > 0.25 ? ((s.ramp = MEAT), (s.l -= 0.05)) : hide(15, 0.04)(s)) });
  // Zähne: hinten kurz, vorn die Fänge
  for (const s of [1, -1]) {
    for (const [z, l] of [[5, 1.3], [7, 1.6], [9, 1.5], [11.6, 3.6]]) p.limb(at(D, head, h(s * 1.75, -2.7, z)), at(D, head, h(s * 1.9, -3.2 - l, z + 0.4)), 0.78 * S, 0.3, turn(D, [0, 0, 1]), HORN, { group: 46, tex: (t) => void (t.l += 0.25) });
    for (const [z, l] of [[4, 1.2], [6, 1.4], [9.4, 3.2]]) p.limb(at(J, hinge, h(s * 1.4, 0.4, z)), at(J, hinge, h(s * 1.65, 0.9 + l, z + 0.3)), 0.72 * S, 0.3, turn(J, [0, 0, 1]), HORN, { group: 47, tex: (t) => void (t.l += 0.2) });
  }
  if (gape > 0.45) {
    let a = at(J, hinge, h(0, 0.9, 4));
    for (let i = 0; i < 3; i++) {
      const b = add(a, mul(norm(add(turn(J, [0.4 * Math.sin(q.wave * TAU * 2 - i), 0.12 - i * 0.4, 1]), mul(q.wind, 0.3))), 2.9 * S));
      p.limb(a, b, (1.5 - i * 0.25) * S, (1.3 - i * 0.3) * S, turn(D, [0, 1, 0]), MEAT, { group: 48, tex: (t) => void (t.l += 0.26) });
      a = b;
    }
  }
  // Augen: tief unter den Brauen; duckt er sich, werden sie gelb
  const heat = q.lp[2];
  for (const s of [1, -1]) {
    p.ball(D, head, h(s * 2.4, 1.8, 5.2), h(1.5 + 0.4 * heat, 1.2 + 0.45 * heat, 1.4), MANE, { group: 49, tex: (t) => (dead ? DEAD_EYE : (heat > 0.5 ? HOT : RED)[t.f > 0.86 ? 1 : 0]) });
    p.limb(at(D, head, h(s * 0.9, 2.5, 6.2)), at(D, head, h(s * 4.1, 4, 3.9)), 1 * S, 0.9 * S, turn(D, [0, 1, 0]), MASK, { group: 40, tex: (t) => void (t.l += 0.12) });
    // Ohren: spitz, das linke eingerissen
    const b = q.lp[1],
      tip: V3 = s > 0 ? [5.6, 5.6, -1.4] : [6.2, 7.6, -1.6],
      flat: V3 = [5, 3.2, -4.6];
    p.limb(at(D, head, h(s * 3.3, 2.6, 0.4)), at(D, head, h(s * (tip[0] + (flat[0] - tip[0]) * b), tip[1] + (flat[1] - tip[1]) * b, tip[2] + (flat[2] - tip[2]) * b)), 1.7 * S, 0.4 * S, turn(D, [0, 0, 1]), MASK, {
      group: 39,
      tex: (t) => void (t.nz > 0.35 && Math.abs(t.nx) < 0.6 ? ((t.ramp = MEAT), (t.l -= 0.28)) : (t.l -= 0.04)),
    });
  }
  if (!q.worn) basket(p, D, head, J, hinge);

  // ================================================================ Was ihn trifft
  p.muzzle = at(D, head, h(0, 1.4, 6));
  const hit = at(C, chest, v(-3.4, 0.6, 8));
  if (q.hurt > 0) {
    p.wounds.push({ at: hit, r: q.hurt });
    if (q.hurt > 3) p.wounds.push({ at: at(C, chest, v(6.6, -1, -2)), r: q.hurt * 0.8 }, { at: at(C, chest, v(-6.6, 1, 0)), r: q.hurt * 0.8 });
  }
  // (angeschlagen: der Korb ist weg und mit ihm die halbe Lefze, an der Flanke liegen die Rippen frei)
  if (q.worn) p.wounds.push({ at: at(D, head, h(3, -0.6, 9)), r: 2.6 }, { at: at(D, head, h(-3, -1.4, 7)), r: 2.2 }, { at: at(C, chest, v(7, 0, -4)), r: 5 }, { at: at(C, chest, v(-6.6, 3, 3)), r: 3.4 });
  if (q.spray > 0) spray(p, C, hit, q.spray);
  return p;
}

// ---------------------------------------------------------------- Bewegungen

/** Vier Pfoten am Boden, der Kopf auf Höhe der Schultern: darauf beruht alles andere */
const stand = (...o: Part[]): Pose =>
  pose(
    {
      hip: [0, 24.6, -14.4],
      hr: [0, -9, 0],
      cr: [0, 4, 0],
      nr: [0, -4, 0],
      gr: [0, 10, 0],
      gm: 0,
      fl: [5, 2, -18],
      fr: [-5, 2, -14.6],
      tl: [8, -20, 0],
      tr: [-8, -20, 0],
      hl: [9, 2, 8],
      hd: [-9, 2, 10.5],
      el: [8, -8, 0],
      er: [-8, -8, 0],
      al: 0,
      ar: 0,
      lp: [0.25, 0, 0],
      lr: [0, -40, 0.4],
      slide: 0.2,
      wind: [0, 0, 0],
      wave: 0,
    },
    ...o,
  );

/** Wache: 0–3 er atmet, 4 er hat die Nase am Boden, 5 er hebt den Kopf und lauscht */
const guard = (f: number): Pose => {
  const b = [0, 0.55, 1, 0.5, 0, 0.2][f];
  const o: Part = { hip: [0, 24.2 + 0.4 * b, -14.4], cr: [0, 4 - 1.4 * b, 0], nr: [0, 2 - 3 * b, 0], gr: [0, 10 + 2 * b, 0], lr: [14 * (b - 0.5), -44, 0.3], slide: 0.16 + 0.14 * b, wave: 0.5 * b, wind: [0.1 * (b - 0.5), 0, 0] };
  if (f === 4) return stand(o, { hip: [0, 25, -14.4], hr: [0, 2, 0], cr: [4, 14, 0], nr: [8, 30, 0], gr: [6, -8, 0], hl: [9.4, 2, 5], hd: [-9.4, 2, 12], lp: [0.1, 0.5, 0], lr: [0, -20, 0.6], slide: 0.3, wave: 0.7 });
  if (f === 5) return stand(o, { hip: [0, 24, -14.4], hr: [0, -13, 0], cr: [6, 0, 0], nr: [20, -38, 0], gr: [16, 34, 14], lp: [0.35, 0, 0], lr: [0, -10, 0.8], slide: 0.05, wave: 0.2 });
  return stand(o);
};

/** Bahn einer Pfote gegenüber ihrem Platz: duty = so lange steht sie, reach = so weit greift sie aus. [nach vorn, Höhe, Neigung] */
const tread = (ph: number, duty: number, reach: number, lift: number, fold: number): V3 => {
  ph -= Math.floor(ph);
  if (ph < duty) {
    const u = ph / duty;
    return [reach * (1 - 2 * u), 0, -30 + 58 * u];
  }
  const u = (ph - duty) / (1 - duty),
    m = u * u * (3 - 2 * u);
  return [reach * (2 * m - 1), lift * Math.sin(Math.PI * Math.min(1, u * 1.06)), 28 - 58 * m + fold * Math.sin(Math.PI * u)];
};
/** Alle vier Pfoten eines Gangs: Phasen hinten links, hinten rechts, vorn links, vorn rechts */
const paws = (ph: number, at4: number[], duty: number, reach: number, lift: number, x = 1): Part => {
  const [a, b, c, d] = at4.map((o, i) => tread(ph + o, duty, reach, lift, i < 2 ? 30 : 74));
  return {
    fl: [5 * x, 2 + a[1], -14.4 + a[0]], tl: [5, a[2], 0], fr: [-5 * x, 2 + b[1], -14.4 + b[0]], tr: [-5, b[2], 0],
    hl: [8.4 * x, 2 + c[1], 8.6 + c[0]], el: [5, c[2] + 6, 0], hd: [-8.4 * x, 2 + d[1], 8.6 + d[0]], er: [-5, d[2] + 6, 0],
  };
};

/** Galopp: hinten stößt er sich ab, streckt sich, vorn fängt er sich und zieht den Rücken krumm */
const gallop = (ph: number): Pose => {
  const c = Math.cos((ph - 0.12) * TAU),
    s = Math.sin((ph - 0.12) * TAU);
  // (c = 1: die Hinterläufe stehen, der Rücken ist krumm; c = -1: er liegt lang gestreckt)
  return stand(paws(ph, [0, 0.9, 0.52, 0.42], 0.25, 13.5, 8), {
    hip: [0, 24.6 + 1.4 * s, -14.4 + 1.2 * c],
    hr: [0, -7 - 9 * c - 5 * s, 2 * s],
    cr: [0, 4 + 13 * c, -2 * s],
    nr: [0, 0 - 9 * c + 5 * s, 0],
    gr: [0, 9 + 4 * c, 0],
    lp: [0.55, 0.7, 0],
    lr: [5 * s, 2 - 22 * c, 0.6],
    slide: 0.34 + 0.2 * s,
    wind: [0.1 * s, 0.35 + 0.3 * c, -1.3],
    wave: ph * 2,
  });
};
/** Schleichen: der Bauch tief, die Schulterblätter gehen auf und ab */
const prowl = (ph: number): Pose => {
  const s = Math.sin(ph * TAU),
    c = Math.cos(ph * 2 * TAU);
  return stand(paws(ph, [0, 0.5, 0.75, 0.25], 0.62, 11, 5), {
    hip: [0.7 * s, 22.6 + 0.5 * c, -14.4],
    hr: [-4 * s, -4 + c, 4 * s],
    cr: [8 * s, 5 - c, -7 * s],
    nr: [-3 * s, 13 + 2 * c, 0],
    gr: [-3 * s, -2, 3 * s],
    lp: [0.5, 0.45, 0],
    lr: [14 * s, -36, 0.4],
    slide: 0.22 + 0.08 * c,
    wind: [0.1 * s, 0, -0.35],
    wave: ph,
  });
};
/** Er umkreist einen: im Trab, und lässt ihn dabei nicht aus den Augen (side = 1: er sieht nach rechts) */
const circle = (ph: number, side: number): Pose => {
  const s = Math.sin(ph * TAU),
    c = Math.cos(ph * 2 * TAU);
  return stand(paws(ph, [0, 0.5, 0.5, 0], 0.38, 12, 7), {
    hip: [0, 24.2 - 1.1 * c, -14.4],
    hr: [-3 * s, -8, 3 * s],
    cr: [5 * s - 9 * side, 4, -3 * s],
    nr: [-30 * side, 6, -4 * side],
    gr: [-32 * side, 4, -6 * side],
    lp: [0.6, 0.2, 0],
    lr: [-16 * side + 8 * s, -24, 0.5],
    slide: 0.32 + 0.1 * c,
    wind: [0.12 * s, 0.1, -0.7],
    wave: ph,
  });
};

// ---- Er duckt sich, die Mähne steht auf, der Hintern wackelt – und dann kommt er
const LOW = stand({ hip: [0, 21.4, -15], hr: [0, 8, 0], cr: [0, 5, 0], nr: [0, 0, 0], gr: [0, -6, 0], hl: [11, 2, 14], hd: [-11, 2, 14], fl: [6.4, 2, -15], fr: [-6.4, 2, -15], lp: [0.8, 0.8, 0.4], lr: [0, 10, 0.8], slide: 0.5, wave: 0.2 });
const DUCK = stand({ hip: [0.8, 18.6, -17], hr: [0, 12, 3], cr: [0, 6, -3], nr: [0, 4, 0], gr: [0, -20, 0], hl: [12.6, 2, 13], hd: [-12.6, 2, 13], fl: [7, 2, -14], fr: [-7, 2, -14], tl: [10, -40, 0], tr: [-10, -40, 0], lp: [1, 1, 1], lr: [0, 34, 1], slide: 0.85, wave: 0.5 });
const DUCK2 = pose(DUCK, { hip: [-0.8, 18.2, -17.6], hr: [0, 12, -3], cr: [0, 6, 3], slide: 0.95, wave: 0.8 });
/** im Satz: abgestoßen, lang gestreckt, die Klauen voran */
const PUSH = stand({ hip: [0, 25, -10], hr: [0, -24, 0], cr: [0, -4, 0], nr: [0, 14, 0], gr: [0, -4, 0], fl: [5.4, 3, -24], fr: [-5.4, 3, -23], tl: [6, 40, 0], tr: [-6, 40, 0], hl: [9, 20, 24], hd: [-9, 23, 22], el: [0, 70, 0], er: [0, 60, 0], lp: [0.8, 1, 1], lr: [0, -30, 0.9], slide: 0.7, wind: [0, 0.2, -1.2], wave: 0.1 });
const FLY = stand({ hip: [0, 18, -13], hr: [0, -5, 0], cr: [0, -3, 0], nr: [0, 2, 0], gr: [0, -8, 0], fl: [6, 10, -34], fr: [-6, 8, -33], tl: [4, 86, 0], tr: [-4, 80, 0], hl: [14, 21, 26], hd: [-14.5, 23, 27], el: [14, -66, 0], er: [-14, -60, 0], lp: [0.9, 1, 1], lr: [0, 6, 1], slide: 1, wind: [0, 0.3, -1.6], wave: 0.45 });
const GRAB = stand({ hip: [0, 22, -13], hr: [0, 12, 0], cr: [0, 4, 0], nr: [0, -8, 0], gr: [0, -14, 0], fl: [6, 14, -29], fr: [-6, 16, -30], tl: [4, 70, 0], tr: [-4, 76, 0], hl: [12, 9, 28], hd: [-12, 12, 29], el: [8, -44, 0], er: [-8, -44, 0], lp: [1, 1, 1], lr: [0, 26, 1], slide: 1.1, wind: [0, 0.5, -1.4], wave: 0.8 });
/** gelandet: vorn stemmt er sich ein, das Hinterteil kommt nach; dann schüttelt er sich */
const BRACE = stand({ hip: [0, 27, -9], hr: [0, 24, 0], cr: [0, 4, 0], nr: [0, 12, 0], gr: [0, -8, 0], hl: [10.6, 2, 19], hd: [-10.6, 2, 21], el: [10, -40, 0], er: [-10, -40, 0], fl: [6, 11, -16], fr: [-6, 8, -14], tl: [8, 40, 0], tr: [-8, 30, 0], lp: [0.8, 1, 0.4], lr: [0, 40, 0.9], slide: 0, wind: [0, 0.6, 0.9], wave: 0.1 });
const SKID = stand({ hip: [1, 15.6, -13], hr: [6, -14, 7], cr: [0, 6, -5], nr: [0, 22, 0], gr: [0, 6, 0], hl: [12, 2, 19], hd: [-12, 2, 20], el: [12, -44, 0], er: [-12, -44, 0], fl: [8, 2, -6], fr: [-8, 2, -9], tl: [16, -62, 0], tr: [-16, -62, 0], lp: [0.5, 0.9, 0], lr: [10, -4, 0.7], slide: 0.1, wind: [0, 0.2, 1.1], wave: 0.4 });
const shake = (s: number): Pose => stand({ hip: [0, 22.6, -14], hr: [0, -4, -5 * s], cr: [0, 6, 9 * s], nr: [10 * s, 16, 14 * s], gr: [14 * s, 4, 26 * s], hl: [10.4, 2, 12], hd: [-10.4, 2, 13], fl: [6, 2, -15], fr: [-6, 2, -14], lp: [0.7, 0.5, 0], lr: [-24 * s, -30, 0], slide: 0.3, wind: [1.1 * s, 0.4, 0], wave: 0.25 + 0.25 * s });

// ---- Treffer: rechte Schulter, linke Flanke, in die Brust
const RIGHT = stand({ hip: [1, 23.6, -15.6], hr: [-8, -4, 6], cr: [-16, 0, 10], nr: [26, -8, 14], gr: [22, 10, 14], hl: [11, 2, 6], hd: [-9, 9, 11], er: [-6, 60, 0], fl: [6, 2, -17], fr: [-6, 2, -15], lp: [0.7, 1, 0], lr: [-20, 10, 0.4], slide: 0.8, hurt: 2.8, wind: [0.7, 0.4, 0.3], wave: 0.2 });
const LEFT = stand({ hip: [-1, 23.6, -15.6], hr: [10, -4, -7], cr: [18, 0, -10], nr: [-28, -8, -14], gr: [-22, 10, -14], hl: [9, 9, 11], el: [6, 60, 0], hd: [-11, 2, 6], fl: [6, 2, -15], fr: [-6, 2, -17], lp: [0.7, 1, 0], lr: [20, 10, 0.4], slide: 0.8, hurt: 2.8, wind: [-0.7, 0.4, 0.3], wave: 0.6 });
const CHEST = stand({ hip: [0, 20, -18], hr: [0, -8, 0], cr: [0, 12, 0], nr: [0, 24, 0], gr: [0, 26, 0], hl: [10.6, 2, 10], hd: [-10.6, 2, 11], el: [10, -34, 0], er: [-10, -34, 0], fl: [6.4, 2, -13], fr: [-6.4, 2, -13], tl: [10, -46, 0], tr: [-10, -46, 0], lp: [0.6, 1, 0], lr: [0, -60, 0.8], slide: 0.4, hurt: 3, wind: [0, 0.5, 0.6], wave: 0.4 });

// ---------------------------------------------------------------- Sterben
// (die Pfoten hängen von Anfang an am Leib: so lässt er sich drehen, wie man will)
const DEAD: Part = { fm: 1, hm: 1, off: 1, lp: [0.1, 0.8, 0], lr: [0, -10, 0.5], tl: [0, -10, 0], tr: [0, -10, 0], el: [0, 10, 0], er: [0, 10, 0] };
const STILL: Part = { fl: [4, -17, -5], fr: [-3, -18, 3], tl: [0, 20, 0], tr: [0, -20, 0], hl: [6, -17, 7], hd: [-5, -20, 1], el: [0, 34, 0], er: [0, 50, 0] };
/** Herumgerissen: er bäumt sich auf, fällt auf die Seite, die Läufe treten noch zweimal nach */
const OVER: Key[] = [
  [0, stand(DEAD, { off: 0, hip: [0, 23.6, -16], hr: [0, -26, 8], cr: [0, -8, 8], nr: [0, -14, 10], gr: [0, 6, 10], fl: [5, -21, -9], fr: [-5, -21, -8], hl: [10, -8, 15], hd: [-9, -13, 14], el: [0, 40, 0], er: [0, 60, 0], hurt: 3.2, spray: 0.6, slide: 0.9, wind: [0, 0.4, 0.8], wave: 0.1 })],
  [1.3, stand(DEAD, { off: 0, hip: [2, 20, -20], hr: [-16, -36, 40], cr: [0, -12, 8], nr: [10, -20, 0], gr: [6, -10, 10], fl: [6, -20, -2], fr: [-5, -21, -9], hl: [12, -6, 17], hd: [-8, -9, 17], el: [0, 20, 0], er: [0, 40, 0], hurt: 4, spray: 1.1, slide: 1, wind: [0.4, 0.8, 0.6], wave: 0.4 })],
  [2.5, stand(DEAD, { off: 0, hip: [4, 10, -24], hr: [-26, -12, 78], cr: [0, -4, 6], nr: [12, -8, 0], gr: [10, 0, 0], fl: [7, -20, 4], fr: [-4, -20, -6], hl: [12, -14, 14], hd: [-6, -16, 12], hurt: 4.6, spray: 0.8, slide: 0.8, wind: [0.4, 1.2, 0], wave: 0.7 })],
  [3.4, stand(DEAD, { off: 0, hip: [5, 5.6, -26], hr: [-30, 0, 94], cr: [0, 2, -2], nr: [-6, 10, 0], gr: [-8, 6, 0], fl: [12, -17, 2], fr: [-2, -20, -8], hl: [15, -15, 8], hd: [-3, -20, 9], hurt: 5, slide: 0.3, wind: [0, 1, 0], wave: 0.9 })],
  [4.6, stand(DEAD, { off: 0, hip: [5, 6, -26], hr: [-30, 0, 88], cr: [0, 4, 0], nr: [0, -14, 0], gr: [0, -10, 0], fl: [5, -13, 8], fr: [-3, -20, -9], tl: [0, 60, 0], hl: [8, -12, 14], hd: [-4, -20, -2], el: [0, 70, 0], hurt: 5.2, slide: 0.9, wind: [0, 0, 0], wave: 1.1 })],
  [5.8, stand(DEAD, { hip: [5, 5.4, -26], hr: [-30, 0, 90], cr: [0, 2, 0], nr: [0, 0, 0], gr: [0, -4, 0], fl: [5, -19, -9], fr: [-3, -15, 5], hl: [7, -21, 3], hd: [-4, -14, 12], er: [0, 60, 0], hurt: 5.4, slide: 0.5, wave: 1.2 })],
  [7.4, stand(DEAD, STILL, { hip: [5, 5.2, -26], hr: [-30, 0, 91], cr: [0, 3, 0], nr: [-4, 8, 0], gr: [-6, 6, 0], hurt: 5.8, slide: 0.62, wave: 1.3 })],
];
/** Vorn knickt er ein, das Kinn schlägt auf; er stemmt sich noch einmal hoch und heult – dann kippt er um */
const FOLD: Key[] = [
  [0, stand(DEAD, { off: 0, hip: [0, 21.6, -16], hr: [0, 2, 0], cr: [0, 12, 0], nr: [0, 20, 0], gr: [0, 20, 0], fl: [6, -19.4, 1], fr: [-6, -19.4, 1], hl: [10, -17, 9], hd: [-10, -17, 9], hurt: 3.4, spray: 0.6, slide: 0.6, wind: [0, 0.4, 0.4], wave: 0.2 })],
  [1.5, stand(DEAD, { off: 0, hip: [0, 22, -14], hr: [2, 32, -4], cr: [0, -4, 0], nr: [0, 0, 0], gr: [0, -22, 6], fl: [5, -18, 9], fr: [-5, -18, 7], tl: [0, -30, 0], tr: [0, -30, 0], hl: [11, -4, 10], hd: [-11, -6, 6], el: [0, 50, 0], er: [0, 60, 0], hurt: 4, spray: 0.9, slide: 0, wind: [0, 0.9, 0.2], wave: 0.5 })],
  [3, stand(DEAD, { off: 0, hip: [0, 20.4, -13], hr: [0, 28, 3], cr: [0, -4, 0], nr: [6, 2, 0], gr: [10, -18, 8], fl: [5, -17, 8], fr: [-5, -17, 6], tl: [0, -30, 0], tr: [0, -30, 0], hl: [11, -5, 12], hd: [-11, -6, 9], el: [0, 30, 0], er: [0, 40, 0], hurt: 4.2, slide: 0.2, wind: [0, 0, 0], wave: 0.7 })],
  [4.8, stand(DEAD, { off: 0, hip: [0, 20.4, -13], hr: [0, 10, -4], cr: [0, -14, 0], nr: [0, -42, 0], gr: [0, -16, -8], fl: [5, -18, 2], fr: [-5, -18, 1], tl: [0, -20, 0], tr: [0, -20, 0], hl: [11, -15, 12], hd: [-11, -14, 14], el: [0, -20, 0], er: [0, -20, 0], lp: [0.3, 1, 0], hurt: 4.6, slide: 0.95, wind: [0, 0, 0.2], wave: 0.9 })],
  [6, stand(DEAD, { hip: [-2, 15, -13], hr: [4, 8, -34], cr: [0, 0, -8], nr: [0, -8, 0], gr: [0, 0, -10], fl: [6, -16, 2], fr: [-6, -14, 5], hl: [11, -14, 8], hd: [-11, -13, 12], hurt: 5, slide: 0.5, wind: [-0.3, 0.6, 0], wave: 1.1 })],
  [7, stand(DEAD, { hip: [-5, 6, -13], hr: [10, 0, -84], cr: [0, 0, -8], nr: [6, 6, 0], gr: [6, 6, 0], fl: [3, -19, -2], fr: [-9, -17, 5], hl: [4, -20, 6], hd: [-13, -15, 9], hurt: 5.4, slide: 0.2, wind: [-0.3, 0.8, 0], wave: 1.2 })],
  [8.6, stand(DEAD, { fl: [3, -18, 3], fr: [-4, -17, -5], tl: [0, -20, 0], tr: [0, 20, 0], hl: [5, -20, 1], hd: [-6, -17, 7], el: [0, 50, 0], er: [0, 34, 0], hip: [-5, 5.2, -13], hr: [10, 0, -91], cr: [0, 3, 0], nr: [4, 8, 0], gr: [6, 6, 0], hurt: 5.8, slide: 0.6, wave: 1.3 })],
];
/** Im vollen Lauf: die Vorderläufe sind weg, er überschlägt sich über den eigenen Kopf und bleibt verdreht liegen */
const TUMBLE: Key[] = [
  [0, stand(DEAD, { off: 0, hip: [0, 25.4, -13], hr: [0, 6, 0], cr: [0, 8, 0], nr: [0, 4, 0], gr: [0, 0, 0], fl: [5, -18, -10], fr: [-5, -19, -13], tl: [0, 40, 0], tr: [0, 50, 0], hl: [8, -12, 12], hd: [-8, -10, 8], el: [0, 70, 0], er: [0, 80, 0], hurt: 3, spray: 0.6, slide: 0.8, wind: [0, 0.4, -1], wave: 0.1 })],
  [1.2, stand(DEAD, { off: 0, hip: [0, 26, -9], hr: [0, 40, 4], cr: [0, 6, 0], nr: [0, 24, 0], gr: [0, 6, 0], fl: [6, -17, -14], fr: [-6, -15, -16], tl: [0, 70, 0], tr: [0, 76, 0], hl: [10, -8, 4], hd: [-10, -7, 0], el: [0, 90, 0], er: [0, 100, 0], hurt: 3.8, spray: 1, slide: 0.3, wind: [0, 1, -0.8], wave: 0.4 })],
  [2.4, stand(DEAD, { off: 0, hip: [0, 32, 3], hr: [4, 100, 6], cr: [0, 16, 0], nr: [0, 40, 0], gr: [0, 20, 0], fl: [7, -14, -14], fr: [-8, -18, -12], tl: [0, 60, 0], tr: [0, 70, 0], hl: [11, -10, 8], hd: [-11, -13, 4], el: [0, 40, 0], er: [0, 60, 0], hurt: 4.2, spray: 0.8, slide: 0.2, wind: [0, 1.6, 0], wave: 0.7 })],
  [3.6, stand(DEAD, { off: 0, hip: [1, 21, 22], hr: [8, 152, 4], cr: [0, 12, 0], nr: [0, 24, 0], gr: [0, 10, 0], fl: [8, -18, -6], fr: [-7, -16, -10], tl: [0, 30, 0], tr: [0, 40, 0], hl: [12, -16, 8], hd: [-11, -18, 2], hurt: 4.6, slide: 0.7, wind: [0, 1.4, 0.6], wave: 0.9 })],
  [4.6, stand(DEAD, { hip: [2, 8, 30], hr: [12, 184, 16], cr: [0, 0, 0], nr: [0, 6, 0], gr: [0, -4, 0], fl: [9, -18, 4], fr: [-8, -15, 8], hl: [13, -17, 4], hd: [-11, -14, 10], hurt: 5, slide: 0.5, wind: [0, 1, 0.4], wave: 1 })],
  [6, stand(DEAD, { hip: [4, 6, 30], hr: [16, 180, 66], cr: [0, 2, 8], nr: [0, -4, 0], gr: [0, -8, 0], fl: [6, -19, -4], fr: [-6, -13, 8], hl: [10, -19, 4], hd: [-7, -13, 10], er: [0, 60, 0], hurt: 5.4, slide: 0.8, wind: [0, 0.2, 0], wave: 1.2 })],
  [7.4, stand(DEAD, STILL, { hip: [5, 5.2, 30], hr: [18, 180, 91], cr: [0, 4, 0], nr: [-4, 14, 0], gr: [-6, 8, 0], hurt: 5.8, slide: 0.56, wave: 1.3 })],
];
/** Mitten im Satz getroffen: er krümmt sich in der Luft, schlägt mit der Seite auf und rutscht aus */
const SHOT: Key[] = [
  [0, stand(DEAD, { off: 0, hip: [0, 18, -13], hr: [0, -6, 6], cr: [0, 0, 10], nr: [0, -20, 10], gr: [0, 0, 10], fl: [6, -12, -17], fr: [-6, -10, -19], tl: [0, 86, 0], tr: [0, 80, 0], hl: [13, -2, 20], hd: [-12, -8, 16], el: [0, -40, 0], er: [0, 20, 0], lp: [0.9, 1, 1], hurt: 3.2, spray: 0.7, slide: 1.1, wind: [0, 0.3, -1.2], wave: 0.1 })],
  [1, stand(DEAD, { off: 0, hip: [1, 20, -11], hr: [12, 4, 36], cr: [6, 24, 10], nr: [0, 30, 0], gr: [0, 20, 0], fl: [6, -13, 6], fr: [-6, -12, 2], tl: [0, 30, 0], tr: [0, 40, 0], hl: [9, -11, 4], hd: [-8, -12, 2], el: [0, 90, 0], er: [0, 90, 0], hurt: 4, spray: 1.1, slide: 0.5, wind: [0, 1, -0.6], wave: 0.4 })],
  [2, stand(DEAD, { off: 0, hip: [2, 13, -8], hr: [30, 10, 74], cr: [6, 18, 6], nr: [0, 26, 0], gr: [0, 16, 0], fl: [6, -13, 8], fr: [-6, -13, 4], hl: [9, -13, 5], hd: [-8, -13, 3], el: [0, 80, 0], er: [0, 80, 0], hurt: 4.4, spray: 0.7, slide: 0.4, wind: [0, 1.5, 0], wave: 0.6 })],
  [3, stand(DEAD, { off: 0, hip: [3, 6, -6], hr: [48, 0, 98], cr: [0, 0, -4], nr: [-10, -6, 0], gr: [-10, -8, 0], fl: [14, -14, 4], fr: [0, -20, -4], hl: [16, -13, 8], hd: [0, -20, 6], hurt: 5, slide: 1, wind: [0, 0.4, 0.8], wave: 0.8 })],
  [4.2, stand(DEAD, { hip: [4, 7.4, -5], hr: [66, 0, 84], cr: [0, 4, 0], nr: [4, 6, 0], gr: [4, 4, 0], fl: [6, -16, 8], fr: [-4, -18, 3], hl: [9, -16, 10], hd: [-5, -19, 5], hurt: 5.2, slide: 0.4, wind: [0.6, 0.6, 0.6], wave: 1 })],
  [6.4, stand(DEAD, STILL, { hip: [5, 5.2, -4], hr: [80, 0, 91], cr: [0, 3, 0], nr: [-4, 10, 0], gr: [-6, 6, 0], hurt: 5.8, slide: 0.66, wave: 1.2 })],
];
/** Von einer Explosion erfasst: es wirft ihn auf den Rücken, die Läufe stehen in die Luft – und kippen dann zur Seite */
const FLUNG: Key[] = [
  [0, stand(DEAD, { off: 0, hip: [0, 28, -13], hr: [0, -32, 6], cr: [0, -14, 0], nr: [0, -20, 0], gr: [0, -6, 0], fl: [8, -19, 4], fr: [-8, -20, -2], hl: [14, -9, 15], hd: [-14, -5, 16], hurt: 3.6, spray: 0.8, slide: 1, wind: [0, 0.4, 1.2], wave: 0.1 })],
  [1.4, stand(DEAD, { off: 0, hip: [1, 44, -20], hr: [10, -78, 14], cr: [0, -16, 4], nr: [0, -14, 0], gr: [0, -8, 0], fl: [9, -18, 8], fr: [-8, -21, 4], hl: [15, -13, 12], hd: [-15, -9, 13], hurt: 4.4, spray: 1.4, slide: 1.1, wind: [0, -0.4, 1.2], wave: 0.4 })],
  [2.8, stand(DEAD, { hip: [2, 45, -26], hr: [16, -128, 20], cr: [0, 4, 0], nr: [0, 16, 0], gr: [0, 6, 0], fl: [8, -20, -4], fr: [-9, -17, 4], hl: [13, -18, 2], hd: [-14, -15, 6], hurt: 4.8, slide: 0.8, wind: [0, 0.6, 0.8], wave: 0.7 })],
  [4.2, stand(DEAD, { hip: [3, 26, -28], hr: [20, -164, 12], cr: [0, 12, 0], nr: [0, 24, 0], gr: [0, 10, 0], fl: [8, -20, 3], fr: [-8, -18, -4], hl: [12, -19, 4], hd: [-13, -18, -1], hurt: 5, slide: 0.9, wind: [0, 1.4, 0], wave: 0.9 })],
  [5.2, stand(DEAD, { hip: [3, 7.6, -28], hr: [22, -182, 0], cr: [0, 0, 0], nr: [0, 4, 0], gr: [0, -6, 0], fl: [10, -17, 6], fr: [-9, -19, -4], hl: [14, -17, 9], hd: [-14, -18, 2], hurt: 5.2, slide: 0.5, wind: [0, 1, 0], wave: 1 })],
  [7, stand(DEAD, { hip: [3, 7.2, -28], hr: [22, -180, -10], cr: [0, 2, -4], nr: [0, 8, 0], gr: [0, 0, 0], fl: [6, -19, -2], fr: [-9, -18, 3], tl: [0, 10, 0], hl: [9, -20, 3], hd: [-12, -18, 7], el: [0, 60, 0], er: [0, 50, 0], hurt: 5.4, slide: 0.8, wave: 1.1 })],
  [9, stand(DEAD, { fl: [3, -18, 3], fr: [-4, -17, -5], tl: [0, -20, 0], tr: [0, 20, 0], hl: [5, -20, 1], hd: [-6, -17, 7], el: [0, 50, 0], er: [0, 34, 0], hip: [2, 5.2, -28], hr: [24, -180, -91], cr: [0, 3, 0], nr: [4, 10, 0], gr: [6, 6, 0], hurt: 5.8, slide: 0.6, wave: 1.3 })],
];

/** Der Maulkorb, der davonfliegt: er überschlägt sich, springt noch einmal auf und bleibt liegen, wie eine Falle, die keiner gestellt hat */
const CAGE: Pose[] = [
  [28, 26, 0, 2, 0],
  [24, 36, -70, 6, 20],
  [18, 41, -150, 10, 40],
  [12, 39, -235, 13, 50],
  [6, 31, -310, 15, 60],
  [1, 17, -385, 17, 66],
  [-2, 5, -440, 18, 70],
  [-5, 10, -520, 19, 78],
  [-8, 9, -590, 20, 84],
  [-10, 4.4, -640, 21, 88],
  [-11, 4.6, -712, 21, 90],
].map(([z, y, a, x, yaw]) => stand({ hip: [x, y, z], hr: [yaw, a, 12], solo: 1 }));

function moves(): Partial<Record<MoveName, Move>> {
  const ready = (f: number): Pose => stand({ hip: [0.4 - 0.8 * f, 23 + 0.4 * f, -15], hr: [0, -2, 2 - 4 * f], cr: [0, 6, 0], nr: [0, 9 - 3 * f, 0], gr: [0, -4, 4 - 8 * f], hl: [9.8, 2, 10], hd: [-9.8, 2, 11], lp: [0.6 + 0.15 * f, 0.6, 0], lr: [10 - 20 * f, -14, 0.6], slide: 0.36 + 0.16 * f, wave: 0.3 * f });
  const rest = ready(0);
  return {
    wache: { dirs: 8, poses: [0, 1, 2, 3, 4, 5].map(guard) },
    gehen: { dirs: 8, poses: eight(prowl) },
    rennen: { dirs: 8, poses: eight(gallop) },
    seit: { dirs: 8, poses: [...eight((ph) => circle(ph, 1)), ...eight((ph) => circle(ph, -1))] },
    bereit: { dirs: 3, poses: [rest, ready(1)] },
    hoch: { dirs: 5, poses: [LOW, DUCK, DUCK2, pose(DUCK, { slide: 1, hip: [0.6, 17.8, -18.4], wave: 0.1 })] },
    hieb: { dirs: 5, poses: [PUSH, FLY, GRAB, BRACE, SKID, shake(1), shake(-1), between(shake(0), rest, 0.6)] },
    treffer: { dirs: 8, poses: [pose(RIGHT, { spray: 0.6 }), between(RIGHT, rest, 0.55), pose(LEFT, { spray: 0.6 }), between(LEFT, rest, 0.55), pose(CHEST, { spray: 0.6 }), between(CHEST, rest, 0.5)] },
    todR: { dirs: 5, poses: film(OVER, [0, 0.7, 1.3, 1.9, 2.5, 3, 3.4, 4, 4.6, 5.2, 5.8, 6.6, 7.4]) },
    todK: { dirs: 5, poses: film(FOLD, [0, 0.8, 1.5, 2.2, 3, 3.9, 4.8, 5.4, 6, 6.5, 7, 7.8, 8.6]) },
    todS: { dirs: 5, poses: film(TUMBLE, [0, 0.6, 1.2, 1.8, 2.4, 3, 3.6, 4.1, 4.6, 5.3, 6, 6.7, 7.4]) },
    todM: { dirs: 5, poses: film(SHOT, [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.6, 4.2, 5.3, 6.4]) },
    todX: { dirs: 5, poses: film(FLUNG, [0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 4.7, 5.2, 6.1, 7, 7.7, 8.4, 9]) },
    hut: { dirs: 5, poses: CAGE },
  };
}

export const HAESCHER = new Figur('ha', { rennen: 2.1, gehen: 0.65, seit: 1.15 }, moves, dress);
