// Munition zum Aufheben, so gezeichnet wie die Waffen (bank.ts): eine Handvoll loser Patronen, ein volles Magazin, eine
// Schachtel – und die Waffe selbst, der sie gehört. Jede Waffe hat ihre eigene Sorte: Kaliber .50 für die Pistole, Kaliber 12
// für die Flinte, 9 mm für die Maschinenpistole. Eine neue kommt unten in ART dazu.
//
// Jedes Stück gibt es in mehreren Drehungen: so überschlägt es sich, wenn es einem Gegner aus der Hand fliegt, und das
// letzte Bild zeigt es, wie es am Boden liegt.
import { hex, ramp } from '../../gfx/pix';
import { rot, type M3, type Tex, type V3 } from '../puppe';
import { magazin, MESSING, waffe } from './adler';
import { Bank, hang, mitKorn, type Bild, type Ort, type Stoff } from './bank';
import { flinte, patrone as schrot } from './keiler';
import { magazin as stange, mp } from './wespe';

const KUPFER: Stoff = { ramp: ramp('#3a170c', '#7c3a1c', '#b96a38', '#eeaa70'), blank: 0.3 };
const PAPPE: Stoff = { ramp: ramp('#3c1210', '#6e1f1a', '#a03226', '#c94a34', '#e87a56'), blank: 0.05 };
/** Die Schachtel für Schrot: grün, damit man sie von weitem unterscheidet */
const PAPPE12: Stoff = { ramp: ramp('#0c2018', '#173a28', '#25593a', '#3a7d4e', '#62a86a'), blank: 0.05 };
/** ... und blau für die 9 mm */
const PAPPE9: Stoff = { ramp: ramp('#0e1630', '#1a2a54', '#28437e', '#3c64a8', '#6c94cc'), blank: 0.05 };
const GUMMI: Stoff = { ramp: ramp('#08090d', '#141720', '#242936', '#3a4252'), blank: 0.1 };
const INNEN: Stoff = { ramp: ramp('#1c0c08', '#38190f', '#5a2c1a', '#7d4428'), blank: 0 };
const SCHILD = hex('#f2e2b0');
const TINTE = hex('#2a1410');

export type Sorte = 'fuenfzig' | 'kaliber12' | 'neun';
/** was man findet: ein paar lose Patronen, ein volles Magazin (für die Flinte: einen Halter voll), eine Schachtel – oder die Waffe, geladen */
export type Fund = 'lose' | 'magazin' | 'schachtel' | 'waffe';

/** Bilder im Flug; danach kommt noch eines: am Boden */
export const FLUG = 8;

/** Eine Patrone: steht im eigenen Raum längs z, die Spitze vorn. `hell` hebt sie an, wo sie im Schatten steckt. */
function patrone(b: Bank, q: Ort, gruppe: number, r = 0.72, hell = 0): void {
  const tex: Tex = (t) => void (t.l += hell);
  const m = b.teil(q, MESSING, { group: gruppe, tex });
  b.rohr(m, [0, 0, -2], [0, 0, 1], r, r, 10);
  b.rohr(m, [0, 0, -2.35], [0, 0, -2.05], r * 1.12, r * 1.12, 10);
  const k = b.teil(q, KUPFER, { group: gruppe, tex });
  b.rohr(k, [0, 0, 1], [0, 0, 1.9], r * 0.92, r * 0.72, 10);
  b.rohr(k, [0, 0, 1.9], [0, 0, 2.4], r * 0.72, r * 0.2, 10);
}

/** Vier Patronen: am Boden kreuz und quer, im Flug als lockerer Schwarm */
function lose(b: Bank, q: Ort): void {
  const L: [V3, V3][] = [
    [[-3.4, 0, 0.6], [58, 0, 0]],
    [[2.9, 0, -1.4], [-66, 0, 0]],
    [[-0.3, 0, -2.6], [98, 0, 0]],
    [[0.5, 0.4, 2.8], [28, 0, 0]],
  ];
  L.forEach(([p, r], i) => patrone(b, hang(q, p, rot(...r)), 20 + i * 2, 0.86));
}

/** Sechs kleine, dicht beieinander */
function kleine(b: Bank, q: Ort): void {
  const L: [V3, V3][] = [
    [[-3.8, 0, 0.4], [52, 0, 0]],
    [[3.3, 0, -1], [-60, 0, 0]],
    [[-0.9, 0, -2.9], [102, 0, 0]],
    [[0.4, 0.3, 2.6], [20, 0, 0]],
    [[-1.6, 0, 1.2], [76, 0, 0]],
    [[1.6, 0, 0.4], [-28, 0, 0]],
  ];
  L.forEach(([p, r], i) => patrone(b, hang(q, p, rot(...r)), 20 + i * 2, 0.66));
}

/** Zwei Schrotpatronen, und eine quer davor */
function loserSchrot(b: Bank, q: Ort): void {
  const L: [V3, V3][] = [
    [[-3.6, 0, 1.8], [64, 0, 0]],
    [[1, 0, 2.6], [104, 0, 0]],
    [[-0.6, 0.2, -2.8], [38, 0, 0]],
  ];
  L.forEach(([p, r], i) => schrot(b, hang(q, p, rot(...r)), 20 + i * 2, 1.25, 5.6, 0.12));
}

/** Der Halter vom Kasten der Flinte, abgerissen: vier Patronen in Schlaufen */
function halter(b: Bank, q: Ort): void {
  const g = b.teil(q, GUMMI, { group: 1 });
  b.quader(g, -6.6, 6.6, -0.5, 0, -2.6, 2.6);
  for (let i = 0; i < 4; i++) schrot(b, hang(q, [-4.8 + i * 3.2, 1.1, -3.6]), 20 + i * 2, 1.3, 7, 0.1);
  const s = b.teil(q, GUMMI, { group: 3 });
  b.quader(s, -6.6, 6.6, 1.9, 2.5, -0.3, 1.1);
}

/** Was auf dem Schild steht – ein Zeichen je Punkt der Zeichnung */
const FUENFZIG = ['### ###', '#.. #.#', '##. #.#', '..# #.#', '##. ###'];
const NEUN = ['..###..', '..#.#..', '..###..', '....#..', '..###..'];
const ZWOELF = ['.#. ##.', '##. ..#', '.#. .#.', '.#. #..', '### ###'];

/** Schachtel mit offenem Deckel: darin stehen die Patronen in Reih und Glied, vorn klebt das Schild */
const schachtel = (PAPPE: Stoff, zeichen: string[], patronen: (b: Bank, q: Ort) => void) => (b: Bank, q: Ort): void => {
  const X = 6.2,
    Y = 5.6,
    Z = 3.9;
  const k = b.teil(q, PAPPE, { group: 1 });
  b.quader(k, -X, X, -Y, 0, -Z, Z);
  const i = b.teil(q, INNEN, { group: 2 });
  b.quader(i, -X + 0.4, X - 0.4, 0, 0.1, -Z + 0.4, Z - 0.4);
  // der Deckel ist nach hinten aufgeklappt
  const d = b.teil(hang(q, [0, 0, Z], rot(0, -58, 0)), PAPPE, { group: 3 });
  b.quader(d, -X, X, 0, 0.4, 0, 5.6);
  const s = b.teil(q, { ramp: [SCHILD, SCHILD], blank: 0 }, { group: 1 });
  b.quader(s, -3.5, 3.5, -5.2, -0.8, -Z - 0.05, -Z);
  zeichen.forEach((z, y) => [...z].forEach((c, x) => c === '#' && b.strich(s, [(x - 3) * 0.64, -1.6 - y * 0.7, -Z - 0.05], [(x - 3) * 0.64, -1.6 - y * 0.7, -Z - 0.05], 0, TINTE)));
  patronen(b, q);
};
const stehen50 = (b: Bank, q: Ort): void => {
  for (let r = 0; r < 2; r++) for (let n = 0; n < 4; n++) patrone(b, hang(q, [-4.2 + n * 2.8, 0.9, -1.7 + r * 3.2], rot(0, -90, 0)), 10 + (r * 4 + n) * 2, 1.12, 0.3);
};
/** (die Böden nach oben: so sieht man das Messing) */
const stehen12 = (b: Bank, q: Ort): void => {
  for (let r = 0; r < 2; r++) for (let n = 0; n < 4; n++) schrot(b, hang(q, [-4.2 + n * 2.8, 2.6, -1.7 + r * 3.2], rot(0, 90, 0)), 10 + (r * 4 + n) * 2, 1.25, 5, 0.25);
};

const stehen9 = (b: Bank, q: Ort): void => {
  for (let r = 0; r < 3; r++) for (let n = 0; n < 5; n++) patrone(b, hang(q, [-4.6 + n * 2.3, 0.4, -2.4 + r * 2.3], rot(0, -90, 0)), 10 + (r * 5 + n) * 2, 0.85, 0.3);
};

/** So steht oder liegt jedes am Boden: Drehung (`um`: so weit im Überschlag), Entfernung (cm, macht die Größe), Mitte des Körpers */
type Stueck = { bau: (b: Bank, q: Ort) => void; r: V3; um: number; z: number; mitte: V3 };
const FUENFZIGER: Record<Fund, Stueck> = {
  lose: { bau: lose, r: [0, 40, 0], um: 0, z: 60, mitte: [0, 0.3, 0] },
  // (es liegt auf der Seite, durch die Schaulöcher blitzt das Messing)
  magazin: { bau: (b, q) => magazin(b, q, 0.01), r: [62, 28, -40], um: 0.5, z: 82, mitte: [0, -8.4, 1.9] },
  schachtel: { bau: schachtel(PAPPE, FUENFZIG, stehen50), r: [16, -24, 0], um: 0, z: 90, mitte: [0, -1.4, 0] },
  // (auf der Seite, die Mündung nach links)
  waffe: { bau: (b, q) => waffe(b, q, { schlitten: 0, hahn: 0, abzug: 0, magazin: 0 }), r: [-73, -8, -45], um: 0, z: 104, mitte: [0, -4, 12] },
};
const ZWOELFER: Record<Fund, Stueck> = {
  lose: { bau: loserSchrot, r: [0, 40, 0], um: 0, z: 62, mitte: [0, 0.3, 0] },
  magazin: { bau: halter, r: [-24, 46, 0], um: 0.5, z: 78, mitte: [0, 0.6, 0] },
  schachtel: { bau: schachtel(PAPPE12, ZWOELF, stehen12), r: [16, -24, 0], um: 0, z: 90, mitte: [0, -1.4, 0] },
  // (ihre linke Seite nach oben: man sieht die roten Patronen im Halter)
  waffe: { bau: (b, q) => flinte(b, q, { schaft: 0, abzug: 0, halter: 4 }), r: [-76, -6, -40], um: 0, z: 168, mitte: [0, -4, 26] },
};
const NEUNER: Record<Fund, Stueck> = {
  lose: { bau: kleine, r: [0, 40, 0], um: 0, z: 60, mitte: [0, 0.3, 0] },
  magazin: { bau: (b, q) => stange(b, q, 0.01), r: [62, 28, -40], um: 0.5, z: 98, mitte: [0, -13, 8] },
  schachtel: { bau: schachtel(PAPPE9, NEUN, stehen9), r: [16, -24, 0], um: 0, z: 90, mitte: [0, -1.4, 0] },
  waffe: { bau: (b, q) => mp(b, q, { riegel: 0, abzug: 0, magazin: 0, voll: true }), r: [-73, -8, -40], um: 0, z: 128, mitte: [0, -7, 15] },
};
/** Je Sorte: wie ihre Funde aussehen */
const ART: Record<Sorte, Record<Fund, Stueck>> = { fuenfzig: FUENFZIGER, kaliber12: ZWOELFER, neun: NEUNER };

const EINS: M3 = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/** Bild n eines Fundes: 0 … FLUG−1 im Flug, FLUG = am Boden */
function zeichne(s: Sorte, f: Fund, n: number): Bild {
  const a = ART[s][f];
  const b = new Bank();
  const t = a.um + (n < FLUG ? n / FLUG : 0);
  const q = hang(hang({ o: [0, 0, a.z], m: EINS }, [0, 0, 0], rot(0, t * 360, t * 360)), [0, 0, 0], rot(...a.r));
  a.bau(b, hang(q, [-a.mitte[0], -a.mitte[1], -a.mitte[2]]));
  return b.zeichne();
}

const fertig = new Map<string, Bild>();
/** Bild n eines Fundes, einmal gezeichnet und behalten */
export function fund(s: Sorte, f: Fund, n: number): Bild {
  const key = s + f + n;
  let b = fertig.get(key);
  // (sie liegen in der Welt, neben den Gegnern: immer in deren grobem Korn)
  if (!b) fertig.set(key, (b = mitKorn(2, () => zeichne(s, f, n))));
  return b;
}

const rest = (Object.keys(ART) as Sorte[]).flatMap((s) => (Object.keys(ART[s]) as Fund[]).flatMap((f) => Array.from({ length: FLUG + 1 }, (_, i): [Sorte, Fund, number] => [s, f, FLUG - i])));
/** Zeichnet das nächste Bild auf Vorrat. false: es sind alle da. */
export function vorrat(): boolean {
  const next = rest.shift();
  if (next) fund(...next);
  return rest.length > 0;
}
