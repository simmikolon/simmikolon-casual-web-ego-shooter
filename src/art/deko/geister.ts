// Die Tiere, die aus dem erwachten Relikt fahren (Stufe IV): der Hirsch steckt als Schädel im Kugelblitz, der Widder rennt aus der Explosion,
// die Kobra löst sich aus dem Plasma. Es sind Geister: dunkel und durchscheinend, der Umriss brennt, und unter der Haut glimmen die Knochen.
// Gezeigt werden sie von weapons/orbs.ts, rams.ts und serpents.ts.
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { clamp } from '../../core/util';
import { Bildwerk, cell, cloud, plate, TAU, type Deko, type Skin, type V3 } from './werkzeug';

/** Bilder je Umlauf */
export const GEIST = 4;

/** Töne eines Geists: vom Dunkel seines Leibs bis zum Licht; die letzten beiden leuchten */
const toene = (...c: string[]): Col[] => c.map((s, i) => (i > c.length - 3 ? emi(s) : hex(s)));
const BLITZ = toene('#050b18', '#0a2036', '#114468', '#1f7ea8', '#4cc8f0', '#c8f6ff'),
  GLUT = [...ramp('#120804', '#2c1207', '#5a270a', '#a4560e', '#e8941c'), emi('#ffe08a')],
  GIFT = toene('#12041a', '#2c0a34', '#5a145c', '#a02a98', '#f060d8', '#ffd8fa');
/** Die Hörner des Widders: Bein, von innen angeleuchtet */
const HORN = ramp('#1c0c06', '#5a3010', '#a8682a', '#e0b060', '#fff0c0');
/** Der Schädel im Kugelblitz leuchtet nicht selbst, sonst ginge er im Schein unter */
const BEIN = ramp('#02060e', '#0c2c42', '#1c5f80', '#3f9cc0', '#86d2ec', '#d6f6ff');

/** Geisterhaut: in der Mitte dunkel, zum Rand hin brennt sie; `mehr` = was darauf zu sehen ist (Rippen, Schuppen), in Tönen */
const haut = (R: Col[], seed: number, f: number, mehr: (w: V3, s: { f: number; t: number }) => number = () => 0): Skin => (s, w) => {
  const n = cloud(w[0] / 3.4 + 20, w[1] / 3.4 + 20 - f * 1.5, w[2] / 3.4 + 20, seed);
  const q = (1 - s.f) ** 1.7 * 5.4 + (n - 0.5) * 2.2 + mehr(w, s) + s.l * 1.1;
  return R[clamp(Math.round(q), 0, 5)];
};

// ---------------------------------------------------------------- Kugelblitz

/** Der Kugelblitz: in einer Hülle aus Entladungen steht der Schädel eines Hirschs, und sein Geweih ist aus Blitzen */
function kugelblitz(f: number): Pix {
  const N = 68,
    M = N / 2,
    p = new Pix(N, N);
  const ph = (f / GEIST) * TAU;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x + 0.5 - M,
      Y = y + 0.5 - M,
      d = Math.hypot(X, Y),
      a = Math.atan2(Y, X);
    const R = 27 + 1.3 * Math.sin(a * 3 + ph) + 1.1 * Math.sin(a * 7 - ph * 2) + (cloud(Math.cos(a) * 5 + 9, Math.sin(a) * 5 + 9 + f * 3, 0, 902) - 0.5) * 4;
    if (d > R) continue;
    // die Hülle: ein dünner heller Rand, dahinter wird sie schnell dunkel und reißt auf
    const rand = R - d,
      n = cloud(X / 5 + 20 + Math.cos(ph), Y / 5 + 20 + Math.sin(ph), 0, 901);
    if (rand < 1.3) p.set(x, y, BLITZ[n > 0.42 ? 5 : 4]);
    else if (rand < 3) p.set(x, y, BLITZ[n > 0.5 ? 4 : 3]);
    else if (n < 0.62 - rand * 0.012) p.set(x, y, BLITZ[clamp(Math.round(2.6 - rand * 0.16 + (n - 0.3) * 3), 0, 2)]);
  }
  // das Geweih: die Stange schwingt nach außen und oben, vier Sprossen stehen darauf. Von Bild zu Bild zuckt es
  const strich = (P: number[][], dick: boolean, s: number): void => {
    const Q = P.map(([x, y], i) => [x + (i ? (cell(i, s, f, 905) - 0.5) * 2.6 : 0), y + (i ? (cell(i, s, f, 906) - 0.5) * 2.6 : 0)]);
    for (let i = 0; i + 1 < Q.length; i++) {
      if (dick) p.line(Q[i][0], Q[i][1] + 1, Q[i + 1][0], Q[i + 1][1] + 1, BLITZ[4]);
      p.line(Q[i][0], Q[i][1], Q[i + 1][0], Q[i + 1][1], BLITZ[5]);
    }
  };
  for (const s of [-1, 1]) {
    const at = (x: number, y: number): number[] => [M + s * x - (s > 0 ? 1 : 0), M + y];
    strich([at(4, -10), at(8, -12), at(13, -13), at(18, -17), at(20, -23), at(17, -29)], true, 3 + s);
    strich([at(7, -12), at(6, -17), at(8, -21)], false, 13 + s);
    strich([at(12, -13), at(11, -19), at(13, -24), at(11, -28)], false, 23 + s);
    strich([at(17, -16), at(23, -17), at(25, -21)], false, 33 + s);
  }
  // Entladungen, die vom Schädel zur Hülle schlagen
  for (let k = 0; k < 3; k++) {
    let a = 0.5 + k * 1.05 + cell(k, f, 0, 904) * 0.7,
      x = M + Math.cos(a) * 6,
      y = M + 4 + Math.sin(a) * 6;
    for (let i = 0; i < 15; i++) {
      // (alle paar Punkte ein Knick, dazwischen gerade)
      if (i % 3 === 0) a += (cell(i, 40 + k, f, 903) - 0.5) * 1.5;
      x += Math.cos(a);
      y += Math.sin(a);
      p.set(x, y, BLITZ[5]);
    }
  }
  // der Schädel, von vorn: breite Stirn, lange schmale Schnauze
  for (let y = -12; y <= 15; y++) for (let x = -9; x <= 9; x++) {
    const t = (y + 12) / 27;
    const b = t < 0.32 ? 6.6 + 2.2 * Math.sin((t / 0.32) * 2.2) : 8.2 - 5 * Math.min(1, (t - 0.32) / 0.4) + (t > 0.8 ? 0.9 : 0);
    const e = Math.abs(x + 0.5) / b;
    if (e > 1) continue;
    let q = 4.9 - e * 1.4 - (x > 0 ? 0.6 : 0) - t * 0.5;
    // Augen, Nase, die Naht über der Stirn
    if (Math.hypot((Math.abs(x + 0.5) - 4.7) / 2.5, (y + 2.2) / 2.7) < 1) q = 0;
    else if (Math.hypot((Math.abs(x + 0.5) - 4.7) / 3.5, (y + 2.2) / 3.7) < 1) q -= 1.4;
    if (t > 0.72 && t < 0.92 && Math.abs(x + 0.5) > 0.6 && Math.abs(x + 0.5) < 2.2) q = 0;
    if (Math.abs(x + 0.5) < 0.6 && t < 0.4) q -= 1.4;
    if (e > 0.82) q -= 1;
    p.set(M + x, M + y, BEIN[clamp(Math.round(q), 0, 5)]);
  }
  for (const s of [-1, 1]) p.set(M + (s < 0 ? -5 : 4), M - 2, BLITZ[5]);
  return p;
}

// ---------------------------------------------------------------- Widder

/** Der Widder im Galopp, von hinten: über der Kruppe stehen die gerollten Hörner, Funken sprühen aus der Mähne */
function widder(f: number): Pix {
  const b = new Bildwerk();
  const ph = (f / GEIST) * TAU,
    hub = 2.4 * Math.abs(Math.sin(ph / 2 + 0.4));
  const W = (x: number, y: number, z: number): V3 => [x, y + hub + z * -0.1 * Math.sin(ph), z];
  // (die Rippen glimmen durch, über den Rücken läuft das Rückgrat)
  const leib = haut(GLUT, 911, f, (w) => (Math.sin(w[2] * 1.05) > 0.45 && Math.abs(w[0]) > 4 ? 1.5 : 0) + (Math.abs(w[0]) < 1.3 && w[1] > 33 + hub ? 2.4 : 0));
  b.orb(W(0, 27, -8), [12.4, 11.4, 17], GLUT, leib, { group: 1 });
  b.orb(W(-4.6, 26, 7), [8, 9.6, 8.4], GLUT, leib, { group: 1 });
  b.orb(W(4.6, 26, 7), [8, 9.6, 8.4], GLUT, leib, { group: 1 });
  b.path([W(0, 34, 12), W(0, 31, 16), W(0, 26, 17)], [2.6, 1.4], GLUT, leib, { group: 1 });
  b.path([W(0, 32, -16), W(0, 40, -22), W(0, 44, -26)], [9, 7], GLUT, leib, { group: 2 });
  b.orb(W(0, 46, -29), [7.4, 7.2, 8], GLUT, leib, { group: 2 });
  // die Beine: hinten stößt es sich ab, vorn greift es aus
  const bein = (s: number, z: number, v: number): void => {
    const a = Math.sin(ph + v) * 9,
      hoch = Math.max(0, Math.cos(ph + v)) * 8;
    const huf: V3 = [s * 9.4, 2.4 + hoch, z + a];
    b.path([W(s * 8, 23, z), [s * 10.4, 15 + hoch * 0.5, z + a * 0.3 + (z > 0 ? 4 : -2)], [s * 9.2, 8 + hoch, z + a * 0.8], huf], (t) => 4.6 - 2.6 * t, GLUT, haut(GLUT, 912, f, (_, q) => (Math.abs(q.t - 0.5) < 0.2 ? 0.6 : 0)), { group: 4 + s + (z > 0 ? 0 : 5) });
    b.orb(huf, [2.7, 2.2, 3], GLUT, () => GLUT[4], { group: 4 + s + (z > 0 ? 0 : 5) });
  };
  bein(-1, 9, 0);
  bein(1, 9, 0.9);
  bein(-1, -18, 2.6);
  bein(1, -18, 3.5);
  // die Hörner: gerollt, mit Wülsten; innen glüht es
  for (const s of [-1, 1]) {
    const P: V3[] = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22,
        w = 2.1 - t * 7.4,
        R = 10.6 * (1 - 0.62 * t);
      P.push(W(s * (13.4 + Math.cos(w) * R * 0.98 + t * 2.4), 45.5 + Math.sin(w) * R, -27 + t * 9));
    }
    b.path(P, (t) => 4.5 * (1 - 0.72 * t), GLUT, (q, w) => {
      const wulst = Math.sin(Math.atan2(w[1] - 45.5 - hub, (w[0] - s * 14) * s) * 11);
      return HORN[clamp(Math.round(1.2 + q.l * 2.6 + (wulst > 0.35 ? 1 : wulst < -0.6 ? -1.6 : 0)), 0, 4)];
    }, { group: 20 + s, step: 1 });
  }
  // (ein wenig von der Seite: So sieht man Flanke, Läufe und beide Hörner)
  const p = plate(b, 84, 72, { ay: 70, yaw: -26, tilt: 7 });
  // die Mähne brennt: Zungen wehen nach oben weg
  for (let k = 0; k < 34; k++) {
    const t = (cell(k, 1, 0, 914) + f / GEIST) % 1,
      x = 38 + (cell(k, 2, 0, 914) - 0.5) * 22,
      y = 30 - hub - t * 27;
    for (let i = 0; i < 6 * (1 - t); i++) if (!p.has(Math.floor(x), Math.floor(y + i))) p.set(x + Math.sin(t * 8 + k) * 1.5, y + i, GLUT[t < 0.35 ? 5 : t < 0.7 ? 4 : 3]);
  }
  return p;
}

// ---------------------------------------------------------------- Kobra

/** Ihr Kopf vor dem gespreizten Schild; blick: 0 = von vorn, 1 = von der Seite (nach rechts), 2 = von hinten */
function kobra(blick: number, f: number): Pix {
  const b = new Bildwerk();
  const zuck = f & 1 ? 1 : 0;
  // Schuppen in versetzten Reihen; hinten auf dem Schild die Brille
  const schuppen: Skin = haut(GIFT, 921, f, (w) => {
    const r = Math.floor(w[1] / 2.2),
      c = Math.floor(w[0] / 2.4 + (r & 1) * 0.5);
    return (r + c) & 1 ? 0.7 : -0.5;
  });
  const schild: Skin = (s, w, up) => {
    const x = Math.abs(w[0]),
      y = w[1];
    if (blick === 2) {
      const e = Math.hypot(x - 5.4, (y - 17) * 0.9);
      if ((e > 1.9 && e < 3.6) || (Math.hypot(x, y - 12) < 6 && Math.hypot(x, y - 12) > 4.6 && y < 13)) return GIFT[5];
      if (e < 1.9) return GIFT[0];
    } else if (x < 4.4 && y < 19) return GIFT[clamp(Math.round((Math.floor(y / 1.7) & 1 ? 3.4 : 2) - x * 0.25 + s.l), 0, 4)];
    return schuppen(s, w, up);
  };
  if (blick === 1) {
    b.path([[-6, 0, 0], [-5, 8, 0], [-2, 16, 0], [0, 23, 0]], (t) => 4 + 2.4 * Math.sin(t * Math.PI), GIFT, schild, { group: 1 });
    b.orb([-2.4, 14, 0], [4.6, 9.5, 11], GIFT, schuppen, { group: 1 });
    b.orb([4.5, 25.5, 0], [7.6, 3.9, 5], GIFT, schuppen, { group: 2 });
    b.orb([0, 25, 0], [5, 4.6, 5.4], GIFT, schuppen, { group: 2 });
    b.path([[1, 21.4 - zuck, 0], [6, 20.4 - zuck, 0], [10, 20.8 - zuck, 0]], [2.2, 1.3], GIFT, schuppen, { group: 3 });
  } else {
    b.orb([0, 14, -2], [13.4, 11.4, 3.4], GIFT, schild, { group: 1 });
    b.path([[0, 0, 0], [0, 8, 0], [0, 18, 0]], [5, 5], GIFT, schild, { group: 1 });
    b.orb([0, 25, 1], [6.4, 4.6, 7], GIFT, schuppen, { group: 2 });
    if (blick === 0) b.orb([0, 23.4, 6], [4.6, 3, 4], GIFT, schuppen, { group: 2 });
  }
  const p = plate(b, 44, 36, { ax: 22, ay: 34 });
  const zahn = (x: number, y: number): void => {
    for (let i = 0; i < 4; i++) p.set(x, y + i, GIFT[5]);
  };
  if (blick === 1) {
    zahn(31, 12);
    zahn(28, 12);
    p.rect(26, 7, 3, 2, GIFT[5]);
    // die Zunge
    if (zuck) for (const [x, y] of [[34, 13], [35, 13], [36, 13], [37, 14], [38, 14], [39, 13], [39, 15]]) p.set(x, y, GIFT[4]);
  } else if (blick === 0) {
    for (const s of [-1, 1]) {
      p.rect(22 + s * 3 - 1, 8, 2, 2, GIFT[5]);
      p.set(22 + s * 3 + (s > 0 ? -1 : 0), 7, GIFT[0]);
      zahn(22 + s * 3, 13);
    }
    p.rect(19, 13, 6, 3, GIFT[0]);
    for (const s of [-1, 1]) zahn(22 + s * 3 - (s > 0 ? 1 : 0), 13);
    if (zuck) for (let i = 0; i < 4; i++) p.set(21 + (i & 1), 16 + i, GIFT[4]);
  }
  return p;
}

/** Ein Glied ihres Leibs: rund, oben Schuppen im Zickzack, unten hell; 0 und 1 wechseln sich ab */
function glied(k: number): Pix {
  const N = 20,
    p = new Pix(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = (x + 0.5 - N / 2) / 9,
      Y = (y + 0.5 - N / 2) / 9,
      d = Math.hypot(X, Y);
    if (d > 1) continue;
    const z = Math.sqrt(1 - d * d);
    const l = -X * 0.4 - Y * 0.6 + z * 0.5;
    const muster = (Math.floor(x / 2.5) + Math.floor(y / 2.5)) & 1;
    let q = 1.1 + l * 1.7 + (muster ? 0.6 : -0.5) + (1 - z) ** 2 * 3.4;
    // der Rücken: ein helles Band, jedes zweite Glied breiter
    if (Y < -0.1 && Math.abs(X) < (k ? 0.5 : 0.26) * (1 + Y)) q = 4.2;
    p.set(x, y, GIFT[clamp(Math.round(q), 0, 5)]);
  }
  return p;
}

const reihe = (name: string, make: (f: number) => Pix, n = GEIST): Deko => Object.fromEntries(Array.from({ length: n }, (_, f) => [name + f, () => make(f)]));

export const geisterDeko: Deko = {
  ...reihe('g_blitz', kugelblitz),
  ...reihe('g_widder', widder),
  ...reihe('g_kobra_v', (f) => kobra(0, f), 2),
  ...reihe('g_kobra_s', (f) => kobra(1, f), 2),
  ...reihe('g_kobra_h', (f) => kobra(2, f), 2),
  ...reihe('g_glied', glied, 2),
};
