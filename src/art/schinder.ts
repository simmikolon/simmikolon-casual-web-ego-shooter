// Der Schinder: der Abdecker der Gruben. Er häutet, was ihm in die Finger kommt – und angefangen hat er bei sich selbst. Er ist rohes,
// rotes Fleisch mit weißen Sehnen, vom Scheitel bis in die Fäuste; was er an Haut trägt, gehört anderen: ein Balg aus vielen, mit grobem
// Garn zusammengenäht, an vier Fleischerhaken in seinem eigenen Buckel aufgehängt. Auf dem Rücken hängt noch ein Gesicht daran, an den
// Seiten baumeln leere Hände, und der Zipfel ist ihm über den Kopf gezogen: ein Auge zugenäht, durch das andere sieht er heraus.
//
// Rechts ein Beil so breit wie sein Brustkorb, links die Kette mit dem Haken: den schleift er hinter sich her, lässt ihn über dem Kopf
// kreisen, dreht sich mit ihm wie ein Hammerwerfer und wirft. Ist die Hälfte seines Lebens hin, reißt der Balg ab und segelt davon
// (solo = 1) – darunter ist er ganz rot, ohne Lider und ohne Lippen (Pose.worn).
import { emi, ramp, type Col } from '../gfx/pix';
import {
  at, between, bones, eight, Figur, film, LIMP, loop, pose, spray, TAU, toss,
  type Bones, type Build, type Key, type Move, type MoveName, type Part, type Pose,
} from './figur';
import { add, along, cross, dot, len, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type V3 } from './puppe';

/** rohes Fleisch: die Farbe, an der man ihn erkennt */
const MEAT = ramp('#110306', '#29080a', '#4d1010', '#741c17', '#952f23', '#b04d39');
const SINEW = ramp('#2b1a17', '#573a33', '#87665a', '#ad8c7b', '#c6ac98');
/** Haut, gegerbt: von dreien */
const HIDE = ramp('#1d120c', '#3c2819', '#62472e', '#8a6945', '#aa8a60', '#c3a87c');
const TAWNY = ramp('#170c08', '#301b11', '#512f1d', '#74482c', '#94643f', '#ab7e55');
const ASHEN = ramp('#15110f', '#2e2723', '#4d443c', '#6f6456', '#8f8371', '#aa9f8a');
const THREAD: Col = 0x1a0f0b;
const APRON = ramp('#0a0605', '#1b110c', '#332016', '#4d3222', '#694731', '#866042');
const HOSE = ramp('#08080a', '#131316', '#212125', '#323137', '#46444a', '#5e5a5e');
const BOOT = ramp('#090605', '#160e0a', '#281a12', '#3d2a1d', '#573d2b', '#745540');
const IRON = ramp('#07080b', '#13161b', '#242830', '#3a4049', '#555c65', '#767e85', '#a0a7a9');
const RUST = ramp('#0f0706', '#23110b', '#3f1f12', '#5f311b', '#824a28', '#a0683d');
const STEEL = ramp('#0c0f13', '#1d2229', '#343b44', '#515a64', '#737d86', '#97a1a6', '#c2cac9');
const WOOD = ramp('#150d08', '#302014', '#523a24', '#765838', '#97784f');
const GORE = ramp('#0e0204', '#250508', '#43090c', '#660e10', '#8a1916', '#ac3324');
const BONE = ramp('#17110d', '#32261a', '#56462f', '#80704e', '#a6966e', '#c4b68e');
/** sein Blick */
const EYE = emi('#ffc850'),
  EYE_RIM = emi('#c06a18');
const CUT_SMEAR: Col[] = [0x4a2422, 0x7d5a52, 0xb3a49a, 0xe4ded2],
  HOOK_SMEAR: Col[] = [0x2c3038, 0x59626c, 0x98a2a6, 0xdfe6e4];
const SPARKS: Col[] = [emi('#ffd27a'), emi('#e07a24')];

/** Maßstab gegenüber dem Schützen; v() misst seinen Leib */
const K = 1.4;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
const BUILD: Build = { k: K, hip: [8.4, -2.4, 0], shoulder: [17.6, 21.6, 1.4], left: [0, 0, 0], right: [0, 0, 0], knee: 4.4, hand: 3.6, arm: 1.2 };
/** Der Haken ist größer, als er sein müsste: an ihm hängt, ob man springt */
const HK = K * 1.24;
/** So lang ist die Kette, wenn er den Haken nur hängen lässt */
const DANGLE = 6.4;

const low = (o: V3, y: number): V3 => (o[1] < y ? [o[0], y, o[2]] : o);

// ---------------------------------------------------------------- Fleisch, Haut, Eisen

/** Ein Muskel am Glied: Fasern der Länge nach, an beiden Enden läuft er in eine weiße Sehne aus */
const flesh =
  (seed: number, ends = 0.1) =>
  (s: Spot): void => {
    const a = Math.atan2(s.nx, s.nz);
    const e = Math.min(s.t, 1 - s.t);
    const f = Math.sin(a * 5 + seed * 1.7 + 1.1 * Math.sin(s.t * Math.PI * 1.4 + seed));
    if (e < ends * (0.55 + 0.45 * Math.sin(a * 3 + seed))) {
      s.ramp = SINEW;
      s.l -= 0.08 + (f > 0.3 ? 0.14 : 0);
      return;
    }
    // (da und dort ein Streifen Fett)
    if (f > 0.93 && noise(Math.floor(s.t * 5 + seed), Math.floor(a * 3 + 9)) > 0.45) {
      s.ramp = SINEW;
      s.l -= 0.2;
    } else s.l += f > 0.7 ? 0.1 : f < -0.62 ? -0.2 : 0;
  };
/** Ein Muskelbauch: die Fasern laufen auf einen Punkt zu (px, py im Raum des Teils) */
const fan =
  (px: number, py: number, seed: number, n = 9) =>
  (s: Spot): void => {
    const dx = s.x / K - px,
      dy = s.y / K - py;
    const f = Math.sin(Math.atan2(dx, dy) * n + seed + 0.18 * Math.hypot(dx, dy));
    s.l += f > 0.72 ? 0.1 : f < -0.62 ? -0.19 : 0;
    const q = Math.hypot(dx, dy);
    if (q < 2.4 && f > -0.2) s.ramp = SINEW;
    else if (f > 0.9 && noise(Math.floor(q * 0.35 + seed), Math.floor(s.x * 0.3 + 30)) > 0.5) {
      s.ramp = SINEW;
      s.l -= 0.22;
    }
  };
/** Haut: fleckig, faltig */
const hide =
  (seed: number) =>
  (s: Spot): void => {
    const n = noise(Math.floor(s.x * 0.35 + seed * 3 + 30), Math.floor(s.y * 0.35 + seed + 30));
    if (n > 0.8) s.l -= 0.14;
    else if (n < 0.12) s.l += 0.08;
  };
const rust = (s: Spot): void => {
  const n = noise(Math.floor(s.x * 0.8 + s.z * 0.5 + 40), Math.floor(s.y * 0.8 + 40));
  if (n > 0.66) s.ramp = RUST;
  else if (n < 0.14) s.l -= 0.12;
};
/** Leder, mit dem man schlachtet: von oben bis unten bespritzt, mittendrin ein Wisch von fünf Fingern */
const apron = (x: number, y: number, s: Spot): Col | void => {
  const n = noise(Math.floor(x * 0.55 + 40), Math.floor(y * 0.45 + 40)),
    m = noise(Math.floor(x * 1.1 + 70), Math.floor(y * 0.8 + 20));
  // (oben Spritzer, nach unten hin immer mehr)
  if (n > 0.8 + Math.min(0.12, y * 0.006) || m > 0.95) {
    s.ramp = GORE;
    s.l += n > 0.9 ? 0.08 : -0.04;
    return;
  }
  if (m < 0.1) s.l -= 0.12;
};

/** Eine Kette von a nach b, die um sag durchhängt: breite und schmale Glieder im Wechsel */
function chain(p: Puppet, a: V3, b: V3, sag: number, group: number): void {
  const n = Math.max(2, Math.min(16, Math.round(len(sub(b, a)) / (2.5 * K))));
  const link = (i: number): V3 => {
    const u = i / n;
    const o = mix(a, b, u);
    return low([o[0], o[1] - Math.sin(u * Math.PI) * sag * K, o[2]], 1);
  };
  for (let i = 0; i < n; i++) p.limb(link(i), link(i + 1), (i & 1 ? 0.5 : 1.25) * K, (i & 1 ? 0.5 : 1.25) * K, [0, 0, 1], IRON, { group: group + (i & 1), tex: (o) => void (i & 1 ? (o.l -= 0.22) : (o.l += o.nx < 0 ? 0.2 : 0.02)) });
}

/** Der Haken: hängt mit dem Ring bei o, die Spitze zeigt nach vorn (+z von M) und wieder hinauf */
function hook(p: Puppet, M: M3, o: V3, group: number): void {
  const w = (y: number, z: number): V3 => add(o, turn(M, [0, y * HK, z * HK]));
  const side = turn(M, [1, 0, 0]);
  const P: V3[] = [w(0, 0), w(-5.6, -0.2), w(-7.9, 0.8), w(-8.8, 2.9), w(-7.9, 5), w(-5.5, 5.9), w(-2.6, 5.1)];
  const R = [0.95, 0.95, 1.05, 1.1, 1, 0.8, 0.28];
  p.ball(M, o, [0, 0.5 * HK, 0], [0.7 * HK, 1.5 * HK, 1.5 * HK], IRON, { group, clip: (_x, y, z) => Math.hypot(y, z) > 0.75 * HK });
  for (let i = 0; i < 6; i++) p.limb(P[i], P[i + 1], R[i] * HK, R[i + 1] * HK, side, STEEL, { group, tex: (s) => (i > 3 && s.t + i > 4.7 ? void (s.ramp = GORE) : i < 2 ? rust(s) : void (s.l += 0.06)) });
  // der Widerhaken
  p.limb(w(-4.7, 5.6), w(-6.2, 3.7), 0.6 * HK, 0.2, side, STEEL, { group });
}

/** Das Beil (z läuft den Stiel hinauf, die Schneide zeigt nach −y): ein Blatt wie ein Tablett, oben ein Loch zum Aufhängen */
function cleaver(p: Puppet, G: M3, g: V3): void {
  p.limb(at(G, g, v(0, 0, -3.6)), at(G, g, v(0, 0, 4.6)), 1.15 * K, 1.05 * K, turn(G, [0, 1, 0]), WOOD, { group: 80, tex: (s) => void (s.t < 0.12 ? (s.ramp = IRON) : Math.floor(s.y * 0.9 + 20) % 3 === 0 ? (s.l -= 0.16) : 0) });
  p.ball(G, g, v(0, 0, -4), v(1.4, 1.4, 1), IRON, { group: 80 });
  p.box(G, g, v(0, -2.2, 13.4), v(0.62, 5.6, 9), STEEL, {
    group: 81,
    tex: (s) => {
      const y = s.y / K,
        z = s.z / K;
      if (Math.hypot(y - 3, z - 6.4) < 1.25) return GORE[0];
      // die Schneide ist blank gewetzt, da und dort eine Scharte
      if (y < -4) {
        s.l += noise(Math.floor(z * 0.9 + 30), 7) > 0.8 ? -0.2 : 0.22;
        return;
      }
      const n = noise(Math.floor(z * 0.55 + 30), Math.floor(y * 0.55 + 30));
      if (y < -4.4 + 5.4 * noise(Math.floor(z * 0.7 + 50), 3) + 1.2) {
        s.ramp = GORE;
        s.l += n > 0.6 ? 0.08 : -0.06;
        return;
      }
      if (n > 0.74) s.ramp = RUST;
      s.l -= 0.05;
    },
  });
  p.box(G, g, v(0, 3.2, 13.4), v(0.95, 0.7, 9), IRON, { group: 81, tex: (s) => void (s.l += 0.08) });
}

// ---------------------------------------------------------------- Der Balg

/** Eine Bahn Haut, die an a hängt: n Stücke der Länge l. Der Zug hebt sie an, sie weicht den Beinen aus, am Boden breitet sie sich aus. */
function drape(q: Pose, a: V3, n: number, l: number, ph: number, out: V3, side: V3, pull: number, off: (o: V3) => V3, down: V3 = [0, -1, 0]): V3[] {
  const o = [a];
  const u0 = norm(out);
  // (kein Wind weht sie durch den Leib hindurch)
  const wind = sub(q.wind, mul(u0, Math.min(0, dot(q.wind, u0)) * 0.85));
  for (let i = 0; i < n; i++) {
    const u = Math.sin(q.wave * TAU - i * 0.9 + ph);
    const ground = a[1] < 2.4;
    const d = norm(add(add(mul(wind, pull * (0.7 + i * 0.12)), ground ? [0, -0.1, 0] : down), add(mul(out, ground ? 1 : 0.24 - i * 0.05 + 0.08 * u), mul(side, 0.09 * u + (ground ? 0.45 * Math.sin(ph * 3) : 0)))));
    a = low(off(add(a, mul(d, l * K))), 1);
    o.push(a);
  }
  return o;
}

/** Haut zwischen den Bahnen. X läuft quer (0 .. Zahl der Felder), Y von oben nach unten. Wo zwei Stücke aneinanderstoßen, die Stiche. */
function pelt(p: Puppet, lanes: V3[][], ramps: Col[][], group: number, seed: number, face: { x: number; y: number } | null, frayed = 1): void {
  for (let j = 0; j + 1 < lanes.length; j++) {
    const A = lanes[j],
      C = lanes[j + 1],
      n = Math.min(A.length, C.length) - 1;
    for (let i = 0; i < n; i++) {
      const last = i === n - 1;
      // (unten ist er nicht gesäumt: Zipfel, wo einmal Beine waren)
      p.skin(A[i], A[i + 1], C[i], C[i + 1], [0, 0, 0], 0, ramps[j % ramps.length], {
        group,
        clip: last ? (u, w) => u < 1 - frayed * (0.18 + 0.72 * noise(Math.floor((j + w) * 3), seed)) : undefined,
        tex: (t) => {
          const X = j + t.y,
            Y = i + t.x;
          if (face) {
            const fx = X - face.x,
              fy = Y - face.y;
            // ein Gesicht, dem der Schädel fehlt: zwei Löcher, eine Nase, ein offener Mund – in die Länge gezogen
            const eye = Math.hypot((Math.abs(fx) - 0.5) / 0.3, (fy + 0.1 * fx) / 0.36),
              mouth = Math.hypot(fx / 0.42, (fy - 1.5) / 0.62);
            if (eye < 1 || mouth < 1) return GORE[0];
            if (eye < 1.45 || mouth < 1.35) {
              s_rim(t);
              return;
            }
            if (Math.abs(Math.abs(fx) - 0.13) < 0.08 && Math.abs(fy - 0.62) < 0.13) return GORE[0];
            if (Math.abs(fx) < 0.1 && fy > -0.1 && fy < 0.42) t.l += 0.14;
          }
          // die Naht: ein dunkler Strich, quer darüber das Garn
          const seam = Math.abs(X - Math.round(X));
          if (seam < 0.07 && Math.round(X) > 0 && Math.round(X) < lanes.length - 1 && !(face && Math.abs(X - face.x) < 0.3 && Y > face.y - 0.5 && Y < face.y + 2.2)) return THREAD;
          if (seam < 0.2 && Math.floor(Y * 5) % 2 === 0 && Math.round(X) > 0 && Math.round(X) < lanes.length - 1) t.l -= 0.2;
          const f = Math.sin(X * 3.4 + seed) + 0.4 * Math.sin(Y * 1.9 + j);
          t.l += f > 0.8 ? 0.1 : f < -0.7 ? -0.14 : -0.02;
          // innen ist sie noch roh
          if (t.z > 0) {
            t.ramp = GORE;
            t.l -= 0.06;
          }
          if (noise(Math.floor(X * 3 + seed), Math.floor(Y * 3) + seed) > 0.9) t.l -= 0.13;
        },
      });
    }
  }
}
const s_rim = (s: Spot): void => void (s.l -= 0.24);

/** Ein leerer Ärmel mit einer leeren Hand: flach, ohne Knochen */
function sleeve(p: Puppet, q: Pose, a: V3, side: V3, s: number, group: number): void {
  let w = 2.1;
  const L: V3[] = [a];
  for (let i = 0; i < 5; i++) {
    const u = Math.sin(q.wave * TAU - i * 0.8 + s * 1.4);
    const ground = L[i][1] < 2.4;
    L.push(low(add(L[i], mul(norm(add(add([0, ground ? -0.1 : -1, 0], mul(q.wind, 0.75 + i * 0.1)), mul(side, s * (ground ? 0.8 : 0.16) + 0.2 * u))), 3.7 * K)), 1));
  }
  const across = norm(cross(sub(L[5], L[0]), side)),
    W = norm(add(mul(side, 0.8), mul(across, 0.6)));
  for (let i = 0; i < 5; i++) {
    const w1 = i === 3 ? 1.3 : i === 4 ? 2 : w * 0.94;
    p.skin(add(L[i], mul(W, -w * K)), add(L[i + 1], mul(W, -w1 * K)), add(L[i], mul(W, w * K)), add(L[i + 1], mul(W, w1 * K)), [0, 0, 0], 0, TAWNY, { group, tex: (t) => void (t.l += Math.sin((i + t.x) * 3.1 + t.y * 2) > 0.7 ? -0.14 : 0.05) });
    w = w1;
  }
  const d = norm(sub(L[5], L[4]));
  for (const k of [-1.6, -0.55, 0.5, 1.6]) {
    const o = add(L[5], mul(W, k * K));
    p.limb(o, low(add(o, add(mul(d, (2.9 - Math.abs(k) * 0.4) * K), mul(W, k * 0.3 * K))), 0.8), 0.52 * K, 0.36 * K, across, TAWNY, { group });
  }
}

// ---------------------------------------------------------------- Der Leib

/** Was von oben bis unten an ihm hängt, geht den Beinen aus dem Weg */
function shove(B: Bones, r: number): (o: V3) => V3 {
  const S: [V3, V3, number][] = [];
  for (const l of B.legs) S.push([l.j, l.k, 5.6 * K + r], [l.k, l.a, 4.6 * K + r]);
  S.push([B.hip, B.waist, 7.4 * K + r], [at(B.C, B.waist, v(-3.4, 12.4, -1.4)), at(B.C, B.waist, v(3.4, 12.4, -1.4)), 9 * K + r], [at(B.C, B.waist, v(-2, 5, 0.6)), at(B.C, B.waist, v(2, 5, 0.6)), 8 * K + r]);
  return (o) => {
    for (const [a, b, R] of S) {
      const d = sub(b, a),
        t = Math.max(0, Math.min(1, dot(sub(o, a), d) / (dot(d, d) || 1)));
      const c = mix(a, b, t),
        e = sub(o, c),
        l = len(e);
      if (l < R && l > 1e-3) o = add(c, mul(e, R / l));
    }
    return o;
  };
}

/** ... so viel größer ist sein Kopf */
const HEAD = 1.12;
const hv = (x: number, y: number, z: number): V3 => v(x * HEAD, y * HEAD, z * HEAD);
/** Der Kopf. Unversehrt steckt er im Zipfel des Balgs; angeschlagen ist er nur noch Muskel, Zähne und zwei Augen, die nicht mehr zugehen. */
function head(p: Puppet, q: Pose, N: M3, neck: V3, bare: boolean): void {
  const O: V3 = [0, 3, 6.6];
  const h = (x: number, y: number, z: number): V3 => v(x * HEAD + O[0], y * HEAD + O[1], z * HEAD + O[2]);
  const gape = q.slide;
  const drop = 1.1 * gape;
  p.ball(N, neck, h(0, 0.9, -0.4), hv(4.3, 4.5, 4.7), bare ? MEAT : HIDE, { group: 60, tex: bare ? fan(0, 5, 2, 8) : hood });
  // die Kiefer: oben und unten Zähne, dazwischen nichts
  p.ball(N, neck, h(0, -2 - drop, 1 - 0.3 * drop), hv(3.6, 2.4 + 0.3 * drop, 3.5), bare ? MEAT : HIDE, { group: 60, tex: bare ? fan(0, -4, 5, 7) : hide(3) });
  p.ball(N, neck, h(0, -1.8 - drop * 0.6, 2.5), hv(bare ? 3.3 : 2.9, (bare ? 1.7 : 1.5) + drop, 2.5), GORE, {
    group: 61,
    tex: (s) => {
      if (s.nz < 0.1) return GORE[1];
      const y = s.y / K / (1.5 + drop),
        x = Math.floor(s.x * 0.72 + 40);
      // (geschlossen beißen sie aufeinander)
      const gap = gape < 0.25 ? 0.12 : 0.3;
      if (Math.abs(y) < gap) return GORE[0];
      if (Math.abs(y) < gap + (gape < 0.25 ? 0.62 : 0.42)) return x % 2 ? BONE[5] : BONE[3];
      return bare ? SINEW[1] : GORE[1];
    },
  });
  // Augen
  if (bare) {
    for (const s of [1, -1]) {
      p.ball(N, neck, h(s * 1.95, 1.3, 2.9), hv(1.8, 1.7, 1.2), GORE, { group: 63, tex: () => GORE[0] });
      p.ball(N, neck, h(s * 1.95, 1.3, 3.4), hv(1.35, 1.35, 1.1), BONE, { group: 64, tex: (o) => (Math.hypot(o.x / K, o.y / K) < 0.66 ? (q.off ? BONE[1] : EYE) : void (o.l += 0.22)) });
      // die Sehnen, die den Mund offen halten
      p.limb(at(N, neck, h(s * 3.4, 0.6, 1.8)), at(N, neck, h(s * 2.7, -2.4 - drop * 0.6, 2.6)), 0.75 * K, 0.6 * K, turn(N, [0, 0, 1]), SINEW, { group: 62, tex: (o) => void (o.l -= 0.12) });
    }
    p.limb(at(N, neck, h(-3, 3, 2.3)), at(N, neck, h(3, 3, 2.3)), 0.95 * K, 0.95 * K, turn(N, [0, 0, 1]), MEAT, { group: 62, tex: (o) => void (o.l -= 0.05) });
    p.ball(N, neck, h(0, -0.1, 3.8), hv(0.8, 0.9, 0.7), GORE, { group: 62, tex: () => GORE[0] });
    // was die Haken stehen ließen: ein Hautfetzen hängt ihm noch vom Kinn
    return;
  }
  p.ball(N, neck, h(-1.95, 1, 3.1), hv(1.9, 1.75, 1.3), GORE, { group: 63, tex: () => GORE[0] });
  p.ball(N, neck, h(-1.95, 1, 3.7), hv(1.25, 1.25, 0.9), BONE, { group: 64, tex: (o) => (q.off ? void (o.l -= 0.2) : Math.hypot(o.x / K, o.y / K) < 0.7 ? EYE : EYE_RIM) });
  // das andere ist zugenäht
  p.ball(N, neck, h(1.9, 1, 2.9), hv(1.8, 1.1, 1.4), HIDE, {
    group: 62,
    tex: (s) => {
      if (Math.abs(s.y / K) < 0.24) return THREAD;
      if (Math.abs(((s.x * 0.62 + 40) % 1) - 0.5) < 0.24 && Math.abs(s.y / K) < 0.85) return THREAD;
      s.l -= 0.06;
    },
  });
  // am Hals ein Strick, darunter fällt der Saum auf die Schultern
  p.ball(N, neck, v(0, 0.6, 2.6), v(5.3, 2, 5.6), HIDE, { group: 65, tex: (s) => (Math.abs(s.y / K) < 0.6 ? void ((s.ramp = WOOD), (s.l += Math.floor(s.x * 0.8 + s.z * 0.8 + 60) % 2 ? 0.1 : -0.12)) : hide(5)(s)) });
  // der Zipfel oben: zugebunden, hängt nach hinten
  let a = at(N, neck, h(0.4, 4.9, -1.4));
  const back = turn(N, [0.25, 0, -1]),
    side = turn(N, [1, 0, 0]);
  p.ball(N, neck, h(0.4, 5.2, -1.4), hv(1.5, 0.9, 1.5), WOOD, { group: 66 });
  for (let i = 0; i < 3; i++) {
    const u = Math.sin(q.wave * TAU - i * 0.9);
    const b = low(add(a, mul(norm(add(add(mul(back, 0.9), [0, 0.75 - i * 0.8, 0]), add(mul(q.wind, 0.7), mul(side, 0.3 * u)))), 2.3 * K)), 1);
    p.limb(a, b, (1.5 - i * 0.12) * K, (1.75 - i * 0.55) * K, turn(N, [0, 0, 1]), HIDE, { group: 67, tex: (t) => void (t.l += Math.sin(Math.atan2(t.nx, t.nz) * 4) > 0.5 ? -0.16 : 0.03) });
    a = b;
  }
}
/** Die Haut über dem Schädel: straff, eine Naht vom Zipfel bis zur Nase */
const hood = (s: Spot): Col | void => {
  const x = s.x / K,
    y = s.y / K;
  if (s.nz > -0.2 && Math.abs(x - 0.3 - 0.25 * Math.sin(y * 1.2)) < 0.3 && y > 0.6) return THREAD;
  if (s.nz > -0.2 && Math.abs(x - 0.3) < 1.1 && y > 0.6 && Math.floor(s.y * 0.7 + 40) % 2 === 0) s.l -= 0.2;
  if (s.nz < -0.1 && Math.abs(x) < 0.3) return THREAD;
  hide(1)(s);
};

/** Beine: Stiefel bis übers Knie, darüber Fleisch, ganz oben ein Rest Hose */
function legs(p: Puppet, B: Bones): void {
  for (const { s, left, j, k, a, T, front: f } of B.legs) {
    const gr = left ? 10 : 20;
    p.limb(j, k, 5.2 * K, 3.9 * K, f, MEAT, {
      group: gr,
      // (oben noch ein Rest Hose)
      tex: (o) => {
        if (o.t > 0.3 + 0.1 * Math.sin(Math.atan2(o.nx, o.nz) * 5 + s)) return flesh(s + 3, 0.02)(o);
        o.ramp = HOSE;
        if (Math.sin(Math.atan2(o.nx, o.nz) * 4 + o.t * 9) > 0.7) o.l -= 0.14;
      },
    });
    p.limb(mix(j, k, 0.74), k, 4.5 * K, 4.4 * K, f, BOOT, { group: gr + 1, tex: (o) => void (o.t < 0.3 ? (o.l += 0.12) : Math.abs(Math.sin(o.t * 7 + Math.atan2(o.nx, o.nz))) < 0.25 ? (o.l -= 0.14) : 0) });
    p.limb(k, a, 4.1 * K, 3.1 * K, f, BOOT, {
      group: gr + 1,
      tex: (o) => {
        // mit Strick umwickelt
        if (Math.abs((((o.t * 4.2 + Math.atan2(o.nx, o.nz) * 0.16) % 1) + 1) % 1 - 0.5) < 0.12) {
          o.ramp = WOOD;
          o.l += 0.05;
        } else if (noise(Math.floor(o.x * 0.7 + 30), Math.floor(o.y * 0.6 + 30)) > 0.8) o.ramp = GORE;
      },
    });
    p.ball(T, a, v(0, -0.7, 2), v(3.4, 2.7, 5.4), BOOT, { group: gr + 2, tex: (o) => void (o.nz > 0.72 ? ((o.ramp = IRON), (o.l += 0.08)) : 0) });
    p.box(T, a, v(0, -2.4, 1.8), v(3.2, 0.7, 5), APRON, { group: gr + 3 });
  }
}

/** Hängt den Leib an das Skelett in dieser Haltung. */
function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = GORE;
  const B = bones(q, BUILD);
  const { H, hip, C, waist, N, neck } = B;
  const fw = turn(C, [0, 0, 1]),
    side = turn(C, [1, 0, 0]);
  const worn = q.worn > 0;

  if (q.solo === 2) {
    // nur der Haken, im Flug: der Ring sitzt im Ursprung
    hook(p, rot(...q.gr), mul(q.gp, K), 1);
    return p;
  }
  if (q.solo === 1) return shed(p, q);
  if (q.solo === 5) return torn(p, q, B);

  legs(p, B);

  // ================================================================ Rumpf
  p.ball(H, hip, v(0, -0.6, 0), v(7.8, 4.8, 5.8), HOSE, { group: 1 });
  // die Schürze liegt vorn auf dem Bauch: bis hierher reicht sie an den Seiten
  const bib = (y0: number, w: number, under: (s: Spot) => Col | void) => (s: Spot): Col | void => {
    const x = s.x / K,
      y = s.y / K + y0;
    const half = w - Math.max(0, y - 8) * 0.55;
    if (s.nz < 0.05 || Math.abs(x) > half || y > 13.4 || (worn && y > 6.4 + 1.6 * Math.sin(x * 1.3) + x * 0.35)) return under(s);
    if (Math.abs(x) > half - 0.6 || y > 12.7) {
      s.ramp = APRON;
      return void (s.l += 0.16);
    }
    s.ramp = APRON;
    // (unter der Brust fiele der Latz sonst in ein schwarzes Loch)
    s.l += 0.24 * Math.max(0, -s.ny);
    return apron(x * K, y * K, s);
  };
  p.ball(C, waist, v(0, 2.6, 1.8), v(9.4, 6, 7.6), MEAT, { group: 2, tex: bib(2.6, 7.4, fan(0, 12, 1, 12)) });
  p.ball(C, waist, v(0, 10.4, 0.6), v(11.2, 6.9, 7.6), MEAT, { group: 2, tex: bib(10.4, 7.4, ribs) });
  for (const s of [1, -1]) {
    // Brustmuskeln: über den Latz hinaus zu sehen
    p.ball(C, waist, v(s * 5.4, 13, 4), v(5.4, 3.9, 4), MEAT, { group: 3, tex: bib(13, 7.4, fan(s * 5, 1, 2 + s, 8)) });
    // der Nacken: zwei Wülste vom Schädel zur Schulter
    p.limb(at(C, waist, v(s * 2.6, 17.6, 1.6)), at(C, waist, v(s * 11, 16.4, -1)), 3.6 * K, 3.2 * K, fw, MEAT, { group: 4, tex: flesh(6 + s, 0.05) });
  }
  // der Buckel und das Rückgrat
  p.ball(C, waist, v(0, 14, -3.6), v(9.6, 5.8, 5.6), MEAT, { group: 4, tex: fan(0, 9, 4, 13) });
  for (let i = 0; i < 6; i++) p.ball(C, waist, v(0, 17.6 - i * 3, -8.8 + (i > 2 ? (i - 2) * 1.1 : (2 - i) * 0.9)), v(1.3, 1.1, 1.2), SINEW, { group: 5 });
  // zwei Riemen halten den Latz
  if (!worn) for (const s of [1, -1]) p.limb(at(C, waist, v(s * 4, 13, 7.9)), at(C, waist, v(s * 5.6, 18.4, 2.6)), 0.95 * K, 0.95 * K, fw, APRON, { group: 6, tex: (o) => void (o.l += 0.14) });
  p.limb(at(C, waist, v(0, 14, 1)), at(N, neck, v(0, 2.4, 4.4)), 4.6 * K, 3.8 * K, fw, MEAT, { group: 4, tex: flesh(9, 0) });

  // ---- der Gürtel, daran Wetzstahl und Messer
  p.ball(C, waist, v(0, 0.2, 1.2), v(9.7, 6.4, 7.9), BOOT, { group: 7, clip: (_x, y) => Math.abs(y / K + 1.2) < 1.25, tex: (s) => void (Math.abs(s.x / K) < 1.5 && s.nz > 0.5 ? ((s.ramp = IRON), (s.l += 0.12)) : Math.floor(Math.atan2(s.nx, s.nz) * 5 + 40) % 4 === 0 ? (s.l += 0.16) : 0) });
  const off = shove(B, 0.6 * K);
  for (const [x, z, L, blade] of [[8.6, 3.4, 7.4, 0], [9.4, 0, 6, 1], [-8.8, 3, 6.6, 1]]) {
    const a = at(C, waist, v(x, -1.4, z));
    const u = Math.sin(q.wave * TAU + x);
    const d = norm(add([0, -1, 0], add(mul(q.wind, 0.35), mul(side, 0.1 * u + Math.sign(x) * 0.12))));
    const b = low(off(add(a, mul(d, 2.8 * K))), 1.2),
      c = low(off(add(b, mul(d, L * K))), 1.2);
    p.limb(a, b, 0.95 * K, 0.95 * K, fw, WOOD, { group: 8 });
    p.limb(b, c, (blade ? 1.15 : 0.7) * K, (blade ? 0.35 : 0.5) * K, fw, STEEL, { group: 9, tex: (o) => void (blade && o.t > 0.5 && noise(Math.floor(o.y + x), 3) > 0.5 ? (o.ramp = GORE) : (o.l += 0.06)) });
  }

  // ---- unten die Schürze: ein steifes Stück Leder bis übers Knie
  {
    const xs = worn ? [-6.4, -2.4, 1.4] : [-6.8, -2.4, 2.4, 6.8];
    const lanes = xs.map((x, i) => drape(q, at(C, waist, v(x, -1.2, 8.8 - Math.abs(x) * 0.32)), worn ? 2 + (i & 1) : 4, 3.9, x * 0.2 + 1, fw, side, 0.55, off));
    for (let j = 0; j + 1 < lanes.length; j++) {
      const A = lanes[j],
        D = lanes[j + 1],
        n = Math.min(A.length, D.length) - 1;
      for (let i = 0; i < n; i++)
        p.skin(A[i], A[i + 1], D[i], D[i + 1], [0, 0, 0], 0, APRON, {
          group: 12,
          clip: worn && i === n - 1 ? (u, w) => u < 0.3 + 0.7 * noise(Math.floor((j + w) * 4), 3) : undefined,
          tex: (t) => {
            const x = (xs[j] + (xs[j + 1] - xs[j]) * t.y) * K,
              y = -(i + t.x) * 3.9 * K - 8;
            if (t.z < 0) t.l -= 0.12;
            if (!worn && ((i === n - 1 && t.x > 0.86) || (j === 0 && t.y < 0.12) || (j === lanes.length - 2 && t.y > 0.88))) return void (t.l += 0.16);
            return apron(x, y, t);
          },
        });
    }
  }

  // ================================================================ Kopf
  head(p, q, N, neck, worn);
  if (q.shells === 1) {
    // das Beil zwischen den Zähnen: beide Hände hat er an der Kette
    cleaver(p, times(N, rot(90, 0, 5)), at(N, neck, v(-13.6, -2.4, 11.6)));
  }

  // ================================================================ Arme
  for (const { s, left, sh, e, hand, M } of B.arms) {
    const gr = left ? 70 : 90;
    p.ball(C, sh, v(0, 0.3, 0), v(5, 5, 5), MEAT, { group: gr, tex: fan(-s * 1, -5, 8 + s, 9) });
    p.limb(sh, e, 4.1 * K, 3.1 * K, fw, MEAT, { group: gr, tex: flesh(11 + s) });
    p.limb(e, hand, 3.7 * K, 2.4 * K, fw, MEAT, { group: gr + 1, tex: flesh(13 + s) });
    p.ball(M, e, [0, 0, -1.2 * K], v(1.8, 2.2, 2.2), SINEW, { group: gr, tex: (o) => void (o.l -= 0.2) });
    p.ball(M, hand, v(0, 1, 0), v(3.3, 3.1, 3.2), MEAT, { group: gr + 2, tex: (o) => void (o.l -= 0.06) });
    for (const x of [-2.1, -0.7, 0.7, 2.1]) p.ball(M, hand, v(x, 2.6 - Math.abs(x) * 0.2, 1.5), v(0.92, 1.35, 1.7), MEAT, { group: gr + 3 + (x > 0 ? 1 : 0), tex: (o) => (o.ny > 0.55 && o.nz > 0.05 ? SINEW[3] : void (o.l += 0.05)) });
    p.limb(at(M, hand, v(-s * 2.6, 0, 1.2)), at(M, hand, v(-s * 1, 2, 3.2)), 1.05 * K, 0.85 * K, fw, MEAT, { group: gr + 5 });
    if (left) {
      // der Rest der Kette, um den Unterarm gewickelt: vier Windungen, dazwischen quillt das Fleisch
      p.limb(mix(e, hand, 0.16), mix(e, hand, 0.84), 4.15 * K, 3.2 * K, fw, IRON, {
        group: 100,
        tex: (o) => {
          const y = o.t * 4 + Math.atan2(o.nx, o.nz) * 0.16 + 4;
          const u = y % 1;
          if (u < 0.34) return MEAT[u < 0.16 ? 0 : 1];
          const link = Math.floor(Math.atan2(o.nx, o.nz) * 2.1 + Math.floor(y) * 0.5 + 40) % 2;
          o.l += (link ? 0.16 : -0.14) + (u > 0.8 ? -0.14 : 0.05);
        },
      });
    } else p.limb(mix(e, hand, 0.34), mix(e, hand, 0.84), 3.7 * K, 3.1 * K, fw, BOOT, { group: gr + 6, tex: (o) => void (Math.abs((o.t * 3) % 1 - 0.5) < 0.16 ? ((o.ramp = IRON), (o.l += 0.1)) : 0) });
  }
  const fist = B.arms[0].hand,
    other = B.arms[1].hand;

  // ================================================================ Das Beil, die Kette, der Haken
  if (q.shells !== 1) cleaver(p, B.G, B.g);
  // hier läuft die Kette hinaus, wenn der Haken fliegt (ai/flayer.ts): aus der Hand, die weiter vorn zupackt
  const first = q.stowed === 1 && q.shells === 1 && other[2] > fist[2] ? other : fist;
  p.muzzle = first;
  const start = at(B.arms[0].M, fist, v(0, 1.4, 0));
  if (q.stowed === 0 || q.stowed === 3) {
    // er hängt einfach aus der Faust (3 = der Haken ist abgerissen)
    const u = Math.sin(q.wave * TAU),
      d = norm(add([0, -1, 0], add(mul(q.wind, 0.9), mul(side, 0.16 * u))));
    const e = low(add(start, mul(d, DANGLE * K)), 1);
    chain(p, start, e, 0, 110);
    if (q.stowed === 0) hook(p, along(add(e, d), e, norm(add(fw, mul(side, -0.6)))), low(e, 9 * HK), 112);
  } else if (q.stowed === 2) {
    const e = mul(q.lp, K);
    chain(p, start, e, q.lr[2], 110);
    hook(p, along([0, 0, 0], norm(sub(start, e)), rotY(q.lr[0])), e, 112);
  } else if (q.shells === 1) {
    // Hand über Hand: zwischen den Fäusten ist sie straff, dahinter fällt sie auf einen Haufen
    const last = first === fist ? other : fist;
    chain(p, first, last, 0.6, 110);
    const heap = mul(q.lp, K);
    chain(p, last, heap, 2, 114);
    for (let i = 0; i < 3; i++) {
      const c = add(heap, v(2.4 * Math.sin(i * 2.4), 0.9 + i * 0.8, 2.4 * Math.cos(i * 2.4)));
      p.ball(rot(i * 50, 10, 6), c, [0, 0, 0], v(4.6 - i * 0.7, 1, 3.8 - i * 0.6), IRON, { group: 116 + i, clip: (x, _y, z) => Math.hypot(x, z) > 2.4 * K, tex: (o) => void (Math.floor(Math.atan2(o.x, o.z) * 2.4 + 20) % 2 ? (o.l += 0.16) : (o.l -= 0.14)) });
    }
  }
  if (q.fire === 1) {
    // der Haken kreist: sein Schweif steht als Bogen über ihm in der Luft
    for (let i = 0; i <= 12; i++) {
      const w = q.lr[1] + 105 - i * 8;
      p.smear.push([mul(mix(orbit(w), q.hl, 0.24), K), mul(mix(orbit(w), q.hl, -0.1), K)]);
    }
    p.smearCols = HOOK_SMEAR;
  } else if (q.fire === 2) {
    // ... oder er selbst dreht sich mit ihm
    const e = mul(q.lp, K);
    for (let i = 0; i <= 12; i++) {
      const M = rot(84 - i * 6.4, 0, 0);
      p.smear.push([turn(M, mul(e, 0.8)), turn(M, mul(e, 1.1))]);
    }
    p.smearCols = HOOK_SMEAR;
  } else if (q.fire === 3) {
    // die eigene Kette hat ihn eingewickelt
    const band = (c: V3, r: V3, tilt: number, g: number): void => p.ball(times(C, rot(0, 0, tilt)), waist, c, r, IRON, { group: g, clip: (_x, y) => Math.abs(y) < 1.25 * K, tex: (o) => void (Math.floor(Math.atan2(o.nx, o.nz) * 5 + 40) % 2 ? (o.l += 0.2) : (o.l -= 0.2)) });
    band(v(0, 8, 0.8), v(12.2, 9, 8.8), 12, 112);
    band(v(0, 12.4, 0.6), v(13, 9, 9), -9, 113);
    p.limb(at(N, neck, v(-3.4, 1, 5.8)), at(N, neck, v(3.4, 0.4, 5.8)), 1.3 * K, 1.3 * K, fw, IRON, { group: 114, tex: (o) => void (Math.floor(o.t * 5) % 2 ? (o.l += 0.18) : (o.l -= 0.16)) });
    p.ball(N, neck, v(0, 0.7, 2.4), v(6, 5.6, 6.2), IRON, { group: 114, clip: (_x, y) => Math.abs(y) < 1.3 * K, tex: (o) => void (Math.floor(Math.atan2(o.nx, o.nz) * 4 + 40) % 2 ? (o.l += 0.2) : (o.l -= 0.2)) });
    hook(p, times(C, rot(-20, 0, 150)), at(C, waist, v(-3.2, 5.6, 11)), 115);
  } else if (q.fire === 4) {
    // Stahl auf Stahl: es sprüht
    const o = mul(q.lp, K);
    p.sparks = SPARKS;
    for (let i = 0; i < 9; i++) {
      const a = noise(i, Math.floor(q.wave * 9)) * TAU,
        d = (1.5 + 6 * noise(i, 5)) * K;
      p.drops.push({ at: add(o, [Math.cos(a) * d, Math.sin(a) * d * 0.6 - 2, 3 * K + 2 * noise(i, 8)]), size: i % 3 ? 1 : 2 });
    }
  }

  // ================================================================ Die Haken im Buckel – und was daran hängt
  const XS = [-10.6, -3.8, 3.8, 10.6];
  for (const x of XS) {
    const z = -3.4 + Math.abs(x) * 0.14,
      y = 18.4 - Math.abs(x) * 0.12;
    const P = [v(x, y - 2, z), v(x * 1.02, y + 2, z + 0.6), v(x * 1.04, y + 4.2, z - 1.4), v(x * 1.04, y + 2.8, z - 4.4), v(x * 1.02, y + 0.2, z - 5.6)].map((o) => at(C, waist, o));
    for (let i = 0; i < 4; i++) p.limb(P[i], P[i + 1], 0.8 * K, (i === 3 ? 0.35 : 0.8) * K, side, STEEL, { group: 120, tex: (t) => void (i ? (t.l += 0.06) : (t.ramp = GORE)) });
  }
  if (!worn) {
    const back = mul(fw, -1);
    // (liegt er auf dem Bauch, bleibt der Balg auf seinem Rücken liegen)
    const flat = Math.max(0, 0.7 - Math.abs(C[1][1])) * 1.5;
    const down: V3 = mix([0, -1, 0], add([0, -0.5, 0], mul(C[1], -1)), Math.min(1, flat));
    const tops = [-12.4, -5.6, 0, 5.6, 12.4].map((x) => at(C, waist, v(x, 19.6 - Math.abs(x) * 0.24, -10.2 + Math.abs(x) * 0.26)));
    const lanes = tops.map((a, i) => drape(q, a, 6, i & 1 ? 5 : 4.6, i * 0.8, add(back, mul(side, (i - 2) * 0.12)), side, 0.8, off, down));
    pelt(p, lanes, [TAWNY, HIDE, HIDE, ASHEN], 130, 5, { x: 2, y: 2 });
    for (const s of [1, -1]) sleeve(p, q, at(C, waist, v(s * 13, 17, -5)), side, s, 131);
  } else {
    // Fetzen sind an den Haken geblieben
    for (const [x, n] of [[-10.8, 2], [3.9, 1]]) {
      const a = at(C, waist, v(x, 18.4, -7.6));
      const l = [0, 1].map((i) => drape(q, add(a, mul(side, (i * 3.4 - 1.7) * K)), n, 3.4, x + i, mul(fw, -1), side, 0.9, off));
      pelt(p, l, [HIDE], 130, x, null, 1);
    }
  }

  // ================================================================ Schweif, Funken, Wunden
  if (q.trail) {
    for (let i = 0; i <= 10; i++) {
      const w = between(q.trail, q, i / 10);
      const o = bones(w, BUILD);
      p.smear.push([at(o.G, o.g, v(0, -5, 5)), at(o.G, o.g, v(0, -7, 22))]);
    }
    p.smearCols = CUT_SMEAR;
  }
  const hit = at(C, waist, v(-3, 9, 7.4));
  if (q.hurt > 0) {
    p.wounds.push({ at: hit, r: q.hurt * 1.2 });
    if (q.hurt > 3) p.wounds.push({ at: at(C, waist, v(5, 12, 6)), r: q.hurt * 0.9 }, { at: at(C, waist, v(-3, 10, -8)), r: q.hurt * 0.9 });
  }
  if (q.spray > 0 && !p.sparks) spray(p, C, hit, q.spray, 26);
  return p;
}
const rotY = (yaw: number): V3 => rot(yaw, 0, 0)[2];
/** Die Bahn, auf der er den Haken über dem Kopf kreisen lässt: vorn tief, hinten hoch, damit man sie von vorn als Bogen sieht */
const PIVOT: V3 = [8, 46, 5];
const orbit = (deg: number): V3 => {
  const a = (deg / 360) * TAU;
  return [PIVOT[0] + 29 * Math.sin(a), PIVOT[1] + 6 - 9 * Math.cos(a), PIVOT[2] + 29 * Math.cos(a)];
};
/** An der Seite treten die Rippen durch */
const ribs = (s: Spot): Col | void => {
  const a = Math.abs(Math.atan2(s.nx, s.nz));
  const y = s.y / K;
  if (a > 0.7 && a < 2.3 && y < 3.4) {
    const r = (((y * 0.42 + a * 0.5) % 1) + 1) % 1;
    if (r < 0.3) {
      s.ramp = SINEW;
      return void (s.l -= 0.04);
    }
    if (r < 0.44) return void (s.l -= 0.2);
  }
  fan(0, 9, 3, 11)(s);
};

/** Der Balg allein: er ist ihm vom Buckel gerissen und segelt davon */
function shed(p: Puppet, q: Pose): Puppet {
  const M = rot(...q.gr),
    o = mul(q.gp, K);
  const n = 5;
  // slide = wie sehr er zusammenfällt (0 = gespannt wie ein Segel, 1 = ein Haufen)
  const lanes = [-2, -1, 0, 1, 2].map((x) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n;
      const w = Math.sin(q.wave * TAU - u * 5 + x * 0.7);
      const c: V3 = [x * (6.4 - 2.2 * q.slide * Math.sin(u * 3)), (0.5 - u) * 27 * (1 - 0.42 * q.slide), 3.4 * w * (1 - 0.4 * q.slide) - 2.4 * Math.cos(x * 0.8) * (1 - q.slide)];
      return low(at(M, o, v(...c)), 1 + q.slide * K * (2.2 + 2.6 * Math.sin(x * 2.1 + u * 9) + (x === 0 ? 1.6 : 0)));
    }),
  );
  pelt(p, lanes, [TAWNY, HIDE, HIDE, ASHEN], 1, 5, { x: 2, y: 1.7 });
  const flat: Pose = { ...q };
  for (const s of [1, -1]) sleeve(p, flat, lanes[s > 0 ? 4 : 0][0], turn(M, [1, 0, 0]), s, 3);
  // oben die Haube, leer (steckt der Kopf noch darin, ist sie bei ihm geblieben)
  if (q.solo !== 1) return p;
  const N = times(M, rot(0, 62 * q.slide, 0)),
    c = low(at(M, o, v(0, 15.6 - 3 * q.slide, 1)), (3 + 1.6 * q.slide) * K);
  p.ball(N, c, [0, 0, 0], v(4.4, 4.6, 3.4 - 0.6 * q.slide), HIDE, {
    group: 4,
    tex: (s) => {
      const x = s.x / K,
        y = s.y / K;
      if (s.nz > 0 && Math.hypot(x + 1.9, y - 0.6) < 1.4) return GORE[0];
      if (s.nz > 0 && Math.hypot(x / 2.4, (y + 2.4) / 1.1) < 1) return GORE[0];
      return hood(s);
    },
  });
  return p;
}

/** Er platzt: die Beine stehen noch einen Augenblick, alles darüber regnet herab. slide = wie weit (0..1) */
function torn(p: Puppet, q: Pose, B: Bones): Puppet {
  const t = q.slide * 13;
  const { H, hip } = B;
  legs(p, B);
  p.ball(H, hip, v(0, -0.6, 0), v(7.8, 4.8, 5.8), HOSE, { group: 1 });
  p.ball(H, hip, v(0, 2, 0.4), v(8, 3.6, 6), GORE, { group: 2, tex: (s) => void (s.ny > 0.5 && noise(Math.floor(s.x * 0.5 + 30), Math.floor(s.z * 0.5 + 30)) > 0.6 ? ((s.ramp = MEAT), (s.l += 0.1)) : 0) });
  for (let i = 0; i < 3; i++) p.ball(H, hip, v(0.4 * i, 5 + i * 2.4, -2.4 - i * 0.5), v(1.5, 1.2, 1.5), SINEW, { group: 3 });
  // Rippen, Brocken, Knochen
  const T = Math.max(0, t);
  for (let i = 0; i < 15; i++) {
    const a = noise(i, 11) * TAU,
      u = 1.8 + 3.8 * noise(i, 4);
    const f = toss(v(6 * Math.sin(a), 30 + 14 * noise(i, 6), 5 * Math.cos(a)), [Math.sin(a) * u, 4 + 7 * noise(i, 9), Math.cos(a) * u * 0.7 - 0.6], 2, T);
    const M = rot(i * 47 + 60 * f.k * (i & 1 ? 1 : -1), i * 31 + 300 * f.k, 0);
    if (i % 5 === 4) p.limb(at(M, f.at, v(0, 0, -3.4)), at(M, f.at, v(0, 0, 3.4)), 1.1 * K, 0.8 * K, [0, 1, 0.1], SINEW, { group: 20 + i, tex: (s) => void (s.t < 0.3 ? (s.ramp = GORE) : 0) });
    else p.ball(M, f.at, [0, 0, 0], v(1.6 + 2 * noise(i, 2), 1.3 + 1.2 * noise(i, 3), 1.8 + 1.6 * noise(i, 5)), i % 3 ? MEAT : GORE, { group: 20 + i, tex: (s) => void (Math.sin(s.x * 1.6 + i) > 0.6 ? (s.l -= 0.16) : noise(Math.floor(s.x), Math.floor(s.y + i)) > 0.86 ? (s.ramp = SINEW) : 0) });
  }
  // die Brust: ein Fass aus Rippen
  {
    const f = toss(v(1, 38, -2), [2.4, 6.6, -4], 7, T),
      M = rot(-30 * f.k, -96 * f.k, 24 * f.k);
    p.ball(M, f.at, [0, 0, 0], v(10, 7.4, 7.4), MEAT, { group: 40, tex: (s) => (s.ny < -0.45 ? GORE[noise(Math.floor(s.x), Math.floor(s.z)) > 0.6 ? 2 : 0] : ribs(s)) });
    for (const s of [1, -1]) p.ball(M, f.at, v(s * 10, 3, 0), v(3.4, 3.6, 3.6), GORE, { group: 41, tex: (o) => (Math.hypot(o.y / K, o.z / K) < 1.2 ? SINEW[4] : void 0) });
  }
  // die Arme: der linke noch mit der Kette darum
  for (const s of [1, -1]) {
    const f = toss(v(s * 16, 36, 0), [s * 3.9, 8.4 + 1.6 * s, s * 1.6 - 0.6], 3.4, T);
    const M = rot(s * 60 + 70 * f.k, 260 * f.k, 0);
    const e = f.at,
      sh = low(at(M, e, v(0, 4, -10)), 3.4 * K),
      hand = low(at(M, e, v(0, 4.6, 10)), 2.8 * K);
    p.ball(M, sh, [0, 0, 0], v(4.6, 4.6, 4.4), MEAT, { group: 50 + s, tex: (o) => (o.nz < -0.5 ? (Math.hypot(o.x, o.y) < 1.5 * K ? SINEW[4] : GORE[o.nz < -0.8 ? 1 : 2]) : fan(0, -5, s, 8)(o)) });
    p.limb(sh, e, 3.9 * K, 3 * K, [0, 1, 0.1], MEAT, { group: 50 + s, tex: flesh(4 + s, 0.05) });
    p.limb(e, hand, 3.6 * K, 2.4 * K, [0, 1, 0.1], MEAT, { group: 50 + s, tex: flesh(7 + s) });
    p.limb(mix(e, hand, 0.2), mix(e, hand, 0.82), 4 * K, 3.1 * K, [0, 1, 0.1], s > 0 ? IRON : BOOT, { group: 52 + s, tex: (o) => (s > 0 && (o.t * 4) % 1 < 0.34 ? MEAT[1] : void (o.l += Math.floor(Math.atan2(o.nx, o.nz) * 2.1 + Math.floor(o.t * 4) * 0.5 + 40) % 2 ? 0.14 : -0.1)) });
    p.ball(M, hand, v(0, 0, 0.8), v(3.2, 2.8, 3.2), MEAT, { group: 54 + s });
    for (const x of [-1.8, 0, 1.8]) p.ball(M, hand, v(x, 1, 3.2), v(0.95, 1.2, 1.7), MEAT, { group: 56 + s });
  }
  // der Kopf
  {
    const f = toss(v(0, 50, 8), [-2.6, 9.4, 3], 4.6, T);
    const M = rot(-40 - 130 * f.k, 430 * f.k, 20 * f.k);
    head(p, { ...q, slide: 0.9, off: 1, wind: [0, 0.4 * (1 - f.k), 0], wave: f.k * 2 }, M, at(M, f.at, v(0, -3.6, -6)), q.worn > 0);
  }
  // das Beil überschlägt sich und steckt
  {
    const f = toss(v(-18, 34, 6), [-2.8, 12.4, 0.8], 8.4, T);
    cleaver(p, rot(-64, 86 - 720 * (1 - f.k), 0), at(rot(-64, 86 - 720 * (1 - f.k), 0), f.at, v(0, 0, -13)));
  }
  // zuletzt sinkt der Balg herab und deckt ihn halb zu
  if (!q.worn) {
    const u = Math.min(1, T / 12);
    shed(p, { ...q, fire: 0, gp: [6 - 10 * u, 46 + 22 * Math.sin(u * 2.6) - 58 * u * u, -8 + 4 * u], gr: [30 - 60 * u, -76 * Math.min(1, u * 1.3), 10], slide: Math.max(0, u * 1.6 - 0.6), wave: u * 1.4 });
  }
  if (t > 0.2 && t < 6) spray(p, H, add(hip, v(0, 9, 0)), 0.5 + t * 0.28, 30);
  p.muzzle = hip;
  return p;
}

// ---------------------------------------------------------------- Bewegungen

/** Breitbeinig, vornübergebeugt, die Arme bis fast zum Boden: so steht er da – und darauf beruht alles andere */
const loom = (...o: Part[]): Pose =>
  pose(
    {
      hip: [0, 22.8, -3],
      hr: [0, 8, 0],
      cr: [0, 20, 0],
      nr: [0, -24, 0],
      fl: [8.6, 4, 3.4],
      fr: [-8.6, 4, -2.6],
      tl: [24, 0, 0],
      tr: [-28, 0, 0],
      kl: [0.8, 0, 1],
      kr: [-0.8, 0, 1],
      al: 0,
      ar: 1,
      gm: 1,
      gp: [-18, 1.6, 7],
      gr: [-24, 24, 60],
      hl: [18.6, 20, 9],
      hd: [-19, 16, 8],
      el: [1, -0.1, -0.7],
      er: [-1, -0.1, -0.7],
      lp: [18, 2, -18],
      lr: [180, 0, 3],
      wind: [0, 0, -0.15],
      slide: 0.1,
    },
    ...o,
  );

const TREAD = [
  [0, 13, 5, -18],
  [0.1, 9.5, 4, 0],
  [0.36, -1.6, 4, 0],
  [0.52, -9, 4.6, 14],
  [0.62, -12.6, 8, 36],
  [0.76, -4, 11.5, 22],
  [0.9, 8.6, 9.6, -8],
];
/** Er stampft heran, das Beil schwingt neben dem Knie, und der Haken schleift hinter ihm her */
const trudge = (ph: number, k = 1): Pose => {
  const L = loop(TREAD, ph),
    R = loop(TREAD, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.08) * 2 * TAU),
    d = Math.cos((ph - 0.16) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  const lift = (y: number): number => 4 + (y - 4) * (0.6 + 0.4 * k);
  return loom({
    hip: [2 * w, 23 - 1.3 * c, -1.6],
    hr: [-11 * s * k, 10, 5 * w],
    cr: [17 * s * k, 21 + 2.4 * c, -8 * w],
    nr: [-8 * s * k, -27 - 2.4 * c, 5 * w],
    fl: [7.4, lift(L[1]), L[0] * k],
    fr: [-7.4, lift(R[1]), R[0] * k],
    tl: [16, L[2] * k, 0],
    tr: [-16, R[2] * k, 0],
    gp: [-17.4, 2.4 - 0.8 * d, 7 + 7 * s * k],
    gr: [-24, 30 - 24 * s * k, 60],
    hl: [18.4, 17.6 + 1.4 * d, 1 - 8 * s * k],
    stowed: 2,
    lp: [19 + 2 * w, 2 + 1.2 * Math.max(0, c), -19 - 4 * s * k],
    lr: [170 + 16 * w, 0, 2.4],
    slide: 0.24 + 0.16 * c,
    wind: [0.14 * w, 0.12, -0.55 * k],
    wave: ph * 2,
  });
};

/** Er wetzt: das Beil liegt quer vor dem Bauch, die Schneide nach oben, und der Schaft des Hakens fährt darüber (u = 0..1 vom Griff zur Spitze) */
const whet = (u: number, hot: boolean): Part => ({
  gp: [-8, 9.4, 14.6],
  gr: [80, 6, 180],
  er: [-1, -0.5, 0.2],
  el: [1, 0.2, 0],
  hl: [1 + 13 * u, 34.4 - 1.6 * u, 22],
  stowed: 2,
  lp: [0.4 + 13 * u, 31.6 - 1.6 * u, 22.6],
  lr: [150, 0, 0],
  fire: hot ? 4 : 0,
});
/** Wache: 0–3 er atmet schwer, 4 und 5 er wetzt sein Beil am Haken */
const guard = (f: number): Pose => {
  const b = [0, 0.55, 1, 0.5, 0.2, 0.4][f];
  const o: Part = { hip: [0, 22.8 + b * 0.5, -3], cr: [0, 20 - b * 3, 0], nr: [0, -24 + b, 0], hl: [18.6, 20 + b * 1.1, 9], wave: b * 0.3, slide: 0.1 + 0.2 * b, wind: [0.1 * b, 0, -0.1] };
  if (f === 4) return loom(o, whet(0.15, false), { nr: [6, 0, 4] });
  if (f === 5) return loom(o, whet(0.95, true), { nr: [-6, 2, -4], slide: 0.5 });
  return loom(o);
};
/** ... und beim Gehen, wenn er noch weit weg ist */
const sharpen = (ph: number): Pose => {
  const q = trudge(ph, 0.86);
  const u = (ph * 2) % 1;
  return pose(q, whet(u < 0.62 ? u / 0.62 : 1 - (u - 0.62) / 0.38, u > 0.08 && u < 0.6), { cr: [q.cr[0] * 0.5, 17, q.cr[2]], nr: [-6 + 12 * u, -16, 5 - 10 * u], slide: 0.5 });
};

/** Im Bogen heran, eine Flanke voraus: near = +1 der Spieler steht links von ihm (dort pendelt der Haken), −1 rechts (dort droht das Beil) */
const flank = (ph: number, near: 1 | -1): Pose => {
  const L = loop(TREAD, ph),
    R = loop(TREAD, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.08) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  const ux = 0.7 * near,
    uz = 0.28;
  const o: Part = {
    hip: [1.8 * w, 22.4 - 1.2 * c, -2],
    hr: [6 * near, 8, 4 * w - 3 * near],
    nr: [near * 56, -14 - 2 * c, near * 8],
    fl: [8 + ux * L[0], 4 + (L[1] - 4) * 0.8, 1.6 + uz * L[0]],
    fr: [-8 + ux * R[0], 4 + (R[1] - 4) * 0.8, -1 + uz * R[0]],
    tl: [24 + 12 * near, L[2] * 0.7, 0],
    tr: [-24 + 12 * near, R[2] * 0.7, 0],
    slide: 0.4 + 0.2 * c,
    wave: ph * 2,
  };
  if (near > 0)
    return loom(o, {
      cr: [16 + 6 * s, 18 + 2 * c, -4 * w],
      gp: [-19, 17 + c, -5],
      gr: [-66, -58 + 6 * s, 62],
      er: [-1, -0.2, -0.6],
      hl: [27, 27 + 1.6 * c, 12],
      el: [0.6, -1, -0.2],
      // (er pendelt: weit hinaus, dicht heran)
      wind: [0.75 * Math.sin(ph * TAU * 2), 0, 0.3 * Math.cos(ph * TAU * 2) - 0.2],
    });
  return loom(o, {
    cr: [-20 + 5 * s, 19 + 2 * c, -4 * w],
    gp: [-22, 11 + c, 9],
    gr: [-78 + 8 * s, -26 + 5 * c, 74],
    er: [-0.6, -1, -0.2],
    hl: [18, 20, -9],
    stowed: 2,
    lp: [27 + 2 * w, 2 + Math.max(0, c), -15 - 2 * s],
    lr: [140 + 14 * w, 0, 2.6],
    wind: [0.5, 0.1, -0.3],
  });
};

/** Er dreht sich um sich selbst, tief geduckt, und der Haken schrammt im Kreis über den Boden (oben kreist er nur, wenn er gleich fliegt) */
const reel = (f: number, n = 6): Pose => {
  const u = f / n,
    k = f & 1 ? 1 : -1,
    b = Math.sin(u * TAU);
  return loom({
    hip: [1.4 * k, 18.6 + 0.8 * k, -2],
    hr: [6, 16, 8],
    cr: [18 + 8 * b, 26, 8],
    nr: [-30, -34, -8],
    fl: [9, k > 0 ? 8 : 4, 6 * k],
    fr: [-9, k > 0 ? 4 : 8, -6 * k],
    tl: [20, k > 0 ? 16 : 0, 0],
    tr: [-20, k > 0 ? 0 : 16, 0],
    gp: [-15, 12, 8],
    gr: [-40, -44, 60],
    hl: [28, 20, 2],
    el: [0.5, -0.6, -0.8],
    stowed: 2,
    lp: [47 - 3 * k, 2.4, -3 + 4 * b],
    lr: [90, 0, 2.6],
    fire: 4,
    slide: 0.8,
    wind: [1.1, 0.3 + 0.2 * b, -0.2],
    wave: u * 1.6,
  });
};

/** Er lauert: der Haken pendelt vor seinen Füßen */
const ready = (f: number): Pose => {
  const u = Math.sin((f / 4) * TAU),
    c = Math.cos((f / 4) * TAU);
  return loom({ hip: [0.8 * u, 21.6 + 0.4 * c, -3], cr: [3 * u, 21 - 1.5 * c, 0], nr: [-3 * u, -26, 3 * u], hl: [20, 25 + c, 13], el: [0.8, -0.6, -0.4], gp: [-18.6, 4 + 0.6 * c, 9], gr: [-34, 6 - 4 * c, 66], wind: [0.55 * u, 0, 0.25 * c], slide: 0.3 + 0.2 * c, wave: f * 0.25 });
};

// ---- Der Haken: erst kreist er über dem Kopf ...
const whirl = (f: number, n = 8): Pose => {
  // (andersherum als der Uhrzeiger: so läuft der Haken schon in die Richtung, in die er sich gleich mit ihm dreht)
  const deg = (-f / n) * 360,
    a = (deg / 360) * TAU;
  return loom({
    // der Leib hält dagegen
    hip: [-2.4 * Math.sin(a), 23.4, -3.4 - 1.6 * Math.cos(a)],
    hr: [8 * Math.sin(a), -2 - 5 * Math.cos(a), 5 * Math.sin(a)],
    cr: [8 * Math.sin(a), 0 - 5 * Math.cos(a), 6 * Math.sin(a)],
    nr: [-8 * Math.sin(a), -6 + 6 * Math.cos(a), -6 * Math.sin(a)],
    fl: [10, 4, 5],
    fr: [-10, 4, -4],
    gp: [-21.6, 10, 5],
    gr: [-62, -10 + 6 * Math.cos(a), 78],
    er: [-0.8, -1, -0.2],
    hl: PIVOT,
    el: [1, 0, 0.3],
    stowed: 2,
    lp: orbit(deg),
    lr: [deg - 90, deg, 0],
    fire: 1,
    slide: 0.8,
    wind: [0.6 * Math.cos(a), 0.25, -0.6 * Math.sin(a) - 0.2],
    wave: f / n,
  });
};
/** ... dann dreht er sich selbst einmal mit ihm herum, weit zurückgelehnt, wie ein Hammerwerfer (das Drehen besorgt bande.ts) */
const spin = (f: number, n = 5): Pose => {
  const u = f / (n - 1),
    k = f & 1 ? 1 : -1;
  return loom({
    hip: [0, 20.6, -6.6],
    hr: [-8, -16, 0],
    cr: [16, -12, 0],
    nr: [-8, 6, 0],
    fl: [5 + 2 * k, k > 0 ? 8 : 4, 8 - 2 * k],
    fr: [-7, k > 0 ? 4 : 8, 2 + 3 * k],
    tl: [10, k > 0 ? 14 : -10, 0],
    tr: [-30, k > 0 ? -6 : 16, 0],
    gp: [-19, 7, -9],
    gr: [-128, -8, 80],
    er: [-1, -0.2, -0.8],
    hl: [6, 33 - 4 * u, 21],
    el: [0.6, -1, 0],
    stowed: 2,
    lp: [9 - 5 * u, 40 - 13 * u, 45 + 3 * u],
    lr: [60, 0, 1.4],
    fire: 2,
    slide: 1,
    wind: [1, 0.35, -0.5],
    wave: u * 1.5,
  });
};
/** ... und lässt los: der ganze Arm fliegt hinterher (ab hier zeichnet das Spiel Kette und Haken, bis er ihn wiederhat) */
const HURL = loom({ hip: [0, 20.4, 3], hr: [-22, 14, 0], cr: [-26, 20, 0], nr: [44, -30, 0], fl: [7, 4, 14], fr: [-9, 6, -10], tl: [8, -6, 0], tr: [-34, 34, 0], gp: [-19, 8, -8], gr: [-130, 0, 76], er: [-1, -0.2, -0.8], hl: [15, 40, 29], el: [0.8, -0.8, 0], stowed: 1, slide: 1, wind: [0.2, 0.4, -1], wave: 0.3 });
const AIMED = loom({ hip: [0, 20.8, 2], hr: [-18, 12, 0], cr: [-20, 19, 0], nr: [36, -28, 0], fl: [7, 4, 13], fr: [-9, 5, -9], tl: [8, 0, 0], tr: [-34, 26, 0], gp: [-19, 5, -2], gr: [-96, 14, 76], er: [-1, -0.2, -0.8], hl: [15, 36, 27], el: [0.9, -0.9, 0], stowed: 1, slide: 0.6, wind: [0.1, 0.1, -0.4], wave: 0.6 });
/** Das Beil nimmt er zwischen die Zähne, dann hat er beide Hände frei */
const BITE = loom({ hip: [0, 21, 0], hr: [-24, 8, 0], cr: [-16, 15, 0], nr: [34, -18, 0], fl: [7, 4, 11], fr: [-9, 4, -9], tl: [6, -6, 0], tr: [-40, 0, 0], ar: 0, shells: 1, hl: [9, 32, 26], hd: [-5, 35, 20], el: [0.7, -1, 0], er: [-1, -0.6, 0], stowed: 1, lp: [2, 1, 6], slide: 0.7, wind: [0, 0.1, -0.2], wave: 0.8 });

/** Er holt ein, Hand über Hand, die Fersen in den Boden gestemmt. strain = wie sehr sich der am anderen Ende wehrt */
const haul = (ph: number, strain: number): Pose => {
  // je eine Hand zieht (nach hinten), während die andere vorgreift
  const reach = (u: number): V3 => {
    u -= Math.floor(u);
    const pull = u < 0.6;
    const k = pull ? u / 0.6 : 1 - (u - 0.6) / 0.4;
    const e = k * k * (3 - 2 * k);
    return [3.4 - 3 * e, 30 - 3.4 * e + (pull ? 0 : 5 * Math.sin(((u - 0.6) / 0.4) * Math.PI)), 25 - 21 * e];
  };
  const a = reach(ph),
    b = reach(ph + 0.5);
  const s = Math.sin(ph * TAU),
    jerk = Math.cos(ph * 2 * TAU);
  return loom({
    hip: [-1, 18.4 + 1.4 * (1 - strain), -5 - 4 * strain - 1.2 * jerk * strain],
    hr: [-46 + 6 * s, -8 * strain, 10 * strain],
    cr: [20 + 15 * s, 8 - 9 * strain, 6 * strain],
    nr: [24 - 14 * s, -2, -10 * strain],
    fl: [7.6, 4.4, 13],
    fr: [-10, 4, -6],
    tl: [-4, -14 * strain, 0],
    tr: [-64, 0, 0],
    kl: [0.5, 0, 1],
    kr: [-0.6, 0, 1],
    ar: 0,
    shells: 1,
    stowed: 1,
    hl: [a[0] + 2.4, a[1], a[2]],
    hd: [b[0] - 3.4, b[1], b[2]],
    el: [0.9, -0.8, -0.2],
    er: [-1, -0.7, -0.2],
    lp: [-13, 1, 5],
    slide: 0.7,
    wind: [0.1 * s, 0.1, 0.3 * jerk],
    wave: ph * 2,
  });
};

// ---- Reißt die Kette, zieht er sich selbst um: er sitzt da, schüttelt den Kopf und stemmt sich wieder hoch
const LAP: Part = { al: 0, ar: 1, gm: 1, stowed: 3 };
const RUMP: Pose[] = [
  loom({ ...LAP, hip: [0, 21, -9], hr: [0, -26, 0], cr: [0, -14, 0], nr: [0, 16, 0], fl: [8.6, 5, 9], fr: [-8.6, 9, 11], tl: [20, -24, 0], tr: [-20, -34, 0], hl: [20, 48, 12], el: [1, 0, 0], gp: [-20, 16, 9], gr: [-40, -50, 60], slide: 1, wind: [0, 0.6, 1], wave: 0.1 }),
  loom({ ...LAP, hip: [0, 14, -15], hr: [0, -44, 0], cr: [0, 4, 0], nr: [0, 14, 0], fl: [9, 14, 9], fr: [-9, 18, 10], tl: [20, -50, 0], tr: [-20, -58, 0], hl: [23, 40, -4], el: [1, 0, -0.4], gp: [-22, 15, 8], gr: [-60, -70, 60], slide: 1, wind: [0, 1.2, 0.8], wave: 0.3 }),
  loom({ ...LAP, hip: [0, 6.8, -16], hr: [0, -24, 0], cr: [0, 26, 0], nr: [0, 12, 0], fl: [11, 13, 11], fr: [-11, 10, 12], tl: [24, -52, 0], tr: [-24, -44, 0], hl: [23, 7, -18], el: [1, 0.2, -0.8], gp: [-19, 1, 4], gr: [-70, 20, 74], slide: 0.8, wind: [0, 1.3, 0], wave: 0.5 }),
  loom({ ...LAP, hip: [0, 6.4, -16], hr: [0, -20, 0], cr: [0, 30, 0], nr: [38, 4, 10], fl: [12, 4.6, 11], fr: [-12, 4.6, 12], tl: [30, -50, 0], tr: [-30, -46, 0], hl: [22, 4, -13], el: [1, 0.2, -0.8], gp: [-19, -2, 7], gr: [-70, 14, 78], slide: 0.4, wind: [0.4, 0, 0.1], wave: 0.65 }),
  loom({ ...LAP, hip: [0, 6.4, -16], hr: [0, -20, 0], cr: [0, 30, 0], nr: [-38, 4, -10], fl: [12, 4.6, 11], fr: [-12, 4.6, 12], tl: [30, -50, 0], tr: [-30, -46, 0], hl: [22, 4, -13], el: [1, 0.2, -0.8], gp: [-19, -2, 7], gr: [-70, 14, 78], slide: 0.4, wind: [-0.4, 0, 0.1], wave: 0.8 }),
  // (einen neuen Haken zieht er sich aus der eigenen Schulter)
  loom({ ...LAP, hip: [0, 10, -13], hr: [6, 10, 0], cr: [0, 30, -6], nr: [20, -20, 0], fl: [11, 4, 4], fr: [-12, 4, 6], tl: [30, 0, 0], tr: [-30, 0, 0], hl: [15, 40, -6], el: [1, 0.4, 0.4], gp: [-18, -4, 11], gr: [-50, 14, 78], slide: 0.9, wind: [0, 0.3, 0.2], wave: 0.1 }),
  loom({ hip: [0, 16, -8], hr: [0, 16, 0], cr: [0, 28, 0], nr: [0, -30, 0], fl: [9.4, 4, 4], fr: [-10, 4, 0], hl: [21, 34, 10], el: [1, -0.3, 0], gp: [-19, 0, 8], gr: [-34, 40, 66], slide: 1, wind: [0.2, -0.1, -0.2], wave: 0.3 }),
  loom({ hip: [0, 20.6, -5], cr: [0, 23, 0], nr: [0, -28, 0], hl: [20, 26, 12], el: [0.9, -0.5, -0.2], gp: [-18.4, 2, 8], gr: [-28, 20, 62], slide: 0.7, wind: [0.1, 0, -0.2], wave: 0.5 }),
];

// ---- Hieb von oben: das Beil fährt vor ihm in den Boden, und dort steckt es erst einmal
const LIFT = loom({ hip: [-0.4, 23.4, -4], hr: [-14, 2, 0], cr: [-14, 4, 5], nr: [18, -10, 0], gp: [-16, 25, 6], gr: [10, -84, 52], er: [-1, 0, 0.2], hl: [22, 25, 14], el: [1, -0.6, 0], slide: 0.7, wind: [0, -0.2, 0.2], wave: 0.1 });
const RAISED = loom({ hip: [-0.6, 24.6, -5], hr: [-18, -8, 0], cr: [-18, -9, 6], nr: [26, 2, 0], fl: [8.6, 6, 8], tl: [18, -14, 0], gp: [-12, 32, -1], gr: [24, -116, 42], er: [-1, 0.1, 0.1], hl: [23, 31, 17], el: [1, -0.6, 0], slide: 1, wind: [0, 0.2, 0.5], wave: 0.2 });
const CHOP = loom({ hip: [0, 22.4, 1.4], hr: [-2, 14, 0], cr: [0, 18, 0], nr: [2, -28, 0], fl: [8.6, 4, 12], fr: [-8.6, 5, -7], tr: [-20, 20, 0], gp: [-8, 18, 20], gr: [12, -30, 14], er: [-1, 0, 0.2], hl: [24, 26, 0], el: [1, 0.1, -0.6], slide: 1, wind: [0, 0.9, -0.8], wave: 0.5 });
const SLAMMED = loom({ hip: [0.8, 17.6, 4.4], hr: [10, 28, 0], cr: [14, 32, -3], nr: [-18, -46, 0], fl: [9, 4, 15], fr: [-8.6, 6, -10], tr: [-18, 34, 0], gp: [-6, 3.6, 19], gr: [14, 62, 6], er: [-1, 0, 0], hl: [23, 17, -8], el: [1, 0.2, -0.8], slide: 0.7, wind: [0, 1, -1], wave: 0.8 });
// ---- Quer: er holt weit nach links aus und zieht das Beil flach über den Boden nach rechts, dass es funkt
const COILED = loom({ hip: [1, 20.6, -3], hr: [28, 10, 0], cr: [36, 14, -4], nr: [-58, -20, 0], fl: [8.6, 4, 2], fr: [-8.6, 4, 8], tr: [-6, 0, 0], gp: [4, 10, 19], gr: [112, -14, 118], er: [-0.6, -0.4, 0.8], hl: [15, 20, -13], el: [1, 0, -0.8], slide: 0.9, wind: [-0.4, 0.1, 0.3], wave: 0.2 });
const MID = loom({ hip: [0, 18.6, 1.6], hr: [0, 18, 0], cr: [0, 28, 0], nr: [0, -36, 0], fl: [9.4, 4, 9], fr: [-9.4, 4, 2], gp: [-8, 0, 20], gr: [4, 26, 96], er: [-1, 0, 0.3], hl: [23, 24, 3], slide: 1, wind: [0.9, 0.3, -0.4], wave: 0.5 });
const SWEPT = loom({ hip: [-1.6, 19.2, 2], hr: [-28, 16, 0], cr: [-34, 24, 5], nr: [50, -30, 0], fl: [7.4, 5.4, 8], fr: [-9.4, 4, -4], tl: [2, 16, 0], gp: [-20, 5, 6], gr: [-104, 10, 90], er: [-1, 0.1, -0.4], hl: [17, 24, 20], el: [0.9, -0.6, 0], slide: 0.8, wind: [1.2, 0.3, 0], wave: 0.8 });
// ---- Der dritte: erst schmettert er den Haken an kurzer Kette von oben herab, dann hackt er dorthin
const FLAIL: Pose[] = [
  loom({ hip: [0.6, 23.4, -4], hr: [14, 0, 0], cr: [14, 2, -6], nr: [-18, -8, 0], hl: [18, 44, 2], el: [1, 0, 0.2], stowed: 2, lp: [28, 42, -10], lr: [90, 0, 1], gp: [-19, 8, -4], gr: [-100, 0, 76], slide: 0.8, wind: [0.2, 0, 0.3], wave: 0.1 }),
  loom({ hip: [0.6, 24.6, -5], hr: [18, -8, 0], cr: [18, -8, -8], nr: [-26, 2, 0], fl: [8.6, 4, -4], fr: [-8.6, 6, 8], hl: [16, 52, -2], el: [1, 0.2, 0], stowed: 2, lp: [22, 63, -13], lr: [0, 0, 0], gp: [-20, 9, -7], gr: [-118, -10, 76], slide: 1, wind: [0, 0.2, 0.5], wave: 0.25 }),
  loom({ hip: [0.6, 24.8, -5.4], hr: [20, -9, 0], cr: [21, -10, -8], nr: [-30, 2, 0], fl: [8.6, 4, -4], fr: [-8.6, 6.4, 8], hl: [15, 53, -4], el: [1, 0.2, 0], stowed: 2, lp: [15, 66, -13], lr: [-60, 0, 0], gp: [-20, 9, -8], gr: [-120, -12, 76], slide: 1, wind: [0.2, 0.2, 0.5], wave: 0.4 }),
  loom({ hip: [0, 19.4, 3], hr: [-6, 20, 0], cr: [-12, 28, 3], nr: [14, -40, 0], fl: [8.6, 5, 2], fr: [-8.6, 4, 12], hl: [9, 27, 24], el: [0.8, -0.4, 0], stowed: 2, lp: [5, 11, 36], lr: [0, 0, -2], gp: [-19, 13, -5], gr: [-84, -46, 66], slide: 1, wind: [0, 0.9, -0.8], wave: 0.55 }),
  loom({ hip: [0, 20.6, 2], hr: [-16, 14, 0], cr: [-18, 14, 6], nr: [26, -24, 0], fl: [8.6, 4, 8], fr: [-8.6, 4, 8], hl: [13, 22, 20], el: [1, -0.2, 0], stowed: 2, lp: [6, 8, 34], lr: [0, 0, 2], gp: [-13, 29, 2], gr: [20, -104, 42], er: [-1, 0.1, 0.1], slide: 1, wind: [0, -0.3, 0.2], wave: 0.7 }),
];

// ---- Treffer: Schulter rechts, Schulter links, Bauch
const RIGHT = loom({ hip: [0.6, 22.4, -5], hr: [-18, 0, 4], cr: [-20, 6, 7], nr: [20, -4, 12], hl: [22, 30, 14], gp: [-18, 6, -2], gr: [-60, 0, 62], hurt: 3, slide: 0.9, wind: [0.4, 0.5, 0.7], wave: 0.2 });
const LEFT = loom({ hip: [-0.8, 22.4, -5], hr: [18, 0, -4], cr: [21, 7, -7], nr: [-20, -4, -12], hl: [24, 24, -6], el: [1, 0, -0.8], gp: [-15, 6, 12], gr: [0, 4, 62], hurt: 3, slide: 0.9, wind: [-0.6, 0.5, 0.6], wave: 0.6 });
const GUTTED = loom({ hip: [0, 20.4, -5.4], hr: [0, 16, 0], cr: [0, 34, 0], nr: [0, -8, 0], hl: [10, 21, 16], el: [1, -0.4, 0], gp: [-17, 1, 10], gr: [-10, 40, 60], hurt: 3.2, slide: 0.7, wind: [0, 0.9, 0.4], wave: 0.4 });

// ---------------------------------------------------------------- Sterben
const DEAD: Part = { ...LIMP, el: [1, 0, -0.4], er: [-1, 0, -0.4], stowed: 3 };
/** Rücklings: das Beil fliegt hoch, er schlägt hin – und es fährt neben seinem Kopf in den Boden */
const BACK: Key[] = [
  [0, pose(RIGHT, { ...DEAD, off: 0, hd: [-18, 34, 0], gp: [-18, 34, 0], gr: [-60, 0, 62], spray: 0.6, hurt: 3.6 })],
  [1.6, pose({ hip: [0, 22.6, -9], hr: [-6, -16, 4], cr: [-4, -12, 4], nr: [0, 12, 6], fl: [8.6, 7, 0], fr: [-8, 4, -12], tl: [20, -10, 0], tr: [-26, 10, 0], ...DEAD, off: 0, hl: [23, 44, 4], hd: [-22, 48, -4], gp: [-19, 58, -8], gr: [-50, -110, 40], hurt: 4.4, spray: 1.1, slide: 1, wind: [0, 0.6, 1], wave: 0.2 })],
  [3.2, pose({ hip: [0, 16.8, -16], hr: [-4, -48, 3], cr: [0, -8, 0], nr: [0, 14, 4], fl: [8.6, 7, -3], fr: [-8.4, 6, -8], tl: [20, -34, 0], tr: [-26, -20, 0], ...DEAD, hl: [24, 40, -16], hd: [-23, 42, -24], gp: [-21, 66, -22], gr: [-40, -180, 20], hurt: 5, spray: 1.2, slide: 1, wind: [0, 1.2, 0.6], wave: 0.5 })],
  [4.6, pose({ hip: [0, 9.4, -18], hr: [-2, -82, 0], cr: [0, 4, 0], nr: [0, 14, 0], fl: [9, 18, 0], fr: [-8.6, 14, 2], tl: [22, -80, 0], tr: [-26, -72, 0], ...DEAD, hl: [24, 12, -30], hd: [-23, 12, -34], gp: [-23, 50, -36], gr: [-34, -236, 8], hurt: 6, slide: 0.8, wind: [0, 1.2, 0], wave: 0.8 })],
  [5.6, pose({ hip: [0, 10.4, -18], hr: [-2, -77, 0], cr: [0, 5, 0], nr: [0, 20, 0], fl: [9.6, 7, 4], fr: [-9, 6, 2], tl: [26, -70, 0], tr: [-30, -66, 0], ...DEAD, hl: [25, 7, -24], hd: [-25, 7, -34], gp: [-24, 15.4, -44], gr: [-30, -264, 0], hurt: 6.4, slide: 1, wind: [0, 0.4, 0.2], wave: 0.9 })],
  [6.4, pose({ hip: [0, 8.6, -18], hr: [-2, -82, 0], cr: [0, 1, 0], nr: [8, 12, 0], fl: [10, 4, 4], fr: [-9.4, 4, 0], tl: [34, -76, 0], tr: [-36, -66, 0], ...DEAD, hl: [25, 4, -22], hd: [-23, 4, -34], gp: [-24, 15.4, -44], gr: [-30, -277, 0], hurt: 7, slide: 0.8, wind: [0.2, 0, 0], wave: 0.95 })],
  [7.6, pose({ hip: [0, 8.6, -18], hr: [-2, -82, 0], cr: [0, 1, 0], nr: [24, 8, 0], fl: [11, 4, 3], fr: [-9.4, 4, -3], tl: [44, -78, 0], tr: [-42, -56, 0], kl: [0.8, 0, 0.6], kr: [-0.6, 0, 1], ...DEAD, hl: [25, 3.4, -20], hd: [-22, 3.4, -35], gp: [-24, 15.4, -44], gr: [-30, -273, 0], hurt: 7.4, slide: 0.9, wind: [0.5, -0.2, 0], wave: 1 })],
];
/** In die Knie: er stützt sich auf das Beil, die andere Hand hält den Bauch zu – dann fällt er über den Stiel */
const PLANT: Part = { gp: [-17, 21, 14], gr: [-20, 88, 0], ar: 1 };
const KNEES: Key[] = [
  [0, pose(GUTTED, { ...DEAD, off: 0, hd: [-18, 26, 12], gp: [-18, 26, 12], gr: [-10, 40, 60], spray: 0.6, hurt: 3.6 })],
  [1.8, pose({ hip: [0, 16.4, -4], hr: [-4, 14, 3], cr: [-4, 26, 4], nr: [4, -4, 4], fl: [8.4, 4, 5], fr: [-8, 3.4, -13], tl: [20, 0, 0], tr: [-14, 80, 0], ...DEAD, ...PLANT, off: 0, hl: [5, 20, 14], hurt: 4.4, spray: 1, slide: 0.8, wind: [0, 0.6, 0.2], wave: 0.3 })],
  [2.6, pose({ hip: [0, 14.2, -4], hr: [-4, 12, 3], cr: [-4, 26, 5], nr: [4, 6, 4], fl: [8.4, 3.4, -13], fr: [-8.4, 3.4, -13], tl: [10, 86, 0], tr: [-14, 86, 0], kl: [0.5, -0.5, 1], kr: [-0.5, -0.5, 1], ...DEAD, ...PLANT, off: 0, hl: [5, 17, 14], hurt: 5, spray: 0.4, slide: 0.6, wind: [0, 0.2, 0], wave: 0.4 })],
  [5.4, pose({ hip: [0, 14.8, -4], hr: [-6, 4, 3], cr: [-8, 10, 6], nr: [6, -26, -4], fl: [8.4, 3.4, -13], fr: [-8.4, 3.4, -13], tl: [10, 86, 0], tr: [-14, 86, 0], kl: [0.5, -0.5, 1], kr: [-0.5, -0.5, 1], ...DEAD, ...PLANT, off: 0, hl: [6, 19, 13], hurt: 5.6, slide: 1, wind: [0, 0.1, 0.2], wave: 0.6 })],
  [6.8, pose({ hip: [0.6, 14, -2], hr: [2, 28, -4], cr: [4, 20, -2], nr: [0, 8, -6], fl: [8.4, 3.4, -14], fr: [-8.4, 3.4, -14], tl: [10, 92, 0], tr: [-14, 92, 0], kl: [0.5, -0.5, 1], kr: [-0.5, -0.5, 1], ...DEAD, hl: [15, 12, 16], hd: [-17, 19, 17], gp: [-17, 19, 15], gr: [-20, 96, 8], hurt: 6, slide: 0.8, wind: [0, 0.6, -0.2], wave: 0.7 })],
  [8, pose({ hip: [1.4, 10.4, 0], hr: [6, 74, -4], cr: [0, 8, 0], nr: [6, -20, 0], fl: [8.4, 4.4, -20], fr: [-7.4, 4.4, -20], tl: [12, 118, 0], tr: [-14, 118, 0], ...DEAD, hl: [24, 5, 24], hd: [-15, 5, 28], gp: [-22, 8, 17], gr: [-40, 60, 50], hurt: 6.6, slide: 0.5, wind: [0.1, 0.8, -0.3], wave: 0.8 })],
  [9.4, pose({ hip: [1.4, 9, 0], hr: [6, 80, -4], cr: [0, 2, 0], nr: [34, -22, 0], fl: [9.4, 4, -22], fr: [-9.4, 4, -20], tl: [24, 124, 0], tr: [-36, 122, 0], kl: [0.5, 0, 0.8], kr: [-0.9, 0, 0.6], ...DEAD, hl: [25, 4, 18], hd: [-20, 4, 30], gp: [-26, 2, 14], gr: [-52, 4, 84], hurt: 7.2, slide: 0.6, wind: [0.4, -0.2, 0.2], wave: 0.95 })],
];
/** Im Schwung erwischt: niemand hält den Haken mehr auf der Bahn. Er kommt herum, und die Kette wickelt ihn ein; er dreht sich und fällt wie ein Paket. */
const BOUND: Part = { ...DEAD, fire: 3, stowed: 1, gp: [-30, 2, 6], gr: [-60, 4, 84] };
const WRAPPED: Key[] = [
  [0, pose(whirl(6), { ...DEAD, stowed: 2, off: 0, hd: [-22, 30, 8], gp: [-22, 28, 8], gr: [-62, 0, 78], hurt: 3.6, spray: 0.7 })],
  [1, pose(whirl(1), { ...DEAD, stowed: 2, off: 0, hl: [5, 45, 8], lp: [16, 38, 22], lr: [150, 0, 0], fire: 0, hd: [-23, 26, 8], gp: [-25, 20, 9], gr: [-70, 24, 80], hurt: 4, spray: 0.4 })],
  [1.05, pose({ hip: [0, 22.4, -2], hr: [-30, 4, 4], cr: [-20, 12, 4], nr: [10, -8, 6], fl: [8, 4, 5], fr: [-8, 4, -5], ...BOUND, off: 0, gp: [-26, 12, 9], gr: [-70, 40, 82], hl: [8, 40, 12], hd: [-10, 38, 12], hurt: 4, slide: 1, wind: [1, 0.2, 0], wave: 0.3 })],
  [2.8, pose({ hip: [1, 21.6, -2], hr: [-150, 6, 8], cr: [-14, 14, 6], nr: [8, -10, 8], fl: [2, 4, -8], fr: [-2, 4, 7], tl: [-130, 0, 0], tr: [-170, 14, 0], ...BOUND, off: 0, gp: [-30, 3, 8], hl: [-5, 39, -12], hd: [9, 39, -11], hurt: 4.4, slide: 1, wind: [1.2, 0.3, 0.2], wave: 0.6 })],
  [4.4, pose({ hip: [2, 20.4, -2], hr: [-290, 4, 12], cr: [-6, 12, 8], nr: [4, -14, 10], fl: [7, 4, 6], fr: [-6, 4, -7], tl: [-270, 0, 0], tr: [-320, 10, 0], ...BOUND, off: 0, hl: [11, 36, 8], hd: [0, 36, 16], hurt: 5, slide: 1, wind: [0.8, 0.3, 0.2], wave: 0.8 })],
  [6, pose({ hip: [6, 17, -2], hr: [-330, 6, -34], cr: [0, 8, -10], nr: [0, 0, -14], fl: [10, 4, 4], fr: [-3, 9, -5], tl: [-330, 0, -10], tr: [-350, 24, -20], ...BOUND, hl: [21, 26, 10], hd: [12, 28, 14], hurt: 5.6, slide: 0.8, wind: [-0.4, 0.8, 0], wave: 0.95 })],
  [7.2, pose({ hip: [10, 10.4, -2], hr: [-344, 4, -78], cr: [0, 6, -4], nr: [0, 4, -8], fl: [-4, 5, 5], fr: [-8, 15, -4], tl: [-330, 6, -60], tr: [-350, 20, -70], ...BOUND, hl: [28, 9, 14], hd: [22, 18, 15], hurt: 6, slide: 0.6, wind: [-0.2, 1, 0], wave: 0.2 })],
  [8.4, pose({ hip: [11, 9.6, -2], hr: [-346, 14, -84], cr: [0, 12, 0], nr: [0, 14, -6], fl: [-8, 5, 9], fr: [-9, 11, 0], tl: [-320, 14, -70], tr: [-340, 24, -76], ...BOUND, hl: [28, 5, 16], hd: [24, 13, 18], hurt: 6.6, slide: 0.7, wind: [0.2, -0.2, 0.2], wave: 0.5 })],
];
/** Mitten im Einholen: die Kette hält ihn nicht mehr, er setzt sich hin, sackt über dem Haufen zusammen, und das Beil fällt ihm aus den Zähnen */
const SLUMP: Key[] = [
  [0, pose(haul(0.3, 1), { ...DEAD, stowed: 3, off: 0, shells: 0, gp: [-8, 44, 12], gr: [80, 0, 100], hurt: 3.6, spray: 0.8 })],
  [1.4, pose({ hip: [-1, 15, -13], hr: [-30, -26, 6], cr: [10, 4, 4], nr: [14, 10, 0], fl: [8, 9, 9], fr: [-10, 6, 4], tl: [0, -40, 0], tr: [-50, -30, 0], ...DEAD, off: 0, hl: [20, 40, 8], hd: [-20, 40, 2], gp: [-9, 36, 14], gr: [70, 40, 110], hurt: 4.4, spray: 1.1, slide: 1, wind: [0, 0.8, 0.8], wave: 0.2 })],
  [2.8, pose({ hip: [-1, 6.8, -15], hr: [-20, -18, 2], cr: [6, 28, 2], nr: [6, 8, 0], fl: [12, 8, 9], fr: [-12, 7, 8], tl: [20, -46, 0], tr: [-46, -40, 0], ...DEAD, off: 0, hl: [21, 8, -4], hd: [-21, 8, -2], gp: [-6, 14, 15], gr: [70, 64, 110], hurt: 5, spray: 0.4, slide: 0.8, wind: [0, 1, 0.2], wave: 0.4 })],
  [5, pose({ hip: [-1, 6.4, -15], hr: [-20, -14, 2], cr: [6, 24, 2], nr: [4, -20, 6], fl: [12, 4.6, 9], fr: [-12, 4.6, 8], tl: [28, -46, 0], tr: [-46, -44, 0], ...DEAD, off: 0, hl: [17, 6, 3], hd: [-18, 5, 3], gp: [-10, 2, 12], gr: [60, 6, 90], hurt: 5.6, slide: 1, wind: [0, 0.1, 0.1], wave: 0.6 })],
  [6.8, pose({ hip: [-1, 6.4, -15], hr: [-18, 4, 6], cr: [4, 40, 6], nr: [4, 20, 10], fl: [12, 4.6, 9], fr: [-12, 4.6, 8], tl: [34, -50, 0], tr: [-50, -48, 0], ...DEAD, hl: [18, 3.4, 8], hd: [-16, 3.4, 8], gp: [-10, 2, 12], gr: [60, 5, 90], hurt: 6.2, slide: 0.6, wind: [0, 0.4, 0], wave: 0.8 })],
  [8.2, pose({ hip: [-1, 6.4, -15], hr: [-18, 10, 10], cr: [4, 48, 8], nr: [6, 30, 14], fl: [12.6, 4.4, 9], fr: [-12.6, 4.4, 8], tl: [40, -54, 0], tr: [-56, -52, 0], ...DEAD, hl: [19, 3.2, 10], hd: [-15, 3.2, 9], gp: [-10, 2, 12], gr: [60, 5, 90], hurt: 6.6, slide: 0.5, wind: [0, 0, 0.1], wave: 0.95 })],
];
/** Eine Explosion: er platzt wie ein nasser Sack. Die Beine stehen noch, dann knicken sie ein. */
const burst = (f: number): Pose => {
  const S = pose({ solo: 5, off: 1, hip: [0, 23, -2], hr: [0, -4, 0], fl: [8.6, 4, 3.4], fr: [-8.6, 4, -2.6], tl: [24, 0, 0], tr: [-28, 0, 0], kl: [0.8, 0, 1], kr: [-0.8, 0, 1] }),
    M = pose(S, { hip: [0, 13.6, 2], hr: [0, 16, 4], fl: [8.6, 3.4, -10], fr: [-8.6, 3.4, -12], tl: [10, 82, 0], tr: [-14, 86, 0], kl: [0.5, -0.4, 1], kr: [-0.5, -0.4, 1] }),
    E = pose(S, { hip: [2, 6, 9], hr: [8, 84, -6], fl: [9, 4, -15], fr: [-7, 4, -16], tl: [12, 118, 0], tr: [-14, 118, 0] });
  const q = f < 4 ? pose(S, { hip: [0, 23 - f * 0.4, -2 - f * 0.4] }) : f < 7 ? between(S, M, (f - 3) / 4) : f < 9 ? between(M, E, (f - 6) / 3) : E;
  return pose(q, { slide: (f + 0.6) / 13, solo: 5 });
};

/** Der Balg, der ihm vom Buckel gerissen ist: er bläht sich, trudelt, legt sich hin – und das Gesicht liegt obenauf */
const PEEL: Pose[] = [
  [0, 27, -20, 0, 0],
  [5, 34, -34, 10, 0],
  [10, 40, -20, 24, 0],
  [15, 42, 10, 34, 0.05],
  [19, 40, 34, 40, 0.1],
  [22, 34, 26, 44, 0.1],
  [25, 27, -6, 50, 0.15],
  [27, 19, -36, 58, 0.2],
  [28, 11, -64, 64, 0.4],
  [28.6, 5, -80, 68, 0.7],
  [29, 2.6, -84, 70, 0.9],
  [29, 2, -85, 70, 1],
].map(([z, y, a, yaw, k], i) => pose({ solo: 1, off: 1, gp: [0, y, -z], gr: [yaw + 180, -a, 0], slide: k, wave: i * 0.21, wind: [0, i < 9 ? 0.7 : 0, 0] }));

function moves(): Partial<Record<MoveName, Move>> {
  const still = ready(0);
  return {
    wache: { dirs: 8, poses: [0, 1, 2, 3, 4, 5].map(guard) },
    gehen: { dirs: 8, poses: eight((ph) => trudge(ph, 0.76)) },
    rennen: { dirs: 8, poses: eight(trudge) },
    // (0–7: der Spieler steht links von ihm, 8–15: rechts)
    seit: { dirs: 8, poses: [...eight((ph) => flank(ph, 1)), ...eight((ph) => flank(ph, -1))] },
    vor: { dirs: 8, poses: eight(sharpen) },
    wirbel: { dirs: 8, poses: Array.from({ length: 6 }, (_, i) => reel(i)) },
    bereit: { dirs: 5, poses: [0, 1, 2, 3].map(ready) },
    schleuder: { dirs: 8, poses: Array.from({ length: 8 }, (_, i) => whirl(i)) },
    drehung: { dirs: 8, poses: Array.from({ length: 5 }, (_, i) => spin(i)) },
    wurf: { dirs: 5, poses: [HURL, AIMED, BITE] },
    ziehen: { dirs: 8, poses: eight((ph) => haul(ph, 1)) },
    einholen: { dirs: 5, poses: Array.from({ length: 6 }, (_, i) => haul(i / 6, 0.2)) },
    sitz: { dirs: 8, poses: RUMP },
    hoch: { dirs: 5, poses: [LIFT, RAISED, pose(RAISED, { cr: [-20, -12, 7], gp: [-12.4, 32.4, -3], gr: [24, -124, 42], hl: [23.6, 32, 20], wave: 0.35 })] },
    hieb: { dirs: 5, poses: [pose(CHOP, { trail: RAISED }), pose(SLAMMED, { trail: CHOP }), pose(SLAMMED, { hip: [0.8, 17.2, 4.6], wave: 0.95, slide: 0.4 }), loom({ hip: [0, 19.4, 0], hr: [-6, 18, 0], cr: [-8, 28, 0], nr: [10, -36, 0], fl: [9, 4, 10], fr: [-8.8, 4, -7], gp: [-12, 4, 17], gr: [-4, 50, 20], er: [-1, -0.2, 0], hl: [22, 19, 4], slide: 0.9, wave: 0.2 }), pose(still, { gp: [-17, 4, 11], gr: [-24, 20, 50] })] },
    quer: { dirs: 5, poses: [loom({ hip: [0.4, 21, -2.4], hr: [14, 8, 0], cr: [18, 15, -2], nr: [-28, -20, 0], gp: [-6, 8, 19], gr: [60, 0, 100], er: [-0.8, -0.4, 0.6], hl: [18, 21, -4], slide: 0.7 }), COILED, pose(COILED, { hr: [32, 10, 0], cr: [40, 14, -5], nr: [-64, -20, 0], gp: [6, 10, 18], gr: [122, -16, 118], wave: 0.35 })] },
    schwung: { dirs: 5, poses: [pose(MID, { trail: COILED }), pose(SWEPT, { trail: MID }), pose(SWEPT, { cr: [-38, 24, 6], gr: [-116, 6, 88], gp: [-20, 6, 3], wave: 0.95 }), loom({ hip: [-0.8, 20, 0], hr: [-12, 12, 0], cr: [-14, 22, 2], nr: [22, -28, 0], gp: [-20, 4, 8], gr: [-70, 12, 80], hl: [19, 24, 14], wave: 0.2 }), still] },
    maehen: { dirs: 5, poses: [...FLAIL, pose(CHOP, { hl: [15, 20, 14], stowed: 2, lp: [9, 6, 31], lr: [0, 0, 3], trail: RAISED }), pose(SLAMMED, { hl: [19, 18, 4], stowed: 2, lp: [14, 3, 25], lr: [30, 0, 4], trail: CHOP }), pose(still, { gp: [-17, 4, 11], gr: [-24, 20, 50] })] },
    treffer: { dirs: 8, poses: [pose(RIGHT, { spray: 0.6 }), between(RIGHT, still, 0.55), pose(LEFT, { spray: 0.6 }), between(LEFT, still, 0.55), pose(GUTTED, { spray: 0.6 }), between(GUTTED, still, 0.5)] },
    todR: { dirs: 5, poses: film(BACK, [0, 0.8, 1.6, 2.4, 3.2, 3.9, 4.6, 5.1, 5.6, 6.4, 7, 7.6]) },
    todK: { dirs: 5, poses: film(KNEES, [0, 0.9, 1.8, 2.6, 3.6, 4.5, 5.4, 6.1, 6.8, 7.4, 8, 8.7, 9.4]) },
    todM: { dirs: 5, poses: film(WRAPPED, [0, 0.5, 1, 1.05, 1.9, 2.8, 3.6, 4.4, 5.2, 6, 6.6, 7.2, 7.8, 8.4]) },
    todS: { dirs: 5, poses: film(SLUMP, [0, 0.7, 1.4, 2.1, 2.8, 3.9, 5, 5.9, 6.8, 7.5, 8.2]) },
    todX: { dirs: 5, poses: Array.from({ length: 14 }, (_, i) => burst(i)) },
    // der Haken im Flug: die Spitze voran
    ball: { dirs: 8, poses: [0, 90, 180, 270].map((a) => pose({ solo: 2, gr: [0, -90, a] })) },
    hut: { dirs: 5, poses: PEEL },
  };
}

export const SCHINDER = new Figur('si', { rennen: 1.02, gehen: 0.78, seit: 0.72, vor: 0.88 }, moves, dress);
