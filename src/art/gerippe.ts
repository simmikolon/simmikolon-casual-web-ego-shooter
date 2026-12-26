// Das Gerippe: ein Skelett mit einem Maschinengewehr, sonst nichts. Keine Rüstung, kein Helm, kein Tuch. Was an ihm auffällt, sind drei Dinge:
//
// 1. Der Käfig. Vier dicke Rippenbögen je Seite, unten offen, dahinter ist es schwarz, und mitten darin steht das Rückgrat. Jede Rippe ist ein
//    eigener Bogen (rib), keine Zeichnung auf einem Körper: Man sieht wirklich hinein.
// 2. Der Schädel. Kantige Stirn, eingefallene Schläfen, große Zähne in einem Kiefer, der immer ein Stück offen steht. Hinten ist er
//    eingeschlagen; von dort laufen Sprünge über das ganze Dach, und durch das Loch glimmt, was vorn in den Augen brennt.
// 3. Das Maschinengewehr, fast so lang wie seine Beine: ein gelochter Mantel, vorn ein Trichter mit gezacktem Rand, darunter ein Zweibein, und
//    aus der linken Seite hängt der Gurt bis an die Knie. Der dreht sich beim Hängen: Auch wenn der Lauf auf einen zeigt, liegen die Patronen quer.
//
// Fleisch hängt nur noch an Rumpf und Beinen: Fetzen von den Rippen und vom Becken, zwei Sehnen in der offenen Taille, der linke Oberschenkel,
// die rechte Wade. Der Schädel ist blank.
//
// Es ist aus Stücken gebaut wie der Wiedergänger (Piece, Place): Wie es steht, sagt das Skelett (figur.ts), wie es liegt, sagt HEAP, dazwischen
// liegt ein Sturz. Was in der Pose frei wird, heißt hier: lp = [so weit steht der Kiefer offen (0..1), so hell brennen die Augen (0 = aus,
// 1 = wie immer, 2 = gleich schießt es), so weit ist das Zweibein gespreizt]. slide = so weit hat es den Spannhebel zurückgezogen – oder, wo es
// zerfällt (solo ≥ 3), wie weit. stowed = 1: der Schädel ist ab und liegt bei lp, gedreht um lr; 2: es hat ihn zerschlagen. worn = 1:
// angeschlagen – der Unterkiefer ist weg, über dem linken Auge klafft ein Loch, zwei Rippen sind gebrochen, eine baumelt noch an einer Sehne, und
// das Fleisch ist fast ganz herunter. solo = 1: nur der Kiefer, wie er davonfliegt (bei gp, gedreht um gr); 3: es zerfällt, 5: es sprengt es.
// shells: so heiß ist die Mündung (0..1) – oder, ist der Schädel zerschlagen, seit so vielen Bildern fliegen seine Stücke.
import { emi, ramp, type Col } from '../gfx/pix';
import {
  armAxes, at, bones, eight, Figur, film, LIMP, loop, pose, RUN, SPIN, spray, TAU, toss, WALK, between,
  type Bones, type Build, type Key, type Move, type MoveName, type Part, type Pose,
} from './figur';
import { add, along, len, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type V3 } from './puppe';
import { low } from './tuch';
import { spin, swing, type Place } from './wiedergaenger';

const BONE = ramp('#15110d', '#33291d', '#5f5138', '#94845f', '#c4b58c', '#ebdfb8');
/** ... und was länger in der Erde lag: Arme, Becken, Beine */
const DUST = ramp('#130f0b', '#2b2118', '#524329', '#80704a', '#ad9b6e', '#d6c698');
const MEAT = ramp('#200406', '#4c0a0f', '#821819', '#b62c26', '#dd5a45', '#f7a48a');
const GUN = ramp('#07080b', '#12161c', '#212832', '#36404c', '#526070', '#7b8a98', '#b9c6ce');
const RUST = ramp('#160a07', '#33170e', '#5c2b17', '#8f4a24', '#c4743a', '#f0ac62');
const WOOD = ramp('#0e0906', '#21160f', '#3b281a', '#5a4029', '#80603e');
const BRASS: Col[] = ramp('#2f1c08', '#75501a', '#b9842b', '#ecbd4e', '#fff0a6');
/** in den Höhlen, zwischen den Rippen */
const VOID: Col = 0x070405;
const DARK: Col[] = [VOID, VOID];
/** Risse und Sprünge: fast schwarz, aber warm */
const CRACK: Col = 0x1c130c;
/** Einschüsse in Knochen: ein Loch mit dunklem Rand */
const HOLE: Col[] = ramp('#050303', '#0e0606', '#1f0c0c', '#371513');
/** die Augen, vom Rand zum Kern */
const EYE: Col[] = [emi('#7c0604'), emi('#cf1409'), emi('#ff2410'), emi('#ff4a22'), emi('#ff9a54')];

const K = 1.36;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
/** der Schädel ist eine Spur zu groß: man soll ihn lesen können */
const S = K * 1.18;
const h = (x: number, y: number, z: number): V3 => [x * S, y * S, z * S];
const ID: M3 = rot(0, 0, 0);
const BUILD: Build = { k: K, hip: [6, -1.6, 0], shoulder: [11.6, 24, -0.8], left: [0.6, 8.4, 15.4], right: [-0.2, -3.4, -1.8], knee: 2.4, hand: 2.2, arm: 1.08 };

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
  gun: [0, 1, 11],
};
/** So dick ist es: so hoch bleibt seine Mitte über dem Boden */
const THICK: Record<Piece, number> = { hip: 2.6, chest: 4.8, head: 4.8, jaw: 1, armL: 1.3, foreL: 1.3, armR: 1.3, foreR: 1.3, legL: 1.7, shinL: 1.4, legR: 1.6, shinR: 1.8, gun: 2.6 };

/** ein Knochen, der dorthin zeigt */
const lie = (c: V3, dir: V3, front: V3 = [0, 1, 0.1]): [V3, M3] => [v(...c), along([0, 0, 0], dir, front)];
/** Der Haufen, in den es zerfällt: Der Brustkorb liegt auf dem Rücken, die Knochen kreuz und quer, der Schädel ist nach vorn gerollt und sieht einen an. Die Waffe liegt daneben. */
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
  gun: [v(-20, 2.4, 4), rot(40, 0, 84)],
};
const centre = (n: Piece, p: Place): V3 => add(p.o, turn(p.m, CENTER[n]));
const placed = (n: Piece, c: V3, m: M3): Place => ({ m, o: sub(c, turn(m, CENTER[n])) });

/** Es zerfällt: wann jedes Stück loslässt und wie lange es fällt (0..1 = der ganze Sturz). Die Knie zuerst, der Schädel zuletzt. */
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

/** Es sprengt es: jedes Stück fliegt seine Bahn und bleibt liegen (t in Bildern) */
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

/** Zickzack zwischen -1 und 1 */
const zig = (x: number): number => Math.abs((((x % 2) + 2) % 2) - 1) * 2 - 1;
/** Licht in drei Stufen: So sieht ein Knochen gezeichnet aus und nicht gesprenkelt */
const carve = (s: Spot): void => {
  s.l = s.l < 0.14 ? 0.1 : s.l < 0.32 ? 0.2 : s.l < 0.52 ? 0.42 : s.l < 0.7 ? 0.6 : s.l < 0.9 ? 0.75 : 0.9;
};
/** ... und in zweien, für alles, was nur drei, vier Punkte breit ist: eine helle Seite, eine dunkle, dazwischen eine Kante */
const halve = (s: Spot): void => {
  s.l = s.l < 0.2 ? 0.2 : s.l < 0.5 ? 0.4 : s.l < 0.86 ? 0.75 : 0.9;
};
/** Wo ist an einem Glied von a nach b oben? (im Raum des Glieds; das Licht soll auf jeder Rippe oben liegen) */
const upOn = (a: V3, b: V3, front: V3, m: M3): ((s: Spot) => number) => {
  const A = along(a, b, front);
  const [x, y, z] = A.map((q) => q[0] * m[1][0] + q[1] * m[1][1] + q[2] * m[1][2]);
  return (s) => s.nx * x + s.ny * y + s.nz * z;
};
/**
 * Ein Röhrenknochen von der Länge L und dem Halbmesser r: Licht- und Schattenseite, ein langer Riss, eine Kerbe mit hellem Rand, zu den
 * Gelenken hin Dreck. from = so weit vom oberen Ende beginnt dieses Stück (er besteht aus zweien)
 */
const bony =
  (seed: number, L: number, r: number, from = 0) =>
  (s: Spot): Col | void => {
    const y = from + s.y,
      t = y / L,
      a = Math.atan2(s.nx, s.nz);
    halve(s);
    // vorn läuft ein Grat hinunter
    if (Math.abs(s.nx) < 0.24 && s.nz > 0) s.l += 0.16;
    const c = -0.5 + 1.1 * noise(seed, 1),
      t0 = 0.2 + 0.24 * noise(seed, 2);
    if (r > 1.5 && t > t0 && t < t0 + 0.24 && Math.abs(a - c - 0.22 * zig(y * 0.34)) * r < 0.6) return CRACK;
    const n = (0.62 + 0.2 * noise(seed, 3)) * L,
      side = noise(seed, 4) > 0.5 ? 1 : -1;
    if (a * side > 0 && a * side < 1.3 && Math.abs(y - n) < 1) s.l = 0.2;
  };
/** Muskel ohne Haut: Stränge längs, auf der Lichtseite glänzt es nass */
const flesh =
  (seed: number, r = 3) =>
  (s: Spot): void => {
    const a = Math.atan2(s.nx, s.nz) * r + 0.7 * Math.sin(s.y * 0.35 + seed);
    const u = (((a / 2.6 + seed * 0.37) % 1) + 1) % 1;
    s.l = s.l < 0.3 ? s.l * 0.8 : Math.min(0.72, s.l);
    if (u < 0.3) s.l -= 0.24;
    else if (u > 0.55 && u < 0.85 && s.l > 0.6 && zig(s.y * 0.3 + seed) > 0) s.l += 0.22;
  };
/** ein Gelenkkopf */
const knob = (s: Spot): void => carve(s);

/** ein langer Knochen: in der Mitte schlank, an den Enden je zwei dicke Knorren */
function shaft(p: Puppet, a: V3, b: V3, r: number, front: V3, group: number, seed: number): void {
  const L = len(sub(b, a)),
    c = mix(a, b, 0.5);
  p.limb(a, c, r * 1.3 * K, r * 0.86 * K, front, DUST, { group, tex: bony(seed, L, r * K) });
  p.limb(c, b, r * 0.86 * K, r * 1.3 * K, front, DUST, { group, tex: bony(seed, L, r * K, L / 2) });
  const m = armAxes(a, b, front);
  for (const e of [a, b]) for (const s of [-1, 1]) p.ball(m, e, v(s * r * 0.95, 0, 0), v(r * 1.25, r * 1.4, r * 1.45), DUST, { group, tex: knob });
}
/** Fleisch an einem Knochen, von t0 bis t1: unten zerfranst, und an einer Seite (gap = Winkel) ist es offen bis auf den Knochen */
function strip(p: Puppet, a: V3, b: V3, t0: number, t1: number, r0: number, r1: number, front: V3, gap: number, wide: number, group: number, seed: number): void {
  const L = len(sub(b, a)) * (t1 - t0);
  p.limb(mix(a, b, t0), mix(a, b, t1), r0 * K, r1 * K, front, MEAT, {
    group,
    clip: (x, y, z) => {
      const w = Math.atan2(x, z);
      const d = Math.abs(Math.atan2(Math.sin(w - gap), Math.cos(w - gap)));
      return d > wide + 0.3 * zig(y * 0.3 + seed) && y < L * (0.86 + 0.16 * zig(w * 1.7 + seed));
    },
    tex: flesh(seed, r0 * K),
  });
}
/**
 * Ein Fetzen, der herunterhängt: n Stücke der Länge l, r = halbe Breite. Er ist flach, an den Rändern ausgerissen, unten gespalten, und er dreht
 * sich beim Hängen. Je weiter unten, desto später kommt er nach – und desto weiter schlägt er aus
 */
function shred(p: Puppet, q: Pose, a: V3, n: number, l: number, r: number, ph: number, group: number): void {
  const side = (i: number): V3 => {
    const w = ph * 0.9 + i * 0.42 + 0.3 * Math.sin(q.wave * TAU - i + ph);
    return [Math.cos(w), 0.12, Math.sin(w)];
  };
  const wide = (i: number): number => r * K * (1.25 - 0.55 * (i / n));
  for (let i = 0; i < n; i++) {
    const u = Math.sin(q.wave * TAU - i * 0.9 + ph),
      w = Math.cos(q.wave * TAU - i * 0.9 + ph * 1.3);
    const g = 0.2 + 0.12 * i;
    const d = norm(add([g * u, -1, g * 0.7 * w], mul(q.wind, 0.5 + 0.12 * i)));
    const b = low(add(a, mul(d, l * K)), 0.7);
    const A = mul(side(i), wide(i)),
      B = mul(side(i + 1), wide(i + 1));
    // (ein Strang in der Mitte: So bleibt auch von der Kante her etwas zu sehen)
    p.limb(a, b, 0.62 * K, (i === n - 1 ? 0.4 : 0.56) * K, [0, 0, 1], MEAT, { group, tex: (t) => void (t.l = t.l > 0.6 ? 0.86 : 0.5) });
    p.cloth(sub(a, A), sub(b, B), add(a, A), add(b, B), MEAT, {
      group,
      clip: (x, y) => Math.abs(y - 0.5) < 0.42 + 0.1 * zig(x * 1.6 + i * 1.3 + ph + (y > 0.5 ? 0.7 : 0)) && !(i === n - 1 && x > 0.35 && Math.abs(y - 0.62) < (x - 0.35) * 0.4),
      tex: (t) => void (t.l = (t.y < 0.3 ? 0.62 : t.y < 0.52 ? 0.74 : 0.42) + (t.l > 0.5 ? 0.06 : -0.12)),
    });
    a = b;
  }
}

// ---------------------------------------------------------------- Es wird zusammengesetzt

/** Wo jedes Stück sitzt, solange es steht. */
function stand(q: Pose, B: Bones): Record<Piece, Place> {
  const [L, R] = B.arms,
    [l, r] = B.legs;
  const fw = turn(B.C, [0, 0, 1]);
  const bone = (a: V3, b: V3, front: V3): Place => ({ m: armAxes(a, b, front), o: a });
  // (der Hals ist lang, und er trägt den Kopf vor der Brust: Beim Rennen soll das Gesicht nicht zwischen den Rippen versinken)
  const head: Place = q.stowed === 1 ? placed('head', v(...q.lp), rot(...q.lr)) : { m: B.N, o: add(B.neck, turn(B.C, v(0, 4, 2.6))) };
  const gape = q.stowed === 1 ? 0.3 : q.lp[0];
  return {
    hip: { m: B.H, o: B.hip },
    chest: { m: B.C, o: B.waist },
    head,
    jaw: { m: times(head.m, rot(0, 1 + 32 * gape, 0)), o: at(head.m, head.o, h(0, 3.2, -0.5)) },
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
  if (q.solo === 1) {
    // nur, was ihm abreißt: der Kiefer, ein Zahn und ein Splitter vom Schädeldach
    const m = rot(...q.gr),
      o = v(...q.gp);
    p.floor = true;
    mandible(p, { m, o: add(o, turn(m, h(0, 2.4, -1.8))) });
    const chip = (k: V3, r: V3, w: number): void => p.ball(rot(w, w * 1.7, 0), low(v(...k), 0.8), [0, 0, 0], h(...r), BONE, { group: 95 + r[0], tex: knob });
    chip(q.hl, [0.6, 1.1, 0.5], q.wave * 400);
    chip(q.hd, [2.6, 0.9, 2.1], q.wave * 300);
    chip(add(q.hd, [-4 - 5 * q.wave, -3 * q.wave, 3]), [1.2, 0.7, 0.8], q.wave * 500);
    return p;
  }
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
  else if (q.stowed !== 1) p.ball(P.chest.m, P.chest.o, v(0, 18.4, -1.4), v(1.6, 1.1, 1.6), BONE, { group: 78, tex: knob });
  if (q.stowed !== 2) skull(p, P.head, q.off ? 0 : q.stowed === 1 ? 0.6 : q.lp[1], worn);
  if (q.stowed === 2) shatter(p, q.shells, worn);
  else if (!worn) mandible(p, P.jaw);
  p.muzzle = gun(p, P.gun, q, apart);
  if (q.fire) p.flame = { at: p.muzzle, dir: turn(P.gun.m, [0, 0, 1]), size: 15 + (q.fire % 2) * 4, shape: (q.fire - 1) % 3 };

  // ---- Was es trifft: ein Loch im Knochen, Splitter, Fetzen
  const hit = at(P.chest.m, P.chest.o, v(-2.4, 12, 4.6));
  if (q.hurt > 0) p.wounds.push({ at: hit, r: q.hurt }, { at: at(P.chest.m, P.chest.o, v(-2, 12, -4.4)), r: q.hurt * 0.7 });
  if (q.spray > 0) {
    spray(p, P.chest.m, hit, 0.5 + q.spray * 0.8, 12);
    splinters(p, P.chest.m, hit, q.spray);
  }
  return p;
}

/** Wo eben noch der Schädel war, hängen einen Augenblick lang nur die beiden Augen; seine Stücke fliegen und bleiben liegen (t in Bildern) */
function shatter(p: Puppet, t: number, worn: boolean): void {
  const from = v(0.6, 52, -2);
  const lit = 1.6 - t * 0.34;
  if (lit > 0.1) for (const s of [1, -1]) p.ball(ID, add(from, h(s * 1.95, 0, 3)), [0, 0, 0], h(0.6 + lit * 0.24, 0.6 + lit * 0.24, 0.8), EYE, { group: 82, tex: (o) => EYE[Math.max(0, Math.min(4, Math.floor((o.f - 0.5) * 3.2 + lit * 1.4)))] });
  const shard = (i: number, vel: V3, r: number, spinning: V3, draw: (m: M3, o: V3) => void): void => {
    const o = toss(from, mul(vel, K), r * S, t + 0.6);
    const a = 1 - o.k;
    draw(rot(spinning[0] * a + i * 80, spinning[1] * a, spinning[2] * a), o.at);
  };
  const inside = (m: M3, o: V3, r: V3, clip: (x: number, y: number, z: number) => boolean): void => p.ball(m, o, [0, 0, 0], mul(r, 0.86), BONE, { group: 85, clip, tex: () => VOID });
  // das Schädeldach, eine Seite, das Gesicht mit der Zahnreihe, der Kiefer und zwei Brocken
  shard(0, [-3.4, 7.4, -3], 2, [200, 520, 90], (m, o) => {
    const clip = (_x: number, y: number, z: number): boolean => y > (0.6 + 0.7 * zig(z * 0.4)) * S;
    p.ball(m, o, [0, 0, 0], h(4.1, 3.6, 4.6), BONE, { group: 86, clip, tex: (s) => (carve(s), Math.abs(s.x / S - 0.4 * zig(s.z * 0.7)) < 0.36 ? CRACK : undefined) });
    inside(m, o, h(4.1, 3.6, 4.6), clip);
  });
  shard(1, [4.2, 5.2, -2.4], 1.4, [-300, 380, 200], (m, o) => p.ball(m, o, [0, 0, 0], h(1.2, 2.8, 3), BONE, { group: 87, clip: (_x, y, z) => y > (-1.2 + 1.2 * zig(z * 0.5)) * S, tex: knob }));
  shard(2, [1.4, 3.4, 3.4], 1.8, [120, -400, -60], (m, o) => {
    p.ball(m, o, [0, 0, 0], h(2.9, 1.8, 2), BONE, { group: 88, clip: (_x, y) => y < 1.3 * S, tex: knob });
    p.ball(m, o, h(0, 0.3, 1.7), h(0.75, 0.9, 0.6), DARK, { group: 89, tex: () => VOID });
    teeth(p, m, o, -1.8, 2.7, -0.6, 2.7, 1, 88, 1);
  });
  if (!worn) shard(3, [-2.2, 1.6, 4], 1, [-160, 300, 40], (m, o) => mandible(p, { m, o: add(o, turn(m, h(0, 1.8, -2.2))) }));
  shard(4, [-5, 3.6, 0.6], 0.8, [400, 200, 100], (m, o) => p.ball(m, o, [0, 0, 0], h(1.3, 0.8, 1.6), BONE, { group: 89, tex: knob }));
  shard(5, [5.4, 6.4, 1.2], 0.7, [300, -300, 100], (m, o) => p.ball(m, o, [0, 0, 0], h(1.5, 0.7, 1.1), BONE, { group: 89, tex: knob }));
}

/** Splitter: Stücke von Rippen wirbeln davon, dazwischen ein Fetzen Fleisch */
function splinters(p: Puppet, C: M3, from: V3, k: number): void {
  for (let i = 0; i < 7; i++) {
    const a = i * 2.2 + 0.4,
      r = (15 + 14 * k) * (0.7 + 0.5 * noise(i, 31));
    const c = low(add(from, turn(C, [Math.cos(a) * r, Math.sin(a) * r * 0.8 - 6 * k * k, 3 + 6 * noise(i, 32) * k])), 1);
    const d = turn(rot(i * 70 + k * 200, i * 50 + k * 260, 0), [0, i % 3 === 2 ? 2.2 : 3, 0]);
    const raw = i % 3 === 2;
    p.limb(add(c, d), sub(c, d), raw ? 2 : 1.3, raw ? 1.1 : 0.8, [0, 0, 1], raw ? MEAT : BONE, { group: 90 + i, tex: (t) => void (t.l += 0.26) });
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
    // ---- Oberschenkel; links hängt noch Fleisch daran, rechts nur ein Streifen
    shaft(p, U.o, kn, 1.3, fu, g, 1 + s);
    if (!worn) {
      if (left) strip(p, U.o, kn, 0.12, 0.7, 2.5, 1.8, fu, -0.7, 0.8, g, 3);
      shred(p, q, at(U.m, U.o, [(left ? 1.4 : -1.6) * K, lu * (left ? 0.56 : 0.34), 1.4 * K]), left ? 3 : 2, 2.4, 1, 0.4 + s, g + 3);
    } else if (left) strip(p, U.o, kn, 0.1, 0.34, 2.4, 1.6, fu, -0.6, 1.3, g, 3);
    // ---- Knie
    p.ball(U.m, kn, v(0, 0, 1.6), v(1.9, 2.1, 1.3), DUST, { group: g + 1, tex: (t) => void (carve(t), (t.l += 0.06)) });
    // ---- Unterschenkel: Schienbein und Wadenbein, dazwischen sieht man hindurch; rechts sitzt noch die Wade
    shaft(p, D.o, an, 1.2, fd, g + 1, 5 + s);
    p.limb(add(D.o, turn(D.m, v(3.1 * s, 1.6, -0.8))), add(an, turn(D.m, v(2.6 * s, -1.4, -0.4))), 0.74 * K, 0.7 * K, fd, DUST, { group: g + 2, tex: (t) => void (halve(t), (t.l -= 0.14)) });
    if (!left) {
      const back = turn(D.m, v(-0.6, 0, -1.2));
      strip(p, add(D.o, back), add(an, back), 0.08, worn ? 0.3 : 0.7, worn ? 1.9 : 2.7, 1.3, fd, 0.2, worn ? 1.2 : 0.7, g + 2, 7);
      if (!worn) shred(p, q, at(D.m, D.o, [-1.6 * K, ld * 0.5, 0.6]), 2, 2.2, 0.95, 1.6, g + 3);
    }
    // ---- Fuß: Ferse, Mittelfuß, Zehen
    const F: M3 = apart ? swing(T, [mul(D.m[0], -1), mul(D.m[1], -1), D.m[2]], clamp01(q.slide * 3)) : T;
    p.ball(F, an, v(0, -1.7, -1.2), v(1.6, 1.5, 2.2), DUST, { group: g + 4, tex: knob });
    for (const x of [-1.5, 0, 1.5]) {
      const m = low(at(F, an, v(x * 1.2, -2.5, 4)), 1);
      p.limb(at(F, an, v(x * 0.7, -1.2, 0.6)), m, 0.95 * K, 0.8 * K, F[1], DUST, { group: g + 4, tex: (o) => (carve(o), o.t > 0.84 ? void (o.l -= 0.34) : undefined) });
      p.limb(m, low(at(F, an, v(x * 1.45, -3, 6.8 - Math.abs(x) * 0.5)), 0.8), 0.78 * K, 0.6 * K, F[1], DUST, { group: g + 5, tex: knob });
    }
  }
}

/** Becken: zwei Schaufeln mit hellem Kamm, das Kreuzbein, unten zwei Ringe, durch die man hindurchsieht */
function hips(p: Puppet, q: Pose, P: Record<Piece, Place>, worn: boolean, apart: boolean): void {
  const { m, o } = P.hip;
  const fw = m[2];
  for (const s of [1, -1]) {
    const M = times(m, rot(s * 26, -8, -s * 20));
    p.ball(M, at(m, o, v(s * 3.3, 1.6, -0.6)), [0, 0, 0], v(3.2, 3.2, 1.3), DUST, {
      group: 1,
      tex: (t) => {
        carve(t);
        // vorn die flache Mulde der Schaufel, hinten ein Sprung
        if (t.nz > 0 && Math.hypot(t.x / K + 0.2 * s, t.y / K - 0.2) < 1.7) t.l -= 0.24;
        if (t.nz < 0 && Math.abs(t.x / K - 0.5 * zig(t.y * 0.45)) < 0.42) return CRACK;
      },
    });
    const crest = [v(s * 1.6, 3, -2.4), v(s * 4.6, 4, -0.9), v(s * 6, 2.6, 1), v(s * 5.6, 0.4, 1.7)].map((c) => at(m, o, c));
    for (let i = 0; i < 3; i++) p.limb(crest[i], crest[i + 1], 0.9 * K, 0.9 * K, fw, DUST, { group: 1, tex: (t) => void (carve(t), (t.l += 0.1)) });
    const ring = [v(s * 4.6, -0.8, 1.4), v(s * 0.7, -1.6, 2.7), v(s * 1.1, -3.6, 2), v(s * 3.4, -4.4, 0.4), v(s * 4.6, -1.4, 0)].map((c) => at(m, o, c));
    for (let i = 0; i < 4; i++) p.limb(ring[i], ring[i + 1], 0.95 * K, 0.95 * K, fw, DUST, { group: 1, tex: knob });
  }
  p.ball(m, o, v(0, -0.4, -0.6), v(3.4, 2.8, 1), DARK, { group: 2, tex: () => VOID });
  // Kreuzbein und Steiß: hinten sitzt darin eine Reihe Löcher
  p.ball(m, o, v(0, 0.8, -2.1), v(2.2, 3.2, 1.3), DUST, { group: 3, tex: (t) => (carve(t), t.nz < 0 && Math.abs(Math.abs(t.x) - 1.1 * K) < 0.8 && zig(t.y * 0.42 + 0.4) > 0.2 ? CRACK : undefined) });
  p.limb(at(m, o, v(0, -1.8, -2.5)), at(m, o, v(0, -4.4, -1.8)), 1.05 * K, 0.6 * K, m[0], DUST, { group: 3, tex: (t) => (carve(t), zig(t.y * 0.6) > 0.5 ? void (t.l -= 0.26) : undefined) });
  // ---- was vorn und hinten herunterhängt
  if (!apart || q.slide < 0.5) {
    shred(p, q, at(m, o, v(-2.6, -0.6, 3)), worn ? 2 : 4, 2.4, 1.5, 0, 5);
    if (!worn) {
      shred(p, q, at(m, o, v(4.4, -0.6, 2)), 3, 2.3, 1.1, 2.4, 5);
      shred(p, q, at(m, o, v(2.4, 0.6, -3.2)), 3, 2.4, 1.15, 2, 4);
    }
  }
}

/** Ein Rippenbogen von vorn nach hinten: Höhe vorn, halbe Breite, Tiefe vorn und hinten, und wo er vorn anfängt (die unteren sind frei) */
const RIBS: [number, number, number, number, number][] = [
  [15.4, 5.8, 4, -3.4, 0.9],
  [11.7, 7.2, 5.1, -4.3, 0.9],
  [8, 7.6, 5.2, -4.5, 2.7],
  [4.3, 6.8, 4.2, -4.1, 4.2],
];
function rib(p: Puppet, m: M3, o: V3, i: number, s: number, group: number, snap: boolean): void {
  const [y, w, f, b, x0] = RIBS[i];
  const way = [
    v(s * x0, y + 0.3, x0 > 1 ? f * Math.sqrt(1 - (x0 / w) ** 2) + 0.3 : f), v(s * w * 0.62, y - 0.7, f * 0.84), v(s * w * 0.92, y - 1.3, f * 0.42), v(s * w, y - 0.9, -0.6),
    v(s * w * 0.8, y + 0.5, b * 0.76), v(s * w * 0.38, y + 1.5, b), v(s * 0.8, y + 1.9, b + 0.6),
  ];
  if (x0 > w * 0.6) way.splice(1, 1);
  // (gebrochen: vorn fehlt das meiste, der Stumpf ist spitz)
  if (snap) way.splice(0, way.length - 5);
  const r = [0.92, 0.92, 0.92, 0.9, 0.88, 0.84, 0.84];
  for (let j = 0; j < way.length - 1; j++) {
    const tip = j === 0 && (snap || x0 > 1);
    const a = at(m, o, way[j]),
      b = at(m, o, way[j + 1]),
      up = upOn(a, b, m[2], m);
    p.limb(a, b, (tip ? (snap ? 0.5 : 0.8) : r[j]) * K, r[j + 1] * K, m[2], BONE, {
      group,
      tex: (t) => {
        // oben die Lichtkante, unten der Schatten: So bleibt jede Rippe für sich
        const u = up(t);
        t.l = (u > 0.35 ? 0.9 : u > -0.4 ? 0.74 : 0.42) - (t.l < 0.3 ? 0.18 : 0);
        if (tip && t.t < 0.2) t.l = 0.9;
      },
    });
  }
}

/** Rückgrat und Brustkorb. Man sieht hinein: hinten das Rückgrat, sonst nichts. */
function chest(p: Puppet, q: Pose, P: Record<Piece, Place>, worn: boolean, apart: boolean): void {
  const { m, o } = P.chest;
  const fw = m[2],
    side = m[0];
  // ---- das Rückgrat bis ins Becken (liegt es in Stücken, bleibt es am Brustkorb hängen): Wirbel mit Querfortsätzen, hinten eine Reihe Dornen
  const top = at(m, o, v(0, 6.4, -1.6)),
    root = apart ? at(m, o, v(0, 0.6, -1.4)) : at(P.hip.m, P.hip.o, v(0, 3.4, -1.4));
  const link = (c: V3, i: number, low1: number): void => {
    p.ball(m, c, [0, 0, 0], v(1.9, 1.05, 1.7), BONE, { group: 20 + (i & 1), tex: (t) => void (carve(t), (t.l += t.y > 0 ? 0.1 : -0.16)) });
    for (const s of [1, -1]) p.limb(c, low(add(c, turn(m, v(s * 3, 0.3, -0.8))), low1), 0.75 * K, 0.6 * K, fw, BONE, { group: 20 + (i & 1), tex: knob });
    p.limb(c, low(add(c, turn(m, v(0, -0.9, -3.4))), low1), 0.95 * K, 0.6 * K, side, BONE, { group: 20 + (i & 1), tex: (t) => void (carve(t), (t.l += 0.1)) });
  };
  for (let i = 0; i < 3; i++) link(low(mix(root, top, (i + 0.4) / 3), 1.6), i, 0.8);
  for (let i = 0; i < 4; i++) {
    const c = at(m, o, v(0, 8.2 + i * 2.9, -3.4 - (i === 1 || i === 2 ? 0.5 : 0)));
    p.limb(c, at(m, o, v(0, 7 + i * 2.9, -6.4 + (i === 3 ? 0.8 : 0))), 1.25 * K, 0.65 * K, side, BONE, { group: 20 + (i & 1), tex: (t) => void (carve(t), (t.l += 0.08)) });
  }
  // ---- drinnen: schwarz, und in der Mitte läuft das Rückgrat weiter
  p.ball(m, o, v(0, 10.4, -1), v(6.3, 7.2, 2.4), DARK, {
    group: 23,
    tex: (t) => {
      const x = Math.abs(t.x) / K,
        y = (t.y / K + 20) / 2.8;
      if (t.nz < 0.1 || x > 2.9) return VOID;
      const u = y - Math.floor(y);
      if (x < 1.5) return u < 0.3 ? VOID : BONE[t.x < 0.5 ? (u > 0.7 ? 4 : 3) : 2];
      return u > 0.4 && u < 0.8 ? BONE[1] : VOID;
    },
  });
  // ---- die Rippen; angeschlagen sind auf seiner Linken zwei gebrochen
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) rib(p, m, o, i, s, 24, worn && s > 0 && (i === 1 || i === 2));
  // das Brustbein ist kurz und unten abgebrochen
  p.limb(at(m, o, v(0, 16.6, 3.6)), at(m, o, v(0.2, 10.9, 5.5)), 1.35 * K, 0.9 * K, fw, BONE, { group: 24, tex: (t) => (carve(t), t.t > 0.36 && t.t < 0.5 ? void (t.l -= 0.3) : void (t.l += 0.06)) });
  // ---- Schultern: Schlüsselbeine, hinten die Schulterblätter
  for (const s of [1, -1]) {
    p.limb(at(m, o, v(s * 0.9, 17, 3.7)), at(m, o, v(s * 4.6, 18.4, 3)), 0.95 * K, 0.9 * K, fw, BONE, { group: 25, tex: knob });
    p.limb(at(m, o, v(s * 4.6, 18.4, 3)), at(m, o, v(s * 8.4, 18, 0)), 0.9 * K, 1.15 * K, fw, BONE, { group: 25, tex: knob });
    const M = times(m, rot(s * 16, 8, s * 14));
    p.ball(M, at(m, o, v(s * 5, 13.4, -4.9)), [0, 0, 0], v(3.1, 4.4, 1), BONE, {
      group: 26,
      clip: (x, y) => y > (Math.abs(x) - 2.4 * K) * 1.8 - 0.6 * K,
      tex: (t) => {
        carve(t);
        const x = (t.x / K) * s,
          y = t.y / K;
        // der Grat quer über das Blatt, darunter eine Mulde – auf seiner Linken ein Loch
        if (Math.abs(y - 1.9 - x * 0.24) < 0.5) t.l += 0.24;
        else if (y > 0.4 && y < 1.5) t.l -= 0.22;
        if (s > 0 && Math.hypot(x + 0.2, y + 1) < 0.95 + 0.2 * zig(Math.atan2(y + 1, x) * 2)) return VOID;
      },
    });
    p.limb(at(m, o, v(s * 3.2, 15.8, -5.2)), at(m, o, v(s * 8.4, 17.6, -1)), 0.95 * K, 1.15 * K, fw, BONE, { group: 26, tex: knob });
  }
  if (apart && q.slide > 0.6) return;
  // ---- Fleisch: Sehnen in der offenen Taille, Fetzen von den Rippen, hinten hängt ein Lappen vom Schulterblatt
  if (!apart) {
    const cord = (a: V3, b: V3, r: number, belly: number, g: number): void => {
      const A = at(m, o, a),
        Z = at(P.hip.m, P.hip.o, b),
        M = add(mix(A, Z, 0.5), turn(m, v(0, 0, belly)));
      p.limb(A, M, r * K, r * 0.72 * K, fw, MEAT, { group: g, tex: flesh(g, 2) });
      p.limb(M, Z, r * 0.72 * K, r * K, fw, MEAT, { group: g, tex: flesh(g, 2) });
    };
    if (!worn) {
      cord(v(5.4, 4.4, 2), v(4.6, 3.4, 0.6), 1.3, 0.3, 28);
      cord(v(-6, 4.4, -0.6), v(-4.6, 3.4, -0.6), 1.2, 0, 30);
    } else cord(v(5.4, 5, 1.6), v(4.6, 3.2, 0.6), 0.95, 0, 28);
  }
  if (!worn) {
    shred(p, q, at(m, o, v(4.6, 11.4, 5.9)), 4, 2.4, 1.5, 0.3, 31);
    shred(p, q, at(m, o, v(-4.6, 7.8, 5.6)), 3, 2.3, 1.4, 3.3, 32);
    shred(p, q, at(m, o, v(-5, 11, -5.6)), 4, 2.5, 1.35, 2.2, 34);
    // (eine Bahn Muskel vom Schulterblatt zur Seite: von hinten sein roter Fleck)
    p.limb(at(m, o, v(-3.4, 15, -5.4)), at(m, o, v(-6.8, 7.4, -3)), 1.7 * K, 1.2 * K, mul(fw, -1), MEAT, { group: 34, tex: flesh(4, 2.6) });
    return;
  }
  shred(p, q, at(m, o, v(-4.6, 8, 5.6)), 5, 2.4, 1.3, 3.3, 32);
  // die gebrochene Rippe hängt noch an einer Sehne und schlenkert
  const u = Math.sin(q.wave * TAU + 1),
    a = at(m, o, v(5.4, 9.6, 3.6)),
    b = low(add(a, mul(norm(add([0.3 * u, -1, 0.3], mul(q.wind, 0.4))), 3.4 * K)), 1),
    d = mul(norm(add([0.5 * u + 0.25, -1, 0.2], mul(q.wind, 0.6))), 3 * K);
  p.limb(a, b, 0.6 * K, 0.5 * K, fw, MEAT, { group: 35, tex: (t) => void (t.l += 0.16) });
  p.limb(b, low(add(b, d), 1), 0.95 * K, 0.95 * K, fw, BONE, { group: 36, tex: halve });
  p.limb(low(add(b, d), 1), low(add(b, add(mul(d, 1.8), v(-1.2, 0, 1))), 1), 0.95 * K, 0.5 * K, fw, BONE, { group: 36, tex: halve });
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
    p.ball(U.m, U.o, [0, 0, 0], v(2, 2, 2), DUST, { group: g, tex: knob });
    shaft(p, U.o, el, 1.12, fu, g, 11 + s);
    p.ball(U.m, el, v(0, 0, -0.5), v(1.6, 1.6, 1.7), DUST, { group: g + 1, tex: knob });
    // Elle und Speiche, dazwischen ein Spalt
    const L = len(sub(hand, F.o));
    for (const x of [-1.25, 1.25]) p.limb(at(F.m, F.o, v(x * 0.8, 0.4, 0)), at(F.m, hand, v(x * 0.9, -0.6, 0)), 0.9 * K, 0.84 * K, ff, DUST, { group: g + 2 + (x > 0 ? 1 : 0), tex: bony(13 + s + x, L, 0.9 * K) });
    // ---- die Hand
    p.ball(F.m, hand, v(0, 0.6, 0), v(2, 1.8, 1.3), DUST, { group: g + 4, tex: knob });
    for (const x of [-1.65, -0.1, 1.45]) {
      const a = at(F.m, hand, v(x, 1.8, 0.2)),
        b = low(at(F.m, hand, v(x * 1.15, 3.7, 1.4)), 0.8),
        c = low(at(F.m, hand, v(x * 0.95, 2.5, 3.1)), 0.8);
      p.limb(a, b, 0.8 * K, 0.76 * K, ff, DUST, { group: g + 5, tex: knob });
      p.limb(b, c, 0.74 * K, 0.55 * K, ff, DUST, { group: g + 5, tex: (t) => void (carve(t), (t.l -= 0.12)) });
    }
    p.limb(at(F.m, hand, v(-1.6 * s, 0.6, 0.6)), low(at(F.m, hand, v(-2 * s, 2.3, 2.5)), 0.8), 0.76 * K, 0.6 * K, ff, DUST, { group: g + 6, tex: knob });
  }
}

/** Der Hals: vier Wirbel im Schatten, damit sich der Kiefer davor abhebt */
function neck(p: Puppet, body: Place, head: Place): void {
  const a = at(body.m, body.o, v(0, 16.8, -1.8)),
    b = at(head.m, head.o, h(0, 3.4, -2.2));
  for (let i = 0; i < 4; i++) {
    const c = mix(a, b, (i + 0.4) / 4);
    p.ball(body.m, c, [0, 0, 0], v(1.75, 0.95, 1.7), BONE, { group: 77 + (i & 1), tex: (t) => void (carve(t), (t.l = t.l * 0.7 - 0.04)) });
    p.limb(c, add(c, turn(body.m, v(0, -0.3, -2.8))), 0.8 * K, 0.6 * K, body.m[0], BONE, { group: 77 + (i & 1), tex: knob });
  }
}

/** Zähne auf einem Bogen: je einer ein kleiner Quader, also von jeder Seite zu sehen. y = ihre Mitte, (rx, rz) = der Bogen um z0; gone = der wievielte fehlt */
function teeth(p: Puppet, m: M3, o: V3, y: number, rx: number, z0: number, rz: number, tall: number, group: number, gone: number): void {
  [-96, -58, -19, 19, 58, 96].forEach((a, i) => {
    if (i === gone) return;
    const r = (a * Math.PI) / 180;
    const t = tall * (1 - 0.18 * noise(i, y));
    p.box(times(m, rot(a, 0, 0)), at(m, o, h(rx * Math.sin(r), y + (tall - t) * Math.sign(y), z0 + rz * Math.cos(r))), [0, 0, 0], h(0.56, t * 0.92, 0.45), BONE, { group: group + (i & 1), tex: (s) => BONE[s.l > 0.3 ? 5 : 4] });
  });
}

/** Der Schädel. lit = so hell brennen die Augen */
function skull(p: Puppet, { m, o }: Place, lit: number, worn: boolean): void {
  const paint =
    (cx: number, cy: number, cz: number) =>
    (t: Spot): Col | void => {
      const x = t.x / S + cx,
        y = t.y / S + cy,
        z = t.z / S + cz;
      carve(t);
      // ---- hinten: eingeschlagen. Ein Loch mit gezacktem Rand, darin glimmt es, und von dort laufen Sprünge weg
      if (z < -1.6) {
        const dx = x - 0.7,
          dy = y - 6.7,
          d = Math.hypot(dx, dy),
          a = Math.atan2(dy, dx);
        const r = 1.7 + 0.42 * zig((a / Math.PI) * 5);
        if (d < r) return lit > 0.05 && d < r - 0.75 ? EYE[d < 0.6 && lit > 1.3 ? 1 : 0] : VOID;
        if (d < r + 0.4) t.l += dy < 0 ? 0.3 : -0.2;
        for (const A of [2.7, 1.15, -0.5, -2.1]) {
          const e = a - A - 0.2 * zig(d * 0.9);
          if (d < 4.6 && Math.abs(Math.atan2(Math.sin(e), Math.cos(e))) * d < 0.46) return CRACK;
        }
      }
      // ---- oben: der große Sprung von der rechten Braue über das Dach, und die Kranznaht
      if (y > 7 && z > -2.4) {
        const e = x + 1.5 - 0.55 * zig(z * 0.62 + y * 0.3);
        if (Math.abs(e) < 0.45) return CRACK;
        if (e > 0.4 && e < 0.95) t.l += 0.16;
      }
      // ---- Schläfen: eingefallen, mit einer harten Kante nach oben
      if (Math.abs(x) > 2.7 && z > -0.8 && z < 2.7 && y < 7.6 && y > 4.4) t.l = Math.min(t.l * 0.6, 0.4);
      else if (Math.abs(x) > 2.7 && z > -1.2 && z < 2.9 && y >= 7.6 && y < 8.2) t.l += 0.14;
      if (worn) {
        // links oben fehlt ein Stück vom Dach; darin glimmt es
        const d = Math.hypot(x - 2.2, y - 9, (z - 2.2) * 0.7);
        const r = 2.3 + 0.45 * zig(Math.atan2(y - 9, x - 2.2) * 1.7);
        if (d < r) return lit > 0.05 && d < 1.2 ? EYE[0] : VOID;
        if (d < r + 0.45) t.l += 0.24;
      }
    };
  // ---- Hirnschädel und die kantige Stirn davor
  p.ball(m, o, h(0, 7.1, -0.8), h(4.45, 3.75, 4.6), BONE, { group: 80, tex: paint(0, 7.1, -0.8) });
  p.box(times(m, rot(0, -10, 0)), at(m, o, h(0, 8.2, 1.5)), [0, 0, 0], h(3, 1.3, 1.75), BONE, { group: 80, tex: paint(0, 8.2, 1.5) });
  p.ball(m, o, h(0, 4.4, -0.8), h(2.8, 1.8, 2.8), BONE, { group: 80, tex: (t) => void (carve(t), (t.l -= 0.2)) });
  // ---- Gesicht: Oberkiefer, Nasenbein, Nasenloch
  p.ball(m, o, h(0, 4, 1.5), h(2.6, 1.9, 2.6), BONE, { group: 80, tex: knob });
  p.box(m, o, h(0, 3.5, 2.7), h(2.1, 0.8, 1.1), BONE, { group: 80, tex: knob });
  p.limb(at(m, o, h(0, 6.8, 3.7)), at(m, o, h(0, 5, 4.2)), 0.55 * S, 0.45 * S, m[2], BONE, { group: 80, tex: (t) => void (t.l += 0.16) });
  for (const s of [1, -1]) p.ball(m, o, h(s * 0.42, 4, 3.8), h(0.52, 0.95, 0.5), DARK, { group: 81, tex: () => VOID });
  p.ball(m, o, h(0, 0.9, 0.5), h(2.4, 2.1, 2.8), DARK, { group: 79, tex: () => VOID });
  teeth(p, m, o, 2.05, 2.55, 0.6, 3.1, 1, 84, 1);
  for (const s of [1, -1]) {
    // die Höhle, darüber der Brauenbogen (innen tief, außen hoch: der böse Blick), darunter Wangenbein und Jochbogen
    p.ball(m, o, h(s * 1.95, 5.5, 2.2), h(1.75, 1.85, 1.8), DARK, { group: 81, tex: () => VOID });
    p.limb(at(m, o, h(s * 0.5, 7, 3.9)), at(m, o, h(s * 3.6, 8.1, 2)), 0.7 * S, 0.6 * S, m[2], BONE, { group: 80, tex: (t) => void (carve(t), (t.l += 0.14)) });
    p.limb(at(m, o, h(s * 3.8, 7.6, 1.6)), at(m, o, h(s * 3.7, 4.4, 1.7)), 0.5 * S, 0.55 * S, m[2], BONE, { group: 80, tex: knob });
    p.ball(m, o, h(s * 3, 3.7, 2.4), h(1.4, 0.85, 1.3), BONE, { group: 80, tex: (t) => void (carve(t), (t.l += 0.08)) });
    p.limb(at(m, o, h(s * 3.6, 4, 1.8)), at(m, o, h(s * 4.2, 4.5, -1.8)), 0.62 * S, 0.5 * S, m[2], BONE, { group: 83, tex: (t) => void (carve(t), (t.l += 0.1)) });
    // ---- die Augen: rote Glut in der Höhle, und sie steht so weit vorn, dass man sie auch von der Seite sieht
    if (lit > 0.05) {
      const r = lit > 1.3 ? 1.05 : 0.84;
      p.ball(m, o, h(s * 1.95, 5.4, 3.7), h(r, r, r), EYE, { group: 82, tex: (t) => EYE[Math.max(0, Math.min(4, Math.floor((t.f - 0.5) * 3.2 + lit * 1.4)))] });
      // (in der kleinen Fassung verlöre es sich zwischen zwei Bildpunkten: so bleibt mindestens einer)
      p.drops.push({ at: at(m, o, h(s * 1.95, 5.4, 4.1)), size: 1, hide: true, far: true, col: EYE[lit > 1.3 ? 3 : lit > 0.8 ? 2 : 1] });
      p.glow.push(at(m, o, h(s * 1.95, 5.4, 4.5)));
    }
  }
}

/** Der Unterkiefer: breit und eckig, mit eigenen Zähnen (o = sein Gelenk) */
function mandible(p: Puppet, { m, o }: Place): void {
  for (const s of [1, -1]) {
    p.limb(at(m, o, h(s * 3, 0.4, -0.6)), at(m, o, h(s * 2.7, -3.3, 0.2)), 0.68 * S, 0.76 * S, m[2], BONE, { group: 87, tex: knob });
    p.limb(at(m, o, h(s * 2.7, -3.4, 0.3)), at(m, o, h(s * 1.1, -4.1, 3.3)), 0.76 * S, 0.8 * S, m[2], BONE, { group: 87, tex: (t) => void (carve(t), (t.l += 0.04)) });
  }
  // das Kinn: ein Klotz mit einer Kerbe in der Mitte
  p.box(m, o, h(0, -4.2, 3.4), h(1.6, 0.8, 0.75), BONE, { group: 87, tex: (t) => (carve(t), Math.abs(t.x) < 0.3 * S && t.y < 0.2 ? void (t.l -= 0.4) : void (t.l += 0.06)) });
  teeth(p, m, o, -3, 2.3, 0.7, 3, 0.8, 88, 4);
}

/** Das Maschinengewehr: Griff im Ursprung, der Lauf zeigt nach +z. Gibt die Mündung zurück. */
const BORE = 2.6;
function gun(p: Puppet, { m: G, o: g }: Place, q: Pose, apart: boolean): V3 {
  const o = (x: number, y: number, z: number): V3 => at(G, g, [x, y, z]);
  /** so heiß ist die Mündung (0..1) */
  const hot = apart || q.stowed ? 0 : q.shells;
  /** Stahl mit blanken Kanten; wo es lange nass lag, ist er rostig (Flecken mit festem Rand, kein Rauschen) */
  const steel =
    (seed: number, rust: number) =>
    (t: Spot): void => {
      const n = Math.sin(t.z * 0.55 + seed) + Math.sin(t.y * 0.8 + t.x * 0.6 + seed * 2.3);
      t.l = 0.22 + t.l * 0.8;
      if (n > 2 - rust) {
        t.ramp = RUST;
        t.l += 0.1;
      }
    };
  // ---- Gehäuse und Deckel
  p.box(G, g, [0, 1.8, 3.4], [2.7, 3.3, 9], GUN, {
    group: 60,
    tex: (t) => {
      steel(1, 0.5)(t);
      if (Math.abs(t.nx) > 0.5) {
        // das Auswurffenster, eine lange Rille, Nieten, unten eine Schattenkante
        if (t.z > 0 && t.z < 5 && t.y > -0.2 && t.y < 2) return void ((t.ramp = q.fire ? BRASS : GUN), (t.l = q.fire ? 0.7 : 0));
        if (t.y > 2.3) t.l += 0.26;
        else if (t.y < -2) t.l -= 0.2;
        else if (Math.abs(t.y + 1) < 0.5) t.l -= 0.24;
        if (Math.abs(t.z + 5.6) < 0.8 && Math.abs(t.y - 0.8) < 0.8) t.l += 0.34;
      } else if (t.nz > 0.5) t.l += 0.14;
    },
  });
  p.box(G, g, [0, 5.7, 4.6], [2.1, 1, 6], GUN, { group: 61, tex: (t) => (steel(2, 0.3)(t), void (t.l += t.ny > 0.5 ? (Math.abs(t.z) > 5 ? 0 : 0.2) : 0.04)) });
  p.box(G, g, [0, 7.4, -0.2], [1.5, 1.2, 0.7], GUN, { group: 61, tex: (t) => (Math.abs(t.x) < 0.55 && t.y > -0.2 ? VOID : void (t.l += 0.14)) });
  // ---- der Mantel um den Lauf, gelocht; vorn ein Bund, der Trichter und die Mündung mit gezacktem Rand
  p.tube(G, g, [0, BORE, 21], 3, 8.6, GUN, {
    group: 62,
    tex: (t) => {
      const a = (Math.atan2(t.x, t.y) / TAU) * 6 + 20,
        z = t.z / 5 + 20 + (Math.floor(a) & 1) * 0.5;
      const u = (a - Math.floor(a) - 0.5) * 3.1,
        w = (z - Math.floor(z) - 0.5) * 5;
      steel(4, 0.55)(t);
      if (Math.abs(t.z) < 8 && Math.hypot(u, w * 0.75) < 1.25) return void ((t.ramp = GUN), (t.l = 0));
      if (Math.abs(t.z) < 8 && Math.hypot(u, w * 0.75) < 1.8 && u < 0) t.l += 0.18;
    },
  });
  p.tube(G, g, [0, BORE, 30], 3.7, 1.1, GUN, { group: 63, tex: (t) => (steel(5, 0)(t), void (t.l += 0.16)) });
  for (let i = 0; i < 4; i++) p.tube(G, g, [0, BORE, 31.6 + i], 2.3 + i * 0.7, 0.6, i > 1 ? RUST : GUN, { group: 64, tex: (t) => void (t.l += i > 1 ? 0.1 : -0.08) });
  p.tube(G, g, [0, BORE, 37], 5, 1.5, RUST, {
    group: 64,
    tex: (t) => {
      const r = Math.hypot(t.x, t.y),
        a = Math.atan2(t.y, t.x);
      if (t.nz > 0.7) {
        if (r < 2.4) return q.fire ? 0xffd488 : VOID;
        // ein heller Ring um ein schwarzes Loch, nur außen ein paar Scharten: So erkennt man die Mündung auch, wenn sie auf einen zeigt. Sie ist
        // ausgeglüht – und nach ein paar Schüssen glüht sie wieder
        if (r > 4.1 && zig((a / Math.PI) * 3.5 + 0.3) < -0.45) return RUST[1];
        if (hot > 0.1 && r < 3.2 + 1.3 * hot) return EYE[hot > 0.6 ? 4 : hot > 0.3 ? 3 : 2];
        return RUST[t.y > -1.6 ? 5 : 4];
      }
      if (zig((a / Math.PI) * 5) < -0.2 && t.z > -0.6) t.l -= 0.34;
      else t.l += 0.12;
    },
  });
  // Korn: zwei Ohren, dazwischen ein Stift
  for (const s of [1, -1]) p.limb(o(s * 1, 5.4, 29.6), o(s * 2.4, 8.4, 29.6), 0.85, 0.7, G[2], GUN, { group: 65, tex: (t) => void (t.l += 0.2) });
  p.limb(o(0, 5.4, 29.6), o(0, 7.6, 29.6), 0.7, 0.6, G[2], GUN, { group: 65 });
  // Tragegriff
  for (const z of [11.6, 17.4]) p.limb(o(0, 5.4, z), o(0, 9.2, z), 0.8, 0.8, G[2], GUN, { group: 66 });
  p.limb(o(0, 9.4, 10.8), o(0, 9.4, 18.4), 1.3, 1.3, G[1], WOOD, { group: 67, tex: (t) => void (carve(t), Math.abs(t.t - 0.3) < 0.08 || Math.abs(t.t - 0.7) < 0.08 ? (t.l -= 0.3) : 0) });
  // Zweibein: gespreizt oder nach hinten geklappt (lp[2])
  const open = apart || q.stowed === 1 ? 0.1 : q.lp[2];
  for (const s of [1, -1]) {
    const e = mix([s * 2.8, -2.2, 13] as V3, [s * 8.4, -9.4, 31.5] as V3, open);
    p.limb(o(s * 1.6, BORE - 2.4, 28.6), o(...e), 1.25, 1.05, G[1], GUN, { group: 68, tex: (t) => void (t.l = t.l > 0.6 ? 0.78 : 0.44) });
    p.limb(o(...e), o(e[0] + s * (0.8 + open), e[1] - open, e[2] - 1.6 + 2.6 * open), 1.4, 1.4, G[1], RUST, { group: 68, tex: (t) => void (t.l += 0.2) });
  }
  // ---- Griff, Abzugsbügel, Kolben: Holz mit einem Sprung, um den ein Draht gewickelt ist, hinten eine Eisenplatte
  p.box(times(G, rot(0, 14, 0)), g, [0, -3.6, -1.6], [1.3, 3.3, 1.7], WOOD, { group: 69, tex: (t) => (Math.abs(t.nx) > 0.5 && zig(t.y * 0.7) > 0.3 ? void (t.l -= 0.2) : void (t.l += 0.06)) });
  p.limb(o(0, -1.2, 4.4), o(0, -3.8, 2.4), 0.7, 0.7, G[0], GUN, { group: 60 });
  p.limb(o(0, -3.8, 2.4), o(0, -3.4, 0), 0.7, 0.7, G[0], GUN, { group: 60 });
  p.limb(o(0, 2.2, -5), o(0, 1.2, -11), 2, 2.2, G[1], WOOD, { group: 70, tex: (t) => (Math.abs(((t.t * 4) % 1) - 0.5) < 0.17 ? void ((t.ramp = GUN), (t.l += 0.2)) : void (t.l += 0.06)) });
  p.box(times(G, rot(0, -8, 0)), o(0, -0.4, -13), [0, 0, 0], [1.7, 3.8, 3.2], WOOD, {
    group: 70,
    tex: (t) => {
      if (Math.abs(t.nx) > 0.5) {
        if (Math.abs(t.y - 0.8 - 0.7 * zig(t.z * 0.7)) < 0.55 && t.z > -2.4) return void (t.l = 0);
        if (t.y > 2.6) t.l += 0.2;
        else if (t.y < -2.6) t.l -= 0.16;
      }
    },
  });
  p.box(times(G, rot(0, -8, 0)), o(0, 0, -16.6), [0, 0, 0], [1.9, 4.1, 0.8], GUN, { group: 71, tex: (t) => (steel(7, 0.8)(t), void (t.l += 0.1)) });
  // ---- Spannhebel, oben links hinter dem Griff: die Hand nimmt ihn mit (slide)
  const pull = apart ? 0 : q.slide * 5.4;
  p.limb(o(1.6, 5.6, 11 - pull), o(3.8, 7.8, 11 - pull), 0.8, 1.3, G[1], GUN, { group: 72, tex: (t) => void (t.l += 0.28) });

  // ---- der Zuführer und daraus der Gurt: Patrone an Patrone, bis an die Knie. Unten schlägt er weiter aus und kommt später nach
  p.box(G, g, [3.6, 2.6, 5.4], [1.4, 1.2, 3.4], GUN, { group: 73, tex: (t) => (steel(9, 0.4)(t), void (t.l += t.ny > 0.5 ? 0.3 : 0.08)) });
  const out = turn(G, [1, 0, 0]);
  const links = apart || q.off ? 8 : 11;
  let a = o(4.2, 2, 5.4);
  for (let i = 0; i < links; i++) {
    const jolt = q.fire ? 0.3 * Math.sin(i * 2.1 + q.fire * 2) : 0;
    const u = Math.sin(q.wave * TAU - i * 0.5) * (0.06 + 0.045 * i) + jolt,
      w = Math.cos(q.wave * TAU - i * 0.5) * (0.05 + 0.03 * i);
    const ground = a[1] < 2;
    const away = i < 3 ? 1.1 - i * 0.42 : 0.03;
    const free: V3 = ground ? [out[0] + 0.3 * zig(i * 0.7), -0.1, out[2] + 0.3] : add(mul(out, away), add([u, i < 1 ? -0.3 : -1, w], mul(q.wind, 0.05 + 0.035 * i)));
    const b = low(add(a, mul(norm(free), 3.1)), 1.3);
    // (sie kommen längs aus der Waffe und drehen sich beim Hängen quer: Von vorn sieht man Patronen und keine Punkte)
    const k = apart ? 0 : clamp01(i / 3);
    let z = add(mul(G[2], 1 - k), mul([G[2][0] < -0.3 ? -1 : 1, 0, 0.35] as V3, k));
    if (ground) z = [z[0], 0, z[2]];
    z = norm(z);
    p.limb(a, b, 0.8, 0.8, G[1], GUN, { group: 76, tex: (t) => void (t.l -= 0.1) });
    p.limb(add(b, mul(z, -3)), add(b, mul(z, 1.6)), 1.15, 1.1, [0, 0, 1], BRASS, { group: 74 + (i & 1), tex: (t) => (t.t < 0.16 ? void (t.l -= 0.3) : t.t > 0.86 ? void (t.l -= 0.36) : void (t.l += t.ny > 0.2 ? 0.26 : 0)) });
    p.limb(add(b, mul(z, 2)), add(b, mul(z, 4)), 0.95, 0.5, [0, 0, 1], RUST, { group: 74 + (i & 1), tex: (t) => void (t.l += 0.2) });
    a = b;
  }
  return o(0, BORE, 39.5);
}

// ---------------------------------------------------------------- Bewegungen

/** Es lauert: vornübergebeugt, die Waffe in beiden Händen quer vor dem Bauch, die Mündung nach unten. Darauf beruht alles, was nicht schießt */
const stoop = (...o: Part[]): Pose =>
  pose(
    {
      hip: [0, 27.4, -0.6],
      hr: [-8, 3, 0],
      cr: [4, 9, 0],
      nr: [4, -16, 0],
      fl: [4.6, 4, 2.6],
      fr: [-4.8, 4, -2],
      tl: [12, 0, 0],
      tr: [-24, 0, 0],
      kl: [0.3, 0, 1],
      kr: [-0.35, 0, 1],
      gp: [-6, 2.8, 6.2],
      gr: [52, 15, 0],
      el: [1, -0.6, -0.5],
      er: [-1, -0.5, -0.7],
      lp: [0.45, 1, 0],
      lr: [0, 0, 0],
      wind: [0, 0, -0.1],
    },
    ...o,
  );

/**
 * Auf Wache (wache 0–5): 0–3 es schwankt, der Kiefer sinkt; 4 es sieht über die Schulter, 5 der Kopf ruckt hoch. Und was es zwischendurch tut (ruf):
 * 6 und 7 klappern, ein Schauer läuft durch alle Knochen; 8 und 9 an der Waffe hinuntersehen und am Spannhebel reißen
 */
const guard = (f: number): Pose => {
  const b = [0, 0.5, 1, 0.5, 0.3, 0.2, 0.2, 0.4, 0.6, 0.5][f];
  const jar = f === 6 ? 1 : f === 7 ? -1 : 0,
    down = f > 7 ? 1 : 0;
  return stoop({
    hip: [0.5 - b * 0.8 + jar * 0.7, 27.6 + b * 0.3 - Math.abs(jar) * 0.8, -0.4],
    hr: [-8 + 3 * jar, 3, 3 * jar],
    cr: [4 + (f === 4 ? 10 : 0) - 7 * jar, 10 - b * 3 + 7 * down, 2 - 3 * b - 6 * jar],
    nr: [f === 4 ? 46 : f === 5 ? -14 : 2 + 9 * jar + 6 * down, f === 5 ? -28 : -12 - 5 * b + 26 * down, f === 4 ? -8 : f === 5 ? 8 : 5 - 6 * b + 13 * jar],
    gp: [-6, 2.4 + 0.4 * b + 1.4 * Math.abs(jar) + 2.6 * down, 6 + down],
    gr: [50 + 5 * jar, 18 - 2 * b - 14 * down, 0],
    slide: f === 9 ? 0.9 : 0,
    lp: [f === 3 ? 0.2 : f === 5 ? 0.8 : f === 6 ? 1 : f === 7 ? 0.05 : 0.4 + 0.4 * b, 1, 0],
    wind: [0.06 * b + 0.3 * jar, 0, -0.06],
    wave: [0, 0.18, 0.38, 0.6, 0.8, 0.95, 0.3, 0.75, 0.2, 0.5][f],
  });
};

/** ... und dabei wirft es den Schädel in den Nacken und reißt das Maul auf */
const rattle = (q: Pose): Pose => pose(q, { nr: [-1.6 * q.nr[0], q.nr[1] - 20, -q.nr[2]], lp: [q.lp[0] > 0.5 ? 1.2 : 0.5, 1.5, 0], cr: [-q.cr[0], q.cr[1] - 8, -q.cr[2]], wave: q.wave + 0.35 });

/** Es geht: eckig, die Knie knicken ein, die Waffe zieht ihn nach vorn */
const trudge = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.05) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  return stoop({
    hip: [0.9 * w, 26.8 - 0.9 * c, 0],
    hr: [-9 * s, 6, 4 * w],
    cr: [13 * s, 9 - 2 * c, -5 * w],
    nr: [-4 * s, -17 + 3 * c, 5 * w],
    fl: [3, L[1], L[0] * 1.15],
    fr: [-3, R[1], R[0] * 1.15],
    tl: [8, L[2], 0],
    tr: [-8, R[2], 0],
    gp: [-6 + 0.5 * s, 2.6 + 0.5 * c, 6.2],
    gr: [52 + 4 * s, 15 + 3 * c, 0],
    lp: [0.42 + 0.16 * c, 1, 0],
    wind: [0.12 * s, 0, -0.34],
    wave: ph,
  });
};

/** Es rennt: tief gebeugt, in langen Sätzen, die Waffe schräg vor den Rippen; bei jedem Schritt schlagen die Zähne aufeinander */
const run = (ph: number): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.cos(ph * TAU);
  return stoop({
    hip: [0.6 * w, 26.2 - 2 * c, 0],
    hr: [-15 * s, 15, 4 * w],
    cr: [26 * s, 9 - 3 * c, -4 * w],
    nr: [-11 * s, -28 + 4 * c, 0],
    fl: [2.6, L[1], L[0] * 1.24],
    fr: [-2.6, R[1], R[0] * 1.24],
    tl: [5, L[2], 0],
    tr: [-5, R[2], 0],
    kl: [0.1, 0, 1],
    kr: [-0.1, 0, 1],
    gp: [-6 + 1.2 * s, 2 + 1.1 * c, 6.8],
    gr: [58 + 5 * s, -12 + 6 * c, 0],
    lp: [0.5 + 0.3 * c, 1, 0],
    wind: [0.16 * s, 0.35, -1.3],
    wave: ph * 2,
  });
};

/**
 * Es läuft im Bogen: Die Beine rennen, wohin sie wollen, Schädel und Lauf bleiben beim Spieler. s = 1: der steht links von ihm, s = -1: rechts –
 * dann liegt die Waffe quer über der Brust, und der linke Arm greift über den eigenen Leib
 */
const flank = (ph: number, s: 1 | -1): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const u = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.cos(ph * TAU);
  return stoop({
    hip: [0.6 * w, 25.8 - 2 * c, 0],
    hr: [s * 14 - 10 * u, 11, 4 * w],
    cr: [s * 34 + 12 * u, 8 - 3 * c, -4 * w],
    nr: [s * 40 - 2 * u, -17 + 4 * c, s * 5],
    fl: [2.8, L[1], L[0] * 1.14],
    fr: [-2.8, R[1], R[0] * 1.14],
    tl: [6, L[2], 0],
    tr: [-6, R[2], 0],
    kl: [0.15, 0, 1],
    kr: [-0.15, 0, 1],
    gm: 1,
    gp: s > 0 ? [-5.4 + 0.8 * u, 3 + 1.1 * c, 6] : [-3.4 + 0.8 * u, 3.4 + 1.1 * c, 7.4],
    gr: s > 0 ? [80 + 4 * u, -2 + 5 * c, 0] : [-62 + 4 * u, 4 + 5 * c, 0],
    el: s > 0 ? [0.8, -0.4, -0.4] : [0.8, -0.6, 0.5],
    er: s > 0 ? [-1, -0.4, -0.5] : [-1, -0.3, -0.7],
    lp: [0.5 + 0.3 * c, 1.1, 0.15],
    wind: [0.16 * u, 0.3, -1.15],
    wave: ph * 2,
  });
};

/**
 * Es wirft sich herum (die Drehung selbst macht das Spiel): Die Hacken rutschen, der Schädel ist schon da, die Brust kommt nach, die Hüfte zuletzt –
 * und alles, was an ihm hängt, fliegt nach außen. s = 1: es dreht sich nach seiner Linken
 */
const wheel = (i: number, s: 1 | -1): Pose => {
  const t = i / 7,
    k = Math.sin(Math.PI * Math.min(1, t * 1.1)),
    w = Math.cos(Math.PI * t);
  const lift = Math.max(0, Math.sin(Math.PI * (t * 1.25 - 0.2)));
  const swing: V3 = [3.4 + 5 * k, 4 + 6 * lift, 5 * w + 4],
    stem: V3 = [3 + 1.4 * k, 4, -7 * w - 1];
  return stoop({
    hip: [-1.6 * s * k, 26 - 5.4 * k, -1.6 * k],
    hr: [-16 * s * k, 10 - 8 * k, s * 13 * k],
    cr: [s * 30 * k, 8 + 4 * k, -s * 6 * k],
    nr: [s * 48 * k, -18 + 4 * k, s * 9 * k],
    fl: s > 0 ? stem : swing,
    fr: s > 0 ? [-swing[0], swing[1], swing[2]] : [-stem[0], stem[1], stem[2]],
    tl: [s > 0 ? 20 : 34 * k, s > 0 ? 0 : 26 * lift, 0],
    tr: [s > 0 ? -34 * k : -20, s > 0 ? 26 * lift : 0, 0],
    kl: [0.5, 0, 1],
    kr: [-0.5, 0, 1],
    gp: [-6 + s * 2 * k, 2.6 + 3 * k, 6.8 + k],
    gr: [58 + s * 18 * k, -12 - 12 * k, s * 8 * k],
    lp: [0.4 + 0.5 * k, 1.2, 0.2 * k],
    wind: [-s * 1.5 * k, 0.55 * k, -1 + 0.8 * k],
    wave: t * 1.4,
  });
};

/** Betäubt: Die Knie schlagen aneinander, der Schädel wackelt lose auf dem Hals, die Waffe schleift am rechten Arm, und alles klappert */
const reel = (ph: number, i: number): Pose => {
  const u = Math.sin(ph * TAU),
    w = Math.cos(ph * TAU),
    j = i & 1 ? 1 : -1;
  return stoop({
    hip: [2.4 * u + 0.5 * j, 24.6 + 1.2 * Math.abs(w), -1.4 * w],
    hr: [10 * w + 4 * j, 2 + 6 * w, 9 * u],
    cr: [-14 * w - 5 * j, 12 + 9 * u, -13 * u - 4 * j],
    nr: [24 * u + 9 * j, 14 * w - 4, 22 * w - 8 * j],
    fl: [5.6 + 0.8 * u, 4 + 1.6 * Math.max(0, w), 3 + 2 * u],
    fr: [-5.6 + 0.8 * u, 4 + 1.6 * Math.max(0, -w), -2 - 2 * u],
    tl: [-14, 0, 0],
    tr: [14, 0, 0],
    kl: [-0.75 + 0.2 * j, 0, 1],
    kr: [0.75 - 0.2 * j, 0, 1],
    al: 0,
    hm: 1,
    hl: [12 + 2.4 * w, 0.6 + 2.6 * u + 0.8 * j, 4 + 4 * u],
    gm: 1,
    gp: [-10.4 - 1.4 * u, -1.6 + 1.6 * w, 4],
    gr: [16 + 10 * u, 52 + 7 * w, 0],
    el: [1, -0.4, -0.5],
    er: [-1, -0.4, -0.6],
    lp: [0.75 + 0.35 * j * w, i % 3 ? 0.9 : 0.35, 0.3],
    wind: [0.5 * u, 0.1, 0.1 * w],
    wave: ph + 0.1 * j,
  });
};

/** Der Anschlag: breitbeinig, den Kolben unter dem Arm, der Lauf zeigt auf einen. Der Kopf bleibt darüber: Man soll die Augen sehen */
const brace = (...o: Part[]): Pose =>
  pose(
    {
      hip: [-0.4, 24.4, -1.4],
      hr: [-32, 6, 0],
      cr: [-10, 9, 2],
      nr: [40, -18, 6],
      fl: [5.4, 4, 9],
      fr: [-6.2, 4, -8.4],
      tl: [6, 0, 0],
      tr: [-46, 0, 0],
      kl: [0.4, 0, 1],
      kr: [-0.6, 0, 1],
      gm: 1,
      gp: [-5.4, 3.6, 5],
      gr: [8, -3, 0],
      el: [0.7, -1, 0],
      er: [-1, -0.3, -0.6],
      lp: [0.45, 1, 1],
      lr: [0, 0, 0],
      wind: [0, 0, -0.1],
    },
    ...o,
  );

// ---- Abbremsen und Anlegen: er rammt die Hacken in den Boden, reißt die Waffe herum, spannt durch – und die Augen glühen auf
const SKID = brace({ hip: [0, 22.6, -5], hr: [-14, -14, 4], cr: [6, 6, -4], nr: [8, 2, 4], fl: [4.4, 4.6, 12], fr: [-5, 4, 2], tl: [6, -26, 0], tr: [-14, -10, 0], gm: 0, gp: [-6, 3, 7], gr: [44, -20, 0], lp: [0.8, 1, 0], wind: [0, 0.5, 1.1], wave: 0.1 });
const SWUNG = brace({ hip: [-0.2, 22.8, -3.6], hr: [-26, -2, 2], cr: [-2, 7, 0], nr: [28, -10, 4], fl: [5.2, 4, 10.4], fr: [-5.8, 4, -5], tl: [6, -8, 0], gp: [-5.8, 4.8, 5.4], gr: [24, -22, 0], lp: [0.4, 1.1, 0.3], wind: [0.4, 0.3, 0.5], wave: 0.4 });
const RACK = brace({ hip: [-0.4, 24, -2], cr: [-16, 7, 2], nr: [44, -15, 10], gp: [-5.4, 4.2, 5.4], gr: [11, -9, 0], slide: 1, lp: [0.7, 1.3, 1], wave: 0.6 });
const AIMED = brace({ lp: [0.4, 2, 1], wave: 0.8 });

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
    cr: [-10 - 5 * b + 5 * j, 8 - 5 * b, 2 + 4 * k],
    nr: [40 + 4 * b - 6 * j, -17 + 3 * b, 6 + 10 * k],
    gp: [-5.4 + 0.4 * j, 3.6 + 0.7 * b, 5 - 2 * b],
    gr: [8 + 5 * j, -3 - 5 * b + 5 * k, 6 * j],
    lp: [hot ? 0.9 + 0.3 * k : 0.3, 2, 1],
    fire: hot ? 1 + ((n * 2 + (n >> 1)) % 3) : 0,
    shells: Math.min(1, i / 11),
    wind: [0.2 * j, 0.1, 0.25],
    wave: n * 0.37 + (hot ? 0 : 0.18),
  });
};

/** Nach dem Feuerstoß: der Lauf sinkt und glüht noch, es hängt über der Waffe; zweimal läuft ein Schauer durch die Knochen (jar) */
const spent = (b: number, jar = 0): Pose =>
  brace({
    hip: [-0.2 + 0.7 * jar, 24.6 + b * 0.4 - Math.abs(jar), -1.2],
    hr: [-26 + 3 * jar, 6, 3 * jar],
    cr: [-6 - 6 * jar, 15 - 4 * b, 2 - 6 * jar],
    nr: [28 + 8 * jar, -14 - 5 * b, 4 - 7 * b + 14 * jar],
    gp: [-5.6, 2 + 0.5 * b + 1.2 * Math.abs(jar), 5.6],
    gr: [18 + 5 * jar, 22 - 3 * b, 0],
    lp: [jar < 0 ? 0.1 : 0.95 - 0.35 * b, 0.9, 1],
    shells: 0.5 - 0.3 * b,
    wind: [0.3 * jar, 0, -0.1],
    wave: b * 0.3 + (jar ? 0.4 + 0.2 * jar : 0),
  });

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

/** Der Kiefer reißt ab: Er überschlägt sich, prallt zweimal auf und kreiselt aus, die Zähne nach oben */
const TORN: Pose[] = [
  [0.5, 49, 5, 0, 20, 0],
  [1.4, 54, 3, 40, 100, 20],
  [2.4, 55, 0, 70, 200, 30],
  [3.4, 50, -3, 100, 300, 10],
  [4.4, 39, -6, 130, 400, 0],
  [5.4, 22, -9, 170, 500, -20],
  [6.2, 4.4, -11, 200, 590, 0],
  [7, 10, -13, 250, 650, 20],
  [7.7, 6.8, -14.6, 310, 700, 14],
  [8.2, 3.4, -15.8, 370, 714, -6],
  [8.6, 3.8, -16.6, 420, 724, 6],
  [8.8, 3.4, -17, 446, 720, 0],
].map(([x, y, z, a, b, c], i) => {
  const k = Math.min(1, i / 8);
  return pose({ solo: 1, off: 1, gp: [x, y, z], gr: [a, b, c], hl: [-2 - 9 * k, Math.max(0.8, 52 + 26 * k - 82 * k * k), 4 + 5 * k], hd: [3 + 10 * k, Math.max(0.8, 60 + 22 * k - 88 * k * k), 2 - 6 * k], wave: k });
});

function moves(): Partial<Record<MoveName, Move>> {
  const still = spent(0);
  const many = (n: number, f: (t: number, i: number) => Part): Pose[] => Array.from({ length: n }, (_, i) => pose(f(i / (n - 1), i)));
  const roof = film(BACK, [0, 0.6, 1.2, 1.8, 2.4, 3, 3.6, 4.2, 4.8, 5.6, 6.4]);
  for (const [i, f] of [[1, 2], [2, 1], [3, 3], [5, 1]]) roof[i] = pose(roof[i], { fire: f });
  // (shells = seit so vielen Bildern fliegen die Stücke des Schädels)
  const wild = film(STAGGER, [0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2]).map((q, i) => ({ ...q, shells: i }));
  for (const [i, f] of [[1, 1], [2, 2], [3, 3], [4, 1]]) wild[i] = pose(wild[i], { fire: f });
  return {
    wache: { dirs: 8, poses: Array.from({ length: 6 }, (_, i) => guard(i)) },
    // (0–3 es klappert, erst den Kopf nach vorn, dann in den Nacken; 4 und 5 der Griff an die Waffe)
    ruf: { dirs: 8, poses: [guard(6), guard(7), rattle(guard(6)), rattle(guard(7)), guard(8), guard(9)] },
    gehen: { dirs: 8, poses: eight(trudge) },
    rennen: { dirs: 8, poses: eight(run) },
    seit: { dirs: 8, poses: [...eight((ph) => flank(ph, 1)), ...eight((ph) => flank(ph, -1))] },
    wirbel: { dirs: 8, poses: [...Array.from({ length: 8 }, (_, i) => wheel(i, 1)), ...Array.from({ length: 8 }, (_, i) => wheel(i, -1))] },
    bereit: { dirs: 3, poses: [spent(0), spent(0.4), spent(0.7), spent(0.7, 1), spent(0.8, -1), spent(1), spent(0.8), spent(0.4)] },
    zielen: { dirs: 3, poses: [SKID, SWUNG, between(SWUNG, RACK, 0.6), RACK, pose(RACK, { slide: 0, lp: [0.2, 1.6, 1] }), AIMED, pose(AIMED, { gr: [8.6, -3.6, 0], lp: [0.5, 2.4, 1], wave: 0.95 })] },
    feuer: { dirs: 3, poses: Array.from({ length: 20 }, (_, i) => blaze(i)) },
    rolle: { dirs: 5, poses: TUMBLE },
    treffer: { dirs: 8, poses: [pose(HIT_R, { spray: 0.5 }), between(HIT_R, still, 0.5), pose(HIT_L, { spray: 0.5 }), between(HIT_L, still, 0.5), pose(HIT_G, { spray: 0.5 }), between(HIT_G, still, 0.5)] },
    taumel: { dirs: 8, poses: Array.from({ length: 8 }, (_, i) => reel(i / 8, i)) },
    hut: { dirs: 5, poses: TORN },
    todR: { dirs: 5, poses: roof },
    todK: { dirs: 5, poses: [...film(KNEEL, [0, 0.7, 1.4, 2.1, 2.8, 3.6, 4.4, 5.1, 5.8, 6.4, 7]), ...ROLLING] },
    todD: { dirs: 5, poses: film(SPUN, [0, 0.7, 1.4, 2.1, 2.9, 3.7, 4.4, 5, 5.7, 6.4]) },
    // (er steht noch einen Augenblick, dann hält ihn nichts mehr)
    todS: { dirs: 5, poses: many(14, (t, i) => ({ ...HIT_G, solo: 3, slide: Math.max(0, t * 1.12 - 0.12), hurt: 0, spray: i < 4 ? 0.2 + 0.3 * i : 0, lp: [0.6, 1.4 * (1 - t), 0], off: i > 12 ? 1 : 0, wind: [0, 1 - t, 0.3 * (1 - t)], wave: t * 0.5 })) },
    todM: { dirs: 5, poses: [...wild, ...many(9, (t, i) => ({ ...wild[6], solo: 3, shells: 7 + i, slide: 0.1 + 0.9 * t, spray: 0, wind: [0, 1 - t, 0], wave: 1.4 + t * 0.3 }))] },
    todX: { dirs: 5, poses: many(14, (_, i) => ({ ...HIT_G, solo: 5, slide: 0.35 + i, hurt: 0, lp: [0.8, 1.5 - i * 0.12, 0], off: i > 9 ? 1 : 0, spray: i < 4 ? 0.4 + i * 0.4 : 0, wind: [0, 0.6, 0], wave: i * 0.2 })) },
  };
}

export const GERIPPE = new Figur('kn', { rennen: 2.42, seit: 2.2, gehen: 0.82 }, moves, dress);
