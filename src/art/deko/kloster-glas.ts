// Die Fenster des Klosters in voller Feinheit: die Rosette mit dem Auge, die Lanzetten, das Chorfenster mit dem Heiligen ohne Gesicht, dazu
// Wimperg und Maßwerk. Glas sitzt Scherbe für Scherbe in Bleiruten; ein paar Scherben sind gesprungen oder fehlen, und vom Rahmen her hat es Ruß.
import { hex, type Col, type Pix } from '../../gfx/pix';
import { clamp } from '../../core/util';
import { GLASS, STONE } from '../kloster';
import { inArch } from '../tiles/common';
import { bruch, Meissel, rauschen, zellen } from '../tiles/fein/meissel';
import { abstand, ausschneiden, gewaende } from './masswerk';
import { cell, cloud, TAU, zig, type Deko } from './werkzeug';

const NACHT = hex('#05040a');
const BLEI = hex('#0d0b14');

/**
 * Eine Scherbe Glas: k = wie hell (0..3), `an` = Abstand zur nächsten Bleirute in Punkten, `id` = welche Scherbe. Jede hat ihren Ton, Schlieren und
 * Blasen; am Blei sitzt Schmutz. Manche fehlt: dahinter ist Nacht. `ganz` verhindert das.
 */
export function scherbe(x: number, y: number, G: Col[], k: number, an: number, id: number, ganz = false): Col {
  if (an < 0.8) return BLEI;
  const t = cell(id, 1, 0, 501);
  if (!ganz && t > 0.955) {
    // eingeschlagen: am Rand stehen noch Splitter
    const zack = 3.4 + 3 * cloud(x / 2.2, y / 2.2, 0, 502);
    if (an > zack - 2.6) return NACHT;
    return an > zack - 3.6 ? G[3] : G[1];
  }
  let v = k + (cell(id, 2, 0, 501) - 0.5) * 1.5 + (cloud(x / 5 + id, y / 14, 0, 503) - 0.5) * 1.1;
  if (an < 1.9) v -= 0.9;
  // Schmutz läuft von oben herunter, und wo die Scherbe gewölbt ist, sammelt sich das Licht
  if (cloud(x / 2, y / 11, 0, 504) > 0.74) v -= 0.8;
  if (cloud(x / 1.5, y / 1.5, 0, 505) > 0.88) v += 0.9;
  // ein Sprung quer durch
  if (t > 0.8 && Math.abs((x - y * (t - 0.86) * 9 + cloud(y / 3, id, 0, 506) * 5) % 23) < 0.6 && an > 1) return G[3];
  return G[clamp(Math.floor(v), 0, 3)];
}

/** Stein, der ein Fenster fasst: Profil aus dem Abstand zur Öffnung, dazu Verwitterung */
export function fassung(m: Meissel, d: Float32Array, frei: Uint8Array, seed: number, hoch: (x: number, y: number, q: number, i: number) => number = (_x, _y, q) => gewaende(q)): void {
  const korn = rauschen(seed, 26),
    flach = bruch(seed + 1, 9),
    fleck = rauschen(seed + 2, 7);
  m.alle((x, y, i) => {
    if (frei[i]) return void (m.h[i] = -5);
    m.h[i] = hoch(x, y, d[i], i) + (d[i] > 6 ? flach(x, y) * 0.22 : 0) - (korn(x, y) > 0.86 ? 1 : 0);
    m.ton[i] += fleck(x, y) > 0.68 ? 0.5 : fleck(x, y) < 0.34 ? -0.6 : 0;
  });
}

// ---------------------------------------------------------------- Rosette

/** Die Rosette über dem Portal: zwölf Blätter aus farbigem Glas um ein Auge, das den Hof sieht */
function rosette(): Pix {
  const N = 184,
    C = 46;
  type Ort = { r: number; a: number; s: number; off: number; edge: number };
  /** Lage in den Maßen des Steinmetzen: r bis 46, s = welches Blatt, off = seitlich seiner Mitte */
  const ort = (x: number, y: number): Ort => {
    const dx = x / 2 - C,
      dy = y / 2 - C,
      r = Math.hypot(dx, dy),
      a = (Math.atan2(dy, dx) + Math.PI + Math.PI / 12) % TAU,
      s = Math.floor((a / TAU) * 12),
      off = (a - ((s + 0.5) / 12) * TAU) * r;
    return { r, a, s, off, edge: (Math.PI / 12) * r - Math.abs(off) };
  };
  const blatt = (q: Ort): boolean => q.r > 16.6 && q.r < 41 && q.edge > 1.7 && (q.r <= 33.5 || Math.hypot(q.off, q.r - 33.5) < 6.8) && Math.abs(Math.hypot(q.off, q.r - 33.5) - 5) > 0.9;
  const lid = (x: number, y: number): number => 7.4 * (1 - ((x / 2 - C) / 12.5) ** 2) - Math.abs(y / 2 - C) + (cloud(x / 5, y / 7, 0, 511) - 0.5) * 0.7;
  const offen = (x: number, y: number): boolean => {
    const q = ort(x, y);
    return q.r > 45.6 || blatt(q) || q.r < 13;
  };
  const { frei, d } = abstand(N, N, offen, 9);
  const m = new Meissel([STONE], N, N);
  fassung(m, d, frei, 512, (x, y, q) => {
    const o = ort(x, y);
    // außen drei Wülste, darauf ein Kranz aus Perlen, sonst das Profil der Stege
    if (o.r > 41.2) {
      const t = (o.r - 41.2) * 2;
      const perle = Math.abs(zig(o.a * 24)) < 0.42 && t > 3 && t < 6.4;
      return t < 2.6 ? 2 + Math.sin((t / 2.6) * Math.PI) * 1.6 : t < 7 ? (perle ? 5.4 : 2.4) : 2.6 + Math.sin(((t - 7) / 2) * Math.PI) * 1.8;
    }
    if (o.r > 12.8 && o.r < 16.6) return 2 + Math.sin(((o.r - 12.8) / 3.8) * Math.PI) * 3.4;
    return gewaende(q, 3.2);
  });
  const o = m.bild({ ref: 3, base: 3.2 });
  const cols = ['m', 'v', 'c'];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x + 0.5,
      Y = y + 0.5,
      q = ort(X, Y);
    if (q.r > 45.6) {
      o.erase(x, y);
      continue;
    }
    if (blatt(q)) {
      const rr = Math.hypot(q.off, q.r - 33.5);
      if (rr < 4.1) {
        // ein Kreis aus Bernstein, in sechs Stücke geschnitten, in der Mitte ein siebtes
        const w = Math.atan2(q.off, q.r - 33.5) / (TAU / 6),
          n = Math.floor(w + 6);
        const an = rr < 1.7 ? (1.7 - rr) * 2 : Math.min((rr - 1.7) * 2, Math.min(w + 6 - n, n + 1 - w - 6) * rr * 2.1, (4.1 - rr) * 2);
        o.set(x, y, scherbe(X, Y, GLASS.a, 2.6 - rr * 0.35, an + 0.5, q.s * 31 + (rr < 1.7 ? 9 : n % 6), true));
      } else {
        // Ring um Ring; in der Mitte jedes Blatts eine Rute, außen gegeneinander versetzt
        const v = (q.r - 16.6) / 4.7,
          n = Math.floor(v),
          mitte = n > 1 ? Math.abs(q.off) * 2 + 0.4 : 9;
        const an = Math.min((v - n) * 9.4, (n + 1 - v) * 9.4, mitte, (q.edge - 1.7) * 2 + 0.9);
        o.set(x, y, scherbe(X, Y, GLASS[cols[q.s % 3]], 3.1 - (q.r - 15) * 0.085, an, q.s * 17 + n * 5 + (n > 1 && q.off > 0 ? 3 : 0)));
      }
    } else if (q.r < 13) {
      const dx = X / 2 - C,
        dy = Y / 2 - C,
        rr = Math.hypot(dx, dy),
        w = Math.atan2(dy, dx),
        l = lid(X, Y);
      if (l < 0) {
        // die Lider: Haut aus violettem Glas, in Falten gelegt
        const falte = Math.abs(zig(l * 0.42 + cloud(x / 6, y / 6, 0, 513) * 0.8));
        o.set(x, y, l > -0.7 ? BLEI : GLASS.v[falte > 0.82 || rr > 12.4 ? 0 : l > -2.6 ? 2 : 1]);
      } else if (rr < 2.2 * (1 - Math.abs(dx) * 0.16) || (Math.abs(dx) < 0.9 && Math.abs(dy) < 4.6 - Math.abs(dx) * 2)) o.set(x, y, NACHT);
      else if (rr < 6.6) {
        // Iris: Fasern, die zur Pupille laufen
        const faser = cloud((w + Math.PI) * 9, rr / 4, 0, 514);
        o.set(x, y, GLASS.a[clamp(Math.floor((rr < 3.2 ? 3.4 : rr < 5.4 ? 2.6 : 0.9) + (faser - 0.5) * 2.2), 0, 3)]);
      } else {
        // das Weiße: Adern laufen von den Winkeln zur Iris
        const ader = Math.abs(cloud(w * 2.4 + 9, rr / 3.4, 0, 515) - 0.5) < 0.035 + (rr - 6.6) * 0.012;
        o.set(x, y, GLASS.v[l < 0.9 ? 1 : ader ? 1 : cloud(x / 4, y / 4, 0, 516) > 0.66 ? 2 : 3]);
      }
    }
  }
  // ein Lichtpunkt sitzt oben links auf der Pupille
  for (const [x, y] of [[87, 86], [88, 86], [87, 87], [88, 85]]) o.set(x, y, GLASS.a[3]);
  return o;
}

// ---------------------------------------------------------------- Lanzetten

/** Lanzettfenster mit Rautenverglasung und einem Medaillon in der Mitte */
function lanzette(seed: number, A: string, B: string): Pix {
  const W = 60,
    H = 148;
  const im = (x: number, y: number, half: number): boolean => inArch(x / 2, y / 2, 15, half, 25);
  const offen = (x: number, y: number): boolean => !im(x, y, 14.6) || (im(x, y, 11.6) && y < H - 6 && Math.abs(x - 30) > 1.4);
  const { frei, d } = abstand(W, H, (x, y) => im(x, y, 11.6) && y < H - 6 && Math.abs(x - 30) > 1.4, 8);
  const m = new Meissel([STONE], W, H);
  fassung(m, d, frei, seed, (x, y, q) => {
    if (y > H - 6) return [3.4, 5.4, 5.8, 5.2, 3.6, 1][Math.floor(y - H + 6)] ?? 2;
    if (Math.abs(x - 30) < 2 && im(x, y, 10.4)) return x < 30 ? 2.6 : 1.4;
    return q < 2 ? 1.2 + q * 0.5 : q < 5 ? 3 + Math.sin(((q - 2) / 3) * Math.PI) * 1.8 : 3.4;
  });
  m.riss(4, 70, 1.4, 16, seed + 5, { tief: 2 });
  const o = m.bild({ ref: 3, base: 3.6 });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x + 0.5,
      Y = y + 0.5;
    if (!im(X, Y, 14.6)) o.erase(x, y);
    if (!offen(X, Y) || !im(X, Y, 11.6)) continue;
    // das Licht dahinter steht tief: unten heller
    const k = 0.9 + (Y / H) * 1.9;
    const rand = frei[y * W + x] && (!im(X - 1, Y, 11.6) || !im(X + 1, Y, 11.6)) ? 0 : 9;
    const r = Math.hypot(X - 30, (Y - 76) * 0.9);
    if (r < 21) {
      // Medaillon: acht Stücke um eine runde Mitte, ringsum ein Band
      const w = (Math.atan2(Y - 76, X - 30) / TAU) * 8 + 8,
        n = Math.floor(w);
      const teil = r < 7 ? 0 : r < 17 ? 1 : 2;
      const an = teil === 0 ? 7 - r : teil === 1 ? Math.min(r - 7, 17 - r, Math.min(w - n, n + 1 - w) * r * 0.78) : Math.min(r - 17, 21 - r);
      o.set(x, y, scherbe(X, Y, GLASS[teil === 2 ? A : B], k + (teil === 0 ? 1.4 : teil === 1 ? 0.5 : -0.6), Math.min(an, rand), seed * 7 + teil * 20 + (n % 8), teil !== 1));
      continue;
    }
    const u = (X + Y) / 14,
      v = (X - Y + 420) / 14,
      a = Math.floor(u),
      b = Math.floor(v);
    const an = Math.min(u - a, a + 1 - u, v - b, b + 1 - v) * 9.9;
    o.set(x, y, scherbe(X, Y, GLASS[A], k, Math.min(an, r - 21, rand), seed * 3 + a * 13 + b * 7));
  }
  return o;
}

// ---------------------------------------------------------------- Chorfenster

/** Das Fenster im Chor: drei Bahnen, in der mittleren der Heilige ohne Gesicht mit der brennenden Lampe */
function chorfenster(): Pix {
  const W = 256,
    H = 232;
  const BAHN: [number, number, number, string, string][] = [
    [44, 34, 88, 'c', 'v'],
    [128, 42, 68, 'v', 'm'],
    [212, 34, 88, 'c', 'v'],
  ];
  const bahn = (x: number, y: number, weg: number): number => BAHN.findIndex(([cx, half, ys]) => inArch(x, y, cx, half - weg, ys));
  const { frei, d } = abstand(W, H, (x, y) => y < H - 6 && bahn(x, y, 6.4) >= 0, 8);
  const m = new Meissel([STONE], W, H);
  fassung(m, d, frei, 531, (_x, y, q) => (y > H - 6 ? ([3.4, 5.4, 5.8, 5.2, 3.6, 1][Math.floor(y - H + 6)] ?? 2) : q < 2 ? 1.2 + q * 0.5 : q < 5.4 ? 3 + Math.sin(((q - 2) / 3.4) * Math.PI) * 1.9 : 3.2));
  const o = m.bild({ ref: 3, base: 3.6 });
  ausschneiden(o, (i) => bahn((i % W) + 0.5, Math.floor(i / W) + 0.5, 0) < 0);
  const netz = zellen(532, 9, 11);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (frei[y * W + x]) {
    const X = x + 0.5,
      Y = y + 0.5,
      n = bahn(X, Y, 6.4),
      [cx, half, ys, A, B] = BAHN[n];
    // innen Reihen aus Rechtecken, ringsum eine Borte aus schrägen Stücken
    const rim = !inArch(X, Y, cx, half - 14, ys + 4) || Y > H - 20;
    const k = 0.7 + (Y / H) * 1.3;
    if (rim) {
      const [a, b, id] = netz(X * 0.55 + n * 9, Y * 0.55);
      const innenRand = inArch(X, Y, cx, half - 13, ys + 4) && Y < H - 19;
      o.set(x, y, scherbe(X, Y, GLASS[B], k + 0.2, innenRand ? 0 : Math.min((b - a) * 7, 4), 900 + n * 200 + id));
      continue;
    }
    const u = X / 12,
      s = Math.floor(u),
      v = (Y + (s & 1 ? 8 : 0)) / 16,
      t = Math.floor(v);
    o.set(x, y, scherbe(X, Y, GLASS[A], k, Math.min((u - s) * 12, (s + 1 - u) * 12, (v - t) * 16, (t + 1 - v) * 16) + 0.3, n * 300 + s * 31 + t * 11));
  }
  // ---- der Heilige: Strahlenkranz, Kapuze, langes Gewand. Ruten trennen die Stücke, die Falten sind lange Streifen
  const male = (x: number, y: number, G: string, k: number, an: number, id: number): void => o.set(x, y, scherbe(x + 0.5, y + 0.5, GLASS[G], k, an, id, true));
  for (let y = 66; y < 218; y++) for (let x = 92; x < 166; x++) {
    const X = x + 0.5 - 128,
      Y = y + 0.5;
    const halo = Math.hypot(X, Y - 96);
    if (halo < 25) {
      const w = (Math.atan2(Y - 96, X) / TAU) * 20 + 20,
        n = Math.floor(w);
      male(x, y, 'a', halo > 21.4 ? 1.2 : n & 1 ? 2.9 : 1.7, Math.min(25 - halo, Math.abs(halo - 21.4), Math.min(w - n, n + 1 - w) * halo * 0.314) + 0.3, 2000 + (n % 20));
    }
    // Schultern fallen ab, das Gewand wird nach unten weit und ist am Saum zerfetzt
    const t = Y - 114,
      breit = t < 0 ? 0 : t < 14 ? 10 + Math.sqrt(t) * 2.4 : 19 + (t - 14) * 0.13;
    const saum = 214 - 7 * Math.abs(zig(X * 0.13)) - 4 * cloud(X / 3, 0, 0, 533);
    if (t > 0 && Math.abs(X) < breit && Y < saum) {
      const q = X / breit,
        s = (q + 1) * 4.5 + (cloud(Y / 30, 0, 0, 534) - 0.5) * 0.6,
        n = Math.floor(s);
      const an = Math.min((s - n) * breit * 0.22, (n + 1 - s) * breit * 0.22, breit - Math.abs(X), Math.abs(((Y + n * 17) % 46) - 23) + 0.4);
      male(x, y, 'm', 0.5 + (1 - Math.abs((s - n) * 2 - 1)) * 2.1 - Math.abs(q) * 0.5, an + 0.35, 2100 + n * 7 + Math.floor((Y + n * 17) / 46));
    }
    // die Kapuze ist leer
    const hood = Math.hypot(X / 14.4, (Y - 100) / (Y < 100 ? 21 : 17));
    if (hood < 1) male(x, y, 'm', hood > 0.84 ? 2.8 : hood > 0.74 ? 1.4 : 0.4, Math.min((1 - hood) * 16, 9) + (hood > 0.93 ? 0 : 0.5), 2200 + (X > 0 ? 1 : 0));
    if (Math.hypot(X / 9.2, (Y - 102) / 13) < 1) o.set(x, y, cloud(x / 3, y / 6, 0, 535) > 0.7 ? BLEI : NACHT);
  }
  // zwei kalte Funken, wo Augen wären
  for (const s of [-1, 1]) {
    const x = s < 0 ? 122 : 131;
    o.rect(x, 100, 3, 3, GLASS.c[2]);
    o.rect(x + (s < 0 ? 1 : 0), 101, 2, 2, GLASS.c[3]);
    o.set(x + (s < 0 ? -1 : 3), 101, GLASS.c[1]);
  }
  // ---- Ärmel und Knochenhände, dazwischen die Lampe
  for (let y = 134; y < 178; y++) for (let x = 98; x < 160; x++) {
    const X = Math.abs(x + 0.5 - 128),
      Y = y + 0.5;
    // Ärmel: vom Ellbogen schräg hinauf zur Lampe
    const l = (X - 12) / 14,
      mitte = 154 + l * 12;
    if (l > 0 && l < 1.2 && Math.abs(Y - mitte) < 5 + l * 4) male(x, y, 'm', 2.4 - Math.abs(Y - mitte) * 0.2, Math.min(5 + l * 4 - Math.abs(Y - mitte), (1.2 - l) * 14, l * 14), 2300 + (x < 128 ? 1 : 0));
    const r = Math.hypot(x + 0.5 - 128, Y - 148);
    if (r < 13.4) {
      const w = (Math.atan2(Y - 148, x + 0.5 - 128) / TAU) * 12 + 12,
        n = Math.floor(w);
      if (r > 10.6) male(x, y, 'a', 0.6, 13.4 - r, 2320);
      else o.set(x, y, r < 5.4 ? GLASS.a[3] : GLASS.a[clamp(Math.floor(3.4 - r * 0.14 - (Math.min(w - n, n + 1 - w) < 0.16 ? 1 : 0)), 0, 3)]);
    }
  }
  for (const s of [-1, 1]) for (let f = 0; f < 4; f++) {
    // Finger um die Lampe, Glied für Glied
    for (let k = 0; k < 9; k++) {
      const a = (s > 0 ? 0 : Math.PI) + s * (0.62 - f * 0.34) - s * k * 0.035;
      const r = 13.6 - k * 0.62;
      const x = 128 + Math.cos(a) * r,
        y = 148 + Math.sin(a) * r;
      o.rect(Math.round(x - 1), Math.round(y - 0.5), 2, 2, k % 4 === 3 ? GLASS.a[0] : GLASS.a[k > 5 ? 1 : 3]);
      o.set(Math.round(x - 1), Math.round(y + 1.5), BLEI);
    }
  }
  // ---- in den Seitenbahnen je ein Medaillon: links die Glocke, rechts der Schlüssel
  for (const [cx, kind] of [[44, 0], [212, 1]]) {
    for (let y = 110; y < 156; y++) for (let x = cx - 23; x < cx + 23; x++) {
      const X = x + 0.5 - cx,
        Y = y + 0.5 - 132,
        r = Math.hypot(X, Y);
      if (r > 21.6) continue;
      const w = (Math.atan2(Y, X) / TAU) * 10 + 10,
        n = Math.floor(w);
      male(x, y, 'v', r > 18 ? 1.9 : 1, Math.min(21.6 - r, Math.abs(r - 18), r > 18 ? 9 : Math.min(w - n, n + 1 - w) * r * 0.63) + 0.35, 2400 + kind * 40 + (n % 10));
      if (kind === 0) {
        // Glocke: Haube, Schlagring, Klöppel, und oben die Krone
        const t = (Y + 13) / 22;
        const half = t < 0 || t > 1 ? 0 : 7.4 * Math.sqrt(Math.min(1, t * 5)) + t * 2.4 + Math.max(0, t - 0.74) * 17;
        if (Math.abs(X) < half) male(x, y, 'a', 2.7 - (X / half) * 1.2 - (Math.abs(t - 0.66) < 0.05 ? 1.4 : 0), half - Math.abs(X), 2420);
        if (Math.hypot(X, Y - 11.4) < 2.6) male(x, y, 'a', 3, 9, 2421);
        if (Math.abs(Math.hypot(X, Y + 14) - 2.6) < 1) male(x, y, 'a', 1.6, 9, 2422);
      } else {
        // Schlüssel: der Griff ein Kleeblatt, der Bart gezähnt
        const griff = Math.min(Math.hypot(X, Y + 13), Math.hypot(X - 4.4, Y + 7.4), Math.hypot(X + 4.4, Y + 7.4));
        if (griff < 3.8 && griff > 1.5) male(x, y, 'a', 2.7 - X * 0.12, 3.8 - griff + 0.4, 2430);
        if (Math.abs(X) < 1.8 && Y > -6 && Y < 16) male(x, y, 'a', X < 0 ? 2.8 : 1.6, 9, 2431);
        if (X > 1 && X < 8.6 && Y > 6 && Y < 15 && !(X > 4 && (Math.abs(Y - 10.4) < 1.4 || (X > 6.6 && Y > 12.6)))) male(x, y, 'a', 2.4, 9, 2432);
      }
    }
  }
  return o;
}

// ---------------------------------------------------------------- Wimperg

/** Wimperg: der Ziergiebel über dem Portal, in seiner Mitte ein Vierpass mit neonfarbenem Rand */
function wimperg(): Pix {
  const W = 300,
    H = 76,
    C = W / 2,
    CY = 48;
  const halb = (y: number): number => 6 + (y / (H - 1)) * (W - 12) * 0.5;
  const vier = (x: number, y: number, r: number): number => r - Math.min(Math.hypot(x - C - 8, y - CY), Math.hypot(x - C + 8, y - CY), Math.hypot(x - C, y - CY - 8), Math.hypot(x - C, y - CY + 8));
  const m = new Meissel([STONE], W, H);
  const drin = new Uint8Array(W * H);
  const korn = rauschen(541, 26),
    flach = bruch(542, 9),
    fleck = rauschen(543, 7);
  m.alle((x, y, i) => {
    const e = halb(y) - Math.abs(x - C);
    // Krabben: Blattknospen, die aus der Schräge wachsen
    const X0 = Math.abs(x - C) - 6,
      q = X0 * 0.462 - y * 0.887,
      t = X0 * 0.887 + y * 0.462,
      k = ((t + 4) % 15) - 7.5;
    // ein Stiel, der sich zur Knospe einrollt
    const krabbe = t < 8 || y > H - 14 ? -1 : Math.max(3.5 - Math.hypot(q - 3.6, k), q < 4 ? 1.6 - Math.abs(k - 3 + q * 0.7) : -1);
    if (e <= 0 && krabbe <= 0) return;
    drin[i] = 1;
    let h: number;
    if (e <= 0) h = 2.4 + Math.sqrt(krabbe) * 2 - (Math.hypot(q - 3.2, k + 0.6) < 0.9 ? 2.6 : 0);
    else {
      const n = e * 0.45;
      // entlang der Schräge: Wulst, Kehle, Leiste, dann das Feld
      h = n < 3 ? 2.8 + Math.sin((n / 3) * Math.PI) * 2.6 : n < 4.2 ? 1.6 : n < 6 ? 4 : n < 7.4 ? 1.2 : 2.4 + flach(x, y) * 0.24;
      if (y > H - 9) h = [4.8, 6, 6.2, 5.6, 3.6, 3, 4.2, 3, 1][Math.floor(y - H + 9)];
      else if (n >= 7.4) {
        // Ranken im Feld: eine Welle, von der sich Blätter abrollen
        const X = Math.abs(x - C) - 30,
          mitte = 58 + 3.4 * Math.sin(X * 0.17) + X * 0.03;
        if (X > 0 && X < 74) {
          const st = Math.abs(y - mitte);
          if (st < 1.5) h += 2.4;
          const z = ((X % 18) + 18) % 18 - 9,
            up = Math.floor(X / 18) & 1 ? 1 : -1,
            s = Math.hypot(z, (y - mitte + up * -5) * 1.15);
          if (Math.abs(s - 3.8) < 1.2 && !(z < 0 && (y - mitte) * up > 5)) h += 2.2;
          else if (s < 1.5) h += 2.8;
        }
      }
    }
    if (korn(x, y) > 0.86) h -= 1;
    const v = vier(x, y, 13.4);
    if (v > 0) h = v < 3 ? 2.4 + Math.sin((v / 3) * Math.PI) * 3 : 0;
    m.h[i] = h;
    m.ton[i] = fleck(x, y) > 0.66 ? 0.5 : fleck(x, y) < 0.36 ? -0.6 : 0;
  });
  m.riss(92, 44, 0.9, 22, 544, { tief: 2.4 });
  m.riss(226, 52, 1.9, 18, 545, { tief: 2.4 });
  // ---- der Vierpass: kaltes Licht steht am Rand, die Mitte ist ein Kristall aus Scherben
  m.feld(C - 24, CY - 24, 48, 48, (x, y, i) => {
    const v = vier(x, y, 10.4);
    if (v <= 0) return;
    const r = Math.hypot(x - C, y - CY),
      w = (Math.atan2(y - CY, x - C) / TAU) * 8 + 8.5,
      n = Math.floor(w);
    m.fest[i] = r < 3.2 ? GLASS.c[3] : r < 7 ? GLASS.c[Math.min(w - n, n + 1 - w) * r < 0.5 ? 0 : 2] : v < 2.4 ? GLASS.c[v < 1.2 ? 1 : 2] : scherbe(x, y, GLASS.c, 0.7, Math.min(w - n, n + 1 - w) * r * 0.78, 2500 + (n % 8), true);
  });
  const o = m.bild({ ref: 3, base: 2.9 });
  return ausschneiden(o, (i) => !drin[i]);
}

// ---------------------------------------------------------------- Maßwerk des Kreuzgangs

/** Maßwerk im Bogen des Kreuzgangs: zwei Spitzbogen, dazwischen ein Vierpass; der Zapfen in der Mitte hängt frei */
function masswerk(): Pix {
  const W = 128,
    H = 56;
  /** offen: unter den Bogen, im Vierpass und in den Zwickeln daneben */
  const offen = (X: number, Y: number): boolean => {
    const x = X / 2,
      y = Y / 2,
      u = Math.abs(x - 32);
    if (y > 22 && u < 6 && u > (28 - y) * 0.6) return true;
    if (inArch(u, y, 16, 13.5, 24)) {
      // Nasen im Bogen: zwei Dornen, die nach innen zeigen
      const a = Math.abs(u - 16);
      if (Math.abs(y - 13.4 - (9.8 - a) * 0.5) < (a - 7) * 0.42 && a > 7) return false;
      return true;
    }
    if (Math.min(Math.hypot(u - 2.6, y - 8.5), Math.hypot(u, y - 5.9), Math.hypot(u, y - 11.1)) < 2.4) return true;
    return Math.hypot(u - 30, y - 8) < 1.8;
  };
  const { frei, d } = abstand(W, H, offen, 8);
  const m = new Meissel([STONE], W, H);
  fassung(m, d, frei, 551, (_x, _y, q) => gewaende(q, 2.6));
  m.profil(0, [3.2, 4.8, 5.2, 4.6, 3, 1.4], { ton: 0.3, seed: 552 });
  m.riss(26, 6, 1.7, 16, 553, { tief: 2 });
  m.riss(98, 8, 1.3, 14, 554, { tief: 2 });
  const o = m.bild({ ref: 3, base: 3, schatten: 0.7 });
  return ausschneiden(o, (i) => !!frei[i]);
}

export const klosterGlas: Deko = {
  kh_rosette: rosette,
  kh_lanz0: () => lanzette(21, 'v', 'a'),
  kh_lanz1: () => lanzette(22, 'c', 'm'),
  kh_lanz2: () => lanzette(23, 'm', 'c'),
  kh_chor: chorfenster,
  kh_wimperg: wimperg,
  kh_masswerk: masswerk,
};
