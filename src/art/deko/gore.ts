// Was beim Treffer durch die Luft fliegt, in voller Feinheit: der Schwall, mit dem es herausspritzt, und die Brocken, in die einer zerreißt.
//
// Schwall und Klumpen sind in Grau gezeichnet, das Spiel färbt sie in der Sorte, die gerade fließt (game/gore/juice.ts). Fleisch, Rippen, Darm
// und Auge haben ihre eigenen Farben. Brocken drehen sich in Vierteln, und jedes Viertel ist ein eigenes Bild: das Licht kommt immer von
// links oben, auch wenn der Brocken gerade kopfsteht.
import { Pix, ramp, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { Bildwerk, cloud, plate, TAU, turn, type Deko, type M3, type Skin, type V3 } from './werkzeug';

/** Bilder des Schwalls: klein (ein Treffer) und groß (ein Tod) */
export const SPURT_FRAMES = 6;

const GRAU = ramp('#363636', '#4c4c4c', '#6e6e6e', '#9a9a9a', '#cacaca', '#ffffff');

// ---------------------------------------------------------------- Schwall

/**
 * Ein Schwall reißt auf, wird zum Kranz und zerfällt in Tropfen. N = Kantenlänge, seed = welcher.
 * Er entsteht als Relief: jeder Strahl hebt die Fläche, wo zwei zusammenlaufen, werden sie eins – und erst darauf fällt das Licht.
 */
function schwall(N: number, seed: number, frame: number): Pix {
  const p = new Pix(N, N);
  const rng = mulberry32(seed);
  const c = N / 2;
  // (schon im ersten Bild reißt er auf: eine Kugel sähe nach Ball aus)
  const k = (frame + 1.6) / (SPURT_FRAMES + 0.6);
  // erst schnell, dann hängt es in der Luft – und sinkt
  const reach = 1 - (1 - k) ** 2.4;
  const sink = k * k * N * 0.1;
  const H = new Float32Array(N * N),
    G = new Float32Array(N * N);
  /** ein Tropfen Relief; g = Grundton dieses Strahls */
  const tupf = (x: number, y: number, r: number, g: number): void => {
    for (let Y = Math.max(0, Math.floor(y - r)); Y <= Math.min(N - 1, y + r); Y++) for (let X = Math.max(0, Math.floor(x - r)); X <= Math.min(N - 1, x + r); X++) {
      const d = Math.hypot(X + 0.5 - x, Y + 0.5 - y);
      if (d > Math.max(0.62, r)) continue;
      const h = 0.4 + Math.sqrt(Math.max(0, r * r - d * d));
      if (h > H[Y * N + X]) {
        H[Y * N + X] = h;
        G[Y * N + X] = g;
      }
    }
  };
  const jets = Math.round(N * 0.34);
  for (let i = 0; i < jets; i++) {
    const a = rng() * TAU,
      far = (0.35 + 0.65 * rng()) * N * 0.46,
      fat = (0.4 + rng()) * N * 0.036,
      lag = rng(),
      biegt = (rng() - 0.5) * 0.5;
    const r1 = far * reach,
      // vorn löst sich der Strahl vom Körper: hinter ihm wird es leer
      r0 = far * Math.max(0, reach - 0.42 + 0.3 * (1 - k) - lag * 0.12);
    const w = fat * (1.15 - k * 0.8);
    const g = lag > 0.8 ? 1 : lag > 0.42 ? 0.3 : -0.5;
    const an = (t: number): [number, number] => {
      const r = r0 + (r1 - r0) * t,
        b = a + biegt * t * k;
      return [c + Math.cos(b) * r, c + Math.sin(b) * 0.86 * r + sink * (0.4 + (0.1 + lag) * t)];
    };
    // der Strahl: hinten dünn, dann schnürt er sich ein, vorn hängt der Tropfen
    if (k < 0.78) {
      const n = Math.max(2, Math.ceil((r1 - r0) * 1.4));
      for (let j = 0; j <= n; j++) {
        const t = j / n,
          [x, y] = an(t);
        // wo er reißt, bleiben nur Perlen
        if (k > 0.5 && cloud(t * 5 + i * 3.1, k * 2, 0, seed) < (k - 0.42) * 1.5) continue;
        tupf(x, y, w * (0.24 + 0.5 * t) + 0.2, g - 0.6 * (1 - t));
      }
    }
    if (w > 0.4) {
      const [x, y] = an(1);
      tupf(x, y, w, g);
    }
    // Spritzer eilen voraus
    for (let j = 0; j < 2; j++) {
      const q = rng(),
        v = 1 + 0.24 * q * (0.4 + k),
        b = a + (rng() - 0.5) * 0.34,
        r = (0.35 + rng() * 0.9) * (1.2 - k * 0.75) * (N / 60);
      if (r > 0.3) tupf(c + Math.cos(b) * r1 * v, c + Math.sin(b) * 0.86 * r1 * v + sink * (0.5 + q), r, g);
    }
  }
  // die Haut dazwischen: anfangs spannt sie sich von Strahl zu Strahl, dann bekommt sie Löcher und zerreißt
  const haut = N * 0.43 * reach;
  const kern = N * 0.15 * (1 - k * 1.2);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x + 0.5 - c,
      Y = (y + 0.5 - c - sink * 0.6) / 0.86,
      d = Math.hypot(X, Y);
    if (d > haut) continue;
    const u = X / (N / 13) + 20,
      v = Y / (N / 13) + 20;
    const n = cloud(u + cloud(u, v, 3, seed), v + cloud(u, v, 5, seed), 0, seed + 1);
    if (n > 1.02 - k * 1.3 - (d / haut) * 0.46 + (d < kern ? Math.max(0.1, 0.6 - k * 1.4) : 0)) continue;
    // Wülste und Falten, wo sie sich staut
    const f = cloud(u * 2.1 + 2 * n, v * 2.1 + 9, 0, seed + 2);
    const i = y * N + x,
      h = 0.4 + (d < kern ? 1 + 4 * f : 0.5 + 1.8 * f * (1 - d / haut));
    if (h > H[i]) {
      H[i] = h;
      G[i] = d < kern ? -0.4 : -0.9;
    }
  }
  const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= N || y >= N ? 0 : H[y * N + x]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const h = at(x, y);
    if (!h) continue;
    const gx = at(x + 1, y) - at(x - 1, y),
      gy = at(x, y + 1) - at(x, y - 1);
    const l = (gx * 0.55 + gy * 0.72 + 0.5) / Math.hypot(gx, gy, 1);
    // Nasses glänzt: der Schein sitzt klein und hart am oberen Rand
    p.set(x, y, GRAU[l > 0.9 && h > 1.3 ? 5 : clamp(Math.round(2.1 + l * 1.7 + G[y * N + x]), 0, 4)]);
  }
  return p;
}

// ---------------------------------------------------------------- Brocken

const FLEISCH = ramp('#24040a', '#4a0a10', '#7a1218', '#a92228', '#cf4249', '#ee9a9c');
const FETT = ramp('#5a2a1c', '#9a6a40', '#cda56c', '#ead09a', '#f8ebca');
const BEIN = ramp('#3a2a1c', '#7a6446', '#b09a70', '#d9c79c', '#f2e7c8', '#fffaea');
const AUGE = ramp('#5a4a48', '#9a8a84', '#cfc4ba', '#ebe2d6', '#fffdf6');
const DUNKEL = ramp('#12030a', '#240610', '#3a0a14');

/** Womit ein Brocken gebaut wird: alles in seinem eigenen Raum, gedreht wird erst beim Zeichnen */
class Brocken {
  readonly b = new Bildwerk();
  constructor(private readonly m: M3) {}
  /** Zeichnung, die am Brocken klebt: q = der Ort in seinem eigenen Raum */
  private heim(s?: Skin): Skin | undefined {
    const { m } = this;
    return s && ((t, w, up) => s(t, [w[0] * m[0][0] + w[1] * m[0][1], w[0] * m[1][0] + w[1] * m[1][1], w[2]], up));
  }
  orb(c: V3, h: V3, R: Col[], s?: Skin, group = 1): void {
    this.b.orb(turn(this.m, c), h, R, this.heim(s), { group, m: this.m });
  }
  zug(P: V3[], r: [number, number] | ((t: number) => number), R: Col[], s?: Skin, group = 1): void {
    this.b.path(P.map((v) => turn(this.m, v)), r, R, this.heim(s), { group, step: 4 });
  }
}

/** Rohes Fleisch: Fasern längs (Richtung a), Adern aus Fett, nass */
const fleisch = (seed: number, a: number, F: Col[], fett = 0.7): Skin => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return (t, w) => {
    const l = w[0] * c + w[1] * s,
      q = -w[0] * s + w[1] * c;
    const n = cloud(q / 1.1 + 30, l / 5 + 30, w[2] / 2, seed);
    const v = cloud(q / 3 + 2 * n * 0.3 + 30, l / 9 + 30, 0, seed + 1);
    // der Glanz bleibt, wo er ist
    if (t.l > 0.9) t.l = 1;
    else if (v > fett) {
      t.ramp = F;
      t.l = 0.25 + t.l * 0.6 + (n - 0.5) * 0.3;
    } else t.l = clamp(t.l * 0.86 + 0.04 + (n > 0.62 ? 0.14 : n < 0.36 ? -0.2 : 0), 0, 0.84);
  };
};
const bein: Skin = (t, w) => {
  t.l += cloud(w[0] / 1.8 + 9, w[1] / 1.8 + 9, w[2] / 2, 841) > 0.72 ? -0.24 : 0.04;
};

type Bau = (p: Brocken) => void;
interface Teil {
  w: number;
  h: number;
  bau: Bau;
}

const klumpen = (R: Col[], F: Col[]): Bau => (p) => {
  const S = fleisch(859, 0.5, F, 0.72);
  p.orb([0.6, -0.4, 0], [6.6, 5.2, 5], R, S);
  p.orb([-3.4, 1.4, 1.6], [3.8, 3.8, 3.8], R, S);
  p.orb([4, 1, 1.4], [3, 3.2, 3.4], R, S);
  p.orb([2.4, -3, 1], [3.6, 2.6, 3.2], R, S);
  // Fetzen, die beim Reißen stehen blieben
  p.zug([[-5, -2, 1], [-7, -3.8, 1.4]], [1.3, 0.5], R, S);
  p.zug([[3, 3.4, 1], [4.6, 5.8, 1]], [1.2, 0.5], R, S);
};
const fetzen = (R: Col[], F: Col[]): Bau => (p) => {
  const S = fleisch(845, -0.42, F, 0.66);
  p.zug([[-6.4, 3.4, 0], [-1, 0.8, 0.6], [6, -2.6, 0]], (t) => 3 + 1.4 * Math.sin(Math.PI * t), R, S);
  p.orb([-3.4, 3, 1], [3.4, 2.8, 3.2], R, S);
  // ausgefranst: Sehnen
  for (const [a, b] of [[[6, -2, 1], [9, -1.4, 1]], [[6.4, -3.6, 1], [8.8, -5.4, 1]], [[-7, 3.6, 0], [-9.2, 5.4, 0]], [[-7, 2, 0], [-9, 1, 0]]] as [V3, V3][]) p.zug([a, b], [1.2, 0.5], R, S);
};

const TEILE: Record<string, Teil> = {
  lump: { w: 18, h: 16, bau: klumpen(FLEISCH, FETT) },
  chunk: { w: 22, h: 16, bau: fetzen(FLEISCH, FETT) },
  // Knochen mit Fleisch daran: das Gelenk steht heraus
  shank: { w: 26, h: 18, bau: (p) => {
    const S = fleisch(848, 0.44, FETT, 0.68);
    p.zug([[-2, -1.6, 0], [4, 1.4, 0], [9, 4.4, 0]], [1.7, 1.5], BEIN, bein, 2);
    p.orb([10.4, 3.6, 0.4], [2, 1.9, 2], BEIN, bein, 2);
    p.orb([8.6, 6, 0.4], [1.9, 1.8, 2], BEIN, bein, 2);
    p.zug([[-8.6, -4.6, 0], [-3.4, -2.8, 0.4], [2.6, 0.6, 0]], (t) => 2.7 + 1.3 * Math.sin(Math.PI * t) + 0.5 * Math.sin(t * 11), FLEISCH, S);
    p.orb([-5.4, -1.4, 1.2], [3.2, 2.2, 2.6], FLEISCH, S);
    // abgerissen: Sehnen und Fetzen in beide Richtungen
    for (const [a, b] of [[[1.6, 2.6, 1.4], [5.6, 5.4, 1.6]], [[2, -1.2, 1.4], [6.6, 0, 1.6]], [[-1, -4.6, 1], [0.6, -7.4, 1]], [[-7.6, -1.4, 0], [-10.6, 0.6, 0]], [[-5, -6.4, 1], [-6.4, -8, 1]]] as [V3, V3][]) p.zug([a, b], [1.2, 0.5], FLEISCH, S);
    // unten sieht man den Knochen im Anschnitt
    p.orb([-10.6, -5.4, 1], [1.6, 1.9, 1.7], BEIN, (t) => (Math.hypot(t.x, t.y) < 0.8 ? DUNKEL[2] : undefined), 3);
  } },
  // ein Stück Brustkorb: drei Rippen, an einer Seite noch das Fleisch
  ribs: { w: 24, h: 20, bau: (p) => {
    const S = fleisch(851, 0, FETT, 0.7);
    for (const [k, h] of [[-1, 6.2], [0, 7.4], [1, 5]] as const) p.zug([[k * 7, -5, -1], [k * 7 - 1.6, 0, 1.6], [k * 6.4 - 0.4, h, 0.4]], (t) => 1.7 - 0.5 * t, BEIN, bein, 10 + k);
    // zwischen den Rippen: Häute
    for (const k of [-1, 0]) p.orb([k * 7 + 3, -2.6, 0], [3, 3.4, 1], DUNKEL, (t) => void (t.l = 0.4 + t.l * 0.6), 20);
    p.zug([[-8.6, -5.4, 0], [0, -6, 1.4], [8.8, -5, 0]], (t) => 2.5 + 0.9 * Math.sin(t * 9), FLEISCH, S);
    p.zug([[8.6, -4, 0], [10, -1.6, 0]], [1.1, 0.5], FLEISCH, S);
  } },
  // ein Stück Darm: in Wülste geschnürt, nass, ein Ende ist aufgerissen
  gut: { w: 28, h: 16, bau: (p) => {
    const L = (t: number): number => 2.5 + 0.55 * Math.sin(t * 34);
    p.zug([[-10.4, 1, 0], [-7.4, 3.6, 0], [-4, 0, 0.6], [-1, -3, 0.6], [3, -0.4, 0], [5.4, 3.2, 0], [8.6, 1.4, 0], [10.2, -2.6, 0]], L, FLEISCH, (t, w) => {
      const g = cloud(w[0] / 1.6 + 9, w[1] / 1.6 + 9, 0, 853);
      if (t.l > 0.94) t.l = 1;
      else t.l = clamp(t.l * 0.9 + (g > 0.64 ? 0.14 : g < 0.36 ? -0.24 : 0), 0, 0.8);
    });
    p.orb([10.2, -3.8, 1.6], [1.7, 1.2, 1], DUNKEL, undefined, 3);
  } },
  bone: { w: 24, h: 12, bau: (p) => {
    p.zug([[-8, 0, 0], [0, -0.5, 0], [8, 0, 0]], (t) => 1.9 - 0.5 * Math.sin(Math.PI * t), BEIN, (t, w, up) => {
      // ein Sprung quer über den Schaft
      if (Math.abs(w[0] - 2 - w[1] * 0.7) < 0.5) return BEIN[1];
      return bein(t, w, up);
    });
    for (const s of [-1, 1]) for (const y of [-1.7, 1.9]) p.orb([s * 9, y, 0], [2, 2, 2.1], BEIN, bein);
  } },
  // ein Auge, der Nerv hängt noch daran
  ball: { w: 16, h: 14, bau: (p) => {
    p.zug([[3, -2, -1], [5, -4.4, -1], [6.4, -3.2, -1]], [1.2, 0.6], FLEISCH, undefined, 2);
    p.orb([-1, 0.6, 0], [4.9, 4.8, 4.8], AUGE, (t, w) => {
      const d = Math.hypot(w[0] + 1.6, w[1] - 0.8);
      if (d < 1.2) return 0x0c0606;
      if (w[0] < -2 && w[1] > 1.6 && d < 2.2) return 0xffffff;
      if (d < 2.5) return d > 2 ? 0x6a4408 : w[1] > 0.8 ? 0xb07a14 : 0xe6b030;
      // Adern laufen vom Rand herein
      if (d > 3.2 && Math.abs(cloud(w[0] / 1.5 + 9, w[1] / 1.5 + 9, 0, 855) - 0.5) < 0.09) return d > 4.2 ? 0xa02028 : 0xd06a68;
      t.l = 0.3 + t.l * 0.7;
    }, 1);
  } },
  // dasselbe in Grau: für alles, was kein Fleisch ist
  glump: { w: 18, h: 16, bau: klumpen(GRAU, GRAU) },
  gchunk: { w: 22, h: 16, bau: fetzen(GRAU, GRAU) },
};
export type Piece = 'lump' | 'chunk' | 'shank' | 'ribs' | 'gut' | 'bone' | 'ball' | 'glump' | 'gchunk';

function teil(t: Teil, r: number): Pix {
  // im Uhrzeigersinn, je Viertel eins weiter
  const c = [1, 0, -1, 0][r],
    s = [0, 1, 0, -1][r];
  const p = new Brocken([[c, -s, 0], [s, c, 0], [0, 0, 1]]);
  t.bau(p);
  const [w, h] = r & 1 ? [t.h, t.w] : [t.w, t.h];
  return plate(p.b, w, h, { ax: w / 2, ay: h / 2 });
}

export const goreDeko: Deko = {
  ...Object.fromEntries([0, 1].flatMap((v) => Array.from({ length: SPURT_FRAMES }, (_, f) => [
    [`spurt${v}_${f}`, () => schwall(60, 11 + v * 7, f)] as const,
    [`gush${v}_${f}`, () => schwall(96, 41 + v * 5, f)] as const,
  ]).flat())),
  ...Object.fromEntries(Object.entries(TEILE).flatMap(([n, t]) => [0, 1, 2, 3].map((r) => [`gib_${n}${r}`, () => teil(t, r)]))),
};
