// Station 1: der Totenacker. Vor der geschändeten Klosterkirche liegt der Friedhof, auf dem seit langem niemand mehr begräbt, sondern
// richtet: Galgen, Räder, offene Gräber. Der Nordturm steht noch, der Südturm ist eingestürzt. Hinter dem Portal ist das erste Gitter.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, type Seg, type Tex, h2 } from '../../arena';
import { AMBER, CYAN, GHOST, VIOLET } from '../common';
import { ALTAR, block, durchgang, pfuetzen, seiten, treppe } from '../level/stein';
import { type Bau, EAST, SOUTH, WEST } from '../level/werk';

/**
 *   # Friedhofsmauer   T Turm   U V Stumpf des eingestürzten   F G J Schauseite   K Rückwand des Portals   Q Fallgitter   d Portal
 *   t Terrasse   b Brüstung   S Sockel   ^ Freitreppe   . Weg   l Erde   o offenes Grab   q Tumba   n Wurzelstock   W Mäuerchen
 *   : Runenring   B Altar   a verschlossene Torhalle
 */
const MAP = [
  '####TTTTFFFGGJJKQQKJJGGFFFVUVV####',
  '####TTTTFFFGGJJddddJJGGFFFVUUV####',
  '#tttttttttttttttttttttttttttttttt#',
  '#tttttttttttttttttttttttttttttttt#',
  '#tttttttttttttttttttttttttttttttt#',
  '#bbbbbbbbbSttttttttttttSbbbbbbbbb#',
  '#llllllll..^^^^^^^^^^^^..llllllll#',
  '#llllllll..^^^^^^^^^^^^..llllllll#',
  '#llllllll................llllllll#',
  '#lqlllnll................llllllql#',
  '#lqllllll................llllllql#',
  '#llllllll................llllllll#',
  '#ll............................ll#',
  '#ll............................ll#',
  '#llllll....................llllll#',
  '#lloolll......::::::......lloolll#',
  '#lloolll......:....:......lloolll#',
  '#lloolll......:.BB.:......lloolll#',
  '#lloolll......:.BB.:......lloolll#',
  '#llllll.......:....:.......llllll#',
  '#llllll.......::::::.......llllll#',
  '#ll............................ll#',
  '#ll....WW................WW....ll#',
  '#llllnll..................lllllll#',
  '#lqlllll.....S......S.....lllqlll#',
  '#lqlllll..................lllqlll#',
  '#lllllll..................lllllll#',
  '#lllllll..................lnlllll#',
  '#llllll....................llllll#',
  '#llllll....................llllll#',
  '##############aaaaaa##############',
  '##################################',
];
/** Mittelachse */
const C = 17;
/** Terrasse und Kirchenboden */
const UP = 1;

/** Wo das Wasser steht: am Fuß der Treppe und vor dem, der ankommt – dort steht die Kirche kopf */
const { nass, bits } = pfuetzen([
  [16.6, 9.4, 4.4, 1.5],
  [17.4, 23.2, 3.4, 1.7],
  [11.4, 17, 1.6, 2],
  [23.4, 13, 2.2, 1.3],
  [24, 21.6, 1.5, 1.2],
  [9.6, 26.8, 1.4, 1.2],
]);
export const friedhofNass = (x: number, z: number): boolean => MAP[Math.floor(z)]?.[Math.floor(x)] === '.' && nass(x, z);

const weg = (x: number, z: number): number => {
  const b = bits(x, z);
  return b ? T.KH_WET0 + b : T.KH_PAVE0 + Math.floor(h2(x + 5, z + 11) * 5);
};
const erde = (x: number, z: number): number => {
  const s = seiten(MAP, x, z, 'loqnS#b^');
  if (s) return T.KH_BED0 + s;
  const r = h2(x + 2, z + 31);
  return r < 0.3 ? T.KH_TURF : r < 0.7 ? T.KH_TURF2 : T.KH_TURF3;
};

const MAUER = 3.5;
const mauerfuss = (x: number, z: number): number => {
  const r = h2(x * 3 + 1, z * 5 + 2);
  return r < 0.08 ? T.RUNE_C : r < 0.3 ? T.KH_NICHE : r < 0.55 ? T.KH_IVY : T.BRICK;
};
const mauermitte = (x: number, z: number): number => (h2(x * 7 + 3, z * 3 + 5) < 0.45 ? T.KH_BLIND : T.BRICK2);
/** Schauseite der Kirche: Quader, Lisenen an den Kanten, oben der Bogenfries – der abgebrochene Turm hat keinen mehr */
const schau = (h: number, kanten: number[] = [], bruch = false): Seg[] =>
  Array.from({ length: Math.ceil(h) }, (_, y) => ({
    y0: y,
    y1: Math.min(h, y + 1),
    tex: (x: number): number => (!bruch && y >= h - 1 ? T.KH_FRIES : kanten.includes(x) ? T.KH_LISENE : y & 1 ? T.KH_FACE2 : T.KH_FACE),
  }));
const front = (h: number, kanten?: number[], bruch?: boolean): CellType => ({ solid: true, height: h, ceil: 0, segs: schau(h, kanten, bruch) });
const PORTAL = 3;
const GIEBEL = 9;
const terrasse: Tex = (x, z) => (h2(x + 1, z + 7) < 0.6 ? T.KH_TERR : T.KH_TERR2);

const cells: Record<string, CellType> = {
  '#': {
    solid: true,
    height: MAUER,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: mauerfuss },
      { y0: 1, y1: 2, tex: mauermitte },
      { y0: 2, y1: 3, tex: T.BRICK2 },
      { y0: 3, y1: MAUER, tex: T.KH_EAVE },
    ],
  },
  T: front(10, [4, 7]),
  U: front(6, [], true),
  V: front(4, [], true),
  F: front(6, [8, 25]),
  G: front(7.5, [11, 22]),
  J: front(GIEBEL, [13, 20]),
  K: front(GIEBEL),
  Q: durchgang(GIEBEL, T.KH_FACE, T.KH_DAIS, true),
  d: { solid: false, height: 0, ceil: PORTAL, floorTex: T.KH_DAIS, ceilTex: T.KH_VAULT, over: GIEBEL, lintel: schau(GIEBEL).slice(PORTAL) },
  b: block(0.5, T.KH_BALU, T.KH_CAP),
  S: block(0.5, T.KH_SOCKEL, T.KH_CAP),
  q: block(0.5, T.KH_GRAVE, (x, z) => (MAP[z - 1][x] === 'q' ? T.KH_EFFIGY2 : T.KH_EFFIGY)),
  n: block(0.25, T.KH_TURF3, T.KH_TURF3),
  W: block(1, T.LOWWALL, T.KH_CAP),
  B: ALTAR,
  '.': { solid: false, height: 0, ceil: 0, floorTex: weg },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.RUNEFLOOR },
  l: { solid: false, height: 0, ceil: 0, floorTex: erde, riserTex: T.BH_EARTH0 },
  o: { solid: false, height: 0, ceil: 0, floorTex: T.BH_EARTH0 },
  t: { solid: false, height: 0, ceil: 0, floorTex: terrasse },
  '^': treppe(0, -1, T.KH_STEP, T.KH_RISER),
  a: { solid: false, height: 0, ceil: 2.5, floorTex: T.KH_WALK2, over: MAUER, lintel: [{ y0: 2.5, y1: 3, tex: T.TRIM }, { y0: 3, y1: MAUER, tex: T.KH_EAVE }] },
};

const STAHL: RGB = [0.42, 0.56, 1];
const FIRST = 2.03;

export const FRIEDHOF: Bau = {
  map: MAP,
  hoehe: (c, _x, z) => (z <= 5 ? UP * 4 : c === '^' && z === 6 ? 2 : c === 'o' ? -1 : 0),
  cells,
  richte: (w) => {
    const fern = { far: true };
    const kerzen = (phase: number) => ({ frames: 3, rate: 8, phase });

    // ---- Licht: kalte Totenlichter an der Mauer, Pech am Portal, violett der Kristall
    w.lampe('crystal', C, 18, 0.72, 0.78, 9, VIOLET);
    for (const [x, dx] of [[14, 1], [20, -1]] as const) w.fackel(x, 1.5, dx, 0, 'o', 1.05);
    w.fackel(9.5, 2, 0, 1, 'c', 1);
    w.fackel(24.5, 2, 0, 1, 'c', 1);
    w.fackel(1, 8, 1, 0, 'g');
    w.fackel(33, 8, -1, 0, 'g');
    w.fackel(1, 13, 1, 0, 'o');
    w.fackel(33, 13, -1, 0, 'o');
    w.fackel(1, 21.5, 1, 0, 'g');
    w.fackel(33, 21.5, -1, 0, 'g');
    w.fackel(1, 28.5, 1, 0, 'c');
    w.fackel(33, 28.5, -1, 0, 'c');
    w.fackel(9.5, 30, 0, -1, 'o');
    w.fackel(24.5, 30, 0, -1, 'o');
    w.schein(C, 30.5, 1.3, 5.5, VIOLET, 0.5);

    // ---- die Kirche: Rosette, Wimperg, Lanzettfenster; auf dem Stumpf des Turms wird gehängt
    w.wand('kh_rosette', C, UP + 4.9, FIRST, 92, SOUTH, { ...fern, glow: 0.35 });
    w.wand('kh_wimperg', C, UP + PORTAL - 0.1, FIRST + 0.05, 150, SOUTH, fern);
    w.hoch('kh_kreuz', C, UP + GIEBEL, 1.5, 36, fern);
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      w.wand('kh_lanz0', m(9.5), UP + 2.4, FIRST, 30, SOUTH, { ...fern, glow: 0.2 });
      w.wand('kh_lanz2', m(12), UP + 3, FIRST, 30, SOUTH, { ...fern, glow: 0.2 });
      w.hoch('kh_fiale', m(8.4), UP + 6, 1.5, 20, fern);
      w.hoch('kh_fiale', m(11.4), UP + 7.5, 1.5, 20, fern);
      w.hoch('kh_fiale', m(13.4), UP + GIEBEL, 1.5, 20, fern);
      w.wand('hgerippe', m(13.9), UP + 0.6, FIRST, 26, SOUTH);
      w.put('kh_moench', m(10.5), 5.5, 34, { frames: 2, rate: 5, phase: s });
      w.schein(m(10.6), 5.9, 0.8, 5, AMBER, 0.9);
      w.wand('kh_efeu1', m(5), UP + 0.52, 6.05, 60, SOUTH, { hang: true });
      w.wand('kh_maul', m(8), 0.4, 6.06, 24, SOUTH);
      w.dunst('drip', m(8), 6.35, { rate: 1.2, phase: s * 0.4 }, 0.5);
      w.put('kh_engel', m(13.5), 24.5, 80);
    }
    w.wand('kh_glocke', 6, UP + 6.2, FIRST, 66, SOUTH, { ...fern, glow: 0.15 });
    w.wand('kh_lanz1', 6, UP + 2.6, FIRST, 30, SOUTH, { ...fern, glow: 0.2 });
    w.hoch('kh_helm', 6, UP + 10, 1, 122, fern);
    w.hoch('hgalgen', 28.2, UP + 6, 1.4, 62, fern);
    w.hoch('hpfahl0', 26.5, UP + 4, 1.6, 17, fern);
    w.wand('hkette', 29.5, UP + 3.6, FIRST, 10, SOUTH, { hang: true });

    // ---- Terrasse: was die Mönche von den Stufen räumten
    w.put('hleiche0', 11.4, 3.2, 42);
    w.put('hrest0', 23.4, 3.4, 40);
    w.put('hrad', 30.4, 3.2, 52, fern);
    w.put('hpfahl0', 3.4, 3.3, 15);
    w.put('hpfahl1', 4.4, 2.9, 15);

    // ---- Westen: Galgen über offenen Gräbern
    w.put('hgalgen', 5.4, 12.6, 84, fern);
    w.put('hgalgen', 3, 20.4, 74, fern);
    w.put('kh_baum0', 6.5, 9.5, 122, {}, 0);
    w.put('kh_baum0', 5.5, 23.5, 118);
    w.put('hleiche1', 3.6, 16.4, 34);
    w.put('hleiche2', 4.4, 18.2, 44);
    w.put('hhand0', 3.4, 17.6, 17);
    // ---- Osten: Rad und Kreuz
    w.put('hrad', 29, 12.8, 60, fern);
    w.put('hkreuz', 31, 20.4, 46);
    w.put('htot0', 28.5, 27.5, 108);
    w.put('hleiche0', 28.4, 15.8, 42);
    w.put('hrest1', 29.2, 18.4, 40);
    w.put('hhand1', 29.4, 17, 17);
    for (const [k, x, z] of [
      [0, 1.8, 7],
      [2, 4.6, 7.2],
      [3, 7.4, 6.8],
      [1, 3.4, 11.2],
      [4, 6.8, 25.4],
      [0, 3.6, 27.3],
      [2, 5.4, 28.6],
      [1, 25.8, 7],
      [3, 28.4, 7.4],
      [0, 31, 7],
      [4, 27.6, 10.6],
      [2, 31.4, 25],
      [1, 28.2, 24.6],
      [3, 30.8, 28.6],
    ]) w.put('kh_grab' + k, x, z, 30);
    for (const [k, x, z] of [[0, 2.4, 14.4], [1, 6.4, 19.6], [0, 1.6, 24.4], [1, 6.2, 27.8], [1, 27.4, 14.4], [0, 31.6, 19.4], [1, 26.6, 23.4], [0, 32, 27.6], [0, 7.4, 11], [1, 25.6, 11]]) w.put('kh_gras' + k, x, z, 24);
    // Opferkerzen auf den Tumben, die Laterne des Totengräbers
    w.put('kh_kerzen', 2.5, 10.5, 38, kerzen(1));
    w.schein(2.9, 10.5, 0.5, 4.4, AMBER, 0.8);
    w.put('kh_kerzen', 29.5, 25.2, 38, kerzen(2));
    w.schein(29.5, 25.6, 0.5, 4.4, AMBER, 0.8);
    w.schein(4, 17, 0.9, 5, GHOST, 0.6);
    w.schein(29, 17, 0.9, 5, GHOST, 0.6);
    for (const [x, z] of [[4, 16.2], [29, 18.2], [12, 26], [22.6, 10.6]]) w.dunst('mist', x, z);
    w.put('hrest0', 12, 13.4, 40);
    w.put('hblock', 22.4, 24.8, 48);
    w.put('hwaffen0', 20.6, 27.2, 30);
    w.put('kh_blaetter', 9.4, 9.6, 48, { flat: true, rot: 1 }, 0.012);
    w.put('kh_blaetter', 9, 22.4, 48, { flat: true, rot: 2.4 }, 0.012);
    w.wand('kh_efeu1', 1.04, 2.9, 17, 60, EAST, { hang: true });
    w.wand('kh_efeu1', 32.96, 2.9, 10.6, 60, WEST, { hang: true });

    // ---- festes Licht: Schein von unten an die Schauseite, die Rosette wirft ihr Bild auf die Treppe
    for (const s of [-1, 1]) {
      w.strahl(C + s * 11, UP + 0.2, 4.6, 12, STAHL, 1.3, [0, 1, -0.7], 1.1);
      w.strahl(C + s * 5.4, UP + 0.2, 4.4, 10, [0.5, 0.3, 1], 0.95, [0, 1, -0.8], 1.1);
      w.strahl(C + s * 8, 6, 28, 16, [0.3, 0.42, 0.75], 0.7, [0, -0.6, -1], 0.9);
    }
    w.strahl(C, UP + 3.2, 4.4, 9, [0.55, 0.36, 1], 1.1, [0, 1, -0.8], 1);
    w.strahl(C, UP + 5, 2.6, 14, [0.95, 0.4, 0.95], 1, [0, -0.8, 1], 0.75);
    w.strahl(C, UP + 2.2, 1.4, 8, AMBER, 1.2, [0, -0.4, 1], 0.8);
    w.strahl(29, 5.4, 8, 11, CYAN, 0.4, [0, -1, 0.4], 0.9);
  },
};
