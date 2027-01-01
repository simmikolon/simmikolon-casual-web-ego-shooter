// Station 4: die Zisterne. Aus den Grabwänden sickert es hier zusammen. Sechzehn Säulen stehen im flachen Wasser und spiegeln sich darin; trocken
// sind nur die Dämme; die Platten um den Altar liegen blank auf Höhe des Wassers. Im Osten stürzt das Wasser aus der Wand,
// und links und rechts davon die Glut: Wo sie die Zisterne trifft, ist sie zu schwarzem Glas erstarrt. Im Süden führt ein Damm hinaus.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, type Tex, h2 } from '../../arena';
import { AQUA, CYAN, VIOLET } from '../common';
import { GLUT, KERZE, SUD } from '../level/farben';
import { ALTAR, block, durchgang, mauer, offen, streu } from '../level/stein';
import { type Bau, EAST, NORTH, SOUTH, WEST } from '../level/werk';
import { klettert } from './bewuchs';
import { brennt, kerzen, platten, schiefer } from './gebein';

/**
 *   # Mauer   W Wasserfall   L Glutfall   % Glut   k erstarrte Glut   V Fallgitter von Westen   O Fallgitter   w Wasser (flach)   P Säule   = Damm   t blanke Platten   : Runenring   B Altar   S Totenkiste   N Nachen
 */
const MAP = [
  '##############################',
  '#####wwwwwwwwwwwwwwwwwwww#####',
  '###wwwwwwwwwwwwwwwwwwwwwwww###',
  '##wwwwwwwwwwwwwwwwwwwwwwwwww##',
  '#wwwPwwwwPwwwwwwwwwwPwwwwPwk%L',
  '#wwwwwwwwwwwwwwwwwwwwwwwwwkk%L',
  '#wwwwwwwwwwwttttttwwwwwwwwwk%L',
  '#wwwwwwwwwwttttttttwwwwwwwwkk#',
  '#wwwPwwwwPwt::::::twPwwwwPwww#',
  '#wwwwwwwwwwt:tttt:twwwwwwwwwwW',
  'V===========:tBBt:twwwwwwwwwwW',
  'V===========:tBBt:twwwwwwwwwwW',
  '#wwwwwwwwwwt:tttt:twwwwwwwwwwW',
  '#wwwPwwwwPwt::::::twPwwwwPwww#',
  '#wwwwwwwwwwttttttttwwwwwwwwkk#',
  '#wwwwwwwwwwwttttttwwwwwwwwwk%L',
  '#wwwwwwwwwwwww==wwwwwwNNNwkk%L',
  '#wwwPwwwwPwwww==wwwwPwwwwPwk%L',
  '##wwwwSwwwwwww==wwwwwwwSwwww##',
  '###wwwwwwwwwww==wwwwwwwwwww###',
  '#####wwwwwwwww==wwwwwwwww#####',
  '##############OO##############',
];
const C = 15;
const DECKE = 5,
  WAND = 6,
  FALL = 4;

const wand = (k: number) => (x: number, z: number): number => {
  const r = streu(x, z, k);
  return k === 0 ? (r < 0.4 ? T.OSS_SKULLS : T.OSS_STONE) : k === 1 ? (r < 0.35 ? T.BH_LOCULI2 : T.OSS_STONE) : k === 3 ? T.BH_FRIES : r < 0.14 ? T.BH_BLIND : T.OSS_STONE;
};
const wasser = (x: number, z: number): number => {
  const r = h2(x + 1, z + 7);
  return r < 0.13 ? T.BH_WATER2 : r < 0.24 ? T.BH_WATER3 : T.BH_WATER;
};
const unter = (floorTex: Tex, more: Partial<CellType> = {}): CellType => offen(floorTex, { ceil: DECKE, ceilTex: T.OSS_VAULT, ...more });

const cells: Record<string, CellType> = {
  '#': mauer(WAND, wand),
  W: mauer(WAND, (k) => (k < FALL ? T.WATERFALL : k === FALL ? T.BH_FRIES : T.OSS_STONE), { footTex: T.WATERFALL }),
  L: mauer(WAND, (k) => (k < FALL ? T.LAVAFALL : k === FALL ? T.FALLMOUTH : T.OSS_STONE), { footTex: T.LAVAFALL }),
  V: durchgang(WAND, T.OSS_STONE, platten, true, true),
  O: durchgang(WAND, T.OSS_STONE, platten, true),
  P: mauer(WAND, (k) => (k === 0 ? T.BH_PIER0 : k < 4 ? T.BH_PIER0 + 1 : T.BH_PIER0 + 2)),
  S: block(0.5, T.OSS_BOX, T.OSS_BOXTOP, { roofTex: T.OSS_VAULT }),
  N: block(0.5, T.BH_BOAT, T.BH_BOATTOP, { roofTex: T.OSS_VAULT }),
  B: { ...ALTAR, roofTex: T.OSS_VAULT },
  w: unter(wasser),
  '%': unter(T.LAVA, { lava: true }),
  k: unter((x, z) => (streu(x, z, 5) < 0.45 ? T.KR_OBS2 : T.KR_OBS)),
  '=': unter(T.BH_CAP, { riserTex: T.BH_RETAIN }),
  t: unter(schiefer),
  ':': unter(T.BH_RUNE),
};
/** Der Wasserfall im Osten: Mitte seines Fußes */
export const ZISTERNE_FAELLE: [number, number][] = [[28.9, 11]];
export const zisterneNass = (x: number, z: number): boolean => MAP[Math.floor(z)]?.[Math.floor(x)] === 'w';

const TIEF: RGB = [0.1, 0.6, 0.72];

export const ZISTERNE: Bau = {
  map: MAP,
  hoehe: (c) => ('=VO'.includes(c) ? 1 : 0),
  cells,
  richte: (w) => {
    const fern = { far: true };
    w.lampe('crystal', C, 11, 0.72, 0.78, 9, VIOLET);

    // ---- die Fälle: in der Mitte kaltes Licht über dem Wasser, zu beiden Seiten Glut, und wo sie sich treffen, dampft es
    w.schein(27.4, 11, 1.6, 9, AQUA, 1.7, fern);
    for (const d of [-0.6, 0.6]) w.dunst('mist', 28.5, 11 + d);
    for (const z of [5.5, 16.5]) {
      w.schein(27.2, z, 1.7, 9.5, GLUT, 1.5, fern);
      w.dunst('fume', 28.3, z);
      w.dunst('mist', 26.8, z < 11 ? 7.2 : 14.8);
    }
    for (const z of [8.5, 13.5]) {
      w.wand('hgerippe', 28.95, 1, z, 28, WEST);
      w.fackel(29, z, -1, 0, 'c', 1.3);
    }
    w.wand('hschaedel', 28.93, 4.1, 11, 74, WEST, { ...fern, glow: 0.1 });

    // ---- treibende Lichter, und was sonst noch treibt
    for (const [x, z] of [[6.4, 3], [12.6, 4.4], [18, 2.6], [23, 3.6], [7.2, 7.4], [22.6, 7.8], [25.4, 10.4], [3.4, 13.6], [7.6, 15.4], [11, 18.4], [18.6, 18.6], [25.8, 14.6], [3.6, 6.6], [21.4, 13]])
      w.put('bh_treiblicht', x, z, 20, brennt(x * 2.3), -0.04);
    for (const [x, z] of [[7, 4.6], [22.8, 4.6], [5.4, 15], [23, 14.4]]) w.schein(x, z, 0.7, 6.5, z > 9 ? SUD : TIEF, 1);
    w.put('bh_bug', 21.9, 16.5, 48, brennt(0), -0.4);
    w.schein(21.6, 16.2, 1.6, 6, SUD, 1);
    w.put('hleiche0', 8.4, 5.6, 42, {}, -0.1);
    w.put('hleiche2', 22.6, 9.8, 44, {}, -0.1);
    w.put('hleiche0', 7.4, 17.4, 42, {}, -0.1);
    w.put('hhand0', 16.6, 4, 17, {}, -0.08);
    w.put('hhand1', 24.2, 6.6, 17, {}, -0.08);
    w.put('hhand0', 3.6, 8.4, 17, {}, -0.08);
    w.put('hhand1', 18.4, 17, 17, {}, -0.08);
    w.put('bh_grab1', 6.5, 18.5, 34);
    w.put('bh_grab2', 23.5, 18.5, 34);

    // ---- Insel und Dämme
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      kerzen(w, s < 0 ? 'b' : 'c', m(12.3), 7.3, 0.95);
      kerzen(w, s < 0 ? 'c' : 'a', m(12.3), 14.5, 0.9);
      for (const z of [4.5, 17.5]) w.hoch('hkaefig', m(7), DECKE, z, 24, { hang: true, ...fern });
      w.fackel(m(10), 4.5, s < 0 ? -1 : 1, 0, 'c', 1.4);
      w.fackel(m(10), 17.5, s < 0 ? -1 : 1, 0, 'c', 1.4);
      for (const x of [7.2, 12]) w.wand('bh_girlande4', m(x), 3, 1.05, 128, SOUTH, { ...fern, hang: true });
    }
    w.fackel(12.6, 21, 0, -1, 'g', 1.15);
    w.fackel(17.4, 21, 0, -1, 'g', 1.15);
    w.wand('hgerippe', 9.4, 0.9, 20.95, 28, NORTH);
    w.wand('hgerippe', 20.6, 0.9, 20.95, 28, NORTH);
    w.wand('bh_girlande4', 1.05, 3.4, 11, 128, EAST, { ...fern, hang: true });
    w.put('hleiche1', 18.5, 7.4, 34);
    w.put('hrest1', 14.6, 17.4, 40);
    for (const [x, z, r] of [[6.6, 10.4, 0.8], [13, 3.4, 0.6], [19.6, 15, 0.9], [24.6, 8.4, 0.7], [11.4, 16.6, 0.5]]) w.dunst('drip', x, z, { rate: r, phase: x }, DECKE);

    // ---- hier wächst am meisten: neben den Fällen ist die Wand grün, an den Säulen steigt es aus dem Wasser
    klettert(w, 'moos2', 29, 8.38, WEST);
    klettert(w, 'moos2', 29, 13.62, WEST);
    klettert(w, 'moos0', 1, 6.2, EAST);
    klettert(w, 'ranke1', 1, 14.6, EAST, 1.1);
    klettert(w, 'moos1', 9.8, 1, SOUTH);
    klettert(w, 'moos0', 20.6, 1, SOUTH);
    klettert(w, 'moos2', 11.4, 21, NORTH);
    for (const [x, z, face] of [[9.5, 9, SOUTH], [21, 8.5, EAST], [20, 13.5, WEST], [9.5, 17, NORTH]] as const) klettert(w, 'moos2', x, z, face, 0.74);

    // ---- festes Licht: von den Fällen her durch den Säulenwald, in der Mitte kalt, außen glühend; das Wasser wirft es an die Decke
    w.strahl(28, 2.4, 11, 17, CYAN, 1.9, [-1, -0.1, 0], 0.5);
    for (const z of [5.5, 16.5]) w.strahl(28, 2.2, z, 15, GLUT, 1.5, [-1, -0.1, (11 - z) * 0.03], 0.55);
    for (const s of [-1, 1]) w.strahl(C + s * 8, 0.4, 11, 12, TIEF, 1.1, [0, 1, 0], 1.2);
    w.strahl(C, 4.6, 11, 8, KERZE, 0.8, [0, -1, 0], 0.9);
    // (und am Eingang kommt es durch das Gitter mit herein)
    w.strahl(1.4, 2.6, 11, 13, SUD, 1.3, [1, -0.15, 0], 0.7);
    for (const s of [-1, 1]) w.strahl(5, 0.4, 11 + s * 5, 9, TIEF, 1.2, [0.2, 1, s * 0.3], 1.1);
  },
};
