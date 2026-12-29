// Kulisse der Totenuhr, Teil 2: was in Garten, Gassen und Kammern steht, hängt und treibt – Galgenbäume, Räder, Pfähle, Käfige und
// Haken, Köpfe als Laternen, Kerzen auf Schädeln, Blumen, die aus Leichen wachsen, Leichenkarren, die Werkstatt des Häuters.
// Die Uhr selbst, der Tod über ihr und alles, was sich dreht, steht in totenuhr.ts; Leichen und Blut kommen aus graus.ts.
// 32 Pixel sind ein Schritt.
import { Pix, emi, ramp, type Col } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';
import {
  BLUT,
  FLAMME,
  FLEISCH,
  HAUT,
  LUMPEN,
  RAND,
  SCHWARZ,
  TALG,
  bleed,
  eye,
  face,
  flamme,
  gewendet,
  grasp,
  kerze,
  kette,
  klein,
  leib,
  limp,
  pool,
  rauh,
  run,
  strick,
  type Leib,
} from './graus';
import { Relief } from './relief';
import { drawSkull } from './schaedel';
import { BONE } from './tiles/common';
import { GOLD, LAUB, NACHT, drawGear } from './tiles/totenuhr';

const RINDE = ramp('#05060b', '#0f1019', '#1c1d29', '#2f2e3a', '#4a464e', '#736a66');
const RANKE = ramp('#05070d', '#0e121c', '#1a202f', '#2b3448', '#465067', '#757b8c');
const HALM = ramp('#0b1014', '#1b2323', '#343b31', '#5a5b43', '#8a8260');
export const HOLZ = ramp('#080609', '#17100f', '#2a1d19', '#422f27', '#604738', '#86694f');
export const EISEN = ramp('#06070c', '#12141d', '#23262f', '#3b3f4c', '#5f6472', '#9096a2');
/** Was hier blüht oder umgeht, leuchtet blau */
export const BLAU = ['#10308c', '#2a66ea', '#74b0ff', '#e6f3ff'].map((c) => emi(c));
const PAPIER = ramp('#3b3022', '#7d6b4c', '#b7a279', '#dccfa6');

// ---------------------------------------------------------------- Haltungen

type P2 = [number, number];
/** Am Strick */
export const HAENGT: Leib = {
  w: 34, h: 72, seed: 1, head: [19, 13], neck: [17, 19], tilt: 0.35, shoulder: [[11.5, 21], [22.5, 21]], elbow: [[9.5, 30], [24.5, 31]], hand: [[10, 40], [24, 41]],
  hip: [[13.5, 39], [20.5, 39]], knee: [[13, 51], [20.5, 52]], foot: [[13.5, 63], [19.5, 64]], wear: 'hose',
};
/** An den Füßen */
export const KOPFUEBER: Leib = {
  w: 36, h: 76, seed: 2, head: [18, 61], neck: [18, 55], tilt: 3.14, shoulder: [[23.5, 52], [12.5, 52]], elbow: [[25, 60], [10.5, 60]], hand: [[23, 69], [12, 70]],
  hip: [[21.5, 34], [14.5, 34]], knee: [[22, 21], [13, 22]], foot: [[19, 8], [17, 9]], toe: [0, -1], wear: 'nackt',
};
/** Aufgespießt, die Arme ausgebreitet */
const PFAHL: Leib = {
  w: 44, h: 72, seed: 3, head: [22, 14], neck: [22, 20], tilt: -0.4, shoulder: [[16, 22], [28, 22]], elbow: [[8, 25], [36, 26]], hand: [[6, 36], [38, 38]],
  hip: [[18.5, 41], [25.5, 41]], knee: [[14, 52], [30, 52]], foot: [[13, 64], [32, 63]], wear: 'hose',
};
/** Hingeworfen: so liegt er, wie man ihn dreht */
const WIRR: Leib = {
  w: 46, h: 72, seed: 4, head: [20, 9], neck: [22, 15], tilt: 0.7, shoulder: [[17, 18], [28, 17]], elbow: [[9, 24], [37, 13]], hand: [[13, 34], [42, 22]],
  hip: [[19.5, 37], [26.5, 37]], knee: [[14, 47], [33, 46]], foot: [[18, 59], [31, 59]], wear: 'hose',
};

/** Dreht eine Haltung um ihre Mitte und setzt sie in ein w × h großes Bild */
export function gedreht(o: Leib, a: number, w: number, h: number): Leib {
  const c = Math.cos(a),
    s = Math.sin(a);
  const q = ([x, y]: P2): P2 => [w / 2 + (x - o.w / 2) * c - (y - o.h / 2) * s, h / 2 + (x - o.w / 2) * s + (y - o.h / 2) * c],
    two = (v: [P2, P2]): [P2, P2] => [q(v[0]), q(v[1])];
  const t = o.toe ?? [0, 1];
  return {
    ...o, w, h, tilt: (o.tilt ?? 0) + a, toe: [t[0] * c - t[1] * s, t[0] * s + t[1] * c], head: q(o.head), neck: q(o.neck), shoulder: two(o.shoulder), elbow: two(o.elbow),
    hand: two(o.hand), hip: two(o.hip), knee: two(o.knee), foot: two(o.foot), wounds: o.wounds?.map(([x, y, r]) => [...q([x, y]), r]),
  };
}

/** Kleider der Reihe nach, damit keine zwei gleich daliegen */
const TRACHT: Partial<Leib>[] = [
  { wear: 'hose', cloth: LUMPEN[0], hair: LUMPEN[1] },
  { wear: 'hemd', cloth: LUMPEN[2], hair: LUMPEN[0], mane: 4 },
  { wear: 'nackt', hair: LUMPEN[1], mane: 6, wounds: [[23, 24, 4]] },
  { wear: 'hemd', cloth: LUMPEN[1], sack: true },
  { wear: 'nackt', lost: ['armL'], wounds: [[22, 28, 3]] },
  { wear: 'hose', cloth: LUMPEN[1], lost: ['beinR'], hair: LUMPEN[1] },
];
/** Legt einen Hingeworfenen ab: Mitte (x, y), Winkel, Kleid */
function leiche(p: Pix, x: number, y: number, a: number, k: number, size = 1, dim = 1, flip = false): void {
  const S = Math.ceil(78 * size);
  const b = leib({ ...gedreht(klein({ ...WIRR, ...TRACHT[k % 6] }, size), a, S, S), seed: 3400 + k * 17 });
  b.outline(RAND);
  p.blit(gewendet(b, flip, dim), Math.round(x - S / 2), Math.round(y - S / 2));
}

/** Rippen und Rückgrat, w = halbe Breite, n Paare */
function brustkorb(p: Pix, cx: number, y: number, w: number, n: number, step: number, R = BONE): void {
  for (let i = 0; i < n; i++) {
    const hw = w * (0.72 + 0.28 * Math.sin(((i + 0.8) / n) * 3.1)),
      Y = y + i * step;
    for (let a = 0; a < 3.1416; a += 0.5 / hw) p.set(cx - Math.cos(a) * hw, Y - Math.sin(a) * step * 0.5, R[1]);
    for (let a = 0; a < 3.1416; a += 0.4 / hw) {
      if (Math.abs(Math.cos(a)) < 0.16) continue;
      const X = cx - Math.cos(a) * hw,
        yy = Y + Math.sin(a) * step * 0.62;
      p.set(X, yy, R[a < 1.4 ? 5 : 4]);
      p.set(X, yy + 1, R[2]);
    }
  }
  for (let j = -2; j < n * step + 3; j++) {
    const k = ((j % 4) + 4) % 4;
    p.rect(cx - (k < 2 ? 1.5 : 1), y + j, k < 2 ? 3 : 2, 1, R[k === 0 ? 5 : k === 1 ? 3 : 1]);
  }
}

/** Ein senkrechter Pfosten / ein waagrechter Balken aus verwittertem Holz */
export function pfosten(p: Pix, x: number, y: number, w: number, h: number, seed = 1): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / Math.max(1, w - 1);
    p.set(x + i, y + j, HOLZ[clamp(Math.round(4.2 - u * 3 + (rauh((x + i) * 0.9, (y + j) * 0.11, seed) - 0.5) * 2.4), 0, 5)]);
  }
}
export function balken(p: Pix, x: number, y: number, w: number, h: number, seed = 1): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const v = j / Math.max(1, h - 1);
    p.set(x + i, y + j, HOLZ[clamp(Math.round(4.6 - v * 3.4 + (rauh((x + i) * 0.11, (y + j) * 0.9, seed) - 0.5) * 2.2), 0, 5)]);
  }
}

// ---------------------------------------------------------------- Bäume und was darunter wächst

/** Galgenbaum: im Stamm schreit einer, an den Ästen hängen zwei; ein paar goldene Blätter hält er noch. kind 1: kleiner, mit leeren Schlingen und einem Gerippe */
function baum(kind: number): Pix {
  const W = kind ? 116 : 150,
    H = kind ? 140 : 160,
    C = kind ? 60 : 74;
  const p = new Pix(W, H);
  const rng = mulberry32(3301 + kind * 5);
  const tips: P2[] = [];
  const grow = (x: number, y: number, a: number, len: number, r: number, depth: number): P2 => {
    // zweimal geknickt, wie eine Hand mit zu vielen Gliedern
    // (und nie aus dem Bild)
    if (x + Math.cos(a) * len < 6 || x + Math.cos(a) * len > W - 6) a = Math.atan2(Math.sin(a), Math.cos(a) * -0.3);
    if (y + Math.sin(a) * len < 6) a = Math.cos(a) < 0 ? 2.8 : 0.3;
    const b = a + (rng() - 0.5) * 0.7;
    const xm = x + Math.cos(a) * len * 0.55,
      ym = y + Math.sin(a) * len * 0.55,
      x1 = xm + Math.cos(b) * len * 0.45,
      y1 = ym + Math.sin(b) * len * 0.45;
    p.capsule(x, y, xm, ym, r, r * 0.88, RINDE, 0.35);
    p.capsule(xm, ym, x1, y1, r * 0.92, r * 0.7, RINDE, 0.35);
    // Rinde: Risse längs, am Knick ein Wulst
    if (r > 1.8) for (let q = 0; q < len * 0.8; q++) {
      const t = rng(),
        u = (rng() - 0.5) * 1.5 * r;
      const bx = t < 0.55 ? x + Math.cos(a) * len * t : xm + Math.cos(b) * len * (t - 0.55),
        by = t < 0.55 ? y + Math.sin(a) * len * t : ym + Math.sin(b) * len * (t - 0.55);
      const c = t < 0.55 ? a : b;
      for (let e = 0; e < 4; e++) p.set(bx - Math.sin(c) * u + Math.cos(c) * e, by + Math.cos(c) * u + Math.sin(c) * e, RINDE[u * Math.cos(c) < 0 ? 4 : 1]);
    }
    if (r < 0.8 || depth > 6) {
      tips.push([x1, y1]);
      return [xm, ym];
    }
    for (const s of [-1, 1]) grow(x1, y1, b + s * (0.32 + rng() * 0.5), len * (0.64 + rng() * 0.2), r * 0.67, depth + 1);
    return [xm, ym];
  };
  const fork = H * 0.44;
  grow(C, fork, -1.62, H * 0.15, 5.4, 1);
  const l = grow(C - 3, fork + 7, -2.72, H * 0.24, 6.4, 1),
    r = grow(C + 4, fork + 3, -0.4, H * 0.22, 5.8, 1);

  const m = new Relief(W, H);
  for (const [dx, dy] of [[-36, -1], [-23, 2], [-9, 2], [13, 2], [27, 1], [39, -2]]) m.rod(C + dx * 0.32, H - 22, C + dx * (kind ? 0.8 : 1), H + dy, 6.4, 2, 9, 5);
  for (let k = -2; k <= 2; k++) {
    const z = 13 - Math.abs(k) * 1.7;
    m.rod(C + k * 6.4, H - 8, C + k * 4.8 + 3, H * 0.68, 6, 5.4, z).rod(C + k * 4.8 + 3, H * 0.68, C + k * 3.6, fork, 5.4, 4.6, z);
  }
  m.add(0, fork - 6, W, H, (x, y) => Math.sin((x - C) * 0.95 + rauh(x * 0.1, y * 0.045, 3) * 8) * 1.2);
  // das Gesicht: Brauen, Nase, aufgerissener Mund
  const fx = C + 2,
    fy = H * 0.63;
  m.rod(fx - 13, fy - 15, fx - 2, fy - 10, 2.6, 2.4, 18).rod(fx + 13, fy - 16, fx + 2, fy - 10, 2.6, 2.4, 18).rod(fx, fy - 11, fx, fy - 2, 1.8, 3, 17, 19);
  m.rod(fx - 9, fy + 1, fx - 8, fy + 16, 2.4, 2.2, 17).rod(fx + 9, fy, fx + 8, fy + 16, 2.4, 2.2, 17);
  m.dent(fx - 6.5, fy - 7, 5.4, 4.6, 12).dent(fx + 6.5, fy - 8, 5.4, 4.6, 12).dent(fx, fy + 11, 6.4, 11, 14);
  p.blit(m.carve(RINDE, { seed: 3305, base: 0.75, grain: 0.08 }), 0, 0);
  for (const s of [-1, 1]) {
    p.disc(fx + s * 6.4, fy - 7 - (s > 0 ? 1 : 0), 3.6, 2.9, SCHWARZ);
    p.set(fx + s * 5.6, fy - 7, FLAMME[2]);
    p.set(fx + s * 5.6 + 1, fy - 7, FLAMME[1]);
  }
  p.disc(fx, fy + 11, 4.8, 9.4, SCHWARZ);
  for (const [x, y] of [[-3, 3], [0, 2], [2, 3], [-2, 18], [1, 19]]) p.tri(fx + x - 1, fy + y, fx + x + 2, fy + y, fx + x + 0.5, fy + y + (y < 9 ? 4 : -4), RINDE[4]);
  run(p, 3306, fx - 3, fy + 20, 15, 3);
  run(p, 3307, fx + 2, fy + 20, 9, 2);
  run(p, 3308, fx - 7, fy - 4, 12, 1);

  // die letzten Blätter
  const leaves = tips.filter(() => rng() < (kind ? 0.5 : 0.42));
  for (const [x, y] of leaves) for (let k = 0; k < 2 + rng() * 3; k++) {
    const a = x + (rng() - 0.5) * 6,
      b = y + (rng() - 0.3) * 5,
      t = 2 + Math.floor(rng() * 3.4);
    p.set(a, b, LAUB[Math.min(5, t + 1)]);
    p.set(a + 1, b, LAUB[t]);
    p.set(a, b + 1, LAUB[t - 1]);
  }
  p.outline(RAND);

  if (kind === 0) {
    const a = leib({ ...klein(HAENGT, 0.92), seed: 3311, cloth: LUMPEN[0], hair: LUMPEN[1] }),
      b = leib({ ...klein({ ...KOPFUEBER, open: true }, 0.92), seed: 3312 });
    a.outline(RAND);
    b.outline(RAND);
    const ax = Math.round(l[0] - 17),
      bx = Math.round(r[0] - 9);
    strick(p, ax + 15.5, l[1] + 4, ax + 15.5, l[1] + 21);
    p.blit(a, ax, Math.round(l[1]) + 2);
    strick(p, bx + 16.5, r[1] + 3, bx + 16.5, r[1] + 20);
    p.blit(b, bx, Math.round(r[1]) + 12);
  } else {
    // zwei Schlingen warten noch, in der dritten hängt, was die Raben übrig ließen
    for (const [x, y, n] of [[l[0] - 9, l[1] + 1, 24], [l[0] + 7, l[1] + 3, 15]] as [number, number, number][]) {
      strick(p, x, y, x, y + n);
      for (let a = 0; a < 6.3; a += 0.2) p.set(x + Math.sin(a) * 3.4, y + n + 5 - Math.cos(a) * 5, LUMPEN[2][Math.sin(a) < 0 ? 3 : 1]);
    }
    const x = Math.round(r[0]) + 5,
      y = Math.round(r[1]);
    const q = new Pix(26, 58);
    strick(q, 13, 0, 13, 14);
    drawSkull(q, 12, 10, { size: 16, yaw: -0.5, pitch: 0.4 });
    brustkorb(q, 13, 29, 7, 5, 4);
    for (const s of [-1, 1]) {
      q.capsule(13 + s * 7, 27, 13 + s * 10, 39, 1.3, 1.2, BONE.slice(1));
      if (s < 0) q.capsule(3, 39, 5, 50, 1.2, 1, BONE.slice(1));
    }
    q.outline(RAND);
    p.blit(q, x - 13, y);
  }
  return p;
}

/** Ein Stumpf, in dem noch das Beil steckt; darauf ein Kopf */
function stumpf(): Pix {
  const p = new Pix(52, 44);
  const m = new Relief(52, 44);
  for (const [dx, dy] of [[-22, 0], [-10, 2], [9, 2], [21, 0]]) m.rod(26 + dx * 0.4, 32, 26 + dx, 43 + dy, 5, 2, 8, 5);
  m.poly([[13, 20], [39, 20], [42, 42], [10, 42]], 12, 5);
  m.add(0, 20, 52, 44, (x, y) => Math.sin(x * 0.95 + rauh(x * 0.1, y * 0.05, 5) * 7) * 1.2);
  p.blit(m.carve(RINDE, { seed: 3321, base: 0.8 }), 0, 0);
  p.disc(26, 21, 13.4, 4.6, HOLZ[2]);
  for (const r of [12, 8.6, 5.2, 2]) for (let a = 0; a < 6.3; a += 0.08) p.set(26 + Math.cos(a) * r, 21 + Math.sin(a) * r * 0.34, HOLZ[r === 12 ? 5 : 4]);
  pool(p, 3322, 22, 22, 9, 3.4, 4);
  run(p, 3323, 17, 24, 14, 3);
  run(p, 3324, 26, 25, 9, 2);
  // das Beil
  p.capsule(33, 17, 47, 2, 1.5, 1.4, HOLZ.slice(1));
  p.tri(24, 9, 36, 12, 29, 22, EISEN[3]);
  p.tri(24, 9, 31, 11, 28, 21, EISEN[4]);
  p.line(24, 9, 28, 21, EISEN[5]);
  p.outline(RAND);
  const q = new Pix(15, 19);
  face(q, 1, 1, 1);
  q.outline(RAND);
  p.blit(q, 3, 25);
  pool(p, 3325, 10, 42, 7, 2, 0);
  return p;
}

/** Totes Gras; kind 1: dazwischen greift eine Hand heraus */
function gras(kind: number): Pix {
  const p = new Pix(28, 22);
  const rng = mulberry32(3331 + kind);
  if (kind) {
    const q = new Pix(13, 16);
    grasp(q, 1, 1, false);
    q.rect(5, 12, 4, 4, HAUT[3]);
    p.blit(q, 8, 5);
  }
  for (let k = 0; k < 15; k++) {
    const x = 4 + rng() * 20,
      lean = (x - 14) * 0.5 + (rng() - 0.5) * 6,
      h = 7 + rng() * 12;
    for (let j = 0; j < h; j++) p.set(x + lean * (j / h) ** 2, 21 - j, HALM[clamp(Math.round(1 + (j / h) * 2.6 + (k % 3 === 0 ? 0.8 : 0)), 0, 4)]);
  }
  return p;
}

/** Eine Blüte, die von selbst leuchtet: sechs spitze Blätter um einen hellen Kern */
function bluete(p: Pix, x: number, y: number, r: number, turn: number): void {
  for (let j = -r - 1; j <= r + 1; j++) for (let i = -r - 1; i <= r + 1; i++) {
    const X = Math.floor(x) + i,
      Y = Math.floor(y) + j;
    const d = Math.hypot(i, j / 0.86),
      a = Math.atan2(j / 0.86, i) - turn;
    const leaf = Math.abs(((((a / 1.0472) % 1) + 1.5) % 1) - 0.5) * 2;
    const edge = r * (1.12 - leaf * 0.78);
    if (d > edge) continue;
    p.set(X, Y, BLAU[d < 1.2 ? 3 : d < r * 0.44 ? 2 : d > edge - 1 && d > r * 0.6 ? 0 : 1]);
  }
}
/** Nachtschatten: er wächst nur, wo etwas liegt. 0: aus einem Brustkorb, 1: aus den Augen eines Schädels, 2: aus einer Hand */
function nachtschatten(kind: number): Pix {
  const W = kind === 2 ? 28 : 46,
    H = 40;
  const p = new Pix(W, H);
  const stem = (x0: number, y0: number, x1: number, y1: number, r: number, turn: number): void => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        x = x0 + (x1 - x0) * t * t,
        y = y0 + (y1 - y0) * t;
      p.set(x, y, RANKE[3]);
      p.set(x + 1, y, RANKE[1]);
      if (i % 6 === 4) p.set(x + (i % 12 < 6 ? -1 : 2), y, RANKE[4]);
    }
    bluete(p, x1, y1, r + 1.4, turn);
  };
  if (kind === 0) {
    brustkorb(p, 23, 22, 15, 4, 5);
    for (const [x, y] of [[4, 37], [39, 38]]) p.capsule(x, y, x + 6, y - 1, 1.5, 1.2, BONE.slice(1));
    p.outline(RAND);
    stem(20, 30, 10, 11, 4, 0.2);
    stem(25, 28, 27, 6, 4.6, 0.6);
    stem(28, 32, 38, 15, 4, 0.1);
    stem(17, 34, 4, 23, 3.2, 0.5);
    stem(26, 34, 43, 27, 3, 0.9);
  } else if (kind === 1) {
    p.capsule(8, 37, 37, 36, 1.6, 1.4, BONE.slice(0, 5));
    p.outline(RAND);
    const q = new Pix(24, 26);
    drawSkull(q, 12, 1, { size: 23, yaw: 0.3, pitch: -0.1 });
    q.outline(RAND);
    p.blit(q, 11, 15);
    stem(21, 26, 11, 9, 4.4, 0.3);
    stem(28, 26, 35, 7, 4.6, 0.8);
    stem(25, 34, 42, 24, 3.4, 0.1);
    stem(20, 25, 5, 24, 3, 0.7);
    stem(25, 25, 23, 5, 3.4, 0.5);
  } else {
    p.capsule(14, 39, 14, 26, 2.6, 2.4, HAUT);
    grasp(p, 8, 16);
    p.outline(RAND);
    stem(14, 20, 9, 6, 4.2, 0.4);
    stem(16, 21, 22, 11, 3.6, 0.9);
    stem(12, 24, 4, 17, 2.8, 0.2);
  }
  return p;
}

/** Dornenstrauch, in dem etwas hängen blieb: 0 eine Hand, 1 ein Kopf */
function dornen(kind: number): Pix {
  const p = new Pix(48, 38);
  const rng = mulberry32(3341 + kind);
  const cane = (x: number, a: number, l: number, w: number, dim: number): void => {
    let y = 38;
    for (let j = 0; j < l; j++) {
      x += Math.cos(a) * 0.9;
      y += Math.sin(a) * 0.9;
      a += (x < 24 ? -1 : 1) * 0.02 + (rng() - 0.5) * 0.08;
      for (let q = 0; q < w; q++) p.set(x + q, y, RANKE[clamp(4 - q * 2 - dim + (j % 5 === 0 ? 1 : 0), 0, 5)]);
      if (j % 7 === 3) for (let e = 1; e < 4; e++) p.set(x + (j % 14 === 3 ? -e : w + e - 1), y - e * 0.7, RANKE[(e === 3 ? 5 : 4) - dim]);
    }
  };
  for (let k = 0; k < 9; k++) cane(10 + rng() * 28, -1.57 + (rng() - 0.5) * 2.3, 24 + rng() * 18, 1, 1);
  if (kind) {
    drawSkull(p, 25, 6, { size: 19, yaw: -0.5, pitch: 0.2 });
    run(p, 3343, 24, 22, 10, 2);
  } else {
    limp(p, 21, 10);
    p.capsule(25, 3, 25, 10, 2, 1.8, HAUT);
    p.disc(25, 2.5, 2.2, 1.6, BLUT[3]);
    run(p, 3344, 25, 21, 9, 2);
  }
  for (let k = 0; k < 7; k++) cane(8 + rng() * 32, -1.57 + (rng() - 0.5) * 2, 20 + rng() * 16, 2, 0);
  p.outline(RAND);
  return p;
}

/** Schilf am Blutteich; zwischen den Halmen sieht einem jemand zu */
function schilf(): Pix {
  const p = new Pix(38, 48);
  const rng = mulberry32(3351);
  for (let k = 0; k < 19; k++) {
    const x = 5 + rng() * 28,
      lean = (rng() - 0.5) * 13,
      h = 22 + rng() * 25;
    if (k === 11) {
      // zwischen den Halmen treibt einer aufrecht im Wasser und sieht heraus
      for (let j = 0; j < 20; j++) for (let i = -8; i < 8; i++) if (Math.abs(i) > 5 - j * 0.1 || j < 4) if (rauh(i * 0.9, j * 0.2, 7) > 0.3 && Math.hypot(i / 8, (j - 9) / 11) < 1.06) p.set(19 + i, 20 + j, LUMPEN[1][clamp(3 - ((i * 3 + j) & 1) - Math.floor(j / 8), 0, 4)]);
      face(p, 12, 23, 1);
    }
    for (let j = 0; j < h; j++) p.set(x + lean * (j / h) ** 2.4, 47 - j, HALM[clamp(Math.round(0.8 + (j / h) * 2.8 - (k % 2) * 0.7), 0, 4)]);
    if (k % 4 === 0) {
      const X = x + lean * 0.86;
      p.capsule(X, 47 - h * 0.93, X, 47 - h * 0.93 + 7, 1.7, 1.7, HOLZ.slice(1));
      p.rect(X, 47 - h * 0.93 - 5, 1, 4, HALM[3]);
    }
  }
  p.outline(RAND);
  return p;
}

/** Im Wasser treibend, auf dem Rücken (0) oder mit dem Gesicht nach unten (1); unten verliert es sich im Schwarz */
function treibt(kind: number): Pix {
  const W = 72,
    o = gedreht({ ...WIRR, wear: kind ? 'hemd' : 'nackt', cloth: LUMPEN[2], hair: LUMPEN[1], mane: 5, wounds: kind ? undefined : [[23, 26, 4]] }, kind ? 1.5 : -1.52, W, 48),
    b = leib({ ...o, seed: 3355 + kind });
  if (kind) {
    // das Haar treibt um den Kopf
    const [hx, hy] = o.head;
    b.ball(hx, hy, 6, 5, LUMPEN[1]);
    for (let k = 0; k < 26; k++) {
      const a = (k / 26) * 6.283;
      for (let j = 4; j < 8 + (k % 4) * 2; j++) b.set(hx + Math.cos(a + j * 0.06) * j * 1.2, hy + Math.sin(a + j * 0.06) * j * 0.6, LUMPEN[1][j > 7 ? 1 : 2]);
    }
  }
  const p = new Pix(W, 22);
  p.blit(b, 0, kind ? -13 : -12);
  for (let y = 11; y < 22; y++) for (let x = 0; x < W; x++) if (p.has(x, y) && rauh(x * 0.18, y * 0.5, 7) < (y - 10) / 7) p.erase(x, y);
  return p;
}

/** Ein Kopf, der auf dem Wasser treibt; auf ihm brennt eine Kerze */
function treiblicht(f: number): Pix {
  const p = new Pix(20, 32);
  face(p, 3, 15, 1);
  p.rect(6, 14, 7, 2, TALG[2]);
  for (const [x, n] of [[5, 5], [8, 3], [11, 7]]) p.rect(x, 15, 1, n, TALG[2]);
  kerze(p, 8, 14, 7, 3, f);
  p.outline(RAND);
  for (let y = 27; y < 32; y++) for (let x = 0; x < 20; x++) p.erase(x, y);
  return p;
}

/** Irrlicht: eine blaue Flamme, in der eine Fratze schreit */
function irrlicht(f: number): Pix {
  const p = new Pix(22, 38);
  const sway = [0, 1.6, -1.6][f];
  for (let y = 0; y < 38; y++) for (let x = 0; x < 22; x++) {
    const t = (y + 0.5) / 38;
    const w = (t < 0.62 ? (t / 0.62) ** 1.5 : Math.sqrt(Math.max(0, 1 - ((t - 0.62) / 0.38) ** 2))) * 9.4;
    const d = Math.abs(x + 0.5 - 11 - sway * (1 - t) ** 1.5 * 3.4 - Math.sin(y * 0.42 + f * 2.1) * (1 - t) * 1.8) / Math.max(0.01, w);
    if (d > 1 || (d > 0.74 && ((x + y) & 1) === 1)) continue;
    p.set(x, y, BLAU[d > 0.7 ? 0 : d > 0.4 || t < 0.4 ? 1 : 2]);
  }
  for (const s of [-1, 1]) for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) if (j + (3 - i) * 0.7 > 1.6 && j - i * 0.4 < 4.6) p.set(11 + (s < 0 ? -2 - i : 1 + i), 17 + j, i === 1 && j === 3 ? BLAU[3] : SCHWARZ);
  p.disc(11, 29, 2.4, 4.6 - (f === 1 ? 0.8 : 0), SCHWARZ);
  for (const x of [9, 12]) p.set(x, 25, BLAU[2]);
  p.rect(10, 23, 2, 1, SCHWARZ);
  return p;
}

/** Eine Handvoll Laub auf dem Boden */
function laubfleck(): Pix {
  const p = new Pix(48, 48);
  const rng = mulberry32(3361);
  for (let k = 0; k < 120; k++) {
    const a = rng() * 6.283,
      d = Math.sqrt(rng()) * 23,
      t = 1 + Math.floor(rng() * 3.4);
    const x = 24 + Math.cos(a) * d,
      y = 24 + Math.sin(a) * d;
    p.set(x, y, LAUB[Math.min(5, t + 1)]);
    p.set(x + 1, y, LAUB[t]);
    if (rng() < 0.6) p.set(x + (rng() < 0.5 ? 0 : 1), y + 1, LAUB[t - 1]);
  }
  return p;
}

// ---------------------------------------------------------------- Richtstätten

/** Der dreischläfrige Galgen: zwei hängen, der dritte Strick ist noch frei */
function galgen(): Pix {
  const p = new Pix(108, 126);
  for (const [x, s] of [[10, 1], [92, 2]]) {
    pfosten(p, x, 6, 7, 120, s);
    p.capsule(x + 3, 30, x + (s === 1 ? 20 : -14), 12, 2.4, 2.2, HOLZ.slice(0, 5));
  }
  balken(p, 2, 8, 104, 7, 3);
  for (const x of [8, 48, 100]) p.rect(x, 10, 2, 2, EISEN[5]);
  strick(p, 50, 14, 50, 32);
  for (let a = 0; a < 6.3; a += 0.18) p.set(50.5 + Math.sin(a) * 3.6, 38 - Math.cos(a) * 6, LUMPEN[2][Math.sin(a) < 0 ? 3 : 1]);
  p.outline(RAND);
  const a = leib({ ...klein(HAENGT, 0.95), seed: 3411, wear: 'kleid', cloth: LUMPEN[2], hair: LUMPEN[1], mane: 13 }),
    b = leib({ ...klein(HAENGT, 0.95), seed: 3412, sack: true, wear: 'hemd', cloth: LUMPEN[1], lost: ['beinR'] });
  a.outline(RAND);
  b.outline(RAND);
  strick(p, 34, 14, 34, 34);
  p.blit(a, 18, 18);
  strick(p, 76, 14, 76, 30);
  p.blit(gewendet(b), 60, 16);
  // eine Leiter lehnt noch da, darunter hat es getropft
  pool(p, 3413, 72, 123, 9, 2, 0);
  return p;
}

/** Aufs Rad geflochten: ein Pfahl, darauf waagrecht das Rad, darüber hängt, was von ihm übrig ist */
function radpfahl(): Pix {
  const W = 92,
    H = 132,
    C = 46;
  const p = new Pix(W, H);
  pfosten(p, C - 3, 36, 6, 96, 4);
  const rim = (front: boolean): void => {
    for (let a = 0; a < 6.283; a += 0.008) {
      if (Math.sin(a) > 0 !== front) continue;
      for (let j = 0; j < 5; j++) p.set(C + Math.cos(a) * 40, 36 + Math.sin(a) * 9 + j, HOLZ[clamp((front ? 4 : 2) - j + (Math.cos(a) < -0.3 ? 1 : 0), 0, 5)]);
    }
  };
  rim(false);
  for (let k = 0; k < 8; k++) {
    const a = k * 0.7854 + 0.3;
    p.capsule(C, 36, C + Math.cos(a) * 38, 37 + Math.sin(a) * 8.4, 2, 1.7, HOLZ.slice(0, 5));
  }
  p.ball(C, 35, 7, 4.4, HOLZ);
  p.outline(RAND);
  const b = leib({
    w: W, h: 80, seed: 3421, head: [14, 36], neck: [21, 31], tilt: 2.5, shoulder: [[29, 32], [30, 22]], elbow: [[22, 44], [40, 13]], hand: [[27, 57], [30, 4]],
    hip: [[52, 31], [52, 24]], knee: [[66, 25], [70, 34]], foot: [[76, 38], [71, 52]], toe: [0.3, 1], wear: 'hose', cloth: LUMPEN[1], hair: LUMPEN[0], mane: 7, wounds: [[40, 27, 4], [66, 26, 3]],
  });
  b.outline(RAND);
  p.blit(b, 0, 1);
  rim(true);
  run(p, 3422, C - 14, 46, 18, 2);
  run(p, 3423, C - 1, 44, 40, 3);
  for (const x of [24, 34, 60]) for (let j = 0; j < 4 + (x % 5); j++) p.set(x, 49 + j * 2, BLUT[3]);
  return p;
}

/** Gepfählt. kind 1 ist schon länger da */
function gepfaehlt(kind: number): Pix {
  const p = new Pix(48, 114);
  pfosten(p, 22, 60, 5, 54, 6 + kind);
  p.outline(RAND);
  const b = leib({ ...PFAHL, w: 48, seed: 3431 + kind, ...(kind ? { wear: 'hemd' as const, cloth: LUMPEN[2], sack: true, lost: ['armL' as const] } : { hair: LUMPEN[1], mane: 5, wounds: [[23, 30, 3]] as [number, number, number][] }) });
  b.outline(RAND);
  // der Pfahl tritt an der Schulter wieder aus
  for (let y = 0; y < 26; y++) {
    const w = clamp(y * 0.42, 0.6, 4.4);
    for (let x = Math.ceil(28 - w / 2); x < 28 + w / 2; x++) p.set(x, y, HOLZ[x < 28 ? 4 : 2]);
  }
  p.blit(b, 0, 4);
  for (let y = 6; y < 26; y++) for (let x = 25; x < 32; x++) if (p.has(x, y) && rauh(x * 0.5, y * 0.2, 9) > 0.4) bleed(p, x, y, 0.9);
  run(p, 3433, 23, 58, 46, 3);
  run(p, 3434, 21, 66, 28, 2);
  return p;
}

/** Kopf auf einem Spieß, in ihm brennt ein Licht; f = Flackern */
function spiess(kind: number, f: number): Pix {
  const p = new Pix(23, 84);
  pfosten(p, 10, 26, 3, 58, 8 + kind);
  p.rect(10, 0, 3, 9, EISEN[4]);
  p.rect(10, 0, 1, 9, EISEN[5]);
  face(p, 5, 8, kind);
  // Augen und Mund glühen
  for (let y = 8; y < 26; y++) for (let x = 5; x < 18; x++) {
    const i = (y * p.w + x) * 4;
    if (p.d[i] !== 5 || p.d[i + 1] !== 6 || p.d[i + 2] !== 12) continue;
    const core = (x + y * 3 + f) % 4 < (f === 1 ? 3 : 2);
    p.set(x, y, FLAMME[(y > 17 ? 1 : 0) + (core ? 1 : 0)]);
  }
  // Haar: es liegt dem Schädel an und hängt an den Seiten strähnig herab
  const R = LUMPEN[kind];
  for (let k = 0; k < 17; k++) {
    const u = (k - 8) / 8,
      side = Math.abs(u) > 0.62;
    const y0 = 7 + u * u * 6,
      l = side ? (kind ? 12 : 18) + ((k * 7) % 6) : 2.4 + ((k * 5) % 3);
    for (let j = 0; j < l; j++) {
      const x = 3.5 + k + (side ? Math.sin(j * 0.5 + k) * 0.7 : 0);
      if (j > l * 0.7 && (k + j) % 2) continue;
      p.set(x, y0 + j, R[clamp(Math.round(3.4 - j * 0.14 - ((k * 3) % 4) * 0.5), 0, 4)]);
    }
  }
  run(p, 3441 + kind, 10, 24, 22, 3);
  run(p, 3443 + kind, 13, 24, 12, 2);
  p.outline(RAND);
  return p;
}

/** Leichenhaufen */
function haufen(kind: number): Pix {
  const p = new Pix(112, 54);
  const L: [number, number, number, number, number, boolean][] = kind
    ? [[34, 25, 1.35, 1, 0.6, false], [74, 24, -1.2, 3, 0.62, false], [54, 18, 1.9, 0, 0.72, true], [30, 35, -1.5, 2, 0.85, false], [82, 35, 1.52, 5, 0.9, true], [56, 34, -1.8, 4, 1, false]]
    : [[60, 20, 1.6, 2, 0.6, false], [38, 23, -1.3, 0, 0.66, true], [80, 28, 1.2, 1, 0.75, false], [54, 31, 1.7, 3, 0.9, false], [32, 36, -1.55, 5, 1, true], [78, 37, 1.5, 4, 1, false]];
  for (const [x, y, a, k, dim, flip] of L) leiche(p, x, y, a, k, 0.86, dim, flip);
  pool(p, 3451 + kind, 56, 48, 44, 4, 0);
  return p;
}

/** Der Leichenkarren: er wird jede Nacht voll */
function karren(): Pix {
  const p = new Pix(116, 72);
  for (const [x, y, a, k, dim] of [[62, 22, 1.5, 0, 0.7], [44, 26, -1.4, 2, 0.8], [78, 25, 1.75, 1, 0.9], [58, 30, -1.6, 4, 1]] as [number, number, number, number, number][]) leiche(p, x, y, a, k, 0.86, dim, k === 2);
  // Leitern an den Seiten, Boden, Deichsel
  for (let x = 24; x < 104; x += 9) p.capsule(x, 50, x - (x < 60 ? 3 : -3), 27, 1.4, 1.2, HOLZ.slice(1));
  balken(p, 18, 28, 90, 3, 5);
  balken(p, 14, 48, 96, 6, 6);
  p.capsule(16, 52, 2, 67, 2, 1.8, HOLZ.slice(1));
  // ein Arm hängt über den Rand
  p.capsule(84, 30, 86, 41, 2, 1.8, HAUT);
  limp(p, 82, 40);
  // Rad mit Speichen, das vordere
  for (const [cx, r, dim] of [[66, 18, 0]]) {
    for (let k = 0; k < 10; k++) p.capsule(cx, 53, cx + Math.cos(k * 0.628) * (r - 2), 53 + Math.sin(k * 0.628) * (r - 2), 1.3, 1.2, HOLZ.slice(dim, 5));
    for (let y = -r - 1; y <= r; y++) for (let x = -r - 1; x <= r; x++) {
      const d = Math.hypot(x + 0.5, y + 0.5);
      if (d > r || d < r - 4) continue;
      p.set(cx + x, 53 + y, d > r - 1.3 ? EISEN[x + y < 0 ? 5 : 3] : HOLZ[clamp(Math.round(3 - ((x + y) / r) * 1.4), 0, 5)]);
    }
    p.ball(cx, 53, 3.8, 3.8, EISEN);
  }
  run(p, 3461, 40, 53, 15, 3);
  run(p, 3462, 94, 53, 10, 2);
  p.outline(RAND);
  return p;
}

/** Ein Fass, aus dem Beine ragen */
function fass(): Pix {
  const p = new Pix(36, 52);
  for (const [a, b, c, d, e, f] of [[14, 26, 11, 12, 7, 3], [20, 26, 23, 14, 29, 7]]) {
    p.capsule(a, b, c, d, 2.8, 2.4, HAUT);
    p.capsule(c, d, e, f, 2.4, 1.7, HAUT);
    p.ball(e + (e < 18 ? -1.4 : 1.6), f - 0.6, 3, 1.7, HAUT.slice(1));
  }
  for (let y = 22; y < 52; y++) {
    const w = 11.5 + 3.6 * Math.sin(((y - 22) / 30) * 3.1416);
    for (let x = Math.ceil(18 - w); x < 18 + w; x++) {
      const u = (x + 0.5 - 18) / w;
      const stave = Math.floor((Math.asin(clamp(u, -1, 1)) + 1.6) * 3.2);
      p.set(x, y, HOLZ[clamp(Math.round(3.6 - (u + 0.4) * 2 + (rauh(stave * 3.1, y * 0.13, 4) - 0.5) * 1.8 - (Math.abs((Math.asin(clamp(u, -1, 1)) + 1.6) * 3.2 - stave) < 0.14 ? 1.6 : 0)), 0, 5)]);
    }
  }
  for (const y of [25, 34, 45]) {
    const w = 12 + 3.6 * Math.sin(((y - 22) / 30) * 3.1416);
    for (let x = Math.ceil(18 - w); x < 18 + w; x++) for (let j = 0; j < 2; j++) p.set(x, y + j, EISEN[clamp(Math.round(4 - ((x - 18) / w + 0.4) * 2.4 - j), 0, 5)]);
  }
  p.disc(18, 22.5, 11.4, 2, SCHWARZ);
  run(p, 3471, 9, 23, 20, 3);
  run(p, 3472, 22, 23, 12, 2);
  p.outline(RAND);
  return p;
}

// ---------------------------------------------------------------- Was von der Decke hängt

/** Im Käfig: 0 nur noch Knochen, 1 er streckt den Arm heraus */
function kaefig(kind: number): Pix {
  const p = new Pix(46, 96),
    C = 22;
  const half = (y: number): number => (y < 28 ? 3 + (y - 14) * 0.86 : y > 84 ? 15 - (y - 84) * 0.9 : 15);
  for (const b of [-0.55, 0.05, 0.62]) for (let y = 16; y < 90; y++) p.set(C + b * half(y), y, EISEN[1]);
  if (kind) {
    const q = leib({
      w: 46, h: 96, seed: 3481, head: [21, 34], neck: [22, 41], tilt: -0.25, shoulder: [[15.5, 43], [28, 43]], elbow: [[11, 53], [36, 39]], hand: [[16, 63], [42, 48]], hip: [[17.5, 62], [25.5, 62]], knee: [[12, 72], [31, 71]], foot: [[18, 85], [25, 86]],
      wear: 'hose', cloth: LUMPEN[2], hair: LUMPEN[1], mane: 9, wounds: [[21, 50, 2.6]],
    });
    p.blit(q, 0, 0);
  } else {
    brustkorb(p, C, 47, 9, 5, 5);
    drawSkull(p, C - 1, 28, { size: 19, yaw: 0.5, pitch: 0.35 });
    for (const [a, b, c, d] of [[14, 47, 11, 62], [31, 47, 32, 63], [11, 62, 17, 74], [18, 74, 12, 84], [26, 74, 31, 85]]) p.capsule(a, b, c, d, 1.6, 1.3, BONE.slice(1));
    p.ball(C, 73, 7, 3, BONE.slice(0, 5));
  }
  kette(p, C, 0, 13, EISEN);
  for (const b of [-1, -0.36, 0.34, 1]) for (let y = 14; y < 90; y++) {
    p.set(C + b * half(y), y, EISEN[4]);
    p.set(C + b * half(y) + 1, y, EISEN[2]);
  }
  for (const y of [27, 56, 84]) for (let a = 0; a < 3.1416; a += 0.04) for (let j = 0; j < 3; j++) p.set(C - Math.cos(a) * (half(y) + 1) + 0.5, y + Math.sin(a) * 3 + j, EISEN[clamp(4 - j + (a < 1 ? 1 : 0), 0, 5)]);
  p.ball(C + 0.5, 91, 4.6, 3, EISEN);
  p.outline(RAND);
  return p;
}

/** Am Fleischerhaken: 0 ausgeweidet, 1 Arm und Beine, 2 eine Hälfte */
function haken(kind: number): Pix {
  const p = new Pix(34, 82);
  kette(p, 16, 0, 11, EISEN);
  // der Haken
  const hook = (): void => {
    for (let a = -1.4; a < 3.4; a += 0.08) {
      p.set(16 + Math.sin(a) * 4.4, 17 - Math.cos(a) * 5, EISEN[a < 1 ? 5 : 3]);
      p.set(17 + Math.sin(a) * 4.4, 17 - Math.cos(a) * 5, EISEN[2]);
    }
  };
  if (kind === 0) {
    const b = leib({ ...klein({ ...KOPFUEBER, open: true, hair: LUMPEN[1], mane: 5 }, 0.88), seed: 3491 });
    b.outline(RAND);
    p.blit(b, 0, 14);
    hook();
  } else if (kind === 1) {
    for (const [ax, ay, bx, by, cx, cy, s] of [[13, 20, 10, 44, 11, 66, -1], [21, 22, 25, 43, 22, 63, 1]]) {
      p.capsule(ax, ay, bx, by, 4.2, 3, HAUT);
      p.capsule(bx, by, cx, cy, 3, 1.9, HAUT);
      p.capsule(cx, cy, cx + s * 4, cy + 5, 1.9, 1.6, HAUT);
      p.disc(ax, ay - 2, 4, 2.4, BLUT[3]);
      p.disc(ax, ay - 2, 1.6, 1.2, BONE[5]);
      run(p, 3492 + ax, ax - 2, ay, 16, 2);
    }
    p.capsule(17, 19, 17, 36, 2.6, 2, HAUT.slice(1));
    p.capsule(17, 36, 16, 48, 2, 1.6, HAUT.slice(1));
    limp(p, 12, 47);
    p.disc(17, 18, 2.6, 1.6, BLUT[4]);
    hook();
  } else {
    // Rippen von innen, Fett am Rand
    const m = new Relief(34, 82);
    m.poly([[12, 20], [21, 20], [28, 40], [27, 58], [21, 72], [11, 73], [7, 56], [7, 38]], 12, 5);
    m.rod(14, 18, 9, 9, 3, 2, 12).rod(20, 18, 25, 10, 3, 2, 12);
    p.blit(m.carve(FLEISCH, { seed: 3495, base: 0.7 }), 0, 0);
    for (let y = 26; y < 62; y++) for (let x = 11; x < 25; x++) {
      const u = (x - 18) / 7;
      if (Math.abs(u) > 1 || !p.has(x, y)) continue;
      const r = (y + u * u * 4) % 5;
      p.set(x, y, r < 1 ? BONE[5] : r < 2 ? BONE[3] : FLEISCH[1]);
    }
    for (let y = 22; y < 68; y++) p.rect(17, y, 2, 1, BONE[y % 4 < 2 ? 5 : 2]);
    for (let y = 60; y < 71; y++) for (let x = 11; x < 23; x++) if (p.has(x, y) && rauh(x * 0.5, y * 0.4, 6) > 0.5) p.set(x, y, FLEISCH[2]);
    run(p, 3496, 12, 70, 9, 2);
    run(p, 3497, 18, 71, 8, 2);
    hook();
  }
  p.outline(RAND);
  return p;
}

/** Ampel: ein Schädel in einem eisernen Korb, in dem es brennt */
function ampel(f: number): Pix {
  const p = new Pix(24, 50);
  kette(p, 12, 0, 15, EISEN);
  p.tri(12, 13, 3, 21, 21, 21, EISEN[3]);
  p.tri(12, 13, 3, 21, 11, 21, EISEN[4]);
  drawSkull(p, 12, 22, { size: 20, pitch: 0.08, glow: [FLAMME[f === 1 ? 2 : 1], FLAMME[3]] });
  p.rect(10, 37, 4, 1, FLAMME[1 + (f & 1)]);
  for (const x of [3, 20]) p.rect(x, 21, 1, 21, EISEN[4]);
  p.rect(12, 21, 1, 3, EISEN[4]);
  p.rect(3, 42, 18, 2, EISEN[4]);
  p.rect(3, 43, 18, 1, EISEN[2]);
  p.tri(5, 44, 19, 44, 12, 49, EISEN[2]);
  p.outline(RAND);
  return p;
}

/** Eine Kette mit einem Haken am Ende */
function kettenhaken(): Pix {
  const p = new Pix(14, 66);
  kette(p, 6, 0, 54, EISEN);
  for (let a = -1.2; a < 3.5; a += 0.08) for (const d of [0, 1]) p.set(6 + d + Math.sin(a) * 3.8, 58 - Math.cos(a) * 4.6, EISEN[d ? 2 : a < 1 ? 5 : 3]);
  run(p, 3501, 5, 60, 4, 2);
  p.outline(RAND);
  return p;
}

/** Zum Trocknen aufgehängt, der Haken durch die Kopfhaut: was der Häuter abgezogen hat, an einem Stück */
function leine(): Pix {
  const p = new Pix(116, 86);
  const sag = (x: number): number => 3 + 6 * (1 - ((x - 58) / 58) ** 2);
  const FELL = [HAUT.slice(1), ramp('#241f1c', '#4a3e35', '#77644f', '#a08a68', '#c3ae86'), HAUT.slice(1)];
  for (let k = 0; k < 3; k++) {
    const cx = [19, 58, 97][k],
      y0 = sag(cx) + 4,
      R = FELL[k],
      l = [70, 74, 66][k];
    const m = new Relief(116, 86);
    // schlaffe Schultern, Rumpf, zwei Beine
    m.poly([[cx - 4, y0 + 13], [cx + 4, y0 + 13], [cx + 10, y0 + 21], [cx + 7, y0 + 40], [cx + 8, y0 + 48], [cx - 8, y0 + 48], [cx - 7, y0 + 40], [cx - 10, y0 + 21]], 6, 2);
    for (const s of [-1, 1]) {
      m.rod(cx + s * 4.6, y0 + 46, cx + s * 5.4, y0 + l - 7, 3.8, 2.4, 6.4).rod(cx + s * 5.4, y0 + l - 7, cx + s * 8, y0 + l - 1, 2.2, 1.6, 6.4);
      m.rod(cx + s * 9, y0 + 20, cx + s * 12.4, y0 + 33, 2.6, 1.9, 7).rod(cx + s * 12.4, y0 + 33, cx + s * 11.6, y0 + 47, 1.9, 1.4, 7);
    }
    m.ball(cx, y0 + 7, 5.6, 8, 9, 4);
    m.add(0, 0, 116, 86, (x, y) => Math.sin((x - cx) * 0.9 + rauh(x * 0.09, y * 0.05, k + 2) * 9) * 1.3);
    p.blit(m.carve(R, { seed: 3511 + k, base: 0.2, grain: 0.05 }), 0, 0);
    for (const s of [-1, 1]) limp(p, cx + s * 11.6 - 4.5, y0 + 46, s < 0);
    // das Gesicht, vom eigenen Gewicht in die Länge gezogen
    for (const s of [-1, 1]) for (let j = 0; j < 5; j++) p.rect(cx + s * 2.6 - 1, y0 + 4 + j, 2, 1, j > 3 ? R[1] : SCHWARZ);
    p.disc(cx + 0.4, y0 + 13, 1.8, 3.6, SCHWARZ);
    for (let q = 0; q < 14; q++) {
      const u = (q - 6.5) / 6.5;
      for (let j = 0; j < (Math.abs(u) > 0.5 ? 20 + ((q * 5) % 7) : 2.6); j++) p.set(cx - 7 + q + (Math.abs(u) > 0.5 ? Math.sin(j * 0.35 + q) * 0.8 + Math.sign(u) * 0.5 : 0), y0 - 1 + u * u * 4 + j, LUMPEN[k === 1 ? 0 : 1][clamp(3 - (j >> 3) - (q % 3 === 0 ? 1 : 0), 0, 4)]);
    }
    // der Schnitt, durch den er ihn herausgeschält hat
    for (let j = 0; j < 27; j++) {
      const w = Math.sin((j / 27) * 3.1416) * 2.2;
      for (let i = Math.ceil(-w); i < w; i++) p.set(cx + i, y0 + 22 + j, Math.abs(i) > w - 1.2 ? BLUT[3] : BLUT[0]);
    }
    run(p, 3517 + k, cx - 1, y0 + 48, 14, 3);
    run(p, 3521 + k, cx + 5, y0 + 40, 22, 2);
    pool(p, 3524 + k, cx - 5, y0 + 30, 3, 6, 0);
    p.rect(cx - 0.5, y0 - 5, 1, 7, EISEN[4]);
    p.set(cx + 1, y0 + 1, EISEN[5]);
  }
  for (let x = 0; x < 116; x++) {
    p.set(x, sag(x), LUMPEN[2][x % 3 ? 3 : 2]);
    p.set(x, sag(x) + 1, LUMPEN[2][1]);
  }
  p.outline(RAND);
  return p;
}

/** Spinnweben für die Winkel; darin zappelt nichts mehr */
function netz(): Pix {
  const p = new Pix(32, 32);
  for (let k = 0; k < 6; k++) {
    const a = (k / 5) * 1.5708,
      l = 26 + (k % 2) * 5;
    for (let j = 0; j < l; j++) if ((j + k) % 5) p.set(Math.cos(a) * j, Math.sin(a) * j, NACHT[j < 12 ? 5 : 4]);
  }
  for (let r = 7; r < 27; r += 5) for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 1.5708,
      s = Math.abs(((a / 1.5708) * 5) % 1 - 0.5);
    if ((i * 7 + r) % 9) p.set(Math.cos(a) * (r + s * 3 - 1), Math.sin(a) * (r + s * 3 - 1), NACHT[4]);
  }
  return p;
}

// ---------------------------------------------------------------- Lichter

/** Kerzen auf Schädeln, das Wachs ist ihnen über die Augen gelaufen */
function kerzen(f: number): Pix {
  const p = new Pix(48, 40);
  p.ball(24, 38, 22, 3, TALG.slice(0, 3));
  for (const [x, y, s, h, yaw, w] of [[24, 13, 20, 7, 0.1, 3], [11, 20, 18, 4, -0.5, 2], [37, 20, 18, 5, 0.6, 3]] as number[][]) {
    drawSkull(p, x, y, { size: s, yaw, pitch: 0.12, jaw: y > 15 });
    p.rect(x - 3, y, 6, 2, TALG[2]);
    for (const [dx, n] of [[-4, 7], [-2, 3], [1, 9], [3, 4]]) p.rect(x + dx, y + 1, 1, n, TALG[dx === 1 ? 3 : 2]);
    kerze(p, x - 1, y, h, w, f + x);
  }
  for (const [x, h] of [[3, 6], [18, 5], [30, 7], [45, 4]]) kerze(p, x - 1, 37, h, 2, f + x);
  p.outline(RAND);
  return p;
}

/** Diebeshand: abgehackt, getrocknet, an jedem Finger ein Licht */
function diebeshand(f: number): Pix {
  const p = new Pix(24, 48);
  p.ball(12, 45, 8, 2.6, EISEN);
  p.capsule(12, 43, 12, 27, 3.6, 3.2, HAUT);
  p.disc(12, 43.5, 3.8, 1.6, BLUT[3]);
  run(p, 3521, 8, 43, 3, 2);
  p.ball(12, 24, 5.6, 5.6, HAUT.slice(1));
  for (const [x, y, bx, by] of [[4, 16, 7, 24], [8, 9, 9, 21], [12, 7, 12, 20], [16, 9, 15, 21], [20, 14, 17, 23]]) {
    p.capsule(bx, by, (x + bx) / 2 + (x < 12 ? -0.6 : 0.6), (y + by) / 2, 1.6, 1.5, HAUT.slice(1));
    p.capsule((x + bx) / 2 + (x < 12 ? -0.6 : 0.6), (y + by) / 2, x, y, 1.5, 1.1, HAUT.slice(1));
    flamme(p, x, y - 1, f + x, x === 12);
  }
  for (let y = 28; y < 42; y += 5) p.rect(9, y, 6, 1, HAUT[1]);
  p.outline(RAND);
  return p;
}

/** Standleuchter: ein Rückgrat, die Rippen tragen Kerzen */
function rippenleuchter(f: number): Pix {
  const p = new Pix(50, 92),
    C = 25;
  for (const s of [-1, 0, 1]) p.capsule(C, 80, C + s * 13, 89, 2.4, 1.8, BONE.slice(0, 5));
  for (let y = 24; y < 82; y++) {
    const k = (y - 24) % 5;
    const w = k < 2 ? 3.4 : k === 2 ? 2.2 : 1.6;
    for (let x = Math.ceil(C - w); x < C + w; x++) p.set(x, y, BONE[clamp(Math.round(4.6 - ((x + 0.5 - C) / w + 1) * 1.5 - (k === 4 ? 1.4 : 0)), 0, 5)]);
  }
  // je Seite zwei Rippen, außen wieder nach oben gebogen
  for (const s of [-1, 1]) for (const [y, w, up] of [[34, 11, 12], [48, 20, 20]]) {
    for (let a = 0; a <= 1.5708; a += 0.03) {
      const x = C + s * Math.sin(a) * w,
        Y = y + 8 - (1 - Math.cos(a)) * up + Math.sin(a * 2) * 2;
      p.ball(x, Y, 1.5, 1.5, BONE.slice(1));
    }
    kerze(p, C + s * w - 1, y + 7 - up, 7, 3, f + w + s);
  }
  drawSkull(p, C, 12, { size: 18, pitch: 0.1, glow: [FLAMME[1], FLAMME[2]] });
  p.rect(C - 3, 12, 6, 2, TALG[2]);
  p.rect(C + 1, 13, 1, 6, TALG[3]);
  kerze(p, C - 1, 12, 5, 3, f);
  p.outline(RAND);
  return p;
}

// ---------------------------------------------------------------- Gassen

/** Giebel über der Gasse: eingesunkene Dächer. 0: Fachwerk, am Kranbalken hängt einer; 1: Treppengiebel, die Uhr zerschlagen */
function giebel(kind: number): Pix {
  const W = 112,
    H = 80,
    C = W / 2;
  const p = new Pix(W, H);
  const S = NACHT;
  const cx = kind ? 20 : 84;
  for (let y = 14; y < 60; y++) for (let x = 0; x < 13; x++) if (y > 14 + rauh(x * 0.4, kind, 3) * 9) p.set(cx + x, y, S[y % 4 === 3 || (x + ((y >> 2) & 1) * 3) % 6 === 0 ? 0 : x < 3 ? 3 : x > 10 ? 1 : 2]);
  for (let y = 0; y < H; y++) {
    const step = kind ? Math.floor(y / 10) * 10 + 6 : y;
    const w = Math.min(C, kind ? 7 + step * 0.66 : 1 + y * 0.7);
    for (let x = Math.ceil(C - w); x < C + w; x++) {
      const e = w - Math.abs(x + 0.5 - C);
      // ein Loch im Dach, dahinter die Sparren
      const hole = Math.hypot((x - (kind ? 80 : 34)) / 15, (y - (kind ? 62 : 58)) / 11) + (rauh(x * 0.3, y * 0.3, 5 + kind) - 0.5) * 0.7 < 0.9;
      if (hole) {
        if ((x + y) % 9 < 2 || y % 13 < 2) p.set(x, y, HOLZ[1]);
        continue;
      }
      if (kind) p.set(x, y, y % 10 === 0 || (e < 2 && y % 10 < 9) ? S[5] : (x + (Math.floor(y / 5) & 1) * 6) % 12 === 0 || y % 5 === 4 ? S[0] : S[rauh(x * 0.2, y * 0.2, 6) > 0.6 ? 2 : 1]);
      else p.set(x, y, e < 3.4 ? S[e < 1.2 ? 5 : y % 4 === 3 ? 1 : 3] : e < 4.8 ? S[0] : S[rauh(x * 0.13, y * 0.5, 8) > 0.55 ? 2 : 1]);
    }
  }
  if (!kind) {
    for (const y of [40, 77]) balken(p, Math.max(2, C - y * 0.7 + 4), y, Math.min(W - 4, y * 1.4 - 8), 3, 7);
    for (const s of [-1, 1]) p.capsule(C + s * 15, 76, C + s * 9, 43, 1.6, 1.6, HOLZ.slice(0, 5));
    // Luke, Kranbalken
    p.rect(C - 7, 46, 14, 22, SCHWARZ);
    pfosten(p, C - 9, 44, 3, 25);
    pfosten(p, C + 6, 44, 3, 25);
    balken(p, C - 2, 22, 7, 4, 2);
  } else {
    p.disc(C, 28, 9, 9, GOLD[2]);
    p.disc(C, 28, 7.6, 7.6, HAUT[4]);
    for (let k = 0; k < 12; k++) p.set(C + Math.sin(k * 0.5236) * 6.4, 28 - Math.cos(k * 0.5236) * 6.4, SCHWARZ);
    p.line(C, 28, C + 3, 23, SCHWARZ);
    p.line(C, 28, C - 4, 31, SCHWARZ);
    for (const [x, y] of [[2, 1], [3, -3], [5, 3], [-1, 5]]) p.line(C, 28, C + x * 1.4, 28 + y * 1.4, HAUT[1]);
    p.rect(C - 6, 48, 12, 18, SCHWARZ);
    p.rect(C - 7, 47, 14, 2, S[5]);
    run(p, 3531, C - 4, 66, 13, 3);
    run(p, 3532, C + 2, 66, 9, 2);
  }
  p.outline(RAND);
  return p;
}

/** Wer noch fliehen wollte: ein Leib hängt kopfüber aus dem Fenster */
function fensterleiche(): Pix {
  const p = new Pix(40, 64);
  const b = leib({
    w: 40, h: 78, seed: 3541, head: [21, 38], neck: [20, 31], tilt: 2.9, shoulder: [[27, 27], [13, 27]], elbow: [[31, 38], [10, 39]], hand: [[29, 49], [13, 51]], hip: [[24, 6], [16, 6]], knee: [[24, -8], [16, -8]], foot: [[24, -16], [16, -16]],
    wear: 'hemd', cloth: LUMPEN[2], hair: LUMPEN[1], mane: 8, wounds: [[20, 20, 4]],
  });
  p.blit(b, 0, 3);
  balken(p, 3, 0, 34, 4, 9);
  run(p, 3542, 20, 44, 19, 3);
  run(p, 3543, 12, 54, 9, 2);
  run(p, 3544, 30, 51, 11, 2);
  p.outline(RAND);
  return p;
}

/** Ladenschilder: 0 Fleischer (Beil und Hand), 1 Zahnreißer, 2 Augenmacher */
function schild(kind: number): Pix {
  const p = new Pix(32, 38);
  p.rect(0, 1, 32, 2, EISEN[4]);
  p.rect(0, 2, 32, 1, EISEN[2]);
  for (const x of [6, 25]) kette(p, x, 3, 10, EISEN);
  for (let y = 10; y < 37; y++) for (let x = 2; x < 30; x++) {
    const e = Math.min(x - 2, 29 - x, y - 10, 36 - y);
    if (rauh(x * 0.4, y * 0.4, 20 + kind) * 3 > e + 2.2) continue;
    p.set(x, y, e < 2 ? HOLZ[e ? 3 : 4] : HOLZ[rauh(x * 0.12, y * 0.8, kind) > 0.55 ? 2 : 1]);
  }
  if (kind === 0) {
    p.rect(7, 14, 11, 8, EISEN[4]);
    p.rect(7, 14, 11, 1, EISEN[5]);
    p.rect(7, 21, 11, 1, EISEN[5]);
    p.rect(18, 15, 8, 3, HOLZ[4]);
    limp(p, 11, 23);
    run(p, 3551, 9, 22, 6, 2);
  } else if (kind === 1) {
    p.ball(16, 18, 7, 5, BONE.slice(1));
    for (const s of [-1, 1]) p.capsule(16 + s * 4, 20, 16 + s * 3, 32, 2.6, 1.2, BONE.slice(1));
    run(p, 3552, 12, 28, 6, 2);
    run(p, 3553, 18, 30, 5, 2);
  } else {
    eye(p, 16, 23, 11, 6.4, HAUT.slice(1, 5), GOLD, 0.95, 0.2);
    run(p, 3554, 12, 28, 7, 2);
    run(p, 3555, 19, 28, 5, 1);
  }
  p.outline(RAND);
  return p;
}

// ---------------------------------------------------------------- Die Werkstatt des Häuters

/** In den Rahmen gespannt: eine ganze Haut, vom Zug verzerrt; auf den Bauch hat er ein Zifferblatt gestochen */
function hautrahmen(): Pix {
  const W = 64,
    H = 84,
    p = new Pix(W, H);
  for (const x of [3, 57]) pfosten(p, x, 0, 4, H, 11 + x);
  for (const y of [4, 74]) balken(p, 0, y, W, 4, 13 + y);
  // zwischen den Schnüren ist der Rand nach innen gezogen
  const ZUG: P2[] = [[32, 9], [46, 11], [54, 16], [54, 33], [53, 50], [54, 69], [42, 71], [32, 60], [22, 71], [10, 69], [11, 50], [10, 33], [10, 16], [18, 11]];
  const FELL = ramp('#2a1f1a', '#4f3c30', '#7a5f46', '#a28360', '#c5aa7e', '#dfcca2');
  const cx = 32,
    cy = 38;
  for (let y = 8; y < 73; y++) for (let x = 8; x < 57; x++) {
    const a = Math.atan2(y + 0.5 - cy, x + 0.5 - cx),
      d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
    let lim = 0;
    for (let k = 0; k < ZUG.length; k++) {
      const [ax, ay] = ZUG[k],
        [bx, by] = ZUG[(k + 1) % ZUG.length];
      const a0 = Math.atan2(ay - cy, ax - cx),
        a1 = Math.atan2(by - cy, bx - cx);
      let w = a1 - a0,
        q = a - a0;
      if (w < 0) w += 6.28318;
      if (q < 0) q += 6.28318;
      if (q > w) continue;
      const t = q / w;
      lim = Math.hypot(ax - cx, ay - cy) * (1 - t) + Math.hypot(bx - cx, by - cy) * t - Math.sin(t * 3.1416) * (k === 6 || k === 7 ? 3 : 5.4);
    }
    if (d > lim) continue;
    // straff gezogen: Falten laufen zu den Schnüren, Adern schimmern durch
    const pull = Math.sin(a * 13 + rauh(x * 0.1, y * 0.1, 3) * 3) * (d / 40);
    const vein = Math.abs(rauh(x * 0.13, y * 0.13, 5) - 0.5) < 0.022;
    p.set(x, y, d > lim - 1.3 ? BLUT[3] : d > lim - 2.4 ? FELL[1] : vein ? BLUT[2] : FELL[clamp(Math.round(3.4 + pull * 1.3 + (rauh(x * 0.2, y * 0.2, 7) - 0.5) * 2 - (x - cx) * 0.03), 1, 5)]);
  }
  ZUG.forEach(([x, y], k) => {
    const ox = x < 14 ? 6 : x > 50 ? 57 : x,
      oy = y < 14 && x > 14 && x < 50 ? 7 : y > 58 && x > 14 && x < 50 ? 74 : y + (k % 2 ? 2 : -2);
    p.line(x, y, ox, oy, LUMPEN[2][4]);
    p.set(x, y, SCHWARZ);
  });
  // das Gesicht, in die Breite gezerrt
  for (const s of [-1, 1]) for (let j = -3; j <= 3; j++) for (let i = -5; i <= 5; i++) if ((i / 4.6) ** 2 + ((j - s * i * 0.18) / 2.3) ** 2 < 1) p.set(cx + s * 7.4 + i, 19 + j - 0.5, SCHWARZ);
  for (let i = -8; i <= 8; i++) for (let j = 0; j < 7.4 - Math.abs(i) * 0.5 + rauh(i * 0.6, 1, 3) * 1.6; j++) p.set(cx + i, 26 + i * i * 0.075 + j, SCHWARZ);
  for (const i of [-4, -1, 3]) p.rect(cx + i, 25 + i * i * 0.075, 1, 3, FELL[4]);
  p.set(cx - 1, 23, FELL[0]);
  p.set(cx + 1, 23, FELL[0]);
  // das Zifferblatt
  for (let a = 0; a < 6.3; a += 0.05) for (const r of [10.4, 7.4]) p.set(cx + Math.cos(a) * r, 48 + Math.sin(a) * r, NACHT[r > 9 ? 1 : 3]);
  for (let k = 0; k < 12; k++) for (const r of k % 3 ? [9] : [8.4, 9.4]) p.set(cx + Math.sin(k * 0.5236) * r, 48 - Math.cos(k * 0.5236) * r, NACHT[0]);
  p.line(cx, 48, cx, 41, NACHT[0]);
  p.line(cx, 48, cx + 5, 51, NACHT[0]);
  for (const [x, y, l] of [[14, 26, 12], [49, 28, 9], [20, 62, 11], [43, 63, 9], [38, 57, 14]]) run(p, 3562 + x, x, y, l, 2);
  p.outline(RAND);
  return p;
}

/** Der Gehäutete: er steht noch, und in seiner Brust geht ein Räderwerk. kind 1 hebt die Hand */
function muskelmann(kind: number): Pix {
  const W = 48,
    H = 92;
  const b = leib({
    w: W, h: H, seed: 3571 + kind, k: 1.16, head: [24, 14], neck: [24, 22], tilt: kind ? -0.2 : 0.12, shoulder: [[16.5, 26], [31.5, 26]], elbow: kind ? [[9, 36], [41, 22]] : [[11, 38], [37, 38]], hand: kind ? [[13, 49], [43, 9]] : [[9, 50], [39, 50]],
    hip: [[20, 48], [28, 48]], knee: [[18, 64], [30, 64]], foot: [[17, 82], [31, 82]], toe: [0, 1], wear: 'nackt', skin: FLEISCH,
  });
  const p = new Pix(W, H);
  // Muskelfasern längs der Glieder
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!b.has(x, y)) continue;
    const i = (y * W + x) * 4,
      k = rauh(x * 0.62, y * 0.09, 6 + kind) > 0.62 ? 1.24 : rauh(x * 0.62, y * 0.09, 16) > 0.66 ? 0.72 : 1;
    for (let q = 0; q < 3; q++) b.d[i + q] = Math.min(255, b.d[i + q] * k);
  }
  p.blit(b, 0, 0);
  // offene Brust
  p.disc(24, 35, 6.6, 7.4, SCHWARZ);
  drawGear(p, 24, 34, 5.6, 9, 4, GOLD, 0.2);
  drawGear(p, 27.5, 40, 3, 6, 3, GOLD.slice(0, 6), 0.6);
  for (const s of [-1, 1]) for (let y = 29; y < 42; y += 4) p.rect(s < 0 ? 16 : 30, y, 2, 1, BONE[5]);
  // Augen ohne Lider, Zähne ohne Lippen
  const t = kind ? -0.2 : 0.12;
  for (const s of [-1, 1]) {
    const x = 24 + s * 2.4 * Math.cos(t),
      y = 13.6 + s * 2.4 * Math.sin(t);
    p.disc(x, y, 1.7, 1.7, BONE[5]);
    p.set(x, y, SCHWARZ);
  }
  p.rect(21, 17, 6, 3, SCHWARZ);
  for (let x = 21; x < 27; x++) if (x % 2) p.set(x, 17, BONE[5]);
  for (let x = 21; x < 27; x++) if (x % 2 === 0) p.set(x, 19, BONE[4]);
  p.outline(RAND);
  pool(p, 3575, 24, 89, 14, 2, 0);
  return p;
}

/** Gläser: ein Auge, ein Herz, eine Hand – alles sieht noch her */
function glaeser(): Pix {
  const p = new Pix(48, 28);
  for (const [x, y, w, h, k] of [[2, 6, 13, 21, 0], [17, 2, 15, 25, 1], [34, 8, 12, 19, 2]]) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const e = Math.min(i, w - 1 - i, h - 1 - j);
      p.set(x + i, y + j, e === 0 ? NACHT[4] : j < 4 ? NACHT[2] : j === 4 ? BLAU[1] & 0xffffff : NACHT[i < 3 ? 3 : 1 + ((i + j) & 1 ? 0 : 1)]);
    }
    p.rect(x + 1, y - 2, w - 2, 3, HOLZ[3]);
    p.rect(x + 1, y - 2, w - 2, 1, HOLZ[5]);
    p.rect(x + 2, y + 5, 1, h - 9, NACHT[5]);
    const cx = x + w / 2,
      cy = y + h / 2 + 2;
    if (k === 0) {
      p.ball(cx, cy, 4, 4, HAUT.slice(2));
      p.disc(cx + 0.6, cy, 2, 2, GOLD[4]);
      p.disc(cx + 0.8, cy, 1, 1, SCHWARZ);
      p.line(cx, cy + 4, cx - 2, cy + 7, BLUT[3]);
    } else if (k === 1) {
      p.ball(cx - 1, cy, 4.6, 5, BLUT.slice(1));
      p.ball(cx + 2.4, cy - 2, 3, 3, BLUT.slice(1));
      p.capsule(cx, cy - 4, cx + 1, cy - 8, 1.4, 1.2, FLEISCH.slice(2));
    } else grasp(p, x + 1, y + 6);
  }
  p.outline(RAND);
  return p;
}

/** Ein Kopf auf dem Tisch, die Schädeldecke ab: darin greifen Räder ineinander */
function kopfuhr(): Pix {
  const p = new Pix(30, 36);
  const q = new Pix(30, 36);
  face(q, 8, 16, 1);
  q.rect(0, 0, 30, 18, 0);
  for (let y = 0; y < 19; y++) for (let x = 0; x < 30; x++) q.erase(x, y);
  // hinterer Rand der Schale, das Werk, vorderer Rand
  for (let a = 0; a < 6.283; a += 0.05) p.disc(14.5 + Math.cos(a) * 6.4, 17 + Math.sin(a) * 2.4, 1, 1, Math.sin(a) < 0 ? HAUT[2] : HAUT[4]);
  p.disc(14.5, 17, 5.8, 2, BLUT[1]);
  drawGear(p, 10, 9, 7.4, 10, 4, GOLD.slice(0, 6), 0.1);
  drawGear(p, 21, 13, 4.6, 8, 3, ramp('#0b0a0f', '#1d1c25', '#33323f', '#55546a', '#7d7c96', '#a9a8c0'), 0.4);
  p.blit(q, 0, 0);
  for (let x = 8; x < 21; x++) {
    p.set(x, 18 + (Math.abs(x - 14) < 5 ? 1 : 0), HAUT[5]);
    p.set(x, 19 + (Math.abs(x - 14) < 5 ? 1 : 0), BLUT[x % 3 ? 3 : 4]);
  }
  run(p, 3581, 10, 20, 10, 2);
  run(p, 3582, 18, 20, 7, 1);
  p.disc(14.5, 33.4, 9, 2, BLUT[2]);
  p.outline(RAND);
  return p;
}

/** Säge, Messer, Zange */
function werkzeug(): Pix {
  const p = new Pix(48, 16);
  for (let x = 2; x < 27; x++) {
    p.rect(x, 5 - (x > 20 ? 1 : 0), 1, 4, EISEN[4]);
    p.set(x, 5, EISEN[5]);
    if (x % 2) p.set(x, 9, EISEN[4]);
  }
  p.capsule(27, 6, 33, 5, 2.4, 2, HOLZ.slice(1));
  p.capsule(10, 13, 20, 12, 1.4, 1.4, HOLZ.slice(1));
  p.tri(20, 11, 20, 14, 33, 13, EISEN[5]);
  p.capsule(36, 13, 45, 5, 1.2, 1, EISEN);
  p.capsule(36, 6, 45, 12, 1.2, 1, EISEN);
  for (const [x, y] of [[12, 8], [24, 7], [27, 13], [42, 8]]) pool(p, 3591 + x, x, y, 4, 3, 2);
  p.outline(RAND);
  return p;
}

/** Die Sarguhr: das Gesicht ist ein Zifferblatt, als Pendel schwingt das Herz (f = Ausschlag) */
function sarguhr(f: number): Pix {
  const W = 44,
    H = 100,
    C = W / 2;
  const p = new Pix(W, H);
  const half = (y: number): number => (y < 30 ? 13 + ((y - 1) / 29) * 7 : 20 - ((y - 30) / 68) * 8);
  for (let y = 1; y < H - 1; y++) for (let x = 0; x < W; x++) {
    const e = Math.min(half(y) - Math.abs(x + 0.5 - C), y, H - 1 - y);
    if (e < 0) continue;
    p.set(x, y, e < 4 ? HOLZ[clamp(Math.round((x < C ? 5 : 3) - e * 0.8 + (rauh(x, y * 0.12, 7) - 0.5) * 1.6), 0, 5)] : e < 5 ? HOLZ[0] : SCHWARZ);
  }
  const b = leib({ ...klein({ ...HAENGT, shoulder: [[11.5, 23], [22.5, 23]], elbow: [[8.6, 33], [25.4, 33]], hand: [[13, 43], [21, 43]], head: [17, 14], neck: [17, 20], tilt: 0 }, 0.98), seed: 3601, wear: 'hose', cloth: LUMPEN[0] });
  p.blit(b, C - 17, 24);
  // die offene Brust, darin das Herz am Kettchen
  p.disc(C, 57, 6.2, 9, SCHWARZ);
  for (const s of [-1, 1]) for (let y = 50; y < 65; y += 4) for (let i = 0; i < 3; i++) p.set(C + s * (6.4 - i * 0.7) - (s < 0 ? 1 : 0), y - i, BONE[5 - i]);
  const hx = C + (f ? 2.6 : -2.6);
  p.line(C, 49, hx, 57, GOLD[4]);
  p.ball(hx, 60, 3.4, 3.8, BLUT.slice(1));
  p.set(hx - 1, 58, BLUT[5]);
  run(p, 3602, C - 1, 66, 20, 3);
  run(p, 3603, C + 4, 65, 11, 1);
  // das Zifferblatt
  p.disc(C, 25, 12, 12, GOLD[2]);
  p.disc(C - 0.4, 24.6, 10.8, 10.8, GOLD[4]);
  p.disc(C, 25, 9.4, 9.4, HAUT[3]);
  p.disc(C - 0.6, 24.4, 8.4, 8.4, HAUT[5]);
  for (let k = 0; k < 12; k++) for (const r of k % 3 ? [7.6] : [7.6, 6.4]) p.set(C + Math.sin(k * 0.5236) * r, 25 - Math.cos(k * 0.5236) * r, SCHWARZ);
  for (const s of [-1, 1]) p.disc(C + s * 3.4, 23, 1.5, 1.8, HAUT[1]);
  p.disc(C, 29.4, 2.4, 1.6, HAUT[1]);
  p.line(C, 25, C - 1, 18, SCHWARZ);
  p.line(C, 25, C + 5, 27, SCHWARZ);
  p.disc(C, 25, 1.4, 1.4, GOLD[3]);
  p.outline(RAND);
  return p;
}

/** Lesepult aus Knochen, darauf ein Buch, in Haut gebunden */
function pult(): Pix {
  const p = new Pix(48, 66);
  for (let y = 26; y < 58; y++) {
    const k = y % 5,
      w = k < 2 ? 3 : 2;
    for (let x = 24 - w; x < 24 + w; x++) p.set(x, y, BONE[clamp(4 - (x - 24 + w) + (k === 4 ? -1 : 0), 1, 5)]);
  }
  for (const s of [-1, 0, 1]) p.capsule(24, 57, 24 + s * 14, 64, 2.4, 1.8, BONE.slice(0, 5));
  for (const s of [-1, 1]) p.capsule(24, 38, 24 + s * 13, 24, 1.8, 1.5, BONE.slice(1));
  // Platte und Buch
  for (let y = 0; y < 17; y++) for (let x = 0; x < 44; x++) {
    const X = 2 + x + (y * (x - 22)) / 60,
      u = Math.abs(x - 21.5);
    if (y > 14) p.set(X, 9 + y, HOLZ[y === 15 ? 4 : 2]);
    else if (u < 19) p.set(X, 9 + y - (u < 14 ? Math.sin((u / 14) * 3.14) * 2 : 0), u < 1 ? PAPIER[0] : u > 17.6 ? LUMPEN[1][3] : (y % 3 === 1 && u > 3 && u < 15 && rauh(x * 0.8, y, 4) > 0.3 ? BLUT[2] : PAPIER[clamp(Math.round(2.8 - u * 0.06 - (y < 2 ? 0.6 : 0)), 0, 3)]));
  }
  pool(p, 3611, 32, 18, 5, 3, 3);
  run(p, 3612, 33, 24, 12, 2);
  kerze(p, 4, 22, 9, 3, 0);
  p.outline(RAND);
  return p;
}

// ---------------------------------------------------------------- Sandkammer

/** Aus der Düne ragt, was die Zeit übrig ließ: der Brustkorb von etwas Großem */
function riesenrippen(): Pix {
  const W = 104,
    H = 58,
    p = new Pix(W, H);
  const rib = (x0: number, h: number, s: number, back: boolean): void => {
    for (let a = 0; a < 1; a += 0.01) {
      // außen steil hinauf, oben nach innen gebogen
      const x = x0 + s * (Math.sin(a * 2.9) * -5 + a * a * 15),
        y = H + 3 - Math.sin(a * 1.75) * h,
        r = 3.3 - a * 2;
      p.ball(x, y, r, r, back ? BONE.slice(0, 4) : BONE.slice(1));
    }
  };
  const HOCH = [30, 42, 52, 54, 46, 34];
  HOCH.forEach((h, k) => rib(24 + k * 13, h * 0.86, -1, true));
  // Rückgrat dazwischen, halb im Sand
  for (let k = 0; k < 11; k++) p.ball(12 + k * 8, H - 3 - Math.sin(k * 0.3) * 6, 4.4, 4, BONE.slice(0, 5));
  p.outline(RAND);
  HOCH.forEach((h, k) => rib(8 + k * 13, h, 1, false));
  p.outline(RAND);
  return p;
}

/** Im Sand versunken: 0 nur noch die Hand, 1 bis zum Mund */
function versunken(kind: number): Pix {
  const p = new Pix(30, 28);
  if (kind) {
    face(p, 9, 8, 0);
    for (let k = 0; k < 17; k++) {
      const u = (k - 8) / 8;
      for (let j = 0; j < (Math.abs(u) > 0.6 ? 13 : 2.6); j++) p.set(7.5 + k + (Math.abs(u) > 0.6 ? Math.sin(j * 0.6 + k) * 0.6 : 0), 7 + u * u * 6 + j, LUMPEN[1][clamp(3 - (j >> 2) - (k % 3 === 1 ? 1 : 0), 0, 4)]);
    }
    grasp(p, 0, 15, true);
  } else {
    p.capsule(14, 28, 15, 14, 2.6, 2.2, HAUT);
    grasp(p, 9, 2);
  }
  p.outline(RAND);
  for (let x = 0; x < 30; x++) for (let y = 25 - Math.round(rauh(x * 0.3, kind, 2) * 3); y < 28; y++) p.erase(x, y);
  return p;
}

// ---------------------------------------------------------------- Flach auf dem Boden

/** Lachen (0/1) und eine Schleifspur (2): sie liegen auf dem Boden auf */
function lache(kind: number): Pix {
  const W = kind === 2 ? 32 : 60,
    H = kind === 2 ? 96 : 60;
  const p = new Pix(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = (rauh(x * 0.13, y * 0.13, 31 + kind) - 0.5) * 1.1 + (rauh(x * 0.4, y * 0.4, 37 + kind) - 0.5) * 0.4;
    let d: number;
    if (kind === 2) {
      // zwei Bahnen, wo die Fersen schleiften
      const u = x - 16 + Math.sin(y * 0.06) * 4;
      d = Math.min(Math.abs(u - 5), Math.abs(u + 5)) / 3.4 + n * 0.7 + (rauh(x * 0.5, y * 0.05, 9) > 0.62 ? 0.8 : 0) + (y / H) ** 3 * 0.8;
    } else d = Math.hypot((x - 30) / 21, (y - 30) / 19) + n;
    if (d > 1 || (kind < 2 && Math.hypot(x - 29.5, y - 29.5) > 28)) continue;
    p.set(x, y, BLUT[d > 0.88 ? 1 : d < 0.62 && rauh(x * 0.3, y * 0.2, 41 + kind) > 0.74 ? 4 : d < 0.8 ? 2 : 3]);
  }
  const rng = mulberry32(3631 + kind);
  for (let k = 0; k < 16; k++) {
    const a = rng() * 6.283,
      r = 22 + rng() * 6;
    if (kind < 2) p.disc(30 + Math.cos(a) * r, 30 + Math.sin(a) * r, 0.7 + rng(), 0.7 + rng(), BLUT[2]);
  }
  return p;
}

export function galgenSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {
    tg_stumpf: stumpf(),
    tg_schilf: schilf(),
    tg_laub: laubfleck(),
    tg_galgen: galgen(),
    tg_rad: radpfahl(),
    tg_karren: karren(),
    tg_fass: fass(),
    tg_kette: kettenhaken(),
    tg_leine: leine(),
    tg_netz: netz(),
    tg_fenster: fensterleiche(),
    tg_haut: hautrahmen(),
    tg_glaeser: glaeser(),
    tg_kopfuhr: kopfuhr(),
    tg_werkzeug: werkzeug(),
    tg_pult: pult(),
    tg_rippen: riesenrippen(),
  };
  const set = (name: string, n: number, fn: (k: number) => Pix): void => {
    for (let k = 0; k < n; k++) s[name + k] = fn(k);
  };
  set('tg_baum', 2, baum);
  set('tg_gras', 2, gras);
  set('tg_blume', 3, nachtschatten);
  set('tg_dorn', 2, dornen);
  set('tg_treibt', 2, treibt);
  set('tg_treiblicht', 3, treiblicht);
  set('tg_irrlicht', 3, irrlicht);
  set('tg_pfahl', 2, gepfaehlt);
  set('tg_haufen', 2, haufen);
  set('tg_kaefig', 2, kaefig);
  set('tg_haken', 3, haken);
  set('tg_ampel', 3, ampel);
  set('tg_kerzen', 3, kerzen);
  set('tg_hand', 3, diebeshand);
  set('tg_leuchter', 3, rippenleuchter);
  set('tg_giebel', 2, giebel);
  set('tg_schild', 3, schild);
  set('tg_muskel', 2, muskelmann);
  set('tg_sarg', 2, sarguhr);
  set('tg_sand', 2, versunken);
  set('tg_blut', 3, lache);
  for (const k of [0, 1]) for (let f = 0; f < 3; f++) s[`tg_kopf${k}_${f}`] = spiess(k, f);
  return s;
}
