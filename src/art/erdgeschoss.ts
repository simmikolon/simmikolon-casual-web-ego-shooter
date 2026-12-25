// Turmsturm, Erdgeschoss: die Kulisse der Großen Halle – das Sonnentor, die Planetenuhr und die gläsernen Aufzüge, Leuchten
// und Leuchtschriften, viel Botanik, Koffer, Zeitungen, Kuchen unter Glas, ein Papagei – und was auf der Straße steht.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { mulberry32 } from '../core/util';
import { write } from './tiles/turm';

export const OUT = hex('#06070b');
export const NERO = ramp('#0b0d12', '#151821', '#222734', '#343b4c', '#4d566b');
export const GOLD = ramp('#3a2408', '#6b4512', '#9c6c1f', '#c99a3a', '#ecc86a', '#fff0b4');
export const IVORY = ramp('#5b5240', '#8a7f64', '#b8ad8c', '#dcd2b2', '#f3ecd4');
export const ROSEW = ramp('#1c0a0c', '#35130f', '#521f17', '#743024', '#964434');
export const BURL = ramp('#2c180b', '#4e2c14', '#75451f', '#9b632f', '#bf8648');
export const OX = ramp('#24070d', '#470f19', '#6e1a26', '#962b36', '#bd4448');
export const CHROME = ramp('#1c2127', '#3d464f', '#68737e', '#98a4ae', '#cbd4da', '#f6fafb');
export const JADE = ramp('#10302c', '#1f524b', '#37796e', '#5aa093', '#9ad0c0');
export const NAVY = ramp('#080d1e', '#111a36', '#1d2a54', '#2f4176');
export const STONE = ramp('#20242c', '#363b46', '#525966', '#747c8a', '#9aa2ae');
export const LEAF = ramp('#081a0d', '#0f2f17', '#194822', '#28662d', '#3f8a3c', '#68b152', '#a0d878');
export const TEAL = ramp('#06231f', '#0c3d36', '#145c4f', '#22806b', '#3fa888');
export const BARK = ramp('#1f120a', '#3a2314', '#5a3820', '#7c5230');
export const TERRA = ramp('#4a1f10', '#7a361c', '#a8522c', '#cf7a48');
export const BLOOM: Record<string, Col[]> = {
  rosa: ramp('#8a1c44', '#d0386e', '#ff6f9e', '#ffc0d4'),
  lila: ramp('#56207a', '#8a40b4', '#bc70e2', '#e8bcff'),
  gelb: ramp('#96540a', '#dc8a18', '#ffbe3c', '#ffe89a'),
  weiss: ramp('#968e7c', '#d2cab4', '#f4efe0', '#ffffff'),
  rot: ramp('#7c0f14', '#bc2022', '#ec4a40', '#ff9a80'),
  blau: ramp('#1c2f86', '#3a55c0', '#6a8cec', '#bcd0ff'),
};
/** Leuchten: Alabaster, Neon in Rosa, Türkis und Rot */
export const WARM = ['#a8651c', '#e8a640', '#ffd98a', '#fff6d8'].map((c) => emi(c));
export const PINK = ['#8a1450', '#ff3f8e', '#ffb8d8'].map((c) => emi(c));
export const TEALN = ['#0a5a64', '#22d8d8', '#c0fff8'].map((c) => emi(c));
export const REDN = ['#7a100c', '#ff3a28', '#ffc0a8'].map((c) => emi(c));
export const GREENN = ['#0c5a24', '#36e866', '#ccffd8'].map((c) => emi(c));

export const pick = (R: Col[], i: number): Col => R[Math.max(0, Math.min(R.length - 1, Math.round(i)))];
export const frame = (p: Pix, x: number, y: number, w: number, h: number, hi: Col, lo: Col): void => {
  p.rect(x, y, w, 1, hi);
  p.rect(x, y, 1, h, hi);
  p.rect(x, y + h - 1, w, 1, lo);
  p.rect(x + w - 1, y, 1, h, lo);
};
export const draw = (w: number, h: number, paint: (p: Pix) => void, outline = true): Pix => {
  const p = new Pix(w, h);
  paint(p);
  if (outline) p.outline(OUT);
  return p;
};
/** Fächer aus Strahlen, nach oben offen */
export const fan = (p: Pix, cx: number, cy: number, r: number, n: number, A: Col, B: Col, core: Col): void => {
  for (let y = Math.floor(cy - r); y < cy; y++) {
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = x + 0.5 - cx,
        dy = cy - y - 0.5;
      const d = Math.hypot(dx, dy) / r;
      if (d <= 1) p.set(x, y, d < 0.26 ? core : Math.floor((Math.atan2(dy, dx) / Math.PI) * n) & 1 ? A : B);
    }
  }
};
/** Breite eines Schriftzugs im Zeichensatz des Spiels */
export const wide = (t: string): number => t.length * 6 - 1;

// ---------------------------------------------------------------- Türen, Tor, Aufzüge

/** Glas in Messing, im Glas ein geätzter Fächer (32 × 48, Band links) */
const brassDoor = (): Pix =>
  draw(32, 48, (p) => {
    p.rect(0, 0, 32, 48, GOLD[2]);
    frame(p, 0, 0, 32, 48, GOLD[4], GOLD[0]);
    p.rect(4, 4, 24, 36, NERO[0]);
    const G = ['#2a2015', '#3c2e1c', '#5c4628', '#b89458'].map((c) => emi(c));
    for (let y = 5; y < 39; y++) for (let x = 5; x < 27; x++) p.set(x, y, G[(x + y) % 23 < 3 ? 2 : (x * 2 + y) % 17 === 0 ? 0 : 1]);
    for (let k = 0; k < 7; k++) {
      const a = (k / 6) * Math.PI;
      p.line(16, 30, 16 + Math.cos(a) * 10, 30 - Math.sin(a) * 13, G[3]);
    }
    p.rect(5, 30, 22, 1, GOLD[3]);
    p.rect(5, 32, 22, 1, GOLD[1]);
    p.rect(25, 14, 2, 18, GOLD[5]);
    p.rect(27, 14, 1, 18, GOLD[1]);
    p.rect(0, 41, 32, 6, GOLD[1]);
    for (let x = 2; x < 32; x += 6) p.rect(x, 42, 3, 4, GOLD[3]);
    p.rect(0, 47, 32, 1, OUT);
  }, false);

/** Das Sonnentor (6 × 2,5 Zellen): unten die Stadt und zwei Fontänen, darüber Strahlen; am Spalt ein Turm aus Licht */
const gate = (): Pix =>
  draw(192, 80, (p) => {
    const W = 192;
    for (let y = 0; y < 80; y++) {
      for (let x = 0; x < W; x++) {
        const dx = Math.abs(x - 95.5),
          dy = 79 - y;
        const a = Math.atan2(dy + 6, dx);
        const ray = Math.floor(a * 11.5) & 1;
        const d = Math.hypot(dx * 0.72, dy);
        p.set(x, y, d > 74 ? NERO[1] : ray ? pick(GOLD, 2.4 - d / 60) : pick(NERO, 2.2 - d / 60));
      }
    }
    for (const r of [26, 46, 66]) {
      for (let a = 0; a < 400; a++) {
        const t = (a / 400) * Math.PI;
        const x = 95.5 + Math.cos(t) * r * 1.38,
          y = 79 - Math.sin(t) * r;
        p.set(x, y, GOLD[4]);
        p.set(x, y + 1, GOLD[1]);
      }
    }
    // Häuser in Stufen, zur Mitte hin höher
    for (const s of [-1, 1]) {
      for (let k = 0; k < 9; k++) {
        const x = 95.5 + s * (10 + k * 10);
        const h = 58 - k * 5.4 + (k & 1 ? -7 : 0);
        const x0 = Math.floor(s > 0 ? x - 5 : x - 5);
        p.rect(x0, 80 - h, 10, h, GOLD[1]);
        p.rect(x0, 80 - h, 1, h, GOLD[4]);
        p.rect(x0 + 9, 80 - h, 1, h, GOLD[0]);
        p.rect(x0 + 2, 77 - h, 6, 3, GOLD[2]);
        p.rect(x0 + 4, 73 - h, 2, 4, GOLD[4]);
        for (let y = 84 - h; y < 72; y += 5) for (const o of [2, 6]) p.rect(x0 + o, y, 2, 3, (k * 3 + y) % 7 < 2 ? WARM[1] : NERO[0]);
      }
      // Fontäne vor den Häusern
      const fx = 95.5 + s * 66;
      for (let q = 1; q < 6; q++) {
        for (let t = 0; t <= 1; t += 0.03) {
          const u = q * 4.4 * t,
            v = 34 * (1 - q * 0.1) * 4 * t * (1 - t);
          for (const m of [-1, 1]) p.set(fx + m * u, 68 - v - (1 - t) * 6, JADE[q & 1 ? 4 : 3]);
        }
      }
      p.rect(fx - 13, 67, 26, 3, GOLD[4]);
      p.rect(fx - 9, 70, 18, 3, GOLD[2]);
    }
    // der Turm am Spalt
    for (let k = 0; k < 5; k++) {
      const h = 78 - k * 3;
      p.rect(96 - (3 + k * 2), 80 - h + k * 5, (3 + k * 2) * 2, h, k & 1 ? GOLD[3] : GOLD[2]);
      p.rect(96 - (3 + k * 2), 80 - h + k * 5, 1, h, GOLD[5]);
    }
    p.rect(94, 12, 4, 56, WARM[1]);
    p.rect(95, 8, 2, 58, WARM[2]);
    p.rect(0, 72, W, 8, NERO[1]);
    p.rect(0, 72, W, 1, GOLD[5]);
    p.rect(0, 74, W, 1, GOLD[2]);
    for (let x = 3; x < W; x += 8) p.rect(x, 76, 4, 2, GOLD[3]);
    for (const s of [0, 1]) {
      p.rect(s ? 104 : 84, 42, 4, 16, GOLD[5]);
      p.rect(s ? 107 : 87, 42, 1, 16, GOLD[1]);
    }
    p.rect(95, 0, 2, 80, OUT);
    frame(p, 0, 0, W, 80, GOLD[4], OUT);
  }, false);

/** Flügel der Drehtür */
const leafDoor = (): Pix =>
  draw(28, 48, (p) => {
    frame(p, 0, 0, 28, 48, GOLD[4], GOLD[1]);
    frame(p, 1, 1, 26, 46, GOLD[3], GOLD[2]);
    p.rect(0, 37, 28, 11, GOLD[2]);
    p.rect(0, 37, 28, 1, GOLD[5]);
    for (let x = 3; x < 26; x += 4) p.rect(x, 40, 2, 5, GOLD[1]);
    p.rect(1, 20, 26, 2, GOLD[4]);
    p.rect(1, 22, 26, 1, GOLD[1]);
    const G = hex('#7ea8b0');
    for (let k = 0; k < 12; k++) if (k % 3 !== 2) {
      p.set(5 + k, 17 - k, G);
      p.set(8 + k, 17 - k, G);
      p.set(11 + k, 35 - k, G);
    }
    fan(p, 14, 20, 7, 7, GOLD[3], GOLD[2], GOLD[5]);
  }, false);

/** Kabine im gläsernen Schacht: vorn der Rahmen (2,4 breit), innen Wurzelholz und eine Deckenleuchte */
const cabFront = (): Pix =>
  draw(76, 56, (p) => {
    p.rect(0, 0, 76, 7, GOLD[2]);
    p.rect(0, 0, 76, 1, GOLD[5]);
    p.rect(0, 6, 76, 1, GOLD[0]);
    for (let x = 3; x < 74; x += 6) p.rect(x, 2, 3, 3, WARM[2]);
    p.rect(0, 46, 76, 10, GOLD[2]);
    p.rect(0, 46, 76, 1, GOLD[5]);
    for (let x = 6; x < 76; x += 13) fan(p, x, 55, 6, 6, GOLD[4], GOLD[1], GOLD[5]);
    p.rect(0, 55, 76, 1, OUT);
    for (const x of [0, 24, 49, 73]) {
      p.rect(x, 0, 3, 56, GOLD[3]);
      p.rect(x, 0, 1, 56, GOLD[5]);
      p.rect(x + 2, 0, 1, 56, GOLD[0]);
    }
    p.rect(0, 34, 76, 2, GOLD[4]);
    for (let k = 0; k < 16; k++) if (k % 4 !== 3) {
      p.set(6 + k, 30 - k, CHROME[4]);
      p.set(54 + k, 30 - k, CHROME[4]);
    }
  }, false);
const cabBack = (): Pix =>
  draw(76, 56, (p) => {
    for (let y = 0; y < 56; y++) for (let x = 0; x < 76; x++) p.set(x, y, pick(BURL, 2.5 + Math.sin(Math.abs((x % 25) - 12) * 0.7 + y * 0.22) * 1.1));
    for (const x of [0, 25, 50, 75]) p.rect(x, 0, 1, 56, GOLD[4]);
    p.rect(0, 0, 76, 4, WARM[3]);
    p.rect(0, 4, 76, 2, WARM[1]);
    p.rect(0, 32, 76, 2, GOLD[4]);
    p.rect(28, 10, 20, 19, CHROME[2]);
    frame(p, 27, 9, 22, 21, GOLD[5], GOLD[1]);
    for (let k = 0; k < 14; k++) p.set(31 + k, 26 - k, CHROME[5]);
    p.rect(0, 50, 76, 6, OX[1]);
  }, false);
const weight = (): Pix =>
  draw(18, 24, (p) => {
    p.rect(2, 1, 14, 22, NERO[2]);
    for (let y = 3; y < 22; y += 4) {
      p.rect(3, y, 12, 3, NERO[3]);
      p.rect(3, y, 12, 1, NERO[4]);
    }
    p.rect(1, 0, 16, 1, GOLD[3]);
    p.rect(1, 23, 16, 1, GOLD[2]);
  });
/** Anzeige über einer Aufzugtür: ein Halbrund mit Zeiger */
const dial = (k: number): Pix =>
  draw(32, 18, (p) => {
    fan(p, 16, 17, 16, 12, GOLD[2], GOLD[3], GOLD[4]);
    fan(p, 16, 17, 13, 1, NERO[1], NERO[1], GOLD[4]);
    for (let q = 0; q < 7; q++) {
      const a = 0.2 + (q / 6) * 2.74;
      p.set(16 + Math.cos(a) * 11, 16 - Math.sin(a) * 11, WARM[2]);
    }
    const a = [2.5, 2.05, 1.6, 1.1, 0.7, 1.4][k];
    p.line(16, 16, 16 + Math.cos(a) * 10, 16 - Math.sin(a) * 10, REDN[1]);
    p.disc(16, 16, 2, 2, GOLD[5]);
    p.rect(0, 16, 32, 2, GOLD[3]);
  }, false);
const pane = (): Pix =>
  draw(32, 32, (p) => {
    p.rect(0, 0, 1, 32, GOLD[4]);
    p.rect(31, 0, 1, 32, GOLD[2]);
    p.rect(0, 0, 32, 1, GOLD[3]);
    p.rect(0, 31, 32, 1, GOLD[4]);
    const G = hex('#86aab4');
    for (const [x0, y0, l] of [
      [3, 27, 13],
      [6, 28, 10],
      [19, 14, 9],
    ]) for (let k = 0; k < l; k++) if (k % 3 !== 2) p.set(x0 + k, y0 - k, G);
  }, false);

// ---------------------------------------------------------------- Planetenuhr, Sonne über dem Tor, Uhren

const planet = (R: Col[], bands: boolean, ring = false): Pix =>
  draw(ring ? 34 : 22, 22, (p) => {
    const cx = p.w / 2;
    p.ball(cx, 11, 8.5, 8.5, R);
    if (bands) for (const y of [7, 10, 14]) for (let x = 0; x < p.w; x++) if (p.has(x, y) && x > cx - 7 && x < cx + 7) p.set(x, y, R[y === 10 ? 3 : 1]);
    if (ring) {
      for (let a = 0; a < 200; a++) {
        const t = (a / 200) * 6.283;
        const x = cx + Math.cos(t) * 15.5,
          y = 11 + Math.sin(t) * 4 + Math.cos(t) * 2;
        if (Math.sin(t) > -0.1 || Math.abs(x - cx) > 8) p.set(x, y, GOLD[a % 9 ? 4 : 2]);
      }
    }
  });
const sun = (k: number): Pix =>
  draw(64, 64, (p) => {
    for (let q = 0; q < 24; q++) {
      const a = ((q + k * 0.5) / 24) * 6.283;
      const l = q & 1 ? 22 : 30;
      const s = 0.1;
      p.tri(32 + Math.cos(a - s) * 14, 32 + Math.sin(a - s) * 14, 32 + Math.cos(a + s) * 14, 32 + Math.sin(a + s) * 14, 32 + Math.cos(a) * l, 32 + Math.sin(a) * l, q & 1 ? WARM[2] : WARM[1]);
    }
    p.disc(32, 32, 17, 17, WARM[0]);
    p.disc(32, 32, 16, 16, WARM[1]);
    p.disc(31, 31, 13, 13, WARM[2]);
    // ein Gesicht wie auf alten Uhren
    p.disc(26, 29, 2, 1.4, WARM[0]);
    p.disc(37, 29, 2, 1.4, WARM[0]);
    p.rect(31, 29, 2, 6, WARM[1]);
    p.line(27, 38, 31, 40, WARM[0]);
    p.line(31, 40, 36, 38, WARM[0]);
    p.disc(27, 25, 4, 3, WARM[3]);
  }, false);
/** Strahlen der Sonne über dem Tor: sie teilt sich in drei Kränze, jeder Schalter weckt einen (hell gezeichnet, das Spiel färbt sie) */
const rays = (k: number): Pix =>
  draw(192, 96, (p) => {
    for (let y = 0; y < 96; y++) {
      for (let x = 0; x < 192; x++) {
        const dx = x - 95.5,
          dy = 95.5 - y;
        const d = Math.hypot(dx, dy);
        const u = (Math.atan2(dy, dx) / Math.PI) * 27;
        const q = Math.floor(u);
        const e = u - q;
        if (q % 3 !== k || d < 24 || d > (q % 2 ? 84 : 95) || e < 0.12 || e > 0.88) continue;
        // jeder Strahl ist eine Lichtröhre in einer Rinne: in der Mitte am hellsten
        const m = 1 - Math.abs(e - 0.5) * 2;
        const v = Math.floor((0.42 + 0.58 * m) * 255 * (d > 80 || d < 28 ? 0.75 : 1));
        p.set(x, y, emi((v << 16) | (v << 8) | v));
      }
    }
  }, false);
const halfSun = (): Pix =>
  draw(64, 32, (p) => {
    for (let r = 31; r > 6; r -= 6) {
      p.disc(32, 32, r, r, WARM[r > 25 ? 0 : r > 13 ? 1 : 2]);
      p.disc(32, 32, r - 1.4, r - 1.4, WARM[r > 25 ? 1 : 2]);
    }
    p.disc(32, 32, 7, 7, WARM[3]);
  }, false);
/** Schaltkasten auf einem Fuß: der Hebel hängt unten, umgelegt steht er oben */
const lever = (on: boolean): Pix =>
  draw(22, 36, (p) => {
    p.rect(9, 22, 4, 12, GOLD[2]);
    p.rect(9, 22, 1, 12, GOLD[4]);
    p.rect(5, 33, 12, 2, GOLD[3]);
    p.rect(3, 6, 16, 17, NERO[2]);
    frame(p, 3, 6, 16, 17, GOLD[4], GOLD[1]);
    p.rect(9, 9, 4, 11, OUT);
    p.disc(11, 14.5, 2.4, 2.4, CHROME[3]);
    p.line(11, 14, 11, on ? 8 : 20, CHROME[5]);
    p.line(12, 14, 12, on ? 8 : 20, CHROME[2]);
    p.disc(11.5, on ? 7 : 21, 2.2, 2.2, OX[4]);
    p.set(5, 9, on ? GREENN[1] : REDN[1]);
    p.set(16, 9, on ? GREENN[1] : REDN[1]);
    p.disc(11, 3, 3, 3, CHROME[4]);
    p.disc(11, 3, 2, 2, on ? emi('#ffffff') : CHROME[5]);
  });
/** Die Uhr in der Mitte der Halle: vier Zifferblätter auf einer Säule */
const clock = (k: number): Pix =>
  draw(48, 80, (p) => {
    p.rect(20, 44, 8, 34, GOLD[2]);
    p.rect(20, 44, 2, 34, GOLD[4]);
    p.rect(27, 44, 1, 34, GOLD[0]);
    for (const y of [48, 56, 66]) {
      p.rect(18, y, 12, 3, GOLD[3]);
      p.rect(18, y, 12, 1, GOLD[5]);
    }
    p.rect(14, 72, 20, 7, NERO[2]);
    p.rect(14, 72, 20, 1, GOLD[4]);
    // Zifferblatt, seitlich angeschnitten die beiden Nachbarn
    for (const [x, r] of [
      [6, 5],
      [42, 5],
    ]) {
      p.disc(x, 26, r, 14, GOLD[2]);
      p.disc(x, 26, r - 1.6, 12, WARM[1]);
    }
    p.disc(24, 26, 18, 18, GOLD[1]);
    p.disc(24, 26, 17, 17, GOLD[4]);
    p.disc(24, 26, 15, 15, WARM[2]);
    p.disc(24, 26, 13, 13, emi('#fff3cf'));
    for (let q = 0; q < 12; q++) {
      const a = (q / 12) * 6.283;
      p.rect(23.5 + Math.cos(a) * 11.4, 25.5 + Math.sin(a) * 11.4, q % 3 ? 1 : 2, q % 3 ? 1 : 2, NERO[0]);
    }
    p.line(24, 26, 24, 17, NERO[0]);
    p.line(23, 26, 23, 17, NERO[0]);
    p.line(24, 26, 29, 22, NERO[0]);
    const a = k ? 1.9 : 1.7;
    p.line(24, 26, 24 + Math.cos(a) * 11, 26 + Math.sin(a) * 11, REDN[1]);
    p.disc(24, 26, 1.6, 1.6, OX[2]);
    fan(p, 24, 9, 9, 7, GOLD[3], GOLD[2], GOLD[5]);
    p.disc(24, 2, 2, 2, WARM[2]);
  });

// ---------------------------------------------------------------- Leuchten

const chandelier = (): Pix =>
  draw(80, 56, (p) => {
    p.rect(39, 0, 2, 14, GOLD[3]);
    // drei Ringe übereinander, nach unten kleiner; dazwischen Glasstäbe
    for (const [y, w, h] of [
      [14, 76, 13],
      [28, 54, 11],
      [40, 30, 9],
    ]) {
      const x0 = 40 - w / 2;
      for (let x = 0; x < w; x += 3) {
        const c = Math.abs(x - w / 2) / (w / 2);
        p.rect(x0 + x, y + 2, 2, h - 3 - (x % 2), WARM[c < 0.4 ? 3 : c < 0.8 ? 2 : 1]);
        p.set(x0 + x, y + h - 1, WARM[1]);
      }
      p.rect(x0 - 1, y, w + 2, 2, GOLD[4]);
      p.rect(x0 - 1, y + 2, w + 2, 1, GOLD[1]);
    }
    p.disc(40, 51, 4, 4, WARM[2]);
    p.disc(40, 50, 2, 2, WARM[3]);
  }, false);
const pendant = (): Pix =>
  draw(20, 30, (p) => {
    p.rect(9, 0, 2, 9, GOLD[2]);
    p.rect(6, 8, 8, 2, GOLD[4]);
    p.disc(10, 17, 8, 7, WARM[1]);
    p.disc(10, 17, 6, 6, WARM[2]);
    for (const x of [4, 10, 15]) p.rect(x, 10, 1, 14, GOLD[3]);
    p.rect(2, 16, 16, 1, GOLD[4]);
    p.rect(8, 24, 4, 3, GOLD[3]);
    p.set(10, 28, GOLD[5]);
  });
const torchiere = (): Pix =>
  draw(20, 60, (p) => {
    p.rect(9, 12, 2, 44, GOLD[3]);
    p.rect(9, 12, 1, 44, GOLD[5]);
    for (const y of [22, 38]) p.rect(7, y, 6, 2, GOLD[4]);
    p.rect(5, 56, 10, 3, GOLD[2]);
    for (let k = 0; k < 6; k++) p.rect(1 + k, 4 + k, 18 - k * 2, 1, k < 2 ? WARM[3] : k < 4 ? WARM[2] : WARM[1]);
    p.rect(7, 10, 6, 2, GOLD[4]);
  });
const tableLamp = (): Pix =>
  draw(18, 24, (p) => {
    p.rect(8, 11, 2, 9, GOLD[3]);
    p.rect(5, 20, 8, 3, GOLD[2]);
    p.rect(5, 20, 8, 1, GOLD[4]);
    // Schirm aus buntem Glas
    for (let y = 0; y < 9; y++) for (let x = -3 - y * 0.6; x < 4 + y * 0.6; x++) p.set(9 + x, 2 + y, [WARM[2], PINK[1], TEALN[1], WARM[1]][Math.abs(Math.floor(x * 0.6) + Math.floor(y / 3)) % 4]);
    p.rect(1, 11, 16, 1, GOLD[3]);
  });
/** Statue auf dem Treppenpfosten: eine Gestalt, die eine Kugel aus Licht hebt */
const statue = (): Pix =>
  draw(32, 64, (p) => {
    const R = [GOLD[0], GOLD[1], GOLD[2], GOLD[3], GOLD[4]];
    p.capsule(15, 34, 13, 56, 4.4, 3, R);
    p.capsule(17, 34, 20, 56, 4, 3, R);
    p.capsule(16, 24, 16, 36, 4.6, 4, R);
    p.ball(16, 17.5, 3.4, 4, R);
    p.capsule(12, 24, 8, 14, 1.8, 1.5, R);
    p.capsule(20, 24, 24, 14, 1.8, 1.5, R);
    p.capsule(8, 14, 13, 9, 1.4, 1.2, R);
    p.capsule(24, 14, 19, 9, 1.4, 1.2, R);
    // das Gewand weht
    for (let k = 0; k < 12; k++) p.line(20, 32 + k, 28 - k * 0.2, 46 + k * 0.8, GOLD[1 + (k % 3)]);
    p.disc(16, 6, 6, 6, WARM[1]);
    p.disc(16, 6, 5, 5, WARM[2]);
    p.disc(15, 5, 2.6, 2.6, WARM[3]);
    p.rect(8, 58, 16, 5, NERO[3]);
    p.rect(8, 58, 16, 1, GOLD[4]);
  });
const lantern = (): Pix =>
  draw(26, 96, (p) => {
    p.rect(12, 26, 3, 66, STONE[1]);
    p.rect(12, 26, 1, 66, STONE[3]);
    for (const y of [36, 60, 80]) p.rect(10, y, 7, 2, STONE[2]);
    p.rect(8, 90, 11, 5, STONE[1]);
    p.rect(8, 90, 11, 1, STONE[3]);
    p.rect(6, 7, 15, 17, WARM[1]);
    p.rect(8, 8, 11, 14, WARM[2]);
    p.rect(11, 10, 5, 10, WARM[3]);
    for (const x of [6, 13, 20]) p.rect(x, 6, 1, 18, STONE[1]);
    for (let k = 0; k < 5; k++) p.rect(5 + k * 2, 5 - k, 17 - k * 4, 1, STONE[k & 1 ? 2 : 1]);
    p.rect(8, 24, 11, 2, STONE[2]);
  });

// ---------------------------------------------------------------- Leuchtschriften und Schilder

/** Buchstaben, doppelt so groß wie der Zeichensatz, als Leuchtröhren mit dunkler Fassung */
export const neon = (text: string, N: Col[], scale = 2, dead = -1): Pix => {
  const q = new Pix(wide(text) + 2, 9);
  write(q, text, 1, 1, 0xffffff);
  const p = new Pix(q.w * scale + 2, q.h * scale + 2);
  for (let y = 0; y < q.h; y++) {
    for (let x = 0; x < q.w; x++) {
      if (!q.has(x, y)) continue;
      const off = Math.floor((x - 1) / 6) === dead;
      p.rect(1 + x * scale, 1 + y * scale, scale, scale, off ? STONE[1] : N[1]);
      if (!off) p.set(1 + x * scale, 1 + y * scale, N[2]);
    }
  }
  p.outline(emi(hex('#000000') | 0));
  p.outline(N[0]);
  return p;
};
/** Das Haus nennt seinen Namen: goldene Blockbuchstaben, von innen beleuchtet */
const bigName = (text: string): Pix => {
  const q = new Pix(wide(text) + 2, 9);
  write(q, text, 1, 1, 0xffffff);
  const s = 4;
  const p = new Pix(q.w * s + 4, q.h * s + 4);
  for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) if (q.has(x, y)) p.rect(3 + x * s, 3 + y * s, s, s, GOLD[1]);
  for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) if (q.has(x, y)) for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) p.set(1 + x * s + i, 1 + y * s + j, y * s + j < 14 ? WARM[3] : y * s + j < 24 ? WARM[2] : WARM[1]);
  p.outline(OUT);
  return p;
};
/** Wegweiser: goldene Schrift auf Schwarz. arrow: < oder > oder nichts */
export const sign = (text: string, arrow = ''): Pix =>
  draw(wide(text) + 10 + (arrow ? 8 : 0), 13, (p) => {
    p.rect(0, 0, p.w, 13, NERO[0]);
    frame(p, 0, 0, p.w, 13, GOLD[4], GOLD[1]);
    const x0 = arrow === '<' ? 13 : 5;
    write(p, text, x0, 3, WARM[2]);
    if (arrow) {
      const s = arrow === '<' ? 1 : -1,
        ax = arrow === '<' ? 4 : p.w - 5;
      for (let k = 0; k < 4; k++) p.rect(ax + k * s, 6 - k, 1, k * 2 + 1, WARM[2]);
    }
  }, false);
/** Senkrechtes Hotelschild */
const hotel = (k: number): Pix =>
  draw(18, 72, (p) => {
    p.rect(1, 1, 16, 70, NERO[1]);
    frame(p, 1, 1, 16, 70, REDN[k ? 1 : 0], REDN[k ? 0 : 1]);
    'HOTEL'.split('').forEach((c, i) => {
      const q = new Pix(6, 8);
      write(q, c, 0, 0, 0xffffff);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) if (q.has(x, y)) p.rect(4 + x * 2, 5 + i * 13 + Math.floor(y * 1.4), 2, 2, i === 3 && k ? REDN[0] : REDN[2]);
    });
  }, false);
const cocktail = (k: number): Pix =>
  draw(28, 34, (p) => {
    p.line(3, 6, 14, 18, TEALN[1]);
    p.line(25, 6, 14, 18, TEALN[1]);
    p.line(3, 6, 25, 6, TEALN[2]);
    p.line(14, 18, 14, 29, TEALN[1]);
    p.line(8, 30, 20, 30, TEALN[1]);
    p.line(8, 10, 20, 10, PINK[1]);
    p.disc(16 + (k ? 2 : 0), k ? 3 : 8, 2, 2, REDN[1]);
    p.line(19, 2, 13, 13, GREENN[1]);
  }, false);
const poster = (k: number): Pix =>
  draw(32, 44, (p) => {
    const sky = [NAVY, OX, TEAL][k];
    for (let y = 0; y < 44; y++) p.rect(0, y, 32, 1, pick(sky, 1 + y / 14));
    if (k === 0) {
      // Dampfer
      p.disc(23, 10, 5, 5, IVORY[4]);
      p.tri(4, 40, 28, 40, 16, 8, NERO[1]);
      p.rect(13, 16, 6, 24, OX[3]);
      for (const x of [11, 15, 19]) p.rect(x, 9, 3, 7, x === 15 ? IVORY[4] : OX[4]);
      p.rect(0, 33, 32, 4, JADE[2]);
    } else if (k === 1) {
      // Stromlinienzug
      for (let q = 0; q < 6; q++) p.line(0, 6 + q * 4, 31, 14 + q * 2, GOLD[3]);
      p.disc(18, 26, 11, 9, CHROME[3]);
      p.disc(17, 25, 9, 7, CHROME[5]);
      p.rect(8, 27, 22, 8, CHROME[2]);
      p.disc(17, 22, 3, 3, WARM[2]);
      p.rect(3, 35, 29, 3, NERO[0]);
    } else {
      // Tänzerin
      p.disc(16, 9, 3, 3.4, IVORY[4]);
      p.rect(13, 5, 7, 3, NERO[0]);
      p.tri(16, 11, 7, 32, 26, 32, GOLD[3]);
      for (let q = 0; q < 6; q++) p.line(16, 14, 8 + q * 3.4, 32, GOLD[1]);
      p.line(14, 14, 5, 7, IVORY[3]);
      p.line(18, 14, 27, 8, IVORY[3]);
      p.disc(27, 6, 3, 3, BLOOM.rosa[2]);
    }
    p.rect(0, 38, 32, 6, NERO[0]);
    p.rect(4, 40, 24, 2, GOLD[4]);
    frame(p, 0, 0, 32, 44, GOLD[5], GOLD[1]);
  }, false);
/** Anzeigetafel mit Klappbuchstaben */
const board = (k: number): Pix =>
  draw(160, 48, (p) => {
    p.rect(0, 0, 160, 48, NERO[1]);
    frame(p, 0, 0, 160, 48, GOLD[4], GOLD[1]);
    frame(p, 1, 1, 158, 46, GOLD[2], GOLD[3]);
    write(p, 'WAGEN IN DIE STADT', 26, 3, WARM[2]);
    const rows = [
      ['23:40', 'NORDKAI', k === 1 ? 'FÄLLT AUS' : 'PÜNKTLICH'],
      ['23:55', 'OPER', 'FÄLLT AUS'],
      ['00:10', k === 2 ? 'HAFXN' : 'HAFEN', '90 MIN'],
    ];
    rows.forEach((r, i) => {
      const y = 13 + i * 11;
      p.rect(4, y, 152, 9, OUT);
      write(p, r[0], 6, y + 1, emi('#f4efe0'));
      write(p, r[1], 40, y + 1, emi('#f4efe0'));
      write(p, r[2], 98, y + 1, r[2] === 'PÜNKTLICH' ? GREENN[1] : REDN[1]);
      p.rect(4, y + 4, 152, 1, emi('#101010'));
    });
  }, false);
/** Rosette in der Südwand: Bleiglas, von der Straße her beleuchtet */
const rosette = (): Pix =>
  draw(128, 60, (p) => {
    for (let y = 0; y < 60; y++) {
      for (let x = 0; x < 128; x++) {
        const dx = (x - 63.5) / 63,
          dy = (59.5 - y) / 59;
        const d = Math.hypot(dx, dy);
        if (d > 1) continue;
        const u = (Math.atan2(dy, dx) / Math.PI) * 16;
        const q = Math.floor(u);
        const lead = Math.abs(d - 0.94) < 0.02 || Math.abs(d - 0.66) < 0.012 || Math.abs(d - 0.36) < 0.014 || (d > 0.16 && Math.abs(u - Math.round(u)) < 0.045 / Math.max(0.2, d));
        const C = d > 0.94 ? GOLD : d > 0.66 ? (q & 1 ? TEALN : ['#1a2a7a', '#3a5ad8', '#b8c8ff'].map((c) => emi(c))) : d > 0.36 ? (q & 1 ? PINK : WARM) : d > 0.16 ? (q & 1 ? WARM : REDN) : WARM;
        p.set(x, y, lead ? NERO[0] : d > 0.94 ? GOLD[3] : d <= 0.16 ? WARM[3] : C[(x + y * 2) % 9 === 0 ? 2 : (x * 3 + y) % 5 === 0 ? 0 : 1]);
      }
    }
    p.rect(0, 58, 128, 2, GOLD[4]);
  }, false);

// ---------------------------------------------------------------- Botanik

/** Wedel: ein Bogen, von dem auf beiden Seiten Fiedern hängen */
const frond = (p: Pix, x0: number, y0: number, a: number, len: number, droop: number, R: Col[], blade: number): void => {
  let x = x0,
    y = y0,
    t = a;
  for (let i = 0; i < len; i++) {
    x += Math.cos(t);
    y += Math.sin(t);
    t += (Math.cos(t) >= 0 ? 1 : -1) * droop * (i / len);
    p.set(x, y, R[5]);
    const b = blade * Math.sin(Math.min(1, (i + 2) / len) * 2.6);
    if (i % 2 === 0) {
      for (let k = 1; k <= b; k++) {
        p.set(x - Math.sin(t) * k * 0.5, y + k * 0.85, pick(R, 4 - k * 0.4 - (i % 4 ? 1 : 0)));
        p.set(x + Math.sin(t) * k * 0.7, y - Math.abs(Math.cos(t)) * k * 0.5, pick(R, 4.4 - k * 0.3));
      }
    }
  }
};
const pot = (p: Pix, x: number, y: number, w: number, h: number, R: Col[]): void => {
  for (let j = 0; j < h; j++) {
    const s = Math.floor((j / h) * 2);
    for (let i = s; i < w - s; i++) p.set(x + i, y + j, pick(R, 1 + 2.6 * (1 - Math.abs((i - w * 0.35) / w) * 1.7)));
  }
  p.rect(x - 1, y, w + 2, 2, R[R.length - 1]);
};
const palm = (seed: number): Pix =>
  draw(80, 112, (p) => {
    const rng = mulberry32(seed);
    let x = 40;
    for (let y = 108; y > 40; y--) {
      x += Math.sin(y * 0.05 + seed) * 0.14;
      const w = 2.4 + (y - 40) * 0.02;
      p.rect(x - w, y, w * 2, 1, BARK[y % 4 === 0 ? 0 : 2]);
      p.set(x - w, y, BARK[3]);
    }
    for (let k = 0; k < 13; k++) {
      const a = -Math.PI * (0.02 + (k / 12) * 0.96);
      frond(p, x, 40, a, 30 + rng() * 8, 0.11 + rng() * 0.03, k % 3 === 0 ? TEAL.concat(LEAF.slice(4, 6)) : LEAF, 9);
    }
    p.disc(x, 41, 4, 4, BARK[1]);
    for (let k = 0; k < 5; k++) p.disc(x - 4 + k * 2, 45 + (k & 1) * 2, 1.7, 1.7, TERRA[2 + (k & 1)]);
  });
const fern = (R: Col[]): Pix =>
  draw(48, 34, (p) => {
    for (let k = 0; k < 13; k++) frond(p, 24, 32, -Math.PI * (0.06 + (k / 12) * 0.88), 17 + ((k * 7) % 5), 0.15, R, 5);
  });
/** Große gelochte Blätter an Stielen */
const monstera = (): Pix =>
  draw(48, 56, (p) => {
    const L = (cx: number, cy: number, r: number, s: number): void => {
      p.line(24, 54, cx, cy + r * 0.5, LEAF[2]);
      p.disc(cx, cy, r, r * 0.86, LEAF[2]);
      p.disc(cx - 1, cy - 1, r * 0.86, r * 0.7, LEAF[3]);
      p.line(cx, cy + r * 0.8, cx, cy - r * 0.7, LEAF[5]);
      for (let k = 0; k < 4; k++) for (const m of [-1, 1]) {
        const y = cy - r * 0.4 + k * r * 0.36;
        p.line(cx, y, cx + m * r * 0.7, y - 2, LEAF[4]);
        for (let q = 0; q < 3; q++) p.erase(Math.floor(cx + m * (r - q)), Math.floor(y + 1 + s));
      }
    };
    L(12, 14, 9, 0);
    L(35, 11, 10, 0);
    L(8, 32, 7, 1);
    L(40, 30, 7, 1);
    L(24, 24, 10, 0);
  });
const banana = (): Pix =>
  draw(64, 88, (p) => {
    p.rect(29, 44, 6, 42, LEAF[2]);
    p.rect(29, 44, 2, 42, LEAF[4]);
    for (const [a, l] of [
      [-0.35, 30],
      [-0.75, 38],
      [-1.15, 42],
      [-1.95, 42],
      [-2.4, 38],
      [-2.8, 30],
    ]) {
      let x = 32,
        y = 46,
        t = a;
      for (let i = 0; i < l; i++) {
        x += Math.cos(t);
        y += Math.sin(t);
        t += (Math.cos(t) >= 0 ? 1 : -1) * 0.05 * (i / l) * 1.8;
        const w = 5.4 * Math.sin(((i + 1) / l) * 3);
        for (let k = -w; k <= w; k++) if (!(i % 9 === 0 && Math.abs(k) > 2)) p.set(x - Math.sin(t) * k, y + Math.cos(t) * k, k > 0 ? LEAF[3] : LEAF[i % 5 ? 4 : 5]);
        p.set(x, y, LEAF[6]);
      }
    }
    for (let k = 0; k < 4; k++) p.capsule(36 + k * 2, 52 + k * 2, 39 + k * 2, 56 + k * 2, 1.4, 1, BLOOM.gelb);
  });
/** Blüten an Stielen in einer Vase. kind: Orchideen, Lilien, Hortensien, Rosen, Paradiesvögel */
const vase = (kind: number): Pix =>
  draw(40, 60, (p) => {
    const rng = mulberry32(8800 + kind);
    const R = [NAVY, OX, JADE, GOLD, NERO][kind];
    if (kind === 0) {
      for (const [x1, y1, b] of [
        [8, 10, -1],
        [30, 6, 1],
        [22, 18, 1],
      ]) {
        p.line(20, 42, x1 + 4, y1 + 12, LEAF[3]);
        p.line(x1 + 4, y1 + 12, x1, y1, LEAF[3]);
        for (let k = 0; k < 4; k++) {
          const x = x1 + b * -1 * k * 1.4 + 2,
            y = y1 + k * 5;
          p.disc(x, y, 3.4, 2.4, BLOOM.lila[2]);
          p.disc(x, y - 1, 1.8, 1.8, BLOOM.lila[3]);
          p.set(x, y + 1, BLOOM.gelb[2]);
          p.set(x, y, BLOOM.rosa[1]);
        }
      }
      for (const s of [-1, 1]) p.capsule(20, 42, 20 + s * 11, 36, 2.4, 1, LEAF.slice(1, 5));
    } else if (kind === 1) {
      for (const [x, y] of [
        [9, 14],
        [20, 7],
        [31, 13],
        [14, 23],
        [27, 24],
      ]) {
        p.line(20, 42, x, y + 3, LEAF[3]);
        for (let q = 0; q < 5; q++) {
          const a = -Math.PI * (0.05 + q * 0.225);
          p.capsule(x, y + 3, x + Math.cos(a) * 6, y + 3 + Math.sin(a) * 6, 1.6, 0.8, BLOOM.weiss);
        }
        p.rect(x, y, 1, 3, BLOOM.gelb[2]);
      }
    } else if (kind === 2) {
      for (const [x, y, c] of [
        [11, 16, 'blau'],
        [27, 13, 'lila'],
        [20, 25, 'rosa'],
      ] as [number, number, string][]) {
        p.disc(x, y, 9, 8, BLOOM[c][0]);
        for (let k = 0; k < 60; k++) {
          const a = rng() * 6.283,
            d = Math.sqrt(rng()) * 8;
          p.rect(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, 2, 1, BLOOM[c][d < 4 ? 3 : 1 + Math.floor(rng() * 2)]);
        }
      }
      for (const s of [-1, 1]) p.disc(20 + s * 11, 34, 6, 3, LEAF[3]);
    } else if (kind === 3) {
      for (let k = 0; k < 13; k++) {
        const x = 7 + ((k * 11) % 27),
          y = 8 + ((k * 7) % 26);
        p.line(20, 42, x, y, LEAF[2]);
        p.disc(x, y, 3.6, 3.4, BLOOM.rot[k % 3 ? 1 : 0]);
        p.disc(x - 0.5, y - 0.5, 2.2, 2, BLOOM.rot[2]);
        p.set(x - 1, y - 1, BLOOM.rot[3]);
      }
      for (let k = 0; k < 24; k++) p.set(6 + rng() * 28, 14 + rng() * 26, LEAF[3 + (k & 1)]);
    } else {
      for (const [x, y, s] of [
        [8, 12, -1],
        [32, 10, 1],
        [20, 4, 1],
      ]) {
        p.line(20, 42, x, y + 4, LEAF[3]);
        p.line(x, y + 4, x + s * 8, y + 2, LEAF[2]);
        for (let q = 0; q < 3; q++) p.line(x, y + 4, x + s * (q * 2.4), y - 5 + q, BLOOM.gelb[1 + (q & 1)]);
        p.line(x, y + 3, x + s * 7, y - 1, BLOOM.blau[1]);
      }
      for (let k = 0; k < 5; k++) p.capsule(20, 42, 6 + k * 7, 24 + (k & 1) * 6, 2, 0.8, LEAF.slice(1, 6));
    }
    pot(p, 13, 41, 14, 17, R);
    p.rect(13, 47, 14, 1, GOLD[4]);
    p.rect(13, 50, 14, 1, GOLD[3]);
    for (let x = 14; x < 27; x += 3) p.set(x, 49 - (x & 1), GOLD[4]);
  });
/** Eimer aus Zink voller Schnittblumen */
const bucket = (c: keyof typeof BLOOM): Pix =>
  draw(24, 34, (p) => {
    const rng = mulberry32(8900 + (BLOOM[c][1] & 255));
    const R = BLOOM[c];
    for (let k = 0; k < 30; k++) p.line(12, 22, 3 + rng() * 18, 6 + rng() * 14, LEAF[2 + Math.floor(rng() * 3)]);
    for (let k = 0; k < 17; k++) {
      const x = 3 + rng() * 17,
        y = 2 + rng() * 14;
      p.disc(x, y, 2.4, 2.2, R[1]);
      p.disc(x - 0.4, y - 0.4, 1.4, 1.3, R[2]);
      p.set(x - 1, y - 1, R[3]);
    }
    for (let y = 21; y < 33; y++) for (let x = 5 + (y > 27 ? 1 : 0); x < 19 - (y > 27 ? 1 : 0); x++) p.set(x, y, pick(CHROME, 3.6 - Math.abs(x - 9) * 0.3));
    p.rect(4, 21, 16, 1, CHROME[5]);
    p.rect(5, 26, 14, 1, CHROME[1]);
  });
const vines = (seed: number, flower: Col[] | null): Pix =>
  draw(40, 52, (p) => {
    const rng = mulberry32(seed);
    p.rect(4, 0, 32, 3, LEAF[2]);
    for (let k = 0; k < 11; k++) {
      let x = 3 + k * 3.4;
      const len = 16 + rng() * 34;
      for (let y = 0; y < len; y++) {
        x += (rng() - 0.5) * 0.7;
        p.set(x, y, LEAF[2]);
        if (y % 3 === k % 3) {
          const s = rng() < 0.5 ? 1 : -1;
          p.set(x + s, y, LEAF[4]);
          p.set(x + s * 2, y + 1, LEAF[3 + Math.floor(rng() * 3)]);
          p.set(x + s, y + 1, LEAF[3]);
        }
        if (flower && rng() < 0.09) {
          p.rect(x - 1, y, 2, 2, flower[2]);
          p.set(x - 1, y, flower[3]);
        }
      }
    }
  }, false);
const cypress = (): Pix =>
  draw(26, 64, (p) => {
    const rng = mulberry32(8951);
    for (let y = 2; y < 50; y++) {
      const w = 1.5 + Math.min(8, (y - 2) * 0.3) - (y > 42 ? (y - 42) * 0.5 : 0);
      for (let x = -w; x <= w; x++) p.set(13 + x, y, pick(LEAF, 2.6 - (x / w) * 1.2 + (rng() < 0.2 ? 1.4 : 0) - (rng() < 0.2 ? 1 : 0)));
    }
    p.rect(12, 48, 3, 5, BARK[2]);
    pot(p, 5, 52, 16, 11, NERO);
    p.rect(5, 56, 16, 1, GOLD[4]);
  });
const cactus = (): Pix =>
  draw(26, 40, (p) => {
    const R = LEAF.slice(1, 6);
    p.capsule(13, 8, 13, 28, 4.4, 4.6, R);
    p.capsule(6, 14, 6, 19, 2, 2, R);
    p.capsule(6, 20, 11, 22, 2, 2, R);
    p.capsule(20, 11, 20, 17, 2, 2, R);
    p.capsule(20, 18, 15, 20, 2, 2, R);
    for (let y = 6; y < 30; y += 3) for (const x of [10, 13, 16]) p.set(x, y + (x % 2), IVORY[4]);
    p.disc(13, 3, 3, 2, BLOOM.rosa[2]);
    p.set(12, 2, BLOOM.rosa[3]);
    pot(p, 5, 29, 16, 10, TERRA);
  });
const reeds = (): Pix =>
  draw(36, 48, (p) => {
    const rng = mulberry32(8961);
    for (let k = 0; k < 24; k++) {
      const x = 4 + rng() * 28,
        h = 20 + rng() * 26;
      p.line(18 + (x - 18) * 0.6, 47, x, 47 - h, LEAF[2 + Math.floor(rng() * 4)]);
      if (k % 4 === 0) {
        p.rect(x - 1, 47 - h, 3, 8, BARK[2]);
        p.rect(x - 1, 47 - h, 1, 8, BARK[3]);
        p.rect(x, 44 - h, 1, 3, LEAF[4]);
      }
    }
  });
const topiary = (): Pix =>
  draw(28, 60, (p) => {
    p.rect(13, 14, 2, 36, BARK[2]);
    const rng = mulberry32(8971);
    for (const [y, r] of [
      [9, 7],
      [26, 9],
      [42, 6],
    ]) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j < r * r) p.set(14 + i, y + j, pick(LEAF, 3 - (i + j) / r - (rng() < 0.25 ? 1 : 0) + (rng() < 0.15 ? 1 : 0)));
    for (let k = 0; k < 9; k++) p.rect(7 + rng() * 14, 4 + rng() * 40, 2, 1, BLOOM.weiss[2]);
    pot(p, 6, 48, 16, 11, OX);
    p.rect(6, 52, 16, 1, GOLD[4]);
  });
const lily = (): Pix =>
  draw(40, 40, (p) => {
    for (const [x, y, r] of [
      [12, 13, 9],
      [28, 24, 10],
      [11, 31, 6],
    ]) {
      p.disc(x, y, r, r, LEAF[2]);
      p.disc(x, y, r - 1.4, r - 1.4, LEAF[4]);
      p.tri(x, y, x + r, y - 3, x + r, y + 3, LEAF[0]);
      for (let k = 0; k < 8; k++) p.line(x, y, x + Math.cos(k * 0.785 + 0.4) * (r - 2), y + Math.sin(k * 0.785 + 0.4) * (r - 2), LEAF[3]);
    }
    for (let k = 0; k < 8; k++) p.disc(27 + Math.cos(k * 0.785) * 3.4, 23 + Math.sin(k * 0.785) * 3.4, 2.2, 2.2, BLOOM.rosa[2 + (k & 1)]);
    p.disc(27, 23, 1.8, 1.8, BLOOM.gelb[2]);
  }, false);
/** Kois, von oben */
const koi = (k: number): Pix =>
  draw(40, 28, (p) => {
    for (const [x, y, s, R] of [
      [10, 8, 1, [IVORY[4], BLOOM.rot[2]]],
      [26, 18, -1, [BLOOM.gelb[2], BLOOM.gelb[1]]],
    ] as [number, number, number, Col[]][]) {
      const w = k ? 1 : -1;
      p.disc(x, y, 6, 2.6, R[0]);
      p.disc(x + s * 2, y - 0.4, 2.6, 1.7, R[1]);
      p.tri(x - s * 6, y, x - s * 11, y - 3 + w, x - s * 11, y + 3 + w, R[1]);
      p.set(x + s * 4, y - 1, OUT);
      p.set(x + s * 4, y + 1, OUT);
    }
  }, false);

// ---------------------------------------------------------------- Kleinkram

/** Papagei auf der Stange: er dreht den Kopf */
const parrot = (k: number): Pix =>
  draw(26, 64, (p) => {
    p.rect(12, 26, 2, 34, GOLD[3]);
    p.rect(4, 26, 18, 2, GOLD[4]);
    p.rect(7, 60, 12, 3, GOLD[2]);
    for (const x of [4, 20]) p.rect(x, 23, 3, 4, CHROME[4]);
    p.capsule(13, 14, 14, 23, 4, 3.4, ramp('#5a0c10', '#9a1818', '#d8302a', '#ff6a50'));
    p.capsule(16, 15, 17, 25, 2.2, 1.6, BLOOM.blau);
    p.rect(15, 20, 3, 3, BLOOM.gelb[2]);
    for (let q = 0; q < 4; q++) p.line(14 + q, 26, 15 + q, 38 - q, [BLOOM.rot[1], BLOOM.blau[1], BLOOM.gelb[1], BLOOM.rot[2]][q]);
    const hx = k ? 14 : 12;
    p.disc(hx, 9, 4.2, 4.2, BLOOM.rot[2]);
    p.disc(hx + (k ? 1 : -1), 9, 2.4, 2, IVORY[4]);
    p.set(hx + (k ? 1 : -1), 8, OUT);
    p.tri(hx + (k ? 3 : -3), 8, hx + (k ? 7 : -7), 10, hx + (k ? 3 : -3), 13, NERO[2]);
  });
const cart = (): Pix =>
  draw(40, 54, (p) => {
    // Gepäckwagen des Pagen: Messingbügel, darauf Koffer und eine Hutschachtel
    p.rect(4, 2, 32, 2, GOLD[4]);
    for (const x of [4, 34]) {
      p.rect(x, 2, 2, 42, GOLD[3]);
      p.rect(x, 2, 1, 42, GOLD[5]);
    }
    p.disc(20, 2, 3, 3, GOLD[4]);
    p.rect(2, 42, 36, 4, OX[3]);
    p.rect(2, 45, 36, 2, GOLD[3]);
    p.rect(8, 28, 24, 14, BURL[2]);
    frame(p, 8, 28, 24, 14, BURL[4], BURL[0]);
    p.rect(13, 28, 2, 14, OX[2]);
    p.rect(25, 28, 2, 14, OX[2]);
    p.rect(18, 26, 5, 2, GOLD[4]);
    p.rect(10, 19, 18, 9, TEAL[2]);
    frame(p, 10, 19, 18, 9, TEAL[4], TEAL[0]);
    p.rect(17, 22, 4, 2, GOLD[4]);
    p.disc(20, 13, 7, 5, BLOOM.rosa[3]);
    p.rect(13, 13, 15, 6, BLOOM.rosa[2]);
    p.rect(13, 13, 15, 1, BLOOM.weiss[3]);
    for (const x of [8, 32]) {
      p.disc(x, 50, 3.4, 3.4, NERO[2]);
      p.disc(x, 50, 1.4, 1.4, GOLD[4]);
    }
  });
const suitcase = (k: number): Pix =>
  draw(26, 24, (p) => {
    const R = [BURL, OX, TEAL][k];
    p.rect(10, 1, 6, 2, NERO[3]);
    p.rect(9, 2, 1, 3, NERO[3]);
    p.rect(16, 2, 1, 3, NERO[3]);
    p.rect(1, 5, 24, 18, R[2]);
    frame(p, 1, 5, 24, 18, R[4], R[0]);
    for (const x of [6, 18]) {
      p.rect(x, 5, 2, 18, R[1]);
      p.rect(x - 1, 9, 4, 3, GOLD[4]);
    }
    p.disc(13, 16, 3, 3, IVORY[3]);
    p.rect(11, 15, 5, 2, [OX[3], NAVY[3], TERRA[2]][k]);
  });
const register = (): Pix =>
  draw(26, 28, (p) => {
    p.rect(8, 1, 10, 6, GOLD[2]);
    p.rect(9, 2, 8, 4, WARM[2]);
    write(p, '5', 11, 1, NERO[0]);
    p.rect(4, 7, 18, 14, GOLD[2]);
    frame(p, 4, 7, 18, 14, GOLD[5], GOLD[0]);
    for (let y = 9; y < 18; y += 3) for (let x = 6; x < 20; x += 3) p.disc(x + 1, y + 1, 1.1, 1.1, (x + y) % 5 ? IVORY[4] : OX[4]);
    p.rect(2, 21, 22, 6, GOLD[1]);
    frame(p, 2, 21, 22, 6, GOLD[4], GOLD[0]);
    p.rect(11, 23, 4, 2, GOLD[5]);
    p.rect(23, 11, 2, 7, CHROME[4]);
    p.disc(24, 10, 1.6, 1.6, OX[3]);
  });
const jars = (): Pix =>
  draw(32, 20, (p) => {
    [
      ['rosa', 5],
      ['gelb', 16],
      ['lila', 27],
    ].forEach(([c, x]) => {
      const X = x as number,
        R = BLOOM[c as string];
      p.disc(X, 13, 4.6, 6, CHROME[3]);
      for (let k = 0; k < 16; k++) p.set(X - 3 + (k % 6), 10 + Math.floor(k / 3), R[1 + ((k * 3) % 3)]);
      p.rect(X - 3, 5, 6, 2, GOLD[4]);
      p.disc(X, 4, 1.4, 1.4, GOLD[5]);
      p.rect(X - 3, 9, 1, 6, CHROME[5]);
    });
  });
const newsrack = (): Pix =>
  draw(24, 40, (p) => {
    p.rect(2, 2, 20, 36, OX[2]);
    frame(p, 2, 2, 20, 36, OX[4], OX[0]);
    for (const y of [5, 16, 27]) {
      p.rect(4, y, 16, 9, IVORY[3]);
      p.rect(5, y + 1, 14, 2, NERO[0]);
      p.rect(5, y + 4, 6, 4, STONE[2]);
      for (const q of [4, 6]) p.rect(12, y + q, 7, 1, STONE[1]);
      p.rect(3, y + 8, 18, 1, GOLD[3]);
    }
  });
const globe = (): Pix =>
  draw(28, 40, (p) => {
    p.ball(14, 14, 11, 11, NAVY.concat(BLOOM.blau.slice(1, 3)));
    for (const [x, y, a, b] of [
      [10, 10, 4, 3],
      [18, 15, 3.4, 4],
      [9, 19, 3, 2],
    ]) p.disc(x, y, a, b, BURL[3]);
    for (let a = 0; a < 90; a++) p.set(14 + Math.cos(a * 0.045 - 0.4) * 13, 14 + Math.sin(a * 0.045 - 0.4) * 13, GOLD[4]);
    p.rect(13, 27, 2, 7, GOLD[3]);
    p.rect(7, 34, 14, 3, BURL[2]);
    p.rect(9, 37, 2, 3, BURL[1]);
    p.rect(17, 37, 2, 3, BURL[1]);
  });
const urn = (): Pix =>
  draw(22, 36, (p) => {
    // Kaffeemaschine: Kuppel mit Adler, Hähne, darunter eine Tasse
    p.disc(11, 5, 2, 2, GOLD[4]);
    p.disc(11, 13, 7, 6, CHROME[3]);
    p.rect(4, 13, 14, 15, CHROME[3]);
    p.rect(5, 9, 2, 19, CHROME[5]);
    p.rect(15, 12, 2, 16, CHROME[1]);
    for (const y of [12, 27]) p.rect(3, y, 16, 1, GOLD[4]);
    p.rect(9, 16, 4, 4, NERO[1]);
    p.rect(10, 17, 2, 1, REDN[1]);
    p.rect(9, 23, 4, 2, GOLD[4]);
    p.rect(3, 28, 16, 2, CHROME[2]);
    p.rect(5, 30, 2, 5, CHROME[3]);
    p.rect(15, 30, 2, 5, CHROME[3]);
    p.rect(9, 31, 5, 3, IVORY[4]);
  });
const cake = (): Pix =>
  draw(24, 24, (p) => {
    p.rect(4, 14, 16, 5, TERRA[1]);
    p.rect(4, 13, 16, 2, IVORY[4]);
    for (let x = 5; x < 20; x += 4) p.disc(x + 1, 12, 1.4, 1.4, BLOOM.rot[2]);
    p.rect(2, 19, 20, 1, CHROME[4]);
    p.rect(10, 20, 4, 3, CHROME[2]);
    for (let a = 0; a <= 60; a++) p.set(12 + Math.cos((a / 60) * Math.PI) * 10, 18 - Math.sin((a / 60) * Math.PI) * 14, CHROME[4]);
    p.disc(12, 3, 1.6, 1.6, CHROME[5]);
    p.line(6, 13, 9, 7, CHROME[5]);
  });
const phone = (): Pix =>
  draw(18, 26, (p) => {
    p.rect(8, 7, 3, 14, NERO[2]);
    p.rect(8, 7, 1, 14, GOLD[4]);
    p.disc(9, 22, 6, 3, NERO[2]);
    p.rect(3, 23, 13, 2, GOLD[3]);
    p.disc(10, 5, 3.4, 3, GOLD[3]);
    p.disc(10, 5, 2, 1.8, NERO[0]);
    p.rect(3, 6, 3, 9, NERO[3]);
    p.disc(4, 15, 2.4, 1.6, NERO[3]);
    p.line(5, 7, 8, 8, GOLD[4]);
    p.disc(9.5, 21, 1.8, 1.4, IVORY[4]);
  });
const typewriter = (): Pix =>
  draw(26, 22, (p) => {
    p.rect(7, 0, 12, 8, IVORY[4]);
    for (const y of [2, 4]) p.rect(9, y, 8, 1, STONE[2]);
    p.rect(3, 7, 20, 3, NERO[3]);
    p.rect(3, 10, 20, 6, NERO[2]);
    p.rect(1, 15, 24, 6, NERO[1]);
    frame(p, 1, 15, 24, 6, NERO[4], NERO[0]);
    for (let y = 16; y < 20; y += 2) for (let x = 3 + (y & 2) / 2; x < 23; x += 2) p.set(x, y, IVORY[4]);
    p.rect(8, 11, 10, 2, GOLD[4]);
    p.rect(22, 6, 3, 2, CHROME[4]);
  });
const paperRoll = (): Pix =>
  draw(26, 30, (p) => {
    // Bindetisch: Papierrolle, Schleifenband, Gießkanne
    p.rect(2, 4, 22, 9, IVORY[2]);
    p.rect(2, 4, 22, 2, IVORY[4]);
    p.rect(5, 13, 16, 8, BLOOM.lila[3]);
    p.rect(1, 3, 2, 12, BURL[2]);
    p.rect(23, 3, 2, 12, BURL[2]);
    p.disc(7, 24, 4, 4, BLOOM.rot[2]);
    p.disc(7, 24, 1.6, 1.6, IVORY[4]);
    p.disc(19, 24, 4.6, 4, CHROME[3]);
    p.rect(15, 21, 9, 1, CHROME[5]);
    p.line(14, 25, 10, 20, CHROME[4]);
  });
const birdcage = (k: number): Pix =>
  draw(26, 44, (p) => {
    p.rect(12, 0, 2, 8, GOLD[3]);
    for (let q = 0; q <= 6; q++) {
      const x = 3 + q * 3.3;
      const top = 8 + Math.abs(q - 3) * Math.abs(q - 3) * 0.9;
      p.rect(x, top, 1, 34 - top, GOLD[q & 1 ? 3 : 4]);
    }
    for (const y of [18, 34]) p.rect(2, y, 22, 1, GOLD[4]);
    p.rect(2, 35, 22, 3, GOLD[2]);
    p.rect(6, 27, 14, 1, BURL[3]);
    const x = k ? 15 : 10;
    p.disc(x, 24, 2.8, 2.4, BLOOM.gelb[2]);
    p.disc(x + (k ? 1.6 : -1.6), 22, 1.7, 1.7, BLOOM.gelb[3]);
    p.set(x + (k ? 2 : -2), 22, OUT);
  }, false);
const hat = (): Pix =>
  draw(22, 30, (p) => {
    p.rect(10, 12, 2, 16, GOLD[3]);
    p.rect(6, 27, 10, 2, GOLD[2]);
    p.disc(11, 10, 10, 2.4, STONE[1]);
    p.rect(5, 3, 12, 7, STONE[2]);
    p.rect(5, 3, 12, 1, STONE[3]);
    p.rect(5, 7, 12, 2, OX[3]);
  });
const ropePost = (): Pix =>
  draw(48, 30, (p) => {
    for (const x of [3, 42]) {
      p.rect(x, 4, 3, 22, GOLD[3]);
      p.rect(x, 4, 1, 22, GOLD[5]);
      p.disc(x + 1.5, 3, 2.6, 2.4, GOLD[4]);
      p.disc(x + 1.5, 27, 4, 2, GOLD[2]);
    }
    for (let x = 5; x < 43; x++) {
      const y = 7 + 9 * (1 - ((x - 24) / 19) ** 2);
      p.rect(x, y, 1, 3, OX[3]);
      p.set(x, y, OX[4]);
    }
  });
/** Stern im Boden: Einlegearbeit aus Messing, Onyx und Lapis */
const floorStar = (): Pix =>
  draw(160, 160, (p) => {
    for (let y = 0; y < 160; y++) {
      for (let x = 0; x < 160; x++) {
        const dx = x - 79.5,
          dy = y - 79.5;
        const d = Math.hypot(dx, dy);
        if (d > 79) continue;
        const u = ((Math.atan2(dy, dx) + Math.PI) / 6.2832) * 16;
        const e = Math.abs((u % 2) - 1);
        const tip = 22 + e * 46;
        const small = 18 + Math.abs(((u + 1) % 2) - 1) * 26;
        let c: Col = NERO[1];
        if (d > 76) c = GOLD[3];
        else if (d > 70) c = Math.floor(u * 4) & 1 ? GOLD[2] : NERO[0];
        else if (d > 68) c = GOLD[3];
        else if (d < 12) c = d > 10.4 ? GOLD[4] : d < 5 ? GOLD[4] : OX[3];
        else if (d < tip) c = u % 2 < 1 ? IVORY[2] : IVORY[0];
        else if (d < small + 4) c = (u + 1) % 2 < 1 ? GOLD[3] : GOLD[1];
        else if (d < 52) c = pick(NAVY, 1.6 + ((x * 7 + y * 5) % 13 === 0 ? 1 : 0));
        else if (d < 54) c = GOLD[2];
        else c = JADE[(x * 3 + y * 7) % 11 === 0 ? 1 : 0];
        if (Math.abs(d - tip) < 1.1 && d > 12) c = GOLD[4];
        p.set(x, y, c);
      }
    }
  }, false);
const drain = (): Pix =>
  draw(48, 48, (p) => {
    // Pfütze: der Himmel darin
    const S = ['#141d38', '#1f2d54', '#34487c'].map(hex);
    for (const [x, y, a, b] of [
      [22, 24, 18, 11],
      [32, 30, 12, 9],
      [14, 16, 9, 6],
    ]) p.disc(x, y, a, b, S[0]);
    for (const [x, y, a, b] of [
      [23, 23, 14, 7],
      [33, 30, 8, 5],
    ]) p.disc(x, y, a, b, S[1]);
    p.line(14, 22, 26, 17, S[2]);
    p.line(28, 31, 36, 28, S[2]);
  }, false);

// ---------------------------------------------------------------- Straße

const barrier = (k: number): Pix =>
  draw(44, 32, (p) => {
    for (const x of [6, 36]) {
      p.line(x - 3, 30, x, 8, STONE[2]);
      p.line(x + 3, 30, x + 1, 8, STONE[1]);
      p.disc(x + 0.5, 4, 3, 3, (k === 0) === (x === 6) ? emi('#ffb030') : hex('#7a4a10'));
      p.rect(x - 1, 7, 4, 1, STONE[3]);
    }
    for (const y of [9, 19]) {
      p.rect(1, y, 42, 6, IVORY[3]);
      for (let x = -4; x < 44; x += 10) for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) if (x + i + j > 0 && x + i + j < 43) p.set(x + i + j, y + j, BLOOM.rot[1]);
      p.rect(1, y + 5, 42, 1, IVORY[1]);
    }
  });
const hydrant = (): Pix =>
  draw(18, 26, (p) => {
    const R = BLOOM.rot.slice(0, 3);
    p.capsule(9, 8, 9, 20, 4.6, 4.6, R);
    p.disc(9, 5, 4.6, 3, BLOOM.rot[1]);
    p.rect(7, 1, 4, 2, BLOOM.rot[0]);
    for (const x of [3, 15]) p.disc(x, 12, 2.4, 2.4, CHROME[3]);
    p.disc(9, 13, 2, 2, CHROME[4]);
    p.rect(3, 21, 12, 4, BLOOM.rot[0]);
    p.rect(3, 21, 12, 1, BLOOM.rot[2]);
  });
const mailbox = (): Pix =>
  draw(24, 36, (p) => {
    p.disc(12, 9, 9, 8, BLOOM.blau[1]);
    p.rect(3, 9, 18, 20, BLOOM.blau[0]);
    p.rect(3, 9, 2, 20, BLOOM.blau[1]);
    p.rect(6, 9, 12, 3, NERO[0]);
    p.rect(6, 12, 12, 1, CHROME[4]);
    p.rect(7, 17, 10, 6, IVORY[3]);
    p.rect(8, 18, 8, 1, OX[3]);
    p.rect(4, 29, 3, 6, STONE[1]);
    p.rect(17, 29, 3, 6, STONE[1]);
  });
const taxiSign = (): Pix =>
  draw(30, 12, (p) => {
    p.rect(1, 1, 28, 10, WARM[2]);
    write(p, 'TAXI', 3, 3, NERO[0]);
    p.rect(1, 10, 28, 1, WARM[1]);
  });
const trafficLight = (k: number): Pix =>
  draw(18, 72, (p) => {
    p.rect(8, 26, 3, 42, STONE[1]);
    p.rect(8, 26, 1, 42, STONE[3]);
    p.rect(5, 67, 9, 4, STONE[1]);
    p.rect(4, 1, 11, 26, NERO[2]);
    frame(p, 4, 1, 11, 26, NERO[4], NERO[0]);
    [emi('#ff2a1a'), emi('#ffb020'), emi('#30e060')].forEach((c, i) => p.disc(9.5, 6 + i * 7.5, 3, 3, i === k ? c : [hex('#3a0c0a'), hex('#3a280a'), hex('#0a3014')][i]));
  });
const cone = (): Pix =>
  draw(16, 20, (p) => {
    p.tri(8, 0, 2, 17, 14, 17, TERRA[2]);
    p.rect(4, 8, 8, 3, IVORY[4]);
    p.rect(3, 13, 10, 2, IVORY[4]);
    p.rect(0, 17, 16, 3, TERRA[1]);
  });
const umbrella = (): Pix =>
  draw(26, 20, (p) => {
    // jemand hat seinen Schirm verloren
    p.disc(13, 12, 12, 9, OX[2]);
    p.rect(0, 13, 26, 8, 0);
    for (let y = 13; y < 20; y++) for (let x = 0; x < 26; x++) p.erase(x, y);
    for (const x of [1, 7, 13, 19]) p.line(13, 3, x + 3, 12, OX[3]);
    p.line(13, 12, 17, 19, BURL[3]);
    p.line(17, 19, 20, 17, BURL[3]);
  });
/** Aufzugtür: ein Flügel aus getriebenem Gold (32 × 48) */
const liftLeaf = (): Pix =>
  draw(32, 48, (p) => {
    for (let y = 0; y < 48; y++) for (let x = 0; x < 32; x++) p.set(x, y, pick(GOLD, 1.8 + (x % 8 < 2 ? 0.8 : 0) - (x > 28 ? 1 : 0)));
    for (let r = 28; r > 6; r -= 7) for (let a = 0; a < 90; a++) p.set(31 - Math.cos(a * 0.01745) * r, 30 - Math.sin(a * 0.01745) * r, GOLD[r > 20 ? 5 : 4]);
    for (let k = 0; k < 6; k++) p.line(31, 30, 31 - Math.cos(k * 0.29) * 28, 30 - Math.sin(k * 0.29) * 26, k & 1 ? GOLD[4] : GOLD[0]);
    p.rect(0, 31, 32, 2, GOLD[4]);
    for (let x = 2; x < 32; x += 6) {
      p.rect(x, 35, 3, 10, GOLD[3]);
      p.rect(x, 35, 1, 10, GOLD[5]);
    }
    frame(p, 0, 0, 32, 48, GOLD[4], GOLD[0]);
    p.rect(31, 0, 1, 48, OUT);
  }, false);
/** Markise des Kiosks, flach von oben und unten zu sehen; die Blende davor */
const awningTop = (R: Col[]): Pix =>
  draw(64, 64, (p) => {
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const v = Math.abs(x - 31.5) > Math.abs(y - 31.5) ? y : x;
        p.set(x, y, (Math.floor(v / 8) & 1 ? IVORY : R)[2 + (Math.max(Math.abs(x - 31.5), Math.abs(y - 31.5)) > 28 ? 1 : 0)]);
      }
    }
    p.disc(32, 32, 4, 4, GOLD[4]);
  }, false);
const valance = (R: Col[]): Pix =>
  draw(96, 12, (p) => {
    p.rect(0, 0, 96, 3, GOLD[3]);
    p.rect(0, 0, 96, 1, GOLD[5]);
    for (let x = 0; x < 96; x += 8) {
      const C = (x >> 3) & 1 ? IVORY : R;
      p.rect(x, 3, 8, 5, C[3]);
      p.disc(x + 4, 8, 4, 3.4, C[3]);
      p.rect(x, 3, 1, 6, C[1]);
    }
  }, false);
const post = (): Pix =>
  draw(6, 60, (p) => {
    p.rect(1, 0, 4, 60, GOLD[3]);
    p.rect(1, 0, 1, 60, GOLD[5]);
    p.rect(4, 0, 1, 60, GOLD[1]);
    for (const y of [2, 20, 40]) p.rect(0, y, 6, 2, GOLD[4]);
  }, false);
const cables = (): Pix =>
  draw(48, 64, (p) => {
    // gerissene Seile im offenen Schacht
    for (const [x, l] of [
      [10, 60],
      [16, 44],
      [30, 56],
      [36, 30],
    ]) for (let y = 0; y < l; y++) {
      p.set(x + Math.sin(y * 0.08) * 2, y, STONE[1]);
      p.set(x + 1 + Math.sin(y * 0.08) * 2, y, STONE[3]);
    }
    for (const [x, y] of [
      [18, 43],
      [34, 29],
    ]) for (let k = 0; k < 4; k++) p.line(x, y, x - 3 + k * 2, y + 4, CHROME[4]);
  }, false);
const reception = (): Pix =>
  draw(14, 12, (p) => {
    p.disc(7, 8, 5.4, 4, GOLD[4]);
    p.rect(1, 9, 12, 2, GOLD[1]);
    p.rect(6, 2, 2, 3, GOLD[5]);
    p.set(5, 6, GOLD[5]);
  });
const garland = (): Pix =>
  draw(64, 30, (p) => {
    // Girlande mit Lichtern, zwischen zwei Säulen
    const rng = mulberry32(8999);
    for (let x = 1; x < 63; x++) {
      const y = 4 + 18 * (1 - ((x - 32) / 31) ** 2);
      for (let k = 0; k < 6; k++) p.set(x + (rng() - 0.5) * 3, y + (rng() - 0.3) * 6, LEAF[2 + Math.floor(rng() * 4)]);
      if (x % 6 === 3) p.rect(x, y + 2, 2, 2, [WARM[2], PINK[1], TEALN[1]][Math.floor(x / 6) % 3]);
    }
  }, false);
const manikin = (): Pix =>
  draw(28, 60, (p) => {
    // Rezeptionistin aus Bronze? Nein: die Garderobenpuppe im Pelz
    p.disc(14, 6, 3.6, 4.2, IVORY[3]);
    p.rect(9, 1, 10, 4, NERO[2]);
    p.rect(12, 10, 4, 3, IVORY[2]);
    p.tri(14, 11, 4, 40, 24, 40, BURL[1]);
    p.capsule(9, 16, 7, 32, 3.4, 3, BURL);
    p.capsule(19, 16, 21, 32, 3.4, 3, BURL);
    p.capsule(14, 15, 14, 34, 5, 7, BURL);
    p.rect(9, 40, 10, 4, OX[3]);
    p.rect(13, 44, 2, 12, GOLD[3]);
    p.rect(7, 56, 14, 3, GOLD[2]);
  });

export function erdgeschossSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {
    e0tuer: brassDoor(),
    e0tor: gate(),
    e0fluegel: leafDoor(),
    e0kabine: cabFront(),
    e0kabinnen: cabBack(),
    e0gewicht: weight(),
    e0glas: pane(),
    e0scheibe: halfSun(),
    e0hebel0: lever(false),
    e0hebel1: lever(true),
    e0uhr0: clock(0),
    e0uhr1: clock(1),
    e0luester: chandelier(),
    e0pendel: pendant(),
    e0steh: torchiere(),
    e0lampe: tableLamp(),
    e0statue: statue(),
    e0laterne: lantern(),
    e0name: bigName('ZENIT-TURM'),
    e0npresse: neon('PRESSE', PINK),
    e0ntabak: neon('TABAK', TEALN),
    e0nautomat: neon('AUTOMAT', PINK, 3),
    e0nkaffee: neon('KAFFEE', TEALN),
    e0nflora: neon('FLORA', GREENN, 3),
    e0nbar: neon('BAR', PINK, 3),
    e0npfand: neon('PFANDHAUS', WARM.slice(0, 3), 2, 4),
    e0nimbiss: neon('IMBISS', TEALN, 2),
    e0nkino: neon('KINO', REDN, 3),
    e0hotel0: hotel(0),
    e0hotel1: hotel(1),
    e0cocktail0: cocktail(0),
    e0cocktail1: cocktail(1),
    e0rosette: rosette(),
    e0stern: floorStar(),
    e0pfuetze: drain(),
    e0farn: fern(LEAF),
    e0farn2: fern(TEAL.concat(LEAF.slice(4))),
    e0monstera: monstera(),
    e0banane: banana(),
    e0ranke0: vines(8941, null),
    e0ranke1: vines(8942, BLOOM.lila),
    e0ranke2: vines(8943, BLOOM.rosa),
    e0zypresse: cypress(),
    e0kaktus: cactus(),
    e0schilf: reeds(),
    e0kugel: topiary(),
    e0seerose: lily(),
    e0koi0: koi(0),
    e0koi1: koi(1),
    e0papagei0: parrot(0),
    e0papagei1: parrot(1),
    e0wagen: cart(),
    e0kasse: register(),
    e0bonbon: jars(),
    e0zeitung: newsrack(),
    e0globus: globe(),
    e0kanne: urn(),
    e0kuchen: cake(),
    e0telefon: phone(),
    e0schreib: typewriter(),
    e0binder: paperRoll(),
    e0kaefig0: birdcage(0),
    e0kaefig1: birdcage(1),
    e0hut: hat(),
    e0kordel: ropePost(),
    e0sperre0: barrier(0),
    e0sperre1: barrier(1),
    e0hydrant: hydrant(),
    e0post: mailbox(),
    e0taxi: taxiSign(),
    e0ampel0: trafficLight(0),
    e0ampel1: trafficLight(1),
    e0ampel2: trafficLight(2),
    e0kegel: cone(),
    e0schirm: umbrella(),
    e0glocke: reception(),
    e0lift: liftLeaf(),
    e0markise0: awningTop(OX),
    e0markise1: awningTop(TEAL),
    e0blende0: valance(OX),
    e0blende1: valance(TEAL),
    e0pfosten: post(),
    e0seile: cables(),
    e0girlande: garland(),
    e0puppe: manikin(),
    e0planet0: planet(TERRA, false),
    e0planet1: planet(JADE, true),
    e0planet2: planet(OX, false),
    e0planet3: planet(GOLD.slice(0, 5), true, true),
    e0planet4: planet(BLOOM.lila, true),
    e0sonne0: sun(0),
    e0sonne1: sun(1),
  };
  for (let k = 0; k < 3; k++) {
    s['e0strahl' + k] = rays(k);
    s['e0koffer' + k] = suitcase(k);
    s['e0plakat' + k] = poster(k);
    s['e0tafel' + k] = board(k);
  }
  for (let k = 0; k < 6; k++) s['e0zeiger' + k] = dial(k);
  for (let k = 0; k < 2; k++) s['e0palme' + k] = palm(8921 + k * 7);
  for (let k = 0; k < 5; k++) s['e0vase' + k] = vase(k);
  Object.keys(BLOOM).forEach((c, k) => (s['e0eimer' + k] = bucket(c)));
  for (const [id, text, arrow] of [
    ['aufzug', 'AUFZÜGE', ''],
    ['warte', 'WARTESAAL', ''],
    ['garten', 'WINTERGARTEN', ''],
    ['garderobe', 'GARDEROBE', ''],
    ['auskunft', 'AUSKUNFT', ''],
    ['wache', 'WACHE', ''],
    ['ausgang', 'AUSGANG', ''],
    ['treppe', 'TREPPE', ''],
    ['fern', 'FERNSPRECHER', ''],
  ]) s['e0s' + id] = sign(text, arrow);
  return s;
}
