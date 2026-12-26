// Der Schemen: So hieß früher auch die Maske. Er ist auf dem letzten Maskenball gestorben und hat nicht aufgehört zu tanzen, linke Hand oben,
// rechte Hand um eine Taille, die nicht da ist. In dem Kostüm steckt keiner: Die Handschuhe schweben, die Schuhe baumeln, und hinter der Maske
// brennt nur ein kaltes Licht. Wen er berührt, für den ist Aschermittwoch: Der Rausch ist weg.
//
// Weil er keinen Hals hat, kann sich der Leib im Walzer drehen, wie er will: Die Maske sieht einen immer an (gehen: acht Bilder für jede der acht
// Richtungen, in die sie gegen den Leib gedreht sein kann). Er hat drei Gesichter, und sooft er sich auflöst, kommt er mit einem anderen wieder
// (Pose.stowed); die beiden, die er nicht trägt, hängen ihm auf dem Rücken. Darum gibt es jede Bewegung dreimal hintereinander (`thrice`).
import { emi, ramp, type Col } from '../gfx/pix';
import { at, between, bones, eight, Figur, film, pose, TAU, toss, type Arm, type Bones, type Build, type Key, type Move, type MoveName, type Part, type Pose } from './figur';
import { add, cross, len, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type V3 } from './puppe';
import { lane, low, outside, type Body } from './tuch';

/** Der Stoff: verblichenes Elfenbein, Grünspan und altes Rosa */
const IVORY = ramp('#1b1928', '#373347', '#5f596b', '#8f8792', '#bcb3ac', '#d9d0bd');
const TEAL = ramp('#031012', '#082327', '#0f3a3e', '#195456', '#2c7571', '#559a90');
const ROSE = ramp('#1c0710', '#3a101e', '#601c2f', '#883043', '#b0505e', '#d08080');
const BRASS = ramp('#2a1808', '#5c3a12', '#94651f', '#cc9a3a', '#f0cf72', '#fff2be');
/** Handschuhe: das Hellste an ihm */
const KID = ramp('#211e30', '#454058', '#757088', '#a5a0b2', '#cbc6cf', '#dedade');
/** Die Masken von innen: rohes Holz. Von außen: Elfenbein, Teufelsrot, geschwärztes Leder */
const WOOD = ramp('#100b0a', '#221712', '#3a281c', '#573d29', '#785739', '#9a7752');
const DEVIL = ramp('#17040a', '#33080f', '#5a1016', '#861d1e', '#b03a2a', '#d46e46');
const HIDE = ramp('#07090d', '#121a20', '#223038', '#38505a', '#5a7c80', '#93b0a6');
/** Nebel: das bisschen, was von ihm selbst übrig ist */
export const MIST = ramp('#090d20', '#131b3e', '#232f64', '#39498e', '#5c72ba', '#8fa4e0');
const SOUL = emi('#b9c7f6'),
  SOUL2 = emi('#7087e0'),
  SOUL3 = emi('#3d4db0'),
  SOUL4 = emi('#1b2260');
/** Der Geist scheint durch die Nähte: ein kalter Saum um das ganze Kostüm, damit man ihn auch im Finstern kommen sieht. Fällt er, wird der Saum schwächer und erlischt */
const AURA = emi('#3245a2'),
  AURA2 = emi('#1c2768');
const PIT = 0x05060f;

/** Maßstab gegenüber dem Schützen; v() misst seinen Leib */
const K = 1.1;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
const BUILD: Build = { k: K, hip: [3, -1, 0], shoulder: [7.6, 14.6, 0], left: [0, 0, 0], right: [0, 0, 0], knee: 2, hand: 1.6, arm: 1.22 };
/** Die Maske, die er trägt, ist größer als ein Kopf: Man soll auch von weitem sehen, welche es ist */
const BIG = 1.14;
/** So hoch schwebt er (ENEMIES.wraith.fly): Im Leben ist dort der Nullpunkt seiner Bilder, im Tod der Boden */
const HOVER = (0.12 * 64) / K;
/** Seine Gesichter: der Höfling, der Teufel, der Schnabel */
export const FACES = 3;

const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));
const ease = (x: number): number => ((x = clamp01(x)), x * x * (3 - 2 * x));

// ---------------------------------------------------------------- Muster

/** Rauten: u läuft um den Leib, w an ihm entlang; 1 = Grünspan */
const lozenge = (u: number, w: number): number => (Math.floor(u + w) + Math.floor(u - w)) & 1;
const motley =
  (n: number, h: number, dim = 0) =>
  (s: Spot): void => {
    const u = (Math.atan2(s.nx, s.nz) / TAU) * n + 0.5,
      w = h * s.t;
    if (lozenge(u, w)) s.ramp = TEAL;
    s.l -= dim + (Math.sin(s.t * 13 + u * 3) > 0.7 ? 0.12 : 0);
  };

// ---------------------------------------------------------------- Die Masken

/** Was auf der Maske ist: j = welche; x, y in ihrem eigenen Maß (sie ist gut zehn breit und vierzehn hoch). lit: 0 = ihre Augen sind leer */
function face(j: number, k: number, lit: number): (s: Spot) => Col | void {
  const eye = (d: number): Col => (lit <= 0 ? PIT : d < (lit > 2 ? 0.8 : 0.5) ? (lit > 1 ? SOUL : SOUL2) : lit > 1 ? SOUL3 : PIT);
  return (s) => {
    const x = s.x / k,
      y = s.y / k,
      a = Math.abs(x);
    s.l += 0.04;
    // (lit > 3: sie ist gesprungen, und das Licht quillt durch den Sprung)
    if (lit > 3) {
      const c = Math.abs(x - 0.7 - 0.12 * y - 2.6 * Math.abs((((y * 0.3) % 1) + 1) % 1 - 0.5) + 0.65);
      if (c < 0.55) return c < 0.3 ? SOUL : SOUL2;
      if (y > 0 && Math.abs(x - 0.9 * y - 1) < 0.35 && y < 5) return SOUL3;
    }
    if (j === 0) {
      // der Höfling: gepudert, gelangweilt, eine Raute über dem linken Auge
      const d = Math.hypot((a - 2.2) / 1.65, (y - 1.1 - 0.2 * (a - 2.2)) / 0.95);
      if (d < 1) return eye(d);
      if (d < 1.35) s.l -= 0.2;
      if (x > 0 && Math.abs(x - 2.2) / 1.35 + Math.abs(y - 1.2) / 4.1 < 1) return void (s.ramp = TEAL);
      if (a > 0.7 && a < 4.2 && Math.abs(y - 3.5 - 0.5 * Math.cos((a - 2) * 1.1)) < 0.42) return WOOD[1];
      if (Math.hypot(a - 3.1, y + 1.7) < 1.25) return void ((s.ramp = ROSE), (s.l += 0.12));
      const m = -3.7 + 0.14 * x * x;
      if (a < 2 && Math.abs(y - m) < 0.62) return lit > 1 && Math.abs(y - m) < 0.3 ? SOUL3 : ROSE[Math.abs(y - m) < 0.22 ? 1 : 3];
      if (Math.hypot(x + 2.6, y + 3.4) < 0.42) return PIT;
    } else if (j === 1) {
      // der Teufel: er lacht mit den Augen und mit allen Zähnen
      if (Math.hypot(a - 2.3, y - 0.7) < 1.85 && Math.hypot(a - 2.3, y + 0.75) > 1.75) return eye(Math.abs(Math.hypot(a - 2.3, y - 0.7) - 1.1));
      const top = Math.hypot(x, y - 3.9),
        low_ = Math.hypot(x * 0.96, y - 0.6);
      if (y < -0.9 && top > 5.6 && low_ < 5.3) {
        const e = Math.min(top - 5.6, (5.3 - low_) * 0.9);
        if (e < 0.32) return DEVIL[0];
        const n = Math.floor(x * 0.95 + 20);
        return Math.abs(x * 0.95 + 20 - n - 0.5) > 0.4 ? PIT : top - 5.6 < 5.3 - low_ ? IVORY[lit > 1 ? 5 : 4] : IVORY[3];
      }
      if (y > 3.4 && Math.sin(y * 3.1 + a * 0.7) > 0.5) s.l -= 0.2;
      if (a > 3 && y < 0.4 && y > -2 && Math.sin((a + y) * 3) > 0.6) s.l -= 0.16;
    } else {
      // der Schnabel: genähtes Leder, zwei runde Gläser in Messing
      const d = Math.hypot(a - 2.45, y - 1.1);
      if (d < 1.3) return eye(d / 1.3);
      if (d < 2) return BRASS[y > 1.1 ? 3 : 2];
      if (a < 0.4 && y > 2.4) return Math.floor(y * 1.4) & 1 ? BRASS[2] : HIDE[0];
      if (Math.abs(a - 4.1) < 0.3 && Math.floor(y * 1.3 + 20) & 1) return WOOD[3];
      if (Math.sin(x * 1.7 + y * 2.3) > 0.82) s.l -= 0.12;
    }
  };
}

/** Eine Maske: vorn geschnitzt und bemalt, hinten hohl. M = ihre Achsen, o = Mitte ihres Rands, sc = Größe; broken: die linke Hälfte ist ab (−1: nur diese Hälfte) */
function mask(p: Puppet, M: M3, o: V3, j: number, lit: number, group: number, sc = 1, broken = 0): void {
  const k = K * sc,
    w = (x: number, y: number, z: number): V3 => at(M, o, [x * k, y * k, z * k]);
  const R = [IVORY, DEVIL, HIDE][j];
  // (der Sprung läuft gezackt von der Stirn bis zum Kinn)
  const keep = (x: number, y: number): boolean => {
    if (!broken) return true;
    const e = 0.7 + 0.12 * y + 1.1 * Math.abs((((y * 0.42) % 1) + 1) % 1 - 0.5) * 2 - 0.5;
    return broken > 0 ? x < e : x > e;
  };
  p.ball(M, o, [0, 0, -0.6 * k], [5.4 * k, 7 * k, 4.1 * k], R, { group, clip: (x, y, z) => z > 0.4 * k && keep(x / k, y / k), tex: face(j, k, lit) });
  // von hinten: rohes Holz, und das Licht fällt durch die Augen
  p.ball(M, o, [0, 0, 0], [5.1 * k, 6.7 * k, 0.6 * k], WOOD, {
    group: group + 1,
    clip: (x, y) => keep(x / k, y / k),
    tex: (s): Col | void => {
      const x = Math.abs(s.x / k),
        y = s.y / k,
        r = Math.hypot(x / 5, y / 6.6);
      if (Math.hypot(x - 2.2, y - 1.1) < 1.1) return lit > 0 ? SOUL3 : PIT;
      s.l = 0.62 - 0.5 * (1 - r) + (Math.sin(y * 2.4 + x * 0.6) > 0.6 ? 0.1 : 0);
    },
  });
  if (j === 0) p.limb(w(0, 2, 3.1), w(0, -1.3, 4.6), 0.65 * k, 1.05 * k, M[2], R, { group });
  else if (j === 1) {
    p.ball(M, w(0, -0.2, 3.6), [0, 0, 0], [1.5 * k, 1.2 * k, 1.5 * k], R, { group, tex: (s) => void (s.l += 0.06) });
    for (const s of [1, -1]) {
      if (broken && (broken > 0) === s > 0) continue;
      p.limb(w(s * 0.8, 2.9, 3.6), w(s * 4.3, 4.6, 1.8), 0.8 * k, 0.65 * k, M[2], R, { group });
      const a = w(s * 5.8, 8, 1.4);
      p.limb(w(s * 3.3, 5.2, 1.2), a, 1.5 * k, 1.1 * k, M[2], IVORY, { group: group + 2, tex: (t) => void (t.l -= 0.16 + (Math.floor(t.t * 5) & 1 ? 0.14 : 0)) });
      p.limb(a, w(s * 4.9, 11.6, 2.6), 1.1 * k, 0.3 * k, M[2], IVORY, { group: group + 2, tex: (t) => void (t.l -= 0.02) });
    }
  } else if (broken >= 0) {
    const a = w(0, -2, 7),
      b = w(0, -5.2, 10);
    const seam = (t: Spot): Col | void => (Math.abs(t.nx) < 0.18 && t.nz > 0 ? (Math.floor(t.t * 6) & 1 ? BRASS[2] : HIDE[0]) : void (t.l += 0.05));
    p.limb(w(0, -0.5, 2.6), a, 2.5 * k, 1.7 * k, M[1], R, { group: group + 2, tex: seam });
    p.limb(a, b, 1.7 * k, 0.4 * k, M[1], R, { group: group + 2, tex: seam });
    for (const s of [1, -1]) p.ball(M, w(s * 1.3, -1.2, 5.2), [0, 0, 0], [0.5 * k, 0.5 * k, 0.8 * k], HIDE, { group: group + 2, tex: () => PIT });
  }
}

/** Das Band, mit dem sie gebunden ist: zwei Enden wehen hinterher */
function ribbons(p: Puppet, M: M3, o: V3, q: Pose, sc = 1): void {
  for (const s of [1, -1]) {
    const from = at(M, o, v(s * 4.6 * sc, 1.4 * sc, -0.6)),
      knot = at(M, o, v(s * 0.8, 1.2, -6.6 * sc));
    p.limb(from, knot, 0.75 * K, 0.6 * K, M[1], ROSE, { group: 66 });
    const L = lane(q, knot, 4, 3.3 * K, s * 1.3, { pull: add([0, -0.7, 0] as V3, add(mul(q.lp, 0.5), mul(M[2], -0.5))), more: 0.12, out: mul(M[0], s), spread: 0.25, side: M[0], curl: 1.4 }, (e) => low(e, 0.6));
    const wide = mul(M[1], 0.95 * K);
    for (let i = 0; i < 4; i++) p.cloth(add(L[i], wide), add(L[i + 1], wide), sub(L[i], wide), sub(L[i + 1], wide), ROSE, { group: 66, clip: i === 3 ? (u, w) => u < 0.35 + 1.3 * Math.abs(w - 0.5) : undefined, tex: (t) => void (t.l += t.z > 0 ? 0.08 : -0.08) });
  }
}

// ---------------------------------------------------------------- Was hinter der Maske ist

/** Niemand: ein Knäuel Nebel, so groß wie ein Kopf. open = so weit klafft es auf, wenn er die Maske abnimmt: ein Loch, und um den Rand steht kaltes Licht */
function soul(p: Puppet, N: M3, c: V3, q: Pose, open: number, lit: boolean, bare = false): void {
  const r = 3.7 + 2.5 * open,
    gape = open > 0.2,
    t = q.wave * TAU;
  p.ball(N, c, [0, 0, 0], v(r * 0.95, r * 1.12, r * 0.85), MIST, {
    group: 50,
    tex: (s): Col | void => {
      const a = Math.atan2(s.y, s.x),
        d = Math.hypot(s.x, s.y / 1.12) / (r * K);
      if (!lit) return void (s.l = 0.05 + 0.1 * Math.sin(a * 3 - d * 8));
      if (gape && s.z > -0.5) {
        const w = Math.sin(a * 2 + d * 7 + t * 2);
        // (wie eine Sonnenfinsternis: schwarz bis fast an den Rand. Mit einem hellen Ring weiter innen sähe es aus wie ein Auge)
        if (d < 0.66) return w > 0.86 && d > 0.2 ? SOUL4 : PIT;
        return d < 0.76 ? (w > -0.5 ? SOUL2 : SOUL3) : d < 0.93 ? (w > -0.1 ? SOUL : SOUL2) : SOUL3;
      }
      const w = Math.sin(a * 3 - d * 8 + t * 2);
      // (bare: die halbe Maske fehlt, man sieht hinein)
      if (bare && s.z > 0) return d < 0.42 ? PIT : w > 0 ? SOUL2 : w > -0.6 ? SOUL3 : SOUL4;
      // (von hinten und solange die Maske sitzt: nur ein Glimmen, das sich dreht)
      if (w > 0.72 && d < 0.8) return SOUL3;
      s.l = 0.22 + 0.16 * w;
    },
  });
  if (!lit) return;
  // Fetzen davon züngeln heraus: hinter der Maske nach oben, am Loch ringsum, alle in dieselbe Richtung gebogen
  const n = gape ? 9 : 5;
  for (let i = 0; i < n; i++) {
    const a = gape ? (i / n) * TAU - t * 0.5 + 0.3 * noise(i, 4) : (i / (n - 1) - 0.5) * 3 + 0.2 * Math.sin(t + i);
    const P = (b: number, e: number): V3 => at(N, c, v(Math.sin(b) * e * (gape ? 1 : 0.7), Math.cos(b) * e * (gape ? 1.1 : 0.8) + (gape ? 0 : 0.2 * e), gape ? -0.8 : -0.75 * e));
    const l = (gape ? 1.6 + 2.6 * open : 2.6) * (0.6 + 0.8 * noise(i, Math.floor(q.wave * 8)));
    const A = P(a, r * 0.84),
      M = add(P(a - (gape ? 0.3 : 0), r + l * 0.4), mul(q.lp, 0.6)),
      Z = add(P(a - (gape ? 0.75 : 0), r + l), mul(q.lp, 1.8));
    p.limb(A, M, 1.6 * K, 1 * K, N[2], MIST, { group: 51, tex: (s) => (s.f > 0.45 && gape ? (s.t < 0.5 ? SOUL2 : SOUL3) : s.f > 0.7 && s.t < 0.7 ? SOUL3 : void (s.l = 0.5)) });
    p.limb(M, Z, 1 * K, 0.3 * K, N[2], MIST, { group: 51, tex: (s) => (gape && s.t < 0.5 && s.f > 0.5 ? SOUL3 : void (s.l = 0.42)) });
  }
}

/** Eine Feder aus fünf Stücken, von o in Richtung d. i = die wievielte (ungerade sind rosa), L = Länge; snapped: geknickt. lp = wohin es sie zieht */
function plume(p: Puppet, N: M3, o: V3, d: V3, i: number, L: number, q: Pose, snapped = false, sc = 1): void {
  const base = i & 1 ? ROSE : TEAL,
    g = 61 + (i & 1),
    n = 5;
  let r0 = 0.7 * sc;
  for (let k = 0; k < (snapped ? 3 : n); k++) {
    const bent = snapped && k === 2;
    d = norm(add(d, add(mul(q.lp, 0.07 + 0.06 * k), add(mul(N[0], 0.09 * Math.sin(q.wave * TAU - k * 0.9 + i)), bent ? mul(add(N[0], [0, -1.6, 0] as V3), 1.1) : ([0, 0, 0] as V3)))));
    const e = low(add(o, mul(d, (L / n) * K)), 0.6),
      r1 = [1.7, 2.3, 2.6, 2.3, 0.4][k] * sc;
    let side = cross(d, N[2]);
    side = len(side) < 0.2 ? N[0] : norm(side);
    const A = mul(side, r0 * K),
      Z = mul(side, r1 * K);
    p.cloth(add(o, A), add(e, Z), sub(o, A), sub(e, Z), base, {
      group: g,
      tex: (s): Col | void => {
        const t = (k + s.x) / n,
          m = Math.abs(s.y - 0.5);
        if (m < 0.09 * (1 + t)) return WOOD[t > 0.8 ? 2 : 3];
        // (wenige große Flecken: feine Streifen verschwimmen in dieser Größe zu Rauschen)
        const eye = Math.hypot((t - 0.77) * 5, m * 1.5);
        if (eye < 0.3) return PIT;
        if (eye < 0.62) return void ((s.ramp = i & 1 ? TEAL : BRASS), (s.l += 0.12));
        if (m > 0.36 && t > 0.3) return void ((s.ramp = IVORY), (s.l += 0.05));
        if (t > 0.34 && t < 0.42) s.ramp = IVORY;
        s.l += 0.06 - 0.16 * m;
      },
    });
    p.limb(o, e, 0.4 * K * sc, 0.32 * K * sc, N[2], WOOD, { group: g });
    o = e;
    r0 = r1;
  }
}

/** Der Kopfputz: sieben lange Federn an einem Reif, der auf dem Nebel sitzt */
function crown(p: Puppet, N: M3, c: V3, q: Pose, torn: boolean): void {
  p.ball(times(N, rot(0, -10, 0)), at(N, c, v(0, 2.6, -0.4)), [0, 0, 0], v(5.1, 1.25, 4.9), ROSE, {
    group: 60,
    tex: (s): Col | void => (Math.abs((((Math.atan2(s.x, s.z) / TAU) * 9 + 20) % 1) - 0.5) < 0.16 ? BRASS[s.y > 0 ? 4 : 2] : void 0),
  });
  for (let i = -3; i <= 3; i++) {
    if (torn && (i === -3 || i === 2)) continue;
    const a = i * 0.43 + 0.05 * Math.sin(q.wave * TAU + i * 1.4);
    plume(p, N, at(N, c, v(Math.sin(a) * 4.3, 2.2 + Math.cos(a) * 2.6, -0.9 - 0.3 * (i & 1))), norm(turn(N, [Math.sin(a), Math.cos(a), -0.3])), i, (18.5 - 1.7 * Math.abs(i)) * (i & 1 ? 0.9 : 1), q, torn && (i === 0 || i === 1));
  }
}

// ---------------------------------------------------------------- Das Kostüm

/** Ein Handschuh ohne Hand: lange, spitze Finger. curl: 0 = gestreckt, 1 = greift */
function glove(p: Puppet, A: Arm, curl: number, g: number, free = 0): void {
  // (free: Schwebt er weit weg vom Ärmel, richtet er sich auf und zeigt einem die Handfläche)
  const U = rot(A.s * -14, 14, A.s * 12),
    y = norm(mix(A.M[1], U[1], free)),
    x = norm(cross(y, mix(A.M[2], U[2], free))),
    M: M3 = free > 0 ? [x, y, cross(x, y)] : A.M,
    w = (x: number, y: number, z: number): V3 => at(M, A.hand, v(x, y, z));
  // (die Handfläche läge sonst im eigenen Schatten)
  const pale = (s: Spot): void => void (s.l += 0.2 * free);
  // (die Stulpe steht offen: Man sieht, dass nichts darin ist)
  p.limb(w(0, -3.4, 0), w(0, -0.6, 0), 2.3 * K, 1.5 * K, M[2], KID, { group: g, tex: (s): Col | void => (s.t < 0.02 ? PIT : s.t < 0.24 ? void ((s.ramp = TEAL), (s.l += 0.1)) : pale(s)) });
  p.ball(M, A.hand, v(0, 1, 0), v(1.95, 2.2, 1.2), KID, { group: g, tex: (s) => void (s.nz < -0.4 && Math.abs(Math.abs(s.x / K) - 0.7) < 0.25 ? (s.l -= 0.25) : pale(s)) });
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.12,
      l = [4.8, 6.2, 6, 4.7][i];
    const a = w(x * 0.9, 2.4, 0),
      b = low(w(x * 1.6, 2.4 + l * (0.5 - 0.1 * curl), 0.3 + curl * 1.7), 0.7),
      c = low(w(x * 1.9, 2.4 + l * (1 - 0.46 * curl), curl * 4.2), 0.5);
    p.limb(a, b, 0.85 * K, 0.75 * K, M[2], KID, { group: g + 1 + (i & 1), tex: pale });
    p.limb(b, c, 0.75 * K, 0.32 * K, M[2], KID, { group: g + 1 + (i & 1), tex: (s) => void (s.l += 0.05 + 0.2 * free) });
  }
  const t = w(A.s * -2.7, 2.8, 0.9);
  p.limb(w(A.s * -1.4, 0.6, 0.3), t, 0.85 * K, 0.7 * K, M[2], KID, { group: g + 1, tex: pale });
  p.limb(t, low(w(A.s * -3, 5, 1.4 + 1.3 * curl), 0.5), 0.7 * K, 0.32 * K, M[2], KID, { group: g + 1, tex: pale });
}

const bell = (p: Puppet, M: M3, o: V3, r: number, g: number): void =>
  p.ball(M, o, [0, 0, 0], v(r, r, r), BRASS, { group: g, tex: (s): Col | void => (s.y < -0.1 * r && (Math.abs(s.x) < 0.3 * r || Math.abs(s.y + 0.35 * r * K) < 0.16 * r) ? PIT : void (s.l -= 0.06)) });

/** Ein Schnabelschuh: leer, und an der Spitze hängt eine Schelle */
function shoe(p: Puppet, T: M3, a: V3, g: number): void {
  const w = (x: number, y: number, z: number): V3 => at(T, a, v(x, y, z));
  p.limb(w(0, 1, -0.4), w(0, -1.4, 0.2), 1.9 * K, 1.7 * K, T[2], ROSE, { group: g });
  p.limb(w(0, -1.8, -0.6), low(w(0, -1.9, 5), 0.9), 1.7 * K, 1.2 * K, T[1], ROSE, { group: g, tex: (s) => void (s.l += 0.05) });
  const t = low(w(0, -0.4, 8.6), 0.8);
  p.limb(low(w(0, -1.9, 5), 0.9), t, 1.2 * K, 0.45 * K, T[1], ROSE, { group: g });
  bell(p, T, low(w(0, 1.2, 9), 1.2), 1.15, g + 1);
}

/** Die Halskrause: ein Rad aus dicken Falten, vorn tiefer, damit man von oben darauf sieht; darunter noch eins in Rosa */
function ruff(p: Puppet, C: M3, o: V3, sc = 1): void {
  const M = times(C, rot(0, 17, 0));
  for (const [R, y, h, g] of [[8.2, -1.9, 1.1, 45], [9.6, 0, 1.7, 46]]) {
    const n = 22;
    const P = (i: number, r: number, e: number): V3 => {
      const a = (i / n) * TAU;
      return low(at(M, o, v(Math.sin(a) * r * sc, y + (i & 1 ? e : -e), Math.cos(a) * r * sc)), 0.6);
    };
    for (let i = 0; i < n; i++)
      p.cloth(P(i, 2.2, 0.2), P(i, R, h), P(i + 1, 2.2, 0.2), P(i + 1, R, h), g === 45 ? ROSE : KID, {
        group: g,
        tex: (s): Col | void => {
          if (g === 46 && s.x > 0.8) return void ((s.ramp = IVORY), (s.l += i & 1 ? 0.05 : 0.22));
          s.l += (i & 1 ? -0.2 : 0.08) - 0.3 * (1 - s.x);
        },
      });
  }
}

/** Die Schöße: ein Rock aus Zaddeln, vorn offen; gr[1] = wie weit er sich bauscht. Darunter schleppt er Nebel hinter sich her */
function skirt(p: Puppet, q: Pose, B: Bones, S: Body, torn: boolean): void {
  const { H, hip } = B;
  const off = outside(S, 0.9 * K);
  const m = 11,
    n = 5;
  const lanes: V3[][] = [];
  for (let j = 0; j <= m; j++) {
    const a = 0.42 + (j / m) * (TAU - 0.84),
      f: V3 = [Math.sin(a), 0, Math.cos(a)];
    const o = at(H, hip, v(f[0] * 4.9, 2.6, f[2] * 4.2)),
      out = turn(H, f);
    const back = 0.5 - 0.5 * Math.cos(a);
    lanes.push(lane(q, o, n, (3.1 + 1.7 * back) * K, j * 1.1, { pull: add([0, -1, 0] as V3, mul(q.wind, 0.6 + 0.5 * back)), more: 0.05, out, spread: 0.2 + 0.55 * q.gr[1], side: [out[2], 0, -out[0]], curl: 0.75 }, off));
  }
  for (let j = 0; j < m; j++) {
    const A = lanes[j],
      Z = lanes[j + 1];
    if (torn && (j === 3 || j === 8)) continue;
    for (let i = 0; i < n; i++) {
      const tip = i - (n - 2);
      p.cloth(A[i], A[i + 1], Z[i], Z[i + 1], IVORY, {
        group: 30 + (j & 1),
        clip: tip >= 0 ? (u, w) => Math.abs(w - 0.5) < 0.52 * (1 - (tip + u) / 2) + 0.02 : torn && noise(i, j) > 0.72 ? (u, w) => Math.hypot(u - 0.5, w - 0.5) > 0.36 : undefined,
        tex: (s): Col | void => {
          // innen ist er rosa gefüttert
          if (s.z < 0) return void ((s.ramp = ROSE), (s.l -= 0.08));
          // eine Raute geht über zwei Bahnen: kleinere sähen aus wie Tarnzeug
          if (lozenge((j + s.y) / 2, (i + s.x) / 2.3 + 0.25)) s.ramp = TEAL;
          s.l += 0.05;
        },
      });
    }
    // an jeder zweiten Zaddel eine Schelle
    if (!(j & 1) && !(torn && j > 6)) bell(p, H, mix(A[n], Z[n], 0.5), 0.95, 33);
  }
  // Statt eines Leibs schleppt er Nebel darunter hervor: ein paar Zungen, die dünner werden und ausfransen
  for (let j = 0; j < 7; j++) {
    const a = (j / 7) * TAU + 0.5,
      f = turn(H, [Math.sin(a), 0, Math.cos(a)]),
      side = norm([f[2], 0.001, -f[0]]);
    const L = lane(q, at(H, hip, v(Math.sin(a) * 2.6, -4, Math.cos(a) * 2.6 - 0.8)), 6, (3.4 + 1.3 * noise(j, 5)) * K, j * 1.9 + 2, { pull: add([0, -1, 0] as V3, mul(q.wind, 1.6)), more: 0.07, out: f, spread: 0.16, side, curl: 1.8 }, (o) => low(o, 0.6));
    for (let i = 0; i < 6; i++) {
      const w0 = mul(side, (2.7 - 0.42 * i) * K),
        w1 = mul(side, (2.7 - 0.42 * (i + 1)) * K);
      p.cloth(add(L[i], w0), add(L[i + 1], w1), sub(L[i], w0), sub(L[i + 1], w1), MIST, {
        group: 24 + (j & 1),
        clip: i > 2 ? (u, w) => noise(Math.floor(u * 3) + i * 5 + j, Math.floor(w * 3) + j * 9 + Math.floor(q.wave * 8)) > 0.1 * (i + u) - 0.18 : undefined,
        tex: (s): Col | void => (i > 2 && noise(Math.floor(s.x * 4) + i * 3, Math.floor(s.y * 3) + j * 5 + Math.floor(q.wave * 8)) > 0.88 ? SOUL3 : void (s.l = 0.62 - 0.07 * i + (Math.abs(s.y - 0.5) < 0.2 ? 0.12 : 0))),
      });
    }
  }
}

/** Hängt das Kostüm an das Skelett in dieser Haltung. */
function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = MIST;
  p.sparks = [SOUL, SOUL3];
  const j = q.stowed,
    torn = q.worn > 0;
  if (q.solo === 1) return lost(p, q);
  const B = bones(q, BUILD);
  const { H, hip, C, waist, N, neck } = B;
  if (q.solo === 2) return burst(p, q, B);
  const alive = q.off === 0;
  const gone = q.solo ? q.shells : 0;
  p.rim = gone < 4 ? AURA : gone < 8 ? AURA2 : null;
  // (die Handschuhe hängen an nichts: gp trägt sie noch ein Stück weiter, als der Ärmel reicht)
  for (const A of B.arms) A.hand = low(add(A.hand, v(q.gp[0] * A.s, q.gp[1], q.gp[2])), 1.6 * K);
  // ================================================================ Beine: Pluderhosen, Strümpfe, und dann baumeln da noch zwei Schuhe
  const S: Body = [];
  for (const { left, j: h, k, a, T, front } of B.legs) {
    const g = left ? 10 : 15;
    const m = mix(h, k, 0.5);
    p.limb(h, m, 2.9 * K, 3.9 * K, front, IVORY, { group: g, tex: motley(4, 0.9, -0.06) });
    p.limb(m, k, 3.9 * K, 2.1 * K, front, IVORY, { group: g, tex: (s) => (s.t > 0.8 ? void (s.ramp = ROSE) : motley(4, 0.9, -0.02)({ ...s, t: s.t + 1 } as Spot)) });
    p.limb(k, a, 1.6 * K, 1.2 * K, front, IVORY, { group: g + 1, tex: (s) => void (Math.floor(s.t * 6) & 1 ? (s.ramp = ROSE) : (s.l -= 0.05)) });
    if (!(torn && left)) shoe(p, T, a, g + 2);
    S.push([h, k, 3.2 * K], [k, a, 1.6 * K]);
  }
  // ================================================================ Rumpf: auf Taille geschnitten, und vorn drei Pompons
  p.ball(H, hip, v(0, 0.6, 0), v(4.8, 3.6, 4), IVORY, { group: 2, tex: (s) => motley(6, 1)({ ...s, t: s.y / (6 * K) } as Spot) });
  const doublet = (s: Spot): Col | void => {
    const y = s.y / K,
      a = Math.atan2(s.x, s.z);
    if (lozenge((a / TAU) * 6 + 0.5, y / 7.4 + 0.3)) s.ramp = TEAL;
    s.l += s.z > 0 ? 0.12 : 0.04;
    // Naht in der Mitte des Rückens und unter den Armen
    if (Math.abs(Math.abs(a) - 1.57) < 0.07) s.l -= 0.2;
    if (s.z < 0 && Math.abs(s.x) < 0.4 * K) s.l -= 0.24;
  };
  p.limb(at(H, hip, v(0, 1, 0)), at(C, waist, v(0, 7, 0)), 3.9 * K, 4.9 * K, C[2], IVORY, { group: 3, tex: motley(6, 1, -0.1) });
  p.ball(C, waist, v(0, 9.6, 0.2), v(6.4, 6.6, 4.9), IVORY, { group: 3, tex: doublet });
  for (let i = 0; i < 3; i++) p.ball(C, waist, v(0, 4.8 + 3.5 * i, 4.5 + 0.5 * Math.sin(i * 1.4)), v(1.35, 1.35, 1.2), ROSE, { group: 4, tex: (s) => void (s.l += 0.12 + 0.12 * Math.sin(s.x * 5) * Math.sin(s.y * 5)) });
  S.push([hip, waist, 4.4 * K], [waist, at(C, waist, v(0, 12, 0)), 5.4 * K]);
  // der Gürtel mit den Schellen
  p.ball(H, at(H, hip, v(0, 3, 0)), [0, 0, 0], v(4.9, 1.05, 4.4), ROSE, { group: 5, tex: (s) => void (s.l -= 0.04) });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.39;
    bell(p, H, add(at(H, hip, v(Math.sin(a) * 5.3, 1.9 + 0.4 * Math.sin(q.wave * TAU + i * 2), Math.cos(a) * 4.8)), mul(q.wind, 0.8)), 1.35, 6 + (i & 1));
  }
  skirt(p, q, B, S, torn);
  // die Gesichter, die er gerade nicht trägt
  if (q.solo !== 7) {
    const back = times(C, rot(180, -8, 0));
    mask(p, times(back, rot(0, 0, 16)), at(C, waist, v(2.4, 11.4, -5.4)), (j + 1) % FACES, 0, 70, 0.62);
    mask(p, times(back, rot(0, 0, -14)), at(C, waist, v(-2.2, 5.2, -5.2)), (j + 2) % FACES, 0, 74, 0.62);
  }
  // ================================================================ Arme: Puffärmel, ein Aufschlag aus Spitze – und dann lange nichts
  for (const A of B.arms) {
    const g = A.left ? 80 : 90;
    const m = mix(A.sh, A.e, 0.55),
      wrist = sub(A.hand, v(q.gp[0] * A.s, q.gp[1], q.gp[2])),
      end = mix(A.e, wrist, 0.36);
    A.hand = low(add(A.hand, mul(norm(sub(wrist, A.e)), 2 * K)), 1.6 * K);
    p.limb(A.sh, m, 3.2 * K, 3.7 * K, C[2], TEAL, { group: g, tex: (s) => void (Math.abs((((Math.atan2(s.nx, s.nz) / TAU) * 6 + 20) % 1) - 0.5) < 0.2 ? ((s.ramp = ROSE), (s.l -= 0.05)) : 0) });
    p.limb(m, A.e, 3.7 * K, 1.8 * K, C[2], TEAL, { group: g, tex: (s) => void (Math.abs((((Math.atan2(s.nx, s.nz) / TAU) * 6 + 20) % 1) - 0.5) < 0.2 ? ((s.ramp = ROSE), (s.l -= 0.05)) : 0) });
    p.limb(A.e, end, 1.9 * K, 2.7 * K, C[2], IVORY, { group: g + 1, tex: motley(4, 1.4) });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU,
        b = ((i + 1) / 9) * TAU;
      const P = (c: number, r: number, y: number): V3 => low(at(A.M, end, v(Math.sin(c) * r, y, Math.cos(c) * r)), 0.6);
      p.cloth(P(a, 1.9, 0), P(a, 3.5, 2.4 + 0.7 * (i & 1)), P(b, 1.9, 0), P(b, 3.5, 2.4 + 0.7 * ((i + 1) & 1)), KID, { group: g + 2, tex: (s): Col | void => (s.x > 0.45 && Math.hypot((s.x - 0.7) * 2, s.y - 0.5) < 0.24 ? KID[1] : void 0) });
    }
    if (alive)
      for (let i = 0; i < 2; i++) {
        const u = sub(A.hand, end);
        p.limb(add(end, mul(u, 0.08 + 0.4 * i)), add(end, mul(u, 0.3 + 0.36 * i)), 1.1 * K, 0.5 * K, C[2], MIST, { group: g + 3, tex: (s) => (s.f > 0.8 ? SOUL4 : void 0) });
      }
    // (sind die Fäden durchgeschnitten, bleiben sie noch einen Augenblick oben: `ends`)
    if (q.solo !== 8) glove(p, A, q.gr[2], g + 4, clamp01((q.gp[0] - 1) / 6));
  }
  ruff(p, C, at(C, waist, v(0, 17, 0)));
  // ================================================================ Wo der Kopf wäre
  const c = at(N, neck, v(0, 8, 0.6));
  if (q.solo > 2) {
    ends(p, q, B, c);
    return p;
  }
  visage(p, q, B, c);
  if (q.trail) {
    // die Finger ziehen vier kalte Striche durch die Luft (gr[0]: mit der Linken, 2 = mit beiden, sonst mit der Rechten)
    for (const s of q.gr[0] > 1 ? [0, 1] : q.gr[0] > 0 ? [0] : [1]) {
      const way: V3[] = [],
        n = 9;
      for (let i = 0; i <= n; i++) {
        const u = between(q.trail, q, 0.25 + (0.75 * i) / n),
          A = bones(u, BUILD).arms[s];
        way.push(add(at(A.M, A.hand, v(0, 5, 0.6)), v(u.gp[0] * A.s, u.gp[1], u.gp[2])));
      }
      const go = norm(sub(way[n], way[0])),
        wide = mul(norm(Math.abs(go[1]) > 0.7 ? [1, 0, 0.2] : [-go[1] * go[0], 1, 0]), 4.4 * K);
      for (let i = 0; i < n; i++)
        p.cloth(add(way[i], wide), add(way[i + 1], wide), sub(way[i], wide), sub(way[i + 1], wide), MIST, {
          group: 200 + s,
          clip: (u, w) => {
            const f = w * 4,
              k = (i + u) / n;
            return Math.abs(f - Math.floor(f) - 0.5) < 0.1 + 0.22 * k && k > 0.12 * (Math.floor(f) & 1) + 0.05;
          },
          tex: (e): Col => [SOUL4, SOUL3, SOUL2, SOUL][Math.min(3, Math.floor(((i + e.x) / n) * 4))],
        });
    }
  }
  if (q.hurt) p.wounds.push({ at: at(C, waist, v(1.4, 10, 4.6)), r: q.hurt * K });
  if (q.spray) rags(p, at(C, waist, v(1.4, 10, 4.6)), C, q.spray);
  return p;
}

/** Nebel, Federn, Maske. (lr: [0] = die Maske liegt in der rechten Hand, [1] = sie ist hochgeklappt, [2] = sie sitzt um so viel Grad verdreht) */
function visage(p: Puppet, q: Pose, B: Bones, c: V3, o: { mask?: boolean; crown?: boolean; lit?: boolean } = {}): void {
  const { C, waist, N } = B,
    torn = q.worn > 0,
    lit = o.lit ?? q.off === 0;
  const [away, up, yaw] = q.lr;
  p.limb(at(C, waist, v(0, 16.6, 0)), c, 1.7 * K, 2.4 * K, C[2], MIST, { group: 50, tex: (s) => void (s.l = 0.2 + 0.12 * Math.sin(s.t * 9 - q.wave * TAU)) });
  soul(p, N, c, q, q.slide, lit, torn);
  if (o.crown !== false) crown(p, N, c, q, torn);
  if (o.mask !== false) {
    const F = times(N, rot(yaw, 0, 0));
    const R = B.arms[1];
    let M = times(F, rot(-46 * away, -78 * up + 8 * away, 24 * away)),
      at_ = add(c, turn(F, v(0, 0, 2.7)));
    if (up) at_ = mix(at_, at(N, c, v(0, 6.4, 3)), up);
    if (away) at_ = mix(at_, at(R.M, R.hand, v(1, 7, 2.4)), away);
    if (away > 0.95) M = times(N, rot(-34, 6, 18));
    mask(p, M, at_, q.stowed, lit ? Math.max(1, q.fire) : 0, 54, BIG, torn ? 1 : 0);
    if (away < 0.5) ribbons(p, times(F, rot(0, 0, 0)), at_, q);
  }
  p.muzzle = add(c, turn(N, v(0, 0.6, 5.6)));
}

/** Getroffen, blutet er nicht: Es reißt Rauten aus ihm heraus */
function rags(p: Puppet, from: V3, C: M3, k: number, n = 13): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.399,
      r = (4 + 19 * k * (0.35 + noise(i, 3))) * K;
    const o = add(from, turn(C, [Math.cos(a) * r, Math.sin(a) * r * 0.9 - 4 * k * k, (2 + 6 * noise(i, 7) * k) * K]));
    flake(p, o, i, k * 2 + i, 1.15 - 0.35 * k);
    p.drops.push({ at: add(from, turn(C, [Math.cos(a + 1) * r * 0.8, Math.sin(a + 1) * r * 0.7, 4 * K])), size: i % 3 ? 1 : 2 });
  }
}
/** Eine Stoffraute, die durch die Luft trudelt */
function flake(p: Puppet, o: V3, i: number, spin: number, sc = 1): void {
  if (sc < 0.15) return;
  const M = times(rot(spin * 57 + i * 50, 40 * Math.sin(spin * 1.3 + i), 45), rot(0, 0, 0));
  const X = mul(M[0], 1.9 * K * sc),
    Y = mul(M[1], 1.9 * K * sc);
  p.cloth(low(sub(sub(o, X), Y), 0.4), low(add(sub(o, X), Y), 0.4), low(sub(add(o, X), Y), 0.4), low(add(add(o, X), Y), 0.4), [TEAL, IVORY, ROSE][i % 3], { group: 210 + (i % 7), tex: (s) => void (s.l += s.z > 0 ? 0.14 : -0.06) });
}

// ---------------------------------------------------------------- Wie er vergeht

/** Er löst sich auf (T = 0..7), von den Schuhen aufwärts: Der Stoff geht aus den Nähten, und die Rauten wirbeln davon */
function scatter(p: Puppet, T: number): void {
  // (von den Schuhen herauf und von den Federn herunter: zuletzt ist nur noch die Maske da)
  const k = (o: V3): number => clamp01(1.25 - 0.25 * T + 0.5 * (noise(Math.floor(o[0] / 3) + 9, Math.floor(o[1] / 3) + 3 * Math.floor(o[2] / 3)) - 0.5) + 0.42 * (o[1] < 58 * K ? o[1] / (58 * K) : 1 - (o[1] - 58 * K) / (30 * K)));
  p.clear((o) => k(o) <= 0.05);
  p.warp((o) => {
    const e = 1 - k(o),
      a = 1.1 * e,
      r = 1 + 0.55 * e;
    return { at: [(o[0] * Math.cos(a) + o[2] * Math.sin(a)) * r, o[1] + 7 * e, (o[2] * Math.cos(a) - o[0] * Math.sin(a)) * r], k: 1 - 0.8 * e };
  });
  for (let i = 0; i < 64; i++) {
    const y = 4 + 76 * noise(i, 2),
      t = T - 0.3 - (1 - Math.abs(y - 58) / 58) * 3.4;
    if (t < 0) continue;
    const a = i * 2.399 + 0.5 * t,
      r = (5 + 4 * noise(i, 1) + 3.2 * t) * K;
    flake(p, [Math.sin(a) * r, (y + 1.8 * t) * K, Math.cos(a) * r * 0.8], i, t * 0.9, 1.25 * (1 - t / 6.4));
  }
}

/** Das Kostüm fällt in sich zusammen (u = 0..1), und liegt es, ist es ein Haufen Kleider. hands: die Handschuhe liegen dabei; turn_: so liegt er gedreht */
function fold(p: Puppet, q: Pose, c: V3, u: number, turn_: number, hands = true): void {
  if (u <= 0) return;
  if (u >= 0.6) {
    p.clear();
    return heap(p, q, c, turn_, 1 + 0.75 * ease((1 - u) / 0.4), hands);
  }
  const m = 1 - ease(u);
  p.warp((o) => {
    const h = noise(Math.floor(o[0] * 0.3) + 7, Math.floor(o[2] * 0.3) + 3),
      r = 1 + 0.5 * (1 - m) * (0.3 + h);
    return { at: [c[0] + (o[0] - c[0]) * r, Math.max(0.8, o[1] * m + 7 * (1 - m) * h), c[2] + (o[2] - c[2]) * r], k: 0.7 + 0.3 * m };
  });
}

/** Ein Haufen Kleider: die Schöße wie ein Fächer, darauf das Wams, die Krause obenauf, und die Schuhe sehen darunter hervor. h = so viel höher als am Ende */
function heap(p: Puppet, q: Pose, c: V3, yaw: number, h: number, hands: boolean): void {
  const M = rot(yaw, 0, 0),
    torn = q.worn > 0;
  const w = (x: number, y: number, z: number): V3 => low(at(M, c, v(x, y * h, z)), 0.5);
  // die Federn liegen dahinter
  for (let i = -3; i <= 3; i++) {
    if (torn && (i === -3 || i === 2)) continue;
    const a = i * 0.5 + 0.1;
    plume(p, times(M, rot(0, -70, 0)), w(Math.sin(a) * 7 - 3, 3.6 - 0.5 * Math.abs(i), -3 - Math.cos(a) * 3), norm(turn(M, [Math.sin(a), 0.1 * h, -0.62 * Math.cos(a)])), i, 16.5, pose({ lp: [0, -0.35, 0], wave: 0.2 }), torn && (i === 0 || i === 1));
  }
  // die Schöße
  const n = 13,
    R = [3, 9, 15, 20.5];
  const P = (j: number, i: number): V3 => {
    const a = (j / n) * TAU,
      e = noise(j % n, i + 3);
    return w(Math.sin(a) * R[i] * (0.86 + 0.24 * e), [7.4, 5.4, 2.4, 0.4][i] + (i < 3 ? (j & 1 ? 1.1 : -0.9) : 0.8 * e), Math.cos(a) * R[i] * 0.72 * (0.86 + 0.24 * e));
  };
  for (let j = 0; j < n; j++)
    for (let i = 0; i < 3; i++)
      p.cloth(P(j, i), P(j, i + 1), P(j + 1, i), P(j + 1, i + 1), IVORY, {
        group: 30 + (j & 1),
        clip: i === 2 ? (u, e) => Math.abs(e - 0.5) < 0.54 * (1 - u) + 0.06 : undefined,
        tex: (s): Col | void => {
          if (lozenge((j + s.y) / 2, (i + s.x) / 2 + 0.25)) s.ramp = TEAL;
          s.l += (j & 1 ? 0.08 : -0.06) + 0.04;
        },
      });
  for (let j = 0; j < n; j += 2) bell(p, M, mix(P(j, 3), P(j + 1, 3), 0.5), 1.05, 33);
  // Strümpfe und Schuhe
  for (const s of [1, -1]) {
    if (torn && s > 0) continue;
    const a = w(s * 6 + 1, 2.6, 13 + s * 2);
    p.limb(w(s * 4, 3, 5), a, 2 * K, 1.4 * K, M[1], IVORY, { group: 11, tex: (e) => void (Math.floor(e.t * 5) & 1 ? (e.ramp = ROSE) : 0) });
    shoe(p, times(M, rot(s * 34, 6, s * 62)), a, s > 0 ? 12 : 17);
  }
  // das Wams und die Ärmel
  const B = times(M, rot(24, 74, 0));
  p.ball(B, w(-0.6, 6.6, -1), [0, 0, 0], v(7, 7.4, 3.8), IVORY, { group: 3, tex: (s) => void ((lozenge(s.x / (7 * K) + 0.5, s.y / (8 * K)) ? (s.ramp = TEAL) : 0), (s.l += 0.06)) });
  for (let i = 0; i < 3; i++) p.ball(B, at(B, w(-0.6, 6.6, -1), v(0, -4 + 3.4 * i, 3.6)), [0, 0, 0], v(1.3, 1.3, 1.1), ROSE, { group: 4, tex: (s) => void (s.l += 0.14) });
  for (const s of [1, -1]) {
    const a = w(s * 6.5, 6.4, 0.5),
      b = w(s * 12.5, 3.8, 3.5 - s * 3.5),
      e = w(s * 18, 2.2, 7 - s * 2);
    p.limb(a, b, 3 * K, 3.2 * K, M[1], TEAL, { group: s > 0 ? 80 : 90, tex: (t) => void (Math.abs((((Math.atan2(t.nx, t.nz) / TAU) * 6 + 20) % 1) - 0.5) < 0.2 ? (t.ramp = ROSE) : 0) });
    p.limb(b, e, 2 * K, 2.4 * K, M[1], IVORY, { group: s > 0 ? 81 : 91, tex: (t) => void (lozenge(0.5 + t.nx, 2 * t.t) ? (t.ramp = TEAL) : 0) });
    if (hands) glove(p, { left: s > 0, s: s > 0 ? 1 : -1, sh: a, e: b, hand: w(s * 23, 2, 9 - s), M: times(M, rot(s * 62, 84, 0)) }, 0.35, s > 0 ? 84 : 94);
  }
  ruff(p, times(M, rot(18, 8, 13)), w(2.5, 11.4, 1.4), 0.94);
}

/** Eine Maske fällt: sie überschlägt sich, und liegt sie, lehnt sie sich zurück und sieht einen an */
function maskOff(p: Puppet, j: number, from: V3, vel: V3, T: number, spin: number, lit: number, group: number, broken = 0): boolean {
  const f = toss(from, vel, 5.6 * K, T),
    d = 1 - f.k;
  mask(p, rot(spin * (200 * d - 16), -34 - 330 * d, spin * (14 + 90 * d)), f.at, j, lit, group, BIG, broken);
  return f.k >= 1;
}

/** Was mit ihm geschieht, wenn er vergeht. shells = seit so vielen Bildern; c = wo der Kopf wäre */
function ends(p: Puppet, q: Pose, B: Bones, c: V3): void {
  const T = q.shells,
    j = q.stowed,
    torn = q.worn > 0 ? 1 : 0;
  const { hip, C, waist } = B;
  const rest = (o: Parameters<typeof visage>[4]): void => {
    const h = new Puppet();
    visage(h, q, B, c, o);
    p.adopt(h, (e) => ({ at: e, k: 1 }));
    p.muzzle = h.muzzle;
  };
  if (q.solo === 3) {
    // er löst sich auf – die Maske bleibt bis zuletzt, dreht sich auf die Kante und ist weg
    rest({ mask: false });
    scatter(p, T);
    const F = times(B.N, rot(T > 5 ? (T - 5) * 34 : 0, 0, 0)),
      s = T > 6 ? 0.88 : 1;
    mask(p, F, add(c, turn(F, v(0, 0, 2.7))), j, 2, 54, s * BIG, torn);
  }
  if (q.solo === 4) {
    // die Maske ist ihm vom Gesicht geflogen. Er tastet noch danach, aber da ist keines
    rest({ mask: false, lit: T < 7 });
    fold(p, q, [hip[0], 0, hip[2]], (T - 6.4) / 4, -14);
    maskOff(p, j, add(c, v(0, 0, 3)), [1.5, 6.4, 2.3], T * 1.12, 1, T < 12 ? 1 : 0, 54, torn);
  }
  if (q.solo === 5) {
    // eine letzte Verbeugung: Er legt die Maske vor sich hin, sorgfältig, das Gesicht nach oben, und dann ist nichts mehr da, was das Kostüm hält
    rest({ mask: false, lit: T < 8 });
    fold(p, q, [hip[0], 0, hip[2] - 2], (T - 7.4) / 4, 24);
    const u = ease((T - 3.4) / 4.2);
    const a = add(c, turn(B.N, v(0, 0, 2.7))),
      A = B.arms[0],
      hold = at(A.M, A.hand, v(-2, 5.6, 1)),
      down = v(5, 5.8, 23);
    mask(p, u < 0.05 ? B.N : rot(-14 * u, (1 - u) * 60 - 30 * u, 10 * u), low(u < 0.5 ? mix(a, hold, u * 2) : mix(hold, down, u * 2 - 1), 5.6 * K), j, T < 12 ? 1 : 0, 54, BIG, torn);
  }
  if (q.solo === 6) {
    // herumgewirbelt: noch eine Drehung, schneller, und er geht aus den Nähten. Übrig bleibt die Maske; sie kreiselt wie eine Münze, bis sie liegt
    rest({ mask: false, lit: T < 7 });
    const k = (o: V3): number => clamp01(1.5 - 0.17 * T + 0.5 * (noise(Math.floor(o[0] / 3) + 9, Math.floor(o[1] / 3) + 3 * Math.floor(o[2] / 3)) - 0.5) - (0.5 * o[1]) / (70 * K));
    p.clear((o) => T > 9 || k(o) <= 0.05);
    p.warp((o) => ({ at: [o[0] * (1.4 - 0.4 * k(o)), Math.max(0.8, o[1] - 8 * (1 - k(o))), o[2] * (1.4 - 0.4 * k(o))], k: 0.3 + 0.7 * k(o) }));
    for (let i = 0; i < 46; i++) {
      const y = 10 + 56 * noise(i, 2),
        t = T - 1 - (1 - y / 66) * 4.6;
      if (t < 0) continue;
      const a = i * 2.399,
        s = 1.6 + 2.2 * noise(i, 6);
      const f = toss(v(Math.sin(a) * 6, y, Math.cos(a) * 5), [Math.sin(a + 0.7) * s, 1.4 + 2 * noise(i, 4), Math.cos(a + 0.7) * s * 0.7], 1.6 * K, t * 1.15);
      if (f.k < 1) flake(p, f.at, i, t, 1.05);
      else flat(p, f.at, i);
    }
    const g = toss(add(c, v(0, 0, 1)), [0, 1, 0.4], 7 * K, Math.max(0, T - 2.4) * 1.15),
      w = clamp01((T - 11) / 5);
    const M = times(rot(-20 + Math.max(0, 16 - T) * 78, 0, 0), rot(0, -40 * w * w - 5, (1 - w) * 9 * Math.sin(T * 2.2)));
    const tip = -40 * w * w - 5;
    mask(p, times(rot(-20 + Math.max(0, 16 - T) * 78, 0, 0), rot(0, tip, (1 - w) * 9 * Math.sin(T * 2.2))), [g.at[0], Math.max(g.k < 1 ? g.at[1] : 0, (7 * Math.cos((tip * Math.PI) / 180) + 0.6) * K), g.at[2]], j, T < 15 ? 1 : 0, 54, BIG, torn);
    p.muzzle = add(g.at, turn(M, v(0, 0, 4)));
  }
  if (q.solo === 7) {
    // unter der Maske ist noch eine. Und darunter noch eine. Und darunter ist keiner
    const n = Math.min(3, Math.floor((T + 2.2) / 3));
    rest({ mask: false, lit: T < 11 });
    if (n < 3) mask(p, B.N, add(c, turn(B.N, v(0, 0, 2.7))), (j + n) % FACES, 2, 54, BIG, n ? 0 : torn);
    fold(p, q, [hip[0], 0, hip[2] - 3], (T - 10) / 4, 6);
    for (let i = 0; i < n; i++) maskOff(p, (j + i) % FACES, add(c, v(0, 0, 3)), [[2.3, 3.4, 1.7], [-2.3, 3, 2], [0.2, 4, 3]][i] as V3, (T - 0.8 - 3 * i) * 1.25, i & 1 ? -1 : 1, T - 3 * i < 10 ? 1 : 0, 120 + i * 5, i ? 0 : torn);
  }
  if (q.solo === 8) {
    // im Ausholen erwischt: als hätte einer die Fäden durchgeschnitten. Alles fällt, nur das Licht und die Handschuhe wissen es noch nicht
    const h = Math.max(0, T - 0.6),
      drop = 1.5 * h * h;
    rest({ mask: false, lit: false });
    if (drop > 100) (p.clear(), heap(p, q, [hip[0], 0, hip[2]], 40, 1 + 1.4 * ease((150 - drop) / 60), false));
    else p.warp((o) => {
      const e = noise(Math.floor(o[0] * 0.3) + 7, Math.floor(o[2] * 0.3) + 3),
        g = o[1] * 0.07 + 3 * e,
        y = Math.max(0.8, Math.min(o[1], Math.max(g, o[1] - drop))),
        s = clamp01((drop - o[1] * 0.6) / 40);
      return { at: [hip[0] + (o[0] - hip[0]) * (1 + 0.4 * s * e), y, hip[2] + (o[2] - hip[2]) * (1 + 0.4 * s * e)], k: 1 - 0.36 * s };
    });
    const glow = 1 - clamp01((T - 7) / 4);
    if (glow > 0.05) soul(p, B.N, add(c, [0, 1.2 * T, 0]), q, 1.2 * glow - 0.7, true);
    for (const A of B.arms) {
      const t = Math.max(0, T - (A.left ? 7 : 5)) * 1.2,
        f = toss(A.hand, [0, 0, 0], 1.8 * K, t);
      const M = t > 0 ? times(rot(A.s * 30 * f.k, 80 * f.k, 0), A.M) : A.M;
      glove(p, { ...A, M, hand: f.at }, t > 0 ? 0.25 : 0.5 + 0.4 * Math.sin(T * 1.6 + A.s), A.left ? 84 : 94);
    }
    // die Maske lag in seiner Rechten: Sie zerspringt
    const R = B.arms[1],
      from = at(R.M, R.hand, v(1, 7, 2.4));
    const f = toss(from, [-0.4, 0.6, 0.8], 7 * K, h * 1.1);
    if (f.k < 1) mask(p, times(B.N, rot(-34, 6 - 40 * f.k, 18 + 60 * f.k)), f.at, j, 1, 54, BIG, torn);
    else {
      const t = h * 1.1 - len(sub(f.at, from)) * 0 - Math.sqrt((2 * Math.max(0, from[1] - 7 * K)) / 2.5),
        u = clamp01(t / 2.4);
      const go = (s: number): V3 => add([f.at[0], 0, f.at[2]], v(s * (2.6 + 6 * u), 5.4 + 6 * Math.sin(u * Math.PI), 3 * u));
      mask(p, rot(-26, -30 - 20 * (1 - u), 40 * u), go(-1), j, 0, 54, BIG, 1);
      if (!torn) mask(p, rot(22, -36 + 20 * (1 - u), -46 * u), go(1), j, 0, 130, BIG, -1);
    }
  }
  if (q.hurt) p.wounds.push({ at: at(C, waist, v(1.4, 10, 4.6)), r: q.hurt * K });
  if (q.spray) rags(p, at(C, waist, v(1.4, 10, 4.6)), C, q.spray);
}
/** Eine Raute, die liegt (nicht ganz platt: sonst sähe man nur einen Strich) */
function flat(p: Puppet, o: V3, i: number): void {
  const a = i * 1.3,
    X: V3 = [Math.cos(a) * 2.3 * K, 0, Math.sin(a) * 2.3 * K],
    Z: V3 = [-Math.sin(a) * 2.3 * K, 1.1 * K, Math.cos(a) * 2.3 * K];
  const c: V3 = [o[0], 1.5, o[2]];
  p.cloth(sub(c, X), low(sub(c, Z), 0.4), add(c, Z), add(c, X), [TEAL, IVORY, ROSE][i % 3], { group: 210 + (i % 7), tex: (s) => void (s.l = 0.55 + 0.2 * noise(i, 8)) });
}

/** Die halbe Maske springt ab, und zwei Federn segeln hinterher */
function lost(p: Puppet, q: Pose): Puppet {
  const T = q.shells * 1.25;
  maskOff(p, q.stowed, v(1, 62 + HOVER, 8), [2.8, 6, 1.2], T, 1, 0, 54, -1);
  for (const s of [1, -1]) {
    const u = clamp01(T / (s > 0 ? 11 : 12.6)),
      a = Math.sin(T * 0.8 + s);
    const o = v(s * (4 + 13 * u) + 5 * a * (1 - u), (76 + HOVER) * (1 - u) + 1, -2 + 4 * u);
    const M = rot(s * 40, 60 * u, 0);
    plume(p, M, o, norm([s * 0.9, (1 - u) * a * 0.7, 0.35]), s > 0 ? 0 : 1, 16, pose({ lp: [0, -0.3 * (1 - u), 0], wave: T * 0.1 }));
  }
  p.muzzle = v(0, 40, 0);
  return p;
}

/** Gesprengt: ein Kostüm voller Rauten, das niemand anhatte */
function burst(p: Puppet, q: Pose, B: Bones): Puppet {
  const T = q.shells * 1.12,
    j = q.stowed;
  for (let i = 0; i < 52; i++) {
    const a = i * 2.399,
      s = (2.2 + 3.4 * noise(i, 1)) * 1.1;
    const f = toss(v(Math.cos(a) * 5, 18 + 40 * noise(i, 2), Math.sin(a) * 4), [Math.cos(a) * s, 2.4 + 5.4 * noise(i, 3), Math.sin(a) * s * 0.75], 1.4 * K, T * (0.84 + 0.2 * noise(i, 4)));
    if (f.k < 1) flake(p, f.at, i, T * 0.8 + i, 1.2);
    else flat(p, f.at, i);
  }
  for (const A of B.arms) {
    const f = toss(A.hand, [A.s * 3, 6 + A.s, 1.4], 1.8 * K, T);
    glove(p, { ...A, M: rot(A.s * (60 + 200 * f.k), 84 - 260 * (1 - f.k), 0), hand: f.at }, 0.3, A.left ? 84 : 94);
  }
  for (const L of B.legs) {
    const f = toss(L.a, [L.s * 2.4, 4.6 - L.s, -0.9], 2.4 * K, T);
    if (!(q.worn > 0 && L.left)) shoe(p, rot(L.s * 60 + 200 * f.k, 330 * (1 - f.k), 0), f.at, L.left ? 12 : 17);
  }
  {
    // die Halskrause rollt davon
    const f = toss(v(0, 50, 0), [-1.9, 5.4, 0.8], 2 * K, T);
    ruff(p, rot(40, 14 + 300 * (1 - f.k), 0), f.at, 0.95);
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3,
      f = toss(v(Math.sin(a) * 5, 34, Math.cos(a) * 5), [Math.sin(a) * 3.4, 3.4 + 3 * noise(i, 5), Math.cos(a) * 2.6], 1.3 * K, T);
    bell(p, rot(60 * i, 200 * (1 - f.k), 0), f.at, 1.35, 150 + i);
  }
  for (let i = 0; i < (q.worn > 0 ? 3 : 5); i++) {
    // Federn fallen langsam
    const u = clamp01(T / (11 + (i % 3))),
      s = i & 1 ? 1 : -1,
      a = Math.sin(T * 0.9 + i * 2);
    plume(p, rot(i * 70, 70 * u, 0), v(s * (3 + (6 + 3 * i) * (1 - Math.exp(-0.4 * T))) + 4 * a * (1 - u), (70 + 3 * i) * (1 - u) * (1 + 0.5 * u) + 1, -4 + 3 * i * u), norm([Math.cos(i * 2.2), (1 - u) * a * 0.7, 0.5 * Math.sin(i * 2.2)]), i, 15, pose({ lp: [0, -0.2 * (1 - u), 0], wave: T * 0.1 }));
  }
  maskOff(p, j, v(-1, 62, 5), [-1.5, 7.4, 2], T, -1, 0, 54, 1);
  if (!(q.worn > 0)) maskOff(p, j, v(1, 62, 5), [2.2, 6.6, 1.4], T, 1, 0, 130, -1);
  if (T < 6)
    for (let i = 0; i < 30; i++) {
      const a = i * 2.399,
        r = (5 + 10 * T * (0.4 + noise(i, 3))) * 0.6;
      p.drops.push({ at: [Math.cos(a) * r, Math.max(1, 42 + Math.sin(i * 1.7) * r * 0.7 - T * T), Math.sin(a) * r * 0.7], size: noise(i, 9) > 0.3 + T * 0.1 ? 2 : 1 });
    }
  p.muzzle = v(0, 40, 0);
  return p;
}

// ---------------------------------------------------------------- Bewegungen

/**
 * Er hängt in der Luft wie an Fäden, die man nicht sieht. (stowed = welches Gesicht; lp = wohin es Federn und Bänder zieht; lr = was mit der
 * Maske ist: `visage`; gp = so weit fliegen die Handschuhe von den Ärmeln weg; gr = welche Hand einen Schweif zieht, wie weit sich die
 * Schöße bauschen, wie die Finger gekrümmt sind; slide = so weit klafft das Licht hinter der Maske auf)
 */
const hang = (...o: Part[]): Pose =>
  pose(
    {
      hip: [0, 31.5, 0],
      hr: [0, 0, 0],
      cr: [0, 2, 0],
      nr: [0, 4, 0],
      fm: 1,
      fl: [3.4, -24.6, -0.6],
      fr: [-3.4, -24.2, -1.6],
      tl: [12, 48, 0],
      tr: [-12, 54, 0],
      kl: [0.2, 0, 1],
      kr: [-0.2, 0, 1],
      al: 0,
      ar: 0,
      gm: 1,
      gp: [0, 0, 0],
      gr: [0, 0.2, 0.3],
      hl: [14, 28, 5],
      hd: [-14, 28, 5],
      el: [1, -0.4, -0.5],
      er: [-1, -0.4, -0.5],
      lp: [0, -0.12, -0.2],
      lr: [0, 0, 0],
      wind: [0, 0, -0.1],
      slide: 0,
      fire: 1,
    },
    ...o,
  );
const si = (ph: number, o = 0): number => Math.sin((ph + o) * TAU);

/** Walzer: links hoch, rechts um ihre Taille, und auf eins hebt es ihn. r = um so viele Achtel ist die Maske gegen den Leib gedreht */
const waltz = (ph: number, r: number): Pose =>
  hang({
    hip: [1.6 * si(ph), 31.6 + 1.5 * si(2 * ph, 0.1), 0.8 * si(ph, 0.25)],
    hr: [5 * si(ph, 0.1), -3, 5 * si(ph)],
    cr: [6 * si(ph, 0.2), -3, -5 * si(ph, 0.1)],
    nr: [45 * r, 3, 5 * si(ph, 0.35)],
    fl: [3.4 + 1.4 * si(ph, 0.6), -24.4, -0.6 + 3.4 * si(ph, 0.75)],
    fr: [-3.4 + 1.4 * si(ph, 0.6), -24.2, -1.2 - 3.4 * si(ph, 0.65)],
    tl: [14, 46 + 9 * si(ph, 0.2), 0],
    tr: [-14, 50 - 9 * si(ph, 0.2), 0],
    hl: [19 + si(ph), 48.5 + 2 * si(ph, 0.15), 7],
    hd: [-8 + si(ph), 37 + si(2 * ph), 14],
    el: [0.7, -0.8, -0.4],
    er: [-1, -0.1, 0.1],
    gr: [0, 0.55 + 0.15 * si(2 * ph), 0.4],
    lp: [-0.5 * si(ph, -0.12), -0.1 - 0.2 * si(2 * ph, 0.1), -0.2],
    wind: [-0.35 * si(ph, -0.12), 0.05, -0.12],
    wave: ph,
  });

/** Gleich hat er einen: vornüber, die Handschuhe voran, alles andere weht hinterher */
const rush = (ph: number): Pose =>
  hang({
    hip: [0.8 * si(ph), 32 + 0.8 * si(2 * ph), 1],
    hr: [4 * si(ph), 26, 3 * si(ph)],
    cr: [-5 * si(ph), 12, 0],
    nr: [0, -34, 3 * si(ph, 0.3)],
    fl: [3.2, -23.6, -5 + 1.6 * si(ph, 0.5)],
    fr: [-3.2, -23, -6.4 - 1.6 * si(ph, 0.5)],
    tl: [8, 66, 0],
    tr: [-8, 72, 0],
    hl: [9.5, 46 + 1.6 * si(ph), 24],
    hd: [-9.5, 42 - 1.6 * si(ph), 26],
    el: [0.8, -0.8, -0.2],
    er: [-0.8, -0.8, -0.2],
    gr: [0, 0.35, 0.55 + 0.25 * si(ph)],
    lp: [0, 0.1, -1],
    wind: [0, 0.2, -1.1],
    fire: 2,
    wave: ph,
  });

/** Wache: er schwebt und wartet, dass die Musik wieder anfängt; zwischendurch nimmt er die Maske ab und sieht nach, ob noch etwas darin ist */
const wait_ = (f: number): Pose => {
  if (f < 4) {
    const ph = f / 4;
    return hang({ hip: [0, 31.4 + 0.9 * si(ph), 0], nr: [0, 5, 7 + 3 * si(ph)], cr: [0, 4, -3], hl: [13, 27 + si(ph), 6], hd: [-13, 27.5 + si(ph), 6], fl: [3.4, -24.6, -0.6 + si(ph)], wave: ph, lp: [0.15 * si(ph), -0.2, -0.15] });
  }
  const s = f - 4;
  return hang({ hip: [0, 31.6, -0.6], cr: [0, 8, 0], nr: [-18, 22, -8 + 14 * s], hl: [4, 43 + 2 * s, 17], hd: [-12, 38, 16], el: [1, -0.6, 0], er: [-1, -0.6, 0], gr: [0, 0.2, 0.5], lr: [1, 0, 0], slide: 0.4, fire: 1, wave: 0.3 + 0.4 * s });
};
/** ... und steht einer vor ihm, bittet er um den nächsten Tanz */
const beckon = (f: number): Pose => {
  const ph = f / 4;
  return hang({ hip: [0, 31 + 0.7 * si(ph), 0], hr: [-10, -2, 0], cr: [-6, 2, 0], nr: [16, 2, 13 + 3 * si(ph)], hl: [11, 40 + si(ph), 24], hd: [-6, 36, 8], el: [1, -0.8, 0], er: [-1, -0.2, 0], gr: [0, 0.25, 0.15 + 0.7 * [0, 0.5, 1, 0.5][f]], fire: 2, wave: ph });
};

// ---- Er lüftet die Maske: die Rechte zieht sie beiseite, und dahinter geht ein kaltes Licht auf, das alles zu sich hinzieht ...
const PULL: Part = { lp: [0, 0.1, 0.9], wind: [0, 0.15, 0.7] };
const BARE: Pose[] = [
  hang({ hd: [-3, 55, 16], hl: [12, 34, 10], er: [-1, 0.2, 0], cr: [0, -4, 0], fire: 2, wave: 0 }),
  hang({ hd: [-7, 58, 17], hl: [14, 38, 12], er: [-1, 0.3, 0], hr: [6, -4, 0], cr: [6, -6, 0], lr: [0.45, 0, 0], slide: 0.35, fire: 2, lp: [0, 0.1, 0.3], wave: 0.13 }),
  hang({ hip: [0, 32.4, 1], hd: [-15, 56, 15], hl: [15, 42, 15], er: [-1, 0.3, -0.2], hr: [10, 2, 0], cr: [8, 0, 0], nr: [-6, -4, 0], lr: [0.85, 0, 0], slide: 0.7, fire: 3, lp: [0, 0.1, 0.6], wind: [0, 0.1, 0.4], wave: 0.26 }),
  hang({ hip: [0, 33, 2.4], hd: [-20, 51, 12], hl: [15, 46, 20], er: [-1, 0.2, -0.3], hr: [10, 8, 0], cr: [8, 6, 0], nr: [-8, -12, 0], lr: [1, 0, 0], slide: 0.9, fire: 3, gr: [0, 0.4, 0.2], ...PULL, wave: 0.39 }),
  hang({ hip: [0, 33.4, 3.4], hd: [-22, 49, 10], hl: [14, 48, 23], er: [-1, 0.1, -0.4], hr: [10, 11, 0], cr: [8, 9, 0], nr: [-8, -18, 0], lr: [1, 0, 0], slide: 1, fire: 3, gr: [0, 0.45, 0.1], ...PULL, wave: 0.52 }),
  hang({ hip: [0, 33.6, 4], hd: [-22.6, 48.6, 9], hl: [13, 49, 25], er: [-1, 0.1, -0.4], hr: [10, 12, 0], cr: [8, 11, 0], nr: [-8, -20, 0], lr: [1, 0, 0], slide: 1.1, fire: 3, gr: [0, 0.5, 0.05], ...PULL, wave: 0.65 }),
  hang({ hip: [0.4, 33.6, 4.2], hd: [-22.8, 48.4, 9], hl: [13, 49.6, 25.4], er: [-1, 0.1, -0.4], hr: [10, 12, 1], cr: [8, 11, 0], nr: [-8, -20, 2], lr: [1, 0, 0], slide: 1.22, fire: 3, gr: [0, 0.5, 0.05], ...PULL, wave: 0.78 }),
  hang({ hip: [-0.4, 33.6, 4.2], hd: [-22.8, 48.4, 9], hl: [13, 48.6, 25.4], er: [-1, 0.1, -0.4], hr: [10, 12, -1], cr: [8, 11, 0], nr: [-8, -20, -2], lr: [1, 0, 0], slide: 1.05, fire: 3, gr: [0, 0.5, 0.2], ...PULL, wave: 0.95 }),
];
// ---- ... und die Linke streicht einem über das Gesicht
const STROKE = hang({ hip: [0, 31, 8], hr: [-16, 18, 0], cr: [-20, 12, 0], nr: [22, -20, 0], hd: [-20, 40, 2], hl: [-1, 44, 34], el: [0.8, -0.6, 0.2], er: [-1, 0.2, -0.6], lr: [1, 0, 0], slide: 1.25, fire: 3, gp: [0, 0, 6], gr: [1, 0.4, 0.5], lp: [0, 0, -0.5], wind: [0, 0.1, -0.7], wave: 0.2 });
const STROKED = hang({ hip: [0, 30.4, 6], hr: [-28, 14, 0], cr: [-30, 12, 0], nr: [40, -18, 0], hd: [-19, 38, 0], hl: [-17, 34, 24], el: [0.6, -0.8, 0.4], er: [-1, 0.1, -0.6], lr: [1, 0, 0], slide: 0.8, fire: 3, gp: [0, 0, 3], gr: [1, 0.35, 0.9], lp: [0.6, 0, -0.3], wind: [0.5, 0.05, -0.3], wave: 0.5 });
const DONNED = hang({ hd: [-3, 56, 15], hl: [12, 32, 8], er: [-1, 0.2, 0], cr: [0, 6, 0], nr: [0, 8, 6], fire: 1, wave: 0.8 });

/**
 * Beim Zugreifen steht er schräg, a Grad nach rechts (unter 0: nach links) vom Spieler weg, damit man ihn nicht immer nur von vorn sieht. Maske und Loch
 * zeigen trotzdem auf ihn, und die Hände (l, r = wie weit) ebenso. So weit steht der Leib im Spiel schräg: ASLANT
 */
export const ASLANT = 45;
const slant = (q: Pose, a: number, l = 1, r = 1): Pose => {
  const by = (o: V3, k: number): V3 => {
    const t = (a * k * Math.PI) / 180;
    return [o[0] * Math.cos(t) + o[2] * Math.sin(t), o[1], o[2] * Math.cos(t) - o[0] * Math.sin(t)];
  };
  return { ...q, hip: by(q.hip, 1), cr: [q.cr[0] + a * 0.25, q.cr[1], q.cr[2]], nr: [q.nr[0] + a * 0.75, q.nr[1], q.nr[2]], hl: by(q.hl, l), hd: by(q.hd, r), el: by(q.el, l), er: by(q.er, r), lp: by(q.lp, 1), wind: by(q.wind, 1), trail: q.trail && slant(q.trail, a, l, r) };
};

/**
 * ... und dabei beugt er sich um a Grad aus der Hüfte zu ihm herab: er ist so groß, dass man aus der Nähe sonst nur seine Schöße sähe und nicht, was hinter
 * der Maske aufgeht. Der Kopf bleibt aufrecht, die Hände gehen mit
 */
const stoop = (q: Pose, a: number): Pose => {
  const t = (a * Math.PI) / 180;
  const by = (o: V3): V3 => [o[0], q.hip[1] + (o[1] - q.hip[1]) * Math.cos(t) - o[2] * Math.sin(t) * 0.7, o[2] * Math.cos(t) + (o[1] - q.hip[1]) * Math.sin(t)];
  return { ...q, hip: [q.hip[0], q.hip[1] - a * 0.05, q.hip[2] - a * 0.12], hr: [q.hr[0], q.hr[1] + a * 0.5, q.hr[2]], cr: [q.cr[0], q.cr[1] + a * 0.5, q.cr[2]], nr: [q.nr[0], q.nr[1] - a, q.nr[2]], fl: [q.fl[0], q.fl[1] + a * 0.05, q.fl[2] + a * 0.2], fr: [q.fr[0], q.fr[1] + a * 0.06, q.fr[2] + a * 0.26], hl: by(q.hl), hd: by(q.hd), trail: q.trail && stoop(q.trail, a) };
};
/** So tief in jedem Bild des Ausholens und des Zugreifens */
const DOWN = [0, 7, 18, 28, 34, 37, 37, 37],
  AFTER = [34, 26, 24, 12, 4, 0];

// ---- Beide Handschuhe lösen sich von den Ärmeln und schweben auseinander, und die Maske klappt von selbst nach oben ...
const APART: Pose[] = [
  hang({ hl: [15, 38, 10], hd: [-15, 38, 10], gr: [0, 0.2, 0], fire: 2, wave: 0 }),
  hang({ hl: [18, 44, 10], hd: [-18, 44, 10], gp: [2, 1, 0], cr: [0, -4, 0], lr: [0, 0.2, 0], slide: 0.3, gr: [0, 0.3, 0], fire: 2, wave: 0.13 }),
  hang({ hip: [0, 32, 0], hl: [19, 48, 8], hd: [-19, 48, 8], gp: [6, 3, 0], cr: [0, -8, 0], nr: [0, 2, 0], lr: [0, 0.6, 0], slide: 0.6, gr: [0, 0.4, 0.05], fire: 3, lp: [0, 0.2, 0.4], wave: 0.26 }),
  hang({ hip: [0, 32.6, 0.6], hl: [19, 50, 8], hd: [-19, 50, 8], gp: [11, 6, 2], cr: [0, -8, 0], nr: [0, 0, 0], lr: [0, 0.92, 0], slide: 0.85, gr: [0, 0.5, 0.1], fire: 3, ...PULL, wave: 0.39 }),
  hang({ hip: [0, 33, 1.4], hl: [19, 50, 8], hd: [-19, 50, 8], gp: [15, 8, 4], cr: [0, -6, 0], nr: [0, -4, 0], lr: [0, 1, 0], slide: 1, gr: [0, 0.55, 0.2], fire: 3, ...PULL, wave: 0.52 }),
  hang({ hip: [0, 33.2, 2], hl: [19, 50, 8], hd: [-19, 50, 8], gp: [17, 9, 6], cr: [0, -4, 0], nr: [0, -8, 0], lr: [0, 1, 0], slide: 1.1, gr: [0, 0.6, 0.3], fire: 3, ...PULL, wave: 0.65 }),
  hang({ hip: [0.3, 33.2, 2.2], hl: [19, 50, 8], hd: [-19, 50, 8], gp: [17.6, 10, 6.4], cr: [0, -4, 1], nr: [0, -8, 2], lr: [0, 1.05, 0], slide: 1.22, gr: [0, 0.6, 0.15], fire: 3, ...PULL, wave: 0.78 }),
  hang({ hip: [-0.3, 33.2, 2.2], hl: [19, 50, 8], hd: [-19, 50, 8], gp: [17.6, 8.6, 6.4], cr: [0, -4, -1], nr: [0, -8, -2], lr: [0, 0.98, 0], slide: 1.05, gr: [0, 0.6, 0.45], fire: 3, ...PULL, wave: 0.95 }),
];
// ---- ... und schließen sich um einen Hals
const SEIZE = hang({ hip: [0, 32, 7], hr: [0, 16, 0], cr: [0, 12, 0], nr: [0, -20, 0], hl: [8, 48, 26], hd: [-8, 47, 26], gp: [-3, 1, 12], el: [1, -0.3, 0], er: [-1, -0.3, 0], lr: [0, 1, 0], slide: 1.25, fire: 3, gr: [2, 0.4, 0.75], lp: [0, 0.1, -0.6], wind: [0, 0.1, -0.8], wave: 0.2 });
const SEIZED = hang({ hip: [0, 31.4, 5], hr: [0, 12, 0], cr: [0, 16, 0], nr: [0, -16, 0], hl: [6, 44, 24], hd: [-6, 44, 24], gp: [-3, 0, 8], el: [1, -0.4, 0], er: [-1, -0.4, 0], lr: [0, 0.7, 0], slide: 0.8, fire: 3, gr: [2, 0.3, 1], lp: [0, 0, -0.2], wind: [0, 0, -0.2], wave: 0.5 });

// ---- Eine Verbeugung, wie es sich gehört, bis die Federn einem ins Gesicht reichen ...
const BOW: Pose[] = [
  hang({ hd: [-15, 40, 12], hl: [6, 40, 12], cr: [0, 10, 0], gr: [0, 0.2, 0.2], fire: 2, wave: 0 }),
  hang({ hip: [0, 31, -1], hr: [0, 14, 0], cr: [0, 24, 0], nr: [0, 14, 0], hd: [-20, 40, 4], hl: [4, 36, 14], fl: [3.4, -24.4, 3], fr: [-3.4, -24, 4.6], er: [-1, 0.2, -0.4], fire: 2, wave: 0.13 }),
  hang({ hip: [0, 30.4, -2.4], hr: [0, 26, 0], cr: [0, 34, 0], nr: [0, 16, 0], hd: [-22, 38, -8], hl: [3, 30, 14], fl: [3.4, -23.6, 7], fr: [-3.4, -23.2, 10], er: [-1, 0.4, -0.6], slide: 0.3, lr: [0, 0.25, 0], fire: 3, wave: 0.26 }),
  hang({ hip: [0, 30, -3], hr: [0, 32, 0], cr: [0, 36, 0], nr: [0, -8, 0], hd: [-22, 42, -14], hl: [3, 27, 14], fl: [3.4, -22.8, 9], fr: [-3.4, -22, 12], er: [-1, 0.5, -0.6], slide: 0.6, lr: [0, 0.6, 0], fire: 3, lp: [0, 0.4, 0.5], wave: 0.39 }),
  hang({ hip: [0, 30, -3.4], hr: [0, 34, 0], cr: [0, 34, 0], nr: [0, -36, 0], hd: [-21, 46, -16], hl: [3, 26, 14], fl: [3.4, -22.6, 9.6], fr: [-3.4, -21.8, 12.6], er: [-1, 0.6, -0.6], slide: 0.9, lr: [0, 0.95, 0], fire: 3, gr: [0, 0.35, 0.3], lp: [0, 0.5, 0.5], wind: [0, 0.2, 0.4], wave: 0.52 }),
  hang({ hip: [0, 30, -3.6], hr: [0, 34, 0], cr: [0, 33, 0], nr: [0, -52, 0], hd: [-20, 48, -17], hl: [3, 26, 14], fl: [3.4, -22.6, 9.6], fr: [-3.4, -21.8, 12.6], er: [-1, 0.6, -0.6], slide: 1.05, lr: [0, 1, 0], fire: 3, gr: [0, 0.35, 0.5], lp: [0, 0.5, 0.5], wind: [0, 0.2, 0.4], wave: 0.65 }),
  hang({ hip: [0.3, 30, -3.6], hr: [0, 34, 1], cr: [0, 33, 0], nr: [0, -54, 2], hd: [-20, 48.6, -17], hl: [3, 26, 14], fl: [3.4, -22.6, 9.6], fr: [-3.4, -21.8, 12.6], er: [-1, 0.6, -0.6], slide: 1.2, lr: [0, 1.04, 0], fire: 3, gr: [0, 0.35, 0.6], lp: [0, 0.5, 0.5], wind: [0, 0.2, 0.4], wave: 0.78 }),
  hang({ hip: [-0.3, 30, -3.6], hr: [0, 34, -1], cr: [0, 33, 0], nr: [0, -54, -2], hd: [-20, 47.6, -17], hl: [3, 26, 14], fl: [3.4, -22.6, 9.6], fr: [-3.4, -21.8, 12.6], er: [-1, 0.6, -0.6], slide: 1.02, lr: [0, 0.98, 0], fire: 3, gr: [0, 0.35, 0.4], lp: [0, 0.5, 0.5], wind: [0, 0.2, 0.4], wave: 0.95 }),
];
// ---- ... dann schnellt er hoch, und die Rechte kommt von unten mit
const RISE = hang({ hip: [0, 34, 5], hr: [16, -4, 0], cr: [18, -4, 0], nr: [-26, -8, 0], hl: [16, 34, -2], hd: [-3, 40, 32], er: [-0.7, -0.8, 0.2], lr: [0, 0.9, 0], slide: 1.25, fire: 3, gp: [0, 0, 6], gr: [0, 0.5, 0.6], lp: [0, -0.7, -0.4], wind: [0, -0.5, -0.4], wave: 0.2 });
const RISEN = hang({ hip: [0, 35, 3], hr: [28, -10, 0], cr: [28, -10, 0], nr: [-44, 0, 0], hl: [17, 32, -5], hd: [7, 62, 22], er: [-0.8, -0.4, 0.5], lr: [0, 0.7, 0], slide: 0.8, fire: 3, gr: [0, 0.6, 0.9], lp: [0, -0.8, -0.2], wind: [0, -0.7, 0], wave: 0.5 });

/** Benommen: die Maske ist ihm verrutscht und dreht sich, und er bekommt sie nicht wieder nach vorn */
const adrift = (f: number): Pose => {
  const ph = f / 8;
  return hang({ hip: [2 * si(ph), 30.4 + si(2 * ph), 0], hr: [8 * si(ph), 4, 9 * si(ph, 0.1)], cr: [0, 10, -8 * si(ph)], nr: [0, 12, 12 * si(ph, 0.3)], lr: [0, 0, 45 * f], hl: [15 + 3 * si(ph), 50 + 4 * si(ph, 0.3), 13], hd: [-15 + 3 * si(ph), 48 - 4 * si(ph, 0.3), 13], el: [1, -0.3, 0], er: [-1, -0.3, 0], fl: [3.4, -24.4, 4 * si(ph)], fr: [-3.4, -24.2, -4 * si(ph, 0.1)], gr: [0, 0.3, 0.45], slide: 0.12, lp: [0.5 * si(ph), -0.4, 0], wave: ph });
};
/** Die Maske ist gesprungen: Er drückt beide Handschuhe darauf, und das Licht quillt zwischen den Fingern heraus */
const cracked = (f: number): Pose => {
  const s = f & 1 ? 1 : -1,
    k = 1 - f / 9;
  return hang({ hip: [s * 1.2 * k, 30.6, -2 * k], hr: [s * 7 * k, 10 - 26 * k * (f < 3 ? 1 : 0), s * 4 * k], cr: [0, 12 - 16 * k * (f < 3 ? 1 : 0), 0], nr: [s * 9 * k, 0, s * 7 * k], hl: [11.4, 53 - f * 0.4, 14], hd: [-10.8, 51 - f * 0.4, 14], el: [1, -0.1, 0.1], er: [-1, -0.1, 0.1], fl: [3.4, -23.6, 6 * k], fr: [-3.4, -23.4, 4 * k], gr: [0, 0.3 + 0.4 * k, 0.5], slide: 0.15, fire: 4, lp: [0.5 * s * k, 0.2 * k, -0.5 * k], wind: [0.4 * s * k, 0.2 * k, 0.3 * k], wave: ph8(f) });
};
const ph8 = (f: number): number => (f % 8) / 8;

// ---- Treffer: Es ist niemand darin, der sich wehrt. Er schwingt wie ein Kleid auf der Leine
const YANKED_R = hang({ hip: [1.6, 31, -3], hr: [-34, -8, 12], cr: [-26, -10, 8], nr: [34, 10, -16], hl: [10, 42, 18], hd: [-20, 36, -13], fl: [3.4, -23.4, 7], fr: [-3.4, -23, 9], lr: [0, 0, 26], lp: [0.7, 0.2, 0.6], wind: [0.7, 0.2, 0.8], gr: [0, 0.6, 0.1], hurt: 3, wave: 0.2 });
const YANKED_L = hang({ hip: [-1.6, 31, -3], hr: [34, -8, -12], cr: [26, -10, -8], nr: [-34, 10, 16], hd: [-10, 42, 18], hl: [20, 36, -13], fl: [3.4, -23, 9], fr: [-3.4, -23.4, 7], lr: [0, 0, -30], lp: [-0.7, 0.2, 0.6], wind: [-0.7, 0.2, 0.8], gr: [0, 0.6, 0.1], hurt: 3, wave: 0.6 });
const FOLDED = hang({ hip: [0, 32, -6], hr: [0, 4, 0], cr: [0, 46, 0], nr: [0, -10, 10], hl: [10, 38, 25], hd: [-10, 36, 25], fl: [3.6, -22, 11], fr: [-3.6, -21.6, 12.6], lr: [0, 0.18, 14], slide: 0.3, lp: [0, 0.3, 1], wind: [0, 0.2, 1.1], gr: [0, 0.5, 0.1], hurt: 3.4, wave: 0.4 });

// ---------------------------------------------------------------- Sterben (von hier an ist der Nullpunkt der Boden: er hängt also erst noch um HOVER höher)
const up = (q: Pose, y = HOVER): Pose => ({ ...q, hip: [q.hip[0], q.hip[1] + y, q.hip[2]], hl: [q.hl[0], q.hl[1] + y, q.hl[2]], hd: [q.hd[0], q.hd[1] + y, q.hd[2]] });
const GONE: Part = { off: 0, slide: 0.9, fire: 1, lr: [0, 0, 0] };
/** Die Maske fliegt: er greift sich dorthin, wo sie war */
const FACELESS: Key[] = [
  [0, up(pose(FOLDED, { ...GONE, cr: [0, -14, 0], nr: [0, -22, 0], hurt: 3.4, spray: 0.7 }))],
  [2.4, up(hang({ ...GONE, hip: [0, 30.6, -4], cr: [0, 6, 0], nr: [0, 4, 0], hl: [6, 50, 18], hd: [-6, 48, 18], el: [1, -0.3, 0], er: [-1, -0.3, 0], gr: [0, 0.3, 0.5], hurt: 3.8, wave: 0.3 }), 6)],
  [3.8, up(hang({ ...GONE, hip: [0, 30, -4], cr: [0, 10, 0], nr: [14, 10, 6], hl: [1, 57, 14], hd: [-7, 53, 13], el: [1, -0.2, 0], er: [-1, -0.2, 0], gr: [0, 0.2, 0.2], slide: 0.6, hurt: 4, wave: 0.6 }), 5)],
  [5.4, up(hang({ ...GONE, hip: [0, 29.4, -4], cr: [0, 14, 0], nr: [-12, 14, -6], hl: [6, 53, 13], hd: [-1, 57, 14], el: [1, -0.2, 0], er: [-1, -0.2, 0], gr: [0, 0.2, 0.8], slide: 0.35, hurt: 4, wave: 0.9 }), 4)],
  [7.4, up(hang({ ...GONE, hip: [0, 27, -4], hr: [0, 6, 0], cr: [0, 26, 0], nr: [0, 24, 0], hl: [13, 34, 10], hd: [-13, 34, 9], gr: [0, 0.2, 0.3], slide: 0.1, hurt: 4, wave: 1.1 }), 3)],
  [13, up(hang({ ...GONE, hip: [0, 24, -4], hr: [0, 8, 0], cr: [0, 30, 0], nr: [0, 30, 0], hl: [17, 24, 9], hd: [-16, 24, 12], gr: [0, 0.2, 0.3], slide: 0, hurt: 4, wave: 1.2 }), 0)],
];
/** Die letzte Verbeugung */
const CURTSEY: Key[] = [
  [0, up(pose(YANKED_L, { ...GONE, slide: 0, hurt: 3, spray: 0.6 }))],
  [2, up(hang({ ...GONE, slide: 0, hip: [0, 32, -2], cr: [0, -8, 0], nr: [0, 0, 0], hl: [16, 46, 6], hd: [-18, 46, 4], gr: [0, 0.4, 0.1], hurt: 3.4, wave: 0.3 }), 6)],
  [4.4, up(hang({ ...GONE, slide: 0.2, hip: [0, 29, -4], hr: [0, 26, 0], cr: [0, 36, 0], nr: [0, 8, 0], hl: [4, 44, 20], hd: [-21, 44, -12], er: [-1, 0.5, -0.5], fl: [3.4, -23, 8], fr: [-3.4, -22.6, 11], gr: [0, 0.35, 0.5], hurt: 3.6, wave: 0.6 }), 3)],
  [7.6, up(hang({ ...GONE, slide: 0.5, hip: [0, 19, -5], hr: [0, 34, 0], cr: [0, 44, 0], nr: [0, 0, 0], hl: [6, 11, 20], hd: [-20, 30, -14], er: [-1, 0.5, -0.5], fl: [3.6, -17, 13], fr: [-3.4, -16, 10], gr: [0, 0.4, 0.4], hurt: 3.8, wave: 0.9 }), 0)],
  [10.6, hang({ ...GONE, slide: 0.1, hip: [0, 10, -5], hr: [0, 40, 0], cr: [0, 44, 0], nr: [0, 10, 0], hl: [12, 3, 15], hd: [-19, 6, 6], fl: [3.6, -9, 14], fr: [-3.8, -9, 12], gr: [0, 0.5, 0.2], hurt: 4, wave: 1.1 })],
];
/** Noch eine Drehung */
const UNRAVELLED: Key[] = [
  [0, up(pose(YANKED_R, { ...GONE, slide: 0, hurt: 3, spray: 0.6 }))],
  [2, up(hang({ ...GONE, slide: 0, hip: [0, 32, 0], hr: [150, 0, 6], cr: [20, 0, 0], nr: [0, 0, 8], hl: [21, 44, 2], hd: [-21, 44, -2], gr: [0, 1.1, 0], wind: [0.3, 0.4, 0], lp: [0.8, 0, 0], wave: 0.3, hurt: 3.4 }), 6)],
  [5, up(hang({ ...GONE, slide: 0.3, hip: [0, 32, 0], hr: [560, 0, -5], cr: [20, 0, 0], nr: [0, 0, -8], hl: [22, 47, 0], hd: [-22, 47, 0], gr: [0, 1.4, 0], wind: [0.3, 0.6, 0], lp: [1, 0, 0], wave: 0.8 }), 6)],
  [9, up(hang({ ...GONE, slide: 0.1, hip: [0, 30, 0], hr: [1000, 0, 4], cr: [20, 0, 0], nr: [0, 0, 8], hl: [22, 48, 0], hd: [-22, 48, 0], gr: [0, 1.5, 0], wind: [0.3, 0.6, 0], lp: [1, 0, 0], wave: 1.4 }), 4)],
];
/** Gesicht um Gesicht */
const UNMASKED: Key[] = [
  [0, up(pose(FOLDED, { ...GONE, cr: [0, -10, 0], nr: [0, -14, 0], slide: 0, hurt: 3.2, spray: 0.7 }))],
  [2.6, up(hang({ ...GONE, slide: 0, hip: [0, 31, -2], cr: [0, 6, 0], nr: [6, 6, 0], hl: [14, 36, 12], hd: [-14, 34, 12], gr: [0, 0.3, 0.2], hurt: 3.6, wave: 0.3 }), 6)],
  [3.8, up(hang({ ...GONE, slide: 0, hip: [0, 31, -4], cr: [0, -10, 4], nr: [-8, -16, -6], hl: [16, 40, 6], hd: [-17, 38, 8], gr: [0, 0.4, 0.1], hurt: 3.6, wave: 0.6 }), 5)],
  [5.6, up(hang({ ...GONE, slide: 0, hip: [0, 30.4, -3], cr: [0, 8, 0], nr: [-6, 8, 0], hl: [14, 34, 12], hd: [-14, 36, 12], gr: [0, 0.3, 0.3], hurt: 3.8, wave: 0.8 }), 5)],
  [6.8, up(hang({ ...GONE, slide: 0.4, hip: [0, 30.4, -5], cr: [0, -10, -4], nr: [6, -14, 6], hl: [17, 38, 8], hd: [-16, 40, 6], gr: [0, 0.4, 0.1], hurt: 3.8, wave: 1.1 }), 4)],
  [9, up(hang({ ...GONE, slide: 0.8, hip: [0, 29.6, -4], cr: [0, 10, 0], nr: [0, -6, 0], hl: [9, 46, 18], hd: [-9, 44, 18], el: [1, -0.3, 0], er: [-1, -0.3, 0], gr: [0, 0.3, 0.2], hurt: 4, wave: 1.3 }), 4)],
  [11, up(hang({ ...GONE, slide: 0.1, hip: [0, 27, -4], hr: [0, 6, 0], cr: [0, 26, 0], nr: [0, 26, 0], hl: [15, 30, 10], hd: [-15, 30, 8], gr: [0, 0.2, 0.3], hurt: 4, wave: 1.5 }), 2)],
  [16, up(hang({ ...GONE, slide: 0, hip: [0, 24, -4], hr: [0, 8, 0], cr: [0, 30, 0], nr: [0, 30, 0], hl: [17, 24, 9], hd: [-16, 24, 12], gr: [0, 0.2, 0.3], hurt: 4, wave: 1.6 }), 0)],
];

const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
const reel = (keys: Key[], n: number, solo: number, step = 1): Pose[] => film(keys, upTo(n).map((i) => i * step)).map((q, i) => ({ ...q, solo, shells: i * step }));
/** Jede Bewegung mit jedem seiner drei Gesichter */
const thrice = (poses: Pose[]): Pose[] => upTo(FACES).flatMap((j) => poses.map((q) => ({ ...q, stowed: j })));

function moves(): Partial<Record<MoveName, Move>> {
  const still = hang(DONNED, { hd: [-13, 32, 8], lr: [0, 0, 0] });
  const all = (poses: Pose[]): Move => ({ dirs: 8, poses: thrice(poses) });
  const blow = (a: Pose, from: Pose, b: Pose, back: Pose): Pose[] => [pose(a, { trail: from }), pose(b, { trail: a }), pose(b, { wave: 0.7 }), between(b, back, 0.5), back, between(back, still, 0.6)];
  const melt = (r: number): Pose[] => upTo(8).map((i) => pose(waltz(i / 16, r), { solo: 3, shells: i, fire: 2 }));
  return {
    // (acht Bilder für jede der acht Richtungen, in die die Maske gegen den Leib gedreht ist)
    gehen: all(upTo(8).flatMap((r) => eight((ph) => waltz(ph, r)))),
    rennen: all(eight(rush)),
    wache: all(upTo(6).map(wait_)),
    bereit: all(upTo(4).map(beckon)),
    hoch: all(BARE.map((q, i) => slant(stoop(q, DOWN[i]), ASLANT, 1, 0.3))),
    hieb: all(blow(STROKE, BARE[7], STROKED, DONNED).map((q, i) => slant(stoop(q, AFTER[i]), ASLANT, 1, 0.3))),
    quer: all(APART.map((q, i) => slant(stoop(q, DOWN[i] * 1.5), -ASLANT, 0.25, 0.25))),
    schwung: all(blow(SEIZE, APART[7], SEIZED, hang({ hl: [15, 40, 12], hd: [-15, 40, 12], lr: [0, 0.1, 0], wave: 0.8 })).map((q, i) => slant(stoop(q, AFTER[i] * 1.3), -ASLANT))),
    // (0–7: er verbeugt sich, 8–13: er schnellt hoch)
    maehen: all([...BOW, ...blow(RISE, BOW[7], RISEN, hang({ hd: [-10, 48, 14], cr: [6, -4, 0], lr: [0, 0.15, 0], wave: 0.8 }))]),
    taumel: all(upTo(8).map(adrift)),
    toben: all(upTo(8).map(cracked)),
    treffer: all([pose(YANKED_R, { spray: 0.6 }), between(YANKED_R, still, 0.5), pose(YANKED_L, { spray: 0.6 }), between(YANKED_L, still, 0.5), pose(FOLDED, { spray: 0.6 }), between(FOLDED, still, 0.45)]),
    // er löst sich auf (auch dabei sieht er einen an) – und setzt sich aus denselben Bildern wieder zusammen
    zerfall: all(upTo(8).flatMap(melt)),
    aufstehen: all(melt(0).reverse()),
    todR: all(reel(FACELESS, 14, 4)),
    todK: all(reel(CURTSEY, 14, 5)),
    todD: all(reel(UNRAVELLED, 17, 6)),
    todS: all(reel(UNMASKED, 17, 7)),
    todM: all(upTo(14).map((i) => up(pose(stoop(BARE[i & 1 ? 6 : 7], Math.max(0, 37 - i * 12)), { solo: 8, shells: i, slide: 1, hurt: i < 2 ? 3 : 0, spray: i < 2 ? 0.8 : 0 })))),
    todX: all(upTo(14).map((i) => up(hang({ solo: 2, shells: i + 0.4 })))),
    hut: all(upTo(12).map((i) => pose({ solo: 1, off: 1, shells: i }))),
  };
}

// (er berührt den Boden nie: die Schritte gehen nach der Musik, nicht nach dem Weg)
export const SCHEMEN = new Figur('sc', { gehen: 1, rennen: 1 }, moves, dress, undefined, FACES);
