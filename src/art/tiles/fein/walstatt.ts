// Die Walstatt (Arena 10), alle Kacheln gleich in fein: schwarzer Strand mit Gezeitentümpeln und Salz, Schiffsplanken und geteerte Bretterwände,
// die Klippen, der Leib des Leviathans – Haut, Fleisch, Bein – und der weiße Granit des Leuchtturms.
import { Pix, emi, ramp, type Col } from '../../../gfx/pix';
import { clamp, mulberry32 } from '../../../core/util';
import { IRON, tileNoise } from '../common';
import { T, WET } from '../ids';
import { fund } from './boden';
import { FEIN, dunkler, schein, type Fein } from './werk';

const SAND = ramp('#0b0f11', '#151b1e', '#222b2e', '#323d40', '#475455', '#66736c');
const SALZ = ramp('#2c3633', '#4c5954', '#74817a', '#a0ac9f', '#c8d1c0', '#eaefde');
const PFANNE = ramp('#161d1c', '#2c3734', '#46534e', '#63726a', '#86948a', '#b4bfb0');
const KLIPPE = ramp('#070a0d', '#10161a', '#1b2429', '#2a363c', '#3f4e54', '#5c6e72');
const TANG = ramp('#0b0f09', '#171d0f', '#272d16', '#3b3f20', '#56572e');
const PLANKE = ramp('#0f0e0d', '#1f1d1a', '#34302a', '#4c463c', '#686050', '#877d69');
const RUMPF = ramp('#080706', '#130f0c', '#211a14', '#33291f', '#4a3d2e', '#665641');
/** Pfähle: von Salz gegerbt, grauer als die Rümpfe */
const PFAHL = ramp('#0b0c0b', '#1a1a17', '#2e2d27', '#464439', '#615d4e', '#7d7866');
const TEER = ramp('#060607', '#0f0f11', '#1a1b1d', '#282a2c', '#3a3d3e', '#525654');
const FLEISCH = ramp('#120b10', '#271822', '#422a34', '#604149', '#825c5c', '#a88278');
const FETT = ramp('#2a2119', '#51412e', '#7e6a4b', '#a9936a', '#cdba8c', '#e6d9b0');
const HAUT = ramp('#06080a', '#0d1215', '#171e23', '#242e34', '#364349', '#4f5f63');
const BEIN = ramp('#1b1711', '#3a3225', '#645941', '#908362', '#bbae86', '#dfd6b2');
const GRANIT = ramp('#111719', '#232b2e', '#3b4648', '#5a6766', '#7f8b86', '#a9b3a7');
const ROST = ramp('#160c08', '#32180d', '#582c14', '#85481f', '#b0692f');
const GALLE = ramp('#0a0d06', '#151a08', '#262c0c', '#3f4312');
const NACHT = ramp('#04090b', '#071013', '#0b191d', '#11262b');
const FEUER = [emi('#8a3c08'), emi('#d0761a'), emi('#f5ab3c'), emi('#ffdc86'), emi('#fff4cc')];

/** Jeder Punkt der Kachel: Stufe auf einer Rampe (gebrochene Stufen werden gerastert) */
function feld(R: Col[], fn: (x: number, y: number, u: number, v: number) => number, p = new Pix(FEIN, FEIN)): Pix {
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const s = fn(x, y, (x + 0.5) / FEIN, (y + 0.5) / FEIN);
    p.set(x, y, R[clamp(Math.floor(s + (((x * 3 + y * 5) & 7) / 7 - 0.5) * 0.35 + 0.5), 0, R.length - 1)]);
  }
  return p;
}
const wickel = (a: number): number => ((a % FEIN) + FEIN) % FEIN;
/** Nachbarschaft wie Kiesel oder Schollen, nahtlos: Abstand zum nächsten und zum zweitnächsten Kern (Punkte), und welcher es ist */
function voronoi(seed: number, n: number): (x: number, y: number) => { a: number; b: number; k: number; dx: number; dy: number } {
  const rng = mulberry32(seed);
  const s = FEIN / n;
  const K = Array.from({ length: n * n }, (_, i): [number, number] => [((i % n) + 0.15 + 0.7 * rng()) * s, (Math.floor(i / n) + 0.15 + 0.7 * rng()) * s]);
  return (x, y) => {
    let a = 99, b = 99, k = 0, dx = 0, dy = 0;
    for (let i = 0; i < K.length; i++) {
      const ex = wickel(x - K[i][0] + FEIN / 2) - FEIN / 2,
        ey = wickel(y - K[i][1] + FEIN / 2) - FEIN / 2;
      const d = Math.hypot(ex, ey);
      if (d < a) (b = a), (a = d), (k = i), (dx = ex), (dy = ey);
      else if (d < b) b = d;
    }
    return { a, b, k, dx, dy };
  };
}
/** Die Farbe eines Punkts, je Kanal malgenommen */
const mul = (p: Pix, x: number, y: number, r: number, g: number, b: number): Col => {
  const i = (y * p.w + x) * 4;
  return (Math.round(p.d[i] * r) << 16) | (Math.round(p.d[i + 1] * g) << 8) | Math.round(p.d[i + 2] * b);
};
const nass = (p: Pix, x: number, y: number): void => void (p.d[(y * p.w + x) * 4 + 3] = WET);
/** Ein Punkt, der über den Rand hinaus auf der anderen Seite weitergeht */
const tupf = (p: Pix, x: number, y: number, c: Col): void => p.set(wickel(Math.floor(x)), wickel(Math.floor(y)), c);

// ---------------------------------------------------------------- Strand

/** Schwarzer Sand: der Wind hat ihn in Rippeln gelegt; Muschelsplitter, Salzkörner */
function sand(seed: number, rippel = 1): Pix {
  // (die Rippeln sind auf jeder Sandkachel dieselben: so laufen sie über die Zellen hinweg weiter)
  const w = tileNoise(3201, 3, 3),
    g = tileNoise(seed + 1, 32, 32),
    h = tileNoise(3203, 5, 5);
  const p = feld(SAND, (_x, _y, u, v) => {
    const r = Math.sin((v * 7 + (w(u, v) - 0.5) * 1.7 + 0.25 * Math.sin(u * Math.PI * 2)) * Math.PI * 2);
    return 1.7 + r * 0.75 * rippel * (0.4 + h(u, v)) + (g(u, v) - 0.5) * 1.5 + (h(u, v) - 0.5) * 0.9;
  });
  const rng = mulberry32(seed + 3);
  for (let i = 0; i < 16; i++) tupf(p, rng() * 64, rng() * 64, rng() < 0.6 ? SALZ[1] : SALZ[2]);
  for (let i = 0; i < 3; i++) {
    // eine Muschelhälfte: Fächer aus fünf Punkten
    const x = rng() * 64,
      y = rng() * 64,
      c = rng() < 0.5 ? BEIN : SALZ;
    for (const [dx, dy, k] of [[0, 0, 3], [1, 0, 4], [2, 0, 3], [0, 1, 2], [1, 1, 3], [2, 1, 2], [1, 2, 1]]) tupf(p, x + dx, y + dy, c[k]);
    tupf(p, x + 3, y + 2, SAND[0]);
    tupf(p, x + 2, y + 3, SAND[0]);
  }
  return p;
}

/** Tümpel nach den nassen Ecken: innen steht Wasser, um den Rand hat es Salz abgelegt */
function tuempel(bits: number, boden: Pix, R: Col[], kruste: Col[], saat: number): Pix {
  const p = boden;
  const rim = tileNoise(saat, 5, 5),
    fine = tileNoise(saat + 1, 13, 13),
    tief = tileNoise(saat + 2, 4, 4);
  const c = [bits & 1, (bits >> 1) & 1, (bits >> 2) & 1, (bits >> 3) & 1];
  const ease = (t: number): number => t * t * (3 - 2 * t);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const u = (x + 0.5) / FEIN,
      v = (y + 0.5) / FEIN,
      eu = ease(u),
      ev = ease(v);
    const w = (c[0] * (1 - eu) + c[1] * eu) * (1 - ev) + (c[2] * (1 - eu) + c[3] * eu) * ev + (rim(u, v) - 0.5) * 0.5 + (fine(u, v) - 0.5) * 0.14;
    if (w < 0.3 || !bits) continue;
    if (bits !== 15 && w < 0.44) {
      p.set(x, y, mul(p, x, y, 0.62, 0.68, 0.72));
      continue;
    }
    if (bits !== 15 && w < 0.5) {
      p.set(x, y, kruste[clamp(Math.floor((w - 0.44) * 50 + fine(v, u) * 2), 0, kruste.length - 1)]);
      continue;
    }
    p.set(x, y, R[clamp(Math.floor(3.2 - (w - 0.5) * 5 + tief(u, v) * 1.4), 0, R.length - 1)]);
    nass(p, x, y);
  }
  return p;
}

/** Kiesel, vom Meer rund geschliffen */
function kies(seed: number): Pix {
  const V = voronoi(seed, 7),
    g = tileNoise(seed + 1, 32, 32);
  return feld(KLIPPE, (x, y, u, v) => {
    const q = V(x + 0.5, y + 0.5);
    const rand = q.b - q.a;
    if (rand < 1.1) return 0;
    return 1.5 + ((q.k * 37) % 7) * 0.22 + (rand < 2.4 ? -0.5 : 0) + (-q.dx - q.dy) * 0.16 + (g(u, v) - 0.5) * 0.7;
  });
}

/** Salzpfanne: Schollen, an deren Rändern das Salz sich aufgeschoben hat */
function salz(seed: number): Pix {
  const V = voronoi(seed, 4),
    g = tileNoise(seed + 1, 32, 32),
    n = tileNoise(seed + 2, 6, 6),
    w = tileNoise(seed + 3, 9, 9);
  return feld(PFANNE, (x, y, u, v) => {
    const q = V(x + (w(u, v) - 0.5) * 7, y + (w(v, u) - 0.5) * 7);
    const rand = q.b - q.a;
    if (rand < 0.9) return 0.2;
    if (rand < 3.4) return 4.4 - (q.dx + q.dy > 0 ? 1.4 : 0) + (g(u, v) - 0.5);
    return 1.9 + n(u, v) * 1.3 + (g(u, v) - 0.5) * 0.9 - (rand < 5 ? 0.5 : 0);
  });
}

/** Der Rand der Pfanne nach den Ecken, die darin liegen: das Salz franst in den Sand aus, davor eine aufgeschobene Kante */
function salzrand(bits: number): Pix {
  const p = sand(3201 + (bits % 3) * 11, 0.8),
    s = salz(3301 + (bits & 1) * 7);
  const rim = tileNoise(3311, 6, 6),
    fine = tileNoise(3312, 16, 16);
  const c = [bits & 1, (bits >> 1) & 1, (bits >> 2) & 1, (bits >> 3) & 1];
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const u = (x + 0.5) / FEIN,
      v = (y + 0.5) / FEIN;
    const w = (c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[2] * (1 - u) + c[3] * u) * v + (rim(u, v) - 0.5) * 0.62 + (fine(u, v) - 0.5) * 0.4;
    if (w > 0.5) p.set(x, y, w < 0.58 ? PFANNE[4] : mul(s, x, y, 1, 1, 1));
    else if (w > 0.42) p.set(x, y, SAND[0]);
    // davor liegt es nur noch in Flocken
    else if (w > 0.2 && fine(v, u) > 0.68) p.set(x, y, PFANNE[2]);
  }
  return p;
}

/** Salzpfanne am Altar: der Kreis ist hineingetreten, was darin steht, ist trübes Seelicht */
function rune(): Pix {
  const p = salz(3301);
  const G = [emi('#2a5a2e'), emi('#7fae48'), emi('#d8f59a')];
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const X = x - 31.5,
      Y = y - 31.5,
      d = Math.hypot(X, Y),
      a = Math.atan2(Y, X);
    if (Math.abs(d - 25) < 1.6 || (Math.abs(d - 18) < 0.9 && Math.floor(a * 6) & 1)) p.set(x, y, G[(x * 7 + y * 3) % 5 ? 1 : 0]);
    // ein Auge mit senkrechtem Schlitz
    const lid = Math.abs(Y) - (9 - (X * X) / 22);
    if (Math.abs(lid) < 1.1 && Math.abs(X) < 14) p.set(x, y, G[1]);
    if (Math.abs(X) < 1.4 - Math.abs(Y) * 0.1 && Math.abs(Y) < 7) p.set(x, y, G[2]);
  }
  return p;
}

/** Tang: Bänder mit Blasen, hingeworfen, wo die letzte Welle sie ließ */
function tang(seed: number): Pix {
  const p = sand(seed, 0.5);
  const rng = mulberry32(seed + 9);
  for (let k = 0; k < 11; k++) {
    let x = rng() * 64,
      y = rng() * 64,
      a = rng() * 6.283;
    const n = 26 + rng() * 34,
      t = rng() < 0.5 ? 1 : 0;
    for (let i = 0; i < n; i++) {
      a += (rng() - 0.5) * 0.5 + 0.03;
      x += Math.cos(a);
      y += Math.sin(a);
      const wide = i > n - 4 ? 0 : 1;
      dunkler(p, wickel(Math.floor(x + 1)), wickel(Math.floor(y + 2)), 0.6);
      for (let j = 0; j <= wide; j++) tupf(p, x + j * Math.sin(a), y - j * Math.cos(a), TANG[1 + t + (j ? 1 : 0) + (i % 9 === 4 ? 1 : 0)]);
      if (i % 11 === 5) for (const [dx, dy, c] of [[0, 0, 4], [1, 0, 3], [0, 1, 3], [1, 1, 2]]) tupf(p, x + dx + 1.5, y + dy, TANG[c]);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Holz

/** Bretter der Länge nach; wo sie enden, sitzen Nägel. blut: so viel davon ist eingezogen */
function deck(seed: number, blut = 0): Pix {
  const g = tileNoise(seed, 3, 32),
    f = tileNoise(seed + 1, 6, 64),
    n = tileNoise(seed + 2, 4, 4);
  const B = 13;
  const p = feld(PLANKE, (x, y, u, v) => {
    const b = Math.floor((y * 5) / FEIN),
      ly = y - Math.floor((b * FEIN) / 5);
    const stoss = wickel(x + b * 23 + seed * 7);
    if (ly === 0 || ly >= B - 1) return 0.2;
    if (stoss === 0) return 0;
    return 2 + ((b * 7 + seed) % 3) * 0.35 + (f(u, v) - 0.5) * 2 + (g(u, v) - 0.5) * 1.2 + (ly === 1 ? 0.8 : ly === B - 2 ? -0.5 : 0);
  });
  for (let b = 0; b < 5; b++) for (const dx of [3, 61]) for (const dy of [3, 9]) {
    const x = wickel(dx - b * 23 - seed * 7),
      y = Math.floor((b * FEIN) / 5) + dy;
    p.set(x, y, ROST[2]);
    p.set(x + 1, y + 1, PLANKE[0]);
  }
  if (blut) for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const k = n((x + 0.5) / FEIN, (y + 0.5) / FEIN) + 0.12 * f((x + 0.5) / FEIN, (y + 0.5) / FEIN);
    if (k > 1 - blut * 0.5) p.set(x, y, mul(p, x, y, 0.52, 0.3, 0.28));
    else if (k > 0.96 - blut * 0.5) p.set(x, y, mul(p, x, y, 0.72, 0.5, 0.46));
  }
  return p;
}

/** Bordwand: Planken, kalfatert; Rost läuft aus den Nägeln. fuss: unten sitzen Seepocken und Tang */
function rumpf(seed: number, fuss = false): Pix {
  const f = tileNoise(seed, 5, 64),
    n = tileNoise(seed + 1, 4, 6);
  const p = feld(RUMPF, (x, y, u, v) => {
    const b = y >> 4,
      ly = y & 15,
      stoss = wickel(x + b * 29 + seed * 5);
    if (ly === 0) return 0;
    if (ly === 15) return 0.8;
    if (stoss === 0) return 0.2;
    return 2.1 + ((b * 5 + seed) % 3) * 0.3 + (f(u, v) - 0.5) * 2 + (n(u, v) - 0.5) * 1.4 + (ly === 1 ? 1 : ly > 12 ? -0.6 : 0);
  });
  const rng = mulberry32(seed + 4);
  for (let b = 0; b < 4; b++) for (const dx of [4, 60]) {
    const x = wickel(dx - b * 29 - seed * 5),
      y = b * 16 + 7;
    for (let i = 0, l = 4 + rng() * 14; i < l; i++) if (rng() < 0.85) tupf(p, x, y + i, ROST[i < 3 ? 2 : 1]);
    p.rect(x, y - 1, 2, 2, ROST[3]);
    p.set(x, y - 1, ROST[4]);
  }
  if (fuss) pocken(p, seed + 5, (_x, y) => (y > 24 ? ((y - 24) / 40) ** 1.5 * 0.9 : 0), PFANNE);
  return p;
}

/** Seepocken: kleine Krater, dicht an dicht, wo dichte(x, y) es sagt */
function pocken(p: Pix, seed: number, dichte: (x: number, y: number) => number, R: Col[] = SALZ): Pix {
  const rng = mulberry32(seed);
  for (let i = 0; i < 300; i++) {
    const x = Math.floor(rng() * 64),
      y = Math.floor(rng() * 62);
    if (rng() > dichte(x, y) * 0.8) continue;
    const r = rng() < 0.4 ? 2 : 1;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy);
      if (d > r + 0.4 || y + dy < 0 || y + dy > 63) continue;
      tupf(p, x + dx, y + dy, d < 0.8 && r > 1 ? R[0] : R[clamp(2 - Math.sign(dx + dy) + (r > 1 ? 0 : -1), 0, 4)]);
    }
    if (y + r + 1 < 64) dunkler(p, x, y + r + 1, 0.5);
  }
  return p;
}

/** Von innen: Planken, davor die Spanten */
function innen(): Pix {
  const p = rumpf(3411);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) p.set(x, y, mul(p, x, y, 0.8, 0.78, 0.76));
  const f = tileNoise(3412, 32, 3);
  for (const x0 of [10, 42]) for (let y = 0; y < FEIN; y++) {
    for (let i = 0; i < 11; i++) p.set(x0 + i, y, RUMPF[clamp(Math.round([1, 4, 4, 3, 3, 3, 3, 2, 2, 1, 0][i] + (f((x0 + i) / 64, y / 64) - 0.5) * 2), 0, 5)]);
    dunkler(p, x0 + 11, y, 0.4);
    dunkler(p, x0 + 12, y, 0.55);
    dunkler(p, x0 + 13, y, 0.75);
    if (y % 16 === 8) for (const i of [3, 7]) p.rect(x0 + i, y, 2, 2, ROST[2]);
  }
  return p;
}

/** Balken unter einer Decke (quer) */
function balken(): Pix {
  const p = deck(3421);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) p.set(x, y, mul(p, x, y, 0.55, 0.52, 0.5));
  const f = tileNoise(3422, 4, 64);
  for (let y = 24; y < 40; y++) for (let x = 0; x < FEIN; x++) p.set(x, y, RUMPF[clamp(Math.round((y < 26 ? 4 : y > 37 ? 1 : 3) + (f(x / 64, y / 64) - 0.5) * 2), 0, 5)]);
  for (let x = 0; x < FEIN; x++) for (let i = 0; i < 4; i++) dunkler(p, x, 40 + i, 0.4 + i * 0.14);
  return p;
}

/** Pfosten, senkrecht gemasert, mit Eisenbändern */
function pfosten(): Pix {
  const f = tileNoise(3431, 32, 3),
    g = tileNoise(3432, 6, 6);
  const p = feld(PFAHL, (x, _y, u, v) => 2.7 - Math.abs((x % 32) - 13) * 0.11 + (f(u, v) - 0.5) * 2.4 + (g(u, v) - 0.5) * 0.8 + (x % 32 === 0 ? -3 : 0));
  for (const y0 of [8]) for (let y = y0; y < y0 + 7; y++) for (let x = 0; x < FEIN; x++) p.set(x, y, y === y0 + 6 ? RUMPF[0] : g((x + 0.5) / 64, y / 64) > 0.56 ? ROST[y === y0 ? 2 : 1] : TEER[y === y0 ? 4 : 3]);
  return p;
}

/** Tranburg: überlappende Bretter, geteert, vom Salz gebleicht */
function bretter(seed: number): Pix {
  const f = tileNoise(seed, 4, 64),
    n = tileNoise(seed + 1, 5, 5);
  const p = feld(TEER, (x, y, u, v) => {
    const b = Math.floor(y / 12.8),
      ly = y - Math.floor(b * 12.8);
    const stoss = wickel(x + b * 27 + seed * 3);
    if (ly === 0) return 4.2 + (f(u, v) - 0.5);
    if (ly >= 11) return 0;
    if (stoss === 0) return 0.3;
    return 2.6 - ly * 0.1 + (f(u, v) - 0.5) * 2 + (n(u, v) - 0.5) * 1.6;
  });
  const rng = mulberry32(seed + 2);
  for (let i = 0; i < 5; i++) {
    // Salz läuft in Fahnen herab
    const x = rng() * 64;
    for (let y = rng() * 30, l = y + 8 + rng() * 22; y < l; y++) if (rng() < 0.55) tupf(p, x + rng() * 2, y, rng() < 0.4 ? SALZ[2] : SALZ[1]);
  }
  return p;
}

/** Fenster: dahinter brennt Tran; einer steht davor */
function fenster(): Pix {
  const p = bretter(3445);
  p.rect(11, 8, 42, 46, RUMPF[0]);
  for (let y = 11; y < 51; y++) for (let x = 14; x < 50; x++) {
    const d = Math.hypot(x - 36, (y - 38) * 0.9);
    p.set(x, y, FEUER[d < 9 ? 3 : d < 17 ? 2 : d < 26 ? 1 : 0]);
  }
  // der Schatten: Kopf, Schultern – und eine Hand an der Scheibe
  const S = ramp('#0c0604', '#170b05')[0];
  for (let y = 11; y < 51; y++) for (let x = 14; x < 50; x++) {
    if (Math.hypot(x - 24, (y - 26) * 0.85) < 6.2 || (y > 32 && Math.abs(x - 24) < 5 + (y - 32) * 0.7)) p.set(x, y, S);
  }
  for (let i = 0; i < 4; i++) p.rect(37 + i * 3, 23 + (i === 0 || i === 3 ? 2 : 0), 2, 7, S);
  p.rect(37, 29, 11, 6, S);
  for (let i = 0; i < 46; i++) {
    p.rect(31, 8 + i, 3, 1, RUMPF[3]);
    p.set(34, 8 + i, RUMPF[0]);
  }
  for (let i = 0; i < 42; i++) p.set(11 + i, 30, RUMPF[3]);
  for (let i = 0; i < 42; i++) {
    p.set(11 + i, 8, RUMPF[5]);
    p.set(11 + i, 9, RUMPF[3]);
    p.set(11 + i, 52, RUMPF[4]);
    p.set(11 + i, 53, RUMPF[1]);
  }
  for (let i = 0; i < 46; i++) {
    p.set(11, 8 + i, RUMPF[4]);
    p.set(12, 8 + i, RUMPF[2]);
    p.set(52, 8 + i, RUMPF[1]);
  }
  // ein Brett ist quer darübergenagelt
  for (let x = 6; x < 60; x++) for (let i = 0; i < 6; i++) p.set(x, Math.round(20 - x * 0.12) + i, PLANKE[i === 0 ? 4 : i === 5 ? 0 : 2 + ((x * 7 + i * 3) % 5 === 0 ? 1 : 0)]);
  schein(p, 32, 31, 40, [1.9, 1.5, 1.1], (x, y) => x < 11 || x > 53 || y < 8 || y > 54);
  return p;
}

/** Speckseiten: Streifen aus Haut und Fett, an Haken vor die Wand gehängt */
function speck(): Pix {
  const p = bretter(3447);
  p.rect(0, 5, 64, 3, IRON[2]);
  for (let x = 0; x < 64; x++) p.set(x, 5, IRON[4]);
  const rng = mulberry32(3448);
  const f = tileNoise(3449, 32, 5);
  for (const [x0, w, l] of [[4, 13, 44], [21, 11, 36], [36, 14, 49], [53, 9, 40]]) {
    p.rect(x0 + (w >> 1) - 1, 6, 2, 7, IRON[4]);
    for (let y = 11; y < 11 + l && y < 63; y++) {
      const a = Math.round(Math.sin(y * 0.2 + x0) * 1.2),
        end = y > 8 + l;
      for (let i = 0; i < w; i++) {
        if (end && rng() < 0.5) continue;
        const h = i < 3;
        p.set(x0 + i + a, y, h ? HAUT[i === 0 ? 4 : 2] : FETT[clamp(Math.round(3.2 - (i - 3) * 0.16 + (f((x0 + i) / 64, y / 64) - 0.5) * 2 - (y - 11) * 0.02), 0, 5)]);
      }
      for (let i = 0; i < 3; i++) dunkler(p, x0 + w + a + i, y, 0.42 + i * 0.14);
    }
    // es tropft
    for (let y = 11 + l; y < 63; y++) if (rng() < 0.6) p.set(x0 + (w >> 1), y, FETT[1]);
  }
  return p;
}

/** Gesims: Bohle mit Bolzen, darüber Schindeln (in halber Höhe wiederholt: man sieht nur eine Hälfte) */
function sims(): Pix {
  const f = tileNoise(3451, 5, 64);
  const p = feld(RUMPF, (x, y, u, v) => {
    const h = y & 31;
    if (h < 2) return 0;
    if (h < 14) return ((x + (h < 8 ? 0 : 5)) % 11 === 0 ? 0 : h === 7 || h === 13 ? 0.4 : 1.7 + (f(u, v) - 0.5) * 1.6 + (h < 4 ? 0.8 : 0));
    return h === 14 ? 4.6 : h > 29 ? 0.2 : 2.7 + (f(u, v) - 0.5) * 2.2;
  });
  for (const y of [21, 53]) for (let x = 6; x < 64; x += 16) {
    p.rect(x, y, 4, 4, ROST[1]);
    p.rect(x, y, 3, 3, ROST[3]);
  }
  return p;
}
const dach = (): Pix => {
  const n = tileNoise(3455, 8, 8),
    g = tileNoise(3456, 32, 32);
  return feld(TEER, (x, y, u, v) => {
    const r = y >> 4,
      ly = y & 15,
      lx = (x + (r & 1 ? 6 : 0) + 64) % 13;
    if (lx === 0 || ly > 13) return 0.2;
    return 2.1 + (((Math.floor((x + (r & 1 ? 6 : 0)) / 13) * 5 + r * 3) % 4) - 1.5) * 0.35 + (g(u, v) - 0.5) + (ly === 0 ? 1.1 : 0) + (n(u, v) > 0.7 ? 1 : 0);
  });
};

/** Ziegel des Tranofens, rußig und fettig */
function ofen(seed: number): Pix {
  const n = tileNoise(seed, 5, 5),
    g = tileNoise(seed + 1, 32, 32);
  const R = ramp('#0b0706', '#1b110e', '#302019', '#483126', '#634638', '#81614f');
  return feld(R, (x, y, u, v) => {
    const r = Math.floor(y / 8),
      lx = (x + (r & 1 ? 8 : 0)) % 16,
      ly = y % 8;
    if (lx === 0 || ly === 7) return 0;
    return 2.2 + (((r * 3 + Math.floor((x + (r & 1 ? 8 : 0)) / 16) * 5) % 5) - 2) * 0.3 + (g(u, v) - 0.5) * 1.2 - n(u, v) * 1.4 + (ly === 0 ? 1 : 0);
  });
}
/** ... und sein Maul: darin brennt, was vom Speck übrig blieb */
function ofenmaul(): Pix {
  const p = ofen(3461);
  for (let y = 14; y < 62; y++) for (let x = 9; x < 55; x++) {
    const inner = (m: number): boolean => Math.abs(x - 31.5) < 21 - m && y > 38 - Math.sqrt(Math.max(0, (21 - m) ** 2 - (x - 31.5) ** 2)) && y < 60 - m * 0.4;
    if (!inner(0)) continue;
    if (!inner(3)) {
      p.set(x, y, IRON[x + y < 60 ? 4 : 2]);
      continue;
    }
    const h = (y - 22) / 38,
      a = Math.sin(x * 0.55) * 0.13 + Math.sin(x * 0.23 + 1) * 0.16 + (1 - Math.abs(x - 31.5) / 22) * 0.3;
    const k = h + a;
    p.set(x, y, k > 1.02 ? FEUER[4] : k > 0.82 ? FEUER[3] : k > 0.62 ? FEUER[2] : k > 0.44 ? FEUER[1] : k > 0.3 ? FEUER[0] : ofenDunkel);
  }
  for (const x of [19, 27, 35, 43]) p.rect(x, 26, 2, 33, IRON[1]);
  schein(p, 32, 42, 46, [2.2, 1.6, 1.1], (x, y) => Math.abs(x - 32) > 21 || y < 18);
  return p;
}
const ofenDunkel = ramp('#0e0503', '#1a0a05')[1];

function kessel(): Pix {
  const n = tileNoise(3471, 6, 3),
    g = tileNoise(3472, 32, 32);
  const p = new Pix(FEIN, FEIN);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const u = (x + 0.5) / FEIN,
      v = (y + 0.5) / FEIN;
    const naht = x % 32,
      l = 1.9 + (y < 6 ? 1.9 : y < 9 ? -1.4 : 0) + (naht === 0 ? -1.5 : naht === 1 ? 0.8 : 0) + (g(u, v) - 0.5) * 0.7 - v * 0.9;
    // Rost läuft unter dem Rand herab
    const rost = n(u, v) > 0.6 && y > 8;
    p.set(x, y, rost ? ROST[clamp(Math.round(l - 0.6), 0, 2)] : IRON[clamp(Math.round(l), 0, 5)]);
  }
  for (const x of [6, 22, 38, 54]) {
    p.rect(x, 13, 4, 4, IRON[3]);
    p.rect(x, 13, 3, 2, IRON[4]);
    p.rect(x, 17, 4, 1, IRON[0]);
  }
  // zwei Nasen aus erkaltetem Tran
  for (const [x, l] of [[14, 30], [46, 19]]) for (let y = 3; y < l; y++) for (let i = 0; i < 4; i++) if (y < l - 2 || (i > 0 && i < 3)) p.set(x + i, y, FETT[i === 0 ? 2 : i === 3 ? 0 : 1]);
  return p;
}
/** Kochender Tran: Haut darauf, Blasen, aus der Tiefe leuchtet es */
function tran(): Pix {
  const V = voronoi(3481, 5),
    n = tileNoise(3482, 5, 5);
  const p = feld(FETT, (x, y, u, v) => {
    const q = V(x, y);
    return 1.4 + n(u, v) * 2 + (q.b - q.a < 2.6 ? 1.4 : 0) - (q.a < 2.4 ? 1.2 : 0);
  });
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const k = n((x + 0.5) / 64, (y + 0.5) / 64);
    const q = V(x, y);
    if (q.b - q.a < 1.5 && k > 0.42) p.set(x, y, FEUER[k > 0.62 ? 2 : 1]);
  }
  return p;
}

// ---------------------------------------------------------------- Fels

/** Klippe: Basalt in schiefen Bänken und Säulen. salz: weiße Fahnen, fuss: Seepocken und Tang bis zur Flutlinie */
function klippe(seed: number, o: { salz?: number; fuss?: boolean } = {}): Pix {
  const w = tileNoise(seed, 3, 4),
    n = tileNoise(seed + 1, 5, 5),
    g = tileNoise(seed + 2, 32, 32),
    q = tileNoise(seed + 3, 7, 4);
  const saeule = (u: number, v: number): number => (((u * 4 + (w(u, v) - 0.5) * 1.1) % 1) + 1) % 1;
  const p = feld(KLIPPE, (_x, _y, u, v) => {
    const f = saeule(u, v);
    const bank = (((v * 3 + (q(u, v) - 0.5) * 0.9 + Math.floor(u * 4 + (w(u, v) - 0.5) * 1.1) * 0.37) % 1) + 1) % 1;
    let k = 1.5 + n(u, v) * 1.5 + (g(u, v) - 0.5) * 1.1;
    if (f < 0.07) k = 0;
    else if (f < 0.2) k += 1.3;
    else if (f > 0.84) k -= 0.9;
    if (bank < 0.06) k -= 1.8;
    else if (bank < 0.13) k += 0.9;
    return k;
  });
  const rng = mulberry32(seed + 7);
  for (let i = 0; i < (o.salz ?? 0); i++) {
    let x = rng() * 64;
    const y0 = rng() * 26,
      l = 16 + rng() * 40,
      wd = 1 + rng() * 4;
    for (let y = y0; y < y0 + l && y < 64; y++) {
      x += (rng() - 0.5) * 0.7;
      for (let j = 0; j < wd; j++) if (rng() < 0.75 - ((y - y0) / l) * 0.5) tupf(p, x + j, y, SALZ[clamp(3 - Math.floor(((y - y0) / l) * 2.4) + (j === 0 ? 1 : 0), 0, 5)]);
    }
  }
  if (o.fuss) {
    const t = tileNoise(seed + 5, 9, 3);
    for (let y = 18; y < 64; y++) for (let x = 0; x < FEIN; x++) if (t((x + 0.5) / 64, (y + 0.5) / 64) + (y - 18) / 90 > 0.9) p.set(x, y, TANG[clamp(Math.floor(1 + g((x + 0.5) / 64, (y + 0.5) / 64) * 3), 0, 4)]);
    pocken(p, seed + 6, (_x, y) => (y > 12 && y < 46 ? 0.62 : y >= 46 ? 0.25 : 0));
  }
  return p;
}
/** Krone der Klippe: zerklüftet, voll Vogelkot */
function krone(): Pix {
  const p = klippe(3521, { salz: 9 });
  const rng = mulberry32(3522);
  for (let x = 0; x < FEIN; x++) {
    const h = 4 + Math.floor(3 * Math.abs(Math.sin(x * 0.2)) + rng() * 3);
    for (let y = 0; y < h; y++) p.set(x, y, SALZ[clamp(4 - y + (rng() < 0.3 ? -1 : 0), 1, 5)]);
  }
  return p;
}
/** Kante: Bruchstein mit Salz darauf – Stirn von Stufen und Ufern (man sieht meist nur das obere Viertel) */
function kante(): Pix {
  const p = klippe(3531);
  for (let k = 0; k < 4; k++) for (let x = 0; x < FEIN; x++) {
    p.set(x, k * 16, SALZ[(x * 7) % 5 ? 3 : 2]);
    p.set(x, k * 16 + 1, KLIPPE[4]);
    dunkler(p, x, k * 16 + 15, 0.4);
  }
  return p;
}

/** Platten am Turm: Granit, vom Salz zerfressen */
function platte(seed: number): Pix {
  const n = tileNoise(seed, 6, 6),
    g = tileNoise(seed + 1, 32, 32);
  const p = feld(GRANIT, (x, y, u, v) => {
    const r = y >> 5,
      X = (x + (r ? 16 : 0)) % 32,
      Y = y & 31;
    if (X === 0 || Y === 0) return 0;
    if (X === 1 || Y === 1) return 3.4;
    if (X === 31 || Y === 31) return 1;
    return 1.7 + n(u, v) * 1.4 + (g(u, v) - 0.5) * 1.3;
  });
  const rng = mulberry32(seed + 2);
  for (let i = 0; i < 46; i++) tupf(p, rng() * 64, rng() * 64, rng() < 0.5 ? SALZ[2] : GRANIT[0]);
  return p;
}
const stufe = (): Pix => {
  const g = tileNoise(3551, 32, 32),
    n = tileNoise(3552, 6, 6);
  return feld(GRANIT, (x, y, u, v) => {
    const l = y & 15;
    if (l === 0) return 4.6 - n(u, v);
    if (l === 15) return 0.2;
    if ((x + (y >> 4) * 21) % 32 === 0) return 0.4;
    return 2.1 + n(u, v) * 1.1 + (g(u, v) - 0.5) * 1.2;
  });
};
const stirn = (): Pix => {
  const g = tileNoise(3555, 32, 32);
  return feld(GRANIT, (x, y, u, v) => ((y & 15) === 0 ? 3.6 : (y & 15) === 15 ? 0 : (x + (y >> 4) * 13) % 32 === 0 ? 0.2 : 1.5 + (g(u, v) - 0.5) * 1.4));
};

// ---------------------------------------------------------------- Der Leviathan

/** Haut: schwarz, längs gefurcht, voll Narben von Saugnäpfen und Harpunen */
function haut(seed: number, pock = 0): Pix {
  const w = tileNoise(seed, 2, 5),
    n = tileNoise(seed + 1, 5, 5),
    g = tileNoise(seed + 2, 32, 32);
  const p = feld(HAUT, (_x, _y, u, v) => {
    const f = Math.sin((v * 6 + (w(u, v) - 0.5) * 1.2) * Math.PI * 2);
    return 1.5 + n(u, v) * 1.4 + (g(u, v) - 0.5) * 0.7 + (f > 0.86 ? -1.5 : f > 0.62 ? 0.8 : 0);
  });
  const rng = mulberry32(seed + 3);
  for (let k = 0; k < 3; k++) {
    // Kratzer
    let x = rng() * 64,
      y = rng() * 64;
    const a = rng() * 6.283;
    for (let i = 0; i < 18 + rng() * 20; i++) {
      x += Math.cos(a);
      y += Math.sin(a);
      tupf(p, x, y, HAUT[5]);
      tupf(p, x, y + 1, HAUT[0]);
    }
  }
  for (let k = 0; k < 4; k++) {
    // Ringe von Saugnäpfen
    const cx = rng() * 64,
      cy = rng() * 64,
      r = 3 + rng() * 4;
    for (let a = 0; a < 40; a++) if (a % 5) tupf(p, cx + Math.cos((a / 40) * 6.283) * r, cy + Math.sin((a / 40) * 6.283) * r, HAUT[a & 1 ? 4 : 5]);
  }
  if (pock) pocken(p, seed + 4, (x, y) => (Math.hypot(((x + 40) % 64) - 32, ((y + 20) % 64) - 32) < 17 + n(x / 64, y / 64) * 16 ? pock : 0.04));
  return p;
}

/** Fleisch von innen: Falten, Adern, Schleim, der glänzt. rippe: darin stecken Rippen */
function fleisch(seed: number, rippe = false): Pix {
  const w = tileNoise(seed, 3, 3),
    n = tileNoise(seed + 1, 5, 7),
    g = tileNoise(seed + 2, 32, 32),
    ad = tileNoise(seed + 3, 5, 5);
  const p = feld(FLEISCH, (_x, _y, u, v) => {
    const f = Math.sin((u * 5 + (w(u, v) - 0.5) * 2.2) * Math.PI * 2);
    let k = 1.7 + f * 0.95 + n(u, v) * 1.1 + (g(u, v) - 0.5) * 0.6;
    if (Math.abs(ad(u, v) - 0.5) < 0.025) k = 0.5;
    return k;
  });
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const u = (x + 0.5) / 64,
      v = (y + 0.5) / 64;
    if (n(u, v) > 0.78 && g(u, v) > 0.5) p.set(x, y, FETT[g(u, v) > 0.72 ? 4 : 3]);
  }
  if (rippe) for (const x0 of [9, 41]) for (let y = 0; y < FEIN; y++) {
    const a = Math.round(Math.sin((y / 64) * Math.PI * 2) * 1.4);
    for (let i = 0; i < 13; i++) {
      const c = BEIN[clamp(Math.round([1, 3, 4, 5, 5, 4, 4, 3, 3, 2, 2, 1, 0][i] + (g((x0 + i) / 64, y / 192) - 0.5) * 1.6), 0, 5)];
      p.set(x0 + i + a, y, c);
    }
    for (const [i, k] of [[-1, 0.5], [13, 0.35], [14, 0.5], [15, 0.7]]) dunkler(p, x0 + i + a, y, k);
    // Fleisch hält sie noch fest
    if (n(x0 / 64, (y + 0.5) / 64) > 0.68) for (let i = 0; i < 13; i++) p.set(x0 + i + a, y, FLEISCH[i < 3 ? 4 : i > 9 ? 1 : 3]);
  }
  return p;
}
/** Boden des Bauchs: Zotten und Falten */
function schlund(seed: number): Pix {
  const V = voronoi(seed, 6),
    g = tileNoise(seed + 1, 32, 32),
    n = tileNoise(seed + 2, 3, 3);
  return feld(FLEISCH, (x, y, u, v) => {
    const q = V(x + (n(u, v) - 0.5) * 12, y + (n(v, u) - 0.5) * 12);
    const rand = q.b - q.a;
    return (rand < 1.6 ? 0.1 : 1.1 + Math.min(1.1, rand * 0.16) + (-q.dx - q.dy) * 0.07) + (g(u, v) - 0.5) * 0.7 + n(u, v) * 0.7 - 0.2;
  });
}
/** Bein: glatt, längs gemasert; im Querschnitt voll Poren */
function bein(quer = false): Pix {
  const f = tileNoise(3631, 5, 26),
    n = tileNoise(3632, 5, 5),
    g = tileNoise(3633, 32, 32),
    r = tileNoise(3634, 4, 9);
  const p = feld(BEIN, (_x, _y, u, v) => {
    if (quer) return 2.4 + n(u, v) * 1.4 - (g(u, v) > 0.72 ? 2.4 : 0);
    let k = 3 + (f(u, v) - 0.5) * 1.9 + (n(u, v) - 0.5) * 1.5 + (g(u, v) - 0.5) * 0.6;
    if (Math.abs(r(u, v) - 0.5) < 0.016) k -= 2;
    return k;
  });
  return p;
}

// ---------------------------------------------------------------- Der Leuchtturm

/** Granitquader, einst geweißt: die Tünche blättert, Salz und Rost laufen herab */
function turm(seed: number, tuenche = 0.6): Pix {
  const n = tileNoise(seed, 5, 5),
    m = tileNoise(seed + 1, 11, 11),
    g = tileNoise(seed + 2, 32, 32);
  const p = feld(GRANIT, (x, y, u, v) => {
    const r = y >> 4,
      X = (x + (r & 1 ? 16 : 0)) % 32,
      Y = y & 15;
    if (X === 0 || Y === 15) return 0;
    return 1.7 + (((r * 5 + ((x + (r & 1 ? 16 : 0)) >> 5) * 3) % 4) - 1.5) * 0.3 + n(u, v) * 0.8 + (g(u, v) - 0.5) + (Y === 0 ? 1 : 0);
  });
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const u = (x + 0.5) / 64,
      v = (y + 0.5) / 64;
    const k = n(u, v) * 0.7 + m(u, v) * 0.4;
    if (k < 1 - tuenche) continue;
    const kant = k < 1.05 - tuenche;
    p.set(x, y, SALZ[clamp(Math.floor((kant ? 3.4 : 2.5) + (g(u, v) - 0.5) * 1.6 + ((y & 15) === 15 ? -1 : 0)), 0, 5)]);
  }
  return p;
}
function scharte(): Pix {
  const p = turm(3711, 0.5);
  for (let y = 8; y < 56; y++) for (let x = 24; x < 40; x++) {
    const d = Math.max(Math.abs(x - 31.5) - 4, 18 - y > 0 ? Math.hypot(x - 31.5, y - 18) - 4 : 0);
    if (d > 4) continue;
    p.set(x, y, d > 1.5 ? GRANIT[x < 31 ? 1 : 4] : y > 53 ? GRANIT[4] : FEUER[y > 40 ? 2 : y > 26 ? 1 : 0]);
  }
  for (let i = 0; i < 30; i++) tupf(p, 28 + (i * 7) % 8, 56 + (i % 8), ROST[1]);
  schein(p, 32, 34, 26, [1.7, 1.4, 1.05], (x) => Math.abs(x - 32) > 8);
  return p;
}
/** Ring um den Turm: rostige Bänder, die ihn zusammenhalten – daran sind Schädel genagelt */
function ring(): Pix {
  const p = turm(3721, 0.55);
  for (const y0 of [6, 50]) for (let y = y0; y < y0 + 9; y++) for (let x = 0; x < FEIN; x++) p.set(x, y, y === y0 ? ROST[4] : y === y0 + 8 ? ROST[0] : ROST[1 + ((x * 5 + y * 3) % 7 < 3 ? 1 : 0)]);
  for (const x of [8, 40]) for (const y of [9, 53]) p.rect(x, y, 3, 3, IRON[4]);
  return fund(p, 3722, { kopf: [[16, 30, 1.1, 0, 4], [48, 31, 1.06, 12, -6]] }, 0);
}
/** Das Tor: mit Eisen beschlagen, mit Ketten verhängt; aus dem Spalt fällt Licht */
function tor(): Pix {
  const p = turm(3731, 0.4);
  const f = tileNoise(3732, 32, 3);
  for (let y = 3; y < 64; y++) for (let x = 8; x < 56; x++) {
    const d = y < 27 ? Math.hypot(x - 31.5, y - 27) - 20 : Math.abs(x - 31.5) - 20;
    if (d > 4) continue;
    if (d > 0) p.set(x, y, GRANIT[d > 3 ? 1 : x < 31 ? 4 : 3]);
    else p.set(x, y, x === 31 || x === 32 ? FEUER[y > 30 ? 2 : 1] : RUMPF[clamp(Math.round(2 + (f(x / 64, y / 64) - 0.5) * 2 - ((x - 12) % 7 === 0 ? 2 : 0)), 0, 5)]);
  }
  for (const y0 of [22, 48]) for (let x = 12; x < 52; x++) for (let i = 0; i < 4; i++) p.set(x, y0 + i, i === 0 ? IRON[4] : ROST[1 + ((x * 3 + i) % 5 ? 0 : 1)]);
  for (let i = 0; i < 44; i++) {
    const x = 10 + i,
      y = 34 + Math.round(5 * Math.sin((i / 44) * Math.PI));
    p.rect(x, y, 1, i % 4 < 2 ? 3 : 1, IRON[i % 4 < 2 ? 4 : 3]);
    dunkler(p, x + 1, y + 3, 0.4);
  }
  return p;
}
const galerie = (): Pix => {
  const g = tileNoise(3741, 8, 8);
  return feld(ROST, (x, y, u, v) => (y < 5 ? 3 : (x % 16 < 3 ? 2.4 : y > 57 ? 2 : 0.2) + (g(u, v) - 0.5) * 1.4));
};
/** Das Glas der Lampe: Ringe aus Prismen, dahinter das Totenlicht */
function glas(): Pix {
  const L = [emi('#5a6e2c'), emi('#a8c25c'), emi('#e0f59a'), emi('#fbffdc')];
  const p = new Pix(FEIN, FEIN);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const d = Math.abs(y - 31.5);
    p.set(x, y, x % 32 < 3 ? ROST[x % 32 === 0 ? 3 : 1] : L[clamp(Math.floor(3.4 - d * 0.075 - (y % 8 === 0 ? 1.4 : 0) + (y % 8 === 1 ? 0.6 : 0)), 0, 3)]);
  }
  return p;
}
const kuppel = (): Pix => {
  const n = tileNoise(3751, 5, 5),
    g = tileNoise(3752, 32, 32);
  return feld(ramp('#0a0f0e', '#15201d', '#25372f', '#3b5447', '#587663', '#7d9a80'), (x, _y, u, v) => (x % 16 === 0 ? 0 : x % 16 === 1 ? 4 : 1.8 + n(u, v) * 1.6 + (g(u, v) - 0.5)));
};

const paar = (id: number, n: number, fn: (k: number) => Pix): Fein => Object.fromEntries(Array.from({ length: n }, (_, k) => [id + k, () => fn(k)]));

export const walstattFein: Fein = {
  ...paar(T.WA_SAND0, 4, (k) => sand(3201 + k * 11)),
  ...paar(T.WA_TIDE0, 16, (k) => tuempel(k, sand(3201 + (k % 3) * 11, 0.7), NACHT, SALZ.slice(0, 4), 3251)),
  ...paar(T.WA_GALLE0, 16, (k) => tuempel(k, schlund(3661 + (k % 2) * 7), GALLE, FLEISCH.slice(2, 5), 3255)),
  ...paar(T.WA_KIES0, 2, (k) => kies(3271 + k * 5)),
  ...paar(T.WA_SALZ0, 2, (k) => salz(3301 + k * 7)),
  ...paar(T.WA_SALZRAND0, 16, salzrand),
  [T.WA_FUND0]: () => fund(sand(3331, 0.6), 3331, { kopf: [[44, 24, 1.1, -22, 16]], bein: [[18, 18, 0.5, 9], [22, 44, -0.35, 10], [48, 50, 1.3, 7]] }, 0.5),
  [T.WA_FUND1]: () => fund(sand(3335, 0.6), 3335, { kopf: [[17, 42, 1.06, 24, -18]], bein: [[14, 14, -0.2, 8], [40, 20, 0.9, 9], [46, 46, 0.1, 8]] }, 0.55),
  ...paar(T.WA_TANG0, 2, (k) => tang(3341 + k * 13)),
  [T.WA_RUNE]: rune,
  [T.WA_DECK0]: () => deck(3401),
  [T.WA_DECK1]: () => deck(3404, 0.35),
  [T.WA_DECK2]: () => deck(3407, 0.8),
  ...paar(T.WA_RUMPF0, 2, (k) => rumpf(3421 + k * 3)),
  [T.WA_RUMPF_FUSS]: () => rumpf(3428, true),
  [T.WA_INNEN]: innen,
  [T.WA_BALKEN]: balken,
  [T.WA_BALKEN_KOPF]: pfosten,
  ...paar(T.WA_WAND0, 2, (k) => bretter(3441 + k)),
  [T.WA_FENSTER]: fenster,
  [T.WA_SPECK]: speck,
  [T.WA_SIMS]: sims,
  [T.WA_DACH]: dach,
  [T.WA_OFEN]: () => ofen(3461),
  [T.WA_OFENMAUL]: ofenmaul,
  [T.WA_KESSEL]: kessel,
  [T.WA_TRAN]: tran,
  ...paar(T.WA_KLIPPE0, 2, (k) => klippe(3501 + k * 9)),
  [T.WA_KLIPPE_FUSS]: () => klippe(3511, { fuss: true }),
  [T.WA_KLIPPE_SALZ]: () => klippe(3516, { salz: 6 }),
  [T.WA_KLIPPE_KOPF]: krone,
  [T.WA_FELS]: () => pocken(klippe(3525, { salz: 2 }), 3526, (_x, y) => (y > 34 ? 0.3 : 0.05)),
  [T.WA_KANTE]: kante,
  ...paar(T.WA_PLATTE0, 2, (k) => platte(3541 + k * 5)),
  [T.WA_STUFE]: stufe,
  [T.WA_STIRN]: stirn,
  ...paar(T.WA_HAUT0, 2, (k) => haut(3601 + k * 7)),
  [T.WA_HAUT_POCKEN]: () => haut(3615, 0.75),
  ...paar(T.WA_FLEISCH0, 2, (k) => fleisch(3641 + k * 7)),
  [T.WA_FLEISCH_RIPPE]: () => fleisch(3655, true),
  ...paar(T.WA_SCHLUND0, 2, (k) => schlund(3661 + k * 7)),
  [T.WA_GEWOELBE]: () => fleisch(3675, true),
  [T.WA_BEIN]: () => bein(),
  [T.WA_BEIN_KOPF]: () => bein(true),
  ...paar(T.WA_TURM0, 2, (k) => turm(3701 + k * 5, 0.62 - k * 0.14)),
  [T.WA_TURM_SCHARTE]: scharte,
  [T.WA_TURM_RING]: ring,
  [T.WA_TURM_TOR]: tor,
  [T.WA_GALERIE]: galerie,
  [T.WA_GLAS]: glas,
  [T.WA_KUPPEL]: kuppel,
};
