// Station 7: die Aschekammer. Wer kein Grab mehr bekam, den verbrannte man. An der Ostwand stehen die Öfen; neben ihnen stürzt die Glut herab und läuft in Rinnen durch die
// Halle, schmale Brücken führen hinüber. In den Wänden stehen die Urnen. Hinaus geht es nach Norden, jenseits der oberen Rinne.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, type Tex, h2 } from '../../arena';
import { feuerschale, haufen } from '../../formen';
import { AMBER, CYAN, VIOLET } from '../common';
import { FEUER, GLUT } from '../level/farben';
import { ALTAR, block, durchgang, mauer, offen, streu } from '../level/stein';
import { type Bau, EAST, NORTH, SOUTH, WEST } from '../level/werk';

/**
 *   # Urnenwand   V Fallgitter von Westen   O Fallgitter   L Glutfall   E Ofen   Q Feuerpfeiler   a Asche   . Pflaster   % Glut   = Brücke
 *   S Sockel mit einem, der schon liegt   H Aschehaufen   Y Kohlenschale   : Runenring   B Altar
 */
const MAP = [
  '##############OO###########',
  '####aaaaaaaaaaaaaaaaaaa####',
  '##Haaaaaaaaaaaaaaaaaaaaaa##',
  '#aaaaaaaaaaaaaaaaaaaaaa%%%L',
  '#aaaaaaaaa%%%%==%%%==%%%%%L',
  '#aaaaaaaa%%%%%==%%%==%%%%%L',
  '#aaaa...................aa#',
  '#aaS.....Q...........Q...a#',
  '#aa.........::::::.......a#',
  '#a..........:....:......Y.E',
  'V...........:.BB.:........E',
  'V...........:.BB.:........E',
  '#a..........:....:......Y.E',
  '#aa.........::::::.......a#',
  '#aaS.....Q...........Q...a#',
  '#aaaa...................aa#',
  '#aaaaaaaa%%%%%==%%%==%%%%%L',
  '#aaaaaaaaa%%%%==%%%==%%%%%L',
  '#aaaaaaaaaaaaaaaaaaaaaa%%%L',
  '##Haaaaaaaaaaaaaaaaaaaaaa##',
  '####aaaaaaaaaaaaaaaaaaa####',
  '###########################',
];
const C = 15,
  CZ = 11;
const DECKE = 5.5,
  WAND = 6.5;

const urnen = (x: number, z: number, k: number): number => {
  const r = streu(x, z, k);
  return r < 0.5 ? T.KR_URNS : r < 0.76 ? T.KR_URNS2 : T.KR_URNS3;
};
const wand = (k: number) => (x: number, z: number, dx: number): number => {
  if ((dx !== 0 ? z : x) % 5 === 1) return k === 0 ? T.KR_PIER : k === 5 ? T.KR_PIER3 : T.KR_PIER2;
  return k < 3 ? urnen(x, z, k) : k === 3 ? T.KR_FRIES : k === 4 ? (streu(x, z, 4) < 0.3 ? T.KR_ATTIC_LIT : T.KR_ATTIC) : T.KR_FACE;
};
/** Die Öfen: unten die Roste, darüber die Fenster, durch die man zusah */
const ofen = (k: number): Tex => (k === 0 ? T.HELL_FORGE : k === 1 ? T.KR_BLIND_LIT : k === 2 ? T.HELL_TRIM : k === 3 ? T.KR_ATTIC_LIT : k === 4 ? T.KR_FRIES : T.KR_FACE);
const asche = (x: number, z: number): number => {
  const r = h2(x + 9, z + 5);
  return r < 0.4 ? T.ASH : r < 0.74 ? T.ASH2 : r < 0.84 ? T.ASH3 : r < 0.94 ? T.HELL_BONES : T.HELL_ASH2;
};
/** Um den Altar ist der Boden zu schwarzem Glas geschmolzen: darin stehen die Öfen und ihr Feuer noch einmal */
const pflaster = (x: number, z: number): number => {
  if (Math.hypot((x + 0.5 - C) / 11, (z + 0.5 - CZ) / 4.8) < 0.94 + streu(x, z, 2) * 0.12) return streu(x, z, 3) < 0.25 ? T.KR_OBS2 : T.KR_OBS;
  const r = h2(x + 1, z + 15);
  return r < 0.06 ? T.GRATE : r < 0.42 ? T.KR_PAVE0 : r < 0.76 ? T.KR_PAVE2 : T.KR_PAVE4;
};
const unter = (floorTex: Tex, more: Partial<CellType> = {}): CellType => offen(floorTex, { ceil: DECKE, ceilTex: T.VAULT, ...more });

const cells: Record<string, CellType> = {
  '#': mauer(WAND, wand),
  V: durchgang(WAND, T.KR_FACE, T.KR_DAIS, true, true),
  O: durchgang(WAND, T.KR_FACE, T.KR_DAIS, true),
  L: mauer(WAND, (k) => (k < 4 ? T.LAVAFALL : k === 4 ? T.FALLMOUTH : T.KR_FACE), { footTex: T.LAVAFALL }),
  E: mauer(WAND, ofen),
  Q: mauer(WAND, (k) => (k === 0 || k === 3 ? T.KR_PIER : k === 4 ? T.KR_PIER3 : T.KR_PIER2)),
  Y: { solid: true, height: 1, ceil: 0, form: feuerschale(T.KR_CAP, T.HELL_EISEN, T.HELL_KOHLE) },
  H: { solid: true, height: 0.75, ceil: 0, form: haufen(T.ASH, T.HELL_BONES, { h: 0.75, rx: 0.8, rz: 0.8 }) },
  S: block(0.5, T.KR_SOCKEL, T.KR_CAP, { roofTex: T.VAULT }),
  B: { ...ALTAR, roofTex: T.VAULT },
  a: unter(asche),
  '.': unter(pflaster),
  '=': unter(T.KR_BRIDGE),
  ':': unter(T.KR_OBS_RUNE),
  '%': unter(T.LAVA, { lava: true }),
};

export const ASCHEKAMMER: Bau = {
  map: MAP,
  cells,
  richte: (w) => {
    const fern = { far: true };
    const feuer = (phase: number): { frames: number; rate: number; phase: number } => ({ frames: 4, rate: 9, phase });
    w.lampe('crystal', C, CZ, 0.72, 0.78, 9, VIOLET);

    // ---- die Öfen im Osten, darüber der, dem man opferte
    w.wand('kr_maske', 25.94, 3, CZ, 84, WEST, { ...fern, glow: 0.25 });
    w.schein(24.6, CZ, 1.3, 10, FEUER, 1.6, fern);
    for (const s of [-1, 1]) {
      const m = (z: number): number => CZ + s * (CZ - z);
      w.wand('kr_koenig' + (s < 0 ? 0 : 2), 25.9, 0, m(7), 84, WEST, fern);
      w.lampe('hfire', 24.5, m(9.5), 0.98, 0.67, 7.5, FEUER, 1.15);
      w.schein(23.6, m(4.5), 1.9, 9, GLUT, 0.85, fern);
      w.schein(12.4, m(5), 0.7, 7.5, GLUT, 1.1);
      w.dunst('fume', 24.2, m(5));
      w.dunst('fume', 17.4, m(4.8));
      // ---- zwischen den Urnen brennt kaltes Feuer: hier sucht noch jemand
      for (const x of [5.6, 20]) {
        w.put('kr_kalt', x, m(2), 42, feuer(x + s));
        w.schein(x, m(2.3), 1.1, 7, CYAN, 1.05);
      }
      w.fackel(1, m(6.5), 1, 0, 'c', 1.1);
      w.fackel(1, m(2.9 + 0.6), 1, 0, 'c', 1.1);
      w.hoch('kr_ampel', 6.6, DECKE, m(8.6), 28, { hang: true, ...feuer(s), ...fern });
      w.schein(6.6, m(8.6), 3.4, 7.5, AMBER, 1.05);
      w.hoch('hkaefig', 12.4, DECKE, m(7.2), 26, { hang: true, ...fern });
      w.hoch('hkaefig', 18.6, DECKE, m(8), 26, { hang: true, ...fern });
      w.wand('kr_banner', 9, 4.9, s < 0 ? 1.05 : 20.95, 36, s < 0 ? SOUTH : NORTH, { ...fern, hang: true, frames: 4, rate: 1.4, phase: s });
      w.wand('kr_banner', 21, 4.9, s < 0 ? 1.05 : 20.95, 36, s < 0 ? SOUTH : NORTH, { ...fern, hang: true, frames: 4, rate: 1.4, phase: s + 1 });
      w.put('kr_liegend', 3.5, m(7.4), 50);
      w.put('kr_urne0', 1.7, m(4.4), 28);
      w.put('kr_urne1', 2.5, m(4), 26);
      w.put('kr_urne2', 22.4, m(1.8), 26);
      w.put('kr_urne0', 23.4, m(2.4), 28);
      w.put('kr_asche0', 8, m(3.2), 46);
      w.put('kr_asche1', 17, m(2.8), 46);
      w.put('kr_asche1', 22, m(8.6), 44);
    }
    w.put('hbalg', 23, 6.5, 54);
    w.put('hrechen', 22.6, 15.6, 50);
    w.put('hleiche0', 9.6, 9, 42);
    w.put('hleiche2', 18.9, 13.8, 44);
    w.put('hleiche1', 7.4, 13.6, 34);
    w.put('hleiche0', 12.4, 19.2, 42);
    w.put('hrest0', 20, 9.4, 40);
    w.put('hrest1', 11, 14.6, 40);
    w.put('hgeruest1', 12.4, 1.7, 54, fern);
    w.put('hgeruest1', 17.8, 1.7, 54, fern);
    w.put('hhand1', 12.6, 4.8, 17, {}, -0.1);
    w.put('hhand0', 17.3, 16.8, 17, {}, -0.1);
    w.put('hhand1', 22.6, 4.7, 17, {}, -0.1);

    // ---- der Ausgang im Norden
    w.wand('hschaedel', C, 2.06, 1.04, 66, SOUTH, { glow: 0.1 });
    w.fackel(13.3, 1, 0, 1, 'v', 1.1);
    w.fackel(16.7, 1, 0, 1, 'v', 1.1);
    w.wand('hgerippe', 1.04, 0.9, 13.4, 28, EAST);
    w.wand('hgerippe', 1.04, 0.9, 8.6, 28, EAST);

    // ---- festes Licht: das Feuer der Öfen steht quer durch die Halle
    w.strahl(25, 1.2, CZ, 20, [1, 0.52, 0.18] as RGB, 2.2, [-1, -0.04, 0], 0.5);
    w.strahl(22.6, 0.8, CZ, 10, GLUT, 1.3, [1, 0.75, 0], 0.9);
    for (const s of [-1, 1]) {
      w.strahl(18, 0.5, CZ + s * 6, 12, GLUT, 0.8, [0, 1, s * 0.5], 1.1);
      // (von Westen kommt es kalt: wer eintritt, lässt das Blau der Totenfeuer hinter sich und geht auf die Glut zu)
      w.strahl(1.5, 2.6, CZ + s * 4, 15, CYAN, 1.9, [1, 0, s * 0.15], 0.9);
      w.strahl(23, 2.4, CZ + s * 6.5, 15, GLUT, 1.5, [-1, 0, -s * 0.12], 0.6);
    }
  },
};
