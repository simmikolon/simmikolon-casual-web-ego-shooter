// Die Pistole: ein schweres Ding, wie eine Desert Eagle gebaut. Vorn der feste Lauf mit seiner Schiene, hinten der Schlitten, der beim
// Schuss zurückfährt. Vernickelt, verrußt und angegriffen, der Rahmen schwarz.
import { hex } from '../../../gfx/pix';
import type { V3 } from '../../puppe';
import { niete, schramme } from '../alter';
import type { Bank, Ort } from '../bank';
import { MESSING } from '../faust';
import { achteck, type P2 } from '../relikt-teile';
import { BRUENIERT, DUNKEL, HARTGUMMI, kasten, NICKEL } from './teile';

/** So lang ist sie, und so weit fährt der Schlitten zurück */
export const LANG = 27;
export const HUB = 5.2;
/** ... und so weit reicht er nach vorn */
const FUGE = 13.4;

export interface PistolenTeile {
  /** 0 = vorn, 1 = ganz hinten */
  schlitten: number;
  /** das Magazin: so viele cm ragt es unten heraus, null = keines da */
  magazin: number | null;
  seite: 1 | -1;
}

export function pistole(b: Bank, q: Ort, { schlitten, magazin, seite }: PistolenTeile): void {
  const s0 = -schlitten * HUB;
  // ---- Lauf: ein Dreikant, oben die Schiene mit ihren Rillen
  const lauf = b.teil(q, NICKEL, { group: 10 });
  const dreikant = (k: number): P2[] => [[-0.72 * k, 1.75], [0.72 * k, 1.75], [1.62 * k, 0.1], [1.62 * k, -1.15], [-1.62 * k, -1.15], [-1.62 * k, 0.1]];
  b.strang(lauf, [{ z: FUGE - 6.6, q: dreikant(0.86) }, { z: FUGE + 0.1, q: dreikant(0.86) }]);
  b.strang(lauf, [{ z: FUGE, q: dreikant(1) }, { z: LANG - 1.1, q: dreikant(1) }, { z: LANG, q: dreikant(0.9) }]);
  for (const x of [-1, 1]) b.strich(lauf, [x * 0.72, 1.75, FUGE + 0.2], [x * 0.72, 1.75, LANG - 1.2], x === -seite ? 2 : 1);
  // Entlüftung an den Flanken, davor eine Kehle
  for (const x of [-1, 1]) for (let i = 0; i < 4; i++) {
    const z = FUGE + 3 + i * 2.4;
    b.strich(lauf, [x * 1.2, 0.88, z], [x * 1.45, 0.42, z + 1.2], -3);
    b.strich(lauf, [x * 1.24, 0.88, z + 0.3], [x * 1.49, 0.42, z + 1.5], -2);
  }
  for (const x of [-1, 1]) b.strich(lauf, [x * 1.62, -0.5, FUGE + 0.6], [x * 1.62, -0.5, LANG - 1.4], -2);
  const rille = b.teil(q, BRUENIERT, { group: 10 });
  b.strang(rille, [{ z: FUGE + 0.6, q: [[-0.42, 1.98], [0.42, 1.98], [0.5, 1.7], [-0.5, 1.7]] }, { z: LANG - 0.6, q: [[-0.42, 1.98], [0.42, 1.98], [0.5, 1.7], [-0.5, 1.7]] }]);
  for (let z = FUGE + 1.4; z < LANG - 2; z += 1.1) b.strich(rille, [-0.42, 1.98, z], [0.42, 1.98, z], -2);
  // Korn
  const korn = b.teil(q, BRUENIERT, { group: 11 });
  b.koerper(korn, [[-0.22, 1.9, LANG - 3], [0.22, 1.9, LANG - 3], [0.22, 1.9, LANG - 0.9], [-0.22, 1.9, LANG - 0.9]], [[-0.18, 2.75, LANG - 1.6], [0.18, 2.75, LANG - 1.6], [0.18, 2.75, LANG - 1.0], [-0.18, 2.75, LANG - 1.0]]);

  // ---- Rahmen: schwarz, unter allem
  const rahmen = b.teil(q, BRUENIERT, { group: 14 });
  b.strang(rahmen, [{ z: 0.6, q: kasten(1.42, -2.6, -1.0, 0.1, 0.35) }, { z: LANG - 3.6, q: kasten(1.42, -2.4, -1.0, 0.1, 0.35) }, { z: LANG - 1.6, q: kasten(1.3, -1.7, -1.0, 0.1, 0.2) }]);
  for (const x of [-1, 1]) b.strich(rahmen, [x * 1.42, -1.18, 1], [x * 1.42, -1.18, LANG - 4], 1);
  // Schlittenfang und Sicherung (auf der Seite, die er sieht)
  const heb = b.teil(q, NICKEL, { group: 15 });
  b.platte(heb, [[7.2, -1.9], [11.2, -1.9], [11.2, -1.35], [7.2, -1.5]], -seite * 1.42 - 0.18, -seite * 1.42 + 0.18);
  // Abzugsbügel
  b.platte(rahmen, [[5.6, -2.4], [6.3, -2.4], [6.0, -5.2], [5.3, -5.2]], -0.45, 0.45);
  b.platte(rahmen, [[4.8, -5.7], [11.2, -5.7], [11.6, -5.1], [4.8, -5.1]], -0.45, 0.45);
  b.platte(rahmen, [[11.0, -5.4], [11.6, -5.1], [12.2, -2.4], [11.5, -2.4]], -0.45, 0.45);
  const abzug = b.teil(q, NICKEL, { group: 16 });
  b.platte(abzug, [[7.6, -2.4], [8.4, -2.4], [8.0, -4.4], [7.4, -4.5]], -0.3, 0.3);

  // ---- Schlitten: hinten geriffelt
  const sl = b.teil({ m: q.m, o: q.o }, NICKEL, { group: 12 });
  const quer = (k: number): P2[] => [[-1.05 * k, 1.85], [1.05 * k, 1.85], [1.72 * k, 1.05], [1.78 * k, -1.05], [-1.78 * k, -1.05], [-1.72 * k, 1.05]];
  // (oben ist er vorn offen: Dort liegt der Verschluss, und dort fliegt die Hülse heraus)
  b.strang(sl, [{ z: s0, q: quer(0.96) }, { z: s0 + 0.35, q: quer(1) }, { z: s0 + 7.2, q: quer(1) }]);
  const arm = (x: number): P2[] => [[x - 0.32, 0.72], [x + 0.32, 0.72], [x + 0.36, -1.05], [x - 0.36, -1.05]];
  for (const x of [-1.42, 1.42]) b.strang(sl, [{ z: s0 + 7.2, q: arm(x) }, { z: s0 + FUGE, q: arm(x) }]);
  for (const x of [-1, 1]) {
    for (let i = 0; i < 6; i++) b.strich(sl, [x * 1.73, 0.95, s0 + 1.0 + i * 0.72], [x * 1.78, -0.95, s0 + 0.7 + i * 0.72], i & 1 ? 1 : -3);
    b.strich(sl, [x * 1.05, 1.85, s0 + 0.4], [x * 1.05, 1.85, s0 + 7.1], x === -seite ? 2 : 1);
    b.strich(sl, [x * 1.78, -0.98, s0 + 0.4], [x * 1.78, -0.98, s0 + FUGE - 0.2], -2);
  }
  schramme(b, sl, [-seite * 1.77, 0.3, s0 + 5.6], [-seite * 1.77, -0.5, s0 + 6.9], [0, -0.16, 0]);
  // Verschluss mit seinen Warzen
  const ver = b.teil(q, BRUENIERT, { group: 13 });
  b.rohr(ver, [0, 0.35, s0 + 7.0], [0, 0.35, s0 + 9.4], 0.95, 0.95, 12);
  // Rückseite: Schlagstück, Kimme
  const hahn = b.teil(q, BRUENIERT, { group: 17 });
  const kipp = schlitten > 0.4 ? 0.9 : 0;
  b.platte(hahn, [[-0.1, -1.0], [0.8, -1.0], [0.7 - kipp, 0.65 - kipp * 0.5], [-0.85 - kipp, 0.75 - kipp * 0.5], [-0.95 - kipp, 0.2 - kipp * 0.5]], -0.42, 0.42);
  for (const y of [0.55, 0.38]) b.strich(hahn, [-0.42, y, -0.93], [0.42, y, -0.93], 2);
  const kimme = b.teil(q, BRUENIERT, { group: 18 });
  for (const x of [-1, 1]) b.quader(kimme, Math.min(x * 0.24, x * 0.9), Math.max(x * 0.24, x * 0.9), 1.8, 2.5, s0 + 0.7, s0 + 1.6);
  b.quader(kimme, -0.3, 0.3, 1.8, 2.05, s0 + 0.7, s0 + 1.6);
  // (zwei Leuchtpunkte daneben)
  for (const x of [-0.56, 0.56]) b.strich(kimme, [x, 2.22, s0 + 0.7], [x, 2.22, s0 + 0.7], 0, hex('#9fe08a'));

  // ---- Griff: Schalen mit Fischhaut, darin das Magazin
  const griff = b.teil(q, HARTGUMMI, { group: 20, tex: (s) => {
    if (Math.abs(s.nx) > 0.6 && (Math.floor(s.y * 1.6 + s.z * 1.6 + 60) + Math.floor(s.y * 1.6 - s.z * 1.6 + 60)) & 1) s.l += 0.12;
  } });
  b.platte(griff, [[-0.6, -2.3], [5.3, -2.3], [3.7, -11.2], [-1.9, -11.2]], -1.55, 1.55);
  if (magazin !== null) {
    const m = b.teil(q, BRUENIERT, { group: 21 });
    const v = -magazin;
    b.platte(m, [[-1.9 + v * -0.17, -11.2 + v], [3.6 + v * 0.17, -11.2 + v], [3.5 + v * 0.17, -12.1 + v], [-2.1 + v * 0.17, -12.1 + v]], -1.4, 1.4);
    if (magazin > 0.2) b.platte(m, [[-1.4 + v * 0.17, -11.2 + v + Math.min(9, magazin)], [3.2 + v * 0.17, -11.2 + v + Math.min(9, magazin)], [3.2 + v * 0.17, -11.2 + v], [-1.4 + v * 0.17, -11.2 + v]], -1.1, 1.1);
  }
  const niet = b.teil(q, MESSING, { group: 20 });
  for (const x of [-1, 1]) niete(b, niet, [x * 1.55, -7, 1.6], [x, 0, 0], 0.4);

  // Mündung
  const loch = b.teil(q, DUNKEL, { group: 19 });
  b.strang(loch, [{ z: LANG - 0.2, q: achteck(0.75) }, { z: LANG + 0.03, q: achteck(0.75) }]);
}
export const MUENDUNG: V3 = [0, 0, LANG + 1];
