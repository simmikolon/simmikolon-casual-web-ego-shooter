// Kulisse der Nebelklamm in voller Feinheit: tote Bäume, Schilf, Farn, Ranken und Seerosen, Leuchtpilze, die verhüllten Wächter, Grabmale und
// Schädel. Kristall und Tropfstein stehen in klamm-stein.ts, die Steintür in klamm-tuer.ts.
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { BONE, WOOD } from '../tiles/common';
import { Gebein } from './gebein';
import { geaest, seeblatt, seebluete, wedel } from './gewaechs';
import { gown } from './kloster';
import { add, Bildwerk, cloud, crack, folds, leaf, mix, plate, rot, stalk, stone, sub, tafel, TAU, turn, type Deko, type Skin, type V3 } from './werkzeug';

const OUT = hex('#06080b');
const VOID: Col = hex('#050608');
const DARK: Col[] = [VOID, VOID];
const black: Skin = () => VOID;
const STONE = ramp('#15131c', '#262433', '#3b384d', '#555169', '#74708a', '#9a96ae');
const GRAVE = ramp('#12161a', '#222a2e', '#364146', '#4f5d61', '#6e7d7f', '#93a19f');
const MOSS = ramp('#0f281c', '#1a4229', '#2c6438', '#478c48', '#74b863');
const BARK = ramp('#0b0907', '#1a1512', '#2b231d', '#40352b', '#5a4b3c', '#74634f');
const LEAF = ramp('#0a1c13', '#133320', '#1f4f2d', '#317440', '#4c9a50', '#7cc46c');
const DRY = ramp('#1c1710', '#383020', '#5a4e30', '#807144', '#a89a62');
const STEM = ramp('#18242a', '#2c4046', '#4c676c', '#77928f', '#a5bdb6', '#d3e4dc');
const CAP = ramp('#0b161e', '#142932', '#1f404b', '#2e5c66', '#47808a', '#6ca8a8');
const GLOW_T = [emi('#0e5f66'), emi('#1fc2b4'), emi('#6dffe6'), emi('#e2fff8')];
const GLOW_G = [emi('#2f5a10'), emi('#78c81e'), emi('#c4ff5a'), emi('#f4ffd0')];
const GLOW_V = [emi('#4a2496'), emi('#9a56f6'), emi('#d2a6ff'), emi('#f4e6ff')];
const GHOST = [emi('#0f6a45'), emi('#3dffa6'), emi('#d4ffe9')];
const pair = [1, -1] as const;

// ---------------------------------------------------------------- Wald

/** Toter Baum: ein krummer Stamm mit kahlen Ästen */
function baum(seed: number, lean: number): Pix {
  const W = 154,
    H = 210;
  const p = new Bildwerk();
  geaest(p, { seed, R: BARK, moss: MOSS, wide: 74, high: 204, trunk: 62, r: 10.4, lean, gnarl: 1, fork: 2, root: 0.94, hole: { y: 40, r: 4.4, dark: VOID } });
  return plate(p, W, H, { ay: H - 2 });
}

/** Ranken und Moosbärte, die von einem Sims hängen */
function ranke(seed: number): Pix {
  const W = 48,
    H = 80;
  const p = new Pix(W, H);
  const rng = mulberry32(seed);
  for (let lay = 1; lay < 3; lay++) for (let k = 0; k < 5; k++) {
    let x = 4 + ((k + 0.2 + rng() * 0.6) / 5) * (W - 8);
    const L = [0, 32, 16][lay] + rng() * [0, 44, 28][lay],
      ph = rng() * TAU;
    const nodes: [number, number, number][] = [];
    for (let y = 0; y < L && y < H - 3; y++) {
      x = Math.max(3, Math.min(W - 4, x + Math.sin(y * 0.13 + ph) * 0.3));
      p.set(x, y, BARK[2 + (y & 1)]);
      if (y % 5 === lay) nodes.push([x, y, (Math.floor(y / 5) & 1 ? 1 : -1) * (0.7 + rng() * 0.5)]);
    }
    // die Blätter liegen wie Dachziegel übereinander: unten zuerst
    for (const [X, Y, side] of nodes.reverse()) leaf(p, X, Y, Math.PI / 2 - side, (6.4 - (Y / L) * 2) * (0.85 + rng() * 0.3), 1.9, LEAF, 0.6 + lay * 1 + (rng() - 0.5) * 0.7, { curl: side * 0.5 });
    leaf(p, x, Math.min(H - 6, L), Math.PI / 2, 4.6, 1.5, LEAF, 1.4 + lay);
  }
  // ---- Moospolster auf der Kante, daraus hängen Fäden
  for (let x = 0; x < W; x++) {
    const h = 3 + 4 * cloud(x / 5, seed, 0, 3);
    for (let y = 0; y < h; y++) p.set(x, y, MOSS[y < 1 ? 4 : y > h - 1.5 ? 0 : cloud(x / 2, y / 1.6, seed, 4) > 0.5 ? 3 : 2]);
    if (rng() < 0.3) stalk(p, x, h, 0, 3 + rng() * 8, 0, 1, 1, MOSS, 2, 0.6);
  }
  p.outline(OUT);
  return p;
}

/** Schilf am Ufer: Halme mit Knoten, lange geknickte Blätter, braune Kolben */
function schilf(seed: number): Pix {
  const W = 45,
    H = 65;
  const p = new Pix(W, H);
  const rng = mulberry32(seed);
  for (let lay = 0; lay < 3; lay++) for (let k = 0; k < 7; k++) {
    const x = 5 + ((k + rng()) / 7) * (W - 10),
      h = (30 + rng() * 28) * (1 - lay * 0.14);
    const out = (x - W / 2) * 0.3 + (rng() - 0.5) * 8;
    const dry = rng() < 0.2;
    leaf(p, x, H - 1, -Math.PI / 2 + out / h, h, 1.5 + rng() * 0.5, dry ? DRY : LEAF, (dry ? 0.8 : 0.7) + lay * 0.9, { curl: (out / h) * 1.7 + (rng() - 0.5) * 0.5, shape: (t) => (1 - t) ** 0.5 * (0.7 + 0.5 * Math.sin(Math.PI * t)) });
  }
  for (const [x, h, d] of [[12, 54, -3], [24, 61, 1], [33, 48, 4]]) {
    stalk(p, x, H - 1, d, -h, -d * 0.4, 1.8, 1.2, LEAF, 1.4, 3.6);
    // Kolben: samtig, eine helle Kante, oben der dürre Rest der Blüte
    const X = Math.round(x + d),
      Y = H - 1 - h;
    for (let j = 0; j < 12; j++) for (let i = -1; i < 2; i++) if (j > 0 && j < 11 || i === 0) p.set(X + i, Y + 3 + j, WOOD[(i < 0 ? 4 : i ? 1 : 3) - (cloud(i, j / 2, x) > 0.6 ? 1 : 0)]);
    p.rect(X, Y - 1, 1, 4, DRY[4]);
  }
  p.outline(OUT);
  return p;
}

/** Farnwedel am Boden: hinten dunkel, vorn hell, junge Triebe noch eingerollt */
function farn(seed: number): Pix {
  const p = new Pix(60, 35);
  const rng = mulberry32(seed);
  // (jeder Wedel hat seinen eigenen dunklen Rand: so liegen sie sichtbar übereinander)
  for (const [u, L, k] of [[0.02, 26, 0.7], [0.98, 26, 0.7], [0.36, 25, 0.9], [0.64, 25, 0.9], [0.17, 26, 1.7], [0.84, 26, 1.7], [0.5, 24, 2], [0.3, 19, 2.9], [0.72, 20, 2.9]]) {
    const a = -Math.PI * (0.1 + u * 0.8) + (rng() - 0.5) * 0.08;
    const q = new Pix(60, 35);
    wedel(q, 30 + Math.cos(a) * 2, 34, a, L, Math.cos(a) * 1.05, { n: 11, leaf: 5.4, w: 0.5, R: LEAF, k: k + 0.7, fold: 1.15 });
    q.outline(LEAF[0]);
    p.blit(q, 0, 0);
  }
  for (const [x, d] of [[26, -1], [35, 1]]) {
    stalk(p, x, 34, d * 2, -13, d * 2, 1.4, 1, LEAF, 2, 4);
    for (let i = 0; i < 9; i++) p.set(x + d * 2 + d * (1.8 - i * 0.12) * Math.cos(i * 0.8 - 1.4), 21 - 1.6 + (1.8 - i * 0.12) * Math.sin(i * 0.8 - 1.4), LEAF[4]);
  }
  p.outline(OUT);
  return p;
}

/** Seerosenblatt, liegt flach auf dem Wasser; manche tragen eine Blüte */
function seerose(bloom: boolean): Pix {
  const p = new Pix(40, 40);
  seeblatt(p, 19.6, 20, 17.4, 0.05, 2.2, 3, LEAF, DRY);
  if (bloom) seebluete(p, 17, 19, 1, ramp('#4c4164', '#7c6f98', '#b0a4c8', '#dcd2ea', '#f8f4ff'), hex('#b8862a'), emi('#ffd75a'));
  return p;
}

// ---------------------------------------------------------------- Leuchtpilze

/** ein Hut mit Lamellen auf einem Stiel; lit = wie hell er gerade ist */
function hut(p: Bildwerk, c: V3, r: number, h: number, foot: V3, thick: number, G: Col[], lit: number, seed: number, small: boolean): void {
  const g = 100 * seed;
  // ---- Stiel: faserig, unten knollig, die Manschette hängt in Fetzen
  const mid = add(mix(foot, c, 0.5), [(seed & 1 ? 1 : -1) * thick * 0.4, 0, 0]);
  p.path([foot, mid, add(c, [0, -0.4, 0])], (t) => thick * (1.25 - 0.55 * Math.min(1, t * 1.7) + (t < 0.14 ? 0.5 - t * 3 : 0)), STEM, (t, w) => {
    const a = Math.atan2(t.nx, t.nz);
    if (cloud(a * 3 + 9, w[1] / 9, seed) > 0.62) t.l -= 0.16;
    else if (cloud(a * 3 + 9, w[1] / 9, seed) < 0.3) t.l += 0.08;
    // von oben fällt Schein auf den Stiel
    if (!small && w[1] > c[1] - r * 0.5 && t.l > 0.36 && cloud(w[0] / 2, w[1] / 3, seed, 4) > 0.5) return G[0];
  }, { group: g, step: 4 });
  if (!small) {
    const y = foot[1] + (c[1] - foot[1]) * 0.62;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      const b = add(mix(foot, c, 0.62), [Math.sin(a) * thick * 0.8, 0, Math.cos(a) * thick * 0.8]);
      p.bar([b[0], y, b[2]], [b[0] + Math.sin(a) * thick * 0.9, y - thick * (0.9 + 0.5 * cloud(i * 1.7, seed)), b[2] + Math.cos(a) * thick * 0.9], thick * 0.42, 0.6, STEM, (t) => void (t.l += 0.08), { group: g + 1 });
    }
  }
  // ---- Lamellen: leuchtende Blätter, die von der Mitte ausstrahlen
  p.orb(add(c, [0, 0.6, 0]), [r * 0.94, h * 0.12, r * 0.94], G, (t) => {
    const a = Math.atan2(t.x, t.z),
      d = Math.hypot(t.x, t.z) / r;
    const u = ((a / TAU) * (small ? 14 : 34) + 40) % 1;
    const q = (u < 0.42 ? 0 : 1) + (d > 0.72 ? 1 : 0) + lit;
    return G[Math.max(0, Math.min(3, q - (d < 0.3 ? 1 : 0)))];
  }, { group: g + 2 });
  // ---- Hut: die Haut spannt sich über die Kuppe, am Rand reißt sie ein; Tupfen glühen
  p.orb(c, [r, h, r], CAP, (t, w) => {
    if (small) {
      // junge Hüte scheinen durch
      return G[Math.max(0, Math.min(3, Math.floor(t.l * 2.6 + lit * 0.7)))];
    }
    const a = Math.atan2(t.x, t.z),
      e = t.y / h;
    if (cloud(a * 4 + 20, e * 2.4, seed) > 0.66) t.l -= 0.1;
    if (e < 0.1) return G[Math.min(3, 1 + lit)];
    if (e < 0.2) t.l += 0.14;
    for (let i = 0; i < 13; i++) {
      const A = i * 2.4 + seed,
        E = 0.24 + 0.7 * ((i * 0.618 + seed * 0.3) % 1);
      const R = Math.sqrt(1 - E * E);
      const d = Math.hypot(t.x / r - Math.sin(A) * R, t.y / h - E, t.z / r - Math.cos(A) * R);
      const s = 0.05 + 0.055 * ((i * 0.37) % 1);
      if (d < s) return G[Math.min(3, 1 + lit + (d < s * 0.5 ? 1 : 0))];
      if (d < s + 0.05) t.l -= 0.14;
    }
    void w;
  }, { group: g + 3, clip: (_x, y) => y > -0.4 });
}

/** Großer Leuchtpilz: fahler Stiel, dunkler Hut mit glühenden Tupfen und leuchtenden Lamellen; atmet in zwei Bildern */
function pilz(frame: number, G: Col[], seed: number): Pix {
  const p = new Bildwerk();
  hut(p, [0, 46 + frame * 0.6, 0], 32, 28, [seed & 1 ? 2 : -2, 1, 0], 6, G, frame, seed - 60, false);
  // am Fuß wachsen kleine nach
  hut(p, [12, 11, 8], 5.6, 5.4, [10, 0, 8], 1.7, G, frame, 7, true);
  hut(p, [-12, 7.6, 9], 4.2, 4, [-10, 0, 9], 1.4, G, frame, 8, true);
  return plate(p, 70, 80, { tilt: -9, ay: 77 });
}

/** Ein Büschel kleiner Leuchtpilze am Boden */
function pilzBusch(frame: number, G: Col[], seed: number): Pix {
  const p = new Bildwerk();
  [[-15, 14, 7.4, 2], [0, 23, 9.6, 0], [15, 16, 8, 3], [22, 9, 4.6, 6], [-7, 7, 4.6, 8], [7, 8, 4, 9], [-22, 6, 3.6, 5]].forEach(([x, y, r, z], i) => hut(p, [x, y, z], r, r * 0.86, [x * 0.7, 0, z], 1.5 + r * 0.07, G, frame, seed - 63 + i * 3, true));
  const o = plate(p, 55, 35, { tilt: -6, ay: 32 });
  for (const x of [8, 20, 31, 45]) stalk(o, x, 34, (x & 3) - 1.5, -5 - (x % 5), 1, 1.6, 0.9, MOSS, 1, 3);
  o.outline(OUT);
  return o;
}

// ---------------------------------------------------------------- Stein und Gebein

/** Wächterfigur: eine verhüllte Gestalt aus Stein auf einem Sockel; in der Kapuze glimmen zwei Augen */
function statue(): Pix {
  const W = 55,
    H = 120;
  const p = new Bildwerk();
  const S = stone(71, { moss: MOSS, high: 40, cracks: 1.3 });
  const cloth = folds(3, 4, 0.12, S);
  // ---- Sockel mit Kehle
  tafel(p, [0, 7, 0], [23, 7.4, 13], STONE, S, { group: 1 });
  tafel(p, [0, 16, 0], [20, 2, 11], STONE, S, { group: 2 });
  tafel(p, [0, 1.4, 1], [26, 2, 14], STONE, S, { group: 3 });
  // ---- Gewand in Bahnen, Leib, Schulterkragen
  gown(p, 66, 19, [9.4, 7], [16, 10], 10, cloth, 2, STONE);
  p.orb([0, 72, 0], [11.6, 13, 8], STONE, cloth, { group: 150 });
  for (let j = 0; j < 3; j++) {
    const wide = [9, 12, 14.4][j],
      y = [87, 83, 77][j];
    p.path(Array.from({ length: 9 }, (_, i): V3 => {
      const a = (i / 8 - 0.5) * 3.3;
      return [Math.sin(a) * wide, y - [4, 6, 8][j] * Math.cos(a) ** 2 + 0.6 * Math.sin(i * 2.3 + j), Math.cos(a) * (5.4 + j * 1.6)];
    }), [2.9, 2.9], STONE, S, { group: 170 - j, step: 3 });
  }
  // ---- Kapuze: ein Wulst um das Dunkel
  p.orb([0, 98, -1], [11, 14.6, 10.4], STONE, S, { group: 180, clip: (x, y, z) => z < 2 || Math.hypot(x / 7.4, (y + 3) / 10.4) > 1 });
  p.path([[0, 110, 1], [1, 114, -3], [3, 114, -7]], [3.4, 1], STONE, S, { group: 180 });
  p.orb([0, 95, 3], [7.4, 10.6, 6], DARK, black, { group: 181 });
  p.path(Array.from({ length: 13 }, (_, i): V3 => {
    const a = (i / 12) * TAU - Math.PI / 2;
    return [Math.cos(a) * 7.8, 95 + Math.sin(a) * 10.8, 7.6 + 1.2 * Math.sin(a)];
  }), [1.9, 1.9], STONE, (t, w, up) => ((t.l += 0.05), S(t, w, up)), { group: 182, step: 2 });
  // ---- weite Ärmel, darin die Hände: Knochen, zum Gebet gefaltet
  for (const s of pair) {
    p.path([[s * 12, 81, 1], [s * 15, 66, 7], [s * 5, 61, 13]], [5, 4.6], STONE, cloth, { group: 190 + s, step: 4 });
    for (let i = 0; i < 3; i++) p.path([[s * (12 - i * 3.4), 60, 8 + i * 2], [s * (12.4 - i * 3.4), 52, 8 + i * 1.6], [s * (11.4 - i * 3), 46 + i * 3, 7 + i * 1.4]], [2.8, 1.2], STONE, S, { group: 200 + i + s * 4 });
    for (let i = 0; i < 4; i++) p.path([[s * 2.4, 60 + i * 1.9, 16], [s * (0.8 - i * 0.1), 64 + i * 1.8, 18.4 - i * 0.6], [s * -0.6, 68 + i * 1.3, 18 - i]], [1.2, 0.8], STONE, (t) => void (t.l += 0.14), { group: 210 + i + s * 5, step: 2 });
  }
  const o = plate(p, W, H, { tilt: 2, ay: H - 2 });
  for (const x of [24, 31]) {
    o.rect(x - 1, 23, 3, 2, GLOW_T[1]);
    o.rect(x, 23, 1, 1, GLOW_T[3]);
    o.set(x + (x < 27 ? 1 : -1), 25, GLOW_T[0]);
  }
  return o;
}

/** Grabmal: 0 = runder Stein, 1 = Kreuz, 2 = schiefer Stein, 3 = Obelisk. Moos am Fuß, bei manchen glimmt eine Inschrift */
function grab(kind: number): Pix {
  const [W, H] = [[56, 70], [49, 84], [56, 70], [42, 98]][kind];
  const p = new Bildwerk();
  const S = stone(820 + kind, { moss: MOSS, high: 34, cracks: 1.4 });
  if (kind === 1) {
    tafel(p, [0, 40, 0], [6.6, 40, 4], GRAVE, S, { group: 1 });
    tafel(p, [0, 59, 0.6], [22.4, 6.6, 4], GRAVE, S, { group: 1, clip: (x, y) => !(x > 17 && y > -2 + 2 * Math.sin(x)) });
    p.orb([0, 59, 4], [4.4, 4.4, 2], GRAVE, S, { group: 2 });
    for (const [x, y] of [[0, 78], [-19, 59], [0, 47]]) p.orb([x, y, 4], [2.6, 2.6, 1.4], GRAVE, S, { group: 2 });
    tafel(p, [0, 5, 1], [14, 5.6, 8], GRAVE, S, { group: 3 });
    // Efeu? nein: eine dürre Wurzel hält ihn fest
    p.path([[-14, 0, 10], [-7, 12, 9], [2, 20, 7], [7, 32, 5], [3, 42, 6]], [2.2, 0.8], BARK, (t, w) => void (t.l += cloud(w[0], w[1] / 5, 0, 3) > 0.6 ? -0.16 : 0.04), { group: 4, step: 4 });
  } else if (kind === 3) {
    const m = rot(0, 0, 1.4);
    p.slab([0, 50, 0], [10, 40, 7], GRAVE, (t, w, up) => {
      if (t.nz > 0.5) t.l = Math.abs(t.x) > 10 - 1.6 - (t.y + 40) * 0.034 ? (t.x < 0 ? 0.74 : 0.26) : 0.5;
      return S(t, w, up);
    }, { m, group: 1, clip: (x, y) => Math.abs(x) < 10 - (y + 40) * 0.034 && !(y > 30 && Math.abs(x) > (40 - y) * 0.78) });
    tafel(p, [0, 6, 1], [18, 6, 10], GRAVE, S, { group: 2 });
    tafel(p, [0, 14, 0.6], [14.6, 3, 8.6], GRAVE, S, { group: 3 });
  } else {
    const lean = kind === 2 ? 8 : 0;
    const m = rot(0, 0, lean);
    const w = kind === 2 ? 19 : 22;
    const top = 40;
    tafel(p, [kind === 2 ? -4 : 0, 32, 0], [w, 34, 5], GRAVE, S, {
      m,
      group: 1,
      clip: (x, y) => (y < top - w ? true : Math.hypot(x, y - (top - w)) < w) && !(kind === 2 && x > 6 && y > 12 + 3 * Math.sin(x * 0.7)),
    });
    // ein Band, das dem Bogen folgt
    if (!kind) p.path(Array.from({ length: 11 }, (_, i): V3 => add([kind === 2 ? -4 : 0, 32, 0], turn(m, [Math.cos((i / 10) * Math.PI) * (w - 4), top - w + Math.sin((i / 10) * Math.PI) * (w - 4), 5]))), [1.1, 1.1], GRAVE, S, { group: 2, step: 2 });
  }
  for (let i = 0; i < 7; i++) p.orb([(i - 3) * W * 0.13, -1, 6 + (i & 1) * 3], [W * 0.12, 3.4 + (i % 3), 5], BARK, (t, w) => void (t.l += cloud(w[0] / 3, w[1] / 2, 0, i) > 0.6 ? 0.08 : -0.12), { group: 500 + i });
  const o = plate(p, W, H);
  const rng = mulberry32(800 + kind);
  // ---- Inschrift
  const zeichen = (x: number, y: number, c: Col, d: Col): void => {
    const k = Math.floor(rng() * 5);
    for (const [i, j] of [[0, 0], [0, 1], [0, 2], [0, 3], ...(k > 1 ? [[1, 0], [2, 1]] : [[1, 3], [2, 2]]), ...(k & 1 ? [[2, 3]] : [[1, 1]])]) if (o.has(x + i, y + j)) {
      o.set(x + i, y + j, c);
      if (o.has(x + i + 1, y + j + 1) && d !== c) o.set(x + i + 1, y + j + 1, d);
    }
  };
  if (kind === 0 || kind === 2) for (const y of [34, 41, 48]) for (let x = 0; x < (y === 41 ? 22 : 26); x += 5) if (rng() < 0.85) zeichen((kind === 2 ? 11 : 15) + x + Math.round((y - 41) * (kind === 2 ? -0.14 : 0)), y, GRAVE[1], GRAVE[4]);
  if (kind === 0) {
    // im Bogenfeld glimmt ein Zeichen: ein Auge über einem Stab
    for (let a = 0; a < 26; a++) {
      const t = (a / 26) * TAU;
      o.set(28 + Math.cos(t) * 6, 18 + Math.sin(t) * 3.6, GHOST[a % 5 ? 1 : 0]);
    }
    o.rect(27, 17, 2, 2, GHOST[2]);
    o.rect(27, 23, 1, 6, GHOST[1]);
    o.rect(25, 25, 5, 1, GHOST[0]);
  }
  if (kind === 3) for (let i = 0; i < 6; i++) {
    const y = 26 + i * 8;
    if (i === 3) continue;
    o.rect(19, y, 1, 5, GHOST[1]);
    o.rect(20, y + (i % 3), 2, 1, GHOST[1]);
    if (i & 1) o.rect(22, y + 1, 1, 4, GHOST[0]);
    o.set(19, y + 2, GHOST[2]);
  }
  for (let k = 0; k < W * 0.5; k++) stalk(o, 3 + rng() * (W - 6), H - 1, (rng() - 0.5) * 7, -4 - rng() * 9, (rng() - 0.5) * 3, 1.7, 0.9, MOSS, rng() * 1.2, 1.6 + rng() * 2);
  o.outline(OUT);
  return o;
}

/** Schädelhaufen: drei Schädel, dazwischen lose Knochen, Moos wächst darüber */
function schaedel(): Pix {
  const p = new Bildwerk();
  const G = new Gebein(p, BONE, 1.1, 91, { much: 0.5, dirt: 0.8 });
  for (const [x, y, z, s, yaw, pitch, roll, jaw] of [[-12, 16, 5, 1.42, 34, 12, -14, 0], [12, 15.4, 6, 1.36, -30, 6, 12, 0], [0.4, 23, -1, 1.5, -6, 2, 5, 1]]) {
    const m = rot(yaw, pitch, roll);
    G.schaedel(m, sub([x, y, z], turn(m, [0, 10.7 * s, 0])), s, { gaps: [1, 5], hole: x < -5 ? [2.2, 9, 1.6, 1.2] : undefined, jaw: jaw ? undefined : undefined });
  }
  G.shaft([-20, 1.6, 9], [-7, 3, 13], 0.9);
  G.shaft([5, 1.8, 13], [20, 1.4, 9], 0.9);
  G.shaft([-6, 4, 11], [7, 2.4, 14], 0.8);
  for (const [x, s] of [[-17, 1], [17, -1]]) p.path([[x, 1, 2], [x + s * 1.4, 8, 1], [x + s * 5, 11, 2]], [1, 0.6], BONE, G.B, { group: 60 + x, step: 3 });
  return plate(p, 44, 28, { tilt: 6, ay: 26 });
}

const RIPPE = ramp('#22242f', '#454959', '#6f7489', '#9ca2b4', '#c6ccd8', '#eef2f7');
const REIF = ramp('#4c6288', '#7089ae', '#98b0cf', '#bfd3e8', '#e0ecf8', '#fbfdff');

/** Reif: weiche Dellen, an der Lichtseite glitzern Kristalle */
const reif =
  (seed: number): Skin =>
  (t, w) => {
    const n = cloud(w[0] / 5, w[1] / 4, w[2] / 5, seed);
    t.l = t.l * 0.86 + 0.1 + (n > 0.64 ? 0.08 : n < 0.32 ? -0.1 : 0);
    if (t.l > 0.62 && cloud(w[0] / 1.1, w[1] / 1.1, w[2] / 1.1, seed + 1) > 0.86) t.l = 0.99;
  };

/** Rippenbogen eines großen Tiers, halb im Boden: rissig, Reif liegt auf dem Rücken */
function rippen(): Pix {
  const p = new Bildwerk();
  const S = reif(12);
  for (const s of [-1, 1]) {
    const pts = Array.from({ length: 24 }, (_, i): V3 => {
      const t = i / 23,
        a = t * (s < 0 ? 1.48 : 1.44);
      return [s * (54 * Math.cos(a) - 4 * t), 4 + 121 * Math.sin(a), s];
    });
    p.path(pts, (t) => 6.9 - 4 * t + 0.4 * Math.sin(t * 21), RIPPE, (t, w, up) => {
      if (up > 0.55 && w[1] > 60 && cloud(w[0] / 5, w[1] / 8, 0, 21) > 0.3) {
        t.ramp = REIF;
        t.l = Math.max(0.6, t.l);
        return;
      }
      const g = cloud(Math.atan2(t.nx, t.nz) * 3 + 20, w[1] / 26 + w[0] / 26, 0, 22);
      t.l += Math.abs(g - 0.5) < 0.05 ? -0.16 : g > 0.74 ? 0.07 : 0;
      const c = crack(w, 23, 18, 1.6);
      if (c > 0) return RIPPE[c > 1 ? 0 : 1];
      if (c < 0) t.l += 0.1;
      if (cloud(w[0] / 5, w[1] / 7, w[2] / 5, 24) < 0.26) t.l -= 0.12;
    }, { group: 1 + s, step: 2 });
    for (let i = 0; i < 6; i++) p.orb([s * 54 + (i - 2.5) * 3.6, 0.6, 2 + (i & 1) * 4], [5, 4 + (i % 3), 5], REIF, S, { group: 5 + s });
  }
  return plate(p, 128, 132, { ay: 131 });
}

export const klammDeko: Deko = {
  rippen,
  klbaum0: () => baum(33, -0.1),
  klbaum1: () => baum(47, 0.12),
  klranke0: () => ranke(11),
  klranke1: () => ranke(12),
  klschilf: () => schilf(21),
  klfarn: () => farn(22),
  klseerose0: () => seerose(false),
  klseerose1: () => seerose(true),
  klstatue: statue,
  klschaedel: schaedel,
  ...Object.fromEntries([0, 1, 2, 3].map((k) => ['klgrab' + k, () => grab(k)])),
  ...Object.fromEntries([0, 1].flatMap((f) => [
    ['klpilz' + f, () => pilz(f, GLOW_T, 61)],
    ['klpilzg' + f, () => pilz(f, GLOW_G, 62)],
    ['klpilzv' + f, () => pilz(f, GLOW_V, 63)],
    ['klbusch' + f, () => pilzBusch(f, GLOW_T, 64)],
    ['klbuschg' + f, () => pilzBusch(f, GLOW_G, 65)],
  ])),
};
