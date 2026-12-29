// Kulisse des Klosterhofs in voller Feinheit: der trauernde Engel, der Mönch mit der Laterne, Wasserspeier und Speikopf, die alten Bäume,
// Rosen, Efeu und Gras, die Gräber – und die Raben. Fenster, Türme und Leuchter stehen in art/kloster.ts.
import { hex, Pix, ramp, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { BARK, EYE, FLAME, GLASS, IRON, LEAF, OUT, PLUME, ROSE, STONE, TURF } from '../kloster';
import { astloch, geaest } from './gewaechs';
import { add, along, Bildwerk, cloud, folds, iron, leaf, mix, mul, norm, plate, rot, stalk, stone, sub, TAU, turn, zig, type Deko, type Skin, type V3 } from './werkzeug';

const VOID: Col = hex('#07050c');
const GREY = STONE;
const DARK: Col[] = [VOID, VOID];
const black: Skin = () => VOID;
/** frisch gebrochener Stein: heller als der verwitterte */
const FRESH = ramp('#3a3249', '#6a5f82', '#9b90b3', '#c9c0da', '#ece6f4');
const RUST = ramp('#150d12', '#29171b', '#472524', '#6c3a2c', '#94583c');
/** Moos auf Stein: dunkler und kälter als Laub */
const MOSS = ramp('#0f2220', '#1a3a33', '#2a5646', '#40755a', '#64997a');
const pair = [1, -1] as const;

// ---------------------------------------------------------------- Standbilder

/** Ein langes Gewand: Faltenbahnen von der Taille bis zum Saum. (wx, wz) oben, (hx, hz) unten = halbe Breite und Tiefe */
export function gown(p: Bildwerk, top: number, foot: number, [wx, wz]: number[], [hx, hz]: number[], n: number, skin: Skin, seed: number, STONE: Col[] = GREY): void {
  p.orb([0, (top + foot) / 2, -4], [(wx + hx) * 0.44, (top - foot) * 0.56, 6], STONE, (s) => void (s.l = 0.06));
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * 3.7 + 0.1 * Math.sin(i * 2.3 + seed);
    const deep = i & 1 ? 0.86 : 1;
    const A: V3 = [Math.sin(a) * wx, top, Math.cos(a) * wz * deep],
      B: V3 = [Math.sin(a) * hx, foot, Math.cos(a) * hz * deep];
    const M = add(mix(A, B, 0.55), [0, 0, 1.6]);
    M[0] = M[0] * 0.95 + Math.sin(i * 1.7 + seed) * 1.2;
    const r = (hx * 3.7) / n;
    p.path([A, M, B], [r * 0.42, r * (i & 1 ? 0.62 : 0.72)], STONE, skin, { group: 200 + i, step: 3 });
    // der Saum schlägt um und liegt auf
    p.orb(add(B, [0, -0.6, 0.6]), [r * 0.86, 2, r * 0.8], STONE, skin, { group: 200 + i });
  }
}

/** Trauernder Engel, die Hände vor dem Gesicht; ein Flügel ist abgebrochen */
function engel(): Pix {
  const p = new Bildwerk();
  const S = stone(61, { moss: MOSS, high: 52, cracks: 1 });
  const cloth = folds(3, 2, 0.1, S);
  // ---- Flügel: am Bug entlang drei Reihen Federn, jede mit Kiel und Fahne
  const feather = (s: number, a: V3, d: V3, L: number, w: number, group: number, snapped: boolean): void => {
    const b = add(a, mul(norm(d), L));
    const m = along(a, b, [s * 0.26, 0, 1]);
    p.orb(mix(a, b, 0.5), [w, L / 2 + 1, 1.5], STONE, (t, q, up) => {
      if (Math.abs(t.x) < 0.55) t.l -= 0.2;
      else {
        t.l += t.x * s > 0 ? 0.08 : -0.08;
        if ((((t.y - Math.abs(t.x) * 1.3) / 3.4 + 40) % 1) < 0.26) t.l -= 0.1;
      }
      if (snapped && t.y > L * 0.5 - 4 + 2 * zig(t.x)) {
        t.ramp = FRESH;
        t.l += 0.1;
        return;
      }
      return S(t, q, up);
    }, { m, group, clip: snapped ? (x, y) => y < L * 0.5 - 1.6 + 1.6 * zig(x * 0.9 + a[0]) : undefined });
  };
  for (const s of pair) {
    const broken = s > 0;
    const bow: V3[] = [[s * 7, 86, -7], [s * 13, 108, -9], [s * 27, 129, -10], [s * 43, 132, -11], [s * (broken ? 54 : 58), broken ? 122 : 118, -12]];
    const at = (t: number): V3 => {
      const k = t * (bow.length - 1),
        i = Math.min(bow.length - 2, Math.floor(k));
      return mix(bow[i], bow[i + 1], k - i);
    };
    for (let row = 0; row < 3; row++) {
      const n = 10 - row;
      for (let k = 0; k < n; k++) {
        const t = 0.16 + (k / (n - 1)) * 0.84;
        let L = (46 + t * 34) * [1, 0.62, 0.34][row];
        if (broken) L = Math.min(L, [30, 24, 18][row] + (k % 3) * 5 - t * 8);
        const o = add(at(t), [0, -2, row * 2.6 - k * 0.24]);
        feather(s, o, [s * (0.02 + t * 0.2), -1, 0], L, 4.3 - row * 0.5, 300 + (s > 0 ? 50 : 0) + row * 12 + k, broken && row < 2);
      }
    }
    p.path(bow.map((q) => add(q, [0, 0, 6])), [4.6, 3.2], STONE, (t, q, up) => {
      // kleine Schuppenfedern auf dem Bug
      const u = (((q[1] * 0.9 + Math.abs(q[0]) * 0.8) / 4.4 + 40) % 1) - 0.5 + 0.2 * Math.cos(t.nx * 4);
      if (u < -0.28) t.l -= 0.16;
      else if (u > 0.2) t.l += 0.08;
      return S(t, q, up);
    }, { step: 5, group: 380 + s });
  }
  // ---- Haar, das über die Schultern fällt
  for (const s of pair) for (let i = 0; i < 5; i++) {
    const x = 3.4 + i * 2.1;
    p.path([[s * x * 0.5, 121 - i * 0.6, 4 - i], [s * (x + 3), 113 - i, 3 - i], [s * (x + 3.6), 98, 1 - i], [s * (x + 3 + Math.sin(i * 2)), 78 + i * 3, 3 - i * 0.6]], [2.5, 1.5], STONE, (t, q, up) => (t.l -= 0.12, S(t, q, up)), { group: 400 + i, step: 4 });
  }
  // ---- Gewand, Leib, der Strick um die Taille
  gown(p, 63, 3, [12, 8], [27, 15], 13, cloth, 0);
  p.orb([0, 78, 0], [14, 17, 9.4], STONE, cloth, { group: 150 });
  for (const [x0, y0, x1, y1] of [[-13, 88, 5, 65], [-8, 89, 8, 67], [13, 88, -4, 66], [8, 90, -7, 69], [-2, 89, 0, 68]]) p.path([[x0, y0, 5], [(x0 + x1) / 2, (y0 + y1) / 2 - 2, 10.6], [x1, y1, 8.4]], [2.2, 1.5], STONE, S, { group: 151 + x0 });
  p.path([[-13, 65, 3], [-6, 62.5, 9], [5, 62, 9.6], [13, 65, 3]], [1.7, 1.7], STONE, (t, q, up) => (t.l += zig(q[0] * 0.9 + q[1] * 0.6) * 0.14, S(t, q, up)), { group: 170 });
  p.path([[5, 62, 11], [6.4, 50, 14], [5.4, 38, 16.4]], [1.4, 1.2], STONE, (t, q, up) => (t.l += zig(q[1] * 0.9) * 0.14 + 0.06, S(t, q, up)), { group: 171 });
  p.orb([5.2, 36, 16.8], [2.2, 3, 2], STONE, S, { group: 171 });
  // ---- Kopf: tief geneigt; unter den Händen steht der Mund offen
  p.bar([0, 88, 0], [0, 100, 3], 5, 4.6, STONE, S);
  p.orb([0, 109, 4], [10, 12.6, 10.6], STONE, S, { group: 180 });
  p.orb([0, 99.6, 11], [4.4, 3.6, 3], STONE, S, { group: 180 });
  p.orb([0, 101.6, 13.4], [2.2, 1.6, 1.4], DARK, black);
  p.path([[-10, 113, 8], [-5, 119, 11], [0, 120.6, 11.6], [5, 119, 11], [10, 113, 8]], [2.2, 2.2], STONE, (t, q, up) => (t.l += zig(q[0] * 0.55) * 0.16, S(t, q, up)), { group: 181, step: 4 });
  // ---- Arme: weite Ärmel, die vom Unterarm hängen, die Finger liegen auf den Augen
  for (const s of pair) {
    const sh: V3 = [s * 15, 87, 1],
      el: V3 = [s * 21, 67, 9],
      wr: V3 = [s * 8, 98, 16];
    p.orb(sh, [6.4, 6, 6], STONE, S, { group: 190 + s });
    p.bar(sh, el, 5.6, 5, STONE, folds(2, s, 0.12, S), { group: 190 + s });
    p.bar(el, mix(el, wr, 0.62), 5, 3.9, STONE, folds(2, s + 1, 0.12, S), { group: 193 + s });
    p.bar(mix(el, wr, 0.55), wr, 2.8, 2.4, STONE, S, { group: 196 + s });
    for (let i = 0; i < 4; i++) {
      const a = add(mix(el, wr, i * 0.17), [0, 0, 1 - i * 0.4]);
      p.path([a, add(a, [s * (2.6 - i * 0.4), -8, -1]), add(a, [s * (3 - i), -17 + i * 2.6, -2.4])], [3, 1.7], STONE, S, { group: 210 + i + s * 5 });
    }
    p.orb([s * 6, 102.6, 16.4], [4, 5, 2.4], STONE, S, { group: 198 + s, m: rot(0, 0, s * 14) });
    for (let i = 0; i < 4; i++) p.path([[s * (3.4 + i * 1.9), 104.6 + i * 0.2, 17.6], [s * (2.4 + i * 2.1), 109.6 - i * 0.2, 17.4], [s * (1.9 + i * 2.2), 114.4 - Math.abs(i - 1) * 1, 15.2 - i * 0.7]], [1.35, 1.05], STONE, (t, q, up) => (t.l += 0.06, S(t, q, up)), { group: 220 + i + s * 6, step: 2 });
    p.bar([s * 3.6, 100.6, 17], [s * 1.2, 106, 17], 1.5, 1.1, STONE, S, { group: 228 + s });
  }
  const o = plate(p, 132, 148, { tilt: 3 });
  // zwischen den Fingern rinnt es leuchtend herab
  const T = GLASS.c;
  for (const [x, y, n] of [[62, 40, 22], [70, 41, 34]]) for (let k = 0; k < n; k++) {
    const q = k % 9;
    if (q > 6) continue;
    const X = x + Math.round(Math.sin(k * 0.22 + x) * 0.8);
    o.rect(X, y + k, q > 2 && q < 6 ? 2 : 1, 1, T[k > n - 6 ? 1 : q === 5 ? 3 : 2]);
  }
  return o;
}

/** Steinerner Mönch: die Kapuze ist leer, bis auf zwei Lichter – er hält eine Laterne, in der es noch brennt */
function moench(frame: number): Pix {
  const p = new Bildwerk();
  const S = stone(62, { moss: MOSS, high: 46, cracks: 1 });
  const cloth = folds(3, 5, 0.12, S);
  gown(p, 66, 3, [12, 9], [23, 14], 11, cloth, 1);
  p.orb([0, 77, 0], [15, 17, 10], STONE, cloth, { group: 150 });
  // Strick mit drei Knoten
  p.path([[-13, 72, 4], [-5, 68.6, 10.4], [6, 69, 10.4], [13, 73, 4]], [1.8, 1.8], STONE, (t, q, up) => (t.l += zig(q[0] * 0.9 + q[1]) * 0.16, S(t, q, up)), { group: 160 });
  p.path([[-9, 69, 10], [-10.6, 54, 13.6], [-10, 38, 16.4]], [1.4, 1.4], STONE, (t, q, up) => (t.l += zig(q[1] * 0.9) * 0.16 + 0.08, S(t, q, up)), { group: 161 });
  for (const y of [58, 49, 38]) p.orb([-10.4, y, 14 + (58 - y) * 0.13], [2.5, 2.2, 2.2], STONE, S, { group: 162 });
  // ---- Schulterkragen der Kapuze, in Falten
  for (let j = 0; j < 4; j++) {
    const wide = [11, 14.6, 17.2, 18.6][j],
      y = [94, 90, 85, 79][j],
      sag = [5, 7, 9, 10][j];
    const line = Array.from({ length: 9 }, (_, i): V3 => {
      const a = (i / 8 - 0.5) * 3.3;
      return [Math.sin(a) * wide, y - sag * Math.cos(a) ** 2 + 0.8 * Math.sin(i * 2.1 + j), Math.cos(a) * (6.4 + j * 2)];
    });
    p.path(line, [3.6, 3.6], STONE, S, { group: 170 - j, step: 3 });
  }
  // ---- Kapuze: außen Stein mit einer Naht, innen nichts
  p.orb([0, 107, -2], [14, 18, 14], STONE, (t, q, up) => (Math.abs(q[0] - 1.5) < 0.7 && q[1] > 112 ? void (t.l -= 0.2) : S(t, q, up)), { group: 180, clip: (x, y, z) => z < 2 || Math.hypot((x - 1) / 9.6, (y + 3) / 13) > 1 });
  p.path([[0, 122, 2], [3, 128, -3], [8, 127, -8]], [4.6, 1.4], STONE, S, { group: 180 });
  p.orb([1, 104, 4], [9.6, 13, 8], DARK, black, { group: 181 });
  const rim: V3[] = [];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * TAU - Math.PI / 2;
    rim.push([1 + Math.cos(a) * 9.8, 104 + Math.sin(a) * 13.4, 9.6 + 1.6 * Math.sin(a)]);
  }
  p.path(rim, [2.3, 2.3], STONE, (t, q, up) => (t.l += 0.05, S(t, q, up)), { group: 182, step: 2 });
  // ---- Ärmel: der eine Arm liegt vor der Brust, der andere hält die Laterne hoch
  p.bar([-15, 88, 1], [-18, 72, 8], 6.4, 6, STONE, cloth, { group: 190 });
  p.bar([-18, 72, 8], [4, 71, 15], 6, 5.4, STONE, folds(3, 2, 0.14, S), { group: 191 });
  p.bar([15, 88, 1], [21, 70, 7], 6.4, 5.8, STONE, cloth, { group: 192 });
  p.bar([21, 70, 7], [14, 66, 16], 5.6, 5, STONE, cloth, { group: 193 });
  for (const [x, z] of [[-14, 9], [-7, 12], [0, 14]]) p.path([[x, 68, z], [x - 1.6, 60, z], [x - 1, 52 + Math.abs(x + 7) * 0.4, z - 1]], [3.2, 1.6], STONE, S, { group: 194 + x });
  // Knochenhand am Bügel
  p.orb([14, 65, 20], [3.2, 2.8, 2.4], STONE, S, { group: 200 });
  for (let i = 0; i < 4; i++) p.path([[11.6 + i * 1.7, 66.4, 21], [11.4 + i * 1.7, 63.6, 23], [11.8 + i * 1.6, 61.4, 21.4]], [1.1, 0.9], STONE, (t, q, up) => (t.l += 0.1, S(t, q, up)), { group: 201 + i, step: 2 });
  // ---- die Laterne
  const L: V3 = [14, 48, 21];
  const metal = iron(7, RUST, 0.36);
  const F = FLAME;
  p.path([[9.6, 57, 21], [11, 62.4, 21], [14, 63.6, 21], [17, 62.4, 21], [18.4, 57, 21]], [0.8, 0.8], IRON, metal, { group: 210 });
  p.slab(add(L, [0, 8.6, 0]), [6, 1, 5], IRON, metal, { group: 211 });
  p.orb(add(L, [0, 9.6, 0]), [4.6, 3, 4], IRON, metal, { group: 211 });
  p.slab(add(L, [0, -9.4, 0]), [6.4, 1.4, 5], IRON, metal, { group: 212 });
  p.slab(L, [5, 8.4, 3.4], F, (_t, q) => {
    const x = q[0] - L[0] - (frame ? 0.8 : -0.5),
      y = q[1] - L[1] + 7;
    // Docht, Flamme und der Schein auf dem Glas
    const f = Math.abs(x) / (3 * Math.sin(Math.min(1, Math.max(0, y / (12.4 + frame))) ** 0.7 * Math.PI) + 0.01);
    if (y > 1 && y < 12 + frame && f < 1) return F[f < 0.42 && y < 9 ? 3 : 2];
    return f < 1.9 && y < 14 ? F[1] : F[0];
  }, { group: 213 });
  for (const x of [-5.6, 0, 5.6]) p.bar(add(L, [x, -9, 4]), add(L, [x, 8.4, 4]), 0.75, 0.75, IRON, metal, { group: 214 });
  const o = plate(p, 68, 132, { ax: 31, tilt: 3 });
  // zwei Lichter in der Kapuze
  for (const x of [28, 36]) {
    o.rect(x - 1, 27, 4, 2, EYE);
    o.rect(x - 1, 29, 3, 1, GLASS.c[1]);
    o.rect(x, 27, 2, 1, GLASS.c[3]);
  }
  return o;
}

/** Wasserspeier, wie sie auf den großen Pfeilern hocken: Hörner, Schwingen, Klauen über der Kante */
function speier(): Pix {
  const p = new Bildwerk();
  const S = stone(63, { moss: MOSS, high: 30, cracks: 1.2 });
  const sinew: Skin = (t, q, up) => (t.l += cloud(q[0] / 4, q[1] / 9, q[2] / 4, 9) > 0.62 ? 0.1 : 0, S(t, q, up));
  for (const s of pair) {
    // ---- Schwingen: Arm, drei Finger, dazwischen rissige Haut
    const root: V3 = [s * 9, 52, -8],
      elbow: V3 = [s * 24, 66, -12],
      wrist: V3 = [s * 52, 90, -13];
    const tips: V3[] = [[s * 55, 62, -11], [s * 41, 40, -10], [s * 25, 29, -9]];
    p.path([root, elbow, wrist], [4, 2.4], STONE, S, { group: 300 + s });
    p.path([wrist, [s * 55, 94, -12], [s * 57, 92, -10]], [2, 0.7], STONE, S, { group: 300 + s });
    const hide: Skin = (t, q, up) => {
      t.l = t.l * 0.72 - 0.02;
      const v = cloud(t.x * 5, t.y * 3 + 7, 0, 21 + s);
      if (Math.abs(v - 0.5) < 0.035) t.l -= 0.16;
      return S(t, q, up);
    };
    for (const [i, a, b] of [[0, wrist, tips[0]], [1, wrist, tips[1]], [2, elbow, tips[2]]] as [number, V3, V3][]) p.path([a, add(mix(a, b, 0.5), [s * 3, 1, 2.6]), b], [2, 0.8], STONE, S, { group: 304 + i + s * 3 });
    const web = (a0: V3, a1: V3, b0: V3, b1: V3, cut: number, hole: boolean): void =>
      p.skin(a0, a1, b0, b1, [0, 0, -3], cut, STONE, { group: 310 + s, tex: (t) => hide(t, [t.x * 40, 60 + t.y * 9, 0], 0), clip: hole ? (x, y) => Math.hypot((x - 0.66) * 1.4, y - 0.52) > 0.12 + 0.03 * zig(Math.atan2(y - 0.52, x - 0.66) * 2) : undefined });
    web(wrist, tips[0], wrist, tips[1], 0.16, false);
    web(wrist, tips[1], elbow, tips[2], 0.14, s > 0);
    web(elbow, tips[2], root, [s * 10, 26, -6], 0.1, false);
    // ---- Schenkel, Schienbein, Klauen über der Kante
    p.orb([s * 18, 24, 3], [11, 15, 13], STONE, sinew, { group: 320 + s });
    p.bar([s * 22, 32, 12], [s * 20, 9, 12], 6, 4, STONE, sinew, { group: 322 + s });
    p.orb([s * 22, 31, 13], [6, 5.4, 5], STONE, S, { group: 322 + s });
    for (let k = 0; k < 3; k++) {
      const x = s * 20 + (k - 1) * 5.4;
      p.path([[s * 20, 8, 14], [x, 8.4, 19], [x, 4, 22]], [3, 2.3], STONE, S, { group: 326 + k + s * 4 });
      p.path([[x, 4.4, 22], [x, 0.6, 24], [x, -3, 23]], [1.9, 0.6], STONE, (t) => void (t.l += 0.18), { group: 336 + k + s * 4 });
    }
  }
  // ---- Leib: Rippen, Bauchfalten
  p.orb([0, 36, 0], [15, 21, 12], STONE, (t, q, up) => {
    const y = q[1];
    if (y > 32 && Math.abs(q[0]) > 2) t.l += zig((y - Math.abs(q[0]) * 0.5) * 0.36) > 0.2 ? 0.08 : -0.16;
    else if (y <= 32 && zig(y * 0.3) > 0.7) t.l -= 0.14;
    if (Math.abs(q[0]) < 0.8) t.l -= 0.16;
    return S(t, q, up);
  }, { group: 340 });
  for (const s of pair) {
    p.orb([s * 6.4, 47, 7], [7, 5.4, 5], STONE, sinew, { group: 341 });
    // ---- Arme stützen sich zwischen den Knien auf
    p.orb([s * 15, 51, 2], [6.6, 6, 6], STONE, sinew, { group: 344 + s });
    p.bar([s * 16, 50, 3], [s * 14, 31, 14], 5, 3.8, STONE, sinew, { group: 344 + s });
    p.bar([s * 14, 31, 14], [s * 8, 9, 20], 4.4, 2.9, STONE, sinew, { group: 346 + s });
    for (let k = 0; k < 3; k++) {
      const x = s * 8 + (k - 1) * 3.4;
      p.path([[s * 8, 9, 20], [x, 7, 24], [x, 3, 25]], [2.2, 1.5], STONE, S, { group: 350 + k + s * 4 });
      p.path([[x, 3.4, 25], [x, -1, 26], [x, -4, 25]], [1.3, 0.5], STONE, (t) => void (t.l += 0.18), { group: 360 + k + s * 4 });
    }
  }
  // ---- Kopf: tiefe Brauen, platte Schnauze, das Maul steht offen
  p.bar([0, 50, 4], [0, 60, 8], 8, 7, STONE, sinew, { group: 370 });
  p.orb([0, 66, 8], [13, 11.6, 11], STONE, S, { group: 371 });
  p.orb([0, 60, 17], [8.4, 5.4, 6.4], STONE, S, { group: 371 });
  p.orb([0, 53.4, 14], [7.6, 4, 7.6], STONE, S, { group: 372 });
  p.orb([0, 56.4, 18.6], [6.6, 3, 5], DARK, black, { group: 373 });
  for (const s of pair) {
    for (const [x, y, L] of [[1.4, 59, 2.4], [4.6, 59.4, 4.6]]) p.bar([s * x, y, 22 - x * 0.5], [s * x, y - L, 22.4 - x * 0.5], 1.1, 0.4, STONE, (t) => void (t.l += 0.3), { group: 374 });
    for (const [x, y, L] of [[2.8, 53.6, 2.6], [6, 53.6, 4]]) p.bar([s * x, y, 20 - x * 0.6], [s * x, y + L, 20.4 - x * 0.6], 1, 0.4, STONE, (t) => void (t.l += 0.26), { group: 374 });
    p.orb([s * 5.6, 67, 16], [3.6, 2.8, 3], DARK, black, { group: 375 });
    p.path([[s * 1.6, 67.4, 20], [s * 6, 71, 18.4], [s * 11.6, 72.6, 12]], [2.3, 1.7], STONE, (t, q, up) => (t.l += 0.1, S(t, q, up)), { group: 376 });
    p.orb([s * 2, 62.4, 23], [1.1, 1.2, 1], DARK, black, { group: 377 });
    // Hörner mit Ringen, spitze Ohren
    p.path([[s * 7, 75, 7], [s * 13, 82, 5], [s * 16, 89, 6], [s * 15, 95, 9]], [3.2, 0.8], STONE, (t, q, up) => (zig(q[1] * 0.62) > 0.55 ? void (t.l -= 0.2) : S(t, q, up)), { group: 378 + s });
    p.skin([s * 11, 70, 6], [s * 25, 77, 2], [s * 11, 61, 6], [s * 24, 75, 2], [0, 0, 1], 0, STONE, { group: 381 + s, tex: (t) => void (t.l -= t.y > 0.3 && t.y < 0.7 ? 0.24 : 0) });
  }
  const o = plate(p, 116, 96, { ay: 90, tilt: 4 });
  // in den Höhlen glimmt es
  for (const s of pair) {
    const x = 58 + s * 6 - 1;
    o.rect(x - 1, 23, 4, 2, ROSE[1]);
    o.rect(x, 23, 2, 2, ROSE[2]);
    o.set(x + (s > 0 ? 0 : 1), 23, ROSE[3]);
  }
  return o;
}

/** Speikopf an der Stützmauer: ein Löwenmaul, aus dem es tropft */
function maul(): Pix {
  const p = new Bildwerk();
  const S = stone(64, { cracks: 0.8 });
  p.orb([0, 0, -6], [22.5, 22.5, 3], STONE, (t, q, up) => (t.l = 0.3 + (Math.hypot(q[0], q[1]) > 20 ? 0.2 : 0), S(t, q, up)), { group: 1 });
  // die Mähne: zwei Kränze aus Zotten
  for (let k = 0; k < 28; k++) {
    const outer = k < 16;
    const a = ((outer ? k : k - 16 + 0.5) / (outer ? 16 : 12)) * TAU + 0.1;
    const r0 = outer ? 9 : 6,
      r1 = outer ? 20.5 : 14.5;
    const q = (r: number, b: number, z: number): V3 => [Math.cos(a + b) * r, Math.sin(a + b) * r + 1, z];
    p.path([q(r0, 0, outer ? -2 : 3), q((r0 + r1) / 2, 0.12, outer ? 0 : 5), q(r1, -0.06, outer ? -3 : 1)], [3.4, 1.1], STONE, S, { group: 10 + k, step: 3 });
  }
  p.orb([0, 2, 4], [10.4, 10.6, 8], STONE, S, { group: 60 });
  p.orb([0, -2.4, 11], [5.8, 4, 4], STONE, S, { group: 60 });
  p.bar([0, 6, 11], [0, 0, 14.6], 1.8, 2.2, STONE, S, { group: 61 });
  p.orb([0, -0.6, 15], [2.8, 1.7, 1.6], STONE, (t) => void (t.l -= 0.16), { group: 62 });
  for (const s of pair) {
    p.path([[s * 1.8, 5.4, 12], [s * 5, 8.6, 11], [s * 9, 7, 7]], [1.8, 1.4], STONE, (t, q, up) => (t.l += 0.08, S(t, q, up)), { group: 63 });
    p.orb([s * 4.6, 4.2, 10.4], [2.3, 1.7, 2], DARK, black, { group: 64 });
    p.orb([s * 3.8, -3.6, 13], [3.4, 2.5, 2.4], STONE, S, { group: 65 });
    p.path([[s * 6.4, -4, 10], [s * 6.6, -9, 10], [s * 3, -13.6, 10]], [1.8, 1.6], STONE, S, { group: 66 });
    p.bar([s * 3.8, -5.4, 14], [s * 3.6, -9.4, 14], 1.2, 0.4, STONE, (t) => void (t.l += 0.3), { group: 67 });
  }
  p.orb([0, -9, 10], [5.6, 4.8, 3], DARK, black, { group: 68 });
  p.path([[-3.4, -13.4, 11], [0, -14.4, 12], [3.4, -13.4, 11]], [2, 2], STONE, S, { group: 66 });
  const o = plate(p, 48, 48, { ay: 24 });
  for (let y = 34; y < 48; y++) {
    const w = y < 37 ? 2 : (y & 7) < 5 ? 3 : 2;
    o.rect(23 - (w > 2 ? 1 : 0), y, w, 1, GLASS.c[1]);
    if ((y & 7) < 6) o.rect(23, y, 1, 1, GLASS.c[(y & 7) < 2 ? 3 : 2]);
  }
  return o;
}

// ---------------------------------------------------------------- Gewächs

/** Alter Baum: gewundener Stamm, weite Krone. bloom: 0 = kahl, 1 = er trägt leuchtende Blüten */
function baum(seed: number, bloom: number): Pix {
  const W = 236,
    H = 248;
  const p = new Bildwerk();
  const rng = mulberry32(seed + 900);
  const tips = geaest(p, { seed, R: BARK, moss: MOSS, wide: bloom ? 104 : 113, high: 238, trunk: 66, r: 12.6, gnarl: 0.9 });
  astloch(p, [seed & 1 ? -3 : 2, 50, 12.4], 5, BARK, VOID);
  const o = plate(p, W, H, { ay: H - 3 });
  if (!bloom) return o;
  // ---- Blüten: fünf Blätter um einen hellen Kern, dazwischen fallen einzelne
  const petal = (x: number, y: number, size: number, c: number): void => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + x;
      const X = x + Math.cos(a) * size,
        Y = y + Math.sin(a) * size;
      o.rect(Math.round(X), Math.round(Y), 2, 2, ROSE[Math.sin(a) > 0.4 ? Math.max(0, c - 1) : c]);
    }
    o.rect(Math.round(x), Math.round(y), 2, 2, ROSE[Math.min(3, c + 1)]);
  };
  for (const [tx, ty] of tips) for (let k = 0; k < 9; k++) {
    const x = W / 2 + tx + (rng() - 0.5) * 28,
      y = H - 3 - ty + (rng() - 0.45) * 22;
    const c = rng();
    if (c < 0.24) o.rect(Math.round(x), Math.round(y), 2, c < 0.12 ? 1 : 2, ROSE[c < 0.12 ? 0 : 1]);
    else petal(x, y, 1.9, c < 0.6 ? 1 : 2);
  }
  return o;
}

/** eine Blüte von schräg oben: Blätter in Kränzen um ein Auge; G leuchtet, dunkel nach hell */
export function rose(p: Pix, x: number, y: number, r: number, G: Col[], seed: number): void {
  for (let Y = Math.floor(y - r - 1); Y <= y + r + 1; Y++) for (let X = Math.floor(x - r - 1); X <= x + r + 1; X++) {
    const dx = X + 0.5 - x,
      dy = (Y + 0.5 - y) * 1.08;
    const d = Math.hypot(dx, dy),
      a = Math.atan2(dy, dx) + seed;
    // jeder Kranz ist gegen den vorigen gedreht, sein Rand wellt sich
    const ring = d / r;
    const n = ring > 0.66 ? 5 : ring > 0.34 ? 4 : 3;
    const lobe = Math.abs(Math.sin((a + (ring > 0.66 ? 0 : ring > 0.34 ? 0.6 : 1.3)) * n * 0.5));
    if (ring > 0.84 + 0.18 * lobe) continue;
    const seam = lobe < 0.2 || Math.abs(ring - 0.64) < 0.07 || Math.abs(ring - 0.32) < 0.07;
    const lit = (-dx * 0.5 - dy * 0.62) / r;
    p.set(X, Y, G[clamp(Math.floor(1.5 + lit * 1.5 + (1 - ring) * 0.9 - (seam ? 1.1 : 0)), 0, 3)]);
  }
}

/** Rosenstrauch: schwarzes Laub, Dornen, Blüten, die im Dunkeln glimmen */
function rosen(seed: number, G: Col[]): Pix {
  const p = new Pix(80, 60);
  const rng = mulberry32(seed);
  const wood = [BARK[1], BARK[2], BARK[3], BARK[4]];
  // ---- Triebe mit Dornen
  for (let k = 0; k < 11; k++) {
    const x = 10 + (k / 10) * 60 + (rng() - 0.5) * 6,
      h = 26 + rng() * 22 - Math.abs(x - 40) * 0.3;
    const x0 = 40 + (x - 40) * 0.36;
    stalk(p, x0, 59, x - x0, -h, (x < 40 ? -1 : 1) * 5, 2.4, 1, wood, 1, 2.4);
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      p.set(x0 + (x - x0) * t + (i & 1 ? 2 : -2), 59 - h * t, wood[3]);
    }
  }
  // ---- Laub in drei Lagen: hinten dunkel, vorn hell
  for (let lay = 0; lay < 3; lay++) for (let k = 0; k < [46, 44, 34][lay]; k++) {
    const a = rng() * TAU,
      r = Math.sqrt(rng());
    const x = 40 + Math.cos(a) * r * (34 - lay * 2),
      y = 34 + Math.sin(a) * r * (20 - lay * 2);
    const out = Math.atan2(y - 40, x - 40) + (rng() - 0.5) * 1.4;
    leaf(p, x, y, out, 7 + rng() * 3, 2.7, LEAF, lay * 1.05 + (y < 28 ? 0.7 : y > 44 ? -0.5 : 0.1), { veins: 0 });
  }
  // ---- Blüten, dazwischen eine Knospe
  for (const [x, y, r] of [[18, 28, 6], [40, 17, 7], [62, 26, 6.4], [30, 41, 5.4], [52, 43, 5.4]]) {
    for (let i = 0; i < 4; i++) leaf(p, x, y, (i / 4) * TAU + x, r + 3.4, 2, LEAF, 1.4);
    rose(p, x, y, r, G, x * 0.7 + seed);
  }
  for (const [x, y] of [[29, 20], [52, 24], [69, 38]]) {
    stalk(p, x, y + 9, 0, -8, 0, 1.4, 1, LEAF, 2, 3);
    p.disc(x, y, 2, 3, G[1]);
    p.rect(Math.round(x) - 1, Math.round(y) - 2, 1, 3, G[2]);
    leaf(p, x - 1, y + 3, -2, 4, 1.2, LEAF, 2.4);
  }
  // unten liegen ein paar Blätter
  for (const [x, y] of [[8, 57], [22, 58], [61, 57], [72, 58]]) p.rect(x, y, 3, 1, G[0]);
  p.outline(OUT);
  return p;
}

/** Grasbüschel */
function gras(seed: number): Pix {
  const p = new Pix(48, 32);
  const rng = mulberry32(seed);
  for (let lay = 0; lay < 3; lay++) for (let k = 0; k < 13; k++) {
    const x = 8 + rng() * 32,
      h = (12 + rng() * 17) * (1 - lay * 0.16),
      out = (x - 24) * 0.42 + (rng() - 0.5) * 7;
    stalk(p, x, 31, out, -h, (out > 0 ? -1 : 1) * (1.5 + rng() * 3), 2.4, 0.9, TURF, lay * 0.8, 1.8 + lay * 0.9);
  }
  // zwei Halme mit Ähren
  for (const s of pair) {
    const x = 24 + s * (3 + rng() * 5);
    stalk(p, x, 31, s * 7, -26, -s * 2, 1, 1, TURF, 1, 3);
    for (let i = 0; i < 4; i++) p.rect(Math.round(x + s * (6 + i * 0.4)), 5 + i * 2 - (i & 1), 2, 2, TURF[i & 1 ? 4 : 3]);
  }
  return p;
}

/** Ein Efeublatt: drei Lappen, helle Adern; (x, y) = wo der Stiel ansetzt, a = wohin es zeigt */
export function ivy(p: Pix, x: number, y: number, a: number, r: number, k: number, L: Col[]): void {
  const R = r * 1.9;
  const ca = Math.cos(a),
    sa = Math.sin(a);
  for (let Y = Math.floor(y - R); Y <= y + R; Y++) for (let X = Math.floor(x - R); X <= x + R; X++) {
    const dx = X + 0.5 - x,
      dy = Y + 0.5 - y;
    const u = (dx * ca + dy * sa) / r,
      v = (dy * ca - dx * sa) / r;
    const b = Math.atan2(v, u),
      d = Math.hypot(u - 0.2, v);
    // Mittellappen lang, zwei seitlich, zum Stiel hin eingekerbt
    const edge = 0.62 + 0.86 * Math.max(0, Math.cos(b * 1.05)) ** 5 + 0.5 * Math.max(0, Math.cos((Math.abs(b) - 1.35) * 2.2)) ** 4 - (Math.abs(b) > 2.6 ? 0.4 : 0);
    if (d > edge) continue;
    const lit = (-dx * 0.5 - dy * 0.62) / r;
    let q = k + lit * 0.9;
    if (r > 2.6 && (Math.abs(v) < 0.16 || (u > -0.1 && Math.abs(Math.abs(v) - Math.max(0, 0.9 * u + 0.1)) < 0.13 && Math.abs(v) < 1))) q += 0.9;
    else if (d > edge - 0.24 && lit < 0) q -= 1;
    p.set(X, Y, L[clamp(Math.round(q), 0, L.length - 1)]);
  }
}

/** Efeu, der über eine Kante hängt */
function efeu(seed: number, W: number, H: number): Pix {
  const p = new Pix(W, H);
  const rng = mulberry32(seed);
  const hang: [number, number, number, number][] = [];
  // ---- Ranken: sie schlängeln sich herab, hinten die langen, vorn die kurzen
  for (let lay = 0; lay < 2; lay++) for (let k = 0; k < W / 9; k++) {
    let x = 4 + ((k + rng()) / (W / 9)) * (W - 8);
    const L = H * (lay ? 0.2 + rng() * 0.36 : 0.45 + rng() * 0.5),
      ph = rng() * TAU;
    for (let i = 0; i < L; i++) {
      x += Math.sin(i * 0.16 + ph) * 0.34;
      p.set(x, i, BARK[2]);
      if (i % 2) p.set(x + 1, i, BARK[1]);
      if (i % 6 === lay * 3) hang.push([x, i, (Math.floor(i / 6) & 1 ? 1 : -1) * (0.5 + rng() * 0.6) + Math.PI / 2, lay + (1 - i / L) * 0.4]);
    }
    hang.push([x, L, Math.PI / 2, lay + 0.6]);
  }
  hang.sort((a, b) => Math.floor(a[3]) - Math.floor(b[3]) || b[1] - a[1]);
  for (const [x, y, a, k] of hang) if (y < H - 7 && x > 3 && x < W - 3) ivy(p, x, y, a, 2.7 + rng() * 1.5, 1.2 + k * 0.9 + (rng() - 0.5) * 0.8, LEAF);
  // ---- oben an der Kante liegt er dicht
  for (let lay = 0; lay < 3; lay++) for (let x = -2; x < W + 3; x += 4) ivy(p, x + rng() * 3, 7 - lay * 2.6 + rng() * 3, Math.PI / 2 + (rng() - 0.5) * 1.6, 3 + rng() * 1.6, 0.7 + lay * 1.1, LEAF);
  p.outline(OUT);
  return p;
}

/** Blütenblätter, die der Wind auf den Boden gestreut hat (liegt flach) */
function blaetter(seed: number): Pix {
  const p = new Pix(96, 96);
  const rng = mulberry32(seed);
  for (let k = 0; k < 58; k++) {
    const a = rng() * TAU,
      r = Math.sqrt(rng()) * 44;
    const x = 48 + Math.cos(a) * r,
      y = 48 + Math.sin(a) * r;
    leaf(p, x, y, rng() * TAU, 3.4 + rng() * 2, 1.5, ROSE, rng() < 0.55 ? 0.2 : 1.1, { rim: false });
  }
  return p;
}

// ---------------------------------------------------------------- Gräber

/** eine Zeile gemeißelter Schrift: Striche und Haken, die niemand mehr liest */
function letters(p: Pix, x: number, y: number, w: number, rng: () => number, dark: Col, light: Col): void {
  for (let X = x; X < x + w - 2; ) {
    const k = Math.floor(rng() * 6),
      n = k === 5 ? 1 : 2 + (k & 1);
    if (rng() < 0.84) {
      const px = (i: number, j: number): void => {
        if (!p.has(X + i, y + j)) return;
        p.set(X + i, y + j, dark);
        if (p.has(X + i + 1, y + j + 1)) p.set(X + i + 1, y + j + 1, light);
      };
      for (let j = 0; j < 4; j++) px(0, j);
      if (k & 1) px(1, k > 2 ? 0 : 3);
      if (k > 1) px(1, 1);
      if (n > 2) for (let j = k > 2 ? 1 : 0; j < 4; j++) px(2, j);
    }
    X += n + 2;
  }
}

/** 0 = Radkreuz, 1 = Stein mit Totenkopf, 2 = zerbrochene Platte, 3 = schiefes Eisenkreuz, 4 = hohe Stele mit Ewigem Licht */
function grabmal(kind: number): Pix {
  const rng = mulberry32(700 + kind);
  const W = [56, 48, 52, 48, 44][kind],
    H = [84, 64, 40, 76, 100][kind];
  const p = new Bildwerk();
  const S = stone(700 + kind, { moss: MOSS, high: 22, cracks: 0.9 });
  /** eine Fläche mit gebrochener Kante: oben und links Licht, unten und rechts Schatten */
  const slab = (c: V3, h: V3, group: number, more?: Skin, clip?: (x: number, y: number, z: number) => boolean): void =>
    p.slab(c, h, STONE, (t, q, up) => {
      const x = t.x / h[0],
        ex = h[0] - Math.abs(t.x),
        ey = h[1] - Math.abs(t.y);
      if (t.nz > 0.5) {
        t.l = 0.52 - x * 0.05;
        if (ex < 1.6) t.l += x < 0 ? 0.26 : -0.24;
        else if (ey < 1.6) t.l += t.y > 0 ? 0.26 : -0.2;
      }
      return more?.(t, q, up) ?? S(t, q, up);
    }, { group, clip });
  const mound = (): void => {
    // aufgeworfene Erde, darauf Gras
    for (let i = 0; i < 7; i++) p.orb([(i - 3) * W * 0.12, -1, 5 + (i & 1) * 2], [W * 0.13, 3.4 + (i % 3), 4], BARK, (t, q) => void (t.l += cloud(q[0] / 3, q[1] / 2, 0, i) > 0.6 ? 0.12 : -0.08), { group: 500 + i });
  };
  if (kind === 0) {
    const cy = H - 26;
    slab([0, H / 2 + 2, 0], [6, H / 2 - 4, 3.4], 1);
    slab([0, cy, 0.4], [26, 6, 3.4], 1);
    p.tube(ID3, [0, cy, -0.6], [0, 0, 0], 20.4, 2.6, STONE, {
      group: 2,
      clip: (x, y) => Math.hypot(x, y) > 14.4,
      tex: (t) => {
        const d = Math.hypot(t.x, t.y),
          a = Math.atan2(t.y, t.x);
        if (t.nz < 0.5) return;
        // Flechtwerk im Ring
        t.l = 0.42 + (Math.abs(d - 17.4 - 1.5 * Math.sin(a * 12)) < 0.8 || Math.abs(d - 17.4 + 1.5 * Math.sin(a * 12)) < 0.8 ? 0.26 : -0.16) + (d > 19.4 || d < 15.4 ? (d > 19.4 === t.y > 0 ? 0.3 : -0.1) : 0);
      },
    });
    p.orb([0, cy, 3], [4.4, 4.4, 2.6], STONE, S, { group: 3 });
    // Ranken auf dem Schaft
    p.path([[-2, 10, 3], [3, 20, 3], [-3, 30, 3], [3, 40, 3], [0, 48, 3]], [0.9, 0.9], STONE, (t) => void (t.l += 0.14), { group: 4 });
    slab([0, 4, 1], [17, 5, 6], 5);
  } else if (kind === 1) {
    const top = H - 24;
    slab([0, (H - 2) / 2, 0], [21.6, (H - 2) / 2 + 1, 4], 1, undefined, (x, y) => y + (H - 2) / 2 < top || Math.hypot(x, y + (H - 2) / 2 - top) < 21.8);
    p.path(Array.from({ length: 13 }, (_, i): V3 => [Math.cos((i / 12) * Math.PI) * 18.4, top + Math.sin((i / 12) * Math.PI) * 18.4, 4]), [1.3, 1.3], STONE, S, { group: 2, step: 2 });
    // ---- der Totenkopf im Bogenfeld, halb aus dem Stein gehauen
    const c: V3 = [0, H - 22, 4];
    for (const s of pair) for (const [dx, dy] of [[9, 7]]) {
      p.bar(add(c, [-s * dx, -17 + dy * 0.2, 0]), add(c, [s * dx, -9 - dy * 0.2, 0.4]), 1.7, 1.7, STONE, S, { group: 6 + s });
      for (const e of pair) p.orb(add(c, [-s * dx * e, -13 - e * 3.4, 0.6]), [2.6, 2.4, 2], STONE, S, { group: 6 + s });
    }
    p.orb(add(c, [0, 2, 1]), [8.6, 8, 5], STONE, S, { group: 3 });
    p.orb(add(c, [0, -4.6, 1.6]), [5.4, 4.6, 4], STONE, S, { group: 3 });
    for (const s of pair) {
      p.orb(add(c, [s * 3.6, 0.6, 5]), [2.6, 2.7, 2], DARK, black, { group: 4 });
      p.path([add(c, [s * 0.8, 3.2, 6]), add(c, [s * 4, 4.2, 5.6]), add(c, [s * 7, 2, 3.6])], [1, 0.9], STONE, (t) => void (t.l += 0.12), { group: 5 });
    }
    p.orb(add(c, [0, -3.2, 6]), [1.1, 1.6, 1], DARK, black, { group: 4 });
    for (let i = -2; i <= 2; i++) p.slab(add(c, [i * 1.9, -7.4, 5]), [0.8, 1.5, 0.8], STONE, (t) => void (t.l = 0.88), { group: 8 + (i & 1) });
  } else if (kind === 2) {
    // in der Mitte gesprungen, ein Stück ist abgerutscht
    slab([-9, 14, 0], [16, 17, 4], 1, undefined, (x, y) => y < 9 + 3 * zig(x * 0.18) + 2 * zig(x * 0.5) && x < 11 + y * 0.42 + 1.2 * zig(y * 0.4));
    p.slab([15, 13, 1], [11, 20, 4], STONE, (t, q, up) => ((t.l = t.nz > 0.5 ? (t.x > 9.4 ? 0.28 : t.x < -8 + t.y * 0.4 ? 0.8 : 0.5) : t.l), S(t, q, up)), { m: rot(0, 0, -7), group: 2, clip: (x, y) => y < 15 + 3 * zig(x * 0.3) && x > -9 + y * 0.42 + 1.2 * zig(y * 0.4) });
    for (const [x, y, r] of [[4, 2, 3], [9, 1, 2.2], [-22, 1, 3], [1, 1, 1.8]]) p.orb([x, y, 8], [r, r * 0.8, r], STONE, S, { group: 20 + x });
  } else if (kind === 3) {
    // geschmiedet, vom Rost gebeugt
    const fe = iron(31, RUST, 0.52);
    const lean = (y: number): number => (y - 4) * 0.13 - 4;
    const at = (x: number, y: number): V3 => [lean(y) + x, y - x * 0.13, 0];
    for (const q of pair) p.bar(at(q * 1.6, 4), at(q * 1.6, 68), 1.5, 1.3, IRON, fe, { group: 1 });
    for (const q of pair) p.bar(at(-16, 48 + q * 1.6), at(17, 48 + q * 1.6), 1.4, 1.4, IRON, fe, { group: 2 });
    p.orb(at(0, 48), [4.6, 4.6, 2.6], IRON, fe, { group: 3 });
    // Voluten in den Winkeln und Kugeln mit Dorn an den Enden
    for (const a of pair) for (const b of pair) {
      const v = (x: number, y: number): V3 => at(a * x, 48 + b * y);
      if (a > 0 && b < 0) continue;
      p.path([v(3, 14), v(9, 12), v(12, 6), v(9, 4), v(7, 7)], [0.9, 0.7], IRON, fe, { group: 4 });
    }
    for (const q of [at(-17, 48), at(18, 48), at(0, 69)]) p.orb(q, [3.4, 3.4, 3], IRON, fe, { group: 5 });
    p.bar(at(0, 70), at(0, 75), 1.4, 0.4, IRON, fe, { group: 5 });
    slab([0, 3, 1], [14, 4.6, 6], 6);
    // ein verdorrter Kranz hängt schief daran
    const ring = Array.from({ length: 13 }, (_, i): V3 => add(at(1, 38), [Math.sin((i / 12) * TAU) * 7, Math.cos((i / 12) * TAU) * 8, 3]));
    p.path(ring, [0.9, 0.9], BARK, undefined, { group: 7, step: 2 });
  } else {
    slab([0, 39, 0], [14, 38, 5], 1);
    // Giebel mit Blume, darunter die Nische
    p.slab([0, H - 24, 1], [18, 11, 6], STONE, (t, q, up) => ((t.l = t.nz > 0.5 ? (11 - t.y - Math.abs(t.x) * 0.62 < 13.2 - 1.4 + 0 && Math.abs(t.x) * 0.62 + t.y > 7.6 ? 0.82 : 0.44) : t.l), S(t, q, up)), { group: 2, clip: (x, y) => Math.abs(x) * 0.62 + y < 11 });
    p.orb([0, H - 10, 1], [3, 4, 3], STONE, S, { group: 3 });
    for (const s of pair) p.orb([s * 16, H - 32, 2], [3, 3, 3], STONE, S, { group: 3 });
    p.slab([0, H - 47, 4], [9, 13, 2], STONE, (t) => {
      // Nische mit Rundbogen
      const d = t.y > 3 ? Math.hypot(t.x, t.y - 3) : Math.abs(t.x);
      t.l = d > 7.4 ? (t.x + t.y * 0.4 < 0 ? 0.86 : 0.6) : 0.12;
    }, { group: 4, clip: (x, y) => (y > 3 ? Math.hypot(x, y - 3) : Math.abs(x)) < 9 });
    slab([0, 4, 1], [20, 5, 7], 5);
  }
  if (kind !== 3) mound();
  const o = plate(p, W, H);
  const dark = STONE[1],
    light = STONE[5];
  if (kind === 1) for (const [y, w] of [[H - 20, 26], [H - 14, 30]]) letters(o, Math.round((W - w) / 2), y, w, rng, dark, light);
  if (kind === 2) for (const [x, y, w] of [[6, 15, 18], [6, 22, 20], [33, 14, 14], [32, 21, 14]]) letters(o, x, y, w, rng, dark, light);
  if (kind === 4) {
    for (const y of [58, 65, 72]) letters(o, 11, y, 23, rng, dark, light);
    // das Ewige Licht: rotes Glas, darin eine Flamme
    o.rect(16, 40, 12, 14, IRON[1]);
    o.rect(17, 41, 10, 12, ROSE[0]);
    o.disc(22, 48, 4, 5, ROSE[1]);
    o.disc(22, 48, 2.2, 3.6, ROSE[2]);
    o.rect(21, 46, 2, 4, ROSE[3]);
    o.rect(15, 39, 14, 2, IRON[4]);
    o.rect(15, 54, 14, 2, IRON[3]);
    o.rect(21, 34, 2, 5, IRON[4]);
  }
  if (kind === 0) {
    const y = 25;
    o.rect(26, y, 4, 4, GLASS.g[1]);
    o.rect(27, y, 2, 3, GLASS.g[2]);
    o.set(27, y, GLASS.g[3]);
  }
  if (kind === 3) for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU;
    leaf(o, 25 + Math.sin(a) * 7, 38 + Math.cos(a) * 8, a * -1 + (i & 1 ? 0.5 : 2.2), 5, 1.5, i % 7 === 3 ? ROSE.map((c) => c & 0xffffff) : LEAF, 1 + (i % 3) * 0.7);
  }
  // ---- Gras am Fuß
  for (let k = 0; k < W * 0.55; k++) {
    const x = 2 + rng() * (W - 4);
    stalk(o, x, H - 1, (rng() - 0.5) * 7, -4 - rng() * 9, (rng() - 0.5) * 3, 1.8, 0.9, LEAF, rng() * 1.2, 1.8 + rng() * 2);
  }
  o.outline(OUT);
  return o;
}
const ID3 = rot(0, 0, 0);

// ---------------------------------------------------------------- Raben

/** Rabe: 0 = sitzt, 1 = pickt, 2 = sieht sich um, 3–5 = fliegt */
function rabe(k: number): Pix {
  const p = new Bildwerk();
  const F = PLUME;
  /** Gefieder: Schuppen, die auf der Lichtseite blau schimmern */
  const down: Skin = (t, q) => {
    const u = (((q[0] * 0.5 + q[1] * 0.9) / 3.2 + 40) % 1) - 0.5;
    if (Math.abs(u + 0.24 * Math.cos(q[0] * 1.3)) < 0.14) t.l -= 0.16;
    else if (t.l > 0.6) t.l += 0.08;
  };
  const quill = (a: V3, b: V3, w: number, g: number): void => {
    const m = along(a, b, [0, 0.2, 1]);
    p.orb(mix(a, b, 0.5), [w, Math.hypot(...sub(b, a)) / 2 + 0.6, 0.8], F, (t) => void (t.l = Math.abs(t.x) < 0.45 ? 0.62 : t.x * (b[0] - a[0]) > 0 ? 0.4 : 0.24), { m, group: g });
  };
  const head = (c: V3, dir: number, tilt: number): V3 => {
    p.orb(c, [6, 5.4, 5], F, down, { group: 40 });
    // der Schnabel ist lang und oben gebogen, am Ansatz stehen Borsten
    const e = add(c, [dir * 13, -1.6 - tilt * 12, 1]);
    p.path([add(c, [dir * 4, 0.6, 2]), add(c, [dir * 9, 0.4 - tilt * 6, 2]), e], [2.7, 0.7], IRON, (t) => void (t.l += 0.06), { group: 41 });
    p.path([add(c, [dir * 4, -2, 2]), add(e, [-dir * 2, 0.2, 0])], [1.7, 0.6], IRON, (t) => void (t.l -= 0.2), { group: 42 });
    for (let i = 0; i < 3; i++) p.bar(add(c, [dir * 3, 1.4 - i * 1.6, 4]), add(c, [dir * (6.6 - i * 0.4), 1 - i * 1.6 - tilt * 2, 4]), 0.9, 0.4, F, undefined, { group: 43 });
    // Kehlbart
    for (let i = 0; i < 3; i++) p.bar(add(c, [dir * (1 + i), -4 + i * 0.4, 2]), add(c, [dir * (0.6 + i), -8 + i, 2]), 1.3, 0.4, F, undefined, { group: 44 + i });
    return c;
  };
  if (k < 3) {
    // ---- er sitzt: Schwanz, Leib, gefaltete Schwinge
    for (let i = 0; i < 4; i++) quill([-6, 16 - i * 0.8, 2 - i], [-23 + i * 1.6, 11 - i * 2, 2 - i], 2, 10 + i);
    p.orb([2, 18, 0], [11.4, 8.6, 7.4], F, down, { m: rot(0, 0, -14), group: 20 });
    for (let i = 0; i < 6; i++) quill([7 - i * 1.4, 22 - i * 0.6, 7.6 - i * 0.3], [-13 + i * 2.6, 13 - i * 1.4, 6.6 - i * 0.3], 2, 21 + i);
    p.orb([5, 21, 5.4], [6, 4.4, 3.4], F, down, { m: rot(0, 0, -20), group: 28 });
    const hc: V3 = k === 1 ? [14, 14, 3] : k === 2 ? [7, 30, 3] : [11, 29, 3];
    p.bar([8, 21, 2], hc, 6.4, 5, F, down, { group: 40 });
    head(hc, k === 2 ? -1 : 1, k === 1 ? 0.7 : 0);
    // Beine: befiedert bis zum Knie, dann Schuppen und Krallen
    for (const [x, z] of [[-1, 3], [5, -1]]) {
      p.bar([x, 13, z], [x + 0.4, 8.4, z], 2.8, 1.5, F, down, { group: 50 + x });
      p.bar([x + 0.4, 9, z], [x, 2, z], 0.95, 0.9, IRON, (t, q) => void (t.l += zig(q[1] * 0.9) * 0.14 + 0.1), { group: 52 + x });
      for (const d of [-4, 1.6, 4.6]) p.path([[x, 1.8, z], [x + d * 0.6, 1.6, z + 1], [x + d, 0.2, z + 1.4]], [0.95, 0.5], IRON, (t) => void (t.l += 0.1), { group: 54 + x + d });
    }
    const o = plate(p, 48, 40, { ax: 22 });
    const ex = Math.round(22 + hc[0] + (k === 2 ? -3 : 2)),
      ey = Math.round(39 - hc[1] - 2);
    o.rect(ex, ey, 2, 2, ROSE[2]);
    o.set(ex, ey, ROSE[3]);
    return o;
  }
  // ---- er fliegt: die Schwingen gespreizt, oben, in der Waage, unten
  const lift = [22, 2, -24][k - 3];
  for (let i = 0; i < 5; i++) quill([-12, 1 - i * 0.5, 1 - i], [-32 + Math.abs(i - 2) * 2, 3 - i * 2.4, 1 - i], 2.1, 10 + i);
  for (const [z, s] of [[-7, 0], [6, 1]]) {
    const sh: V3 = [5, 3, z * 0.6],
      wr: V3 = [9 - s * 5, 3 + lift * 0.62, z],
      far = s ? 0.96 : 0.8;
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      const a = mix(sh, wr, 0.2 + 0.8 * t);
      const e: V3 = [a[0] - 17 + t * 7, 3 + (lift * far) * (0.24 + 0.82 * t) - (1 - t) * 3 * Math.sign(lift - 2), z + (z > 0 ? 1 : -1) * t];
      quill(a, e, 2.3, 60 + i + s * 10);
    }
    p.path([sh, mix(sh, wr, 0.55), wr, [wr[0] - 6, 3 + lift * far * 1.06, z]], [3.2, 1.2], F, down, { group: 80 + s });
  }
  p.orb([0, 0, 0], [13.6, 5.6, 5.4], F, down, { group: 20 });
  p.bar([8, 1, 1], [15, 3, 2], 5, 4.4, F, down, { group: 40 });
  head([15, 3.4, 2], 1, 0);
  p.path([[-6, -4, 2], [-11, -6, 2], [-15, -5, 2]], [1.2, 0.7], IRON, undefined, { group: 51 });
  const o = plate(p, 72, 56, { ax: 36, ay: 28 });
  o.rect(53, 22, 2, 2, ROSE[2]);
  o.set(53, 22, ROSE[3]);
  return o;
}

export const klosterDeko: Deko = {
  kh_engel: engel,
  kh_moench0: () => moench(0),
  kh_moench1: () => moench(1),
  kh_speier: speier,
  kh_maul: maul,
  kh_baum0: () => baum(3, 0),
  kh_baum1: () => baum(7, 1),
  kh_rosen0: () => rosen(71, ROSE),
  kh_rosen1: () => rosen(72, GLASS.c),
  kh_gras0: () => gras(73),
  kh_gras1: () => gras(74),
  kh_efeu0: () => efeu(75, 88, 76),
  kh_efeu1: () => efeu(76, 120, 104),
  kh_blaetter: () => blaetter(77),
  ...Object.fromEntries([0, 1, 2, 3, 4].map((k) => ['kh_grab' + k, () => grabmal(k)])),
  ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((k) => ['kh_rabe' + k, () => rabe(k)])),
};
