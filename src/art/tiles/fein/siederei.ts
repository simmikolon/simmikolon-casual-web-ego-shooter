// Feine Kacheln der Siederei im Beinhaus: die Feuerstelle, in der statt der Scheite Knochen brennen, das Werkzeug an der Wand,
// der Tisch, der Kessel mit seinem Sud und die Balkendecke darüber.
import { Pix, emi, hex, ramp } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { Gebein } from '../../deko/gebein';
import { flamme, kerze, type Docht } from '../../deko/licht';
import { Bildwerk, cell, cloud, crack, iron, rot, zig, type Skin, type V3 } from '../../deko/werkzeug';
import { CRYPT, HEAT, IRON } from '../common';
import { T } from '../ids';
import { WOOD } from '../ossuar';
import { GRUEN, kopf } from './beinhaus';
import { blockwerk, GRUFT, rauchwand } from './beinhaus-mauern';
import { ALT, BEIN } from './gebein';
import { maserung } from './kloster-pfeiler';
import { bruch, Meissel, rauschen, zellen } from './meissel';
import { FEIN, davor, dunkler, ort, schein, tafelbild, vorn, type Fein } from './werk';

const PITCH = hex('#070908');
const ROST = ramp('#120a07', '#22140e', '#362217', '#4e3423', '#6a4a33');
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
  const o = blockwerk(1351, CRYPT, GRUFT, 4, 2);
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
  const o = rauchwand(1341);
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
  const m = new Meissel([WOOD]);
  const quer = maserung(1632, true),
    kerb = rauschen(1638, 16, 8);
  m.alle((x, y, i) => {
    // drei Bohlen, zwischen ihnen klafft es
    const k = Math.floor(y / 22),
      e = Math.min(y - k * 22, (k < 2 ? 22 : 20) - (y - k * 22));
    const [h, t] = quer(x, y);
    m.h[i] = (e < 0.9 ? 0.3 : e < 2 ? 2.2 : 3) + h - (e < 3 && kerb(x, y) > 0.7 ? 1.6 : 0) - (x < 1 ? 1.4 : 0);
    m.ton[i] = t * 0.6 + (cell(k, 1, 0, 1639) - 0.5) * 0.9;
  });
  m.riss(3, 33, 0.02, 24, 1640, { ast: 0, krumm: 0.12 });
  m.riss(62, 53, 3.12, 17, 1641, { ast: 0, krumm: 0.12 });
  const o = m.bild({ base: 2.75, ref: 3 });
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

/** Ein Tisch von der Seite (untere Hälfte): die Kante der Platte, darunter zwei Beine und unten der Steg; dahinter ist es dunkel */
function tischseite(): Pix {
  const m = new Meissel([WOOD]);
  const quer = maserung(1651, true),
    lang = maserung(1653, false),
    kerb = rauschen(1655, 14);
  m.alle((x, y, i) => {
    const bein = Math.min(x, FEIN - x),
      [hq, tq] = quer(x, y),
      [hl, tl] = lang(x, y);
    // im Dunkeln unter der Platte ahnt man die Bretter der Rückseite
    m.h[i] = 0.4 + hl * 0.4 - (x % 16 < 1 ? 0.8 : 0);
    m.ton[i] = -1.4 + tl * 0.3;
    if (y > 58) (m.h[i] = [3, 4, 4, 3, 1.4, 0.4][Math.floor(y - 58)] + hq), (m.ton[i] = tq * 0.5 - 0.4);
    if (bein < 8) (m.h[i] = (bein < 1 ? 2 : bein < 2 ? 3.6 : bein > 7 ? 2.6 : 4.2) + hl - (kerb(x, y) > 0.76 ? 1.3 : 0)), (m.ton[i] = tl * 0.6);
  });
  m.feld(0, 32, FEIN, 8, (x, y, i) => {
    const [h, t] = quer(x, y);
    m.h[i] = [5, 6, 6, 5.8, 5.6, 5, 3.4, 1.4][Math.floor(y - 32)] + h - (kerb(x, y) > 0.74 && y < 35 ? 1.8 : 0);
    m.ton[i] = 0.5 + t * 0.5;
  });
  // Zapfen, mit denen die Beine in der Platte sitzen
  for (const x of [4, 60]) m.feld(x - 1.5, 41, 3, 3, (_x, _y, i) => void ((m.h[i] += 1), (m.ton[i] -= 0.9)));
  m.riss(20, 34, 0.04, 17, 1656, { ast: 0, krumm: 0.1 });
  return m.bild({ base: 2.3, ref: 4 });
}

/** Balkendecke über Archiv und Siederei: schwere Balken, darüber Bretter, die sich geworfen haben; in einem fehlt ein Stück */
function balkendecke(): Pix {
  const m = new Meissel([WOOD]);
  const quer = maserung(1421, true),
    lang = maserung(1423, false),
    faul = rauschen(1425, 11),
    korn = rauschen(1426, 24),
    russ = rauschen(1427, 4);
  m.alle((x, y, i) => {
    const b = Math.floor(y / 32),
      e = y - b * 32;
    const ab = (russ(x, y) - 0.5) * 1.8;
    if (e < 12) {
      const r = Math.min(e, 12 - e),
        [h, t] = quer(x, y);
      // die Kanten sind mit dem Beil gebrochen, stellenweise frisst sie der Wurm
      m.h[i] = (r < 1 ? 3 : r < 2.2 ? 5 : 6) + h * 1.2 - (faul(x, y) > 0.7 && r < 4 ? 2 : 0) - (korn(x, y) > 0.92 ? 1.4 : 0);
      m.ton[i] = 0.5 + t * 0.6 + ab * 0.6 + (b ? -0.2 : 0.1);
      return;
    }
    const k = Math.floor(x / 16),
      f = Math.min(x - k * 16, (k + 1) * 16 - x),
      [h, t] = lang(x, y);
    m.h[i] = (f < 0.9 ? -1.2 : f < 2 ? 1 : 1.7) + h + (cell(k, b, 0, 1428) - 0.5) * 1.2 + (x - k * 16 - 8) * (cell(k, b, 1, 1428) - 0.5) * 0.12;
    m.ton[i] = 0.1 + t * 0.6 + (cell(k, b, 2, 1428) - 0.5) * 1.3 + ab * 0.6;
    // ein Brett ist gebrochen: dahinter Schwärze, am Rand stehen Splitter
    if (b === 1 && k === 2) {
      const s = y - 51 - (faul(x * 1.7, 3) - 0.5) * 9 - (korn(x, 5) - 0.5) * 5;
      if (Math.abs(s) < 4 && f > 0.9) (m.h[i] = -2.6), (m.ton[i] = -2.2);
    }
  });
  // zwei Nägel, wo ein Brett auf dem Balken liegt; darunter läuft der Rost
  for (let k = 0; k < 4; k++) for (const y of [6, 38]) {
    const x = k * 16 + 8 + (cell(k, y, 3, 1428) - 0.5) * 5;
    m.feld(x - 2, y - 2, 4, 4, (X, Y, i) => void (Math.hypot(X - x, Y - y) < 1.4 && ((m.h[i] += 0.9), (m.ton[i] = -1.6))));
  }
  m.riss(6, 5, 0.05, 40, 1429, { ast: 0.04, krumm: 0.14, tief: 2.6 });
  m.riss(58, 39, 3.08, 30, 1430, { ast: 0.04, krumm: 0.14, tief: 2.6 });
  return m.bild({ base: 2.35, ref: 4.6, k: 1.1 });
}

/** Der Kessel (sichtbar ab y 16): genietetes Eisen, verrußt und verrostet; über den Rand ist es gelaufen und angetrocknet */
function kessel(): Pix {
  const m = new Meissel([IRON, ROST]);
  const beule = bruch(1661, 5),
    korn = rauschen(1662, 26),
    rostig = rauschen(1663, 7),
    fein = rauschen(1664, 15),
    lauf = rauschen(1665, 13, 3),
    russ = rauschen(1666, 9, 4);
  m.alle((x, y, i) => {
    // rund: am hellsten links der Mitte
    const u = (x - 23) / 32;
    let h = 3 + beule(x, y) * 0.14 - (korn(x, y) > 0.86 ? 0.9 : 0),
      t = 1.5 - Math.abs(u) * 2.6;
    // zwei Bänder, unter denen die Bleche zusammenstoßen; darauf Niet an Niet
    for (const y0 of [20, 44]) {
      const v = y - y0;
      if (Math.abs(v) < 4) {
        h += 2.2 - (Math.abs(v) > 3 ? 1.2 : 0);
        t += 0.4;
        const w = ((x + 64) % 8) - 4,
          d = Math.hypot(w, v);
        if (d < 2.3) (h += 2.6 - d * 0.6), (t += 0.7);
      }
    }
    if (y < 17) h += 1.6;
    // unten schlägt das Feuer an
    t -= Math.max(0, (y - 46) / 9) * (0.6 + russ(x, y));
    if (rostig(x, y) * 0.6 + fein(x, y) * 0.4 + (lauf(x, y) - 0.5) * 0.3 > 0.665) (m.stoff[i] = 1), (t += 0.1), (h -= (korn(y, x) - 0.5) * 1.2);
    m.h[i] = h;
    m.ton[i] = t;
  });
  const o = m.bild({ base: 1.75, ref: 3.6 });
  // ---- der Sud: zähe Bahnen, unten ein Tropfen, neben ihnen eine Kruste
  for (const [x0, L, r] of [[10, 20, 2.1], [26, 11, 1.6], [45, 27, 2.4], [57, 14, 1.7]]) {
    const E = 16 + L;
    for (let y = 14; y < E + 5; y++) for (let x = x0 - 6; x <= x0 + 6; x++) {
      const v = (y - 14) / (E - 14);
      const cx = x0 + (cloud(x0, y / 7, 0, 1667) - 0.5) * 2.4;
      const w = y < E ? r * (1.5 - v * 0.9) + (y < 19 ? (19 - y) * 0.5 : 0) : Math.sqrt(Math.max(0, (r + 0.5) ** 2 - (y - E) ** 2));
      const d = (x + 0.5 - cx) / Math.max(0.5, w);
      if (Math.abs(d) < 1) o.set(x, y, SUD[Math.abs(d) > 0.66 ? (d > 0 ? 0 : 1) : d < -0.1 && d > -0.5 ? (y > E - 2 && y < E + 1 ? 5 : 4) : y > E + r * 0.4 ? 1 : 3]);
      else if (Math.abs(d) < 1.9 && cloud(x / 1.4, y / 5, 0, 1668) > 0.46) o.set(x, y, KRUSTE[cloud(x, y / 2, 0, 1669) > 0.55 ? 1 : 0]);
    }
  }
  return o;
}
const SUD = ['#0a4a2a', '#0f6a3c', '#169152', '#1fc070', '#6dffb0', '#dcffe9'].map((c) => emi(c));
const KRUSTE = [hex('#0c2a1b'), hex('#1b4a30')];

/** Der Sud: dick, mit fettigen Schlieren, Schaumnestern und Blasen, von denen eine gerade geplatzt ist */
function sud(): Pix {
  const m = new Meissel([SUD]);
  const feld = rauschen(1634, 4),
    fein = rauschen(1635, 9),
    zug = rauschen(1671, 3),
    dreh = rauschen(1672, 6),
    schaum = rauschen(1673, 5),
    korn = rauschen(1674, 28),
    perl = zellen(1675, 15);
  m.alle((x, y, i) => {
    const X = x + (zug(x, y) - 0.5) * 22 + (dreh(y, x) - 0.5) * 9,
      Y = y + (zug(y, x) - 0.5) * 22 + (dreh(x, y) - 0.5) * 9;
    const n = feld(X, Y) * 0.8 + fein(X, Y) * 0.2,
      s = n * 5 - Math.floor(n * 5);
    m.h[i] = 3 + (fein(X, Y) - 0.5);
    m.ton[i] = (n - 0.5) * 3.4 + (s > 0.88 ? 1 : 0);
    // Schaum: kleine Blasen dicht an dicht, sein Rand franst aus
    const f = schaum(x, y) + (korn(x, y) - 0.5) * 0.16;
    if (f > 0.69) {
      const [a, b] = perl(x, y);
      m.h[i] = 3.4 + Math.min(1, (b - a) * 2.4) * 0.8;
      m.ton[i] = b - a < 0.14 ? -0.8 : 0.5;
    } else if (f > 0.665) m.ton[i] -= 0.8;
  });
  for (const [bx, by, r, offen] of [[14, 18, 6, 0], [43, 12, 4.6, 0], [50, 44, 7.4, 0], [24, 47, 4.4, 0], [33, 30, 5.6, 1], [8, 39, 3.4, 0]]) {
    m.feld(bx - r - 3, by - r - 3, r * 2 + 6, r * 2 + 6, (x, y, i) => {
      const d = Math.hypot(x - bx, y - by) + (offen ? (korn(x, y) - 0.5) * 1.4 : 0);
      if (d > r + 2) return;
      if (d > r) return void (m.ton[i] -= 0.9);
      if (offen) (m.h[i] = d > r - 1.8 ? 5.6 : 1.4), (m.ton[i] = d > r - 1.8 ? 0.9 : -1.2);
      else {
        // eine Haut, durch die man hinuntersieht: der Rand hell, oben links ein Glanz
        m.h[i] = 3 + Math.sqrt(1 - (d / r) ** 2) * r * 0.62;
        m.ton[i] = d > r - 1.2 ? 0.4 : -0.6;
        if (Math.hypot(x - bx + r * 0.38, y - by + r * 0.4) < r * 0.2 + 0.3) m.fest[i] = SUD[5];
      }
    });
  }
  return m.bild({ base: 2.2, ref: 3.2, k: 0.7, schatten: 0.5 });
}

export const siedereiFein: Fein = {
  ...tafelbild(T.BH_HERD, 4, 2, feuerstelle),
  [T.BH_HAKEN]: haken,
  [T.BH_TABLETOP]: tisch,
  [T.BH_TABLE]: tischseite,
  [T.BH_BEAMS]: balkendecke,
  [T.BH_POT]: kessel,
  [T.BH_BREW]: sud,
};
