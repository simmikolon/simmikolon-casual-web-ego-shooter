// Feine Böden, aus denen einen etwas ansieht: Gartenerde, Grabplatten, Totenwasser und der Stern im Chor des Beinhauses, die Asche der Hölle, die Graberde der Klamm.
// Erde, Asche und Stein sind die groben Kacheln, damit sie ohne Bruch in die Nachbarn übergehen; neu ist nur, was darauf liegt.
import { Pix, ramp } from '../../../gfx/pix';
import { Gebein } from '../../deko/gebein';
import { Bildwerk, cloud, rot } from '../../deko/werkzeug';
import { clamp } from '../../../core/util';
import { POLISHED, T, WET } from '../ids';
import { scorched } from '../hoelle';
import { klEarth } from '../klamm';
import { CHALK, OLD, choir, deadWater, earth, grave } from '../ossuar';
import { ALT, BEIN } from './gebein';
import { ERDE, GLATT, STEIN } from './verfeinern';
import { FEIN, davor, dunkler, grund, ort, vorn, type Fein } from './werk';

const at = ort(FEIN);

/** Was im Boden liegt: Schädel [x, y der Mitte, Größe, Drehung, Neigung zur Seite], Knochen [x, y, Winkel, halbe Länge] */
interface Fund {
  kopf?: [number, number, number, number, number][];
  bein?: [number, number, number, number][];
}

/** Legt Gebein auf den Boden; ein Teil steckt noch darin (tief = 0..1): die Knochen stellenweise, die Schädel mit ihrer Unterseite */
export function fund(o: Pix, seed: number, f: Fund, tief: number): Pix {
  const p = new Bildwerk();
  for (const [k, [x, y, a, L]] of (f.bein ?? []).entries()) {
    const G = new Gebein(p, k % 2 ? ALT : BEIN, 1, seed + k, { dirt: 0.9, much: 0 });
    G.shaft(at(x - Math.cos(a) * L, y - Math.sin(a) * L), at(x + Math.cos(a) * L, y + Math.sin(a) * L), 1.15);
  }
  const liegt = (fig: Pix, weg: (x: number, y: number) => boolean): void => {
    for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) if (fig.has(x, y) && weg(x, y)) fig.erase(x, y);
    davor(o, fig, 0, 0, { dx: 2, dy: 2, k: 0.5 });
  };
  liegt(vorn(p, FEIN, FEIN), (x, y) => cloud(x / 5, y / 5, 0, seed + 40) > 0.9 - tief * 0.3);
  for (const [k, [x, y, s, yaw, roll]] of (f.kopf ?? []).entries()) {
    const q = new Bildwerk();
    const G = new Gebein(q, k % 2 ? ALT : BEIN, 1, seed + 20 + k, { dirt: 0.8, much: 0 });
    G.schaedel(rot(yaw, -14, roll), at(x + Math.sin((roll * Math.PI) / 180) * -6 * s, y + 6 * s, 5), s, { gaps: [k + 1, 6], lose: true, hole: k % 2 ? [1.6, 9.6, 2.6, 1.1] : undefined });
    liegt(vorn(q, FEIN, FEIN), (X, Y) => Y > y + (5 - tief * 3) * s + (cloud(X / 2.4, 0, 0, seed + 41 + k) - 0.5) * 5);
  }
  return o;
}

/** Grabplatte mit Totenkopf: tief ins Relief gehauen, von Schritten blank gelaufen */
function totenplatte(): Pix {
  const o = grund(grave(1), STEIN, 1452);
  const p = new Bildwerk();
  const G = new Gebein(p, CHALK, 1, 1452, { dirt: 0.5, much: 0.8 });
  G.shaft(at(17, 50, -4), at(47, 40, -4), 1.7);
  G.shaft(at(17, 40, -5), at(47, 50, -5), 1.7);
  G.schaedel(rot(0, 4, 0), at(32, 34, 3), 1.8, { jaw: 0.16, gaps: [2, 5] });
  return davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 2, dy: 2, k: 0.45 });
}

/**
 * Haut etwas in eine Grabplatte: `tief` sagt, wie tief der Stein bei (x, y) fehlt (0..1). Das Licht kommt von links oben: die Wand dort liegt
 * im Schatten, die gegenüber fängt es. Unzählige Schritte haben die Kanten verschliffen, stellenweise ist kaum noch etwas da.
 */
function gehauen(kind: number, tief: (x: number, y: number) => number): Pix {
  const o = grund(grave(kind), STEIN, 1461 + kind);
  const T0 = (x: number, y: number): number => {
    const t = tief(x + 0.5, y + 0.5);
    return t > 0 ? t * (cloud(x / 9, y / 9, 0, 1461 + kind) > 0.68 ? 0.45 : 1) + (cloud(x / 1.6, y / 1.6, 0, 1463 + kind) - 0.5) * 0.3 : 0;
  };
  for (let y = 8; y < 54; y++) for (let x = 8; x < 54; x++) {
    const t = T0(x, y),
      hell = T0(x - 1, y - 1) - T0(x + 1, y + 1);
    if (t <= 0) {
      // die Lippe rechts unten: dort bricht der Stein hell aus
      if (hell > 0.35) o.set(x, y, CHALK[hell > 0.75 ? 5 : 4]);
      continue;
    }
    // im Grund steht Schmutz
    if (hell > 0.3) o.set(x, y, CHALK[4]);
    else if (hell < -0.3) o.set(x, y, CHALK[0]);
    else o.set(x, y, t > 0.7 ? CHALK[0] : t > 0.3 ? CHALK[1] : CHALK[2]);
  }
  return o;
}

/** Zeilen, die niemand mehr lesen kann: Kratzer, Stummel von Buchstaben, Lücken. Je Zeile [x, y, Breite] */
const zeilen = (seed: number, list: [number, number, number][]) => (x: number, y: number): number => {
  for (const [x0, y0, w] of list) {
    const v = y - y0;
    if (x < x0 || x > x0 + w || v < 0 || v > 4) continue;
    // die Buchstaben stehen verschieden breit; von manchen blieb nur der Fuß, von anderen nichts
    const s = (x - x0) / 4.3 + (cloud(x / 9, y0, 0, seed) - 0.5) * 1.4,
      k = Math.floor(s),
      u = s - k;
    const h = (i: number): number => cloud(k * 3.7 + 0.5, y0 * 1.3 + i * 5.1, 0, seed);
    if (h(0) < 0.3 || u > 0.8) return 0;
    const von = h(1) < 0.42 ? 2 : 0;
    if (v < von) return 0;
    return u < 0.3 || (h(2) > 0.5 && u > 0.55) || (v < von + 1 && h(3) > 0.55) || (v > 3 && h(4) > 0.6) ? 0.85 : 0;
  }
  return 0;
};

/** Grabplatte mit Kreuz: gekerbte Balken, die sich nach den Enden verbreitern */
function kreuzplatte(): Pix {
  const text = zeilen(1471, [[16, 43, 32], [20, 48.6, 24]]);
  /** Kerbe entlang eines Balkens: u läuft vom Schnittpunkt nach außen (L = Länge), v quer dazu */
  const balken = (u: number, v: number, L: number): number => {
    if (u < -2 || u > L) return 0;
    const half = 2.9 + Math.max(0, (u - L * 0.5) / (L * 0.5)) ** 2 * 2.4;
    return clamp((half - Math.abs(v)) / 1.5, 0, 1) * clamp((L - u) / 1.2, 0, 1);
  };
  return gehauen(0, (x, y) => {
    const X = x - 32,
      Y = y - 21;
    return Math.max(balken(-Y, X, 11), balken(Y, X, 19.5), balken(X, Y, 13.5), balken(-X, Y, 13.5), text(x, y));
  });
}

/** Grabplatte mit Stundenglas: zwei Kolben, oben ist nichts mehr, der Sand liegt unten */
function stundenplatte(): Pix {
  const text = zeilen(1477, [[17, 47.6, 30]]);
  /** halbe Weite des Glases, v = Abstand vom Hals */
  const weit = (v: number): number => 1.3 + 10.4 * Math.sin((clamp(v / 14.5, 0, 1) * Math.PI) / 2) ** 1.5;
  return gehauen(2, (x, y) => {
    const X = Math.abs(x - 32),
      Y = y - 27;
    const v = Math.abs(Y);
    // oben und unten die Teller
    if (v > 14.5) return v < 18 && X < 14.5 ? clamp((14.5 - X) / 1.5, 0, 1) * clamp((18 - v) / 1.2, 0, 1) : text(x, y);
    const w = weit(v);
    if (X > w + 1.1) return 0;
    if (X > w - 1.1) return 0.9;
    // der Sand: ein Kegel, darüber noch der letzte Faden
    if (Y > 0 && Y > 5.5 + X * 0.62) return cloud(x / 1.2, y / 1.2, 0, 1475) > 0.5 ? 0.62 : 0.2;
    return Y > -2 && Y < 7 && X < 0.6 ? 0.5 : 0;
  });
}

/** Der Stern im Chor: acht Schenkelknochen, bündig in den Schiefer eingelegt, die Köpfe nach außen, in der Mitte ein durchgesägter Knochen, ringsum ein Reif */
function stern(): Pix {
  const o = grund(choir(1562), GLATT);
  /** Umriss eines Knochens, u von der Mitte nach außen, v quer: > 0 ist innen */
  const femur = (u: number, v: number): number =>
    Math.max(
      Math.min(1.75 + ((u - 15.5) / 9) ** 2 * 0.8 - Math.abs(v), u - 9, 23 - u),
      2.9 - Math.hypot(u - 22.4, v - 2.2),
      2.9 - Math.hypot(u - 22, v + 2.2),
      1.9 - Math.hypot(u - 9.8, v - 1.2),
      1.9 - Math.hypot(u - 9.8, v + 1.2),
    );
  /** wie weit (x, y) in der Einlage liegt, und in welcher: 0..7 die Knochen, 8 die Mitte, ab 9 die Stücke des Reifs */
  const lage = (x: number, y: number): [number, number, number, number] => {
    const X = x - 31.5,
      Y = y - 31.5,
      r = Math.hypot(X, Y),
      a = Math.atan2(Y, X);
    if (r < 7.4) return [6.8 - r, 8, r, a];
    if (r > 26.4) {
      // der Reif ist aus Rippen gelegt: zwölf Stücke, dazwischen eine Fuge
      const s = (a / 6.283 + 1.02) * 12,
        f = s - Math.floor(s);
      return [Math.min(1.35 - Math.abs(r - 28.1), (Math.min(f, 1 - f) * r * 6.283) / 12 - 0.5), 9 + (Math.floor(s) % 12), f, r];
    }
    const k = Math.round((a / 6.283) * 8),
      b = (k / 8) * 6.283;
    const u = X * Math.cos(b) + Y * Math.sin(b),
      v = Y * Math.cos(b) - X * Math.sin(b);
    return [femur(u, v), (k + 8) % 8, u, v];
  };
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    const [d, k, u, v] = lage(x, y);
    if (d <= 0) {
      if (d > -1) dunkler(o, x, y, 0.45);
      continue;
    }
    const alt = cloud(k * 3.3, 1, 0, 1563) > 0.56 ? 1 : 0;
    // Kante: links oben hell, rechts unten dunkel; sonst liegt alles flach
    const e = lage(x - 1, y - 1)[0] <= 0 ? 1 : lage(x + 1, y + 1)[0] <= 0 ? -1 : 0;
    let i: number;
    if (k === 8) {
      // die Schnittfläche: außen dicht, innen schwammig, in der Mitte leer
      const poren = cloud(x / 1.3, y / 1.3, 0, 1564);
      i = u > 4.4 ? 4 + (e < 0 ? -1 : e) : u > 2.4 ? (poren > 0.54 ? 3 : 1) : 0;
      if (u > 3 && Math.abs(v - 0.9) * u < 0.6) i = 1;
    } else if (k > 8) i = 2 + (e > 0 ? 1 : 0) - (cloud(x / 3, y / 3, 0, 1565) > 0.66 ? 1 : 0);
    else {
      const faser = cloud(u / 5 + k * 7, v / 0.8, k, 1566);
      i = (u > 19.6 ? 4 : 3) - alt + e + (faser > 0.66 ? 1 : faser < 0.32 ? -1 : 0);
      // hier und da ist einer gesprungen
      const riss = u - 15 - (cloud(k * 5.1, 2, 0, 1567) - 0.5) * 8 - Math.sin(v * 2.4) * 0.8;
      if (cloud(k * 9.7, 5, 0, 1568) > 0.52 && Math.abs(riss) < 0.6) i = 0;
    }
    o.set(x, y, OLD[clamp(i, 0, 5)]);
  }
  for (let k = 3; k < o.d.length; k += 4) o.d[k] = POLISHED;
  return o;
}

/** Totenwasser, in dem ein Gesicht liegt: bleich, mit offenem Mund, von Schlieren überzogen */
function gesicht(seed: number, x: number, y: number, yaw: number, roll: number): Pix {
  const o = grund(deadWater(), GLATT);
  const R = ramp('#020506', '#050c0d', '#0a1716', '#10241f', '#17332a', '#214538');
  const p = new Bildwerk();
  const G = new Gebein(p, R, 1, seed, { dirt: 0.8, much: 0 });
  G.schaedel(rot(yaw, -9, roll), at(x, y + 13, 0), 2.1, { jaw: 0.85, gaps: [2, 5] });
  const fig = vorn(p, FEIN, FEIN);
  for (let j = 0; j < FEIN; j++) for (let i = 0; i < FEIN; i++) {
    if (!fig.has(i, j)) continue;
    // nach den Rändern zu versinkt es
    const d = Math.hypot(i - x, (j - y) * 0.86) / 22;
    if (cloud(i / 5, j / 2.2, 0, seed + 1) > 1.16 - d * 0.5) fig.erase(i, j);
    else if (cloud(i / 11, j / 2, 0, seed + 2) > 0.62) dunkler(fig, i, j, 0.68);
  }
  o.blit(fig, 0, 0);
  for (let k = 3; k < o.d.length; k += 4) o.d[k] = WET;
  return o;
}

export const bodenFein: Fein = {
  [T.BH_EARTH0]: () => fund(grund(earth(1569, 0), ERDE, 1569), 1569, { kopf: [[37, 28, 1.4, 24, -16]], bein: [[25, 24, 0.5, 5], [50, 52, -1.3, 6], [12, 50, 0.9, 5]] }, 0.6),
  [T.BH_EARTH1]: () => fund(grund(earth(1570, 0.07), ERDE, 1570), 1570, { bein: [[15, 16, 0.5, 6], [22, 52, 1.9, 5.4], [50, 50, 1.5, 6]] }, 0.6),
  [T.BH_EARTH2]: () => fund(grund(earth(1571, 0.14), ERDE, 1571), 1571, { bein: [[32, 16, -0.3, 6], [29, 36, 0.1, 6], [50, 50, 1.3, 6]] }, 0.6),
  [T.BH_GRAVE0]: kreuzplatte,
  [T.BH_GRAVE1]: totenplatte,
  [T.BH_GRAVE2]: stundenplatte,
  [T.BH_CHOIR2]: stern,
  [T.BH_WATER2]: () => gesicht(1572, 38, 30, 24, 12),
  [T.BH_WATER3]: () => gesicht(1575, 28, 32, -18, -20),
  [T.HELL_BONES]: () => fund(grund(scorched(927, 0), ERDE, 927), 927, { kopf: [[35, 40, 1.12, 20, 22], [53, 44, 1.06, -24, -14], [45, 57, 1, 10, -30]], bein: [[31, 21, -0.4, 8], [9, 46, 0.2, 5], [18, 54, 1.1, 6]] }, 0.35),
  [T.HELL_BONES2]: () => fund(grund(scorched(929, 0.15), ERDE, 929), 929, { kopf: [[10, 21, 1.1, 26, -12], [48, 30, 1.12, -20, 18]], bein: [[22, 36, -0.5, 7], [26, 52, 0.2, 5]] }, 0.35),
  [T.KL_EARTH_BONES]: () => fund(grund(klEarth(2233, 5), ERDE, 2233), 2233, { kopf: [[33, 33, 1.2, 16, -20]], bein: [[20, 15, 0.3, 6], [19, 21, -0.3, 6], [36, 47, 0.2, 5]] }, 0.5),
};
