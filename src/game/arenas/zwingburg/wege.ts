// Die Wege der Zwingburg: immer eine Treppe höher. Hier wird nicht gekämpft.
import { T } from '../../../art/tiles/ids';
import { type CellType, type Tex, h2 } from '../../arena';
import { AMBER, CYAN, GHOST } from '../common';
import { KERZE } from '../level/farben';
import { mauer, offen, streu, treppe } from '../level/stein';
import type { Bau } from '../level/werk';
import { fels, hoehlengrund } from './fels';

const DECKE = 2.5;
interface Stoff {
  wand: (k: number) => Tex;
  boden: Tex;
  decke: number;
  stufe: number;
  stirn: number;
}
const zellen = ({ wand, boden, decke, stufe, stirn }: Stoff): Record<string, CellType> => {
  const dach = { ceil: DECKE, ceilTex: decke };
  return { '#': mauer(4, wand), n: offen(boden, dach), '^': treppe(0, -1, stufe, stirn, dach), v: treppe(0, 1, stufe, stirn, dach) };
};
const FELS: Stoff = { wand: (k) => fels(k), boden: hoehlengrund, decke: T.KL_CAVE_CEIL, stufe: T.BH_STEP, stirn: T.BH_RISER };
const GEBEIN: Stoff = {
  wand: (k) => (x, z) => (k ? (streu(x, z, k) < 0.5 ? T.BH_LOCULI : T.BH_LOCULI2) : T.BH_SKULLS0 + (Math.floor(streu(x, z) * 3) % 3)),
  boden: (x, z) => T.BH_FLAG0 + Math.floor(h2(x + 5, z + 11) * 4),
  decke: T.BH_VAULT,
  stufe: T.BH_STEP,
  stirn: T.BH_RISER,
};
const EISEN: Stoff = { wand: (k) => (x, z) => (streu(x, z, k) < 0.3 ? T.SM_ROHR : T.SM_WAND), boden: T.SM_BODEN, decke: T.SM_DECKE, stufe: T.HELL_STEP, stirn: T.HELL_STEP };
const KOENIG: Stoff = { wand: (k) => (x, z) => (k ? T.KR_HALLW2 : streu(x, z) < 0.3 ? T.KR_URNS2 : T.KR_HALLW), boden: T.KR_DAIS, decke: T.KR_COFFER, stufe: T.KR_STEP, stirn: T.KR_RISER };
const TURM: Stoff = { wand: (k) => (x, z) => (k === 1 && streu(x, z) < 0.4 ? T.KL_MASK : k ? T.BRICK2 : T.BRICK), boden: T.KH_WALK2, decke: T.CEIL, stufe: T.KH_STEP, stirn: T.KH_RISER };

type Licht = ['m' | 'c' | 'o' | 'g' | 'v', 1 | -1];
/** Kurze Treppe geradeaus: nach Norden hinauf (`^`) oder nach Süden */
const kurz = (stoff: Stoff, nord: boolean, [flamme, seite]: Licht): Bau => ({
  map: nord ? ['##nn##', '##^^##', '##nn##'] : ['##nn##', '##vv##', '##nn##'],
  hoehe: (_c, _x, z) => (z === (nord ? 0 : 2) ? 2 : 0),
  cells: zellen(stoff),
  richte: (w) => w.fackel(seite > 0 ? 2 : 4, 1.5, seite, 0, flamme, 1),
});

export const HOEHLENMUND = kurz(FELS, true, ['g', 1]),
  SPALT = kurz(FELS, true, ['c', -1]),
  DARRE = kurz(EISEN, false, ['o', 1]),
  ESSENGANG = kurz(GEBEIN, false, ['v', -1]),
  AUFGANG = kurz(KOENIG, true, ['v', 1]),
  WENDEL = kurz(TURM, true, ['c', -1]);

const brennt = (phase: number) => ({ frames: 3, rate: 7, phase, tint: [0.68, 0.63, 0.57] as [number, number, number] });

/** Im Schlund des Kolosses: von der Schlucht nach Osten, am Ende hinauf in die Burg */
export const SCHLUND: Bau = {
  map: [
    '#'.repeat(36),
    '##nnnnnn#nnnnnnnnnnnnnnn#nnnnnnn####',
    '##nnnnnnnnnnnnnnnnnnnnnnnnnnnnnn####',
    '##nnnn##nnnnn#nnnnnnn##nnnnnnnnn####',
    '##nn##########################vv####',
    '##nn##########################nn####',
  ],
  hoehe: (_c, x, z) => (x > 28 && z === 5 ? 2 : 0),
  cells: zellen(FELS),
  richte: (w) => {
    // seine Rippen tragen die Decke
    for (const x of [7.4, 13, 18.6, 25]) w.wand('rippen', x, 0, 2.5, 96, [0, 1], { h: 2.9 });
    for (const [x, z] of [[5.4, 1.5], [15.5, 3.5], [27.5, 1.5]]) {
      w.put('klbusch', x, z, 30, { frames: 2, rate: 1.2, phase: x, glow: 0.7 });
      w.schein(x, z, 0.7, 6.5, CYAN, 0.95);
    }
    w.put('bh_lichtc', 21.4, 1.5, 50, brennt(2));
    w.schein(21.4, 1.6, 0.9, 5.5, KERZE, 0.9);
    w.put('hleiche1', 10.4, 1.5, 34);
    w.put('hleiche2', 19.4, 3.4, 44);
    w.put('hrest0', 24.6, 3.5, 40);
    w.hoch('kltropf1', 11.6, DECKE, 2.4, 18, { hang: true });
    w.hoch('kltropf0', 22.8, DECKE, 3.3, 14, { hang: true });
    w.dunst('drip', 16.8, 2.2, { rate: 0.9 }, DECKE);
    // oben riecht es schon nach dem, was in den Töpfen ist
    w.schein(31, 4.4, 1.3, 6, GHOST, 0.85);
  },
};

/** Vom Orgelsaal unter den Gräbern der Könige hindurch nach Osten und hinauf */
export const KOENIGSGANG: Bau = {
  map: [
    '##nn##########################nn####',
    '##nn##########################^^####',
    '##nnnnn#nnnnn##nnnnnnnn#nnnnnnnn####',
    '##nnnnnnnnnnnnnnnnnnnnnnnnnnnnnn####',
    '##nnnnnnnn#nnnnnn#nnnnnnnn#nnnnn####',
    '#'.repeat(36),
  ],
  hoehe: (_c, x, z) => (x > 28 && z === 0 ? 2 : 0),
  cells: zellen(KOENIG),
  richte: (w) => {
    const feuer = (phase: number) => ({ frames: 4, rate: 9, phase });
    for (const [x, kalt] of [[6.5, 0], [16.4, 1], [27.5, 0]]) {
      w.hoch('kr_ampel', x, DECKE, 3.5, 26, { hang: true, ...feuer(x) });
      w.schein(x, 3.5, 1.5, 6.5, kalt ? CYAN : AMBER, 0.95);
    }
    w.put('kr_kalt', 11.4, 2.5, 36, feuer(1));
    w.schein(11.4, 2.6, 0.9, 5.5, CYAN, 0.9);
    for (const [k, x, z] of [[0, 4.5, 4.4], [1, 9.4, 4.5], [2, 15.6, 2.5], [0, 21.5, 2.4], [1, 24.5, 4.5]]) w.put('kr_urne' + k, x, z, 26);
    w.put('hleiche0', 13, 4.4, 42);
    w.put('hleiche1', 20.4, 4.4, 34);
    w.put('kr_asche0', 28.4, 2.6, 46);
    w.put('hrest1', 8.6, 2.5, 40);
  },
};
