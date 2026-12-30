// Die Hölle, Ort für Ort: Richtstätte auf den Terrassen, Seelenschmiede, Kerker, Schädelgerüste an der Pyramide, und was im Knochenfeld
// liegt. (Die beiden Hände des Titanen über dem Kraterrand sind keine Bilder, sondern Körper: game/formen.ts.) Farben: Knochen, Schwarz, Stahl, Schwefel; Blau trägt nur, was unter einem Dach steht (dort heißt
// kaltes Licht Schutz), und Rot kommt hier nicht dazu.
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { Gebein, lumpen } from './gebein';
import { geaest } from './gewaechs';
import { ALTBEIN, chain } from './hoelle';
import { SEELE } from './feuer';
import { add, along, bark, Bildwerk, cell, cloud, crack, iron, len, mix, mul, plate, rot, sub, TAU, turn, zig, type Deko, type Fit, type M3, type Skin, type Spot, type V3 } from './werkzeug';

const VOID: Col = hex('#070305');
const DARK: Col[] = [VOID, VOID];
const black: Skin = () => VOID;
const IRON = ramp('#08080c', '#16171e', '#292b36', '#434654', '#686c80', '#9ca0b2');
const RUST = ramp('#100a0b', '#21130f', '#3a2019', '#573024', '#764734');
const KOHLE = ramp('#070606', '#121010', '#221d1b', '#352d29', '#4d423b', '#695a50');
const HOLZ = ramp('#0b0706', '#1c120e', '#332219', '#4e3526', '#6e4d37', '#8f6a4d');
const LEDER = ramp('#100a08', '#271812', '#43291d', '#64402d', '#8a5d42', '#ad8060');
const FETZEN = ramp('#0b090a', '#1b1718', '#302a2a', '#4a413f', '#675b56');
const STEIN = ramp('#0b0a0c', '#1a181b', '#2d2a2d', '#453f41', '#615859', '#837777');
const ASCHE = ramp('#0f0a0a', '#1e1514', '#33241f', '#4c372e', '#6a4f41');
const SCHWEFEL = ramp('#1c1507', '#3f320e', '#6d5919', '#9d842a', '#c9af4a', '#e9d98c');
const HANF = ramp('#1a130c', '#382a1b', '#5c4830', '#82694a');
const NASS = ramp('#0a0506', '#180a0b', '#2c1213', '#451c1b');
const pair = [1, -1] as const;

const strick = (p: Bildwerk, a: V3, b: V3, r: number, g: number): void => void p.path([a, mix(a, b, 0.5), b], [r, r], HANF, (t, w) => void (t.l += zig((w[1] + w[0]) * 0.8) * 0.2 + 0.1), { group: g, step: 6 });
/** Balken von a nach b, vierkant behauen, mit Maserung */
function balken(p: Bildwerk, a: V3, b: V3, r: number, seed: number, R = HOLZ): void {
  const S = bark(seed, r * 0.9);
  p.bar(a, b, r, r, R, (t, w, up) => {
    if (Math.abs(t.nx) > 0.55) t.l -= 0.1;
    return S(t, w, up);
  }, { group: seed });
}
/** Schutt am Fuß, damit nichts wie abgeschnitten auf dem Boden steht */
function schutt(p: Bildwerk, w: number, n: number, R = ASCHE, z = 5): void {
  for (let i = 0; i < n; i++) p.orb([((i + 0.5) / n - 0.5) * w * 2, 0.2, z + (i & 1) * 2], [w / n + 2.2, 1.8 + (i % 3) * 0.7, 3], R, (t, q) => void (t.l += cloud(q[0] / 2.4, q[1] / 2, 0, i) > 0.6 ? 0.12 : -0.02), { group: 9000 + i });
}

// ---------------------------------------------------------------- Richtstätte

/** Galgen: einer hängt noch, die zweite Schlinge ist frei */
function galgen(): Pix {
  const p = new Bildwerk();
  balken(p, [-40, 0, 0], [-39, 152, 0], 5, 11);
  balken(p, [-46, 147, 0], [48, 150, 0], 4.4, 12);
  balken(p, [-38, 112, 0], [-8, 146, 0], 3, 13);
  balken(p, [-54, 2, 5], [-26, 2, 5], 4, 14);
  balken(p, [-40, 34, 2], [-54, 3, 5], 2.6, 15);
  balken(p, [-39, 34, 2], [-25, 3, 5], 2.6, 16);
  // die Leiter lehnt noch da
  const k = 0.98;
  const G = new Gebein(p, ALTBEIN, k, 21, { much: 0.5, dirt: 0.8 });
  const X = 12;
  G.ganz({ hip: [X + 0.6, 66, 0], hr: [14, 0, 2], cr: [4, 6, -3], nr: [-14, 22, 26], fl: [X + 5, 41, 1], fr: [X - 3.6, 40, 2.6], tl: [24, 58, 0], tr: [-10, 62, 0], hl: [X + 10, 59, 3], hd: [X - 9.6, 58, 2], el: [1, -0.3, -0.4], er: [-1, -0.3, -0.4] }, { head: 1.4, jaw: 0.5, curl: 0.9, gaps: [3], gone: [2] });
  lumpen(p, [X - 8, 70, 4], [X + 8, 69, 4], 32, FETZEN, 31, { flare: 1.3, belly: 3 });
  lumpen(p, [X - 7, 84, 5], [X + 8, 85, 4], 15, FETZEN, 33, { flare: 0.9, belly: 2 });
  // Strick: Schlinge um die Wirbel, Knoten hinter dem Ohr
  strick(p, [X + 2, 146, 1], [X + 3, 93, -1], 1.3, 40);
  for (let i = 0; i < 4; i++) p.path([[X - 3, 88 + i, 0], [X + 1, 86 + i, 4], [X + 4.4, 89 + i, 0]], [1.2, 1.2], HANF, undefined, { group: 41 + i, step: 2 });
  p.bar([X + 4, 90, 0], [X + 3.4, 99, 0], 2, 1.6, HANF, (t, w) => void (t.l += zig(w[1] * 1.3) * 0.26), { group: 46 });
  strick(p, [40, 147, 1], [40.6, 116, 1], 1.2, 47);
  p.path([[40.6, 116, 1], [35.6, 107, 1], [37, 98, 2], [43.6, 98, 2], [45.6, 106, 1], [40.8, 116, 1]], [1.1, 1.1], HANF, (t, w) => void (t.l += zig((w[1] + w[0]) * 0.9) * 0.2), { group: 48, step: 4 });
  p.bar([40.4, 113, 1], [40.6, 121, 1], 1.9, 1.7, HANF, (t, w) => void (t.l += zig(w[1] * 1.3) * 0.26), { group: 49 });
  for (const x of [X + 2, 40]) for (let i = 0; i < 3; i++) p.orb([x + i * 1.6 - 1.6, 149.4, 3], [1.2, 5.4, 3], HANF, undefined, { group: 50 + i });
  schutt(p, 20, 6);
  return plate(p, 112, 162, { ax: 58, tilt: 3 });
}

/** Rad auf dem Pfahl: der Gerichtete ist in die Speichen geflochten */
function rad(): Pix {
  const p = new Bildwerk();
  const wood = bark(61, 4);
  p.path([[0, 0, -5], [-1, 60, -5], [1, 118, -4]], [4.2, 3.2], HOLZ, (t, w, up) => wood(t, w, up), { group: 1, step: 5 });
  const c: V3 = [0, 120, 0],
    M = rot(-10, 14, 0);
  const q = (x: number, y: number, z = 0): V3 => add(c, turn(M, [x, y, z]));
  const N = 24;
  const ring = Array.from({ length: N + 1 }, (_, i) => q(Math.cos((i / N) * TAU) * 40, Math.sin((i / N) * TAU) * 40));
  p.path(ring, [3.6, 3.6], HOLZ, wood, { group: 2, step: 1 });
  for (let i = 0; i < 8; i++) p.bar(q(0, 0), q(Math.cos(((i + 0.5) / 8) * TAU) * 38, Math.sin(((i + 0.5) / 8) * TAU) * 38), 2.4, 1.9, HOLZ, wood, { group: 3 + i });
  for (let i = 0; i < 8; i++) p.orb(q(Math.cos((i / 8) * TAU) * 40, Math.sin((i / 8) * TAU) * 40, 3), [2.2, 2.2, 1.6], IRON, iron(62, RUST, 0.5), { group: 14 });
  p.orb(q(0, 0, 2), [6, 6, 4], HOLZ, wood, { group: 15 });
  const k = 0.86;
  const G = new Gebein(p, ALTBEIN, k, 63, { much: 0.7, dirt: 0.8 });
  const u = (x: number, y: number, z = 5): V3 => q(x, y, z).map((v) => v / k) as V3;
  const hip = u(-1, -9, 6);
  G.ganz({ hip, hr: [-8, 10, 8], cr: [6, -6, -10], nr: [18, 34, 20], fl: u(22, -33, 5), fr: u(-28, -26, 5), tl: [40, 60, 0], tr: [-50, 50, 0], kl: [1, 0.3, 0.6], kr: [-0.4, 1, 0.7], hl: u(35, 14, 4), hd: u(-32, 23, 4), el: [0.4, 1, 0.4], er: [-0.2, -1, 0.5] }, { head: 1.42, jaw: 0.7, curl: 0.5, gone: [1, 13, 3] });
  for (const [x, y] of [[33, 13], [-30, 21], [21, -30], [-26, -24]] as const) for (let i = 0; i < 3; i++) p.path([q(x - 3, y + i * 1.5 - 1.5, 7), q(x, y + i * 1.5 - 1, 9), q(x + 3, y + i * 1.5 - 1.5, 6)], [0.9, 0.9], HANF, undefined, { group: 80 + i, step: 2 });
  lumpen(p, q(-8, -8, 9), q(9, -10, 9), 22, FETZEN, 64, { flare: 1.1, belly: 3 });
  schutt(p, 13, 5, ASCHE, 3);
  return plate(p, 96, 172, { tilt: 0 });
}

/** Schragenkreuz: Arme und Beine genagelt, der Kopf ist auf die Brust gefallen */
function kreuz(): Pix {
  const p = new Bildwerk();
  balken(p, [-33, 0, -3], [31, 112, -4], 5, 101);
  balken(p, [33, 0, -5], [-31, 113, -6], 5, 102);
  p.bar([-33, 4, 2], [-31, 8, 2], 2, 2, IRON);
  const k = 0.95;
  const G = new Gebein(p, ALTBEIN, k, 103, { much: 0.5, dirt: 0.7 });
  G.ganz({ hip: [0.6, 50, 3], hr: [0, 6, 2], cr: [0, 8, -4], nr: [10, 40, -12], fl: [23.6, 20, 2], fr: [-23.4, 19, 2], tl: [30, 64, 0], tr: [-30, 64, 0], kl: [0.7, 0.4, 1], kr: [-0.7, 0.4, 1], hl: [30, 96, 1], hd: [-30, 97, 0], el: [0.6, -0.6, 0.7], er: [-0.6, -0.6, 0.7] }, { head: 1.42, jaw: 0.4, curl: 0.95, gone: [12, 4], gaps: [2, 5] });
  const fe = iron(104, RUST, 0.3);
  for (const [x, y] of [[23.4, 83], [-20.6, 82.4], [22.6, 20.6], [-22.4, 19.6]] as const) {
    p.bar([x, y, 3], [x + 0.6, y + 1, 10], 1.3, 1, IRON, fe, { group: 120 });
    p.orb([x + 0.6, y + 1, 10], [2.4, 2.4, 1], IRON, fe, { group: 121 });
  }
  lumpen(p, [-7, 51, 6], [8, 50, 6], 24, FETZEN, 105, { flare: 1.2, belly: 3 });
  schutt(p, 36, 9, ASCHE, 3);
  return plate(p, 84, 122, { tilt: 3 });
}

/** Richtblock: das Beil steckt noch, daneben der Korb, aus dem sie über den Rand sehen; einer ist danebengefallen */
function richtblock(): Pix {
  const p = new Bildwerk();
  const wood = bark(131, 15);
  const X = -14;
  p.tube(rot(0, 90, 0), [X, 12, 0], [0, 0, 0], 17, 12, HOLZ, { group: 1, tex: (t) => {
    if (Math.abs(t.nz) > 0.6) {
      const d = Math.hypot(t.x, t.y);
      // Jahresringe, darin die Kerben von allen, die vorher dran waren
      t.l = 0.62 + 0.14 * zig(d * 0.62);
      for (const [a, b, l] of [[-6, 0.5, 9], [3, -0.3, 7], [7, 0.9, 6]] as const) if (Math.abs(t.x - a - t.y * b) < 0.8 && Math.abs(t.y) < l) t.l -= 0.5;
      if (cloud(t.x / 5, t.y / 5, 0, 132) > 0.54) t.ramp = NASS;
      return;
    }
    const w: V3 = [t.x, 12 - t.z, t.y];
    t.nz = -t.ny;
    // es ist in Bahnen am Stamm herabgelaufen
    if (cloud(t.x / 2.2, 1, 0, 133) > 0.56 && w[1] > 5 + 12 * cloud(t.x / 1.6, 4, 0, 133)) t.ramp = NASS;
    return wood(t, w, 0);
  } });
  // das Beil: breites Blatt, die Schneide blank, der Stiel lang und mit Leder umwickelt
  const fe = iron(134, RUST, 0.3);
  p.bar([X + 2, 27, 6], [X + 36, 47, 0], 1.7, 1.9, HOLZ, bark(135, 2), { group: 2 });
  p.bar([X + 25, 40.5, 2], [X + 34, 45.8, 0.4], 2.1, 2.1, LEDER, (t) => void (t.l += zig(t.y * 0.9) * 0.24), { group: 2 });
  p.slab([X + 0.6, 27.6, 6], [2.8, 4.4, 2.2], IRON, fe, { group: 3, m: rot(0, 0, 30) });
  p.slab([X - 3.4, 24, 6], [5.4, 8.4, 0.9], IRON, (t, w, up) => {
    if (t.x < -3) return IRON[t.x < -4.2 ? 5 : 4];
    if (cloud(w[0] / 2, w[1] / 3, 0, 136) > 0.62) t.ramp = NASS;
    return fe(t, w, up);
  }, { group: 4, m: rot(0, 0, 30), clip: (x, y) => Math.abs(y) < 4.6 + Math.max(0, -x) * 0.8 });
  // ---- der Korb: geflochten, unten durchgeweicht; die Köpfe liegen darin, wie sie fielen
  const K: V3 = [29, 0, 3];
  p.lathe(rot(0, 0, 0), K, [0, 0, 0], [[0, 11.4], [5, 13.6], [10, 14.6]], LEDER, { group: 5, tex: (t) => {
    const a = Math.atan2(t.x, t.z) * 5.4,
      row = Math.floor(t.y / 2.5);
    const u = a + (row & 1);
    t.l += Math.abs(zig(u)) > 0.86 ? -0.34 : zig(u) > 0 ? 0.16 : -0.04;
    if (Math.abs(t.y / 2.5 - row - 0.06) < 0.14) t.l -= 0.3;
    if (t.y < 3 + 5 * cloud(t.x / 3, 0, 0, 137)) t.ramp = NASS;
  } });
  p.path(Array.from({ length: 17 }, (_, i): V3 => add(K, [Math.sin((i / 16) * TAU) * 14.6, 10.6, Math.cos((i / 16) * TAU) * 14.6])), [1.5, 1.5], LEDER, (t, w) => void (t.l += 0.1 + zig((w[0] + w[2]) * 0.5) * 0.2), { group: 6, step: 1 });
  p.orb(add(K, [0, 9.4, 0]), [13.4, 1.4, 13.4], DARK, black, { group: 7 });
  const FAHL = ramp('#1c1416', '#33272a', '#574741', '#7d6b5e', '#a8957c', '#cfbd9e');
  const kopf = (R: Col[], seed: number, c: V3, m: ReturnType<typeof rot>, s: number, o: Parameters<Gebein['schaedel']>[3]): void => new Gebein(p, R, 1, seed, { much: 0.7, dirt: 0.9 }).schaedel(m, sub(c, turn(m, [0, 7 * s, 0])), s, o);
  kopf(FAHL, 141, add(K, [1, 20, -6]), rot(12, -10, -10), 1.4, { lose: true, gaps: [3] });
  kopf(ALTBEIN, 142, add(K, [-7.6, 14, 4]), rot(-26, 8, 20), 1.4, { lose: true, gaps: [2, 5] });
  kopf(ALTBEIN, 143, add(K, [8, 13, 5]), rot(30, 4, -26), 1.4, { lose: true, gaps: [1], hole: [-1, 9.6, 2.4, 1.5] });
  // der danebenfiel, liegt in seiner Lache
  p.orb([-39, 0.4, 13], [9, 0.8, 5], NASS, (t) => void (t.l = 0.3 + (cloud(t.x / 3, t.z / 2, 0, 139) > 0.6 ? 0.4 : 0)), { group: 8 });
  kopf(ALTBEIN, 144, [-40, 7.4, 11], rot(24, 6, 70), 1.4, { lose: true, gaps: [4] });
  schutt(p, 46, 10, ASCHE, 6);
  return plate(p, 108, 56, { tilt: 9, ay: 52 });
}

/** Opferschale: schwarzer Stein auf drei Klauen, randvoll; ein Schädel schwimmt darin */
function opferschale(kind: number): Pix {
  const p = new Bildwerk();
  const S = (seed: number): Skin => (t, w) => {
    t.l += (cloud(w[0] / 4, w[1] / 4, w[2] / 4, seed) - 0.5) * 0.3;
    if (crack(w, seed + 1, 14, 1) > 0) return STEIN[0];
  };
  for (const a of [-0.5, 0.5, 2.6]) p.path([[Math.sin(a) * 11, 18, Math.cos(a) * 9], [Math.sin(a) * 19, 11, Math.cos(a) * 14], [Math.sin(a) * 16, 4, Math.cos(a) * 12], [Math.sin(a) * 21, 0, Math.cos(a) * 16]], (t) => 3.8 - 2 * t, STEIN, S(141), { group: 10 + Math.round(a * 3), step: 4 });
  p.orb([0, 24, 0], [24, 12, 20], STEIN, (t, w, up) => {
    // Zeichen rings um den Bauch
    if (w[1] > 18 && w[1] < 23 && zig(Math.atan2(t.nx, t.nz) * 7) > 0.2 && zig(w[1] * 0.8) > -0.2) t.l -= 0.3;
    return S(143)(t, w, up);
  }, { group: 1, clip: (_x, y) => y < 3 });
  p.orb([0, 27, 0], [24.6, 2.6, 20.6], STEIN, (t, w, up) => ((t.l += 0.12), S(144)(t, w, up)), { group: 1 });
  p.orb([0, 28.8, 0], [21, 1.4, 17], NASS, (t) => void (t.l = 0.3 + (cloud(t.x / 5, t.z / 4, 0, 145) > 0.6 ? 0.5 : 0)), { group: 2 });
  for (const [x, L] of [[-15, 9], [7, 13], [17, 7]] as const) p.path([[x, 28, 19 - Math.abs(x) * 0.36], [x * 1.02, 26 - L * 0.5, 21 - Math.abs(x) * 0.36], [x, 26 - L, 19 - Math.abs(x) * 0.36]], [1.5, 0.8], NASS, (t) => void (t.l += 0.2), { group: 3, step: 3 });
  const G = new Gebein(p, ALTBEIN, 1.1, 146 + kind, { much: 0.6, dirt: 0.9 });
  if (kind) {
    G.schaedel(rot(24, -20, 16), [3, 24, 3], 1.7, { jaw: 0.6, gaps: [3] });
    G.hand(rot(10, 0, -26), [-12, 31, 4], 1, 0.7, 1.1);
    G.shaft([-12, 31, 4], [-9, 24, 4], 1);
  } else {
    G.schaedel(rot(-14, 4, -8), [-9, 25, 5], 1.55, { lose: true, gaps: [1] });
    G.schaedel(rot(20, 2, 10), [9, 25, 4], 1.55, { lose: true, gaps: [5], hole: [1, 9, 3, 1.5] });
    G.schaedel(rot(2, 4, 0), [0, 34, 0], 1.55, { lose: true, gaps: [2] });
  }
  return plate(p, 60, 62, { tilt: 14 });
}

// ---------------------------------------------------------------- Seelenschmiede

/** Blasebalg: zwischen den Brettern Häute, zusammengenäht – auf der vordersten ist noch das Gesicht zu erkennen */
function balg(): Pix {
  const p = new Bildwerk();
  const wood = bark(151, 5),
    fe = iron(152, RUST, 0.4);
  // Gestell
  for (const x of [-26, 30]) {
    balken(p, [x, 0, 9], [x, 62, 7], 3, 153 + x);
    balken(p, [x, 0, -9], [x, 60, -9], 2.6, 253 + x);
  }
  balken(p, [-30, 60, 0], [36, 61, 0], 3, 154);
  // der Balg: ein Keil, links die Düse, rechts weit offen, in Falten gelegt
  const n = 7;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1),
      x = -18 + t * 50;
    const h = 5 + 14 * t ** 0.8;
    p.orb([x, 30, 0], [5.6, h + 1.4, 11 + 4 * t], LEDER, (q, w) => {
      q.l = q.l * 0.9 + (q.nx < -0.2 ? 0.12 : q.nx > 0.3 ? -0.2 : 0);
      const v = cloud(w[0] / 5, w[1] / 3, w[2] / 4, 155);
      q.l += v > 0.66 ? 0.1 : v < 0.3 ? -0.12 : 0;
      // Nähte
      if (Math.abs(w[1] - 33 - 2 * Math.sin(w[0] * 0.3)) < 0.8) return zig(w[0] * 0.9) > 0 ? HANF[3] : LEDER[0];
    }, { group: 20 + i });
  }
  for (const s of pair) p.bar([-26, 30 + s * 4, 0], [36, 30 + s * 21, 0], 3.2, 3.6, HOLZ, wood, { group: 30 + s });
  // das Gesicht in der Haut: aufgerissener Mund, leere Lider
  for (const [x, y, w, h] of [[15, 34, 3, 1.5], [25, 35, 3.2, 1.6], [20, 24, 3, 4.6]] as const) p.orb([x, y, 13.4 + (x - 15) * 0.12], [w, h, 2.6], DARK, black, { group: 40 });
  p.path([[20, 34, 15], [20, 30, 17], [19.6, 28.6, 17]], [1.6, 2], LEDER, (t) => void (t.l += 0.14), { group: 41, step: 3 });
  // Düse und Hebel
  p.path([[-20, 30, 0], [-34, 29, 1], [-46, 26, 2]], [4.4, 2.6], IRON, fe, { group: 50, step: 4 });
  p.orb([-46, 26, 2], [2.4, 3.4, 3.4], IRON, (t) => (t.nx < -0.5 ? VOID : undefined), { group: 51 });
  p.bar([34, 52, 0], [20, 76, 4], 2.2, 2.6, HOLZ, wood, { group: 52 });
  chain(p, [33, 51, 2], [24, 72, 4], 1.5, IRON, fe);
  p.slab([39, 12, 3], [5, 6, 5], STEIN, undefined, { group: 53 });
  chain(p, [38, 18, 3], [36, 40, 2], 1.4, IRON, fe);
  schutt(p, 38, 8, KOHLE, 8);
  return plate(p, 100, 80, { tilt: 5, ax: 52 });
}

/** Gussform für Gesichter: eine Steinplatte auf Böcken, zum Betrachter gekippt. Die linke Mulde ist frisch gegossen, die zweite leer, daneben die Form einer Klinge */
function gussform(): Pix {
  const p = new Bildwerk();
  for (const x of [-32, 32]) for (const s of pair) balken(p, [x + s * 6, 0, 3 + s], [x, 17, 0], 2.2, 171 + x + s);
  balken(p, [-38, 13, -4], [38, 13, -4], 2, 177);
  /** Totenmaske, u und v von -1 bis 1: wie tief die Mulde dort ist; unter 0 = Rand der Platte */
  const maske = (u: number, v: number): number => {
    const w = v < -0.1 ? 0.8 * Math.sqrt(Math.max(0, 1 - ((v + 0.1) / 0.9) ** 2)) ** 0.8 : 0.8 - 0.42 * ((v + 0.1) / 1.1) ** 1.5;
    const e = Math.min(1 - Math.abs(v), w - Math.abs(u));
    if (e < 0) return -1;
    const x = Math.abs(u);
    // schräge, eingefallene Augen; ein Mund, der bis zum Kinn aufgerissen ist; Nase und Jochbein stehen heraus
    const eye = Math.hypot((x - 0.36 + 0.24 * (v + 0.2)) / 0.21, (v + 0.2 - 0.3 * (x - 0.36)) / 0.15);
    const mouth = Math.hypot(u / (0.2 + 0.06 * v), (v - 0.56) / 0.27);
    if (eye < 1 || mouth < 1) return 0;
    if (x < 0.07 + Math.max(0, v + 0.3) * 0.2 && v > -0.4 && v < 0.2) return 0.35;
    if (Math.abs(v + 0.42 - 0.34 * (x - 0.3)) < 0.09 && x > 0.1) return 0.45;
    if (Math.abs(v - 0.1 - 0.9 * (0.62 - x)) < 0.1 && x > 0.26) return 0.95;
    return e < 0.1 ? 0.5 : 0.75;
  };
  const M = rot(0, 44, 0);
  p.slab([0, 25, 2], [44, 5, 15], STEIN, (t, w) => {
    t.l += (cloud(w[0] / 5, w[1] / 5, w[2] / 4, 172) - 0.5) * 0.3;
    if (t.ny < 0.5) {
      if (crack(w, 173, 17, 1.4) > 0) return STEIN[0];
      // vorn über die Kante gelaufen und erstarrt
      if (t.nz > 0.5) {
        const d = 5 - t.y;
        const r = 3.4 + 7 * cloud(t.x / 2, 0, 0, 178);
        if (t.x > -40 && t.x < -16 && d < r && cloud(t.x / 2, 0, 0, 178) > 0.42) return d < r - 3 ? NAHT[1] : NAHT[0];
      }
      return;
    }
    t.l = 0.56 + (cloud(w[0] / 2, w[2] / 2, 0, 179) - 0.5) * 0.2 + (Math.abs(t.x) > 42.4 || Math.abs(t.z) > 13.6 ? 0.24 : 0);
    for (const [cx, hot] of [[-28, 1], [-5, 0]] as const) {
      const u = (t.x - cx) / 13,
        v = t.z / 13;
      const d = maske(u, v);
      if (d < 0) {
        // die Kante der Mulde: unten rechts fängt sie Licht, um die heiße herum ist der Stein versengt
        if (maske(u * 0.9, v * 0.9) >= 0) return hot ? NAHT[0] : STEIN[u + v > 0.2 ? 5 : 2];
        if (hot && maske(u * 0.76, v * 0.76) >= 0) t.l -= 0.26;
        continue;
      }
      if (hot) {
        const n = d + (cloud(t.x / 3, t.z / 3, 0, 174) - 0.5) * 0.4;
        return d === 0 ? STEIN[0] : NAHT[n > 0.8 ? 3 : n > 0.52 ? 2 : n > 0.3 ? 1 : 0];
      }
      // leer: wohin das Licht von oben links nicht reicht, ist es schwarz
      const rand = maske(u - 0.14, v - 0.14) < 0 ? -1 : maske(u + 0.14, v + 0.14) < 0 ? 1 : 0;
      return STEIN[rand < 0 || d === 0 ? 0 : rand > 0 || d === 0.35 ? 4 : d === 0.45 ? 3 : d > 0.9 ? 1 : 2];
    }
    // die Klinge: Angel, Parierstange, Blatt mit Hohlkehle
    if (t.x > 12 && t.x < 41 && Math.abs(t.z) < (t.x < 19 ? 1.5 : t.x < 21.4 ? 7 : 3.6 - Math.max(0, t.x - 34) * 0.52)) return STEIN[t.z > 1.4 ? 3 : Math.abs(t.z) < 0.7 && t.x > 21 ? 2 : 0];
    if (t.x > 11 && t.x < 42 && Math.abs(t.z) < 4.6 && t.x > 21) t.l += t.z > 0 ? 0.14 : -0.1;
  }, { group: 1, m: M });
  // Kelle mit langem Stiel, angelehnt; am Rand klebt noch ein Rest
  const fe = iron(175, RUST, 0.4);
  p.bar([26, 1, 22], [45, 48, 2], 1.3, 1.3, IRON, fe, { group: 2 });
  p.orb([24, 3.4, 22], [6, 5, 5], IRON, (t, w, up) => (t.ny > 0.5 ? VOID : t.ny > 0.34 ? NAHT[1] : fe(t, w, up)), { group: 3 });
  // was nichts wurde, liegt darunter: Masken aus Eisen, die keiner trägt
  const G = new Gebein(p, IRON, 1, 176, { much: 0 });
  G.schaedel(rot(-20, 8, 30), [-12, 1, 12], 1.4, { lose: true });
  G.schaedel(rot(30, 4, -40), [8, 1, 12], 1.4, { lose: true, gaps: [0, 1, 2] });
  schutt(p, 40, 10, KOHLE, 7);
  return plate(p, 100, 60, { tilt: 12, ay: 54 });
}

/** Werkzeug an der Wand: Zangen, Haken, Säge, Hammer an einem eisernen Rechen */
function werkzeugrechen(): Pix {
  const p = new Bildwerk();
  const fe = iron(181, RUST, 0.34);
  p.slab([0, 60, 0], [50, 3.4, 1.6], IRON, fe, { group: 1 });
  for (let i = 0; i < 6; i++) p.path([[-42 + i * 17, 60, 1], [-42 + i * 17, 57, 4], [-42 + i * 17, 60, 6]], [1.2, 0.9], IRON, fe, { group: 2, step: 3 });
  // Zange
  for (const s of pair) p.path([[-42 + s * 5, 14, 4], [-42 + s * 4, 34, 4 + s], [-42 - s * 1.4, 44, 4 + s], [-42 - s * 5, 51, 4], [-42 - s * 1.4, 57, 4]], [1.4, 1.7], IRON, fe, { group: 10 + s, step: 4 });
  p.orb([-42, 40, 6], [2.2, 2.2, 1.4], IRON, fe, { group: 12 });
  // Haken an der Kette
  chain(p, [-25, 58, 5], [-25, 38, 5], 1.7, IRON, fe);
  p.path([[-25, 37, 5], [-24, 29, 5], [-28, 22, 5], [-32, 26, 5], [-31, 31, 5]], (t) => 1.7 - 1.4 * t ** 3, IRON, fe, { group: 13, step: 4 });
  // Säge: grobe Zähne, an den Spitzen dunkel
  p.slab([-8, 34, 4], [5, 17, 0.7], IRON, (t, w, up) => {
    if (t.x < -1.8 + zig(w[1] * 0.62)) t.l += 0.2;
    if (t.x < -1.6 && cloud(w[0], w[1] / 6, 0, 183) > 0.5) t.ramp = NASS;
    return fe(t, w, up);
  }, { group: 14, clip: (x, y) => x > -5 + 1.6 * (zig(y * 0.62) + 1) });
  p.slab([-8, 54.4, 4], [3, 4.4, 1.6], HOLZ, bark(184, 3), { group: 15 });
  // Hammer
  p.bar([9, 16, 4], [9, 50, 4], 1.7, 1.7, HOLZ, bark(185, 2), { group: 16 });
  p.slab([9, 52, 5], [7.4, 4.2, 3.6], IRON, fe, { group: 17 });
  // Brandeisen mit dem Dreizack
  p.bar([26, 26, 4], [26, 58, 4], 1.2, 1.2, IRON, fe, { group: 18 });
  for (const s of pair) p.path([[26, 26, 4], [26 + s * 5, 24, 4], [26 + s * 5.4, 15, 4]], [1.2, 1], IRON, fe, { group: 19, step: 3 });
  p.bar([26, 26, 4], [26, 13, 4], 1.2, 1, IRON, fe, { group: 19 });
  // Eisenmaske, die noch keinen Kopf hat
  p.orb([43, 42, 5], [7.4, 10, 5], IRON, (t, w, up) => {
    const x = Math.abs(t.x);
    // schmale Schlitze unter einem schweren Brauenwulst, Nasengrat, vor dem Mund ein Rost
    if (Math.abs(t.y - 1.4 - (x - 3) * 0.3) < 0.9 && x > 1.2 && x < 5) return VOID;
    if (Math.abs(t.y - 3.4 - (x - 3) * 0.3) < 1 && x < 5.4) t.l += 0.24;
    else if (x < 0.8 && t.y > -2.6 && t.y < 3) t.l += 0.3;
    if (t.y < -3 && t.y > -7.6 && x < 4.2) return Math.floor(t.x + 60) % 2 ? VOID : IRON[4];
    if (Math.abs(t.y + 2.4) < 0.6 && x < 5) t.l -= 0.3;
    return fe(t, w, up);
  }, { group: 20, clip: (x, y) => Math.abs(x) < 7.4 + Math.min(0, y + 2) * 0.42 });
  p.bar([43, 52, 4], [43, 58, 4], 1, 1, IRON, fe, { group: 21 });
  return plate(p, 108, 68, { ay: 67, tilt: 0 });
}

/** Geist, so dicht wie Fleisch: erst die Tiefe, dann das Gebein, das hindurchscheint */
const GEIST = [emi('#0b3150'), emi('#12557f'), emi('#1f7fb0'), emi('#4ab8e4'), emi('#8fe0ff'), emi('#e6fbff')];
/** glühende Naht, von schwarzrot bis weiß */
const NAHT = [emi('#8a2a06'), emi('#d85a0a'), emi('#ff9a28'), emi('#ffd870')];

/**
 * Halb geschmiedete Seele: Sie hängt an zwei Ketten über der Arbeit. Oben ist sie noch Licht, ausgemergelt bis auf die Rippen, und schreit; von den
 * Füßen her haben sie ihr Platten aufgeschmiedet, und wo Eisen auf Seele trifft, glüht die Naht.
 */
function halbseele(f: number): Pix {
  const W = 56,
    H = 116;
  const back = new Bildwerk();
  const fe = iron(191, RUST, 0.26);
  for (const s of pair) chain(back, [s * 21, 88, 0], [s * 16, 122, 0], 1.8, IRON, fe);
  const lean = [0, 0.8, -0.6][f];
  // ---- das Fleisch: nur noch ein Schleier um die Knochen, der nach außen in Fetzen ausfranst
  const haut = new Bildwerk();
  const fetzen = (seed: number): Fit => ({ group: 1, clip: (x, y, z) => cloud(x / 2.4 + 20, y / 4 - f * 1.3, z / 3, seed) > 0.3 });
  const schleier: Skin = (t, w) => GEIST[Math.min(2, Math.floor(t.f * 1.5 + cloud(w[0] / 4, w[1] / 6 - f * 1.7, w[2] / 4, 192) * 1.1))];
  haut.path([[0, 40, 0], [0, 50, 0], [lean * 0.6, 60, 1], [lean, 68, 0]], (t) => 6.4 + 5.4 * t ** 1.6 - 2.4 * Math.sin(Math.PI * t), GEIST, schleier, { ...fetzen(194), step: 3 });
  for (const s of pair) haut.path([[s * 9 + lean, 71, -1], [s * 14.6, 72, 0], [s * 18.6, 79, 0], [s * 20.6, 88, 0]], (t) => 3.4 - 1.2 * t, GEIST, schleier, { ...fetzen(195 + s), step: 4 });
  // ---- das Gebein darin
  const geist = new Bildwerk();
  const G = new Gebein(geist, GEIST, 1.18, 193, { much: 0, dirt: 0 });
  G.ganz({ hip: [0, 34.6, 0], hr: [0, 0, 0], cr: [lean, -4, lean * 2], nr: [lean * 5, -16, 6 + lean * 5], hl: [17.4, 74, 1], hd: [-17.4, 74, 1], el: [1, -0.5, 0.6], er: [-1, -0.5, 0.6] }, { head: 1.3, jaw: f === 2 ? 0.86 : 1.15, curl: 0.75, wide: 1.2, gaps: [2, 6], without: ['beinL', 'beinR'] });
  // ---- Eisen
  const p = new Bildwerk();
  /** eine Platte: Kante oben hell, Nieten am Rand, gehämmert; hot = dort oben ist sie noch nicht fertig und glüht (Höhe der Naht) */
  const blech = (hot?: number): Skin => (t, w, up) => {
    if (hot !== undefined) {
      const d = hot + 2.4 * zig(w[0] * 0.34 + 0.4) + 1.6 * (cloud(w[0] / 2, f * 1.4, 0, 196) - 0.5) - w[1];
      if (d < 3.6) return NAHT[d < 0.9 ? 3 : d < 1.8 ? 2 : d < 2.8 ? 1 : 0];
      if (d < 5.2) t.l -= 0.2;
    }
    t.l += (cloud(w[0] / 2.2, w[1] / 2.2, w[2] / 2.2, 197) - 0.5) * 0.24;
    return fe(t, w, up);
  };
  const niete = (c: V3): void => p.orb(c, [1, 1, 0.8], IRON, (t) => void (t.l = t.l * 0.6 + 0.42), { group: 90 });
  // Hüftreif und Schurz aus drei Lagen
  p.orb([0, 42, 0], [9.8, 6.4, 7.6], IRON, blech(47), { group: 10, clip: (x, y) => y < 5 + 2.4 * zig(x * 0.34 + 0.4) });
  for (const s of pair) {
    p.slab([s * 5.6, 35.4, 4.6], [4.9, 5.6, 1.6], IRON, (t, w, up) => {
      if (t.nz > 0.5) t.l = 0.56 - t.x * s * 0.03 + (t.y > 4.2 ? 0.2 : 0) - (Math.abs(((t.y + 9) % 4) - 0.6) < 0.7 ? 0.32 : 0);
      return fe(t, w, up);
    }, { group: 20 + s, m: rot(s * 24, 6, s * 7), clip: (x, y) => y > -5 + Math.abs(x) * 0.5 });
    // Oberschenkel, Kniebuckel mit Flügel, Schiene mit Grat, spitzer Schuh
    p.path([[s * 5.2, 36, 0], [s * 6.6, 28, 1.6], [s * 6, 20.6, 0.6]], [4.8, 3.7], IRON, blech(), { group: 30 + s, step: 4 });
    p.orb([s * 6, 19.4, 2.4], [4.3, 3.7, 4.4], IRON, (t, w, up) => ((t.l += Math.abs(t.x) < 0.7 ? 0.2 : 0), fe(t, w, up)), { group: 40 + s });
    p.orb([s * 10, 19.6, 1], [2.6, 3.4, 1.2], IRON, fe, { group: 42 + s, m: rot(s * 40, 0, s * -20) });
    p.path([[s * 6, 17, 0.4], [s * 6.4, 12, -0.8], [s * 5.6, 4.6, 0]], (t) => 3.9 - 1.5 * t + 0.6 * Math.sin(Math.PI * t), IRON, (t, w, up) => {
      if (Math.abs(t.nx) < 0.2 && t.nz > 0) t.l += 0.24;
      return fe(t, w, up);
    }, { group: 50 + s, step: 4 });
    p.path([[s * 5.6, 4.6, 0.4], [s * 5.9, 0.6, 2.6], [s * 6.3, -3.4, 4.4]], [2.7, 0.7], IRON, (t, w, up) => ((t.l -= zig(w[1] * 0.9) > 0.5 ? 0.26 : 0), fe(t, w, up)), { group: 60 + s, step: 4 });
    for (const y of [33, 25]) niete([s * (8 - (33 - y) * 0.05), y, 4.6]);
  }
  // halber Brustpanzer: mit Nägeln in die Rippen getrieben, der Rand gezackt und heiß
  p.orb([4.6 + lean, 60.6, 2.4], [7.6, 10, 7.4], IRON, (t, w, up) => {
    const d = w[0] - lean - 0.8 - 1.8 * zig(w[1] * 0.3) - 1.2 * (cloud(w[1] / 2, f * 1.4, 0, 198) - 0.5);
    if (d < 2.2) return NAHT[d < 0.6 ? 3 : d < 1.3 ? 2 : 1];
    if (d < 3.4) t.l -= 0.2;
    if (Math.abs(t.y + 3.4) < 0.7) t.l -= 0.3;
    return blech()(t, w, up);
  }, { group: 70, clip: (x, y) => x > -3.8 + 1.8 * zig((y + 60.6) * 0.3) });
  for (const [x, y] of [[4.4, 66.6], [9, 65], [4.6, 55], [8.8, 55.6]] as const) niete([x + lean, y, 9]);
  // Schulterstück: drei Lagen, ein Dorn
  for (let i = 0; i < 3; i++) p.orb([11 + i * 1.5 + lean, 71.4 - i * 2.8, 1], [5.4 - i * 0.7, 3.4, 5.6 - i * 0.6], IRON, (t, w, up) => ((t.l += t.ny > 0.2 ? 0.08 : -0.12), fe(t, w, up)), { group: 80 - i });
  p.bar([13 + lean, 73.4, 2], [17 + lean, 81, 3], 1.6, 0.3, IRON, (t) => void (t.l += 0.1), { group: 84 });
  // Schellen
  for (const s of pair) {
    p.tube(rot(0, 90, 0), [s * 20.6, 86.4, 1], [0, 0, 0], 3.2, 1.7, IRON, { group: 88 + s, tex: (t) => fe(t, [t.x + 40, t.z, t.y], 0) });
  }
  const o = plate(back, W, H, { ay: H - 1, tilt: 0 });
  const TIEF = hex('#04121e');
  const seele = plate(haut, W, H, { ay: H - 6, tilt: 0 });
  seele.blit(plate(geist, W, H, { ay: H - 6, tilt: 0 }), 0, 0);
  // schwarze Tiefe zwischen den Rippen wird nachtblau: Hier ist kein Leib mehr, der Schatten wirft
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = (y * W + x) * 4;
    if (seele.d[k + 3] === 255 && seele.d[k] + seele.d[k + 1] + seele.d[k + 2] < 60) seele.set(x, y, TIEF);
  }
  o.blit(seele, 0, 0);
  o.blit(plate(p, W, H, { ay: H - 6, tilt: 0 }), 0, 0);
  // was sich von ihr löst: Fäden, die nach oben ziehen, und Tropfen von der Naht
  for (let i = 0; i < 7; i++) {
    const a = cloud(i * 3.7, 1, 0, 193),
      t = (cloud(i * 3.7, 2, 0, 194) + f / 3) % 1;
    const x = Math.round(14 + a * 28),
      y = Math.round(30 - t * 26);
    for (let j = 0; j < 3 - Math.floor(t * 2); j++) if (!o.has(x + (j & 1), y + j)) o.set(x + (j & 1), y + j, GEIST[t < 0.5 ? 3 : 2]);
  }
  for (const [x, q] of [[20, 0], [36, 0.5], [30, 0.25]] as const) {
    const t = (q + f / 3) % 1,
      y = Math.round(76 + t * 34);
    if (!o.has(x, y)) o.rect(x, y, 1, t < 0.6 ? 2 : 1, NAHT[t < 0.4 ? 2 : 1]);
  }
  return o;
}

/** Löschbottich: schwarzes Wasser, eine Hand greift über den Rand, darin stecken Klingen */
function bottich(): Pix {
  const p = new Bildwerk();
  const wood = bark(201, 9),
    fe = iron(202, RUST, 0.4);
  p.tube(rot(0, 90, 0), [0, 15, 0], [0, 0, 0], 27, 15, HOLZ, { group: 1, tex: (t) => {
    if (Math.abs(t.nz) > 0.6) {
      const d = Math.hypot(t.x, t.y);
      return d > 24.4 ? void (t.l = 0.7) : hex(cloud(t.x / 6, t.y / 3, 0, 203) > 0.62 ? '#2a323c' : cloud(t.x / 9, t.y / 5, 0, 204) > 0.5 ? '#0d1116' : '#07090c');
    }
    const w: V3 = [t.x, 15 - t.z, t.y];
    const a = Math.atan2(t.nx, -t.ny);
    if (zig(a * 5.4) > 0.86) t.l -= 0.4;
    t.nz = -t.ny;
    return wood(t, w, 0);
  } });
  for (const y of [5, 23]) p.tube(rot(0, 90, 0), [0, y, 0], [0, 0, 0], 27.8, 1.7, IRON, { group: 2, tex: (t) => fe(t, [t.x * 2, y, t.z], 0) });
  const G = new Gebein(p, ALTBEIN, 1.15, 205, { much: 0.5, dirt: 0.8 });
  for (const d of [-1.7, 1.7]) p.bar([-12 + d, 26, 3], [-14 + d * 0.8, 45, 4], 1.4, 1.1, ALTBEIN, G.B, { group: 6 + d });
  G.hand(rot(14, 12, 10), [-14, 46, 4], 1, 0.5, 1.5, 1.2);
  for (const [x, a, L] of [[8, 8, 30], [15, 17, 26], [2, -3, 22]] as const) {
    const d: V3 = [Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180), 0];
    const e: V3 = [x + d[0] * L, 28 + d[1] * L, -2];
    p.bar([x, 28, -2], add(e, [-d[0] * 11, -d[1] * 11, 0]), 2, 2, IRON, (t) => void (t.l += Math.abs(t.nx) < 0.3 ? 0.3 : 0), { group: 10 + x });
    p.bar(add(e, [-d[0] * 11 - 5, -d[1] * 11 + 1, 0]), add(e, [-d[0] * 11 + 5, -d[1] * 11 - 1, 0]), 1.3, 1.3, IRON, fe, { group: 30 + x });
    p.bar(add(e, [-d[0] * 10, -d[1] * 10, 0]), e, 1.3, 1.3, LEDER, (t, w) => void (t.l += zig(w[1] * 1.1) * 0.2), { group: 50 + x });
    p.orb(e, [2, 2, 2], IRON, fe, { group: 70 + x });
  }
  return plate(p, 66, 70, { tilt: 15, ay: 63 });
}

// ---------------------------------------------------------------- Kerker

/** Streckbank: er liegt noch darauf, die Seile sind gespannt, eine Hand ist abgerissen */
function streckbank(): Pix {
  const p = new Bildwerk();
  const fe = iron(211, RUST, 0.4);
  for (const x of [-58, 58]) for (const z of [-13, 13]) balken(p, [x, 0, z], [x, 30, z], 3.4, 212 + x + z);
  for (const z of [-13, 13]) balken(p, [-64, 22, z], [64, 22, z], 3, 230 + z);
  for (let i = 0; i < 7; i++) p.slab([-39 + i * 13, 24, 0], [4.6, 1.2, 12], HOLZ, bark(240 + i, 4), { group: 20 + i });
  // Walzen mit Speichen
  for (const x of [-60, 60]) {
    p.bar([x, 30, -17], [x, 30, 17], 4, 4, HOLZ, (t, w) => (zig(w[2] * 0.7) > 0.4 && Math.abs(w[2]) < 11 ? void (t.ramp = HANF) : undefined), { front: [1, 0, 0], group: 30 });
    for (let k = 0; k < 4; k++) p.bar([x, 30, 18], [x + Math.cos(k * 1.57 + 0.5) * 15, 30 + Math.sin(k * 1.57 + 0.5) * 15, 18], 1.6, 1.4, HOLZ, undefined, { group: 31 + k });
    p.orb([x, 30, 19], [3.6, 3.6, 1.6], IRON, fe, { group: 36 });
  }
  const k = 0.98,
    G = new Gebein(p, ALTBEIN, k, 213, { much: 0.5, dirt: 0.7 });
  // auf dem Rücken, der Kopf nach rechts gekippt; die Füße links
  G.ganz({ hip: [-4, 30, 0], hr: [0, -72, -90], cr: [0, 6, 0], nr: [0, 24, 6], fl: [-34, 30, 7], fr: [-34, 30, -6], tl: [-90, -70, 0], tr: [-90, -70, 0], kl: [0, 1, 0.2], kr: [0, 1, 0], hl: [50, 31, 8], hd: [49, 31, -7], el: [0, 0.2, 1], er: [0, 1, -0.2] }, { head: 1.4, jaw: 0.95, curl: 0.4, gone: [3, 14], gaps: [2] });
  for (const z of [-7, 8]) {
    strick(p, [48, 31, z], [60, 33, z * 0.9], 1, 300 + z);
    strick(p, [-33, 31, z], [-60, 33, z * 0.9], 1, 320 + z);
  }
  // was abriss, liegt darunter
  p.orb([14, 0.2, 21], [24, 0.8, 6], NASS, (t) => void (t.l = 0.3 + (cloud(t.x / 4, t.z / 2, 0, 214) > 0.6 ? 0.4 : 0)), { group: 40 });
  G.hand(rot(-80, 84, 0), [22, 2, 22], 1, 0.5, 1.4, 1.1);
  for (const z of [21, 23]) G.shaft([21, 1.6, z], [4, 1.4, z + 1], 0.7);
  for (let i = 0; i < 3; i++) p.path([[-12 + i * 13, 22, 13], [-12 + i * 13, 17 - i * 2, 14]], [1.2, 0.7], NASS, (t) => void (t.l += 0.2), { group: 41 + i, step: 2 });
  return plate(p, 158, 62, { tilt: 24, ay: 50 });
}

/** Eiserne Jungfrau. offen: die Tür steht auf, drinnen hängt noch, wen die Dornen hielten */
function jungfrau(offen: boolean): Pix {
  const p = new Bildwerk();
  const fe = iron(221, RUST, 0.36);
  const X = offen ? -11 : 0;
  const umriss = (y: number): number => (y < 14 ? 19 : y < 78 ? 19 - 3.4 * Math.sin(((y - 14) / 64) * Math.PI) : 19 - ((y - 78) / 22) ** 2 * 10);
  const korpus = (z: number, d: number, g: number, tex: Skin): void => p.slab([X, 50, z], [20, 50, d], IRON, tex, { group: g, clip: (x, y) => Math.abs(x) < umriss(y + 50) });
  /** ein getriebenes Blech ist rund: links Licht, rechts Schatten, an der Kante umgebördelt */
  const rund = (x: number, wide: number): number => {
    const u = x / wide;
    return 0.6 - 0.24 * u - 0.24 * u * u + (u < -0.9 ? 0.16 : 0);
  };
  /** Dorn: unten breit, die Spitze dunkel von dem, was daran klebt */
  const dorn = (a: V3, b: V3, g: number, r = 2.1): void => p.bar(a, b, r, 0.3, IRON, (t, w, up) => {
    t.l += 0.12;
    if (t.t > 0.5 + 0.2 * cloud(w[0], w[1], 0, 226)) t.ramp = NASS;
    else return fe(t, w, up);
  }, { group: g });
  if (offen) {
    korpus(-6, 7, 1, (t, w, up) => {
      const e = umriss(w[1]) - Math.abs(t.x);
      if (t.nz > 0.5) {
        // drinnen: eine Rückwand, kaum zu sehen, mit Läufern
        if (e > 3) return cloud(t.x / 1.6, w[1] / 18, 0, 227) > 0.62 ? NASS[1] : e < 6 || cloud(t.x / 5, w[1] / 8, 0, 228) < 0.44 ? VOID : IRON[0];
        t.l = e < 1 ? 0.85 : 0.5;
      }
      return fe(t, w, up);
    });
    for (const [x, y] of [[-12, 80], [12, 77], [-12.6, 62], [12, 58], [-12, 44], [12, 40], [-13, 24], [12.6, 20]] as const) dorn([X + x, y, 0], [X + x * 0.5, y - 1, 9], 60 + y);
    // er steht nicht, er hängt: auf Dornen, die vorn aus der Brust wieder herauskommen
    const k = 1.12;
    const G = new Gebein(p, ALTBEIN, k, 222, { much: 0.5, dirt: 0.8 });
    G.ganz({ hip: [X / k + 0.6, 33, 0], hr: [6, 0, 5], cr: [-4, 8, -7], nr: [8, 22, -16], fl: [X / k + 5, 5, 3], fr: [X / k - 4, 6, 1], hl: [X / k + 9.6, 27, 6], hd: [X / k - 8, 33, 7], kl: [0.4, 0, 1], kr: [-0.2, 0, 1], tl: [10, 50, 0], tr: [-10, 40, 0] }, { head: 1.3, jaw: 0.9, gone: [12, 3], curl: 0.8, gaps: [3] });
    for (const [x, y] of [[-4, 56], [5, 51], [1, 41]] as const) dorn([X + x, y + 1, 4], [X + x * 1.2, y, 14], 80 + y, 1.8);
    lumpen(p, [X - 7, 38, 6], [X + 7, 37, 5], 18, FETZEN, 229, { flare: 1.2, belly: 3 });
    // die Tür: nach rechts aufgeschlagen, innen Dorn an Dorn
    const M = rot(-52, 0, 0),
      c: V3 = [23, 50, 8];
    p.slab(c, [18, 50, 2], IRON, (t, w, up) => {
      const e = umriss(t.y + 50) - 1 - Math.abs(t.x);
      if (t.nz > 0.5) {
        t.l = rund(t.x, 20) - 0.16 + (e < 2 ? 0.26 : e < 3.4 ? -0.2 : 0);
        if (cloud(t.x / 1.7, t.y / 20, 0, 230) > 0.66) t.ramp = NASS;
        for (const y of [-38, -10, 16]) if (Math.abs(t.y - y) < 2.4) t.l += t.y > y + 1 ? 0.2 : t.y < y - 1.4 ? -0.24 : 0.04;
      }
      return fe(t, w, up);
    }, { group: 2, m: M, clip: (x, y) => Math.abs(x) < umriss(y + 50) - 1 });
    for (let j = 0; j < 7; j++) for (const u of j & 1 ? [-9, 7] : [-1, 12]) dorn(add(c, turn(M, [u, -36 + j * 11.4, 1.6])), add(c, turn(M, [u - 2, -37.6 + j * 11.4, 14])), 100 + j * 30 + u, 2.3);
    p.orb([X, 0.4, 10], [15, 1, 6], NASS, (t) => void (t.l = 0.3 + (cloud(t.x / 4, t.z / 3, 0, 225) > 0.6 ? 0.4 : 0)), { group: 6 });
  } else {
    korpus(0, 10, 1, (t, w, up) => {
      const x = Math.abs(t.x),
        y = w[1];
      if (t.nz > 0.5) {
        t.l = rund(t.x, umriss(y));
        if (x < 0.7 && y < 64) return VOID;
        // der Mantel: Falten, die von den Schultern zu den Füßen auseinanderlaufen
        if (y < 66) {
          const f = zig((t.x / umriss(y)) * 5.4 + 0.5);
          t.l += f > 0.6 ? 0.14 : f < -0.62 ? -0.26 : 0;
        }
        // aus der Fuge ist es gelaufen
        if (x < 1.6 + cloud(1, y / 7, 0, 223) * 4 * (1 - y / 80) && y < 58) t.ramp = NASS;
      }
      return fe(t, w, up);
    });
    // Bänder mit Nieten, in der Mitte ein Riegel
    for (const [y, w] of [[10, 19.6], [38, 16.8]] as const) {
      p.slab([X, y, 10], [w, 2.6, 1.2], IRON, (t, q, up) => ((t.nz > 0.5 ? (t.l = rund(t.x, w) + (t.y > 1.4 ? 0.2 : t.y < -1.4 ? -0.2 : 0.04)) : 0), fe(t, q, up)), { group: 20 + y });
      for (let i = 0; i < 6; i++) p.orb([X + (i - 2.5) * (w / 3), y, 11.4], [1.1, 1.1, 0.8], IRON, (t) => void (t.l = t.l * 0.5 + 0.5), { group: 21 + y });
      p.slab([X, y, 12], [4, 3.8, 1.4], IRON, (t, q, up) => ((t.nz > 0.5 ? (t.l = t.y > 2.6 || t.x < -3 ? 0.86 : t.y < -2.8 || t.x > 3 ? 0.24 : 0.5) : 0), Math.hypot(t.x, t.y) < 1.2 ? VOID : fe(t, q, up)), { group: 22 + y });
    }
    // Dornen, die von außen durchgeschlagen sind: man sieht die Köpfe, darunter läuft es
    for (const [x, y] of [[-9, 52], [9, 50], [-10, 26], [10, 24]] as const) {
      p.path([[x, y, 10.6], [x + 0.3, y - 7, 10.6]], [1, 0.5], NASS, (t) => void (t.l += 0.2), { group: 40 + y, step: 2 });
      p.orb([x, y, 11], [2.3, 2.3, 1.6], IRON, fe, { group: 41 + y });
    }
    // ---- die Jungfrau: ein Schleier aus Eisen um ein eingefallenes Gesicht
    p.orb([X, 80, 4], [15, 17, 10], IRON, (t, w, up) => {
      const f = zig(Math.atan2(t.x, t.y + 6) * 3.4);
      t.l += f > 0.5 ? 0.12 : f < -0.6 ? -0.22 : 0;
      return fe(t, w, up);
    }, { group: 3, clip: (x, y) => y > -14 + Math.abs(x) * 0.3 });
    p.orb([X, 79, 9], [10, 13.4, 7], DARK, black, { group: 4 });
    p.orb([X, 79, 10], [8, 11.8, 7.6], IRON, (t, w, up) => {
      const x = Math.abs(t.x);
      t.l += 0.06;
      // leere, nach außen abfallende Augen unter einer Braue, darunter die Bahn der Tränen
      const lid = Math.hypot((x - 3.6) / 2.3, (t.y - 1.4 + (x - 3.6) * 0.3) / 1.7);
      if (lid < 1) return VOID;
      if (Math.abs(t.y - 4.2 + (x - 3.6) * 0.3) < 0.9 && x > 0.8 && x < 6.4) t.l += 0.24;
      if (Math.abs(x - 3.6) < 1 && t.y < 0.6 && t.y > -8 - 3 * Math.sign(t.x)) return NASS[2];
      // hohle Wangen, der Mund steht offen
      if (Math.abs(x - 5 - t.y * 0.24) < 1.2 && t.y < -2 && t.y > -8) t.l -= 0.2;
      if (Math.hypot(t.x / 2.3, (t.y + 6.6) / 2.4) < 1) return VOID;
      if (Math.hypot(t.x / 3.3, (t.y + 6.6) / 3.4) < 1) t.l += t.y < -7 ? 0.2 : -0.12;
      return fe(t, w, up);
    }, { group: 5, clip: (x, y) => Math.abs(x) < 8 + Math.min(0, y + 2) * 0.34 });
    p.path([[X, 80, 17.4], [X, 76.6, 18.6]], [0.8, 1.3], IRON, (t) => void (t.l += 0.06), { group: 5, step: 3 });
    p.orb([X, 0.6, 14], [16, 1.4, 7], NASS, (t) => void (t.l = 0.3 + (cloud(t.x / 4, t.z / 3, 0, 225) > 0.6 ? 0.4 : 0)), { group: 6 });
  }
  schutt(p, 22, 6, STEIN, 4);
  return plate(p, offen ? 76 : 52, 112, { tilt: 5, ax: offen ? 36 : 26, ay: 108 });
}

/** Dornenstuhl: er sitzt noch darin, in Riemen geschnallt, den Kopf in einer eisernen Haube, deren Schrauben sich in die Schläfen drehen */
function stuhl(): Pix {
  const p = new Bildwerk();
  const fe = iron(231, RUST, 0.4);
  for (const s of pair) {
    balken(p, [s * 20, 0, 14], [s * 20, 40, 14], 2.8, 232 + s);
    balken(p, [s * 20, 0, -10], [s * 20, 92, -13], 2.8, 235 + s);
    balken(p, [s * 20, 40, -10], [s * 20, 40, 18], 2.6, 238 + s);
    p.orb([s * 20, 94, -13], [3.4, 3.4, 3.4], HOLZ, bark(244, 3), { group: 235 + s });
  }
  /** Bretter, die im Schatten liegen, darin eingetrocknet, was herablief */
  const brett = (seed: number, l: number): Skin => (t, w, up) => {
    t.l -= l;
    if (Math.abs(((t.x + 40.4) % 8) - 4) > 3.5) return VOID;
    if (cloud(w[0] / 2, w[1] / 16, 0, seed) > 0.6) t.ramp = NASS;
    return bark(seed, 5)(t, w, up);
  };
  p.slab([0, 25, 2], [18.4, 2, 13], HOLZ, brett(241, 0.06), { group: 10 });
  p.slab([0, 58, -13], [18.4, 30, 1.6], HOLZ, brett(242, 0.24), { group: 11 });
  p.slab([0, 86, -12], [18.4, 3.4, 2.4], HOLZ, bark(245, 4), { group: 14 });
  // Dornen: neben ihm sieht man sie, unter ihm stecken sie
  for (let j = 0; j < 5; j++) for (const x of [-15, 15]) p.bar([x, 36 + j * 10, -11], [x * 0.92, 36.6 + j * 10, 0], 1.9, 0.3, IRON, (t, w, up) => ((t.l += 0.1), t.t > 0.6 ? (t.ramp = NASS) : 0, fe(t, w, up)), { group: 12 });
  for (const x of [-15, -10, 10, 15]) p.bar([x, 27, 13], [x, 34, 14], 1.7, 0.3, IRON, (t, w, up) => ((t.l += 0.1), fe(t, w, up)), { group: 13 });
  const k = 1.12,
    G = new Gebein(p, ALTBEIN, k, 243, { much: 0.5, dirt: 0.7 });
  G.ganz({ hip: [0, 27, -4], hr: [0, -6, 0], cr: [0, 8, 3], nr: [-4, -6, 7], fl: [8.4, 4, 16], fr: [-8.4, 4, 16], kl: [0.5, 0.6, 1], kr: [-0.5, 0.6, 1], hl: [17.4, 38.4, 15], hd: [-17.4, 38.4, 15], el: [1, 0, -0.4], er: [-1, 0, -0.4] }, { head: 1.34, jaw: 1, curl: 0.95, gone: [1, 13], gaps: [4] });
  // Riemen mit Schnallen: Handgelenke, Fußknöchel, quer über die Brust
  const riemen = (pts: V3[], g: number): void => {
    p.path(pts, [1.9, 1.9], LEDER, (t) => void (t.l += 0.06 + (Math.abs(t.nx) > 0.6 ? -0.2 : 0)), { group: g, step: 3 });
    p.slab(add(pts[pts.length >> 1], [2.4, 0, 1.6]), [1.8, 1.9, 0.7], IRON, (t) => (Math.abs(t.x) < 0.8 && Math.abs(t.y) < 0.9 ? VOID : void (t.l += 0.2)), { group: g + 1 });
  };
  for (const s of pair) {
    riemen([[s * 15, 41, 15], [s * 20, 44.6, 18], [s * 25, 41, 15]], 40 + s * 3);
    riemen([[s * 4.6, 6, 18], [s * 9, 6.6, 22.6], [s * 13, 6, 18]], 50 + s * 3);
  }
  riemen([[-19, 50, -8], [-9, 45, 8], [0, 43.4, 9.6], [9, 45, 8], [19, 50, -8]], 60);
  // ---- die Haube: Reif und zwei Bügel, Schrauben mit Flügeln, am Pfosten gehalten
  const y = 70.6,
    z = 3;
  const reif = (h: number, r: number, g: number): void => void p.path(Array.from({ length: 17 }, (_, i): V3 => [Math.sin((i / 16) * TAU) * r, h, Math.cos((i / 16) * TAU) * r + z]), [1.5, 1.5], IRON, (t, w, up) => ((t.l += 0.1), fe(t, w, up)), { group: g, step: 1 });
  reif(y, 8.4, 70);
  p.path([[-8.4, y, z], [-6, y + 7, z], [0, y + 9.6, z], [6, y + 7, z], [8.4, y, z]], [1.4, 1.4], IRON, fe, { group: 71, step: 3 });
  p.path([[0, y, z + 8.4], [0, y + 7, z + 6], [0, y + 9.6, z]], [1.4, 1.4], IRON, (t, w, up) => ((t.l += 0.14), fe(t, w, up)), { group: 72, step: 3 });
  for (const e of pair) {
    p.bar([e * 7, y - 2, z], [e * 16, y - 2, z], 1.1, 1.1, IRON, (t) => void (t.l += zig(t.y * 0.9) * 0.24), { group: 73 + e });
    p.bar([e * 16.4, y - 5, z], [e * 16.4, y + 1, z], 1.5, 1.5, IRON, fe, { group: 76 + e });
    p.path([[e * 7.4, y - 3, z + 3], [e * 7, y - 9, z + 4], [e * 5.4, y - 14, z + 5]], [0.8, 0.5], NASS, (t) => void (t.l += 0.24), { group: 79 + e, step: 3 });
  }
  p.orb([0, 0.3, 14], [15, 1, 7], NASS, (t) => void (t.l = 0.3 + (cloud(t.x / 4, t.z / 3, 0, 246) > 0.6 ? 0.4 : 0)), { group: 90 });
  schutt(p, 24, 6, STEIN, 6);
  return plate(p, 60, 112, { tilt: 9, ay: 103 });
}

// ---------------------------------------------------------------- Pyramide

/** Schädelgerüst: vier Stangen, auf jeder aufgefädelt, was die Pyramide gekostet hat */
function geruest(kind: number): Pix {
  const p = new Bildwerk();
  const n = kind ? 5 : 7,
    w = kind ? 34 : 50;
  for (const x of kind ? [-w, w] : [-w, 0, w]) {
    balken(p, [x, 0, -2], [x, 108, -3], 3.6, 251 + x);
    p.path([[x, 107, -3], [x + (x < 0 ? -2 : 2), 120, -3]], [3, 0.4], HOLZ, undefined, { group: 260 });
  }
  const G = new Gebein(p, ALTBEIN, 1, 252, { much: 0.7, dirt: 0.8 });
  const rng = mulberry32(253 + kind);
  for (let j = 0; j < 4; j++) {
    const y = 24 + j * 25;
    p.bar([-w - 6, y, 0], [w + 6, y + (j & 1 ? 1.4 : -1), 0], 1.8, 1.8, HOLZ, bark(254 + j, 2), { group: 270 + j });
    for (let i = 0; i < n; i++) {
      const r = rng(),
        x = ((i + 0.5) / n - 0.5) * w * 2;
      if (r < 0.12) continue;
      G.schaedel(rot((rng() - 0.5) * 40, 4 + rng() * 14, (rng() - 0.5) * 16), [x, y - 9.6, 3], 1.62, { jaw: r < 0.3 ? 0.3 + rng() * 0.6 : undefined, lose: r >= 0.3, gaps: [Math.floor(rng() * 8), Math.floor(rng() * 8)], hole: rng() < 0.25 ? [1.4, 9.2, 2, 1.4] : undefined });
    }
  }
  // Haare und Stricke hängen herab, unten liegen, die herunterfielen
  for (let i = 0; i < 6; i++) strick(p, [-w + 6 + i * (w * 2 - 12) / 5, 99, 3], [-w + 5 + i * (w * 2 - 12) / 5, 82 - rng() * 14, 3], 0.7, 280 + i);
  for (const [x, a] of [[-w * 0.6, 40], [w * 0.3, -60], [w * 0.86, 20]] as const) G.schaedel(rot(a, 6, a * 0.7), [x, 1, 13], 1.55, { lose: true, gaps: [3] });
  schutt(p, w + 2, kind ? 7 : 10, STEIN, 4);
  return plate(p, kind ? 88 : 122, 126, { tilt: 6, ay: 120 });
}

/** Reste der Opfer, wie sie liegen blieben: 0 = ein Rumpf mit einem Arm, 1 = zu dritt übereinander */
function opferrest(kind: number): Pix {
  const p = new Bildwerk();
  const G = new Gebein(p, ALTBEIN, 1, 291 + kind, { much: 0.7, dirt: 0.9 });
  if (kind === 0) {
    G.ganz({ hip: [-15, 5, 2], hr: [0, -58, -84], cr: [0, 4, 0], nr: [0, -30, 24], fl: [-38, 3, 9], fr: [-34, 3, -6], hl: [34, 4, 14], hd: [9, 3, 21], el: [0, 0, 1], er: [-0.4, 0.6, 1], kl: [0, 1, 0.4], kr: [0, 1, 0] }, { head: 1.4, jaw: 0.9, gone: [1, 2, 13], curl: 0.5, without: ['beinL'], gaps: [1] });
    lumpen(p, [-22, 12, 8], [-4, 13, 9], 11, FETZEN, 292, { flare: 1.4, belly: 4 });
    p.orb([-6, 0.4, 14], [26, 0.9, 8], NASS, (t) => void (t.l = 0.35), { group: 1 });
  } else {
    G.korb(rot(20, -40, 60), [-16, 9, 0], [2, 11]);
    G.korb(rot(-30, -20, -70), [18, 10, -2], [1, 3, 12]);
    G.becken(rot(10, -50, 20), [0, 6, 6]);
    for (const [a, b] of [[[-34, 3, 8], [-14, 5, 12]], [[30, 3, 9], [8, 2, 14]], [[-6, 14, 0], [14, 20, -2]], [[24, 4, 3], [38, 10, 0]]] as [V3, V3][]) G.shaft(a, b, 1.1);
    G.schaedel(rot(-24, 4, 18), [-3, 10, 8], 1.5, { lose: true, gaps: [2, 3] });
    G.schaedel(rot(36, 10, -30), [27, 1, 13], 1.5, { jaw: 0.4, gaps: [5] });
    G.schaedel(rot(-50, 0, 40), [-30, 1, 14], 1.45, { lose: true, hole: [1, 9, 2, 1.8] });
    lumpen(p, [6, 17, 8], [24, 15, 8], 13, FETZEN, 293, { flare: 1.3, belly: 3 });
  }
  schutt(p, 36, 8, STEIN, 6);
  return plate(p, 88, 42, { tilt: 20, ay: 34 });
}

// ---------------------------------------------------------------- Knochenfeld und Süden

/** Toter Baum: verkohlt, ohne ein Blatt; im zweiten hängen Schlingen und eine Hand am Ast */
function totenbaum(kind: number): Pix {
  const W = 150,
    H = 200;
  const p = new Bildwerk();
  const spitzen = geaest(p, { seed: kind ? 91 : 58, R: KOHLE, wide: 72, high: 194, trunk: kind ? 58 : 48, r: 9.4, lean: kind ? 0.16 : -0.14, gnarl: 1.15, fork: 3, depth: 4, root: 1.1, hole: { y: kind ? 34 : 44, r: 4.6, dark: VOID } });
  if (kind) for (const [wo, L] of [[-44, 30], [38, 42]] as const) {
    // an dem Ast, der dort am tiefsten hängt: der Strick ist zweimal herumgeschlungen
    const nah = spitzen.filter((q) => Math.abs(q[0] - wo) < 20).sort((a, b) => a[1] - b[1])[0];
    const [x, y, z] = nah;
    for (const d of [-1.4, 1]) p.orb([x + d, y, z], [1.3, 3, 3], HANF, (t) => void (t.l += 0.1), { group: 5200 + wo + Math.round(d) });
    strick(p, [x, y - 1, z + 2], [x + 1, y - L, z + 2], 1.1, 5000 + wo);
    p.bar([x + 1, y - L + 5, z + 2], [x + 1, y - L - 1, z + 2], 1.9, 1.9, HANF, (t) => void (t.l += zig(t.y * 1.2) * 0.3), { group: 5150 + wo });
    p.path([[x + 1, y - L, z + 2], [x - 4.6, y - L - 9, z + 2], [x + 0.4, y - L - 17, z + 3], [x + 6, y - L - 9, z + 2], [x + 1.4, y - L, z + 2]], [1.1, 1.1], HANF, (t, w) => void (t.l += zig((w[1] + w[0]) * 0.8) * 0.2 + 0.1), { group: 5100 + wo, step: 4 });
  }
  return plate(p, W, H, { ay: H - 3 });
}

/** Knochen des Titanen: Maserung, Poren, Risse, zum Boden hin Ruß */
const riesig = (seed: number, high: number): Skin => (t, w) => {
  const n = cloud(w[0] / 11, w[1] / 11, w[2] / 11, seed);
  t.l += n > 0.64 ? 0.06 : n < 0.34 ? -0.1 : 0;
  if (cloud(w[0] / 3, w[1] / 8, w[2] / 3, seed + 1) > 0.76) t.l -= 0.1;
  const c = crack(w, seed + 2, 20, 1.4);
  if (c > 0) return ALTBEIN[c > 1 ? 0 : 1];
  if (c < 0) t.l += 0.1;
  if (w[1] < high * (0.7 + 0.6 * cloud(w[0] / 6, 0, 0, seed))) t.l -= 0.16;
};

/**
 * Aufgeworfene Asche, in der etwas steckt; mitte und fuss = wo im Bild ihr vorderer Rand liegt, w = halb so breit, high = so hoch reicht sie an
 * dem, was darin steckt. Sie wird über das fertige Bild gemalt: Schollen und Krümel, jede mit einer Lichtkante, oben ist sie zerrissen, nach den
 * Seiten läuft sie flach in den Boden aus – ein Rand ringsum machte daraus einen Teigwulst.
 */
function aufwurf(p: Pix, mitte: number, fuss: number, w: number, high: number, seed: number): void {
  /** Kamm: ein paar Buckel, zerrissen von Schollen, zu den Enden hin nichts mehr */
  const kamm = (x: number): number => {
    const u = x / w;
    return high * Math.max(0, 1 - Math.abs(u) ** 1.5) * (0.5 + 0.8 * cloud(x / 9 + 50, 1, 0, seed)) + 2.4 * (cloud(x / 2.2 + 50, 2, 0, seed) - 0.5) * (1 - u * u);
  };
  const rand = (x: number): number => 5 * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) * (0.5 + cloud(x / 6 + 50, 3, 0, seed)) + 1.4 * (cloud(x / 1.8 + 50, 4, 0, seed) - 0.5);
  /** Schollen: flache Zellen, zum Betrachter hin größer. Welche es ist, wo in ihr der Punkt liegt (nach links oben > 0) und wie weit es bis zur Fuge ist */
  const scholle = (x: number, y: number): { id: number; hell: number; fuge: number } => {
    const G = 4.6,
      F = 3;
    const X = x / G + 0.5 * cloud(x / 4 + 30, y / 3 + 30, 0, seed + 9),
      Y = y / F;
    let a = 9,
      b = 9,
      id = 0,
      hell = 0;
    for (let j = Math.floor(Y) - 1; j <= Math.floor(Y) + 1; j++) for (let i = Math.floor(X) - 1; i <= Math.floor(X) + 1; i++) {
      const dx = X - i - cell(i, j, 1, seed),
        dy = Y - j - cell(i, j, 2, seed);
      const d = Math.hypot(dx, dy);
      if (d < a) {
        b = a;
        a = d;
        id = cell(i, j, 3, seed);
        hell = -dx * 0.7 - dy;
      } else if (d < b) b = d;
    }
    return { id, hell, fuge: b - a };
  };
  const vorher = new Pix(p.w, p.h);
  vorher.blit(p, 0, 0);
  for (let x = Math.max(0, Math.floor(mitte - w)); x < Math.min(p.w, mitte + w); x++) {
    const X = x + 0.5 - mitte;
    const oben = fuss - kamm(X),
      unten = Math.min(p.h - 1, fuss + rand(X));
    const hang = kamm(X + 2) - kamm(X - 2);
    // was tiefer steckt, sieht man nicht
    for (let y = Math.max(0, Math.ceil(oben)); y < p.h; y++) p.erase(x, y);
    for (let y = Math.max(0, Math.floor(oben) - 3); y < Math.min(p.h, unten + 1.5); y++) {
      if (y < oben) {
        // was darin steckt, steht im Schatten; Krümel liegen noch darauf
        if (!vorher.has(x, y)) continue;
        if (cell(x, y, 4, seed) > 0.86) p.set(x, y, ASCHE[3]);
        else if (y > oben - 2.4) {
          const i = (y * p.w + x) * 4,
            k = y > oben - 1.2 ? 0.45 : 0.72;
          p.set(x, y, (Math.round(p.d[i] * k) << 16) | (Math.round(p.d[i + 1] * k) << 8) | Math.round(p.d[i + 2] * k));
        }
        continue;
      }
      const v = (y - oben) / Math.max(1, unten - oben);
      const s = scholle(X, y);
      // am Rand liegen die Schollen einzeln, dazwischen sieht man den Boden
      const lose = Math.max(Math.abs(X) / w - 0.72, (v - 0.8) * 0.9) * 3.4;
      if (y > unten || (lose > 0 && s.id < lose) || (lose > 0.1 && s.fuge < 0.16)) continue;
      let l = 0.44 + (s.id - 0.5) * 0.24 + s.hell * 0.42 - clamp(hang * 0.07, -0.16, 0.2) - v * 0.12;
      if (s.fuge < 0.13) l -= 0.3;
      // feiner Staub hat sich in Lagen darübergelegt
      const n = cloud(X / 8 + 20, y / 1.7 + X * 0.05 + 20, 0, seed + 3);
      if (n > 0.66) l += 0.1;
      else if (n < 0.3) l -= 0.1;
      if (y - oben < 1.1) l += 0.16;
      p.set(x, y, ASCHE[clamp(Math.round(l * 4.6), 0, 4)]);
    }
  }
  // Splitter vom Knochen und Steine, die mit hochkamen
  for (let k = 0; k < Math.round(w / 6); k++) {
    const X = (cell(k, 1, 5, seed) - 0.5) * 1.6 * w,
      y = Math.round(fuss - kamm(X) * (0.75 * cell(k, 2, 5, seed)) + 1),
      x = Math.round(mitte + X);
    if (k % 3 === 0) {
      const L = 2 + Math.floor(cell(k, 3, 5, seed) * 3),
        d = cell(k, 4, 5, seed) > 0.5 ? 1 : -1;
      for (let i = 0; i < L; i++) {
        p.set(x + i * d, y - Math.floor(i * 0.6), ALTBEIN[i === L - 1 ? 5 : 4]);
        p.set(x + i * d, y - Math.floor(i * 0.6) + 1, ALTBEIN[1]);
      }
    } else {
      p.rect(x, y, 3, 2, STEIN[2]);
      p.set(x, y, STEIN[4]);
      p.set(x + 1, y, STEIN[3]);
      p.rect(x, y + 2, 3, 1, ASCHE[0]);
    }
  }
}

/** Wirbel des Titanen, tief in der Asche: 0 aufrecht, 1 umgestürzt. Vorn der Körper mit der ausgehöhlten Endplatte, dahinter der Bogen um das Loch fürs Mark, daran Dornen wie Klingen – einer ist abgebrochen */
function titanwirbel(kind: number): Pix {
  const p = new Bildwerk();
  const S = riesig(301 + kind, 14);
  const M = kind ? rot(-34, 10, 74) : rot(36, 6, -7),
    c: V3 = kind ? [14, 16, 2] : [8, 14, 4];
  const q = (x: number, y: number, z: number): V3 => add(c, turn(M, [x, y, z]));
  // ---- der Körper: die Taille eingezogen, der Rand der Endplatte ausgebrochen; innen ist er hohl und schwammig
  const koerper = (t: Spot, w: V3, up: number, tief: number): Col | void => {
    if (Math.abs(t.nz) > 0.6) {
      const a = Math.atan2(t.y, t.x);
      const d = Math.hypot(t.x / 21, t.y / 21) + 0.1 * (cloud(Math.cos(a) * 2.6 + 5, Math.sin(a) * 2.6 + 5, 0, 303) - 0.5);
      if (d > 0.83) t.l = 0.66 + 0.2 * clamp((w[1] - c[1]) / 12, -1, 1);
      else {
        // zur Mitte hin tiefer: oben liegt der Schatten des Rands, unten fängt der Grund Licht
        t.l = 0.5 - ((w[1] - c[1]) / 21) * 0.26 + 0.1 * zig(d * 7) - (d > 0.74 && w[1] > c[1] ? 0.22 : 0);
        const n = cloud(t.x / 2.1, t.y / 2.1, 0, 304);
        if (n > 0.7) return ALTBEIN[0];
        if (n > 0.62) return ALTBEIN[1];
      }
    } else {
      t.l -= 0.2 * (1 - Math.abs(tief) / 12);
      // Adern haben Löcher in die Taille gebohrt
      if (Math.abs(tief) < 6 && cloud(w[0] / 2.6, w[1] / 2.6, w[2] / 2.6, 305) > 0.79) return ALTBEIN[0];
    }
    return S(t, w, up);
  };
  const A = q(0, 0, -11),
    L = along(A, q(0, 0, 11), [0, 1, 0]);
  p.lathe(L, A, [0, 0, 0], [0, 2, 5, 8, 11, 14, 17, 20, 22].map((y) => [y, 15.8 + 4.8 * (Math.abs(y - 11) / 11) ** 1.6]), ALTBEIN, { group: 1, tex: (t) => koerper(t, add(A, turn(L, [t.x, t.y, t.z])), L[0][1] * t.nx + L[1][1] * t.ny + L[2][1] * t.nz, t.y - 11) });
  for (const z of [-10.6, 10.6]) p.tube(M, c, [0, 0, z], 20.8, 1.7, ALTBEIN, { group: 1, tex: (t) => koerper(t, q(t.x, t.y, z), M[1][0] * t.nx + M[1][1] * t.ny + M[1][2] * t.nz, z) });
  // ---- das Loch fürs Mark und der Bogen darum
  p.orb(q(0, 23, -8), [8.4, 8, 7], DARK, black, { group: 3, m: M });
  /** ein Dorn: flach wie eine Klinge, mit einem Grat; dick = quer, hoch = die Klinge; bis = so weit reicht er, dann ist er abgebrochen */
  const dorn = (pts: V3[], dick: number, hoch: number, g: number, bis = 1): void => {
    const line = pts.map((v) => q(...v));
    const n = 13;
    const at = (t: number): V3 => {
      const u = 1 - t;
      return [0, 1, 2].map((k) => u * u * line[0][k] + 2 * u * t * line[1][k] + t * t * line[2][k]) as V3;
    };
    const breit = (t: number): number => (1 - t) ** 0.8 + 0.1;
    for (let i = 0; i < n * bis; i++) {
      const a = at(i / n),
        b = at((i + 1) / n);
      p.bar(a, b, hoch * breit(i / n), hoch * breit((i + 1) / n), ALTBEIN, (t, w, up) => {
        // Grat, Hohlkehle daneben, Kerben quer
        const e = t.x / (hoch * breit(i / n));
        t.l += Math.abs(e - 0.1) < 0.14 ? 0.16 : e > 0.24 && e < 0.62 ? -0.16 : 0;
        if (cloud(i * 0.9 + t.y * 0.1, 2, 0, 307 + g) > 0.72) t.l -= 0.12;
        return S(t, w, up);
      }, { group: g, clip: (_x, _y, z) => Math.abs(z) < dick * breit(i / n) + 0.8 });
    }
    if (bis < 1) {
      // Splitter stehen aus dem Bruch
      const e = at(bis),
        v = sub(at(bis + 0.06), at(bis - 0.02)),
        l = len(v);
      for (let i = 0; i < 6; i++) {
        const o: V3 = [(cell(i, 1, 0, 308) - 0.5) * hoch * 1.1, (cell(i, 2, 0, 308) - 0.5) * hoch * 1.1, (cell(i, 3, 0, 308) - 0.5) * dick];
        const a = add(e, o);
        p.bar(a, add(a, mul(v, (2.5 + 5 * cell(i, 4, 0, 308)) / l)), 1.7, 0.3, ALTBEIN, (t) => void (t.l = i % 2 ? 0.34 : 0.62), { group: g + 40 });
      }
    }
  };
  for (const s of pair) {
    p.path([q(s * 13, 13, -8), q(s * 14, 21, -10), q(s * 10, 30, -13), q(0, 34, -15)], (t) => 5.6 - 1.2 * Math.sin(Math.PI * t), ALTBEIN, S, { group: 4, step: 4 });
    // Gelenkhöcker: stumpf, innen glatt geschliffen
    p.orb(q(s * 11, 34, -5), [4.8, 7.4, 4.4], ALTBEIN, (t, w, up) => (t.nz > 0.5 ? void (t.l = 0.5 - t.y * 0.05) : S(t, w, up)), { group: 4, m: M });
  }
  dorn([[12, 25, -10], [27, 25, -14], [45, 37, -22]], 3.4, 6.6, 9, kind ? 1 : 1);
  dorn([[-12, 25, -10], [-27, 25, -14], [-45, 37, -22]], 3.4, 6.6, 10, kind ? 1 : 0.5);
  dorn([[0, 32, -14], [0, 46, -24], [0, 62, -47]], 3.8, 9.4, 11, kind ? 0.54 : 1);
  const o = plate(p, 120, 100, { tilt: 7, ay: 92 });
  aufwurf(o, 60, 94, 56, 12, 307 + kind);
  return o;
}

/** Die Hand des Titanen im Feld: die Finger haben sich in die Asche gegraben */
function titanhand(): Pix {
  const p = new Bildwerk();
  const S = riesig(311, 9);
  const g = (n: number): { group: number; step: number } => ({ group: n, step: 5 });
  // Handrücken: Mittelhandknochen laufen vom Gelenk rechts hinten zu den Knöcheln
  const wurzel: V3 = [52, 26, -14];
  for (let i = 0; i < 4; i++) {
    const kn: V3 = [-6 - i * 3 + Math.abs(i - 1.5) * 4, 46 - Math.abs(i - 1.2) * 5, -16 + i * 12];
    p.path([add(wurzel, [0, 0, i * 5]), mix(wurzel, kn, 0.5).map((v, j) => v + (j === 1 ? 5 : 0)) as V3, kn], (t) => 6 - 1.8 * Math.sin(Math.PI * t), ALTBEIN, S, g(20 + i));
    p.orb(kn, [7.4, 7.4, 7], ALTBEIN, S, { group: 30 + i });
    const m1: V3 = [kn[0] - 24, kn[1] - 8, kn[2] + 3],
      m2: V3 = [kn[0] - 36, kn[1] - 27, kn[2] + 6],
      e: V3 = [kn[0] - 40, -3, kn[2] + 8];
    p.path([kn, mix(kn, m1, 0.5).map((v, j) => v + (j === 1 ? 3 : 0)) as V3, m1], (t) => 5.6 - 1.4 * Math.sin(Math.PI * t), ALTBEIN, S, g(40 + i));
    p.orb(m1, [6, 6, 6], ALTBEIN, S, { group: 50 + i });
    p.path([m1, m2], [4.6, 4], ALTBEIN, S, g(60 + i));
    p.orb(m2, [4.8, 4.8, 4.8], ALTBEIN, S, { group: 70 + i });
    p.path([m2, e], [3.8, 1.2], ALTBEIN, S, g(80 + i));
  }
  // Daumen, Handwurzel, Speiche und Elle versinken rechts
  p.path([[46, 22, 8], [30, 24, 30], [14, 16, 40]], [6.4, 5], ALTBEIN, S, g(90));
  p.path([[14, 16, 40], [2, 2, 44]], [5, 1.6], ALTBEIN, S, g(91));
  for (const [x, y, z] of [[56, 24, -10], [60, 22, 2], [54, 18, 8], [64, 26, -6]] as const) p.orb([x, y, z], [8, 7.4, 7.4], ALTBEIN, S, { group: 100 + x });
  p.path([[62, 24, -8], [84, 14, -10], [100, -4, -12]], [7.4, 9], ALTBEIN, S, g(110));
  p.path([[62, 20, 4], [82, 8, 6], [96, -6, 6]], [6, 7], ALTBEIN, S, g(111));
  // wo die Finger eingeschlagen sind, hat es die Asche aufgeworfen; rechts liegt sie über dem Arm
  const o = plate(p, 194, 76, { tilt: 11, ax: 72, ay: 64 });
  aufwurf(o, 158, 69, 35, 17, 317);
  aufwurf(o, 30, 69, 29, 7, 315);
  aufwurf(o, 76, 72, 23, 6, 316);
  return o;
}

/** Leichen am Weg: 0 = verbrannt, mit angezogenen Armen; 1 = sitzt, ein Speer hält ihn; 2 = kroch noch ein Stück */
function leiche(kind: number): Pix {
  const p = new Bildwerk();
  if (kind === 0) {
    // auf dem Rücken, Knie und Fäuste angezogen, wie es das Feuer macht; das Fleisch ist Kohle, in den Rissen glimmt es noch
    const ruß: Skin = (t, w, up) => {
      t.l = t.l * 0.9 + (cloud(w[0] / 1.6, w[1] / 1.6, w[2] / 1.6, 325) - 0.5) * 0.5 + Math.max(0, up) * 0.12;
      const c = Math.abs(cloud(w[0] / 3.4, w[1] / 3.4, w[2] / 3.4, 322) - 0.5);
      if (c < 0.035 && cloud(w[0] / 11, w[1] / 11, w[2] / 11, 323) > 0.42) return c < 0.014 ? NAHT[1] : NAHT[0];
      if (c < 0.07) t.l -= 0.3;
    };
    const G = new Gebein(p, ramp('#0a0808', '#1c1816', '#38302c', '#5a4f48', '#857a70', '#b4a99c'), 1.12, 321, { much: 0.8, dirt: 0.5 });
    const b = G.ganz({ hip: [-6, 6, -2], hr: [0, -72, -90], cr: [0, -14, 0], nr: [0, -30, 20], fl: [-22, 3, 7], fr: [-29, 3, -6], kl: [0, 1, 0.2], kr: [0, 1, 0], hl: [17, 17, 12], hd: [23, 19, 1], el: [-1, 0.5, 0.5], er: [-1, 1, -0.4], tl: [-40, -60, 0], tr: [-40, -60, 0] }, { head: 1.45, jaw: 1.2, curl: 1.15, gaps: [2] });
    // was an den Knochen hängen blieb: Schenkel, Waden, Bauch, Oberarme
    for (const l of b.legs) {
      p.path([l.j, mix(l.j, l.k, 0.5), l.k], (t) => 4.6 - 1.4 * t, KOHLE, ruß, { group: 700 + (l.left ? 1 : 0), step: 3 });
      p.path([mix(l.k, l.a, 0.1), mix(l.k, l.a, 0.55)], (t) => 3.6 - 2 * t, KOHLE, ruß, { group: 702 + (l.left ? 1 : 0), step: 3 });
    }
    for (const a of b.arms) p.path([a.sh, mix(a.sh, a.e, 0.8)], (t) => 3.6 - 1.4 * t, KOHLE, ruß, { group: 704 + (a.left ? 1 : 0), step: 3 });
    p.path([b.hip, mix(b.hip, b.waist, 0.8)], [5.4, 4.6], KOHLE, ruß, { group: 706, step: 3 });
    p.orb([2, 0.3, 4], [42, 1, 13], KOHLE, (t, w) => void (t.l = 0.16 + (cloud(t.x / 5, t.z / 3, 0, 324) > 0.56 ? 0.24 : 0) + (cloud(w[0] / 2, w[2] / 2, 0, 326) > 0.74 ? 0.2 : 0)), { group: 1 });
    return plate(p, 96, 50, { tilt: 20, ax: 46, ay: 41 });
  }
  const G = new Gebein(p, ALTBEIN, 1, 323 + kind, { much: 0.6, dirt: 0.8 });
  if (kind === 1) {
    G.ganz({ hip: [0, 6, -4], hr: [8, -14, 4], cr: [-4, 26, -10], nr: [14, 24, -14], fl: [12, 4, 24], fr: [-14, 4, 19], kl: [0.7, 1, 0.4], kr: [-0.7, 1, 0.3], tl: [20, 0, 0], tr: [-30, 0, 0], hl: [13, 3, 9], hd: [-3, 27, 14], el: [1, 0, -0.3], er: [-1, 0, 0.2] }, { head: 1.42, jaw: 0.6, curl: 0.8, gone: [2, 13], gaps: [1, 6] });
    p.bar([-26, 72, 18], [6, 0, -12], 1.5, 1.5, HOLZ, bark(325, 1.6), { group: 500 });
    lumpen(p, [-8, 12, 5], [8, 11, 5], 10, FETZEN, 326, { flare: 1.4, belly: 4 });
    p.bar([-26, 72, 18], [-29, 79, 19], 2.2, 0.4, IRON, undefined, { group: 501 });
    schutt(p, 18, 5, ASCHE, 8);
    return plate(p, 68, 82, { tilt: 9, ax: 38, ay: 77 });
  }
  // bäuchlings: der Rumpf endet an der Wirbelsäule
  G.ganz({ hip: [-14, 5, 0], hr: [0, 66, -84], cr: [0, -8, 0], nr: [0, -46, -4], hl: [34, 3, -3], hd: [30, 3, 17], fl: [-30, 0, 0], fr: [-30, 0, 0], el: [0, 0.7, -1], er: [0, 1, 1] }, { head: 1.42, jaw: 0.9, curl: 0.9, without: ['beinL', 'beinR'], gone: [3, 14], gaps: [4] });
  G.saeule(rot(0, 60, -84), [-18, 5, 1], [-30, 2, 4], 4, 0.9);
  for (let i = 0; i < 4; i++) p.orb([-28 - i * 5, 0.3, 4 + (i & 1) * 2], [4.4, 0.8, 2.8], NASS, (t) => void (t.l = 0.4), { group: 510 });
  schutt(p, 34, 7, ASCHE, 9);
  return plate(p, 96, 38, { tilt: 17, ax: 46, ay: 31 });
}

/** Was von früheren Kämpfern übrig ist: Klingen im Boden, ein Helm mit Inhalt, ein geborstener Schild */
function waffen(kind: number): Pix {
  const p = new Bildwerk();
  const fe = iron(331 + kind, RUST, 0.44);
  const klinge = (x: number, a: number, L: number, w: number, g: number): void => {
    const M = rot(0, 0, (-a * 180) / Math.PI);
    const at = (y: number, u = 0, z = 0): V3 => add([x, 0, 0], turn(M, [u, y, z]));
    p.slab(at(L * 0.34), [w, L * 0.36, 0.8], IRON, (t, q, up) => {
      if (Math.abs(t.x) < 0.7) t.l -= 0.3;
      else if (t.x < -w + 1) t.l += 0.3;
      // Scharten
      if (Math.abs(t.x) > w - 1.4 && cloud(q[1] / 3, t.x > 0 ? 1 : 5, 0, 333 + g) > 0.72) return VOID;
      return fe(t, q, up);
    }, { group: g, m: M });
    p.bar(at(L * 0.7, -7), at(L * 0.7, 7), 1.5, 1.5, IRON, fe, { group: g + 1 });
    p.bar(at(L * 0.7), at(L * 0.94), 1.4, 1.4, LEDER, (t, q) => void (t.l += zig(q[1] * 1.1) * 0.2), { group: g + 2 });
    p.orb(at(L), [2.2, 2.2, 2], IRON, fe, { group: g + 3 });
  };
  if (kind === 0) {
    klinge(-14, -0.2, 62, 3, 10);
    klinge(12, 0.13, 52, 2.6, 20);
    const G = new Gebein(p, ALTBEIN, 1, 334, { dirt: 0.9 });
    G.schaedel(rot(18, 2, 14), [2, 0, 12], 1.45, { jaw: 0.4, gaps: [2] });
    p.orb([3.4, 13.6, 11], [8.4, 7, 8], IRON, fe, { group: 40, clip: (_x, y, z) => y > -1.4 || z < -2 });
    p.bar([4, 18, 18], [2, 8, 20], 1.2, 0.9, IRON, fe, { group: 41 });
  } else {
    klinge(14, 0.26, 58, 2.8, 10);
    // Schild: rund, gespalten, auf ihm ein verblichenes Zeichen
    const M = rot(-16, -24, 10);
    p.orb([-10, 16, 6], [19, 19, 4], HOLZ, (t, w, up) => {
      const d = Math.hypot(t.x, t.y);
      if (d > 16.4) return fe(((t.ramp = IRON), t), w, up);
      if (d < 4.4) return fe(((t.ramp = IRON), (t.l += 0.14), t), w, up);
      if (Math.abs(t.x - 4 - 2 * zig(t.y * 0.3)) < 0.9 && t.y > -4) return VOID;
      if (Math.abs(d - 10) < 1 && zig(Math.atan2(t.y, t.x) * 4) > 0) return HOLZ[4];
      if (zig(t.x * 0.42) > 0.8) t.l -= 0.2;
    }, { group: 30, m: M, clip: (x, y) => !(x > 6 && y > 9) });
    p.bar([22, 0, 6], [32, 34, 2], 1.3, 1.3, HOLZ, bark(335, 1.4), { group: 35 });
  }
  schutt(p, 24, 6, ASCHE, 9);
  return plate(p, 68, 68, { tilt: 6, ay: 63 });
}

/** Schwefel: ein Stock aus gelben Kristallen, der aus einem Spalt gewachsen ist – gedrungene Säulen mit harten Flächen, am Fuß Kruste und Bröckchen */
function schwefel(kind: number): Pix {
  const p = new Bildwerk();
  const rng = mulberry32(341 + kind);
  /** sechs Flächen, jede mit ihrer Helligkeit, an der Kante ein Lichtstrich; nach unten hin trüb und voller Dreck */
  const face = (g: number, L: number): Skin => (t, w) => {
    const a = ((Math.atan2(t.nx, t.nz) + Math.PI) / TAU) * 6 + g * 0.17,
      k = ((Math.floor(a) % 6) + 6) % 6,
      e = a - Math.floor(a);
    t.l = [0.16, 0.24, 0.6, 0.84, 0.44, 0.2][k];
    if (e < 0.09 && k > 1 && k < 5) t.l += 0.3;
    // Wachstumsstreifen quer, trübe Einschlüsse
    if (zig(t.y * 0.36 + g) > 0.86) t.l -= 0.16;
    if (cloud(w[0] / 2.6, w[1] / 4, w[2] / 2.6, 342 + g) > 0.7) t.l -= 0.2;
    const tief = 1 - w[1] / (L * 0.7);
    if (tief > cloud(w[0] / 2, w[1] / 2, 0, 343) * 0.9 + 0.1) t.l -= 0.26;
  };
  const stock: [number, number, number, number, number][] = kind
    ? [[-24, 13, 4.4, -0.62, 4], [-15, 25, 5.4, -0.26, -3], [-5, 16, 4.6, -0.42, 8], [3, 43, 7, 0.07, -4], [12, 21, 5, 0.3, 7], [19, 30, 5.6, 0.34, -3], [28, 12, 4, 0.7, 4]]
    : [[-27, 9, 3.6, -0.7, 3], [-18, 17, 4.8, -0.42, -2], [-8, 25, 6, -0.12, -4], [-3, 11, 4, -0.3, 9], [7, 20, 5.4, 0.2, 1], [16, 13, 4.4, 0.46, 6], [25, 9, 3.6, 0.76, 3]];
  stock.forEach(([x, L, r, a, z], i) => {
    const d: V3 = [Math.sin(a), Math.cos(a), (rng() - 0.3) * 0.2],
      at = (t: number): V3 => [x + d[0] * t, d[1] * t - 2, z + d[2] * t];
    p.bar(at(0), at(L), r, r * 0.94, SCHWEFEL, face(i, L), { group: 10 + i });
    // die Spitze ist stumpf und sitzt schief
    p.bar(at(L), add(at(L + r * 1.25), [(rng() - 0.5) * r, 0, 0]), r * 0.94, r * 0.16, SCHWEFEL, (t, w) => (face(i, 1)(t, [w[0], 99, w[2]], 0), void (t.l += 0.1)), { group: 10 + i });
    // kleine, die am Fuß mitwachsen
    for (const s of pair) {
      const l = 3 + rng() * 6,
        b = a + s * (0.5 + rng() * 0.5),
        o: V3 = [x + s * r * 0.9, -1, z + 5];
      p.bar(o, add(o, [Math.sin(b) * l, Math.cos(b) * l, 1]), 1.9, 1.6, SCHWEFEL, face(i + 3, 6), { group: 40 + i * 2 + (s > 0 ? 1 : 0) });
      p.bar(add(o, [Math.sin(b) * l, Math.cos(b) * l, 1]), add(o, [Math.sin(b) * (l + 2.6), Math.cos(b) * (l + 2.6), 1]), 1.6, 0.3, SCHWEFEL, (t) => void (t.l += 0.1), { group: 40 + i * 2 + (s > 0 ? 1 : 0) });
    }
  });
  // Kruste: Stein, auf dem es gelb ausgeblüht ist
  for (let i = 0; i < 12; i++) p.orb([-33 + i * 6, -0.4, 9 + 3 * cloud(i, 2, 0, 344)], [6, 2 + 2 * cloud(i * 0.8, 1, 0, 344), 4], ASCHE, (t, w) => {
    const n = cloud(w[0] / 3, w[1] / 2, w[2] / 3, 345);
    if (n > 0.52) t.ramp = SCHWEFEL.slice(0, 5);
    t.l = t.l * 0.8 + (n > 0.66 ? 0.16 : n > 0.52 ? -0.06 : 0);
  }, { group: 60 });
  return plate(p, 84, kind ? 64 : 46, { tilt: 8, ay: kind ? 58 : 40 });
}

/** Was oben aus den Knochenhaufen ragt: Schädel, Rippen, lange Knochen */
function haufenkrone(kind: number): Pix {
  const p = new Bildwerk();
  const rng = mulberry32(351 + kind);
  const G = new Gebein(p, ALTBEIN, 1.15, 352 + kind, { much: 0.6, dirt: 0.8 });
  for (let i = 0; i < 6; i++) {
    const x = -30 + i * 12 + rng() * 4,
      s = rng() < 0.5 ? -1 : 1;
    p.path([[x, 0, -6], [x + s * 4, 15 + rng() * 7, -5], [x + s * 12, 22 + rng() * 6, -3]], [1.9, 0.8], ALTBEIN, G.B, { group: 5 + i, step: 3 });
  }
  for (let i = 0; i < 13; i++) {
    const u = rng() * 2 - 1;
    const c: V3 = [u * 32, 4 + rng() * 15 * (1 - Math.abs(u)), -4 + rng() * 12];
    const a = (rng() - 0.5) * 1.6,
      l = 9 + rng() * 7;
    const d: V3 = [Math.cos(a) * l, Math.sin(a) * l * 0.7, (rng() - 0.5) * l * 0.6];
    G.shaft(sub(c, d), add(c, d), 0.95 + rng() * 0.4);
  }
  const K: [number, number, number, number][] = [[[0, 29, 9, -8], [-19, 20, 11, 22], [20, 19, 12, -20]], [[-10, 26, 9, 14], [12, 28, 8, -10], [27, 15, 12, 30]], [[4, 32, 6, 8], [-16, 24, 10, -24], [17, 21, 12, 16], [-30, 13, 13, 40]]][kind] as [number, number, number, number][];
  for (const [x, y, z, r] of K) G.schaedel(rot(r * -1.4, 6, r), sub([x, y, z], turn(rot(r * -1.4, 6, r), [0, 10, 0])), 1.7, { lose: rng() < 0.6, jaw: rng() < 0.5 ? 0.6 : undefined, gaps: [1, Math.floor(rng() * 8)], hole: rng() < 0.4 ? [2, 8.6, 2, 1.4] : undefined });
  return plate(p, 88, 50, { tilt: 8, ay: 46 });
}

const reihe = (name: string, n: number, make: (k: number) => Pix): Deko => Object.fromEntries(Array.from({ length: n }, (_, k) => [name + k, () => make(k)]));

export const hoelleOrteDeko: Deko = {
  hgalgen: galgen,
  hrad: rad,
  hkreuz: kreuz,
  hblock: richtblock,
  ...reihe('hopfer', 2, opferschale),
  hbalg: balg,
  hform: gussform,
  hrechen: werkzeugrechen,
  ...reihe('hhalb', 3, halbseele),
  hbottich: bottich,
  hbank: streckbank,
  hjungfer0: () => jungfrau(false),
  hjungfer1: () => jungfrau(true),
  hstuhl: stuhl,
  ...reihe('hgeruest', 2, geruest),
  ...reihe('hrest', 2, opferrest),
  ...reihe('htot', 2, totenbaum),
  ...reihe('hwirbel', 2, titanwirbel),
  htitanhand: titanhand,
  ...reihe('hleiche', 3, leiche),
  ...reihe('hwaffen', 2, waffen),
  ...reihe('hschwefel', 2, schwefel),
  ...reihe('hkrone', 3, haufenkrone),
};
