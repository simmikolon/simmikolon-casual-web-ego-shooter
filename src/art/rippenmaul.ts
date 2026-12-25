// Das Rippenmaul: ein Dämon der Arenen, gedrungen, bucklig, petrolblau, mit Armen bis fast zum Boden. Auf zehn Schritt
// erkennt man ihn an den Hörnern: die eines Büffels, eine Platte über der Stirn, von dort hinaus, hinab und wieder hinauf.
// Sein Gesicht ist eine Maske aus Knochen ohne Mund – der sitzt woanders: senkrecht in der Brust, und die Rippen sind die
// Zähne. Verschränkt halten sie ihn zu, dahinter glüht es schwefelgelb. Will er speien, bäumt er sich auf, und der ganze
// Brustkorb klappt auseinander (Pose.slide = wie weit). Eine Zottelmähne im Nacken und ein Schweif mit Knochenkeule
// schwingen nach. Ist die Hälfte seines Lebens weg, ist auch ein Horn ab (Pose.worn).
//
// Skelett und Posen: figur.ts; hier stehen Leib und Bewegungen. Er trägt keine Waffe: seine Hände sind immer frei.
import { emi, hex, Pix, ramp, type Col } from '../gfx/pix';
import {
  at, between, BLAST, BLOOD, bones, eight, Figur, film, kneeAxes, LIMP, loop, pose, RUN, SPIN, spray, TAU, WALK,
  type Build, type Key, type Move, type MoveName, type Part, type Pose,
} from './figur';
import { add, cross, mix, mul, noise, norm, Puppet, turn, type M3, type Spot, type V3 } from './puppe';

const HIDE = ramp('#04090f', '#081520', '#0f2633', '#183b49', '#235361', '#36707b', '#5b9a9d');
const BELLY = ramp('#0c1016', '#1b2630', '#33454a', '#54686a', '#7d918a', '#aebcab');
const BONE = ramp('#1f1610', '#43331f', '#75603c', '#a68f62', '#d3c092', '#f3e9c6');
const HORN = ramp('#17110d', '#33281d', '#5d4c34', '#8f7a54', '#c4ae7e', '#ecdfb4');
const MANE = ramp('#08040c', '#170b20', '#2c1638', '#462453', '#693a72');
const GUM = ramp('#16040a', '#360a12', '#64121a', '#962422', '#c84a34');
/** Glut im Leib, vom Rand zur Mitte */
const GLOW = [emi('#4a1006'), emi('#a8420a'), emi('#eea016'), emi('#ffe04a'), emi('#fffbd0')];
const EYE = emi('#ffd838');
const SMEAR: Col[] = [0x35505c, 0x6f98a0, 0xb8d4cf, 0xf6fff4];

/** Maßstab gegenüber dem Schützen: alle Orte einer Haltung wachsen mit – und mit v() auch die Maße des Leibs */
const K = 1.2;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
const BUILD: Build = { k: K, hip: [5.2, -1.8, 0], shoulder: [11.8, 16.2, 0.8], left: [0, 0, 0], right: [0, 0, 0], knee: 2.8, hand: 2.6, arm: 1.32 };

// ---------------------------------------------------------------- Haut und Knochen

/** Dicke Haut: grobe Schuppen, dunkler zu den Enden der Glieder hin (dusk = ab wo) */
const hide =
  (seed: number, dusk = 9) =>
  (s: Spot): void => {
    const n = noise(Math.floor(s.x * 0.55 + seed * 3), Math.floor(s.y * 0.5 + seed));
    if (n > 0.86) s.l += 0.13;
    else if (n < 0.2) s.l -= 0.15;
    // Falten quer über das Glied, dort, wo es sich beugt
    if (s.t > 0 && s.t < 1 && Math.abs(Math.sin(s.y * 0.62 + Math.atan2(s.nx, s.nz) * 1.3 + seed)) < 0.2 && s.nz > -0.2) s.l -= 0.13;
    if (s.t > dusk) s.l -= (s.t - dusk) * 0.42;
  };
/** Bauch: quer gefurcht */
const furrows = (s: Spot): void => {
  if (s.nz > 0.25 && Math.abs(s.nx) < 0.8) {
    s.ramp = BELLY;
    if (Math.floor(s.y * 0.62 + Math.abs(s.x) * 0.16 + 40) % 2) s.l -= 0.16;
  } else hide(1)(s);
};
const horn = (s: Spot): void => {
  if (Math.floor(s.y * 0.72 + 40) % 3 === 0) s.l -= 0.2;
};

/** Der Brustkorb: in der Mitte der Spalt, dahinter die Glut. g = wie weit er klafft */
const chest =
  (g: number, dead: number, wave: number) =>
  (s: Spot): Col | void => {
    const x = Math.abs(s.x) / K,
      y = s.y / K;
    const arch = 1 - ((y + 0.4) / 7.6) ** 2;
    if (s.nz > 0 && arch > 0) {
      // der Rand ist zerrissen, nicht rund: Zacken aus Zahnfleisch ragen hinein
      const half = (0.8 + 5 * Math.min(1.2, g)) * arch ** 0.7;
      const tooth = Math.min(1, g * 2) * 1.5 * Math.abs(((((s.y / K) * 0.42 + (s.x > 0 ? 0.5 : 0)) % 1) + 1) % 1 - 0.5) * 2;
      if (x < half - tooth) {
        if (dead > 0.5) return GUM[x < half * 0.5 ? 0 : 1];
        // zur Mitte hin heller, unten am hellsten, und es wabert; Fäden aus Fleisch spannen sich davor
        const d = (1 - x / half) * (0.5 + 0.5 * Math.min(1, g * 1.4)) * (0.75 - 0.045 * y) + 0.3 * (noise(Math.floor(s.x * 0.4), Math.floor(s.y * 0.45 + wave * 9)) - 0.45);
        if (g > 0.4 && Math.abs(Math.sin(s.x * 0.55 + Math.sin(s.y * 0.3) * 0.9)) < 0.14 && x > 1) return GUM[1];
        return GLOW[d > 0.78 ? 4 : d > 0.54 ? 3 : d > 0.32 ? 2 : d > 0.13 ? 1 : 0];
      }
      if (x < half + 1.3) {
        s.ramp = GUM;
        s.l += x < half ? 0.16 : 0;
        return;
      }
    }
    hide(2)(s);
  };

/** Die Maske: zwei schräge Augenhöhlen, zwei Schlitze als Nase, Risse – und kein Mund */
const mask =
  (dead: number, worn: number) =>
  (s: Spot): Col | void => {
    const x = Math.abs(s.x) / K,
      y = s.y / K;
    if (s.nz < 0.1) return;
    const ey = y - 0.5 - (x - 2.1) * 0.75;
    if (Math.abs(ey) < 1.3 && Math.abs(x - 2.1) < 1.5) return !dead && ey < 0.5 && ey > -0.75 && Math.abs(x - 2) < 0.7 ? EYE : BONE[0];
    // ein Grat zwischen den Augen, Wangen eingefallen
    if (x < 0.5 && y > -0.6) s.l += 0.14;
    if (x > 1.8 && y < -0.9) s.l -= 0.2;
    if (Math.abs(x - 0.75) < 0.42 && y < -1.2 && y > -2.9) return BONE[0];
    // ein Riss über das eine Auge
    if (worn && Math.abs(s.x / K + 1.4 - y * 0.35 + 0.5 * Math.sin(y * 3)) < 0.35) return GUM[1];
    if (y < -2.6) s.l -= 0.12;
  };

/** Hängt den Leib an das Skelett in dieser Haltung. */
function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = BLOOD;
  const B = bones(q, BUILD);
  const { H, hip, C, waist, N, neck } = B;
  const fw = turn(C, [0, 0, 1]);
  const gape = q.slide;
  const worn = q.worn;
  const low = (o: V3, y: number): V3 => (o[1] < y ? [o[0], y, o[2]] : o);

  // ================================================================ Beine: Zehengänger – unter dem Knie knickt es noch einmal nach hinten
  for (const { s, left, j, k, a, T, front: f } of B.legs) {
    const gr = left ? 10 : 20;
    const back = kneeAxes(j, k, a, f)[2];
    const hock = low(add(mix(k, a, 0.52), mul(back, -4.4 * K)), 3);
    p.limb(j, k, 5.1 * K, 3.3 * K, f, HIDE, { group: gr, tex: hide(3 + s, 0.3) });
    // eine Schwiele aus Horn auf dem Knie
    p.ball(kneeAxes(j, k, a, f), k, v(0, 0.2, 1.7), v(2.5, 2.7, 2.1), BELLY, { group: gr + 3 });
    p.limb(k, hock, 3.2 * K, 2 * K, f, HIDE, { group: gr, tex: hide(5 + s, 0.2) });
    p.limb(hock, a, 1.9 * K, 2.1 * K, f, HIDE, { group: gr, tex: (o) => void (o.l -= 0.16) });
    p.ball(T, a, v(0, -1.5, 1.4), v(3, 2.1, 3.6), HIDE, { group: gr, tex: (o) => void (o.l -= 0.12) });
    for (const x of [-2, 0, 2]) {
      const toe = at(T, a, v(x * 1.5, -2.3, 5.4 - Math.abs(x) * 0.4));
      p.limb(at(T, a, v(x, -1.8, 2.4)), low(toe, 1.7), 1.6 * K, 1.35 * K, turn(T, [0, 1, 0]), HIDE, { group: gr + 1 });
      p.limb(low(toe, 1.7), low(at(T, a, v(x * 1.8, -3.1, 8.6 - Math.abs(x) * 0.5)), 0.7), 1.1 * K, 0.4, turn(T, [0, 1, 0]), BONE, { group: gr + 2 });
    }
  }

  // ================================================================ Schweif
  {
    const side = turn(H, [1, 0, 0]),
      rear = turn(H, [0, 0, -1]);
    let o = at(H, hip, v(0, 0, -4));
    for (let i = 0; i < 7; i++) {
      const w = Math.sin(q.wave * TAU - i * 0.75);
      // (dem Toten liegt er am Boden, statt mit dem Becken in die Luft zu ragen)
      const way = q.off ? add(turn(H, [0, -1, 0]), [rear[0] * 0.7, -0.9, rear[2] * 0.7]) : add(rear, [0, -1.35 + i * 0.33, 0]);
      const d = norm(add(way, add(mul(side, 0.55 * w), mul(q.wind, 0.3))));
      const e = low(add(o, mul(d, 3.7 * K)), 1.8);
      p.limb(o, e, (2.7 - i * 0.24) * K, (2.46 - i * 0.24) * K, [0, 1, 0], HIDE, { group: 30, tex: (t) => void (t.l -= i * 0.03 + (Math.floor(t.y * 0.6 + 20) % 2 ? 0.1 : 0)) });
      o = e;
    }
    p.ball(H, o, [0, 0, 0], v(2.3, 2, 2.6), BONE, { group: 31 });
    for (const x of [-1, 1]) p.limb(o, low(add(o, turn(H, v(x * 3.2, 1.8, -2.4))), 0.8), 1.1 * K, 0.4, [0, 1, 0], BONE, { group: 31 });
  }

  // ================================================================ Rumpf: schmal in der Taille, darüber der Brustkorb und der Buckel
  p.ball(H, hip, v(0, 0, 0), v(6.6, 4.8, 5), HIDE, { group: 1, tex: hide(4) });
  p.ball(C, waist, v(0, 3.6, 0), v(6, 5.2, 4.8), HIDE, { group: 1, tex: furrows });
  p.ball(C, waist, v(0, 10.8, 0.4), v(9.8, 7.8, 7), HIDE, { group: 1, tex: chest(gape, q.off, q.wave) });
  p.ball(C, waist, v(0, 14.6, -3.2), v(9.4, 5.2, 5.4), HIDE, { group: 1, tex: hide(6) });
  // Wirbel, die durch die Haut stehen
  for (let i = 0; i < 4; i++) p.ball(C, waist, v(0, 3 + i * 3.4, -4.8 - Math.min(i, 2) * 1.7), v(1.2, 1.1, 1.2), BONE, { group: 5 });

  // ---- die Rippen: von der Flanke nach vorn. Zu greifen sie ineinander, offen stehen sie ab wie Finger
  const flare = Math.min(1.5, gape);
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) {
    const y = 15.6 - i * 3,
      wide = [0.86, 1, 1, 0.86][i];
    const from = at(C, waist, v(s * 8.6 * wide, y + 0.4, 2.2));
    const knee = at(C, waist, v(s * (6.4 + flare * 3) * wide, y + flare * (1.5 - i) * 0.9, 6.8 + flare * 2.8));
    const tip = at(C, waist, v(s * (0.3 + flare * 13.6) * wide, y - 1.3 + (s > 0 ? 0.6 : -0.6) + flare * (1.7 - i) * 2.4, 8.7 + flare * 2.4));
    p.limb(from, knee, 1.25 * K, 1.35 * K, fw, BONE, { group: 6 });
    p.limb(knee, tip, 1.3 * K, 0.55, fw, BONE, { group: 6, tex: (o) => void (o.t > 0.7 && gape > 0.2 && !q.off ? (o.l += 0.12) : 0) });
  }

  // ================================================================ Kopf: tief zwischen den Schultern, weit vorn
  p.limb(at(C, waist, v(0, 14.6, 1)), at(N, neck, v(0, 3.6, 3)), 4.6 * K, 3.9 * K, [0, 0, 1], HIDE, { group: 40, tex: hide(7) });
  p.ball(N, neck, v(0, 5, 4), v(4.6, 4.8, 5), HIDE, { group: 40, tex: hide(8) });
  p.ball(N, neck, v(0, 3.9, 6.4), v(3.9, 4.9, 4.2), BONE, { group: 41, tex: mask(q.off, worn), clip: (_x, _y, z) => z > -0.6 });
  // die Hornplatte über der Stirn, davon hinaus die Hörner
  p.ball(N, neck, v(0, 8.7, 4.8), v(5, 2, 3.4), HORN, { group: 42 });
  const CURL: V3[] = [v(3.4, 8.6, 4.4), v(8.4, 9, 3.2), v(12.6, 6.6, 3), v(15.4, 7, 5), v(16, 10.4, 6.6), v(14.4, 14, 6.8)];
  const THICK = [2.7, 2.5, 2.1, 1.65, 1.1, 0.35];
  for (const s of [1, -1]) {
    // (angeschlagen: das linke ist abgebrochen)
    const n = worn && s > 0 ? 1 : 5;
    for (let i = 0; i < n; i++) {
      const a = low(at(N, neck, [CURL[i][0] * s, CURL[i][1], CURL[i][2]]), 2),
        b = low(at(N, neck, [CURL[i + 1][0] * s, CURL[i + 1][1], CURL[i + 1][2]]), 1.4);
      p.limb(a, b, THICK[i] * K, THICK[i + 1] * K, [0, 1, 0], HORN, { group: 42, tex: i < 3 ? horn : undefined });
      if (i === n - 1 && n < 5) p.ball(N, b, v(s * 1.7, 0, 0), v(1.6, 2.2, 2.2), GUM, { group: 43 });
    }
  }

  // ---- die Mähne: Strähnen im Nacken und den Buckel hinab
  const strand = (M: M3, o: V3, c: V3, n: number, ph: number): void => {
    let a = at(M, o, c);
    const rear = turn(C, [0, 0.1, -1]),
      side = turn(C, [1, 0, 0]);
    for (let i = 0; i < n; i++) {
      const w = Math.sin(q.wave * TAU - i * 0.9 + ph);
      const d = norm(add(add(mul(rear, 0.75 - i * 0.12), [0, -0.5 - i * 0.22, 0]), add(mul(q.wind, 0.75), mul(side, 0.22 * w + c[0] * 0.05))));
      const b = low(add(a, mul(d, 3.1 * K)), 1.2);
      p.limb(a, b, (2.7 - i * 0.5) * K, (2.1 - i * 0.55) * K, side, MANE, { group: 45, tex: (t) => void (t.l += w > 0.25 ? 0.14 : Math.floor(t.x * 1.1 + 20) % 2 ? -0.08 : 0.05) });
      a = b;
    }
  };
  strand(N, neck, v(0, 9.4, 1.6), 3, 0);
  for (const s of [1, -1]) {
    strand(N, neck, v(s * 3.6, 7.6, 1), 3, s);
    strand(C, waist, v(s * 5, 18.6, 0.4), 3, 3 + s);
    strand(C, waist, v(s * 4, 18, -4), 4, 1 + s);
    // vorn fällt sie ihm zottelig über die Schultern
    let a = at(N, neck, v(s * 4.4, 6.4, 3.4));
    for (let i = 0; i < 3; i++) {
      const w = Math.sin(q.wave * TAU - i + s * 2);
      const b = low(add(a, mul(norm(add(add([0, -1, 0], mul(q.wind, 0.6)), turn(C, [s * (0.42 - i * 0.2) + 0.2 * w, 0, 0.35]))), 3 * K)), 1.2);
      p.limb(a, b, (2.1 - i * 0.45) * K, (1.65 - i * 0.5) * K, fw, MANE, { group: 46, tex: (t) => void (t.l += Math.floor(t.x * 1.1 + 20) % 2 ? -0.08 : 0.08) });
      a = b;
    }
  }
  strand(C, waist, v(0, 18.6, -4.4), 4, 2);

  // ================================================================ Arme
  for (const { s, left, sh, e, hand, M } of B.arms) {
    const gr = left ? 60 : 70;
    p.ball(C, sh, [0, 0, 0], v(4.6, 4.5, 4.7), HIDE, { group: gr, tex: hide(9 + s) });
    p.limb(sh, e, 4.1 * K, 2.9 * K, fw, HIDE, { group: gr, tex: hide(11 + s) });
    p.limb(e, hand, 3.2 * K, 2.2 * K, fw, HIDE, { group: gr, tex: hide(13 + s, 0.25) });
    p.ball(M, hand, v(0, 0.4, 0), v(2.8, 2.6, 2.1), HIDE, { group: gr, tex: (o) => void (o.l -= 0.28) });
    // drei Finger und ein Daumen, jeder mit einer langen Kralle
    for (const [x, l] of [[-1.9, 0.92], [0, 1], [1.9, 0.92], [3 * s, 0.6]]) {
      const thumb = l < 0.8;
      const a = at(M, hand, v(x * 0.8, thumb ? 0 : 1.6, 0.4)),
        b = low(at(M, hand, v(x * 1.35, (thumb ? 2 : 4.8) * l, thumb ? 2.2 : 1.1)), 1.4),
        c = low(at(M, hand, v(x * 1.45, (thumb ? 5 : 9.6) * l, thumb ? 4 : 3.6)), 0.7);
      p.limb(a, b, 1.2 * K, 1.05 * K, fw, HIDE, { group: gr + 1, tex: (o) => void (o.l -= 0.2) });
      p.limb(b, c, 1.05 * K, 0.4, fw, BONE, { group: gr + 2 });
    }
  }
  if (q.trail) {
    // der Schweif der Krallen, so breit wie die Pranke (shells = 1: die Linke schlägt)
    const arm = q.shells ? 0 : 1;
    const claws = Array.from({ length: 11 }, (_, i) => {
      const o = bones(between(q.trail!, q, i / 10), BUILD).arms[arm];
      return at(o.M, o.hand, v(0, 6.5, 2));
    });
    // quer zur Bahn und zum Blick: so sieht man ihn von vorn als Band und nicht als Strich
    const wide = mul(norm(cross(add(claws[10], mul(claws[0], -1)), fw)), 4.6 * K);
    for (const c of claws) p.smear.push([add(c, wide), add(c, mul(wide, -1))]);
    p.smearCols = SMEAR;
  }

  // ================================================================ Was er speit, und was ihn trifft
  p.muzzle = at(C, waist, v(0, 10.4, 9));
  if (q.fire) p.flame = { at: p.muzzle, dir: fw, size: 12 + q.fire * 1.5, shape: q.fire - 1 };
  const hit = at(C, waist, v(-5, 12.6, 5.8));
  if (q.hurt > 0) {
    p.wounds.push({ at: hit, r: q.hurt });
    if (q.hurt > 3) p.wounds.push({ at: at(C, waist, v(4, 4, 4.6)), r: q.hurt * 0.7 }, { at: at(C, waist, v(-2, 12, -7.6)), r: q.hurt * 0.6 });
  }
  if (worn) p.wounds.push({ at: at(C, waist, v(8.6, 13.6, 4)), r: 3.6 }, { at: at(C, waist, v(-4.4, 4.4, 4)), r: 3.2 }, { at: at(C, waist, v(3.4, 15, -8)), r: 3.6 });
  if (q.spray > 0) spray(p, C, hit, q.spray, 20);
  return p;
}

// ---------------------------------------------------------------- Bewegungen

/** Geduckt, die Arme hängen vor ihm: so lauert er – und darauf beruht alles andere */
const crouch = (...o: Part[]): Pose =>
  pose(
    {
      hip: [0, 23.6, -3],
      hr: [0, 14, 0],
      cr: [0, 22, 0],
      nr: [0, -30, 0],
      fl: [7, 4, 4.4],
      fr: [-7, 4, -4],
      tl: [18, 0, 0],
      tr: [-20, 0, 0],
      kl: [0.5, 0, 1],
      kr: [-0.5, 0, 1],
      al: 0,
      ar: 0,
      gm: 2,
      gp: [0, 20, 0],
      hl: [16.5, 17, 11],
      hd: [-16.5, 17, 11],
      el: [1, 0.1, -0.8],
      er: [-1, 0.1, -0.8],
      wind: [0, 0, -0.15],
    },
    ...o,
  );

/** Wache: 0–3 er atmet, die Glut dahinter mit; 4 er wittert, 5 die Rippen spreizen sich, und er schließt sie wieder */
const guard = (f: number): Pose => {
  const b = [0, 0.55, 1, 0.5, 0.2, 0.4][f];
  const o: Part = { hip: [0.6, 23.8 + b * 0.4, -3], cr: [2, 22 - b * 3, -2], nr: [0, -28 - b * 2, 0], hl: [16.5, 16.6 + b * 0.8, 9], hd: [-16.5, 16.6 + b * 0.8, 9], slide: b * 0.07, wave: b * 0.25, wind: [0.1 * b, 0, -0.1] };
  if (f === 4) return crouch(o, { nr: [38, -46, 10], cr: [10, 14, -2] });
  if (f === 5) return crouch(o, { nr: [-14, -12, -6], cr: [-4, 8, 0], hl: [20, 22, 6], hd: [-20, 22, 6], slide: 0.55 });
  return crouch(o);
};

/** Im Lauf wirft er die langen Arme weit vor und zurück */
const lope = (ph: number): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.cos(ph * TAU);
  return crouch({
    hip: [0.9 * w, 23.2 - 2.1 * c, -2],
    hr: [-13 * s, 22, 4 * w],
    cr: [24 * s, 20 - 4 * c, -4 * w],
    nr: [-11 * s, -36 + 3 * c, 0],
    fl: [4.6, L[1], L[0] * 1.08],
    fr: [-4.6, R[1], R[0] * 1.08],
    tl: [8, L[2], 0],
    tr: [-8, R[2], 0],
    hl: [15.5, 19 + 7 * Math.max(0, -s) + 2 * Math.max(0, s), 9 - 17 * s],
    hd: [-15.5, 19 + 7 * Math.max(0, s) + 2 * Math.max(0, -s), 9 + 17 * s],
    slide: 0.1 + 0.08 * c,
    wind: [0.1 * s, 0.45, -1.5],
    wave: ph * 2,
  });
};

const prowl = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.05) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  return crouch({
    hip: [1.4 * w, 23.4 - 1 * c, -2.6],
    hr: [-9 * s, 14, 5 * w],
    cr: [14 * s, 22 - c, -8 * w],
    nr: [-6 * s, -31, 4 * w],
    fl: [5.6, L[1], L[0]],
    fr: [-5.6, R[1], R[0]],
    tl: [12, L[2], 0],
    tr: [-12, R[2], 0],
    hl: [16, 15.6 + 1.5 * Math.max(0, -s), 8 - 9 * s],
    hd: [-16, 15.6 + 1.5 * Math.max(0, s), 8 + 9 * s],
    wind: [0.1 * s, 0, -0.35],
    wave: ph,
  });
};

/** Er umkreist einen: seitwärts nach seiner Linken, die Krallen bereit */
const side = (ph: number): Pose => {
  const foot = (q: number): [number, number] => {
    q -= Math.floor(q);
    if (q < 0.42) return [5.2 - (10.4 * q) / 0.42, 0];
    const t = (q - 0.42) / 0.58;
    return [-5.2 + 10.4 * (t * t * (3 - 2 * t)), 4.6 * Math.sin(t * Math.PI)];
  };
  const L = foot(ph),
    R = foot(ph + 0.5);
  const s = Math.sin(ph * TAU),
    c = Math.cos(ph * 2 * TAU);
  return crouch({ hip: [0.6 * s, 22.8 + 1.1 * c, -3], hr: [4 * s, 15, 3 * s], cr: [-5 * s, 22 - c, -4 * s], fl: [6.4 + L[0], 4 + L[1], 4], fr: [-6.4 + R[0], 4 + R[1], -3], tl: [14, L[1] * 5, 0], tr: [-16, R[1] * 5, 0], hl: [17.5, 21 + 1.6 * c, 11 + 2 * s], hd: [-17.5, 21 - 1.6 * c, 11 - 2 * s], slide: 0.12, wind: [-0.5, 0, -0.2], wave: ph });
};
const advance = (ph: number): Pose => pose(prowl(ph), { hl: [17.5, 21, 11 - 3 * Math.sin(ph * TAU)], hd: [-17.5, 21, 11 + 3 * Math.sin(ph * TAU)], slide: 0.12 });

// ---- Speien: er bäumt sich auf, reißt die Arme zur Seite, die Brust klappt auf – dann wirft er sich nach vorn
const YAWN = crouch({ hip: [0, 25.4, -4.4], hr: [0, -2, 0], cr: [0, -12, 0], nr: [0, -12, 0], fl: [7.4, 4, 5.6], fr: [-7.4, 4, -4], hl: [25, 37, -2], hd: [-25, 37, -2], el: [0.6, -1, -0.4], er: [-0.6, -1, -0.4], slide: 1, wind: [0, 0.2, 0.3], wave: 0.3 });
const BELCH = crouch({ hip: [0, 22, 1.6], hr: [0, 12, 0], cr: [0, 12, 0], nr: [0, -34, 0], fl: [7.4, 4, 9], fr: [-7.4, 4.6, -7], tr: [-24, 16, 0], hl: [22, 24, -12], hd: [-22, 24, -12], el: [0.8, 0.2, -1], er: [-0.8, 0.2, -1], slide: 1.15, wind: [0, 0.7, -1.2], wave: 0.7 });
/** Verschluckt: es geht nach innen los. Er krümmt sich, die Krallen in der eigenen Brust */
const CHOKE = crouch({ hip: [0, 21, -5], hr: [0, 20, 0], cr: [0, 30, 0], nr: [0, 6, 0], hl: [5, 23, 13], hd: [-5, 23, 13], el: [1, 0.2, 0.1], er: [-1, 0.2, 0.1], slide: 0.4, hurt: 2.6, wind: [0, 0.3, 0.2], wave: 0.2 });

// ---- Hieb von oben mit der Rechten, Hieb quer mit der Linken
const RAISED = crouch({ hip: [-0.6, 25.4, -4], hr: [-20, 0, 0], cr: [-24, -4, 6], nr: [36, -16, 0], fl: [7, 5.4, 9], tl: [8, -14, 0], hd: [-25, 62, 4], hl: [17, 22, 12], er: [-1, 0.2, -0.4], slide: 0.25, wind: [0, 0.2, 0.4], wave: 0.2 });
const CHOP = crouch({ hip: [0, 23.6, 0.6], hr: [-4, 12, 0], cr: [0, 14, 0], nr: [6, -28, 0], fl: [7, 4, 11], hd: [-15, 42, 23], hl: [18, 22, 4], er: [-1, 0.2, 0.2], slide: 0.25, wind: [0, 0.7, -0.8], wave: 0.5 });
const STRUCK = crouch({ hip: [1, 20.6, 4], hr: [10, 22, 0], cr: [18, 28, -4], nr: [-22, -38, 0], fl: [7, 4, 14], fr: [-6.4, 5.6, -9], tr: [-18, 34, 0], hd: [4, 13, 27], hl: [18, 21, -8], er: [-1, 0.1, 0.1], slide: 0.2, wind: [0, 1, -1], wave: 0.8 });
const COILED = crouch({ hip: [1, 23.6, -4], hr: [28, 10, 0], cr: [36, 10, -4], nr: [-58, -18, 0], fl: [7, 4, 2], fr: [-7, 5, 8], tr: [-6, -10, 0], hl: [22, 38, -16], hd: [-13, 21, 14], el: [1, 0.2, -0.6], slide: 0.25, wind: [-0.5, 0.1, 0.3], wave: 0.2 });
const MID = crouch({ hip: [0, 22.4, 1], hr: [2, 15, 0], cr: [2, 16, 0], nr: [-4, -26, 0], fl: [7, 4, -4], fr: [-7, 4, 11], hl: [19, 31, 24], hd: [-17, 21, 4], el: [1, 0.1, 0.1], slide: 0.25, wind: [0.9, 0.3, -0.4], wave: 0.5 });
const ACROSS = crouch({ hip: [-1.4, 21.6, 3], hr: [-24, 18, 0], cr: [-32, 20, 5], nr: [46, -30, 0], fl: [6.4, 5.4, -8], tl: [10, 30, 0], fr: [-7, 4, 12], hl: [-9, 23, 24], hd: [-18, 22, -9], el: [1, 0.2, 0.6], slide: 0.2, wind: [1.2, 0.3, 0], wave: 0.8 });

// ---- Treffer: rechte Schulter, linke Schulter, Bauch
const RIGHT = crouch({ hip: [0.6, 24.6, -6], hr: [-24, -2, 6], cr: [-26, -2, 8], nr: [22, 0, 16], hl: [18, 30, 12], hd: [-19, 27, -10], hurt: 3, slide: 0.35, wind: [0.2, 0.5, 0.9], wave: 0.2 });
const LEFT = crouch({ hip: [-0.8, 24.6, -5.8], hr: [22, -2, -6], cr: [28, -3, -9], nr: [-22, -2, -16], hl: [19, 27, -10], hd: [-18, 30, 12], hurt: 3, slide: 0.35, wind: [-0.4, 0.5, 0.8], wave: 0.6 });
const GUT = crouch({ hip: [0, 21.6, -7], hr: [0, 20, 0], cr: [0, 32, 0], nr: [0, 0, 0], hl: [9, 21, 11], hd: [-9, 21, 11], hurt: 3.2, slide: 0.2, wind: [0, 0.9, 0.5], wave: 0.4 });

// ---------------------------------------------------------------- Sterben (der Buckel ist dick: liegend braucht das Becken mehr Höhe)
const DEAD: Part = { ...LIMP, el: [1, 0, -0.4], er: [-1, 0, -0.4] };
/** Rücklings: zwei Schritte zurück, die Arme rudern, dann schlägt er hin, und die Rippen klaffen */
const BACK: Key[] = [
  [0, pose(RIGHT, { spray: 0.5, hurt: 3.4 })],
  [1.3, pose({ hip: [0, 24, -10], hr: [-8, -22, 5], cr: [-6, -18, 4], nr: [0, 14, 8], fl: [7, 9, -1], fr: [-6.4, 4, -13], tl: [12, -24, 0], tr: [-22, 8, 0], ...DEAD, off: 0, hl: [22, 47, 2], hd: [-23, 42, -8], hurt: 4.4, spray: 1, slide: 0.6, wind: [0.2, 0.8, 1.2], wave: 0.1 })],
  [2.8, pose({ hip: [0, 15, -17], hr: [-8, -58, 3], cr: [0, -12, 0], nr: [0, 14, 8], fl: [7, 12, -2], fr: [-6.6, 5, -6], tl: [14, -58, 0], tr: [-20, -30, 0], ...DEAD, hl: [24, 40, -20], hd: [-24, 34, -26], hurt: 5, spray: 1.3, slide: 0.9, wind: [0.1, 1.4, 0.6], wave: 0.5 })],
  [4, pose({ hip: [0, 7.4, -19], hr: [-8, -84, 0], cr: [0, 2, 0], nr: [0, 14, 0], fl: [8, 18, 1], fr: [-7.4, 13, 2], tl: [14, -80, 0], tr: [-20, -74, 0], ...DEAD, hl: [25, 13, -30], hd: [-25, 10, -33], hurt: 6, slide: 1.2, wind: [0, 1.2, -0.4], wave: 0.8 })],
  [5, pose({ hip: [0, 8.4, -19], hr: [-8, -80, 0], cr: [0, 4, 0], nr: [0, 18, 0], fl: [9, 7, 4], fr: [-8.6, 6, 1], tl: [22, -76, 0], tr: [-26, -72, 0], ...DEAD, hl: [26, 7, -27], hd: [-25, 6, -36], hurt: 6.4, slide: 0.8, wind: [0.4, 0.3, -0.4], wave: 0.9 })],
  [6.6, pose({ hip: [0, 7, -19], hr: [-8, -84, 0], cr: [0, 0, 0], nr: [22, 6, 0], fl: [11, 3.4, 4], fr: [-8.6, 4, -5], tl: [40, -82, 0], tr: [-40, -50, 0], kl: [0.8, 0, 0.6], kr: [-0.6, 0, 1], ...DEAD, hl: [26, 2.4, -24], hd: [-19, 2.4, -44], hurt: 7.4, slide: 0.62, wind: [0.8, -0.2, -0.5], wave: 0.9 })],
];
/** In die Knie: die Krallen graben sich ein, er stemmt sich noch einmal hoch – und kippt nach vorn */
const KNEES: Key[] = [
  [0, pose(GUT, { spray: 0.6, hurt: 3.4 })],
  [1.8, pose({ hip: [0, 15.6, -4], hr: [0, 14, -3], cr: [0, 30, 4], nr: [0, 4, 6], fl: [6.8, 3, -13], fr: [-7, 3, -14], tl: [8, 86, 0], tr: [-10, 86, 0], kl: [0.4, -0.5, 1], kr: [-0.4, -0.5, 1], ...DEAD, off: 0, hl: [15, 5, 17], hd: [-15, 6, 15], hurt: 4.6, spray: 1, slide: 0.3, wind: [0, 0.3, 0], wave: 0.3 })],
  [4.4, pose({ hip: [0, 16.4, -4], hr: [0, 0, 2], cr: [0, 4, -4], nr: [0, -34, -8], fl: [6.8, 3, -13], fr: [-7, 3, -14], tl: [8, 86, 0], tr: [-10, 86, 0], kl: [0.4, -0.5, 1], kr: [-0.4, -0.5, 1], ...DEAD, off: 0, hl: [20, 14, 8], hd: [-20, 13, 8], hurt: 5.4, slide: 0.85, wind: [0, 0.2, 0.3], wave: 0.6 })],
  [5.8, pose({ hip: [0, 15.4, -2], hr: [0, 32, 2], cr: [0, 18, 3], nr: [0, 6, 0], fl: [6.8, 3, -14], fr: [-7, 3, -15], tl: [8, 94, 0], tr: [-10, 94, 0], kl: [0.4, -0.5, 1], kr: [-0.4, -0.5, 1], ...DEAD, hl: [19, 12, 14], hd: [-19, 12, 12], hurt: 5.8, slide: 0.5, wind: [0, 0.7, -0.4], wave: 0.7 })],
  [7, pose({ hip: [0, 10.6, 0], hr: [0, 76, 0], cr: [0, 6, 0], nr: [14, -30, 0], fl: [7, 4, -20], fr: [-7.4, 4, -21], tl: [8, 118, 0], tr: [-10, 118, 0], ...DEAD, hl: [23, 4, 24], hd: [-22, 4, 30], hurt: 6.4, slide: 0.1, wind: [0.2, 0.6, -0.8], wave: 0.8 })],
  [8.4, pose({ hip: [0, 9, 0], hr: [0, 80, 0], cr: [0, 4, 0], nr: [30, -34, 0], fl: [8, 3.4, -23], fr: [-9.4, 3.4, -20], tl: [22, 126, 0], tr: [-38, 122, 0], kl: [0.5, 0, 0.8], kr: [-0.9, 0, 0.6], ...DEAD, hl: [23, 2.4, 17], hd: [-15, 2.4, 41], hurt: 7, slide: 0.05, wind: [0.8, -0.3, 0.3], wave: 0.9 })],
];
/** Mit offenem Maul erwischt: was er speien wollte, geht in ihm hoch und reißt ihm die Brust auf */
const BURST: Key[] = [
  [0, pose(YAWN, { fire: 2, hurt: 4, spray: 0.7, slide: 1.35 })],
  [1, pose(YAWN, { hip: [0, 26.4, -8], hr: [0, -18, 4], cr: [0, -26, 4], nr: [0, 22, 0], fl: [7.4, 7, 2], ...DEAD, fire: 3, hl: [27, 44, -10], hd: [-27, 42, -12], hurt: 6, spray: 1.4, slide: 1.5, wind: [0, 0.6, 1.4], wave: 0.2 })],
  [2.4, pose({ hip: [0, 21, -9], hr: [0, 2, -5], cr: [0, 4, -6], nr: [0, 26, -8], fl: [7, 4, -2], fr: [-7, 4, -12], ...DEAD, hl: [21, 22, 2], hd: [-20, 20, 0], hurt: 7, spray: 1.1, slide: 1.4, wind: [0, 0.5, 0.2], wave: 0.5 })],
  [3.8, pose({ hip: [0, 15.6, -9], hr: [0, 0, 4], cr: [0, 12, 6], nr: [0, 30, 10], fl: [6.8, 3, -18], fr: [-7, 3, -19], tl: [8, 86, 0], tr: [-10, 86, 0], kl: [0.4, -0.5, 1], kr: [-0.4, -0.5, 1], ...DEAD, hl: [18, 9, -2], hd: [-18, 8, -4], hurt: 7.4, slide: 1.25, wind: [0, 0, 0], wave: 0.6 })],
  [6.4, pose({ hip: [0, 15.4, -9], hr: [0, -4, 6], cr: [0, 8, 9], nr: [0, 32, 14], fl: [6.8, 3, -18], fr: [-7, 3, -19], tl: [8, 86, 0], tr: [-10, 86, 0], kl: [0.4, -0.5, 1], kr: [-0.4, -0.5, 1], ...DEAD, hl: [17, 8, -3], hd: [-19, 7, -5], hurt: 7.4, slide: 1.2, wind: [0, 0, 0], wave: 0.7 })],
  [7.6, pose({ hip: [0, 11, -13], hr: [-4, -46, 4], cr: [0, -8, 6], nr: [0, 6, 8], fl: [8, 4, -8], fr: [-8, 3, -14], tl: [10, -10, 0], tr: [-14, 60, 0], ...DEAD, hl: [24, 26, -22], hd: [-24, 22, -26], hurt: 7.4, slide: 1.3, wind: [0, 0.9, 0], wave: 0.8 })],
  [8.4, pose({ hip: [0, 7.4, -17], hr: [-6, -84, 0], cr: [0, 2, 0], nr: [0, 14, 0], fl: [10, 9, 0], fr: [-9, 6, -4], tl: [20, -76, 0], tr: [-26, -60, 0], ...DEAD, hl: [26, 8, -30], hd: [-26, 6, -34], hurt: 7.6, slide: 1.4, wind: [0.4, 0.3, -0.4], wave: 0.9 })],
  [9.2, pose({ hip: [0, 7, -17], hr: [-6, -84, 0], cr: [0, 0, 0], nr: [-24, 6, 0], fl: [12, 3.4, 2], fr: [-9, 4, -7], tl: [42, -82, 0], tr: [-40, -50, 0], kl: [0.8, 0, 0.6], kr: [-0.6, 0, 1], ...DEAD, hl: [27, 2.4, -22], hd: [-22, 2.4, -40], hurt: 7.8, slide: 1.25, wind: [-0.8, -0.2, -0.5], wave: 0.9 })],
];
/** Was sich alle teilen – nur höher gelegen, wo er schon am Boden ist */
const lift = (keys: Key[], gape: number): Key[] => keys.map(([t, q]) => [t, pose(q, { hip: [q.hip[0], Math.max(q.hip[1], 8.4), q.hip[2]], slide: gape, el: [1, 0, -0.4], er: [-1, 0, -0.4] })]);
const SPUN: Key[] = [[0, pose(RIGHT, { spray: 0.6, hurt: 3.4 })], ...lift(SPIN, 0.3)];

function moves(): Partial<Record<MoveName, Move>> {
  const ready = (f: number): Pose => crouch({ hip: [0, 22.6 + 0.5 * f, -3], hl: [18, 21 + f, 11], hd: [-18, 21 + f, 11], cr: [0, 22 - 2 * f, 0], slide: 0.1 + 0.08 * f, wave: f * 0.25 });
  const still = ready(0);
  const L: Part = { shells: 1 };
  return {
    wache: { dirs: 8, poses: [0, 1, 2, 3, 4, 5].map(guard) },
    gehen: { dirs: 8, poses: eight(prowl) },
    rennen: { dirs: 8, poses: eight(lope) },
    seit: { dirs: 3, poses: eight(side) },
    vor: { dirs: 3, poses: eight(advance) },
    bereit: { dirs: 3, poses: [still, ready(1)] },
    zielen: { dirs: 3, poses: [between(still, YAWN, 0.35), between(still, YAWN, 0.75), YAWN, pose(YAWN, { hip: [0, 25.8, -4.8], cr: [0, -15, 0], hl: [25.4, 39, -3], hd: [-25.4, 39, -3], slide: 1.14, wave: 0.42 })] },
    feuer: { dirs: 3, poses: [pose(BELCH, { fire: 1 }), pose(BELCH, { hip: [0, 22.2, 0.8], fire: 2 }), pose(BELCH, { cr: [0, 9, 0], fire: 3 }), pose(BELCH, { slide: 0.95, cr: [0, 14, 0] }), between(BELCH, still, 0.6)] },
    wuergen: {
      dirs: 3,
      poses: [
        pose(YAWN, { hip: [0, 24, -7], cr: [0, -18, 6], nr: [0, 16, 8], fire: 2, hurt: 3, spray: 0.8, slide: 1.2 }),
        CHOKE,
        pose(CHOKE, { cr: [6, 36, 5], nr: [-6, 14, 8], hip: [0.8, 20.4, -5], slide: 0.15, wave: 0.5 }),
        pose(CHOKE, { cr: [-6, 27, -5], nr: [6, 0, -8], hip: [-0.8, 21.2, -5], slide: 0.55, wave: 0.8 }),
      ],
    },
    hoch: { dirs: 3, poses: [between(still, RAISED, 0.6), RAISED, pose(RAISED, { cr: [-28, -7, 7], hd: [-24.5, 63, 0], slide: 0.35, wave: 0.35 })] },
    hieb: { dirs: 3, poses: [pose(CHOP, { trail: RAISED }), pose(STRUCK, { trail: CHOP }), pose(STRUCK, { hip: [1, 20.2, 4.4], wave: 0.95 }), between(STRUCK, still, 0.45), between(STRUCK, still, 0.8)] },
    quer: { dirs: 3, poses: [between(still, COILED, 0.6), COILED, pose(COILED, { cr: [42, 9, -5], hr: [31, 10, 0], hl: [21, 39, -19], slide: 0.35, wave: 0.35 })] },
    schwung: { dirs: 3, poses: [pose(MID, L, { trail: COILED }), pose(ACROSS, L, { trail: MID }), pose(ACROSS, { cr: [-37, 20, 6], hl: [-12, 21, 20], wave: 0.95 }), between(ACROSS, still, 0.45), between(ACROSS, still, 0.8)] },
    treffer: { dirs: 8, poses: [pose(RIGHT, { spray: 0.6 }), between(RIGHT, still, 0.55), pose(LEFT, { spray: 0.6 }), between(LEFT, still, 0.55), pose(GUT, { spray: 0.6 }), between(GUT, still, 0.5)] },
    todR: { dirs: 5, poses: film(BACK, [0, 0.7, 1.3, 2.1, 2.8, 3.4, 4, 5, 5.8, 6.6]) },
    todK: { dirs: 5, poses: film(KNEES, [0, 0.9, 1.8, 2.6, 3.5, 4.4, 5.1, 5.8, 6.4, 7, 7.7, 8.4]) },
    todD: { dirs: 5, poses: film(SPUN, [0, 0.7, 1.4, 2.1, 2.9, 3.7, 4.4, 5, 5.7, 6.4]) },
    todX: { dirs: 5, poses: film(lift(BLAST, 0.7), [0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 4.9, 5.4, 6.1, 6.8]) },
    todM: { dirs: 5, poses: film(BURST, [0, 0.5, 1, 1.7, 2.4, 3.1, 3.8, 5.1, 6.4, 7, 7.6, 8, 8.4, 9.2]) },
  };
}

export const RIPPENMAUL = new Figur('rm', { rennen: 1.94, gehen: 0.6, seit: 0.93, vor: 0.6 }, moves, dress);

// ---------------------------------------------------------------- Schlacke

/** Was es speit: ein Klumpen, außen schon verkrustet, innen noch flüssig; er dreht sich, Tropfen reißen ab */
function slag(turned: boolean): Pix {
  const p = new Pix(14, 14);
  p.disc(7, 7, 4.9, 4.5, GLOW[0]);
  p.disc(7, 7, 4.1, 3.7, GLOW[1]);
  p.disc(turned ? 7.4 : 6.6, 6.7, 3, 2.7, GLOW[2]);
  p.disc(turned ? 7.6 : 6.4, 6.4, 1.8, 1.6, GLOW[3]);
  // Schollen aus Kruste treiben auf der Glut
  const crust = turned
    ? [[3, 4, 2, 3], [4, 8, 2, 2], [8, 9, 3, 2], [6, 3, 3, 1], [10, 5, 1, 3]]
    : [[9, 3, 2, 3], [8, 9, 3, 2], [2, 6, 2, 3], [5, 2, 3, 1], [5, 10, 2, 1]];
  for (const [x, y, w, h] of crust) p.rect(x, y, w, h, hex('#3a1408'));
  for (const [x, y] of turned ? [[1, 3], [12, 11], [2, 11], [11, 2]] : [[12, 3], [1, 10], [10, 12], [3, 1]]) p.set(x, y, GLOW[2]);
  p.outline(hex('#120604'));
  return p;
}

export const slagSprites = (): Record<string, Pix> => ({ slag0: slag(false), slag1: slag(true) });
