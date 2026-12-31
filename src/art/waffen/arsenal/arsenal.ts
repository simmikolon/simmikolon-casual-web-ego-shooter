// Das Arsenal: die klassischen Waffen in der Hand, Haltung für Haltung gezeichnet. Eine Haltung ist ein ganzes Bild mit Waffe und Händen, so
// wie es an ihrem Platz auf dem Schirm steht; das Spiel wechselt zwischen ihnen und schiebt sie dabei (hud/arsenal.ts).
//
// Die Regel für jede Waffe: Ihre Laufachse geht durchs Fadenkreuz (stehe in teile.ts). Eine einzelne sitzt rechts, zwei sitzen weit außen,
// links und rechts – dann sieht man ihre Flanke, und beide Läufe zeigen sichtbar zur Mitte. Nur die Doppelflinte steht genau darunter. Erst Rückstoß und Nachladen kippen sie davon weg.
//
// Eine neue Waffe braucht: eine Zeichnung aus Teilen (wie pistole.ts), ihre Haltungen hier in STAND und zeichne, und ihre Werte in
// game/data/arsenal.ts. Ansehen: node scripts/waffe.mjs <Bauart>
import type { V3 } from '../../puppe';
import { at, Bank, type Bild, bild as imBild, mitKorn } from '../bank';
import type { P2 } from '../relikt-teile';
import * as CH from './chaingun';
import * as DF from './doppelflinte';
import * as FL from './flinte';
import * as GW from './granatwerfer';
import * as LA from './laser';
import * as MA from './machete';
import { flintenpatrone, type Patrone } from './munition';
import * as PI from './pistole';
import * as PL from './plasma';
import * as PG from './plasmagewehr';
import * as RW from './raketenwerfer';
import { greife, stehe, type Stand, stuetze } from './teile';
import * as UZ from './uzi';

export type Bauart = 'pistole' | 'flinte' | 'uzi' | 'plasma' | 'chaingun' | 'doppelflinte' | 'raketenwerfer' | 'plasmagewehr' | 'laser' | 'machete' | 'granatwerfer' | 'gravitation';
/** Was gerade zu sehen ist: `seite` −1 = in der linken Hand, `zwei` = eine von zweien (dann sitzt sie weiter außen) */
export interface Ansicht {
  art: Bauart;
  haltung: string;
  seite: 1 | -1;
  zwei: boolean;
  /** Flinten: Sie laden gerade andere Patronen als gewöhnliches Schrot */
  patrone?: Patrone;
}
export interface Zeichnung {
  bild: Bild;
  /** Mündung im Bild, ab der Bildmitte */
  muendung: P2;
  /** Mitte ihres Schirms, solange er zum Auge zeigt: Was darauf steht, setzt hud/arsenal.ts */
  schirm?: P2;
  /** Die Spur ihrer Klinge */
  spur?: Bild;
}
export const nameVon = (a: Ansicht): string => `${a.art}_${a.haltung}${a.zwei ? (a.seite < 0 ? '_l' : '_r') : ''}${a.patrone ? '_' + a.patrone : ''}`;
/** Sieht man in dieser Haltung einer Flinte, welche Patronen er lädt? In allen anderen gleicht sie sich, was auch immer in ihr steckt */
export const zeigtPatrone = (haltung: string): boolean => /^lade[1-6]$/.test(haltung);

/** Ihr Platz: einzeln rechts, zu zweit weit außen */
const PLATZ: Record<Bauart, { eine: V3; zwei: V3 }> = {
  pistole: { eine: [15.5, -11.5, 39], zwei: [20, -12, 41] },
  flinte: { eine: [15.5, -12, 36], zwei: [21, -13, 38] },
  uzi: { eine: [15.5, -11, 36], zwei: [20.5, -12, 38] },
  plasma: { eine: [16.2, -12.2, 38], zwei: [23, -13, 40] },
  chaingun: { eine: [14.8, -11.2, 38], zwei: [23, -13, 40] },
  doppelflinte: { eine: [0, -12.8, 34], zwei: [23, -13, 40] },
  raketenwerfer: { eine: [18, -12.4, 41], zwei: [24, -13, 42] },
  plasmagewehr: { eine: [16.4, -11.8, 39], zwei: [23, -13, 40] },
  laser: { eine: [16.6, -12.4, 40], zwei: [23, -13, 40] },
  machete: { eine: [0, 0, 0], zwei: [0, 0, 0] },
  granatwerfer: { eine: [17.8, -11.8, 41], zwei: [24, -14, 42] },
  gravitation: { eine: [17.8, -11.8, 41], zwei: [24, -14, 42] },
};
/** Verschlussteil (Schlitten, Vorderschaft, Verschluss, Klauen) 0..1, Magazin (cm heraus, null = keines), was die linke Hand hält */
interface Haltung extends Partial<Stand> {
  weg?: V3;
  lauf?: number;
  mag?: number | null;
  feuer?: boolean;
  hand?: 'magazin' | 'patrone' | 'deckel' | 'fort';
  /** die Patrone: so weit ist sie noch vom Ladeschacht weg (cm) */
  rest?: number;
  /** Plasma: so hell leuchtet die Kammer (plasma.ts), das wievielte Bild davon – und ob die Zelle voll ist */
  glut?: number;
  wirbel?: number;
  voll?: boolean;
  /** Chaingun: das wievielte Bild der Drehung, dreht sie sich, glühen die Läufe, hängt ein Gurt darin, so weit ist die Kiste weg (null = keine), so weit steht der Deckel offen */
  dreh?: number;
  wach?: boolean;
  heiss?: number;
  gurt?: boolean;
  kiste?: V3 | null;
  deckel?: number;
  /** Doppelflinte: so weit (Grad) ist sie aufgeklappt, stehen die Hähne gespannt, so weit (cm) schauen die Patronen aus den Kammern (null = leer) */
  offen?: number;
  gespannt?: boolean;
  drin?: number | null;
  /** Raketenwerfer, Granatwerfer: in diesen Kammern steckt etwas, so weit (0..1) ist die Trommel weitergerückt */
  kammern?: readonly number[];
  gerueckt?: number;
  /** Granatwerfer: so weit (0..1) ist die Trommel ausgeschwenkt */
  aus?: number;
  /** Machete: so blutig ist sie, und dorthin geht der Ellbogen (wie bei greife) */
  blut?: 0 | 1 | 2;
  spitze?: V3;
  schneide?: V3;
  arm?: V3;
  knick?: number;
  /** ... und durch diese Haltungen kam sie gerade: Daraus wird ihre Spur */
  nach?: readonly string[];
}
/** Dieselbe Haltung in jedem Bild der Drehung: name, name1, name2 … */
const drehend = (name: string, h: Haltung): Record<string, Haltung> => Object.fromEntries(Array.from({ length: CH.BILDER }, (_, i) => [name + (i || ''), { ...h, dreh: i }]));
const NACH: Haltung = { weg: [-4, 6.5, 2], hoch: 20, roll: -34, gier: 4 };
/** Die Plasmakanone und den Laser legt er nur schräg: Zelle und Kristall stecken in der linken Flanke */
const QUER: Haltung = { weg: [-3, 3.4, 3], hoch: 13, roll: -13, gier: 11 };
/** Die Doppelflinte klappt er auf und dreht sie dabei zur Seite: So blickt man in beide Kammern, und die linke Hand kommt heran */
const AUF: Haltung = { weg: [-5, 3, 6], hoch: 22, gier: 28, roll: 14, offen: 46, gespannt: false };
/** Der Raketenwerfer legt sich quer, seine linke Flanke zum Auge: So sieht man die Kammer, in die die Rakete fährt */
const SCHRAEG: Haltung = { weg: [-9, 3, 12], hoch: 12, gier: -26, roll: 10, hand: 'patrone' };
/** So sieht der Laser aus, solange der Strahl steht */
const brennt = (n: number, lauf: number, glut: number): Record<string, Haltung> => ({
  ['brennt' + n]: { glut, lauf, wirbel: 0, weg: [0.1, 0, -0.5 - n * 0.2], hoch: 0.5, feuer: true },
  ['brennt' + n + 'b']: { glut, lauf: lauf - 0.06, wirbel: 2, weg: [0.25, 0.08, -0.6 - n * 0.2], hoch: 0.4, feuer: true },
});
/** Die Machete, dreimal: sauber, `_1` befleckt, `_2` triefend */
const blutig = (h: Record<string, Haltung>): Record<string, Haltung> => Object.assign({}, h, ...([1, 2] as const).map((blut) => Object.fromEntries(Object.entries(h).map(([name, x]) => [`${name}_${blut}`, { ...x, blut }]))));
const lage = ({ weg, spitze, schneide }: Haltung): MA.Lage => ({ p: weg!, spitze: spitze!, schneide: schneide! });
const von = (a: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + i);
/** Seine Haltungen mit n Raketen: Was feuert, ist die oberste, dann rückt die nächste nach. Beim Laden wandern die vollen von links unten herum nach oben */
const trommel = (n: number): Record<string, Haltung> => ({
  [n < RW.KAMMERN ? 'ruhe' + n : 'ruhe']: { kammern: von(0, n) },
  ...(n < RW.KAMMERN && {
    ['feuer' + n]: { kammern: von(1, n), weg: [0.6, 0.3, -3.4], hoch: 7, feuer: true, glut: 1 },
    ['rueck' + n]: { kammern: von(1, n), weg: [0.3, 0.2, -1.8], hoch: 4, glut: 1 },
    ['rueckt' + n]: { kammern: von(1, n), gerueckt: 0.3, weg: [0, 0.2, -0.4], hoch: 1.4, roll: 3 },
    ['rueckt' + n + 'b']: { kammern: von(1, n), gerueckt: 0.72, hoch: 0.7, roll: 2 },
    ['lade' + n]: { ...SCHRAEG, kammern: von(4 - n, n), rest: 19 },
    ['lade' + n + 'b']: { ...SCHRAEG, kammern: von(4 - n, n), rest: 9 },
    ['lade' + n + 'c']: { ...SCHRAEG, kammern: von(4 - n, n), weg: [-9.3, 3.3, 12.4], hoch: 12.6, rest: 0 },
    ['lade' + n + 'd']: { ...SCHRAEG, kammern: von(4 - n, n + 1), gerueckt: 0.5, hand: 'fort' },
  }),
});
/** Der Granatwerfer mit n Granaten. Zum Laden kippt er ihn zu sich, die Trommel schwenkt nach links aus; nach jeder Granate dreht er sie eine Kammer weiter */
const OFFEN: Haltung = { weg: [-6, 5, 10], hoch: 13, gier: 3, roll: -8, aus: 1 };
const geladen = (n: number): number[] => von(0, n).map((i) => (GW.KAMMERN - i) % GW.KAMMERN);
const revolver = (n: number): Record<string, Haltung> => ({
  [n < GW.KAMMERN ? 'ruhe' + n : 'ruhe']: { kammern: von(0, n) },
  ['auf' + n]: { ...OFFEN, kammern: geladen(n), weg: [-3, 2.5, 5], hoch: 8, aus: 0.45, hand: 'fort' },
  ...(n < GW.KAMMERN && {
    ['feuer' + n]: { kammern: von(1, n), weg: [0.5, 0.4, -3], hoch: 8, feuer: true },
    ['rueck' + n]: { kammern: von(1, n), weg: [0.3, 0.3, -1.6], hoch: 4.5 },
    ['rueckt' + n]: { kammern: von(1, n), gerueckt: 0.35, weg: [0, 0.2, -0.4], hoch: 1.4, roll: -2 },
    ['rueckt' + n + 'b']: { kammern: von(1, n), gerueckt: 0.75, hoch: 0.6, roll: -1 },
    ['lade' + n]: { ...OFFEN, kammern: geladen(n), rest: 10, hand: 'patrone' },
    ['lade' + n + 'b']: { ...OFFEN, kammern: geladen(n), rest: 4, hand: 'patrone' },
    ['lade' + n + 'c']: { ...OFFEN, kammern: geladen(n), weg: [-6.2, 5.2, 10.3], hoch: 13.5, rest: 0, hand: 'patrone' },
    ['lade' + n + 'd']: { ...OFFEN, kammern: [...geladen(n), 1], gerueckt: 0.5, hand: 'fort' },
  }),
});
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
  // (in Ruhe tobt das Plasma: drei Bilder im Wechsel)
  plasma: {
    ruhe: { glut: 2, wirbel: 0 },
    ruhe1: { glut: 2, wirbel: 1 },
    ruhe2: { glut: 2, wirbel: 2 },
    feuer: { glut: 3, wirbel: 1, lauf: 1, weg: [0.6, 0, -2.2], hoch: 4.5, feuer: true },
    rueck: { glut: 0, wirbel: 0, lauf: 0.85, weg: [0.4, 0, -1.4], hoch: 3 },
    sammelt: { glut: 1, wirbel: 2, lauf: 0.3, hoch: 0.8 },
    leer: { glut: 0, wirbel: 0, lauf: 0.6, voll: false },
    lade1: { ...QUER, glut: 0, mag: 3, voll: false },
    lade2: { ...QUER, glut: 0, mag: 11, hand: 'magazin', voll: true },
    lade3: { ...QUER, glut: 0, mag: 4.5, hand: 'magazin', voll: true },
    lade4: { ...QUER, weg: [-2.2, 3.7, 3], hoch: 14, glut: 1, wirbel: 1, mag: 0, hand: 'magazin', voll: true },
    lade5: { weg: [-1.4, 1, 1], hoch: 4, roll: -5, gier: 4, glut: 3, wirbel: 2, lauf: 0.4 },
  },
  chaingun: {
    ruhe: {},
    ...drehend('dreht', { wach: true }),
    ...drehend('heiss', { wach: true, heiss: 1 }),
    ...drehend('feuer', { wach: true, weg: [0.2, 0, -0.7], hoch: 0.8, feuer: true }),
    ...drehend('glutfeuer', { wach: true, heiss: 1, weg: [0.2, 0, -0.7], hoch: 0.8, feuer: true }),
    leer: { gurt: false },
    ...drehend('glutleer', { wach: true, heiss: 1, gurt: false }),
    lade1: { ...QUER, gurt: false, deckel: 1 },
    lade2: { ...QUER, gurt: false, kiste: [-7, 1.6, 0], deckel: 1, hand: 'magazin' },
    lade3: { ...QUER, gurt: false, kiste: [-1.4, 0.4, 0], deckel: 1, hand: 'magazin' },
    lade4: { ...QUER, weg: [-3, 2.9, 3], hoch: 12, deckel: 0, hand: 'deckel' },
    lade5: { weg: [-1.4, 1, 1], hoch: 4, roll: -5, gier: 4, dreh: 2 },
  },
  // (sie sitzt in der Mitte; erst zum Laden dreht er sie weg)
  doppelflinte: {
    ruhe: {},
    feuer: { weg: [0, 0.6, -2.6], hoch: 9, gespannt: false, feuer: true },
    rueck: { weg: [0, 0.5, -1.4], hoch: 5, gespannt: false },
    leer: { gespannt: false },
    lade1: { weg: [-2, 2.2, 3], hoch: 12, gier: 12, roll: 6, offen: 18, gespannt: false },
    lade2: { ...AUF, drin: 1.4, hand: 'fort' },
    lade3: { ...AUF, drin: null, hand: 'fort' },
    lade4: { ...AUF, drin: 7.5, hand: 'patrone' },
    lade5: { ...AUF, weg: [-4.6, 3.2, 6], hoch: 21, drin: 1.8, hand: 'patrone' },
    lade6: { weg: [-2, 2.8, 3], hoch: 17, gier: 13, roll: 7, offen: 17, hand: 'fort' },
    lade7: { weg: [0, 1.4, 0.6], hoch: 6 },
  },
  // (Ringe aus Licht laufen durch den Beschleuniger; schießt es, flammen auch die Runen auf)
  plasmagewehr: {
    ruhe: { glut: 2, wirbel: 0 },
    ruhe1: { glut: 2, wirbel: 1 },
    ruhe2: { glut: 2, wirbel: 2 },
    feuer: { glut: 3, wirbel: 1, weg: [0.3, 0, -1.3], hoch: 1.7, feuer: true },
    feuer1: { glut: 3, wirbel: 2, weg: [0.3, 0.1, -1.2], hoch: 1.3, gier: 0.5, feuer: true },
    rueck: { glut: 1, wirbel: 0, weg: [0.1, 0, -0.6], hoch: 0.8 },
    leer: { glut: 0, wirbel: 0, voll: false },
    lade1: { ...NACH, glut: 0, mag: 5, voll: false },
    lade2: { ...NACH, glut: 0, mag: 14, hand: 'magazin', voll: true },
    lade3: { ...NACH, glut: 0, mag: 5, hand: 'magazin', voll: true },
    lade4: { ...NACH, weg: [-4, 7.5, 2], hoch: 23, glut: 1, wirbel: 1, mag: 0, hand: 'magazin', voll: true },
    lade5: { weg: [-1.4, 1, 1], hoch: 4, roll: -8, glut: 3, wirbel: 2 },
  },
  // (solange er brennt, reißt der Schädel das Maul auf: 0, 1, 2 = so heiß ist er schon, je zwei Bilder; warm und heiss: Er kühlt wieder ab)
  laser: {
    ruhe: { glut: 1, wirbel: 0 },
    ruhe1: { glut: 1, wirbel: 1 },
    ruhe2: { glut: 1, wirbel: 2 },
    ...brennt(0, 0.3, 2),
    ...brennt(1, 0.65, 3),
    ...brennt(2, 1, 3),
    warm: { glut: 2, wirbel: 1, lauf: 0.3 },
    heiss: { glut: 2, wirbel: 2, lauf: 0.65 },
    leer: { glut: 0, voll: false },
    lade1: { ...QUER, glut: 0, mag: 3, voll: false },
    lade2: { ...QUER, glut: 0, mag: 11, hand: 'magazin', voll: true },
    lade3: { ...QUER, glut: 0, mag: 4.5, hand: 'magazin', voll: true },
    lade4: { ...QUER, weg: [-2.2, 3.7, 3], hoch: 14, glut: 1, mag: 0, hand: 'magazin', voll: true },
    lade5: { weg: [-1.4, 1, 1], hoch: 4, roll: -5, gier: 4, glut: 3, wirbel: 2, lauf: 0.5 },
  },
  // (drei Hiebe: a von rechts oben nach links unten, b mit dem Handrücken voran zurück, c von oben herab. Je dreimal: sauber, befleckt, triefend)
  machete: blutig({
    ruhe: { weg: [23, -16, 42], spitze: [-0.32, 0.23, 0.92], schneide: [-0.75, -0.6, 0.1], arm: [32, -46, 14], knick: 0.65 },
    ruhe2: { weg: [22.5, -15.5, 41], spitze: [-0.32, 0.33, 0.88], schneide: [-0.75, -0.5, 0.1], arm: [32, -46, 14], knick: 0.65 },
    holt: { weg: [22, -11, 39], spitze: [-0.02, 0.75, 0.6], schneide: [-0.85, 0, 0.4], arm: [38, -42, 14] },
    a0: { weg: [21, -5, 38], spitze: [0.28, 0.9, 0.25], schneide: [-0.85, 0.2, 0.4], arm: [42, -36, 14] },
    a1: { weg: [16, 0, 44], spitze: [0.08, 0.68, 0.7], schneide: [-0.8, -0.3, 0.4], arm: [36, -38, 14], nach: ['a0'] },
    a2: { weg: [7, -5, 48], spitze: [-0.45, 0.25, 0.85], schneide: [-0.7, -0.7, -0.1], arm: [32, -38, 14], nach: ['a0', 'a1'] },
    a3: { weg: [-6, -11, 46], spitze: [-0.85, -0.1, 0.5], schneide: [-0.3, -0.9, -0.3], arm: [28, -40, 14], nach: ['a1', 'a2'] },
    a4: { weg: [-13, -15, 41], spitze: [-0.9, -0.25, 0.25], schneide: [-0.1, -0.9, -0.3], arm: [24, -44, 14] },
    b0: { weg: [-13, -13, 40], spitze: [-0.85, 0.2, 0.4], schneide: [0.3, 0.5, 0.7], arm: [24, -44, 14] },
    b1: { weg: [-6, -9, 46], spitze: [-0.55, 0.35, 0.75], schneide: [0.6, 0.6, 0.3], arm: [26, -42, 14], nach: ['b0'] },
    b2: { weg: [6, -5, 48], spitze: [0.15, 0.4, 0.9], schneide: [0.85, 0.5, -0.1], arm: [30, -40, 14], nach: ['b0', 'b1'] },
    b3: { weg: [18, -4, 44], spitze: [0.7, 0.5, 0.5], schneide: [0.6, 0.3, -0.7], arm: [36, -38, 14], nach: ['b1', 'b2'] },
    c0: { weg: [14, 5, 38], spitze: [0.1, 0.8, -0.1], schneide: [-0.4, 0.3, 0.9], arm: [36, -34, 14] },
    c1: { weg: [11, 3, 45], spitze: [-0.03, 0.85, 0.5], schneide: [-0.6, -0.4, 0.7], arm: [34, -36, 14], nach: ['c0'] },
    c2: { weg: [9, -4, 49], spitze: [-0.12, 0.45, 0.88], schneide: [-0.55, -0.75, 0.2], arm: [32, -38, 14], nach: ['c0', 'c1'] },
    c3: { weg: [7, -11, 47], spitze: [-0.22, 0.02, 0.97], schneide: [-0.6, -0.8, -0.1], arm: [30, -40, 14], nach: ['c1', 'c2'] },
    c4: { weg: [7, -15, 45], spitze: [-0.22, -0.12, 0.96], schneide: [-0.6, -0.8, -0.1], arm: [30, -42, 14] },
  }),
  raketenwerfer: Object.assign({}, ...von(0, RW.KAMMERN + 1).reverse().map(trommel)),
  granatwerfer: Object.assign({}, ...von(0, GW.KAMMERN + 1).reverse().map(revolver)),
  // (derselbe Werfer, nur drei Kammern sind voll)
  gravitation: Object.assign({ ruhe: revolver(3).ruhe3 }, ...von(0, 4).reverse().map(revolver)),
};

/** Welche Haltungen es von ihr gibt. Mit einer in jeder Hand hat er keine frei: Zum Laden kippen beide, werfen das Magazin ab und sinken aus dem Bild */
export const haltungen = (art: Bauart, zwei: boolean): string[] => Object.keys(STAND[art]).filter((h) => !zwei || !/lade[2-5]/.test(h));

export function zeichne({ art, haltung, seite, zwei, patrone }: Ansicht): Zeichnung {
  const h = STAND[art][haltung];
  const [px, py, pz] = PLATZ[art][zwei ? 'zwei' : 'eine'];
  const [wx, wy, wz] = h.weg ?? [0, 0, 0];
  const q = art === 'machete' ? MA.steht(h.weg!, h.spitze!, h.schneide!) : stehe({ p: [seite * (px + wx), py + wy, pz + wz], hoch: h.hoch, gier: seite * (h.gier ?? 0), roll: seite * (h.roll ?? 0) });
  const W = { pistole: PI, flinte: FL, uzi: UZ, plasma: PL, chaingun: CH, doppelflinte: DF, raketenwerfer: RW, plasmagewehr: PG, laser: LA, machete: MA, granatwerfer: GW, gravitation: GW }[art];
  const vorn = at(q, W.MUENDUNG);
  return mitKorn(1, () => {
    const b = new Bank(seite);
    if (art === 'plasma') {
      const glut = h.glut ?? 0;
      if (glut) b.schein = { at: at(q, [0, 0.5, glut > 2 ? 35 : 36]), r: glut > 2 ? 26 : 6 + glut * 3, farbe: PL.SCHEIN };
    } else if (art === 'plasmagewehr') {
      if (h.glut) b.schein = { at: at(q, [0, 1, 30]), r: h.glut > 2 ? 24 : 8 + h.glut * 2, farbe: PG.SCHEIN };
    } else if (art === 'laser') {
      if (h.glut) b.schein = { at: at(q, [0, 0.5, 34]), r: 6 + h.glut * 6 + (h.lauf ?? 0) * 6, farbe: LA.SCHEIN };
    } else if (h.feuer) b.schein = { at: at(q, [0, 2.5, W.LANG + 2]), r: art === 'doppelflinte' || art === 'raketenwerfer' || art === 'granatwerfer' || art === 'gravitation' ? 24 : art === 'flinte' ? 18 : 12 };
    const mag = h.mag === undefined ? 0 : h.mag;
    if (art === 'pistole') {
      PI.pistole(b, q, { schlitten: h.lauf ?? 0, magazin: mag, seite });
      greife(b, q, seite, [2.7, -4.6, 3.2], h.feuer ? 'abzug' : 'ruhe');
      if (h.hand === 'magazin') greife(b, q, -1, [2.6, -13.4 - mag!, 2.6 - mag! * 0.17], 'faust', [30, -50, 26]);
    } else if (art === 'uzi') {
      UZ.uzi(b, q, { verschluss: h.lauf ?? 0, magazin: mag, seite });
      greife(b, q, seite, [2.7, -5.6, UZ.GRIFF + 1.5], h.feuer ? 'abzug' : 'ruhe');
      if (h.hand === 'magazin') greife(b, q, -1, [2.3, -17 - mag!, UZ.GRIFF + 0.4 - mag! * 0.1], 'faust', [30, -50, 26]);
    } else if (art === 'plasma') {
      PL.kanone(b, q, { auf: h.lauf ?? 0, glut: h.glut ?? 0, wirbel: h.wirbel ?? 0, zelle: mag, voll: h.voll ?? true });
      greife(b, q, 1, [2.7, -7.4, 0.2], h.feuer ? 'abzug' : 'ruhe');
      if (h.hand === 'magazin') greife(b, PL.anZelle(q, mag!), -1, [2.4, 3.4 - PL.ZELLE, 1.4], 'faust', [30, -50, 26]);
      else stuetze(b, q, [2.6, -6.9, 27]);
    } else if (art === 'plasmagewehr') {
      PG.gewehr(b, q, { glut: h.glut ?? 0, wirbel: h.wirbel ?? 0, zelle: mag, voll: h.voll ?? true });
      greife(b, q, 1, [2.7, -6.6, 1], h.feuer ? 'abzug' : 'ruhe');
      if (h.hand === 'magazin') greife(b, PG.anSchacht(q, mag!), -1, [2.3, -5.4, 1.4], 'faust', [30, -50, 26]);
      else stuetze(b, q, [2.6, -6.2, 28]);
    } else if (art === 'laser') {
      LA.strahler(b, q, { auf: h.lauf ?? 0, glut: h.glut ?? 0, wirbel: h.wirbel ?? 0, kristall: mag, voll: h.voll ?? true });
      greife(b, q, 1, [2.7, -7, 0.4], h.feuer ? 'abzug' : 'ruhe');
      if (h.hand === 'magazin') greife(b, LA.anSchacht(q, mag!), -1, [2.4, 3 - LA.KRISTALL, 1.4], 'faust', [30, -50, 26]);
      else stuetze(b, q, [2.6, -6.9, 27]);
    } else if (art === 'chaingun') {
      const weg = h.kiste === undefined ? ([0, 0, 0] as V3) : h.kiste;
      CH.chaingun(b, q, { dreh: h.dreh ?? 0, heiss: h.heiss ?? 0, wach: !!h.wach, gurt: h.gurt ?? true, kiste: weg, deckel: h.deckel ?? 0 });
      greife(b, q, 1, [2.7, -7.4, 0.2], h.feuer ? 'abzug' : 'ruhe');
      if (h.hand === 'magazin') greife(b, CH.anKiste(q, weg!), -1, [2.4, 0.4, 1.4], 'faust', [50, -36, 32]);
      else if (h.hand === 'deckel') greife(b, CH.aufDeckel(q), -1, [2.4, -0.4, 1.4], 'faust', [48, -34, 30]);
      else greife(b, CH.anGriff(q), -1, [2.4, -8.2, 1.4], 'faust', [22, -50, 30]);
    } else if (art === 'doppelflinte') {
      const offen = h.offen ?? 0,
        drin = h.drin === undefined ? 0 : h.drin;
      DF.doppelflinte(b, q, { offen, gespannt: h.gespannt ?? true, drin, patrone });
      greife(b, q, 1, [2.7, -7.2, 0.4], h.feuer ? 'abzug' : 'ruhe');
      const l = DF.klapp(q, offen);
      if (h.hand === 'patrone') greife(b, DF.anPaar(l, drin!), -1, [2.4, 0, 1.4], 'faust', [50, -40, 30]);
      else if (h.hand !== 'fort') stuetze(b, l, [3.2, -5.1, 12.5]);
    } else if (art === 'machete') {
      MA.machete(b, q, h.blut ?? 0);
      MA.fasse(b, q, h.arm!, h.knick);
    } else if (art === 'granatwerfer' || art === 'gravitation') {
      const sorte = art === 'gravitation' ? 'riss' : 'splitter';
      GW.granatwerfer(b, q, { voll: h.kammern!, dreh: h.gerueckt ?? 0, aus: h.aus ?? 0, sorte });
      greife(b, q, 1, [2.7, -13, -2.4], h.feuer ? 'abzug' : 'ruhe');
      if (h.hand === 'patrone') {
        const r = GW.anKammer(q, h.rest!);
        GW.patrone(b, r, sorte);
        stuetze(b, { m: q.m, o: r.o }, [2.2, -3.6, 2.2 - Math.max(0, 4 - h.rest!) * 0.9], [-34, -44, 34]);
      } else if (!h.hand) stuetze(b, q, [2.8, -7.1, 28]);
    } else if (art === 'raketenwerfer') {
      RW.werfer(b, q, { voll: h.kammern!, dreh: h.gerueckt ?? 0, glut: h.glut ?? 0 });
      greife(b, q, 1, [2.7, -9.2, 0.2], h.feuer ? 'abzug' : 'ruhe');
      if (h.hand === 'patrone') {
        const r = RW.anKammer(q, h.rest!);
        RW.rakete(b, r);
        greife(b, RW.anRakete(r, h.rest!), -1, [2.4, 0, 1.4], 'faust', [50, -40, 30]);
      } else if (!h.hand) stuetze(b, q, [2.7, -6.9, 33]);
    } else {
      const s = h.lauf ?? 0;
      FL.flinte(b, q, { schaft: s });
      greife(b, q, 1, [2.6, -7, -0.6], h.feuer ? 'abzug' : 'ruhe');
      if (!h.hand) stuetze(b, q, [2.7, -7, FL.SCHAFT + 7 - s * FL.HUB]);
      else {
        // (der Ladeschacht liegt unten im Kasten: Die Hand bringt die Patrone von links unten und drückt sie nach vorn hinein)
        const r = Math.max(0, h.rest!);
        const fuss: V3 = [-0.7 - 0.55 * r, -5.4 - 0.5 * r, 5.5 - h.rest! * 0.8];
        if (h.rest! > -3) flintenpatrone(b, q, fuss, [0.05, 0.2, 0.98], patrone, 60);
        stuetze(b, q, [fuss[0] + 2.6, fuss[1] - 2, fuss[2] + 3]);
      }
    }
    const spur = h.nach && MA.spur([...h.nach, haltung].map((n) => lage(STAND[art][n])));
    const schirm = art === 'plasmagewehr' ? PG.SCHIRM : art === 'laser' ? LA.SCHIRM : null;
    return { bild: b.zeichne(), muendung: imBild(vorn), schirm: schirm && !/lade[1-4]/.test(haltung) ? imBild(at(q, schirm)) : undefined, spur };
  }, art === 'machete' ? 224 : seite > 0 ? 200 : 247);
}
