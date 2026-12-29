// Die Totenmaske des ersten Aschekönigs über dem Tor zur Halle: ein Bild aus MASK_W × MASK_H Kacheln.
import { Pix, emi, hex, ramp, type Col } from '../../../gfx/pix';
import { clamp, mulberry32 } from '../../../core/util';
import { cloud, zig } from '../../deko/werkzeug';
import { Relief } from '../../relief';
import { HEAT } from '../common';
import { MASK_H, MASK_W, T, TILE } from '../ids';
import { BRASS, KING, KING_WARM } from '../koenige';
import { dunkler, tafelbild, type Fein } from './werk';

const ICE = ['#0a3a4e', '#0f5a74', '#22a8c8', '#8ff2ff'].map((c) => emi(c));
const GLUT = [HEAT[0], HEAT[1], HEAT[3], HEAT[5]];
const PITCH = hex('#0a0608');
const ZAHN = ramp('#2c2018', '#5a4634', '#8c7658', '#c0aa80', '#e2d2a8');

/**
 * Zwölf Schritt breit und zehn hoch: sein Mund ist das Tor zur Halle, aus den Augen stürzt die Glut (die beiden Fälle sind eigene Zellen –
 * hier endet das Bild am unteren Lid). Gemeißelt wird in 32steln eines Schritts, gerechnet doppelt so fein.
 */
function totenmaske(): Pix {
  const W = MASK_W * TILE,
    H = MASK_H * TILE,
    C = W / 2;
  const m = new Relief(W, H, 0, 2);
  // linke Hälfte; mirror() setzt die rechte dazu. X zählt von der Mitte nach außen
  const X = (d: number): number => C - d;
  /** eine Kerbe entlang einer Linie y = f(d), von d0 bis d1, an den Enden flach */
  const kerbe = (d0: number, d1: number, f: (d: number) => number, wide: number, deep: number): void => {
    m.add(X(d1), 0, X(d0), H, (x, y) => {
      const d = C - x,
        q = Math.abs(y - f(d)) / wide;
      if (q > 1) return 0;
      const u = (d - d0) / (d1 - d0);
      return -deep * (1 - q * q) * Math.min(1, Math.min(u, 1 - u) * 5);
    });
  };
  // ---- das Kopftuch fällt in Falten bis auf die Schultern, in jeder Falte laufen zwei Webkanten
  m.poly([[X(150), 60], [X(0), 60], [X(0), H], [X(184), H], [X(186), 190], [X(172), 110]], 16, 7);
  m.add(0, 60, C, H, (x, y) => {
    const d = C - x;
    if (d <= 110) return 0;
    const a = (y + d * 0.45) * 0.42;
    return Math.sin(a) * 2.6 - (Math.abs(Math.sin(a * 0.5 + 0.55)) < 0.1 ? 0.8 : 0) + 0.3 * Math.sin(a * 4);
  });
  // ---- Gesicht: Schädel, Wangen, Kinn; eingefallen, wo kein Fleisch mehr ist
  m.ball(C, 160, 132, 150, 62, 48);
  m.ball(X(74), 186, 44, 34, 66, 26);
  m.ball(X(30), 70, 70, 34, 58, 18);
  m.dent(X(98), 222, 34, 26, 9);
  // Falten der Stirn, unter dem Reif hervor nach innen gezogen
  for (let j = 0; j < 3; j++) kerbe(6, 96 - j * 10, (d) => 66 + j * 6.4 + Math.abs(d - 50) * 0.1 + 0.9 * Math.sin(d * 0.13 + j * 2), 1.5, 2.4);
  // Brauenwulst, nach innen gesenkt: er zürnt; die Haare sind einzeln eingehauen
  m.rod(X(16), 104, X(64), 84, 13, 15, 80, 78).rod(X(64), 84, X(116), 98, 15, 8, 78, 62);
  m.add(X(118), 66, X(12), 120, (x, y) => {
    const d = C - x,
      mid = d < 64 ? 104 - (d - 16) * 0.417 : 84 + (d - 64) * 0.27;
    if (Math.abs(y - mid) > 12 - Math.max(0, d - 70) * 0.1) return 0;
    return 1.1 * Math.min(0.4, Math.sin((d + (y - mid) * (1.1 - d * 0.014)) * 1.15 + Math.sin(d * 0.37)));
  });
  m.rod(X(0), 88, X(0), 112, 11, 12, 74, 84);
  // zwei steile Zornesfalten über der Nasenwurzel
  for (const d0 of [5, 11]) m.add(X(d0 + 3), 74, X(d0 - 3), 104, (x, y) => -2.6 * Math.max(0, 1 - Math.abs(C - x - d0 - (y - 88) * 0.05) / 1.3) * Math.sin(((y - 74) / 30) * Math.PI));
  // ---- Augenhöhlen, darüber das Lid
  m.dent(X(80), 114, 38, 24, 34);
  m.rod(X(46), 112, X(76), 98, 4, 5, 66).rod(X(76), 98, X(114), 116, 5, 4, 66, 60);
  // Krähenfüße und Tränensäcke
  for (let j = 0; j < 4; j++) kerbe(114, 130 - Math.abs(j - 1.5) * 3, (d) => 112 + j * 4 + (d - 114) * (j - 1.4) * 0.42, 1.2, 2);
  for (let j = 0; j < 3; j++) kerbe(48 + j * 3, 112 - j * 5, (d) => 133 + j * 6 - ((d - 80) / 34) ** 2 * (9 - j), 1.5, 2.6 - j * 0.6);
  // ---- Nase: gebrochen, der Rücken gefurcht
  m.rod(X(0), 108, X(0), 196, 9, 19, 84, 104).ball(X(20), 200, 15, 12, 92, 12).ball(C, 204, 18, 13, 104, 13);
  m.dent(X(15), 209, 7, 5, 16);
  for (let j = 0; j < 4; j++) kerbe(-1, 13 + j, (d) => 122 + j * 6.5 - d * d * 0.02 * (j - 0.6), 1.2, 1.8);
  kerbe(9, 32, (d) => 196 - Math.sin(((d - 9) / 23) * Math.PI) * 9, 1.3, 2.2);
  // Falte von der Nase zum Mundwinkel, daneben hängt die Haut
  m.rod(X(34), 192, X(66), 232, 6, 5, 74, 66);
  for (let j = 0; j < 4; j++) kerbe(46 + j * 9, 78 + j * 13, (d) => 176 + j * 5 + (d - 46 - j * 9) * (1 - j * 0.12) + 1.2 * Math.sin(d * 0.3 + j), 1.4, 1.2);
  // ---- Schnurrbart: gedrehte Strähnen über der Lippe
  for (let k = 0; k < 4; k++) m.rod(X(2), 215 + k * 3.4, X(60), 219 + k * 5, 5, 5, 86 - k * 3, 76 - k * 2);
  m.add(X(62), 208, X(0), 240, (x, y) => 0.7 * Math.sin((C - x) * 0.55 + y * 1.5));
  // Oberlippe
  m.rod(X(0), 230, X(62), 234, 5, 5, 74, 68);
  // ---- Bart: Zöpfe links und rechts des Tors, von Ringen gehalten; man sieht die einzelnen Strähnen
  for (let k = 0; k < 5; k++) {
    const d = 104 + k * 15,
      y0 = 226 - k * 17;
    m.rod(X(d - 6), y0, X(d), H + 8, 9, 8.5, 58 - k * 4, 50 - k * 4);
    m.add(X(d + 9), y0, X(d - 9), H, (x, y) => {
      const a = (y + Math.abs(C - x - d) * 1.6) * 0.62;
      return Math.sin(a) * 1.9 + 0.35 * Math.sin(a * 4.2);
    });
    const r = 262 + k * 6;
    m.rod(X(d + 7), r, X(d - 7), r, 4.4, 4.4, 65 - k * 4);
    m.add(X(d + 12), r - 5, X(d - 12), r + 5, (x, y) => (Math.abs(Math.abs(y - r) - 2.2) < 0.5 ? -1.2 : Math.abs(y - r) < 1.8 && zig((C - x) * 0.55) > 0.5 ? 0.9 : 0));
  }
  // ---- Krone: ein breiter Reif, darüber stehende Platten bis an den Rand der Mauer, in jeder ein Schlitz und ein Dorn
  for (let k = 0; k < 7; k++) {
    const d = k * 24;
    m.poly([[X(d + 11), 40], [X(d + 9), -8], [X(d - 9), -8], [X(d - 11), 40]], 66 - k * 2.6, 4);
    m.add(X(d + 9), 0, X(d - 9), 36, (x, y) => {
      const u = Math.abs(C - x - d),
        w = 5.6 - Math.abs(y - 18) * 0.07;
      if (y < 4 || y > 31) return 0;
      if (Math.abs(u - w) < 0.55 || (u < w && (Math.abs(y - 4.5) < 0.5 || Math.abs(y - 30.5) < 0.5))) return -1.7;
      // Dorn: eine Raute auf einem Stiel
      const q = u / 2.6 + Math.abs(y - 13) / 6.4;
      if (q < 1) return 1.8 * (1 - q) + 0.5;
      return u < 0.7 && y > 18 && y < 28 ? 1.1 : 0;
    });
  }
  m.each(0, 34, C, 64, (x, y, h) => {
    const d = C - x,
      top = 36 + d * d * 0.0003,
      bot = 60 + d * d * 0.0004;
    if (d > 158 || y < top || y > bot) return h;
    const e = Math.min(y - top, bot - y);
    // am Rand eine Perlschnur, zwischen den Steinen gekreuzte Knochen
    const perl = e > 2.6 && e < 5 ? 1 - Math.hypot(((d + 1.5) % 3) - 1.5, e - 3.8) * 0.8 : 0;
    const u = ((d + 24) % 24) - 12,
      v = y - (top + bot) / 2;
    const bones = Math.abs(v) < 5.6 && Math.abs(u) < 3.6 ? Math.max(0, 1 - Math.min(Math.abs(u - v * 0.6), Math.abs(u + v * 0.6)) * 0.9) * 1.7 : 0;
    return Math.max(h, 76 - d * 0.09 - Math.max(0, 3 - e) + Math.max(0, perl) * 1.4 + bones);
  });
  m.mirror();
  // ---- ab hier ist nichts mehr spiegelgleich: Wetter, Ausbrüche, Schläge
  m.add(0, 0, W, H, (x, y) => {
    const n = cloud(x / 2.6, y / 2.6, 0, 1231) + (cloud(x / 24, y / 24, 0, 1243) - 0.5) * 0.36;
    return Math.min(0, 0.8 - n) * 6 + (cloud(x / 11, y / 11, 0, 1232) - 0.5) * 2;
  });
  const p = m.carve(KING, { under: KING_WARM, seed: 1221, grain: 0.05, base: 0.1 });
  const w = p.w,
    h = p.h;
  const rng = mulberry32(1222);
  // gebaut ist er aus Quadern: Fugen im Verband, stellenweise ausgebrochen
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const row = Math.floor(y / 80),
      fy = 79 - (y % 80),
      fx = 127 - ((x + (row & 1 ? 64 : 0)) % 128);
    const e = Math.min(fy, fx),
      n = cloud(x / 4, y / 4, 0, 1233);
    if (e === 0 || (e === 1 && n > 0.5) || (e < 4 && n > 0.72)) dunkler(p, x, y, e === 0 ? 0.45 : 0.62);
    // Ruß, den die Augen seit Jahrhunderten herabweinen, und Schlieren vom Regen unter dem Reif
    const c = Math.abs(Math.abs(x + 0.5 - C * 2) - 160);
    if (y > 250 && c < 58 && cloud(x / 5, y / 70, 0, 1234) > 0.5 + (c - 30) * 0.008 + (y - 250) * 0.0006) dunkler(p, x, y, 0.72);
    else if (y > 124 && y < 260 && cloud(x / 3, y / 60, 0, 1235) > 0.68 + (y - 124) * 0.0012) dunkler(p, x, y, 0.8);
  }
  // ---- Edelsteine im Reif: abwechselnd kaltes und heißes Feuer, gefasst in Messing
  for (let k = -6; k <= 6; k++) stein(p, (C + k * 24) * 2, (48 + (k * 24) ** 2 * 0.00035) * 2, k === 0 ? 17 : 11, k & 1 ? ICE : GLUT, k === 3 || k === -5);
  for (const s of [-1, 1]) {
    const cx = (C + s * 80) * 2;
    // Augen: dahinter kocht die Glut und quillt über das Lid
    for (let y = 196; y < 256; y++) for (let x = cx - 72; x < cx + 72; x++) {
      const ex = ((x + 0.5 - cx) / 62) ** 2 + ((y + 0.5 - 230) / 26) ** 2;
      const spill = y > 227 && Math.abs(x + 0.5 - cx) < 32 + (256 - y) * 0.9;
      const lid = 210 + Math.abs(s * (x + 0.5 - C * 2) - 208) * 0.13 + 3 * cloud(x / 5, 0, 0, 1236);
      if ((ex > 1 && !spill) || y < lid) continue;
      // Schollen schwimmen in der Glut, unter dem Lid ist es am dunkelsten
      const n = cloud(x / 7, y / 4, 0, 1237);
      const k = 5.9 - Math.sqrt(ex) * 2.8 + (n - 0.5) * 3.4 + (spill ? 0.7 : 0) - Math.max(0, 6 - (y - lid)) * 0.35;
      p.set(x, y, HEAT[clamp(Math.round(k), 0, 6)]);
    }
    // angesengte, glühende Ränder neben den Fällen
    for (let y = 236; y < h; y++) for (const [edge, dir] of [[cx - 32, -1], [cx + 31, 1]]) {
      const n = 3 + cloud(edge / 9, y / 5, 0, 1238) * 11;
      for (let k = 1; k <= n; k++) {
        const x = edge + dir * k;
        if (!p.has(x, y)) continue;
        const t = k / n;
        p.set(x, y, k < 2 ? HEAT[3] : t < 0.4 ? HEAT[2] : t < 0.62 ? HEAT[1] : t < 0.8 ? HEAT[0] : KING_WARM[cloud(x / 2, y / 2, 0, 1239) > 0.5 ? 2 : 1]);
      }
    }
  }
  // ---- Zähne: der Sturz des Tors. Lang, gelb und schief, einer ist ausgeschlagen
  for (let y = 464; y < 480; y++) for (let x = C * 2 - 128; x < C * 2 + 128; x++) p.set(x, y, PITCH);
  for (let k = -4; k < 4; k++) {
    const x0 = C * 2 + k * 32 + 16,
      broken = k === -2,
      n = (i: number): number => cloud((k + 9) * 3.7, i, 0, 1240);
    for (let y = 464; y < 480; y++) for (let x = x0 - 16; x < x0 + 16; x++) {
      const t = (y - 464) / 16,
        u = (x + 0.5 - x0 - (n(1) - 0.5) * 3 * t) / (15.2 - 2.6 * t * t - (t < 0.2 ? 1.2 : 0));
      if (Math.abs(u) > 1 || t > 1 - (n(2) * 0.12 + Math.abs(u) ** 5 * 0.26)) continue;
      if (broken && y > 471 + 2.4 * zig(x * 0.13) + (x - x0) * 0.22) continue;
      let i = 4 - (u > 0.45 ? 1 : 0) - (u > 0.78 ? 1 : 0) - (u < -0.9 ? 1 : 0) - (y < 466 ? 2 : y < 468 ? 1 : 0);
      // Riefen im Schmelz, unten abgenutzt, oben fault es
      if (cloud(x / 1.6, y / 9, k, 1241) > 0.72) i--;
      if (cloud(x / 4, y / 3, k, 1242) > 0.86 - (1 - t) * 0.14) i -= 2;
      p.set(x, y, ZAHN[clamp(i, 0, 4)]);
    }
  }
  // ---- Sprünge, in denen es glüht; von jedem gehen feinere aus
  for (const [x0, y0, a, n] of [
    [128, 70, 1.9, 70],
    [286, 150, 0.9, 62],
    [226, 76, 1.2, 34],
    [84, 176, 2.3, 44],
  ]) sprung(p, x0 * 2, y0 * 2, a, n * 2, rng, true);
  return p;
}

/** Ein Riss von (x, y) in Richtung a, n Punkte lang: in der Mitte klafft er und glüht, die Enden sind haarfein */
function sprung(p: Pix, x: number, y: number, a: number, n: number, rng: () => number, zweige: boolean): void {
  let dir = a;
  for (let i = 0; i < n; i++) {
    const hot = (zweige ? 1 : 0.35) - Math.abs(i / n - (zweige ? 0.45 : 0)) * (zweige ? 1.7 : 0.5);
    const X = Math.round(x),
      Y = Math.round(y);
    p.set(X - 1, Y, KING[0]);
    p.set(X, Y, hot > 0.6 ? HEAT[4] : hot > 0.25 ? HEAT[2] : hot > 0.05 ? HEAT[0] : KING[0]);
    if (hot > 0.2) p.set(X + 1, Y, hot > 0.5 ? HEAT[2] : HEAT[0]);
    if (hot > 0.45) p.set(X + 2, Y, KING_WARM[3]);
    else if (!((X + Y) % 3)) p.set(X + 2, Y, KING[4]);
    if (zweige && i % 23 === 14) sprung(p, x, y, a + (rng() < 0.5 ? -0.9 : 0.9), 12 + Math.floor(rng() * 16), rng, false);
    x += Math.cos(dir) * 0.9;
    y += Math.sin(dir) * 0.9;
    if (i % 4 === 3) dir = a + (rng() - 0.5) * 2.2;
  }
}

/** Ein geschliffener Stein, r Punkte im Halbmesser, in einer Fassung mit vier Krallen; F = vier Töne vom Rand zum Kern. Mancher ist gesprungen */
function stein(p: Pix, cx: number, cy: number, r: number, F: Col[], cracked: boolean): void {
  for (let y = Math.floor(cy - r - 5); y < cy + r + 5; y++) for (let x = Math.floor(cx - r - 5); x < cx + r + 5; x++) {
    const u = x + 0.5 - cx,
      v = y + 0.5 - cy,
      d = Math.hypot(u, v);
    const a = Math.atan2(v, u);
    if (d > r + 4) continue;
    if (d > r) {
      const claw = Math.abs(Math.sin(a * 2)) > 0.94;
      if (d > r + 3 && !claw) dunkler(p, x, y, 0.5);
      else p.set(x, y, BRASS[clamp(Math.round(2 - (u + v * 1.4) / r * 1.1 * (d > r + 1.6 ? 1 : -0.8) + (claw ? 1 : 0)), 0, 4)]);
      continue;
    }
    // acht Schliffflächen um eine flache Tafel
    const side = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 8),
      flat = d * Math.cos(((a + Math.PI) % (Math.PI / 4)) - Math.PI / 8) < r * 0.52;
    let i = flat ? 2 : [2, 2, 1, 1, 0, 0, 1, 1][side & 7];
    if (!flat && d > r * 0.86) i = Math.max(0, i - 1);
    if (flat && u + v < -r * 0.38) i = 3;
    if (cracked && Math.abs(u - v * 0.4 - zig(v * 0.5) * 1.2) < 0.8) i = 0;
    p.set(x, y, F[i]);
  }
}

export const maskeFein: Fein = tafelbild(T.KR_MASK, MASK_W, MASK_H, totenmaske);
