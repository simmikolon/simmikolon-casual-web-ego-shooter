// Station 8: der Abgrund. So tief haben sie gegraben, bis nichts mehr darunter war. Von der untersten Kirche steht noch die Vorhalle; ihr Schiff
// ragt geborsten hinaus ins Leere, und wo der Chor war, hängt das Schwarze Loch. Wer danebentritt, stürzt (mechanics/leere.ts); atmet es ein,
// zieht es alles nach Norden (mechanics/sog.ts) – Schutz geben die Mauerreste und die Vorhalle.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, type Tex, h2 } from '../../arena';
import { AMBER, VIOLET } from '../common';
import { KERZE } from '../level/farben';
import { ALTAR, block, durchgang, mauer, offen, reihen, streu } from '../level/stein';
import { type Bau, NORTH, SOUTH } from '../level/werk';
import { haengt, klettert } from './bewuchs';
import { brennt, kerzen } from './gebein';

/**
 *   _ Leere   F Felswand   I Scholle im Leeren   m Kirchenboden   l r Läufer   : Runenring   B Altar   R Q Mauerreste (hoch, niedrig)   K Bogenpfeiler
 *   H Mauer der Vorhalle   h darin   P ihre Pfeiler   S Totenkiste   V Fallgitter
 */
const MAP = [
  '______________________________',
  '______________________________',
  '______________________________',
  '______________________________',
  '______________________________',
  'F____________________________F',
  'F____________________________F',
  'F____________________________F',
  'F________II__________________F',
  'F________I___________________F',
  'F____________________________F',
  'F____________________________F',
  'F____________________________F',
  'F______________________II____F',
  'FF____________________III___FF',
  'FF_________________________FFF',
  'FFF_________________________FF',
  'FFF__II_____________________FF',
  'FF___II_____________________FF',
  'FF___I_____________________FFF',
  'FF_________________________FFF',
  'FFF_________________________FF',
  'FF__________________________FF',
  'FF__________________________FF',
  'FF___________mmm____________FF',
  'FF___________mmmm___________FF',
  'FF_______mmm_mmmm__mmm_____FFF',
  'FFF____mmmmmmmlrmmmmmmm_____FF',
  'FFF____mmmKmmmlrmmmKmmmm____FF',
  'FF____mmmmmmmmlrmmmmmmmm____FF',
  'FF____mmmmmmmmlrmmmmmmmm____FF',
  'FF____mmRRRQmmlrmmQRRRmm____FF',
  'FF____mmmmmmmmlrmmmmmmmm____FF',
  'FF______mmmmmmlrmmmmmmmm___FFF',
  'FF_______mmmmmlrmmmmmmmm___FFF',
  'FFF_____mmmm::::::mmmmmm____FF',
  'FFF____mmmmm:mmmm:mmmmmm____FF',
  'FF____mmmmmm:mBBm:mQRRmm____FF',
  'FF____mmmmmm:mBBm:mmmmmm____FF',
  'FF____mmmmmm:mmmm:mmmmm_____FF',
  'FF____mmmmmm::::::mmmm_____FFF',
  'FF____mmQRRmmmlrmmmmm______FFF',
  'FF____mmmmmmmmlrmmmmmm______FF',
  'FF____mmmmmmmmlrmmmmmmmm____FF',
  'FFF___mmmmKmmmlrmmmKmmmm____FF',
  'FF____mmmmmmmmlrmmmmmmmm____FF',
  'HHHHHHHHPhhhPhlrhPhhhPHHHHHHHH',
  'HHHHHHHHhhhhhhlrhhhhhhHHHHHHHH',
  'HHHHHHHHhhhhhhlrhhhhhhHHHHHHHH',
  'HHHHHHHHhhhPhhlrhhPhhhHHHHHHHH',
  'HHHHHHHHhhhhhhlrhhhhhhHHHHHHHH',
  'HHHHHHHHShhhhhlrhhhhhSHHHHHHHH',
  'HHHHHHHHHHHHHHVVHHHHHHHHHHHHHH',
];
const C = 15,
  CZ = 38;
const HALLE = 4,
  FRONT = 8,
  FELS = 10;

/** Nackter Fels unter der Kirche und zu beiden Seiten der Kluft */
export const urgestein = (x: number, z: number): number => {
  const r = h2(x * 7 + 5, z * 11 + 3);
  return r < 0.14 ? T.KL_ROCK_VEIN_V : r < 0.7 ? T.HELL_SPIRE : T.TITAN_RUSS;
};
const kluft = (k: number) => (x: number, z: number): number => (k === FELS - 1 ? T.HELL_SPIRE_TOP : h2(x * 5 + k * 3, z * 7 + k) < 0.12 ? T.KL_ROCK_VEIN_V : T.HELL_SPIRE);
const front = (k: number) => (x: number, z: number): number =>
  k === FRONT - 1 ? T.KH_FRIES : x % 4 === 0 ? T.KH_LISENE : k === 4 || k === 6 ? (x % 4 === 2 ? T.KH_STOREY_LIT : T.KH_FACE) : k === 0 ? (streu(x, z) < 0.5 ? T.KH_NICHE : T.KH_BLIND) : streu(x, z, k) < 0.5 ? T.KH_FACE : T.KH_FACE2;
const rest = (k: number) => (x: number, z: number): number => (k === 1 ? (h2(x, z) < 0.5 ? T.KH_NICHE : T.KH_BLIND) : h2(x + k, z) < 0.5 ? T.KH_FACE : T.KH_FACE2);
const marmor = (x: number, z: number): number => ((x + z) & 1 ? T.KH_MARBLE : h2(x, z) < 0.25 ? T.KH_MARBLE2 : T.BH_CHOIR);
const unter = (floorTex: Tex): CellType => offen(floorTex, { ceil: HALLE, ceilTex: T.KH_VAULT, over: FRONT, lintel: reihen(FRONT, front, HALLE), riserTex: T.KH_RETAIN });
const im_freien = (floorTex: Tex): CellType => offen(floorTex, { riserTex: T.KH_RETAIN });
const laeufer = (x: number): number => (x === C - 1 ? T.BH_RUN_L : T.BH_RUN_R);

const cells: Record<string, CellType> = {
  _: { solid: false, height: 0, ceil: 0, abyss: true },
  F: mauer(FELS, kluft, { footTex: T.HELL_SPIRE, topTex: T.HELL_SPIRE }),
  I: block(0.25, T.TITAN_RUSS, T.BH_EARTH0 + 1, { footTex: T.KH_RETAIN }),
  H: mauer(FRONT, front, { footTex: T.KH_RETAIN }),
  P: mauer(FRONT, (k) => (k === 0 ? T.KH_COL : k < HALLE - 1 ? T.KH_SHAFT : k === HALLE - 1 ? T.KH_CAPITAL : front(k)), { footTex: T.KH_RETAIN }),
  K: mauer(3.5, (k) => (k === 0 ? T.BH_PIER0 : k < 3 ? T.BH_PIER0 + 1 : T.BH_PIER0 + 2), { topTex: T.BH_CAP }),
  R: mauer(3, rest, { topTex: T.KH_CAP }),
  Q: block(1, T.KH_FACE2, T.KH_CAP),
  S: block(0.5, T.KH_SHRINE, T.KH_SHRINETOP, { roofTex: T.KH_VAULT, roofY: HALLE }),
  V: durchgang(FRONT, T.KH_FACE, T.KH_DAIS, true),
  B: ALTAR,
  m: im_freien(marmor),
  l: im_freien(laeufer),
  r: im_freien(laeufer),
  ':': im_freien(T.KR_OBS_RUNE),
  h: unter((x, z) => (x === C - 1 || x === C ? laeufer(x) : marmor(x, z))),
};
// (in der Vorhalle läuft der Teppich unter dem Gewölbe weiter)
const DACH = 46;
const karte = MAP.map((r, z) => (z >= DACH ? r.replace('lr', 'hh') : r));

const GOLD: RGB = [1, 0.76, 0.34],
  NACHT: RGB = [0.5, 0.36, 1];

export const ABGRUND: Bau = {
  map: karte,
  cells,
  richte: (w) => {
    const fern = { far: true };
    w.lampe('crystal', C, CZ, 0.72, 0.78, 9, VIOLET);

    // ---- zwei Bögen stehen noch; zwischen den Pfeilern hindurch sieht man, was den Rest geholt hat
    w.wand('bh_gurt1', C, 3.5, 28.5, 320, SOUTH, fern);
    w.wand('bh_gurt0', C, 3.5, 44.5, 320, SOUTH, fern);
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      // ---- an den Pfeilern Feuer, hinter den Mauerresten Kerzen: dort ist man sicher
      w.fackel(m(10.5), 29, 0, 1, 'v', 1.3);
      w.fackel(m(10.5), 45, 0, 1, 'o', 1.3);
      w.fackel(m(10.5), 44, 0, -1, 'o', 1.3);
      kerzen(w, 'c', m(9.5), 32.4, 1);
      w.hoch('kh_speier', m(9.5), 3, 31.5, 60, fern);
      w.hoch('kh_fiale', m(10.5), 3.5, 28.5, 26, fern);
      // ---- Vorhalle
      kerzen(w, 'b', m(9), 50.2, 1);
      w.fackel(m(8), 48.5, -s, 0, 'o', 1.15);
      w.hoch('hseele', m(12), HALLE - 18 / 32, 48, 12, { frames: 2, rate: 4, phase: s, glow: 0.7 });
      w.schein(m(12), 48, 3, 6, [0.5, 0.7, 1], 0.9);
      w.put('kh_engel', m(5), 45.4, 84, fern);
      w.wand('hgerippe', m(6.6), 1.4, 45.94, 28, NORTH, fern);
      w.wand('kh_banner', m(11), 7.4, 45.94, 40, NORTH, { ...fern, hang: true, frames: 4, rate: 1.4, phase: s });
      w.put('bh_fiale', m(7.4), 29.6, 34, fern);
      w.put('hpfahl' + (s < 0 ? 0 : 1), m(6.5), 39 + s, 17, fern);
    }
    kerzen(w, 'b', 20.6, 38.4, 1);
    kerzen(w, 'c', 9.5, 42.4, 1);
    w.wand('hschaedel', C, 4.3, 45.94, 96, NORTH, { ...fern, glow: 0.1 });

    // ---- was im Leeren treibt: Schollen mit dem, was daraufstand
    w.hoch('kh_engel', 6, 0.25, 18, 96, fern);
    w.hoch('klkristall0', 24, 0.25, 14.2, 72, { ...fern, glow: 0.5 });
    w.schein(24, 14.4, 1.2, 8, NACHT, 1.3, fern);
    w.hoch('bh_rippe1', 24, 0.2, 13.4, 150, fern);
    w.hoch('kh_kreuz', 10, 0.25, 8.6, 50, fern);
    w.hoch('hkrone0', 6, 0.25, 19.4, 44, fern);

    w.put('hleiche0', 11, 33.4, 42);
    w.put('hleiche2', 18.9, 35, 44);
    w.put('hleiche1', 16.9, 43.2, 34);
    w.put('hrest0', 9.4, 38.6, 40);
    w.put('hrest1', 19.4, 42.6, 40);
    w.put('hrest0', 12.6, 48.6, 40);
    w.put('bh_haufen0', 21, 30.2, 50);
    w.put('bh_haufen1', 8.2, 44.2, 50);
    w.put('hkreuz', 7.4, 41.9, 44);
    w.put('hhand0', 13.8, 25.4, 17);
    w.put('hhand1', 16.3, 25.2, 17);
    w.put('hopfer0', 13, 27.6, 30);
    w.put('hopfer1', 17, 27.6, 30);

    // ---- das Letzte, was noch wächst, hält sich an den Mauern fest: kahle Ranken am Portal und an den Resten der Kirche
    klettert(w, 'ranke1', 7.9, 46, NORTH, 1.25, fern);
    klettert(w, 'moos1', 22.2, 46, NORTH);
    klettert(w, 'ranke0', 20, 32, SOUTH);
    haengt(w, 'wurzel0', 9.2, 3, 32, SOUTH);
    klettert(w, 'moos0', 9.9, 31, NORTH);
    klettert(w, 'moos1', 10, 42, SOUTH);

    // ---- festes Licht: das Gold der Scheibe fällt von Norden ins Schiff, die Vorhalle leuchtet dagegen an
    w.strahl(C, 14, 14, 36, GOLD, 1.5, [0, -0.5, 1], 0.6);
    for (const s of [-1, 1]) {
      w.strahl(C + s * 7, 9, 40, 18, NACHT, 0.9, [-s * 0.4, -1, -0.2], 0.9);
      w.strahl(C + s * 11, 5, 24, 16, NACHT, 1.1, [s, -0.1, 0], 1.1);
      w.strahl(C + s * 5, 0.5, 43, 9, AMBER, 1, [0, 1, 0.9], 0.9);
      w.strahl(C + s * 4.5, 0.6, 30.4, 7, KERZE, 0.9, [0, 1, -0.6], 1);
    }
  },
};
