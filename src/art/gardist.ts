// Der Gardist der Bande im Turm: ein Möchtegern-Soldat in Paradeuniform, und er weiß, dass sie ihm steht. Weinrotes Barett,
// Sonnenbrille, schmaler Schnurrbart, blauer Waffenrock mit Silberknöpfen, weißes Koppel mit Schulterriemen, Epauletten und
// Fangschnur, mehr Orden, als einer allein verdienen kann, rote Streifen an der Hose, Stiefel, in denen man sich spiegelt.
// In jedem weißen Handschuh eine verchromte Uzi.
//
// Skelett und Posen: figur.ts (Build.pair: zwei Waffen); hier stehen Uniform, Waffen und seine Bewegungen. Alles an ihm ist
// eine Spur zu elegant: auf Wache steht er mit den Händen im Rücken und salutiert, seitwärts kreuzt er die Beine, unter
// Beschuss rollt er sich ab, beim Nachladen lässt er die Waffen um den Finger wirbeln – und wenn es ihn erwischt, nimmt er
// noch einmal Haltung an.
import { emi, ramp, type Col } from '../gfx/pix';
import {
  at, between, BLAST, BLOOD, bones, BRASS, cloth, eight, Figur, film, kneeAxes, LIMP, loop, pose, RUN, SKIN, SPIN, spray, STEEL, TAU, VEST, WALK,
  type Build, type Key, type Move, type MoveName, type Part, type Pose,
} from './figur';
import { add, mix, mul, noise, norm, Puppet, rot, times, turn, type M3, type Spot, type V3 } from './puppe';

const NAVY = ramp('#060912', '#0d1529', '#162344', '#203361', '#2e4883', '#4566a2', '#6f92c4');
const LINING = ramp('#2c070d', '#5c0f1a', '#92202c', '#c23c40');
const WINE = ramp('#1c040b', '#3a0916', '#610f25', '#8d1a38', '#b8344f', '#dc6273');
const WHITE = ramp('#3b3f4c', '#686d7e', '#9a9fac', '#c8cbd2', '#eceded');
const STRIPE = ramp('#4c0a10', '#8c1420', '#c62c32', '#ee564e');
const GLOSS = ramp('#040406', '#0b0c11', '#171922', '#292d39', '#4b5463', '#93a1b3', '#e4ecf2');
const HAIR = ramp('#0d0907', '#1e150f', '#352519', '#543c29');
const CHROME = ramp('#12161c', '#2a313b', '#4b5663', '#7a8794', '#adb9c2', '#dfe8ec');
const PEARL = ramp('#54483e', '#8d7f70', '#c4b7a5', '#f0e7d8');
const GUNMETAL = STEEL.slice(0, 5);
const GOLD: Col[] = ramp('#6a4a10', '#b48420', '#eabc3c', '#ffe68e');
const GLINT = emi('#fff6e0');
const SHADE = [0x07080c, 0x141a26, 0x31415a];
/** Ordensbänder */
const MEDALS: [Col, Col][] = [
  [STRIPE[2], WHITE[4]],
  [0x2e8a52, GOLD[2]],
  [NAVY[5], WHITE[4]],
  [GOLD[2], STRIPE[1]],
];

const K = 1.02;
const BUILD: Build = { k: K, hip: [3.4, -1.7, 0], shoulder: [7.2, 13.8, 0], left: [0.2, -2.6, -0.4], right: [-0.2, -2.6, -0.4], knee: 2.3, hand: 1.9, pair: true };

// ---------------------------------------------------------------- Stoffe

/** Waffenrock: zwei Reihen Silberknöpfe, vorn eine Kante mit Paspel; er sitzt glatt */
const tunic = (s: Spot): Col | void => {
  if (s.nz > 0.35 && Math.abs(s.x) < 5) {
    const w = 2.1 + Math.max(0, s.y) * 0.16;
    if (Math.abs(Math.abs(s.x) - w) < 0.55 && Math.abs((((s.y * 0.42) % 1) + 1) % 1 - 0.5) < 0.24) return s.l > 0.45 ? CHROME[5] : CHROME[3];
    if (Math.abs(s.x) < 0.35) s.l -= 0.16;
  }
  const f = Math.sin(s.x * 0.8 + s.y * 0.7 + 1) + Math.sin(s.y * 1.3 - s.x * 0.5);
  if (f > 1.5) s.l -= 0.12;
  // die Naht über den Rücken
  if (s.nz < -0.5 && Math.abs(s.x) < 0.35) s.l -= 0.2;
};
/** Hose: außen der rote Streifen, vorn eine Bügelfalte */
const trousers =
  (side: number) =>
  (s: Spot): Col | void => {
    if (s.nx * side < -0.74) {
      s.ramp = STRIPE;
      return;
    }
    if (s.nz > 0.9) s.l += 0.16;
    cloth(side * 1.4)(s);
  };
/** Lack: ein senkrechter Glanz, sonst fast schwarz */
const polish = (s: Spot): Col | void => {
  if (s.nx > 0.2 && s.nx < 0.46 && s.nz > 0.3) return s.t > 0.2 && s.t < 0.86 ? GLOSS[5] : GLOSS[4];
  s.l -= 0.12;
  if (s.t > 0.9) s.l += 0.24;
};

/** Glatt rasiert bis auf den Strich über der Lippe; die Sonnenbrille spiegelt */
const face = (s: Spot): Col | void => {
  if (s.nz < 0.15 && s.y > -2.4) {
    s.ramp = HAIR;
    if (s.y < -0.4) s.l -= 0.1;
    return;
  }
  if (s.nz > 0.3) {
    if (s.y > -1.9 && s.y < -1.1 && Math.abs(s.x) < 2) return Math.abs(s.x) < 0.3 ? SKIN[2] : HAIR[1];
    if (s.y > -3 && s.y < -2.4 && Math.abs(s.x) < 1.1) return SKIN[1];
  }
};

/** Der linke Winkel: Rangabzeichen, zugleich das Zeichen der Bande */
const sleeve =
  (seed: number) =>
  (s: Spot): Col | void => {
    if (s.t > 0.36 && s.t < 0.82 && Math.abs(s.nz) < 0.8) {
      const u = (s.t - 0.36) * 8.6 + Math.abs(s.z) * 0.42;
      if (u % 1.7 < 0.75 && u < 3.6) return GOLD[s.l > 0.5 ? 3 : 2];
    }
    cloth(seed)(s);
  };

// ---------------------------------------------------------------- Waffe

/** Eine Uzi: verchromt, Griffschalen aus Perlmutt, vergoldete Ziernähte. Der Ursprung sitzt über dem Abzug. */
function uzi(p: Puppet, G: M3, g: V3, group: number, mag: boolean): V3 {
  p.box(G, g, [0, 0.7, 0.5], [1.35, 1.6, 5.4], CHROME, {
    group,
    tex: (s) => {
      if (s.nz > 0.7) return Math.abs(s.x) > 0.9 || s.y > 1.1 ? CHROME[5] : CHROME[3];
      if (Math.abs(s.nx) > 0.5) {
        if (Math.abs(s.y - 0.9) < 0.35) return GOLD[s.l > 0.5 ? 3 : 1];
        if (s.z > -0.6 && s.z < 2.4 && s.y > -0.9 && s.y < 0.3) return CHROME[0];
        if (s.y < -1.1) s.l -= 0.16;
      }
      if (s.ny > 0.5 && Math.abs(s.x) < 0.5) return CHROME[1];
    },
  });
  p.ball(G, g, [0, 2.6, 0.6], [0.8, 0.7, 0.9], GOLD, { group: group + 1 });
  p.box(G, g, [0, 2.7, 5], [0.45, 0.7, 0.5], CHROME, { group });
  p.box(G, g, [0, 2.7, -4.1], [0.8, 0.6, 0.5], CHROME, { group });
  p.box(G, g, [0, -0.7, 4.4], [1.45, 0.9, 1.9], VEST, { group: group + 1, tex: (s) => (s.nz > 0.7 ? CHROME[1] : Math.floor(s.z * 1.2 + 20) % 2 ? VEST[1] : undefined) });
  p.tube(G, g, [0, 0.9, 7.7], 0.95, 2.1, GUNMETAL, { group: group + 1, tex: (s) => (s.nz > 0.7 ? (Math.hypot(s.x, s.y) < 0.6 ? 0x030304 : CHROME[4]) : undefined) });
  // Griff und Magazin
  p.box(G, g, [0, -2.9, -0.4], [1.05, 2.4, 1.35], PEARL, { group: group + 2, tex: (s) => (Math.hypot(s.y - 0.4, s.z) < 0.8 && Math.abs(s.nx) > 0.5 ? GOLD[2] : undefined) });
  if (mag) p.box(G, g, [0, -6.6, -0.4], [0.8, 1.9, 1.05], CHROME, { group: group + 1, tex: (s) => (s.y < -1.2 ? CHROME[1] : void (s.l -= 0.2)) });
  return at(G, g, [0, 0.9, 9.9]);
}

// ---------------------------------------------------------------- Uniform

function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = BLOOD;
  const B = bones(q, BUILD);
  const { H, hip, C, waist, N, neck } = B;
  const fw = turn(C, [0, 0, 1]);
  const windy = Math.min(1, Math.hypot(...q.wind));

  // ================================================================ Beine
  for (const { s, left, j, k, a, T, front: f } of B.legs) {
    const gr = left ? 10 : 20;
    p.limb(j, k, 4.3, 3.1, f, NAVY, { tex: trousers(s), group: gr });
    // hohe Stiefel, oben ein Umschlag mit Troddel
    const top = mix(k, a, 0.1);
    p.limb(k, mix(k, a, 0.3), 3.1, 2.7, f, NAVY, { tex: trousers(s), group: gr });
    p.limb(add(a, turn(T, [0, 0, -0.3])), top, 2.2, 3.1, f, GLOSS, { tex: polish, group: gr + 1 });
    p.ball(kneeAxes(j, k, a, f), mix(k, a, 0.12), [0, 0, 0], [3.4, 0.9, 3.5], GLOSS, { group: gr + 1, tex: (o) => void (o.l += 0.2) });
    p.ball(kneeAxes(j, k, a, f), mix(k, a, 0.2), [0, 0, 3.1], [0.7, 1.2, 0.7], GOLD, { group: gr + 2 });
    p.ball(T, a, [0, -1.6, 2.2], [2.2, 2, 4.8], GLOSS, { group: gr + 1, clip: (_x, y) => y > -1.7, tex: (o) => (o.ny > 0.45 && o.x * s > -0.4 && o.x * s < 0.7 && o.z > 0.6 ? GLOSS[5] : void (o.l -= 0.08)) });
    p.box(T, a, [0, -3.4, 2.6], [2.1, 0.6, 3.9], VEST.slice(0, 3), { group: gr + 1 });
    p.box(T, a, [0, -3.1, -1.8], [1.9, 1.1, 1.2], VEST.slice(0, 3), { group: gr + 1 });
    // Holster am weißen Riemen
    const L = kneeAxes(j, k, k, f, true);
    const h = mix(j, k, 0.42);
    p.ball(L, mix(j, k, 0.56), [0, 0, 0], [4.25, 0.8, 4.25], WHITE, { group: gr + 3 });
    p.box(L, h, [4 * s, 0.4, 0.2], [0.95, 3.2, 1.9], WHITE, { group: gr + 4, tex: (o) => (Math.abs(o.y - 1.6) < 0.5 ? (Math.abs(o.z) < 0.6 ? GOLD[2] : WHITE[1]) : undefined) });
    if (q.stowed) uzi(p, times(L, [[1, 0, 0], [0, 0.2, 0.98], [0, -0.98, 0.2]]), at(L, h, [4.3 * s, 4.2, -0.4]), gr + 5, true);
  }

  // ================================================================ Rumpf
  p.ball(H, hip, [0, 0, 0], [5.8, 4.3, 4.4], NAVY, { group: 1 });
  p.ball(C, waist, [0, 4.6, 0], [5.7, 5.8, 4.3], NAVY, { group: 1, tex: tunic });
  p.ball(C, waist, [0, 10.8, 0], [7.4, 6.6, 5], NAVY, { group: 1, tex: tunic });
  // Schoß des Rocks, unten eine rote Paspel; hinten zwei Schwalbenschwänze mit rotem Futter
  p.ball(H, hip, [0, 1.6, 0], [6.7, 5.4, 5.3], NAVY, {
    group: 1,
    clip: (x, y, z) => y > -4.4 && (z < 0 || Math.abs(x) > 0.25 - y * 0.25),
    tex: (o) => (o.y < -3.7 ? STRIPE[o.l > 0.5 ? 2 : 1] : o.y < -2 ? void (o.l += 0.06) : undefined),
  });
  for (const s of [1, -1]) {
    let a = at(H, hip, [2.7 * s, -1.6, -4.3]);
    for (let i = 0; i < 4; i++) {
      const w = Math.sin(q.wave * TAU - i * 1.1 + (s > 0 ? 0 : 0.9));
      const d = norm(add(add(turn(H, [0.08 * s, -0.85, -0.1]), mul(q.wind, 0.72)), turn(H, [0.18 * w * windy, 0, -0.24 * w * windy])));
      const b = add(a, mul(d, 3.3));
      if (b[1] < 1.3) b[1] = 1.3;
      p.limb(a, b, 2.3 - i * 0.3, 2.1 - i * 0.32, turn(H, [0, 0, -1]), NAVY, {
        group: 3,
        tex: (o) => {
          if (o.nz < -0.2) o.ramp = LINING;
          else if (o.nx * s > 0.75) return STRIPE[1];
          else if (w > 0.3) o.l += 0.1;
        },
      });
      a = b;
    }
    p.ball(C, waist, [2.3 * s, 0.6, -4.5], [0.7, 0.7, 0.6], CHROME, { group: 4, tex: () => CHROME[4] });
  }
  // weißes Koppel, goldenes Schloss, Magazintaschen an den Seiten; der Riemen läuft über die Brust
  p.ball(C, waist, [0, 0.9, 0], [6.4, 1.5, 5], WHITE, { group: 5, tex: (o) => (o.nz > 0.88 && Math.abs(o.x) < 1.6 ? GOLD[Math.abs(o.x) < 0.7 && Math.abs(o.y) < 0.5 ? 1 : o.y > 0 ? 3 : 2] : Math.abs(o.y) > 1 ? void (o.l -= 0.16) : undefined) });
  for (const s of [1, -1]) for (const z of [1.6, -1.6]) p.box(times(C, rot(-12 * s * Math.sign(z), 0, 0)), at(C, waist, [6.3 * s, -0.2, z]), [0, 0, 0], [0.8, 1.9, 1.2], WHITE, { group: 6 + (z > 0 ? 0 : 1), tex: (o) => (o.y > 0.7 ? void (o.l += 0.1) : Math.abs(o.y - 0.3) < 0.4 ? CHROME[4] : void (o.l -= 0.12)) });
  for (const z of [1, -1]) p.limb(at(C, waist, [-5.4, 1.8, 2.6 * z]), at(C, waist, [0.4, 9.6, z > 0 ? 5 : -4.9]), 0.95, 0.95, fw, WHITE, { group: 8 });
  for (const z of [1, -1]) p.limb(at(C, waist, [0.4, 9.6, z > 0 ? 5 : -4.9]), at(C, waist, [5.6, 16.3, z]), 0.95, 0.95, fw, WHITE, { group: 8, tex: (o) => (Math.abs(o.t - 0.12) < 0.1 && z > 0 ? GOLD[3] : undefined) });
  // die Orden: vier Bänder nebeneinander, darunter blitzt es
  MEDALS.forEach(([c1, c2], i) => {
    const x = 1.7 + i * 1.35,
      z = 5.3 - i * 0.42;
    p.box(times(C, rot(i * 9, 0, 0)), at(C, waist, [x, 10.4, z]), [0, 0, 0], [0.62, 0.95, 0.4], WHITE, { group: 30 + i, tex: (o) => (Math.abs(o.x) < 0.24 ? c2 : c1) });
    p.ball(C, waist, [x, 8.7, z], [0.75, 0.8, 0.5], GOLD, { group: 34 + i, tex: (o) => (o.y > 0.1 ? (i & 1 ? CHROME[5] : GOLD[3]) : i & 1 ? CHROME[3] : GOLD[1]) });
  });
  // Stehkragen mit roten Spiegeln
  p.ball(C, waist, [0, 16.4, 0.1], [4.1, 2.3, 4], NAVY, { group: 9, clip: (_x, y) => y > -1.6 && y < 1.7, tex: (o) => (o.y > 1.1 ? CHROME[4] : o.nz > 0.4 && Math.abs(o.x) > 0.6 && Math.abs(o.x) < 2.6 ? (Math.abs(o.x - Math.sign(o.x) * 1.6) < 0.4 && Math.abs(o.y - 0.1) < 0.5 ? GOLD[3] : STRIPE[2]) : undefined) });
  // Epauletten mit Fransen; rechts die Fangschnur
  for (const s of [1, -1]) {
    p.ball(times(C, rot(0, 0, -8 * s)), at(C, waist, [7.2 * s, 16, 0]), [0, 0, 0], [3.4, 1.1, 2.9], GOLD, { group: 38, tex: (o) => (Math.abs(o.x) < 1.2 && Math.abs(o.z) < 0.9 ? GOLD[1] : undefined) });
    p.ball(C, waist, [9 * s, 14.9, 0], [2, 2, 3.2], GOLD, { group: 39, clip: (x, y) => y < 0.8 && x * s > -0.6, tex: (o) => (Math.floor(Math.atan2(o.x * s, o.z) * 5 + 40) % 2 ? void (o.l -= 0.28) : void (o.l += 0.08)) });
  }
  for (const [y, z] of [
    [9.4, 4.9],
    [7.2, 4.4],
  ]) {
    const a = at(C, waist, [-7, 15.4, 2.4]),
      m = at(C, waist, [-5.4, y, z]),
      e = at(C, waist, [-1.6, 13.2, 4.6]);
    p.limb(a, m, 0.55, 0.55, fw, GOLD, { group: 40, tex: (o) => (Math.floor(o.y * 1.1 + 40) % 2 ? GOLD[1] : GOLD[3]) });
    p.limb(m, e, 0.55, 0.55, fw, GOLD, { group: 40, tex: (o) => (Math.floor(o.y * 1.1 + 40) % 2 ? GOLD[1] : GOLD[3]) });
  }

  // ================================================================ Kopf
  p.limb(at(C, waist, [0, 15.5, 0]), at(N, neck, [0, 3, 0.3]), 2.4, 2.4, [0, 0, 1], SKIN, { group: 50 });
  p.ball(N, neck, [0, 5.6, 0.6], [4, 5.1, 4.6], SKIN, { group: 50, tex: face });
  p.ball(N, neck, [0, 5.4, 5.2], [0.75, 1.2, 0.9], SKIN, { group: 50 });
  // Pilotenbrille: zwei getönte Gläser am Goldrand, in jedem wandert ein Glanz
  for (const s of [1, -1]) {
    p.ball(times(N, rot(14 * s, 0, 0)), at(N, neck, [2 * s, 6.6, 4.4]), [0, 0, 0], [2, 1.6, 0.9], VEST, {
      group: 51 + s,
      tex: (o) => {
        const r = Math.hypot(o.x / 2, o.y / 1.6);
        if (r > 0.88 && o.y > 0.7) return GOLD[2];
        if (q.off < 0.5 && Math.hypot(o.x + 0.7, o.y - 0.5) < 0.5) return GLINT;
        return SHADE[o.y > 0.3 && o.x > 0 ? 2 : o.y > -0.3 ? 1 : 0];
      },
    });
    p.limb(at(N, neck, [3.4 * s, 6.9, 4]), at(N, neck, [4.2 * s, 6.8, 0]), 0.4, 0.4, [0, 1, 0], GOLD, { group: 53 });
  }
  // Barett: nach rechts gezogen, vorn das Abzeichen, hinten zwei Bänder
  const tilt = times(N, rot(0, -7, 13));
  p.ball(N, neck, [0, 8.9, 0.1], [4.5, 1.2, 4.9], GLOSS, { group: 54, tex: (o) => void (o.l -= 0.1) });
  p.ball(tilt, at(N, neck, [-1.1, 10.4, -0.5]), [0, 0, 0], [6.1, 2.5, 6], WINE, {
    group: 55,
    tex: (o) => {
      if (Math.sin(o.x * 0.9 + o.z * 0.7) > 0.82) o.l -= 0.12;
      if (o.ny > 0.6 && noise(Math.floor(o.x + 20), Math.floor(o.z + 20)) > 0.9) o.l += 0.12;
    },
  });
  p.ball(N, neck, [2, 10.4, 4.5], [1.4, 1.5, 0.8], GOLD, { group: 56, tex: (o) => (Math.abs(o.x) < 0.4 && Math.abs(o.y) < 0.8 ? STRIPE[2] : o.y > 0.3 ? GOLD[3] : undefined) });
  for (const s of [1, -1]) {
    let a = at(N, neck, [0.7 * s, 8.4, -4.8]);
    for (let i = 0; i < 3; i++) {
      const w = Math.sin(q.wave * TAU - i * 1.2 + (s > 0 ? 0 : 1.4));
      const b = add(a, mul(norm(add(add(q.wind, [0, -0.6, -0.12]), turn(C, [0.16 * s + 0.4 * w * windy, 0.3 * w * windy, 0]))), 2));
      if (b[1] < 1) b[1] = 1;
      p.limb(a, b, 0.75, 0.65, turn(C, [1, 0, 0]), GLOSS, { group: 57, tex: (o) => void (o.l = Math.min(0.68, o.l - (w > 0.2 ? 0.1 : 0.22))) });
      a = b;
    }
  }

  // ================================================================ Waffen und Arme
  if (!q.stowed) {
    const lefty = q.fire > 3;
    const mr = uzi(p, B.G, B.g, 80, q.slide < 0.5),
      ml = uzi(p, B.L, B.l, 90, q.slide < 0.5);
    p.muzzle = lefty ? ml : mr;
    if (q.fire) p.flame = { at: p.muzzle, dir: turn(lefty ? B.L : B.G, [0, 0, 1]), size: 6.2 + (q.fire % 2) * 1.6, shape: (q.fire - 1) % 3 };
  } else p.muzzle = B.g;
  for (const { s, left, sh, e, hand, M } of B.arms) {
    const gr = left ? 60 : 70;
    p.ball(C, sh, [0, 0, 0], [3.5, 3.4, 3.5], NAVY, { group: gr });
    p.limb(sh, e, 3.3, 2.7, fw, NAVY, { group: gr, tex: sleeve(s * 2.3) });
    const wrist = mix(e, hand, 0.72);
    p.limb(e, wrist, 2.7, 2.2, fw, NAVY, { group: gr, tex: cloth(s * 3.7) });
    // rote Manschette mit Goldlitze, weißer Handschuh
    p.limb(mix(e, hand, 0.52), wrist, 2.7, 2.7, fw, STRIPE, { group: gr + 1, tex: (o) => (o.t < 0.16 ? GOLD[3] : undefined) });
    p.limb(wrist, hand, 2, 2, fw, WHITE, { group: gr + 2 });
    p.ball(M, hand, [0, 0.2, 0], [2.1, 2.4, 2.1], WHITE, { group: gr + 2, tex: (o) => (o.y > 0.6 && Math.floor(o.x * 1.1 + 20) % 2 ? void (o.l -= 0.18) : undefined) });
  }

  // ================================================================ Treffer
  const wound = at(C, waist, [-1.8, 9.8, 4.9]);
  if (q.hurt > 0) {
    p.wounds.push({ at: wound, r: q.hurt });
    if (q.hurt > 3) p.wounds.push({ at: at(C, waist, [2.8, 5.6, 4.4]), r: q.hurt * 0.6 }, { at: at(C, waist, [0.8, 10, -5]), r: q.hurt * 0.8 });
  }
  if (q.spray > 0) spray(p, C, wound, q.spray);
  return p;
}

// ---------------------------------------------------------------- Bewegungen

/** Hände auf dem Rücken, die Waffen im Holster */
const EASE: Part = { stowed: 1, al: 0, ar: 0, hm: 1, hl: [1.6, 1.8, -6.6], hd: [-1.4, 1, -7], el: [1, -0.1, -0.35], er: [-1, -0.1, -0.35] };

const guard = (f: number): Pose => {
  // 0–3: er steht wie aus dem Ei gepellt, 4: ein Blick über die Schulter, 5: er salutiert
  const b = [0, 0.6, 1, 0.45, 0.2, 0.9][f];
  const look = f === 4 ? 48 : 0;
  const o: Part = f === 5 ? { hd: [-5.6, 23.8, 5], er: [-1, 0.1, 0.1], fl: [3.2, 4, 0.4], fr: [-3.2, 4, 0], tl: [18, 0, 0], tr: [-18, 0, 0] } : {};
  return pose(
    EASE,
    {
      hip: [0, 29.2 + b * 0.2, 0],
      hr: [-6, -3, 0],
      cr: [2 + look * 0.12, -2 - b * 2.6, 0],
      nr: [4 + look, 3 - b * 2, look ? 0 : 1],
      fl: [4.8, 4, 0.6],
      fr: [-4.8, 4, 0],
      tl: [22, 0, 0],
      tr: [-22, 0, 0],
      wind: [0.08 * b, 0, -0.12],
      wave: b * 0.3,
    },
    o,
  );
};

/** Er schreitet die Front ab: die Hände bleiben auf dem Rücken, das Kinn ist oben */
const stroll = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.05) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  return pose(EASE, {
    hip: [0.7 * w, 28.5 - 0.7 * c, 0],
    hr: [-6 * s, -1, 3 * w],
    cr: [7 * s, -5, -3.4 * w],
    nr: [-1 * s, -1, 0],
    fl: [3, L[1], L[0] * 1.08],
    fr: [-3, R[1], R[0] * 1.08],
    tl: [10, L[2], 0],
    tr: [-10, R[2], 0],
    wind: [0.1 * s, 0, -0.34],
    wave: ph,
  });
};

const run = (ph: number): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.cos(ph * TAU);
  return pose({
    hip: [0.5 * w, 27.6 - 1.8 * c, 0],
    hr: [-12 * s, 12, 2.6 * w],
    cr: [20 * s, 4 - 2 * c, -2.4 * w],
    nr: [-8 * s, -13, 0],
    fl: [2.6, L[1], L[0] * 1.1],
    fr: [-2.6, R[1], R[0] * 1.1],
    tl: [5, L[2], 0],
    tr: [-5, R[2], 0],
    // die Arme schwingen mit, die Mündungen zeigen dabei nach vorn unten
    gp: [-8.8, 5.4 + 2.4 * Math.max(0, s), 2.2 + 7.4 * s],
    gr: [6, 6 - 30 * s, 0],
    lp: [8.8, 5.4 + 2.4 * Math.max(0, -s), 2.2 - 7.4 * s],
    lr: [-6, 6 + 30 * s, 0],
    el: [0.8, -0.5, -1],
    er: [-0.8, -0.5, -1],
    wind: [0.12 * s, 0.3, -1.45],
    wave: ph * 2,
  });
};

/** Beide Arme gestreckt, aufrecht wie beim Duell. low = 1: die Mündungen gesenkt, die Ellbogen locker */
const level = (low: number, o: Part = {}): Pose =>
  pose(
    {
      hip: [0, 27, -0.6],
      hr: [-14, 1, 0],
      cr: [8, 2, 0],
      nr: [6, -3, 2],
      fl: [4.2, 4, 6],
      fr: [-4.6, 4, -5.4],
      tl: [6, 0, 0],
      tr: [-38, 0, 0],
      kl: [0.3, 0, 1],
      kr: [-0.45, 0, 1],
      gm: 1,
      gp: [-10.4 + low * 1.6, 15.6 - low * 5.8, 12.6 - low * 4.2],
      gr: [3, -13 + low * 24, 12],
      lp: [10.4 - low * 1.6, 15.6 - low * 5.8, 12.6 - low * 4.2],
      lr: [-3, -13 + low * 24, -12],
      el: [0.9, -0.9, -0.1],
      er: [-0.9, -0.9, -0.1],
      wind: [0, 0, -0.2],
    },
    o,
  );

/** Seitwärts nach seiner Linken: die Beine kreuzen sich wie beim Tanzen, der Oberkörper steht still */
const cross = (ph: number, o: Part = {}): Pose => {
  const foot = (q: number, home: number): V3 => {
    q -= Math.floor(q);
    if (q < 0.54) return [home + 8.4 - (16.8 * q) / 0.54, 0, 0];
    const t = (q - 0.54) / 0.46;
    const m = t * t * (3 - 2 * t);
    // (das rechte Bein geht vorn vorbei, das linke hinten)
    return [home - 8.4 + 16.8 * m, 3.8 * Math.sin(t * Math.PI), (home > 0 ? -2.6 : 5) * Math.sin(t * Math.PI)];
  };
  const L = foot(ph, 2.2),
    R = foot(ph + 0.5, -2.2);
  const c = Math.cos(ph * 2 * TAU + 0.6),
    s = Math.sin(ph * TAU);
  return level(0.12, {
    hip: [0.5 * s, 25.8 + 0.8 * c, 0],
    hr: [-4 - 13 * s, 2, 2 * s],
    cr: [2 + 12 * s, 2, 1.5 - 2 * s],
    nr: [2, -3, 0],
    fl: [L[0], 4 + L[1], 0.6 + L[2]],
    fr: [R[0], 4 + R[1], -0.6 + R[2]],
    tl: [14, L[1] * 6, 0],
    tr: [-14, R[1] * 6, 0],
    kl: [0.2, 0, 1],
    kr: [-0.2, 0, 1],
    wind: [-0.75, 0.05, -0.25],
    wave: ph * 2,
    ...o,
  });
};

const advance = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const c = Math.cos((ph - 0.05) * 2 * TAU),
    s = Math.sin(ph * TAU + 0.6);
  return level(0.12, {
    hip: [0.6 * s, 26.6 - 0.9 * c, 0],
    hr: [-9 * s, 3, 2 * s],
    cr: [9 * s, 1, -2 * s],
    nr: [0, -3, 0],
    fl: [2.8, L[1], L[0] * 1.25],
    fr: [-2.8, R[1], R[0] * 1.25],
    tl: [8, L[2], 0],
    tr: [-8, R[2], 0],
    wind: [0.1 * s, 0.05, -0.5],
    wave: ph,
  });
};

/** Feuer im Seitwärtsgehen: abwechselnd rechts und links, die Waffe schlägt zurück, die Schulter gibt nach */
const blaze = (i: number): Pose => {
  const left = i & 1;
  const q = cross(Math.floor(i / 2) / 8);
  const shape = 1 + ((i * 5 + (i >> 2)) % 3);
  const back = (v: V3): V3 => [v[0], v[1] + 0.9, v[2] - 2.6],
    up = (v: V3): V3 => [v[0], v[1] - 7, v[2]];
  return pose(
    q,
    { cr: add(q.cr, [left ? 5 : -5, -2, 0]), fire: shape + (left ? 3 : 0) },
    left ? { lp: back(q.lp), lr: up(q.lr) } : { gp: back(q.gp), gr: up(q.gr) },
  );
};

// ---- Anlegen: er kreuzt die Waffen vor der Brust, reißt sie auseinander – und sie rasten auf einen ein
const CROSSED = level(0.5, { hip: [0, 27.6, -1.4], cr: [8, -4, 0], nr: [6, 6, 0], gp: [3.4, 11.4, 9], gr: [26, -74, 0], lp: [-3.4, 9.6, 8.4], lr: [-26, -74, 0], el: [1, -0.5, 0.2], er: [-1, -0.5, 0.2], wind: [0, 0.1, 0.1], wave: 0.1 });
const SPREAD = level(0, { hip: [0, 27.2, -1], cr: [8, -7, 0], nr: [6, 3, 0], gp: [-14.4, 13.4, 8.4], gr: [-52, -20, 30], lp: [14.4, 13.4, 8.4], lr: [52, -20, -30], wind: [0, 0.2, 0.3], wave: 0.4 });

// ---- Nachladen: Magazine fallen, er rammt die Waffen auf die Taschen am Koppel, lässt sie einmal um den Finger wirbeln
const belt = (o: Part): Pose => level(1, { hip: [0, 26.2, -0.4], cr: [6, 6, 0], nr: [6, 6, 0], gm: 0, gp: [-9.6, 5.4, 7], gr: [-16, 24, -14], lp: [9.6, 5.4, 7], lr: [16, 24, 14], wind: [0, 0, -0.15], ...o });
const twirl = (a: number, y: number): Pose =>
  belt({ hip: [0, 27.2, -0.4], cr: [6, -3, 0], nr: [6, 1, 0], al: 0, ar: 0, hm: 1, gp: [-9, y, 9.4], gr: [-6, -a, -8], hd: [-9, y - 1.4, 9], lp: [9, y, 9.4], lr: [6, -a, 8], hl: [9, y - 1.4, 9], wave: a / 360, wind: [0, 0.1, 0.1] });

// ---- Rolle: ein Hechtsprung über die Schulter, die Waffen an der Brust; er kommt auf ein Knie und steht schon wieder
const tuck = (y: number, pitch: number, o: Part = {}): Pose =>
  pose({ hip: [0, y, 0], hr: [0, pitch, 0], cr: [0, 40, 0], nr: [0, 36, 0], fm: 1, fl: [3.2, -10.5, 12], fr: [-3.2, -12, 10.4], tl: [0, 34, 0], tr: [0, 44, 0], kl: [0.2, 0, 1], kr: [-0.2, 0, 1], gp: [-5, 8, 7.4], gr: [30, -40, 0], lp: [5, 8, 7.4], lr: [-30, -40, 0], el: [1, -0.6, 0], er: [-1, -0.6, 0], wind: [0, 0, -0.9], ...o });
const TUMBLE: Pose[] = [
  pose({ hip: [0, 22.5, 1], hr: [-6, 34, 0], cr: [4, 24, 0], nr: [0, -20, 0], fl: [3, 4, 7], fr: [-3, 8.6, -13], tl: [0, 0, 0], tr: [0, 52, 0], gp: [-6, 12, 10], gr: [10, 10, 0], lp: [6, 12, 10], lr: [-10, 10, 0], wind: [0, 0.4, -1], wave: 0.1 }),
  tuck(22, 96, { cr: [0, 20, 0], nr: [0, 10, 0], fl: [3, -21, -3], fr: [-3, -18, -9], tl: [0, 60, 0], tr: [0, 60, 0], gp: [-5, 15, 8], lp: [5, 15, 8], wind: [0, 0.5, -1.2], wave: 0.3 }),
  tuck(29, 152, { fl: [3, -16, 6], fr: [-3, -18, 3], wind: [0, 0.9, -0.6], wave: 0.5 }),
  tuck(14.4, 206, { wind: [0, 1, 0], wave: 0.65 }),
  tuck(7.4, 262, { wind: [0, 0.8, 0.6], wave: 0.8 }),
  tuck(9.6, 316, { cr: [0, 34, 0], nr: [0, 14, 0], wind: [0, 0.2, 0.9], wave: 0.95 }),
  pose({ hip: [0, 16.4, 0], hr: [0, 14, 0], cr: [0, 16, 0], nr: [0, -18, 0], fl: [3.6, 4, 7.6], fr: [-3.4, 6.4, -9], tl: [0, 0, 0], tr: [0, 66, 0], kr: [-0.2, -0.4, 1], gp: [-7, 8, 9], gr: [0, 10, 0], lp: [7, 8, 9], lr: [0, 10, 0], wind: [0, 0.3, -0.7], wave: 0.2 }),
  pose({ hip: [0, 23.6, 0], hr: [-4, 12, 0], cr: [4, 8, 0], nr: [0, -12, 0], fl: [3.4, 4, 8], fr: [-3.4, 4, -7], tl: [0, 0, 0], tr: [-10, 28, 0], gp: [-7, 9.6, 10], gr: [0, 4, 0], lp: [7, 9.6, 10], lr: [0, 4, 0], wind: [0, 0.1, -0.5], wave: 0.5 }),
];

// ---- Treffer: rechte Schulter, linke Schulter, Bauch – eine Waffe fliegt jedes Mal zur Seite
const HIT_R = level(0.5, { hip: [0.6, 26.4, -3.4], hr: [-42, -8, 5], cr: [-22, -12, 8], nr: [30, 12, 14], gp: [-14, 13, 1], gr: [-70, -40, 0], hurt: 2.2, wind: [0.2, 0.5, 0.9], wave: 0.2 });
const HIT_L = level(0.5, { hip: [-0.6, 26.4, -3.4], hr: [36, -8, -5], cr: [22, -12, -8], nr: [-24, 12, -14], lp: [14, 13, 1], lr: [70, -40, 0], hurt: 2.2, wind: [-0.2, 0.5, 0.9], wave: 0.6 });
const HIT_G = level(0.8, { hip: [0, 24.4, -4.4], hr: [-10, 14, 0], cr: [-2, 28, 0], nr: [8, 14, 0], gp: [-9, 6, 6], gr: [10, 40, 0], lp: [9, 6, 6], lr: [-10, 40, 0], hurt: 2.6, wind: [0, 0.8, 0.6], wave: 0.4 });

// ---------------------------------------------------------------- Sterben
/** Haltung! Er lässt die Waffen fallen, steht stramm, salutiert – und kippt zur Seite wie ein gefällter Baum */
const plank = (deg: number, o: Part = {}): Pose => {
  const a = (deg * Math.PI) / 180;
  return pose({
    hip: [29.4 * Math.sin(a), 29.4 * Math.cos(a) + 6.4 * Math.sin(a), 0],
    hr: [0, 0, -deg],
    cr: [0, -3, 0],
    nr: [0, 2, 0],
    fm: 1,
    fl: [2.7, -25.2, 0.4],
    fr: [-2.7, -25.2, 0.2],
    tl: [14, 0, 0],
    tr: [-14, 0, 0],
    kl: [0.1, 0, 1],
    kr: [-0.1, 0, 1],
    ...LIMP,
    off: 0,
    hm: 1,
    hl: [9.4, -4.6, 0.6],
    hd: [-5.6, 23.8, 5],
    el: [1, -0.2, -0.5],
    er: [-1, 0.1, 0.1],
    gp: [-16, 1.6, 8],
    gr: [-70, 0, 90],
    lp: [13, 1.6, 13],
    lr: [50, 0, 90],
    hurt: 5,
    wind: [0, 0, -0.1],
    wave: 0.5,
    ...o,
  });
};
const SALUTE: Key[] = [
  [0, pose(HIT_G, { spray: 0.5, hurt: 3 })],
  [1.2, pose({ hip: [0, 22.4, -3.4], hr: [-8, 12, 0], cr: [-4, 30, 3], nr: [8, 18, 0], fl: [4.6, 4, 2], fr: [-4.8, 4, -5], tl: [14, 0, 0], tr: [-26, 10, 0], ...LIMP, off: 0, gp: [-13, 18, 10], gr: [-30, 30, 50], lp: [13, 14, 11], lr: [30, 40, -60], hl: [2, 32, 8], hd: [-6, 28, 9], hurt: 4, spray: 1, wind: [0, 0.5, 0.4], wave: 0.3 })],
  [2.4, pose({ hip: [0, 26, -1.6], hr: [-4, 4, 0], cr: [-2, 14, 0], nr: [4, 6, 0], fl: [3.6, 4, 1], fr: [-3.8, 4, -2], tl: [14, 0, 0], tr: [-16, 0, 0], ...LIMP, off: 0, hm: 1, gp: [-16, 1.6, 8], gr: [-60, 0, 90], lp: [13, 1.6, 13], lr: [50, 0, 90], hl: [8.4, -1, 4], hd: [-10, 10, 8], hurt: 4.6, wind: [0, 0, 0.1], wave: 0.4 })],
  [3.4, plank(0)],
  [5.6, plank(0, { cr: [0, -5, 0], nr: [0, 0, 0] })],
  [6.4, plank(9, { wind: [-0.5, 0.2, 0] })],
  [7.2, plank(32, { wind: [-0.8, 0.8, 0], wave: 0.7 })],
  [7.9, plank(66, { wind: [-0.4, 1.2, 0], wave: 0.9, off: 1 })],
  [8.4, plank(90, { wind: [0, 0.4, 0], off: 1, hurt: 5.6 })],
  [9, plank(85, { off: 1, hurt: 5.8, hd: [-8, 21, 9] })],
  // (der Arm sinkt nach vorn, das Barett rutscht ihm ins Gesicht)
  [10, plank(89, { off: 1, hurt: 6.4, hd: [-3, 14, 17], hl: [8, -3, 5], nr: [-14, 14, 6], fr: [-2.4, -24, 4], tr: [-8, 10, 0], wind: [0.1, -0.5, -0.2], wave: 0.95 })],
];
/** Rücklings: die Finger krampfen, und eine Garbe geht noch in die Decke */
const FLOORED: Key[] = [
  [0, pose(HIT_R, { spray: 0.5, hurt: 3 })],
  [1.2, pose({ hip: [0.4, 26, -6.6], hr: [-12, -26, 4], cr: [-6, -20, 4], nr: [2, 24, 8], fl: [4.4, 8, 6], fr: [-4.6, 4, -8], tl: [12, -26, 0], tr: [-24, 6, 0], gm: 1, off: 1, gp: [-13, 15, 5], gr: [-40, -56, 20], lp: [7, 20, 8], lr: [16, -66, 0], hurt: 4, spray: 1, wind: [0.2, 0.7, 1.1], wave: 0.1 })],
  [2.4, pose({ hip: [0, 17, -13], hr: [-10, -56, 3], cr: [0, -14, 0], nr: [0, 22, 10], fl: [5, 14, 4], fr: [-4.8, 6, -1], tl: [14, -58, 0], tr: [-20, -26, 0], gm: 1, off: 1, gp: [-13, 15, 8], gr: [-40, -80, 20], lp: [7, 13, 14], lr: [10, -84, 0], hurt: 4.8, spray: 1.4, wind: [0.1, 1.4, 0.7], wave: 0.5 })],
  [3.6, pose({ hip: [0, 6, -15], hr: [-10, -86, 0], cr: [0, -3, 0], nr: [0, 12, 0], fl: [6, 17, 6], fr: [-5, 11, 5], tl: [14, -78, 0], tr: [-20, -70, 0], gm: 1, off: 1, gp: [-14, 12, 6], gr: [-60, -60, 40], lp: [7, 12, 13], lr: [0, -96, 0], hurt: 5.2, wind: [0, 1, 0.1], wave: 0.8 })],
  [4.6, pose({ hip: [0, 6.8, -15], hr: [-10, -84, 0], cr: [0, 5, 0], nr: [0, 16, 0], fl: [7, 7, 7], fr: [-7, 5, 4], tl: [24, -80, 0], tr: [-34, -76, 0], ...LIMP, gp: [-24, 6, -26], gr: [-110, 0, 60], lp: [17, 12, -22], lr: [60, -30, -40], hl: [16, 9, -24], hd: [-19, 4, -30], hurt: 5.6, wind: [0.2, 0, 0], wave: 0.8 })],
  [6.2, pose({ hip: [0, 5, -15], hr: [-10, -89, 0], cr: [0, -1, 0], nr: [36, 2, 0], fl: [8.4, 3, 8], fr: [-7.2, 4, -2], tl: [40, -82, 0], tr: [-44, -60, 0], kl: [0.7, 0, 0.6], kr: [-0.5, 0, 1], ...LIMP, gp: [-25, 1.5, -26], gr: [-120, 0, 90], lp: [22, 1.5, -24], lr: [80, 0, -90], hl: [18, 2, -22], hd: [-16, 2, -38], hurt: 6.6, wind: [0.4, -0.3, -0.2], wave: 0.9 })],
];
/** Die zweite Waffe zu den Stürzen, die alle teilen (für jeden Augenblick Ort und Drehung) */
const second = (keys: Key[], way: [V3, V3][]): Key[] => keys.map(([t, q], i) => [t, pose(q, { lp: way[i][0], lr: way[i][1] })]);
const SPUN: Key[] = [
  [0, pose(HIT_R, { spray: 0.5, hurt: 3 })],
  ...second(SPIN, [
    [[17, 44, 8], [70, -30, -40]],
    [[25, 34, 10], [160, 20, -90]],
    [[30, 10, 11], [250, 10, -90]],
    [[31, 1.5, 11], [270, 0, -90]],
    [[31, 1.5, 11], [270, 0, -90]],
  ]),
];
const BLOWN = second(BLAST, [
  [[13, 42, 8], [30, -40, -20]],
  [[20, 56, 4], [90, -90, -120]],
  [[26, 50, -2], [150, -150, -200]],
  [[31, 24, -8], [200, -260, -240]],
  [[33, 3, -12], [230, -350, -268]],
  [[33, 1.5, -12], [234, -360, -270]],
]);

function moves(): Partial<Record<MoveName, Move>> {
  const low = level(0.85),
    aimed = level(0);
  const roof = film(FLOORED, [0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.1, 4.7, 5.5, 6.2]);
  // (zwei Schuss im Fallen, einer links, einer rechts)
  roof[2] = pose(roof[2], { fire: 5 });
  roof[4] = pose(roof[4], { fire: 4 });
  return {
    wache: { dirs: 8, poses: [0, 1, 2, 3, 4, 5].map(guard) },
    gehen: { dirs: 8, poses: eight(stroll) },
    rennen: { dirs: 8, poses: eight(run) },
    seit: { dirs: 3, poses: eight(cross) },
    vor: { dirs: 3, poses: eight(advance) },
    bereit: { dirs: 3, poses: [low, level(0.85, { cr: [8, 0, 0], wave: 0.25 })] },
    zielen: { dirs: 3, poses: [CROSSED, SPREAD, level(-0.08, { hip: [0, 26.6, 0] }), aimed] },
    feuer: { dirs: 3, poses: Array.from({ length: 16 }, (_, i) => blaze(i)) },
    laden: {
      dirs: 3,
      poses: [
        belt({ slide: 1 }),
        belt({ slide: 1, hip: [0, 24.8, -0.6], cr: [6, 12, 0], gp: [-8.6, 3.4, 1.4], gr: [0, 2, 0], lp: [8.6, 3.4, 1.4], lr: [0, 2, 0] }),
        belt({ hip: [0, 24.2, -0.6], cr: [6, 14, 0], nr: [6, 10, 0], gp: [-8.2, 1.6, 1.2], gr: [0, -4, 0], lp: [8.2, 1.6, 1.2], lr: [0, -4, 0], wave: 0.2 }),
        twirl(60, 9),
        twirl(150, 11),
        twirl(240, 12.4),
        twirl(330, 11.6),
        level(0.3, { cr: [8, -2, 0], wave: 0.1 }),
      ],
    },
    rolle: { dirs: 5, poses: TUMBLE },
    treffer: { dirs: 8, poses: [pose(HIT_R, { spray: 0.5 }), between(HIT_R, low, 0.55), pose(HIT_L, { spray: 0.5 }), between(HIT_L, low, 0.55), pose(HIT_G, { spray: 0.5 }), between(HIT_G, low, 0.5)] },
    todK: { dirs: 5, poses: film(SALUTE, [0, 0.9, 1.8, 2.6, 3.4, 4.6, 5.8, 6.6, 7.3, 7.9, 8.4, 9, 9.5, 10]) },
    todR: { dirs: 5, poses: roof },
    todD: { dirs: 5, poses: film(SPUN, [0, 0.7, 1.4, 2.1, 2.9, 3.7, 4.4, 5, 5.7, 6.4]) },
    todX: { dirs: 5, poses: film(BLOWN, [0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 4.9, 5.4, 6.1, 6.8]) },
  };
}

export const GARDIST = new Figur('gd', { rennen: 1.6, gehen: 0.56, seit: 0.6, vor: 0.64 }, moves, dress);
