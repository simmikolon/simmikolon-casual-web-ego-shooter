// Die Hölle, Ort für Ort: Richtstätte auf den Terrassen, Seelenschmiede, Kerker, Schädelgerüste an der Pyramide, und was im Knochenfeld
// liegt. (Die beiden Hände des Titanen über dem Kraterrand sind keine Bilder, sondern Körper: game/formen.ts.) Farben: Knochen, Schwarz, Stahl, Schwefel; Blau trägt nur, was unter einem Dach steht (dort heißt
// kaltes Licht Schutz), und Rot kommt hier nicht dazu.
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { Gebein, lumpen } from './gebein';
import { geaest } from './gewaechs';
import { ALTBEIN, chain } from './hoelle';
import { SEELE } from './feuer';
import { add, bark, Bildwerk, cloud, crack, iron, mix, plate, rot, sub, TAU, turn, zig, type Deko, type Skin, type V3 } from './werkzeug';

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

/** Richtblock: das Beil steckt, daneben ein Korb, in dem sie gesammelt wurden */
function richtblock(): Pix {
  const p = new Bildwerk();
  const wood = bark(131, 15);
  p.tube(rot(0, 90, 0), [-14, 12, 0], [0, 0, 0], 17, 12, HOLZ, { group: 1, tex: (t) => {
    if (Math.abs(t.nz) > 0.6) {
      const d = Math.hypot(t.x, t.y);
      t.l = 0.62 + 0.14 * zig(d * 0.62) - (Math.abs(t.x + 3) < 1 ? 0.4 : 0);
      if (cloud(t.x / 5, t.y / 5, 0, 132) > 0.56) t.ramp = NASS;
      return;
    }
    const w: V3 = [t.x, 12 - t.z, t.y];
    t.nz = -t.ny;
    if (cloud(t.x / 3, 1, 0, 133) > 0.6 && w[1] > 6) t.ramp = NASS;
    return wood(t, w, 0);
  } });
  // das Beil: breites Blatt, langer Stiel
  const fe = iron(134, RUST, 0.22);
  p.bar([-12, 27, 6], [22, 47, 0], 1.7, 1.9, HOLZ, bark(135, 2), { group: 2 });
  p.slab([-13.4, 27.6, 6], [2.8, 4.4, 2.2], IRON, fe, { group: 3, m: rot(0, 0, 30) });
  p.slab([-17.4, 24, 6], [5.4, 7.6, 0.9], IRON, (t, w, up) => ((t.l += t.x < -3.4 ? 0.4 : 0), fe(t, w, up)), { group: 4, m: rot(0, 0, 30), clip: (x, y) => Math.abs(y) < 5.4 + Math.max(0, -x) * 0.5 });
  // der Korb mit den Köpfen
  p.lathe(rot(0, 0, 0), [22, 0, 5], [0, 0, 0], [[0, 9], [7, 11.4], [14, 12.6]], LEDER, { group: 5, tex: (t) => void (t.l += (zig(t.t * 9) > 0 ? 0.12 : -0.1) + (zig(Math.atan2(t.x, t.z) * 9) > 0.2 ? 0.1 : -0.12)) });
  const G = new Gebein(p, ALTBEIN, 1, 136, { much: 0.6, dirt: 0.8 });
  for (const [x, y, z, a, b] of [[16, 11, 10, -20, -12], [28, 10, 9, 26, 10], [22, 16, 3, 4, 2]] as const) G.schaedel(rot(a, 10, b), [x, y - 4, z], 1.45, { lose: true, gaps: [2], hole: a > 20 ? [0, 9.6, 2, 1.5] : undefined });
  G.schaedel(rot(-34, 0, 62), [-36, 4, 12], 1.45, { lose: true, gaps: [4] });
  schutt(p, 38, 9, ASCHE, 6);
  return plate(p, 88, 54, { tilt: 9, ay: 51 });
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

/** Gussformen: Steinplatten auf Böcken, darin Gesichter und eine Klinge; in einer steht das Metall noch heiß */
function gussform(): Pix {
  const p = new Bildwerk();
  for (const x of [-30, 30]) for (const s of pair) balken(p, [x + s * 6, 0, 3], [x, 19, 2], 2.2, 171 + x + s);
  p.slab([0, 23, 0], [42, 4, 13], STEIN, (t, w) => {
    t.l += (cloud(w[0] / 5, w[1] / 5, w[2] / 4, 172) - 0.5) * 0.3;
    if (t.nz > 0.5 && crack(w, 173, 14, 1.4) > 0) return STEIN[0];
    if (t.ny < 0.5) return;
    t.l = 0.62;
    // auf der Platte: zwei Gesichter und die Klinge als Mulden
    for (const [cx, hot] of [[-29, 1], [-8, 0]] as const) {
      const u = (t.x - cx) / 8.6,
        v = t.z / 10.6;
      const d = Math.hypot(u, v);
      if (d > 1) continue;
      const eye = Math.min(Math.hypot((u - 0.36) / 0.22, (v + 0.24) / 0.22), Math.hypot((u + 0.36) / 0.22, (v + 0.24) / 0.22)),
        mouth = Math.hypot(u / 0.3, (v - 0.46) / 0.24);
      if (hot) return eye < 1 || mouth < 1 ? STEIN[1] : emi(d > 0.86 ? '#8a5a10' : cloud(t.x / 3, t.z / 2, 0, 174) > 0.5 ? '#ffe28a' : '#f0b040');
      return eye < 1 || mouth < 1 ? STEIN[3] : STEIN[d > 0.84 ? 0 : 1];
    }
    if (t.x > 4 && t.x < 38 && Math.abs(t.z) < (t.x < 11 ? 1.6 : t.x < 13 ? 6 : 3.4 - Math.max(0, t.x - 30) * 0.4)) return STEIN[Math.abs(t.z) < 1 ? 1 : 0];
  }, { group: 1 });
  // Kelle mit langem Stiel, angelehnt
  const fe = iron(175, RUST, 0.4);
  p.bar([24, 0, 14], [42, 46, 6], 1.3, 1.3, IRON, fe, { group: 2 });
  p.orb([23, 2, 15], [5.4, 4.4, 4.4], IRON, (t, w, up) => (t.ny > 0.4 ? VOID : fe(t, w, up)), { group: 3 });
  // was nichts wurde, liegt darunter
  const G = new Gebein(p, IRON, 1, 176, { much: 0 });
  G.schaedel(rot(-20, 8, 30), [-14, 1, 12], 1.35, { lose: true });
  G.schaedel(rot(30, 4, -40), [6, 1, 12], 1.35, { lose: true, gaps: [0, 1, 2] });
  schutt(p, 38, 9, KOHLE, 7);
  return plate(p, 96, 52, { tilt: 24, ay: 48 });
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
    if (t.x < -2.4 && zig(w[1] * 0.62) > (t.x + 5) * 0.7) t.l -= 0.5;
    if (t.x < -1.6 && cloud(w[0], w[1] / 6, 0, 183) > 0.5) t.ramp = NASS;
    return fe(t, w, up);
  }, { group: 14 });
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
    for (const s of pair) if (Math.hypot((t.x - s * 2.8) / 2, (t.y - 1.6) / 1.2) < 1) return VOID;
    if (Math.abs(t.y + 5) < 1.4 && Math.abs(t.x) < 3.4) return zig(t.x * 1.2) > 0 ? VOID : IRON[4];
    return fe(t, w, up);
  }, { group: 20 });
  p.bar([43, 52, 4], [43, 58, 4], 1, 1, IRON, fe, { group: 21 });
  return plate(p, 108, 68, { ay: 67, tilt: 0 });
}

/** Halb geschmiedete Seele: unten schon Eisen, oben noch Licht, das schreit – sie hängt an zwei Ketten über der Arbeit */
function halbseele(f: number): Pix {
  const W = 56,
    H = 116;
  const back = new Bildwerk();
  const fe = iron(191, RUST, 0.24);
  for (const s of pair) chain(back, [s * 19, 84, 0], [s * 15, 122, 0], 1.8, IRON, fe);
  const licht = SEELE;
  const p = new Bildwerk();
  // der Geist: Rumpf, Arme nach oben in die Schellen gezogen, der Kopf im Nacken; die Ränder lösen sich auf
  const geist: Skin = (t, w) => {
    const n = cloud(w[0] / 5, w[1] / 7 - f * 1.9, w[2] / 5, 192);
    const q = 0.25 + t.f * 0.62 + (n - 0.5) * 0.7;
    return licht[q > 0.98 ? 4 : q > 0.74 ? 3 : q > 0.48 ? 2 : q > 0.24 ? 1 : 0];
  };
  p.orb([0, 62, 0], [10.4, 13, 6.4], licht, geist, { group: 1 });
  p.orb([0, 49, 0], [7.4, 8, 5.4], licht, geist, { group: 1 });
  for (const s of pair) p.path([[s * 9, 70, 0], [s * 17, 66, 3], [s * 19, 76, 2], [s * 19, 85, 0]], [4, 2.2], licht, geist, { group: 1, step: 4 });
  p.bar([0, 72, 0], [0, 79, 1], 3.4, 3.2, licht, geist, { group: 1 });
  const c: V3 = [f === 1 ? 1 : 0, 86, 2];
  p.orb(c, [7.4, 9.4, 7.4], licht, geist, { group: 2 });
  for (const s of pair) p.orb(add(c, [s * 3, 2.4, 6]), [1.9, 1.5, 2], DARK, () => hex('#04121e'), { group: 3 });
  p.orb(add(c, [0, -4.4, 6]), [2.2, f === 2 ? 3 : 3.8, 2], DARK, () => hex('#04121e'), { group: 3 });
  // das Eisen: Platten auf Hüfte, Schenkel, linker Brust und Schulter, genietet
  const platte = (o: V3, h: V3, g: number): void => p.orb(o, h, IRON, (t, w, up) => {
    if (zig(Math.atan2(t.nx, t.nz) * 4) > 0.72 && Math.abs(t.ny) > 0.44 && Math.abs(t.ny) < 0.66) t.l += 0.4;
    return fe(t, w, up);
  }, { group: g });
  platte([0, 41, 0], [9.4, 6.4, 7.4], 10);
  for (const s of pair) {
    p.path([[s * 5, 38, 0], [s * 6.4, 26, 2], [s * 5.6, 17, 0]], [5.4, 4.2], IRON, fe, { group: 11 + s, step: 4 });
    platte([s * 5.6, 17, 2], [4.6, 4.2, 5], 13 + s);
    p.path([[s * 5.6, 15, 0], [s * 5, 6, -1], [s * 4.6, 0, 1]], [4, 2.8], IRON, fe, { group: 15 + s, step: 4 });
  }
  platte([5.4, 63, 3], [6.4, 7.4, 5.4], 20);
  platte([10.4, 71, 1], [5.4, 4.4, 5.4], 21);
  // was herabtropft, war einmal er
  const o = plate(back, W, H, { ay: H - 1, tilt: 0 });
  o.blit(plate(p, W, H, { ay: H - 4, tilt: 0 }), 0, 0);
  for (let i = 0; i < 9; i++) {
    const a = cloud(i * 3.7, 1, 0, 193),
      t = (cloud(i * 3.7, 2, 0, 194) + f / 3) % 1;
    const x = 12 + a * 32,
      y = 24 - t * 22;
    if (!o.has(Math.floor(x), Math.floor(y))) o.set(x, y, licht[t < 0.5 ? 2 : 1]);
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
  G.hand(rot(70, 80, 0), [22, 2, 16], 1, 0.6, 1.2);
  G.shaft([22, 2, 16], [8, 2, 15], 0.9);
  return plate(p, 146, 58, { tilt: 24, ay: 50 });
}

/** Eiserne Jungfrau. offen: die Tür steht auf, drinnen lehnt, wen die Dornen hielten */
function jungfrau(offen: boolean): Pix {
  const p = new Bildwerk();
  const fe = iron(221, RUST, 0.34);
  const X = offen ? -11 : 0;
  const umriss = (y: number): number => (y < 14 ? 19 : y < 78 ? 19 - 3.4 * Math.sin(((y - 14) / 64) * Math.PI) : 19 - ((y - 78) / 22) ** 2 * 10);
  const korpus = (z: number, d: number, g: number, tex: Skin, cx = X, m = rot(0, 0, 0)): void => p.slab([cx, 50, z], [20, 50, d], IRON, tex, { group: g, m, clip: (x, y) => Math.abs(x) < umriss(y + 50) });
  if (offen) {
    korpus(-6, 7, 1, (t, w, up) => {
      const e = umriss(w[1]) - Math.abs(t.x);
      if (t.nz > 0.5) {
        if (e > 3) return VOID;
        t.l = e < 1 ? 0.85 : 0.5;
      }
      return fe(t, w, up);
    });
    const G = new Gebein(p, ALTBEIN, 0.94, 222, { much: 0.5, dirt: 0.8 });
    G.ganz({ hip: [X / 0.94, 33, -1], hr: [6, 0, 5], cr: [-4, 10, -9], nr: [10, 30, -16], fl: [X / 0.94 + 4.6, 9, 2], fr: [X / 0.94 - 4.4, 9, 1], hl: [X / 0.94 + 10, 30, 5], hd: [X / 0.94 - 9, 34, 6], kl: [0.4, 0, 1], kr: [-0.2, 0, 1] }, { head: 1.36, jaw: 0.8, gone: [12, 3], curl: 0.8 });
    for (const [x, y] of [[-8, 74], [8, 72], [-7, 58], [7, 56], [0, 46], [-6, 88], [7, 88]] as const) p.path([[X + x, y, -8], [X + x * 0.94, y - 1, 14]], [1.6, 0.3], IRON, (t, w, up) => ((w[2] > 5 ? (t.ramp = NASS) : 0), fe(t, w, up)), { group: 60 + y });
    // die Tür: nach rechts aufgeschlagen, innen Dorn an Dorn
    const M = rot(-58, 0, 0),
      c: V3 = [22, 50, 7];
    p.slab(c, [18, 50, 2], IRON, (t, w, up) => ((t.nz > 0 ? (t.l -= 0.1) : 0), fe(t, w, up)), { group: 2, m: M, clip: (x, y) => Math.abs(x) < umriss(y + 50) - 1 });
    for (let j = 0; j < 7; j++) for (const u of [-9, 0, 9]) {
      const a = add(c, turn(M, [u, -34 + j * 11.4, 1.6])),
        b = add(c, turn(M, [u, -35 + j * 11.4, 11]));
      p.bar(a, b, 1.6, 0.3, IRON, (t, w, up) => ((t.t > 0.55 && (j + u) % 2 === 0 ? (t.ramp = NASS) : 0), fe(t, w, up)), { group: 100 + j * 3 + u });
    }
  } else {
    korpus(0, 10, 1, (t, w, up) => {
      const x = Math.abs(t.x);
      if (t.nz > 0.5) {
        t.l = 0.62 - (t.x / 20) * 0.2;
        if (x < 0.7) return VOID;
        // Bänder und Nieten, Sehschlitze, aus der Fuge ist es gelaufen
        for (const y of [12, 40, 66]) if (Math.abs(w[1] - y) < 3) return zig(t.x * 0.62) > 0.7 ? IRON[5] : fe(((t.l += w[1] > y ? 0.2 : -0.1), t), w, up);
        if (x < 2.6 + cloud(1, w[1] / 7, 0, 223) * 3 && w[1] < 62) t.ramp = NASS;
      }
      return fe(t, w, up);
    });
    // das Gesicht der Jungfrau: geschlossene Lider, darunter ist es herausgelaufen, der Mund steht einen Spalt offen
    p.orb([X, 82, 7], [12, 14, 8], IRON, (t, w, up) => {
      const x = Math.abs(t.x);
      t.l += 0.1;
      if (Math.abs(t.y - 1.6 + (x - 4.6) ** 2 * 0.09) < 0.9 && Math.abs(x - 4.6) < 3.2) return VOID;
      if (t.y > 2.4 && t.y < 3.8 && Math.abs(x - 4.6) < 3.6) t.l += 0.3;
      if (Math.abs(t.y - 6.4 + (x - 5) * 0.2) < 0.8 && Math.abs(x - 5) < 3) t.l -= 0.4;
      if (Math.hypot(t.x / 3.4, (t.y + 7.4) / 1.5) < 1) return VOID;
      if (Math.abs(x - 4.4) < 1.1 && t.y < 0.8 && t.y > -9 - 3 * Math.sign(t.x)) return NASS[2];
      return fe(t, w, up);
    }, { group: 3 });
    p.path([[X, 87, 14.4], [X, 80.4, 16.6], [X, 78.8, 15.8]], [1, 1.8], IRON, (t) => void (t.l += 0.1), { group: 4, step: 3 });
    p.orb([X, 1.4, 14], [15, 1.4, 6], NASS, (t) => void (t.l = 0.3 + (cloud(t.x / 4, t.z / 3, 0, 225) > 0.6 ? 0.4 : 0)), { group: 6 });
  }
  schutt(p, 22, 6, STEIN, 4);
  return plate(p, offen ? 76 : 52, 112, { tilt: 5, ax: offen ? 36 : 26, ay: 108 });
}

/** Dornenstuhl: er sitzt noch, in Riemen geschnallt, eine eiserne Haube auf dem Kopf */
function stuhl(): Pix {
  const p = new Bildwerk();
  const fe = iron(231, RUST, 0.4);
  for (const s of pair) {
    balken(p, [s * 17, 0, 14], [s * 17, 44, 14], 3, 232 + s);
    balken(p, [s * 17, 0, -10], [s * 17, 86, -13], 3, 235 + s);
    balken(p, [s * 17, 43, -10], [s * 17, 43, 17], 2.8, 238 + s);
  }
  p.slab([0, 26, 2], [16, 2, 13], HOLZ, bark(241, 6), { group: 10 });
  p.slab([0, 56, -12], [16, 28, 1.6], HOLZ, bark(242, 7), { group: 11 });
  for (let j = 0; j < 4; j++) for (const x of [-9, 0, 9]) p.bar([x, 40 + j * 11, -11], [x, 40 + j * 11, -2], 1.5, 0.3, IRON, fe, { group: 12 });
  for (const x of [-12, -4, 4, 12]) p.bar([x, 27, 14], [x, 33, 15], 1.4, 0.3, IRON, fe, { group: 13 });
  const k = 0.96,
    G = new Gebein(p, ALTBEIN, k, 243, { much: 0.5, dirt: 0.8 });
  G.ganz({ hip: [0, 34, -3], hr: [0, -4, 0], cr: [0, 12, 4], nr: [-6, 16, 10], fl: [7, 5, 17], fr: [-7, 5, 17], kl: [0.4, 0.6, 1], kr: [-0.4, 0.6, 1], hl: [17, 48, 15], hd: [-17, 48, 15], el: [1, 0, -0.4], er: [-1, 0, -0.4] }, { head: 1.36, jaw: 1, curl: 0.95, gone: [1, 13], gaps: [4] });
  for (const s of pair) p.path([[s * 13, 46.4, 14], [s * 17, 49, 17], [s * 21, 46, 14]], [1.6, 1.6], LEDER, undefined, { group: 40, step: 3 });
  p.path([[-16, 56, -8], [-6, 53, 8], [6, 53, 8], [16, 56, -8]], [1.8, 1.8], LEDER, (t) => void (t.l += 0.06), { group: 41, step: 4 });
  // die Haube: Reif und Bügel, mit Schrauben, die sich in die Schläfen drehen
  p.path(Array.from({ length: 13 }, (_, i): V3 => [Math.sin((i / 12) * TAU) * 7.6 - 1, 69, Math.cos((i / 12) * TAU) * 7.6 + 3]), [1.4, 1.4], IRON, fe, { group: 50, step: 1 });
  p.path([[-8.6, 69, 3], [-1, 78, 3], [6.6, 69, 3]], [1.3, 1.3], IRON, fe, { group: 51, step: 5 });
  for (const e of pair) p.bar([e * 8 - 1, 69, 3], [e * 14 - 1, 69.6, 3], 1.2, 1.8, IRON, fe, { group: 52 });
  schutt(p, 20, 5, STEIN, 12);
  return plate(p, 56, 100, { tilt: 9, ay: 92 });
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
  geaest(p, { seed: kind ? 91 : 58, R: KOHLE, wide: 72, high: 194, trunk: kind ? 58 : 48, r: 9.4, lean: kind ? 0.16 : -0.14, gnarl: 1.15, fork: 3, depth: 4, root: 1.1, hole: { y: kind ? 34 : 44, r: 4.6, dark: VOID } });
  if (kind) for (const [x, y, L] of [[-34, 118, 26], [30, 126, 34]] as const) {
    strick(p, [x, y, 5], [x + 1, y - L, 5], 1.1, 5000 + x);
    p.path([[x + 1, y - L, 5], [x - 4, y - L - 8, 5], [x, y - L - 15, 6], [x + 5, y - L - 9, 5], [x + 1.4, y - L, 5]], [1, 1], HANF, undefined, { group: 5100 + x, step: 4 });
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

/** Wirbel des Titanen, tief in der Asche: 0 aufrecht, 1 umgestürzt */
function titanwirbel(kind: number): Pix {
  const p = new Bildwerk();
  const S = riesig(301 + kind, 14);
  const M = kind ? rot(-30, 20, 74) : rot(34, 6, -7),
    c: V3 = kind ? [4, 15, 0] : [0, 13, 0];
  const q = (x: number, y: number, z: number): V3 => add(c, turn(M, [x, y, z]));
  // der Körper: eine Trommel mit Wülsten am Rand; die Stirn ist hohl und zeigt Ringe
  const stirn: Skin = (t, w, up) => {
    if (Math.abs(t.nz) > 0.6) {
      const d = Math.hypot(t.x / 21, t.y / 18);
      t.l = d > 0.86 ? 0.86 : 0.34 + 0.34 * d + 0.07 * zig(d * 9);
      if (cloud(t.x / 3, t.y / 3, 0, 303) > 0.72) t.l -= 0.2;
    } else if (Math.abs(t.z) < 7) t.l -= 0.12;
    return S(t, w, up);
  };
  for (const [z, r] of [[-9, 21], [-4.5, 18.6], [0, 17.6], [4.5, 18.6], [9, 21]] as const) p.tube(M, c, [0, 0, z], r, 2.6, ALTBEIN, { group: 1, tex: (t) => stirn(t, add(c, turn(M, [t.x, t.y, t.z])), M[1][1] * t.ny) });
  // der Bogen um das Rückenmark, dahinter das Loch
  p.orb(q(0, 25, -2), [7.4, 8, 5], DARK, black, { group: 3, m: M });
  for (const s of pair) {
    p.path([q(s * 11, 14, -3), q(s * 13, 24, -4), q(s * 9, 33, -5), q(0, 36, -6)], [5.4, 5], ALTBEIN, S, { group: 4, step: 3 });
    p.path([q(s * 12, 27, -4), q(s * 24, 31, -7), q(s * 36, 30, -9)], (t) => 5.6 - 2.4 * t + 3 * t ** 4, ALTBEIN, S, { group: 6 + s, step: 4 });
    p.path([q(s * 9, 32, -2), q(s * 11, 40, 3), q(s * 10, 44, 6)], (t) => 4.4 - 0.6 * t, ALTBEIN, S, { group: 9 + s, step: 3 });
  }
  // der Dorn: ein langes, flaches Blatt, die Spitze ist abgebrochen
  p.path([q(0, 35, -7), q(-1, 48, -14), q(1, 60, -20)], (t) => 6 - 1.8 * t, ALTBEIN, S, { group: 12, step: 4 });
  for (let i = 0; i < 11; i++) p.orb([-46 + i * 9.4, -1, 17 + (i % 3) * 3], [8, 4 + (i % 4) * 1.4, 5], ASCHE, (t, w) => void (t.l += cloud(w[0] / 3, w[1] / 2, 0, i) > 0.6 ? 0.12 : -0.02), { group: 200 + i });
  return plate(p, 108, 96, { tilt: 7, ay: 89 });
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
  for (let i = 0; i < 16; i++) p.orb([-58 + i * 10, 0.4, 14 + (i % 3) * 6], [8.4, 2.6 + (i % 4), 5], ASCHE, (t, w) => void (t.l += cloud(w[0] / 3, w[1] / 2, 0, i) > 0.6 ? 0.12 : -0.02), { group: 200 + i });
  for (const [x, r, h] of [[78, 15, 9], [92, 17, 12], [106, 13, 8]] as const) p.orb([x, 0, 12], [r, h, 9], ASCHE, (t, w) => void (t.l += cloud(w[0] / 5, w[1] / 3, w[2] / 5, 312) > 0.6 ? 0.12 : -0.03), { group: 300 });
  return plate(p, 194, 76, { tilt: 11, ax: 72, ay: 64 });
}

/** Leichen am Weg: 0 = verbrannt, mit angezogenen Armen; 1 = sitzt, ein Speer hält ihn; 2 = kroch noch ein Stück */
function leiche(kind: number): Pix {
  const p = new Bildwerk();
  if (kind === 0) {
    const G = new Gebein(p, KOHLE, 1, 321, { much: 1, dirt: 0.4 });
    G.ganz({ hip: [-10, 6, 0], hr: [0, -52, -86], cr: [0, 22, 0], nr: [0, -14, 10], fl: [-28, 5, 12], fr: [-32, 4, 0], kl: [0, 1, 0.8], kr: [0, 1, 0.4], hl: [16, 22, 12], hd: [10, 20, 16], el: [0.4, 0.4, 1], er: [-0.6, 0.6, 1] }, { head: 1.42, jaw: 1, curl: 1, gaps: [2] });
    p.orb([0, 0.3, 4], [38, 1, 11], KOHLE, (t) => void (t.l = 0.2 + (cloud(t.x / 5, t.z / 3, 0, 322) > 0.6 ? 0.2 : 0)), { group: 1 });
    return plate(p, 88, 40, { tilt: 18, ay: 32 });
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

/** Schwefel: gelbe Kristalle, die aus einem Spalt gewachsen sind, unten eine Kruste */
function schwefel(kind: number): Pix {
  const p = new Bildwerk();
  const rng = mulberry32(341 + kind);
  const n = kind ? 9 : 13;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n - 0.5,
      a = u * 1.5 + (rng() - 0.5) * 0.9;
    const L = (kind ? 40 : 25) * (1 - Math.abs(u) * 1.2) * (0.3 + rng() * 0.8) + 4,
      r = 1.7 + rng() * 2.6;
    const x = u * 42 + (rng() - 0.5) * 4,
      z = (rng() - 0.5) * 12;
    const b: V3 = [x + Math.sin(a) * L, Math.cos(a) * L, z + 2];
    const face: Skin = (t, w) => {
      // Kristallflächen: harte Stufen statt Rundung
      const k = Math.floor(((Math.atan2(t.nx, t.nz) + Math.PI) / TAU) * 6);
      t.l = [0.14, 0.2, 0.56, 0.8, 0.36, 0.16][((k % 6) + 6) % 6] + (w[1] / 50) * 0.2 - (w[1] < 7 ? 0.24 : 0);
      if (cloud(w[0] / 3, w[1] / 3, w[2] / 3, 342 + i) > 0.72) t.l += 0.14;
    };
    p.bar([x, -2, z], b, r, r * 0.86, SCHWEFEL, face, { group: 10 + i });
    p.bar(b, add(b, [Math.sin(a) * r * 1.5, Math.cos(a) * r * 1.5, 0]), r * 0.86, 0.3, SCHWEFEL, face, { group: 10 + i });
  }
  for (let i = 0; i < 10; i++) p.orb([-24 + i * 5.4, 0.2, 7 + (i % 3) * 2], [4.4, 1.5 + (i % 3) * 0.8, 3], i % 3 ? SCHWEFEL.slice(0, 4) : ASCHE, (t, w) => void (t.l = t.l * 0.7 + (cloud(w[0] / 2, w[1] / 2, 0, i) > 0.6 ? 0.14 : 0)), { group: 60 + i });
  return plate(p, 64, kind ? 60 : 42, { tilt: 8, ay: kind ? 55 : 37 });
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
