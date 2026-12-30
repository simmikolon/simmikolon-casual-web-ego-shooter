// Von Hand nachgezeichnet, wo verfeinern.ts nicht reicht: Flammen, Kohlen und Ketten. Jeder Eintrag bekommt die schon verfeinerte Kachel.
import { Pix, ramp, type Col } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { flamme } from '../../deko/licht';
import { CRUST, HEAT, IRON } from '../common';
import { hellBrick } from '../hoelle';
import { GLUTFLUSS, POLISHED, T } from '../ids';
import { glutfall, lava } from './fluss';
import { STEIN, verfeinern } from './verfeinern';
import { FEIN, davor, rund } from './werk';

const FEUER = [HEAT[1], HEAT[2], HEAT[3], HEAT[5]];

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
 * glimmender Kohle, mit `strom` läuft sie im Spiel herab
 */
function glut(o: Pix, von: Pix, wo: (x: number, y: number) => boolean, kohle = false, strom = false): Pix {
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) {
    if (!wo(x, y) || !(gluehend(o, x, y) || (!kohle && CRUST.includes(farbe(o, x, y))))) continue;
    kopie(o, von, x, y);
    if (strom) o.d[(y * FEIN + x) * 4 + 3] = GLUTFLUSS;
    if (kohle && !gluehend(o, x, y)) o.set(x, y, HEAT[clamp(CRUST.indexOf(farbe(o, x, y)) - 1, 0, 1)]);
  }
  return o;
}

/** Nische am Pfeilerfuß: auf Kohlen brennt ein Feuer */
function pfeilerfuss(o: Pix): Pix {
  o.rect(20, 34, 24, 22, ramp('#0f0a0d')[0]);
  for (let x = 20; x < 44; x++) {
    const n = rund(x, 3, 0, 7101),
      h = 2 + Math.round(n * 2.4 - Math.abs(x - 31.5) * 0.06);
    for (let k = 0; k < h; k++) o.set(x, 55 - k, Math.abs(x - 31.5) > 8 ? IRON[0] : k === h - 1 && n > 0.4 ? HEAT[n > 0.62 ? 3 : 1] : n > 0.55 && k ? HEAT[1] : IRON[0]);
  }
  flamme(o, 25, 53, 9, 2, FEUER);
  flamme(o, 37, 53, 11, 3, FEUER);
  flamme(o, 32, 54, 18, 3, FEUER);
  flamme(o, 29, 54, 12, 4, FEUER);
  return o;
}

/** Der Flammenfries der Halle: Zunge an Zunge, aus einer Rinne voll Glut */
function flammenfries(o: Pix): Pix {
  const R = ramp('#0f090d', '#1e1318', '#322227');
  for (let y = 37; y < 56; y++) for (let x = 0; x < FEIN; x++) o.set(x, y, R[rund(x, 3, y / 3, 7102) > 0.66 ? 1 : 2]);
  for (let k = 0; k < 8; k++) flamme(o, k * 8 + 4, 54, k & 1 ? 10 : 16, k * 2 + (k >> 2), FEUER);
  for (let x = 0; x < FEIN; x++) {
    const n = rund(x, 2.6, 0, 7103);
    o.set(x, 53, n > 0.5 ? HEAT[4] : HEAT[2]);
    o.set(x, 54, n > 0.34 ? HEAT[3] : HEAT[1]);
    o.set(x, 55, n > 0.6 ? HEAT[2] : HEAT[0]);
  }
  return o;
}

/** Die Flamme in der Raute des Prozessionswegs, in den Obsidian eingelegt */
function wegflamme(o: Pix): Pix {
  for (let y = 12; y < 50; y++) for (let x = 14; x < 50; x++) {
    const t = (24 - (y + 0.5) / 2) / 17;
    const was = gluehend(o, x, y) && Math.abs(x - 31.5) + Math.abs(y - 31.5) < 24;
    if (was) o.set(x, y, ramp('#0a0a10')[0]);
    if (t <= 0 || t >= 1) continue;
    const half = Math.sin(t * 2.6) * 5.2 * (1 - t * 0.55),
      dx = Math.abs((x + 0.5) / 2 - 16 - Math.sin(t * 6) * 1.4) / half;
    if (dx < 1) o.set(x, y, HEAT[dx < 0.22 && t < 0.62 ? 5 : dx < 0.46 ? 4 : dx < 0.72 ? 3 : dx < 0.9 ? 2 : 1]);
  }
  for (let k = 3; k < o.d.length; k += 4) if (o.d[k] === 255) o.d[k] = POLISHED;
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
  [T.KR_PIER]: pfeilerfuss,
  [T.KR_HALLW3]: flammenfries,
  [T.KR_PATH]: wegflamme,
  [T.HELL_CHAINS]: ketten,
  [T.HELL_BRAZIER]: (o) => glut(o, lava(), () => true, true),
  [T.HELL_BRAZIER_TOP]: (o) => glut(o, lava(), () => true, true),
  [T.HELL_FORGE]: (o) => glut(o, lava(), (x, y) => y >= 40 && y < 58 && x > 13 && x < 50),
  [T.FALLMOUTH]: (o) => glut(o, glutfall(), (x, y) => y > 42 + Math.max(0, Math.abs(x - 31.5) - 18) * 1.4, false, true),
};
