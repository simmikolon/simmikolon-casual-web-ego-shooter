// Station 9: das Dach des Rabenturms. Höher geht es nicht. Regen, vier Räder auf ihren Pfählen, und in jedes fährt der Blitz – wer dann in
// seiner Lache steht, den trifft er mit (mechanics/gewitter.ts).
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import type { RodDef } from '../../arena-def';
import { type CellType } from '../../arena';
import { AMBER, CYAN, VIOLET } from '../common';
import { ALTAR, block, durchgang, mauer, offen, pfuetzen, streu } from '../level/stein';
import { type Bau, EAST, SOUTH, WEST } from '../level/werk';

/**
 *   T Zinnen   Z Turmstube   E ihre Ecken   V Fallgitter   K Treppenhaus   . Dachplatten   R Radsockel   : Runenring   B Altar
 */
const MAP = [
  'TTTTTTTTTEZZZZZZETTTTTTTTT',
  'TTTTTTT..ZZZZZZZZ..TTTTTTT',
  'TTTTT....EZZZZZZE....TTTTT',
  'TTT....................TTT',
  'TT......................TT',
  'TT......................TT',
  'TT....R............R....TT',
  'TT......................TT',
  'TT........::::::........TT',
  'TT........:....:........TT',
  'TT........:.BB.:........TT',
  'TT........:.BB.:........TT',
  'TT........:....:........TT',
  'TT........::::::........TT',
  'TT......................TT',
  'TT....R............R....TT',
  'TT......................TT',
  'TT......................TT',
  'TTT....................TTT',
  'TTTTT................TTTTT',
  'TTTTTTT............TTTTTTT',
  'TTTTTTTTT........TTTTTTTTT',
  'TTTTTTTTTTKKVVKKTTTTTTTTTT',
];
const C = 13;
const ZINNEN = 2,
  STUBE = 5;

/** Die vier Räder und wie weit ihre Lache reicht (Halbachsen); der Platz um den Altar bleibt trocken */
const RAEDER: [number, number][] = [[6.5, 6.5], [19.5, 6.5], [6.5, 15.5], [19.5, 15.5]];
const LACHE = { rx: 2.9, rz: 2.4 };
/** ... an diesem Platz der Karte, y = Boden */
export const raeder = (x0: number, y: number, z0: number): RodDef[] => RAEDER.map(([x, z]) => ({ x: x + x0, z: z + z0, top: y + 3.4, ...LACHE }));

/** Dazu zwei Pfützen, durch die nichts fließt */
const { nass, bits } = pfuetzen([...RAEDER.map(([x, z]): [number, number, number, number] => [x, z, LACHE.rx, LACHE.rz]), [13.2, 5, 2.6, 1.1], [12.6, 18.2, 2.4, 1]]);
export const dachNass = (x: number, z: number): boolean => MAP[Math.floor(z)]?.[Math.floor(x)] === '.' && nass(x, z);
const platten = (x: number, z: number): number => {
  const b = bits(x, z);
  return b ? T.KH_WET0 + b : T.KH_PAVE0 + Math.floor(streu(x, z) * 5);
};

const stube = (k: number) => (x: number, z: number, dx: number): number =>
  k === STUBE - 1 ? T.PY_FRIES : dx === 0 && (x === 10 || x === 15) && k === 1 ? T.KH_LIT : k === 0 ? T.HELL_LOW : streu(x, z, k) < 0.14 ? T.KE_ZELLE : T.HELL_SLAB;

const cells: Record<string, CellType> = {
  T: mauer(ZINNEN, (k) => (k ? T.KL_CREN_M : (x, z) => (streu(x, z) < 0.2 ? T.KE_KETTEN : streu(x, z) < 0.4 ? T.KE_WAND2 : T.HELL_LOW))),
  K: mauer(4, (k) => (k === 3 ? T.PY_FRIES : k ? T.HELL_SLAB : T.HELL_LOW)),
  Z: mauer(STUBE, stube),
  E: mauer(STUBE + 1, (k) => (k === STUBE ? T.PY_FRIES : k === STUBE - 1 ? T.PY_PFEILER_TOP : T.PY_PFEILER)),
  V: durchgang(4, T.PY_FRIES, T.KH_PAVE0, true),
  R: block(0.5, T.HELL_EISEN, T.HELL_EISEN),
  B: ALTAR,
  '.': offen(platten),
  ':': offen(T.RUNEFLOOR),
};

const STAHL: RGB = [0.3, 0.56, 1],
  SCHWEFEL: RGB = [1, 0.8, 0.3];

export const DACH: Bau = {
  map: MAP,
  cells,
  richte: (w) => {
    const fern = { far: true };
    w.lampe('crystal', C, 11, 0.72, 0.78, 9, VIOLET);

    // ---- die Turmstube: eine Glocke, die keiner mehr läutet, darüber der Helm
    w.wand('kh_glocke', C, 1.6, 3.05, 72, SOUTH, { ...fern, glow: 0.15 });
    w.hoch('kh_helm', C, STUBE, 1.5, 150, fern);
    w.schein(C, 3.8, 2.4, 7.5, SCHWEFEL, 1.1);
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      const innen = s < 0 ? EAST : WEST;
      w.hoch('kh_speier', m(9.5), STUBE + 1, 2.5, 60, fern);
      w.fackel(m(9.5), 3, 0, 1, 'c', 1.3);
      w.wand('hfahne', m(11.1), 4, 3.04, 28, SOUTH, { ...fern, hang: true, frames: 3, rate: 5, wind: true, phase: s });
      w.put('hgalgen', m(6.6), 3.6, 88, fern);
      w.put('hkreuz', m(3.4), 11, 48);
      w.put('hpfahl0', m(3), 4.4, 16);
      w.put('hpfahl1', m(3.8), 4, 16);
      // ---- Zinnen: Pech und kaltes Feuer im Wind, darauf Gepfählte
      w.fackel(m(2), 5.5, -s, 0, 'o', 0.75);
      w.fackel(m(2), 8.6, -s, 0, 'c', 0.75);
      w.fackel(m(2), 13.4, -s, 0, 'o', 0.75);
      w.fackel(m(2), 16.6, -s, 0, 'c', 0.75);
      w.fackel(m(10.5), 22, 0, -1, 'o', 1.1);
      for (const [k, z] of [[0, 7], [1, 12], [0, 15]]) w.hoch('hpfahl' + k, m(1.4), ZINNEN, z, 17, fern);
      w.wand('hkette', m(2.05), 1.5, 10, 9, innen, { hang: true });
      w.schein(m(6.5), 6.5, 2, 5.5, STAHL, 0.7);
      w.schein(m(6.5), 15.5, 2, 5.5, STAHL, 0.7);
      w.hoch('hpfahl1', m(5), ZINNEN, 20.4, 17, fern);
    }
    for (const [k, [x, z]] of RAEDER.entries()) w.put('hrad', x, z, 76, { ...fern, phase: k });
    for (const [x, z, k] of [[8.6, 10.4, 0.8], [17.6, 12.4, 0.8]]) {
      w.put('bh_lichtc', x, z, 50, { frames: 3, rate: 7, phase: x, tint: [0.68, 0.63, 0.57] });
      w.schein(x, z, 0.8, 5, AMBER, k);
    }
    w.put('hleiche0', 9.2, 15, 42);
    w.put('hleiche2', 17, 7.2, 44);
    w.put('hleiche1', 20.8, 18.2, 34);
    w.put('hrest0', 6, 18.4, 40);
    w.put('hrest1', 16.8, 17.6, 40);
    w.put('hblock', 21.6, 9.4, 50);
    w.put('hgeruest1', 21, 2.6, 54, fern);
    w.put('hgeruest0', 5, 2.8, 62, fern);
    w.put('hwaffen0', 9.6, 7.2, 34);
    w.put('hwaffen1', 4, 13.2, 34);

    // ---- festes Licht
    w.strahl(C, 0.6, 6.4, 11, STAHL, 1.5, [0, 1, -0.8], 1);
    for (const s of [-1, 1]) w.strahl(C + s * 3, 0.5, 5, 9, CYAN, 0.9, [0, 1, -0.6], 1);
  },
};
