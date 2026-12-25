// Die Maschinenpistole: eine von den beiden des Gardisten (art/gardist.ts) – ein verchromter Kasten mit vergoldeter Ziernaht,
// goldenem Spannknopf obenauf und Griffschalen aus Perlmutt; das lange Magazin steckt im Griff. Hier stehen ihre Teile und wie
// die Hände sie greifen.
//
// Raum der Waffe: x rechts, y oben, z zur Mündung; Ursprung hinten am Kasten auf Höhe des Laufs, Einheit = 1 cm.
import { emi, hex, ramp } from '../../gfx/pix';
import type { Tex, V3 } from '../puppe';
import { griff as amGriff, linke as anPistole, MESSING } from './adler';
import { type Bank, hang, type Ort, type Stoff } from './bank';
import type { Fleisch } from './fleisch';
import { hand, type Handform } from './hand';

const CHROM: Stoff = { ramp: ramp('#12151d', '#2a303c', '#4a5464', '#75828f', '#aab6be', '#e2eaec'), blank: 0.55, tief: 0.06 };
const STAHL: Stoff = { ramp: ramp('#07080d', '#13161f', '#242a36', '#3c4554', '#5f6c7e'), blank: 0.4, tief: 0.06 };
const GUMMI: Stoff = { ramp: ramp('#08080d', '#15161e', '#252731', '#3a3d4a'), blank: 0.05, tief: 0.08 };
const GOLD: Stoff = { ramp: ramp('#4a2c08', '#8a5a12', '#c8921e', '#f0c23c', '#ffeb9a'), blank: 0.5 };
const PERLMUTT: Stoff = { ramp: ramp('#4e4238', '#84766a', '#b8aa9a', '#e2d6c4', '#fbf4e6'), blank: 0.2, tief: 0.02 };

const LOCH = hex('#06060a');
const PUNKT = emi('#ff4a2a');
const WEISS = hex('#e8f0ff');

/** Wie sie gerade dasteht */
export interface Stand {
  /** Verschluss, und mit ihm der Knopf obenauf: 0 = vorn … 1 = ganz hinten */
  riegel: number;
  abzug: number;
  /** Magazin im Griff: so weit (cm) ragt es heraus – null: keins drin */
  magazin: number | null;
  voll: boolean;
}

/** So weit läuft der Knopf zurück */
export const HUB = 7;
export const MUENDUNG: V3 = [0, 0, 36];
/** Auswurf: rechts am Kasten */
export const AUSWURF: V3 = [1.9, 0.5, 15];
/** Um den Abzug wirbelt sie, wenn man sie um den Finger dreht */
export const ZAPFEN: V3 = [0, -4.9, 16.4];
/** Der Griff sitzt so weit vorn und so viel tiefer als der der Pistole: Hand und Magazin rücken mit */
const AM: V3 = [0, -0.5, 6.4];

/** Die Flanke, die man sieht, ist einen Ton heller, als das Licht sie macht */
const seite: Tex = (t) => void (Math.abs(t.nx) > 0.9 && (t.l += 0.13));

export function mp(b: Bank, q: Ort, s: Stand): void {
  // ---- Kasten: gepresstes Blech, oben abgekantet, hinten eine Kappe
  const kasten = b.teil(q, CHROM, {
    group: 1,
    tex: (t) => {
      // (die Rückseite liegt im Schatten, damit sie sich von der Seite absetzt)
      if (t.nz < -0.9) return void (t.l -= 0.2);
      seite(t);
      if (t.nx > 0.9 && t.z > 11 && t.z < 17.5 && t.y > -0.7 && t.y < 1.3) return LOCH;
    },
  });
  const Q: [number, number][] = [[-1.8, -2.5], [1.8, -2.5], [1.8, 1.2], [1.1, 2.1], [-1.1, 2.1], [-1.8, 1.2]];
  b.strang(kasten, [{ z: 0, q: Q }, { z: 25, q: Q }]);
  for (const x of [-1.8, 1.8]) {
    b.strich(kasten, [x, 1.2, 0], [x, 1.2, 25], 1);
    b.strich(kasten, [x, -2.4, 0], [x, -2.4, 25], -2);
    // Sicken im Blech
    for (let i = 0; i < 3; i++) b.strich(kasten, [x, -0.8, 18.4 + i * 1.9], [x, -2, 18.4 + i * 1.9], -2);
  }
  // die vergoldete Naht, rundherum – rechts lässt sie den Auswurf frei
  const naht = b.teil(q, GOLD, { group: 1, tex: seite });
  for (const [sd, von, bis] of [[-1, 0.8, 24.4], [1, 0.8, 10.6], [1, 17.9, 24.4]]) b.quader(naht, sd * 1.8, sd * 1.86, -0.2, 0.6, von, bis);
  const kappe = b.teil(q, STAHL, { group: 2 });
  b.quader(kappe, -1.25, 1.25, -2, 1, -0.5, 0);

  // ---- Oben: der Schlitz und darin der Spannknopf
  const schlitz = b.teil(q, STAHL, { group: 3 });
  b.quader(schlitz, -0.45, 0.45, 2.1, 2.16, 5.5, 19.5);
  const knopf = b.teil(q, GOLD, { group: 4 });
  const kz = 16.4 - s.riegel * HUB;
  b.quader(knopf, -0.5, 0.5, 2.1, 2.9, kz - 0.7, kz + 0.7);
  const K = (w: number, u: number, o: number): [number, number][] => [[-w, u], [w, u], [w, o], [-w, o]];
  b.strang(knopf, [{ z: kz - 1.3, q: K(0.8, 2.9, 3.5) }, { z: kz - 0.6, q: K(1.15, 2.7, 3.9) }, { z: kz + 0.6, q: K(1.15, 2.7, 3.9) }, { z: kz + 1.3, q: K(0.8, 2.9, 3.5) }]);

  // ---- Visier: hinten zwei Backen, vorn der Ring mit dem Korn
  const kimme = b.teil(q, STAHL, { group: 5 });
  b.quader(kimme, -1.2, 1.2, 2.1, 2.45, 1, 3);
  for (const sd of [-1, 1]) b.platte(kimme, [[1, 2.3], [3, 2.3], [2.6, 3.5], [1.4, 3.5]], sd * 0.6, sd * 1.2);
  for (const x of [-0.9, 0.9]) b.strich(kimme, [x, 2.9, 1], [x, 2.9, 1], 0, WEISS);
  const korn = b.teil(q, STAHL, { group: 6 });
  for (const sd of [-1, 1]) b.platte(korn, [[22, 2], [24.4, 2], [24, 4.1], [22.5, 4.1]], sd * 0.85, sd * 1.35);
  const stift = b.teil(q, STAHL, { group: 6, tex: (t) => (t.nz < -0.5 && t.y > 2.6 ? PUNKT : undefined) });
  b.quader(stift, -0.4, 0.4, 2.1, 3.7, 22.8, 23.6);

  // ---- Lauf: Überwurfmutter und ein kurzes Stück Rohr
  const mutter = b.teil(q, STAHL, { group: 7 });
  b.rohr(mutter, [0, 0, 25], [0, 0, 29], 1.9, 1.8, 12);
  const lauf = b.teil(q, CHROM, { group: 8, tex: (t) => (t.nz > 0.9 && Math.hypot(t.x, t.y) < 0.65 ? LOCH : undefined) });
  b.rohr(lauf, [0, 0, 29], [0, 0, 36], 1.15, 1.1, 12);

  // ---- Handschutz vorn, Abzugsgehäuse, Bügel, Abzug
  const schutz = b.teil(q, GUMMI, { group: 9, tex: seite });
  const V = (k: number): [number, number][] => [[-1.4 * k, -5.7], [1.4 * k, -5.7], [2 * k, -4.8], [2 * k, -2.5], [-2 * k, -2.5], [-2 * k, -4.8]];
  b.strang(schutz, [{ z: 18.2, q: V(0.92) }, { z: 19, q: V(1) }, { z: 25.4, q: V(1) }, { z: 26.2, q: V(0.92) }]);
  for (let i = 0; i < 3; i++) for (const x of [-2, 2]) b.strich(schutz, [x, -2.8, 20.2 + i * 1.9], [x, -4.7, 20.2 + i * 1.9], 1);
  const haus = b.teil(q, { ...CHROM, tief: 0.18 }, { group: 10 });
  b.platte(haus, [[5.4, -2.5], [18.6, -2.5], [18.6, -3.5], [12.8, -4.1], [5.8, -4.1]], -1.35, 1.35);
  b.platte(haus, [[12.8, -7.3], [18.2, -7.5], [18.4, -6.7], [12.8, -6.5]], -0.6, 0.6);
  b.platte(haus, [[17.7, -6.9], [18.7, -7.3], [18.6, -3.3], [17.8, -3.3]], -0.6, 0.6);
  const abzug = b.teil(q, GOLD, { group: 11 });
  const az = -s.abzug * 0.9;
  b.platte(abzug, [[15.7, -3.7], [16.7, -3.7], [16.6 + az, -5], [16.9 + az, -6.1], [16.2 + az, -6.1], [15.5 + az, -5]], -0.42, 0.42);

  // ---- Griff: Chrom, darauf Schalen aus Perlmutt mit goldener Medaille
  const g = hang(q, AM);
  const rahmen = b.teil(g, { ...CHROM, tief: 0.14 }, { group: 12 });
  const G: [number, number][] = [[0.2, -3.4], [6.2, -3.4], [5.3, -6.4], [3.9, -13], [-1.4, -12.8], [0, -6.4]];
  b.platte(rahmen, G, -1.1, 1.1);
  const schale = b.teil(g, PERLMUTT, {
    group: 12,
    tex: (t) => {
      if (Math.abs(t.nx) > 0.7 && Math.hypot(t.z - 2.8, t.y + 6) < 0.75) return void ((t.ramp = GOLD.ramp), (t.l = 0.7));
      seite(t);
    },
  });
  for (const sd of [-1, 1]) b.platte(schale, [[0.9, -4], [5.3, -4], [4.6, -6.5], [3.3, -12.3], [-0.6, -12.2], [0.7, -6.4]], sd * 1.1, sd * 1.4);

  if (s.magazin !== null) magazin(b, q, s.magazin, s.voll);
}

/** So lang ist das Magazin (cm, ab der Oberkante des Griffs): es ragt weit aus ihm heraus */
const LANG = 21.5;
/** Das Magazin, wie es im Griff steckt – `raus` cm herausgezogen; ist es leer, fehlen die Patronen */
export function magazin(b: Bank, q: Ort, raus: number, voll = true): void {
  const o = hang(q, [AM[0], AM[1] - 0.978 * raus, AM[2] - 0.208 * raus]);
  const m = b.teil(o, STAHL, { group: 13, tex: seite });
  const oben = raus > 0 ? -3.6 : -13;
  const zu = (y: number): number => 3.3 + (y + 3.6) * 0.21;
  b.platte(m, [[zu(oben) - 2, oben], [zu(oben) + 2, oben], [zu(-LANG) + 2, -LANG], [zu(-LANG) - 2, -LANG]], -1.05, 1.05);
  // Schaulöcher: dahinter blitzt das Messing
  for (let i = 0; i < 9; i++) {
    const y = -5.4 - i * 1.9;
    if (y > oben - 0.8 || y < -LANG + 0.8) continue;
    for (const x of [-1.05, 1.05]) b.strich(m, [x, y, zu(y) + 0.2], [x, y, zu(y) + 1], 0, voll ? MESSING.ramp[3] : LOCH);
  }
  const boden = b.teil(o, CHROM, { group: 13 });
  b.platte(boden, [[zu(-LANG) - 2.3, -LANG], [zu(-LANG) + 2.4, -LANG - 0.1], [zu(-LANG) + 2.4, -LANG - 0.9], [zu(-LANG) - 2.3, -LANG - 0.8]], -1.35, 1.35);
  if (raus <= 0 || !voll) return;
  // die oberste Patrone
  const p = b.teil(o, MESSING, { group: 14 });
  b.rohr(p, [0, -3.3, 1.6], [0, -3.1, 4], 0.62, 0.62);
  b.rohr(p, [0, -3.1, 4], [0, -3, 5.4], 0.58, 0.2);
}

// ---------------------------------------------------------------- Die Hände

/** Die am Griff, wie bei der Pistole (`seite` −1: die linke); `locker` 0..1: sie öffnet sich, und die Waffe wirbelt um den Zeigefinger */
export const griff = (f: Fleisch, q: Ort, seite: 1 | -1, abzug: number, locker: number): Ort => amGriff(f, hang(q, AM), seite, { abzug, daumen: 0, locker });

/** Die linke von unten am Handschutz: er liegt quer in der Handfläche, der Daumen links daran entlang, die Finger kommen rechts hoch */
const AM_SCHUTZ: Handform = {
  o: [-6, -7.4, -0.4],
  hin: [0.9, 0.2, 0.38],
  ruecken: [0.14, -0.98, 0.12],
  finger: [
    [36, 66, 40, 3],
    [38, 68, 40, 0],
    [40, 70, 40, -2],
    [44, 72, 40, -5],
  ],
  daumen: [[0.3, 0.85, -0.42], [0.7, 0.7, -0.1], [0.6, 0.8, 0.1]],
  nagel: [0.1, -0.95, -0.3],
};

/** Die linke: vorn am Handschutz; hält ein Magazin am unteren Ende oder drückt es hinein; zieht den Knopf zurück */
export function linke(f: Fleisch, q: Ort, wo: 'schutz' | 'magazin' | 'knopf', flach: number, riegel: number): Ort {
  if (wo === 'schutz') return hand(f, hang(q, [0, -1.1, 22.4]), -1, AM_SCHUTZ);
  if (wo === 'magazin') return anPistole(f, hang(q, [AM[0], AM[1] - (LANG - 13.4), AM[2] - (LANG - 13.4) * 0.21]), 'magazin', flach, 0);
  return anPistole(f, hang(q, [0, 1.4, 11 - riegel * HUB]), 'schlitten', 0, 0);
}
