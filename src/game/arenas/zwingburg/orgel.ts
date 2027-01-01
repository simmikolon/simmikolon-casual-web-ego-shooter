// Station 6: der Orgelsaal. Zehn Kacheln breit steht die Knochenorgel an der Südwand, und das Gitter sitzt dort, wo ihr Spieler saß.
// Zwischen den Pfeilern hängen Leuchter aus Gebein; im Dunkel der Seitenschiffe hören die Mönche zu.
import { ORGEL_W, T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, type Tex, h2 } from '../../arena';
import { GHOST, VIOLET } from '../common';
import { KERZE, KNOCHEN } from '../level/farben';
import { ALTAR, block, durchgang, mauer, offen, reihen, streu } from '../level/stein';
import { type Bau, EAST, NORTH, SOUTH, WEST } from '../level/werk';

/**
 *   H Wand   U Orgel   O Fallgitter in ihrem Fuß   V Fallgitter   P Pfeiler   S Totenkiste   . Chorplatten   r Läufer   s Seitenschiff   : Runenring   B Altar
 */
const MAP = [
  'HHHHHHHHHHHHVVHHHHHHHHHHHH',
  'HHH.........rr.........HHH',
  'HHsss.......rr.......sssHH',
  'HHsssP......rr......PsssHH',
  'HHsss.......rr.......sssHH',
  'HHSSs.......rr.......sSSHH',
  'HHsss.......rr.......sssHH',
  'HHsssP....::::::....PsssHH',
  'HHsss.....:....:.....sssHH',
  'HHsss.....:.BB.:.....sssHH',
  'HHsss.....:.BB.:.....sssHH',
  'HHsss.....:....:.....sssHH',
  'HHsssP....::::::....PsssHH',
  'HHsss.......rr.......sssHH',
  'HHSSs.......rr.......sSSHH',
  'HHsss.......rr.......sssHH',
  'HHsssP......rr......PsssHH',
  'HHsss.......rr.......sssHH',
  'HHH.........rr.........HHH',
  'HHHH........rr........HHHH',
  'HHHHHHHHUUUUOOUUUUHHHHHHHH',
];
const C = 13;
const DECKE = 6.5,
  WAND = 7.5,
  SCHIFF = 3;
const SUEDWAND = 20;

/** Die Orgel steht auf einem Sockel aus Schienbeinen, eine Reihe über dem Boden */
const orgel = (k: number) => (x: number, _z: number, dx: number, dz: number): number =>
  dx !== 0 || dz !== 1 ? T.BH_STONE : k === 0 ? T.BH_SHINS0 + (x & 1) : k <= 5 ? T.BH_ORGEL + (5 - k) * ORGEL_W + (x - 8) : k === 6 ? T.BH_FRIESF : T.BH_STONE;
const wand = (k: number) => (x: number, z: number, _dx: number, dz: number): number => {
  const r = streu(x, z, k);
  if (z === SUEDWAND && dz === 1) return k === 0 ? T.BH_FACE : k === 6 ? T.BH_FRIESF : k === 3 ? T.BH_BLIND : T.BH_STONE;
  if (k === 0) return r < 0.5 ? T.BH_MOENCH0 + (Math.floor(r * 12) % 6) : r < 0.72 ? T.BH_LOCULI : T.BH_LOCULI2;
  if (k === 1) return r < 0.3 ? T.BH_BLIND : r < 0.6 ? T.BH_REGAL0 + (Math.floor(r * 30) % 3) : T.BH_SKULLS0 + (Math.floor(r * 30) % 3);
  return k === 2 ? T.BH_FRIES : T.BH_STONE;
};
const chor = (x: number, z: number): number => (h2(x * 3 + 1, z * 5 + 2) < 0.09 ? T.BH_CHOIR2 : T.BH_CHOIR);
const graeber = (x: number, z: number): number => (h2(x * 3 + 7, z * 5 + 1) < 0.22 ? T.BH_GRAVE0 + Math.floor(h2(x, z + 3) * 3) : T.BH_FLAG0 + Math.floor(h2(x + 5, z + 11) * 4));
const saal = (floorTex: Tex): CellType => offen(floorTex, { ceil: DECKE, ceilTex: T.BH_VAULT });
/** Über den Seitenschiffen: ein Gesims aus Schädeln, darüber die leeren Blenden der Empore */
const empore = reihen(DECKE, (k) => (k === 3 ? T.BH_RETAIN : k === 4 ? T.BH_BLIND : k === 5 ? T.BH_FRIES : T.BH_STONE), SCHIFF);

const cells: Record<string, CellType> = {
  H: mauer(WAND, wand),
  U: mauer(WAND, orgel),
  O: { ...durchgang(WAND, T.BH_STONE, T.BH_CAP, true), lintel: reihen(WAND, orgel, 2) },
  V: durchgang(WAND, T.BH_STONE, T.BH_CAP, true),
  P: mauer(WAND, (k) => (k === 0 ? T.BH_PIER0 : k === 2 ? T.BH_PIER0 + 2 : k < 6 ? T.BH_PIER0 + 1 : T.BH_STONE)),
  S: block(0.5, T.BH_BOX, T.BH_CAP, { roofTex: T.BH_VAULT, roofY: SCHIFF }),
  B: { ...ALTAR, roofTex: T.BH_VAULT, roofY: DECKE },
  '.': saal(chor),
  r: saal((x) => (x & 1 ? T.BH_RUN_R : T.BH_RUN_L)),
  ':': saal(T.BH_RUNE),
  s: offen(graeber, { ceil: SCHIFF, ceilTex: T.BH_VAULT, lintel: empore }),
};

const BLAU: RGB = [0.42, 0.5, 1];

export const ORGELSAAL: Bau = {
  map: MAP,
  cells,
  richte: (w) => {
    const fern = { far: true };
    const brennt = (phase: number) => ({ frames: 3, rate: 7, phase, tint: [0.72, 0.67, 0.6] as RGB });
    w.lampe('crystal', C, 10, 0.72, 0.78, 9, VIOLET);

    // ---- Leuchter aus Gebein über dem Läufer
    for (const z of [4.5, 15.4]) {
      w.hoch('bh_leuchter', C, DECKE, z, 118, { hang: true, ...brennt(z), ...fern });
      w.schein(C, z, 3.2, 12, KERZE, 1.7);
    }
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      const innen = s < 0 ? EAST : WEST;
      // ---- die Orgel: Kerzen an ihrem Fuß, aus den Pfeifen steigt grüner Dunst
      w.put('bh_lichtb', m(10), 19.3, 58, brennt(s));
      w.schein(m(10), 18.9, 0.9, 6.5, KERZE, 1.05);
      w.hoch('bh_lichta', m(8.6), 6, 19.9, 22, { ...brennt(s + 1), ...fern });
      w.schein(m(9.6), 18.8, 3, 6, GHOST, 0.85);
      w.wand('bh_girlande4', m(6.2), 5.9, 19.94, 128, NORTH, { ...fern, hang: true });
      w.put('bh_fiale', m(7.3), 19.3, 36, fern);
      // ---- Seitenschiffe: fahles Blau, am Ende der Kisten brennt eine Kerze
      for (const z of [5, 14]) {
        w.put(z < 9 ? 'bh_lichtc' : 'bh_lichtb', m(2.9), z + 0.4, 50, brennt(z + s));
        w.schein(m(3.2), z + 0.5, 0.8, 5.5, KERZE, 0.95);
      }
      w.lampe('hseele', m(3.5), 9.9, SCHIFF - 18 / 32, 0.1, 6, BLAU, 1.05);
      w.fackel(m(2), 7.5, -s, 0, 'v', 1.05);
      w.fackel(m(2), 12, -s, 0, 'v', 1.05);
      w.fackel(m(2), 17.4, -s, 0, 'g', 1.05);
      w.fackel(m(8), 1, 0, 1, 'v', 1.2);
      for (const z of [5.5, 10, 14.5]) w.wand('bh_girlande3', m(5.02), SCHIFF - 0.02, z, 96, innen, { hang: true });
      w.wand('hgerippe', m(2.04), 0.7, 10, 28, innen);
      w.hoch('hkaefig', m(8.4), DECKE, 7.8, 26, { hang: true, ...fern });
      w.hoch('hhalb', m(7.4), DECKE, 13.6, 30, { hang: true, frames: 3, rate: 5, phase: s, ...fern });
      w.put('bh_pyramide', m(4), 17.6, 58);
      w.wand('hfahne', m(6.4), 5.6, 1.05, 34, SOUTH, { ...fern, hang: true, frames: 3, rate: 2, phase: s });
    }
    w.put('bh_haufen0', 9, 2.2, 50);
    w.put('bh_haufen1', 17.2, 2.4, 50);
    w.put('hleiche0', 8.4, 9.2, 42);
    w.put('hleiche2', 18.2, 11.4, 44);
    w.put('hrest0', 9, 16, 40);
    w.put('hrest1', 17, 5.4, 40);
    w.put('hkreuz', 22.4, 3, 46);
    w.put('hstuhl', 3.6, 3, 34);

    // ---- festes Licht: Kerzen von unten an die Pfeifen, violett durch das Gewölbe
    w.strahl(C, 0.8, 17.4, 12, KNOCHEN, 1.7, [0, 1, 0.9], 1);
    for (const s of [-1, 1]) {
      w.strahl(C + s * 3.4, 0.6, 17.6, 11, KERZE, 1.35, [0, 1, 0.8], 1);
      w.strahl(C + s * 4, 5.6, 10, 10, [0.5, 0.34, 1], 1, [s * 0.5, -1, 0], 0.9);
      w.strahl(C + s * 9.5, 1.2, 10, 8, BLAU, 0.9);
    }
  },
};
