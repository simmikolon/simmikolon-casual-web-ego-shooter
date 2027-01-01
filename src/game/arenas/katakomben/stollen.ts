// Die Stollen der Katakomben: von Ort zu Ort drei Treppen hinab. Hier wird nicht gekämpft.
import { T } from '../../../art/tiles/ids';
import type { CellType } from '../../arena';
import { AMBER, CYAN, GHOST, VIOLET } from '../common';
import { GLUT } from '../level/farben';
import { mauer, offen, treppe } from '../level/stein';
import { type Bau, EAST, SOUTH, WEST, type Werk } from '../level/werk';
import { haengt, klettert } from './bewuchs';
import { graeber, kerzen, nischen, schaedel } from './gebein';

const DECKE = 2.5;
/** So viel tiefer (Viertelschritte) kommt man unten an */
export const TIEFE = 6;
const dach = { ceil: DECKE, ceilTex: T.BH_VAULT };
const hinab = (dx: number, dz: number): CellType => treppe(dx, dz, T.BH_STEP, T.BH_RISER, dach);
const ZELLEN: Record<string, CellType> = {
  '#': mauer(5, (k) => (x, z) => (k ? nischen(x, z, k) : schaedel(x, z))),
  n: offen(graeber(0.16), dach),
  // am Fuß der Treppen steht das Wasser, das mit herabkam: bis an die Schwelle des Gitters
  p: offen(T.BH_WET0 + 15, dach),
  // (eine Treppe zeigt dorthin, wo es hinaufgeht: woher man kommt)
  s: hinab(0, 1),
  w: hinab(-1, 0),
  o: hinab(0, -1),
};
const NORD = [0, 0, 2, 4, 6],
  SUED = [6, 4, 2, 0, 0];

/** Nach Norden hinab, so breit wie die beiden Gitter an seinen Enden */
const nach_norden = (breit: number, richte: (w: Werk) => void): Bau => ({
  map: ['p', 's', 's', 's', 'n'].map((c) => '##' + c.repeat(breit) + '##'),
  hoehe: (_c, _x, z) => NORD[z],
  cells: ZELLEN,
  richte,
});
const nach_sueden = (richte: (w: Werk) => void): Bau => ({
  map: ['n', 'o', 'o', 'o', 'p'].map((c) => '##' + c + c + '##'),
  hoehe: (_c, _x, z) => SUED[z],
  cells: ZELLEN,
  richte,
});
const nach_osten = (richte: (w: Werk) => void): Bau => ({
  map: ['#####', '#####', 'nwwwp', 'nwwwp', '#####', '#####'],
  hoehe: (_c, x) => SUED[x],
  cells: ZELLEN,
  richte,
});

/** Grube → Grabgänge: vier breit, hinter der Inschrift */
export const EINSTIEG = nach_norden(4, (w) => {
  w.fackel(2, 1.5, 1, 0, 'o', 1.1);
  w.fackel(6, 3.5, -1, 0, 'o', 1.1);
  w.put('hleiche1', 5.5, 0.5, 34);
  klettert(w, 'moos0', 2, 3.9, EAST);
  klettert(w, 'moos1', 6, 0.95, WEST);
});
/** Grabgänge → Beinbaum */
export const WURZELGANG = nach_norden(2, (w) => {
  w.fackel(2, 2.5, 1, 0, 'g', 1.1);
  kerzen(w, 'a', 3.6, 0.4);
  // (durch diese Decke greift schon der Baum, zu dem es geht)
  haengt(w, 'wurzel0', 4, 2.5, 0.9, WEST);
  klettert(w, 'ranke0', 4, 3.1, WEST, 0.9);
  klettert(w, 'moos2', 2, 0.9, EAST);
});
/** Beinbaum → Zisterne */
export const RINNE = nach_osten((w) => {
  w.schein(2.5, 3, 1.5, 6.5, CYAN, 1);
  w.hoch('hseele', 2.5, 2.4, 2.2, 12, { frames: 2, rate: 4, glow: 0.7 });
  w.dunst('drip', 3.5, 3.4, { rate: 0.9 }, 2.4);
  klettert(w, 'moos1', 3.9, 2, SOUTH);
});
/** Zisterne → die Lichtlosen: das letzte Licht */
export const SCHWELLE = nach_sueden((w) => {
  w.fackel(2, 1.5, 1, 0, 'v', 1.1);
  w.put('hleiche0', 3.4, 4.4, 42);
  klettert(w, 'sporen0', 4, 3.9, WEST, 0.9);
});
/** ... und hinaus zum Riesen */
export const ATEMSPALT = nach_sueden((w) => {
  w.schein(3, 2.6, 1, 7, GHOST, 0.5);
  kerzen(w, 'c', 2.6, 4.4);
  klettert(w, 'sporen1', 2, 1.2, EAST, 0.9);
  haengt(w, 'wurzel0', 4, 2.5, 4.1, WEST);
});
/** Riesengrab → Aschekammer */
export const SCHLACKE = nach_osten((w) => {
  w.fackel(2.5, 2, 0, 1, 'o', 1.1);
  w.schein(4, 3, 1.2, 6, GLUT, 1);
  w.put('kr_asche0', 4.4, 3.5, 40);
});
/** Aschekammer → Abgrund: hier hören die Mauern auf */
export const BRUCH = nach_norden(2, (w) => {
  w.schein(3, 0.6, 1.4, 7, VIOLET, 1.2);
  w.schein(3, 4, 1.3, 5, AMBER, 0.8);
  w.hoch('hkette', 2.5, 3.9, 2.5, 8, { hang: true });
});
