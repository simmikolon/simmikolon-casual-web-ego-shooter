// Von Hand nachgezeichnet, wo verfeinern.ts nicht reicht: Kohlen und Ketten. Jeder Eintrag bekommt die schon verfeinerte Kachel.
import { Pix, type Col } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { CRUST, HEAT, IRON } from '../common';
import { hellBrick } from '../hoelle';
import { T } from '../ids';
import { lava } from './fluss';
import { STEIN, verfeinern } from './verfeinern';
import { FEIN, davor } from './werk';

const farbe = (p: Pix, x: number, y: number): Col => {
  const i = (y * p.w + x) * 4;
  return (p.d[i] << 16) | (p.d[i + 1] << 8) | p.d[i + 2];
};
const gluehend = (p: Pix, x: number, y: number): boolean => p.d[(y * p.w + x) * 4 + 3] === 128;
const kopie = (o: Pix, von: Pix, x: number, y: number): void => {
  const i = (y * FEIN + x) * 4;
  o.d.set(von.d.subarray(i, i + 4), i);
};

/**
 * Ersetzt in einem Feld, was glüht, durch die feine Glut an derselben Stelle; mit `kohle` wird auch deren Kruste zu
 * glimmender Kohle
 */
function glut(o: Pix, von: Pix, wo: (x: number, y: number) => boolean, kohle = false): Pix {
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    if (!wo(x, y) || !(gluehend(o, x, y) || (!kohle && CRUST.includes(farbe(o, x, y))))) continue;
    kopie(o, von, x, y);
    if (kohle && !gluehend(o, x, y)) o.set(x, y, HEAT[clamp(CRUST.indexOf(farbe(o, x, y)) - 1, 0, 1)]);
  }
  return o;
}

/** Ketten mit offenen Schellen: Glied um Glied, eines von vorn, eines von der Seite */
function ketten(): Pix {
  const o = verfeinern(hellBrick(913).d, STEIN, T.HELL_CHAINS);
  for (const [n, cx] of [19, 45].entries()) {
    const p = new Pix(FEIN, FEIN);
    const ring = (y: number, w: number, h: number, dick: number): void => {
      for (let j = -h; j <= h; j++) for (let i = -w; i <= w; i++) {
        const a = Math.hypot(i / (w + 0.3), j / (h + 0.3)),
          b = Math.hypot(i / Math.max(0.4, w + 0.3 - dick), j / Math.max(0.4, h + 0.3 - dick));
        if (a <= 1 && b > 1) p.set(cx + i, y + j, IRON[clamp(Math.round(2.6 - i * 0.55 - j * 0.3), 1, 4)]);
      }
    };
    // Platte mit zwei Bolzen
    p.rect(cx - 4, 3, 9, 5, IRON[2]);
    p.rect(cx - 4, 3, 9, 1, IRON[4]);
    p.rect(cx - 4, 7, 9, 1, IRON[0]);
    for (const s of [-3, 3]) p.set(cx + s, 5, IRON[4]);
    for (let k = 0; k < 5; k++) ring(10 + k * 8, 2, 4, 1.2);
    for (let k = 0; k < 4; k++) for (let j = 0; j < 6; j++) {
      p.set(cx, 11 + k * 8 + j, IRON[j === 0 || j === 5 ? 2 : 4]);
      p.set(cx + 1, 11 + k * 8 + j, IRON[1]);
    }
    // die Schelle steht offen; innen klebt noch Haut
    ring(49, 5, 5, 2);
    for (let j = 0; j < 3; j++) p.erase(cx + (n ? 4 : -4), 47 + j), p.erase(cx + (n ? 5 : -5), 47 + j);
    p.rect(cx - 1, 44, 3, 2, IRON[4]);
    davor(o, p, 0, 0, { dx: 3, dy: 2, k: 0.5 });
  }
  return o;
}

/** Nummer → was mit der verfeinerten Kachel noch geschieht */
export const NACHTRAG: Record<number, (o: Pix) => Pix> = {
  [T.HELL_CHAINS]: ketten,
  [T.HELL_BRAZIER]: (o) => glut(o, lava(), () => true, true),
  [T.HELL_BRAZIER_TOP]: (o) => glut(o, lava(), () => true, true),
  [T.HELL_FORGE]: (o) => glut(o, lava(), (x, y) => y >= 40 && y < 58 && x > 13 && x < 50),
};
