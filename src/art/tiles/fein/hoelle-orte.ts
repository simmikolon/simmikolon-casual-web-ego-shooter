// Die Hölle, Ort für Ort: Seelenschmiede (Schlacke und genietetes Eisen), Kerker (kalter, zerkratzter Stein), Terrassen (Wirbel und Schädel
// des Titanen), Pyramide (Obsidian mit Schwefelgold, ein Fries aus Schädeln). Dazu, was die Feuerschalen brauchen, und die Decke unter allen
// Dächern. Diese Kacheln gibt es nur fein; ihre Farben sind Schwarz, Knochen, Stahl und Schwefel – Rot hat die Karte schon genug.
import { Pix, hex, ramp, type Col } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { Gebein } from '../../deko/gebein';
import { ALTBEIN, chain } from '../../deko/hoelle';
import { Bildwerk, cloud, crack, iron, rot, type Skin } from '../../deko/werkzeug';
import { flamme } from '../../deko/licht';
import { HEAT } from '../common';
import { OBSID } from '../hoelle';
import { T } from '../ids';
import { EISEN, ROST } from './hoelle';
import { HALLE, hallenmauer } from './hoelle-bau';
import { kraterfels, kraterlicht } from './hoelle-fels';
import { obsidianpfeiler } from './hoelle-obsidian';
import { GEPFLASTERT } from './krypta-boeden';
import { Meissel, rauschen, zellen, type Strich } from './meissel';
import { FEIN, davor, dunkler, ohneSchlund, ort, rund, schein, vorn, type Fein } from './werk';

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

/** Eisen der Feuerschalen: getriebenes Blech, Delle an Delle vom Hammer, zwei Bahnen übereinander genietet; in den Dellen sitzt der Rost */
function eisen(): Pix {
  const m = new Meissel([EISEN, ROST]);
  const delle = zellen(1221, 10),
    rost = rauschen(1222, 5, 4),
    frass = rauschen(1248, 16),
    korn = rauschen(1249, 28);
  m.alle((x, y, i) => {
    const v = y % 32;
    const [a, b, k] = delle(x, y);
    m.h[i] = 3 + Math.min(1, a * a * 2.4) - (b - a < 0.08 ? -0.3 : 0);
    m.ton[i] = (cloud(k * 1.7 + 0.5, 0.5, 0, 1250) - 0.5) * 0.9;
    // der Rand der oberen Bahn liegt über der unteren
    if (v < 9) m.h[i] += 1;
    if (v < 1) (m.h[i] = 1), (m.ton[i] = -1);
    else if (v > 8 && v < 10) (m.h[i] -= 1.2), (m.ton[i] -= 0.8);
    const q = rost(x, y) * 0.6 + frass(x, y) * 0.4 + (v > 9 && v < 15 ? 0.06 : 0) + (a < 0.3 ? 0.04 : 0);
    if (q > 0.51) {
      m.stoff[i] = 1;
      m.h[i] -= 0.3 + (korn(x, y) > 0.6 ? 0.8 : 0);
      m.ton[i] -= q > 0.6 ? 0.1 : 0.7;
    }
  });
  const p = m.bild({ base: 2.4 });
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
  const m = new Meissel([R]).quader(Meissel.verband(64, 32), seed, { rau: 0.7, platten: 5, kante: 2.4, scharten: 3.4, ton: 0.4, wackel: 1.6 });
  const russ = rauschen(seed + 1, 4),
    zehr = rauschen(seed + 2, 15),
    korn = rauschen(seed + 3, 26);
  m.riss(14, 6, 0.8, 26, seed + 4);
  m.riss(50, 40, 2.4, 28, seed + 5);
  m.alle((x, y, i) => {
    // Ruß in Wolken; wo er am dicksten liegt, sieht man vom Stein nichts mehr
    const v = russ(x, y) * 0.7 + zehr(x, y) * 0.3;
    if (v > 0.6) (m.ton[i] -= 0.8), (m.h[i] = m.h[i] * 0.7 + 0.9);
    else if (v < 0.4) m.ton[i] += 0.4;
    if (korn(x, y) > 0.88) m.h[i] -= 0.8;
  });
  const p = m.bild({ base: 1.6 });
  if (art === 'grat') {
    // Wirbel an Wirbel: Körper, zwei Querfortsätze, in der Mitte der Dorn
    const b = new Bildwerk(),
      R = riese(seed + 6),
      S: Skin = (t, q, up) => ((t.l = t.l * 0.86 - 0.06), R(t, q, up)),
      H = FEIN / 6;
    for (let k = -1; k < 7; k++) {
      const y = (k + 0.5) * H,
        w = (n: number): number => cloud(((k + 6) % 6) * 3.1 + 0.5, n, 0, seed + 7) - 0.5;
      b.orb(at(32, y, 0), [6.6, 4.9, 5], PFEILERBEIN, S, { group: 100 + k * 4 });
      for (const s of pair) b.path([at(32 + s * 4, y - 1, 1), at(32 + s * 10, y + w(1 + s) * 2, 2), at(32 + s * (15 + w(4 + s) * 5), y + 1 + w(8 + s) * 3, 0)], (t) => 2.3 - 1.3 * t, PFEILERBEIN, (t, q, up) => ((t.l -= 0.2), S(t, q, up)), { group: 101 + k * 4 + (s > 0 ? 1 : 0), step: 3 });
      b.path([at(32, y - 3, 4), at(32 + w(3), y + 4, 8)], [2, 1.1], PFEILERBEIN, S, { group: 103 + k * 4, step: 2 });
    }
    return davor(p, vorn(b, FEIN, FEIN), 0, 0, { dx: 3, dy: 3, k: 0.45 });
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
  const R = art === 'bein' ? ALTBEIN : art === 'russ' ? ramp('#080606', '#130f0e', '#221b18', '#372c26', '#54453a', '#75624f') : ramp('#070607', '#121013', '#201d21', '#343035', '#514b4e', '#756c69');
  const m = new Meissel([R]);
  const faser = rauschen(1251, 26, 3),
    strang = rauschen(1252, 11, 2),
    zug = rauschen(1253, 4),
    fleck = rauschen(1254, 6, 3),
    pore = zellen(1255, 14, 6),
    platte = zellen(1256, 4, 2);
  m.alle((x, y, i) => {
    const X = x + (zug(x, y) - 0.5) * 9,
      Y = y + (zug(y, x) - 0.5) * 9;
    const [a, , k] = pore(X, y),
      [, , l] = platte(X, Y),
      w = cloud(l * 1.9 + 0.5, 0.5, 0, 1257);
    if (art === 'horn') {
      // Jahresringe, ungleich breit, jeder schiebt sich über den nächsten
      const r = (((Y + strang(x, y) * 3) % 64) + 64) % 64,
        B = [0, 9, 14, 25, 33, 38, 49, 57, 64],
        n = B.findIndex((q) => r < q) - 1,
        t = (r - B[n]) / (B[n + 1] - B[n]);
      m.h[i] = 2.4 + t * 2.2 + (faser(X, y) - 0.5) * 1.2 - (a < 0.2 ? 1 : 0);
      m.ton[i] = (cloud(n * 2.3 + 0.5, 0.5, 0, 1258) - 0.5) * 1.2 + (fleck(x, y) > 0.64 ? 0.4 : fleck(x, y) < 0.36 ? -0.5 : 0) - 0.3;
      return;
    }
    // Stränge laufen der Länge nach, Wulst neben Furche, darauf die feinen Fasern
    const S = strang(X, y);
    m.h[i] = 3 + (S - 0.5) * 6 + (faser(X, y) - 0.5) * 2;
    if (Math.abs(S - 0.46) < 0.035 && fleck(y, x) > 0.4) m.h[i] -= 1.6;
    // Poren sind längliche Löcher
    const loch = cloud(k * 1.3 + 0.5, 0.5, 0, 1259);
    if (loch > 0.5 && a < loch * 0.26) m.h[i] -= 1.8;
    m.ton[i] = (w - 0.5) * 0.7 + (fleck(x, y) > 0.62 ? 0.3 : fleck(x, y) < 0.38 ? -0.5 : 0) - (S < 0.4 ? 0.5 : 0);
  });
  // Risse laufen mit den Fasern, nie quer
  if (art !== 'horn') for (const [x, y, L] of [[14, 6, 40], [41, 30, 28]]) m.riss(x, y, 1.6, L, 1260 + x, { tief: 2.6, ast: 0.04, krumm: 0.35 });
  return m.bild({ base: art === 'bein' ? 2.8 : 2.3, k: 1 });
}

// ---------------------------------------------------------------- Seelenschmiede

/** Mauer aus Schlackesteinen, löchrig wie erkalteter Schaum */
function schlackemauer(seed: number, w = 32, hh = 16): Meissel {
  const m = new Meissel([SCHLACKE]).quader(Meissel.verband(w, hh), seed, { rau: 1.1, platten: 8, scharten: 2 });
  const blase = zellen(seed + 5, 17),
    wo = rauschen(seed + 6, 6);
  m.alle((x, y, i) => {
    const [a, , k] = blase(x, y),
      r = (cloud(k * 1.3 + 0.5, 0.5, 0, seed + 7) - 0.45) * 0.8;
    if (!m.fuge[i] && wo(x, y) > 0.42 && a < r) m.h[i] -= 1.8;
    // Ruß: am dicksten, wo er in Schwaden stand
    if (wo(y, x) > 0.6) m.ton[i] -= 0.7;
  });
  m.riss(26, 6, 1.4, 24, seed + 8);
  return m.fahnen(seed + 9, -0.7, 0, 999, 0.34);
}
/** ... mit eisernen Bändern zusammengehalten; m = eine Mauer, in die schon etwas gebrochen ist */
function schmiede(seed: number, m = schlackemauer(seed)): Pix {
  const p = m.bild({ base: 2.3 });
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

/** Esse: ein Maul in der Mauer, aus Keilsteinen gemauert, mit eisernen Zähnen; dahinter liegen Kohlen, und in ihnen steht das Feuer */
function esse(): Pix {
  const m = schlackemauer(1226);
  const n = rauschen(1241, 9);
  const CX = 34,
    R = 16,
    YS = 33,
    UNTEN = 58;
  const drin = (x: number, y: number): number => (y > UNTEN ? UNTEN - y : R - (y < YS ? Math.hypot(x - CX, (y - YS) * 1.06) : Math.abs(x - CX)));
  m.alle((x, y, i) => {
    const d = drin(x, y) + (n(x, y) - 0.5) * 0.8;
    if (d < -6.4) return;
    m.ton[i] = 0;
    m.fest[i] = -1;
    if (d > 0) return void ((m.h[i] = -2), (m.fest[i] = VOID));
    if (y > UNTEN) {
      // Schwelle
      m.h[i] = y < UNTEN + 4 ? 5.4 : 0.6;
      m.ton[i] = 0.5;
      return;
    }
    // Keilsteine: ihre Fugen zeigen zur Mitte
    const u = y < YS ? (Math.atan2(YS - y, x - CX) / Math.PI) * 9 : (y - YS) / 6.3 + (x < CX ? 0.5 : 0),
      f = Math.abs(u - Math.round(u)) * 6;
    m.h[i] = d < -5.6 ? 0.6 : 5 - (f < 0.6 ? 2.4 : 0) + Math.min(0, d + 1) * 0.1 + (n(y, x) - 0.5) * 1.4;
    m.ton[i] = 0.4 + (cloud(Math.round(u + 0.5) * 1.7 + (x < CX ? 20 : 0), y < YS ? 1 : 5, 0, 1242) - 0.5) * 1.4 - (d > -2 ? 0.7 : 0);
  });
  const p = schmiede(1226, m);
  // ---- Kohlen, darüber die Glut an der Rückwand
  const K = kohle();
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    if (drin(x + 0.5, y + 0.5) + (n(x + 0.5, y + 0.5) - 0.5) * 0.8 <= 0) continue;
    const oben = 47 + (rund(x, 7, 0, 1243) - 0.5) * 7,
      j = (y * FEIN + x) * 4;
    if (y > oben) p.d.set(K.d.subarray(j, j + 4), j);
    else {
      const t = 1 - (oben - y) / 15 + (beide(x, y, 6, 1244) - 0.5) * 0.7;
      if (t > 0.2) p.set(x, y, HEAT[clamp(Math.floor(t * 2.6 - 0.4), 0, 2)]);
    }
  }
  const FEUER = [HEAT[1], HEAT[2], HEAT[3], HEAT[5]];
  for (const [x, h, f] of [[25, 11, 1], [43, 13, 2], [34, 18, 0], [29, 8, 2], [39, 9, 1]]) flamme(p, x, 52, h, f, FEUER);
  // ---- Zähne: oben fünf, unten vier, geschmiedet und verrostet
  const b = new Bildwerk(),
    fe = iron(1245, ROST.slice(0, 5), 0.4),
    E = EISEN.slice(0, 6);
  for (const [k, x] of [22, 28, 34, 40, 46].entries()) {
    const y0 = YS - Math.sqrt(Math.max(0, R * R - (x - CX) ** 2)) * 0.94;
    b.path([at(x, y0 - 2, 2), at(x + (k & 1 ? 0.6 : -0.6), y0 + 10 - Math.abs(k - 2), 4)], (t) => 2.5 * (1 - t) + 0.3, E, fe, { step: 3, group: 10 + k });
  }
  for (const [k, x] of [24, 31, 38, 45].entries()) b.path([at(x, 60, 2), at(x + (k & 1 ? -0.6 : 0.6), 51 - (k & 1), 4)], (t) => 2.4 * (1 - t) + 0.3, E, fe, { step: 3, group: 20 + k });
  davor(p, vorn(b, FEIN, FEIN), 0, 0, { dx: 1, dy: 2, k: 0.6 });
  schein(p, CX, 44, 31, [1.6, 1.1, 0.8]);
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
  const p = schlackemauer(1227, 64, 32).bild({ base: 2.3 });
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

/** Kalter Stein des Kerkers, grob behauen: auf manchen Quadern stehen noch die Hiebe */
function kerkerstein(seed: number, w: number, hh: number): Meissel {
  const m = new Meissel([KERKER]).quader(Meissel.verband(w, hh), seed, { rau: 0.9, platten: 6, scharten: 2.4, kante: 2.2 });
  const wo = rauschen(seed + 5, 4),
    zug = rauschen(seed + 6, 9),
    korn = rauschen(seed + 7, 26);
  m.alle((x, y, i) => {
    if (m.fuge[i]) return;
    const f = (((x * 0.7 + y * 0.5 + (zug(x, y) - 0.5) * 7) % 4.6) + 4.6) % 4.6;
    if (wo(x, y) > 0.64 && f < 1.1) m.h[i] -= 0.7;
    if (korn(x, y) > 0.88) m.h[i] -= 0.9;
  });
  m.riss(20, 10, 1, 24, seed + 8);
  m.riss(52, 38, 2, 18, seed + 9);
  return m;
}

/** Kerkermauer: große, kalte Quader; unten steht die Nässe darin. kratz: die Striche der Gefangenen, und wo ihnen die Nägel abbrachen */
function kerker(seed: number, kratz: boolean): Pix {
  const m = kerkerstein(seed, 32, 32);
  // Nässe: in Bahnen von oben, und unten steht sie bis in halbe Höhe
  const nass = rauschen(1246, 9, 4);
  m.alle((x, y, i) => {
    if (nass(x, y) + Math.max(0, y - 34) * 0.012 > 0.66) m.ton[i] -= 0.7;
  });
  const p = m.bild({ base: 2.25 });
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

/** Torhalle: zwei leere Schellen an langen Ketten */
function fesseln(): Pix {
  const p = hallenmauer(1234).bild({ base: HALLE });
  const b = new Bildwerk(),
    fe = iron(113, ROST.slice(0, 5), 0.3),
    E = EISEN.slice(0, 6);
  for (const [x, L] of [[19, 41], [45, 45]]) {
    b.slab(at(x, 6, 2), [4.4, 3, 1.2], E, fe);
    chain(b, at(x, 8, 4), at(x, L, 4), 1.5, E, fe);
    b.tube(rot(0, 90, 0), at(x, L + 5, 4), [0, 0, 0], 5, 1.6, E, { tex: (t) => fe(t, [t.x + x, t.z, t.y], 0) });
  }
  return davor(p, vorn(b, FEIN, FEIN), 0, 0, { dx: 3, dy: 2, k: 0.5 });
}

/** Kerkerpfeiler: vier Quader, um den Leib ein eiserner Ring mit Dornen. top: der Kämpfer, daran blanke Haken für Köpfe */
function kerkerPfeiler(top: boolean): Pix {
  const m = kerkerstein(1233, 64, top ? 64 : 32);
  if (top) m.profil(0, [4, 5.8, 6.4, 6.4, 6, 5.8, 5.2, 4, 2.4, 4.4, 5.4, 5.6, 5.4, 4.8, 4, 3, 1.4, 0.6], { ton: 0.4, seed: 131, rau: 1.2 });
  const p = m.bild({ base: 2.4 });
  for (let y = 0; y < FEIN; y++) for (const [x, k] of [[0, 1.25], [1, 1.12], [62, 0.7], [63, 0.5]]) if (k < 1) dunkler(p, x, y, k);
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
  const p = new Meissel([KERKER]).quader(Meissel.verband(32, 32), 1235, { ...GEPFLASTERT, rau: 0.6, scharten: 3 }).fahnen(1247, -0.4, 0, 999, 0.3).bild({ base: 2.3 });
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
  const o = kraterlicht(kraterfels(1239));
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

const SCHRIFT: Strich[][] = [[[0, 0, 1.3, 1.6], [2.6, 0, 1.3, 1.6], [1.3, 1.6, 1.3, 4], [0.2, 3, 2.4, 3]], [[0, 0, 2.6, 2.6], [2.6, 0, 0, 2.6], [0, 4, 2.6, 4]], [[1.3, 0, 1.3, 4], [0, 1.4, 2.6, 1.4], [0, 4, 1.3, 2.8], [2.6, 4, 1.3, 2.8]], [[0, 0, 0, 1.8], [0, 1.8, 2.6, 1.8], [2.6, 1.8, 2.6, 4]]];
/** Pfeiler der Insel: kantiger Obsidian wie die im Tal, auf jedem zweiten Stab Zeichen, mit Schwefelgold ausgelegt */
function goldPfeiler(top: boolean): Pix {
  const m = obsidianpfeiler(top, false);
  // drei Töne: der Grund der Kerbe matt, ihre Mitte blank
  const GOLD = [SCHWEFEL[1], SCHWEFEL[2], SCHWEFEL[3]];
  for (const c of [0, 2]) for (const [k, y] of (top ? [3, 17] : [4, 33, 43]).entries()) {
    m.zeichen(4.6 + c * 16, y, SCHRIFT[(c * 3 + k * 5 + (c & k)) % 4], top || k === 0 ? 2.5 : 1.7, GOLD, { r: 1.05, hof: 0.9 });
  }
  const p = m.bild({ ref: 5, base: 2.9, k: 1.05 });
  // das Gold ist stellenweise abgeplatzt
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const j = (y * FEIN + x) * 4;
    if (p.d[j] > p.d[j + 2] + 30 && beide(x, y, 5, 171) < 0.36) p.set(x, y, SCHWEFEL[0]);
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
  [T.HELL_FORGE]: esse,
  [T.SM_ROHR]: rohr,
  [T.SM_PFEILER]: () => schmiedePfeiler(false),
  [T.SM_PFEILER_TOP]: () => schmiedePfeiler(true),
  [T.SM_DECKE]: schmiedeDecke,
  [T.SM_BODEN]: schmiedeBoden,
  [T.KE_WAND]: () => kerker(1230, false),
  [T.KE_WAND2]: () => kerker(1230, true),
  [T.KE_ZELLE]: zelle,
  [T.KE_KETTEN]: ketten,
  [T.HELL_CHAINS]: fesseln,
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
