// Die Hölle, Ort für Ort: Seelenschmiede (Schlacke und genietetes Eisen), Kerker (kalter, zerkratzter Stein), Terrassen (Wirbel und Schädel
// des Titanen), Pyramide (Obsidian mit Schwefelgold, ein Fries aus Schädeln). Dazu, was die Feuerschalen brauchen, und die Decke unter allen
// Dächern. Diese Kacheln gibt es nur fein; ihre Farben sind Schwarz, Knochen, Stahl und Schwefel – Rot hat die Karte schon genug.
import { Pix, hex, ramp, type Col } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { Gebein } from '../../deko/gebein';
import { ALTBEIN, chain } from '../../deko/hoelle';
import { Bildwerk, cloud, crack, iron, rot, type Skin } from '../../deko/werkzeug';
import { bricks, floor, HEAT, pillar } from '../common';
import { hellRock, OBSID } from '../hoelle';
import { T } from '../ids';
import { EISEN, ROST } from './hoelle';
import { FELS, STEIN, ZIER } from './verfeinern';
import { FEIN, davor, dunkler, grund, ohneSchlund, ort, rund, vorn, type Fein } from './werk';

const SCHLACKE = ramp('#0a0807', '#161110', '#261f1b', '#3a2f29', '#544439', '#735e4d');
const KERKER = ramp('#08090c', '#12151a', '#1f242a', '#30373e', '#475057', '#657176');
const SCHWEFEL = ramp('#241c08', '#4e3f10', '#86701e', '#bfa437', '#e8d576');
const BLUT = ramp('#120405', '#22080a', '#360d0e');
const DACH = ramp('#080608', '#120d10', '#1f171b', '#30252a');
const VOID: Col = hex('#050304');
const at = ort(FEIN);
const pair = [1, -1] as const;
/** Rauschen, das in beide Richtungen kachelt; ein Buckel ist etwa s Punkte breit */
const beide = (x: number, y: number, s: number, seed: number): number => {
  const r = FEIN / s / (Math.PI * 2),
    a = (x / FEIN) * Math.PI * 2,
    b = (y / FEIN) * Math.PI * 2;
  return cloud(50 + Math.cos(a) * r, 50 + Math.sin(a) * r + Math.cos(b) * r * 1.7, 50 + Math.sin(b) * r, seed);
};
/** Farbe einer Rampe an einer krummen Stelle */
const stufe = (R: Col[], q: number): Col => R[clamp(Math.round(q), 0, R.length - 1)];

// ---------------------------------------------------------------- Eisen

/** Blech, mit dem Hammer getrieben: Dellen, Kratzer, Rost mit festem Rand */
function blech(p: Pix, x0: number, y0: number, w: number, h: number, seed: number, o: { q?: number; rost?: number } = {}): void {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const d = beide(x, y, 4.4, seed) - beide(x + 1, y + 1.4, 4.4, seed);
    let q = (o.q ?? 2.2) + clamp(d * 6, -0.9, 0.9);
    if (y === y0 || x === x0) q += 1.5;
    else if (y === y0 + h - 1 || x === x0 + w - 1) q -= 1.7;
    if (beide(x * 3, y, 9, seed + 1) > 0.76) q += 0.8;
    const rost = beide(x, y, 6, seed + 2) * 0.6 + beide(x, y, 2.6, seed + 3) * 0.4 > 0.94 - (o.rost ?? 0.3);
    p.set(x, y, stufe(rost ? ROST : EISEN, q - (rost ? 0.7 : 0)));
  }
}
/** Niete, vier Punkte groß */
function niete(p: Pix, x: number, y: number): void {
  p.rect(x, y, 4, 4, EISEN[1]);
  p.rect(x, y, 3, 3, EISEN[4]);
  p.set(x + 1, y, EISEN[5]);
  p.set(x, y + 1, EISEN[5]);
  p.set(x, y, EISEN[3]);
  p.set(x + 1, y + 1, EISEN[6]);
}

/** Eisen der Feuerschalen */
function eisen(): Pix {
  const p = new Pix(FEIN, FEIN);
  blech(p, 0, 0, FEIN, FEIN, 1221, { q: 2, rost: 0.34 });
  for (let x = 2; x < FEIN; x += 8) for (const y of [3, 35]) niete(p, x, y);
  return p;
}

/** Kohlen: Brocken an Brocken, außen Asche, in den Fugen und in manchen Brocken Glut */
function kohle(): Pix {
  const p = new Pix(FEIN, FEIN);
  const N = 9,
    S = FEIN / N;
  const R = ramp('#0c0807', '#1c1312', '#332623', '#54443f', '#86756c');
  const punkt = (i: number, j: number): [number, number] => {
    const a = ((i % N) + N) % N,
      b = ((j % N) + N) % N;
    return [(i + 0.15 + 0.7 * cloud(a * 3.1, b * 2.7, 0, 51)) * S, (j + 0.15 + 0.7 * cloud(a * 3.1, b * 2.7, 9, 52)) * S];
  };
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const i0 = Math.floor(x / S),
      j0 = Math.floor(y / S);
    let d1 = 99,
      d2 = 99,
      bx = 0,
      by = 0,
      id = 0;
    for (let j = j0 - 2; j <= j0 + 2; j++) for (let i = i0 - 2; i <= i0 + 2; i++) {
      const [u, v] = punkt(i, j);
      const d = Math.hypot(x + 0.5 - u, y + 0.5 - v);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        bx = x + 0.5 - u;
        by = y + 0.5 - v;
        id = (((i % N) + N) % N) * 17 + (((j % N) + N) % N);
      } else if (d < d2) d2 = d;
    }
    const e = d2 - d1,
      hot = cloud(id * 1.7, 3, 0, 53);
    const heiss = beide(x, y, 13, 55);
    if (e < 0.9) p.set(x, y, heiss > 0.56 ? HEAT[4] : heiss > 0.42 ? HEAT[3] : HEAT[1]);
    else if (e < 1.9 && heiss > 0.42) p.set(x, y, HEAT[heiss > 0.6 ? 3 : 1]);
    else if (hot > 0.72 && heiss > 0.4) p.set(x, y, HEAT[clamp(Math.round(4 - e * 0.8), 0, 3)]);
    else p.set(x, y, stufe(R, 1.9 - (bx + by) * 0.34 + (beide(x, y, 3, 54) - 0.5) * 2.4));
  }
  return p;
}

// ---------------------------------------------------------------- Decke

/**
 * Decke unter Baldachinen und Hallendächern: schwere Platten voller Ruß. 'kopf': in der Mitte hängt ein Schädel; 'grat': das Rückgrat des
 * Gewölbes läuft von Pfeiler zu Pfeiler – ein Wirbel nach dem anderen.
 */
function decke(R: Col[], seed: number, art?: 'kopf' | 'grat'): Pix {
  const p = new Pix(FEIN, FEIN);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const n = beide(x, y, 9, seed),
      s = beide(x, y, 21, seed + 1),
      f = beide(x, y, 3, seed + 2);
    let q = 1.4 + (n > 0.62 ? 0.7 : n < 0.36 ? -0.7 : 0) - (s > 0.58 ? 0.8 : 0) + (f > 0.76 ? 0.7 : 0);
    // Platten im Verband, ein Schritt breit, einen halben lang
    const v = y % 32,
      u = (x + (y < 32 ? 0 : 32)) % 64;
    if (v === 0 || u === 0) q = 0;
    else if (v === 1 || u === 1) q += 0.8;
    p.set(x, y, stufe(R, q));
  }
  if (art === 'grat') for (let y = 0; y < FEIN; y++) for (let x = 14; x < 50; x++) {
    const k = Math.floor(y / 10.667),
      t = y / 10.667 - k,
      a = x + 0.5 - 32,
      d = Math.abs(a);
    // Wirbelkörper in der Mitte, zu beiden Seiten die Querfortsätze
    const wide = t < 0.12 || t > 0.9 ? 4.6 : 6.6 + 1.4 * Math.sin(Math.PI * t) ** 2;
    const fort = Math.abs(t - 0.5) < 0.2 - (d - wide) * 0.011 && d < 15.4;
    if (d < wide || fort) {
      const lit = d < wide ? (-a * 0.8) / wide + (0.5 - t) * 1.5 : (0.5 - t) * 5 - 0.5;
      p.set(x, y, stufe(ALTBEIN, 1.6 + lit - (d < 1.2 ? 0.7 : 0) + (beide(x, y, 4, seed + 3) - 0.5) * 1.6));
    } else if (d < wide + 2.4 || (Math.abs(t - 0.62) < 0.24 && d < 17)) dunkler(p, x, y, 0.45);
  }
  if (art !== 'kopf') return p;
  const b = new Bildwerk();
  const G = new Gebein(b, ALTBEIN, 1, seed, { dirt: 0.9, much: 0.8 });
  G.schaedel(rot(0, 0, 0), at(32, 43), 1.9, { lose: true, gaps: [2, 5] });
  return davor(p, ohneSchlund(vorn(b, FEIN, FEIN), 40), 0, 0, { dx: 3, dy: 4, k: 0.4 });
}

// ---------------------------------------------------------------- Knochen des Titanen

/** Bein von nahem: Fasern der Länge nach, Poren, ein Netz feiner Risse. 'russ': vom Feuermeer schwarz gebrannt, 'horn': die Krallen, Ring um Ring gewachsen */
function titan(art: 'bein' | 'russ' | 'horn'): Pix {
  const p = new Pix(FEIN, FEIN);
  const R = art === 'bein' ? ALTBEIN : art === 'russ' ? ramp('#080606', '#130f0e', '#221b18', '#372c26', '#54453a', '#75624f') : ramp('#070607', '#121013', '#201d21', '#343035', '#514b4e', '#756c69');
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const faser = beide(x * 3, y, 9, 401),
      gross = beide(x, y, 17, 402),
      pore = beide(x, y * 0.5, 2.6, 403);
    if (art === 'horn') {
      // Jahresringe, ungleich breit; keine Fasern, sonst sähe es gemauert aus
      const r = y + 5 * beide(x, y, 21, 404) + 2 * beide(x, y, 5, 407),
        k = ((r % 16) + 16) % 16;
      p.set(x, y, stufe(R, 2.1 + (gross - 0.5) * 2.4 + (k < 1 || (k > 9 && k < 10) ? -0.9 : k < 3 ? 0.6 : 0) - (pore > 0.84 ? 0.8 : 0)));
      continue;
    }
    let q = (art === 'bein' ? 2.7 : 2) + (faser > 0.62 ? 0.7 : faser < 0.36 ? -0.8 : 0) + (gross > 0.6 ? 0.25 : gross < 0.36 ? -0.25 : 0);
    if (pore > 0.8) q -= 1.4;
    // Risse, wo zwei Wolken gleich hoch stehen
    const e = Math.abs(beide(x, y, 15, 405) - 0.5),
      o = beide(x, y, 26, 406);
    if (o > 0.5 && e < 0.022) q = art === 'russ' ? 0 : 0.6;
    else if (o > 0.5 && e < 0.05) q += 0.7;
    p.set(x, y, stufe(R, q));
  }
  return p;
}

// ---------------------------------------------------------------- Seelenschmiede

/** Mauer aus Schlackesteinen, mit eisernen Bändern zusammengehalten; Ruß läuft daran herab */
function schmiede(seed: number): Pix {
  const p = grund(bricks(seed, SCHLACKE, 16, 8, 0.12, 2), STEIN, seed);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) if (rund(x, 5, 0, seed + 3) > 0.56 + 0.2 * beide(x, y, 16, seed + 4)) dunkler(p, x, y, 0.62);
  // Schlacke: erstarrte Tropfen, die aus den Fugen quollen, glasig
  for (let k = 0; k < 5; k++) {
    const x0 = 14 + Math.floor(cloud(k * 3.3, seed, 0, 55) * 44),
      y0 = 16 * (k % 4) + 15,
      L = 4 + Math.floor(cloud(k * 3.3, seed, 4, 56) * 9);
    for (let j = 0; j < L; j++) {
      const w = j < L - 3 ? 1.2 : 1.9 - Math.max(0, j - L + 2);
      for (let i = -2; i <= 2; i++) if (Math.abs(i) <= w) p.set(x0 + i, y0 + j, i < 0 && j > L - 4 ? SCHLACKE[5] : SCHLACKE[i > 0 ? 0 : 1]);
    }
  }
  blech(p, 0, 0, 10, FEIN, seed + 7, { q: 2, rost: 0.4 });
  for (let y = 0; y < FEIN; y++) dunkler(p, 10, y, 0.4), dunkler(p, 11, y, 0.66);
  for (let y = 5; y < FEIN; y += 16) niete(p, 3, y);
  return p;
}

/** Windleitung der Blasebälge: ein genietetes Rohr läuft die Wand entlang, mit Schellen, an einer Naht bläst Schwefel heraus */
function rohr(): Pix {
  const p = schmiede(1225);
  const y0 = 18,
    H = 27;
  for (let x = 0; x < FEIN; x++) for (let y = y0; y < y0 + H + 5; y++) {
    if (y >= y0 + H) {
      dunkler(p, x, y, y < y0 + H + 3 ? 0.35 : 0.6);
      continue;
    }
    const v = ((y + 0.5 - y0) / H) * 2 - 1;
    const schelle = x % 32 < 6;
    let q = 3.2 - 2.6 * Math.abs(v + 0.36) ** 1.3 + (schelle ? 0.7 : 0) + (x % 32 === 0 ? 1 : x % 32 === 5 || x % 32 === 6 ? -1.6 : 0);
    if (v > 0.86) q = 0;
    q += clamp((beide(x, y, 6, 61) - beide(x + 1, y + 1, 6, 61)) * 7, -0.8, 0.8);
    const rost = beide(x, y, 6, 62) * 0.6 + beide(x, y, 2.6, 65) * 0.4 + (v > 0.3 ? 0.1 : 0) > 0.6;
    p.set(x, y, stufe(rost ? ROST : EISEN, q));
  }
  for (const x of [1, 33]) for (const y of [y0 + 3, y0 + 11, y0 + 19]) niete(p, x, y);
  // gelber Saum, wo es undicht ist
  for (let y = 0; y < 20; y++) for (let x = 40; x < 60; x++) {
    const d = Math.hypot(x - 49, (y - 9) * 1.1) + (beide(x, y, 4, 63) - 0.5) * 9;
    if (d < 7) p.set(x, y + y0 + 2, stufe(SCHWEFEL, 3.6 - d * 0.42 + (beide(x, y, 3, 64) - 0.5) * 2));
  }
  p.rect(48, y0 + 8, 2, 6, VOID);
  return p;
}

/** Pfeiler, dessen Kanten in Eisen stecken; im Feld dazwischen eine Kette über Kreuz. top: der Kragen mit den Haken */
function schmiedePfeiler(top: boolean): Pix {
  const p = grund(bricks(1227, SCHLACKE, 32, 16, 0.12, 1), STEIN, 1227);
  for (let y = 0; y < FEIN; y++) for (let x = 11; x < 53; x++) {
    const e = Math.min(x - 11, 52 - x);
    if (e < 3) dunkler(p, x, y, x < 32 ? 0.35 + e * 0.15 : 0.6 + e * 0.1);
  }
  blech(p, 0, 0, 11, FEIN, 71, { rost: 0.36 });
  blech(p, 53, 0, 11, FEIN, 72, { q: 1.7, rost: 0.36 });
  for (let y = 4; y < FEIN; y += 12) {
    niete(p, 4, y);
    niete(p, 57, y);
  }
  const b = new Bildwerk(),
    fe = iron(73, ROST.slice(0, 5), 0.36),
    E = EISEN.slice(0, 6);
  if (!top) for (const s of pair) chain(b, at(32 - s * 24, -6, 2 + s), at(32 + s * 24, 70, 2 + s), 3, E, fe);
  else {
    blechband(p, 0, 26);
    for (const x of [16, 48]) {
      b.orb(at(x, 25, 5), [3, 3, 2], E, fe);
      b.path([at(x, 27, 5), at(x + 1, 38, 7), at(x - 4, 46, 9), at(x - 9, 41, 9), at(x - 8, 36, 8)], (t) => 2.1 - 1.6 * t ** 3, E, fe, { step: 5 });
    }
  }
  return davor(p, vorn(b, FEIN, FEIN), 0, 0, { dx: 3, dy: 4, k: 0.45 });
}
/** breites Band über die ganze Kachel */
function blechband(p: Pix, y: number, h: number): void {
  blech(p, 0, y, FEIN, h, 74, { q: 2.4, rost: 0.32 });
  for (let x = 6; x < FEIN; x += 13) for (const v of [y + 4, y + h - 8]) niete(p, x, v);
  for (let x = 0; x < FEIN; x++) for (let j = 0; j < 4; j++) dunkler(p, x, y + h + j, 0.4 + j * 0.14);
}

/** Decke der Schmiede: eiserne Träger über verrußten Bohlen */
function schmiedeDecke(): Pix {
  const p = new Pix(FEIN, FEIN);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const k = Math.floor(y / 10.67);
    const f = y % 10.67 < 1.1;
    const n = beide(x, y * 4, 13, 81 + k);
    p.set(x, y, stufe(SCHLACKE, f ? 0 : 1.4 + (n > 0.62 ? 0.9 : n < 0.34 ? -0.9 : 0)));
  }
  for (const x of [4, 36]) {
    blech(p, x, 0, 15, FEIN, 83 + x, { q: 1.9, rost: 0.44 });
    for (let y = 0; y < FEIN; y++) {
      for (const [u, k] of [[4, 0.5], [5, 0.7], [10, 0.7]]) dunkler(p, x + u, y, k);
      dunkler(p, x + 15, y, 0.35);
      dunkler(p, x + 16, y, 0.6);
    }
    for (let y = 6; y < FEIN; y += 16) niete(p, x + 6, y);
  }
  return p;
}

/** Boden der Schmiede: Eisenplatten, verschrammt, mit Spritzern erstarrter Schlacke */
function schmiedeBoden(): Pix {
  const p = new Pix(FEIN, FEIN);
  for (const [x, y] of [[0, 0], [32, 0], [0, 32], [32, 32]]) {
    blech(p, x, y, 32, 32, 91 + x + y * 3, { q: 1.7, rost: 0.34 });
    for (const [u, v] of [[3, 3], [25, 3], [3, 25], [25, 25]]) niete(p, x + u, y + v);
    // Schrammen
    for (let k = 0; k < 3; k++) {
      const a = cloud(k * 2.7, x + y * 2, 0, 92) * 3,
        c = [x + 7 + cloud(k * 2.7, x + y, 1, 93) * 16, y + 7 + cloud(k * 2.7, x + y, 2, 94) * 16];
      for (let t = -6; t < 6; t++) p.set(clamp(c[0] + Math.cos(a) * t, x + 2, x + 29), clamp(c[1] + Math.sin(a) * t, y + 2, y + 29), EISEN[t > 3 ? 3 : 4]);
    }
  }
  for (const [cx, cy, r] of [[20, 44, 6], [47, 14, 4.4], [52, 50, 3]]) for (let y = cy - 9; y < cy + 9; y++) for (let x = cx - 9; x < cx + 9; x++) {
    const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) + (beide(x, y, 5, 95) - 0.5) * 7;
    if (d < r) p.set(x, y, stufe(SCHLACKE, 2 - (x - cx + y - cy) * 0.22 + (beide(x, y, 3, 96) - 0.5) * 2));
    else if (d < r + 1.4) dunkler(p, x, y, 0.55);
  }
  return p;
}

// ---------------------------------------------------------------- Kerker

/** Kerkermauer: große, kalte Quader; unten steht die Nässe darin. kratz: die Striche der Gefangenen, und wo ihnen die Nägel abbrachen */
function kerker(seed: number, kratz: boolean): Pix {
  const p = grund(bricks(seed, KERKER, 16, 16, 0.12, 3), STEIN, seed);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    if (rund(x, 3, 0, seed + 5) * 0.6 + 0.4 * beide(x, y, 15, seed + 6) > 0.6) dunkler(p, x, y, 0.72);
  }
  if (!kratz) return p;
  const ritz = (x0: number, y0: number, x1: number, y1: number): void => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n),
        y = Math.round(y0 + ((y1 - y0) * i) / n);
      p.set(x, y, KERKER[0]);
      p.set(x + 1, y, KERKER[5]);
    }
  };
  for (const [x, y, n] of [[5, 7, 2], [6, 22, 3], [38, 4, 1], [36, 38, 2]]) for (let g = 0; g < n; g++) {
    const X = x + g * 13;
    if (X > 54) break;
    for (let k = 0; k < 4; k++) ritz(X + k * 2.6, y + (k & 1), X + k * 2.6 + 0.4, y + 9 - (k === 2 ? 2 : 0));
    ritz(X - 2, y + 7, X + 9, y + 2);
  }
  // vier Finger, die abrutschen
  for (let k = 0; k < 4; k++) {
    const x = 12 + k * 3.6,
      L = [15, 20, 18, 11][k];
    for (let j = 0; j < L; j++) {
      const X = Math.round(x + Math.sin(j * 0.2 + k) * 0.8),
        Y = 41 + (k === 0 ? 2 : k === 3 ? 3 : 0) + j;
      if (Y < FEIN) p.set(X, Y, BLUT[j < 3 ? 2 : j < L * 0.6 ? 1 : 0]);
      if (j < 4 && Y < FEIN) p.set(X + 1, Y, BLUT[1]);
    }
  }
  return p;
}

/** Zelle: hinter den Stäben einer, der noch lebt – oder auch nicht; seine Finger liegen um das Eisen */
function zelle(): Pix {
  const p = kerker(1231, false);
  for (let y = 6; y < 60; y++) for (let x = 9; x < 55; x++) {
    const e = Math.min(x - 9, y - 6, 54 - x, 59 - y);
    p.set(x, y, e === 0 ? KERKER[x === 9 || y === 6 ? 0 : 5] : e < 3 ? KERKER[x < 12 || y < 9 ? 1 : 3] : VOID);
  }
  const b = new Bildwerk();
  const HAUT = ramp('#101211', '#2a2f2b', '#4a514a', '#717a6e', '#9aa292');
  const G = new Gebein(b, HAUT, 1.1, 101, { much: 0.4 });
  G.schaedel(rot(-8, 6, 7), at(32, 35, -6), 1.75, { jaw: 0.9, gaps: [2, 6] });
  b.path([at(14, 62, -9), at(19, 48, -8), at(31, 41, -9), at(44, 48, -8), at(50, 62, -9)], [4.6, 4.6], HAUT, (t) => void (t.l -= 0.18), { step: 4 });
  const fe = iron(103, ROST.slice(0, 5), 0.4),
    E = EISEN.slice(0, 6);
  for (const x of [16, 24, 32, 40, 48]) b.bar(at(x, 4, 4), at(x, 62, 4), 1.7, 1.7, E, fe);
  for (const y of [18, 47]) b.slab(at(32, y, 5), [23, 1.6, 1], E, fe);
  // die Hände: vier Finger um den Stab, der Daumen dahinter
  const Gh = new Gebein(b, ALTBEIN, 1.05, 102, { much: 0.3, dirt: 0.9 });
  for (const [x, y] of [[16, 34], [48, 29]]) for (let k = 0; k < 4; k++) {
    b.path([at(x - 4.4, y + k * 2.7 - 1, 3), at(x - 1.6, y + k * 2.7 - 1.4, 7), at(x + 2, y + k * 2.7 - 0.8, 7), at(x + 3.6, y + k * 2.7, 4)], [1.3, 1], ALTBEIN, Gh.B, { group: 300 + k + x, step: 2 });
  }
  return davor(p, vorn(b, FEIN, FEIN), 0, 0, { dx: 2, dy: 2, k: 0.6 });
}

/** Ketten an der Wand; in einer Schelle hängt noch ein Unterarm */
function ketten(): Pix {
  const p = kerker(1232, false);
  const b = new Bildwerk(),
    fe = iron(111, ROST.slice(0, 5), 0.44),
    E = EISEN.slice(0, 6);
  for (const [x, L] of [[17, 25], [45, 33]]) {
    b.slab(at(x, 6, 2), [4.4, 3.4, 1.4], E, fe);
    b.orb(at(x, 7, 4), [2.4, 2.4, 1.6], E, fe);
    chain(b, at(x, 8, 5), at(x, L, 5), 2.2, E, fe);
    b.tube(rot(0, 90, 0), at(x, L + 4, 5), [0, 0, 0], 4.2, 2.1, E, { tex: (t) => fe(t, [t.x + x, t.z, t.y], 0) });
  }
  const G = new Gebein(b, ALTBEIN, 1.15, 112, { much: 0.7, dirt: 0.8 });
  G.hand(rot(0, 8, 4), at(45, 33, 5), 1, 0.35, 0.8);
  for (const s of pair) b.bar(at(45 + s * 1.3, 40, 5), at(45 + s * 1.9, 55 + s * 2, 4), 1.2, 1.4, ALTBEIN, G.B);
  return davor(p, vorn(b, FEIN, FEIN), 0, 0, { dx: 3, dy: 3, k: 0.5 });
}

/** Kerkerpfeiler: vier Quader, um den Leib ein eiserner Ring mit Dornen. top: der Kämpfer, daran blanke Haken für Köpfe */
function kerkerPfeiler(top: boolean): Pix {
  const p = grund(bricks(1233, KERKER, 32, top ? 32 : 16, 0.1, 2), STEIN, 1233);
  for (let y = 0; y < FEIN; y++) for (const [x, k] of [[0, 1.25], [1, 1.12], [62, 0.7], [63, 0.5]]) if (k < 1) dunkler(p, x, y, k);
  if (top) for (let y = 0; y < 18; y++) for (let x = 0; x < FEIN; x++) {
    p.set(x, y, stufe(KERKER, y === 0 ? 5 : y < 3 ? 4 : y === 8 ? 1 : y === 9 ? 4 : y > 15 ? 0.6 : 2.6 + (beide(x, y, 6, 121) - 0.5) * 2));
  }
  const b = new Bildwerk(),
    fe = iron(122, ROST.slice(0, 5), 0.42),
    E = EISEN.slice(0, 6);
  const y0 = top ? 40 : 30;
  blech(p, 0, y0, FEIN, 11, 123, { q: 2.3, rost: 0.4 });
  for (let x = 0; x < FEIN; x++) for (let j = 0; j < 3; j++) dunkler(p, x, y0 + 11 + j, 0.42 + j * 0.16);
  for (let k = 0; k < 4; k++) b.path([at(8 + k * 16, y0 + 4, 1), at(8 + k * 16, y0 + 6, 9), at(8 + k * 16 + (k & 1 ? 1 : -1), y0 + 19, 14)], (t) => 3.2 * (1 - t) + 0.3, E, fe, { step: 4 });
  return davor(p, vorn(b, FEIN, FEIN), 0, 0, { dx: 2, dy: 4, k: 0.5 });
}

/** Kerkerboden: Platten, dazwischen eine Rinne, in der es schwarz geworden ist */
function kerkerBoden(): Pix {
  const p = grund(floor(1235, 0, KERKER, [KERKER[1]]), STEIN, 1235);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const n = beide(x, y, 17, 131);
    if (n > 0.6) p.set(x, y, stufe(BLUT, (n - 0.6) * 5 + (beide(x, y, 4, 132) - 0.5) * 2));
    else if (n > 0.55) dunkler(p, x, y, 0.62);
  }
  return p;
}

// ---------------------------------------------------------------- Terrassen

/** Knochen, groß und alt: Maserung, Risse, in den Tiefen Ruß */
const riese =
  (seed: number): Skin =>
  (t, w) => {
    const n = cloud(w[0] / 7, w[1] / 7, w[2] / 7, seed);
    t.l = t.l * 0.94 + (n > 0.64 ? 0.07 : n < 0.34 ? -0.1 : 0);
    const c = crack(w, seed + 2, 15, 1.2);
    if (c > 0) return ALTBEIN[c > 1 ? 0 : 1];
    if (c < 0) t.l += 0.1;
  };

/** Bein der Pfeiler: ohne die hellsten Stufen – an ihnen hängen Fackeln */
const PFEILERBEIN = ALTBEIN.slice(0, 5);
/** Pfeiler aus Wirbeln des Titanen: zwei je Schritt, mit Dornfortsätzen. top: der oberste trägt das Dach mit gespreizten Klauen */
function wirbelPfeiler(top: boolean): Pix {
  const p = new Pix(FEIN, FEIN);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) p.set(x, y, OBSID[beide(x, y, 8, 141) > 0.62 ? 1 : 0]);
  const b = new Bildwerk();
  const S = riese(142);
  const wirbel = (y: number, g: number): void => {
    b.orb(at(32, y - 11, 0), [21, 3.6, 14], PFEILERBEIN, (t, w, up) => ((t.l += up > 0.2 ? 0.16 : 0), S(t, w, up)), { group: g });
    b.orb(at(32, y + 11, 0), [21, 3.6, 14], PFEILERBEIN, (t, w, up) => ((t.l -= 0.12), S(t, w, up)), { group: g });
    b.orb(at(32, y, -2), [16.5, 12.6, 13], PFEILERBEIN, (t, w, up) => ((t.l -= Math.abs(t.y) < 6 ? 0.1 : 0), S(t, w, up)), { group: g });
    for (const s of pair) b.path([at(32 + s * 13, y - 2, 4), at(32 + s * 22, y + 1, 6), at(32 + s * 30, y + 6, 4)], (t) => 5.4 * (1 - t) ** 0.7 + 1.2, PFEILERBEIN, S, { group: g + 1 + s, step: 4 });
    b.path([at(32, y - 4, 10), at(32, y + 3, 17), at(32, y + 12, 18)], (t) => 4.4 * (1 - t) + 1, PFEILERBEIN, (t, w, up) => ((t.l += 0.08), S(t, w, up)), { group: g + 3, step: 4 });
  };
  if (!top) {
    for (const y of [-17, 15, 47, 79]) wirbel(y, 1000 + y);
  } else {
    wirbel(47, 2047);
    wirbel(79, 2079);
    for (let k = 0; k < 6; k++) {
      const x = 7 + k * 10;
      b.path([at(32 + (x - 32) * 0.5, 32, 6), at(x, 20, 10), at(x + (x - 32) * 0.12, 6, 13), at(x + (x - 32) * 0.06, -3, 9)], (t) => 4.2 - 2 * t, PFEILERBEIN, S, { group: 2100 + k, step: 5 });
    }
    b.orb(at(32, 33, 0), [23, 6, 12], PFEILERBEIN, S, { group: 2200 });
  }
  return davor(p, vorn(b, FEIN, FEIN), 0, 0, { dx: 2, dy: 2, k: 0.7 });
}

/** Kraterwand der Terrassen: in den Fels sind Schädel gemauert, Reihe über Reihe, manche sind herausgebrochen */
function schaedelwand(): Pix {
  const o = grund(hellRock(1239), FELS, 1239);
  const b = new Bildwerk();
  for (let j = 0; j < 4; j++) for (let k = -1; k < 4; k++) {
    const K = (k + 4) % 4,
      n = (s: number): number => cloud(K * 3.7, j * 2.9, 0, s);
    const x = k * 16 + (j & 1 ? 16 : 8),
      y = j * 16 + 14;
    const leer = n(151) > 0.7;
    for (let v = -13; v < 3; v++) for (let u = -8; u < 8; u++) {
      const d = Math.hypot(u + 0.5, (v + 5.5) * 0.98) + (beide(x + u, y + v, 4, 152) - 0.5) * 2;
      if (d < 7.6) o.set(((x + u) % FEIN + FEIN) % FEIN === x + u ? x + u : -1, y + v, d > 6.6 ? OBSID[1] : VOID);
    }
    if (leer) continue;
    new Gebein(b, ALTBEIN, 1, 160 + K + j * 4, { dirt: 0.9, much: 0.9 }).schaedel(rot((n(153) - 0.5) * 34, (n(154) - 0.5) * 16, (n(155) - 0.5) * 26), at(x, y, 0), 1.14, { lose: true, gaps: [Math.floor(n(156) * 6)], hole: n(157) > 0.6 ? [1.6, 9, 2, 1.3] : undefined });
  }
  return davor(o, ohneSchlund(vorn(b, FEIN, FEIN), 0), 0, 0, { dx: 1, dy: 2, k: 0.5 });
}

// ---------------------------------------------------------------- Pyramide

/** Pfeiler der Insel: geriefter Obsidian, in jeder zweiten Rille Zeichen aus Schwefelgold */
function goldPfeiler(top: boolean): Pix {
  const p = grund(pillar(top, OBSID), ZIER, 1240);
  const ZEICHEN = [['XXX', 'X.X', 'XXX', '.X.'], ['X.X', '.X.', 'X.X', 'XXX'], ['.X.', 'XXX', '.X.', 'X.X'], ['X..', 'XXX', '..X', '..X']];
  for (let c = 0; c < 4; c += 2) for (let k = 0; k < (top ? 2 : 4); k++) {
    const z = ZEICHEN[(c * 3 + k * 5 + (c & k)) % 4],
      x0 = 5 + c * 16,
      y0 = 5 + k * 15;
    if (y0 > (top ? 26 : 54)) break;
    z.forEach((r, j) => [...r].forEach((ch, i) => {
      if (ch !== 'X') return;
      const matt = beide(x0 + i * 2, y0 + j * 2, 5, 171) < 0.42;
      p.set(x0 + i * 2, y0 + j * 2, SCHWEFEL[matt ? 1 : 3]);
      p.set(x0 + i * 2 + 1, y0 + j * 2, SCHWEFEL[matt ? 1 : 2]);
      p.set(x0 + i * 2, y0 + j * 2 + 1, SCHWEFEL[matt ? 1 : 3]);
      p.set(x0 + i * 2 + 1, y0 + j * 2 + 1, SCHWEFEL[matt ? 1 : 2]);
    }));
  }
  return p;
}

/** Stirn der oberen Pyramidenstufen: ein Fries aus Schädeln in schwarzem Stein. Eine Stufe zeigt die halbe Kachel */
function fries(): Pix {
  const p = new Pix(FEIN, FEIN);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const v = y % 32,
      n = beide(x, y, 5, 181);
    let q = v < 2 ? 5 : v < 5 ? 3.6 : v === 5 ? 0 : v > 29 ? 2.6 : v > 27 ? 3.4 : 0.4;
    if (v < 5 && x % 32 > 30) q = 0.6;
    q += (n - 0.5) * 1.4;
    p.set(x, y, stufe(OBSID, q));
  }
  const b = new Bildwerk();
  for (let j = 0; j < 2; j++) for (let k = 0; k < 5; k++) {
    const n = (s: number): number => cloud(k * 3.1, j * 2.3, 0, s);
    new Gebein(b, ALTBEIN, 1, 190 + k + j * 5, { dirt: 0.8, much: 0.8 }).schaedel(rot((n(182) - 0.5) * 16, 4, (n(183) - 0.5) * 12), at(6.4 + k * 12.8, j * 32 + 26.6, 0), 1.44, { lose: true, gaps: [Math.floor(n(184) * 7)] });
  }
  return davor(p, ohneSchlund(vorn(b, FEIN, FEIN), 0), 0, 0, { dx: 1, dy: 1, k: 0.5 });
}

export const hoelleOrteFein: Fein = {
  [T.HELL_EISEN]: eisen,
  [T.HELL_KOHLE]: kohle,
  [T.HELL_DECKE]: () => decke(DACH, 1223),
  [T.HELL_DECKE2]: () => decke(DACH, 1223, 'kopf'),
  [T.TITAN_BEIN]: () => titan('bein'),
  [T.TITAN_RUSS]: () => titan('russ'),
  [T.TITAN_HORN]: () => titan('horn'),
  [T.SM_WAND]: () => schmiede(1224),
  [T.SM_ROHR]: rohr,
  [T.SM_PFEILER]: () => schmiedePfeiler(false),
  [T.SM_PFEILER_TOP]: () => schmiedePfeiler(true),
  [T.SM_DECKE]: schmiedeDecke,
  [T.SM_BODEN]: schmiedeBoden,
  [T.KE_WAND]: () => kerker(1230, false),
  [T.KE_WAND2]: () => kerker(1230, true),
  [T.KE_ZELLE]: zelle,
  [T.KE_KETTEN]: ketten,
  [T.KE_PFEILER]: () => kerkerPfeiler(false),
  [T.KE_PFEILER_TOP]: () => kerkerPfeiler(true),
  [T.KE_DECKE]: () => decke(KERKER.slice(0, 4), 1236),
  [T.KE_GRAT]: () => decke(KERKER.slice(0, 4), 1236, 'grat'),
  [T.KE_BODEN]: kerkerBoden,
  [T.TE_PFEILER]: () => wirbelPfeiler(false),
  [T.TE_PFEILER_TOP]: () => wirbelPfeiler(true),
  [T.TE_SCHAEDEL]: schaedelwand,
  [T.PY_PFEILER]: () => goldPfeiler(false),
  [T.PY_PFEILER_TOP]: () => goldPfeiler(true),
  [T.PY_FRIES]: fries,
};
