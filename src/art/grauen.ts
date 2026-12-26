// Was vom Grauen noch feste Bilder hat: die Glieder der Kette, an der der Schinder seinen Haken wirft. (Er selbst, Wiedergänger, Alb,
// Basilisk und Klageweib sind gezeichnete Figuren: schinder.ts, wiedergaenger.ts, alb.ts, basilisk.ts, klageweib.ts.)
import { Pix, ramp, hex } from '../gfx/pix';

const OUT = hex('#0a0612');
/** kaltes, angelaufenes Eisen */
const IRON = ramp('#0b0d14', '#1a2030', '#2f3a4d', '#4d5d73', '#7a8c9e', '#b3c2cc');

/** Ein Kettenglied (zwei Stellungen im Wechsel). */
function chainLink(turn: number): Pix {
  const p = new Pix(6, 6);
  if (turn) {
    p.rect(1, 2, 4, 2, IRON[4]);
    p.rect(2, 2, 2, 1, IRON[5]);
    p.set(1, 3, IRON[3]);
  } else {
    p.rect(2, 1, 2, 4, IRON[4]);
    p.set(2, 1, IRON[5]);
    p.set(3, 4, IRON[2]);
  }
  p.outline(OUT);
  return p;
}

export function grauenSprites(): Record<string, Pix> {
  return { link0: chainLink(0), link1: chainLink(1) };
}
