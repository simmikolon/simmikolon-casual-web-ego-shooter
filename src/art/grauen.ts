// Das Grauen, soweit es noch feste Bilder hat: der Alb – und die Kette des Schinders. (Wiedergänger, Basilisk,
// Klageweib und Schinder gehören dazu, sind aber gezeichnete Figuren: wiedergaenger.ts, basilisk.ts, klageweib.ts,
// schinder.ts.) Wie alle Grafiken entsteht auch das hier aus Code.
import { Pix, ramp, emi, hex } from '../gfx/pix';

const OUT = hex('#0a0612');
const MAW = hex('#1a0514');
/** kaltes, angelaufenes Eisen */
const IRON = ramp('#0b0d14', '#1a2030', '#2f3a4d', '#4d5d73', '#7a8c9e', '#b3c2cc');
/** der Alb: Nacht mit einem Hauch Violett, damit die Gestalt noch zu lesen ist */
const NIGHT = ramp('#040308', '#090712', '#110e20', '#1b1632', '#28204a', '#3a2f68');
const FANG = emi('#fff6ea');
const EMBER = emi('#ff3b4a');

// ---------------------------------------------------------------- Alb

/**
 * Alb: eine ausgezehrte Gestalt aus Nacht, die Schultern höher als der Kopf, die Arme bis zum
 * Boden – zu sehen ist meist nur ihr Grinsen. pounce = er richtet sich auf und schlägt zu.
 */
function alb(phase: number, pounce: boolean): Pix {
  const p = new Pix(32, 40);
  const n = NIGHT,
    cx = 16;
  const bob = pounce ? -1 : phase;
  const claw = hex('#7d6fb0'),
    tip = hex('#cfc4f2');

  // Beine: dürr und eingeknickt
  for (const sx of [-1, 1]) {
    const lift = !pounce && (sx < 0 ? phase : 1 - phase) ? 1 : 0;
    const kx = cx + sx * 5,
      ky = 32 - lift;
    p.capsule(cx + sx * 2, 27 + bob, kx, ky, 1.4, 1.1, n.slice(1, 6));
    p.capsule(kx, ky, cx + sx * 3.5, 37 - lift, 1.1, 0.9, n.slice(1, 6));
    p.rect(cx + sx * 3.5 - 2, 38 - lift, 4, 1, n[4]);
    for (const k of [-2, 0, 1]) p.set(cx + sx * 3.5 + k, 39 - lift, claw);
  }

  // Rumpf: schmal, die Rippen stehen heraus
  const ty = 21 + bob;
  p.ball(cx, ty, 3.9, 6.6, n, 0.5);
  p.ball(cx, 27.5 + bob, 3, 2.2, n.slice(0, 5), 0.4);
  for (let k = 0; k < 4; k++) {
    const y = ty - 3 + k * 2;
    p.set(cx - 3 + (k >> 1), y, n[5]);
    p.set(cx - 2 + (k >> 1), y, n[4]);
    p.set(cx + 1 - (k >> 1), y, n[4]);
  }

  // Arme: reichen bis zum Boden; zum Schlag weit hochgerissen
  for (const sx of [-1, 1]) {
    const shx = cx + sx * 6.5,
      shy = 12.5 + bob;
    const sw = (sx < 0 ? 1 - phase : phase) && !pounce ? 1 : 0;
    const ex = cx + sx * (pounce ? 12 : 10.5),
      ey = pounce ? 13 : 22 + bob;
    const hx = cx + sx * (pounce ? 13 : 9.5),
      hy = pounce ? 6 : 32 - sw;
    p.capsule(shx, shy, ex, ey, 1.4, 1.1, n.slice(1, 6));
    p.capsule(ex, ey, hx, hy, 1.1, 0.9, n.slice(1, 6));
    // Finger wie Messer
    const dir = pounce ? -1 : 1;
    for (let k = -1; k <= 1; k++) {
      const fx = hx + k * 1.7 - 0.5;
      p.set(fx, hy + dir * 2, n[5]);
      p.set(fx + k * 0.3, hy + dir * 3, claw);
      p.set(fx + k * 0.6, hy + dir * 4, claw);
      p.set(fx + k * 0.9, hy + dir * 5, tip);
      if (!pounce) p.set(fx + k * 1.1, hy + dir * 6, tip);
    }
    // Schulter: ein Knochendorn, höher als der Kopf
    p.ball(shx, shy, 2.2, 2, n.slice(1), 0.3);
    p.tri(shx - 1.4, shy - 1, shx + 1.4, shy - 1, shx + sx * 1.6, shy - 7, n[3]);
    p.set(shx + sx * 1.6 - 0.5, shy - 6, n[5]);
  }

  // Kopf: glatt, zu groß, tief zwischen den Schultern; winzige Augen, ein Grinsen bis zu den Ohren
  const hy = 10.5 + bob + (pounce ? -1 : 0);
  p.ball(cx, hy, 5.3, 5.7, n, 0.5);
  for (const sx of [-1, 1]) {
    const ex = cx + (sx < 0 ? -3 : 2);
    if (pounce) {
      p.rect(ex - (sx < 0 ? 1 : 0), hy - 4, 2, 2, EMBER);
      p.set(ex, hy - 4, FANG);
    } else p.set(ex, hy - 3, EMBER);
  }
  const mh = pounce ? 7 : 3;
  const my = hy;
  for (let x = -5; x <= 4; x++) {
    const edge = x === -5 || x === 4;
    for (let y = 0; y < (edge ? mh - 1 : mh); y++) p.set(cx + x, my + y, MAW);
  }
  // die Mundwinkel ziehen sich hoch
  p.set(cx - 6, my - 1, FANG);
  p.set(cx + 5, my - 1, FANG);
  for (let x = -5; x <= 4; x++) {
    if ((x & 1) === 0) p.set(cx + x, my, FANG);
    else p.set(cx + x, my + mh - 1, FANG);
  }
  if (pounce) {
    // lange Zähne, dahinter glimmt der Schlund
    for (let x = -4; x <= 4; x += 2) p.set(cx + x, my + 1, FANG);
    for (let x = -5; x <= 3; x += 2) p.set(cx + x, my + mh - 2, FANG);
    p.rect(cx - 2, my + 2, 4, 3, emi('#7a0c1c'));
    p.rect(cx - 1, my + 3, 2, 1, emi('#c4202a'));
  }

  // Nacht, die von ihm abdampft
  const smoke: [number, number][] = phase
    ? [
        [-9, 3],
        [8, 1],
        [-3, 2],
        [11, 17],
      ]
    : [
        [-8, 1],
        [9, 3],
        [2, 1],
        [-11, 18],
      ];
  if (!pounce) for (const [dx, dy] of smoke) p.set(cx + dx, dy + bob, n[4]);

  // ein fahler Saum statt einer schwarzen Kontur: so hebt sich die Gestalt auch vom Dunkel ab
  p.outline(hex('#3b2d78'));
  return p;
}

// ---------------------------------------------------------------- die Kette des Schinders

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
  const s: Record<string, Pix> = {};
  s.alb0 = alb(0, false);
  s.alb1 = alb(1, false);
  s.albA = alb(0, true);
  s.link0 = chainLink(0);
  s.link1 = chainLink(1);
  return s;
}
