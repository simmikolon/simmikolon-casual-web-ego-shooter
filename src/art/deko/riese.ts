// Der Schädel des Riesen im Beinhaus, der sich nach einem umdreht (game/mechanics/gaffer.ts): dreieinhalb Schritt hoch, man steht davor. Der
// Körper ist derselbe wie bei allen Schädeln (schaedel.ts), hier kommt dazu, was man an Knochen dieser Größe sieht: Nähte, Sprünge, Poren,
// einzelne Zähne, Moos von unten her – alles auf dem Schädel festgemacht, damit es sich mit ihm dreht.
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { clamp } from '../../core/util';
import { cast, type Relief } from '../schaedel';
import { cell, cloud, crack, TAU, zig, type Deko } from './werkzeug';

const SIZE = 224;
/** Bildpunkte je Einheit des Schädels */
const S = SIZE / 1.4;
const BEIN = ramp('#14110c', '#2a251b', '#453e2f', '#665c46', '#8b8064', '#afa384', '#cfc5a4', '#eae2c6');
const ZAHN = ramp('#1a140c', '#372a18', '#5c4a2c', '#857044', '#ab9562', '#cbb885', '#e4d6ab', '#f4ecce');
const DRECK = ramp('#0f0b07', '#1f170e', '#352818', '#503d26', '#6e5637', '#8c714b', '#a58a62', '#b79e77');
const MOOS = ramp('#08110c', '#122016', '#1f3523', '#304d31', '#466843', '#608459', '#7c9f72', '#94b388');
const LEER = hex('#060605');
/** Glut in den Höhlen, vom Rand zum Kern */
const GEIST = [hex('#0a2a1c'), hex('#0f5a3a'), emi('#1fae70'), emi('#3dffa6'), emi('#d4ffe9')];
const OUT = hex('#080a09');

// ---------------------------------------------------------------- Zähne

/** Welcher Zahn hier steht und wie weit es bis zu seinem Rand ist; oben = der Oberkiefer. Zwei fehlen, jeder ist anders lang */
function zahn(x: number, y: number, z: number): { n: number; u: number; oben: boolean; da: boolean } | null {
  if (z < 0.16 || Math.abs(x) > 0.2 || y > -0.36 || y < -0.61) return null;
  const t = Math.atan2(x, z - 0.05) * 6.4,
    n = Math.floor(t),
    u = t - n - 0.5;
  const oben = y > -0.492 + 0.022 * (cell(n, 1, 0, 861) - 0.5);
  // zum Kiefer hin läuft jeder Zahn rund aus
  if (oben ? y > -0.366 - 0.13 * u * u : y < -0.594 + 0.13 * u * u) return null;
  return { n, u, oben, da: !(oben ? n === 2 : n === -3) };
}

// ---------------------------------------------------------------- Nähte, Sprünge

/** Linien, die in den Knochen geschnitten sind: Abstand zur nächsten, in Bildpunkten */
function schnitt(x: number, y: number, z: number): number {
  const w = (t: number): number => 0.022 * zig(t * 19) + 0.009 * zig(t * 53);
  let d = 9;
  const nimm = (v: number): void => void (d = Math.min(d, Math.abs(v) * S));
  // Kranznaht quer über den Scheitel, Pfeilnaht nach hinten, dort gabelt sie sich
  if (y > 0.2) nimm(z - 0.03 - w(x));
  if (y > 0.2 && z < 0.03) nimm(x - w(z));
  if (z < -0.3 && y <= 0.24) nimm(y - 0.24 + Math.abs(x) * 0.8 - w(x));
  // Schuppennaht: ein Bogen über dem Ohr
  if (Math.abs(x) > 0.26 && y > -0.08) nimm(Math.hypot(z + 0.06, (y + 0.02) * 1.1) - 0.24 - w(z + y) * 0.6);
  return d;
}
/** Der große Sprung: vom Scheitel über die Stirn bis in die rechte Braue, mit einem Ast */
function sprung(x: number, y: number, z: number): number {
  if (z < 0.05 || y < 0.02) return 9;
  const v = (y0: number, x0: number, k: number): number => x - x0 - (y0 - y) * k - 0.018 * zig(y * 26) - 0.007 * zig(y * 71);
  const a = Math.abs(v(0.56, 0.02, 0.34)) * S - (0.4 + (y - 0.02) * 2.4),
    b = y < 0.34 && y > 0.12 ? Math.abs(v(0.34, 0.095, -0.95)) * S - 0.2 : 9;
  return Math.min(a, b);
}

const RELIEF: Relief = {
  name: 'riese',
  h: (x, y, z) => {
    // Dellen und Poren
    let h = 0.02 * cloud(x * 7 + 9, y * 7 + 9, z * 7 + 9, 862) + 0.006 * cloud(x * 26 + 9, y * 26 + 9, z * 26 + 9, 863);
    if (cloud(x * 60 + 9, y * 60 + 9, z * 60 + 9, 864) > 0.8) h -= 0.004;
    // Schläfenlinie: hier setzte der Kaumuskel an
    const s = Math.hypot(z - 0.02, (y - 0.02) * 0.9);
    if (Math.abs(x) > 0.2) h += 0.008 * Math.max(0, 1 - Math.abs(s - 0.33) / 0.03);
    const n = schnitt(x, y, z);
    if (n < 2) h -= 0.007 * (1 - n / 2);
    // Zähne: jeder rund, die Wurzeln zeichnen sich im Kiefer ab
    const t = zahn(x, y, z);
    if (t) h += (t.da ? 0.03 : -0.02) * Math.sqrt(Math.max(0, 0.25 - t.u * t.u));
    else if (z > 0.16 && Math.abs(x) < 0.2 && y < -0.26 && y > -0.69) {
      const u = Math.atan2(x, z - 0.05) * 6.4;
      h += 0.012 * Math.min(1, (0.1 - Math.min(0.1, y > -0.48 ? Math.max(0, y + 0.36) : Math.max(0, -0.59 - y))) / 0.1) * Math.sqrt(Math.max(0, 0.25 - (u - Math.floor(u) - 0.5) ** 2));
    }
    return h;
  },
};

/** je Richtung der Schädel mit leeren Höhlen, noch ohne Umriss: der mit der Glut unterscheidet sich nur darin */
const leere = new Map<number, Uint8Array>();

function riese(k: number, glow: boolean): Pix {
  const yaw = (k / 8) * TAU;
  const c = cast(SIZE, yaw, 0.08, true, RELIEF);
  const p = new Pix(c.w + 2, SIZE + 2);
  const schon = glow ? leere.get(k) : undefined;
  if (schon) p.d.set(schon);
  // Mitte jeder Augenhöhle im Bild: dort sitzt die Glut
  const mitte = [0, 1].map(() => ({ n: 0, x: 0, y: 0 }));
  for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) {
    const q = j * c.w + i;
    if (c.what[q] !== 3) continue;
    const m = mitte[c.at[q * 3] < 0 ? 0 : 1];
    m.n++;
    m.x += i;
    m.y += j;
  }
  for (const m of mitte) if (m.n) (m.x /= m.n), (m.y /= m.n);
  for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) {
    const q = j * c.w + i;
    if (c.lum[q] < 0) continue;
    const x = c.at[q * 3],
      y = c.at[q * 3 + 1],
      z = c.at[q * 3 + 2],
      what = c.what[q];
    const w: [number, number, number] = [x * 58, y * 58, z * 58];
    const m = mitte[x < 0 ? 0 : 1];
    const e = Math.hypot(i - m.x, j - m.y);
    if (what === 3 || what === 1) {
      const auge = y > -0.17 && m.n > 0;
      if (glow && auge) {
        // die Glut schwelt: ein heller Kern, darum Schwaden, und der Rand der Höhle nimmt den Schein an
        const n = cloud(i / 5 + 9, j / 4 + 9, k, 871);
        const v = 3.9 - e / (4.4 + 2.2 * n) + (n - 0.5) * 1.2;
        p.set(i + 1, j + 1, v > 0.4 ? GEIST[clamp(Math.floor(v + 0.5), 0, 4)] : what === 3 ? GEIST[0] : MOOS[clamp(Math.round(c.lum[q] * 5), 0, 3)]);
      } else {
        // ... sonst ist es darin schwarz, nur die untere Kante fängt noch Licht
        const l = what === 3 ? 0 : c.lum[q] * 5 + (cloud(w[0] / 2 + 9, w[1] / 2 + 9, w[2] / 2 + 9, 872) - 0.5) * 3 - (auge ? Math.max(0, 1 - (e - 15) / 5) * 1.6 : 0.3);
        p.set(i + 1, j + 1, l < 0.7 ? LEER : DRECK[clamp(Math.round(l), 0, 3)]);
      }
      continue;
    }
    if (schon) continue;
    let l = c.lum[q] * 7.7 - 0.2;
    let R: Col[] = BEIN;
    const fein = cloud(w[0] / 1.5 + 9, w[1] / 1.5 + 9, w[2] / 1.5 + 9, 873),
      grob = cloud(w[0] / 9 + 9, w[1] / 9 + 9, w[2] / 9 + 9, 874);
    // (gebrochen wird an jeder Stufe, sonst lägen Höhenlinien auf dem Knochen)
    l += (fein - 0.5) * 0.9 + (grob > 0.62 ? 0.4 : grob < 0.36 ? -0.6 : 0);
    const t = zahn(x, y, z);
    if (t) {
      R = ZAHN;
      if (!t.da) l = Math.min(l * 0.3, 1);
      else if (Math.abs(t.u) > 0.43) l -= 3;
      else {
        l += 0.9 - Math.abs(t.u) * 1.4;
        // Zahnstein zum Kiefer hin, ein Sprung im Schmelz
        if ((t.oben ? y > -0.4 : y < -0.56) && fein > 0.4) R = DRECK;
        if (cell(t.n, t.oben ? 1 : 2, 0, 865) > 0.7 && Math.abs(t.u - 0.1 * zig(y * 60)) < 0.05) l -= 2;
      }
      if (Math.abs(y + 0.492 - 0.022 * (cell(t.n, 1, 0, 861) - 0.5)) < 1.1 / S) l = 0;
    } else {
      const s = schnitt(x, y, z);
      if (s < 0.75) l -= 2.6;
      else if (s < 1.7) l += 0.6;
      const b = sprung(x, y, z);
      if (b < 0) l = b < -0.6 ? 0 : 1;
      else if (b < 1.1) l += 1.1;
      else {
        const r = crack([w[0] * 2.4, w[1] * 2.4, w[2] * 2.4], 875, 24, 0.7, 0.016);
        if (r > 0) l -= r > 1 ? 3.4 : 2.2;
        else if (r < 0) l += 0.5;
      }
      // was aus Augen und Nase lief, hat Bahnen hinterlassen
      if (z > 0.18 && y < -0.15 && y > -0.4 && cloud(x * 46 + 9, y * 5 + 9, 0, 876) > 0.6) {
        R = DRECK;
        l -= 0.7;
      }
    }
    // Moos kriecht von unten herauf und sitzt in dem, was nach oben schaut
    const nass = cloud(w[0] / 6 + 9, w[1] / 6 + 9, w[2] / 6 + 9, 877) * 0.7 + fein * 0.3 + Math.max(0, -0.42 - y) * 0.8 + (y > 0.42 ? (y - 0.42) * 0.9 : 0);
    if (nass > 0.78 && !t) {
      R = MOOS;
      l = l * 0.86 + (nass > 0.88 ? 0.2 : -0.6);
    } else if (nass > 0.71) {
      if (R === BEIN) R = DRECK;
      l -= 0.4;
    }
    p.set(i + 1, j + 1, R[clamp(Math.round(l), 0, 7)]);
  }
  if (!glow) leere.set(k, new Uint8Array(p.d));
  p.outline(OUT);
  // von vorn ist er viel schmaler als von der Seite: links und rechts gleich viel Leeres weg, die Mitte bleibt die Mitte
  let frei = 0;
  const leer = (x: number): boolean => Array.from({ length: p.h }, (_, y) => p.d[(y * p.w + x) * 4 + 3]).every((a) => a === 0);
  while (frei < p.w / 2 - 8 && leer(frei) && leer(p.w - 1 - frei)) frei++;
  const q = new Pix(p.w - 2 * frei, p.h);
  for (let y = 0; y < q.h; y++) q.d.set(p.d.subarray((y * p.w + frei) * 4, (y * p.w + frei + q.w) * 4), y * q.w * 4);
  return q;
}

export const rieseDeko: Deko = Object.fromEntries([0, 1].flatMap((g) => Array.from({ length: 8 }, (_, k) => [`bh_riese${g}${k}`, () => riese(k, g === 1)])));
