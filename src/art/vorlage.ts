// Vorlage für neue Figuren (docs/gegner-bauen.md): ein schlichter Mann im Overall mit einem Rohr, das schießen und zuschlagen
// kann. Er beherrscht alle üblichen Bewegungen. Im Spiel kommt er nicht vor und landet deshalb auch nicht im Build.
//
//   npm run figur -- neu <datei> <kennung>      kopiert diese Datei nach src/art/<datei>.ts
//
// Danach: 1. Farben, 2. Körperbau, 3. Kleidung und Waffe in dress(), 4. Bewegungen. Was die Figur nicht braucht (Schlag,
// Seitwärtsgang, Schuss), fliegt aus moves() heraus.
import { ramp, type Col } from '../gfx/pix';
import {
  at, between, BLAST, BLOOD, bones, boot, BRASS, cloth, eight, Figur, film, kneeAxes, LEATHER, LIMP, loop, pose, RUN, SKIN, sole, SPIN, spray, STEEL, TAU, VEST, WALK,
  type Build, type Key, type Move, type MoveName, type Part, type Pose,
} from './figur';
import { add, mix, Puppet, turn, type Spot } from './puppe';

// ---------------------------------------------------------------- 1. Farben: von dunkel nach hell, in den Schatten kühler, im Licht wärmer
const SUIT = ramp('#101218', '#1c212b', '#2d3542', '#434f5e', '#5f6d7b', '#84919a', '#b0b8b8');
const TRIM = ramp('#3a1406', '#7a2c0a', '#c4541a', '#f08c3a');
const HAIR = ramp('#140d09', '#2a1b11', '#48301d', '#6b4a2c');

// ---------------------------------------------------------------- 2. Körperbau
/** Größe (1 = der Schütze) – und wo die Hände an der Waffe sitzen (in deren Raum) */
const K = 1;
const BUILD: Build = { k: K, hip: [3.4, -1.7, 0], shoulder: [7.4, 13.8, 0], left: [0.2, 1.4, 8], right: [-0.2, -1.6, -0.6], knee: 2.3, hand: 1.9 };

// ---------------------------------------------------------------- 3. Kleidung und Waffe

/** Zeichnung auf dem Rumpf: ein Reißverschluss vorn, eine Naht hinten */
const overall = (s: Spot): Col | void => {
  if (s.nz > 0.3 && Math.abs(s.x) < 0.5) return Math.floor(s.y * 1.4 + 40) % 2 ? BRASS[2] : SUIT[1];
  if (s.nz < -0.5 && Math.abs(s.x) < 0.35) s.l -= 0.2;
};

/** Gesicht: vorn Haut mit Augen und Mund, sonst Haar */
const face = (s: Spot): Col | void => {
  if (s.nz < 0.2 && s.y > -2) {
    s.ramp = HAIR;
    return;
  }
  if (s.nz > 0.3) {
    if (Math.abs(s.y - 0.7) < 0.6 && Math.abs(Math.abs(s.x) - 1.7) < 0.7) return 0x120c0c;
    if (Math.abs(s.y - 2) < 0.4 && Math.abs(Math.abs(s.x) - 1.7) < 1.1) return HAIR[1];
    if (Math.abs(s.y + 2.4) < 0.4 && Math.abs(s.x) < 1.2) return SKIN[1];
  }
};

function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = BLOOD;
  const { H, hip, C, waist, N, neck, G, g, legs, arms } = bones(q, BUILD);
  const fw = turn(C, [0, 0, 1]);

  // ---- Beine: Oberschenkel, Unterschenkel, Stiefel, Sohle
  for (const { s, left, j, k, a, T, front } of legs) {
    const gr = left ? 10 : 20;
    p.limb(j, k, 4.3, 3.2, front, SUIT, { tex: cloth(s * 1.4), group: gr });
    p.limb(k, mix(k, a, 0.6), 3.2, 2.7, front, SUIT, { tex: cloth(s * 2.6), group: gr });
    p.limb(add(a, turn(T, [0, 0, -0.3])), mix(k, a, 0.45), 2.3, 2.9, front, LEATHER, { tex: boot, group: gr + 1 });
    p.ball(T, a, [0, -1.5, 2], [2.3, 2.1, 4.7], LEATHER, { group: gr + 1, clip: (_x, y) => y > -1.7 });
    p.box(T, a, [0, -3.4, 1.8], [2.2, 0.6, 4.5], VEST, { group: gr + 1, tex: sole });
    // ein Knieschützer: etwas, das am Knie sitzt und sich mitdreht
    p.ball(kneeAxes(j, k, a, front), k, [0, 0, 2.2], [2.5, 2.6, 1.6], TRIM, { group: gr + 2 });
  }

  // ---- Rumpf: Becken, Bauch, Brust, Gürtel
  p.ball(H, hip, [0, 0, 0], [6, 4.5, 4.6], SUIT, { group: 1 });
  p.ball(C, waist, [0, 4.6, 0], [6, 5.8, 4.5], SUIT, { group: 1, tex: overall });
  p.ball(C, waist, [0, 10.8, 0], [7.6, 6.6, 5.1], SUIT, { group: 1, tex: overall });
  p.ball(C, waist, [0, 0.8, 0], [6.5, 1.4, 5], LEATHER, { group: 2, tex: (o) => (o.nz > 0.88 && Math.abs(o.x) < 1.4 ? BRASS[o.y > 0 ? 3 : 2] : undefined) });
  p.ball(C, waist, [0, 16, 0], [3.8, 1.8, 3.6], TRIM, { group: 3 });

  // ---- ein Tuchende im Nacken: drei Glieder, die dem Zug (wind) und der Phase (wave) folgen
  let from = at(C, waist, [0, 15.4, -4]);
  for (let i = 0; i < 3; i++) {
    const w = Math.sin(q.wave * TAU - i * 1.1);
    const to = add(from, turn(C, [0.7 * w, -1.6, 0]));
    const end = add(to, [q.wind[0] * 1.8, q.wind[1] * 1.8, q.wind[2] * 1.8]);
    if (end[1] < 1) end[1] = 1;
    p.limb(from, end, 1.5 - i * 0.2, 1.3 - i * 0.2, turn(C, [0, 0, -1]), TRIM, { group: 4, tex: (o) => void (o.l += w * 0.12) });
    from = end;
  }

  // ---- Kopf
  p.limb(at(C, waist, [0, 15.5, 0]), at(N, neck, [0, 3, 0.3]), 2.5, 2.5, [0, 0, 1], SKIN, { group: 50 });
  p.ball(N, neck, [0, 5.6, 0.6], [4.2, 5.2, 4.7], SKIN, { group: 50, tex: face });
  p.ball(N, neck, [0, 5.4, 5.3], [0.8, 1.2, 0.9], SKIN, { group: 50 });
  p.ball(N, neck, [0, 8, -0.4], [4.6, 3.8, 5], HAIR, { group: 51, clip: (_x, y, z) => y > 0.2 - z * 0.12 });

  // ---- Waffe: der Griff sitzt im Ursprung, der Lauf zeigt nach +z. p.muzzle = wo das Feuer steht
  p.tube(G, g, [0, 1.6, 4], 1.3, 9, STEEL, { group: 80, tex: (o) => (o.nz > 0.7 ? (Math.hypot(o.x, o.y) < 0.8 ? 0x040406 : STEEL[5]) : undefined) });
  p.box(G, g, [0, 1.2, -1], [1.5, 1.8, 3.4], STEEL, { group: 81 });
  p.box(G, g, [0, -2, -0.8], [1, 2.4, 1.3], TRIM, { group: 82 });
  p.muzzle = at(G, g, [0, 1.6, 13]);
  if (q.fire) p.flame = { at: p.muzzle, dir: turn(G, [0, 0, 1]), size: 9 + q.fire, shape: q.fire - 1 };

  // ---- Arme: Schulter, Oberarm, Unterarm, Hand
  for (const { s, left, sh, e, hand, M } of arms) {
    const gr = left ? 60 : 70;
    p.ball(C, sh, [0, 0, 0], [3.6, 3.5, 3.6], SUIT, { group: gr });
    p.limb(sh, e, 3.4, 2.8, fw, SUIT, { group: gr, tex: cloth(s * 2.3) });
    p.limb(e, mix(e, hand, 0.7), 2.8, 2.3, fw, SUIT, { group: gr, tex: cloth(s * 3.7, TRIM) });
    p.ball(M, hand, [0, 0, 0], [2.1, 2.5, 2.1], LEATHER, { group: gr + 2 });
  }

  // ---- Wunden sitzen am Oberkörper; hurt = Größe, spray = Blut in der Luft
  const wound = at(C, waist, [-1.8, 9.8, 4.9]);
  if (q.hurt > 0) p.wounds.push({ at: wound, r: q.hurt }, { at: at(C, waist, [0.8, 10, -5]), r: q.hurt * 0.7 });
  if (q.spray > 0) spray(p, C, wound, q.spray);
  return p;
}

// ---------------------------------------------------------------- 4. Bewegungen (ph = Phase des Schritts, 0..1)

const run = (ph: number): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU);
  return pose({
    hip: [0.6 * Math.cos(ph * TAU), 27.3 - 1.7 * c, 0],
    hr: [-12 * s, 13, 3 * Math.cos(ph * TAU)],
    cr: [21 * s, 7 - 2 * c, -2.5 * Math.cos(ph * TAU)],
    nr: [-10 * s, -15, 0],
    fl: [2.9, L[1], L[0]],
    fr: [-2.9, R[1], R[0]],
    tl: [6, L[2], 0],
    tr: [-6, R[2], 0],
    gp: [-4.4 + 0.8 * s, 5.4 + 0.9 * c, 7.6],
    gr: [60, -30 + 5 * c, 0],
    wind: [0.12 * s, 0.35, -1.5],
    wave: ph * 2,
  });
};

const walk = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.05) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  return pose({
    hip: [0.9 * w, 27.6 - 0.75 * c, 0],
    hr: [-7 * s, 3, 3.4 * w],
    cr: [11 * s, 2, -4 * w],
    nr: [-4 * s, 2, 0],
    fl: [3.2, L[1], L[0]],
    fr: [-3.2, R[1], R[0]],
    tl: [9, L[2], 0],
    tr: [-9, R[2], 0],
    gp: [-3.4 + 0.4 * s, 4.2 + 0.3 * c, 7.6],
    gr: [58, 34 + 2 * c, 0],
    wind: [0.08 * s, -0.25, -0.3],
    wave: ph,
  });
};

/** Kampfhaltung, die Waffe an der Schulter. low = 1: die Mündung gesenkt */
const combat = (low: number, o: Part = {}): Pose =>
  pose(
    {
      hip: [-0.6, 25.6, -1],
      hr: [-26, 5, 0],
      cr: [-9, 13, 2],
      nr: [28, -9, 6],
      fl: [4.4, 4, 7],
      fr: [-5.4, 4, -6.6],
      tl: [4, 0, 0],
      tr: [-42, 0, 0],
      kl: [0.35, 0, 1],
      kr: [-0.55, 0, 1],
      gm: 1,
      gp: [-5.6 + low * 0.4, 12.6 - low * 3.2, 8.2],
      gr: [low * 6, low * 15, 0],
      el: [0.5, -1, 0.1],
      er: [-1, -0.45, -0.3],
      wind: [0, 0, -0.2],
    },
    o,
  );

/** Seitwärts nach seiner Linken: ein Fuß greift aus, der andere zieht nach */
const side = (ph: number): Pose => {
  const foot = (q: number): [number, number] => {
    q -= Math.floor(q);
    if (q < 0.42) return [4.4 - (8.8 * q) / 0.42, 0];
    const t = (q - 0.42) / 0.58;
    return [-4.4 + 8.8 * (t * t * (3 - 2 * t)), 3.6 * Math.sin(t * Math.PI)];
  };
  const L = foot(ph),
    R = foot(ph + 0.5);
  return combat(0.75, { hip: [0.4 * Math.sin(ph * TAU), 25.4 + 0.8 * Math.cos(ph * 2 * TAU), -0.6], hr: [-20, 6, 2.5 * Math.sin(ph * TAU)], fl: [5 + L[0], 4 + L[1], 4.4], fr: [-5 + R[0], 4 + R[1], -4.4], tl: [10, L[1] * 5, 0], tr: [-32, R[1] * 5, 0], wind: [-0.5, 0, -0.25], wave: ph });
};

/** Vorwärts, die Waffe im Anschlag */
const advance = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6);
  return combat(0.75, { hip: [0.5 * s, 25.2 - 0.9 * Math.cos((ph - 0.05) * 2 * TAU), -0.6], hr: [-18 - 5 * s, 7, 0], fl: [3.8, L[1], L[0] * 1.05 + 1], fr: [-4.4, R[1], R[0] * 1.05 - 1], tl: [8, L[2], 0], tr: [-24, R[2], 0], wind: [0, 0.1, 0.5], wave: ph });
};

/** Wache: 0–3 er atmet, 4 und 5 sind seine beiden Eigenheiten (hier: er sieht nach links und nach rechts) */
const guard = (f: number): Pose => {
  const b = [0, 0.55, 1, 0.5, 0.2, 0.2][f];
  const look = f === 4 ? 44 : f === 5 ? -40 : 0;
  return pose({ hip: [0.8, 28.2 + b * 0.25, 0], hr: [-10, 0, 3], cr: [2 + look * 0.16, 2 - b * 2.4, -4], nr: [6 + look, 3 - b, 0], fl: [5, 4, 2.4], fr: [-4.6, 4, -1.6], gp: [-3.6, 4.4 + b * 0.5, 7.6], gr: [58, 38 - b * 1.5, 0], wind: [0.12 * b, 0, -0.12], wave: b * 0.3 });
};

// ---- Schuss: der Rückstoß; Schlag: Ausholen über die Schulter, dann hinab
const KICK: Part = { hip: [-0.6, 25.8, -1.9], cr: [-10, 7, 2], nr: [30, -8, 7], gp: [-5.5, 13, 6], gr: [-1, -5, 0], wind: [0, 0.3, -0.3], wave: 0.3 };
const RAISED = combat(0, { hip: [0, 27, -2.4], hr: [-24, -6, 0], cr: [-16, -12, 0], nr: [24, 10, 0], gp: [-7, 21, 1], gr: [10, -108, 0], el: [1, 0, 0.3], er: [-1, 0, 0.2], wind: [0, 0.2, 0.3] });
const STRUCK = combat(0, { hip: [0, 23.4, 3.4], hr: [14, 20, 0], cr: [14, 26, 0], nr: [-18, -14, 0], fl: [4.4, 4, 9], fr: [-5, 5, -9], tr: [-36, 24, 0], gp: [-2, 8, 12], gr: [4, 44, 0], wind: [0, 0.6, -1], wave: 0.6 });

// ---- Treffer: was ihn trifft, reißt ihn herum – rechte Schulter, linke Schulter, Bauch
const RIGHT = combat(0.6, { hip: [0.6, 26, -3.4], hr: [-44, -8, 5], cr: [-26, -12, 8], nr: [34, 14, 14], gp: [-5, 9, 6], gr: [-26, -14, 0], hurt: 2.4, wind: [0.2, 0.5, 0.9], wave: 0.2 });
const LEFT = combat(0.6, { hip: [-0.8, 26, -3.2], hr: [6, -8, -6], cr: [30, -13, -9], nr: [-18, 13, -16], gp: [-4, 7, 8], gr: [42, 12, 0], hurt: 2.4, wind: [-0.4, 0.5, 0.8], wave: 0.6 });
const GUT = combat(0.8, { hip: [0, 24, -4.6], hr: [-14, 14, 0], cr: [-4, 30, 0], nr: [14, 16, 0], gp: [-5, 6, 7], gr: [22, 34, 0], hurt: 2.8, wind: [0, 0.9, 0.5], wave: 0.4 });

// ---- Sterben: Schlüsselhaltungen mit ihrem Zeitpunkt; film() liest sie an den Stellen ab, an denen ein Bild gebraucht wird
/** Rücklings: es hebt ihn aus den Stiefeln, er schlägt lang hin */
const BACK: Key[] = [
  [0, pose(RIGHT, { spray: 0.4, hurt: 3, ar: 0.6, hd: [-12, 48, 4] })],
  [1, pose({ hip: [0, 25, -7], hr: [-14, -28, 4], cr: [-6, -22, 4], nr: [0, 26, 8], fl: [4.4, 6, 4], fr: [-4.4, 4, -8], tl: [10, -28, 0], tr: [-22, 8, 0], ...LIMP, gp: [-9, 46, 9], gr: [-30, -48, 30], hl: [15, 53, 5], hd: [-17, 47, -2], hurt: 4, spray: 0.8, wind: [0.2, 0.8, 1.2], wave: 0.1 })],
  [2.4, pose({ hip: [0, 16, -14], hr: [-10, -58, 3], cr: [0, -16, 0], nr: [0, 22, 10], fl: [5, 11, 4], fr: [-4.6, 5, -1], tl: [14, -58, 0], tr: [-20, -26, 0], ...LIMP, gp: [-18, 46, 6], gr: [-80, -20, 100], hl: [16, 46, -14], hd: [-18, 38, -20], hurt: 4.6, spray: 1.3, wind: [0.1, 1.4, 0.6], wave: 0.5 })],
  [3.6, pose({ hip: [0, 5.6, -16], hr: [-10, -86, 0], cr: [0, -4, 0], nr: [0, 12, 0], fl: [6, 15, 5], fr: [-5, 10, 5], tl: [14, -78, 0], tr: [-20, -70, 0], ...LIMP, gp: [-26, 22, 2], gr: [-130, 10, 160], hl: [18, 11, -28], hd: [-19, 8, -30], hurt: 5, wind: [0, 1.2, -0.4], wave: 0.8 })],
  [6, pose({ hip: [0, 5, -16], hr: [-10, -89, 0], cr: [0, -1, 0], nr: [34, 2, 0], fl: [8.4, 3, 8], fr: [-7.4, 4, -2], tl: [40, -82, 0], tr: [-44, -60, 0], kl: [0.7, 0, 0.6], kr: [-0.5, 0, 1], ...LIMP, gp: [-31, 1.6, 2], gr: [-155, 0, 90], hl: [19, 2, -25], hd: [-14, 2, -41], hurt: 6.4, wind: [0.8, -0.2, -0.5], wave: 0.9 })],
];
/** In die Knie, dann aufs Gesicht */
const KNEES: Key[] = [
  [0, pose(GUT, { spray: 0.4, al: 0.4, hl: [1, 36, 8], hurt: 3 })],
  [2.6, pose({ hip: [0, 15.4, -3], hr: [-4, 4, 0], cr: [-4, 24, -3], nr: [4, 24, 6], fl: [4.6, 3, -13], fr: [-4.8, 3, -14], tl: [6, 88, 0], tr: [-8, 88, 0], kl: [0.3, -0.5, 1], kr: [-0.3, -0.5, 1], ...LIMP, gp: [-13, 9, 9], gr: [30, 40, 60], hl: [2, 27, 6], hd: [-11, 17, 5], hurt: 5, wind: [0, 0.1, -0.1], wave: 0.5 })],
  [4.4, pose({ hip: [0, 15, -3], hr: [-2, 0, 2], cr: [0, 12, 6], nr: [-6, 34, 10], fl: [4.6, 3, -13], fr: [-4.8, 3, -14], tl: [6, 88, 0], tr: [-8, 88, 0], kl: [0.3, -0.5, 1], kr: [-0.3, -0.5, 1], ...LIMP, gp: [-15, 1.6, 10], gr: [40, 0, 90], hl: [8, 20, 5], hd: [-10, 16, 3], hurt: 5.6, wind: [0, 0, -0.1], wave: 0.6 })],
  [6.6, pose({ hip: [0, 8, 0], hr: [0, 84, 0], cr: [0, 6, 0], nr: [30, -10, 0], fl: [5, 3.4, -20], fr: [-5.4, 3.4, -21], tl: [6, 120, 0], tr: [-10, 120, 0], ...LIMP, gp: [-15, 1.6, 10], gr: [40, 0, 90], hl: [13, 3, 22], hd: [-13, 3, 32], hurt: 6, wind: [0.2, 0.5, -0.8], wave: 0.8 })],
  [8, pose({ hip: [0, 5.4, 0], hr: [0, 89, 0], cr: [0, 2, 0], nr: [52, -12, 0], fl: [6.4, 3, -24], fr: [-7, 3, -21], tl: [24, 128, 0], tr: [-34, 124, 0], kl: [0.6, 0, 0.8], kr: [-0.9, 0, 0.6], ...LIMP, gp: [-15, 1.6, 10], gr: [40, 0, 90], hl: [14, 2, 16], hd: [-10, 2, 41], hurt: 6.4, wind: [0.9, -0.3, 0.3], wave: 0.9 })],
];
/** Herumgerissen: der erste Augenblick gehört ihm, den Rest (SPIN) teilen sich alle – ebenso die Explosion (BLAST) */
const SPUN: Key[] = [[0, pose(RIGHT, { spray: 0.5, hurt: 3, ar: 0.5, hd: [-14, 46, -4] })], ...SPIN];

function moves(): Partial<Record<MoveName, Move>> {
  const ready = combat(0.75),
    aimed = combat(0);
  return {
    // ---- braucht jeder
    wache: { dirs: 8, poses: [0, 1, 2, 3, 4, 5].map(guard) },
    gehen: { dirs: 8, poses: eight(walk) },
    rennen: { dirs: 8, poses: eight(run) },
    bereit: { dirs: 3, poses: [ready, combat(0.75, { cr: [-9, 11.4, 2], gp: [-5.3, 10.7, 8.2], wave: 0.2 })] },
    treffer: { dirs: 8, poses: [pose(RIGHT, { spray: 0.5 }), between(RIGHT, ready, 0.55), pose(LEFT, { spray: 0.5 }), between(LEFT, ready, 0.55), pose(GUT, { spray: 0.5 }), between(GUT, ready, 0.5)] },
    todR: { dirs: 5, poses: film(BACK, [0, 0.8, 1.6, 2.4, 3.1, 3.6, 4.6, 5.3, 6]) },
    todK: { dirs: 5, poses: film(KNEES, [0, 0.9, 1.7, 2.6, 3.5, 4.4, 5.2, 5.9, 6.6, 7.2, 8]) },
    todD: { dirs: 5, poses: film(SPUN, [0, 0.7, 1.4, 2.1, 2.9, 3.7, 4.4, 5, 5.7, 6.4]) },
    todX: { dirs: 5, poses: film(BLAST, [0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 4.9, 5.4, 6.1, 6.8]) },
    // ---- wer schlägt: ausholen (3), zuschlagen (5)
    hoch: { dirs: 3, poses: [between(ready, RAISED, 0.5), RAISED, combat(0, { ...RAISED, hip: [0, 26.4, -2.8], gr: [10, -116, 0] })] },
    hieb: { dirs: 3, poses: [between(RAISED, STRUCK, 0.6), STRUCK, combat(0, { ...STRUCK, gr: [4, 52, 0] }), between(STRUCK, ready, 0.45), ready] },
    // ---- wer schießt: seitwärts und vor im Anschlag, anheben, Feuer in drei Gestalten, Rückstoß, absetzen
    seit: { dirs: 3, poses: eight(side) },
    vor: { dirs: 3, poses: eight(advance) },
    zielen: { dirs: 3, poses: [between(ready, aimed, 0.45), combat(-0.12), aimed, combat(0, { cr: [-9, 13.8, 2], nr: [30, -13, 7], hip: [-0.6, 25.3, -0.8] })] },
    feuer: { dirs: 3, poses: [combat(0, { ...KICK, fire: 1 }), combat(0, { ...KICK, gp: [-5.2, 13.3, 6.4], fire: 2 }), combat(0, { ...KICK, gr: [1, -7, 0], fire: 3 }), combat(0, { ...KICK, gp: [-5.6, 12.8, 7], gr: [0, -3, 0] }), between(aimed, ready, 0.4)] },
  };
}

/** Kennung (Vorsatz seiner Bilder) und wie weit ihn ein ganzer Schrittzyklus trägt (Einheiten der Welt): passt das nicht, rutschen die Füße */
export const VORLAGE = new Figur('vl', { rennen: 1.46, gehen: 0.52, seit: 0.66, vor: 0.92 }, moves, dress);
