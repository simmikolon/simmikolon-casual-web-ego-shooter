// Die Schreienden im Polarlicht: verzerrte Gesichter, die der Schein für ein paar Sekunden annimmt. Gemalt ist nur, wo er dichter wird und wo er
// fehlt (0.5 = wie sonst).
import { clamp } from '../../../core/util';
import { rausch, stufe } from '../feld';
import { GESICHT_H, GESICHT_W } from './masse';

const oval = (x: number, y: number, cx: number, cy: number, rx: number, ry: number): number => Math.hypot((x - cx) / rx, (y - cy) / ry);

/** Augen (Höhe, Abstand, Schräge), Mund (Höhe, Breite, Länge), Neigung des Kopfes */
const KOEPFE = [
  { auge: 0.24, weit: 0.33, schraeg: 0.5, mund: -0.42, mb: 0.2, ml: 0.34, neigung: 0.1 },
  { auge: 0.3, weit: 0.36, schraeg: -0.45, mund: -0.36, mb: 0.27, ml: 0.42, neigung: -0.16 },
  { auge: 0.18, weit: 0.3, schraeg: 0.15, mund: -0.5, mb: 0.16, ml: 0.28, neigung: 0.24 },
] as const;

/** wie stark der Schein hier vom Gesicht geprägt ist (−1 = ausgehöhlt, 1 = hell); y nach oben */
export function gesicht(k: number, i: number, j: number): number {
  const K = KOEPFE[k];
  const X = (i + 0.5 - GESICHT_W / 2) / (GESICHT_W / 2),
    Y = (j + 0.5 - GESICHT_H / 2) / (GESICHT_H / 2);
  const x = X + Y * K.neigung,
    y = Y;
  // Umriss: oben rund, das Kinn langgezogen, unten verweht
  const breit = 0.74 * (y > 0 ? Math.sqrt(Math.max(0, 1 - (y / 0.96) ** 2)) : 1 - 0.42 * y * y - 0.12 * Math.abs(y));
  const drin = stufe(1.12, 0.74, Math.abs(x) / Math.max(0.05, breit)) * stufe(-1, -0.62, y);
  let v = 0.34 * drin;
  const s = x < 0 ? -1 : 1;
  // Stirn, Jochbein, Nasenrücken stehen vor
  v += 0.4 * drin * stufe(0.34, 0, Math.abs(y - K.auge - 0.25 - s * x * K.schraeg * 0.3));
  v += 0.55 * drin * stufe(1, 0.2, oval(x, y, s * 0.42, K.auge - 0.32, 0.22, 0.14));
  v += 0.4 * drin * stufe(0.09, 0.02, Math.abs(x)) * stufe(K.auge - 0.34, K.auge - 0.05, y) * stufe(K.auge + 0.1, K.auge, y);
  // Augen und Mund sind Löcher
  const a = oval(x, y - (s * x - K.weit) * K.schraeg, s * K.weit, K.auge, 0.2, 0.17);
  v -= 1.7 * stufe(1.15, 0.6, a);
  v -= 1.9 * stufe(1.12, 0.66, oval(x, y, 0, K.mund, K.mb * (1 + 0.25 * (K.mund - y)), K.ml));
  // der Schein läuft in Strähnen darüber
  v *= 0.75 + 0.5 * rausch(i * 0.45, j * 0.05, 999, 17 + k);
  return clamp(v, -1, 1);
}
