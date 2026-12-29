// Kulisse der Frostwarte und des Labors in voller Feinheit: Pinguine, der Schneemann, die Gräber der Mannschaft, Rippen im Eis – und was im
// Labor auf dem Tisch festgeschnallt liegt.
import { emi, Pix, ramp } from '../../gfx/pix';
import { add, Bildwerk, cloud, crack, iron, mix, plate, rot, TAU, turn, zig, type Deko, type Skin, type V3 } from './werkzeug';

const SNOW = ramp('#4c6288', '#7089ae', '#98b0cf', '#bfd3e8', '#e0ecf8', '#fbfdff');
const WOOD = ramp('#150e0b', '#2c1e16', '#493323', '#6a4d33', '#8c6c4b', '#b09069');
const RED = ramp('#2c0c0c', '#561511', '#84241a', '#ae3a26', '#d05c3a', '#eb8a5c');
const STEEL = ramp('#0b0d15', '#1a202e', '#303d53', '#54697f', '#8ba4b8', '#d2e4ee');
const BEIN = ramp('#22242f', '#454959', '#6f7489', '#9ca2b4', '#c6ccd8', '#eef2f7');
const SCHWARZ = ramp('#05070c', '#0c101b', '#161d2e', '#243049', '#3a4c6b', '#5d7698');
const WEISS = ramp('#4a5a78', '#7e93b2', '#adc0d8', '#d4e1ef', '#f0f6fc', '#ffffff');
const HORN = ramp('#5c2708', '#96430f', '#d06d1c', '#f0983a', '#ffc873');
const COAL = ramp('#05060a', '#10131b', '#232936', '#3d4656');
const pair = [1, -1] as const;

/** Schnee: weiche Dellen, an der Lichtseite glitzern Kristalle */
const schnee =
  (seed: number): Skin =>
  (t, w) => {
    const n = cloud(w[0] / 5, w[1] / 4, w[2] / 5, seed);
    t.l = t.l * 0.86 + 0.1 + (n > 0.64 ? 0.08 : n < 0.32 ? -0.1 : 0);
    if (t.l > 0.62 && cloud(w[0] / 1.1, w[1] / 1.1, w[2] / 1.1, seed + 1) > 0.86) t.l = 0.99;
  };

/** Pinguin: 0 steht, 1/2 watschelt, 3 ruft, 4 rutscht auf dem Bauch */
function pinguin(pose: number): Pix {
  const p = new Bildwerk();
  const slide = pose === 4;
  const roll = pose === 1 ? 9 : pose === 2 ? -9 : 0;
  // ein Leib in seinem eigenen Raum; beim Rutschen liegt er
  const M = slide ? rot(0, 82, 0) : rot(0, pose === 3 ? -5 : 3, roll);
  const O: V3 = slide ? [0, 9.4, -9] : [0, 2.4, 0];
  const at = (x: number, y: number, z: number): V3 => add(O, turn(M, [x, y, z]));
  /** Federn: kurze Schuppen, auf dem Rücken blau schimmernd */
  const fell = (cut: number): Skin => (t, w) => {
    const a = Math.atan2(t.nx, t.nz);
    if (Math.abs(a) < cut) {
      t.ramp = WEISS;
      t.l = t.l * 0.8 + 0.16 - (Math.abs(a) > cut - 0.16 ? 0.16 : 0);
      if (cloud(w[0] / 1.8, w[1] / 3, w[2] / 1.8, 5) > 0.7) t.l -= 0.12;
      return;
    }
    if (Math.abs(((t.y / 2.2 + 0.4 * Math.cos(a * 9) + 40) % 1) - 0.5) < 0.16) t.l -= 0.12;
    else if (t.l > 0.6) t.l += 0.06;
  };
  // ---- Leib, Hals, Kopf
  p.orb(at(0, 14.4, 0), [8.4, 13, 7.8], SCHWARZ, fell(1.05), { m: M, group: 1 });
  p.orb(at(0, 9, 0.4), [8.6, 8.4, 7.8], SCHWARZ, fell(1.1), { m: M, group: 1 });
  const N = slide ? rot(0, -14, 0) : pose === 3 ? rot(0, -42, roll * 0.5) : rot(0, 0, roll * 0.4);
  const hc = at(0, pose === 3 ? 29.6 : slide ? 26 : 29, slide ? -2.6 : 1);
  p.bar(at(0, 22, 0), hc, 6.4, 5, SCHWARZ, fell(0.85), { group: 1 });
  p.orb(hc, [5.2, 5, 5.5], SCHWARZ, (t) => {
    // weißer Ring um das Auge, gelber Fleck hinter der Wange
    const d = Math.hypot(t.z - 2.9, t.y - 0.9);
    if (Math.abs(t.x) > 2) {
      if (d < 0.9) return d < 0.5 ? SCHWARZ[0] : SCHWARZ[1];
      if (d < 1.8) return WEISS[4];
      if (Math.hypot(t.z + 0.6, (t.y + 2.4) * 0.8) < 1.7) return HORN[3];
    }
  }, { m: N, group: 2 });
  const b = (y: number, z: number): V3 => add(hc, turn(N, [0, y, z]));
  const gape = pose === 3 ? 1.6 : 0.2;
  p.path([b(0.2, 4.4), b(0.1 + gape * 0.4, 7.4), b(-1 + gape * 0.6, 10)], [1.6, 0.6], HORN, (t) => void (t.l += 0.06), { group: 3, step: 2 });
  p.path([b(-1.2, 4.2), b(-1.2 - gape, 8.4)], [1.2, 0.5], HORN, (t) => void (t.l -= 0.14), { group: 4, step: 2 });
  // ---- Flügel: angelegt, abgespreizt, wenn er ruft, nach hinten gelegt, wenn er rutscht
  for (const s of pair) {
    const sh = at(s * 7, 21, -0.6);
    const e = pose === 3 ? at(s * 18, 22.6, -2) : slide ? at(s * 14, 10, -5) : at(s * (9.4 + (roll * s > 0 ? 2.4 : 0)), 7.6, -0.8);
    p.path([sh, add(mix(sh, e, 0.5), turn(M, [s * 1.6, 1, 0])), e], [2.9, 1.1], SCHWARZ, (t) => {
      if (Math.abs(((t.t * 5 + 40) % 1) - 0.5) < 0.16) t.l -= 0.1;
    }, { group: 5 + s, step: 3 });
  }
  // Schwanz: ein paar steife Federn
  for (let i = -1; i < 2; i++) p.bar(at(i * 1.6, 4, -6), at(i * 2.6, -0.6, -10.4), 1.3, 0.5, SCHWARZ, undefined, { group: 8 });
  // ---- Füße: drei Zehen mit Schwimmhaut
  for (const s of pair) {
    const up = (pose === 1 && s > 0) || (pose === 2 && s < 0) ? 2.4 : 0;
    const a: V3 = slide ? at(s * 4, 0, -4) : [s * 4.4, 1.4 + up, 1.6];
    for (let i = -1; i < 2; i++) p.bar(a, slide ? add(a, [i * 1.6, 0.4, -5]) : add(a, [i * 2.1 + s * 0.4, -0.8, 5.4 - Math.abs(i)]), 1.4, 0.8, HORN, (t) => void (t.l -= 0.04), { group: 10 + s });
  }
  return slide ? plate(p, 48, 24, { yaw: 78, tilt: 8, ax: 19, ay: 22 }) : plate(p, 32, 42, { yaw: 52, tilt: 6, ax: 15, ay: 40 });
}

/** Schneemann, den die Mannschaft gebaut hat: drei Kugeln, Zweige, Schal und Mütze der Station */
function schneemann(): Pix {
  const p = new Bildwerk();
  const S = schnee(3);
  p.orb([0, 16, 0], [17, 15.6, 16], SNOW, S, { group: 1 });
  p.orb([0, 38, 0], [12, 11, 11.6], SNOW, S, { group: 2 });
  p.orb([0, 54, 0], [9, 8.6, 8.8], SNOW, S, { group: 3 });
  for (let i = 0; i < 9; i++) p.orb([(i - 4) * 5, 0, 6 + (i & 1) * 4], [5, 2 + (i % 3), 5], SNOW, S, { group: 4 });
  // ---- Arme aus Zweigen
  for (const s of pair) {
    const w = s > 0 ? [[11, 40, 2], [17, 44, 4], [23, 48, 4]] : [[-11, 40, 2], [-18, 46, 4], [-22, 53, 4]];
    p.path(w as V3[], [1.5, 0.8], WOOD, (t, q) => void (t.l += cloud(q[0], q[1], 0, 3) > 0.6 ? -0.16 : 0.04), { group: 10 + s, step: 3 });
    for (const [x, y] of [[4, 3], [-1, 5], [4, -3]]) p.bar([s * (s > 0 ? 18 : 19), s > 0 ? 45 : 48, 4], [s * (s > 0 ? 18 : 19) + s * x, (s > 0 ? 45 : 48) + y, 5], 0.8, 0.5, WOOD, undefined, { group: 12 + s });
  }
  // ---- Schal: gestrickt, ein Ende hängt
  const knit: Skin = (t, q) => void (t.l += zig(q[0] * 0.7 + q[1] * 0.7) * 0.1 + 0.02);
  p.path(Array.from({ length: 15 }, (_, i): V3 => [Math.sin((i / 14) * TAU) * 9.4, 46.4 + Math.sin(i) * 0.5, Math.cos((i / 14) * TAU) * 9.4]), [2.6, 2.6], RED, knit, { group: 20, step: 1 });
  p.path([[5, 46, 9], [6.4, 40, 11.6], [6, 33, 11.8]], [2.6, 3], RED, (t, q) => (Math.abs(q[1] - 36) < 1 ? SNOW[4] : knit(t, q, 0)), { group: 21, step: 3 });
  for (let i = 0; i < 4; i++) p.bar([4 + i * 1.4, 33, 12.6], [3.8 + i * 1.5, 29.6, 12.4], 0.6, 0.4, RED, undefined, { group: 22 });
  // ---- Mütze
  p.orb([0, 60, -0.4], [9, 8, 8.8], RED, knit, { group: 30, clip: (_x, y) => y > -1 });
  p.path(Array.from({ length: 15 }, (_, i): V3 => [Math.sin((i / 14) * TAU) * 8.8, 59.4, Math.cos((i / 14) * TAU) * 8.8]), [2, 2], WEISS, (t, q) => void (t.l += zig(Math.atan2(q[0], q[2]) * 9) * 0.1), { group: 31, step: 1 });
  p.orb([0, 68.4, 0], [3, 2.8, 3], WEISS, (t, q) => void (t.l += cloud(q[0], q[1], q[2], 8) > 0.55 ? 0.1 : -0.12), { group: 32 });
  // ---- Gesicht: Kohlen, eine Rübe, ein schiefer Mund
  for (const s of pair) p.orb([s * 3.4, 55, 7.8], [1.4, 1.5, 1.2], COAL, undefined, { group: 40 });
  p.path([[0, 52.6, 8.4], [2, 52.4, 12], [4.4, 51.4, 15.4]], [1.8, 0.4], HORN, (t, q) => void (t.l += zig(q[2] * 0.9) > 0.6 ? -0.16 : 0.04), { group: 41, step: 3 });
  for (let i = -2; i < 3; i++) p.orb([i * 1.9, 49.4 + Math.abs(i) * 0.7, 7.8 - Math.abs(i) * 0.3], [0.9, 0.9, 0.8], COAL, undefined, { group: 42 });
  for (const [y, z] of [[42, 11.4], [36, 11.6], [24, 15.4]]) p.orb([0, y, z], [1.4, 1.4, 1.1], COAL, undefined, { group: 43 });
  return plate(p, 52, 72, { tilt: 5, ay: 70 });
}

/** Grab eines aus der Mannschaft: ein Kreuz aus Kistenbrettern, darauf seine Mütze, daran die Schutzbrille */
function grab(): Pix {
  const p = new Bildwerk();
  const S = schnee(9);
  const wood = (dir: number): Skin => (t, w) => {
    const u = dir ? w[0] : w[1],
      v = dir ? w[1] : w[0];
    const n = cloud(u / 11, v / 1.5, 0, 5 + dir);
    t.l += Math.abs(n - 0.5) < 0.07 ? -0.2 : n > 0.7 ? 0.1 : 0;
    if (t.ny > 0.6) t.l = 0.9;
  };
  p.slab([0, 26, 0], [2.7, 27, 1.8], WOOD, wood(0), { group: 1 });
  p.slab([0, 36, 1.4], [15, 2.8, 1.6], WOOD, wood(1), { group: 2, m: rot(0, 0, 2), clip: (x, y) => !(x > 13 && y > 0.6) });
  for (const [x, y] of [[-1.4, 37], [1.4, 35]]) p.orb([x, y, 3], [0.8, 0.8, 0.6], STEEL, undefined, { group: 3 });
  // Schnee liegt auf den Armen
  for (let i = 0; i < 9; i++) if (Math.abs(i - 4) > 1) p.orb([(i - 4) * 3.4, 39.2 - (i - 4) * 0.12, 1.4], [2.6, 1 + (i % 3) * 0.4, 2], SNOW, S, { group: 4 });
  // ---- Mütze: Fell und Klappen, sie ist zu groß für den Pfahl
  p.orb([0, 49.6, 0], [7, 6, 5.6], RED, (t, w) => void (t.l += zig(w[0] * 0.5 + w[1] * 0.4) * 0.08), { group: 10 });
  p.path([[-7, 46.6, 1], [0, 45.4, 6], [7, 46.6, 1]], [2.2, 2.2], WEISS, (t, w) => void (t.l += cloud(w[0] / 1.2, w[1] / 1.2, 0, 4) > 0.55 ? 0.08 : -0.12), { group: 11, step: 4 });
  for (const s of pair) p.orb([s * 6.8, 42.8, 1.4], [2, 3.8, 1.8], RED, undefined, { group: 12, m: rot(0, 0, s * 8) });
  // ---- Brille: zwei runde Gläser am Lederband
  p.path([[-7.6, 39, 2], [0, 33.4, 4], [7.6, 39, 2]], [0.8, 0.8], WOOD, (t) => void (t.l -= 0.1), { group: 20, step: 3 });
  for (const s of pair) {
    p.orb([s * 3.7, 31.6, 4.6], [3.5, 3.3, 1.6], STEEL, undefined, { group: 21 });
    p.orb([s * 3.7, 31.6, 5.6], [2.5, 2.3, 1], [0x0a3040, 0x0a3040], (t) => (t.x < -0.4 && t.y > 0.2 ? emi('#d8fbff') : t.x + t.y > 1.6 ? emi('#1c6f8c') : emi('#3cb4d4')), { group: 22 });
  }
  // ---- der Hügel
  for (let i = 0; i < 9; i++) p.orb([(i - 4) * 4, 0.4, 3 + (i & 1) * 3], [5, 3.4 - Math.abs(i - 4) * 0.5, 5], SNOW, S, { group: 30 });
  return plate(p, 36, 56, { ay: 55, tilt: 3 });
}

/** Rippenbogen eines großen Tiers, halb im Eis: rissig, Schnee liegt auf dem Rücken */
function rippen(): Pix {
  const p = new Bildwerk();
  const S = schnee(12);
  for (const s of [-1, 1]) {
    const pts = Array.from({ length: 24 }, (_, i): V3 => {
      const t = i / 23,
        a = t * (s < 0 ? 1.48 : 1.44);
      return [s * (54 * Math.cos(a) - 4 * t), 4 + 121 * Math.sin(a), s];
    });
    p.path(pts, (t) => 6.9 - 4 * t + 0.4 * Math.sin(t * 21), BEIN, (t, w, up) => {
      if (up > 0.55 && w[1] > 60 && cloud(w[0] / 5, w[1] / 8, 0, 21) > 0.3) {
        t.ramp = SNOW;
        t.l = Math.max(0.6, t.l);
        return;
      }
      const g = cloud(Math.atan2(t.nx, t.nz) * 3 + 20, w[1] / 26 + w[0] / 26, 0, 22);
      t.l += Math.abs(g - 0.5) < 0.05 ? -0.16 : g > 0.74 ? 0.07 : 0;
      const c = crack(w, 23, 18, 1.6);
      if (c > 0) return BEIN[c > 1 ? 0 : 1];
      if (c < 0) t.l += 0.1;
      if (cloud(w[0] / 5, w[1] / 7, w[2] / 5, 24) < 0.26) t.l -= 0.12;
    }, { group: 1 + s, step: 2 });
    for (let i = 0; i < 6; i++) p.orb([s * 54 + (i - 2.5) * 3.6, 0.6, 2 + (i & 1) * 4], [5, 4 + (i % 3), 5], SNOW, S, { group: 5 + s });
  }
  return plate(p, 128, 132, { ay: 131 });
}

/** Versuchstier auf dem Labortisch: aufgeschnitten, festgeschnallt, am Tropf */
function kadaver(): Pix {
  const HAUT = ramp('#150a1c', '#2b1430', '#4a2044', '#6e3156', '#96496a', '#c0708a');
  const FLEISCH = ramp('#24050f', '#5a0f26', '#96223f', '#c84a5c', '#ec8c8c');
  const G = [emi('#157a3a'), emi('#39e07a'), emi('#c8ffd8')];
  const p = new Bildwerk();
  const skin: Skin = (t, w) => {
    const n = cloud(w[0] / 3, w[1] / 3, w[2] / 3, 7);
    t.l += n > 0.66 ? 0.1 : n < 0.3 ? -0.12 : 0;
    if (Math.abs(cloud(w[0] / 4.4, w[1] / 4.4, w[2] / 4.4, 8) - 0.5) < 0.03) t.l -= 0.18;
  };
  // ---- Leib mit offenem Bauch, darin Rippen
  const cut = (x: number, y: number): boolean => Math.hypot((x + 1) / 9.4, (y - 2.6) / 2.9) < 1 + 0.12 * zig(x * 0.8);
  p.orb([-6, 8.4, 0], [19, 8, 9], HAUT, (t, w) => (cut(t.x * 0.98, t.y * 1.02 - 0.4) ? void (t.l += 0.2) : skin(t, w, 0)), { group: 1, clip: (x, y, z) => z < 0 || !cut(x, y) });
  p.orb([-7, 9.4, 0], [12, 5.4, 6.6], FLEISCH, (t, w) => void (t.l = 0.16 + 0.5 * cloud(w[0] / 1.8, w[1] / 2.4, 0, 9)), { group: 2 });
  for (let i = 0; i < 5; i++) p.path([[-14 + i * 3.4, 15, 3], [-13.4 + i * 3.4, 11, 8], [-12.6 + i * 3.4, 7, 7.4]], [0.8, 0.6], BEIN, (t) => void (t.l += 0.1), { group: 3, step: 2 });
  // die Haut ist mit Klammern beiseitegespannt
  for (const x of [-14, -6, 2]) p.bar([x, 15, 5], [x + 0.6, 18.6, 3], 0.6, 0.5, STEEL, undefined, { group: 4 });
  // ---- Kopf: das Maul steht offen, zwei Augen glimmen
  p.orb([17, 8, 1], [8, 7, 7], HAUT, skin, { group: 10 });
  p.path([[12, 13, 2], [18, 15, 4], [24, 11, 5]], [1.6, 1], HAUT, (t) => void (t.l += 0.1), { group: 11, step: 3 });
  p.orb([20, 4.4, 5.4], [5, 2.2, 3], [0x12060f, 0x12060f], () => 0x12060f, { group: 12 });
  for (let i = 0; i < 4; i++) p.bar([16.6 + i * 2.2, 6.4, 8], [16.8 + i * 2.2, 4.2, 8.4], 0.7, 0.3, BEIN, (t) => void (t.l += 0.2), { group: 13 });
  // ein Arm hängt herab, Krallen daran
  p.path([[8, 9, 7], [10, 5, 10], [7, 1.6, 11]], [2.4, 1.6], HAUT, skin, { group: 14, step: 3 });
  for (let i = 0; i < 3; i++) p.bar([7, 1.6, 11], [4 - i * 0.4, 1.4 - i * 0.6 + 1, 12 + i], 0.7, 0.3, BEIN, undefined, { group: 15 });
  // ---- Gurte mit Schnallen
  const fe = iron(4, STEEL, 0);
  for (const x of [-21, 9]) {
    p.path([[x, 1, 9.4], [x, 9, 10], [x + 0.4, 16.6, 4], [x + 0.4, 17, -4]], [1.6, 1.6], COAL, (t) => void (t.l += 0.18), { group: 20 + x, step: 3 });
    p.slab([x, 8, 11.6], [2, 2.2, 0.8], STEEL, fe, { group: 40 + x });
  }
  const o = plate(p, 60, 26, { tilt: 8, ay: 24 });
  // ---- der Tropf: ein Beutel, ein Schlauch
  o.rect(3, 0, 6, 8, STEEL[2]);
  o.rect(4, 1, 4, 6, G[0]);
  o.rect(4, 3, 4, 4, G[1]);
  o.rect(4, 3, 1, 3, G[2]);
  for (let y = 8; y < 14; y++) o.set(5 + (y > 10 ? y - 10 : 0), y, STEEL[4]);
  for (const x of [48, 52]) {
    o.rect(x, 12, 2, 2, G[1]);
    o.set(x, 12, G[2]);
  }
  return o;
}

export const frostDeko: Deko = {
  ...Object.fromEntries([0, 1, 2, 3, 4].map((k) => ['ping' + k, () => pinguin(k)])),
  schneemann,
  grab,
  rippen,
  labkadaver: kadaver,
};
