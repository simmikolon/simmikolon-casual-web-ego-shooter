// Was am Boden liegen bleibt, in voller Feinheit: Lachen, Brandstellen und die ätzende Galle der Unke. In Grau gezeichnet, das Spiel färbt sie
// ein (Game.addDecal, ai/toad.ts, weapons/pyres.ts) und dreht sie, wie es kommt – darum hat keine eine Lichtseite: Relief macht hier der Rand,
// der dicker steht als die Mitte. Je drei verschiedene. Eine Lache reicht bis etwa 0,8 ihres halben Bilds, was darüber hinausgeht, sind Spritzer.
import { Pix, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { cloud, crack, TAU, type Deko } from './werkzeug';

const N = 128,
  M = N / 2;
/** Stufen von Schwarz zu Weiß; mit so vielen kommt jede Lache aus */
const GRAU: Col[] = [0x2a, 0x46, 0x64, 0x86, 0xac, 0xd4, 0xff].map((v) => (v << 16) | (v << 8) | v);
const ton = (q: number): Col => GRAU[clamp(Math.round(q), 0, 6)];

/** Rauschen ohne Raster: schräg gelegt und in sich verzogen, sonst sähe man an den Schwellen Rechtecke */
function trieb(x: number, y: number, f: number, k: number, s: number): number {
  const u = (x * 0.79 - y * 0.61) / f + 40,
    v = (x * 0.61 + y * 0.79) / f + 40;
  return cloud(u + 1.3 * cloud(u * 0.7, v * 0.7 + 9, k, s + 40), v + 1.3 * cloud(u * 0.7 + 9, v * 0.7, k, s + 40), k, s);
}

interface Spritzer {
  a: number;
  /** so weit reicht der Finger, dort hängt ein Tropfen dieses Halbmessers */
  d: number;
  r: number;
  /** abgerissen: zwischen Lache und Tropfen ist nichts mehr */
  los: boolean;
}

/** Abstand nach innen zum Rand einer Lache (< 0 = draußen): ein zerlappter Kern, Finger mit Tropfen, Spritzer */
function lache(seed: number, R: number, o: { lappen: number; finger: number; weit: number }): (x: number, y: number) => number {
  const rng = mulberry32(seed * 977 + 5);
  const S: Spritzer[] = Array.from({ length: o.finger }, (_, i) => ({ a: ((i + rng() * 0.8) / o.finger) * TAU, d: R * (1 + rng() * o.weit), r: 1.2 + rng() ** 2 * 4.6, los: rng() < 0.62 }));
  return (x, y) => {
    const d = Math.hypot(x, y),
      a = Math.atan2(y, x);
    const c = Math.cos(a),
      s = Math.sin(a);
    const rand = R * (1 - o.lappen + o.lappen * 2 * (0.7 * cloud(c * 1.5 + 9, s * 1.5 + 9, seed, 811) + 0.3 * cloud(c * 5 + 9, s * 5 + 9, seed, 812)));
    let best = rand - d;
    for (const f of S) {
      const fx = Math.cos(f.a),
        fy = Math.sin(f.a);
      const l = x * fx + y * fy,
        q = Math.abs(y * fx - x * fy);
      // der Tropfen ist in Flugrichtung lang gezogen
      best = Math.max(best, f.r - Math.hypot((l - f.d) * 0.62, q));
      // der Finger: an der Lache breit, vor dem Tropfen dünn
      if (!f.los && l > 0 && l < f.d) best = Math.max(best, 0.7 + f.r * 0.5 + 5 * (1 - l / f.d) ** 2 - q);
    }
    return best;
  };
}

/** Eine Lache, die gerinnt: der Rand steht dick und dunkel, dahinter eine helle Haut, innen Schlieren und Klumpen */
function blut(k: number): Pix {
  const p = new Pix(N, N);
  const L = lache(3 + k * 4, 38, { lappen: 0.42, finger: 22, weit: 0.55 });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x + 0.5 - M,
      Y = y + 0.5 - M;
    const d = L(X, Y);
    if (d <= 0) continue;
    const n = trieb(X, Y, 13, k, 813),
      s = trieb(X * 1.8, Y * 0.8, 9, k, 814);
    let q = d < 1.2 ? 1 : d < 2.4 ? 2.4 : d < 4 ? 6 : 3.6;
    if (d >= 4) {
      q += s > 0.64 ? 1.2 : s < 0.36 ? -1.1 : 0;
      // Klumpen, und wo es schon trocken ist, reißt die Haut
      const g = trieb(X, Y, 3.2, k, 815);
      if (n > 0.6 && g > 0.56) q -= 1.7;
      else if (g > 0.84) q = 6;
    }
    p.set(x, y, ton(q));
  }
  return p;
}

/** Brandstelle: in der Mitte Asche und gesprungener Grund, nach außen schießt der Ruß in Strahlen davon */
function brand(k: number): Pix {
  const p = new Pix(N, N);
  const rng = mulberry32(61 + k * 13);
  const n = 58;
  const S = Array.from({ length: n }, (_, i) => {
    const a = ((i + rng() * 0.9) / n) * TAU,
      lang = i % 5 === 0;
    return { c: Math.cos(a), s: Math.sin(a), l: M * (lang ? 0.8 + rng() * 0.2 : 0.46 + rng() * 0.3), w: 1.6 + rng() * (lang ? 2.4 : 4), q: rng() };
  });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x + 0.5 - M,
      Y = y + 0.5 - M;
    const d = Math.hypot(X, Y);
    const kern = M * (0.36 + 0.16 * cloud((X / d) * 2 + 9, (Y / d) * 2 + 9, k, 821));
    // der Strahl, in dem man am tiefsten steckt
    let tief = kern - d,
      von = -1;
    S.forEach((t, i) => {
      const l = X * t.c + Y * t.s;
      if (l <= 0 || l > t.l) return;
      const e = t.w * (1 - l / t.l) ** 0.55 * 2 - Math.abs(Y * t.c - X * t.s);
      if (e > tief) {
        tief = e;
        von = i;
      }
    });
    const korn = trieb(X, Y, 1.7, k, 823),
      u = d / M;
    // zu den Enden hin zerfällt er in Flocken; dazwischen liegt noch feiner Staub
    if (tief <= 0 ? korn < 0.8 + (u - 0.5) * 0.4 || u > 0.9 : korn < (u - 0.42) * 0.95 - tief * 0.03) continue;
    let q = von < 0 ? 2.2 : 2 + S[von].q * 1.9 + (tief < 0.9 ? 0.8 : 0);
    if (tief <= 0) q = 3.6;
    q += (trieb(X, Y, 8, k, 824) - 0.5) * 1.8;
    if (u < 0.4) {
      const c = crack([X, Y, k * 40], 825, 15, 2, 0.03);
      if (c > 0) q = 0;
      else if (c < 0) q += 1.4;
      // Asche liegt obenauf
      if (korn > 0.66 && trieb(X, Y, 9, k, 826) > 0.5) q += 2.2;
    }
    p.set(x, y, ton(q));
  }
  return p;
}

/** Galle: sie frisst sich in den Boden. Der Rand steht hell – dort hört sie auf –, innen wirft sie Blasen und hat Löcher, in denen es dunkel ist */
function galle(k: number): Pix {
  const p = new Pix(N, N);
  const L = lache(31 + k * 7, 44, { lappen: 0.34, finger: 17, weit: 0.26 });
  const rng = mulberry32(91 + k);
  // Blasen liegen nebeneinander, nicht übereinander
  const B: [number, number, number][] = [];
  for (let i = 0; i < 400 && B.length < 34; i++) {
    const a = rng() * TAU,
      d = Math.sqrt(rng()) * 40,
      r = 1.6 + rng() ** 2 * 5;
    const x = Math.cos(a) * d,
      y = Math.sin(a) * d;
    if (B.every(([u, v, s]) => Math.hypot(u - x, v - y) > r + s + 0.6)) B.push([x, y, r]);
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x + 0.5 - M,
      Y = y + 0.5 - M;
    const d = L(X, Y);
    if (d <= 0) continue;
    const n = trieb(X, Y, 10, k, 831);
    let q = d < 1.3 ? 3 : d < 2.6 ? 6 : d < 4 ? 3.4 : 1.8 + (n > 0.6 ? 0.9 : n < 0.4 ? -0.9 : 0);
    if (d >= 4) {
      // zerfressener Grund
      const g = trieb(X, Y, 7, k, 832);
      if (g < 0.24) continue;
      if (g < 0.31) q = 0;
      else if (g < 0.35) q += 1.6;
      for (const [u, v, r] of B) {
        const e = Math.hypot(X - u, Y - v);
        if (e < r) q = e > r - 1.1 ? 4.4 : Math.hypot(X - u + r * 0.35, Y - v + r * 0.35) < r * 0.28 ? 6 : 1.2;
      }
    }
    p.set(x, y, ton(q));
  }
  return p;
}

export const fleckenDeko: Deko = Object.fromEntries([0, 1, 2].flatMap((k) => [
  ['splat' + k, () => blut(k)],
  ['brand' + k, () => brand(k)],
  ['galle' + k, () => galle(k)],
]));
