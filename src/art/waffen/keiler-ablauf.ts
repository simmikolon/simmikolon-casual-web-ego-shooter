// Die Bewegungen der Flinte: ziehen und durchladen, schießen und repetieren, Patrone für Patrone nachschieben, zuschlagen,
// weglegen. Ihre Teile stehen in keiler.ts.
//
// Zeiten in Sekunden, Orte in cm im Raum der Kamera (x rechts, y oben, z nach vorn); lp im Raum der Waffe. Drehung:
// [seitlich (− = Mündung nach links), Nicken (− = Mündung nach oben), Rollen].
import type { V3 } from '../puppe';
import { rot } from '../puppe';
import { at, Bank, bild, hang, zielen, type Bild, type Ort } from './bank';
import { Fleisch } from './fleisch';
import { arm } from './hand';
import { AUSWURF, flinte, linkeAmSchaft, linkeAnPatrone, MUENDUNG, patrone, rechte } from './keiler';
import { type Ablauf, Handwaffe, haltung, takt } from './waffe';

export interface Haltung {
  /** Waffe: Ort und Drehung; der Ellbogen des Arms, der sie hält */
  p: V3;
  r: V3;
  el: V3;
  /** Vorderschaft: 0 = vorn … 1 = hinten */
  schaft: number;
  abzug: number;
  /** Patronen im Halter am Kasten */
  halter: number;
  /** Linke Hand: 0 = nicht im Bild, 1 = am Vorderschaft, 2 = hat eine Patrone, 3 = leer unterwegs */
  links: number;
  lp: V3;
  lr: V3;
  ll: V3;
  /** 0..1: der Daumen schiebt die Patrone hinein */
  schiebt: number;
  /** 0..1: Mündungsfeuer beleuchtet Waffe und Hände */
  glut: number;
}

const P: V3 = [18.5, -11.5, 34];
/** Gedreht wird sie nicht von Hand: alle ihre Kanten laufen aufs Fadenkreuz zu */
const R = zielen(P, [0, MUENDUNG[1], 0], 4);
const EL: V3 = [22, -56, 14];
const LL: V3 = [8, -52, 44];
/** Ruhelage, um so viel verschoben oder gedreht */
const neben = (v: V3, x: number, y: number, z: number): V3 => [v[0] + x, v[1] + y, v[2] + z];

export const RUHE: Haltung = { p: P, r: R, el: EL, schaft: 0, abzug: 0, halter: 4, links: 1, lp: [0, 0, 0], lr: [0, 0, 0], ll: LL, schiebt: 0, glut: 0 };

export const ortVon = (h: Haltung): Ort => ({ m: rot(...h.r), o: h.p });

export function zeichne(h: Haltung): Bild {
  const b = new Bank();
  const q = ortVon(h);
  if (h.glut > 0) b.schein = { at: at(q, [MUENDUNG[0], MUENDUNG[1] + 2, MUENDUNG[2] + 4]), r: 34 * h.glut };
  flinte(b, q, h);
  const re = new Fleisch();
  arm(re, rechte(re, q, h.abzug), h.el);
  b.fleisch(re, 100);
  if (h.links > 0) {
    const l = hang(q, h.lp, rot(...h.lr));
    if (h.links === 2) patrone(b, l, 40, 1.3, 7);
    const li = new Fleisch();
    arm(li, h.links === 1 ? linkeAmSchaft(li, q, h.schaft) : linkeAnPatrone(li, l, h.schiebt), h.ll, true);
    b.fleisch(li, 120);
  }
  return b.zeichne();
}

/** Zum Repetieren kippt sie nach links: man sieht, wie der Schaft läuft und rechts die Hülse herausspringt */
const RP: V3 = neben(P, -1.2, 4.4, 6);
const RR: V3 = neben(R, -15, -10, -16);
/** Beim Laden liegt sie quer vor der Brust, der Bauch mit der Ladeöffnung nach links gedreht */
const LP: V3 = [13, 0, 45];
const LR: V3 = [-36, -24, -46];
const LEL: V3 = [27, -44, 24];
/** Von dort unten holt die Linke jede Patrone */
const TASCHE: V3 = [-19, -27, -8];
const TASCHE_LL: V3 = [-20, -46, 22];

const SCHUSS: Ablauf<Haltung> = {
  bilder: [0, 0.035, 0.07, 0.11, 0.155, 0.2, 0.235, 0.27, 0.305, 0.34, 0.375, 0.41, 0.45, 0.5, 0.56, 0.62],
  ende: 0.68,
  spuren: {
    p: [[0, neben(P, 0.1, 0, -1), 'ab'], [0.035, neben(P, 0.9, 1.6, -6), 'ab'], [0.075, neben(P, 1.2, 2.8, -7)], [0.16, neben(P, 0.2, 1.8, -2)], [0.23, RP], [0.29, neben(RP, 0.3, -0.5, -2.2)], [0.34, neben(RP, 0.3, -0.5, -2.2), 'an'], [0.41, neben(RP, -0.2, 0.2, 1.4)], [0.62, P]],
    r: [[0, neben(R, 0, -2, 0), 'ab'], [0.035, neben(R, 2, -9, 1), 'ab'], [0.075, neben(R, 3, -15, 2)], [0.16, neben(R, 0, -9, -3)], [0.23, RR], [0.29, neben(RR, 0, -3, -2)], [0.34, neben(RR, 0, -3, -2)], [0.41, neben(RR, 0, 2, 0)], [0.62, R]],
    el: [[0, EL], [0.075, neben(EL, 1, 1, -4)], [0.3, neben(EL, 2, 2, 0)], [0.6, EL]],
    schaft: [[0, 0], [0.2, 0, 'an'], [0.29, 1, 'halt'], [0.34, 1, 'an'], [0.41, 0]],
    abzug: [[0, 1], [0.11, 1], [0.2, 0]],
    glut: [[0, 1, 'halt'], [0.034, 0.6, 'halt'], [0.069, 0]],
  },
};

/** Von unten herauf (0) – und wieder hinunter (1) */
const UNTEN: V3 = [25, -46, 32];
const UNTEN_R: V3 = neben(R, -18, 30, 20);

/** Die Linke lässt die letzte Patrone los und greift wieder an den Vorderschaft */
const greift: Ablauf<Haltung>['spuren'] = {
  links: [[0, 3, 'halt'], [0.09, 0, 'halt'], [0.13, 1, 'halt']],
  lp: [[0, [-3, -9, 5], 'an'], [0.1, TASCHE]],
  lr: [[0, [0, 0, 0]], [0.1, [16, 14, 16]]],
  ll: [[0, TASCHE_LL, 'halt'], [0.1, neben(LL, -12, -6, -6), 'ab'], [0.28, LL]],
  schiebt: [[0, 1], [0.1, 0]],
};

const ABLAUF = {
  ruhe: { bilder: [0], ende: 0.1, spuren: {} },
  /** zum ersten Mal in der Hand: hoch damit und durchladen */
  ziehen: {
    bilder: [...takt(0, 0.24, 6), 0.24, 0.28, 0.31, 0.34, 0.38, 0.41, 0.44, 0.48, 0.54, 0.6, 0.66],
    ende: 0.72,
    spuren: {
      p: [[0, UNTEN, 'ab'], [0.24, neben(RP, -1.4, 3, 2)], [0.33, neben(RP, -1, 2.4, -0.6)], [0.39, neben(RP, -1, 2.4, -0.6), 'an'], [0.45, neben(RP, -1.4, 3, 3)], [0.68, P]],
      r: [[0, UNTEN_R, 'ab'], [0.24, neben(RR, -4, -5, -4)], [0.39, neben(RR, -4, -8, -6)], [0.45, neben(RR, -4, -3, -4)], [0.68, R]],
      el: [[0, neben(EL, 5, -6, 0)], [0.24, neben(EL, 2, 4, 2)], [0.68, EL]],
      ll: [[0, neben(LL, 0, -10, 0)], [0.24, LL]],
      schaft: [[0, 0], [0.26, 0, 'an'], [0.33, 1, 'halt'], [0.39, 1, 'an'], [0.45, 0]],
    },
  },
  /** gewechselt: sie ist schon durchgeladen */
  her: {
    bilder: takt(0, 0.24, 7),
    ende: 0.26,
    spuren: { p: [[0, UNTEN, 'ab'], [0.17, neben(P, -0.8, 1.6, 1)], [0.25, P]], r: [[0, UNTEN_R, 'ab'], [0.17, neben(R, -2, -4, -4)], [0.25, R]], el: [[0, neben(EL, 5, -6, 0)], [0.2, EL]] },
  },
  weg: {
    bilder: takt(0, 0.16, 5),
    ende: 0.16,
    spuren: { p: [[0, P, 'an'], [0.16, UNTEN]], r: [[0, R, 'an'], [0.16, UNTEN_R]], el: [[0, EL], [0.16, neben(EL, 5, -6, 0)]] },
  },
  schuss: SCHUSS,
  /** leer: der Abzug klickt nur */
  klick: {
    bilder: [0, 0.05, 0.11],
    ende: 0.2,
    spuren: { abzug: [[0, 1], [0.05, 1], [0.12, 0]], p: [[0, neben(P, 0, -0.5, -0.4)], [0.05, neben(P, 0.2, -0.9, -0.6)], [0.14, P]], r: [[0, neben(R, 0, 1.5, 0)], [0.14, R]] },
  },
  /** Ausholen, dann mit der ganzen Flinte quer durchs Bild */
  hieb: {
    bilder: [0, 0.04, 0.08, 0.12, 0.155, 0.19, 0.22, 0.26, 0.31, 0.37, 0.44, 0.5],
    ende: 0.56,
    spuren: {
      p: [[0, P], [0.12, neben(P, 5, 6, -4), 'an'], [0.19, [9, -4, 46], 'gleich'], [0.24, [1, -9, 50], 'ab'], [0.3, [-1, -11, 49]], [0.54, P]],
      r: [[0, R], [0.12, neben(R, 14, -26, 14), 'an'], [0.19, [-48, -18, -14], 'gleich'], [0.24, [-72, -4, -26], 'ab'], [0.3, [-77, 0, -28]], [0.54, R]],
      el: [[0, EL], [0.12, neben(EL, 8, 10, -4)], [0.24, neben(EL, 3, 10, 6)], [0.54, EL]],
      ll: [[0, LL], [0.24, [-22, -48, 40]], [0.54, LL]],
    },
  },
  /** Laden, 1: quer vor die Brust, die Linke lässt los und holt die erste Patrone */
  laden: {
    bilder: [0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.24],
    ende: 0.28,
    spuren: {
      p: [[0, P], [0.26, LP]],
      r: [[0, R], [0.26, LR]],
      el: [[0, EL], [0.26, LEL]],
      links: [[0, 1, 'halt'], [0.08, 3, 'halt'], [0.2, 0, 'halt']],
      lp: [[0.08, [-3, -10, 18], 'an'], [0.2, TASCHE]],
      lr: [[0.08, [0, 0, 0]], [0.2, [16, 14, 16]]],
      ll: [[0, LL], [0.07, LL, 'halt'], [0.08, TASCHE_LL]],
    },
  },
  /** 2: eine Patrone hinein – so oft, wie es braucht */
  patrone: {
    bilder: [0, 0.035, 0.07, 0.1, 0.13, 0.16, 0.19, 0.22, 0.25, 0.275],
    ende: 0.3,
    spuren: {
      p: [[0, LP], [0.13, neben(LP, -0.2, -0.4, 0), 'an'], [0.19, neben(LP, 0.5, 0.9, 0.8)], [0.3, LP]],
      r: [[0, LR], [0.13, LR, 'an'], [0.19, neben(LR, 2, -2, 3)], [0.3, LR]],
      el: [[0, LEL]],
      links: [[0, 2, 'halt'], [0.195, 3, 'halt']],
      lp: [[0, TASCHE, 'ab'], [0.1, [-0.6, -7.6, 0.4]], [0.135, [0, -5.8, 2.4], 'an'], [0.19, [0, -4.4, 8]], [0.215, [-0.4, -5.6, 7], 'an'], [0.3, TASCHE]],
      lr: [[0, [16, 14, 16]], [0.1, [0, -12, 0]], [0.135, [0, -8, 0]], [0.19, [0, 0, 0]], [0.215, [0, 0, 0]], [0.3, [16, 14, 16]]],
      ll: [[0, TASCHE_LL]],
      schiebt: [[0, 0], [0.11, 0], [0.19, 1], [0.215, 1], [0.3, 0]],
    },
  },
  /** 3: zurück an die Schulter … */
  fertig: {
    bilder: takt(0, 0.28, 7),
    ende: 0.3,
    spuren: { ...greift, p: [[0, LP], [0.28, P]], r: [[0, LR], [0.28, R]], el: [[0, LEL], [0.28, EL]] },
  },
  /** … und durchladen, wenn auch der Lauf leer war */
  fertigLeer: {
    bilder: [0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.25, 0.28, 0.31, 0.35, 0.39, 0.42, 0.46, 0.52, 0.58, 0.64],
    ende: 0.68,
    spuren: {
      ...greift,
      p: [[0, LP], [0.22, neben(RP, -1.4, 3, 2)], [0.31, neben(RP, -1, 2.4, -0.6)], [0.36, neben(RP, -1, 2.4, -0.6), 'an'], [0.42, neben(RP, -1.4, 3, 3)], [0.65, P]],
      r: [[0, LR], [0.22, neben(RR, -4, -5, -4)], [0.36, neben(RR, -4, -8, -6)], [0.42, neben(RR, -4, -3, -4)], [0.65, R]],
      el: [[0, LEL], [0.22, neben(EL, 2, 4, 2)], [0.65, EL]],
      schaft: [[0, 0], [0.23, 0, 'an'], [0.31, 1, 'halt'], [0.36, 1, 'an'], [0.42, 0]],
    },
  },
} satisfies Record<string, Ablauf<Haltung>>;

export type Zug = keyof typeof ABLAUF;
export const KEILER = new Handwaffe<Haltung, Zug>('keiler', RUHE, ABLAUF as Record<Zug, Ablauf<Haltung>>, zeichne);
/** Dieselbe, wenn der Vorrat zu Ende ist: auch im Halter am Kasten steckt nichts mehr */
export const KEILER_BLANK = new Handwaffe<Haltung, Zug>('keiler-blank', { ...RUHE, halter: 0 }, ABLAUF as Record<Zug, Ablauf<Haltung>>, zeichne);

const mitte = (h: Haltung): number[] => bild(at(ortVon(h), MUENDUNG));
/** Wo in Ruhe die Mündung ist (im Bild, ab der Mitte) – und wo in einem Bild einer Bewegung */
export const MITTE = mitte(RUHE);
export const mitteIm = (z: Zug, i: number): number[] => mitte(haltung(RUHE, KEILER.ablauf[z], KEILER.ablauf[z].bilder[i]));
/** Wenn der Vorderschaft hinten ankommt, springt die Hülse: von hier (Raum der Kamera, cm) */
export const AUSWURF_ZEIT = 0.28;
export const AUSWURF_ORT = at(ortVon(haltung(RUHE, KEILER.ablauf.schuss, AUSWURF_ZEIT)), AUSWURF);
