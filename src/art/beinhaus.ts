// Kulisse des Beinhauses: Rose und Giebel der Schauseite, der Leuchter im Chor, der Organist, das Gerippe des Riesen,
// der Baum im Kerzengarten, Schädelpyramiden, Kessel, Girlanden, Grabkreuze, Lichter auf dem Wasser – und die Schädel, die
// sich nach einem umdrehen. 32 Pixel sind ein Schritt.
import { Pix, ramp, emi, hex } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';
import { Relief } from './relief';
import { PETALS, roseFrame, rosePetal } from './rose';
import { GREEN_EYES, drawSkull } from './schaedel';
import { BONE, IRON, TURF } from './tiles/common';
import { CHALK } from './tiles/ossuar';

const OUT = hex('#080a09');
const OLD = ramp('#15110c', '#2e251a', '#4f412c', '#746345', '#9c8a63', '#c4b48a');
const OAK = ramp('#0f0b09', '#1f1611', '#33251b', '#4b3828', '#6a5139', '#8d7050');
const WAX = ramp('#5c4a30', '#8f7a50', '#c4b07c', '#ece0b4');
const FLAME = ['#c9601a', '#ff9a2e', '#ffd070', '#fff4cc'].map((c) => emi(c));
const BREW = ['#0f6a3c', '#1fc070', '#6dffb0', '#dcffe9'].map((c) => emi(c));
/** Blickrichtungen eines Schädels, der sich umdreht: 0 = genau her, dann in Achteldrehungen nach rechts */
export const TURNS = 8;

/** Kerzenflamme über (x, y); f = Bild (0..2) */
function flame(p: Pix, x: number, y: number, f: number, big = false): void {
  const lean = [0, 1, -1][f % 3];
  p.set(x, y, FLAME[1]);
  p.set(x, y - 1, FLAME[3]);
  p.set(x + (big ? 1 : 0), y - 1, FLAME[2]);
  p.set(x, y - 2, FLAME[f === 1 ? 2 : 3]);
  p.set(x + lean, y - 3, FLAME[1]);
  if (big) {
    p.set(x - 1, y - 1, FLAME[1]);
    p.set(x, y - 3, FLAME[2]);
    p.set(x + lean, y - 4, FLAME[1]);
    p.set(x + lean, y - 5, FLAME[0]);
  }
}
/** Kerze: Fuß bei (x, y), h hoch */
function candle(p: Pix, x: number, y: number, h: number, w: number, f: number): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.set(x + i, y - j, WAX[clamp(3 - i - (j < 2 ? 1 : 0), 0, 3)]);
  p.set(x - 1, y, WAX[1]);
  p.set(x + w, y, WAX[0]);
  p.set(x - 1, y - Math.floor(h / 2), WAX[2]);
  flame(p, x + (w >> 1), y - h, f, w > 2);
}

/** Totenlichter: eine Kerze auf dem Schädel, das Wachs ist ihm über die Stirn gelaufen; kind 1/2: ganze Gruppen */
function lights(kind: number, f: number): Pix {
  if (kind === 0) {
    const p = new Pix(22, 36);
    drawSkull(p, 11, 15, { size: 20, pitch: 0.12, R: OLD, jaw: true });
    p.rect(8, 15, 6, 2, WAX[2]);
    for (const [x, n] of [[7, 5], [9, 3], [12, 7], [14, 4]]) p.rect(x, 16, 1, n, WAX[x === 9 ? 3 : 2]);
    candle(p, 9, 15, 8, 3, f);
    p.outline(OUT);
    return p;
  }
  const p = new Pix(58, kind === 1 ? 46 : 38);
  const b = p.h;
  const rng = mulberry32(1801 + kind);
  const set: [number, number, number, number][] = kind === 1 ? [[14, 20, 18, 7], [44, 20, 18, 5], [29, 12, 22, 9], [6, 28, 17, 4], [22, 27, 18, 6], [37, 27, 18, 8], [52, 28, 17, 5]] : [[10, 18, 18, 8], [48, 17, 19, 6], [28, 15, 22, 7]];
  for (const [x, y, s, h] of set) {
    const yaw = (rng() - 0.5) * 1.4;
    drawSkull(p, x, y, { size: s, yaw, pitch: 0.12, R: rng() < 0.5 ? OLD : BONE });
    p.rect(x - 3, y, 5, 2, WAX[2]);
    p.rect(x - 3, y + 1, 1, 4, WAX[2]);
    p.rect(x + 1, y + 1, 1, 6, WAX[1]);
    candle(p, x - 1, y, h, 2, f + x);
  }
  for (const [x, h] of [[20, 5], [35, 7], [40, 4]]) candle(p, x, b - 2, h, 2, f + x);
  p.outline(OUT);
  return p;
}

/** Pyramide aus Schädeln, oben brennt ein Licht */
function pyramid(f: number): Pix {
  const p = new Pix(76, 84);
  const rng = mulberry32(1811);
  for (let r = 0; r < 5; r++) {
    const n = 5 - r;
    for (let k = 0; k < n; k++) {
      const x = 38 + (k - (n - 1) / 2) * 14.6;
      drawSkull(p, x, 64 - r * 12.5, { size: 19, yaw: (rng() - 0.5) * 1.2, pitch: 0.1, R: rng() < 0.3 ? OLD : BONE, jaw: false, glow: rng() < 0.12 ? GREEN_EYES : undefined });
    }
  }
  p.rect(35, 13, 6, 2, WAX[2]);
  candle(p, 37, 13, 6, 3, f);
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Schauseite und Chor

/** Giebel über der Rose: ein Kamm aus Rippen, in der Mitte das Kreuz aus Schenkelknochen; ein Stück fehlt */
function gable(): Pix {
  const W = 384,
    H = 104,
    C = W / 2;
  const m = new Relief(W, H);
  // ansteigende Schrägen, darauf Krabben
  m.box(0, H - 16, W, 16, 14, 4).poly([[C, 32], [C + 122, H - 10], [C - 122, H - 10]], 13, 4);
  m.add(0, 0, W, H - 16, (x, y) => (y - 50 > Math.abs(x - C) * 0.63 ? -4 : 0));
  m.dent(C, 78, 13, 13, 9);
  const s = m.carve(CHALK, { seed: 1821, base: 0.1 });
  const p = new Pix(W, H);
  p.blit(s, 0, 0);
  // im Giebelfeld ein Schädel mit Flügeln aus Schulterblättern
  for (const q of [-1, 1]) for (let k = 0; k < 6; k++) p.capsule(C + q * 11, 80 + k * 0.6, C + q * (40 - k * 4), 84 - k * 5 + k * k * 0.7, 1.8, 0.8, BONE);
  p.disc(C, 78, 12, 12, OUT);
  drawSkull(p, C, 65, { size: 27, pitch: 0.14, glow: GREEN_EYES });
  // Krabben: Rippen, die aus der Schräge wachsen
  for (let k = 1; k < 9; k++) {
    for (const q of [-1, 1]) {
      const x = C + q * k * 11.6,
        y = 32 + k * 7;
      p.capsule(x, y + 2, x + q * 4, y - 6, 1.8, 1.4, BONE);
      p.capsule(x + q * 4, y - 6, x + q * 1, y - 11, 1.4, 0.8, BONE);
    }
  }
  for (const q of [-1, 1]) for (let k = 0; k < 6; k++) {
    const x = C + q * (118 + k * 13);
    drawSkull(p, x, H - 27, { size: 16, jaw: false, yaw: -q * 0.4, pitch: 0.1 });
  }
  // das Kreuz
  p.capsule(C, 34, C, 6, 3, 2.6, BONE);
  p.capsule(C - 11, 16, C + 11, 16, 2.4, 2.4, BONE);
  for (const [x, y] of [[C - 1.8, 4], [C + 1.8, 4], [C - 13, 14.6], [C - 13, 17.6], [C + 13, 14.6], [C + 13, 17.6]]) p.ball(x, y, 2.7, 2.6, BONE);
  // die rechte Ecke ist eingestürzt
  const rng = mulberry32(1822);
  for (let x = C + 134; x < W; x++) {
    const cut = 22 + (x - C - 134) * 0.9 + rng() * 5;
    for (let y = 0; y < H; y++) if (y < H - 44 + cut) p.erase(x, y);
  }
  p.outline(OUT);
  return p;
}

/** Fiale auf den niedrigen Flanken: ein Turm aus Wirbeln und Schädeln */
function pinnacle(): Pix {
  const p = new Pix(36, 78);
  p.rect(5, 66, 26, 12, CHALK[3]);
  p.rect(5, 66, 26, 2, CHALK[5]);
  p.rect(5, 75, 26, 3, CHALK[1]);
  for (let k = 0; k < 9; k++) {
    const y = 60 - k * 5.6,
      r = 8 - k * 0.65;
    p.ball(18, y + 2, r, 3.4, BONE);
    p.ball(18 - r, y + 1, 2.2, 1.8, BONE);
    p.ball(18 + r, y + 1, 2.2, 1.8, BONE.slice(0, 5));
  }
  drawSkull(p, 18, 1, { size: 18, pitch: 0.1 });
  p.outline(OUT);
  return p;
}

/** Gurtbogen, der von der eingestürzten Decke des Chors übrig ist: neun Schritte von Säule zu Säule */
function rib(broken: boolean): Pix {
  const W = 320,
    H = 92,
    C = W / 2;
  const m = new Relief(W, H);
  // flacher Spitzbogen: außen und innen je eine Kurve über dem Kämpfer
  const up = (u: number, half: number, rise: number): number => (u >= half ? -1 : rise * Math.sqrt(1 - (u / half) ** 2) + 9 * Math.max(0, 1 - u / 58));
  m.each(0, 0, W, H, (x, y, h) => {
    const u = Math.abs(x - C),
      v = H - y;
    const out = up(u, 152, 80),
      inn = up(u, 136, 64);
    if (v > out || v < inn || (broken && x > C + 26 && x < C + 74 + ((y * 7) % 9))) return h;
    const t = u > 120 ? (152 - u) / 16 : (out - v) / Math.max(1, out - inn);
    return 12 - Math.abs(t - 0.4) * 9 + (Math.floor((Math.atan2(v + 40, x - C) + 4) * 26) % 2 ? 0.7 : 0);
  });
  const p = new Pix(W, H);
  p.blit(m.carve(CHALK, { seed: 1831, base: 0.2 }), 0, 0);
  // unter dem Bogen hängen Wirbel wie Zapfen
  for (let k = -9; k <= 9; k++) {
    const u = Math.abs(k) * 15.5;
    if (broken && k > 1 && k < 6) continue;
    const y = H - up(u, 136, 64);
    if (y > H - 8) continue;
    p.ball(C + k * 15.5, y + 2, 2.6, 2.4, BONE);
    p.ball(C + k * 15.5, y + 6, 1.8, 1.8, BONE);
  }
  p.outline(OUT);
  return p;
}

/** Der Leuchter: aus jedem Knochen des Menschen wenigstens einer. Zwei Ränge Kerzen auf Schädeln, dazwischen Ketten aus Wirbeln */
function chandelier(f: number): Pix {
  const W = 132,
    H = 138,
    C = W / 2;
  const p = new Pix(W, H);
  const chain = (ax: number, ay: number, bx: number, by: number, sag: number): void => {
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 3.4);
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      p.ball(ax + (bx - ax) * t, ay + (by - ay) * t + Math.sin(t * Math.PI) * sag, 1.7, 1.4, k & 1 ? BONE : OLD);
    }
  };
  for (let y = 0; y < 34; y += 1) p.set(C, y, IRON[y % 4 < 2 ? 4 : 2]);
  for (const s of [-1, 1]) {
    chain(C, 26, C + s * 34, 60, -3);
    chain(C + s * 34, 62, C + s * 58, 88, 7);
    chain(C + s * 58, 92, C + s * 6, 112, 9);
    chain(C + s * 34, 64, C, 70, 9);
  }
  // Schaft: Becken, Wirbel, unten ein Bündel
  for (let k = 0; k < 11; k++) {
    p.ball(C, 40 + k * 6.6, 5.4 - Math.abs(k - 5) * 0.3, 3, BONE);
    for (const s of [-1, 1]) p.ball(C + s * 6, 40 + k * 6.6, 2, 1.6, BONE);
  }
  for (const s of [-1, 1]) {
    p.ball(C + s * 9, 34, 9, 6, BONE);
    p.ball(C + s * 9, 34, 3.4, 2.4, BONE.slice(0, 2));
  }
  for (let k = -3; k <= 3; k++) {
    p.capsule(C + k * 2, 108, C + k * 5.4, 126 - Math.abs(k) * 2.4, 1.5, 1.3, BONE);
    p.ball(C + k * 5.4, 127 - Math.abs(k) * 2.4, 2.2, 2, BONE);
  }
  drawSkull(p, C, 103, { size: 20, pitch: 0.2, glow: GREEN_EYES });
  // Arme: Schenkel, darauf Schädel mit Kerzen
  const arm = (s: number, x: number, y: number, y0: number): void => {
    p.capsule(C + s * 4, y0, C + s * x * 0.55, y0 + 8, 2, 2, BONE);
    p.capsule(C + s * x * 0.55, y0 + 8, C + s * x, y, 2, 1.6, BONE);
    p.ball(C + s * x * 0.55, y0 + 8, 3, 3, BONE);
  };
  for (const s of [-1, 1]) {
    arm(s, 34, 58, 62);
    arm(s, 58, 86, 88);
    arm(s, 27, 90, 86);
  }
  const lamp = (x: number, y: number, size: number, h: number, yaw: number): void => {
    drawSkull(p, x, y - size + 4, { size, yaw, pitch: 0.14, jaw: false });
    p.rect(x - 2, y - size + 4, 4, 1, WAX[2]);
    p.rect(x - 2, y - size + 5, 1, 3, WAX[2]);
    candle(p, Math.round(x) - 1, Math.round(y - size + 3), h, 2, f + Math.round(x));
  };
  for (const s of [-1, 1]) {
    lamp(C + s * 34, 60, 17, 8, s * 0.6);
    lamp(C + s * 58, 88, 17, 8, s * 0.8);
    lamp(C + s * 27, 92, 17, 7, s * 0.3);
  }
  lamp(C, 84, 19, 9, 0);
  p.outline(OUT);
  return p;
}

/**
 * Der Organist, von hinten: ein Gerippe im Frack, das vor den Manualen sitzt. 0 = der Kopf ist ihm auf die Brust gesunken,
 * 1..4 = er spielt
 */
function organist(k: number): Pix {
  const W = 62,
    H = 66,
    C = W / 2;
  const p = new Pix(W, H);
  const play = k > 0;
  const beat = play ? [0, 1, 0, -1][k - 1] : 0;
  const R = ramp('#0a0b0d', '#15171b', '#23272c', '#363c43', '#525b63');
  const m = new Relief(W, H);
  // Rücken, Schöße, Schemel
  m.poly([[C - 11, 26 - beat], [C + 11, 26 - beat], [C + 13, 40], [C + 10, 52], [C - 10, 52], [C - 13, 40]], 12, 6);
  m.poly([[C - 9, 48], [C - 1, 48], [C - 3, H - 4], [C - 11, H - 2]], 12, 2).poly([[C + 1, 48], [C + 9, 48], [C + 11, H - 2], [C + 3, H - 4]], 12, 2);
  m.add(0, 28, W, 52, (x) => (Math.abs(x - C) < 0.8 ? -3 : 0));
  // Arme: beim Spiel greifen die Ellbogen weit aus
  for (const s of [-1, 1]) {
    const lift = play ? (s * beat > 0 ? -9 : s * beat < 0 ? 3 : -2) : 7;
    m.rod(C + s * 10, 28 - beat, C + s * (play ? 21 : 15), 37 + lift * 0.5, 3.8, 3, 13, 12);
    m.rod(C + s * (play ? 21 : 15), 37 + lift * 0.5, C + s * (play ? 19 + beat * s * 3 : 9), 30 + lift, 3, 2.4, 12, 9);
  }
  const s = m.carve(R, { seed: 1841, base: 0.3 });
  p.rect(C - 14, 52, 28, 3, OAK[4]);
  p.rect(C - 14, 55, 28, 1, OAK[1]);
  for (const x of [C - 13, C + 10]) p.rect(x, 55, 3, H - 56, OAK[2]);
  p.blit(s, 0, 0);
  // zerschlissener Rücken: Rippen schauen durch
  for (let r = 0; r < 4; r++) for (let i = 2; i < 8 - r; i++) p.set(C + i, 32 + r * 3 - beat + i * 0.3, BONE[4 - (i > 5 ? 2 : 0)]);
  p.rect(C, 30 - beat, 1, 13, BONE[3]);
  p.rect(C - 4, 23 - beat, 8, 3, WAX[2]);
  // Hände
  if (play) for (const q of [-1, 1]) {
    const lift = q * beat > 0 ? -9 : q * beat < 0 ? 3 : -2;
    for (let i = 0; i < 4; i++) p.rect(C + q * (17 + beat * q * 3) - 3 + i * 2, 24 + lift + (i & 1), 1, 5, BONE[5]);
  }
  drawSkull(p, C + beat * 2, play ? 2 - Math.abs(beat) : 9, { size: 22, yaw: 3.14 + beat * 0.5, pitch: play ? -0.1 : 0.35 });
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Der Riese

/**
 * Ein Rippenpaar des Riesen, der auf dem Rücken liegt: acht Schritte breit, aus der Erde heraus und nach innen gebogen.
 * kind 1: rechts abgebrochen, 2: links nur ein Stumpf
 */
function giantRib(kind: number): Pix {
  const W = 256,
    H = 126,
    C = W / 2;
  const p = new Pix(W, H);
  const rng = mulberry32(1851 + kind);
  for (const s of [-1, 1]) {
    const end = kind === 1 && s > 0 ? 0.58 : kind === 2 && s < 0 ? 0.34 : 1;
    const N = 90;
    for (let i = 0; i <= N * end; i++) {
      const t = i / N;
      // vom Boden erst nach außen, dann im Bogen zur Mitte
      const a = -0.3 + t * 2.45;
      const x = C + s * (22 + 96 * Math.cos(a - 0.12) + (t > 0.6 ? (t - 0.6) * 14 : 0)),
        y = H - 4 - 112 * Math.max(0, Math.sin(clamp(a + 0.3, 0, 3) * 0.72));
      const r = 7.6 - 4.6 * t;
      p.ball(x, y, r, r, BONE.slice(t < 0.12 ? 0 : 1, t < 0.12 ? 5 : 6), 0.5);
    }
    // Kerbe entlang der Rippe, Moos am Fuß
    for (let k = 0; k < 26; k++) {
      const x = Math.round(C + s * (108 + rng() * 14)),
        y = Math.round(H - 2 - rng() * 26);
      if (p.has(x, y)) p.set(x, y, TURF[1 + Math.floor(rng() * 3)]);
    }
  }
  p.outline(OUT);
  return p;
}

/** Ein Wirbel des Riesen */
function vertebra(): Pix {
  const p = new Pix(56, 34);
  p.capsule(8, 22, 48, 22, 4, 4, BONE);
  p.ball(28, 22, 14, 11, BONE, 0.6);
  p.capsule(28, 14, 28, 5, 4.4, 2.8, BONE);
  p.ball(28, 24, 5, 4, BONE.slice(0, 3));
  for (const x of [6, 50]) p.ball(x, 21, 4.6, 5, BONE);
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Höfe

/** Der Baum im Kerzengarten: Stamm und Äste aus Knochen, daran Lichter in kleinen Käfigen */
function tree(f: number): Pix {
  const W = 176,
    H = 186,
    C = W / 2;
  const p = new Pix(W, H);
  const rng = mulberry32(1861);
  const tips: [number, number][] = [];
  const grow = (x: number, y: number, a: number, len: number, r: number, depth: number): void => {
    const x1 = x + Math.cos(a) * len,
      y1 = y + Math.sin(a) * len;
    p.capsule(x, y, x1, y1, r, r * 0.74, depth > 2 ? OLD : BONE, 0.5);
    p.ball(x1, y1, r * 1.15, r * 1.1, BONE);
    if (depth >= 6 || r < 0.8) {
      tips.push([x1, y1]);
      return;
    }
    const n = depth === 0 ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const spread = (k - (n - 1) / 2) * (depth === 0 ? 0.95 : 0.85) + (rng() - 0.5) * 0.4;
      grow(x1, y1, a + spread, depth === 0 ? 27 + rng() * 6 : len * (0.68 + rng() * 0.2), r * 0.68, depth + 1);
    }
  };
  // Wurzeln: Hände, die sich in die Erde krallen
  for (const [dx, dy] of [[-30, 8], [-18, 13], [20, 13], [33, 8], [2, 14]]) {
    p.capsule(C + dx * 0.2, H - 26, C + dx, H - 14 + dy * 0.6, 4.6, 2, OLD, 0.5);
  }
  // der Stamm: mehrere Schenkel nebeneinander, in sich gedreht
  for (let k = -2; k <= 2; k++) {
    p.capsule(C + k * 6.6, H - 12, C + k * 4.6 + 3, H - 62, 5.6, 5, k & 1 ? OLD : BONE, 0.5);
    p.capsule(C + k * 4.6 + 3, H - 62, C + k * 3.8, H - 108, 5, 4.4, k & 1 ? OLD : BONE, 0.5);
  }
  grow(C, H - 102, -Math.PI / 2, 12, 8.6, 0);
  drawSkull(p, C + 2, H - 88, { size: 28, pitch: 0.12, glow: GREEN_EYES });
  // Lichter an den Spitzen
  tips.forEach(([x, y], k) => {
    if (k % 3 !== 1) return;
    const l = 5 + (k % 4) * 3;
    for (let j = 0; j < l; j++) p.set(x, y + j, IRON[3]);
    p.rect(Math.round(x) - 2, Math.round(y) + l, 5, 1, IRON[4]);
    p.rect(Math.round(x) - 2, Math.round(y) + l + 6, 5, 1, IRON[3]);
    for (let j = 1; j < 6; j++) {
      p.set(x - 2, y + l + j, IRON[3]);
      p.set(x + 2, y + l + j, IRON[2]);
      p.set(x, y + l + j, FLAME[(j + f + k) % 3 === 0 ? 2 : 3]);
      p.set(x - 1, y + l + j, FLAME[1]);
      p.set(x + 1, y + l + j, FLAME[1]);
    }
  });
  p.outline(OUT);
  return p;
}

/** Grabkreuze und Steine; kind 0 Eisenkreuz, 1 schiefer Stein, 2 Kreuz aus Knochen */
function marker(kind: number): Pix {
  const p = new Pix(34, 50);
  if (kind === 1) {
    const m = new Relief(34, 50);
    m.poly([[7, 14], [12, 6], [22, 4], [28, 11], [30, 50], [5, 50]], 10, 3).dent(18, 17, 7, 7, 2);
    p.blit(m.carve(CHALK, { seed: 1871 }), 0, 0);
    drawSkull(p, 18, 10, { size: 14, R: CHALK, jaw: false, base: 0.4 });
    for (const [y, n] of [[29, 14], [33, 10], [37, 13]]) for (let x = 0; x < n; x++) if ((x * 5 + y) % 4) p.set(11 + x, y, CHALK[1]);
  } else {
    const R = kind === 0 ? [IRON[1], IRON[2], IRON[3], IRON[4], hex('#8a8aa0')] : BONE;
    p.capsule(17, 48, 16, 6, 1.8, 1.8, R);
    p.capsule(6, 18, 27, 16, 1.7, 1.7, R);
    for (const [x, y] of [[16, 4], [4.5, 18], [28.5, 16]]) p.ball(x, y, 2.8, 2.8, R);
    if (kind === 0) for (let a = 0; a < 6.28; a += 0.1) p.set(16.5 + Math.cos(a) * 7, 17 + Math.sin(a) * 7, IRON[(a * 3) & 1 ? 4 : 3]);
    else p.rect(14, 15, 5, 4, WAX[1]);
  }
  const rng = mulberry32(1875 + kind);
  for (let x = 6; x < 29; x++) for (let y = 0; y < 2 + rng() * 5; y++) p.set(x, 49 - y, TURF[1 + (y > 2 ? 2 : 0) + (rng() < 0.4 ? 1 : 0)]);
  p.outline(OUT);
  return p;
}

/** Ein Licht, das auf dem Wasser treibt: die Kerze in einer Schädeldecke */
function floater(f: number): Pix {
  const p = new Pix(20, 20);
  for (let y = 0; y < 7; y++) {
    const half = 8 * Math.sqrt(1 - (y / 7.4) ** 2);
    for (let x = Math.ceil(10 - half); x < 10 + half; x++) p.set(x, 12 + y, BONE[clamp(5 - Math.floor((x - 10 + half) / (half * 0.55)) - (y > 4 ? 1 : 0), 1, 5)]);
  }
  p.rect(3, 12, 14, 1, BONE[1]);
  candle(p, 9, 13, 5, 3, f);
  p.outline(OUT);
  return p;
}

/** Bug des Nachens: hochgezogen, ein Schädel als Galionsfigur, daran eine Laterne */
function prow(f: number): Pix {
  const p = new Pix(48, 84);
  for (let k = 0; k < 5; k++) p.capsule(40 - k * 1.5, 82, 21 - k, 30, 3, 2, OAK, 0.4);
  p.capsule(21, 32, 14, 14, 3, 2, OAK, 0.4);
  for (let y = 40; y < 80; y += 6) p.capsule(44 - (80 - y) * 0.34, y, 32 - (80 - y) * 0.3, y + 1, 1, 1, BONE);
  drawSkull(p, 15, 2, { size: 22, yaw: -0.8, pitch: 0.1, glow: GREEN_EYES });
  // Laterne
  p.line(25, 30, 37, 24, IRON[4]);
  p.rect(37, 24, 1, 5, IRON[4]);
  p.rect(33, 29, 9, 2, IRON[4]);
  p.rect(33, 41, 9, 2, IRON[3]);
  for (let y = 31; y < 41; y++) for (let x = 33; x < 42; x++) p.set(x, y, x === 33 || x === 41 ? IRON[3] : BREW[clamp(3 - Math.floor(Math.hypot(x - 37.5, y - 36) * 0.62) + ((x + y + f) % 5 === 0 ? -1 : 0), 0, 3)]);
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Siederei und Gewölbe

/** Der große Kessel: über dem Rand kocht es, daraus ragen Knochen */
function cauldron(f: number): Pix {
  const p = new Pix(88, 44);
  const rng = mulberry32(1881);
  // was obenauf schwimmt
  for (const [x, y, x1, y1] of [[24, 26, 14, 6], [60, 26, 72, 9]]) {
    p.capsule(x, y, x1, y1, 2, 2, BONE);
    for (const s of [-1.6, 1.6]) p.ball(x1 + s, y1 - 1, 2.6, 2.4, BONE);
  }
  drawSkull(p, 43, 6 + (f & 1), { size: 24, yaw: 0.35, pitch: -0.25 });
  for (let k = 0; k < 16; k++) {
    const x = 9 + k * 4.7,
      r = 3 + 2.6 * Math.abs(Math.sin(k * 1.9 + f * 1.571));
    p.ball(x, 31, r, r, BREW.map((c) => c));
    if (rng() < 0.5) p.set(x, 24 - ((k * 5 + f * 3) % 12), BREW[2]);
  }
  for (let y = 32; y < 44; y++) for (let x = 4; x < 84; x++) p.set(x, y, y < 35 ? IRON[y === 32 ? 4 : 3] : IRON[clamp(4 - Math.floor((x - 4) / 20) + (y % 8 === 0 ? -1 : 0), 0, 4)]);
  for (const [x, n] of [[16, 8], [35, 5], [58, 10], [74, 6]]) p.rect(x, 32, 2, n, BREW[1]);
  p.outline(OUT);
  return p;
}
/** ... und der kleine */
function pot(f: number): Pix {
  const p = new Pix(44, 26);
  p.capsule(28, 18, 35, 5, 1.6, 1.6, OAK);
  for (let k = 0; k < 8; k++) {
    const r = 2.4 + 2 * Math.abs(Math.sin(k * 2.1 + f * 1.571));
    p.ball(6 + k * 4.6, 17, r, r, BREW);
  }
  for (let y = 18; y < 26; y++) for (let x = 3; x < 41; x++) p.set(x, y, IRON[clamp((y < 20 ? 4 : 3) - Math.floor((x - 3) / 14), 0, 4)]);
  p.outline(OUT);
  return p;
}

/** Was von der Decke hängt: Knochen zum Trocknen */
function hanging(kind: number): Pix {
  const p = new Pix(38, 58);
  p.rect(18, 0, 1, 14, IRON[4]);
  p.rect(6, 13, 26, 2, IRON[4]);
  p.rect(6, 14, 26, 1, IRON[2]);
  if (kind === 0) {
    for (const [x, l] of [[9, 30], [15, 36], [22, 33], [28, 28]]) {
      p.rect(x, 15, 1, 4, WAX[1]);
      p.capsule(x, 21, x, 15 + l - 3, 1.5, 1.5, BONE);
      for (const y of [20, 15 + l - 2]) for (const s of [-1.5, 1.5]) p.ball(x + s, y, 1.9, 1.8, BONE);
    }
  } else {
    // ein Brustkorb
    p.capsule(19, 17, 19, 50, 1.6, 1.6, BONE);
    for (let r = 0; r < 6; r++) for (const s of [-1, 1]) for (let i = 0; i <= 14; i++) {
      const a = i / 14;
      p.set(19 + s * Math.sin(a * 2.5) * (13 - Math.abs(r - 2)), 19 + r * 4.6 + a * a * 7, BONE[a > 0.7 ? 2 : 4]);
      p.set(19 + s * Math.sin(a * 2.5) * (13 - Math.abs(r - 2)), 20 + r * 4.6 + a * a * 7, BONE[a > 0.7 ? 1 : 3]);
    }
  }
  p.outline(OUT);
  return p;
}

/** Girlande aus Wirbeln und Schädeln, von Pfeiler zu Pfeiler: `cells` Schritte */
function garland(cells: number): Pix {
  const W = cells * 32;
  const p = new Pix(W, 38);
  for (let x = 2; x < W - 2; x += 4) {
    const t = x / W;
    p.ball(x, 4 + Math.sin(t * Math.PI) * 17, 2.2, 1.9, (x >> 2) & 1 ? BONE : OLD);
  }
  for (let k = 1; k < cells * 1.5; k++) {
    const t = k / (cells * 1.5);
    drawSkull(p, t * W, 2 + Math.sin(t * Math.PI) * 17, { size: k % 2 ? 15 : 12, yaw: (t - 0.5) * 1.4, pitch: 0.15 });
  }
  p.outline(OUT);
  return p;
}

/** Häuflein Gebein auf dem Boden */
function heap(kind: number): Pix {
  const p = new Pix(50, 24);
  const rng = mulberry32(1891 + kind);
  for (let k = 0; k < 15; k++) {
    const x = 8 + rng() * 34,
      y = 21 - rng() * 10 * (1 - Math.abs(x - 25) / 25),
      a = (rng() - 0.5) * 1.4,
      l = 5 + rng() * 5;
    p.capsule(x - Math.cos(a) * l, y - Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l * 0.5, 1.2, 1.2, rng() < 0.4 ? OLD : BONE);
  }
  for (const [x, y, w] of kind ? [[16, 7, 0.7], [33, 8, -0.5]] : [[25, 5, 0.3]]) drawSkull(p, x, y, { size: 16, yaw: w, pitch: 0.1, jaw: false });
  p.outline(OUT);
  return p;
}

export function beinhausSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  s.bh_rose = roseFrame();
  for (let k = 0; k < PETALS; k++) s['bh_blatt' + k] = rosePetal(k).pix;
  s.bh_giebel = gable();
  s.bh_fiale = pinnacle();
  s.bh_gurt0 = rib(false);
  s.bh_gurt1 = rib(true);
  for (let k = 0; k < 3; k++) {
    s['bh_rippe' + k] = giantRib(k);
    s['bh_grab' + k] = marker(k);
  }
  s.bh_wirbel = vertebra();
  for (let k = 0; k < 5; k++) s['bh_organist' + k] = organist(k);
  for (let k = 0; k < 2; k++) {
    s['bh_haken' + k] = hanging(k);
    s['bh_haufen' + k] = heap(k);
  }
  s.bh_girlande3 = garland(3);
  s.bh_girlande4 = garland(4);
  for (let f = 0; f < 3; f++) {
    for (let k = 0; k < 3; k++) s[`bh_licht${'abc'[k]}${f}`] = lights(k, f);
    s['bh_pyramide' + f] = pyramid(f);
    s['bh_leuchter' + f] = chandelier(f);
    s['bh_baum' + f] = tree(f);
    s['bh_treiblicht' + f] = floater(f);
    s['bh_bug' + f] = prow(f);
  }
  for (let f = 0; f < 4; f++) {
    s['bh_kessel' + f] = cauldron(f);
    s['bh_topf' + f] = pot(f);
  }
  // Schädel, die sich umdrehen: je Richtung einmal mit leeren Höhlen, einmal mit Glut darin
  const turn = (size: number, k: number, glow: boolean): Pix => {
    const p = new Pix(Math.ceil(size * 0.92) + 2, size + 2);
    drawSkull(p, p.w / 2, 1, { size, yaw: (k / TURNS) * Math.PI * 2, pitch: 0.08, glow: glow ? GREEN_EYES : undefined });
    p.outline(OUT);
    return p;
  };
  for (let k = 0; k < TURNS; k++) {
    for (const g of [0, 1]) {
      s[`bh_gaffer${g}${k}`] = turn(20, k, g === 1);
      s[`bh_riese${g}${k}`] = turn(112, k, g === 1);
    }
  }
  return s;
}
