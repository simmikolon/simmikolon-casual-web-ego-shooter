// Woraus die klassischen Waffen gebaut sind (pistole.ts, flinte.ts, uzi.ts, plasma.ts, chaingun.ts): brünierter und vernickelter Stahl, Kunststoff, Holz – und was
// sie alle gemeinsam haben: wie sie im Raum vor dem Auge stehen (stehe) und wie eine Hand einen Pistolengriff hält (amAbzug).
//
// Raum der Waffe (cm): x rechts, y oben, z zur Mündung; Ursprung hinten auf der Laufachse.
import { ramp } from '../../../gfx/pix';
import { rot, type M3, type Tex, type V3 } from '../../puppe';
import { altesEisen, wolke } from '../alter';
import { type Bank, type Ort, type Stoff, zielen } from '../bank';
import { faust, narben, stulpe, type Griff } from '../faust';
import { Fleisch } from '../fleisch';
import type { P2 } from '../relikt-teile';

/** Wo die Brünierung abgegriffen ist, kommt das blanke Eisen durch; in den Ecken sitzt Pulverschmauch */
const abgegriffen: Tex = (s) => {
  const u = s.y * 1.3 + s.x * 0.9 + 21,
    v = s.z * 0.42 + 5;
  const n = wolke(u, v) * 0.65 + wolke(u * 2.7, v * 2.7 + 4) * 0.35;
  if (n < 0.3) s.l -= 0.09;
  else if (n > 0.78) s.l += 0.09;
};
/** Geschwärzter Stahl, an den Kanten blank */
export const BRUENIERT: Stoff = { ramp: ramp('#05060b', '#0e1018', '#1a1d28', '#2b303e', '#464d5f', '#6d768a', '#9aa3b4'), blank: 0.5, tief: 0.27, alt: abgegriffen };
/** Blanker Stahl, dunkel angelaufen */
export const NICKEL: Stoff = { ramp: ramp('#0a0b12', '#1c1f2b', '#363b4b', '#575f73', '#838da2', '#b9c2d0', '#eaeef3'), blank: 0.55, tief: 0.27, alt: abgegriffen };
export const ROHSTAHL: Stoff = { ramp: ramp('#0b0c13', '#20232f', '#3d4252', '#666e82', '#98a2b6', '#d6dde8'), blank: 0.45, tief: 0.12, alt: altesEisen };
/** Griffschalen und Schäfte aus Kunststoff */
export const HARTGUMMI: Stoff = { ramp: ramp('#040408', '#0c0c14', '#181823', '#272834', '#3b3d4b'), blank: 0.15, tief: 0.06 };
const maser: Tex = (s) => {
  const w = wolke(s.z * 0.35 + 3, (Math.abs(s.x) + s.y) * 3.1);
  if (w > 0.62) s.l += 0.1;
  else if (w < 0.36) s.l -= 0.14;
};
/** Nussholz, vom Schweiß dunkel geworden */
export const NUSS: Stoff = { ramp: ramp('#0d0605', '#210f0a', '#3b1d12', '#59301c', '#7c4a2a', '#a27144'), blank: 0.25, tief: 0.06, alt: maser };
/** Blech in Tarnfarbe: Kisten für Munition */
export const OLIV: Stoff = { ramp: ramp('#0b0e08', '#1b2213', '#313c20', '#4d5a30', '#717d47', '#9ca668'), blank: 0.25 };
export const DUNKEL: Stoff = { ramp: ramp('#020204', '#07070c', '#0e0e16', '#181822'), blank: 0.1, tief: 0.3 };

/** Rechteck mit gebrochenen Kanten: von x0 bis x1, y0 bis y1, oben um `o`, unten um `u` abgeschrägt */
export const kasten = (x: number, y0: number, y1: number, o = 0.3, u = 0.2, cx = 0): P2[] => [
  [cx - x + o, y1], [cx + x - o, y1], [cx + x, y1 - o], [cx + x, y0 + u], [cx + x - u, y0], [cx - x + u, y0], [cx - x, y0 + u], [cx - x, y1 - o],
];

/** Wie die Waffe gerade steht: ihr Platz und um wie viel Grad sie davon abweicht, aufs Fadenkreuz zu zeigen */
export interface Stand {
  p: V3;
  /** Mündung hoch, Mündung nach rechts, um die Laufachse nach rechts gekippt (Grad) */
  hoch?: number;
  gier?: number;
  roll?: number;
}
const mal = (a: M3, b: M3): M3 => a.map((z) => [0, 1, 2].map((j) => z[0] * b[0][j] + z[1] * b[1][j] + z[2] * b[2][j])) as M3;
/** In Ruhe geht die Laufachse durchs Fadenkreuz (zielen); alles andere kommt obendrauf */
export function stehe({ p, hoch = 0, gier = 0, roll = 0 }: Stand): Ort {
  const r = zielen(p, [0, 0, 0], 0);
  const m = rot(r[0] + gier, r[1] - hoch, 0);
  return { m: roll ? mal(m, rot(0, 0, roll)) : m, o: p };
}

type Finger = Griff['finger'];
/** Eine Faust um etwas Senkrechtes: um den Griff einer Pistole, um ein Magazin. Von hinten sieht man die Gabel zwischen Daumen und Zeigefinger */
const UM_GRIFF = {
  hin: [0.2, 0.12, 0.97] as V3,
  ruecken: [0.93, 0.3, -0.24] as V3,
  daumen: [[0.55, 0.62, -0.62], [0.42, 0.86, -0.2], [0.2, 0.96, 0.05]] as Griff['daumen'],
  nagel: [0.6, -0.3, -0.75] as V3,
};
/** Der Zeigefinger liegt am Abzug, durchgezogen, oder er greift mit zu */
const FINGER: Record<'ruhe' | 'abzug' | 'faust', Finger> = {
  ruhe: [[16, 32, 18, 4], [44, 92, 50, 0], [47, 94, 50, -2], [50, 94, 50, -5]],
  abzug: [[20, 46, 26, 4], [44, 92, 50, 0], [47, 94, 50, -2], [50, 94, 50, -5]],
  faust: [[40, 88, 46, 4], [44, 92, 50, 0], [47, 94, 50, -2], [50, 94, 50, -5]],
};
/** `k` = wo der mittlere Knöchel liegt (Raum der Waffe, für die rechte Hand gedacht), `arm` = wohin der Ellbogen geht (cm, vom Griff aus zur Seite, dann Höhe und Tiefe im Bild) */
export function greife(b: Bank, q: Ort, seite: 1 | -1, k: V3, finger: keyof typeof FINGER = 'ruhe', arm: V3 = [12, -46, 16]): void {
  const f = new Fleisch();
  const um = ([x, y, z]: V3): V3 => [seite * x, y, z];
  const hand = faust(f, q, seite, { k: um(k), hin: um(UM_GRIFF.hin), ruecken: um(UM_GRIFF.ruecken), finger: FINGER[finger], daumen: UM_GRIFF.daumen, nagel: UM_GRIFF.nagel }),
    gruppe = seite > 0 ? 100 : 120;
  stulpe(b, f, hand, [q.o[0] + seite * arm[0], arm[1], arm[2]], 60);
  b.fleisch(f, gruppe);
  narben(b, hand, gruppe);
}
/** Die linke Hand unter einem Rohr oder Vorderschaft: Der Daumen liegt auf seiner linken Seite, die Finger greifen von unten herum nach rechts. `r` = wie dick er ist */
const UNTER_ROHR = {
  hin: [0.8, 0.15, 0.55] as V3,
  ruecken: [0.1, -0.97, 0.1] as V3,
  daumen: [[0.6, 0.27, -0.66], [0.44, 0.62, -0.62], [0.5, 0.79, -0.32]] as Griff['daumen'],
  nagel: [0.55, -0.8, -0.1] as V3,
};
export function stuetze(b: Bank, q: Ort, k: V3, arm: V3 = [-16, -52, 24]): void {
  const f = new Fleisch();
  const hand = faust(f, q, -1, { k, ...UNTER_ROHR, finger: [[52, 66, 36, 5], [55, 68, 38, 1], [57, 70, 38, -2], [60, 70, 38, -5]] });
  stulpe(b, f, hand, arm, 80);
  b.fleisch(f, 120);
  narben(b, hand, 120);
}
