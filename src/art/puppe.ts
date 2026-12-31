// Der Puppenzeichner: macht aus einer Gliederpuppe Pixelbilder. Eine Figur besteht aus Gliedmaßen, Ellipsoiden, Quadern
// und Röhren in ihrem eigenen Raum (x = ihre linke Seite, y = oben, z = nach vorn; Einheit = ein Bildpunkt in voller
// Größe). Gezeichnet wird sie aus einer Blickrichtung ringsum, leicht von oben, ohne Perspektive – dieselbe Haltung also
// von vorn, schräg, von der Seite und von hinten.
//
// Damit das wie gezeichnete Pixelgrafik aussieht und nicht wie ein kleingerechnetes Modell, gibt es keine Zwischentöne:
// das Licht wählt nur eine Stufe der Farbrampe. Dazu kommt, was man auch von Hand setzen würde – ein Schatten, wo ein
// Teil vor dem anderen liegt, eine helle Oberkante, eine Kontur im dunkelsten Ton des Stoffs statt in Schwarz, und keine
// verirrten Einzelpunkte.
import { EMI, Pix, type Col } from '../gfx/pix';

export type V3 = [number, number, number];
/** Achsen eines Körperteils (x, y, z) im Raum der Figur */
export type M3 = [V3, V3, V3];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => mul(a, 1 / (len(a) || 1));
export const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Vektor aus dem Raum des Teils in den der Figur */
export const turn = (m: M3, v: V3): V3 => [m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]];
export const times = (a: M3, b: M3): M3 => [turn(a, b[0]), turn(a, b[1]), turn(a, b[2])];

/** Drehung in Grad: erst zur Seite geneigt (roll, + = zu ihrer Rechten), dann nach vorn (pitch), dann gewandt (yaw, + = zu ihrer Linken). */
export function rot(yaw: number, pitch: number, roll: number): M3 {
  const k = Math.PI / 180;
  const cy = Math.cos(yaw * k),
    sy = Math.sin(yaw * k),
    cp = Math.cos(pitch * k),
    sp = Math.sin(pitch * k),
    cr = Math.cos(roll * k),
    sr = Math.sin(roll * k);
  const Y: M3 = [
    [cy, 0, -sy],
    [0, 1, 0],
    [sy, 0, cy],
  ];
  const X: M3 = [
    [1, 0, 0],
    [0, cp, sp],
    [0, -sp, cp],
  ];
  const Z: M3 = [
    [cr, sr, 0],
    [-sr, cr, 0],
    [0, 0, 1],
  ];
  return times(Y, times(X, Z));
}

/** Achsen eines Glieds von a nach b: y läuft das Glied entlang, z möglichst nach `front`. */
export function along(a: V3, b: V3, front: V3): M3 {
  const y = norm(sub(b, a));
  let x = cross(y, front);
  if (len(x) < 1e-4) x = cross(y, [0.3, 0.2, 1]);
  x = norm(x);
  return [x, y, cross(x, y)];
}

/** Zwei Knochen von a nach b (Längen l1, l2): wo das Gelenk sitzt, wenn es nach `pole` ausweicht. Zu weit = gestreckt. */
export function joint(a: V3, b: V3, l1: number, l2: number, pole: V3): V3 {
  const d = sub(b, a);
  const L = Math.min(len(d), (l1 + l2) * 0.999) || 0.001;
  const f = norm(d);
  const k = (l1 * l1 - l2 * l2 + L * L) / (2 * L);
  const h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  const p = sub(pole, mul(f, dot(pole, f)));
  return add(add(a, mul(f, k)), mul(norm(len(p) < 1e-4 ? [0, 0, 1] : p), h));
}

/** Eine Stelle der Oberfläche, wie sie eine Zeichnung (Tex) zu sehen bekommt. */
export interface Spot {
  /** Ort im Raum des Teils, die Normale dort; bei Gliedmaßen t = 0..1 entlang des Glieds */
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  t: number;
  /** wie genau die Stelle zum Betrachter schaut (1 = geradewegs, 0 = am Rand): damit hat eine Flamme von jeder Seite einen Kern */
  f: number;
  /** Lichtstufe 0..1 und Farbrampe – die Zeichnung darf beides ändern */
  l: number;
  ramp: Col[];
  /** Bildpunkte je Einheit (0,5 = klein, 1 = groß, 2 = fein): was schmaler wäre als ein Punkt, lässt die Zeichnung besser weg */
  k: number;
}
/** Zeichnung auf einem Teil: ändert Licht oder Rampe der Stelle – oder nennt gleich eine feste Farbe. */
export type Tex = (s: Spot) => Col | void;

type Clip = (x: number, y: number, z: number, k: number) => boolean;

interface Part {
  /** 0 = Ellipsoid, 1 = Quader, 2 = Röhre längs z, 3 = Glied, 4 = Haut, 5 = Hohlkörper von der Drehbank */
  kind: number;
  c: V3;
  m: M3;
  h: V3;
  ramp: Col[];
  tex?: Tex;
  /** Teile einer Gruppe werfen keine Kante aufeinander */
  group: number;
  /** Glied: anderes Ende und Radien */
  b?: V3;
  r0: number;
  r1: number;
  clip?: Clip;
  /** nur in der feinen Fassung */
  fine?: boolean;
  /** Haut: die Enden der beiden Knochen, zwischen denen sie hängt, wie sie sich bläht, wie weit ihr Saum einschwingt, welches Stück der Zeichnung */
  web?: { a1: V3; b0: V3; b1: V3; belly: V3; cut: number; from: number; to: number; flat?: boolean };
  /** Hohlkörper: Höhe über dem Rand und Halbmesser dort, von unten nach oben; rim: nur so weit vom Umriss weg ist er zu sehen (0..1) */
  turned?: [number, number][];
  rim?: number;
}

export interface PartOpt {
  tex?: Tex;
  group?: number;
  /** nur diese Stellen des Teils gibt es (k = Bildpunkte je Einheit, wie in Spot) */
  clip?: Clip;
  /** true = nur in der feinen Fassung (Figur.fine): Fäden, Knöchel, Zähne, die in der großen kaum einen Punkt breit wären */
  fine?: boolean;
}

/** Mündungsfeuer: wo es steht, wohin es schlägt, wie groß es ist und welche Gestalt es hat. */
export interface Flame {
  at: V3;
  dir: V3;
  size: number;
  shape: number;
}

export interface Shot2D {
  pix: Pix;
  /** Fußpunkt der Figur im Bild */
  ax: number;
  ay: number;
}

/** Blick von oben herab (Grad); wer hoch über dem Spieler fliegt, wird mit einem negativen Winkel gezeichnet: von unten */
export const TILT = 13;
const LIGHT = norm([-0.48, 0.74, 0.5]);
/** Leinwand: so weit reicht sie um den Fußpunkt (volle Größe): links, oben, breit, hoch */
const SHEET = [112, 140, 224, 184],
  /** ... und die der Fürsten, wenn sie die Arme heben oder in Stücken davonfliegen (Puppet.big) */
  POSTER = [160, 216, 320, 284],
  /** so viele Bildpunkte hat die größte, die sich jemand selbst nimmt (Puppet.sheet): der Baum aus Gebein im Beinhaus */
  MOST = 520 * 400;

const FIRE: Col[] = [0xb8380c, 0xff7a18, 0xffc24a, 0xfff4c0];

const depth = new Float32Array(MOST);
const part = new Int16Array(MOST);
const sx = new Float32Array(MOST),
  sy = new Float32Array(MOST),
  sz = new Float32Array(MOST),
  st = new Float32Array(MOST),
  vx = new Float32Array(MOST),
  vy = new Float32Array(MOST),
  vz = new Float32Array(MOST);
const out = new Int32Array(MOST);
const swipe = new Int8Array(MOST);

/** belegter Bereich des laufenden Bilds */
let bx0 = 0,
  by0 = 0,
  bx1 = 0,
  by1 = 0;
const grow = (x0: number, y0: number, x1: number, y1: number): void => {
  if (x0 < bx0) bx0 = x0;
  if (y0 < by0) by0 = y0;
  if (x1 > bx1) bx1 = x1;
  if (y1 > by1) by1 = y1;
};

const spot: Spot = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, f: 0, t: 0, l: 0, ramp: [], k: 1 };

/** Kanal für Kanal gemischt */
export function blend(a: Col, b: Col, k: number): Col {
  const f = (s: number): number => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return (f(16) << 16) | (f(8) << 8) | f(0);
}

/** Ort im Bild (rechts, oben) gegenüber dem Fußpunkt */
export function project(p: V3, yaw: number, s: number, tilt = TILT): [number, number] {
  const a = (yaw * Math.PI) / 180,
    ca = Math.cos(a),
    sa = Math.sin(a),
    CT = Math.cos((tilt * Math.PI) / 180),
    ST = Math.sin((tilt * Math.PI) / 180);
  return [(p[0] * ca + p[2] * sa) * s, (p[0] * sa * ST + p[1] * CT - p[2] * ca * ST) * s];
}

export class Puppet {
  private parts: Part[] = [];
  flame: Flame | null = null;
  /** wo die Mündung sitzt (Raum der Figur) */
  muzzle: V3 = [0, 0, 0];
  /** Wunden: Ort im Raum der Figur und Radius des Flecks */
  wounds: { at: V3; r: number }[] = [];
  /** Spritzer in der Luft (Raum der Figur). hide: was vor ihnen liegt, verdeckt sie; col: eine eigene Farbe; far: nur in der kleinen Fassung – so geht auch ein leuchtendes Auge dort nicht zwischen zwei Bildpunkten verloren */
  drops: { at: V3; size: number; hide?: boolean; col?: Col; far?: boolean }[] = [];
  /** wo es an ihr glüht (Raum der Figur): dort setzt das Spiel einen Schein. Was von hier aus verdeckt ist, nimmt draw() heraus */
  glow: V3[] = [];
  blood: Col[] = [];
  /** Farbe der Spritzer, wenn es kein Blut ist (Funken, hell nach dunkel) */
  sparks: Col[] | null = null;
  /** Farbe der Außenkontur, für alles, was von selbst leuchtet (null = der dunkelste Ton des Stoffs daneben) */
  rim: Col | null = null;
  /** Schweif eines Schlags: innen und außen die Kante der Waffe, Augenblick für Augenblick, der jüngste zuletzt – und seine Farben (alt nach jung) */
  smear: [V3, V3][] = [];
  smearCols: Col[] = [];
  /** true = was unter dem Boden steckt (y < 0), sieht man nicht: wer aus der Erde steigt oder hineingezogen wird */
  floor = false;
  /** true = die große Leinwand: was über den Rand der kleinen hinausragt, wäre abgeschnitten */
  big = false;
  /** eine eigene Leinwand (links, oben, breit, hoch um den Fußpunkt, in voller Größe) – für die Kulisse (art/deko) */
  sheet: [number, number, number, number] | null = null;
  /** feiner abgestufte Farbrampen (grob -> fein) für die feine Fassung: auf doppelt so vielen Punkten hat auch das Licht mehr Stufen */
  shades: Map<Col[], Col[]> | null = null;
  /** true = dicke Glieder in größeren Schritten: bei einem Riesen sieht man es nicht, und es spart etwas Zeit */
  coarse = false;

  ball(m: M3, o: V3, c: V3, h: V3, ramp: Col[], opt: PartOpt = {}): void {
    this.parts.push({ kind: 0, c: add(o, turn(m, c)), m, h, ramp, r0: 0, r1: 0, group: opt.group ?? this.parts.length + 100, tex: opt.tex, clip: opt.clip, fine: opt.fine });
  }

  box(m: M3, o: V3, c: V3, h: V3, ramp: Col[], opt: PartOpt = {}): void {
    this.parts.push({ kind: 1, c: add(o, turn(m, c)), m, h, ramp, r0: 0, r1: 0, group: opt.group ?? this.parts.length + 100, tex: opt.tex, clip: opt.clip, fine: opt.fine });
  }

  /** Röhre längs der z-Achse des Teils. */
  tube(m: M3, o: V3, c: V3, r: number, half: number, ramp: Col[], opt: PartOpt = {}): void {
    this.parts.push({ kind: 2, c: add(o, turn(m, c)), m, h: [r, r, half], ramp, r0: 0, r1: 0, group: opt.group ?? this.parts.length + 100, tex: opt.tex, clip: opt.clip, fine: opt.fine });
  }

  /** Glied von a nach b, dessen Vorderseite nach `front` zeigt. */
  limb(a: V3, b: V3, r0: number, r1: number, front: V3, ramp: Col[], opt: PartOpt = {}): void {
    this.parts.push({ kind: 3, c: a, b, m: along(a, b, front), h: [1, 1, 1], ramp, r0, r1, group: opt.group ?? this.parts.length + 100, tex: opt.tex, clip: opt.clip, fine: opt.fine });
  }

  /**
   * Dünne Haut, gespannt zwischen den Knochen a0–a1 und b0–b1 (Flügel, Ohren). `belly` = so weit bläht sie sich in der Mitte, `cut` = so tief
   * schwingt der freie Saum zwischen a1 und b1 ein (Anteil der Länge). Sie hat zwei Seiten, und das Licht scheint hindurch. Ihre Zeichnung
   * bekommt x = 0..1 vom Ansatz zum Saum (bei einem Teilstück von `from` bis `to`), y = 0..1 von a nach b, z = 1 oder -1 je nach Seite.
   */
  skin(a0: V3, a1: V3, b0: V3, b1: V3, belly: V3, cut: number, ramp: Col[], opt: PartOpt & { from?: number; to?: number } = {}): void {
    const m: M3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    this.parts.push({ kind: 4, c: a0, m, h: [1, 1, 1], ramp, r0: 0, r1: 0, group: opt.group ?? this.parts.length + 100, tex: opt.tex, clip: opt.clip, fine: opt.fine, web: { a1, b0, b1, belly, cut, from: opt.from ?? 0, to: opt.to ?? 1 } });
  }
  /** Ein ebenes Stück davon: aus ihnen sind Hemden, Schleier und Haare gewebt, Hunderte je Bild – darum geht es gut zweieinhalbmal so schnell. */
  cloth(a0: V3, a1: V3, b0: V3, b1: V3, ramp: Col[], opt: PartOpt = {}): void {
    this.skin(a0, a1, b0, b1, [0, 0, 0], 0, ramp, opt);
    this.parts[this.parts.length - 1].web!.flat = true;
  }

  /**
   * Hohlkörper, auf der Drehbank gemacht: eine Glocke, ein Kelch. `c` ist die Mitte seines offenen Rands, die Wand steigt von dort längs der
   * y-Achse auf; `profile` nennt Höhe und Halbmesser, von unten nach oben, oben schließt er sich. Man sieht unten hinein – und durch jedes
   * Loch, das `clip` hineinbricht, auf die Wand gegenüber. Seine Zeichnung bekommt t = 0..1 vom Rand bis oben, innen t - 2 (also unter 0).
   * Mit `rim` bleibt nur stehen, was von hier aus am Rand liegt: ein Bogen links, ein Bogen rechts – so sieht man Schall von jeder Seite.
   */
  lathe(m: M3, o: V3, c: V3, profile: [number, number][], ramp: Col[], opt: PartOpt & { rim?: number } = {}): void {
    this.parts.push({ kind: 5, c: add(o, turn(m, c)), m, h: [1, 1, 1], ramp, r0: 0, r1: 0, group: opt.group ?? this.parts.length + 100, tex: opt.tex, clip: opt.clip, fine: opt.fine, turned: profile, rim: opt.rim });
  }

  /**
   * Verzieht alles, was bis hierher an ihr hängt: `f` nennt zu jedem Ort im Raum der Figur den neuen und wie groß dort alles wird. So
   * schrumpft, zerfließt oder verschwindet eine Figur, ohne dass ihre Zeichnung davon weiß. (Hohlkörper von der Drehbank bleiben, wie sie sind.)
   */
  warp(f: (p: V3) => { at: V3; k: number }): void {
    for (const p of this.parts) {
      if (p.kind === 5) continue;
      const o = f(p.c),
        k = Math.max(0.02, o.k);
      p.c = o.at;
      p.h = mul(p.h, k);
      p.r0 *= k;
      if (p.b) {
        const e = f(p.b);
        p.b = e.at;
        p.r1 *= Math.max(0.02, e.k);
        p.m = along(p.c, p.b, p.m[2]);
      }
      if (p.web) p.web = { ...p.web, a1: f(p.web.a1).at, b0: f(p.web.b0).at, b1: f(p.web.b1).at, belly: mul(p.web.belly, k) };
      else {
        const { clip, tex } = p;
        if (clip) p.clip = (x, y, z, s) => clip(x / k, y / k, z / k, s);
        if (tex) p.tex = (s) => ((s.x /= k), (s.y /= k), (s.z /= k), tex(s));
      }
    }
  }

  /** Hängt einer Figur an, was an einer anderen hängt, verzogen wie bei `warp`: so darf ein Kopf in seinem eigenen Maß entworfen sein. */
  adopt(o: Puppet, f: (p: V3) => { at: V3; k: number }): void {
    o.warp(f);
    this.parts.push(...o.parts);
    for (const q of o.wounds) {
      const w = f(q.at);
      this.wounds.push({ at: w.at, r: q.r * w.k });
    }
    for (const q of o.drops) this.drops.push({ ...q, at: f(q.at).at });
  }

  /** Hängt ihr an, was an einer anderen hängt, starr bewegt: um `from` mit `m` gedreht und nach `to` getragen. So fliegt ein Arm, ein Helm, ein halbes Gewehr davon. */
  carry(o: Puppet, m: M3, from: V3, to: V3): void {
    const f = (p: V3): V3 => add(to, turn(m, sub(p, from)));
    for (const p of o.parts) {
      p.c = f(p.c);
      p.m = times(m, p.m);
      if (p.b) p.b = f(p.b);
      if (p.web) p.web = { ...p.web, a1: f(p.web.a1), b0: f(p.web.b0), b1: f(p.web.b1), belly: turn(m, p.web.belly) };
      this.parts.push(p);
    }
  }

  /** Nichts mehr von allem, was bis hierher an ihr hängt – oder nur von dem, was `gone` für verschwunden erklärt (bei Gliedern: an beiden Enden) */
  clear(gone?: (p: V3) => boolean): void {
    this.parts = gone ? this.parts.filter((p) => !gone(p.c) || (p.b && !gone(p.b)) || (p.web && !gone(p.web.a1))) : [];
  }

  /** Zeichnet die Puppe, um `yaw` Grad gewandt (0 = sie schaut den Betrachter an, 90 = nach rechts aus dem Bild). `s` = Maßstab, `tilt` = Blick von oben. */
  draw(yaw: number, s: number, tilt = TILT): Shot2D {
    const a = (yaw * Math.PI) / 180,
      ca = Math.cos(a),
      sa = Math.sin(a),
      CT = Math.cos((tilt * Math.PI) / 180),
      ST = Math.sin((tilt * Math.PI) / 180);
    // Raum der Figur -> Bild: rechts, oben, auf den Betrachter zu
    const R: V3 = [ca, 0, sa],
      U: V3 = [sa * ST, CT, -ca * ST],
      D: V3 = [-sa * CT, ST, ca * CT];
    const view = (p: V3): V3 => [dot(p, R) * s, dot(p, U) * s, dot(p, D) * s];
    const [left, up, wide, high] = this.sheet ?? (this.big ? POSTER : SHEET);
    const w = Math.ceil(wide * s),
      h = Math.ceil(high * s),
      ox = Math.round(left * s),
      oy = Math.round(up * s);
    const N = w * h;
    depth.fill(-1e9, 0, N);
    part.fill(-1, 0, N);
    bx0 = w;
    by0 = h;
    bx1 = by1 = -1;

    this.parts.forEach((p, k) => {
      if (p.fine && s <= 1) return;
      if (p.kind === 4) this.span(p, k, view, s, w, h, ox, oy);
      else if (p.kind === 5) this.hollow(p, k, view(p.c), s, w, h, ox, oy, R, U, D);
      else if (p.kind === 3) this.sweep(p, k, view(p.c), view(p.b!), s, w, h, ox, oy, R, U, D);
      else this.solid(p, k, view(p.c), s, w, h, ox, oy, R, U, D);
    });

    if (this.floor) for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
      const i = y * w + x;
      if (part[i] >= 0 && (oy - y - 0.5) * CT + depth[i] * ST < 0) part[i] = -1;
    }

    // ---- Licht und Zeichnung
    spot.k = s;
    const fl = this.flame,
      fp = fl ? view(fl.at) : null;
    const group = this.parts.map((q) => q.group);
    const off2 = Math.round(1.5 * s) + Math.round(2 * s) * w,
      off4 = Math.round(3 * s) + Math.round(4 * s) * w;
    // (die wievielten sie sind, bestimmt den Rand der Wunden mit: was es nur in der feinen Fassung gibt, zählt nicht)
    let parts = 0;
    const nth = this.parts.map((q) => (q.fine ? parts : parts++));
    const wounds = this.wounds.map((q) => ({ p: view(q.at), r: q.r * s }));
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
      const i = y * w + x;
      const k = part[i];
      if (k < 0) continue;
      const p = this.parts[k];
      const nx = vx[i],
        ny = vy[i],
        nz = vz[i];
      // Normale zurück in den Raum des Teils
      const fx = R[0] * nx + U[0] * ny + D[0] * nz,
        fy = R[1] * nx + U[1] * ny + D[1] * nz,
        fz = R[2] * nx + U[2] * ny + D[2] * nz;
      spot.x = sx[i];
      spot.y = sy[i];
      spot.z = sz[i];
      spot.t = st[i];
      spot.nx = p.m[0][0] * fx + p.m[0][1] * fy + p.m[0][2] * fz;
      spot.ny = p.m[1][0] * fx + p.m[1][1] * fy + p.m[1][2] * fz;
      spot.nz = p.m[2][0] * fx + p.m[2][1] * fy + p.m[2][2] * fz;
      spot.ramp = p.ramp;
      spot.f = nz;
      let l = Math.max(0, (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2] + 0.42) / 1.42);
      // (durch dünne Haut scheint das Licht: von beiden Seiten gleich hell)
      if (p.kind === 4) l = 0.24 + 0.62 * Math.abs(nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
      const dz = depth[i];
      // Schlagschatten: liegt zum Licht hin etwas deutlich davor?
      if ((i >= off2 && x >= 2 && depth[i - off2] > dz + 2.6 * s) || (i >= off4 && x >= 4 && depth[i - off4] > dz + 3.6 * s)) l -= 0.17;
      // Kanten: ein anderes Teil liegt daneben davor – dort dunkelt es ab; die eigene Oberkante fängt Licht
      const lim = dz + 0.9 * s,
        own = p.group;
      let dark = 0;
      if ((y > 0 && depth[i - w] > lim && group[part[i - w]] !== own) || (x > 0 && depth[i - 1] > lim && group[part[i - 1]] !== own)) dark = 0.24;
      else if ((x < w - 1 && depth[i + 1] > lim && group[part[i + 1]] !== own) || (y < h - 1 && depth[i + w] > lim && group[part[i + w]] !== own)) dark = 0.15;
      l -= dark;
      if (!dark && y > 0 && ny > 0.25) {
        const j = i - w;
        if (part[j] < 0 || (group[part[j]] !== own && depth[j] < dz - 1.5 * s)) l += 0.13;
      }
      spot.l = l;
      const col = p.tex ? p.tex(spot) : undefined;
      let c: Col;
      if (typeof col === 'number') c = col;
      else {
        // Wunden: der Fleck hat einen ausgefransten Rand
        for (const q of wounds) {
          const d = Math.hypot(x + 0.5 - ox - q.p[0], oy - y - 0.5 - q.p[1], (dz - q.p[2]) * 0.7);
          if (d < q.r * (0.72 + 0.4 * noise(Math.floor(spot.x * 0.8) * 5 + nth[k], Math.floor(spot.y * 0.8)))) {
            spot.ramp = this.blood;
            spot.l = Math.min(spot.l * 0.9, 0.8);
          }
        }
        const r = (s > 1 && this.shades?.get(spot.ramp)) || spot.ramp;
        const n = Math.max(0, Math.min(r.length - 1, Math.floor(spot.l * r.length)));
        c = r[n];
      }
      // Mündungsfeuer erhellt, was ihm zugewandt ist
      if (fp && !(c & EMI)) {
        const lx = fp[0] - (x + 0.5 - ox),
          ly = fp[1] - (oy - y - 0.5),
          lz = fp[2] + 2 * s - dz;
        const ll = Math.hypot(lx, ly, lz) || 1;
        const g = (Math.max(0, (nx * lx + ny * ly + nz * lz) / ll + 0.25) * 1.25) / (1 + (ll * ll) / (150 * s * s));
        if (g > 0.52) c = blend(c, 0xffd488, 0.62);
        else if (g > 0.3) c = blend(c, 0xff9a3c, 0.46);
        else if (g > 0.15) c = blend(c, 0xe0601c, 0.26);
      }
      out[i] = c;
    }

    this.tidy(w, h);
    // (rundum Platz für Kontur, Feuer und Spritzer)
    const m = Math.ceil((this.smear.length ? 64 : fl ? Math.max(26, fl.size * 2.6) : this.drops.length ? 14 : 2) * s) + 1;
    const pix = new Pix(bx1 - bx0 + 1 + 2 * m, by1 - by0 + 1 + 2 * m);
    const X0 = m - bx0,
      Y0 = m - by0;
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) if (part[y * w + x] >= 0) pix.set(x + X0, y + Y0, out[y * w + x]);
    this.contour(pix, w, h, X0, Y0);
    if (this.smear.length > 1) this.streak(pix, view, s, w, h, ox, oy, X0, Y0);
    for (const q of this.drops) {
      if (q.far && s >= 1) continue;
      const v = view(q.at);
      const x = Math.round(ox + v[0]) + X0,
        y = Math.round(oy - v[1]) + Y0;
      const bx = x - X0,
        by = y - Y0;
      if (q.hide && bx >= bx0 && bx <= bx1 && by >= by0 && by <= by1 && part[by * w + bx] >= 0 && depth[by * w + bx] > v[2] + s) continue;
      const n = Math.max(1, Math.round(q.size * s));
      if (n > 3 && s > 1 && q.col === undefined && !this.sparks) {
        // (fein gezeichnet ist ein großer Tropfen rund: oben links glänzt er, unten ist er dunkel)
        pix.rect(x + 1, y, n - 2, n, this.blood[3]);
        pix.rect(x, y + 1, n, n - 2, this.blood[3]);
        pix.rect(x + 1, y + n - 1, n - 2, 1, this.blood[2]);
        pix.rect(x + 1, y + 1, 1, 1, this.blood[5] ?? this.blood[4]);
        continue;
      }
      pix.rect(x, y, n, n, q.col !== undefined ? q.col : this.sparks ? this.sparks[q.size > 1.4 ? 0 : 1] : this.blood[q.size > 1.4 ? 3 : 4]);
    }
    // (durch den Hinterkopf glüht nichts hindurch)
    if (this.glow.length) this.glow = this.glow.filter((q) => {
      const v = view(q);
      const bx = Math.round(ox + v[0]),
        by = Math.round(oy - v[1]);
      return !(bx >= bx0 && bx <= bx1 && by >= by0 && by <= by1 && part[by * w + bx] >= 0 && depth[by * w + bx] > v[2] + 1.5 * s);
    });
    if (fl && fp) blaze(pix, ox + fp[0] + X0, oy - fp[1] + Y0, [dot(fl.dir, R), -dot(fl.dir, U), dot(fl.dir, D)], fl.size * s, fl.shape);
    return trim(pix, ox + X0, oy + Y0);
  }

  /** Ellipsoid, Quader oder Röhre: Blickstrahl gegen Körper, Punkt für Punkt. */
  private solid(p: Part, k: number, c: V3, s: number, w: number, h: number, ox: number, oy: number, R: V3, U: V3, D: V3): void {
    const m = p.m;
    // Achsen des Teils im Bild
    const ax: V3[] = m.map((q) => [dot(q, R), dot(q, U), dot(q, D)]);
    const hx = p.h[0] * s,
      hy = p.h[1] * s,
      hz = p.h[2] * s;
    let ex: number, ey: number;
    if (p.kind === 0) {
      ex = Math.hypot(ax[0][0] * hx, ax[1][0] * hy, ax[2][0] * hz);
      ey = Math.hypot(ax[0][1] * hx, ax[1][1] * hy, ax[2][1] * hz);
    } else {
      ex = Math.abs(ax[0][0]) * hx + Math.abs(ax[1][0]) * hy + Math.abs(ax[2][0]) * hz;
      ey = Math.abs(ax[0][1]) * hx + Math.abs(ax[1][1]) * hy + Math.abs(ax[2][1]) * hz;
    }
    const x0 = Math.max(0, Math.floor(ox + c[0] - ex)),
      x1 = Math.min(w - 1, Math.ceil(ox + c[0] + ex)),
      y0 = Math.max(0, Math.floor(oy - c[1] - ey)),
      y1 = Math.min(h - 1, Math.ceil(oy - c[1] + ey));
    grow(x0, y0, x1, y1);
    // Strahl im Raum des Teils: Richtung l (vom Betrachter weg), Ursprung wandert mit dem Bildpunkt
    const l0 = -ax[0][2],
      l1 = -ax[1][2],
      l2 = -ax[2][2];
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5 - ox - c[0],
          py = oy - y - 0.5 - c[1];
        const o0 = ax[0][0] * px + ax[0][1] * py,
          o1 = ax[1][0] * px + ax[1][1] * py,
          o2 = ax[2][0] * px + ax[2][1] * py;
        let t = -1e9,
          n0 = 0,
          n1 = 0,
          n2 = 0;
        if (p.kind === 0) {
          const a0 = o0 / hx,
            a1 = o1 / hy,
            a2 = o2 / hz,
            b0 = l0 / hx,
            b1 = l1 / hy,
            b2 = l2 / hz;
          const A = b0 * b0 + b1 * b1 + b2 * b2,
            B = a0 * b0 + a1 * b1 + a2 * b2,
            C = a0 * a0 + a1 * a1 + a2 * a2 - 1;
          const q = B * B - A * C;
          if (q < 0) continue;
          t = (-B - Math.sqrt(q)) / A;
          n0 = (a0 + b0 * t) / hx;
          n1 = (a1 + b1 * t) / hy;
          n2 = (a2 + b2 * t) / hz;
        } else if (p.kind === 2) {
          const A = l0 * l0 + l1 * l1,
            B = o0 * l0 + o1 * l1,
            C = o0 * o0 + o1 * o1 - hx * hx;
          const q = B * B - A * C;
          let hit = false;
          if (A > 1e-6 && q >= 0) {
            const tt = (-B - Math.sqrt(q)) / A;
            if (Math.abs(o2 + l2 * tt) <= hz) {
              t = tt;
              n0 = o0 + l0 * tt;
              n1 = o1 + l1 * tt;
              hit = true;
            }
          }
          if (!hit && Math.abs(l2) > 1e-6) {
            const sg = l2 > 0 ? -1 : 1;
            const tt = (sg * hz - o2) / l2;
            if (Math.hypot(o0 + l0 * tt, o1 + l1 * tt) <= hx) {
              t = tt;
              n2 = sg;
              hit = true;
            }
          }
          if (!hit) continue;
        } else {
          let tn = -1e9,
            tf = 1e9,
            axis = 0,
            sign = 1;
          for (let i = 0; i < 3; i++) {
            const o = i === 0 ? o0 : i === 1 ? o1 : o2,
              l = i === 0 ? l0 : i === 1 ? l1 : l2,
              e = i === 0 ? hx : i === 1 ? hy : hz;
            if (Math.abs(l) < 1e-6) {
              if (Math.abs(o) > e) tf = -1e9;
              continue;
            }
            let t1 = (-e - o) / l,
              t2 = (e - o) / l,
              sg = -1;
            if (t1 > t2) {
              const q = t1;
              t1 = t2;
              t2 = q;
              sg = 1;
            }
            if (t1 > tn) {
              tn = t1;
              axis = i;
              sign = sg;
            }
            if (t2 < tf) tf = t2;
          }
          if (tn > tf) continue;
          t = tn;
          n0 = axis === 0 ? sign : 0;
          n1 = axis === 1 ? sign : 0;
          n2 = axis === 2 ? sign : 0;
        }
        const i = y * w + x,
          d = c[2] - t;
        if (d <= depth[i]) continue;
        const X = (o0 + l0 * t) / s,
          Y = (o1 + l1 * t) / s,
          Z = (o2 + l2 * t) / s;
        if (p.clip && !p.clip(X, Y, Z, s)) continue;
        const nl = Math.hypot(n0, n1, n2) || 1;
        n0 /= nl;
        n1 /= nl;
        n2 /= nl;
        depth[i] = d;
        part[i] = k;
        sx[i] = X;
        sy[i] = Y;
        sz[i] = Z;
        st[i] = 0;
        vx[i] = ax[0][0] * n0 + ax[1][0] * n1 + ax[2][0] * n2;
        vy[i] = ax[0][1] * n0 + ax[1][1] * n1 + ax[2][1] * n2;
        vz[i] = ax[0][2] * n0 + ax[1][2] * n1 + ax[2][2] * n2;
      }
    }
  }

  /** Glied: eine Kugel, die von a nach b wandert und dabei ihren Radius ändert. */
  private sweep(p: Part, k: number, a: V3, b: V3, s: number, w: number, h: number, ox: number, oy: number, R: V3, U: V3, D: V3): void {
    const way = sub(b, a),
      l2 = dot(way, way) || 1;
    // (in der feinen Fassung sind die Kugeln doppelt so dick: da genügt den dicken Gliedern ein größerer Schritt)
    const n = Math.max(1, Math.ceil(len(way) / (this.coarse ? Math.max(0.8, Math.min(p.r0, p.r1) * 0.3 * s) : s > 1 ? Math.max(0.8, Math.min(1.5, Math.min(p.r0, p.r1) * 0.35 * s)) : 0.8)));
    const L = len(sub(p.b!, p.c));
    for (let q = 0; q <= n; q++) {
      const t = q / n;
      const cx = a[0] + (b[0] - a[0]) * t,
        cy = a[1] + (b[1] - a[1]) * t,
        cz = a[2] + (b[2] - a[2]) * t,
        r = (p.r0 + (p.r1 - p.r0) * t) * s;
      const x0 = Math.max(0, Math.floor(ox + cx - r)),
        x1 = Math.min(w - 1, Math.ceil(ox + cx + r)),
        y0 = Math.max(0, Math.floor(oy - cy - r)),
        y1 = Math.min(h - 1, Math.ceil(oy - cy + r));
      grow(x0, y0, x1, y1);
      for (let y = y0; y <= y1; y++) {
        const dy = oy - y - 0.5 - cy;
        for (let x = x0; x <= x1; x++) {
          const dx = x + 0.5 - ox - cx;
          const f = r * r - dx * dx - dy * dy;
          if (f < 0) continue;
          const dz = Math.sqrt(f),
            d = cz + dz,
            i = y * w + x;
          if (d <= depth[i]) continue;
          depth[i] = d;
          part[i] = k;
          vx[i] = dx / r;
          vy[i] = dy / r;
          vz[i] = dz / r;
          st[i] = this.coarse ? Math.max(0, Math.min(1, t + (dx * way[0] + dy * way[1] + dz * way[2]) / l2)) : t;
          const fx = (R[0] * dx + U[0] * dy + D[0] * dz) / s,
            fy = (R[1] * dx + U[1] * dy + D[1] * dz) / s,
            fz = (R[2] * dx + U[2] * dy + D[2] * dz) / s;
          sx[i] = p.m[0][0] * fx + p.m[0][1] * fy + p.m[0][2] * fz;
          sy[i] = p.m[1][0] * fx + p.m[1][1] * fy + p.m[1][2] * fz + L * t;
          sz[i] = p.m[2][0] * fx + p.m[2][1] * fy + p.m[2][2] * fz;
        }
      }
    }
  }

  /** Hohlkörper: der Blickstrahl gegen jeden Ring der Wand (ein Stück Kegel). Es zählt der vorderste Treffer, der nicht herausgebrochen ist – von außen oder, durch die Öffnung oder ein Loch, von innen. */
  private hollow(p: Part, k: number, c: V3, s: number, w: number, h: number, ox: number, oy: number, R: V3, U: V3, D: V3): void {
    const P = p.turned!,
      n = P.length - 1,
      top = P[n][0];
    const wall = (y: number): number => {
      let i = 0;
      while (i < n - 1 && P[i + 1][0] < y) i++;
      return P[i][1] + ((P[i + 1][1] - P[i][1]) * (y - P[i][0])) / (P[i + 1][0] - P[i][0] || 1);
    };
    const ax: V3[] = p.m.map((q) => [dot(q, R), dot(q, U), dot(q, D)]);
    const far = Math.hypot(Math.max(...P.map((q) => q[1])), top / 2) + 0.5;
    const x0 = Math.max(0, Math.floor(ox + c[0] + (ax[1][0] * top * s) / 2 - far * s)),
      x1 = Math.min(w - 1, Math.ceil(ox + c[0] + (ax[1][0] * top * s) / 2 + far * s)),
      y0 = Math.max(0, Math.floor(oy - c[1] - (ax[1][1] * top * s) / 2 - far * s)),
      y1 = Math.min(h - 1, Math.ceil(oy - c[1] - (ax[1][1] * top * s) / 2 + far * s));
    // der Strahl in den Maßen des Teils: Richtung l (vom Betrachter weg), Ursprung wandert mit dem Bildpunkt
    const l0 = -ax[0][2],
      l1 = -ax[1][2],
      l2 = -ax[2][2];
    const hits = new Float64Array(2 * n);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = (x + 0.5 - ox - c[0]) / s,
        py = (oy - y - 0.5 - c[1]) / s;
      const o0 = ax[0][0] * px + ax[0][1] * py,
        o1 = ax[1][0] * px + ax[1][1] * py,
        o2 = ax[2][0] * px + ax[2][1] * py;
      let m = 0;
      for (let i = 0; i < n; i++) {
        // Halbmesser entlang des Strahls: g + e * t
        const [ya, ra] = P[i],
          [yb, rb] = P[i + 1],
          q = (rb - ra) / (yb - ya);
        const g = ra + q * (o1 - ya),
          e = q * l1;
        const A = l0 * l0 + l2 * l2 - e * e,
          B = o0 * l0 + o2 * l2 - g * e,
          C = o0 * o0 + o2 * o2 - g * g;
        const S = B * B - A * C;
        if (S < 0 || Math.abs(A) < 1e-9) continue;
        const z = Math.sqrt(S);
        for (let j = -1; j <= 1; j += 2) {
          const t = (-B + j * z) / A,
            Y = o1 + l1 * t;
          if (Y >= ya && Y < yb && g + e * t >= 0) hits[m++] = t;
        }
      }
      let last = -1e9;
      for (let j = 0; j < m; j++) {
        let t = 1e9;
        for (let i = 0; i < m; i++) if (hits[i] > last && hits[i] < t) t = hits[i];
        if (t > 1e8) break;
        last = t;
        const X = o0 + l0 * t,
          Y = o1 + l1 * t,
          Z = o2 + l2 * t;
        const i = y * w + x,
          d = c[2] - t * s;
        if (d <= depth[i]) break;
        if (p.clip && !p.clip(X, Y, Z, s)) continue;
        const lo = Math.max(0, Y - 0.35),
          hi = Math.min(top, Y + 0.35);
        const nm = norm([X, (-(wall(hi) - wall(lo)) / (hi - lo)) * Math.hypot(X, Z), Z]);
        let nx = ax[0][0] * nm[0] + ax[1][0] * nm[1] + ax[2][0] * nm[2],
          ny = ax[0][1] * nm[0] + ax[1][1] * nm[1] + ax[2][1] * nm[2],
          nz = ax[0][2] * nm[0] + ax[1][2] * nm[1] + ax[2][2] * nm[2];
        const inside = nz < 0;
        if (inside) {
          nx = -nx;
          ny = -ny;
          nz = -nz;
        }
        if (p.rim && nz > p.rim) continue;
        grow(x, y, x, y);
        depth[i] = d;
        part[i] = k;
        sx[i] = X;
        sy[i] = Y;
        sz[i] = Z;
        st[i] = Y / top - (inside ? 2 : 0);
        vx[i] = nx;
        vy[i] = ny;
        vz[i] = nz;
        break;
      }
    }
  }

  /** Haut: Punkt für Punkt abgetastet, dicht genug, dass kein Loch bleibt. */
  private span(p: Part, k: number, view: (p: V3) => V3, s: number, w: number, h: number, ox: number, oy: number): void {
    const q = p.web!;
    const A0 = view(p.c),
      A1 = view(q.a1),
      B0 = view(q.b0),
      B1 = view(q.b1),
      N = view(q.belly);
    const E: V3 = [0, 0, 0],
      F: V3 = [0, 0, 0],
      G: V3 = [0, 0, 0];
    const at = (o: V3, u: number, v: number): void => {
      const t = u * (1 - q.cut * Math.sin(Math.PI * v)),
        b = Math.sin(Math.PI * v) * Math.sin(Math.PI * 0.62 * t) * 1.05;
      for (let i = 0; i < 3; i++) o[i] = (A0[i] + (A1[i] - A0[i]) * t) * (1 - v) + (B0[i] + (B1[i] - B0[i]) * t) * v + N[i] * b;
    };
    const nu = Math.max(2, Math.ceil((Math.max(len(sub(A1, A0)), len(sub(B1, B0))) + len(N)) * 2)),
      nv = Math.max(2, Math.ceil((Math.max(len(sub(B0, A0)), len(sub(B1, A1))) + len(N)) * 2));
    if (q.flat) {
      // (dasselbe wie unten, nur ohne Umwege)
      const [ax, ay, az] = A0,
        [bx, by, bz] = B0;
      const ex = A1[0] - ax,
        ey = A1[1] - ay,
        ez = A1[2] - az,
        fx = B1[0] - bx,
        fy = B1[1] - by,
        fz = B1[2] - bz;
      for (let j = 0; j <= nv; j++) {
        const v = j / nv,
          m = 1 - v;
        const dx = ex * m + fx * v,
          dy = ey * m + fy * v,
          dz = ez * m + fz * v;
        for (let i = 0; i <= nu; i++) {
          const u = i / nu,
            Z = (az + ez * u) * m + (bz + fz * u) * v;
          const x = Math.floor(ox + ((ax + ex * u) * m + (bx + fx * u) * v)),
            y = Math.floor(oy - ((ay + ey * u) * m + (by + fy * u) * v));
          if (x < 0 || y < 0 || x >= w || y >= h) continue;
          const o = y * w + x;
          if (Z <= depth[o]) continue;
          const gx = bx - ax + (fx - ex) * u,
            gy = by - ay + (fy - ey) * u,
            gz = bz - az + (fz - ez) * u;
          const nx = dy * gz - dz * gy,
            ny = dz * gx - dx * gz,
            nz = dx * gy - dy * gx;
          const side = nz < 0 ? -1 : 1,
            U = q.from + (q.to - q.from) * u;
          if (p.clip && !p.clip(U, v, side, s)) continue;
          const l = side / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
          grow(x, y, x, y);
          depth[o] = Z;
          part[o] = k;
          sx[o] = U;
          sy[o] = v;
          sz[o] = side;
          st[o] = U;
          vx[o] = nx * l;
          vy[o] = ny * l;
          vz[o] = nz * l;
        }
      }
      return;
    }
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu,
        v = j / nv;
      at(E, u, v);
      const x = Math.floor(ox + E[0]),
        y = Math.floor(oy - E[1]);
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const o = y * w + x;
      if (E[2] <= depth[o]) continue;
      const U = q.from + (q.to - q.from) * u;
      at(F, u < 0.5 ? u + 0.04 : u - 0.04, v);
      at(G, u, v < 0.5 ? v + 0.04 : v - 0.04);
      const n = norm(cross(mul(sub(F, E), u < 0.5 ? 1 : -1), mul(sub(G, E), v < 0.5 ? 1 : -1)));
      const side = n[2] < 0 ? -1 : 1;
      if (p.clip && !p.clip(U, v, side, s)) continue;
      grow(x, y, x, y);
      depth[o] = E[2];
      part[o] = k;
      sx[o] = U;
      sy[o] = v;
      sz[o] = side;
      st[o] = U;
      vx[o] = n[0] * side;
      vy[o] = n[1] * side;
      vz[o] = n[2] * side;
    }
  }

  /** Der Schweif: eine Fläche zwischen den Augenblicken des Schlags – alt und innen löst sie sich im Raster auf, vorn an der Kante ist sie hell. */
  private streak(pix: Pix, view: (p: V3) => V3, s: number, w: number, h: number, ox: number, oy: number, X0: number, Y0: number): void {
    const E = this.smear.map((q) => [view(q[0]), view(q[1])]);
    const C = this.smearCols;
    swipe.fill(-1, 0, w * h);
    const n = E.length - 1;
    for (let i = 0; i < n; i++) {
      const [a0, b0] = E[i],
        [a1, b1] = E[i + 1];
      const T = Math.max(2, Math.ceil(len(sub(b1, b0)) * 1.8)),
        U = Math.max(2, Math.ceil(len(sub(b0, a0)) * 1.8));
      for (let t = 0; t <= T; t++) for (let u = 0; u <= U; u++) {
        const p = mix(mix(a0, a1, t / T), mix(b0, b1, t / T), u / U);
        const x = Math.floor(ox + p[0]),
          y = Math.floor(oy - p[1]);
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const k = y * w + x;
        // (was hinter ihm vorbeizieht, sieht man nicht)
        if (part[k] >= 0 && depth[k] > p[2] - s) continue;
        const age = (i + t / T) / n,
          edge = u / U;
        // Dichte: jünger und weiter außen = dichter
        const d = age * 0.75 + edge * 0.6 - 0.25;
        const on = d > 0.72 || (d > 0.42 && (x + y) & 1) || (d > 0.2 && x & 1 && y & 1);
        if (!on) continue;
        const lv = Math.max(0, Math.min(C.length - 1, Math.floor((age * 0.55 + edge * 0.5) * C.length)));
        if (lv > swipe[k]) swipe[k] = lv;
      }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = swipe[y * w + x];
      if (v < 0) continue;
      const X = x + X0,
        Y = y + Y0;
      if (X >= 0 && Y >= 0 && X < pix.w && Y < pix.h && (part[y * w + x] >= 0 || !pix.has(X, Y))) pix.set(X, Y, C[v]);
    }
  }

  /** Verirrte Einzelpunkte einer Fläche nehmen die Farbe ihrer Umgebung an. */
  private tidy(w: number, h: number): void {
    for (let y = Math.max(1, by0); y <= Math.min(h - 2, by1); y++) for (let x = Math.max(1, bx0); x <= Math.min(w - 2, bx1); x++) {
      const i = y * w + x;
      const k = part[i];
      if (k < 0 || out[i] & EMI) continue;
      const a = out[i - 1],
        b = out[i + 1],
        c = out[i - w],
        d = out[i + w],
        o = out[i];
      if (part[i - 1] !== k || part[i + 1] !== k || part[i - w] !== k || part[i + w] !== k) continue;
      if (o !== a && o !== b && o !== c && o !== d && (a === b || c === d)) out[i] = a === b ? a : c;
    }
  }

  /** Außenkontur: der dunkelste Ton des Stoffs daneben, noch einmal abgedunkelt – oder `rim`. */
  private contour(pix: Pix, w: number, h: number, X0: number, Y0: number): void {
    const todo: number[] = [];
    for (let y = by0 + Y0 - 1; y <= by1 + Y0 + 1; y++) {
      for (let x = bx0 + X0 - 1; x <= bx1 + X0 + 1; x++) {
        if (pix.has(x, y)) continue;
        const X = x - X0,
          Y = y - Y0,
          i = Y * w + X;
        let k = -1;
        if (X >= 0 && X < w && Y >= -1 && Y < h - 1) k = part[i + w];
        if (k < 0 && Y >= 0 && Y < h && X >= -1 && X < w - 1) k = part[i + 1];
        if (k < 0 && Y >= 0 && Y < h && X >= 1 && X <= w) k = part[i - 1];
        if (k < 0 && X >= 0 && X < w && Y >= 1 && Y <= h) k = part[i - w];
        if (k >= 0) todo.push(x, y, this.rim ?? blend(this.parts[k].ramp[0] & 0xffffff, 0x040307, 0.55));
      }
    }
    for (let i = 0; i < todo.length; i += 3) pix.set(todo[i], todo[i + 1], todo[i + 2]);
  }
}

/** Fester Zufall 0..1 je Stelle */
export function noise(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/** Mündungsfeuer: auf den Betrachter zu ein gezackter Stern, zur Seite eine Flammenzunge mit zwei Seitenstrahlen. */
function blaze(p: Pix, x: number, y: number, dir: V3, size: number, shape: number): void {
  const E = FIRE.map((c) => c | EMI);
  const side = Math.hypot(dir[0], dir[1]);
  // (von hinten sieht man nur, was seitlich am Schützen vorbeischlägt)
  const cone = (dx: number, dy: number, L: number, wide: number, lv: number): void => {
    const n = Math.max(1, Math.round(L));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const r = wide * Math.sin(Math.min(1, t * 2.4) * 1.57) * (1 - t) ** 0.7;
      p.disc(x + dx * L * t, y + dy * L * t, Math.max(0.6, r), Math.max(0.6, r), E[lv]);
    }
  };
  const spikes = shape === 0 ? 7 : shape === 1 ? 6 : 5;
  for (let lv = 0; lv < 4; lv++) {
    const k = [1, 0.8, 0.56, 0.32][lv];
    if (side > 0.35) cone(dir[0], dir[1], size * 1.9 * side * k, size * 0.62 * k, lv);
    const f = side > 0.35 ? 0.62 : 1;
    p.disc(x, y, size * 0.62 * k * f, size * 0.62 * k * f, E[lv]);
    if (lv === 3) break;
    for (let i = 0; i < spikes; i++) {
      const a = (i / spikes) * 6.283 + shape * 0.9 + 0.35;
      const L = size * k * f * (i % 2 ? 1.65 : 1.15) * (0.85 + 0.3 * noise(i, shape));
      const bx = Math.cos(a + 1.57) * size * 0.2 * k,
        by = Math.sin(a + 1.57) * size * 0.2 * k;
      p.tri(x + bx, y + by, x - bx, y - by, x + Math.cos(a) * L, y + Math.sin(a) * L, E[lv]);
    }
  }
}

/** Schneidet das Bild auf seinen Inhalt zu; der Fußpunkt wandert mit. */
function trim(p: Pix, ax: number, ay: number): Shot2D {
  let x0 = p.w,
    y0 = p.h,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < p.h; y++) {
    for (let x = 0; x < p.w; x++) {
      if (p.d[(y * p.w + x) * 4 + 3] === 0) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return { pix: new Pix(1, 1), ax: 0, ay: 0 };
  const q = new Pix(x1 - x0 + 1, y1 - y0 + 1);
  for (let y = 0; y < q.h; y++) q.d.set(p.d.subarray(((y + y0) * p.w + x0) * 4, ((y + y0) * p.w + x0 + q.w) * 4), y * q.w * 4);
  return { pix: q, ax: ax - x0, ay: ay - y0 };
}
