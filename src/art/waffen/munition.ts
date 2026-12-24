// Munition zum Aufheben, so gezeichnet wie die Waffen (bank.ts): eine Handvoll loser Patronen, ein volles Magazin, eine
// Schachtel – und die Waffe selbst, der sie gehört. Jede Waffe hat ihre eigene Sorte – hier das Kaliber .50 der Pistole. Eine
// neue kommt unten in MUNITION dazu.
//
// Jedes Stück gibt es in mehreren Drehungen: so überschlägt es sich, wenn es einem Gegner aus der Hand fliegt, und das
// letzte Bild zeigt es, wie es am Boden liegt.
import { hex, ramp } from '../../gfx/pix';
import { rot, type M3, type Tex, type V3 } from '../puppe';
import { magazin, MESSING, waffe } from './adler';
import { Bank, hang, type Bild, type Ort, type Stoff } from './bank';

const KUPFER: Stoff = { ramp: ramp('#3a170c', '#7c3a1c', '#b96a38', '#eeaa70'), blank: 0.3 };
const PAPPE: Stoff = { ramp: ramp('#3c1210', '#6e1f1a', '#a03226', '#c94a34', '#e87a56'), blank: 0.05 };
const INNEN: Stoff = { ramp: ramp('#1c0c08', '#38190f', '#5a2c1a', '#7d4428'), blank: 0 };
const SCHILD = hex('#f2e2b0');
const TINTE = hex('#2a1410');

export type Sorte = 'fuenfzig';
/** was man findet: ein paar lose Patronen, ein volles Magazin, eine Schachtel – oder die Waffe, geladen */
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

/** 50 – ein Zeichen je Punkt der Zeichnung */
const FUENFZIG = ['### ###', '#.. #.#', '##. #.#', '..# #.#', '##. ###'];

/** Schachtel mit offenem Deckel: darin stehen die Patronen in Reih und Glied, vorn klebt das Schild */
function schachtel(b: Bank, q: Ort): void {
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
  FUENFZIG.forEach((z, y) => [...z].forEach((c, x) => c === '#' && b.strich(s, [(x - 3) * 0.64, -1.6 - y * 0.7, -Z - 0.05], [(x - 3) * 0.64, -1.6 - y * 0.7, -Z - 0.05], 0, TINTE)));
  for (let r = 0; r < 2; r++) for (let n = 0; n < 4; n++) patrone(b, hang(q, [-4.2 + n * 2.8, 0.9, -1.7 + r * 3.2], rot(0, -90, 0)), 10 + (r * 4 + n) * 2, 1.12, 0.3);
}

/** So steht oder liegt jedes am Boden: Drehung (`um`: so weit im Überschlag), Entfernung (cm, macht die Größe), Mitte des Körpers */
const ART: Record<Fund, { bau: (b: Bank, q: Ort) => void; r: V3; um: number; z: number; mitte: V3 }> = {
  lose: { bau: lose, r: [0, 40, 0], um: 0, z: 60, mitte: [0, 0.3, 0] },
  // (es liegt auf der Seite, durch die Schaulöcher blitzt das Messing)
  magazin: { bau: (b, q) => magazin(b, q, 0.01), r: [62, 28, -40], um: 0.5, z: 82, mitte: [0, -8.4, 1.9] },
  schachtel: { bau: schachtel, r: [16, -24, 0], um: 0, z: 90, mitte: [0, -1.4, 0] },
  // (auf der Seite, die Mündung nach links)
  waffe: { bau: (b, q) => waffe(b, q, { schlitten: 0, hahn: 0, abzug: 0, magazin: 0 }), r: [-73, -8, -45], um: 0, z: 104, mitte: [0, -4, 12] },
};

const EINS: M3 = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/** Bild n eines Fundes: 0 … FLUG−1 im Flug, FLUG = am Boden */
function zeichne(f: Fund, n: number): Bild {
  const a = ART[f];
  const b = new Bank();
  const t = a.um + (n < FLUG ? n / FLUG : 0);
  const q = hang(hang({ o: [0, 0, a.z], m: EINS }, [0, 0, 0], rot(0, t * 360, t * 360)), [0, 0, 0], rot(...a.r));
  a.bau(b, hang(q, [-a.mitte[0], -a.mitte[1], -a.mitte[2]]));
  return b.zeichne();
}

/** Je Sorte: wie ein Fund aussieht */
const MUNITION: Record<Sorte, (f: Fund, n: number) => Bild> = { fuenfzig: zeichne };

const fertig = new Map<string, Bild>();
/** Bild n eines Fundes, einmal gezeichnet und behalten */
export function fund(s: Sorte, f: Fund, n: number): Bild {
  const key = s + f + n;
  let b = fertig.get(key);
  if (!b) fertig.set(key, (b = MUNITION[s](f, n)));
  return b;
}

const rest = (Object.keys(MUNITION) as Sorte[]).flatMap((s) => (Object.keys(ART) as Fund[]).flatMap((f) => Array.from({ length: FLUG + 1 }, (_, i): [Sorte, Fund, number] => [s, f, FLUG - i])));
/** Zeichnet das nächste Bild auf Vorrat. false: es sind alle da. */
export function vorrat(): boolean {
  const next = rest.shift();
  if (next) fund(...next);
  return rest.length > 0;
}
