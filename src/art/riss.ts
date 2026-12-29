// Kulisse des Weltenrisses: was im Schnee steht (Pilger, die im Gebet erfroren sind, Galgen, Richtrad, Scheiterhaufen, tote
// Fichten), was darunter aus der Erde hängt (Wurzeln, Särge, Eiszapfen) – und der Titan, der aus dem Glutsee steigt.
// Dazu Bekanntes aus den ersten Arenen, auf das es geschneit hat: verschneit() legt Schnee auf jedes fertige Bild.
// 32 Pixel sind ein Schritt.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';
import { Relief } from './relief';
import { drawSkull } from './schaedel';
import { BONE, HEAT, IRON, WOOD } from './tiles/common';
import { KING, KING_WARM } from './tiles/koenige';
import { SNOW } from './tiles/riss';

const OUT = hex('#08060d');
const PITCH = hex('#060409');
/** Haut, die der Frost blau gemacht hat; gefrorenes Tuch; altes Blut */
const DEAD = ramp('#1e1a2a', '#38344a', '#5b586f', '#85839a', '#aeadc0', '#d3d2de');
const RAGS = ramp('#0e0b14', '#1d1826', '#302839', '#48394a', '#64505c', '#866f74');
const GORE = ramp('#1f0508', '#3c080d', '#631016', '#8c1c1f', '#b23330');
const CHAR = ramp('#070406', '#130b0c', '#231414', '#38201c', '#533026', '#784a34');
const ICE = ramp('#10204a', '#1d3a70', '#34609c', '#5f93c8', '#a0cbea', '#e4f6ff');
const NEEDLE = ramp('#07080f', '#0f121d', '#191e2d', '#262d40', '#363f55');
const ROPE = ramp('#2a1d14', '#5a4229', '#8d6d44');
const FLAME = ['#d9480f', '#ff8a1e', '#ffc84a', '#fff0b4'].map((c) => emi(c));
const COLD = ['#1f8ec0', '#6fe0ff', '#dcfbff'].map((c) => emi(c));

// ---------------------------------------------------------------- Schnee auf allem

/**
 * Legt Schnee auf ein fertiges Bild: überall, wo die Figur nach oben endet, und umso dicker, je flacher sie dort ist.
 * `k` = wie viel; was leuchtet, bleibt frei. Das Bild wird oben etwas höher.
 */
function verschneit(src: Pix, seed: number, k = 1): Pix {
  const pad = Math.ceil(4 * k);
  const p = new Pix(src.w, src.h + pad);
  p.blit(src, 0, pad);
  const rng = mulberry32(seed);
  const solid = (x: number, y: number): boolean => x >= 0 && x < src.w && y >= 0 && y < src.h && src.d[(y * src.w + x) * 4 + 3] === 255;
  const any = (x: number, y: number): boolean => src.has(x, y);
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      if (y < 1 || !solid(x, y) || any(x, y - 1) || any(x, y - 2)) continue;
      // wie flach ist es hier? So weit nach links und rechts liegt die Kante auf fast derselben Höhe
      let flat = 0;
      for (const s of [-1, 1]) {
        let Y = y;
        for (let i = 1; i <= 5; i++) {
          const X = x + s * i;
          const n = [0, -1, 1].find((d) => solid(X, Y + d) && !any(X, Y + d - 1));
          if (n === undefined) break;
          Y += n;
          flat++;
        }
      }
      if (flat < 2 && rng() < 0.35) continue;
      const d = Math.min(4 * k, 0.8 + flat * 0.42 * k + rng() * 0.9);
      for (let j = 0; j < d; j++) p.set(x, y + pad - j, SNOW[j >= d - 1 ? 5 : j === 0 ? 2 : 4]);
      if (flat > 3) p.set(x, y + pad + 1, SNOW[1]);
      // da und dort hängt ein Zapfen herab
      if (rng() < 0.05 * k && flat > 2) for (let j = 1; j < 3 + rng() * 5; j++) p.set(x, y + pad + 1 + j, ICE[4]);
    }
  }
  return p;
}

/** Eiszapfen und Reif am unteren Rand einer Figur */
function vereist(p: Pix, seed: number, n: number): Pix {
  const rng = mulberry32(seed);
  for (let k = 0; k < n; k++) {
    const x = Math.floor(rng() * p.w);
    for (let y = p.h - 2; y > 0; y--) {
      if (!p.has(x, y) || p.has(x, y + 1)) continue;
      const l = 2 + rng() * 6;
      for (let j = 1; j < l; j++) p.set(x, y + j, ICE[j > l - 2 ? 5 : 4]);
      break;
    }
  }
  return p;
}

// ---------------------------------------------------------------- Die Pilger

/** Im Gebet erfroren: kniend, die Hände gefaltet. kind 1: der Kopf ist abgeschlagen, 2: er schreit zum Himmel */
function beter(kind: number): Pix {
  const W = 46,
    H = 58,
    cx = 23;
  const m = new Relief(W, H);
  // Kutte: ein Kegel, der am Boden in Falten ausläuft
  m.poly([[17, 20], [29, 20], [38, 44], [42, 58], [4, 58], [8, 44]], 12, 7);
  m.ball(cx, 28, 12, 13, 18, 10);
  m.rod(12, 26, 17, 40, 5, 4.5, 20, 23).rod(34, 26, 29, 40, 5, 4.5, 20, 23);
  m.rod(12, 52, 20, 54, 5, 5, 17).rod(34, 52, 26, 54, 5, 5, 17);
  m.add(0, 34, W, H, (x, y) => Math.sin(x * 0.9 + Math.sin(y * 0.2) * 2) * 1.1 * clamp((y - 34) / 12, 0, 1));
  if (kind !== 1) m.ball(cx, kind === 2 ? 12 : 14, 8.5, 9.5, 25, 9).rod(cx - 8, 20, cx + 8, 20, 4, 4, 20);
  const p = m.carve(RAGS, { seed: 2001 + kind, base: 0.5, grain: 0.08 });
  // die Hände, aneinandergefroren
  p.capsule(17, 40, 22, 33, 1.8, 1.6, DEAD);
  p.capsule(29, 40, 24, 33, 1.8, 1.6, DEAD);
  p.line(22, 33, 23, 27, DEAD[4]);
  p.line(24, 33, 23, 27, DEAD[3]);
  if (kind === 1) {
    // der Stumpf; der Kopf liegt vor ihm im Schnee
    p.disc(cx, 19, 5, 2.6, GORE[1]);
    p.disc(cx, 18.6, 3, 1.5, GORE[3]);
    p.rect(cx - 1, 16, 2, 3, BONE[4]);
    for (const [x, y0, n] of [[19, 20, 16], [22, 21, 24], [27, 20, 11], [25, 21, 6]]) for (let y = y0; y < y0 + n; y++) p.set(x + (y % 7 === 0 ? 1 : 0), y, GORE[y > y0 + n - 3 ? 3 : 2]);
    p.ball(35, 53, 4.6, 4.4, DEAD);
    p.set(33, 53, PITCH);
    p.set(36, 53, PITCH);
    p.rect(33, 55, 3, 1, PITCH);
  } else {
    const y = kind === 2 ? 11 : 15;
    p.disc(cx, y, 5.4, 6.4, PITCH);
    p.ball(cx, y + 0.8, 4.4, 5.2, DEAD);
    p.rect(cx - 3, y, 2, 2, PITCH);
    p.rect(cx + 1, y, 2, 2, PITCH);
    if (kind === 2) p.disc(cx, y + 4.2, 1.8, 2.4, PITCH);
    else p.rect(cx - 1, y + 4, 2, 1, PITCH);
    for (let k = 0; k < 4; k++) p.set(cx - 3 + k * 2, y + 6 + (k & 1), ICE[5]);
  }
  p.outline(OUT);
  return vereist(verschneit(p, 2011 + kind, 1.2), 2021 + kind, 9);
}

/** Ein Gehängter: hängt an (x, y), pendelt um `a` */
function gehaengt(p: Pix, x: number, y: number, rope: number, a: number, seed: number): void {
  const rng = mulberry32(seed);
  const at = (d: number, side = 0): [number, number] => [x + Math.sin(a) * d + Math.cos(a) * side, y + Math.cos(a) * d - Math.sin(a) * side];
  const [nx, ny] = at(rope);
  p.line(x, y, nx, ny, ROPE[1]);
  p.line(x + 1, y, nx + 1, ny, ROPE[0]);
  const limb = (d0: number, s0: number, d1: number, s1: number, r0: number, r1: number, R: Col[]): void => {
    const [ax, ay] = at(rope + d0, s0),
      [bx, by] = at(rope + d1, s1);
    p.capsule(ax, ay, bx, by, r0, r1, R);
  };
  limb(32, -2.5, 52, -3.5, 2.6, 1.8, RAGS);
  limb(32, 2.5, 50, 3, 2.6, 1.8, RAGS);
  limb(51, -3.6, 55, -4, 1.8, 1.4, DEAD);
  limb(10, 0, 32, 0, 6, 5.4, RAGS);
  limb(12, -6, 28, -7.5, 2.2, 1.7, RAGS);
  limb(12, 6, 29, 7, 2.2, 1.7, RAGS);
  limb(28, -7.5, 33, -7.6, 1.5, 1.2, DEAD);
  limb(29, 7, 34, 7, 1.5, 1.2, DEAD);
  // der Kopf ist zur Seite geknickt
  const [hx, hy] = at(rope + 4.5, seed & 1 ? 2.4 : -2.4);
  p.ball(hx, hy, 4.2, 4.6, DEAD);
  p.set(hx - 2, hy, PITCH);
  p.set(hx + 1, hy, PITCH);
  p.rect(hx - 1, hy + 2, 2, 2, PITCH);
  // aufgeschlitzt: was herausfiel, ist gefroren
  const [gx, gy] = at(rope + 24);
  p.disc(gx, gy, 3.2, 3.6, GORE[1]);
  for (let k = 0; k < 3; k++) {
    let q = gx - 2 + k * 2;
    for (let j = 0; j < 9 + rng() * 9; j++) {
      p.set(q, gy + 2 + j, GORE[2 + (j & 1)]);
      if (rng() < 0.4) q += rng() < 0.5 ? 1 : -1;
    }
  }
}

/** Galgen für zwei, im Wind */
function galgen(frame: number): Pix {
  const p = new Pix(104, 140);
  const a = [-0.07, 0, 0.07, 0][frame];
  const post = (x: number, y0: number, w: number): void => {
    for (let y = y0; y < 140; y++) for (let i = 0; i < w; i++) p.set(x + i, y, WOOD[clamp((i === 0 ? 4 : i === w - 1 ? 0 : 2) + ((y * 7 + i * 3) % 13 === 0 ? -1 : 0), 0, 5)]);
  };
  post(48, 6, 6);
  for (let x = 6; x < 98; x++) for (let i = 0; i < 6; i++) p.set(x, 8 + i, WOOD[clamp((i === 0 ? 5 : i === 5 ? 0 : 2) + ((x * 5 + i) % 17 === 0 ? -1 : 0), 0, 5)]);
  for (const s of [-1, 1]) for (let k = 0; k < 20; k++) for (let i = 0; i < 4; i++) p.set(51 + s * k, 34 - k + i, WOOD[i === 0 ? 4 : i === 3 ? 0 : 2]);
  gehaengt(p, 16, 14, 15, a, 2031);
  gehaengt(p, 87, 14, 24, -a * 0.8, 2032);
  // ein leerer Strick
  for (let y = 14; y < 30; y++) p.set(70 + Math.round(Math.sin(a) * (y - 14) * 0.8), y, ROPE[y % 3 ? 1 : 2]);
  const lx = 70 + Math.round(Math.sin(a) * 13);
  for (let k = 0; k < 14; k++) p.set(lx + Math.cos((k / 14) * 6.28) * 3, 34 + Math.sin((k / 14) * 6.28) * 4.4, ROPE[1 + (k & 1)]);
  p.outline(OUT);
  return verschneit(p, 2035, 1);
}

/** Richtrad auf dem Pfahl, darauf geflochten, was von einem übrig ist; ein Rabe sitzt dabei */
function rad(): Pix {
  const p = new Pix(84, 128);
  for (let y = 26; y < 128; y++) for (let i = 0; i < 5; i++) p.set(40 + i, y, WOOD[clamp((i === 0 ? 4 : i === 4 ? 0 : 2) - ((y * 5 + i) % 11 === 0 ? 1 : 0), 0, 5)]);
  const ell = (rx: number, ry: number, y: number, w: number, hi: number): void => {
    for (let a = 0; a < 6.283; a += 0.012) {
      const x = 42 + Math.cos(a) * rx,
        Y = y + Math.sin(a) * ry;
      for (let i = 0; i < w; i++) p.set(x, Y + i, WOOD[clamp(hi - i + (Math.sin(a) > 0 ? 0 : -1), 0, 5)]);
    }
  };
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * 6.283 + 0.2;
    p.line(42, 26, 42 + Math.cos(a) * 34, 26 + Math.sin(a) * 9, WOOD[2]);
    p.line(42, 27, 42 + Math.cos(a) * 34, 27 + Math.sin(a) * 9, WOOD[0]);
  }
  ell(35, 9.5, 25, 4, 4);
  p.disc(42, 26, 6, 3, WOOD[3]);
  // der Geräderte: Glieder durch die Speichen gezogen
  p.capsule(30, 20, 52, 21, 5.4, 4.6, RAGS);
  p.capsule(52, 21, 66, 31, 3, 2.4, RAGS);
  p.capsule(66, 31, 69, 48, 2.2, 1.5, DEAD);
  p.capsule(48, 23, 55, 36, 2.8, 2.2, RAGS);
  p.capsule(55, 36, 50, 50, 2, 1.4, DEAD);
  p.capsule(29, 22, 16, 30, 2.2, 1.8, DEAD);
  p.capsule(16, 30, 13, 46, 1.7, 1.2, DEAD);
  p.ball(23, 16, 4.6, 4.8, DEAD);
  p.rect(20, 16, 2, 2, PITCH);
  p.rect(24, 16, 2, 2, PITCH);
  p.disc(22, 20, 1.6, 1.8, PITCH);
  for (let i = 0; i < 4; i++) p.line(35 + i * 4, 16, 34 + i * 4, 24, BONE[i & 1 ? 3 : 4]);
  p.disc(41, 21, 6, 2.6, GORE[1]);
  for (const [x, n] of [[38, 26], [43, 14], [47, 34], [33, 18]]) for (let y = 28; y < 28 + n; y++) p.set(x + (y % 9 === 0 ? 1 : 0), y, GORE[y > 25 + n ? 3 : 2]);
  // der Rabe
  p.ball(58, 13, 4.4, 3.4, ramp('#07060c', '#100e18', '#1c1928', '#2e2a42'));
  p.ball(55, 9, 2.4, 2.3, ramp('#07060c', '#100e18', '#1c1928', '#2e2a42'));
  p.line(53, 9, 50, 11, IRON[4]);
  p.line(61, 14, 67, 18, hex('#100e18'));
  p.set(55, 8, emi('#ffc84a'));
  p.outline(OUT);
  return verschneit(p, 2041, 1);
}

/** Gepfählt. kind 1: nur noch das Gerippe, mit Lumpen */
function pfahl(kind: number): Pix {
  const p = new Pix(48, 118);
  for (let y = 4; y < 118; y++) {
    const w = clamp((y - 2) * 0.28, 1, 4);
    for (let i = 0; i < w; i++) p.set(22 + i, y, WOOD[i === 0 ? 4 : i > 2 ? 0 : 2]);
  }
  const R = kind ? BONE : DEAD;
  // Leib: der Pfahl ist unten hinein- und oben an der Schulter herausgetreten
  p.capsule(24, 24, 23, 46, 6.6, 5, kind ? RAGS : RAGS);
  p.capsule(17, 26, 8, 40, 2.4, 1.9, R);
  p.capsule(8, 40, 7, 54, 1.8, 1.2, R);
  p.capsule(30, 26, 38, 41, 2.4, 1.9, R);
  p.capsule(38, 41, 41, 54, 1.8, 1.2, R);
  p.capsule(20, 47, 15, 66, 3, 2.2, kind ? BONE : RAGS);
  p.capsule(15, 66, 17, 82, 2, 1.4, R);
  p.capsule(26, 47, 32, 65, 3, 2.2, kind ? BONE : RAGS);
  p.capsule(32, 65, 29, 83, 2, 1.4, R);
  if (kind) {
    for (let i = 0; i < 5; i++) {
      p.line(18, 26 + i * 4, 30, 26 + i * 4, BONE[4]);
      p.line(18, 27 + i * 4, 30, 27 + i * 4, PITCH);
    }
    drawSkull(p, 16, 9, { size: 15, yaw: -0.5, pitch: 0.4 });
  } else {
    p.ball(16, 17, 5, 5.6, DEAD);
    p.rect(12, 17, 2, 2, PITCH);
    p.rect(17, 17, 2, 2, PITCH);
    p.disc(15, 21.5, 1.8, 2.4, PITCH);
    for (let k = 0; k < 6; k++) p.set(12 + k * 1.6, 12 + (k & 1), RAGS[1]);
    p.disc(24, 40, 3, 5, GORE[1]);
  }
  for (let y = 10; y < 26; y++) p.set(22 + (y & 1), y, GORE[2]);
  for (let y = 50; y < 104; y++) {
    if (y % 5) p.set(23, y, GORE[y < 80 ? 2 : 1]);
    if (y < 76) p.set(25, y, GORE[3 - (y & 1)]);
  }
  p.outline(OUT);
  return verschneit(p, 2051 + kind, 0.9);
}

/** Scheiterhaufen: noch heiß, am Pfahl hängt, wer brannte */
function scheiter(frame: number): Pix {
  const p = new Pix(76, 100);
  const rng = mulberry32(2061);
  for (let y = 4; y < 88; y++) for (let i = 0; i < 6; i++) p.set(35 + i, y, CHAR[i === 0 ? 4 : i === 5 ? 0 : 2 + ((y * 3 + i * 5) % 9 === 0 ? 1 : 0)]);
  // der Verbrannte: in Ketten, das Maul noch offen
  p.capsule(38, 28, 38, 52, 6, 4.6, CHAR);
  p.capsule(32, 28, 27, 42, 2.4, 2, CHAR);
  p.capsule(27, 42, 33, 54, 1.9, 1.5, CHAR);
  p.capsule(44, 28, 49, 41, 2.4, 2, CHAR);
  p.capsule(49, 41, 43, 54, 1.9, 1.5, CHAR);
  p.capsule(36, 52, 33, 74, 2.8, 2, CHAR);
  p.capsule(40, 52, 44, 74, 2.8, 2, CHAR);
  drawSkull(p, 38, 9, { size: 17, R: CHAR, base: 0.9, pitch: -0.25, glow: [HEAT[1], HEAT[frame === 1 ? 5 : 3]] });
  for (let i = 0; i < 4; i++) p.line(33, 31 + i * 4, 43, 31 + i * 4, i & 1 ? CHAR[5] : HEAT[(i + frame) % 3]);
  for (const y of [36, 46, 60]) for (let x = 28; x < 49; x++) p.set(x, y + ((x + 1) >> 1) % 2, IRON[x & 1 ? 4 : 2]);
  // Scheite, kreuz und quer; dazwischen glüht es
  p.disc(38, 92, 30, 9, HEAT[0]);
  p.disc(38, 92, 21, 6, HEAT[1 + (frame % 2)]);
  for (let k = 0; k < 17; k++) {
    const x = 7 + rng() * 58,
      y = 78 + rng() * 18,
      a = (rng() - 0.5) * 1.3,
      l = 9 + rng() * 9;
    const dx = Math.cos(a) * l,
      dy = Math.sin(a) * l;
    p.capsule(x - dx * 0.5, y - dy * 0.5, x + dx * 0.5, y + dy * 0.5, 2.6, 2.4, CHAR);
    if (rng() < 0.6) p.line(x - dx * 0.3, y - dy * 0.3 + 1, x + dx * 0.4, y + dy * 0.4 + 1, HEAT[(k + frame) % 4]);
  }
  for (let k = 0; k < 6; k++) {
    const x = 14 + k * 9.5,
      h = 6 + ((k * 7 + frame * 5) % 9);
    for (let j = 0; j < h; j++) {
      const w = (1 - j / h) * 2.6;
      for (let i = -w; i <= w; i++) p.set(x + i + Math.sin(j * 0.6 + frame * 2 + k) * 1.2, 82 - j, FLAME[clamp(Math.floor((1 - j / h) * 3.4 - Math.abs(i) * 0.5), 0, 3)]);
    }
  }
  for (let k = 0; k < 7; k++) p.set(12 + ((k * 23 + frame * 9) % 54), 72 - ((k * 17 + frame * 13) % 62), FLAME[1 + (k & 1)]);
  p.outline(OUT);
  return p;
}

/** Hände, die aus dem Schnee greifen (kind 1: Gebein) */
function haende(kind: number): Pix {
  const p = new Pix(44, 34);
  const R = kind ? BONE : DEAD;
  const hand = (x: number, h: number, lean: number, s: number): void => {
    const tx = x + lean,
      ty = 34 - h;
    p.capsule(x, 34, tx, ty, 2.6, 2, R);
    p.ball(tx, ty - 1.5, 3, 2.8, R);
    for (let k = 0; k < 4; k++) {
      const a = -1.9 + k * 0.42 + lean * 0.03;
      const kx = tx + Math.cos(a) * 5,
        ky = ty - 2 + Math.sin(a) * 5;
      p.line(tx + (k - 1.5) * 1.2, ty - 3, kx, ky, R[4]);
      p.line(kx, ky, kx + s * 1.5, ky - 2.5 + k * 0.7, R[kind ? 5 : 3]);
    }
    p.line(tx - s * 2, ty, tx - s * 6, ty - 3, R[3]);
    if (!kind) p.set(tx, ty + 3, GORE[2]);
  };
  hand(12, 17, 2, 1);
  hand(31, 13, -3, -1);
  p.outline(OUT);
  // der Schnee, den sie aufgeworfen haben
  for (const [cx, r] of [[12, 9], [31, 10]]) for (let x = -r; x <= r; x++) for (let y = 0; y < 4 * Math.sqrt(Math.max(0, 1 - (x / r) ** 2)); y++) p.set(cx + x, 33 - y, SNOW[y > 2 ? 5 : 3 + (x < 0 ? 1 : 0)]);
  return p;
}

/** Einer liegt im Schnee, halb zugeweht. kind 1: die Raben waren schon da */
function leiche(kind: number): Pix {
  const p = new Pix(74, 24);
  p.capsule(22, 15, 46, 16, 6, 5, RAGS);
  p.capsule(46, 16, 68, 19, 3, 2, RAGS);
  p.capsule(44, 18, 62, 21, 3, 2.2, RAGS);
  p.capsule(24, 12, 34, 5, 2.2, 1.6, DEAD);
  p.capsule(34, 5, 41, 9, 1.6, 1.2, DEAD);
  p.ball(13, 14, 5.2, 5.4, DEAD);
  p.rect(9, 12, 2, 2, PITCH);
  p.rect(13, 12, 2, 2, PITCH);
  p.disc(11, 17, 1.7, 2, PITCH);
  if (kind) {
    p.disc(34, 14, 6.4, 3.6, GORE[1]);
    for (let i = 0; i < 5; i++) p.line(28 + i * 3, 10, 29 + i * 3, 17, BONE[i & 1 ? 3 : 4]);
    p.disc(36, 18, 3, 1.6, GORE[3]);
  } else {
    // ein Pfeil im Rücken
    p.line(33, 12, 42, 0, WOOD[4]);
    p.line(40, 2, 44, 1, DEAD[5]);
    p.line(39, 0, 43, 3, DEAD[4]);
  }
  p.outline(OUT);
  const rng = mulberry32(2071 + kind);
  for (let x = 0; x < 74; x++) {
    const h = 3 + 2.4 * Math.sin(x * 0.17 + kind) + 1.6 * Math.sin(x * 0.41) + (x > 48 ? 3 : 0);
    const f = Math.min(1, Math.min(x, 73 - x) / 9);
    for (let y = 0; y < h * f; y++) p.set(x, 23 - y, y > h * f - 1.3 ? SNOW[5] : rng() < 0.12 && Math.abs(x - 34) < 14 ? GORE[3] : SNOW[3]);
  }
  return verschneit(p, 2075 + kind, 0.8);
}

/** Wegkreuz: einer ist noch darangenagelt. kind 1: es steht schief, und er ist nur noch Gebein */
function kreuz(kind: number): Pix {
  const p = new Pix(64, 104);
  const lean = kind ? 0.12 : -0.03;
  const at = (x: number, y: number): [number, number] => [32 + (x - 32) * Math.cos(lean) - (y - 104) * -Math.sin(lean), 104 + (y - 104) * Math.cos(lean) + (x - 32) * Math.sin(lean)];
  const beam = (ax: number, ay: number, bx: number, by: number, r: number): void => {
    const [a, b] = at(ax, ay),
      [c, d] = at(bx, by);
    p.capsule(a, b, c, d, r, r, WOOD);
  };
  beam(32, 4, 32, 104, 3.2);
  beam(6, 24, 58, 24, 3);
  const R = kind ? BONE : DEAD;
  const limb = (ax: number, ay: number, bx: number, by: number, r0: number, r1: number, C: Col[] = R): void => {
    const [a, b] = at(ax, ay),
      [c, d] = at(bx, by);
    p.capsule(a, b, c, d, r0, r1, C);
  };
  limb(28, 32, 10, 24, 2.2, 1.6);
  limb(36, 32, 54, 24, 2.2, 1.6);
  limb(32, 32, 32, 54, 5.4, 4);
  limb(31, 54, 29, 74, 2.8, 2);
  limb(33, 54, 34, 75, 2.8, 2);
  limb(29, 74, 32, 86, 2, 1.4);
  limb(34, 75, 32, 86, 2, 1.4);
  for (let i = 0; i < 5; i++) {
    const [a, b] = at(27, 36 + i * 3.4),
      [c, d] = at(37, 36 + i * 3.4);
    p.line(a, b, c, d, kind ? PITCH : DEAD[1]);
  }
  limb(27, 55, 37, 57, 3, 3, RAGS);
  const [hx, hy] = at(35, 21);
  if (kind) drawSkull(p, hx, hy - 7, { size: 14, yaw: 0.5, pitch: 0.6 });
  else {
    p.ball(hx, hy + 2, 4.4, 5, DEAD);
    p.rect(hx - 3, hy + 2, 2, 2, PITCH);
    p.rect(hx + 1, hy + 2, 2, 2, PITCH);
    for (let k = 0; k < 7; k++) p.set(hx - 4 + k * 1.4, hy - 2 + (k & 1), WOOD[1]);
    for (const [x, y, n] of [[10, 26, 8], [54, 26, 12], [32, 44, 26], [32, 88, 9]]) for (let j = 0; j < n; j++) p.set(at(x, y + j)[0], y + j, GORE[2 + (j & 1)]);
  }
  p.outline(OUT);
  return verschneit(p, 2081 + kind, 1);
}

// ---------------------------------------------------------------- Bäume

/** Tote Fichte unter Schneelast; `load` = was in ihr hängt */
function fichte(seed: number, load: number): Pix {
  const W = 92,
    H = 156;
  const p = new Pix(W, H);
  const rng = mulberry32(seed);
  for (let y = 10; y < H; y++) {
    const w = 0.6 + (y / H) * 3.4;
    for (let x = -w; x <= w; x++) p.set(46 + x + Math.sin(y * 0.05) * 1.5, y, WOOD[x < -w * 0.3 ? 3 : x > w * 0.4 ? 0 : 1]);
  }
  for (let k = 0; k < 15; k++) {
    const y = 12 + k * 8.6,
      len = (6 + k * 2.75) * (0.75 + rng() * 0.4);
    for (const s of [-1, 1]) {
      // die meisten Äste sind abgebrochen, der Rest hängt in Fetzen
      if (rng() < 0.42) {
        p.line(46, y, 46 + s * (4 + rng() * len * 0.4), y + 2 + rng() * 5, WOOD[2]);
        continue;
      }
      const droop = 0.3 + rng() * 0.75,
        bare = rng() * 0.45;
      for (let t = 0; t < len; t++) {
        const x = 46 + s * t,
          Y = y + t * droop + (t / len) ** 2 * 5;
        if (t < len * bare) {
          p.set(x, Y, WOOD[2]);
          p.set(x, Y + 1, WOOD[0]);
          continue;
        }
        const thick = 1 + 4.4 * Math.sin(Math.min(1, (t + 4) / len) * 2.6);
        for (let j = 0; j < thick; j++) p.set(x, Y + j, NEEDLE[clamp(3 - Math.floor(j * 0.8) + (rng() < 0.25 ? 1 : 0), 0, 4)]);
        if (rng() < 0.6) for (let j = 0; j < 3 + rng() * rng() * 13; j++) p.set(x + s * j * 0.4, Y + thick + j, NEEDLE[1]);
        if (thick > 1.6 && Math.sin(t * 0.55 + k * 2.1 + s) > -0.35 && rng() < 0.86) {
          p.set(x, Y, SNOW[4]);
          p.set(x, Y - 1, SNOW[5]);
          if (thick > 3.4) p.set(x, Y + 1, SNOW[2]);
          if (thick > 4) p.set(x, Y - 2, SNOW[5]);
        }
      }
    }
  }
  if (load === 1) {
    // Schädel an Stricken
    for (const [x, y, l] of [[22, 92, 12], [66, 76, 10], [74, 118, 9]]) {
      p.line(x, y, x, y + l, ROPE[1]);
      drawSkull(p, x, y + l, { size: 12, yaw: (x - 46) * 0.02 });
    }
  } else if (load === 2) {
    // einer hat sich hinaufgerettet und ist dort erfroren
    p.capsule(42, 66, 44, 84, 4.6, 4, RAGS);
    p.capsule(40, 68, 50, 61, 1.8, 1.4, DEAD);
    p.capsule(44, 84, 36, 96, 2.4, 1.6, RAGS);
    p.capsule(46, 84, 50, 98, 2.4, 1.6, RAGS);
    p.ball(41, 60, 4.2, 4.6, DEAD);
    p.rect(38, 60, 2, 2, PITCH);
    p.rect(42, 60, 2, 2, PITCH);
    p.rect(39, 63, 3, 1, PITCH);
    for (let x = 37; x < 46; x++) p.set(x, 55, SNOW[5]);
  }
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Unter der Erde

/** Wurzelwerk, das von der Decke oder über die Klippe hängt; kind 1 hält einen Schädel */
function wurzel(kind: number): Pix {
  const W = 60,
    H = 58;
  const p = new Pix(W, H);
  const rng = mulberry32(2101 + kind);
  const grow = (x: number, y: number, dir: number, r: number, n: number): void => {
    for (let k = 0; k < n; k++) {
      const q = Math.max(0.6, r * (1 - k / n));
      p.disc(x, y, q, q, WOOD[1]);
      p.set(x - q * 0.5, y, WOOD[k % 5 === 0 ? 4 : 3]);
      if (r > 1.2 && k > 5 && rng() < 0.12) grow(x, y, dir + (rng() < 0.5 ? -0.8 : 0.8), q * 0.7, Math.floor((n - k) * 0.8));
      dir = clamp(dir + (rng() - 0.5) * 0.5, 0.35, 2.8);
      x += Math.cos(dir) * 1.2;
      y += Math.max(0.3, Math.sin(dir)) * 1.2;
      if (y > H - 2) return;
    }
  };
  for (let k = 0; k < 5; k++) grow(8 + k * 11 + rng() * 4, 0, 1.2 + rng() * 0.8, 2.8 + rng() * 1.2, 30 + rng() * 14);
  if (kind) {
    drawSkull(p, 30, 26, { size: 18, yaw: 0.3, pitch: 0.2 });
    grow(24, 18, 1.7, 1.8, 22);
    grow(38, 16, 1.9, 1.6, 24);
  }
  p.outline(OUT);
  return p;
}

/** Ein Sarg ragt aus der Klippe, geborsten; der Tote hängt heraus. Für Bilder an der Wand (face) */
function sarg(kind: number): Pix {
  const p = new Pix(58, 62);
  // Stirnbrett in der Form des Sargs
  const plank = (x0: number, x1: number, y0: number, y1: number): void => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) p.set(x, y, WOOD[y === y0 ? 5 : y === y1 - 1 ? 0 : clamp(2 + ((x * 3 + y * 5) % 11 === 0 ? 1 : 0) - ((y - y0) % 7 === 6 ? 2 : 0), 0, 5)]);
  };
  plank(6, 52, 6, 36);
  p.tri(6, 6, 14, 6, 6, 14, 0x000000);
  for (let y = 6; y < 16; y++) for (let x = 0; x < 16 - y; x++) {
    p.erase(6 + x, y);
    p.erase(51 - x, y);
  }
  p.disc(29, 21, 17, 11, PITCH);
  for (const [x, y] of [[9, 20], [48, 22], [10, 32], [47, 33]]) p.disc(x, y, 1.4, 1.4, IRON[4]);
  if (kind) {
    drawSkull(p, 24, 9, { size: 19, yaw: -0.4, pitch: 0.5, glow: [HEAT[1], HEAT[4]] });
    p.capsule(35, 26, 41, 42, 2, 1.7, BONE);
    p.capsule(41, 42, 37, 54, 1.6, 1.2, BONE);
    for (let k = -2; k <= 2; k++) p.line(37, 54, 36 + k * 2, 60, BONE[k & 1 ? 3 : 4]);
  } else {
    // nur Haare, Tuch und ein Arm
    p.capsule(20, 24, 17, 44, 3, 2, RAGS);
    p.capsule(17, 44, 19, 53, 1.8, 1.4, DEAD);
    for (let k = -2; k <= 1; k++) p.line(19, 53, 18 + k * 2, 59, DEAD[k & 1 ? 3 : 4]);
    p.ball(35, 24, 6, 6.6, DEAD);
    p.rect(31, 23, 3, 3, PITCH);
    p.rect(37, 23, 3, 3, PITCH);
    p.disc(35, 29, 2, 2.4, PITCH);
    for (let k = 0; k < 9; k++) for (let j = 0; j < 14 + ((k * 5) % 9); j++) p.set(40 + k * 0.5 + Math.sin(j * 0.4 + k), 22 + j, RAGS[1 + (k & 1)]);
  }
  p.outline(OUT);
  return p;
}

/** Vorhang aus Eiszapfen; was dahinter glüht, scheint in ihnen */
function zapfen(seed: number, w: number, h: number, warm: boolean): Pix {
  const p = new Pix(w, h);
  const rng = mulberry32(seed);
  let x = 1;
  while (x < w - 3) {
    const r = 1.4 + rng() * 2.6,
      len = h * (0.25 + 0.72 * rng() * rng() + 0.12 * Math.sin((x / w) * 3.14));
    for (let y = 0; y < len; y++) {
      const q = r * (1 - y / len) ** 0.8 * (1 + 0.12 * Math.sin(y * 0.9));
      for (let i = -q; i <= q; i++) {
        const k = (i + q) / (2 * q + 0.01);
        p.set(x + r + i, y, warm && y > len * 0.55 && k > 0.5 ? KING_WARM[clamp(3 + Math.floor((y / len) * 3), 3, 5)] : ICE[k < 0.2 ? 5 : k < 0.45 ? 4 : k < 0.75 ? 3 : 2]);
      }
    }
    x += r * 2 + rng() * 2.4;
  }
  for (let i = 0; i < w; i++) for (let y = 0; y < 2 + Math.sin(i * 0.5) + 1; y++) p.set(i, y, SNOW[y === 0 ? 5 : 3]);
  p.outline(hex('#101a38'));
  return p;
}

/** Eisblock, in dem noch einer die Hände gegen die Wand stemmt (kind 1: kein Mensch) */
function block(kind: number): Pix {
  const W = 56,
    H = 78;
  const p = new Pix(W, H);
  const rng = mulberry32(2131 + kind);
  const edge: [number, number][] = [[10, 6], [30, 0], [50, 9], [55, 40], [52, 77], [3, 77], [1, 36]];
  const inside = (x: number, y: number): number => {
    let d = 1e9;
    for (let i = 0; i < edge.length; i++) {
      const [ax, ay] = edge[i],
        [bx, by] = edge[(i + 1) % edge.length];
      d = Math.min(d, ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / Math.hypot(bx - ax, by - ay));
    }
    return d;
  };
  const body = new Pix(W, H);
  if (kind) {
    body.capsule(28, 30, 28, 56, 9, 7, CHAR);
    body.capsule(20, 30, 9, 22, 3, 2.4, CHAR);
    body.capsule(36, 30, 47, 20, 3, 2.4, CHAR);
    body.capsule(24, 56, 20, 74, 4, 3, CHAR);
    body.capsule(33, 56, 37, 74, 4, 3, CHAR);
    drawSkull(body, 28, 10, { size: 22, R: CHAR, base: 1, glow: [emi('#1f8ec0'), emi('#dcfbff')] });
    body.tri(18, 15, 22, 12, 12, 3, CHAR[4]);
    body.tri(38, 15, 34, 12, 44, 3, CHAR[4]);
  } else {
    body.capsule(28, 32, 28, 56, 7, 6, RAGS);
    body.capsule(22, 32, 11, 30, 2.6, 2, RAGS);
    body.capsule(34, 32, 45, 28, 2.6, 2, RAGS);
    body.capsule(25, 56, 24, 74, 3.4, 2.6, RAGS);
    body.capsule(31, 56, 33, 74, 3.4, 2.6, RAGS);
    for (const [x, y] of [[9, 29], [47, 27]]) {
      body.ball(x, y, 3, 3.2, DEAD);
      for (let k = -2; k <= 2; k++) body.line(x, y, x + k * 1.6, y - 6, DEAD[4]);
    }
    body.ball(28, 21, 6, 7, DEAD);
    body.rect(24, 20, 3, 3, PITCH);
    body.rect(30, 20, 3, 3, PITCH);
    body.disc(28, 26.5, 2, 2.6, PITCH);
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const d = inside(x + 0.5, y + 0.5);
      if (d < 0) continue;
      const facet = Math.sin(x * 0.21 + y * 0.09) + Math.sin(x * 0.07 - y * 0.16 + 2);
      let i = 2 + Math.round(facet * 0.7) + (rng() < 0.06 ? 1 : 0);
      if (d < 1.6) i = x < 30 ? 5 : 3;
      else if (d < 3.4) i = x < 30 ? 4 : 1;
      const k = (y * W + x) * 4;
      if (body.d[k + 3] === 0 || d < 3) p.set(x, y, ICE[clamp(i, 0, 5)]);
      else if (body.d[k + 3] === 128) p.set(x, y, emi((body.d[k] << 16) | (body.d[k + 1] << 8) | body.d[k + 2]));
      else {
        // durch das Eis gesehen: blau überhaucht
        const c = ICE[clamp(i, 0, 3)];
        const mix = (a: number, b: number): number => Math.round(a * 0.62 + b * 0.38);
        p.set(x, y, (mix(body.d[k], (c >> 16) & 255) << 16) | (mix(body.d[k + 1], (c >> 8) & 255) << 8) | mix(body.d[k + 2], c & 255));
      }
    }
  }
  for (let k = 0; k < 3; k++) {
    let x = 10 + rng() * 34,
      y = 8 + rng() * 20;
    for (let j = 0; j < 22; j++) {
      p.set(x, y, ICE[5]);
      x += (rng() - 0.45) * 2;
      y += 1.4;
    }
  }
  p.outline(hex('#0c1530'));
  return verschneit(p, 2135 + kind, 1.1);
}

/** Die Glocke ist vom Turm gestürzt und geborsten */
function glocke(): Pix {
  const W = 84,
    H = 70;
  const m = new Relief(W, H);
  m.poly([[28, 10], [56, 10], [64, 34], [76, 62], [78, 70], [6, 70], [8, 62], [20, 34]], 18, 14);
  m.ball(42, 14, 14, 9, 20, 9).rod(8, 64, 76, 64, 5, 5, 22).rod(20, 36, 64, 36, 2, 2, 21).rod(17, 41, 67, 41, 1.6, 1.6, 21);
  m.rod(36, 8, 42, 2, 3, 3, 16).rod(48, 8, 42, 2, 3, 3, 16);
  const p = m.carve(ramp('#120d0c', '#2a1d16', '#4b3322', '#735030', '#a07743', '#cfa663'), { seed: 2141, base: 0.1 });
  drawSkull(p, 42, 42, { size: 17, R: ramp('#120d0c', '#2a1d16', '#4b3322', '#735030', '#a07743', '#cfa663') });
  // der Sprung
  let x = 60;
  for (let y = 20; y < 70; y++) {
    x += Math.sin(y * 1.7) * 1.1 + 0.12;
    const w = 1 + (y - 20) * 0.07;
    for (let i = 0; i < w; i++) p.set(x + i, y, PITCH);
    p.set(x - 1, y, hex('#cfa663'));
  }
  p.outline(OUT);
  const q = verschneit(p, 2142, 1.4);
  for (let i = 0; i < W; i++) for (let y = 0; y < 5 + 3 * Math.sin(i * 0.16) + (i < 26 ? 4 : 0); y++) if (Math.min(i, W - 1 - i) > y * 0.8) q.set(i, q.h - 1 - y, SNOW[y > 3 ? 5 : 3]);
  return q;
}

/** Laterne an einem krummen Pfosten; kalt = ein Seelenlicht */
function laterne(frame: number, kalt: boolean): Pix {
  const p = new Pix(30, 84);
  for (let y = 10; y < 84; y++) for (let i = 0; i < 3; i++) p.set(7 + i + Math.sin(y * 0.06) * 1.6, y, WOOD[i === 0 ? 4 : i === 2 ? 0 : 2]);
  for (let x = 0; x < 16; x++) for (let i = 0; i < 2; i++) p.set(8 + x, 12 - Math.sin((x / 16) * 1.57) * 5 + i, WOOD[i ? 1 : 4]);
  const R = kalt ? COLD : FLAME.slice(1);
  p.line(22, 8, 22, 14, IRON[3]);
  p.tri(17, 18, 28, 18, 22.5, 13, IRON[2]);
  p.rect(17, 18, 11, 13, IRON[1]);
  p.rect(18, 19, 9, 11, R[0]);
  const s = [0, 1, -1][frame];
  p.disc(22.5 + s * 0.5, 26, 3, 3.4, R[1]);
  p.disc(22.5 + s, 25, 1.4, 3, R[2]);
  p.rect(22, 19, 1, 11, IRON[2]);
  p.rect(17, 30, 11, 2, IRON[3]);
  p.outline(OUT);
  return verschneit(p, 2151, 1);
}

/** Verwehung am Fuß einer Mauer */
function wehe(seed: number): Pix {
  const W = 84,
    H = 22;
  const p = new Pix(W, H);
  const rng = mulberry32(seed);
  const a = rng() * 6,
    b = rng() * 6;
  for (let x = 0; x < W; x++) {
    const h = (0.62 + 0.24 * Math.sin(x * 0.09 + a) + 0.14 * Math.sin(x * 0.23 + b)) * H * Math.sin(((x + 0.5) / W) * Math.PI) ** 0.55;
    for (let y = 0; y < h; y++) p.set(x, H - 1 - y, SNOW[y > h - 1.5 ? 5 : y > h - 4 ? 4 : clamp(3 - Math.floor((h - y) / 7) + (rng() < 0.15 ? 1 : 0), 1, 4)]);
  }
  return p;
}

// ---------------------------------------------------------------- Der Titan

/** Sein Haupt: gehörnt, aus Fels und Knochen, bis zum Hals im Glutsee. Er brüllt, und die Glut rinnt ihm aus Augen und Maul. */
function haupt(frame: number): Pix {
  const W = 224,
    H = 212,
    C = W / 2;
  const m = new Relief(W, H);
  const X = (d: number): number => C - d;
  // Schädel, Schläfen, Wangen
  m.ball(C, 88, 58, 64, 58, 46);
  m.ball(X(30), 74, 36, 34, 60, 26);
  m.ball(X(44), 116, 22, 28, 56, 18);
  // Brauen: zwei Wülste, tief nach innen gesenkt
  m.rod(X(10), 92, X(34), 76, 11, 12, 78, 74).rod(X(34), 76, X(58), 82, 12, 8, 74, 58);
  m.rod(X(0), 70, X(0), 92, 9, 10, 74, 80);
  // Augenhöhlen, Nase
  m.dent(X(32), 97, 19, 13, 34);
  m.rod(X(0), 92, X(0), 126, 7, 13, 80, 92);
  m.dent(X(9), 130, 6, 8, 22);
  // Stirnwülste, Risse zwischen den Platten
  for (let k = 0; k < 4; k++) m.rod(X(6), 62 - k * 9, X(40 - k * 7), 66 - k * 7, 4.5, 3, 72 - k * 4, 60 - k * 3);
  // Zähne des Oberkiefers, gerade noch über der Glut
  for (let k = 0; k < 5; k++) m.rod(X(5 + k * 9), 134, X(5 + k * 9), 150, 5, 3.4, 74 - k * 3, 66 - k * 3);
  // der Unterkiefer, weit aufgerissen; darin ist nichts als Glut. Der Hals steckt im See
  m.rod(X(50), 122, X(46), 168, 13, 13, 44, 40).rod(X(46), 168, X(14), 192, 13, 15, 40, 52).rod(X(14), 192, X(0), 194, 15, 16, 52, 54);
  for (let k = 0; k < 4; k++) m.rod(X(7 + k * 9), 184 - k * 3, X(6 + k * 9.5), 165 - k * 2 - (k === 2 ? 6 : 0), 5, 1.4, 58 - k * 3, 62 - k * 3);
  m.poly([[C - 44, 184], [C, 184], [C, 212], [C - 62, 212]], 26, 14);
  // Wangendornen
  m.rod(X(54), 112, X(76), 100, 7, 1.5, 48, 34).rod(X(50), 128, X(74), 124, 6, 1.5, 46, 32);
  // Hörner: erst hinaus, dann hinauf, mit Ringen
  const horn: [number, number, number][] = [[44, 62, 15], [70, 50, 13], [90, 34, 10.5], [100, 14, 7], [101, -4, 2.5]];
  for (let k = 0; k < horn.length - 1; k++) m.rod(X(horn[k][0]), horn[k][1], X(horn[k + 1][0]), horn[k + 1][1], horn[k][2], horn[k + 1][2], 52 - k * 3, 49 - k * 3);
  m.add(0, 0, X(52), 74, (x, y) => (Math.sin((C - x) * 0.42 - y * 0.42) > 0.55 ? -2.6 : 0));
  m.mirror();
  // geborsten: ein Horn fehlt halb, die Stirn ist gespalten
  m.each(C + 88, 0, W, 34, (x, y, h) => (y < 30 - (x - C - 88) * 0.35 + Math.sin(x * 1.3) * 2.5 ? -1e3 : h));
  const p = m.carve(KING, { under: KING_WARM, seed: 2161, grain: 0.09, base: 0.2 });
  const rng = mulberry32(2162);
  const crack = (x: number, y: number, a: number, n: number, hot: number): void => {
    let dir = a;
    for (let i = 0; i < n; i++) {
      if (p.has(x, y)) {
        const k = 1 - Math.abs(i / n - 0.4) * 1.6;
        p.set(x, y, HEAT[clamp(Math.round(k * hot), 0, 5)]);
        p.set(x + 1, y, k > 0.4 ? HEAT[1] : KING[0]);
        p.set(x - 1, y, KING[0]);
      }
      if (rng() < 0.07 && n > 14) crack(x, y, dir + (rng() < 0.5 ? 0.9 : -0.9), n >> 1, hot - 1);
      x += Math.cos(dir);
      y += Math.sin(dir);
      dir = a + (rng() - 0.5) * 1.9;
    }
  };
  crack(C + 8, 24, 1.75, 52, 5);
  crack(C - 40, 40, 1.2, 26, 4);
  crack(C + 46, 112, 1.9, 28, 4);
  crack(C - 88, 40, -0.9, 20, 3);
  crack(C - 20, 120, 2.2, 22, 4);
  // Augen: Schlitze voll weißer Glut, die über die Wangen rinnt
  for (const s of [-1, 1]) {
    const cx = C + s * 32;
    for (let y = 84; y < 112; y++) {
      for (let x = cx - 22; x < cx + 22; x++) {
        const lid = 91 - s * (x - cx) * 0.34;
        const d = Math.hypot((x + 0.5 - cx) / 16.5, (y + 0.5 - 97) / 8.5);
        if (d > 1 || y < lid) continue;
        p.set(x, y, HEAT[clamp(Math.round(6.4 - d * 3.4 - (frame ? 0.9 : 0) + (rng() - 0.5)), 1, 6)]);
      }
    }
    for (const [o, n] of [[-9, 26], [-2, 40], [6, 32]]) {
      let x = cx + o;
      for (let j = 0; j < n; j++) {
        const y = 104 + j;
        if (!p.has(x, y)) break;
        for (let i = 0; i < (j < 8 ? 3 : 2); i++) p.set(x + i, y, HEAT[clamp(5 - Math.floor(j / 9) - ((j + frame * 3 + o) % 7 === 0 ? 1 : 0), 1, 5)]);
        if (rng() < 0.25) x += rng() < 0.5 ? -1 : 1;
      }
    }
  }
  // der Schlund: zwischen den Zähnen steht die Glut und läuft über den Unterkiefer
  const jaws = new Pix(W, H);
  jaws.blit(p, 0, 0);
  for (let y = 136; y < 184; y++) {
    for (let x = C - 42; x < C + 42; x++) {
      const d = Math.hypot((x + 0.5 - C) / (37 - (y > 160 ? (y - 160) * 0.35 : 0)), (y + 0.5 - 159) / 23);
      if (d > 1) continue;
      const i = (y * W + x) * 4;
      const bone = jaws.d[i + 3] && (y < 152 || y > 160) && jaws.d[i] + jaws.d[i + 1] + jaws.d[i + 2] > 205;
      if (bone && d > 0.45) continue;
      const wave = Math.sin(x * 0.31 + frame * 1.7 + Math.sin(y * 0.22) * 2) * 0.9;
      p.set(x, y, HEAT[clamp(Math.round(5.6 - d * 4.6 + wave - (y < 148 ? 1.4 : 0)), 0, 6)]);
    }
  }
  for (const [o, n] of [[-26, 24], [-15, 34], [-4, 20], [9, 36], [21, 26]]) {
    let x = C + o;
    for (let j = 0; j < n; j++) {
      const y = 176 - Math.abs(o) * 0.12 + j;
      for (let i = 0; i < (j < 12 ? 4 : 3); i++) if (p.has(x + i, y)) p.set(x + i, y, HEAT[clamp(5 - Math.floor(j / 10) - ((j + frame * 3 + o) % 6 === 0 ? 1 : 0), 1, 5)]);
      if (rng() < 0.2) x += rng() < 0.5 ? -1 : 1;
    }
  }
  // wo er aus dem See ragt, ist er angeschmolzen; auf Stirn und Hörnern liegt noch Schnee
  for (let y = 186; y < H; y++) for (let x = 0; x < W; x++) if (p.has(x, y) && rng() < (y - 184) / 28) p.set(x, y, HEAT[clamp(Math.floor(rng() * 3 + (y - 194) / 7), 0, 4)]);
  p.outline(OUT);
  return verschneit(p, 2163, 1.2);
}

/** Seine Pranke: greift über den Rand des Risses. Daumen rechts – die andere Hand ist gespiegelt. */
function pranke(): Pix {
  const W = 132,
    H = 104;
  const m = new Relief(W, H);
  // Handrücken und Arm, der in die Tiefe reicht
  m.poly([[30, 40], [98, 40], [92, 104], [40, 104]], 26, 10);
  m.ball(64, 52, 42, 26, 40, 24);
  // vier Finger, über die Kante gekrallt; drei Glieder, dann die Klaue
  for (let k = 0; k < 4; k++) {
    const x = 20 + k * 26 + (k === 3 ? -4 : 0),
      lift = [5, 0, 1, 8][k];
    const kx = 40 + k * 17;
    m.rod(kx, 46, x, 22 + lift, 12, 11, 44, 54);
    m.rod(x, 22 + lift, x - 3 + k * 1.5, 40 + lift, 10.5, 8.5, 56, 50);
    m.ball(x, 21 + lift, 12, 9.5, 60, 12);
    m.rod(x - 3 + k * 1.5, 42 + lift, x - 6 + k * 2.6, 60 + lift, 7, 1.2, 54, 40);
  }
  // Daumen
  m.rod(94, 60, 116, 54, 11, 10, 40, 48).rod(116, 54, 124, 70, 9, 6, 48, 42).rod(124, 72, 126, 86, 5, 1, 44, 34);
  // Sehnen
  m.add(30, 40, 100, 104, (x, y) => (Math.sin((x - 64) * 0.36 * (1 + (y - 40) * 0.004)) > 0.7 ? 1.6 : 0));
  const p = m.carve(KING, { under: KING_WARM, seed: 2171, grain: 0.09, base: 0.35 });
  const rng = mulberry32(2172);
  for (const [x0, y0, a, n] of [[52, 44, 1.9, 40], [80, 42, 1.2, 44], [66, 60, 1.6, 34], [40, 30, 0.6, 16], [100, 26, 2.2, 18]]) {
    let x = x0,
      y = y0,
      dir = a;
    for (let i = 0; i < n; i++) {
      if (p.has(x, y)) {
        p.set(x, y, HEAT[clamp(2 + Math.floor(y / 30), 1, 5)]);
        p.set(x + 1, y, HEAT[clamp(Math.floor(y / 40), 0, 2)]);
      }
      x += Math.cos(dir);
      y += Math.sin(dir);
      dir = a + (rng() - 0.5) * 1.8;
    }
  }
  p.outline(OUT);
  return verschneit(p, 2173, 1.3);
}

// ---------------------------------------------------------------- Aus der Kirche

/** Die Rosette ist mit der Kirche entzweigebrochen; in den Scherben glimmt noch Glas */
function rosenhaelfte(src: Pix, left: boolean): Pix {
  const half = src.w / 2;
  const p = new Pix(half + 4, src.h);
  const rng = mulberry32(2181);
  let jag = 0;
  for (let y = 0; y < src.h; y++) {
    jag = clamp(jag + (rng() - 0.5) * 4, -4, 4);
    const cut = half + jag;
    for (let x = 0; x < src.w; x++) {
      if (left ? x > cut - 1 : x < cut + 1) continue;
      // (das Blatt ganz links ist in der Vorlage blind: dort steht sein Gegenüber)
      const blind = left && Math.abs(Math.atan2(y + 0.5 - half, x + 0.5 - half)) > 2.87;
      const i = (y * src.w + (blind ? src.w - 1 - x : x)) * 4;
      if (!src.d[i + 3]) continue;
      const X = left ? x : x - half + 4;
      let c = (src.d[i] << 16) | (src.d[i + 1] << 8) | src.d[i + 2];
      if (src.d[i + 3] === 128) {
        // manche Scheibe ist herausgefallen
        const cell = Math.floor(Math.atan2(y - half, x - half) * 3.82) * 7 + Math.floor(Math.hypot(x - half, y - half) / 13);
        const gone = Math.abs(Math.sin(cell * 12.9) * 43758.5) % 1 < 0.42;
        c = gone ? PITCH : emi(c);
      } else if (Math.abs(x - cut) < 2.5) c = OUT;
      p.set(X, y, c);
    }
  }
  return verschneit(p, 2182, 0.8);
}

/** Bilder der anderen Arenen, auf die es hier geschneit hat, und wie viel. Name dort, Dicke des Schnees, Name hier. */
const SNOWED: [string, number, string][] = [
  ['kh_baum0', 1, 'rs_baum0'], ['kh_engel', 1.2, 'rs_engel'], ['kh_grab0', 1.2, 'rs_grab0'], ['kh_grab1', 1.2, 'rs_grab1'], ['kh_grab2', 1.2, 'rs_grab2'], ['kh_grab3', 1.2, 'rs_grab3'], ['kh_grab4', 1.2, 'rs_grab4'], ['kh_fiale', 0.8, 'rs_fiale'], ['kh_helm', 1, 'rs_helm'], ['kh_speier', 1.1, 'rs_speier'],
  ['kh_lanz0', 0.7, 'rs_lanz0'], ['kh_lanz1', 0.7, 'rs_lanz1'], ['kh_lanz2', 0.7, 'rs_lanz2'], ['kr_waechter', 1.3, 'rs_waechter'], ['kr_koenig0', 1.2, 'rs_koenig0'], ['bh_riese00', 1.3, 'rs_riese'], ['hrippe', 1.1, 'rs_rippe'], ['hpfahl0', 1, 'rs_spiess0'], ['hpfahl1', 1, 'rs_spiess1'], ['hkaefig', 1, 'rs_kaefig'],
];

/** Nur was rissSprites() aus den fertigen Bildern braucht */
export function rissSources(all: Record<string, Pix>): Record<string, Pix> {
  const s: Record<string, Pix> = { kh_rosette: all.kh_rosette };
  for (const [name] of SNOWED) s[name] = all[name];
  return s;
}

/** @param from siehe rissSources */
export function rissSprites(from: Record<string, Pix>): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  for (let k = 0; k < 3; k++) {
    s['rs_beter' + k] = beter(k);
    s['rs_scheiter' + k] = scheiter(k);
    s['rs_laterne' + k] = laterne(k, false);
    s['rs_seele' + k] = laterne(k, true);
    s['rs_fichte' + k] = fichte(2091 + k * 3, k);
  }
  for (let k = 0; k < 4; k++) s['rs_galgen' + k] = galgen(k);
  for (let k = 0; k < 2; k++) {
    s['rs_opfer' + k] = pfahl(k);
    s['rs_haende' + k] = haende(k);
    s['rs_leiche' + k] = leiche(k);
    s['rs_kreuz' + k] = kreuz(k);
    s['rs_wurzel' + k] = wurzel(k);
    s['rs_sarg' + k] = sarg(k);
    s['rs_block' + k] = block(k);
    s['rs_wehe' + k] = wehe(2191 + k);
    s['rs_haupt' + k] = haupt(k);
  }
  s.rs_zapfen0 = zapfen(2121, 64, 34, false);
  s.rs_zapfen1 = zapfen(2122, 64, 52, false);
  s.rs_zapfen2 = zapfen(2123, 64, 44, true);
  s.rs_rad = rad();
  s.rs_glocke = glocke();
  s.rs_pranke = pranke();
  s.rs_rosel = rosenhaelfte(from.kh_rosette, true);
  s.rs_roser = rosenhaelfte(from.kh_rosette, false);
  SNOWED.forEach(([name, k, here], i) => {
    s[here] = verschneit(from[name], 2201 + i, k);
  });
  return s;
}
