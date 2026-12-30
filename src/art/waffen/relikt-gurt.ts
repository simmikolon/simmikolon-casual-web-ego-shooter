// Was das Blei statt eines Magazins hat: einen Kasten, daraus der Gurt, und jede Patrone für sich (relikt.ts).
import { at, type Bank, type Ort } from './bank';
import { niete, schramme } from './alter';
import { EISEN, MESSING } from './faust';
import { schaedel } from './relikt-schaedel';
import { type Licht, type P2, SCHWARZ } from './relikt-teile';

/** Der Kasten für den Gurt: Blech mit Sicken und Messingrand, oben offen. Er hängt außen neben der Waffe, der Gurt läuft oben heraus
 * (gurtweg). Vorn trägt er ein Kreuz – ganz gewachsen den Schädel, der sonst auf dem Lauf sitzt. */
export function gurtkasten(b: Bank, q: Ort, c: Licht, seite: 1 | -1, x0: number, z0: number, gross: number, stufe: number): void {
  const k = b.teil(q, EISEN, { group: 50, kalt: true }),
    m = b.teil(q, MESSING, { group: 52, kalt: true }),
    innen = b.teil(q, SCHWARZ, { group: 53 });
  const w = 4.3 * gross,
    o = -1.9,
    u = o - 4.4 * gross,
    t = 4.6;
  const [a, e] = [Math.min(seite * x0, seite * (x0 + w)), Math.max(seite * x0, seite * (x0 + w))];
  b.quader(k, a, e, u, o - 0.05, z0, z0 + t);
  b.quader(innen, a + 0.5, e - 0.5, o - 0.4, o + 0.06, z0 + 0.6, z0 + t - 0.5);
  // der Rand, außen herum
  b.quader(m, a - 0.15, e + 0.15, o - 0.5, o, z0 - 0.15, z0 + 0.5);
  b.quader(m, a - 0.15, e + 0.15, o - 0.5, o, z0 + t - 0.4, z0 + t + 0.15);
  b.quader(m, a - 0.15, a + 0.4, o - 0.5, o, z0 + 0.5, z0 + t - 0.4);
  b.quader(m, e - 0.4, e + 0.15, o - 0.5, o, z0 + 0.5, z0 + t - 0.4);
  const M = (a + e) / 2;
  if (stufe < 3) {
    b.quader(m, M - 0.28, M + 0.28, u + 0.7, o - 1, z0 - 0.12, z0);
    b.quader(m, M - 0.95, M + 0.95, o - 2.2, o - 1.7, z0 - 0.12, z0);
  } else schaedel(b, { m: q.m, o: at(q, [M, 0, 0]) }, 'lead', c, z0 - 0.2, u + 0.35, 3.3 * gross);
  b.strich(k, [a + 0.05, o - 0.6, z0], [a + 0.05, u, z0], 2);
  // Bandeisen über Eck, genietet, und Schrammen, wo er gegen die Mauern schlug
  for (const y of [o - 0.95, u + 0.4]) for (const x of [a + 0.45, e - 0.45]) niete(b, k, [x, y, z0], [0, 0, -1], 0.2);
  schramme(b, k, [a + 0.5, u + 1.7, z0], [a + 1.5, u + 0.75, z0]);
  schramme(b, k, [e - 1.3, o - 1.1, z0], [e - 0.35, o - 1.9, z0]);
  for (const x of [a + 0.9, e - 1.6]) b.strich(m, [x, o - 0.1, z0 - 0.15], [x + 0.3, o - 0.45, z0 - 0.15], -2);
}

/** So viele Patronen des Gurts sieht man */
export const GURT = 8;
/** Wo sie liegen: aus dem Kasten herauf, in einem Bogen hinüber und in die Waffe hinein. 0 ist die nächste, `weit` = so weit außen steht der Kasten */
export const gurtweg = (x0: number, weit: number, i: number): P2 => {
  const t = i / (GURT - 1);
  const w = Math.PI * (0.94 - 0.94 * t);
  const M = (x0 + weit) / 2,
    r = (weit - x0) / 2;
  return [M + Math.cos(w) * r, 0.7 - 2.5 * t + Math.sin(w) * r * 1.02];
};
/** Eine Patrone im Gurt: Messing, der Boden zum Spieler, vorn die Spitze, die nachher leuchtet */
export function patrone(b: Bank, q: Ort, c: Licht, [x, y]: P2, z0: number): void {
  const m = b.teil(q, MESSING, { group: 54, kalt: true, tex: (s) => {
      // (der Boden: ein Rand, eine Rille, in der Mitte das Zündhütchen)
      if (s.nz > -0.8) return;
      const r = Math.hypot(s.x - x, s.y - y);
      s.l = r < 0.2 ? 0.98 : r < 0.38 ? 0.34 : 0.74;
    } }),
    spitze = b.teil(q, EISEN, { group: 55, tex: () => c[3] }),
    glied = b.teil(q, EISEN, { group: 56, kalt: true });
  b.rohr(m, [x, y, z0], [x, y, z0 + 2.4], 0.66, 0.6, 12);
  b.rohr(glied, [x, y, z0 + 1], [x, y, z0 + 1.6], 0.72, 0.72, 12);
  b.rohr(spitze, [x, y, z0 + 2.4], [x, y, z0 + 3.8], 0.44, 0.1, 8);
}
