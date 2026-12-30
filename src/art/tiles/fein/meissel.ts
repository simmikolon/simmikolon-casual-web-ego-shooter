// Der Meißel: feine Kacheln, die ein Relief sind. Statt Farben setzt man Höhen – Quader, Rillen, Kerben, Risse, Buckel –, und das Licht von
// links oben macht daraus Kanten, Schatten und Flächen, für jede Kachel dasselbe. Wie überall im Spiel gibt es keine Zwischentöne: das Licht
// wählt eine Stufe der Farbrampe, der Stein selbst (ein hellerer Quader, eine Rußfahne) verschiebt sie um eine halbe.
//
// Alles kachelt: Rauschen und Höhen laufen über den Rand hinaus auf der anderen Seite weiter. Damit auch verschiedene Kacheln aneinanderpassen,
// wackeln Fugen überall nach demselben Rauschen (WACKEL), und Quader, die über den Rand reichen, bekommen ihren Ton nach ihrem Ort.
import { Pix, type Col } from '../../../gfx/pix';
import { mulberry32 } from '../../../core/util';
import { cell } from '../../deko/werkzeug';
import { HEAT, tileNoise } from '../common';
import { FEIN } from './werk';

/** Rauschen 0..1 über die Kachel: nx × ny Buckel, an allen Rändern nahtlos; x und y in Bildpunkten */
export function rauschen(seed: number, nx: number, ny = nx): (x: number, y: number) => number {
  const n = tileNoise(seed, nx, ny);
  return (x, y) => n(x / FEIN, y / FEIN);
}
const WACKEL_X = rauschen(8101, 12),
  WACKEL_Y = rauschen(8102, 12),
  RISPE = rauschen(8103, 28);

/** Bruchflächen: n × n Zellen je Kachel, jede eine ebene Fläche mit eigener Neigung (bis zu 1). Gibt die Höhe in Punkten */
export function bruch(seed: number, n: number, ny = n): (x: number, y: number) => number {
  const z = zellen(seed, n, ny);
  return (x, y) => {
    const [, , k, dx, dy] = z(x, y);
    return ((cell(k, 3, 0, seed) - 0.5) * 2 * dx * FEIN) / n + ((cell(k, 4, 0, seed) - 0.5) * 2 * dy * FEIN) / ny + (cell(k, 5, 0, seed) - 0.5) * 1.6;
  };
}

/** Zellen (n × ny je Kachel): Abstand zur nächsten Mitte und zur zweitnächsten, in Zellen, welche es ist und wo darin man steht. Nahtlos */
export function zellen(seed: number, n: number, ny = n): (x: number, y: number) => [number, number, number, number, number] {
  // wo die Mitten liegen, einmal ausgerechnet: jeder Punkt fragt neun davon ab
  const P = new Float64Array(n * ny * 2);
  for (let J = 0; J < ny; J++) for (let I = 0; I < n; I++) (P[(J * n + I) * 2] = 0.15 + 0.7 * cell(I, J, 1, seed)), (P[(J * n + I) * 2 + 1] = 0.15 + 0.7 * cell(I, J, 2, seed));
  return (x, y) => {
    const u = (x / FEIN) * n,
      v = (y / FEIN) * ny,
      X = Math.floor(u),
      Y = Math.floor(v);
    let a = 9,
      b = 9,
      k = 0,
      dx = 0,
      dy = 0;
    for (let j = Y - 1; j <= Y + 1; j++) for (let i = X - 1; i <= X + 1; i++) {
      const o = ((((j % ny) + ny) % ny) * n + (((i % n) + n) % n)) * 2,
        p = i + P[o],
        q = j + P[o + 1],
        d = Math.sqrt((p - u) * (p - u) + (q - v) * (q - v));
      if (d < a) {
        b = a;
        a = d;
        k = (((i % n) + n) % n) + (((j % ny) + ny) % ny) * n;
        dx = u - p;
        dy = v - q;
      } else if (d < b) b = d;
    }
    return [a, b, k, dx, dy];
  };
}

/** Ein Quader in Bildpunkten; er darf über den Rand der Kachel reichen. ton = Stufen heller oder dunkler als die anderen */
export interface Quader {
  x: number;
  y: number;
  w: number;
  h: number;
  ton?: number;
}
/** Wie Quader behauen sind */
export interface Hieb {
  /** Breite der Fuge */
  fuge?: number;
  /** Rundung der Ecken */
  rund?: number;
  /** so breit ist die gebrochene Kante, so hoch steht der Stein */
  kante?: number;
  hoch?: number;
  /** so weit wackeln seine Ränder */
  wackel?: number;
  /** Unterschied der Töne von Stein zu Stein, in Stufen */
  ton?: number;
  /** ausgebrochene Kanten je Stein */
  scharten?: number;
  /** wie tief der Stein verwittert ist, und wie viele Bruchflächen er hat (je Kachel, in jeder Richtung) */
  rau?: number;
  platten?: number;
}

/** abgerundetes Rechteck: Abstand nach innen (> 0 = drin) */
const innen = (x: number, y: number, a: number, b: number, r: number): number => {
  const u = Math.abs(x) - a + r,
    v = Math.abs(y) - b + r;
  return r - Math.hypot(Math.max(0, u), Math.max(0, v)) - Math.min(0, Math.max(u, v));
};

export interface Licht {
  /** Stufe einer ebenen Fläche in Höhe `ref` */
  base?: number;
  ref?: number;
  /** wie stark Kanten und Mulden zeichnen */
  k?: number;
  /** wie weit Schatten fallen (0 = keine) */
  schatten?: number;
}

export class Meissel {
  readonly h: Float32Array;
  /** Verschiebung des Tons in Stufen */
  readonly ton: Float32Array;
  /** welche Farbrampe */
  readonly stoff: Uint8Array;
  /** 1 = hier liegt eine Fuge (nach quader) */
  readonly fuge: Uint8Array;
  /** fertig gemalt (Glut, Metallglanz): hier rechnet das Licht nicht mehr; -1 = nein */
  readonly fest: Int32Array;

  constructor(readonly rampen: Col[][], readonly w = FEIN, readonly b = FEIN) {
    this.h = new Float32Array(w * b);
    this.ton = new Float32Array(w * b);
    this.stoff = new Uint8Array(w * b);
    this.fuge = new Uint8Array(w * b);
    this.fest = new Int32Array(w * b).fill(-1);
  }
  i(x: number, y: number): number {
    return (((y % this.b) + this.b) % this.b) * this.w + (((x % this.w) + this.w) % this.w);
  }
  /** jeder Punkt: x und y sind seine Mitte */
  alle(f: (x: number, y: number, i: number) => void): this {
    for (let y = 0; y < this.b; y++) for (let x = 0; x < this.w; x++) f(x + 0.5, y + 0.5, y * this.w + x);
    return this;
  }
  /** Punkte eines Rechtecks, über die Ränder hinweg; x und y zählen weiter, wie sie sind */
  feld(x0: number, y0: number, w: number, h: number, f: (x: number, y: number, i: number) => void): this {
    for (let y = Math.floor(y0); y < y0 + h; y++) for (let x = Math.floor(x0); x < x0 + w; x++) f(x + 0.5, y + 0.5, this.i(x, y));
    return this;
  }
  /** Farbe, die bleibt, wie sie ist */
  male(x: number, y: number, c: Col): void {
    this.fest[this.i(Math.floor(x), Math.floor(y))] = c;
  }

  /** Mauerwerk oder Pflaster aus Quadern. Was dazwischen liegt, ist Fuge (Höhe 0) */
  quader(Q: Quader[], seed: number, o: Hieb = {}): this {
    const { fuge = 1.2, rund = 2.6, kante = 2, hoch = 3, wackel = 2.2, ton = 0.8, scharten = 1.2, rau = 1, platten = 7 } = o;
    // Mörtel: bröselig, hier und da steht er bis fast an die Kante
    const moertel = rauschen(8104, 20),
      krume = rauschen(8105, 32);
    this.alle((x, y, i) => {
      if (this.h[i] <= 0) this.fuge[i] = 1;
      if (this.h[i] <= 0) this.h[i] = moertel(x, y) > 0.56 ? 0.9 + (krume(x, y) > 0.6 ? 0.7 : 0) : 0;
    });
    const eigen = [rauschen(seed + 1, 22), bruch(seed + 3, platten)] as const,
      allen = [rauschen(8106, 22), bruch(8107, platten)] as const;
    Q.forEach((q, n) => {
      const cx = q.x + q.w / 2,
        cy = q.y + q.h / 2,
        a = q.w / 2 - fuge / 2,
        b = q.h / 2 - fuge / 2;
      // wer über den Rand reicht, sieht in jeder Kachel desselben Musters gleich aus
      const quer = q.x < 0 || q.y < 0 || q.x + q.w > this.w || q.y + q.h > this.b;
      const [korn, flach] = quer ? allen : eigen;
      const rng = mulberry32(quer ? 8200 + Math.round(((q.y + this.b) % this.b) * 7 + ((q.x + this.w) % this.w)) : seed * 31 + n * 101);
      const T = (q.ton ?? 0) + (rng() - 0.5) * 2 * ton,
        kx = (rng() - 0.5) * 0.05,
        ky = (rng() - 0.5) * 0.05;
      const S: [number, number, number][] = [];
      for (let k = 0; k < scharten + rng() * scharten; k++) {
        const s = rng() * 2 - 1,
          r = 2 + rng() * 3.4;
        S.push(rng() < 0.5 ? [s * a, (rng() < 0.5 ? -1 : 1) * (b + r * 0.35), r] : [(rng() < 0.5 ? -1 : 1) * (a + r * 0.35), s * b, r]);
      }
      this.feld(q.x - 2, q.y - 2, q.w + 4, q.h + 4, (x, y, i) => {
        const X = x - cx + (WACKEL_X(x, y) - 0.5) * wackel,
          Y = y - cy + (WACKEL_Y(x, y) - 0.5) * wackel;
        let d = innen(X, Y, a, b, rund) + (RISPE(x, y) - 0.5) * 0.9;
        for (const [sx, sy, r] of S) d = Math.min(d, Math.hypot(X - sx, Y - sy) - r + (korn(x, y) - 0.5) * 1.6);
        if (d <= 0) return;
        const e = Math.min(1, d / kante);
        const h = hoch * Math.sin((e * Math.PI) / 2) + kx * X + ky * Y + rau * e * (flach(x, y) * 0.24 - (korn(x, y) > 0.86 ? 1.1 : 0));
        this.h[i] = Math.max(0.6, h);
        this.fuge[i] = 0;
        this.ton[i] = T;
      });
    });
    return this;
  }

  /** Läuferverband: Steine von w × hh Punkten, jede zweite Reihe um die Hälfte versetzt. Die Fugen liegen, wo sie in den groben Kacheln liegen */
  static verband(w: number, hh: number, B = FEIN): Quader[] {
    const o: Quader[] = [];
    for (let r = 0; r < B / hh; r++) for (let c = 0; c < FEIN / w; c++) o.push({ x: c * w + (r & 1 ? w / 2 : 0), y: r * hh, w, h: hh });
    return o;
  }

  /** Ein Riss von (x, y) in Richtung a, L lang, der sich verästelt; tief in Punkten. Gibt seinen Verlauf zurück */
  riss(x: number, y: number, a: number, L: number, seed: number, o: { tief?: number; ast?: number; krumm?: number } = {}): [number, number][] {
    const { tief = 2.2, ast = 0.1, krumm = 0.55 } = o;
    const rng = mulberry32(seed);
    const P: [number, number][] = [];
    let b = a;
    for (let s = 0; s < L; s++) {
      const k = Math.sin(Math.PI * Math.min(1, 0.12 + (s / L) * 0.88));
      const i = this.i(Math.floor(x), Math.floor(y));
      this.h[i] = Math.min(this.h[i], this.h[i] - tief * (0.4 + 0.6 * k));
      P.push([x, y]);
      if (s > 3 && rng() < ast) this.riss(x, y, b + (rng() < 0.5 ? -1 : 1) * (0.6 + rng() * 0.6), (L - s) * (0.3 + rng() * 0.4), seed + s * 7 + 1, { tief: tief * 0.7, ast: ast * 0.5, krumm });
      if (rng() < 0.3) b = a + (rng() - 0.5) * 2 * krumm * 1.6;
      x += Math.cos(b);
      y += Math.sin(b);
    }
    return P;
  }

  /** Ein Riss, in dem die Glut steht: in der Mitte breit und heiß, zu den Enden hin erloschen; der Stein daneben ist verglüht */
  glutriss(x: number, y: number, a: number, L: number, seed: number, o: { heiss?: number; ast?: number; krumm?: number } = {}): this {
    const { heiss = 3.4, ast = 0.12, krumm = 0.6 } = o;
    const rng = mulberry32(seed);
    let b = a;
    for (let s = 0; s < L; s++) {
      const k = Math.sin(Math.PI * (0.06 + (s / L) * 0.9)) * heiss + (rng() - 0.5) * 0.8;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const d = Math.hypot(dx, dy),
          i = this.i(Math.floor(x) + dx, Math.floor(y) + dy);
        const t = k - d * (heiss > 3 ? 1.5 : 1.9);
        if (t > 0) this.fest[i] = Math.max(this.fest[i], HEAT[Math.min(5, Math.floor(t * 1.35))]);
        else if (d < 3 && this.fest[i] < 0) this.ton[i] = Math.min(this.ton[i], -0.5 - (3 - d) * 0.4);
      }
      if (s > 4 && rng() < ast) this.glutriss(x, y, b + (rng() < 0.5 ? -1 : 1) * (0.7 + rng() * 0.6), (L - s) * (0.35 + rng() * 0.35), seed + s * 13 + 1, { heiss: heiss * 0.62, ast: 0, krumm });
      if (rng() < 0.34) b = a + (rng() - 0.5) * 3.2 * krumm;
      x += Math.cos(b);
      y += Math.sin(b);
    }
    return this;
  }

  /** Ein Zeichen aus Strichen, in den Stein gehauen; F = womit es gefüllt ist (vom Rand zur Mitte). s = Bildpunkte je Einheit */
  zeichen(x0: number, y0: number, Z: Strich[], s: number, F: Col[], o: { r?: number; hof?: number } = {}): this {
    const r = o.r ?? 1.3,
      hof = o.hof ?? 1.2;
    const [w, h] = [Math.max(...Z.map((z) => Math.max(z[0], z[2]))), Math.max(...Z.map((z) => Math.max(z[1], z[3])))];
    return this.feld(x0 - 4, y0 - 4, w * s + 8, h * s + 8, (x, y, i) => {
      let d = 99;
      for (const [ax, ay, bx, by] of Z) {
        const px = x0 + ax * s,
          py = y0 + ay * s,
          dx = (bx - ax) * s,
          dy = (by - ay) * s;
        const t = Math.max(0, Math.min(1, ((x - px) * dx + (y - py) * dy) / (dx * dx + dy * dy || 1)));
        // zu den Enden hin läuft der Strich schmal aus, wie vom Meißel
        d = Math.min(d, Math.hypot(x - px - dx * t, y - py - dy * t) + (t > 0.9 || t < 0.1 ? 0.25 : 0));
      }
      if (d < r) this.fest[i] = F[Math.min(F.length - 1, Math.floor((1 - d / r) * F.length * 1.3))];
      else if (d < r + hof) this.h[i] -= 1.8;
    });
  }

  /** Eine Kerbe (h < 0) oder ein Grat (h > 0) von a nach b, r breit */
  kerbe(x0: number, y0: number, x1: number, y1: number, r: number, h: number): this {
    const dx = x1 - x0,
      dy = y1 - y0,
      q = dx * dx + dy * dy || 1;
    return this.feld(Math.min(x0, x1) - r - 1, Math.min(y0, y1) - r - 1, Math.abs(dx) + 2 * r + 2, Math.abs(dy) + 2 * r + 2, (x, y, i) => {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / q));
      const d = Math.hypot(x - x0 - dx * t, y - y0 - dy * t) / r;
      if (d < 1) this.h[i] += h * (1 - d * d);
    });
  }

  /** Waagrechte Profile über die ganze Breite: Zeile y → Höhe; so entstehen Gesimse, die in jeder Kachel gleich liegen */
  profil(y0: number, H: number[], o: { ton?: number; stoff?: number; rau?: number; seed?: number } = {}): this {
    const n = rauschen(8300 + (o.seed ?? 0), 20, 32),
      m = rauschen(8301 + (o.seed ?? 0), 9, 4);
    H.forEach((h, k) => {
      for (let x = 0; x < this.w; x++) {
        const i = this.i(x, y0 + k);
        // bestoßen: an manchen Stellen fehlt ein Stück der Kante
        const chip = m(x, y0 + k) > 0.74 && k < H.length - 1 ? Math.min(0, (H[k + 1] ?? h) - h) * 0.7 : 0;
        this.h[i] = h + chip + (n(x, y0 + k) - 0.5) * (o.rau ?? 0.7);
        this.ton[i] = (o.ton ?? 0) + (m(x + 20, y0) - 0.5) * 0.5;
        if (o.stoff !== undefined) this.stoff[i] = o.stoff;
        this.fest[i] = -1;
      }
    });
    return this;
  }

  /** Ruß, Wasser oder Asche laufen in Fahnen herab: k < 0 dunkler, > 0 heller. from = Zeile, an der sie beginnen, nach L Punkten sind sie weg */
  fahnen(seed: number, k: number, from = 0, L = 999, viel = 0.36): this {
    const n = rauschen(seed, 14, 2),
      m = rauschen(seed + 1, 24, 6);
    return this.alle((x, y, i) => {
      const t = (((y - from) % this.b) + this.b) % this.b;
      const v = n(x, y) * 0.75 + m(x, y) * 0.25 - (L < 900 ? t / L : 0) * 0.5;
      if (v > 1 - viel) this.ton[i] += k;
    });
  }

  /** Setzt das Licht: aus Höhe und Ton wird eine Stufe der Rampe */
  bild(o: Licht = {}): Pix {
    const { base = 2.1, ref = 3, k = 1.2, schatten = 1 } = o;
    const p = new Pix(this.w, this.b);
    const S = new Float32Array(this.w * this.b);
    this.alle((X, Y, i) => {
      const x = X - 0.5,
        y = Y - 0.5;
      const h = this.h[i];
      const gx = h - this.h[this.i(x - 1, y)],
        gy = h - this.h[this.i(x, y - 1)];
      let l = base + Math.max(-1.9, Math.min(1.9, k * (0.55 * gx + 0.85 * gy))) + Math.max(-2.4, Math.min(0.6, (h - ref) * 0.55));
      if (schatten) {
        let s = 0;
        for (let q = 1; q <= 5; q++) s = Math.max(s, this.h[this.i(Math.round(x - q * 0.6), y - q)] - q * 1.05 - h);
        if (s > 0.25) l -= Math.min(1.5, s * 0.8) * schatten;
      }
      S[i] = l;
    });
    this.alle((X, Y, i) => {
      const x = X - 0.5,
        y = Y - 0.5;
      if (this.fest[i] >= 0) return p.set(x, y, this.fest[i]);
      const R = this.rampen[this.stoff[i]];
      // das Licht springt in ganzen Stufen, der Ton in halben; ein einzelner Punkt, den keiner stützt, richtet sich nach seinen Nachbarn
      const q = (v: number): number => Math.round(v);
      let l = q(S[i]);
      const a = q(S[this.i(x - 1, y)]),
        b = q(S[this.i(x + 1, y)]),
        c = q(S[this.i(x, y - 1)]),
        d = q(S[this.i(x, y + 1)]);
      if (l !== a && l !== b && l !== c && l !== d && a === b && c === d) l = a;
      p.set(x, y, stufe(R, l + Math.round(this.ton[i] * 2) / 2));
    });
    return p;
  }
}

/** Ein Strich eines Zeichens: von (x, y) nach (x, y) */
export type Strich = [number, number, number, number];
/** Die drei Zeichen der Gruft (RUNES in common.ts) als Striche, im selben Raster von 7 × 9 */
export const ZEICHEN: Strich[][] = [
  [[3, 1, 3, 8], [0, 2, 1.7, 0.2], [1.7, 0.2, 3, 1.4], [3, 1.4, 4.3, 0.2], [4.3, 0.2, 6, 2], [3, 3.6, 0, 6.2], [3, 3.6, 6, 6.2]],
  [[0, 0, 6, 6], [6, 0, 0, 6], [3, 3.6, 3, 8], [1.6, 8, 4.4, 8]],
  [[3, 0, 3, 7], [3, 0, 0, 3.2], [3, 0, 6, 3.2], [0.6, 6, 5.4, 6], [3, 7, 1.6, 8.4], [3, 7, 4.4, 8.4]],
];

/** Stufe einer Rampe, auch auf halbem Weg zwischen zweien */
export function stufe(R: Col[], l: number): Col {
  const v = Math.max(0, Math.min(R.length - 1, l)),
    a = Math.floor(v);
  if (v - a < 0.25) return R[a];
  const c = R[a],
    d = R[a + 1];
  const m = (s: number): number => (((c >> s) & 255) + ((d >> s) & 255)) >> 1;
  return (m(16) << 16) | (m(8) << 8) | m(0);
}
