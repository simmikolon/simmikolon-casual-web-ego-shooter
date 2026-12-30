// Feine Kacheln der Siederei im Beinhaus: die Feuerstelle, in der statt der Scheite Knochen brennen, das Werkzeug an der Wand und die Tischplatte.
import { Pix, emi, hex, ramp } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { Gebein } from '../../deko/gebein';
import { flamme, kerze, type Docht } from '../../deko/licht';
import { Bildwerk, cloud, crack, iron, rot, zig, type Skin, type V3 } from '../../deko/werkzeug';
import { CRYPT, HEAT, IRON, bricks, soot } from '../common';
import { T } from '../ids';
import { WOOD, rows } from '../ossuar';
import { GRUEN, kopf } from './beinhaus';
import { ALT, BEIN } from './gebein';
import { HOLZ, STEIN } from './verfeinern';
import { FEIN, davor, dunkler, grund, ort, schein, tafelbild, vorn, type Fein } from './werk';

const PITCH = hex('#070908');
const ROST = ramp('#120a07', '#26160f', '#3e2618', '#5a3a24', '#785236');
const WACHS = ramp('#5c4a30', '#8f7a50', '#c4b07c', '#ece0b4');
const FLAMME = ['#c9601a', '#ff9a34', '#ffc860', '#fff0b8'].map((c) => emi(c));
/** Knochen im Feuer: verkohlt, wo sie liegen, grau, wo sie schon ausgeglüht sind */
const KOHLE = ramp('#0a0706', '#17100d', '#2c211a', '#4d3e31', '#7a6853', '#a4937a');

/** Die Feuerstelle: ein breiter Bogen, darin brennt es; auf dem Sims stehen Schädel und Kerzen */
function feuerstelle(): Pix {
  const W = FEIN * 4,
    H = FEIN * 2,
    C = W / 2;
  const at = ort(H);
  const o = new Pix(W, H);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) o.blit(grund(bricks(1351 + x + y * 4, CRYPT, 16, 16, 0.12, 2), STEIN, 1351 + x + y * 4), x * FEIN, y * FEIN);
  /** Unterkante des Bogens über x */
  const scheitel = (x: number): number => 44 + ((x - C) / 100) ** 2 * 32;
  for (let y = 26; y < H; y++) for (let x = C - 104; x < C + 104; x++) {
    const X = x + 0.5 - C,
      u = Math.abs(X);
    const top = scheitel(x + 0.5);
    if (y < top) {
      // Keilsteine: jeder mit eigener Kante, zum Feuer hin schwarz vom Ruß
      if (u > 101 || y < top - 15) continue;
      const a = Math.atan2(X, 150 - y) * 9.6 + 0.5,
        f = a - Math.floor(a),
        d = top - y;
      const n = cloud(x / 4, y / 4, 0, 1361),
        h = cloud(Math.floor(a) * 5.3, 1, 0, 1362);
      let i = f < 0.07 || d > 14 ? 0 : f < 0.16 || d > 12.6 ? 5 : f > 0.92 ? 2 : 3.3 + (h - 0.5) * 2 + (n > 0.66 ? 0.8 : n < 0.32 ? -0.8 : 0);
      i -= d < 1.5 ? 3 : d < 6 ? 1.6 - d * 0.2 : 0;
      o.set(x, y, CRYPT[clamp(Math.round(i), 0, 5)]);
      continue;
    }
    if (u > 100) continue;
    // hinten die Rückwand aus Ziegeln, davor Zungen, die nach oben reißen
    const t = (H - 10 - y) / 60;
    const w = (cloud(x / 18, y / 26, 0, 1363) - 0.5) * 15,
      q = x + w;
    const n = cloud(q / 5, y / 13, 0, 1364);
    const zunge = 1.02 - t - 0.35 * Math.abs(Math.sin(q * 0.105)) - 0.22 * Math.abs(Math.sin(q * 0.235 + 1)) - (u / 124) ** 2 * 0.5 + (n - 0.5) * 0.62;
    const back = y % 8 === 7 || (x + (Math.floor(y / 8) & 1 ? 8 : 0)) % 16 === 15 ? hex('#0a0504') : cloud(x / 4, y / 4, 0, 1365) > 0.62 ? hex('#26130b') : hex('#180c08');
    const under = y < top + 3 ? PITCH : back;
    // im Kern ist es fast weiß, dort sieht man keine einzelnen Zungen mehr; oben lösen sich Fetzen
    o.set(x, y, zunge > 0.05 ? HEAT[clamp(Math.floor(zunge * 7.2), 0, 6)] : zunge > -0.12 && n > 0.72 ? HEAT[1] : under);
  }
  // Gewände: die Kante des Mauerwerks rechts liegt im Licht, links im Schatten
  for (let y = 76; y < H; y++) {
    for (const [x, i] of [[C - 101, 1], [C - 102, 3], [C + 100, 4], [C + 101, 2]]) o.set(x, y, CRYPT[i]);
  }
  // Ruß über dem Bogen
  for (let y = 32; y < 64; y++) for (let x = 20; x < W - 20; x++) {
    const d = scheitel(x) - 15 - y;
    if (d > 0 && cloud(x / 6, y / 14, 0, 1366) > 0.36 + d * 0.028) dunkler(o, x, y, 0.62);
  }
  // ---- die Scheite: Schenkelknochen, übereinandergeworfen; von unten frisst sich die Glut hinein
  const p = new Bildwerk();
  const glut: Skin = (t, q, up) => {
    const c = crack(q, 1367, 9, 1.7, 0.03);
    if (c > 1 && up < 0.7) return HEAT[3];
    if (c > 0 && up < 0.7) return HEAT[1];
    const n = cloud(q[0] / 6, q[1] / 4, q[2] / 5, 1368);
    if (up < -0.35 && n > 0.36) return HEAT[n > 0.6 ? 3 : 2];
    t.l = t.l * 0.86 + (n > 0.64 ? 0.16 : n < 0.36 ? -0.18 : 0);
  };
  const scheit = (a: V3, b: V3, r: number, g: number): void => {
    const m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.6, (a[2] + b[2]) / 2];
    p.path([a, m, b], (t) => r * (0.82 + 0.34 * Math.abs(t * 2 - 1) ** 3), KOHLE, glut, { group: g, step: 4 });
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      nx = -(b[1] - a[1]) / l,
      ny = (b[0] - a[0]) / l;
    for (const [e, k] of [[a, 1.3], [b, 1.15]] as const) for (const s of [1, -1]) p.orb([e[0] + nx * s * r * 0.8, e[1] + ny * s * r * 0.8, e[2] + 1], [r * 1.16 * k, r * 1.05 * k, r * 1.1], KOHLE, glut, { group: g });
  };
  scheit(at(86, 121, -6), at(170, 122, -6), 4.4, 1);
  scheit(at(60, 116, 0), at(140, 107, 2), 4.8, 2);
  scheit(at(112, 105, 8), at(197, 116, 6), 4.9, 3);
  davor(o, vorn(p, W, H), 0, 0, { dx: 0, dy: 3, k: 0.7 });
  // ---- Glutbett: Brocken, schwarz auf der Oberseite
  for (let y = 118; y < H; y++) for (let x = C - 100; x < C + 100; x++) {
    const a = cloud(x / 4.4, y / 3, 0, 1369),
      b = cloud(x / 4.4, (y - 1.6) / 3, 0, 1369);
    if (a < 0.4 + (124 - y) * 0.06) continue;
    o.set(x, y, a - b > 0.07 ? hex('#1a0d09') : a > 0.66 ? HEAT[1] : a > 0.54 ? HEAT[y > 124 ? 3 : 2] : HEAT[y > 125 ? 4 : 0]);
  }
  // ---- Sims
  for (let x = 12; x < W - 12; x++) {
    const chip = cloud(x / 4, 0, 0, 1370) > 0.72 ? 1 : 0;
    [5, 5 - chip, 4, 4 - chip, 3, 2, 0, 0].forEach((i, k) => o.set(x, 24 + k, CRYPT[i]));
    for (let k = 8; k < 12; k++) dunkler(o, x, 24 + k, 0.55);
  }
  const f = new Bildwerk();
  const dochte: Docht[] = [[91, 11, 2.1], [101, 7, 1.9], [113, 15, 2.1], [145, 9, 2], [157, 13, 2.1], [169, 6, 1.9]].map(([x, h, r], i) => kerze(f, at(x, 24.4, 3 + (i & 1) * 2), h, r, 21 + i * 3, { run: 2 + (i % 3) * 1.6, flame: 6 + (i & 1) }));
  for (const d of dochte) schein(o, d.at[0], H - d.at[1] - 2, 16, [1.5, 1.28, 1.02], (_x, y) => y < 24);
  const k = new Bildwerk();
  kopf(k, 32, 24.6, 1.5, { h: H, lose: true, seed: 41, yaw: 22, pitch: 4, jaw: 0.1 });
  kopf(k, 64, 24.6, 1.72, { h: H, lose: true, seed: 45, yaw: -17, pitch: 5, R: ALT });
  kopf(k, 194, 24.6, 1.5, { h: H, lose: true, seed: 43, yaw: 11, pitch: 4, jaw: 0.3, glow: GRUEN });
  kopf(k, 225, 24.6, 1.72, { h: H, lose: true, seed: 47, yaw: -28, pitch: 4, roll: -5 });
  davor(o, vorn(k, W, H), 0, 0, { dx: 3, dy: 1, k: 0.5 });
  davor(o, vorn(f, W, H), 0, 0, { dx: 1, dy: 1, k: 0.6 });
  for (const d of dochte) flamme(o, Math.round(d.at[0]), Math.round(H - d.at[1]), d.h, d.ph, FLAMME);
  return o;
}

/** Rußige Mauer mit Haken: eine Knochensäge, ein Bündel, das trocknet, Zange und Kelle */
function haken(): Pix {
  const g = bricks(1341, CRYPT, 16, 8, 0.12, 2);
  soot(g, 1342, 0.7);
  const o = grund(g);
  const at = ort(FEIN);
  // ---- die Leiste, an der alles hängt
  for (let x = 0; x < FEIN; x++) for (let k = 0; k < 6; k++) {
    const n = cloud(50 + Math.cos((x / FEIN) * 6.283) * 2.2, 50 + Math.sin((x / FEIN) * 6.283) * 2.2, k / 1.6, 1343);
    o.set(x, 10 + k, WOOD[clamp([5, 4, 3, 3, 1, 0][k] + (n > 0.64 ? 1 : n < 0.34 ? -1 : 0), 0, 5)]);
  }
  for (let x = 0; x < FEIN; x++) for (let k = 16; k < 19; k++) dunkler(o, x, k, 0.55);
  const p = new Bildwerk();
  const E = iron(1344, ROST, 0.24);
  // ---- Säge: ein Blatt mit Zähnen, der Griff aus Holz
  p.path([at(7, 13, 2), at(7, 17, 3), at(6.4, 21, 2)], [0.9, 0.9], IRON, E, { group: 1, step: 3 });
  p.slab(at(7, 44, 1), [3.6, 13, 0.8], IRON, (t, q, up) => {
    // an der Schneide klebt, was sie zuletzt zerteilt hat
    const y = FEIN - q[1];
    if (t.x > 2.6 && Math.floor(y / 1.5) % 2) return PITCH;
    if (t.x > 0.6 - (y - 36) * 0.03 && cloud(q[0] / 2, y / 6, 0, 1345) > 0.52) return ROST[t.x > 2 ? 1 : 2];
    t.l = t.x < -2.6 ? 0.9 : 0.62;
    return E(t, q, up);
  }, { group: 2 });
  p.path([at(7, 20.6, 2), at(4.4, 24, 2.6), at(4.6, 30, 2.6), at(8.6, 32.6, 2)], [2.4, 2.8], WOOD, (t, q) => void (t.l += cloud(q[0] / 1.6, q[1] / 8, 0, 1346) > 0.62 ? -0.16 : 0.06), { group: 3, step: 4 });
  p.path([at(8, 21, 1), at(10.4, 26, 1.4), at(9.6, 31.4, 1)], [1.7, 1.9], WOOD, undefined, { group: 4, step: 4 });
  // ---- Bündel: Schienbeine, mit Bast umwickelt
  for (const [i, x] of [22.4, 26, 29.8].entries()) {
    const G = new Gebein(p, i === 1 ? BEIN : ALT, 1, 1347 + i, { dirt: 0.8, much: 0 });
    G.shaft(at(x + (i - 1) * 0.3, 24.4 + (i & 1), i === 1 ? 4 : 2), at(x + (i - 1) * 1.9, 52 + (i & 1) * 2.6, i === 1 ? 4 : 1), 1.9);
  }
  for (let k = 0; k < 3; k++) p.path([at(19, 28.4 + k * 1.7, 3), at(26, 29.4 + k * 1.7, 7.4), at(33, 28 + k * 1.7, 3)], [0.95, 0.95], WACHS, (t, q) => void (t.l = 0.2 + 0.4 * t.l + zig(q[0] * 0.8) * 0.16), { group: 20 + k, step: 4 });
  p.path([at(26, 12.4, 3), at(25.4, 20, 5), at(26.2, 29, 7)], [0.8, 0.8], WACHS, (t, q) => void (t.l = 0.3 + 0.3 * t.l + zig(q[1] * 0.8) * 0.18), { group: 24, step: 4 });
  // ---- Zange: zwei Schenkel über Kreuz, unten das Maul
  for (const s of [1, -1]) p.path([at(48.4 + s * 4.6, 18, 1), at(48.4 + s * 3.8, 27, 2 + s), at(48.4 - s * 0.4, 37, 2 + s), at(48.4 - s * 4.2, 43.6, 2), at(48.4 - s * 1.2, 51.4, 2)], (t) => 1.5 - 0.5 * Math.abs(t - 0.55), IRON, E, { group: 30 + s, step: 5 });
  p.orb(at(48.4, 36.6, 4), [2, 2, 1.4], IRON, (t) => void (t.l += 0.1), { group: 33 });
  p.path([at(44, 13, 2), at(44, 18, 2)], [0.8, 0.8], IRON, E, { group: 34 });
  // ---- Kelle, der Rand grün vom Sud
  p.path([at(58.6, 13, 2), at(58.2, 28, 2), at(58.6, 44, 2)], [1.1, 1.4], IRON, E, { group: 40, step: 5 });
  p.orb(at(58.6, 49, 2), [5.2, 4.4, 4], IRON, (t, q, up) => (t.y > 2.2 ? hex('#1c5a3a') : t.y > 1.4 ? void (t.l += 0.3) : E(t, q, up)), { group: 41 });
  return davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 3, dy: 3, k: 0.45 });
}

/** Die Tischplatte von oben: Kerben im Holz, darauf liegt, was noch in den Kessel soll */
function tisch(): Pix {
  const o = grund(rows(WOOD, 1632, (x, y, r) => (y % 11 === 0 ? 1 : 3 + (r < 0.12 ? 1 : r > 0.85 ? -1 : 0) + (x === 0 ? 1 : 0))), HOLZ);
  const at = ort(FEIN);
  // Hiebe des Beils, dunkle Ringe von Töpfen
  for (let k = 0; k < 9; k++) {
    const h = (i: number): number => cloud(k * 7.1, i * 3.3, 0, 1633);
    const x0 = 6 + h(0) * 48,
      y0 = 4 + h(1) * 54,
      L = 4 + h(2) * 6;
    for (let i = 0; i < L; i++) {
      const x = Math.round(x0 + i),
        y = Math.round(y0 + i * (h(3) - 0.5) * 1.4);
      o.set(x, y, WOOD[0]);
      o.set(x, y + 1, WOOD[5]);
    }
  }
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) if (Math.abs(Math.hypot(x - 44, y - 13) - 9.4) < 1.2 && cloud(x / 4, y / 4, 0, 1634) > 0.4) dunkler(o, x, y, 0.66);
  const p = new Bildwerk();
  const G = new Gebein(p, BEIN, 1, 1635, { dirt: 0.6, much: 0.7 }),
    A = new Gebein(p, ALT, 1, 1636, { dirt: 0.9, much: 0.7 });
  G.shaft(at(25, 14.4, 0), at(55, 17, 0), 2.3);
  A.shaft(at(7, 52, 0), at(28, 49, 0), 2.1);
  A.shaft(at(33, 58, 0), at(44, 54, 0), 1.3);
  G.schaedel(rot(24, -14, -12), at(16, 23.6, 4), 1.62, { gaps: [2, 5], lose: true });
  A.schaedel(rot(-30, -16, 16), at(45, 42, 4), 1.56, { gaps: [1, 6], lose: true, hole: [1.8, 9.2, 2.6, 1] });
  return davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 3, dy: 3, k: 0.5 });
}

export const siedereiFein: Fein = {
  ...tafelbild(T.BH_HERD, 4, 2, feuerstelle),
  [T.BH_HAKEN]: haken,
  [T.BH_TABLETOP]: tisch,
};
