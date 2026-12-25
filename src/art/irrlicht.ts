// Das Irrlicht: Im Beinhaus stellt man den Toten Kerzen auf den Schädel. Diese hier hat keiner mehr ausgeblasen. Das Wachs ist dem
// Mönch über die Stirn gelaufen und hat ihm das rechte Auge verschlossen, die Flamme brennt längst blau, und irgendwann hat er sich
// losgerissen – das Rückgrat hing noch daran. Damit schwimmt er jetzt durch die Luft wie eine Kaulquappe und sucht einen, der ihm die
// Kerze ausbläst. Mit den Zähnen.
//
// Er besteht aus vier Dingen: Schädel, Kiefer, Kerze, Rückgrat. Fällt er, geht davon mal dies, mal jenes entzwei (stowed), und was lose
// ist, fliegt nach der Uhr (toss, wave = Bilder seit dem Bruch). Manchmal landet er auch einfach wieder aufrecht. Dann steht er da, wie
// man ihn einmal hingestellt hat, bis die Kerze ausgeht.
//
// Die Felder heißen hier: hip, hr = der Schädel und wie er liegt, slide = so weit ist der Kiefer offen (0..1), wave = Phase von Flamme
// und Rückgrat, wind = wohin der Fahrtwind die Flamme drückt, lp = [Größe der Flamme, wie gestreckt das Rückgrat hinterherzieht (0..1),
// wohin es dabei ausschlägt], gp, lr = wo er war, als er brach; [wie heftig, vor wie vielen Bildern, wohin die Kerze rollt].
import { emi, ramp, type Col } from '../gfx/pix';
import { at, eight, Figur, pose, TAU, toss, type Move, type MoveName, type Part, type Pose } from './figur';
import { add, cross, mix, mul, noise, norm, Puppet, rot, times, turn, type M3, type Spot, type V3 } from './puppe';

const BONE = ramp('#130d0b', '#2e2219', '#54422f', '#82694a', '#ae9670', '#d8c69e', '#f3e9ca');
/** Knochen im Schein der eigenen Flamme */
const LIT = ramp('#0f2830', '#235560', '#4a929c', '#8accce', '#d2f6ef');
const TOOTH = ramp('#2a2114', '#6d5c3c', '#b5a273', '#e6d9ae', '#fbf5dc');
export const WAX = ramp('#1a2930', '#38535d', '#5f7f89', '#8caaae', '#b8cdca', '#e2ece5');
const WICK = ramp('#050505', '#100d0c', '#231c18');
/** Die Flamme, von außen nach innen */
const BLUE: Col[] = [emi('#1a48c8'), emi('#1f8ff0'), emi('#5fdcff'), emi('#eafffd')];
const WARM: Col = emi('#9feaf2'),
  HOLE: Col = 0x070b10,
  RIM: Col = 0x12313d;

const K = 1.15;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
/** So hoch schwebt er über dem Boden (def.fly · 64): im Leben ist das der Nullpunkt der Bilder, im Tod fällt er von dort herunter */
const HOVER = 27;
/** Mitte des Schädels: im Flug, aufrecht am Boden, auf der Seite */
const FLY = 16.5,
  STAND = 12.6,
  SIDE = 9.2;
/** Was entzwei ist (Pose.stowed) */
const SPINE = 1,
  JAW = 2,
  HALVES = 4,
  CANDLE = 8,
  SHARDS = 16;

// ---------------------------------------------------------------- Knochen, Wachs, Feuer

/** Alter Knochen: Poren, Nähte, dunkel in den Vertiefungen. glow = so hell scheint die Kerze von oben darauf */
const bone =
  (seed: number, glow = 0) =>
  (s: Spot): void => {
    const n = noise(Math.floor(s.x * 0.5 + seed * 5 + 40), Math.floor(s.y * 0.5 + s.z * 0.3 + seed * 3 + 40));
    if (n > 0.85) s.l += 0.1;
    else if (n < 0.2) s.l -= 0.12;
    if (glow > 0.2 && s.ny > 0.5 && s.l > 0.55) s.ramp = LIT;
  };
/** ... und auf dem Schädeldach die gezackte Naht */
const dome =
  (glow: number) =>
  (s: Spot): void => {
    bone(1, glow)(s);
    if (Math.abs(s.x - 1.1 * Math.sin(s.z * 1.7)) < 0.6 && s.z < 3 * K) s.l -= 0.24;
  };

/** So weit läuft das Wachs an dieser Seite herunter: [Winkel, Breite, Länge] */
const DRIPS = [[0.42, 0.17, 5], [1.15, 0.2, 9], [-1.35, 0.2, 11.5], [2.05, 0.22, 7], [-2.35, 0.24, 9.5], [3.0, 0.2, 12], [-0.5, 0.3, 8]] as const;
const wax = (s: Spot): void => {
  // die Nasen am Rand sind dicker und fangen Licht
  if (noise(Math.floor(Math.atan2(s.x, s.z) * 6 + 30), Math.floor(s.y * 0.3 + 30)) > 0.66) s.l += 0.12;
  s.l += 0.06;
};
const pour = (x: number, y: number, z: number): boolean => {
  const a = Math.atan2(x, z);
  let len = 1.2 + 0.8 * Math.sin(a * 5);
  for (const [a0, w, l] of DRIPS) {
    const d = Math.abs(((a - a0 + 3 * Math.PI) % TAU) - Math.PI) / w;
    if (d < 1) len = Math.max(len, l * Math.sqrt(1 - d * d));
  }
  return y > (5.6 - len) * K;
};

/** Eine Kerzenflamme: unten bauchig, oben spitz, sie weht in Richtung d. size = 0..1,6 */
function wisp(p: Puppet, base: V3, d: V3, size: number, ph: number, group = 90): void {
  if (size <= 0.03) return;
  const u = norm(d);
  const side = norm(cross(u, [0.3, 0.1, 1]));
  const s = Math.sin(ph * TAU),
    c = Math.cos(ph * TAU);
  const len = (12.5 + 1.8 * c) * size * K,
    r = (2.9 + 0.3 * s) * Math.sqrt(size) * K;
  const a = add(base, mul(u, r * 0.5)),
    m = add(add(base, mul(u, len * 0.5)), mul(side, 0.9 * s * size)),
    e = add(add(base, mul(u, len)), mul(side, -1.9 * c * size));
  const tex = (k: number) => (q: Spot): Col => {
    // außen blau, innen hell, zur Spitze hin nur noch blau
    const t = k + q.t * 0.5;
    const f = q.f - t * 0.55;
    return BLUE[f > 0.7 ? 3 : f > 0.34 ? 2 : f > 0 ? 1 : 0];
  };
  p.limb(a, m, r, r * 0.86, [0, 0, 1], [BLUE[1]], { group, tex: tex(0) });
  p.limb(m, e, r * 0.86, 0.35, [0, 0, 1], [BLUE[1]], { group, tex: tex(0.5) });
}

// ---------------------------------------------------------------- Seine Teile

/** Die Augen, die Nase, das Gebiss. eyes = so hell glimmt es darin (0..1,5) */
function face(p: Puppet, M: M3, o: V3, eyes: number, glow: number): void {
  p.ball(M, o, v(0, 1.8, 4), v(6.9, 3.4, 4), BONE, { group: 1, tex: bone(2, glow) });
  p.ball(M, o, v(0, -4, 4.4), v(4.6, 3.3, 4), BONE, { group: 2, tex: bone(3) });
  for (const s of [1, -1]) {
    p.ball(M, o, v(s * 4.9, -2.6, 4), v(2.5, 1.7, 3), BONE, { group: 3, tex: bone(4) });
    if (s > 0) p.ball(M, o, v(3.1, -0.3, 6.2), v(2.7, 2.5, 1.9), [HOLE], {
      group: 4,
      tex: (q) => {
        const d = Math.hypot(q.x - 0.1, q.y + 0.2) / K;
        if (eyes > 0.1 && d < 0.75 + 0.55 * eyes) return BLUE[eyes > 0.9 ? 3 : 2];
        return eyes > 0.1 && d < 1.6 + 0.4 * eyes ? BLUE[0] : d > 2.2 ? RIM : HOLE;
      },
    });
  }
  // über dem rechten Auge steht das Wachs, unten hängt es in einer Nase herab
  p.ball(M, o, v(-3.1, -0.1, 6.1), v(2.9, 2.6, 2.1), WAX, { group: 5, tex: wax });
  p.limb(at(M, o, v(-3.5, 6.2, 5.2)), at(M, o, v(-3.3, 0.6, 7.9)), 1.6 * K, 2.2 * K, M[2], WAX, { group: 5, tex: wax });
  p.limb(at(M, o, v(-3.3, 0, 7.7)), at(M, o, v(-3.7, -5.4, 6.9)), 1.5 * K, 0.9 * K, M[2], WAX, { group: 5, tex: wax });
  p.ball(M, o, v(-3.7, -5.7, 6.9), v(1.2, 1.5, 1.2), WAX, { group: 5, tex: wax });
  p.ball(M, o, v(0.1, -2.8, 7.7), v(1.4, 1.6, 0.9), [HOLE], { group: 6, tex: (q) => (eyes > 1.1 && q.y < 0 ? BLUE[0] : HOLE) });
  p.box(M, o, v(0, -6.9, 5.2), v(3.6, 1.3, 2.9), TOOTH, { group: 7, tex: (q) => void (Math.floor(q.x + 40) % 2 ? (q.l -= 0.34) : (q.l += 0.12)) });
}

/** Der Kiefer: er hängt an den Ohren und hängt sich ganz aus, wenn er zubeißen will; open = 0..1 */
function jaw(p: Puppet, M: M3, hinge: V3, open: number): void {
  const J = times(M, rot(0, 6 + 32 * open, 0));
  hinge = at(M, hinge, v(0, -2.6 * open, 2.6 * open));
  for (const s of [1, -1]) {
    p.limb(at(J, hinge, v(s * 5.2, 0, 0)), at(J, hinge, v(s * 4.3, -5.2, 2.6)), 1.5 * K, 1.6 * K, J[2], BONE, { group: 10, tex: bone(5) });
    p.limb(at(J, hinge, v(s * 4.3, -5.2, 2.6)), at(J, hinge, v(s * 0.8, -6.4, 7.6)), 1.6 * K, 2 * K, J[1], BONE, { group: 10, tex: bone(6) });
  }
  p.box(J, hinge, v(0, -4.4, 5.8), v(3, 1.2, 2.3), TOOTH, { group: 11, tex: (q) => void (Math.floor(q.x + 40) % 2 ? (q.l -= 0.34) : (q.l += 0.08)) });
}

/** Die Kerze: schief aufgesetzt, oben durchscheinend. lit = ob sie brennt */
function candle(p: Puppet, a: V3, b: V3, front: V3, lit: boolean): void {
  p.limb(a, b, 3.1 * K, 2.8 * K, front, WAX, {
    group: 20,
    tex: (s) => {
      const w = Math.atan2(s.nx, s.nz);
      if (lit && s.t > 0.84 - 0.1 * Math.sin(w * 3)) return WARM;
      // herabgelaufene Bahnen
      if (Math.sin(w * 4 + 1) > 0.5) s.l += 0.12;
      else if (Math.sin(w * 4 + 1) < -0.6) s.l -= 0.1;
    },
  });
  const u = norm(add(b, mul(a, -1)));
  p.limb(b, add(b, mul(u, 3.4 * K)), 0.7 * K, 0.6 * K, front, WICK, { group: 21 });
}

/** Ein Wirbel mit seinen Fortsätzen; M: y = das Rückgrat entlang */
function vertebra(p: Puppet, M: M3, o: V3, k: number, group: number): void {
  p.ball(M, o, [0, 0, 0], v(2.1 * k, 1.8 * k, 2 * k), BONE, { group, tex: bone(7) });
  p.limb(at(M, o, v(-3.6 * k, -0.5, 0)), at(M, o, v(3.6 * k, -0.5, 0)), 0.75 * K, 0.75 * K, M[2], BONE, { group, tex: (s) => void (s.l -= 0.12) });
  p.limb(o, at(M, o, v(0, -0.9, -3.4 * k)), 1 * K, 0.6 * K, M[1], BONE, { group });
}

/** Das Rückgrat: es hängt herab oder zieht hinterher und schlägt dabei wie der Schwanz einer Kaulquappe */
function spine(p: Puppet, Y: M3, from: V3, q: Pose, N = 7): void {
  const pull = q.lp[1],
    swing = q.lp[2];
  let a = from;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const beat = Math.sin(q.wave * TAU - i * 0.95) * (0.25 + 0.75 * u);
    // im Flug gestreckt; in Ruhe hängt es und ringelt sich am Ende nach vorn
    const d = norm([0.75 * beat + swing * (0.3 + 0.9 * u), -(1 - pull) * (1 - 0.9 * u * u) - 0.22 * pull + 0.16 * beat, -(0.5 + 0.5 * pull) + (1 - pull) * 1.15 * u]);
    const D = turn(Y, d),
      b = add(a, mul(D, (4.3 - 0.22 * i) * K));
    const x = norm(cross(D, turn(Y, [0, 0.4, 1])));
    vertebra(p, [x, mul(D, -1), cross(x, mul(D, -1))], mix(a, b, 0.55), 1.12 - 0.11 * i, 30 + i);
    a = b;
  }
}

/** Alles an einem Stück – so weit es noch an einem Stück ist */
function whole(p: Puppet, q: Pose): void {
  const M = rot(...q.hr),
    o = q.hip;
  const big = q.lp[0],
    lit = big > 0.03;
  const glow = Math.min(1, big);
  const eyes = q.off ? 0 : 0.35 + 0.5 * glow + 0.6 * q.slide;
  p.ball(M, o, v(0, 2.2, -1.8), v(8.3, 7.7, 9.2), BONE, { group: 1, tex: dome(glow) });
  p.ball(M, o, v(0, 2.2, -1.8), v(9.1, 8.5, 10), WAX, { group: 8, clip: pour, tex: wax });
  p.ball(M, o, v(0, 9.7, -1.6), v(5.4, 2.3, 5.4), WAX, { group: 8, tex: wax });
  p.ball(M, o, v(0, -3.6, -3), v(4.6, 3.2, 5), BONE, { group: 9, tex: (s) => void (s.l -= 0.2) });
  face(p, M, o, eyes, glow);
  if (!(q.stowed & JAW)) jaw(p, M, at(M, o, v(0, -3.2, -0.4)), q.slide);
  // in der Mundhöhle glimmt es, sobald er sie aufreißt
  const ry = 1.4 + 2.9 * q.slide;
  if (q.slide > 0.12 && !q.off) p.ball(M, o, v(0, -7.2 - 1.9 * q.slide, 0.6), v(4.2, ry, 2.6), [HOLE], {
    group: 12,
    tex: (s) => {
      const d = Math.hypot(s.x / 4.4, (s.y + 1) / ry) / K;
      return d < 0.26 * q.slide ? BLUE[3] : d < 0.5 * q.slide ? BLUE[2] : d < 0.66 ? BLUE[1] : d < 0.84 ? BLUE[0] : HOLE;
    },
  });
  if (!(q.stowed & CANDLE)) {
    const a = at(M, o, v(0, 9.4, -1.6)),
      b = at(M, o, v(1, 17, -2.4));
    candle(p, a, b, M[2], lit);
    const top = add(b, mul(norm(add(b, mul(a, -1))), 2.6 * K));
    p.muzzle = add(top, [0, 5 * big, 0]);
    wisp(p, top, add(mul(M[1], 0.35), [q.wind[0], 0.8, q.wind[2]]), big, q.wave * 2);
  }
  if (!(q.stowed & SPINE)) spine(p, rot(q.hr[0], q.hr[1] * 0.35, q.hr[2] * 0.6), at(M, o, v(0, -3.4, -6.4)), q);
}

/** Was lose ist, fliegt: c = wo der Schädel war, als es brach, t = Bilder seitdem, F = wie heftig */
function loose(p: Puppet, q: Pose, c: V3, t: number, F: number): void {
  const go = (from: V3, vel: V3, r: number): { at: V3; k: number } => toss(add(c, from), [vel[0] * F, vel[1] * (0.4 + 0.6 * F), vel[2] * F], r, t);
  if (q.stowed & JAW) {
    // (ist der Schädel gespalten, fällt er nach vorn, zwischen die Hälften)
    const o = go(v(0, -7, 4), q.stowed & HALVES ? [0.7, 3, 3] : [2.4, 3.4, 1.7], 2.4);
    const M = rot(130 * o.k, -250 * o.k * (1 - o.k), 24 * (1 - o.k));
    // (er liegt auf dem Kinn, die Zähne nach oben)
    jaw(p, times(M, rot(0, -8, 0)), at(M, o.at, v(0, 5.4 - 0.4 * o.k, -3)), 0);
  }
  if (q.stowed & SPINE) for (let i = 0; i < 7; i++) {
    const w = i * 2.4 + 0.5;
    const o = go(v(1.5 * Math.cos(w), -5 - 0.6 * i, -7 - 2.4 * i), [Math.cos(w) * (2 + 1.7 * noise(i, 4)), 1.6 + 3 * noise(i, 5), Math.sin(w) * (1.6 + noise(i, 6)) + 0.5], 2);
    vertebra(p, rot(300 * noise(i, 7) * o.k, 80 * (noise(i, 8) - 0.3), 260 * o.k * noise(i, 9)), o.at, 1.05 - 0.07 * i, 30 + i);
  }
  if (q.stowed & CANDLE) {
    // die Kerze: sie rollt noch ein Stück (lr[2] = 1: zur anderen Seite), und im Liegen zuckt die Flamme ein letztes Mal
    const side = q.lr[2] ? -1 : 1;
    const o = go(v(0.5, 13, -2), [-2.6 * side, 4.2, side < 0 ? 1.4 : -0.9], 3 * K);
    const M = rot(70 * o.k, 0, side * (88 * o.k + 360 * o.k * (1 - o.k)));
    const a = at(M, o.at, v(0, -4, 0)),
      b = at(M, o.at, v(0, 4, 0));
    const big = 0.75 * Math.max(0, 1 - t / 11);
    candle(p, a, b, M[2], big > 0.03);
    wisp(p, at(M, o.at, v(0, 6.4, 0)), add(mul(M[1], 0.4), [0, 1, 0]), big, t * 0.37);
  }
  if (q.stowed & HALVES) {
    // gespalten: das Gesicht liegt wie eine Maske auf der Bruchkante und starrt schräg hinauf, dahinter schaukelt die Schale aus
    const f = go([0, 0, 3], [-1.7, 2.2, 0.9], 6.6 * K);
    const A = rot(-8 * f.k, -34 * f.k - 150 * f.k * (1 - f.k), 14 * f.k);
    p.ball(A, f.at, v(0, 2.2, -4.8), v(8.2, 7.6, 9), BONE, { group: 1, clip: (_x, _y, z) => z > 2.6 * K, tex: dome(0) });
    p.ball(A, f.at, v(0, 2.2, -4.8), v(8.9, 8.3, 9.7), WAX, { group: 8, clip: (x, y, z) => z > 3 * K && pour(x, y, z), tex: wax });
    p.ball(A, f.at, v(0, 2.2, -2.4), v(7.6, 7, 1.2), [HOLE], { group: 13, tex: (s) => (Math.hypot(s.x, s.y) > 5.6 * K ? BONE[2] : HOLE) });
    face(p, A, add(f.at, turn(A, v(0, 0, -3))), t < 4 ? 0.8 - 0.2 * t : 0, 0);
    const b = go([0, 2, -4], [2.1, 4, -1.6], 6.4 * K);
    const B = rot(50 * b.k, -62 * b.k - 40 * b.k * (1 - b.k), -30 * b.k);
    p.ball(B, b.at, v(0, 0, 2), v(8.3, 7.7, 9.2), BONE, { group: 14, clip: (_x, _y, z) => z < -0.6 * K, tex: dome(0) });
    p.ball(B, b.at, v(0, 0, 2), v(9.1, 8.5, 10), WAX, { group: 15, clip: (x, y, z) => z < -0.6 * K && pour(x, y, z), tex: wax });
    p.ball(B, b.at, v(0, 0, 1.4), v(7.8, 7.2, 1.3), [HOLE], { group: 16, tex: (s) => (Math.hypot(s.x, s.y) > 6 * K ? BONE[3] : HOLE) });
  }
  if (q.stowed & SHARDS) {
    for (let i = 0; i < 13; i++) {
      const w = i * 2.4,
        y = noise(i, 12);
      const o = go(v(6 * Math.cos(w), 9 * y - 3, 6 * Math.sin(w)), [Math.cos(w) * (1.8 + 2.2 * noise(i, 13)), 2 + 5 * y, Math.sin(w) * (1.8 + 2 * noise(i, 14))], 1.4);
      const M = rot(i * 60 + 200 * o.k, 330 * (1 - o.k) * noise(i, 15) + 50 * noise(i, 16) - 10, 260 * (1 - o.k) + 60 * noise(i, 17) - 30);
      // (Scherben der Schale: außen gewölbt, auf jeder dritten klebt Wachs)
      const r = 2.6 + 2.6 * noise(i, 18);
      p.ball(M, o.at, [0, 0, 0], v(r, 1.4, r * 0.8), i % 3 ? BONE : WAX, { group: 60 + i, tex: (s) => (s.ny < -0.4 ? BONE[1] : bone(i)(s)) });
    }
    p.box(rot(40 * t, 0, 0), go(v(0, -6, 6), [-1.4, 3.6, 2.8], 1.6).at, [0, 0, 0], v(3.4, 1.3, 2.2), TOOTH, { group: 75, tex: (s) => void (Math.floor(s.x + 40) % 2 ? (s.l -= 0.34) : 0) });
    // die Flamme schlägt noch einmal nach allen Seiten aus
    if (t < 3.2) for (let i = 0; i < 6; i++) {
      const w = i * 1.05 + 0.4;
      wisp(p, add(c, [Math.cos(w) * 4 * t, 4 + 3 * t, Math.sin(w) * 4 * t]), [Math.cos(w), 0.5 + 0.3 * (i & 1), Math.sin(w)], 1.25 - 0.36 * t, i * 0.3 + t * 0.2, 91 + i);
    }
  }
  if (t < 5) for (let i = 0; i < 18; i++) {
    const w = i * 2.4,
      r = (2 + 5 * noise(i, 21)) * Math.sqrt(t + 0.3) * (0.7 + 0.6 * F);
    p.drops.push({ at: add(c, [Math.cos(w) * r, 4 + (noise(i, 22) - 0.3) * r * 1.4 - 0.4 * t * t, Math.sin(w) * r]), size: noise(i, 23) > 0.35 + t * 0.12 ? 2 : 1 });
  }
}

// ---------------------------------------------------------------- Das Ganze

function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = WAX;
  p.sparks = [BLUE[2], BLUE[1]];
  p.muzzle = add(q.hip, [0, 24, 0]);
  if (q.stowed) loose(p, q, q.gp, q.lr[1], q.lr[0]);
  if (!(q.stowed & (HALVES | SHARDS))) whole(p, q);
  // ein Treffer: Wachs und Funken stieben
  if (q.spray > 0) for (let i = 0; i < 12; i++) {
    const w = i * 2.4,
      r = 9 * q.spray * (0.4 + noise(i, 31));
    p.drops.push({ at: add(q.hip, [Math.cos(w) * r, 6 + Math.sin(w) * r, 9 + r * 0.6]), size: i % 3 ? 1 : 2 });
  }
  return p;
}

// ---------------------------------------------------------------- Haltungen

const FLOAT: Part = { hip: [0, FLY, 0], hr: [0, 0, 0], lp: [1, 0, 0], lr: [1, 0, 0], wind: [0, 0, 0], gp: [0, 0, 0], slide: 0 };
const fl = (...o: Part[]): Pose => pose(FLOAT, ...o);

function moves(): Partial<Record<MoveName, Move>> {
  const s = (ph: number, k = 1): number => Math.sin(ph * k * TAU);
  /** Auf der Stelle: er wippt, das Rückgrat ringelt sich, die Zähne klappern leise */
  const hang = (ph: number, ...o: Part[]): Pose => fl({ hip: [0, FLY + 1.2 * s(ph), 0], hr: [3 * s(ph + 0.2), 4, 3 * s(ph + 0.4)], wave: ph, slide: 0.05 + 0.05 * s(ph, 2), lp: [1, 0.12, 0], wind: [0.12 * s(ph), 0, 0] }, ...o);
  /** Im Flug: der Schädel legt sich nach vorn, die Flamme weht nach hinten. k = wie schnell, side = in welche Kurve er sich legt */
  const dart = (ph: number, k: number, side = 0): Pose =>
    fl({
      hip: [1.2 * s(ph) * k, FLY + 0.8 * s(ph, 2), 1.5 * k], hr: [-7 * s(ph) * k + 6 * side, 15 * k, -6 * s(ph + 0.1) * k - 27 * side], wave: ph,
      slide: 0.1 + 0.1 * s(ph, 2), lp: [1.05 + 0.1 * s(ph, 2), 0.35 + 0.65 * k, -0.85 * side], wind: [-0.55 * side, 0, -1.15 * k],
    });
  /** Er reißt den Rachen auf und beißt gleich zu */
  const gape = (k: number, ph: number): Pose => fl({ hip: [0, FLY + 2.5 * k, 2 + 3 * k], hr: [0, 14 - 32 * k, 4 * s(ph)], slide: k, wave: ph, lp: [1.05 + 0.5 * k, 0.95, 0], wind: [0.1 * s(ph), 0, -0.8] });
  /** Benommen: er torkelt, die Flamme ist fast aus, der Kiefer hängt */
  const reel = (o: Part): Pose => fl({ slide: 0.45, lp: [0.4, 0.1, 0] }, o);

  // ---- Sterben: alles hier beginnt in der Luft, HOVER über dem Boden
  const AIR = HOVER + FLY;
  const since = (i: number, n: number): number => Math.max(0, i - n + 0.4);
  return {
    // ab und zu sieht er sich um
    wache: { dirs: 8, poses: [0, 0.25, 0.5, 0.75].map((ph) => hang(ph)).concat([hang(0.1, { hr: [40, 6, 8] }), hang(0.6, { hr: [-40, 6, -8] })]) },
    gehen: { dirs: 8, poses: eight((ph) => dart(ph, 0.4)) },
    rennen: { dirs: 8, poses: eight((ph) => dart(ph, 1)) },
    // in der Kurve: Bild 0–7 zu seiner Linken, 8–15 zu seiner Rechten
    seit: { dirs: 8, poses: eight((ph) => dart(ph, 1, 1)).concat(eight((ph) => dart(ph, 1, -1))) },
    bereit: { dirs: 3, poses: [hang(0.1), hang(0.6)] },
    zielen: { dirs: 3, poses: [gape(0.35, 0.1), gape(0.75, 0.4), gape(1, 0.7), gape(1.08, 0)] },
    treffer: {
      dirs: 8,
      poses: [
        reel({ hip: [2, FLY + 1, -3], hr: [-34, -12, 24], wave: 0.1, lp: [0.55, 0.3, 0.7], wind: [0.8, 0, -0.4], spray: 0.7 }),
        reel({ hip: [1, FLY, -1.5], hr: [-16, -6, 12], wave: 0.3, lp: [0.4, 0.15, 0.3], wind: [0.4, 0, 0] }),
        reel({ hip: [-2, FLY + 1, -3], hr: [34, -12, -24], wave: 0.5, lp: [0.55, 0.3, -0.7], wind: [-0.8, 0, -0.4], spray: 0.7 }),
        reel({ hip: [-1, FLY, -1.5], hr: [16, -6, -12], wave: 0.7, lp: [0.4, 0.15, -0.3], wind: [-0.4, 0, 0] }),
        reel({ hip: [0, FLY - 1, -4], hr: [0, -30, 0], wave: 0.9, lp: [0.55, 0.3, 0], wind: [0, 0, 0.8], spray: 0.7 }),
        reel({ hip: [0, FLY, -2], hr: [0, -14, 6], wave: 0.2, lp: [0.4, 0.1, 0], wind: [0, 0, 0.3] }),
      ],
    },
    // er trudelt herunter, landet aufrecht und steht da, wie man ihn einmal hingestellt hat. Dann geht die Kerze aus.
    todK: {
      dirs: 5,
      poses: Array.from({ length: 28 }, (_, i) => {
        const y = [AIR, AIR + 2, AIR + 0.5, AIR - 7, AIR - 18, STAND, STAND + 4.5, STAND + 5.5, STAND + 2.5, STAND, STAND + 1][i] ?? STAND;
        const spin = i < 6 ? 72 * i : 360 + 16 * (1 - Math.min(1, (i - 5) / 5)),
          tip = i < 5 ? 10 * Math.sin(i * 1.3) : i < 10 ? [0, 9, 12, 6, 0][i - 5] : 0;
        // erst duckt sie sich, dann brennt sie noch einmal ruhig, dann flackert sie und wird klein
        const big = i < 5 ? [0.7, 0.45, 0.35, 0.3, 0.25][i] : i < 10 ? 0.35 + 0.1 * (i - 5) : i < 18 ? 0.85 : [0.7, 0.8, 0.5, 0.6, 0.35, 0.45, 0.22, 0.12, 0, 0][i - 18];
        const out = i >= 26;
        return fl({
          hip: [0, y, 0], hr: [spin - 8, 3, 5 + tip], slide: i === 5 ? 0.3 : i === 6 || i === 7 ? 0.2 : i < 5 ? 0.35 : 0, wave: i * 0.23, off: out ? 1 : 0,
          lp: [big, 0.2, 0], wind: [i < 5 ? 0.5 * Math.sin(i * 1.7) : 0, i < 5 ? -0.5 : 0, 0], spray: i < 2 ? 0.7 + i * 0.6 : 0,
          ...(i >= 5 ? { stowed: SPINE, gp: [0, STAND + 1, 0], lr: [0.8, since(i, 5), 0] } : null),
        });
      }),
    },
    // die Kugel spaltet ihn
    todR: {
      dirs: 5,
      poses: Array.from({ length: 13 }, (_, i) =>
        i < 1
          ? fl({ hip: [0, AIR, -2], hr: [0, -30, 6], slide: 0.8, lp: [0.6, 0.5, 0], wind: [0, 0, 1], spray: 0.8 })
          : fl({ off: 1, stowed: HALVES | JAW | SPINE | CANDLE, gp: [0, AIR + 1, -2], lr: [1, since(i, 1), 0] })),
    },
    // er überschlägt sich, verliert unten Kiefer und Kerze und rollt aus
    todD: {
      dirs: 5,
      poses: Array.from({ length: 15 }, (_, i) => {
        const y = [AIR, AIR + 3, AIR + 1, AIR - 8, AIR - 22, SIDE, SIDE + 6, SIDE + 6.5, SIDE + 2, SIDE][i] ?? SIDE;
        const roll = [10, 60, 118, 176, 234, 288, 332, 372, 404, 428, 444, 456, 462, 459, 460][i],
          x = [0, -1, -2.5, -4, -6, -8, -10.5, -13, -15.5, -17.5, -19, -20, -20.5, -20.2, -20.2][i];
        return fl({
          hip: [x, y, 0], hr: [12 * Math.min(1, i / 5), 6, roll], slide: i < 5 ? 0.5 : 0, wave: i * 0.21, off: i < 5 ? 0 : 1,
          lp: [i < 5 ? 0.6 - 0.08 * i : 0, 0.5, i < 5 ? 0.8 : 0], wind: [0.8, 0, 0], spray: i < 2 ? 0.7 + i * 0.6 : 0,
          ...(i >= 5 ? { stowed: SPINE | JAW | CANDLE, gp: [-6, SIDE + 4, 0], lr: [0.8, since(i, 5), 1] } : null),
        });
      }),
    },
    // es zerreißt ihn (eine Explosion – oder er hat zugebissen)
    todX: { dirs: 5, poses: Array.from({ length: 12 }, (_, i) => fl({ off: 1, stowed: SHARDS | JAW | SPINE | CANDLE, gp: [0, AIR, 0], lr: [1.5, i + 0.2, 0] })) },
  };
}

export const IRRLICHT = new Figur('ir', { rennen: 1, gehen: 1, seit: 1 }, moves, dress);
