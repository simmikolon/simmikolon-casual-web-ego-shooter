// Was in der Glutkrypta hängt und krönt, in voller Feinheit: die Banner der Aschekönige, das Maßwerk in den Arkaden, der Zackenkranz über der
// Totenmaske – und der Kristall, der in jeder Arena über dem Altar schwebt. Stein ist hier ein Relief wie in den Kacheln (tiles/fein/meissel.ts).
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { HEAT } from '../tiles/common';
import { BRASS, KING, KING_WARM } from '../tiles/koenige';
import { bruch, Meissel, rauschen } from '../tiles/fein/meissel';
import { EIS, FLAMME } from './krypta-feuer';
import { cloud, zig, type Deko } from './werkzeug';

const OUT = hex('#0a0507');
const EISEN = ramp('#0c090b', '#1b1518', '#2f262a', '#483b3e', '#67565a', '#94807f');
const TUCH = ramp('#0e0407', '#1d070b', '#320c12', '#4d1217', '#6f1b1c', '#932c22');
const KOHLE = ramp('#070304', '#140a0a', '#241312');

// ---------------------------------------------------------------- Banner

/** Banner der Aschekönige: schwerer Stoff, darauf die Krone aus Messingfaden über einer Flamme aus Glut; der Saum brennt noch */
function banner(f: number): Pix {
  const W = 72,
    H = 176,
    ph = f * 1.571;
  const p = new Pix(W, H);
  /** so weit weht es zur Seite: oben gar nicht, unten am meisten */
  const weht = (y: number): number => Math.sin(((y - 8) / (H - 8)) * 5 - ph) * 4.2 * ((y - 8) / (H - 8));
  const falte = (x: number, y: number): number => Math.sin(x * 0.27 + (y / H) * 3.4 - ph) * 0.62 + 0.38 * Math.sin(x * 0.61 - (y / H) * 2 + ph * 2 + 1);
  /** untere Kante: in Streifen gerissen, die verschieden weit abgebrannt sind */
  const saum = (x: number): number => {
    const s = Math.floor((x - 8) / 9.4),
      u = ((x - 8) / 9.4) % 1;
    return 164 - 26 * cloud(s * 2.7 + 0.5, 1, 0, 401) - 9 * Math.abs(u - 0.5) - 5 * cloud(x / 1.7, 2, 0, 402);
  };
  const LOCH: [number, number, number][] = [[20, 124, 4.6], [50, 136, 3.4], [55, 62, 2.4], [16, 88, 2]];
  for (let y = 6; y < H; y++) for (let x = 8; x < W - 8; x++) {
    const e = saum(x),
      u = ((x - 8) / 9.4) % 1,
      s = Math.floor((x - 8) / 9.4);
    if (y > e || (u < 0.13 && s > 0 && y > e - 14 - 24 * cloud(s * 3.1 + 0.5, 7, 0, 403))) continue;
    let loch = 9;
    for (const [a, b, r] of LOCH) loch = Math.min(loch, Math.hypot(x + 0.5 - a, (y + 0.5 - b) * 0.8) - r + 2.2 * (cloud(x / 2, y / 2, 0, 404) - 0.5));
    if (loch < 0) continue;
    const X = x + weht(y);
    const brand = Math.min(e - y, loch * 3);
    let q = 2.6 + falte(x, y) * 1.7 - (y < 14 ? 1.2 : 0);
    // Webe: feine Rippen quer, Flecken, die alt sind
    if (y & 1 && cloud(x / 1.3, y / 3, 0, 405) > 0.55) q -= 0.5;
    const fleck = cloud(x / 9, y / 12, 0, 406) + Math.max(0, y - 90) / 190;
    if (fleck > 0.78) q -= 1;
    let c: Col = TUCH[clamp(Math.round(q), 0, 5)];
    // ---- Borte: gestickte Kette zwischen zwei Schnüren
    const r = Math.min(x - 8, W - 9 - x);
    if (r < 6) {
      const k = Math.abs(((y % 8) + 8) % 8 - 3.5);
      const faden = r === 0 || r === 5 ? 2 : Math.abs(k - Math.abs(r - 2.5) * 1.1) < 1 ? 3 : -1;
      if (faden >= 0 && cloud(x / 2, y / 3, 0, 407) > 0.2) c = BRASS[clamp(Math.round(faden + falte(x, y) * 0.9 - (fleck > 0.78 ? 1 : 0)), 0, 4)];
    }
    // ---- angesengt, verkohlt, und an der Kante frisst sich die Glut weiter
    if (brand < 11 + 5 * cloud(x / 4, y / 4, 0, 408)) c = KOHLE[clamp(Math.round(1.2 + falte(x, y)), 0, 2)];
    if (brand < 2.4) {
      const g = cloud(x / 2.2, y / 2.2 + f * 1.7, 0, 409);
      if (g > 0.4) c = HEAT[g > 0.72 ? 3 : g > 0.55 ? 2 : 1];
    }
    p.set(X, y, c);
  }
  // was aufgestickt ist, geht mit den Falten
  const stich = (x: number, y: number, c: Col): void => {
    const X = Math.round(x + weht(y));
    if (p.has(X, y)) p.set(X, y, c);
  };
  // ---- Krone: Reif mit Steinen, fünf Zacken, jede mit einer Kugel; Stich neben Stich
  for (let y = 30; y < 58; y++) for (let x = 16; x < 56; x++) {
    const u = (x + 0.5 - 36) / 20;
    if (Math.abs(u) > 0.96) continue;
    const reif = 57 - 3 * (1 - u * u);
    const k = Math.abs(((u + 1) * 2.5) % 1 - 0.5) * 2;
    const zacke = 48 - (1 - k) * 15 * (1 - Math.abs(u) * 0.3);
    const oben = y > zacke && y < reif - 6,
      band = y >= reif - 6 && y < reif;
    if (!oben && !band) continue;
    const rand = y < zacke + 1.6 || y > reif - 1.6 || (band && y < reif - 4.6);
    const g = 2.7 + (rand ? 1 : -0.4) + falte(x, y) * 0.9 + (((x + y) & 3) === 0 ? -0.8 : 0);
    stich(x, y, cloud(x / 3, y / 3, 0, 410) > 0.8 ? TUCH[1] : BRASS[clamp(Math.round(g), 0, 4)]);
  }
  for (const [x, i] of [[24, 0], [36, 1], [48, 0]]) for (let j = -2; j <= 1; j++) for (let k = -2; k <= 1; k++) if (Math.abs(j + 0.5) + Math.abs(k + 0.5) < 2.6) stich(x + k, 53 - (x === 36 ? 0 : 1) + j, (i ? EIS : FLAMME)[j + k < -1 ? 3 : 2]);
  // ---- Flamme: drei Zungen aus glühendem Faden, zwischen den Fäden sieht man das Tuch
  for (let y = 66; y < 122; y++) for (let x = 16; x < 56; x++) {
    const t = (121.5 - y) / 55;
    const zunge = (c: number, r: number, top: number, s: number): number => {
      const v = t / top;
      return v >= 1 ? -1 : 1 - Math.abs(x + 0.5 - c - Math.sin(v * 5.4 + s) * 3.4 * v) / (r * Math.sin(v * 2.55 + 0.16) * (1 - v * 0.42) + 0.01);
    };
    const v = Math.max(zunge(36, 13.4, 1, 0), zunge(27, 7, 0.6, 2.2), zunge(45, 7, 0.7, 4.4));
    if (v <= 0) continue;
    const faden = (x + Math.floor(t * 14)) % 4 === 0 && v < 0.7;
    const heiss = v * 3.4 + (1 - t) * 1.1 + (cloud(x / 3, y / 5 + f * 2.3, 0, 411) - 0.5) * 1.3;
    stich(x, y, faden ? KOHLE[1] : HEAT[clamp(Math.floor(heiss), 0, 4)]);
  }
  // ---- Stange: geschmiedet, das Tuch hängt an Ringen; an den Enden Köpfe aus Messing
  for (let y = 1; y < 7; y++) for (let x = 3; x < W - 3; x++) p.set(x, y, EISEN[clamp([4, 5, 3, 2, 1, 0][y - 1] + (cloud(x / 3, y, 0, 412) > 0.66 ? -1 : 0), 0, 5)]);
  for (let x = 12; x < W - 8; x += 8) for (let y = 0; y < 9; y++) for (let k = 0; k < 3; k++) if (k !== 1 || y < 1 || y > 7) p.set(x + k, y, BRASS[k ? 1 : 3]);
  for (const cx of [4, W - 5]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
    const d = Math.hypot(x, y);
    if (d < 4.3) p.set(cx + x, 4 + y, BRASS[clamp(Math.round(2.4 - (x + y) * 0.42 - (Math.abs(x) + Math.abs(y) < 2 ? -0.6 : 0)), 0, 4)]);
  }
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Maßwerk

/** Abstand (bis R Punkte) jedes Punkts zur nächsten Öffnung */
function abstand(w: number, h: number, offen: (x: number, y: number) => boolean, R: number): { frei: Uint8Array; d: Float32Array; nach: Float32Array } {
  const frei = new Uint8Array(w * h),
    d = new Float32Array(w * h).fill(R + 1),
    /** liegt die nächste Öffnung darunter (> 0) oder darüber? */
    nach = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) frei[y * w + x] = offen(x + 0.5, y + 0.5) ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (frei[y * w + x]) continue;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const X = x + i,
        Y = y + j;
      if (X < 0 || Y < 0 || X >= w || Y >= h || !frei[Y * w + X]) continue;
      const q = Math.hypot(i, j);
      if (q < d[y * w + x]) (d[y * w + x] = q), (nach[y * w + x] = j / q);
    }
  }
  return { frei, d, nach };
}

/** Maßwerk eines Bogens von `cells` Schritten: ein flacher Spitzbogen mit Nasen, in den Zwickeln Vierpässe und Fischblasen; von unten strahlt es die Glut an */
function masswerk(cells: number, seed: number): Pix {
  const w = cells * 64,
    h = 60,
    C = cells * 16;
  // gerechnet wird im Raster von 32 Punkten je Schritt, wie der Bogen darunter gebaut ist
  const offen = (X: number, Y: number): boolean => {
    const x = X / 2,
      y = Y / 2,
      u = Math.abs(x - C);
    // Schlussstein: ein Keil, der in die Öffnung ragt
    if (u < 3.4 - Math.max(0, y - 5) * 0.5 && y < 10.6) return false;
    if (u < C - 5 && y > 5 + (u / (C - 5)) ** 2 * 25 - Math.max(0, 3 - u) * 0.9) {
      // zwei Nasen je Seite, spitz wie Dornen
      for (const [k, r] of [[0.62, 2.7], [0.34, 1.9]]) {
        const a = (C - 5) * k,
          b = 5 + k * k * 25;
        if (Math.hypot(u - a, y - b - 0.4) < r || (Math.abs(u - a + (y - b) * 0.2) < (r + 2 - (y - b)) * 0.62 && y - b < r + 2)) return false;
      }
      return true;
    }
    // Vierpass im großen Zwickel, daneben eine Fischblase
    const a = u - (C - 8),
      b = y - 9.4;
    for (const [i, j] of [[1.7, 0], [-1.7, 0], [0, 1.7], [0, -1.7]]) if (Math.hypot(a - i, b - j) < 1.75) return true;
    const t = (u - (C - 24.5)) / 9.5;
    return t > 0 && t < 1 && Math.abs(y - 6.2 - t * 1.4 + Math.sin(t * 3) * 0.7) < 1.9 * Math.sin(Math.PI * t ** 1.6) ** 0.8;
  };
  const { frei, d, nach } = abstand(w, h, offen, 8);
  const m = new Meissel([KING, KING_WARM], w, h);
  const flach = bruch(seed, 9),
    korn = rauschen(seed + 1, 24),
    fleck = rauschen(seed + 2, 6);
  m.alle((x, y, i) => {
    if (frei[i]) return void (m.h[i] = -6);
    const q = d[i];
    // Profil von der Öffnung her: Kante, Kehle, Rundstab, Fläche
    let H = q < 1.6 ? 1.6 + q : q < 3 ? 1.8 : q < 6 ? 2.6 + Math.sqrt(Math.max(0, 2.4 - (q - 4.5) ** 2)) * 1.5 : 2.4 + flach(x, y) * 0.24;
    // Fugen zwischen den Werkstücken, zum Bogen hin
    const u = Math.abs(x - C * 2);
    const f = (u + (y - 14) * 0.5) % 32;
    if (y > 9 && f < 1.1) H -= 1.8;
    if (korn(x, y) > 0.86) H -= 1.1;
    m.h[i] = H;
    m.ton[i] = (cloud(Math.floor((u + (y - 14) * 0.5) / 32) * 2.7 + (x < C * 2 ? 9 : 0) + 0.5, seed, 0, 421) - 0.5) + (fleck(x, y) < 0.36 ? -0.6 : 0) - 0.1;
    // Glut von unten: Unterseiten sind warm, je näher an der Öffnung, desto mehr
    if (nach[i] > 0.35 && q < 4.6) (m.stoff[i] = 1), (m.ton[i] = 0.7 - q * 0.4 + (cloud(x / 9, y / 7, 0, 422) - 0.5) * 1.6);
  });
  // die Deckleiste, die am Gewölbe sitzt
  m.profil(0, [3.4, 4.6, 5, 4.6, 3.4, 1.4], { ton: 0.5, stoff: 0, seed: seed + 3 });
  const rng = mulberry32(seed);
  for (let k = 0; k < cells; k++) m.riss((k + 0.3 + rng() * 0.4) * 64, 8, 1.2 + rng() * 0.8, 12 + rng() * 14, seed + 5 + k, { ast: 0.06 });
  const o = m.bild({ schatten: 0.7 });
  for (let i = 0; i < w * h; i++) if (frei[i]) o.erase(i % w, Math.floor(i / w));
  return o;
}

// ---------------------------------------------------------------- Zackenkranz

/** Der Zackenkranz: die Krone der Totenmaske, wo sie über die Mauer hinausragt; in der Mitte bleibt Platz für den Mond */
function krone(): Pix {
  const W = 768,
    H = 184,
    C = W / 2;
  const HOCH = [32, 60, 94, 122, 142, 120, 80];
  const m = new Meissel([KING, KING_WARM, BRASS], W, H);
  const drin = new Uint8Array(W * H);
  const flach = bruch(431, 9),
    korn = rauschen(432, 24),
    fleck = rauschen(433, 6);
  const zacken: { x: number; h: number; k: number; lehnt: number; bruch: number }[] = [];
  for (let k = -6; k <= 6; k++) {
    const a = Math.abs(k),
      s = Math.sign(k);
    // die äußerste links ist abgebrochen, einer rechts fehlt die Spitze
    zacken.push({ x: C + k * 48, h: HOCH[a] + 12, k, lehnt: s * a * 1.6, bruch: k === -6 ? 0.62 : k === 3 ? 0.86 : k === -2 ? 0.93 : 9 });
  }
  for (const z of zacken) m.feld(z.x - 26, H - z.h - 2, 52 + Math.abs(z.lehnt), z.h + 2, (x, y, i) => {
    if (x < 0 || x >= W || y < 0) return;
    const t = (H - y) / z.h;
    if (t >= 1) return;
    const cx = z.x + z.lehnt * t;
    // unten breit, nach oben geschwungen und spitz; die Kanten sind schartig
    const half = 23 * (1 - t) ** 0.66 * (1 - 0.12 * Math.sin(t * Math.PI)) - 1.7 * Math.max(0, cloud(x / 3 + z.k * 7, y / 6, 0, 434) - 0.55) * 4;
    const u = x - cx;
    if (t > z.bruch + (cloud(x / 4, z.k * 3 + 20, 0, 435) - 0.5) * 0.16 || Math.abs(u) > half || half < 0.7) return;
    drin[i] = 1;
    const q = Math.abs(u) / half;
    // ein Grat in der Mitte, zu beiden Seiten eine Hohlkehle, außen eine Leiste
    let h = 3 + (1 - q) * 9 - (q > 0.34 && q < 0.7 ? 1.7 * Math.sin(((q - 0.34) / 0.36) * Math.PI) : 0) + (q > 0.84 ? 1 : 0);
    if (Math.abs(u) < 1.1 && t < 0.93) h += 1.2;
    h += flach(x, y) * 0.3;
    if (korn(x, y) > 0.86) h -= 1.2;
    m.h[i] = h;
    m.ton[i] = 0.1 + (fleck(x, y) > 0.64 ? 0.5 : fleck(x, y) < 0.36 ? -0.6 : 0) + (cloud(z.k * 2.3 + 20.5, 1, 0, 436) - 0.5) * 0.8;
    // vom Feuer der Augen fällt Glutschein auf die Füße der Zacken, vor allem auf die Schattenseite
    const warm = (H - y) / 44 + (cloud(x / 6, y / 7, 0, 437) - 0.5) * 0.7;
    if (warm < 0.55 && (u > 0 || warm < 0.3)) (m.stoff[i] = 1), (m.ton[i] = 0.5 - warm * 1.6);
  });
  for (const z of zacken) {
    m.riss(z.x + (z.k % 2 ? 7 : -8), H - z.h * 0.68, 1.3 + (z.k % 3) * 0.24, z.h * 0.42, 440 + z.k, { tief: 2.6, ast: 0.08 });
    // zwei Reifen um den Fuß
    for (const y0 of [H - 16, H - 9]) m.feld(z.x - 24, y0, 48, 4, (x, _y, i) => {
      if (!drin[i]) return;
      m.h[i] += 2.6;
      if (Math.abs(((x - z.x + 48) % 8) - 4) < 1) m.h[i] += 1.4;
    });
  }
  // ---- Steine auf halber Höhe, in Messing gefasst
  const steine = zacken.filter((z) => z.k).map((z) => ({ x: z.x + z.lehnt * 0.45, y: H - (z.h - 12) * 0.45, F: z.k & 1 ? EIS : FLAMME }));
  for (const s of steine) m.feld(s.x - 9, s.y - 12, 18, 24, (x, y, i) => {
    const d = Math.hypot((x - s.x) / 7.6, (y - s.y) / 10);
    if (d > 1) return;
    m.stoff[i] = 2;
    m.ton[i] = 0.2;
    m.h[i] = 13 + 2 * Math.sqrt(1 - d * d) - (Math.abs(zig(Math.atan2(y - s.y, x - s.x) * 2.55)) > 0.8 ? 1.4 : 0);
  });
  // was an den Rändern lose abgebröckelt ist, fliegt nicht in der Luft
  for (let y = 0; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    if (drin[i] && !drin[i + W] && !drin[i + W - 1] && !drin[i + W + 1]) for (let k = i; k >= 0 && drin[k]; k -= W) drin[k] = 0;
  }
  const o = m.bild({ ref: 8, base: 3.1, k: 0.85, schatten: 0.4 });
  for (const s of steine) for (let y = -8; y <= 8; y++) for (let x = -6; x <= 6; x++) {
    const X = Math.floor(s.x) + x,
      Y = Math.floor(s.y) + y,
      d = Math.hypot((X + 0.5 - s.x) / 5, (Y + 0.5 - s.y) / 7.2);
    if (d > 1) continue;
    // geschliffen: oben links blitzt er, unten glimmt das Licht hindurch
    const l = -(X + 0.5 - s.x) / 5 - (Y + 0.5 - s.y) / 7.2;
    o.set(X, Y, d > 0.86 ? s.F[0] : l > 0.75 ? s.F[4] : l > 0.2 ? s.F[3] : l > -0.5 ? s.F[2] : l > -0.9 ? s.F[1] : s.F[2]);
  }
  for (let i = 0; i < W * H; i++) if (!drin[i]) {
    const x = i % W,
      y = Math.floor(i / W);
    if (!steine.some((s) => Math.hypot((x + 0.5 - s.x) / 7.6, (y + 0.5 - s.y) / 10) <= 1)) o.erase(x, y);
  }
  o.outline(OUT);
  return o;
}

// ---------------------------------------------------------------- der Kristall über dem Altar

const VEIL = ['#17062f', '#2b0f60', '#43208f', '#6335bd', '#8a58e0', '#b48af6', '#f4e6ff'].map(emi);

/** Ein violetter Kristall, oben stumpf, unten lang und spitz, sechs Flächen; tief in ihm pulsiert ein Kern, Sprünge laufen hindurch */
function kristall(f: number): Pix {
  const W = 32,
    H = 72;
  const p = new Pix(W, H);
  const mitte = 24,
    halb = (y: number): number => (y < mitte ? 1 + 11.6 * ((y - 2) / (mitte - 2)) ** 0.9 : 12.6 * (1 - (y - mitte) / 46.4) ** 0.94);
  for (let y = 2; y < 70; y++) {
    const h = halb(y + 0.5);
    // die beiden Kanten, die über die Vorderseite laufen, und die Schulter, die nach außen ansteigt
    const k0 = Math.round(16 - h * 0.44),
      k1 = Math.round(16 + h * 0.36);
    for (let x = 2; x < 30; x++) {
      const u = (x + 0.5 - 16) / h;
      if (Math.abs(u) > 1) continue;
      const schulter = x < k0 ? mitte - 4 + (x - 3) * 0.6 : x < k1 ? mitte : mitte - Math.round((x - k1) * 0.6);
      const oben = y < schulter,
        flaeche = x < k0 ? 0 : x < k1 ? 1 : 2;
      let l = oben ? [4.4, 3.4, 1.6][flaeche] : [3.4, 2.4, 0.8][flaeche] - (y - mitte) / 60;
      // Schlieren im Stein, jede Fläche für sich
      const n = cloud(x / 3 + flaeche * 9, y / 11 + flaeche * 5 + (oben ? 7 : 0), 0, 451);
      l += n > 0.68 ? 0.8 : n < 0.32 ? -0.8 : 0;
      // der Kern, tief im Leib: er schlägt
      const k = 1 - Math.hypot((x + 0.5 - 16) / 6, (y - 34) / (f ? 17 : 13));
      if (k > 0) l += k * (f ? 3.4 : 2.4);
      // Kanten fangen das Licht, die im Schatten nur wenig
      if (x === k0 || (y === schulter && flaeche < 2)) l = Math.max(l, 4.8);
      else if (x === k1 || y === schulter) l += 1.2;
      // zwei Sprünge, die nicht über die Kanten gehen
      for (const [x0, y0, dx, L] of [[12, 40, 0.55, 14], [17, 12, -0.3, 9]]) if (y >= y0 && y < y0 + L && x === Math.round(x0 + (y - y0) * dx + Math.sin(y * 1.3) * 0.8)) l = l > 2.6 ? l - 1.8 : l + 1.4;
      p.set(x, y, VEIL[clamp(Math.round(l), 0, 5)]);
    }
  }
  // Funkeln: ein Stern, der wandert, und zwei kleine
  const stern = (cx: number, cy: number, r: number): void => {
    for (let k = -r; k <= r; k++) for (const [x, y] of [[k, 0], [0, k]]) if (p.has(cx + x, cy + y)) p.set(cx + x, cy + y, VEIL[Math.abs(k) < r ? 6 : 5]);
  };
  if (f) stern(11, 17, 3), stern(19, 47, 1);
  else stern(13, 33, 2), stern(18, 9, 1);
  p.outline(VEIL[0]);
  return p;
}

export const kryptaZier: Deko = {
  ...Object.fromEntries([0, 1, 2, 3].map((f) => ['kr_banner' + f, () => banner(f)])),
  kr_bogen3: () => masswerk(3, 460),
  kr_bogen4: () => masswerk(4, 470),
  kr_krone: krone,
  crystal0: () => kristall(0),
  crystal1: () => kristall(1),
};
