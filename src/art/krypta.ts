// Kulisse der Glutkrypta: die Standbilder der Aschekönige, ihr Thron und die Wächter am Tor (aus Stein gehauen, siehe
// relief.ts), Feuerschalen, Ampeln und Totenlichter, Banner, Maßwerk, Urnen, der Zackenkranz der Krone – und die
// Glutechsen. 32 Pixel sind ein Schritt.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';
import { Relief } from './relief';
import { BRASS, KING, KING_WARM, OBSIDIAN } from './tiles/koenige';
import { HEAT } from './tiles/common';

const OUT = hex('#0a0507');
const IRON = ramp('#0c090b', '#1b1518', '#2f262a', '#483b3e', '#67565a', '#94807f');
const CLOTH = ramp('#14060a', '#260a10', '#430f16', '#6b1719', '#93271e');
const ASH = ramp('#191417', '#2b2327', '#433739', '#61514f', '#857370');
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

// ---------------------------------------------------------------- Standbilder

/** Kopf eines Königs: Gesicht, Bart, Reif mit Zacken; (cx, cy) ist die Nasenwurzel */
function haupt(m: Relief, cx: number, cy: number, z: number): void {
  m.ball(cx, cy + 1, 9.5, 13, z, 9);
  m.rod(cx - 7, cy - 1, cx - 2, cy - 0.4, 1.7, 1.7, z + 2.2).rod(cx + 2, cy - 0.4, cx + 7, cy - 1, 1.7, 1.7, z + 2.2);
  m.rod(cx, cy, cx, cy + 6, 1.3, 2.2, z + 3, z + 5);
  m.dent(cx - 4.2, cy + 1.8, 2.6, 1.6, 4).dent(cx + 4.2, cy + 1.8, 2.6, 1.6, 4);
  // Bart bis auf die Brust, in Strähnen
  for (let k = -2; k <= 2; k++) m.rod(cx + k * 3, cy + 9, cx + k * 2.1, cy + 30 - Math.abs(k) * 4, 2.6, 1.8, z + 3 - Math.abs(k), z + 1);
  m.add(cx - 9, cy + 10, cx + 9, cy + 32, (x, y) => Math.sin((y + Math.abs(x - cx) * 1.2) * 0.9) * 0.8);
  // Reif
  m.box(cx - 11, cy - 12, 22, 5, z + 4, 1.4);
  for (let k = -2; k <= 2; k++) m.poly([[cx + k * 4.6 - 2, cy - 11], [cx + k * 4.6, cy - 23 + Math.abs(k) * 2], [cx + k * 4.6 + 2, cy - 11]], z + 3, 1.2);
}

/**
 * Ein Aschekönig auf seinem Thron, fast viermal so hoch wie ein Mensch.
 * kind 0: das Schwert über den Knien, 1: eine brennende Schale in den Händen, 2: der Kopf liegt ihm zu Füßen
 */
function koenig(kind: number): Pix {
  const W = 92,
    H = 128,
    C = W / 2;
  const m = new Relief(W, H);
  // Rückenlehne mit gestuftem Giebel
  m.box(9, 22, W - 18, H - 22, 8, 3).box(15, 12, W - 30, 20, 8, 3).box(23, 4, W - 46, 20, 8, 3);
  m.add(14, 26, W - 14, 90, (x) => (Math.abs(x - C) > 27 && Math.floor(Math.abs(x - C)) % 4 === 0 ? -2.5 : 0));
  // Armlehnen und Sitz
  m.box(4, 74, 17, H - 74, 26, 3).box(W - 21, 74, 17, H - 74, 26, 3).box(16, 82, W - 32, 14, 24, 3);
  // Rumpf, Schultern, Kragen
  m.poly([[27, 42], [65, 42], [70, 60], [66, 90], [26, 90], [22, 60]], 22, 8);
  m.ball(26, 50, 12, 10, 26, 10).ball(66, 50, 12, 10, 26, 10);
  m.add(24, 56, 68, 90, (x) => Math.sin((x - C) * 0.62) * 1.1);
  for (let k = 0; k < 3; k++) m.rod(24 + k * 2, 46 + k * 4, C, 56 + k * 5, 1.8, 1.8, 27).rod(W - 24 - k * 2, 46 + k * 4, C, 56 + k * 5, 1.8, 1.8, 27);
  // Oberarme, Unterarme auf den Lehnen
  m.rod(20, 53, 15, 74, 7, 6, 28, 32).rod(W - 20, 53, W - 15, 74, 7, 6, 28, 32);
  if (kind === 1) {
    m.rod(15, 74, 34, 78, 5.5, 4.5, 34, 42).rod(W - 15, 74, W - 34, 78, 5.5, 4.5, 34, 42);
  } else {
    m.rod(14, 74, 13, 84, 5.5, 5, 34, 38).rod(W - 14, 74, W - 13, 84, 5.5, 5, 34, 38);
    for (let k = 0; k < 4; k++) m.rod(9.5 + k * 2.6, 84, 9 + k * 2.6, 92, 1.4, 1.2, 40, 36).rod(W - 9.5 - k * 2.6, 84, W - 9 - k * 2.6, 92, 1.4, 1.2, 40, 36);
  }
  // Oberschenkel kommen auf uns zu: man sieht die Knie, darunter fällt das Gewand
  for (const s of [-1, 1]) {
    const x = C + s * 13;
    m.poly([[x - 11, 94], [x + 11, 94], [x + 12, H - 8], [x - 12, H - 8]], 36, 6);
    m.ball(x, 93, 11, 10, 44, 10);
    m.add(x - 12, 100, x + 12, H - 8, (px) => Math.sin((px - x) * 0.9) * 1.3);
    m.box(x - 8, H - 9, 16, 9, 44, 3);
  }
  // Schurz zwischen den Knien, mit dem Zeichen des Feuers
  m.poly([[C - 7, 90], [C + 7, 90], [C + 6, 122], [C, 127], [C - 6, 122]], 40, 2);
  if (kind === 2) {
    // der Hals ist gebrochen, der Kopf liegt zwischen den Füßen
    m.poly([[C - 8, 34], [C - 3, 31], [C + 2, 35], [C + 8, 32], [C + 9, 46], [C - 9, 46]], 24, 2);
  } else haupt(m, C, 32, 34);
  if (kind === 0) {
    m.box(6, 86, W - 12, 5, 52, 1.6).box(26, 82, 4, 13, 54, 1.4).box(14, 86.5, 12, 4, 54, 1.4).ball(11, 88.5, 4, 4, 55, 4);
  }
  const p = m.carve(KING, { under: KING_WARM, seed: 50 + kind, base: 0.25 });
  const rng = mulberry32(60 + kind);
  // Augen, Zeichen, Edelsteine
  if (kind !== 2) {
    for (const s of [-1, 1]) {
      p.rect(C + s * 4 - 1, 33, 2, 1, FLAME[3]);
      p.set(C + s * 4 - (s > 0 ? 2 : -1), 33, FLAME[1]);
      p.set(C + s * 4, 34, FLAME[1]);
    }
    p.rect(C - 1, 21, 2, 3, ICE[2]);
    for (const s of [-1, 1]) p.rect(C + s * 6 - 1, 22, 2, 2, FLAME[2]);
  }
  for (let y = 0; y < 13; y++) {
    const half = Math.sin((y / 13) * 2.8) * 3.4 * (0.5 + y / 26);
    for (let x = -4; x < 4; x++) if (Math.abs(x + 0.5) < half) p.set(C + x, 100 + y, HEAT[clamp(1 + Math.floor(y / 4), 0, 4)]);
  }
  if (kind === 1) {
    // die Schale brennt nicht von selbst: kr_flamme steht darin
    for (let y = 0; y < 8; y++) {
      const half = 13 * Math.sqrt(1 - (y / 8.5) ** 2);
      for (let x = Math.ceil(C - half); x < C + half; x++) p.set(x, 74 + y, BRASS[clamp(4 - Math.floor((x - C + half) / (half * 0.5)), 0, 4)]);
    }
    p.rect(C - 12, 73, 24, 2, FLAME[3]);
  }
  if (kind === 2) {
    // die Bruchstelle glüht
    for (let x = C - 7; x < C + 8; x++) p.set(x, 35 + Math.floor(rng() * 2), HEAT[1 + Math.floor(rng() * 3)]);
    const k = new Relief(34, 40);
    haupt(k, 17, 22, 20);
    const kopf = k.carve(KING, { under: KING_WARM, seed: 71, base: 0.3 });
    kopf.outline(OUT);
    // gekippt: Zeile wird Spalte
    for (let y = 0; y < 40; y++) for (let x = 0; x < 34; x++) if (kopf.has(x, y)) p.set(20 + y, H - 34 + x, (kopf.d[(y * 34 + x) * 4] << 16) | (kopf.d[(y * 34 + x) * 4 + 1] << 8) | kopf.d[(y * 34 + x) * 4 + 2]);
  }
  // Sprünge
  for (let k = 0; k < 3; k++) {
    let x = 14 + rng() * 64,
      y = 24 + rng() * 60;
    for (let i = 0; i < 16; i++) {
      if (p.has(Math.round(x), Math.round(y))) p.set(Math.round(x), Math.round(y), i > 4 && i < 11 ? HEAT[1] : KING[0]);
      x += (rng() - 0.5) * 2;
      y += 1;
    }
  }
  p.outline(OUT);
  return p;
}

/** Wächter am Fuß der Freitreppe: in Eisen gehüllt, die Hände auf dem Knauf des Schwerts */
function waechter(): Pix {
  const W = 64,
    H = 118,
    C = W / 2;
  const m = new Relief(W, H);
  // Umhang
  m.poly([[14, 34], [50, 34], [60, 80], [62, H + 12], [2, H + 12], [4, 80]], 12, 7);
  m.add(0, 40, W, H, (x) => (Math.abs(x - C) > 12 ? Math.sin((x - C) * 0.75) * 2.2 : 0));
  // Rumpf und Rock
  m.poly([[20, 36], [44, 36], [45, 66], [49, H + 12], [15, H + 12], [19, 66]], 20, 6);
  m.rod(20, 66, 44, 66, 3, 3, 24);
  m.add(16, 70, 48, H, (x) => Math.sin((x - C) * 1.05) * 1.4);
  // Schulterplatten
  for (const s of [-1, 1]) {
    m.ball(C + s * 16, 40, 11, 9, 28, 9).ball(C + s * 17, 47, 9, 7, 26, 7);
    m.rod(C + s * 18, 48, C + s * 15, 60, 5, 4.4, 26, 30).rod(C + s * 15, 60, C + s * 3, 62, 4.4, 3.6, 30, 36);
  }
  // Helm mit Sehschlitz und Hörnerkranz
  m.poly([[C - 8, 14], [C + 8, 14], [C + 9, 32], [C, 38], [C - 9, 32]], 30, 5);
  m.ball(C, 15, 8.5, 9, 30, 8).rod(C, 8, C, 36, 1.4, 1.6, 33, 34);
  for (const s of [-1, 1]) m.poly(s < 0 ? [[C - 9, 18], [C - 17, 2], [C - 5, 11]] : [[C + 9, 18], [C + 5, 11], [C + 17, 2]], 26, 2);
  // Schwert: Knauf, Parierstange, Klinge bis auf den Boden
  m.ball(C, 55, 4, 4, 42, 4).box(C - 2, 58, 4, 12, 40, 1.2).box(C - 12, 69, 24, 4, 42, 1.4).poly([[C - 4, 73], [C + 4, 73], [C + 3.4, H - 6], [C, H], [C - 3.4, H - 6]], 40, 3.4);
  m.ball(C - 4, 61, 4, 4, 44, 4).ball(C + 4, 63, 4, 4, 44, 4);
  const p = m.carve(KING, { under: KING_WARM, seed: 81, base: 0.3 });
  p.rect(C - 6, 23, 4, 2, FLAME[3]);
  p.rect(C + 2, 23, 4, 2, FLAME[3]);
  p.set(C - 6, 23, FLAME[1]);
  p.set(C + 5, 23, FLAME[1]);
  for (let y = 78; y < 108; y += 6) p.rect(C - 1, y, 2, 3, HEAT[2]);
  p.outline(OUT);
  return p;
}

/** Der leere Thron: Klingen aus Obsidian, in Messing gefasst */
function thron(): Pix {
  const W = 112,
    H = 132,
    C = W / 2;
  const m = new Relief(W, H);
  // Klingen der Lehne, wie ein Fächer
  for (let k = 5; k >= 0; k--) {
    for (const s of k ? [-1, 1] : [1]) {
      const a = s * k * 0.155,
        l = 118 - k * 12;
      const bx = C + s * k * 5,
        by = 100;
      const tx = C + Math.sin(a) * l,
        ty = by - Math.cos(a) * l + 14;
      const nx = Math.cos(a) * 7,
        ny = Math.sin(a) * 7;
      const mx = bx + (tx - bx) * 0.62,
        my = by + (ty - by) * 0.62;
      m.poly([[bx - nx * 0.7, by - ny * 0.7], [mx - nx, my - ny], [tx, ty], [mx + nx, my + ny], [bx + nx * 0.7, by + ny * 0.7]], 30 - k * 3, 5);
    }
  }
  m.poly([[C - 25, 52], [C, 38], [C + 25, 52], [C + 25, 96], [C - 25, 96]], 26, 4).dent(C, 72, 17, 22, 5);
  // Sitz, Lehnen, Stufe
  m.box(C - 32, 90, 64, 20, 38, 3).box(C - 40, 76, 14, H - 76, 44, 3).box(C + 26, 76, 14, H - 76, 44, 3).box(C - 28, 108, 56, H - 108, 34, 3);
  m.ball(C - 33, 76, 8, 8, 50, 8).ball(C + 33, 76, 8, 8, 50, 8);
  const p = m.carve(OBSIDIAN, { under: KING_WARM, seed: 91, base: 0.9 });
  // Messing: Kanten der Lehne, Knäufe, Polster aus rotem Tuch
  for (let x = C - 32; x < C + 32; x++) {
    p.set(x, 90, BRASS[4]);
    p.set(x, 91, BRASS[2]);
    p.set(x, 109, BRASS[3]);
  }
  for (let y = 56; y < 90; y++) for (let x = C - 16; x < C + 16; x++) if (((x + 0.5 - C) / 16) ** 2 + ((y - 74) / 19) ** 2 < 1) p.set(x, y, (x + y) % 8 === 0 || (x - y + 80) % 8 === 0 ? CLOTH[1] : (x + y) % 8 === 4 && (x - y + 80) % 8 === 4 ? BRASS[3] : CLOTH[(x + y) % 8 < 3 ? 4 : 3]);
  for (const s of [-1, 1]) {
    p.disc(C + s * 33, 75, 5.5, 5.5, BRASS[2]);
    p.disc(C + s * 33 - 1, 74, 3.6, 3.6, BRASS[4]);
    p.disc(C + s * 33, 75, 2, 2, FLAME[3]);
  }
  p.disc(C, 49, 4.6, 4.6, BRASS[3]);
  p.disc(C, 49, 3, 3, ICE[1]);
  p.disc(C - 0.6, 48.4, 1.3, 1.3, ICE[3]);
  for (let y = 112; y < 128; y += 5) p.rect(C - 20, y, 40, 1, OBSIDIAN[4]);
  p.outline(OUT);
  return p;
}

/** Liegefigur auf dem Deckel eines Sarkophags, von der Seite: Kissen, Krone, gefaltete Hände, das Schwert auf der Brust */
function liegend(): Pix {
  const m = new Relief(62, 20);
  m.box(0, 16, 62, 4, 14, 1.2).box(2, 11, 12, 6, 16, 2);
  m.ball(11, 8.5, 5.5, 5, 22, 5).ball(8.6, 8, 2, 1.4, 24, 1.4);
  for (let k = 0; k < 3; k++) m.poly([[5 + k * 0.6, 5 + k * 3], [0, 4 + k * 3.4], [5.4, 8 + k * 3]], 20, 0.8);
  m.poly([[15, 9], [26, 6], [44, 9], [57, 10], [57, 17], [15, 17]], 20, 4);
  m.rod(17, 11, 27, 9, 3, 2.4, 24).ball(29, 7, 3.4, 2.6, 25, 2.6).rod(24, 5.6, 52, 8.6, 1.1, 0.9, 26).box(27, 2.6, 1.8, 6, 26, 0.6);
  m.poly([[55, 10], [58, 4], [61, 5], [60, 17], [55, 17]], 22, 2);
  m.add(30, 9, 56, 17, (x) => Math.sin(x * 0.8) * 0.8);
  const p = m.carve(KING, { under: KING_WARM, seed: 95, base: 0.7 });
  p.outline(OUT);
  return p;
}

/** Totenmaske aus Messing für die Wände */
function maske(): Pix {
  const m = new Relief(30, 36);
  m.ball(15, 21, 12, 14.5, 14, 11).rod(15, 15, 15, 23, 1.6, 2.8, 17, 19);
  m.rod(6, 14, 13, 16, 2, 1.7, 16).rod(24, 14, 17, 16, 1.7, 2, 16);
  m.dent(10, 18.4, 3.4, 2.2, 5).dent(20, 18.4, 3.4, 2.2, 5).dent(15, 28.4, 4, 1.7, 4);
  for (let k = -2; k <= 2; k++) m.poly([[15 + k * 5 - 2.4, 11 + Math.abs(k)], [15 + k * 5.6, Math.abs(k) * 1.6], [15 + k * 5 + 2.4, 11 + Math.abs(k)]], 15, 1.2);
  const p = m.carve(BRASS, { seed: 97, base: -0.35 });
  for (const x of [9, 19]) {
    p.rect(x, 18, 2, 1, FLAME[4]);
    p.set(x - 1, 18, FLAME[2]);
    p.set(x + 2, 18, FLAME[2]);
    p.set(x, 19, FLAME[1]);
    p.set(x + 1, 20, FLAME[0]);
  }
  p.outline(OUT);
  return p;
}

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

const inArch = (x: number, y: number, cx: number, half: number, ys: number): boolean =>
  y >= ys ? Math.abs(x - cx) <= half : Math.hypot(x - cx + half, y - ys) <= 2 * half && Math.hypot(x - cx - half, y - ys) <= 2 * half;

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

/** Urnen, wie man sie auf den Boden stellt: hoch, bauchig, zerbrochen */
function urne(kind: number): Pix {
  const W = 26,
    H = 38;
  const p = new Pix(W, H);
  const R = [KING, BRASS, IRON][kind];
  const prof = (t: number): number =>
    kind === 0 ? (t < 0.12 ? 5.5 : t < 0.24 ? 3.6 : 4 + 6.5 * Math.sin((t - 0.2) * 3.3)) : kind === 1 ? (t < 0.2 ? 4 : 4 + 8 * Math.sin((t - 0.16) * 3.2)) : 5 + 6 * Math.sin(t * 2.6);
  const top = kind === 2 ? 14 : kind === 1 ? 8 : 3;
  const rng = mulberry32(110 + kind);
  for (let y = top; y < H - 1; y++) {
    const r = prof((y - top) / (H - 1 - top));
    for (let x = 0; x < W; x++) {
      const X = x + 0.5 - 13;
      if (Math.abs(X) > r) continue;
      if (kind === 2 && y < top + 9 - Math.abs(((x * 3) % 9) - 4) * 1.6) continue;
      const s = (X + r) / (2 * r);
      p.set(x, y, R[clamp(Math.round((R.length - 1) * (1 - Math.abs(s - 0.32) * 1.25)) - (rng() < 0.1 ? 1 : 0), 0, R.length - 1)]);
    }
  }
  if (kind < 2) for (let x = 4; x < 22; x++) if (p.has(x, 21) && (x + 1) % 4 < 2) p.rect(x, 21, 1, 3, HEAT[2]);
  if (kind === 2) for (let x = 6; x < 20; x++) p.rect(x, H - 9 + ((x * 5) % 3), 1, 3, HEAT[(x & 1) + 1]);
  p.outline(OUT);
  return p;
}

/** Aschehaufen, in dem es noch glimmt; kind 1 mit einem Schwert darin */
function asche(kind: number): Pix {
  const p = new Pix(46, kind ? 46 : 18);
  const base = p.h;
  const rng = mulberry32(120 + kind);
  if (kind) {
    // schräg steckt das Schwert eines Leibwächters
    for (let k = 0; k < 34; k++) {
      const x = 27 - k * 0.22,
        y = base - 8 - k;
      if (k < 24) {
        p.set(x - 1, y, IRON[5]);
        p.set(x, y, IRON[4]);
        p.set(x + 1, y, k < 8 ? HEAT[1] : IRON[2]);
      } else if (k < 26) p.rect(x - 6, y, 13, 1, BRASS[k === 25 ? 4 : 2]);
      else p.rect(x - 1, y, 2, 1, k & 1 ? CLOTH[3] : CLOTH[1]);
    }
    p.disc(19.6, base - 43, 2, 2, BRASS[4]);
  }
  for (let x = 1; x < 45; x++) {
    const h = 13 * Math.exp(-(((x - 22) / 13) ** 2)) + Math.sin(x * 0.6) * 1.2 + 1.5;
    for (let y = 0; y < h; y++) p.set(x, base - 1 - y, rng() < 0.07 ? HEAT[Math.floor(rng() * 4)] : ASH[clamp(Math.floor((y / h) * 3.2 + (x < 22 ? 1 : 0) + rng() * 0.9), 0, 4)]);
  }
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

// ---------------------------------------------------------------- Glutechse

/** Glutechse von der Seite: 0 ruht, 1 reckt den Kopf, 2/3 läuft, 4 taucht ein */
function echse(k: number): Pix {
  const W = 34,
    H = 18;
  const p = new Pix(W, H);
  const R = ramp('#160a0c', '#2c1416', '#4a2020', '#73352a', '#a35a3c');
  const run = k === 2 || k === 3;
  const wave = k === 3 ? -1 : 1;
  // Schwanz, Leib, Kopf
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const x = 2 + i * 0.95,
      y = 13.5 - Math.sin(t * 5 * (run ? 1.2 : 0.7)) * (run ? 1.5 * wave : 1.2) * (1 - t);
    const r = 0.6 + 3 * Math.sin(Math.min(1, t * 1.15) * 1.9);
    p.disc(x, y, r, r * 0.85, R[2]);
    p.disc(x, y - r * 0.35, r * 0.7, r * 0.4, R[3]);
    if (i % 3 === 0) {
      p.set(Math.round(x), Math.round(y - r), FLAME[i > 16 ? 3 : 2]);
      p.set(Math.round(x), Math.round(y - r) - 1, FLAME[1]);
    }
  }
  const hy = k === 1 ? 8.5 : k === 4 ? 14 : 11;
  if (k === 1) p.capsule(25, 12.5, 28, 9.5, 2.4, 2.2, [R[2], R[3], R[4]]);
  p.disc(28.6, hy, 3.6, 2.6, R[3]);
  p.disc(31, hy + 0.5, 2, 1.7, R[4]);
  p.set(29, Math.round(hy) - 1, FLAME[4]);
  p.set(30, Math.round(hy) - 1, FLAME[3]);
  // Beine
  const legs = run ? (k === 2 ? [[10, -2], [14, 2], [21, 2], [24, -2]] : [[10, 2], [14, -2], [21, -2], [24, 2]]) : [[10, -1], [14, 1], [21, -1], [24, 1]];
  for (const [x, d] of legs) p.line(x, 14, x + d, 17, R[2]);
  // Glut unter der Haut
  for (const [x, y] of [
    [13, 14],
    [17, 15],
    [20, 13],
    [23, 14],
  ]) {
    p.set(x, y, FLAME[1]);
  }
  p.outline(OUT);
  return p;
}

export function kryptaSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  for (let k = 0; k < 3; k++) s['kr_koenig' + k] = koenig(k);
  s.kr_waechter = waechter();
  s.kr_thron = thron();
  s.kr_krone = krone();
  s.kr_liegend = liegend();
  s.kr_maske = maske();
  s.kr_bogen3 = masswerk(3, 131);
  s.kr_bogen4 = masswerk(4, 132);
  for (let k = 0; k < 3; k++) s['kr_urne' + k] = urne(k);
  for (let k = 0; k < 2; k++) s['kr_asche' + k] = asche(k);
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
  for (let k = 0; k < 5; k++) s['kr_echse' + k] = echse(k);
  return s;
}
