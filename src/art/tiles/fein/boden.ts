// Feine Böden, aus denen einen etwas ansieht: Gartenerde, Grabplatte und Totenwasser im Beinhaus, die Asche der Hölle, die Graberde der Klamm.
// Erde, Asche und Stein sind die groben Kacheln, damit sie ohne Bruch in die Nachbarn übergehen; neu ist nur, was darauf liegt.
import { Pix, ramp } from '../../../gfx/pix';
import { Gebein } from '../../deko/gebein';
import { Bildwerk, cloud, rot } from '../../deko/werkzeug';
import { T, WET } from '../ids';
import { scorched } from '../hoelle';
import { klEarth } from '../klamm';
import { CHALK, deadWater, earth, grave } from '../ossuar';
import { ALT, BEIN } from './gebein';
import { FEIN, davor, dunkler, grund, ort, vorn, type Fein } from './werk';

const at = ort(FEIN);

/** Was im Boden liegt: Schädel [x, y der Mitte, Größe, Drehung, Neigung zur Seite], Knochen [x, y, Winkel, halbe Länge] */
interface Fund {
  kopf?: [number, number, number, number, number][];
  bein?: [number, number, number, number][];
}

/** Legt Gebein auf den Boden; ein Teil steckt noch darin (tief = 0..1): die Knochen stellenweise, die Schädel mit ihrer Unterseite */
function fund(o: Pix, seed: number, f: Fund, tief: number): Pix {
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
  const o = grund(grave(1));
  const p = new Bildwerk();
  const G = new Gebein(p, CHALK, 1, 1452, { dirt: 0.5, much: 0.8 });
  G.shaft(at(17, 50, -4), at(47, 40, -4), 1.7);
  G.shaft(at(17, 40, -5), at(47, 50, -5), 1.7);
  G.schaedel(rot(0, 4, 0), at(32, 34, 3), 1.8, { jaw: 0.16, gaps: [2, 5] });
  return davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 2, dy: 2, k: 0.45 });
}

/** Totenwasser, in dem ein Gesicht liegt: bleich, mit offenem Mund, von Schlieren überzogen */
function gesicht(seed: number, x: number, y: number, yaw: number, roll: number): Pix {
  const o = grund(deadWater());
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
  [T.BH_EARTH0]: () => fund(grund(earth(1569, 0)), 1569, { kopf: [[37, 28, 1.4, 24, -16]], bein: [[25, 24, 0.5, 5], [50, 52, -1.3, 6], [12, 50, 0.9, 5]] }, 0.6),
  [T.BH_EARTH1]: () => fund(grund(earth(1570, 0.07)), 1570, { bein: [[15, 16, 0.5, 6], [22, 52, 1.9, 5.4], [50, 50, 1.5, 6]] }, 0.6),
  [T.BH_EARTH2]: () => fund(grund(earth(1571, 0.14)), 1571, { bein: [[32, 16, -0.3, 6], [29, 36, 0.1, 6], [50, 50, 1.3, 6]] }, 0.6),
  [T.BH_GRAVE1]: totenplatte,
  [T.BH_WATER2]: () => gesicht(1572, 38, 30, 24, 12),
  [T.BH_WATER3]: () => gesicht(1575, 28, 32, -18, -20),
  [T.HELL_BONES]: () => fund(grund(scorched(927, 0)), 927, { kopf: [[35, 40, 1.12, 20, 22], [53, 44, 1.06, -24, -14], [45, 57, 1, 10, -30]], bein: [[31, 21, -0.4, 8], [9, 46, 0.2, 5], [18, 54, 1.1, 6]] }, 0.35),
  [T.HELL_BONES2]: () => fund(grund(scorched(929, 0.15)), 929, { kopf: [[10, 21, 1.1, 26, -12], [48, 30, 1.12, -20, 18]], bein: [[22, 36, -0.5, 7], [26, 52, 0.2, 5]] }, 0.35),
  [T.KL_EARTH_BONES]: () => fund(grund(klEarth(2233, 5)), 2233, { kopf: [[33, 33, 1.2, 16, -20]], bein: [[20, 15, 0.3, 6], [19, 21, -0.3, 6], [36, 47, 0.2, 5]] }, 0.5),
};
