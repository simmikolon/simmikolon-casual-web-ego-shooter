// Feine Kacheln der Nebelklamm: die steinernen Masken in den Mauern und die beiden Kolosse.
import { Pix, hex, ramp, type Col } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { Bildwerk, cloud, crack, stone, type Skin } from '../../deko/werkzeug';
import { AQUA, CRUST, CRYPT, CYAN, DARK, FOAM, FOAM_HI, GHOST, GHOST_HI, HEAT, STONE } from '../common';
import { GLUTFLUSS, T, TILE } from '../ids';
import { GLUTROCK, KLROCK, SPORE } from '../klamm';
import { glutfall, wasserfall } from './fluss';
import { glutfels, KLAMMOOS, klammfels } from './klamm-fels';
import { laeufer, moos } from './kloster-mauern';
import { rauschen, ZEICHEN } from './meissel';
import { FEIN, davor, ort, tafelbild, vorn, type Fein } from './werk';

const VOID: Col = hex('#050407');
const black: Skin = () => VOID;
const pair = [1, -1] as const;
const at = ort(FEIN);

// ---------------------------------------------------------------- Die Masken

/** Mauer mit einer Nische, aus der eine steinerne Maske starrt; ihre Augen glimmen. */
function maske(seed: number, eye: [Col, Col], R: Col[], D: Col[], moss?: Col[]): Pix {
  const m = laeufer(seed, [R]);
  // ein Rahmen aus einem Stück, darin die Nische
  const korn = rauschen(seed + 1, 22);
  m.feld(10, 6, 46, 54, (x, y, i) => {
    const e = Math.min(x - 10, 56 - x, y - 6, 60 - y);
    m.fuge[i] = 0;
    m.h[i] = e < 0.9 ? 0.4 : 4 + Math.sin(Math.min(1, (e - 0.9) / 3) * Math.PI) * 1.2 - (korn(x, y) > 0.84 ? 1.1 : 0) - (korn(x * 0.4, y * 0.4) > 0.7 ? 1.6 : 0);
    m.ton[i] = (cloud(x / 6, y / 6, 0, seed + 2) - 0.5) * 1.4 + (e > 3 ? -0.4 : 0.2);
  });
  m.riss(50, 8, 2.2, 18, seed + 3);
  m.riss(12, 46, 0.9, 16, seed + 4);
  const o = moos(m, m.bild({ base: 2.05 }), seed + 5, moss ? 0.07 : -0.02, 24, KLAMMOOS);
  // die Nische: links und oben im Schatten, rechts und unten fängt ihre Kante Licht
  for (let y = 10; y < 56; y++) for (let x = 14; x < 52; x++) {
    const l = x - 14,
      t = y - 10,
      r = 51 - x,
      b = 55 - y;
    const e = Math.min(l, t, r, b);
    const n = cloud(x / 5, y / 5, 0, seed);
    let c = n > 0.62 ? D[1] : D[0];
    if (e < 2) c = e === r || e === b ? R[e === 0 ? 4 : 5] : D[0];
    else if (e === 2 && (e === r || e === b)) c = R[1];
    o.set(x, y, c);
  }
  const p = new Bildwerk();
  const S = stone(seed, { cracks: 1.25, moss, high: 30 });
  const f = { group: 1 };
  p.orb(at(32, 28), [14, 14.6, 8.4], R, (t, w, up) => {
    // zwei Falten auf der Stirn
    const y = FEIN - w[1],
      x = Math.abs(w[0] - 32);
    for (const k of [0, 1]) {
      const d = y - 17 - k * 3.2 - x * x * 0.02;
      if (x < 9 - k && Math.abs(d) < 0.55) t.l -= 0.24;
      else if (x < 9 - k && d > 0 && d < 1.6) t.l += 0.12;
    }
    return S(t, w, up);
  }, f);
  // Kiefer: breit und kantig
  p.orb(at(32, 39, 0.6), [12.4, 11.4, 7.6], R, S, f);
  for (const s of pair) p.path([at(32 + s * 13, 30, 1), at(32 + s * 12, 40, 3), at(32 + s * 6, 48.4, 5)], [2.2, 2.4], R, S, { group: 1, step: 4 });
  for (const s of pair) {
    // das Jochbein steht vor, darunter ist die Wange eingefallen
    p.path([at(32 + s * 13, 29, 3), at(32 + s * 10.8, 33.6, 7), at(32 + s * 6, 36, 9)], [2.2, 1.8], R, (t, w, up) => ((t.l += 0.05), S(t, w, up)), { group: 1, step: 4 });
    p.orb(at(32 + s * 6.6, 28.2, 7), [4.9, 3.5, 3.4], D, black, { group: 2 });
    p.orb(at(32 + s * 6.4, 28.7, 9.4), [3, 1.6, 1.6], [eye[0], eye[1]], (t) => eye[Math.hypot(t.x + s * 0.4, t.y * 1.7) < 1.3 ? 1 : 0], { group: 3 });
    // Braue: zur Nase hin tief
    p.path([at(32 + s * 1.6, 25.6, 10), at(32 + s * 6.4, 23.2, 10.4), at(32 + s * 13, 25, 4)], [2.3, 1.8], R, (t, w, up) => ((t.l += 0.1), S(t, w, up)), { group: 1, step: 4 });
    // Falte von der Nase zum Mundwinkel
    p.path([at(32 + s * 3.6, 35.4, 10.4), at(32 + s * 8.6, 38.4, 8.6), at(32 + s * 10.4, 43, 7)], [1.3, 1.2], R, S, { group: 4, step: 4 });
  }
  p.path([at(32, 24, 9.6), at(32, 30, 13), at(32, 34.6, 14)], [1.7, 2.6], R, (t, w, up) => ((t.l += Math.abs(t.nx) < 0.3 ? 0.12 : 0), S(t, w, up)), { group: 5, step: 4 });
  for (const s of pair) {
    p.orb(at(32 + s * 2.9, 35.2, 12), [1.9, 1.6, 1.8], R, S, { group: 5 });
    p.orb(at(32 + s * 1.8, 36.6, 14), [1, 0.7, 1], D, black, { group: 6 });
  }
  // der Mund: aufgerissen, zwei Reihen Zähne, abgebrochen und lückig
  p.orb(at(32, 43.4, 7.4), [8.8, 4.2, 3.4], D, black, { group: 7 });
  p.path([at(22.6, 42.6, 7), at(26, 39.6, 9.4), at(32, 38.8, 11), at(38, 39.6, 9.4), at(41.4, 42.6, 7)], [1, 1], R, S, { group: 8, step: 3 });
  p.path([at(22.6, 43.4, 7), at(26, 47.2, 9), at(32, 48.2, 10.4), at(38, 47.2, 9), at(41.4, 43.4, 7)], [1.3, 1.3], R, S, { group: 8, step: 3 });
  for (let i = 0; i < 5; i++) {
    const u = i - 2,
      z = 11 - Math.abs(u) * 0.7;
    if (i !== 3) p.slab(at(32 + u * 2.7, 42 + u * u * 0.12, z), [1.12, 1.7, 0.6], R, (t) => R[t.x > 0.4 ? 3 : t.y > 0.9 ? 3 : 5], { group: 20 + i });
    if (i !== 1) p.slab(at(32 + u * 2.6, 45.8 - u * u * 0.16, z), [1.08, 1.3, 0.6], R, (t) => R[t.x > 0.4 ? 2 : t.y < -0.6 ? 3 : 4], { group: 30 + i });
  }
  return davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 3, dy: 3, k: 0.6 });
}

// ---------------------------------------------------------------- Die Kolosse

/**
 * Der Koloss: ein Riesengesicht, aus der Felswand gehauen, vier Kacheln breit und fünf hoch (Reihe 0 ist die oberste). Aus seinem Maul
 * stürzt Wasser (kind 0) oder Glut (kind 1) – die beiden mittleren Kacheln der untersten Reihe ersetzt die Arena durch den strömenden
 * Fall. Das Bild ist spiegelgleich, damit es von jeder Seite stimmt. Gemessen wird in groben Bildpunkten (128 × 160), gezeichnet in feinen.
 */
function koloss(kind: number): Pix {
  const W = FEIN * 4,
    H = FEIN * 5;
  const R = kind ? GLUTROCK : KLROCK;
  const G = kind ? [HEAT[1], HEAT[3], HEAT[5], HEAT[6]] : SPORE;
  const TOOTH = kind ? ramp('#251915', '#3d2c25', '#5d4636', '#86694f', '#b29472', '#d3b993') : ramp('#1e2b2f', '#34464a', '#52666a', '#7b9092', '#a9bcb9', '#cfdcd6');
  const seed = kind ? 2420 : 2400;
  const rock = kind ? glutfels(seed, 0) : klammfels(seed, 0.14);
  const fall = kind ? glutfall() : wasserfall();
  const sm = (t: number): number => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const ridge = (d: number, w: number): number => sm(1 - Math.abs(d) / w);
  /** Oberkante des Mauls: ein flacher Bogen */
  const lip = (ax: number): number => 101 + (ax / 32) ** 2 * 13;
  const brow = (ax: number): number => 50 - clamp((ax - 6) / 40, 0, 1) * 9;
  const n = (x: number, y: number, s: number, k: number): number => cloud(x / s, y / s, 0, seed + k) - 0.5;
  /** wie weit der Fels vorsteht; ax = Abstand von der Mitte, y von oben */
  const height = (ax: number, y: number): number => {
    const e = (ax / 58) ** 2 + ((y - 78) / 86) ** 2;
    let h = e < 1 ? 9 * Math.sqrt(1 - e) : -2;
    // Stirnwulst: fällt zur Mitte hin ab – der Koloss blickt finster. Darüber drei Falten, zwischen den Brauen zwei steile
    if (ax > 3 && ax < 52) h += 6 * ridge(y - brow(ax), 7) * sm((52 - ax) / 6);
    if (ax < 46 && y < 44) for (let k = 0; k < 3; k++) {
      const fy = brow(ax) - 9 - k * 6.4 + 1.6 * Math.sin(ax * 0.14 + k);
      h += (0.9 * ridge(y - fy + 1.5, 1.7) - 1.7 * ridge(y - fy, 1.3)) * sm((44 - k * 6 - ax) / 9);
    }
    h -= 2 * ridge(ax - 3.4 - (y - 46) * 0.12, 1.3) * sm((y - 36) / 6) * sm((58 - y) / 5);
    // Augenhöhle, darin Ober- und Unterlid, darunter der Tränensack
    const ex = ax - 24,
      ey = y - 60 + ex * 0.12;
    const d = (ex / 12.5) ** 2 + (ey / 7.5) ** 2;
    if (d < 1) h -= 10 * sm(1 - d);
    if (Math.abs(ex) < 12) {
      const bow = Math.sqrt(1 - (ex / 12) ** 2);
      h += 3.4 * ridge(ey + 1.2 + 4.4 * bow, 1.6) * sm(bow * 2);
      h += 2.6 * ridge(ey - 0.8 - 4.2 * bow, 1.4) * sm(bow * 2);
      h -= 1.6 * ridge(ey - 4 - 6 * bow, 1.2) * sm(bow * 1.6);
    }
    // Krähenfüße
    if (ax > 35 && ax < 50) for (const k of [-1, 0, 1]) h -= 1.5 * ridge(y - 59 - k * (2 + (ax - 35) * 0.42), 0.9) * sm((50 - ax) / 6) * sm((ax - 35) / 3);
    // Nase: Rücken mit Höcker, Flügel, Nüstern
    if (y > 46 && y < 98) {
      const t = (y - 46) / 51;
      h += (4 + t * 8 + 1.4 * ridge(y - 66, 8)) * sm(1 - ax / (3.5 + t * 8)) * sm((97 - y) / 5);
      h += 4.4 * sm(1 - Math.hypot((ax - 9.4) / 4.6, (y - 91) / 5.6));
      h -= 1.8 * ridge(Math.hypot(ax - 9, y - 91) - 5.4, 1) * (ax > 9 ? 1 : 0);
      // Runzeln quer über die Nasenwurzel
      if (y < 62) h -= 1.3 * ridge(((y - 47) % 4.6) - 2.3, 1) * sm((7 - ax) / 3);
    }
    const nose = Math.hypot(ax - 5.7, (y - 94) * 1.25);
    if (nose < 3.4) h -= 6 * sm(1 - nose / 3.4);
    // Jochbein, darunter fällt die Wange ein
    h += 4.8 * sm(1 - Math.hypot((ax - 36) / 15, (y - 82) / 11));
    h -= 3 * sm(1 - Math.hypot((ax - 40) / 9, (y - 98) / 10));
    // Falte vom Nasenflügel um den Mund
    if (y > 88 && y < 128) h -= 2.4 * ridge(ax - 14 - (y - 88) * 0.72 + ((y - 88) / 13) ** 2, 1.7) * sm((y - 87) / 5) * sm((112 - y) / 8);
    // Oberlippe: ein Wulst über dem Maul, senkrecht gerissen
    if (ax < 40) {
      const u = y - (lip(Math.min(ax, 34)) - 4.5);
      h += (4.5 - 1.1 * ridge(((ax * 0.31 + 0.1 * Math.sin(y)) % 1) - 0.5, 0.24)) * ridge(u, 5) * sm((40 - ax) / 5);
    }
    // Kiefer neben dem Maul
    if (ax >= 32 && ax < 47 && y > 106) h += 3.5 * ridge(ax - 39, 8);
    // der Fels selbst: Buckel, Meißelspuren, Poren
    h += n(ax, y, 15, 1) * 3.4 + n(ax, y, 6, 2) * 1.9 + n(ax, y * 1.6, 2.2, 3) * 0.8;
    return h;
  };
  const N = W / 2;
  // erst das Höhenfeld, dann das Licht: wer tiefer liegt als seine Umgebung, bekommt weniger ab
  const hs = new Float32Array(N * H);
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < N; X++) hs[Y * N + X] = height((N - 0.5 - X) / 2, (Y + 0.5) / 2);
  const hat = (X: number, Y: number): number => hs[clamp(Y, 0, H - 1) * N + (X >= N ? 2 * N - 1 - X : Math.max(0, X))];
  const soft = (X: number, Y: number): number => {
    let s = 0;
    for (let k = 0; k < 12; k++) s += hat(X + Math.round(Math.cos(k * 0.524) * (k & 1 ? 7 : 4)), Y + Math.round(Math.sin(k * 0.524) * (k & 1 ? 7 : 4)));
    return s / 12;
  };
  const p = new Pix(W, H);
  const take = (q: Pix, X: number, Y: number): void => p.d.set(q.d.subarray(((Y % FEIN) * FEIN + (X % FEIN)) * 4, ((Y % FEIN) * FEIN + (X % FEIN)) * 4 + 4), (Y * W + X) * 4);
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < N; X++) {
    const ax = (N - 0.5 - X) / 2,
      y = (Y + 0.5) / 2;
    const e = (ax / 58) ** 2 + ((y - 78) / 86) ** 2;
    if (ax < 32 && y > lip(ax)) {
      // das Maul: finster, unten quillt der Fall hervor
      if (Y >= H - FEIN) {
        take(fall, X, Y);
        if (kind) p.d[(Y * W + X) * 4 + 3] = GLUTFLUSS;
      } else if (Y >= H - FEIN - 5 - 2 * cloud(X / 5, 0, 0, seed)) {
        const u = cloud(X / 2.4, Y / 3, 0, seed + 7);
        p.set(X, Y, kind ? HEAT[u > 0.6 ? 6 : u > 0.36 ? 5 : 4] : u > 0.62 ? FOAM_HI : u > 0.4 ? FOAM : AQUA[5]);
      } else if (y < lip(ax) + 2) p.set(X, Y, R[0]);
      else {
        // Schlund: nach unten hin wirft der Fall sein Licht herauf, in Rippen wie ein Gaumen
        const t = (y - 101) / (H / 2 - TILE - 101) + 0.16 * Math.sin((y - (ax / 32) ** 2 * 9) * 1.3) + 0.2 * n(ax, y, 4, 8);
        p.set(X, Y, kind ? (t > 0.86 ? HEAT[2] : t > 0.68 ? HEAT[1] : t > 0.48 ? HEAT[0] : t > 0.24 ? CRUST[1] : CRUST[0]) : t > 0.86 ? AQUA[2] : t > 0.62 ? AQUA[1] : t > 0.32 ? AQUA[0] : 0x04090b);
      }
      continue;
    }
    if (e >= 1.07) {
      take(rock, X, Y);
      continue;
    }
    if (e >= 1) {
      p.set(X, Y, R[e > 1.04 ? 1 : 0]);
      continue;
    }
    const h = hat(X, Y);
    const gy = hat(X, Y + 1) - hat(X, Y - 1),
      gx = hat(X + 1, Y) - hat(X - 1, Y);
    // Licht von oben; steile Flanken (Nase, Wangen) und alles, was tiefer liegt, im Schatten
    let l = 0.42 + clamp(gy, -2.4, 2.4) * 0.2 - Math.min(2.4, Math.abs(gx)) * 0.08 + clamp(h - soft(X, Y), -2.4, 1.6) * 0.11 + (h - 6) * 0.02;
    // Schichtfugen laufen quer über das Gesicht: die Kante darunter fängt Licht
    const f = ((((y / 160) * 15 + n(ax, y * 0.4, 30, 5) * 0.7) % 1) + 1) % 1;
    if (f < 0.055) l -= 0.17;
    else if (f < 0.11) l += 0.07;
    const c = ax < 46 && y > 104 ? 0 : crack([ax * 2, y * 2, 0], seed + 11, 34, 1.5, 0.012);
    if (c > 0) l -= c > 1 ? 0.34 : 0.2;
    else if (c < 0) l += 0.08;
    let col = R[clamp(Math.floor(l * 6 + n(ax, y, 1.4, 6) * 0.7), 0, 5)];
    if (kind) {
      if (c > 1 && n(ax, y, 12, 9) > 0.04) col = HEAT[1];
      // von unten her glüht die Glut die Unterseiten an
      else if (gy < -0.7 && y > 30 && n(ax, y, 3, 10) > -0.22) col = gy < -1.4 ? 0x8a3312 : gy < -1 ? 0x5c2210 : 0x431a10;
    } else {
      // Moos sitzt in Polstern auf allem, was nach oben schaut, und hängt in Bärten darunter
      const m = clamp(gy, -0.6, 2) * 0.36 + n(ax, y, 5, 12) * 0.9 + n(ax * 2.4, y * 0.6, 3, 13) * 0.34;
      if (e > 0.97) col = R[Math.min(2, R.indexOf(col))];
      else if (m > 0.42) col = KLAMMOOS[m > 0.78 ? 4 : m > 0.62 ? 3 : m > 0.5 ? 2 : 1];
      else if (m > 0.37) col = KLAMMOOS[0];
    }
    p.set(X, Y, col);
  }
  // ---- Augen: tief in den Höhlen glimmt es; ein Ring, Strahlen darin, das Lid schneidet sie oben an
  for (let Y = 104; Y < 142; Y++) for (let X = 58; X < 102; X++) {
    const x = (X + 0.5) / 2 - 40,
      y = (Y + 0.5) / 2 - 61.4;
    const d = Math.hypot(x / 6, y / 4);
    if (y < -2.6 - x * 0.1) continue;
    if (d < 1) {
      const a = Math.atan2(y * 1.5, x);
      const k = d + 0.13 * Math.sin(a * 9 + 2 * Math.sin(a * 4));
      p.set(X, Y, G[d < 0.26 ? 3 : k < 0.52 ? 2 : k < 0.86 ? 1 : 0]);
    } else if (d < 1.24) p.set(X, Y, R[0]);
  }
  // ---- Tränen: aus den Augen rinnt es über die Wangen, in Fäden, die Tropfen ziehen
  for (const [x0, y0, y1, w] of [[80, 132, 205, 2], [73, 128, 168, 1], [87, 131, 156, 1]]) {
    for (let Y = y0; Y < y1; Y++) {
      const t = (Y - y0) / (y1 - y0);
      const x = Math.round(x0 - 5 * t * (w - 1) + 2.4 * (cloud(Y / 13, x0, 0, seed) - 0.5));
      const bead = (Y * 0.09 + cloud(x0, 3, 0, seed)) % 1;
      if (w === 2) {
        p.set(x - 1, Y, R[0]);
        p.set(x + 2, Y, R[0]);
        p.set(x, Y, G[bead < 0.2 ? 2 : 1]);
        p.set(x + 1, Y, G[bead < 0.12 ? 3 : bead < 0.3 ? 1 : 0]);
      } else if (cloud(Y / 6, x0, 1, seed) > 0.34) p.set(x, Y, G[bead < 0.14 ? 1 : 0]);
    }
  }
  // ---- Zähne: Hauer, die von der Oberlippe ins Maul ragen; gefurcht, angelaufen, an der Wurzel im Schatten
  for (const [tx, tw, tl, bent] of [[5, 8.4, 15, 0.6], [15, 9.4, 22, -1.4], [25.5, 8.4, 12, -1]]) for (let X = N - 64; X < N; X++) {
    const ax = (N - 0.5 - X) / 2;
    for (let Y = Math.floor(lip(ax) * 2) - 3; Y < H - FEIN; Y++) {
      const y = (Y + 0.5) / 2;
      const t = (y - lip(tx)) / tl;
      if (t > 1) break;
      const c = tx + bent * Math.max(0, t) ** 2;
      const k = (ax - c) / ((tw / 2) * Math.sqrt(1 - Math.max(0, t) ** 1.5));
      if (Math.abs(k) >= 1) continue;
      let q = 4.6 - 3.4 * Math.abs(k + 0.12) ** 1.5 - (t < 0.12 ? 1.6 : t < 0.24 ? 0.7 : 0);
      // Furchen längs, braune Ringe quer
      if (Math.abs(((k * 2.2 + 0.7) % 1) - 0.5) < 0.12) q -= 0.8;
      if (cloud(ax / 3, y / 1.6, 0, seed + 20) > 0.68) q -= 0.8;
      p.set(X, Y, TOOTH[clamp(Math.round(q), 0, 5)]);
    }
  }
  // ---- spiegeln
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < N; X++) p.d.copyWithin((Y * W + (W - 1 - X)) * 4, (Y * W + X) * 4, (Y * W + X) * 4 + 4);
  // ---- das Zeichen auf der Stirn: gemeißelt, in der Kerbe glimmt es
  const strich = (X: number, Y: number): number => {
    let d = 99;
    for (const [ax, ay, bx, by] of ZEICHEN[2]) {
      const px = 116 + ax * 4,
        py = 29 + ay * 4,
        dx = (bx - ax) * 4,
        dy = (by - ay) * 4;
      const t = clamp(((X - px) * dx + (Y - py) * dy) / (dx * dx + dy * dy), 0, 1);
      // zu den Enden hin läuft der Schnitt schmal aus
      d = Math.min(d, Math.hypot(X - px - dx * t, Y - py - dy * t) + (t > 0.85 || t < 0.15 ? 0.6 : 0));
    }
    return d + (cloud(X / 2.2, Y / 2.2, 0, seed + 21) - 0.5) * 0.9;
  };
  for (let Y = 24; Y < 68; Y++) for (let X = 110; X < 146; X++) {
    const d = strich(X + 0.5, Y + 0.5);
    if (d < 2.3) p.set(X, Y, G[d < 0.7 ? 2 : d < 1.5 ? 1 : 0]);
    else if (d < 3.6) p.set(X, Y, R[strich(X + 1.5, Y + 1.5) < d ? 0 : 4]);
  }
  return p;
}

export const klammFein: Fein = {
  [T.KL_MASK]: () => maske(2237, [CYAN, FOAM_HI], STONE, DARK),
  [T.KL_MASK_G]: () => maske(2238, [GHOST, GHOST_HI], CRYPT, CRYPT, KLAMMOOS),
  ...tafelbild(T.KL_FACE, 4, 5, () => koloss(0)),
  ...tafelbild(T.KL_GLUTFACE, 4, 5, () => koloss(1)),
};
