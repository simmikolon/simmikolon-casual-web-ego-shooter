// Feine Kacheln der Glutkrypta: die Kerzennische vor dem Bild des Feuers und der Fries aus Königsmasken und Feuerscharten.
import { Pix, emi, hex } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { flamme, kerze, type Docht } from '../../deko/licht';
import { koenigsmaske } from '../../deko/krypta';
import { Bildwerk, cloud, crack, plate, type Skin } from '../../deko/werkzeug';
import { BASALT, HEAT, bricks, inArch } from '../common';
import { T } from '../ids';
import { BRASS } from '../koenige';
import { FEIN, bogen, davor, grund, ort, schein, vorn, zeile, type Fein } from './werk';

const PITCH = hex('#0a0608');
const FLAMME = ['#c94f14', '#ff8a26', '#ffc458', '#fff0b8'].map((c) => emi(c));
const at = ort(FEIN);

/** Nische mit Kerzen vor einem Bild des Feuers: aus Messing getrieben, von unten beschienen */
function kerzennische(): Pix {
  const o = grund(bricks(1161, BASALT, 16, 8, 0.1, 1));
  bogen(o, 32, 20, 26, 54, [BASALT[5], BASALT[4], BASALT[2], BASALT[1], PITCH, PITCH], (x, y) => {
    const n = cloud(x / 4, y / 3, 0, 1161);
    // unten glimmt der Docht der heruntergebrannten Lichter in der Tiefe
    if (y > 45 && n > 0.62 - (y - 45) * 0.03) return HEAT[0];
    return n > 0.66 ? BASALT[1] : PITCH;
  });
  const p = new Bildwerk();
  const M: Skin = (t, w) => {
    const n = cloud(w[0] / 3, w[1] / 5, 0, 44);
    t.l = t.l * 0.72 + (n > 0.64 ? 0.12 : n < 0.34 ? -0.12 : 0);
    if (cloud(w[0] / 1.6, w[1] / 11, 0, 45) > 0.76) t.l -= 0.2;
  };
  // drei Zungen, die umeinander steigen, und ein Kern
  for (const [x, y, x1, y1, x2, y2, x3, y3, r, g] of [
    [27, 42, 23.6, 33, 27.4, 27, 25.6, 19, 3.6, 1],
    [37.4, 42, 41, 34, 36.6, 28.6, 38.8, 21, 3.4, 2],
    [32, 43, 28.6, 31, 35.4, 22, 31.6, 10, 5, 3],
    [32, 43, 33.6, 36, 30.4, 31, 32.4, 25, 2.2, 4],
  ]) p.path([at(x, y, g), at(x1, y1, g * 1.4), at(x2, y2, g * 1.4), at(x3, y3, g)], (t) => r * (1 - t ** 1.4) + 0.4, BRASS, g === 4 ? (t, w, up) => ((t.l += 0.22), M(t, w, up)) : M, { group: g, step: 5 });
  for (const x of [22, 42]) p.orb(at(x, 41, 0), [1.4, 1.4, 1], BRASS, M, { group: 5 });
  davor(o, vorn(p, FEIN, FEIN), 0, 0, { dx: 2, dy: 2, k: 0.7 });
  // ---- Sims: vorn abgebrochen, das Wachs von Jahren läuft darüber
  for (let x = 8; x < 56; x++) {
    const chip = cloud(x / 3, 0, 0, 47) > 0.68 ? 1 : 0;
    [5, 5 - chip, 3, 3 - chip, 1, 0].forEach((i, k) => o.set(x, 54 + k, BASALT[i]));
  }
  const q = new Bildwerk();
  const dochte: Docht[] = [
    [17, 8, 1.5],
    [23.6, 12, 1.6],
    [31, 6, 1.7],
    [38.8, 10, 1.5],
    [46, 14.5, 1.6],
  ].map(([x, h, r], i) => kerze(q, at(x, 53.4, 4 + (i & 1) * 2), h, r, 11 + i * 3, { run: 1 + (i % 3) * 1.4, flame: 5.4 + (i & 1) }));
  const drin = (x: number, y: number): boolean => y < 54 && inArch(x, y, 32, 20, 26);
  for (const d of dochte) schein(o, d.at[0], FEIN - d.at[1] - 2, 8, [1.35, 1.2, 1], drin);
  davor(o, vorn(q, FEIN, FEIN), 0, 0, { dx: 1, dy: 1, k: 0.6 });
  for (const d of dochte) flamme(o, Math.round(d.at[0]), Math.round(FEIN - d.at[1]), d.h, d.ph, FLAMME);
  return o;
}

/** Fries über den Arkaden: Königsmasken im Wechsel mit Feuerscharten (`lit`). Die Gesimse oben und unten sind die der Nachbarn */
function fries(lit: boolean): Pix {
  const o = grund(bricks(1171, BASALT, 16, 8, 0.08, 0));
  if (lit) {
    for (const cx of [16, 48]) bogen(o, cx, 9, 28, 52, [BASALT[5], BASALT[3], BASALT[1], PITCH], (x, y) => {
      // dahinter brennt es: Zungen, die nach oben hin dünner werden
      const u = x - cx;
      const n = cloud(x / 2.4 + cx, y / 7, 0, 1175);
      const t = (y - 12) / 40 + (n - 0.5) * 0.9 - Math.abs(u) * 0.02;
      return t < 0.06 ? PITCH : HEAT[clamp(Math.floor(t * 5.6), 0, 5)];
    });
  } else {
    const S: Skin = (t, w) => {
      const n = cloud(w[0] / 7, w[1] / 7, w[2] / 7, 1172);
      t.l = 0.05 + t.l * 0.95 + (n > 0.66 ? 0.08 : n < 0.32 ? -0.1 : 0);
      const c = crack(w, 1174, 20, 1.5, 0.02);
      if (c > 0) return c > 1 ? PITCH : BASALT[1];
      if (c < 0) t.l += 0.1;
      // Regen und Ruß haben Schlieren hinterlassen
      if (cloud(w[0] / 2.4, w[1] / 18, 0, 1176) > 0.76) t.l -= 0.14;
    };
    const m = plate(koenigsmaske(BASALT, S), 46, 54, { s: 0.75, ay: 54 });
    davor(o, m, 9, 5, { dx: 4, dy: 3, k: 0.45 });
  }
  [5, 4, 2, 0].forEach((i, y) => zeile(o, y, BASALT[i]));
  [4, 2, 0].forEach((i, y) => zeile(o, 29 + y, BASALT[i]));
  return o;
}

export const kryptaFein: Fein = {
  [T.KR_FLAME]: kerzennische,
  [T.KR_ATTIC]: () => fries(false),
  [T.KR_ATTIC_LIT]: () => fries(true),
};
