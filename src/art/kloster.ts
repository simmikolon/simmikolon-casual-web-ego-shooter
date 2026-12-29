// Kulisse des Klosterhofs: Kirchenfenster, Turmhelme und Glocken, Standbilder und Wasserspeier, Bäume, Rosen und Gräber,
// Leuchter und Banner, der Brunnen – und die Raben. Wie alle Grafiken entsteht auch das hier aus Code.
//
// 32 Pixel sind ein Schritt, wie bei den Kacheln. Was weit weg hängt (Rosette, Turmhelme), besteht aus groben Formen:
// aus zwanzig Schritt Entfernung bleibt von vier Pixeln einer übrig.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';

export const OUT = hex('#0a0711');
export const STONE = ramp('#17131f', '#2b2539', '#433b57', '#5f5577', '#81769b', '#aca2c4', '#d3cbe4');
const SLATE = ramp('#0a0b14', '#141725', '#1f2438', '#2d344e', '#404a69', '#5b6688');
export const GOLD = ramp('#2a1a0c', '#553512', '#8a5c1e', '#c08a34', '#ecc56a');
export const IRON = ramp('#0b0a0f', '#17161e', '#272631', '#3c3b49', '#59586e', '#8583a0');
export const WOOD = ramp('#150d13', '#2b1a22', '#46282e', '#663c38', '#875846', '#a87a5c');
export const BARK = ramp('#100c14', '#1f1822', '#332834', '#4b3c49', '#695766', '#8b7787');
const CLOTH = ramp('#22061c', '#3d0c30', '#6a174d', '#97266a', '#c54088');
export const LEAF = ramp('#0d1f1e', '#143230', '#1e4d43', '#2e6e58', '#52987a');
export const TURF = ramp('#0e1a1c', '#152a2a', '#1f403c', '#2f5a4e', '#4a7c66');
const WAX = ramp('#5c4d3a', '#a08c66', '#d8c79c', '#f6ecc8');
export const PLUME = ramp('#07060c', '#100e18', '#1c1928', '#2e2a42', '#4a4566');
export const ROSE = ['#7a0f56', '#c91f8e', '#ff4fc4', '#ffc2ec'].map((c) => emi(c));
export const FLAME = ['#c94f14', '#ff9a2e', '#ffd46a', '#fff6d0'].map((c) => emi(c));
/** Glasfarben, je vom Schatten zum Licht */
export const GLASS: Record<string, Col[]> = {
  m: ['#5c0e4c', '#a81c84', '#ff3dc8', '#ffa8ec'].map((c) => emi(c)),
  c: ['#0b4660', '#1287a8', '#38d8f5', '#c0faff'].map((c) => emi(c)),
  v: ['#34186e', '#6a35c4', '#a868ff', '#e2ccff'].map((c) => emi(c)),
  a: ['#7a3c0c', '#c8761c', '#ffb83c', '#ffeeb0'].map((c) => emi(c)),
  g: ['#0c4c34', '#168a5a', '#3df0a0', '#ccffe6'].map((c) => emi(c)),
};
export const EYE = emi('#6df6ff');

const inArch = (x: number, y: number, cx: number, half: number, ys: number): boolean =>
  y >= ys ? Math.abs(x - cx) <= half : Math.hypot(x - cx + half, y - ys) <= 2 * half && Math.hypot(x - cx - half, y - ys) <= 2 * half;

/** Verwitterung: einzelne Texel des Steins werden dunkler oder tragen Flechten */
function weather(p: Pix, seed: number, n: number, moss = 0): void {
  const rng = mulberry32(seed);
  for (let k = 0; k < n; k++) {
    const x = Math.floor(rng() * p.w),
      y = Math.floor(rng() * p.h);
    if (p.has(x, y) && p.d[(y * p.w + x) * 4 + 3] === 255) p.set(x, y, STONE[1 + Math.floor(rng() * 2)]);
  }
  for (let k = 0; k < moss; k++) {
    const x = Math.floor(rng() * p.w),
      y = p.h - 1 - Math.floor(rng() * rng() * p.h * 0.5);
    if (p.has(x, y)) p.set(x, y, LEAF[1 + Math.floor(rng() * 3)]);
  }
}

// ---------------------------------------------------------------- Fenster

/** Die Rosette über dem Portal: zwölf Blätter aus farbigem Glas um ein Auge */
function rosette(): Pix {
  const N = 92,
    C = N / 2;
  const p = new Pix(N, N);
  const rng = mulberry32(11);
  const tone: number[] = [];
  for (let i = 0; i < 400; i++) tone.push(rng());
  const cols = ['m', 'v', 'c'];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = x + 0.5 - C,
        dy = y + 0.5 - C;
      const r = Math.hypot(dx, dy);
      if (r > 45.5) continue;
      const a = Math.atan2(dy, dx) + Math.PI + Math.PI / 12;
      const s = Math.floor((a / (2 * Math.PI)) * 12) % 12;
      const mid = ((s + 0.5) / 12) * 2 * Math.PI;
      const off = (a - mid) * r;
      const edge = (Math.PI / 12) * r - Math.abs(off);
      let c: Col;
      if (r > 41) c = STONE[r > 44.5 ? 2 : r > 43 ? 6 : r > 42 ? 4 : 1];
      else if (r > 15.5) {
        // Blatt: innen spitz, außen ein Rundbogen mit einem Kreis darin
        const rr = Math.hypot(off, r - 33.5);
        const orb = rr < 4.3;
        if (edge < 1.7 || (r > 33.5 && rr > 7)) c = STONE[edge < 0.8 ? 5 : r > 37 ? 4 : 3];
        else if (rr < 5.5 && !orb) c = STONE[1];
        else {
          const G = GLASS[orb ? 'a' : cols[s % 3]];
          const k = orb ? 2.6 - rr * 0.35 : 3.1 - (r - 15) * 0.085 + (tone[(s * 17 + Math.floor(r / 5) * 5) % 400] - 0.5) * 1.3;
          c = G[clamp(Math.floor(k), 0, 3)];
          if (!orb && Math.floor(r) === 23) c = STONE[1];
        }
      } else if (r > 13.2) c = STONE[r > 14.4 ? 1 : 5];
      else {
        // das Auge in der Mitte: es sieht den Hof
        const lid = Math.abs(dy) < 7.4 * (1 - (dx / 12.5) ** 2);
        if (!lid) c = GLASS.v[Math.abs(dy) > 9 ? 0 : 1];
        else {
          const q = Math.hypot(dx, dy);
          c = q < 1.9 ? OUT : q < 3.2 ? GLASS.a[3] : q < 5.6 ? GLASS.a[2] : q < 6.6 ? GLASS.a[0] : GLASS.v[3];
        }
      }
      p.set(x, y, c);
    }
  }
  return p;
}

/** Lanzettfenster mit Rautenverglasung und einem Medaillon in der Mitte */
function lanzette(seed: number, A: string, B: string): Pix {
  const W = 30,
    H = 74;
  const p = new Pix(W, H);
  const rng = mulberry32(seed);
  const tone: number[] = [];
  for (let i = 0; i < 300; i++) tone.push(rng());
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const X = x + 0.5,
        Y = y + 0.5;
      if (!inArch(X, Y, 15, 14.6, 25)) continue;
      let c: Col;
      if (!inArch(X, Y, 15, 13.2, 25)) c = STONE[5];
      else if (!inArch(X, Y, 15, 11.6, 25)) c = STONE[1];
      else if (Y > H - 3) c = STONE[3];
      else if (x === 14 || x === 15) c = STONE[2];
      else {
        const u = Math.floor((X + Y) / 7),
          v = Math.floor((X - Y + 200) / 7);
        const lead = Math.floor(X + Y) % 7 === 0 || Math.floor(X - Y + 200) % 7 === 0;
        const m = Math.hypot(X - 15, (Y - 38) * 0.9);
        const G = GLASS[m < 9 ? B : A];
        // das Licht dahinter steht tief: unten heller
        const k = 0.9 + (Y / H) * 1.9 + (tone[(u * 13 + v * 7) % 300] - 0.5) * 1.5 + (m < 9 ? 0.5 : 0);
        c = m > 9 && m < 10.6 ? STONE[1] : lead ? G[0] : G[clamp(Math.floor(k), 0, 3)];
      }
      p.set(x, y, c);
    }
  }
  return p;
}

/** Das Fenster im Chor: drei Bahnen, in der mittleren der Heilige ohne Gesicht mit der brennenden Lampe */
function chorfenster(): Pix {
  const W = 128,
    H = 116;
  const p = new Pix(W, H);
  const rng = mulberry32(31);
  const tone: number[] = [];
  for (let i = 0; i < 600; i++) tone.push(rng());
  const bays: [number, number, number, string, string][] = [
    [22, 17, 44, 'c', 'v'],
    [64, 21, 34, 'v', 'm'],
    [106, 17, 44, 'c', 'v'],
  ];
  for (const [cx, half, ys, A, B] of bays) {
    for (let y = 0; y < H; y++) {
      for (let x = Math.floor(cx - half - 1); x <= cx + half; x++) {
        const X = x + 0.5,
          Y = y + 0.5;
        if (!inArch(X, Y, cx, half, ys)) continue;
        let c: Col;
        if (!inArch(X, Y, cx, half - 1.6, ys)) c = STONE[5];
        else if (!inArch(X, Y, cx, half - 3.2, ys)) c = STONE[1];
        else if (Y > H - 3) c = STONE[3];
        else {
          const u = Math.floor(X / 6),
            v = Math.floor((Y + (u & 1 ? 4 : 0)) / 8);
          const lead = Math.floor(X) % 6 === 0 || Math.floor(Y + (u & 1 ? 4 : 0)) % 8 === 0;
          const rim = !inArch(X, Y, cx, half - 7, ys + 2) || Y > H - 10;
          const G = GLASS[rim ? B : A];
          const k = 0.7 + (Y / H) * 1.3 + (tone[(u * 31 + v * 11 + cx) % 600] - 0.5) * 1.4;
          c = lead ? G[0] : G[clamp(Math.floor(k), 0, 3)];
        }
        p.set(x, y, c);
      }
    }
  }
  // der Heilige: Strahlenkranz, Kapuze, langes Gewand
  const glas = (x: number, y: number, G: string, k: number): void => p.set(x, y, GLASS[G][clamp(Math.floor(k), 0, 3)]);
  for (let y = 34; y < 108; y++) {
    for (let x = 48; x < 81; x++) {
      const X = x + 0.5 - 64,
        Y = y + 0.5;
      const halo = Math.hypot(X, Y - 48);
      if (halo < 12.5) glas(x, y, 'a', halo > 11 ? 0 : 1.4 + ((Math.atan2(Y - 48, X) * 10) % 2 > 0.6 ? 1.4 : 0.4));
      const half = Y < 58 ? 0 : 6.5 + (Y - 58) * 0.17;
      if (Y >= 58 && Math.abs(X) < half) {
        const fold = Math.abs(((X + 30) % 5) - 2.5);
        glas(x, y, 'm', Math.abs(X) > half - 1.2 ? 0 : 0.7 + fold * 0.7);
      }
      const hood = Math.hypot(X / 7.2, (Y - 50) / 9.4);
      if (hood < 1) glas(x, y, 'm', hood > 0.84 ? 2.6 : hood > 0.7 ? 1 : 0);
      if (Math.hypot(X / 4.4, (Y - 51) / 6) < 1) p.set(x, y, OUT);
    }
  }
  p.rect(61, 50, 2, 2, GLASS.c[3]);
  p.rect(65, 50, 2, 2, GLASS.c[3]);
  // Hände und Lampe vor der Brust
  p.disc(64, 74, 6.5, 6.5, GLASS.a[0]);
  p.disc(64, 74, 5, 5, GLASS.a[2]);
  p.disc(64, 74, 2.8, 2.8, GLASS.a[3]);
  for (let k = 0; k < 6; k++) {
    p.rect(54 + k, 82 - k, 3, 2, GLASS.a[1]);
    p.rect(71 - k, 82 - k, 3, 2, GLASS.a[1]);
  }
  // in den Seitenbahnen: links die Glocke, rechts der Schlüssel
  for (const [cx, kind] of [
    [22, 0],
    [106, 1],
  ]) {
    p.disc(cx, 66, 10.5, 10.5, GLASS.v[0]);
    p.disc(cx, 66, 9, 9, GLASS.v[1]);
    if (kind === 0) {
      p.tri(cx, 58, cx - 7, 71, cx + 7, 71, GLASS.a[2]);
      p.rect(cx - 7, 70, 14, 2, GLASS.a[3]);
      p.rect(cx - 1, 72, 3, 2, GLASS.a[2]);
      p.disc(cx, 60, 2.6, 2.6, GLASS.a[2]);
    } else {
      p.disc(cx, 61, 4, 4, GLASS.a[2]);
      p.disc(cx, 61, 1.8, 1.8, GLASS.v[0]);
      p.rect(cx - 1, 64, 3, 11, GLASS.a[2]);
      p.rect(cx + 2, 70, 3, 2, GLASS.a[3]);
      p.rect(cx + 2, 73, 4, 2, GLASS.a[3]);
    }
  }
  return p;
}

/** Wimperg: der Ziergiebel über dem Portal, in seiner Mitte ein Vierpass mit neonfarbenem Rand */
function wimperg(): Pix {
  const W = 150,
    H = 38;
  const p = new Pix(W, H);
  for (let y = 0; y < H; y++) {
    const half = 3 + ((y / (H - 1)) * (W - 6)) / 2;
    for (let x = Math.ceil(W / 2 - half); x < W / 2 + half; x++) {
      const e = half - Math.abs(x + 0.5 - W / 2);
      let i = 2 + ((x * 3 + y * 7) % 19 === 0 ? 1 : 0);
      if (e < 3) i = 5;
      else if (e < 6) i = 4;
      else if (e < 8) i = 0;
      if (y > H - 4) i = y === H - 4 ? 5 : y === H - 1 ? 0 : 3;
      p.set(x, y, STONE[i]);
    }
    // Krabben: Blattknospen auf der Schräge
    if (y % 6 === 4 && y < H - 6) {
      for (const s of [-1, 1]) {
        const x = Math.round(W / 2 + s * (half + 0.5));
        p.rect(x - 1, y - 3, 3, 3, STONE[5]);
        p.set(x, y - 4, STONE[6]);
      }
    }
  }
  const cx = W / 2,
    cy = 24;
  for (const [dx, dy] of [
    [-4, 0],
    [4, 0],
    [0, -4],
    [0, 4],
  ]) {
    p.disc(cx + dx, cy + dy, 5.2, 5.2, GLASS.c[1]);
  }
  for (const [dx, dy] of [
    [-4, 0],
    [4, 0],
    [0, -4],
    [0, 4],
  ]) {
    p.disc(cx + dx, cy + dy, 3.6, 3.6, GLASS.c[0]);
  }
  p.disc(cx, cy, 3.4, 3.4, GLASS.c[2]);
  p.disc(cx, cy, 1.6, 1.6, GLASS.c[3]);
  for (const s of [-1, 1]) {
    // liegende Ranken links und rechts davon
    for (let k = 0; k < 4; k++) {
      const x = cx + s * (17 + k * 9),
        y = 28 + k * 0.6;
      if (k < 3) p.disc(x, y, 3.4 - k * 0.5, 2.6 - k * 0.3, STONE[4]);
      p.disc(x, y, 1.6, 1.2, STONE[1]);
    }
  }
  return p;
}

/** Maßwerk im Bogen des Kreuzgangs: zwei Spitzbogen, dazwischen ein Vierpass; der Zapfen in der Mitte hängt frei */
function masswerk(): Pix {
  const W = 64,
    H = 28;
  const p = new Pix(W, H);
  /** offen: unter den Bogen, im Vierpass und in den Zwickeln daneben */
  const open = (x: number, y: number): boolean => {
    const u = Math.abs(x - 32);
    if (inArch(u, y, 16, 13.5, 24)) return true;
    if (Math.min(Math.hypot(u - 2.6, y - 8.5), Math.hypot(u, y - 5.9), Math.hypot(u, y - 11.1)) < 2.5) return true;
    return Math.hypot(u - 30, y - 8) < 1.8;
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const X = x + 0.5,
        Y = y + 0.5;
      if (open(X, Y)) continue;
      // Zapfen: unten spitz
      if (y > 22 && Math.abs(X - 32) < 6 && Math.abs(X - 32) > (H - y) * 0.6) continue;
      const lit = open(X, Y + 1.5) || y === 0;
      const dark = open(X, Y - 1.5) || open(X + 1.5, Y);
      p.set(x, y, STONE[y < 2 ? 5 - y : dark ? 1 : lit ? 5 : 3]);
    }
  }
  weather(p, 23, 26, 6);
  return p;
}

// ---------------------------------------------------------------- Türme und Giebel

/** Turmhelm: achteckig, mit Schiefer gedeckt, zwei erleuchtete Gauben, obenauf ein Kreuz */
function turmhelm(): Pix {
  const W = 122,
    H = 172;
  const p = new Pix(W, H);
  const rng = mulberry32(51);
  const cx = W / 2,
    top = 26;
  for (let y = top; y < H; y++) {
    const t = (y - top) / (H - top);
    // unten schwingt das Dach leicht aus
    const half = 2 + t * 47 + Math.max(0, t - 0.86) * 90 * (t - 0.86) * 6;
    for (let x = Math.ceil(cx - half); x < cx + half; x++) {
      const s = (x + 0.5 - cx) / half;
      // drei sichtbare Dachflächen, die mittlere am hellsten
      let i = s < -0.42 ? 3 : s < 0.42 ? 4 : 2;
      const row = Math.floor(y / 5),
        k = (x + (row & 1 ? 4 : 0)) % 8;
      if (y % 5 === 4) i -= 2;
      else if (k === 7) i--;
      else if (rng() < 0.12) i += rng() < 0.4 ? 1 : -1;
      if (Math.abs(Math.abs(s) - 0.42) * half < 1.3) i = 5;
      if (Math.abs(s) * half > half - 1.4) i = s < 0 ? 4 : 1;
      p.set(x, y, SLATE[clamp(i, 0, 5)]);
    }
  }
  for (let x = 0; x < W; x++) if (p.has(x, H - 4)) for (let y = H - 5; y < H; y++) p.set(x, y, STONE[y === H - 5 ? 5 : y === H - 1 ? 0 : 3]);
  // Gauben
  for (const [gx, gy, r] of [
    [cx, 118, 9],
    [cx, 74, 6],
  ]) {
    p.tri(gx, gy - r * 2.1, gx - r * 1.35, gy - r * 0.4, gx + r * 1.35, gy - r * 0.4, SLATE[5]);
    p.tri(gx, gy - r * 1.6, gx - r * 1.1, gy - r * 0.4, gx + r * 1.1, gy - r * 0.4, SLATE[1]);
    p.rect(Math.round(gx - r), Math.round(gy - r * 0.4), Math.round(r * 2), Math.round(r * 1.8), STONE[4]);
    for (let y = Math.round(gy - r * 0.7); y < gy + r * 1.2; y++) for (let x = Math.round(gx - r); x < gx + r; x++) if (inArch(x + 0.5, y + 0.5, gx, r * 0.6, gy + r * 0.1)) p.set(x, y, GLASS.v[y > gy + r * 0.5 ? 3 : 2]);
  }
  // Kugel und Kreuz
  p.ball(cx, 26, 4, 4, GOLD);
  p.rect(cx - 1.5, 2, 3, 21, GOLD[3]);
  p.rect(cx - 7, 8, 14, 3, GOLD[3]);
  p.rect(cx - 1.5, 2, 1, 21, GOLD[4]);
  p.rect(cx - 7, 8, 14, 1, GOLD[4]);
  p.outline(OUT);
  return p;
}

/** Fiale: das Spitztürmchen auf Giebelstufen und Pfeilern */
function fiale(): Pix {
  const p = new Pix(20, 58);
  for (let y = 7; y < 38; y++) {
    const half = 0.8 + ((y - 7) / 31) * 6.2;
    for (let x = Math.ceil(10 - half); x < 10 + half; x++) p.set(x, y, STONE[x < 9 ? 5 : x < 11 ? 4 : 2]);
    if (y % 7 === 5 && y > 10) {
      p.rect(Math.round(10 - half) - 2, y - 2, 2, 2, STONE[5]);
      p.rect(Math.round(10 + half), y - 2, 2, 2, STONE[3]);
    }
  }
  p.disc(10, 5, 2.6, 2.4, STONE[5]);
  p.rect(9, 1, 2, 3, STONE[6]);
  p.rect(2, 38, 16, 3, STONE[5]);
  p.rect(2, 40, 16, 1, STONE[1]);
  p.rect(4, 41, 12, 14, STONE[3]);
  p.rect(4, 41, 2, 14, STONE[5]);
  p.rect(14, 41, 2, 14, STONE[1]);
  p.rect(8, 43, 4, 10, STONE[0]);
  p.rect(9, 45, 2, 7, GLASS.m[2]);
  p.rect(2, 55, 16, 3, STONE[4]);
  p.outline(OUT);
  return p;
}

/** Das Kreuz auf dem Giebel, mit einem Ring aus kaltem Licht */
function giebelkreuz(): Pix {
  const p = new Pix(36, 52);
  for (let y = 0; y < 36; y++) {
    for (let x = 0; x < 36; x++) {
      const d = Math.hypot(x + 0.5 - 18, y + 0.5 - 17);
      if (d > 9.4 && d < 13) p.set(x, y, d > 10.3 && d < 12.1 ? GLASS.c[2] : STONE[1]);
    }
  }
  p.rect(15, 1, 6, 44, STONE[4]);
  p.rect(2, 14, 32, 6, STONE[4]);
  p.rect(15, 1, 2, 44, STONE[6]);
  p.rect(2, 14, 32, 2, STONE[6]);
  p.rect(20, 1, 1, 13, STONE[2]);
  p.rect(20, 20, 1, 25, STONE[2]);
  p.rect(2, 19, 13, 1, STONE[2]);
  p.rect(21, 19, 13, 1, STONE[2]);
  p.rect(16, 15, 4, 4, GLASS.c[3]);
  p.rect(10, 45, 16, 3, STONE[5]);
  p.rect(7, 48, 22, 4, STONE[3]);
  p.outline(OUT);
  return p;
}

/** Schallöffnung des Glockenturms: im violetten Dunst dahinter hängt die Glocke */
function glocke(): Pix {
  const W = 66,
    H = 76;
  const p = new Pix(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const X = x + 0.5,
        Y = y + 0.5;
      if (!inArch(X, Y, 33, 32.4, 50)) continue;
      if (!inArch(X, Y, 33, 29.5, 50)) p.set(x, y, STONE[6]);
      else if (!inArch(X, Y, 33, 26.5, 50)) p.set(x, y, STONE[2]);
      else {
        const k = 1.7 - Math.hypot(X - 33, (Y - 52) * 0.8) * 0.045 + (((x + y) & 1) ? 0.25 : -0.25);
        p.set(x, y, k > 1 ? GLASS.v[1] : k > 0.3 ? GLASS.v[0] : hex('#120a22'));
      }
    }
  }
  // Joch, Glocke, Klöppel
  p.rect(9, 26, 48, 5, WOOD[2]);
  p.rect(9, 26, 48, 1, WOOD[4]);
  const B = ramp('#120c10', '#2b1c16', '#4c3320', '#7a5630', '#b0844a');
  for (let y = 31; y < 62; y++) {
    const t = (y - 31) / 31;
    const half = 8 + t * 7 + Math.max(0, t - 0.75) * 22;
    for (let x = Math.ceil(33 - half); x < 33 + half; x++) {
      const s = (x + 0.5 - 33) / half;
      p.set(x, y, B[clamp(Math.floor(3.2 - s * 1.6 - Math.abs(s) * 1.2), 0, 4)]);
    }
  }
  p.rect(22, 52, 22, 1, B[4]);
  p.rect(21, 54, 24, 1, B[0]);
  p.rect(31, 62, 4, 5, B[2]);
  for (let x = 1; x < W - 1; x++) {
    p.set(x, H - 3, STONE[6]);
    p.set(x, H - 2, STONE[4]);
    p.set(x, H - 1, STONE[1]);
  }
  return p;
}

// ---------------------------------------------------------------- Standbilder

/** Trauernder Engel, die Hände vor dem Gesicht; ein Flügel ist abgebrochen */
function engel(): Pix {
  const p = new Pix(66, 74);
  const S = STONE.slice(1);
  // Flügel: vom hoch aufragenden Bug hängen drei Reihen Federn herab
  const wing = (s: number, broken: boolean): void => {
    for (let row = 0; row < 3; row++) {
      const n = 8 - row;
      for (let k = 0; k < n; k++) {
        const t = k / (n - 1);
        const x0 = 33 + s * (7 + t * (18 - row * 3)),
          y0 = 17 - Math.sin(t * 2.2) * 10 + row * 3;
        let len = (26 + t * 17) * (1 - row * 0.3);
        // am linken Flügel fehlen die langen Schwungfedern: abgebrochen, der Stein liegt längst im Gras
        if (broken) len = Math.min(len, 13 - row * 2 + (k % 3) * 2.4 - t * 3);
        const x1 = x0 + s * (1.5 + t * 6),
          y1 = y0 + len;
        p.capsule(x0, y0, x1, y1, 2.6, broken ? 2 : 1.5, S, 0.2);
        p.line(x0 + s * 2, y0 + 3, x1 + s * 1.6, y1 - 2, STONE[1]);
      }
    }
    for (let k = 0; k <= 12; k++) {
      const t = k / 12;
      p.ball(33 + s * (5 + t * 21), 19 - Math.sin(t * 2.2) * 11 + (1 - t) * 4, 3, 2.8, S);
    }
  };
  wing(-1, false);
  wing(1, true);
  // Gewand
  for (let y = 28; y < 72; y++) {
    const half = 6.4 + (y - 28) * 0.17 + Math.max(0, y - 60) * 0.35;
    for (let x = Math.ceil(33 - half); x < 33 + half; x++) {
      const s = (x + 0.5 - 33) / half;
      const fold = Math.sin(x * 1.25 + y * 0.05) * 0.9;
      p.set(x, y, STONE[clamp(Math.round(4 - s * 1.5 + fold - (y > 66 ? 1 : 0)), 1, 6)]);
    }
  }
  p.ball(33, 19, 6.2, 7, S, 0.3);
  // Haar und Arme: die Hände bedecken die Augen
  p.disc(33, 14.5, 6.4, 3.8, STONE[3]);
  for (const s of [-1, 1]) {
    p.capsule(33 + s * 7.5, 31, 33 + s * 10, 39, 3, 2.6, S);
    p.capsule(33 + s * 10, 39, 33 + s * 3, 22, 2.5, 2, S);
    p.ball(33 + s * 2.4, 19.5, 2.4, 2.8, S);
  }
  // zwischen den Fingern rinnt es leuchtend herab
  for (const [x, y, n] of [
    [30, 21, 9],
    [35, 21, 14],
  ]) {
    for (let k = 0; k < n; k++) if (k % 4 !== 3) p.set(x, y + k, GLASS.c[k > n - 3 ? 1 : 2]);
  }
  weather(p, 61, 90, 26);
  p.outline(OUT);
  return p;
}

/** Steinerner Mönch: die Kapuze ist leer, bis auf zwei Lichter – er hält eine Laterne, in der es noch brennt */
function moench(frame: number): Pix {
  const p = new Pix(34, 66);
  const S = STONE.slice(1);
  for (let y = 18; y < 64; y++) {
    const half = 7.5 + (y - 18) * 0.12 + Math.max(0, y - 56) * 0.3;
    for (let x = Math.ceil(16 - half); x < 16 + half; x++) {
      const s = (x + 0.5 - 16) / half;
      const fold = y > 30 ? Math.sin(x * 1.1 + 0.6) * 0.8 : 0;
      p.set(x, y, STONE[clamp(Math.round(4 - s * 1.7 + fold), 1, 6)]);
    }
  }
  p.ball(16, 21, 9.6, 6, S, 0.3);
  // Kapuze
  p.ball(16, 12.5, 7.4, 9.4, S, 0.3);
  p.tri(16, 1, 11, 9, 20, 8, STONE[5]);
  p.disc(16.5, 14, 4.4, 5.8, hex('#07050c'));
  p.rect(14, 13, 2, 1, EYE);
  p.rect(18, 13, 2, 1, EYE);
  // Arm und Laterne
  p.capsule(23, 23, 26, 32, 3.4, 3, S);
  p.capsule(26, 32, 21, 34, 2.8, 2.2, S);
  p.rect(9, 27, 14, 2, STONE[2]);
  p.rect(10, 29, 2, 14, STONE[5]);
  p.rect(20, 34, 6, 2, IRON[4]);
  p.rect(19, 36, 8, 10, IRON[2]);
  p.rect(20, 37, 6, 8, FLAME[frame ? 1 : 0]);
  p.rect(21, 39, 4, 5, FLAME[2]);
  p.rect(22 + frame, 40, 2, 3, FLAME[3]);
  p.rect(19, 46, 8, 1, IRON[4]);
  weather(p, 62, 50, 22);
  p.outline(OUT);
  return p;
}

/** Wasserspeier, wie sie auf den großen Pfeilern hocken: Hörner, Schwingen, Klauen über der Kante */
function speier(): Pix {
  const p = new Pix(58, 48);
  const S = STONE.slice(1);
  for (const s of [-1, 1]) {
    // aufgespannte Schwingen
    p.tri(29 + s * 6, 20, 29 + s * 27, 2, 29 + s * 19, 26, STONE[3]);
    p.tri(29 + s * 6, 20, 29 + s * 19, 26, 29 + s * 10, 34, STONE[2]);
    p.line(29 + s * 6, 20, 29 + s * 27, 2, STONE[6]);
    p.line(29 + s * 7, 22, 29 + s * 19, 26, STONE[5]);
    p.line(29 + s * 27, 2, 29 + s * 19, 26, STONE[1]);
    p.line(29 + s * 26, 4, 29 + s * 24, 13, STONE[5]);
    // Schenkel, Arme, Klauen
    p.ball(29 + s * 9, 36, 6.4, 7.6, S, 0.3);
    p.capsule(29 + s * 5, 27, 29 + s * 4, 42, 2.8, 2.2, S);
    for (let k = 0; k < 3; k++) p.rect(29 + s * (4 + k * 3) - 1, 43, 2, 4, STONE[k === 1 ? 6 : 5]);
  }
  p.ball(29, 29, 7.4, 10, S, 0.4);
  p.ball(29, 16, 7, 6.6, S, 0.3);
  for (const s of [-1, 1]) {
    p.line(29 + s * 4, 11, 29 + s * 9, 3, STONE[6]);
    p.line(29 + s * 5, 11, 29 + s * 10, 4, STONE[4]);
    p.tri(29 + s * 6, 14, 29 + s * 13, 11, 29 + s * 7, 18, STONE[4]);
    p.rect(29 + s * 3 - 1, 14, 2, 2, ROSE[2]);
  }
  // offenes Maul
  p.disc(29, 20.5, 3.8, 2.6, hex('#07050c'));
  for (const x of [26, 28, 30, 32]) p.set(x, 19, STONE[6]);
  p.set(27, 22, STONE[6]);
  p.set(31, 22, STONE[6]);
  weather(p, 63, 50, 10);
  p.outline(OUT);
  return p;
}

/** Speikopf an der Stützmauer: ein Löwenmaul, aus dem es tropft */
function maul(): Pix {
  const p = new Pix(24, 24);
  const S = STONE.slice(1);
  p.disc(12, 12, 11, 11, STONE[2]);
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * 6.283;
    p.capsule(12, 12, 12 + Math.cos(a) * 9.5, 12 + Math.sin(a) * 9.5, 2.4, 1.6, S);
  }
  p.ball(12, 11.5, 7, 7, S, 0.3);
  p.rect(8, 9, 2, 2, OUT);
  p.rect(14, 9, 2, 2, OUT);
  p.rect(11, 10, 2, 4, STONE[6]);
  p.disc(12, 17, 3.6, 3, hex('#07050c'));
  p.rect(11, 18, 2, 5, GLASS.c[1]);
  p.set(11, 18, GLASS.c[2]);
  p.outline(OUT);
  return p;
}

/** Der Brunnen: drei Schalen übereinander, aus der obersten quillt leuchtendes Wasser */
function brunnen(frame: number): Pix {
  const W = 72,
    H = 78;
  const p = new Pix(W, H);
  const cx = 36;
  const S = STONE.slice(1);
  const bowl = (y: number, half: number, h: number): void => {
    for (let j = 0; j < h; j++) {
      const w = half * Math.sqrt(1 - (j / h) ** 2 * 0.92);
      for (let x = Math.ceil(cx - w); x < cx + w; x++) {
        const s = (x + 0.5 - cx) / w;
        p.set(x, y + j, STONE[clamp(Math.round(4.6 - s * 1.6 - j * 0.28 - (x % 6 === 0 ? 1 : 0)), 1, 6)]);
      }
    }
    p.rect(cx - half, y - 1, half * 2, 2, STONE[6]);
    p.rect(cx - half + 2, y - 1, half * 2 - 4, 1, GLASS.c[2]);
  };
  p.rect(cx - 6, 56, 12, 22, STONE[3]);
  p.rect(cx - 6, 56, 3, 22, STONE[5]);
  p.rect(cx + 3, 56, 3, 22, STONE[1]);
  p.rect(cx - 12, 74, 24, 4, STONE[4]);
  p.rect(cx - 4, 34, 8, 16, STONE[3]);
  p.rect(cx - 4, 34, 2, 16, STONE[5]);
  bowl(48, 30, 11);
  bowl(28, 17, 8);
  // obenauf eine Knospe
  p.ball(cx, 16, 5, 6, S, 0.3);
  p.rect(cx - 3, 21, 6, 7, STONE[3]);
  p.rect(cx - 1, 7, 2, 4, STONE[6]);
  // Wasser: ein Bogen aus der Knospe, Schleier von Schale zu Schale
  const drop = (x: number, y0: number, y1: number, ph: number): void => {
    for (let y = y0; y < y1; y++) if ((y + ph + frame * 3) % 9 < 6) p.set(x, y, GLASS.c[(y + ph + frame * 3) % 9 < 2 ? 3 : 2]);
  };
  for (const s of [-1, 1]) {
    for (let k = 0; k < 13; k++) {
      const x = cx + s * (1 + k * 1.05),
        y = 9 - Math.sin((k / 12) * 2.4) * 7 + k * k * 0.1;
      p.set(x, y, GLASS.c[(k + frame) % 3 === 0 ? 3 : 2]);
      p.set(x, y + 1, GLASS.c[1]);
    }
    drop(cx + s * 14 - (s < 0 ? 1 : 0), 18, 28, 2);
    drop(cx + s * 17 - (s < 0 ? 1 : 0), 29, 47, 0);
    drop(cx + s * 13, 34, 47, 4);
    drop(cx + s * 29, 50, 78, 1);
    drop(cx + s * 25, 56, 78, 5);
    drop(cx + s * 19, 59, 78, 3);
  }
  weather(p, 64, 40, 12);
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Gewächs

/** Alter Baum: gewundener Stamm, weite Krone. bloom: 0 = kahl, 1 = er trägt leuchtende Blüten */
function baum(seed: number, bloom: number): Pix {
  const W = 118,
    H = 124;
  const p = new Pix(W, H);
  const rng = mulberry32(seed);
  const tips: [number, number][] = [];
  const limb = (x: number, y: number, a: number, len: number, r: number, depth: number): void => {
    // jeder Ast biegt sich in zwei Stücken
    const b = a + (rng() - 0.5) * 0.5;
    const mx = x + Math.cos(a) * len * 0.55,
      my = y + Math.sin(a) * len * 0.55;
    const ex = mx + Math.cos(b) * len * 0.5,
      ey = my + Math.sin(b) * len * 0.5;
    p.capsule(x, y, mx, my, r, r * 0.84, BARK.slice(1), 0.4);
    p.capsule(mx, my, ex, ey, r * 0.84, Math.max(0.6, r * 0.64), BARK.slice(1), 0.4);
    if (depth <= 1) tips.push([ex, ey]);
    if (depth <= 0 || r < 0.7) return;
    const n = depth > 3 ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const turn = (k - (n - 1) / 2) * (0.95 + rng() * 0.3) + (rng() - 0.5) * 0.3;
      // die Krone breitet sich aus, statt in den Himmel zu schießen
      let q = b + turn;
      const down = Math.sin(q);
      if (down > -0.12) q = Math.atan2(-0.12 - Math.abs(down) * 0.3, Math.cos(q));
      limb(ex, ey, q, len * (0.66 + rng() * 0.16), r * 0.62, depth - 1);
    }
  };
  for (const s of [-1, 1]) {
    p.capsule(59, 119, 59 + s * 16, 122, 4.4, 1.2, BARK.slice(1), 0.4);
    p.capsule(59, 117, 59 + s * 8, 122, 4.4, 1.6, BARK.slice(1), 0.4);
  }
  limb(59, 121, -Math.PI / 2 + (rng() - 0.5) * 0.24, 38, 6.4, 5);
  // Astloch und Risse
  p.disc(58, 96, 2.4, 3.6, BARK[0]);
  for (let k = 0; k < 26; k++) {
    const x = 53 + Math.floor(rng() * 12),
      y = 84 + Math.floor(rng() * 34);
    if (p.has(x, y)) p.rect(x, y, 1, 2, BARK[rng() < 0.3 ? 4 : 1]);
  }
  p.outline(OUT);
  if (bloom) {
    for (const [tx, ty] of tips) {
      for (let k = 0; k < 7; k++) {
        const x = Math.round(tx + (rng() - 0.5) * 13),
          y = Math.round(ty + (rng() - 0.45) * 10);
        const c = rng();
        p.rect(x, y, 2, 2, ROSE[c < 0.35 ? 0 : c < 0.75 ? 1 : 2]);
        if (c > 0.6) p.set(x, y, ROSE[3]);
      }
    }
  }
  return p;
}

/** Rosenstrauch: schwarzes Laub, Dornen, Blüten, die im Dunkeln glimmen */
function rosen(seed: number, G: Col[]): Pix {
  const p = new Pix(40, 30);
  const rng = mulberry32(seed);
  for (let k = 0; k < 9; k++) {
    const x = 6 + rng() * 28;
    p.line(20 + (x - 20) * 0.4, 29, x, 8 + rng() * 10, LEAF[0]);
  }
  for (let k = 0; k < 150; k++) {
    const a = rng() * 6.283,
      r = Math.sqrt(rng());
    const x = 20 + Math.cos(a) * r * 17,
      y = 17 + Math.sin(a) * r * 10;
    p.rect(x, y, 2, 1, LEAF[clamp(Math.floor(3.4 - (y - 7) / 6 + (rng() - 0.5) * 2), 0, 4)]);
  }
  for (const [x, y, r] of [
    [9, 14, 2.6],
    [20, 9, 3],
    [31, 13, 2.8],
    [15, 20, 2.4],
    [26, 21, 2.4],
  ]) {
    p.disc(x, y, r, r, G[0]);
    p.disc(x - 0.3, y - 0.4, r * 0.75, r * 0.75, G[1]);
    p.disc(x - 0.5, y - 0.6, r * 0.45, r * 0.45, G[2]);
    p.set(x - 1, y - 1, G[3]);
  }
  p.outline(OUT);
  return p;
}

/** Grasbüschel */
function gras(seed: number): Pix {
  const p = new Pix(24, 16);
  const rng = mulberry32(seed);
  for (let k = 0; k < 15; k++) {
    const x = 5 + rng() * 14,
      h = 6 + rng() * 9,
      bend = (x - 12) * 0.35 + (rng() - 0.5) * 3;
    for (let i = 0; i < h; i++) p.set(x + bend * (i / h) ** 2, 15 - i, TURF[clamp(1 + Math.floor((i / h) * 3.6), 1, 4)]);
  }
  return p;
}

/** Efeu, der über eine Kante hängt */
function efeu(seed: number, w: number, h: number): Pix {
  const p = new Pix(w, h);
  const rng = mulberry32(seed);
  for (let x = 0; x < w; x++) for (let y = 0; y < 3 + rng() * 3; y++) p.set(x, y, LEAF[1 + Math.floor(rng() * 3)]);
  for (let k = 0; k < w / 3; k++) {
    let x = rng() * w;
    const len = h * (0.3 + rng() * 0.7);
    for (let i = 0; i < len; i++) {
      x += (rng() - 0.5) * 0.9;
      p.set(x, i, LEAF[1]);
      if (i % 3 === 0) {
        const s = rng() < 0.5 ? -1 : 1;
        p.set(x + s, i, LEAF[3]);
        p.set(x + s, i + 1, LEAF[2]);
        p.set(x + s * 2, i, LEAF[rng() < 0.3 ? 4 : 2]);
      }
    }
  }
  return p;
}

/** Blütenblätter, die der Wind auf den Boden gestreut hat (liegt flach) */
function blaetter(seed: number): Pix {
  const p = new Pix(48, 48);
  const rng = mulberry32(seed);
  for (let k = 0; k < 46; k++) {
    const a = rng() * 6.283,
      r = Math.sqrt(rng()) * 23;
    const x = 24 + Math.cos(a) * r,
      y = 24 + Math.sin(a) * r;
    p.set(x, y, ROSE[rng() < 0.5 ? 0 : rng() < 0.7 ? 1 : 2]);
    if (rng() < 0.5) p.set(x + 1, y, ROSE[0]);
  }
  return p;
}

// ---------------------------------------------------------------- Gräber

/** 0 = Radkreuz, 1 = Stein mit Totenkopf, 2 = zerbrochene Platte, 3 = schiefes Eisenkreuz, 4 = hohe Stele mit Ewigem Licht */
function grabmal(kind: number): Pix {
  const rng = mulberry32(700 + kind);
  const W = [28, 24, 26, 24, 22][kind],
    H = [42, 32, 20, 38, 50][kind];
  const p = new Pix(W, H);
  const cx = W / 2;
  const face = (x: number, y: number, left: boolean, right: boolean): void => p.set(x, y, STONE[clamp((left ? 6 : right ? 2 : 4) - (rng() < 0.14 ? 1 : 0), 1, 6)]);
  if (kind === 0) {
    for (let y = 0; y < 28; y++) {
      for (let x = 0; x < W; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - 13);
        if (d > 7 && d < 10.4) p.set(x, y, STONE[d > 9.6 ? 5 : d < 7.8 ? 1 : 3]);
      }
    }
    for (let y = 0; y < H - 4; y++) for (let x = cx - 3; x < cx + 3; x++) face(x, y, x === cx - 3, x === cx + 2);
    for (let y = 10; y < 16; y++) for (let x = 1; x < W - 1; x++) face(x, y, y === 10, y === 15);
    p.rect(cx - 1, 12, 2, 2, GLASS.g[2]);
    p.rect(5, H - 5, W - 10, 5, STONE[3]);
    p.rect(5, H - 5, W - 10, 1, STONE[6]);
  } else if (kind === 1) {
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) if (y > 11 ? Math.abs(x + 0.5 - cx) < 11 : Math.hypot(x + 0.5 - cx, y + 0.5 - 12) < 11.2) face(x, y, x < 3 || y < 3, x > W - 4);
    }
    p.ball(cx, 11, 4.4, 4.2, STONE.slice(2), 0.3);
    p.rect(cx - 2, 14, 4, 3, STONE[5]);
    p.rect(cx - 3, 11, 2, 2, OUT);
    p.rect(cx + 1, 11, 2, 2, OUT);
    for (const s of [-1, 1]) p.line(cx - s * 7, 18, cx + s * 6, 22, STONE[6]);
    for (const y of [25, 28]) for (let x = 6; x < W - 6; x++) if (rng() < 0.75) p.set(x, y, STONE[1]);
  } else if (kind === 2) {
    for (let y = 0; y < H; y++) for (let x = 1; x < W - 1; x++) if (y > 5 + Math.sin(x * 0.7) * 2.4 - (x > 15 ? 4 : 0)) face(x, y, x === 1, x === W - 2);
    p.line(8, 6, 13, 19, OUT);
    p.line(9, 6, 14, 19, STONE[6]);
    for (const y of [11, 14]) for (let x = 15; x < W - 3; x++) if (rng() < 0.7) p.set(x, y, STONE[1]);
  } else if (kind === 3) {
    // geschmiedet, vom Rost gebeugt
    const lean = (y: number): number => (H - y) * 0.13;
    for (let y = 2; y < H; y++) {
      p.set(9 + lean(y), y, IRON[5]);
      p.set(10 + lean(y), y, IRON[4]);
      p.set(11 + lean(y), y, IRON[2]);
    }
    for (let x = 0; x < 17; x++) {
      const y = 12 + x * 0.13;
      p.set(4 + x, y, IRON[5]);
      p.set(4 + x, y + 1, IRON[3]);
      p.set(4 + x, y + 2, IRON[2]);
    }
    for (const [x, y] of [
      [4, 12],
      [21, 15],
      [15, 2],
    ]) {
      p.disc(x, y, 2.4, 2.4, IRON[4]);
      p.set(x - 1, y - 1, IRON[5]);
    }
    p.rect(5, H - 4, 14, 4, STONE[2]);
    p.rect(5, H - 4, 14, 1, STONE[5]);
  } else {
    p.tri(cx, 0, 2, 12, W - 2, 12, STONE[5]);
    p.tri(cx, 3, 5, 12, W - 5, 12, STONE[3]);
    for (let y = 12; y < H - 5; y++) for (let x = 4; x < W - 4; x++) face(x, y, x === 4, x === W - 5);
    p.rect(7, 15, 8, 11, OUT);
    p.rect(8, 17, 6, 9, ROSE[0]);
    p.rect(9, 19, 4, 6, ROSE[1]);
    p.rect(10, 20, 2, 4, ROSE[3]);
    for (const y of [30, 33, 36]) for (let x = 7; x < W - 7; x++) if (rng() < 0.8) p.set(x, y, STONE[1]);
    p.rect(1, H - 5, W - 2, 5, STONE[3]);
    p.rect(1, H - 5, W - 2, 1, STONE[6]);
  }
  for (let k = 0; k < 24; k++) {
    const x = Math.floor(rng() * W),
      y = H - 1 - Math.floor(rng() * rng() * 14);
    if (p.has(x, y)) p.set(x, y, LEAF[1 + Math.floor(rng() * 3)]);
  }
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Licht

/** Kerzenflamme; f = Bild der Animation */
function flamme(p: Pix, x: number, y: number, f: number): void {
  const s = [0, 1, -1][f % 3];
  p.rect(x, y - 1, 2, 2, FLAME[2]);
  p.rect(x, y - 3, 2, 2, FLAME[1]);
  p.set(x + (s > 0 ? 1 : 0), y - 4, FLAME[1]);
  p.set(x + (s < 0 ? 0 : 1), y - 5 + (f & 1), FLAME[0]);
  p.set(x, y, FLAME[3]);
  p.set(x + 1, y, FLAME[3]);
}
function kerze(p: Pix, x: number, y: number, h: number, f: number): void {
  p.rect(x, y - h, 1, h, WAX[3]);
  p.rect(x + 1, y - h, 1, h, WAX[2]);
  p.rect(x + 2, y - h, 1, h, WAX[1]);
  p.set(x - 1, y - h + 2, WAX[2]);
  p.set(x - 1, y - h + 3, WAX[1]);
  flamme(p, x + 0.5, y - h - 1, f);
}

/** Opferkerzen: heruntergebrannt, zusammengeschmolzen */
function kerzen(f: number): Pix {
  const p = new Pix(38, 24);
  for (const [x, h, k] of [
    [4, 5, 0],
    [9, 9, 1],
    [15, 14, 2],
    [21, 7, 1],
    [26, 11, 0],
    [31, 4, 2],
  ]) {
    kerze(p, x, 22, h, f + k);
  }
  p.rect(2, 22, 34, 2, WAX[1]);
  p.rect(4, 22, 12, 1, WAX[2]);
  p.rect(22, 22, 9, 1, WAX[2]);
  p.outline(OUT);
  return p;
}

/** Standleuchter mit fünf Kerzen */
function leuchter(f: number): Pix {
  const p = new Pix(38, 62);
  p.rect(18, 20, 3, 36, GOLD[2]);
  p.rect(18, 20, 1, 36, GOLD[4]);
  for (const y of [28, 40]) p.ball(19.5, y, 3.2, 2.6, GOLD);
  p.line(19, 56, 10, 61, GOLD[2]);
  p.line(20, 56, 29, 61, GOLD[1]);
  p.line(19, 57, 11, 61, GOLD[3]);
  p.rect(17, 56, 5, 3, GOLD[3]);
  for (const s of [-1, 1]) {
    // geschwungene Arme
    for (let k = 0; k <= 15; k++) {
      const y = 25 + Math.sin((k / 15) * Math.PI) * 5 - k * 0.45;
      p.rect(19 + s * k, y, 2, 2, GOLD[k % 5 === 0 ? 4 : 2]);
    }
  }
  [4, 11, 19, 26, 33].forEach((x, k) => {
    const y = k === 2 ? 18 : k % 4 === 0 ? 17 : 20;
    p.rect(x - 2, y, 6, 2, GOLD[3]);
    kerze(p, x - 0.5, y, k === 2 ? 8 : 6, f + k);
  });
  p.outline(OUT);
  return p;
}

/** Kronleuchter: ein eiserner Reif an drei Ketten (hängt: Oberkante = Decke) */
function luester(f: number): Pix {
  const W = 84,
    H = 78;
  const p = new Pix(W, H);
  const cx = W / 2;
  for (let y = 0; y < 22; y += 1) if (y % 4 !== 3) p.rect(cx - 1, y, 2, 1, IRON[y % 4 === 0 ? 5 : 3]);
  p.ball(cx, 23, 3.4, 3, GOLD);
  for (const x of [8, 25, 59, 76]) {
    for (let k = 0; k <= 30; k++) {
      const t = k / 30;
      if (k % 3 !== 2) p.set(cx + (x - cx) * t, 25 + 32 * t, IRON[k % 3 === 0 ? 5 : 3]);
    }
  }
  // der Reif, von schräg unten gesehen
  for (let a = 0; a < 360; a += 1) {
    const r = (a * Math.PI) / 180;
    const x = cx + Math.cos(r) * 37,
      y = 60 + Math.sin(r) * 7;
    const near = Math.sin(r) > 0;
    p.rect(x, y, 2, near ? 4 : 2, IRON[near ? 3 : 2]);
    p.set(x, y, near ? GOLD[3] : IRON[4]);
  }
  [
    [5, 59, 0],
    [20, 65, 1],
    [41, 67, 2],
    [62, 65, 0],
    [77, 59, 1],
    [30, 54, 2],
    [53, 54, 1],
  ].forEach(([x, y, k]) => {
    p.rect(x - 2, y - 1, 6, 2, GOLD[2]);
    kerze(p, x - 0.5, y - 1, 6, f + k);
  });
  p.ball(cx, 72, 3, 3.4, GOLD);
  p.outline(OUT);
  return p;
}

/** Lesepult mit einem Buch, dessen Seiten leuchten */
function pult(): Pix {
  const p = new Pix(38, 48);
  p.rect(16, 20, 6, 24, WOOD[3]);
  p.rect(16, 20, 2, 24, WOOD[4]);
  p.rect(21, 20, 1, 24, WOOD[1]);
  p.rect(9, 43, 20, 4, WOOD[2]);
  p.rect(9, 43, 20, 1, WOOD[5]);
  p.tri(3, 22, 35, 22, 19, 32, WOOD[2]);
  p.rect(2, 18, 34, 5, WOOD[3]);
  p.rect(2, 18, 34, 1, WOOD[5]);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 14; k++) {
      const y = 10 - Math.sin((k / 13) * Math.PI) * 2.4 + k * 0.12;
      for (let j = 0; j < 8; j++) p.set(19 + s * k - (s < 0 ? 1 : 0), y + j, j === 7 ? WAX[1] : j > 1 && j < 6 && k > 2 && k < 12 && (j & 1) === 0 && (k * 5 + j) % 4 !== 0 ? GLASS.v[2] : WAX[3]);
    }
  }
  p.rect(18, 9, 2, 9, WAX[1]);
  p.outline(OUT);
  return p;
}

/** Banner des Ordens: das Auge über der Gruft, unten zerschlissen; vier Bilder im Wind */
function banner(f: number): Pix {
  const W = 34,
    H = 76;
  const p = new Pix(W, H);
  p.rect(1, 1, W - 2, 3, GOLD[2]);
  p.rect(1, 1, W - 2, 1, GOLD[4]);
  p.disc(2, 2.5, 2, 2, GOLD[3]);
  p.disc(W - 2, 2.5, 2, 2, GOLD[3]);
  const rng = mulberry32(81);
  const fray = Array.from({ length: W }, () => Math.floor(rng() * 5));
  for (let y = 4; y < H; y++) {
    const t = (y - 4) / (H - 4);
    const off = Math.round(Math.sin(t * 5 - f * 1.571) * 2.2 * t);
    for (let x = 4; x < W - 4; x++) {
      const m = Math.abs(x + 0.5 - W / 2);
      // Schwalbenschwanz
      if (y > H - 14 + m * 1.05 - fray[x] * 0.6) continue;
      const fold = Math.sin(x * 0.55 + t * 3 - f * 1.571) * 0.8;
      let c: Col = CLOTH[clamp(Math.round(2 + fold), 0, 4)];
      if (x < 6 || x > W - 7) c = GOLD[x === 4 || x === W - 5 ? 1 : 3];
      p.set(x + off, y, c);
    }
  }
  const at = (y: number): number => Math.round(Math.sin(((y - 4) / (H - 4)) * 5 - f * 1.571) * 2.2 * ((y - 4) / (H - 4)));
  for (let y = 18; y < 34; y++) {
    for (let x = 7; x < 27; x++) {
      const X = x + 0.5 - 17,
        Y = y + 0.5 - 26;
      if (Math.abs(Y) < 6 * (1 - (X / 9.5) ** 2)) p.set(x + at(y), y, Math.hypot(X, Y) < 1.6 ? OUT : Math.hypot(X, Y) < 3.6 ? GLASS.a[2] : WAX[2]);
    }
  }
  p.rect(16 + at(40), 37, 2, 14, GOLD[4]);
  p.rect(12 + at(42), 41, 10, 2, GOLD[4]);
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Tor und Raben

/** Das Tor nach draußen: Eichenbohlen, Eisenbänder – und ein Siegel, das niemand mehr öffnet */
function tor(): Pix {
  const W = 192,
    H = 76;
  const p = new Pix(W, H);
  const rng = mulberry32(91);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const k = x % 12;
      let i = 2 + ((((x / 12) | 0) * 5) % 3 === 0 ? 1 : 0) + (rng() < 0.12 ? 1 : 0) - (rng() < 0.16 ? 1 : 0);
      if (k === 11) i = 0;
      else if (k === 0) i++;
      if (x === 95 || x === 96) i = 0;
      if (x < 5 || x > W - 6 || y < 5) p.set(x, y, STONE[x === 4 || x === W - 5 || y === 4 ? 0 : x === 0 || y === 0 ? 6 : 4]);
      else p.set(x, y, WOOD[clamp(i, 0, 5)]);
    }
  }
  for (const y of [16, 54]) {
    p.rect(5, y, W - 10, 6, IRON[2]);
    p.rect(5, y, W - 10, 1, IRON[5]);
    p.rect(5, y + 5, W - 10, 1, IRON[0]);
    for (let x = 12; x < W - 8; x += 12) p.ball(x, y + 3, 2, 2, IRON.slice(2));
  }
  // Siegel: ein Ring aus Licht mit der Rune des Hofs
  for (let y = 12; y < 66; y++) {
    for (let x = 69; x < 123; x++) {
      const d = Math.hypot(x + 0.5 - 96, y + 0.5 - 38);
      if (d < 25) {
        if (d > 23) p.set(x, y, IRON[5]);
        else if (d > 21.5) p.set(x, y, IRON[1]);
        else if (d > 18.5) p.set(x, y, GLASS.v[d > 19.4 && d < 20.8 ? 3 : 1]);
        else if (d > 17) p.set(x, y, IRON[1]);
        else p.set(x, y, IRON[(x + y) % 7 === 0 ? 3 : 2]);
      }
    }
  }
  const V = GLASS.v[3];
  p.rect(94, 25, 4, 27, V);
  p.rect(86, 44, 20, 3, V);
  for (let k = 0; k < 9; k++) {
    p.rect(94 - k, 26 + k, 3, 2, V);
    p.rect(95 + k, 26 + k, 3, 2, V);
  }
  return p;
}

/** Rabe: 0 = sitzt, 1 = pickt, 2 = sieht sich um, 3–5 = fliegt */
function rabe(k: number): Pix {
  if (k < 3) {
    const p = new Pix(24, 20);
    const F = PLUME;
    // Schwanz, Leib, Flügel
    p.tri(0, 13, 9, 9, 8, 15, F[1]);
    p.capsule(9, 11.5, 14, 9.5, 4.4, 4, F.slice(1), 0.3);
    p.capsule(4, 12, 12, 10, 2, 3, F.slice(0, 4), 0.3);
    p.line(4, 13, 12, 12, F[4]);
    const [hx, hy] = k === 1 ? [18, 13] : k === 2 ? [15, 5] : [17, 5.5];
    p.capsule(14, 9, hx, hy, 3, 2.8, F.slice(1), 0.3);
    p.ball(hx, hy, 3.4, 3.2, F.slice(1), 0.3);
    if (k === 1) p.tri(hx + 1, hy + 1, hx + 4, hy + 1, hx + 4, hy + 6, IRON[4]);
    else if (k === 2) p.tri(hx - 2, hy - 1, hx - 2, hy + 2, hx - 7, hy + 1.5, IRON[4]);
    else p.tri(hx + 2, hy - 1, hx + 2, hy + 2, hx + 7, hy + 1.5, IRON[4]);
    p.set(k === 2 ? hx - 1 : hx + 1, hy - 1, ROSE[2]);
    p.rect(10, 15, 1, 4, IRON[4]);
    p.rect(13, 15, 1, 4, IRON[4]);
    p.rect(9, 19, 3, 1, IRON[4]);
    p.rect(12, 19, 3, 1, IRON[4]);
    return p;
  }
  const p = new Pix(36, 28);
  const F = PLUME;
  p.tri(2, 13, 11, 13, 10, 17, F[1]);
  p.capsule(11, 15, 22, 14, 3, 3.4, F.slice(1), 0.3);
  p.ball(25, 12.5, 3.2, 3, F.slice(1), 0.3);
  p.tri(27, 11, 27, 14, 33, 13.5, IRON[4]);
  p.set(26, 11, ROSE[2]);
  const tipY = [1, 12, 26][k - 3];
  for (const [bx, dx, c] of [
    [19, -3, 2],
    [15, -1, 1],
  ]) {
    p.tri(bx - 5, 14, bx + 3, 13, bx + dx - 5, tipY, F[c]);
    p.tri(bx - 5, 14, bx - 9, (14 + tipY) / 2 + 1, bx + dx - 5, tipY, F[c]);
    p.line(bx + 3, 13, bx + dx - 5, tipY, F[4]);
  }
  return p;
}

export function klosterSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  s.kh_rosette = rosette();
  s.kh_lanz0 = lanzette(21, 'v', 'a');
  s.kh_lanz1 = lanzette(22, 'c', 'm');
  s.kh_lanz2 = lanzette(23, 'm', 'c');
  s.kh_chor = chorfenster();
  s.kh_wimperg = wimperg();
  s.kh_masswerk = masswerk();
  s.kh_helm = turmhelm();
  s.kh_fiale = fiale();
  s.kh_kreuz = giebelkreuz();
  s.kh_glocke = glocke();
  s.kh_engel = engel();
  s.kh_speier = speier();
  s.kh_maul = maul();
  s.kh_baum0 = baum(41, 0);
  s.kh_baum1 = baum(58, 1);
  s.kh_rosen0 = rosen(71, ROSE);
  s.kh_rosen1 = rosen(72, GLASS.c);
  s.kh_gras0 = gras(73);
  s.kh_gras1 = gras(74);
  s.kh_efeu0 = efeu(75, 44, 38);
  s.kh_efeu1 = efeu(76, 60, 52);
  s.kh_blaetter = blaetter(77);
  for (let k = 0; k < 5; k++) s['kh_grab' + k] = grabmal(k);
  s.kh_pult = pult();
  s.kh_tor = tor();
  for (let f = 0; f < 2; f++) s['kh_moench' + f] = moench(f);
  for (let f = 0; f < 3; f++) {
    s['kh_brunnen' + f] = brunnen(f);
    s['kh_kerzen' + f] = kerzen(f);
    s['kh_leuchter' + f] = leuchter(f);
    s['kh_luester' + f] = luester(f);
  }
  for (let f = 0; f < 4; f++) s['kh_banner' + f] = banner(f);
  for (let k = 0; k < 6; k++) s['kh_rabe' + k] = rabe(k);
  return s;
}
