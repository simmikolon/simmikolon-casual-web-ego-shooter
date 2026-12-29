// Kulisse der Totenuhr, Teil 1: die Uhr am Turm mit ihrem Auge, der Tod darüber, Räder, das Beil des Pendels, die Standbilder im Hof,
// Glocken und wer sie läutet, der Ofen, in dem man sie gießt, das Gerät der Sternwarte, die große Sanduhr. Was in Garten, Gassen
// und Kammern herumsteht, zeichnet galgen.ts. 32 Pixel sind ein Schritt.
//
// Was sich dreht oder schwingt, dreht das Spiel (mechanics/works.ts, mechanics/pendulum.ts): darum liegt auf Rädern und Zeigern kein
// Licht aus einer bestimmten Richtung.
import { Pix, emi, hex, ramp, type Col } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';
import { EISEN, HAENGT, HOLZ, KOPFUEBER, balken, gedreht } from './galgen';
import { BLUT, FLAMME, FLEISCH, HAUT, LUMPEN, RAND, SCHWARZ, bleed, face, fingers, gewendet, grasp, klein, leib, pool, rauh, run, strick } from './graus';
import { Relief } from './relief';
import { drawSkull } from './schaedel';
import { BONE, tileNoise } from './tiles/common';
import { BRONZE, GOLD, LAUB, NACHT, drawGear, inNumeral, sign } from './tiles/totenuhr';

const KUTTE = ramp('#030409', '#080b15', '#0f1524', '#1a2338', '#2c3855', '#566a94');
/** Stein der Standbilder: heller als die Mauern, damit sie sich davor abheben */
const STATUE = ramp('#0a0f1c', '#1a2338', '#2f3b56', '#4d5b7a', '#7886a2', '#adb8cc');
/** Flüssiges Metall */
const GLUT = ['#7a3a08', '#c26a12', '#f5a627', '#ffdc72', '#fff8dc'].map((c) => emi(c));
const SANDC = ramp('#33230f', '#5e4524', '#94713a', '#c79a54', '#ecc888');

/** Das Zifferblatt (Pixel): halber Durchmesser, Mitte und Höhe der Zahlen, halber Durchmesser des Auges darin */
export const DIAL = { r: 112, mid: 77, num: 22, eye: 55 };
/** Die Zeiger: ihre Achse im Bild (Pixel) */
export const HANDS = { hour: { w: 34, h: 96, px: 17, py: 84 }, minute: { w: 34, h: 118, px: 17, py: 100 } };

const cut = (p: Pix, x: number, y: number, w: number, h: number): Pix => {
  const q = new Pix(w, h);
  for (let j = 0; j < h; j++) q.d.set(p.d.subarray(((y + j) * p.w + x) * 4, ((y + j) * p.w + x + w) * 4), j * w * 4);
  return q;
};
/** Haar um ein Gesicht: es liegt oben an und hängt an den Seiten strähnig herab; (cx, y) = Scheitel, r = halbe Breite */
function haar(p: Pix, cx: number, y: number, r: number, l: number, R: Col[], seed: number): void {
  for (let k = 0; k < r * 2; k++) {
    const u = (k + 0.5 - r) / r,
      side = Math.abs(u) > 0.62;
    const n = side ? l * (0.7 + 0.5 * rauh(k * 1.7, seed, 3)) : 2.4;
    for (let j = 0; j < n; j++) if (j < n * 0.7 || (k + j) % 2) p.set(cx - r + k + (side ? Math.sin(j * 0.5 + k) * 0.7 : 0), y + u * u * r * 0.75 + j, R[clamp(Math.round(3.4 - j * 0.14 - ((k * 3) % 4) * 0.5), 0, 4)]);
  }
}
/** Ein Band aus Metall mit Nieten */
const band = (p: Pix, x: number, y: number, w: number, tones: number[], R: Col[], rivet = 0): void => {
  tones.forEach((t, k) => p.rect(x, y + k, w, 1, R[t]));
  if (rivet) for (let i = x + 2; i < x + w - 1; i += rivet) p.rect(i, y + (tones.length >> 1), 1, 1, R[Math.min(R.length - 1, tones[0] + 1)]);
};

// ---------------------------------------------------------------- Der Tod über dem Turm

/** Er steht hinter der Uhr und sieht über sie hinweg: Kapuze, Schädel, um die Schultern eine Kette aus Köpfen */
function tod(): Pix {
  const W = 232,
    H = 150,
    C = 116;
  const m = new Relief(W, H);
  // Schultern und Mantel
  m.poly([[C - 26, 82], [C + 26, 82], [C + 74, 104], [C + 104, 128], [W - 2, H], [2, H], [C - 104, 128], [C - 74, 104]], 9, 12);
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) m.rod(C + s * (12 + k * 7), 84 + k * 4, C + s * (18 + k * 15), H + 4, 7, 9, 13 - k * 0.6, 12 - k * 0.8);
  // die Kapuze: oben spitz, nach hinten gezogen
  m.poly([[C + 8, 1], [C + 30, 14], [C + 46, 44], [C + 47, 84], [C + 30, 108], [C - 30, 108], [C - 47, 84], [C - 45, 44], [C - 26, 14]], 24, 16);
  m.ball(C, 60, 47, 56, 30, 22);
  m.dent(C, 68, 36, 46, 26);
  m.add(0, 0, W, H, (x, y) => {
    const a = Math.atan2(y - 66, x - C),
      d = Math.hypot((x - C) / 36, (y - 68) / 46);
    // Falten: um das Gesicht herum im Kranz, am Mantel hinab
    return y < 104 && d < 1.7 ? Math.sin(a * 17 + rauh(x * 0.05, y * 0.05, 3) * 5) * clamp(d - 0.8, 0, 1) * 2.6 : Math.sin((x - C) * 0.34 + rauh(x * 0.04, y * 0.03, 5) * 6) * 2.2;
  });
  const p = m.carve(KUTTE, { seed: 3701, base: 0.35, grain: 0.05 });
  // zerfressener Saum
  for (let x = 0; x < W; x++) for (let y = H - 13; y < H; y++) if (rauh(x * 0.16, 0, 7) * 17 + rauh(x * 0.7, y * 0.3, 8) * 5 > (H - y) * 1.5 + 3) p.erase(x, y);
  // in der Kapuze ist es schwarz; Fetzen hängen herein
  for (let y = 18; y < 112; y++) for (let x = C - 40; x < C + 40; x++) {
    const d = Math.hypot((x + 0.5 - C) / 32, (y + 0.5 - 68) / 42) + (rauh(x * 0.24, y * 0.1, 11) - 0.5) * 0.16;
    if (d < 1) p.set(x, y, SCHWARZ);
    else if (d < 1.06) p.set(x, y, KUTTE[y < 60 ? 5 : 2]);
  }
  drawSkull(p, C, 24, { size: 86, pitch: 0.17, glow: [FLAMME[2], FLAMME[3]] });
  // ein Sprung in der Stirn, alte Kratzer
  for (const [x, y, n, a] of [[C + 10, 30, 20, 1.2], [C + 14, 40, 9, 0.2], [C - 20, 36, 10, 1.9]]) {
    let X = x,
      Y = y;
    for (let j = 0; j < n; j++) {
      p.set(X, Y, BONE[1]);
      p.set(X + 1, Y, BONE[5]);
      X += Math.cos(a + Math.sin(j * 1.7) * 0.9);
      Y += Math.sin(a + Math.sin(j * 1.7) * 0.9);
    }
  }
  run(p, 3702, C - 15, 68, 16, 2);
  run(p, 3703, C + 14, 68, 22, 2);
  // Kante im Gegenlicht des Monds
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (p.has(x, y)) {
    p.set(x, y, KUTTE[5]);
    if (Math.abs(x - C) < 60) p.set(x, y + 1, KUTTE[4]);
    break;
  }
  // die Kette: Köpfe, an den Haaren aufgereiht
  for (let k = -4; k <= 4; k++) {
    const x = C + k * 21,
      y = 118 - k * k * 1.15 + (k & 1 ? 3 : 0);
    for (let j = 0; j < 9; j++) p.rect(x - 2 + (j % 2), y - 8 + j, 4, 1, LUMPEN[1][1 + (j % 3)]);
    const q = new Pix(17, 21);
    if (k % 3 === 0) drawSkull(q, 8, 1, { size: 18, yaw: k * 0.16, pitch: 0.1 });
    else face(q, 2, 2, (k + 8) % 2);
    if (k % 3) haar(q, 8.5, 1, 7, 13, LUMPEN[1], k);
    q.outline(RAND);
    p.blit(q, Math.round(x - 8), Math.round(y - 3));
    if (k % 3) run(p, 3705 + k, x - 1, y + 15, 9, 2);
  }
  p.outline(RAND);
  return p;
}

/** Seine rechte Hand (die linke ist gespiegelt): sie greift über die Zinne und hält die Uhr fest */
function todhand(): Pix {
  const W = 76,
    H = 98,
    p = new Pix(W, H);
  const m = new Relief(W, H);
  // Ärmel
  m.poly([[4, 0], [64, 0], [66, 16], [52, 30], [16, 32], [6, 20]], 10, 6);
  m.add(0, 0, W, H, (x, y) => Math.sin(x * 0.5 + rauh(x * 0.06, y * 0.05, 4) * 6) * 1.8);
  p.blit(m.carve(KUTTE, { seed: 3711, base: 0.5 }), 0, 0);
  for (let x = 6; x < 64; x++) for (let y = 22; y < 34; y++) if (rauh(x * 0.3, 1, 5) * 13 > 34 - y) p.erase(x, y);
  p.disc(34, 26, 15, 5, SCHWARZ);
  const finger = (pts: [number, number][], r: number): void => {
    const q = new Pix(W, H);
    for (let k = 0; k + 1 < pts.length; k++) {
      const [ax, ay] = pts[k],
        [bx, by] = pts[k + 1];
      q.capsule(ax, ay, bx, by, r * 0.72, r * 0.62, BONE.slice(1), 0.3);
    }
    pts.forEach(([x, y], k) => k < pts.length - 1 && q.ball(x, y, r * (k ? 1.12 : 1), r * (k ? 1.05 : 0.9), BONE.slice(1)));
    // die letzte Spitze läuft in eine Kralle aus
    const [ex, ey] = pts[pts.length - 1];
    q.tri(ex - r * 0.6, ey - 3, ex + r * 0.6, ey - 3, ex + (ex > 34 ? 1 : -1), ey + 8, BONE[2]);
    q.outline(RAND);
    p.blit(q, 0, 0);
  };
  p.capsule(27, 20, 27, 36, 4, 4.4, BONE.slice(1), 0.3);
  p.capsule(39, 20, 40, 36, 3.6, 4, BONE.slice(1), 0.3);
  finger([[42, 34], [62, 44], [68, 58], [66, 70]], 4.6);
  finger([[24, 34], [11, 45], [8, 62], [10, 76], [11, 84]], 5);
  finger([[29, 34], [24, 46], [23, 66], [24, 80], [25, 88]], 5.4);
  finger([[35, 34], [38, 46], [39, 65], [39, 79], [38, 87]], 5.2);
  finger([[40, 35], [51, 45], [53, 61], [52, 73], [51, 80]], 4.7);
  for (const [x, y, l] of [[10, 80, 13], [24, 84, 11], [38, 82, 14], [51, 76, 12]]) run(p, 3712 + x, x - 1, y, l, 2);
  return p;
}

// ---------------------------------------------------------------- Die Uhr

/** Das Zifferblatt: außen ein Kranz aus Zähnen, innen ein Auge, das nie ganz zufällt. Die Iris bewegt sich, sie ist ein eigenes Bild */
function dial(): Pix {
  const C = DIAL.r;
  const p = new Pix(C * 2, C * 2);
  const n = tileNoise(3721, 6, 6),
    f = tileNoise(3722, 22, 22);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const dx = x + 0.5 - C,
      dy = y + 0.5 - C,
      r = Math.hypot(dx, dy);
    if (r > C) continue;
    const lit = (dx * -0.55 + dy * -0.8) / r,
      m = n(x / p.w, y / p.h),
      g = f(x / p.w, y / p.h);
    const a = Math.atan2(dx, -dy),
      turn = a / 6.28318 + 1;
    const h = (Math.round(turn * 12) + 12) % 12;
    const b = a - (h / 12) * 6.28318;
    const across = Math.sin(b) * r,
      along = Math.cos(b) * r;
    let c: Col | null = null;
    if (r > 98) {
      // Reißzähne, jeder ein wenig anders lang
      const k = Math.floor(turn * 44),
        u = Math.abs(((turn * 44) % 1) - 0.5) * 2;
      const l = 99 + 13 * (0.62 + 0.38 * rauh(k * 3.7, 1, 5)) * (1 - u ** 1.5);
      if (r < l) c = BONE[clamp(Math.round(4.6 - u * 2.2 - (l - r < 2 ? 0 : 0.4) + lit + (r < 101 ? -1.6 : 0)), 1, 5)];
    } else if (r > 91) c = GOLD[clamp(Math.round(2.4 + lit * (r > 94.5 ? 1.9 : -1.9) + (g - 0.5) * 1.6), 0, 5)];
    else if (r > 89.6) c = SCHWARZ;
    else if (r > 62) {
      c = NACHT[m > 0.6 ? 1 : 0];
      const u = across,
        v = DIAL.mid - along;
      if (inNumeral(h || 12, u, v, DIAL.num)) c = BONE[inNumeral(h || 12, u + 0.9, v + 0.9, DIAL.num) ? (g > 0.62 ? 3 : 4) : 5];
      else if (inNumeral(h || 12, u - 1.3, v - 1.3, DIAL.num)) c = SCHWARZ;
      else {
        // zwischen den Zahlen eine Kerbe für jede Minute
        const q = Math.abs((((turn * 60) % 1) + 1.5) % 1 - 0.5) * 6.28318 * r / 60;
        if (r > 85.6 && q < 0.8) c = GOLD[3];
      }
    } else if (r > DIAL.eye + 1.6) c = GOLD[clamp(Math.round(2.6 + lit * (r > 59.4 ? -2 : 2) + (g - 0.5)), 0, 5)];
    else if (r > DIAL.eye) c = SCHWARZ;
    else {
      // der Augapfel: gewölbt, vom Rand her geädert
      const q = r / DIAL.eye;
      let t = 5.1 - q * q * 2.4 + lit * q * 1.3 + (g - 0.5) * 0.5;
      const vein = Math.abs(rauh(turn * 46 + Math.sin(r * 0.16) * 0.5, r * 0.045, 3) - 0.5) < 0.035 + (q - 0.55) * 0.12 && q > 0.45 + rauh(turn * 30, 0, 8) * 0.3;
      if (vein) c = BLUT[q > 0.8 ? 3 : 4];
      else {
        t = clamp(Math.round(t), 1, 5);
        c = q > 0.86 && ((x + y) & 1) === 0 ? BLUT[4] : HAUT[t];
      }
    }
    if (c !== null) p.set(x, y, c);
  }
  // Nägel im Reif, blutige Tränen, die über den Rand gelaufen sind
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * 6.28318 + 0.1309;
    p.ball(C + Math.sin(a) * 94.5, C - Math.cos(a) * 94.5, 2.2, 2.2, GOLD.slice(1));
  }
  for (const [x, y, l, w] of [[C - 34, C + 40, 64, 5], [C - 26, C + 47, 38, 3], [C + 22, C + 48, 58, 4], [C + 38, C + 36, 44, 3], [C - 4, C + 54, 47, 3], [C + 6, C + 54, 24, 2]]) run(p, 3723 + x, x, y, l, w);
  for (const [k, l] of [[7, 13], [5, 9], [2, 10], [10, 12]]) run(p, 3730 + k, C + Math.sin(k * 0.5236) * DIAL.mid - 3, C - Math.cos(k * 0.5236) * DIAL.mid + 8, l, 2);
  p.outline(RAND);
  return p;
}

/** Die Iris: goldene Fasern um einen Schlitz. Sie leuchtet von selbst */
function iris(): Pix {
  const p = new Pix(64, 64);
  const G = ['#3a1c05', '#7a4408', '#b8730f', '#eba42a', '#ffd772'].map((c) => emi(c));
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const dx = x + 0.5 - 32,
      dy = y + 0.5 - 32,
      r = Math.hypot(dx, dy) / 30;
    if (r > 1) continue;
    const a = Math.atan2(dy, dx);
    const fib = rauh(a * 13 + 60, r * 2.2, 5) + (rauh(a * 34 + 90, r * 3, 6) - 0.5) * 0.5;
    const slit = Math.abs(dx) / (7.6 * Math.max(0.05, 1 - (dy / 27) ** 2));
    if (Math.abs(dy) < 26 && slit < 1) p.set(x, y, SCHWARZ);
    else if (r > 0.9) p.set(x, y, hex('#120903'));
    else p.set(x, y, slit < 1.3 && Math.abs(dy) < 27 ? G[4] : G[clamp(Math.round(4.4 - Math.abs(r - 0.42) * 4.6 + (fib - 0.5) * 3), 0, 4)]);
  }
  p.disc(23, 17, 4, 3, emi('#fff6dc'));
  p.disc(40, 45, 1.6, 1.3, emi('#ffe9b0'));
  return p;
}

/** Ein Lid (das obere; unten liegt es verkehrt herum): totes Fleisch, mit Klammern gespannt, am Rand Dornen statt Wimpern. Ganz unten ist sein Saum */
function lid(): Pix {
  const R = DIAL.eye;
  const p = new Pix(R * 2, R);
  const L = ramp('#0c0d16', '#1b1c2b', '#2f2f42', '#49485a', '#696570', '#8f8781');
  for (let y = 0; y < R; y++) for (let x = 0; x < R * 2; x++) {
    const u = (x + 0.5 - R) / R,
      v = 1 - (y + 0.5) / R;
    const fold = Math.sin(v * 17 + Math.cos(u * 1.6) * 5 + rauh(x * 0.07, y * 0.1, 3) * 3);
    p.set(x, y, L[clamp(Math.round(2.5 + fold * 0.9 + (1 - v) * 1.2 - u * 0.8 + (rauh(x * 0.3, y * 0.3, 9) - 0.5) * 1.2), 0, 5)]);
    if (y > R - 4) p.set(x, y, y === R - 1 ? BLUT[4] : y === R - 2 ? BLUT[2] : L[5]);
  }
  for (let k = 0; k < 11; k++) {
    const x = 6 + k * 10;
    p.rect(x, R - 14, 2, 9, EISEN[4]);
    p.rect(x, R - 14, 2, 1, EISEN[5]);
    p.tri(x - 3, R - 1, x + 5, R - 1, x + 1, R - 9, BONE[4]);
    p.rect(x - 1, R - 2, 4, 1, BONE[2]);
  }
  for (const [x, y] of [[26, 20], [77, 12], [52, 30]]) run(p, 3741 + x, x, y, 22, 2);
  return p;
}

/** Zeiger, nach oben gerichtet: die Stunde ist ein abgerissener Arm, der zeigt; die Minute eine Klinge */
function hand(kind: 'hour' | 'minute'): Pix {
  const { w, h, px, py } = HANDS[kind];
  const p = new Pix(w, h);
  if (kind === 'hour') {
    // Elle und Speiche
    p.capsule(px - 3.4, py + 6, px - 2.8, 38, 2.6, 2.2, BONE.slice(1));
    p.capsule(px + 3.2, py + 6, px + 2.6, 38, 2.2, 1.9, BONE.slice(1));
    for (const [y, r] of [[38, 4], [70, 3]]) p.ball(px, y, r + 2, r, BONE.slice(1));
    // Reste von Fleisch
    for (const [x, y, l] of [[px - 5, 52, 11], [px + 2, 46, 13], [px - 4, 72, 9]]) p.capsule(x, y, x + 1, y + l, 1.6, 0.9, BLUT.slice(1));
    // Handwurzel; der Zeigefinger außen gestreckt, die anderen drei zur Faust, der Daumen darüber
    p.ball(px, 34, 6.4, 5, BONE.slice(1));
    for (const [ax, ay, bx, by, r] of [[px - 3, 32, px - 4.6, 21, 2.4], [px - 4.6, 21, px - 3.4, 11, 2], [px - 3.4, 11, px - 2, 2, 1.6]]) {
      p.capsule(ax, ay, bx, by, r, r * 0.8, BONE.slice(1));
      p.ball(bx, by, r * 1.05, r, BONE.slice(1));
    }
    for (let k = 2; k >= 0; k--) {
      const x = px + 0.4 + k * 3.7;
      p.capsule(px + k * 1.6, 32, x, 23 + k * 1.4, 1.8, 1.8, BONE.slice(1));
      p.capsule(x, 23 + k * 1.4, x + 0.6, 31 + k, 1.8, 1.4, BONE.slice(1));
      p.rect(x + 1.6, 23 + k * 1.4, 1, 8, RAND);
    }
    p.capsule(px + 6, 35, px + 1, 28, 1.7, 1.4, BONE.slice(2));
  } else {
    // Schaft, Parierstange aus Rippen, eine lange Klinge
    for (let y = 44; y < py + 12; y++) p.rect(px - 2, y, 4, 1, y % 6 < 2 ? GOLD[4] : HOLZ[3]);
    for (let y = 1; y < 50; y++) {
      const t = y / 50,
        k = 0.6 + Math.sin(Math.min(1, t * 1.25) * 1.5708) * 5.4;
      for (let x = Math.ceil(px - k); x < px + k; x++) {
        const d = Math.abs(x + 0.5 - px);
        p.set(x, y, d > k - 1.3 ? EISEN[5] : d < 0.9 ? EISEN[1] : EISEN[rauh(x * 0.5, y * 0.2, 3) > 0.6 ? 2 : 3]);
      }
      if (y > 20 && rauh(y * 0.4, 2, 4) > 0.55) bleed(p, px + 2, y, 0.9);
    }
    for (const s of [-1, 1]) for (let a = 0; a < 1.5; a += 0.05) p.ball(px + s * Math.sin(a) * 12, 50 + (1 - Math.cos(a)) * -9 + 2, 1.7, 1.7, BONE.slice(1));
    pool(p, 3751, px, 30, 4, 10, 3);
    p.ball(px, py + 11, 5, 5, EISEN);
  }
  p.disc(px, py, 7, 7, GOLD[1]);
  p.disc(px, py, 6, 6, GOLD[4]);
  p.disc(px, py, 4.2, 4.2, GOLD[2]);
  p.disc(px, py, 1.8, 1.8, RAND);
  p.outline(RAND);
  return p;
}

// ---------------------------------------------------------------- Seile

/** Ein Strick: er wird der Länge nach gestreckt */
function seil(): Pix {
  const p = new Pix(5, 64);
  strick(p, 2, 0, 2, 63);
  return p;
}

/** Eine leere Schlinge; oben hängt sie am Strick. In ihr klebt noch Haar */
function schlinge(): Pix {
  const p = new Pix(20, 34),
    H = ramp('#1c130a', '#4a3219', '#7d5a2e', '#ab8248', '#d3ad6d');
  for (let y = 0; y < 12; y++) for (let x = 8; x < 12; x++) p.set(x, y, H[(x + y * 2) % 4 === 0 ? 0 : x === 8 ? 3 : x === 11 ? 1 : 2]);
  for (let a = 0; a < 6.283; a += 0.04) for (let r = -1; r <= 1; r++) p.set(10 + Math.sin(a) * (7 + r * 0.7), 21 - Math.cos(a) * (10 + r * 0.7), H[clamp(2 - r + (Math.floor(a * 9) % 2 ? 1 : -1), 0, 4)]);
  for (const [x, y, l] of [[9, 31, 3], [12, 31, 2], [6, 28, 4]]) for (let j = 0; j < l; j++) p.set(x + (j & 1), y + j, LUMPEN[1][2]);
  bleed(p, 10, 31, 1);
  bleed(p, 11, 30, 1);
  p.outline(RAND);
  return p;
}

// ---------------------------------------------------------------- Sternwarte: ein Auge, um das Köpfe kreisen

/** Ein Augapfel, so groß wie ein Mensch: ausgerissen, mit allem, was daran hing. Er sieht immer den an, der ihn ansieht */
function auge(): Pix {
  const W = 84,
    R = 31,
    C = 42,
    Y = 34;
  const p = new Pix(W, 118);
  // Sehnerv und Muskeln hängen herab
  const hang = (x0: number, y0: number, l: number, r: number, sway: number, seed: number, R2: Col[]): void => {
    for (let j = 0; j < l; j++) {
      const t = j / l;
      const x = x0 + Math.sin(t * 3.4 + seed) * sway * t;
      p.ball(x, y0 + j, r * (1 - t * 0.72) + (j % 7 === 0 ? 0.5 : 0), 1.5, R2);
    }
  };
  hang(C - 14, Y + 20, 42, 3.4, 9, 1.2, BLUT);
  hang(C + 15, Y + 19, 38, 3.2, -8, 0.4, BLUT);
  hang(C - 5, Y + 24, 56, 4.4, 8, 2.4, FLEISCH);
  hang(C + 5, Y + 24, 48, 3.6, -7, 1.9, BLUT);
  hang(C + 1, Y + 26, 60, 2.8, 5, 0.2, FLEISCH);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const dx = x + 0.5 - C,
      dy = y + 0.5 - Y,
      r = Math.hypot(dx, dy);
    if (r > R) continue;
    const q = r / R,
      lit = (dx * -0.5 + dy * -0.8) / R;
    const turn = Math.atan2(dy, dx) / 6.28318 + 1;
    // geädert: vom Rand her verzweigt es sich zur Iris hin
    const vein = Math.abs(rauh(turn * 34 + Math.sin(r * 0.3) * 0.6, r * 0.09, 3) - 0.5) < 0.05 + (q - 0.5) * 0.16 && q > 0.5 + rauh(turn * 26, 0, 8) * 0.25;
    const t = clamp(Math.round(4.7 - q * q * 2 + lit * 1.5 + (rauh(x * 0.3, y * 0.3, 5) - 0.5) * 0.7), 1, 5);
    p.set(x, y, vein ? BLUT[q > 0.78 ? 3 : 4] : q > 0.88 && ((x + y) & 1) === 0 ? BLUT[4] : HAUT[t]);
  }
  // die Iris, wie im Zifferblatt
  const G = ['#3a1c05', '#7a4408', '#b8730f', '#eba42a', '#ffd772'].map((c) => emi(c));
  for (let y = Y - 17; y < Y + 17; y++) for (let x = C - 17; x < C + 17; x++) {
    const dx = x + 0.5 - C,
      dy = y + 0.5 - Y,
      r = Math.hypot(dx, dy) / 16;
    if (r > 1) continue;
    const slit = Math.abs(dx) / (4.4 * Math.max(0.05, 1 - (dy / 14.4) ** 2));
    const fib = rauh(Math.atan2(dy, dx) * 9 + 60, r * 2.2, 5);
    p.set(x, y, Math.abs(dy) < 14 && slit < 1 ? SCHWARZ : r > 0.88 ? hex('#120903') : G[clamp(Math.round(4.2 - Math.abs(r - 0.45) * 4.4 + (fib - 0.5) * 3), 0, 4)]);
  }
  p.disc(C - 6, Y - 8, 2.4, 1.8, emi('#fff6dc'));
  // Haken halten es
  for (const [x, y, k] of [[C - 23, Y - 20, -1], [C + 23, Y - 20, 1], [C, Y - 30, 0]]) {
    p.capsule(x, y, x + k * 7, y - 9, 1.5, 1.3, EISEN);
    p.disc(x, y, 2, 1.6, BLUT[2]);
    run(p, 3771 + x, x, y + 1, 9, 2);
  }
  p.outline(RAND);
  return p;
}

/** Was darum kreist: abgeschlagene Köpfe, jeder an einer Stange durch die Schläfen */
function trabant(k: number): Pix {
  const p = new Pix(34, 44),
    C = 17;
  // der Halsstumpf, daran Sehnen
  for (let y = 24; y < 33; y++) for (let x = C - 5; x < C + 5; x++) p.set(x, y, y > 30 ? BLUT[(x + y) % 3 ? 3 : 4] : HAUT[clamp(Math.round(3.4 - (x - C + 5) * 0.3 - (y - 24) * 0.1), 0, 4)]);
  for (const [x, l] of [[C - 4, 5], [C - 1, 9], [C + 3, 6]]) p.capsule(x, 31, x + ((k + l) % 3) - 1, 33 + l, 1.5, 0.8, BLUT.slice(1));
  if (k === 2 || k === 4) {
    drawSkull(p, C, 5, { size: 26, pitch: 0.1, yaw: k === 4 ? 0.7 : 0, glow: k === 4 ? [FLAMME[2], FLAMME[3]] : undefined });
    if (k === 2) pool(p, 3785, C + 3, 10, 6, 5, 4);
  } else {
    face(p, C - 6, 10, k === 1 ? 1 : 0);
    haar(p, C, 6, 9, k === 3 ? 25 : k === 0 ? 14 : 7, LUMPEN[k === 3 ? 1 : 0], 3790 + k);
    // (einem hat man die Kopfhaut genommen)
    if (k === 1) for (let j = 4; j < 14; j++) for (let i = -8; i < 8; i++) {
      const d = Math.hypot((i + 0.5) / 7.6, (j - 12) / 7.4);
      if (d < 1 && j < 12.5 + rauh(i * 0.6, 1, 9) * 2) p.set(C + i, j, rauh(i * 0.5, j * 0.4, 8) > 0.66 ? BONE[3] : FLEISCH[clamp(Math.round(4.4 - d * 1.6 + (i < 0 ? 0.5 : -0.5)), 1, 5)]);
    }
  }
  // die Stange
  for (let x = 2; x < 32; x++) for (let j = 0; j < 3; j++) if (x < C - 7 || x > C + 6) p.set(x, 17 + j, EISEN[4 - j]);
  for (const x of [C - 8, C + 7]) p.disc(x, 18.5, 2, 2, BLUT[3]);
  p.outline(RAND);
  return p;
}

/** Ein Arm der Ringsphäre, der Länge nach gestreckt */
function stange(): Pix {
  const p = new Pix(64, 4);
  for (let x = 0; x < 64; x++) for (let y = 0; y < 4; y++) p.set(x, y, x % 16 < 2 ? GOLD[4 - y] : EISEN[clamp(4 - y + (rauh(x * 0.3, y, 4) > 0.7 ? -1 : 0), 0, 5)]);
  return p;
}

// ---------------------------------------------------------------- Räder und Pendel

/** Ein Viertel eines Rads (die Achse sitzt rechts unten, der Rest entsteht durch Drehen): r Pixel groß, `arms` Speichen auf dem Viertel */
function quarter(r: number, teeth: number, arms: number, R: Col[], rim: Col[], seed: number): Pix {
  const p = new Pix(r, r);
  const depth = Math.max(3, r * 0.1);
  for (let y = 0; y < r; y++) for (let x = 0; x < r; x++) {
    const dx = r - x - 0.5,
      dy = r - y - 0.5,
      d = Math.hypot(dx, dy),
      a = Math.atan2(dy, dx) / 1.5708;
    const t = (a * teeth) % 1;
    const tooth = t > 0.27 && t < 0.73;
    const top = r - (tooth ? 0 : depth);
    if (d > top) continue;
    const s = Math.abs(((a * arms + 0.5) % 1) - 0.5) * (1.5708 / arms) * d;
    let c: Col | null = null;
    if (d > r - depth - 1.5) c = d > top - 1.2 ? R[5] : R[4];
    else if (d > r * 0.7) {
      const e = (d - r * 0.7) / (r * 0.3 - depth);
      c = e < 0.12 ? R[1] : e > 0.86 ? R[2] : e > 0.36 && e < 0.62 ? rim[e < 0.42 ? 4 : e > 0.56 ? 2 : 3] : R[3];
    } else if (d < r * 0.1) c = RAND;
    else if (d < r * 0.26) c = d > r * 0.23 ? R[1] : d < r * 0.13 ? rim[5] : rim[3 + (d < r * 0.18 ? 1 : 0)];
    else {
      // geschwungene Speichen, zur Nabe hin breiter
      const w = r * 0.055 + (1 - d / (r * 0.7)) * r * 0.05 + Math.max(0, d / (r * 0.7) - 0.82) * r * 0.3;
      if (s < w) c = s > w - 1.2 ? R[1] : s < w * 0.35 ? R[4] : R[3];
    }
    if (c === null) continue;
    p.set(x, y, c);
    // was zwischen die Zähne geriet
    const wet = rauh(x * 0.1, y * 0.1, seed) + (d > r * 0.8 ? 0.1 : 0);
    if (wet > 0.82) bleed(p, x, y, 0.92);
    if (tooth && d > r - depth && rauh(a * teeth * 0.9, 0, seed + 1) > 0.72) p.set(x, y, HAUT[2 + ((x + y) & 1)]);
  }
  return p;
}

/** Wer auf das große Rad gebunden ist: er dreht sich mit */
function radleib(): Pix {
  const p = leib({
    w: 78, h: 78, seed: 3761, k: 1.18, head: [39, 21], neck: [39, 28], tilt: 0.25, shoulder: [[31, 30], [47, 30]], elbow: [[18, 27], [60, 29]], hand: [[13, 14], [66, 16]], hip: [[35, 51], [43, 51]], knee: [[22, 56], [56, 55]], foot: [[18, 71], [63, 69]],
    wear: 'hose', cloth: LUMPEN[2], hair: LUMPEN[1], mane: 8, wounds: [[39, 41, 5], [31, 53, 3]],
  });
  for (const [x, y] of [[15, 18], [64, 20], [19, 67], [62, 65]]) for (let k = -1; k < 3; k++) p.line(x - 4, y + k * 2 - 1, x + 4, y + k * 2 + 1, LUMPEN[2][k & 1 ? 4 : 2]);
  p.outline(RAND);
  return p;
}

/** Das Beil des Pendels: eine Sichel, so breit wie zwei Mann, darüber der Schädel, an dem sie hängt */
function beil(): Pix {
  const W = 148,
    H = 96,
    C = 74;
  const p = new Pix(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x + 0.5 - C, y + 0.5 - 4),
      e = Math.hypot(x + 0.5 - C, y + 0.5 + 60);
    const lim = 88 - (rauh(Math.atan2(y - 4, x - C) * 22, 1, 5) > 0.8 ? 2.4 : 0);
    if (d > lim || e < 134.6 || y < 24) continue;
    const u = lim - d;
    p.set(x, y, u < 1.6 ? hex('#dfe7f2') : u < 6 ? EISEN[u < 3.4 ? 5 : 4] : e < 136.4 ? EISEN[4] : e < 137.8 ? EISEN[0] : EISEN[rauh(x * 0.12, y * 0.3, 4) > 0.58 ? 3 : 2]);
  }
  // Kerben für jeden, den es traf
  for (let k = -9; k <= 9; k++) if (k % 5) p.line(C + k * 6.4, 79 - k * k * 0.26, C + k * 6.6, 84 - k * k * 0.28, EISEN[0]);
  for (const s of [-1, 1]) {
    p.capsule(C + s * 6, 24, C + s * 31, 70, 3.6, 3, EISEN);
    p.capsule(C + s * 13, 14, C + s * 20, 30, 2.4, 2, EISEN);
    p.ball(C + s * 31, 70, 4.4, 4.4, GOLD.slice(1));
  }
  p.capsule(C, 0, C, 80, 4.6, 4.4, EISEN);
  // Blut auf der Schneide
  for (let x = 6; x < W - 6; x++) for (let y = 40; y < H; y++) {
    const d = 88 - Math.hypot(x + 0.5 - C, y + 0.5 - 4);
    if (p.has(x, y) && d < 3 + rauh(x * 0.13, 0, 9) * 13 && rauh(x * 0.21, y * 0.12, 12) > 0.56) bleed(p, x, y, 0.92);
  }
  p.outline(RAND);
  const q = new Pix(50, 56);
  drawSkull(q, 25, 1, { size: 50, pitch: 0.1, glow: [FLAMME[1], FLAMME[2]] });
  q.outline(RAND);
  p.blit(q, C - 25, 4);
  run(p, 3771, C - 9, 32, 20, 2);
  run(p, 3772, C + 8, 32, 14, 2);
  return p;
}
/** Dasselbe von der Schmalseite */
function beilSchmal(): Pix {
  const p = new Pix(34, 96);
  p.capsule(17, 0, 17, 70, 4.6, 4.4, EISEN);
  for (let y = 58; y < 93; y++) {
    const w = 4.4 * (1 - ((y - 58) / 35) ** 2) + 0.6;
    for (let x = Math.ceil(17 - w); x < 17 + w; x++) p.set(x, y, y > 88 ? hex('#dfe7f2') : EISEN[x < 16 ? 4 : x > 18 ? 1 : 2]);
    if (rauh(y * 0.3, 1, 5) > 0.45) for (let x = 13; x < 22; x++) bleed(p, x, y, 0.8);
  }
  p.outline(RAND);
  const q = new Pix(34, 40);
  drawSkull(q, 17, 1, { size: 36, yaw: 1.5, pitch: 0.1, glow: [FLAMME[1], FLAMME[2]] });
  q.outline(RAND);
  p.blit(q, 0, 8);
  return p;
}
/** Die Stange, an der es hängt: ein Rückgrat (ein Stück, es setzt sich fort) */
function wirbelsaeule(): Pix {
  const p = new Pix(18, 40);
  for (let y = 0; y < 40; y++) {
    const k = y % 10;
    const w = k < 5 ? 4.4 : k < 7 ? 3 : 2.2;
    for (let x = Math.ceil(9 - w); x < 9 + w; x++) p.set(x, y, k > 7 ? EISEN[x < 9 ? 3 : 1] : BONE[clamp(Math.round(4.8 - ((x + 0.5 - 9) / w + 1) * 1.7 - (k === 4 || k === 6 ? 1.2 : 0)), 0, 5)]);
    if (k === 2 || k === 3) for (const s of [-1, 1]) for (let i = 4; i < 8 - (k - 2); i++) p.set(9 + s * i - (s < 0 ? 1 : 0), y + (i > 5 ? 1 : 0), BONE[s < 0 ? 4 : 2]);
  }
  for (let y = 0; y < 40; y++) for (let x = 0; x < 18; x++) if (p.has(x, y) && rauh(x * 0.4, y * 0.12, 6) > 0.66) bleed(p, x, y, 0.85);
  return p;
}

// ---------------------------------------------------------------- Standbilder, Zeichen, Schmuck

/** Chronos, der seine Kinder frisst. Der Stein ist alt, das Blut ist frisch */
function chronos(): Pix {
  const W = 88,
    H = 112;
  const g = leib({
    w: W, h: H, seed: 3781, k: 2.05, head: [44, 25], neck: [44, 37], tilt: 0.05, shoulder: [[27, 42], [61, 42]], elbow: [[11, 55], [77, 55]], hand: [[31, 53], [57, 53]], hip: [[35, 78], [53, 78]], knee: [[14, 86], [74, 86]], foot: [[21, 106], [67, 106]], toe: [0, 0.6],
    wear: 'nackt', skin: STATUE,
  });
  const p = new Pix(W, H);
  p.blit(g, 0, 0);
  // Haar und Bart, wirr
  const rng = mulberry32(3782);
  for (let k = 0; k < 120; k++) {
    const a = (k / 120) * 6.283 - 1.57;
    const top = Math.sin(a) < 0.2;
    const x = 44 + Math.cos(a) * 9.4,
      y = 25 + Math.sin(a) * 10.4;
    if (!top && Math.abs(Math.cos(a)) < 0.34) continue;
    const l = top ? 8 + rng() * 7 : 10 + rng() * 9;
    for (let j = 0; j < l; j++) p.set(x + Math.cos(a) * j * (top ? 0.75 : 0.4) + Math.sin(j * 0.7 + k) * 0.7, y + (top ? Math.sin(a) * j * 0.5 + j * j * 0.05 : j), STATUE[clamp(4 - Math.floor(rng() * 2.4) - (j > l * 0.7 ? 1 : 0) - (Math.cos(a) > 0.3 ? 1 : 0), 0, 5)]);
  }
  // aufgerissene Augen, der Mund ist voll
  for (const s of [-1, 1]) {
    p.disc(44 + s * 4.6, 22.6, 3.6, 2.9, SCHWARZ);
    p.rect(44 + s * 4.6 - 1, 22, 2, 1, FLAMME[2]);
    p.capsule(44 + s * 2, 19.6, 44 + s * 8.4, 17.6, 1.5, 1.3, STATUE.slice(1));
  }
  p.disc(44, 33.4, 6, 6.4, SCHWARZ);
  for (const x of [39, 42, 45, 48]) p.tri(x - 1, 27, x + 2, 27, x + 0.5, 31, HAUT[5]);
  // das Kind: Kopf und ein Arm fehlen schon
  const c = leib({
    w: 46, h: 74, seed: 3783, k: 1.02, head: [23, -20], neck: [23, 7], shoulder: [[16, 10], [30, 10]], elbow: [[8, 18], [31, 2]], hand: [[6, 29], [28, -8]], hip: [[19, 32], [27, 32]], knee: [[17, 46], [30, 45]], foot: [[18, 60], [28, 59]], wear: 'nackt', open: true,
  });
  c.disc(23, 7, 3.4, 2.6, BLUT[3]);
  c.disc(23, 6.4, 1.4, 1.2, BONE[5]);
  c.outline(RAND);
  p.blit(c, 21, 33);
  // seine Finger drücken sich in den Leib
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) p.capsule(44 + s * 13, 50 + k * 3.6, 44 + s * (3 + (k & 1)), 49 + k * 3.8, 1.9, 1.5, STATUE.slice(1));
  p.outline(RAND);
  pool(p, 3784, 44, 38, 8, 6, 8);
  for (const [x, y, l, w] of [[41, 38, 30, 4], [47, 36, 44, 3], [37, 62, 26, 3], [30, 58, 30, 2], [56, 58, 34, 2]]) run(p, 3785 + x, x, y, l, w);
  return p;
}

/** Die Nacht: verschleiert, blind geweint. In der Linken hält sie einen Kopf, in der Rechten die Sichel */
function nacht(): Pix {
  const W = 70,
    H = 112,
    C = 35;
  const m = new Relief(W, H);
  m.poly([[C - 9, 30], [C + 9, 30], [C + 13, 62], [C + 21, H], [C - 21, H], [C - 13, 62]], 13, 8);
  m.rod(C - 7, 16, C - 15, 62, 6, 4, 14, 9).rod(C + 7, 16, C + 15, 62, 6, 4, 14, 9);
  m.ball(C, 17, 11, 15, 18, 10);
  m.add(0, 8, W, H, (x, y) => Math.sin((x - C) * 0.66 + Math.sin(y * 0.05) * 2 + rauh(x * 0.05, y * 0.03, 4) * 4) * 1.8);
  m.dent(C, 20, 6.4, 8.6, 6);
  m.rod(C + 9, 40, C + 18, 52, 4, 3.4, 16, 17).rod(C + 18, 52, C + 20, 64, 3.2, 2.4, 17, 18);
  m.rod(C - 9, 40, C - 17, 50, 4, 3.4, 16, 17).rod(C - 17, 50, C - 21, 38, 3.2, 2.4, 17, 18);
  const p = new Pix(W, H);
  p.blit(m.carve(STATUE, { seed: 3791, base: 0.25 }), 0, 0);
  // das Gesicht unter dem Schleier: ausgeweint
  for (const s of [-1, 1]) p.disc(C + s * 3, 18, 2.1, 2.4, SCHWARZ);
  p.disc(C, 26, 2, 2.6, SCHWARZ);
  p.set(C, 22, STATUE[1]);
  for (const s of [-1, 1]) run(p, 3792 + s, C + s * 3 - 1, 20, 24, 2);
  // die Sichel
  p.rect(C - 23, 30, 3, 17, HOLZ[4]);
  p.rect(C - 21, 30, 1, 17, HOLZ[2]);
  for (let y = 0; y < 34; y++) for (let x = 0; x < 36; x++) {
    const d = Math.hypot(x + 0.5 - 16, y + 0.5 - 17),
      e = Math.hypot(x + 0.5 - 13, y + 0.5 - 19.5);
    if (d < 15.5 && e > 13.6 && y < 28 && (x > 13 || y < 17)) p.set(C - 34 + x, y, d > 14 ? hex('#dfe7f2') : EISEN[e < 15 ? 2 : 4]);
  }
  // der Kopf, am Haar gehalten
  for (let k = 0; k < 7; k++) p.line(C + 20, 62, C + 15 + k * 1.7, 74, LUMPEN[1][2 + (k % 3)]);
  face(p, C + 14, 72, 0);
  haar(p, C + 20.5, 71, 7, 13, LUMPEN[1], 3);
  run(p, 3795, C + 18, 88, 20, 3);
  run(p, 3796, C + 22, 88, 12, 2);
  p.outline(RAND);
  return p;
}

/** Zeichen der vier Haupträume, in einem Kranz aus Zähnen; k wie bei sign() */
function badge(k: number): Pix {
  const p = new Pix(36, 36);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.28318;
    p.capsule(18 + Math.cos(a) * 12, 18 + Math.sin(a) * 12, 18 + Math.cos(a) * 16, 18 + Math.sin(a) * 16, 1.7, 0.7, BONE.slice(1));
  }
  p.disc(18, 18, 13, 13, GOLD[1]);
  p.disc(17.6, 17.6, 12, 12, GOLD[3]);
  p.disc(18, 18, 10.6, 10.6, SCHWARZ);
  sign(p, 18, 18, 8.4, k, FLAMME[3], FLAMME[2], FLAMME[1]);
  p.outline(RAND);
  return p;
}

/** Banner aus gegerbter Haut, das Auge der Uhr hineingebrannt; f = wie es im Wind steht */
function fahne(f: number): Pix {
  const p = new Pix(42, 100);
  const R = ramp('#1a1210', '#3a2a22', '#604736', '#86684c', '#ab8a63', '#cbae84');
  for (let y = 5; y < 98; y++) {
    const t = (y - 5) / 93;
    const sway = Math.sin(t * 4.2 + f * 2.0944) * t * 2.6;
    for (let x = 4; x < 38; x++) {
      const e = Math.min(x - 4, 37 - x);
      if (y > 66 + rauh(x * 0.21, 1, 4) * 26 + rauh(x * 0.9, 2, 5) * 6) continue;
      if (e < (rauh(y * 0.24, x < 20 ? 1 : 2, 6) - 0.45) * 4) continue;
      if (Math.hypot((x - 29) / 4, (y - 72) / 5) + rauh(x * 0.5, y * 0.5, 8) * 0.5 < 1) continue;
      const fold = Math.sin(x * 0.5 + t * 5 + f * 2.0944) * (0.4 + t);
      p.set(x + sway, y, R[clamp(Math.round(2.9 + fold * 0.8 + (rauh(x * 0.16, y * 0.16, 3) - 0.5) * 1.8 - (e < 2 ? 1 : 0)), 0, 5)]);
    }
  }
  // eingebrannt: das Auge im Zahnkranz
  const at = (x: number, y: number, c: Col): void => {
    const t = (y - 5) / 93;
    if (p.has(Math.floor(x + Math.sin(t * 4.2 + f * 2.0944) * t * 2.6), Math.floor(y))) p.set(x + Math.sin(t * 4.2 + f * 2.0944) * t * 2.6, y, c);
  };
  for (let y = -15; y <= 15; y++) for (let x = -15; x <= 15; x++) {
    const d = Math.hypot(x, y),
      a = Math.atan2(y, x);
    const tooth = Math.floor((a / 6.28318 + 1) * 24) % 2 ? 14.6 : 12;
    const lidY = 7.4 * (1 - (x / 11) ** 2);
    if (d < tooth && d > 10.6) at(21 + x, 32 + y, hex('#120a08'));
    else if (Math.abs(x) < 10 && Math.abs(y) < lidY && (Math.abs(y) > lidY - 1.7 || d < 4.2)) at(21 + x, 32 + y, Math.abs(x) < 1 && d < 3.4 ? R[4] : hex('#120a08'));
  }
  // die Stange: ein Oberschenkel
  p.capsule(5, 4, 37, 4, 1.9, 1.9, BONE.slice(1));
  for (const x of [3, 39]) for (const y of [2.4, 5.6]) p.ball(x, y, 2.4, 2.2, BONE.slice(1));
  run(p, 3801, 11, 8, 30, 3);
  run(p, 3802, 30, 48, 24, 2);
  p.outline(RAND);
  return p;
}

/** Fiale; auf ihrer Spitze steckt einer */
function fiale(): Pix {
  const p = new Pix(48, 124);
  for (let y = 62; y < 124; y++) for (let i = 0; i < 20; i++) p.set(14 + i, y, NACHT[[3, 5, 4, 2, 1, 3, 5, 4, 3, 2, 1, 1, 3, 4, 2, 1, 1, 0, 0, 0][i]]);
  for (const y of [60, 90, 118]) [5, 4, 2, 0].forEach((t, k) => p.rect(11, y + k, 26, 1, NACHT[t]));
  p.rect(20, 98, 8, 18, SCHWARZ);
  p.disc(24, 98, 4, 5, SCHWARZ);
  drawSkull(p, 24, 100, { size: 13, pitch: 0.1 });
  for (let y = 0; y < 42; y++) {
    const w = 0.8 + y * 0.2;
    for (let i = -Math.floor(w); i < w; i++) p.set(24 + i, 20 + y, NACHT[clamp(Math.round(3.6 - (i / w) * 1.8), 0, 5)]);
    if (y % 9 === 6 && y > 20) for (const s of [-1, 1]) p.ball(24 + s * (w + 1.4), 20 + y, 2, 1.7, NACHT.slice(2));
  }
  p.outline(RAND);
  const b = leib({ ...gedreht(klein({ ...HAENGT, wear: 'hemd', cloth: LUMPEN[2], hair: LUMPEN[1], mane: 7, tilt: 0 }, 0.8), 1.35, 62, 48), seed: 3811 });
  b.outline(RAND);
  p.blit(cut(b, 7, 0, 48, 48), 0, 0);
  for (let y = 14; y < 22; y++) p.rect(24, y, y < 17 ? 1 : 2, 1, NACHT[5]);
  run(p, 3812, 23, 34, 34, 3);
  run(p, 3813, 27, 40, 20, 2);
  return p;
}

/** Feuerkorb auf drei Beinen; was darin brennt, hat noch ein Gesicht */
function feuerkorb(f: number): Pix {
  const p = new Pix(40, 78),
    C = 20;
  for (const s of [-1, 0, 1]) p.capsule(C + s * 6, 44, C + s * 14, 76, 1.8, 1.5, EISEN);
  // Flammen: Zungen, die mit f wandern
  for (let y = 0; y < 38; y++) for (let x = 0; x < 40; x++) {
    const t = 1 - y / 38,
      u = (x + 0.5 - C) / 15;
    const n = rauh(x * 0.2 + f * 7, y * 0.13 + f * 3.1, 7) * 0.75 + rauh(x * 0.45 + f * 5, y * 0.24 + f * 9, 8) * 0.35;
    const heat = 1.02 - t * 0.86 - u * u * 0.9 + (n - 0.55) * 1.05;
    if (heat > 0.24) p.set(x, y, FLAMME[heat > 0.92 ? 3 : heat > 0.62 ? 2 : heat > 0.4 ? 1 : 0]);
  }
  drawSkull(p, C, 17, { size: 23, pitch: 0.1, R: ramp('#080506', '#1c0f08', '#3c2210', '#6b411b', '#a06a2c', '#d8a452'), glow: [FLAMME[2], FLAMME[3]] });
  // der Korb: gebogene Stäbe, zwei Reifen
  for (const b of [-1, -0.62, -0.2, 0.24, 0.66, 1]) for (let y = 28; y < 48; y++) {
    const w = 15.5 * Math.sqrt(1 - ((y - 28) / 21) ** 2 * 0.72);
    p.set(C + b * w, y, EISEN[4]);
    p.set(C + b * w + 1, y, EISEN[1]);
  }
  for (const [y, w] of [[28, 16], [39, 13.5]]) for (let x = Math.ceil(C - w); x < C + w; x++) for (let j = 0; j < 3; j++) p.set(x, y + j, EISEN[clamp(Math.round(4.4 - ((x - C) / w + 0.4) * 2 - j), 0, 5)]);
  p.ball(C, 48, 9, 3.4, EISEN);
  p.outline(RAND);
  return p;
}

// ---------------------------------------------------------------- Glockenhalle

/** Umriss einer Glocke: v = von der Krone (0) bis zum Rand (1), heraus kommt die halbe Breite in Teilen ihrer Höhe */
const kelch = (v: number): number => (v < 0 ? 0 : v < 0.12 ? 0.17 + v * 1.1 : v < 0.68 ? 0.302 + (v - 0.12) * 0.1 : 0.358 + ((v - 0.68) / 0.32) ** 1.7 * 0.17);
function gloeckner(p: Pix, cx: number, cy: number, hh: number, tilt: number, seed: number): void {
  const c = Math.cos(tilt),
    s = Math.sin(tilt);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const dx = x + 0.5 - cx,
      dy = y + 0.5 - cy;
    const u = dx * c + dy * s,
      v = (-dx * s + dy * c) / hh;
    if (v < 0 || v > 1.015) continue;
    const w = kelch(v) * hh;
    if (Math.abs(u) > w) continue;
    const n = u / w;
    let t = 3.3 - (n + 0.45) * 2.1 + (n > 0.84 ? 0.9 : 0) + (rauh(x * 0.1, y * 0.1, seed) - 0.5) * 1.7;
    if (Math.abs(v - 0.2) < 0.014 || Math.abs(v - 0.44) < 0.014 || Math.abs(v - 0.72) < 0.014 || v > 0.965) t += 1.5;
    else if (Math.abs(v - 0.225) < 0.012 || Math.abs(v - 0.465) < 0.012 || Math.abs(v - 0.745) < 0.012) t -= 1.6;
    p.set(x, y, BRONZE[clamp(Math.round(t), 0, 5)]);
  }
}
/** Die Glocke: als Klöppel hängt einer darin */
function glocke(): Pix {
  const p = new Pix(104, 140);
  const b = leib({ ...klein({ ...KOPFUEBER, hair: LUMPEN[1], mane: 12, wounds: [[18, 61, 5], [21, 44, 3]] }, 1.06), seed: 3821 });
  b.outline(RAND);
  p.blit(b, 33, 56);
  const q = new Pix(104, 110);
  balken(q, 16, 0, 72, 8, 5);
  for (const x of [34, 66]) q.rect(x, 0, 5, 13, EISEN[3]);
  gloeckner(q, 52, 9, 88, 0, 3);
  // Fries: Gesichter, die aus der Bronze drängen
  for (let k = -2; k <= 2; k++) drawSkull(q, 52 + k * 11.4, 32, { size: 15, yaw: k * 0.42, pitch: 0.05, R: BRONZE, jaw: true });
  for (let x = 24; x < 82; x++) if (x % 6 < 3 && q.has(x, 77)) q.rect(x, 76, 1, 4, BRONZE[x < 52 ? 5 : 3]);
  // unten offen: der Rand, dahinter dunkel
  for (let x = 8; x < 96; x++) {
    const u = (x + 0.5 - 52) / 44;
    if (Math.abs(u) < 1) for (let j = 0; j < 7 * Math.sqrt(1 - u * u); j++) if (!q.has(x, 97 + j)) q.set(x, 97 + j, j < 1.4 ? BRONZE[4] : SCHWARZ);
  }
  run(q, 3822, 36, 80, 18, 3);
  run(q, 3823, 62, 84, 14, 2);
  q.outline(RAND);
  // (der Leib hängt vor dem hinteren, hinter dem vorderen Rand)
  const front = new Pix(104, 140);
  front.blit(q, 0, 0);
  for (let x = 28; x < 78; x++) for (let y = 99; y < 110; y++) if (p.has(x, y)) front.erase(x, y);
  p.blit(front, 0, 0);
  return p;
}
/** Die Gestürzte: sie hat ihren Läuter unter sich begraben */
function sturzglocke(): Pix {
  const W = 118,
    H = 94,
    p = new Pix(W, H);
  const T = 0.46,
    hh = 78,
    cx = 74,
    cy = 3;
  // die Öffnung: ein dunkler Mund, aus dem noch einer herauswollte
  const mx = cx - Math.sin(T) * hh,
    my = cy + Math.cos(T) * hh;
  const mund = (k: number, c: (u: number, v: number) => Col | null): void => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = x + 0.5 - mx,
        dy = y + 0.5 - my;
      const u = (dx * Math.cos(T) + dy * Math.sin(T)) / (hh * 0.53),
        v = (-dx * Math.sin(T) + dy * Math.cos(T)) / 12;
      if (u * u + v * v < k) {
        const q = c(u, v);
        if (q !== null) p.set(x, y, q);
      }
    }
  };
  mund(1.06, (u, v) => BRONZE[u * u + v * v > 0.86 ? 4 : 1]);
  mund(0.8, () => SCHWARZ);
  gloeckner(p, cx, cy, hh, T, 5);
  for (let k = -2; k <= 2; k++) drawSkull(p, cx - 9 + k * 10.5, 20 + k * 5, { size: 14, yaw: k * 0.4, pitch: 0.05, R: BRONZE });
  for (const s of [-1, 1]) p.capsule(cx + 4 + s * 4, 6, cx + 8 + s * 5, 1, 2, 1.8, BRONZE.slice(1));
  // der Sprung
  let x = 60,
    y = 84;
  for (let j = 0; j < 46; j++) {
    p.rect(x, y, clamp(5 - j * 0.1, 1, 5), 1, SCHWARZ);
    p.set(x - 1, y, BRONZE[5]);
    x += Math.sin(j * 0.6) * 0.9 + 0.34;
    y -= 1;
  }
  p.outline(RAND);
  // er: Kopf und Arm aus der Öffnung, ein Bein unter dem Rand
  const q = new Pix(W, H);
  q.capsule(28, 70, 14, 80, 2.8, 2.3, LUMPEN[2]);
  q.capsule(14, 80, 5, 88, 2, 1.6, HAUT);
  q.capsule(76, 88, 96, 84, 3.6, 3, LUMPEN[0]);
  q.capsule(96, 84, 110, 90, 2.8, 2, HAUT);
  face(q, 26, 66, 1);
  haar(q, 32.5, 65, 7, 15, LUMPEN[1], 2);
  q.outline(RAND);
  p.blit(q, 0, 0);
  fingers(p, 0, 87);
  pool(p, 3831, 34, 86, 24, 5, 0);
  for (let i = 0; i < 96; i++) p.rect(8 + i, 92 - rauh(i * 0.09, 1, 6) * 2.6, 2, 2, BLUT[rauh(i * 0.22, 2, 7) > 0.66 ? 3 : 2]);
  return p;
}

/** Der Läuter: ein Sack über dem Kopf, die Hände ans Seil genäht. 0 hoch, 1 zieht, 2 hängt in den Knien */
function laeuter(k: number): Pix {
  const W = 50,
    H = 104,
    d = [0, 8, 19][k];
  const p = new Pix(W, H);
  strick(p, 24, 0, 24, 78);
  const b = leib({
    w: W, h: H, seed: 3841, k: 1.22, head: [23, 34 + d], neck: [23, 42 + d], tilt: [0.1, -0.25, -0.5][k], shoulder: [[14, 45 + d], [32, 45 + d]], elbow: [[[9, 28], [6, 37], [7, 46]][k] as [number, number], [[38, 29], [41, 38], [39, 47]][k] as [number, number]],
    hand: [[24, [10, 20, 34][k]], [25, [17, 28, 42][k]]], hip: [[19, 68 + d * 0.8], [28, 68 + d * 0.8]], knee: [[[16, 82], [13, 83], [8, 88]][k] as [number, number], [[30, 82], [34, 83], [40, 87]][k] as [number, number]], foot: [[16, 97], [32, 97]], wear: 'hose', cloth: LUMPEN[1], sack: true, wounds: [[23, 56 + d, 3]],
  });
  b.outline(RAND);
  p.blit(b, 0, 0);
  // die Naht: grobe Stiche durch beide Hände
  for (const y of [[10, 17], [20, 28], [34, 42]][k]) for (const o of [-2, 0, 2]) p.line(22, y + o, 28, y + o + 1, LUMPEN[2][4]);
  // Kette am Fuß
  p.rect(12, 93, 8, 3, EISEN[4]);
  p.rect(12, 95, 8, 1, EISEN[1]);
  return p;
}

/** Der Ofen: ein Gesicht aus Bronze, dem das Metall aus dem Maul läuft */
function ofen(): Pix {
  const W = 160,
    H = 116,
    C = 80;
  const m = new Relief(W, H);
  m.poly([[C - 50, 4], [C + 50, 4], [C + 74, 30], [C + 78, 84], [C + 62, H], [C - 62, H], [C - 78, 84], [C - 74, 30]], 8, 10);
  m.ball(C, 52, 62, 60, 22, 20);
  // Hörner, Brauen, Nase, Wangen, Lippen
  for (const s of [-1, 1]) {
    m.rod(C + s * 40, 22, C + s * 66, 6, 10, 5, 24, 16).rod(C + s * 10, 34, C + s * 46, 22, 8, 7, 31, 27);
    m.rod(C + s * 34, 60, C + s * 44, 84, 12, 9, 27, 22).rod(C + s * 26, 70, C + s * 12, 62, 5, 5, 29, 31);
    m.dent(C + s * 28, 42, 15, 10, 15);
    m.dent(C + s * 10, 62, 4, 4, 7);
  }
  m.rod(C, 34, C, 58, 6, 10, 32, 35);
  m.dent(C, 92, 34, 24, 26);
  m.add(0, 0, W, H, (x, y) => (rauh(x * 0.12, y * 0.12, 5) - 0.5) * 2.2 + Math.sin(y * 0.6 + Math.abs(x - C) * 0.1) * (y < 26 ? 1.2 : 0));
  const p = m.carve(BRONZE, { under: ramp('#2a130a', '#3f1d0c', '#64330f', '#925016', '#c47a22', '#eaaa42'), seed: 3851, base: 0.1 });
  // Augen: Schlitze voll Glut
  for (const s of [-1, 1]) for (let j = -6; j <= 6; j++) for (let i = -12; i <= 12; i++) {
    const q = Math.hypot(i / 12, (j - s * i * 0.24) / 5.4);
    if (q < 1) p.set(C + s * 28 + i, 43 + j, GLUT[q > 0.8 ? 0 : q > 0.55 ? 1 : Math.abs(i) < 2 ? 4 : 2 + ((i + j) & 1)]);
  }
  // das Maul: Zähne oben und unten, dahinter fließt es
  for (let y = 72; y < H; y++) for (let x = C - 34; x < C + 34; x++) {
    const q = Math.hypot((x + 0.5 - C) / 32, (y + 0.5 - 94) / 21.5);
    if (q > 1) continue;
    const flow = rauh(x * 0.16, y * 0.05, 9);
    p.set(x, y, Math.abs(x + 0.5 - C) < 22 && y > 82 ? GLUT[clamp(Math.round(1.4 + flow * 3.2 + (y - 82) * 0.02), 1, 4)] : y < 84 ? hex(q > 0.86 ? '#1a0b04' : '#2c1206') : GLUT[0]);
  }
  for (let k = -3; k <= 3; k++) {
    p.tri(C + k * 8.4 - 4, 73 + Math.abs(k) * 2.2, C + k * 8.4 + 4, 73 + Math.abs(k) * 2.2, C + k * 8.4, 86 + Math.abs(k), BRONZE[4]);
    p.tri(C + k * 8.4 - 4, 73 + Math.abs(k) * 2.2, C + k * 8.4 - 1, 73 + Math.abs(k) * 2.2, C + k * 8.4, 86 + Math.abs(k), BRONZE[5]);
  }
  // Nieten, Nähte der Platten
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) p.ball(C + s * (58 + Math.sin(k * 0.5) * 12), 16 + k * 11, 2, 2, BRONZE.slice(2));
  p.outline(RAND);
  return p;
}

// ---------------------------------------------------------------- Sternwarte und Sandkammer

/** Das Fernrohr; der Sterngucker sitzt noch davor. Sein Auge klebt an der Linse, sie hat es behalten */
function fernrohr(): Pix {
  const p = new Pix(128, 108);
  // Pfeiler und Gabel
  for (let y = 66; y < 108; y++) {
    const w = y > 98 ? 17 : 9;
    for (let x = 62 - w; x < 62 + w; x++) p.set(x, y, NACHT[clamp(Math.round(4 - ((x - 62) / w + 1) * 1.9 + (y === 98 ? 1 : 0)), 0, 5)]);
  }
  drawGear(p, 62, 60, 15, 16, 6, BRONZE, 0.1);
  const tube = (ax: number, ay: number, bx: number, by: number, r0: number, r1: number, R = GOLD): void => p.capsule(ax, ay, bx, by, r0, r1, R.slice(0, 5));
  tube(34, 82, 54, 66, 3.6, 4.4);
  tube(54, 66, 82, 43, 6.8, 8);
  tube(82, 43, 108, 21, 9.6, 12);
  for (const [t, r] of [[0.26, 8.4], [0.5, 10], [0.68, 12], [0.95, 14]]) {
    const x = 34 + 76 * t,
      y = 82 - 63 * t;
    p.capsule(x - r * 0.36, y - r * 0.44, x + r * 0.36, y + r * 0.44, 2.4, 2.4, BRONZE.slice(1));
  }
  // die Linse lebt
  p.ball(112, 17.5, 13, 14, BRONZE);
  p.disc(114, 16, 9.6, 10.6, SCHWARZ);
  p.ball(114, 16, 9, 10, HAUT.slice(2));
  p.disc(115.4, 15, 5, 5.6, FLAMME[1]);
  p.disc(115.6, 15, 3.6, 4, FLAMME[2]);
  p.disc(116, 15, 1.4, 3.6, SCHWARZ);
  for (const [a, l] of [[2.6, 5], [3.5, 4], [1.9, 4], [4.4, 5]]) for (let j = 0; j < l; j++) p.set(114 + Math.cos(a) * (9 - j), 16 + Math.sin(a) * (10 - j), BLUT[4]);
  p.outline(RAND);
  // der Tote: er kniet, das Gesicht am Okular festgewachsen
  const b = leib({
    w: 64, h: 78, seed: 3861, k: 1.1, head: [31, 13], neck: [25, 19], tilt: -0.7, shoulder: [[17, 23], [27, 25]], elbow: [[24, 36], [36, 34]], hand: [[36, 28], [44, 24]], hip: [[14, 48], [21, 49]], knee: [[34, 55], [38, 60]], foot: [[30, 72], [18, 73]], toe: [-0.8, 0.5],
    wear: 'kleid', cloth: LUMPEN[0], hair: LUMPEN[2], mane: 9,
  });
  b.outline(RAND);
  p.blit(b, 0, 30);
  drawSkull(p, 32, 36, { size: 19, yaw: 0.9, pitch: 0.25 });
  run(p, 3862, 35, 48, 26, 2);
  run(p, 3863, 108, 28, 20, 2);
  return p;
}

/** Der Himmelsglobus ist ein Kopf: Meridiane in die Haut geschnitten, Nägel als Sterne */
function globus(): Pix {
  const p = new Pix(56, 72);
  const m = new Relief(56, 72);
  m.ball(28, 26, 19, 21, 24, 19).rod(28, 32, 28, 40, 14, 10, 24, 22);
  m.rod(18, 21, 26, 23, 2.4, 2.4, 26).rod(38, 21, 30, 23, 2.4, 2.4, 26).rod(28, 22, 28, 32, 2, 3.4, 27, 28);
  for (const s of [-1, 1]) m.dent(28 + s * 7, 27, 5, 4, 9).dent(28 + s * 12, 36, 4, 6, 4);
  m.dent(28, 40, 6, 4.6, 8);
  p.blit(m.carve(HAUT, { seed: 3871, base: 0.5, grain: 0.05 }), 0, 0);
  for (const s of [-1, 1]) p.disc(28 + s * 7, 27, 3.6, 2.6, SCHWARZ);
  p.disc(28, 40.4, 4.4, 3, SCHWARZ);
  for (const [cx, rx] of [[28, 6], [28, 13]]) for (let a = 0; a < 6.283; a += 0.03) {
    const x = cx + Math.cos(a) * rx,
      y = 25 + Math.sin(a) * 20;
    if (p.has(Math.floor(x), Math.floor(y)) && Math.abs(y - 27) > 4) p.set(x, y, BLUT[3]);
  }
  for (const y of [12, 33]) for (let x = 9; x < 47; x++) if (p.has(x, y)) p.set(x, y + Math.round(Math.sin(((x - 9) / 38) * 3.14) * 2), BLUT[3]);
  for (const [x, y] of [[18, 14], [24, 9], [31, 12], [38, 16], [35, 34], [20, 35], [15, 24], [41, 27]]) {
    p.set(x, y, FLAMME[2]);
    p.set(x + 1, y, GOLD[3]);
    run(p, 3872 + x, x, y + 1, 4, 1);
  }
  // Messingring und Gestell
  for (let a = 0; a < 6.283; a += 0.02) for (const r of [0, 1]) p.set(28 + Math.cos(a) * (23 + r), 26 + Math.sin(a) * (24 + r), GOLD[clamp(Math.round(3 - Math.cos(a) * 1.4 - r), 0, 5)]);
  p.capsule(28, 50, 28, 60, 2.6, 2.6, HOLZ);
  for (const s of [-1, 0, 1]) p.capsule(28, 58, 28 + s * 16, 70, 2, 1.8, HOLZ);
  p.outline(RAND);
  return p;
}

/** Armillarsphäre: drei Reife um ein Auge, k = Stellung */
function sphaere(k: number): Pix {
  const p = new Pix(52, 70);
  const hoop = (rx: number, ry: number, rot: number, front: boolean): void => {
    for (let i = 0; i < 220; i++) {
      const a = (i / 220) * 6.28318;
      if (Math.sin(a) > 0 !== front) continue;
      const x = Math.cos(a) * rx,
        y = Math.sin(a) * ry;
      const X = 26 + x * Math.cos(rot) - y * Math.sin(rot),
        Y = 26 + x * Math.sin(rot) + y * Math.cos(rot);
      p.set(X, Y, GOLD[front ? 5 : 2]);
      p.set(X, Y + 1, GOLD[front ? 3 : 1]);
      if (front && i % 14 === 0) p.set(X, Y - 1, BONE[5]);
    }
  };
  const turn = [4, 12, 20][k];
  hoop(23, turn, 0.5, false);
  hoop(23, 7, -0.42, false);
  hoop(23, 22 - turn * 0.5, 1.9, false);
  p.line(26, 2, 26, 50, GOLD[2]);
  p.ball(26, 26, 9.4, 9.4, HAUT.slice(1));
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) p.set(26 + Math.cos(i * 0.7 + 0.2) * (9 - j), 26 + Math.sin(i * 0.7 + 0.2) * (9 - j), BLUT[4]);
  const lx = [-2, 0, 2][k];
  p.disc(26 + lx, 26, 4.6, 4.6, FLAMME[1]);
  p.disc(26 + lx, 26, 3.4, 3.4, FLAMME[2]);
  p.disc(26 + lx, 26, 1.1, 3.2, SCHWARZ);
  hoop(23, turn, 0.5, true);
  hoop(23, 7, -0.42, true);
  hoop(23, 22 - turn * 0.5, 1.9, true);
  for (let y = 50; y < 64; y++) p.rect(24, y, 4, 1, BONE[y % 5 < 2 ? 5 : 3]);
  band(p, 17, 63, 18, [5, 4, 3, 1], GOLD);
  band(p, 14, 67, 24, [4, 2, 0], GOLD);
  p.outline(RAND);
  return p;
}

/** Die große Sanduhr: er steht schon bis zur Brust darin, und unten liegt, wer vor ihm dran war */
function sanduhr(): Pix {
  const W = 88,
    H = 134,
    C = W / 2;
  const p = new Pix(W, H);
  const glas = (y: number): number => {
    const t = (y - 67) / 52;
    return 2.6 + 28 * Math.sqrt(Math.max(0, 1 - (1 - Math.abs(t) * 1.04) ** 2)) * (Math.abs(t) > 0.95 ? 0.95 : 1);
  };
  for (let y = 15; y < 119; y++) for (let x = Math.ceil(C - glas(y)); x < C + glas(y); x++) p.set(x, y, NACHT[(x + 0.5 - C) / glas(y) < -0.5 ? 1 : 0]);
  // oben: er schlägt gegen das Glas
  const b = leib({
    w: W, h: 80, seed: 3881, k: 1.08, head: [C, 27], neck: [C, 34], tilt: -0.1, shoulder: [[C - 8, 37], [C + 8, 37]], elbow: [[C - 18, 41], [C + 17, 42]], hand: [[C - 17, 28], [C + 18, 30]], hip: [[C - 4, 58], [C + 4, 58]], knee: [[C - 4, 70], [C + 4, 70]], foot: [[C - 4, 78], [C + 4, 78]], wear: 'nackt', hair: LUMPEN[1], mane: 6,
  });
  for (let y = 0; y < 58; y++) for (let x = 0; x < W; x++) if (b.has(x, y) && Math.abs(x + 0.5 - C) < glas(y) - 2) {
    const i = (y * W + x) * 4;
    p.set(x, y, (b.d[i] << 16) | (b.d[i + 1] << 8) | b.d[i + 2]);
  }
  for (const s of [-1, 1]) {
    handflach(p, C + s * 18 - 4, 21, s < 0);
    run(p, 3882 + s, C + s * 18, 33, 11, 2);
  }
  // Sand: oben ein Trichter um ihn herum, unten ein Hügel aus Schädeln
  for (let y = 15; y < 119; y++) for (let x = Math.ceil(C - glas(y)); x < C + glas(y); x++) {
    const u = (x + 0.5 - C) / glas(y);
    const top = 47 + Math.abs(x - C) * -0.16 + rauh(x * 0.2, 1, 4) * 2.4,
      heap = 86 + Math.abs(x + 0.5 - C) ** 1.25 * 0.42;
    if ((y < 67 && y > top) || (y > heap && y > 70)) p.set(x, y, SANDC[clamp(Math.round(2.6 - u * 1.2 + (rauh(x * 0.6, y * 0.6, 5) - 0.5) * 2.2 - (y > 100 ? 0.6 : 0)), 0, 4)]);
    else if (Math.abs(x + 0.5 - C) < 1.4 && y > 66 && y < 90) p.set(x, y, SANDC[3 + (y & 1)]);
  }
  for (const [x, y, s, w] of [[C - 13, 101, 15, -0.5], [C + 9, 98, 16, 0.4], [C - 2, 105, 14, 0]]) drawSkull(p, x, y, { size: s, yaw: w, pitch: 0.2 });
  grasp(p, C + 14, 96);
  pool(p, 3885, C - 4, 96, 9, 5, 8);
  // Glanz auf dem Glas
  for (let y = 17; y < 118; y++) {
    const g = glas(y);
    p.set(C - g, y, STATUE[5]);
    p.set(C + g - 1, y, STATUE[3]);
    if (g > 12 && y % 9 !== 0) p.set(C - g * 0.8, y, STATUE[4]);
  }
  // Säulen: Rückgrate, Deckel aus Bronze mit Köpfen daran
  for (const x of [5, W - 9]) for (let y = 13; y < 121; y++) p.rect(x - (y % 6 < 3 ? 1 : 0), y, y % 6 < 3 ? 6 : 4, 1, BONE[clamp((x < C ? 5 : 3) - (y % 6 === 2 ? 2 : 0), 0, 5)]);
  for (const y of [3, 119]) {
    band(p, 0, y, W, [5, 4, 4, 3, 2, 3, 3, 2, 1, 0], BRONZE);
    for (let x = 5; x < W - 4; x += 9) p.rect(x, y + 5, 5, 2, BRONZE[1]);
  }
  for (const x of [9, W - 9]) drawSkull(p, x, 112, { size: 19, R: BRONZE, pitch: 0.1 });
  p.ball(C, 66, 5, 3.4, BRONZE);
  p.outline(RAND);
  return p;
}
/** Eine Hand, von innen flach gegen Glas gedrückt */
function handflach(p: Pix, x: number, y: number, flip: boolean): void {
  const rows = ['.d.d.d...', '.e.e.e.d.', '.e.e.e.e.', '.eeeeeee.', 'deeeeeee.', 'deeeeeed.', '.ddeeed..', '...dddc..'];
  p.stamp(Math.round(x), Math.round(y), flip ? rows.map((r) => [...r].reverse().join('')) : rows, { c: HAUT[3], d: HAUT[4], e: HAUT[5] });
}
/** Was durch die Enge rieselt */
function riesel(f: number): Pix {
  const p = new Pix(5, 26);
  for (let y = 0; y < 26; y++) for (let x = 1; x < 4; x++) if ((y + f * 2 + x * 3) % 5 < 3) p.set(x + (y > 20 ? Math.sign(x - 2) * ((y + f) % 2) : 0), y, SANDC[(x + y + f) % 3 ? 4 : 3]);
  return p;
}

/** Ein Blatt im Fall: vier Ansichten */
function blatt(k: number): Pix {
  const p = new Pix(7, 6);
  const F = [
    ['..ab..', '.abbc.', 'abbcd.', '..cd..'],
    ['......', 'aabbcc', '.bbcd.', '......'],
    ['...a..', '..ab..', '..bc..', '..cd..'],
    ['.ab...', 'abbc..', '.bccd.', '...d..'],
  ];
  p.stamp(0, 1, F[k], { a: LAUB[5], b: LAUB[4], c: LAUB[3], d: LAUB[2] });
  return p;
}

/** Legt die Bilder in `s` und hält nach jedem an: so lässt sich die Arbeit verteilen (totenuhr.ts in arenas/, sketch) */
export function* totenuhrSprites(s: Record<string, Pix>): Generator<Pix> {
  // (das Zifferblatt in zwei Hälften: am Stück wäre es höher als alles, was im Atlas noch frei ist)
  const uhr = dial();
  yield (s.tu_blatt0 = cut(uhr, 0, 0, DIAL.r * 2, DIAL.r));
  yield (s.tu_blatt1 = cut(uhr, 0, DIAL.r, DIAL.r * 2, DIAL.r));
  yield (s.tu_iris = iris());
  yield (s.tu_lid = lid());
  yield (s.tu_zeiger0 = hand('hour'));
  yield (s.tu_zeiger1 = hand('minute'));
  yield (s.tu_tod = tod());
  yield (s.tu_todhand0 = todhand());
  yield (s.tu_todhand1 = gewendet(s.tu_todhand0));
  yield (s.tu_rad0 = quarter(80, 9, 2, BRONZE, GOLD, 3));
  yield (s.tu_rad1 = quarter(52, 6, 2, EISEN, BRONZE, 4));
  yield (s.tu_rad2 = quarter(30, 4, 1, GOLD, EISEN, 5));
  yield (s.tu_radleib = radleib());
  yield (s.tu_seil = seil());
  yield (s.tu_schlinge = schlinge());
  yield (s.tu_auge = auge());
  yield (s.tu_stange = stange());
  for (let k = 0; k < 5; k++) yield (s['tu_trabant' + k] = trabant(k));
  yield (s.tu_beil = beil());
  yield (s.tu_beil_s = beilSchmal());
  yield (s.tu_wirbel = wirbelsaeule());
  yield (s.tu_chronos = chronos());
  yield (s.tu_nacht = nacht());
  yield (s.tu_fiale = fiale());
  yield (s.tu_glocke0 = glocke());
  yield (s.tu_glocke1 = sturzglocke());
  yield (s.tu_ofen = ofen());
  yield (s.tu_fernrohr = fernrohr());
  yield (s.tu_globus = globus());
  yield (s.tu_sanduhr = sanduhr());
  // die Gehängten am Turm: für jede Welle einer
  const haengt = [
    leib({ ...HAENGT, seed: 3901, cloth: LUMPEN[0], hair: LUMPEN[1], wounds: [[17, 27, 3]] }),
    leib({ ...HAENGT, seed: 3902, sack: true, wear: 'hemd', cloth: LUMPEN[2], lost: ['beinR'] }),
    leib({ ...HAENGT, seed: 3903, wear: 'kleid', cloth: LUMPEN[2], hair: LUMPEN[1], mane: 13 }),
  ];
  for (const [k, b] of haengt.entries()) {
    b.outline(RAND);
    yield (s['tu_gehaengt' + k] = b);
  }
  for (let k = 0; k < 3; k++) {
    yield (s['tu_fahne' + k] = fahne(k));
    yield (s['tu_korb' + k] = feuerkorb(k));
    yield (s['tu_laeuter' + k] = laeuter(k));
    yield (s['tu_sphaere' + k] = sphaere(k));
    yield (s['tu_riesel' + k] = riesel(k));
  }
  for (let k = 0; k < 4; k++) {
    yield (s['tu_zeichen' + k] = badge(k));
    yield (s['tu_laub' + k] = blatt(k));
  }
}
