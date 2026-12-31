// Die Uzi: ein Kasten aus geprägtem Blech, der Verschluss läuft oben im Schlitz mit, das Magazin steckt im Griff.
import { hex } from '../../../gfx/pix';
import type { V3 } from '../../puppe';
import { niete, schramme } from '../alter';
import type { Bank, Ort } from '../bank';
import { achteck, type P2 } from '../relikt-teile';
import { BRUENIERT, DUNKEL, HARTGUMMI, kasten, ROHSTAHL } from './teile';

/** Kasten, Mündung */
const KASTEN = 23;
export const LANG = 34;
/** Der Spannknopf: wo er vorn steht, und wie weit er mitläuft */
const KNOPF = 15.6;
const KNOPFWEG = 8;
/** Mitte des Griffs */
export const GRIFF = 8.4;

export interface UziTeile {
  /** 0 = vorn, 1 = ganz hinten (gespannt) */
  verschluss: number;
  /** so viele cm ragt das Magazin weiter unten heraus, null = keines da */
  magazin: number | null;
  seite: 1 | -1;
}
/** Wohin der Griff kippt: je cm nach unten so weit nach hinten */
const SCHRAEG = 0.1;

export function uzi(b: Bank, q: Ort, { verschluss, magazin, seite }: UziTeile): void {
  // ---- Kasten: unten breit, oben der gewölbte Deckel
  const k = b.teil(q, BRUENIERT, { group: 10 });
  const quer = (x: number): P2[] => [[-x, 1.9], [x, 1.9], [x, -2.7], [x * 0.8, -3.1], [-x * 0.8, -3.1], [-x, -2.7]];
  b.strang(k, [{ z: 0, q: quer(2.05) }, { z: KASTEN, q: quer(2.05) }]);
  const deckel = b.teil(q, BRUENIERT, { group: 11 });
  const dach: P2[] = [[-1.05, 2.9], [1.05, 2.9], [1.75, 2.3], [1.85, 1.8], [-1.85, 1.8], [-1.75, 2.3]];
  b.strang(deckel, [{ z: 0.5, q: dach }, { z: KASTEN - 0.5, q: dach }]);
  for (const x of [-1, 1]) {
    b.strich(deckel, [x * 1.05, 2.9, 0.7], [x * 1.05, 2.9, KASTEN - 0.7], x === -seite ? 2 : 1);
    // Sicken: geprägte Rippen auf jeder Seite
    for (const y of [0.9, -0.5]) {
      b.strich(k, [x * 2.05, y, 2.2], [x * 2.05, y, KASTEN - 2.5], 2);
      b.strich(k, [x * 2.05, y - 0.3, 2.2], [x * 2.05, y - 0.3, KASTEN - 2.5], -3);
    }
    b.strich(k, [x * 2.05, 1.86, 0.2], [x * 2.05, 1.86, KASTEN], 1);
    b.strich(k, [x * 2.05, -2.6, 0.2], [x * 2.05, -2.6, KASTEN], -2);
  }
  schramme(b, k, [-seite * 2.05, -1.2, 14], [-seite * 2.05, -2.2, 17.5], [0, -0.2, 0]);
  // Schlitz im Deckel, darin läuft der Spannknopf mit
  const schlitz = b.teil(q, DUNKEL, { group: 11 });
  b.quader(schlitz, -0.42, 0.42, 2.8, 2.93, 4, 18.5);
  const knopf = b.teil(q, ROHSTAHL, { group: 13 });
  const zk = KNOPF - verschluss * KNOPFWEG;
  b.rohr(knopf, [0, 2.8, zk], [0, 3.5, zk], 0.5, 0.5, 8);
  b.rohr(knopf, [0, 3.5, zk], [0, 4.3, zk], 0.95, 1.0, 10);
  // Auswurf auf der rechten Seite
  const fenster = b.teil(q, verschluss > 0.3 ? DUNKEL : ROHSTAHL, { group: 12 });
  b.platte(fenster, [[11, -0.2], [16.5, -0.2], [16.5, 1.6], [11, 1.6]], 1.9, 2.08);
  // Rückwand: zwei Bolzen und die Klinke der Schulterstütze
  const wand = b.teil(q, HARTGUMMI, { group: 14 });
  b.strang(wand, [-0.5, 0.1].map((z) => ({ z, q: kasten(1.85, -2.9, 1.75, 0.35, 0.35) })));
  for (const y of [0.75, -1.7]) niete(b, b.teil(q, ROHSTAHL, { group: 14 }), [0, y, -0.5], [0, 0, -1], 0.62);
  b.strich(wand, [-1.4, -0.5, -0.5], [1.4, -0.5, -0.5], 2);
  // Visier: hinten zwei Ohren, vorn ein Dorn zwischen zweien
  const vis = b.teil(q, BRUENIERT, { group: 15 });
  for (const [z, h] of [[1.6, 4.5], [20.4, 4.6]]) for (const x of [-1, 1]) b.platte(vis, [[z - 0.8, 2.7], [z + 1.2, 2.7], [z + 0.8, h], [z - 0.2, h]], Math.min(x * 0.85, x * 1.2), Math.max(x * 0.85, x * 1.2));
  b.quader(vis, -1.1, 1.1, 2.7, 3.2, 0.9, 1.4);
  const dorn = b.teil(q, BRUENIERT, { group: 16, tex: (s) => (s.y > 3.9 ? hex('#9fe08a') : undefined) });
  b.quader(dorn, -0.2, 0.2, 2.8, 4.4, 20.2, 20.7);

  // ---- Lauf: die Überwurfmutter, davor ein kurzes gelochtes Rohr
  const mutter = b.teil(q, ROHSTAHL, { group: 20, tex: (s) => {
    if (Math.abs(s.nz) < 0.5 && (Math.floor((Math.atan2(s.x, s.y) + 7) * 4.2) & 1)) s.l -= 0.22;
  } });
  b.rohr(mutter, [0, 0, KASTEN], [0, 0, KASTEN + 2.6], 1.75, 1.75, 16);
  const lauf = b.teil(q, BRUENIERT, { group: 21 });
  b.rohr(lauf, [0, 0, KASTEN + 2.6], [0, 0, LANG], 1.15, 1.15, 12);
  for (const w of [-70, -20, 30]) for (let i = 0; i < 3; i++) {
    const a = (w * seite * Math.PI) / 180,
      z = KASTEN + 3.6 + i * 2.3 + (w === -20 ? 1.1 : 0);
    b.strich(lauf, [Math.sin(a) * 1.15, Math.cos(a) * 1.15, z], [Math.sin(a) * 1.15, Math.cos(a) * 1.15, z + 1], -4);
  }
  const mund = b.teil(q, ROHSTAHL, { group: 22 });
  b.rohr(mund, [0, 0, LANG - 1.4], [0, 0, LANG], 1.45, 1.45, 12);
  b.strang(b.teil(q, DUNKEL, { group: 23 }), [{ z: LANG - 0.2, q: achteck(0.7) }, { z: LANG + 0.03, q: achteck(0.7) }]);

  // ---- Abzugsbügel und Griff, durch ihn geht das Magazin
  const g = b.teil(q, HARTGUMMI, { group: 30 });
  b.platte(g, [[KASTEN - 9, -3], [KASTEN - 0.4, -3], [KASTEN - 1.6, -4.6], [KASTEN - 9, -4.6]], -1.7, 1.7);
  for (const x of [-1, 1]) for (let i = 0; i < 4; i++) b.strich(g, [x * 1.7, -3.3, KASTEN - 8 + i * 1.8], [x * 1.7, -4.5, KASTEN - 8 + i * 1.8], -2);
  b.platte(g, [[GRIFF - 2.7, -3], [GRIFF + 2.7, -3], [GRIFF + 1.8, -12], [GRIFF - 3.6, -12]], -1.6, 1.6);
  b.platte(g, [[GRIFF + 2.4, -7.4], [KASTEN - 8.5, -7.4], [KASTEN - 8.2, -6.9], [GRIFF + 2.4, -6.9]], -0.5, 0.5);
  b.platte(g, [[KASTEN - 9, -7.2], [KASTEN - 8.2, -7.2], [KASTEN - 7.6, -4.5], [KASTEN - 8.6, -4.5]], -0.5, 0.5);
  if (magazin === null) return;
  const m = b.teil(q, BRUENIERT, { group: 32 });
  const oben = -11.8,
    unten = -19 - magazin,
    z = (y: number): number => GRIFF - 0.9 + (y + 12) * SCHRAEG;
  b.platte(m, [[z(unten) - 1.9, unten], [z(unten) + 1.9, unten], [z(oben) + 1.9, Math.min(oben, unten + 21)], [z(oben) - 1.9, Math.min(oben, unten + 21)]], -1.15, 1.15);
  for (const x of [-1, 1]) for (let y = unten + 2; y < oben; y += 2.2) b.strich(m, [x * 1.15, y, z(y) - 1.2], [x * 1.15, y, z(y) + 1.2], -2);
  b.quader(b.teil(q, ROHSTAHL, { group: 33 }), -1.35, 1.35, unten - 0.5, unten, z(unten) - 2.2, z(unten) + 2.2);
}
export const MUENDUNG: V3 = [0, 0, LANG + 1];
