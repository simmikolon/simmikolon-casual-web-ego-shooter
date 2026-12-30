// Die Pforte vor dem Spiel: zwei Ziffern aus demselben Stahl wie das Logo, auf jeden Türflügel eine genietet. Oben fällt
// kaltes Licht darauf, unten glühen sie – hinter der Tür brennt es.
import { Pix } from '../gfx/pix';
import { cloud, FIRE, INK, STEEL, tone } from './logo';
import { bevel, within } from './schraege';

type P = readonly [number, number];

/** Höhe der Ziffern in Bildpunkten (die Umrisse unten rechnen mit 100; oben und unten ragen Klingen darüber hinaus) */
const SIZE = 50;
const RIM = 9;

const ONE: P[][] = [[[-12, 34], [-4, 12], [14, 8], [28, -12], [44, -8], [40, 14], [40, 84], [56, 82], [66, 112], [44, 100], [10, 100], [-14, 114], [-4, 84], [12, 84], [12, 34], [2, 30]]];
const EIGHT: P[][] = [
  [[-8, -14], [14, 0], [56, 0], [82, -16], [72, 14], [72, 38], [62, 49], [74, 60], [74, 86], [60, 100], [38, 101], [30, 118], [22, 101], [12, 100], [-2, 86], [-2, 60], [10, 49], [0, 38], [0, 12]],
  [[26, 19], [46, 19], [46, 34], [40, 41], [32, 41], [26, 34]],
  [[25, 63], [31, 58], [42, 58], [48, 63], [48, 76], [42, 82], [31, 82], [25, 76]],
];

function digit(rings: P[][], wide: number, seed: number): Pix {
  const k = SIZE / 100;
  const w = Math.ceil(wide * k) + 2 * RIM,
    h = SIZE + 2 * RIM;
  const rough = cloud(seed);
  const p = bevel(
    w,
    h,
    (x, y) => {
      const X = (x - RIM) / k,
        Y = (y - RIM) / k;
      return within(rings, X, Y);
    },
    5,
    (x, y, s) => {
      const t = Math.min(1, Math.max(0, (y - RIM) / SIZE));
      const edge = s.d < 4 ? 0.85 : 0.1;
      const age = (rough(x * 0.13, y * 0.15) - 0.5) * 0.26;
      let cold = 0.16 + 0.8 * Math.max(0, -(s.nx * 0.5 + s.ny * 0.8) * edge + 0.22) * (1.15 - 0.5 * t) + age;
      let hot = Math.max(0, (s.ny * 0.9 + s.nx * 0.2) * edge) * (0.5 + 0.5 * t) + 0.16 * t * t + age * 0.4;
      if (s.d < 1.5) {
        if (s.ny < -0.2 || s.nx < -0.5) cold += 0.22;
        else hot += 0.16 * (0.4 + t);
      }
      // Scharten
      if (rough(x * 0.42 + 9, y * 0.42) > 0.78) cold -= 0.2;
      return hot > cold + 0.04 ? tone(FIRE, hot, x, y) : tone(STEEL, cold, x, y);
    },
  );
  // die Tiefe darunter, dann ein dunkler Rand ringsum
  const out = new Pix(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (p.has(x, y)) continue;
      for (let d = 1; d <= 4; d++)
        if (y >= d && p.has(x, y - d)) {
          out.set(x, y, d === 1 ? FIRE[2] : d === 2 ? FIRE[1] : FIRE[0]);
          break;
        }
    }
  out.blit(p, 0, 0);
  out.outline(INK);
  return out;
}

/** Glied einer Kette, die von links oben nach rechts unten läuft (für die andere Richtung zeichnet man es gespiegelt) */
function link(): Pix {
  const p = new Pix(12, 12);
  const W = STEEL[5],
    G = STEEL[3],
    D = STEEL[2];
  p.stamp(1, 1, ['.aab......', 'a...b.....', 'a....b....', 'b.....c...', '.b.....c..', '..c.....c.', '...c....d.', '....c...d.', '.....ccd..', '..........'], { a: W, b: G, c: G, d: D });
  p.outline(INK);
  return p;
}

export interface GateArt {
  one: Pix;
  eight: Pix;
  link: Pix;
}
export const buildGate = (): GateArt => ({ one: digit(ONE, 62, 18), eight: digit(EIGHT, 76, 81), link: link() });
