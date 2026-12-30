// Was auf der Glut lebt: Blasen, die sich aufwölben und platzen, die Ringe danach, Lohen, die aus den Rissen schlagen, die Gischt am Fuß eines
// Glutfalls – und was in ihr treibt: Schlacke, Gebein, und Seelen, die noch einmal hochkommen. Wann und wo, bestimmt game/mechanics/glut.ts.
// Die Seelen sind schwarz verkohlt mit glühenden Rissen: auf der hellen Glut liest man sie als Umriss.
import { Pix, ramp, type Col } from '../../gfx/pix';
import { clamp } from '../../core/util';
import { HEAT as GLUEHEND } from '../tiles/common';
import { lohe } from './feuer';
import { Gebein } from './gebein';
import { Bildwerk, cloud, crack, plate, rot, type Deko, type Skin, type V3 } from './werkzeug';

/**
 * Dieselben Farben wie die Fläche, aber nicht als Leuchtpunkte: sonst überstrahlten die Bilder die Glut, auf der sie sitzen. Hell genug macht sie
 * das Licht, in dem sie gezeichnet werden (game/mechanics/glut.ts).
 */
const HEAT: Col[] = GLUEHEND.map((c) => c & 0xffffff);
/** erkaltete Haut und Verkohltes: fast schwarz, das Licht darauf kommt von der Glut */
const HAUT = ramp('#090505', '#140907', '#22100b', '#361a10', '#50291a', '#6e3f28');
const KOHLE = ramp('#040303', '#0c0605', '#190c09', '#2b1610', '#432618', '#603a26');

/** So viele Bilder hat eine Blase; ab BLASE_PLATZT ist sie offen */
export const BLASE_BILDER = 8,
  BLASE_PLATZT = 5;
export const LOHE_BILDER = 8,
  GISCHT_BILDER = 4,
  RING_BILDER = 5,
  SEELE_BILDER = 10,
  HAND_BILDER = 8;

/** Blase, r = Halbmesser in Bildpunkten: die Haut wölbt sich, reißt, wird dünn und hell – und platzt */
function blase(r: number, f: number): Pix {
  const W = Math.round(r * 3) | 1,
    H = Math.round(r * 2.1);
  const p = new Pix(W, H);
  const cx = W / 2,
    base = H - 1;
  const auf = [0.3, 0.55, 0.8, 0.95, 1.08][f];
  if (auf !== undefined) {
    const R = r * (0.62 + 0.38 * auf),
      hoch = r * 1.2 * auf;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = (x + 0.5 - cx) / R,
        v = (base - y + 0.5) / hoch;
      // unten sitzt sie breit auf, wie ein Tropfen, der nach oben will
      const breit = u * (1 - 0.16 * Math.max(0, 0.3 - v));
      const d = breit * breit + v * v;
      if (d > 1) continue;
      const nz = Math.sqrt(1 - d);
      // die Haut zieht mit nach oben und reißt in Schollen
      const s = 0.5 + 0.18 * r;
      const n = cloud((u * R) / s + 9, (v * hoch * (1.3 - auf * 0.4)) / s, 0, 700 + Math.round(r));
      const haut = n > 0.33 + auf * 0.25;
      const licht = 0.5 + 0.55 * v - 0.5 * u - 0.25 * nz;
      if (haut) p.set(x, y, HAUT[clamp(Math.round(licht * 4), 0, 5)]);
      else {
        // in den Rissen und auf der gespannten Kuppe glüht sie: am Rand dunkler, zur Mitte weiß
        const heiss = nz * 2.9 + auf * 1.7 - (n > 0.27 + auf * 0.23 ? 1.4 : 0);
        p.set(x, y, HEAT[clamp(Math.round(heiss), 1, 5)]);
      }
      if (auf > 0.7 && Math.hypot(u + 0.34, v - 0.62) < 0.13) p.set(x, y, HEAT[6]);
    }
    return p;
  }
  // geplatzt: der Kragen steht noch, Fetzen fliegen, dann fällt alles zusammen
  const t = f - BLASE_PLATZT;
  // je Lappen ein Büschel Haut, das aufgerissen ist: verschieden breit, verschieden hoch, nach außen geneigt
  const lappen = r > 15 ? 6 : r > 9 ? 5 : 4;
  for (const hinten of [true, false]) for (let i = 0; i < lappen; i++) {
    const q = cloud(i * 2.3, hinten ? 4 : 9, r, 722),
      m = ((i + 0.5 + (q - 0.5) * 0.7) / lappen) * 2 - 1;
    const rand = Math.sqrt(Math.max(0, 1 - m * m));
    const fuss = base - (hinten ? Math.round(rand * r * 0.2) : 0),
      h = r * (hinten ? 0.95 : 0.5) * (0.45 + 0.8 * q) * [1, 0.62, 0.26][t] * (0.4 + 0.6 * rand) + 1,
      w = (r / lappen) * (1.5 - 0.35 * t) * (0.7 + 0.6 * cloud(i * 3.7, 2, 0, 723));
    for (let k = 0; k < h; k++) {
      const v = k / h,
        half = w * (1 - v) ** 0.7 * (0.8 + 0.4 * cloud(k / 2.5, i * 5, 0, 724)),
        x0 = cx + m * r * (1 + t * 0.14) + m * k * (0.35 + t * 0.4);
      for (let x = Math.floor(x0 - half); x <= x0 + half; x++) {
        const kante = x + 0.5 > x0 + half - 1.2 || k > h - 2;
        p.set(x, fuss - k, hinten ? HEAT[clamp(Math.round(4.3 - v * 3 - t * 0.8), 0, 5)] : kante ? HAUT[4] : v > 0.55 ? HAUT[2] : HEAT[clamp(Math.round(3.4 - v * 4 - t * 0.5), 0, 4)]);
      }
    }
  }
  for (let x = Math.round(cx - r * 1.05); x <= cx + r * 1.05; x++) for (let k = 0; k < 2; k++) if (cloud(x / 2.6, k + t, 0, 725) > 0.3) p.set(x, base - k, HEAT[4 - t - k]);
  for (let k = 0; k < 4 + r / 3; k++) {
    const a = cloud(k * 3.1, 7, 0, 720) * 2 - 1,
      q = cloud(k * 3.1, 17, 0, 721);
    const x = Math.round(cx + a * r * (0.7 + t * 0.35)),
      y = Math.round(base - r * (0.7 + q * 0.95) * [0.9, 1.15, 0.8][t]);
    const c = HEAT[clamp(5 - t - (k & 1), 1, 5)];
    p.set(x, y, c);
    if (r > 8) p.set(x + 1, y, c);
    if (r > 14 && t === 0) p.set(x, y + 1, HEAT[2]);
  }
  return p;
}

/** Der Ring, der nach dem Platzen über die Fläche läuft (von oben gesehen, liegt flach) */
function ring(f: number): Pix {
  const N = 72,
    p = new Pix(N, N);
  const R = 9 + f * 6.4,
    dick = [6, 4.6, 3.4, 2.4, 1.5][f];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x + 0.5 - N / 2,
      dy = y + 0.5 - N / 2;
    const a = Math.atan2(dy, dx);
    const wob = (cloud(Math.cos(a) * 2.6 + 4, Math.sin(a) * 2.6 + 4, f * 0.3, 730) - 0.5) * 5;
    const d = Math.hypot(dx, dy) - R - wob;
    // innen quillt frische Glut nach
    if (f < 2 && d < -dick) {
      const q = cloud(x / 3.2, y / 3.2, 0, 731);
      if (q > 0.36 + f * 0.16) p.set(x, y, HEAT[clamp(Math.round(4.6 - f * 1.3 - (1 - q) * 3), 1, 5)]);
      continue;
    }
    if (Math.abs(d) > dick / 2) continue;
    // er reißt auf, je weiter er läuft
    if (cloud(Math.cos(a) * 5 + 9, Math.sin(a) * 5 + 9, 0, 732) < f * 0.13) continue;
    p.set(x, y, HEAT[clamp(Math.round(4.4 - f * 0.8 - Math.abs(d / dick) * 3), 0, 5)]);
  }
  return p;
}

/** Lohe aus einem Riss: schlägt auf, leckt, fällt in sich zusammen */
function zunge(f: number, kind: number): Pix {
  const p = new Pix(34, 50);
  const h = [0.34, 0.7, 1, 0.92, 1, 0.74, 0.46, 0.2][f];
  const s = kind * 5 + 2;
  lohe(p, 49, [
    { x: 17, w: 15 * (0.6 + 0.4 * h), h: 41 * h, sway: kind ? 0.7 : -0.6, seed: s },
    { x: 9, w: 9, h: 22 * h * (f & 1 ? 1 : 0.7), sway: -0.8, seed: s + 1 },
    { x: 26, w: 8, h: 18 * h * (f & 1 ? 0.7 : 1), sway: 0.9, seed: s + 2 },
  ], f, HEAT.slice(0, 5));
  // das Letzte reißt ab und steigt noch ein Stück
  if (f > 4) lohe(p, 34 - (f - 5) * 8, [{ x: 18 + (kind ? 3 : -3), w: 6 - (f - 5) * 1.4, h: 9 - (f - 5) * 2, seed: s + 3 }], f, HEAT.slice(0, 5));
  return p;
}

/** Gischt am Fuß eines Glutfalls: Klumpen, die hochgeworfen werden, davor kocht es */
function gischt(f: number): Pix {
  const W = 72,
    H = 34,
    p = new Pix(W, H);
  for (let x = 0; x < W; x++) {
    const rand = Math.min(1, Math.min(x + 1, W - x) / 12);
    const h = (3 + 9 * cloud(x / 5.5, f * 1.9, 0, 740) + 5 * cloud(x / 2.2, f * 2.7, 0, 741)) * rand;
    for (let k = 0; k < h; k++) {
      const t = k / h;
      p.set(x, H - 1 - k, HEAT[clamp(Math.round(4.9 - t * 3.2 - (cloud(x / 2.4, k / 2.4 - f, 0, 742) > 0.62 ? 1.6 : 0)), 1, 6)]);
    }
  }
  for (let k = 0; k < 15; k++) {
    const x0 = 8 + cloud(k * 2.7, 3, 0, 743) * (W - 16),
      weit = (cloud(k * 2.7, 13, 0, 744) - 0.5) * 16,
      hoch = 12 + cloud(k * 2.7, 23, 0, 745) * 17;
    const t = ((k * 0.37 + f / GISCHT_BILDER) % 1 + 1) % 1;
    const x = Math.round(x0 + weit * t),
      y = Math.round(H - 4 - hoch * 4 * t * (1 - t));
    const n = k % 3 === 0 ? 2 : 1;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n - (j === n ? 1 : 0); i++) p.set(x + i, y + j, t > 0.62 ? HEAT[j ? 1 : 2] : HEAT[j ? 3 : 4]);
  }
  return p;
}

/** Verkohlt, mit glühenden Rissen; hell = so weit brennt es noch von innen (0..1) */
const verkohlt = (seed: number, hell: number): Skin => (t, w, up) => {
  const c = crack(w, seed, 5.2, 1.7 + hell, 0.024);
  if (c > 0) return HEAT[c === 2 ? 4 : 2];
  if (c < 0) t.l += 0.18;
  t.l += (cloud(w[0] / 3, w[1] / 3, w[2] / 3, seed + 5) - 0.5) * 0.34 + up * 0.08;
};
/** Die Linie, an der etwas aus der Glut ragt: sie leckt daran hoch, und es tropft */
function benetzt(p: Pix, seed: number, hoch: number, tropfen = 0, f = 0): Pix {
  const q = new Pix(p.w, p.h);
  q.blit(p, 0, 0);
  // von wo bis wo es aus der Glut ragt
  let a = p.w,
    b = 0;
  for (let x = 0; x < p.w; x++) if (p.has(x, p.h - 1) || p.has(x, p.h - 3)) (a = Math.min(a, x)), (b = x);
  for (let x = 0; x < p.w; x++) {
    // die Linie läuft vorn herum, zu den Seiten hin also nach oben, und sie ist nicht gerade
    const u = clamp(((x - a) / Math.max(1, b - a)) * 2 - 1, -1, 1);
    const fuss = Math.round((1 - Math.sqrt(1 - u * u)) * Math.min(6, (b - a) * 0.11) + cloud(x / 2.8, f * 1.3, 0, seed + 3) * 2.4 - 0.5);
    for (let k = 0; k < fuss; k++) q.erase(x, p.h - 1 - k);
    const h = hoch * (0.35 + 1.1 * cloud(x / 3.4, f * 1.7, 0, seed));
    for (let k = 0; k < h; k++) if (p.has(x, p.h - 1 - fuss - k)) q.set(x, p.h - 1 - fuss - k, HEAT[clamp(Math.round(4 - (k / h) * 3.4), 0, 4)]);
    // Rinnsale von den Kanten herab
    if (tropfen && cloud(x * 1.37, 5, 0, seed + 1) > 0.8) {
      let y = 0;
      while (y < p.h && !p.has(x, y)) y++;
      y += 2;
      const L = tropfen * (0.4 + cloud(x / 1.7, 9, 0, seed + 2));
      for (let k = 0; k < L; k++) if (p.has(x, y + k)) q.set(x, y + k, HEAT[clamp(Math.round(4.4 - (k / L) * 3 + (k > L - 2 ? 2 : 0)), 1, 5)]);
    }
  }
  return q;
}

/** Eine Seele kommt hoch: erst der Scheitel, dann das Gesicht; sie schreit, und die Glut holt sie wieder. kind = wer */
function seele(f: number, kind: number): Pix {
  const p = new Bildwerk();
  const taucht = [-31, -22, -12, -5, -1, 0, -1, -6, -17, -28][f],
    mund = [0, 0, 0.15, 0.5, 0.9, 1, 0.95, 1, 0.8, 0.4][f],
    neigt = (kind ? -1 : 1) * [2, 4, 7, 10, 13, 15, 18, 22, 27, 30][f];
  const S = verkohlt(750 + kind * 20, 0.6),
    M = rot(neigt * 0.5, -10 - mund * 12, neigt),
    N = rot(0, 0, neigt * 0.4);
  const o: V3 = [0, 21 + taucht, 0];
  const at = (v: V3, m = M): V3 => [o[0] + m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], o[1] + m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], o[2] + m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]];
  const lang = mund * 5.5;
  // Schultern und der dürre Hals mit seinen Sehnen
  p.orb(at([0, -20, -2], N), [21, 9, 8], KOHLE, S, { m: N, group: 1 });
  for (const s of [1, -1]) {
    p.bar(at([s * 1.8, -14, 2], N), at([s * 5.6, 1, 0]), 1.6, 1.3, KOHLE, S, { group: 2 });
    p.bar(at([s * 3, -13.4, 6], N), at([s * 17, -10.6, 2], N), 1.3, 1.7, KOHLE, S, { group: 3 });
  }
  p.bar(at([0, -14, 0], N), at([0, 2, -2]), 4.4, 3.8, KOHLE, S, { group: 2 });
  // Kopf: Schädel, Wangenknochen, Kiefer, der viel zu weit aufgeht
  p.orb(at([0, 13, -1]), [9.6, 10.4, 10], KOHLE, S, { m: M, group: 4 });
  for (const s of [1, -1]) {
    p.orb(at([s * 5.6, 7, 5.4]), [3.2, 2.2, 3.4], KOHLE, S, { m: M, group: 4 });
    p.bar(at([s * 7.2, 6, 1]), at([s * 4.2, -3.4 - lang, 5]), 2, 1.6, KOHLE, S, { group: 4 });
    // Augenhöhlen: dahinter brennt es
    p.orb(at([s * 3.9, 10.4, 7.6]), [2.9, 2.5 + mund * 0.7, 2.2], KOHLE, (t) => HEAT[Math.hypot(t.x, t.y) > 2.1 ? 2 : Math.hypot(t.x, t.y) > 1.2 ? 4 : 6], { m: M, group: 5 });
    p.bar(at([s * 1.2, 12.2, 9.4]), at([s * 7, 14, 6.6]), 1.5, 1.2, KOHLE, S, { group: 4 });
  }
  p.bar(at([0, 11, 9]), at([0, 6.4, 9.6]), 0.9, 1.3, KOHLE, S, { group: 4 });
  p.bar(at([-4.2, -3.4 - lang, 5]), at([4.2, -3.4 - lang, 5]), 2, 2, KOHLE, S, { group: 4 });
  if (mund > 0.1) {
    const c = at([0, 1.6 - lang * 0.5, 5.6]);
    p.orb(c, [3.5, 1.7 + lang * 0.62, 3], KOHLE, (t) => HEAT[t.y > 1.2 + lang * 0.3 ? 2 : Math.hypot(t.x, t.y * 0.6) < 1.7 ? 5 : 3], { m: M, group: 6 });
    // Fäden zwischen den Lippen
    for (const x of [-1.7, 1.2]) p.bar(at([x, 3.4, 8]), at([x * 1.2, -2 - lang, 7]), 0.6, 0.5, KOHLE, undefined, { group: 7 });
  }
  return benetzt(plate(p, 60, 52, { tilt: 9 }), 760 + kind * 30, 6, 4 + f * 1.6, f);
}

/** Eine Hand, die nach oben greift und nichts findet */
function hand(f: number): Pix {
  const p = new Bildwerk();
  const hoch = [-26, -14, -4, 0, 1, -3, -13, -25][f],
    krumm = [0.2, 0.1, 0, 0.35, 0.8, 1, 1, 0.9][f],
    kipp = [-6, -4, 0, 5, 9, 12, 15, 18][f];
  const S = verkohlt(790, 0.5);
  const G = new Gebein(p, KOHLE, 1.5, 791, { much: 0, dirt: 0 });
  const M = rot(12, 0, -kipp);
  const w: V3 = [Math.sin((kipp * Math.PI) / 180) * 24, 25 + hoch, 0];
  p.bar([0, -8 + hoch, 0], w, 4.6, 3, KOHLE, S, { group: 1 });
  p.bar([-2, -8 + hoch, 2], [w[0] - 1.4, w[1] - 3, 2], 2, 1.2, KOHLE, S, { group: 1 });
  p.orb([w[0] + 0.6, w[1] + 3.5, 0], [4.4, 5, 2.6], KOHLE, S, { m: M, group: 1 });
  G.hand(M, w, 1.75, krumm, 1.25, 1.15);
  return benetzt(plate(p, 40, 54, { tilt: 4 }), 795, 6, 3 + f * 1.5, f);
}

/** Treibgut, halb versunken: 0 Schädel, 1 Rippen, 2 Schlacke, 3 Unterarm mit Faust */
function treibgut(kind: number): Pix {
  const p = new Bildwerk();
  const S = verkohlt(800 + kind * 10, 0.3);
  if (kind === 0) {
    const G = new Gebein(p, KOHLE, 1, 801, { much: 1, dirt: 0.2 });
    G.schaedel(rot(-14, 10, 12), [0, 4, 0], 1.75, { lose: true, glow: [HEAT[2], HEAT[5]], hole: [3, 12, 4, 2.2] });
    return benetzt(plate(p, 40, 31, { tilt: 12 }), 802, 6);
  }
  if (kind === 1) {
    for (let i = 0; i < 5; i++) {
      const x = -18 + i * 9,
        h = 17 + 7 * Math.sin(i * 0.8 + 0.4);
      // zwei sind abgebrochen
      const pts: V3[] = [[x, -3, -8], [x + 1, h * 0.7, -9], [x + 3, h, 0]];
      if (i !== 1) pts.push([x + 4, h * 0.72, 8], [x + 4, i === 4 ? 6 : -3, 9]);
      p.path(pts, [1.9, 1.3], KOHLE, S, { group: 10 + i });
    }
    p.path([[-25, 1, -9], [0, 4, -10], [25, 0, -9]], [2.6, 2.2], KOHLE, S, { group: 9 });
    return benetzt(plate(p, 62, 32, { tilt: 15 }), 812, 6);
  }
  if (kind === 2) {
    for (const [x, y, z, r, h] of [[-9, 0, 0, 13, 6], [8, 0, 3, 11, 8], [1, 1, -5, 10, 9], [19, 0, 0, 6, 4]] as const) p.orb([x, y, z], [r, h, r * 0.7], HAUT, (t, w, up) => {
      const c = crack(w, 821, 7, 2.4, 0.03);
      if (c > 0) return HEAT[c === 2 ? 4 : 2];
      t.l += (cloud(w[0] / 2.6, w[1] / 2, w[2] / 2.6, 822) - 0.5) * 0.6 + up * 0.12;
    }, { group: 1 });
    return benetzt(plate(p, 58, 20, { tilt: 16 }), 823, 4);
  }
  const G = new Gebein(p, KOHLE, 1.3, 831, { much: 0, dirt: 0 });
  p.bar([-14, -4, 0], [5, 9, 2], 4, 2.6, KOHLE, S, { group: 1 });
  G.hand(rot(20, 0, -52), [6, 10, 2], 1.5, 0.95, 1, 1);
  return benetzt(plate(p, 46, 28, { tilt: 10, ax: 20 }), 832, 6, 6);
}

const reihe = (name: string, n: number, fn: (i: number) => Pix): Deko => Object.fromEntries(Array.from({ length: n }, (_, i) => [name + i, () => fn(i)]));

/** Die Namen beginnen alle mit `gl_`: eine Karte mit Glut lädt sie alle (deko/index.ts) */
export const glutDeko: Deko = {
  ...reihe('gl_blase_s', BLASE_BILDER, (f) => blase(7, f)),
  ...reihe('gl_blase_m', BLASE_BILDER, (f) => blase(12, f)),
  ...reihe('gl_blase_l', BLASE_BILDER, (f) => blase(21, f)),
  ...reihe('gl_ring', RING_BILDER, ring),
  ...reihe('gl_lohe_a', LOHE_BILDER, (f) => zunge(f, 0)),
  ...reihe('gl_lohe_b', LOHE_BILDER, (f) => zunge(f, 1)),
  ...reihe('gl_gischt', GISCHT_BILDER, gischt),
  ...reihe('gl_seele_a', SEELE_BILDER, (f) => seele(f, 0)),
  ...reihe('gl_seele_b', SEELE_BILDER, (f) => seele(f, 1)),
  ...reihe('gl_hand', HAND_BILDER, hand),
  ...reihe('gl_treib', 4, treibgut),
};
