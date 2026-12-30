// Die Fackeln an den Wänden aller Karten. Fest an der Wand sitzen eine geschmiedete Platte (davor ist der Stein verrußt) und der Arm, der die
// Fackel hält; er ist ein eigenes Bild, das von der Wand absteht, damit man ihn von der Seite sieht. Die Fackel selbst dreht sich zur Kamera:
// ein Schaft, um den Kopf mit Pech getränkte Lumpen, ein Korb aus eisernen Krallen. Das Feuer ist wieder ein eigenes Bild, denn in der
// Finsternis geht es aus und das Eisen bleibt (game/draw/lamps.ts).
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { clamp } from '../../core/util';
import { Bildwerk, cell, cloud, iron, plate, TAU, type Deko, type Skin, type V3 } from './werkzeug';

/** Bilder je Umlauf des Feuers */
export const FACKEL_BILDER = 6;
const W = 44,
  H = 64;

/** Rand und Mitte je Farbe */
export const TORCH_COLORS: Record<string, [string, string]> = {
  m: ['#ff3df0', '#ffa8f8'],
  c: ['#2fd6ff', '#b8f6ff'],
  o: ['#ff7a1e', '#ffd166'],
  // Totenlicht im Beinhaus
  g: ['#2fe89a', '#c4ffe4'],
  // Totenlicht der Klamm
  v: ['#7a5cff', '#dcd4ff'],
};

const EISEN = ramp('#06060a', '#0f1016', '#1b1c25', '#2c2e3a', '#454857', '#6e7284');
/** ... die Platte an der Wand: noch dunkler, damit sich der Schaft davor abhebt */
const BLECH = ramp('#050508', '#0b0c11', '#14151c', '#20222c', '#333641', '#565a69');
const ROST = ramp('#120806', '#2b130c', '#4c2414', '#74391d', '#9a5530');
const HOLZ = ramp('#120a07', '#2a180f', '#4a2d1c', '#6e462c', '#946441', '#b58459');
const LUMPEN = ramp('#060507', '#100d10', '#1e191c', '#332b2b', '#4d423d');
const SCHNUR = ramp('#1a120c', '#3c2b1c', '#66503a', '#8d7354');
const RUSS = hex('#08070b');

const misch = (a: string, b: string, k: number): string => {
  const [x, y] = [a, b].map((s) => parseInt(s.slice(1), 16));
  return '#' + [16, 8, 0].map((q) => Math.round(((x >> q) & 255) * (1 - k) + ((y >> q) & 255) * k).toString(16).padStart(2, '0')).join('');
};

// ---------------------------------------------------------------- Eisen und Holz

const eisen = iron(1931, ROST, 0.16);
/** Ein Reif um den Schaft: man sieht seine vordere Hälfte */
function reif(p: Bildwerk, y: number, r: number, d: number, h: number): void {
  const g = 700 + Math.round(y * 3);
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k / 10) * Math.PI,
      b = a + Math.PI / 10;
    p.bar([Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(b) * r, y, Math.cos(b) * r], d, d, EISEN, eisen, { group: g });
  }
  // Nieten
  for (const a of [-0.9, 0, 0.9]) p.orb([Math.sin(a) * (r + d * 0.8), y + h, Math.cos(a) * (r + d * 0.8)], [0.9, 0.9, 0.8], EISEN);
}
/** Eine Kralle des Korbs: unten am Reif, sie wölbt sich aus und biegt die Spitze nach außen */
function kralle(p: Bildwerk, a: number): void {
  const o = (r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
  p.path([o(3.4, 22), o(5.6, 25.4), o(7.8, 30), o(8.4, 35), o(7.6, 39), o(10.4, 43.6)], (t) => 1.7 - t * 1.2, EISEN, eisen, { step: 4 });
}

/** Schaft und Pechkopf mit den hinteren Krallen */
const hinten = ((): (() => Pix) => {
  let hab: Pix | undefined;
  return () => {
    if (hab) return hab;
    const p = new Bildwerk();
    for (const a of [Math.PI - 0.5, Math.PI + 0.5]) kralle(p, a);
    const maser: Skin = (s, w) => {
      const n = cloud(w[0] / 1.3 + s.nx * 2, w[1] / 8, 0, 1932);
      s.l += n > 0.64 ? 0.16 : n < 0.36 ? -0.22 : 0.04;
      // oben ist das Holz verkohlt
      if (w[1] > 16 + cloud(w[0], 3, 0, 1933) * 4) s.l -= 0.34;
    };
    p.path([[0.5, 3.6, 0], [0, 13, 0], [0, 25, 0]], (t) => 2.3 + t * 0.8, HOLZ, maser);
    // Zwinge und Dorn am unteren Ende
    p.bar([0.5, 4.4, 0], [0.5, 0, 0], 2.2, 0.3, EISEN, eisen);
    p.orb([0.4, 4.6, 0], [2.9, 0.9, 2.9], EISEN, eisen);
    // Lumpen: in Lagen gewickelt, das Pech trieft
    const wickel: Skin = (s, w) => {
      const v = w[1] * 0.42 + w[0] * 0.2 + Math.sin(w[0] * 0.7) * 0.2,
        k = v - Math.floor(v);
      s.l = clamp(0.24 + s.l * 0.6 + (k < 0.26 ? -0.34 : k > 0.76 ? 0.26 : 0) + (cloud(w[0] / 2, w[1] / 2, 0, 1934) - 0.5) * 0.24, 0, 1);
    };
    p.orb([0, 30.4, 0], [6.8, 6.6, 6.8], LUMPEN, wickel);
    p.orb([-0.3, 24.6, 0], [4.4, 3.2, 4.4], LUMPEN, wickel);
    for (const [x, y, l] of [[-3.2, 25, 6], [2.7, 24, 8.4]]) p.path([[x, y, 4], [x * 1.05, y - l * 0.6, 4.2], [x * 1.05, y - l, 4]], (t) => (t > 0.75 ? 1.1 : 0.9 - t * 0.35), LUMPEN);
    // Schnur, die alles hält
    for (const y of [20, 21.6]) p.orb([0, y, 0], [3.7, 0.85, 3.7], SCHNUR, (s, w) => void (s.l += Math.floor(w[0] + w[1] + 40) % 3 === 0 ? -0.3 : 0.1));
    return (hab = plate(p, W, H, { ax: W / 2, ay: H - 1 }));
  };
})();
/** was vor dem Feuer steht: vordere Krallen und Reifen */
const vorn = ((): (() => Pix) => {
  let hab: Pix | undefined;
  return () => {
    if (hab) return hab;
    const p = new Bildwerk();
    for (const a of [-1.5, -0.56, 0.56, 1.5]) kralle(p, a);
    reif(p, 23, 4.6, 1.2, 0);
    reif(p, 30.6, 8, 1, 0);
    // die Schelle, mit der der Arm sie hält
    p.slab([0, 13.4, 2.4], [3.9, 1.5, 1.4], EISEN, eisen);
    for (const x of [-2.6, 2.6]) p.orb([x, 13.4, 3.9], [0.9, 0.9, 0.8], EISEN);
    return (hab = plate(p, W, H, { ax: W / 2, ay: H - 1 }));
  };
})();

function koerper(): Pix {
  const p = new Pix(W, H);
  p.blit(hinten(), 0, 0);
  p.blit(vorn(), 0, 0);
  return p;
}

// ---------------------------------------------------------------- Feuer

/** Rauschen, das sich in y nach P Einheiten wiederholt: so schließt der Umlauf des Feuers */
function woge(x: number, y: number, P: number, s: number): number {
  const X = Math.floor(x),
    Y = Math.floor(y);
  const e = (t: number): number => t * t * (3 - 2 * t);
  const u = e(x - X),
    v = e(y - Y);
  const c = (i: number, j: number): number => cell(X + i, (((Y + j) % P) + P) % P, 0, s);
  return (c(0, 0) * (1 - u) + c(1, 0) * u) * (1 - v) + (c(0, 1) * (1 - u) + c(1, 1) * u) * v;
}

/** Wie heiß es v Punkte über dem Fuß einer Zunge ist, u neben ihrer Mitte; hoch und halb = ihre Maße, ph = Umlauf 0..1 */
function hitze(u: number, v: number, hoch: number, halb: number, ph: number, s: number): number {
  const t = v / hoch;
  if (t < -0.16 || t > 1.12) return 0;
  const T = Math.max(0, t);
  const a = woge(u / 4.6 + 20, v / 5.4 - ph * 6, 6, 1940 + s),
    b = woge(u / 2.2 + 40, v / 3.2 - ph * 9, 9, 1950 + s);
  const X = u - Math.sin(ph * TAU + s * 2 + T * 3.4) * 2.4 * T - (a - 0.5) * 9 * T;
  const w = halb * (t < 0.2 ? 0.74 + (t + 0.16) * 0.72 : Math.max(0.05, 1.06 - T) ** 0.72 * 1.08);
  const d = Math.abs(X) / Math.max(0.7, w);
  // am Fuß, zwischen den Krallen, schwelt es nur; am heißesten ist es darüber
  return 1.24 - 0.86 * d ** 1.6 - 0.5 * T - Math.max(0, 0.34 - T) * 1.35 + (a - 0.5) * (0.12 + 1.35 * T) + (b - 0.5) * (0.16 + 0.5 * T) - Math.max(0, -t) * 3;
}

function feuer(f: number, a: string, b: string): Pix {
  const p = new Pix(W, H);
  const ph = f / FACKEL_BILDER;
  // dunkel am Rand, der Kern klein: sonst überstrahlt das Licht jede Zeichnung (die kalten Farben noch eher als Orange)
  const tief = a === TORCH_COLORS.o[0] ? 0 : 0.2;
  const F = [misch(a, '#000000', 0.72), misch(a, '#000000', 0.44), misch(a, '#000000', 0.14), misch(misch(a, b, 0.36), '#000000', tief), misch(misch(a, b, 0.76), '#000000', tief)].map(emi);
  const Z: [number, number, number, number, number][] = [
    [0, 33, 32, 10.6, 1],
    [-4.8, 33, 19, 4, 2],
    [5, 34, 22, 3.8, 3],
  ];
  for (let y = 0; y < 42; y++) for (let x = 0; x < W; x++) {
    let q = 0;
    for (const [cx, fuss, hoch, halb, s] of Z) q = Math.max(q, hitze(x + 0.5 - W / 2 - cx, fuss - y, hoch, halb, (ph + s * 0.31) % 1, s));
    if (q > 0.12) p.set(x, y, F[q > 1.04 ? 4 : q > 0.84 ? 3 : q > 0.56 ? 2 : q > 0.32 ? 1 : 0]);
  }
  // Glut in den Lumpen, sie atmet
  const L = hinten();
  for (let y = 26; y < 44; y++) for (let x = 14; x < 30; x++) {
    if (p.has(x, y) || !L.has(x, y)) continue;
    const g = cloud(x / 1.7, y / 1.5, 0, 1936) + Math.sin(ph * TAU + x) * 0.05 - (y - 28) * 0.012;
    if (g > 0.68) p.set(x, y, F[g > 0.8 ? 3 : g > 0.74 ? 2 : 1]);
  }
  // Funken: jeder steigt einmal je Umlauf und verlischt
  for (let k = 0; k < 5; k++) {
    const t = (ph + cell(k, 1, 0, 1937)) % 1,
      x = W / 2 + (cell(k, 2, 0, 1937) - 0.5) * 20 + Math.sin(t * 7 + k) * 2,
      y = 22 - t * 22;
    if (y >= 0 && !p.has(Math.floor(x), Math.floor(y))) p.set(x, y, F[t < 0.5 ? 3 : t < 0.8 ? 2 : 1]);
  }
  // die vorderen Krallen stehen davor; wo das Feuer sie trifft, glänzt die Kante in seiner Farbe
  const V = vorn(),
    glanz = [misch(a, '#0a0a10', 0.78), misch(a, '#0a0a10', 0.52)].map(hex);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!V.has(x, y)) continue;
    const an = p.has(x, y),
      i = (y * W + x) * 4;
    if (!an) continue;
    const l = V.d[i] + V.d[i + 1] + V.d[i + 2];
    p.set(x, y, l > 330 ? glanz[1] : l > 170 ? glanz[0] : ((V.d[i] << 16) | (V.d[i + 1] << 8) | V.d[i + 2]));
  }
  return p;
}

// ---------------------------------------------------------------- was an der Wand sitzt

/** Platte und Ruß; 40 × 64, die Platte unten, der Ruß dahinter und darüber */
function wandplatte(): Pix {
  const w = 40,
    h = 64;
  const o = new Pix(w, h);
  // Ruß: geformt wie das Feuer, mit zerfressenem Rand
  for (let y = 0; y < 36; y++) for (let x = 0; x < w; x++) {
    const t = (36 - y) / 36,
      b = 15 * Math.sin(Math.min(1, 0.34 + t * 0.62) * Math.PI) ** 0.7 + 2;
    const d = Math.abs(x + 0.5 - 20 - Math.sin(t * 5) * 1.2) / b;
    const n = cloud(x / 3.4, y / 6, 0, 1961) * 0.66 + cloud(x / 1.5, y / 2.2, 0, 1962) * 0.34;
    if (d + t * 0.12 + (n - 0.5) * 0.9 < 0.84) o.set(x, y, RUSS);
  }
  // Rost ist unter der Platte die Wand herabgelaufen
  for (const [x, l] of [[16, 4], [20, 7], [24, 3]]) for (let k = 0; k < l; k++) o.set(x, 53 + k, ROST[k < l - 2 ? 2 : 1]);
  const p = new Bildwerk();
  // Schild: oben und unten in eine Lilienspitze ausgeschmiedet
  const blech: Skin = (s, q, up) => {
    eisen(s, q, up);
    if (s.nz > 0.5) {
      // getriebener Rand und eine Mittelrippe
      const e = 5 - Math.abs(q[0]);
      if (e < 1.1) s.l += q[0] < 0 ? 0.24 : -0.2;
      else if (e < 2.1) s.l -= 0.2;
      if (Math.abs(q[0]) < 0.7) s.l += 0.16;
    }
  };
  p.slab([0, 24, 0], [5, 8, 1], BLECH, blech, { clip: (x, y) => Math.hypot(Math.abs(x) - 6.4, Math.abs(y) - 9) > 3.2 });
  for (const s of [1, -1]) {
    const y0 = 24 + s * 7.4;
    p.bar([0, y0, 0.4], [0, y0 + s * 9, 0.4], 2.2, 0.3, BLECH, eisen);
    for (const x of [1, -1]) p.path([[x * 1.2, y0, 0.4], [x * 4.4, y0 + s * 2.4, 0.4], [x * 6, y0 + s * 5.4, 0.4], [x * 4, y0 + s * 6.4, 0.4]], (t) => 1.3 - t * 0.7, BLECH, eisen);
  }
  // Buckel, aus dem der Arm kommt, und vier Nägel
  p.orb([0, 24, 1.4], [2.8, 2.8, 2.2], BLECH, eisen);
  for (const [x, y] of [[-3.2, 29.4], [3.2, 29.4], [-3.2, 18.6], [3.2, 18.6]]) p.orb([x, y, 1.4], [1.1, 1.1, 1], EISEN);
  o.blit(plate(p, w, h, { ax: 20, ay: h - 1 }), 0, 0);
  return o;
}

/** Der Arm von der Seite: links die Wand, rechts die Schelle; seine Achse liegt auf Zeile 11. 14 × 26 */
function arm(): Pix {
  const p = new Bildwerk();
  // oben ein vierkantiger Stab, darunter eine Volute, die ihn stützt
  p.path([[0, 13.6, 0], [6, 14.4, 0], [12.4, 13.4, 0]], [1.5, 1.2], EISEN, eisen);
  p.path([[0, 4, 0], [4, 4.4, 0], [7.6, 7.4, 0], [8.4, 11, 0], [6, 12, 0], [4.8, 10, 0], [6.2, 9, 0]], (t) => 1.3 - t * 0.6, EISEN, eisen, { step: 5 });
  // ein Dorn nach oben
  p.bar([5.6, 14.4, 0], [5, 20, 0], 1.1, 0.2, EISEN, eisen);
  return plate(p, 14, 26, { ax: 0, ay: 25 });
}

export const fackelDeko: Deko = {
  fackel: koerper,
  fackel_wand: wandplatte,
  fackel_arm: arm,
  ...Object.fromEntries(Object.entries(TORCH_COLORS).flatMap(([k, [a, b]]) => Array.from({ length: FACKEL_BILDER }, (_, f) => [`torch_${k}${f}`, () => feuer(f, a, b)]))),
};
