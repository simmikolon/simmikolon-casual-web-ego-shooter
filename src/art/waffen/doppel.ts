// Was Waffen gemeinsam haben, die es für jede Hand gibt: wie aus den Bewegungen der rechten die der linken werden – und was man
// von einer wissen muss, um mit ihr zu schießen und sie ins Bild zu setzen (Platz).
//
// Die Linke ist kein Spiegelbild: Man sieht ihre andere Seite mit dem Auswurf, und am Arm sitzt die Uhr. Gespiegelt sind nur
// die Bewegungen; so wandert alles mit, wenn sich an denen der rechten etwas ändert.
import { rot, type V3 } from '../puppe';
import { at, bild, type Ort } from './bank';
import { type Ablauf, type Handwaffe, haltung, type Marke } from './waffe';

/** 1 = rechts, −1 = links */
export type Seite = 1 | -1;

/** Wo eine Waffe ist, wie sie gedreht ist, und der Ellbogen des Arms, der sie hält */
interface Gehalten {
  p: V3;
  r: V3;
  el: V3;
}

const quer = ([x, y, z]: V3): V3 => [-x, y, z];
/** (seitlich und Rollen kehren sich um, Nicken bleibt) */
const dreh = ([x, y, z]: V3): V3 => [-x, y, -z];
const um = (s: Marke<V3>[], f: (v: V3) => V3): Marke<V3>[] => s.map(([t, v, weg]) => [t, f(v), weg]);

/** Dieselbe Haltung auf der anderen Seite */
export const gegenueber = <H extends Gehalten>(h: H): H => ({ ...h, p: quer(h.p), r: dreh(h.r), el: quer(h.el) });

/** Dieselben Bewegungen auf der anderen Seite */
export function gespiegelt<H extends Gehalten, Z extends string>(alle: Record<Z, Ablauf<H>>): Record<Z, Ablauf<H>> {
  const eine = (a: Ablauf<H>): Ablauf<H> => {
    const { p, r, el } = a.spuren as Ablauf<Gehalten>['spuren'];
    const neu: Ablauf<Gehalten>['spuren'] = {};
    if (p) neu.p = um(p, quer);
    if (r) neu.r = um(r, dreh);
    if (el) neu.el = um(el, quer);
    return { ...a, spuren: { ...a.spuren, ...neu } };
  };
  return Object.fromEntries(Object.entries<Ablauf<H>>(alle).map(([zug, a]) => [zug, eine(a)])) as Record<Z, Ablauf<H>>;
}

export const ortVon = (h: { p: V3; r: V3 }): Ort => ({ m: rot(...h.r), o: h.p });

/** Eine Waffe an ihrem Platz: `vorn` und `auswurf` in ihrem eigenen Raum, `wann` (s nach dem Schuss) die Hülse springt */
export function platz<H extends Gehalten, Z extends string>(art: Handwaffe<H, Z | 'schuss'>, vorn: V3, auswurf: V3, wann: number) {
  const mitte = (h: H): number[] => bild(at(ortVon(h), vorn));
  return {
    art,
    /** Wo in Ruhe die Mündung ist: im Bild, ab der Mitte */
    muendung: mitte(art.ruhe),
    /** ... und wo in einem Bild einer Bewegung */
    muendungIm: (z: Z | 'schuss', i: number): number[] => mitte(haltung(art.ruhe, art.ablauf[z], art.ablauf[z].bilder[i])),
    /** Von hier springt die Hülse (Raum der Kamera, cm) */
    auswurf: at(ortVon(haltung(art.ruhe, art.ablauf.schuss, wann)), auswurf),
  };
}
