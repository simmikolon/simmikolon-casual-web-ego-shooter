// Die Werkbank: zeichnet, was der Spieler in Händen hält. Das Gegenstück zum Puppenzeichner (puppe.ts) für die Sicht aus
// den eigenen Augen: eine Waffe aus Flächen (Platten, Profile, Röhren) und Hände aus Fleisch (fleisch.ts) im Raum vor der
// Kamera, mit echter Perspektive – jede Haltung lässt sich also aus denselben Teilen zeichnen.
//
// Damit das wie gezeichnete Pixelgrafik aussieht und nicht wie ein kleingerechnetes Modell:
//   - Ein Korn für alles: ein Punkt der Zeichnung ist im Spiel `korn` Bildpunkte breit, beim
//     Relikt einer, so fein wie Schrift und Anzeige.
//   - Eine ebene Fläche hat genau einen Ton. Keine Verläufe, keine Spiegelungen, keine Schrift.
//   - Einzelheiten sind gezogene Linien (strich): genau ein Punkt breit, ohne Lücken und Treppenfehler, egal wie die Waffe
//     gerade steht. Was kleiner wäre als ein Punkt, lässt man weg.
//   - Was davor liegt, wirft Schatten und trennt sich durch eine dunkle Linie; außen läuft eine Kontur im dunkelsten Ton
//     des Stoffs. Verirrte Einzelpunkte verschwinden.
//
// Raum: x rechts, y oben, z nach vorn, das Auge im Ursprung, Einheit = 1 cm.
import { EMI, Pix, type Col } from '../../gfx/pix';
import { add, blend, cross, dot, len, mix, norm, rot, sub, turn, along, type M3, type Spot, type Tex, type V3 } from '../puppe';
import type { Fleisch } from './fleisch';

/** Brennweite in Bildpunkten: enger als die Welt, sonst zöge der weite Winkel die Waffe zu einem Strich in die Tiefe */
export const F = 300;

export type Korn = 1 | 2;
/** So viele Bildpunkte ist ein Punkt der Zeichnung breit */
export let korn: Korn = 2;
/** Brennweite in Punkten der Zeichnung */
let f0 = F / korn;

/** Ein Ort mit Achsen: daran hängen die Teile einer Baugruppe */
export interface Ort {
  m: M3;
  o: V3;
}
export const at = (q: Ort, p: V3): V3 => add(q.o, turn(q.m, p));

/** So weit vorn (cm) kreuzt der Lauf die Blickrichtung */
const WEIT = 400;
/**
 * Zielen: die Drehung, bei der die Waffe auf das Fadenkreuz zeigt. `p` = ihr Ort, `lauf` = eine Stelle der Laufachse (Raum
 * der Waffe).
 *
 * Sie steht dabei fast gerade nach vorn, und in der Perspektive laufen alle ihre Kanten auf das Fadenkreuz zu. WEIT klein zu
 * wählen, um mehr von ihrer Seite zu sehen, geht schief: Die Laufachse führt dann zwar noch durch die Bildmitte, die Waffe steht
 * aber schräg im Raum, und das Auge sieht sie daneben schießen. Mehr Seite zeigt sie weiter außen und weiter unten.
 * Für die linke Seite ist x negativ.
 */
export function zielen(p: V3, lauf: V3, roll: number): V3 {
  let r: V3 = [0, 0, roll];
  // (die Laufachse liegt neben dem Drehpunkt: nach ein paar Schritten steht es genau)
  for (let i = 0; i < 6; i++) {
    const a = add(p, turn(rot(...r), lauf));
    const d = WEIT - a[2];
    r = [(Math.atan2(-a[0], d) * 180) / Math.PI, (Math.atan2(a[1], Math.hypot(a[0], d)) * 180) / Math.PI, roll];
  }
  return r;
}

export interface Stoff {
  /** dunkel nach hell */
  ramp: Col[];
  /** 0 = matt … 1 = blank: so hart ist der Unterschied zwischen Licht und Schatten */
  blank: number;
  /** so viel Licht schluckt er (0..1) */
  tief?: number;
  /** was die Zeit aus ihm gemacht hat (alter.ts): kommt vor allem, was auf das Teil gezeichnet ist */
  alt?: Tex;
}

export interface TeilOpt {
  tex?: Tex;
  /** Teile einer Gruppe werfen keine Kante aufeinander */
  group?: number;
  /** farbiger Schein (Schein.farbe) färbt es nicht */
  kalt?: boolean;
}

interface Teil {
  stoff: Stoff;
  q: Ort;
  tex?: Tex;
  group: number;
  kalt?: boolean;
}
interface Flaeche {
  k: number;
  p: V3[];
  l: V3[];
  n: V3;
  /** runde Flächen: Normale je Ecke */
  ns?: V3[];
}
interface Strich {
  k: number;
  a: V3;
  b: V3;
  /** so viele Stufen heller oder dunkler als die Fläche darunter – oder eine feste Farbe */
  stufe: number;
  farbe?: Col;
  /** so weit (cm) darf die Fläche von ihr weg sein */
  tol: number;
}

/** Mündungsfeuer: leuchtet an, was ihm zugewandt ist */
export interface Schein {
  at: V3;
  /** Reichweite (cm) */
  r: number;
  /** eigene Farbe (Licht aus einer Kammer statt Feuer): färbt nur, wird nie so grell wie ein Schuss */
  farbe?: Col;
}

/** Ein gezeichnetes Bild; (x, y) = seine linke obere Ecke ab der Bildmitte, alles in Punkten der Zeichnung */
export interface Bild {
  pix: Pix;
  x: number;
  y: number;
}

// ---- Leinwand: ein Ausschnitt des Bildschirms, unten etwas darüber hinaus (die Waffe wippt)
let X0 = -100,
  Y0 = -60,
  W = 224,
  H = 128;
/** (Platz auch für das feinste Korn) */
const N = W * 2 * H * 2;

/** Ab jetzt so fein */
export function koerne(k: Korn): void {
  if (k === korn) return;
  korn = k;
  f0 = F / k;
  X0 = -200 / k;
  Y0 = -120 / k;
  W = 448 / k;
  H = 256 / k;
}

/** ... und nur für dieses eine Bild. `links`: so weit links der Mitte beginnt die Leinwand (Bildpunkte), wenn etwas vom Rand hereinkommt */
export function mitKorn<T>(k: Korn, zeichne: () => T, links = 200): T {
  const vorher = korn;
  koerne(k);
  X0 = -links / k;
  const b = zeichne();
  X0 = -200 / k;
  koerne(vorher);
  return b;
}
const depth = new Float32Array(N),
  part = new Int16Array(N),
  lx = new Float32Array(N),
  ly = new Float32Array(N),
  lz = new Float32Array(N),
  lt = new Float32Array(N),
  nx = new Float32Array(N),
  ny = new Float32Array(N),
  nz = new Float32Array(N),
  /** Ton der Fläche (0..1), schon mit Glanz */
  ton = new Float32Array(N),
  /** Stufe der Rampe nach allem Licht, dazu die Rampe */
  stufe = new Int8Array(N);
const rampe: Col[][] = new Array<Col[]>(N);
const out = new Int32Array(N);

let bx0 = 0,
  by0 = 0,
  bx1 = 0,
  by1 = 0;

const LIGHT = norm([-0.5, 0.78, -0.42]);
const spot: Spot = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, f: 0, t: 0, l: 0, ramp: [], k: 1 };

/** Ort im Bild, in Bildpunkten ab der Mitte */
export const bild = (p: V3): [number, number] => [(p[0] / p[2]) * F, (-p[1] / p[2]) * F];

/** Licht auf einer Stelle mit der Normale n; blanker Stoff hat hellere Lichter und tiefere Schatten */
function hell(a: number, b: number, c: number, blank: number): number {
  const l = Math.max(0, (a * LIGHT[0] + b * LIGHT[1] + c * LIGHT[2] + 0.45) / 1.45);
  return l + (l - 0.5) * blank;
}

export class Bank {
  private teile: Teil[] = [];
  private flaechen: Flaeche[] = [];
  private striche: Strich[] = [];
  private koerperteile: { f: Fleisch; k: number[] }[] = [];
  schein: Schein | null = null;

  /** `von`: 1 = das Licht kommt von links oben (Waffe rechts), −1 = von rechts oben (Waffe links) – beide Male aus der Bildmitte */
  constructor(private readonly von: 1 | -1 = 1) {}

  /** Neues Teil an einem Ort; was danach mit seiner Nummer gebaut wird, gehört dazu */
  teil(q: Ort, stoff: Stoff, opt: TeilOpt = {}): number {
    this.teile.push({ q, stoff, tex: opt.tex, kalt: opt.kalt, group: opt.group ?? this.teile.length + 1000 });
    return this.teile.length - 1;
  }

  /** Ebenes, nach außen gewölbtes Vieleck; `innen` = eine Stelle hinter der Fläche (bestimmt, wohin sie schaut) */
  flaeche(k: number, l: V3[], innen: V3, ns?: V3[]): void {
    const { q } = this.teile[k];
    let n = norm(cross(sub(l[1], l[0]), sub(l[2], l[0])));
    if (dot(n, sub(l[0], innen)) < 0) n = [-n[0], -n[1], -n[2]];
    this.flaechen.push({ k, l, p: l.map((v) => at(q, v)), n: turn(q.m, n), ns: ns?.map((v) => turn(q.m, v)) });
  }

  /** Körper aus zwei gleich langen Ringen von Ecken: Deckel, Boden und die Wände dazwischen */
  koerper(k: number, a: V3[], b: V3[]): void {
    const c = mix(mitte(a), mitte(b), 0.5);
    this.flaeche(k, a, c);
    this.flaeche(k, b, c);
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      const w = [a[i], a[j], b[j], b[i]];
      if (len(sub(a[i], a[j])) < 1e-6) w.shift();
      this.flaeche(k, w, c);
    }
  }

  /** Platte: ein Umriss in der Seitenansicht (z, y), quer zur Waffe von x0 bis x1. Nur nach außen gewölbte Umrisse. */
  platte(k: number, umriss: [number, number][], x0: number, x1: number): void {
    this.koerper(k, umriss.map(([z, y]) => [x0, y, z]), umriss.map(([z, y]) => [x1, y, z]));
  }

  /** Strang: Querschnitte (x, y) an mehreren Stellen z, alle mit gleich vielen Ecken */
  strang(k: number, schnitte: { z: number; q: [number, number][] }[]): void {
    const r = schnitte.map((s) => s.q.map(([x, y]): V3 => [x, y, s.z]));
    const n = r.length - 1;
    this.flaeche(k, r[0], mitte(r[1]));
    this.flaeche(k, r[n], mitte(r[n - 1]));
    for (let s = 0; s < n; s++) {
      const c = mix(mitte(r[s]), mitte(r[s + 1]), 0.5);
      for (let i = 0; i < r[s].length; i++) {
        const j = (i + 1) % r[s].length;
        this.flaeche(k, [r[s][i], r[s][j], r[s + 1][j], r[s + 1][i]], c);
      }
    }
  }

  quader(k: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
    this.platte(k, [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], x0, x1);
  }

  /** Röhre oder Kegel von a nach b (Raum des Teils), rund schattiert */
  rohr(k: number, a: V3, b: V3, r0: number, r1: number, n = 12): void {
    const m = along(a, b, [0.3, 0.2, 1]);
    const ring = (c: V3, r: number): V3[] => Array.from({ length: n }, (_, i) => add(c, turn(m, [Math.cos((i / n) * 6.2832) * r, 0, Math.sin((i / n) * 6.2832) * r])));
    const A = ring(a, r0),
      B = ring(b, r1),
      c = mix(a, b, 0.5);
    const rn = (i: number): V3 => turn(m, [Math.cos((i / n) * 6.2832), 0, Math.sin((i / n) * 6.2832)]);
    if (r0 > 0) this.flaeche(k, A, c);
    if (r1 > 0) this.flaeche(k, B, c);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.flaeche(k, [A[i], A[j], B[j], B[i]], c, [rn(i), rn(j), rn(j), rn(i)]);
    }
  }

  /** Linie auf der Oberfläche des Teils, einen Punkt breit: `stufe` Stufen heller (+) oder dunkler (−) als das, worauf sie liegt. Auf Haut weiß man
   * nicht genau, wo sie liegt: `tol` = so weit (cm) darf man danebenliegen */
  strich(k: number, a: V3, b: V3, stufe: number, farbe?: Col, tol = 1): void {
    const { q } = this.teile[k];
    this.striche.push({ k, a: at(q, a), b: at(q, b), stufe, farbe, tol });
  }

  /** Hand und Arm (Raum der Kamera); jeder Finger trennt sich vom nächsten */
  fleisch(f: Fleisch, gruppe: number): void {
    const o: V3 = [0, 0, 0];
    this.koerperteile.push({ f, k: f.knochen.map((g) => this.teil({ o: g.a ?? o, m: g.m }, g.stoff, { group: gruppe + g.kette, tex: g.tex })) });
  }

  // ---------------------------------------------------------------- Zeichnen

  zeichne(): Bild {
    LIGHT[0] = -this.von * Math.abs(LIGHT[0]);
    depth.fill(1e9, 0, W * H);
    part.fill(-1, 0, W * H);
    bx0 = W;
    by0 = H;
    bx1 = by1 = -1;
    for (const f of this.flaechen) this.fuelle(f);
    for (const k of this.koerperteile) this.taste(k.f, k.k);
    if (bx1 < 0) return { pix: new Pix(1, 1), x: 0, y: 0 };
    this.licht();
    this.putze();
    for (const s of this.striche) this.ziehe(s);
    this.farben();
    const pix = new Pix(bx1 - bx0 + 3, by1 - by0 + 3);
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
      const i = y * W + x;
      if (part[i] >= 0) pix.set(x - bx0 + 1, y - by0 + 1, out[i]);
    }
    this.kontur(pix);
    return { pix, x: bx0 - 1 + X0, y: by0 - 1 + Y0 };
  }

  /** Vieleck Punkt für Punkt, mit richtiger Tiefe */
  private fuelle(f: Flaeche): void {
    // (von hinten sieht man eine Fläche nicht)
    if (dot(f.n, f.p[0]) >= 0) return;
    if (f.p.some((p) => p[2] < 2)) return;
    const s = f.p.map((p) => [(p[0] / p[2]) * f0 - X0, (-p[1] / p[2]) * f0 - Y0, 1 / p[2]]);
    const { blank } = this.teile[f.k].stoff;
    const flach = hell(f.n[0], f.n[1], f.n[2], blank);
    for (let t = 1; t + 1 < s.length; t++) {
      const [a, b, c] = [s[0], s[t], s[t + 1]];
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.abs(area) < 1e-6) continue;
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))),
        x1 = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], c[0]))),
        y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))),
        y1 = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
      const la = f.l[0],
        lb = f.l[t],
        lc = f.l[t + 1];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5,
          py = y + 0.5;
        const wb = ((px - a[0]) * (c[1] - a[1]) - (py - a[1]) * (c[0] - a[0])) / area,
          wc = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / area,
          wa = 1 - wb - wc;
        if (wa < -1e-6 || wb < -1e-6 || wc < -1e-6) continue;
        const iz = wa * a[2] + wb * b[2] + wc * c[2];
        const z = 1 / iz,
          i = y * W + x;
        if (z >= depth[i] - 1e-4) continue;
        depth[i] = z;
        part[i] = f.k;
        breite(x, y);
        const ka = wa * a[2] * z,
          kb = wb * b[2] * z,
          kc = wc * c[2] * z;
        lx[i] = la[0] * ka + lb[0] * kb + lc[0] * kc;
        ly[i] = la[1] * ka + lb[1] * kb + lc[1] * kc;
        lz[i] = la[2] * ka + lb[2] * kb + lc[2] * kc;
        lt[i] = 0;
        let n = f.n,
          l = flach;
        if (f.ns) {
          const [p, q, r] = [f.ns[0], f.ns[t], f.ns[t + 1]];
          n = norm([p[0] * ka + q[0] * kb + r[0] * kc, p[1] * ka + q[1] * kb + r[1] * kc, p[2] * ka + q[2] * kb + r[2] * kc]);
          l = hell(n[0], n[1], n[2], blank);
        }
        nx[i] = n[0];
        ny[i] = n[1];
        nz[i] = n[2];
        ton[i] = l;
      }
    }
  }

  /**
   * Fleisch: je Punkt läuft ein Strahl los, immer um den Abstand zur Haut weiter, bis er sie trifft. Vorweg läuft für jede
   * Kachel ein einziger Kegel, der alle ihre Strahlen enthält: die meisten Kacheln sind leer, in den übrigen beginnt die
   * Suche kurz vor der Haut.
   */
  private taste(f: Fleisch, teil: number[]): void {
    const K = 6,
      kegel = (K * 0.7072) / f0 + 0.002;
    for (let ty = 0; ty < H; ty += K) for (let tx = 0; tx < W; tx += K) {
      let dx = (tx + K / 2 + X0) / f0,
        dy = -(ty + K / 2 + Y0) / f0;
      const dz = 1 / Math.hypot(dx, dy, 1);
      dx *= dz;
      dy *= dz;
      const span = f.waehle(dx, dy, dz, kegel);
      if (!span) continue;
      let [t] = span;
      let nahe = false;
      while (t < span[1]) {
        const d = f.abstand(dx * t, dy * t, dz * t) - t * kegel;
        if (d < 0.05) {
          nahe = true;
          break;
        }
        t += d * 0.94;
      }
      if (!nahe) continue;
      const x1 = Math.min(W, tx + K),
        y1 = Math.min(H, ty + K);
      for (let y = ty; y < y1; y++) for (let x = tx; x < x1; x++) this.strahl(f, teil, x, y, t * 0.995, span[1]);
    }
  }

  private strahl(f: Fleisch, teil: number[], x: number, y: number, von: number, bis: number): void {
    const E = 0.06;
    let dx = (x + 0.5 + X0) / f0,
      dy = -(y + 0.5 + Y0) / f0;
    const dz = 1 / Math.hypot(dx, dy, 1);
    dx *= dz;
    dy *= dz;
    const i = y * W + x;
    const ende = Math.min(bis, depth[i] / dz);
    let t = von,
      d = 1;
    for (let s = 0; s < 40 && t < ende; s++) {
      d = f.abstand(dx * t, dy * t, dz * t);
      if (d < 0.025) break;
      t += d * 0.94;
    }
    if (d >= 0.025 || t >= ende) return;
    const px = dx * t,
      py = dy * t,
      pz = dz * t;
    const g = f.wer(px, py, pz);
    // Normale: Unterschied des Abstands an vier Ecken eines kleinen Tetraeders
    const a = f.abstand(px + E, py - E, pz - E),
      b = f.abstand(px - E, py - E, pz + E),
      c = f.abstand(px - E, py + E, pz - E),
      e = f.abstand(px + E, py + E, pz + E);
    const n = norm([a - b - c + e, c + e - a - b, b + e - a - c]);
    depth[i] = pz;
    part[i] = teil[g];
    breite(x, y);
    nx[i] = n[0];
    ny[i] = n[1];
    nz[i] = n[2];
    const { m, a: anfang, laenge, stoff } = f.knochen[g];
    const o: V3 = [px - anfang[0], py - anfang[1], pz - anfang[2]];
    lx[i] = dot(m[0], o);
    ly[i] = dot(m[1], o);
    lz[i] = dot(m[2], o);
    lt[i] = Math.max(0, Math.min(1, ly[i] / laenge));
    // In Mulden und Ritzen kommt weniger Licht: ein Stück über der Haut müsste der Abstand ebenso groß sein
    const r = 0.9;
    const frei = f.abstand(px + n[0] * r, py + n[1] * r, pz + n[2] * r) / r;
    ton[i] = hell(n[0], n[1], n[2], stoff.blank) - Math.max(0, 0.85 - frei) * 0.55;
  }

  private licht(): void {
    const { teile, schein } = this;
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
      const i = y * W + x;
      const k = part[i];
      if (k < 0) continue;
      const p = teile[k];
      const n0 = nx[i],
        n1 = ny[i],
        n2 = nz[i];
      const z = depth[i];
      const vx = (x + 0.5 + X0) / f0,
        vy = -(y + 0.5 + Y0) / f0;
      let l = ton[i] - (p.stoff.tief ?? 0);
      const own = p.group;
      // Schlagschatten: liegt zum Licht hin etwas deutlich davor?
      const lies = (dx: number, dy: number, by: number): boolean => {
        const X = x - dx * this.von,
          Y = y - dy;
        if (X < 0 || X >= W || Y < 0) return false;
        const j = Y * W + X;
        return part[j] >= 0 && Math.floor(teile[part[j]].group / 10) !== Math.floor(own / 10) && depth[j] < z - by;
      };
      if (lies(1, 1, 0.5) || lies(1, 2, 0.8) || lies(2, 3, 1.4)) l -= 0.2;
      // Wo die Hand die Waffe berührt, wird es dunkel
      if (own < 100) for (const { f } of this.koerperteile) {
        if (f.waehleNahe(vx * z, vy * z, z, 1) && f.abstand(vx * z + LIGHT[0] * 0.5, vy * z + LIGHT[1] * 0.5, z + LIGHT[2] * 0.5) < 0.35) l -= 0.22;
      }
      // Trennlinie: ein anderes Teil liegt daneben davor
      // (Finger und Handrücken gehen ineinander über: erst ein deutlicher Absatz trennt sie)
      const front = (j: number): boolean => part[j] >= 0 && teile[part[j]].group !== own && depth[j] < z - (own >= 100 && teile[part[j]].group >= 100 ? 0.4 : 0.03);
      let dark = 0;
      if ((y > 0 && front(i - W)) || (x > 0 && front(i - 1))) dark = 0.3;
      else if ((x < W - 1 && front(i + 1)) || (y < H - 1 && front(i + W))) dark = own < 100 ? 0.2 : 0.34;
      l -= dark;
      const f = p.q.m;
      spot.x = lx[i];
      spot.y = ly[i];
      spot.z = lz[i];
      spot.t = lt[i];
      spot.f = -n2;
      spot.nx = f[0][0] * n0 + f[0][1] * n1 + f[0][2] * n2;
      spot.ny = f[1][0] * n0 + f[1][1] * n1 + f[1][2] * n2;
      spot.nz = f[2][0] * n0 + f[2][1] * n1 + f[2][2] * n2;
      spot.ramp = p.stoff.ramp;
      // (Mündungsfeuer: was ihm zugewandt ist, wird schlagartig hell)
      if (schein) {
        const a = [schein.at[0] - vx * z, schein.at[1] - vy * z, schein.at[2] - z];
        const d = Math.hypot(a[0], a[1], a[2]) || 1;
        const g = (Math.max(0, (n0 * a[0] + n1 * a[1] + n2 * a[2]) / d + 0.3) * 1.3) / (1 + (d * d) / (schein.r * schein.r));
        nx[i] = g;
      } else nx[i] = 0;
      spot.l = l;
      const fleck = p.stoff.alt?.(spot);
      const col = p.tex?.(spot) ?? fleck;
      if (typeof col === 'number') {
        stufe[i] = -1;
        out[i] = col;
        continue;
      }
      const r = spot.ramp;
      rampe[i] = r;
      stufe[i] = Math.max(0, Math.min(r.length - 1, Math.floor(spot.l * r.length)));
    }
  }

  /** Verirrte Punkte nehmen die Farbe ihrer Umgebung an: jeder Fleck hat mindestens drei Punkte. */
  private putze(): void {
    for (let runde = 0; runde < 2; runde++) for (let y = Math.max(1, by0); y <= Math.min(H - 2, by1); y++) for (let x = Math.max(1, bx0); x <= Math.min(W - 2, bx1); x++) {
      const i = y * W + x;
      if (part[i] < 0) continue;
      const own = this.teile[part[i]].group;
      let same = 0,
        best = -1,
        most = 0;
      const nb = [i - 1, i + 1, i - W, i + W];
      // (ein Splitter, der allein aus einem anderen Teil ragt)
      if (nb.every((j) => part[j] >= 0 && stufe[j] >= 0 && this.teile[part[j]].group !== own)) {
        part[i] = part[i - 1];
        rampe[i] = rampe[i - 1];
        stufe[i] = stufe[i - 1];
        continue;
      }
      if (stufe[i] < 0) continue;
      for (const j of nb) {
        if (part[j] < 0 || stufe[j] < 0 || this.teile[part[j]].group !== own || rampe[j] !== rampe[i]) continue;
        if (stufe[j] === stufe[i]) same++;
        let c = 0;
        for (const q of nb) if (part[q] >= 0 && stufe[q] === stufe[j] && rampe[q] === rampe[j] && this.teile[part[q]].group === own) c++;
        if (stufe[j] !== stufe[i] && c > most) {
          most = c;
          best = stufe[j];
        }
      }
      if (same === 0 ? most >= 2 : same === 1 && most >= 3) stufe[i] = best;
    }
  }

  /** Punkt für Punkt gezogen, jeder Schritt genau einer – so setzt man eine Linie auch von Hand */
  private ziehe(s: Strich): void {
    if (s.a[2] < 2 || s.b[2] < 2) return;
    const [ax, ay, aw] = [(s.a[0] / s.a[2]) * f0 - X0, (-s.a[1] / s.a[2]) * f0 - Y0, 1 / s.a[2]],
      [bx, by, bw] = [(s.b[0] / s.b[2]) * f0 - X0, (-s.b[1] / s.b[2]) * f0 - Y0, 1 / s.b[2]];
    const x0 = Math.floor(ax),
      y0 = Math.floor(ay),
      dx = Math.floor(bx) - x0,
      dy = Math.floor(by) - y0;
    const n = Math.max(Math.abs(dx), Math.abs(dy));
    const own = this.teile[s.k].group;
    for (let q = 0; q <= n; q++) {
      const t = n ? q / n : 0;
      const x = x0 + Math.round(dx * t),
        y = y0 + Math.round(dy * t);
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const i = y * W + x,
        z = 1 / (aw + (bw - aw) * t);
      if (part[i] < 0 || this.teile[part[i]].group !== own || Math.abs(depth[i] - z) > s.tol) continue;
      if (s.farbe !== undefined) {
        stufe[i] = -1;
        out[i] = s.farbe;
      } else if (stufe[i] >= 0) stufe[i] = Math.max(0, Math.min(rampe[i].length - 1, stufe[i] + s.stufe));
    }
  }

  private farben(): void {
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
      const i = y * W + x;
      if (part[i] < 0) continue;
      let c = stufe[i] < 0 ? out[i] : rampe[i][stufe[i]];
      const g = nx[i];
      const farbe = this.schein?.farbe;
      if (farbe !== undefined) {
        if (g > 0.16 && !(c & EMI) && !this.teile[part[i]].kalt) c = blend(c, farbe, g > 0.6 ? 0.46 : g > 0.34 ? 0.3 : 0.15);
      } else if (g > 0 && !(c & EMI)) {
        if (g > 0.6) c = blend(c, 0xffe6a8, 0.62);
        else if (g > 0.36) c = blend(c, 0xffa848, 0.46);
        else if (g > 0.18) c = blend(c, 0xe0601c, 0.26);
      }
      out[i] = c;
    }
  }

  /** Außenkontur: der dunkelste Ton des Stoffs daneben, noch einmal abgedunkelt. */
  private kontur(pix: Pix): void {
    const todo: number[] = [];
    const who = (x: number, y: number): number => (x < bx0 || y < by0 || x > bx1 || y > by1 ? -1 : part[y * W + x]);
    for (let y = by0 - 1; y <= by1 + 1; y++) for (let x = bx0 - 1; x <= bx1 + 1; x++) {
      if (who(x, y) >= 0) continue;
      let k = who(x, y + 1);
      if (k < 0) k = who(x + 1, y);
      if (k < 0) k = who(x - 1, y);
      if (k < 0) k = who(x, y - 1);
      if (k >= 0) todo.push(x - bx0 + 1, y - by0 + 1, blend(this.teile[k].stoff.ramp[0] & 0xffffff, 0x040307, 0.55));
    }
    for (let i = 0; i < todo.length; i += 3) pix.set(todo[i], todo[i + 1], todo[i + 2]);
  }
}

function breite(x: number, y: number): void {
  if (x < bx0) bx0 = x;
  if (x > bx1) bx1 = x;
  if (y < by0) by0 = y;
  if (y > by1) by1 = y;
}

function mitte(p: V3[]): V3 {
  const s: V3 = [0, 0, 0];
  for (const v of p) for (let i = 0; i < 3; i++) s[i] += v[i] / p.length;
  return s;
}
