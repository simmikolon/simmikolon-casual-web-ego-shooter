// Feine Kacheln des Klosterhofs: die Schädelnische im Bruchstein und die Liegefigur auf der Grabplatte.
import { Pix, emi, hex, ramp, type Col } from '../../../gfx/pix';
import { Gebein } from '../../deko/gebein';
import { gown } from '../../deko/kloster';
import { flamme, kerze, type Docht } from '../../deko/licht';
import { Bildwerk, cloud, folds, rot, stone, zig, type Skin, type V3 } from '../../deko/werkzeug';
import { DARK, MOSS, STONE, inArch } from '../common';
import { T } from '../ids';
import { bruchgrund } from './kloster-mauern';
import { FEIN, bogen, davor, ohneSchlund, ort, schein, tafelbild, vorn, type Fein } from './werk';

const VOID: Col = hex('#0a0810');
const DUNKEL: Col[] = [VOID, VOID];
const black: Skin = () => VOID;
const pair = [1, -1] as const;
/** Knochen unter Kerzenlicht: die Farben der alten Nische */
const BEIN = ramp('#1a1512', '#3b3528', '#746a52', '#948a6c', '#b0a482', '#e2d9ba');
const FLAMME = ['#c9601a', '#ff9a34', '#ffc860', '#fff0b8'].map((c) => emi(c));

/** Nische im Bruchstein: ein Totenschädel, davor zwei brennende Kerzen */
function nische(): Pix {
  const o = bruchgrund(8505);
  bogen(o, 32, 18, 28, 52, [STONE[5], STONE[4], STONE[2], STONE[0]], (x, y) => {
    // roh behauene Rückwand, unten steht der Schein der Kerzen darin
    const n = cloud(x / 4, y / 3, 0, 961) + (y - 24) / 60;
    return n > 0.9 ? DARK[2] : n > 0.66 ? DARK[1] : DARK[0];
  });
  // Sims: oben hell, die Kante gebrochen, darunter sein Schatten
  for (let x = 12; x < 52; x++) {
    const chip = cloud(x / 3, 0, 0, 77) > 0.7 ? 1 : 0;
    [5, 5 - chip, 3, 3 - chip, 1, 0].forEach((i, k) => o.set(x, 52 + k, STONE[i]));
  }
  const at = ort(FEIN);
  const p = new Bildwerk();
  const G = new Gebein(p, BEIN, 1, 963, { dirt: 0.6, much: 1 });
  // der Schädel lehnt ein wenig zur Seite
  G.schaedel(rot(10, 3, -5), at(32, 53.4, 0), 1.72, { gaps: [2, 6], hole: [2.2, 9.4, 2.4, 0.9] });
  const skull = ohneSchlund(vorn(p, FEIN, FEIN), 49);
  const q = new Bildwerk();
  const dochte: Docht[] = [
    kerze(q, at(20.6, 51.8, 6), 7.4, 1.6, 3, { run: 1.6, flame: 6 }),
    kerze(q, at(43.6, 51.8, 6), 11.6, 1.7, 5, { run: 3, flame: 7 }),
  ];
  const drin = (x: number, y: number): boolean => y < 52 && inArch(x, y, 32, 18, 28);
  schein(o, 21, 41, 13, [1.7, 1.42, 1.08], drin);
  schein(o, 43, 36, 16, [1.7, 1.42, 1.08], drin);
  davor(o, skull, 0, 0, { dx: 2, dy: 1, k: 0.6 });
  davor(o, vorn(q, FEIN, FEIN), 0, 0, { dx: 1, dy: 1, k: 0.6 });
  for (const d of dochte) flamme(o, Math.round(d.at[0]), Math.round(FEIN - d.at[1]), d.h, d.ph, FLAMME);
  return o;
}

/**
 * Die Liegefigur auf der Grabplatte, von oben gesehen, eine Kachel breit und zwei lang: das Haupt auf dem Kissen, die Hände zum Gebet
 * gefaltet, das Gewand fällt bis zu den Füßen. Regen hat ihr das Gesicht halb genommen.
 */
function liegefigur(): Pix {
  const W = FEIN,
    H = FEIN * 2;
  const o = new Pix(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const e = Math.min(x, W - 1 - x, y, H - 1 - y);
    const lit = e === x || e === y;
    const n = cloud(x / 6, y / 6, 0, 1063);
    // Rand mit Kehle, die Platte darin mit Flecken und Rissen
    let i = e < 2 ? 5 : e < 3 ? 4 : e < 4 ? 3 : e < 6 ? (lit ? 0 : 1) : n > 0.66 ? 3 : n < 0.3 ? 1 : 2;
    if (e < 3 && cloud(x / 3, y / 3, 0, 9) > 0.76) i--;
    o.set(x, y, STONE[i]);
  }
  const at = ort(H);
  const p = new Bildwerk();
  const S = stone(1063, { cracks: 1.2, moss: MOSS, high: 26 });
  // ---- Kissen mit Quasten an den Ecken
  p.slab(at(32, 19, -5), [16, 9.6, 4], STONE, (t, w, up) => {
    const d = Math.max(Math.abs(t.x) / 16, Math.abs(t.y) / 9.6);
    t.l = 0.62 - d * 0.18 + (d > 0.86 ? 0.2 : 0) + 0.08 * Math.sin(t.x * 0.7) * Math.sin(t.y * 0.8);
    return S(t, w, up);
  }, { group: 1 });
  for (const s of pair) for (const y of [10.4, 27.4]) p.orb(at(32 + s * 16.4, y, -3), [1.9, 1.9, 1.8], STONE, S, { group: 2 });
  // ---- Kopf: Haube, darin ein eingefallenes Gesicht mit geschlossenen Augen
  p.orb(at(32, 18, -1), [9.6, 11.4, 6], STONE, S, { group: 3 });
  p.path(Array.from({ length: 13 }, (_, i): V3 => {
    const a = (i / 12) * Math.PI * 1.5 - Math.PI * 0.25;
    return at(32 + Math.cos(a) * 7.8, 19 - Math.sin(a) * 9.4, 3.6);
  }), [1.7, 1.7], STONE, (t, w, up) => ((t.l += 0.08), S(t, w, up)), { group: 4, step: 2 });
  p.orb(at(32, 20, 2), [6.4, 8.6, 5.6], STONE, S, { group: 5 });
  for (const s of pair) {
    p.orb(at(32 + s * 2.7, 18.4, 6.6), [2, 1.5, 1.5], DUNKEL, black, { group: 6 });
    p.path([at(32 + s * 1.2, 19.2, 7.6), at(32 + s * 2.8, 19.6, 7.4), at(32 + s * 4.4, 18.8, 6.2)], [0.7, 0.6], STONE, S, { group: 7, step: 3 });
    p.path([at(32 + s * 0.9, 16.4, 7.6), at(32 + s * 3, 15.8, 7.2), at(32 + s * 5, 16.8, 5)], [1, 0.8], STONE, (t) => void (t.l += 0.12), { group: 5, step: 3 });
    p.orb(at(32 + s * 3.7, 23, 4.8), [1.5, 2.6, 1.4], STONE, (t, w, up) => ((t.l -= 0.24), S(t, w, up)), { group: 5 });
  }
  p.path([at(32, 16.6, 7.6), at(32, 19.6, 9.2), at(31.8, 21.6, 9)], [0.8, 1.3], STONE, (t) => void (t.l += 0.12), { group: 8, step: 3 });
  p.path([at(29.8, 24.6, 6.8), at(32, 24.2, 7.6), at(34.2, 24.6, 6.8)], [0.6, 0.6], DUNKEL, black, { group: 9, step: 3 });
  // ---- Schultern, Kragen, Leib und Gewand
  const cloth = folds(4, 3, 0.13, S);
  p.path([at(20.6, 40, -1), at(24, 33.6, 1), at(32, 31.4, 2.4), at(40, 33.6, 1), at(43.4, 40, -1)], [5, 5], STONE, S, { group: 20, step: 4 });
  p.orb(at(32, 48, -1), [12.4, 19, 6.4], STONE, cloth, { group: 21 });
  const G = new Bildwerk();
  gown(G, 64, 13, [11.4, 5.4], [13.4, 6], 9, cloth, 3, STONE);
  p.carry(G, rot(0, 0, 0), [0, 0, 0], [32, 0, 0]);
  p.path([at(20, 65, 3), at(32, 66.6, 6), at(44, 65, 3)], [1.5, 1.5], STONE, (t, w, up) => ((t.l += zig(w[0] * 0.8) * 0.12 + 0.06), S(t, w, up)), { group: 150, step: 4 });
  p.path([at(33, 67, 7), at(35, 80, 7.4), at(34.4, 92, 7)], [1.3, 1], STONE, (t, w, up) => ((t.l += zig(w[1] * 0.7) * 0.14 + 0.06), S(t, w, up)), { group: 151, step: 4 });
  // ---- Arme in weiten Ärmeln, die Hände gefaltet
  for (const s of pair) {
    p.path([at(32 + s * 11.6, 39, 3), at(32 + s * 13.4, 52, 5), at(32 + s * 5, 56, 9)], [4.4, 3.8], STONE, cloth, { group: 160 + s, step: 5 });
    p.path([at(32 + s * 6, 58, 9), at(32 + s * 10, 62.6, 8)], [3.4, 2], STONE, cloth, { group: 162 + s, step: 3 });
    for (let i = 0; i < 4; i++) p.path([at(32 + s * 3, 55.4 - i * 0.6, 10 + i * 0.4), at(32 + s * 1.7, 49 - i * 0.4, 12 - i * 0.2), at(32 + s * 0.7, 42.6 + i * 1.4, 12.4 - i)], [1.35, 0.8], STONE, (t) => void (t.l += 0.14), { group: 170 + i + s * 5, step: 3 });
  }
  // ---- die Schuhe schauen unter dem Saum hervor
  for (const s of pair) p.path([at(32 + s * 4, 113, 2), at(32 + s * 5.4, 117, 5), at(32 + s * 6.4, 119.6, 6)], [3.2, 1.7], STONE, S, { group: 180 + s, step: 3 });
  const rahmen = o.d.slice();
  davor(o, vorn(p, W, H), 0, 0, { dx: 3, dy: 4, k: 0.5 });
  // auf den Rand der Platte fällt kein Schatten mehr
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.min(x, W - 1 - x, y, H - 1 - y) < 4) o.d.set(rahmen.subarray((y * W + x) * 4, (y * W + x) * 4 + 4), (y * W + x) * 4);
  return o;
}

export const klosterFein: Fein = {
  [T.KH_NICHE]: nische,
  ...tafelbild(T.KH_EFFIGY, 1, 2, liegefigur),
};
