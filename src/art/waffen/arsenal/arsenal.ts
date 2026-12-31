// Das Arsenal: die klassischen Waffen in der Hand, Haltung für Haltung gezeichnet. Eine Haltung ist ein ganzes Bild mit Waffe und Händen, so
// wie es an ihrem Platz auf dem Schirm steht; das Spiel wechselt zwischen ihnen und schiebt sie dabei (hud/arsenal.ts).
//
// Die Regel für jede Waffe: Ihre Laufachse geht durchs Fadenkreuz (stehe in teile.ts). Eine einzelne sitzt rechts, zwei sitzen weit außen,
// links und rechts – dann sieht man ihre Flanke, und beide Läufe zeigen sichtbar zur Mitte. Erst Rückstoß und Nachladen kippen sie davon weg.
//
// Eine neue Waffe braucht: eine Zeichnung aus Teilen (wie pistole.ts), ihre Haltungen hier in STAND und zeichne, und ihre Werte in
// game/data/arsenal.ts. Ansehen: node scripts/waffe.mjs <Bauart>
import type { V3 } from '../../puppe';
import { at, Bank, type Bild, bild as imBild, mitKorn } from '../bank';
import type { P2 } from '../relikt-teile';
import * as FL from './flinte';
import * as PI from './pistole';
import { greife, stehe, type Stand, stuetze } from './teile';
import * as UZ from './uzi';

export type Bauart = 'pistole' | 'flinte' | 'uzi';
/** Was gerade zu sehen ist: `seite` −1 = in der linken Hand, `zwei` = eine von zweien (dann sitzt sie weiter außen) */
export interface Ansicht {
  art: Bauart;
  haltung: string;
  seite: 1 | -1;
  zwei: boolean;
}
export interface Zeichnung {
  bild: Bild;
  /** Mündung im Bild, ab der Bildmitte */
  muendung: P2;
}
export const nameVon = (a: Ansicht): string => `${a.art}_${a.haltung}${a.zwei ? (a.seite < 0 ? '_l' : '_r') : ''}`;

/** Ihr Platz: einzeln rechts, zu zweit weit außen */
const PLATZ: Record<Bauart, { eine: V3; zwei: V3 }> = {
  pistole: { eine: [15.5, -11.5, 39], zwei: [20, -12, 41] },
  flinte: { eine: [15.5, -12, 36], zwei: [21, -13, 38] },
  uzi: { eine: [15.5, -11, 36], zwei: [20.5, -12, 38] },
};
/** Verschlussteil (Schlitten, Vorderschaft, Verschluss) 0..1, Magazin (cm heraus, null = keines), was die linke Hand hält */
interface Haltung extends Partial<Stand> {
  weg?: V3;
  lauf?: number;
  mag?: number | null;
  feuer?: boolean;
  hand?: 'magazin' | 'patrone';
  /** die Patrone: so weit ist sie noch vom Ladeschacht weg (cm) */
  rest?: number;
}
const NACH: Haltung = { weg: [-4, 6.5, 2], hoch: 20, roll: -34, gier: 4 };
/** „…z“: Der Schlitten steht dabei offen – so sieht sie aus, wenn sie leergeschossen ist */
export const STAND: Record<Bauart, Record<string, Haltung>> = {
  pistole: {
    ruhe: {},
    leer: { lauf: 1 },
    feuer: { lauf: 1, hoch: 7, feuer: true },
    rueck: { lauf: 0.45, hoch: 3 },
    lade1: { ...NACH, mag: 6 },
    lade1z: { ...NACH, mag: 6, lauf: 1 },
    lade2: { ...NACH, mag: 13, hand: 'magazin' },
    lade2z: { ...NACH, mag: 13, hand: 'magazin', lauf: 1 },
    lade3: { ...NACH, mag: 5, hand: 'magazin' },
    lade3z: { ...NACH, mag: 5, hand: 'magazin', lauf: 1 },
    lade4: { ...NACH, weg: [-4, 7.5, 2], hoch: 23, mag: 0, hand: 'magazin' },
    lade4z: { ...NACH, weg: [-4, 7.5, 2], hoch: 23, mag: 0, hand: 'magazin', lauf: 1 },
    lade5: { weg: [-1, 1, 0], hoch: 6, roll: -10 },
  },
  flinte: {
    ruhe: {},
    feuer: { hoch: 5, feuer: true },
    rueck: { hoch: 2.5 },
    pump1: { hoch: 1.5, lauf: 0.5 },
    pump2: { hoch: 3, roll: 3, lauf: 1 },
    lade1: { weg: [-3, 5, 3], hoch: 16, roll: -34, gier: 3, hand: 'patrone', rest: 9 },
    lade2: { weg: [-3, 5, 3], hoch: 16, roll: -34, gier: 3, hand: 'patrone', rest: 2.5 },
    lade3: { weg: [-3, 5.5, 3], hoch: 18, roll: -35, gier: 3, hand: 'patrone', rest: -3.5 },
  },
  uzi: {
    ruhe: {},
    feuer: { lauf: 1, hoch: 1.6, feuer: true },
    rueck: { lauf: 0.5, hoch: 0.8, gier: -0.4 },
    lade1: { ...NACH, mag: 8 },
    lade2: { ...NACH, mag: 15, hand: 'magazin' },
    lade3: { ...NACH, mag: 6, hand: 'magazin' },
    lade4: { ...NACH, weg: [-4, 7.5, 2], hoch: 23, mag: 0, hand: 'magazin' },
    lade5: { weg: [-3, 0.5, 0], hoch: 3, roll: -10, lauf: 1 },
  },
};

/** Welche Haltungen es von ihr gibt. Mit einer in jeder Hand hat er keine frei: Zum Laden kippen beide, werfen das Magazin ab und sinken aus dem Bild */
export const haltungen = (art: Bauart, zwei: boolean): string[] => Object.keys(STAND[art]).filter((h) => !zwei || !/lade[2-5]/.test(h));

export function zeichne({ art, haltung, seite, zwei }: Ansicht): Zeichnung {
  const h = STAND[art][haltung];
  const [px, py, pz] = PLATZ[art][zwei ? 'zwei' : 'eine'];
  const [wx, wy, wz] = h.weg ?? [0, 0, 0];
  const q = stehe({ p: [seite * (px + wx), py + wy, pz + wz], hoch: h.hoch, gier: seite * (h.gier ?? 0), roll: seite * (h.roll ?? 0) });
  const W = { pistole: PI, flinte: FL, uzi: UZ }[art];
  const vorn = at(q, W.MUENDUNG);
  return mitKorn(1, () => {
    const b = new Bank(seite);
    if (h.feuer) b.schein = { at: at(q, [0, 2.5, W.LANG + 2]), r: art === 'flinte' ? 18 : 12 };
    const mag = h.mag === undefined ? 0 : h.mag;
    if (art === 'pistole') {
      PI.pistole(b, q, { schlitten: h.lauf ?? 0, magazin: mag, seite });
      greife(b, q, seite, [2.7, -4.6, 3.2], h.feuer ? 'abzug' : 'ruhe');
      if (h.hand === 'magazin') greife(b, q, -1, [2.6, -13.4 - mag!, 2.6 - mag! * 0.17], 'faust', [30, -50, 26]);
    } else if (art === 'uzi') {
      UZ.uzi(b, q, { verschluss: h.lauf ?? 0, magazin: mag, seite });
      greife(b, q, seite, [2.7, -5.6, UZ.GRIFF + 1.5], h.feuer ? 'abzug' : 'ruhe');
      if (h.hand === 'magazin') greife(b, q, -1, [2.3, -17 - mag!, UZ.GRIFF + 0.4 - mag! * 0.1], 'faust', [30, -50, 26]);
    } else {
      const s = h.lauf ?? 0;
      FL.flinte(b, q, { schaft: s });
      greife(b, q, 1, [2.6, -7, -0.6], h.feuer ? 'abzug' : 'ruhe');
      if (!h.hand) stuetze(b, q, [2.7, -7, FL.SCHAFT + 7 - s * FL.HUB]);
      else {
        // (der Ladeschacht liegt unten im Kasten: Die Hand bringt die Patrone von links unten und drückt sie nach vorn hinein)
        const r = Math.max(0, h.rest!);
        const fuss: V3 = [-0.7 - 0.55 * r, -5.4 - 0.5 * r, 5.5 - h.rest! * 0.8];
        if (h.rest! > -3) FL.patrone(b, q, fuss, [0.05, 0.2, 0.98]);
        stuetze(b, q, [fuss[0] + 2.6, fuss[1] - 2, fuss[2] + 3]);
      }
    }
    return { bild: b.zeichne(), muendung: imBild(vorn) };
  }, seite > 0 ? 200 : 247);
}
