// Der Schädel des Riesen im Beinhaus, der sich nach einem umdreht. Alles andere steht in deko/beinhaus.ts und deko/beinhaus-front.ts.
import { Pix, hex } from '../gfx/pix';
import { GREEN_EYES, drawSkull } from './schaedel';

const OUT = hex('#080a09');
/** Blickrichtungen eines Schädels, der sich umdreht: 0 = genau her, dann in Achteldrehungen nach rechts */
export const TURNS = 8;

export function beinhausSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  // Schädel, die sich umdrehen: je Richtung einmal mit leeren Höhlen, einmal mit Glut darin
  const turn = (size: number, k: number, glow: boolean): Pix => {
    const p = new Pix(Math.ceil(size * 0.92) + 2, size + 2);
    drawSkull(p, p.w / 2, 1, { size, yaw: (k / TURNS) * Math.PI * 2, pitch: 0.08, glow: glow ? GREEN_EYES : undefined });
    p.outline(OUT);
    return p;
  };
  for (let k = 0; k < TURNS; k++) {
    for (const g of [0, 1]) {
      s[`bh_riese${g}${k}`] = turn(112, k, g === 1);
    }
  }
  return s;
}
