// MIRA, die man im Neonviertel befreit: gelbe Regenjacke, türkises Haar mit einem Zopf, schwarze Leggings, weiße Turnschuhe,
// Kopfhörer um den Hals. Dasselbe Skelett wie die Bande (figur.ts), aber zierlicher – und in Farben, die dort niemand trägt:
// man erkennt sie im dunkelsten Gang sofort und schießt nicht aus Versehen auf sie.
//
// Bewegungen: 'bereit' = gefesselt auf dem Stuhl, 'wache' = steht und schaut sich um, 'gehen', 'rennen', 'zielen' = duckt sich,
// die Hände über dem Kopf (solange es knallt), 'hoch' = winkt.
import { emi, ramp, type Col } from '../gfx/pix';
import { at, bones, cloth, eight, Figur, loop, pose, RUN, TAU, WALK, type Build, type Move, type MoveName, type Pose } from './figur';
import { add, mix, mul, norm, Puppet, turn, type Spot, type V3 } from './puppe';

const COAT = ramp('#4a2c04', '#7a4c08', '#b27a10', '#e0a81e', '#ffd23c', '#ffe878');
const HAIR = ramp('#04262c', '#08434a', '#0c6a70', '#149a9c', '#34ccc6', '#8cf4e6');
const BLACK = ramp('#07070b', '#101018', '#1a1a26', '#282838', '#3a3a4e', '#56566c');
const WHITE = ramp('#5a5e6a', '#8a909c', '#b8bec8', '#dce0e6', '#f6f8fa');
const FAIR = ramp('#4a241c', '#7a4430', '#b0704e', '#dc9c74', '#f4c49a', '#ffe0c0');
const ROPE = ramp('#3a2812', '#6a4c22', '#9c7638', '#cca458', '#ecd08a');
const MAG: Col[] = [emi('#ff2e88'), emi('#ffc4de')];
const LIP = 0xc8405c,
  EYE = 0x1a1420;

const BUILD: Build = { k: 0.94, hip: [3, -1.4, 0], shoulder: [5.4, 13, 0], left: [0, 0, 0], right: [0, 0, 0], knee: 2, hand: 1.5 };

/** Gesicht: große Augen, Brauen, Mund, rote Wangen */
const face = (s: Spot): Col | void => {
  if (s.nz < 0.3) return;
  const x = Math.abs(s.x);
  if (Math.abs(x - 1.7) < 0.75 && s.y > -0.5 && s.y < 1.1) return s.y > 0.7 || x < 1.4 ? EYE : s.y > 0.2 ? 0xfafafa : HAIR[4];
  if (Math.abs(x - 1.7) < 1 && s.y > 1.7 && s.y < 2.2) return HAIR[1];
  if (x < 1 && s.y > -2.7 && s.y < -2.1) return LIP;
  if (x > 2.2 && x < 3.2 && s.y > -1.9 && s.y < -1) s.l += 0.06;
};
/** Jacke: Naht, Reißverschluss, Leuchtstreifen */
const coat = (s: Spot): Col | void => {
  if (s.nz > 0.5 && Math.abs(s.x) < 0.5) return BLACK[3];
  if (Math.abs(s.y + 1) < 0.62) return Math.abs(s.x) > 1 ? WHITE[4] : undefined;
  if (Math.sin(s.x * 0.9 + s.y * 1.3) > 0.9) s.l -= 0.12;
};
const sleeve =
  (seed: number) =>
  (s: Spot): Col | void => {
    if (s.t > 0.55 && s.t < 0.68) return WHITE[4];
    cloth(seed)(s);
  };
const shoe = (s: Spot): Col | void => {
  if (s.y < -0.9) return WHITE[1];
  if (Math.abs(s.nx) > 0.5 && Math.abs(s.z - 0.6) < 0.8) return HAIR[4];
};

function dress(q: Pose): Puppet {
  const p = new Puppet();
  const B = bones(q, BUILD);
  const { H, hip, C, waist, N, neck } = B;
  const side = turn(C, [1, 0, 0]);
  const windy = Math.min(1, Math.hypot(...q.wind));
  const tied = q.stowed > 0;

  // ================================================================ Beine
  for (const { left, j, k, a, T, front: f } of B.legs) {
    const gr = left ? 10 : 20;
    p.limb(j, k, 3.5, 2.5, f, BLACK, { group: gr, tex: (o) => void (o.nz > 0.6 && (o.l += 0.1)) });
    p.limb(k, mix(k, a, 0.86), 2.4, 1.8, f, BLACK, { group: gr, tex: (o) => (Math.abs(o.nx) > 0.85 && o.t > 0.1 ? HAIR[3] : undefined) });
    p.limb(mix(k, a, 0.78), mix(k, a, 0.96), 2, 2, f, WHITE, { group: gr + 1 });
    p.ball(T, a, [0, -1.4, 1.7], [2, 2, 4], WHITE, { group: gr + 2, tex: shoe });
    p.box(T, a, [0, -3, 1.3], [2.1, 0.8, 4.4], WHITE, { group: gr + 2, tex: () => WHITE[2] });
  }

  // ================================================================ Rumpf: weite Jacke, die unten absteht
  p.ball(H, hip, [0, 0, 0], [4.8, 3.6, 3.7], BLACK, { group: 1 });
  p.ball(C, waist, [0, 0.8, 0], [6.4, 4.4, 5], COAT, { group: 3, tex: (o) => (o.y < -2.6 ? COAT[1] : coat(o)), clip: (_x, y) => y > -3.6 });
  p.ball(C, waist, [0, 5.6, 0], [5.9, 5.6, 4.6], COAT, { group: 3, tex: coat });
  p.ball(C, waist, [0, 10, 0], [6, 5.6, 4.4], COAT, { group: 3, tex: coat });
  // Kapuze liegt im Nacken
  p.ball(C, waist, [0, 14, -2.6], [4.6, 2.6, 3], COAT, { group: 4 });
  // Kopfhörer um den Hals
  for (const s of [1, -1]) {
    p.ball(C, waist, [3.6 * s, 14, 2.4], [1.5, 1.7, 1.7], BLACK, { group: 5, tex: (o) => (Math.hypot(o.y, o.z) < 0.9 && Math.abs(o.nx) > 0.6 ? MAG[0] : undefined) });
  }
  if (tied) {
    // Seile um Brust und Bauch
    for (const y of [3.4, 5.2, 8.6, 10.2]) p.ball(C, waist, [0, y, 0], [7, 0.95, 5.9], ROPE, { group: 6 + y, tex: (o) => void (o.l += Math.sin((o.x + o.y * 2) * 3) > 0 ? 0.12 : -0.12) });
  }

  // ================================================================ Kopf
  p.limb(at(C, waist, [0, 13.4, 0]), at(N, neck, [0, 2, 0.3]), 1.9, 1.9, [0, 0, 1], FAIR, { group: 30 });
  p.ball(N, neck, [0, 5, 0.6], [4, 4.7, 4.3], FAIR, { group: 30, tex: face });
  p.ball(N, neck, [0, 4.3, 4.8], [0.6, 0.7, 0.7], FAIR, { group: 30 });
  // Haar: Helm mit Pony, seitlich zwei Strähnen, hinten ein hoher Zopf
  p.ball(N, neck, [0, 6.2, -0.4], [4.9, 5.2, 5], HAIR, {
    group: 31,
    clip: (x, y, z) => z < 1 || y > 3.3 - Math.abs(x) * 0.55,
    tex: (o) => void (Math.sin(o.x * 2.6 + o.y * 0.4) > 0.5 ? (o.l += 0.14) : Math.sin(o.x * 2.6 + o.y * 0.4) < -0.6 && (o.l -= 0.14)),
  });
  for (const s of [1, -1]) p.limb(at(N, neck, [4 * s, 7.4, 2.4]), at(N, neck, [4 * s, 1.4, 2.8]), 1.25, 0.7, [0, 0, 1], HAIR, { group: 32 });
  p.ball(N, neck, [0, 10, -3.6], [1.7, 1.5, 1.7], MAG, { group: 33, tex: () => MAG[0] });
  {
    let a = at(N, neck, [0, 10.4, -4.6]);
    for (let i = 0; i < 5; i++) {
      const w = Math.sin(q.wave * TAU - i * 0.9);
      const d = norm(add(add(q.wind, [0, i < 1 ? 0.1 : -0.75, i < 2 ? -0.5 : -0.12]), mul(side, 0.28 * w * (0.3 + windy))));
      const b = add(a, mul(d, 2.9));
      p.limb(a, b, 2 - i * 0.18, 1.8 - i * 0.22, side, HAIR, { group: 34, tex: (o) => void (o.l += Math.sin(o.y * 1.6 + o.x) > 0 ? 0.1 : -0.08) });
      a = b;
    }
  }

  // ================================================================ Arme
  for (const { left, sh, e, hand, M } of B.arms) {
    const gr = left ? 40 : 50;
    const fw = turn(C, [0, 0, 1]);
    p.ball(C, sh, [0, 0, 0], [2.9, 2.9, 3], COAT, { group: gr });
    p.limb(sh, e, 2.8, 2.6, fw, COAT, { group: gr, tex: sleeve(left ? 5 : 1) });
    p.limb(e, mix(e, hand, 0.84), 2.6, 2.3, fw, COAT, { group: gr, tex: cloth(left ? 2 : 3) });
    p.ball(M, hand, [0, 0.4, 0], [1.6, 1.9, 1.6], FAIR, { group: gr + 1 });
  }
  return p;
}

// ---------------------------------------------------------------- Bewegungen

const FREE = { al: 0, ar: 0, hm: 1 } as const;

/** Auf dem Stuhl, die Hände auf dem Rücken: sie zerrt und schaut sich um */
const bound = (f: number): Pose => {
  const w = [0, 1, 0, -1][f];
  return pose(FREE, {
    hip: [0.3 * w, 18.4, -2.4],
    hr: [0, -4, 2 * w],
    cr: [7 * w, 9, 3 * w],
    nr: [22 * w, f === 0 ? 14 : -10, 4 * w],
    fl: [3.4, 4, 9.5],
    fr: [-3.4, 4, 9.5],
    tl: [4, 0, 0],
    tr: [-4, 0, 0],
    hl: [1.6, 1.4, -6.4],
    hd: [-1.6, 1.4, -6.4],
    el: [1, -0.3, -0.7],
    er: [-1, -0.3, -0.7],
    stowed: 1,
    wind: [0.12 * w, -0.4, 0],
    wave: f * 0.25,
  });
};
const stand = (f: number): Pose => {
  const b = [0, 0.7, 1, 0.5, 0.2, 0.2][f];
  const look = f === 4 ? 44 : f === 5 ? -44 : 0;
  return pose(FREE, {
    hip: [1.2, 27.8 + b * 0.2, 0],
    hr: [-8, 0, 4],
    cr: [4 + look * 0.12, 3 - b, -5],
    nr: [6 + look, -2 - b, 2],
    fl: [4, 4, 2.2],
    fr: [-3, 4, -1],
    tl: [18, 0, 0],
    tr: [-18, 0, 0],
    // eine Hand in der Tasche, die andere am Kopfhörer
    hl: [5.6, 1.6 + b * 0.3, 4],
    hd: [-4.4, 11.4 + b * 0.4, 5],
    wind: [0.08 * b, -0.3, -0.1],
    wave: b * 0.4,
  });
};
const stroll = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.05) * 2 * TAU);
  return pose(FREE, {
    hip: [0.8 * s, 27.4 - 0.7 * c, 0],
    hr: [-8 * s, 2, 3 * s],
    cr: [12 * s, 3, -4 * s],
    nr: [-4 * s, -2, 0],
    fl: [2.8, L[1], L[0] * 0.92],
    fr: [-2.8, R[1], R[0] * 0.92],
    tl: [10, L[2], 0],
    tr: [-10, R[2], 0],
    hl: [7, 0.6 + 1.4 * Math.max(0, -s), 1.6 - 6.5 * s],
    hd: [-7, 0.6 + 1.4 * Math.max(0, s), 1.6 + 6.5 * s],
    wind: [0.1 * s, -0.3, -0.4],
    wave: ph,
  });
};
const dash = (ph: number): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU);
  return pose(FREE, {
    hip: [0.5 * s, 26.8 - 1.7 * c, 0],
    hr: [-10 * s, 16, 0],
    cr: [20 * s, 6 - c, 0],
    nr: [-9 * s, -16, 0],
    fl: [2.4, L[1], L[0]],
    fr: [-2.4, R[1], R[0]],
    tl: [4, L[2], 0],
    tr: [-4, R[2], 0],
    hl: [6.6, 6 + 3.4 * Math.max(0, -s), 2.4 - 8 * s],
    hd: [-6.6, 6 + 3.4 * Math.max(0, s), 2.4 + 8 * s],
    el: [0.8, -0.5, -1],
    er: [-0.8, -0.5, -1],
    wind: [0.1 * s, 0.5, -1.4],
    wave: ph * 2,
  });
};
const cower = (f: number): Pose => {
  const w = f ? 0.5 : 0;
  return pose(FREE, {
    hip: [0, 13 - w, -2],
    hr: [0, 18, 0],
    cr: [0, 30 + w * 2, 0],
    nr: [0, 14, 0],
    fl: [3.6, 4, 4],
    fr: [-3.6, 5.4, -4],
    tl: [10, 0, 0],
    tr: [-12, 40, 0],
    hl: [3, 19.4, 3.6],
    hd: [-3, 19.4, 3.6],
    el: [1, 0.3, 0.5],
    er: [-1, 0.3, 0.5],
    wind: [0, -0.4, -0.1],
    wave: w,
  });
};
const wave = (f: number): Pose => pose(stand(0), { hd: [f % 2 ? -10.5 : -6.5, 25, 3.4], er: [-1, 0.1, 0], hl: [6.4, 1, 2], nr: [0, -6, 6], wave: f * 0.25, wind: [0.1, -0.2, -0.1] });

function moves(): Partial<Record<MoveName, Move>> {
  return {
    bereit: { dirs: 8, poses: [0, 1, 2, 3].map(bound) },
    wache: { dirs: 8, poses: [0, 1, 2, 3, 4, 5].map(stand) },
    gehen: { dirs: 8, poses: eight(stroll) },
    rennen: { dirs: 8, poses: eight(dash) },
    zielen: { dirs: 8, poses: [0, 1].map(cower) },
    hoch: { dirs: 8, poses: [0, 1].map(wave) },
  };
}

export const MIRA = new Figur('mi', { rennen: 1.4, gehen: 0.6 }, moves, dress);
