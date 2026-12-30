// Kulisse der Glutkrypta in voller Feinheit: die Aschekönige auf ihren Thronen, die Wächter am Tor, der leere Thron, Liegefiguren, Totenmasken,
// Urnen und Asche – und die Glutechsen. Was brennt, steht in krypta-feuer.ts, Banner und Maßwerk in krypta-zier.ts.
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { HEAT } from '../tiles/common';
import { BRASS, KING, KING_WARM, OBSIDIAN } from '../tiles/koenige';
import { gown } from './kloster';
import { add, along, Bildwerk, cloud, crack, folds, iron, mix, plate, rot, stone, sub, tafel, TAU, turn, zig, type Deko, type M3, type Skin, type V3 } from './werkzeug';

const OUT = hex('#0a0507');
const VOID: Col = hex('#0a0406');
const DARK: Col[] = [VOID, VOID];
const black: Skin = () => VOID;
const IRON = ramp('#0c090b', '#1b1518', '#2f262a', '#483b3e', '#67565a', '#94807f');
const RUST = ramp('#120908', '#2a1410', '#4a2216', '#70361e', '#985030');
const CLOTH = ramp('#14060a', '#260a10', '#430f16', '#6b1719', '#93271e');
const ASH = ramp('#191417', '#2b2327', '#433739', '#61514f', '#857370', '#a8948c');
const FLAME = ['#8c1e08', '#d9480f', '#ff8a1e', '#ffc84a', '#fff0b4'].map((c) => emi(c));
const ICE = ['#0f5a74', '#1f9ec0', '#6fe8ff', '#d8fbff'].map((c) => emi(c));
const ECHSE = ramp('#120709', '#260f12', '#421a1b', '#682c25', '#935034', '#c4824e');
const pair = [1, -1] as const;

/** Stein der Könige: von oben grau und verwittert, von unten hat ihn die Glut warm gefärbt; in den tiefsten Rissen glimmt es */
function glutstein(seed: number, o: { cracks?: number; warm?: number; hot?: boolean } = {}): Skin {
  const S = stone(seed, { cracks: 0 });
  const warm = o.warm ?? 0.36;
  return (t, w, up) => {
    const c = crack(w, seed + 2, 19, o.cracks ?? 1.1);
    if (c > 1 && o.hot !== false) return cloud(w[0] / 9, w[1] / 9, w[2] / 9, seed + 9) > 0.56 ? HEAT[1] : KING[0];
    if (c > 0) return KING[c > 1 ? 0 : 1];
    if (up < -warm) {
      t.ramp = KING_WARM;
      t.l = Math.min(0.92, 0.26 + (-up - warm) * 1.1 + (cloud(w[0] / 5, w[1] / 5, w[2] / 5, seed + 3) - 0.5) * 0.3);
      return;
    }
    if (c < 0) t.l += 0.12;
    return S(t, w, up);
  };
}

/**
 * Haupt eines Aschekönigs: hohle Wangen, ein Bart in Strähnen bis auf die Brust, der Reif mit den Zacken. o = Nasenwurzel, m = seine
 * Achsen; lit = in den Höhlen brennt es
 */
function haupt(p: Bildwerk, m: M3, o: V3, S: Skin, lit: boolean, g: number, beard = 1): void {
  const at = (x: number, y: number, z: number): V3 => add(o, turn(m, [x, y, z]));
  const f = { m, group: g };
  p.orb(at(0, 2, -10), [18, 24, 17], KING, S, f);
  p.orb(at(0, -12, -3), [13, 15, 13], KING, S, f);
  for (const s of pair) {
    // Wangenbein über eingefallener Wange, Schläfe
    p.path([at(s * 16, -3, -4), at(s * 12, -8, 5), at(s * 5, -12, 9)], [4.6, 3], KING, S, { group: g, step: 4 });
    p.orb(at(s * 9.4, -17, 4), [3.6, 6, 3], KING, (t, w, up) => ((t.l -= 0.2), S(t, w, up)), { m, group: g });
    // Höhle, Glut darin, die Braue zieht sich zusammen
    p.orb(at(s * 7.6, -1.6, 7), [5.4, 4, 4], DARK, black, { m, group: g + 1 });
    if (lit) p.orb(at(s * 7.4, -1.8, 9.4), [3.4, 1.6, 2.2], FLAME, (t) => FLAME[t.f > 0.86 ? 4 : t.f > 0.62 ? 3 : t.f > 0.4 ? 2 : 1], { m, group: g + 2 });
    p.path([at(s * 1.6, 1.4, 11), at(s * 8, 4.6, 10), at(s * 15, 3.4, 3)], [3, 2.4], KING, (t, w, up) => ((t.l += 0.06), S(t, w, up)), { group: g, step: 4 });
    // Ohr
    p.orb(at(s * 17.6, -5, -8), [2.6, 5, 3.4], KING, S, { m, group: g + 3 });
    // Schnurrbart
    p.path([at(s * 1, -14, 12), at(s * 7, -17, 11), at(s * 11, -26, 9), at(s * 10, -36, 9)], [3, 1.4], KING, (t, w, up) => (t.l += zig(w[1] * 0.4 + w[0] * 0.5) * 0.1, S(t, w, up)), { group: g + 4 + s, step: 4 });
  }
  // Nase: schmal, mit Höcker, die Flügel tief
  p.path([at(0, 2, 10), at(0, -5, 14.4), at(0, -11, 14)], [2.2, 2.8], KING, (t, w, up) => ((t.l += 0.06), S(t, w, up)), { group: g + 6, step: 3 });
  for (const s of pair) p.orb(at(s * 2.6, -11.4, 12.4), [2, 1.7, 2], KING, S, { m, group: g + 6 });
  p.orb(at(0, -18.6, 11), [4.4, 1.7, 2], DARK, black, { m, group: g + 7 });
  // ---- Bart: geflochtene Strähnen, in der Mitte die längste
  for (let i = -3; i <= 3; i++) {
    const L = (60 - Math.abs(i) * 9) * beard;
    p.path([at(i * 4.6, -19, 6 - Math.abs(i)), at(i * 4.4, -19 - L * 0.4, 12 - Math.abs(i) * 1.4), at(i * 3.2, -19 - L, 11 - Math.abs(i))], (t) => 4 - 2.6 * t * t, KING, (t, w, up) => {
      t.l += zig(t.y * 0.34 + Math.abs(t.x) * 0.5 + i) > 0.5 ? -0.16 : 0.05;
      return S(t, w, up);
    }, { group: g + 10 + ((i + 8) & 1), step: 4 });
  }
  // ein Ring um den mittleren Zopf
  p.path([at(-4, -58 * beard, 12), at(0, -59 * beard, 16), at(4, -58 * beard, 12)], [2, 2], BRASS, undefined, { group: g + 13, step: 3 });
  // ---- der Reif: Band mit Steinen, sieben Zacken, eine ist abgebrochen
  const band = Array.from({ length: 19 }, (_, i): V3 => {
    const a = (i / 18 - 0.5) * 4.4;
    return at(Math.sin(a) * 19.4, 14, Math.cos(a) * 18 - 10);
  });
  for (const y of [-4, 0, 4]) p.path(band.map((q) => add(q, turn(m, [0, y, 0]))), [y ? 2 : 3, y ? 2 : 3], KING, (t, w, up) => ((t.l += y ? 0.1 : -0.06), S(t, w, up)), { group: g + 14, step: 1 });
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.52;
    const b = at(Math.sin(a) * 19, 18, Math.cos(a) * 18 - 10);
    const L = (i === 2 ? 7 : 25 - Math.abs(i) * 3);
    p.path([b, add(b, turn(m, [Math.sin(a) * 1.4, L * 0.55, 0])), add(b, turn(m, [Math.sin(a) * 3.4, L, -1]))], [3.4, i === 2 ? 2.4 : 0.6], KING, S, { group: g + 16 + ((i + 8) & 1), step: 3 });
  }
  p.orb(at(0, 14, 10), [3, 4.4, 2.4], ICE, (t) => ICE[t.x < -0.5 && t.y > 0.6 ? 3 : t.f > 0.7 ? 2 : 1], { m, group: g + 18 });
  for (const s of pair) p.orb(at(s * 11.6, 14, 6), [2.4, 2.8, 2], FLAME, (t) => FLAME[t.f > 0.8 ? 3 : 2], { m, group: g + 18 });
}

/**
 * Ein Aschekönig auf seinem Thron, fast viermal so hoch wie ein Mensch.
 * kind 0: das Schwert über den Knien, 1: eine Schale in den Händen, 2: der Kopf liegt ihm zu Füßen
 */
function koenig(kind: number): Pix {
  const W = 184,
    H = 256;
  const p = new Bildwerk();
  const S = glutstein(50 + kind);
  const robe = folds(5, 2 + kind, 0.12, S);
  // ---- Rückenlehne in drei Stufen, darauf ein Band aus Flammen; die Kanten sind bestoßen
  const wall: Skin = (t, w, up) => {
    // die Lehne steht im Schatten: davor hebt sich der König ab
    t.l -= 0.2;
    if (t.nz > 0.5 && w[1] < 196) {
      const x = Math.abs(w[0]);
      if (x > 54 && x < 68) t.l += Math.floor(x - 54) % 5 < 1 ? -0.2 : Math.floor(x - 54) % 5 === 1 ? 0.1 : 0;
    }
    return S(t, w, up);
  };
  const worn = (seed: number, hx: number, hy: number) => (x: number, y: number): boolean => hx - Math.abs(x) + hy - Math.abs(y) > 7 * cloud(x / 9 + 30, y / 9 + 30, 0, seed);
  tafel(p, [0, 104, -30], [73, 104, 8], KING, wall, { group: 1, edge: 3, clip: worn(1, 73, 104) });
  tafel(p, [0, 206, -33], [61, 26, 8], KING, wall, { group: 2, edge: 3, clip: worn(2, 61, 26) });
  tafel(p, [0, 232, -36], [45, 16, 8], KING, wall, { group: 3, edge: 3, clip: worn(3, 45, 16) });
  // im Giebel ein gemeißeltes Feuer
  for (let i = -3; i <= 3; i++) p.path([[i * 7, 222, -25], [i * 8 + 2 * Math.sin(i), 230, -25], [i * 7.4, 243 - Math.abs(i) * 3, -27]], [2, 0.6], KING, (t, w, up) => ((t.l += 0.08), S(t, w, up)), { group: 4, step: 4 });
  for (const s of pair) for (let i = 0; i < 6; i++) p.orb([s * 66, 42 + i * 25, -20], [4.4, 4.4, 2.4], KING, S, { group: 5 });
  // ---- Armlehnen: Pfeiler mit Löwenpranken, vorn ein Schild
  for (const s of pair) {
    tafel(p, [s * 71, 52, -4], [17, 54, 26], KING, S, { group: 6, edge: 2.4, clip: worn(6 + s, 17, 54) });
    tafel(p, [s * 71, 44, 21], [10, 36, 2.4], KING, (t, w, up) => {
      // eine Flamme, in den Stein gemeißelt: links dunkel, rechts hell
      const y = (w[1] - 18) / 48,
        x = w[0] - s * 71 - 1.8 * Math.sin(y * 7),
        h = 6.6 * Math.sin(Math.min(1, y * 0.9 + 0.12) * Math.PI) ** 0.7 * (1 - y * 0.35);
      t.l -= y > 0 && y < 1 && Math.abs(x) < h ? (Math.abs(x) > h - 1.4 ? (x < 0 ? 0.4 : -0.14) : 0.24) : 0.1;
      return S(t, w, up);
    }, { group: 7, edge: 1.6 });
    p.path([[s * 60, 106, 14], [s * 71, 110, 24], [s * 82, 106, 14]], [4, 4], KING, S, { group: 9, step: 4 });
  }
  tafel(p, [0, 72, -6], [58, 16, 20], KING, S, { group: 10 });
  // ---- Leib: Gewand in Falten, drei Lagen Kragen, Schulterplatten
  p.orb([0, 118, 0], [42, 52, 22], KING, robe, { group: 20 });
  p.orb([0, 92, 6], [40, 26, 22], KING, robe, { group: 20 });
  for (let j = 0; j < 3; j++) for (const s of pair) p.path([[s * (46 - j * 7), 166 - j * 8, 6 + j], [s * (26 - j * 4), 148 - j * 9, 20 + j], [0, 132 - j * 10, 25 + j]], [4.6, 3.6], KING, (t, w, up) => (t.l += zig(t.y * 0.28) > 0.7 ? -0.14 : 0.04, S(t, w, up)), { group: 22 + j, step: 6 });
  p.orb([0, 112, 27], [5, 6, 3], BRASS, undefined, { group: 26 });
  p.orb([0, 112, 29.4], [2.6, 3.4, 2], ICE, (t) => ICE[t.f > 0.7 ? 2 : 1], { group: 27 });
  for (const s of pair) {
    p.orb([s * 41, 158, 0], [20, 18, 18], KING, S, { group: 30 + s });
    for (let i = 0; i < 3; i++) p.path([[s * 30, 170 - i * 9, 13 - i], [s * 46, 169 - i * 10, 14], [s * 60, 158 - i * 9, 4]], [2.4, 1.8], KING, S, { group: 32 + i + s * 4, step: 4 });
    // ---- Oberarm, Unterarm mit Schiene, die Hand umklammert den Löwenkopf
    p.bar([s * 50, 150, 2], [s * 62, 110, 8], 13, 10.6, KING, robe, { group: 40 + s });
    if (kind === 1) {
      p.bar([s * 62, 110, 8], [s * 28, 98, 38], 10, 7, KING, S, { group: 42 + s });
      for (let i = 0; i < 4; i++) p.path([[s * 24, 104 - i * 3, 40], [s * 20, 101 - i * 3.4, 47], [s * 13, 97 - i * 3, 50]], [3.2, 2.2], KING, (t, w, up) => ((t.l += 0.06), S(t, w, up)), { group: 44 + i + s * 6, step: 3 });
    } else {
      p.bar([s * 62, 110, 8], [s * 70, 112, 26], 10, 8, KING, S, { group: 42 + s });
      for (let i = 0; i < 4; i++) p.path([[s * (62 + i * 5.2), 116, 27], [s * (62 + i * 5.4), 113, 37 - Math.abs(i - 1.5)], [s * (62.4 + i * 5.2), 101 - (i & 1) * 2, 36 - Math.abs(i - 1.5)]], [3.4, 2.3], KING, (t, w, up) => ((t.l += 0.06), S(t, w, up)), { group: 44 + i + s * 6, step: 4 });
      p.path([[s * 57, 114, 24], [s * 53, 108, 33], [s * 55, 101, 36]], [3.2, 2.2], KING, S, { group: 49 + s * 6, step: 3 });
      p.orb([s * 68, 116, 28], [7, 1.8, 3], BRASS, undefined, { group: 58 + s });
    }
    // ---- Knie: das Gewand spannt sich darüber und fällt in Bahnen
    const x = s * 28;
    p.path([[s * 22, 88, 4], [s * 26, 80, 26], [x, 70, 42], [x, 56, 46]], [17, 14], KING, robe, { group: 60 + s, step: 5 });
    // die Falten laufen vom Schoß über das Knie bis auf den Boden
    for (let i = -3; i <= 3; i++) {
      const a = (i / 3) * 1.3,
        q = Math.sin(a),
        c = Math.cos(a);
      p.path([[s * 20 + q * 13, 92 + c * 6, 6 + c * 6], [x + q * 15, 80 + c * 4, 30 + c * 10], [x + q * 17, 66, 42 + c * 13], [x + q * 18, 40, 42 + c * 14], [x + q * 22, 10, 41 + c * 15]], (t) => (i & 1 ? 3 : 4.4) + (t > 0.5 ? (t - 0.5) * 7 : 0), KING, S, { group: 62 + ((i + 8) & 1) + s * 3, step: 4 });
    }
    // der Schuh, spitz und beschlagen
    p.path([[x, 10, 50], [x + s * 2, 8, 64], [x + s * 3, 5, 74]], [10, 4], KING, S, { group: 70 + s, step: 4 });
    p.path([[x - 9, 9, 58], [x, 15, 63], [x + 9, 9, 58]], [1.8, 1.8], BRASS, undefined, { group: 72 + s, step: 3 });
  }
  // ---- Schurz mit dem Zeichen des Feuers
  for (let i = -2; i <= 2; i++) p.path([[i * 7, 96, 22], [i * 5.4, 76, 44 - Math.abs(i) * 2], [i * 4.6, 50, 58 - Math.abs(i)], [i * 4.6, 6, 60]], [5, 4.4], KING, robe, { group: 80 + ((i + 4) & 1) * 0.5, step: 5 });
  tafel(p, [0, 42, 70], [12, 34, 2], KING, (t, w, up) => {
    const y = (w[1] - 24) / 34;
    if (y > 0 && y < 1) {
      const x = Math.abs(w[0] - 1.6 * Math.sin(y * 7));
      const h = 6.4 * Math.sin(Math.min(1, y * 0.9 + 0.12) * Math.PI) ** 0.7 * (1 - y * 0.4);
      if (x < h) return HEAT[x < h * 0.34 && y < 0.6 ? 4 : x < h * 0.7 ? 3 : 2];
      if (x < h + 1.4) t.l -= 0.24;
    }
    return S(t, w, up);
  }, { group: 81, clip: (x, y) => y > -34 + Math.abs(x) * 0.5 });
  // ---- der Kopf – oder was davon übrig ist
  if (kind === 2) {
    p.path([[0, 158, 0], [0, 168, 3]], [17, 13], KING, S, { group: 90, step: 3 });
    for (let i = 0; i < 13; i++) {
      // Bruchkante: schartig, darin steht die Glut
      const a = (i / 13) * TAU;
      p.path([[Math.sin(a) * 12, 168, 4 + Math.cos(a) * 11], [Math.sin(a) * 13, 176 + (Math.cos(a) > 0.2 ? 0 : 15 * cloud(i * 1.9, 3)), 4 + Math.cos(a) * 12]], [3.8, 0.8], KING, S, { group: 91 + i });
    }
    p.orb([0, 175, 5], [12, 9, 10], HEAT, (_t, w) => HEAT[Math.min(4, 1 + Math.floor(cloud(w[0] / 3, w[1] / 3, 0, 8) * 4))], { group: 110 });
    haupt(p, rot(-24, 8, 76), [14, 24, 84], glutstein(71), false, 120, 0.5);
  } else haupt(p, rot(0, 8, 0), [0, 192, 22], S, true, 120);
  // ---- Schwert über den Knien
  if (kind === 0) {
    const a: V3 = [-78, 79, 64],
      b: V3 = [80, 84, 62];
    const fe = iron(7, RUST, 0.34);
    p.orb(a, [5, 5, 5], BRASS, undefined, { group: 200 });
    p.bar(add(a, [4, 0, 0]), mix(a, b, 0.17), 3, 3, CLOTH, (t) => void (t.l += zig(t.y * 0.6) * 0.18), { group: 201 });
    p.path([[mix(a, b, 0.19)[0] - 2, 97, 66], mix(a, b, 0.19), [mix(a, b, 0.19)[0] - 2, 63, 66]], [3, 3], BRASS, undefined, { group: 202, step: 3 });
    p.slab(mix(a, b, 0.6), [6, 64, 1.8], IRON, (t, w, up) => {
      if (Math.abs(t.x) < 1.2) return t.y % 13 < 7 && t.y > -50 && t.y < 40 ? HEAT[2] : IRON[1];
      t.l = t.x < 0 ? 0.84 : 0.5;
      if (up < -0.4) t.l = 0.4;
      return fe(t, w, up);
    }, { m: along(a, b, [0, 0.3, 1]), group: 203, clip: (x, y) => y < 64 - Math.abs(x) * 2.4 && !(x > 4 && y > 12 && y < 18) });
  }
  if (kind === 1) {
    p.lathe(rot(0, 0, 0), [0, 0, 0], [0, 108, 48], [[0, 27], [-6, 26], [-13, 20], [-18, 10], [-20, 5]].map(([y, r]) => [y, r] as [number, number]), BRASS, { group: 210 });
    p.orb([0, 97, 48], [26, 13, 15], BRASS, (t) => (Math.abs(t.y - 6) < 1 ? void (t.l -= 0.3) : zig(Math.atan2(t.x, t.z) * 5) > 0.5 && t.y < 4 ? void (t.l -= 0.12) : undefined), { group: 210, clip: (_x, y) => y < 10 });
    p.orb([0, 107, 48], [25, 2, 14], FLAME, (t) => FLAME[Math.min(4, 1 + Math.floor(cloud(t.x / 3, t.z / 3, 0, 3) * 4))], { group: 211 });
    p.path(Array.from({ length: 19 }, (_, i): V3 => [Math.sin((i / 18) * TAU) * 26, 107.4, 48 + Math.cos((i / 18) * TAU) * 15]), [1.7, 1.7], BRASS, (t) => void (t.l += 0.12), { group: 212, step: 1 });
  }
  return plate(p, W, H, { tilt: 3, ay: H + 2 });
}

/** Wächter am Fuß der Freitreppe: in Eisen gehüllt, die Hände auf dem Knauf des Schwerts */
function waechter(): Pix {
  const W = 128,
    H = 236;
  const p = new Bildwerk();
  const S = glutstein(81);
  // ---- Umhang in schweren Bahnen, dahinter ist es dunkel
  p.orb([0, 80, -14], [50, 90, 12], KING, (t) => void (t.l = 0.1), { group: 1 });
  gown(p, 158, 0, [34, 16], [54, 24], 15, S, 3, KING);
  // ---- Rock, Brustplatte mit Grat, Gürtel
  gown(p, 104, 2, [22, 16], [28, 24], 9, S, 7, KING);
  p.orb([0, 132, 8], [27, 36, 20], KING, (t, w, up) => {
    if (Math.abs(w[0]) < 1.2) t.l += 0.2;
    else if (Math.abs(((w[1] - Math.abs(w[0]) * 0.5 + 60) % 13) - 6) < 1) t.l -= 0.2;
    return S(t, w, up);
  }, { group: 60 });
  p.path([[-24, 104, 14], [0, 100, 29], [24, 104, 14]], [4, 4], KING, S, { group: 61, step: 5 });
  for (let i = -3; i <= 3; i++) p.orb([i * 6.4, 101 + Math.abs(i) * 0.8, 30 - Math.abs(i) * 2], [2, 2.6, 1.6], BRASS, undefined, { group: 62 });
  for (const s of pair) {
    // ---- Schulterplatten: drei Lagen mit Nieten, darunter der Arm
    for (let j = 2; j >= 0; j--) p.orb([s * (33 + j * 2.4), 157 - j * 10, 6], [22 - j * 2, 15 - j, 18], KING, (t, w, up) => (t.y < -7 + j ? void (t.l -= 0.2) : S(t, w, up)), { group: 70 + j + s * 4 });
    for (let i = 0; i < 4; i++) p.orb([s * (20 + i * 9), 152 - i * i * 0.9, 24 - i * 2.4], [1.7, 1.7, 1.4], BRASS, undefined, { group: 76 });
    p.path([[s * 36, 142, 6], [s * 34, 118, 18], [s * 24, 110, 28]], [11, 9], KING, S, { group: 80 + s, step: 4 });
    p.path([[s * 26, 112, 27], [s * 14, 112, 38], [s * 6, 114, 43]], [9, 6.4], KING, (t, w, up) => (zig(t.y * 0.4) > 0.6 ? void (t.l -= 0.16) : S(t, w, up)), { group: 82 + s, step: 4 });
    for (let i = 0; i < 4; i++) p.path([[s * 9, 119 - i * 4.4 - (s > 0 ? 0 : 3), 45], [s * 2, 120 - i * 4.4 - (s > 0 ? 0 : 3), 51], [s * -5, 118 - i * 4.4 - (s > 0 ? 0 : 3), 48]], [2.9, 2.2], KING, (t, w, up) => ((t.l += 0.06), S(t, w, up)), { group: 90 + i + (s > 0 ? 5 : 0), step: 3 });
  }
  // ---- Helm: ein Grat, der Sehschlitz glüht, unten Atemlöcher; Hörner
  p.bar([0, 160, 4], [0, 174, 8], 14, 13, KING, (t) => void (t.l -= 0.2), { group: 100 });
  p.path([[0, 190, 8], [0, 206, 8], [0, 222, 4]], [18.4, 7], KING, S, { group: 101, step: 3 });
  p.path([[0, 202, 11], [0, 184, 15], [0, 166, 17]], [17.4, 10], KING, (t, w, up) => {
    const y = w[1],
      x = Math.abs(w[0]);
    if (y > 175 && y < 184 && x > 3 && x < 12 && zig(x * 0.62) > 0.3 && t.nz > 0) return VOID;
    return S(t, w, up);
  }, { group: 101, step: 5 });
  p.path([[0, 230, 3], [0, 214, 19], [0, 197, 29], [0, 168, 27]], [2.6, 2], KING, (t, w, up) => ((t.l += 0.14), S(t, w, up)), { group: 102, step: 5 });
  for (const s of pair) {
    p.path([[s * 2.6, 191, 29], [s * 9, 193, 26.4], [s * 16, 196, 17]], [3.4, 2.6], DARK, black, { group: 103, step: 4 });
    p.path([[s * 4.6, 191.4, 31], [s * 9, 193, 29], [s * 13, 194.6, 24]], [1.6, 1.1], FLAME, (t) => FLAME[t.f > 0.7 ? 4 : t.f > 0.4 ? 3 : 1], { group: 104, step: 3 });
    p.path([[s * 2, 199, 30], [s * 10, 201, 26], [s * 18, 204, 14]], [2.4, 2], KING, (t, w, up) => ((t.l += 0.1), S(t, w, up)), { group: 105, step: 4 });
    p.path([[s * 12, 202, 4], [s * 20, 209, 0], [s * 27, 220, -2], [s * 32, 235, -2]], [6.6, 0.8], KING, (t, w, up) => (zig(w[1] * 0.36 + Math.abs(w[0]) * 0.2) > 0.6 ? void (t.l -= 0.18) : S(t, w, up)), { group: 107 + s, step: 5 });
  }
  // ---- das Schwert: Knauf, Parierstange, die Klinge steht auf der Stufe
  p.orb([0, 127, 46], [6.4, 6.4, 6], KING, S, { group: 110 });
  p.path([[-25, 93, 46], [0, 97, 48], [25, 93, 46]], [4.4, 4.4], KING, S, { group: 111, step: 5 });
  for (const s of pair) p.orb([s * 26, 92.6, 46], [4.6, 5.4, 4.6], KING, S, { group: 112 });
  p.slab([0, 46, 47], [7.4, 48, 3], KING, (t, w, up) => {
    const x = Math.abs(t.x);
    if (x < 1.7) return zig(w[1] * 0.17) > -0.1 && w[1] > 16 && w[1] < 86 ? HEAT[x < 0.8 ? 3 : 2] : KING[1];
    t.l = t.x < 0 ? 0.76 : 0.42;
    return S(t, w, up);
  }, { group: 113, clip: (x, y) => y > -48 + Math.abs(x) * 1.7 && !(x < -5 && y > -8 && y < -2) });
  return plate(p, W, H, { tilt: 3, ay: H + 1 });
}

/** Der leere Thron: Klingen aus Obsidian, in Messing gefasst */
function thron(): Pix {
  const W = 224,
    H = 264;
  const p = new Bildwerk();
  /** Obsidian: glasig, muschelig gebrochen – harte Glanzkanten statt Körnung */
  const glas: Skin = (t, w, up) => {
    const n = cloud(w[0] / 9 + w[1] / 21, w[1] / 13, w[2] / 9, 91);
    const e = Math.abs(((n * 5) % 1) - 0.5);
    if (e < 0.045) t.l += 0.18;
    else if (e > 0.42) t.l -= 0.1;
    if (up < -0.4) {
      t.ramp = KING_WARM;
      t.l = 0.3 + (-up - 0.4) * 0.8;
    }
  };
  // ---- der Fächer: elf Klingen, jede mit Grat und Hohlschliff
  for (let k = 5; k >= 0; k--) for (const s of k ? pair : [1]) {
    const a = s * k * 0.155,
      l = 236 - k * 24;
    const b: V3 = [s * k * 10, 56, -20 - k * 3];
    const e: V3 = [Math.sin(a) * l, 60 + Math.cos(a) * l - 34, -24 - k * 3];
    const m = along(b, e, [0, 0, 1]);
    const L = Math.hypot(...sub(e, b)) / 2;
    p.slab(mix(b, e, 0.5), [15, L, 3], OBSIDIAN, (t, w) => {
      const x = t.x + 0.6 * Math.sin(t.y * 0.1);
      const u = (t.y + L) / (2 * L);
      const half = u < 0.62 ? 10 + 5 * (u / 0.62) : 15 * (1 - (u - 0.62) / 0.38);
      t.l = x < -half + 1.6 ? 0.95 : x < -1 ? 0.62 - 0.02 * (x + half) : x < 1 ? 0.9 : x > half - 1.6 ? 0.16 : 0.34;
      glas(t, w, 0);
      if (u > 0.8 && cloud(w[0] / 4, w[1] / 4, 0, 90 + k) > 0.74) t.l += 0.2;
    }, { m, group: 10 + k * 2 + (s > 0 ? 0 : 1), clip: (x, y) => {
      const u = (y + L) / (2 * L);
      const half = u < 0.62 ? 10 + 5 * (u / 0.62) : 15 * (1 - (u - 0.62) / 0.38);
      return Math.abs(x) < half && !(k === 3 && s > 0 && x > 5 && u > 0.6 && u < 0.66) && Math.abs(x) < half - 2.6 * Math.max(0, zig(y * 0.09 + k) - 0.9) * 10;
    } });
    // Messing an der Wurzel jeder Klinge
    if (k) p.path([add(b, turn(m, [-10, 30, 4])), add(b, turn(m, [0, 27, 6])), add(b, turn(m, [10, 30, 4]))], [2, 2], BRASS, undefined, { group: 40 + k, step: 3 });
  }
  // ---- Lehne: ein Rahmen, darin das Polster mit Knöpfen
  p.slab([0, 126, -4], [50, 58, 6], OBSIDIAN, glas, { group: 50, clip: (x, y) => y < 58 - Math.max(0, Math.abs(x) - 4) * 0.62 });
  p.orb([0, 114, 0], [35, 41, 10], CLOTH, (t, w) => {
    const u = (w[0] + w[1] * 0.9 + 400) / 16,
      v = (w[0] - w[1] * 0.9 + 400) / 16;
    const du = Math.abs((u % 1) - 0.5),
      dv = Math.abs((v % 1) - 0.5);
    if (du > 0.42 && dv > 0.42) return BRASS[du + dv > 0.94 ? 4 : 3];
    if (du > 0.45 || dv > 0.45) t.l -= 0.3;
    else t.l += 0.16 - (du + dv) * 0.24;
    if (cloud(w[0] / 6, w[1] / 9, 0, 9) > 0.74) t.l -= 0.16;
  }, { group: 51 });
  p.path(Array.from({ length: 25 }, (_, i): V3 => [Math.sin((i / 24) * TAU) * 36, 114 + Math.cos((i / 24) * TAU) * 42, 3]), [2.6, 2.6], BRASS, (t) => void (t.l += zig(t.y * 0.4) * 0.08), { group: 52, step: 1 });
  p.orb([0, 164, 6], [10, 10, 5], BRASS, (t) => void (t.l += zig(Math.atan2(t.x, t.y) * 5) > 0.4 ? 0.1 : -0.12), { group: 53 });
  p.orb([0, 164, 10], [5.6, 5.6, 4], ICE, (t) => ICE[t.x < -1 && t.y > 1.4 ? 3 : t.f > 0.86 ? 2 : t.f > 0.5 ? 1 : 0], { group: 54 });
  // ---- Sitz, Armlehnen, Stufen
  tafel(p, [0, 62, 10], [62, 18, 22], OBSIDIAN, glas, { group: 60, edge: 2.4 });
  p.path([[-60, 81, 32], [0, 80, 34], [60, 81, 32]], [2.6, 2.6], BRASS, (t) => void (t.l += 0.1), { group: 61, step: 6 });
  p.orb([0, 82, 14], [52, 6, 20], CLOTH, (t, w) => void (t.l += zig(w[0] * 0.12) * 0.1), { group: 62 });
  for (let i = -5; i <= 5; i++) p.path([[i * 9, 46, 33], [i * 9 + 1.6, 55, 34], [i * 9, 66, 33]], [2.2, 0.6], BRASS, (t) => void (t.l -= 0.06), { group: 63, step: 3 });
  for (const s of pair) {
    tafel(p, [s * 66, 56, 12], [14, 56, 26], OBSIDIAN, glas, { group: 64 + s, edge: 2.4 });
    tafel(p, [s * 66, 48, 38], [8, 34, 1.6], OBSIDIAN, (t, w) => {
      t.l -= 0.1;
      // eine Flamme in Messing eingelegt
      const y = (w[1] - 22) / 48,
        x = Math.abs(w[0] - s * 66 - 1.4 * Math.sin(y * 7));
      if (y > 0 && y < 1 && x < 4.6 * Math.sin(Math.min(1, y * 0.9 + 0.1) * Math.PI) * (1 - y * 0.3)) return BRASS[x < 1.2 ? 4 : 2];
      return glas(t, w, 0);
    }, { group: 67 + s, edge: 1.4 });
    p.orb([s * 66, 114, 30], [13, 12, 12], BRASS, (t) => {
      // ein Löwenkopf ist zu viel gesagt: eine Kugel mit Rippen
      if (Math.abs(((Math.atan2(t.x, t.y) / TAU) * 12 + 40) % 1 - 0.5) < 0.1) t.l -= 0.24;
    }, { group: 70 + s });
    p.orb([s * 66, 114, 41], [4.4, 4.4, 3], FLAME, (t) => FLAME[t.f > 0.84 ? 4 : t.f > 0.5 ? 3 : 2], { group: 72 + s });
  }
  tafel(p, [0, 20, 22], [54, 22, 24], OBSIDIAN, glas, { group: 80, edge: 2.4 });
  for (const y of [10, 22, 34]) p.path([[-46, y, 47], [46, y, 47]], [1.2, 1.2], OBSIDIAN, (t) => void (t.l = 0.94), { group: 81 });
  return plate(p, W, H, { tilt: 3, ay: H + 1 });
}

/** Liegefigur auf dem Deckel eines Sarkophags, von der Seite: Kissen, Krone, gefaltete Hände, das Schwert auf der Brust */
function liegend(): Pix {
  const p = new Bildwerk();
  const S = glutstein(95, { cracks: 0.9 });
  tafel(p, [0, 3.6, 0], [62, 4, 14], KING, S, { group: 1, edge: 1 });
  for (const x of [-54, -40]) p.orb([x, 11, 0], [9, 5.4, 12], KING, S, { group: 2 });
  for (const s of pair) p.orb([-58, 9 + s * 3, 11], [1.6, 1.6, 1.6], KING, S, { group: 3 });
  // Kopf: Profil mit Nase, Bart, der Reif steht zur Seite ab
  p.orb([-41, 22, 1], [10, 8, 8], KING, S, { group: 10 });
  p.path([[-37, 27, 6], [-34, 31, 5], [-32, 27.6, 6]], [1.6, 1.4], KING, S, { group: 11, step: 3 });
  p.orb([-39.6, 26, 7.4], [1.8, 1.2, 1], DARK, black, { group: 12 });
  for (let i = 0; i < 4; i++) p.path([[-33, 26 - i * 2.4, 6 - i * 0.4], [-25, 26 - i * 2, 8], [-17, 24 - i * 1.6, 8]], [2, 0.8], KING, (t, w, up) => (t.l += zig(w[0] * 0.6 + i) * 0.1, S(t, w, up)), { group: 13 + (i & 1), step: 3 });
  for (let i = 0; i < 4; i++) p.bar([-49, 15 + i * 4.4, 6 - Math.abs(i - 1.5)], [-59 + Math.abs(i - 1.5) * 2, 13.6 + i * 5.4, 6 - Math.abs(i - 1.5)], 2, 0.5, KING, S, { group: 16 });
  p.path([[-49, 13, 6], [-48.4, 21, 9], [-49, 29, 5]], [2, 2], BRASS, undefined, { group: 17, step: 3 });
  // Leib unter dem Gewand, die Falten laufen zu den Füßen
  p.path([[-26, 14, 0], [-6, 18, 0], [20, 15, 0], [48, 13, 0]], (t) => 10.6 - 3 * t, KING, (t, w, up) => {
    const f = Math.sin(w[1] * 1.1 + w[0] * 0.05 + 2 * cloud(w[0] / 20, w[1] / 6, 0, 4));
    t.l += f > 0.6 ? 0.12 : f < -0.6 ? -0.16 : 0;
    return S(t, w, up);
  }, { group: 20, step: 5 });
  p.path([[-24, 21, 9], [-12, 17, 12], [0, 24, 10]], [4.4, 3], KING, S, { group: 21, step: 4 });
  for (let i = 0; i < 4; i++) p.path([[-3, 25 - i * 1.6, 10], [2, 28 - i * 1.7, 11], [6, 26 - i * 1.6, 10]], [1.6, 1.1], KING, (t) => void (t.l += 0.12), { group: 22 + (i & 1), step: 3 });
  // Schwert, der Griff in den Händen
  p.bar([-8, 30, 5], [6, 28.4, 6], 1.5, 1.5, BRASS, (t) => void (t.l += zig(t.y * 0.8) * 0.16), { group: 30 });
  p.bar([5.4, 22, 9], [6.4, 34.6, 3], 1.7, 1.7, BRASS, undefined, { group: 31 });
  p.bar([7, 28, 7], [44, 20.6, 7], 1.9, 1.1, IRON, (t) => void (t.l += t.nx < 0 ? 0.2 : 0), { group: 32 });
  // Füße
  p.path([[46, 14, 4], [52, 22, 5], [55, 31, 5]], [6.4, 3], KING, S, { group: 40, step: 4 });
  return plate(p, 124, 40, { ay: 40 });
}

const MESSING: Skin = (t, w) => {
  const n = cloud(w[0] / 5, w[1] / 5, w[2] / 5, 97);
  t.l = t.l * 0.86 + (n > 0.68 ? 0.1 : n < 0.3 ? -0.12 : 0);
  // Grünspan und Ruß laufen herab
  if (cloud(w[0] / 2, w[1] / 13, 0, 98) > 0.74) t.l -= 0.2;
};

/** Totenmaske eines Königs, 60 × 72: hängt aus Messing getrieben an den Wänden und steht in Basalt gehauen im Fries (tiles/fein/krypta.ts). Unter den Lidern brennt es */
export function koenigsmaske(BRASS: Col[], B: Skin): Bildwerk {
  const p = new Bildwerk();
  const at = (x: number, y: number, z = 0): V3 => [2 * x - 30, 72 - 2 * y, z];
  p.orb(at(15, 20), [23, 28, 12], BRASS, B, { group: 1 });
  p.orb(at(15, 28, 3), [14, 13, 12], BRASS, B, { group: 1 });
  p.path([at(15, 14, 11), at(15, 19, 16), at(15, 23.4, 16)], [2.6, 3.8], BRASS, B, { group: 2, step: 3 });
  for (const s of pair) {
    p.orb(at(15 + s * 1.7, 23.6, 14), [2.4, 2, 2.4], BRASS, B, { group: 2 });
    p.path([at(15 + s * 1.6, 15.4, 12), at(15 + s * 5, 13.8, 12), at(15 + s * 9.6, 15, 7)], [2.8, 2], BRASS, (t, w, up) => ((t.l += 0.08), B(t, w, up)), { group: 3, step: 4 });
    p.orb(at(15 + s * 5, 18.6, 10), [5.4, 3.2, 4], DARK, black, { group: 4 });
    p.path([at(15 + s * 2.6, 19, 13.4), at(15 + s * 5, 18.4, 14.4), at(15 + s * 7.4, 18.6, 12)], [1.1, 0.9], FLAME, (t) => FLAME[t.f > 0.7 ? 4 : t.f > 0.4 ? 3 : 1], { group: 5, step: 3 });
    // geschlossene untere Lider, eine Träne aus Glut
    p.path([at(15 + s * 2.4, 20.6, 12), at(15 + s * 5, 21.2, 12.6), at(15 + s * 8, 20, 10)], [1.4, 1.2], BRASS, B, { group: 6, step: 3 });
    p.path([at(15 + s * 5.4, 21.8, 12.6), at(15 + s * 5.8, 25, 11.6)], [0.8, 0.6], FLAME, () => FLAME[1], { group: 7 });
    p.path([at(15 + s * 10, 20, 6), at(15 + s * 6.4, 23.4, 11), at(15 + s * 7, 28.6, 9)], [2.4, 1.8], BRASS, B, { group: 1, step: 4 });
  }
  p.path([at(10.4, 28.8, 12), at(15, 27.6, 15), at(19.6, 28.8, 12)], [1.4, 1.4], BRASS, B, { group: 8, step: 4 });
  p.path([at(11, 29.2, 12.4), at(15, 28.7, 14.4), at(19, 29.2, 12.4)], [1, 1], DARK, black, { group: 9, step: 4 });
  p.path([at(11.4, 30.2, 12), at(15, 30.4, 14), at(18.6, 30.2, 12)], [1.6, 1.6], BRASS, B, { group: 8, step: 4 });
  // ---- Zacken der Krone, das Band darunter mit Nieten
  for (let k = -2; k <= 2; k++) p.path([at(15 + k * 5, 11 + Math.abs(k) * 0.8, 6), at(15 + k * 5.3, 6 + Math.abs(k), 6), at(15 + k * 5.6, 1.4 + Math.abs(k) * 1.5, 4)], [4, 0.7], BRASS, (t, w, up) => (t.l += Math.abs(t.nx) < 0.2 ? 0.14 : 0, B(t, w, up)), { group: 10 + ((k + 4) & 1), step: 4 });
  p.path([at(3.6, 12.4, 3), at(15, 10.4, 12), at(26.4, 12.4, 3)], [3, 3], BRASS, (t, w, up) => (zig(w[0] * 0.3) > 0.8 ? void (t.l += 0.24) : B(t, w, up)), { group: 12, step: 6 });
  return p;
}

/** Urnen, wie man sie auf den Boden stellt: hoch, bauchig, zerbrochen */
function urne(kind: number): Pix {
  const W = 52,
    H = 76;
  const p = new Bildwerk();
  const R = [KING, BRASS, IRON][kind];
  const prof: [number, number][] = [
    [[0, 9], [3, 11], [6, 9.4], [24, 18], [38, 21], [50, 17], [57, 8.6], [62, 7.6], [66, 10.6], [70, 11.6]],
    [[0, 11], [3, 13], [7, 11], [20, 22], [30, 24], [40, 20], [48, 9.4], [55, 7.4], [58, 9.6], [60, 9]],
    [[0, 12], [3, 14], [6, 13], [16, 21], [28, 23], [38, 21], [48, 18]],
  ][kind] as [number, number][];
  const S = glutstein(110 + kind, { cracks: kind === 2 ? 2 : 1, warm: 0.5 });
  const top = prof[prof.length - 1][0];
  const jag = (x: number, z: number): number => 40 - 11 * cloud(Math.atan2(x, z) * 1.7 + 9, 2, 0, 5) - 7 * Math.abs(zig(Math.atan2(x, z) * 1.6));
  p.lathe(rot(0, 0, 0), [0, 0, 0], [0, 0, 0], prof, R, {
    group: 1,
    clip: kind === 2 ? (x, y, z) => y < jag(x, z) : undefined,
    tex: (t) => {
      if (t.t < 0) return R[t.y > 20 ? 1 : 0];
      const a = Math.atan2(t.x, t.z);
      if (kind === 2 && t.y > jag(t.x, t.z) - 1.6) return void (t.l = 0.9);
      // ein Band aus Glutzeichen, darüber und darunter eine Rille
      const mid = kind === 1 ? 26 : kind === 2 ? 17 : 31;
      const d = Math.abs(t.y - mid);
      if (d < 4) {
        const u = ((a / TAU) * 15 + 40) % 1;
        if (u < 0.34 || (u < 0.6 && Math.abs(d - 2 + (u - 0.34) * 6) < 0.9)) return HEAT[d < 2 ? 3 : 2];
        t.l -= 0.1;
      } else if (d < 5) t.l -= 0.24;
      else if (d < 6) t.l += 0.14;
      if (kind === 1) return void (t.l += Math.abs(((a / TAU) * 13 + 40) % 1 - 0.5) < 0.08 && t.y > 34 ? -0.2 : 0);
      return S(t, [t.x, t.y, t.z], 0) as Col | undefined;
    },
  });
  if (kind < 2) {
    p.orb([0, top - 0.6, 0], [prof[prof.length - 1][1] - 1.4, 1.4, prof[prof.length - 1][1] - 1.4], DARK, black, { group: 2 });
    p.path(Array.from({ length: 17 }, (_, i): V3 => [Math.sin((i / 16) * TAU) * prof[prof.length - 1][1], top, Math.cos((i / 16) * TAU) * prof[prof.length - 1][1]]), [1.6, 1.6], R, (t) => void (t.l += 0.12), { group: 3, step: 1 });
    // zwei Henkel
    if (!kind) for (const s of pair) p.path([[s * 9, 62, 0], [s * 17, 61, 1], [s * 18, 52, 1], [s * 15, 47, 1]], [2, 2], R, S, { group: 4, step: 4 });
  } else {
    p.orb([0, 24, 0], [17, 5, 17], ASH, (t, w) => (cloud(w[0] / 2, w[2] / 2, 0, 6) > 0.7 ? HEAT[1] : void (t.l += cloud(w[0] / 3, w[2] / 3, 0, 7) - 0.5)), { group: 2 });
    for (const [x, z, a] of [[-17, 14, 20], [15, 16, -40], [20, 8, 70]]) p.slab([x, 2, z], [4, 3, 1], R, S, { m: rot(a, 60, 20), group: 10 + x });
  }
  return plate(p, W, H, { tilt: 8, ay: H - 5 });
}

/** Aschehaufen, in dem es noch glimmt; kind 1 mit einem Schwert darin */
function asche(kind: number): Pix {
  const W = 92,
    H = kind ? 92 : 36;
  const p = new Bildwerk();
  const rng = mulberry32(120 + kind);
  if (kind) {
    const fe = iron(12, RUST, 0.4);
    const a: V3 = [12, 6, 0],
      b: V3 = [-3, 64, 0];
    const m = along(a, b, [0.2, 0, 1]);
    p.slab(mix(a, b, 0.5), [4.4, 30, 1.6], IRON, (t, w, up) => {
      if (Math.abs(t.x) < 0.9) return IRON[1];
      if (w[1] < 30 && cloud(w[0] / 2, w[1] / 4, 0, 3) > 0.62 - (30 - w[1]) / 80) return HEAT[w[1] < 20 ? 2 : 1];
      t.l = t.x < 0 ? 0.92 : 0.5;
      return fe(t, w, up);
    }, { m, group: 1, clip: (x, y) => !(x > 2.4 && y > 6 && y < 10) });
    p.path([add(b, [-13, -4, 1]), add(b, [0, 1, 2]), add(b, [13, 3, 1])], [2.2, 2.2], BRASS, undefined, { group: 2, step: 4 });
    p.bar(add(b, [-0.4, 1, 0]), add(b, [-4.6, 19, 0]), 2.2, 2, CLOTH, (t) => void (t.l += zig(t.y * 0.7 + t.x * 0.4) * 0.2 + 0.1), { group: 3 });
    p.orb(add(b, [-5.4, 21.6, 0]), [3.8, 3.8, 3.6], BRASS, undefined, { group: 4 });
  }
  const glow: Skin = (t, w, up) => {
    const n = cloud(w[0] / 3, w[1] / 2.4, w[2] / 3, 13);
    t.l = t.l * 0.8 - 0.1 + (n - 0.5) * 0.3;
    const v = Math.abs(cloud(w[0] / 6, w[1] / 4, w[2] / 6, 14) - 0.5);
    if (v < 0.022 && cloud(w[0] / 7, w[1] / 7, 0, 15) > 0.45 && up < 0.8) return HEAT[v < 0.008 ? 3 : cloud(w[0] / 5, 1, 0, 2) > 0.5 ? 2 : 1];
  };
  p.orb([-1, 0, 0], [28, 25, 14], ASH, glow, { group: 10 });
  p.orb([-14, 0, 6], [26, 13, 12], ASH, glow, { group: 11 });
  p.orb([16, 0, 5], [27, 14, 12], ASH, glow, { group: 12 });
  for (let i = 0; i < 9; i++) p.orb([(i - 4) * 9.6 + rng() * 4, 0, 14 + rng() * 5], [7, 3 + rng() * 3, 5], ASH, glow, { group: 13 + i });
  // was nicht verbrannt ist: ein paar Splitter
  for (let i = 0; i < 4; i++) {
    const x = -26 + i * 16 + rng() * 6;
    p.bar([x, 4 + rng() * 5, 14], [x + 6 * (rng() - 0.3), 11 + rng() * 5, 15], 1.2, 0.6, ASH, (t) => void (t.l += 0.34), { group: 30 + i });
  }
  const o = plate(p, W, H, { ay: H - 1 });
  o.outline(OUT);
  return o;
}

/** Glutechse von der Seite: 0 ruht, 1 reckt den Kopf, 2/3 läuft, 4 taucht ein */
function echse(k: number): Pix {
  const p = new Bildwerk();
  const run = k === 2 || k === 3,
    wave = k === 3 ? -1 : 1;
  const amp = run ? 3.4 * wave : 2;
  /** Schuppen in Reihen, zwischen denen am Bauch die Glut durchscheint */
  const scale: Skin = (t, w, up) => {
    const a = Math.atan2(t.nx, t.nz);
    const u = ((w[0] / 2.3 + (Math.floor(a * 2.4) & 1) * 0.5 + 40) % 1) - 0.5;
    if (Math.abs(u) < 0.14) t.l -= 0.14;
    else if (u > 0.2 && t.l > 0.5) t.l += 0.1;
    if (up < -0.1 && cloud(w[0] / 3, w[1] / 1.6, w[2], 6) > 0.6) return FLAME[up < -0.4 ? 2 : 1];
  };
  // Schwanz und Leib schlängeln sich
  const spine: V3[] = Array.from({ length: 13 }, (_, i): V3 => {
    const t = i / 12;
    return [-30 + t * 50, 7.6 + (k === 1 ? 4 * t ** 4 : 0) - (k === 4 ? 2 * t : 0) - (1 - t) * 4.4, Math.sin(t * 6.4 * (run ? 1.1 : 0.8)) * amp * (1.2 - t)];
  });
  const thick = (t: number): number => 0.7 + 4.7 * Math.sin(Math.min(1, t * 1.12) * 1.95) ** 1.3;
  p.path(spine, thick, ECHSE, scale, { group: 1, step: 2 });
  // ---- Kamm: glühende Dornen den Rücken entlang
  for (let i = 1; i < 12; i++) {
    const c = spine[i],
      r = thick(i / 12);
    p.path([add(c, [0, r * 0.8, 0]), add(c, [-1.2, r + 2.4 - Math.abs(i - 7) * 0.12, 0])], [1.1, 0.4], FLAME, (t) => FLAME[t.t > 0.6 ? 1 : i > 7 ? 3 : 2], { group: 2 });
  }
  // ---- Kopf: flach, mit Wangen, das Maul ein Spalt
  const n = spine[12],
    hc = add(n, k === 1 ? [6, 6, 0] : k === 4 ? [6.4, -3.4, 0] : [6.6, 0.6, 0]);
  const m = rot(0, 0, k === 1 ? 14 : k === 4 ? -24 : 0);
  p.bar(n, hc, 4, 3.6, ECHSE, scale, { group: 1 });
  p.orb(hc, [5.4, 3.8, 4.2], ECHSE, scale, { m, group: 3 });
  p.orb(add(hc, turn(m, [4.4, -0.9, 0])), [4, 2.2, 3], ECHSE, scale, { m, group: 3 });
  p.path([add(hc, turn(m, [8, -1.6, 2])), add(hc, turn(m, [4, -2, 3.4])), add(hc, turn(m, [0.4, -1.4, 4.2]))], [0.5, 0.5], DARK, black, { group: 4, step: 2 });
  p.orb(add(hc, turn(m, [1.6, 1.4, 3.4])), [1.5, 1.2, 1], FLAME, (t) => FLAME[Math.abs(t.x) < 0.4 ? 1 : 4], { m, group: 5 });
  p.path([add(hc, turn(m, [-0.6, 2.8, 3])), add(hc, turn(m, [3.4, 2.4, 2.6]))], [0.9, 0.7], ECHSE, (t) => void (t.l += 0.2), { group: 6 });
  // ---- Beine: vier, mit gespreizten Zehen
  const legs: [number, number, number][] = run ? [[4, -4 * wave, 1], [10, 4 * wave, 1], [5, 4 * wave, -1], [10, -4 * wave, -1]] : [[4, -2, 1], [10, 2, 1], [5, 3, -1], [10, -3, -1]];
  for (const [i, d, s] of legs) {
    const c = spine[i];
    const kn = add(c, [d * 0.4 - 1, 0.4, s * 6]),
      f: V3 = [c[0] + d, 0.6, c[2] + s * 7.4];
    p.path([add(c, [0, -0.4, s * 2]), kn, f], [2, 1.1], ECHSE, scale, { group: 10 + i + s, step: 3 });
    for (let j = -1; j < 2; j++) p.bar(f, add(f, [2.6 - Math.abs(j) * 0.6, -0.4, j * 1.6 + s * 0.6]), 0.8, 0.4, ECHSE, (t) => void (t.l += 0.14), { group: 14 + i + s });
  }
  return plate(p, 68, 36, { tilt: 14, ax: 33, ay: 31 });
}

export const kryptaDeko: Deko = {
  ...Object.fromEntries([0, 1, 2].map((k) => ['kr_koenig' + k, () => koenig(k)])),
  kr_waechter: waechter,
  kr_thron: thron,
  kr_liegend: liegend,
  kr_maske: () => plate(koenigsmaske(BRASS, MESSING), 60, 72),
  ...Object.fromEntries([0, 1, 2].map((k) => ['kr_urne' + k, () => urne(k)])),
  kr_asche0: () => asche(0),
  kr_asche1: () => asche(1),
  ...Object.fromEntries([0, 1, 2, 3, 4].map((k) => ['kr_echse' + k, () => echse(k)])),
};
