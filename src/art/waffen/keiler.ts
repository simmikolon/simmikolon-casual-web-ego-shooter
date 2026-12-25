// Die Flinte: eine Vorderschaft-Repetierflinte im Kaliber 12, dieselbe, die der Brecher trägt (art/brecher.ts) – schwarzer
// Stahl, Hitzeschild über dem Lauf, Vorderschaft und Griff aus Nussbaum, links am Kasten ein Halter mit vier roten Patronen.
// Hier stehen ihre Teile und wie die Hände sie greifen.
//
// Raum der Waffe: x rechts, y oben, z zur Mündung; Ursprung hinten am Kasten auf Höhe des Laufs, Einheit = 1 cm.
import { hex, ramp } from '../../gfx/pix';
import type { Tex, V3 } from '../puppe';
import { griff as amGriff, MESSING } from './adler';
import { type Bank, hang, type Ort, type Stoff } from './bank';
import type { Fleisch } from './fleisch';
import { hand, zwischen, type Handform } from './hand';

const STAHL: Stoff = { ramp: ramp('#0a0c12', '#181c26', '#2b3140', '#454f62', '#6c7a90', '#a3b1c4'), blank: 0.5, tief: 0.06 };
const ROHR: Stoff = { ramp: ramp('#07080d', '#12151d', '#222732', '#39414f', '#5a6677'), blank: 0.4, tief: 0.08 };
const HOLZ: Stoff = { ramp: ramp('#1c0a08', '#36140d', '#572415', '#7c3a1e', '#a4562c', '#cf8148'), blank: 0.35, tief: 0.05 };
export const PAPPROT: Stoff = { ramp: ramp('#4a0a0c', '#8c1814', '#c92e1e', '#ee5a38', '#ff9468'), blank: 0.25 };

const LOCH = hex('#06060a');
const HELL = hex('#ffe9a8');

/** Wie sie gerade dasteht */
export interface Stand {
  /** Vorderschaft: 0 = vorn … 1 = ganz hinten */
  schaft: number;
  abzug: number;
  /** Patronen im Halter am Kasten */
  halter: number;
}

/** So weit läuft der Vorderschaft zurück */
export const HUB = 9;
export const MUENDUNG: V3 = [0, 0, 58];
/** Auswurf: rechts am Kasten */
export const AUSWURF: V3 = [2, 0.4, 10];

/** Die linke Flanke sieht man immer: sie ist einen Ton heller, als das Licht sie macht */
const seite: Tex = (t) => void (t.nx < -0.9 && (t.l += 0.12));

/** Eine Schrotpatrone: steht im eigenen Raum längs z, vorn die Hülse mit dem Stern, hinten der Messingboden */
export function patrone(b: Bank, q: Ort, gruppe: number, r = 1, L = 6, hell = 0): void {
  const tex: Tex = (t) => void (t.l += hell);
  const m = b.teil(q, MESSING, { group: gruppe, tex });
  b.rohr(m, [0, 0, 0], [0, 0, L * 0.26], r, r, 10);
  b.rohr(m, [0, 0, -0.25], [0, 0, 0], r * 1.12, r * 1.12, 10);
  const h = b.teil(q, PAPPROT, { group: gruppe, tex });
  b.rohr(h, [0, 0, L * 0.26], [0, 0, L], r, r * 0.94, 10);
}

export function flinte(b: Bank, q: Ort, s: Stand): void {
  // ---- Kasten: oben abgekantet, unten offen
  const kasten = b.teil(q, STAHL, {
    group: 1,
    tex: (t) => {
      seite(t);
      if (t.nz < -0.9) t.l -= 0.1;
      // Ladeöffnung
      if (t.ny < -0.9 && t.z > 5 && t.z < 13.5 && Math.abs(t.x) < 1.15) return LOCH;
    },
  });
  const Q: [number, number][] = [[-1.75, -4.2], [1.75, -4.2], [1.75, 0.9], [1, 1.9], [-1, 1.9], [-1.75, 0.9]];
  b.strang(kasten, [{ z: 0, q: Q }, { z: 18, q: Q }]);
  b.strich(kasten, [-1.75, 0.9, 0], [-1.75, 0.9, 18], 1);
  b.strich(kasten, [-1.75, -4.1, 0], [-1.75, -4.1, 18], -2);
  // Visierschiene mit Kimme
  const schiene = b.teil(q, ROHR, { group: 2 });
  b.quader(schiene, -0.6, 0.6, 1.9, 2.3, 1, 17);
  b.quader(schiene, -1.1, -0.4, 1.9, 3, 1.2, 2.4);
  b.quader(schiene, 0.4, 1.1, 1.9, 3, 1.2, 2.4);

  // ---- Halter an der linken Flanke: vier Patronen, die Böden nach unten
  const halter = b.teil(q, ROHR, { group: 3 });
  b.quader(halter, -2.2, -1.75, -2.6, -0.4, 2.6, 15.4);
  for (let i = 0; i < 4; i++) {
    if (i >= s.halter) continue;
    const z = 4.2 + i * 3.1;
    patrone(b, hang(q, [-2.9, -3.9, z], [[1, 0, 0], [0, 0, 1], [0, 1, 0]]), 20 + i * 2, 1.12, 5.4);
  }

  // ---- Lauf, Hitzeschild, Magazinrohr
  const lauf = b.teil(q, ROHR, { group: 5, tex: (t) => (t.nz > 0.9 && Math.hypot(t.x, t.y) < 1.05 ? LOCH : undefined) });
  b.rohr(lauf, [0, 0, 18], [0, 0, 55], 1.2, 1.15, 12);
  b.rohr(lauf, [0, 0, 54.5], [0, 0, 58], 1.65, 1.65, 12);
  const schild = b.teil(q, STAHL, { group: 5 });
  const S: [number, number][] = [[-1.7, -0.5], [1.7, -0.5], [1.7, 0.8], [0.9, 1.75], [-0.9, 1.75], [-1.7, 0.8]];
  b.strang(schild, [{ z: 18, q: S }, { z: 42, q: S }]);
  for (let i = 0; i < 5; i++) b.strich(schild, [-1.3, 1.28, 20.6 + i * 4.4], [-1.3, 1.28, 22.6 + i * 4.4], 0, LOCH);
  b.strich(schild, [-1.7, 0.8, 42], [-1.7, -0.5, 42], -2);
  const rohr = b.teil(q, ROHR, { group: 6 });
  b.rohr(rohr, [0, -2.75, 18], [0, -2.75, 50], 1.3, 1.3, 12);
  b.rohr(rohr, [0, -2.75, 50], [0, -2.75, 52], 1.5, 1.35, 12);
  const schelle = b.teil(q, STAHL, { group: 7 });
  b.quader(schelle, -1.5, 1.5, -4, 1.3, 45, 46.8);
  // Korn aus Messing
  const korn = b.teil(q, MESSING, { group: 8, tex: (t) => (t.nz < -0.5 ? HELL : undefined) });
  b.platte(korn, [[54.6, 1.6], [56.6, 1.6], [56.4, 3.1], [54.9, 3.1]], -0.5, 0.5);

  // ---- Vorderschaft: Nussbaum mit Rillen, gleitet auf dem Magazinrohr
  const z0 = 24 - s.schaft * HUB;
  const holz = b.teil(q, HOLZ, { group: 10, tex: seite });
  const V: [number, number][] = [[-1.6, -5.2], [1.6, -5.2], [2.5, -4], [2.5, -1.6], [1.9, -0.7], [-1.9, -0.7], [-2.5, -1.6], [-2.5, -4]];
  const enden = V.map(([x, y]): [number, number] => [x * 0.86, -2.9 + (y + 2.9) * 0.86]);
  b.strang(holz, [{ z: z0, q: enden }, { z: z0 + 1.2, q: V }, { z: z0 + 15, q: V }, { z: z0 + 16, q: enden }]);
  for (let i = 0; i < 6; i++) b.strich(holz, [-2.5, -1.7, z0 + 2.6 + i * 2.2], [-2.5, -3.9, z0 + 2.6 + i * 2.2], -2);
  // die Schubstange läuft vom Schaft in den Kasten
  const stange = b.teil(q, STAHL, { group: 9 });
  b.quader(stange, -1.9, -1.5, -2, -1.2, 12, z0 + 1);

  // ---- Abzug, Bügel, Griff
  const buegel = b.teil(q, STAHL, { group: 11 });
  b.platte(buegel, [[-0.2, -7.2], [5.6, -7.2], [5.8, -6.5], [-0.2, -6.5]], -0.6, 0.6);
  b.platte(buegel, [[5, -6.8], [6, -7], [6, -4], [5.2, -4]], -0.6, 0.6);
  const abzug = b.teil(q, STAHL, { group: 12 });
  const az = -s.abzug * 0.9;
  b.platte(abzug, [[2.6, -4], [3.5, -4], [3.4 + az, -5.2], [3.7 + az, -6.1], [3 + az, -6.1], [2.4 + az, -5.2]], -0.4, 0.4);
  const griff = b.teil(q, HOLZ, { group: 13, tex: seite });
  b.platte(griff, [[-6, -3.4], [-1.2, -4.1], [-1.6, -6.6], [-3.2, -13.4], [-8.4, -13], [-6.8, -6.6]], -1.35, 1.35);
  // der Hals: ein abgesägter Schaft, oben abgekantet
  const H = (w: number, o: number, u: number): [number, number][] => [[-w, u], [w, u], [w, o - 0.9], [w * 0.55, o], [-w * 0.55, o], [-w, o - 0.9]];
  b.strang(griff, [{ z: -7.6, q: H(1.1, -1.4, -4) }, { z: -6.6, q: H(1.4, -0.9, -4.4) }, { z: 0, q: H(1.6, 1.3, -4.2) }]);
}

// ---------------------------------------------------------------- Die Hände

/** Die rechte am Griff: wie bei der Pistole, nur sitzt der Griff hier weiter hinten */
export const rechte = (f: Fleisch, q: Ort, abzug: number): Ort => amGriff(f, hang(q, [0, -0.6, -6.6]), 1, { abzug, daumen: 0 });

/** Die linke trägt den Vorderschaft: er liegt quer in der Handfläche, der Daumen links, die Finger kommen rechts wieder hoch */
const AM_SCHAFT: Handform = {
  o: [-6.4, -7.5, 0],
  hin: [0.92, 0.16, 0.36],
  ruecken: [0.1, -0.98, 0.1],
  finger: [
    [34, 62, 36, 3],
    [36, 64, 38, 0],
    [38, 66, 38, -2],
    [42, 68, 38, -5],
  ],
  daumen: [[0.51, 0.69, -0.52], [0.81, 0.5, -0.31], [0.93, 0.37, 0]],
  nagel: [0.39, -0.87, -0.39],
};
/**
 * ... und trägt eine Patrone: die Handfläche zum Spieler, sie liegt quer auf den Fingern, und ihre rote Spitze schaut vorn
 * heraus (Raum der Patrone)
 */
const AN_PATRONE: Handform = {
  o: [-6, -10.4, 0.4],
  hin: [0.62, 0.78, 0.1],
  ruecken: [0.78, -0.62, 0],
  finger: [
    [8, 40, 26, 2],
    [10, 42, 28, 0],
    [16, 46, 30, -2],
    [24, 50, 32, -5],
  ],
  daumen: [[0.3, 0.8, -0.55], [-0.1, 0.92, -0.4], [-0.3, 0.95, 0]],
  nagel: [0.2, 0.1, -1],
};
/** ... und schiebt sie mit dem Daumen hinein */
const SCHIEBT: Handform = { ...AN_PATRONE, daumen: [[0.4, 0.8, -0.45], [0.15, 0.98, -0.2], [0.1, 0.98, 0.2]] };

/** Am Vorderschaft gleitet sie mit ihm (q: die Waffe) … */
export const linkeAmSchaft = (f: Fleisch, q: Ort, schaft: number): Ort => hand(f, hang(q, [0, 0, 28 - schaft * HUB]), -1, AM_SCHAFT);
/** … beim Laden hält sie eine Patrone (q: die Patrone) und schiebt sie hinein */
export const linkeAnPatrone = (f: Fleisch, q: Ort, schiebt: number): Ort => hand(f, q, -1, zwischen(AN_PATRONE, SCHIEBT, schiebt));
