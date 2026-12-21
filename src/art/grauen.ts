// Das Grauen: die zweite neue Brut – Wiedergänger, Alb, Basilisk, Klageweib und Schinder – samt
// Klageschrei, Haken und Kette. Düsterer als die erste: Rost, Gebein, Leichenblässe und Blut.
// Wie alle Grafiken entsteht auch das hier aus Code.
import { Pix, ramp, emi, hex } from '../gfx/pix';
import { clamp, lerp } from '../core/util';

const OUT = hex('#0a0612');
const DARK = hex('#0a0308');
const MAW = hex('#1a0514');
const BONE = ramp('#2d2438', '#5b4d63', '#9a8c8f', '#d1c4ae', '#f2ead3');
/** kaltes, angelaufenes Eisen – und der Rost darauf */
const IRON = ramp('#0b0d14', '#1a2030', '#2f3a4d', '#4d5d73', '#7a8c9e', '#b3c2cc');
const RUST = [hex('#5a2a14'), hex('#8a4420'), hex('#b5622c')];
/** vermodertes Tuch des Wiedergängers */
const SHROUD = ramp('#06100f', '#0c201e', '#143330', '#1e4a44', '#2b635a');
/** Leichenlicht: glimmt in seinem Helm und zwischen den Rippen */
const G0 = emi('#1f8f52');
const G1 = emi('#5dff9a');
const G2 = emi('#dcffe8');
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
/** das Klageweib: Totenhemd, Haar wie Pech, Haut wie Wachs */
const GOWN = ramp('#2a2438', '#4a4460', '#77708f', '#a9a3bd', '#d6d2e4', '#f4f2fa');
const HAIR = ramp('#050308', '#0d0914', '#181226', '#261d3a');
const WAX = ramp('#5a5870', '#8f8ea6', '#c4c6d6', '#eceef6');
const WAIL0 = emi('#4a6fd0');
const WAIL1 = emi('#9cc4ff');
const WAIL2 = emi('#eaf4ff');
/** der Schinder: Leichenhaut, Sackleinen, Leder – und was daran klebt */
const HIDE = ramp('#14171a', '#2a3236', '#46524f', '#687a70', '#8fa28f', '#b9c7ab');
const SACK = ramp('#2e2416', '#54432a', '#7d6640', '#a68b5b', '#c9b07e');
const APRON = ramp('#1a0e0a', '#33190f', '#522a17', '#734022', '#946033');
const GORE = [hex('#5c0a12'), hex('#8f121b'), hex('#c4202a')];

// ---------------------------------------------------------------- Wiedergänger

/** Ein Schwert von (x0,y0) am Griff bis (x1,y1) an der Spitze: schartig, mit Rostflecken. */
function sword(p: Pix, x0: number, y0: number, x1: number, y1: number): void {
  const dx = x1 - x0,
    dy = y1 - y0;
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l,
    uy = dy / l;
  // Klinge: zwei Pixel breit, die Schneide hell
  for (let t = 0; t <= l; t += 0.5) {
    const x = x0 + ux * t,
      y = y0 + uy * t;
    const k = Math.floor(t);
    p.set(x, y, k % 7 === 5 ? RUST[1] : IRON[4]);
    if (t < l - 1.5) p.set(x - uy, y + ux, k % 5 === 3 ? RUST[0] : IRON[2]);
  }
  p.set(x1, y1, IRON[5]);
  // Parierstange und Knauf
  for (let k = -2; k <= 2; k++) p.set(x0 - uy * k, y0 + ux * k, k === 0 ? IRON[3] : RUST[2]);
  p.set(x0 - ux * 1.2, y0 - uy * 1.2, IRON[1]);
  p.set(x0 - ux * 2.2, y0 - uy * 2.2, RUST[1]);
}

/** Helm mit Sehschlitz, darunter der Kiefer. lit: 0 = erloschen, 1 = glimmt, 2 = lodert. */
function helm(p: Pix, cx: number, cy: number, lit: number, tilt = 0): void {
  p.ball(cx, cy, 5.3, 5.6, IRON, 0.5);
  // Kamm
  p.rect(cx - 0.5 + tilt, cy - 7, 1, 3, IRON[3]);
  p.set(cx - 0.5 + tilt, cy - 7, IRON[5]);
  // Rost und Scharten
  p.set(cx + 3, cy - 3, RUST[1]);
  p.set(cx + 2, cy - 4, RUST[0]);
  p.set(cx - 4, cy + 1, RUST[0]);
  p.set(cx - 2, cy - 4, IRON[5]);
  // Sehschlitz
  p.rect(cx - 4, cy, 8, 2, DARK);
  p.rect(cx - 1, cy - 1, 2, 5, IRON[4]);
  p.rect(cx, cy - 1, 1, 5, IRON[2]);
  if (lit > 0) {
    const g = lit > 1 ? G2 : G1;
    p.rect(cx - 4, cy, 2, 2, lit > 1 ? G1 : G0);
    p.rect(cx + 2, cy, 2, 2, lit > 1 ? G1 : G0);
    p.set(cx - 3, cy, g);
    p.set(cx + 2, cy, g);
  }
  // der Rand des Helms, darunter der Kiefer
  for (let x = -4; x <= 3; x++) p.set(cx + x, cy + 4, x < -1 ? IRON[3] : IRON[1]);
  p.rect(cx - 3, cy + 5, 6, 2, BONE[2]);
  for (let x = -3; x < 3; x++) p.set(cx + x, cy + 5, x & 1 ? MAW : BONE[4]);
  p.set(cx - 3, cy + 6, BONE[1]);
  p.set(cx + 2, cy + 6, BONE[1]);
}

/**
 * Wiedergänger: ein Toter in rostiger Rüstung, im Helm glimmt Leichenlicht. Fällt er, liegt er nur
 * eine Weile – dann steht er wieder auf. strike = er holt mit dem Schwert aus.
 */
function revenant(phase: number, strike: boolean): Pix {
  const p = new Pix(32, 40);
  const cx = 15;
  const bob = strike ? 0 : phase;

  // Beine: Knochen in Beinschienen
  for (const sx of [-1, 1]) {
    const lift = !strike && (sx < 0 ? phase : 1 - phase) ? 1 : 0;
    const lx = cx + sx * 3.5;
    p.capsule(lx, 28, lx + sx * 0.4, 33 - lift, 1.3, 1.1, BONE.slice(1, 4));
    p.capsule(lx + sx * 0.4, 33 - lift, lx + sx * 0.4, 36 - lift, 2, 1.7, IRON.slice(1, 5));
    p.set(lx + sx * 0.4 - 0.5, 34 - lift, RUST[1]);
    p.rect(lx - 2, 37 - lift, 4, 2, IRON[2]);
    p.set(lx - 2 + (sx > 0 ? 3 : 0), 38 - lift, IRON[4]);
    p.set(lx - 2 + (sx > 0 ? 0 : 3), 37 - lift, IRON[3]);
  }

  // linker Arm hängt: Knochen, die Hand eine Klaue
  {
    const hy = 29 + bob + (phase ? -1 : 0);
    p.capsule(cx - 7, 17 + bob, cx - 9.5, 23 + bob, 1.3, 1.1, BONE.slice(1, 5));
    p.capsule(cx - 9.5, 23 + bob, cx - 9, hy, 1.1, 1, BONE.slice(1, 5));
    for (let k = -1; k <= 1; k++) {
      p.set(cx - 9.5 + k * 1.5, hy + 2, BONE[4]);
      p.set(cx - 9.5 + k * 1.5, hy + 3, BONE[3]);
    }
  }

  // Brustkorb: eine dunkle Höhle, davor die Rippen – dahinter glimmt es
  const ty = 20 + bob;
  p.ball(cx, ty, 5.6, 6, [DARK, hex('#12101c'), hex('#1c1a2a')], 0.4);
  for (let k = 0; k < 4; k++) {
    const y = ty - 4 + k * 2;
    const hw = 4 - (k === 3 ? 1 : 0);
    for (let x = -hw; x <= hw - 1; x++) p.set(cx + x, y, x < -1 ? BONE[4] : x > 0 ? BONE[2] : BONE[1]);
  }
  p.rect(cx - 1, ty - 1, 2, 2, G0);
  p.set(cx - 1, ty - 1, G1);
  p.set(cx, ty + 1, G0);

  // zerschlissener Waffenrock unter dem Gürtel
  const hem = [0, 2, 1, 3, 1, 0, 2, 1];
  for (let y = 25; y < 33; y++) {
    const t = (y - 25) / 7;
    const hw = lerp(5, 6.6, t);
    for (let x = Math.ceil(cx - hw - 0.5); x <= Math.floor(cx + hw - 0.5); x++) {
      if (y > 29 + hem[(x + phase * 3) & 7]) continue;
      const nx = (x + 0.5 - cx) / hw;
      let i = nx < -0.5 ? 4 : nx < 0 ? 3 : nx < 0.5 ? 2 : 1;
      if ((x + (y >> 1)) % 4 === 0) i--;
      p.set(x, y + bob, SHROUD[clamp(i, 0, 4)]);
    }
  }
  for (let x = -5; x <= 4; x++) p.set(cx + x, 25 + bob, x < -1 ? IRON[4] : IRON[2]);
  p.rect(cx - 1, 25 + bob, 2, 2, RUST[2]);

  // Schulterstücke
  for (const sx of [-1, 1]) {
    p.ball(cx + sx * 6.5, 15.5 + bob, 3.2, 2.8, IRON, 0.4);
    p.set(cx + sx * 7.5 - 0.5, 16 + bob, RUST[1]);
    p.set(cx + sx * 8.5 - 0.5, 13 + bob, IRON[4]);
  }

  // rechter Arm führt das Schwert
  if (strike) {
    p.capsule(cx + 7, 16, cx + 11, 17.5, 1.4, 1.2, BONE.slice(1, 5));
    p.capsule(cx + 11, 17.5, cx + 11.5, 12.5, 1.2, 1.1, BONE.slice(1, 5));
    sword(p, cx + 11.5, 10.5, cx + 15.5, 0.5);
    p.rect(cx + 10.5, 10, 3, 2, BONE[3]);
  } else {
    const hy = 26 + bob;
    p.capsule(cx + 7, 17 + bob, cx + 9.5, 22 + bob, 1.4, 1.2, BONE.slice(1, 5));
    p.capsule(cx + 9.5, 22 + bob, cx + 10.5, hy, 1.2, 1.1, BONE.slice(1, 5));
    sword(p, cx + 11, hy + 1.5, cx + 15, hy + 12.5 - (phase ? 1 : 0));
    p.rect(cx + 9.5, hy, 3, 2, BONE[3]);
  }

  helm(p, cx, 7 + bob, strike ? 2 : 1);

  p.outline(OUT);
  return p;
}

/**
 * Der gefallene Wiedergänger: ein Haufen Gebein, der Helm obenauf, das Schwert steckt wie ein
 * Grabkreuz im Boden. stir = das Leichenlicht flackert wieder auf – gleich steht er auf.
 */
function revenantDown(stir: boolean): Pix {
  const p = new Pix(32, 40);
  // das Schwert als Kreuz
  sword(p, 23, 26, 23, 38);
  // Knochen kreuz und quer
  p.capsule(6, 36, 16, 38, 1.2, 1.1, BONE.slice(1, 5));
  p.capsule(11, 38, 21, 35, 1.2, 1.1, BONE.slice(1, 4));
  p.capsule(17, 37, 27, 38, 1.2, 1, BONE.slice(1, 5));
  for (const [x, y] of [
    [5, 36],
    [16, 39],
    [27, 38],
    [21, 34],
  ]) {
    p.set(x, y, BONE[4]);
    p.set(x + 1, y - 1, BONE[3]);
  }
  // Rippenbogen und ein Fetzen Tuch
  for (let k = 0; k < 3; k++) {
    p.set(15 + k * 2, 33, BONE[3]);
    p.set(16 + k * 2, 32, BONE[4]);
    p.set(16 + k * 2, 34, BONE[2]);
  }
  for (let x = 13; x < 22; x++) for (let y = 35; y < 38; y++) if ((x * 3 + y) % 4 !== 0) p.set(x, y, SHROUD[(x + y) % 3 === 0 ? 3 : 2]);
  // der Helm liegt schief obenauf
  helm(p, 10, 30, stir ? 2 : 1, -1);
  if (stir) {
    // es steigt wieder in ihm auf
    p.set(6, 22, G0);
    p.set(13, 20, G1);
    p.set(17, 28, G0);
    p.set(9, 19, G0);
    p.set(19, 31, G1);
  }
  p.outline(OUT);
  return p;
}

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

// ---------------------------------------------------------------- Klageweib

/**
 * Klageweib: eine Tote im Hemd, das Haar wie ein Vorhang vor dem Gesicht. wail = sie wirft den
 * Kopf zurück und schreit – der Kiefer hängt bis auf die Brust.
 */
function banshee(phase: number, wail: boolean): Pix {
  const p = new Pix(32, 44);
  const g = GOWN,
    cx = 16;

  if (wail) {
    // Haar: fliegt nach allen Seiten weg (hinter dem Kopf)
    p.ball(cx, 8, 7.6, 6.6, HAIR, 0.3);
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 6; k++) {
        const len = 8 + ((k * 5 + (sx > 0 ? 2 : 0)) % 4) * 2;
        for (let j = 0; j < len; j++) {
          const x = cx + sx * (5 + k * 0.4 + j * 0.62) - 0.5,
            y = 4 + k * 1.5 + j * 0.55 - Math.sin(j * 0.45 + k) * 1.3;
          p.set(x, y, HAIR[(j + k) % 3 === 0 ? 3 : 1 + (k & 1)]);
        }
      }
    }
  }

  // Arme: hängen schlaff – zum Schrei reißt sie sie hoch
  for (const sx of [-1, 1]) {
    if (wail) {
      const ex = cx + sx * 10,
        ey = 22;
      const hx = cx + sx * 13,
        hy = 15;
      p.capsule(cx + sx * 5, 17, ex, ey, 1.6, 1.2, g.slice(1, 5));
      p.capsule(ex, ey, hx, hy, 1.1, 0.9, WAX);
      for (let k = -1; k <= 1; k++) {
        p.set(hx + k * 2 - 0.5, hy - 2, WAX[3]);
        p.set(hx + k * 2.4 - 0.5, hy - 3, WAX[3]);
        p.set(hx + k * 2.8 - 0.5, hy - 4, WAX[2]);
      }
    } else {
      const hy = 30 + (phase ? sx : -sx) * 0.5;
      p.capsule(cx + sx * 5.5, 17, cx + sx * 7.6, 24, 1.6, 1.2, g.slice(1, 5));
      p.capsule(cx + sx * 7.6, 24, cx + sx * 7.4, hy, 1.1, 0.9, WAX);
      // Finger: lang und dünn
      for (const k of [-2, 0, 2]) {
        p.set(cx + sx * 7.4 + k * 0.6 - 0.5, hy + 2, WAX[3]);
        p.set(cx + sx * 7.4 + k * 0.8 - 0.5, hy + 3, WAX[2]);
        if (k) p.set(cx + sx * 7.4 + k - 0.5, hy + 4, WAX[2]);
        else p.set(cx + sx * 7.4 - 0.5, hy + 5, WAX[1]);
      }
    }
  }

  // das Hemd: fällt glockig und endet in Fetzen, die im Zug wehen
  const tat = [3, 0, 2, 4, 1, 3, 0, 2];
  for (let y = 14; y < 44; y++) {
    const t = (y - 14) / 29;
    const hw = lerp(5.2, 7, Math.pow(t, 0.7));
    const mid = cx + Math.sin(t * 2.4 + phase * Math.PI) * t * 1.6;
    for (let x = Math.ceil(mid - hw - 0.5); x <= Math.floor(mid + hw - 0.5); x++) {
      if (y > 38 + tat[(x + phase * 3) & 7]) continue;
      const nx = (x + 0.5 - mid) / hw;
      let i = nx < -0.55 ? 5 : nx < -0.1 ? 4 : nx < 0.45 ? 3 : 2;
      // Falten laufen senkrecht
      const fold = (x + phase) % 4;
      if (fold === 0) i -= 2;
      else if (fold === 1 && nx > -0.3) i--;
      if (y > 35 && (x + y) % 3 === 0) i--;
      p.set(x, y, g[clamp(i, 0, 5)]);
    }
  }
  // was ihr aus dem Mund lief
  for (const [dx, dy] of [
    [0, 19],
    [0, 20],
    [-1, 20],
    [0, 21],
    [-1, 22],
    [0, 23],
    [0, 24],
    [1, 22],
    [0, 26],
    [-1, 27],
    [1, 25],
  ]) {
    p.set(cx + dx, dy + (wail ? 0 : 2), GORE[(dx + dy) & 1]);
  }

  if (wail) {
    // das Gesicht liegt frei: Augen wie Löcher, der Mund ein Abgrund
    const hy = 9;
    p.ball(cx, hy, 4.8, 5.4, WAX, 0.3);
    for (const sx of [-1, 1]) {
      const ex = cx + (sx < 0 ? -4 : 2);
      p.rect(ex, hy - 3, 2, 3, DARK);
      p.set(ex + (sx < 0 ? 1 : 0), hy - 2, WAIL2);
      p.set(ex + (sx < 0 ? 0 : 1), hy, GORE[0]);
    }
    p.disc(cx, hy + 6, 2.6, 5, DARK);
    p.rect(cx - 1, hy + 4, 2, 5, hex('#3a0714'));
    p.rect(cx - 1, hy + 6, 2, 2, emi('#7a0c1c'));
    // Zähne oben, der Unterkiefer hängt bis auf die Brust
    p.set(cx - 2, hy + 2, WAX[3]);
    p.set(cx, hy + 2, WAX[3]);
    p.set(cx + 1, hy + 2, WAX[3]);
    for (let x = -2; x <= 1; x++) p.set(cx + x, hy + 11, x & 1 ? WAX[1] : WAX[3]);
    // Scheitel
    p.set(cx - 1, hy - 5, HAIR[1]);
    p.set(cx, hy - 5, HAIR[1]);
    p.set(cx - 1, hy - 4, HAIR[2]);
    p.set(cx - 4, hy - 4, HAIR[1]);
    p.set(cx + 3, hy - 4, HAIR[1]);
    // der Schrei: Bögen zu beiden Seiten
    for (const sx of [-1, 1]) {
      for (let k = -2; k <= 2; k++) {
        p.set(cx + sx * (6.6 - Math.abs(k) * 0.5) - 0.5, hy + 6 + k * 1.6, WAIL2);
        p.set(cx + sx * (9 - Math.abs(k) * 0.8) - 0.5, hy + 6 + k * 2.2, WAIL1);
        p.set(cx + sx * (11.6 - Math.abs(k) * 1.1) - 0.5, hy + 6 + k * 2.9, WAIL0);
      }
    }
  } else {
    // Haar: ein Vorhang bis auf die Brust – dazwischen ein einziges Auge
    const hy = 9;
    p.ball(cx, hy, 4.4, 5, WAX, 0.3);
    p.ball(cx, hy - 1.5, 6, 5.4, HAIR, 0.3);
    const lens = [9, 13, 16, 12, 17, 14, 18, 13, 16, 12, 15, 8];
    lens.forEach((len, k) => {
      const x = cx - 6 + k;
      for (let j = 0; j < len + ((k + phase) & 1 ? 1 : 0); j++) {
        const y = hy - 1 + j;
        // eine Lücke gibt den Blick frei
        if (k === 8 && j >= 1 && j <= 2) continue;
        p.set(x, y, HAIR[(k * 2 + j) % 5 === 0 ? 3 : (k + (j >> 2)) % 3 === 0 ? 2 : 1]);
      }
    });
    p.set(cx + 2, hy, DARK);
    p.set(cx + 2, hy + 1, WAIL2);
  }

  p.outline(OUT);
  return p;
}

/** Der Klageschrei: ein heulender Geisterschädel mit einem Schweif aus kaltem Feuer – er folgt dem Spieler. */
function wailOrb(frame: number): Pix {
  const p = new Pix(16, 16);
  // Schweif: züngelt nach oben weg
  const lick: [number, number][] = frame
    ? [
        [8, 3],
        [9, 2],
        [9, 1],
        [10, 0],
        [4, 4],
        [3, 3],
        [3, 2],
        [12, 5],
        [13, 4],
      ]
    : [
        [7, 3],
        [7, 2],
        [6, 1],
        [6, 0],
        [11, 4],
        [12, 3],
        [12, 2],
        [3, 5],
        [2, 4],
      ];
  for (const [x, y] of lick) p.set(x, y, y < 2 ? WAIL0 : WAIL1);
  p.disc(8, 9, 5.6, 5.4, WAIL0);
  p.disc(8, 9, 4.6, 4.4, WAIL1);
  p.disc(7.2, 8, 3, 2.4, WAIL2);
  // Kiefer: schmaler als der Schädel
  p.rect(5, 13, 6, 2, WAIL0);
  p.rect(6, 13, 4, 1, WAIL1);
  // Augenhöhlen und der schreiende Mund
  p.rect(5, 7, 2, 3, OUT);
  p.rect(9, 7, 2, 3, OUT);
  p.set(4, 6, WAIL0);
  p.set(11, 6, WAIL0);
  p.disc(8, 12.4, 1.5, frame ? 2.2 : 1.8, OUT);
  return p;
}

// ---------------------------------------------------------------- Schinder

/** Fleischerhaken; (x, y) ist die Öse oben. */
function hookAt(p: Pix, x: number, y: number): void {
  p.set(x, y, IRON[5]);
  p.rect(x, y + 1, 1, 5, IRON[4]);
  p.rect(x + 1, y + 1, 1, 5, IRON[2]);
  // der Bogen und die Spitze
  p.rect(x + 1, y + 6, 3, 1, IRON[4]);
  p.rect(x + 1, y + 7, 3, 1, IRON[2]);
  p.rect(x + 4, y + 4, 1, 3, IRON[5]);
  p.set(x + 4, y + 3, IRON[5]);
  p.set(x + 5, y + 5, IRON[3]);
  p.set(x + 4, y + 2, GORE[2]);
  p.set(x + 3, y + 5, GORE[1]);
}

/** Hackbeil: das Blatt mit der linken oberen Ecke bei (x, y), der Stiel geht nach unten oder oben weg. */
function cleaverAt(p: Pix, x: number, y: number, handleDown: boolean): void {
  for (let j = 0; j < 8; j++) {
    for (let i = 0; i < 7; i++) {
      const edge = i === 6;
      p.set(x + i, y + j, edge ? IRON[5] : (i * 2 + j) % 6 === 0 ? RUST[0] : i < 2 ? IRON[2] : i < 4 ? IRON[3] : IRON[4]);
    }
  }
  p.set(x + 1, y + 1, DARK);
  // Scharten und Blut an der Schneide
  p.set(x + 6, y + 2, GORE[2]);
  p.set(x + 5, y + 3, GORE[1]);
  p.set(x + 6, y + 5, GORE[2]);
  p.set(x + 6, y + 6, GORE[1]);
  p.set(x + 5, y + 7, GORE[2]);
  // Stiel
  const hy = handleDown ? y + 8 : y - 3;
  p.rect(x + 1, hy, 2, 3, APRON[3]);
  p.rect(x + 2, hy, 1, 3, APRON[1]);
}

/**
 * Schinder: ein Koloss in Schürze und Sackleinen, in der einen Hand das Beil, in der anderen den
 * Haken an der Kette. pose: 0/1 = Schritt, 2 = das Beil ist zum Hieb erhoben, 3 = er schwingt den
 * Haken über dem Kopf, 4 = der Haken ist geworfen, der Arm noch vorgereckt.
 */
function flayer(pose: number): Pix {
  const p = new Pix(44, 48);
  const h = HIDE,
    cx = 22;
  const chop = pose === 2,
    whirl = pose === 3,
    cast = pose === 4;
  const phase = pose === 1 ? 1 : 0;
  const still = chop || whirl || cast;
  const bob = still ? 0 : phase;

  // Beine und Stiefel
  for (const sx of [-1, 1]) {
    const lift = !still && (sx < 0 ? phase : 1 - phase) ? 1 : 0;
    p.capsule(cx + sx * 5.5, 36, cx + sx * 6, 42 - lift, 3.3, 3, [hex('#0e0c14'), hex('#1a1722'), hex('#2a2634'), hex('#3b3648')]);
    p.rect(cx + sx * 6 - 4, 44 - lift, 8, 3, APRON[1]);
    p.rect(cx + sx * 6 - 4, 44 - lift, 8, 1, APRON[3]);
    p.set(cx + sx * 6 + (sx > 0 ? 3 : -4), 46 - lift, APRON[0]);
  }

  // der Arm mit dem Haken (links im Bild)
  if (whirl) {
    p.capsule(cx - 11, 19, cx - 16, 14, 3.2, 2.8, h.slice(1), 0.5);
    p.capsule(cx - 16, 14, cx - 16.5, 8, 2.8, 2.5, h.slice(1), 0.5);
    p.rect(cx - 18.5, 5, 4, 3, h[4]);
  } else if (cast) {
    p.capsule(cx - 11, 19, cx - 15.5, 17.5, 3.2, 2.8, h.slice(1), 0.5);
    p.capsule(cx - 15.5, 17.5, cx - 19, 14.5, 2.8, 2.5, h.slice(1), 0.5);
    p.rect(cx - 21.5, 12, 4, 3, h[4]);
    p.set(cx - 22, 12, IRON[5]);
    p.set(cx - 22, 14, IRON[3]);
  } else {
    const hy = 32 + bob + (phase ? -1 : 0);
    p.capsule(cx - 11.5, 20 + bob, cx - 14.5, 27 + bob, 3.3, 2.9, h.slice(1), 0.5);
    p.capsule(cx - 14.5, 27 + bob, cx - 15, hy, 2.9, 2.6, h.slice(1), 0.5);
    // die Kette: um die Faust geschlungen, der Haken baumelt
    for (let k = 0; k < 4; k++) p.set(cx - 18 + k, hy + 3, k & 1 ? IRON[5] : IRON[3]);
    for (let k = 0; k < 3 + phase; k++) p.set(cx - 19, hy + 4 + k, k & 1 ? IRON[5] : IRON[2]);
    hookAt(p, cx - 19, hy + 7 + phase);
    p.rect(cx - 17, hy, 4, 3, h[4]);
    p.set(cx - 17, hy, h[5]);
  }

  // Wanst und Schultern
  p.ball(cx, 28 + bob, 11.5, 10.5, h, 0.8);
  for (const sx of [-1, 1]) p.ball(cx + sx * 10.5, 19 + bob, 4.8, 4.4, h, 0.6);
  // Narben, grob vernäht
  for (const [dx, dy] of [
    [-9, 24],
    [-8, 25],
    [-7, 26],
    [9, 23],
    [10, 24],
    [11, 25],
  ]) {
    p.set(cx + dx, dy + bob, GORE[0]);
  }
  p.set(cx - 9, 26 + bob, h[5]);
  p.set(cx - 7, 24 + bob, h[5]);
  p.set(cx + 9, 25 + bob, h[5]);

  // Lederschürze: besudelt
  for (let y = 19; y < 41; y++) {
    const t = (y - 19) / 21;
    const hw = lerp(5, 8.2, Math.pow(t, 0.7));
    for (let x = Math.ceil(cx - hw - 0.5); x <= Math.floor(cx + hw - 0.5); x++) {
      const nx = (x + 0.5 - cx) / hw;
      if (y > 38 && (x + phase) % 3 === 0) continue;
      let i = nx < -0.55 ? 4 : nx < 0 ? 3 : nx < 0.5 ? 2 : 1;
      if ((x * 2 + y) % 7 === 0) i--;
      p.set(x, y + bob, APRON[clamp(i, 0, 4)]);
    }
  }
  // Träger
  for (let k = 0; k < 5; k++) {
    p.set(cx - 5 - k * 0.8, 19 - k * 0.6 + bob, APRON[3]);
    p.set(cx + 4 + k * 0.8, 19 - k * 0.6 + bob, APRON[2]);
  }
  // Blut: ein großer Fleck, Spritzer, eine Spur nach unten
  p.disc(cx - 1, 27 + bob, 3.6, 3, GORE[0]);
  p.disc(cx - 1.6, 26.6 + bob, 2.4, 2, GORE[1]);
  p.set(cx - 2, 26 + bob, GORE[2]);
  for (const [dx, dy] of [
    [3, 22],
    [5, 31],
    [-5, 33],
    [0, 31],
    [0, 32],
    [1, 33],
    [1, 35],
    [-4, 23],
    [6, 36],
  ]) {
    p.set(cx + dx, dy + bob, GORE[(dx + dy) & 1]);
  }
  // Gürtel mit Messern
  for (let x = -8; x <= 7; x++) p.set(cx + x, 36 + bob, x < -2 ? APRON[4] : APRON[2]);
  p.rect(cx + 4, 37 + bob, 1, 3, IRON[4]);
  p.rect(cx + 6, 37 + bob, 1, 2, IRON[3]);

  // der Arm mit dem Beil (rechts im Bild)
  if (chop) {
    p.capsule(cx + 11, 19, cx + 16, 16, 3.2, 2.8, h.slice(1), 0.5);
    p.capsule(cx + 16, 16, cx + 16.5, 12, 2.8, 2.5, h.slice(1), 0.5);
    cleaverAt(p, cx + 13, 0, true);
    p.rect(cx + 14, 10, 4, 3, h[4]);
    p.set(cx + 14, 10, h[5]);
  } else {
    const hy = 32 + bob + (phase ? 0 : -1);
    p.capsule(cx + 11.5, 20 + bob, cx + 14.5, 27 + bob, 3.3, 2.9, h.slice(1), 0.5);
    p.capsule(cx + 14.5, 27 + bob, cx + 15, hy, 2.9, 2.6, h.slice(1), 0.5);
    cleaverAt(p, cx + 13, hy + 5, false);
    p.rect(cx + 13, hy, 4, 3, h[4]);
    p.set(cx + 13, hy, h[5]);
  }

  // Kopf im Sack: mit einem Strick um den Hals gebunden
  const ky = 11 + bob;
  p.ball(cx, ky, 6.2, 6.8, SACK, 0.7);
  // Zipfel
  p.tri(cx - 3, ky - 5, cx + 1, ky - 6, cx - 4, ky - 10, SACK[3]);
  p.set(cx - 4, ky - 9, SACK[4]);
  // grobe Naht quer über die Stirn
  for (let x = -5; x <= 4; x += 2) p.set(cx + x, ky - 3, SACK[0]);
  // ein Auge schaut durch ein gerissenes Loch, das andere ist zugenäht
  p.rect(cx + 1, ky - 1, 3, 2, DARK);
  p.set(cx + 2, ky - 1, still ? emi('#ff7a3d') : EMBER);
  if (still) p.set(cx + 3, ky - 1, EMBER);
  p.set(cx + 4, ky - 2, SACK[0]);
  p.set(cx - 4, ky - 1, SACK[0]);
  p.set(cx - 3, ky, SACK[0]);
  p.set(cx - 2, ky - 1, SACK[0]);
  p.set(cx - 4, ky + 1, SACK[0]);
  p.set(cx - 2, ky + 1, SACK[0]);
  // wo der Mund ist, sickert es durch
  p.disc(cx - 0.5, ky + 3.4, 2.6, 1.4, GORE[0]);
  p.set(cx - 1, ky + 3, GORE[1]);
  p.set(cx, ky + 5, GORE[0]);
  // Strick
  for (let x = -5; x <= 4; x++) p.set(cx + x, ky + 6, x & 1 ? BONE[2] : BONE[3]);
  p.rect(cx + 3, ky + 7, 1, 3, BONE[2]);

  if (whirl) {
    // die Kette kreist über dem Kopf, der Haken am Ende
    for (let k = 0; k <= 13; k++) {
      const t = k / 13;
      const x = lerp(cx - 16.5, cx + 9, t),
        y = 4.5 - Math.sin(t * Math.PI) * 4;
      p.set(x, y, k & 1 ? IRON[5] : IRON[3]);
      if (k & 1) p.set(x, y + 1, IRON[1]);
    }
    hookAt(p, cx + 9, 5);
  }

  p.outline(OUT);
  return p;
}

/** Der Haken im Flug. */
function hookShot(): Pix {
  const p = new Pix(12, 12);
  p.rect(2, 0, 2, 2, IRON[5]);
  p.set(2, 1, IRON[2]);
  p.rect(2, 2, 2, 6, IRON[4]);
  p.rect(3, 2, 1, 6, IRON[2]);
  p.rect(3, 8, 5, 2, IRON[4]);
  p.rect(3, 9, 5, 1, IRON[2]);
  p.rect(8, 5, 2, 4, IRON[5]);
  p.set(9, 8, IRON[3]);
  p.rect(8, 3, 1, 2, IRON[5]);
  p.set(8, 2, GORE[2]);
  p.set(7, 6, GORE[1]);
  p.outline(OUT);
  return p;
}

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
  s.revenant0 = revenant(0, false);
  s.revenant1 = revenant(1, false);
  s.revenantA = revenant(0, true);
  s.revenantD0 = revenantDown(false);
  s.revenantD1 = revenantDown(true);
  s.alb0 = alb(0, false);
  s.alb1 = alb(1, false);
  s.albA = alb(0, true);
  s.basilisk0 = basilisk(0, false);
  s.basilisk1 = basilisk(1, false);
  s.basiliskA = basilisk(0, true);
  s.banshee0 = banshee(0, false);
  s.banshee1 = banshee(1, false);
  s.bansheeA = banshee(0, true);
  s.wail0 = wailOrb(0);
  s.wail1 = wailOrb(1);
  s.flayer0 = flayer(0);
  s.flayer1 = flayer(1);
  s.flayerA = flayer(2);
  s.flayerH = flayer(3);
  s.flayerC = flayer(4);
  s.hook0 = hookShot();
  s.hook1 = hookShot();
  s.link0 = chainLink(0);
  s.link1 = chainLink(1);
  return s;
}
