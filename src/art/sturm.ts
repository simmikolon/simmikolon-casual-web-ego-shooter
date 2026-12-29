// Kulisse der Sturmfeste: der Leuchtturm, die Sturmwächter, das Wrack mit Mast und Galionsfigur, was die Folterkammer und
// das Galgenfeld übrig ließen – und was die See heraufwirft. Wie alle Grafiken entsteht auch das hier aus Code.
//
// 32 Pixel sind ein Schritt, wie bei den Kacheln; ein Mensch misst gut 40.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';
import { Relief } from './relief';
import { drawSkull } from './schaedel';

const OUT = hex('#06080c');
const STONE = ramp('#0f1418', '#1e272e', '#323f49', '#4b5b67', '#6a7c89', '#93a4ae', '#b9c6cb');
const COPPER = ramp('#1c0e09', '#38190e', '#5c2c14', '#874520', '#b36a30', '#da984e');
const PATINA = ramp('#0e2925', '#184a40', '#28705d', '#429a7d', '#6ec4a2');
const IRON = ramp('#0a0b0f', '#15181e', '#242932', '#3a414d', '#596372', '#8791a0');
const WOOD = ramp('#0b0a0a', '#191512', '#2b241e', '#40352b', '#5b4b3b', '#7d6852');
const SAIL = ramp('#14171c', '#262b31', '#3c434a', '#586067', '#777f82', '#9ba19d');
const ROPE = ramp('#1d1812', '#3b3224', '#665640', '#94805e');
const CLOTH = ramp('#12081f', '#231039', '#3b1c61', '#57308c', '#7a4fb4');
const RAG = ramp('#0d0e11', '#1a1c20', '#2b2e33', '#40444a', '#5a5f63');
/** Totes Fleisch: grau und aufgedunsen */
const FLESH = ramp('#141917', '#2a332d', '#465147', '#687563', '#8e9a80', '#b2ba9c');
/** Verkohlt */
const CHAR = ramp('#060607', '#0f0f11', '#1b1a1d', '#2b282b', '#403a3c');
const GORE = ramp('#16080a', '#2c0e10', '#481617', '#6a2320');
const BONE = ramp('#1b1812', '#3b3528', '#625944', '#8d8266', '#b9ad8b', '#e0d7b8');
const WEED = ramp('#0b1a17', '#14302a', '#21493c', '#356a54', '#4f8c70');
const BARK = ramp('#0b0c10', '#171a20', '#262b33', '#3a414b', '#525b66', '#737d88');
const VOLT = ['#8a5a12', '#ffd53a', '#fff8c4'].map((c) => emi(c));
const BEAM = ['#1f4a68', '#4f9cc4', '#a6e4ff', '#f2fdff'].map((c) => emi(c));
const ELMS = ['#3a2f9c', '#7d6cf0', '#c9c2ff', '#ffffff'].map((c) => emi(c));
const FIRE = ['#a8420e', '#ff8a24', '#ffc85a', '#fff3c0'].map((c) => emi(c));
const FOAM = ramp('#28465a', '#4f7890', '#86adc0', '#c6dee6');

// ---------------------------------------------------------------- Handwerk

/** Seil oder Kette, leicht durchhängend */
function rope(p: Pix, x0: number, y0: number, x1: number, y1: number, sag = 0, R: Col[] = ROPE): void {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.4) + 1;
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    p.set(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag, R[k % 3 === 0 ? 1 : R.length - 1]);
  }
}
function chain(p: Pix, x: number, y0: number, y1: number): void {
  for (let y = y0; y < y1; y++) {
    p.set(x, y, IRON[y % 4 < 2 ? 5 : 2]);
    if (y % 4 === 1) p.set(x + 1, y, IRON[3]);
  }
}
/** Balken von a nach b, `w` dick, mit Maserung; das Licht kommt von links oben */
function beam(p: Pix, ax: number, ay: number, bx: number, by: number, w: number, R: Col[] = WOOD): void {
  const dx = bx - ax,
    dy = by - ay,
    l = Math.hypot(dx, dy) || 1;
  const ux = dx / l,
    uy = dy / l;
  for (let y = Math.floor(Math.min(ay, by) - w); y <= Math.max(ay, by) + w; y++) {
    for (let x = Math.floor(Math.min(ax, bx) - w); x <= Math.max(ax, bx) + w; x++) {
      const X = x + 0.5 - ax,
        Y = y + 0.5 - ay;
      const s = X * ux + Y * uy,
        t = X * uy - Y * ux;
      if (s < 0 || s > l || Math.abs(t) > w / 2) continue;
      // welche Kante liegt im Licht?
      const lit = (t / (w / 2)) * (uy * -0.6 - ux * -0.8 > 0 ? 1 : -1);
      let i = 2.6 + lit * 1.5;
      if ((Math.floor(s * 0.7) * 7 + Math.floor(t + 20) * 13) % 17 < 2) i -= 1;
      p.set(x, y, R[clamp(Math.round(i), 0, R.length - 1)]);
    }
  }
}
/** Tropft, hängt, wächst: dunkle Fäden nach unten */
function runs(p: Pix, seed: number, n: number, x0: number, x1: number, y0: number, y1: number, R: Col[]): void {
  const rng = mulberry32(seed);
  for (let k = 0; k < n; k++) {
    const x = Math.floor(x0 + rng() * (x1 - x0)),
      y = Math.floor(y0 + rng() * (y1 - y0) * 0.6),
      l = 3 + rng() * (y1 - y);
    for (let j = 0; j < l; j++) if (p.has(x, y + j)) p.set(x, y + j, R[j & 1 ? 0 : 1]);
  }
}
/** Rostige Sprenkel, Flechten: nur wo schon etwas ist */
function specks(p: Pix, seed: number, n: number, R: Col[], low = 0): void {
  const rng = mulberry32(seed);
  for (let k = 0; k < n; k++) {
    const x = Math.floor(rng() * p.w),
      y = Math.floor(p.h * low + rng() * p.h * (1 - low));
    if (p.has(x, y) && p.d[(y * p.w + x) * 4 + 3] === 255) p.set(x, y, R[Math.floor(rng() * R.length)]);
  }
}

/** Hat das Kupfer hier Grünspan angesetzt? Er sitzt in Bahnen, wie das Wasser läuft */
const verdigris = (x: number, y: number): boolean => Math.sin(x * 1.7) * 0.7 + Math.sin(x * 0.53 + 1) * 0.6 + Math.sin(y * 0.21 + x * 0.35) * 0.5 + (((x * 7 + y * 13) % 5) - 2) * 0.14 > -0.35;

/** Ein Toter am Strick: (x, y) ist der Knoten im Nacken, `a` schwingt er aus der Senkrechten */
function hanged(p: Pix, x: number, y: number, a: number, kind: number): void {
  const at = (d: number, side: number): [number, number] => [x + Math.sin(a) * d + Math.cos(a) * side, y + Math.cos(a) * d - Math.sin(a) * side];
  const cap = (d0: number, s0: number, d1: number, s1: number, r0: number, r1: number, R: Col[]): void => {
    const [ax, ay] = at(d0, s0),
      [bx, by] = at(d1, s1);
    p.capsule(ax, ay, bx, by, r0, r1, R);
  };
  const R = kind === 1 ? RAG : kind === 2 ? CLOTH : ramp('#100d0b', '#231c17', '#3a2f26', '#544537', '#705d4b');
  const skin = kind === 3 ? BONE : FLESH;
  // Beine: ein Schuh fehlt
  cap(26, -2, 38, -2.6, 2.4, 1.9, R);
  cap(26, 2.2, 37, 3.4, 2.4, 1.9, R);
  cap(38, -2.6, 43, -2, 1.7, 1.3, skin);
  cap(37, 3.4, 42, 4.4, 1.9, 1.6, RAG);
  // Rumpf, Arme auf dem Rücken gebunden oder schlaff
  cap(6, 0, 25, 0, 4.4, 4, R);
  cap(7, -4.6, 17, -6, 2, 1.6, R);
  cap(17, -6, 24, -5, 1.5, 1.2, skin);
  cap(7, 4.6, 16, 6.2, 2, 1.6, R);
  if (kind !== 1) cap(16, 6.2, 23, 5.4, 1.5, 1.2, skin);
  // Kopf, zur Seite gekippt
  const [hx, hy] = at(1, 2.4);
  if (kind === 1) {
    // Sack über dem Kopf
    p.ball(hx, hy, 4, 4.8, SAIL.slice(1));
    p.line(hx - 3, hy + 3, hx + 3, hy + 4, ROPE[2]);
  } else if (kind === 3) drawSkull(p, hx, hy - 6, { size: 13, yaw: 0.5, pitch: 0.4 });
  else {
    p.ball(hx, hy, 3.5, 4.2, FLESH);
    p.set(hx - 1, hy + 0.5, OUT);
    p.set(hx + 1.6, hy + 0.2, OUT);
    p.rect(hx - 0.5, hy + 2, 2, 2, OUT);
    // nasses Haar
    p.capsule(hx - 2.6, hy - 3, hx + 2.6, hy - 3.6, 1.6, 1.4, RAG.slice(0, 3));
    p.line(hx - 3.4, hy - 2, hx - 3.8, hy + 3, RAG[0]);
  }
  p.rect(x - 1, y + 2, 4, 1, ROPE[3]);
}

// ---------------------------------------------------------------- Leuchtturm

/** Die Laterne auf dem Turm: Umgang auf Kragsteinen, das Glashaus, darüber die Kupferhaube. Der Wärter hängt noch darin. */
function lantern(): Pix {
  const W = 148,
    H = 140,
    C = W / 2;
  const p = new Pix(W, H);
  const rng = mulberry32(2001);
  // Umgang
  for (let y = 116; y < H; y++) {
    const half = y < 122 ? 73 : 73 - (y - 122) * 0.8;
    for (let x = Math.ceil(C - half); x < C + half; x++) {
      const u = (x - C) / half;
      let i = 4 - Math.floor(Math.abs(u + 0.35) * 2.4);
      if (y === 116) i = 6;
      else if (y === 121 || y === H - 1) i = 0;
      else if (y > 122) i = (Math.floor(x) + 200) % 12 < 6 ? i + (y === 123 ? 1 : 0) : 0;
      if (rng() < 0.08) i--;
      p.set(x, y, STONE[clamp(i, 0, 6)]);
    }
  }
  // Glashaus: in der Mitte die Linse, die Scheiben nach außen dunkler; zwei sind geborsten
  const G = 40;
  for (let y = 52; y < 116; y++) {
    for (let x = C - G; x < C + G; x++) {
      const u = (x + 0.5 - C) / G;
      const r = Math.hypot((x + 0.5 - C) / 26, (y - 84) / 24);
      const pane = Math.floor((Math.asin(clamp(u, -1, 1)) / Math.PI + 0.5) * 7);
      const mull = Math.abs(((Math.asin(clamp(u, -1, 1)) / Math.PI + 0.5) * 7) % 1) < 0.1;
      let c: Col;
      if (mull || y === 52 || y === 115) c = IRON[u < 0 ? 4 : 2];
      else if (y === 73 || y === 94) c = IRON[3];
      else if (pane === 1 && y < 73 && (x + y * 2) % 13 > 3) c = OUT;
      else c = r < 0.42 ? BEAM[3] : r < 0.8 ? BEAM[2] : r < 1.25 ? BEAM[1] : BEAM[0];
      p.set(x, y, c);
    }
  }
  // der Wärter: ein Umriss vor dem Licht
  p.line(C + 14, 53, C + 14, 66, OUT);
  p.disc(C + 15, 69, 3.4, 4, OUT);
  p.capsule(C + 14, 75, C + 14, 91, 4.2, 3.6, [OUT, OUT]);
  p.capsule(C + 10, 76, C + 8, 90, 1.5, 1.2, [OUT, OUT]);
  p.capsule(C + 18, 76, C + 20, 90, 1.5, 1.2, [OUT, OUT]);
  p.capsule(C + 12.4, 92, C + 11.6, 105, 1.9, 1.5, [OUT, OUT]);
  p.capsule(C + 15.8, 92, C + 16.6, 104, 1.9, 1.5, [OUT, OUT]);
  // Haube: Kupfer mit Grünspan, Rippen, eine Platte fehlt
  for (let y = 18; y < 53; y++) {
    const t = (y - 18) / 35;
    const half = 47 * Math.pow(t, 0.62) + 2;
    for (let x = Math.ceil(C - half); x < C + half; x++) {
      const u = (x + 0.5 - C) / half;
      const a = Math.asin(clamp(u, -1, 1));
      const rib = Math.abs(((a / Math.PI + 0.5) * 8) % 1) < 0.12;
      let i = 3.4 - (u + 0.4) * 2 + (rib ? 1 : 0) - (y > 49 ? 1.4 : 0);
      if (rng() < 0.1) i--;
      const green = verdigris(x, y);
      p.set(x, y, green ? PATINA[clamp(Math.round(i), 0, 4)] : COPPER[clamp(Math.round(i), 0, 5)]);
    }
  }
  p.rect(C + 22, 34, 9, 9, OUT);
  for (let x = C - 49; x < C + 49; x++) {
    p.set(x, 51, COPPER[5]);
    p.set(x, 52, COPPER[1]);
  }
  // Knauf und Fangstange
  p.ball(C, 16, 5, 4.4, COPPER);
  beam(p, C, 0, C, 13, 2.4, IRON);
  p.disc(C, 3, 1.6, 2.6, VOLT[1]);
  p.set(C, 2, VOLT[2]);
  // Geländer, links ausgebrochen
  for (let k = 0; k <= 16; k++) {
    const x = C - 70 + k * 8.75;
    if (k === 2 || k === 3) continue;
    p.rect(x, 101, 2, 15, IRON[k < 8 ? 4 : 3]);
    p.set(x, 100, IRON[5]);
  }
  for (const y of [103, 109]) {
    p.rect(C - 70, y, 9, 1, IRON[4]);
    p.rect(C - 35, y, 106, 1, IRON[4]);
  }
  p.line(C - 61, 103, C - 54, 111, IRON[4]);
  runs(p, 2002, 12, 10, W - 10, 122, H, PATINA);
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Standbilder

/** Sturmwächter: ein Ritter ohne Gesicht, der einen kupfernen Blitzspeer hält. kind 1: der Kopf ist ihm abgeschlagen */
function guardian(kind: number): Pix {
  const W = 62,
    H = 112,
    C = 28;
  const m = new Relief(W, H);
  // Mantel, unten weit, mit tiefen Falten
  m.poly([[C - 12, 34], [C + 12, 34], [C + 17, 66], [C + 19, H - 6], [C - 19, H - 6], [C - 17, 66]], 13, 6);
  m.add(0, 44, W, H, (x, y) => (Math.sin((x - C) * (0.62 - (y - 44) * 0.0022)) > 0.35 ? -3.4 : 0.6));
  // Brustharnisch, Gürtel
  m.ball(C, 44, 12, 14, 18, 8);
  m.box(C - 13, 56, 26, 4, 17, 1);
  // Schulterstücke
  for (const s of [-1, 1]) {
    m.ball(C + s * 13, 34, 8, 7, 17, 7);
    m.ball(C + s * 14, 39, 7, 5, 14, 5);
    // Arme: beide Hände am Schaft, der rechts neben ihm steht
    m.rod(C + s * 14, 38, C + (s > 0 ? 17 : -3), s > 0 ? 50 : 54, 4.6, 3.6, 17, 20);
  }
  m.rod(C - 3, 54, C + 14, 60, 3.6, 3, 20, 21);
  m.rod(C + 17, 50, C + 18, 47, 3.4, 3, 20, 22);
  if (kind === 0) {
    // Topfhelm mit Kamm, zwei Sehschlitze
    m.ball(C, 19, 8.6, 11, 16, 9);
    m.box(C - 8, 18, 16, 12, 15, 4);
    m.box(C - 1, 6, 2, 26, 18, 1);
    for (const s of [-1, 1]) m.dent(C + s * 4, 20, 3, 1.6, 9);
    m.add(C - 5, 24, C + 6, 30, (x) => (Math.abs(((x - C) % 3) + (x < C ? 3 : 0) - 1.5) < 0.6 ? -2 : 0));
  } else {
    m.rod(C - 4, 30, C + 5, 27, 4.6, 3.6, 12);
    m.dent(C, 27, 5, 3, 5);
  }
  // Sockelplatte
  m.box(3, H - 7, 50, 7, 16, 2);
  const p = new Pix(W, H);
  p.blit(m.carve(STONE.slice(0, 6), { seed: 2011 + kind, base: 0.15 }), 0, 0);
  // der Speer: Kupfer, oben eine Spitze wie ein Blitz
  const sx = C + 18;
  beam(p, sx, 14, sx, H - 7, 3, COPPER);
  for (let y = 20; y < H - 8; y += 1) if ((y * 7) % 11 < 4) p.set(sx - 1, y, PATINA[3]);
  p.stamp(sx - 5, 0, ['......XX', '.....XX.', '....XXX.', '...XXX..', '..XXXXXX', '....XXX.', '...XXX..', '...XX...', '..XX....', '..XX....', '..XXX...', '...XX...', '...XX...', '...XX...'], { X: COPPER[4] });
  p.stamp(sx - 5, 0, ['......X.', '.....X..', '....X...', '...X....', '..XXXX..', '....X...', '...X....', '...X....', '..X.....', '..X.....'], { X: VOLT[1] });
  p.set(sx + 1, 0, VOLT[2]);
  // Finger um den Schaft
  for (const y of [47, 58]) for (let k = 0; k < 4; k++) p.rect(sx - 2, y + k * 2, 5, 1, STONE[5 - (k & 1)]);
  runs(p, 2015 + kind, 14, 6, 50, 30, H - 8, WEED.slice(0, 2));
  specks(p, 2017, 30, WEED.slice(0, 3), 0.6);
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Tuch

/** Banner der Feste: violett, vom Sturm zerfetzt, darauf der Blitz */
function banner(f: number): Pix {
  const W = 40,
    H = 96;
  const p = new Pix(W, H);
  const rng = mulberry32(2021);
  const cut: number[] = [];
  for (let x = 0; x < W; x++) cut.push(0);
  let d = 66;
  for (let x = 4; x < 36; x++) {
    if (rng() < 0.34) d = 52 + rng() * 38;
    cut[x] = d;
  }
  const a = (f / 4) * Math.PI * 2;
  for (let x = 4; x < 36; x++) {
    for (let y = 5; y < cut[x]; y++) {
      const t = (y - 5) / 88;
      const sway = Math.sin(a + y * 0.075) * 5.2 * t * t + Math.sin(a * 1 + y * 0.16 + 1) * 1.6 * t;
      const fold = Math.sin(x * 0.55 + y * 0.05 + a + Math.sin(y * 0.09 + a) * 1.2);
      // Löcher, durch die der Wind geht
      const hole = Math.hypot((x - 27) / 4.4, (y - 47) / 7) < 1 || Math.hypot((x - 11) / 3, (y - 66) / 6) < 1;
      if (hole) continue;
      let i = 2 + (fold > 0.45 ? 1 : fold < -0.5 ? -1 : 0);
      if (y > cut[x] - 3) i = 0;
      if (y < 9) i--;
      p.set(x + sway, y, CLOTH[clamp(i, 0, 4)]);
    }
  }
  // der Blitz; er wandert mit dem Tuch
  const Z = ['.....XXX', '....XXX.', '...XXX..', '..XXX...', '.XXXXXXX', '....XXX.', '...XXX..', '..XXX...', '..XX....', '.XX.....', '.X......'];
  Z.forEach((row, j) =>
    [...row].forEach((c, i) => {
      if (c !== 'X') return;
      const y = 15 + j * 3,
        t = (y - 5) / 88;
      const sway = Math.sin(a + y * 0.075) * 5.2 * t * t + Math.sin(a + y * 0.16 + 1) * 1.6 * t;
      for (let q = 0; q < 3; q++) if (p.has(Math.floor(12 + i * 2 + sway), y + q)) p.rect(12 + i * 2 + sway, y + q, 2, 1, (i + j) % 4 === 0 ? VOLT[0] : hex('#c9a032'));
    }),
  );
  p.rect(1, 2, 38, 3, COPPER[3]);
  p.rect(1, 2, 38, 1, COPPER[5]);
  for (const x of [1, 37]) p.ball(x + 0.5, 3.5, 2.2, 2.4, COPPER);
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Das Schiff

/** Der Großmast, vom Sturz schief: Rah, zerrissenes Segel, Wanten, im Mastkorb noch der Ausguck */
function mast(): Pix {
  const W = 236,
    H = 208;
  const p = new Pix(W, H);
  const rng = mulberry32(2031);
  const mx = (y: number): number => 106 + (H - y) * 0.1;
  // Wanten hinter allem
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) rope(p, mx(70) + s * 4, 70, 112 + s * (46 + k * 13), H - 1, 0, ROPE.slice(0, 3));
    for (let y = 96; y < H - 4; y += 12) {
      const t = (y - 70) / (H - 70);
      const x0 = mx(70) + s * 4,
        at = (e: number): number => x0 + (112 + s * e - x0) * t;
      if (rng() < 0.8) rope(p, at(46), y, at(72), y, 1.4, ROPE.slice(0, 2));
    }
  }
  // Segel: hängt in Fetzen von der Rah
  const yard = (x: number): number => 62 + (x - 118) * 0.16;
  const cut: number[] = [];
  let d = 60;
  for (let x = 0; x < W; x++) {
    if (rng() < 0.13) d = 24 + rng() * 104;
    cut.push(d + rng() * 3);
  }
  for (let x = 22; x < 214; x++) {
    const y0 = yard(x);
    for (let y = y0; y < y0 + cut[x]; y++) {
      const t = (y - y0) / 120;
      const X = x + Math.sin(t * 3 + x * 0.02) * 8 * t;
      const hole = Math.hypot((x - 64) / 15, (y - y0 - 38) / 17) < 1 || Math.hypot((x - 150) / 11, (y - y0 - 30) / 21) < 1 || Math.hypot((x - 186) / 8, (y - y0 - 18) / 10) < 1;
      if (hole) continue;
      const fold = Math.sin(x * 0.21 + t * 2.4) + Math.sin(x * 0.07 + 1) * 0.6;
      let i = 2.6 + fold * 0.9 - t * 1.1 + (rng() - 0.5) * 0.5;
      if (x % 27 === 0) i -= 1;
      if (y > y0 + cut[x] - 2) i = 0;
      p.set(X, y, SAIL[clamp(Math.round(i), 0, 5)]);
    }
  }
  // Rah und Mast
  beam(p, 14, yard(14), 222, yard(222), 6);
  beam(p, mx(H), H, mx(6), 6, 9);
  beam(p, mx(26) - 34, 32, mx(26) + 34, 21, 4);
  for (let x = 20; x < 214; x += 11) p.rect(x, yard(x) - 4, 2, 8, ROPE[2]);
  for (let y = 110; y < H; y += 34) p.rect(mx(y) - 5, y, 11, 3, IRON[3]), p.rect(mx(y) - 5, y, 11, 1, IRON[5]);
  // Mastkorb
  const tx = mx(74);
  p.rect(tx - 17, 84, 34, 4, WOOD[4]);
  p.rect(tx - 17, 88, 34, 1, WOOD[0]);
  for (let k = 0; k < 7; k++) beam(p, tx - 16 + k * 5.3, 84, tx - 18 + k * 6, 70, 2);
  p.rect(tx - 20, 69, 40, 3, WOOD[5]);
  // der Ausguck: Rippen über dem Rand, ein Arm hängt herab
  for (let r = 0; r < 4; r++) p.rect(tx - 13, 60 + r * 3, 11 - r, 1, BONE[4]);
  p.capsule(tx - 14, 60, tx - 20, 78, 1.4, 1.1, BONE);
  p.capsule(tx - 20, 78, tx - 19, 90, 1.1, 0.9, BONE);
  drawSkull(p, tx - 11, 45, { size: 17, yaw: -0.6, pitch: 0.35 });
  // loses Tauwerk
  rope(p, 30, yard(30), 40, 168, 0);
  rope(p, 200, yard(200), 190, 150, 0);
  rope(p, mx(12), 12, 218, yard(218), 14);
  rope(p, mx(12), 12, 18, yard(18), 10);
  p.outline(OUT);
  return p;
}

/** Bugspriet mit dem Rest des Vorsegels, von der Seite; der Bug zeigt nach links */
function bowsprit(): Pix {
  const W = 144,
    H = 96;
  const p = new Pix(W, H);
  const rng = mulberry32(2041);
  // das Klüversegel, ein Lappen
  for (let x = 40; x < 118; x++) {
    const top = 14 + (118 - x) * 0.32,
      low = 60 - (118 - x) * 0.12 - ((x * 7) % 13 < 5 ? rng() * 14 : 0) - Math.abs(Math.sin(x * 0.14)) * 9;
    for (let y = top; y < low; y++) {
      if (Math.hypot((x - 84) / 9, (y - 42) / 7) < 1) continue;
      const i = 2.4 + Math.sin(x * 0.24 + y * 0.08) * 1.1 + (rng() - 0.5) * 0.5;
      p.set(x, y, SAIL[clamp(Math.round(i), 0, 4)]);
    }
  }
  rope(p, 8, 46, 126, 6, 3);
  beam(p, 4, 44, 143, 74, 7);
  for (const x of [26, 58, 92]) p.rect(x, 46 + (x - 4) * 0.215 - 3, 3, 9, IRON[4]);
  rope(p, 20, 49, 143, 94, 9, IRON.slice(1, 5));
  // Tang, der im Tauwerk hängen blieb
  for (const [x, y, l] of [[34, 60, 14], [66, 72, 20], [102, 84, 11], [120, 72, 16]]) for (let k = 0; k < 5; k++) for (let j = 0; j < l - k * 2; j++) p.set(x + k * 1.6 + Math.sin(j * 0.6 + k) * 1.2, y + j, WEED[(j + k) % 4]);
  p.outline(OUT);
  return p;
}

/** Galionsfigur, von vorn: eine Ertrunkene mit ausgebreiteten Armen, das Holz bis auf die Rippen gefault */
function figurehead(): Pix {
  const W = 84,
    H = 92,
    C = W / 2;
  const m = new Relief(W, H);
  // Haar, das zu Tauwerk wird
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) m.rod(C + s * (4 + k), 12, C + s * (10 + k * 5), 40 + k * 5 - (k & 1) * 6, 2.6, 1.2, 8 - k);
  // Leib, unten in Schnitzwerk auslaufend
  m.rod(C, 34, C, 56, 9.5, 7, 15, 14).rod(C, 56, C, 84, 8, 3.4, 14, 9);
  m.ball(C - 4.6, 36, 4.8, 4.6, 19).ball(C + 4.6, 36, 4.8, 4.6, 19);
  for (const s of [-1, 1]) {
    m.rod(C + s * 8, 29, C + s * 24, 24, 3.6, 3, 15, 13).rod(C + s * 24, 24, C + s * 37, 10, 2.9, 2, 13, 11);
    for (let k = -1; k < 2; k++) m.rod(C + s * 37, 10, C + s * (39 + k * 2.4), 3, 1.1, 0.8, 11);
    m.rod(C + s * 6, 60, C + s * 15, 74, 3, 1.6, 10).rod(C + s * 15, 74, C + s * 8, 80, 1.8, 1.2, 9);
  }
  m.rod(C, 26, C, 20, 3.6, 3.6, 14).ball(C, 14, 7.4, 9, 18, 8);
  for (const s of [-1, 1]) m.dent(C + s * 3, 13, 2.2, 2.6, 8);
  m.dent(C, 20, 2.6, 3.4, 8);
  m.add(0, 62, W, 84, (x, y) => (Math.floor((y + Math.abs(x - C) * 0.5) / 4) % 2 ? -1.6 : 0));
  // links ist der Bauch aufgefault
  m.dent(C - 3, 48, 5, 7, 7);
  const p = new Pix(W, H);
  p.blit(m.carve(ramp('#0c0d0e', '#1c1f1f', '#323633', '#4d5249', '#6d7060', '#918f78'), { seed: 2051, base: 0.2 }), 0, 0);
  for (let r = 0; r < 4; r++) p.rect(C - 7, 44 + r * 3, 7, 1, BONE[4 - (r & 1)]);
  for (const s of [-1, 1]) {
    p.set(C + s * 3, 13, VOLT[1]);
    p.set(C + s * 3, 14, VOLT[0]);
  }
  runs(p, 2052, 14, 10, W - 10, 20, H, WEED);
  specks(p, 2053, 36, [BONE[4], BONE[3], WEED[2]], 0.4);
  p.outline(OUT);
  return p;
}

/** Anker, halb im Boden, mit einem Stück Kette */
function anchor(): Pix {
  const p = new Pix(76, 80);
  const R = ramp('#0b0a0b', '#1b1817', '#322a26', '#4b3f37', '#6a5a4d', '#8e7c6a');
  beam(p, 24, 14, 48, 74, 6, R);
  for (let k = -28; k <= 28; k++) {
    const t = k / 28;
    const x = 46 + t * 27 + 4,
      y = 70 - t * t * 20 - t * 10;
    p.ball(x, y, 3.8 - Math.abs(t) * 1.4, 3.8 - Math.abs(t) * 1.4, R);
  }
  p.tri(16, 60, 30, 60, 20, 48, R[4]);
  p.tri(18, 60, 30, 60, 22, 51, R[2]);
  p.tri(70, 46, 76, 34, 62, 40, R[4]);
  // Stock aus Holz, Ring
  beam(p, 6, 28, 44, 13, 6);
  for (let a = 0; a < 40; a++) p.ball(20 + Math.cos(a * 0.157) * 6, 8 + Math.sin(a * 0.157) * 6, 1.3, 1.3, R);
  for (let k = 0; k < 9; k++) p.ball(14 - k * 0.4 + Math.sin(k) * 2, 14 + k * 6.6, 2.1, 3, k & 1 ? IRON : R);
  runs(p, 2061, 10, 10, 70, 20, 78, WEED);
  specks(p, 2062, 60, [...COPPER.slice(1, 4), BONE[3]]);
  p.outline(OUT);
  return p;
}

/** Schiffsgeschütz. kind 0: auf seiner Lafette, schräg von hinten; 1: umgestürzt, daneben der Kanonier */
function cannon(kind: number): Pix {
  const p = new Pix(kind ? 88 : 68, kind ? 38 : 54);
  const tube = ramp('#07080a', '#12151a', '#20262e', '#343d48', '#515d6b', '#7f8c99');
  if (kind === 0) {
    // Lafette
    for (const s of [0, 1]) beam(p, 14 + s * 30, 26 + s * 4, 18 + s * 30, 46 + s * 2, 8);
    p.rect(12, 38, 42, 7, WOOD[3]);
    p.rect(12, 38, 42, 1, WOOD[5]);
    p.rect(12, 44, 42, 1, WOOD[0]);
    for (const x of [14, 50]) {
      p.ball(x, 47, 6.4, 6.4, WOOD);
      p.disc(x, 47, 2, 2, IRON[4]);
    }
    // Rohr, nach links hinten weisend; vorn die Traube
    p.capsule(18, 7, 44, 27, 6, 10, tube, 0.3);
    for (const t of [0.12, 0.45, 0.8]) {
      const x = 18 + 26 * t,
        y = 7 + 20 * t,
        r = 6 + 4 * t + 1;
      for (let k = -10; k <= 10; k++) p.ball(x - 0.62 * r * (k / 10), y + 0.8 * r * (k / 10), 1.4, 1.4, tube.slice(1));
    }
    p.ball(48, 30, 6, 6, tube);
    p.ball(53, 34, 3.6, 3.6, tube);
    rope(p, 2, 40, 46, 34, 9);
    rope(p, 58, 34, 66, 48, 5);
  } else {
    p.capsule(12, 24, 50, 19, 6, 9, tube, 0.3);
    for (const x of [14, 28, 44]) p.capsule(x, 24 - (x - 12) * 0.13 - 7 - x * 0.05, x + 1, 24 - (x - 12) * 0.13 + 7 + x * 0.05, 1.5, 1.5, tube.slice(1));
    p.disc(8, 24.4, 4, 5, tube[4]);
    p.disc(7.6, 24.6, 2.4, 3.2, OUT);
    p.ball(60, 18, 3.4, 3.4, tube);
    beam(p, 34, 34, 70, 30, 6);
    p.ball(76, 30, 6.4, 6.4, WOOD);
    p.disc(76, 30, 2, 2, IRON[4]);
    // eine Hand unter dem Rohr
    p.capsule(24, 34, 13, 35, 2.2, 1.6, RAG);
    for (let k = 0; k < 4; k++) p.line(12, 34 + (k >> 1), 7 - (k & 1), 32 + k * 1.4, FLESH[4]);
  }
  specks(p, 2071 + kind, 40, [...COPPER.slice(1, 4), WEED[1]]);
  p.outline(OUT);
  return p;
}

/** Ladung. kind 0: Fässer und eine Kiste; 1: ein Fass, aus dem es herausgelaufen ist */
function cargo(kind: number): Pix {
  const p = new Pix(kind ? 38 : 74, kind ? 34 : 54);
  const barrel = (x: number, y: number, w: number, h: number): void => {
    for (let j = 0; j < h; j++) {
      const t = (j / (h - 1)) * 2 - 1;
      const half = (w / 2) * (1 - t * t * 0.16);
      for (let i = Math.ceil(x - half); i < x + half; i++) {
        const u = (i + 0.5 - x) / half;
        let c = 3.6 - Math.abs(u + 0.3) * 3 + ((i * 3) % 5 === 0 ? -1 : 0);
        const band = j < 3 || j > h - 4 || Math.abs(j - h * 0.3) < 1.2 || Math.abs(j - h * 0.7) < 1.2;
        if (j === 0) c = 1;
        p.set(i, y + j, band ? IRON[clamp(Math.round(c + 0.6), 0, 5)] : WOOD[clamp(Math.round(c), 0, 5)]);
      }
    }
  };
  if (kind === 0) {
    p.rect(2, 26, 28, 27, WOOD[2]);
    for (let y = 26; y < 53; y++) for (let x = 2; x < 30; x++) p.set(x, y, WOOD[(y - 26) % 7 === 6 ? 0 : (x * 3 + y * 5) % 11 === 0 ? 1 : 3]);
    for (const x of [2, 27]) p.rect(x, 26, 3, 27, WOOD[4]);
    p.rect(2, 26, 28, 2, WOOD[5]);
    p.rect(2, 50, 28, 3, WOOD[4]);
    for (let k = 0; k < 20; k++) p.rect(5 + k, 29 + k, 3, 1, WOOD[5]);
    barrel(43, 22, 23, 31);
    barrel(63, 28, 19, 25);
    barrel(20, 4, 18, 22);
    rope(p, 30, 30, 54, 44, 7);
    // auf dem Fass ein Kopf
    drawSkull(p, 44, 9, { size: 16, yaw: -0.5, pitch: 0.2, jaw: false });
  } else {
    // liegt auf der Seite
    for (let i = 0; i < 27; i++) {
      const t = (i / 26) * 2 - 1,
        half = 9.6 * (1 - t * t * 0.16);
      for (let j = Math.ceil(18 - half); j < 18 + half; j++) {
        const u = (j + 0.5 - 18) / half;
        const band = i < 3 || i > 23 || Math.abs(i - 8) < 1.4 || Math.abs(i - 18) < 1.4;
        p.set(4 + i, j, (band ? IRON : WOOD)[clamp(Math.round(3.4 - (u + 0.4) * 2.4 + (j % 4 === 0 ? -1 : 0)), 0, 5)]);
      }
    }
    p.disc(5, 18, 3.4, 8, OUT);
    for (let k = 0; k < 7; k++) p.ball(6 + k * 3.4, 29 - (k % 3), 3.2, 1.8, GORE);
    drawSkull(p, 9, 18, { size: 14, yaw: -0.9, pitch: 0.3 });
  }
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Die See

/** Gischt, die über die Zinnen schlägt: f 0..4, danach ist die Welle fort */
function spray(f: number): Pix {
  const W = 92,
    H = 84;
  const p = new Pix(W, H);
  const rng = mulberry32(2081);
  const t = f / 4;
  for (let k = 0; k < 260; k++) {
    const a = -Math.PI / 2 + (rng() - 0.5) * 1.5,
      v = 34 + rng() * 70,
      s = 0.3 + rng() * 0.7;
    const x = W / 2 + (rng() - 0.5) * 40 + Math.cos(a) * v * (0.2 + t) * 0.9,
      y = H + 4 + Math.sin(a) * v * Math.sin(Math.min(1, t * 1.15 + 0.12) * 2.2) * (0.75 + s * 0.3) + t * t * 38 * s;
    const r = (1 - t) * 3.4 * s + 0.5;
    if (rng() < t * 0.55) continue;
    if (r > 1.4) p.ball(x, y, r, r * 0.9, FOAM);
    else p.set(x, y, FOAM[rng() < 0.5 ? 3 : 2]);
  }
  return p;
}

/** Elmsfeuer: eine Flamme ohne Wärme, auf Spitzen und Masten */
function elmsfeuer(f: number): Pix {
  const p = new Pix(18, 30);
  const rng = mulberry32(2085 + f);
  for (let y = 0; y < 26; y++) {
    const t = y / 25;
    const half = Math.sin(Math.pow(t, 0.8) * 2.7) * 5.2,
      x = 9 + Math.sin(y * 0.42 + f * 2.1) * (1 - t) * 3;
    for (let i = Math.ceil(x - half); i < x + half; i++) {
      const u = Math.abs(i + 0.5 - x) / Math.max(0.6, half);
      p.set(i, y + 2, ELMS[u < 0.34 && t > 0.4 ? 3 : u < 0.62 ? 2 : u < 0.86 ? 1 : 0]);
    }
  }
  // Funken, die nach oben wegzucken
  for (let k = 0; k < 4; k++) {
    let x = 9 + (rng() - 0.5) * 8,
      y = 12;
    for (let j = 0; j < 7; j++) {
      p.set(x, y, ELMS[j < 4 ? 2 : 1]);
      x += (rng() - 0.5) * 3;
      y -= 1.4;
    }
  }
  return p;
}

/** Tang, der von Bordwand und Balken hängt */
function kelp(kind: number): Pix {
  const W = 48,
    H = 60;
  const p = new Pix(W, H);
  const rng = mulberry32(2091 + kind);
  for (let k = 0; k < 11; k++) {
    let x = 3 + k * 4 + rng() * 2;
    const len = 18 + rng() * 40,
      ph = rng() * 6;
    for (let y = 0; y < len; y++) {
      const X = x + Math.sin(y * 0.16 + ph) * 2.2;
      p.set(X, y, WEED[y % 5 === 0 ? 3 : 1 + (k & 1)]);
      p.set(X + 1, y, WEED[y % 7 === 0 ? 4 : 0]);
      if (y % 6 === 3) p.rect(X + (y % 12 === 3 ? -3 : 2), y, 3, 2, WEED[2]);
      if (y % 11 === 6) p.ball(X, y, 1.7, 1.7, WEED);
    }
    x += 1;
  }
  // etwas hat sich darin verfangen
  if (kind) {
    p.capsule(20, 18, 26, 34, 1.6, 1.4, BONE);
    p.capsule(26, 34, 23, 46, 1.4, 1.1, BONE);
    for (let k = 0; k < 4; k++) p.line(23, 46, 19 + k * 2.4, 52 + (k & 1), BONE[4]);
  }
  return p;
}

/** Netz an der Wand, darin Gerippe von Fischen und eine Hand */
function net(): Pix {
  const W = 78,
    H = 64;
  const p = new Pix(W, H);
  const dip = (x: number): number => Math.sin((x / W) * Math.PI) * 11 + Math.sin(x * 0.2) * 1.4;
  for (let x = 2; x < W - 2; x++) {
    const low = 40 + dip(x) + ((x * 5) % 9 < 3 ? 6 : 0);
    for (let y = 2; y < low; y++) {
      const v = y - dip(x) * 0.8;
      if (Math.floor(x + v + 200) % 8 === 0 || Math.floor(x - v + 200) % 8 === 0) p.set(x, y, ROPE[(x + y) % 5 === 0 ? 1 : 2]);
    }
    p.set(x, 2 + dip(x) * 0.6, ROPE[3]);
    p.set(x, 3 + dip(x) * 0.6, ROPE[1]);
  }
  const fish = (x: number, y: number, a: number): void => {
    const c = Math.cos(a),
      s = Math.sin(a);
    for (let k = 0; k < 15; k++) {
      p.set(x + c * k, y + s * k, BONE[5]);
      if (k > 2 && k < 13 && k % 2) for (let q = -3; q <= 3; q++) p.set(x + c * k - s * q * 0.9, y + s * k + c * q * 0.9, BONE[Math.abs(q) > 2 ? 2 : 4]);
    }
    p.ball(x, y, 3, 2.4, BONE);
    p.set(x - 1, y, OUT);
  };
  fish(22, 24, 0.5);
  fish(50, 30, 2.4);
  for (let k = 0; k < 5; k++) p.line(38, 42, 33 + k * 2.6, 51 - Math.abs(k - 2), FLESH[4]);
  p.capsule(40, 30, 38, 42, 2, 2, FLESH);
  for (const x of [3, 39, 74]) p.ball(x, 4 + dip(x) * 0.6, 3, 3, ramp('#2a1c10', '#5a3a1c', '#8a5c2c', '#b58448'));
  p.outline(OUT);
  return p;
}

/** Poller am Steg, daran ein Tau und ein Kopf als Zeichen */
function bollard(): Pix {
  const p = new Pix(26, 50);
  beam(p, 13, 14, 13, 50, 10);
  p.ball(13, 15, 6, 3, WOOD);
  for (let k = 0; k < 4; k++) p.capsule(7, 25 + k * 2.4, 19, 26 + k * 2.4, 1.3, 1.3, ROPE);
  rope(p, 19, 30, 25, 48, 0);
  drawSkull(p, 13, 0, { size: 17, yaw: 0.4, pitch: 0.12 });
  runs(p, 2101, 8, 7, 20, 34, 50, WEED);
  p.outline(OUT);
  return p;
}

/** Klippen, die aus dem Wasser ragen */
function rocks(kind: number): Pix {
  const W = 88,
    H = 62;
  const m = new Relief(W, H);
  const rng = mulberry32(2111 + kind);
  const top: [number, number, number][] = kind ? [[20, 26, 15], [46, 6, 18], [70, 30, 14]] : [[24, 8, 17], [50, 22, 17], [72, 36, 12]];
  for (const [x, y, r] of top) m.poly([[x - 3, y], [x + 4, y + 2], [x + r * 0.7, y + 18 + r * 0.4], [x + r, H], [x - r, H], [x - r * 0.6, y + 16 + r * 0.3]], 10 + rng() * 6, 9);
  m.add(0, 0, W, H, (x, y) => (Math.floor((x * 0.7 + y * 0.35 + kind * 5) / 5) % 2 ? -1.6 : 0.4) + (rng() - 0.5));
  const p = new Pix(W, H);
  p.blit(m.carve(ramp('#07090c', '#11161b', '#1f282f', '#334049', '#4f606b', '#7b8d97'), { seed: 2115 + kind, base: 0.1 }), 0, 0);
  runs(p, 2117 + kind, 16, 6, W - 6, 34, H, WEED);
  for (let k = 0; k < 40; k++) {
    const x = Math.floor(rng() * W),
      y = H - 1 - Math.floor(rng() * 7);
    if (p.has(x, y)) p.set(x, y, FOAM[1 + Math.floor(rng() * 3)]);
  }
  p.outline(OUT);
  return p;
}

/** Sturmglocke in ihrem Joch: der Wind läutet sie */
function bell(f: number): Pix {
  const W = 72,
    H = 92,
    C = W / 2;
  const p = new Pix(W, H);
  for (const s of [-1, 1]) {
    beam(p, C + s * 26, 8, C + s * 29, H, 6);
    beam(p, C + s * 28, 60, C + s * 34, H, 4);
  }
  beam(p, 3, 10, W - 3, 10, 7);
  p.rect(3, 6, W - 6, 1, WOOD[5]);
  const a = [-0.2, 0, 0.2][f];
  const put = (d: number, s: number): [number, number] => [C + Math.sin(a) * d + Math.cos(a) * s, 14 + Math.cos(a) * d - Math.sin(a) * s];
  // Glocke: Reihe für Reihe, mit dem Schwung gekippt
  for (let d = 0; d < 38; d += 0.5) {
    const t = d / 38;
    const half = d < 3 ? 4 : 8 + 7 * Math.pow(t, 0.7) + (t > 0.78 ? (t - 0.78) * 26 : 0);
    for (let s = -half; s <= half; s += 0.5) {
      const u = s / half;
      let i = 3.6 - (u + 0.35) * 2.4;
      if (Math.abs(t - 0.72) < 0.03 || Math.abs(t - 0.2) < 0.03) i += 1.2;
      if (t > 0.94) i -= 1.4;
      const [x, y] = put(d + 4, s);
      p.set(x, y, verdigris(Math.floor(x), Math.floor(y)) ? PATINA[clamp(Math.round(i - 0.4), 0, 4)] : COPPER[clamp(Math.round(i), 0, 5)]);
    }
  }
  // der Sprung in der Glocke
  let [x, y] = put(42, 4);
  for (let k = 0; k < 16; k++) {
    p.set(x, y, OUT);
    y -= 1;
    x += k % 3 === 0 ? 1 : k % 3 === 1 ? -1 : 0;
  }
  // statt eines Klöppels haben sie einen Schädel hineingehängt
  const [kx, ky] = put(46, a * 26);
  drawSkull(p, kx, ky - 4, { size: 14, yaw: a * 2, pitch: 0.2 });
  p.rect(C - 5, 12, 10, 4, IRON[4]);
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Folter und Richtplatz

/** Eisenkäfig am Seil, einer sitzt noch darin; f schwingt ihn */
function cage(f: number): Pix {
  const W = 52,
    H = 92,
    C = W / 2;
  const p = new Pix(W, H);
  const a = [-0.1, 0, 0.1][f];
  const at = (d: number, s: number): [number, number] => [C + Math.sin(a) * d + Math.cos(a) * s, Math.cos(a) * d - Math.sin(a) * s];
  const line = (d0: number, s0: number, d1: number, s1: number, c: Col): void => {
    const [ax, ay] = at(d0, s0),
      [bx, by] = at(d1, s1);
    p.line(ax, ay, bx, by, c);
  };
  for (let d = 0; d < 26; d++) {
    const [x, y] = at(d, 0);
    p.set(x, y, IRON[d % 4 < 2 ? 5 : 2]);
    if (d % 4 === 1) p.set(x + 1, y, IRON[3]);
  }
  const half = (d: number): number => (d < 40 ? 4 + ((d - 28) / 12) * 10 : d < 78 ? 14 : 14 - (d - 78) * 0.9);
  // hintere Stäbe
  for (const s of [-0.55, 0, 0.55]) for (let d = 30; d < 84; d += 6) line(d, half(d) * s, Math.min(84, d + 6), half(d + 6) * s, IRON[2]);
  // der Gefangene: hockt zusammengesunken, die Haut wie Leder
  const cap = (d0: number, s0: number, d1: number, s1: number, r0: number, r1: number, R: Col[]): void => {
    const [ax, ay] = at(d0, s0),
      [bx, by] = at(d1, s1);
    p.capsule(ax, ay, bx, by, r0, r1, R);
  };
  cap(56, 2, 73, 0, 5, 5.4, RAG);
  cap(72, 2, 62, -8, 2.8, 2.2, FLESH);
  cap(62, -8, 78, -8, 2, 1.6, FLESH);
  cap(74, 3, 66, 8, 2.8, 2.2, RAG);
  cap(66, 8, 79, 8, 2, 1.6, FLESH);
  cap(57, -3, 66, -11, 1.8, 1.3, FLESH);
  cap(66, -11, 86, -15, 1.2, 1, FLESH);
  const [hx, hy] = at(47, -2);
  drawSkull(p, hx, hy - 5, { size: 17, yaw: -0.7, pitch: 0.5 });
  // vordere Stäbe und Reifen
  for (const s of [-1, -0.33, 0.33, 1]) {
    for (let d = 28; d < 84; d += 4) line(d, half(d) * s, Math.min(86, d + 4), half(Math.min(86, d + 4)) * s, IRON[s < 0 ? 5 : 3]);
  }
  for (const d of [40, 60, 78]) {
    for (let q = 0; q < 2; q++) line(d + q, -half(d), d + q, half(d), IRON[q ? 1 : 4]);
  }
  line(28, -5, 28, 5, IRON[5]);
  line(86, -7, 86, 7, IRON[3]);
  specks(p, 2121, 26, COPPER.slice(1, 4));
  p.outline(OUT);
  return p;
}

/** Der Galgen: zwei Pfosten, ein Balken, drei Gehenkte im Wind */
function gallows(f: number): Pix {
  const W = 150,
    H = 122;
  const p = new Pix(W, H);
  beam(p, 14, 16, 10, H, 8);
  beam(p, W - 14, 14, W - 9, H, 8);
  beam(p, 14, 34, 32, 14, 5);
  beam(p, W - 14, 34, W - 32, 14, 5);
  beam(p, 2, 13, W - 2, 10, 8);
  for (const [x, l, k, ph] of [[40, 24, 0, 0], [76, 30, 1, 1.4], [112, 20, 2, 2.8]]) {
    const a = Math.sin((f / 3) * Math.PI * 2 + ph) * 0.09;
    p.rect(x - 3, 7, 6, 10, ROPE[2]);
    rope(p, x, 15, x + Math.sin(a) * l, 15 + l, 0);
    hanged(p, x + Math.sin(a) * l, 15 + l, a, k);
  }
  // ein vierter Strick ist frei
  rope(p, 128, 15, 128, 32, 0);
  for (let k = 0; k < 14; k++) p.set(128 + Math.cos(k * 0.45) * 3.2, 37 + Math.sin(k * 0.45) * 5, ROPE[k & 1 ? 3 : 2]);
  specks(p, 2131, 24, WEED.slice(0, 3), 0.7);
  p.outline(OUT);
  return p;
}

/** Das Rad auf dem Pfahl: hinaufgeflochten, damit die Raben ihn finden */
function wheel(): Pix {
  const W = 84,
    H = 128,
    C = W / 2;
  const p = new Pix(W, H);
  beam(p, C, 30, C - 2, H, 6);
  beam(p, C - 2, 104, C - 18, H, 4);
  beam(p, C - 2, 106, C + 14, H, 4);
  // das Rad liegt flach, von schräg unten gesehen
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.3;
    beam(p, C, 30, C + Math.cos(a) * 32, 30 + Math.sin(a) * 9, 2.6);
  }
  for (let k = 0; k < 150; k++) {
    const a = (k / 150) * Math.PI * 2;
    p.ball(C + Math.cos(a) * 34, 30 + Math.sin(a) * 9.5, 2.6, 2.8, WOOD);
  }
  // der Gerichtete: Rumpf quer, Glieder durch die Speichen gebrochen
  p.capsule(C - 14, 21, C + 10, 23, 5.4, 5, RAG);
  p.capsule(C - 14, 20, C - 28, 30, 2.4, 2, RAG);
  p.capsule(C - 28, 30, C - 25, 48, 1.8, 1.4, FLESH);
  p.capsule(C + 10, 23, C + 27, 26, 2.8, 2.2, RAG);
  p.capsule(C + 27, 26, C + 23, 46, 2.1, 1.6, FLESH);
  p.capsule(C + 8, 26, C + 10, 40, 2.6, 2, RAG);
  p.capsule(C + 10, 40, C + 4, 53, 1.9, 1.4, FLESH);
  for (let r = 0; r < 4; r++) p.line(C - 9 + r * 4, 18, C - 10 + r * 4, 25, BONE[4 - (r & 1)]);
  drawSkull(p, C - 21, 12, { size: 16, yaw: -0.9, pitch: 0.5, R: BONE });
  for (const [x, y, l] of [[C - 24, 49, 5], [C + 23, 47, 7], [C + 4, 54, 4], [C - 4, 40, 6]]) for (let j = 0; j < l; j++) p.set(x, y + j, GORE[j & 1 ? 1 : 2]);
  p.outline(OUT);
  return p;
}

/** Blitzopfer: an den Ableiter gekettet und verbrannt; in den Rissen glüht es noch. kind 1 kniet */
function burnt(kind: number, f: number): Pix {
  const W = 44,
    H = 62,
    C = W / 2;
  const p = new Pix(W, H);
  const glow = (pts: number[][]): void => {
    for (let k = 0; k + 1 < pts.length; k++) p.line(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], VOLT[(k + f) % 3 === 0 ? 1 : 0]);
  };
  if (kind === 0) {
    // hängt an beiden Armen
    for (const s of [-1, 1]) {
      chain(p, C + s * 15, 0, 9);
      p.capsule(C + s * 15, 10, C + s * 9, 22, 1.7, 2.2, CHAR);
      p.capsule(C + s * 9, 22, C + s * 5, 23, 2.2, 2.6, CHAR);
      p.rect(C + s * 15 - 2, 8, 5, 3, IRON[4]);
      p.capsule(C + s * 2.6, 42, C + s * 4.6, 52, 2.6, 2, CHAR);
      p.capsule(C + s * 4.6, 52, C + s * 3.4, 61, 1.9, 1.5, CHAR);
    }
    p.capsule(C, 23, C, 41, 5.4, 4.2, CHAR);
    p.ball(C + 2, 17, 4.6, 5.2, CHAR);
    p.rect(C + 1, 19, 4, 3, OUT);
    glow([[C - 4, 25], [C - 1, 29], [C - 3, 34], [C + 1, 39], [C + 3, 46]]);
    glow([[C + 4, 26], [C + 1, 29]]);
    glow([[C - 14, 12], [C - 10, 20]]);
    p.set(C + 0.5, 16, VOLT[2]);
    p.set(C + 4.5, 16, VOLT[2]);
  } else {
    chain(p, C + 10, 0, 16);
    p.capsule(C + 10, 17, C + 6, 32, 1.8, 2.2, CHAR);
    p.rect(C + 8, 15, 5, 3, IRON[4]);
    p.capsule(C - 2, 33, C + 1, 48, 5.6, 5.2, CHAR);
    p.capsule(C + 1, 50, C - 10, 53, 3, 2.4, CHAR);
    p.capsule(C - 10, 53, C - 2, 59, 2.4, 1.8, CHAR);
    p.capsule(C + 4, 51, C + 13, 55, 3, 2.4, CHAR);
    p.capsule(C + 13, 55, C + 5, 60, 2.3, 1.8, CHAR);
    p.capsule(C - 7, 34, C - 12, 46, 2.2, 1.8, CHAR);
    p.capsule(C - 12, 46, C - 10, 56, 1.7, 1.3, CHAR);
    p.ball(C - 5, 27, 4.8, 5, CHAR);
    p.rect(C - 8, 29, 4, 3, OUT);
    glow([[C - 5, 35], [C - 1, 40], [C - 3, 44], [C + 2, 49]]);
    glow([[C + 9, 20], [C + 6, 30]]);
    p.set(C - 7, 26, VOLT[2]);
    p.set(C - 3, 26, VOLT[2]);
  }
  p.outline(OUT);
  return p;
}

/** Streckbank mit Winde, darauf der Letzte */
function rack(): Pix {
  const p = new Pix(104, 50);
  for (const x of [10, 88]) {
    beam(p, x, 22, x - 3, 50, 5);
    beam(p, x + 6, 22, x + 8, 50, 5);
  }
  beam(p, 4, 24, 100, 24, 6);
  beam(p, 14, 42, 92, 42, 3);
  for (const x of [8, 95]) {
    p.ball(x, 19, 5, 5, WOOD);
    p.disc(x, 19, 1.6, 1.6, IRON[4]);
    for (let k = 0; k < 4; k++) beam(p, x, 19, x + Math.cos(k * 1.57 + 0.5) * 11, 19 + Math.sin(k * 1.57 + 0.5) * 11, 2.2);
  }
  // der Gestreckte
  p.capsule(40, 16, 58, 16, 4.6, 4, RAG);
  p.capsule(58, 16, 84, 17, 2.6, 1.8, FLESH);
  p.capsule(58, 18, 84, 19, 2.6, 1.8, FLESH);
  p.capsule(38, 15, 18, 16, 2, 1.4, FLESH);
  drawSkull(p, 34, 6, { size: 14, yaw: -0.4, pitch: 0.6, R: FLESH });
  rope(p, 8, 18, 18, 16, 0);
  rope(p, 84, 18, 95, 18, 0);
  for (const [x, l] of [[46, 9], [52, 14], [60, 7]]) for (let j = 0; j < l; j++) p.set(x, 27 + j, GORE[2 - (j & 1)]);
  p.ball(52, 47, 11, 2.4, GORE);
  p.outline(OUT);
  return p;
}

/** Eiserne Jungfrau, offen: man sieht die Dornen und wer zuletzt darin stand */
function maiden(): Pix {
  const W = 66,
    H = 84;
  const m = new Relief(W, H);
  m.poly([[14, 18], [40, 18], [44, 46], [42, 82], [12, 82], [10, 46]], 12, 4).ball(27, 14, 11, 13, 14, 9);
  const p = new Pix(W, H);
  p.blit(m.carve(IRON, { seed: 2141, base: 0 }), 0, 0);
  // das Innere
  for (let y = 22; y < 79; y++) {
    const half = 11 - Math.abs(y - 46) * 0.07;
    for (let x = 27 - half; x < 27 + half; x++) p.set(x, y, (Math.floor(x) + y) % 9 === 0 ? GORE[1] : OUT);
  }
  for (let y = 27; y < 76; y += 7) for (const x of [18, 24, 30, 35]) p.line(x, y, x - 1, y + 3, IRON[5]);
  p.capsule(27, 40, 27, 56, 3.6, 3, BONE.slice(0, 5));
  for (let r = 0; r < 4; r++) p.rect(22, 40 + r * 3, 11, 1, BONE[4]);
  for (const s of [-1, 1]) p.capsule(27 + s * 2, 58, 27 + s * 4, 76, 1.8, 1.4, BONE);
  drawSkull(p, 27, 24, { size: 18, yaw: 0.2, pitch: 0.35 });
  // der Flügel, aufgeklappt, mit Dornen nach innen
  for (let y = 20; y < 82; y++) for (let x = 46; x < 62; x++) p.set(x, y + (x - 46) * 0.25, IRON[x === 46 ? 5 : x === 61 ? 1 : (x * 3 + y) % 13 === 0 ? 2 : 3]);
  for (let y = 27; y < 76; y += 7) for (const x of [50, 56]) p.line(x, y + 2, x - 5, y, IRON[5]);
  specks(p, 2142, 70, [...COPPER.slice(1, 4), GORE[2]]);
  p.outline(OUT);
  return p;
}

/** Glutbecken mit den Eisen darin */
function brazier(f: number): Pix {
  const p = new Pix(44, 60);
  const rng = mulberry32(2151 + f);
  for (const s of [-1, 1]) beam(p, 22 + s * 9, 34, 22 + s * 14, 60, 3, IRON);
  beam(p, 22, 38, 22, 58, 3, IRON);
  // Zungen, die ineinanderschlagen: außen dunkel, innen weiß
  const tongues = [[15, 13, 5], [28, 15, 5.4], [21.5, 21, 7]].map(([x, h, r]) => [x + (rng() - 0.5) * 3, h + (rng() - 0.5) * 6, r]);
  for (let ring = 0; ring < 4; ring++) {
    for (const [x, h, r] of tongues) {
      for (let j = 0; j < h * (1 - ring * 0.2); j++) {
        const t = j / (h * (1 - ring * 0.2));
        const half = r * (1 - ring * 0.23) * Math.pow(1 - t, 0.8) + 0.4,
          lean = Math.sin(j * 0.34 + f * 2.1 + x) * t * 2.6;
        for (let i = Math.ceil(x + lean - half); i < x + lean + half; i++) p.set(i, 29 - j, FIRE[ring]);
      }
    }
  }
  for (let y = 28; y < 40; y++) {
    const half = 15 - (y - 28) * 0.7;
    for (let x = 22 - half; x < 22 + half; x++) p.set(x, y, y < 31 ? FIRE[(Math.floor(x) + y + f) % 3] : IRON[clamp(4 - Math.floor(Math.abs(x - 17) / 5), 1, 5)]);
  }
  p.rect(6, 28, 33, 1, IRON[5]);
  for (const [x, a] of [[30, 0.5], [34, 0.8], [12, -0.6]]) beam(p, x, 29, x + Math.sin(a) * 18, 29 - Math.cos(a) * 18, 2, IRON);
  p.outline(OUT);
  return p;
}

/** Zellentür in der Mauer. kind 0: Hände greifen heraus; 1: verbogen, dahinter liegt noch etwas */
function cell(kind: number): Pix {
  const W = 40,
    H = 58;
  const p = new Pix(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const arch = y < 16 && Math.hypot(x + 0.5 - 20, y - 16) > 19.5;
      if (arch) continue;
      const in_ = x > 3 && x < W - 4 && !(y < 16 && Math.hypot(x + 0.5 - 20, y - 16) > 15.5);
      p.set(x, y, in_ ? OUT : STONE[x < 20 ? 4 : 2]);
    }
  }
  if (kind === 1) {
    p.ball(18, 52, 9, 4, RAG);
    drawSkull(p, 25, 42, { size: 15, yaw: 0.6, pitch: 0.4 });
    p.capsule(10, 50, 6, 56, 1.4, 1, BONE);
  } else {
    for (const [x, y] of [[15, 20], [23, 18]]) p.set(x, y, VOLT[1]), p.set(x + 3, y, VOLT[1]);
  }
  for (let k = 0; k < 6; k++) {
    const x = 6 + k * 5.4;
    const bent = kind === 1 && (k === 2 || k === 3) ? (k === 2 ? -3 : 3) : 0;
    for (let y = 2; y < H; y++) {
      const X = x + Math.sin((clamp(y - 14, 0, 34) / 34) * Math.PI) * bent;
      if (!p.has(Math.floor(X), y)) continue;
      p.set(X, y, IRON[5]);
      p.set(X + 1, y, IRON[2]);
    }
  }
  for (const y of [18, 40]) p.rect(4, y, 32, 2, IRON[4]), p.rect(4, y + 1, 32, 1, IRON[1]);
  if (kind === 0) {
    // zwei Arme zwischen den Stäben
    p.capsule(10, 30, 7, 44, 2, 1.6, FLESH);
    for (let k = 0; k < 4; k++) p.line(7, 45, 4 + k * 1.7, 50 - (k & 1), FLESH[4]);
    p.capsule(26, 26, 31, 38, 2, 1.6, FLESH);
    for (let k = 0; k < 4; k++) p.line(31, 39, 28.5 + k * 1.8, 44 + (k & 1), FLESH[4]);
  }
  specks(p, 2161 + kind, 20, COPPER.slice(1, 3));
  p.outline(OUT);
  return p;
}

/** Tote. kind 0: Ritter, an die Mauer gesunken; 1: einer liegt auf dem Gesicht; 2: Ertrunkene, vom Meer zusammengeschoben */
function corpse(kind: number): Pix {
  const p = new Pix([46, 62, 92][kind], [42, 20, 40][kind]);
  if (kind === 0) {
    p.capsule(24, 20, 22, 34, 6.4, 6.4, IRON);
    p.ball(24, 22, 7, 7.4, IRON);
    p.capsule(20, 36, 8, 30, 3, 2.6, IRON);
    p.capsule(8, 30, 3, 40, 2.6, 2.2, IRON);
    p.capsule(24, 37, 38, 39, 3.2, 2.4, IRON);
    p.capsule(17, 20, 12, 31, 2.4, 1.8, IRON);
    p.capsule(31, 20, 36, 32, 2.4, 1.8, RAG);
    p.ball(36, 34, 2, 2, FLESH);
    // Helm, vornüber
    p.ball(22, 10, 6, 6.6, IRON);
    p.rect(17, 10, 9, 2, OUT);
    p.rect(21, 4, 2, 12, IRON[5]);
    // der Speer, der ihn hält
    beam(p, 40, 0, 25, 25, 2.4);
    p.ball(25, 25, 2.6, 2.2, GORE);
    for (let j = 0; j < 12; j++) p.set(25 + (j >> 3), 26 + j, GORE[2 - (j & 1)]);
    p.ball(26, 40, 13, 2, GORE);
  } else if (kind === 1) {
    p.ball(28, 17, 24, 3, GORE);
    p.capsule(18, 12, 36, 12, 5, 4.4, RAG);
    p.capsule(36, 12, 52, 14, 3, 2.2, RAG);
    p.capsule(36, 14, 50, 17, 3, 2.2, RAG);
    p.ball(55, 14.6, 2.4, 2, WOOD);
    p.ball(12, 12, 4.6, 4.2, FLESH);
    p.capsule(9, 9, 14, 8, 2, 1.8, RAG.slice(0, 3));
    p.capsule(18, 15, 5, 17, 2, 1.5, FLESH);
    beam(p, 25, 0, 26, 12, 1.8, WOOD);
    p.rect(23, 0, 5, 3, SAIL[4]);
  } else {
    const rng = mulberry32(2171);
    for (let k = 0; k < 9; k++) {
      const x = 14 + rng() * 60,
        y = 35 - (1 - Math.abs(x - 46) / 46) * 18 * rng(),
        a = (rng() - 0.5) * 1.1,
        l = 10 + rng() * 5;
      const R = k % 3 === 0 ? RAG : k % 3 === 1 ? FLESH : ramp('#0f1418', '#1c2830', '#2c3e49', '#415763', '#5a727e');
      p.capsule(x - Math.cos(a) * l, y - Math.sin(a) * l * 0.5, x + Math.cos(a) * l * 0.4, y + Math.sin(a) * l * 0.3, 3.6, 4.4, R);
      p.capsule(x + Math.cos(a) * l * 0.4, y, x + Math.cos(a) * l * 1.2, y + 4 * Math.sin(k), 2.4, 1.6, FLESH);
    }
    for (const [x, y, w] of [[20, 20, -0.6], [44, 9, 0.2], [66, 18, 0.8]]) {
      p.ball(x, y + 6, 4.6, 5.2, FLESH);
      p.set(x - 2 + w, y + 6, OUT);
      p.set(x + 2 + w, y + 6, OUT);
      p.disc(x + w, y + 9.4, 1.3, 1.8, OUT);
      p.capsule(x - 3.6, y + 3, x + 3.6, y + 2.4, 1.8, 1.8, WEED.slice(0, 3));
      p.line(x - 4.6, y + 3, x - 5.4, y + 11, WEED[2]);
    }
    p.capsule(56, 14, 62, 2, 1.8, 1.4, FLESH);
    for (let k = 0; k < 4; k++) p.line(62, 2, 60 + k * 1.8, -1 + (k & 1), FLESH[4]);
    runs(p, 2172, 18, 6, 86, 8, 40, WEED);
  }
  p.outline(OUT);
  return p;
}

/** In Segeltuch genäht: so liegen sie in der Kapelle */
function shroud(): Pix {
  const p = new Pix(66, 20);
  p.capsule(10, 11, 30, 11, 6, 7.4, SAIL);
  p.capsule(30, 11, 58, 13, 7.4, 4, SAIL);
  for (const x of [15, 26, 38, 49]) {
    for (let y = 2; y < 19; y++) if (p.has(x, y)) p.set(x, y, ROPE[y & 1 ? 3 : 1]);
  }
  p.ball(30, 13, 5, 3, GORE);
  p.outline(OUT);
  return p;
}

/** Hellebarden im Ständer, eine Lücke, ein Helm darunter */
function halberds(): Pix {
  const p = new Pix(68, 72);
  for (const [x, a, l] of [[10, 0, 4], [21, 0.02, 0], [43, -0.02, 2], [56, 0.05, 6]]) {
    beam(p, x + a * 60, l + 8, x, 71, 2.6);
    const X = Math.round(x + a * 60);
    p.tri(X - 1, l + 9, X + 1, l + 9, X, l, IRON[5]);
    p.tri(X + 1, l + 10, X + 9, l + 7, X + 8, l + 20, IRON[4]);
    p.tri(X + 1, l + 10, X + 8, l + 20, X + 1, l + 19, IRON[3]);
    p.tri(X - 1, l + 12, X - 6, l + 15, X - 1, l + 17, IRON[4]);
  }
  beam(p, 2, 34, 66, 34, 5);
  beam(p, 2, 60, 66, 60, 5);
  drawSkull(p, 33, 24, { size: 15, yaw: 0.3, pitch: 0.15 });
  p.capsule(27, 27, 39, 27, 1.6, 1.6, IRON);
  specks(p, 2181, 30, COPPER.slice(1, 4));
  p.outline(OUT);
  return p;
}

/** Köpfe auf Spießen */
function pikes(): Pix {
  const p = new Pix(50, 74);
  for (const [x, y, k] of [[11, 12, 0], [26, 2, 1], [40, 18, 2]]) {
    beam(p, x, y + 8, x + (k - 1) * 2, 74, 2.8);
    p.tri(x - 2, y + 4, x + 2, y + 4, x, y - 3, IRON[4]);
    if (k === 1) {
      p.ball(x, y + 11, 5, 6, FLESH);
      p.rect(x - 3, y + 9, 2, 2, OUT);
      p.rect(x + 1, y + 9, 2, 2, OUT);
      p.disc(x, y + 14, 1.8, 2, OUT);
      p.capsule(x - 4, y + 6, x + 4, y + 6, 2, 2, RAG.slice(0, 3));
      for (let j = 0; j < 9; j++) p.set(x + 1, y + 17 + j, GORE[2 - (j & 1)]);
    } else drawSkull(p, x, y + 1, { size: 17, yaw: k ? 0.6 : -0.5, pitch: 0.15 });
  }
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Galgenfeld

/** Vom Blitz gespaltener Baum: im Riss glüht es noch, und einer hängt daran */
function tree(): Pix {
  const W = 176,
    H = 140,
    C = 82;
  const p = new Pix(W, H);
  const rng = mulberry32(2191);
  const limb = (x: number, y: number, a: number, len: number, r: number, depth: number): void => {
    const b = a + (rng() - 0.5) * 0.7;
    const mx = x + Math.cos(a) * len * 0.55,
      my = y + Math.sin(a) * len * 0.55;
    const ex = mx + Math.cos(b) * len * 0.5,
      ey = my + Math.sin(b) * len * 0.5;
    p.capsule(x, y, mx, my, r, r * 0.84, BARK, 0.4);
    p.capsule(mx, my, ex, ey, r * 0.84, Math.max(0.6, r * 0.6), BARK, 0.4);
    if (depth <= 0 || r < 0.7) return;
    for (let k = 0; k < 2; k++) {
      let q = b + (k ? 1 : -1) * (0.42 + rng() * 0.4);
      // alles ist nach Osten gekämmt: hier weht es immer vom Meer
      q = q * 0.86 - 0.28;
      if (Math.sin(q) > -0.05) q = Math.atan2(-0.08, Math.cos(q));
      limb(ex, ey, q, len * (0.68 + rng() * 0.14), r * 0.62, depth - 1);
    }
  };
  for (const s of [-1, 1]) p.capsule(C, H - 6, C + s * 19, H - 1, 5, 1.2, BARK, 0.4);
  // zwei Hälften, auseinandergerissen
  limb(C - 4, H - 4, -2.0, 36, 6.6, 5);
  limb(C + 3, H - 4, -1.16, 42, 7, 5);
  // Borke: kurze Risse längs des Stamms
  for (let k = 0; k < 420; k++) {
    const x = Math.floor(rng() * W),
      y = Math.floor(H * 0.3 + rng() * H * 0.7);
    if (p.has(x - 2, y) && p.has(x + 2, y)) p.rect(x, y, 1, 2 + Math.floor(rng() * 3), BARK[rng() < 0.35 ? 4 : rng() < 0.5 ? 1 : 2]);
  }
  // der Brandkanal
  let x = C,
    y = H - 4;
  for (let k = 0; k < 44; k++) {
    p.disc(x, y, 2.4 - k * 0.03, 1.6, CHAR[0]);
    if (k % 7 < 5) p.set(x, y, VOLT[k % 5 === 0 ? 2 : k % 3 ? 1 : 0]);
    y -= 1;
    x += (rng() - 0.5) * 1.6 + (k > 24 ? 0.4 : 0);
  }
  p.outline(OUT);
  rope(p, C + 34, 62, C + 34, 82, 0);
  hanged(p, C + 34, 82, 0.05, 3);
  return p;
}

/** Was vom Westgiebel der Kapelle steht: ein geborstener Bogen mit leerem Maßwerk */
function tracery(): Pix {
  const W = 128,
    H = 92,
    C = W / 2;
  const m = new Relief(W, H);
  m.each(0, 0, W, H, (x, y, h) => {
    const u = Math.abs(x - C),
      v = H - y;
    // Bogenlauf
    const r = Math.hypot(u, v - 14);
    const ring = r > 40 && r < 52 && v > 8;
    const leg = v <= 14 && u > 40 && u < 60;
    // Maßwerk: ein Rad aus sechs Speichen
    const q = Math.hypot(x - C, v - 34);
    const a = Math.atan2(v - 34, x - C);
    const spoke = q < 26 && Math.abs(Math.sin(a * 3)) * q < 1.9;
    const hub = q < 6 || (q > 22 && q < 26);
    const stem = v < 12 && Math.abs(u - 14) < 2.4;
    // rechts oben ist alles herausgebrochen
    if (x > C + 8 && y < 44 + ((x * 7) % 9) && x < C + 62 - y * 0.2) return h;
    if (ring) return Math.max(h, 13 - Math.abs(r - 46) * 0.8);
    if (leg) return Math.max(h, 12);
    if (spoke || hub || stem) return Math.max(h, 8);
    return h;
  });
  const p = new Pix(W, H);
  p.blit(m.carve(ramp('#12171c', '#252d34', '#3f4a51', '#5d6a70', '#808d90', '#aab4b2'), { seed: 2201, base: 0.2 }), 0, 0);
  runs(p, 2202, 18, 8, W - 8, 30, H, WEED.slice(0, 3));
  p.outline(OUT);
  return p;
}

/** Tür des Leuchtturms: mit Brettern vernagelt, davor einer angeschlagen */
function door(): Pix {
  const W = 68,
    H = 84,
    C = W / 2;
  const p = new Pix(W, H);
  const A = ramp('#0c1013', '#191f25', '#29323a', '#36414a');
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const r = y < 34 ? Math.hypot(x + 0.5 - C, y - 34) : Math.abs(x + 0.5 - C);
      if (r > 33.5) continue;
      if (r > 27) {
        // Quader mit Fugen; dunkel, denn das Leuchtfeuer steht darüber
        const along = (y < 34 ? Math.atan2(y - 34, Math.abs(x + 0.5 - C)) * 30 : y - 34) + 60;
        const edge = r > 32 ? 1 : r < 28.4 ? 0 : 2 + (Math.floor(along / 8) % 2);
        p.set(x, y, A[along % 8 < 1 ? 0 : edge - ((x * 7 + y * 11) % 13 === 0 ? 1 : 0)] ?? A[0]);
      }
      else if (r > 25.6) p.set(x, y, A[0]);
      else p.set(x, y, WOOD[(x % 9 === 0 ? 0 : 2) + ((x * 5 + y * 3) % 17 === 0 ? 1 : 0)]);
    }
  }
  for (const y of [30, 66]) p.rect(9, y, 50, 3, IRON[2]), p.rect(9, y, 50, 1, IRON[3]);
  beam(p, 5, 26, 63, 46, 7);
  beam(p, 63, 50, 6, 62, 7);
  // die Arme ausgebreitet, ein Nagel durch jede Hand
  p.capsule(C, 34, C, 54, 5.4, 4.6, RAG);
  for (const s of [-1, 1]) {
    p.capsule(C + s * 5, 34, C + s * 15, 28, 2.4, 2, RAG);
    p.capsule(C + s * 15, 28, C + s * 24, 24, 1.8, 1.5, FLESH);
    p.set(C + s * 24, 24, IRON[5]);
    for (let j = 0; j < 7; j++) p.set(C + s * 24, 26 + j, GORE[2 - (j & 1)]);
    p.capsule(C + s * 2.4, 55, C + s * 3, 68, 2.6, 2, RAG);
    p.capsule(C + s * 3, 68, C + s * 2, 77, 1.7, 1.4, FLESH);
  }
  drawSkull(p, C - 2, 19, { size: 16, yaw: -0.3, pitch: 0.55, R: FLESH });
  p.outline(OUT);
  return p;
}

/** Bogenlauf unter dem Sturz einer Arkade: zwei Schritte breit, im Schlussstein ein Schädel */
function arcade(): Pix {
  const W = 64,
    H = 34;
  const p = new Pix(W, H);
  const rng = mulberry32(2211);
  for (let x = 0; x < W; x++) {
    const u = Math.abs(x + 0.5 - 32) / 32;
    // gedrückter Spitzbogen
    const low = 6 + 25 * Math.pow(u, 2.6) + 4 * u;
    for (let y = 0; y < low; y++) {
      const e = low - y;
      const joint = Math.floor((Math.atan2(y - 40, x - 32) + 4) * 7.4) !== Math.floor((Math.atan2(y - 40, x - 31) + 4) * 7.4);
      let i = e < 1.6 ? (x < 32 ? 1 : 5) : e < 5 ? (joint ? 0 : x < 32 ? 4 : 3) : e < 6.4 ? 0 : 2 + (rng() < 0.2 ? 1 : 0);
      if (rng() < 0.07) i--;
      p.set(x, y, STONE[clamp(i, 0, 6)]);
    }
  }
  drawSkull(p, 32, 1, { size: 15, pitch: 0.2, R: STONE.slice(1) });
  runs(p, 2212, 7, 2, 62, 4, H, WEED.slice(0, 3));
  p.outline(OUT);
  return p;
}

/** Strandhafer und totes Kraut, vom Wind nach Osten gelegt */
function sedge(kind: number): Pix {
  const p = new Pix(38, 30);
  const rng = mulberry32(2221 + kind);
  const R = kind ? ramp('#11181a', '#1f2b2b', '#36463f', '#566455', '#7f8769') : ramp('#15161a', '#292b2b', '#46473d', '#69674e', '#928b66');
  for (let k = 0; k < 17; k++) {
    const x0 = 8 + rng() * 14,
      l = 12 + rng() * 14,
      bend = 5 + rng() * 11;
    for (let j = 0; j <= l; j++) {
      const t = j / l;
      p.set(x0 + bend * t * t + (rng() < 0.1 ? 1 : 0), 29 - j * (1 - t * 0.16), R[clamp(Math.floor(t * 3.4) + (k & 1), 0, 4)]);
    }
  }
  return p;
}

/** Brandmal eines Einschlags: verästelte Rinnen im Stein, in den tiefsten glimmt es */
function scorch(): Pix {
  const N = 72,
    C = N / 2;
  const p = new Pix(N, N);
  const rng = mulberry32(2231);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - C, y - C);
      if (d < 13 && rng() > (d - 5) / 10) p.set(x, y, CHAR[rng() < 0.3 ? 1 : 0]);
    }
  }
  const branch = (x: number, y: number, a: number, l: number, depth: number): void => {
    for (let k = 0; k < l; k++) {
      p.set(x, y, depth > 2 && k % 5 < 3 && k < l * 0.7 ? VOLT[0] : CHAR[depth > 1 ? 0 : 1]);
      if (depth > 2) p.set(x + 1, y, CHAR[0]);
      a += (rng() - 0.5) * 0.7;
      x += Math.cos(a);
      y += Math.sin(a);
      if (Math.hypot(x - C, y - C) > C - 2) return;
    }
    if (depth <= 0) return;
    branch(x, y, a - 0.5 - rng() * 0.4, l * 0.72, depth - 1);
    branch(x, y, a + 0.5 + rng() * 0.4, l * 0.72, depth - 1);
  };
  for (let k = 0; k < 5; k++) branch(C, C, (k / 5) * Math.PI * 2 + rng() * 0.6, 11 + rng() * 5, 3);
  return p;
}

let made: Record<string, Pix> | null = null;

/** Alle Bilder der Kulisse – gemalt, wenn man die Arena zum ersten Mal betritt */
export const sturmSprites = (): Record<string, Pix> => (made ??= paintAll());

function paintAll(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  s.st_laterne = lantern();
  s.st_tor = door();
  s.st_baum = tree();
  s.st_mast = mast();
  s.st_spriet = bowsprit();
  s.st_galion = figurehead();
  s.st_anker = anchor();
  s.st_netz = net();
  s.st_poller = bollard();
  s.st_rad = wheel();
  s.st_streckbank = rack();
  s.st_jungfrau = maiden();
  s.st_leichentuch = shroud();
  s.st_hellebarden = halberds();
  s.st_spiesse = pikes();
  s.st_masswerk = tracery();
  s.st_bogen = arcade();
  s.st_brandmal = scorch();
  for (let k = 0; k < 2; k++) {
    s['st_waechter' + k] = guardian(k);
    s['st_kanone' + k] = cannon(k);
    s['st_fracht' + k] = cargo(k);
    s['st_tang' + k] = kelp(k);
    s['st_fels' + k] = rocks(k);
    s['st_zelle' + k] = cell(k);
    s['st_halm' + k] = sedge(k);
    for (let f = 0; f < 3; f++) s[`st_opfer${'ab'[k]}${f}`] = burnt(k, f);
  }
  for (let k = 0; k < 3; k++) s['st_toter' + k] = corpse(k);
  for (let f = 0; f < 3; f++) {
    s['st_elmsfeuer' + f] = elmsfeuer(f);
    s['st_glut' + f] = brazier(f);
  }
  for (let f = 0; f < 4; f++) s['st_banner' + f] = banner(f);
  for (let f = 0; f < 3; f++) s['st_galgen' + f] = gallows(f);
  // Glocke und Käfig pendeln: hin, Mitte, her, Mitte – die Mitte ist beide Male dasselbe Bild
  const swing = (name: string, draw: (f: number) => Pix): void => {
    const mid = draw(1);
    [draw(0), mid, draw(2), mid].forEach((p, f) => (s[name + f] = p));
  };
  swing('st_glocke', bell);
  swing('st_kaefig', cage);
  // fünf Bilder Gischt, dann lange nichts
  const calm = new Pix(1, 1);
  for (let f = 0; f < GISCHT; f++) s['st_gischt' + f] = f < 5 ? spray(f) : calm;
  return s;
}

/** So viele Bilder hat eine Welle samt der Pause danach */
export const GISCHT = 20;
