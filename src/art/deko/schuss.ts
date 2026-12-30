// Was ein Schuss in der Luft hinterlässt, in voller Feinheit: Feuerballen, Rauch, der Feuerball einer Sprengladung, Funkensterne, Steinsplitter.
// Gezeigt wird es von game/draw/fumes.ts, jedes Bild nur für einen Augenblick.
//
// Feuer und Rauch sind aus denselben Ballen gebaut: Kugeln, die auseinandertreiben und deren Rand zerfasert. Jeder Punkt gehört dem vordersten
// und ist so hell, wie der noch heiß ist; wo zwei aneinanderstoßen, liegt eine dunkle Falte. Selbst leuchten nur die heißesten Töne, sonst
// ginge die Zeichnung im Schein unter.
import { emi, Pix, ramp, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { cell, cloud, TAU, type Deko } from './werkzeug';

/** Bilder eines Feuerballens, einer Rauchwolke, einer Explosion, eines Funkensterns */
export const FEUER = 6,
  RAUCH = 5,
  KNALL = 9,
  TREFF = 5;

/** Von der Glut zum weißen Kern */
const HITZE: Col[] = [...ramp('#2c0f0a', '#5e1c08', '#a13a08', '#e06a10', '#fb9a22'), emi('#ffc648'), emi('#ffeea6')];
/** Ruß, wenn er noch dicht am Feuer hängt */
const RUSS = ramp('#0b0809', '#171113', '#261c1c', '#3a2d2a', '#524340');
/** Rauch für sich, in Grau: das Spiel färbt ihn ein */
const GRAU = ramp('#343238', '#4c4a52', '#6a6870', '#8c8a92', '#b0aeb6');

interface Ballen {
  x: number;
  y: number;
  /** wie weit vorn */
  z: number;
  r: number;
  /** 0..1: wie heiß */
  h: number;
}

/** Malt Ballen; `riss` = wie weit der Rand zerfasert ist (0 = glatt), kalt = die Töne unter der Glut */
function ballen(p: Pix, B: Ballen[], seed: number, riss: number, kalt: Col[]): void {
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const X = x + 0.5,
      Y = y + 0.5;
    // schräg gelegt und in sich verzogen: sonst sähe man das Raster des Rauschens
    const u = (X * 0.8 - Y * 0.6) / 5.2 + 30,
      v = (X * 0.6 + Y * 0.8) / 5.2 + 30;
    const w = cloud(u * 0.6, v * 0.6, 3, seed) * 2;
    const n = cloud(u + w, v - w, 0, seed + 1),
      fein = cloud(u * 2.3 - w, v * 2.3 + w, 0, seed + 2);
    let oben = -99,
      zweit = -99,
      b: Ballen | null = null,
      nx = 0,
      ny = 0,
      rand = 0;
    for (const q of B) {
      const R = q.r * (1 + (n - 0.5) * (0.5 + riss * 0.5) + (fein - 0.5) * 0.25);
      const dx = X - q.x,
        dy = Y - q.y,
        d = dx * dx + dy * dy;
      if (d >= R * R) continue;
      const z = q.z + Math.sqrt(R * R - d);
      if (z > oben) {
        [zweit, oben] = [oben, z];
        b = q;
        nx = dx / R;
        ny = dy / R;
        rand = Math.sqrt(d) / R;
      } else if (z > zweit) zweit = z;
    }
    // (am Rand reißt er auf, mit der Zeit überall)
    if (!b || fein * 0.6 + n * 0.4 < riss * (0.35 + 0.6 * rand)) continue;
    const licht = (-nx * 0.5 - ny * 0.72) * 0.9 + 0.28,
      falte = oben - zweit < 1.6 ? 0.2 : 0;
    const q = b.h * 1.32 - 0.62 * rand ** 2.2 + (n - 0.5) * 0.75 + (fein - 0.5) * 0.35 - falte;
    if (q > 0.16) p.set(x, y, HITZE[clamp(Math.floor((q - 0.16) * 7.6), 0, 6)]);
    else p.set(x, y, kalt[clamp(Math.round(1.7 + licht * 2 + (n - 0.5) * 1.6 - falte * 5), 0, 4)]);
  }
}

// ---------------------------------------------------------------- Feuer

/** Ein Stück Feuer: erst eine gleißende Zunge, dann wälzt es sich auf, am Ende bleiben Fetzen und Ruß. Es leckt nach oben */
function feuer(v: number, f: number): Pix {
  const N = 52,
    p = new Pix(N, N);
  const rng = mulberry32(311 + v * 17),
    t = (f + 0.5) / FEUER,
    auf = 1 - (1 - t) ** 2;
  const B: Ballen[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + rng() * 0.6,
      d = (0.35 + 0.65 * rng()) * (3 + 13 * auf),
      s = rng();
    B.push({ x: N / 2 + Math.cos(a) * d, y: N * 0.58 + Math.sin(a) * d * 0.8 - 5 * auf * s, z: rng() * 5, r: (4.6 + 3.4 * s) * (0.75 + 0.55 * auf), h: 1.12 - t * 0.95 - 0.22 * s });
  }
  // Zungen: unten breit, oben laufen sie aus und neigen sich
  for (let k = 0; k < 4; k++) {
    const x = N / 2 + (k - 1.5) * (3.4 + 6 * auf) + (rng() - 0.5) * 4,
      h = (9 + rng() * 11) * (0.45 + auf),
      neig = (rng() - 0.5) * 7;
    for (let i = 0; i < 9; i++) {
      const s = i / 8;
      B.push({ x: x + neig * s * s + Math.sin(s * 5 + k * 2 + t * 4) * 1.5 * s, y: N * 0.56 - h * s, z: 3 - 5 * s, r: (5.6 - 4.4 * s) * (0.7 + 0.35 * auf), h: 1 - t * 0.8 - s * 0.36 });
    }
  }
  B.push({ x: N / 2, y: N * 0.56, z: 6, r: 8 * (1 - t * 0.5), h: 1.25 - t * 1.05 });
  ballen(p, B, 331 + v * 9 + f * 3, clamp((t - 0.35) * 1.05, 0, 1), RUSS);
  return p;
}

// ---------------------------------------------------------------- Rauch

/** Eine Wolke, die aufquillt und sich auflöst */
function rauch(v: number, f: number): Pix {
  const N = 48,
    p = new Pix(N, N);
  const rng = mulberry32(411 + v * 23),
    t = (f + 0.6) / RAUCH;
  const B: Ballen[] = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU + rng(),
      d = (4 + 7 * t) * (0.5 + 0.7 * rng());
    return { x: N / 2 + Math.cos(a) * d, y: N / 2 + Math.sin(a) * d * 0.85, z: rng() * 6, r: (5.4 + 4 * rng()) * (0.8 + 0.4 * t), h: -1 };
  });
  B.push({ x: N / 2, y: N / 2, z: 3, r: 9, h: -1 });
  ballen(p, B, 431 + v * 11, clamp(t * 1.05 - 0.22, 0, 1), GRAU);
  return p;
}

// ---------------------------------------------------------------- Explosion

/** Eine Sprengladung: ein greller Stern, daraus wälzt sich der Feuerball, er platzt auf, wird schwarz und zerreißt */
function knall(f: number): Pix {
  const N = 120,
    p = new Pix(N, N),
    M = N / 2;
  const rng = mulberry32(517);
  const t = f / (KNALL - 1),
    auf = 1 - (1 - t) ** 3;
  if (f === 0) {
    // der Blitz: Strahlen, ungleich lang
    const S = Array.from({ length: 17 }, (_, i) => ({ a: ((i + rng() * 0.8) / 17) * TAU, l: 16 + rng() ** 2 * 32, w: 1.6 + rng() * 3 }));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = x + 0.5 - M,
        Y = y + 0.5 - M,
        d = Math.hypot(X, Y);
      let q = 1.5 - d / (15 * (0.75 + 0.55 * cloud((X / d) * 3 + 9, (Y / d) * 3 + 9, 0, 518)));
      for (const s of S) {
        const l = X * Math.cos(s.a) + Y * Math.sin(s.a),
          e = Math.abs(Y * Math.cos(s.a) - X * Math.sin(s.a));
        if (l > 0 && l < s.l) q = Math.max(q, (1 - e / (s.w * (1 - l / s.l) + 0.3)) * 0.8 + 0.55 * (1 - l / s.l));
      }
      if (q > 0.2) p.set(x, y, HITZE[q > 0.85 ? 6 : q > 0.6 ? 5 : q > 0.4 ? 4 : 3]);
    }
    return p;
  }
  const B: Ballen[] = [];
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996 + rng() * 0.5,
      fern = Math.sqrt((i + 0.5) / 26),
      s = rng();
    const d = fern * (13 + 27 * auf) * (0.85 + 0.3 * s);
    B.push({ x: M + Math.cos(a) * d, y: M + Math.sin(a) * d * 0.88 - 9 * t * s, z: (1 - fern) * 14 + rng() * 7, r: (7.5 + 6 * s) * (0.72 + 0.42 * auf) * (1 - 0.25 * t), h: 1.3 - t * 1.45 - 0.3 * s - fern * 0.14 });
  }
  ballen(p, B, 551 + f, clamp((t - 0.42) * 1.35, 0, 1), RUSS);
  // Brocken reißen Fäden aus Glut mit
  for (let i = 0; i < 22; i++) {
    const a = rng() * TAU,
      v = 0.55 + rng() * 0.6,
      r = 18 + 40 * auf * v,
      len = Math.max(0, 9 * (1 - t) * v);
    for (let k = 0; k < len; k++) {
      const x = M + Math.cos(a) * (r - k),
        y = M + Math.sin(a) * (r - k) * 0.9 + 14 * t * t;
      p.set(x, y, HITZE[clamp(Math.round(6 - t * 5 - k * 0.6), 1, 6)]);
      if (k < 2 && v > 0.8) p.set(x + 1, y, HITZE[clamp(Math.round(5 - t * 5), 1, 6)]);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Einschlag

const WEISS = [...ramp('#5a5a5a', '#8e8e8e', '#c8c8c8'), emi('#ffffff')];

/** Funkenstern, wo etwas aufschlägt, in Grau: Strahlen fahren heraus, lösen sich vom Punkt und verglühen */
function treff(f: number): Pix {
  const N = 40,
    p = new Pix(N, N),
    M = N / 2;
  const rng = mulberry32(613),
    t = f / (TREFF - 1);
  for (let i = 0; i < 15; i++) {
    const a = ((i + rng() * 0.7) / 15) * TAU,
      l = (0.4 + 0.6 * rng()) * 18.5;
    const r1 = l * (0.35 + 0.65 * (1 - (1 - t) ** 2)),
      r0 = Math.max(0, r1 - l * (0.55 - 0.45 * t)) * (f ? 1 : 0);
    for (let r = r0; r <= r1; r += 0.6) {
      const k = (r - r0) / (r1 - r0 + 0.1);
      const x = M + Math.cos(a) * r,
        y = M + Math.sin(a) * r + 5 * t * t * (r / 18);
      p.set(x, y, WEISS[clamp(Math.round(0.6 + 2.6 * k - t * 1.6 + (i % 3 === 0 ? 0.6 : 0)), 0, 3)]);
    }
  }
  const kern = [5.4, 4.2, 2.4, 0, 0][f];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const d = Math.hypot(x + 0.5 - M, y + 0.5 - M) - (cell(x >> 1, y >> 1, f, 617) - 0.5) * 2.4;
    if (d < kern) p.set(x, y, WEISS[d < kern * 0.62 ? 3 : 2]);
  }
  return p;
}

const STEIN = ramp('#1c1a20', '#322f38', '#4e4a55', '#716c78', '#98939e');

/** Ein Splitter aus der Mauer: eine Scherbe, eine Seite im Licht, die andere im Schatten */
function splitter(k: number): Pix {
  const N = 12,
    p = new Pix(N, N);
  const rng = mulberry32(701 + k * 7);
  const E = Array.from({ length: 5 }, (_, i): [number, number] => {
    const a = ((i + rng() * 0.6) / 5) * TAU,
      r = 2.4 + rng() * 3;
    return [N / 2 + Math.cos(a) * r, N / 2 + Math.sin(a) * r * 0.75];
  });
  // (um die Mitte herum gefächert: jede Fläche hat ihren eigenen Ton)
  E.forEach(([ax, ay], i) => {
    const [bx, by] = E[(i + 1) % 5];
    const mx = (ax + bx) / 2 - N / 2,
      my = (ay + by) / 2 - N / 2;
    p.tri(N / 2 - 0.4, N / 2 - 0.4, ax, ay, bx, by, STEIN[clamp(Math.round(2.4 - (mx * 0.5 + my * 0.8) * 0.8), 0, 4)]);
  });
  return p;
}

const reihe = (name: string, n: number, make: (f: number) => Pix): Deko => Object.fromEntries(Array.from({ length: n }, (_, f) => [name + f, () => make(f)]));

export const schussDeko: Deko = {
  ...reihe('feuer_a', FEUER, (f) => feuer(0, f)),
  ...reihe('feuer_b', FEUER, (f) => feuer(1, f)),
  ...reihe('rauch_a', RAUCH, (f) => rauch(0, f)),
  ...reihe('rauch_b', RAUCH, (f) => rauch(1, f)),
  ...reihe('knall', KNALL, knall),
  ...reihe('treff', TREFF, treff),
  ...reihe('splitter', 4, splitter),
};
