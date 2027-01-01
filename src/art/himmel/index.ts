// Der gemalte Himmel einer Karte. Alles liegt in einem einzigen Bild, das der Shader (gfx/himmel) Punkt für Punkt abliest – Farben stehen
// keine darin, nur Helligkeiten und Dichten: gefärbt wird mit der Farbstimmung der Karte, darum wirken Blutmond und Finsternis von selbst.
//
// Neue Karte: ein Ordner wie kloster/, hier ihr Maler, in gfx/himmel ihr Shader, und ihr Name in `ArenaDef.himmel`.
import type { Flaeche } from './feld';
import { kloster } from './kloster';
import { stadt } from './hochhaus';
import { krypta } from './krypta';
import { rabenstein } from './rabenstein';
import { sonnengrab } from './sonnengrab';

const MALER = { kloster: () => kloster(), krypta, rabenstein, sonnengrab, stadt };
export type Himmelsname = keyof typeof MALER;

export interface Himmelsbild extends Flaeche {
  name: Himmelsname;
}

const fertig = new Map<Himmelsname, Himmelsbild>();
/** Das Bild zu diesem Namen; gemalt wird es nur einmal. */
export function himmelsbild(name: Himmelsname): Himmelsbild {
  let b = fertig.get(name);
  if (!b) fertig.set(name, (b = { name, ...MALER[name]() }));
  return b;
}
