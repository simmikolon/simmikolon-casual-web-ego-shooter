// Woraus die Katakomben gebaut sind: Schädelmauern, Grabnischen, Platten. Die meisten ihrer Orte teilen sich das.
import { T } from '../../../art/tiles/ids';
import type { PropDef } from '../../arena-def';
import { h2 } from '../../arena';
import { KERZE } from '../level/farben';
import { streu } from '../level/stein';
import type { Werk } from '../level/werk';

export const platten = (x: number, z: number): number => T.BH_FLAG0 + Math.floor(h2(x + 5, z + 11) * 4);
/** Platten, hier und da ein Grab (`k` = Anteil) */
export const graeber =
  (k: number) =>
  (x: number, z: number): number =>
    h2(x * 3 + 7, z * 5 + 1) < k ? T.BH_GRAVE0 + Math.floor(h2(x, z + 3) * 3) : platten(x, z);
export const erde = (x: number, z: number): number => {
  const r = h2(x + 3, z + 17);
  return T.BH_EARTH0 + (r < 0.16 ? 0 : r < 0.6 ? 1 : 2);
};
export const schaedel = (x: number, z: number, k = 0): number => T.BH_SKULLS0 + (Math.floor(streu(x, z, k) * 30) % 3);
export const nischen = (x: number, z: number, k = 0): number => (streu(x, z, k) < 0.5 ? T.BH_LOCULI : T.BH_LOCULI2);
export const knochen = (x: number, z: number, k = 0): number => T.BH_SHINS0 + (streu(x, z, k) < 0.3 ? 2 : 0);

/** Blanker Schiefer wie im Chor des Beinhauses: Er liegt um jeden Altar, und in ihm steht der Raum auf dem Kopf */
export const schiefer = (x: number, z: number): number => ((x + z) & 1 || streu(x, z) < 0.7 ? T.BH_CHOIR : T.BH_CHOIR2);

/** Eine Pfütze: Mitte und Halbmesser */
export type Lache = [x: number, z: number, rx: number, rz: number];
/** Steht hier Wasser? */
export const nass =
  (lachen: Lache[]) =>
  (x: number, z: number): boolean =>
    lachen.some(([px, pz, rx, rz]) => ((x - px) / rx) ** 2 + ((z - pz) / rz) ** 2 < 1);
/** Platte mit Wasser: je Ecke, an der es steht, ein Bit */
const pfuetze = (steht: (x: number, z: number) => boolean, x: number, z: number): number =>
  (steht(x, z) ? 1 : 0) | (steht(x + 1, z) ? 2 : 0) | (steht(x, z + 1) ? 4 : 0) | (steht(x + 1, z + 1) ? 8 : 0);
/** Boden, auf dem das Wasser steht, das von den Gewölben tropft; sonst `trocken` */
export const feucht = (steht: (x: number, z: number) => boolean, trocken: (x: number, z: number) => number) => (x: number, z: number): number => {
  const ecken = pfuetze(steht, x, z);
  return ecken ? T.BH_WET0 + ecken : trocken(x, z);
};

/** Kerzen auf Schädeln: drei Bilder, gedämpft – so dicht an ihrem eigenen Licht blichen sie sonst aus */
export const brennt = (phase: number): Partial<PropDef> => ({ frames: 3, rate: 7, phase, tint: [0.7, 0.65, 0.58] });

/** Kerzengruppe (a = eine, b = viele, c = drei); mit `k` wirft sie Licht */
export const kerzen = (w: Werk, art: 'a' | 'b' | 'c', x: number, z: number, k = 0, radius = 5.8): void => {
  w.put('bh_licht' + art, x, z, art === 'a' ? 22 : 54, brennt(x * 3.1 + z));
  if (k) w.schein(x, z, 1, radius, KERZE, k);
};
