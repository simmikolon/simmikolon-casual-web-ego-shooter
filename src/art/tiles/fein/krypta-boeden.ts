// Feine Kacheln der Glutkrypta, dritter Teil: worauf man geht und was darüber hängt – Aschepflaster, Vorhof, Treppen, die Insel aus
// Obsidian, der Boden der Königshalle, das Becken der Zisterne, dazu Gewölbe und Kassettendecke.
import { emi, hex, Pix, ramp, type Col } from '../../../gfx/pix';
import { clamp, mulberry32 } from '../../../core/util';
import { cloud, zig } from '../../deko/werkzeug';
import { BASALT, CINDER, HEAT, IRON } from '../common';
import { POLISHED, T, WET } from '../ids';
import { BRASS, KING, OBSIDIAN } from '../koenige';
import { platte } from './krypta-pfeiler';
import { bruch, Meissel, rauschen, zellen, type Hieb, type Quader } from './meissel';
import { FEIN, type Fein } from './werk';

const PITCH = hex('#0a0608');
/** Was nicht leuchtet, wird Spiegel (siehe POLISHED und WET in ids.ts); wo = nur dort */
export const spiegel = (p: Pix, wie: number, wo: (x: number, y: number) => boolean = () => true): Pix => {
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const i = (y * FEIN + x) * 4 + 3;
    if (p.d[i] === 255 && wo(x, y)) p.d[i] = wie;
  }
  return p;
};

// ---------------------------------------------------------------- Pflaster

/** Platten je Muster, wie LAYOUTS in common.ts: an den Rändern der Kachel läuft immer eine Fuge */
const PLATTEN: [number, number, number, number][][] = [
  [[0, 0, 32, 32]],
  [[0, 0, 19, 14], [19, 0, 13, 14], [0, 14, 12, 18], [12, 14, 20, 18]],
  [[0, 0, 16, 32], [16, 0, 16, 15], [16, 15, 16, 17]],
  [[0, 0, 32, 13], [0, 13, 15, 19], [15, 13, 17, 19]],
  [[0, 0, 13, 17], [13, 0, 19, 17], [0, 17, 21, 15], [21, 17, 11, 15]],
];
export const platten = (n: number): Quader[] => PLATTEN[n].map(([x, y, w, h]) => ({ x: x * 2, y: y * 2, w: w * 2, h: h * 2 }));
/** Liegt der Punkt in einer Fuge? Dort bröselt der Mörtel, liegt Asche – oder glimmt es */
export const GEPFLASTERT: Hieb = { rau: 0.42, platten: 6, kante: 1.8, hoch: 3, scharten: 2.4, ton: 0.55, wackel: 2.4, fuge: 1.8 };

/** Aschepflaster: große Platten, abgetreten, Asche in den Senken; mit `glut` steht in manchen Fugen noch Feuer */
export function pflaster(n: number, glut: boolean, seed = 9600 + n * 7, base = glut ? 2.4 : 2.75): Pix {
  const m = new Meissel([CINDER, ramp('#241b1d', '#3a2e2f', '#574745', '#77645f', '#94807a')]);
  m.quader(platten(n), seed, GEPFLASTERT);
  const blank = rauschen(9641 + n, 7),
    asche = rauschen(9651, 5),
    korn = rauschen(9652, 26),
    zehr = rauschen(9653, 15),
    zug = rauschen(9654, 6);
  // zwei, drei Platten sind gesprungen
  const rng = mulberry32(9660 + n);
  for (let k = 0; k < 2 + (n & 1); k++) m.riss(8 + rng() * 48, 6 + rng() * 40, rng() * 6.28, 14 + rng() * 18, 9670 + n * 5 + k, { tief: 2 });
  m.alle((x, y, i) => {
    // (das Rauschen verzogen, sonst sieht man sein Raster)
    const X = x + (zug(x, y) - 0.5) * 22,
      Y = y + (zug(y, x) - 0.5) * 22;
    const v = asche(X, Y) * 0.72 + zehr(x, y) * 0.28;
    if (blank(X, Y) > 0.7) m.ton[i] += 0.5;
    if (m.fuge[i]) {
      if (glut) {
        const g = asche(Y, X) * 0.7 + zehr(y, x) * 0.3;
        // am Rand der Fuge ist es dunkler als in ihrer Mitte
        let mitte = 0;
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) mitte += m.fuge[m.i(Math.floor(x) + a, Math.floor(y) + b)];
        if (g > 0.38) m.fest[i] = HEAT[clamp(Math.floor((g - 0.38) * 6.4 + (mitte > 3 ? 0.8 : 0)), 0, 3)];
      } else if (v > 0.46) (m.stoff[i] = 1), (m.h[i] += 1), (m.ton[i] = -1);
      return;
    }
    // verwehte Asche: ein dünner Schleier mit zerfressenem Rand
    if (v > 0.76 && !glut) {
      m.stoff[i] = 1;
      m.h[i] = m.h[i] * 0.6 + 1.2;
      m.ton[i] = -1.5 + (korn(x, y) > 0.72 ? 0.5 : 0);
    }
  });
  if (glut) m.alle((x, y, i) => {
    // der Rand der Platten über der Glut ist rot verfärbt
    if (m.fest[i] >= 0) return;
    let nah = 0;
    for (let q = 1; q <= 2; q++) for (const [a, b] of [[q, 0], [-q, 0], [0, q], [0, -q]]) if (m.fest[m.i(Math.floor(x) + a, Math.floor(y) + b)] >= 0) nah = Math.max(nah, 3 - q);
    if (nah) (m.stoff[i] = 2), (m.ton[i] = nah === 2 ? 0.4 : -0.3);
  });
  if (glut) m.rampen.push(ramp('#170807', '#2e0f0a', '#4c1a10', '#6e2b1a', '#914328'));
  return m.bild({ base });
}

/** Vorhof und Brücke: hellere Platten der Könige; kind 0 und 1 der Hof, 2 die Brücke mit Spuren von Rädern und Ketten */
function hof(n: number, seed: number, kind: number): Pix {
  const m = new Meissel([KING]);
  m.quader(platten(n), seed, { ...GEPFLASTERT, ton: 0.6, rau: 0.55 });
  const blank = rauschen(seed + 21, 5),
    russ = rauschen(seed + 22, 6, 5),
    zehr = rauschen(seed + 23, 15);
  const rng = mulberry32(seed + 24);
  for (let k = 0; k < 2 + kind; k++) m.riss(10 + rng() * 44, 8 + rng() * 40, rng() * 6.28, 16 + rng() * 16, seed + 31 + k, { tief: 2.2 });
  m.alle((x, y, i) => {
    if (blank(x, y) > 0.6) m.ton[i] += 0.5;
    if (russ(x, y) * 0.75 + zehr(x, y) * 0.25 > 0.64) m.ton[i] -= 1;
    if (kind === 2 && m.h[i] > 1.7) for (const c of [15, 49]) if (Math.abs(x - c - (zehr(x, y) - 0.5) * 3) < 3) (m.h[i] -= 0.9), (m.ton[i] -= 0.3);
  });
  return m.bild({ base: kind === 1 ? 2.6 : 2.2 });
}

// ---------------------------------------------------------------- Treppen

/** Trittfläche: viertelhohe Stufen, vorn rund getreten; die Kante ist hell, darunter liegt Schatten */
export function stufe(R: Col[] = KING, base = 2.6): Pix {
  const m = new Meissel([R]);
  const flach = bruch(9681, 9, 8),
    korn = rauschen(9682, 24),
    kerb = rauschen(9683, 12, 4),
    ton = rauschen(9684, 6, 4);
  m.alle((x, y, i) => {
    const v = y % 16,
      reihe = Math.floor(y / 16);
    // die Mitte ist hohl getreten, die Steine sind versetzt
    const fuge = (x + (reihe & 1) * 14) % 32 > 30.4 && v > 2;
    const bruchk = kerb(x, reihe * 16 + 8) > 0.72;
    m.h[i] = v < 1.6 ? 0.4 : v < 13 ? 2.8 + flach(x, y) * 0.26 - (korn(x, y) > 0.86 ? 1 : 0) : bruchk ? 2.6 - (v - 13) * 0.9 : v < 15 ? 4 : 4.4;
    if (fuge) m.h[i] -= 1.8;
    m.ton[i] = (cloud(Math.floor((x + (reihe & 1) * 14) / 32) * 3.3 + 0.5, reihe * 2.7 + 0.5, 0, 9685) - 0.5) * 1.1 + (ton(x, y) > 0.62 ? 0.5 : ton(x, y) < 0.34 ? -0.5 : 0) + (v > 14 && !bruchk ? 1 : 0);
  });
  m.riss(20, 18, 1.4, 11, 9686);
  m.riss(46, 34, 1.7, 12, 9687);
  m.riss(9, 50, 1.2, 12, 9688);
  return m.bild({ ref: 2.8, base });
}

/** Stirn der Stufen: unter jeder Kante Schatten; mit `glut` glimmt es in den untersten Fugen */
export function stirn(R: Col[] = KING, base = 2.4, glut = true): Pix {
  const m = new Meissel([R]);
  const flach = bruch(9691, 10, 10),
    korn = rauschen(9692, 26),
    kerb = rauschen(9693, 14, 8),
    glimm = rauschen(9694, 13, 8);
  m.alle((x, y, i) => {
    const v = y % 8,
      reihe = Math.floor(y / 8);
    const fuge = (x + (reihe & 1) * 16) % 32 > 30.6;
    const stoss = kerb(x, reihe * 8 + 4) > 0.74;
    m.h[i] = v < 2 ? (stoss ? 2.6 : 4.8 - v * 0.4) : v < 3 ? 1.6 : v < 7 ? 2.4 + flach(x, y) * 0.18 - (korn(x, y) > 0.87 ? 1 : 0) : 0;
    if (fuge) m.h[i] -= 1.8;
    m.ton[i] = (cloud(Math.floor((x + (reihe & 1) * 16) / 32) * 3.1 + 0.5, reihe * 1.9 + 0.5, 0, 9695) - 0.5) * 1 - (v > 2 ? 0.6 : 0);
    if (glut && v > 7 && y > 48 && glimm(x, y) > 0.6) m.fest[i] = HEAT[glimm(x, y) > 0.74 ? 1 : 0];
  });
  return m.bild({ ref: 3.4, base });
}

// ---------------------------------------------------------------- Obsidian

/** Muschelbruch: Schalen um mehrere Schlagpunkte, dünne Wellen darin; gibt die Höhe */
function muschel(seed: number): (x: number, y: number) => number {
  const z = zellen(seed, 3),
    weich = rauschen(seed + 1, 7);
  return (x, y) => {
    const [a, b, , dx, dy] = z(x, y);
    const r = (a + (weich(x, y) - 0.5) * 0.16) * 7;
    const f = r - Math.floor(r);
    return dx * 2.6 + dy * 3.4 + (f < 0.24 ? 1.1 : f * 0.5) - (b - a < 0.06 ? 1.6 : 0);
  };
}

/** Obsidian der Altarinsel: schwarzes Glas, muschelig gebrochen; ader = darin stehen Fäden aus Glut */
function obsidian(seed: number, ader: boolean): Pix {
  const m = new Meissel([OBSIDIAN]);
  const h = muschel(seed),
    glanz = rauschen(seed + 5, 5);
  m.alle((x, y, i) => {
    const d = Math.min(x, y, 64 - x, 64 - y);
    m.h[i] = 3 + h(x, y) * 0.6 + (d < 1 ? -3 : d < 2.4 ? 0.6 : 0);
    m.ton[i] = -0.7 + (glanz(x, y) > 0.66 ? 0.5 : 0);
  });
  m.riss(12, 50, -0.9, 26, seed + 6, { tief: 1.6 });
  if (ader) {
    m.glutriss(6, 18, 0.5, 40, seed + 7, { heiss: 2.5, ast: 0.16 });
    m.glutriss(58, 34, 2.4, 34, seed + 8, { heiss: 2.2, ast: 0.12 });
  }
  return spiegel(m.bild({ base: 1.7, k: 0.9 }), WET);
}

const VEIL = ['#5a22a0', '#8d49dc', '#b56bff', '#e6c8ff'].map((c) => emi(c));

/** Runenring auf dem Obsidian: ein Band mit Zeichen läuft um die Raute, in der Mitte ein offenes Auge */
function obsidianrune(): Pix {
  const m = new Meissel([OBSIDIAN]);
  const h = muschel(9741),
    zitter = rauschen(9742, 18);
  m.alle((x, y, i) => {
    const X = x - 32,
      Y = y - 32,
      d = Math.abs(X) + Math.abs(Y) + (zitter(x, y) - 0.5) * 1.1,
      e = Math.min(x, y, 64 - x, 64 - y);
    m.h[i] = 3 + h(x, y) * 0.5 + (e < 1 ? -3 : e < 2.4 ? 0.6 : 0);
    m.ton[i] = -0.7;
    // außen eine breite, innen eine schmale Rinne; dazwischen kurze Striche wie auf einem Zifferblatt
    const rinne = (c: number, r: number, k: number): void => {
      const q = Math.abs(d - c);
      if (q < r) m.fest[i] = VEIL[Math.min(k, Math.floor((1 - q / r) * (k + 1)))];
      else if (q < r + 1.4) m.h[i] -= 1.6;
    };
    rinne(25, 1.5, 3);
    rinne(12.6, 1, 1);
    const s = X * Math.sign(Y || 1) - Y * Math.sign(X || 1);
    if (d > 15 && d < 22 && Math.abs(X) > 2.4 && Math.abs(Y) > 2.4) {
      const u = Math.abs(((s + 90) % 8) - 4);
      if (u < 0.9 && (d > 17.4 || ((s + 90) >> 3) & 1)) m.fest[i] = VEIL[1];
      else if (u < 2) m.h[i] -= 1;
    }
    // die Lidspalte, darin ein Schlitz
    const lid = 5.6 - Math.abs(X) * 0.62 - Math.abs(Y) * 1.5;
    if (lid > 0) m.fest[i] = Math.abs(X) < 0.8 + (lid > 3 ? 0.3 : 0) && Math.abs(Y) < 3 ? OBSIDIAN[0] : VEIL[lid > 2.6 ? 3 : lid > 1.2 ? 2 : 1];
  });
  return spiegel(m.bild({ base: 1.7, k: 0.9 }), WET);
}

// ---------------------------------------------------------------- Königshalle

const PORPHYR = ramp('#16060a', '#260a10', '#3a1118', '#541c24', '#7c3036', '#ab5650');

/** Messingleiste am Rand einer Platte, mit Nägeln; gibt true zurück, wo sie liegt */
function leiste(m: Meissel, i: number, x: number, y: number, stoff: number): boolean {
  const d = Math.min(x, y, 64 - x, 64 - y),
    ex = Math.min(x, 64 - x),
    ey = Math.min(y, 64 - y);
  const ecke = ex < 6 && ey < 6 && ex + ey < 9;
  if (d >= 1.7 && !ecke) return false;
  m.stoff[i] = stoff;
  const nagel = Math.hypot(ex - 2.8, ey - 2.8);
  m.h[i] = ecke ? (nagel < 1.5 ? 5.4 - nagel : ex + ey > 7.8 ? 2.4 : 3.4) : 2.8;
  m.ton[i] = ecke ? 0 : -0.8 + (cloud(x / 5, y / 5, 0, 9751) > 0.62 ? -0.6 : 0.2);
  return true;
}

/** Platte aus Porphyr oder schwarzem Glas, geschliffen und in Messing gefasst */
function hallenplatte(dunkel: boolean): Pix {
  const m = new Meissel([dunkel ? OBSIDIAN : PORPHYR, BRASS]);
  const w = rauschen(dunkel ? 9757 : 9755, 4),
    a = rauschen(9758, 9),
    b = rauschen(9759, 20),
    c = rauschen(9760, 30),
    h = muschel(9761);
  m.alle((x, y, i) => {
    if (leiste(m, i, x, y, 1)) return;
    m.h[i] = 3 + (dunkel ? h(x, y) * 0.22 : 0);
    // Adern: wo zwei verzogene Rauschen durch die Mitte laufen
    const X = x + (w(x, y) - 0.5) * 26,
      Y = y + (w(y, x) - 0.5) * 26;
    const v = Math.abs(a(X, Y) - 0.5),
      f = Math.abs(b(X * 0.6, Y) - 0.5);
    m.ton[i] = -0.4 + (w(x, y) > 0.58 ? 0.5 : w(x, y) < 0.38 ? -0.5 : 0);
    if (v < 0.018) m.ton[i] = dunkel ? 1.6 : 2;
    else if (v < 0.045) m.ton[i] += 0.8;
    else if (f < 0.014) m.ton[i] += 0.8;
    // Porphyr ist voller heller Kristalle, eckig und klein
    if (!dunkel && c(x, y) > 0.8) m.ton[i] = c(x, y) > 0.87 ? 2.6 : 1.2;
    const d = Math.min(x, y, 64 - x, 64 - y);
    if (d < 4) m.ton[i] -= 0.8;
  });
  m.riss(dunkel ? 46 : 18, dunkel ? 12 : 20, dunkel ? 2 : 0.9, 26, dunkel ? 9763 : 9762, { tief: 1.4 });
  return spiegel(m.bild({ base: 1.8, k: 0.9 }), POLISHED);
}

/** Prunkstreifen vom Tor zum Thron, in schwarzes Glas eingelegt; seite: -1 links, 1 rechts mit der Borte aus Zungen, 0 die Mitte mit der Flamme in der Raute */
function prunkweg(seite: number): Pix {
  const m = new Meissel([OBSIDIAN, BRASS]);
  const h = muschel(9771),
    fleck = rauschen(9772, 8);
  const messing = (i: number, x: number, y: number, hoch: number, ton: number): void => {
    m.stoff[i] = 1;
    m.h[i] = hoch;
    m.ton[i] = ton + (fleck(x, y) > 0.66 ? -0.9 : fleck(x, y) < 0.4 ? 0.3 : 0);
  };
  m.alle((x, y, i) => {
    m.h[i] = 3 + h(x, y) * 0.24;
    m.ton[i] = -0.8;
    if (seite) {
      const e = seite < 0 ? x : 64 - x;
      if ((e > 3.6 && e < 7) || (e > 17.6 && e < 21)) messing(i, x, y, 4.4 - Math.abs(e - (e < 10 ? 5.3 : 19.3)) * 0.6, 0.4);
      else if (e > 7 && e < 17.6) {
        // Zungen, die abwechselnd von beiden Leisten kommen
        const v = (y % 16) / 16,
          u = (e - 7) / 10.6;
        const zunge = (t: number, q: number): number => 0.3 * (1 - q) ** 0.8 + 0.04 - Math.abs(t - 0.5 - 0.2 * Math.sin(q * 3));
        const d = Math.max(zunge(v, u * 1.12), zunge((v + 0.5) % 1, (1 - u) * 1.12));
        if (d > 0) messing(i, x, y, 3.6 + Math.min(1.2, d * 9), d > 0.13 ? 1 : 0.2);
        else m.h[i] = 2.4;
      }
      return;
    }
    // ---- Raute mit doppelter Leiste
    const X = Math.abs(x - 32),
      Y = Math.abs(y - 32),
      d = X + Y;
    if (d > 26.6 && d < 30) messing(i, x, y, 4.6 - Math.abs(d - 28.3) * 0.7, 0.4);
    else if (d > 31.2 && d < 32.4) messing(i, x, y, 3.8, -0.6);
    else if (d > 24.2 && d < 25.2) messing(i, x, y, 3.6, -1);
  });
  m.riss(seite ? 40 : 46, 14, 1.9, 22, 9773, { tief: 1.4 });
  const o = m.bild({ base: 1.8, k: 0.9 });
  // ---- die Flamme, aus Glut eingelegt: außen dunkel, innen drei Zungen
  if (!seite) for (let y = 13; y < 50; y++) for (let x = 14; x < 50; x++) {
    const t = (49 - y - 0.5) / 35;
    if (t <= 0 || t >= 1) continue;
    const zunge = (cx: number, r: number, top: number, s: number): number => {
      const q = t / top;
      if (q >= 1) return -1;
      return 1 - Math.abs(x + 0.5 - cx - Math.sin(q * 5 + s) * 2.4 * q) / (r * Math.sin(q * 2.5 + 0.2) * (1 - q * 0.5) + 0.01);
    };
    const v = Math.max(zunge(32, 9.4, 1, 0), zunge(26, 5, 0.6, 2), zunge(38.4, 5, 0.68, 4));
    if (v > 0) o.set(x, y, HEAT[clamp(Math.floor(v * 3.6 + (1 - t) * 1.2), 0, 4)]);
    else if (v > -0.3) o.set(x, y, OBSIDIAN[0]);
  }
  return spiegel(o, POLISHED);
}

// ---------------------------------------------------------------- Zisterne

const WASSER = ramp('#04070b', '#07101a', '#0b1a28', '#12293a', '#1b3d50');

/** Das Becken: schwarzes, stilles Wasser, tief unten liegen Fliesen, manche fehlen. `seiten`: wo ein Randstein liegt (1 = Nord, 2 = Ost, 4 = Süd, 8 = West) */
function becken(seiten: number): Pix {
  const m = new Meissel([WASSER, KING, ramp('#06141a', '#0a2630', '#0d3340', '#14495a', '#1f6377')]);
  const welle = rauschen(9781, 5, 9),
    schlamm = rauschen(9782, 7),
    korn = rauschen(9783, 26);
  const nass = new Uint8Array(FEIN * FEIN);
  m.alle((x, y, i) => {
    nass[i] = 1;
    // was man durch das Wasser sieht, wandert mit den Wellen
    const X = (x + (welle(x, y) - 0.5) * 3 + 64) % 64,
      Y = (y + (welle(y, x) - 0.5) * 2 + 64) % 64;
    const cx = Math.floor(X / 16),
      cy = Math.floor(Y / 16),
      u = Math.min(X % 16, 16 - (X % 16), Y % 16, 16 - (Y % 16));
    const bunt = (cx * 5 + cy * 3) % 7 === 0;
    const weg = (cx * 3 + cy * 7) % 11 === 5;
    m.stoff[i] = bunt ? 2 : 0;
    m.h[i] = u < 0.8 ? 1.4 : weg ? 1.8 : 3 + (u < 1.8 ? -0.3 : 0);
    m.ton[i] = (u < 0.8 ? -1 : (cx + cy) & 1 ? 0.2 : -0.6) + (weg ? -0.8 : 0) + (schlamm(x, y) > 0.62 ? -0.8 : 0);
    // ein Muster auf den Fliesen, kaum noch zu sehen
    if (!weg && u > 2.6 && Math.abs(Math.hypot((X % 16) - 8, (Y % 16) - 8) - 3.6) < 0.7) m.ton[i] += 0.6;
    // das Licht an der Oberfläche: dünne Züge, die abreißen
    if (Math.abs(welle(x, y) - 0.5) < 0.02 && schlamm(y, x) > 0.5) m.ton[i] += 1;
  });
  // ---- Randstein: Blöcke von einem halben Schritt, innen von Algen schwarz
  m.alle((x, y, i) => {
    const d = [seiten & 1 ? y : 99, seiten & 2 ? 64 - x : 99, seiten & 4 ? 64 - y : 99, seiten & 8 ? x : 99];
    const k = Math.min(...d);
    if (k > 14) return;
    const laengs = d[0] === k || d[2] === k ? x : y;
    nass[i] = k > 13.6 ? 1 : 0;
    m.stoff[i] = 1;
    const f = Math.abs(((laengs + 16) % 32) - 16);
    m.h[i] = k > 12.4 ? -1 : (k < 1.6 ? 2.6 + k : k > 10.6 ? 5.4 - (k - 10.6) * 1.4 : 5) - (f < 0.9 ? 3 : f < 2 ? 0.7 : 0) - (korn(x, y) > 0.86 ? 1.1 : 0);
    m.ton[i] = (cloud(Math.floor((laengs + 16) / 32) * 3.3 + 0.5, (d[0] === k ? 1 : d[1] === k ? 2 : d[2] === k ? 3 : 4) * 2.1, 0, 9784) - 0.5) + (k > 8.6 + schlamm(x, y) * 3 ? -1 : 0) + (k > 12.4 ? -1 : 0);
  });
  if (seiten & 1) m.riss(40, 1, 1.5, 11, 9785, { ast: 0 });
  if (seiten & 8) m.riss(1, 44, 0.2, 11, 9786, { ast: 0 });
  if (seiten & 4) m.riss(20, 53, 1.4, 10, 9787, { ast: 0 });
  if (seiten & 2) m.riss(54, 20, 0.2, 9, 9788, { ast: 0 });
  return spiegel(m.bild({ base: 2.2 }), WET, (x, y) => nass[y * FEIN + x] === 1);
}

// ---------------------------------------------------------------- Rost über der Glut

/** Steg: ein Rost aus geschmiedeten Stäben zwischen schweren Trägern; durch die Löcher scheint die Glut */
function rost(): Pix {
  const m = new Meissel([IRON, ramp('#120908', '#2a1410', '#4a2216', '#70361e', '#985030')]);
  const n = rauschen(9791, 4),
    q = rauschen(9792, 13),
    rostig = rauschen(9793, 8),
    korn = rauschen(9794, 24);
  m.alle((x, y, i) => {
    const X = x % 32,
      Y = y % 32,
      tx = Math.min(X, 32 - X),
      ty = Math.min(Y, 32 - Y);
    m.ton[i] = 0.3;
    if (Math.min(tx, ty) < 3.4) {
      // Träger: doppeltes Flacheisen, an jeder Kreuzung und auf halbem Weg ein Niet
      const t = Math.min(tx, ty);
      m.h[i] = 5.4 - (t < 0.6 ? 2.4 : 0) - (korn(x, y) > 0.86 ? 0.8 : 0);
      const niet = Math.hypot(tx - (tx > ty ? Math.round(tx / 8) * 8 : 2), ty - (ty > tx ? Math.round(ty / 8) * 8 : 2));
      if (niet < 1.5) m.h[i] = 7.4 - niet;
    } else {
      // Stäbe: die einen laufen über die anderen
      const u = (X - 3.4) % 6.4,
        v = (Y - 3.4) % 6.4;
      const a = 1.5 - Math.abs(u - 5.6),
        b = 1.5 - Math.abs(v - 5.6);
      const uber = (Math.floor((X - 3.4) / 6.4) + Math.floor((Y - 3.4) / 6.4)) & 1;
      const A = a > 0 ? 2.8 + Math.sqrt(a) + (uber ? 0.9 : 0) : -9,
        B = b > 0 ? 2.8 + Math.sqrt(b) + (uber ? 0 : 0.9) : -9;
      m.h[i] = Math.max(A, B);
      if (m.h[i] < 0) {
        const g = n(x, y) * 0.66 + q(x, y) * 0.34;
        m.h[i] = -2;
        m.fest[i] = g < 0.42 ? PITCH : HEAT[g > 0.72 ? 3 : g > 0.62 ? 2 : g > 0.52 ? 1 : 0];
        return;
      }
    }
    if (rostig(x, y) * 0.6 + q(y, x) * 0.4 > 0.6) (m.stoff[i] = 1), (m.ton[i] = -0.4);
  });
  return m.bild({ ref: 4.4, schatten: 0.6, base: 1.7 });
}

// ---------------------------------------------------------------- Decken

/** Die Kappen eines Kreuzgewölbes: die Steine liegen in Reihen, die von den Rändern der Kachel zur Mitte hin steigen */
export function kappen(rampen: Col[][], seed: number): Meissel {
  const m = new Meissel(rampen);
  const flach = bruch(seed, 9),
    korn = rauschen(seed + 1, 24),
    fleck = rauschen(seed + 2, 6),
    wx = rauschen(9804, 11),
    wy = rauschen(9805, 11);
  m.alle((x, y, i) => {
    const X = x - 32 + (wx(x, y) - 0.5) * 1.6,
      Y = y - 32 + (wy(x, y) - 0.5) * 1.6;
    const quer = Math.abs(X) > Math.abs(Y);
    /** Abstand vom Rand der Kachel, Lage längs der Reihe */
    const v = 32 - Math.max(Math.abs(X), Math.abs(Y)),
      u = quer ? Y : X;
    const seite = quer ? (X > 0 ? 1 : 3) : Y > 0 ? 2 : 0;
    // Reihen, zum Scheitel hin schmaler
    const R = [0, 9, 17.4, 25];
    const k = v < 9 ? 0 : v < 17.4 ? 1 : v < 25 ? 2 : 3;
    const oben = R[k + 1] ?? 40;
    const b = [16, 14, 12, 20][k],
      U = u + (k & 1 ? b / 2 : 0) + 64 * b;
    const n = Math.floor(U / b),
      fu = Math.min(U - n * b, (n + 1) * b - U),
      fv = Math.min(k ? v - R[k] : 9, oben - v);
    const d = Math.min(fu, fv) - 0.7 + (korn(x, y) - 0.5) * 0.9;
    const id = n * 3 + k * 17 + seite * 41;
    m.h[i] = d < 0 ? 0.6 : Math.min(3, 1 + d * 1.2) + flach(x, y) * 0.22 - (korn(x, y) > 0.86 ? 0.9 : 0);
    m.ton[i] = (cloud(id * 1.7 + 0.5, id * 0.61 + 0.5, 0, 9806) - 0.5) * 1.5 + (fleck(x, y) > 0.66 ? 0.5 : fleck(x, y) < 0.36 ? -0.6 : 0) - 0.1;
  });
  m.riss(8, 30, 0.4, 18, seed + 6);
  m.riss(38, 6, 1.4, 14, seed + 7);
  m.riss(56, 44, 2.6, 14, seed + 8);
  return m;
}

/**
 * Kreuzgewölbe, ein Joch je Kachel: von den Ecken laufen Rippen zum Schlussstein. In den vier Kappen dazwischen sind die Steine in Reihen gemauert,
 * die zur Mitte hin steigen; an den Rändern der Kachel stößt Joch an Joch. (Diese Decke hängt auch in anderen Arenen.)
 */
export function gewoelbe(slab: Col[] = CINDER, rib: Col[] = BASALT, seed = 9801, wirbel = false): Pix {
  const m = kappen([slab, rib], seed),
    korn = rauschen(seed + 1, 24);
  // ---- Rippen: Kehle, Plättchen, Rundstab; alle paar Punkte eine Fuge
  m.alle((x, y, i) => {
    const X = Math.abs(x - 32),
      Y = Math.abs(y - 32);
    const q = Math.abs(X - Y) / Math.SQRT2,
      l = (X + Y) / Math.SQRT2;
    const r = Math.hypot(X, Y);
    if (wirbel && r > 8 && q < 6.4) {
      // ein Rückgrat: je Wirbel ein Körper, dahinter der Dorn, seitlich zwei Fortsätze, die nach außen zeigen
      const k = Math.floor((l - 0.9) / 7.4),
        v = (l - 0.9) / 7.4 - k,
        t = Math.abs(v - 0.42) / 0.36;
      const breit = 3 - (1 - Math.min(1, t)) * 0.7,
        ast = Math.abs(v * 7.4 - 2.2 - q * 0.42) < 1.15 && q < 6 - (k & 1) * 0.6;
      const alt = cloud(k * 3.1 + (x > 32 ? 7 : 0) + (y > 32 ? 13 : 0) + 0.5, 2, 0, seed + 9) - 0.5;
      if (t < 1 && q < breit) {
        m.stoff[i] = 1;
        m.h[i] = 5.4 + Math.sqrt(1 - (q / breit) ** 2) * 2.2 + (q < 0.9 && v > 0.3 ? 1.2 : 0) - (korn(x, y) > 0.84 ? 1.1 : 0);
        m.ton[i] = alt * 1.8 - 0.2;
        return;
      }
      if (ast) (m.stoff[i] = 1), (m.h[i] = 4.8 - q * 0.2), (m.ton[i] = alt * 1.8 - 0.7);
      else if (q < 3.2) (m.h[i] = 0), (m.ton[i] = -1);
      return;
    }
    if (q < 4.2 && r > 5) {
      m.stoff[i] = 1;
      const fuge = l % 11 > 10.1;
      m.h[i] = q < 1.7 ? 6.6 + Math.sqrt(2.9 - q * q) * 0.9 : q < 2.7 ? 5 : q < 3.5 ? 5.4 : 2.4;
      if (fuge) m.h[i] -= 1.6;
      if (korn(x, y) > 0.86) m.h[i] -= 1.1;
      m.ton[i] = (cloud(Math.floor(l / 11) * 2.3 + (x > 32 ? 5 : 0) + (y > 32 ? 9 : 0) + 0.5, 3, 0, 9810) - 1.1);
    }
    // ---- Schlussstein: Wulst, darin eine Rose mit acht Blättern, in der Mitte ein Loch, aus dem einmal eine Kette hing
    if (r < 9.4) {
      m.stoff[i] = 1;
      const a = Math.atan2(y - 32, x - 32),
        blatt = Math.abs(zig((a / Math.PI) * 8 + 0.5));
      m.h[i] = r > 7.4 ? 8.4 - Math.abs(r - 8.2) * 1.2 : r > 6.4 ? 5.4 : r > 1.8 ? 6 + (1 - blatt) * 1.6 - Math.abs(r - 4.2) * 0.3 : 2.4;
      m.ton[i] = 0.1;
      if (korn(x, y) > 0.86) m.h[i] -= 1;
    }
  });
  return m.bild({ ref: 3.4, base: 2, schatten: 0.9 });
}

/** Decke der Königshalle: tiefe Kassetten in drei Stufen, in jeder ein Stern aus Messing; das Feuer von unten hat sie verrußt */
function kassette(): Pix {
  const R = ramp('#0a0609', '#150d11', '#23171b', '#362529', '#4e393c', '#6b5150');
  const m = new Meissel([R, BRASS]);
  const flach = bruch(9821, 9),
    korn = rauschen(9822, 24),
    fleck = rauschen(9823, 6);
  m.alle((x, y, i) => {
    const d = Math.min(x, y, 64 - x, 64 - y);
    // Balken, Eierstab, zwei Stufen, Spiegel
    const laengs = Math.min(x, 64 - x) < Math.min(y, 64 - y) ? y : x;
    const ei = Math.abs((laengs % 5.333) - 2.667);
    m.h[i] = d < 4 ? 7 - (d < 0.8 ? 1.6 : 0) : d < 5 ? 5.6 : d < 8 ? 4 + Math.max(0, 1.7 - ei * 0.9) * (1 - Math.abs(d - 6.5) * 0.4) : d < 9 ? 3 : d < 12 ? 2.8 : d < 13 ? 1.8 : 0.8 + flach(x, y) * 0.12;
    if (korn(x, y) > 0.86) m.h[i] -= 0.8;
    m.ton[i] = (d < 4 ? 0.6 : d < 8 ? 0.6 : d < 12 ? 0.2 : -0.2) + (fleck(x, y) > 0.64 ? 0.4 : fleck(x, y) < 0.36 ? -0.6 : 0);
    // ---- der Stern: vier lange, vier kurze Strahlen, jeder mit einem Grat
    const X = x - 32,
      Y = y - 32,
      a = Math.atan2(Y, X),
      r = Math.hypot(X, Y);
    const strahl = (w: number, L: number): number => {
      const u = X * Math.cos(w) + Y * Math.sin(w),
        v = -X * Math.sin(w) + Y * Math.cos(w);
      if (u < 0 || u > L) return -1;
      const b = 3.2 * (1 - u / L);
      return Math.abs(v) < b ? (v < 0 !== (w > 0.8 && w < 3.6) ? 1 : 0.4) : -1;
    };
    let s = -1;
    for (let k = 0; k < 8; k++) s = Math.max(s, strahl((k * Math.PI) / 4, k & 1 ? 10.5 : 17));
    if (s > 0) {
      m.stoff[i] = 1;
      m.h[i] = 3.4;
      m.ton[i] = s > 0.7 ? 0.9 : -0.6;
      if (r < 4.4) (m.h[i] = r < 2.6 ? 6.6 - r * 0.6 : 3), (m.ton[i] = r < 2.6 ? 0.8 : -0.8);
      if (fleck(y, x) > 0.62) m.ton[i] -= 0.8;
    } else if (r > 11.6 && r < 13.2 && Math.abs(zig((a / Math.PI) * 4)) < 0.8) {
      m.stoff[i] = 1;
      m.h[i] = 2.6;
      m.ton[i] = -0.7;
    }
  });
  // ein Balken ist gerissen
  m.riss(20, 1, 1.4, 12, 9824);
  m.riss(2, 46, 0.3, 12, 9825);
  return m.bild({ ref: 3.4, base: 1.4 });
}

export const kryptaBoeden: Fein = {
  ...Object.fromEntries([0, 1, 2, 3, 4].map((n) => [T.KR_PAVE0 + n, () => pflaster(n, n === 1 || n === 3)])),
  [T.KR_FORE]: () => hof(2, 9701, 0),
  [T.KR_FORE2]: () => hof(4, 9711, 1),
  [T.KR_BRIDGE]: () => hof(3, 9721, 2),
  [T.KR_DAIS]: () => platte(9731, KING, { ton: 0.6, risse: [[50, 4, 1.9, 30], [10, 40, 0.5, 18]] }),
  [T.KR_STEP]: () => stufe(),
  [T.KR_RISER]: stirn,
  [T.KR_OBS]: () => obsidian(9735, false),
  [T.KR_OBS2]: () => obsidian(9745, true),
  [T.KR_OBS_RUNE]: obsidianrune,
  [T.KR_HALL]: () => hallenplatte(false),
  [T.KR_HALL2]: () => hallenplatte(true),
  [T.KR_PATH_L]: () => prunkweg(-1),
  [T.KR_PATH]: () => prunkweg(0),
  [T.KR_PATH_R]: () => prunkweg(1),
  ...Object.fromEntries(Array.from({ length: 16 }, (_, n) => [T.KR_POOL0 + n, () => becken(n)])),
  [T.GRATE]: rost,
  [T.VAULT]: () => gewoelbe(),
  [T.KR_COFFER]: kassette,
};
