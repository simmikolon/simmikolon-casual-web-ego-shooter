// Das Klageweib: Man hat sie dafür bezahlt, an fremden Gräbern zu weinen, und sie war die Beste. Als man sie selbst begrub, hat niemand
// geweint. Das holt sie nun nach. Sie trägt, womit man sie in die Erde gelegt hat: das Totenhemd, eine Binde ums Kinn, damit der Mund zubleibt,
// ein Band um die Knöchel, einen Kranz aus welken Rosen – und darüber ihren schwarzen Trauerschleier. Sie schwebt eine Handbreit über dem Boden,
// und Haar und Hemd treiben um sie her, als stünde sie unter Wasser. Ihre Tränen leuchten.
//
// Holt sie Luft, zieht es alles zu ihrem Mund hin: das Haar, den Schleier, die Ärmel (lp zeigt nach vorn). Schreit sie, reißt es alles nach
// hinten. Ist die Hälfte ihres Lebens hin, fliegt der Schleier davon (solo = 1), die Binde ist gerissen, und der Kiefer hängt ihr offen vor der
// Brust (Pose.worn). Ihr Schrei (solo = 2, die Bewegung `ball`) ist ihr eigenes Gesicht.
import { emi, ramp, type Col } from '../gfx/pix';
import { at, between, bones, eight, Figur, film, LIMP, pose, spray, TAU, toss, type Arm, type Bones, type Build, type Key, type Move, type MoveName, type Part, type Pose } from './figur';
import { add, dot, len, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type V3 } from './puppe';

const LINEN = ramp('#161a28', '#2a3147', '#46516c', '#6a7893', '#95a4b8', '#c2ced9', '#e8eff1');
const VEIL = ramp('#07060c', '#110f1a', '#1d1a2b', '#2c2840', '#3f3a58', '#59527a');
const HAIR = ramp('#0d1119', '#1a2430', '#2c3f50', '#456071', '#688896', '#9ab6bd');
const SKIN = ramp('#1b1f2d', '#3a4052', '#666e80', '#949dA8', '#c0c8c9', '#e4e7df');
const BAND = ramp('#1f1d1c', '#423e3a', '#6f6a60', '#9f998a', '#cac5b4');
const ROSE = ramp('#1c0d10', '#43212a', '#6f3a43', '#97575b', '#ba7f79');
const LEAF = ramp('#10140c', '#232c19', '#3d4a2a', '#5b6a3e');
const GLASS = ramp('#0e1a2c', '#1d3a5c', '#3a6a9a', '#79aede', '#cbe6ff');
/** was in ihr war, ist längst zu Tinte geworden */
const INK = ramp('#04050b', '#0a0f1f', '#132039', '#1f345a', '#33538a');
export const TEARS = ramp('#0c1a34', '#173258', '#275488', '#4a86c4', '#8cc0f0', '#d8efff');
const TEAR0 = emi('#4a78d8'),
  TEAR1 = emi('#9cc8ff'),
  TEAR2 = emi('#eef7ff'),
  DEEP = emi('#22408e');
const THROAT = 0x05060e;

/** Maßstab gegenüber dem Schützen; v() misst ihren Leib */
const K = 1.14;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
const BUILD: Build = { k: K, hip: [3.4, -2, 0], shoulder: [9.4, 15.6, 0], left: [0, 0, 0], right: [0, 0, 0], knee: 2.2, hand: 1.6, arm: 1.12 };

/** Was an ihr fehlt (Pose.stowed, Summe): der Schleier samt Kranz, die Binde, das Taschentuch */
const NO_VEIL = 1,
  NO_BAND = 2,
  NO_CLOTH = 4;

const low = (o: V3, y: number): V3 => (o[1] < y ? [o[0], y, o[2]] : o);

// ---------------------------------------------------------------- Was treibt: Hemd, Schleier, Haar

/** Was an ihr weht, geht durch keinen Körperteil hindurch: Kugeln und Kapseln [a, b, Halbmesser], und unten der Boden */
type Body = [V3, V3, number][];
function outside(S: Body, r: number): (o: V3) => V3 {
  return (o) => {
    for (const [a, b, R0] of S) {
      const R = R0 + r;
      const d = sub(b, a),
        t = Math.max(0, Math.min(1, dot(sub(o, a), d) / (dot(d, d) || 1)));
      const c = mix(a, b, t),
        e = sub(o, c),
        l = len(e);
      if (l < R && l > 1e-3) o = add(c, mul(e, R / l));
    }
    return low(o, 0.7);
  };
}
interface Drift {
  /** wohin es zieht: 0,-1,0 = es hängt */
  pull: V3;
  /** ... und um wie viel mehr mit jedem Stück */
  more: number;
  /** vom Leib weg */
  out: V3;
  spread: number;
  side: V3;
  /** wie sehr es sich schlängelt */
  curl: number;
}
/** Eine Bahn treibt von a weg: n Stücke der Länge l */
function drift(q: Pose, a: V3, n: number, l: number, ph: number, g: Drift, off: (o: V3) => V3): V3[] {
  const o = [a];
  for (let i = 0; i < n; i++) {
    const u = Math.sin(q.wave * TAU - i * 0.95 + ph),
      w = Math.sin(q.wave * TAU - i * 1.35 + ph * 1.7 + 1);
    const flat = a[1] < 1.6;
    let d = add(mul(g.pull, 1 + g.more * i), add(mul(g.out, g.spread + 0.16 * g.curl * u), mul(g.side, 0.24 * g.curl * w)));
    if (flat) d = [d[0], Math.max(d[1], -0.1), d[2]];
    a = off(add(a, mul(norm(d), l * K)));
    o.push(a);
  }
  return o;
}

/** Bahnen zu Tuch verwebt. tatter: so viele Stücke am Ende sind Fetzen, die sich auflösen */
function weave(p: Puppet, lanes: V3[][], ramp: Col[], group: number, seed: number, o: { tatter?: number; dark?: number; wet?: number; lace?: boolean } = {}): void {
  const tatter = o.tatter ?? 0;
  for (let j = 0; j + 1 < lanes.length; j++) {
    const A = lanes[j],
      C = lanes[j + 1],
      n = Math.min(A.length, C.length) - 1;
    for (let i = 0; i < n; i++) {
      const left = n - i;
      p.cloth(A[i], A[i + 1], C[i], C[i + 1], ramp, {
        group,
        clip:
          left <= tatter
            ? (u, w) => {
                // jeder Fetzen läuft in eine Spitze aus, jeder woanders
                const x = (i + u - (n - tatter)) / tatter,
                  k = 1 - x * (0.75 + 0.5 * noise(j * 5, seed)),
                  m = 0.5 + 0.3 * (noise(j * 3, seed + 4) - 0.5);
                return Math.abs(w - m) < 0.62 * k + 0.05 && noise(Math.floor(u * 5) + i * 7, Math.floor(w * 4) + j * 5 + seed) > x * 1.15 - 0.55;
              }
            : undefined,
        tex: (t): Col | void => {
          const f = Math.sin((j + t.y) * 3.7 + seed + (i + t.x) * 0.35) + 0.45 * Math.sin((i + t.x) * 1.1 + j * 1.9);
          t.l += f > 0.8 ? 0.13 : f < -0.6 ? -0.19 : -0.02;
          if (t.z < 0) t.l -= 0.2;
          if (o.lace) {
            // Spitze: ein Rand aus Bögen, darin kleine Löcher
            const e = left - t.x;
            if (e < 0.55) {
              const h = Math.abs(((t.y * 2 + j) % 1) - 0.5);
              if (h < 0.16 && e > 0.16 && e < 0.42) return VEIL[0];
              t.l += e < 0.2 || h > 0.36 ? 0.3 : 0.05;
            }
          }
          const wet = o.wet ?? 0;
          if (wet > 0 && 1 - (i + t.x) / n < wet) {
            t.ramp = TEARS;
            t.l += 0.06;
          } else if (o.dark !== undefined && left - t.x < o.dark + 0.6 * noise(j * 3 + Math.floor(t.y * 3), seed + 2)) t.l -= 0.2;
        },
      });
    }
  }
}

/** Das Haar: lange Bahnen aus Strähnen, die unten auseinanderlaufen. lp = wohin es zieht, lr[0] = wie weit es sich auffächert, lr[1] = wie sehr es sich schlängelt, gp[0] = wie weit es sich um das Gesicht herum aufstellt, gp[1] = wie viel davon fehlt. Unter dem Schleier (bare = false) kommt es erst im Nacken hervor */
function mane(p: Puppet, N: M3, o: V3, q: Pose, S: Body, bare: boolean): void {
  const off = outside(S, 1.1 * K),
    whole = 1 - q.gp[1];
  const strand = (k: number, a: number, seed: number): number => {
    // (feine Linien der Länge nach, und quer darüber der Glanz)
    const h = Math.sin(a * 9 + seed + 0.5 * Math.sin(k * 0.9 + seed)) + 0.6 * Math.sin(a * 21 + seed * 2);
    return (h > 0.7 ? 0.17 : h < -0.6 ? -0.2 : 0) + (Math.sin(k * 1.25 + a * 1.4 + q.wave * 3) > 0.75 ? 0.13 : 0);
  };
  // (wird es in ihrem Mund hell, fällt der Schein aufs Haar ringsum: so rahmt er das Gesicht)
  const shine = (k: number): number => 0.17 * q.fire * Math.exp(-0.38 * k);
  const sheet = (m: number, n: number, l: number, from: number, y: number, r: number, gap: number, group: number, dark: number): void => {
    const lanes: V3[][] = [];
    for (let i = 0; i <= m; i++) {
      const a = gap + (i / m) * (TAU - 2 * gap);
      const s = Math.sin(a),
        c = Math.cos(a);
      const root = at(N, o, v(s * r, y, from + c * r * 1.04));
      // (keine zwei Bahnen fallen gleich)
      const own: V3 = [q.lp[0], q.lp[1] + 0.5 * (noise(i, 21 + group) - 0.5), q.lp[2]];
      lanes.push(drift(q, root, n, whole * l * (0.8 + 0.42 * noise(i, 5 + group)), a * 1.3 + dark * 5, { pull: own, more: 0.1, out: turn(N, [s, 0.12 + 1.2 * q.gp[0] * Math.max(0, 0.25 - c), c]), spread: q.lr[0], side: norm(turn(N, [c, 0, -s])), curl: q.lr[1] }, off));
    }
    for (let j = 0; j < m; j++) {
      const A = lanes[j],
        C = lanes[j + 1];
      for (let i = 0; i < n; i++) {
        const w0 = noise(j * 7, 3),
          loose = n * (0.12 + 0.3 * noise(j, 9));
        p.cloth(A[i], A[i + 1], C[i], C[i + 1], HAIR, {
          group,
          clip: (u, w) => {
            // jede Bahn teilt sich weiter unten in drei Strähnen, und jede endet woanders
            const x = (i + u - loose) / (n - loose);
            if (x <= 0) return true;
            const z = w * 3 + 0.25 * Math.sin((i + u) * 1.3 + w0 * 9),
              k = Math.floor(z);
            return x < 0.55 + 0.45 * noise(j * 3 + k, 6) && Math.abs(z - k - 0.5) < 0.52 * (1 - 0.88 * Math.pow(x, 1.4));
          },
          tex: (s) => void (s.l += strand(i + s.x, j + s.y, group) + shine(i + s.x) - dark - (s.z < 0 ? 0.14 : 0) - 0.02 * (i + s.x)),
        });
      }
    }
  };
  // die Kopfhaut, der Scheitel; darüber zwei Lagen
  p.ball(N, o, v(0, 6.9, -0.4), v(4.6, 5, 5), HAIR, { group: 60, clip: (_x, y, z) => z < 1.7 * K || y > 2.5 * K, tex: (s) => void (s.l += strand(s.y * 0.4, Math.atan2(s.x, s.z) * 2, 1) - 0.06) });
  if (bare) {
    sheet(10, 8, 4.6, -0.3, 8.6, 4.2, 0.55, 60, 0);
    sheet(8, 7, 4.8, -0.6, 5.4, 4, 0.9, 62, 0.12);
  } else sheet(11, 7, 5, -0.4, 4.4, 4.2, 0.78, 60, 0);
  // einzelne Strähnen, die sich nicht fügen
  for (let i = 0; i < 8; i++) {
    const a = 1.1 + (i / 7) * (TAU - 2.2),
      s = Math.sin(a),
      c = Math.cos(a);
    const P = drift(q, at(N, o, v(s * 4.3, bare ? 7 : 4.4, c * 4.4 - 0.3)), 8, whole * (bare ? 4 : 3.3) + 1.2 * noise(i, 31), i * 2.3, { pull: q.lp, more: 0.06, out: turn(N, [s, 0.2 + 1.2 * q.gp[0] * Math.max(0, 0.25 - c), c]), spread: q.lr[0] * 1.08, side: turn(N, [c, 0, -s]), curl: q.lr[1] * 1.3 }, off);
    for (let k = 1; k < 8; k++) p.limb(P[k], P[k + 1], (0.95 - 0.07 * k) * K, (0.88 - 0.07 * k) * K, N[2], HAIR, { group: 60, tex: (t) => void (t.l += i & 1 ? 0.08 : -0.1) });
  }
}

/** Der Kranz: welke Rosen und Laub */
function wreath(p: Puppet, M: M3, o: V3): void {
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * TAU,
      r = i % 2 ? 4.9 : 5.1;
    const c = at(M, o, v(Math.sin(a) * r * 0.94, 9.7 + (i % 3 ? 0 : 0.5), Math.cos(a) * r + 0.1));
    if (i % 2) p.ball(times(M, rot((a * 180) / Math.PI, 20 * (i % 3), 30)), c, [0, 0, 0], v(1.7, 0.7, 0.9), LEAF, { group: 92 });
    else p.ball(M, c, [0, 0, 0], v(1.35, 1.2, 1.35), ROSE, { group: 90 + (i & 2), tex: (s) => void (s.l += Math.sin(Math.hypot(s.x, s.z) * 4 + Math.atan2(s.x, s.z)) > 0.2 ? 0.14 : -0.16) });
  }
}
/** Der Schleier hängt am Kranz: vorn bis zur Nase, hinten bis zur Hüfte. lift = 1: es hat ihn ihr aus dem Gesicht gerissen */
function veil(p: Puppet, M: M3, o: V3, q: Pose, S: Body, lift: number): void {
  const off = outside(S, 2.1 * K);
  const lanes: V3[][] = [];
  const m = 16;
  for (let i = 0; i <= m; i++) {
    const a = (i / m) * TAU + Math.PI;
    const c = Math.cos(a),
      s = Math.sin(a);
    const out = turn(M, [s, 0, c]),
      side = turn(M, [c, 0, -s]);
    const root = at(M, o, v(s * 4.7, 9.6, c * 4.9));
    const front = Math.max(0, (c - 0.45) / 0.55);
    if (front > 0) {
      // (vorn: ein kurzes Stück, das vom Gesicht absteht – oder nach oben klappt)
      const d = norm(add(mul(M[1], -1 + 1.9 * lift), add(mul(out, 0.24 + 0.2 * lift), mul(M[2], -1.1 * lift))));
      const e = add(root, mul(d, 2.7 * K));
      const w = 0.12 * Math.sin(q.wave * TAU + i * 1.3);
      lanes.push([root, e, add(e, mul(norm(add(d, mul(out, w - 0.3 * (1 - lift)))), 2.5 * K))]);
    } else {
      // (reißt es ihn ihr aus dem Gesicht, soll er auch nicht von hinten wieder darüberfallen)
      const pull = add([0.75 * q.lp[0], 0.75 * q.lp[1], 0.75 * q.lp[2] * (q.lp[2] > 0 ? 1 - lift : 1)] as V3, [0, -0.5, 0] as V3);
      lanes.push(drift(q, root, 7, 3.9, i * 0.8, { pull, more: 0.05, out, spread: 0.26 + 0.25 * q.lr[0], side, curl: 0.35 + 0.5 * q.lr[1] }, off));
    }
  }
  weave(p, lanes, VEIL, 94, 11, { lace: true });
  // ... und über den Scheitel
  p.ball(M, o, v(0, 7.4, -0.1), v(4.9, 5, 5.2), VEIL, { group: 94, clip: (_x, y) => y > 1.6 * K, tex: (s) => void (s.l += Math.sin(Math.atan2(s.x, s.z) * 9) > 0.5 ? 0.14 : 0) });
}

// ---------------------------------------------------------------- Der Kopf

function head(p: Puppet, N: M3, neck: V3, q: Pose, S: Body): V3 {
  const lit = q.off === 0;
  const bare = q.worn > 0;
  const covered = !bare && !(q.stowed & NO_VEIL);
  const banded = !bare && !(q.stowed & NO_BAND);
  // (die Binde hält – bis sie schreit; ohne Binde klappt nichts mehr zu)
  const open = Math.max(q.slide, bare ? 0.42 : 0.04);
  const drop = open * 8.4;
  const hot = lit ? q.fire : 0;
  const o = at(N, neck, v(0, 1, 0.8));
  const w = (x: number, y: number, z: number): V3 => at(N, o, v(x, y, z));
  p.limb(w(0, -3.6, -1.2), w(0, 3, 0.2), 1.7 * K, 1.75 * K, N[2], SKIN, { group: 50, tex: (s) => void (s.l -= 0.16 + (Math.sin(Math.atan2(s.nx, s.nz) * 7) > 0.5 ? 0.14 : 0)) });
  // Schädel: hohe Stirn, tiefe Höhlen, und daraus läuft es, seit sie tot ist
  const cry = (x: number, y: number): boolean => Math.abs(Math.abs(x) - 1.75 - 0.08 * y) < 0.42;
  p.ball(N, o, v(0, 6.5, 0.7), v(3.9, 4.8, 4.5), SKIN, {
    group: 51,
    tex: (s): Col | void => {
      const x = s.x / K,
        y = s.y / K;
      if (s.z < 0.8 * K) return;
      for (const e of [1.7, -1.7]) {
        const d = Math.hypot((x - e) / 1.28, (y + 0.35) / 1.5);
        if (d < 1) {
          const c = Math.hypot(x - e, y + 0.5);
          if (lit && c < 0.62) return TEAR2;
          if (lit && c < 1) return TEAR0;
          return y < -0.9 && lit && cry(x, y) ? TEAR1 : THROAT;
        }
        if (d < 1.45) s.l -= 0.2;
      }
      if (y < -1.4 && cry(x, y)) return lit ? (noise(Math.floor(y * 1.4 + q.wave * 12), 3) > 0.3 ? TEAR1 : TEAR0) : TEARS[3];
      // eingefallene Schläfen
      if (Math.abs(x) > 2.7 && y > 0) s.l -= 0.12;
    },
  });
  for (const s of [1, -1]) p.ball(N, o, v(s * 2.5, 4.6, 3.6), v(1.2, 0.8, 1.2), SKIN, { group: 51, tex: (t): Col | void => (cry(s * 2.5 + t.x / K, -1.9 + t.y / K) ? (lit ? TEAR1 : TEARS[3]) : void (t.l += 0.06)) });
  p.limb(w(0, 6.4, 4.7), w(0, 4.5, 5.7), 0.55 * K, 0.8 * K, N[2], SKIN, { group: 52, tex: (s) => void (s.l += 0.05) });
  // Oberkiefer, der Schlund, der Kiefer – er fällt ihr bis auf die Brust
  const jaw = 1.7 - drop;
  p.ball(N, o, v(0, 3.4, 2.9), v(2.35, 1.4, 2), SKIN, { group: 51, tex: (s) => void (s.y < -0.4 * K && s.z > 0 ? ((s.ramp = INK), (s.l += 0.1)) : 0) });
  if (open > 0.07) {
    const h = (3.4 - jaw) / 2;
    p.ball(N, o, v(0, 3 - h, 2.7 - open * 0.3), v(1.95 - 0.25 * open, h + 0.5, 1.9), INK, {
      group: 53,
      tex: (s): Col => {
        const y = s.y / K / h,
          r = Math.hypot(s.x / K / 1.9, y * 0.85);
        // die Zähne stehen noch, oben und unten
        if (Math.abs(y) > 0.8 && s.z > 0 && Math.floor(s.x / K + 20.5) % 2 === 0) return SKIN[3];
        if (hot >= 3) return r < 0.42 ? TEAR2 : r < 0.68 ? TEAR1 : r < 0.92 ? TEAR0 : DEEP;
        if (hot >= 2) return r < 0.3 ? TEAR1 : r < 0.6 ? TEAR0 : r < 0.84 ? DEEP : THROAT;
        if (hot >= 1) return r < 0.42 ? TEAR0 : r < 0.66 ? DEEP : THROAT;
        return THROAT;
      },
    });
    // was von den Wangen übrig ist, spannt sich dazwischen
    for (const s of [1, -1]) p.limb(w(s * 2.15, 3.8, 2.5), w(s * 1.95, jaw + 0.4, 2.5 - open * 0.8), 0.7 * K, 0.6 * K, N[2], SKIN, { group: 51, tex: (t) => void (t.l -= 0.1 + (Math.sin(t.t * 9) > 0.3 ? 0.1 : 0)) });
  }
  p.ball(times(N, rot(0, 16 * open, bare ? 7 : 0)), w(0, jaw, 2.4 - open * 0.8), [0, 0, 0], v(2.25, 1.35, 2.2), SKIN, { group: 54, tex: (s) => void (s.y > 0.3 * K && s.z > 0 ? (s.l -= 0.12) : (s.l += 0.02)) });
  if (banded) {
    // die Kinnbinde: unterm Kinn durch, über die Ohren, oben verknotet
    const T = (s: Spot): void => void (s.l += Math.sin(s.t * 19) > 0.6 ? -0.12 : 0.04);
    for (const s of [1, -1]) {
      p.limb(w(s * 0.2, 11.3, 0.4), w(s * 4, 8, 0.6), 0.8 * K, 0.95 * K, N[2], BAND, { group: 55, tex: T });
      p.limb(w(s * 4, 8, 0.6), w(s * 3.7, 4.4, 1.2), 0.95 * K, 0.95 * K, N[2], BAND, { group: 55, tex: T });
      p.limb(w(s * 3.7, 4.4, 1.2), w(s * 2.1, jaw - 0.5, 2.1), 0.95 * K, 0.95 * K, N[2], BAND, { group: 55, tex: T });
      p.limb(w(s * 2.1, jaw - 0.5, 2.1), w(0, jaw - 1.3, 2.5), 0.95 * K, 0.95 * K, N[2], BAND, { group: 55, tex: T });
    }
  } else if (bare || q.off) {
    // gerissen: sie hängt ihr noch um den Hals
    const g: Drift = { pull: add(mul(q.lp, 0.5), [0, -0.8, 0] as V3), more: 0, out: N[2], spread: 0.15, side: N[0], curl: 0.6 };
    const L = [0, 1.4].map((x) => drift(q, w(-3.2 + x * 0.5, 1.4, 1.8), 4, 3, 1, { ...g, side: mul(N[0], 1) }, outside(S, 1.6 * K)));
    weave(p, [L[0], L[1].map((z) => add(z, mul(N[0], 1.1 * K)))], BAND, 55, 3);
  }
  mane(p, N, o, q, S, !covered);
  if (covered) {
    const lift = Math.max(0, Math.min(1, q.lr[2]));
    wreath(p, N, o);
    veil(p, N, o, q, S, lift);
    // durch den Schleier glimmen ihre Augen
    if (lit && lift < 0.45) for (const s of [1, -1]) p.ball(N, w(s * 1.75, 6, 5.9 + 0.5 * lift), [0, 0, 0], v(0.8, 0.7, 0.5), VEIL, { group: 95, tex: (t): Col => (t.f > 0.75 ? TEAR2 : TEAR0) });
  }
  return w(0, 3 - (3.4 - jaw) / 2, 4.4);
}

// ---------------------------------------------------------------- Der Leib

function hand(p: Puppet, A: Arm, curl: number): void {
  const M = A.M,
    w = (x: number, y: number, z: number): V3 => at(M, A.hand, v(x, y, z));
  p.ball(M, A.hand, v(0, 0.7, 0), v(1.35, 1.7, 0.8), SKIN, { group: 40 });
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.72,
      l = [3.9, 4.7, 4.6, 3.8][i];
    const m = low(w(x * 1.35, 2 + l * 0.5, curl * 0.5), 0.5),
      e = low(w(x * 1.5, 2 + l * (1 - 0.3 * Math.abs(curl)), curl * 2.4), 0.5);
    p.limb(w(x, 1.6, 0), m, 0.55 * K, 0.48 * K, M[2], SKIN, { group: 41 + (i & 1), tex: (s) => void (s.l += 0.04) });
    p.limb(m, e, 0.48 * K, 0.3 * K, M[2], SKIN, { group: 41 + (i & 1), tex: (s) => (s.t > 0.62 ? void (s.l -= 0.34) : void 0) });
  }
  p.limb(w(A.s * -1.1, 0.4, 0.3), w(A.s * -2.1, 2.8, 1 + curl), 0.55 * K, 0.34 * K, M[2], SKIN, { group: 43 });
}

/** Hängt den Leib an das Skelett in dieser Haltung. */
function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = INK;
  p.sparks = [TEAR2, TEAR1];
  if (q.solo === 1) return shed(p, q);
  if (q.solo === 2) return wail(p, q);
  const B = bones(q, BUILD);
  const { H, hip, C, waist, N, neck } = B;
  const alive = q.off === 0;
  if (q.solo === 3) return torn(p, q, B);
  const wet = q.solo === 4 ? Math.min(1.1, q.shells * 0.11) : 0;
  // ================================================================ Beine: bleich, die Knöchel zusammengebunden
  for (const { left, j, k, a, T, front } of B.legs) {
    const g = left ? 10 : 14;
    p.limb(j, k, 2.6 * K, 1.9 * K, front, LINEN, { group: g, tex: (s) => void (s.l -= 0.34) });
    p.limb(k, a, 1.8 * K, 1.15 * K, front, SKIN, { group: g + 1, tex: (s) => void (s.l -= 0.08 + (Math.sin(s.t * 13 + Math.atan2(s.nx, s.nz)) > 0.8 ? 0.12 : 0)) });
    p.ball(T, a, v(0, -0.7, 1.4), v(1.45, 1.25, 3), SKIN, { group: g + 2 });
    for (const x of [-0.8, 0, 0.8]) p.ball(T, a, v(x, -1, 4.2 - Math.abs(x) * 0.4), v(0.45, 0.5, 0.8), SKIN, { group: g + 3, tex: (s) => void (s.l += 0.06) });
  }
  if (alive) {
    const [A, Z] = [B.legs[0].a, B.legs[1].a];
    if (len(sub(A, Z)) < 7 * K) {
      const c = mix(A, Z, 0.5);
      for (const y of [1, 2]) p.limb(add(mix(c, A, 1.5), v(0, y, 0.5)), add(mix(c, Z, 1.5), v(0, y, 0.5)), 0.8 * K, 0.8 * K, H[2], BAND, { group: 18, tex: (s) => void (s.l -= y === 1 ? 0.12 : 0) });
    }
  }
  // ================================================================ Rumpf: schmal, das Hemd liegt an
  const full = alive && q.fire > 0 && q.fire < 3 ? 1 + 0.16 * q.slide : 1;
  const crease = (seed: number) => (s: Spot): void => {
    const a = Math.atan2(s.nx, s.nz);
    const f = Math.sin(a * 6 + s.y * 0.16 + seed) + 0.5 * Math.sin(s.y * 0.5 - a * 3 + seed);
    s.l += f > 0.9 ? 0.09 : f < -0.8 ? -0.16 : 0;
  };
  p.limb(at(C, waist, v(0, -1, 0)), at(C, waist, v(0, 9, 0)), 4.3 * K, 4.6 * full * K, C[2], LINEN, { group: 2, tex: crease(1) });
  p.ball(C, waist, v(0, 10.4, -0.1), v(6.7 * full, 6.4, 4.7 * full), LINEN, { group: 2, tex: crease(4) });
  // Halsausschnitt, das Schlüsselbein; darüber eine schwarze Spitze
  p.ball(C, waist, v(0, 15.4, 0.3), v(5.4, 1.9, 3.9), SKIN, { group: 3, tex: (s): Col | void => (s.y < -0.1 * K ? void ((s.ramp = VEIL), (s.l += Math.sin(Math.atan2(s.x, s.z) * 16) > 0 ? 0.2 : -0.05)) : void (s.l -= Math.sin(Math.atan2(s.x, s.z) * 5) > 0.6 ? 0.16 : 0.02)) });
  // der Trauerflor um die Hüfte, daran die Krüglein, in die sie früher geweint hat: nach der Menge wurde bezahlt
  p.ball(H, hip, v(0, 3.4, 0), v(5.1, 3, 4.4), VEIL, { group: 6, clip: (_x, y) => Math.abs(y) < 1.15 * K, tex: (s) => void (s.l += Math.sin(s.y * 3) > 0.3 ? 0.1 : -0.05) });

  const S: Body = [];
  for (const l of B.legs) S.push([l.j, l.k, 2.7 * K], [l.k, l.a, 2.1 * K]);
  S.push([hip, waist, 4.4 * K], [waist, at(C, waist, v(0, 12, 0)), 5.2 * K]);
  // ================================================================ Das Totenhemd: von der Hüfte abwärts nur noch Bahnen
  const twist = q.gr[0];
  const off = outside(S, 0.8 * K);
  const ring = 15;
  const lanes: V3[][] = [];
  for (let i = 0; i <= ring; i++) {
    const a = (i / ring) * TAU + Math.PI,
      b = a + (twist * Math.PI) / 180;
    const back = 0.5 - 0.5 * Math.cos(a);
    const root = at(H, hip, v(4.9 * Math.sin(a), 2.6, 4.1 * Math.cos(a)));
    const out = turn(H, [Math.sin(b), 0, Math.cos(b)]),
      side = turn(H, [Math.cos(b), 0, -Math.sin(b)]);
    const pull = add([0, -1, 0] as V3, mul(q.wind, 0.8));
    lanes.push(drift(q, root, 8, 3.9 + 1.5 * back, i * 1.1, { pull, more: 0.03, out, spread: 0.2 + 0.24 * q.gr[1], side: twist ? add(side, mul(side, -Math.sign(twist) * 1.6)) : side, curl: 0.8 }, off));
  }
  weave(p, lanes, LINEN, 4, 5, { tatter: 3, dark: 1.2, wet });
  for (const [i, a0] of [-1.15, -0.8].entries()) {
    const a = at(H, hip, v(5 * Math.sin(a0), 2.6, 4.4 * Math.cos(a0))),
      b = low(add(a, mul(norm(add([0, -1, 0] as V3, add(mul(q.wind, 0.7), turn(H, [Math.sin(a0) * 0.5 + 0.12 * Math.sin(q.wave * TAU + i * 2), 0, Math.cos(a0) * 0.5])))), (3.4 + 2.2 * i) * K)), 1);
    p.limb(a, b, 0.32 * K, 0.32 * K, H[2], VEIL, { group: 7 });
    p.ball(rot(0, 0, 0), b, [0, 0, 0], v(1.15, 1.5, 1.15), GLASS, { group: 8, tex: (s): Col | void => (alive && s.y < -0.1 * K && s.f > 0.62 ? TEAR0 : void (s.l += 0.06)) });
    p.limb(add(b, v(0, 1.2, 0)), add(b, v(0, 2.1, 0)), 0.5 * K, 0.75 * K, H[2], GLASS, { group: 8 });
  }

  // ================================================================ Arme: weite Ärmel, die ihnen nachwehen
  for (const A of B.arms) {
    const g = A.left ? 20 : 30;
    p.ball(C, A.sh, [0, 0, 0], v(2.3, 2.2, 2.2), LINEN, { group: g, tex: crease(7) });
    p.limb(A.sh, A.e, 2.1 * K, 1.8 * K, C[2], LINEN, { group: g, tex: crease(g) });
    p.limb(A.e, A.hand, 1.35 * K, 0.9 * K, C[2], SKIN, { group: g + 1, tex: (s) => void (s.t < 0.3 ? ((s.ramp = LINEN), (s.l -= 0.12)) : (s.l -= Math.sin(s.t * 17) > 0.75 ? 0.12 : 0)) });
    const arm: V3 = norm(sub(A.hand, A.e)),
      pull = add([0, -1, 0] as V3, mul(q.wind, 0.95));
    const o2 = outside(S, 1.4 * K);
    const cr: V3 = [arm[1] * pull[2] - arm[2] * pull[1], arm[2] * pull[0] - arm[0] * pull[2], arm[0] * pull[1] - arm[1] * pull[0]],
      wide = norm(len(cr) > 0.2 ? cr : C[0]);
    // (ein Schlauch: vorn am Ellenbogen, bis zum Handgelenk und hinten zurück)
    const sl = [
      [0, 0.9],
      [0.3, 1.1],
      [0.62, 1],
      [0.76, 0],
      [0.62, -1],
      [0.3, -1.1],
      [0, -0.9],
    ].map(([t, w], i) => drift(q, add(mix(A.e, A.hand, t), mul(wide, 1.5 * w * K)), 5, 2.3 + 0.9 * t, i * 0.7 + A.s, { pull, more: 0.06, out: wide, spread: 0.16 * w, side: arm, curl: 0.6 }, o2));
    weave(p, sl, LINEN, g + 2, 8 + A.s, { tatter: 2, dark: 1, wet });
    hand(p, A, q.gr[2]);
    if (A.left && !(q.stowed & NO_CLOTH)) {
      // das Taschentuch, mit schwarzem Rand
      const o = at(A.M, A.hand, v(0, 1.6, 0.8));
      const T = [-1, 0, 1].map((x) => drift(q, add(o, mul(A.M[0], x * 0.6 * K)), 3, 2.5, x, { pull: add([0, -1, 0] as V3, mul(q.wind, 0.8)), more: 0, out: mul(A.M[0], x), spread: 0.5, side: C[2], curl: 1 }, (z) => low(z, 0.8)));
      for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) p.cloth(T[j][i], T[j][i + 1], T[j + 1][i], T[j + 1][i + 1], LINEN, { group: 45, tex: (s): Col | void => (i + s.x > 2.6 || (j ? s.y > 0.78 : s.y < 0.22) ? VEIL[1] : void (s.l += 0.16)) });
    }
  }
  S.push([neck, at(N, neck, v(0, 8, 1.4)), 4.2 * K]);
  for (const A of B.arms) S.push([A.sh, A.sh, 2.3 * K]);
  const mouth = head(p, N, neck, q, S);
  p.muzzle = mouth;
  // ================================================================ Tränen in der Luft: sie treiben mit dem Haar davon
  if (alive && q.solo < 4) {
    const n = q.fire >= 3 ? 16 : 6;
    for (let i = 0; i < n; i++) {
      const u = (q.wave * (q.fire >= 3 ? 2 : 1) + i / n) % 1;
      const eye = at(N, neck, v((i & 1 ? 1 : -1) * 2, 5.6, 5.4));
      if (q.fire >= 3) {
        const a = i * 2.399;
        p.drops.push({ at: add(mouth, turn(N, v(Math.cos(a) * (2.4 + 8 * u), Math.sin(a) * (2.4 + 8 * u), 4 + 14 * u))), size: i % 4 === 0 && u < 0.5 ? 2 : 1, hide: true });
      } else p.drops.push({ at: add(eye, add(mul(q.lp, 15 * u * K), v((i & 1 ? 1 : -1) * 3.4 * u, 1.2 * Math.sin(i * 3 + u * 6), 1))), size: i % 3 === 0 && u > 0.12 && u < 0.6 ? 2 : 1, hide: true });
    }
  }
  if (q.hurt) p.wounds.push({ at: at(C, waist, v(1.4, 9, 4.4)), r: q.hurt * K });
  if (q.spray) spray(p, C, at(C, waist, v(1.4, 9, 4.4)), q.spray);
  if (q.solo === 4) melt(p, q, hip);
  if (q.solo === 5) {
    swallow(p, q, mouth);
    leave(p, q, B);
  }
  return p;
}

// ---------------------------------------------------------------- Wie sie vergeht

/** Sie zerfließt in Tränen: von unten nach oben wird sie zu Wasser und läuft in die Breite */
function melt(p: Puppet, q: Pose, hip: V3): void {
  const u = Math.max(0, Math.min(1, (q.shells - 2.4) / 8.4)),
    m = 1 - 0.95 * u * u * (3 - 2 * u);
  p.warp((o) => {
    const w = 1 + 0.85 * (1 - m) * (0.55 + 0.45 * noise(Math.floor(o[0] * 0.3 + 40), Math.floor(o[2] * 0.3 + 40)));
    return { at: [hip[0] + (o[0] - hip[0]) * w, Math.max(0.5, o[1] * m), hip[2] + (o[2] - hip[2]) * w], k: 0.42 + 0.58 * m };
  });
  for (let i = 0; i < 16 && u > 0 && u < 0.95; i++) {
    const a = i * 2.399,
      r = (5 + 15 * u) * (0.5 + noise(i, 2)) * K;
    p.drops.push({ at: [hip[0] + Math.cos(a) * r, (2 + 26 * m * noise(i, 6)) * K, hip[2] + Math.sin(a) * r], size: i & 1 ? 2 : 1 });
  }
}
/** Mitten im Luftholen: es zieht sie selbst hinein, den Saum zuerst, zuletzt den Kopf. Dann ist es still, und der Kranz fällt herunter */
function swallow(p: Puppet, q: Pose, mouth: V3): void {
  const T = q.shells;
  const R = 74 * K * Math.pow(Math.max(0, 1 - T / 7.2), 1.25);
  if (R < 2) return p.clear();
  p.warp((o) => {
    const d = sub(o, mouth),
      l = len(d);
    if (l <= R) return { at: o, k: R < 10 ? Math.max(0.03, R / 10) : 1 };
    const s = R / l,
      a = 0.9 * (1 - s) + T * 0.05;
    // (sie dreht sich dabei wie Wasser im Abfluss)
    const x = d[0] * Math.cos(a) - d[2] * Math.sin(a),
      z = d[0] * Math.sin(a) + d[2] * Math.cos(a);
    return { at: [mouth[0] + x * s, mouth[1] + d[1] * s, mouth[2] + z * s], k: Math.max(0.03, Math.min(1, 0.3 + 0.7 * s) * Math.min(1, R / 10)) };
  });
}

/** ... und was sie losgelassen hat: das Taschentuch und ein Krüglein. Es zerbricht nicht, es läuft nur aus */
function leave(p: Puppet, q: Pose, B: Bones): void {
  const T = q.shells - 3;
  if (T <= 0) return;
  const c = toss(add(B.hip, v(-3, 0, 5)), [-1.4, 3, 1.2], 1.4 * K, T);
  const M = rot(-50, 0, 200 * c.k);
  p.ball(M, c.at, [0, 0, 0], v(1.6, 2, 1.6), GLASS, { group: 300, tex: (s): Col | void => (s.f > 0.7 ? TEAR0 : void 0) });
  p.limb(at(M, c.at, v(0, 1.6, 0)), at(M, c.at, v(0, 3, 0)), 0.7 * K, 1 * K, M[2], GLASS, { group: 300 });
  if (c.k >= 1) {
    const w = Math.min(1, (T - 4.5) / 4);
    if (w > 0) p.ball(rot(0, 0, 0), add(c.at, v(-3.4 * w, -1.1, 2 * w)), [0, 0, 0], v(5.6 * w, 0.35, 3.4 * w), TEARS, { group: 301, tex: (s): Col => (Math.hypot(s.x + 1, s.z) < 2.2 * w * K ? TEAR1 : TEAR0) });
  }
  const u = Math.min(1, T / 8);
  const h: V3 = [(15 + 3 * Math.sin(T * 1.1) * (1 - u)) * K, Math.max(0.7, 50 * (1 - u * u)) * K, (4 + 5 * u) * K];
  const g = (x: number, z: number): V3 => low(add(h, v(x * 3.6, (1 - u) * 1.8 * Math.sin(T * 1.4 + x * 2 + z), z * 3.8)), 0.7);
  for (const i of [-1, 0]) for (const j of [-1, 0]) p.cloth(g(i, j), g(i + 1, j), g(i, j + 1), g(i + 1, j + 1), LINEN, { group: 302, tex: (s): Col | void => ((i < 0 ? s.x < 0.16 : s.x > 0.84) || (j < 0 ? s.y < 0.16 : s.y > 0.84) ? VEIL[1] : void (s.l += 0.16)) });
}

/** Der Schleier samt Kranz: es reißt ihn hoch, dann sinkt er wie eine Qualle und liegt */
function shed(p: Puppet, q: Pose): Puppet {
  const T = q.shells;
  const land = 9;
  const u = Math.min(1, T / land);
  const y = (68 + 34 * Math.sin(Math.min(1, u * 1.15) * 1.9) - 98 * u * u) * (u < 1 ? 1 : 0),
    c: V3 = [(6 * Math.sin(T * 0.7) - 10 * u) * K, Math.max(-7.8, y - 9) * K, (-12 * u - 6 * Math.sin(u * 3)) * K];
  const M = rot(30 * T * (1 - 0.4 * u), 24 * Math.sin(T * 0.9) * (1 - u), 20 * Math.cos(T * 0.8) * (1 - u));
  const w = pose({ lp: [0.2 * Math.sin(T), u < 0.4 ? -1.4 : u < 1 ? 0.7 : -0.6, 0.3 * (1 - u)], lr: [u < 1 ? 0.5 : 1.3, u < 1 ? 1 : 2, 0], wave: T * 0.16 });
  wreath(p, M, c);
  veil(p, M, c, w, [], 0);
  p.muzzle = add(c, v(0, 9, 0));
  return p;
}

/** Ein Fetzen fliegt wie bei `toss`, nur hält ihn die Luft auf: er schießt hinaus und kommt nach `far` Bildpunkten nicht weiter. (Was weit hinter ihr läge, rutschte auf dem flachen Bild nach oben und hinge dann in der Luft) */
function flutter(from: V3, a: number, far: number, up: number, r: number, t: number): { at: V3; k: number } {
  const f = toss(from, [0, up, 0], r, t),
    d = far * (1 - Math.exp(-0.42 * t));
  return { at: [f.at[0] + Math.cos(a) * d, f.at[1], f.at[2] + Math.sin(a) * d], k: f.k };
}
/** Gesprengt: Fetzen, Haar, die Hände, der Kiefer – und der Kranz trudelt hinterher */
function torn(p: Puppet, q: Pose, B: Bones): Puppet {
  const T = q.shells;
  const { hip, neck } = B;
  // was vom Hemd übrig ist, segelt langsam
  for (let i = 0; i < 15; i++) {
    const a = i * 2.399,
      far = (9 + 15 * noise(i, 1)) * K;
    const f = flutter(v(Math.cos(a) * 4, 16 + 34 * noise(i, 2), Math.sin(a) * 4), a, far, 3.4 + 4.4 * noise(i, 3), 0.8, T * (0.8 + 0.22 * noise(i, 4)));
    const M = rot(i * 70 + 50 * T * (1 - f.k), 60 * Math.sin(T * 0.9 + i) * (1 - f.k), 50 * Math.cos(T + i) * (1 - f.k));
    const s = (2.4 + 2.4 * noise(i, 5)) * K,
      R = i % 4 === 3 ? VEIL : LINEN;
    const g = (x: number, z: number, y = 0): V3 => low(add(f.at, turn(M, [x * s, y * s, z * s])), 0.7);
    const b = 0.5 * Math.sin(T * 1.3 + i) * (1 - f.k);
    weave(p, [[g(-1, -1.5), g(-1, 0, b), g(-1, 1.6)], [g(0.1, -1.7, b), g(0, 0, b + 0.2), g(0.1, 1.9)], [g(1, -1.2), g(1, 0, b), g(0.9, 1.3)]], R, 200 + i, i, { tatter: 1 });
  }
  // Haar
  for (let i = 0; i < 9; i++) {
    const a = i * 2.1 + 0.5;
    const f = flutter(add(neck, v(0, 7, 0)), a, (6 + 14 * noise(i, 7)) * K, 3 + 4 * noise(i, 8), 0.8, T);
    let o = f.at;
    for (let k = 0; k < 4; k++) {
      const e = low(add(o, v(2.6 * Math.cos(a + k * 0.6 + T * 0.3), -1.4 * f.k + 1.2 * Math.sin(k + T + i) * (1 - f.k), 2.6 * Math.sin(a + k * 0.6 + T * 0.3))), 0.7);
      p.limb(o, e, (1 - 0.2 * k) * K, (0.8 - 0.2 * k) * K, [0, 1, 0], HAIR, { group: 230 + i });
      o = e;
    }
  }
  // die Hände: sie greifen noch
  for (const A of B.arms) {
    const f = flutter(A.hand, A.s > 0 ? 0.35 : Math.PI + 0.35, 13 * K, 6.5, 1.6 * K, T);
    const M = rot(A.s * 60 + 110 * f.k, 260 * f.k, 80);
    const o = f.at;
    p.limb(add(o, turn(M, v(0, -5, 0))), o, 1.2 * K, 0.95 * K, M[2], SKIN, { group: 250, tex: (s) => (s.t < 0.16 ? void (s.ramp = INK) : void 0) });
    hand(p, { ...A, hand: low(o, 1.4), M }, 1);
  }
  // die Füße, noch immer zusammengebunden
  {
    const f = flutter(v(0, 8, -2), 3.9, 13 * K, 5.4, 1.8 * K, T);
    const M = rot(40 + 120 * f.k, 60 + 30 * f.k, 80 * f.k);
    for (const s of [1, -1]) {
      p.limb(at(M, f.at, v(s * 1.4, 6, 0)), at(M, f.at, v(s * 1.4, 0, 0)), 1.5 * K, 1.15 * K, M[2], SKIN, { group: 254, tex: (t) => (t.t < 0.14 ? void (t.ramp = INK) : void 0) });
      p.ball(M, f.at, v(s * 1.4, -1.6, 1.6), v(1.4, 1.3, 2.8), SKIN, { group: 255 });
    }
    p.limb(at(M, f.at, v(-2.6, 1.6, 0.4)), at(M, f.at, v(2.6, 1.6, 0.4)), 0.9 * K, 0.9 * K, M[2], BAND, { group: 256 });
  }
  // der Kopf: er heult noch, bis er liegt
  {
    const f = toss(add(neck, v(0, 5, 0)), [1.6, 8, 1.4], 4.4 * K, T);
    const M = rot(-20 + 160 * f.k, -300 * f.k, 40 * f.k);
    const o = at(M, f.at, v(0, -7, -1.4));
    head(p, M, o, pose({ off: f.k < 1 ? 0 : 1, stowed: NO_VEIL | NO_BAND, worn: 0, slide: 0.75, fire: f.k < 1 ? 1 : 0, lp: f.k < 1 ? [-0.6, 0.7 - 1.2 * f.k, -0.4] : [-0.6, -1.6, 0], lr: [f.k < 1 ? 0.3 : 0.8, 1, 0], gp: [0, 0.42, 0], wave: T * 0.13 }), [[f.at, f.at, 4.4 * K]]);
  }
  if (!q.worn) {
    const f = toss(add(neck, v(0, 12, 0)), [-1.9, 8.4, 1.3], 1, T * 1.12);
    const M = rot(90 * f.k, 300 * f.k * (f.k < 1 ? 1 : 0), 0);
    wreath(p, M, at(M, f.at, v(0, -9.4, 0)));
  }
  if (T > 0.2 && T < 7) for (let i = 0; i < 30; i++) {
    const a = i * 2.399,
      r = (6 + 11 * T * (0.4 + noise(i, 3))) * 0.62;
    p.drops.push({ at: [hip[0] + Math.cos(a) * r, Math.max(1, hip[1] + 10 + Math.sin(i * 1.7) * r * 0.7 - 1.3 * T * T), hip[2] + Math.sin(a) * r * 0.7], size: noise(i, 9) > 0.3 + T * 0.08 ? 2 : 1 });
  }
  p.muzzle = hip;
  return p;
}

/** Ihr Schrei: das eigene Gesicht, der Mund aufgerissen, dahinter wehen Haar und kaltes Feuer */
function wail(p: Puppet, q: Pose): Puppet {
  const T = q.shells,
    o: V3 = [0, 0, 0],
    M = rot(8 * Math.sin(T * 1.57), 6 * Math.cos(T * 1.57), 9 * Math.cos(T * 1.57));
  const w = (x: number, y: number, z: number): V3 => at(M, o, [x, y, z]);
  const blaze = (s: Spot): Col => (s.f > 0.9 ? TEAR1 : s.f > 0.36 ? TEAR0 : DEEP);
  p.ball(M, o, [0, 2.8, 0], [6, 6.4, 6.4], TEARS, {
    group: 1,
    tex: (s): Col => {
      if (s.z > 0) {
        const x = Math.abs(s.x);
        // schmale Höhlen, die Winkel hängen herab, und daraus läuft es ihr übers Gesicht
        const d = Math.hypot((x - 2.6) / 1.8, (s.y + 0.6 + 0.42 * (x - 2.6)) / 1.8);
        if (d < 1) return THROAT;
        if (d < 1.4 && s.y > -0.4) return DEEP;
        if (Math.abs(x - 2.9) < 0.6 && s.y < -1.6) return TEAR2;
        if (x < 0.7 && s.y < -2.4 && s.y > -3.6) return DEEP;
      }
      return blaze(s);
    },
  });
  // der Kiefer hängt, die Wangen sind eingefallen
  p.ball(M, o, [0, -4.8, 1.4], [3.5, 5.8 + 0.8 * (T & 1), 4], TEARS, {
    group: 1,
    tex: (s): Col => {
      if (s.z <= 0) return blaze(s);
      const m = Math.hypot(s.x / 2.2, (s.y - 0.5) / 4.1);
      if (m < 1) return m > 0.74 && Math.abs(s.y - 0.5) > 2.4 && Math.floor(s.x + 20.5) % 2 === 0 ? TEAR2 : THROAT;
      return Math.abs(s.x) > 2.7 ? DEEP : blaze(s);
    },
  });
  for (let i = 0; i < 11; i++) {
    // (ihr Haar)
    const a = ((i + 0.5) / 11) * (TAU - 1.5) - Math.PI + 0.75;
    let c = w(Math.sin(a) * 4.4, 2.6 + Math.cos(a) * 4.8, -2.6);
    for (let k = 0; k < 5; k++) {
      const e = add(c, [Math.sin(a) * (1 - k * 0.3) + 1.3 * Math.sin(T * 1.57 - k * 1.1 + i * 2), Math.cos(a) * (1 - k * 0.3) + 1.3 * Math.cos(T * 1.57 - k * 1.2 + i), -3.6]);
      p.limb(c, e, 1.9 - 0.32 * k, 1.6 - 0.32 * k, [0, 1, 0], TEARS, { group: 2 + (i & 1), tex: (s): Col => (k < 1 && s.f > 0.6 ? TEAR1 : k < 3 && s.f > 0.35 ? TEAR0 : DEEP) });
      c = e;
    }
  }
  p.muzzle = w(0, -3, 5);
  return p;
}

// ---------------------------------------------------------------- Bewegungen

/** Sie schwebt aufrecht, die Zehen zeigen zum Boden, die Arme hängen: darauf beruht alles andere. (gp[0]: siehe `mane`; gr = wie sehr sich das Hemd um sie wickelt, wie weit es steht, wie die Finger gekrümmt sind) */
const hover = (...o: Part[]): Pose =>
  pose(
    {
      hip: [0, 32, 0],
      hr: [0, 0, 0],
      cr: [0, 4, 0],
      nr: [0, 8, 0],
      fl: [1.5, 8.2, -2],
      fr: [-1.5, 7.4, -3],
      tl: [5, 58, 0],
      tr: [-5, 64, 0],
      kl: [0.1, 0, 1],
      kr: [-0.1, 0, 1],
      al: 0,
      ar: 0,
      gm: 1,
      gr: [0, 0, 0.5],
      gp: [0, 0, 0],
      hl: [10, 29, 4],
      hd: [-10, 29, 4],
      el: [0.7, -0.5, -0.7],
      er: [-0.7, -0.5, -0.7],
      lp: [0, -0.55, -0.4],
      lr: [0.4, 1, 0],
      wind: [0, 0, -0.1],
      slide: 0.04,
    },
    ...o,
  );

/** Treiben: Heben und Senken, Hüfte und Schultern gegeneinander, das Haar immer einen Augenblick hinterher */
const float = (ph: number, k: number): Pose => {
  const s = Math.sin(ph * TAU),
    c = Math.cos(ph * TAU),
    d = Math.sin(ph * TAU - 0.9);
  return hover({
    hip: [1.2 * s, 32 + 1.6 * c, 0],
    hr: [6 * s, 8 * k, 3 * s],
    cr: [-5 * d, 4 + 4 * k + 2 * c, -4 * s],
    nr: [-4 * s, 2 - 6 * k, 3 * d],
    fl: [1.5 + 0.8 * s, 8.2 + 1.2 * c, -2 - 7 * k + 1.6 * d],
    fr: [-1.5 + 0.8 * s, 7.6 + 1.2 * c, -3 - 8 * k + 1.6 * d],
    tl: [5, 58 + 16 * k, 0],
    tr: [-5, 64 + 16 * k, 0],
    hl: [10 + s, 29 + 1.6 * d, 3 - 5 * k],
    hd: [-10 + s, 29 + 1.6 * c, 3 - 5 * k],
    lp: [0.16 * d, -0.5 + 0.4 * k + 0.1 * c, -0.35 - 0.9 * k],
    lr: [0.42, 1, 0],
    wind: [0.12 * d, 0.05 * c, -0.1 - 0.75 * k],
    wave: ph,
  });
};
/** Heran: vornübergeneigt, die Arme nach dem Spieler ausgestreckt, alles andere weht hinterher */
const reach = (ph: number): Pose => {
  const q = float(ph, 1);
  const s = Math.sin(ph * TAU),
    c = Math.cos(ph * TAU);
  return pose(q, {
    hr: [q.hr[0], 20, q.hr[2]],
    cr: [q.cr[0], 14, q.cr[2]],
    nr: [q.nr[0], -22, q.nr[2]],
    hl: [6.4, 45 + 2 * s, 22 + 1.4 * c],
    hd: [-6.4, 43 - 2 * s, 21 - 1.4 * c],
    el: [0.8, -0.8, 0],
    er: [-0.8, -0.8, 0],
    gr: [0, 0, 0.9 + 0.4 * s],
    slide: 0.1,
  });
};
/** Seitwärts: sie treibt, wohin sie will, und lässt ihn nicht aus den Augen. near = +1: der Spieler ist links von ihr, −1: rechts */
const flank = (ph: number, near: 1 | -1): Pose => {
  const q = float(ph, 0.62);
  const s = Math.sin(ph * TAU),
    c = Math.cos(ph * TAU);
  // das Taschentuch hält sie sich vor den Mund; die andere Hand treibt nach
  return pose(q, {
    cr: [q.cr[0] + near * 14, 8, q.cr[2]],
    nr: [near * 56, 4 + 2 * c, near * 8 + 4 * s],
    ...(near > 0 ? { hl: [9.4, 50.6 + 0.8 * s, 6.4], el: [0.9, -0.7, 0], hd: [-12, 31 + 1.6 * s, -9] } : { hl: [0.4, 48 + 0.8 * s, 9.6], el: [0.7, -0.8, 0.3], hd: [-13, 40 + 2 * s, 7], er: [-1, -0.3, 0] }),
    gr: [0, 0, 0.8],
  });
};
/** Weg hier: der Rücken zum Spieler, das Gesicht über der Schulter, eine Hand abwehrend nach hinten gestreckt */
const flee = (ph: number, near: 1 | -1): Pose => {
  const q = float(ph, 1.1);
  const s = Math.sin(ph * TAU),
    c = Math.cos(ph * TAU);
  const back: V3 = [near * 17, 43 + 1.6 * s, -12],
    skirt: V3 = [near * -6.4, 29 + c, 8];
  return pose(q, {
    hr: [q.hr[0], 16, q.hr[2]],
    cr: [q.cr[0] + near * 24, 6, q.cr[2]],
    nr: [near * 68, -4, near * 12],
    ...(near > 0 ? { hl: back, hd: skirt } : { hl: skirt, hd: back }),
    el: near > 0 ? [0.6, 0.2, -1] : [0.8, -0.6, 0],
    er: near > 0 ? [-0.8, -0.6, 0] : [-0.6, 0.2, -1],
    gr: [0, 0, 0.1],
  });
};

/** Wache: sie weint in ihre Hände, dass die Schultern zucken; zwischendurch hebt sie den Kopf und tupft sich ab, was doch nie aufhört */
const guard = (f: number): Pose => {
  const ph = f / 6,
    s = Math.sin(ph * TAU),
    c = Math.cos(ph * TAU),
    sob = [0, 1, 0.2, 0.9, 0, 0][f];
  const o: Part = { hip: [0.8 * s, 32 + 1.2 * c - 0.5 * sob, 0], hr: [3 * s, 0, 0], cr: [0, 15 + 4 * sob, 2 * s], nr: [0, 21 + 4 * sob, 0], fl: [1.5, 8 + c, -3], fr: [-1.5, 7.4 + c, -4], hl: [2.7, 52.4 + 0.9 * sob, 11.4], hd: [-2.7, 52 + 0.9 * sob, 11.4], el: [1, -0.9, 0.2], er: [-1, -0.9, 0.2], gr: [0, 0, -0.5], wave: ph };
  if (f === 4) return hover(o, { cr: [4, 6, 0], nr: [14, -2, 8], hl: [5, 54, 9], hd: [-1.4, 43, 8], er: [-1, -0.6, 0] });
  if (f === 5) return hover(o, { cr: [-2, 6, 0], nr: [-12, 0, -7], hl: [-0.4, 55, 9.4], hd: [-1.4, 42.6, 8], er: [-1, -0.6, 0] });
  return hover(o);
};
/** Sie ringt die Hände und wiegt sich */
const wring = (f: number): Pose => {
  const s = [0, 1, 0, -1][f],
    c = [1, 0, -1, 0][f];
  return hover({ hip: [1.4 * s, 32 + c, 0], hr: [0, 0, 4 * s], cr: [6 * s, 8, -5 * s], nr: [-5 * s, 10, 9 * s], hl: [1.8 + s, 40.6 + c, 9.6], hd: [-1.8 + s, 40.6 - c, 9.8], el: [1, -0.5, 0], er: [-1, -0.5, 0], gr: [0, 0, 1.2], lp: [0.2 * s, -0.55, -0.3], wave: f / 4 });
};
/** Der Totentanz: einmal um sich selbst, das Hemd steht wie eine Glocke (die Drehung kommt vom Spiel) */
const waltz = (f: number): Pose => {
  const u = f / 7,
    k = Math.sin(u * Math.PI);
  return hover({ hip: [0, 32 + 3 * k, 0], hr: [0, -6 * k, 5 * k], cr: [8 * k, -4 * k, -6 * k], nr: [22 * k, -10 * k, 12 * k], fl: [1.5 + 2 * k, 8.4, -2 + 3 * k], fr: [-1.5, 9 + 3 * k, -4 - 3 * k], hl: [10 + 8 * k, 29 + 22 * k, 4 - 3 * k], hd: [-10 - 8 * k, 29 + 12 * k, 4 - 2 * k], el: [0.8, -0.4, -0.5], er: [-0.8, -0.2, -0.6], gr: [-46 * k, 2.6 * k, 0.2], lp: [-0.85 * k, -0.5 + 0.35 * k, -0.4 + 0.3 * k], lr: [0.4 + 0.2 * k, 1, 0], wind: [-0.3 * k, 0.5 * k, -0.1], wave: u * 0.8 });
};

// ---- Sie holt Luft: der Kopf sinkt in den Nacken, die Arme breiten sich aus, der Kiefer fällt – und alles, was weht, weht zu ihr hin
const IN: V3 = [0, 0.18, 1.5];
const GASP: Pose[] = [
  hover({ hip: [0, 31, 0], cr: [0, 12, 0], nr: [0, 14, 0], hl: [5, 38, 9], hd: [-5, 38, 9], lp: [0, -0.5, 0], slide: 0.1, wave: 0 }),
  hover({ hip: [0, 31.4, -0.6], cr: [0, 4, 0], nr: [0, 0, 0], hl: [11, 38, 9], hd: [-11, 38, 9], lp: [0, -0.3, 0.5], wind: [0, 0.05, 0.25], slide: 0.24, fire: 1, wave: 0.14 }),
  hover({ hip: [0, 32.4, -1.4], hr: [0, -4, 0], cr: [0, -6, 0], nr: [0, -8, 0], hl: [16, 42, 8], hd: [-16, 42, 8], el: [0.6, -0.6, -0.4], er: [-0.6, -0.6, -0.4], lp: [0, 0, 1], lr: [0.5, 1, 0.1], gp: [0.3, 0, 0], wind: [0, 0.15, 0.5], slide: 0.42, fire: 1, gr: [0, 0.3, 0.2], wave: 0.28 }),
  hover({ hip: [0, 33.4, -2.2], hr: [0, -6, 0], cr: [0, -12, 0], nr: [0, -12, 0], fl: [1.7, 9.4, 1], fr: [-1.5, 8.6, 0], hl: [19, 47, 6], hd: [-19, 47, 6], el: [0.5, -0.7, -0.4], er: [-0.5, -0.7, -0.4], lp: IN, lr: [0.75, 1, 0.15], gp: [0.7, 0, 0], wind: [0, 0.25, 0.7], slide: 0.6, fire: 1, gr: [0, 0.5, -0.1], wave: 0.42 }),
  hover({ hip: [0, 34.2, -2.8], hr: [0, -8, 0], cr: [0, -16, 0], nr: [0, -15, 0], fl: [1.8, 10.4, 2], fr: [-1.6, 9.6, 1], hl: [20.5, 51, 4], hd: [-20.5, 51, 4], el: [0.5, -0.7, -0.4], er: [-0.5, -0.7, -0.4], lp: IN, lr: [0.9, 0.9, 0.2], gp: [1, 0, 0], wind: [0, 0.3, 0.85], slide: 0.76, fire: 2, gr: [0, 0.6, -0.4], wave: 0.56 }),
  hover({ hip: [0, 34.8, -3.2], hr: [0, -9, 0], cr: [0, -18, 0], nr: [0, -17, 0], fl: [1.8, 11, 2.6], fr: [-1.6, 10.2, 1.6], hl: [21, 54, 2], hd: [-21, 54, 2], el: [0.5, -0.7, -0.4], er: [-0.5, -0.7, -0.4], lp: IN, lr: [0.95, 0.8, 0.25], gp: [1, 0, 0], wind: [0, 0.34, 0.95], slide: 0.9, fire: 2, gr: [0, 0.7, -0.6], wave: 0.7 }),
  hover({ hip: [0.3, 35.2, -3.4], hr: [0, -10, 0], cr: [0, -19, 1], nr: [0, -18, 1], fl: [1.8, 11.4, 3], fr: [-1.6, 10.6, 2], hl: [21, 55.4, 1], hd: [-21, 55, 1], el: [0.5, -0.7, -0.4], er: [-0.5, -0.7, -0.4], lp: IN, lr: [0.95, 0.8, 0.28], gp: [1, 0, 0], wind: [0.06, 0.34, 1], slide: 1, fire: 2, gr: [0, 0.8, -0.8], wave: 0.84 }),
  hover({ hip: [-0.3, 35, -3.4], hr: [0, -10, 0], cr: [0, -19, -1], nr: [0, -17, -1], fl: [1.8, 11.2, 3], fr: [-1.6, 10.8, 2], hl: [21, 55, 1], hd: [-21, 55.4, 1], el: [0.5, -0.7, -0.4], er: [-0.5, -0.7, -0.4], lp: IN, lr: [0.95, 0.8, 0.28], gp: [1, 0, 0], wind: [-0.06, 0.34, 1], slide: 1, fire: 2, gr: [0, 0.8, -0.8], wave: 0.98 }),
];
// ---- ... und schreit: es wirft sie nach vorn, die Arme zurück, Schleier und Haar stehen waagerecht nach hinten
const BLAST: V3 = [0, 0.12, -1.5];
const SHRIEK: Pose[] = [
  hover({ hip: [0, 32, 2], hr: [0, 16, 0], cr: [0, 20, 0], nr: [0, -30, 0], fl: [1.6, 10, -9], fr: [-1.6, 9, -10], tl: [5, 80, 0], tr: [-5, 84, 0], hl: [16, 38, -12], hd: [-16, 38, -12], el: [0.6, 0.3, -1], er: [-0.6, 0.3, -1], lp: BLAST, lr: [1.15, 0.6, 1], gp: [1, 0, 0], wind: [0, 0.3, -1.3], slide: 1, fire: 3, gr: [0, 0.5, -0.6], wave: 0.1 }),
  hover({ hip: [0, 31.4, 3], hr: [0, 20, 0], cr: [0, 24, 0], nr: [0, -36, 0], fl: [1.6, 11, -11], fr: [-1.6, 10, -12], tl: [5, 86, 0], tr: [-5, 90, 0], hl: [17, 36, -14], hd: [-17, 36, -14], el: [0.6, 0.3, -1], er: [-0.6, 0.3, -1], lp: [0, 0.1, -1.7], lr: [1.3, 0.8, 1], gp: [1, 0, 0], wind: [0, 0.35, -1.5], slide: 1, fire: 3, gr: [0, 0.6, -0.8], wave: 0.36 }),
  hover({ hip: [0, 31.4, 2.6], hr: [0, 19, 0], cr: [0, 23, 0], nr: [0, -34, 0], fl: [1.6, 10.6, -10], fr: [-1.6, 9.8, -11], tl: [5, 84, 0], tr: [-5, 88, 0], hl: [16.4, 36, -13], hd: [-16.4, 36, -13], el: [0.6, 0.3, -1], er: [-0.6, 0.3, -1], lp: [0, 0.05, -1.6], lr: [1.15, 0.9, 0.95], gp: [0.8, 0, 0], wind: [0, 0.3, -1.3], slide: 0.94, fire: 3, gr: [0, 0.5, -0.6], wave: 0.62 }),
  hover({ hip: [0, 31, 1.4], hr: [0, 13, 0], cr: [0, 24, 0], nr: [0, -14, 0], fl: [1.6, 9.4, -6], fr: [-1.6, 8.6, -7], hl: [14, 32, -5], hd: [-14, 32, -5], lp: [0, 0, -1.2], lr: [0.4, 1, 0.7], wind: [0, 0.15, -0.8], slide: 0.62, fire: 1, wave: 0.86 }),
  hover({ hip: [0, 30.6, 0.6], hr: [0, 8, 0], cr: [0, 24, 0], nr: [0, 12, 0], hl: [11, 31, 3], hd: [-11, 31, 3], lp: [0, -0.4, -0.5], lr: [0.45, 1, 0.35], wind: [0, 0, -0.3], slide: 0.3, wave: 0.1 }),
  hover({ hip: [0, 31.2, 0], hr: [0, 3, 0], cr: [0, 16, 0], nr: [0, 18, 0], hl: [7, 36, 8], hd: [-7, 36, 8], lp: [0, -0.6, -0.2], lr: [0.4, 1, 0.1], slide: 0.14, wave: 0.3 }),
];
// ---- Oder so: sie krümmt sich zusammen, die Hände im Haar, und starrt ihn von unten herauf an; das Haar kriecht nach vorn, und zwischen den Zähnen wird es hell ...
const CURL: Part = { el: [1, 0.35, 0], er: [-1, 0.35, 0], gr: [0, 0, 1] };
const COWER: Pose[] = [
  hover({ hip: [0, 31, 0], cr: [0, 16, 0], nr: [0, 14, 0], hl: [6, 50, 9], hd: [-6, 50, 9], ...CURL, lp: [0, -0.6, 0], slide: 0.08, wave: 0 }),
  hover({ hip: [0, 30, -1], hr: [0, 10, 0], cr: [0, 26, 0], nr: [0, 4, 0], fl: [1.8, 9, 2], fr: [-1.8, 8, 1], hl: [6.8, 50, 11], hd: [-6.8, 50, 11], ...CURL, lp: [0, -0.5, 0.35], wind: [0, 0.05, 0.2], slide: 0.16, wave: 0.14 }),
  hover({ hip: [0, 29.6, -2.4], hr: [0, 14, 0], cr: [0, 28, 0], nr: [0, -18, 0], fl: [2.2, 11, 5], fr: [-2.2, 10, 4], hl: [6.4, 52, 14], hd: [-6.4, 52, 14], ...CURL, lp: [0, -0.35, 0.8], lr: [0.45, 1, 0.4], gp: [0.2, 0, 0], wind: [0, 0.15, 0.4], slide: 0.26, fire: 1, wave: 0.28 }),
  hover({ hip: [0, 28.6, -4], hr: [0, 18, 0], cr: [0, 30, 0], nr: [0, -34, 0], fl: [2.6, 14, 7], fr: [-2.6, 13, 6], tl: [5, 70, 0], tr: [-5, 74, 0], hl: [6.8, 51.4, 15], hd: [-6.8, 51.4, 15], ...CURL, lp: [0, -0.2, 1.1], lr: [0.6, 1, 0.7], gp: [0.5, 0, 0], wind: [0, 0.25, 0.6], slide: 0.4, fire: 1, wave: 0.42 }),
  hover({ hip: [0, 28, -5], hr: [0, 20, 0], cr: [0, 31, 0], nr: [0, -42, 0], fl: [2.8, 16, 8], fr: [-2.8, 15, 7], tl: [5, 74, 0], tr: [-5, 78, 0], hl: [7, 51, 15.4], hd: [-7, 51, 15.4], ...CURL, lp: [0, -0.05, 1.2], lr: [0.7, 1, 0.9], gp: [0.7, 0, 0], wind: [0, 0.35, 0.7], slide: 0.54, fire: 2, wave: 0.56 }),
  hover({ hip: [0, 28, -5.4], hr: [0, 20, 0], cr: [0, 31, 0], nr: [0, -46, 0], fl: [2.8, 17, 8], fr: [-2.8, 16, 7], tl: [5, 76, 0], tr: [-5, 80, 0], hl: [7.4, 51.6, 15], hd: [-7.4, 51.6, 15], ...CURL, lp: [0, 0.05, 1.3], lr: [0.8, 1, 0.95], gp: [0.9, 0, 0], wind: [0, 0.4, 0.8], slide: 0.68, fire: 2, wave: 0.7 }),
  hover({ hip: [0.4, 28.2, -5.4], hr: [0, 19, 0], cr: [0, 30, 2], nr: [3, -47, 3], fl: [2.8, 17.4, 8], fr: [-2.8, 16.6, 7], tl: [5, 76, 0], tr: [-5, 80, 0], hl: [8, 52.6, 14.6], hd: [-7.6, 52, 14.6], ...CURL, lp: IN, lr: [0.85, 1, 1], gp: [1, 0, 0], wind: [0.06, 0.4, 0.9], slide: 0.8, fire: 2, wave: 0.84 }),
  hover({ hip: [-0.4, 28, -5.4], hr: [0, 19, 0], cr: [0, 30, -2], nr: [-3, -47, -3], fl: [2.8, 17, 8], fr: [-2.8, 16.8, 7], tl: [5, 76, 0], tr: [-5, 80, 0], hl: [7.6, 52, 14.6], hd: [-8, 52.6, 14.6], ...CURL, lp: IN, lr: [0.85, 1, 1], gp: [1, 0, 0], wind: [-0.06, 0.4, 0.9], slide: 0.8, fire: 2, wave: 0.98 }),
];
// ---- ... und schnellt hoch: Arme und Haar fahren auseinander
const ERUPT: Pose[] = [
  hover({ hip: [0, 35, 1], hr: [0, -2, 0], cr: [0, -4, 0], nr: [0, -12, 0], fl: [1.8, 9, -5], fr: [-1.6, 10, -6], tl: [5, 74, 0], tr: [-5, 78, 0], hl: [15, 62, 3], hd: [-15, 61, 3], el: [1, 0, -0.3], er: [-1, 0, -0.3], lp: [0, 1.1, -0.9], lr: [1.3, 0.8, 1], wind: [0, 0.5, -0.7], slide: 1, fire: 3, gr: [0, 1.6, -0.8], wave: 0.1 }),
  hover({ hip: [0, 36.4, 1.6], hr: [0, 2, 0], cr: [0, -2, 0], nr: [0, -10, 0], fl: [1.8, 9.6, -7], fr: [-1.6, 10.6, -8], tl: [5, 78, 0], tr: [-5, 82, 0], hl: [18.5, 62, 0], hd: [-18.5, 63, 0], el: [1, 0, -0.3], er: [-1, 0, -0.3], lp: [0, 0.9, -1.2], lr: [1.5, 0.9, 1], wind: [0, 0.55, -0.9], slide: 1, fire: 3, gr: [0, 2, -1], wave: 0.36 }),
  hover({ hip: [0, 36, 1.6], hr: [0, 4, 0], cr: [0, 2, 0], nr: [0, -12, 0], fl: [1.8, 9.4, -6], fr: [-1.6, 10, -7], tl: [5, 76, 0], tr: [-5, 80, 0], hl: [20.5, 58, -2], hd: [-20.5, 59, -2], el: [1, -0.1, -0.4], er: [-1, -0.1, -0.4], lp: [0, 0.6, -1.2], lr: [1.3, 1, 0.95], wind: [0, 0.4, -0.8], slide: 0.94, fire: 3, gr: [0, 1.6, -0.8], wave: 0.62 }),
  hover({ hip: [0, 34, 1], hr: [0, 6, 0], cr: [0, 12, 0], nr: [0, -4, 0], hl: [19.5, 46, -1], hd: [-19.5, 47, -1], el: [1, -0.3, -0.4], er: [-1, -0.3, -0.4], lp: [0, 0.2, -0.8], lr: [0.9, 1, 0.7], wind: [0, 0.4, -0.4], slide: 0.62, fire: 1, gr: [0, 0.9, 0], wave: 0.86 }),
  hover({ hip: [0, 31.6, 0.4], hr: [0, 6, 0], cr: [0, 20, 0], nr: [0, 14, 0], hl: [14.5, 34, 2], hd: [-14.5, 34, 2], lp: [0, -0.2, -0.4], lr: [0.6, 1, 0.35], wind: [0, 0.3, -0.2], slide: 0.3, gr: [0, 0.4, 0.4], wave: 0.1 }),
  hover({ hip: [0, 31, 0], hr: [0, 3, 0], cr: [0, 16, 0], nr: [0, 18, 0], hl: [8, 35, 8], hd: [-8, 35, 8], lp: [0, -0.55, -0.2], lr: [0.45, 1, 0.1], slide: 0.14, wave: 0.3 }),
];

// ---- Der Schleier ist fort: sie schlägt die Hände vors Gesicht, wendet sich ab – und nimmt sie wieder herunter
const HIDE: Part = { hl: [2.9, 53, 11], hd: [-2.9, 52.6, 11], el: [1, -0.7, 0.2], er: [-1, -0.7, 0.2], gr: [0, 0, -0.6] };
const SHAME: Pose[] = [
  hover({ hip: [0, 32, -3], hr: [0, -8, 0], cr: [0, -10, 0], nr: [0, -20, 0], hl: [12, 60, 4], hd: [-12, 59, 4], el: [1, 0, -0.2], er: [-1, 0, -0.2], lp: [0, 1.2, -0.8], lr: [0.8, 1, 0], wind: [0, 0.4, 0.4], slide: 0.7, wave: 0 }),
  hover({ hip: [0, 31, -3], cr: [0, 6, 0], nr: [0, 6, 0], lp: [0, 0.6, -0.4], lr: [0.7, 1, 0], slide: 0.5, wave: 0.14 }, HIDE),
  hover({ hip: [-1, 29.6, -3], hr: [-14, 6, 4], cr: [-16, 20, 6], nr: [-12, 22, 0], lp: [0.4, -0.2, 0], slide: 0.42, wave: 0.28 }, HIDE, { hl: [-0.4, 48.6, 12.4], hd: [-6, 47.6, 10] }),
  hover({ hip: [-1.4, 28.8, -3], hr: [-22, 8, 5], cr: [-20, 26, 6], nr: [-10, 24, 0], fl: [2, 8, 2], fr: [-2, 7, 1], lp: [0.3, -0.6, 0.1], slide: 0.42, wave: 0.42 }, HIDE, { hl: [-2.6, 45.4, 13], hd: [-8, 44, 9.6] }),
  hover({ hip: [-1.2, 28.8, -3], hr: [-20, 8, 4], cr: [-18, 27, 5], nr: [-10, 26, 0], fl: [2, 8, 2], fr: [-2, 7, 1], lp: [0.1, -0.7, 0.1], slide: 0.42, wave: 0.56 }, HIDE, { hl: [-2.4, 45, 13.4], hd: [-7.8, 43.6, 10] }),
  hover({ hip: [0, 30, -2], hr: [-6, 4, 0], cr: [-6, 18, 0], nr: [-2, 14, 0], lp: [-0.2, -0.6, -0.1], slide: 0.42, wave: 0.7 }, HIDE, { hl: [3.4, 47, 13], hd: [-5, 47, 12.6] }),
  hover({ hip: [0, 31.4, 0], cr: [0, 10, 0], nr: [4, -2, 6], hl: [7, 43, 13], hd: [-7, 43, 13], el: [1, -0.8, 0], er: [-1, -0.8, 0], lp: [0, -0.5, -0.3], slide: 0.5, wave: 0.84 }),
  hover({ hip: [0, 32, 0.6], cr: [0, 8, 0], nr: [0, -4, -5], hl: [10, 36, 12], hd: [-10, 36, 12], el: [1, -0.8, 0], er: [-1, -0.8, 0], lp: [0, -0.5, -0.4], slide: 0.6, wave: 0.98 }),
];

// ---- Treffer: Schulter rechts, Schulter links, Bauch – und das Haar kommt nach
const RIGHT = hover({ hip: [0.6, 31.6, -4], hr: [-20, -8, 5], cr: [-22, -8, 8], nr: [16, -12, 12], hl: [12, 38, 8], hd: [-17, 40, -4], er: [-1, 0, -0.4], fl: [2, 9, 3], fr: [-1, 9, 2], lp: [-0.5, 0.3, 0.9], lr: [0.6, 1, 0.3], wind: [-0.3, 0.2, 0.8], slide: 0.4, hurt: 2.8, wave: 0.2 });
const LEFT = hover({ hip: [-0.6, 31.6, -4], hr: [20, -8, -5], cr: [22, -8, -8], nr: [-16, -12, -12], hl: [17, 40, -4], hd: [-12, 38, 8], el: [1, 0, -0.4], fl: [1, 9, 2], fr: [-2, 9, 3], lp: [0.5, 0.3, 0.9], lr: [0.6, 1, 0.3], wind: [0.3, 0.2, 0.8], slide: 0.4, hurt: 2.8, wave: 0.6 });
const GUTTED = hover({ hip: [0, 32, -6], hr: [0, 22, 0], cr: [0, 38, 0], nr: [0, -18, 0], fl: [2, 13, 8], fr: [-2, 12, 7], hl: [12, 36, 17], hd: [-12, 36, 17], el: [1, 0, 0], er: [-1, 0, 0], lp: [0, 0.3, 1.1], lr: [0.7, 1, 0.95], gp: [0.6, 0, 0], wind: [0, 0.3, 0.9], slide: 0.6, hurt: 3, wave: 0.4 });

// ---------------------------------------------------------------- Sterben
const DEAD: Part = { ...LIMP, gm: 1, gr: [0, 0, 0.3], slide: 0.5 };
/** Rücklings: sie sinkt, wie man im Wasser sinkt, das Haar steht noch über ihr, als sie schon liegt. Zuletzt faltet sie die Hände, wie man sie ihr damals gefaltet hat */
const LAID: Key[] = [
  [0, pose(RIGHT, { ...DEAD, off: 0, hl: [13, 46, 13], hd: [-15, 48, 9], hurt: 3.2, spray: 0.6, lp: [0, 0.2, 1.3], wind: [0, 0.3, 1.1] })],
  [2, hover({ ...DEAD, off: 0, hip: [0, 28, -10], hr: [-6, -36, 3], cr: [-4, -16, 0], nr: [0, -20, 0], fm: 0, fl: [2, 15, 9], fr: [-2, 13, 8], tl: [5, 10, 0], tr: [-5, 16, 0], hl: [15, 50, 0], hd: [-15, 52, -2], lp: [0, 1, 0.9], lr: [0.7, 1, 0.6], wind: [0, 0.9, 0.9], hurt: 3.8, spray: 1, wave: 0.2 })],
  [4.4, hover({ ...DEAD, hip: [0, 17, -14], hr: [-4, -66, 2], cr: [0, -8, 0], nr: [0, -10, 0], fl: [2.6, 18, 11], fr: [-2.4, 15, 11], tl: [8, -30, 0], tr: [-8, -24, 0], hl: [14, 42, -22], hd: [-15, 40, -24], lp: [0, 1.3, 0.3], lr: [0.6, 1, 0.7], wind: [0, 1.5, 0.4], hurt: 4.4, wave: 0.44 })],
  [6.4, hover({ ...DEAD, hip: [0, 6, -15], hr: [0, -86, 0], cr: [0, -2, 0], nr: [0, 0, 0], fl: [2.8, 8, 10], fr: [-2.6, 6, 10], tl: [12, -50, 0], tr: [-12, -46, 0], hl: [17, 14, -33], hd: [-17, 12, -35], lp: [0, 1.1, -0.5], lr: [0.9, 1, 0.8], wind: [0, 1.4, 0.2], hurt: 5, wave: 0.64 })],
  [8, hover({ ...DEAD, hip: [0, 4.4, -15], hr: [0, -90, 0], cr: [0, 0, 0], nr: [0, 4, 0], fl: [2.8, 3.4, 10.4], fr: [-2.6, 3.2, 10.4], tl: [14, -54, 0], tr: [-14, -52, 0], hl: [14, 8, -30], hd: [-15, 6, -31], lp: [0, -0.9, -1], lr: [0.9, 0.8, 0.8], wind: [0, 0.8, 1.2], hurt: 5.6, slide: 0.4, wave: 0.8 })],
  [10, hover({ ...DEAD, hip: [0, 4.2, -15], hr: [0, -90, 0], cr: [0, 0, 0], nr: [0, 8, 0], fl: [2.6, 3.2, 10.6], fr: [-2.6, 3.2, 10.6], tl: [14, -56, 0], tr: [-14, -54, 0], hl: [3, 9.6, -28], hd: [-2, 9.2, -27], el: [1, -0.5, 0.2], er: [-1, -0.5, 0.2], lp: [0, -2.6, -1.3], lr: [1.2, 0.7, 0.8], wind: [0, 0.7, 1.5], hurt: 6, slide: 0.2, wave: 0.9 })],
];
/** In die Knie: die Hände vorm Gesicht, dann mit der Stirn auf den Boden, und das Haar deckt sie zu */
const BOWED: Key[] = [
  [0, pose(GUTTED, { ...DEAD, off: 0, hl: [10, 36, 16], hd: [-10, 36, 16], hurt: 3.2, spray: 0.6 })],
  [2, hover({ ...DEAD, off: 0, hip: [0, 22, -3], hr: [0, 6, 0], cr: [0, 24, 0], nr: [0, 14, 0], fl: [2.6, 5, -9], fr: [-2.6, 4.4, -10], tl: [6, 78, 0], tr: [-6, 80, 0], hl: [5, 36, 13], hd: [-5, 36, 13], lp: [0, 0.8, -0.1], lr: [0.6, 1, 0.3], wind: [0, 0.9, 0], hurt: 3.8, spray: 0.9, wave: 0.2 })],
  [4, hover({ ...DEAD, off: 0, hip: [0, 13, -4], hr: [0, 8, 0], cr: [0, 30, 0], nr: [0, 26, 0], fl: [3, 2.6, -14], fr: [-3, 2.6, -14.6], tl: [6, 86, 0], tr: [-6, 88, 0], hl: [2.7, 30.6, 13.6], hd: [-2.7, 30.2, 13.6], el: [1, -0.7, 0.2], er: [-1, -0.7, 0.2], lp: [0, -0.2, 0.2], lr: [0.6, 1, 0.1], wind: [0, 0.5, 0], hurt: 4.4, slide: 0.2, wave: 0.4 })],
  [6.4, hover({ ...DEAD, off: 0, hip: [0, 12.6, -5], hr: [0, 14, 0], cr: [0, 38, 0], nr: [0, 30, 0], fl: [3, 2.6, -15], fr: [-3, 2.6, -15.6], tl: [6, 86, 0], tr: [-6, 88, 0], hl: [2.7, 26.2, 15.6], hd: [-2.7, 25.8, 15.6], el: [1, -0.7, 0.2], er: [-1, -0.7, 0.2], lp: [0, -0.8, 0.3], lr: [0.5, 1, 0], wind: [0, 0.1, 0], hurt: 4.8, slide: 0.2, wave: 0.6 })],
  [8.4, hover({ ...DEAD, hip: [0, 11.4, -8], hr: [0, 46, 0], cr: [0, 42, 0], nr: [0, 24, 0], fl: [3, 2.6, -17], fr: [-3, 2.6, -17.6], tl: [6, 88, 0], tr: [-6, 90, 0], hl: [5.6, 3, 16], hd: [-5.4, 3, 17], el: [1, 0.2, 0], er: [-1, 0.2, 0], lp: [0, -0.2, 1], lr: [0.6, 1, 0], wind: [0, 0.4, -0.2], hurt: 5.4, slide: 0.2, wave: 0.8 })],
  [10.6, hover({ ...DEAD, hip: [0, 10.4, -9], hr: [0, 56, 0], cr: [0, 44, 0], nr: [0, 20, 0], fl: [3, 2.6, -18], fr: [-3, 2.6, -18.6], tl: [6, 90, 0], tr: [-6, 90, 0], hl: [8, 2, 20], hd: [-7.6, 2, 22], el: [1, 0.2, 0], er: [-1, 0.2, 0], lp: [0, -1.8, 0.8], lr: [1, 0.7, 0], wind: [0, -0.2, 0], hurt: 6, slide: 0.2, wave: 0.9 })],
];
/** Herumgerissen: sie dreht sich, bis das Hemd sie einwickelt wie am Tag, als man sie begrub */
const SHROUD: Key[] = [
  [0, pose(LEFT, { ...DEAD, off: 0, hl: [17, 42, -2], hd: [-15, 42, 6], hurt: 3.2, spray: 0.6 })],
  [1.6, hover({ ...DEAD, off: 0, hip: [1, 31, -3], hr: [120, 0, -8], cr: [18, 0, -6], nr: [-10, -10, -8], hl: [8, 48, -14], hd: [-6, 46, 14], lp: [0.8, 0, 0.6], lr: [0.8, 1, 0.4], wind: [0.4, 0.4, 0], gr: [50, 2, 0.4], hurt: 3.8, spray: 1, wave: 0.2 })],
  [3.4, hover({ ...DEAD, off: 0, hip: [2, 27, -3], hr: [300, 4, -10], cr: [14, 6, -6], nr: [0, 4, -8], fl: [2, 6, -2], fr: [-1, 7, 2], hl: [6, 42, 4], hd: [-4, 40, -8], lp: [0.6, -0.2, -0.4], lr: [0.5, 1, 0.2], wind: [0.2, 0.2, 0], gr: [90, 0.6, 0.6], hurt: 4.4, spray: 0.5, wave: 0.44 })],
  [5, hover({ ...DEAD, hip: [3, 18, -4], hr: [430, 30, -8], cr: [6, 12, 0], nr: [0, 14, 0], fl: [3, 3.4, 0], fr: [1, 3.4, 4], tl: [70, 40, 0], tr: [80, 40, 0], hl: [5, 32, 5], hd: [-1, 30, 9], lp: [0.3, 0.8, 0], lr: [0.5, 1, 0.3], wind: [0, 0.4, 0], gr: [110, -0.4, 0.8], hurt: 4.8, wave: 0.6 })],
  [6.6, hover({ ...DEAD, hip: [3, 5.4, -3], hr: [452, 84, 0], cr: [0, 4, 0], nr: [30, -4, 0], fl: [-17, 3, -4], fr: [-17, 3, 0], tl: [90, 112, 0], tr: [90, 112, 0], hl: [20, 3, -1], hd: [17, 3, -6], lp: [1, -0.3, 0], lr: [0.7, 1, 0.3], wind: [-1.2, 0.6, 0], gr: [110, -0.6, 0.8], hurt: 5.4, wave: 0.8 })],
  [8.6, hover({ ...DEAD, hip: [3, 4.8, -3], hr: [452, 88, 0], cr: [0, 2, 0], nr: [50, -4, 0], fl: [-17, 2.8, -4], fr: [-17, 2.8, 0], tl: [90, 116, 0], tr: [90, 116, 0], hl: [20, 2, -1], hd: [17, 2, -6], lp: [1.2, -2.6, 0.2], lr: [1.1, 0.8, 0.3], wind: [-1.4, 0.6, 0], gr: [110, -0.6, 0.8], hurt: 5.8, wave: 0.9 })],
];
/** Sie zerfließt: ein letzter Blick zum Himmel, die Hände offen – was danach kommt, macht `melt` */
const WEPT: Key[] = [
  [0, pose(GUTTED, { ...DEAD, off: 0, hurt: 3, spray: 0.5, solo: 4 })],
  [2.4, hover({ ...DEAD, off: 0, hip: [0, 30, -2], hr: [0, -4, 0], cr: [0, -12, 0], nr: [0, -30, 0], hl: [13, 34, 9], hd: [-13, 34, 9], el: [1, -0.6, -0.2], er: [-1, -0.6, -0.2], lp: [0, -0.4, -0.6], lr: [0.5, 1, 0.8], gr: [0, 0.2, -0.4], hurt: 3.4, slide: 0.3, solo: 4, wave: 0.3 })],
  [12, hover({ ...DEAD, hip: [0, 28, -2], hr: [0, 0, 0], cr: [0, 4, 0], nr: [0, -34, 0], hl: [17, 40, 9], hd: [-17, 38, 9], el: [1, -0.4, -0.2], er: [-1, -0.4, -0.2], lp: [0, -0.9, -0.3], lr: [0.8, 1, 0.8], gr: [0, 1.4, 0], hurt: 0, slide: 0.3, solo: 4, wave: 1.2 })],
];
const upTo = (n: number, step = 1): number[] => Array.from({ length: n }, (_, i) => i * step);
const clocked = (l: Pose[]): Pose[] => l.map((q, i) => ({ ...q, shells: i }));

function moves(): Partial<Record<MoveName, Move>> {
  const still = hover();
  return {
    wache: { dirs: 8, poses: upTo(6).map(guard) },
    gehen: { dirs: 8, poses: eight((ph) => float(ph, 0.35)) },
    rennen: { dirs: 8, poses: eight(reach) },
    // (0–7: der Spieler steht links von ihr, 8–15: rechts)
    seit: { dirs: 8, poses: [...eight((ph) => flank(ph, 1)), ...eight((ph) => flank(ph, -1))] },
    flucht: { dirs: 8, poses: [...eight((ph) => flee(ph, 1)), ...eight((ph) => flee(ph, -1))] },
    wirbel: { dirs: 8, poses: upTo(8).map(waltz) },
    bereit: { dirs: 8, poses: upTo(4).map(wring) },
    hoch: { dirs: 8, poses: GASP },
    hieb: { dirs: 8, poses: SHRIEK },
    quer: { dirs: 8, poses: COWER },
    schwung: { dirs: 8, poses: ERUPT },
    taumel: { dirs: 8, poses: SHAME },
    treffer: { dirs: 8, poses: [pose(RIGHT, { spray: 0.6 }), pose(between(RIGHT, still, 0.55), { lp: [-0.5, -0.6, 0.3], lr: [0.5, 1, 0.1] }), pose(LEFT, { spray: 0.6 }), pose(between(LEFT, still, 0.55), { lp: [0.5, -0.6, 0.3], lr: [0.5, 1, 0.1] }), pose(GUTTED, { spray: 0.6 }), pose(between(GUTTED, still, 0.5), { lp: [0, -0.8, 0.45], lr: [0.5, 1, 0.1] })] },
    todR: { dirs: 8, poses: film(LAID, upTo(12, 0.95)) },
    todK: { dirs: 8, poses: film(BOWED, upTo(12)) },
    todD: { dirs: 8, poses: film(SHROUD, upTo(11, 0.88)) },
    todS: { dirs: 8, poses: clocked(film(WEPT, upTo(13))) },
    todM: { dirs: 8, poses: upTo(14).map((i) => pose(GASP[i & 1 ? 6 : 7], { ...DEAD, off: 0, gr: [0, 1, -0.8], slide: 1, fire: i < 6 ? 2 : 3, solo: 5, shells: i, hurt: i < 2 ? 3 : 0 })) },
    todX: { dirs: 8, poses: upTo(14).map((i) => hover({ off: 1, solo: 3, shells: i })) },
    hut: { dirs: 8, poses: upTo(12).map((i) => pose({ solo: 1, off: 1, shells: i })) },
    ball: { dirs: 8, poses: upTo(4).map((i) => pose({ solo: 2, shells: i })) },
  };
}

export const KLAGEWEIB = new Figur('kw', { rennen: 1.5, gehen: 1, seit: 1, flucht: 1.5 }, moves, dress);
