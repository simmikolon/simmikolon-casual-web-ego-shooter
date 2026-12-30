// Werkzeug für die Kulisse: Standbilder, Gebein, Bäume und Laub, so fein gezeichnet wie die Gegner – 64 Bildpunkte je Schritt.
//
// Was einen Körper hat (Statuen, Skelette, Äste), ist eine Gliederpuppe (puppe.ts) und bekommt von dort Licht, Schlagschatten und Kontur;
// was flach ist (Blätter, Blüten, Halme), wird von Hand gesetzt. Einheit ist ein Bildpunkt, y = 0 ist der Boden, z zeigt zum Betrachter.
//
// Flächen sind gezeichnet, nicht gesprenkelt: Flechten, Risse und Furchen folgen einem weichen Rauschen (cloud), haben also einen Rand
// und eine Richtung. Einzelne Zufallspunkte sehen auf diese Nähe aus wie eine Bildstörung.
import { EMI, Pix, type Col } from '../../gfx/pix';
import { clamp } from '../../core/util';
import { add, along, mix, mul, norm, Puppet, rot, sub, turn, len, type M3, type Spot, type V3 } from '../puppe';

/** Bilder der Kulisse: Name im Spiel und wer es zeichnet (erst, wenn eine Karte es braucht) */
export type Deko = Record<string, () => Pix>;

export const ID: M3 = rot(0, 0, 0);
export const TAU = Math.PI * 2;

// ---------------------------------------------------------------- Rauschen

/** Würfelwurf 0..1 für eine Zelle des Raums (ganze Zahlen) */
export const cell = (x: number, y: number, z: number, s: number): number => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const ease = (t: number): number => t * t * (3 - 2 * t);
/** weiches Rauschen 0..1, ein Buckel je Einheit */
export function cloud(x: number, y: number, z = 0, seed = 0): number {
  const X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z);
  const u = ease(x - X),
    v = ease(y - Y),
    w = ease(z - Z);
  const row = (j: number, k: number): number => cell(X, Y + j, Z + k, seed) * (1 - u) + cell(X + 1, Y + j, Z + k, seed) * u;
  const face = (k: number): number => row(0, k) * (1 - v) + row(1, k) * v;
  return w ? face(0) * (1 - w) + face(1) * w : face(0);
}
/** Zickzack zwischen -1 und 1 */
export const zig = (x: number): number => Math.abs((((x % 2) + 2) % 2) - 1) * 2 - 1;

// ---------------------------------------------------------------- Körper

/** Zeichnung auf einem Körper; w = der Ort im Raum des ganzen Bilds, up = wie weit die Stelle nach oben schaut (-1..1) */
export type Skin = (s: Spot, w: V3, up: number) => Col | void;
export interface Fit {
  m?: M3;
  /** Vorderseite eines Glieds */
  front?: V3;
  group?: number;
  clip?: (x: number, y: number, z: number) => boolean;
}

/** Eine Puppe, deren Teile ihren Ort im Bild kennen: So läuft ein Riss oder eine Flechte über mehrere Teile hinweg. */
export class Bildwerk extends Puppet {
  private worldly(m: M3, o: V3, skin?: Skin): ((s: Spot) => Col | void) | undefined {
    if (!skin) return undefined;
    return (s) => skin(s, add(o, turn(m, [s.x, s.y, s.z])), m[0][1] * s.nx + m[1][1] * s.ny + m[2][1] * s.nz);
  }
  /** Ellipsoid um c mit den Halbachsen h */
  orb(c: V3, h: V3, r: Col[], skin?: Skin, f: Fit = {}): void {
    const m = f.m ?? ID;
    this.ball(m, c, [0, 0, 0], h, r, { group: f.group, clip: f.clip, tex: this.worldly(m, c, skin) });
  }
  /** Quader um c mit den halben Kanten h */
  slab(c: V3, h: V3, r: Col[], skin?: Skin, f: Fit = {}): void {
    const m = f.m ?? ID;
    this.box(m, c, [0, 0, 0], h, r, { group: f.group, clip: f.clip, tex: this.worldly(m, c, skin) });
  }
  /** Glied von a nach b */
  bar(a: V3, b: V3, r0: number, r1: number, r: Col[], skin?: Skin, f: Fit = {}): void {
    const front = f.front ?? [0, 0, 1];
    this.limb(a, b, r0, r1, front, r, { group: f.group, clip: f.clip, tex: this.worldly(along(a, b, front), a, skin) });
  }
  /** Ein Zug durch mehrere Punkte, weich gebogen; r = Halbmesser am Anfang und Ende – oder an jeder Stelle t = 0..1 */
  path(pts: V3[], r: [number, number] | ((t: number) => number), col: Col[], skin?: Skin, f: Fit & { step?: number } = {}): V3[] {
    const line = bend(pts, f.step ?? 4);
    const at = typeof r === 'function' ? r : (t: number): number => r[0] + (r[1] - r[0]) * t;
    const n = line.length - 1;
    const g = f.group ?? 100000 + Math.floor(line[0][0] * 31 + line[0][1] * 17 + line[n][0] * 7);
    for (let i = 0; i < n; i++) this.bar(line[i], line[i + 1], at(i / n), at((i + 1) / n), col, skin, { ...f, group: g });
    return line;
  }
}

/** Weiche Linie durch die Punkte (Catmull-Rom), k Stücke je Abschnitt */
export function bend(p: V3[], k: number): V3[] {
  const o: V3[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)],
      b = p[i],
      c = p[i + 1],
      d = p[Math.min(p.length - 1, i + 2)];
    for (let j = 0; j < k; j++) {
      const t = j / k,
        t2 = t * t,
        t3 = t2 * t;
      const q = (n: 0 | 1 | 2): number => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t2 + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t3);
      o.push([q(0), q(1), q(2)]);
    }
  }
  o.push(p[p.length - 1]);
  return o;
}

/** Stellt eine Puppe in ein Bild fester Größe: ihr Fußpunkt liegt bei (ax, ay), sonst unten in der Mitte. */
export function plate(p: Puppet, w: number, h: number, o: { ax?: number; ay?: number; yaw?: number; tilt?: number; s?: number } = {}): Pix {
  const ax = Math.round(o.ax ?? w / 2),
    ay = Math.round(o.ay ?? h - 1);
  const s = o.s ?? 1;
  p.sheet ??= [Math.ceil((ax + 4) / s), Math.ceil((ay + 4) / s), Math.ceil((w + 8) / s), Math.ceil((h + 8) / s)];
  const q = p.draw(o.yaw ?? 0, s, o.tilt ?? 0);
  const out = new Pix(w, h);
  out.blit(q.pix, ax - q.ax, ay - q.ay);
  return out;
}

/** Halb so groß, für die Ferne: vier Punkte werden einer, und was dünn ist, geht dabei nicht verloren */
export function half(p: Pix): Pix {
  const w = Math.ceil(p.w / 2),
    h = Math.ceil(p.h / 2);
  const o = new Pix(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let n = 0,
      lit = 0;
    const c = [0, 0, 0],
      e = [0, 0, 0];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      if (!p.has(x * 2 + i, y * 2 + j)) continue;
      const k = ((y * 2 + j) * p.w + x * 2 + i) * 4;
      n++;
      const glow = p.d[k + 3] === 128;
      if (glow) lit++;
      for (let q = 0; q < 3; q++) (glow ? e : c)[q] += p.d[k + q];
    }
    if (n < 2) continue;
    const on = lit * 2 >= n;
    const [r, g, b] = (on ? e : c).map((v) => Math.round(v / (on ? lit : n - lit)));
    o.set(x, y, ((r << 16) | (g << 8) | b) | (on ? EMI : 0));
  }
  return o;
}

// ---------------------------------------------------------------- Stoffe

/** Alter Stein: ausgewaschene und dunkle Stellen, Regenspuren an allem, was senkrecht steht, Risse, unten Moos. */
export function stone(seed: number, o: { moss?: Col[]; high?: number; cracks?: number; fold?: number } = {}): Skin {
  const { moss, high = 40, cracks = 1 } = o;
  return (s, w, up) => {
    const n = cloud(w[0] / 9, w[1] / 9, w[2] / 9, seed);
    s.l += n > 0.66 ? 0.07 : n < 0.32 ? -0.1 : 0;
    // Regen hat senkrechte Schlieren hinterlassen
    if (Math.abs(up) < 0.5 && cloud(w[0] / 2.6, w[1] / 26, w[2] / 2.6, seed + 1) > 0.7) s.l -= 0.12;
    if (cracks > 0) {
      const c = crack(w, seed + 2, 15, cracks);
      if (c > 0) return s.ramp[c > 1 ? 0 : 1];
      if (c < 0) s.l += 0.12;
    }
    if (moss) {
      // in Polstern: innen hell, am Rand ein dunkler Saum
      const m = cloud(w[0] / 5, w[1] / 5, w[2] / 5, seed + 4) * 0.7 + cloud(w[0] / 1.7, w[1] / 1.7, w[2] / 1.7, seed + 5) * 0.34 + Math.max(0, up) * 0.24 + Math.max(-0.5, 1 - w[1] / high) * 0.36;
      if (m > 0.93) {
        s.ramp = moss;
        s.l = clamp(s.l * 0.8 + (m > 1.12 ? 0.22 : m > 1.03 ? 0.02 : -0.2), 0.05, 0.98);
      }
    }
  };
}

/** Eine Platte mit gebrochener Kante: oben und links Licht, unten und rechts Schatten; darüber liegt der Stoff */
export function tafel(p: Bildwerk, c: V3, h: V3, R: Col[], stuff: Skin, f: Fit & { edge?: number } = {}): void {
  const e = f.edge ?? 1.6;
  p.slab(c, h, R, (t, q, up) => {
    if (t.nz > 0.5) {
      t.l = 0.52 - (t.x / h[0]) * 0.05;
      if (h[0] - Math.abs(t.x) < e) t.l += t.x < 0 ? 0.26 : -0.24;
      else if (h[1] - Math.abs(t.y) < e) t.l += t.y > 0 ? 0.26 : -0.2;
    }
    return stuff(t, q, up);
  }, f);
}

/**
 * Ein Riss, der sich verästelt: 0 = keiner, 1 = schmal, 2 = klafft, -1 = die Kante daneben, die Licht fängt. size = so weit laufen sie
 * auseinander; gemessen wird in einem verzogenen Raum, sonst liefen sie am Raster entlang. least = so breit ist er mindestens (sonst wird er zu Punkten).
 */
export function crack(w: V3, seed: number, size: number, much = 1, least = 0): number {
  const wx = w[0] + 7 * cloud(w[0] / 6, w[1] / 6, w[2] / 6, seed) + w[1] * 0.45,
    wy = w[1] + 7 * cloud(w[0] / 6 + 9, w[1] / 6, w[2] / 6, seed) - w[0] * 0.45;
  const on = cloud(wx / 28, wy / 28, w[2] / 28, seed + 1);
  if (on < 0.66 - much * 0.1) return 0;
  const c = cloud(wx / size, wy / size, w[2] / size, seed + 2) - 0.5;
  const wide = Math.max(least, 0.012 + (on - 0.55) * 0.028);
  if (Math.abs(c) < wide) return on > 0.68 ? 2 : 1;
  return c > 0 && c < wide + 0.03 ? -1 : 0;
}

/** Knochen: Licht in Stufen, ein Grat, Sprünge und braune Flecken, zu den Enden hin Dreck */
export function bone(seed: number, o: { dirt?: number; much?: number } = {}): Skin {
  const { dirt = 0.5, much = 1 } = o;
  return (s, w) => {
    s.l = s.l < 0.14 ? 0.1 : s.l < 0.3 ? 0.22 : s.l < 0.5 ? 0.42 : s.l < 0.7 ? 0.62 : s.l < 0.9 ? 0.78 : 0.95;
    const n = cloud(w[0] / 7, w[1] / 7, w[2] / 7, seed);
    if (n < 0.24 + dirt * 0.16) s.l -= 0.15;
    if (much > 0) {
      const c = crack(w, seed + 5, 11, much, 0.034);
      if (c > 0) return s.ramp[c > 1 ? 0 : 1];
    }
  };
}

/** Borke: Furchen längs des Asts, die sich verzweigen, dazwischen Platten mit heller Kante; r = Halbmesser des Asts dort */
export function bark(seed: number, r: number, o: { moss?: Col[]; high?: number } = {}): Skin {
  const k = Math.max(1, r / 2.4);
  return (s, w, up) => {
    const a = Math.atan2(s.nx, s.nz);
    if (r > 1.6) {
      const n = cloud(a * k + 40, w[1] / 11 + w[0] / 16, 0, seed) + 0.34 * (cloud(a * k * 2 + 40, w[1] / 5, 3, seed) - 0.5);
      const f = Math.abs(n - 0.5);
      if (f < 0.05) s.l -= 0.42;
      else if (f < 0.11) s.l += s.nx < 0.1 ? 0.18 : 0.02;
      else if (n > 0.72) s.l += 0.06;
      else if (n < 0.26) s.l -= 0.1;
      // quer gerissen: jede Platte ist kurz
      if (f > 0.1 && Math.abs(cloud(a * k * 0.8 + 9, w[1] / 4.5, 7, seed) - 0.5) < 0.03) s.l -= 0.2;
    }
    if (o.moss && w[1] < (o.high ?? 40)) {
      const m = cloud(w[0] / 7, w[1] / 7, w[2] / 7, seed + 4) + (s.nx < 0 ? 0.12 : -0.08) + Math.max(0, up) * 0.2 + (1 - w[1] / (o.high ?? 40)) * 0.36;
      if (m > 0.9) {
        s.ramp = o.moss;
        s.l = clamp(s.l, 0.15, 0.9);
      }
    }
  };
}

/**
 * Schmiedeeisen: blanke Kanten, vom Hammer uneben. Der Rost blüht aus Narben auf (innen hell und löchrig, außen ein dunkler Saum, davor ist
 * das Eisen angelaufen), sitzt lieber an Unterkanten und läuft in dünnen Fahnen nach unten. Ein einziger flacher Ton sähe aus wie Tarnfarbe.
 */
export function iron(seed: number, rust: Col[], much = 0.4): Skin {
  const lim = 0.5 + (0.5 - much) * 0.62;
  return (s, w, up) => {
    s.l = 0.16 + s.l * 0.84;
    const fine = cloud(w[0] / 1.7, w[1] / 2.2, w[2] / 1.7, seed + 11);
    const n = cloud(w[0] / 5, w[1] / 7, w[2] / 5, seed) * 0.68 + fine * 0.32 + (up < -0.35 ? 0.08 : up > 0.5 ? -0.04 : 0);
    if (n > lim) {
      s.ramp = rust;
      s.l += n > lim + 0.13 ? (fine > 0.74 ? -0.24 : 0.12) : n > lim + 0.045 ? 0 : -0.2;
    } else if (n > lim - 0.16 && Math.abs(up) < 0.6 && cloud(w[0] / 1.2, w[1] / 15, w[2] / 1.2, seed + 12) > 0.74) {
      s.ramp = rust;
      s.l -= 0.12;
    } else if (n > lim - 0.05) s.l -= 0.13;
    else s.l += (fine - 0.5) * 0.14;
  };
}

/** Tuch aus Stein oder Stoff: n Falten rings um den Leib, die nach unten auseinanderlaufen */
export function folds(n: number, seed: number, deep: number, more?: Skin): Skin {
  return (s, w, up) => {
    const a = Math.atan2(s.nx, s.nz) * n + 1.4 * cloud(w[0] / 30, w[1] / 18, 0, seed) + seed;
    const f = Math.sin(a);
    s.l += f > 0.55 ? deep * 0.6 : f < -0.5 ? -deep : 0;
    return more?.(s, w, up);
  };
}

// ---------------------------------------------------------------- Laub

export interface Blade {
  /** Umriss: halbe Breite (0..1) an der Stelle t = 0..1 */
  shape?: (t: number) => number;
  /** so weit biegt sich die Spitze (Bogenmaß) */
  curl?: number;
  /** Seitenadern: so viele je Seite */
  veins?: number;
  /** Farbe der Mittelrippe (Stufe der Rampe), sonst eine Stufe dunkler */
  rib?: number;
  /** dunkler Rand auf der Schattenseite */
  rim?: boolean;
}
const oval = (t: number): number => Math.sin(Math.PI * t ** 0.72) ** 0.85;

/** Ein Blatt: von (x, y) in Richtung a, L lang und W halb breit. k = Grundhelligkeit (Stufe der Rampe): eine Hälfte liegt im Licht, die andere im Schatten. */
export function leaf(p: Pix, x: number, y: number, a: number, L: number, W: number, r: Col[], k: number, o: Blade = {}): void {
  const shape = o.shape ?? oval,
    curl = o.curl ?? 0;
  const R = L + W + 1;
  const n = Math.max(2, Math.ceil(L * 1.6));
  // die Rippe als Linienzug: darauf fällt jeder Punkt des Blatts zurück
  const px: number[] = [],
    py: number[] = [];
  let cx = x,
    cy = y;
  for (let i = 0; i <= n; i++) {
    px.push(cx);
    py.push(cy);
    const b = a + curl * (i / n);
    cx += (Math.cos(b) * L) / n;
    cy += (Math.sin(b) * L) / n;
  }
  // die Seite, die zum Licht (oben links) liegt
  const lit = -Math.sin(a) * -0.5 + Math.cos(a) * -0.62 > 0 ? 1 : -1;
  for (let Y = Math.floor(y - R); Y <= y + R; Y++) for (let X = Math.floor(x - R); X <= x + R; X++) {
    let best = 1e9,
      at = 0,
      side = 1;
    for (let i = 0; i < n; i++) {
      const dx = X + 0.5 - px[i],
        dy = Y + 0.5 - py[i];
      const d = dx * dx + dy * dy;
      if (d >= best) continue;
      best = d;
      at = i;
      const ux = px[i + 1] - px[i],
        uy = py[i + 1] - py[i];
      side = ux * dy - uy * dx > 0 ? 1 : -1;
    }
    const t = (at + 0.5) / n,
      d = Math.sqrt(best),
      w = Math.max(0.45, W * shape(t));
    if (d > w) continue;
    const up = side === lit;
    let q = k + (up ? 0.75 : -0.45) + (t - 0.5) * 0.5;
    if (W > 1.4 && d < Math.max(0.55, W * 0.09)) q = o.rib ?? q - 1;
    else if (o.veins) {
      const v = ((t * o.veins - (d / w) * 0.55 + 4) % 1) - 0.12;
      if (Math.abs(v) < 0.1 && d < w * 0.86) q += up ? 0.7 : 0.5;
    }
    if (o.rim !== false && W > 1.4 && !up && d > w - 0.9) q -= 1;
    p.set(X, Y, r[clamp(Math.round(q), 0, r.length - 1)]);
  }
}

/** Ein Halm oder Stiel: unten w0 breit, oben spitz; (dx, dy) = wohin er wächst, bow = wie weit er sich dabei durchbiegt */
export function stalk(p: Pix, x: number, y: number, dx: number, dy: number, bow: number, w0: number, w1: number, r: Col[], k0: number, k1: number): void {
  const n = Math.ceil(Math.hypot(dx, dy) * 1.5);
  const L = Math.hypot(dx, dy) || 1;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      b = Math.sin(Math.PI * t) * bow;
    const X = x + dx * t - (dy / L) * b,
      Y = y + dy * t + (dx / L) * b;
    const w = w0 + (w1 - w0) * t;
    const q = k0 + (k1 - k0) * t;
    for (let j = 0; j < Math.max(1, Math.round(w)); j++) {
      const e = w <= 1.4 ? 0 : j / (Math.round(w) - 1);
      p.set(X - w / 2 + j + 0.5, Y, r[clamp(Math.round(q + (e < 0.34 ? 0.6 : e > 0.7 ? -0.9 : 0)), 0, r.length - 1)]);
    }
  }
}

/** Verschiebt eine Farbe nicht, sondern malt nur, wo noch nichts ist: hinter das, was schon steht */
export function behind(p: Pix, back: Pix): Pix {
  const o = new Pix(p.w, p.h);
  o.blit(back, 0, 0);
  o.blit(p, 0, 0);
  return o;
}

export { add, along, mix, mul, norm, rot, sub, turn, len, Puppet, type M3, type Spot, type V3 };
