// Die Schrotflinte: ein Grabenfeger. Kurzer, dicker Lauf unter einem gelochten Hitzeblech, darunter das Röhrenmagazin, darauf der
// Vorderschaft aus Holz, den die linke Hand nach jedem Schuss zurückreißt.
import { hex, ramp } from '../../../gfx/pix';
import type { V3 } from '../../puppe';
import { niete, schramme } from '../alter';
import type { Bank, Ort, Stoff } from '../bank';
import { MESSING } from '../faust';
import type { P2 } from '../relikt-teile';
import { BRUENIERT, DUNKEL, NUSS, ROHSTAHL } from './teile';

export const LANG = 48;
/** So weit geht der Vorderschaft zurück */
export const HUB = 6.5;
/** Hier beginnt der Vorderschaft */
export const SCHAFT = 22.5;
/** Kastenlänge, Achse und Dicke des Röhrenmagazins */
const KASTEN = 16,
  ROHR = -2.9;

/** Schrotpatrone: grüne Hülse, Fuß aus Messing */
export const PATRONE: Stoff = { ramp: ramp('#07120c', '#123021', '#1f5237', '#34774f', '#5fa577'), blank: 0.35, tief: 0.02 };

export interface FlintenTeile {
  /** 0 = vorn, 1 = ganz hinten */
  schaft: number;
}
export function flinte(b: Bank, q: Ort, { schaft }: FlintenTeile): void {
  const s0 = -schaft * HUB;
  // ---- Kasten: glatt und schwer, oben gerundet
  const k = b.teil(q, BRUENIERT, { group: 10 });
  const quer = (x: number, o = 2.2): P2[] => [[-x * 0.5, o], [x * 0.5, o], [x, o - 1.1], [x, -3.7], [x * 0.7, -4.3], [-x * 0.7, -4.3], [-x, -3.7], [-x, o - 1.1]];
  b.strang(k, [{ z: -4, q: quer(1.1, 0.4) }, { z: -2.6, q: quer(1.6, 1.4) }, { z: 0, q: quer(1.85) }, { z: KASTEN, q: quer(1.85) }, { z: KASTEN + 0.8, q: quer(1.65) }]);
  for (const x of [-1, 1]) {
    b.strich(k, [x * 0.92, 2.2, 0.2], [x * 0.92, 2.2, KASTEN], x < 0 ? 2 : 1);
    b.strich(k, [x * 1.85, 1.08, 0.2], [x * 1.85, 1.08, KASTEN], x < 0 ? 1 : -1);
    b.strich(k, [x * 1.85, -3.3, 0.4], [x * 1.85, -3.3, KASTEN], -2);
  }
  // Visierschiene oben, Auswurf auf der rechten Seite
  for (let z = 1.2; z < KASTEN - 1; z += 1.3) b.strich(k, [-0.45, 2.2, z], [0.45, 2.2, z], -3);
  const fenster = b.teil(q, schaft > 0.25 ? DUNKEL : ROHSTAHL, { group: 11 });
  b.platte(fenster, [[6, -0.8], [13, -0.8], [13, 0.9], [6, 0.9]], 1.7, 1.88);
  // die Bolzen des Abzugs, dazwischen, was er gezählt hat
  const x = -1.85;
  b.strich(k, [x, -2.5, 1], [x, -2.5, KASTEN - 1], 1);
  for (let i = 0; i < 9; i++) if (i % 5 < 4) b.strich(k, [x, 0.3, 4.6 + i * 0.9], [x, -1.1, 4.6 + i * 0.9], 2);
  b.strich(k, [x, -0.9, 4], [x, 0.1, 8.6], 2);
  for (const z of [1.8, KASTEN - 1.6]) niete(b, b.teil(q, ROHSTAHL, { group: 10 }), [x, -0.7, z], [-1, 0, 0], 0.4);
  schramme(b, k, [x, -1.5, 9.4], [x, -2.9, 12.6], [0, -0.2, 0]);
  // Abzugsbügel
  const bug = b.teil(q, BRUENIERT, { group: 12 });
  b.platte(bug, [[1.5, -6.9], [8.5, -6.9], [9, -6.4], [1.5, -6.4]], -0.5, 0.5);
  b.platte(bug, [[8.4, -6.7], [9, -6.4], [9.8, -4.2], [9.1, -4.2]], -0.5, 0.5);

  // ---- Lauf und Hitzeblech
  const lauf = b.teil(q, ROHSTAHL, { group: 20 });
  b.rohr(lauf, [0, 0.3, KASTEN], [0, 0.3, LANG], 1.2, 1.2, 14);
  const blech = b.teil(q, BRUENIERT, { group: 21, tex: (s) => {
    // (versetzte Reihen von Löchern, darin glänzt der Lauf)
    const w = Math.atan2(s.x, s.y - 0.3) / 0.72 + 20,
      j = Math.floor(w);
    const z = (s.z + (j & 1) * 1.6) / 3.2;
    if (s.z < KASTEN + 1.6 || s.z > LANG - 8.6 || Math.abs(s.nz) > 0.6) return;
    const dw = (w - j - 0.5) * 1.05,
      dz = (z - Math.floor(z) - 0.5) * 2.4;
    const d = Math.hypot(dw * 1.2, dz * 0.62);
    if (d < 0.42) return dw + dz < -0.15 ? hex('#030307') : hex('#0c0d16');
    if (d < 0.56 && s.ny > 0) s.l += 0.12;
  } });
  b.rohr(blech, [0, 0.3, KASTEN + 0.4], [0, 0.3, LANG - 7.4], 1.95, 1.95, 16);
  const ring = b.teil(q, ROHSTAHL, { group: 22 });
  b.rohr(ring, [0, 0.3, LANG - 7.6], [0, 0.3, LANG - 6.4], 2.15, 2.15, 16);
  // die Mündung: eine Bremse mit Schlitzen und Zähnen
  const mund = b.teil(q, BRUENIERT, { group: 23 });
  b.rohr(mund, [0, 0.3, LANG - 3.4], [0, 0.3, LANG], 1.7, 1.9, 14);
  for (const w of [-60, -20, 20, 60]) {
    const a = (w * Math.PI) / 180;
    b.strich(mund, [Math.sin(a) * 1.72, 0.3 + Math.cos(a) * 1.72, LANG - 2.9], [Math.sin(a) * 1.88, 0.3 + Math.cos(a) * 1.88, LANG - 0.9], -3);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.2832;
    const p = (v: number, r: number, z: number): V3 => [Math.sin(a + v) * r, 0.3 + Math.cos(a + v) * r, z];
    b.koerper(mund, [p(-0.3, 1.9, LANG), p(0.3, 1.9, LANG), p(0.3, 1.5, LANG), p(-0.3, 1.5, LANG)], [0, 0, 0, 0].map(() => p(0, 1.85, LANG + 1.5)));
  }
  // Korn: ein Dorn, die Spitze leuchtet
  const korn = b.teil(q, BRUENIERT, { group: 24, tex: (s) => (s.y > 3.5 ? hex('#9fe08a') : undefined) });
  b.koerper(korn, [[-0.3, 2, LANG - 7.4], [0.3, 2, LANG - 7.4], [0.3, 2, LANG - 6.4], [-0.3, 2, LANG - 6.4]], [[-0.16, 4, LANG - 7], [0.16, 4, LANG - 7], [0.16, 4, LANG - 6.6], [-0.16, 4, LANG - 6.6]]);

  // ---- Röhrenmagazin
  const mag = b.teil(q, BRUENIERT, { group: 30 });
  b.rohr(mag, [0, ROHR, KASTEN], [0, ROHR, LANG - 8], 1.35, 1.35, 12);
  const kappe = b.teil(q, ROHSTAHL, { group: 31 });
  b.rohr(kappe, [0, ROHR, LANG - 8], [0, ROHR, LANG - 6], 1.5, 1.4, 12);
  b.platte(kappe, [[LANG - 7.8, ROHR], [LANG - 6.6, ROHR], [LANG - 6.6, 0], [LANG - 7.8, 0]], -0.5, 0.5);

  // ---- Vorderschaft: Holz mit Rillen, vorn und hinten ein Reif aus Eisen
  const v = b.teil(q, NUSS, { group: 32 });
  const z0 = SCHAFT + s0,
    z1 = z0 + 11.5;
  const holz = (x: number): P2[] => [[-x * 0.72, -1.4], [x * 0.72, -1.4], [x, -2.1], [x, -4.2], [x * 0.6, -5.3], [-x * 0.6, -5.3], [-x, -4.2], [-x, -2.1]];
  b.strang(v, [{ z: z0, q: holz(2.15) }, { z: z0 + 1.2, q: holz(2.45) }, { z: z1 - 1.4, q: holz(2.45) }, { z: z1, q: holz(2.1) }]);
  for (const x of [-1, 1]) for (let i = 0; i < 6; i++) {
    const z = z0 + 1.9 + i * 1.6;
    b.strich(v, [x * 2.45, -2.1, z], [x * 2.45, -4.2, z], -3);
    b.strich(v, [x * 2.45, -2.1, z + 0.4], [x * 2.45, -4.2, z + 0.4], 1);
    b.strich(v, [x * 2.45 * 0.72, -1.4, z], [x * 2.45, -2.1, z], -3);
  }
  // die Schienen, an denen er läuft
  for (const x of [-1, 1]) b.quader(b.teil(q, ROHSTAHL, { group: 33 }), Math.min(x * 1.5, x * 1.8), Math.max(x * 1.5, x * 1.8), -3, -2.3, KASTEN - 1 + s0 * 0.2, z0 + 0.2);

  // ---- Griff und Schaft (fast ganz unter dem Bildrand)
  const g = b.teil(q, NUSS, { group: 40 });
  b.platte(g, [[-4.2, -1.8], [2.4, -4], [0.2, -12], [-5, -11]], -1.5, 1.5);
}
export const MUENDUNG: V3 = [0, 0.3, LANG + 2];

/** Eine Patrone, der Fuß unten: `h` = wo er ist, `d` = wohin sie zeigt */
export function patrone(b: Bank, q: Ort, h: V3, d: V3, gruppe = 60): void {
  const p = (t: number): V3 => [h[0] + d[0] * t, h[1] + d[1] * t, h[2] + d[2] * t];
  b.rohr(b.teil(q, PATRONE, { group: gruppe }), p(1.4), p(6.4), 1.05, 1.05, 12);
  b.rohr(b.teil(q, MESSING, { group: gruppe }), p(0), p(1.5), 1.12, 1.12, 12);
}
