// ENTWURF, noch nicht im Spiel: die vierte Stufe des Relikts. Es erwacht.
//
// Bis zur dritten Stufe bekommt es mit jeder eine Mündung mehr und wird größer. Auf der vierten bleibt der Leib, wie er ist, und die Waffe so
// breit, wie sie war: Der Spieler soll sehen, was vor ihm steht. Neu ist nur, dass sie lebt. Das Glas der Kammer ist gesprungen, und davor
// sitzt der Schädel eines Tiers und sieht ihn an. In jedem Kern erwacht ein anderes:
//   - Blitz: der Hirsch. Zwischen den Stangen seines Geweihs steht ein Kugelblitz
//   - Blei: der Stier. Zwischen seinen Hörnern drehen sich vier Läufe
//
// (Ein erster Entwurf hatte Rippen wie Flügel und das Magazin als Strahlenkranz um die Waffe. Das war zu viel und verdeckte die Gegner.)
//
// Dieselben Lagen wie sonst (relikt.ts), damit das Spiel sie bewegen kann, ohne neu zu zeichnen.
import { type Col, EMI, hex } from '../../gfx/pix';
import { add, mix, mul, noise, norm, sub, type V3 } from '../puppe';
import { at, Bank, type Bild, mitKorn, type Ort } from './bank';
import { EISEN, MESSING } from './faust';
import { type Gestalt, inBild, type Lagen, type Leib, leib, LEIB, loese, magazinLagen, mittig, PLATZ } from './relikt';
import { drehlauf } from './relikt-koepfe';
import { amGriff, anStange, BLATT, DUNKEL, GLAS, KNOCHEN, LICHT, type Licht } from './relikt-teile';

/** Der Leib der dritten Stufe, die Kammer etwas kürzer: Davor braucht der Schädel Platz */
const D: Leib = { ...LEIB[3], l: 11.6, rippen: [2.6, 4.9, 7.2, 9.5], riss: true };
/** ... und etwas flacher gehalten, damit unter dem Fadenkreuz so viel frei bleibt wie bisher */
const Q: [V3, number] = [PLATZ[3][0], 8.8];

export const zeichneErweckt = (g: Gestalt): Lagen => mitKorn(1, () => zerlegt(g));

function zerlegt(g: Gestalt): Lagen {
  const c = LICHT[g.kern],
    q = mittig(...Q),
    blei = g.kern === 'lead';
  const bank = (): Bank => {
    const b = new Bank(1);
    b.schein = { at: at(q, [0, D.h + 2.6, D.l * 0.55]), r: 3 + D.r, farbe: c[2] };
    return b;
  };
  const vorn = (leer: boolean): Bild => {
    const b = bank();
    leib(b, q, c, D, 1, g.meister);
    amGriff(b, q, 1);
    anStange(b, q, 13.4, D.w, leer);
    tier(b, q, c, D.l + 0.6, 2.7, blei ? 0.62 : 0.64, blei ? STIER : HIRSCH);
    return b.zeichne();
  };
  const ganz = vorn(false),
    frei = vorn(true);
  loese(frei, BLATT, 8, c, () => DUNKEL[BLATT]);
  loese(frei, GLAS, 1, c, (ton) => c[ton]);
  const heller: Licht = [c[1], c[2], c[3], (0xffffff | EMI) as Col];
  let vor: V3[] = [];
  const kopf = Array.from({ length: blei ? 4 : 3 }, (_, bild) => {
    const b = bank();
    // (der Kugelblitz leuchtet das Geweih an)
    if (!blei) b.schein = { at: at(q, [0, 8, D.l + 2]), r: 5, farbe: c[2] };
    if (blei) hoerner(b, q, D.l);
    const m = blei ? drehlauf(b, q, { c, z0: D.l + 0.4, k: 1.05, stufe: 3, meister: false, bild }, 4, 2) : geweih(b, q, c, D.l, bild);
    if (!bild) vor = m;
    return b.zeichne();
  });
  return {
    blatt: loese(ganz, BLATT, 8, c, () => DUNKEL[BLATT]),
    glut: loese(ganz, GLAS, 1, heller, (ton) => c[ton])[0],
    leib: ganz,
    frei,
    ...magazinLagen(g, D, q, bank),
    kopf,
    muendungen: vor.map((p) => inBild(q, p)),
    kammer: inBild(q, [0, D.h, D.l * 0.5]),
  };
}

// ---------------------------------------------------------------- Der Schädel

/** Ein Tierschädel, von oben nach unten: Höhe, halbe Breite, so weit steht er vor. Dann die Augen (x, y, Halbmesser) und die Nase (oben, unten, Abstand) */
interface Tier {
  quer: [y: number, w: number, vor: number][];
  auge: [number, number, number, number];
  nase: [number, number, number];
}
const HIRSCH: Tier = {
  quer: [[7.3, 1.3, -1.4], [6.6, 2.1, -0.5], [5, 2.6, 0], [4, 2.75, 0.2], [3, 1.9, 0.2], [1.2, 1.3, 0.7], [0, 1.15, 0.9], [-0.6, 0.8, 0.4]],
  auge: [1.4, 3.65, 1, 0.98],
  nase: [1.5, 0.1, 0.46],
};
const STIER: Tier = {
  quer: [[6.3, 2.3, -1.4], [5.7, 3.3, -0.4], [4.4, 3.5, 0.1], [3.5, 3.3, 0.2], [2.2, 2.2, 0.3], [0.8, 1.8, 0.8], [-0.2, 1.9, 0.9], [-0.9, 1.4, 0.4]],
  auge: [1.95, 3.25, 1.2, 1],
  nase: [1.3, -0.2, 0.75],
};
function tier(b: Bank, q: Ort, c: Licht, z: number, y: number, g: number, { quer, auge: [ax, ay, aw, ah], nase: [no, nu, nx] }: Tier): void {
  const loch = hex('#0f0a12');
  const k = b.teil(q, KNOCHEN, { group: 48, kalt: true, tex: (s) => {
    const X = Math.abs(s.x) / g,
      Y = (s.y - y) / g;
    // (die Augen stehen schräg: innen tiefer. Darüber der Wulst, darin brennt es)
    const u = (X - ax) / aw,
      v = (Y - ay - (X - ax) * 0.45) / ah;
    const r = Math.hypot(u, v);
    if (r < 1) return Math.hypot(u, v * 1.3 - 0.1) < 0.5 ? c[3] : loch;
    if (r < 1.5 && v > 0.4) s.l += 0.18;
    if (Y < no && Y > nu && Math.abs(X - nx * (0.75 + (no - Y) * 0.2)) < 0.26 + (no - Y) * 0.12) return loch;
    // (die Naht über der Stirn, daneben ein Riss; die Schläfen sind eingefallen)
    if (X < 0.13 && Y > ay + 0.6) s.l -= 0.22;
    const zz = ay + 1.3 + (s.x / g - 0.2) * 1.1 + (Math.floor(s.x / g / 0.42) & 1 ? 0.25 : 0);
    if (s.x > 0.2 && X < ax + 0.5 && Math.abs(Y - zz) < 0.14) return hex('#5c4a40');
    if (X > ax + aw * 0.75 && Y > ay + 0.5) s.l -= 0.14;
  } });
  const ring = ([h, w, vor]: [number, number, number]): V3[] =>
    ([[-w, h, 1.4], [-w * 0.84, h, -vor], [0, h, -vor - 0.4], [w * 0.84, h, -vor], [w, h, 1.4], [0, h, 2]] as V3[]).map(([a, e, t]) => [a * g, y + e * g, z + t * g]);
  for (let i = 0; i + 1 < quer.length; i++) b.koerper(k, ring(quer[i + 1]), ring(quer[i]));
}

// ---------------------------------------------------------------- Hörner und Geweih

/** Eine Stange aus Knochen: ein Zug von Punkten, zur Spitze hin dünner; am Ende leuchtet sie */
function zug(b: Bank, k: number, hell: number, p: V3[], r: number): void {
  const n = 6 * (p.length - 1);
  const s = (t: number): V3 => {
    // (Catmull-Rom: weich durch alle Punkte)
    const u = Math.min(p.length - 1.0001, t * (p.length - 1)),
      i = Math.floor(u),
      f = u - i;
    const [a, e, g, h] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
    return [0, 1, 2].map((j) => 0.5 * (2 * e[j] + (g[j] - a[j]) * f + (2 * a[j] - 5 * e[j] + 4 * g[j] - h[j]) * f * f + (3 * e[j] - a[j] - 3 * g[j] + h[j]) * f ** 3)) as V3;
  };
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [i / n, (i + 1) / n];
    b.rohr(i >= n - 2 ? hell : k, s(t0), s(Math.min(1, t1 + 0.1 / n)), r * (1 - t0 * 0.86), r * (1 - t1 * 0.86), 10);
  }
}
const zack = (b: Bank, hell: number, matt: number, a: V3, e: V3, n: number, w: number, r: number, samen: number): void => {
  let p = a;
  for (let i = 1; i <= n; i++) {
    const t = i / n,
      j = i === n ? 0 : 1;
    const v = add(mix(a, e, t), [(noise(i, samen) - 0.5) * w * j, (noise(i, samen + 7) - 0.5) * w * j, (noise(i, samen + 3) - 0.5) * w * j]);
    b.rohr(hell, p, v, r, r, 6);
    b.rohr(matt, add(p, [0, 0, 0.3]), add(v, [0, 0, 0.3]), r * 2.2, r * 2.2, 6);
    p = v;
  }
};
/** Die Hörner des Stiers: kurz und dick, mit Messing beschlagen */
function hoerner(b: Bank, q: Ort, z0: number): void {
  const kn = b.teil(q, KNOCHEN, { group: 46 }),
    m = b.teil(q, MESSING, { group: 47 });
  for (const s of [-1, 1]) {
    const p = (x: number, y: number, z: number): V3 => [s * x, y, z0 + z];
    zug(b, kn, kn, [p(1.6, 5.8, 1), p(4.5, 5.6, 1.2), p(6.8, 6.5, 1.8), p(7.3, 8.9, 2.6)], 1.08);
    b.rohr(m, p(2.4, 5.77, 1), p(3.2, 5.7, 1.05), 1.2, 1.17, 12);
  }
}
/** Das Geweih: je Seite eine Stange mit vier Enden; zwischen ihnen springt es über, in der Mitte steht der Kugelblitz */
function geweih(b: Bank, q: Ort, c: Licht, z0: number, bild: number): V3[] {
  const kn = b.teil(q, KNOCHEN, { group: 40 }),
    hell = b.teil(q, EISEN, { group: 90, tex: () => c[3] }),
    matt = b.teil(q, EISEN, { group: 92, tex: () => c[2] }),
    m = b.teil(q, MESSING, { group: 42 });
  const enden: V3[][] = [];
  for (const s of [-1, 1]) {
    const p = (x: number, y: number, z: number): V3 => [s * x, y, z0 + z];
    zug(b, kn, hell, [p(0.9, 6.7, 1), p(3.5, 7, 1.3), p(6.6, 6.6, 1.8), p(8.9, 9.3, 3)], 0.92);
    const e: V3[] = [p(3.3, 9, 2.2), p(6, 9.9, 2.8)];
    zug(b, kn, hell, [p(2.4, 6.9, 1.2), p(2.7, 7.9, 1.6), e[0]], 0.62);
    zug(b, kn, hell, [p(4.9, 6.8, 1.5), p(5.3, 8.5, 2.1), e[1]], 0.66);
    b.rohr(m, p(1.35, 6.8, 1), p(2.05, 6.88, 1.1), 1.04, 1.01, 12);
    enden.push(e);
  }
  const M: V3 = [0, 8.5, z0 + 3],
    R = 0.85;
  const kugel = b.teil(q, EISEN, { group: 91, tex: (s) => c[Math.hypot(s.x - M[0], s.y - M[1]) < R * (0.62 + 0.2 * noise(Math.floor(s.x * 3), bild)) ? 3 : 2] });
  for (let i = -4; i < 4; i++) b.rohr(kugel, [M[0], M[1], M[2] + (i / 4) * R], [M[0], M[1], M[2] + ((i + 1) / 4) * R], Math.sqrt(Math.max(0.02, 1 - (i / 4) ** 2)) * R, Math.sqrt(Math.max(0.02, 1 - ((i + 1) / 4) ** 2)) * R, 14);
  enden.forEach((e, s) => e.forEach((p, i) => zack(b, hell, matt, p, add(M, mul(norm(sub(p, M)), R)), 4, 1.3, 0.11, bild * 11 + s * 5 + i)));
  return [M];
}
