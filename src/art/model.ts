// Kleiner Modell-Renderer für Waffen im Sichtfeld. Ein Modell besteht aus Quadern, Ellipsoiden
// und Zylindern im Kameraraum (x rechts, y oben, z nach vorn, Auge im Ursprung) und wird mit
// derselben Perspektive wie die Spielwelt Bildpunkt für Bildpunkt abgetastet – so zeigen die Läufe
// wirklich auf das Fadenkreuz. Schattiert wird in Stufen über eine Farbrampe, wie bei den
// gezeichneten Sprites; Details (Rillen, Löcher, Streifen) kommen als kleine Funktionen auf die
// Oberflächen.
import { Pix, EMI, emi, hex, type Col } from '../gfx/pix';

export type V3 = [number, number, number];
export type Axes = [V3, V3, V3];

/** Brennweite der Spielwelt in Bildpunkten: 60° Sichtfeld auf 240 Zeilen – wie der Renderer */
export const FOCAL = 120 / Math.tan(Math.PI / 6);
/**
 * Brennweite, mit der die Waffen aufgenommen werden: enger als die Welt (wie in den meisten
 * Ego-Shootern), sonst zöge der weite Winkel sie zu dünnen Strichen in die Tiefe.
 */
export const VIEW_FOCAL = 300;

export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

// Licht von oben links, leicht von hinten – wie bei den gezeichneten Sprites
const LIGHT = norm([-0.3, 0.85, -0.55]);
const OUT = hex('#0a0612');

/**
 * Oberflächendetail: bekommt die Trefferstelle im Koordinatensystem des Teils (Meter, relativ
 * zu dessen Mitte), die Schattierungsstufe und die Normale dort. Gibt eine Farbe zurück – oder
 * nichts, dann bleibt es bei der Rampe.
 */
export type Tex = (p: V3, lvl: number, n: V3) => Col | undefined;

export interface PartOpt {
  /** Maske, die das HUD eingefärbt über die Waffe legen kann (1, 2, ...) */
  layer?: number;
  tex?: Tex;
}

const BOX = 0,
  BALL = 1,
  CYL = 2;

interface Part {
  kind: number;
  /** Mitte und Achsen im Kameraraum, halbe Ausdehnung entlang der Achsen */
  c: V3;
  ax: Axes;
  h: V3;
  ramp: Col[];
  layer: number;
  tex?: Tex;
  /** Maßstab des Modells: Details rechnen in dessen Einheiten */
  s: number;
}

/** Stufe der Rampe um d verschoben – für Details, die mit dem Licht gehen sollen. */
export const tone = (ramp: Col[], lvl: number, d: number): Col => ramp[Math.max(0, Math.min(ramp.length - 1, lvl + d))];

export class Model {
  readonly parts: Part[] = [];
  private o: V3;
  private ax: Axes;

  /**
   * o = Ursprung des Modells im Kameraraum. Der Lauf (z) ist um `toe` nach links und um `lift`
   * nach oben gedreht, das Ganze um `cant` um den Lauf gekippt (positiv: Oberseite nach links).
   * `scale` vergrößert das ganze Modell.
   */
  constructor(
    o: V3,
    toe = 0,
    lift = 0,
    cant = 0,
    readonly scale = 1,
  ) {
    this.o = o;
    const f = norm([-Math.sin(toe), Math.sin(lift), Math.cos(toe) * Math.cos(lift)]);
    const r0 = norm(cross([0, 1, 0], f));
    const u0 = cross(f, r0);
    const c = Math.cos(cant),
      s = Math.sin(cant);
    this.ax = [
      [r0[0] * c + u0[0] * s, r0[1] * c + u0[1] * s, r0[2] * c + u0[2] * s],
      [u0[0] * c - r0[0] * s, u0[1] * c - r0[1] * s, u0[2] * c - r0[2] * s],
      f,
    ];
  }

  /** Punkt im Modell -> Kameraraum */
  point(p: V3): V3 {
    const a = this.ax,
      s = this.scale;
    const x = p[0] * s,
      y = p[1] * s,
      z = p[2] * s;
    return [this.o[0] + a[0][0] * x + a[1][0] * y + a[2][0] * z, this.o[1] + a[0][1] * x + a[1][1] * y + a[2][1] * z, this.o[2] + a[0][2] * x + a[1][2] * y + a[2][2] * z];
  }

  /** Punkt im Kameraraum -> Modell (für Ellbogen, die an einer festen Stelle aus dem Bild laufen) */
  fromCam(p: V3): V3 {
    const d: V3 = [p[0] - this.o[0], p[1] - this.o[1], p[2] - this.o[2]];
    return [dot(d, this.ax[0]) / this.scale, dot(d, this.ax[1]) / this.scale, dot(d, this.ax[2]) / this.scale];
  }

  /** Richtung im Modell -> Kameraraum */
  private dir(d: V3): V3 {
    const a = this.ax;
    return [a[0][0] * d[0] + a[1][0] * d[1] + a[2][0] * d[2], a[0][1] * d[0] + a[1][1] * d[1] + a[2][1] * d[2], a[0][2] * d[0] + a[1][2] * d[1] + a[2][2] * d[2]];
  }

  /**
   * Baugruppe mit eigenem Ursprung und eigener Drehung (erst um die Hochachse, dann Nase hoch,
   * dann um die Längsachse gerollt) – alles, was `fn` anlegt, sitzt darin.
   */
  sub(o: V3, yaw: number, pitch: number, roll: number, fn: () => void): void {
    const so = this.o,
      sa = this.ax;
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch),
      cr = Math.cos(roll),
      sr = Math.sin(roll);
    // Achsen der Baugruppe im Elternsystem
    const f: V3 = [sy * cp, sp, cy * cp];
    const r0: V3 = [cy, 0, -sy];
    const u0 = cross(f, r0);
    const r: V3 = [r0[0] * cr + u0[0] * sr, r0[1] * cr + u0[1] * sr, r0[2] * cr + u0[2] * sr];
    const u: V3 = [u0[0] * cr - r0[0] * sr, u0[1] * cr - r0[1] * sr, u0[2] * cr - r0[2] * sr];
    this.o = this.point(o);
    this.ax = [this.dir(r), this.dir(u), this.dir(f)];
    fn();
    this.o = so;
    this.ax = sa;
  }

  private add(kind: number, c: V3, h: V3, ramp: Col[], opt?: PartOpt, ax: Axes = this.ax): void {
    const s = this.scale;
    this.parts.push({ kind, c: this.point(c), ax, h: [h[0] * s, h[1] * s, h[2] * s], ramp, layer: opt?.layer ?? 0, tex: opt?.tex, s });
  }

  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, ramp: Col[], opt?: PartOpt): void {
    this.add(BOX, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2], ramp, opt);
  }

  ball(x: number, y: number, z: number, hx: number, hy: number, hz: number, ramp: Col[], opt?: PartOpt): void {
    this.add(BALL, [x, y, z], [hx, hy, hz], ramp, opt);
  }

  /** Zylinder längs des Laufs (z), mit elliptischem Querschnitt rx/ry. */
  cyl(x: number, y: number, z0: number, z1: number, rx: number, ry: number, ramp: Col[], opt?: PartOpt): void {
    this.add(CYL, [x, y, (z0 + z1) / 2], [rx, ry, Math.abs(z1 - z0) / 2], ramp, opt);
  }

  /** Runder Stab von a nach b – für Bügel, Rohre, Kabel. */
  rod(a: V3, b: V3, r: number, ramp: Col[], opt?: PartOpt): void {
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const len = Math.hypot(d[0], d[1], d[2]);
    const f = norm(d);
    const side = norm(cross(Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], f));
    const up = cross(f, side);
    this.add(CYL, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [r, r, len / 2], ramp, opt, [this.dir(side), this.dir(up), this.dir(f)]);
  }

  /** Kette aus Kugeln von a nach b, Radius r0 -> r1: Finger, Unterarme. */
  limb(a: V3, b: V3, r0: number, r1: number, ramp: Col[], first?: Col[]): void {
    // so dicht, dass die Kugeln zu einem Schlauch verschmelzen
    const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (Math.min(r0, r1) * 0.55)));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const r = r0 + (r1 - r0) * t;
      this.ball(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, r, r, r, first && t < 0.14 ? first : ramp);
    }
  }
}

/** Strahl vom Auge in Richtung d: nächstes getroffenes Teil aus `list` (-1 = keins); n = Normale im Kameraraum, lp = Treffer im Teil. */
function trace(parts: Part[], list: number[], x: number, d: V3, n: V3, lp: V3, ln: V3, bx0: Int16Array, bx1: Int16Array): { part: number; t: number } {
  let best = -1,
    bt = 1e9;
  for (const k of list) {
    if (x < bx0[k] || x > bx1[k]) continue;
    const p = parts[k];
    // Strahl in das Koordinatensystem des Teils legen (Auge sitzt im Ursprung)
    const o0 = -dot(p.ax[0], p.c),
      o1 = -dot(p.ax[1], p.c),
      o2 = -dot(p.ax[2], p.c);
    const l0 = dot(p.ax[0], d),
      l1 = dot(p.ax[1], d),
      l2 = dot(p.ax[2], d);
    let t = -1,
      g0 = 0,
      g1 = 0,
      g2 = 0;
    if (p.kind === BALL) {
      const ox = o0 / p.h[0],
        oy = o1 / p.h[1],
        oz = o2 / p.h[2];
      const lx = l0 / p.h[0],
        ly = l1 / p.h[1],
        lz = l2 / p.h[2];
      const a = lx * lx + ly * ly + lz * lz;
      const b = ox * lx + oy * ly + oz * lz;
      const disc = b * b - a * (ox * ox + oy * oy + oz * oz - 1);
      if (disc < 0) continue;
      t = (-b - Math.sqrt(disc)) / a;
      if (t <= 0 || t >= bt) continue;
      // Normale der Ellipsoid-Oberfläche
      g0 = (ox + lx * t) / p.h[0];
      g1 = (oy + ly * t) / p.h[1];
      g2 = (oz + lz * t) / p.h[2];
    } else if (p.kind === CYL) {
      const ox = o0 / p.h[0],
        oy = o1 / p.h[1];
      const lx = l0 / p.h[0],
        ly = l1 / p.h[1];
      const a = lx * lx + ly * ly;
      const b = ox * lx + oy * ly;
      const disc = b * b - a * (ox * ox + oy * oy - 1);
      // Mantel
      if (a > 1e-12 && disc >= 0) {
        const ts = (-b - Math.sqrt(disc)) / a;
        if (ts > 0 && Math.abs(o2 + l2 * ts) <= p.h[2]) {
          t = ts;
          g0 = (ox + lx * ts) / p.h[0];
          g1 = (oy + ly * ts) / p.h[1];
          g2 = 0;
        }
      }
      // Deckel: der, auf den der Strahl zuläuft
      if (t < 0 && Math.abs(l2) > 1e-9) {
        const sg = l2 > 0 ? -1 : 1;
        const tc = (sg * p.h[2] - o2) / l2;
        const cx = ox + lx * tc,
          cy = oy + ly * tc;
        if (tc > 0 && cx * cx + cy * cy <= 1) {
          t = tc;
          g0 = g1 = 0;
          g2 = sg;
        }
      }
      if (t <= 0 || t >= bt) continue;
    } else {
      let tn = -1e9,
        tf = 1e9,
        axis = 0,
        sign = 1,
        miss = false;
      const o = [o0, o1, o2],
        l = [l0, l1, l2];
      for (let i = 0; i < 3; i++) {
        if (Math.abs(l[i]) < 1e-9) {
          if (Math.abs(o[i]) > p.h[i]) miss = true;
          continue;
        }
        let t1 = (-p.h[i] - o[i]) / l[i],
          t2 = (p.h[i] - o[i]) / l[i];
        let sg = -1;
        if (t1 > t2) {
          const s = t1;
          t1 = t2;
          t2 = s;
          sg = 1;
        }
        if (t1 > tn) {
          tn = t1;
          axis = i;
          sign = sg;
        }
        if (t2 < tf) tf = t2;
      }
      if (miss || tn > tf || tn <= 0 || tn >= bt) continue;
      t = tn;
      g0 = axis === 0 ? sign : 0;
      g1 = axis === 1 ? sign : 0;
      g2 = axis === 2 ? sign : 0;
    }
    bt = t;
    best = k;
    const gl = Math.hypot(g0, g1, g2) || 1;
    ln[0] = g0 / gl;
    ln[1] = g1 / gl;
    ln[2] = g2 / gl;
    lp[0] = (o0 + l0 * t) / p.s;
    lp[1] = (o1 + l1 * t) / p.s;
    lp[2] = (o2 + l2 * t) / p.s;
    n[0] = p.ax[0][0] * ln[0] + p.ax[1][0] * ln[1] + p.ax[2][0] * ln[2];
    n[1] = p.ax[0][1] * ln[0] + p.ax[1][1] * ln[1] + p.ax[2][1] * ln[2];
    n[2] = p.ax[0][2] * ln[0] + p.ax[1][2] * ln[1] + p.ax[2][2] * ln[2];
  }
  return { part: best, t: bt };
}

export interface Rendered {
  /** das Bild, auf den belegten Bereich zugeschnitten (mit 1 Bildpunkt Rand für die Kontur) */
  pix: Pix;
  /** Masken in derselben Größe, je Ebene eine (Index 0 = Ebene 1) */
  masks: Pix[];
  /** linke obere Ecke relativ zur Bildmitte (Bildpunkte) */
  ax: number;
  ay: number;
}

/**
 * Rendert das Modell in ein Fenster, dessen linke obere Ecke bei (x0, y0) relativ zur Bildmitte
 * liegt. `layers` = Zahl der Masken.
 */
export function renderModel(m: Model, x0: number, y0: number, w: number, h: number, layers = 0, focal = VIEW_FOCAL): Rendered {
  const parts = m.parts;
  const N = parts.length;
  // Grob-Ausschluss: Umkugel jedes Teils auf das Fenster projiziert
  const bx0 = new Int16Array(N),
    bx1 = new Int16Array(N),
    by0 = new Int16Array(N),
    by1 = new Int16Array(N);
  for (let k = 0; k < N; k++) {
    const p = parts[k];
    const rad = Math.hypot(p.h[0], p.h[1], p.h[2]);
    const zn = p.c[2] - rad;
    if (zn < 0.03) {
      bx0[k] = by0[k] = 0;
      bx1[k] = w;
      by1[k] = h;
      continue;
    }
    const zf = p.c[2] + rad;
    const lo = (v: number): number => Math.min((v * focal) / zn, (v * focal) / zf);
    const hi = (v: number): number => Math.max((v * focal) / zn, (v * focal) / zf);
    bx0[k] = Math.max(0, Math.floor(lo(p.c[0] - rad) - x0) - 1);
    bx1[k] = Math.min(w, Math.ceil(hi(p.c[0] + rad) - x0) + 1);
    by0[k] = Math.max(0, Math.floor(lo(-p.c[1] - rad) - y0) - 1);
    by1[k] = Math.min(h, Math.ceil(hi(-p.c[1] + rad) - y0) + 1);
  }
  const col = new Int32Array(w * h).fill(-1);
  const pid = new Int16Array(w * h).fill(-1);
  const dep = new Float32Array(w * h).fill(1e9);
  const lvl = new Int8Array(w * h);
  const plain = new Uint8Array(w * h);
  const n: V3 = [0, 0, 0],
    lp: V3 = [0, 0, 0],
    ln: V3 = [0, 0, 0];
  let mx0 = w,
    my0 = h,
    mx1 = -1,
    my1 = -1;
  const row: number[] = [];
  for (let y = 0; y < h; y++) {
    row.length = 0;
    for (let k = 0; k < N; k++) if (y >= by0[k] && y <= by1[k]) row.push(k);
    if (row.length === 0) continue;
    for (let x = 0; x < w; x++) {
      const d: V3 = [(x0 + x + 0.5) / focal, -(y0 + y + 0.5) / focal, 1];
      const hit = trace(parts, row, x, d, n, lp, ln, bx0, bx1);
      if (hit.part < 0) continue;
      const p = parts[hit.part];
      const i = y * w + x;
      // leicht nach unten gebogen: nur was dem Licht wirklich zugewandt ist, bekommt die hellste Stufe
      const lit = Math.max(0, (dot(n, LIGHT) + 0.35) / 1.4);
      const L = Math.max(0, Math.min(p.ramp.length - 1, Math.floor(Math.pow(lit, 1.35) * p.ramp.length)));
      const over = p.tex?.(lp, L, ln);
      lvl[i] = L;
      col[i] = over ?? p.ramp[L];
      plain[i] = over === undefined ? 1 : 0;
      pid[i] = hit.part;
      dep[i] = hit.t;
      if (x < mx0) mx0 = x;
      if (x > mx1) mx1 = x;
      if (y < my0) my0 = y;
      if (y > my1) my1 = y;
    }
  }
  const pw = Math.max(1, mx1 - mx0 + 3),
    ph = Math.max(1, my1 - my0 + 3);
  const pix = new Pix(pw, ph);
  const masks: Pix[] = [];
  for (let k = 0; k < layers; k++) masks.push(new Pix(pw, ph));
  const white = emi('#ffffff');
  for (let y = my0; y <= my1; y++) {
    for (let x = mx0; x <= mx1; x++) {
      const i = y * w + x;
      if (pid[i] < 0) continue;
      const p = parts[pid[i]];
      // Kanten: wo ein Teil deutlich vor einem anderen liegt, bekommt das hintere eine Schattenlinie
      let edge = false;
      if (plain[i] && !(p.ramp[0] & EMI)) {
        for (const j of [i - 1, i + 1, i - w, i + w]) {
          if (j >= 0 && j < w * h && pid[j] >= 0 && pid[j] !== pid[i] && dep[j] < dep[i] - 0.012) edge = true;
        }
      }
      pix.set(x - mx0 + 1, y - my0 + 1, edge ? p.ramp[Math.max(0, lvl[i] - 2)] : col[i]);
      if (p.layer > 0 && p.layer <= layers) masks[p.layer - 1].set(x - mx0 + 1, y - my0 + 1, white);
    }
  }
  pix.outline(OUT);
  return { pix, masks, ax: x0 + mx0 - 1, ay: y0 + my0 - 1 };
}
