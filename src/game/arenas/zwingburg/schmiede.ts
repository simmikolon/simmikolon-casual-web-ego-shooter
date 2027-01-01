// Station 5: die Seelenschmiede. Der Bruder des Kolosses speit Glut statt Wasser; was er verschlingt, wird auf den Ambossen zu Waffen.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, type Tex } from '../../arena';
import { feuerschale } from '../../formen';
import { AMBER, CYAN, VIOLET } from '../common';
import { FEUER, GLUT, SEELE } from '../level/farben';
import { ALTAR, durchgang, mauer, offen, reihen, streu, wahl } from '../level/stein';
import { type Bau, EAST, WEST } from '../level/werk';

/**
 *   S Wand   G Gesicht   O sein Maul (Fallgitter)   L Glutfall   Q Pfeiler   Y Kohlenschale   . Eisenboden   , Rost   % Glut   : Runenring   B Altar
 */
const MAP = [
  'SSSSSSSSSSSSVVSSSSSSSSSSSS',
  'SSS....................SSS',
  'SS......................SS',
  'SS...Q..............Q...SS',
  'SS......................SS',
  'SS.Y..................Y.SS',
  'SS........::::::........SS',
  'SS........:....:........SS',
  'SS........:.BB.:........SS',
  'SS........:.BB.:........SS',
  'SS........:....:........SS',
  'SS........::::::........SS',
  'SS.Y..................Y.SS',
  'SS...Q.....,,,,.....Q...SS',
  'SS%%%......,,,,......%%%SS',
  'SS%%%%%....,,,,....%%%%%SS',
  'SS%%%%%%...,,,,...%%%%%%SS',
  'SS%%%%%%%..,,,,..%%%%%%%SS',
  'SSLLLLLSSSSGOOGSSSSLLLLLSS',
];
const C = 13;
const DECKE = 6,
  WAND = 7;
const SUEDWAND = 18;

const gesicht = (k: number) => (x: number, z: number, dx: number, dz: number): number =>
  dx === 0 && dz === 1 && k >= 1 && k <= 5 && z === SUEDWAND ? T.KL_GLUTFACE + (5 - k) * 4 + (x - 11) : k & 1 ? T.KL_GLUTROCK : T.KL_GLUTROCK2;
const wand = (k: number) => (x: number, z: number, _dx: number, dz: number): number => {
  const r = streu(x, z, k);
  // rings um das Gesicht steht noch der Fels, in den man es schlug
  if (z === SUEDWAND && dz === 1 && Math.abs(x + 0.5 - C) < 5) return r < 0.16 ? T.KL_GLUTROCK_VEIN : r < 0.6 ? T.KL_GLUTROCK : T.KL_GLUTROCK2;
  if (k === 0) return r < 0.2 ? T.HELL_FORGE : T.SM_WAND;
  return k === 2 || k === 5 || r < 0.1 ? T.SM_ROHR : T.SM_WAND;
};
const unter = (floorTex: Tex, more: Partial<CellType> = {}): CellType => offen(floorTex, { ceil: DECKE, ceilTex: T.SM_DECKE, ...more });

const cells: Record<string, CellType> = {
  S: mauer(WAND, wand),
  G: mauer(WAND, gesicht),
  O: { ...durchgang(WAND, T.KL_GLUTROCK, T.SM_BODEN, true), lintel: reihen(WAND, gesicht, 2) },
  V: durchgang(WAND, T.SM_WAND, T.SM_BODEN, true),
  L: mauer(WAND, (k) => (k < 3 ? T.LAVAFALL : k === 3 ? T.FALLMOUTH : k === 5 ? T.SM_ROHR : T.SM_WAND), { footTex: T.LAVAFALL }),
  Q: mauer(WAND, (k) => (k < DECKE - 1 ? T.SM_PFEILER : k === DECKE - 1 ? T.SM_PFEILER_TOP : T.SM_WAND)),
  Y: { solid: true, height: 1, ceil: 0, form: feuerschale(T.HELL_SPIRE, T.HELL_EISEN, T.HELL_KOHLE) },
  B: { ...ALTAR, roofTex: T.SM_DECKE },
  '.': unter(wahl(5, [T.SM_BODEN, 0.9], [T.GRATE, 1])),
  ',': unter(T.GRATE),
  ':': unter(T.HELL_RUNE),
  '%': unter(T.LAVA, { lava: true }),
};

export const SCHMIEDE: Bau = {
  map: MAP,
  cells,
  richte: (w) => {
    const fern = { far: true };
    const kalt: RGB = [0.62, 0.64, 0.72];
    w.lampe('crystal', C, 9, 0.72, 0.78, 9, VIOLET);

    // ---- das Gesicht
    w.schein(C, 16.8, 1.6, 9, FEUER, 1.4);
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      const innen = s < 0 ? EAST : WEST;
      w.schein(m(4.6), 16.4, 1.4, 10, FEUER, 1.5);
      w.dunst('fume', m(4.4), 16.6);
      w.dunst('fume', m(7.4), 17.2);
      for (const z of [5.5, 12.5]) w.lampe('hfire', m(3.5), z, 0.98, 0.67, 7.5, FEUER, 1.2);
      w.fackel(m(10), 1, 0, 1, 'o', 1.1);
      // die Seelen, die noch warten: kaltes Licht in Käfigen
      for (const [x, z] of [[8.5, 4.2], [8.5, 13.8]]) w.lampe('hseele', m(x), z, 2.3, 0.1, 6.5, SEELE, 1);
      w.hoch('hkette', m(8.5), DECKE, 4.2, 8, { hang: true, tint: kalt });
      w.hoch('hkette', m(8.5), DECKE, 13.8, 8, { hang: true, tint: kalt });
      w.fackel(m(2), 9, -s, 0, 'c', 1.15);
      w.hoch('hhalb', m(6.8), DECKE, 8.2, 30, { hang: true, frames: 3, rate: 5, phase: s, tint: kalt });
      w.hoch('hkaefig', m(10.2), DECKE, 11.6, 24, { hang: true, tint: kalt });
      w.hoch('hkaefig', m(4), DECKE, 2.8, 24, { hang: true, tint: kalt });
      w.wand('hrechen', m(2.04), 1.1, 6.6, 54, innen);
      w.wand('hrechen', m(2.04), 1.1, 11.4, 54, innen);
      w.put('hbalg', m(4), 13.6, 56);
      w.put('hamboss', m(7.2), 11.2, 38, { tint: [0.8, 0.8, 0.86] });
      w.put('hpfahl' + (s < 0 ? 0 : 1), m(10.3), 17.5, 17);
      w.put('hwaffen' + (s < 0 ? 0 : 1), m(7.4), 2.2, 38);
    }
    w.put('hform', 4.2, 7.6, 54);
    w.put('hform', 21.6, 9.8, 54);
    w.put('hbottich', 21.8, 7.2, 36);
    w.put('hbottich', 4.4, 10.8, 36);
    w.put('hamboss', 17.4, 3.4, 38, { tint: [0.8, 0.8, 0.86] });
    w.put('hleiche0', 8.4, 6.6, 42);
    w.put('hleiche2', 18, 12.6, 44);
    w.put('hrest0', 9.4, 3.6, 40);
    w.put('hrest1', 16.8, 14.6, 40);
    w.put('hgeruest1', 20.4, 1.8, 54, fern);
    w.put('hgeruest0', 5.6, 1.8, 62, fern);
    w.put('hhand1', 7.5, 15.4, 17);
    w.put('hhand0', 19.6, 15, 17);

    // ---- festes Licht: das Feuer holt das Gesicht von unten heraus
    w.strahl(C, 0.8, 14.4, 14, [1, 0.56, 0.2], 3, [0, 0.9, 1], 0.62);
    for (const s of [-1, 1]) {
      w.strahl(C + s * 8.5, 0.6, 16, 11, GLUT, 1.5, [s * 0.3, 0.8, 0.6], 1.1);
      w.strahl(C + s * 9, 3.4, 4, 9, AMBER, 0.5, [0, -1, 0], 0.9);
      w.strahl(C + s * 10, 2.5, 9, 9, CYAN, 0.5, [-s, -0.3, 0], 1);
    }
  },
};
