// Die Pistole in jeder Hand: die zweite, für die linke – und was man von beiden wissen muss, um mit ihnen zu schießen und sie
// ins Bild zu setzen (HAND).
//
// Die Linke ist kein Spiegelbild: Man sieht ihre andere Seite mit dem Auswurf, und am Arm sitzt die Uhr. Gespiegelt sind nur
// die Bewegungen; so wandert alles mit, wenn sich an denen der rechten etwas ändert.
import type { V3 } from '../puppe';
import { AUSWURF, MUENDUNG } from './adler';
import { ADLER, AUSWURF_ZEIT, type Haltung, ortVon, RUHE, zeichne, type Zug } from './adler-ablauf';
import { at, bild } from './bank';
import { type Ablauf, Handwaffe, haltung, type Marke } from './waffe';

const quer = ([x, y, z]: V3): V3 => [-x, y, z];
/** (seitlich und Rollen kehren sich um, Nicken bleibt) */
const dreh = ([x, y, z]: V3): V3 => [-x, y, -z];
const um = (s: Marke<V3>[], f: (v: V3) => V3): Marke<V3>[] => s.map(([t, v, weg]) => [t, f(v), weg]);

/** Dieselbe Bewegung auf der anderen Seite */
function gespiegelt(a: Ablauf<Haltung>): Ablauf<Haltung> {
  const { p, r, el } = a.spuren;
  const spuren = { ...a.spuren };
  if (p) spuren.p = um(p, quer);
  if (r) spuren.r = um(r, dreh);
  if (el) spuren.el = um(el, quer);
  return { ...a, spuren };
}

/** Was nur geht, wenn die andere Hand frei ist, kann sie nicht */
const { ziehen: _z, laden: _l, ladenLeer: _ll, ...EINHAENDIG } = ADLER.ablauf;

export const LINKE = new Handwaffe<Haltung, Zug>(
  'adler-links',
  { ...RUHE, p: quer(RUHE.p), r: dreh(RUHE.r), el: quer(RUHE.el) },
  Object.fromEntries(Object.entries(EINHAENDIG).map(([zug, a]) => [zug, gespiegelt(a)])) as Record<Zug, Ablauf<Haltung>>,
  (h) => zeichne(h, -1),
);

/** 1 = rechts, −1 = links */
export type Seite = 1 | -1;

function hand(art: typeof ADLER) {
  const mitte = (h: Haltung): number[] => bild(at(ortVon(h), MUENDUNG));
  return {
    art,
    /** Wo in Ruhe die Mündung ist: im Bild, ab der Mitte */
    muendung: mitte(art.ruhe),
    /** ... und wo in einem Bild einer Bewegung */
    muendungIm: (z: Zug, i: number): number[] => mitte(haltung(art.ruhe, art.ablauf[z], art.ablauf[z].bilder[i])),
    /** Von hier springt die Hülse (Raum der Kamera, cm) */
    auswurf: at(ortVon(haltung(art.ruhe, art.ablauf.schuss, AUSWURF_ZEIT)), AUSWURF),
  };
}
export const HAND: Record<Seite, ReturnType<typeof hand>> = { 1: hand(ADLER), [-1]: hand(LINKE) };
