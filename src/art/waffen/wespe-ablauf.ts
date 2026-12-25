// Die Bewegungen der Maschinenpistole: um den Finger wirbeln und durchladen, wenn man sie bekommt, die Garbe, das lange Magazin
// wechseln, zuschlagen, weglegen. Ihre Teile stehen in wespe.ts; wie es mit einer in jeder Hand aussieht, in wespe-doppel.ts.
//
// Zeiten in Sekunden, Orte in cm im Raum der Kamera (x rechts, y oben, z nach vorn); lp im Raum der Waffe. Drehung:
// [seitlich (− = Mündung nach links), Nicken (− = Mündung nach oben), Rollen].
import type { V3 } from '../puppe';
import { rot } from '../puppe';
import { at, Bank, hang, zielen, type Bild } from './bank';
import { ortVon } from './doppel';
import { Fleisch } from './fleisch';
import { arm } from './hand';
import { type Ablauf, Handwaffe, takt } from './waffe';
import { griff, linke, magazin, mp, MUENDUNG, ZAPFEN } from './wespe';

export interface Haltung {
  /** Waffe: Ort und Drehung; der Ellbogen des Arms, der sie hält */
  p: V3;
  r: V3;
  el: V3;
  /** Verschluss und Spannknopf: 0 = vorn … 1 = hinten */
  riegel: number;
  abzug: number;
  /** Magazin im Griff: so weit ist es heraus; < 0 = keins. voll: stecken noch Patronen darin? */
  magazin: number;
  voll: number;
  /** so weit (Grad) hat sie sich um den Zeigefinger gedreht – und wie offen die Hand dabei ist (0..1) */
  wirbel: number;
  locker: number;
  /** Linke Hand: 0 = nicht im Bild, 1 = vorn am Handschutz, 2 = hat ein Magazin, 3 = drückt es hinein, 4 = am Spannknopf */
  links: number;
  lp: V3;
  lr: V3;
  ll: V3;
  /** 0..1: die Finger öffnen sich, der Ballen drückt nach */
  flach: number;
  /** 0..1: Mündungsfeuer beleuchtet Waffe und Hände */
  glut: number;
}

const P: V3 = [18.5, -10.5, 36];
/** Gedreht wird sie nicht von Hand: alle ihre Kanten laufen aufs Fadenkreuz zu */
const R = zielen(P, [0, MUENDUNG[1], 0], 4);
const EL: V3 = [21, -58, 22];
const LL: V3 = [6, -52, 42];
/** Ruhelage, um so viel verschoben oder gedreht */
export const neben = (v: V3, x: number, y: number, z: number): V3 => [v[0] + x, v[1] + y, v[2] + z];

const RUHE: Haltung = { p: P, r: R, el: EL, riegel: 0, abzug: 0, magazin: 0, voll: 1, wirbel: 0, locker: 0, links: 1, lp: [0, 0, 0], lr: [0, 0, 0], ll: LL, flach: 0, glut: 0 };

/** `seite`: 1 = in der rechten Hand, −1 = in der linken */
export function zeichne(h: Haltung, seite: 1 | -1 = 1): Bild {
  const b = new Bank(seite);
  const q = ortVon(h);
  if (h.glut > 0) b.schein = { at: at(q, [MUENDUNG[0], MUENDUNG[1] + 2, MUENDUNG[2] + 4]), r: 20 * h.glut };
  // (beim Wirbeln bleibt die Hand, wo sie ist, und die Waffe dreht sich um den Finger im Abzug)
  const w = h.wirbel ? hang(hang(q, ZAPFEN, rot(0, h.wirbel, 0)), [-ZAPFEN[0], -ZAPFEN[1], -ZAPFEN[2]]) : q;
  mp(b, w, { riegel: h.riegel, abzug: h.abzug, magazin: h.magazin < 0 ? null : h.magazin, voll: h.voll > 0 });
  const re = new Fleisch();
  arm(re, griff(re, q, seite, h.abzug, h.locker), h.el, seite < 0);
  b.fleisch(re, 100);
  if (h.links > 0) {
    const l = hang(q, h.lp, rot(...h.lr));
    if (h.links === 2) magazin(b, l, 0.01);
    const li = new Fleisch();
    arm(li, linke(li, l, h.links === 1 ? 'schutz' : h.links === 4 ? 'knopf' : 'magazin', h.flach, h.riegel), h.ll, true);
    b.fleisch(li, 120);
  }
  return b.zeichne();
}

/** Beim Laden: aufrecht vor der Brust, der Griff schaut nach links */
const LP: V3 = [11, 3, 42];
const LR: V3 = [-37, -14, 10];
const LEL: V3 = [22, -48, 27];
/** Zum Durchladen kippt sie nach links: man sieht den goldenen Knopf laufen */
const RP: V3 = [11.5, -6, 39];
const RR: V3 = [-26, -6, -16];
/** So greift die Linke von links herauf an den Knopf */
const LINKS: V3 = [-22, -40, 20];

/**
 * Was sie an jedem Platz kann, ob beide Hände an ihr sind oder nur eine. `wucht`: so weit reißt es sie hoch.
 *
 * Im Dauerfeuer sieht man von einem Schuss nur die ersten Bilder, dann kommt schon der nächste: Deshalb gibt es drei, die in
 * verschiedene Richtungen rucken – sonst sähe es aus, als hinge das Bild. Hört er auf, schwingt sie aus.
 */
export function einfach(P: V3, R: V3, EL: V3, wucht = 1) {
  // von unten herauf (0) – und wieder hinunter (1)
  const unten: V3 = [25, -44, 34],
    untenR = neben(R, -18, 30, 20);
  const schuss = (x: number, y: number, roll: number): Ablauf<Haltung> => ({
    bilder: [0, 0.03, 0.055, 0.09, 0.13, 0.18],
    ende: 0.23,
    spuren: {
      p: [[0, neben(P, x * 0.4, 0.3, -1.4), 'ab'], [0.03, neben(P, x, y * wucht, -3), 'ab'], [0.06, neben(P, x * 0.6, y * wucht * 0.7, -1.4)], [0.13, neben(P, 0, -0.3, 0.3)], [0.21, P]],
      r: [[0, neben(R, x * 0.8, -1.5, roll * 0.5), 'ab'], [0.03, neben(R, x * 1.6, -y * wucht * 3.4, roll * wucht), 'ab'], [0.06, neben(R, x, -y * wucht * 2.2, roll * 0.5)], [0.13, neben(R, 0, 0.8, 0)], [0.21, R]],
      el: [[0, EL], [0.03, neben(EL, 0.5, 0.5, -2)], [0.2, EL]],
      riegel: [[0, 0, 'gleich'], [0.028, 1, 'gleich'], [0.06, 0.2], [0.075, 0]],
      abzug: [[0, 1], [0.09, 1], [0.16, 0]],
      glut: [[0, 1, 'halt'], [0.029, 0.5, 'halt'], [0.054, 0]],
    },
  });
  return {
    ruhe: { bilder: [0], ende: 0.1, spuren: {} },
    her: {
      bilder: takt(0, 0.22, 7),
      ende: 0.24,
      spuren: { p: [[0, unten, 'ab'], [0.16, neben(P, -0.7, 1.5, 1)], [0.23, P]], r: [[0, untenR, 'ab'], [0.16, neben(R, -2, -4, -3)], [0.23, R]], el: [[0, neben(EL, 5, -6, 0)], [0.19, EL]] },
    },
    weg: {
      bilder: takt(0, 0.15, 5),
      ende: 0.15,
      spuren: { p: [[0, P, 'an'], [0.15, unten]], r: [[0, R, 'an'], [0.15, untenR]], el: [[0, EL], [0.15, neben(EL, 5, -6, 0)]] },
    },
    schuss: schuss(0.5, 0.9, 1.5),
    schussB: schuss(-0.4, 1.3, -1),
    schussC: schuss(0.2, 0.5, -2),
    /** leer: der Abzug klickt nur */
    klick: {
      bilder: [0, 0.05, 0.11],
      ende: 0.2,
      spuren: { abzug: [[0, 1], [0.05, 1], [0.12, 0]], p: [[0, neben(P, 0, -0.5, -0.4)], [0.05, neben(P, 0.2, -0.9, -0.6)], [0.14, P]], r: [[0, neben(R, 0, 1.5, 0)], [0.14, R]] },
    },
    /** Ausholen, dann mit dem Kasten quer durchs Bild */
    hieb: {
      bilder: [0, 0.035, 0.07, 0.105, 0.135, 0.165, 0.195, 0.235, 0.285, 0.34, 0.4, 0.45],
      ende: 0.5,
      spuren: {
        p: [[0, P], [0.1, neben(P, 4, 7, -3), 'an'], [0.165, [7, -2, 45], 'gleich'], [0.21, [-2, -8, 48], 'ab'], [0.27, [-4, -10, 47]], [0.48, P]],
        r: [[0, R], [0.1, [14, -34, 14], 'an'], [0.165, [-50, -20, -10], 'gleich'], [0.21, [-76, -6, -24], 'ab'], [0.27, [-80, -2, -26]], [0.48, R]],
        el: [[0, EL], [0.1, neben(EL, 9, 11, -5)], [0.21, neben(EL, 3, 12, 2)], [0.48, EL]],
      },
    },
  } satisfies Record<string, Ablauf<Haltung>>;
}
const EINFACH = einfach(P, R, EL);

/** Bis das neue Magazin sitzt, ist beides gleich – ob noch eine im Lauf steckt oder nicht */
const tausch = (nach: number): Ablauf<Haltung>['spuren'] => ({
  p: [[0, P], [0.2, LP], [0.56, neben(LP, -0.3, -0.4, 0)], [0.64, neben(LP, -0.2, -1.2, 0), 'ab'], [0.7, neben(LP, 0.2, 1.5, -0.4)], [0.82, LP], [nach, LP]],
  r: [[0, R], [0.2, LR], [0.64, neben(LR, 1, 2, 0), 'ab'], [0.7, neben(LR, -1, -6, 1)], [0.82, LR], [nach, LR]],
  el: [[0, EL], [0.2, LEL], [nach, LEL]],
  // (nach dem Halteknopf rutscht es von selbst heraus; bis die Linke das neue hat, ist der Griff leer)
  magazin: [[0, 0, 'halt'], [0.15, 0, 'an'], [0.46, 58, 'halt'], [0.47, -1, 'halt'], [0.645, 0, 'halt']],
  abzug: [[0, 0]],
});
/** Die Linke lässt vorn los, taucht nach dem neuen Magazin und stößt es hinein */
const holt: { links: [number, number, 'halt'][]; lp: [number, V3, 'an' | 'ab' | 'weich'][]; lr: [number, V3][]; ll: [number, V3, 'halt'?][] } = {
  links: [[0, 1, 'halt'], [0.07, 0, 'halt'], [0.3, 2, 'halt'], [0.645, 3, 'halt']],
  lp: [[0, [0, 0, 0], 'an'], [0.07, [-1, -3, 0], 'an'], [0.3, [-14, -30, -9], 'ab'], [0.49, [-1.2, -14.4, -3.2], 'weich'], [0.55, [0, -11, -2.3], 'an'], [0.64, [0, 0, 0], 'weich'], [0.72, [0, 0, 0], 'an']],
  lr: [[0, [0, 0, 0]], [0.07, [0, 0, 0]], [0.3, [35, 20, 34]], [0.53, [0, 0, 0]], [0.72, [0, 0, 0]]],
  ll: [[0, LL], [0.07, LL, 'halt'], [0.3, [-22, -34, 16]]],
};

const ABLAUF = {
  ...EINFACH,
  /** zum ersten Mal in der Hand: einmal um den Finger, wie ihr alter Besitzer es macht – dann durchladen */
  ziehen: {
    bilder: [0, 0.04, 0.08, 0.115, 0.15, 0.185, 0.22, 0.255, 0.29, 0.325, 0.36, 0.4, 0.45, 0.5, 0.54, 0.575, 0.61, 0.65, 0.7, 0.76, 0.82],
    ende: 0.88,
    spuren: {
      p: [[0, [21, -32, 36], 'ab'], [0.14, [13, -5, 44]], [0.38, [12.5, -4.6, 44]], [0.46, RP], [0.56, neben(RP, 0.2, -0.6, -2)], [0.61, neben(RP, 0.4, 0, 1)], [0.84, P]],
      r: [[0, [-30, 24, 14], 'ab'], [0.14, [-38, -4, 4]], [0.38, [-38, -4, 4]], [0.47, RR], [0.56, neben(RR, 0, -4, -2)], [0.61, neben(RR, 0, 1, 0)], [0.84, R]],
      el: [[0, [27, -62, 26]], [0.14, LEL], [0.84, EL]],
      wirbel: [[0, 0], [0.09, 0, 'gleich'], [0.38, -360, 'halt'], [0.381, 0]],
      locker: [[0, 0], [0.07, 0], [0.12, 1], [0.34, 1], [0.4, 0]],
      links: [[0, 0, 'halt'], [0.39, 4, 'halt'], [0.68, 0, 'halt'], [0.74, 1, 'halt']],
      lp: [[0.39, [-13, -14, -6], 'ab'], [0.5, [0, 0, 0]], [0.57, [0, 0, 0], 'ab'], [0.62, [-1.6, 2, -4], 'gleich'], [0.68, [-10, -6, -6], 'halt'], [0.74, [-3, -5, -3], 'ab'], [0.83, [0, 0, 0]]],
      lr: [[0.39, [26, 8, 26]], [0.5, [0, 0, 0]], [0.62, [0, 0, 0]], [0.68, [16, -6, 12], 'halt'], [0.74, [0, 0, 0]]],
      ll: [[0.39, LINKS], [0.7, LINKS, 'halt'], [0.74, LL]],
      riegel: [[0, 0], [0.5, 0, 'an'], [0.57, 1, 'gleich'], [0.6, 0]],
    },
  },
  /** (die Linke lässt dafür los und greift danach wieder zu) */
  hieb: {
    ...EINFACH.hieb,
    spuren: {
      ...EINFACH.hieb.spuren,
      links: [[0, 1, 'halt'], [0.06, 0, 'halt'], [0.37, 1, 'halt']],
      lp: [[0, [0, 0, 0]], [0.36, [-4, -8, -2], 'halt'], [0.37, [-4, -8, -2], 'ab'], [0.47, [0, 0, 0]]],
    },
  },
  /** Magazinwechsel, eine Patrone ist noch im Lauf: danach greift die Linke wieder nach vorn */
  laden: {
    bilder: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.76, 0.82, 0.88, 0.94, 1, 1.06],
    ende: 1.12,
    spuren: {
      ...tausch(0.84),
      p: [...(tausch(0.84).p as [number, V3][]), [1.08, P]],
      r: [...(tausch(0.84).r as [number, V3][]), [1.08, R]],
      el: [...(tausch(0.84).el as [number, V3][]), [1.08, EL]],
      links: [...holt.links, [0.82, 0, 'halt'], [0.93, 1, 'halt']],
      lp: [...holt.lp, [0.82, [-8, -14, -4], 'halt'], [0.93, [-4, -7, -4], 'ab'], [1.05, [0, 0, 0]]],
      lr: [...holt.lr, [0.82, [18, 8, 18], 'halt'], [0.93, [0, 0, 0]]],
      ll: [...holt.ll, [0.9, [-22, -34, 16], 'halt'], [0.93, LL]],
      flach: [[0.58, 0], [0.645, 1]],
    },
  },
  /** ... und wenn sie leer war: danach reißt die Linke den goldenen Knopf zurück und lässt ihn vorschnellen */
  ladenLeer: {
    bilder: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.76, 0.81, 0.86, 0.91, 0.95, 0.985, 1.02, 1.07, 1.13, 1.19, 1.25, 1.31],
    ende: 1.37,
    spuren: {
      ...tausch(0.76),
      p: [...(tausch(0.76).p as [number, V3][]).slice(0, -2), [0.78, LP], [0.89, RP], [0.96, neben(RP, 0.2, -0.6, -2)], [1, neben(RP, 0.4, 0, 1)], [1.08, RP], [1.33, P]],
      r: [...(tausch(0.76).r as [number, V3][]).slice(0, -2), [0.78, LR], [0.89, RR], [0.96, neben(RR, 0, -4, -2)], [1, neben(RR, 0, 1, 0)], [1.08, RR], [1.33, R]],
      el: [...(tausch(0.76).el as [number, V3][]), [1.33, EL]],
      links: [...holt.links, [0.775, 4, 'halt'], [1.08, 0, 'halt'], [1.16, 1, 'halt']],
      lp: [...holt.lp, [0.77, [-7, -9, -6], 'halt'], [0.775, [-11, -10, -7], 'ab'], [0.89, [0, 0, 0]], [0.965, [0, 0, 0], 'ab'], [1.01, [-1.6, 2, -4], 'gleich'], [1.08, [-10, -6, -6], 'halt'], [1.16, [-4, -7, -4], 'ab'], [1.29, [0, 0, 0]]],
      lr: [...holt.lr, [0.77, [16, 8, 16], 'halt'], [0.775, [24, 2, 22]], [0.89, [0, 0, 0]], [1.01, [0, 0, 0]], [1.08, [16, -6, 12], 'halt'], [1.16, [0, 0, 0]]],
      ll: [...holt.ll, [0.77, [-22, -34, 16], 'halt'], [0.775, LINKS], [1.1, LINKS, 'halt'], [1.16, LL]],
      flach: [[0.58, 0], [0.645, 1]],
      riegel: [[0, 0], [0.89, 0, 'an'], [0.96, 1, 'gleich'], [0.99, 0]],
      voll: [[0, 0, 'halt'], [0.47, 1, 'halt']],
    },
  },
} satisfies Record<string, Ablauf<Haltung>>;

/** ... und was nur geht, wenn in jeder Hand eine ist (wespe-doppel.ts) */
export type Zug = keyof typeof ABLAUF | 'frei' | 'heben' | 'kuer' | 'wechsel' | 'wechselLeer';
export const WESPE = new Handwaffe<Haltung, Zug>('wespe', RUHE, ABLAUF as unknown as Record<Zug, Ablauf<Haltung>>, (h) => zeichne(h));
/** Reihum: so ruckt jeder Schuss einer Garbe anders */
export const SCHUESSE: readonly Zug[] = ['schuss', 'schussB', 'schussC'];
