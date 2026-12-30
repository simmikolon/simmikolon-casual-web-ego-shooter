// Die vierte Stufe des Relikts: Es erwacht.
//
// Bis zur dritten bekommt es mit jeder Stufe eine Mündung mehr und wird größer. Auf der vierten bleibt der Leib, wie er ist, und die Waffe so
// breit, wie sie war: Der Spieler soll sehen, was vor ihm steht. Neu ist nur, dass sie lebt. Das Glas der Kammer ist gesprungen, und davor
// sitzt der Schädel eines Tiers und sieht ihn an. In jedem Kern erwacht ein anderes (TIERE):
//   - Blitz: der Hirsch. Zwischen den Stangen seines Geweihs steht ein Kugelblitz, und den wirft er (game/weapons/orbs.ts)
//   - Blei: der Stier. Zwischen seinen Hörnern drehen sich vier Läufe
//   - Spreng: der Widder, mit gerollten Hörnern vor dem Maul des Mörsers. Seine Explosion rennt weiter (rams.ts)
//   - Plasma: die Kobra, den Schild gespreizt. Sie schickt eine Schlange aus Licht auf die Jagd (serpents.ts)
//   - Säge: der Wolf. Sein Blatt steht hinter ihm wie ein Heiligenschein, und er holt es zurück (blades.ts)
//   - Brand: der Drache. Was er anzündet, brennt am Boden weiter (pyres.ts)
// Ohne Kern schläft in ihr nichts: Da bleibt sie auf der dritten Stufe.
//
// (Ein erster Entwurf hatte Rippen wie Flügel und das Magazin als Strahlenkranz um die Waffe. Das war zu viel und verdeckte die Gegner.)
import { type Col, hex, ramp } from '../../gfx/pix';
import { add, mix, mul, noise, norm, type Spot, sub, type V3 } from '../puppe';
import { at, type Bank, type Ort, type Stoff } from './bank';
import { EISEN, MESSING } from './faust';
import { bilder, drehlauf, type Kern, type Kopf, kopf } from './relikt-koepfe';
import { KNOCHEN, type Licht, type P2, STAHL } from './relikt-teile';

// ---------------------------------------------------------------- Der Schädel

/** Ein Tierschädel, von oben nach unten: Höhe, halbe Breite, so weit steht er vor. Dann die Augen (x, y, Halbmesser) und die Nase (oben, unten, Abstand) */
interface Tier {
  quer: [y: number, w: number, vor: number][];
  auge: [number, number, number, number];
  nase: [number, number, number];
  /** was nur dieses Tier hat (x, y wie oben) */
  haut?: (x: number, y: number, s: Spot) => Col | void;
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
const WIDDER: Tier = {
  quer: [[6.7, 1.7, -1.4], [6.1, 2.7, -0.4], [4.8, 3.05, 0.3], [3.8, 2.95, 0.5], [2.5, 2.05, 1], [1, 1.55, 1.4], [0, 1.4, 1.3], [-0.7, 1, 0.6]],
  auge: [1.8, 3.6, 1.05, 0.95],
  nase: [1.1, 0, 0.5],
};
const KOBRA: Tier = {
  quer: [[5.7, 1.7, -1.2], [5.1, 3, -0.4], [4, 3.45, 0.1], [2.9, 3.1, 0.5], [1.7, 2.3, 0.9], [0.5, 1.8, 1.2], [-0.4, 1.35, 0.9]],
  auge: [1.95, 3.3, 1.05, 0.78],
  nase: [0.85, 0.3, 0.55],
};
const WOLF: Tier = {
  // (die Schnauze ragt weit vor: Der Spieler sieht auf ihren Rücken)
  quer: [[6.6, 1.2, -1.5], [6, 2.4, -0.6], [5, 3, 0], [4.1, 2.75, 0.4], [3.2, 1.75, 1.2], [2, 1.3, 2.4], [0.8, 1.15, 3.4], [-0.3, 1.2, 3.9], [-1, 0.9, 3.4]],
  auge: [1.6, 4.25, 1, 0.74],
  nase: [0.2, -0.45, 0.4],
  // (er knurrt: Falten auf dem Nasenrücken, die Lefzen hochgezogen über den Zähnen)
  haut: (x, y, s) => {
    const X = Math.abs(x);
    if (y > 0.9 && y < 3.4 && Math.abs(((y * 1.15 - X * 0.9 + 9) % 1) - 0.5) < 0.16 && X > 0.18) s.l -= 0.26;
    if (y < -0.45) return Math.abs(((x * 1.7 + 9.5) % 1) - 0.5) < 0.17 ? hex('#0f0a12') : void (s.l += 0.2);
  },
};
const DRACHE: Tier = {
  quer: [[6.7, 1.5, -1.5], [6.1, 2.6, -0.6], [5, 3.1, 0], [4, 3, 0.4], [2.9, 2, 1], [1.6, 1.6, 1.7], [0.4, 1.85, 2.1], [-0.5, 1.5, 1.8]],
  auge: [1.7, 4.05, 1.08, 0.76],
  nase: [1.35, 0.55, 0.82],
};
/** Welches Tier in welchem Kern erwacht */
export const TIERE: Partial<Record<Kern, Tier>> = { arc: HIRSCH, lead: STIER, blast: WIDDER, plasma: KOBRA, saw: WOLF, burn: DRACHE };

/** Der Schädel, vor der Kammer, die bis `z` reicht; `k` ist die Größe des Kopfs wie sonst (relikt.ts) */
export function tierSchaedel(b: Bank, q: Ort, kern: Kern, c: Licht, z: number, k: number, meister: boolean): void {
  const g = k * 0.57,
    // (wer Fänge zeigt, sitzt höher, sonst steht die Kammer davor)
    y = k * (kern === 'plasma' ? 3.5 : kern === 'saw' ? 4.2 : 2.45);
  schaedel(b, q, c, z + 0.6, y, g, TIERE[kern]!, meister);
  if (kern === 'plasma') faenge(b, q, z + 0.6, y, g, 1.3, 2.5, 0.6);
  if (kern === 'saw') {
    faenge(b, q, z + 0.4 - 2.4 * g, y - 0.6 * g, g, 1.05, 2.3, 0.6);
    faenge(b, q, z + 0.4 - 2.7 * g, y - 0.7 * g, g, 0.35, 0.9, 0.3);
  }
}
/** ... und was darüber hinausragt. Liefert die Mündungen wie setze (relikt-koepfe.ts) */
export function tierKopf(b: Bank, q: Ort, kern: Kern, d: Kopf): V3[] {
  // (gezeichnet ist beides für k = 1,1)
  const klein: Kopf = { ...d, k: d.k / 1.1, z0: d.z0 + 0.4 };
  if (kern === 'arc') return geweih(b, q, klein);
  if (kern === 'blast') return widder(b, q, klein);
  if (kern === 'plasma') return kobra(b, q, klein);
  if (kern === 'saw') return wolf(b, q, klein);
  if (kern === 'burn') return drache(b, q, klein);
  hoerner(b, q, klein);
  return drehlauf(b, q, { ...klein, z0: klein.z0 + 0.4, k: klein.k * 1.05 }, 4, 2);
}
/** Blitz: drei mit dem ganzen Kugelblitz, dann dieselben drei, solange er nachwächst. Blei: vier bis zum nächsten Lauf. Sonst wie der Kopf ohne Tier */
export const tierBilder = (kern: Kern): number => (kern === 'arc' ? 6 : bilder(kern, 3));

function schaedel(b: Bank, q: Ort, c: Licht, z: number, y: number, g: number, { quer, auge: [ax, ay, aw, ah], nase: [no, nu, nx], haut }: Tier, meister: boolean): void {
  const loch = hex('#0f0a12'),
    oben = quer[0][0];
  // Vollendet trägt er eine Stirnplatte aus Messing: oben breit wie eine Krone, zwischen den Augen läuft sie spitz aus. In ihrer Mitte brennt ein
  // Stein, und ein Riemen aus Messing hält ihm das Maul zu
  const beschlag = (x: number, Y: number, s: Spot): Col | void => {
    const X = Math.abs(x);
    const rand = 0.4 + (Y - ay + 0.4) * 0.5 - X;
    if (Y > no + 0.1 && rand > 0) {
      const st = Math.hypot(X / 0.42, (Y - ay - 1.25) / 0.62);
      if (st < 1) return c[st < 0.55 ? 3 : 2];
      if (st < 1.5) return loch;
      s.ramp = MESSING.ramp;
      s.l += rand < 0.24 ? 0.3 : -0.06;
      if (Y > oben - 0.5 && Math.abs(((x * 1.1 + 9.5) % 1) - 0.5) < 0.2) return MESSING.ramp[1];
      return;
    }
    if (rand > -0.2 && Y > ay - 1.4) return loch;
    const riemen = Math.abs(Y - no - 0.42);
    if (riemen < 0.3) {
      s.ramp = MESSING.ramp;
      s.l += 0.1;
      if (Math.abs(X - 0.8) < 0.14) return MESSING.ramp[4];
      return;
    }
    if (riemen < 0.46) return loch;
  };
  const k = b.teil(q, KNOCHEN, { group: 48, kalt: true, tex: (s) => {
    const X = Math.abs(s.x) / g,
      Y = (s.y - y) / g;
    // (die Augen stehen schräg: innen tiefer. Darüber der Wulst, darin brennt es)
    const u = (X - ax) / aw,
      v = (Y - ay - (X - ax) * 0.45) / ah;
    const r = Math.hypot(u, v);
    if (r < 1) return Math.hypot(u, v * 1.3 - 0.1) < 0.5 ? c[3] : loch;
    if (meister) {
      const m = beschlag(s.x / g, Y, s);
      if (m !== undefined || s.ramp === MESSING.ramp) return m;
    }
    if (r < 1.5 && v > 0.4) s.l += 0.18;
    if (Y < no && Y > nu && Math.abs(X - nx * (0.75 + (no - Y) * 0.2)) < 0.26 + (no - Y) * 0.12) return loch;
    // (die Naht über der Stirn, daneben ein Riss; die Schläfen sind eingefallen)
    if (X < 0.13 && Y > ay + 0.6) s.l -= 0.22;
    const zz = ay + 1.3 + (s.x / g - 0.2) * 1.1 + (Math.floor(s.x / g / 0.42) & 1 ? 0.25 : 0);
    if (s.x > 0.2 && X < ax + 0.5 && Math.abs(Y - zz) < 0.14) return hex('#5c4a40');
    if (X > ax + aw * 0.75 && Y > ay + 0.5) s.l -= 0.14;
    return haut?.(s.x / g, Y, s);
  } });
  const ring = ([h, w, vor]: [number, number, number]): V3[] =>
    ([[-w, h, 1.4], [-w * 0.84, h, -vor], [0, h, -vor - 0.4], [w * 0.84, h, -vor], [w, h, 1.4], [0, h, 2]] as V3[]).map(([a, e, t]) => [a * g, y + e * g, z + t * g]);
  for (let i = 0; i + 1 < quer.length; i++) b.koerper(k, ring(quer[i + 1]), ring(quer[i]));
}

// ---------------------------------------------------------------- Hörner und Geweih

/** Eine Stange aus Knochen: ein Zug von Punkten, zur Spitze hin dünner; ihre letzten `lang` Glieder sind aus etwas anderem (Licht, Stahl) */
function zug(b: Bank, k: number, ende: number, p: V3[], r: number, lang = 2): void {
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
    b.rohr(i >= n - lang ? ende : k, s(t0), s(Math.min(1, t1 + 0.1 / n)), r * (1 - t0 * 0.86), r * (1 - t1 * 0.86), 10);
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
/** Die Hörner des Stiers: kurz und dick, mit Messing beschlagen. Vollendet sind ihre Spitzen Klingen aus Stahl */
function hoerner(b: Bank, q: Ort, { z0, k: g, meister }: Kopf): void {
  const kn = b.teil(q, KNOCHEN, { group: 46 }),
    m = b.teil(q, MESSING, { group: 47 }),
    st = b.teil(q, STAHL, { group: 48, kalt: true });
  for (const s of [-1, 1]) {
    const p = (x: number, y: number, z: number): V3 => [s * x * g, y * g, z0 + z * g];
    zug(b, kn, meister ? st : kn, [p(1.6, 5.8, 1), p(4.5, 5.6, 1.2), p(6.8, 6.5, 1.8), meister ? p(7.7, 9.6, 2.8) : p(7.3, 8.9, 2.6)], 1.08 * g, meister ? 9 : 2);
    b.rohr(m, p(2.4, 5.77, 1), p(3.2, 5.7, 1.05), 1.2 * g, 1.17 * g, 12);
    if (meister) b.rohr(m, p(5, 5.68, 1.3), p(5.6, 5.86, 1.44), 0.98 * g, 0.94 * g, 12);
  }
}
/**
 * Das Geweih: je Seite eine Stange mit drei Enden; zwischen ihnen springt es über, in der Mitte steht der Kugelblitz. Vollendet hat es je
 * Seite ein Ende mehr, und die Funken laufen auch außen herum.
 */
function geweih(b: Bank, q: Ort, { c, z0, k: g, meister, bild }: Kopf): V3[] {
  const kn = b.teil(q, KNOCHEN, { group: 40 }),
    hell = b.teil(q, EISEN, { group: 90, tex: () => c[3] }),
    matt = b.teil(q, EISEN, { group: 92, tex: () => c[2] }),
    m = b.teil(q, MESSING, { group: 42 });
  const M: V3 = [0, 8.5 * g, z0 + 3 * g],
    R = (bild > 2 ? 0.45 : 0.85) * g;
  // (er leuchtet das Geweih an)
  b.schein = { at: at(q, [0, 8 * g, z0 + 2 * g]), r: 5 * g, farbe: c[2] };
  const enden: V3[][] = [];
  for (const s of [-1, 1]) {
    const p = (x: number, y: number, z: number): V3 => [s * x * g, y * g, z0 + z * g];
    const spitze = p(8.9, 9.3, 3);
    zug(b, kn, hell, [p(0.9, 6.7, 1), p(3.5, 7, 1.3), p(6.6, 6.6, 1.8), spitze], 0.92 * g);
    const e: V3[] = [p(3.3, 9, 2.2), p(6, 9.9, 2.8)];
    zug(b, kn, hell, [p(2.4, 6.9, 1.2), p(2.7, 7.9, 1.6), e[0]], 0.62 * g);
    zug(b, kn, hell, [p(4.9, 6.8, 1.5), p(5.3, 8.5, 2.1), e[1]], 0.66 * g);
    if (meister) {
      zug(b, kn, hell, [p(6.6, 6.7, 1.8), p(8.6, 6.1, 2), p(10.4, 6.9, 2.4)], 0.6 * g);
      e.push(spitze);
    }
    b.rohr(m, p(1.35, 6.8, 1), p(2.05, 6.88, 1.1), 1.04 * g, 1.01 * g, 12);
    enden.push(e);
  }
  const kugel = b.teil(q, EISEN, { group: 91, tex: (s) => c[Math.hypot(s.x - M[0], s.y - M[1]) < R * (0.62 + 0.2 * noise(Math.floor(s.x * 3), bild)) ? 3 : 2] });
  for (let i = -4; i < 4; i++) b.rohr(kugel, [M[0], M[1], M[2] + (i / 4) * R], [M[0], M[1], M[2] + ((i + 1) / 4) * R], Math.sqrt(Math.max(0.02, 1 - (i / 4) ** 2)) * R, Math.sqrt(Math.max(0.02, 1 - ((i + 1) / 4) ** 2)) * R, 14);
  enden.forEach((e, s) => e.forEach((p, i) => zack(b, hell, matt, p, i > 1 ? e[1] : add(M, mul(norm(sub(p, M)), R)), 4, 1.3 * g, 0.11, bild * 11 + s * 5 + i)));
  return [M];
}

/** Zwei Fangzähne, die über das Maul hinausstehen: `x` neben der Mitte, so lang, so dick */
function faenge(b: Bank, q: Ort, z: number, y: number, g: number, x: number, lang: number, dick: number): void {
  const kn = b.teil(q, KNOCHEN, { group: 49, kalt: true });
  for (const s of [-1, 1]) {
    const p = (u: number, v: number, w: number): V3 => [s * u * g, y + v * g, z + w * g];
    zug(b, kn, kn, [p(x, 0.3, -1.3), p(x * 1.15, -lang * 0.5, -1.6), p(x * 0.95, -lang, -1)], dick * g);
  }
}

// ---------------------------------------------------------------- Widder, Kobra, Wolf, Drache

/** Der Widder: Hinter der Stirn sitzt das Maul des Mörsers, an den Seiten rollen sich die Hörner ein. Vollendet tragen sie Reife, und die Spitzen glühen */
function widder(b: Bank, q: Ort, d: Kopf): V3[] {
  const { c, z0, k: g, meister } = d;
  const m = kopf(b, q, 'blast', { ...d, z0: z0 + 1.4 * g, k: g * 0.82 }, 0, 3.3 * g);
  const kn = b.teil(q, KNOCHEN, { group: 46 }),
    ms = b.teil(q, MESSING, { group: 47 }),
    hell = b.teil(q, EISEN, { group: 90, tex: () => c[2] });
  const n = 30;
  for (const s of [-1, 1]) {
    // (eine Schnecke: aus der Stirn nach oben außen, hinunter und wieder herein; jeder zweite Ring steht vor, das sind die Rillen)
    const p = (t: number): V3 => {
      const w = (128 - 455 * t) * (Math.PI / 180),
        r = 3.15 * (1 - 0.66 * t);
      return [s * (4.05 + r * Math.cos(w)) * g, (4.5 + r * 1.05 * Math.sin(w)) * g, z0 + (0.6 + 1.1 * t - 1.6 * Math.max(0, t - 0.5)) * g];
    };
    const dick = (t: number, i: number): number => 1.32 * g * (1 - 0.72 * t) * (i & 1 ? 1.1 : 0.94);
    for (let i = 0; i < n; i++) {
      const reif = meister && (i === 5 || i === 12 || i === 18);
      b.rohr(reif ? ms : i >= n - (meister ? 5 : 2) ? hell : kn, p(i / n), p((i + 1.15) / n), dick(i / n, i) * (reif ? 1.16 : 1), dick((i + 1) / n, i) * (reif ? 1.16 : 1), 12);
    }
  }
  return [m];
}

/** Die Kobra: hinter dem Kopf der gespreizte Schild, Rippen mit einer Haut aus Licht dazwischen; darüber ragt der Lauf. Vollendet sind es zwei Läufe,
 * und die Rippen haben Spitzen */
function kobra(b: Bank, q: Ort, d: Kopf): V3[] {
  const { c, z0, k: g, meister, bild } = d;
  const m = kopf(b, q, 'plasma', { ...d, z0: z0 + 1.6 * g, k: g * 0.92 }, 0, 5.4 * g);
  const kn = b.teil(q, KNOCHEN, { group: 46 }),
    hell = b.teil(q, EISEN, { group: 90, tex: () => c[2] });
  // (dunkel, nur sein Rand leuchtet, und es fließt darin)
  const weit = [2.7, 4.3, 5.5, 6.1, 5.9, 4.9, 3.1],
    n = weit.length;
  const haut = b.teil(q, EISEN, { group: 45, tex: (s) => {
    const y = Math.max(0, Math.min(n - 1.001, (s.y / g + 0.2 + Math.abs(s.x / g) * 0.14) / 1.36)),
      i = Math.floor(y),
      w = weit[i] + (weit[i + 1] - weit[i]) * (y - i),
      r = Math.abs(s.x) / g / w;
    return c[r > 0.86 ? 2 : r > 0.76 || noise(Math.floor(r * 9 - bild * 1.5), 5) > 0.66 ? 1 : 0];
  } });
  for (const s of [-1, 1]) {
    // (jede Rippe geht vom Rückgrat zur Seite und hängt am Ende etwas herab)
    const p = (i: number, f: number): V3 => [s * f * weit[i] * g, (-0.2 + 1.36 * i - 0.14 * f * weit[i] + 0.5 * Math.sin(f * 3)) * g, z0 + (1.7 - 1.3 * f * f) * g];
    for (let i = 0; i < n; i++) {
      zug(b, kn, meister ? hell : kn, [p(i, 0.1), p(i, 0.55), p(i, meister ? 1.22 : 1.03)], 0.5 * g, meister ? 3 : 1);
      if (i + 1 === n) break;
      for (const [u, v] of [[0.05, 0.5], [0.5, 0.97]]) {
        const um = [p(i, u), p(i, v), p(i + 1, v), p(i + 1, u)];
        b.koerper(haut, um, um.map(([x, y, z]): V3 => [x, y, z + 0.25]));
      }
    }
  }
  return meister ? [[-1.5 * g, m[1], m[2]], [1.5 * g, m[1], m[2]]] : [m];
}

const FELL: Stoff = { ramp: ramp('#0c0a0d', '#1c181b', '#332c2d', '#50453f', '#75675a', '#a08f7c'), blank: 0.3, tief: 0.06 };
/** Der Wolf: zerfetzte Ohren, ein struppiger Backenbart, und hinter ihm steht das Blatt wie ein Heiligenschein. Bild 3: es ist unterwegs. Vollendet hat es längere Zähne */
function wolf(b: Bank, q: Ort, { z0, k: g, meister, bild }: Kopf): V3[] {
  const e = b.teil(q, EISEN, { group: 40 }),
    m = b.teil(q, MESSING, { group: 42 }),
    ohr = b.teil(q, FELL, { group: 34, kalt: true }),
    innen = b.teil(q, FELL, { group: 35, kalt: true, tex: () => hex('#24141a') });
  const Y = 4.7 * g,
    Z = z0 + 3.4 * g,
    R = 4.35 * g;
  if (bild < 3) {
    const n = 14,
      dreh = bild / 3 / n;
    const blatt = b.teil(q, STAHL, { group: 36, kalt: true, tex: (s) => {
      if (s.nz > -0.7) return;
      const x = s.x,
        y = s.y - Y,
        r = Math.hypot(x, y) / R;
      const w = ((Math.atan2(x, y) / 6.2832 - dreh + 2 + r * 0.05) % (1 / 7)) * 7;
      if (r > 0.62 && r < 0.86 && w < 0.17) return hex('#12141c');
      // (geschliffen: ein helles Band läuft schräg darüber)
      const glanz = Math.abs(((Math.atan2(y, x) / Math.PI + 2.3) % 1) - 0.5);
      s.l = r > 0.95 ? 0.85 : r > 0.88 ? 0.42 : glanz < 0.09 ? 0.86 : 0.56;
    } });
    b.rohr(blatt, [0, Y, Z], [0, Y, Z + 0.35], R, R, 30);
    const lang = meister ? 1.32 : 1.2;
    for (let i = 0; i < n; i++) {
      const w = (i / n + dreh) * 6.2832;
      const p = (u: number, r: number, z: number): V3 => [Math.sin(w + u) * r, Y + Math.cos(w + u) * r, z];
      b.koerper(blatt, [p(0, R * 0.96, Z), p(0.36, R * 0.96, Z), p(0.36, R * lang, Z + 0.1)], [p(0, R * 0.96, Z + 0.3), p(0.36, R * 0.96, Z + 0.3), p(0.36, R * lang, Z + 0.2)]);
    }
  }
  // die Nabe und ihre Arme
  b.rohr(e, [0, 0.4, z0], [0, Y, Z + 1.2], 1.5 * g, 1.3 * g, 10);
  b.rohr(m, [0, Y, Z - 0.7], [0, Y, Z + 0.9], 1.7 * g, 1.7 * g, 14);
  for (const s of [-1, 1]) {
    const p = (x: number, y: number, z: number): V3 => [s * x * g, y * g, z0 + z * g];
    // Ohren: Fetzen von Fell, vom Kampf eingerissen; dem einen fehlt die halbe Spitze
    const ganz = s < 0;
    const fetzen = (a: P2, e: P2, spitze: P2, hinten: number): void => b.koerper(ohr, [p(...a, 1), p(...e, 1.2), p(...e, 1.9), p(...a, 1.7)], [0, 0, 0, 0].map(() => p(...spitze, hinten)));
    fetzen([0.8, 7.2], [2.2, 7], ganz ? [2.6, 9.4] : [1.6, 8.7], 1.7);
    fetzen([1.6, 7.2], [3.5, 6.2], ganz ? [3.8, 10.4] : [3, 8.9], 1.9);
    fetzen([2.7, 6.6], [3.9, 5.6], ganz ? [4.9, 8.9] : [4.9, 9.3], 1.9);
    b.koerper(innen, [p(1.7, 7.2, 0.8), p(3, 6.6, 0.9), p(3, 6.6, 1.2), p(1.7, 7.2, 1.1)], [0, 0, 0, 0].map(() => (ganz ? p(3.4, 9.6, 1.4) : p(2.7, 8.2, 1.3))));
    // Backenbart: Zotteln, die von den Wangen herabstehen, dahinter dichtes Fell
    b.koerper(ohr, [p(0.4, 6.6, 1.9), p(2.9, 6.2, 1.9), p(3.2, 4.7, 1.9), p(2.7, 3, 1.9), p(1.4, 1.6, 1.9), p(0.4, 1.6, 1.9)], [0, 0, 0, 0, 0, 0].map(() => p(1.6, 4.4, 1.5)));
    for (const [x, y, u, v, r] of [[2.8, 5.7, 4.6, 5.3, 0.7], [2.7, 4.8, 4.9, 3.7, 0.84], [2.4, 3.9, 4.5, 2.1, 0.84], [1.9, 3, 3.5, 0.7, 0.72]]) zug(b, ohr, ohr, [p(x, y, 1.1), p((x + u) / 2 + 0.1, (y + v) / 2 + 0.25, 0.9), p(u, v, 1.5)], r * g);
  }
  return [[0, Y, Z + 1], [-2.6 * g, Y, Z + 1], [2.6 * g, Y, Z + 1]];
}

/** Der Drache: zwei lange Hörner nach hinten, Dornen an Schläfen und Kiefer, darüber lodert der Feuerkorb. Vollendet ein Paar Hörner mehr */
function drache(b: Bank, q: Ort, d: Kopf): V3[] {
  const { c, z0, k: g, meister } = d;
  const m = kopf(b, q, 'burn', { ...d, z0: z0 + 1.2 * g, k: g * 0.78 }, 0, 3.6 * g);
  const k = kn(b, q),
    hell = b.teil(q, EISEN, { group: 90, tex: () => c[2] });
  for (const s of [-1, 1]) {
    const p = (x: number, y: number, z: number): V3 => [s * x * g, y * g, z0 + z * g];
    zug(b, k, meister ? hell : k, [p(1.5, 6.2, 0.9), p(3.3, 7.6, 1.6), p(4.9, 8.4, 3.2), p(5.7, 10, 5)], 0.95 * g, 3);
    if (meister) zug(b, k, hell, [p(2.3, 5.6, 1), p(4.7, 6.2, 1.5), p(6.6, 6.7, 2.6), p(7.7, 8, 3.8)], 0.72 * g, 3);
    zug(b, k, k, [p(2.4, 4.4, 1), p(4.2, 4.5, 1.3), p(5.7, 5.2, 2)], 0.62 * g);
    zug(b, k, k, [p(2, 2.9, 1), p(3.5, 2.6, 1.2), p(4.7, 2.9, 1.8)], 0.52 * g);
  }
  return [m];
}
const kn = (b: Bank, q: Ort): number => b.teil(q, KNOCHEN, { group: 46 });
