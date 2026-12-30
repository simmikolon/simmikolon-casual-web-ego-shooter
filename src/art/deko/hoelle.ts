// Gebein und Folter der Hölle in voller Feinheit: Gerippe in Ketten, der Käfig mit seinem Gefangenen, aufgespießte Schädel, Hände, die aus dem
// Boden greifen, Schädel und Rippen des Titanen, dazu Schalenfeuer, Laternen und Banner. Was der Funkensturm wirft, steht in art/hell.ts.
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { lodern, SEELE, stieben } from './feuer';
import { Gebein, lumpen, sehne } from './gebein';
import { add, bark, Bildwerk, cloud, crack, iron, mix, plate, rot, TAU, turn, zig, type Deko, type Skin, type V3 } from './werkzeug';

const VOID: Col = hex('#0c0306');
const DARK: Col[] = [VOID, VOID];
const black: Skin = () => VOID;
export const ALTBEIN = ramp('#1c1416', '#3f3032', '#6b5850', '#9a8676', '#cbb798', '#f2e6c8');
const IRON = ramp('#08080c', '#16171e', '#292b36', '#434654', '#686c80', '#9ca0b2');
const RUST = ramp('#100a0b', '#21130f', '#3a2019', '#573024', '#764734');
const CLOTH = ramp('#10040a', '#260812', '#430f1b', '#661824', '#8c2830');
const HIDE = ramp('#140b0a', '#2c1914', '#4b2c20', '#70462f');
const CHAR = ramp('#0b0606', '#1d100e', '#341c17', '#4d281d', '#6e3822', '#96542b');
const HORN = ramp('#0f0a0c', '#241819', '#40302c', '#64493e', '#8c6c58', '#b89a80');
const ROCK = ramp('#0e0607', '#1d0c0d', '#301514', '#48201b', '#653226');
const GLUT = [emi('#8a1206'), emi('#d8320a'), emi('#ff7a18'), emi('#ffc23a'), emi('#fff3b0')];
const TUCH = ramp('#0c0308', '#1e0610', '#380a18', '#561220', '#781c28', '#9c2c32');
const BLUT = ramp('#160305', '#2e0609', '#4c0b0e', '#701414');
const pair = [1, -1] as const;

/** Kette von a nach b: Glieder, abwechselnd flach und hochkant */
export function chain(p: Bildwerk, a: V3, b: V3, r: number, R: Col[], skin?: Skin, sag = 0): void {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const n = Math.max(1, Math.round(L / (r * 2.7)));
  const at = (t: number): V3 => add(mix(a, b, t), [0, -Math.sin(Math.PI * t) * sag, 0]);
  for (let i = 0; i < n; i++) {
    const u = at(i / n),
      v = at((i + 1) / n);
    const c = mix(u, v, 0.5),
      d: V3 = [(v[0] - u[0]) * 0.62, (v[1] - u[1]) * 0.62, (v[2] - u[2]) * 0.62];
    const wide = i & 1 ? r * 0.3 : r * 0.92;
    const side: V3 = Math.abs(d[1]) > Math.abs(d[0]) ? [wide, 0, i & 1 ? r * 0.8 : 0] : [0, wide, i & 1 ? r * 0.8 : 0];
    for (const s of pair) p.bar([c[0] - d[0] + side[0] * s, c[1] - d[1] + side[1] * s, c[2] + side[2] * s], [c[0] + d[0] + side[0] * s, c[1] + d[1] + side[1] * s, c[2] + side[2] * s], r * 0.42, r * 0.42, R, skin, { group: 6000 + (i & 1) });
    for (const e of pair) p.bar([c[0] + d[0] * e - side[0], c[1] + d[1] * e - side[1], c[2] - side[2]], [c[0] + d[0] * e + side[0], c[1] + d[1] * e + side[1], c[2] + side[2]], r * 0.42, r * 0.42, R, skin, { group: 6000 + (i & 1) });
  }
}

/** Gerippe in Ketten: hängt mit erhobenen Armen an der Kerkerwand */
function gerippe(): Pix {
  const p = new Bildwerk();
  const K = 0.94;
  const fe = iron(3, RUST, 0.4);
  const G = new Gebein(p, ALTBEIN, K, 11, { much: 0.5 });
  const B = G.ganz(
    { hip: [0.4, 31, 0], hr: [6, 0, -4], cr: [-8, 5, 7], nr: [12, 6, 13], fl: [5, 5.6, 1.4], fr: [-5.8, 4, 2], tl: [18, 46, 0], tr: [-16, 40, 0], kl: [0.5, 0, 1], kr: [-0.5, 0, 1], hl: [18.4, 67, 1], hd: [-18.4, 68, 1], el: [1, 0.3, 0.2], er: [-1, 0.3, 0.2] },
    { head: 1.42, jaw: 0.8, curl: 0.62, gone: [3, 12], gaps: [2, 6], hole: [2.4, 9.2, 2.4, 1.3] },
  );
  // Schellen um die Handgelenke, daran die Ketten bis zur Kante
  for (const a of B.arms) {
    const w = add(a.hand, [0, -0.6, 0]);
    p.tube(rot(0, 90, 0), w, [0, 0, 0], 3.6, 1.7, IRON, { group: 7000 + a.s, tex: (t) => fe(t, w, 0) });
    p.orb(add(w, [a.s * 3.2, 0.4, 1.4]), [1.3, 1.3, 1.3], IRON, fe, { group: 7002 + a.s });
    chain(p, add(w, [a.s * 1.6, 1.6, 2.4]), [w[0] + a.s * 1.4, 84, 2.4], 1.7, IRON, fe);
  }
  // dürre Sehnen halten ihn noch zusammen
  sehne(p, turn(rot(0, 0, 0), [-7, 36, 1]), [-4.4, 31, 1], 1.2, HIDE);
  sehne(p, [6.6, 37, 1.6], [4.6, 30.6, 1.2], 1, HIDE);
  return plate(p, 48, 80, { ay: 79, tilt: 5 });
}

/** Käfig an der Kette, darin ein Gerippe: es hockt, und ein Arm hängt durch die Stäbe */
function kaefig(): Pix {
  const p = new Bildwerk();
  const fe = iron(5, RUST, 0.36);
  const G = new Gebein(p, ALTBEIN, 0.74, 12, { much: 0.4 });
  // es kniet, an die Stäbe gelehnt
  G.ganz(
    { hip: [-1.6, 31, -4], hr: [0, 2, 0], cr: [4, 8, -5], nr: [-6, 6, -9], fl: [6, 22, -16], fr: [-7, 22, -16], tl: [0, 80, 0], tr: [0, 80, 0], kl: [0.4, 0, 1], kr: [-0.4, 0, 1], hl: [23, 23, 9], hd: [-9, 30, 8], el: [1, 0.4, 0.4], er: [-1, -0.2, 0.2] },
    { head: 1.5, jaw: 0.7, curl: 0.3, gone: [13], gaps: [3] },
  );
  // ---- der Käfig: acht Stäbe zwischen drei Reifen, oben eine Haube, unten ein Dorn
  const ring = (y: number, r: number, w: number, g: number): void => {
    const pts = Array.from({ length: 17 }, (_, i): V3 => [Math.sin((i / 16) * TAU) * r, y, Math.cos((i / 16) * TAU) * r * 0.72]);
    p.path(pts, [w, w], IRON, (t, q, up) => ((t.l += up > 0.4 ? 0.14 : 0), fe(t, q, up)), { group: g, step: 1 });
  };
  const N = 8;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * TAU;
    const at = (r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r * 0.72];
    p.bar(at(15, 14), at(15, 57), 0.95, 0.95, IRON, fe, { group: 800 + i });
    p.path([at(15, 57), at(12.4, 65), at(5, 70.4), [0, 72, 0]], [0.95, 1.1], IRON, fe, { group: 800 + i, step: 3 });
  }
  ring(14, 15.4, 1.5, 820);
  ring(35, 15.4, 0.9, 821);
  ring(57, 15.4, 1.5, 822);
  p.orb([0, 13, 0], [15, 1.4, 10.6], IRON, fe, { group: 823 });
  p.path([[0, 12, 0], [0, 7, 0], [0, 1.6, 0]], [5.4, 0.5], IRON, fe, { group: 823 });
  p.orb([0, 72, 0], [3, 2, 3], IRON, fe, { group: 824 });
  chain(p, [0, 73, 0], [0, 92, 0], 2, IRON, fe);
  return plate(p, 44, 88, { ay: 87, tilt: 7 });
}

/** Pfahl mit aufgespießtem Schädel (kind 1: zwei übereinander) */
function pfahl(kind: number): Pix {
  const p = new Bildwerk();
  const G = new Gebein(p, ALTBEIN, 1, 24 + kind, { much: 0.4, dirt: 0.8 });
  const wood = bark(31 + kind, 5);
  p.path([[0.8, 0, 0], [-0.6, 26, 0], [0.4, 52, 0], [0, 74, 0]], [2.9, 2.1], CHAR, (t, w, up) => ((t.l += 0.04), wood(t, w, up)), { group: 1, step: 4 });
  // die Spitze steht oben aus dem Schädeldach heraus
  p.bar([0, 73, -0.6], [0.4, 84, -0.6], 1.9, 0.5, CHAR, (t) => void (t.l += 0.22), { group: 2 });
  const o: V3[] = [[0, 57.4, 0.4], [1.6, 31, 0.8]];
  G.schaedel(rot(-7, 4, 6), o[0], 2.02, { gaps: [1, 6], hole: [0.2, 10.9, -0.4, 1.3] });
  if (kind === 1) G.schaedel(rot(16, 10, -9), o[1], 1.94, { gaps: [4], jaw: 0.35, hole: [-2.6, 8.6, 2, 1.1] });
  // Strick, mit dem alles festgebunden ist, darunter ein Fetzen
  const y = kind === 1 ? 23 : 49;
  for (let i = 0; i < 4; i++) p.path([[-3, y + i * 2 - 1, 0.6], [0, y + i * 2 - 1.8 + (i & 1), 3.2], [3, y + i * 2, 0.6]], [1.05, 1.05], HIDE, (t, w) => void (t.l += zig((w[0] + w[1]) * 0.9) * 0.16 + 0.12), { group: 40 + i, step: 2 });
  lumpen(p, [0, y + 1, 3], [4.6, y + 1.4, 2.4], 11, CLOTH, 5 + kind, { flare: 1.2, belly: 1 });
  // am Fuß steckt er in Schutt
  for (let i = 0; i < 6; i++) p.orb([(i - 2.5) * 3.6, 0.4, 2 + (i & 1) * 2], [3 + (i % 3) * 0.7, 2.4 + (i & 1), 3], ROCK, (t, w) => void (t.l += cloud(w[0] / 2, w[1] / 2, 0, i) > 0.6 ? 0.12 : 0), { group: 60 + i });
  return plate(p, 28, 92, { tilt: 5 });
}

/** Knochenhand, die aus dem Boden greift; im zweiten Bild krümmen sich die Finger */
function hand(frame: number): Pix {
  const p = new Bildwerk();
  const G = new Gebein(p, ALTBEIN, 1.7, 31, { much: 0.7, dirt: 0.9 });
  const w: V3 = [frame ? 0.6 : 0, 21, 0];
  const M = rot(frame ? 6 : -4, frame ? 12 : 4, frame ? -4 : 3);
  for (const x of [-1, 1]) p.bar([x * 2.7 - 1, -3, x], add(w, [x * 1.5, -0.4, 0]), 1.75, 1.4, ALTBEIN, G.B, { group: 5 + x });
  sehne(p, [-1, 2, 2.4], add(w, [0.6, 0, 1.4]), 1.1, HIDE);
  G.hand(M, w, 1, frame ? 0.5 : 0.14, frame ? 1.2 : 1.5, 1.42);
  // aufgebrochener Boden
  for (let i = 0; i < 6; i++) p.orb([(i - 2.5) * 4.6, 0.2, 3 - (i & 1) * 4], [3.4, 2.2 + (i % 3) * 0.7, 3], ROCK, (t, q) => void (t.l += cloud(q[0] / 2.4, q[1] / 2, 0, i) > 0.58 ? 0.14 : -0.04), { group: 60 + i });
  return plate(p, 32, 44, { tilt: 4 });
}

/** Schädel des Titanen: gehörnt, halb in der Asche versunken, in den Höhlen glimmt es noch */
function titan(): Pix {
  const p = new Bildwerk();
  const R = ALTBEIN;
  const seed = 47;
  /** alter, großer Knochen: Maserung, Poren, Risse, Ruß in den Tiefen */
  const old: Skin = (t, w, up) => {
    const n = cloud(w[0] / 13, w[1] / 13, w[2] / 13, seed);
    t.l += n > 0.64 ? 0.06 : n < 0.34 ? -0.1 : 0;
    if (cloud(w[0] / 3, w[1] / 9, w[2] / 3, seed + 1) > 0.76) t.l -= 0.1;
    // was in Jahrhunderten daran hängen blieb: Ruß in Bahnen von oben, Narben, in den Mulden Dreck
    if (cloud(w[0] / 2.4, w[1] / 30, 0, seed + 8) > 0.66 && up < 0.7) t.l -= 0.13;
    const narbe = cloud(w[0] / 4.4, w[1] / 3.4, w[2] / 4.4, seed + 9);
    if (narbe > 0.78) t.l -= 0.24;
    else if (narbe > 0.72) t.l += 0.08;
    const c = crack(w, seed + 2, 21, 2.3);
    if (c > 0) return R[c > 1 ? 0 : 1];
    if (c < 0) t.l += 0.1;
    if (w[1] < 30 + 12 * cloud(w[0] / 6, 0, 0, seed)) t.l -= 0.18;
  };
  // ---- Hörner: geringelt, an der Wurzel ein Wulst, eine Spitze ist abgesplittert
  for (const s of pair) {
    const way: V3[] = [[s * 32, 78, 2], [s * 50, 84, 4], [s * 64, 92, 4], [s * 72, 104, 2], [s * 74, s > 0 ? 116 : 111, -2]];
    p.path(way, (t) => 11.4 * (1 - t) ** 0.8 + (s > 0 ? 1 : 2.6), HORN, (t, w) => {
      const a = Math.hypot(w[0] - s * 32, w[1] - 78);
      const u = (a / 5.6) % 1;
      if (u < 0.24) t.l -= 0.24;
      else if (u < 0.46) t.l += 0.14;
      if (Math.abs(cloud(a / 16, Math.atan2(t.nx, t.nz) * 2 + 9, 0, seed + s) - 0.5) < 0.018) t.l -= 0.3;
    }, { group: 10 + s, step: 5 });
    p.orb([s * 32, 77, 3], [9, 12, 11], R, old, { group: 1 });
  }
  // ---- Hirnschale
  p.orb([0, 62, 0], [43, 42, 34], R, (t, w, up) => {
    // Naht quer über das Dach
    if (w[1] > 78 && Math.abs(w[1] - 92 - 0.012 * w[0] * w[0] * -1 - 2.4 * zig(w[0] * 0.24)) < 0.8) return R[1];
    if (Math.abs(w[0]) > 33 && w[1] > 44 && w[1] < 66) t.l -= 0.14;
    // hier hat ihn der Schlag getroffen: ein Loch mit gebrochenem Rand, davon läuft der Sprung bis in die Braue
    const lx = w[0] - 13,
      ly = w[1] - 87;
    const d = Math.hypot(lx, ly * 1.2),
      a0 = Math.atan2(ly, lx) / Math.PI,
      rand = 8 + 1.7 * zig(a0 * 3 + 0.3) + 1.1 * zig(a0 * 7);
    if (t.nz > 0) {
      if (d < rand) return d > rand - 1.6 && ly < 0 ? R[2] : VOID;
      if (d < rand + 1.4) t.l += ly > 0 ? 0.22 : -0.1;
      const sprung = (y: number, x0: number, k: number): number => Math.abs(w[0] - x0 - (w[1] - y) * k - 1.8 * zig(w[1] * 0.21) - 0.8 * zig(w[1] * 0.53));
      const a = w[1] < 83 && w[1] > 62 ? sprung(83, 13, -0.34) : 9,
        b = w[1] < 90 && lx > 5 && lx < 17 ? sprung(90, 19, -1.5) : 9;
      if (Math.min(a, b) < 0.9) return R[0];
      if (Math.min(a, b) < 1.9) t.l += 0.14;
    }
    return old(t, w, up);
  }, { group: 1 });
  // ---- Wangenbeine, Oberkiefer
  for (const s of pair) {
    p.path([[s * 37, 62, 12], [s * 39, 48, 19], [s * 27, 38, 30], [s * 14, 33, 33]], [6, 6.4], R, old, { group: 1, step: 5 });
    p.path([[s * 31, 42, 25], [s * 42, 44, 8], [s * 43, 50, -8]], [4.4, 3.6], R, old, { group: 2, step: 4 });
  }
  p.orb([0, 34, 18], [23, 17, 19], R, old, { group: 1 });
  // ---- Brauen: schwer, zur Nase hin tief
  for (const s of pair) p.path([[s * 5, 68, 34], [s * 18, 75, 33], [s * 34, 73, 22]], [5.4, 4.6], R, (t, w, up) => ((t.l += 0.06), old(t, w, up)), { group: 1, step: 5 });
  p.path([[0, 69, 34], [0, 60, 36], [0, 54, 38]], [4, 3], R, old, { group: 1, step: 3 });
  // ---- Augenhöhlen: tief drinnen Glut
  for (const s of pair) {
    p.orb([s * 19.5, 59, 27], [13, 11.4, 12], DARK, (t, w) => {
      const d = Math.hypot(w[0] - s * 18, (w[1] - 56) * 1.2);
      return d < 2 ? GLUT[2] : d < 4 ? GLUT[1] : d < 6.4 ? GLUT[0] : d < 8 + zig(Math.atan2(w[1] - 56, w[0] - s * 18) * 2) ? hex('#2a0a08') : VOID;
    }, { group: 3 });
  }
  // ---- Nase: zwei Tropfen, dazwischen ein Grat
  for (const s of pair) p.orb([s * 3.6, 43, 36], [3.6, 8, 5], DARK, black, { group: 4, m: rot(0, 0, s * 12) });
  p.path([[0, 52, 37], [0, 44, 39.4], [0, 38, 38]], [1.3, 0.9], R, old, { group: 5, step: 2 });
  // ---- Zähne: lang, verschieden abgebrochen, jeder mit seiner Wurzel im Kiefer
  p.orb([0, 14, 16], [21, 13, 16], DARK, black, { group: 6 });
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12 - 0.5) * 2.5;
    const x = Math.sin(a) * 23,
      z = 14 + Math.cos(a) * 23;
    if (i === 3) continue;
    const L = 15 - Math.abs(a) * 3 + (i === 1 || i === 10 ? 4 : 0) - (i === 7 ? 6 : 0);
    p.bar([x * 0.96, 32, z - 0.5], [x, 24, z], 2.5, 2.7, R, (t, w, up) => ((t.l -= 0.04), old(t, w, up)), { group: 30 + i });
    p.path([[x, 25, z], [x, 25 - L * 0.55, z + 0.6], [x * 0.98, 25 - L, z]], [2.8, i === 7 ? 2.2 : 1.1], R, (t, w) => {
      t.l = Math.min(0.97, t.l * 0.8 + 0.3);
      if (w[1] > 22.5) t.l -= 0.34;
      else if (zig(w[1] * 0.5 + i) > 0.8) t.l -= 0.14;
    }, { group: 50 + i, step: 2 });
  }
  const W = 178,
    o = plate(p, W, 120, { tilt: 2 });
  // ---- Asche, in der er steckt: Lagen, die sich übereinanderschieben, darin Brocken und ein paar Funken
  const rng = mulberry32(981);
  for (let lay = 0; lay < 3; lay++) for (let x = 0; x < W; x++) {
    const u = (x + 0.5 - W / 2) / (W / 2);
    const top = 120 - Math.round(((13 - lay * 4) * Math.sqrt(Math.max(0, 1 - u * u)) + 3 * cloud(x / 9, lay * 5, 0, 7) + 1.4 * cloud(x / 3, lay * 5, 0, 8)) * (lay ? 1 : 1.05));
    for (let y = top; y < 120; y++) {
      const n = cloud(x / 5, y / 2.4, lay, 9);
      o.set(x, y, ROCK[y === top ? 4 : y < top + 2 ? 3 : n > 0.62 ? 3 : n < 0.32 ? 1 : 2]);
    }
  }
  for (let k = 0; k < 9; k++) {
    const x = 16 + rng() * (W - 32),
      y = 113 + rng() * 5;
    if (o.has(Math.round(x), Math.round(y))) o.rect(x, y, 2 + (k & 1), 1, k % 3 ? GLUT[0] : GLUT[1]);
  }
  o.outline(hex('#090406'));
  return o;
}

/** Rippe des Titanen: wächst links aus dem Boden und neigt sich nach rechts – gespiegelt aufgestellt wölben sich zwei über den Weg */
function rippe(): Pix {
  const W = 192,
    H = 288;
  const p = new Bildwerk();
  const R = ALTBEIN;
  const pts = Array.from({ length: 30 }, (_, i): V3 => {
    const a = ((i / 29) * Math.PI) / 2;
    return [24 + 156 * Math.pow(1 - Math.cos(a), 1.25) - W / 2, 2 + 258 * Math.sin(a), 0];
  });
  p.path(pts, (t) => 16.5 + (4.6 - 16.5) * t ** 0.8 + 0.7 * Math.sin(t * 17), R, (t, w) => {
    const n = cloud(w[0] / 11, w[1] / 11, w[2] / 11, 51);
    t.l += n > 0.64 ? 0.05 : n < 0.34 ? -0.09 : 0;
    // Maserung längs des Bogens, eine Rinne an der Innenseite
    const a = Math.atan2(t.nx, t.nz);
    const g = cloud(a * 5 + 20, w[1] / 34 + w[0] / 40, 0, 52);
    if (Math.abs(g - 0.5) < 0.045) t.l -= 0.16;
    else if (g > 0.74) t.l += 0.08;
    if (a < -0.5 && a > -0.95) t.l -= 0.1;
    // unten verkohlt: die Brandgrenze ist ausgefranst, in den Sprüngen glimmt es
    const burnt = 34 + 52 * cloud(w[0] / 8, w[1] / 22, w[2] / 8, 53) - w[1];
    if (burnt > 0) {
      t.ramp = CHAR;
      t.l = t.l * 0.72 + (burnt < 3 ? 0.2 : 0);
      const c = Math.abs(cloud(w[0] / 7 + w[1] / 19, w[1] / 7, w[2] / 7, 54) - 0.5);
      if (c < 0.028 && burnt > 12) return GLUT[c < 0.012 && burnt > 24 ? 2 : c < 0.02 ? 1 : 0];
      if (c < 0.06) t.l -= 0.16;
      return;
    }
    if (burnt > -26 && cloud(w[0] / 4, w[1] / 9, w[2] / 4, 55) > 0.5 - burnt / 90) t.l -= 0.22;
    const c = crack(w, 56, 26, 1.8);
    if (c > 0) return R[c > 1 ? 0 : 1];
    if (c < 0) t.l += 0.12;
  }, { group: 1, step: 2 });
  // die Spitze ist abgebrochen: man sieht ins Mark
  const e = pts[29];
  p.orb(add(e, [2, 0, 0]), [2.4, 4.6, 4.4], R, (t) => (Math.hypot(t.y, t.z) < 2.6 ? HIDE[1] : void (t.l += 0.2)), { group: 2 });
  return plate(p, W, H, { tilt: 0 });
}

// ---------------------------------------------------------------- Feuer und Licht: Schale, Seelenlaterne (beide auch in der Klamm)

/** Farben des Schalenfeuers: dieselben wie die der Lohe, nur satter, und am Rand leuchtet es nicht – sonst ist es aus der Nähe ein weißer Fleck */
const SCHALE = ['#6a1004', '#b82c08', '#ee5c0e', '#ff9a22', '#ffd870'].map((c, i) => (i > 2 ? emi(c) : hex(c)));
/** Bilder je Umlauf des Schalenfeuers */
export const FEUER_BILDER = 8;
/** Höllenfeuer in einer Schale: eine große Lohe, vier Nebenzungen, Funken; am Fuß liegen Brocken, durch die es glimmt */
function schalenfeuer(f: number): Pix {
  const p = new Pix(44, 60),
    ph = f / FEUER_BILDER;
  lodern(p, 58, [
    { x: 21, w: 19, h: 57, seed: 2 },
    { x: 13, w: 14, h: 39, seed: 5, sway: -0.2 },
    { x: 30, w: 15, h: 46, seed: 9, sway: 0.2 },
    { x: 6.5, w: 9, h: 19, seed: 11, sway: 0.4 },
    { x: 37.5, w: 9, h: 22, seed: 14, sway: -0.4 },
  ], ph, SCHALE);
  stieben(p, 11, 343, ph, 5, 39, 0, 36, SCHALE);
  // Kohlen: sie atmen
  for (let y = 54; y < 60; y++) for (let x = 3; x < 41; x++) {
    const u = (x + 0.5 - 22) / 19.5;
    if (y < 60 - 5.6 * Math.sqrt(1 - u * u) - (cloud(x / 2.4, 3, 0, 344) - 0.5) * 3) continue;
    const n = Math.abs(cloud(x / 4.6, y / 2.6, 0, 345) - 0.5) + 0.02 * Math.sin(ph * TAU + x * 0.7);
    p.set(x, y, n < 0.05 ? SCHALE[3] : n < 0.1 ? SCHALE[2] : n < 0.16 ? SCHALE[0] : hex(n > 0.3 ? '#2a1210' : '#140808'));
  }
  return p;
}

/** Seelenlaterne: ein eiserner Käfig an der Kette, darin ein gefangenes Licht – es hat noch ein Gesicht */
function seele(f: number): Pix {
  const p = new Pix(24, 36);
  const F = (x: number): Col[] => (x < 9 ? [IRON[5], IRON[4], IRON[3]] : x < 14 ? [IRON[4], IRON[3], IRON[2]] : [IRON[3], IRON[2], IRON[1]]);
  // Kette
  for (let y = 0; y < 8; y++) {
    const l = y % 4;
    if (l < 2) for (const x of [10, 13]) p.set(x, y, IRON[x === 10 ? 5 : 3]);
    if (l !== 1) for (const x of [11, 12]) p.set(x, y, IRON[l === 2 ? 4 : 3]);
  }
  // Haube und Boden: zwei Kegel aus getriebenem Eisen, dazwischen die Stäbe
  const cone = (y0: number, w: number[]): void => w.forEach((h, k) => {
    for (let x = 0; x < 24; x++) {
      const u = (x + 0.5 - 12) / h;
      if (Math.abs(u) > 1) continue;
      const rust = cloud(x / 3, (y0 + k) / 2, 0, 8) > 0.68;
      p.set(x, y0 + k, (rust ? RUST : IRON)[Math.max(0, Math.min(4, Math.round(2.6 - u * 1.7 + (k === 0 || w[k - 1] < h - 1 ? 0.6 : 0))))]);
    }
  });
  cone(7, [2, 3.2, 5, 7.4, 9, 9.4]);
  cone(26, [9.4, 9, 6.6, 4, 2.4, 1.6, 1.6, 1, 1, 0.6]);
  // das Licht: ein eingefallenes Gesicht, das sich gegen die Stäbe presst und schreit, dahinter verweht der Rest
  const q = new Pix(24, 36);
  const X = 8 + [0, 0, -1][f],
    zieh = [0, 0, 1][f];
  for (let y = 13; y < 26; y++) for (let x = 5; x < 19; x++) {
    const r = Math.hypot((x + 0.5 - 12) / 7, (y + 0.5 - 19.5) / 7);
    if (r < 1.02 && cloud(x / 2.4, y / 3 + f * 2.7, f, 77) > 0.3 + r * 0.2) q.set(x, y, SEELE[r < 0.7 ? 1 : 0]);
  }
  // Stufe der Seelenglut je Bildpunkt; # = Loch
  const MASKE = ['..23332..', '.2344332.', '234444332', '234444332', '244#4#431', '34##3##31', '3##343##1', '.3444332.', '..3#2#2..', '..3###2..', '..2###1..', '..2###1..', '...3#2...'];
  MASKE.forEach((row, j) => [...row].forEach((c, i) => {
    if (c === '.') return;
    q.set(X + i, 13 + j + (j > 8 ? zieh : 0), c === '#' ? hex('#04121e') : SEELE[+c]);
  }));
  // zwei Hände an den Stäben
  for (const [x, y] of [[5, 20], [18, 17]] as const) for (let j = 0; j < 3; j++) q.set(x, y + j * 2 - (j > 1 ? 1 : 0) + zieh, SEELE[3]);
  p.blit(q, 0, 0);
  for (const x of [3, 6, 17, 20]) for (let y = 13; y < 26; y++) {
    p.set(x, y, F(x)[y === 13 || y === 25 ? 0 : 1]);
    if (x < 5 || x > 18) p.set(x + (x < 12 ? 1 : -1), y, F(x)[2]);
  }
  // die Finger greifen von innen um den Stab herum
  for (const [x, y] of [[6, 20], [17, 17]] as const) for (let j = 0; j < 3; j++) p.set(x, y + j * 2 - (j > 1 ? 1 : 0) + zieh, SEELE[j ? 3 : 4]);
  p.outline(hex('#05060a'));
  return p;
}

// ---------------------------------------------------------------- Banner, Kette, Amboss

/** Banner der Hölle: zerfetztes Tuch an einer Stange mit Dornen, darauf der Dreizack – weht im heißen Wind */
function fahne(f: number): Pix {
  const p = new Pix(40, 88);
  const ph = f * 2.09;
  for (let x = 3; x < 37; x++) {
    // Saum: in Streifen gerissen, zwischen den Streifen klaffen Schlitze
    const strip = Math.floor((x - 3) / 5.7),
      u = ((x - 3) / 5.7) % 1;
    const hem = 74 + 10 * (cloud(strip * 2.7, 0, 0, 91) - 0.5) * 2 - 5 * Math.abs(u - 0.5) + 2.6 * Math.sin(x * 0.35 + ph) - 3 * cloud(x / 1.1, 3, 0, 92);
    const slit = u < 0.16 && strip > 0 ? hem - 18 - 14 * cloud(strip * 3.1, 7, 0, 93) : 999;
    for (let y = 5; y < Math.min(87, hem); y++) {
      if (y > slit) continue;
      const sway = 1.6 * Math.sin(y * 0.07 + ph) * (y / 80);
      const a = (x + sway) * 0.46 + 0.5 * Math.sin(y * 0.05 + ph);
      const fold = Math.sin(a) * 0.7 + 0.3 * Math.sin(a * 2.3 + 1);
      let q = 2 + fold * 1.5 - (y < 9 ? 1.2 : 0) - (y > hem - 3 ? 0.9 : 0);
      // Webe, Flecken von Ruß, unten versengt
      if (cloud(x / 1.2, y / 9, 0, 94) > 0.72) q += 0.5;
      const dirt = cloud(x / 7, y / 9, 0, 95) + Math.max(0, y - 52) / 70;
      if (dirt > 0.82) q -= 1.3;
      p.set(x, y, dirt > 1.02 ? CHAR[Math.max(0, Math.min(2, Math.round(q)))] : TUCH[Math.max(0, Math.min(5, Math.round(q)))]);
    }
  }
  // Löcher mit verkohltem Rand
  for (const [cx, cy, r] of [[10, 50, 3], [28, 59, 3.8], [22, 70, 2.2]]) for (let y = cy - 7; y < cy + 8; y++) for (let x = cx - 7; x < cx + 8; x++) {
    const d = Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * 0.8) + 1.6 * (cloud(x / 2, y / 2, f, 96) - 0.5);
    if (d < r) p.erase(x, y);
    else if (d < r + 1.3 && p.has(x, y)) p.set(x, y, CHAR[1]);
  }
  // der Dreizack: aufgenähte Glutfäden, die mit den Falten gehen
  const w = (y: number): number => 1.2 * Math.sin(y * 0.09 + ph);
  const stich = (x0: number, y0: number, x1: number, y1: number, hot = 0): void => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n,
        y = y0 + ((y1 - y0) * i) / n;
      const lit = cloud(x / 3, y / 3, f, 97);
      if (i % 5 === 4) continue;
      const X = Math.round(x + w(y));
      if (p.has(X, Math.round(y))) p.set(X, y, GLUT[lit > 0.62 + hot * -0.2 ? 3 : 2]);
      if (p.has(X + 1, Math.round(y))) p.set(X + 1, y, GLUT[lit > 0.5 ? 1 : 0]);
    }
  };
  stich(20, 17, 20, 47, 1);
  for (const s of [-1, 1]) {
    stich(20 + s * 9, 19, 20 + s * 9, 29);
    stich(20 + s * 9, 29, 20 + s * 5, 34);
    stich(20 + s * 5, 34, 20, 35);
    stich(20 + s * 9, 19, 20 + s * 11, 22);
    stich(20 + s * 9, 19, 20 + s * 7, 22);
  }
  stich(20, 16, 18, 20);
  stich(20, 16, 22, 20);
  stich(15, 41, 25, 41);
  // Stange: vorn Ringe, an den Enden Dornen
  for (let x = 1; x < 39; x++) for (let y = 2; y < 6; y++) p.set(x, y, (cloud(x / 4, y, 0, 98) > 0.66 ? RUST : IRON)[[4, 3, 2, 1][y - 2]]);
  for (const x of [0, 1, 2, 37, 38, 39]) p.rect(x, 1 + (x % 3 === 1 ? 0 : 1), 1, 5 - (x % 3 === 1 ? -1 : 1), IRON[x < 9 ? 4 : 2]);
  for (let x = 6; x < 36; x += 7) for (let y = 1; y < 8; y++) p.set(x, y, IRON[y < 3 ? 5 : 3]);
  p.outline(VOID);
  return p;
}

/** Kette mit Haken, die von der Decke hängt */
function kette(): Pix {
  const p = new Bildwerk();
  const fe = iron(17, RUST, 0.42);
  chain(p, [0, 28, 0], [0, 118, 0], 2.5, IRON, fe);
  // der Haken: zweimal gebogen, die Spitze blank – und an ihr klebt noch etwas
  p.orb([0, 27, 0], [2.6, 2.6, 2.2], IRON, fe, { group: 3 });
  p.path([[0, 26, 0], [0.6, 19, 0], [-3.4, 12, 0], [-3.6, 5.6, 0], [0.6, 2.4, 0], [4.6, 6, 0], [4.8, 13, 0]], (t) => 1.8 - 1.4 * t ** 3, IRON, (t, w, up) => {
    if (w[0] > 3 && w[1] > 7) t.l += 0.3;
    if (w[1] < 6 && cloud(w[0] / 2, w[1] / 2, 0, 5) > 0.5) t.ramp = BLUT;
    return fe(t, w, up);
  }, { group: 4, step: 5 });
  p.path([[-1, 3, 0.8], [-1.2, 1, 0.8], [-1, -0.6, 0.6]], [0.9, 0.4], BLUT, undefined, { group: 5, step: 2 });
  return plate(p, 16, 116, { ay: 115, tilt: 0 });
}

/** Amboss auf einem Eichenklotz: Bahn, Taille, Horn; darauf eine Klinge, noch heiß, der Hammer lehnt am Klotz */
function amboss(): Pix {
  const p = new Bildwerk();
  const fe = iron(27, RUST, 0.3),
    wood = bark(28, 15);
  p.tube(rot(0, 90, 0), [2, 8, 0], [0, 0, 0], 17, 8, CHAR, { group: 1, tex: (t) => {
    const w: V3 = [t.x, 8 - t.z, t.y];
    if (Math.abs(t.nz) > 0.6) return void (t.l = 0.46 + 0.2 * zig(Math.hypot(t.x, t.y) * 0.5));
    t.l += 0.06;
    t.nz = -t.ny;
    return wood(t, w, 0);
  } });
  for (const y of [3.4, 12.4]) p.tube(rot(0, 90, 0), [2, y, 0], [0, 0, 0], 17.8, 1.3, IRON, { group: 3, tex: (t) => fe(t, [t.x * 2, y, t.z], 0) });
  /** gegossener Block: oben an der Kante blank geschlagen, nach unten dunkel, die Fläche voller Dellen */
  const block = (oben: number, unten: number): Skin => (t, w, up) => {
    if (t.nz > 0.5) {
      const v = (w[1] - unten) / (oben - unten);
      t.l = 0.24 + 0.34 * v + (oben - w[1] < 1.1 ? 0.3 : 0) - (t.x > 9 ? 0.1 : 0);
      const n = cloud(w[0] / 2.4, w[1] / 2.4, 0, 31);
      t.l += n > 0.68 ? 0.1 : n < 0.32 ? -0.1 : 0;
    } else if (up > 0.6) t.l = 0.8 + (cloud(w[0] / 2.4, w[2] / 1.4, 0, 29) > 0.6 ? 0.14 : 0);
    return fe(t, w, up);
  };
  // Fuß mit Füßen, eine Taille, die sich einzieht, die Bahn, hinten die Stufe mit dem Loch
  p.slab([2, 18, 0], [13.4, 1.9, 8], IRON, block(19.9, 16), { group: 4 });
  for (let i = 0; i < 5; i++) {
    const v = i / 4,
      w = 6.4 + 5.4 * (2 * v - 1) ** 2;
    p.slab([2, 21 + i * 2.3, 0], [w, 1.3, 4 + 2 * (2 * v - 1) ** 2], IRON, block(33, 18), { group: 5 });
  }
  p.slab([0.4, 35, 0], [15.6, 3.6, 6.6], IRON, block(38.6, 30), { group: 6 });
  p.slab([-12.4, 38.7, 1], [1.5, 0.5, 1.5], [VOID, VOID], undefined, { group: 8 });
  p.path([[15, 34.6, 0], [21, 35.6, 0], [27, 37, 0], [31, 38.4, 0]], (t) => 4.3 * (1 - t) ** 0.7 + 0.5, IRON, (t, w, up) => ((t.l += up > 0.4 ? 0.2 : up < -0.3 ? -0.1 : 0.04), fe(t, w, up)), { group: 7, step: 4 });
  // die Klinge: die Angel links ist schwarz, zur Spitze hin wird sie weiß; wo sie aufliegt, glüht die Bahn mit
  p.slab([4, 40.2, 4], [16, 1.1, 3.2], IRON, (t, w) => {
    const k = (w[0] + 12) / 32 + 0.26 * (cloud(w[0] / 3.4, w[2] / 2, 0, 30) - 0.5) + (t.ny > 0.3 ? 0.08 : -0.1);
    if (k < 0.1) return;
    return GLUT[k > 0.84 ? 4 : k > 0.58 ? 3 : k > 0.34 ? 2 : k > 0.2 ? 1 : 0];
  }, { group: 9, m: rot(0, 34, 0), clip: (x, _y, z) => Math.abs(z) < 3.2 - Math.max(0, x - 10) * 0.55 });
  p.bar([-12, 40.2, 4], [-22, 41, 4], 1.2, 0.9, IRON, fe, { group: 10 });
  // der Hammer: Kopf unten, Stiel am Klotz
  p.bar([-24, 6, 12], [-12, 31, 9], 1.2, 1.3, HORN, bark(32, 1.4), { group: 11 });
  p.slab([-24.6, 4.6, 12], [5.4, 3.1, 3.1], IRON, (t, w, up) => ((t.l += Math.abs(t.x) > 4 ? 0.16 : t.y > 2 ? 0.1 : 0), fe(t, w, up)), { group: 12, m: rot(14, 0, 24) });
  return plate(p, 68, 52, { tilt: 9, ax: 33, ay: 48 });
}

export const hoelleDeko: Deko = {
  ...Object.fromEntries(Array.from({ length: FEUER_BILDER }, (_, f) => ['hfire' + f, () => schalenfeuer(f)])),
  ...Object.fromEntries([0, 1, 2].flatMap((f) => [
    ['hseele' + f, () => seele(f)],
    ['hfahne' + f, () => fahne(f)],
  ])),
  hkette: kette,
  hamboss: amboss,
  hgerippe: gerippe,
  hkaefig: kaefig,
  hpfahl0: () => pfahl(0),
  hpfahl1: () => pfahl(1),
  hhand0: () => hand(0),
  hhand1: () => hand(1),
  hschaedel: titan,
  hrippe: rippe,
};
