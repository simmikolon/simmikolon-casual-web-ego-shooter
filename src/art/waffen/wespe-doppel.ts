// Die Maschinenpistole in jeder Hand: Die Linke stützt nicht mehr, sie hat ihre eigene. Deshalb ist auch die rechte hier neu
// gezeichnet: einhändig, ein Stück weiter außen, und es reißt sie höher. Magazin wechseln geht nur noch abgetaucht; dafür wirbeln
// beide um den Finger, wenn man sie bekommt – und wenn eine Welle geschafft ist.
import type { V3 } from '../puppe';
import { zielen } from './bank';
import { gegenueber, gespiegelt, platz, type Seite } from './doppel';
import { type Ablauf, Handwaffe } from './waffe';
import { AUSWURF, MUENDUNG } from './wespe';
import { einfach, type Haltung, neben, WESPE, zeichne, type Zug } from './wespe-ablauf';

const P: V3 = [20.5, -10.5, 38];
const R = zielen(P, [0, MUENDUNG[1], 0], 4);
const EL: V3 = [20, -60, 28];

/** Hier wirbelt sie: aufrecht vor der Schulter, die Seite zum Spieler */
const WP: V3 = [21.5, -5.5, 48];
const WR: V3 = [-34, -4, 4];
const WEL: V3 = [24, -50, 29];

/** Von a bis b (s) so oft um den Finger; die Hand öffnet sich dafür */
const wirbeln = (a: number, b: number, mal: number): Pick<Ablauf<Haltung>['spuren'], 'wirbel' | 'locker'> => ({
  wirbel: [[0, 0], [a, 0, 'gleich'], [b, -360 * mal, 'halt'], [b + 0.001, 0]],
  locker: [[0, 0], [a - 0.03, 0], [a + 0.03, 1], [b - 0.05, 1], [b + 0.03, 0]],
});

/**
 * Magazinwechsel ohne dritte Hand: Das alte fällt heraus, sie taucht ab, am Gürtel sitzt das neue – und mit Schwung wieder hoch.
 * War sie leer, ist der Verschluss noch offen, wenn sie hochkommt, und schnellt mit einem Ruck vor.
 */
const wechsel = (leer: boolean): Ablauf<Haltung> => ({
  bilder: [0, 0.045, 0.09, 0.135, 0.18, 0.225, 0.27, 0.315, 0.36, 0.4, 0.44, 0.48, 0.7, 0.74, 0.78, 0.82, 0.86, 0.9, 0.95, 1.01],
  ende: 1.08,
  spuren: {
    p: [[0, P], [0.15, [18, -2.5, 45]], [0.3, [18.4, -3, 45], 'an'], [0.5, [25, -44, 38], 'halt'], [0.66, [25, -44, 38], 'ab'], [0.83, [18.6, -5.5, 43]], [leer ? 0.88 : 0.86, [19.4, -7, 40.5]], [1.04, P]],
    r: [[0, R], [0.15, [-34, -22, 16]], [0.3, [-36, -18, 18], 'an'], [0.5, [-14, 26, 10], 'halt'], [0.66, [-24, 28, 14], 'ab'], [0.83, [-14, -13, 9]], [leer ? 0.88 : 0.86, [-9, -3, 3]], [1.04, R]],
    el: [[0, EL], [0.15, [25, -50, 28]], [0.5, [28, -72, 28], 'halt'], [0.66, [28, -72, 28]], [0.9, EL]],
    magazin: [[0, 0, 'halt'], [0.11, 0, 'an'], [0.37, 58, 'halt'], [0.38, -1, 'halt'], [0.6, 0, 'halt']],
    voll: [[0, leer ? 0 : 1, 'halt'], [0.5, 1, 'halt']],
    riegel: [[0, 0, 'halt'], [0.6, leer ? 1 : 0, 'halt'], [0.85, leer ? 1 : 0, 'gleich'], [0.875, 0]],
  },
});

const ABLAUF: Partial<Record<Zug, Ablauf<Haltung>>> = {
  ...einfach(P, R, EL, 1.5),
  /** Die zweite kommt: aus der Tasche herauf, einmal um den Finger, in den Anschlag */
  heben: {
    bilder: [0, 0.035, 0.07, 0.105, 0.14, 0.175, 0.21, 0.245, 0.28, 0.315, 0.35, 0.385, 0.42, 0.46, 0.5, 0.55, 0.6],
    ende: 0.66,
    spuren: {
      p: [[0, [25, -44, 38], 'ab'], [0.16, WP], [0.43, neben(WP, 0, 0.4, 0)], [0.5, neben(P, -0.6, 1.6, 2)], [0.64, P]],
      r: [[0, [-30, 26, 14], 'ab'], [0.16, WR], [0.43, WR], [0.5, neben(R, -3, -6, -2)], [0.64, R]],
      el: [[0, [27, -64, 28]], [0.16, WEL], [0.43, WEL], [0.64, EL]],
      ...wirbeln(0.12, 0.42, 1),
    },
  },
  /** ... und die erste macht Platz: Die Linke lässt vorn los und taucht ab, dann wirbelt auch sie */
  frei: {
    bilder: [0, 0.04, 0.08, 0.12, 0.155, 0.19, 0.225, 0.26, 0.295, 0.33, 0.365, 0.4, 0.435, 0.47, 0.51, 0.56, 0.61],
    ende: 0.68,
    spuren: {
      p: [[0, WESPE.ruhe.p], [0.17, WP], [0.45, neben(WP, 0, 0.4, 0)], [0.52, neben(P, -0.6, 1.6, 2)], [0.66, P]],
      r: [[0, WESPE.ruhe.r], [0.17, WR], [0.45, WR], [0.52, neben(R, -3, -6, -2)], [0.66, R]],
      el: [[0, WESPE.ruhe.el], [0.17, WEL], [0.45, WEL], [0.66, EL]],
      links: [[0, 1, 'halt'], [0.115, 0, 'halt']],
      lp: [[0, [0, 0, 0], 'an'], [0.12, [-9, -20, -6]]],
      lr: [[0, [0, 0, 0], 'an'], [0.12, [14, 16, 10]]],
      ...wirbeln(0.14, 0.44, 1),
    },
  },
  /** Alle liegen: zweimal um den Finger, und wieder in den Anschlag */
  kuer: {
    bilder: [0, 0.05, 0.1, 0.135, 0.17, 0.205, 0.24, 0.275, 0.31, 0.345, 0.38, 0.415, 0.45, 0.485, 0.52, 0.555, 0.59, 0.625, 0.66, 0.7, 0.75, 0.81, 0.87],
    ende: 0.94,
    spuren: {
      p: [[0, P], [0.15, WP], [0.4, neben(WP, 0, 1.2, 0)], [0.67, WP], [0.76, neben(P, -0.5, 1.4, 1.6)], [0.9, P]],
      r: [[0, R], [0.15, WR], [0.67, WR], [0.76, neben(R, -2, -5, -2)], [0.9, R]],
      el: [[0, EL], [0.15, WEL], [0.67, WEL], [0.9, EL]],
      ...wirbeln(0.12, 0.65, 2),
    },
  },
  wechsel: wechsel(false),
  wechselLeer: wechsel(true),
};
/** (was nur geht, wenn die andere Hand frei ist, fehlt hier) */
const alle = ABLAUF as Record<Zug, Ablauf<Haltung>>;
const { frei: _, ...links } = alle;

const RUHE: Haltung = { ...WESPE.ruhe, p: P, r: R, el: EL, links: 0 };
export const RECHTE = new Handwaffe<Haltung, Zug>('wespe-rechts', RUHE, alle, (h) => zeichne(h));
export const LINKE = new Handwaffe<Haltung, Zug>('wespe-links', gegenueber(RUHE), gespiegelt(links) as Record<Zug, Ablauf<Haltung>>, (h) => zeichne(h, -1));

// (die Hülse springt, wenn der Verschluss hinten ist)
const an = (art: typeof WESPE) => platz<Haltung, Zug>(art, MUENDUNG, AUSWURF, 0.03);
const BEIDE = an(WESPE);
const HAND: Record<Seite, typeof BEIDE> = { 1: an(RECHTE), [-1]: an(LINKE) };
/** Bild und Orte der Waffe in dieser Hand – `beide`: an ihr sind beide Hände, es ist die einzige */
export const griffVon = (seite: Seite, beide: boolean): typeof BEIDE => (beide ? BEIDE : HAND[seite]);
