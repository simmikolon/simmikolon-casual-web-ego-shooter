// Das Gerippe: ein Skelett mit einem Maschinengewehr, sonst nichts. Keine Rüstung, kein Helm, kein Tuch – was an ihm auffällt, sind Knochen,
// was davon noch nicht abgefault ist, und die Waffe. Fleisch hängt nur noch an Rumpf und Beinen: ein Lappen über den linken Rippen, ein paar
// Sehnen vom Brustkorb zum Becken, der linke Oberschenkel, die rechte Wade. Der Schädel ist blank, und darin brennen zwei rote Augen.
//
// Das Maschinengewehr ist fast so lang wie seine Beine: ein Mantel mit Löchern um den Lauf, ein Kolben aus Holz, und aus der linken Seite hängt
// der Gurt, Patrone an Patrone. Der schwingt bei jedem Schritt mit und ist, was man von ihm als Erstes erkennt.
//
// Er ist aus Stücken gebaut wie der Wiedergänger (Piece, Place): Wie er steht, sagt das Skelett (figur.ts), wie er liegt, sagt HEAP, dazwischen
// liegt ein Sturz. Was in der Pose frei wird, heißt hier: lp = [so weit steht der Kiefer offen (0..1), so hell brennen die Augen (0 = aus,
// 1 = wie immer, 2 = gleich schießt er), so weit klafft der Brustkorb]. slide = so weit hat er den Spannhebel zurückgezogen – oder, wo er
// zerfällt (solo ≥ 3), wie weit. stowed = 1: der Schädel ist ab und liegt bei lp, gedreht um lr; 2: es hat ihn zerschlagen. worn = 1:
// angeschlagen – das Fleisch ist fast ganz herunter, zwei Rippen fehlen, im Schädel ist ein Loch. solo = 3: er zerfällt, 5: es sprengt ihn.
import { emi, ramp, type Col } from '../gfx/pix';
import {
  armAxes, at, bones, eight, Figur, film, LIMP, loop, pose, RUN, SPIN, spray, TAU, toss, WALK, between,
  type Bones, type Build, type Key, type Move, type MoveName, type Part, type Pose,
} from './figur';
import { add, along, len, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type V3 } from './puppe';
import { low } from './tuch';
import { spin, swing, type Place } from './wiedergaenger';

const BONE = ramp('#14110e', '#2d271e', '#544936', '#82755a', '#ada081', '#d3c9a8');
const MEAT = ramp('#130406', '#2a070b', '#4a0e13', '#6e181a', '#922a24', '#b54a38');
const GUN = ramp('#08090c', '#14181e', '#222830', '#343c46', '#4b5560', '#6b7680', '#9ca7ae');
const WOOD = ramp('#130a06', '#29160d', '#462817', '#6a4025', '#8f5d37');
const BRASS: Col[] = ramp('#2f1c08', '#6b4614', '#a87626', '#dcab45', '#f8df90');
/** in den Höhlen, zwischen den Rippen */
const VOID: Col = 0x070405;
/** Einschüsse in Knochen: ein Loch mit dunklem Rand */
const HOLE: Col[] = ramp('#050303', '#0e0606', '#1f0c0c', '#371513');
/** die Augen, vom Rand zum Kern */
const EYE: Col[] = [emi('#7c0604'), emi('#cf1409'), emi('#ff2410'), emi('#ff4a22'), emi('#ff9a54')];

const K = 1.1;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
/** der Schädel ist eine Spur zu groß: man soll ihn lesen können */
const S = K * 1.28;
const h = (x: number, y: number, z: number): V3 => [x * S, y * S, z * S];
const BUILD: Build = { k: K, hip: [4, -1.4, 0], shoulder: [8.2, 16.6, -0.4], left: [0.6, -0.8, 11.8], right: [-0.2, -2.8, -1.4], knee: 2, hand: 1.8, arm: 1.08 };

// ---------------------------------------------------------------- Stücke

type Piece = 'hip' | 'chest' | 'head' | 'jaw' | 'armL' | 'foreL' | 'armR' | 'foreR' | 'legL' | 'shinL' | 'legR' | 'shinR' | 'gun';
const PIECES: Piece[] = ['hip', 'chest', 'head', 'jaw', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'legR', 'shinR', 'gun'];
/** Länge der Knochen, wenn sie für sich liegen */
const THIGH = 12.9 * K,
  SHIN = 12.6 * K,
  ARM = 10.8 * K;
/** Wo die Mitte eines Stücks liegt, von seinem Ursprung aus: darum dreht es sich im Fallen */
const CENTER: Record<Piece, V3> = {
  hip: [0, 0, 0], chest: v(0, 11, 0), head: h(0, 6, 0), jaw: h(0, -1.8, 2.2),
  armL: [0, ARM / 2, 0], foreL: [0, ARM / 2, 0], armR: [0, ARM / 2, 0], foreR: [0, ARM / 2, 0],
  legL: [0, THIGH / 2, 0], shinL: [0, SHIN / 2, 0], legR: [0, THIGH / 2, 0], shinR: [0, SHIN / 2, 0],
  gun: [0, 1, 8],
};
/** So dick ist es: so hoch bleibt seine Mitte über dem Boden */
const THICK: Record<Piece, number> = { hip: 2.6, chest: 4.8, head: 4.4, jaw: 1, armL: 1.3, foreL: 1.3, armR: 1.3, foreR: 1.3, legL: 1.7, shinL: 1.4, legR: 1.6, shinR: 1.8, gun: 1.9 };

/** ein Knochen, der dorthin zeigt */
const lie = (c: V3, dir: V3, front: V3 = [0, 1, 0.1]): [V3, M3] => [v(...c), along([0, 0, 0], dir, front)];
/** Der Haufen, in den er zerfällt: Der Brustkorb liegt auf dem Rücken, die Knochen kreuz und quer, der Schädel ist nach vorn gerollt und sieht einen an. Die Waffe liegt daneben. */
const HEAP: Record<Piece, [V3, M3]> = {
  hip: [v(-6, 3, -6), rot(40, -58, 24)],
  chest: [v(3.4, 5, -4), rot(-64, -80, 12)],
  head: [v(7.6, 6, 10), rot(-10, -32, -14)],
  jaw: [v(-4.6, 1.3, 13), rot(-40, 8, -12)],
  armL: lie([13, 1.6, -1], [0.8, 0, -0.6]),
  foreL: lie([16, 1.4, 7], [0.6, 0, 0.8]),
  armR: lie([-5, 5, 2.6], [0.85, 0.24, 0.5]),
  foreR: lie([-9.6, 1.4, 3.4], [-0.5, 0, 0.86]),
  legL: lie([3.6, 1.8, 5], [-0.95, 0, 0.3]),
  shinL: lie([-3.8, 1.6, 9.4], [-0.86, 0, 0.5]),
  legR: lie([-1.6, 3.6, -0.4], [0.9, 0.12, -0.42]),
  shinR: lie([-11.6, 1.9, -5.4], [-0.6, 0, -0.8]),
  gun: [v(-19, 1.9, 5), rot(40, 0, 84)],
};
const centre = (n: Piece, p: Place): V3 => add(p.o, turn(p.m, CENTER[n]));
const placed = (n: Piece, c: V3, m: M3): Place => ({ m, o: sub(c, turn(m, CENTER[n])) });

/** Er zerfällt: wann jedes Stück loslässt und wie lange es fällt (0..1 = der ganze Sturz). Die Knie zuerst, der Schädel zuletzt. */
const DROP: Record<Piece, [number, number]> = {
  shinL: [0, 0.3], shinR: [0.03, 0.3], legL: [0.02, 0.36], legR: [0.05, 0.36], hip: [0.05, 0.38], gun: [0.04, 0.36], foreL: [0.08, 0.4], foreR: [0.06, 0.42],
  armL: [0.1, 0.44], armR: [0.12, 0.44], chest: [0.1, 0.46], jaw: [0.2, 0.42], head: [0.2, 0.52],
};
const smooth = (k: number): number => k * k * (3 - 2 * k);
const clamp01 = (k: number): number => Math.max(0, Math.min(1, k));

/** Zwischen Stand und Haufen (t = 0..1 im Sturz) */
function crumble(n: Piece, up: Place, t: number): Place {
  const [c1, m1] = HEAP[n];
  const c0 = centre(n, up);
  const [from, time] = DROP[n];
  const u = (t - from) / time,
    k = clamp01(u);
  const i = PIECES.indexOf(n);
  const c = mix(c0, c1, smooth(k));
  c[1] = c0[1] + (c1[1] - c0[1]) * k * k;
  let m = swing(up.m, m1, smooth(k));
  // es prellt noch einmal, der Schädel am höchsten – und er rollt dabei
  const b = clamp01((u - 1) * (time / 0.24));
  if (b > 0 && b < 1) {
    c[1] += Math.sin(Math.PI * b) * (n === 'head' ? 4 : n === 'gun' ? 1 : 1.8) * K;
    m = spin(m, n === 'head' ? [1, 0, 0] : [Math.cos(i), 0, Math.sin(i)], Math.sin(Math.PI * b) * (n === 'head' ? 0.6 : 0.26));
  }
  return placed(n, c, m);
}

/** Es sprengt ihn: jedes Stück fliegt seine Bahn und bleibt liegen (t in Bildern) */
function burst(n: Piece, from: Place, t: number): Place {
  const i = PIECES.indexOf(n);
  const c0 = centre(n, from);
  const a = i * 2.399 + 0.7,
    r1 = noise(i, 21),
    r2 = noise(i, 22);
  const out = 2.8 + 2.6 * r1;
  const vel: V3 = [Math.cos(a) * out, 3 + 5.4 * r2, Math.sin(a) * out * 0.7 - 2];
  if (n === 'head') vel.splice(0, 3, 2.6, 8.6, -2.6);
  if (n === 'gun') vel.splice(0, 3, -4.4, 5, 1);
  if (n === 'chest') vel.splice(0, 3, -0.6, 4.4, -4);
  const o = toss(c0, mul(vel, K), THICK[n] * K, t);
  const flat: M3 = n === 'gun' ? rot(100, 0, 86) : n === 'head' ? rot(-30, 10, 70) : n === 'chest' ? rot(a * 57, -82, 0) : n === 'hip' ? rot(20, -66, 10) : n === 'jaw' ? rot(140, 6, 170) : along([0, 0, 0], [Math.cos(a + 1.7), 0, Math.sin(a + 1.7)], [0, 1, 0]);
  const turns = (i & 1 ? 1 : 2) * TAU;
  return placed(n, o.at, spin(swing(from.m, flat, smooth(o.k)), norm([Math.sin(a), 0.2, -Math.cos(a)]), -(1 - o.k) * turns));
}

// ---------------------------------------------------------------- Knochen und was daran hängt

/** Gebein: dunkle Risse längs, zu den Gelenken hin schmutziger */
const bony =
  (seed: number) =>
  (s: Spot): void => {
    const n = noise(Math.floor(s.x * 0.5 + seed * 3 + 30), Math.floor(s.y * 0.26 + seed + 30));
    if (n > 0.88) s.l -= 0.2;
  };
/** Muskel ohne Haut: Fasern längs, dazwischen glänzt es feucht */
const flesh =
  (seed: number, k = 1) =>
  (s: Spot): void => {
    const a = Math.sin((Math.atan2(s.nx, s.nz) * 3.4 + s.y * 0.22) * k + seed * 2.1) + 0.5 * Math.sin(s.y * 0.8 + s.x + seed);
    if (a > 0.7) s.l += 0.1;
    else if (a < -0.4) s.l -= 0.26;
    if (noise(Math.floor(s.x + seed * 5 + 30), Math.floor(s.y * 0.7 + 30)) > 0.93) s.l += 0.24;
  };

/** ein langer Knochen mit zwei Knubbeln */
function shaft(p: Puppet, a: V3, b: V3, r: number, front: V3, group: number, seed: number): void {
  p.limb(a, b, r * K, r * 0.86 * K, front, BONE, { group, tex: bony(seed) });
  const m = armAxes(a, b, front);
  for (const e of [a, b]) for (const s of [-1, 1]) p.ball(m, e, v(s * r * 0.65, 0, 0), v(r, r * 1.15, r * 1.1), BONE, { group });
}
/** Fleisch an einem Knochen, von t0 bis t1: unten zerfranst, und an einer Seite (gap = Winkel) sieht man den Knochen */
function strip(p: Puppet, a: V3, b: V3, t0: number, t1: number, r0: number, r1: number, front: V3, gap: number, wide: number, group: number, seed: number): void {
  const L = len(sub(b, a)) * (t1 - t0);
  p.limb(mix(a, b, t0), mix(a, b, t1), r0 * K, r1 * K, front, MEAT, {
    group,
    clip: undefined,
    tex: (s) => {
      const w = Math.atan2(s.nx, s.nz);
      const d = Math.abs(Math.atan2(Math.sin(w - gap), Math.cos(w - gap)));
      const rag = noise(Math.floor(w * 2.6 + 20), seed) * 0.3;
      if (d < wide + 0.35 * noise(Math.floor(s.y * 0.7 + 20), seed + 3) || s.y > L * (1.02 - rag)) {
        // (hier ist es ab: man sieht den Knochen, an seinem Rand das Fleisch als Schatten)
        s.ramp = BONE;
        s.l = Math.max(0.12, s.l - 0.16);
        bony(seed)(s);
        return;
      }
      flesh(seed)(s);
    },
  });
}
/** Ein Fetzen, der herunterhängt: n Stücke der Länge l, sie wehen dorthin, wohin es sie zieht */
function shred(p: Puppet, q: Pose, a: V3, n: number, l: number, r: number, ph: number, group: number): void {
  for (let i = 0; i < n; i++) {
    const u = Math.sin(q.wave * TAU - i * 1.1 + ph);
    const d = norm(add([0.24 * u, -1, 0.16 * u], mul(q.wind, 0.62)));
    const b = low(add(a, mul(d, l * K)), 0.6);
    p.limb(a, b, r * (1 - (i / n) * 0.55) * K, r * (1 - ((i + 1) / n) * 0.62) * K, [0, 0, 1], MEAT, { group, tex: (t) => void (t.l += i & 1 ? -0.08 : 0.04) });
    a = b;
  }
}

// ---------------------------------------------------------------- Er wird zusammengesetzt

/** Wo jedes Stück sitzt, solange er steht. */
function stand(q: Pose, B: Bones): Record<Piece, Place> {
  const [L, R] = B.arms,
    [l, r] = B.legs;
  const fw = turn(B.C, [0, 0, 1]);
  const bone = (a: V3, b: V3, front: V3): Place => ({ m: armAxes(a, b, front), o: a });
  const head: Place = q.stowed === 1 ? placed('head', v(...q.lp), rot(...q.lr)) : { m: B.N, o: add(B.neck, turn(B.C, v(0, 1.2, 1.4))) };
  const gape = q.stowed === 1 ? 0.3 : q.lp[0];
  return {
    hip: { m: B.H, o: B.hip },
    chest: { m: B.C, o: B.waist },
    head,
    jaw: { m: times(head.m, rot(0, 1 + 30 * gape, 0)), o: at(head.m, head.o, h(0, 3.2, -0.5)) },
    armL: bone(L.sh, L.e, fw),
    foreL: { m: L.M, o: L.e },
    armR: bone(R.sh, R.e, fw),
    foreR: { m: R.M, o: R.e },
    legL: bone(l.j, l.k, l.front),
    shinL: { m: armAxes(l.k, l.a, l.front), o: l.k },
    legR: bone(r.j, r.k, r.front),
    shinR: { m: armAxes(r.k, r.a, r.front), o: r.k },
    gun: { m: B.G, o: B.g },
  };
}

function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = HOLE;
  // was ihm abspringt: Splitter und Fetzen
  p.sparks = [BONE[4], MEAT[3]];
  p.floor = true;
  const worn = q.worn > 0;
  const B = bones(q, BUILD);
  const up = stand(q, B);
  const apart = q.solo >= 3;
  const P = {} as Record<Piece, Place>;
  for (const n of PIECES) P[n] = !apart ? up[n] : q.solo === 5 ? burst(n, up[n], q.slide) : crumble(n, up[n], q.slide);

  legs(p, q, B, P, worn, apart);
  hips(p, q, P, worn, apart);
  chest(p, q, P, worn, apart);
  arms(p, B, P, apart);
  if (!apart && q.stowed !== 1) neck(p, P.chest, P.head);
  else if (q.stowed !== 1) p.ball(P.chest.m, P.chest.o, v(0, 17.4, -0.8), v(1.5, 1, 1.5), BONE, { group: 78 });
  if (q.stowed !== 2) skull(p, P.head, q.off ? 0 : q.stowed === 1 ? 0.6 : q.lp[1], worn);
  if (q.stowed !== 2) mandible(p, P.jaw);
  else shatter(p, q.shells);
  p.muzzle = gun(p, P.gun, q, apart);
  if (q.fire) p.flame = { at: p.muzzle, dir: turn(P.gun.m, [0, 0, 1]), size: 7.4 + (q.fire % 2) * 1.8, shape: (q.fire - 1) % 3 };

  // ---- Was ihn trifft: ein Loch im Knochen, Splitter, Fetzen
  const hit = at(P.chest.m, P.chest.o, v(-2.4, 12, 4.6));
  if (q.hurt > 0) p.wounds.push({ at: hit, r: q.hurt }, { at: at(P.chest.m, P.chest.o, v(-2, 12, -4.4)), r: q.hurt * 0.7 });
  if (q.spray > 0) {
    spray(p, P.chest.m, hit, 0.5 + q.spray * 0.8, 12);
    splinters(p, P.chest.m, hit, q.spray);
  }
  return p;
}

/** Wo eben noch der Schädel war, hängen einen Augenblick lang nur die beiden Augen; seine Stücke fliegen und bleiben liegen (t in Bildern) */
function shatter(p: Puppet, t: number): void {
  const from = v(0.6, 50, -3);
  const lit = 1.6 - t * 0.34;
  if (lit > 0.1) for (const s of [1, -1]) p.ball(rot(0, 0, 0), add(from, h(s * 1.78, 0, 3)), [0, 0, 0], h(0.6 + lit * 0.24, 0.6 + lit * 0.24, 0.8), EYE, { group: 82, tex: (o) => EYE[Math.max(0, Math.min(4, Math.floor((o.f - 0.5) * 3.2 + lit * 1.4)))] });
  const shard = (i: number, vel: V3, r: number, spinning: V3, draw: (m: M3, o: V3) => void): void => {
    const o = toss(from, mul(vel, K), r * S, t + 0.6);
    const a = 1 - o.k;
    draw(rot(spinning[0] * a + i * 80, spinning[1] * a, spinning[2] * a), o.at);
  };
  const inside = (m: M3, o: V3, r: V3, clip: (x: number, y: number, z: number) => boolean): void => p.ball(m, o, [0, 0, 0], mul(r, 0.86), BONE, { group: 85, clip, tex: () => VOID });
  // das Schädeldach, eine Seite, das Gesicht mit der Zahnreihe, der Kiefer und zwei Brocken
  shard(0, [-3.4, 7.4, -3], 2, [200, 520, 90], (m, o) => {
    const clip = (_x: number, y: number, z: number): boolean => y > (0.6 + 0.8 * noise(Math.floor(z * 0.6 + 20), 3)) * S;
    p.ball(m, o, [0, 0, 0], h(3.75, 3.7, 4.35), BONE, { group: 86, clip, tex: bony(20) });
    inside(m, o, h(3.75, 3.7, 4.35), clip);
  });
  shard(1, [4.2, 5.2, -2.4], 1.4, [-300, 380, 200], (m, o) => p.ball(m, o, [0, 0, 0], h(1.2, 2.6, 2.9), BONE, { group: 87, clip: (_x, y, z) => y > (-1.4 + 1.4 * noise(Math.floor(z * 0.7 + 20), 6)) * S, tex: bony(21) }));
  shard(2, [1.4, 3.4, 3.4], 1.8, [120, -400, -60], (m, o) =>
    p.ball(m, o, [0, 0, 0], h(2.7, 2.2, 2), BONE, { group: 88, clip: (_x, y) => y < 1.3 * S, tex: (d) => (d.y < -0.9 * S && d.nz > -0.2 ? (Math.floor((d.x / S + 20.25) * 1.3) % 2 ? VOID : BONE[5]) : Math.abs(d.x) < 0.8 * S && d.nz > 0.3 && d.y > -0.4 * S ? VOID : undefined) }),
  );
  shard(3, [-2.2, 1.6, 4], 1, [-160, 300, 40], (m, o) => mandible(p, { m, o: add(o, turn(m, h(0, 1.8, -2.2))) }));
  shard(4, [-5, 3.6, 0.6], 0.8, [400, 200, 100], (m, o) => p.ball(m, o, [0, 0, 0], h(1.2, 0.8, 1.5), BONE, { group: 89 }));
  shard(5, [5.4, 6.4, 1.2], 0.7, [300, -300, 100], (m, o) => p.ball(m, o, [0, 0, 0], h(1.4, 0.7, 1), BONE, { group: 89 }));
}

/** Splitter: Stücke von Rippen wirbeln davon, dazwischen ein Fetzen Fleisch */
function splinters(p: Puppet, C: M3, from: V3, k: number): void {
  for (let i = 0; i < 6; i++) {
    const a = i * 2.2 + 0.4,
      r = (13 + 12 * k) * (0.7 + 0.5 * noise(i, 31));
    const c = low(add(from, turn(C, [Math.cos(a) * r, Math.sin(a) * r * 0.8 - 6 * k * k, 3 + 6 * noise(i, 32) * k])), 1);
    const d = turn(rot(i * 70 + k * 200, i * 50 + k * 260, 0), [0, i % 3 === 2 ? 1.7 : 2.4, 0]);
    const raw = i % 3 === 2;
    p.limb(add(c, d), sub(c, d), raw ? 1.5 : 0.95, raw ? 0.8 : 0.6, [0, 0, 1], raw ? MEAT : BONE, { group: 90 + i, tex: (t) => void (t.l += 0.26) });
  }
}

function legs(p: Puppet, q: Pose, B: Bones, P: Record<Piece, Place>, worn: boolean, apart: boolean): void {
  for (const { s, left, j, k, a, T } of B.legs) {
    const U = P[left ? 'legL' : 'legR'],
      D = P[left ? 'shinL' : 'shinR'];
    const g = left ? 10 : 15;
    const lu = apart ? THIGH : len(sub(k, j)),
      ld = apart ? SHIN : len(sub(a, k));
    const kn = at(U.m, U.o, [0, lu, 0]),
      an = at(D.m, D.o, [0, ld, 0]);
    const fu = U.m[2],
      fd = D.m[2];
    // ---- Oberschenkel; links hängt noch Fleisch daran
    shaft(p, U.o, kn, 1.3, fu, g, 1 + s);
    if (left && !worn) {
      strip(p, U.o, kn, 0.1, 0.66, 2.35, 1.6, fu, -0.7, 0.75, g, 3);
      shred(p, q, at(U.m, U.o, [-1.4 * K, lu * 0.66, -1]), 2, 2.4, 0.95, 0.4, g);
    } else if (left) strip(p, U.o, kn, 0.12, 0.38, 2.1, 1.5, fu, -0.6, 1.1, g, 3);
    // ---- Knie
    p.ball(U.m, kn, v(0, 0, 1.5), v(1.5, 1.7, 1.1), BONE, { group: g + 1, tex: (t) => void (t.l += 0.1) });
    // ---- Unterschenkel: Schienbein und Wadenbein; rechts sitzt noch die Wade
    // (dieselbe Gruppe wie das Knie: sonst liegt es im Schatten und verschwindet)
    shaft(p, D.o, an, 1.2, fd, g + 1, 5 + s);
    p.limb(add(D.o, turn(D.m, v(1.6 * s, 2, -0.9))), add(an, turn(D.m, v(1.2 * s, -1.4, -0.7))), 0.55 * K, 0.5 * K, fd, BONE, { group: g + 1 });
    if (!left) {
      const back = turn(D.m, v(0, 0, -0.9));
      strip(p, add(D.o, back), add(an, back), 0.08, worn ? 0.36 : 0.66, worn ? 1.7 : 2.3, 1.1, fd, 0, worn ? 1.2 : 0.7, g + 2, 7);
      if (!worn) shred(p, q, at(D.m, D.o, [0.6, ld * 0.62, -1.6 * K]), 2, 1.9, 0.75, 1.6, g + 2);
    }
    // ---- Fuß: Ferse, Mittelfuß, Zehen
    const F: M3 = apart ? swing(T, [mul(D.m[0], -1), mul(D.m[1], -1), D.m[2]], clamp01(q.slide * 3)) : T;
    p.ball(F, an, v(0, -1.8, -1), v(1.3, 1.4, 2), BONE, { group: g + 4 });
    for (const x of [-1.2, 0, 1.2]) {
      const m = low(at(F, an, v(x * 1.2, -2.7, 4.2)), 0.8);
      p.limb(at(F, an, v(x * 0.6, -1.4, 0.4)), m, 0.8 * K, 0.6 * K, F[1], BONE, { group: g + 4, tex: (o) => void (o.t > 0.86 ? (o.l -= 0.3) : 0) });
      p.limb(m, low(at(F, an, v(x * 1.4, -3.1, 6.6 - Math.abs(x) * 0.5)), 0.7), 0.62 * K, 0.45 * K, F[1], BONE, { group: g + 5 });
    }
  }
}

/** Becken: zwei Schaufeln, das Kreuzbein, vorn der Bogen; auf seiner Rechten hängt noch ein Lappen */
function hips(p: Puppet, q: Pose, P: Record<Piece, Place>, worn: boolean, apart: boolean): void {
  const { m, o } = P.hip;
  for (const s of [1, -1]) {
    const M = times(m, rot(s * 28, 0, -s * 16));
    p.ball(M, at(m, o, v(s * 3.1, 1.3, -0.4)), [0, 0, 0], v(2.9, 3, 1.5), BONE, { group: 1, tex: (t) => (t.nz > 0.2 && Math.hypot(t.x, t.y + 0.4) < 1.5 * K ? void (t.l -= 0.2) : bony(3 + s)(t)) });
    p.limb(at(m, o, v(s * 3.6, -1.1, 0.4)), at(m, o, v(s * 0.5, -2, 2.2)), 1.05 * K, 0.9 * K, m[2], BONE, { group: 1 });
    p.limb(at(m, o, v(s * 3, -1.6, -0.4)), at(m, o, v(s * 1.2, -3, 0.8)), 0.85 * K, 0.8 * K, m[2], BONE, { group: 1 });
  }
  p.ball(m, o, v(0, 0.4, -1.8), v(2, 2.8, 1.2), BONE, { group: 2, tex: (t) => (Math.floor(t.y * 0.8 + 20) % 2 ? void (t.l -= 0.18) : undefined) });
  if (!worn)
    p.ball(m, o, v(-3, 1.2, 0), v(3.4, 3.5, 2.7), MEAT, {
      group: 1,
      clip: (x, y, z) => x < (0.4 - 1.6 * noise(Math.floor(y * 0.8 + 20), 4)) * K && y > (-2.6 + 2 * noise(Math.floor(x * 0.8 + z * 0.6 + 20), 6)) * K && y < (2 + noise(Math.floor(x + 20), 8)) * K,
      tex: flesh(2),
    });
  // was vorn herunterhängt
  if (!apart || q.slide < 0.5) {
    shred(p, q, at(m, o, v(-2, -1, 2.4)), worn ? 1 : 3, 2.5, 1.05, 0, 3);
    if (!worn) shred(p, q, at(m, o, v(2.6, -0.4, -2)), 2, 2.4, 0.9, 2, 4);
  }
}

/** Rückgrat und Brustkorb. Man sieht hinein: hinten die Rippen, dazwischen nichts. */
function chest(p: Puppet, q: Pose, P: Record<Piece, Place>, worn: boolean, apart: boolean): void {
  const { m, o } = P.chest;
  const fw = m[2],
    side = m[0];
  // ---- das Rückgrat bis ins Becken (liegt er in Stücken, bleibt es am Brustkorb hängen)
  const top = at(m, o, v(0, 8.6, -1.8)),
    root = apart ? at(m, o, v(0, 1.4, -1.4)) : at(P.hip.m, P.hip.o, v(0, 2.4, -1.2));
  for (let i = 0; i < 5; i++) {
    const c = low(mix(root, top, (i + 0.4) / 5), 1.5);
    p.ball(m, c, [0, 0, 0], v(1.65, 0.95, 1.5), BONE, { group: 20 + (i & 1), tex: (t) => void (t.l += t.y > 0 ? 0.08 : -0.1) });
    for (const s of [1, -1]) p.limb(c, low(add(c, turn(m, v(s * 2.5, 0.2, -0.5))), 0.8), 0.5 * K, 0.4, fw, BONE, { group: 20 + (i & 1) });
    p.limb(c, low(add(c, turn(m, v(0, -0.6, -2.2))), 0.8), 0.7 * K, 0.5, side, BONE, { group: 20 + (i & 1) });
  }
  // ---- drinnen: hinten laufen die Rippen weiter
  const y0 = 11.6;
  const row = (x: number, y: number, k: number): number => ((((y + Math.abs(x) * k + 20) / 3) % 1) + 1) % 1;
  p.ball(m, o, v(0, y0, -0.2), v(5.7, 5.6, 3.9), BONE, { group: 23, tex: (t) => (t.nz > 0 && row(t.x / K, t.y / K, -0.3) < 0.36 && t.y > -4 * K ? BONE[Math.abs(t.x) > 3 * K ? 0 : 1] : VOID) });
  // ---- die Rippen
  const rib = (x: number, y: number, z: number): boolean => {
    x /= K;
    y /= K;
    const ax = Math.abs(x);
    if (z > 0 && ax < 0.95 && y > -2.6) return true;
    if (z <= 0 && ax < 0.8) return true;
    // angeschlagen fehlen ihm auf seiner Linken zwei
    if (worn && x > 1.2 && z > -1 && y < 1.8 && y > -3) return ax < 2 + 0.8 * noise(Math.floor(y), 3) && row(x, y, 0.42) < 0.52;
    return row(x, y, z > 0 ? 0.42 : 0.26) < 0.52 || y > 4.6;
  };
  p.ball(m, o, v(0, y0, 0), v(6.7, 6.4, 4.9), BONE, {
    group: 24,
    clip: (x, y, z) => y > (z > 0 ? -4.4 + 2.6 * Math.max(0, 1 - Math.abs(x / K) / 3.6) : -5) * K && rib(x, y, z),
    tex: (t) => {
      t.l += t.nz > 0 && Math.abs(t.x) < 0.95 * K ? 0.18 : 0.1;
    },
  });
  // ---- Schultern: Schlüsselbeine, hinten die Schulterblätter
  for (const s of [1, -1]) {
    p.limb(at(m, o, v(s * 0.7, 16.2, 3.4)), at(m, o, v(s * 7.2, 16.4, 0.2)), 0.85 * K, 0.95 * K, fw, BONE, { group: 25, tex: (t) => void (t.l += 0.08) });
    const M = times(m, rot(s * 14, 8, s * 14));
    p.ball(M, at(m, o, v(s * 4.4, 12.8, -4.3)), [0, 0, 0], v(2.5, 3.6, 0.9), BONE, { group: 26, clip: (x, y) => y > (Math.abs(x) - 2.2 * K) * 1.6 - 0.8 * K, tex: (t) => void (Math.abs(t.y - 1.8 * K) < 0.6 ? (t.l += 0.14) : bony(8 + s)(t)) });
    p.limb(at(m, o, v(s * 3, 14.4, -4.6)), at(m, o, v(s * 7.4, 16, -0.8)), 0.85 * K, 1 * K, fw, BONE, { group: 26 });
  }
  // ---- Fleisch: ein Lappen über den linken Rippen, einer hinten rechts
  const patch = (x: number, y: number, z: number): boolean => {
    const X = x / K,
      Y = y / K;
    const n = noise(Math.floor(X * 0.9 + 20), Math.floor(Y * 0.8 + 20)),
      e = noise(Math.floor(Y * 0.7 + 30), 5) * 1.8,
      f = noise(Math.floor(X * 0.8 + z * 0.4 + 30), 9) * 2.4;
    if (n > 0.86) return false;
    if (worn) return X > 4 + e * 0.5 && Y < -1.6 && Y > -5.4 + f;
    if (z > -1 || X > 5) return X > 1.4 + e && Y < 2.6 - f * 0.5 - (X > 4 ? 0 : 1) && Y > -6 + f;
    return X < -1.4 - e && Y > -1.4 + f && Y < 4.6;
  };
  p.ball(m, o, v(0, y0, 0), v(7, 6.7, 5.2), MEAT, { group: 24, clip: patch, tex: flesh(1, 1.4) });
  // ---- Sehnen vom Brustkorb zum Becken; zerfällt er, reißen sie
  if (!apart) {
    const cord = (a: V3, b: V3, r: number, belly: number, g: number): void => {
      const A = at(m, o, a),
        Z = at(P.hip.m, P.hip.o, b),
        M = add(mix(A, Z, 0.5), turn(m, v(0, 0, belly)));
      p.limb(A, M, r * K, r * 0.7 * K, fw, MEAT, { group: g, tex: flesh(g) });
      p.limb(M, Z, r * 0.7 * K, r * 0.9 * K, fw, MEAT, { group: g, tex: flesh(g) });
    };
    if (!worn) {
      cord(v(4.6, 7.4, 1.8), v(3.8, 2.6, 1), 1.35, 0.4, 28);
      cord(v(2.2, 7.6, 3.4), v(1.4, 0.6, 2.2), 0.95, -0.6, 29);
      cord(v(-4.4, 7, -1), v(-3.4, 2.8, -0.6), 1.1, 0, 30);
    } else cord(v(4.6, 7.4, 1.2), v(3.8, 2.6, 0.6), 0.8, 0, 28);
  }
  if (!worn && (!apart || q.slide < 0.6)) {
    shred(p, q, at(m, o, v(3.4, 7.2, 4.2)), 3, 2.1, 1.05, 0.7, 31);
    shred(p, q, at(m, o, v(-3.6, 9.4, -4.8)), 2, 2.3, 0.9, 2.2, 32);
  }
}

/** Arme und Hände: nur Knochen */
function arms(p: Puppet, B: Bones, P: Record<Piece, Place>, apart: boolean): void {
  for (const { s, left, hand: grip } of B.arms) {
    const U = P[left ? 'armL' : 'armR'],
      F = P[left ? 'foreL' : 'foreR'];
    const el = apart ? at(U.m, U.o, [0, ARM, 0]) : F.o;
    const hand = apart ? at(F.m, F.o, [0, ARM, 0]) : grip;
    const g = left ? 40 : 50;
    const fu = U.m[2],
      ff = F.m[2];
    p.ball(U.m, U.o, [0, 0, 0], v(1.7, 1.7, 1.7), BONE, { group: g, tex: (t) => void (t.l += 0.06) });
    shaft(p, U.o, el, 1.1, fu, g, 11 + s);
    p.ball(U.m, el, [0, 0, 0], v(1.35, 1.4, 1.4), BONE, { group: g + 1 });
    // Elle und Speiche
    for (const x of [-0.75, 0.75]) p.limb(at(F.m, F.o, v(x, 0.4, 0)), at(F.m, hand, v(x * 0.9, -0.6, 0)), 0.72 * K, 0.6 * K, ff, BONE, { group: g + 2 + (x > 0 ? 1 : 0), tex: bony(13 + s + x) });
    // ---- die Hand
    p.ball(F.m, hand, v(0, 0.7, 0), v(1.7, 1.7, 1.1), BONE, { group: g + 4 });
    for (const x of [-1.5, -0.5, 0.5, 1.5]) {
      const a = at(F.m, hand, v(x, 2, 0.2)),
        b = low(at(F.m, hand, v(x * 1.15, 3.7, 1.3)), 0.7),
        c = low(at(F.m, hand, v(x * 0.95, 2.6, 2.9)), 0.7);
      p.limb(a, b, 0.62 * K, 0.6 * K, ff, BONE, { group: g + 5 });
      p.limb(b, c, 0.6 * K, 0.45 * K, ff, BONE, { group: g + 5, tex: (t) => void (t.l -= 0.12) });
    }
    p.limb(at(F.m, hand, v(-1.4 * s, 0.6, 0.6)), low(at(F.m, hand, v(-1.7 * s, 2.2, 2.4)), 0.7), 0.6 * K, 0.5 * K, ff, BONE, { group: g + 6 });
  }
}

function neck(p: Puppet, body: Place, head: Place): void {
  const a = at(body.m, body.o, v(0, 16.4, -1)),
    b = at(head.m, head.o, h(0, 3.4, -1.4));
  for (let i = 0; i < 3; i++) p.ball(body.m, mix(a, b, (i + 0.5) / 3), [0, 0, 0], v(1.5, 0.9, 1.45), BONE, { group: 77 + (i & 1), tex: (t) => void (t.l -= 0.08) });
}

/** Der Schädel: Stirn und Hinterkopf, Augenhöhlen, Nasenloch, Jochbeine, die obere Zahnreihe. lit = so hell brennen die Augen */
function skull(p: Puppet, { m, o }: Place, lit: number, worn: boolean): void {
  /** Höhle an dieser Stelle? (Raum des Schädels) */
  const pit = (x: number, y: number, z: number): boolean => {
    if (z < 0.6) return false;
    const ax = Math.abs(x);
    // (die Augenhöhlen hängen außen ein wenig: das gibt ihm den bösen Blick)
    const ex = (ax - 1.8) / 1.42,
      ey = (y - 5.5 + (ax - 1.8) * 0.3) / 1.5;
    return ex * ex + ey * ey < 1 || (ax < 0.3 + (4.3 - y) * 0.42 && y > 2.9 && y < 4.2);
  };
  const paint =
    (cy: number, cz: number) =>
    (t: Spot): Col | void => {
      const x = t.x / S,
        y = t.y / S + cy,
        z = t.z / S + cz;
      if (pit(x, y, z)) return VOID;
      // Schläfen: eingefallen; über den Schädel laufen feine Nähte
      if (Math.abs(x) > 2.8 && y > 4.6 && y < 7.4 && z > -1.4 && z < 2.6) t.l -= 0.2;
      if (y > 7.6 && Math.abs(z + 0.6 + 0.5 * Math.sin(x * 2.2)) < 0.26) t.l -= 0.14;
      if (worn) {
        // ein Einschuss über dem rechten Auge, von dort läuft ein Sprung nach hinten
        const d = Math.hypot(x + 1.9, y - 8.6, (z - 2) * 0.8);
        if (d < 1) return VOID;
        if (d < 1.5) t.l -= 0.2;
        if (x < -0.6 && y > 6.4 && Math.abs(y - 8.6 + 0.5 * Math.sin(z * 2) - (z - 2) * 0.28) < 0.3) return VOID;
      }
      if (noise(Math.floor(x * 1.2 + 30), Math.floor(y * 1.1 + z * 0.6 + 30)) > 0.92) t.l -= 0.12;
    };
  p.ball(m, o, h(0, 6.9, -0.2), h(3.65, 3.5, 3.6), BONE, { group: 80, tex: paint(6.9, -0.2) });
  p.ball(m, o, h(0, 4.3, 1.9), h(2.8, 3, 2.8), BONE, {
    group: 80,
    tex: (t) => {
      const x = t.x / S,
        y = t.y / S + 4.3;
      // die obere Zahnreihe
      if (y < 2.5 && t.nz > -0.2) return y < 2.2 && Math.floor((x + 20.25) * 1.3) % 2 ? VOID : BONE[t.l > 0.2 ? 5 : 4];
      if (y < 3) t.l -= 0.12;
      return paint(4.3, 1.9)(t);
    },
  });
  for (const s of [1, -1]) {
    // Brauenbogen und Jochbein
    p.limb(at(m, o, h(s * 0.5, 6.9, 3.5)), at(m, o, h(s * 3.1, 7, 1.7)), 0.6 * S, 0.55 * S, m[2], BONE, { group: 80, tex: (t) => void (t.l += 0.12) });
    p.limb(at(m, o, h(s * 2.3, 3.8, 2.7)), at(m, o, h(s * 3.5, 4.6, -0.4)), 0.62 * S, 0.45 * S, m[2], BONE, { group: 80, tex: (t) => void (t.l += 0.08) });
    // ---- die Augen: rote Glut in der Höhle, und sie steht so weit vorn, dass man sie auch von der Seite sieht
    if (lit > 0.05) {
      const r = lit > 1.3 ? 1.02 : 0.84;
      p.ball(m, o, h(s * 1.78, 5.45, 3.2), h(r, r, r), EYE, { group: 82, tex: (t) => EYE[Math.max(0, Math.min(4, Math.floor((t.f - 0.5) * 3.2 + lit * 1.4)))] });
      // (in der kleinen Fassung verlöre es sich zwischen zwei Bildpunkten: so bleibt mindestens einer)
      p.drops.push({ at: at(m, o, h(s * 1.75, 5.45, 3.5)), size: 1, hide: true, far: true, col: EYE[lit > 1.3 ? 3 : lit > 0.8 ? 2 : 1] });
      p.glow.push(at(m, o, h(s * 1.75, 5.45, 3.9)));
    }
  }
}

/** Der Unterkiefer: ein Bügel mit Zähnen (o = sein Gelenk) */
function mandible(p: Puppet, { m, o }: Place): void {
  for (const s of [1, -1]) {
    p.limb(at(m, o, h(s * 2.6, 0.4, 0)), at(m, o, h(s * 2.2, -2.3, 0.7)), 0.55 * S, 0.62 * S, m[2], BONE, { group: 83 });
    p.limb(at(m, o, h(s * 2.2, -2.4, 0.7)), at(m, o, h(s * 0.7, -2.9, 4.2)), 0.7 * S, 0.72 * S, m[2], BONE, { group: 83, tex: (t) => void (t.l += 0.06) });
    p.limb(at(m, o, h(s * 1.9, -1.5, 1.7)), at(m, o, h(s * 0.4, -1.8, 4.4)), 0.48 * S, 0.48 * S, m[2], BONE, { group: 83, tex: (t) => (Math.floor(t.y * 0.9 + 20) % 2 ? VOID : BONE[t.l > 0.2 ? 5 : 4]) });
  }
  p.ball(m, o, h(0, -3, 4.2), h(1.1, 0.8, 0.8), BONE, { group: 83, tex: (t) => void (t.l += 0.1) });
}

/** Das Maschinengewehr: Griff im Ursprung, der Lauf zeigt nach +z. Gibt die Mündung zurück. */
function gun(p: Puppet, { m: G, o: g }: Place, q: Pose, apart: boolean): V3 {
  // ---- Gehäuse und Deckel
  p.box(G, g, [0, 1.6, 2.4], [2, 2.3, 6.8], GUN, {
    group: 60,
    tex: (t) => {
      if (Math.abs(t.nx) > 0.5) {
        t.l = 0.2 + t.l * 0.85;
        if (t.z > 0.6 && t.z < 3.8 && t.y > -0.6 && t.y < 0.7) return q.fire ? BRASS[3] : GUN[0];
        if (Math.abs(t.y - 1.4) < 0.4) t.l += 0.16;
        else if (t.y < -1.5) t.l -= 0.14;
        if (t.z < -4.8) t.l -= 0.1;
      }
      if (noise(Math.floor(t.z * 0.7 + 30), Math.floor(t.y + 30)) > 0.9) t.l += 0.16;
    },
  });
  p.box(G, g, [0, 4.3, 3.4], [1.6, 0.6, 4.6], GUN, { group: 61, tex: (t) => void (t.l += t.ny > 0.5 ? 0.18 : 0.02) });
  p.box(G, g, [0, 5.3, -0.4], [0.5, 0.9, 0.5], GUN, { group: 61 });
  // ---- der Mantel um den Lauf, durchlöchert; vorn der Feuerdämpfer
  const bore = 1.9;
  p.tube(G, g, [0, bore, 15.8], 2.1, 6.8, GUN, {
    group: 62,
    tex: (t) => {
      const a = Math.atan2(t.x, t.y) * 1.6 + 20,
        z = t.z * 0.32 + 20;
      if (t.nz > 0.7) return t.l > 0.4 ? GUN[4] : GUN[3];
      if (Math.abs(t.z) < 6 && Math.hypot((a % 1) - 0.5, (((z + (Math.floor(a) & 1) * 0.5) % 1) - 0.5) * 1.1) < 0.3) return GUN[0];
      t.l = (Math.abs(t.z) > 6 ? 0.3 : 0.2) + t.l * 0.85;
    },
  });
  p.tube(G, g, [0, bore, 23.8], 1.05, 1.6, GUN, { group: 63, tex: (t) => void (t.l += 0.14) });
  p.limb(at(G, g, [0, bore, 24.8]), at(G, g, [0, bore, 27]), 1.2, 2.1, G[1], GUN, { group: 64, tex: (t) => void (t.l += t.t > 0.7 ? 0.24 : 0.06) });
  // (die Mündung: ein Ring und darin nichts)
  p.tube(G, g, [0, bore, 28.4], 2.15, 0.9, GUN, { group: 64, tex: (t) => (t.nz > 0.7 ? (Math.hypot(t.x, t.y) < 1.45 ? VOID : GUN[t.y > 0 ? 6 : 4]) : void (t.l += 0.2)) });
  p.box(G, g, [0, 4.9, 21.4], [0.45, 1.3, 0.5], GUN, { group: 62 });
  // Tragegriff
  p.limb(at(G, g, [0, 3.8, 9.4]), at(G, g, [0, 6.8, 10.4]), 0.55, 0.55, G[2], GUN, { group: 65 });
  p.limb(at(G, g, [0, 6.8, 9.4]), at(G, g, [0, 6.8, 14.6]), 0.9, 0.9, G[1], WOOD, { group: 65 });
  // Zweibein, nach hinten geklappt
  for (const s of [1, -1]) p.limb(at(G, g, [s * 1.1, -0.2, 21.4]), at(G, g, [s * 1.9, -1.3, 11.6]), 0.55, 0.65, G[1], GUN, { group: 66, tex: (t) => void (t.l += 0.14) });
  // ---- Griff, Abzugsbügel, Kolben
  p.box(times(G, rot(0, 14, 0)), g, [0, -2.8, -1.2], [0.95, 2.7, 1.25], WOOD, { group: 67 });
  p.limb(at(G, g, [0, -0.6, 2.6]), at(G, g, [0, -2.6, 1.4]), 0.45, 0.45, G[0], GUN, { group: 60 });
  p.limb(at(G, g, [0, 1.8, -4]), at(G, g, [0, 1.2, -8.4]), 1.5, 1.7, G[1], WOOD, { group: 68 });
  p.box(times(G, rot(0, -8, 0)), at(G, g, [0, 0, -9.6]), [0, 0, 0], [1.25, 2.8, 2.4], WOOD, { group: 68, tex: (t) => (Math.sin(t.z * 1.4 + t.y * 0.7) > 0.6 ? void (t.l -= 0.16) : undefined) });
  p.box(times(G, rot(0, -8, 0)), at(G, g, [0, 0.4, -12.2]), [0, 0, 0], [1.35, 3, 0.55], GUN, { group: 69 });
  // ---- Spannhebel, links: die Hand nimmt ihn mit (slide)
  const pull = apart ? 0 : q.slide * 5.4;
  p.limb(at(G, g, [1.6, 2.6, 9.4 - pull]), at(G, g, [3.3, 2.6, 9.4 - pull]), 0.6, 0.75, G[1], GUN, { group: 70, tex: (t) => void (t.l += 0.24) });
  // ---- der Gurt: Patrone an Patrone; er hängt aus der linken Seite, schwingt, und am Boden legt er sich hin
  let a = at(G, g, [1.9, 2, 4.4]);
  const out = turn(G, [1, 0, 0]);
  const links = apart || q.off ? 7 : 9;
  for (let i = 0; i < links; i++) {
    const u = Math.sin(q.wave * TAU - i * 0.7 + (q.fire ? i * 1.9 : 0));
    const ground = a[1] < 1.6;
    const free = ground ? [out[0], -0.1, out[2]] as V3 : add(mul(out, i < 2 ? 0.9 - i * 0.4 : 0.1), add([0, i < 1 ? -0.2 : -1, 0], add(mul(q.wind, 0.36), mul(G[2], 0.2 * u))));
    const b = low(add(a, mul(norm(free), 1.72)), 0.9);
    const shell = mul(G[2], 1);
    // (liegt die Waffe, liegen auch die Patronen flach)
    const z: V3 = norm([shell[0], shell[1] * (ground ? 0 : 1), shell[2]]);
    p.limb(add(b, mul(z, -1.7)), add(b, mul(z, 1.4)), 0.88, 0.74, G[1], BRASS, { group: 71 + (i & 1), tex: (t) => void (t.l += t.t > 0.84 ? -0.36 : t.t < 0.12 ? -0.16 : 0.08) });
    p.limb(add(b, mul(z, 1.5)), add(b, mul(z, 2.5)), 0.6, 0.3, G[1], MEAT, { group: 71 + (i & 1), tex: () => WOOD[3] });
    a = b;
  }
  return at(G, g, [0, bore, 29.6]);
}

// ---------------------------------------------------------------- Bewegungen

/** Er lauert: vornübergebeugt, die Waffe in beiden Händen quer vor dem Bauch, die Mündung nach unten. Darauf beruht alles, was nicht schießt */
const stoop = (...o: Part[]): Pose =>
  pose(
    {
      hip: [0, 27.4, -0.6],
      hr: [-8, 5, 0],
      cr: [4, 14, 0],
      nr: [4, -25, 0],
      fl: [4.6, 4, 2.6],
      fr: [-4.8, 4, -2],
      tl: [12, 0, 0],
      tr: [-24, 0, 0],
      kl: [0.3, 0, 1],
      kr: [-0.35, 0, 1],
      gp: [-5.4, 5.4, 6.4],
      gr: [52, 22, 0],
      el: [1, -0.6, -0.5],
      er: [-1, -0.5, -0.7],
      lp: [0.1, 1, 0],
      lr: [0, 0, 0],
      wind: [0, 0, -0.1],
    },
    ...o,
  );

/** Auf Wache: 0–3 er schwankt, der Kiefer sinkt und klappt zu; 4 er sieht über die Schulter, 5 der Kopf ruckt hoch */
const guard = (f: number): Pose => {
  const b = [0, 0.5, 1, 0.5, 0.3, 0.2][f];
  return stoop({
    hip: [0.5 - b * 0.8, 27.6 + b * 0.3, -0.4],
    cr: [4 + (f === 4 ? 10 : 0), 15 - b * 3, 2 - 3 * b],
    nr: [f === 4 ? 46 : f === 5 ? -14 : 2, f === 5 ? -36 : -20 - 5 * b, f === 4 ? -8 : f === 5 ? 8 : 5 - 6 * b],
    gp: [-5.2, 4.6 + 0.4 * b, 6.2],
    gr: [50, 26 - 2 * b, 0],
    lp: [f === 3 ? 0.05 : f === 5 ? 0.6 : 0.12 + 0.5 * b, 1, 0],
    wind: [0.06 * b, 0, -0.06],
    wave: b * 0.3,
  });
};

/** Er geht: eckig, die Knie knicken ein, die Waffe zieht ihn nach vorn */
const trudge = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.05) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  return stoop({
    hip: [0.9 * w, 26.8 - 0.9 * c, 0],
    hr: [-9 * s, 6, 4 * w],
    cr: [13 * s, 14 - 2 * c, -5 * w],
    nr: [-4 * s, -25 + 3 * c, 5 * w],
    fl: [3, L[1], L[0] * 1.15],
    fr: [-3, R[1], R[0] * 1.15],
    tl: [8, L[2], 0],
    tr: [-8, R[2], 0],
    gp: [-5.4 + 0.5 * s, 4.8 + 0.5 * c, 6.4],
    gr: [52 + 4 * s, 24 + 3 * c, 0],
    lp: [0.16 + 0.12 * c, 1, 0],
    wind: [0.12 * s, 0, -0.34],
    wave: ph,
  });
};

/** Er rennt: tief gebeugt, in langen Sätzen, die Waffe schräg vor den Rippen; bei jedem Schritt schlagen die Zähne aufeinander */
const run = (ph: number): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.cos(ph * TAU);
  return stoop({
    hip: [0.6 * w, 26.2 - 2 * c, 0],
    hr: [-15 * s, 20, 4 * w],
    cr: [26 * s, 14 - 3 * c, -4 * w],
    nr: [-11 * s, -42 + 4 * c, 0],
    fl: [2.6, L[1], L[0] * 1.24],
    fr: [-2.6, R[1], R[0] * 1.24],
    tl: [5, L[2], 0],
    tr: [-5, R[2], 0],
    kl: [0.1, 0, 1],
    kr: [-0.1, 0, 1],
    gp: [-5.6 + 1.2 * s, 5.2 + 1.2 * c, 6.8],
    gr: [58 + 5 * s, -14 + 7 * c, 0],
    lp: [0.24 + 0.2 * c, 1, 0],
    wind: [0.16 * s, 0.35, -1.3],
    wave: ph * 2,
  });
};

/** Der Anschlag: breitbeinig, den Kolben unter dem Arm, der Lauf zeigt auf einen. Der Kopf bleibt darüber: Man soll die Augen sehen */
const brace = (...o: Part[]): Pose =>
  pose(
    {
      hip: [-0.4, 24.4, -1.4],
      hr: [-32, 6, 0],
      cr: [-10, 12, 2],
      nr: [40, -25, 6],
      fl: [5.4, 4, 9],
      fr: [-6.2, 4, -8.4],
      tl: [6, 0, 0],
      tr: [-46, 0, 0],
      kl: [0.4, 0, 1],
      kr: [-0.6, 0, 1],
      gm: 1,
      gp: [-4.8, 5.8, 5],
      gr: [0, -3, 0],
      el: [0.7, -1, 0],
      er: [-1, -0.3, -0.6],
      lp: [0.12, 1, 0],
      lr: [0, 0, 0],
      wind: [0, 0, -0.1],
    },
    ...o,
  );

// ---- Abbremsen und Anlegen: er rammt die Hacken in den Boden, reißt die Waffe herum, spannt durch – und die Augen glühen auf
const SKID = brace({ hip: [0, 22.6, -5], hr: [-14, -14, 4], cr: [6, 6, -4], nr: [8, -2, 4], fl: [4.4, 4.6, 12], fr: [-5, 4, 2], tl: [6, -26, 0], tr: [-14, -10, 0], gm: 0, gp: [-5.6, 6, 7], gr: [44, -20, 0], lp: [0.5, 1, 0], wind: [0, 0.5, 1.1], wave: 0.1 });
const SWUNG = brace({ hip: [-0.2, 22.8, -3.6], hr: [-26, -2, 2], cr: [-2, 9, 0], nr: [28, -15, 4], fl: [5.2, 4, 10.4], fr: [-5.8, 4, -5], tl: [6, -8, 0], gp: [-5.4, 7.4, 5.4], gr: [20, -22, 0], lp: [0.2, 1.1, 0], wind: [0.4, 0.3, 0.5], wave: 0.4 });
const RACK = brace({ hip: [-0.4, 24, -2], cr: [-16, 10, 2], nr: [44, -22, 10], gp: [-5, 6.6, 5.4], gr: [5, -10, 0], slide: 1, lp: [0.5, 1.3, 0], wave: 0.6 });
const AIMED = brace({ lp: [0.05, 2, 0], wave: 0.8 });

/** Feuer: gerade Bilder mit Mündungsfeuer, ungerade ohne; der Rückstoß läuft durch alle Knochen, der Lauf tanzt, die Zähne schlagen */
const blaze = (i: number): Pose => {
  const hot = !(i & 1);
  const n = i >> 1;
  const j = noise(n, 41) - 0.5,
    k = noise(n, 42) - 0.5;
  const b = hot ? 1 : 0.35;
  return brace({
    hip: [-0.4 + j * 0.6, 24.2 + k * 0.5, -1.6 - 0.8 * b],
    hr: [-32 + 2 * j, 5 - b, 0],
    cr: [-10 - 5 * b + 5 * j, 11 - 5 * b, 2 + 4 * k],
    nr: [40 + 4 * b - 6 * j, -24 + 3 * b, 6 + 10 * k],
    gp: [-4.8 + 0.4 * j, 5.8 + 0.7 * b, 5 - 2 * b],
    gr: [5 * j, -3 - 5 * b + 5 * k, 6 * j],
    lp: [hot ? 0.55 + 0.3 * k : 0.12, 2, 0],
    fire: hot ? 1 + ((n * 2 + (n >> 1)) % 3) : 0,
    wind: [0.2 * j, 0.1, 0.25],
    wave: n * 0.37 + (hot ? 0 : 0.18),
  });
};

/** Nach dem Feuerstoß: der Lauf sinkt, er hängt über der Waffe */
const spent = (b: number): Pose => brace({ hip: [-0.2, 24.6 + b * 0.4, -1.2], hr: [-26, 6, 0], cr: [-6, 19 - 4 * b, 2], nr: [28, -20 - 5 * b, 4 - 7 * b], gp: [-5.2, 4 + 0.5 * b, 5.6], gr: [12, 24 - 3 * b, 0], lp: [0.75 - 0.35 * b, 0.9, 0], wave: b * 0.3 });

// ---- Die Rolle: er wirft sich über die Schulter, die Waffe an den Rippen, kommt auf ein Knie und rennt weiter
const tuck = (y: number, pitch: number, o: Part = {}): Pose =>
  stoop({ hip: [0, y, 0], hr: [0, pitch, 0], cr: [0, 44, 0], nr: [0, 34, 0], fm: 1, fl: [3.2, -10, 12], fr: [-3.2, -11.6, 10], tl: [0, 34, 0], tr: [0, 44, 0], kl: [0.3, 0, 1], kr: [-0.3, 0, 1], gp: [-6, 7, 6.4], gr: [78, 0, 0], el: [1, -0.6, 0], er: [-1, -0.6, 0], lp: [0.3, 1, 0], wind: [0, 0, -0.9], ...o });
const TUMBLE: Pose[] = [
  stoop({ hip: [0, 21.5, 1], hr: [-6, 36, 0], cr: [4, 26, 0], nr: [0, -40, 0], fl: [3, 4, 8], fr: [-3, 9, -14], tl: [0, 0, 0], tr: [0, 56, 0], gp: [-6, 8, 8], gr: [70, 6, 0], lp: [0.5, 1, 0], wind: [0, 0.4, -1], wave: 0.1 }),
  tuck(20.5, 98, { cr: [0, 22, 0], nr: [0, 8, 0], fl: [3, -21, -3], fr: [-3, -17, -10], tl: [0, 60, 0], tr: [0, 60, 0], wind: [0, 0.5, -1.2], wave: 0.3 }),
  tuck(25, 154, { fl: [3, -16, 6], fr: [-3, -18, 3], wind: [0, 0.9, -0.6], wave: 0.5 }),
  tuck(13.4, 208, { wind: [0, 1, 0], wave: 0.65 }),
  tuck(7, 262, { wind: [0, 0.8, 0.6], wave: 0.8 }),
  tuck(9, 316, { cr: [0, 36, 0], nr: [0, 10, 0], wind: [0, 0.2, 0.9], wave: 0.95 }),
  stoop({ hip: [0, 15.6, 0], hr: [0, 16, 0], cr: [0, 18, 0], nr: [0, -38, 0], fl: [3.8, 4, 8], fr: [-3.4, 6, -9], tl: [0, 0, 0], tr: [0, 66, 0], kr: [-0.2, -0.4, 1], gp: [-5.6, 6, 7], gr: [60, -6, 0], lp: [0.6, 1, 0], wind: [0, 0.3, -0.7], wave: 0.2 }),
  stoop({ hip: [0, 22.6, 1], hr: [-4, 18, 0], cr: [6, 14, 0], nr: [0, -40, 0], fl: [3.4, 4, 9], fr: [-3.4, 5, -9], tl: [0, 0, 0], tr: [-6, 34, 0], gp: [-5.6, 5.6, 7], gr: [58, -12, 0], lp: [0.3, 1, 0], wind: [0, 0.1, -0.6], wave: 0.5 }),
];

// ---- Treffer: rechte Schulter, linke Schulter, Bauch
const HIT_R = stoop({ hip: [0.8, 26.4, -3.6], hr: [-46, -8, 6], cr: [-24, -10, 9], nr: [34, 4, 16], gp: [-8, 8, 4], gr: [34, -10, 30], hurt: 2, lp: [0.9, 1.4, 0], wind: [0.2, 0.5, 0.9], wave: 0.2 });
const HIT_L = stoop({ hip: [-0.8, 26.4, -3.6], hr: [38, -8, -6], cr: [26, -10, -9], nr: [-30, 4, -16], gp: [-5, 7, 7], gr: [70, 6, -10], hurt: 2, lp: [0.9, 1.4, 0], wind: [-0.2, 0.5, 0.9], wave: 0.6 });
const HIT_G = stoop({ hip: [0, 23.6, -5], hr: [-10, 14, 0], cr: [-2, 38, 0], nr: [8, -14, -8], gp: [-5.6, 2.6, 8], gr: [48, 34, 0], hurt: 2.2, lp: [1, 1.4, 0], wind: [0, 0.8, 0.6], wave: 0.4 });

// ---------------------------------------------------------------- Sterben

const DEAD: Part = { ...LIMP, el: [1, 0, -0.4], er: [-1, 0, -0.4], lp: [0.8, 0, 0], lr: [0, 0, 0] };
/** Die Augen verlöschen nicht gleich */
const DIM: Part = { ...DEAD, off: 0, lp: [0.7, 0.7, 0] };
/** Rücklings, den Finger noch am Abzug: Die letzte Garbe geht in die Decke */
const BACK: Key[] = [
  [0, pose(HIT_R, { spray: 0.4, hurt: 2.4 })],
  [1.2, pose({ hip: [0.4, 25.4, -6.4], hr: [-12, -26, 4], cr: [-6, -16, 4], nr: [2, 20, 8], fl: [4.4, 8, 6], fr: [-4.6, 4, -8], tl: [12, -26, 0], tr: [-24, 6, 0], gm: 1, gp: [-6, 12, 6], gr: [14, -52, 0], lp: [0.9, 1.6, 0], lr: [0, 0, 0], hurt: 2.6, spray: 0.9, wind: [0.2, 0.7, 1.1], wave: 0.1 })],
  [2.4, pose({ hip: [0, 16.4, -13], hr: [-10, -56, 3], cr: [0, -12, 0], nr: [0, 22, 10], fl: [5, 14, 4], fr: [-4.8, 6, -1], tl: [14, -58, 0], tr: [-20, -26, 0], gm: 1, gp: [-6, 10, 7], gr: [10, -78, 0], lp: [1, 1.4, 0], lr: [0, 0, 0], hurt: 2.8, spray: 1.3, wind: [0.1, 1.2, 0.6], wave: 0.5 })],
  [3.6, pose({ hip: [0, 5.6, -15], hr: [-10, -86, 0], cr: [0, -3, 0], nr: [0, 12, 0], fl: [6, 17, 6], fr: [-5, 11, 5], tl: [14, -78, 0], tr: [-20, -70, 0], gm: 1, gp: [-7, 9, 6], gr: [-8, -84, 0], lp: [0.6, 1, 0], lr: [0, 0, 0], hurt: 2.8, wind: [0, 1, 0.1], wave: 0.8 })],
  [4.8, pose({ hip: [0, 6.2, -15], hr: [-10, -84, 0], cr: [0, 5, 0], nr: [0, 16, 0], fl: [7, 7, 7], fr: [-7, 5, 4], tl: [24, -80, 0], tr: [-34, -76, 0], ...DIM, gp: [-19, 7, -20], gr: [-40, -20, 60], hl: [16, 9, -24], hd: [-19, 4, -30], hurt: 2.8, wind: [0.2, 0, 0], wave: 0.8 })],
  [6.4, pose({ hip: [0, 4.4, -15], hr: [-10, -89, 0], cr: [0, -1, 0], nr: [36, 2, 0], fl: [8.4, 3, 8], fr: [-7.2, 4, -2], tl: [40, -82, 0], tr: [-44, -60, 0], kl: [0.7, 0, 0.6], kr: [-0.5, 0, 1], ...DEAD, gp: [-22, 1.7, -20], gr: [-60, 0, 88], hl: [18, 2, -22], hd: [-16, 2, -38], hurt: 2.8, wind: [0.4, -0.3, -0.2], wave: 0.9 })],
];
/** Auf den Knien: er stützt sich auf die Waffe, der Kopf sinkt – und der Schädel fällt herunter und rollt davon. Der Rest bleibt knien. */
const KNELT: Part = { hip: [0, 14.6, -3.4], hr: [0, 8, 0], cr: [0, 26, 0], fl: [5.4, 4, 8.6], fr: [-5.4, 3.4, -13], tl: [10, 0, 0], tr: [-8, 84, 0], kl: [0.3, 0.4, 1], kr: [-0.3, -0.5, 1], gm: 2, gp: [-1, 25, 12.6], gr: [4, 84, 4], al: 0, ar: 1, hl: [2.4, 17, 14], hd: [-3, 24, 12], el: [1, -0.2, 0.1], er: [-1, -0.2, 0.1], lp: [0.3, 1, 0], lr: [0, 0, 0], hurt: 2.6 };
const KNEEL: Key[] = [
  [0, pose(HIT_G, { spray: 0.4, hurt: 2.4 })],
  [1.4, stoop({ hip: [0, 21, -3], hr: [0, 8, 2], cr: [2, 26, 0], nr: [0, 4, 6], fl: [5, 4, 5], fr: [-5, 4, -7], tr: [-14, 24, 0], gm: 2, gp: [-3, 29, 12], gr: [10, 60, 0], hurt: 2.6, spray: 0.7, lp: [0.8, 1, 0], wind: [0, 0.3, 0.2], wave: 0.3 })],
  [2.8, pose(KNELT, { nr: [0, 0, 4], lp: [0.6, 1.2, 0], wind: [0, 0.5, 0], wave: 0.5 })],
  [4.4, pose(KNELT, { cr: [0, 16, 0], nr: [0, -30, -6], lp: [1, 1.8, 0], wind: [0, 0.1, 0.1], wave: 0.8 })],
  [5.8, pose(KNELT, { cr: [0, 28, 0], nr: [0, 26, 6], lp: [0.3, 0.6, 0], wind: [0, 0, 0], wave: 1 })],
  [7, pose(KNELT, { cr: [0, 30, 0], nr: [0, 40, 14], lp: [0.5, 0.4, 0], wind: [0, 0, 0], wave: 1.1 })],
];
const ROLLING: Pose[] = [
  [4.6, 26, 13, 20, 50],
  [7.4, 14, 15.6, 40, 100],
  [10, 5.2, 17.4, 60, 150],
  [12.6, 7.8, 18.8, 80, 210],
  [15, 5.2, 19.8, 50, 280],
  [17, 5.2, 20.4, 20, 324],
  [17.8, 5.2, 20.6, -6, 338],
].map(([x, y, z, a, b], i) => pose(KNELT, { cr: [0, 30, 0], stowed: 1, lp: [x, y, z], lr: [a, 8 - i * 4.4, b], off: i > 5 ? 1 : 0, wind: [0, 0, 0], wave: 1.1 + i * 0.04 }));
/** Herumgerissen: es dreht ihn einmal um sich selbst, die Waffe fliegt davon */
const SPUN: Key[] = [[0, pose(HIT_R, { spray: 0.5, hurt: 2.6 })], ...SPIN.map(([t, q]): Key => [t, pose(q, { ...(t < 5.4 ? DIM : DEAD), hurt: 2.8 })])];
/** Kopfschuss: Der Schädel zerspringt, aber der Rest weiß es noch nicht – er taumelt und feuert, wohin die Waffe gerade zeigt */
const STAGGER: Key[] = [
  [0, brace({ hip: [0, 25, -3], hr: [-20, -10, 4], cr: [-10, -14, 6], gr: [10, -20, 0], stowed: 2, spray: 0.4, wind: [0, 0.6, 0.8], wave: 0.1 })],
  [1.5, brace({ hip: [1.4, 25, -4], hr: [-50, -4, 8], cr: [-20, -4, 8], gr: [-46, -16, 0], fl: [6, 5, 3], fr: [-6, 4, -8], stowed: 2, spray: 0.9, wind: [0.6, 0.3, 0.4], wave: 0.5 })],
  [3, brace({ hip: [-1.6, 23.4, -3], hr: [10, 4, -8], cr: [20, 6, -10], gr: [52, -34, 0], fl: [5, 4, 7], fr: [-7, 6, -3], stowed: 2, spray: 1.3, wind: [-0.6, 0.3, 0.3], wave: 1 })],
  [4.2, brace({ hip: [0, 21, -2], hr: [-6, 14, 4], cr: [0, 26, 6], gr: [10, 30, 0], fl: [5, 4, 7], fr: [-5, 6, -8], tr: [-20, 40, 0], stowed: 2, wind: [0, 0.4, 0], wave: 1.4 })],
];

function moves(): Partial<Record<MoveName, Move>> {
  const still = spent(0);
  const many = (n: number, f: (t: number, i: number) => Part): Pose[] => Array.from({ length: n }, (_, i) => pose(f(i / (n - 1), i)));
  const roof = film(BACK, [0, 0.6, 1.2, 1.8, 2.4, 3, 3.6, 4.2, 4.8, 5.6, 6.4]);
  for (const [i, f] of [[1, 2], [2, 1], [3, 3], [5, 1]]) roof[i] = pose(roof[i], { fire: f });
  // (shells = seit so vielen Bildern fliegen die Stücke des Schädels)
  const wild = film(STAGGER, [0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2]).map((q, i) => ({ ...q, shells: i }));
  for (const [i, f] of [[1, 1], [2, 2], [3, 3], [4, 1]]) wild[i] = pose(wild[i], { fire: f });
  return {
    wache: { dirs: 8, poses: [0, 1, 2, 3, 4, 5].map(guard) },
    gehen: { dirs: 8, poses: eight(trudge) },
    rennen: { dirs: 8, poses: eight(run) },
    bereit: { dirs: 3, poses: [spent(0), spent(0.6), spent(1), spent(0.4)] },
    zielen: { dirs: 3, poses: [SKID, SWUNG, between(SWUNG, RACK, 0.6), RACK, pose(RACK, { slide: 0, lp: [0.05, 1.6, 0] }), AIMED, pose(AIMED, { gr: [0.6, -3.6, 0], lp: [0.12, 2.4, 0], wave: 0.95 })] },
    feuer: { dirs: 3, poses: Array.from({ length: 12 }, (_, i) => blaze(i)) },
    rolle: { dirs: 5, poses: TUMBLE },
    treffer: { dirs: 8, poses: [pose(HIT_R, { spray: 0.5 }), between(HIT_R, still, 0.5), pose(HIT_L, { spray: 0.5 }), between(HIT_L, still, 0.5), pose(HIT_G, { spray: 0.5 }), between(HIT_G, still, 0.5)] },
    todR: { dirs: 5, poses: roof },
    todK: { dirs: 5, poses: [...film(KNEEL, [0, 0.7, 1.4, 2.1, 2.8, 3.6, 4.4, 5.1, 5.8, 6.4, 7]), ...ROLLING] },
    todD: { dirs: 5, poses: film(SPUN, [0, 0.7, 1.4, 2.1, 2.9, 3.7, 4.4, 5, 5.7, 6.4]) },
    // (er steht noch einen Augenblick, dann hält ihn nichts mehr)
    todS: { dirs: 5, poses: many(14, (t, i) => ({ ...HIT_G, solo: 3, slide: Math.max(0, t * 1.12 - 0.12), hurt: 0, spray: i < 4 ? 0.2 + 0.3 * i : 0, lp: [0.6, 1.4 * (1 - t), 0], off: i > 12 ? 1 : 0, wind: [0, 1 - t, 0.3 * (1 - t)], wave: t * 0.5 })) },
    todM: { dirs: 5, poses: [...wild, ...many(9, (t, i) => ({ ...wild[6], solo: 3, shells: 7 + i, slide: 0.1 + 0.9 * t, spray: 0, wind: [0, 1 - t, 0], wave: 1.4 + t * 0.3 }))] },
    todX: { dirs: 5, poses: many(14, (_, i) => ({ ...HIT_G, solo: 5, slide: 0.35 + i, hurt: 0, lp: [0.8, 1.5 - i * 0.12, 0], off: i > 9 ? 1 : 0, spray: i < 4 ? 0.4 + i * 0.4 : 0, wind: [0, 0.6, 0], wave: i * 0.2 })) },
  };
}

export const GERIPPE = new Figur('kn', { rennen: 1.95, gehen: 0.66 }, moves, dress);
