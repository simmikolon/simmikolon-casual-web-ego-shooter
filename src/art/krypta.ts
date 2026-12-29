// Kulisse der Glutkrypta: Feuerschalen, Ampeln und Totenlichter, Banner, Maßwerk, der Zackenkranz der Krone. Die Aschekönige, ihren Thron,
// die Wächter, Urnen und Glutechsen zeichnet deko/krypta.ts. 32 Pixel sind ein Schritt.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';
import { Relief } from './relief';
import { BRASS, KING, KING_WARM } from './tiles/koenige';
import { HEAT } from './tiles/common';

const OUT = hex('#0a0507');
const IRON = ramp('#0c090b', '#1b1518', '#2f262a', '#483b3e', '#67565a', '#94807f');
const CLOTH = ramp('#14060a', '#260a10', '#430f16', '#6b1719', '#93271e');
const FLAME = ['#8c1e08', '#d9480f', '#ff8a1e', '#ffc84a', '#fff0b4'].map((c) => emi(c));
const ICE = ['#0f5a74', '#1f9ec0', '#6fe8ff', '#d8fbff'].map((c) => emi(c));

// ---------------------------------------------------------------- Feuer

/** Lodernde Flamme über (cx, y): `w` halbe Breite, `h` Höhe, `f` Bild (0..3) */
function blaze(p: Pix, cx: number, y: number, w: number, h: number, f: number, R: Col[] = FLAME): void {
  const ph = f * 1.571;
  for (let yy = 0; yy < h; yy++) {
    const t = yy / h;
    for (let x = Math.floor(cx - w - 2); x <= cx + w + 2; x++) {
      const X = (x + 0.5 - cx - Math.sin(t * 4.5 + ph) * w * 0.22 * t) / w;
      // mehrere Zungen: der Rand der Flamme schwankt mit der Zeit
      const tongue = 1 - t - 0.34 * Math.abs(Math.sin(X * 4.1 + ph)) - 0.2 * Math.abs(Math.sin(X * 7.3 - ph * 2));
      const k = tongue - X * X * 0.72 + 0.3 * (1 - t);
      if (k > 0.06) p.set(x, Math.round(y - yy), R[clamp(Math.floor(k * R.length * 1.05), 0, R.length - 1)]);
    }
  }
  // Funken
  const rng = mulberry32(11 + f);
  for (let k = 0; k < 3; k++) p.set(Math.round(cx + (rng() - 0.5) * w * 1.6), Math.round(y - h * (0.75 + rng() * 0.35)), R[2]);
}

/** Feuerschale auf drei Füßen */
function schale(f: number, R: Col[] = FLAME): Pix {
  const p = new Pix(40, 62);
  for (const [x0, x1] of [
    [12, 6],
    [28, 34],
    [20, 20],
  ]) {
    for (let y = 34; y < 61; y++) {
      const t = (y - 34) / 27;
      const x = Math.round(x0 + (x1 - x0) * t * t);
      p.rect(x - 1, y, 2, 1, IRON[x1 === 20 ? 2 : 4]);
      p.set(x + 1, y, IRON[1]);
    }
    p.rect(x1 - 2, 60, 5, 2, IRON[3]);
  }
  p.rect(11, 47, 19, 2, IRON[3]);
  p.rect(11, 47, 19, 1, IRON[5]);
  for (let y = 0; y < 11; y++) {
    const half = 15.5 * Math.sqrt(1 - (y / 11.5) ** 2);
    for (let x = Math.ceil(20 - half); x < 20 + half; x++) p.set(x, 26 + y, IRON[clamp(4 - Math.floor((x - 20 + half) / (half * 0.55)) + (y < 2 ? 2 : 0), 0, 5)]);
  }
  p.rect(4, 25, 32, 2, BRASS[3]);
  p.rect(4, 25, 32, 1, BRASS[4]);
  for (let x = 6; x < 34; x += 7) p.rect(x, 29, 3, 2, R[1]);
  blaze(p, 20, 25, 13, 24, f, R);
  p.outline(OUT);
  return p;
}

/** Großes Feuerbecken für die Sockel an der Freitreppe */
function becken(f: number): Pix {
  const p = new Pix(84, 82);
  const m = new Relief(84, 82);
  m.ball(42, 52, 36, 24, 24).box(4, 50, 76, 6, 26, 2).poly([[30, 72], [54, 72], [60, 82], [24, 82]], 20, 3);
  for (let k = -2; k <= 2; k++) m.ball(42 + k * 13, 64 - k * k * 0.9, 4.5, 4.5, 28, 4);
  // über dem Rand ist nichts als Feuer
  for (let y = 0; y < 50; y++) for (let x = 0; x < 84; x++) m.h[y * 84 + x] = -1e3;
  const s = m.carve(KING, { seed: 3, base: 0.4 });
  blaze(p, 42, 51, 31, 46, f);
  p.blit(s, 0, 0);
  for (let x = 8; x < 76; x++) p.set(x, 50, FLAME[3 - (Math.abs(x - 42) > 26 ? 1 : 0)]);
  p.outline(OUT);
  return p;
}

/** Ampel: ein Käfig voll Glut an drei Ketten; `len` = Länge der Kette, an der sie hängt */
function ampel(f: number, len: number): Pix {
  const p = new Pix(26, len + 34);
  for (let y = 0; y < len; y++) p.set(13, y, IRON[y % 4 < 2 ? 4 : 2]);
  for (let y = 0; y < 15; y++) {
    const c = IRON[y % 4 < 2 ? 4 : 2];
    const t = y / 15;
    p.set(Math.round(13 - t * 9), len + y, c);
    p.set(Math.round(13 + t * 9), len + y, c);
    p.set(13, len + y, IRON[y % 4 < 2 ? 3 : 1]);
  }
  blaze(p, 13, len + 22, 7, 14, f);
  for (let y = 0; y < 13; y++) {
    const half = y < 3 ? 10.5 : 10 * Math.sqrt(1 - ((y - 3) / 10.5) ** 2);
    for (let x = Math.ceil(13 - half); x < 13 + half; x++) {
      const rib = (x - 13 + 20) % 5 === 0 || y < 3 || y > 10;
      p.set(x, len + 15 + y, rib ? BRASS[y === 0 ? 4 : x < 13 ? 3 : 1] : FLAME[clamp(3 - Math.floor(y / 3) + ((x + y + f) % 4 === 0 ? 1 : 0), 0, 4)]);
    }
  }
  p.rect(12, len + 28, 3, 3, BRASS[2]);
  p.outline(OUT);
  return p;
}

/** Gischt am Fuß eines Glutfalls: Spritzer und glühender Dunst */
function gischt(f: number): Pix {
  const p = new Pix(48, 26);
  const rng = mulberry32(40);
  for (let k = 0; k < 34; k++) {
    const a = rng() * Math.PI,
      v = 0.5 + rng() * 0.6,
      t0 = rng();
    const t = (t0 + f / 4) % 1;
    const x = 24 + Math.cos(a) * v * t * 26,
      y = 25 - Math.sin(a) * v * 40 * t + 30 * t * t;
    if (y > 25.5) continue;
    const c = FLAME[clamp(4 - Math.floor(t * 4.6), 0, 4)];
    p.set(Math.round(x), Math.round(y), c);
    if (t < 0.5) p.set(Math.round(x) + 1, Math.round(y), c);
  }
  // Schaum: Buckel, die auf und ab gehen
  for (let k = 0; k < 7; k++) {
    const x = 7 + k * 5.7,
      r = (2.4 + 2.2 * Math.sin(k * 2.4 + f * 1.571)) * (1 - ((x - 24) / 27) ** 2) + 1;
    for (let yy = -5; yy <= 0; yy++) for (let xx = -5; xx <= 5; xx++) {
      const d = Math.hypot(xx, yy * 1.15);
      if (d < r + 0.5) p.set(Math.round(x + xx), 25 + yy, FLAME[clamp(4 - Math.floor(d * 0.75) - (yy < -2 ? 1 : 0), 1, 4)]);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Krone

/** Der Zackenkranz: die Krone der Totenmaske, wo sie über die Mauer hinausragt; in der Mitte bleibt Platz für den Mond */
function krone(): Pix {
  const W = 384,
    H = 92,
    C = W / 2;
  const m = new Relief(W, H);
  for (let k = 0; k < 7; k++) {
    const h = [16, 30, 47, 61, 71, 60, 40][k];
    for (const s of k ? [-1, 1] : [1]) {
      const x = C + s * k * 24;
      m.poly([[x - 10, H], [x - 9, H - h * 0.45], [x + s * k * 0.8, H - h - 6], [x + 9, H - h * 0.45], [x + 10, H]], 22, 7);
      m.rod(x, H, x + s * k * 0.6, H - h + 3, 2, 1, 24);
    }
  }
  const p = m.carve(KING, { under: KING_WARM, seed: 99, base: 0.2 });
  for (let k = -6; k <= 6; k++) {
    if (!k) continue;
    const x = C + k * 24,
      y = H - [16, 30, 47, 61, 71, 60, 40][Math.abs(k)] * 0.45;
    p.disc(x, y, 3.8, 5, BRASS[1]);
    p.disc(x, y, 2.6, 3.8, (k & 1 ? ICE : FLAME)[2]);
    p.disc(x - 0.6, y - 1, 1.1, 1.4, (k & 1 ? ICE : FLAME)[3]);
  }
  // die äußerste Zacke links ist abgebrochen
  for (let y = 0; y < H - 34; y++) for (let x = C - 6 * 24 - 16; x < C - 6 * 24 + 12; x++) if (y < H - 36 + ((x * 7) % 5)) p.erase(x, y);
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Einbauten

/** Maßwerk eines Bogens von `cells` Schritten: ein großer Spitzbogen, in den Zwickeln Fischblasen, in denen es glüht */
function masswerk(cells: number, seed: number): Pix {
  const W = cells * 32,
    H = 30,
    C = W / 2;
  const p = new Pix(W, H);
  // flacher Spitzbogen: zwei Kreisbogen, die sich in der Mitte treffen
  const open = (x: number, y: number): boolean => {
    const u = Math.abs(x - C);
    if (u < C - 5 && y > 5 + (u / (C - 5)) ** 2 * 25 - Math.max(0, 3 - u) * 0.9) {
      // Nasen am Bogen
      return !(Math.hypot(u - (C - 5) * 0.62, y - 13) < 2.6);
    }
    return Math.hypot((u - (C - 9)) / 1.25, y - 9) < 3.4 || Math.hypot((u - (C - 21)) / 1.6, y - 6.2) < 2;
  };
  const rng = mulberry32(seed);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const X = x + 0.5,
        Y = y + 0.5;
      if (open(X, Y)) continue;
      const lit = open(X, Y + 1.5),
        dark = open(X, Y - 1.5) || open(X + 1.5, Y);
      p.set(x, y, y < 2 ? KING[5 - y] : lit ? KING_WARM[4] : dark ? KING[0] : KING[2 + (rng() < 0.12 ? 1 : 0) - (rng() < 0.12 ? 1 : 0)]);
    }
  }
  return p;
}

/** Banner der Aschekönige: schwarzrot, darauf die Krone über der Flamme, der Saum verbrannt */
function banner(f: number): Pix {
  const W = 36,
    H = 88;
  const p = new Pix(W, H);
  const rng = mulberry32(101);
  const fray = Array.from({ length: W }, () => rng());
  const sway = (y: number): number => Math.round(Math.sin(((y - 4) / (H - 4)) * 5 - f * 1.571) * 2.2 * ((y - 4) / (H - 4)));
  for (let y = 4; y < H; y++) {
    const t = (y - 4) / (H - 4);
    for (let x = 4; x < W - 4; x++) {
      const end = H - 5 - fray[x] * 13 - Math.abs(Math.sin(x * 0.5)) * 7;
      if (y > end) continue;
      const fold = Math.sin(x * 0.52 + t * 3 - f * 1.571) * 0.8;
      let c: Col = CLOTH[clamp(Math.round(2 + fold), 0, 4)];
      if (x < 6 || x > W - 7) c = BRASS[x === 4 || x === W - 5 ? 1 : 3];
      if (y > end - 7) c = rng() < 0.5 ? CLOTH[0] : OUT;
      if (y > end - 1.6) c = HEAT[1 + ((x + f) % 3)];
      p.set(x + sway(y), y, c);
    }
  }
  const mark = (x: number, y: number, c: Col): void => p.set(x + sway(y), y, c);
  // Krone
  for (let x = 9; x < 27; x++) for (let y = 0; y < 13; y++) {
    const peak = 7 - Math.abs(((x - 9) % 6) - 2.5) * 2.4;
    if (y > 7 - peak && y < 12) mark(x, 18 + y, BRASS[y > 9 ? 2 : x % 6 < 3 ? 4 : 3]);
  }
  // Flamme
  for (let y = 0; y < 26; y++) {
    const t = 1 - y / 26;
    const half = Math.sin(t * 2.75) * 7 * (1 - t * 0.5);
    for (let x = 8; x < 28; x++) {
      const d = Math.abs(x + 0.5 - 18 - Math.sin(t * 6) * 1.8);
      if (d < half) mark(x, 34 + y, d < half * 0.4 ? HEAT[4] : d < half * 0.72 ? HEAT[3] : HEAT[2]);
    }
  }
  p.rect(1, 1, W - 2, 3, IRON[3]);
  p.rect(1, 1, W - 2, 1, IRON[5]);
  p.disc(2, 2.5, 2, 2, BRASS[3]);
  p.disc(W - 2, 2.5, 2, 2, BRASS[3]);
  p.outline(OUT);
  return p;
}

/** Totenlichter in kaltem Feuer: kleine Schalen auf dem Rand der Zisterne */
function lichter(f: number): Pix {
  const p = new Pix(38, 22);
  for (const [x, y, k] of [
    [7, 20, 0],
    [19, 21, 1],
    [31, 19, 2],
  ]) {
    p.disc(x, y - 1, 5, 2.4, BRASS[1]);
    p.rect(x - 5, y - 4, 10, 2, BRASS[3]);
    p.rect(x - 5, y - 4, 10, 1, BRASS[4]);
    blaze(p, x, y - 5, 4, 11 - k, f + k, ICE);
  }
  p.outline(OUT);
  return p;
}

export function kryptaSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  s.kr_krone = krone();
  s.kr_bogen3 = masswerk(3, 131);
  s.kr_bogen4 = masswerk(4, 132);
  for (let f = 0; f < 4; f++) {
    s['kr_schale' + f] = schale(f);
    s['kr_kalt' + f] = schale(f, ICE);
    s['kr_becken' + f] = becken(f);
    s['kr_ampel' + f] = ampel(f, 6);
    s['kr_ampelh' + f] = ampel(f, 52);
    s['kr_gischt' + f] = gischt(f);
    s['kr_banner' + f] = banner(f);
    s['kr_lichter' + f] = lichter(f);
    const p = new Pix(28, 30);
    blaze(p, 14, 29, 11, 26, f);
    s['kr_flamme' + f] = p;
  }
  return s;
}
