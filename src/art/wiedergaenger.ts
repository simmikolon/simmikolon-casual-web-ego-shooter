// Der Wiedergänger: ein Ritter, der seine Schlacht verloren hat und es nicht gelten lässt. Rostiger Topfhelm mit Helmbusch, darunter der
// blanke Kiefer; Waffenrock und Umhang in Fetzen, ein gespaltener Schild, in dem noch die Pfeile stecken, ein schartiges Schwert. In
// seinem Brustharnisch klafft das Loch, an dem er gestorben ist, und dahinter glimmt Leichenlicht: das ist alles, was ihn zusammenhält.
//
// Fällt er, fällt er auseinander: jeder Knochen stürzt für sich (solo = 3), der Helm landet obenauf, das Schwert steckt daneben wie ein
// Grabkreuz. Dann zieht das Licht die Knochen wieder hoch (solo = 4) – aber er hat es eilig und setzt sich falsch zusammen: Harnisch,
// Schild und Umhang bleiben liegen, und den Kopf hat er nicht auf dem Hals, sondern am Helmbusch in der Hand. Das ist Pose.worn, und wer so
// aussieht, steht nicht noch einmal auf.
//
// Darum ist er aus Stücken gebaut (Piece): jedes hat einen Ort und eine Drehung (Place). Wie er steht, sagt das Skelett (figur.ts); wie
// er liegt, sagt HEAP; dazwischen liegt ein Sturz.
import { emi, ramp, type Col } from '../gfx/pix';
import {
  armAxes, at, between, bones, eight, Figur, film, kneeAxes, LIMP, loop, pose, RUN, SPIN, spray, TAU, toss, WALK,
  type Bones, type Build, type Key, type Move, type MoveName, type Part, type Pose,
} from './figur';
import { add, along, cross, dot, len, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type V3 } from './puppe';

const IRON = ramp('#07090e', '#121620', '#1f2632', '#313b49', '#4a5766', '#6f7f8c', '#a5b3b9');
const RUST = ramp('#0f0706', '#20100b', '#381b11', '#532a18', '#703c20', '#93552d');
const BONE = ramp('#17130f', '#332a1e', '#5a4c35', '#877756', '#b0a178', '#d6cba4');
/** sein Wappen: gespalten, links Moder, rechts verblichenes Gold */
const TEAL = ramp('#050f0e', '#0a1e1c', '#12312e', '#1c4741', '#2c6158', '#4a8275');
const GOLD = ramp('#130d06', '#291d0d', '#483516', '#6b5523', '#8f7738', '#b39d5c');
/** der Helmbusch: Rosshaar, einmal rot */
const PLUME = ramp('#120406', '#2c090c', '#4e1012', '#771c18', '#9c3222', '#bb5636');
const HIDE = ramp('#0b0807', '#1c1410', '#33261c', '#4d3b2b', '#6b553e');
const WOOD = ramp('#150d08', '#302014', '#523a24', '#765838', '#97784f');
const VOID: Col = 0x05070a;
/** Leichenlicht, vom Rand zum Kern */
const GLOW: Col[] = [emi('#0b3d26'), emi('#1a7a48'), emi('#34c270'), emi('#6bff9f'), emi('#dcffe8')];
/** Einschüsse: dahinter ist es grün */
const HOLE: Col[] = ramp('#04100a', '#0a2718', '#124a2d', '#1d7345', '#34a565', '#5fd68f');
const STEEL_SMEAR: Col[] = [0x26313c, 0x4c5e6c, 0x8ea4ae, 0xdbe9ea],
  LIGHT_SMEAR: Col[] = [emi('#0e4a2d'), emi('#1f8f52'), emi('#46d683'), emi('#b6ffd0')],
  BASH_SMEAR: Col[] = [0x2b2a22, 0x55503a, 0x8a7f55, 0xc7ba86];

const K = 1.17;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
/** der Helm ist groß: man soll ihn auch in der Hand noch lesen können */
const S = K * 1.12;
const h = (x: number, y: number, z: number): V3 => [x * S, y * S, z * S];
const BUILD: Build = { k: K, hip: [3.9, -1.2, 0], shoulder: [8.8, 16, 0], left: [0, 0, 0], right: [0, 0, 0], knee: 2.2, hand: 2, arm: 1.1 };
/** Länge der Klinge ab dem Griff, und wie weit der Kopf am Busch hängt */
const BLADE = 30,
  HANG = 4.6;

// ---------------------------------------------------------------- Stücke

type Piece = 'hip' | 'chest' | 'head' | 'armL' | 'foreL' | 'armR' | 'foreR' | 'legL' | 'shinL' | 'legR' | 'shinR' | 'sword' | 'shield';
const PIECES: Piece[] = ['hip', 'chest', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'legR', 'shinR', 'sword', 'shield'];
/** Achsen und Ursprung eines Stücks; bei Knochen läuft y vom Rumpf weg */
export interface Place {
  m: M3;
  o: V3;
}
/** Länge der Knochen, wenn sie für sich liegen */
const THIGH = 12.9 * K,
  SHIN = 12.6 * K,
  ARM = 11 * K;
/** Wo die Mitte eines Stücks liegt, von seinem Ursprung aus: darum dreht es sich im Fallen */
const CENTER: Record<Piece, V3> = {
  hip: [0, 0, 0],
  chest: v(0, 12, 0),
  head: h(0, 5.8, 0),
  armL: [0, ARM / 2, 0],
  foreL: [0, ARM / 2, 0],
  armR: [0, ARM / 2, 0],
  foreR: [0, ARM / 2, 0],
  legL: [0, THIGH / 2, 0],
  shinL: [0, SHIN / 2, 0],
  legR: [0, THIGH / 2, 0],
  shinR: [0, SHIN / 2, 0],
  sword: v(0, 0, 11),
  shield: [0, 0, 0],
};
/** So dick ist es: so hoch bleibt seine Mitte über dem Boden */
const THICK: Record<Piece, number> = { hip: 3.4, chest: 5.6, head: 5, armL: 1.7, foreL: 1.7, armR: 1.9, foreR: 1.9, legL: 2, shinL: 2, legR: 2.2, shinR: 2.2, sword: 1, shield: 1.6 };

const UPRIGHT: M3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** ein Knochen, der dorthin zeigt */
const lie = (c: V3, dir: V3, front: V3 = [0, 1, 0.1]): [V3, M3] => [v(...c), along([0, 0, 0], dir, front)];
/** Der Haufen: Mitte und Drehung jedes Stücks. Der Helm sitzt obenauf und sieht nach vorn, das Schwert steckt dahinter im Boden. */
const HEAP: Record<Piece, [V3, M3]> = {
  hip: [v(5.4, 3.6, -3.4), rot(50, -62, 18)],
  chest: [v(-2.4, 5.8, -2.6), rot(-52, -70, 14)],
  head: [v(1.6, 12.4, 1.6), rot(12, -4, 14)],
  armL: lie([4.6, 7, 4.4], [-1, 0.24, 0.5]),
  foreL: lie([12.4, 2.2, 7], [0.7, 0, 0.7]),
  armR: lie([-6.6, 6.4, 5.2], [0.9, -0.3, 0.5]),
  foreR: lie([-13.4, 2.2, 2.6], [-0.6, 0, 0.8]),
  legL: lie([2.6, 2.4, 9], [-1, 0.05, 0.2]),
  shinL: lie([11.4, 2.4, 0.6], [0.35, 0, -0.95]),
  legR: lie([-5.4, 2.6, 8.4], [0.85, 0.1, 0.55]),
  shinR: lie([-10.6, 2.6, -5], [-0.75, 0, -0.6]),
  sword: [v(-10.6, 14.4, -5.4), rot(16, 85, 5)],
  shield: [v(11.6, 7, -1.4), rot(28, -32, 24)],
};

/** b gegen a verdreht, davon den Anteil k (der kürzeste Weg um eine feste Achse) */
export function swing(a: M3, b: M3, k: number): M3 {
  const R = (r: number, c: number): number => b[0][r] * a[0][c] + b[1][r] * a[1][c] + b[2][r] * a[2][c];
  const cos = Math.max(-1, Math.min(1, (R(0, 0) + R(1, 1) + R(2, 2) - 1) / 2));
  let ax: V3 = [R(2, 1) - R(1, 2), R(0, 2) - R(2, 0), R(1, 0) - R(0, 1)];
  if (len(ax) < 1e-3) {
    if (cos > 0) return b;
    ax = Math.abs(a[1][1]) < 0.9 ? cross(a[1], [0, 1, 0]) : a[0];
  }
  return spin(a, norm(ax), Math.acos(cos) * k);
}
/** a um die Achse u gedreht (t im Bogenmaß) */
export function spin(a: M3, u: V3, t: number): M3 {
  const c = Math.cos(t),
    s = Math.sin(t);
  const f = (p: V3): V3 => add(add(mul(p, c), mul(cross(u, p), s)), mul(u, dot(u, p) * (1 - c)));
  return [f(a[0]), f(a[1]), f(a[2])];
}
const centre = (n: Piece, p: Place): V3 => add(p.o, turn(p.m, CENTER[n]));
const placed = (n: Piece, c: V3, m: M3): Place => ({ m, o: sub(c, turn(m, CENTER[n])) });

// ---- Er fällt auseinander: wann jedes Stück loslässt und wie lange es fällt (0..1 = der ganze Sturz). Die Knie zuerst, der Helm zuletzt.
const DROP: Record<Piece, [number, number]> = {
  shinL: [0, 0.34], shinR: [0.02, 0.34], legL: [0, 0.4], legR: [0.03, 0.4], hip: [0.02, 0.44], shield: [0.06, 0.5], foreL: [0.1, 0.46], armL: [0.1, 0.5],
  chest: [0.06, 0.5], foreR: [0.12, 0.46], armR: [0.12, 0.5], sword: [0.1, 0.42], head: [0.14, 0.58],
};
/** ... und so hebt ihn das Licht wieder auf: die Beine zuerst, der Kopf zuletzt */
const LIFT: Record<Piece, [number, number]> = {
  shinL: [0, 0.34], shinR: [0.04, 0.34], legL: [0.08, 0.36], legR: [0.12, 0.36], hip: [0.18, 0.36], chest: [0.26, 0.38], armR: [0.38, 0.34], foreR: [0.42, 0.36],
  armL: [0.4, 0.34], foreL: [0.46, 0.34], sword: [0.44, 0.42], head: [0.52, 0.44], shield: [0, 1],
};
const smooth = (k: number): number => k * k * (3 - 2 * k);
const clamp01 = (k: number): number => Math.max(0, Math.min(1, k));

/** Zwischen Stand und Haufen (t = 0..1 im Sturz bzw. im Aufstehen) */
function tumble(n: Piece, up: Place, t: number, rising: boolean, shake: number, ph: number): Place {
  const [c1, m1] = HEAP[n];
  const c0 = centre(n, up);
  const [from, time] = (rising ? LIFT : DROP)[n];
  const u = (t - from) / time,
    k = clamp01(u);
  const i = PIECES.indexOf(n);
  if (rising) {
    // es reißt ihn an seinen Platz: erst zögernd, dann schnappt er ein – und fliegt dabei einen Bogen nach außen
    const e = k < 1 ? k * k * (2.6 - 1.6 * k) : 1;
    const c = mix(c1, c0, e);
    const bow = Math.sin(Math.PI * k) * 5 * K;
    const a = i * 2.4;
    return placed(n, add(c, [Math.cos(a) * bow, bow * 0.5, Math.sin(a) * bow]), spin(swing(m1, up.m, e), [Math.cos(a), 0, Math.sin(a)], Math.sin(Math.PI * k) * 0.7));
  }
  const c = mix(c0, c1, smooth(k));
  c[1] = c0[1] + (c1[1] - c0[1]) * k * k;
  let m = swing(up.m, m1, smooth(k));
  // es prellt noch einmal
  const b = clamp01((u - 1) * (time / 0.22));
  if (b > 0 && b < 1 && n !== 'sword') {
    c[1] += Math.sin(Math.PI * b) * (n === 'head' ? 3.4 : 1.6) * K;
    m = spin(m, [Math.cos(i), 0, Math.sin(i)], Math.sin(Math.PI * b) * 0.24);
  }
  // im Haufen rührt sich etwas
  if (shake > 0) {
    const a = noise(i, ph) * TAU,
      r = shake * (n === 'sword' ? 0.3 : 0.7 + 0.6 * noise(i, ph + 7)) * K;
    c[0] += Math.cos(a) * r * 0.7;
    c[1] += Math.abs(Math.sin(a)) * r;
    m = spin(m, [Math.cos(i), Math.sin(i), 0], 0.09 * shake * Math.sin(a));
  }
  return placed(n, c, m);
}

/** Es sprengt ihn auseinander: jedes Stück fliegt seine Bahn und bleibt liegen (t in Bildern) */
function burst(n: Piece, from: Place, t: number, low: boolean): Place {
  const i = PIECES.indexOf(n);
  const c0 = centre(n, from);
  const a = i * 2.399 + (low ? 0.4 : 1.1),
    r1 = noise(i, 11),
    r2 = noise(i, 12);
  const out = (low ? 2.2 : 2.9) + 2.4 * r1;
  const vel: V3 = [Math.cos(a) * out, (low ? 6 + 4 * r2 : 2.5 + 5 * r2) * (n === 'chest' || n === 'hip' ? 0.72 : 1), Math.sin(a) * out * 0.72 - (low ? 0 : 2)];
  if (n === 'head') {
    // der Helm fliegt am höchsten und rollt am weitesten
    vel[0] = low ? 3.4 : -2.4;
    vel[1] = low ? 8.6 : 6.4;
    vel[2] = low ? 2.4 : -3.4;
  }
  const o = toss(c0, mul(vel, K), THICK[n] * K, t);
  // (Knochen liegen flach, der Rest so, wie er im Haufen läge; das Schwert liegt lang)
  const flat: M3 = n === 'sword' ? rot(a * 57, 4, 86) : n === 'head' ? rot(-34, 8, 74) : n === 'chest' ? rot(a * 57, -84, 0) : n === 'shield' ? rot(a * 57, -88, 0) : n === 'hip' ? rot(20, -70, 10) : along([0, 0, 0], [Math.cos(a + 1.9), 0, Math.sin(a + 1.9)], [0, 1, 0]);
  const turns = (i & 1 ? 1 : 2) * TAU;
  const m = spin(swing(from.m, flat, smooth(o.k)), norm([Math.sin(a), 0.2, -Math.cos(a)]), -(1 - o.k) * turns);
  return placed(n, o.at, m);
}

// ---------------------------------------------------------------- Eisen, Knochen, Tuch

/** Blech: Rostflecken, Kratzer; wear = so viel davon hat der Rost */
const iron =
  (seed: number, wear = 0.4) =>
  (s: Spot): void => {
    // (zwei Wellen übereinander: so wird daraus ein Fleck und kein Tarnmuster)
    const w = Math.sin(s.x * 0.55 + seed * 2.7 + 1.3 * Math.sin(s.y * 0.42 + seed)) + Math.sin(s.y * 0.5 + s.z * 0.4 + seed * 4.1),
      m = noise(Math.floor(s.x * 0.9 + seed + 60), Math.floor(s.y * 0.9 + s.z * 0.5 + 60));
    if (w + m * 0.7 > 2.1 - wear * 2) {
      s.ramp = RUST;
      s.l += m > 0.7 ? -0.1 : 0.12;
    } else if (m > 0.9) s.l -= 0.16;
    else if (m < 0.06) s.l += 0.16;
  };
/** Kettenhemd: Ring an Ring, da und dort ein Loch */
const mail =
  (seed: number) =>
  (s: Spot): Col | void => {
    const a = Math.floor(s.y * 0.75 + 40),
      b = Math.floor(Math.atan2(s.nx, s.nz) * 3.2 + (a & 1) * 0.5 + 20);
    const n = noise(a + seed * 7, b + seed);
    if (n > 0.95) return VOID;
    s.l += (a + b) & 1 ? -0.22 : -0.04;
    if (n < 0.1) s.ramp = RUST;
  };
/** Gebein: am Rand der Gelenke dunkler, Risse */
const bony =
  (seed: number) =>
  (s: Spot): void => {
    const n = noise(Math.floor(s.x * 0.8 + seed * 3 + 30), Math.floor(s.y * 0.35 + seed + 30));
    if (n > 0.84) s.l -= 0.2;
    else if (n < 0.1) s.l += 0.1;
  };
/** Moderndes Tuch */
const cloth =
  (seed: number, u = 0) =>
  (s: Spot): void => {
    const n = noise(Math.floor(s.x * 0.6 + seed * 3 + 20), Math.floor(s.y * 0.4 + seed + 20));
    if (n > 0.84) s.l -= 0.2;
    s.l += u > 0.3 ? 0.1 : Math.floor(s.x * 0.9 + 20) % 2 ? -0.12 : 0;
  };

/** Eine Bahn Tuch, die an einem Ort hängt: der Zug hebt sie an, am Boden breitet sie sich aus. l = Länge je Stück */
function drape(q: Pose, a: V3, n: number, l: number, ph: number, out: V3, side: V3, apart: boolean, pull: number): V3[] {
  const o = [a];
  // (kein Wind weht das Tuch durch den Leib hindurch)
  const u0 = norm(out);
  const against = Math.min(0, dot(q.wind, u0));
  const wind = sub(q.wind, mul(u0, against * 0.85));
  for (let i = 0; i < n; i++) {
    const u = Math.sin(q.wave * TAU - i * 1.05 + ph);
    const ground = a[1] < 2.2;
    const d = norm(add(add(mul(wind, pull), [0, ground ? -0.1 : apart ? -0.5 : -0.95, 0]), add(mul(out, ground ? 1 : 0.42 - i * 0.06 + 0.1 * u), mul(side, 0.12 * u + (ground ? 0.5 * Math.sin(ph * 3) : 0)))));
    a = low(add(a, mul(d, l * K)), 0.9);
    o.push(a);
  }
  return o;
}
/** ... und das Tuch dazwischen: Falten, Löcher, unten ausgefranst */
function weave(p: Puppet, lanes: V3[][], ramps: Col[][], group: number, seed: number): void {
  for (let j = 0; j + 1 < lanes.length; j++) {
    const A = lanes[j],
      C = lanes[j + 1],
      n = Math.min(A.length, C.length) - 1;
    for (let i = 0; i < n; i++) {
      const last = i === n - 1;
      p.skin(A[i], A[i + 1], C[i], C[i + 1], [0, 0, 0], 0, ramps[j], {
        group,
        clip: (u, w) => (last ? u < 0.25 + 0.75 * noise(Math.floor(w * 4) + j * 4, seed) : !(i > 0 && Math.hypot(u - 0.5, (w - 0.5) * 1.2) < 0.3 * (noise(i + seed, j + 3) - 0.62) * 2.6)),
        tex: (t) => {
          const w = t.y;
          // die Falten laufen von oben nach unten durch
          const f = Math.sin((j + w) * 4.4 + seed) + 0.4 * Math.sin((i + t.x) * 1.7 + j);
          t.l += f > 0.75 ? 0.12 : f < -0.6 ? -0.17 : -0.03;
          if (t.z < 0) t.l -= 0.16;
          if (noise(Math.floor((j + w) * 5), Math.floor((i + t.x) * 4) + seed) > 0.88) t.l -= 0.12;
        },
      });
    }
  }
}

/** Farbe einer Zunge Leichenlicht: innen und unten hell */
const lick =
  (k: number, hot: number) =>
  (s: Spot): Col => {
    const f = s.f * 1.1 + hot * 0.25 - (k + s.t * 0.55) * 0.75;
    return GLOW[f > 0.98 ? 4 : f > 0.62 ? 3 : f > 0.24 ? 2 : f > -0.1 ? 1 : 0];
  };
/** Leichenlicht schlägt heraus: n Zungen, die dorthin wehen, wohin d zeigt */
function corpselight(p: Puppet, base: V3, d: V3, size: number, ph: number, group: number, n: number): void {
  const u = norm(d);
  const side = norm(cross(u, [0.25, 0.1, 1])),
    deep = cross(u, side);
  const r = 1.9 * Math.sqrt(size) * K;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.5,
      big = i === 0 ? 1 : 0.5 + 0.3 * noise(i, 2);
    const s = Math.sin((ph + i * 0.31) * TAU),
      c = Math.cos((ph + i * 0.31) * TAU);
    const out = i ? 0.8 * r : 0;
    const L = (10 * big + 1.6 * s) * size * K;
    const o = add(base, add(mul(side, Math.cos(a) * out), mul(deep, Math.sin(a) * out)));
    const m = add(o, add(mul(u, L * 0.45), mul(side, 1.1 * c * size * K))),
      e = add(o, add(mul(u, L), mul(side, -1.8 * s * size * K)));
    p.limb(o, m, r * (0.5 + 0.45 * big), r * 0.7 * big, [0, 0, 1], GLOW, { group, tex: lick(i ? 0.1 : 0, size) });
    p.limb(m, e, r * 0.7 * big, 0.35, [0, 0, 1], GLOW, { group, tex: lick(i ? 0.6 : 0.48, size) });
  }
}

// ---------------------------------------------------------------- Er zieht sich an

/** Hängt den Leib an das Skelett in dieser Haltung – oder legt ihn dorthin, wohin er gefallen ist. */
function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = HOLE;
  p.sparks = [BONE[4], RUST[4]];
  if (q.solo === 1) {
    shed(p, q.slide);
    return p;
  }
  const worn = q.worn > 0;
  const B = bones(q, BUILD);
  const up = stand(q, B, worn);
  // 3 = er fällt, 4 = er steht auf, 5 = es sprengt ihn, 6 = es sprengt seinen Haufen
  const apart = q.solo >= 3;
  const P = {} as Record<Piece, Place>;
  for (const n of PIECES)
    P[n] = !apart ? up[n] : q.solo >= 5 ? burst(n, q.solo === 5 ? up[n] : placed(n, ...HEAP[n]), q.slide, q.solo === 6) : tumble(n, up[n], q.slide, q.solo === 4, q.shells, Math.round(q.wave * 16));

  /** wie hell das Leichenlicht ist: 0 = aus, 1 = es glimmt, 2 = es brennt, 3 = es lodert */
  const lit = q.off ? 0 : q.fire === 1 ? 1 : q.fire === 2 ? 3 : 2;
  const beat = Math.sin(q.wave * TAU);

  legs(p, q, B, P, worn, apart);
  hips(p, q, P, worn, apart, lit);
  chest(p, q, P, worn, apart, lit, beat);
  arms(p, q, P, worn);
  blade(p, P.sword);
  if (!worn) shield(p, P.shield, q.wave);
  head(p, P.head, q, lit, apart || worn || q.stowed === 1 ? null : P.chest, worn && !apart ? B.arms[0].hand : null);
  if (!worn && !apart && q.stowed === 1) {
    // der Helm ist ab: ein Rest Hals
    for (const y of [16.6, 18.4]) p.ball(P.chest.m, P.chest.o, v(0, y, -0.2), v(1.7, 1.1, 1.6), BONE, { group: y > 17 ? 80 : 81 });
    p.ball(P.chest.m, P.chest.o, v(0, 17, 0), v(4.4, 1.6, 4), IRON, { group: 82, tex: mail(9) });
  }

  // ---- Wo der Kopf fehlt, schlägt das Licht aus dem Hals; und wo ein Gelenk fehlt, hält ein Faden davon die Knochen beisammen
  const born = apart ? (q.solo === 4 ? clamp01((q.slide - 0.45) * 2) : 0) : 1;
  if (worn && born > 0.05 && lit) {
    const neck = at(P.chest.m, P.chest.o, v(0, 17.4, 0.2));
    corpselight(p, neck, add(turn(P.chest.m, [0, 0.7, 0]), add([0, 0.5, 0], mul(q.wind, 0.55))), [0, 0.5, 0.95, 1.4][lit] * born, q.wave, 70, lit === 1 ? 2 : 4);
  }
  if (q.solo === 4) {
    // die Fäden, an denen es ihn hochzieht
    const pull = (a: V3, b: V3): void => {
      const d = len(sub(b, a));
      if (d < 2 * K) return;
      const m = add(mix(a, b, 0.5), [2 * Math.sin(q.wave * 9 + a[0]), 1.4, 0]);
      for (const [x, y] of [[a, m], [m, b]] as [V3, V3][]) p.limb(x, y, 0.75, 0.6, [0, 0, 1], GLOW, { group: 72, tex: (s) => GLOW[s.f > 0.6 ? 3 : 2] });
    };
    const end = (n: Piece, l: number): V3 => at(P[n].m, P[n].o, [0, l, 0]);
    pull(end('legL', THIGH), P.shinL.o);
    pull(end('legR', THIGH), P.shinR.o);
    pull(P.legL.o, P.hip.o);
    pull(P.legR.o, P.hip.o);
    pull(P.hip.o, at(P.chest.m, P.chest.o, v(0, 7, 0)));
    pull(at(P.chest.m, P.chest.o, v(8, 16, 0)), P.armL.o);
    pull(at(P.chest.m, P.chest.o, v(-8, 16, 0)), P.armR.o);
    pull(end('armL', ARM), P.foreL.o);
    pull(end('armR', ARM), P.foreR.o);
    pull(end('foreR', ARM), P.sword.o);
    pull(end('foreL', ARM), at(P.head.m, P.head.o, h(0, 11, 0)));
  }

  // ---- Schweif eines Schlags: rechts die Klinge, links der Schild – oder der Kopf am Busch
  if (q.trail && !apart) {
    const left = q.stowed === 4;
    const steps = Array.from({ length: 11 }, (_, i) => {
      const w = between(q.trail!, q, i / 10);
      const b = stand({ ...w, worn: q.worn }, bones(w, BUILD), worn);
      return b;
    });
    if (left) {
      for (const b of steps) {
        if (worn) {
          const c = centre('head', b.head);
          p.smear.push([add(c, [0, 4.6 * S, 0]), add(c, [0, -4.6 * S, 0])]);
        }
        else p.smear.push([at(b.shield.m, b.shield.o, v(5, 7, 0)), at(b.shield.m, b.shield.o, v(5, -7, 0))]);
      }
      p.smearCols = worn ? LIGHT_SMEAR : BASH_SMEAR;
    } else {
      for (const b of steps) p.smear.push([at(b.sword.m, b.sword.o, v(0, 0, 13)), at(b.sword.m, b.sword.o, v(0, 0, BLADE))]);
      p.smearCols = STEEL_SMEAR;
    }
  }

  // ---- Was ihn trifft
  p.muzzle = at(P.head.m, P.head.o, h(0, 5.4, 4));
  const hit = at(P.chest.m, P.chest.o, v(-3, 13, 5));
  if (q.hurt > 0) {
    p.wounds.push({ at: hit, r: q.hurt });
    if (q.hurt > 3) p.wounds.push({ at: at(P.chest.m, P.chest.o, v(3, 10, 4.6)), r: q.hurt * 0.6 }, { at: at(P.chest.m, P.chest.o, v(-1, 13, -5)), r: q.hurt * 0.6 });
  }
  if (q.spray > 0) spray(p, P.chest.m, hit, q.spray, 15);
  return p;
}

/** Wo jedes Stück sitzt, solange er steht. */
function stand(q: Pose, B: Bones, worn: boolean): Record<Piece, Place> {
  const [L, R] = B.arms,
    [l, r] = B.legs;
  const fw = turn(B.C, [0, 0, 1]);
  const bone = (a: V3, b: V3, front: V3): Place => ({ m: armAxes(a, b, front), o: a });
  // der Schild sitzt am Unterarm: frei gedreht (lr) – oder, wenn ihm nichts mehr daran liegt (stowed = 2), so, wie der Arm eben liegt
  const strap: M3 = [mul(L.M[2], 1), mul(L.M[1], -1), mul(L.M[0], 1)];
  const sm = q.stowed === 2 ? strap : rot(...(q.stowed === 1 ? LEANT : q.lr));
  // der Kopf: auf dem Hals; abgefallen (stowed = 1) dort, wo lp und lr es sagen; oder er hängt am Busch in seiner Linken, und lp ist sein Schwung
  let head: Place = { m: B.N, o: B.neck };
  if (worn) {
    let dir = norm(add([0, -1, 0], q.stowed === 1 ? [0, 0, 0] : q.lp));
    const l = HANG * K + 5.6 * S,
      floor = 4.6 * S;
    if (L.hand[1] + dir[1] * l < floor) {
      // (die Hand ist am Boden: da liegt er daneben)
      const y = Math.max(-0.96, Math.min(0.6, (floor - L.hand[1]) / l));
      const away = norm([L.hand[0] - B.waist[0] + dir[0] * l * 0.6, 0, L.hand[2] - B.waist[2] + dir[2] * l * 0.6]);
      dir = add(mul(away, Math.sqrt(1 - y * y)), [0, y, 0]);
    }
    const y = mul(dir, -1);
    // (auch in der Hand sieht er dorthin, wohin nr ihn wendet)
    const look = turn(B.C, turn(rot(q.nr[0], 0, 0), [0, 0, 1]));
    let z = sub(look, mul(y, dot(look, y)));
    if (len(z) < 0.2) z = sub([0, 1, 0], mul(y, y[1]));
    z = norm(z);
    const m: M3 = [cross(y, z), y, z];
    head = placed('head', add(L.hand, mul(dir, l)), m);
  } else if (q.stowed === 1) head = placed('head', v(...q.lp), rot(...q.lr));
  return {
    hip: { m: B.H, o: B.hip },
    chest: { m: B.C, o: B.waist },
    head,
    armL: bone(L.sh, L.e, fw),
    foreL: { m: L.M, o: L.e },
    armR: bone(R.sh, R.e, fw),
    foreR: { m: R.M, o: R.e },
    legL: bone(l.j, l.k, l.front),
    shinL: { m: armAxes(l.k, l.a, l.front), o: l.k },
    legR: bone(r.j, r.k, r.front),
    shinR: { m: armAxes(r.k, r.a, r.front), o: r.k },
    sword: { m: B.G, o: B.g },
    shield: { m: sm, o: add(L.hand, turn(sm, v(-0.6, 0.6, 1.8))) },
  };
}

/** so lehnt der Schild an ihm, wenn er kniet */
const LEANT: V3 = [58, 6, 6];

/** ein langer Knochen mit zwei Knubbeln */
function shaft(p: Puppet, a: V3, b: V3, r: number, front: V3, group: number, seed: number): void {
  p.limb(a, b, r * K, r * 0.86 * K, front, BONE, { group, tex: bony(seed) });
  const m = armAxes(a, b, front);
  for (const e of [a, b]) for (const s of [-1, 1]) p.ball(m, e, v(s * r * 0.6, 0, 0), v(r * 0.95, r * 1.1, r * 1.05), BONE, { group });
}
const low = (o: V3, y: number): V3 => (o[1] < y ? [o[0], y, o[2]] : o);

/** Beine: Kettenhose, Kniebuckel, Beinschienen, spitze Eisenschuhe. Wieder aufgestanden, ist das linke nur noch Knochen. */
function legs(p: Puppet, q: Pose, B: Bones, P: Record<Piece, Place>, worn: boolean, apart: boolean): void {
  for (const { s, left, j, k, a, T, front: f } of B.legs) {
    const U = P[left ? 'legL' : 'legR'],
      D = P[left ? 'shinL' : 'shinR'];
    const g = left ? 10 : 15;
    const lu = apart ? THIGH : len(sub(k, j)),
      ld = apart ? SHIN : len(sub(a, k));
    const kn = at(U.m, U.o, [0, lu, 0]),
      an = at(D.m, D.o, [0, ld, 0]);
    const fu = U.m[2],
      fd = D.m[2];
    const bare = worn && left;
    // ---- Oberschenkel
    if (bare || apart) shaft(p, U.o, kn, 1.35, fu, g, 1 + s);
    if (!bare) p.limb(U.o, mix(U.o, kn, apart ? 0.34 : 0.94), (apart ? 2.5 : 3) * K, 2.3 * K, fu, IRON, { group: g, tex: mail(3 + s) });
    // ---- Knie
    const M: M3 = apart ? [U.m[0], mul(U.m[1], -1), U.m[2]] : kneeAxes(j, k, a, f);
    if (bare) p.ball(M, kn, v(0, 0, 1), v(1.8, 2, 1.6), BONE, { group: g + 1 });
    else {
      p.ball(M, kn, v(0, 0, 0.8), v(2.8, 2.7, 2.6), IRON, { group: g + 1, tex: iron(4 + s, 0.34) });
      p.ball(M, kn, v(s * 2.6, 0, -0.2), v(0.8, 2.6, 2.3), IRON, { group: g + 1, tex: iron(5 + s, 0.5) });
    }
    // ---- Schienbein
    shaft(p, D.o, an, 1.15, fd, g + 2, 5 + s);
    if (bare) p.limb(add(D.o, turn(D.m, v(1.7, 1, -0.4))), add(an, turn(D.m, v(1.2, -1, -0.4))), 0.6 * K, 0.5 * K, fd, BONE, { group: g + 3 });
    else
      p.limb(mix(D.o, an, 0.12), mix(D.o, an, 0.94), 2.7 * K, 1.9 * K, fd, IRON, {
        group: g + 2,
        tex: (o) => {
          iron(6 + s, 0.42)(o);
          if (Math.abs(o.nx) < 0.2 && o.nz > 0) o.l += 0.16;
          if (o.t > 0.9 || o.t < 0.06) o.l += 0.12;
        },
      });
    // ---- Fuß (liegt der Knochen für sich, hängt er daran, wie er gewachsen ist)
    const F: M3 = apart ? swing(T, [mul(D.m[0], -1), mul(D.m[1], -1), D.m[2]], q.solo === 4 ? 1 - clamp01((q.slide - 0.1) * 2.4) : clamp01(q.slide * 3)) : T;
    if (bare) {
      p.ball(F, an, v(0, -1.8, -0.4), v(1.5, 1.4, 2), BONE, { group: g + 4 });
      for (const x of [-1.2, 0, 1.2]) p.limb(at(F, an, v(x * 0.6, -1.8, 0.8)), low(at(F, an, v(x * 1.4, -3, 6.2 - Math.abs(x) * 0.5)), 0.7), 0.8 * K, 0.55 * K, F[1], BONE, { group: g + 4, tex: (o) => void (o.t > 0.45 && o.t < 0.56 ? (o.l -= 0.3) : 0) });
    } else {
      p.ball(F, an, v(0, -1.6, 0.4), v(2.1, 1.9, 3), IRON, { group: g + 4, tex: iron(8 + s, 0.4) });
      // die Lamellen des Eisenschuhs, vorn läuft er spitz zu
      p.limb(at(F, an, v(0, -2, 1.6)), low(at(F, an, v(0, -3, 7.6)), 0.7), 2 * K, 0.7 * K, F[1], IRON, { group: g + 5, tex: (o) => void (iron(9 + s, 0.3)(o), Math.floor(o.y * 0.6 + 20) % 2 ? (o.l -= 0.2) : 0) });
    }
  }
}

/** Becken, Gürtel und der Waffenrock: vorn und hinten drei Bahnen in den Farben seines Wappens */
function hips(p: Puppet, q: Pose, P: Record<Piece, Place>, worn: boolean, apart: boolean, lit: number): void {
  const { m, o } = P.hip;
  for (const s of [1, -1]) p.ball(m, o, v(s * 3, 0.6, 0), v(2.8, 2.6, 2.6), BONE, { group: 1, tex: bony(3) });
  p.ball(m, o, v(0, 0.4, -1), v(2.4, 2.2, 1.8), BONE, { group: 1 });
  if (worn && lit) p.ball(m, o, v(0, 1.6, 0.4), v(2, 1.6, 1.8), GLOW, { group: 2, tex: (t) => GLOW[t.f > 0.75 ? 2 : 1] });
  if (!worn && !apart) p.ball(m, o, v(0, 0.6, 0), v(5.6, 3.6, 4.2), IRON, { group: 3, tex: mail(1) });
  // der Gürtel hängt schief: daran die leere Scheide
  const g = times(m, rot(0, 0, worn ? 16 : 7));
  p.ball(g, o, v(0, 1.2, 0), v(6, 1.3, 4.6), HIDE, { group: 4, tex: (t) => void (Math.floor(t.x * 0.8 + 20) % 3 ? 0 : (t.l += 0.14)) });
  p.box(g, o, v(-0.6, 1.2, 4.6), v(1.6, 1.5, 0.6), RUST, { group: 5, tex: (t) => (Math.abs(t.x) < 0.8 * K && Math.abs(t.y) < 0.7 * K ? VOID : void (t.l += 0.25)) });
  const side = m[0];
  const front = (x: number, n: number, ph: number): V3[] => drape(q, at(m, o, v(x, 0.6, 4.1 - x * x * 0.05)), n, 3.9, ph, add(m[2], mul(side, x * 0.07)), side, apart, 0.62),
    rear = (x: number, n: number, ph: number): V3[] => drape(q, at(m, o, v(x, 0.6, -3.9 + x * x * 0.05)), n, 3.9, ph, add(mul(m[2], -1), mul(side, x * 0.07)), side, apart, 0.75);
  if (worn) {
    // was der Haufen übrig ließ: zwei Fetzen vorn, einer hinten
    weave(p, [front(-5, 3, 0), front(-1.4, 4, 0.5)], [TEAL], 6, 1);
    weave(p, [front(1, 3, 1), front(4.4, 2, 1.5)], [GOLD], 6, 2);
    weave(p, [rear(-3.6, 3, 2), rear(1, 4, 2.4)], [TEAL], 7, 3);
    return;
  }
  weave(p, [front(-5.4, 3, 0), front(-2.8, 4, 0.4), front(0, 4, 0.8), front(2.8, 4, 1.2), front(5.4, 3, 1.6)], [TEAL, TEAL, GOLD, GOLD], 6, 1);
  weave(p, [rear(-5.4, 4, 2), rear(-2.8, 4, 2.4), rear(0, 5, 2.8), rear(2.8, 4, 3.2), rear(5.4, 4, 3.6)], [GOLD, GOLD, TEAL, TEAL], 7, 4);
}

/** Rückgrat, Rippen und darin das Licht; darüber der Harnisch mit dem Loch, die Schulterstücke, der Umhang */
function chest(p: Puppet, q: Pose, P: Record<Piece, Place>, worn: boolean, apart: boolean, lit: number, beat: number): void {
  const { m, o } = P.chest;
  const fw = m[2],
    side = m[0];
  // ---- das Rückgrat bis ins Becken (liegt er in Stücken, bleibt es am Brustkorb hängen)
  const top = at(m, o, v(0, 8.4, -1.6)),
    root = apart ? at(m, o, v(0, 1.6, -1.6)) : at(P.hip.m, P.hip.o, v(0, 2.4, -1.4));
  for (let i = 0; i < 4; i++) {
    const c = low(mix(root, top, (i + 0.5) / 4), 1.6);
    p.ball(m, c, [0, 0, 0], v(1.7, 1.1, 1.6), BONE, { group: 20 + (i & 1) });
    p.limb(c, low(add(c, turn(m, v(0, -0.4, -2.2))), 0.8), 0.8 * K, 0.5, side, BONE, { group: 20 + (i & 1) });
  }
  if (!worn && !apart) {
    // der Bauch: Kettenhemd unter dem Waffenrock, der in der Mitte die Farbe wechselt
    p.limb(at(P.hip.m, P.hip.o, v(0, 2, 0.2)), at(m, o, v(0, 5.6, 0.2)), 4.6 * K, 4.9 * K, fw, TEAL, {
      group: 22,
      tex: (t) => {
        t.ramp = (t.x < 0) === t.nz > 0 ? TEAL : GOLD;
        const n = noise(Math.floor(t.x * 0.5 + 30), Math.floor(t.y * 0.45 + 30));
        if (n > 0.74) return mail(2)(t);
        if (Math.sin(t.x * 1.2 + t.y * 0.3) > 0.7) t.l -= 0.16;
      },
    });
  }
  // ---- was im Brustkorb leuchtet
  const core = lit ? [0, 0.52, 0.8, 1.05][lit] + 0.05 * beat : 0;
  p.ball(m, o, v(0, 12.6, 0), v(6, 5.2, 4.5), IRON, {
    group: 23,
    tex: (t) => {
      if (!lit) return VOID;
      const d = Math.hypot(t.x / (5.2 * K), (t.y + 0.6 * K) / (4.6 * K)) / core;
      return d < 0.36 && lit > 1 ? GLOW[3] : d < 0.62 ? GLOW[2] : d < 0.86 ? GLOW[1] : d < 1.05 ? GLOW[0] : VOID;
    },
  });
  // ---- die Rippen: ein Korb mit Lücken
  const ribs = (t: Spot): boolean => {
    const x = t.x / K,
      y = t.y / K;
    if (Math.abs(x) < 0.9 && y < 2.4) return true;
    const u = (((y + Math.abs(x) * (t.nz > 0 ? 0.42 : 0.24) + 20) / 2.55) % 1 + 1) % 1;
    return u < 0.42 || y > 3.8;
  };
  p.ball(m, o, v(0, 12.6, 0.2), v(6.9, 6, 5.2), BONE, {
    group: 24,
    clip: (x, y, z) => y > (z > 0 ? -4 + 1.9 * Math.max(0, 1 - Math.abs(x / K) / 3.4) : -4.6) * K && ribs({ x, y, z, nz: z } as Spot),
    tex: bony(6),
  });
  p.ball(m, o, v(0, 16.4, -0.4), v(7, 2.2, 3.4), BONE, { group: 24, tex: bony(7) });
  // die Schlüsselbeine
  for (const s of [1, -1]) p.limb(at(m, o, v(s * 0.8, 16.6, 3.6)), at(m, o, v(s * 7, 17.2, 0.8)), 0.9 * K, 0.9 * K, fw, BONE, { group: 25 });

  if (worn) {
    // vom Harnisch hängt nur noch ein Riemen, und das rechte Schulterstück
    p.limb(at(m, o, v(-6.6, 17.6, 1)), at(m, o, v(5.6, 9.6, 4.4)), 0.95 * K, 0.95 * K, fw, HIDE, { group: 26 });
    pauldron(p, m, o, -1);
    weave(p, [-7.4, -4.4, -1.4].map((x, i) => drape(q, at(m, o, v(x, 16.8, -4.6)), 3 + (i === 1 ? 1 : 0), 4.2, i * 0.5, mul(m[2], -0.7), side, apart, 0.85)), [TEAL, TEAL], 28, 6);
    return;
  }
  // ---- der Harnisch: ein Grat in der Mitte, Nieten am Rand – und das Loch
  const hole = (x: number, y: number): number => Math.hypot((x / K - 1.9) / 1.15, y / K - 0.4 + Math.abs(x / K - 1.9) * 0.3) - 0.75 * noise(Math.floor(Math.atan2(y / K - 0.4, x / K - 1.9) * 2.6 + 9), 5);
  p.ball(m, o, v(0, 12.6, 0.3), v(7.9, 6.7, 6), IRON, {
    group: 27,
    clip: (x, y, z) => y > -5.2 * K && (z < 0 ? y < 4.6 * K : y < 3.9 * K && hole(x, y) > 3),
    tex: (t) => {
      iron(1, 0.36)(t);
      if (t.nz > 0) {
        if (Math.abs(t.x) < 0.6 * K) t.l += 0.12;
        const d = hole(t.x, t.y);
        // aufgebogene Ränder
        if (d < 3.8) {
          t.ramp = IRON;
          t.l += t.y < 0 ? 0.3 : -0.1;
        }
        if (t.y < -4.2 * K || t.y > 3 * K) t.l += 0.12;
      } else if (Math.abs(t.x) < 0.6 * K) t.l -= 0.2;
    },
  });
  pauldron(p, m, o, -1);
  pauldron(p, m, o, 1);
  // ---- der Umhang, unten in Fetzen
  weave(p, [-8, -4.8, -1.6, 1.6, 4.8, 8].map((x, i) => drape(q, at(m, o, v(x, 16.6, -5.4 + Math.abs(x) * 0.16)), [5, 6, 5, 6, 6, 4][i], 4.1, i * 0.55, add(mul(m[2], -0.8), mul(side, x * 0.03)), side, apart, 0.85)), [TEAL, TEAL, TEAL, TEAL, TEAL], 28, 8);
  p.ball(m, o, v(0, 16.6, -2.6), v(8.4, 2.6, 4), TEAL, { group: 28, tex: cloth(4), clip: (_x, y, z) => z < 0.4 * K && y > -1.8 * K });
}

/** Schulterstück: drei Lamellen übereinander, der Rand aufgebogen */
function pauldron(p: Puppet, m: M3, o: V3, s: 1 | -1): void {
  const M = times(m, rot(0, 0, -s * 24));
  const c = at(m, o, v(s * 9, 16.4, 0));
  p.ball(M, c, v(s * 0.6, -1.2, 0), v(3.5, 3.6, 4), IRON, { group: 31, tex: iron(14 + s, 0.5), clip: (_x, y) => y > -2 * K });
  p.ball(M, c, v(0, 0.6, 0), v(3.9, 3.4, 4.5), IRON, { group: 32, tex: (t) => (iron(12 + s, 0.34)(t), void (t.y < -0.2 * K ? (t.l += 0.16) : 0)), clip: (_x, y) => y > -1 * K });
  // ein Dorn, damit man ihn auch von hinten erkennt
  p.limb(at(M, c, v(s * 0.6, 3.2, 0)), at(M, c, v(s * 2.2, 7.4, -0.4)), 1 * K, 0.4, m[2], IRON, { group: 32, tex: (t) => void (t.l += 0.1) });
}

/** Arme: Kettenärmel, rechts Armschiene und Panzerhandschuh, links nur eine Knochenhand am Schildriemen */
function arms(p: Puppet, q: Pose, P: Record<Piece, Place>, worn: boolean): void {
  const apart = q.solo >= 3;
  for (const s of [1, -1] as const) {
    const left = s > 0;
    const U = P[left ? 'armL' : 'armR'],
      F = P[left ? 'foreL' : 'foreR'];
    const other = at(P[left ? 'foreL' : 'foreR'].m, F.o, [0, 0, 0]);
    const el = apart ? at(U.m, U.o, [0, ARM, 0]) : other;
    const hand = apart ? at(F.m, F.o, [0, ARM, 0]) : (s > 0 ? handOf(q, 0) : handOf(q, 1));
    const g = left ? 40 : 50;
    const bare = left && (worn || apart);
    const fu = U.m[2],
      ff = F.m[2];
    if (bare || apart) shaft(p, U.o, el, 1.2, fu, g, 11 + s);
    if (!bare) p.limb(apart ? mix(U.o, el, 0.1) : U.o, mix(U.o, el, apart ? 0.5 : 0.9), 2.6 * K, 2.2 * K, fu, IRON, { group: g, tex: mail(5 + s) });
    if (bare) p.ball(U.m, el, [0, 0, 0], v(1.5, 1.5, 1.5), BONE, { group: g + 1 });
    else {
      p.ball(U.m, el, [0, 0, 0], v(2.3, 2.3, 2.4), IRON, { group: g + 1, tex: iron(16 + s, 0.4) });
      p.limb(el, add(el, turn(U.m, v(s * 0.6, -0.4, -4))), 1 * K, 0.4, fu, IRON, { group: g + 1 });
    }
    shaft(p, F.o, hand, 1, ff, g + 2, 13 + s);
    if (left) p.limb(add(F.o, turn(F.m, v(1.5, 1, 0.4))), add(hand, turn(F.m, v(0.9, -0.6, 0.2))), 0.6 * K, 0.5 * K, ff, BONE, { group: g + 3 });
    else p.limb(mix(F.o, hand, 0.14), mix(F.o, hand, 0.94), 2.1 * K, 2.5 * K, ff, IRON, { group: g + 2, tex: (t) => (iron(18, 0.36)(t), void (t.t > 0.84 ? (t.l += 0.2) : 0)) });
    // ---- die Hand
    const R = left ? BONE : IRON;
    p.ball(F.m, hand, v(0, 0.8, 0), v(1.8, 2, 1.5), R, { group: g + 4, tex: left ? undefined : iron(20, 0.3) });
    for (const x of [-1.5, -0.5, 0.5, 1.5]) {
      const a = at(F.m, hand, v(x, 2.2, 0.3)),
        b = low(at(F.m, hand, v(x * 1.1, 3.7, 1.5)), 0.7),
        c = low(at(F.m, hand, v(x * 0.9, 2.4, 2.8)), 0.7);
      p.limb(a, b, 0.7 * K, 0.65 * K, ff, R, { group: g + 5 });
      p.limb(b, c, 0.65 * K, 0.5 * K, ff, R, { group: g + 5, tex: (t) => void (t.l -= 0.1) });
    }
  }
}
const handOf = (q: Pose, i: number): V3 => bones(q, BUILD).arms[i].hand;

/** Das Schwert: breit, schartig, die Spitze fehlt; die Parierstange ist so lang, dass es aufrecht ein Grabkreuz abgibt */
function blade(p: Puppet, { m, o }: Place): void {
  // (was im Boden steckt, sieht man nicht)
  const sunk = m[2][1] < -0.6 ? (0.8 - o[1]) / m[2][1] / K : 99;
  for (const [z0, z1, w] of [[3, 14, 1.95], [14, 24, 1.7], [24, BLADE, 1.4]]) {
    const end = Math.min(z1, sunk);
    if (end <= z0 + 0.4) break;
    const mid = (z0 + end) / 2;
    p.box(m, o, v(0, 0, mid), v(w, 0.8, (end - z0) / 2), IRON, {
      group: 60,
      clip: (x, _y, z) => {
        const e = mid + z / K,
          X = x / K;
        // die Spitze ist schräg abgebrochen, in den Schneiden sind Scharten (die Kante selbst bleibt, sonst verschwände es von der Seite)
        if (e > 28 + X * 1.1) return false;
        return Math.abs(X) > w - 0.05 || Math.abs(X) < w - (noise(Math.floor(e * 0.55), 3 + Math.sign(X)) > 0.76 ? 0.75 : 0);
      },
      tex: (t) => {
        const X = t.x / K,
          e = mid + t.z / K;
        if (Math.abs(X) < 0.5) t.l -= 0.14;
        else t.l += X > 0 ? 0.32 : 0.18;
        if (noise(Math.floor(e * 0.5 + 40), Math.floor(X + 30)) > 0.87) t.ramp = RUST;
      },
    });
  }
  p.box(m, o, v(0, 0, 2.6), v(6, 0.9, 0.9), IRON, { group: 61, tex: iron(22, 0.4) });
  for (const s of [1, -1]) p.ball(m, o, v(s * 6, 0, 2.6), v(1.2, 1.2, 1.3), RUST, { group: 61, tex: (t) => void (t.l += 0.16) });
  p.limb(at(m, o, v(0, 0, 2)), at(m, o, v(0, 0, -4)), 0.95 * K, 0.95 * K, m[1], HIDE, { group: 62, tex: (t) => void (Math.floor(t.y * 0.7 + 20) % 2 ? (t.l -= 0.2) : (t.l += 0.1)) });
  p.ball(m, o, v(0, 0, -5), v(1.6, 1.6, 1.6), IRON, { group: 63, tex: iron(24, 0.3) });
}

/** Der Schild: gespalten in Moder und Gold, die untere Ecke ist weggehauen, das Holz splittert, und zwei Pfeile stecken noch */
function shield(p: Puppet, { m, o }: Place, wave: number): void {
  const edge = (x: number, y: number): number => {
    // Halbbreite in dieser Höhe: oben gerade, unten läuft er spitz zu
    const Y = y / K;
    const w = Y > -1 ? 8.4 : 8.4 * Math.sqrt(Math.max(0, 1 - ((Y + 1) / 11.4) ** 2));
    let d = Math.min(w - Math.abs(x / K), 9 - Y);
    // die fehlende Ecke: ein schräger, ausgefranster Bruch
    d = Math.min(d, (x / K) * 0.7 + Y + 10 - 1.5 * noise(Math.floor(x * 0.7 + 20), 2));
    return d;
  };
  p.ball(m, o, v(0, 0, -6.4), v(14, 18, 8.4), GOLD, {
    group: 64,
    clip: (x, y, z) => z > 0 && edge(x, y) > 0,
    tex: (t) => {
      const x = t.x / K,
        y = t.y / K,
        d = edge(t.x, t.y);
      if (t.nz < 0) return;
      if (d < 1.1 && (y > -3 || x > 0)) {
        t.ramp = IRON;
        iron(26, 0.4)(t);
        t.l += 0.1;
        return;
      }
      const n = noise(Math.floor(x * 0.7 + 30), Math.floor(y * 0.5 + 30));
      t.ramp = x < 0 ? TEAL : GOLD;
      t.l += 0.06;
      // Schrammen bis aufs Holz, und der lange Riss
      if (n > 0.92 || d < 1.4) {
        t.ramp = WOOD;
        t.l += 0.1;
      }
      const crack = Math.abs(x + 2.4 - y * 0.24 - 0.7 * Math.sin(y * 1.3));
      if (crack < 0.42 && y < 5) return WOOD[0];
      if (Math.abs(x) < 0.5) t.l -= 0.14;
    },
  });
  // die Rückseite: Bretter
  p.ball(m, o, v(0, 0, -6.9), v(13.8, 17.8, 8.2), WOOD, { group: 65, clip: (x, y, z) => z > 0 && edge(x, y) > 0.2, tex: (t) => void (Math.abs((((t.x / K + 20) % 3) + 3) % 3 - 1.5) > 1.2 ? (t.l -= 0.24) : 0) });
  p.ball(m, o, v(0, 0.6, 2), v(2.5, 2.5, 1.7), IRON, { group: 66, tex: iron(28, 0.36) });
  for (const [x, y, a, b] of [[3.8, 4.8, 0.3, 0.34], [-3.6, -2.4, -0.42, 0.18]]) {
    const r = at(m, o, v(x, y, 1)),
      d = norm(turn(m, [a + 0.05 * Math.sin(wave * TAU), b, 1]));
    const e = add(r, mul(d, 8.4 * K));
    p.limb(r, e, 0.55 * K, 0.5 * K, m[1], WOOD, { group: 67, tex: (t) => void (t.l += 0.2) });
    // die Befiederung
    p.limb(mix(r, e, 0.68), add(e, mul(d, 0.8 * K)), 1.15 * K, 1 * K, m[1], BONE, { group: 68, tex: (t) => (Math.floor(t.y * 0.9 + 20) % 2 ? BONE[2] : BONE[4]) });
  }
}

/**
 * Der Kopf: ein Topfhelm mit Sehschlitz, Kreuzbeschlag und Atemlöchern, darunter hängt der Kiefer (slide), oben der Helmbusch.
 * body = der Brustkorb, auf dem er sitzt; hand = die Hand, in der er hängt.
 */
function head(p: Puppet, { m, o }: Place, q: Pose, lit: number, body: Place | null, hand: V3 | null): void {
  if (body) {
    // der Hals: Wirbel in einer Halsberge aus Ketten
    p.limb(at(body.m, body.o, v(0, 16, -0.4)), at(m, o, h(0, 2.6, 0)), 2.2 * K, 2 * K, [0, 0, 1], BONE, { group: 80, tex: bony(8) });
    p.ball(body.m, body.o, v(0, 17, 0), v(4.4, 2, 4), IRON, { group: 80, tex: mail(9) });
  }
  const gape = q.solo ? 0.3 : q.slide;
  const T = Math.sin(q.wave * TAU);
  // ---- der Schädel darin
  p.ball(m, o, h(0, 5.4, 0.2), h(3.7, 4, 4), BONE, { group: 81, tex: () => VOID });
  // die Wangen und die obere Zahnreihe stehen unter dem Helm heraus
  p.ball(m, o, h(0, 2.9, 1.7), h(2.9, 1.7, 2.9), BONE, { group: 82, tex: (t) => (t.y < -0.3 * S && t.nz > -0.2 ? (Math.floor((t.x / S + 20) * 1.05) % 2 ? BONE[5] : VOID) : undefined) });
  // ---- der Kiefer
  const a = 0.1 + gape * 0.8;
  const J = times(m, rot(0, (a * 180) / Math.PI, 5 * T * Math.min(1, gape * 2)));
  const hinge = at(m, o, h(0, 1.9, 0));
  p.ball(J, hinge, h(0, -0.8, 2.6), h(2.7, 1.3, 2.9), BONE, { group: 83, tex: (t) => (t.ny > 0.1 ? (Math.floor((t.x / S + 20) * 1.05) % 2 ? BONE[5] : VOID) : void (t.l -= 0.06)) });
  for (const x of [-2.5, 2.5]) p.limb(at(m, o, h(x, 3.2, 0)), at(J, hinge, h(x * 0.95, -0.6, 1)), 0.8 * S, 0.7 * S, [0, 0, 1], BONE, { group: 83 });
  // ---- der Helm: ein Topf, oben flach gewölbt
  const slit = (t: Spot): Col | void => {
    const x = t.x / S,
      y = t.y / S;
    iron(30, 0.36)(t);
    if (t.nz < 0) {
      if (Math.abs(y + 0.4) < 0.5) t.l += 0.12;
      return;
    }
    const ax = Math.abs(x);
    // die Augen: zwei Glutpunkte im Schlitz
    const e = y - 0.5 + ax * 0.12;
    if (ax < 3.5 && Math.abs(e) < 0.86) {
      if (ax < 0.55) {
        t.ramp = IRON;
        t.l += 0.2;
        return;
      }
      if (!lit) return VOID;
      const d = Math.abs(ax - 1.8);
      return d < 0.8 && lit > 1 ? GLOW[lit > 2 ? 4 : 3] : d < 1.3 ? GLOW[lit > 1 ? 2 : 1] : lit > 2 ? GLOW[1] : VOID;
    }
    // der Beschlag: ein Kreuz aus Eisenbändern um den Schlitz
    if (Math.abs(e) < 1.6 || ax < 0.9) {
      t.ramp = IRON;
      t.l += Math.abs(e) < 1.6 && e > 0 ? 0.16 : ax < 0.9 ? 0.1 : -0.04;
      return;
    }
    // Atemlöcher auf seiner Rechten
    if (y < -1.7 && x < -1.2 && x > -3.4 && Math.floor(y * 1.1 + 20) % 2 && Math.floor(x * 1.1 + 20) % 2) return lit > 1 ? GLOW[1] : VOID;
  };
  p.limb(at(m, o, h(0, 3.2, 0.2)), at(m, o, h(0, 8.2, -0.1)), 4.4 * S, 4.2 * S, m[2], IRON, {
    group: 84,
    clip: (_x, y, z) => y > (z > 0 ? -0.3 : -1.2) * S,
    tex: (t) => {
      // (im Raum des Glieds beginnt y unten: der Schlitz sitzt auf halber Höhe)
      const y0 = t.y;
      t.y -= 3.1 * S;
      const c = slit(t);
      t.y = y0;
      if (c === undefined && y0 < 0.6 * S) t.l += 0.14;
      return c;
    },
  });
  // ---- Kamm und Helmbusch
  p.box(m, o, h(0, 12.2, -0.4), h(0.7, 1.1, 3), RUST, { group: 85, tex: (t) => void (t.l += 0.16) });
  const root = at(m, o, h(0, 12.6, -0.8));
  const mane = (from: V3, to: V3, r0: number, r1: number, i: number): void =>
    p.limb(from, to, r0 * S, r1 * S, m[2], PLUME, { group: 86, tex: (t) => void (Math.floor(Math.atan2(t.nx, t.nz) * 2.4 + i * 0.4 + 20) % 2 ? (t.l -= 0.2) : (t.l += 0.06)) });
  if (hand) {
    // er hält ihn am Busch: der spannt sich bis in die Faust, dahinter hängt der Rest herunter
    mane(root, hand, 1.5, 1.1, 0);
    let c = hand;
    for (let i = 0; i < 2; i++) {
      const b = low(add(c, mul(norm(add([0.5 + 0.2 * T, i ? -1 : 0.1, 0], add(mul(q.wind, 0.5), [0, 0, -0.5]))), 3.4 * K)), 0.8);
      mane(c, b, 1.2, i ? 0.4 : 1.3, i);
      c = b;
    }
    return;
  }
  let c = root;
  for (let i = 0; i < 5; i++) {
    const u = Math.sin(q.wave * TAU - i * 0.9);
    const d = norm(add(add(mul(m[2], -1.1 + i * 0.16), mul(m[1], i ? 0.1 - i * 0.3 : 0.9)), add(add([0, -0.18 * i, 0], mul(q.wind, 0.55)), mul(m[0], 0.22 * u * i * 0.5))));
    const b = low(add(c, mul(d, (i ? 3.5 : 2.4) * S)), 0.9);
    mane(c, b, [1.1, 1.7, 1.9, 1.7, 1.3][i], [1.7, 1.9, 1.7, 1.3, 0.4][i], i);
    c = b;
  }
}

/** Was liegen bleibt, wenn er ohne es aufsteht: der Schild, der Harnisch rutscht ihm herunter, das linke Schulterstück rollt weg (t = 0..1) */
function shed(p: Puppet, t: number): void {
  shield(p, placed('shield', ...HEAP.shield), 0);
  const M = HEAP.chest[1];
  const k = smooth(clamp01(t * 1.5));
  const f = swing(M, rot(-52, -86, 10), k);
  const c = add(HEAP.chest[0], mul(v(-7, -3.2, 5), k));
  c[1] += Math.sin(Math.PI * k) * 3;
  p.ball(f, c, [0, 0, 0], v(7.9, 6.7, 6), IRON, { group: 27, clip: (_x, y, z) => z > 1.4 * K && Math.abs(y) < 5 * K, tex: (s) => (s.nz < 0 ? VOID : iron(1, 0.42)(s)) });
  const o = v(3 + 9 * k, 3 + 5 * Math.sin(Math.PI * k), 8 + 3 * k);
  p.ball(rot(40, -20 - 300 * k, 30), o, [0, 0, 0], v(3.9, 3.4, 4.5), IRON, { group: 32, tex: iron(13, 0.34), clip: (_x, y) => y > -1 * K });
  // der Umhang: ein Flecken Tuch am Boden
  for (const [x, z, r, R] of [[-9, -7, 5, TEAL], [-3, -10, 5.6, TEAL], [3.6, -9, 5, GOLD]] as [number, number, number, Col[]][]) p.ball(UPRIGHT, v(x, 0.6, z), [0, 0, 0], v(r, 0.9, r * 0.6), R, { group: 28, tex: cloth(x) });
}

// ---------------------------------------------------------------- Bewegungen

/** Er steht: die Schildseite vor, das Schwert tief hinter sich – darauf beruht alles andere */
const stance = (...o: Part[]): Pose =>
  pose(
    {
      hip: [0, 27.6, -0.6],
      hr: [-16, 4, 0],
      cr: [-4, 5, 0],
      nr: [18, -6, 0],
      fl: [4.4, 4, 4.4],
      fr: [-5.4, 4, -4.4],
      tl: [6, 0, 0],
      tr: [-38, 0, 0],
      kl: [0.35, 0, 1],
      kr: [-0.5, 0, 1],
      al: 0,
      ar: 1,
      gm: 2,
      gp: [-14, 26, -1],
      gr: [-6, 124, 60],
      hl: [11.5, 34, 9],
      lr: [16, 4, 4],
      hd: [-13, 24, 2],
      el: [1, -0.6, -0.4],
      er: [-1, -0.4, -0.7],
      lp: [0, 0, 0],
      slide: 0.12,
      wind: [0, 0, -0.12],
    },
    ...o,
  );

/** Wache: beide Hände auf dem Knauf, die Spitze im Boden; 0–3 er wartet, 4 der Kiefer klappert, 5 er hebt den Kopf und lauscht */
const guard = (f: number): Pose => {
  const b = [0, 0.5, 1, 0.5, 0.2, 0.4][f];
  return stance({
    hip: [0.4, 27.4 + b * 0.3, -1],
    hr: [-4, 2, 0],
    cr: [2, 9 - b * 2, 0],
    nr: [f === 5 ? 34 : -4, f === 4 ? 14 : f === 5 ? -14 : 8 - b * 3, f === 5 ? 10 : 0],
    fl: [6, 4, 1.4],
    fr: [-6, 4, 0.6],
    tl: [22, 0, 0],
    tr: [-24, 0, 0],
    gp: [-3.4, 33.6, 12],
    gr: [0, 89, 0],
    hl: [13.6, 26 + b * 0.5, 5],
    lr: [34, 8, 4],
    slide: f === 4 ? 0.7 : 0.08,
    wave: b * 0.25,
    lp: [0.06 * b, 0, 0],
    wind: [0.1 * b, 0, -0.06],
  });
};

/** Im Lauf: gebückt hinter dem Schild, das Schwert schleift hinter ihm her */
const charge = (ph: number): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.cos(ph * TAU);
  return stance({
    hip: [0.6 * w, 26.8 - 1.8 * c, -0.4],
    hr: [-10 - 9 * s, 10, 4 * w],
    cr: [8 + 14 * s, 9 - 2 * c, -6 * w],
    nr: [2 - 5 * s, -17 + 2 * c, 4 * w],
    fl: [3.4, L[1], L[0]],
    fr: [-3.4, R[1], R[0]],
    tl: [6, L[2], 0],
    tr: [-8, R[2], 0],
    kl: [0.3, 0, 1],
    kr: [-0.3, 0, 1],
    gp: [-14.4 - 0.8 * s, 24.6 - 0.8 * c, -5.4 + 3 * s],
    gr: [-14 - 5 * s, 140 - 2 * c, 76],
    hl: [9.6 + s, 35 - 1.4 * c, 12 - 2 * s],
    lr: [8 - 6 * s, -4 + 3 * c, 8 + 3 * w],
    lp: [0.2 * w, 0.2 * c, -0.75],
    slide: 0.3 + 0.24 * c,
    wind: [0.1 * s, 0.3, -1.5],
    wave: ph * 2,
  });
};

/** Hinter dem Schild, das Schwert steil neben dem Helm: so schiebt er sich die letzten Schritte heran, die linke Schulter voran */
const wall = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.08) * 2 * TAU);
  return stance({
    hip: [0.6 * s, 24.2 - 0.8 * c, 0],
    hr: [-44 + 4 * s, 7, 3 * s],
    cr: [-6 - 3 * s, 8 + c, -3 * s],
    nr: [46, -10 + 2 * c, 6 * s],
    fl: [1.6, L[1], L[0] * 0.9 + 4],
    fr: [-3.4, R[1], R[0] * 0.9 - 4],
    tl: [-4, L[2], 0],
    tr: [-66, R[2] * 0.7, 0],
    kl: [0.6, 0, 0.8],
    kr: [-0.2, 0, 1],
    gp: [-15.4, 43 + 0.8 * c, 0.6 + 1.4 * s],
    gr: [12 + 4 * s, -62 + 4 * c, 20],
    er: [-1, -0.2, -0.6],
    hl: [5.6, 33.6 + 0.8 * c, 16 + s],
    lr: [-4 + 4 * s, -3, -4 + 2 * s],
    lp: [0.1 * s, 0, 0.12],
    slide: 0.12 + 0.12 * c,
    wind: [0.12 * s, 0.05, -0.6],
    wave: ph,
  });
};

/** Wieder aufgestanden: er hält den Kopf am Busch vor sich her wie eine Laterne und lässt das Schwert kreisen */
const rage = (ph: number): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.cos(ph * TAU);
  return stance({
    hip: [0.9 * w, 26.6 - 2 * c, -0.4],
    hr: [-14 - 12 * s, 14, 5 * w],
    cr: [10 + 20 * s, 7 - 3 * c, -8 * w],
    nr: [0, -10, 0],
    fl: [3.2, L[1], L[0]],
    fr: [-3.2, R[1], R[0]],
    tl: [6, L[2], 0],
    tr: [-8, R[2], 0],
    gp: [-14 - 2 * w, 47 + 4 * s, -3 - 5 * w],
    gr: [-22 * w, -78 + 46 * s, 0],
    er: [-1, 0.2, -0.4],
    hl: [9 - 2 * s, 53 - 2 * c, 15 + 2 * w],
    lr: [0, 0, 0],
    lp: [0.24 * s, 0, -0.3 + 0.2 * c],
    slide: 0.6 + 0.35 * c,
    wind: [0.1 * s, 0.25, -1.4],
    wave: ph * 2,
  });
};

/** Seitlich heran: 0–7 der Spieler ist links von ihm, der Schild voran; 8–15 rechts von ihm, da hält er ihm die Spitze entgegen. Die Füße setzt er über Kreuz. */
const flank = (ph: number, right: boolean): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.08) * 2 * TAU);
  const w = right ? -1 : 1;
  // (dorthin geht er, von ihm aus gesehen: 63° zur Seite)
  const step = (b: V3, p: number[]): V3 => [b[0] + w * 0.82 * p[0], p[1], b[2] + 0.42 * p[0]];
  const q: Part = {
    hip: [0.8 * s, 24.6 - 0.9 * c, 0],
    hr: [w * (12 + 4 * s), 5, w * -3 + 2 * s],
    cr: [w * (8 - 3 * s), 8 + c, w * -4 - 2 * s],
    nr: [w * 46, -8 + 2 * c, 0],
    fl: step([3.2, 0, w * -1.4], L),
    fr: step([-3.2, 0, w * 1.4], R),
    tl: [w > 0 ? 44 : -14, L[2] * 0.7, 0],
    tr: [w > 0 ? 14 : -44, R[2] * 0.7, 0],
    kl: [w > 0 ? 0.6 : -0.1, 0, 1],
    kr: [w > 0 ? 0.1 : -0.6, 0, 1],
    slide: 0.16 + 0.14 * c,
    wind: [-w * 0.5, 0.05, -0.35],
    wave: ph,
  };
  return right
    ? stance(q, { gp: [-19 - s, 33 + 0.8 * c, 7], gr: [-60 + 5 * s, -20 + 5 * c, 50], er: [-0.6, -1, -0.2], hl: [9.6, 31 + c, 9], lr: [20, 2, 6], lp: [-0.1, 0, 0.16 * s] })
    : stance(q, { gp: [-11.6, 45 + c, -5 - s], gr: [36 + 4 * s, -64 + 4 * c, 10], er: [-1, 0, -0.5], hl: [18.6 + s, 37 + 0.8 * c, 8], lr: [62 + 4 * s, -3, -3], lp: [0.12 * s, 0, 0.1] });
};

/** Er wirbelt einmal um sich selbst, das Schwert und die Linke weit draußen: der Umhang fliegt, der Kopf am Busch auch */
const whirl = (i: number): Pose => {
  const ph = i / 8,
    s = Math.sin(ph * TAU),
    c = Math.cos(ph * TAU);
  const up = Math.sin(ph * TAU * 2);
  const q = stance({
    hip: [0, 24.8 + 0.8 * up, 0],
    hr: [0, 6, 5 * s],
    cr: [10, 5, -7 * s],
    nr: [24, -8, 0],
    fl: [4.6 + s, 4 + 3 * Math.max(0, s), 2 * c],
    fr: [-4.6 + s, 4 + 3 * Math.max(0, -s), -2 * c],
    tl: [20, 14 * Math.max(0, s), 0],
    tr: [-20, 14 * Math.max(0, -s), 0],
    gp: [-19, 38 + 3 * s, 7],
    gr: [-74, 4 - 12 * s, 20],
    er: [-1, 0.2, 0],
    hl: [19.6, 41 - 3 * s, -3],
    lr: [86, -4, -12],
    el: [1, 0.1, 0],
    lp: [2.4, 1 + 0.4 * c, -0.9],
    slide: 0.8 + 0.3 * s,
    // (er dreht sich zu seiner Linken: alles Tuch hängt nach)
    wind: [-0.9, 0.55, -1.1],
    wave: ph * 2,
  });
  // der Schweif der Klinge: wo sie eine Vierteldrehung früher war
  const a = (-64 * Math.PI) / 180,
    [x, y, z] = q.gp;
  return { ...q, trail: { ...q, gp: [x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)], gr: [q.gr[0] - 64, q.gr[1], q.gr[2]] } };
};

/** Ohne Eile: das Schwert über der Schulter, ein Bein zieht er nach */
const trudge = (ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.05) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  return stance({
    hip: [1.4 * w, 27.4 - 0.8 * c, -0.6],
    hr: [-8 * s, 4, 5 * w],
    cr: [9 * s, 8 - c, -8 * w],
    nr: [-3 * s, 2, 8 * w],
    fl: [4, L[1], L[0]],
    fr: [-4, Math.min(R[1], 5.4), R[0]],
    tl: [10, L[2], 0],
    tr: [-22, R[2] * 0.6, 0],
    gp: [-10.4, 38 + 0.6 * c, 7],
    gr: [-6, -140 + 3 * s, 0],
    hl: [14.4, 26 - 1.4 * s, 4 - 4 * s],
    lr: [48, 6, 6],
    lp: [0.1 * s, 0, -0.1 * s],
    slide: 0.16 + 0.1 * c,
    wind: [0.1 * s, 0, -0.4],
    wave: ph,
  });
};

// ---- Das Schwert von hinten über den Kopf
const RAISED = stance({ hip: [-0.4, 28.8, -2.4], hr: [-26, -6, 0], cr: [-16, -10, 4], nr: [36, 8, 0], fl: [4.4, 5, 7.4], tl: [4, -12, 0], gp: [-12, 59, -3], gr: [-64, -68, 40], er: [-1, 0.5, -0.2], hl: [9, 38, 13], lr: [14, -10, 0], lp: [0.3, 0, -0.2], slide: 0.8, wind: [0, 0.2, 0.4], wave: 0.2 });
const CHOP = stance({ hip: [0, 26.4, 1.4], hr: [2, 10, 0], cr: [10, 12, 0], nr: [-8, -20, 0], fl: [4.8, 4, 10], fr: [-5, 4.6, -7], tr: [-26, 16, 0], gp: [-6, 47, 19], gr: [10, -24, 50], er: [-1, 0, 0.2], hl: [15, 32, 3], lr: [40, 0, 0], lp: [0.3, 0.1, -0.6], slide: 1, wind: [0, 0.7, -0.8], wave: 0.5 });
const CLEFT = stance({ hip: [0.6, 22.4, 4.4], hr: [14, 22, 0], cr: [16, 22, -3], nr: [-24, -34, 0], fl: [5.4, 4, 13.4], fr: [-5.6, 5.8, -9], tr: [-20, 34, 0], gp: [2.4, 21, 21], gr: [62, 34, 40], er: [-1, 0.2, 0], hl: [18, 27, -3], lr: [60, 10, 10], lp: [0.5, 0.2, -0.8], slide: 0.5, wind: [0, 1, -1], wave: 0.8 });

// ---- Mit der flachen Klinge herum: von rechts hinten bis weit nach links
const COCKED = stance({ hip: [-0.6, 25.6, -2.4], hr: [-34, 6, 0], cr: [-34, 4, 5], nr: [62, -8, 0], fl: [4.6, 4, 6], fr: [-5.4, 4, -4], tl: [-4, 0, 0], tr: [-54, 0, 0], gp: [-18, 45, -7], gr: [-128, -26, 30], er: [-1, 0.2, -0.6], hl: [2, 35, 17], lr: [-26, -4, 4], lp: [0, 0, 0.6], slide: 0.7, wind: [0.2, 0.1, 0.3], wave: 0.2 });
const MOWN = stance({ hip: [0, 25, 1.4], hr: [2, 9, 0], cr: [6, 9, -2], nr: [-4, -16, 0], fl: [5, 4, 9], fr: [-5, 4.4, -6], tr: [-26, 14, 0], gp: [-5, 38, 20], gr: [-10, 2, 40], er: [-1, 0.1, 0.2], hl: [15, 36, 6], lr: [46, -4, 0], lp: [0.7, 0.3, -0.3], slide: 1, wind: [-0.7, 0.4, -0.7], wave: 0.5 });
const REAPED = stance({ hip: [0.8, 23.8, 3], hr: [30, 10, 0], cr: [30, 10, -5], nr: [-48, -14, 0], fl: [5, 4, 11], fr: [-5.4, 5.2, -8], tr: [-14, 28, 0], gp: [13, 30, 14], gr: [92, 16, 40], er: [-0.8, 0.4, 0.5], hl: [20, 34, -6], lr: [84, 4, 4], lp: [0.6, 0.2, -0.9], slide: 0.5, wind: [-1.2, 0.3, -0.5], wave: 0.8 });

// ---- Mit links: der Schild fährt ihm herum – oder der eigene Kopf, am Busch geschwungen wie ein Morgenstern
const DRAWN = stance({ hip: [0.6, 25.4, -2.6], hr: [26, 4, 0], cr: [26, 4, -4], nr: [-46, -8, 0], fl: [5.4, 4, 3], fr: [-5, 4, 3], tl: [40, 0, 0], tr: [-10, 0, 0], hl: [21, 42, -7], lr: [74, -6, -8], lp: [1.4, 1.1, -1], gp: [-13, 27, 9], gr: [-34, 60, 0], el: [1, 0.2, -0.6], slide: 0.7, wind: [0, 0.1, 0.3], wave: 0.2, stowed: 4 });
const SWUNG = stance({ hip: [0, 25.6, 2.4], hr: [-14, 8, 0], cr: [-10, 8, 2], nr: [22, -16, 0], fl: [5.2, 4, 11], fr: [-5.2, 5, -7], tr: [-20, 20, 0], hl: [11, 43, 20], lr: [2, -6, -18], lp: [0.5, 1.05, 1.5], gp: [-15, 28, 0], gr: [-40, 100, 0], el: [1, 0.3, 0], slide: 0.9, wind: [0.4, 0.4, -0.8], wave: 0.5, stowed: 4 });
const PAST = stance({ hip: [-0.6, 24.6, 3.6], hr: [-34, 10, 0], cr: [-28, 10, 4], nr: [50, -14, 0], fl: [5, 4, 12], fr: [-5.4, 5.4, -8], tr: [-24, 28, 0], hl: [-6, 40, 18], lr: [-52, -4, -24], lp: [-1.5, 0.7, 0.5], gp: [-17, 27, -5], gr: [-50, 118, 0], el: [0.8, 0.4, 0.4], slide: 0.4, wind: [0.8, 0.2, -0.4], wave: 0.8, stowed: 4 });

// ---- Treffer: rechte Schulter, Schild, Helm – der dreht sich einmal halb herum und wieder zurück
const RIGHT = stance({ hip: [0.6, 27, -3.4], hr: [-40, -6, 6], cr: [-24, -8, 8], nr: [30, 10, 12], hl: [12, 36, 13], lr: [-20, -6, 0], gp: [-18, 32, -9], gr: [-50, 96, 0], lp: [0.6, 0.2, 0.7], hurt: 2.6, slide: 0.8, wind: [0.2, 0.5, 0.9], wave: 0.2 });
const LEFT = stance({ hip: [-0.8, 27, -3.4], hr: [18, -6, -6], cr: [26, -8, -8], nr: [-24, 8, -12], hl: [19, 38, -2], lr: [62, -20, -16], gp: [-14, 30, 11], gr: [-20, 60, 0], lp: [0.9, 0.5, 0.2], hurt: 2.6, slide: 0.8, wind: [-0.4, 0.5, 0.8], wave: 0.6 });
const HELM = stance({ hip: [0, 26, -4], hr: [-10, 8, 0], cr: [0, 14, 0], nr: [-140, -10, 16], hl: [14, 32, 12], lr: [24, 0, 6], gp: [-16, 30, 3], gr: [-30, 100, 0], lp: [-0.7, 0.6, 0.6], hurt: 2.8, slide: 1, wind: [0, 0.9, 0.5], wave: 0.4 });

// ---------------------------------------------------------------- Sterben
/** Das Licht ist aus: der Schild hängt, wie der Arm eben hängt */
const DEAD: Part = { ...LIMP, el: [1, 0, -0.4], er: [-1, 0, -0.4], stowed: 2, slide: 0.5, lp: [0, 0, 0] };
const DIM: Part = { ...DEAD, off: 0, fire: 1 };
/** Rücklings, in voller Rüstung: es scheppert, das Schwert fällt neben ihn */
const BACK: Key[] = [
  [0, pose(RIGHT, { spray: 0.6, hurt: 3, stowed: 2, fire: 2 })],
  [1.3, pose({ hip: [0, 26.4, -5], hr: [-8, -34, 6], cr: [-4, -20, 4], nr: [0, 20, 8], fl: [5, 15, 13], fr: [-4.8, 7, 8], tl: [8, -50, 0], tr: [-10, -26, 0], ...DIM, gp: [-21, 44, 4], gr: [-40, -30, 40], hl: [18, 46, 4], hd: [-19, 50, -4], hurt: 3.6, spray: 1.1, slide: 1, wind: [0, 1, 1.1], wave: 0.3 })],
  [2.6, pose({ hip: [0, 17, -11], hr: [-8, -80, 4], cr: [0, -12, 0], nr: [0, 14, 4], fl: [5.4, 29, 5], fr: [-5, 23, 9], tl: [10, -100, 0], tr: [-12, -88, 0], ...DIM, gp: [-25, 28, -2], gr: [-70, 10, 70], hl: [20, 34, -16], hd: [-21, 38, -20], hurt: 3.8, spray: 1.2, slide: 1, wind: [0, 1.5, 0.3], wave: 0.6 })],
  [3.7, pose({ hip: [0, 7.4, -14], hr: [-8, -87, 0], cr: [0, 3, 0], nr: [0, 16, 0], fl: [6.4, 21, 3], fr: [-6.4, 16, 6], tl: [14, -92, 0], tr: [-16, -84, 0], ...DIM, gp: [-27, 5, -6], gr: [-96, 4, 88], hl: [21, 8, -26], hd: [-21, 8, -28], hurt: 4, slide: 0.6, wind: [0, 1.2, 0], wave: 0.9 })],
  [4.6, pose({ hip: [0, 8.4, -14], hr: [-8, -83, 0], cr: [0, 7, 0], nr: [0, 26, 0], fl: [8, 7, 10], fr: [-7, 5, 9], tl: [24, -76, 0], tr: [-28, -72, 0], ...DIM, gp: [-28, 2.4, -7], gr: [-104, 0, 88], hl: [22, 6, -20], hd: [-22, 7, -30], hurt: 4, slide: 0.9, wind: [0.3, 0.4, -0.3], wave: 1 })],
  [6.4, pose({ hip: [0, 6.6, -14], hr: [-8, -88, 0], cr: [0, 0, 0], nr: [-34, 6, 0], fl: [10, 3.4, 9], fr: [-8.4, 8, -2], tl: [48, -80, 0], tr: [-26, -30, 0], kl: [0.8, 0, 0.5], kr: [-0.4, 0, 1], ...DEAD, gp: [-28, 1.6, -7], gr: [-108, 0, 88], hl: [22, 3, -14], hd: [-15, 2.4, -40], hurt: 4, slide: 0.9, wind: [0.8, -0.2, -0.4], wave: 1 })],
];
/** Totenwache: er rammt das Schwert in den Boden, sinkt daran auf ein Knie, senkt den Kopf – das Licht geht aus, und so bleibt er. Nur der Helm rollt noch davon. */
const KNELT: Part = { hip: [0, 15.6, -3.4], hr: [0, 8, 0], cr: [0, 20, 0], fl: [5.4, 4, 8.4], fr: [-5.4, 3.4, -13], tl: [10, 0, 0], tr: [-8, 84, 0], kl: [0.3, 0.4, 1], kr: [-0.3, -0.5, 1], gp: [-0.6, 28.6, 14.6], gr: [2, 89, 3], hl: [5.4, 30.6, 14], hd: [-3, 29, 14], ar: 1, gm: 2, al: 0, el: [1, -0.3, 0.1], er: [-1, -0.3, 0.1], lr: LEANT, lp: [0.36, 0, 0.5] };
const VIGIL: Key[] = [
  [0, pose(HELM, { nr: [-20, -12, 8], spray: 0.6, hurt: 3, fire: 2 })],
  [1.4, stance({ hip: [0, 25, -2.4], hr: [0, 6, 2], cr: [2, 14, 0], nr: [0, 4, 6], fl: [5, 4, 5], fr: [-5, 4, -6], gp: [-4, 40, 16], gr: [0, 80, 0], hl: [10, 36, 12], lr: [40, 0, 0], hurt: 3.4, spray: 0.8, slide: 0.6, wind: [0, 0.3, 0.2], wave: 0.3 })],
  [3, pose(KNELT, { nr: [0, 6, 4], hurt: 3.6, slide: 0.4, wind: [0, 0.6, 0], wave: 0.5 })],
  [4.6, pose(KNELT, { cr: [0, 12, 0], nr: [0, -14, -4], hurt: 3.6, slide: 0.9, fire: 2, wind: [0, 0.1, 0.1], wave: 0.8 })],
  [6.4, pose(KNELT, { cr: [0, 22, 0], nr: [0, 26, 4], hurt: 3.6, slide: 0.3, fire: 1, wind: [0, 0.05, 0], wave: 1 })],
  [8, pose(KNELT, { cr: [0, 24, 0], nr: [0, 32, 10], hurt: 3.6, slide: 0.5, off: 1, wind: [0, 0, 0], wave: 1.1 })],
  // (jetzt löst sich der Helm: lp ist seine Mitte, lr seine Drehung; der Schild bleibt, wo er lehnt)
];
const ROLLING: Pose[] = [
  [3.4, 35, 9.4, 40, 14],
  [6.6, 24, 14, 80, 30],
  [10, 6.6, 17.4, 120, 60],
  [13.4, 9.6, 19, 160, 95],
  [16.6, 5.6, 20, 200, 120],
  [18.6, 5.6, 20.4, 214, 140],
].map(([x, y, z, a, b], i) => pose(KNELT, { cr: [0, 24, 0], hurt: 3.6, slide: 0.5, off: 1, stowed: 1, lp: [x, y, z], lr: [a, b * 0.4, b], wind: [0, 0, 0], wave: 1.1 + i * 0.04 }));
/** Im Lauf erwischt: er schlägt lang hin und schlittert auf dem Harnisch, dass die Funken stieben; der Helm hüpft voraus */
const DIVE: Key[] = [
  [0, pose({ hip: [0, 26, 1], hr: [-10, 26, 6], cr: [-8, 16, 6], nr: [6, 0, 8], fl: [3, 5, 8], fr: [-3, 13, -14], tl: [4, 14, 0], tr: [-6, 70, 0], ...DEAD, off: 0, hl: [15, 40, 10], hd: [-15, 38, 12], gp: [-15, 38, 14], gr: [-10, 30, 0], hurt: 3, spray: 0.6, slide: 0.9, wind: [0, 0.6, -1.4], wave: 0.1 })],
  [1.2, pose({ hip: [0, 20, 5], hr: [-6, 60, 6], cr: [-4, 14, 0], nr: [0, -30, 0], fl: [3.6, 8, -11], fr: [-4, 17, -16], tl: [6, 66, 0], tr: [-8, 96, 0], ...DEAD, off: 0, hl: [13, 22, 36], hd: [-13, 24, 34], gp: [-17, 26, 36], gr: [-20, 10, 40], hurt: 3.4, spray: 1.1, slide: 1, wind: [0, 1, -1.2], wave: 0.4 })],
  [2.3, pose({ hip: [0, 13.4, 9], hr: [-4, 96, 4], cr: [0, -6, 0], nr: [0, -34, 0], fl: [4, 25, -12], fr: [-4.4, 30, -8], tl: [6, 130, 0], tr: [-8, 146, 0], ...DIM, hl: [15, 3, 36], hd: [-15, 3, 36], gp: [-20, 5, 44], gr: [-34, 2, 80], hurt: 3.6, spray: 0.8, slide: 0.5, wind: [0, 1.4, -0.8], wave: 0.7 })],
  [3.6, pose({ hip: [0, 7.4, 10], hr: [0, 90, 0], cr: [0, -4, 0], nr: [10, -26, 0], fl: [5, 14, -11], fr: [-5.4, 8, -14], tl: [10, 140, 0], tr: [-12, 130, 0], ...DIM, hl: [16, 3, 30], hd: [-15, 3, 36], gp: [-22, 1.6, 48], gr: [-44, 0, 88], hurt: 3.8, slide: 0.8, wind: [0.1, 0.8, -0.7], wave: 0.9 })],
  [5.2, pose({ hip: [0, 6.8, 10], hr: [0, 87, 0], cr: [0, -11, 0], nr: [0, -40, 0], fl: [6, 3.4, -15], fr: [-7, 3.4, -13], tl: [18, 126, 0], tr: [-30, 124, 0], ...DIM, hl: [17, 3, 24], hd: [-12, 9, 48], gp: [-23, 1.6, 50], gr: [-48, 0, 88], hurt: 3.8, slide: 1, wind: [0, 0.1, -0.2], wave: 1 })],
  [7, pose({ hip: [0, 6.4, 10], hr: [0, 89, 0], cr: [0, 1, 0], nr: [-40, -8, 0], fl: [6.4, 3.4, -15], fr: [-10, 3.4, -11], tl: [24, 126, 0], tr: [-50, 122, 0], kl: [0.5, 0, 0.8], kr: [-1, 0, 0.5], ...DEAD, hl: [17, 3, 16], hd: [-12, 2.4, 50], gp: [-23, 1.6, 50], gr: [-48, 0, 88], hurt: 3.8, slide: 0.6, wind: [-0.8, -0.3, 0.3], wave: 1 })],
];
const SPUN: Key[] = [[0, pose(RIGHT, { spray: 0.6, hurt: 3, stowed: 2 })], ...SPIN.map(([t, q]): Key => [t, pose(q, { ...(t < 4.4 ? DIM : DEAD), hurt: 3.6, slide: 0.8 })])];

function moves(): Partial<Record<MoveName, Move>> {
  const ready = (f: number): Pose => stance({ hip: [0.4 - 0.6 * f, 26 + 0.5 * f, 0], hr: [-30, 6, 0], cr: [-6, 6 - 2 * f, 2 - 3 * f], nr: [34, -10, 4 * f - 2], gp: [-14.6, 34 + 2 * f, 2], gr: [-22, 30 - 6 * f, 20], hl: [7.6, 35 + f, 14], lr: [4, -2, -2], slide: 0.2 + 0.3 * f, wave: f * 0.3 });
  const still = ready(0);
  const many = (n: number, f: (t: number, i: number) => Part): Pose[] => Array.from({ length: n }, (_, i) => pose(f(i / (n - 1), i)));
  const kneel = film(VIGIL, [0, 0.7, 1.4, 2.2, 3, 3.8, 4.6, 5.5, 6.4, 7.2, 8]);
  return {
    wache: { dirs: 8, poses: [0, 1, 2, 3, 4, 5].map(guard) },
    gehen: { dirs: 8, poses: eight(trudge) },
    rennen: { dirs: 8, poses: eight(charge) },
    vor: { dirs: 8, poses: eight(wall) },
    seit: { dirs: 8, poses: [...eight((ph) => flank(ph, false)), ...eight((ph) => flank(ph, true))] },
    toben: { dirs: 8, poses: eight(rage) },
    wirbel: { dirs: 8, poses: Array.from({ length: 8 }, (_, i) => whirl(i)) },
    bereit: { dirs: 3, poses: [still, ready(0.5), ready(1), pose(ready(0.4), { gp: [-15.6, 38, 1], gr: [-30, -34, 40], nr: [30, -14, 8], slide: 0.7, wave: 0.6 })] },
    hoch: { dirs: 3, poses: [between(still, RAISED, 0.55), RAISED, pose(RAISED, { hip: [-0.4, 29.2, -3], cr: [-20, -14, 5], gp: [-11.6, 60, -5], gr: [-84, -74, 40], wave: 0.35 })] },
    hieb: { dirs: 3, poses: [pose(CHOP, { trail: RAISED }), pose(CLEFT, { trail: CHOP }), pose(CLEFT, { hip: [0.6, 22.2, 4.4], wave: 0.95, slide: 0.3 }), between(CLEFT, still, 0.45), between(CLEFT, still, 0.8)] },
    // (0–2 holt aus, 3–7 schlägt)
    maehen: { dirs: 3, poses: [between(still, COCKED, 0.55), COCKED, pose(COCKED, { cr: [-40, 3, 6], gp: [-18, 46, -9], gr: [-140, -30, 30], wave: 0.35 }), pose(MOWN, { trail: COCKED }), pose(REAPED, { trail: MOWN }), pose(REAPED, { cr: [34, 11, -6], wave: 0.95, slide: 0.3 }), between(REAPED, still, 0.45), between(REAPED, still, 0.8)] },
    quer: { dirs: 3, poses: [between(still, DRAWN, 0.55), DRAWN, pose(DRAWN, { hip: [0.8, 24.8, -3.2], cr: [32, 4, -5], hl: [21, 43, -10], lp: [1, 1.6, -1.4], wave: 0.35 })] },
    schwung: { dirs: 3, poses: [pose(SWUNG, { trail: DRAWN }), pose(PAST, { trail: SWUNG }), pose(PAST, { cr: [-32, 11, 5], wave: 0.95, slide: 0.2, lp: [-1.2, 0.1, 0.2] }), between(PAST, still, 0.45), between(PAST, still, 0.8)] },
    treffer: { dirs: 8, poses: [pose(RIGHT, { spray: 0.6 }), between(RIGHT, still, 0.55), pose(LEFT, { spray: 0.6 }), between(LEFT, still, 0.55), pose(HELM, { spray: 0.6 }), between(HELM, still, 0.6)] },
    // Er fällt auseinander; der Haufen (0–3 es glimmt, 4–11 es regt sich); er steht wieder auf
    zerfall: { dirs: 8, poses: many(10, (t, i) => ({ ...RIGHT, solo: 3, slide: 0.07 + 0.93 * t, fire: i < 3 ? 2 : 1, hurt: 0, spray: i < 4 ? 0.3 + 0.3 * i : 0, wind: [0, 1 - t, 0.3 * (1 - t)], wave: t * 0.4 })) },
    haufen: { dirs: 8, poses: Array.from({ length: 12 }, (_, i) => pose(RIGHT, { solo: 3, slide: 1, hurt: 0, fire: i < 4 ? (i & 1 ? 1 : 0) : i < 7 ? 0 : 2, off: i === 2 ? 1 : 0, shells: i < 4 ? 0 : 0.5 + (i - 4) * 0.22, wind: [0, 0, 0], wave: i < 4 ? i * 0.25 : i / 16 })) },
    aufstehen: { dirs: 8, poses: many(10, (t) => ({ ...rage(0.1), hip: [0, 26 - 5 * (1 - t), 0], hr: [-6, 6, 0], cr: [0, 8 + 20 * (1 - t), 0], fl: [5, 4, 3], fr: [-5, 4, -3], tl: [12, 0, 0], tr: [-16, 0, 0], solo: t < 1 ? 4 : 0, slide: t < 1 ? t : 0.9, fire: 2, wave: t * 1.4, wind: [0, 0.8, -0.2] })) },
    todR: { dirs: 5, poses: film(BACK, [0, 0.7, 1.3, 1.9, 2.6, 3.2, 3.7, 4.6, 5.5, 6.4]) },
    todK: { dirs: 5, poses: [...kneel, ...ROLLING] },
    todS: { dirs: 5, poses: film(DIVE, [0, 0.7, 1.3, 1.8, 2.3, 3, 3.6, 4.4, 5.2, 6, 6.5, 7]) },
    todD: { dirs: 5, poses: film(SPUN, [0, 0.7, 1.4, 2.1, 2.9, 3.7, 4.4, 5, 5.7, 6.4]) },
    todX: { dirs: 5, poses: many(14, (_, i) => ({ ...HELM, solo: 5, slide: 0.35 + i, hurt: 0, off: i > 6 ? 1 : 0, fire: i < 3 ? 2 : 1, wind: [0, 0.6, 0], wave: i * 0.2 })) },
    todM: { dirs: 5, poses: many(12, (_, i) => ({ ...HELM, solo: 6, slide: 0.3 + i, hurt: 0, off: i > 5 ? 1 : 0, fire: i < 3 ? 2 : 1, wind: [0, 0.6, 0], wave: i * 0.2 })) },
    hut: { dirs: 8, poses: many(7, (t) => ({ solo: 1, slide: t })) },
  };
}

export const WIEDERGAENGER = new Figur('wg', { rennen: 1.75, gehen: 0.62, vor: 0.95, seit: 0.95, toben: 1.75 }, moves, dress);
