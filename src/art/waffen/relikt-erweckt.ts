// ENTWURF, noch nicht im Spiel: die vierte Stufe des Relikts. Es erwacht.
//
// Bis zur dritten Stufe bekommt es mit jeder eine Mündung mehr. Danach wird es nicht größer, sondern lebendig: Das Glas der Kammer springt,
// die Rippen breiten sich aus wie Flügel, und das Magazin löst sich von der Waffe und schwebt als Strahlenkranz um sie. Was darin noch
// steckt, liest man also weiter an ihm ab: Mit jedem Schuss erlischt ein Strahl, oder der Kranz dreht sich weiter.
//
// Und in jedem Kern erwacht ein anderes Tier. Sein Schädel sitzt vor der Kammer und sieht den Spieler an:
//   - Blitz: der Hirsch. Zwischen den Stangen seines Geweihs steht ein Kugelblitz
//   - Blei: der Stier. Sechs Läufe zwischen seinen Hörnern, und die Strahlen sind Patronen
//
// Dieselben Lagen wie sonst (relikt.ts), damit das Spiel sie bewegen kann, ohne neu zu zeichnen.
import { type Col, EMI, hex, ramp } from '../../gfx/pix';
import { add, mix, mul, noise, norm, sub, type V3 } from '../puppe';
import { at, Bank, type Bild, mitKorn, type Ort, type Stoff } from './bank';
import { EISEN, MESSING } from './faust';
import { type Gestalt, inBild, type Lagen, type Leib, leib, loese, mittig } from './relikt';
import { achteck, amGriff, anStange, BLATT, DUNKEL, GLAS, kant, KNOCHEN, LICHT, type Licht, type P2, SCHWARZ } from './relikt-teile';

/** Heller als das übrige Eisen: So sieht man jeden Lauf für sich */
const STAHLGRAU: Stoff = { ramp: ramp('#0e1019', '#262b3b', '#454e66', '#6f7c99', '#a4b2cc', '#dce6f2'), blank: 0.5, tief: 0.1 };

const LEIB: Leib = { w: 3, l: 14.4, r: 1.7, h: 1.6, riss: true, rippen: [], rr: [1, 1], zu: 0, dick: 1, schub: 0, platte: [3.4, -2.7, 3], fialen: 3, mz: 5.4, am: 6, kopf: 1.1 };
const PLATZ: [V3, number] = [[0, -16.5, 41], 5.3];

/** So viele Patronen kreisen, so viele Ampullen schweben */
const KRANZ = { lead: 22, arc: 12 };

export const zeichneErweckt = (g: Gestalt): Lagen => mitKorn(1, () => zerlegt(g));

function zerlegt(g: Gestalt): Lagen {
  const c = LICHT[g.kern],
    d = LEIB,
    q = mittig(...PLATZ);
  const bank = (): Bank => {
    const b = new Bank(1);
    b.schein = { at: at(q, [0, d.h + 2.6, d.l * 0.55]), r: 7, farbe: c[2] };
    return b;
  };
  const vorn = (leer: boolean): Bild => {
    const b = bank();
    leib(b, q, c, d, 1, false);
    fluegel(b, q, d);
    amGriff(b, q, 1);
    anStange(b, q, 14.8, d.w + 2, leer);
    if (g.kern === 'arc') tier(b, q, c, d.l + 1.2, 3, 0.95, HIRSCH);
    else tier(b, q, c, d.l + 1.2, 2.6, 0.95, STIER);
    return b.zeichne();
  };
  const ganz = vorn(false),
    frei = vorn(true);
  loese(frei, BLATT, 8, c, () => DUNKEL[BLATT]);
  loese(frei, GLAS, 1, c, (ton) => c[ton]);
  const heller: Licht = [c[1], c[2], c[3], (0xffffff | EMI) as Col];

  const blei = g.kern === 'lead';
  let vor: V3[] = [];
  const kopf = Array.from({ length: blei ? 4 : 3 }, (_, bild) => {
    const b = bank();
    // (der Kugelblitz leuchtet das Geweih an)
    if (!blei) b.schein = { at: at(q, [0, 11.9, d.l + 3]), r: 9, farbe: c[2] };
    vor = blei ? orgelwerk(b, q, c, d.l, bild) : geweih(b, q, c, d.l, bild);
    return b.zeichne();
  });
  const n = blei ? KRANZ.lead : KRANZ.arc;
  const strahl = (i: number): number => winkel((i + 0.5) / n, blei ? 0.78 : 0.98);
  const stuecke = Array.from({ length: n }, (_, i) => {
    const b = new Bank(1);
    b.schein = { at: at(q, [0, 6, 16]), r: 10, farbe: c[2] };
    if (blei) patrone(b, q, c, strahl(i));
    else ampulle(b, q, c, strahl(i));
    return b.zeichne();
  });
  return {
    blatt: loese(ganz, BLATT, 8, c, () => DUNKEL[BLATT]),
    glut: loese(ganz, GLAS, 1, heller, (ton) => c[ton])[0],
    leib: ganz,
    frei,
    ampulle: stuecke,
    magazin: heiligenschein(bank(), q, c, blei),
    kopf,
    muendungen: vor.map((p) => inBild(q, p)),
    kammer: inBild(q, [0, d.h, d.l * 0.5]),
  };
}

/** Die Rippen, aufgeschlagen wie zwei Flügel: hinten weit und flach, nach vorn immer steiler */
function fluegel(b: Bank, q: Ort, d: Leib): void {
  const kn = b.teil(q, KNOCHEN, { group: 32 }),
    m = b.teil(q, MESSING, { group: 33 });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const t = i / 4,
      z = 1.9 + i * 2.7;
    const p = (x: number, y: number, dz: number): V3 => [s * x, y, z + dz];
    const L = 1 - 0.12 * t;
    zug(b, kn, kn, [p(d.w * 0.86, 0.4, 0), p(d.w + 1.6, -0.7 + t, 0.3), p(d.w + (4.6 - 1.2 * t) * L, 0.4 + 2.2 * t, 1), p(d.w + (6.6 - 2.6 * t) * L, 3 + 4 * t, 2)], 1.2 - 0.16 * t);
    b.rohr(m, p(d.w * 0.8, 0.5, 0), p(d.w * 0.8 + 0.7, 0.3, 0), 1.2, 1.2, 10);
  }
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
    if (r < 1) return Math.hypot(u, v * 1.3 - 0.1) < 0.42 ? c[3] : loch;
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
  // aus den Augen lodert es nach außen
  const hell = b.teil(q, EISEN, { group: 91, tex: () => c[2] });
  for (const s of [-1, 1]) {
    const p = (x: number, h: number, vor: number): V3 => [s * x * g, y + h * g, z - vor * g];
    zug(b, hell, hell, [p(ax + aw * 0.9, ay + 0.55, 0.3), p(ax + aw * 0.9 + 0.5, ay + 0.95, 0.4), p(ax + aw * 0.9 + 0.8, ay + 1.7, 0.4), p(ax + aw * 0.9 + 0.75, ay + 2.6, 0.3)], 0.34);
  }
}

// ---------------------------------------------------------------- Der Heiligenschein

/** Der Kranz ist oben offen: Dort stehen Läufe und Fadenkreuz. Höhe seiner Mitte, so weit vorn steht er */
const KY = -3,
  KZ = 16;
/** Richtung eines Strahls (Bogenmaß, 0 = oben): t = 0 unten rechts … 1 unten links, über den offenen Scheitel hinweg */
const winkel = (t: number, offen: number): number => {
  const w = offen + Math.abs(0.5 - t) * 2 * (2.3 - offen);
  return t < 0.5 ? w : -w;
};
const radial = (w: number) => (r: number, vor = 0): V3 => [Math.sin(w) * r, KY + Math.cos(w) * r, KZ + vor];
/** Der Reif aus Licht, an dem alles hängt */
function heiligenschein(b: Bank, q: Ort, c: Licht, blei: boolean): Bild {
  const k = b.teil(q, EISEN, { group: 50, tex: (s) => c[s.f > 0.5 ? 3 : 2] });
  const N = 24,
    von = blei ? 0.7 : 0.86;
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) {
    const p = (t: number): V3 => radial(s * (von + t * 1.6))(blei ? 11 : 11.2);
    b.rohr(k, p(i / N), p((i + 1) / N), 0.26, 0.26, 6);
  }
  return b.zeichne();
}

// ---------------------------------------------------------------- Blei

/** Eine Patrone als Strahl: der Boden innen am Reif, das Geschoss nach außen; seine Spitze leuchtet */
function patrone(b: Bank, q: Ort, c: Licht, w: number): void {
  const p = radial(w);
  const m = b.teil(q, MESSING, { group: 54 }),
    glied = b.teil(q, EISEN, { group: 55 }),
    spitze = b.teil(q, EISEN, { group: 56, tex: (s) => c[s.f > 0.6 ? 3 : 2] });
  b.rohr(m, p(11.5), p(11.9), 0.8, 0.8, 10);
  b.rohr(m, p(11.9), p(14.8), 0.74, 0.7, 10);
  b.rohr(glied, p(12.7), p(13.6), 0.92, 0.92, 10);
  b.rohr(m, p(14.8), p(15.2), 0.7, 0.5, 10);
  b.rohr(spitze, p(15.2), p(17.2), 0.5, 0.08, 10);
}

/** Sechs Läufe um eine glühende Welle, vorn von einem Reif gehalten. Vier Bilder bis zum nächsten Lauf. */
function orgelwerk(b: Bank, q: Ort, c: Licht, z0: number, bild: number): V3[] {
  const k = b.teil(q, EISEN, { group: 40, kalt: true }),
    m = b.teil(q, MESSING, { group: 42, kalt: true }),
    welle = b.teil(q, EISEN, { group: 41, tex: () => c[bild & 1 ? 3 : 2] });
  const R = 3.7,
    r = 1.5,
    Y = 3.6,
    L = 15;
  const orte = Array.from({ length: 6 }, (_, i): P2 => {
    const w = (i / 6 + bild / 24) * 6.2832;
    return [Math.sin(w) * R, Y + Math.cos(w) * R];
  });
  // das Gehäuse, davor ein Kranz aus Messing mit Zacken
  kant(b, k, z0 - 0.4, z0 + 1.6, 4.4, 4.9, 0, Y);
  b.strang(m, [{ z: z0 + 1.6, q: achteck(5.1, Y) }, { z: z0 + 2.3, q: achteck(5.1, Y) }]);
  b.rohr(welle, [0, Y, z0 + 2], [0, Y, z0 + L], 2.3, 2.1, 12);
  orte.forEach(([x, y], i) => {
    const e = b.teil(q, STAHLGRAU, { group: 1000 * (i + 1) + 43, kalt: true }),
      mu = b.teil(q, MESSING, { group: 1000 * (i + 1) + 44, kalt: true }),
      dunkel = b.teil(q, SCHWARZ, { group: 1000 * (i + 1) + 45 });
    b.rohr(e, [x, y, z0 + 2], [x, y, z0 + L], r, r * 0.94, 14);
    for (const z of [4.2, 5.6, 7]) b.rohr(dunkel, [x, y, z0 + z], [x, y, z0 + z + 0.5], r * 1.02, r * 1.02, 14);
    b.rohr(mu, [x, y, z0 + L - 0.6], [x, y, z0 + L + 1.2], r * 1.12, r * 1.36, 14);
  });
  b.strang(m, [{ z: z0 + 11, q: achteck(R + 0.7, Y) }, { z: z0 + 12, q: achteck(R + 0.7, Y) }]);
  // die Hörner des Stiers, weit ausladend, mit Eisen beschlagen
  const kn = b.teil(q, KNOCHEN, { group: 46 });
  for (const s of [-1, 1]) {
    const p = (x: number, y: number, z: number): V3 => [s * x, y, z0 + z];
    zug(b, kn, kn, [p(2.4, 7.2, 1.4), p(6.4, 7, 1.6), p(10, 8.4, 2.4), p(10.8, 12.8, 4)], 1.55);
    b.rohr(m, p(3.4, 7.1, 1.4), p(4.5, 7.05, 1.45), 1.7, 1.66, 12);
  }
  return orte.map(([x, y]): V3 => [x, y, z0 + L + 1.2]);
}

// ---------------------------------------------------------------- Blitz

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
/** Das Geweih: je Seite eine Stange mit fünf Enden; zwischen ihnen springt es über, in der Mitte steht der Kugelblitz */
function geweih(b: Bank, q: Ort, c: Licht, z0: number, bild: number): V3[] {
  const kn = b.teil(q, KNOCHEN, { group: 40 }),
    hell = b.teil(q, EISEN, { group: 90, tex: () => c[3] }),
    matt = b.teil(q, EISEN, { group: 92, tex: () => c[2] }),
    m = b.teil(q, MESSING, { group: 42 });
  const enden: V3[][] = [];
  for (const s of [-1, 1]) {
    const p = (x: number, y: number, z: number): V3 => [s * x, y, z0 + z];
    zug(b, kn, hell, [p(1.3, 9.1, 1.6), p(4.6, 9.4, 2), p(9.2, 8.2, 2.6), p(13.8, 9.2, 3.6), p(16.6, 13, 5)], 1.25);
    const e: V3[] = [p(5, 12.2, 3.4), p(8.9, 13.2, 4.4), p(12.8, 14.4, 5.4)];
    zug(b, kn, hell, [p(3.6, 9.4, 1.9), p(3.9, 10.8, 2.5), e[0]], 0.8);
    zug(b, kn, hell, [p(7.2, 8.8, 2.3), p(7.5, 11, 3.2), e[1]], 0.85);
    zug(b, kn, hell, [p(11, 8.4, 2.9), p(11.3, 11.4, 4), e[2]], 0.8);
    zug(b, kn, hell, [p(11.6, 8.5, 3), p(15.6, 7.2, 3), p(18.6, 8.2, 3.6)], 0.72);
    b.rohr(m, p(2.1, 9.25, 1.7), p(3, 9.4, 1.8), 1.45, 1.4, 12);
    enden.push(e);
  }
  const M: V3 = [0, 11.9, z0 + 5];
  const kugel = b.teil(q, EISEN, { group: 91, tex: (s) => c[Math.hypot(s.x - M[0], s.y - M[1]) < R * (0.62 + 0.2 * noise(Math.floor(s.x * 3), bild)) ? 3 : 2] });
  const R = 1.35;
  for (let i = -4; i < 4; i++) b.rohr(kugel, [M[0], M[1], M[2] + (i / 4) * R], [M[0], M[1], M[2] + ((i + 1) / 4) * R], Math.sqrt(Math.max(0.02, 1 - (i / 4) ** 2)) * R, Math.sqrt(Math.max(0.02, 1 - ((i + 1) / 4) ** 2)) * R, 14);
  enden.forEach((e, s) => e.forEach((p, i) => zack(b, hell, matt, p, add(M, mul(norm(sub(p, M)), R)), 5, 1.9, 0.13, bild * 11 + s * 5 + i)));
  return [M, enden[0][1], enden[1][1]];
}
/** Eine Ampulle als Strahl um die Monstranz: die Spitze nach außen und nach vorn */
function ampulle(b: Bank, q: Ort, c: Licht, w: number): void {
  const p = (r: number): V3 => radial(w)(r, (r - 11) * 0.5);
  const m = b.teil(q, MESSING, { group: 54 }),
    g = b.teil(q, EISEN, { group: 55, tex: (s) => c[s.f > 0.9 || (s.nx < -0.5 && s.nx > -0.8) ? 3 : s.f > 0.5 ? 2 : 1] });
  b.rohr(m, p(11.4), p(12.2), 0.7, 0.95, 10);
  b.rohr(g, p(12.2), p(15), 0.85, 0.8, 10);
  b.rohr(m, p(15), p(15.6), 0.95, 0.8, 10);
  b.rohr(m, p(15.6), p(17.4), 0.6, 0.06, 10);
}
