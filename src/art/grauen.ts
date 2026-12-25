// Das Grauen: die zweite neue Brut – Alb und Basilisk – samt der Kette des Schinders. Düsterer als die
// erste: Rost, Gebein und Blut. (Wiedergänger, Schinder und Klageweib gehören dazu, sind aber gezeichnete
// Figuren: wiedergaenger.ts, schinder.ts, klageweib.ts.) Wie alle Grafiken entsteht auch das hier aus Code.
import { Pix, ramp, emi, hex } from '../gfx/pix';
import { lerp } from '../core/util';

const OUT = hex('#0a0612');
const DARK = hex('#0a0308');
const MAW = hex('#1a0514');
const BONE = ramp('#2d2438', '#5b4d63', '#9a8c8f', '#d1c4ae', '#f2ead3');
/** kaltes, angelaufenes Eisen */
const IRON = ramp('#0b0d14', '#1a2030', '#2f3a4d', '#4d5d73', '#7a8c9e', '#b3c2cc');
/** der Alb: Nacht mit einem Hauch Violett, damit die Gestalt noch zu lesen ist */
const NIGHT = ramp('#040308', '#090712', '#110e20', '#1b1632', '#28204a', '#3a2f68');
const FANG = emi('#fff6ea');
const EMBER = emi('#ff3b4a');
/** der Basilisk: blutrote Schuppen, bleicher Bauch */
const SCALE = ramp('#1a0508', '#3d0a12', '#6e121b', '#a31f24', '#d43a2e', '#f2704a');
const BELLY = ramp('#4a3436', '#8a6c62', '#c4a88c', '#ecd9b8');
const GAZE0 = emi('#b0120e');
const GAZE1 = emi('#ff3a1e');
const GAZE2 = emi('#ffd9a0');
const AMBER = emi('#ffcf3a');
const GORE = [hex('#5c0a12'), hex('#8f121b'), hex('#c4202a')];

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

// ---------------------------------------------------------------- Basilisk

/**
 * Basilisk: eine aufgerichtete Schlange mit Knochenkrone. Wen ihr Blick trifft, den verbrennt er –
 * gaze = sie starrt: die Augen lodern, das Maul steht offen.
 */
function basilisk(phase: number, gaze: boolean): Pix {
  const p = new Pix(40, 44);
  const s = SCALE,
    cx = 20;
  const sway = gaze ? 0 : phase ? 1.2 : -1.2;

  // Schwanzspitze mit Knochenrassel
  p.capsule(cx + 9, 38, cx + 15, 34 - (phase ? 1 : 0), 2.2, 1.1, s.slice(1, 5), 0.4);
  p.capsule(cx + 15, 34 - (phase ? 1 : 0), cx + 17.5, 30 - (phase ? 1 : 0), 1, 0.8, BONE.slice(2));
  p.set(cx + 17, 29 - (phase ? 1 : 0), BONE[4]);

  // die Ringe des Leibs am Boden
  p.ball(cx + 1, 37, 13.5, 5.6, s, 0.7);
  p.ball(cx - 5, 32.5, 9, 4.6, s.slice(0, 5), 0.6);
  // Bauchschienen dort, wo sich der Leib zum Betrachter wölbt
  for (let x = -9; x <= 9; x++) {
    const y = 40 - Math.round((1 - (x * x) / 100) * 1.2);
    if (x % 3 !== 0) {
      p.set(cx + 1 + x, y, BELLY[x < 0 ? 3 : 2]);
      p.set(cx + 1 + x, y + 1, BELLY[1]);
    } else p.set(cx + 1 + x, y, BELLY[0]);
  }
  // Schuppenzeichnung
  for (const [dx, dy] of [
    [-10, 36],
    [-4, 34],
    [5, 35],
    [11, 37],
    [-9, 31],
    [-2, 31],
    [8, 38],
  ]) {
    p.set(cx + dx, dy, s[0]);
    p.set(cx + dx + 1, dy + 1, s[1]);
  }

  // Hals: schwingt in einem S empor
  const pts: [number, number, number][] = [
    [cx - 4, 31, 4.6],
    [cx + 2 + sway, 25, 4.2],
    [cx - 1 - sway * 0.5, 19, 3.9],
    [cx + sway * 0.4, 14, 3.7],
  ];
  for (let i = 0; i + 1 < pts.length; i++) p.capsule(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], pts[i][2], pts[i + 1][2], s, 0.6);
  // ... mit hellen Bauchschienen an der Vorderseite
  for (let i = 0; i + 1 < pts.length; i++) {
    const steps = 6;
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const x = lerp(pts[i][0], pts[i + 1][0], t),
        y = lerp(pts[i][1], pts[i + 1][1], t);
      const dark = Math.round(y) % 2 === 0;
      for (let dx = -1; dx <= 1; dx++) p.set(x + dx - 0.5, y, dark ? BELLY[0] : BELLY[dx < 0 ? 3 : dx === 0 ? 2 : 1]);
    }
  }

  // Nackenschild, gespreizt wie bei einer Kobra
  const nx0 = cx + sway * 0.4;
  for (const sx of [-1, 1]) {
    p.ball(nx0 + sx * 4.6, 15.5, 3.4, 5, s.slice(0, 5), 0.5);
    p.set(nx0 + sx * 5 - 0.5, 15, gaze ? GAZE1 : s[0]);
    p.set(nx0 + sx * 5 - 0.5, 17, s[0]);
    p.set(nx0 + sx * 6 - 0.5, 13, s[4]);
  }
  p.capsule(nx0, 12, nx0, 18, 3.4, 3.4, s, 0.5);
  for (let y = 13; y < 20; y++) {
    const dark = y % 2 === 0;
    for (let dx = -1; dx <= 1; dx++) p.set(nx0 + dx - 0.5, y, dark ? BELLY[0] : BELLY[dx < 0 ? 3 : dx === 0 ? 2 : 1]);
  }

  // Kopf: breit und flach, davor die Schnauze
  const hx = nx0,
    hy = 8 + (gaze ? -1 : 0);
  // Knochenkrone
  for (const [dx, h] of [
    [-4, 4],
    [-2, 6],
    [0, 7.5],
    [2, 6],
    [4, 4],
  ]) {
    p.tri(hx + dx - 1.2, hy - 3, hx + dx + 1.2, hy - 3, hx + dx * 1.25, hy - 3 - h, BONE[3]);
    p.set(hx + dx * 1.25 - 0.5, hy - 2 - h, BONE[4]);
    p.set(hx + dx - 0.5, hy - 3, BONE[1]);
  }
  p.ball(hx, hy, 5.6, 4.4, s, 0.5);
  p.ball(hx, hy + 3.4, 3.8, 2.8, s.slice(1), 0.4);
  // Augen: schmale Schlitze – im Blick weit aufgerissen
  for (const sx of [-1, 1]) {
    const ex = hx + (sx < 0 ? -4 : 2);
    if (gaze) {
      p.rect(ex - (sx < 0 ? 1 : 0), hy - 2, 3, 3, GAZE1);
      p.rect(ex, hy - 1, 2, 1, GAZE2);
      p.set(ex + (sx < 0 ? -2 : 3), hy - 3, GAZE0);
      p.set(ex + (sx < 0 ? -2 : 3), hy + 1, GAZE0);
      p.set(ex + (sx < 0 ? 0 : 1), hy - 3, GAZE1);
    } else {
      p.rect(ex, hy - 1, 2, 2, DARK);
      p.rect(ex, hy - 1, 2, 1, AMBER);
      p.set(ex + (sx < 0 ? 1 : 0), hy - 1, DARK);
    }
    // Brauenwulst
    p.set(ex - (sx < 0 ? 1 : 0), hy - (gaze ? 3 : 2), s[0]);
    p.set(ex + (sx < 0 ? 0 : 1), hy - (gaze ? 3 : 2), s[0]);
  }
  // Nüstern
  p.set(hx - 2, hy + 3, s[0]);
  p.set(hx + 1, hy + 3, s[0]);
  if (gaze) {
    // das Maul klafft: Giftzähne, gespaltene Zunge
    p.rect(hx - 3, hy + 4, 6, 4, MAW);
    p.rect(hx - 3, hy + 4, 1, 3, BONE[4]);
    p.rect(hx + 2, hy + 4, 1, 3, BONE[4]);
    p.set(hx - 1, hy + 4, BONE[3]);
    p.set(hx, hy + 4, BONE[3]);
    p.rect(hx - 1, hy + 6, 2, 3, GORE[2]);
    p.set(hx - 2, hy + 9, GORE[2]);
    p.set(hx + 1, hy + 9, GORE[2]);
  } else {
    for (let x = -3; x <= 2; x++) p.set(hx + x, hy + 5, MAW);
    p.set(hx - 3, hy + 6, BONE[4]);
    p.set(hx + 2, hy + 6, BONE[4]);
    if (phase) {
      // züngelt
      p.set(hx - 0.5, hy + 6, GORE[2]);
      p.set(hx - 0.5, hy + 7, GORE[2]);
      p.set(hx - 1.5, hy + 8, GORE[2]);
      p.set(hx + 0.5, hy + 8, GORE[2]);
    }
  }

  p.outline(OUT);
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
  s.basilisk0 = basilisk(0, false);
  s.basilisk1 = basilisk(1, false);
  s.basiliskA = basilisk(0, true);
  s.link0 = chainLink(0);
  s.link1 = chainLink(1);
  return s;
}
