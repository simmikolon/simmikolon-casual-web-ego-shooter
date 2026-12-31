// Werkzeug für die feine Fassung einer Figur (Figur.fine: zwei Bildpunkte je Einheit statt einem). Leib und Haltungen bleiben dieselben,
// gezeichnet wird nur, was auf den Flächen liegt. Benutzt vom Ghul und vom Wicht; wie man eine Figur so nachzeichnet, steht in
// docs/gegner-bauen.md, Abschnitt 1.
import type { Col } from '../gfx/pix';
import { blend, noise, type Tex } from './puppe';

/** Erst die Zeichnung für die Entfernung, dann die für die Nähe */
export const je =
  (grob: Tex | null | undefined, nah: Tex): Tex =>
  (s) =>
    s.k > 1 ? nah(s) : grob?.(s);

/** Zwischen je zwei Stufen einer Farbrampe noch eine: sonst läuft auf der hellen Seite alles in einer Farbe zusammen (für Puppet.shades) */
export const shades = (...ramps: Col[][]): Map<Col[], Col[]> => new Map(ramps.map((r) => [r, r.flatMap((c, i) => (i ? [blend(r[i - 1], c, 0.5), c] : [c]))]));

/** Flecken mit weichem Rand, 0..1 */
export function blot(x: number, y: number): number {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    w = y - j;
  const a = u * u * (3 - 2 * u),
    b = w * w * (3 - 2 * w);
  return (noise(i, j) * (1 - a) + noise(i + 1, j) * a) * (1 - b) + (noise(i, j + 1) * (1 - a) + noise(i + 1, j + 1) * a) * b;
}
