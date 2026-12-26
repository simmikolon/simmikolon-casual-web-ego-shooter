// Der Alb: Nachts setzt er sich den Schlafenden auf die Brust, bis sie keine Luft mehr bekommen. Von jedem nimmt er sich etwas mit: die
// Schlafmütze behält er gleich auf, und den Wecker hängt er sich um den Hals, damit keiner aufwacht. Sein Mantel ist ein Stück Nacht, das er
// sich vom Himmel gezogen hat: außen schwarz, innen voller Sterne. Zieht er ihn sich vors Gesicht, ist er so gut wie weg (Enemy.veil); zum
// Hieb muss er ihn aufreißen, und dann sieht man alles: die Sterne, die Augen und das Grinsen von einem Ohr zum andern.
//
// Der Mantel hängt an seinen Armen, vom einen Handgelenk über die Schultern bis zum andern (`mantle`): Was die Arme tun, tut auch er. Ist die
// Hälfte seines Lebens hin, fliegt die Mütze davon (solo = 1), und darunter sind noch mehr Augen, und jetzt sind sie wach (Pose.worn).
import { emi, ramp, type Col } from '../gfx/pix';
import { at, between, bones, eight, Figur, film, LIMP, loop, pose, spray, TAU, toss, type Arm, type Bones, type Build, type Key, type Move, type MoveName, type Part, type Pose } from './figur';
import { add, dot, len, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type V3 } from './puppe';
import { low, outside, type Body } from './tuch';

/** Haut wie Mondlicht auf Schiefer */
const HIDE = ramp('#0b0818', '#17112e', '#28204a', '#3f3370', '#5c4c98', '#8374c0', '#b3a6e6');
/** der Mantel von außen: Nacht ... */
const NIGHT = ramp('#04040a', '#090813', '#100e1f', '#19152f', '#252043', '#383160');
/** ... und von innen: Himmel */
const SKY = ramp('#050a20', '#0a1434', '#10214e', '#18336e', '#254a92', '#3d6cba');
const WOOL = ramp('#1b1c2c', '#34374d', '#595f78', '#8a92a6', '#bcc3cb', '#e6e7e2');
const STRIPE = ramp('#0d1330', '#1a2550', '#2b3d7a', '#4560a8', '#6f8ccc', '#a5bce6');
const BRASS = ramp('#2a1808', '#5c3a12', '#94651f', '#cc9a3a', '#f0cf72', '#fff2be');
const CLAW = ramp('#1f1a33', '#3f3860', '#6e6596', '#a79fcb', '#ddd8f2', '#fbf9ff');
/** was in ihm ist: ausgelaufene Träume */
export const DREAMS = ramp('#0c0518', '#1b0c34', '#301758', '#4d2784', '#7440b4', '#a468e0');
// (was leuchtet, bekommt im Spiel noch einen Hof: darum ist hier nichts reinweiß, sonst wäre das Grinsen ein heller Klecks)
const TOOTH = emi('#c2b8a6'),
  TOOTH2 = emi('#6f6488'),
  EYE0 = emi('#8c1220'),
  EYE1 = emi('#ff3b4a'),
  EYE2 = emi('#ffd2b4'),
  MAW1 = emi('#5a0d20'),
  MAW2 = emi('#b31f34'),
  STAR = emi('#c6d2f4'),
  STAR2 = emi('#5674c4'),
  MOON = emi('#d6c384');
/** das Zifferblatt leuchtet nicht: es ist nur Emaille */
const FACE = 0xe2dabf;
const PIT = 0x070410;

/** Maßstab gegenüber dem Schützen; v() misst seinen Leib */
const K = 1.14;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
const BUILD: Build = { k: K, hip: [3.4, -2, 0], shoulder: [10.4, 20.4, -1], left: [0, 0, 0], right: [0, 0, 0], knee: 2, hand: 1.4, arm: 1.6 };

/** ... und sein Kopf ist noch einmal so viel größer */
const HK = 1.24;

/** Was an ihm fehlt (Pose.stowed, Summe): die Mütze, der Wecker, der Mantel */
const NO_CAP = 1,
  NO_CLOCK = 2,
  NO_CLOAK = 4;

// ---------------------------------------------------------------- Der Mantel

/** Himmel oder Nacht: j, i = Bahn und Stück, s.x, s.y = Ort darin */
function skies(s: Spot, i: number, j: number, inner: boolean, tick: number): Col | void {
  const u = i + s.x,
    w = j + s.y;
  if (!inner) {
    // außen: schwere Falten, und Nähte, denn die Nacht ist aus mehreren Nächten gestückelt
    const f = Math.sin(w * 2.6 + 0.35 * u) + 0.4 * Math.sin(u * 1.3 + w);
    s.l += f > 0.75 ? 0.16 : f < -0.7 ? -0.2 : -0.03;
    const seam = Math.abs(w - 5 - 0.35 * Math.sin(u * 1.1)) < 0.13 || Math.abs(w - 13.4 + 0.3 * Math.sin(u * 0.9)) < 0.13;
    if (seam) return Math.floor(u * 2.6) % 2 ? NIGHT[5] : NIGHT[0];
    return;
  }
  // innen: die Milchstraße zieht quer hindurch, und die Sterne stehen, wo sie immer stehen
  const m = Math.abs(u - 0.32 * w - 0.8);
  s.ramp = SKY;
  s.l = 0.34 + (m < 1.2 ? 0.26 : m < 2 ? 0.12 : 0) + 0.1 * Math.sin(w * 2.2 + u * 0.4) + 0.12 * (s.l - 0.5);
  for (const [n, z] of [[0, 1], [1, 7]]) {
    const h = noise(i * 3 + z, j * 7 + n);
    if (h < 0.55 + 0.12 * n) continue;
    const dx = Math.abs(s.x - 0.15 - 0.7 * noise(i + z, j + 3)) * 5,
      dy = Math.abs(s.y - 0.15 - 0.7 * noise(i + 5, j + z)) * 5;
    const glint = 0.5 + 0.5 * Math.sin(tick * TAU + h * 40);
    if (dx < 0.62 && dy < 0.62) return h > 0.62 || glint > 0.35 ? STAR : STAR2;
    if (h > 0.84 && glint > 0.3 && ((dx < 1.7 && dy < 0.5) || (dy < 1.7 && dx < 0.5))) return STAR2;
  }
}

/** Der Mantel: gr[1] = wie weit er sich bauscht, gr[0] = wie er sich um ihn wickelt */
function mantle(p: Puppet, q: Pose, B: Bones, S: Body, level = -99): void {
  const { C, waist, arms } = B;
  const m = 18,
    n = 9;
  const off = outside(S, 1.2 * K);
  const bulge = 0.55 + 0.5 * q.gr[1];
  const nape = at(C, waist, v(0, 18.6, -5.4)),
    spine = at(C, waist, v(0, 12, -1));
  const lanes: V3[][] = [];
  for (let j = 0; j <= m; j++) {
    const t = 1 - (2 * j) / m,
      u = Math.abs(t),
      A = arms[t >= 0 ? 0 : 1];
    // die Kragenlinie: vom Nacken über die Schulter, den Oberarm und den Unterarm bis zum Handgelenk
    const peak = add(A.sh, turn(C, v(0, 3, -1.2)));
    const back = turn(C, v(0, 1.2, -1.8));
    let a: V3;
    if (u < 0.34) a = add(mix(nape, peak, u / 0.34), turn(C, v(0, -1.6 * Math.sin((u / 0.34) * Math.PI), 0)));
    else if (u < 0.68) a = mix(peak, add(A.e, back), (u - 0.34) / 0.34);
    else a = mix(add(A.e, back), add(mix(A.e, A.hand, 0.94), mul(back, 0.7)), (u - 0.68) / 0.32);
    const o = sub(a, spine);
    const flat = norm([o[0], 0, o[2]]);
    const swirl = (q.gr[0] * Math.PI) / 180;
    const out: V3 = [flat[0] * Math.cos(swirl) + flat[2] * Math.sin(swirl), 0, flat[2] * Math.cos(swirl) - flat[0] * Math.sin(swirl)];
    const own = 0.85 + 0.3 * noise(j, 4),
      l = Math.min(6.2 * own, Math.max(2.2, (a[1] / K + 3) / n)) * K;
    // hinten liegt er erst dem Rücken auf, ehe er fällt: gebückt, wie er geht, hinge er ihm sonst vor den Rippen
    const lie = Math.max(0, Math.min(1, (0.66 - u) / 0.3));
    const P = [a];
    let way = 0;
    for (let i = 0; i < n; i++) {
      const s = Math.sin(q.wave * TAU - i * 0.95 + j * 0.9),
        c = Math.sin(q.wave * TAU - i * 1.35 + j * 1.5 + 1);
      const bed = lie * Math.max(0, Math.min(1, (17 * K - way) / (4 * K)));
      const hang = add(add([0, -1, 0] as V3, mul(q.wind, (0.5 + 0.5 * (1 - u)) * (1 + 0.05 * i))), add(mul(out, 0.1 + 0.3 * q.gr[1] + 0.16 * bulge * s), mul([out[2], 0, -out[0]], 0.24 * bulge * c)));
      const d = norm(mix(norm(hang), norm(add(mul(C[1], -1), mul(C[2], -0.3 + 0.3 * q.wind[2]))), bed));
      a = off(add(a, mul(a[1] < 1.6 ? [d[0], Math.max(d[1], -0.1), d[2]] : d, l)));
      way += l;
      P.push(a);
    }
    lanes.push(P);
  }
  drape(p, lanes, q, q.worn > 0, 1, level);
}

/** Bahnen zu Mantel verwebt: unten franst er aus. torn: die Motten der Nacht waren daran */
function drape(p: Puppet, lanes: V3[][], q: Pose, torn: boolean, flip = 1, level = -99): void {
  // die Mondsichel: sie wird im Raum gemessen und nicht im Gewebe, sonst verzöge sie jede Falte
  const moon = lanes.length > 9 ? mix(lanes[4][3], lanes[5][4], 0.5) : null;
  const across = moon ? norm(add(sub(lanes[5][4], lanes[4][4]), mul(norm(sub(lanes[4][3], lanes[4][4])), 1.4))) : null;
  const dark = moon ? add(moon, mul(across!, 2.9 * K)) : null;
  const m = lanes.length - 1;
  for (let j = 0; j < m; j++) {
    const A = lanes[j],
      Z = lanes[j + 1],
      n = Math.min(A.length, Z.length) - 1;
    for (let i = 0; i < n; i++) {
      const frayed = n - i <= 2,
        holed = torn && i > 1 && noise(i * 3 + 1, j * 5 + 2) > 0.7;
      // (unter dieser Höhe löst er sich auf)
      const y0 = A[i][1],
        y1 = A[i + 1][1];
      if (Math.max(y0, y1) < level) continue;
      const thin = Math.min(y0, y1) < level + 16;
      p.cloth(A[i], A[i + 1], Z[i], Z[i + 1], NIGHT, {
        group: 80,
        clip:
          frayed || holed || thin
            ? (u, w) => {
                if (thin && (y0 + (y1 - y0) * u - level) / 16 < noise(Math.floor(u * 5) + i * 7, Math.floor(w * 5) + j * 7)) return false;
                if (holed && Math.hypot(u - 0.5, w - 0.5) < 0.34 + 0.2 * noise(i, j)) return false;
                if (!frayed) return true;
                const x = (i + u - (n - 2)) / 2,
                  c = 0.5 + 0.3 * (noise(j * 3, 4) - 0.5);
                return Math.abs(w - c) < 0.62 * (1 - x * (0.7 + 0.5 * noise(j * 5, 11))) + 0.05;
              }
            : undefined,
        tex: (s): Col | void => {
          const inner = s.z * flip < 0;
          if (moon && inner && j > 1 && j < 9 && i < 8) {
            const o = mix(mix(A[i], A[i + 1], s.x), mix(Z[i], Z[i + 1], s.x), s.y);
            if (len(sub(o, moon)) < 5.6 * K) return len(sub(o, dark!)) > 5 * K ? MOON : void ((s.ramp = SKY), (s.l = 0.3));
          }
          return skies(s, i, j, inner, q.wave);
        },
      });
    }
  }
}

// ---------------------------------------------------------------- Der Kopf

/** Die Schlafmütze: Bund, Beutel, und der Zipfel hängt, wohin es ihn zieht (lp) */
function cap(p: Puppet, M: M3, o: V3, q: Pose, off: (o: V3) => V3): void {
  const w = (x: number, y: number, z: number): V3 => at(M, o, v(x, y, z));
  const bands = (k: number) => (s: Spot): void => {
    const y = k + s.t * 3.6;
    if (Math.floor(y / 1.8) % 2) s.ramp = STRIPE;
    s.l += Math.sin(Math.atan2(s.nx, s.nz) * 5 + y) > 0.6 ? -0.12 : 0.05;
  };
  p.ball(times(M, rot(0, -24, 0)), w(0, 7.3, -0.9), [0, 0, 0], v(5.5, 1.7, 5.5), WOOL, { group: 70, tex: (s) => void (s.l += Math.floor(Math.atan2(s.x, s.z) * 6 + 40) % 2 ? 0.08 : -0.1) });
  p.ball(M, w(0, 7.6, -1.2), [0, 0, 0], v(4.9, 4.2, 4.7), WOOL, { group: 71, clip: (_x, y, z) => y > (-0.2 + 0.1 * z / K) * K, tex: (s) => bands(s.y / K)(s) });
  let a = w(0, 10.4, -1.8),
    d = norm(add(M[1], mul(M[2], -0.7)));
  const n = 7;
  for (let i = 0; i < n; i++) {
    const s = Math.sin(q.wave * TAU - i * 0.8);
    d = norm(add(mul(d, 0.9 - 0.06 * i), add(mul(q.lp, 0.5 + 0.06 * i), [0.12 * s, 0, 0.1 * Math.cos(q.wave * TAU - i * 0.8)] as V3)));
    const e = off(add(a, mul(d, 3.4 * K)));
    p.limb(a, e, (3.7 - 0.42 * i) * K, (3.3 - 0.42 * i) * K, M[2], WOOL, { group: 71, tex: bands(4 + i * 3.6) });
    a = e;
  }
  // die Quaste
  p.ball(M, a, [0, 0, 0], v(1.7, 1.7, 1.7), BRASS, { group: 73 });
  for (const x of [-0.7, 0, 0.7]) p.limb(a, off(add(a, add(mul(norm(add(q.lp, [0, -0.5, 0] as V3)), 3.6 * K), mul(M[0], x * K)))), 0.6 * K, 0.35 * K, M[2], BRASS, { group: 74, tex: (s) => void (s.l -= 0.05 + 0.2 * Math.abs(x)) });
}

/** Das Grinsen: zwei Reihen Zähne auf einem Bogen, die Winkel gehen bis zu den Ohren hinauf */
function teeth(p: Puppet, M: M3, o: V3, upper: boolean, lit: boolean): void {
  const n = upper ? 8 : 7;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * 2.7,
      s = Math.sin(a),
      c = Math.cos(a);
    const y = 2.5 * s * s * s * s,
      l = (upper ? 1.9 : 1.6) * (0.8 + 0.45 * noise(i, upper ? 2 : 5)) * (1 - 0.35 * s * s);
    const r = v(4.6 * s, y, 4.4 * c),
      e = v(4.3 * s, y + (upper ? -l : l), 4.2 * c);
    p.limb(at(M, o, r), at(M, o, e), 0.62 * K, 0.24 * K, M[2], CLAW, { group: 56 + (i & 1), tex: (t) => (lit ? (i & 1 ? TOOTH2 : TOOTH) : void (t.l += i & 1 ? 0 : 0.14)) });
  }
}

function head(p: Puppet, N: M3, neck: V3, q: Pose, S: Body): V3 {
  const lit = q.off === 0,
    bare = q.worn > 0 || !!(q.stowed & NO_CAP);
  const open = q.slide,
    hot = lit ? q.fire : 0;
  const o = at(N, neck, v(0, -1, 3.2));
  const w = (x: number, y: number, z: number): V3 => at(N, o, v(x, y, z));
  p.limb(add(neck, turn(N, v(0, -3, -1))), w(0, 3, -1), 2.4 * K, 2.4 * K, N[2], HIDE, { group: 50, tex: (s) => void (s.l -= 0.2 + (Math.sin(Math.atan2(s.nx, s.nz) * 7) > 0.4 ? 0.12 : 0)) });
  // Schädel: kahl, zu groß, keine Nase, nur zwei Schlitze
  p.ball(N, o, v(0, 5.4, 0), v(5, 4.8, 5), HIDE, {
    group: 51,
    tex: (s): Col | void => {
      const x = s.x / K,
        y = s.y / K;
      if (s.z > 1.2 * K) {
        const d = Math.hypot((Math.abs(x) - 2.05) / 1.35, (y + 0.7 - 0.22 * Math.abs(x)) / 1.15);
        if (d < 1) {
          if (!lit) return PIT;
          const c = Math.hypot(Math.abs(x) - 2, y + 0.5);
          return c < (hot >= 2 ? 0.75 : 0.5) ? EYE2 : c < (hot >= 1 ? 1.2 : 0.85) ? EYE1 : hot >= 2 ? EYE0 : PIT;
        }
        if (d < 1.4) s.l -= 0.22;
        if (y < -2 && y > -3.2 && Math.abs(Math.abs(x) - 0.6) < 0.32) return PIT;
        // Falten zwischen den Augen: er freut sich
        if (y > 0.2 && y < 2.2 && Math.abs(x) < 2.6 && Math.sin(y * 4.2 + Math.abs(x) * 0.8) > 0.6) s.l -= 0.16;
      }
      if (bare && y > 0.4) {
        // unter der Mütze sind noch mehr Augen, und keines davon schläft
        for (let i = 0; i < 9; i++) {
          const a = i * 2.399 + 0.4,
            h = 1.4 + 3 * noise(i, 3),
            r = Math.sqrt(Math.max(0, 1 - (h / 4.8) ** 2)) * 5;
          const e = Math.hypot(x - Math.sin(a) * r, y - h, s.z / K - Math.cos(a) * r);
          if (e < 0.55) return lit ? (noise(i, Math.floor(q.wave * 8)) > 0.12 ? EYE2 : EYE0) : PIT;
          if (e < 1.05) return lit ? EYE1 : PIT;
          if (e < 1.5) s.l -= 0.25;
        }
        if (Math.sin(Math.atan2(x, s.z) * 5 + y * 2) > 0.86) s.l -= 0.14;
      }
    },
  });
  // Brauen, Wangenknochen, Ohren
  for (const s of [1, -1]) {
    p.limb(w(s * 0.7, 5.6, 4.9), w(s * 3.9, 6.5, 3.4), 0.75 * K, 0.6 * K, N[2], HIDE, { group: 51, tex: (t) => void (t.l += 0.04) });
    p.ball(N, w(s * 3.5, 3.4, 2.4), [0, 0, 0], v(1.5, 1.3, 1.7), HIDE, { group: 51, tex: (t) => void (t.l += 0.08) });
    const tip = w(s * 9, 6.6, -4.4);
    p.limb(w(s * 4.4, 4.4, -0.6), w(s * 6.8, 5.8, -2.2), 1.5 * K, 1.2 * K, N[2], HIDE, { group: 52, tex: (t) => void (t.nz > 0.3 ? (t.l -= 0.22) : 0) });
    p.limb(w(s * 6.8, 5.8, -2.2), tip, 1.2 * K, 0.35 * K, N[2], HIDE, { group: 52 });
  }
  // Oberkiefer, Schlund, Unterkiefer (er hängt an den Ohren)
  const J = times(N, rot(0, 42 * open, 0)),
    hinge = w(0, 2.6, -1.6);
  p.ball(N, w(0, 3.1, 0.4), [0, 0, 0], v(4.8, 1.7, 4.4), HIDE, { group: 51 });
  const h = 1.3 + 2.7 * open;
  p.ball(times(N, rot(0, 21 * open, 0)), w(0, 1.2 - 1.9 * open, 0.3), [0, 0, 0], v(4.1, h, 3.7), DREAMS, {
    group: 53,
    tex: (s): Col => {
      const r = Math.hypot(s.x / K / 3.4, s.y / K / h);
      return hot >= 2 ? (r < 0.34 ? EYE1 : r < 0.62 ? MAW2 : MAW1) : hot >= 1 ? (r < 0.4 ? MAW2 : r < 0.7 ? MAW1 : PIT) : r < 0.5 && lit && open > 0.2 ? MAW1 : PIT;
    },
  });
  const jo = at(J, hinge, v(0, -4.6, 1.8));
  p.ball(J, jo, [0, 0, 0], v(4.6, 1.8, 4.4), HIDE, { group: 54, tex: (s) => void (s.l += Math.sin(s.x * 2.2) > 0.7 ? 0.1 : 0.24) });
  // (das Kinn läuft spitz zu, die Mundwinkel ziehen sich hoch)
  p.limb(at(J, jo, v(0, -0.6, 3)), at(J, jo, v(0, -2.6, 3.9)), 1.5 * K, 0.6 * K, N[2], HIDE, { group: 54, tex: (s) => void (s.l += 0.24) });
  teeth(p, N, w(0, 2.3, 0.5), true, lit);
  teeth(p, J, at(J, jo, v(0, 1.1, 0.2)), false, lit);
  if (!bare) cap(p, N, o, q, outside(S, 1.4 * K));
  return w(0, 5, 5.2);
}

// ---------------------------------------------------------------- Der Leib

/** Eine Hand wie eine Garbe Messer. curl: 0 = gestreckt, 1 = Kralle */
function hand(p: Puppet, A: Arm, curl: number): void {
  const M = A.M,
    w = (x: number, y: number, z: number): V3 => at(M, A.hand, v(x, y, z));
  p.ball(M, A.hand, v(0, 0.8, 0), v(1.8, 2, 1), HIDE, { group: 40 });
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.05,
      l = [5.4, 6.8, 6.6, 5.2][i];
    const a = w(x * 0.9, 2, 0),
      b = low(w(x * 1.7, 2 + l * (0.52 - 0.1 * curl), 0.4 + curl * 1.6), 0.8),
      c = low(w(x * 2, 2 + l * (1.05 - 0.42 * curl), curl * 4.6), 0.4);
    p.limb(a, b, 0.75 * K, 0.6 * K, M[2], HIDE, { group: 41 + (i & 1), tex: (s) => void (s.l += 0.08) });
    p.limb(b, c, 0.62 * K, 0.22 * K, M[2], CLAW, { group: 43 + (i & 1), tex: (s) => void (s.l += s.t > 0.4 ? 0.16 : -0.14) });
  }
  const t = w(A.s * -2.6, 2.6, 0.9);
  p.limb(w(A.s * -1.3, 0.6, 0.3), t, 0.75 * K, 0.6 * K, M[2], HIDE, { group: 41 });
  p.limb(t, low(w(A.s * -3.2, 5.2, 1.6 + 1.4 * curl), 0.4), 0.6 * K, 0.22 * K, M[2], CLAW, { group: 43 });
}

/** Der Wecker: weißes Blatt, zwei Glocken, der Hammer dazwischen. Er steht auf drei. ring: er klingelt */
function clock(p: Puppet, M: M3, o: V3, lit: boolean, ring = 0): void {
  const J = times(M, rot(0, 0, ring * 14)),
    w = (x: number, y: number, z: number): V3 => at(J, o, v(x, y, z));
  p.tube(J, o, [0, 0, 0], 3.5 * K, 1.3 * K, BRASS, {
    group: 60,
    tex: (s): Col | void => {
      const r = Math.hypot(s.x, s.y) / K;
      if (s.nz < 0.6) return;
      if (r > 2.85) return void (s.l += 0.14);
      const x = s.x / K,
        y = s.y / K;
      // (von vorn gesehen: der kleine Zeiger auf der Drei, der große auf der Zwölf)
      if ((Math.abs(x) < 0.42 && y > -0.3 && y < 2.2) || (Math.abs(y) < 0.42 && x < 0.3 && x > -1.7)) return PIT;
      if (r > 2.1 && (Math.abs(x) < 0.4 || Math.abs(y) < 0.4)) return BRASS[1];
      return lit ? FACE : WOOL[4];
    },
  });
  for (const s of [1, -1]) {
    p.ball(J, w(s * 2, 3.9, 0), [0, 0, 0], v(1.7, 1.3, 1.6), BRASS, { group: 61, tex: (t) => void (t.l += 0.1) });
    p.limb(w(s * 1.8, -2.8, 0), w(s * 2.6, -4.4, 0.2), 0.6 * K, 0.5 * K, M[2], BRASS, { group: 62 });
  }
  p.limb(w(0, 3.2, 0), w(ring * 0.9, 5, 0), 0.4 * K, 0.6 * K, M[2], CLAW, { group: 62 });
}

function foot(p: Puppet, T: M3, a: V3, g: number): void {
  p.ball(T, a, v(0, -0.6, 1.2), v(1.6, 1.5, 3), HIDE, { group: g + 2 });
  for (const x of [-1.1, 0, 1.1]) {
    const m = low(at(T, a, v(x * 1.3, -1.5, 5)), 0.8);
    p.limb(at(T, a, v(x, -1, 3)), m, 0.85 * K, 0.7 * K, T[1], HIDE, { group: g + 3, tex: (s) => void (s.l += 0.05) });
    p.limb(m, low(at(T, a, v(x * 1.5, -2.2, 7)), 0.4), 0.6 * K, 0.25 * K, T[1], CLAW, { group: g + 3 });
  }
}

/** Hängt den Leib an das Skelett in dieser Haltung. */
function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = DREAMS;
  p.sparks = [emi('#b890ff'), emi('#7444c8')];
  if (q.solo === 1) return lost(p, q);
  const B = bones(q, BUILD);
  const { H, hip, C, waist, N, neck } = B;
  if (q.solo === 2) return burst(p, q, B);
  const alive = q.off === 0;
  // ================================================================ Beine: dürr, die Knie dicker als die Schenkel
  for (const { left, j, k, a, T, front } of B.legs) {
    const g = left ? 10 : 15;
    p.limb(j, k, 2.3 * K, 1.5 * K, front, HIDE, { group: g, tex: (s) => void (s.l -= 0.06 + (Math.sin(s.t * 9 + Math.atan2(s.nx, s.nz) * 2) > 0.7 ? 0.14 : 0)) });
    p.ball(T, k, [0, 0, 0], v(1.9, 1.9, 1.9), HIDE, { group: g, tex: (s) => void (s.l += 0.04) });
    p.limb(k, a, 1.5 * K, 1 * K, front, HIDE, { group: g + 1, tex: (s) => void (s.nz > 0.7 ? (s.l += 0.1) : (s.l -= 0.06)) });
    foot(p, T, a, g);
  }
  // ================================================================ Rumpf: Becken, Rückgrat, Rippen; der Bauch ist nur ein Strang
  p.ball(H, hip, v(0, 0, 0), v(4.4, 2.9, 3.2), HIDE, { group: 2, tex: (s) => void (Math.abs(Math.abs(s.x) - 2.6 * K) < 0.5 * K && s.z > 0 ? (s.l += 0.14) : (s.l -= 0.05)) });
  p.limb(at(H, hip, v(0, 1, -0.6)), at(C, waist, v(0, 6, -1)), 2.5 * K, 2.8 * K, C[2], HIDE, { group: 2, tex: (s) => void (s.l -= 0.12 + (Math.sin(s.y * 1.5) > 0.4 ? 0.12 : 0)) });
  p.ball(C, waist, v(0, 11.4, -0.4), v(6, 6.6, 4.6), HIDE, {
    group: 3,
    tex: (s): Col | void => {
      const x = Math.abs(s.x / K),
        y = s.y / K;
      if (s.z > 0) {
        if (x < 0.7 && y > -3) return void (s.l += 0.12);
        // Rippen: jede ein heller Bogen, dazwischen ein Loch
        const r = Math.sin((y + 0.22 * x) * 2.5);
        s.l += r > 0.25 ? 0.13 : r < -0.4 ? -0.3 : -0.06;
        if (y < -3.4 && x < 3) s.l -= 0.3;
      } else {
        const r = Math.sin((y - 0.14 * x) * 2.4);
        s.l += r > 0.3 ? 0.08 : -0.12;
      }
    },
  });
  for (let i = 0; i < 6; i++) p.ball(C, waist, v(0, 4 + i * 2.6, -4.2 - 0.9 * Math.sin((i / 5) * Math.PI)), v(0.9, 0.9, 1.1), HIDE, { group: 4, tex: (s) => void (s.l += 0.12) });
  p.limb(at(C, waist, v(-8, 17.6, 0.6)), at(C, waist, v(8, 17.6, 0.6)), 1.5 * K, 1.5 * K, C[2], HIDE, { group: 3 });

  const S: Body = [];
  for (const l of B.legs) S.push([l.j, l.k, 2.2 * K], [l.k, l.a, 1.8 * K]);
  S.push([hip, waist, 3.6 * K], [waist, at(C, waist, v(0, 13, -0.6)), 5.2 * K]);
  // ================================================================ Arme: sie reichen bis zum Boden, die Schultern stehen höher als der Kopf
  for (const A of B.arms) {
    const g = A.left ? 20 : 30;
    p.ball(C, A.sh, [0, 0, 0], v(2.5, 2.5, 2.4), HIDE, { group: g });
    p.limb(A.sh, A.e, 1.8 * K, 1.3 * K, C[2], HIDE, { group: g, tex: (s) => void (s.l -= Math.sin(s.t * 12 + Math.atan2(s.nx, s.nz) * 2) > 0.6 ? 0.14 : 0) });
    p.ball(A.M, A.e, [0, 0, 0], v(1.6, 1.6, 1.6), HIDE, { group: g });
    p.limb(A.e, A.hand, 1.4 * K, 1 * K, C[2], HIDE, { group: g + 1, tex: (s) => void (s.l -= Math.sin(s.t * 15 + Math.atan2(s.nx, s.nz)) > 0.7 ? 0.12 : -0.03) });
    hand(p, A, q.gr[2]);
  }
  const SH: Body = [...S, [B.arms[0].sh, B.arms[1].sh, 2.4 * K]];
  // (der Kopf ist in seinem eigenen Maß gezeichnet und wird vergrößert angehängt)
  const h = new Puppet();
  const grow = (o: V3): V3 => add(neck, mul(sub(o, neck), HK));
  const eyes = head(h, N, neck, q, SH.map(([a, b, r]) => [add(neck, mul(sub(a, neck), 1 / HK)), add(neck, mul(sub(b, neck), 1 / HK)), r / HK]));
  p.adopt(h, (o) => ({ at: low(grow(o), 0.5), k: HK }));
  p.muzzle = grow(eyes);
  const fading = q.solo === 3 ? (-8 + 17 * (q.shells - 1.6)) * K : -99;
  if (!(q.stowed & NO_CLOAK)) mantle(p, q, B, S, fading);
  // ================================================================ Der Wecker baumelt ihm vor den Rippen
  if (!(q.stowed & NO_CLOCK)) {
    const top = at(C, waist, v(0, 16.4, 4.4));
    const swing = q.lr[0] + 0.16 * Math.sin(q.wave * TAU);
    let o = add(top, mul(norm(add([0, -1, 0] as V3, add(mul(C[0], swing), mul(q.wind, 0.3)))), 10.5 * K));
    for (const [a, b, r] of [...S]) {
      const d = sub(b, a),
        t = Math.max(0, Math.min(1, dot(sub(o, a), d) / (dot(d, d) || 1)));
      const c = mix(a, b, t),
        e = sub(o, c);
      if (len(e) < r + 1.8 * K) o = add(c, mul(norm(add(e, mul(C[2], 1.5 * K))), r + 1.8 * K));
    }
    const held = q.lr[1];
    if (held) o = mix(o, add(B.arms[0].hand, add(turn(B.arms[0].M, v(0, 4, 1)), v(0, 1, 0))), held);
    const M = times(rot((Math.atan2(C[2][0], C[2][2]) * 180) / Math.PI, 0, 0), rot(0, -8, swing * 40));
    clock(p, M, o, alive, q.lr[2]);
    for (const s of [1, -1]) p.limb(at(C, waist, v(s * 4, 18.4, 1.6)), at(M, o, v(s * 0.6, 4.6, 0)), 0.42 * K, 0.42 * K, C[2], BRASS, { group: 63, tex: (t) => void (t.l -= Math.floor(t.t * 9) % 2 ? 0.3 : 0) });
  }
  if (q.trail) {
    // der Schweif der Krallen
    const claws: V3[] = [];
    const arm = q.gp[0] > 0 ? 0 : 1;
    let wide: V3 = [0, 0, 0];
    for (let i = 0; i <= 10; i++) {
      const o = bones(between(q.trail, q, i / 10), BUILD).arms[arm];
      claws.push(at(o.M, o.hand, v(0, 6, 1)));
      wide = mul(o.M[0], 3.6 * K);
    }
    for (const c of claws) p.smear.push([add(c, wide), add(c, mul(wide, -1))]);
    p.smearCols = [DREAMS[2], DREAMS[4], emi('#a87cff'), emi('#e8dcff')];
  }
  if (q.solo > 2) ends(p, q, B, S, fading);
  if (q.hurt) p.wounds.push({ at: at(C, waist, v(1.4, 11, 4.2)), r: q.hurt * K });
  if (q.spray) spray(p, C, at(C, waist, v(1.4, 11, 4.2)), q.spray);
  return p;
}

// ---------------------------------------------------------------- Wie er vergeht

/**
 * Der Mantel ohne ihn: ein Stück Himmel, das am Boden liegt – oder über dem, was darunter liegt (over). c = Mitte, yaw = wie es liegt,
 * w, l = halbe Breite und Länge, k = so weit ist es ausgebreitet. dark: die schwarze Seite liegt oben. round: ein Loch, kein Tuch.
 */
function spread(p: Puppet, c: V3, yaw: number, w: number, l: number, q: Pose, o: { over?: Body; k?: number; dark?: boolean; bumps?: number; round?: boolean } = {}): void {
  const M = rot(yaw, 0, 0),
    m = 16,
    n = 9,
    k = o.k ?? 1;
  const lanes: V3[][] = [];
  for (let j = 0; j <= m; j++) {
    const P: V3[] = [];
    for (let i = 0; i <= n; i++) {
      let x = (j / m) * 2 - 1,
        z = (i / n) * 2 * k - 1;
      // (die Ecken fallen nach innen: ein liegender Mantel ist kein Teppich)
      const e = o.round ? 0.5 : 0.36 + 0.1 * Math.sin(j * 2.3);
      [x, z] = [x * Math.sqrt(1 - z * z * e), z * Math.sqrt(1 - x * x * e)];
      const g = at(M, c, [x * w * (0.9 + (o.round ? 0.08 : 0.24) * noise(i, 3)), 0, z * l * (0.9 + (o.round ? 0.08 : 0.24) * noise(j * 3, 8))]);
      let y = 0.6 + (o.bumps ?? 0.5) * (0.5 + 0.5 * Math.sin(j * 1.9 + i * 0.8)) * (1 - x * x * 0.6);
      // (er liegt darauf wie eine Decke: so hoch, wie das Höchste darunter)
      for (const [a, b, r0] of o.over ?? []) {
        const r = r0 + 0.9 * K,
          d = sub(b, a),
          h = d[0] * d[0] + d[2] * d[2] || 1;
        const u = Math.max(0, Math.min(1, ((g[0] - a[0]) * d[0] + (g[2] - a[2]) * d[2]) / h)),
          e = Math.hypot(g[0] - a[0] - d[0] * u, g[2] - a[2] - d[2] * u);
        if (e < r) y = Math.max(y, a[1] + d[1] * u + Math.sqrt(r * r - e * e));
        else if (e < 1.7 * r) y = Math.max(y, (a[1] + d[1] * u) * (1 - (e - r) / (0.7 * r)));
      }
      P.push([g[0], y, g[2]]);
    }
    lanes.push(P);
  }
  drape(p, lanes, q, q.worn > 0, o.dark ? 1 : -1);
}

/** Die Mütze fliegt davon, dreht sich und bleibt liegen: der Bund offen, der Zipfel lang */
function capOff(p: Puppet, from: V3, vel: V3, T: number, spin: number): void {
  const f = toss(from, vel, 2.4 * K, T);
  const M = rot(spin * 260 * f.k, 88 * f.k, 60 * Math.sin(f.k * Math.PI));
  const o = add(f.at, turn(M, v(0, -7.6, 0)));
  cap(p, M, o, pose({ lp: f.k < 1 ? [0.5 * Math.sin(T), 0.7 - 1.3 * f.k, -0.6] : [0.7 * spin, -0.8, 0.2], wave: f.k < 1 ? T * 0.17 : 0.3 }), (e) => low(e, 1.3 * K));
}
/** Der Wecker fällt, hüpft einmal und steht wieder: kaputt geht so etwas nie. ring: er klingelt, bis die Feder abgelaufen ist */
function clockOff(p: Puppet, from: V3, vel: V3, T: number, ring: boolean): void {
  const f = toss(from, vel, 4.7 * K, T);
  const hop = f.k >= 1 ? 0 : Math.max(0, f.k - 0.8);
  const t = Math.floor(T);
  clock(p, rot(16 + 300 * (1 - f.k), -10 * f.k, 220 * (1 - f.k)), add(f.at, [0, hop * 4, 0]), true, ring ? (t & 1 ? 1 : -1) : 0);
}
/** Nur das Grinsen – und die Augen, solange sie noch glimmen (Summe: 1 = links, 2 = rechts) */
function grin(p: Puppet, M: M3, o: V3, open: number, eyes: number): void {
  const w = (x: number, y: number, z: number): V3 => at(M, o, mul(v(x, y, z), HK));
  const g = new Puppet();
  teeth(g, M, o, true, true);
  teeth(g, times(M, rot(0, 40 * open, 0)), at(M, o, v(0, -2.2 - 3.4 * open, -0.3)), false, true);
  p.adopt(g, (e) => ({ at: low(add(o, mul(sub(e, o), HK)), 0.4), k: HK * 1.1 }));
  for (const s of [1, -1]) if (eyes & (s > 0 ? 1 : 2)) p.ball(M, w(s * 2.05, 2.8, 4.6), [0, 0, 0], v(1.2, 0.95, 0.8), HIDE, { tex: (t): Col => (t.f > 0.72 ? EYE2 : EYE1) });
}

/** Was mit ihm geschieht, wenn er liegt – oder eben nicht liegt. shells = seit so vielen Bildern */
function ends(p: Puppet, q: Pose, B: Bones, S: Body, level: number): void {
  const T = q.shells,
    { hip, C, waist, N, neck } = B;
  const top = at(N, neck, v(0, 6 * HK, 3)),
    chest = at(C, waist, v(0, 8, 8));
  // (wer sie schon verloren hat, verliert sie nicht noch einmal)
  const capped = q.worn <= 0;
  if (q.solo === 3) {
    // im Ausholen: er löst sich von unten her auf wie ein Traum, wenn der Wecker klingelt. Übrig bleibt das Grinsen
    const k = (o: V3): number => Math.max(0, Math.min(1, (o[1] - level) / (9 * K) + 0.7 * (noise(Math.floor(o[0]), Math.floor(o[2])) - 0.5)));
    p.clear((o) => T > 7 || k(o) <= 0);
    p.warp((o) => ({ at: o, k: k(o) }));
    for (let i = 0; i < 34; i++) {
      const a = i * 2.399,
        y = level + (4 + 26 * noise(i, 2)) * K;
      if (T < 1.5 || y > top[1] + 14 || T > 8.5) continue;
      p.drops.push({ at: [hip[0] + Math.cos(a) * (4 + 16 * noise(i, 5)) * K, y, hip[2] + Math.sin(a) * 9 * K], size: i % 3 ? 1 : 2 });
    }
    if (T >= 5.5) {
      const mouth = at(N, neck, v(0, 1.3 * HK, 3.7 * HK));
      const f = toss(mouth, [0.4, 0.4, 0.5], 1.2, Math.max(0, T - 9.2));
      const M = T < 9.2 ? times(rot(0, -6, 5 * Math.sin(T * 1.7)), rot(0, 0, 0)) : rot(20 * f.k, -34 * Math.sin(f.k * 3), 8 * (1 - f.k));
      grin(p, M, f.at, T < 9.2 ? 0.55 - 0.1 * (T - 5.5) : f.k >= 1 ? 0.06 : 0.5, T < 7.5 ? 3 : T < 8.7 ? 1 : 0);
    }
    if (capped && T >= 2.5) capOff(p, add(top, v(0, 5, -3)), [-2.6, 1.2, 1], T - 2.5, 1);
    if (T >= 2.5) clockOff(p, chest, [2.2, 0.6, 1.4], T - 2.5, T < 12);
  }
  if (q.solo === 4) {
    // herumgewirbelt: der Mantel dreht sich noch, da ist schon keiner mehr darin, und dann sackt er zusammen
    const u = Math.max(0, Math.min(1, (T - 3.6) / 4)),
      m = 1 - 0.93 * u * u * (3 - 2 * u);
    p.warp((o) => {
      const r = 1 + 0.5 * (1 - m) * (0.4 + noise(Math.floor(o[0] * 0.4), Math.floor(o[2] * 0.4)));
      return { at: [hip[0] + (o[0] - hip[0]) * r, Math.max(0.6, o[1] * m + 2.4 * (1 - m) * noise(Math.floor(o[0] * 0.25), Math.floor(o[2] * 0.25))), hip[2] + (o[2] - hip[2]) * r], k: Math.max(0, 1 - 1.5 * u) };
    });
    if (capped && T >= 3) capOff(p, [hip[0], 62 * K, hip[2]], [0.5, 2.6, 0.6], T - 3, -1);
    if (T >= 4) clockOff(p, [hip[0] + 4, 34 * K, hip[2] + 6], [2.4, 1.6, 1.4], T - 4, T < 10);
  }
  if (q.solo === 5) {
    // im Schleichen: er tritt sich auf den Saum und fällt in seinen eigenen Mantel hinein. Der ist nämlich tief
    const u = Math.max(0, Math.min(1, (T - 2) / 7.5)),
      sink = 86 * K * u * u,
      R = 19 * K * Math.min(1, Math.max(0, T - 0.6) / 2);
    const mid: V3 = [0, 0, 4 * K];
    p.clear((o) => o[1] < sink);
    p.warp((o) => {
      const y = o[1] - sink,
        in_ = Math.max(0, Math.min(1, (6 * K - y) / (12 * K))) * (T > 2 ? 1 : 0);
      const d = Math.hypot(o[0] - mid[0], (o[2] - mid[2]) * 1.25),
        c = in_ * Math.max(0, 1 - (0.72 * R) / (d || 1));
      return { at: [o[0] + (mid[0] - o[0]) * c, Math.max(0.4, y), o[2] + (mid[2] - o[2]) * c], k: y < 0 ? 0 : 1 };
    });
    if (R > 1) spread(p, mid, 0, R * 1.25, R * 1.1, q, { bumps: 0.4, round: true });
    // zuletzt kommen noch einmal zwei Hände hoch und halten sich am Rand. Erst lässt die eine los, dann die andere
    for (const s of [1, -1]) {
      const u = Math.min(1, (T - 8.6) / 1.6) - 0.6 * Math.max(0, T - (s > 0 ? 14.4 : 12.6));
      if (T < 9 || u <= 0) continue;
      const g: V3 = [s * 10 * K, (0.6 + 7 * u) * K, (6 + 8 * u) * K];
      const A: Arm = { s: s as 1 | -1, left: s > 0, sh: g, e: g, hand: g, M: times(rot(-s * 12, 30 + 62 * u, 0), rot(0, 0, 0)) };
      p.limb([s * 9 * K, 0.6, 3 * K], g, 1.3 * K, 1.1 * K, [0, 0, 1], HIDE, { group: 150 });
      hand(p, A, 0.7);
    }
    if (capped && T >= 5) capOff(p, [4, 60 * K, 6], [3.2, 3, 1.2], T - 5, 1);
  }
  if (q.solo === 6 && T > 6.8) spread(p, [hip[0] + 6 * K, 0, hip[2] + 4 * K], 90, 19 * K, 26 * K, q, { over: [...S, ...B.arms.map((A): [V3, V3, number] => [A.e, A.hand, 1.4 * K])], k: Math.min(1, (T - 6.6) / 4.4) });
  if (q.solo === 6 && T > 4) clockOff(p, add(chest, v(0, 0, 0)), [3.4, 1.4, 3], T - 4, false);
  if (q.solo === 7) {
    // rücklings auf den Mantel: er liegt darauf wie ein Kind, das die Sterne zählt
    if (T > 3.5) spread(p, [hip[0], 0, hip[2] - 16 * K], 0, 27 * K * Math.min(1, (T - 2) / 4), 29 * K * Math.min(1, (T - 2) / 4), q, { bumps: 0.4 });
    if (capped && T > 5) capOff(p, add(top, v(0, 0, -4)), [1.4, 1.6, -0.6], T - 5, 1);
  }
}

/** Die Mütze allein */
function lost(p: Puppet, q: Pose): Puppet {
  capOff(p, v(0, 62, 6), [2.2, 7, -0.6], q.shells * 1.25, 1);
  p.muzzle = v(0, 40, 0);
  return p;
}

/** Gesprengt: Glieder, Mantelfetzen, der Wecker samt Federn – und der Kopf grinst noch */
function burst(p: Puppet, q: Pose, B: Bones): Puppet {
  const T = q.shells * 1.12;
  for (let i = 0; i < 13; i++) {
    const a = i * 2.399,
      s = (3.4 + 3.4 * noise(i, 5)) * K,
      far = (9 + 14 * noise(i, 1)) * K;
    const f = toss(v(Math.cos(a) * 5, 16 + 38 * noise(i, 2), Math.sin(a) * 4), [0, 3 + 4.6 * noise(i, 3), 0], 0.8, T * (0.82 + 0.2 * noise(i, 4))),
      d = far * (1 - Math.exp(-0.42 * T));
    const c: V3 = [f.at[0] + Math.cos(a) * d, f.at[1], f.at[2] + Math.sin(a) * d * 0.8];
    const M = rot(i * 70 + 60 * T * (1 - f.k), 70 * Math.sin(T * 0.9 + i) * (1 - f.k), 60 * Math.cos(T + i) * (1 - f.k));
    const g = (x: number, z: number): V3 => low(add(c, turn(M, [x * s, 0.5 * Math.sin(T + x + i) * (1 - f.k), z * s])), 0.7);
    drape(p, [-1, -0.3, 0.4, 1].map((x) => [g(x, -1 + 0.3 * noise(i, x + 2)), g(x * 1.05, -0.3), g(x * 0.95, 0.4), g(x, 1)]), pose({ wave: i * 0.3 }), false, i & 1 ? 1 : -1);
  }
  const bone = (from: V3, vel: V3, l: number, r0: number, r1: number, seed: number, end: (M: M3, o: V3) => void): void => {
    const f = toss(from, vel, r0 * K, T);
    const M = rot(seed * 80 + 200 * f.k, 90 - 300 * (1 - f.k), 0),
      a = f.at,
      b = low(at(M, a, v(0, l, 0)), r1 * K);
    p.limb(a, b, r0 * K, r1 * K, M[2], HIDE, { group: 200 + seed * 4, tex: (s) => (s.t < 0.12 ? void (s.ramp = DREAMS) : void (s.l -= Math.sin(s.t * 13) > 0.6 ? 0.12 : 0)) });
    end(M, b);
  };
  for (const A of B.arms) bone(A.sh, [A.s * 3.4, 6.4 + A.s, 1.5], 14, 1.7, 1.1, A.s > 0 ? 1 : 2, (M, b) => hand(p, { ...A, M, hand: low(b, 1.4) }, 0.9));
  for (const L of B.legs) bone(L.j, [L.s * 2.2, 5 - L.s, -0.6], 12, 2, 1.1, L.s > 0 ? 3 : 4, (M, b) => foot(p, times(M, rot(0, -70, 0)), low(b, 1.8), 240 + (L.s > 0 ? 0 : 6)));
  {
    // der Brustkorb rollt weg
    const f = toss(v(0, 38, 0), [-1.4, 4.4, -1.6], 4.4 * K, T);
    const M = rot(40 + 140 * f.k, 90 * f.k, 60 * f.k);
    p.ball(M, f.at, [0, 0, 0], v(5.4, 6, 4.4), HIDE, { group: 260, tex: (s): Col | void => (s.y < -4.4 * K ? DREAMS[2] : void (s.l += Math.sin((s.y / K) * 2.5 + Math.abs(s.x) * 0.3) > 0.2 ? 0.12 : -0.28)) });
  }
  {
    const f = toss(v(0, 56, 4), [1.2, 8.2, 1.8], 5.2 * K, T);
    const M = rot(-30 + 50 * f.k, -330 * (1 - f.k) - 14, 24 * f.k);
    const h = new Puppet(),
      o = at(M, f.at, v(0, -5, -2));
    head(h, M, o, pose({ worn: q.worn, stowed: NO_CAP, off: f.k < 1 ? 0 : 1, slide: f.k < 1 ? 0.7 : 0.25, fire: f.k < 1 ? 2 : 0 }), []);
    p.adopt(h, (e) => ({ at: low(add(f.at, mul(sub(e, f.at), HK)), 0.6), k: HK }));
  }
  if (!q.worn) capOff(p, v(-2, 66, 0), [-2.6, 7.4, 1.2], T, -1);
  clockOff(p, v(2, 40, 8), [-0.6, 7.6, 2.6], T, q.shells < 11);
  for (let i = 0; i < 5; i++) {
    // Zahnräder
    const f = toss(v(1, 40, 8), [Math.cos(i * 1.3) * 3.6, 5 + 3 * noise(i, 9), 1.4 + Math.sin(i * 1.3) * 2.4], 0.7 * K, T);
    p.tube(rot(90 * T * (1 - f.k), 90 * f.k, 60 * T * (1 - f.k)), f.at, [0, 0, 0], (1.1 + 0.6 * noise(i, 6)) * K, 0.4 * K, BRASS, { group: 280 + i, tex: (s): Col | void => (Math.hypot(s.x, s.y) < 0.6 ? PIT : void 0) });
  }
  if (T < 7) for (let i = 0; i < 34; i++) {
    const a = i * 2.399,
      r = (6 + 11 * T * (0.4 + noise(i, 3))) * 0.62;
    p.drops.push({ at: [Math.cos(a) * r, Math.max(1, 38 + Math.sin(i * 1.7) * r * 0.7 - 1.3 * T * T), Math.sin(a) * r * 0.7], size: noise(i, 9) > 0.3 + T * 0.08 ? 2 : 1 });
  }
  p.muzzle = v(0, 30, 0);
  return p;
}

// ---------------------------------------------------------------- Bewegungen

/** Er steht krumm, die Schultern höher als der Kopf, die Krallen fast am Boden. (lp = wohin es den Zipfel zieht; lr = der Wecker schwingt, liegt in der Linken, klingelt; gr = wie sich der Mantel wickelt, wie weit er steht, wie die Finger gekrümmt sind) */
const lurk = (...o: Part[]): Pose =>
  pose(
    {
      hip: [0, 25, -2],
      hr: [0, 14, 0],
      cr: [0, 26, 0],
      nr: [0, -34, 0],
      fl: [5, 4, 3],
      fr: [-5, 4, -2],
      tl: [22, 0, 0],
      tr: [-26, 0, 0],
      kl: [0.5, 0, 1],
      kr: [-0.5, 0, 1],
      al: 0,
      ar: 0,
      gm: 1,
      gp: [0, 0, 0],
      gr: [0, 0, 0.6],
      hl: [14, 15, 9],
      hd: [-14, 15, 9],
      el: [1, 0.1, -0.7],
      er: [-1, 0.1, -0.7],
      lp: [0.8, -0.9, -0.25],
      lr: [0, 0, 0],
      wind: [0, 0, -0.08],
      slide: 0.05,
    },
    ...o,
  );
/** Auf Zehenspitzen: die Ferse kommt nie zum Boden, das Knie geht hoch wie beim Storch */
const TIP = [
  [0, 14, 8, 44],
  [0.1, 10.5, 7.2, 36],
  [0.32, -2, 7.2, 38],
  [0.48, -11, 8.6, 58],
  [0.58, -14, 13, 78],
  [0.74, -3, 20, 64],
  [0.9, 12, 14.5, 34],
];
const steps = (keys: number[][], ph: number, wide: number): Part => {
  const [lz, ly, lp] = loop(keys, ph),
    [rz, ry, rp] = loop(keys, ph + 0.5);
  return { fl: [wide, ly, lz], fr: [-wide, ry, rz], tl: [10, lp, 0], tr: [-10, rp, 0] };
};
/** Er schleicht: der Mantel vorm Gesicht, nur die Augen sehen darüber hinweg */
const sneak = (ph: number): Pose => {
  const s = Math.sin(ph * TAU),
    c2 = Math.cos(ph * 2 * TAU + 0.6);
  return lurk(steps(TIP, ph, 3.4), {
    hip: [0.8 * s, 26 + 1.2 * c2, 0],
    hr: [6 * s, 12, 2 * s],
    cr: [-6 * s, 22, -2 * s],
    nr: [0, -28 + 2 * c2, 0],
    hl: [-3, 44 + c2, 17],
    hd: [-6, 32 - c2, 16],
    el: [1, 0.1, 0.4],
    er: [-1, -0.2, 0.3],
    gr: [0, 0, 0.9],
    lp: [0.6, -0.8 - 0.1 * c2, -0.5],
    lr: [0.2 * s, 0, 0],
    wind: [0, 0, -0.35],
    wave: ph,
  });
};
/** Ertappt: er rennt, tief gebückt, die langen Arme rudern, und der Mantel steht hinter ihm in der Luft */
const lope = (ph: number): Pose => {
  const s = Math.sin(ph * TAU),
    c = Math.cos(ph * TAU),
    c2 = Math.cos(ph * 2 * TAU + 0.6);
  return lurk(
    steps(
      [
        [0, 17, 5, -14],
        [0.12, 4, 4, 0],
        [0.26, -13, 6.6, 34],
        [0.4, -19, 15, 74],
        [0.56, -8, 19, 52],
        [0.74, 9, 16, 10],
        [0.9, 20, 9, -16],
      ],
      ph,
      3.6,
    ),
    {
      hip: [0.8 * s, 24.4 + 1.8 * c2, 0],
      hr: [10 * s, 24, 3 * s],
      cr: [-18 * s, 26, -4 * s],
      nr: [8 * s, -46 + 3 * c2, 0],
      hl: [15, 27 + 7 * c, 14 - 17 * c],
      hd: [-15, 27 - 7 * c, 14 + 17 * c],
      el: [1, 0.3, -0.5],
      er: [-1, 0.3, -0.5],
      gr: [0, 0.35, 0.8],
      lp: [0.3 * s, -0.12 + 0.2 * c2, -1.1],
      lr: [0.45 * s, 0, 0],
      wind: [0, 0.35, -1.5],
      slide: 0.24,
      wave: ph,
    },
  );
};
/** Seitwärts um ihn herum: der Mantel verdeckt ihn auf der Seite, auf der der Spieler steht; die Augen lassen ihn nicht los. near = +1: der Spieler ist links von ihm, −1: rechts */
const flank = (ph: number, near: 1 | -1): Pose => {
  const q = sneak(ph),
    s = Math.sin(ph * TAU),
    c2 = Math.cos(ph * 2 * TAU + 0.6);
  const shield: V3 = [near * 13, 46 + c2, 13],
    free: V3 = [near * -9, 26 + 2 * s, 14];
  return pose(q, {
    cr: [near * 20 - 6 * s, 22, q.cr[2]],
    nr: [near * 58, -20 + 2 * c2, near * 6],
    ...(near > 0 ? { hl: shield, hd: free, el: [1, 0.2, 0.2], er: [-1, 0, 0] } : { hl: free, hd: shield, el: [1, 0, 0], er: [-1, 0.2, 0.2] }),
    lp: [near * -0.7, -0.8, -0.5],
  });
};
/** Aus seinem Blick heraus: den Rücken zum Spieler, der Mantel zu, das Gesicht über der Schulter */
const slink = (ph: number, near: 1 | -1): Pose => {
  const q = sneak(ph),
    s = Math.sin(ph * TAU),
    c2 = Math.cos(ph * 2 * TAU + 0.6);
  return pose(q, {
    hip: [0.8 * s, 24.6 + 1.2 * c2, 0],
    hr: [6 * s, 18, 2 * s],
    cr: [near * 34 - 5 * s, 20, near * 4],
    nr: [near * 66, -22 + 2 * c2, near * 10],
    hl: near > 0 ? [17, 31 + c2, -5] : [4, 30, 15],
    hd: near > 0 ? [-4, 30, 15] : [-17, 31 + c2, -5],
    el: [1, -0.4, 0],
    er: [-1, -0.4, 0],
    lp: [near * -0.5, -0.9, -0.4],
  });
};

/** Wache: er hockt da, wie er auf der Brust der Schläfer hockt, und wippt; zwischendurch zieht er den Wecker auf und hält ihn sich ans Ohr */
const squat = (f: number): Pose => {
  const s = [0, 1, 0, -1, 0.4, 0][f],
    c = [1, 0, -1, 0, 0.6, 0.2][f];
  const o: Part = { hip: [0.6 * s, 12.6 + 0.7 * c, -5], hr: [3 * s, 22, 0], cr: [0, 30 + 2 * c, 2 * s], nr: [-4 * s, -48, 3 * s], fl: [6, 4, 5], fr: [-6, 4, 4], tl: [26, 0, 0], tr: [-26, 0, 0], kl: [0.75, 0.3, 1], kr: [-0.75, 0.3, 1], hl: [8, 11 + c, 15], hd: [-8, 11 - c, 15], el: [1, 0.5, 0], er: [-1, 0.5, 0], gr: [0, 0, 0.4 + 0.3 * s], lr: [0.1 * s, 0, 0], wave: f / 6 };
  if (f === 4) return lurk(o, { hl: [3, 27, 17], hd: [-2.4, 27.6, 19], nr: [6, -18, 6], el: [1, -0.4, 0], er: [-1, -0.2, 0], gr: [0, 0, 1], lr: [0, 1, 0] });
  if (f === 5) return lurk(o, { hl: [10.4, 33, 9], nr: [14, -34, -16], el: [1, -0.6, 0.2], gr: [0, 0, 0.9], lr: [0, 1, 0], slide: 0.12 });
  return lurk(o);
};
/** Gleich: er steht über einem, und seine Finger trommeln auf Luft, einer nach dem andern */
const fidget = (f: number): Pose => {
  const s = [0, 1, 0, -1][f],
    c = [1, 0, -1, 0][f];
  return lurk({ hip: [1 * s, 25 + 0.7 * c, -1], hr: [0, 14, 3 * s], cr: [5 * s, 28, -4 * s], nr: [-6 * s, -36, 10 * s], hl: [7.6 + s, 34 + 1.6 * c, 18], hd: [-7.6 + s, 34 - 1.6 * c, 18], el: [1, 0.2, 0], er: [-1, 0.2, 0], gr: [0, 0.1, 0.7 + 0.5 * s], lp: [0.8 + 0.2 * s, -0.9, -0.2], lr: [0.2 * s, 0, 0], slide: 0.1 + 0.05 * c, wave: f / 4 });
};
/** Er schlägt den Mantel um sich und ist weg (die Drehung kommt vom Spiel) */
const vanish = (f: number): Pose => {
  const u = f / 7,
    k = Math.sin(u * Math.PI);
  const far = 14 + 16 * k * (1 - u);
  return lurk({ hip: [0, 25 + 3 * k, -1], hr: [0, 10 - 4 * k, 0], cr: [10 * k, 22 - 14 * k, 0], nr: [10 * k, -28 + 10 * k, 0], fl: [3.4 + k, 6, 2 - 3 * k], fr: [-3.4 - k, 6, -2 + 4 * k], tl: [16, 26, 0], tr: [-16, 26, 0], hl: [far - 17 * u, 30 + 16 * k + 14 * u, 10 + 7 * u], hd: [-far + 8 * u, 28 + 12 * k + 4 * u, 8 + 8 * u], el: [1, 0.2, 0.2], er: [-1, 0, 0.1], gr: [-70 * k, 0.15 + 1.6 * k, 0.8], lp: [-0.9 * k + 0.4, -0.4, -0.5], lr: [0.5 * k, 0, 0], wind: [0, 0.3 * k, -0.1], wave: u });
};

// ---- Er richtet sich auf: der Mantel fliegt auf, die Arme gehen hoch, höher, noch höher, und dahinter stehen die Sterne ...
const UP: Part = { el: [1, -0.5, -0.4], er: [-1, -0.5, -0.4] };
const LOOM: Pose[] = [
  lurk({ hip: [0, 21, -2], hr: [0, 20, 0], cr: [0, 32, 0], nr: [0, -46, 0], hl: [-2, 34, 16], hd: [-6, 28, 16], el: [1, 0.1, 0.4], er: [-1, -0.2, 0.3], gr: [0, 0, 1], slide: 0.1, fire: 1, wave: 0 }),
  lurk({ hip: [0, 21.6, -2], hr: [0, 18, 0], cr: [0, 26, 0], nr: [0, -40, 0], hl: [15, 35, 17], hd: [-15, 34, 17], el: [1, 0.2, 0], er: [-1, 0.2, 0], gr: [0, 0.4, 0.8], lp: [0.6, -0.5, -0.6], slide: 0.25, fire: 1, wave: 0.14 }),
  lurk({ hip: [0, 24.4, -1.4], hr: [0, 12, 0], cr: [0, 14, 0], nr: [0, -24, 0], hl: [27, 46, 13], hd: [-27, 45, 13], ...UP, gr: [0, 0.8, 0.5], lp: [0.5, -0.1, -0.9], wind: [0, 0.2, -0.3], slide: 0.4, fire: 2, wave: 0.28 }),
  lurk({ hip: [0, 27.4, -1], hr: [0, 7, 0], cr: [0, 4, 0], nr: [0, -10, 0], hl: [29.6, 58, 8], hd: [-29.6, 57, 8], ...UP, gr: [0, 0.9, 0.3], lp: [0.5, 0, -1], wind: [0, 0.25, -0.35], slide: 0.6, fire: 2, wave: 0.42 }),
  lurk({ hip: [0, 29.4, -1.4], hr: [0, 3, 0], cr: [0, -4, 0], nr: [0, 2, 0], fl: [5, 5, 2.4], fr: [-5, 5, -2], tl: [20, 10, 0], tr: [-24, 14, 0], hl: [27.6, 66, 5], hd: [-27.6, 65, 5], ...UP, gr: [0, 0.8, 0.35], lp: [0.5, -0.2, -0.9], wind: [0, 0.1, -0.2], slide: 0.76, fire: 2, wave: 0.56 }),
  lurk({ hip: [0, 30.6, -1.8], hr: [0, 1, 0], cr: [0, -8, 0], nr: [0, 7, 0], fl: [5, 6, 2], fr: [-5, 6.4, -2], tl: [18, 20, 0], tr: [-20, 24, 0], hl: [25.6, 70, 4], hd: [-25.6, 69, 4], ...UP, gr: [0, 0.7, 0.5], lp: [0.5, -0.5, -0.8], slide: 0.88, fire: 3, wave: 0.7 }),
  lurk({ hip: [0.3, 31, -2], hr: [0, 0, 0], cr: [0, -10, 1], nr: [0, 9, 1], fl: [5, 6.6, 2], fr: [-5, 7, -2], tl: [18, 26, 0], tr: [-20, 30, 0], hl: [25, 71, 3], hd: [-25, 70, 3], ...UP, gr: [0, 0.7, 0.75], lp: [0.6, -0.6, -0.7], slide: 0.94, fire: 3, wave: 0.84 }),
  lurk({ hip: [-0.3, 31, -2], hr: [0, 0, 0], cr: [0, -10, -1], nr: [0, 9, -1], fl: [5, 6.6, 2], fr: [-5, 7, -2], tl: [18, 26, 0], tr: [-20, 30, 0], hl: [25, 70, 3], hd: [-25, 71, 3], ...UP, gr: [0, 0.7, 0.75], lp: [0.4, -0.6, -0.7], slide: 0.94, fire: 3, wave: 0.98 }),
];
// ---- ... und lässt sich fallen, beide Krallen voran
const SLAM = lurk({ hip: [0, 23, 5], hr: [0, 22, 0], cr: [0, 34, 0], nr: [0, -48, 0], fl: [4.4, 4, 12], fr: [-4.4, 7, -12], tl: [10, -4, 0], tr: [-10, 40, 0], hl: [6, 27, 33], hd: [-6, 26, 33], el: [1, 0.5, 0], er: [-1, 0.5, 0], gr: [0, 0.5, 1], lp: [0.3, 1, -0.9], lr: [0, 0, 0], wind: [0, 0.6, -1], slide: 0.8, fire: 3, wave: 0.3 });
const DOWN = pose(SLAM, { hip: [0, 19.6, 6], hr: [0, 28, 0], cr: [0, 38, 0], nr: [0, -56, 0], hl: [8, 8, 30], hd: [-8, 8, 30], lp: [0.4, 0.5, 0.8], wind: [0, 0.5, -0.5], slide: 0.4, fire: 2, wave: 0.5 });

// ---- Die Umarmung: er breitet den Mantel aus wie einen Vorhang, tief unten, das Gesicht ganz vorn ...
const COIL: Part = { el: [0.6, 0.5, -0.8], er: [-0.6, 0.5, -0.8], fl: [6, 4, 6], fr: [-6, 4, -4] };
const HUG: Pose[] = [
  lurk({ hip: [0, 22, -2], hr: [0, 18, 0], cr: [0, 30, 0], nr: [0, -44, 0], hl: [2, 32, 17], hd: [-2, 30, 17], gr: [0, 0, 1], slide: 0.1, fire: 1, wave: 0 }),
  lurk({ hip: [0, 20.6, -3], hr: [0, 20, 0], cr: [0, 26, 0], nr: [0, -40, 0], hl: [17, 38, 17], hd: [-17, 38, 17], ...COIL, gr: [0, 0.4, 0.7], lp: [0.6, -0.5, -0.6], slide: 0.2, fire: 1, wave: 0.14 }),
  lurk({ hip: [0, 19.6, -4], hr: [0, 20, 0], cr: [0, 22, 0], nr: [0, -36, 0], hl: [31, 41, 10], hd: [-31, 41, 10], ...COIL, gr: [0, 0.7, 0.4], lp: [0.6, -0.2, -0.8], wind: [0, 0.15, -0.2], slide: 0.3, fire: 2, wave: 0.28 }),
  lurk({ hip: [0, 19, -5], hr: [0, 21, 0], cr: [0, 20, 0], nr: [0, -36, 0], hl: [37, 42, 1], hd: [-37, 42, 1], ...COIL, gr: [0, 0.9, 0.2], lp: [0.6, -0.4, -0.7], wind: [0, 0.2, -0.3], slide: 0.4, fire: 2, wave: 0.42 }),
  lurk({ hip: [0, 18.6, -5.6], hr: [0, 22, 0], cr: [0, 20, 0], nr: [0, -37, 6], hl: [38, 44, -4], hd: [-38, 44, -4], ...COIL, gr: [0, 0.8, 0.3], lp: [0.8, -0.7, -0.4], slide: 0.5, fire: 2, wave: 0.56 }),
  lurk({ hip: [0, 18.2, -6], hr: [0, 22, 0], cr: [0, 20, 0], nr: [0, -37, 12], hl: [38, 45, -6], hd: [-38, 45, -6], ...COIL, gr: [0, 0.7, 0.5], lp: [0.9, -0.9, -0.2], slide: 0.6, fire: 3, wave: 0.7 }),
  lurk({ hip: [0.3, 18, -6.2], hr: [0, 22, 0], cr: [0, 20, 1], nr: [0, -37, 14], hl: [38, 46, -7], hd: [-38, 45, -7], ...COIL, gr: [0, 0.7, 0.8], lp: [0.9, -0.9, -0.2], slide: 0.66, fire: 3, wave: 0.84 }),
  lurk({ hip: [-0.3, 18, -6.2], hr: [0, 22, 0], cr: [0, 20, -1], nr: [0, -37, 13], hl: [38, 45, -7], hd: [-38, 46, -7], ...COIL, gr: [0, 0.7, 0.8], lp: [0.9, -0.9, -0.2], slide: 0.66, fire: 3, wave: 0.98 }),
];
// ---- ... und schlägt ihn über einem zusammen
const CLASP = lurk({ hip: [0, 24, 6], hr: [0, 16, 0], cr: [0, 24, 0], nr: [0, -32, 0], fl: [4.4, 4, 12], fr: [-4.4, 8, -11], tl: [10, -4, 0], tr: [-10, 44, 0], hl: [9, 40, 32], hd: [-9, 38, 32], el: [1, 0.3, 0.2], er: [-1, 0.3, 0.2], gr: [0, 0.6, 1], lp: [0.3, 0.6, -1], wind: [0, 0.4, -0.7], slide: 1, fire: 3, wave: 0.3 });
const SHUT = pose(CLASP, { hip: [0, 23, 6.6], cr: [0, 32, 0], nr: [0, -40, 0], hl: [-9, 38, 22], hd: [9, 34, 24], el: [1, 0, 0.6], er: [-1, 0, 0.6], gr: [0, 0.1, 1.1], lp: [0.4, -0.2, 0.8], wind: [0, 0, -0.2], slide: 0.2, fire: 2, wave: 0.5 });

// ---- Von unten: der linke Arm hält den Mantel vors Gesicht, der rechte verschwindet hinter dem Rücken. Man sieht nur Augen ...
const LURE: Pose[] = [
  lurk({ hip: [0, 23, -1], hr: [-8, 16, 0], cr: [-10, 26, 0], nr: [16, -38, 0], hl: [0, 42, 17], hd: [-15, 20, 4], el: [0.9, 0.2, 0.1], gr: [0, 0, 0.9], fire: 1, wave: 0 }),
  lurk({ hip: [0, 21.6, -2], hr: [-18, 18, 0], cr: [-20, 26, 0], nr: [34, -38, 0], hl: [-3, 43, 18], hd: [-18, 18, -9], el: [0.7, 0.2, -0.4], er: [-1, 0.4, -0.3], gr: [0, 0.1, 0.9], fire: 2, wave: 0.14 }),
  lurk({ hip: [0, 20.6, -3], hr: [-26, 20, 0], cr: [-28, 26, 0], nr: [50, -38, 4], hl: [-6, 43, 19], hd: [-15, 18, -19], el: [0.5, 0.2, -0.8], er: [-1, 0.5, -0.2], gr: [0, 0.2, 0.9], fire: 2, wave: 0.28 }),
  lurk({ hip: [0, 20, -4], hr: [-30, 20, 0], cr: [-32, 26, 0], nr: [58, -38, 8], hl: [-7, 43, 19], hd: [-12, 19, -24], el: [0.4, 0.2, -0.9], er: [-1, 0.6, -0.2], gr: [0, 0.2, 0.9], fire: 2, wave: 0.42 }),
  lurk({ hip: [0, 19.6, -4.6], hr: [-32, 20, 0], cr: [-34, 26, 0], nr: [62, -38, 12], hl: [-7, 42.6, 19], hd: [-11, 20, -26], el: [0.4, 0.2, -0.9], er: [-1, 0.6, -0.2], gr: [0, 0.2, 1], fire: 3, wave: 0.56 }),
  lurk({ hip: [0, 19.4, -4.8], hr: [-32, 20, 0], cr: [-34, 26, 0], nr: [62, -38, 14], hl: [-7, 42, 19], hd: [-11, 21, -27], el: [0.4, 0.2, -0.9], er: [-1, 0.6, -0.2], gr: [0, 0.2, 1], fire: 3, slide: 0.2, wave: 0.7 }),
  lurk({ hip: [0.3, 19.2, -5], hr: [-33, 20, 0], cr: [-34, 26, 1], nr: [62, -38, 15], hl: [-7, 41, 19], hd: [-11, 21, -27], el: [0.4, 0.2, -0.9], er: [-1, 0.6, -0.2], gr: [0, 0.2, 1.2], fire: 3, slide: 0.3, wave: 0.84 }),
  lurk({ hip: [-0.3, 19.2, -5], hr: [-33, 20, 0], cr: [-34, 26, -1], nr: [62, -38, 14], hl: [-7, 41, 19], hd: [-11, 22, -27], el: [0.4, 0.2, -0.9], er: [-1, 0.6, -0.2], gr: [0, 0.2, 1.2], fire: 3, slide: 0.3, wave: 0.98 }),
];
// ---- ... dann kommt die Rechte von unten herauf, und der Mantel fliegt zur Seite
const RIP = lurk({ hip: [0, 24, 4], hr: [10, 10, 0], cr: [14, 14, 6], nr: [-18, -22, 0], fl: [4.4, 7, -9], fr: [-4.4, 4, 11], tl: [10, 40, 0], tr: [-10, -4, 0], hl: [26, 40, -2], hd: [-9, 30, 33], el: [1, 0.2, -0.4], er: [-1, -0.4, 0.2], gr: [0, 0.7, 1], lp: [0.6, 0.4, -1], lr: [-0.4, 0, 0], wind: [0.5, 0.4, -0.6], slide: 0.8, fire: 3, wave: 0.3 });
const RIPPED = pose(RIP, { hip: [0, 28, 5], hr: [22, 2, 0], cr: [34, -6, 10], nr: [-40, -2, -6], hl: [30, 34, -12], hd: [12, 66, 19], er: [-1, -0.2, 0.6], gr: [0, 0.9, 0.5], lp: [-0.6, -0.4, -0.9], wind: [0.4, 0.2, -0.5], fire: 2, slide: 0.7, wave: 0.5 });

// ---- Ertappt: das Licht tut ihm weh. Er reißt die Arme vors Gesicht, taumelt, blinzelt zwischen den Fingern hindurch
const dazzled = (f: number): Pose => {
  const ph = f / 8,
    s = Math.sin(ph * TAU),
    c = Math.cos(ph * TAU),
    peep = f === 4 || f === 5;
  return lurk({
    hip: [2 * s, 24 + 0.8 * c, -3],
    hr: [8 * s, 6, 5 * s],
    cr: [-10 * s, 14 + 5 * c, -8 * s],
    nr: [12 * s, peep ? -22 : 2, 9 * s],
    fl: [5.4 + 1.6 * s, 4 + 3 * Math.max(0, s), 3 + 3 * c],
    fr: [-5.4 + 1.6 * s, 4 + 3 * Math.max(0, -s), -2 - 3 * c],
    hl: peep ? [10, 55, 13] : [3 + s, 53 + c, 14],
    hd: peep ? [-9, 47, 15] : [-3 + s, 51 - c, 15],
    el: [1, 0.1, 0.3],
    er: [-1, 0.1, 0.3],
    gr: [0, 0.15, peep ? 0.1 : 0.7],
    lp: [0.8 * c, -0.7, -0.3 + 0.4 * s],
    lr: [0.6 * s, 0, 0],
    slide: 0.4 + 0.2 * s,
    wave: ph,
  });
};
/** Die Mütze ist weg: er fasst sich an den Kopf – und dort oben blinzelt es zurück */
const uncapped: Pose[] = [
  lurk({ hip: [0, 27, -4], hr: [0, -4, 0], cr: [0, -8, 0], nr: [0, -22, 0], hl: [22, 50, 6], hd: [-22, 49, 6], ...UP, gr: [0, 0.8, 0.1], slide: 0.8, fire: 2, wave: 0 }),
  lurk({ hip: [0, 25, -4], hr: [0, 6, 0], cr: [0, 8, 0], nr: [0, -8, 0], hl: [8, 55, 8], hd: [-8, 54, 8], el: [1, 0.1, 0], er: [-1, 0.1, 0], gr: [0, 0.4, 0.8], slide: 0.6, fire: 1, wave: 0.14 }),
  lurk({ hip: [-1, 22.6, -3], hr: [-10, 16, 0], cr: [-8, 26, 4], nr: [-6, 6, 0], hl: [6, 44, 15], hd: [-8, 43, 14], el: [1, 0.2, 0.2], er: [-1, 0.2, 0.2], gr: [0, 0.1, 1], slide: 0.3, fire: 1, wave: 0.28 }),
  lurk({ hip: [1, 21.6, -3], hr: [10, 18, 0], cr: [10, 28, -4], nr: [8, 10, 0], hl: [8, 41, 15], hd: [-6, 40, 16], el: [1, 0.2, 0.2], er: [-1, 0.2, 0.2], gr: [0, 0.1, 1], slide: 0.3, fire: 1, wave: 0.42 }),
  lurk({ hip: [-1, 21.6, -3], hr: [-10, 18, 0], cr: [-12, 28, 4], nr: [-10, 8, 0], hl: [6, 41, 16], hd: [-8, 40, 15], el: [1, 0.2, 0.2], er: [-1, 0.2, 0.2], gr: [0, 0.1, 1.1], slide: 0.4, fire: 1, wave: 0.56 }),
  lurk({ hip: [0, 23, -2], hr: [0, 16, 0], cr: [0, 24, 0], nr: [0, -20, 0], hl: [12, 47, 15], hd: [-12, 46, 15], el: [1, 0.1, 0], er: [-1, 0.1, 0], gr: [0, 0.3, 0.6], slide: 0.7, fire: 2, wave: 0.7 }),
  lurk({ hip: [0, 24, -1], hr: [0, 18, 0], cr: [0, 24, 0], nr: [0, -42, 0], hl: [21, 34, 14], hd: [-21, 33, 14], gr: [0, 0.6, 0.6], slide: 1, fire: 3, wave: 0.84 }),
  lurk({ hip: [0, 24.4, -1.4], hr: [0, 16, 0], cr: [0, 26, 0], nr: [0, -40, 0], hl: [17, 24, 13], hd: [-17, 23, 13], gr: [0, 0.3, 0.8], slide: 0.6, fire: 2, wave: 0.98 }),
];

// ---- Treffer: Schulter rechts, Schulter links, Bauch
const RIGHT = lurk({ hip: [0.6, 25, -5], hr: [-22, -4, 5], cr: [-24, 4, 8], nr: [16, -22, 12], hl: [16, 30, 12], hd: [-25, 40, -6], er: [-1, 0, -0.4], fl: [5.4, 4, 5], fr: [-5, 4.4, -6], gr: [0, 0.6, 0.3], lp: [-0.6, 0.3, 0.8], lr: [-0.7, 0, 0], wind: [-0.3, 0.2, 0.6], slide: 0.55, fire: 1, hurt: 2.8, wave: 0.2 });
const LEFT = lurk({ hip: [-0.6, 25, -5], hr: [22, -4, -5], cr: [24, 4, -8], nr: [-16, -22, -12], hl: [25, 40, -6], hd: [-16, 30, 12], el: [1, 0, -0.4], fl: [5, 4.4, -6], fr: [-5.4, 4, 5], gr: [0, 0.6, 0.3], lp: [0.6, 0.3, 0.8], lr: [0.7, 0, 0], wind: [0.3, 0.2, 0.6], slide: 0.55, fire: 1, hurt: 2.8, wave: 0.6 });
const GUTTED = lurk({ hip: [0, 22, -7], hr: [0, 24, 0], cr: [0, 42, 0], nr: [0, -40, 0], fl: [5.4, 4, 5], fr: [-5.4, 4, 3], hl: [12, 26, 24], hd: [-12, 26, 24], gr: [0, 0.4, 0.4], lp: [0.3, 0.5, 1.1], lr: [0, 0, 0], wind: [0, 0.4, 0.7], slide: 0.7, fire: 1, hurt: 3, wave: 0.4 });

// ---------------------------------------------------------------- Sterben
const DEAD: Part = { ...LIMP, gm: 1, slide: 0.4, fire: 0 };
/** Rücklings: es hebt ihm den Mantel, und dann liegt er auf den Sternen und schaut hinauf, wo keine mehr sind */
const FALLEN: Key[] = [
  [0, pose(RIGHT, { ...DEAD, off: 0, hl: [22, 44, 13], hd: [-24, 46, 8], hurt: 3.2, spray: 0.6 })],
  [2, lurk({ ...DEAD, off: 0, hip: [0, 23, -11], hr: [-4, -34, 3], cr: [-4, -8, 0], nr: [0, -14, 0], fl: [5, 6, 6], fr: [-5, 4.4, 4], tl: [16, -20, 0], tr: [-18, -14, 0], hl: [28, 50, 8], hd: [-28, 49, 6], el: [1, 0, -0.3], er: [-1, 0, -0.3], gr: [0, 1, 0], lp: [0.3, 0.9, 0.9], wind: [0, 1.2, 0.9], slide: 0.8, hurt: 3.8, spray: 1, wave: 0.2 })],
  [4, lurk({ ...DEAD, hip: [0, 13, -15], hr: [-2, -64, 2], cr: [0, -4, 0], nr: [0, -4, 0], fl: [6, 9, 9], fr: [-6, 6, 8], tl: [18, -40, 0], tr: [-20, -36, 0], hl: [30, 36, -16], hd: [-30, 34, -18], el: [1, 0, 0], er: [-1, 0, 0], gr: [0, 1, 0], lp: [0.3, 1.2, 0.4], wind: [0, 1.6, 0.4], slide: 0.7, hurt: 4.4, wave: 0.4, stowed: NO_CLOAK })],
  [5.6, lurk({ ...DEAD, hip: [0, 5.4, -15], hr: [0, -88, 0], cr: [0, 0, 0], nr: [0, 10, 0], fl: [7, 5, 7], fr: [-8, 4, 5], tl: [24, -50, 0], tr: [-26, -48, 0], hl: [31, 7, -30], hd: [-31, 6, -33], el: [1, 0.3, 0], er: [-1, 0.3, 0], gr: [0, 0, 0.3], lp: [0.8, -0.6, -0.8], slide: 0.5, hurt: 5, wave: 0.6, stowed: NO_CLOAK | NO_CAP })],
  [8, lurk({ ...DEAD, hip: [0, 4.6, -15], hr: [0, -90, 0], cr: [0, 0, 0], nr: [6, 14, 8], fl: [8, 3.6, 7], fr: [-9, 3.6, 5], tl: [40, -52, 0], tr: [-44, -50, 0], hl: [30, 2.6, -32], hd: [-29, 2.6, -36], el: [1, 0.3, 0], er: [-1, 0.3, 0], gr: [0, 0, 0.5], lp: [0.8, -0.6, -0.8], slide: 0.3, hurt: 5.6, wave: 0.8, stowed: NO_CLOAK | NO_CAP })],
];
/** Er wird müde: ein Blick auf den Wecker, dann rollt er sich zusammen und zieht sich den Himmel über die Ohren */
const TIRED: Key[] = [
  [0, pose(GUTTED, { ...DEAD, off: 0, hurt: 3.2, spray: 0.6 })],
  [2, lurk({ ...DEAD, off: 0, hip: [0, 14, -5], hr: [0, 8, 0], cr: [0, 24, 0], nr: [0, -4, 0], fl: [5, 4, 5], fr: [-5, 4, 3], hl: [5, 27, 16], hd: [-11, 7, 11], gr: [0, 0, 0.8], lp: [0.8, -0.6, 0.3], lr: [0, 1, 0], hurt: 3.8, slide: 0.3, wave: 0.2 })],
  [4, lurk({ ...DEAD, off: 0, hip: [0, 7, -5], hr: [-20, 4, -24], cr: [-6, 24, -14], nr: [0, 16, -12], fl: [8, 3.6, 9], fr: [3, 3.6, 12], tl: [60, 20, 0], tr: [50, 20, 0], kl: [0.7, 0.3, 1], kr: [0.4, 0.5, 1], hl: [14, 12, 15], hd: [2, 16, 17], gr: [0, 0, 0.8], lp: [0.9, -0.8, 0.2], hurt: 4.4, slide: 0.15, wave: 0.4, stowed: NO_CLOCK })],
  [6.4, lurk({ ...DEAD, hip: [-4, 5, -3], hr: [-14, 6, -84], cr: [0, 30, -4], nr: [0, 30, 4], fl: [8, 4, 13], fr: [6, 7, 15], tl: [80, 60, 0], tr: [80, 60, 0], el: [0.3, -1, 0.4], er: [-0.2, -1, 0.3], kl: [0.2, 0.1, 1], kr: [0.2, 0.3, 1], hl: [22, 3, 14], hd: [20, 6, 17], gr: [0, 0, 0.8], lp: [1.2, -0.7, -0.4], hurt: 5, slide: 0.08, wave: 0.6, stowed: NO_CLOCK | NO_CLOAK })],
  [8, lurk({ ...DEAD, hip: [-4, 4.8, -3], hr: [-14, 6, -88], cr: [0, 34, -2], nr: [0, 34, 2], fl: [6, 4, 14], fr: [4, 7, 16], tl: [80, 60, 0], tr: [80, 60, 0], el: [0.3, -1, 0.4], er: [-0.2, -1, 0.3], kl: [0.2, 0.1, 1], kr: [0.2, 0.3, 1], hl: [21, 3, 13], hd: [19, 5.4, 16], gr: [0, 0, 0.8], lp: [1.2, -0.8, -0.6], hurt: 0, slide: 0.05, wave: 0.8, stowed: NO_CLOCK | NO_CLOAK })],
];
/** Herumgerissen: er dreht sich in den Mantel hinein – und kommt nicht mehr heraus */
const WRAPPED: Key[] = [
  [0, pose(LEFT, { ...DEAD, off: 0, hurt: 3.2, spray: 0.6 })],
  [1.6, lurk({ ...DEAD, off: 0, hip: [0, 27, -2], hr: [150, 4, -4], cr: [16, 8, -4], nr: [-8, -14, -6], hl: [20, 40, 12], hd: [-18, 38, -8], gr: [-60, 1.4, 0.6], lp: [0.9, 0.2, 0.4], lr: [0.8, 0, 0], wind: [0, 0.3, 0], slide: 0.7, hurt: 3.8, spray: 1, wave: 0.2 })],
  [3.4, lurk({ ...DEAD, off: 0, hip: [0, 27, -1], hr: [360, 4, 4], cr: [10, 16, 0], nr: [0, -10, 0], fl: [2, 6, 0], fr: [-2, 6, 0], tl: [0, 30, 0], tr: [0, 30, 0], hl: [-4, 42, 15], hd: [4, 34, 15], el: [1, 0, 0.5], er: [-1, 0, 0.5], gr: [-90, 0.8, 1], lp: [0.8, -0.1, 0], lr: [0.6, 0, 0], slide: 0.4, wave: 0.5, stowed: NO_CLOCK | NO_CAP })],
  [6, lurk({ ...DEAD, hip: [0, 26, -1], hr: [470, 4, 0], cr: [6, 18, 0], nr: [0, 0, 0], fl: [2, 6, 0], fr: [-2, 6, 0], tl: [110, 30, 0], tr: [110, 30, 0], hl: [-4, 42, 15], hd: [4, 34, 15], el: [1, 0, 0.5], er: [-1, 0, 0.5], gr: [-60, 1, 1], slide: 0.2, wave: 0.9, stowed: NO_CLOCK | NO_CAP })],
];
/** Er tritt sich auf den Saum: ein Schritt zu viel, und der Boden ist auf einmal Himmel */
const TRIPPED: Key[] = [
  [0, pose(sneak(0.25), { ...DEAD, off: 0, hl: [14, 40, 22], hd: [-12, 34, 22], el: [1, 0.2, 0], er: [-1, 0.2, 0], hurt: 3, spray: 0.6, slide: 0.5 })],
  [2, lurk({ ...DEAD, off: 0, hip: [0, 22, 4], hr: [0, 34, 0], cr: [0, 26, 0], nr: [0, -46, 0], fl: [4, 5, 2], fr: [-4, 9, -6], tl: [10, 20, 0], tr: [-10, 60, 0], hl: [17, 34, 30], hd: [-17, 32, 30], el: [1, 0.3, 0], er: [-1, 0.3, 0], gr: [0, 0.6, 0.1], lp: [0.3, 0.6, -0.8], wind: [0, 0.6, -0.4], slide: 0.8, hurt: 3.4, spray: 0.9, wave: 0.3 })],
  [5, lurk({ ...DEAD, off: 0, hip: [0, 26, 3], hr: [0, 6, 0], cr: [0, 4, 0], nr: [0, -28, 0], fl: [4, 6, 3], fr: [-4, 6, 1], tl: [10, 50, 0], tr: [-10, 50, 0], hl: [19, 62, 15], hd: [-19, 60, 15], ...UP, gr: [0, 0.2, 0], lp: [0.3, 1.2, 0], slide: 0.9, fire: 1, wave: 0.6, stowed: NO_CAP | NO_CLOAK })],
  [14, lurk({ ...DEAD, hip: [0, 27, 3], hr: [0, 0, 0], cr: [0, 0, 0], nr: [0, -30, 0], fl: [3, 6, 3], fr: [-3, 6, 1], tl: [10, 60, 0], tr: [-10, 60, 0], hl: [16, 70, 12], hd: [-16, 70, 12], ...UP, gr: [0, 0, 0], lp: [0.3, 1.2, 0], slide: 0.9, wave: 1.4, stowed: NO_CAP | NO_CLOAK })],
];
const upTo = (n: number, step = 1): number[] => Array.from({ length: n }, (_, i) => i * step);
const reel = (keys: Key[], n: number, solo: number, step = 1): Pose[] => film(keys, upTo(n, step)).map((q, i) => ({ ...q, solo, shells: i * step }));

function moves(): Partial<Record<MoveName, Move>> {
  const still = lurk();
  return {
    wache: { dirs: 8, poses: upTo(6).map(squat) },
    gehen: { dirs: 8, poses: eight(sneak) },
    rennen: { dirs: 8, poses: eight(lope) },
    // (0–7: der Spieler steht links von ihm, 8–15: rechts)
    seit: { dirs: 8, poses: [...eight((ph) => flank(ph, 1)), ...eight((ph) => flank(ph, -1))] },
    flucht: { dirs: 8, poses: [...eight((ph) => slink(ph, 1)), ...eight((ph) => slink(ph, -1))] },
    wirbel: { dirs: 8, poses: upTo(8).map(vanish) },
    bereit: { dirs: 8, poses: upTo(4).map(fidget) },
    hoch: { dirs: 8, poses: LOOM },
    hieb: { dirs: 8, poses: [pose(SLAM, { trail: LOOM[7] }), pose(DOWN, { trail: SLAM }), pose(DOWN, { wave: 0.7, slide: 0.3 }), between(DOWN, still, 0.4), between(DOWN, still, 0.75), between(DOWN, still, 0.95)] },
    quer: { dirs: 8, poses: HUG },
    schwung: { dirs: 8, poses: [pose(CLASP, { trail: HUG[7], gp: [1, 0, 0] }), pose(SHUT, { trail: CLASP }), pose(SHUT, { wave: 0.7, nr: [0, -34, 8] }), between(SHUT, still, 0.35), between(SHUT, still, 0.7), between(SHUT, still, 0.92)] },
    // (0–7: er lockt, 8–13: er schlägt zu)
    maehen: { dirs: 8, poses: [...LURE, pose(RIP, { trail: LURE[7] }), pose(RIPPED, { trail: RIP }), pose(RIPPED, { wave: 0.7, slide: 0.5 }), between(RIPPED, still, 0.35), between(RIPPED, still, 0.7), between(RIPPED, still, 0.92)] },
    taumel: { dirs: 8, poses: upTo(8).map(dazzled) },
    toben: { dirs: 8, poses: uncapped },
    treffer: { dirs: 8, poses: [pose(RIGHT, { spray: 0.6 }), pose(between(RIGHT, still, 0.55), { lp: [-0.3, -0.6, 0.3] }), pose(LEFT, { spray: 0.6 }), pose(between(LEFT, still, 0.55), { lp: [0.9, -0.6, 0.3] }), pose(GUTTED, { spray: 0.6 }), between(GUTTED, still, 0.5)] },
    todR: { dirs: 8, poses: reel(FALLEN, 12, 7, 0.9) },
    todK: { dirs: 8, poses: reel(TIRED, 14, 6, 0.9) },
    todD: { dirs: 8, poses: reel(WRAPPED, 13, 4) },
    todS: { dirs: 8, poses: reel(TRIPPED, 18, 5) },
    todM: { dirs: 8, poses: upTo(18).map((i) => pose(LOOM[i & 1 ? 6 : 7], { ...DEAD, off: 0, slide: 0.9, fire: 3, solo: 3, shells: i, hurt: i < 2 ? 3 : 0, spray: i < 2 ? 0.8 : 0, stowed: i >= 3 ? NO_CAP | NO_CLOCK : 0 })) },
    todX: { dirs: 8, poses: upTo(14).map((i) => lurk({ off: 1, solo: 2, shells: i + 0.4 })) },
    hut: { dirs: 8, poses: upTo(12).map((i) => pose({ solo: 1, off: 1, shells: i })) },
  };
}

export const ALB = new Figur('al', { gehen: 1.3, rennen: 1.75, seit: 1.3, flucht: 1.3 }, moves, dress);
