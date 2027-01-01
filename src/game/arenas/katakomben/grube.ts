// Station 1: die Leichengrube. Ein runder Schacht, sieben Schritte tief, in den man die Toten warf, als auf den Äckern kein Platz mehr war.
// Ringsum läuft ein Absatz, in der Mitte liegt der Boden einen halben Schritt tiefer. Über dem einzigen Tor steht, was dahinter beginnt.
import { T } from '../../../art/tiles/ids';
import type { RGB } from '../../../gfx/renderer';
import { type CellType, type Tex, h2 } from '../../arena';
import { haufen } from '../../formen';
import { VIOLET } from '../common';
import { KERZE, KNOCHEN } from '../level/farben';
import { ALTAR, block, durchgang, mauer, offen, treppe } from '../level/stein';
import { type Bau, EAST, NORTH, SOUTH, WEST } from '../level/werk';
import { haengt, klettert, kriecht } from './bewuchs';
import { brennt, erde, feucht, graeber, kerzen, type Lache, nischen, platten, schaedel, schiefer } from './gebein';

/**
 *   # Schachtwand   V Tor mit Inschrift   e Absatz aus Erde   . Grund   ^ v < > Stufen   : Runenring   B Altar   U Beinturm   K Gebeinhaufen   S Totenkiste
 */
const MAP = [
  '###########VVVV###########',
  '##########eeeeee##########',
  '#########eeeeeeee#########',
  '#######eeeeeeeeeeee#######',
  '#####KeeUeeeeeeeeUeeK#####',
  '####eeeeeeeeeeeeeeeeee####',
  '####eeeeee.^^^^.eeeeee####',
  '###eeeee..........eeeee###',
  '###eeee............eeee###',
  '##eeSee............eeSee##',
  '##eeee....::::::....eeee##',
  '##eeee....:....:....eeee##',
  '##eeee<...:.BB.:...>eeee##',
  '##eeee<...:.BB.:...>eeee##',
  '##eeee....:....:....eeee##',
  '##eeee....::::::....eeee##',
  '##eeSee............eeSee##',
  '###eeee............eeee###',
  '###eeeee..........eeeee###',
  '####eeeeee.vvvv.eeeeee####',
  '####eeeeeeeeeeeeeeeeee####',
  '#####KeeUeeeeeeeeUeeK#####',
  '#######eeeeeeeeeeee#######',
  '#########eeeeeeee#########',
  '##########################',
];
const C = 13;
const WAND = 8;
/** Regen und was die Toten lassen: vor dem Altar steht der Mond darin, dahinter das Tor, an den Seiten die Fackeln */
export const GRUBE_LACHEN: Lache[] = [[13, 17.7, 3.2, 1.1], [13.4, 8, 3, 1.1], [8.4, 12.6, 1.4, 2.2], [17.8, 13.4, 1.4, 2]];
/** Um den Altar liegt blanker Stein */
const grund = (x: number, z: number): number => (Math.max(Math.abs(x + 0.5 - C), Math.abs(z + 0.5 - C)) < 4 ? schiefer(x, z) : feucht(GRUBE_LACHEN, graeber(0.12))(x, z));

const wand = (k: number) => (x: number, z: number): number =>
  k === 0 ? schaedel(x, z) : k === 2 ? T.BH_FRIES : k === 5 ? T.BH_SHINS0 + 1 : k === WAND - 1 ? T.BH_FRIESF : k & 1 ? nischen(x, z, k) : h2(x * 3 + k, z * 7) < 0.3 ? T.BH_BLIND : nischen(x, z, k);
/** HALT! HIER BEGINNT DAS REICH DES TODES: vier Kacheln, man liest sie aus der Grube */
const inschrift: Tex = (x, _z, _dx, dz) => (dz === -1 ? T.BH_INSCR0 : T.BH_PORTAL0) + x - 11;
const tor = durchgang(WAND, (x, z) => nischen(x, z, 3), platten, true);

const cells: Record<string, CellType> = {
  '#': mauer(WAND, wand),
  V: { ...tor, lintel: [{ ...tor.lintel![0], tex: inschrift }, ...tor.lintel!.slice(1)] },
  U: mauer(3, (k) => (k === 1 ? T.BH_SHINS0 + 1 : T.BH_SKULLS0 + (k ? 0 : 1))),
  K: { solid: true, height: 0.75, ceil: 0, form: haufen(T.OSS_BONES, T.BH_EARTH0, { h: 0.75, rx: 0.8, rz: 0.8 }) },
  S: block(0.5, T.BH_BOAT, T.BH_BOATTOP),
  B: ALTAR,
  e: offen(erde, { riserTex: schaedel }),
  '.': offen(grund),
  ':': offen(T.BH_RUNE),
  '^': treppe(0, -1, T.BH_STEP, T.BH_RISER),
  v: treppe(0, 1, T.BH_STEP, T.BH_RISER),
  '<': treppe(-1, 0, T.BH_STEP, T.BH_RISER),
  '>': treppe(1, 0, T.BH_STEP, T.BH_RISER),
};

const MOND: RGB = [0.5, 0.72, 1];
/** So hoch liegt der Absatz */
const UP = 0.5;

export const GRUBE: Bau = {
  map: MAP,
  hoehe: (c) => ('#VeUKS'.includes(c) ? 2 : 0),
  cells,
  richte: (w) => {
    const fern = { far: true };
    w.lampe('crystal', C, 13, 0.72, 0.78, 9, VIOLET);

    // ---- das Tor: über der Inschrift der Gehörnte, daneben Fackeln und zwei, die es nicht glauben wollten
    w.wand('hschaedel', C, UP + 3.05, 1.06, 104, SOUTH, { ...fern, glow: 0.1 });
    for (const s of [-1, 1]) {
      const m = (x: number): number => C + s * (C - x);
      const innen = s < 0 ? EAST : WEST;
      w.fackel(m(10.5), 1, 0, 1, 'o', 1.15);
      w.put('bh_pyramide', m(9.6), 2.7, 74, brennt(s));
      w.schein(m(9.8), 3.2, 1.3, 7, KERZE, 1.1);
      w.wand('hgerippe', m(9.5), UP + 1.2, 2.05, 28, SOUTH);
      // ---- auf den Türmen brennt es, und ringsum hängt, wen die Grube nicht mehr fasste
      for (const z of [4, 21]) {
        w.hoch('bh_lichtb', m(8.5), UP + 3, z + 0.5, 54, { ...brennt(z + s), ...fern });
        w.schein(m(8.5), z + (z < 9 ? 1.4 : -0.4), 2.7, 7, KERZE, 1);
      }
      w.hoch('hkaefig', m(5.2), UP + 5.4, 7, 26, { hang: true, ...fern });
      w.hoch('hkette', m(5.2), UP + 7.2, 7, 8, { hang: true, ...fern });
      w.fackel(m(2), 12.5, -s, 0, 'c', 1.2);
      w.fackel(m(4), 19.5, -s, 0, 'c', 1.2);
      w.fackel(m(4), 6.4, -s, 0, 'c', 1.2);
      w.wand('bh_girlande4', m(2.04), UP + 2.95, 13, 128, innen, { ...fern, hang: true });
      w.put('bh_haufen0', m(3.4), 11, 50);
      w.put('bh_haufen1', m(8.4), 22.4, 50);
    }
    w.wand('bh_girlande4', C, UP + 2.95, 23.96, 128, NORTH, { ...fern, hang: true });

    // ---- die Grube: wer zuletzt hinabfiel, liegt noch da
    w.put('hleiche0', 9.4, 9.2, 42);
    w.put('hleiche2', 16.6, 8.2, 44);
    w.put('hleiche0', 17.2, 17, 42);
    w.put('hrest0', 8.6, 15.8, 40);
    w.put('hrest1', 11.4, 17.6, 40);
    w.put('hhand0', 15.8, 7.4, 17);
    w.put('hhand1', 9.2, 17.2, 17);
    w.put('hhand0', 18.4, 10.6, 17);
    w.put('hgalgen', 5.6, 17.6, 84, fern);
    w.put('hrad', 20.6, 7.4, 52, fern);
    w.put('bh_grab2', 7.6, 3.9, 34);
    w.put('bh_grab0', 18.6, 3.8, 34);
    w.put('hkreuz', 3.6, 15.4, 46);
    kerzen(w, 'c', 21.5, 9.5);
    kerzen(w, 'a', 4.5, 16.5);
    w.schein(21.4, 10.4, 1.2, 5, KERZE, 0.8);
    for (const [x, z] of [[8.2, 11], [17.6, 15]]) w.dunst('mist', x, z);

    // ---- hier fällt Regen herein: Moos am Fuß der Wand, eine Ranke, die es fast hinauf geschafft hat; Wurzeln drängen aus den Gräbern
    klettert(w, 'moos1', 2, 10.2, EAST);
    kriecht(w, 'polster1', 2, 10, EAST);
    klettert(w, 'ranke1', 24, 15.6, WEST, 1.15);
    kriecht(w, 'kriech1', 24, 15.4, WEST);
    klettert(w, 'moos0', 24, 10, WEST);
    klettert(w, 'ranke0', 10.2, 24, NORTH);
    klettert(w, 'moos2', 15.9, 24, NORTH);
    haengt(w, 'wurzel0', 20, UP, 10.9, WEST, 0.9);
    haengt(w, 'wurzel1', 24, UP + 2, 10, WEST);

    // ---- festes Licht: der Mond steht genau über dem Schacht, das Tor leuchtet von unten
    w.strahl(C, 11, 15, 16, MOND, 2.3, [0, -1, -0.12], 0.7);
    w.strahl(C, 0.9, 5.4, 12, KERZE, 2.2, [0, 0.7, -1], 0.8);
    for (const s of [-1, 1]) {
      w.strahl(C + s * 5, 8, 12, 15, MOND, 0.8, [s * 0.9, -0.5, -0.5], 0.9);
      w.strahl(C + s * 8, 0.8, 13, 9, KNOCHEN, 0.7, [s, 0.7, 0], 1);
    }
  },
};
