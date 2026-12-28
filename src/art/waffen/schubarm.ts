// Der Arm, mit dem der Spieler rammt (hud/schubarm.ts): der linke, quer vor dem Leib wie beim Blick auf die Uhr, der Unterarm voran. Man
// sieht ihn ganz, von der Ecke des Bildes bis zu den Knöcheln der Faust. Darum eine Schiene aus dem Stoff der Waffe: Geschiebe aus Eisen
// mit Messingkanten, darauf eine Rosette, in der das Licht steht, und an der Außenseite Dornen aus Knochen, die nach vorn weisen.
//
// Was er kann, sieht man ihm an: Der Rammbock gibt ihm Hörner und längere Dornen, mit jeder Stufe mehr; der Glutsprung lässt ihn brennen.
//
// Raum der Kamera (cm): x rechts, y oben, z nach vorn. Raum der Schiene: z vom Handgelenk zum Ellbogen, y nach außen (dorthin, wo der
// Handrücken hinsieht), x nach vorn oben.
import { emi, hex, Pix, type Col } from '../../gfx/pix';
import { add, blend, cross, dot, mix, mul, noise, norm, sub, type Tex, type V3 } from '../puppe';
import { at, Bank, bild as ort, type Bild, mitKorn, type Ort } from './bank';
import { EISEN, faust, type Griff, MESSING, TUCH } from './faust';
import { Fleisch } from './fleisch';
import { KNOCHEN, LICHT, rippe, type Licht, type P2 } from './relikt-teile';

/** Wie er gerade aussieht: Stufe des Rammbocks (0..2), und ob er brennt */
export interface Arm {
  ram: number;
  glut: boolean;
}
export const armName = (a: Arm): string => `schubarm${a.ram}${a.glut ? 'g' : ''}`;
/** Brennt er, züngelt es in so vielen Bildern */
export const armBilder = (a: Arm): number => (a.glut ? 4 : 1);

/** Handgelenk und Ellbogen; der Handrücken sieht nach oben und zum Spieler */
const H: V3 = [-3.5, -8.6, 40],
  E: V3 = [-28, -17.5, 32],
  RUECKEN: V3 = [0.05, 0.78, -0.62];

/** Die Faust: fest geballt, der Daumen liegt über den Fingern */
const FAUST: Griff = {
  k: [0, 0, 0],
  hin: [0, 1, 0],
  ruecken: [0, 0, 1],
  finger: [[74, 96, 58, 2], [78, 98, 58, 0], [80, 98, 58, -2], [82, 96, 58, -4]],
  daumen: [[0.5, 0.86, -0.1], [0, 0.97, -0.2], [-0.3, 0.88, -0.38]],
  nagel: [0.85, 0.2, 0.3],
};

/** Querschnitt der Schiene: unten flach, oben ein Grat wie an einem Harnisch */
const harnisch = (r: number): P2[] => ([[-0.5, -0.95], [-0.98, -0.45], [-1, 0.25], [-0.62, 0.8], [0, 1.08], [0.62, 0.8], [1, 0.25], [0.98, -0.45], [0.5, -0.95]] as P2[]).map(([x, y]) => [x * r, y * r]);

/** Das Licht hinter Glas: innen hell, zu den Rändern dunkel, dazu Schlieren und eine Glanzkante. Gedämpft: Was leuchtet, überstrahlt, und auf
 * so viel Fläche sähe man die Rippen davor nicht mehr. */
const glas = (c: Licht, n: number): Tex => (s) => {
  const k = s.f + (noise(Math.floor(s.z * 1.2) + n * 5, Math.floor(s.nx * 3 + 9)) - 0.5) * 0.22;
  const [ton, matt] = k > 0.93 ? [2, 0.8] : k > 0.7 ? [1, 0.95] : k > 0.42 ? [1, 0.62] : [0, 0.8];
  return emi(blend(0, c[ton] & 0xffffff, matt));
};

/** Rosette wie hinten an der Waffe, sechs Blätter */
const rose = (c: Licht, R: number, n: number): Tex => (s) => {
  if (s.nz < 0.8) return;
  const r = Math.hypot(s.x, s.y) / R;
  if (r > 0.98) return;
  if (r < 0.26) return c[3];
  const w = ((Math.atan2(s.x, s.y) / 6.2832 + 1) % 1) * 6,
    q = Math.abs(w - Math.floor(w) - 0.5);
  if (r < 0.38 || r > 0.88 || q > 0.5 - 0.13 / r) return hex('#0e0c17');
  return c[r > 0.68 ? 2 : 1 + ((Math.floor(w) + n) & 1)];
};

function bild(a: Arm, n: number): Bild {
  const b = new Bank(-1);
  const f = new Fleisch();
  const c = a.glut ? LICHT.burn : LICHT.leer;
  // ---- Achsen: der Arm vom Handgelenk zum Ellbogen
  const z = norm(sub(E, H));
  const y = norm(sub(RUECKEN, mul(z, dot(RUECKEN, z))));
  const q: Ort = { m: [cross(y, z), y, z], o: H };
  if (a.glut) b.schein = { at: at(q, [3, 6, 8]), r: 16, farbe: c[2] };

  // ---- Faust
  const hin = mul(z, -1);
  faust(f, { m: [cross(hin, y), hin, y], o: add(H, mul(hin, 8.6)) }, -1, FAUST);
  b.fleisch(f, 120);

  // ---- Schiene: unten ein Harnisch aus Eisen, darauf eine Kammer aus Glas wie an der Waffe, von Rippen gehalten
  const ei = b.teil(q, EISEN, { group: 80 }),
    kragen = b.teil(q, EISEN, { group: 82 }),
    me = b.teil(q, MESSING, { group: 84 }),
    kn = b.teil(q, KNOCHEN, { group: 90 }),
    tuch = b.teil(q, TUCH, { group: 79 });
  const r = (z: number): number => 3.5 + z * 0.13;
  b.rohr(tuch, [0, 0, 26], [0, 0, 40], 6.2, 7.2, 14);
  b.strang(ei, [{ z: 2, q: harnisch(r(2)) }, { z: 28, q: harnisch(r(23)) }]);
  const K = (z: number): number => r(z) * 0.62;
  const kammer = b.teil(q, EISEN, { group: 86, tex: glas(c, n) });
  b.rohr(kammer, [0, K(4), 4], [0, K(14.6), 14.6], 2.3, 2.9, 14);
  // die Manschette am Handgelenk weitet sich zur Hand, mit einem Messingrand
  b.strang(kragen, [{ z: -1.4, q: harnisch(4.6) }, { z: 3.4, q: harnisch(4.0) }]);
  b.strang(me, [{ z: -2.1, q: harnisch(4.85) }, { z: -1.3, q: harnisch(4.75) }]);
  b.strang(me, [{ z: 3.3, q: harnisch(4.35) }, { z: 4.1, q: harnisch(4.35) }]);
  // hinter der Kammer eine Schelle aus Messing
  b.strang(me, [{ z: 14.5, q: harnisch(6.0) }, { z: 15.3, q: harnisch(6.1) }]);
  // dahinter Geschiebe, eines über dem anderen, genietet
  for (let i = 0; i < 4; i++) {
    const zz = 15.2 + i * 3.4,
      k = b.teil(q, EISEN, { group: 70 + i, tex: (s) => void (s.l -= 0.2) });
    b.strang(k, [{ z: zz, q: harnisch(5.9 + i * 0.35) }, { z: zz + 3.7, q: harnisch(6.5 + i * 0.35) }]);
    b.strich(k, [-0.62 * 6.4, 0.8 * 6.4, zz + 0.2], [-0.62 * 6.5, 0.8 * 6.5, zz + 3.4], 1);
    for (const [x, y] of [[-0.31, 0.95], [-0.82, 0.52]]) b.rohr(me, [x * (6.2 + i * 0.35), y * (6.2 + i * 0.35), zz + 2.6], [x * (6.7 + i * 0.35), y * (6.7 + i * 0.35), zz + 2.6], 0.42, 0.34, 8);
  }

  // ---- Rippen: diesseits umfassen sie das Glas, jenseits werden sie zu Dornen, die nach vorn weisen
  const mehr = [1, 1.3, 1.6][a.ram];
  [5.4, 7.9, 10.4, 12.9].forEach((zz, i) => {
    const R = r(zz);
    rippe(b, kn, zz, 1.15, [0, K(zz) - 0.5], [R * 0.9, 3.0 + i * 0.12], -28, 96, 0.75, -1, 0);
    rippe(b, kn, zz, 1.15, [0, K(zz) - 0.5], [R * 0.9, 3.0 + i * 0.12], -10, 96, 0.75, 1, 0);
  });
  const dorn = (zz: number, lang: number, dick: number): void => {
    const R = r(zz);
    const p = (t: number): V3 => [R * 0.7 + lang * t, R * 0.5 + lang * 0.25 * t, zz - lang * (0.25 * t + 0.55 * t * t)];
    for (let i = 0; i < 5; i++) b.rohr(kn, p(i / 5), p((i + 1.1) / 5), dick * (1 - i / 5) + 0.08, dick * (1 - (i + 1) / 5) + 0.06, 9);
  };
  dorn(5.4, 3.4 * mehr, 0.85);
  dorn(7.9, 4.2 * mehr, 0.95);
  dorn(10.4, 4.9 * mehr, 1.05);
  dorn(12.9, 5.4 * mehr, 1.15);

  // ---- Rosette auf der Manschette, wie eine Uhr, dem Spieler zugewandt
  const oben = at(q, [-2.1, 3.7, 1.15]);
  const v = norm(add(norm(sub([0, 0, 0], oben)), mul(q.m[1], 0.5)));
  const x1 = norm(cross([0, 1, 0], v));
  const ro: Ort = { m: [x1, cross(v, x1), v], o: oben };
  const ring = b.teil(ro, MESSING, { group: 100 }),
    fenster = b.teil(ro, EISEN, { group: 101, tex: rose(c, 2.15, n) });
  b.rohr(ring, [0, 0, -1.5], [0, 0, 0.45], 2.8, 2.6, 20);
  b.rohr(fenster, [0, 0, 0.35], [0, 0, 0.6], 2.15, 2.15, 20);

  // ---- Rammbock: Hörner hinter den Dornen, die sich über sie hinweg nach vorn biegen, am Ansatz geringelt; mit der zweiten Stufe zwei
  const horn = (zz: number, gr: number, dick: number): void => {
    const [p0, p1, p2]: [V3, V3, V3] = [[r(zz) * 0.6, r(zz) * 0.5, zz], [r(zz) + gr * 1.25, 5, zz + gr * 0.75], [r(zz) + gr * 1.3, 5.5, zz - gr * 1.45]];
    const p = (t: number): V3 => mix(mix(p0, p1, t), mix(p1, p2, t), t);
    const N = 14,
      d = (t: number): number => dick * (1 - t ** 1.6) + 0.08;
    b.rohr(me, p(0), p(0.1), dick * 1.3, dick * 1.2, 14);
    for (let i = 1; i < N; i++) {
      const ring = i < 7 && i & 1 ? 1.1 : 1;
      b.rohr(kn, p(i / N), p((i + 1.1) / N), d(i / N) * ring, d((i + 1) / N) * ring, 12);
    }
  };
  if (a.ram) horn(16.6, a.ram > 1 ? 8 : 6.6, a.ram > 1 ? 2.2 : 1.8);
  if (a.ram > 1) horn(3.2, 4.6, 1.35);

  const fertig = b.zeichne();
  if (!a.glut) return fertig;
  // ---- Glutsprung: die Kante, an der es brennt, von den Knöcheln bis zum Ellbogen
  const kante = Array.from({ length: 26 }, (_, i): [number, number] => {
    const zz = -9 + i * 1.6;
    return ort(at(q, zz < -1 ? [2.4, 1.2, zz] : [r(zz) * 0.95, r(zz) * 0.5, zz]));
  });
  return feuer(fertig, kante, c, n);
}

/** Weiches Rauschen 0..1 */
function wolke(x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const w = (t: number): number => t * t * (3 - 2 * t);
  const [u, v] = [w(x - i), w(y - j)];
  return (noise(i, j) * (1 - u) + noise(i + 1, j) * u) * (1 - v) + (noise(i, j + 1) * (1 - u) + noise(i + 1, j + 1) * u) * v;
}

/** Feuer hinter einer Kante (Punkte ab der Bildmitte, von rechts nach links): Zungen, die nach oben schlagen und die der Fahrtwind nach
 * hinten drückt. Der Arm steht davor. */
function feuer(b: Bild, kante: [number, number][], c: Licht, n: number): Bild {
  const HOCH = 70,
    { w, h: H0, d } = b.pix;
  const o = new Pix(w, H0 + HOCH);
  for (let i = 0; i < d.length; i++) o.d[w * HOCH * 4 + i] = d[i];
  const y0 = b.y - HOCH,
    rechts = kante[0][0];
  for (let k = 0; k + 1 < kante.length; k++) {
    const [[x1, h1], [x2, h2]] = [kante[k], kante[k + 1]];
    for (let x = Math.ceil(x2); x < x1; x++) {
      const fuss = h1 + ((x1 - x) / (x1 - x2)) * (h2 - h1);
      for (let h = -16; h < HOCH; h++) {
        // (weiter oben gehört die Stelle zu einer Zunge, die weiter vorn am Arm wurzelt)
        const u = x + Math.max(0, h) ** 1.15 * 0.5;
        const an = Math.min(1, Math.max(0, (rechts - u) / 34));
        const zunge = (15 + 62 * wolke(u / 12 + 40, n * 0.8) ** 1.6) * (0.3 + 0.7 * an);
        const Y = Math.round(fuss - h) - y0;
        if (Y >= HOCH && b.pix.has(x - b.x, Y - HOCH)) continue;
        const s = 1.2 * an ** 0.3 - Math.max(0, h) / zunge + (wolke(u / 6, h / 10 - n * 1.7) - 0.5) * 0.7;
        if (s < 0.3) continue;
        o.set(x - b.x, Y, c[s > 0.9 ? 3 : s > 0.52 ? 2 : 1]);
      }
    }
  }
  return { pix: o, x: b.x, y: y0 };
}

export const zeichneArm = (a: Arm): Bild[] => mitKorn(1, () => Array.from({ length: armBilder(a) }, (_, n) => bild(a, n)), 300);

/** Das Schutzsiegel, das er vor sich herstößt: eine Fensterrose aus Licht, acht Blätter in zwei Ringen. Nur Linien, damit man hindurchsieht */
export function siegel(farbe: Col, hell: Col): Bild {
  const R = 70,
    p = new Pix(R * 2 + 1, R * 2 + 1);
  for (let y = 0; y <= R * 2; y++) for (let x = 0; x <= R * 2; x++) {
    const u = x - R,
      v = y - R,
      r = Math.hypot(u, v) / R;
    if (r > 1) continue;
    // (in der Achse des nächsten Blatts: a nach außen, b quer dazu)
    const w = ((((Math.atan2(u, -v) + 0.3927) % 0.7854) + 0.7854) % 0.7854) - 0.3927;
    const [a, b] = [r * Math.cos(w), Math.abs(r * Math.sin(w))];
    const linie = (d: number, breit: number): boolean => Math.abs(d) * R < breit;
    // Blatt: innen spitz, außen rund; darüber ein kleiner Kreis im Zwickel
    const blatt = a > 0.6 ? Math.hypot(a - 0.6, b) - 0.215 : b - 0.215 * Math.max(0, (a - 0.2) / 0.4) ** 0.8;
    const w2 = Math.abs(w) - 0.3927,
      zwickel = Math.hypot(r * Math.cos(w2) - 0.79, r * Math.sin(w2)) - 0.062;
    if (r > 0.955) p.set(x, y, hell);
    else if (linie(r - 0.9, 0.7) || linie(r - 0.2, 0.9)) p.set(x, y, hell);
    else if (r < 0.9 && r > 0.2 && (linie(blatt, 0.8) || linie(zwickel, 0.7))) p.set(x, y, farbe);
    // Glas: ein Hauch, nur in den Blättern, zum Rand hin dichter
    else if (r > 0.45 && r < 0.9 && blatt < 0 && !(x & 1) && !((y + (x >> 1)) & (r > 0.66 ? 1 : 3))) p.set(x, y, farbe);
  }
  return { pix: p, x: -R, y: -R };
}
