// Die Köpfe des Relikts: was vorn aus dem Leib ragt (relikt.ts). Ohne Kern ein Lauf, der mit jeder Stufe Orgelpfeifen dazubekommt; mit
// einem Kern das, was er aus der Waffe macht. Mit dem passenden Segen (meister) wächst der Kopf noch einmal.
//
// Die Stufe zählt man an den Mündungen ab: auf der ersten eine, auf der zweiten zwei nebeneinander, auf der dritten kommt oben noch eine
// dazu, darauf ein Schädel (setze). Genauso viele Geschosse verlassen sie (game/weapons/relic.ts).
//
// Jeder sitzt ab z0 auf dem Kragen des Leibs; `k` macht ihn für einen schmaleren oder breiteren Leib kleiner oder größer. `bild` zählt
// seine Bilder: Funken springen, Flammen züngeln, das Sägeblatt dreht sich.
import { hex } from '../../gfx/pix';
import { noise, type Tex, type V3 } from '../puppe';
import { at, type Bank, type Ort, type Stoff, type TeilOpt } from './bank';
import { EISEN, MESSING } from './faust';
import { schaedel } from './relikt-schaedel';
import { achteck, dorn, kant, KNOCHEN, krone, type Licht, orgel, type P2, SCHWARZ, STAHL } from './relikt-teile';

export interface Kopf {
  c: Licht;
  z0: number;
  k: number;
  /** 1..3 */
  stufe: number;
  meister: boolean;
  bild: number;
}
/** baut ihn und sagt, wo auf der Laufachse seine Mündung liegt */
type Bau = (b: Bank, q: Ort, d: Kopf) => number;

/** Ohne Kern: ein Lauf mit Krone, daneben je Stufe mehr Pfeifen; auf der dritten sitzt ein Schädel auf dem Kragen */
const lauf: Bau = (b, q, { c, z0, k, stufe }) => {
  const e = b.teil(q, EISEN, { group: 40 });
  const [r, L, w] = [[1.5, 3.8, 2], [1.9, 5, 2.6], [2.2, 5.6, 3.1]][stufe - 1].map((v) => v * k);
  const z1 = z0 + (stufe === 1 ? 1.2 : stufe === 2 ? 1.4 : 1.8);
  kant(b, e, z0, z1, w, w);
  kant(b, e, z1, z1 + L, r, r * 0.92);
  // (Kerben im Lauf; ab der zweiten Stufe glimmt es darin)
  for (const t of stufe > 1 ? [0.24, 0.52, 0.8] : [0.29, 0.6]) {
    const z = z1 + L * t;
    b.strich(e, [-r * 0.45, r, z], [r * 0.45, r, z], -2, stufe > 1 ? c[stufe - 1] : undefined);
  }
  if (stufe === 2) orgel(b, q, c, 1, 2.6 * k, 0.2, z1, 4.6 * k, 0.75 * k, 0);
  if (stufe === 3) orgel(b, q, c, 3, 2.9 * k, 0.6, z1 - 0.4, 6.4 * k, 0.8 * k, 1.7 * k);
  const z = z1 + L;
  krone(b, q, c, z, r * 0.92, r * (stufe === 3 ? 1.27 : 1.21), 1.6 + stufe * 0.2, 0.7 + stufe * 0.5);
  dorn(b, q, c, z - 0.3, r, 1.2 + 0.2 * stufe);
  if (stufe === 3) schaedel(b, q, 'leer', c, z0 + 1, 3.4 * k, 3.9 * k);
  return z + 3;
};

/** Blitz: eine Stimmgabel aus Eisen, zwischen den Zinken springt es über. Meister: länger, und in der Mitte steht eine dritte Zinke */
const gabel: Bau = (b, q, { c, z0, k: g, meister, bild }) => {
  const k = b.teil(q, EISEN, { group: 40 }),
    m = b.teil(q, MESSING, { group: 42 }),
    hell = b.teil(q, EISEN, { group: 90, tex: () => c[3] }),
    matt = b.teil(q, EISEN, { group: 92, tex: () => c[2] });
  const lang = meister ? 1.22 : 1;
  const Z = (z: number): number => z0 + z * g * lang;
  kant(b, k, z0, Z(1.8), 2.7 * g, 2.7 * g);
  b.strang(m, [{ z: Z(1.8), q: achteck(2 * g) }, { z: Z(2.6), q: achteck(1.7 * g) }]);
  for (const s of [-1, 1]) {
    const sch = (x: number, r: number, y = 0.3): P2[] => ([[-r, -r * 0.8], [-r, r * 0.6], [-r * 0.5, r], [r * 0.5, r], [r, r * 0.6], [r, -r * 0.8]] as P2[]).map(([u, v]) => [(s * x + u) * g, (y + v) * g]);
    b.strang(k, [{ z: Z(1.4), q: sch(1.5, 0.9) }, { z: Z(3.6), q: sch(3.1, 0.85) }, { z: Z(11.8), q: sch(3.2, 0.66, 0.8) }, { z: Z(13.8), q: sch(2.6, 0.38, 1.1) }]);
    b.strich(k, [(s * 3.1 - 0.42) * g, 1.15 * g, Z(3.7)], [(s * 3.2 - 0.3) * g, 1.46 * g, Z(11.8)], 1);
    // Isolatoren: Ringe aus Messing
    for (const z of [5, 7.6, 10.2]) b.strang(m, [{ z: Z(z), q: sch(3.12, 1.02, 0.36 + (z - 3.4) * 0.05) }, { z: Z(z) + 0.8 * g, q: sch(3.13, 1.02, 0.4 + (z - 3.4) * 0.05) }]);
    b.rohr(hell, [s * 2.55 * g, 1.2 * g, Z(13.6)], [s * 2.45 * g, 1.2 * g, Z(14.6)], 0.7 * g, 0.4 * g, 8);
  }
  if (meister) {
    b.rohr(k, [0, 0.3, Z(2)], [0, 0.9 * g, Z(12.4)], 0.8 * g, 0.5 * g, 10);
    for (const z of [5, 7.6, 10.2]) b.rohr(m, [0, 0.4, Z(z)], [0, 0.45, Z(z) + 0.7 * g], 1.05 * g, 1.05 * g, 10);
    b.rohr(hell, [0, 0.95 * g, Z(12.4)], [0, 1 * g, Z(13.8)], 0.75 * g, 0.3 * g, 8);
  }
  // Funken: ein Zickzack von Zinke zu Zinke
  const zack = (a: V3, e: V3, n: number, w: number, r: number): void => {
    let p = a;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const j = i === n ? 0 : 1;
      const samen = bild * 5 + 1;
      const v: V3 = [a[0] + (e[0] - a[0]) * t + (noise(i, samen) - 0.5) * w * j * 0.6, a[1] + (e[1] - a[1]) * t + (noise(i, samen + 7) - 0.5) * w * j, a[2] + (e[2] - a[2]) * t + (noise(i, samen + 3) - 0.5) * w * 2 * j];
      b.rohr(hell, p, v, r, r, 6);
      b.rohr(matt, [p[0], p[1] - 0.1, p[2] + 0.12], [v[0], v[1] - 0.1, v[2] + 0.12], r * 2, r * 2, 6);
      p = v;
    }
  };
  const X = 2.4 * g;
  zack([-X, 1.2 * g, Z(14)], [X, 1.2 * g, Z(14)], 7, 1.7, 0.17);
  zack([-X, 0.9 * g, Z(9.2 - bild)], [X, g, Z(9.6 - bild)], 6, 1.5, 0.14);
  if (bild !== 1) zack([0, 1.2 * g, Z(2.6)], [(bild ? -2.3 : 2.3) * g, 0.9 * g, Z(6.4)], 5, 1.2, 0.12);
  return Z(14.6);
};

/** Spreng: ein kurzes, dickes Rohr mit einem Maul voller Zähne. Meister: ein Mörser, länger, mit einem Reif mehr */
const rohr: Bau = (b, q, { c, z0, k: g, meister }) => {
  const k = b.teil(q, EISEN, { group: 40 }),
    m = b.teil(q, MESSING, { group: 42 }),
    kn = b.teil(q, KNOCHEN, { group: 44 });
  const reife = meister ? 4 : 3,
    Z = (z: number): number => z0 + z * g;
  const e0 = 2 + 3.2 * (reife - 1);
  const dick = meister ? 1.1 : 1;
  const r = 3.6 * g * dick;
  kant(b, k, z0, Z(1.4), 2.8 * g, 3.4 * g);
  kant(b, k, Z(1.4), Z(e0), r * 0.97, r * 1.03);
  for (let i = 0; i < reife; i++) {
    const z = Z(1.4 + 3.2 * i);
    b.strang(m, [{ z, q: achteck(r * 1.07) }, { z: z + g, q: achteck(r * 1.08) }]);
    for (const x of [-1, 0, 1]) b.strich(m, [x * g, r * 1.08, z + 0.5], [x * g, r * 1.08, z + 0.6], -2);
    if (i) b.strich(k, [-1.1 * g, r, z - 1.3 * g], [1.1 * g, r, z - 1.3 * g], 0, c[2]);
  }
  b.strang(k, [{ z: Z(e0 + 0.4), q: achteck(r * 1.03) }, { z: Z(e0 + 1.6), q: achteck(r * 1.22) }]);
  const e = achteck(r * 1.22);
  for (let i = 0; i < 8; i++) for (const t of [0.27, 0.73]) {
    const w = e[i],
      v = e[(i + 1) % 8];
    const p = (u: number, f: number): V3 => [(w[0] + (v[0] - w[0]) * u) * f, (w[1] + (v[1] - w[1]) * u) * f, Z(e0 + 1.6)];
    const sp = p(t, 1.12);
    b.koerper(kn, [p(t - 0.2, 1), p(t + 0.2, 1), p(t + 0.2, 0.84), p(t - 0.2, 0.84)], [0, 0, 0, 0].map((): V3 => [sp[0], sp[1], Z(e0 + 4)]));
  }
  return Z(e0 + 3);
};

/** Plasma: ein Lauf, von Spulen umfasst, in seiner Mitte fließt es. Meister: zwei Läufe, die zusammengewachsen sind */
const spulen: Bau = (b, q, { c, z0, k: g, meister, bild }) => {
  const k = b.teil(q, EISEN, { group: 40 }),
    m = b.teil(q, MESSING, { group: 42 }),
    fluss = b.teil(q, EISEN, { group: 41, tex: (s) => (noise(Math.floor(s.z * 1.6) + bild * 3, 3) > 0.5 || Math.abs(s.x) < 0.2 ? c[3] : c[2]) }),
    spule = b.teil(q, EISEN, { group: 44, tex: (s) => (s.nz < -0.8 ? undefined : s.ny > 0.5 ? c[2] : c[1]) });
  const Z = (z: number): number => z0 + z * g,
    breit = meister ? 1.5 : 0,
    r = meister ? 1.35 : 1.8,
    seiten = meister ? [-1, 1] : [0];
  kant(b, k, z0, Z(1.4), 2.6 * g, 2.6 * g);
  const oval = (r: number, x: number): P2[] => achteck(r * g).map(([u, v]) => [u + Math.sign(u) * x * g, v]);
  for (const s of seiten) kant(b, k, Z(1.4), Z(15.9), r * g, r * 0.92 * g, s * breit * g);
  // (vollendet fließt es zwischen den Läufen, sonst in einer Rinne obenauf)
  if (meister) b.quader(fluss, -breit * 0.7 * g, breit * 0.7 * g, -0.4, 1.1 * g, Z(1.4), Z(14.8));
  else b.quader(fluss, -0.62 * g, 0.62 * g, r * 0.8 * g, r * 1.06 * g, Z(1.4), Z(15));
  // die Spulen: leuchtende Reifen darum, davor je ein schmaler Reif aus Messing
  for (const z of meister ? [3.2, 6.4, 9.6, 12.8] : [3.8, 7.8, 11.8]) {
    b.strang(m, [{ z: Z(z), q: oval(r * 1.24, breit) }, { z: Z(z) + 0.35, q: oval(r * 1.24, breit) }]);
    b.strang(spule, [{ z: Z(z) + 0.35, q: oval(r * 1.38, breit) }, { z: Z(z) + 1.6 * g, q: oval(r * 1.38, breit) }]);
  }
  for (const s of seiten) b.strang(m, [{ z: Z(15.4), q: achteck(r * 1.06 * g, 0, 0.42, s * breit * 1.05 * g) }, { z: Z(16.6), q: achteck(r * 1.24 * g, 0, 0.42, s * breit * 1.1 * g) }]);
  return Z(16.6);
};

/** Säge: ein Blatt so breit wie ein Teller, zwischen zwei Backen gespannt. Bild 3: es ist gerade unterwegs. Meister: größer, mit längeren Zähnen */
const saege: Bau = (b, q, { z0, k: g, meister, bild }) => {
  const k = b.teil(q, EISEN, { group: 40 }),
    m = b.teil(q, MESSING, { group: 42 });
  const Z = (z: number): number => z0 + z * g;
  const M: P2 = [0, Z(8)],
    R = (meister ? 5.6 : 4.7) * g;
  if (bild < 3) {
    // das Blatt: blank, in Ringen geschliffen, mit Schlitzen; die Zähne weisen alle in eine Richtung
    const n = 12,
      dreh = bild / 3 / n;
    const blatt = b.teil(q, STAHL, { group: 36, tex: (s) => {
      if (s.ny < 0.7) return;
      const r = Math.hypot(s.x - M[0], s.z - M[1]) / R;
      const w = ((Math.atan2(s.x - M[0], s.z - M[1]) / 6.2832 - dreh + 2 + r * 0.06) % (1 / 6)) * 6;
      if (r > 0.5 && r < 0.8 && w < 0.16) return hex('#12141c');
      s.l = r > 1.1 ? 0.92 : r > 0.94 ? 0.74 : r > 0.84 ? 0.4 : r > 0.36 ? (s.x < M[0] - 0.6 ? 0.74 : 0.58) : 0.4;
    } });
    b.rohr(blatt, [M[0], 0.9, M[1]], [M[0], 1.2, M[1]], R, R, 28);
    const lang = meister ? 1.42 : 1.34;
    for (let i = 0; i < n; i++) {
      const w = (i / n + dreh) * 6.2832;
      const p = (u: number, r: number, y: number): V3 => [M[0] + Math.sin(w + u) * r, y, M[1] + Math.cos(w + u) * r];
      b.koerper(blatt, [p(0, R * 0.96, 0.92), p(0.4, R * 0.96, 0.92), p(0.36, R * lang, 1.05)], [p(0, R * 0.96, 1.18), p(0.4, R * 0.96, 1.18), p(0.36, R * lang, 1.05)]);
    }
  }
  // die Backen halten es an der Nabe
  kant(b, k, z0, Z(1.8), 2.7 * g, 2.9 * g);
  const o = 2.1 * g;
  b.strang(k, [{ z: Z(1.6), q: [[-1.5 * g, 1.2], [-1.2 * g, o], [1.2 * g, o], [1.5 * g, 1.2]] }, { z: Z(7.8), q: [[-0.8 * g, 1.3], [-0.6 * g, 1.95], [0.6 * g, 1.95], [0.8 * g, 1.3]] }]);
  b.rohr(m, [M[0], 1.2, M[1]], [M[0], 2.2, M[1]], 1.25 * g, 1.1 * g, 12);
  b.strich(k, [-1.1 * g, o, Z(1.8)], [-0.6 * g, 1.95, Z(7)], 1);
  for (const s of [-1, 1]) b.strang(k, [{ z: Z(1), q: ([[-0.7, -1.4], [-0.7, 0.5], [0.7, 0.5], [0.7, -1.4]] as P2[]).map(([x, y]): P2 => [(s * 2.9 + x) * g, y]) }, { z: Z(5.4), q: ([[-0.45, -0.9], [-0.45, 0.6], [0.45, 0.6], [0.45, -0.9]] as P2[]).map(([x, y]): P2 => [(s * 5.6 + x) * g, y]) }]);
  return Z(13);
};

/** Brand: ein Feuerkorb, der sich nach vorn weitet, von Krallen aus Knochen umfasst; darin lodert es. Meister: höhere Flammen, längere Krallen */
const korb: Bau = (b, q, { c, z0, k: g, meister, bild }) => {
  const weit = (meister ? 4.3 : 3.8) * g;
  const k = b.teil(q, EISEN, { group: 40 }),
    m = b.teil(q, MESSING, { group: 42 }),
    kn = b.teil(q, KNOCHEN, { group: 44 }),
    // (durch die Schlitze im Eisen sieht man die Glut)
    glut = b.teil(q, SCHWARZ, { group: 41, tex: (s) => {
      const w = (((Math.atan2(s.x, s.y) / 6.2832 + 1) * 12) % 1) - 0.5;
      if (Math.abs(w) > 0.3) return;
      return c[noise(Math.floor(s.z * 1.5) + bild * 5, Math.floor(s.x * 1.2)) > 0.45 ? 3 : 2];
    } }),
    // (unten weiß, zur Spitze hin dunkler)
    flamme = b.teil(q, EISEN, { group: 46, tex: (s) => c[s.y > weit * 1.35 ? 1 : s.y > weit || s.nx * s.nx > 0.3 ? 2 : 3] });
  const Z = (z: number): number => z0 + z * g;
  kant(b, k, z0, Z(1.6), 2.7 * g, 2.5 * g);
  b.strang(m, [{ z: Z(1.6), q: achteck(2.2 * g) }, { z: Z(2.6), q: achteck(2.3 * g) }]);
  b.strang(glut, [{ z: Z(2.6), q: achteck(2 * g) }, { z: Z(7.4), q: achteck(weit * 0.92) }]);
  b.strang(m, [{ z: Z(4.6), q: achteck(2.95 * g) }, { z: Z(5.2), q: achteck(3.15 * g) }]);
  b.strang(m, [{ z: Z(7.4), q: achteck(weit) }, { z: Z(8.6), q: achteck(weit * 1.06) }]);
  // Krallen: aus dem Reif heraus und wieder nach innen gebogen
  for (let i = 0; i < 6; i++) {
    const w = ((i + 0.5) / 6) * 6.2832;
    const p = (r: number, z: number, u: number, d: number): V3 => [Math.sin(w + u) * (r + d), Math.cos(w + u) * (r + d), Z(z)];
    const ring = (r: number, z: number, u: number, d: number): V3[] => [p(r, z, -u, 0), p(r, z, u, 0), p(r, z, u, d), p(r, z, -u, d)];
    const L = meister ? 1.35 : 1;
    const zug = [ring(weit * 0.96, 8.2, 0.15, 0.9 * g), ring(weit * 1.12, 8.4 + 2.6 * L, 0.11, 0.7 * g), ring(weit * 0.8, 8.4 + 5.4 * L, 0.04, 0.2 * g)];
    b.koerper(kn, zug[0], zug[1]);
    b.koerper(kn, zug[1], zug[2]);
  }
  // Flammen: Zungen, die aus dem Korb schlagen und nach oben lecken
  const hoch = meister ? 1.4 : 1;
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 1.25 * g,
      h = (1.6 + 2.6 * noise(i * 3 + bild * 7, 2)) * hoch * g * (1 - Math.abs(i - 2) * 0.16);
    const y = weit * (0.62 - Math.abs(i - 2) * 0.1);
    b.rohr(flamme, [x, y, Z(9 + i * 0.1)], [x * 1.05 + (noise(i, bild + 9) - 0.5) * 1.2, y + h, Z(10.2 + i * 0.1)], 0.95 * g, 0.12, 7);
  }
  return Z(11);
};

/** Löcher im Kühlmantel: in Reihen versetzt, darin glimmt es */
const loecher = (c: Licht, z0: number, je: number): Tex => (s) => {
  if (Math.abs(s.nz) > 0.5) return;
  const reihe = Math.floor((s.z - z0) / je);
  const w = ((Math.atan2(s.nx, s.ny) / 6.2832 + 1) * 7 + (reihe & 1) * 0.5) % 1,
    v = (s.z - z0) / je - reihe;
  const d = Math.hypot((w - 0.5) / 0.27, (v - 0.5) / 0.3);
  if (d < 1) return d < 0.5 ? c[1] : hex('#07080c');
};
/** ... und in den Läufen des Bündels: Schlitze längs, damit sie die Linie nicht brechen, drei hintereinander */
const schlitze = (c: Licht, z0: number, je: number): Tex => (s) => {
  const v = (s.z - z0) / je,
    n = Math.floor(v);
  if (n < 0 || n > 2 || Math.abs(s.nz) > 0.5) return;
  const w = (((Math.atan2(s.nx, s.ny) / 6.2832 + 1) * 5 + 0.5) % 1) - 0.5;
  const d = Math.hypot(w / 0.2, Math.max(0, Math.abs(v - n - 0.4) - 0.16) / 0.14);
  if (d < 1) return d < 0.62 ? c[2] : hex('#07080c');
};
/** Läufe sind blank: Flecken brächen die geraden Linien */
const BLANK: Stoff = { ...EISEN, alt: undefined };
/** Blei: ein Lauf im gelochten Kühlmantel, vorn ein Feuerdämpfer, so dick wie der Mantel (ein Trichter ließe ihn krumm aussehen). Bild 1: er ist
 * zurückgelaufen */
const mantel: Bau = (b, q, { c, z0, k: g, bild }) => {
  const k = b.teil(q, EISEN, { group: 40, kalt: true }),
    m = b.teil(q, MESSING, { group: 42, kalt: true }),
    dunkel = b.teil(q, SCHWARZ, { group: 41 });
  const Z = (z: number): number => z0 + z * g,
    r = 2.15 * g,
    lauf = bild === 1 ? -1.6 * g : 0;
  kant(b, k, z0, Z(1.6), 2.7 * g, 2.6 * g);
  b.rohr(m, [0, 0, Z(1.6)], [0, 0, Z(2.4)], 2.4 * g, 2.4 * g, 16);
  b.rohr(b.teil(q, BLANK, { group: 43, kalt: true, tex: loecher(c, Z(2.8), 3.7 * g) }), [0, 0, Z(2.4)], [0, 0, Z(14.2)], r, r, 16);
  b.rohr(m, [0, 0, Z(14)], [0, 0, Z(15)], r * 1.1, r * 1.1, 16);
  // der Lauf selbst, vorn heraus, und sein Dämpfer mit Schlitzen
  b.rohr(dunkel, [0, 0, Z(15)], [0, 0, Z(17.5)], r * 0.8, r * 0.8, 12);
  b.rohr(k, [0, 0, Z(17) + lauf], [0, 0, Z(21.5) + lauf], r, r * 1.04, 16);
  for (const x of [-0.5, 0, 0.5]) b.strich(k, [x * r, Math.sqrt(1 - x * x) * r, Z(17.8) + lauf], [x * r, Math.sqrt(1 - x * x) * r, Z(20.8) + lauf], -2);
  b.rohr(m, [0, 0, Z(21.5) + lauf], [0, 0, Z(22.2) + lauf], r * 1.14, r * 1.14, 16);
  dorn(b, q, c, Z(14.4), r * 1.1, 1.1 * g);
  return Z(22);
};

/** Blei, ganz gewachsen: drei Läufe in einem Bündel, das sich dreht (vier Bilder bis zum nächsten Lauf). Liefert alle Mündungen.
 * Gerade wirkt es nur, wenn nichts die Kanten der Läufe unterbricht: glatte Rohre, runde Scheiben, die in jedem Bild gleich aussehen. */
export function drehlauf(b: Bank, q: Ort, { c, z0, k: g, bild }: Kopf, laeufe = 3, y0 = 0.7): V3[] {
  const k = b.teil(q, EISEN, { group: 40, kalt: true }),
    m = b.teil(q, MESSING, { group: 42, kalt: true }),
    welle = b.teil(q, EISEN, { group: 41, tex: () => c[bild & 1 ? 2 : 1] });
  const Z = (z: number): number => z0 + z * g,
    R = (laeufe > 3 ? 2.5 : 2.35) * g,
    r = (laeufe > 3 ? 1.45 : 1.6) * g,
    Y = y0 * g;
  const orte = Array.from({ length: laeufe }, (_, i): P2 => {
    const w = ((i + bild / 4) / laeufe) * 6.2832;
    return [Math.sin(w) * R, Y + Math.cos(w) * R];
  });
  // der Antrieb, davor die Welle, die glimmt
  kant(b, k, z0 - 0.4, Z(1.2), 2.4 * g, 2.6 * g, 0, Y);
  b.rohr(welle, [0, Y, Z(1.2)], [0, Y, Z(17)], 1.1 * g, 1.1 * g, 10);
  orte.forEach(([x, y], i) => {
    const e = b.teil(q, BLANK, { group: 1000 * (i + 1) + 43, kalt: true, tex: schlitze(c, Z(4.2), 4.3 * g) }),
      mu = b.teil(q, MESSING, { group: 1000 * (i + 1) + 44, kalt: true });
    // (hinten rund geschlossen, dann ein glattes Rohr mit einer Glanzkante bis ganz nach vorn)
    b.rohr(e, [x, y, Z(0.2)], [x, y, Z(2.2)], r * 0.62, r, 14);
    b.rohr(e, [x, y, Z(2.2)], [x, y, Z(18.4)], r, r, 14);
    b.strich(e, [x - r * 0.42, y + r * 0.91, Z(2.4)], [x - r * 0.42, y + r * 0.91, Z(17.2)], 1);
    b.rohr(mu, [x, y, Z(17.4)], [x, y, Z(18.8)], r * 1.1, r * 1.1, 14);
  });
  // (innen halten Scheiben sie zusammen: So sieht man die Läufe außen herum ganz)
  b.rohr(k, [0, Y, Z(7)], [0, Y, Z(8.4)], R + r * 0.2, R + r * 0.2, 18);
  b.rohr(m, [0, Y, Z(13.4)], [0, Y, Z(14.4)], R + r * 0.2, R + r * 0.2, 18);
  return orte.map(([x, y]): V3 => [x, y, Z(18.8)]);
}

/** Das vollendete Blei: Links und rechts der Läufe steht eine Sense, vom Knochen gehalten, die Spitze nach unten gekrümmt */
function sensen(b: Bank, q: Ort, g: number, x: number, y: number, z: number): void {
  for (const s of [1, -1]) {
    const st = b.teil(q, STAHL, { group: 34, kalt: true }),
      kn = b.teil(q, KNOCHEN, { group: 35, kalt: true });
    b.rohr(kn, [s * x * 0.5, y - 0.6 * g, z - 2 * g], [s * (x + 1.1 * g), y + 1.5 * g, z + 0.4 * g], 0.85 * g, 0.7 * g, 8);
    // ein Bogen von oben an den Läufen nach außen und hinab, zur Spitze hin schmal; der Rücken dunkel, die Schneide blank
    const n = 9,
      R = 7.2 * g;
    const ring = (t: number): V3[] => {
      const w = (102 - 116 * t) * (Math.PI / 180);
      const dick = 2.5 * g * Math.sin(Math.PI * (0.3 + 0.7 * t)) ** 0.8;
      const p = (rr: number, dz: number): V3 => [s * (x + 1.6 * g + Math.cos(w) * rr), y + 2.4 * g - R * 0.78 + Math.sin(w) * rr * 0.86, z + dz];
      return [p(R - dick, 0.35), p(R, 0), p(R, 0.7), p(R - dick, 0.55)];
    };
    for (let i = 0; i < n; i++) {
      b.koerper(st, ring(i / n), ring((i + 1) / n));
      const [a, e] = [ring(i / n), ring((i + 1) / n)];
      b.strich(st, a[1], e[1], -2);
    }
  }
}

const KOEPFE = { leer: lauf, arc: gabel, blast: rohr, plasma: spulen, saw: saege, burn: korb, lead: mantel } satisfies Record<string, Bau>;
export type Kern = keyof typeof KOEPFE;
/** Ein Kopf für sich, wohin man ihn haben will (relikt-erweckt.ts); `n` trennt gleiche voneinander. Liefert seine Mündung */
export const kopf = (b: Bank, q: Ort, kern: Kern, d: Kopf, x = 0, y = 0, n = 0): V3 => [x, y, KOEPFE[kern](nummer(b, n), { m: q.m, o: at(q, [x, y, 0]) }, d)];

/** Wo die Köpfe sitzen: die beiden der zweiten Stufe so weit neben der Mitte, die drei der dritten ebenso, der dritte darüber und davor – und wie groß sie dann sind */
interface Platz {
  zwei: [x: number, k: number];
  drei: [x: number, k: number, y: number, z: number, kOben: number];
}
const PLAETZE: Record<Exclude<Kern, 'leer'>, Platz> = {
  arc: { zwei: [3.5, 0.68], drei: [4.5, 0.66, 1.5, 0, 0.7] },
  blast: { zwei: [3.5, 0.74], drei: [4.3, 0.7, 1.9, 0.4, 0.66] },
  plasma: { zwei: [2.7, 0.95], drei: [3.5, 0.9, 1.6, 0.6, 0.88] },
  saw: { zwei: [4, 0.72], drei: [4.7, 0.7, 1.5, 2.6, 0.78] },
  burn: { zwei: [3.5, 0.72], drei: [4.6, 0.66, 1.9, 0.2, 0.66] },
  // (seine dritte Stufe ist ein Bündel, das sich dreht: drehlauf)
  lead: { zwei: [2.75, 0.9], drei: [0, 1, 0, 0, 1] },
};
/** Dieselbe Bank, nur bekommt alles, was man darauf baut, eigene Nummern: So steht zwischen gleichen Köpfen eine Kontur */
const nummer = (b: Bank, n: number): Bank => (n ? Object.assign(Object.create(b) as Bank, { teil: (q: Ort, s: Stoff, o: TeilOpt = {}) => b.teil(q, s, { ...o, group: (o.group ?? 0) + n * 1000 }) }) : b);

/** Setzt so viele Köpfe auf den Leib, wie die Stufe zählt; zurück kommen ihre Mündungen (im Raum der Waffe) */
export function setze(b: Bank, q: Ort, kern: Kern, d: Kopf): V3[] {
  const bau = KOEPFE[kern];
  if (kern === 'leer') return [[0, 0.4, bau(b, q, d)]];
  const { zwei, drei } = PLAETZE[kern];
  const eine = (n: number, x: number, y: number, z: number, k: number): V3 => {
    const v: V3 = [x * d.k, y * d.k, 0];
    // (jeder zeigt ein anderes Bild, damit sie nicht im Gleichschritt zucken; vom Blei läuft immer nur einer zurück: Bild 1 der rechte, 2 der linke)
    const bild = kern === 'lead' ? (d.stufe === 1 ? d.bild : d.bild === 2 - n ? 1 : 0) : kern === 'saw' && d.bild === 3 ? 3 : (d.bild + n) % (kern === 'saw' ? 3 : BILDER[kern]);
    return [v[0], v[1] + 0.4, bau(nummer(b, n), { m: q.m, o: at(q, v) }, { ...d, z0: d.z0 + z, k: d.k * k, bild })];
  };
  if (kern === 'lead' && d.meister && d.stufe < 3) sensen(b, q, d.k * (d.stufe === 1 ? 0.8 : 0.85), (d.stufe === 1 ? 1.6 : 4.4) * d.k, 0.6 * d.k, d.z0 + 9 * d.k);
  if (d.stufe === 1) return [eine(0, 0, 0, 0, 0.92)];
  // das Joch, auf dem sie sitzen
  const x = (d.stufe === 2 ? zwei[0] : drei[0]) * d.k,
    e = b.teil(q, EISEN, { group: 38 }),
    m = b.teil(q, MESSING, { group: 39 });
  b.strang(e, [d.z0 - 0.8, d.z0 + 0.5].map((z) => ({ z, q: [[-x - 1.4, -1.3], [-x - 1.4, 0.7], [-x * 0.5, 1.5], [x * 0.5, 1.5], [x + 1.4, 0.7], [x + 1.4, -1.3]] as P2[] })));
  b.strang(m, [d.z0 + 0.5, d.z0 + 0.9].map((z) => ({ z, q: [[-x - 1.6, -1.5], [-x - 1.6, 0.8], [-x * 0.5, 1.7], [x * 0.5, 1.7], [x + 1.6, 0.8], [x + 1.6, -1.5]] as P2[] })));
  if (d.stufe === 2) return [eine(1, zwei[0], 0, 0.6, zwei[1]), eine(0, -zwei[0], 0, 0.6, zwei[1])];
  // (vom Blei sitzt er vorn auf dem Kasten: gurtkasten)
  if (kern === 'lead') {
    if (d.meister) sensen(b, q, d.k * 0.9, 3 * d.k, 2 * d.k, d.z0 + 9 * d.k);
    return drehlauf(b, q, { ...d, z0: d.z0 + 0.6, k: d.k * 0.95 });
  }
  // (auf dem mittleren sitzt der Schädel: Der gehört zur dritten Stufe, mit Kern und ohne)
  schaedel(b, q, kern, d.c, d.z0 - 0.9, 3.3 * d.k, 3.8 * d.k);
  return [eine(2, 0, drei[2], 0.6 + drei[3], drei[4]), eine(1, drei[0], 0, 0.6, drei[1]), eine(0, -drei[0], 0, 0.6, drei[1])];
}
/** So viele Bilder hat jeder */
export const BILDER: Record<Kern, number> = { leer: 1, arc: 3, blast: 1, plasma: 2, saw: 4, burn: 3, lead: 4 };
/** ... auf dieser Stufe: Das Blei läuft auf der ersten nur vor und zurück */
export const bilder = (kern: Kern, stufe: number): number => (kern === 'lead' ? stufe + 1 : BILDER[kern]);
