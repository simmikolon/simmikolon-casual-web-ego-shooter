// Die Bewegungen der Pistole: ziehen und durchladen, schießen, das Magazin wechseln. Ihre Teile stehen in adler.ts, die
// zweite für die linke Hand in adler-doppel.ts.
//
// Zeiten in Sekunden, Orte in cm im Raum der Kamera (x rechts, y oben, z nach vorn); lp und die Griffe der Linken im
// Raum der Waffe. Drehung: [seitlich (− = Mündung nach links), Nicken (− = Mündung nach oben), Rollen].
import type { V3 } from '../puppe';
import { rot } from '../puppe';
import { griff, linke, magazin, MUENDUNG, waffe } from './adler';
import { at, Bank, hang, zielen, type Bild, type Ort } from './bank';
import { Fleisch } from './fleisch';
import { arm } from './hand';
import { type Ablauf, Handwaffe, haltung, takt } from './waffe';

export interface Haltung {
  /** Waffe: Ort und Drehung; der Ellbogen des Arms, der sie hält */
  p: V3;
  r: V3;
  el: V3;
  schlitten: number;
  hahn: number;
  abzug: number;
  /** der Daumen drückt den Magazinhalter */
  daumen: number;
  /** Magazin im Griff: so weit ist es heraus; < 0 = keins */
  magazin: number;
  /** Linke Hand: 0 = nicht im Bild, 1 = hat ein Magazin, 2 = schiebt es hinein, 3 = am Schlitten */
  links: number;
  lp: V3;
  lr: V3;
  ll: V3;
  /** 0..1: die Finger öffnen sich, der Ballen drückt nach */
  flach: number;
  /** 0..1: Mündungsfeuer beleuchtet Waffe und Hand */
  glut: number;
}

const P: V3 = [20, -10.5, 40];
/** Gedreht wird sie nicht von Hand: alle ihre Kanten laufen aufs Fadenkreuz zu */
const R = zielen(P, [0, MUENDUNG[1], 0], 4);
const EL: V3 = [18, -60, 30];
/** Ruhelage, um so viel verschoben oder gedreht */
const neben = (v: V3, x: number, y: number, z: number): V3 => [v[0] + x, v[1] + y, v[2] + z];

export const RUHE: Haltung = { p: P, r: R, el: EL, schlitten: 0, hahn: 1, abzug: 0, daumen: 0, magazin: 0, links: 0, lp: [0, 0, 0], lr: [0, 0, 0], ll: [-22, -34, 16], flach: 0, glut: 0 };

export const ortVon = (h: Haltung): Ort => ({ m: rot(...h.r), o: h.p });

/** `seite`: 1 = in der rechten Hand, −1 = in der linken */
export function zeichne(h: Haltung, seite: 1 | -1 = 1): Bild {
  const b = new Bank(seite);
  const q = ortVon(h);
  if (h.glut > 0) b.schein = { at: at(q, [MUENDUNG[0], MUENDUNG[1] + 2, MUENDUNG[2] + 5]), r: 15 * h.glut };
  waffe(b, q, { schlitten: h.schlitten, hahn: h.hahn, abzug: h.abzug, magazin: h.magazin < 0 ? null : h.magazin });
  const re = new Fleisch();
  arm(re, griff(re, q, seite, h), h.el, seite < 0);
  b.fleisch(re, 100);
  if (h.links > 0) {
    const l = hang(q, h.lp, rot(...h.lr));
    if (h.links < 2) magazin(b, l, 0.01);
    const li = new Fleisch();
    arm(li, linke(li, l, h.links === 3 ? 'schlitten' : 'magazin', h.flach, h.schlitten), h.ll, true);
    b.fleisch(li, 120);
  }
  return b.zeichne();
}

/** Beim Laden: die Waffe steht aufrecht vor der Brust, der Griff schaut nach links */
const LP: V3 = [14, 0, 43];
const LR: V3 = [-38, -18, 12];
const LEL: V3 = [21, -48, 28];

/** Bis das neue Magazin sitzt, ist beides gleich – ob der Schlitten offen steht oder nicht */
const tausch = (offen: number, ende: number): Ablauf<Haltung>['spuren'] => ({
  p: [[0, P], [0.2, LP], [0.52, neben(LP, -0.3, -0.4, 0)], [0.6, neben(LP, -0.2, -1.3, 0), 'ab'], [0.66, neben(LP, 0.2, 1.3, -0.4)], [0.78, LP], [ende - 0.3, LP], [ende - 0.02, P]],
  r: [[0, R], [0.2, LR], [0.6, neben(LR, 1, 2, 0), 'ab'], [0.66, neben(LR, -1, -5, 1)], [0.78, LR], [ende - 0.3, LR], [ende - 0.02, R]],
  el: [[0, EL], [0.2, LEL], [ende - 0.3, LEL], [ende - 0.02, EL]],
  daumen: [[0.02, 0], [0.12, 1], [0.24, 1], [0.34, 0]],
  magazin: [[0, 0, 'halt'], [0.14, 0, 'an'], [0.42, 46, 'halt'], [0.43, -1, 'halt'], [0.62, 0, 'halt']],
  schlitten: [[0, offen]],
});

const ZIEHEN: Ablauf<Haltung> = {
  bilder: [...takt(0, 0.2, 5), 0.2, 0.25, 0.3, 0.35, 0.4, 0.44, 0.48, 0.52, 0.58, 0.64, 0.7, 0.76],
  ende: 0.8,
  spuren: {
    p: [[0, [25, -36, 38], 'ab'], [0.22, [15, -3.8, 43]], [0.42, [14.8, -4.1, 41.6]], [0.48, [15.4, -4.5, 43.5]], [0.6, [16.8, -6.5, 42]], [0.78, P]],
    r: [[0, [-52, 34, 30], 'ab'], [0.22, [-28, -10, 14]], [0.42, [-27, -11, 15]], [0.48, [-25, -7, 13]], [0.78, R]],
    el: [[0, [27, -60, 28]], [0.22, [21, -50, 29]], [0.78, EL]],
    links: [[0, 0, 'halt'], [0.1, 3, 'halt'], [0.66, 0, 'halt']],
    lp: [[0.1, [-15, -16, -6], 'ab'], [0.28, [0, 0, 0]], [0.45, [0, 0, 0], 'ab'], [0.52, [-1.5, 2.2, -5], 'gleich'], [0.66, [-14, -12, -16]]],
    lr: [[0.1, [30, 10, 30]], [0.28, [0, 0, 0]], [0.46, [0, 0, 0]], [0.66, [30, -10, 20]]],
    schlitten: [[0, 0], [0.3, 0, 'an'], [0.43, 1, 'halt'], [0.455, 1, 'gleich'], [0.47, 0]],
    hahn: [[0, 0], [0.3, 0, 'gleich'], [0.38, 1]],
  },
};

const SCHUSS: Ablauf<Haltung> = {
  bilder: [0, 0.035, 0.07, 0.105, 0.145, 0.19, 0.24, 0.3],
  ende: 0.34,
  spuren: {
    p: [[0, neben(P, 0.1, 0, -0.8), 'ab'], [0.035, neben(P, 0.6, 1, -4), 'ab'], [0.07, neben(P, 0.8, 1.8, -4.6)], [0.145, neben(P, 0.4, 1.2, -2.4)], [0.24, neben(P, 0, -0.3, 0)], [0.32, P]],
    r: [[0, neben(R, 0, -2, 0), 'ab'], [0.035, neben(R, 2, -11, 1), 'ab'], [0.075, neben(R, 3, -17, 2)], [0.145, neben(R, 2, -10, 1)], [0.24, neben(R, 0, 1.4, 0)], [0.32, R]],
    el: [[0, EL], [0.07, neben(EL, 1, 1, -3)], [0.3, EL]],
    schlitten: [[0, 0, 'gleich'], [0.03, 1], [0.075, 1, 'an'], [0.14, 0]],
    abzug: [[0, 1], [0.105, 1], [0.19, 0]],
    glut: [[0, 1, 'halt'], [0.034, 0.62, 'halt'], [0.069, 0]],
  },
};

/**
 * Mit einer Waffe in jeder Hand kann niemand ein Magazin holen. Also lässt jede ihres fallen, taucht unter das Bild, wird
 * dort auf das volle am Gürtel gestoßen und kommt geladen wieder hoch. `offen`: der Schlitten steht noch hinten.
 */
const wechsel = (offen: 0 | 1): Ablauf<Haltung> => ({
  bilder: [0, 0.045, 0.09, 0.135, 0.18, 0.225, 0.27, 0.315, 0.36, 0.4, 0.44, 0.48, 0.69, 0.73, 0.77, 0.81, 0.845, 0.88, 0.93, 0.99],
  ende: 1.06,
  spuren: {
    p: [[0, P], [0.16, [17, -3.5, 43]], [0.3, [17.4, -3.9, 43], 'an'], [0.5, [24, -40, 38], 'halt'], [0.66, [24, -40, 38], 'ab'], [0.84, [18.6, -7, 41]], [1.02, P]],
    r: [[0, R], [0.16, [-30, -20, 16]], [0.3, [-32, -17, 17], 'an'], [0.5, [-14, 24, 10], 'halt'], [0.66, [-20, 26, 14], 'ab'], [0.84, [-9, -7, 7]], [1.02, R]],
    el: [[0, EL], [0.16, [24, -50, 28]], [0.5, [27, -70, 28], 'halt'], [0.66, [27, -70, 28]], [0.9, EL]],
    daumen: [[0.02, 0], [0.1, 1], [0.2, 1], [0.3, 0]],
    magazin: [[0, 0, 'halt'], [0.11, 0, 'an'], [0.34, 40, 'halt'], [0.35, -1, 'halt'], [0.6, 0, 'halt']],
    schlitten: [[0, offen], [0.83, offen, 'gleich'], [0.855, 0]],
  },
});

const ABLAUF = {
  ruhe: { bilder: [0], ende: 0.1, spuren: {} },
  leer: { bilder: [0], ende: 0.1, spuren: { schlitten: [[0, 1]] } },
  ziehen: ZIEHEN,
  schuss: SCHUSS,
  /** der letzte Schuss: der Schlitten bleibt hinten stehen */
  letzter: { ...SCHUSS, bilder: SCHUSS.bilder, spuren: { ...SCHUSS.spuren, schlitten: [[0, 0, 'gleich'], [0.03, 1]] } },
  /** leer: der Abzug klickt nur */
  klick: {
    bilder: [0, 0.05, 0.11],
    ende: 0.2,
    spuren: { schlitten: [[0, 1]], abzug: [[0, 1], [0.05, 1], [0.12, 0]], p: [[0, neben(P, 0, -0.5, -0.4)], [0.05, neben(P, 0.2, -0.9, -0.6)], [0.14, P]], r: [[0, neben(R, 0, 1.5, 0)], [0.14, R]] },
  },
  /** ... und wer dann noch jemanden vor sich hat, schlägt mit ihr zu: Ausholen über die Schulter, quer durchs Bild, zurück */
  hieb: {
    bilder: [0, 0.035, 0.07, 0.105, 0.135, 0.165, 0.195, 0.235, 0.285, 0.34, 0.4],
    ende: 0.46,
    spuren: {
      schlitten: [[0, 1]],
      p: [[0, P], [0.1, neben(P, 3, 8, -5), 'an'], [0.165, [5, -2, 47], 'gleich'], [0.21, [-5, -8, 48], 'ab'], [0.27, [-6, -10, 47]], [0.44, P]],
      r: [[0, R], [0.1, [16, -44, 14], 'an'], [0.165, [-52, -26, -8], 'gleich'], [0.21, [-80, -8, -22], 'ab'], [0.27, [-84, -4, -24]], [0.44, R]],
      el: [[0, EL], [0.1, [30, -46, 14]], [0.18, [24, -40, 20]], [0.27, [20, -44, 22]], [0.44, EL]],
    },
  },
  /** Magazinwechsel, eine Patrone ist noch im Lauf */
  laden: {
    bilder: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.71, 0.77, 0.83, 0.89, 0.95, 1.01],
    ende: 1.08,
    spuren: {
      ...tausch(0, 1.08),
      links: [[0, 0, 'halt'], [0.28, 1, 'halt'], [0.6, 2, 'halt'], [0.84, 0, 'halt']],
      lp: [[0.28, [-13, -27, -9], 'ab'], [0.46, [-1.2, -13.6, -3], 'weich'], [0.52, [0, -10, -2.1], 'an'], [0.6, [0, 0, 0]], [0.68, [0, 0, 0], 'an'], [0.84, [-9, -20, -8]]],
      lr: [[0.28, [35, 20, 34]], [0.5, [0, 0, 0]], [0.68, [0, 0, 0]], [0.84, [20, 10, 20]]],
      flach: [[0.54, 0], [0.6, 1]],
    },
  },
  /** ... und wenn er leer war: danach zieht die Linke den Schlitten zurück und lässt ihn vorschnellen */
  ladenLeer: {
    bilder: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.71, 0.77, 0.82, 0.87, 0.93, 0.96, 1.01, 1.06, 1.11, 1.17, 1.23, 1.29],
    ende: 1.34,
    spuren: {
      ...tausch(1, 1.34),
      links: [[0, 0, 'halt'], [0.28, 1, 'halt'], [0.6, 2, 'halt'], [0.755, 3, 'halt'], [1.14, 0, 'halt']],
      lp: [[0.28, [-13, -27, -9], 'ab'], [0.46, [-1.2, -13.6, -3], 'weich'], [0.52, [0, -10, -2.1], 'an'], [0.6, [0, 0, 0]], [0.66, [0, 0, 0], 'an'], [0.75, [-8, -9, -8], 'halt'], [0.755, [-10, -9, -7], 'ab'], [0.87, [0, 0, 0]], [0.93, [0, 0, -0.8], 'ab'], [1, [-1.5, 2.2, -5], 'gleich'], [1.14, [-14, -12, -16]]],
      lr: [[0.28, [35, 20, 34]], [0.5, [0, 0, 0]], [0.66, [0, 0, 0]], [0.75, [20, 10, 20], 'halt'], [0.755, [24, 0, 20]], [0.87, [0, 0, 0]], [0.94, [0, 0, 0]], [1.14, [30, -10, 20]]],
      flach: [[0.54, 0], [0.6, 1]],
      schlitten: [[0, 1], [0.87, 1], [0.93, 1.06, 'gleich'], [0.955, 0]],
    },
  },
  /** dasselbe mit einer Waffe in jeder Hand */
  wechsel: wechsel(0),
  wechselLeer: wechsel(1),
  /** ... und wie sie dann in die Hand kommt: von unten herauf, der Schlitten schnellt vor */
  heben: {
    bilder: [0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.25, 0.3, 0.335, 0.37, 0.42, 0.48, 0.54],
    ende: 0.6,
    spuren: {
      p: [[0, [25, -38, 38], 'ab'], [0.2, [17, -5, 43]], [0.32, [17, -4.6, 43]], [0.37, [17.6, -5.6, 44]], [0.56, P]],
      r: [[0, [-40, 34, 26], 'ab'], [0.2, [-26, -16, 14]], [0.32, [-24, -18, 14]], [0.37, [-20, -10, 10]], [0.56, R]],
      el: [[0, [27, -64, 28]], [0.2, [23, -52, 29]], [0.56, EL]],
      schlitten: [[0, 1], [0.32, 1, 'gleich'], [0.345, 0]],
    },
  },
  /** Zu einer anderen Waffe gegriffen: hinunter ins Holster – und wieder heraus, geladen, wie sie war */
  weg: {
    bilder: takt(0, 0.15, 5),
    ende: 0.15,
    spuren: { p: [[0, P, 'an'], [0.15, [26, -40, 38]]], r: [[0, R, 'an'], [0.15, [-22, 32, 22]]], el: [[0, EL], [0.15, [27, -64, 28]]] },
  },
  her: {
    bilder: takt(0, 0.21, 7),
    ende: 0.23,
    spuren: { p: [[0, [25, -36, 38], 'ab'], [0.15, neben(P, -0.6, 1.4, 1)], [0.22, P]], r: [[0, [-34, 30, 22], 'ab'], [0.15, neben(R, -2, -5, 0)], [0.22, R]], el: [[0, [27, -62, 28]], [0.18, EL]] },
  },
} satisfies Record<string, Ablauf<Haltung>>;

export type Zug = keyof typeof ABLAUF;
export const ADLER = new Handwaffe<Haltung, Zug>('adler', RUHE, ABLAUF as Record<Zug, Ablauf<Haltung>>, (h) => zeichne(h));

/** (die Hülse fliegt, wenn der Schlitten hinten ist – die Waffe hat sich da schon aufgebäumt) */
export const AUSWURF_ZEIT = 0.035;
