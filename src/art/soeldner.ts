// Der Söldner: der Spieler, wie ihn ein anderer sieht – und damit jeder, gegen den man im Deathmatch antritt. Was man von sich selbst kennt, hat auch
// er: die bloßen, vernarbten Hände, die Stulpe mit der Messingkante und den zwei Eisenringen, die Brille, durch die man das ganze Spiel sieht, und
// darüber die Stirnlampe mit ihren drei Köpfen. Dazu trägt er am Leib, was er erlegt hat: quer über dem Harnisch den Unterkiefer eines Dämons, auf dem
// Rücken dessen gehörnten Schädel. Vor dem Mund sitzt ein Maulkorb aus Eisen. Man kann es ihm nicht verdenken.
//
// Woran man ihn erkennt: das eine breite Glas, das leuchtet, der lange Mantel, der hinter ihm her schlägt, und die Hörner hinter den Schultern.
//
// Seine Farbe ist ein Schlüssel (FARBE): reines Magenta, das sonst nirgends vorkommt. Erst der Shader setzt dafür die Farbe dessen ein, der gerade
// gemeint ist (SPRITE_FS in gfx/shaders.ts). So kostet ein achter Söldner kein einziges Bild mehr. Seine „Gesichter“ (Figur.faces) sind die elf
// Waffen, die er tragen kann (soeldner-waffen.ts): Jede Bewegung steht einmal je Waffe in moves.
//
// Was in Pose frei ist, heißt hier: stowed = die wievielte Waffe (Bits 0–3), dazu was fehlt (BAR …); lr = [so weit haben sich Läufe oder Trommel
// gedreht, so heiß ist sie, so weit ist der Mund offen]; slide = so weit ist der Vorderschaft zurück; shells = Bilder seit der Explosion.
// worn = 1: Das Glas ist gesprungen, dahinter sieht man ein Auge, der Maulkorb ist ab, der Harnisch durchlöchert, die Schulterplatte fort.
import { emi, ramp, type Col } from '../gfx/pix';
import { at, between, BLAST, bones, eight, Figur, film, kneeAxes, LIMP, loop, pose, RUN, SPIN, spray, TAU, toss, WALK, type Bones, type Build, type Key, type Move, type MoveName, type Part, type Pose } from './figur';
import { add, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type V3 } from './puppe';
import { LINKS, TRAEGT, waffe } from './soeldner-waffen';
import { lane, low, outside, type Body } from './tuch';

/** Der Schlüssel für seine Farbe: Rot gleich Blau, kein Grün. Die Helligkeit bleibt, den Ton setzt der Shader ein */
const FARBE = ramp('#1c001c', '#360036', '#580058', '#7e007e', '#a800a8', '#d400d4');
const GLAS: Col[] = [emi('#3c003c'), emi('#780078'), emi('#c000c0'), emi('#ff00ff')];
const WEISS = emi('#ffffff');

const MANTEL = ramp('#0b0a0d', '#1b181c', '#302a2c', '#4a4040', '#695a54', '#8f7c6e', '#b39d88');
const HOSE = ramp('#0a0c10', '#181c22', '#2a3037', '#414950', '#5d666a', '#7f8884');
const LEDER = ramp('#0e0a0c', '#1f1715', '#362822', '#533e31', '#7a5d46', '#9c7c60');
const EISEN = ramp('#07070e', '#161823', '#2a2e3c', '#454c5e', '#6a7388', '#98a2b6', '#ccd4de');
const ROST = ramp('#100706', '#26110a', '#45200f', '#6b3517', '#925024');
const MESSING: Col[] = ramp('#2c1a08', '#5e3c10', '#946720', '#c89a38', '#f0d478');
const HAUT = ramp('#2e1519', '#5a2f2b', '#87503f', '#ae7455', '#cd9872', '#e4bb93');
const BEIN = ramp('#241a14', '#4e3d2a', '#806a48', '#b1986c', '#d9c798', '#f3e8cc');
const HORN = ramp('#0e0b0a', '#241c16', '#42342a', '#675342', '#8e765e', '#b59b7d');
const BLUT = ramp('#1a0306', '#35060a', '#570a0e', '#7c0e12', '#a31817', '#cf3426');
const LAMPE: Col[] = [emi('#8a7a50'), emi('#ffe9a8'), emi('#ffffff')];
const LEERE: Col = 0x050406;

/** Was ihm fehlt (Pose.stowed, über den vier Bits der Waffe) */
const BAR = 16, // die Kappe mit den Lampen ist weg
  LEER = 32, // er hält keine Waffe
  KOPFLOS = 64;
const WELCHE = 15;
/** Pose.solo: 1 = nur die Kappe, 5 = es zerreißt ihn */
const KAPPE = 1,
  ZERFETZT = 5;

const K = 1.1;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
/** Der Kopf ist etwas zu groß: Auf zwanzig Schritt ist er alles, was man sieht */
const S = K * 1.1;
const h = (x: number, y: number, z: number): V3 => [x * S, y * S, z * S];
const ID: M3 = rot(0, 0, 0);
const BUILDS: Build[] = TRAEGT.map((_, i) => ({ k: K, hip: [4.5, -2, 0], shoulder: [9.6, 16, -0.2], left: LINKS[i], right: [-0.2, -1.8, -0.4], knee: 2.6, hand: 2, arm: 1.06 }));
const skelett = (q: Pose): Bones => bones(q, BUILDS[q.stowed & WELCHE]);

// ---------------------------------------------------------------- Stoffe

/** Eisen: eine Lichtkante, Beulen, in den Winkeln Rost */
const eisen =
  (seed: number, rost = 0.3) =>
  (s: Spot): void => {
    const n = noise(Math.floor(s.x * 0.45 + seed * 5 + 30), Math.floor(s.y * 0.4 + seed + 30));
    if (n > 1 - rost * 0.6) {
      s.ramp = ROST;
      s.l += 0.1;
    }
  };
/** Haut mit Ruß in den Falten */
const haut =
  (seed: number) =>
  (s: Spot): void => {
    if (noise(Math.floor(s.x * 0.5 + seed + 20), Math.floor(s.y * 0.45 + 20)) > 0.8) s.l -= 0.2;
  };
/** Falten eines Ärmels oder Hosenbeins */
const falten =
  (seed: number) =>
  (s: Spot): void => {
    const a = Math.atan2(s.nx, s.nz);
    const f = Math.sin(s.t * 19 + a * 1.7 + seed);
    if (f > 0.72) s.l -= 0.2;
    else if (f < -0.9) s.l += 0.12;
  };

// ---------------------------------------------------------------- Beine

function beine(p: Puppet, q: Pose, B: Bones, only = 0): void {
  for (const { s, left, j, k, a, T, front: f } of B.legs) {
    if (only && s !== only) continue;
    const g = left ? 10 : 20;
    const M = kneeAxes(j, k, a, f);
    p.limb(j, k, 5 * K, 3.7 * K, f, HOSE, { group: g, tex: falten(s * 1.3) });
    p.limb(k, mix(k, a, 0.5), 3.5 * K, 3.1 * K, f, HOSE, { group: g, tex: falten(s * 2.7) });
    // ---- Riemen um den Schenkel, rechts steckt ein Messer darin, links eine Tasche
    p.limb(mix(j, k, 0.5), mix(j, k, 0.64), 4.9 * K, 4.6 * K, f, LEDER, { group: g + 1, tex: (o) => (o.nz > 0.6 && Math.abs(o.x) < 1.1 && Math.abs(o.t - 0.5) < 0.4 ? MESSING[3] : Math.abs(o.t - 0.5) > 0.36 ? void (o.l -= 0.2) : undefined) });
    const u = kneeAxes(j, k, k, f, true);
    if (left) p.box(u, mix(j, k, 0.56), v(4.4, 0, 0.6), v(1.6, 3, 2.6), LEDER, { group: g + 2, tex: (o) => (o.y > 0.8 * K ? void (o.l += 0.2) : Math.abs(o.y - 0.4 * K) < 0.6 ? void (o.l -= 0.3) : undefined) });
    else {
      p.limb(at(u, mix(j, k, 0.56), v(-4.6, -3.4, 0.4)), at(u, mix(j, k, 0.56), v(-4.6, 2.4, 0.4)), 0.9 * K, 1.3 * K, f, LEDER, { group: g + 2 });
      p.limb(at(u, mix(j, k, 0.56), v(-4.6, 2.6, 0.4)), at(u, mix(j, k, 0.56), v(-4.6, 6, 0.4)), 0.95 * K, 1.1 * K, f, BEIN, { group: g + 3 });
    }
    // ---- der Knieschutz: eine Platte mit einem Dorn
    p.ball(M, k, v(0, 0.2, 2), v(3.3, 3.9, 2.4), EISEN, { group: g + 4, tex: (o) => (Math.abs(o.x) < 0.6 ? void (o.l += 0.24) : Math.hypot(o.x / 3.3, o.y / 3.9) > 0.8 * K ? void (o.l -= 0.24) : eisen(s + 4, 0.4)(o)) });
    p.limb(at(M, k, v(0, 0.4, 3.8)), at(M, k, v(0, 1.4, 7)), 1.25 * K, 0.4, f, EISEN, { group: g + 5, tex: (o) => void (o.l += 0.2) });
    // ---- der Stiefel: hoher Schaft, drei Schnallen, Eisenkappe, Profilsohle
    p.limb(mix(k, a, 0.36), add(a, turn(T, [0, 0.2, -0.2])), 3.7 * K, 2.9 * K, f, LEDER, {
      group: g + 6,
      tex: (o) => {
        if (o.t < 0.12) return void (o.l += 0.26);
        const c = (o.t - 0.2) * 3.6;
        if (c > 0 && c < 2.7 && c - Math.floor(c) < 0.34) return o.nz > 0.75 ? MESSING[3] : void (o.l -= 0.3);
      },
    });
    p.ball(T, a, v(0, -1.3, 2.2), v(2.9, 2.6, 5.2), LEDER, { group: g + 6, clip: (_x, y) => y > -2 * K });
    p.ball(T, a, v(0, -1.5, 4.9), v(2.8, 2.3, 3), EISEN, { group: g + 7, clip: (_x, y) => y > -1.9 * K, tex: (o) => (eisen(s + 7, 0.5)(o), o.z < -0.4 ? void (o.l -= 0.2) : undefined) });
    p.box(T, a, v(0, -3.3, 2), v(2.9, 0.7, 5.3), LEDER, { group: g + 8, tex: (o) => (Math.floor(o.z * 0.6 + 40) % 2 ? LEERE : LEDER[1]) });
  }
}

// ---------------------------------------------------------------- Arme

function arme(p: Puppet, q: Pose, B: Bones, only = 0): void {
  const { C } = B;
  const fw = C[2];
  for (const { s, left, sh, e, hand, M } of B.arms) {
    if (only && s !== only) continue;
    const g = left ? 40 : 30;
    const A = kneeAxes(sh, e, e, fw, true);
    p.ball(A, sh, [0, 0, 0], v(4.2, 4.2, 4.2), MANTEL, { group: g });
    p.limb(sh, e, 4.1 * K, 3.3 * K, fw, MANTEL, { group: g, tex: falten(s * 2.1) });
    // ein Streifen Stoff um den Oberarm: seine Farbe, auch wenn man ihn nur von der Seite sieht
    p.limb(mix(sh, e, 0.56), mix(sh, e, 0.78), 4 * K, 3.8 * K, fw, FARBE, { group: g + 1, tex: (o) => (o.t < 0.14 || o.t > 0.86 ? void (o.l -= 0.3) : undefined) });
    p.limb(e, mix(e, hand, 0.42), 3.3 * K, 3.1 * K, fw, MANTEL, { group: g, tex: falten(s * 3.3) });
    // ---- die Stulpe: zwei Eisenringe, dann die Messingkante mit Nieten (so sieht man sie an der eigenen Hand)
    for (const t of [0.34, 0.5]) p.limb(mix(e, hand, t), mix(e, hand, t + 0.09), 3.9 * K, 3.8 * K, fw, EISEN, { group: g + 2, tex: (o) => void (o.l = o.l * 0.8 - 0.04) });
    p.limb(mix(e, hand, 0.44), mix(e, hand, 0.66), 3.3 * K, 2.9 * K, fw, LEDER, { group: g + 3 });
    p.limb(mix(e, hand, 0.64), mix(e, hand, 0.76), 3.5 * K, 3.2 * K, fw, MESSING, { group: g + 4, tex: (o) => (Math.floor((Math.atan2(o.nx, o.nz) / TAU) * 9 + 20) % 2 ? void (o.l -= 0.34) : undefined) });
    // ---- die bloße Hand: Handrücken, drei Finger, Daumen; quer darüber eine Narbe
    p.limb(mix(e, hand, 0.74), hand, 2 * K, 1.9 * K, fw, HAUT, { group: g + 5, tex: haut(3) });
    p.ball(M, hand, v(0, 0.4, 0), v(2.3, 2.7, 1.9), HAUT, { group: g + 5, tex: (o) => (Math.abs(o.x - o.y * 0.7) < 0.5 && o.nz > 0.2 ? HAUT[5] : haut(5)(o)) });
    for (const x of [-1.4, 0.1, 1.6]) {
      const a = at(M, hand, v(x, 2.2, 0.5)),
        b = low(at(M, hand, v(x * 1.1, 3.4, 2.2)), 0.8);
      p.limb(a, b, 1 * K, 0.85 * K, fw, HAUT, { group: g + 6, tex: (o) => (o.t < 0.3 ? void (o.l += 0.14) : undefined) });
      p.limb(b, low(at(M, hand, v(x, 2.2, 3.4)), 0.8), 0.85 * K, 0.75 * K, fw, HAUT, { group: g + 6, tex: (o) => void (o.l -= 0.12) });
    }
    p.limb(at(M, hand, v(-s * 1.6, -0.2, 0.8)), low(at(M, hand, v(-s * 2, 1.8, 2.6)), 0.8), 1 * K, 0.85 * K, fw, HAUT, { group: g + 6 });
  }
  // ---- rechts die Schulterplatte: drei Lagen, ein Streifen in seiner Farbe, drei Dornen
  if (q.worn || (only && only !== -1)) return;
  const r = B.arms[1];
  const A = kneeAxes(r.sh, r.e, r.e, fw, true);
  for (let i = 2; i >= 0; i--)
    p.ball(times(A, rot(0, 0, 10 + i * 12)), add(r.sh, turn(A, v(-0.6 - i * 0.9, 1 - i * 2.4, 0))), [0, 0, 0], v(5.3 - i * 0.3, 3.6, 5.4 - i * 0.3), EISEN, {
      group: 37 + (i & 1),
      clip: (_x, y) => y > -1.4 * K,
      tex: (o) => {
        if (o.y < -0.5 * K) o.l += 0.28;
        else if (i === 1 && o.y < 1.2 * K) o.ramp = FARBE;
        else eisen(12 + i, 0.3)(o);
      },
    });
  for (const z of [-2.8, 0.2, 3.2]) {
    const a = add(r.sh, turn(A, v(-2.2, 3.4, z)));
    p.limb(a, add(a, turn(A, v(-2.6, 3.8, z * 0.3))), 1.3 * K, 0.35, fw, BEIN, { group: 39, tex: (o) => void (o.l += 0.1) });
  }
}

// ---------------------------------------------------------------- Rumpf

const HARNISCH: V3 = v(0, 9.6, 0.4),
  BAUCH: V3 = v(8.3, 8.8, 6.6);
/** Ort auf dem Harnisch zu (x, y) am Oberkörper; out = so weit davor */
const davor = (x: number, y: number, out = 0, back = false): V3 => {
  const a = (x * K) / BAUCH[0],
    b = (y * K - HARNISCH[1]) / BAUCH[1];
  const z = BAUCH[2] * Math.sqrt(Math.max(0.02, 1 - a * a - b * b)) + out;
  return [x * K, y * K, HARNISCH[2] + (back ? -z : z)];
};
const LOECHER = [[-3.4, 12], [2.6, 4.8], [4.4, 11.4]] as const;

function rumpf(p: Puppet, q: Pose, B: Bones, worn: number): void {
  const { H, hip, C, waist } = B;
  const fw = C[2];
  p.ball(H, hip, [0, 0, 0], v(6.8, 4.8, 5.2), HOSE, { group: 1 });
  p.ball(C, waist, HARNISCH, BAUCH, EISEN, {
    group: 2,
    tex: (s) => {
      const x = s.x / K,
        y = (s.y + HARNISCH[1]) / K;
      if (s.nz < -0.25) return void ((s.ramp = MANTEL), (s.l += Math.abs(x) < 0.5 ? -0.3 : 0));
      eisen(3, 0.34)(s);
      if (worn)
        for (const [a, b] of LOECHER) {
          const d = Math.hypot(x - a, y - b);
          if (d < 1.1) return LEERE;
          if (d < 2) return BLUT[y < b ? 4 : 3];
          // daraus läuft es
          if (Math.abs(x - a) < 0.8 && y < b && y > b - 4.5) return BLUT[3];
        }
      if (Math.abs(x) < 0.55) s.l += 0.2;
      else if (x > 0 && x < 1.7) s.l -= 0.14;
      // zwei Schienen über dem Bauch
      if (y < 5.4 && y > 1.4) s.l += Math.abs(y - 3.4) < 0.45 || y < 2 ? -0.32 : 0.06;
    },
  });
  // ---- die Trophäe: der Unterkiefer eines Dämons, quer über die Brust genagelt, die Zähne nach oben
  const bogen = (t: number): V3 => at(C, waist, davor(6.2 * Math.sin(t * 1.25), 8.2 + 3.4 * (1 - Math.cos(t * 1.25)), 0.9));
  for (let i = 0; i < 6; i++) p.limb(bogen(-1 + i / 3), bogen(-1 + (i + 1) / 3), 1.4 * K, 1.4 * K, fw, BEIN, { group: 5, tex: (s) => (s.nx * s.nx > 0.5 ? void (s.l -= 0.1) : undefined) });
  for (let i = 0; i < 6; i++) {
    const t = -0.9 + i * 0.36,
      big = i === 0 || i === 5 ? 4.2 : 2.9;
    const a = bogen(t);
    p.limb(a, add(a, turn(C, v(-t * 0.6, big, 0.9))), 1.15 * K, 0.35, fw, BEIN, { group: 6 + (i & 1), tex: (s) => void (s.l += 0.2) });
  }
  // ---- Patronengurt von der linken Schulter zur rechten Hüfte: dicke Schrotpatronen
  const gurt = (t: number, back: boolean): V3 => at(C, waist, davor(6.6 - 13.4 * t, 16 - 13 * t, 0.9, back));
  for (const back of [false, true]) for (let i = 0; i < 4; i++) p.limb(gurt(i / 4, back), gurt((i + 1) / 4, back), 1.5 * K, 1.5 * K, back ? mul(fw, -1) : fw, LEDER, { group: 8 });
  for (let i = 0; i < 5; i++) {
    const o = gurt(0.12 + i * 0.19, false),
      d = turn(C, norm([0.7, 0.72, 0]));
    p.limb(add(add(o, mul(d, -1.9 * K)), turn(C, [0, 0, 1])), add(add(o, mul(d, 1.9 * K)), turn(C, [0, 0, 1])), 1.15 * K, 1.15 * K, fw, FARBE, { group: 9 + (i & 1) * 90, tex: (s) => (s.t < 0.4 ? void (s.ramp = MESSING) : undefined) });
  }
  // ---- Gürtel: Schnalle, und daran schlagen an einer Kette die Marken derer, die er schon hat
  p.ball(C, waist, v(0, 0.7, 0), v(7.4, 1.9, 6), LEDER, { group: 3, tex: (o) => (o.nz > 0.85 && Math.abs(o.x) < 2 * K ? (Math.abs(o.x) < 0.9 * K && Math.abs(o.y) < 0.7 * K ? LEERE : MESSING[o.y > 0 ? 4 : 3]) : undefined) });
  for (let j = 0; j < 3; j++) {
    const a = at(C, waist, v(-5 + j * 1.9, -0.6, 5.6 + j * 0.4));
    const u = Math.sin(q.wave * TAU + j * 1.3);
    const d = norm(add([0.24 * u, -1, 0.14 * Math.cos(q.wave * TAU + j)], mul(q.wind, 0.5)));
    const b = low(add(a, mul(d, (2.6 + j) * K)), 1),
      c = low(add(b, mul(d, 3.4 * K)), 0.8);
    p.limb(a, b, 0.6 * K, 0.6 * K, fw, EISEN, { group: 50 });
    p.limb(b, c, 1.3 * K, 1.3 * K, fw, EISEN, { group: 51 + j, tex: (s) => (Math.abs(s.t - 0.5) < 0.16 ? void (s.l -= 0.3) : void (s.l += 0.26)) });
  }
  schal(p, q, B);
  trophaee(p, B, q);
}

/** Das Tuch um den Hals, in seiner Farbe: vorn ein Zipfel, hinten zwei lange Enden, die hinter ihm her schlagen */
function schal(p: Puppet, q: Pose, B: Bones): void {
  const { C, waist } = B;
  const M = times(C, rot(0, 9, 0));
  p.ball(M, at(C, waist, v(0, 16.6, 0.5)), [0, 0, 0], v(6, 2.4, 5.6), FARBE, { group: 52, tex: (s) => (Math.sin(Math.atan2(s.nx, s.nz) * 5 + s.y * 1.5) > 0.5 ? void (s.l -= 0.24) : undefined) });
  p.ball(M, at(C, waist, v(0, 18.2, 0.3)), [0, 0, 0], v(4.9, 1.9, 4.6), FARBE, { group: 53, tex: (s) => (Math.sin(Math.atan2(s.nx, s.nz) * 4 + 1) > 0.6 ? void (s.l -= 0.2) : void (s.l += 0.08)) });
  const off = outside([[at(C, waist, v(0, 4, 0)), at(C, waist, v(0, 13, 0)), 7.4 * K]], 0.6);
  const bahn = (a: V3, n: number, l: number, ph: number, breit: number, pull: V3, out: V3, side: V3): void => {
    const L = lane(q, a, n, l * K, ph, { pull: add(pull, mul(q.wind, 1.15)), more: 0.1, out, spread: 0.12, side, curl: 1.2 }, off);
    for (let i = 0; i < n; i++) {
      const r = (k: number): V3 => mul(side, breit * K * (1 - (0.35 * k) / n) * (k === 0 ? 0.6 : 1));
      p.cloth(add(L[i], r(i)), add(L[i + 1], r(i + 1)), add(L[i], mul(r(i), -1)), add(L[i + 1], mul(r(i + 1), -1)), FARBE, {
        group: 54,
        clip: (x, y) => i < n - 1 || x < 0.55 + 0.45 * noise(Math.floor(y * 4), 7),
        tex: (s) => (Math.abs(s.y - 0.5) > 0.4 ? void (s.l -= 0.2) : Math.sin(s.y * 9 + i) > 0.6 ? void (s.l -= 0.16) : undefined),
      });
    }
  };
  bahn(at(C, waist, v(2.6, 16, 6)), 3, 3, 0.4, 2.2, [0, -1, 0], C[2], C[0]);
  for (const s of [1, -1]) bahn(at(C, waist, v(s * 3.9, 17.4, -4.6)), 5, 4, s + 1, 1.7, [s * 0.36, -0.8, 0], mul(C[2], -1), C[0]);
}

/** Auf dem Rücken: ein gehörnter Dämonenschädel, mit Riemen festgezurrt. In den Höhlen glimmt es in seiner Farbe */
function trophaee(p: Puppet, B: Bones, q: Pose): void {
  const { C, waist } = B;
  const M = times(C, rot(180, 8, 6)),
    o = at(C, waist, v(0, 9.6, -8.2));
  p.ball(M, o, v(0, 1.6, 0), v(5.2, 4.7, 3.6), BEIN, {
    group: 60,
    tex: (s) => {
      const x = Math.abs(s.x) / K,
        y = s.y / K;
      if (s.nz > 0) {
        if (Math.hypot((x - 2.2) / 1.5, (y + 0.9 + 0.35 * x) / 1.35) < 1) return q.off < 0.5 && Math.hypot(x - 2.1, y + 1.7) < 0.85 ? GLAS[2] : LEERE;
        // ein Sprung von der Stirn
        if (Math.abs(s.x / K - 0.6 - 0.5 * Math.sin(y * 2.4)) < 0.45 && y > 1) s.l -= 0.45;
      }
      if (y > 2.8) s.l += 0.1;
    },
  });
  p.ball(M, o, v(0, -3, 1.3), v(2.8, 3.2, 2.9), BEIN, { group: 60, tex: (s) => (s.nz > 0.3 && Math.abs(s.x) < 1.1 * K && s.y > -0.2 && s.y < 1.5 * K ? LEERE : s.y < -1.3 * K && Math.floor(s.x * 0.7 + 20) % 2 ? LEERE : undefined) });
  for (const s of [1, -1]) {
    const c: V3[] = [v(s * 4, 3.4, 0), v(s * 8, 6.4, -0.4), v(s * 11.6, 5, 0.8), v(s * 12.4, 1, 2), v(s * 10.2, -1.4, 3)].map((e) => at(M, o, e));
    for (let i = 0; i < 4; i++)
      p.limb(c[i], c[i + 1], (2.5 - i * 0.5) * K, (i === 3 ? 0.4 : 2 - i * 0.5) * K, M[2], HORN, {
        group: 61,
        tex: (t) => {
          const w = (i + t.t) * 2.5;
          if (w - Math.floor(w) < 0.36) t.l -= 0.24;
          t.l += 0.05 * i + 0.08;
        },
      });
    p.limb(at(C, waist, v(s * 5.4, 17, -2.6)), at(M, o, v(-s * 3.2, 4, 2.4)), 1.1 * K, 1.1 * K, mul(C[2], -1), LEDER, { group: 62 });
    p.limb(at(C, waist, v(s * 6.8, 3, -4)), at(M, o, v(-s * 2, -2, 2.8)), 1.1 * K, 1.1 * K, mul(C[2], -1), LEDER, { group: 62 });
  }
}

/** Der Mantel: vorn offen, hinten geschlitzt, der Saum zerfetzt. Innen ist er in seiner Farbe gefüttert – man sieht es, wenn er rennt */
function mantel(p: Puppet, q: Pose, B: Bones): void {
  const { C, waist, legs } = B;
  const leib: Body = legs.flatMap(({ j, k, a }): Body => [[j, k, 5 * K], [k, a, 3.8 * K]]);
  const off = outside(leib, 0.9);
  // Winkel der Bahnen: 0 = vorn
  const W = [0.95, 1.45, 2, 2.55, 3.05, 3.24, 3.74, 4.28, 4.83, 5.33];
  const bahnen = W.map((w, i) => {
    const s = Math.sin(w),
      c = Math.cos(w);
    const a = at(C, waist, v(s * 7.5, 1.4, c * 6.1));
    const out = turn(C, norm([s, 0, c]));
    return lane(q, a, 5, 4.5 * K, i * 0.55, { pull: add([0, -1, 0], mul(q.wind, 0.62)), more: 0.16, out, spread: 0.24, side: turn(C, [c, 0, -s]), curl: 0.7 }, off);
  });
  for (let j = 0; j < W.length - 1; j++) {
    // der Schlitz
    if (j === 4) continue;
    const L = bahnen[j],
      R = bahnen[j + 1];
    for (let i = 0; i < 5; i++)
      p.cloth(L[i], L[i + 1], R[i], R[i + 1], MANTEL, {
        group: 55,
        clip: (x, y) => i < 4 || x < 0.45 + 0.55 * noise(Math.floor(y * 3) + j * 3, 11),
        tex: (s) => {
          // (Innen ist die Seite, zu der die Bahnen linksherum laufen)
          if (s.z < 0) return void ((s.ramp = FARBE), (s.l = s.l * 0.66 + (i & 1 ? 0.02 : 0.06)));
          s.l += 0.05;
          // außen: Nähte längs, quer eine Falte, über dem Saum ein Streifen in seiner Farbe, darunter Schlamm
          if (s.y < 0.13) s.l -= 0.26;
          else if (s.y > 0.84) s.l += 0.12;
          if (i === 3 && s.x > 0.25 && s.x < 0.9) s.ramp = FARBE;
          else if (i === 4) s.l -= 0.12 + 0.2 * s.x;
          else if (i === 1 && Math.abs(s.x - 0.5 - 0.2 * Math.sin(j * 2)) < 0.14) s.l -= 0.22;
        },
      });
  }
  // ---- der Mantel um den Rücken, vorn zwei Aufschläge
  p.ball(C, waist, v(0, 9.4, -0.6), v(9.3, 9.4, 7.4), MANTEL, {
    group: 4,
    clip: (x, y, z) => z < 1.6 * K - Math.abs(x) * 0.1 && y > -8.4 * K,
    tex: (s) => (Math.abs(s.x) < 0.6 ? void (s.l -= 0.3) : Math.abs(s.y + 2 * K) < 0.6 ? void (s.l -= 0.2) : undefined),
  });
  for (const s of [1, -1])
    for (let i = 0; i < 3; i++) {
      const c = [v(s * 4.4, 16.4, 4.8), v(s * 7, 12, 5.2), v(s * 8, 6.4, 4.6), v(s * 7.6, 1.6, 4)];
      p.limb(at(C, waist, c[i]), at(C, waist, c[i + 1]), (2 - i * 0.2) * K, (1.8 - i * 0.2) * K, C[2], MANTEL, { group: 56, tex: (t) => (Math.sign(t.x) === -s ? void (t.l += 0.16) : undefined) });
    }
}

// ---------------------------------------------------------------- Der Kopf

/** Die Kappe aus Leder mit dem Eisenband und den drei Lampen darauf (auch allein, wenn sie davonfliegt). off = sie sind aus */
export function kappe(p: Puppet, M: M3, o: V3, off: boolean): void {
  p.ball(M, o, h(0, 7, -0.4), h(5.3, 5.9, 5.9), LEDER, {
    group: 70,
    clip: (_x, y, z) => y > (0.6 - (z < 0 ? 2.6 : 0)) * S,
    tex: (s) => {
      const a = Math.atan2(s.x, s.z) * 1.3;
      if (Math.abs(a - Math.round(a)) < 0.1 && s.y > 1.6 * S) s.l -= 0.3;
      if (s.y < 1.9 * S && s.z > -1) return void ((s.ramp = EISEN), (s.l += Math.floor(Math.atan2(s.nx, s.nz) * 4 + 40) % 3 ? 0.04 : 0.34));
    },
  });
  // ein Band über den Scheitel, hinten der Akku, daran ein Kabel
  for (let i = 0; i < 5; i++) {
    const e = (t: number): V3 => at(M, o, h(0, 7 + 6.3 * Math.cos(t), -0.4 + 6.3 * Math.sin(t)));
    p.limb(e(1.1 - i * 0.56), e(1.1 - (i + 1) * 0.56), 1.3 * S, 1.3 * S, M[1], EISEN, { group: 71, tex: (s) => void (s.l += 0.06) });
  }
  p.box(M, o, h(0, 6.6, -6.4), h(2.8, 2.2, 1.5), EISEN, { group: 72, tex: (s) => (s.nz < -0.5 && Math.abs(s.y) < 0.7 && Math.abs(s.x) < 1.6 * S ? (off ? LEERE : GLAS[2]) : undefined) });
  // ---- drei Köpfe: zwei unten, einer oben
  p.box(M, o, h(0, 11.8, 3.6), h(3.2, 1.1, 1.2), EISEN, { group: 73 });
  for (const [x, y] of [[-2.8, 11.8], [2.8, 11.8], [0, 14.8]]) {
    const T = times(M, rot(x * 1.5, 4, 0));
    p.tube(T, at(M, o, h(x, y, 4.4)), h(0, 0, 0.4), 2.15 * S, 2.2 * S, EISEN, {
      group: 74 + (y > 12 ? 1 : 0),
      tex: (s) => {
        const r = Math.hypot(s.x, s.y) / S;
        if (s.nz > 0.7) return r < 1.4 ? (off ? 0x2a2a30 : LAMPE[r < 0.8 ? 2 : 1]) : EISEN[4];
        if (Math.abs(s.z) < 0.5) s.l -= 0.24;
      },
    });
    if (!off) p.glow.push(at(T, at(M, o, h(x, y, 4.4)), h(0, 0, 3.4)));
  }
}

function kopf(p: Puppet, M: M3, o: V3, q: Pose): void {
  const worn = q.worn;
  const open = q.lr[2];
  const an = q.off < 0.5;
  // ---- Schädel, Ohren, kurz geschorener Hinterkopf mit einer vernähten Narbe
  p.ball(M, o, h(0, 5.9, 0), h(4.6, 5.6, 5), HAUT, {
    group: 63,
    tex: (s) => {
      if (s.nz < -0.2 || s.y > 2.6 * S) {
        s.ramp = LEDER;
        s.l -= 0.06;
        if (Math.abs(s.x - 1 - s.y * 0.4) < 0.6) return HAUT[Math.floor(s.y * 0.9 + 20) % 2 ? 2 : 5];
      } else haut(2)(s);
    },
  });
  for (const s of [1, -1]) p.ball(M, o, h(s * 4.7, 5, -0.6), h(1, 1.9, 1.5), HAUT, { group: 64 });
  // ---- Kinn und Mund: gebleckte Zähne, ob er lacht oder schreit
  const J = times(M, rot(0, 16 * open, 0)),
    j = at(M, o, h(0, 3.4, 0.4));
  p.ball(J, j, h(0, -1.4 - open, 1.9), h(3.7, 2.5, 3.3), HAUT, { group: 63, tex: (s) => (s.y < 0.4 && Math.sin(s.x * 3 + s.y * 2) > 0.2 ? void (s.l -= 0.16) : undefined) });
  p.ball(M, o, h(0, 2 - open * 0.8, 4.6), h(3.1, 1.5 + 1.3 * open, 1.9), BEIN, { group: 65, tex: (s) => (Math.abs(s.y) < (0.28 + 1.2 * open) * S ? LEERE : Math.floor(s.x * 0.75 + 20.5) % 3 === 0 ? BEIN[1] : BEIN[s.y > 0 ? 5 : 4]) });
  p.ball(M, o, h(0, 4.3, 5), h(1.2, 1.3, 1.2), HAUT, { group: 63, tex: (s) => void (s.l += 0.1) });
  if (!worn) {
    // ---- der Maulkorb: vier senkrechte Stäbe zwischen zwei Bügeln, ein Riemen um den Kopf
    for (const y of [3.5, -0.2]) for (const s of [1, -1]) {
      p.limb(at(M, o, h(0, y, 7.1)), at(M, o, h(s * 3.5, y, 5.6)), 0.95 * S, 0.95 * S, M[2], EISEN, { group: 66, tex: (t) => void (t.l = t.l * 0.7 + 0.02) });
      p.limb(at(M, o, h(s * 3.5, y, 5.6)), at(M, o, h(s * 4.8, y + 0.6, 0.6)), 0.95 * S, 0.9 * S, M[2], y > 1 ? LEDER : EISEN, { group: 66 });
    }
    for (const x of [-2.9, 0, 2.9]) p.limb(at(M, o, h(x, 3.5, 7.1 - Math.abs(x) * 0.36)), at(M, o, h(x * 0.9, -0.2, 7 - Math.abs(x) * 0.36)), 0.85 * S, 0.85 * S, M[2], EISEN, { group: 67, tex: (t) => void (t.l = t.l * 0.7 + 0.06) });
  }
  // ---- die Brille: ein einziges Glas um das halbe Gesicht, über der Nase ausgeschnitten, gefasst in Gummi
  p.ball(M, o, h(0, 6.3, 0.8), h(5.7, 3.9, 6.1), EISEN, {
    group: 68,
    clip: (x, y, z) => z > -0.6 * S && !(Math.abs(x) < 1.4 * S && y < -2 * S),
    tex: (s) => {
      const x = s.x / S,
        y = s.y / S;
      const rand = Math.abs(y) > 2.75 || s.z < 1.1 * S || (Math.abs(x) < 2.1 && y < -1.4);
      if (rand) return void ((s.ramp = EISEN), (s.l += y > 0 ? 0.14 : -0.1));
      if (worn && x < 0.4) {
        // gesprungen: dahinter ein aufgerissenes Auge
        const r = Math.hypot(x + 2.1, y * 1.1);
        if (r < 1.5) return r < 0.7 ? LEERE : 0xe8dccb;
        if (r < 2) return BLUT[3];
        return Math.abs(x + y) < 0.5 ? EISEN[6] : LEERE;
      }
      if (!an) return Math.abs(x - y - 1) < 0.5 ? EISEN[4] : EISEN[1];
      // ein Streif Licht läuft schräg darüber
      if (Math.abs(x - y * 0.8 - 2.2) < 0.6) return WEISS;
      return GLAS[y > 1.2 ? 3 : y > -0.9 ? 2 : 1];
    },
  });
  for (const s of [1, -1]) p.limb(at(M, o, h(s * 5.3, 6.8, 0.6)), at(M, o, h(s * 3, 6.2, -4.8)), 1.1 * S, 1.1 * S, M[1], LEDER, { group: 69 });
  if (an) p.glow.push(at(M, o, h(2.4, 6.6, 6.2)), ...(worn ? [] : [at(M, o, h(-2.4, 6.6, 6.2))]));
  if (!(q.stowed & BAR)) kappe(p, M, o, !an);
  else {
    // darunter: geschoren, mit Schorf
    p.ball(M, o, h(0, 7.4, -0.4), h(4.9, 5, 5.3), LEDER, { group: 70, clip: (_x, y) => y > 0.4 * S, tex: (s) => (noise(Math.floor(s.x * 0.5 + 20), Math.floor(s.z * 0.5 + 20)) > 0.72 ? void (s.ramp = BLUT) : void (s.l -= 0.05)) });
  }
}

/** Der Hals, wo eben noch der Kopf war */
function stumpf(p: Puppet, B: Bones): void {
  const { C, waist } = B;
  p.limb(at(C, waist, v(0, 16, 0)), at(C, waist, v(0.4, 21.4, 0.4)), 3 * K, 2.5 * K, C[2], BLUT, { group: 63, tex: (s) => (s.t > 0.7 && Math.hypot(s.x, s.z) < 1.3 ? BEIN[4] : Math.sin(s.x * 2 + s.y) > 0.3 ? void (s.l -= 0.2) : undefined) });
  p.limb(at(C, waist, v(-1.6, 20, 0.6)), at(C, waist, v(-3.4, 22.6, 1.4)), 1.2 * K, 0.5, C[2], HAUT, { group: 64 });
  p.limb(at(C, waist, v(1.8, 20, -0.6)), at(C, waist, v(3.4, 21.6, -1)), 1.2 * K, 0.5, C[2], BLUT, { group: 64 });
}

// ---------------------------------------------------------------- Zusammengesetzt

function dress(q: Pose): Puppet {
  const p = new Puppet();
  p.blood = BLUT;
  const B = skelett(q);
  const { H, hip, C, waist, N, neck, G, g } = B;
  const w = q.stowed & WELCHE;
  if (q.solo === KAPPE) {
    kappe(p, H, add(hip, turn(H, h(0, -9, 0))), q.off > 0.5);
    return p;
  }
  if (q.solo === ZERFETZT) {
    stuecke(p, q);
    return p;
  }
  beine(p, q, B);
  rumpf(p, q, B, q.worn);
  mantel(p, q, B);
  if (q.stowed & KOPFLOS) stumpf(p, B);
  else {
    p.limb(at(C, waist, v(0, 15.5, 0)), at(N, neck, h(0, 3, 0.3)), 2.9 * K, 2.8 * K, [0, 0, 1], HAUT, { group: 63 });
    kopf(p, N, neck, q);
  }
  if (!(q.stowed & LEER)) {
    p.muzzle = waffe(p, w, G, g, { fire: q.fire > 0, dreh: q.lr[0], zug: q.slide, heiss: q.off < 0.5 ? q.lr[1] : 0 });
    if (q.fire && w > 0 && w < 6) p.flame = { at: p.muzzle, dir: G[2], size: [0, 9, 10, 17, 21, 14][w] + (q.fire % 2) * 2, shape: q.fire - 1 };
  }
  arme(p, q, B);
  if (q.trail) {
    for (let i = 0; i <= 6; i++) {
      const b = skelett(between(q.trail, q, i / 6));
      p.smear.push([at(b.G, b.g, v(0, 0, 9)), at(b.G, b.g, v(0, 0, 25))]);
    }
    p.smearCols = [0x2c3240, 0x6a7388, 0xccd4de, 0xffffff];
  }
  const wunde = at(C, waist, v(-2, 10, 7));
  if (q.stowed & KOPFLOS) {
    if (q.spray > 0) spray(p, C, at(C, waist, v(0, 23, 1)), q.spray, 26);
  } else if (q.spray > 0) spray(p, C, wunde, q.spray, 19);
  if (q.hurt > 0) p.wounds.push({ at: wunde, r: q.hurt }, { at: at(C, waist, v(3, 5.4, 6.6)), r: q.hurt * 0.6 });
  return p;
}

/** Es zerreißt ihn: jedes Stück fliegt für sich. q.shells = Bilder danach */
function stuecke(p: Puppet, q: Pose): void {
  const t = q.shells,
    w = q.stowed & WELCHE;
  const r0: Pose = pose({ off: 1, stowed: w, gm: 2, al: 0, ar: 0, hl: [18, 40, 2], hd: [-18, 40, 2], fl: [4.8, 4, 1], fr: [-4.8, 4, 1], wave: t * 0.13 });
  const B = skelett(r0);
  const { C, waist, N, neck } = B;
  const teile: [(e: Puppet) => void, V3, V3, number, V3, V3][] = [
    [(e) => (rumpf(e, r0, B, 1), stumpf(e, B)), at(C, waist, v(0, 8, 0)), [1.2, 5.6, -2.2], 7 * K, [-30, -86, 0], [24, -60, 12]],
    [(e) => kopf(e, N, neck, { ...r0, worn: 1, stowed: w | BAR }), at(N, neck, h(0, 5, 0)), [-3.2, 10, 1.8], 4.8 * K, [-36, 20, 84], [-30, 40, 56]],
    [(e) => kappe(e, N, neck, true), at(N, neck, h(0, 9, 0)), [3.8, 12.6, 0.4], 4.6 * K, [30, 10, 110], [30, 36, 62]],
    [(e) => arme(e, { ...r0, worn: 1 }, B, 1), B.arms[0].e, [6.6, 7.4, 1.2], 3.2 * K, [20, 0, -88], [40, 30, -60]],
    [(e) => arme(e, r0, B, -1), B.arms[1].e, [-7, 6.2, 2.4], 3.4 * K, [-60, 0, 86], [-40, 50, 44]],
    [(e) => beine(e, r0, B, 1), B.legs[0].k, [3.8, 5.2, 3.2], 4 * K, [14, 86, 20], [10, 60, 22]],
    [(e) => beine(e, r0, B, -1), B.legs[1].k, [-3.6, 6.6, 2.8], 4 * K, [-50, -84, 0], [-20, -52, 30]],
    [(e) => void waffe(e, w, ID, [0, 0, 0], { fire: false, dreh: 0, zug: 0, heiss: 0 }), [0, 1.5, 8], [6.4, 10.4, -1.6], 1.8 * K, [60, 0, 90], [54, 70, 22]],
  ];
  for (const [make, pivot, vel, r, rest, spin] of teile) {
    const e = new Puppet();
    make(e);
    const from: V3 = pivot[1] < 10 * K ? [vel[0] * 1.5, 36 * K, vel[2]] : pivot;
    const f = toss(from, vel, r, t);
    const M = f.k < 1 ? rot(spin[0] * t, spin[1] * t, spin[2] * t) : rot(...rest);
    p.carry(e, M, pivot, f.at);
    if (t >= 1.4 && r >= 3.3 * K) p.wounds.push({ at: add(f.at, [0, 2, 3]), r: 2.6 });
  }
  // ---- Fetzen und Gedärm dazwischen
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4,
      k = 2.4 + 4 * noise(i, 61);
    const f = toss([Math.cos(a) * 4, (26 + 12 * noise(i, 62)) * K, Math.sin(a) * 4], [Math.cos(a) * k, 4 + 8 * noise(i, 63), Math.sin(a) * k], 1, t);
    const d: V3 = f.k < 1 ? [Math.cos(t + i), Math.sin(t * 1.3 + i), 0.4] : [Math.cos(i), 0, Math.sin(i)];
    p.limb(f.at, add(f.at, mul(norm(d), 3.4)), 1.7, 0.9, [0, 0, 1], i % 4 ? BLUT : FARBE, { group: 130 + i, tex: (s) => void (s.l += i % 3 ? 0.06 : -0.1) });
  }
  spray(p, ID, [0, 34 * K, 4], Math.min(1.6, 0.3 + t * 0.22), t < 6 ? 28 : 0);
}

// ---------------------------------------------------------------- Wie er sie hält

/** Waffen mit gleicher Haltung: Klinge, eine Hand (Pistole, Uzi), lang, schwer (an der Hüfte), auf der Schulter */
type Art = 'klinge' | 'faust' | 'lang' | 'schwer' | 'schulter';
const ART: readonly Art[] = ['klinge', 'faust', 'faust', 'lang', 'lang', 'schwer', 'lang', 'lang', 'lang', 'schulter', 'lang'];
/** ruhig, im Lauf, im Anschlag – und im Anschlag nach links oder rechts, während die Beine geradeaus laufen */
interface Halt {
  ruhe: Part;
  lauf: Part;
  ziel: Part;
  links: Part;
  rechts: Part;
}
const HALT: Record<Art, Halt> = {
  klinge: {
    ruhe: { al: 0, hm: 1, hl: [11.4, -0.6, 3], gp: [-11, -0.6, 4], gr: [24, 12, 0], er: [-1, -0.6, -0.5] },
    lauf: { al: 0, hm: 1, hl: [10.6, 4, 7], gp: [-11.6, 5.4, 3.4], gr: [-14, -128, 0], er: [-1, -0.5, -0.5] },
    ziel: { al: 0, hm: 1, hl: [7.6, 8, 11], gp: [-11.6, 12, 4.4], gr: [30, -76, 0], er: [-1, -0.3, -0.3], el: [1, -0.8, 0] },
    links: { al: 0, hm: 1, hl: [8, 8, 11], gm: 1, gp: [-11, 13, 4], gr: [70, -70, 0], er: [-1, -0.3, -0.3] },
    rechts: { al: 0, hm: 1, hl: [9, 6, 9], gm: 1, gp: [-11, 13, 5], gr: [-60, -70, 0], er: [-1, -0.3, -0.3] },
  },
  faust: {
    ruhe: { al: 0, hm: 1, hl: [11.4, -0.6, 3], gp: [-10, 0.6, 6], gr: [14, 48, 0], er: [-1, -0.6, -0.5] },
    lauf: { al: 0, hm: 1, hl: [10.6, 4, 7], gp: [-10.6, 6, 5.6], gr: [10, -52, 0], er: [-1, -0.7, -0.4] },
    ziel: { gm: 1, gp: [-4, 9.6, 14], gr: [0, -1, 0], er: [-1, -0.9, 0], el: [0.9, -1, 0] },
    links: { al: 0, hm: 1, hl: [11, 1, 2], gm: 1, gp: [-4.6, 10.4, 15], gr: [84, 0, 0], er: [-1, -0.6, 0] },
    rechts: { al: 0, hm: 1, hl: [11, 1, 2], gm: 1, gp: [-9, 10.4, 14], gr: [-66, 0, 0], er: [-1, -0.6, 0] },
  },
  lang: {
    ruhe: { gp: [-6.4, 2.4, 6.6], gr: [54, 24, 0], el: [1, -0.6, -0.4], er: [-1, -0.5, -0.7] },
    lauf: { gp: [-6.4, 3.4, 7], gr: [58, -20, 0], el: [1, -0.6, -0.4], er: [-1, -0.5, -0.7] },
    ziel: { gm: 1, gp: [-6.2, 7, 5.6], gr: [5, -2, 0], el: [0.7, -1, 0], er: [-1, -0.35, -0.5] },
    links: { gm: 1, gp: [-5.6, 6, 6.4], gr: [82, -2, 0], el: [0.8, -0.5, -0.3], er: [-1, -0.4, -0.5] },
    rechts: { gm: 1, gp: [-3.6, 6, 7.6], gr: [-62, -1, 0], el: [0.8, -0.6, 0.5], er: [-1, -0.3, -0.7] },
  },
  schwer: {
    ruhe: { gp: [-7.4, -2, 3.4], gr: [26, 16, 0], el: [0.9, -0.3, -0.7], er: [-1, -0.2, -1] },
    lauf: { gp: [-7.4, -1.4, 3.6], gr: [34, 2, 0], el: [0.9, -0.3, -0.7], er: [-1, -0.2, -1] },
    ziel: { gm: 1, gp: [-6.8, -0.6, 4.6], gr: [5, -3, 0], el: [0.9, -0.3, -0.6], er: [-1, -0.2, -1] },
    links: { gm: 1, gp: [-6.4, -0.4, 5], gr: [80, -2, 0], el: [0.9, -0.3, -0.6], er: [-1, -0.2, -1] },
    rechts: { gm: 1, gp: [-5.6, 0, 6.4], gr: [-58, -2, 0], el: [0.9, -0.3, 0.2], er: [-1, -0.2, -1] },
  },
  schulter: {
    ruhe: { gp: [-10, 12.6, 5.4], gr: [6, -28, 0], el: [0.6, -1, 0.1], er: [-1, -0.9, 0] },
    lauf: { gp: [-10, 12.8, 5], gr: [8, -20, 0], el: [0.6, -1, 0.1], er: [-1, -0.9, 0] },
    ziel: { gm: 1, gp: [-9.6, 13.4, 5.4], gr: [3, -2, 0], el: [0.5, -1, 0.1], er: [-1, -0.9, 0] },
    links: { gm: 1, gp: [-10, 13.4, 5.6], gr: [80, -2, 0], el: [0.5, -1, 0.1], er: [-1, -0.9, 0] },
    rechts: { gm: 1, gp: [-9.6, 13.4, 5.6], gr: [-58, -2, 0], el: [0.5, -1, 0.1], er: [-1, -0.9, 0] },
  },
};
/** Verschiebt, was er hält */
const ruck = (o: Part, dp: V3, dr: V3 = [0, 0, 0]): Part => ({ ...o, gp: add(o.gp!, dp), gr: add(o.gr!, dr) });

// ---------------------------------------------------------------- Bewegungen

const steht = (...o: Part[]): Pose =>
  pose({ hip: [0.6, 27.6, 0], hr: [-12, 1, 2], cr: [6, 4, -3], nr: [6, -4, 0], fl: [5.4, 4, 3], fr: [-5.2, 4, -2.4], tl: [14, 0, 0], tr: [-26, 0, 0], kl: [0.3, 0, 1], kr: [-0.4, 0, 1], lr: [0, 0.2, 0.05], wind: [0, 0, -0.1] }, ...o);

/** Auf Wache: 0–3 er atmet, 4 er sieht über die Schulter, 5 er lässt den Nacken knacken */
const wache = (a: Halt, f: number): Pose => {
  const b = [0, 0.5, 1, 0.5, 0.2, 0.3][f];
  return steht(ruck(a.ruhe, [0, 0.4 * b, 0], [0, -1.5 * b, 0]), {
    hip: [0.6, 27.6 + 0.25 * b, 0],
    cr: [6 + (f === 4 ? 9 : 0), 5 - 2.6 * b, -3],
    nr: [f === 4 ? 48 : f === 5 ? -8 : 6, f === 5 ? 4 : -4 - b, f === 5 ? 24 : 0],
    wind: [0.08 * b, 0, -0.08],
    wave: [0, 0.2, 0.42, 0.64, 0.8, 0.95][f],
  });
};
/** Er hat einen erwischt: 0–2 reißt er die Waffe hoch und brüllt, 3–5 schlägt er sich an den Harnisch */
const jubel = (a: Halt, f: number): Pose => {
  const k = [0.5, 1, 0.9, 0.3, 1, 0.2][f];
  if (f < 3)
    return steht(a.ruhe, { hip: [0.4, 27.8 + k, -0.6], cr: [-8 * k, 4 - 12 * k, 0], nr: [4, -20 * k, f === 2 ? 8 : -6], gm: 0, gp: [-12, 15 + 7 * k, 4], gr: [-20, -50 - 26 * k, 0], al: 0, hm: 1, hl: [13, 5 + 3 * k, 5], er: [-1, 0.2, 0], lr: [0, 0.4, k], wind: [0, 0.2 * k, -0.1], wave: 0.2 * f });
  return steht(a.ruhe, { al: 0, hm: 1, hl: [4 + 6 * (1 - k), 9 + k, 8.6 + 4 * (1 - k)], gm: 0, gp: [-11.4, 1, 5], gr: [20, 34, 0], hip: [0.4, 27.4 - 0.6 * k, 0], cr: [-10 * k, 2 - 4 * k, 0], nr: [4, -12 * k, 0], el: [1, -0.1, 0.2], lr: [0, 0.2, 0.7 * k], wave: 0.3 * f });
};

const geht = (a: Halt, ph: number): Pose => {
  const L = loop(WALK, ph),
    R = loop(WALK, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.05) * 2 * TAU),
    w = Math.sin(ph * TAU + 1.2);
  return steht(ruck(a.ruhe, [0.5 * s, 0.4 * c, 0], [3 * s, 2 * c, 0]), { hip: [0.9 * w, 27.2 - 0.8 * c, 0], hr: [-8 * s, 4, 3.4 * w], cr: [12 * s, 5 - c, -4 * w], nr: [-4 * s, -8, 0], fl: [3.4, L[1], L[0] * 1.08], fr: [-3.4, R[1], R[0] * 1.08], tl: [9, L[2], 0], tr: [-9, R[2], 0], wind: [0.1 * s, 0.05, -0.38], wave: ph });
};
const rennt = (a: Halt, ph: number, einhand: boolean): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.cos(ph * TAU);
  return steht(ruck(a.lauf, einhand ? [0, 1.6 * s, -3.4 * s] : [1 * s, 0.9 * c, 0], [4 * s, 5 * c, 0]), {
    hip: [0.6 * w, 26.6 - 1.9 * c, 0],
    hr: [-13 * s, 14, 3.4 * w],
    cr: [23 * s, 8 - 2.6 * c, -3.4 * w],
    nr: [-10 * s, -23 + 3 * c, 0],
    fl: [2.9, L[1], L[0] * 1.16],
    fr: [-2.9, R[1], R[0] * 1.16],
    tl: [5, L[2], 0],
    tr: [-5, R[2], 0],
    kl: [0.12, 0, 1],
    kr: [-0.12, 0, 1],
    ...(einhand ? { hl: [10 - 1.6 * s, 4 - 2 * s, 4.4 + 6 * s] as V3 } : {}),
    wind: [0.14 * s, 0.35, -1.35],
    wave: ph * 2,
  });
};
/** Er läuft im Bogen und behält sein Ziel: s = 1: das steht links von ihm, s = -1: rechts */
const umkreist = (a: Halt, ph: number, s: 1 | -1): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const u = Math.sin(ph * TAU + 0.5),
    c = Math.cos((ph - 0.1) * 2 * TAU),
    w = Math.cos(ph * TAU);
  return steht(ruck(s > 0 ? a.links : a.rechts, [0.5 * u, 0.7 * c, 0], [2.4 * u, 2 * c, 0]), {
    hip: [0.6 * w, 26.2 - 1.8 * c, 0],
    hr: [s * 14 - 9 * u, 10, 3.6 * w],
    cr: [s * 34 + 11 * u, 7 - 2.6 * c, -3.6 * w],
    nr: [s * 38 - 2 * u, -13 + 3 * c, s * 4],
    fl: [3, L[1], L[0] * 1.1],
    fr: [-3, R[1], R[0] * 1.1],
    tl: [6, L[2], 0],
    tr: [-6, R[2], 0],
    kl: [0.15, 0, 1],
    kr: [-0.15, 0, 1],
    wind: [0.14 * u, 0.3, -1.1],
    wave: ph * 2,
  });
};
/** Im Anschlag nach vorn (und mit der Phase rückwärts: zurück) */
const ruecktVor = (a: Halt, ph: number): Pose => {
  const L = loop(RUN, ph),
    R = loop(RUN, ph + 0.5);
  const s = Math.sin(ph * TAU + 0.6),
    c = Math.cos((ph - 0.05) * 2 * TAU);
  return steht(ruck(a.ziel, [0.3 * s, 0.6 * c, 0], [1.6 * s, 1.4 * c, 0]), { hip: [0.5 * s, 26 - 1.2 * c, -0.4], hr: [-14 - 6 * s, 8, 2 * s], cr: [-4 + 7 * s, 8 - 1.6 * c, -2 * s], nr: [18 - s, -13 + c, 3], fl: [3.6, 4 + (L[1] - 4) * 0.7, L[0] * 0.86], fr: [-4, 4 + (R[1] - 4) * 0.7, R[0] * 0.86], tl: [8, L[2] * 0.7, 0], tr: [-18, R[2] * 0.7, 0], wind: [0.1 * s, 0.12, -0.55], wave: ph * 2 });
};

/** Im Anschlag, breitbeinig */
const ziel = (a: Halt, ...o: Part[]): Pose =>
  steht({ hip: [-0.4, 25.4, -1.2], hr: [-24, 5, 0], cr: [-8, 8, 2], nr: [30, -12, 4], fl: [5.2, 4, 7.6], fr: [-6, 4, -7], tl: [6, 0, 0], tr: [-42, 0, 0], kl: [0.4, 0, 1], kr: [-0.6, 0, 1], wind: [0, 0, -0.15], lr: [0, 0.4, 0.1] }, a.ziel, ...o);
/** Schuss: so weit stößt es ihn zurück (k), die wievielte Flamme */
const schuss = (a: Halt, k: number, fire: number, n: number, dreh: number): Pose =>
  ziel(a, ruck(a.ziel, [0, 0.9 * k, -2.4 * k], [0, -9 * k, 0]), { hip: [-0.4, 25.4 - 0.5 * k, -1.2 - 1.2 * k], cr: [-8 - 3 * k, 8 - 7 * k, 2], nr: [30, -12 + 5 * k, 4 + 3 * k], fire, lr: [dreh, fire ? 1 : 0.6, 0.35 * k], wind: [0, 0.2 * k, 0.25 * k], wave: 0.17 * n });

/** Hiebe mit der Machete: von rechts oben quer durch */
const HOCH: Part = { gm: 1, al: 0, hm: 1, hl: [9, 7, 9], gp: [-11, 21, -1], gr: [60, -112, 0], er: [-1, 0.2, -0.2] },
  DURCH: Part = { gm: 1, al: 0, hm: 1, hl: [12, 3, -3], gp: [2, 6, 13], gr: [66, 34, 0], er: [-1, -0.2, 0.2] };
const hiebe = (a: Halt): Pose[] => {
  const oben = ziel(a, HOCH, { cr: [-26, -2, 0], nr: [40, -8, 0], lr: [0, 0, 0.5], wave: 0.1 });
  const unten = ziel(a, DURCH, { hip: [0.4, 23.6, 3], hr: [10, 14, 0], cr: [28, 18, 0], nr: [-28, -24, 0], fl: [4.4, 4, 9], fr: [-5, 5, -9], tr: [-36, 24, 0], lr: [0, 0, 0.9], wind: [0.3, 0.4, -0.9], wave: 0.5 });
  const aus = ziel(a, DURCH, { ...unten, gp: [9, 1, 9], gr: [112, 40, 0], cr: [36, 20, 0], wave: 0.7 } as Part);
  return [oben, pose(between(oben, unten, 0.6), { trail: oben }), pose(unten, { trail: oben }), pose(aus, { trail: unten }), between(aus, ziel(a), 0.55)];
};

/** Der Schub: Er wirft sich flach nach vorn, die Hacken ziehen Furchen, und fängt sich */
const wirft = (a: Halt, t: number): Pose => {
  const k = Math.sin(Math.PI * Math.min(1, t * 1.15));
  return steht(ruck(a.lauf, [0, 2 * k, 1.4 * k], [0, 10 * k, 0]), { hip: [0, 27 - 9.4 * k, 1 + 3 * k], hr: [-16 * k, 12 + 30 * k, 0], cr: [14 * k, 8 + 6 * k, 0], nr: [0, -18 - 26 * k, 0], fl: [3.6, 4, 6 + 9 * k], fr: [-4, 4 + 2 * k, -6 - 12 * k], tl: [4, -6 * k, 0], tr: [-10, 20 + 46 * k, 0], wind: [0, 0.4, -0.6 - 1.8 * k], wave: t * 1.2, lr: [0, 0.2, 0.6 * k] });
};
/** Er lädt nach: Die Waffe kippt an den Leib, die Linke holt etwas vom Gürtel, schiebt es hinein und reißt den Verschluss zurück */
const laedt = (a: Halt, i: number, klinge: boolean): Pose => {
  const quer: Part = { gm: 0, gp: [-7, 5, 7], gr: [30, -34, 20], el: [1, -0.5, 0], er: [-1, -0.6, -0.4] };
  const hl: V3 = [[7, 6, 9], [7.6, -1, 5], [5, 2, 8], [1, 5.4, 11], [1, 6.4, 11.4], [3, 7.4, 9]][i] as V3;
  // (die Klinge wischt er am Ärmel ab)
  if (klinge) return steht({ gm: 0, gp: [-6, 7 + i * 0.4, 9], gr: [70, -8, 0], al: 0, hm: 1, hl: [4 - i, 8, 10 - i * 0.2], nr: [6, 12, 0], wave: i * 0.16 });
  return steht(quer, { gp: [-7, 5 + (i === 4 ? 1 : 0), 7], gr: [30, -34 - (i === 4 ? 8 : 0), 20], al: 0, hm: 1, hl, nr: [10, 14 - (i > 4 ? 16 : 0), 0], cr: [6, 9, 0], slide: i === 5 ? 1 : 0, lr: [0, 0, 0.1], wave: i * 0.16 });
};
/** Betäubt: er torkelt, die Waffe schleift am Arm, der Kopf rollt */
const torkelt = (ph: number, w: number): Pose => {
  const u = Math.sin(ph * TAU),
    c = Math.cos(ph * TAU);
  return steht({ hip: [2.2 * u, 25 + Math.abs(c), -1.2 * c], hr: [9 * c, 4 + 5 * c, 8 * u], cr: [-12 * c, 13 + 8 * u, -12 * u], nr: [20 * u, 12 * c, 20 * c], fl: [5.8 + 0.8 * u, 4 + 1.6 * Math.max(0, c), 3 + 2 * u], fr: [-5.8 + 0.8 * u, 4 + 1.6 * Math.max(0, -c), -2 - 2 * u], tl: [-12, 0, 0], tr: [12, 0, 0], kl: [-0.6, 0, 1], kr: [0.6, 0, 1], al: 0, hm: 1, hl: [11 + 2 * c, 1 + 2.4 * u, 5 + 3 * u], gm: 1, gp: [-11 - u, -2 + 1.4 * c, 4], gr: [14 + 10 * u, 50 + 7 * c, 0], el: [1, -0.4, -0.5], er: [-1, -0.4, -0.6], lr: [0, 0, 0.6], stowed: w, wind: [0.4 * u, 0.1, 0.1 * c], wave: ph });
};

// ---- Treffer: rechte Schulter, linke Schulter, Bauch
const treffer = (a: Halt): [Pose, Pose, Pose] => [
  steht(ruck(a.ruhe, [-1, 4, -1], [-20, -24, 0]), { gm: 0, hip: [0.7, 26.4, -3.4], hr: [-44, -8, 5], cr: [-24, -11, 8], nr: [34, 10, 15], lr: [0, 0, 0.8], hurt: 2.2, wind: [0.2, 0.5, 0.9], wave: 0.2 }),
  steht(ruck(a.ruhe, [1, 3, 0], [16, -6, 0]), { gm: 0, hip: [-0.8, 26.4, -3.2], hr: [26, -8, -6], cr: [26, -12, -9], nr: [-26, 10, -16], lr: [0, 0, 0.8], hurt: 2.2, wind: [-0.3, 0.5, 0.8], wave: 0.6 }),
  steht(ruck(a.ruhe, [0, 1, 1], [0, 10, 0]), { gm: 0, hip: [0, 24, -4.6], hr: [-12, 14, 0], cr: [-3, 32, 0], nr: [12, -2, -6], lr: [0, 0, 1], hurt: 2.6, wind: [0, 0.8, 0.5], wave: 0.4 }),
];

// ---------------------------------------------------------------- Sterben

/** Rücklings: es hebt ihn aus den Stiefeln, er schlägt lang hin */
const ruecklings = (A: Pose): Key[] => [
  [0, pose(A, { spray: 0.4, hurt: 3, ar: 0.6, hd: [-12, 48, 4] })],
  [1, pose({ hip: [0, 25, -7], hr: [-14, -28, 4], cr: [-6, -22, 4], nr: [0, 26, 8], fl: [4.4, 6, 4], fr: [-4.4, 4, -8], tl: [10, -28, 0], tr: [-22, 8, 0], ...LIMP, off: 0, lr: [0, 0, 1], gp: [-9, 46, 9], gr: [-30, -48, 30], hl: [15, 53, 5], hd: [-17, 47, -2], hurt: 4, spray: 0.8, wind: [0.2, 0.8, 1.2], wave: 0.1 })],
  [2.4, pose({ hip: [0, 16, -14], hr: [-10, -58, 3], cr: [0, -16, 0], nr: [0, 22, 10], fl: [5, 11, 4], fr: [-4.6, 5, -1], tl: [14, -58, 0], tr: [-20, -26, 0], ...LIMP, off: 0, lr: [0, 0, 1], gp: [-18, 46, 6], gr: [-80, -20, 100], hl: [16, 46, -14], hd: [-18, 38, -20], hurt: 4.6, spray: 1.3, wind: [0.1, 1.4, 0.6], wave: 0.5 })],
  [3.6, pose({ hip: [0, 6.2, -16], hr: [-10, -86, 0], cr: [0, -4, 0], nr: [0, 12, 0], fl: [6, 15, 5], fr: [-5, 10, 5], tl: [14, -78, 0], tr: [-20, -70, 0], ...LIMP, lr: [0, 0, 1], gp: [-26, 22, 2], gr: [-130, 10, 160], hl: [18, 11, -28], hd: [-19, 8, -30], hurt: 5, wind: [0, 1.2, -0.4], wave: 0.8 })],
  [6, pose({ hip: [0, 5.6, -16], hr: [-10, -88, 0], cr: [0, -1, 0], nr: [34, 2, 0], fl: [8.4, 3, 8], fr: [-7.4, 4, -2], tl: [40, -82, 0], tr: [-44, -60, 0], kl: [0.7, 0, 0.6], kr: [-0.5, 0, 1], ...LIMP, lr: [0, 0, 0.8], gp: [-31, 1.6, 2], gr: [-155, 0, 90], hl: [19, 2, -25], hd: [-14, 2, -41], hurt: 6.4, wind: [0.8, -0.2, -0.5], wave: 0.9 })],
];
/** In die Knie: er sieht an sich hinunter, die Waffe gleitet ihm aus der Hand, er kippt aufs Gesicht */
const inDieKnie = (A: Pose): Key[] => [
  [0, pose(A, { spray: 0.4, al: 0.4, hm: 0, hl: [1, 36, 8], hurt: 3 })],
  [2.6, pose({ hip: [0, 15.6, -3], hr: [-4, 4, 0], cr: [-4, 24, -3], nr: [4, 24, 6], fl: [4.6, 3, -13], fr: [-4.8, 3, -14], tl: [6, 88, 0], tr: [-8, 88, 0], kl: [0.3, -0.5, 1], kr: [-0.3, -0.5, 1], ...LIMP, off: 0, lr: [0, 0, 0.6], gp: [-13, 9, 9], gr: [30, 40, 60], hl: [2, 27, 6], hd: [-11, 17, 5], hurt: 5, wind: [0, 0.1, -0.1], wave: 0.5 })],
  [4.4, pose({ hip: [0, 15.2, -3], hr: [-2, 0, 2], cr: [0, 4, 6], nr: [-6, -24, 10], fl: [4.6, 3, -13], fr: [-4.8, 3, -14], tl: [6, 88, 0], tr: [-8, 88, 0], kl: [0.3, -0.5, 1], kr: [-0.3, -0.5, 1], ...LIMP, off: 0, lr: [0, 0, 1], gp: [-15, 1.6, 10], gr: [40, 0, 90], hl: [8, 20, 5], hd: [-10, 16, 3], hurt: 5.6, wind: [0, 0, -0.1], wave: 0.6 })],
  [6.6, pose({ hip: [0, 8.4, 0], hr: [0, 84, 0], cr: [0, 6, 0], nr: [30, -10, 0], fl: [5, 3.4, -20], fr: [-5.4, 3.4, -21], tl: [6, 120, 0], tr: [-10, 120, 0], ...LIMP, gp: [-15, 1.6, 10], gr: [40, 0, 90], hl: [13, 3, 22], hd: [-13, 3, 32], hurt: 6, wind: [0.2, 0.5, -0.8], wave: 0.8 })],
  [8, pose({ hip: [0, 6, 0], hr: [0, 89, 0], cr: [0, 2, 0], nr: [52, -12, 0], fl: [6.4, 3, -24], fr: [-7, 3, -21], tl: [24, 128, 0], tr: [-34, 124, 0], kl: [0.6, 0, 0.8], kr: [-0.9, 0, 0.6], ...LIMP, gp: [-15, 1.6, 10], gr: [40, 0, 90], hl: [14, 2, 16], hd: [-10, 2, 41], hurt: 6.4, wind: [0.9, -0.3, 0.3], wave: 0.9 })],
];
/** Der Kopf ist weg, aber der Finger liegt noch am Abzug: er torkelt, feuert, wohin sie gerade zeigt, und setzt sich hin */
const kopflos = (a: Halt): Key[] => [
  [0, ziel(a, { hip: [0, 25.4, -3], hr: [-20, -10, 4], cr: [-10, -14, 6], spray: 0.5, stowed: KOPFLOS, wind: [0, 0.6, 0.8], wave: 0.1 })],
  [1.5, ziel(a, { hip: [1.4, 25.4, -4], hr: [-50, -4, 8], cr: [-20, -4, 8], gr: [-46, -16, 0], fl: [6, 5, 3], fr: [-6, 4, -8], spray: 0.9, wind: [0.6, 0.3, 0.4], wave: 0.5 })],
  [3, ziel(a, { hip: [-1.6, 23.8, -3], hr: [10, 4, -8], cr: [20, 6, -10], gr: [52, -34, 0], fl: [5, 4, 7], fr: [-7, 6, -3], spray: 1.3, wind: [-0.6, 0.3, 0.3], wave: 1 })],
  [5, pose({ hip: [0, 13, -7], hr: [-6, -8, 4], cr: [0, 16, 8], fl: [6, 5, 10], fr: [-6.4, 4, 8], tl: [20, -24, 0], tr: [-26, -10, 0], ...LIMP, gp: [-15, 8, 8], gr: [30, 30, 60], hl: [13, 16, 2], hd: [-13, 15, 0], spray: 0.7, wind: [0, 0.5, 0], wave: 1.4 })],
  [6.4, pose({ hip: [0, 6.4, -9], hr: [-6, -12, 4], cr: [0, 30, 10], fl: [7, 4, 13], fr: [-8, 3.4, 11], tl: [30, -60, 0], tr: [-40, -50, 0], ...LIMP, gp: [-18, 1.7, 9], gr: [40, 0, 90], hl: [13, 3, -4], hd: [-12, 3, 0], spray: 0.3, wind: [0, 0, 0], wave: 1.5 })],
];
/** Im Lauf erwischt: Er schlägt lang hin und rutscht auf dem Bauch aus */
const STURZ: Key[] = [
  [0, pose({ hip: [0, 24, 4], hr: [-8, 30, 4], cr: [14, 14, 0], nr: [0, -30, 0], fl: [3, 5, -10], fr: [-3, 12, -14], tl: [0, 30, 0], tr: [0, 70, 0], ...LIMP, off: 0, lr: [0, 0, 1], gp: [-14, 30, 18], gr: [30, -10, 40], hl: [10, 30, 18], hd: [-12, 34, 16], hurt: 3, spray: 0.5, wind: [0, 0.4, -1.3], wave: 0.1 })],
  [1.6, pose({ hip: [0, 15, 8], hr: [-6, 66, 4], cr: [8, 4, 0], nr: [0, -36, 0], fl: [3.4, 9, -14], fr: [-3.4, 16, -12], tl: [0, 90, 0], tr: [0, 120, 0], ...LIMP, off: 0, lr: [0, 0, 1], gp: [-18, 20, 32], gr: [70, 20, 100], hl: [11, 12, 30], hd: [-12, 15, 32], hurt: 4, spray: 1.1, wind: [0, 0.9, -1], wave: 0.4 })],
  [3, pose({ hip: [0, 6.4, 10], hr: [-4, 88, 0], cr: [4, -6, 0], nr: [10, -26, 0], fl: [5, 8, -14], fr: [-5, 13, -11], tl: [10, 120, 0], tr: [-10, 150, 0], ...LIMP, lr: [0, 0, 1], gp: [-22, 4, 42], gr: [110, 0, 90], hl: [12, 2, 36], hd: [-13, 2, 40], hurt: 5, wind: [0, 0.8, -0.9], wave: 0.7 })],
  [5.4, pose({ hip: [0, 6, 11], hr: [-4, 90, 0], cr: [2, 0, 0], nr: [54, -6, 0], fl: [6.4, 3, -14], fr: [-7, 3, -12], tl: [24, 128, 0], tr: [-30, 126, 0], ...LIMP, lr: [0, 0, 0.6], gp: [-24, 1.7, 45], gr: [130, 0, 90], hl: [13, 2, 34], hd: [-15, 2, 41], hurt: 6, wind: [0.7, -0.2, 0.2], wave: 0.9 })],
];
const AUS: Part = { lr: [0, 0, 0.7] };
/** Die Kappe fliegt ihm vom Kopf, prallt auf und kullert aus; ein Licht brennt noch */
const FLUG: Pose[] = [
  [0.5, 50, 2, 0, -20, 0],
  [2, 57, -2, 40, -90, 30],
  [3.4, 58, -6, 80, -180, 50],
  [4.8, 52, -10, 120, -270, 60],
  [6.2, 39, -14, 160, -350, 80],
  [7.4, 20, -18, 200, -430, 90],
  [8.4, 6.4, -21, 230, -500, 100],
  [9.6, 13, -24, 270, -560, 100],
  [10.8, 9, -26.4, 310, -610, 110],
  [11.6, 6.2, -28, 340, -640, 116],
  [12.2, 6.8, -29, 352, -646, 120],
  [12.4, 6.2, -29.4, 356, -644, 122],
].map(([x, y, z, a, b, c], i) => pose({ solo: KAPPE, off: i > 8 ? 1 : 0, hip: [x / K, y / K, z / K], hr: [a, b, c], wave: 0 }));

function moves(): Partial<Record<MoveName, Move>> {
  const out: Partial<Record<MoveName, Move>> = {};
  const dazu = (w: number, m: MoveName, dirs: 8 | 5 | 3, poses: Pose[]): void => {
    (out[m] ??= { dirs, poses: [] }).poses.push(...poses.map((q) => ({ ...q, stowed: q.stowed | w, trail: q.trail && { ...q.trail, stowed: w } })));
  };
  const viele = (n: number, f: (i: number) => Pose): Pose[] => Array.from({ length: n }, (_, i) => f(i));
  TRAEGT.forEach((_, w) => {
    const a = HALT[ART[w]];
    const einhand = ART[w] === 'faust' || w === 0;
    dazu(w, 'wache', 8, viele(6, (i) => wache(a, i)));
    dazu(w, 'ruf', 8, viele(6, (i) => jubel(a, i)));
    dazu(w, 'gehen', 8, eight((ph) => geht(a, ph)));
    dazu(w, 'rennen', 8, eight((ph) => rennt(a, ph, einhand)));
    dazu(w, 'seit', 8, [...eight((ph) => umkreist(a, ph, 1)), ...eight((ph) => umkreist(a, ph, -1))]);
    dazu(w, 'vor', 8, eight((ph) => ruecktVor(a, ph)));
    dazu(w, 'bereit', 8, [ziel(a), ziel(a, ruck(a.ziel, [0, 0.5, 0]), { cr: [-8, 6.6, 2], wave: 0.3 })]);
    dazu(w, 'zielen', 8, [between(steht(a.ruhe), ziel(a), 0.5), ziel(a, { lr: [0.06, 0.8, 0.2] })]);
    dazu(w, 'feuer', 8, w === 0 ? hiebe(a) : [schuss(a, 1, 1, 1, 0.1), schuss(a, 0.8, 2, 2, 0.26), schuss(a, 1.1, 3, 3, 0.44), schuss(a, 0.5, 0, 4, 0.6), schuss(a, 0.15, 0, 5, 0.7)]);
    dazu(w, 'rolle', 8, viele(6, (i) => wirft(a, i / 5)));
    dazu(w, 'laden', 8, viele(6, (i) => laedt(a, i, w === 0)));
    dazu(w, 'taumel', 8, viele(8, (i) => torkelt(i / 8, 0)));
    const [R, L, G] = treffer(a);
    const ruhig = steht(a.ruhe);
    dazu(w, 'treffer', 8, [pose(R, { spray: 0.5 }), between(R, ruhig, 0.5), pose(L, { spray: 0.5 }), between(L, ruhig, 0.5), pose(G, { spray: 0.5 }), between(G, ruhig, 0.5)]);
    dazu(w, 'todR', 5, film(ruecklings(R), [0, 0.8, 1.6, 2.4, 3.1, 3.6, 4.6, 5.3, 6]));
    dazu(w, 'todK', 5, film(inDieKnie(G), [0, 0.9, 1.7, 2.6, 3.5, 4.4, 5.2, 5.9, 6.6, 7.2, 8]));
    dazu(w, 'todD', 5, film([[0, pose(R, { spray: 0.5, hurt: 3, ar: 0.5, hd: [-14, 46, -4] })], ...SPIN.map(([t, q]): Key => [t, pose(q, AUS)])], [0, 0.7, 1.4, 2.1, 2.9, 3.7, 4.4, 5, 5.7, 6.4]));
    dazu(w, 'todS', 5, film(STURZ, [0, 0.6, 1.2, 1.8, 2.4, 3, 3.8, 4.6, 5.4]));
    dazu(w, 'todM', 5, film(kopflos(a), [0, 0.6, 1.2, 1.8, 2.4, 3, 3.7, 4.4, 5, 5.7, 6.4]).map((q, i) => pose(q, { stowed: KOPFLOS, fire: w > 0 && i > 0 && i < 6 ? 1 + (i % 3) : 0 })));
    dazu(w, 'todX', 5, [...film(BLAST, [0]).map((q) => pose(q, AUS)), ...viele(13, (i) => pose({ solo: ZERFETZT, shells: 0.4 + i, off: 1 }))]);
    dazu(w, 'hut', 5, FLUG);
  });
  return out;
}

export const SOELDNER = new Figur('so', { rennen: 2.1, gehen: 0.74, seit: 1.95, vor: 1.5 }, moves, dress, undefined, TRAEGT.length);
