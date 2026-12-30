// Was auf der Glut lebt: Blasen, die sich aufwölben und platzen, die Ringe danach, Lohen, die aus den Rissen schlagen, die Gischt am Fuß eines
// Glutfalls – und was in ihr treibt: Schlacke, Gebein, und Seelen, die noch einmal hochkommen. Wann und wo, bestimmt game/mechanics/glut.ts.
// Die Seelen sind schwarz verkohlt mit glühenden Rissen: auf der hellen Glut liest man sie als Umriss.
import { Pix, ramp, type Col } from '../../gfx/pix';
import { clamp } from '../../core/util';
import { HEAT as GLUEHEND } from '../tiles/common';
import { hitze } from './feuer';
import { Gebein } from './gebein';
import { Bildwerk, cell, cloud, crack, plate, rot, type Deko, type Skin, type V3 } from './werkzeug';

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

// ---------------------------------------------------------------- Stoffe der Glut

/** Licht, das von unten aus der Glut kommt: so färbt es, was dicht darüber steht */
const GLIMM = ramp('#1a0604', '#35100a', '#571c0c', '#7f2d10', '#a94516', '#cf6a24');
/** verbrannter Knochen: außen Kohle, wo sie abplatzte grau und braun */
const BRAND = ramp('#0a0605', '#20130e', '#3e271c', '#654433', '#926850', '#bd9276');

/**
 * Schollen: Der Raum zerfällt in unregelmäßige Platten. d = Abstand zur nächsten Naht (0 = auf ihr), id = welche Platte (0..1).
 * Anders als Flecken aus Rauschen haben sie Kanten und Ecken – so reißt Haut, die auf Flüssigem erkaltet. flach = in der Ebene (z = welche).
 */
function schollen(x: number, y: number, z: number, seed: number, flach = false): { d: number; id: number } {
  const X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z);
  let a = 9,
    b = 9,
    id = 0;
  const tiefe = flach ? 0 : 1;
  for (let k = -tiefe; k <= tiefe; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const dx = X + i + 0.12 + 0.76 * cell(X + i, Y + j, Z + k, seed) - x,
      dy = Y + j + 0.12 + 0.76 * cell(X + i, Y + j, Z + k, seed + 1) - y,
      dz = flach ? 0 : Z + k + 0.12 + 0.76 * cell(X + i, Y + j, Z + k, seed + 2) - z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < a) (b = a), (a = d), (id = cell(X + i, Y + j, Z + k, seed + 3));
    else if (d < b) b = d;
  }
  return { d: b - a, id };
}

/**
 * Erkaltete Haut an einer Stelle: Platten mit Wülsten wie gestautes Tuch, dazwischen die Naht, die glüht. l = Licht (0..1), offen = wie weit die
 * Nähte klaffen (0..1), heiss = Stufe der Naht. Gibt null, wo keine Haut mehr ist, sondern die nackte Glut.
 */
function haut(x: number, y: number, z: number, seed: number, l: number, offen: number, heiss: number, flach = false): Col | null {
  const wx = x + 0.5 * cloud(x * 1.7, y * 1.7, z * 1.7, seed + 7),
    wy = y + 0.5 * cloud(x * 1.7 + 9, y * 1.7, z * 1.7, seed + 7);
  const { d, id } = schollen(wx, wy, z, seed, flach);
  const b = 0.07 + offen * 0.5;
  if (d < b) return d > b - 0.09 && offen > 0.12 ? HEAT[1] : offen > 0.3 ? null : HEAT[clamp(heiss - (d > b * 0.5 ? 2 : 0), 0, 6)];
  if (d < b + 0.1) return HEAT[0];
  // Wülste quer über die Platte, an der Kante eine Lippe, die Licht fängt
  const falte = Math.sin((wx * (id - 0.5) + wy * (1.2 - id)) * 15 + id * 20 + 2 * cloud(wx * 2, wy * 2, z, seed + 8));
  const q = l + (id - 0.5) * 0.22 + (falte > 0.55 ? 0.13 : falte < -0.6 ? -0.15 : 0) + (d < b + 0.2 ? 0.14 : 0);
  return HAUT[clamp(Math.round(q * 5), 0, 5)];
}

/** Ein Tropfen im Flug: vorn rund und heiß, dahinter ein Schweif; (vx, vy) = wohin er fliegt, s = Halbmesser */
function tropfen(p: Pix, x: number, y: number, vx: number, vy: number, s: number, heiss = 5): void {
  const v = Math.hypot(vx, vy) || 1,
    n = Math.round(s * 2.6 + v * 0.5);
  for (const kern of [false, true]) for (let i = n; i >= 0; i--) {
    const t = i / (n + 1),
      r = s * (1 - t) ** 0.8 - (kern ? 0.75 : 0);
    if (r < 0.3 && !(i === 0 && !kern)) continue;
    const X = x - (vx / v) * i,
      Y = y - (vy / v) * i;
    for (let b = Math.floor(Y - r); b <= Y + r; b++) for (let a = Math.floor(X - r); a <= X + r; a++) {
      const dx = a + 0.5 - X,
        dy = b + 0.5 - Y;
      if (Math.hypot(dx, dy) > Math.max(0.6, r)) continue;
      p.set(a, b, HEAT[clamp(kern ? heiss - Math.round(t * 2.4) + (dx + dy < -r * 0.5 && t < 0.2 ? 1 : 0) : heiss - 3 - Math.round(t * 1.4), 0, 6)]);
    }
  }
}

/** Eine kleine Kugel zäher Glut, die aus der Fläche quillt: Glanz oben links, unten rechts ein dunkler Saum */
function perle(p: Pix, x: number, y: number, r: number, heiss = 4): void {
  for (let b = Math.floor(y - r); b <= y + r; b++) for (let a = Math.floor(x - r); a <= x + r; a++) {
    const u = (a + 0.5 - x) / r,
      v = (b + 0.5 - y) / r,
      d = Math.hypot(u, v);
    if (d > 1) continue;
    const l = -u * 0.55 - v * 0.75 + Math.sqrt(1 - d * d) * 0.5;
    p.set(a, b, HEAT[clamp(l > 0.86 ? heiss + 2 : l > 0.5 ? heiss + 1 : l > 0.02 ? heiss : l > -0.4 ? heiss - 1 : heiss - 3, 0, 6)]);
  }
}

/** Ein Buckel im Kochenden: oben dunkle, schon ziehende Haut, unten blickt man in die Hitze; heiss = Stufe an seinem Fuß */
function quell(p: Pix, x: number, y: number, r: number, heiss: number, seed: number): void {
  for (let b = Math.floor(y - r); b <= y + r; b++) for (let a = Math.floor(x - r * 1.2); a <= x + r * 1.2; a++) {
    const u = (a + 0.5 - x) / (r * 1.15),
      v = (b + 0.5 - y) / r,
      d = Math.hypot(u, v);
    if (d > 1) continue;
    const q = heiss + v * 1.1 - (d > 0.8 ? (u + v > 0 ? 1.4 : -0.5) : 0) - u * 0.5 - (cloud(a / 2.2, b / 1.6, seed, 746) > 0.62 ? 1 : 0);
    const kalt = v < -0.1 && d < 0.8 && cloud(a / 2.6, b / 1.8, seed, 747) > 0.6;
    p.set(a, b, kalt ? HAUT[u + v < -0.6 ? 4 : 2] : HEAT[clamp(Math.round(q), 0, 5)]);
  }
}

// ---------------------------------------------------------------- Blasen

/** so weit ist die Fläche verkürzt, auf der eine Blase sitzt: ihr Fuß ist eine flache Ellipse */
const FLACH = 0.2;

/**
 * Blase, r = Halbmesser in Bildpunkten. Erst hebt sie die Haut an, dann reißt die in Schollen, die auf der gespannten Glut auseinandertreiben,
 * zuletzt ist sie fast nur noch Licht – und platzt: der Kragen steht, klappt nach außen und sinkt zurück.
 */
function blase(r: number, f: number): Pix {
  const W = Math.round(r * 3.4) | 1,
    H = Math.round(r * 2.7);
  const p = new Pix(W, H);
  const cx = W / 2,
    tief = Math.max(1.5, r * FLACH),
    fuss = H - 1 - tief * 1.5;
  const seed = 700 + Math.round(r),
    k = r > 15 ? 2.3 : r > 9 ? 1.75 : 1.35;
  // was am Fuß hochgezogen wird: ein Kragen aus zäher Glut, vorn dicker als hinten
  const saum = (R: number, wild: number): void => {
    for (let y = Math.floor(fuss - tief * 1.7); y < H; y++) for (let x = 0; x < W; x++) {
      const u = (x + 0.5 - cx) / R,
        v = (y + 0.5 - fuss) / tief;
      const d = Math.hypot(u / 1.2, v / 1.5) + (cloud(x / 2.6, y / 1.6, f * 0.7, seed + 40) - 0.5) * wild;
      if (d > 1 || (Math.hypot(u, v) < 0.8 && v < 0)) continue;
      p.set(x, y, HEAT[clamp(Math.round(5.6 - d * 3.6 + (v < -0.3 ? -1 : 0)), 1, 5)]);
    }
  };
  const auf = [0.34, 0.58, 0.8, 0.96, 1.08][f];
  if (auf !== undefined) {
    const R = r * (0.7 + 0.3 * auf),
      hoch = r * 1.32 * auf;
    saum(R, 0.36);
    // die Schollen bleiben von Bild zu Bild dieselben, nur die Nähte gehen auf
    const offen = [0.03, 0.1, 0.24, 0.42, 0.62][f];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = (x + 0.5 - cx) / R,
        dy = fuss - y - 0.5,
        v = dy > 0 ? dy / hoch : dy / tief;
      const eng = u * (1 + 0.1 * Math.max(0, v) ** 2 - 0.05 * Math.sin(Math.PI * clamp(v, 0, 1)));
      const d = eng * eng + v * v;
      if (d > 1) continue;
      const nz = Math.sqrt(1 - d),
        h = dy > 0 ? v : v * FLACH;
      const l = 0.2 + 0.46 * h - 0.4 * u + 0.12 * nz;
      const c = haut(u * k + 5, h * k + 3, nz * k, seed, l, offen + (h > 0.75 ? 0.08 * f : 0), 4);
      if (c !== null) {
        p.set(x, y, c);
        continue;
      }
      // die gespannte Glut: am Umriss dunkel, oben dünn und hell; Schlieren laufen an ihr herab
      const s = cloud((u * R) / (r > 9 ? 2.6 : 1.8) + 20, (h * hoch) / (r > 9 ? 8 : 5) + f * 0.3, 0, seed + 10);
      const q = 1.1 + nz * 1.8 + auf * 0.7 + Math.max(0, h - 0.62) * 2.2 + Math.max(0, 0.2 - h) * 3 - (s > 0.62 ? 1 : s < 0.34 ? -0.7 : 0) + (u - h * 0.2 > 0.42 ? -0.8 : 0);
      p.set(x, y, HEAT[clamp(Math.round(q), 1, 5)]);
    }
    // Glanz: ein Bogen dicht unter dem Umriss, wie auf jeder gespannten Haut, dazu ein kurzer Widerschein unten rechts
    if (f > 1) for (let i = 0; i < r * 2; i++) {
      const a = 2.05 + (i / (r * 2)) * 0.75,
        q = 0.8 - (r > 15 ? 0.02 : 0);
      for (let j = 0; j < (r > 15 && a > 2.2 && a < 2.6 ? 2 : 1); j++) p.set(cx + Math.cos(a) * R * (q - j * 0.06), fuss - Math.sin(a) * hoch * (q - j * 0.05), HEAT[a > 2.16 && a < 2.68 ? 6 : 5]);
      const e = -0.2 + (i / (r * 2)) * 0.62;
      if (r > 9 && (i & 3) < 3) p.set(cx + Math.cos(e + 0.3) * R * 0.86, fuss - Math.sin(e + 0.3) * hoch * 0.86, HEAT[4]);
    }
    // kurz vor dem Platzen reißt sie oben ein
    if (f === 4) for (let i = 0; i < r * 0.9; i++) {
      const x = cx + r * (-0.1 + (i / r) * 0.42) + (i % 3) - 1,
        y = fuss - hoch * (0.96 - (i / r) * 0.3);
      if (p.has(Math.round(x), Math.round(y))) p.rect(Math.round(x), Math.round(y), 1, r > 15 ? 2 : 1, HEAT[6]);
    }
    return p;
  }
  // ---- geplatzt
  const t = f - BLASE_PLATZT;
  const hoch = r * [1.02, 0.72, 0.3][t],
    weit = [0.16, 0.5, 0.42][t],
    R = r * (1 + t * 0.06);
  saum(R * (1 + t * 0.05), 0.5);
  /** Rand des Kragens am Winkel a: Lappen, verschieden hoch und breit */
  const rand = (a: number): number => {
    const n = cloud(a * (r > 15 ? 2.4 : 1.7) + 7, 0, 0, seed + 20) * 0.72 + cloud(a * 5.4, 3, 0, seed + 21) * 0.28;
    return hoch * clamp((n - 0.24) * 1.9, 0.14, 1);
  };
  const wand = (vorn: boolean): void => {
    for (let a = 0; a <= Math.PI; a += 0.45 / R) {
      const A = vorn ? a : -a;
      const top = rand(A) * (vorn ? 0.62 : 1);
      for (let h = 0; h <= top; h += 0.5) {
        const g = h / hoch,
          breit = R * (1 + weit * g * g);
        // die Lappen hängen nach außen über
        const X = cx + Math.cos(a) * breit,
          Y = fuss + (vorn ? 1 : -1) * Math.sin(a) * tief * (1 + weit * g) - h + (t ? g * g * hoch * 0.24 : 0);
        const e = top - h;
        let c: Col;
        if (vorn) {
          const l = 0.5 - Math.cos(a) * 0.26 + g * 0.24;
          c = e < 1.2 ? HEAT[5 - t] : e < 2.4 && r > 9 ? HEAT[3 - t] : (haut(Math.cos(a) * k + 5, g * k + 3, Math.sin(a) * k, seed, l, 0.16, 4 - t) ?? HEAT[2]);
        } else {
          const s = cloud(a * R * 0.42, h / 5, 0, seed + 22);
          c = e < 1.2 ? HEAT[5 - t] : HEAT[clamp(Math.round(4.4 - t * 0.6 - g * 2.9 - (s > 0.6 ? 1.3 : s < 0.3 ? -0.6 : 0)), 0, 5)];
        }
        p.set(X, Y, c);
      }
    }
  };
  wand(false);
  // der Grund: frisch, fast weiß, und es quillt nach
  for (let y = Math.floor(fuss - tief); y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot((x + 0.5 - cx) / R, (y + 0.5 - fuss) / tief);
    if (d < 0.92) p.set(x, y, HEAT[clamp(Math.round(5.1 - t * 0.6 - d * 1.9 - (cloud(x / 3, y / 1.4, t, seed + 23) > 0.56 ? 1.4 : 0)), 0, 5)]);
  }
  if (t) for (const [x, q] of [[-0.42, 0.2], [0.3, 0.26], [0.02, 0.17]] as const) if (r > 9 || q > 0.2) perle(p, cx + x * R, fuss - r * q * 0.3, r * q * (t === 1 ? 1 : 0.8), 4 - t);
  wand(true);
  // Tropfen reißen von den Lappen ab, einige hängen noch am Faden
  const n = r > 15 ? 9 : r > 9 ? 6 : 4;
  for (let i = 0; i < n; i++) {
    const q = cell(i, 5, 0, seed + 24),
      a = Math.PI * ((i + 0.3 + q * 0.4) / n),
      flug = [0.5, 1, 1.3][t],
      v = 0.7 + 0.6 * cell(i, 6, 0, seed + 24);
    const X = cx + Math.cos(a) * R * (1 + 0.34 * flug * v),
      Y = fuss - hoch * [0.9, 1, 1.4][t] - r * v * [0.42, 0.72, 0.3][t] * (0.5 + 0.5 * Math.sin(a));
    const s = (r > 15 ? 2.1 : r > 9 ? 1.4 : 0.9) * (0.6 + 0.6 * q) * (t === 2 ? 0.8 : 1);
    if (t === 0) {
      const top = rand(-a);
      for (let j = 0; j < 9; j++) if (j % 4 < 3) p.set(cx + Math.cos(a) * R + (X - cx - Math.cos(a) * R) * (j / 9), fuss - top + (Y - fuss + top) * (j / 9), HEAT[3]);
    }
    tropfen(p, clamp(X, 2, W - 3), clamp(Y, 2, H - 3), Math.cos(a) * 3, [-5, -1, 5][t], s, 5 - t);
  }
  return p;
}

/**
 * Was nach dem Platzen über die Fläche läuft, von oben gesehen: eine Welle mit hellem Kamm und dunklem Tal, eine zweite hinterher; davor schiebt
 * sie Stücke der Haut zusammen, und innen schließt sich die Fläche mit neuen, noch dünnen Schollen.
 */
function ring(f: number): Pix {
  const N = 80,
    p = new Pix(N, N);
  const R = 10 + f * 5.7,
    kraft = [1, 0.86, 0.66, 0.46, 0.26][f];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x + 0.5 - N / 2,
      dy = y + 0.5 - N / 2;
    const a = Math.atan2(dy, dx),
      ca = Math.cos(a),
      sa = Math.sin(a);
    const wob = (cloud(ca * 2.4 + 4, sa * 2.4 + 4, 0, 730) - 0.5) * 5 + (cloud(ca * 7 + 9, sa * 7 + 9, 0, 733) - 0.5) * 2.2;
    const d = Math.hypot(dx, dy) - wob;
    // wo die Welle zerfällt, bleibt eine Lücke
    const da = cloud(ca * 3 + 9, sa * 3 + 9, f * 0.4, 732) - 0.12 - f * 0.08;
    const licht = -(ca * 0.6 + sa * 0.8);
    const w = d - R;
    // zu den Enden hin läuft jedes Stück dünn aus
    const voll = clamp(da * 9, 0, 1);
    if (da > 0 && w > -4.4 && w < 3) {
      // Kamm: die Seite zum Licht ist heller; dahinter das Tal, in dem die Fläche schon wieder erkaltet
      const dick = (0.5 + 0.8 * kraft) * voll;
      if (Math.abs(w) <= dick) p.set(x, y, HEAT[clamp(Math.round(2.4 + 1.5 * kraft + licht * 0.9 - (Math.abs(w) / Math.max(0.5, dick)) * 0.8), 1, 5)]);
      else if (w > 0 && w < dick + 1.2 * voll) p.set(x, y, HEAT[clamp(Math.round(1 + kraft), 0, 2)]);
      else if (w < 0 && w > -dick - 2.4 * voll && cloud(x / 2.2, y / 2.2, f, 734) > 0.4) p.set(x, y, w > -dick - 1.1 ? HEAT[1] : HEAT[0]);
    }
    if (da > 0.08 && w >= 2.6 && w < 8.4 && f < 4) {
      // vor der Welle: aufgeschobene Haut
      const { d: e, id } = schollen(x / 4.4, y / 4.4, 0, 735, true);
      if (id > 0.42 + f * 0.1 && e > 0.24 && cloud(x / 9, y / 9, 0, 736) > 0.36) p.set(x, y, e < 0.4 ? HAUT[clamp(Math.round(3 + licht * 1.4), 1, 5)] : HAUT[1 + Math.round(id * 1.6)]);
    }
    const w2 = d - R * 0.56;
    if (f > 0 && f < 4 && Math.abs(w2) < 1.1 && cloud(ca * 3 + 2, sa * 3 + 2, 0, 737) > 0.4 + f * 0.05) p.set(x, y, HEAT[clamp(Math.round(4.6 - f * 0.6 + licht * 0.6 - Math.abs(w2)), 1, 5)]);
    if (d < R * (f ? 0.5 : 0.84)) {
      const { d: e, id } = schollen(x / 4.2, y / 4.2, 0, 741, true);
      if (f < 2) {
        // frische Glut, auf der schon die ersten Häutchen schwimmen
        const q = 4.4 - f * 0.8 - (d / R) * 1.9 - (cloud(x / 2.8, y / 2.8, 0, 731) > 0.56 ? 1.2 : 0);
        if (id > 0.62 && e > 0.3) p.set(x, y, e < 0.44 ? GLIMM[3] : HAUT[id > 0.8 ? 3 : 2]);
        else if (cloud(x / 4, y / 4, 1, 731) > 0.3 + f * 0.12) p.set(x, y, HEAT[clamp(Math.round(q), 0, 5)]);
      } else if (id > 0.5 && e > 0.36 - f * 0.05) p.set(x, y, e < 0.5 - f * 0.05 ? GLIMM[3] : HAUT[id > 0.75 ? 3 : 2]);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Lohe und Gischt

/** Lohe aus einem Riss: Die Haut klafft auf, daraus schlägt es, leckt und fällt in sich zusammen; oben reißen Fetzen ab, Funken steigen */
function zunge(f: number, kind: number): Pix {
  const W = 46,
    H = 64,
    p = new Pix(W, H);
  const h = [0.34, 0.72, 1, 0.92, 1, 0.74, 0.46, 0.2][f];
  const s = kind * 5 + 2,
    sway = kind ? 0.7 : -0.6,
    base = H - 7;
  const Z = [
    { x: 23, w: 17 * (0.6 + 0.4 * h), h: 50 * h, sway, seed: s },
    { x: 15, w: 10, h: 27 * h * (f & 1 ? 1 : 0.7), sway: -0.8, seed: s + 1 },
    { x: 32, w: 9, h: 23 * h * (f & 1 ? 0.7 : 1), sway: 0.9, seed: s + 2 },
    { x: 27 - kind * 8, w: 7, h: 36 * h * (f & 1 ? 0.8 : 1), sway: -sway, seed: s + 3 },
  ];
  // das Letzte reißt ab und steigt noch ein Stück
  const ab = f > 4 ? { x: 24 + (kind ? 4 : -4), w: 8 - (f - 5) * 1.6, h: 13 - (f - 5) * 3, seed: s + 4 } : null,
    abY = base - 26 - (f - 5) * 9;
  for (let y = 0; y <= base; y++) for (let x = 0; x < W; x++) {
    let q = 0,
      zweit = 0;
    for (const z of Z) {
      const v = hitze(z, x + 0.5 - z.x, base - y + 0.5, f);
      if (v > q) (zweit = q), (q = v);
      else if (v > zweit) zweit = v;
    }
    if (ab) q = Math.max(q, hitze(ab, x + 0.5 - ab.x, abY - y + 0.5, f) * 0.86);
    if (q < 0.1) continue;
    // Schlieren steigen mit der Flamme; wo zwei Zungen sich überdecken, steht eine dunkle Fuge
    const n = cloud(x / 1.9, (y + f * 9) / 6.4, 0, 748 + s);
    q += (n - 0.5) * 0.34 - (zweit > 0.12 && q - zweit < 0.07 ? 0.24 : 0);
    p.set(x, y, HEAT[q > 1.1 ? 6 : q > 0.92 ? 5 : q > 0.68 ? 4 : q > 0.47 ? 3 : q > 0.31 ? 2 : q > 0.17 ? 1 : 0]);
  }
  // ---- der Riss: aufgeworfene Schollen ringsum, dazwischen weiß
  for (let y = base - 5; y < H; y++) for (let x = 2; x < W - 2; x++) {
    const u = (x + 0.5 - W / 2) / 20,
      v = (y + 0.5 - (base + 1.5)) / 5.6;
    const d = Math.hypot(u, v) + (cloud(x / 3, y / 2, 0, 749 + kind) - 0.5) * 0.3;
    if (d > 1) continue;
    const spalt = Math.abs(v + 0.1 - 0.3 * Math.sin(u * 5 + kind * 2)) / (0.36 * (1 - u * u));
    if (spalt < 1 && Math.abs(u) < 0.86) {
      if (v > -0.1 || !p.has(x, y)) p.set(x, y, HEAT[clamp(Math.round(6 - spalt * 1.6 - Math.abs(u) * 2 - (h < 0.5 ? 1 : 0)), 2, 6)]);
    } else if (v > 0 || !p.has(x, y)) p.set(x, y, haut(x / 5.4, y / 2.8, 0, 750 + kind, 0.62 - v * 0.34 - u * 0.2, 0.08, 4, true) ?? HEAT[3]);
  }
  for (let k = 0; k < 7; k++) {
    const t = (cell(k, 1, 0, 747 + s) + f / 8) % 1;
    const x = Math.round(23 + (cell(k, 2, 0, 747 + s) - 0.5) * 26 + Math.sin(t * 7 + k) * 2.4),
      y = Math.round(base - 8 - t * 46);
    if (p.has(x, y) || t > h + 0.2) continue;
    p.set(x, y, HEAT[t < 0.5 ? 5 : t < 0.8 ? 3 : 1]);
    if (t < 0.5) p.set(x, y + 1, HEAT[2]);
  }
  return p;
}

/**
 * Gischt am Fuß eines Glutfalls: Wo er einschlägt, quillt es in Blasen übereinander, Zungen werden hochgeworfen und reißen zu Tropfen, dazwischen
 * tanzen Schollen, die der Fall mitgebracht hat.
 */
function gischt(f: number): Pix {
  const W = 80,
    H = 44,
    p = new Pix(W, H);
  const T = f / GISCHT_BILDER;
  const rand = (x: number): number => clamp(Math.min(x, W - x) / 14, 0, 1) ** 0.6;
  // hinten: Zungen, die aufschießen, oben ein Knoten, an der Seite ein dunkler Saum
  for (let k = 0; k < 9; k++) {
    const t = (cell(k, 1, 0, 740) + T) % 1,
      x0 = 9 + ((k + 0.5 * cell(k, 2, 0, 740)) / 9) * (W - 16);
    const hoch = (13 + 15 * cell(k, 3, 0, 740)) * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.12)) * rand(x0),
      neig = (cell(k, 4, 0, 740) - 0.5) * 20;
    const dick = 2.6 + 1.6 * cell(k, 5, 0, 740);
    for (let i = 0; i <= hoch; i++) {
      const v = i / Math.max(1, hoch),
        w = dick * (1.7 * (1 - v) ** 1.4 + 0.34) + (v > 0.88 ? 0.8 : 0),
        X = x0 + neig * v * v * 1.3;
      for (let x = Math.floor(X - w); x <= X + w; x++) {
        const u = (x + 0.5 - X) / w;
        if (Math.abs(u) > 1) continue;
        p.set(x, H - 4 - i, HEAT[clamp(Math.round(4.6 - v * 1.7 - u * 0.9 - Math.abs(u) * 1.2 - (cloud(x / 1.6, (i - f * 5) / 4, k, 741) > 0.62 ? 1 : 0)), 0, 6)]);
      }
    }
    if (hoch > 9) tropfen(p, x0 + neig * 1.35, H - 6 - hoch * 1.24, neig * 0.2, t < 0.5 ? -3 : 3, 1.2 + 0.8 * cell(k, 6, 0, 740), t < 0.5 ? 5 : 4);
  }
  // Schollen, die es hochwirft: vier Ecken, eine Kante im Licht
  for (let k = 0; k < 5; k++) {
    const t = (cell(k, 7, 0, 740) + T) % 1,
      x = 12 + cell(k, 8, 0, 740) * (W - 24) + (t - 0.5) * 9,
      y = H - 6 - (16 + 12 * cell(k, 9, 0, 740)) * 4 * t * (1 - t);
    const a = t * 6 + k,
      s = 1.7 + 1.3 * cell(k, 10, 0, 740);
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
      const u = i * Math.cos(a) + j * Math.sin(a),
        v = j * Math.cos(a) - i * Math.sin(a);
      if (Math.abs(u) > s || Math.abs(v) > s * 0.62) continue;
      p.set(x + i, y + j, v < -s * 0.2 ? HAUT[4] : u > s * 0.4 ? HEAT[1] : HAUT[2]);
    }
  }
  // vorn: es kocht, Blase an Blase, in drei Reihen, die im Takt schwellen und platzen
  for (let lay = 0; lay < 3; lay++) {
    const n = [8, 10, 13][lay];
    for (let k = 0; k < n; k++) {
      const x = 3 + ((k + 0.5 + (cell(k, lay, 1, 742) - 0.5) * 0.7) / n) * (W - 6),
        t = (cell(k, lay, 2, 742) + T) % 1;
      const r = [6.4, 4.8, 3][lay] * (0.45 + 0.75 * cell(k, lay, 3, 742)) * (0.6 + 0.5 * Math.sin(Math.PI * t)) * (0.4 + 0.6 * rand(x)),
        y = H - [6.4, 3.8, 1.8][lay] - r * 0.3 - 2 * rand(x);
      if (r < 1) continue;
      if (t > 0.86 && r > 1.8) {
        // eben geplatzt: ein offener Napf
        for (let i = -r; i <= r; i += 0.5) {
          p.set(x + i, y + r * 0.2 - Math.abs(i) * 0.5, HEAT[5]);
          p.set(x + i, y + r * 0.2 - Math.abs(i) * 0.5 + 1, HEAT[2]);
        }
      } else quell(p, x, y, r, 2 + lay, k * 7 + lay);
    }
  }
  // der Saum davor ist nicht gerade: er läuft in Zungen aus
  for (let x = 0; x < W; x++) {
    const R = rand(x + 0.5),
      unten = Math.round(2.4 * cloud(x / 5, f * 1.7, 0, 743) + 3 * (1 - R));
    for (let k = unten; k < 6; k++) if (k < unten + 2 || !p.has(x, H - 1 - k)) p.set(x, H - 1 - k, HEAT[clamp(Math.round(3.4 + cloud(x / 3, k, f, 744) * 2 - (k === unten ? 2 : 0)), 1, 5)]);
    for (let k = 0; k < unten; k++) p.erase(x, H - 1 - k);
  }
  return p;
}

// ---------------------------------------------------------------- Was in der Glut steckt

/**
 * Verkohlt: Die Haut ist zu kleinen Platten gesprungen, in den tiefsten Nähten glimmt es noch. gr = Größe der Platten in Bildpunkten, hell = wie
 * viel noch brennt (0..1). Von unten kommt das Licht der Glut: Was dicht über ihr nach unten schaut, ist rot beschienen.
 */
const verkohlt = (seed: number, hell: number, gr = 4.6): Skin => (t, w, up) => {
  const { d, id } = schollen(w[0] / gr, w[1] / gr, w[2] / gr, seed);
  const glimmt = cloud(w[0] / 9, w[1] / 9, w[2] / 9, seed + 6) + hell * 0.34 - w[1] * 0.003;
  t.l += (id - 0.5) * 0.24 + (cloud(w[0] / 1.8, w[1] / 1.8, w[2] / 1.8, seed + 5) - 0.5) * 0.24;
  if (d < 0.13) {
    if (glimmt > 0.62) return HEAT[d < 0.06 && glimmt > 0.74 ? 4 : 2];
    t.l -= 0.3;
  } else if (d < 0.26 && t.nx < 0.2) t.l += 0.13;
  beschienen(t, w, up);
};
/** Licht der Glut von unten: je näher daran, desto mehr */
const beschienen = (t: Parameters<Skin>[0], w: V3, up: number): void => {
  const nah = clamp(1 - w[1] / 34, 0, 1);
  if (up < 0.1 + nah * 0.2 && -up * 0.7 + nah * 0.8 + t.nx * 0.2 > 0.72) {
    t.ramp = GLIMM;
    t.l = clamp(0.2 + nah * 0.34 - up * 0.3 + (t.l - 0.4) * 0.5, 0.05, 0.92);
  }
};
/** Gebein, von dem das Fleisch gebrannt ist */
function knochen(p: Bildwerk, k: number, seed: number, R = BRAND): Gebein {
  const G = new Gebein(p, R, k, seed, { much: 0, dirt: 0 });
  const stoff: Skin = (t, w, up) => {
    t.l = t.l < 0.16 ? 0.08 : t.l < 0.34 ? 0.24 : t.l < 0.54 ? 0.44 : t.l < 0.76 ? 0.64 : 0.86;
    // angekohlt, in Flecken bis auf das Schwarze; Sprünge glühen
    const n = cloud(w[0] / 5, w[1] / 5, w[2] / 5, seed);
    if (n < 0.44) t.ramp = KOHLE;
    else if (n < 0.5) t.l -= 0.2;
    const c = crack(w, seed + 2, 8, 1.6, 0.03);
    if (c > 0) return n < 0.5 ? HEAT[2] : R[0];
    beschienen(t, w, up);
  };
  return Object.assign(G, { B: stoff });
}

/**
 * Setzt ein Bild in die Glut: Seine Unterkante läuft vorn herum, die Glut steht daran hoch und wirft zu beiden Seiten eine kleine Welle.
 * nass = so viele Rinnsale laufen noch an ihm herab (0 = keine), f = Bild der Folge; gesicht = in der Mitte bleibt es frei davon
 */
function versunken(p: Pix, seed: number, nass = 0, f = 0, gesicht = false): Pix {
  const q = new Pix(p.w, p.h);
  q.blit(p, 0, 0);
  const unten = p.h - 1;
  let a = p.w,
    b = -1;
  for (let x = 0; x < p.w; x++) if (p.has(x, unten - 5) || p.has(x, unten - 3)) (a = Math.min(a, x)), (b = x);
  if (b < 0) return q;
  // ---- Rinnsale: sie beginnen, wo etwas nach oben schaut, winden sich herab und tragen unten einen Tropfen
  for (let k = 0; k < nass; k++) {
    let x = a + ((k + 0.2 + 0.6 * cell(k, 1, 0, seed)) / nass) * (b - a),
      y = 0;
    if (gesicht && Math.abs(x - p.w / 2) < 14) continue;
    while (y < unten && !p.has(Math.round(x), y)) y++;
    y += 2 + cell(k, 2, 0, seed) * 5 + f * 2.2;
    const L = 5 + cell(k, 3, 0, seed) * 13;
    for (let i = 0; i < L; i++) {
      x += (cloud(i / 3.4, k * 5, 0, seed + 1) - 0.5) * 0.9;
      const X = Math.round(x),
        Y = Math.round(y + i),
        t = i / L;
      if (!p.has(X, Y) || Y > unten - 6) break;
      const dick = i > L - 3 ? 2 : t > 0.5 ? 1.6 : 1;
      q.set(X, Y, HEAT[i > L - 3 ? 5 : t > 0.6 ? 4 : t > 0.3 ? 3 : 2]);
      if (dick > 1 && p.has(X + 1, Y)) q.set(X + 1, Y, HEAT[i > L - 3 ? 3 : 1]);
    }
  }
  // ---- die Linie, an der es in der Glut steckt
  const mitte = (a + b) / 2,
    halb = Math.max(3, (b - a) / 2);
  for (let x = 0; x < p.w; x++) {
    const u = (x + 0.5 - mitte) / halb;
    const v = Math.min(1, Math.abs(u));
    const linie = unten - 2 - Math.round((1 - Math.sqrt(1 - v * v)) * Math.min(5, halb * 0.2) + cloud(x / 3.2, f * 1.1, 0, seed + 3) * 2);
    for (let y = linie; y <= unten; y++) q.erase(x, y);
    if (Math.abs(u) <= 1 && p.has(x, linie - 1)) {
      // darüber scheint sie an ihm hinauf: seine Zeichnung bleibt, nur rot beleuchtet
      for (let k = 1; k < 8; k++) {
        const y = linie - k,
          i = (y * p.w + x) * 4;
        if (!q.has(x, y)) break;
        const hell = (q.d[i] + q.d[i + 1] + q.d[i + 2]) / 3;
        const zieht = k < 2 + 3 * cloud(x / 2.6, f * 1.7, 0, seed + 4);
        if (zieht) q.set(x, y, HEAT[clamp(Math.round(5.4 - k * 0.9 - cloud(x / 2.2, k / 2, f, seed + 9) * 1.4), 1, 5)]);
        else if (hell < 90) q.set(x, y, GLIMM[clamp(Math.round(5.4 - k * 0.62 + (hell - 26) / 16), 0, 5)]);
      }
      q.set(x, linie, HEAT[5]);
      if (cloud(x / 3, f, 0, seed + 5) > 0.3) q.set(x, linie + 1, HEAT[3]);
    } else if (Math.abs(u) < 1.34 + 3 / halb && Math.abs(u) > 0.9 && cloud(x / 3, f * 0.9, 0, seed + 6) > 0.34) {
      const y = unten - 5 + Math.round((Math.abs(u) - 1) * 3 + cloud(x / 4, f, 0, seed + 7) * 1.6);
      q.set(x, y, HEAT[4]);
      if (cloud(x / 2, f, 0, seed + 8) > 0.5) q.set(x, y + 1, HEAT[2]);
    }
  }
  return q;
}

/**
 * Eine Seele kommt noch einmal hoch: erst der Scheitel, dann das Gesicht, die Schultern; sie schreit, greift nach oben, und die Glut holt sie wieder.
 * Der Schädel liegt frei, an ihm hängen Reste: Kopfhaut, Sehnen, die sich zwischen Wange und Kiefer spannen. kind = 0 hebt einen Arm, 1 krallt
 * beide Hände in die Fläche.
 */
function seele(f: number, kind: number): Pix {
  const p = new Bildwerk();
  const taucht = [-44, -33, -20, -9, -2, 0, -1, -9, -24, -40][f],
    mund = [0, 0.1, 0.3, 0.7, 1, 1.15, 1.05, 1.15, 0.9, 0.5][f],
    neigt = (kind ? -1 : 1) * [2, 4, 6, 8, 10, 12, 15, 19, 24, 28][f];
  const seed = 750 + kind * 40;
  const S = verkohlt(seed, 0.5);
  const G = knochen(p, 1.62, seed + 3);
  const N = rot(neigt * 0.6, -4, neigt * 0.45),
    M = rot(neigt * 0.9, -8 - mund * 13, neigt);
  const o: V3 = [neigt * 0.12, 33 + taucht, 0];
  const at = (v: V3, m = N, c = o): V3 => [c[0] + m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], c[1] + m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], c[2] + m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]];
  // ---- Rumpf: der Brustkorb, darüber Schultern, an denen das Fleisch in Strängen verkohlt ist
  G.korb(N, at([0, -33, -2]), kind ? [2, 11] : [1, 13]);
  G.saeule(N, at([0, -46, -5]), at([0, -31, -6]), 5, 1.1);
  for (const s of [1, -1]) p.path([at([s * 9, -26, 0]), at([s * 7, -34, 1]), at([s * 6.4, -46, 0])], [2.2, 3.4], KOHLE, S, { group: 16 + s, step: 3 });
  p.path([at([0, -30, -4]), at([0, -40, -3])], [7, 8], KOHLE, S, { group: 18, step: 3 });
  for (const s of [1, -1]) {
    p.path([at([s * 3, -3, -2]), at([s * 8, -5.4, -2]), at([s * 13.4, -7.6, -1])], [2.6, 4], KOHLE, S, { group: 20 + s, step: 3 });
    p.orb(at([s * 14, -9, -1]), [4.4, 5, 4.6], KOHLE, S, { group: 20 + s });
    for (let i = 0; i < 3; i++) p.path([at([s * (12.4 - i * 2.4), -9, 4 - i * 0.6]), at([s * (9.4 - i * 2.2), -14 - i, 6.4]), at([s * (5 - i), -19 - i * 2, 7.4])], [1.7, 0.6], KOHLE, S, { group: 24 + i + s * 6, step: 3 });
  }
  // ---- Hals: Wirbel, davor zwei Sehnen bis hinter die Ohren und die Gurgel
  const kopf = at([0, 0.6, 1]);
  G.saeule(N, at([0, -6, -2.6]), kopf, 3, 0.9);
  p.path([at([0, -7, 2.4]), at([0, -3, 4]), at([0, 1, 1.6])], [1.9, 1.7], KOHLE, (t, w, up) => (Math.sin(w[1] * 2.1) > 0.5 ? void (t.l -= 0.3) : S(t, w, up)), { group: 30, step: 3 });
  for (const s of [1, -1]) p.path([at([s * 1.6, -7.4, 4.4]), at([s * 3.6, -2, 3]), at([s * 5.4, 6, -2], M, kopf)], [1.1, 1.5], KOHLE, S, { group: 31 + s, step: 3 });
  // ---- Kopf
  const s0 = 1.86;
  G.schaedel(M, kopf, s0, { jaw: mund, gaps: kind ? [2, 7] : [4], glow: [HEAT[3], HEAT[6]], hole: kind ? [-2.4, 9.4, 1.6, 1.5] : undefined });
  const K = (x: number, y: number, z: number): V3 => at([x * s0, y * s0, z * s0], M, kopf);
  // im Rachen brennt es
  if (mund > 0.2) p.orb(K(0, 0.5 - mund * 1.5, 0.9), [1.7 * s0, (0.5 + mund * 1.1) * s0, 1.9 * s0], KOHLE, (t) => {
    const d = Math.hypot(t.x / 1.7, t.y / (0.5 + mund * 1.1)) / s0;
    return HEAT[d > 0.8 ? 0 : d > 0.58 ? 1 : d > 0.34 ? 3 : 5];
  }, { m: M, group: 40 });
  // Kopfhaut: über dem Scheitel eingerissen, dahinter ein paar Strähnen, die nicht verbrannt sind
  p.orb(K(0, 7.3, -0.9), [4.75 * s0, 4 * s0, 4.9 * s0], KOHLE, verkohlt(seed + 9, 0.1, 6.4), { m: M, group: 41, clip: (x, y, z) => y > (0.8 + 2.4 * cloud(x / 4 + 9, z / 4, 0, seed + 5) + (z > 0 ? z * 0.34 : 0)) * s0 * 0.8 });
  for (const s of [1, -1]) {
    // Wangen: Stränge von den Jochbeinen zum Kiefer; je weiter der Mund aufgeht, desto dünner
    const u = 4.4 + mund * 2.6;
    for (let i = 0; i < 2; i++) p.path([K(s * (3.7 - i * 0.7), 3.6, 1.6 + i * 1.2), K(s * (3 - i * 0.5), 1.2 - mund, 2.2 + i * 0.9), K(s * (2.6 - i * 0.6), 3.4 - u, 2.3 + i - mund * 0.6)], [1.3 - mund * 0.25, 1 - mund * 0.2], KOHLE, S, { group: 44 + i + s * 3, step: 3 });
  }
  // ---- Arme
  const arm = (s: number, el: V3, wr: V3, krumm: number, breit: number): void => {
    const sh = at([s * 14, -9, -1]);
    G.arm(sh, el, wr, s, [0, 0, 1], krumm, breit);
    p.path([sh, [sh[0] + (el[0] - sh[0]) * 0.5, sh[1] + (el[1] - sh[1]) * 0.5, sh[2] + (el[2] - sh[2]) * 0.5 - 0.6], el], (t) => 3.6 - 1.4 * t, KOHLE, S, { group: 60 + s, step: 4 });
    p.path([el, [el[0] + (wr[0] - el[0]) * 0.62, el[1] + (wr[1] - el[1]) * 0.62, el[2] + (wr[2] - el[2]) * 0.62 - 0.6]], (t) => 3 - 2 * t, KOHLE, S, { group: 62 + s, step: 4 });
  };
  const y0 = taucht;
  if (kind === 0) {
    const g = [0, 0, 0.2, 0.7, 1, 1, 0.9, 0.7, 0.4, 0.1][f];
    arm(1, [27, 26 + y0 + g * 2, 4], [31 - g * 2, 38 + y0 + g * 10, 8], [0.3, 0.3, 0.3, 0.2, 0.1, 0.45, 0.8, 1, 1, 1][f], 1.4);
    arm(-1, [-27, 9 + y0 * 0.6, 6], [-31, 4 + y0 * 0.5, 14], 0.8, 1.2);
  } else {
    arm(1, [26, 14 + y0 * 0.7, 6], [28, 3 + y0 * 0.4 + (f & 1), 17], 0.9, 1.4);
    arm(-1, [-26, 14 + y0 * 0.7, 6], [-29, 3 + y0 * 0.4 + ((f + 1) & 1), 17], 0.9, 1.4);
  }
  return versunken(plate(p, 84, 74, { tilt: 8, ay: 68 }), 760 + kind * 30, 6, f, true);
}

/** Eine Hand, die nach oben greift und nichts findet: am Unterarm liegen Elle und Speiche frei, das Fleisch hängt in Fetzen */
function hand(f: number): Pix {
  const p = new Bildwerk();
  const hoch = [-34, -20, -7, 0, 1, -4, -17, -32][f],
    krumm = [0.35, 0.15, 0, 0.2, 0.6, 0.95, 1.05, 1][f],
    kipp = [-6, -3, 1, 5, 9, 13, 17, 20][f];
  const S = verkohlt(790, 0.55, 4);
  const G = knochen(p, 2, 791);
  const M = rot(16, 4, -kipp);
  const w: V3 = [Math.sin((kipp * Math.PI) / 180) * 30, 34 + hoch, 0];
  const e: V3 = [-3, -12 + hoch, -2];
  const lang = (t: number, x = 0, z = 0): V3 => [e[0] + (w[0] - e[0]) * t + x, e[1] + (w[1] - e[1]) * t, e[2] + (w[2] - e[2]) * t + z];
  for (const s of [1, -1]) p.path([lang(0, s * 3), lang(0.5, s * 2.8, 0.6), lang(1, s * 1.8)], (t) => 1.7 + 0.7 * Math.abs(t - 0.4), BRAND, G.B, { group: 1 + s, step: 4 });
  // Fleisch: bis über die Mitte dick, dann in Streifen gerissen
  p.path([lang(0, 0, -0.6), lang(0.36, -0.4, -0.6), lang(0.74, 0, -0.8)], (t) => 6.4 - 2.6 * t, KOHLE, S, { group: 5, step: 4, clip: (x, _y, z) => z < 1.4 + 3 * cloud(x / 2 + 9, 1, 0, 792) });
  for (const [x, a, b] of [[-3.6, 0.2, 0.96], [0.2, 0.3, 1.02], [3.4, 0.16, 0.86]] as const) p.path([lang(a, x, 2.6), lang((a + b) / 2, x * 0.94, 3.2), lang(b, x * 0.5, 1.8)], [1.9, 0.8], KOHLE, S, { group: 6 + Math.round(x), step: 4 });
  G.hand(M, w, 1, krumm, 1.45, 1.3);
  // Haut über dem Handteller, dünn wie Leder
  p.orb([w[0] + M[1][0] * 3.4, w[1] + M[1][1] * 3.4, w[2] + 0.4], [4.6, 4.8, 2.4], KOHLE, S, { m: M, group: 14, clip: (x, y) => cloud(x / 2 + 5, y / 2, 0, 793) > 0.3 });
  return versunken(plate(p, 56, 72, { tilt: 4, ay: 68, ax: 24 }), 795, 3, f);
}

/** Treibgut, halb versunken: 0 Schädel, 1 Brustkorb, 2 Schlacke, 3 Arm */
function treibgut(kind: number): Pix {
  const p = new Bildwerk();
  if (kind === 0) {
    const G = knochen(p, 1, 804);
    G.schaedel(rot(-22, -12, 17), [3, -4, 0], 2.3, { lose: true, gaps: [2, 6], glow: [HEAT[2], HEAT[5]] });
    return versunken(plate(p, 50, 40, { tilt: 8, ay: 37, ax: 26 }), 802, 2, 1, true);
  }
  if (kind === 1) {
    // was von einem Großen blieb: zwei Reihen Rippen ragen auf wie Spanten, die Spitzen neigen sich zueinander
    const G = knochen(p, 1, 811);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      const x = -27 + i * 10.4 + s * 2,
        h = 20 + 8 * Math.sin(i * 0.72 + 0.5),
        ab = (i === 3 && s > 0) || (i === 1 && s < 0) ? 0.58 : 1;
      const pts: V3[] = [[x, -5, s * 12], [x + 1.4, h * 0.42, s * 14.6], [x + 5, h * 0.8, s * 11.4], [x + 9, h, s * 4]];
      p.path(ab < 1 ? pts.slice(0, 3) : pts, (t) => 2.3 - (ab < 1 ? 0.5 : 1.5) * t, BRAND, G.B, { group: 10 + i * 2 + (s > 0 ? 1 : 0), step: 5 });
      if (ab < 1) p.orb(pts[2], [1.7, 1.7, 1.7], KOHLE, () => HEAT[1], { group: 10 + i * 2 + (s > 0 ? 1 : 0) });
    }
    for (let i = 0; i < 7; i++) p.orb([-30 + i * 9.4, 0.6 + (i & 1), -1], [4, 3.4, 4], KOHLE, G.B, { group: 30 + i });
    return versunken(plate(p, 78, 46, { tilt: 14, ay: 36, ax: 37 }), 812, 0, 1);
  }
  if (kind === 2) {
    // ein Floß aus erkalteter Haut: Platten, die gegeneinander kippen, oben Wülste, an den Bruchkanten Glut
    const platte = (c: V3, h: V3, m: ReturnType<typeof rot>, g: number): void => p.slab(c, h, HAUT, (t, w, up) => {
      if (t.ny > 0.5) {
        const rand = Math.min(h[0] - Math.abs(t.x), h[2] - Math.abs(t.z));
        const l = 0.46 + (up - 0.9) * 1.4 - (t.x / h[0]) * 0.1 + (rand < 1.6 ? 0.2 : 0);
        return haut(w[0] / 11, w[2] / 15, g * 3, 820, l, -0.05, 4, true) ?? HAUT[2];
      }
      // Bruch: unten weiß, oben schon schwarz
      const v = (t.y / h[1] + 1) / 2 + (cloud(w[0] / 2, w[1] / 3, w[2] / 2, 824) - 0.5) * 0.6;
      return v < 0.24 ? HEAT[4] : v < 0.44 ? HEAT[2] : v < 0.58 ? HEAT[0] : HAUT[v > 0.84 ? 3 : 1];
    }, { group: 10 + g, m });
    platte([-19, 3, -4], [14, 2.6, 13], rot(24, 5, -9), 0);
    platte([9, 4.6, -9], [15, 2.8, 12], rot(-16, 10, 12), 1);
    platte([1, 0.6, 12], [12, 2.2, 9], rot(38, 4, -4), 2);
    platte([28, -0.6, 7], [8, 2, 8], rot(12, 5, -8), 3);
    p.slab([-3, 7, -2], [6, 1.8, 7], HAUT, (t, w) => (t.ny > 0.5 ? (haut(w[0] / 9, w[2] / 12, 5, 822, 0.6, -0.05, 4, true) ?? HAUT[3]) : HAUT[t.y > 0.6 ? 4 : 1]), { group: 15, m: rot(-30, -14, 22) });
    return versunken(plate(p, 80, 40, { tilt: 27, ay: 27, ax: 37 }), 823, 0, 1);
  }
  // ein Arm, der quer in der Glut liegt; die Finger hängen
  const S = verkohlt(830, 0.5, 4);
  const G = knochen(p, 1.9, 831);
  const e: V3 = [-24, -3, 0],
    w: V3 = [9, 12, 5];
  G.shaft(e, w, 1.05);
  p.path([[-23, -4, -3], [-8, 5, -1], [7, 11, 3]], [1.7, 1.5], BRAND, G.B, { group: 2, step: 4 });
  p.path([[-26, -4, -1], [-13, 2, 0], [0, 8, 2]], (t) => 6.6 - 3.4 * t, KOHLE, S, { group: 3, step: 4, clip: (x, _y, z) => z < 2 + 3 * cloud(x / 2 + 9, 2, 0, 832) });
  for (const z of [-2.4, 1.6]) p.path([[-14, 4, z + 4], [-2, 10, z + 5], [8, 13, z + 4]], [1.8, 0.7], KOHLE, S, { group: 5 + Math.round(z), step: 4 });
  G.hand(rot(30, 24, -108), w, 1, 0.55, 1.2, 1.3);
  return versunken(plate(p, 72, 46, { tilt: 9, ay: 38, ax: 36 }), 832, 3, 2);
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
