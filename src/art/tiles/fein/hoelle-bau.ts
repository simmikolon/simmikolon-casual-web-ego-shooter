// Feine Kacheln der Hölle, was gebaut ist: das Pflaster des Tals, die verrußte Mauer der Torhalle, Sarkophage und die Basaltsäulen im See.
import { ramp, type Pix } from '../../../gfx/pix';
import { mulberry32 } from '../../../core/util';
import { cloud } from '../../deko/werkzeug';
import { BASALT, CINDER, HEAT } from '../common';
import { HELLR, SCORCH } from '../hoelle';
import { T } from '../ids';
import { GEPFLASTERT, platten } from './krypta-boeden';
import { sarg, sargdeckel } from './krypta-pfeiler';
import { bruch, Meissel, rauschen, zellen, type Strich } from './meissel';
import type { Fein } from './werk';

/** Pflaster des Tals: große, zersprungene Platten, in den Fugen und Senken liegt Asche */
function brandpflaster(n: number, seed: number): Pix {
  const m = new Meissel([HELLR, ramp('#171011', '#261c1d', '#3a2d2d', '#54433f', '#6d5a53')]);
  m.quader(platten(n), seed, { ...GEPFLASTERT, rau: 0.6, ton: 0.7, scharten: 3 });
  const blank = rauschen(10101, 5),
    asche = rauschen(10102, 5),
    zehr = rauschen(10103, 15),
    korn = rauschen(10104, 26),
    zug = rauschen(10105, 6);
  const rng = mulberry32(seed + 24);
  for (let k = 0; k < 3; k++) m.riss(8 + rng() * 46, 8 + rng() * 42, rng() * 6.28, 16 + rng() * 20, seed + 31 + k, { tief: 2.4, ast: 0.14 });
  m.alle((x, y, i) => {
    // (das Rauschen verzogen, sonst sieht man sein Raster)
    const X = x + (zug(x, y) - 0.5) * 22,
      Y = y + (zug(y, x) - 0.5) * 22;
    const v = asche(X, Y) * 0.7 + zehr(x, y) * 0.3;
    if (blank(X, Y) > 0.64) m.ton[i] += 0.4;
    else if (blank(Y, X) < 0.36) m.ton[i] -= 0.5;
    if (m.fuge[i]) return void (v > 0.44 && ((m.stoff[i] = 1), (m.h[i] += 1), (m.ton[i] = -0.6)));
    if (korn(x, y) > 0.9) m.h[i] -= 0.9;
    // verwehte Asche: ein dünner Schleier mit zerfressenem Rand
    if (v > 0.68) (m.stoff[i] = 1), (m.h[i] = m.h[i] * 0.6 + 1.2), (m.ton[i] = -0.5 + (korn(x, y) > 0.7 ? 0.5 : 0));
  });
  return m.bild({ base: 2.3 });
}

/** Mauer der Torhalle: kleine Quader, vom Ruß geschwärzt; vor ihr hängen Fratzen und Ketten, über ihr stehen die Zähne des Tors */
export function hallenmauer(seed: number): Meissel {
  const m = new Meissel([SCORCH]).quader(Meissel.verband(32, 16), seed, { rau: 0.8, platten: 8, scharten: 1.6 });
  const russ = rauschen(10111, 5, 4),
    zehr = rauschen(10112, 16);
  m.riss(12, 8, 1.1, 26, seed + 3);
  m.riss(47, 30, 1.9, 24, seed + 4);
  m.alle((x, y, i) => {
    const v = russ(x, y) * 0.72 + zehr(x, y) * 0.28;
    if (v > 0.6) m.ton[i] -= 0.6;
    if (v > 0.72) m.ton[i] -= 0.5;
  });
  return m.fahnen(10113, -0.5, 0, 999, 0.3);
}
export const HALLE = 2.8;

// ---------------------------------------------------------------- Basalt im See

/**
 * Eine Säule hat sechs Seiten, und um sie herum läuft die Kachel genau einmal: sechs Flächen, quer in Trommeln gesprungen. Unten steht sie in der
 * Glut (deren Spiegel liegt auf Zeile 54); von dort steigt die Hitze in den Kanten auf
 */
function basaltschaft(): Pix {
  const S = 64 / 6;
  const m = new Meissel([BASALT]);
  const flach = bruch(10121, 7, 8),
    korn = rauschen(10122, 24),
    fleck = rauschen(10123, 7, 5),
    kerb = rauschen(10124, 14, 10);
  m.alle((x, y, i) => {
    const k = Math.floor(x / S),
      u = x - k * S,
      e = Math.min(u, S - u);
    // jede Seite springt an anderen Stellen quer durch
    const L = 17 + cloud(k * 2.9 + 0.5, 1, 0, 10125) * 8,
      q = (((y + cloud(k * 3.3 + 0.5, 4, 0, 10126) * 40 + (kerb(x, 3) - 0.5) * 2) % (64 / Math.round(64 / L))) + 64) % (64 / Math.round(64 / L));
    m.h[i] = 3.6 + flach(x, y) * 0.26 - (e < 0.7 ? 2.4 : e < 1.7 && kerb(x, y) > 0.66 ? 1.4 : 0) - (q < 0.9 ? 1.7 : 0) - (korn(x, y) > 0.87 ? 1 : 0);
    m.ton[i] = (cloud(k * 1.7 + 0.5, Math.floor((y + 9) / 21.4) + 0.5, 0, 10127) - 0.5) * 1.3 + (u < 2.4 ? 0.5 : u > S - 2.6 ? -0.5 : 0) + (fleck(x, y) > 0.64 ? 0.4 : fleck(x, y) < 0.36 ? -0.6 : 0);
    if (y > 38 && y < 58) m.ton[i] -= 0.6;
  });
  m.riss(15, 8, 1.4, 18, 10128);
  m.riss(48, 22, 1.8, 16, 10129);
  for (const [k, L, h] of [[0, 17, 2.6], [1, 9, 2.1], [2, 13, 2.4], [3, 21, 2.7], [4, 7, 2], [5, 14, 2.4]]) m.glutriss(k * S + 0.2, 57, -1.57, L, 10131 + k, { heiss: h, ast: 0.06, krumm: 0.24 });
  return m.bild({ base: 2.4 });
}
/** ... von oben: gebrochen, in Scherben, zwischen denen die Kälte des Steins steht */
function basaltbruch(): Pix {
  const m = new Meissel([BASALT]);
  const z = zellen(10141, 6),
    f = zellen(10142, 13),
    zug = rauschen(10143, 7),
    korn = rauschen(10144, 26);
  m.alle((x, y, i) => {
    const X = x + (zug(x, y) - 0.5) * 7,
      Y = y + (zug(y, x) - 0.5) * 7;
    const [a, b, k, dx, dy] = z(X, Y),
      [c, d, l] = f(X, Y);
    const w = cloud(k * 1.9 + 0.5, 0.5, 0, 10145),
      v = cloud(l * 1.3 + 0.5, 0.5, 0, 10146);
    m.h[i] = 3.2 + (w - 0.5) * 2 + dx * (w - 0.4) * 5 + dy * (v - 0.5) * 3 - (b - a < 0.09 ? 2.4 : 0) - (d - c < 0.06 && v > 0.5 ? 0.9 : 0) - (korn(x, y) > 0.87 ? 1 : 0);
    m.ton[i] = (w - 0.5) * 1.6 + (v - 0.5) * 0.8;
  });
  return m.bild({ base: 2.5 });
}

/** Die Siegel der Sarkophage: tief im Stein, außen orange, im Grund gelb vor Hitze */
const SIEGELGLUT = [HEAT[1], HEAT[2], HEAT[3], HEAT[4]];
/** Ein Dreizack, der nach unten in einem Kreuz endet */
const DREIZACK: Strich[] = [[2.5, 0, 2.5, 5.6], [0.3, 0.2, 0.3, 1.8], [0.3, 1.8, 2.5, 3], [4.7, 0.2, 4.7, 1.8], [4.7, 1.8, 2.5, 3], [1.1, 4.5, 3.9, 4.5]];
/** Ihr Schein auf dem Stein */
const HOF: [number, number, number] = [1.4, 1.08, 0.84];

export const hoelleBau: Fein = {
  [T.HELL_PAVE]: () => brandpflaster(1, 10151),
  [T.HELL_PAVE2]: () => brandpflaster(4, 10161),
  [T.HELL_BRICK]: () => hallenmauer(10171).bild({ base: HALLE }),
  [T.HELL_COLUMN]: basaltschaft,
  [T.HELL_COLUMN_TOP]: basaltbruch,
  [T.HELL_SARC]: () => sarg(10181, BASALT, CINDER, SIEGELGLUT, HOF, DREIZACK),
  [T.HELL_SARCTOP]: () => sargdeckel(10191, BASALT, SIEGELGLUT, HOF),
};
