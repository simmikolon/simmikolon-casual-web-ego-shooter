// Feine Kacheln der Hölle, der Obsidian: Pfeiler im Tal, Nadeln, die Dächer der Baldachine mit ihrem Gesims, Treppen und die Stufenpyramide.
// Schwarzes Glas bricht muschelig, in Schalen mit scharfen Kanten; Licht fängt es nur auf diesen Kanten. Wo es glüht, steht die Glut in Kehlen,
// Spalten und Rinnen des Steins, nie als aufgesetzter Strich.
import { ramp, type Col, type Pix } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { cloud } from '../../deko/werkzeug';
import { HEAT } from '../common';
import { HELLR, OBSID } from '../hoelle';
import { T } from '../ids';
import { glutnaht, zacken } from './hoelle-fels';
import { ROST } from './hoelle';
import { bruch, Meissel, rauschen, zellen, ZEICHEN, type Hieb, type Strich } from './meissel';
import { schein, type Fein } from './werk';

const BASE = 2.3;
/** Wie Quader aus Glas brechen: scharfe Kanten, große Scharten */
const GLAS: Hieb = { rau: 0.35, platten: 4, kante: 1.5, scharten: 1.7, ton: 0.8, rund: 1.6, wackel: 1.4 };

/** Muschelbruch: Schalen um ein paar Schlagpunkte, dünne Wellen darin, und wo zwei zusammenstoßen, eine scharfe Kante. Gibt die Höhe */
function muschel(seed: number, n = 3): (x: number, y: number) => number {
  const z = zellen(seed, n),
    weich = rauschen(seed + 1, 7);
  return (x, y) => {
    const [a, b, , dx, dy] = z(x, y);
    const r = (a + (weich(x, y) - 0.5) * 0.2) * 4.6,
      f = r - Math.floor(r);
    return dx * 2.6 + dy * 3.4 + (f < 0.2 ? 0.8 : f * 0.3) - (b - a < 0.045 ? 1.3 : 0);
  };
}
/** legt den Bruch auf die Steine, nicht in die Fugen; stark = wie tief */
function glasig(m: Meissel, seed: number, stark = 0.5): Meissel {
  const h = muschel(seed),
    glanz = rauschen(seed + 5, 5);
  return m.alle((x, y, i) => {
    if (m.fuge[i]) return;
    m.h[i] += h(x, y) * stark;
    if (glanz(x, y) > 0.66) m.ton[i] += 0.5;
    else if (glanz(y, x) < 0.34) m.ton[i] -= 0.5;
  });
}

// ---------------------------------------------------------------- Pfeiler

/**
 * Pfeiler aus Obsidian: vier kantige Stäbe, dazwischen Kehlen; ein Ring um den Leib, unten ein Sockel (oben: ein Kapitell). glut: in den Kehlen steht
 * sie, in jeder anders hoch, von unten her heiß und nach oben erloschen
 */
export function obsidianpfeiler(oben: boolean, glut: boolean): Meissel {
  const m = new Meissel([OBSID]);
  const flach = muschel(oben ? 9981 : 9982, 4),
    korn = rauschen(9983, 24),
    fleck = rauschen(9984, 7, 5),
    kerb = rauschen(9985, 13, 9);
  m.alle((x, y, i) => {
    const k = Math.floor(x / 16),
      u = (x % 16) - 8,
      a = Math.abs(u);
    // drei Flächen je Stab: links im Licht, vorn, rechts im Schatten
    const kante = 6.9 - (kerb(x, y) > 0.72 ? 1.3 : 0);
    m.h[i] = a > kante ? -1.4 : (a < 2.8 ? 5 : 5 - (a - 2.8) * 0.95) + flach(x, y) * 0.24 - (korn(x, y) > 0.88 ? 0.9 : 0);
    m.ton[i] = (u < -2.8 ? 0.6 : u > 2.8 ? -0.7 : 0) + (cloud(k * 3.7 + 0.5, 1, 0, 9986) - 0.5) * 0.7 + (fleck(x, y) > 0.64 ? 0.5 : fleck(x, y) < 0.35 ? -0.5 : 0);
    if (!glut || a <= kante) return;
    // Kehle n läuft um den Rand der Kachel herum; wie weit sie glüht, wächst von unten
    const n = Math.floor((x + 8) / 16) % 4,
      fuss = oben ? 30 : y < 24 ? 24 : 52,
      hoch = [4, 15, 1, 19][(n + (fuss === 24 ? 2 : 0)) % 4] * (oben ? 1.3 : 1);
    const t = 1 - (fuss - y) / hoch + (cloud(x / 2.4, y / 3, n * 5, 9987) - 0.5) * 0.7;
    if (y > fuss || t < 0) return;
    m.fest[i] = HEAT[clamp(Math.floor(t * 3.4 - (8 - a) * 0.5), 0, 3)];
  });
  // Haarrisse, die um die Kanten laufen
  m.riss(20, 4, 1.8, 16, 9988, { tief: 1.6 });
  m.riss(43, 34, 1.3, 16, 9989, { tief: 1.6 });
  const ring = (y: number, H: number[], seed: number): void => {
    m.profil(y, H, { ton: 0.4, seed, rau: 1 });
    // der Ring liegt in Stücken um den Pfeiler
    m.feld(0, y, 64, H.length - 1, (x, _y, i) => {
      if ([14, 41].some((f) => Math.abs(x - f - (kerb(x, y) - 0.5) * 2) < 0.7)) (m.h[i] -= 2.6), (m.ton[i] -= 0.5);
      if (x > 50) m.ton[i] -= 0.5;
    });
  };
  if (oben) {
    ring(31, [2, 5.6, 7, 7.8, 8, 7.6, 6.8, 5.6, 6.4, 6.2, 4.6, 1.4], 101);
    // unter dem Kapitell eine Reihe Kerben, wie von Zähnen
    for (let k = 0; k < 8; k++) m.kerbe(k * 8 + 4, 39.4, k * 8 + 4 + (k % 3) * 0.4, 42.6, 1.2, -4);
  } else {
    ring(24, [3, 6, 7.2, 7, 5.6, 2], 102);
    ring(52, [3, 5.8, 7, 6.4, 5.4, 7, 7.4, 7.4, 7.2, 7, 6.4, 3], 103);
  }
  return m;
}
const pfeilerlicht = (m: Meissel): Pix => m.bild({ ref: 5, base: 2.75, k: 1.05 });

// ---------------------------------------------------------------- Nadeln

/** Obsidiannadel: hochkant gesprungene Splitter, jeder mit einer hellen und einer dunklen Flanke. 1 = der Stein klafft und darin steht die Glut, 2 = Spitze */
function nadel(art: number): Pix {
  const m = new Meissel([OBSID]);
  // die Splitter laufen durch die ganze Nadel, ihre Kanten knicken an vier Stellen: an den Rändern sind alle drei Kacheln gleich
  const N = 5,
    fein = rauschen(9994, 16, 10),
    welle = rauschen(9995, 8, 14),
    flach = bruch(9992, 7, 4);
  const knick = (k: number, y: number, s: number, weit: number): number => {
    const v = (y / 64) * 4 + cloud(k * 3.1 + 0.5, s, 0, 9991) * 0.9,
      j = Math.floor(v),
      z = (q: number): number => cloud(k * 2.7 + 0.5, (((q % 4) + 4) % 4) * 1.9 + 0.5, s, 9993) - 0.5;
    return (z(j) * (1 - v + j) + z(j + 1) * (v - j)) * weit;
  };
  /** linke Kante des Splitters k; der sechste ist wieder der erste */
  const kante = (k: number, y: number): number => ((((k % N) + N) % N) * 64) / N + Math.floor(k / N) * 64 + knick(((k % N) + N) % N, y, 0, 11);
  m.alle((x, y, i) => {
    const X = x + (fein(x, y) - 0.5) * 1.1;
    let k = Math.floor((X / 64) * N) + 1;
    while (kante(k, y) > X) k--;
    const l = kante(k, y),
      r = kante(k + 1, y),
      q = ((k % N) + N) % N,
      w = cloud(q * 2.3 + 0.5, 0.5, 0, 9996),
      grat = l + (r - l) * (0.34 + w * 0.3) + knick(q, y, 7, 6);
    const links = X < grat,
      u = links ? (grat - X) / Math.max(1, grat - l) : (X - grat) / Math.max(1, r - grat);
    // Muschelwellen quer zum Splitter, nur auf manchen Flächen
    const f = (((y / 6.4 + u * u * 1.6 + welle(x, y) * 1.4) % 1) + 1) % 1,
      gewellt = cloud(q * 1.7 + (links ? 0 : 9) + 0.5, Math.floor(y / 32) * 2.3, 0, 9997) > 0.5;
    m.h[i] = 4.6 + (w - 0.5) * 1.6 - u * 1.9 + flach(x, y) * 0.14 + (gewellt && f < 0.15 ? 0.6 : 0) - (Math.min(X - l, r - X) < 0.8 ? 2 : 0) - (fein(y, x) > 0.9 ? 0.8 : 0);
    // links die helle Flanke, rechts die dunkle; auf dem Grat dazwischen läuft ein Glanz
    m.ton[i] = (links ? 0.7 : -0.8) + (w - 0.5) * 1.4 + (Math.abs(X - grat) < 0.7 && welle(y, x) > 0.42 ? 1.2 : 0) + (welle(x + 9, y + 5) < 0.3 ? -0.5 : 0);
  });
  if (art === 1) {
    // ---- der Spalt: gezackt, in der Mitte weit offen; an seinen Rändern ist das Glas abgeplatzt
    const zack = rauschen(9998, 12, 15);
    m.alle((x, y, i) => {
      const t = (y - 32) / 25,
        r = (1 - t * t) * 3.6 + (zack(x, y) - 0.5) * 4.4,
        d = Math.abs(x - 32 - Math.sin(y / 7) * 1.8 - (zack(20, y) - 0.5) * 5);
      if (Math.abs(t) > 1 || d > r + 2.6) return;
      if (d > r) return void ((m.h[i] = d > r + 1.2 ? 4.2 : 1), (m.ton[i] = d > r + 1.2 ? 0.7 : -1.2));
      m.fest[i] = HEAT[clamp(Math.floor((1 - d / Math.max(1, r)) * 2.4 + (1 - Math.abs(t)) * 2.6 + (cloud(x / 2.2, y / 3, 0, 9999) - 0.5) * 2.6), 0, 5)];
    });
    m.glutriss(36, 17, -1.1, 12, 10001, { heiss: 2, ast: 0 });
    m.glutriss(29, 45, 2.2, 13, 10002, { heiss: 2, ast: 0 });
    const o = m.bild({ base: BASE });
    schein(o, 32, 32, 22, [1.5, 1.06, 0.8]);
    return o;
  }
  if (art === 2) {
    zacken(m, 25, [[6, 4, 5, 0.8], [17, 0, 6.4, -1.2], [29, 9, 4.6, 1], [40, 1, 6.6, 1.4], [51, 7, 5, -0.8], [60, 13, 3.6, 0]], 10005, 0.9);
    glutnaht(m, 28, 1.7, 10007, 0.06);
  }
  return m.bild({ base: BASE });
}

// ---------------------------------------------------------------- Dach und Gesims

/** Dachstein der Baldachine: Quader aus Glas, in halber Höhe klafft die Fuge, und darin steht die Glut */
function dachstein(): Pix {
  const m = glasig(new Meissel([OBSID]).quader(Meissel.verband(32, 32), 10011, GLAS), 10012);
  m.riss(10, 36, 1.2, 18, 10014);
  m.riss(52, 3, 1.9, 18, 10015);
  glutnaht(m, 29, 1.8, 10016);
  m.fahnen(10019, -0.5, 32, 24, 0.4);
  return m.bild({ base: BASE });
}

/** Gesims: zwischen zwei Leisten aus verbranntem Stein ein Band aus Glas, darin Nieten; die meisten sind erloschen, in manchen steht noch Hitze. Gebraucht wird die halbe Kachel */
function gesims(): Pix {
  const m = new Meissel([HELLR, OBSID, ROST]);
  const flach = muschel(10021, 4);
  /** wie heiß die acht Nieten sind: 0 = kalt */
  const HEISS = [0, 2, 0, 1, 1, 0, 2, 0];
  for (const [n, o] of [0, 32].entries()) {
    m.profil(o, [0.4, 4.2, 5.4, 6, 6, 5.6, 4.8, 3.6, 1.8, 0.2], { ton: 0.4, stoff: 0, seed: 111, rau: 1.6 });
    m.profil(o + 21, [0.8, 3.4, 4.8, 5], { ton: 0, stoff: 0, seed: 112, rau: 1.4 });
    // die untere Leiste ist eine Reihe Zähne, ungleich lang
    m.feld(0, o + 25, 64, 7, (x, y, i) => {
      const k = Math.floor(x / 5.333),
        u = Math.abs(x - (k + 0.5) * 5.333),
        L = 4.4 + cloud(k * 2.7 + 0.5, n * 3 + 0.5, 0, 10022) * 3.4,
        v = y - o - 25,
        b = 2.3 * (1 - (v / L) ** 1.7);
      m.stoff[i] = 0;
      m.h[i] = v < L && u < b ? 4.8 - v * 0.14 : -1;
      m.ton[i] = v < L && u < b ? (x < (k + 0.5) * 5.333 ? 0.2 : -0.7) : -1;
    });
    m.feld(0, o + 10, 64, 11, (x, y, i) => {
      m.stoff[i] = 1;
      m.h[i] = 1.6 + flach(x, y) * 0.34;
      m.ton[i] = -0.1;
      // die Niete: eine Kuppe mit vier Kanten, darunter eine Scheibe
      const k = Math.floor(x / 16),
        u = x - k * 16 - 8,
        v = y - o - 15.6,
        d = Math.hypot(u, v),
        t = HEISS[n * 4 + k];
      if (d > 4.8) return;
      m.stoff[i] = 2;
      m.h[i] = d > 3.4 ? 2.6 : 5.4 - Math.max(Math.abs(u), Math.abs(v)) * 0.9;
      m.ton[i] = d > 3.4 ? -0.8 : 0.2 - (t ? 0.6 : 0);
      if (t && d < 2.7) m.fest[i] = HEAT[clamp(Math.floor(t + 0.6 - d * 0.6 - (u + v) * 0.12), 0, t)];
    });
  }
  // Steine der Leiste
  m.alle((x, y, i) => {
    const v = y % 32;
    if (m.stoff[i] !== 0) return;
    if (Math.abs(x - (v < 10 ? 20 : 45)) < 0.8) (m.h[i] -= 2.4), (m.ton[i] -= 0.5);
  });
  return m.bild({ ref: 4, base: BASE });
}

// ---------------------------------------------------------------- Treppen, Bordstein

/** Treppen: Blöcke, ein Tritt tief, in jeder Richtung begehbar – darum läuft auf jeder Stufenkante eine Fuge, und nur längs davon sind sie ungleich */
function treppe(): Pix {
  const S = 16;
  const Q: { x: number; y: number; w: number; h: number }[] = [];
  // je Feld von 32 × 32 zwei lange Steine und zwei kurze, jedes Mal anders gelegt
  for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
    const x = k * 2 * S,
      y = j * 2 * S;
    if ((j + k) & 1) Q.push({ x, y, w: S, h: 2 * S }, { x: x + S, y, w: S, h: S }, { x: x + S, y: y + S, w: S, h: S });
    else Q.push({ x, y, w: 2 * S, h: S }, { x, y: y + S, w: S, h: S }, { x: x + S, y: y + S, w: S, h: S });
  }
  const m = glasig(new Meissel([OBSID]).quader(Q, 10031, { ...GLAS, rau: 0.8, platten: 8, scharten: 1.6 }), 10032, 0.34);
  m.riss(18, 40, 0.9, 16, 10034);
  m.riss(52, 8, 2.2, 14, 10035);
  return m.bild({ base: 3.1 });
}

/** Bordstein und Brüstung der Terrassen: vier Lagen, jede oben mit einer blanken, bestoßenen Kante */
function bordstein(): Pix {
  const m = glasig(new Meissel([OBSID]).quader(Meissel.verband(32, 16), 10041, { ...GLAS, platten: 8 }), 10042, 0.34);
  const stoss = rauschen(10043, 14, 8);
  m.alle((x, y, i) => {
    const v = y % 16;
    if (!m.fuge[i] && v < 4 && stoss(x, y - v) < 0.7) (m.h[i] += v < 3 ? 1.4 : 0.6), (m.ton[i] += 0.6);
  });
  return m.bild({ base: BASE });
}

// ---------------------------------------------------------------- Pyramide

/** In den Stein gehauen und mit Glut gefüllt, die fast erloschen ist */
const MATT: Col[] = [ramp('#2c0a06')[0], HEAT[0], HEAT[1]];

/** Platten der Pyramide; zeichen: in einer davon ein Zeichen, in dem es noch glimmt */
function platte(seed: number, zeichen: boolean): Pix {
  const m = glasig(new Meissel([OBSID]).quader(Meissel.verband(32, 32), seed, GLAS), seed + 1, 0.6);
  m.riss(8, 40, 0.5, 20, seed + 3, { tief: 1.8 });
  if (zeichen) m.zeichen(40.6, 5, ZEICHEN[2], 2.3, MATT, { r: 1.5, hof: 1.3 });
  else m.riss(56, 6, 2.1, 18, seed + 4, { tief: 1.8 });
  const o = m.bild({ base: BASE });
  if (zeichen) schein(o, 47.5, 15, 14, [1.5, 1, 0.9]);
  return o;
}

/** Runenring um den Altar: eine Raute aus zwei Rinnen, dazwischen Kerben wie auf einem Zifferblatt; in der Mitte ein Loch, in dem die Glut steht */
function runenring(): Pix {
  const m = new Meissel([OBSID]);
  const h = muschel(10051),
    zitter = rauschen(10052, 18);
  m.alle((x, y, i) => {
    const X = x - 32,
      Y = y - 32,
      r = Math.hypot(X, Y),
      d = Math.abs(X) + Math.abs(Y) + (zitter(x, y) - 0.5) * 1.4,
      e = Math.min(x, y, 64 - x, 64 - y);
    m.h[i] = 3 + h(x, y) * 0.55 + (e < 1 ? -3 : e < 2.4 ? 0.6 : 0);
    const n = cloud(x / 3.4, y / 3.4, 0, 10053);
    const rinne = (c: number, w: number, heiss: number): void => {
      const q = Math.abs(d - c);
      if (q < w) m.fest[i] = n < 0.3 ? OBSID[0] : HEAT[clamp(Math.floor((1 - q / w) * 1.6 + (n - 0.4) * 3.4 + heiss), 0, 3)];
      else if (q < w + 1.5) m.h[i] -= 1.7;
    };
    rinne(25, 1.7, 0.5);
    rinne(14, 1, -0.4);
    // Kerben quer zum Band, an jeder Ecke der Raute ein Punkt
    const s = X * Math.sign(Y || 1) - Y * Math.sign(X || 1),
      u = Math.abs(((s + 90) % 8) - 4);
    if (d > 16.6 && d < 22 && Math.min(Math.abs(X), Math.abs(Y)) > 2.4 && u < 1.2) m.h[i] -= 2.4;
    if (Math.min(Math.hypot(Math.abs(X) - 19.4, Y), Math.hypot(X, Math.abs(Y) - 19.4)) < 1.6) m.fest[i] = HEAT[1];
    // das Loch in der Mitte: ein Kragen, darin die Glut
    if (r < 7) m.h[i] = r > 5.6 ? 3 : r > 4 ? 4.6 : 0;
    if (r < 4.2) m.fest[i] = HEAT[clamp(Math.floor(4.8 - r * 0.7 + (n - 0.5) * 2.4), 1, 5)];
  });
  m.riss(9, 8, 0.7, 14, 10054, { tief: 1.8 });
  m.riss(56, 50, 2.6, 13, 10055, { tief: 1.8 });
  const o = m.bild({ base: 1.9, k: 1 });
  schein(o, 32, 32, 13, [1.6, 1.1, 0.8]);
  return o;
}

/** Kurze Zeichen aus zwei, drei Strichen: eine Zeile, die um jede Stufe läuft */
const KEILE: Strich[][] = [[[0, 0, 0, 3], [0, 0, 2, 1.4], [0, 3, 2, 1.8]], [[1, 0, 1, 3], [0, 1, 2, 2]], [[0, 0, 2, 3], [2, 0, 1.2, 1.2]], [[0, 0, 2, 0], [1, 0, 1, 3], [0, 3, 1, 2]], [[0, 3, 1, 0], [1, 0, 2, 3]]];

/**
 * Stirn der Pyramidenstufen: oben die ausgetretene Kante, darunter eine Rinne, in der die Glut um die ganze Stufe läuft – so glüht die Pyramide von
 * weitem in Ringen –, darunter eine Zeile eingehauener Zeichen. Eine Stufe zeigt die halbe Kachel
 */
function ring(): Pix {
  const m = glasig(new Meissel([OBSID]).quader(Meissel.verband(32, 32), 10061, { ...GLAS, scharten: 1 }), 10062, 0.4);
  const flach = bruch(10063, 9);
  for (const [n, o] of [0, 32].entries()) {
    m.profil(o, [2, 5, 6, 6, 5.6, 4.8, 3.2], { ton: 0.6, seed: 121 });
    m.feld(0, o, 64, 7, (x, _y, i) => {
      const f = (x + n * 11) % 32;
      if (f > 30.6) (m.h[i] -= 2.6), (m.ton[i] -= 0.5);
    });
    m.feld(0, o + 7, 64, 3, (x, y, i) => (m.h[i] = 1.6 + flach(x, y) * 0.2));
    glutnaht(m, o + 13, 1.7, 10064 + n * 5, 0.03);
    m.profil(o + 16, [3.4, 4, 3.2], { ton: 0.2, seed: 122 });
    m.feld(0, o + 19, 64, 11, (x, y, i) => (m.fuge[i] = 0, m.h[i] = 3 + flach(x, y) * 0.22, m.ton[i] = 0.1));
    m.feld(0, o + 30, 64, 2, (_x, _y, i) => (m.h[i] = 0));
    for (let k = 0; k < 8; k++) m.zeichen(k * 8 + 2.6, o + 21.4, KEILE[(k * 3 + n * 2 + (k >> 2)) % 5], 2.1, [OBSID[0]], { r: 0.95, hof: 0 });
  }
  return m.bild({ ref: 3.4, base: 2.6 });
}

export const hoelleObsidian: Fein = {
  [T.HELL_PILLAR]: () => pfeilerlicht(obsidianpfeiler(false, true)),
  [T.HELL_PILLAR_TOP]: () => pfeilerlicht(obsidianpfeiler(true, true)),
  [T.HELL_SPIRE]: () => nadel(0),
  [T.HELL_SPIRE2]: () => nadel(1),
  [T.HELL_SPIRE_TOP]: () => nadel(2),
  [T.HELL_ROOF]: dachstein,
  [T.HELL_TRIM]: gesims,
  [T.HELL_STEP]: treppe,
  [T.HELL_LOW]: bordstein,
  [T.HELL_SLAB]: () => platte(10071, false),
  [T.HELL_SLAB2]: () => platte(10081, true),
  [T.HELL_RUNE]: runenring,
  [T.HELL_TIER]: ring,
};
