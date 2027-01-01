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
import { tiefsee } from './tiefsee';

/** Der Blick aus dem Corvin Tower, je Etage aus ihrer Höhe (Meter) */
const HOEHEN = {
  stadt_lobby: () => stadt(2.1),
  stadt_04: () => stadt(15),
  stadt_08: () => stadt(28),
  stadt_11: () => stadt(37),
  stadt_17: () => stadt(56),
  stadt_21: () => stadt(70),
  stadt_25: () => stadt(84),
  stadt_30: () => stadt(102),
  stadt_34: () => stadt(118),
  stadt_dach: () => stadt(136),
};
const MALER = { kloster: () => kloster(), krypta, rabenstein, sonnengrab, tiefsee, ...HOEHEN };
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
