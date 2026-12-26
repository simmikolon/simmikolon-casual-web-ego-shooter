// Der Flaschenteufel: Zu zweit hockten sie in der Korbflasche des Marodeurs (marodeur.ts), in grünem Spiritus eingelegt, und lenkten ihm die
// Kugeln. Hundert Jahre im Glas haben sie schrumplig gemacht: alte Gesichter, Ohren wie Fledermäuse, Finger, die zu lang geraten sind. Zerbricht
// die Flasche, sind sie frei, tropfnass und bester Laune – und nehmen mit, was gerade herumliegt.
//
// Drei Gesichter (Pose.stowed): Der eine setzt sich den Helm seines Herrn auf, der ihm viel zu groß ist (HELM oder POT, je nachdem, wer der Herr war), und
// sticht mit dem abgebrochenen Flaschenhals. Der andere hat den Korken auf dem Horn stecken und den Ladestock als Spieß, vorn die Schraube des Kugelziehers.
//
// Skelett und Posen: figur.ts. Die Waffe sitzt in der Rechten (gp, gr, frei im Raum), die Linke greift ins Leere (hl). slide = so weit ist das Maul
// offen; lr = [wie nass er ist (0..1), wie weit er schon eingetrocknet ist, 0]; shells = Bilder nach dem Zerreißen (solo = 3).
import { emi, ramp, type Col } from '../gfx/pix';
import { at, between, bones, Figur, film, LIMP, loop, pose, RUN, spray, TAU, toss, WALK, type Bones, type Build, type Key, type Move, type MoveName, type Part, type Pose } from './figur';
import { COATS, GLASS, lobster, morion } from './marodeur';
import { add, cross, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type V3 } from './puppe';
import { low } from './tuch';

/** Eingelegtes Fleisch: der eine violett, der andere rot */
const MAUVE = ramp('#160a1a', '#321636', '#582852', '#864672', '#b06c8a', '#d596a0', '#efc6ba');
const ROSE = ramp('#1a0508', '#3c0d11', '#6a1a1a', '#982c22', '#bd4c34', '#dc7a50', '#f0b088');
/** ... und an den Beinen Zotteln */
const FUR = ramp('#0a0709', '#181014', '#2a1c20', '#40302e', '#5c4840', '#7c6654');
const WICKER = ramp('#140e06', '#2c2010', '#4b371b', '#6e5329', '#93733b', '#b89655');
/** Die Haut der Ohren, durchscheinend */
const LUG = ramp('#2a0a1a', '#54142e', '#8a2844', '#bd4a5c', '#e07a7c');
const HORN = ramp('#0e0b0c', '#221a18', '#3c3028', '#5e4e3e', '#84725a', '#b09c78');
const MAW = ramp('#12030a', '#2c0612', '#560c1e', '#8c1c30', '#bf3e4c');
const TOOTH = ramp('#4a3a20', '#94804e', '#d8c88e', '#f6eebe');
const RAG = ramp('#1a1006', '#36220c', '#5b3c14', '#85591f', '#ab7a2e', '#cfa04a');
const CORK = ramp('#1a1008', '#38240f', '#5e4020', '#8a6334', '#b2884e', '#d4ae74');
const WOOD = ramp('#130a06', '#2a160c', '#472713', '#673b1d', '#89532b', '#ab7340');
const IRON = ramp('#080a0e', '#12161c', '#20262d', '#323a42', '#4a545b', '#6b757a', '#9ba4a4');
const EYE = [emi('#b8860c'), emi('#ffd21e'), emi('#fff29a')],
  SLIT = 0x1a0610;
const BLOOD = ramp('#0a200c', '#143c12', '#256a1a', '#4f9e22', '#86c834', '#d8f884');
const SWIPE: Col[] = [emi('#113c14'), emi('#256a1a'), emi('#6fc02c'), emi('#ecffa8')];

/** Wer er ist (Pose.stowed) – und was fehlt */
const HELM = 0,
  POT = 1,
  SPIKE = 2,
  EMPTY = 8; // die Waffe ist weg
const who = (q: Pose): number => q.stowed & 3;
/** Pose.solo */
const TORN = 3;

const K = 0.76;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
const ID: M3 = rot(0, 0, 0);
const S = K * 1.72;
const h = (x: number, y: number, z: number): V3 => [x * S, y * S, z * S];
const BUILD: Build = { k: K, hip: [2.9, -1.2, 0], shoulder: [5.6, 11, 0], left: [0, 0, 0], right: [0, 0, 0], knee: 1.8, hand: 1.5, arm: 1.34 };

const flesh = (q: Pose): Col[] => (who(q) === SPIKE ? ROSE : MAUVE);
/** Schrumplige, nasse Haut: Falten quer, darauf hier und da ein grüner Glanz. wet = so nass (0..1), dry = so eingetrocknet */
const pickled =
  (seed: number, q: Pose) =>
  (s: Spot): Col | void => {
    const a = Math.atan2(s.nx, s.nz);
    const u = s.y * 0.62 + 0.7 * Math.sin(a * 2 + seed) + seed;
    if (u - Math.floor(u) < 0.3 + 0.2 * q.lr[1]) s.l -= 0.15 + 0.12 * q.lr[1];
    if (q.lr[0] > 0.1 && s.l > 0.62 && noise(Math.floor(s.x * 0.9 + seed * 7 + 30), Math.floor(s.y * 0.7 + q.wave * 2 + 30)) > 1 - 0.13 * q.lr[0]) return GLASS[4];
    s.l -= 0.2 * q.lr[1];
  };

function head(p: Puppet, M: M3, o: V3, q: Pose): void {
  const skin = flesh(q),
    w = who(q),
    lit = q.off < 0.5,
    open = q.slide;
  const tex = pickled(2, q);
  // ---- Schädel: breit, flach, oben runzlig
  p.ball(M, o, h(0, 5, 0), h(5.2, 4.4, 4.7), skin, {
    group: 60,
    tex: (s) => {
      const x = s.x / S,
        y = s.y / S;
      // das Grinsen geht von Ohr zu Ohr
      const m = -1.5 + 0.075 * x * x;
      if (s.nz > 0.05 && Math.abs(x) < 4.3 && y < m + 0.75 && y > m - 0.75 - open * 1.4) {
        const e = Math.abs(y - m);
        return e > 0.6 && y > m ? skin[0] : ((x * 0.9 + 20) % 1) < 0.28 ? MAW[0] : TOOTH[y > m - 0.1 ? 3 : 2];
      }
      if (s.nz > 0.6 && Math.abs(Math.abs(x) - 0.5) < 0.3 && y > -0.5 && y < 0.5) return skin[0];
      return tex(s);
    },
  });
  // ---- der Unterkiefer klappt weit auf
  const J = times(M, rot(0, 42 * open, 0)),
    j = at(M, o, h(0, 3, -0.6));
  p.ball(J, j, h(0, -1.1, 2.2), h(3.9, 1.7, 3.4), skin, { group: 60, tex });
  if (open > 0.12) {
    p.ball(M, o, h(0, 2.4 - open * 1.4, 2.6), h(3.5, 0.6 + 2.2 * open, 2), MAW, { group: 61, tex: (s) => MAW[Math.hypot(s.x, s.y) < 2 * S * open ? 0 : 1] });
    for (let i = -2; i <= 2; i++) p.limb(at(J, j, h(i * 1.3, 0.1, 5 - Math.abs(i) * 0.5)), at(J, j, h(i * 1.35, 1.9 + (i & 1 ? 0.7 : 0), 5.2 - Math.abs(i) * 0.5)), 0.55 * S, 0.2, M[2], TOOTH, { group: 62 });
    if (open > 0.5) {
      // die Zunge hängt heraus
      const a = at(J, j, h(0.4, 0.2, 3)),
        b = at(J, j, h(0.8, -0.4, 6.4)),
        c = add(b, add(turn(M, h(0.8 * Math.sin(q.wave * TAU), -2.6, 1)), mul(q.wind, 2)));
      p.limb(a, b, 0.95 * S, 0.85 * S, M[1], MAW, { group: 63, tex: (s) => void (s.l += 0.25) });
      p.limb(b, c, 0.85 * S, 0.45 * S, M[1], MAW, { group: 63, tex: (s) => void (s.l += 0.25) });
    }
  }
  // ---- Augen wie Bernstein, darin ein Schlitz; darüber dicke Wülste
  for (const s of [1, -1]) {
    const c = h(s * 2.35, 5.7, 3.7);
    p.ball(M, o, c, h(1.75, 1.6, 1.4), [0x140810], {
      group: 64,
      tex: (t) => {
        if (!lit) return Math.abs(t.x - t.y) < 0.5 || Math.abs(t.x + t.y) < 0.5 ? skin[1] : skin[3];
        const x = t.x / S + s * 0.25,
          y = t.y / S;
        return Math.abs(x) < 0.32 && Math.abs(y) < 1.05 ? SLIT : Math.hypot(x, y) < 1.35 ? EYE[t.l > 0.72 ? 2 : 1] : EYE[0];
      },
    });
    p.limb(at(M, o, h(s * 0.7, 6.5, 4.9)), at(M, o, h(s * 4.4, 8.2, 2.9)), 0.8 * S, 0.85 * S, M[2], skin, { group: 65, tex: (t) => void (t.l += 0.06) });
    // ---- Ohren: groß, eingerissen, sie zucken
    const f = 1.4 * Math.sin(q.wave * TAU + (s > 0 ? 0 : 1.3)) - 4 * q.lr[1];
    const a0 = h(s * 4.4, 7.4, -0.6),
      a1 = h(s * 11, 10.2 + f, -3.4),
      b0 = h(s * 4.7, 3.4, -0.4),
      b1 = h(s * 9.4, 4.2 + f, -3);
    const W = (e: V3): V3 => at(M, o, e);
    p.skin(W(a0), W(a1), W(b0), W(b1), turn(M, h(0, 0, -1.6)), 0.22, LUG, {
      group: 66,
      clip: (u, t) => !(s > 0 && u > 0.72 && Math.abs(t - 0.45) < 0.14),
      tex: (t) => {
        if (Math.abs((t.y * 4) % 1) < 0.2) t.l -= 0.2;
        if (t.z < 0) t.ramp = skin;
      },
    });
    p.limb(W(a0), W(a1), 1.05 * S, 0.35 * S, M[2], skin, { group: 67 });
    p.limb(W(b0), W(b1), 0.7 * S, 0.3 * S, M[2], skin, { group: 67 });
  }
  // ---- Kinnbart: ein paar nasse Strähnen, wie bei einem Greis
  for (let i = -1; i <= 1; i++) {
    const a = at(J, j, h(i * 0.9, -2.2, 4.4)),
      b = low(add(a, add(turn(M, h(i * 0.5 + 0.4 * Math.sin(q.wave * TAU + i), -2.8 - (i ? 0 : 1.4), 0.6)), mul(q.wind, 1.6))), 0.7);
    p.limb(a, b, 0.7 * S, 0.25, M[2], HORN, { group: 68, tex: (t) => void (t.l += 0.2) });
  }
  // ---- Hörner, Helm oder Korken
  for (const s of [1, -1]) {
    if (w !== SPIKE) continue;
    const a = at(M, o, h(s * 2.6, 8.4, 0.6)),
      b = at(M, o, h(s * 4.2, 11, 0.2)),
      c = at(M, o, h(s * 3.6, 13.6, 1));
    p.limb(a, b, 1.15 * S, 0.9 * S, M[2], HORN, { group: 69, tex: (t) => (Math.floor(t.y * 1.1 + 20) % 2 ? void (t.l -= 0.18) : undefined) });
    p.limb(b, c, 0.9 * S, 0.3, M[2], HORN, { group: 69 });
    if (s > 0) {
      const X = times(M, rot(0, -8, 14));
      p.limb(at(X, b, h(0, -0.4, 0)), at(X, b, h(0, 4.6, 0)), 1.7 * S, 2.1 * S, M[2], CORK, {
        group: 70,
        tex: (t) => (t.t < 0.24 ? void (t.ramp = MAW) : t.ny > 0.8 ? void (t.l += 0.1) : noise(Math.floor(t.x * 0.9 + 20), Math.floor(t.y + 20)) > 0.72 ? void (t.l -= 0.26) : undefined),
      });
    }
  }
  if (w !== SPIKE) {
    // der Helm sitzt schief und viel zu tief
    const e = new Puppet();
    const X = times(M, rot(-10, 6, 13));
    const bare: Pose = { ...q, wind: mul(q.wind, 1.2) };
    if (w === HELM) morion(e, X, [0, 0, 0], bare, COATS[0]);
    else lobster(e, X, [0, 0, 0], bare, COATS[1]);
    const c = at(M, o, h(0.3, 1.8 + 0.5 * Math.sin(q.wave * TAU * 2), -0.6));
    p.adopt(e, (g) => ({ at: add(c, mul(g, 0.8)), k: 0.8 }));
  }
}

/** Der Flaschenhals: hinten der Wulst, vorn die Zacken. Oder der Ladestock: vorn eine Schraube */
function weapon(p: Puppet, G: M3, g: V3, w: number): void {
  const o = (x: number, y: number, z: number): V3 => at(G, g, v(x, y, z));
  if (w === SPIKE) {
    p.limb(o(0, 0, -15), o(0, 0, 21), 0.95 * K, 0.95 * K, G[1], WOOD, { group: 80, tex: (s) => (s.t < 0.07 ? void ((s.ramp = IRON), (s.l += 0.2)) : void (s.l += 0.16)) });
    // die Schraube
    for (let i = 0; i < 7; i++) {
      const a = i * 1.25,
        b = (i + 1) * 1.25,
        r = 1.8 * (1 - i / 9);
      p.limb(o(Math.cos(a) * r, Math.sin(a) * r, 21 + i * 1.5), o(Math.cos(b) * r, Math.sin(b) * r, 22.5 + i * 1.5), 0.8 * K, 0.7 * K, G[1], IRON, { group: 81, tex: (s) => void (s.l += 0.3) });
    }
    return;
  }
  p.limb(o(0, 0, -5), o(0, 0, 3), 1.7 * K, 1.9 * K, G[1], WICKER, { group: 80, tex: (s) => (Math.floor(s.y * 0.8 + 20) % 2 ? void (s.l -= 0.24) : void (s.l += 0.1)) });
  p.ball(G, g, v(0, 0, -5), v(2.6, 2.6, 1.2), GLASS, { group: 81, tex: (s) => GLASS[s.l > 0.6 ? 3 : 1] });
  // eine lange Zacke und zwei kurze
  for (const [x, y, z, r] of [[0.4, 1, 18, 2.5], [2.6, -1.4, 10.5, 1.9], [-2.4, -1, 8.5, 1.8]]) {
    p.limb(o(x * 0.5, y * 0.5, 2.6), o(x, y * 1.6, z), r * K, 0.3, G[1], GLASS, { group: 82, tex: (s) => GLASS[s.nx > 0.35 ? 5 : s.t > 0.75 ? 4 : s.l > 0.55 ? 3 : 1] });
  }
}

/** Beine: krumm, mit langen Zehen */
function legs(p: Puppet, q: Pose, B: Bones, only = 0): void {
  const skin = flesh(q);
  for (const { s, j, k, a, T, front: f } of B.legs) {
    if (only && s !== only) continue;
    const g = s > 0 ? 10 : 20;
    const shag = (o: Spot): void => {
      // (nass kleben die Zotteln zusammen)
      const n = noise(Math.floor(o.x * 0.9 + 40), Math.floor(o.y * 0.34 + s * 3 + 40));
      o.l += n > 0.66 ? 0.22 : n < 0.36 ? -0.2 : 0;
    };
    p.limb(j, k, 4.2 * K, 2.9 * K, f, FUR, { group: g, tex: shag });
    p.limb(k, mix(k, a, 0.72), 3 * K, 2.4 * K, f, FUR, { group: g, clip: (x, y, z) => y < (5.4 + 1.6 * Math.sin(Math.atan2(x, z) * 4 + s)) * K, tex: shag });
    p.limb(mix(k, a, 0.3), a, 2 * K, 1.6 * K, f, skin, { group: g + 1, tex: pickled(8 + s, q) });
    p.ball(T, a, v(0, -0.8, 0.6), v(2, 1.9, 2.6), skin, { group: g });
    for (const x of [-1, 0, 1]) {
      const b = low(at(T, a, v(x * 2.4, -2.4, 4.6 - Math.abs(x) * 0.6)), 0.9);
      p.limb(at(T, a, v(x * 0.9, -1.4, 1.6)), b, 1.05 * K, 0.9 * K, T[1], skin, { group: g + 1, tex: (t) => void (t.l += 0.06) });
      p.limb(b, low(at(T, a, v(x * 3, -3, 7 - Math.abs(x) * 0.8)), 0.7), 0.85 * K, 0.25, T[1], HORN, { group: g + 2, tex: (t) => void (t.l += 0.2) });
    }
    p.limb(at(T, a, v(0, -0.6, -1.4)), at(T, a, v(0, 0.6, -4)), 0.8 * K, 0.25, T[1], HORN, { group: g + 2 });
  }
}

function arms(p: Puppet, q: Pose, B: Bones, only = 0): void {
  const skin = flesh(q);
  const fw = B.C[2];
  for (const { s, left, sh, e, hand, M } of B.arms) {
    if (only && s !== only) continue;
    const g = left ? 40 : 30;
    p.ball(B.C, sh, [0, 0, 0], v(2.9, 2.8, 2.9), skin, { group: g, tex: pickled(11 + s, q) });
    p.limb(sh, e, 2.3 * K, 1.8 * K, fw, skin, { group: g, tex: pickled(13 + s, q) });
    p.limb(e, hand, 2.1 * K, 1.4 * K, fw, skin, { group: g, tex: pickled(15 + s, q) });
    p.limb(e, add(e, mul(norm(sub(e, hand)), 2.6 * K)), 1 * K, 0.3, fw, HORN, { group: g + 1 });
    p.ball(M, hand, v(0, 0.4, 0), v(2.1, 2.2, 1.5), skin, { group: g + 2 });
    const grip = !left && !(q.stowed & EMPTY) && q.ar > 0.5;
    for (const x of [-1.6, -0.5, 0.6, 1.7]) {
      const a = at(M, hand, v(x, 1.8, 0.2)),
        b = low(at(M, hand, grip ? v(x, 3, 2) : v(x * 1.7, 5, 1.2)), 0.7),
        c = low(at(M, hand, grip ? v(x * 0.8, 1.4, 2.8) : v(x * 2, 7.2, 3)), 0.6);
      p.limb(a, b, 0.75 * K, 0.7 * K, fw, skin, { group: g + 2 });
      p.limb(b, c, 0.7 * K, 0.25, fw, HORN, { group: g + 3, tex: (t) => void (t.l += 0.16) });
    }
    // es tropft von ihm
    if (q.lr[0] > 0.3 && q.off < 0.5) {
      const u = (q.wave * 1.3 + (left ? 0 : 0.5)) % 1;
      const d = add(e, [0, -2 - 14 * u * u, 0]);
      if (d[1] > 1) p.ball(ID, d, [0, 0, 0], [0.9, 1.2, 0.9], GLASS, { group: 90, tex: () => GLASS[4] });
    }
  }
}

/** Rumpf: Hühnerbrust, Hängebauch, auf dem Rücken eine Reihe Dornen; um die Hüfte ein Fetzen vom Ärmel seines Herrn */
function trunk(p: Puppet, q: Pose, B: Bones): void {
  const { H, hip, C, waist } = B;
  const skin = flesh(q),
    tex = pickled(20, q);
  p.ball(H, hip, [0, 0, 0], v(4.8, 3.9, 4.4), FUR, { group: 1, tex: (s) => void (s.l += Math.sin(s.x * 2.1 + s.y * 0.6) > 0.25 ? 0.16 : -0.1) });
  p.ball(C, waist, v(0, 3.6, 1.1), v(5, 5.2 - 1.6 * q.lr[1], 4.9 - 1.6 * q.lr[1]), skin, {
    group: 1,
    tex: (s) => {
      if (s.nz > 0.3) {
        s.l += 0.12;
        if (Math.hypot(s.x, s.y + 1.2) < 0.8) return skin[1];
      }
      return tex(s);
    },
  });
  p.ball(C, waist, v(0, 9.8, 0), v(5.4, 5.4, 4.4), skin, {
    group: 1,
    tex: (s) => {
      // die Rippen
      if (s.nz > 0 && Math.abs(s.x) > 0.7) {
        const u = (s.y + Math.abs(s.x) * 0.5) * 0.52 + 20;
        if (u - Math.floor(u) < 0.36) s.l -= 0.2;
      }
      return tex(s);
    },
  });
  for (let i = 0; i < 5; i++) {
    const a = at(C, waist, v(0, 13 - i * 3, -3.6 - (i === 1 || i === 2 ? 0.7 : 0)));
    p.limb(a, add(a, turn(C, v(0, 1.6, -3.6 + i * 0.3))), 1.1 * K, 0.25, C[1], HORN, { group: 3 + i });
  }
  // ---- der Fetzen
  const cloth = who(q) === POT ? COATS[1].sleeve : who(q) === HELM ? RAG : COATS[0].hose;
  p.ball(H, hip, v(0, 0.6, 0), v(4.9, 1.5, 4.5), cloth, { group: 2, tex: (s) => (Math.floor(Math.atan2(s.nx, s.nz) * 3 + 20) % 2 ? void (s.l -= 0.2) : undefined) });
  for (const f of [1, -1]) {
    const z = f * 4.4;
    const u = Math.sin(q.wave * TAU + f);
    const a0 = at(H, hip, v(-2.6, 0.4, z)),
      b0 = at(H, hip, v(2.6, 0.4, z)),
      d: V3 = add(mul(norm(add([0.12 * u, -1, 0.2 * f], mul(q.wind, 0.5))), 7.4 * K), [0, 0, 0]);
    p.skin(a0, low(add(a0, d), 0.7), b0, low(add(b0, mul(d, 0.8)), 0.7), [0, 0, f], 0, cloth, { group: 2, clip: (t, w) => t < 0.7 + 0.3 * noise(Math.floor(w * 4), 3 + f), tex: (s) => (Math.floor(s.y * 5) % 2 ? void (s.l -= 0.16) : undefined) });
  }
}

function tail(p: Puppet, q: Pose, B: Bones): void {
  let a = at(B.H, B.hip, v(0, 0, -3.8)),
    d = turn(B.H, norm([0, -0.3, -1]));
  for (let i = 0; i < 7; i++) {
    const u = Math.sin(q.wave * TAU - i * 0.8);
    d = norm(add(d, add([0.4 * u * (1 - q.off * 0.8), q.off ? -0.3 : i < 2 ? -0.1 : 0.42, 0], mul(q.wind, 0.14))));
    const b = low(add(a, mul(d, 3.7 * K)), 0.8);
    p.limb(a, b, (1.3 - i * 0.1) * K, (1.2 - i * 0.1) * K, [0, 0, -1], flesh(q), { group: 100, tex: (s) => (Math.floor(s.y + 20) % 2 ? void (s.l -= 0.12) : undefined) });
    a = b;
  }
  const w = norm(cross(d, [0.2, 0.1, 1]));
  p.limb(a, add(a, mul(d, 4.6 * K)), 2.2 * K, 0.25, [0, 0, 1], HORN, { group: 101, tex: (s) => void (s.l += 0.1) });
  for (const s of [1, -1]) p.limb(add(a, mul(d, 0.5)), add(a, add(mul(w, s * 3 * K), mul(d, -1.4 * K))), 1.2 * K, 0.25, [0, 0, 1], HORN, { group: 101, tex: (t) => void (t.l += 0.1) });
}

function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = BLOOD;
  if (q.solo === TORN) {
    pieces(p, q);
    return p;
  }
  const B = bones(q, BUILD);
  const { C, waist, N, neck, G, g } = B;
  legs(p, q, B);
  trunk(p, q, B);
  tail(p, q, B);
  p.limb(at(C, waist, v(0, 13.4, 0)), at(N, neck, h(0, 1.8, -0.4)), 2.1 * K, 2.2 * K, C[2], flesh(q), { group: 60 });
  head(p, N, neck, q);
  if (!(q.stowed & EMPTY)) weapon(p, G, g, who(q));
  arms(p, q, B);
  if (q.trail) {
    const tip = who(q) === SPIKE ? 30 : 14;
    for (let i = 0; i <= 6; i++) {
      const b = bones(between(q.trail, q, i / 6), BUILD);
      p.smear.push([at(b.G, b.g, v(0, 0, tip * 0.4)), at(b.G, b.g, v(0, 0, tip))]);
    }
    p.smearCols = SWIPE;
  }
  if (q.lr[1] > 0) shrivel(p, q);
  if (q.spray > 0) spray(p, C, at(C, waist, v(q.spray > 0.45 ? 1.6 : -1.6, 8, 4.6)), q.spray * 0.8, 13);
  if (q.hurt > 0) p.wounds.push({ at: at(C, waist, v(-1, 8.4, 4.4)), r: q.hurt });
  return p;
}

/** An der Luft trocknet er ein: Er schrumpft in sich zusammen, und was er an Spiritus in sich hatte, läuft aus. lr[1] = so weit ist er (0..1) */
function shrivel(p: Puppet, q: Pose): void {
  const k = q.lr[1];
  const c: V3 = [q.hip[0] * K, 0, q.hip[2] * K];
  p.warp((e) => {
    const f = 1 - 0.52 * k;
    return { at: [c[0] + (e[0] - c[0]) * f, 0.6 + (e[1] - 0.6) * (1 - 0.6 * k), c[2] + (e[2] - c[2]) * f], k: f };
  });
  const r = 17 * Math.min(1, k * 1.3) * K;
  p.ball(ID, [c[0], 0.3, c[2]], [0, 0, 0], [r, 0.7, r * 0.8], GLASS, {
    group: 120,
    clip: (x, _y, z) => Math.hypot(x, z * 1.25) < r * (0.84 + 0.16 * Math.sin(Math.atan2(x, z) * 5 + 1)),
    tex: (s) => {
      const d = Math.hypot(s.x, s.z * 1.25) / r;
      return GLASS[d > 0.86 ? 1 : noise(Math.floor(s.x * 0.5 + 30), Math.floor(s.z * 0.8 + q.wave * 3 + 30)) > 0.8 ? 4 : d > 0.6 ? 2 : 3];
    },
  });
}

/** Zerrissen: Kopf, Rumpf, Arme, Beine. q.shells = Bilder danach */
function pieces(p: Puppet, q: Pose): void {
  const t = q.shells;
  const w: Pose = pose({ off: 1, stowed: q.stowed, gm: 2, al: 0, ar: 0, hip: [0, 22, 0], hl: [16, 30, 2], hd: [-16, 30, 2], fl: [4, 4, 1], fr: [-4, 4, 1], lr: [0.6, 0, 0], slide: 0.6, wave: t * 0.13 });
  const B = bones(w, BUILD);
  const bits: [(e: Puppet) => void, V3, V3, number, V3, V3][] = [
    [(e) => (trunk(e, w, B), tail(e, w, B)), at(B.C, B.waist, v(0, 6, 0)), [-1.6, 5.4, -2.4], 4.6 * K, [30, -84, 0], [20, -60, 14]],
    [(e) => head(e, B.N, B.neck, w), at(B.N, B.neck, h(0, 5, 0)), [2.4, 9.6, 1.4], 4.6 * S, [20, 10, 96], [30, 50, 40]],
    [(e) => arms(e, w, B, 1), B.arms[0].e, [6, 7, 1.4], 2 * K, [20, 0, -86], [40, 30, -60]],
    [(e) => arms(e, w, B, -1), B.arms[1].e, [-6.2, 6, 2.6], 2 * K, [-60, 0, 84], [-40, 50, 40]],
    [(e) => legs(e, w, B, 1), B.legs[0].k, [3.6, 5, 3.6], 2.6 * K, [10, 84, 20], [10, 60, 20]],
    [(e) => legs(e, w, B, -1), B.legs[1].k, [-3.4, 6.4, 3], 2.6 * K, [-50, -84, 0], [-20, -50, 30]],
    [(e) => weapon(e, ID, [0, 0, 0], who(q)), [0, 0, 2], [-4.6, 9, -2], 2 * K, [70, 0, 20], [50, 70, 20]],
  ];
  for (const [make, pivot, vel, r, rest, spin] of bits) {
    const e = new Puppet();
    make(e);
    const from: V3 = pivot[1] < 8 ? [vel[0], 24, vel[2]] : pivot;
    const f = toss(from, vel, r, t);
    p.carry(e, f.k < 1 ? rot(spin[0] * t, spin[1] * t, spin[2] * t) : rot(...rest), pivot, f.at);
    if (t > 1) p.wounds.push({ at: add(f.at, [0, 1.4, 2]), r: 2 });
  }
  if (t < 7) spray(p, ID, [0, 24, 2], Math.min(1.6, 0.4 + t * 0.24), 26);
}

// ---------------------------------------------------------------- Bewegungen

/** Er steht nie gerade: krummer Rücken, Knie nach außen, der Kopf weit vorn */
const stance = (...o: Part[]): Pose =>
  pose(
    {
      hip: [0, 21, -2],
      hr: [0, 16, 0],
      cr: [0, 24, 0],
      nr: [0, -36, 0],
      fl: [6, 4, 2],
      fr: [-6, 4, -2],
      tl: [26, 0, 0],
      tr: [-30, 0, 0],
      kl: [0.8, 0, 1],
      kr: [-0.8, 0, 1],
      gm: 2,
      gp: [-14, 25, 9],
      gr: [20, -30, 0],
      al: 0,
      hl: [15, 24, 11],
      el: [1, -0.3, -0.5],
      er: [-1, -0.3, -0.5],
      lr: [0.7, 0, 0],
      slide: 0.2,
    },
    ...o,
  );
/** Der eine sticht, der andere trägt den Spieß quer: a gilt für den Flaschenhals, b für den Ladestock */
type Duo = [Pose, Pose];
const duo = (o: Part, spike: Part = {}): Duo => [stance(o), stance(o, spike, { stowed: SPIKE })];
/** ... und alle drei Gesichter hintereinander */
const thrice = (d: Duo[]): Pose[] => [...d.map((e) => e[0]), ...d.map((e) => ({ ...e[0], stowed: e[0].stowed | POT, trail: e[0].trail && { ...e[0].trail, stowed: POT } })), ...d.map((e) => e[1])];
const same = (poses: Pose[]): Duo[] => poses.map((q) => [q, { ...q, stowed: q.stowed | SPIKE }]);

const guard = (f: number): Duo => {
  const s = Math.sin((f / 4) * TAU);
  // 4: er schüttelt sich das Wasser aus den Ohren, 5: er leckt sich die Finger
  if (f === 4) return duo({ hip: [0, 20, -2], cr: [14, 26, 10], nr: [-20, -30, -26], hl: [17, 20, 6], lr: [1, 0, 0], slide: 0.5, wave: 0.8, spray: 0.3 }, { gp: [-12, 24, 9], gr: [10, -80, 0] });
  if (f === 5) return duo({ hip: [0, 21.6, -2.4], cr: [-6, 20, -4], nr: [10, -24, 12], hl: [3, 33, 17], el: [1, -0.6, 0], slide: 0.75, wave: 0.4 }, { gp: [-12, 24, 9], gr: [6, -82, 0] });
  return duo({ hip: [0.6 * s, 20.6 + 0.8 * s, -2], hr: [0, 16, 3 * s], cr: [4 * s, 25 - 2 * s, -4 * s], nr: [10 * s, -36 + 2 * s, 8 * s], hl: [15, 23 + 2 * s, 11], gp: [-14, 24 - 1.6 * s, 9], gr: [20 + 14 * s, -30, 0], wave: f / 4 }, { gp: [-12, 24 - s, 9], gr: [8, -80 + 3 * s, 0] });
};

const sneak = (ph: number): Duo => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.05) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  return duo(
    {
      hip: [1.6 * w, 20 - 1.2 * c, -2],
      hr: [-10 * s, 18, 6 * w],
      cr: [12 * s, 28 - 2 * c, -8 * w],
      nr: [-4 * s, -40, 8 * w],
      fl: [5, L[1] * 1.1, L[0]],
      fr: [-5, R[1] * 1.1, R[0]],
      tl: [20, L[2], 0],
      tr: [-20, R[2], 0],
      hl: [14, 22 + 3 * c, 13 - 7 * s],
      gp: [-14, 23 - 2 * c, 10 + 7 * s],
      gr: [16, -20 + 10 * s, 0],
      wind: [0.1 * s, 0, -0.3],
      wave: ph,
    },
    { gp: [-13, 22 - 2 * c, 8 + 4 * s], gr: [10, -14 + 6 * s, 0] },
  );
};

/** In großen Sätzen, die Arme über dem Kopf */
const bound = (ph: number): Duo => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.cos(ph * TAU);
  return duo(
    {
      hip: [1.2 * w, 22 - 3 * c, -1],
      hr: [-14 * s, 22, 6 * w],
      cr: [18 * s, 20 - 5 * c, -8 * w],
      nr: [-6 * s, -38 + 5 * c, 6 * w],
      fl: [4, L[1] * 1.1, L[0] * 1.1],
      fr: [-4, R[1] * 1.1, R[0] * 1.1],
      tl: [12, L[2], 0],
      tr: [-12, R[2], 0],
      hl: [16, 40 + 5 * s, 6 - 9 * s],
      el: [1, 0.2, -0.3],
      gp: [-16, 40 - 5 * s, 6 + 9 * s],
      gr: [10, -34 - 20 * s, 0],
      er: [-1, 0.2, -0.3],
      slide: 0.55 + 0.2 * c,
      wind: [0.12 * s, 0.3, -1.3],
      wave: ph * 2,
    },
    // (den Spieß trägt er mit beiden Händen vor sich her)
    { gp: [-11, 25 - 2 * c, 3 + 3 * s], gr: [14, -8 + 7 * c, 0], hl: [2, 26 - 2 * c, 17 + 3 * s], el: [1, -0.4, 0], er: [-1, -0.3, -0.6] },
  );
};

/** Er tänzelt vor einem her, von einem Bein aufs andere, und schneidet Gesichter */
const jig = (ph: number): Duo => {
  const s = Math.sin(ph * TAU),
    c = Math.abs(Math.cos(ph * TAU));
  return duo({ hip: [1.8 * s, 20 + 3 * c, -2], hr: [6 * s, 12, 8 * s], cr: [10 * s, 20, -12 * s], nr: [-14 * s, -30, 14 * s], fl: [6, 4 + 7 * Math.max(0, s), 2], fr: [-6, 4 + 7 * Math.max(0, -s), 1], hl: [17, 33 + 5 * s, 8], gp: [-16, 33 - 5 * s, 8], gr: [20 + 20 * s, -50, 0], slide: 0.6, wave: ph * 2 }, { gp: [-12, 26 - 3 * s, 8], gr: [14 * s, -76, 0] });
};

// ---- Zustechen: Er duckt sich, springt ab und sticht im Flug
const CROUCH = duo({ hip: [-0.6, 15, -4], hr: [-16, 26, 0], cr: [-20, 26, 4], nr: [30, -46, 0], fl: [6.6, 4, 4], fr: [-6.6, 4, -4], hl: [12, 24, 18], gp: [-17, 30, -5], gr: [-6, 6, 0], er: [-0.8, 0.5, -0.6], slide: 0.3, wave: 0.1 }, { gp: [-11, 21, -6], gr: [2, -4, 0], hl: [0, 20, 12], el: [1, -0.4, 0] });
const COIL = duo({ hip: [-0.8, 13.4, -5.4], hr: [-22, 26, 0], cr: [-26, 26, 6], nr: [40, -46, 0], fl: [6.8, 4, 4], fr: [-6.8, 4, -5], hl: [10, 24, 20], gp: [-18, 33, -8], gr: [-10, 10, 0], er: [-0.8, 0.6, -0.6], slide: 0.8, wave: 0.4 }, { gp: [-11, 19, -10], gr: [2, -5, 0], hl: [-1, 18, 8], el: [1, -0.4, 0] });
const LUNGE = duo({ hip: [0.6, 25, 8], hr: [20, 36, 0], cr: [24, 8, -4], nr: [-34, -34, 0], fl: [5, 13, -8], fr: [-5, 9, -13], tl: [10, 60, 0], tr: [-10, 70, 0], hl: [14, 32, -4], gp: [-3, 33, 29], gr: [4, 8, 0], er: [-1, 0, 0.2], slide: 1, wind: [0, 0.2, -1], wave: 0.6 }, { gp: [-6, 29, 18], gr: [2, 2, 0], hl: [2, 30, 29], el: [0.8, -0.4, 0.4] });
const LANDED = duo({ hip: [0.6, 16, 9], hr: [24, 30, 0], cr: [30, 20, -4], nr: [-40, -40, 0], fl: [6, 4, 15], fr: [-6, 5, -2], tr: [-20, 26, 0], hl: [16, 24, 0], gp: [4, 18, 28], gr: [24, 30, 0], er: [-1, 0, 0.2], slide: 0.8, wind: [0, 0.4, -0.3], wave: 0.8 }, { gp: [-4, 19, 20], gr: [6, 14, 0], hl: [4, 18, 30], el: [0.8, -0.4, 0.4] });
const trailed = (a: Duo, b: Duo): Duo => [pose(a[0], { trail: b[0] }), pose(a[1], { trail: b[1] })];
const between2 = (a: Duo, b: Duo, t: number): Duo => [between(a[0], b[0], t), between(a[1], b[1], t)];

// ---- Treffer
const RIGHT = duo({ hip: [0.6, 20, -5], hr: [-30, -8, 8], cr: [-34, -8, 10], nr: [30, 0, 18], fl: [6, 6, 6], hl: [15, 32, 10], gp: [-17, 26, -6], gr: [-60, -10, 0], slide: 0.9, wind: [0.4, 0.4, 0.9], wave: 0.2 });
const LEFT = duo({ hip: [-0.8, 20, -5], hr: [28, -8, -8], cr: [34, -8, -10], nr: [-30, 0, -18], fr: [-6, 6, 4], hl: [16, 26, -8], gp: [-13, 32, 11], gr: [40, -50, 0], slide: 0.9, wind: [-0.4, 0.4, 0.9], wave: 0.6 });
const GUT = duo({ hip: [0, 18, -7], hr: [0, 22, 0], cr: [0, 40, 0], nr: [0, -20, 0], hl: [11, 18, 15], gp: [-12, 18, 14], gr: [30, 20, 0], slide: 1, wind: [0, 0.8, 0.6], wave: 0.4 });

/** Frisch aus der Flasche: ein nasses Knäuel, das sich in der Luft entrollt und auf allen vieren landet. (Das Fliegen selbst besorgt das Spiel.) */
const HATCH: Key[] = [
  [0, stance({ hip: [0, 20, 0], hr: [0, 80, 20], cr: [0, 60, 0], nr: [0, 30, 0], ...LIMP, off: 0, fm: 1, fl: [5, -8, 10], fr: [-5, -8, 10], tl: [0, 40, 0], tr: [0, 40, 0], hl: [8, 20, 10], hd: [-8, 20, 10], lr: [1, 0, 0], slide: 0, spray: 0.6, wave: 0.1 })],
  [1.4, stance({ hip: [0, 24, 0], hr: [30, 200, 0], cr: [0, 50, 0], nr: [0, 10, 0], ...LIMP, off: 0, fm: 1, fl: [6, -10, 9], fr: [-6, -12, 6], tl: [0, 40, 0], tr: [0, 40, 0], hl: [14, 30, 6], hd: [-14, 26, 4], lr: [1, 0, 0], slide: 0.3, spray: 1, wave: 0.4 })],
  [2.8, stance({ hip: [0, 25, 0], hr: [10, 350, 0], cr: [0, 10, 0], nr: [0, -20, 0], ...LIMP, off: 0, fm: 1, fl: [8, -17, 4], fr: [-8, -16, 6], tl: [20, 30, 0], tr: [-20, 30, 0], hl: [21, 36, 4], hd: [-21, 38, 4], lr: [1, 0, 0], slide: 1, wind: [0, 0.8, 0], wave: 0.7 })],
];
const SQUAT = duo({ hip: [0, 12, -2], hr: [0, 34, 0], cr: [0, 30, 0], nr: [0, -56, 0], fl: [8, 4, 2], fr: [-8, 4, -1], hl: [11, 4, 17], gp: [-12, 6, 16], gr: [30, -6, 0], lr: [1, 0, 0], slide: 0.7, wind: [0, -0.4, 0], wave: 0.9 });

// ---------------------------------------------------------------- Sterben
const GONE: Part = { ...LIMP, stowed: EMPTY, slide: 0.8, fm: 1, el: [1, -0.2, -0.4], er: [-1, -0.2, -0.4], lr: [0.6, 0, 0] };
/** Er ist leicht: Der Treffer wirft ihn hoch, er überschlägt sich zweimal und bleibt auf dem Rücken liegen, alle viere von sich gestreckt */
const TUMBLE: Key[] = [
  [0, stance({ hip: [0, 22, -4], hr: [-10, -20, 6], cr: [0, -10, 0], nr: [0, 10, 0], ...GONE, off: 0, fl: [6, -16, 8], fr: [-6, -17, 5], hl: [18, 38, 8], hd: [-18, 36, 6], spray: 0.6, hurt: 2, wind: [0, 0.6, 1.2], wave: 0.1 })],
  [1.6, stance({ hip: [0, 34, -9], hr: [-14, -110, 10], cr: [0, 20, 0], nr: [0, 10, 0], ...GONE, off: 0, fl: [7, -14, 10], fr: [-7, -17, 6], hl: [18, 26, 12], hd: [-18, 28, 6], spray: 1.2, hurt: 2.4, wind: [0, 0.2, 1.4], wave: 0.4 })],
  [3.2, stance({ hip: [0, 29, -16], hr: [-18, -240, 6], cr: [0, 24, 0], nr: [0, 0, 0], ...GONE, fl: [7, -15, 8], fr: [-7, -12, 10], hl: [17, 22, 12], hd: [-17, 28, 8], hurt: 2.6, wind: [0, 0.6, 1], wave: 0.7 })],
  [4.8, stance({ hip: [0, 7, -22], hr: [-20, -440, 0], cr: [0, 8, 0], nr: [0, 10, 0], ...GONE, fl: [8, -17, 9], fr: [-8, -16, 10], hl: [18, 8, -32], hd: [-18, 11, -34], hurt: 2.8, spray: 0.4, wind: [0, 1.2, 0], wave: 1 })],
  [5.8, stance({ hip: [0, 10, -24], hr: [-20, -456, 4], cr: [0, 4, 0], nr: [0, 20, 0], ...GONE, fl: [8, -18, 6], fr: [-8, -17, 7], hl: [20, 12, -30], hd: [-19, 14, -36], hurt: 2.8, wind: [0, -0.6, 0], wave: 1.2 })],
  [7.4, stance({ hip: [0, 4.6, -25], hr: [-20, -450, 0], cr: [0, 2, 0], nr: [30, 6, 0], ...GONE, fl: [10, -17, 3], fr: [-9, -18, 1], tl: [40, 60, 0], tr: [-40, 60, 0], hl: [20, 2.4, -34], hd: [-15, 2.4, -46], hurt: 3, wave: 1.4 })],
];
/** An der Luft vertrocknet er: Er sieht seine Hände an, faltet sich zusammen und läuft aus */
const DRY: Key[] = [
  [0, stance({ hip: [0, 18, -5], hr: [0, 14, 0], cr: [0, 34, 0], nr: [0, -20, 0], ...LIMP, off: 0, stowed: EMPTY, hl: [11, 18, 14], hd: [-11, 18, 14], slide: 1, spray: 0.6, hurt: 2, wind: [0, 0.6, 0.4], wave: 0.1 })],
  [2, stance({ hip: [0, 17, -3], hr: [0, 10, 0], cr: [0, 20, 4], nr: [0, -4, -8], ...LIMP, off: 0, stowed: EMPTY, hl: [7, 27, 18], hd: [-7, 28, 17], slide: 0.5, lr: [0.5, 0.05, 0], wave: 0.5 })],
  [4, stance({ hip: [0, 14, -3], hr: [0, 14, -4], cr: [0, 26, -4], nr: [6, -10, 10], ...LIMP, off: 0, stowed: EMPTY, hl: [8, 25, 17], hd: [-8, 26, 16], slide: 0.8, lr: [0.2, 0.25, 0], wave: 1 })],
  [6.4, stance({ hip: [0, 10, -3], hr: [0, 24, 4], cr: [0, 40, 4], nr: [0, 0, -8], ...LIMP, stowed: EMPTY, hl: [11, 10, 14], hd: [-11, 12, 13], slide: 0.9, lr: [0, 0.6, 0], wave: 1.5 })],
  [9, stance({ hip: [0, 7, -3], hr: [0, 40, 8], cr: [0, 50, 6], nr: [10, 10, 10], ...LIMP, stowed: EMPTY, hl: [12, 4, 12], hd: [-11, 4, 13], slide: 0.7, lr: [0, 0.95, 0], wave: 2 })],
];
/** Kopfüber nach vorn: ein Purzelbaum, wie er ihn sich selbst nicht besser ausgedacht hätte; er landet auf dem Rücken, die Beine schlagen noch auf */
const FLOP: Key[] = [
  [0, stance({ hip: [0, 22, 0], hr: [0, 50, 0], cr: [0, 20, 0], nr: [0, 0, 0], ...GONE, off: 0, fl: [6, -15, -6], fr: [-6, -13, -10], hl: [15, 34, 10], hd: [-15, 34, 10], spray: 0.6, hurt: 2, wind: [0, 0.4, -1], wave: 0.1 })],
  [1.6, stance({ hip: [0, 25, 4], hr: [0, 122, 6], cr: [0, 34, 0], nr: [0, 30, 0], ...GONE, off: 0, fl: [6, -14, 4], fr: [-6, -13, -2], hl: [14, 28, 8], hd: [-14, 28, 6], spray: 1, hurt: 2.4, wind: [0, 0.8, -0.8], wave: 0.4 })],
  [3, stance({ hip: [0, 20, 8], hr: [0, 158, 4], cr: [0, 30, 0], nr: [0, 44, 0], ...GONE, fl: [7, -11, 10], fr: [-7, -9, 11], hl: [17, 20, 2], hd: [-17, 20, 2], hurt: 2.6, wind: [0, 0.4, 0], wave: 0.7 })],
  [4.4, stance({ hip: [0, 13, 13], hr: [0, 214, 0], cr: [0, 30, 0], nr: [0, 30, 0], ...GONE, fl: [7, -13, 9], fr: [-7, -11, 10], hl: [19, 9, 6], hd: [-19, 8, 4], hurt: 2.8, wind: [0, 0.8, 0], wave: 1 })],
  [5.4, stance({ hip: [0, 6, 15], hr: [0, 262, 0], cr: [0, 8, 0], nr: [0, 14, 0], ...GONE, fl: [8, -17, 9], fr: [-8, -15, 11], hl: [20, 5, 1], hd: [-20, 8, -2], hurt: 2.8, wave: 1.2 })],
  [6.4, stance({ hip: [0, 5.4, 15], hr: [0, 268, 0], cr: [0, 2, 0], nr: [0, 6, 0], ...GONE, fl: [9, -19, 5], fr: [-9, -18, 7], hl: [21, 2.4, 1], hd: [-19, 3, -8], hurt: 3, wave: 1.4 })],
  [8, stance({ hip: [0, 4.6, 15], hr: [0, 270, 0], cr: [0, 0, 0], nr: [-34, 4, 0], ...GONE, fl: [10, -18, 1], fr: [-8, -19, 3], tl: [40, 60, 0], tr: [-40, 60, 0], hl: [20, 2.4, 2], hd: [-14, 2.4, -17], hurt: 3, wave: 1.6 })],
];

const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

function moves(): Partial<Record<MoveName, Move>> {
  const still = duo({});
  const all = (d: Duo[]): Move => ({ dirs: 8, poses: thrice(d) }),
    near = (d: Duo[]): Move => ({ dirs: 3, poses: thrice(d) }),
    dead = (d: Duo[]): Move => ({ dirs: 5, poses: thrice(d) });
  const hit = (a: Duo): Duo => [pose(a[0], { spray: 0.6 }), pose(a[1], { spray: 0.6 })];
  return {
    wache: all(upTo(6).map(guard)),
    gehen: all(upTo(8).map((i) => sneak(i / 8))),
    rennen: all(upTo(8).map((i) => bound(i / 8))),
    bereit: near(upTo(8).map((i) => jig(i / 8))),
    hoch: near([between2(still, CROUCH, 0.6), CROUCH, COIL]),
    hieb: near([trailed(LUNGE, COIL), trailed(LANDED, LUNGE), LANDED, between2(LANDED, still, 0.5), between2(LANDED, still, 0.8)]),
    sturz: all([...same(film(HATCH, [0, 0.7, 1.4, 2.1, 2.8])), SQUAT, between2(SQUAT, still, 0.4), between2(SQUAT, still, 0.75)]),
    treffer: all([hit(RIGHT), between2(RIGHT, still, 0.55), hit(LEFT), between2(LEFT, still, 0.55), hit(GUT), between2(GUT, still, 0.5)]),
    todR: dead(same(film(TUMBLE, [0, 0.8, 1.6, 2.4, 3.2, 4, 4.8, 5.3, 5.8, 6.6, 7.4]))),
    todK: dead(same(film(DRY, [0, 0.8, 1.5, 2.2, 3, 4, 4.8, 5.6, 6.4, 7.2, 8, 9]))),
    todD: dead(same(film(FLOP, [0, 0.8, 1.6, 2.3, 3, 3.8, 4.6, 5.5, 6.4, 7.2, 8]))),
    todX: dead(same([0.4, 1.1, 1.9, 2.8, 3.8, 4.9, 6.1, 7.5, 9, 11, 13.5].map((t) => pose({ solo: TORN, shells: t, off: 1 })))),
  };
}

export const FLASCHENTEUFEL = new Figur('te', { rennen: 1.3, gehen: 0.42 }, moves, dress, undefined, 3);
