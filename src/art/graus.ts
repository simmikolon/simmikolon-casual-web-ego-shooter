// Was vom Menschen übrig bleibt: Blut, Hände, Gesichter, Leichen. Damit sind Kacheln und Kulisse der Totenuhr gezeichnet.
//
// Eine Leiche ist eine Handvoll Gelenke (Leib), über die Haut, Lumpen und Wunden gezogen werden – so hängt, steckt und liegt
// jede anders, ohne dass eine davon von Hand gezeichnet wäre. Blut färbt, was darunter liegt, statt es zuzudecken: Fugen,
// Falten und Glanz bleiben zu sehen.
import { Pix, emi, hex, ramp, type Col } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';
import { Relief } from './relief';

/** Altes Blut: fast schwarz, nur wo es noch nass ist, glänzt es */
export const BLUT = ramp('#0f0309', '#23060f', '#3e0a15', '#5c101b', '#83202b', '#bd5450');
/** Totenhaut: im Schatten blau, im Licht wie Wachs */
export const HAUT = ramp('#10121d', '#262a3c', '#474b5c', '#726f70', '#a39a87', '#d6cbab');
/** Lumpen: verwaschenes Blau, schmutziges Braun, das Hemd eines Büßers */
export const LUMPEN = [
  ramp('#080a11', '#13161f', '#222735', '#363c4d', '#525a6d'),
  ramp('#0c0807', '#1c1310', '#33241c', '#4e3a2c', '#6e553f'),
  ramp('#16151a', '#2e2b2e', '#504a46', '#7a7062', '#a99c80'),
];
export const SCHWARZ = hex('#05060c');
/** Umriss aller Bilder */
export const RAND = hex('#04060c');
/** Kerzen aus Talg und ihr Licht */
export const TALG = ramp('#33291b', '#66573c', '#a08c62', '#d3c293');
export const FLAMME = ['#a65312', '#ef9a26', '#ffd36c', '#fff6da'].map((c) => emi(c));
/** Rohes Fleisch, wo die Haut ab ist */
export const FLEISCH = ramp('#16060a', '#360d14', '#5e1a1f', '#863634', '#ab6654', '#d6b79a');

/** Weiches Rauschen (0..1), immer gleich für dieselbe Stelle */
const lot = (x: number, y: number, s: number): number => {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
export function rauh(x: number, y: number, s: number): number {
  const X = Math.floor(x),
    Y = Math.floor(y),
    u = x - X,
    v = y - Y;
  const a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v);
  return (lot(X, Y, s) * (1 - a) + lot(X + 1, Y, s) * a) * (1 - b) + (lot(X, Y + 1, s) * (1 - a) + lot(X + 1, Y + 1, s) * a) * b;
}

// ---------------------------------------------------------------- Blut

/** Tränkt einen Punkt; k = wie dick es steht (0..1). Was glänzt oder spiegelt, tut es weiter */
export function bleed(p: Pix, x: number, y: number, k = 1): void {
  x = Math.floor(x);
  y = Math.floor(y);
  if (!p.has(x, y)) return;
  const i = (y * p.w + x) * 4,
    d = p.d;
  const l = (d[i] * 0.35 + d[i + 1] * 0.45 + d[i + 2] * 0.2) / 255;
  const c = BLUT[clamp(Math.round(1.2 + l * 4.6), 0, 4)];
  if (d[i + 3] === 128) d[i + 3] = 255;
  d[i] += (((c >> 16) & 255) - d[i]) * k;
  d[i + 1] += (((c >> 8) & 255) - d[i + 1]) * k;
  d[i + 2] += ((c & 255) - d[i + 2]) * k;
}

/** Eine Lache: ausgefranst, am Rand angetrocknet, ringsum Spritzer */
export function pool(p: Pix, seed: number, cx: number, cy: number, rx: number, ry = rx, drops = Math.round(rx * 1.3)): void {
  for (let y = Math.floor(cy - ry * 1.6); y < cy + ry * 1.6; y++) {
    for (let x = Math.floor(cx - rx * 1.6); x < cx + rx * 1.6; x++) {
      const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry) + (rauh(x * 0.24, y * 0.24, seed) - 0.5) * 1.1 + (rauh(x * 0.6, y * 0.6, seed + 7) - 0.5) * 0.35;
      if (d >= 1) continue;
      bleed(p, x, y, d > 0.84 ? 0.6 : 0.95);
      if (d < 0.55 && p.has(x, y) && rauh(x * 0.5, y * 0.34, seed + 13) > 0.8) p.set(x, y, BLUT[4]);
    }
  }
  const rng = mulberry32(seed);
  for (let k = 0; k < drops; k++) {
    const a = rng() * 6.28318,
      d = 0.95 + rng() * 0.8;
    const x = cx + Math.cos(a) * rx * d,
      y = cy + Math.sin(a) * ry * d;
    bleed(p, x, y, 0.9);
    if (rng() < 0.5) bleed(p, x + Math.cos(a), y + Math.sin(a), 0.7);
  }
}

/** Was an einer Wand herabgelaufen ist: von (x, y) aus len Punkte weit, oben w breit */
export function run(p: Pix, seed: number, x: number, y: number, len: number, w = 2): void {
  const rng = mulberry32(seed);
  let X = Math.floor(x);
  for (let j = 0; j < len; j++) {
    const W = Math.max(1, Math.round(w * (1 - (j / len) * 0.75)));
    for (let k = 0; k < W; k++) bleed(p, X + k, y + j, 0.95);
    if (W > 1 && rng() < 0.25 && p.has(X, y + j)) p.set(X, y + j, BLUT[4]);
    if (rng() < 0.09) X += rng() < 0.5 ? -1 : 1;
  }
  // der Tropfen, an dem es stehen blieb
  bleed(p, X - 1, y + len - 1, 0.8);
  if (p.has(X, y + len - 1)) p.set(X, y + len - 1, BLUT[4]);
  bleed(p, X, y + len, 1);
}

const ABDRUCK = ['..x.x.x..', '.xx.x.xx.', '.xx.x.xx.', '.xxxxxxx.', 'xxxxxxxx.', 'xx.xxxxx.', '...xxxxx.', '....xxx..'];
/** Ein blutiger Handabdruck; drag = so weit ist die Hand noch hinabgerutscht */
export function handprint(p: Pix, x: number, y: number, flip = false, drag = 0): void {
  const at = (i: number): number => x + (flip ? 8 - i : i);
  ABDRUCK.forEach((row, j) => [...row].forEach((c, i) => c === 'x' && lot(i + x, j + y, 3) > 0.14 && bleed(p, at(i), y + j, 0.92)));
  for (const [i, k] of [[2, 1], [4, 0.8], [6, 1], [5, 0.6], [3, 0.7]]) for (let j = 0; j < drag * k; j++) if (lot(i, j, x) > 0.2 + (j / drag) * 0.5) bleed(p, at(i), y + 7 + j, 0.8);
}

/** Kratzer von Fingernägeln, am Ende blutig */
export function claw(p: Pix, x: number, y: number, len: number, lean: number, hi: Col, lo: Col): void {
  for (let k = 0; k < 4; k++) {
    const l = len - Math.abs(k - 1.4) * 2.4;
    for (let j = 0; j < l; j++) {
      const X = x + k * 3 + (j * lean) / len,
        Y = y + j + (k === 0 ? 2 : k === 3 ? 1 : 0);
      if (j > l - 4) bleed(p, X, Y, 1);
      else {
        p.set(X, Y, lo);
        p.set(X + 1, Y, hi);
      }
    }
  }
}

// ---------------------------------------------------------------- Hände, Gesichter, Augen

const PAL: Record<string, Col> = { a: HAUT[1], b: HAUT[2], c: HAUT[3], d: HAUT[4], e: HAUT[5], k: SCHWARZ, n: HAUT[0], t: hex('#c9bb93'), r: BLUT[3], s: BLUT[4], q: BLUT[2] };
const stamp = (p: Pix, x: number, y: number, rows: string[], flip = false): void => p.stamp(Math.round(x), Math.round(y), flip ? rows.map((r) => [...r].reverse().join('')) : rows, PAL);

/** Finger, die sich um eine Kante oder einen Gitterstab krallen; (x, y) = links oben, 12 breit */
export function fingers(p: Pix, x: number, y: number, flip = false): void {
  stamp(p, x, y, ['.dc.ed.ed...', '.db.dc.dc.db', '.db.dc.dc.cb', '.ca.db.cb.ca', '.na.na.na.na'], flip);
}
/** Eine Hand, die schlaff herabhängt, 9 × 13; (x, y) = Handgelenk oben links */
export function limp(p: Pix, x: number, y: number, flip = false): void {
  stamp(p, x, y, ['..ddcb...', '..deccb..', '.deedcb..', '.deeddcb.', '.dedddcb.', '.dcdcdbcb', '.db.dbcab', '.cb.dbc.a', '.ca.cbb..', '..a.cab..', '....ba...'], flip);
}
/** Eine Hand, die sich in die Luft krallt, 11 × 12; (x, y) = links oben */
export function grasp(p: Pix, x: number, y: number, flip = false): void {
  stamp(p, x, y, ['...d..d.....', '.d.dc.dc.d..', '.dcdc.dc.dc.', '..cdcbdcbdb.', '..cddcddcdb.', '.b.deeddcca.', '.dbdeeedcb..', '..ddeedccb..', '...ddddcb...', '...dddcb....', '....ddcb....', '....ddca....'], flip);
}

const SCHREI = [
  '...bdddddc...',
  '..bdeeeeddb..',
  '.bdeeeeeeddb.',
  '.ceeedeededc.',
  'bdcbbcecbbcdb',
  'bckkkbdbkkkcb',
  'bckkkcecbkkcb',
  'bdbkccecckbdb',
  '.ddccdedccdb.',
  '.cedbkbkbdcb.',
  '..dcbkkkbcb..',
  '..cbtktktbb..',
  '..cbkkkkkba..',
  '..cbkkkkkba..',
  '..cbbkkkbba..',
  '...cbtbtba...',
  '....cccba....',
];
const STARRE = [
  '...bdddddc...',
  '..bdeeeeddb..',
  '.bdeeeeeeddb.',
  '.ceeedeeeddc.',
  'bddccdedccddb',
  'bcbkkcecbkkcb',
  'bcbkqcdcbqkcb',
  'bddcrdedrcddb',
  '.dcdrdedcdcb.',
  '.cddrbkbrdcb.',
  '..cdrccccdb..',
  '..cdbkkkbcb..',
  '...cctttcb...',
  '...cdcccba...',
  '....cccba....',
];
/** Ein Totengesicht von vorn: 0 = es schreit noch (13 × 17), 1 = es starrt (13 × 15), Blut aus den Augen */
export const face = (p: Pix, x: number, y: number, kind: number): void => stamp(p, x, y, kind ? STARRE : SCHREI);

/**
 * Ein Auge: Lider aus `L`, darin der Augapfel. open 0..1, look = wohin es sieht (-1..1); Iris golden, Pupille ein Schlitz.
 * glow: Farbe der Iris, wenn sie von selbst leuchtet
 */
export function eye(p: Pix, cx: number, cy: number, rx: number, ry: number, L: Col[], G: Col[], open: number, look: number, glow?: Col): void {
  const top = L.length - 1;
  for (let y = Math.floor(cy - ry * 1.5); y < cy + ry * 1.5; y++) {
    for (let x = Math.floor(cx - rx * 1.15); x < cx + rx * 1.15; x++) {
      const u = (x + 0.5 - cx) / rx,
        v = (y + 0.5 - cy) / ry;
      const arc = 1 - u * u;
      const gap = Math.max(0, arc) * open;
      if (Math.abs(v) < gap && Math.abs(u) < 0.97) {
        const du = (x + 0.5 - cx - look * rx * 0.34) / (ry * 0.92),
          dv = (y + 0.5 - cy) / (ry * 0.92);
        const r = Math.hypot(du, dv);
        if (Math.abs(du) < 0.3 * (1 - dv * dv) && Math.abs(dv) < 0.8) p.set(x, y, SCHWARZ);
        else if (r < 0.84) p.set(x, y, glow ?? G[clamp(Math.round(4.6 - r * 1.6 + (Math.sin(Math.atan2(dv, du) * 9) > 0.4 ? -1 : 0)), 0, 5)]);
        else if (r < 1) p.set(x, y, G[1]);
        else p.set(x, y, Math.abs(v) > gap - 0.3 ? HAUT[2] : lot(x, y, 5) < 0.16 ? BLUT[3] : HAUT[u < 0.2 ? 5 : 4]);
      } else if (Math.abs(v) < arc * 1.12 + 0.34 && Math.abs(u) < 1.12) {
        // Lider: oben hell, die Lidspalte dunkel
        const e = Math.abs(v) - gap;
        p.set(x, y, L[clamp(Math.round(e < 0.16 ? 0 : v < 0 ? top - e * 1.6 : top - 2 - e * 1.4), 0, top)]);
      }
    }
  }
}

// ---------------------------------------------------------------- Leichen

type P = [number, number];
/** Gelenke einer Leiche in Pixeln, erst links, dann rechts */
export interface Leib {
  w: number;
  h: number;
  seed: number;
  head: P;
  neck: P;
  shoulder: [P, P];
  elbow: [P, P];
  hand: [P, P];
  hip: [P, P];
  knee: [P, P];
  foot: [P, P];
  /** wohin die Zehen zeigen (Vorgabe: nach unten) */
  toe?: P;
  /** Neigung des Kopfs (rad; π = er hängt kopfüber) */
  tilt?: number;
  /** Dicke der Glieder */
  k?: number;
  wear: 'nackt' | 'hose' | 'hemd' | 'kleid';
  cloth?: Col[];
  /** über den Kopf gezogen */
  sack?: boolean;
  /** Farbe des Haars, und wie weit es herabhängt */
  hair?: Col[];
  mane?: number;
  /** Wunden: Ort und Größe; darunter läuft es herab */
  wounds?: [number, number, number][];
  /** abgehackt: Unterarm links/rechts, Unterschenkel links/rechts */
  lost?: ('armL' | 'armR' | 'beinL' | 'beinR')[];
  /** aufgeschnitten: Brust und Bauch stehen offen */
  open?: boolean;
  skin?: Col[];
}

export function leib(o: Leib): Pix {
  const { w, h } = o;
  const k = o.k ?? 1;
  const S = o.skin ?? HAUT;
  const cloth = o.cloth ?? LUMPEN[0];
  const lost = (n: 'armL' | 'armR' | 'beinL' | 'beinR'): boolean => o.lost?.includes(n) ?? false;
  const p = new Pix(w, h);
  const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const top = mid(o.shoulder[0], o.shoulder[1]),
    low = mid(o.hip[0], o.hip[1]);
  // die Achse des Rumpfs: danach richten sich Rippen, Naht und Schnitt
  const L = Math.hypot(low[0] - top[0], low[1] - top[1]) || 1;
  const ax = (low[0] - top[0]) / L,
    ay = (low[1] - top[1]) / L;
  const along = (x: number, y: number): number => ((x - top[0]) * ax + (y - top[1]) * ay) / L,
    across = (x: number, y: number): number => (x - top[0]) * -ay + (y - top[1]) * ax;
  const trunk = (m: Relief, z: number, more: number, len = 1): void => {
    const e = (q: P, s: number, d: number): P => [q[0] + ay * s * (more + d), q[1] - ax * s * (more + d)];
    const W = (t: number, s: number): P => {
      const a = o.shoulder[s < 0 ? 0 : 1],
        b = o.hip[s < 0 ? 0 : 1];
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    };
    const end = (s: number): P => [W(1, s)[0] + ax * (len - 1) * L, W(1, s)[1] + ay * (len - 1) * L];
    m.poly([e(W(0, -1), -1, 1.4 * k), e(W(0, 1), 1, 1.4 * k), e(W(0.55, 1), 1, 0.4 * k), e(end(1), 1, 1.8 * k), e(end(-1), -1, 1.8 * k), e(W(0.55, -1), -1, 0.4 * k)], z, 4 * k);
  };

  // ---- Haut
  const m = new Relief(w, h);
  const toe = o.toe ?? [0, 1];
  const part = (q: Relief, s: number, grow: number, cut: number): void => {
    // Bein: vom Becken übers Knie; cut = wie weit der Unterschenkel noch reicht
    q.rod(o.hip[s][0], o.hip[s][1], o.knee[s][0], o.knee[s][1], 3.2 * k + grow, 2.5 * k + grow, 8 + grow);
    q.rod(o.knee[s][0], o.knee[s][1], o.knee[s][0] + (o.foot[s][0] - o.knee[s][0]) * cut, o.knee[s][1] + (o.foot[s][1] - o.knee[s][1]) * cut, 2.5 * k + grow, 1.7 * k + grow, 8 + grow);
  };
  for (const s of [0, 1]) {
    const off = lost(s ? 'beinR' : 'beinL');
    part(m, s, 0, off ? 0.16 : 1);
    if (!off) m.rod(o.foot[s][0], o.foot[s][1], o.foot[s][0] + toe[0] * 3.6 * k, o.foot[s][1] + toe[1] * 3.6 * k, 1.8 * k, 1.2 * k, 8.4);
  }
  trunk(m, 10, 0);
  m.add(0, 0, w, h, (x, y) => {
    const t = along(x, y),
      q = across(x, y);
    if (t < 0.06 || t > 1 || Math.abs(q) > 8 * k) return 0;
    // Rippen, eingefallener Bauch
    if (t < 0.58) return Math.sin(t * L * (2.1 / k) + Math.abs(q) * 0.3) * 0.85 - (Math.abs(q) < 0.7 ? 0.7 : 0);
    return t < 0.86 ? -1.5 * (1 - Math.abs(t - 0.72) / 0.14) : 0;
  });
  m.rod(o.neck[0], o.neck[1], o.head[0], o.head[1], 1.9 * k, 1.9 * k, 10);
  for (const s of [0, 1]) {
    m.rod(o.shoulder[s][0], o.shoulder[s][1], o.elbow[s][0], o.elbow[s][1], 2.4 * k, 1.9 * k, 12);
    const f = lost(s ? 'armR' : 'armL') ? 0.2 : 1;
    m.rod(o.elbow[s][0], o.elbow[s][1], o.elbow[s][0] + (o.hand[s][0] - o.elbow[s][0]) * f, o.elbow[s][1] + (o.hand[s][1] - o.elbow[s][1]) * f, 1.9 * k, 1.4 * k, 12);
  }
  p.blit(m.carve(S, { seed: o.seed, base: 0.45, grain: 0.05 }), 0, 0);

  // ---- der offene Leib: Rippen klaffen, darunter ist es rot
  if (o.open) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const t = along(x + 0.5, y + 0.5),
        q = across(x + 0.5, y + 0.5);
      if (t < 0.12 || t > 0.92 || !p.has(x, y)) continue;
      const half = (t < 0.55 ? 3.4 : 2.6) * k * Math.sin(clamp((t - 0.1) / 0.84, 0, 1) * 3.1416) ** 0.6;
      if (Math.abs(q) < half) p.set(x, y, t < 0.55 && Math.sin(t * L * 2.1) > 0.35 ? HAUT[4] : BLUT[Math.abs(q) > half - 1 ? 4 : t > 0.55 && rauh(x * 0.6, y * 0.6, o.seed) > 0.5 ? 3 : 1]);
      else if (Math.abs(q) < half + 1.1) p.set(x, y, S[5]);
    }
  }

  // ---- was er noch anhat
  if (o.wear !== 'nackt') {
    const c = new Relief(w, h);
    if (o.wear !== 'kleid') for (const s of [0, 1]) part(c, s, 0.7, lost(s ? 'beinR' : 'beinL') ? 0.1 : 0.55);
    if (o.wear === 'hose') c.rod(o.hip[0][0], o.hip[0][1], o.hip[1][0], o.hip[1][1], 3.4 * k, 3.4 * k, 11);
    else {
      trunk(c, 11.5, 0.8, o.wear === 'kleid' ? 1 : 1.12);
      for (const s of [0, 1]) c.rod(o.shoulder[s][0], o.shoulder[s][1], o.elbow[s][0], o.elbow[s][1], 3 * k, 2.7 * k, 13);
    }
    if (o.wear === 'kleid') {
      const f = mid(o.foot[0], o.foot[1]);
      c.poly([[o.hip[0][0] - 2.4 * k, o.hip[0][1] - 2], [o.hip[1][0] + 2.4 * k, o.hip[1][1] - 2], [f[0] + 9 * k, f[1] - 3], [f[0] - 8 * k, f[1] - 1]], 12, 4);
    }
    c.add(0, 0, w, h, (x, y) => Math.sin(across(x, y) * (1.15 / k) + rauh(x * 0.12, y * 0.07, o.seed) * 7) * 1.1);
    const q = c.carve(cloth, { seed: o.seed + 1, base: 0.2, grain: 0.08 });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!q.has(x, y)) continue;
      // zerrissen: Löcher überall, unten nur noch Fetzen
      const t = (y - low[1]) / Math.max(1, Math.max(o.foot[0][1], o.foot[1][1]) - low[1]);
      const worn = rauh(x * 0.3, y * 0.13, o.seed + 5) + (o.wear === 'kleid' ? Math.max(0, t - 0.55) * 0.9 : 0);
      if (worn > 0.8) q.erase(x, y);
    }
    p.blit(q, 0, 0);
  }

  // ---- Hände, abgehackte Glieder
  for (const s of [0, 1]) {
    const off = lost(s ? 'armR' : 'armL');
    const a = o.elbow[s],
      b = o.hand[s];
    if (off) {
      const x = a[0] + (b[0] - a[0]) * 0.28,
        y = a[1] + (b[1] - a[1]) * 0.28;
      p.disc(x, y, 1.8 * k, 1.6 * k, BLUT[3]);
      p.set(x, y, S[5]);
      run(p, o.seed + s, x - 1, y + 1, 5, 2);
    } else {
      p.ball(b[0], b[1], 1.9 * k, 1.9 * k, S.slice(1));
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      for (const f of [-1, 0, 1]) for (let j = 1; j < 4.4 * k; j++) p.set(b[0] + ((b[0] - a[0]) / l) * j + f * 1.2, b[1] + ((b[1] - a[1]) / l) * j + (f ? 0 : 0.5), S[j > 3 * k ? 2 : f < 0 ? 4 : 3]);
    }
    if (lost(s ? 'beinR' : 'beinL')) {
      const x = o.knee[s][0] + (o.foot[s][0] - o.knee[s][0]) * 0.2,
        y = o.knee[s][1] + (o.foot[s][1] - o.knee[s][1]) * 0.2;
      p.disc(x, y, 2.4 * k, 1.9 * k, BLUT[3]);
      p.disc(x, y + 0.6, 1.1 * k, 1.1 * k, S[5]);
    }
  }

  // ---- der Kopf: u nach rechts, v zum Kinn
  const n = o.tilt ?? 0;
  const c = Math.cos(n),
    si = Math.sin(n);
  const at = (u: number, v: number): P => [o.head[0] + (u * c - v * si) * k, o.head[1] + (u * si + v * c) * k];
  const hd = new Relief(w, h);
  if (o.sack) {
    hd.ball(o.head[0], o.head[1], 5 * k, 6 * k, 16, 5);
    hd.rod(...at(0, 2), ...at(0, 6), 4 * k, 2.6 * k, 14);
    hd.add(0, 0, w, h, (x, y) => Math.sin(x * 1.3 + rauh(x * 0.2, y * 0.2, o.seed) * 6) * 0.9);
    p.blit(hd.carve(LUMPEN[2], { seed: o.seed + 2, base: 0.7, grain: 0.1 }), 0, 0);
    const [mx, my] = at(0, 1.5);
    pool(p, o.seed + 9, mx, my, 2.8 * k, 3 * k, 0);
    run(p, o.seed + 3, mx, my + 2, 7, 2);
    // der Strick, mit dem er zugeschnürt ist
    p.line(...at(-2.6, 5.4), ...at(2.6, 5.4), LUMPEN[1][3]);
  } else {
    hd.ball(o.head[0], o.head[1], 4.3 * k, 4.6 * k, 16, 5);
    hd.rod(...at(0, 1.4), ...at(0, 3.6), 3.1 * k, 2.3 * k, 15.6);
    for (const s of [-1, 1]) hd.dent(...at(s * 3, 2.2), 1.6 * k, 2 * k, 1.6);
    p.blit(hd.carve(S, { seed: o.seed + 2, base: 0.7, grain: 0.03 }), 0, 0);
    for (const s of [-1, 1]) {
      const [x, y] = at(s * 1.75, -0.2);
      p.disc(x, y, 1.25 * k, 1.2 * k, SCHWARZ);
    }
    p.disc(...at(0, 3.1), 1.35 * k, 1.75 * k, SCHWARZ);
    p.set(...at(0, 1.2), S[2]);
    if (k > 1.15) for (const u of [-0.8, 0.6]) p.set(...at(u, 1.9), S[5]);
    if (o.hair) {
      const rng = mulberry32(o.seed + 4);
      for (let q = 0; q < 34 * k; q++) {
        const a = (q / (34 * k)) * 3.5 - 1.75;
        const [x, y] = at(Math.sin(a) * 4.3, -Math.cos(a) * 4.5 + 0.4);
        const l = 2 + rng() * 2 + (o.mane ?? 0) * (0.55 + rng() * 0.45) * (Math.abs(a) > 0.5 || rng() < 0.3 ? 1 : 0.2);
        for (let j = 0; j < l * k; j++) p.set(x + Math.sin(j * 0.4 + q) * 0.5, y + j, o.hair[clamp(Math.round((o.hair.length - 1) * (0.8 - (j / l) * 0.5) - rng() * 0.8), 0, o.hair.length - 1)]);
      }
    }
  }
  for (const [x, y, r] of o.wounds ?? []) {
    pool(p, o.seed + Math.round(x * 3 + y), x, y, r, r, 0);
    run(p, o.seed + Math.round(x + y * 5), x - 1, y + r * 0.6, r * 3.2, Math.max(1, r * 0.7));
  }
  return p;
}

/** Dieselbe Haltung in anderer Größe */
export function klein(o: Leib, k: number): Leib {
  const q = (a: P): P => [a[0] * k, a[1] * k],
    two = (a: [P, P]): [P, P] => [q(a[0]), q(a[1])];
  return { ...o, w: Math.ceil(o.w * k), h: Math.ceil(o.h * k), head: q(o.head), neck: q(o.neck), shoulder: two(o.shoulder), elbow: two(o.elbow), hand: two(o.hand), hip: two(o.hip), knee: two(o.knee), foot: two(o.foot), k: (o.k ?? 1) * k, wounds: o.wounds?.map(([x, y, r]) => [x * k, y * k, r * k]) };
}

// ---------------------------------------------------------------- Handwerkszeug

/** Gespiegelt; `dim` dunkelt ab, was weiter hinten liegt (0..1) */
export function gewendet(p: Pix, flip = true, dim = 1): Pix {
  const q = new Pix(p.w, p.h);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const i = (y * p.w + (flip ? p.w - 1 - x : x)) * 4,
      j = (y * p.w + x) * 4;
    for (let k = 0; k < 3; k++) q.d[j + k] = p.d[i + k] * dim;
    q.d[j + 3] = p.d[i + 3];
  }
  return q;
}

/** Eine Kerzenflamme: ihr Docht steht bei (x, y), f = Bild (0..2) */
export function flamme(p: Pix, x: number, y: number, f: number, big = false): void {
  const lean = [0, 1, -1][((f % 3) + 3) % 3];
  p.set(x, y, FLAMME[1]);
  p.set(x, y - 1, FLAMME[3]);
  if (big) {
    p.set(x + 1, y, FLAMME[0]);
    p.set(x - 1, y - 1, FLAMME[1]);
    p.set(x + 1, y - 1, FLAMME[2]);
    p.set(x, y - 2, FLAMME[3]);
    p.set(x + (lean > 0 ? 1 : 0), y - 3, FLAMME[2]);
    p.set(x + lean, y - 4, FLAMME[1]);
    p.set(x + lean, y - 5, FLAMME[0]);
  } else {
    p.set(x, y - 2, FLAMME[f % 3 === 1 ? 1 : 2]);
    p.set(x + lean, y - 3, FLAMME[0]);
  }
}
/** Eine Talgkerze: ihr Fuß steht bei (x, y), h hoch, w breit */
export function kerze(p: Pix, x: number, y: number, h: number, w: number, f: number): void {
  x = Math.round(x);
  y = Math.round(y);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.set(x + i, y - j, TALG[clamp(3 - i - (j < 2 ? 1 : 0), 0, 3)]);
  // was herabgelaufen ist
  p.set(x - 1, y, TALG[1]);
  p.set(x + w, y, TALG[0]);
  for (let j = 0; j < h * 0.6; j++) p.set(x - 1, y - Math.floor(h * 0.3) - j, TALG[2]);
  flamme(p, x + (w >> 1), y - h, f, w > 2);
}
/** Eine Kette, senkrecht */
export function kette(p: Pix, x: number, y0: number, y1: number, R: Col[]): void {
  x = Math.round(x);
  for (let y = Math.round(y0); y < y1; y++) {
    const k = ((y % 7) + 7) % 7;
    if (k < 4) {
      p.set(x - 1, y, R[k === 0 ? 2 : 3]);
      p.set(x + 1, y, R[1]);
      if (k === 0 || k === 3) p.set(x, y, R[3]);
    } else p.set(x, y, R[k === 5 ? 4 : 2]);
  }
}
/** Ein Strick, zwei Punkte dick */
export function strick(p: Pix, x0: number, y0: number, x1: number, y1: number): void {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n,
      y = y0 + ((y1 - y0) * i) / n;
    p.set(x, y, LUMPEN[2][i % 3 === 0 ? 2 : 3]);
    p.set(x + 1, y, LUMPEN[2][i % 3 === 0 ? 0 : 1]);
  }
}
