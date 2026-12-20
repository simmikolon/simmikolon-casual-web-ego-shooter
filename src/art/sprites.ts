// Alle Sprites des Spiels: Monster, Waffe, Pickups, Effekte, HUD-Symbole.
// Jede Figur wird aus schattierten Grundformen plus handgesetzten Pixeln gebaut.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { clamp, lerp, mulberry32 } from '../core/util';
import { UZIS } from './uzi';
import { arsenalSprites } from './arsenal';
import { frostSprites } from './frost';
import { hellSprites } from './hell';
import { laborSprites } from './labor';
import { klammSprites } from './klamm';
import { grauenSprites } from './grauen';
import { wichteSprites } from './wichte';
import { schwarmSprites } from './schwarm';

const OUT = hex('#0a0612');
const DARKMOUTH = hex('#1a0514');
const WHITE = hex('#ffffff');

const R = {
  flesh: ramp('#2a0a33', '#5c1452', '#9c1f5f', '#d63b6b', '#ff6f7d', '#ffb39a'),
  toxic: ramp('#0b2230', '#0f4a45', '#1a7a4c', '#3fb54a', '#9be04e', '#eaff8a'),
  brute: ramp('#2b0b1e', '#5e1220', '#a3241f', '#e0521f', '#ff8f2e', '#ffd166'),
  bone: ramp('#2d2438', '#5b4d63', '#9a8c8f', '#d1c4ae', '#f2ead3'),
  bloat: ramp('#2a1a2e', '#5b3a3a', '#8f6a33', '#c9a23a', '#f0d85a', '#fff7a8'),
  robe: ramp('#0c0616', '#1b0d30', '#2e1750', '#46267a', '#6238a6', '#8a5ad6'),
  ash: ramp('#0b0606', '#1d100e', '#341c17', '#4d281d', '#6e3822', '#96542b'),
  metal: ramp('#0d0f1a', '#1f2738', '#3a4a63', '#6a82a0', '#a9c4d6', '#e6f6ff'),
  gun: ramp('#0a0b14', '#171c2b', '#2a3448', '#465672', '#6f86a3', '#a9c4d6'),
  brass: ramp('#5a3a10', '#a8741c', '#e8b830', '#fff08a'),
  glove: ramp('#120a1a', '#24142f', '#3a2148', '#56306a'),
  eye: ramp('#5d7d86', '#a9cfc6', '#e8fff2', '#ffffff'),
  // kaltes Gebein des Häschers
  cold: ramp('#1c1830', '#3d3a5c', '#6f7396', '#a9b3cc', '#e4ecf7'),
  // der Schemen ist fast nur Schatten – seine Kontur leuchtet
  shade: ramp('#06050d', '#0e0b1c', '#17132e', '#221c44', '#30285e'),
  toad: ramp('#0e0c16', '#1f1a2b', '#372c3f', '#544355', '#77626b', '#a08c85'),
  belly: ramp('#3a2f3d', '#6b5a5c', '#a39480', '#d6c9a4'),
  cowl: ramp('#120a0a', '#25130f', '#3f2116', '#5d331f', '#7f4a2a', '#a8693a'),
  jelly: ramp('#0b0f3d', '#16237a', '#2145c4', '#3f7bf2', '#7db9ff', '#d9f1ff'),
  imp: ramp('#17142a', '#2e2850', '#4d4480', '#7468ad', '#a59bd6'),
  sack: ramp('#2e1c0e', '#553318', '#80502a', '#aa733f'),
};

const E = {
  yellow: emi('#ffe94d'),
  cyan: emi('#4df3ff'),
  blue: emi('#2a6cff'),
  magenta: emi('#ff3df0'),
  lime: emi('#a8ff3d'),
  orange: emi('#ff9a2e'),
  red: emi('#ff3b4a'),
  white: emi('#ffffff'),
  violet: emi('#b56bff'),
  // Galle der Unke
  bile: emi('#1ff0c0'),
  bileDim: emi('#0f9c80'),
  bilePale: emi('#b4ffe9'),
  // Kontur des Schemens
  wisp: emi('#93a4ff'),
  gold: emi('#ffd23f'),
};

// ---------------------------------------------------------------- Monster

/** Ghul: gehörnter Nahkämpfer, pink, glühende gelbe Augen. */
function grunt(phase: number, attack: boolean): Pix {
  const p = new Pix(32, 32);
  const f = R.flesh,
    cx = 16;
  const bob = attack ? 0 : phase;
  const liftL = phase ? 0 : 2,
    liftR = phase ? 2 : 0;
  const leg = f.slice(0, 4);

  // Beine + Füße
  p.capsule(cx - 4.5, 22, cx - 5, 28 - liftL, 2.6, 2.2, leg);
  p.capsule(cx + 4.5, 22, cx + 5, 28 - liftR, 2.6, 2.2, leg);
  for (const [sx, l] of [
    [-1, liftL],
    [1, liftR],
  ]) {
    const fx = cx + sx * 5;
    p.rect(fx - 3, 29 - l, 6, 2, f[1]);
    p.set(fx - 3, 30 - l, R.bone[3]);
    p.set(fx - 1, 30 - l, R.bone[3]);
    p.set(fx + 2, 30 - l, R.bone[3]);
  }

  // Arme (hinter dem Rumpf)
  for (const sx of [-1, 1]) {
    if (attack) {
      p.capsule(cx + sx * 7.5, 14, cx + sx * 11.5, 6.5, 2.5, 2.2, f.slice(1, 5));
      for (let k = -1; k <= 1; k++) {
        p.set(cx + sx * 11.5 + k * 2 - 0.5, 3, R.bone[4]);
        p.set(cx + sx * 11.5 + k * 2 - 0.5, 2, R.bone[3]);
      }
    } else {
      const sw = (phase ? 1 : -1) * sx;
      const hy = 22 + bob + sw;
      p.capsule(cx + sx * 7.5, 15 + bob, cx + sx * 10.5, hy, 2.4, 2.1, f.slice(1, 5));
      for (let k = -1; k <= 1; k++) p.set(cx + sx * 10.5 + k * 2 - 0.5, hy + 2.5, R.bone[4]);
    }
  }

  // Rumpf und Kopf
  p.ball(cx, 18 + bob, 7.5, 6.5, f, 0.6);
  p.ball(cx, 10.5 + bob, 6.5, 5.5, f, 0.4);
  // Rippen
  for (const sx of [-1, 1]) {
    p.set(cx + sx * 2 - (sx > 0 ? 1 : 0), 19 + bob, f[1]);
    p.set(cx + sx * 3 - (sx > 0 ? 1 : 0), 20 + bob, f[1]);
    p.set(cx + sx * 2 - (sx > 0 ? 1 : 0), 22 + bob, f[1]);
  }

  // Hörner
  for (const sx of [-1, 1]) {
    p.tri(cx + sx * 3, 6.5 + bob, cx + sx * 6.5, 8.5 + bob, cx + sx * 9, 1.5 + bob, R.bone[3]);
    p.set(cx + sx * 8.5 - 0.5, 2 + bob, R.bone[4]);
    p.set(cx + sx * 5 - 0.5, 7 + bob, R.bone[1]);
  }

  // Augen: schräg, glühend
  const ey = 9 + bob;
  p.rect(cx - 5, ey, 3, 2, E.yellow);
  p.rect(cx + 2, ey, 3, 2, E.yellow);
  p.set(cx - 3, ey, f[0]);
  p.set(cx + 2, ey, f[0]);
  p.set(cx - 5, ey + 1, emi('#ff9a2e'));
  p.set(cx + 4, ey + 1, emi('#ff9a2e'));

  // Maul
  const my = 13 + bob;
  const mh = attack ? 4 : 2;
  p.rect(cx - 4, my, 8, mh, DARKMOUTH);
  for (let x = -4; x < 4; x += 2) p.set(cx + x, my, R.bone[4]);
  if (attack) {
    for (let x = -3; x < 4; x += 2) p.set(cx + x, my + mh - 1, R.bone[4]);
    p.set(cx - 1, my + 2, E.red);
    p.set(cx, my + 2, E.red);
  } else {
    for (let x = -3; x < 4; x += 2) p.set(cx + x, my + 1, R.bone[3]);
  }

  p.outline(OUT);
  return p;
}

/** Speier: schwebendes Glotzauge mit Tentakeln, giftgrün, schießt Leuchtkugeln. */
function spitter(phase: number, attack: boolean): Pix {
  const p = new Pix(32, 32);
  const g = R.toxic,
    cx = 16;

  // Tentakel
  for (let i = 0; i < 4; i++) {
    const bx = cx - 6 + i * 4;
    let x = bx,
      y = 19;
    for (let s = 0; s < 5; s++) {
      const amp = attack ? 2.4 : 1.6;
      const nx = bx + Math.round(Math.sin(s * 1.3 + i * 1.7 + phase * Math.PI) * amp);
      const ny = 19 + (s + 1) * 2.2;
      const rr = 1.5 - s * 0.14;
      p.capsule(x + 0.5, y, nx + 0.5, ny, rr, rr - 0.1, g.slice(0, 4));
      x = nx;
      y = ny;
    }
  }

  // Körper
  p.ball(cx, 12.5, 9.5, 9, g, 0.7);

  // Stacheln oben
  for (const dx of [-6, -2.5, 2.5, 6]) {
    const yb = 4.5 + Math.abs(dx) * 0.42;
    p.tri(cx + dx - 1.5, yb + 1, cx + dx + 1.5, yb + 1, cx + dx * 1.25, yb - 3.5, R.bone[3]);
  }
  // Warzen
  p.set(cx - 7, 15, g[5]);
  p.set(cx + 6, 17, g[1]);
  p.set(cx + 7, 10, g[2]);
  p.set(cx - 6, 8, g[5]);

  // Auge
  p.ball(cx, 12.5, 5.4, 4.8, R.eye);
  if (attack) {
    p.disc(cx, 12.5, 3.6, 3.6, E.magenta);
    p.disc(cx, 12.5, 2.4, 2.4, E.yellow);
    p.disc(cx, 12.5, 1.2, 1.2, E.white);
  } else {
    p.disc(cx, 12.5, 2.9, 2.9, E.cyan);
    p.rect(cx - 1, 10, 2, 5, hex('#04121a'));
    p.set(cx - 2, 11, E.white);
  }
  // Lid
  for (let x = -5; x <= 4; x++) {
    const yy = 12.5 - Math.sqrt(Math.max(0, 1 - ((x + 0.5) / 5.4) ** 2)) * 4.8;
    p.set(cx + x, Math.floor(yy), g[1]);
  }

  // Zähnchen
  for (let x = -4; x <= 3; x++) {
    p.set(cx + x, 19, DARKMOUTH);
    if ((x & 1) === 0) p.set(cx + x, 20, R.bone[4]);
  }

  p.outline(OUT);
  return p;
}

/** Koloss: riesiger Schläger, glutrot, mit leuchtendem Bauchmaul. */
function brute(phase: number, attack: boolean): Pix {
  const p = new Pix(48, 48);
  const b = R.brute,
    cx = 24;
  const bob = attack ? 0 : phase;
  const liftL = phase ? 0 : 3,
    liftR = phase ? 3 : 0;

  // Beine
  p.capsule(cx - 6, 36, cx - 7.5, 42 - liftL, 4.2, 3.6, b.slice(0, 4));
  p.capsule(cx + 6, 36, cx + 7.5, 42 - liftR, 4.2, 3.6, b.slice(0, 4));
  for (const [sx, l] of [
    [-1, liftL],
    [1, liftR],
  ]) {
    const fx = cx + sx * 8;
    p.rect(fx - 5, 44 - l, 10, 3, b[1]);
    for (let k = -4; k <= 4; k += 3) p.set(fx + k, 46 - l, R.bone[3]);
  }

  // Arme + Fäuste
  for (const sx of [-1, 1]) {
    if (attack) {
      p.capsule(cx + sx * 13, 20, cx + sx * 15.5, 9, 4.4, 4.2, b.slice(1, 6));
      p.ball(cx + sx * 15.5, 6.5, 5.5, 5, b, 0.5);
      for (let k = -3; k <= 3; k += 2) p.set(cx + sx * 15.5 + k - 0.5, 3, R.bone[3]);
    } else {
      const sw = (phase ? 1.5 : -1.5) * sx;
      p.capsule(cx + sx * 13, 21 + bob, cx + sx * 16.5, 32 + bob + sw, 4.4, 4.0, b.slice(1, 6));
      p.ball(cx + sx * 16.5, 35.5 + bob + sw, 5.5, 5, b, 0.5);
      for (let k = -3; k <= 3; k += 2) p.set(cx + sx * 16.5 + k - 0.5, 39 + bob + sw, R.bone[3]);
    }
  }

  // Rumpf, Schultern, Kopf
  p.ball(cx, 27 + bob, 12.5, 11.5, b, 0.7);
  for (const sx of [-1, 1]) p.ball(cx + sx * 11, 19 + bob, 6.2, 5.6, b, 0.5);
  p.ball(cx, 13.5 + bob, 5.6, 5.2, b, 0.3);

  // Hörner
  for (const sx of [-1, 1]) {
    p.tri(cx + sx * 3.5, 10 + bob, cx + sx * 5.5, 14 + bob, cx + sx * 12, 5 + bob, R.bone[3]);
    p.tri(cx + sx * 9, 8 + bob, cx + sx * 12, 6.5 + bob, cx + sx * 12.5, 1.5 + bob, R.bone[4]);
  }

  // Augen
  p.rect(cx - 4, 13 + bob, 2, 1, E.yellow);
  p.rect(cx + 2, 13 + bob, 2, 1, E.yellow);
  p.set(cx - 2, 12 + bob, b[0]);
  p.set(cx + 1, 12 + bob, b[0]);
  p.rect(cx - 2, 16 + bob, 4, 1, b[0]);

  // Bauchmaul: glühender Schlund mit Zähnen
  const hw = attack ? [5, 8, 10, 11, 11, 10, 8, 5] : [6, 8, 9, 9, 8, 6];
  const my = (attack ? 23 : 25) + bob;
  for (let r = 0; r < hw.length; r++) {
    for (let x = -hw[r]; x < hw[r]; x++) {
      const edge = r === 0 || r === hw.length - 1 || x === -hw[r] || x === hw[r] - 1;
      const core = Math.abs(x + 0.5) < hw[r] * 0.45 && r > 1 && r < hw.length - 2;
      p.set(cx + x, my + r, edge ? DARKMOUTH : core ? E.yellow : E.orange);
    }
  }
  for (let x = -hw[1] + 1; x < hw[1] - 1; x += 3) {
    p.set(cx + x, my + 1, R.bone[4]);
    p.set(cx + x, my + 2, R.bone[3]);
    p.set(cx + x + 1, my + hw.length - 2, R.bone[4]);
    p.set(cx + x + 1, my + hw.length - 3, R.bone[3]);
  }

  // Glutrisse auf den Schultern
  for (const sx of [-1, 1]) {
    p.set(cx + sx * 11 - 0.5, 17 + bob, E.orange);
    p.set(cx + sx * 12 - 0.5, 18 + bob, E.orange);
    p.set(cx + sx * 12 - 0.5, 19 + bob, E.yellow);
    p.set(cx + sx * 13 - 0.5, 20 + bob, E.orange);
  }

  p.outline(OUT);
  return p;
}

/** Irrlicht: kleiner brennender Schädel, schnell, im Rudel. */
function skull(phase: number): Pix {
  const p = new Pix(16, 16);
  // Flamme
  p.disc(8, 8, 6.5, 6.5, E.blue);
  p.disc(8, 8.5, 5.4, 5.6, E.cyan);
  const tips = phase
    ? [
        [4, 0],
        [9, -1],
        [12, 1],
      ]
    : [
        [3, 1],
        [7, -1],
        [11, 0],
      ];
  for (const [tx, ty] of tips) {
    p.tri(tx - 2, 5, tx + 2, 5, tx + (phase ? 1 : -0.5), ty + 0.5, E.blue);
    p.set(tx, 3, E.cyan);
  }
  // Schädel
  p.ball(8, 9, 4.7, 4.3, R.bone);
  p.rect(6, 12, 5, 2, R.bone[2]);
  p.set(7, 13, DARKMOUTH);
  p.set(9, 13, DARKMOUTH);
  p.rect(5, 8, 2, 2, DARKMOUTH);
  p.rect(9, 8, 2, 2, DARKMOUTH);
  p.set(6, 9, E.magenta);
  p.set(9, 9, E.magenta);
  p.set(7, 11, DARKMOUTH);
  p.set(8, 11, DARKMOUTH);
  return p;
}

/** Blähling: aufgedunsener Sack voller Glutpusteln – explodiert. */
function bloater(phase: number, fuse: boolean): Pix {
  const p = new Pix(32, 32);
  const bl = R.bloat,
    cx = 16;
  const bob = fuse ? 0 : phase;
  const liftL = phase ? 0 : 1,
    liftR = phase ? 1 : 0;

  p.capsule(cx - 5, 25, cx - 6, 28 - liftL, 2.3, 2, bl.slice(0, 4));
  p.capsule(cx + 5, 25, cx + 6, 28 - liftR, 2.3, 2, bl.slice(0, 4));
  p.rect(cx - 9, 29 - liftL, 6, 2, bl[1]);
  p.rect(cx + 3, 29 - liftR, 6, 2, bl[1]);

  const rx = fuse ? 12.6 : 11.5,
    ry = fuse ? 12 : 11;
  p.ball(cx, 15 + bob, rx, ry, bl, 0.8);

  // Adern
  for (let i = 0; i < 5; i++) {
    p.set(cx - 9 + i, 20 + bob - (i >> 1), bl[1]);
    p.set(cx + 4 + i, 8 + bob + (i >> 1), bl[2]);
  }

  // Pusteln
  const pust: [number, number][] = [
    [-7, -4],
    [5, -7],
    [8, 1],
    [-9, 3],
    [-3, 7],
    [4, 6],
    [-1, -9],
  ];
  for (const [dx, dy] of pust) {
    const x = cx + dx,
      y = 15 + bob + dy;
    p.rect(x, y, 2, 2, fuse ? E.yellow : E.orange);
    p.set(x, y, fuse ? E.white : E.yellow);
    p.set(x + 2, y + 2, bl[1]);
  }

  // Gesicht
  p.rect(cx - 5, 12 + bob, 2, 2, DARKMOUTH);
  p.rect(cx + 3, 12 + bob, 2, 2, DARKMOUTH);
  p.set(cx - 4, 13 + bob, E.red);
  p.set(cx + 3, 13 + bob, E.red);
  for (let x = -4; x <= 3; x++) {
    p.set(cx + x, 17 + bob, DARKMOUTH);
    if ((x & 1) === 0) {
      p.set(cx + x, 16 + bob, R.bone[3]);
      p.set(cx + x, 18 + bob, R.bone[3]);
    }
  }

  p.outline(OUT);
  return p;
}

/**
 * Häscher: knochiges Hetztier, das auf seinen langen Armen läuft. Es duckt sich – und springt.
 * pose: 0/1 = schleicht, 2 = geduckt, 3 = im Sprung
 */
function leaper(pose: number): Pix {
  const p = new Pix(32, 32);
  const b = R.cold,
    cx = 16;
  const crouch = pose === 2,
    leap = pose === 3;
  const phase = pose === 1 ? 1 : 0;
  // der Rumpf: geduckt tief, im Sprung gestreckt
  const dy = crouch ? 3 : leap ? -2 : phase;
  const sinew = hex('#35123a');

  // Hinterläufe
  for (const sx of [-1, 1]) {
    if (leap) {
      p.capsule(cx + sx * 3.5, 23, cx + sx * 6, 30, 2, 1.3, b.slice(0, 3));
      p.set(cx + sx * 6 - 0.5, 31, b[3]);
    } else {
      const lift = !crouch && (sx < 0 ? phase : 1 - phase) ? 1 : 0;
      p.capsule(cx + sx * 4.5, 23 + dy * 0.4, cx + sx * 6, 28 - lift, 2.2, 1.8, b.slice(0, 3));
      p.rect(cx + sx * 6 - 2, 29 - lift, 4, 2, b[1]);
      p.set(cx + sx * 6 - 2, 30 - lift, b[3]);
      p.set(cx + sx * 6 + 1, 30 - lift, b[3]);
    }
  }

  // Brustkorb: dunkles Sehnenfleisch, darüber die Rippen – in der Mitte glimmt es
  const ty = 20 + dy;
  p.ball(cx, ty, 5.4, 5, [sinew, hex('#4a1a4c'), b[1]], 0.5);
  for (let k = 0; k < 3; k++) {
    const y = ty - 2 + k * 2;
    for (let x = -4 + k; x <= 3 - k; x++) p.set(cx + x, y, x < -1 ? b[4] : x > 0 ? b[2] : sinew);
  }
  p.set(cx - 1, ty - 1, E.red);
  p.set(cx, ty + 1, E.red);
  p.set(cx - 1, ty + 3, emi('#ff7a5c'));

  // Arme: lang und sehnig, mit Ellbogen nach außen
  for (const sx of [-1, 1]) {
    const shx = cx + sx * 7.5,
      shy = 13 + dy;
    const step = !crouch && !leap && (sx < 0 ? 1 - phase : phase) ? 2 : 0;
    const hx = cx + sx * (leap ? 12.5 : crouch ? 12.5 : 11),
      hy = leap ? 7 : crouch ? 27 : 27 - step;
    const ex = cx + sx * (leap ? 12 : crouch ? 14 : 12.5),
      ey = leap ? 13 : (shy + hy) / 2 - (crouch ? 1 : 0);
    p.capsule(shx, shy, ex, ey, 1.9, 1.5, b.slice(1, 5));
    p.capsule(ex, ey, hx, hy, 1.5, 1.4, b.slice(1, 5));
    // Klauen
    for (let k = -1; k <= 1; k++) {
      const kx = hx + k * 2 - 0.5;
      if (leap) {
        p.set(kx, hy - 2, b[3]);
        p.set(kx + sx * (k + 1) * 0.5, hy - 3, b[4]);
        p.set(kx + sx * (k + 1) * 0.5, hy - 4, b[4]);
        p.set(kx + sx * (k + 1), hy - 5, b[4]);
      } else {
        p.set(kx, hy + 2, b[4]);
        p.set(kx, hy + 3, b[4]);
      }
    }
    // Schulterblatt mit Dorn
    p.ball(shx, shy - 1, 2.8, 2.6, b, 0.4);
    p.tri(shx - 1.5, shy - 2, shx + 1.5, shy - 2, shx + sx * 2.5, shy - 8, b[3]);
    p.set(shx + sx * 2.5 - 0.5, shy - 7, b[4]);
    p.set(shx + sx * 0.5 - 0.5, shy - 2, b[1]);
  }

  // Kopf: Wolfsschädel, davor die Schnauze
  const hy = 11 + dy + (leap ? 3 : 0);
  for (const dx of [-3, 0, 3]) p.tri(cx + dx - 1.5, hy - 3, cx + dx + 1.5, hy - 3, cx + dx, hy - 8 + Math.abs(dx) * 0.7, b[2]);
  p.ball(cx, hy, 5.2, 4.6, b, 0.3);
  p.ball(cx, hy + 4, 3.4, 3, b.slice(1), 0.3);
  // Augen: tief in den Höhlen, rot – vor dem Sprung lodern sie
  const wild = crouch || leap;
  for (const sx of [-1, 1]) {
    const ex = cx + (sx < 0 ? -4 : 2);
    p.rect(ex - (sx < 0 ? 1 : 0), hy - 2, 3, 3, DARKMOUTH);
    p.rect(ex, hy - 1, 2, 2, E.red);
    if (wild) {
      p.set(ex + (sx < 0 ? 1 : 0), hy - 1, E.yellow);
      p.set(ex + (sx < 0 ? -1 : 2), hy - 2, E.red);
    }
  }
  p.set(cx - 1, hy + 3, sinew);
  p.set(cx, hy + 3, sinew);
  if (wild) {
    // der Rachen steht offen
    const mh = leap ? 4 : 3;
    p.rect(cx - 3, hy + 4, 6, mh, DARKMOUTH);
    for (let x = -3; x < 3; x += 2) {
      p.set(cx + x, hy + 4, b[4]);
      p.set(cx + x + 1, hy + 3 + mh, b[4]);
    }
    p.rect(cx - 1, hy + 5, 2, mh - 2, E.red);
  } else {
    for (let x = -3; x < 3; x++) p.set(cx + x, hy + 6, x & 1 ? DARKMOUTH : b[4]);
    // Reißzähne
    p.set(cx - 3, hy + 7, b[4]);
    p.set(cx + 2, hy + 7, b[4]);
  }

  p.outline(OUT);
  return p;
}

/**
 * Schemen: ein Schatten in zerfetzter Kutte, kaum mehr als eine leuchtende Kontur.
 * Er geht durch Wände. grab = er greift zu.
 */
function wraith(phase: number, grab: boolean): Pix {
  const p = new Pix(32, 40);
  const s = R.shade,
    cx = 16;

  // Arme: dünn und überlang
  for (const sx of [-1, 1]) {
    const hx = cx + sx * (grab ? 12 : 11.5),
      hy = grab ? 8 : 25 + (phase ? sx : -sx) * 0.5;
    const ex = cx + sx * (grab ? 11 : 10),
      ey = grab ? 16 : 20;
    p.capsule(cx + sx * 5.5, 16, ex, ey, 2, 1.5, s.slice(1, 5));
    p.capsule(ex, ey, hx, hy, 1.5, 1.1, s.slice(1, 5));
    // Finger
    for (let k = -1; k <= 1; k++) {
      const fx = hx + k * 1.5 - 0.5,
        dir = grab ? -1 : 1;
      p.set(fx, hy + dir * 2, s[3]);
      p.set(fx + sx * k * 0.4, hy + dir * 3, s[4]);
      p.set(fx + sx * k * 0.6, hy + dir * 4, E.wisp);
    }
  }

  // Kutte: läuft nach unten in einen Schweif aus, der hin und her weht
  for (let y = 13; y < 39; y++) {
    const t = (y - 13) / 25;
    const hw = lerp(7.4, 1, Math.pow(t, 1.25));
    const mid = cx + Math.sin((y - 13) * 0.24 + phase * Math.PI) * t * 3.2;
    for (let x = Math.ceil(mid - hw - 0.5); x <= Math.floor(mid + hw - 0.5); x++) {
      const nx = (x + 0.5 - mid) / Math.max(hw, 0.8);
      // unten ist der Stoff zerschlissen
      if (t > 0.45 && (x * 3 + y * 5 + phase * 2) % 7 === 0) continue;
      let i = nx < -0.5 ? 3 : nx < 0.15 ? 2 : 1;
      if ((x + (y >> 2)) % 5 === 0) i--;
      p.set(x, y, s[clamp(i, 0, 4)]);
    }
  }
  // matt glimmende Naht
  for (let y = 19; y < 31; y += 3) p.set(cx - 1 + (Math.sin((y - 13) * 0.24 + phase * Math.PI) * ((y - 13) / 25) * 3.2) | 0, y, emi('#4a55b8'));

  // Kapuze, darin nichts als zwei Augen
  p.ball(cx, 10, 6.8, 7.6, s.slice(1), 0.4);
  p.disc(cx, 11.5, 4.6, 5.2, s[0]);
  for (const sx of [-1, 1]) {
    const ex = cx + (sx < 0 ? -3 : 1);
    p.rect(ex, 10, 2, grab ? 3 : 2, E.white);
    p.set(ex + (sx < 0 ? -1 : 2), 9, E.wisp);
    if (grab) p.set(ex + (sx < 0 ? 0 : 1), 9, E.wisp);
  }
  if (grab) {
    // ein Maul reißt auf
    p.disc(cx, 15, 2.4, 2.2, E.wisp);
    p.disc(cx, 15, 1.3, 1.2, E.white);
  }

  p.outline(E.wisp);
  return p;
}

/**
 * Unke: breite Gruftkröte, die Galle in hohem Bogen speit. swell = die Kehle bläht sich zum Wurf.
 */
function toad(phase: number, swell: boolean): Pix {
  const p = new Pix(40, 32);
  const t = R.toad,
    cx = 20;
  const up = swell ? -1 : phase;

  // Hinterschenkel
  for (const sx of [-1, 1]) p.ball(cx + sx * 14, 22, 4.6, 5.4, t.slice(0, 5), 0.5);
  // Rumpf und Kopf in einem
  p.ball(cx, 19 + up, 14.5, 9.6, t, 0.8);
  p.ball(cx, 13 + up, 11, 6.6, t.slice(1), 0.6);

  // Augenhügel mit Querpupille
  for (const sx of [-1, 1]) {
    const ex = cx + sx * 7.5,
      ey = 8 + up;
    p.ball(ex, ey, 4, 3.8, t.slice(2), 0.3);
    if (swell) {
      p.rect(ex - 2, ey, 4, 1, E.yellow);
      p.set(ex - 0.5, ey, DARKMOUTH);
    } else {
      p.disc(ex, ey + 0.3, 2.5, 2.3, E.yellow);
      p.rect(ex - 2, ey, 4, 1, DARKMOUTH);
      p.set(ex - 2, ey - 1, E.white);
    }
  }

  // Kehlsack: prall und leuchtend, wenn sie gleich speit
  if (swell) {
    p.disc(cx, 22, 11.6, 8.4, E.bileDim);
    p.disc(cx - 0.6, 21.4, 9.6, 6.8, E.bile);
    p.disc(cx - 3, 19, 3.4, 2.4, E.bilePale);
    p.set(cx - 5, 18, E.white);
    for (const [dx, dy] of [
      [6, 3],
      [-7, 4],
      [2, 6],
    ]) {
      p.set(cx + dx, 21 + dy, E.bileDim);
    }
  } else {
    p.ball(cx, 22 + up, 7 + phase, 4.2 + phase * 0.6, R.belly, 0.5);
    p.set(cx - 3, 22 + up, E.bile);
    p.set(cx + 2, 24 + up, E.bile);
    p.set(cx + 4, 21 + up, E.bileDim);
  }

  // Maul: ein breiter Strich, die Winkel hängen
  const my = 16 + up;
  for (let x = -12; x <= 11; x++) {
    const sag = Math.abs(x + 0.5) > 9 ? 1 : 0;
    p.set(cx + x, my + sag, DARKMOUTH);
    if (swell && Math.abs(x + 0.5) < 6) p.set(cx + x, my + 1, DARKMOUTH);
  }
  p.set(cx - 2, 13 + up, t[0]);
  p.set(cx + 1, 13 + up, t[0]);

  // Warzen: manche glimmen
  const warts: [number, number, number][] = [
    [-11, 15, 1],
    [10, 13, 1],
    [-4, 9, 0],
    [3, 10, 1],
    [13, 19, 0],
    [-13, 20, 1],
    [0, 7, 0],
    [-9, 11, 0],
  ];
  for (const [dx, dy, lit] of warts) {
    p.set(cx + dx, dy + up, lit ? E.bile : t[5]);
    p.set(cx + dx + 1, dy + up + 1, t[1]);
  }

  // Vorderbeine mit gespreizten Zehen
  for (const sx of [-1, 1]) {
    p.capsule(cx + sx * 11, 21 + up, cx + sx * 14.5, 27, 2.6, 2.2, t.slice(1, 5));
    const fx = cx + sx * 15;
    p.rect(fx - 3, 28, 6, 2, t[2]);
    for (const k of [-3, -1, 2]) p.set(fx + k, 30, t[5]);
  }

  p.outline(OUT);
  return p;
}

/**
 * Glöckner: Gebein in brauner Kutte mit einer Glocke am Stab. Ihr Schlag peitscht die Brut auf.
 * toll = er läutet: Stab hochgerissen, die Glocke glüht.
 */
function ringer(phase: number, toll: boolean): Pix {
  const p = new Pix(40, 44);
  const c = R.cowl,
    bn = R.bone,
    br = R.brass,
    cx = 25;
  const bob = toll ? 0 : phase;

  // Stab mit Haken, daran die Glocke
  const sx0 = 12,
    top = toll ? 2 : 5;
  for (let y = top; y < 42; y++) {
    p.set(sx0, y, c[5]);
    p.set(sx0 + 1, y, c[3]);
    if (y % 9 === 4) p.set(sx0, y, c[2]);
  }
  p.rect(sx0 - 6, top - 1, 7, 1, c[5]);
  p.rect(sx0 - 6, top, 7, 1, c[3]);
  p.set(sx0 - 6, top + 1, c[5]);
  // Glocke: schwingt mit dem Schritt, beim Läuten weit aus
  const swing = toll ? -1 : phase ? 1 : 0;
  const bx = sx0 - 5.5 + swing,
    by = top + 1;
  const metal = toll ? [emi('#b8621a'), emi('#ffb52e'), E.yellow, E.white] : br;
  p.rect(bx - 0.5, by, 1, 2, br[1]);
  const widths = [1.5, 2.5, 3, 3.5, 3.5, 4, 4, 4.5, 5.5];
  widths.forEach((hw, k) => {
    for (let x = Math.ceil(bx - hw - 0.5); x <= Math.floor(bx + hw - 0.5); x++) {
      const nx = (x + 0.5 - bx) / hw;
      let i = nx < -0.5 ? 3 : nx < 0.1 ? 2 : nx < 0.6 ? 1 : 0;
      // der Rand ist wulstig und fängt das Licht
      if (k === widths.length - 1) i = Math.min(3, i + 1);
      p.set(x, by + 2 + k, metal[i]);
    }
  });
  // ein Glanzpunkt, der auch im Finstern blinkt
  p.set(bx - 2.5, by + 5, toll ? E.white : E.gold);
  p.rect(bx - 0.5 - swing, by + 11, 1, 2, br[0]);
  p.set(bx - 0.5 - swing, by + 13, br[1]);
  if (toll) {
    // der Schall: Bögen zu beiden Seiten
    for (let k = -2; k <= 2; k++) {
      p.set(bx - 7 + Math.abs(k) * 0.7 + 1, by + 6 + k * 1.6, E.yellow);
      p.set(bx + 8.5 - Math.abs(k) * 0.7, by + 6 + k * 1.6, E.yellow);
    }
  }

  // Kutte: glockig, mit Falten und zerfranstem Saum
  const hem = [0, 2, 1, 3, 0, 2, 3, 1];
  for (let y = 21; y < 43; y++) {
    const t = (y - 21) / 21;
    const hw = lerp(5.6, 9.6, Math.pow(t, 0.8));
    for (let x = Math.ceil(cx - hw - 0.5); x <= Math.floor(cx + hw - 0.5); x++) {
      const nx = (x + 0.5 - cx) / hw;
      if (y > 39 + hem[(x + phase * 2) & 7] - 1) continue;
      let i = nx < -0.6 ? 4 : nx < -0.15 ? 3 : nx < 0.45 ? 2 : 1;
      const fold = (x + (y >> 3)) % 5;
      if (fold === 0) i--;
      else if (fold === 1 && nx < 0.3) i++;
      p.set(x, y + bob, c[clamp(i, 0, 5)]);
    }
  }
  // Strick um die Hüfte
  for (let x = -6; x <= 5; x++) p.set(cx + x, 30 + bob, bn[2]);
  p.rect(cx + 2, 31 + bob, 1, 4, bn[2]);
  p.set(cx + 2, 35 + bob, bn[3]);
  // Knochenfüße
  for (const sx of [-1, 1]) {
    const lift = (sx < 0 ? phase : 1 - phase) && !toll ? 1 : 0;
    p.rect(cx + sx * 4 - 1, 42 - lift, 3, 1, bn[3]);
    p.set(cx + sx * 4 - 1, 43 - lift, bn[2]);
    p.set(cx + sx * 4 + 1, 43 - lift, bn[2]);
  }

  // linker Arm führt den Stab, der rechte hängt – beim Läuten reckt er sich
  p.capsule(cx - 5, 23 + bob, sx0 + 3, (toll ? 20 : 25) + bob, 2.8, 2.6, c.slice(1, 5));
  p.rect(sx0 - 1, (toll ? 19 : 24) + bob, 4, 3, bn[3]);
  p.set(sx0 - 1, (toll ? 19 : 24) + bob, bn[4]);
  p.set(sx0 + 2, (toll ? 21 : 26) + bob, bn[1]);
  if (toll) {
    p.capsule(cx + 5, 23, cx + 10, 14, 2.8, 2.4, c.slice(1, 5));
    p.ball(cx + 10.5, 11.5, 2, 2, bn.slice(1));
    for (let k = -1; k <= 1; k++) {
      p.set(cx + 10 + k * 2, 9, bn[4]);
      p.set(cx + 10 + k * 2 + k * 0.5, 8, bn[3]);
    }
  } else {
    p.capsule(cx + 5.5, 23 + bob, cx + 7.5, 32 + bob + (phase ? -1 : 0), 2.8, 2.5, c.slice(1, 5));
    p.rect(cx + 6, 34 + bob + (phase ? -1 : 0), 3, 2, bn[3]);
  }

  // Kapuze mit Schädel
  p.ball(cx, 14 + bob, 6.6, 7.2, c.slice(1), 0.5);
  p.disc(cx, 15.5 + bob, 4.5, 5.2, hex('#070308'));
  p.ball(cx, 15 + bob, 3.7, 3.9, bn);
  for (const sx of [-1, 1]) {
    const ex = cx + (sx < 0 ? -3 : 1);
    p.rect(ex, 14 + bob, 2, 2, DARKMOUTH);
    p.set(ex + (sx < 0 ? 1 : 0), 15 + bob, toll ? E.yellow : E.orange);
  }
  p.set(cx - 1, 17 + bob, DARKMOUTH);
  const jaw = toll ? 2 : 0;
  p.rect(cx - 2, 18 + bob, 4, 1 + jaw, toll ? DARKMOUTH : bn[2]);
  for (let x = -2; x < 2; x += 2) p.set(cx + x, 18 + jaw + bob, bn[4]);

  p.outline(OUT);
  return p;
}

/**
 * Gallert: ein blauer Klumpen, in dem noch treibt, was er verschlungen hat. Zerplatzt er,
 * werden zwei kleinere daraus. S = Kantenlänge (40 groß, 28 mittel, 18 klein);
 * pose: 0 = ruht, 1 = geduckt vor dem Hüpfer, 2 = reckt sich und schnappt.
 */
function slime(S: number, pose: number): Pix {
  const p = new Pix(S, S);
  const j = R.jelly,
    cx = S / 2;
  const big = S >= 36,
    tiny = S < 22;
  const rx = S * (pose === 1 ? 0.47 : pose === 2 ? 0.37 : 0.43),
    ry = S * (pose === 1 ? 0.27 : pose === 2 ? 0.44 : 0.34);
  const base = S - 3;
  const cy = base - ry * 0.72;

  // der Leib: eine Kuppel, unten platt
  for (let y = Math.floor(cy - ry); y <= base; y++) {
    for (let x = 0; x < S; x++) {
      const nx = (x + 0.5 - cx) / rx,
        ny = (y + 0.5 - cy) / ry;
      // zum Boden hin läuft er breit aus
      const foot = y > cy ? 1 + ((y - cy) / (base - cy)) * 0.12 : 1;
      if ((nx / foot) * (nx / foot) + (ny > 0 ? ny * ny * 0.55 : ny * ny) > 1) continue;
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - Math.min(1, ny * ny)));
      let t = (nx * -0.5 + ny * -0.62 + nz * 0.6 + 0.35) / 1.4;
      t += ((x + y) & 1 ? 0.5 : -0.5) * 0.7 / j.length;
      p.set(x, y, j[clamp(Math.floor(t * j.length), 0, j.length - 1)]);
    }
  }

  // was in ihm treibt: ein Schädel (nur im großen), Knöchelchen, Blasen
  const iy = cy + ry * 0.18;
  if (big) {
    const kx = cx + 8,
      ky = iy + 4;
    p.disc(kx, ky, 3.4, 3, hex('#9fc0f0'));
    p.rect(kx - 2, ky + 2, 4, 2, hex('#7fa3de'));
    p.set(kx - 2, ky, j[0]);
    p.set(kx + 1, ky, j[0]);
    p.set(kx - 1, ky + 3, j[1]);
    p.set(kx + 1, ky + 3, j[1]);
    p.rect(cx - 9, iy + 4, 4, 1, hex('#9fc0f0'));
    p.set(cx - 10, iy + 3, hex('#9fc0f0'));
    p.set(cx - 5, iy + 5, hex('#9fc0f0'));
  } else if (!tiny) {
    p.rect(cx + 2, iy + 2, 3, 1, hex('#9fc0f0'));
    p.set(cx + 5, iy + 1, hex('#9fc0f0'));
  }
  const bubbles: [number, number][] = big
    ? [
        [-8, -3],
        [9, -4],
        [-3, 5],
        [2, -6],
      ]
    : tiny
      ? [[3, 1]]
      : [
          [-6, 1],
          [5, -3],
        ];
  for (const [dx, dy] of bubbles) {
    p.set(cx + dx, iy + dy, j[5]);
    p.set(cx + dx, iy + dy + 1, j[1]);
  }

  // Augen und Maul
  const ey = cy - ry * 0.12,
    ed = tiny ? 2.5 : S * 0.15;
  const ew = tiny ? 1 : big ? 3 : 2,
    eh = tiny ? 2 : big ? 4 : 3;
  for (const sx of [-1, 1]) {
    const ex = Math.round(cx + sx * ed - ew / 2);
    p.rect(ex, ey, ew, eh, E.white);
    // die Pupille schielt zur Mitte
    if (!tiny) p.rect(ex + (sx < 0 ? ew - 1 : 0), ey + eh - 2, 1, 2, j[0]);
  }
  if (pose === 2) {
    const mw = tiny ? 2 : big ? 8 : 5,
      mh = tiny ? 2 : big ? 5 : 3;
    const mx = Math.round(cx - mw / 2),
      my = Math.round(ey + eh + 2);
    p.rect(mx, my, mw, mh, DARKMOUTH);
    if (!tiny) {
      for (let x = 0; x < mw; x += 2) p.set(mx + x, my, j[5]);
      p.rect(mx + 1, my + mh - 1, mw - 2, 1, hex('#4a1030'));
    }
  } else if (!tiny) {
    const mw = big ? 6 : 4;
    for (let x = 0; x < mw; x++) p.set(Math.round(cx - mw / 2) + x, ey + eh + 2 + (x === 0 || x === mw - 1 ? -1 : 0), j[0]);
  }

  // Glanzlicht
  const gx = cx - rx * 0.45,
    gy = cy - ry * 0.55;
  p.set(gx, gy, E.white);
  if (!tiny) {
    p.set(gx + 1, gy, j[5]);
    p.set(gx, gy + 1, j[5]);
    if (big) p.set(gx + 1, gy - 1, E.white);
  }

  p.outline(OUT);
  // Tropfen am Saum
  if (!tiny) {
    p.set(cx - rx * 0.8, base + 1, j[2]);
    p.set(cx + rx * 0.6 + (pose === 1 ? 2 : 0), base + 1, j[2]);
  }
  return p;
}

/**
 * Langfinger: ein kleiner Dieb mit Maske und prallem Sack. Greift nicht an – er rennt.
 */
function thief(phase: number): Pix {
  const p = new Pix(24, 24);
  const m = R.imp,
    sk = R.sack,
    cx = 10;
  const bob = phase;

  // der Sack über der Schulter, obenauf blinkt Gold
  p.ball(17, 10 - bob, 5.6, 6, sk, 0.5);
  p.rect(13, 5 - bob, 6, 1, sk[0]);
  p.set(15, 4 - bob, E.gold);
  p.set(17, 3 - bob, E.gold);
  p.set(18, 4 - bob, E.yellow);
  p.set(16, 3 - bob, phase ? E.white : E.gold);
  p.set(14, 3 - bob, E.gold);
  p.set(19, 3 - bob, phase ? E.gold : E.white);
  // Flicken
  p.rect(18, 11 - bob, 3, 3, sk[1]);
  p.set(19, 12 - bob, sk[3]);

  // Beine: rennen
  for (const sx of [-1, 1]) {
    const fwd = (sx < 0 ? phase : 1 - phase) ? 1 : 0;
    p.capsule(cx + sx * 2.5, 17, cx + sx * (3 + fwd), 21 - fwd, 1.7, 1.4, m.slice(0, 3));
    p.rect(cx + sx * (3 + fwd) - 2, 22 - fwd, 4, 1, m[1]);
  }

  // Rumpf, Arm am Sack
  p.ball(cx, 15 + bob * 0.5, 4.6, 4.2, m.slice(0, 4), 0.5);
  p.capsule(cx + 3, 13, 14, 9 - bob, 1.6, 1.4, m.slice(1, 4));
  p.capsule(cx - 4, 14, cx - 6.5, 17 + (phase ? -2 : 0), 1.5, 1.3, m.slice(1, 4));

  // Kopf mit Segelohren und langer Nase
  const hy = 8 + bob;
  for (const sx of [-1, 1]) p.tri(cx + sx * 3, hy - 1, cx + sx * 3, hy + 2, cx + sx * 8.5, hy - 3, m[2]);
  p.set(cx - 8, hy - 3, m[4]);
  p.ball(cx, hy, 4.6, 4.2, m, 0.3);
  // Maske
  p.rect(cx - 4, hy - 1, 8, 2, hex('#0c0a16'));
  p.set(cx - 3, hy - 1, E.yellow);
  p.set(cx + 1, hy - 1, E.yellow);
  p.set(cx - 2, hy, E.gold);
  p.set(cx + 2, hy, E.gold);
  // Nase und Grinsen
  p.rect(cx - 1, hy + 1, 2, 2, m[4]);
  p.set(cx - 1, hy + 3, m[3]);
  for (let x = -2; x <= 2; x++) p.set(cx + x, hy + 3 + (Math.abs(x) === 2 ? -1 : 0), x === 0 ? R.bone[4] : DARKMOUTH);

  p.outline(OUT);
  return p;
}

/**
 * Der Fürst: schwebender Leichnam in zerschlissener Robe, gekrönt, in jeder Hand eine Flamme.
 * cast = er zaubert: Arme hochgerissen, Flammen groß, Augen und Rachen lodern.
 */
function lord(phase: number, cast: boolean, ash = false): Pix {
  const p = new Pix(64, 64);
  const rb = ash ? R.ash : R.robe,
    bn = R.bone,
    cx = 32;
  const bob = cast ? 0 : phase;
  // der Aschefürst trägt dieselbe Gestalt in verkohltem Stoff: Glut statt Flüchen, eine Krone aus Flammen
  const hot = ash ? E.orange : E.magenta,
    dim = ash ? E.red : E.violet,
    eye = ash ? E.yellow : E.cyan;

  // Stehkragen hinter dem Kopf
  for (const sx of [-1, 1]) {
    p.tri(cx + sx * 4, 27 + bob, cx + sx * 13, 27 + bob, cx + sx * 15, 9 + bob, rb[1]);
    p.tri(cx + sx * 5, 27 + bob, cx + sx * 10, 27 + bob, cx + sx * 13.5, 13 + bob, rb[2]);
  }

  // Robe: Glocke mit Falten, vorn ein Streifen leuchtender Runen, unten ausgefranst
  const hem = [0, 3, 1, 4, 2, 5, 1, 3];
  for (let y = 25; y < 62; y++) {
    const t = (y - 25) / 36;
    const hw = lerp(8.5, 17, Math.pow(t, 0.75)) + Math.sin(y * 0.55 + phase * 2.2) * 0.9 * t;
    for (let x = Math.ceil(cx - hw - 0.5); x <= Math.floor(cx + hw - 0.5); x++) {
      const nx = (x + 0.5 - cx) / hw;
      if (y > 55 + hem[(x + phase * 3) & 7] - (Math.abs(nx) > 0.75 ? 3 : 0)) continue;
      let i = nx < -0.62 ? 4 : nx < -0.2 ? 3 : nx < 0.42 ? 2 : 1;
      const fold = (x + (y >> 3) + phase) % 6;
      if (fold === 0) i--;
      else if (fold === 1 && nx < 0.3) i++;
      if (Math.abs(x + 0.5 - cx) < 2.6) i = 0;
      else if (Math.abs(x + 0.5 - cx) < 3.6) i = 4;
      if (y > 51) i--;
      p.set(x, y + bob, rb[clamp(i, 0, 5)]);
    }
  }
  const glyph = cast ? E.white : hot;
  for (let k = 0; k < 4; k++) {
    const y = 37 + k * 5 + bob;
    p.set(cx - 1, y, glyph);
    p.set(cx, y, glyph);
    p.set(cx - 1 + (k & 1), y + 1, cast ? hot : dim);
    p.set(cx - (k & 1), y - 1, cast ? hot : dim);
  }
  // Geisterschleier unter dem Saum: er hat keine Füße
  for (let k = 0; k < 7; k++) {
    const x = cx - 13 + k * 4 + ((k + phase) & 1);
    const y = 59 + ((k * 3 + phase * 2) % 4);
    p.set(x, y, dim);
    if ((k + phase) & 1) p.set(x, y + 1, hot);
  }

  // Brustkette mit glimmendem Amulett
  for (let x = -5; x <= 5; x++) p.set(cx + x - (x > 0 ? 1 : 0), 29 + bob + Math.round(3 - (x * x) / 9), R.brass[2]);
  p.disc(cx, 33.5 + bob, 2.4, 2.4, R.brass[1]);
  p.disc(cx, 33.5 + bob, 1.5, 1.5, cast ? E.white : hot);

  // Ärmel, Knochenhände und die Flammen darüber
  for (const sx of [-1, 1]) {
    const hx = cx + sx * (cast ? 23 : 21.5),
      hy = (cast ? 15 : 39 + (phase ? -1 : 1) * sx) + bob;
    p.capsule(cx + sx * 12, 28 + bob, hx - sx * 2, hy + (cast ? 5 : -3), 4, 5, rb.slice(1, 6), 0.4);
    // weite Ärmelöffnung
    p.disc(hx - sx * 1.5, hy + (cast ? 3 : -1), 3.6, 3, rb[0]);
    p.ball(hx, hy, 2.4, 2.4, bn.slice(1));
    for (let k = -1; k <= 1; k++) {
      p.set(hx + k * 2 - 0.5, hy - 3, bn[4]);
      p.set(hx + k * 2 - 0.5 + sx * (k + 1) * 0.5, hy - 4, bn[3]);
    }
    const fy = hy - (cast ? 10 : 8.5),
      fr = cast ? 4.6 : 2.7;
    const outer = ash ? (sx < 0 ? E.orange : E.red) : sx < 0 ? E.magenta : E.cyan,
      inner = ash ? (sx < 0 ? emi('#ffe08a') : emi('#ffb070')) : sx < 0 ? emi('#ffb8fb') : emi('#c8faff');
    p.disc(hx, fy, fr, fr + 0.6, outer);
    p.tri(hx - fr * 0.7, fy - fr * 0.4, hx + fr * 0.7, fy - fr * 0.4, hx + (phase ? 1 : -1) * 1.2, fy - fr - (cast ? 4 : 3), outer);
    p.disc(hx, fy + 0.5, fr * 0.6, fr * 0.6, inner);
    p.disc(hx, fy + 0.8, fr * 0.28, fr * 0.28, E.white);
    if (cast) {
      p.set(hx - 6, fy + (phase ? 2 : -3), outer);
      p.set(hx + 6, fy + (phase ? -4 : 1), outer);
    }
  }

  // Schulterstücke mit Dornen
  for (const sx of [-1, 1]) {
    p.ball(cx + sx * 11.5, 26.5 + bob, 5.4, 4.2, ash ? R.brute : R.metal, 0.5);
    p.tri(cx + sx * 10, 23 + bob, cx + sx * 15, 24 + bob, cx + sx * 16.5, 16.5 + bob, bn[3]);
    p.set(cx + sx * 16 - 0.5, 18 + bob, bn[4]);
    p.set(cx + sx * 9 - 0.5, 27 + bob, ash ? E.orange : R.metal[5]);
  }

  // Kapuze, darin der Schädel
  p.ball(cx, 16 + bob, 9.2, 10, rb.slice(1), 0.5);
  p.disc(cx, 17.5 + bob, 6.6, 7.4, hex('#05030b'));
  p.ball(cx, 16.5 + bob, 5.3, 5.4, bn);
  const jaw = cast ? 2 : 0;
  p.rect(cx - 3, 21 + bob, 6, 2 + jaw, bn[2]);
  p.rect(cx - 2, 21 + bob, 4, 1 + jaw, cast ? hot : DARKMOUTH);
  if (cast) p.rect(cx - 1, 22 + bob, 2, 1, E.white);
  for (let x = -3; x < 3; x += 2) p.set(cx + x, 22 + jaw + bob, bn[4]);
  // Augenhöhlen
  for (const sx of [-1, 1]) {
    const ex = cx + (sx < 0 ? -4 : 1);
    p.rect(ex, 15 + bob, 3, 3, DARKMOUTH);
    p.rect(ex + (sx < 0 ? 1 : 0), 16 + bob, 2, 2, cast ? hot : eye);
    p.set(ex + 1, 16 + bob, E.white);
    if (cast) p.set(ex + (sx < 0 ? 0 : 2), 14 + bob, hot);
  }
  p.set(cx - 1, 19 + bob, DARKMOUTH);
  p.set(cx, 19 + bob, DARKMOUTH);

  // Krone – beim Aschefürsten ein Reif aus schwarzem Eisen, dessen Zacken lodern
  const br = ash ? R.gun : R.brass;
  p.rect(cx - 7, 7 + bob, 14, 3, br[1]);
  p.rect(cx - 7, 7 + bob, 14, 1, br[3]);
  p.rect(cx - 7, 9 + bob, 14, 1, br[0]);
  for (let k = -2; k <= 2; k++) {
    const x = cx + k * 3.25,
      top = (k === 0 ? 0.5 : Math.abs(k) === 1 ? 3 : 1.5) + bob + (ash && (k + phase) & 1 ? 1 : 0);
    p.tri(x - 1.6, 7 + bob, x + 1.6, 7 + bob, x, top, ash ? (k & 1 ? E.red : E.orange) : br[2]);
    p.set(x - 0.5, top + 1, ash ? E.yellow : br[3]);
  }
  p.set(cx - 1, 8 + bob, hot);
  p.set(cx, 8 + bob, E.white);
  p.set(cx - 5, 8 + bob, eye);
  p.set(cx + 4, 8 + bob, eye);

  p.outline(OUT);
  return p;
}

/** Symbole der Segen (9x9, werden in der Farbe des Segens eingefärbt). */
const PERK_ICONS: Record<string, string[]> = {
  // Blutstropfen
  vamp: ['....X....', '....X....', '...XXX...', '...XXX...', '..XXXXX..', '.XXXXXXX.', '.XX.XXXX.', '.XXXXXXX.', '..XXXXX..'],
  // Herz
  heart: ['.XX...XX.', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'],
  // Sanduhr
  calm: ['XXXXXXXXX', '.X.....X.', '..X.X.X..', '...XXX...', '....X....', '...X.X...', '..X.X.X..', '.X.XXX.X.', 'XXXXXXXXX'],
  // Kern in der Fassung
  core: ['..XXXXX..', '.X.....X.', 'X..XXX..X', 'X.XXXXX.X', 'X.XXXXX.X', 'X.XXXXX.X', 'X..XXX..X', '.X.....X.', '..XXXXX..'],
  // Doppelpfeil
  swift: ['X...X....', 'XX..XX...', '.XX..XX..', '..XX..XX.', '...XX..XX', '..XX..XX.', '.XX..XX..', 'XX..XX...', 'X...X....'],
  // Wellen, die nachklingen
  echo: ['...XXX...', '.XX...XX.', '.X.....X.', 'X..XXX..X', 'X..X.X..X', 'X..XXX..X', '.X.....X.', '.XX...XX.', '...XXX...'],
  // Dornenstern
  thorn: ['....X....', 'X...X...X', '.X.XXX.X.', '..XXXXX..', 'XXXXXXXXX', '..XXXXX..', '.X.XXX.X.', 'X...X...X', '....X....'],
  // Patrone
  heavy: ['....X....', '...XXX...', '..XXXXX..', '..XXXXX..', '..XXXXX..', '..XXXXX..', '..XXXXX..', '.........', '..XXXXX..'],
  // Schild
  ward: ['XXXXXXXXX', 'XXXXXXXXX', 'XX.....XX', 'XX..X..XX', 'XX..X..XX', '.XX...XX.', '.XX...XX.', '..XXXXX..', '...XXX...'],
  // Juwel
  greed: ['....X....', '...XXX...', '..XX.XX..', '.XX.X.XX.', 'XX.XXX.XX', '.XX.X.XX.', '..XX.XX..', '...XXX...', '....X....'],
  // Feuervogel
  phoenix: ['X...X...X', 'XX..X..XX', 'XXX.X.XXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '..XXXXX..', '.XX.X.XX.', '....X....'],
  // Hufeisenmagnet
  magnet: ['.XXX.XXX.', '.XXX.XXX.', '.........', '.XXX.XXX.', '.XXX.XXX.', '.XXX.XXX.', '.XXXXXXX.', '..XXXXX..', '...XXX...'],
  // Flamme
  ember: ['....X....', '....XX...', '...XXX...', '..XXXX.X.', '..XXXXXX.', '.XXX.XXX.', '.XX...XX.', '.XX...XX.', '..XXXXX..'],
  // Mauerwerk
  skin: ['XXXX.XXXX', 'XXXX.XXXX', '.........', 'XX.XXX.XX', 'XX.XXX.XX', '.........', 'XXXX.XXXX', 'XXXX.XXXX', '.........'],
  // Truhe
  rob: ['.XXXXXXX.', 'XXXXXXXXX', 'XXXXXXXXX', '.........', 'XXXX.XXXX', 'XXX...XXX', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX'],
  // Eisstern
  chill: ['..X.X.X..', '...XXX...', 'X...X...X', '.X..X..X.', 'XXXXXXXXX', '.X..X..X.', 'X...X...X', '...XXX...', '..X.X.X..'],
};

/** Male der Gezeichneten (9x9, schweben über dem Kopf und werden in der Farbe des Mals eingefärbt). */
const MARK_ICONS: Record<string, string[]> = {
  shield: PERK_ICONS.ward,
  // Doppelwinkel nach oben
  haste: ['....X....', '...XXX...', '..XX.XX..', '.XX...XX.', '....X....', '...XXX...', '..XX.XX..', '.XX...XX.', '.........'],
  // Schädel
  brood: ['..XXXXX..', '.XXXXXXX.', 'XX..X..XX', 'XX..X..XX', 'XXXXXXXXX', '.XXX.XXX.', '..XXXXX..', '..X.X.X..', '.........'],
  // Stern mit hohler Mitte
  hex: ['....X....', '...XXX...', '.X.XXX.X.', 'XXXX.XXXX', 'XXX...XXX', 'XXXX.XXXX', '.X.XXX.X.', '...XXX...', '....X....'],
};

/** Schild der Gezeichneten: kräftiger Rand, innen dünn schraffiert, oben links ein Glanzlicht. */
function bubble(): Pix {
  const p = new Pix(32, 32);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const dx = (x + 0.5 - 16) / 15.5,
        dy = (y + 0.5 - 16) / 15.5;
      const d = Math.hypot(dx, dy);
      if (d > 1) continue;
      const rim = d > 0.87;
      const shine = Math.hypot(dx + 0.42, dy + 0.46) < 0.2;
      const hatch = d > 0.5 && (x + y) % 5 === 0;
      if (rim || shine || hatch) p.set(x, y, WHITE);
    }
  }
  return p;
}

function icon(rows: string[]): Pix {
  const p = new Pix(rows[0].length, rows.length);
  p.stamp(0, 0, rows, { X: WHITE });
  return p;
}

/** Banner des Rottenführers: Wimpel mit Schwalbenschwanz an einer Stange, in zwei Lagen im Wind */
const BANNER: string[][] = [
  ['X........', 'XXXXXXXXX', 'XXXXXXXX.', 'XXXXXXX..', 'XXXXXXXX.', 'XXXXXXXXX', 'X........', 'X........', 'X........', 'X........', 'X........'],
  ['X........', 'XXXXXXX..', 'XXXXXXXXX', 'XXXXXXXX.', 'XXXXXXX..', 'XXXXXXXXX', 'X.....XX.', 'X........', 'X........', 'X........', 'X........'],
];

// ---------------------------------------------------------------- Objekte

function orb(frame: number, a: Col, b: Col): Pix {
  const p = new Pix(12, 12);
  const r = frame ? 4.6 : 3.9;
  p.disc(6, 6, r + 1, r + 1, a);
  p.disc(6, 6, r - 0.6, r - 0.6, b);
  p.disc(6, 6, r - 2.4, r - 2.4, E.white);
  if (frame) {
    p.set(1, 1, a);
    p.set(10, 9, a);
  } else {
    p.set(10, 2, a);
    p.set(1, 9, a);
  }
  return p;
}

function heart(): Pix {
  const p = new Pix(15, 13);
  const rows = [
    '..XXX...XXX..',
    '.XXXXX.XXXXX.',
    'XXXXXXXXXXXXX',
    'XXXXXXXXXXXXX',
    'XXXXXXXXXXXXX',
    '.XXXXXXXXXXX.',
    '..XXXXXXXXX..',
    '...XXXXXXX...',
    '....XXXXX....',
    '.....XXX.....',
    '......X......',
  ];
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < 13; x++) {
      if (rows[y][x] !== 'X') continue;
      const c = x + y > 15 ? emi('#c2143f') : x + y < 5 ? emi('#ff9db0') : emi('#ff3b5c');
      p.set(x + 1, y + 1, c);
    }
  }
  p.set(3, 3, E.white);
  p.set(4, 3, E.white);
  p.set(3, 4, E.white);
  p.outline(OUT);
  return p;
}

/** Overdrive-Pickup: Doppelpfeil nach oben. */
function over(): Pix {
  const p = new Pix(13, 15);
  const rows = [
    '.....X.....',
    '....XXX....',
    '...XXXXX...',
    '..XXX.XXX..',
    '.XXX...XXX.',
    '.XX..X..XX.',
    '....XXX....',
    '...XXXXX...',
    '..XXX.XXX..',
    '.XXX...XXX.',
    '.XX.....XX.',
  ];
  p.stamp(1, 2, rows, { X: E.yellow });
  p.set(6, 2, E.white);
  p.set(6, 3, E.white);
  p.set(6, 7, E.white);
  p.set(6, 8, E.white);
  p.outline(E.magenta);
  return p;
}

/** Schutzsiegel-Pickup: ein Schild aus blauem Glas mit hellem Kreuz. */
function ward(): Pix {
  const p = new Pix(13, 15);
  const rows = [
    'XXXXXXXXXXX',
    'XOOOOOOOOOX',
    'XOOOOWOOOOX',
    'XOOOOWOOOOX',
    'XOOWWWWWOOX',
    'XOOOOWOOOOX',
    'XOOOOWOOOOX',
    '.XOOOWOOOX.',
    '.XOOOOOOOX.',
    '..XOOOOOX..',
    '...XOOOX...',
    '....XOX....',
    '.....X.....',
  ];
  p.stamp(1, 1, rows, { X: emi('#6fb4ff'), O: emi('#12306b'), W: E.white });
  // Glanzlicht oben links
  p.set(2, 2, emi('#b9dcff'));
  p.set(3, 2, emi('#b9dcff'));
  p.set(2, 3, emi('#b9dcff'));
  p.outline(OUT);
  return p;
}

/** Raureif-Pickup: ein Eisstern mit sechs Armen, der funkelt (zwei Bilder). */
function frost(frame: number): Pix {
  const p = new Pix(15, 15);
  const ice = emi('#8fdcff'),
    pale = emi('#dff8ff');
  const c = 7;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + Math.PI / 2;
    const dx = Math.cos(a),
      dy = Math.sin(a);
    p.line(c, c, c + dx * 6, c + dy * 6, ice);
    // Widerhaken an jedem Arm
    for (const side of [-1, 1]) {
      const b = a + side * 0.95;
      p.line(c + dx * 3.6, c + dy * 3.6, c + dx * 3.6 + Math.cos(b) * 2, c + dy * 3.6 + Math.sin(b) * 2, ice);
    }
  }
  p.disc(7.5, 7.5, 1.6, 1.6, pale);
  p.set(c, c, E.white);
  p.outline(OUT);
  // Funkeln an wechselnden Spitzen
  for (let k = frame; k < 6; k += 2) {
    const a = (k / 6) * Math.PI * 2 + Math.PI / 2;
    p.set(Math.round(c + Math.cos(a) * 6), Math.round(c + Math.sin(a) * 6), E.white);
  }
  return p;
}

/** Lebenslicht-Pickup: eine Kerze im Messinghalter; ihre Flamme flackert (zwei Bilder). */
function candle(frame: number): Pix {
  const p = new Pix(9, 15);
  // Flamme
  p.set(frame ? 5 : 4, 1, E.orange);
  p.rect(frame ? 4 : 3, 2, 2, 1, E.orange);
  p.rect(3, 3, 3, 2, E.orange);
  p.set(4, 5, E.orange);
  p.set(4, 3, E.yellow);
  p.set(4, 4, E.white);
  // Docht, Wachs mit Lichtkante und einem Tropfen
  p.set(4, 6, hex('#2d2438'));
  p.rect(2, 7, 5, 5, emi('#d9c9a3'));
  p.rect(2, 7, 1, 5, emi('#fff3cf'));
  p.rect(6, 7, 1, 5, emi('#a8926a'));
  p.set(3, 7, emi('#fff3cf'));
  p.set(5, 8, emi('#fff3cf'));
  // Halter
  p.rect(1, 12, 7, 1, emi(R.brass[2]));
  p.rect(2, 13, 5, 1, emi(R.brass[1]));
  p.outline(OUT);
  return p;
}

/** Segen, der über dem Altar wartet: ein vierzackiger Stern, der atmet (zwei Bilder). */
function boon(frame: number): Pix {
  const p = new Pix(15, 15);
  const rim = emi('#c77dff'),
    mid = emi('#f0c8ff');
  const c = 7;
  const R = frame ? 6 : 5;
  for (let y = 0; y < 15; y++) {
    for (let x = 0; x < 15; x++) {
      // Astroide: schlank zu den Spitzen hin
      const v = Math.sqrt(Math.abs(x - c) / R) + Math.sqrt(Math.abs(y - c) / R);
      if (v <= 1.001) p.set(x, y, v < 0.5 ? E.white : v < 0.85 ? mid : rim);
    }
  }
  p.outline(OUT);
  // kurze schräge Strahlen
  const d = frame ? 4 : 3;
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    p.set(c + sx * d, c + sy * d, mid);
  }
  return p;
}

/** Farben der Munitionskerne: [Rand, Symbol, dunkles Inneres] */
export const CORE_COLORS: Record<string, [string, string, string]> = {
  split: ['#ff3df0', '#ffb8fb', '#2a0630'],
  arc: ['#2fd6ff', '#c8faff', '#06202e'],
  burn: ['#ff7a1e', '#ffd166', '#2e1006'],
  frost: ['#6f9bff', '#e6f2ff', '#081430'],
  blast: ['#ffe14d', '#ffc83a', '#302406'],
  ghost: ['#5dff7e', '#d2ffd9', '#06260e'],
  saw: ['#ff3a44', '#ffc2c6', '#30060a'],
  pull: ['#a86bff', '#e3cfff', '#160630'],
};

/** Liegt (dx, dy) auf einem Sägeblatt mit Radius r und n schrägen Zähnen der Höhe `tooth`? */
const onSaw = (dx: number, dy: number, r: number, n: number, rot: number, tooth: number): boolean => {
  const a = ((Math.atan2(dy, dx) + rot) / 6.283) * n;
  return Math.hypot(dx, dy) <= r + tooth * (a - Math.floor(a));
};

/** Symbol aus einer Formel: `at` sagt je Bildpunkt (relativ zur Mitte), was dort steht. */
function drawn(size: number, at: (dx: number, dy: number) => string): string[] {
  const rows: string[] = [];
  for (let y = 0; y < size; y++) {
    let row = '';
    for (let x = 0; x < size; x++) row += at(x + 0.5 - size / 2, y + 0.5 - size / 2);
    rows.push(row);
  }
  return rows;
}

const CORE_SYMBOLS: Record<string, string[]> = {
  // Fächer aus drei Splittern
  split: ['X...X...X', 'X...X...X', '.X..X..X.', '.X..X..X.', '..X.X.X..', '..X.X.X..', '...XXX...', '....X....', '....X....'],
  // Blitz
  arc: ['.....XX..', '....XX...', '...XX....', '..XXXXX..', '....XX...', '...XX....', '..XX.....', '.XX......', '.X.......'],
  // Flamme
  burn: ['....X....', '....XX...', '...XXX...', '..XXXX.X.', '..XXXXXX.', '.XXXOXXX.', '.XXOOOXX.', '.XXOOOXX.', '..XXXXX..'],
  // Eiskristall
  frost: ['....X....', '.X..X..X.', '..X.X.X..', '...XXX...', 'XXXXOXXXX', '...XXX...', '..X.X.X..', '.X..X..X.', '....X....'],
  // Bombe mit brennender Lunte
  blast: ['......O..', '.....OOO.', '.....XO..', '..XXXX...', '.XXXXXX..', '.XX.XXX..', '.XXXXXX..', '.XXXXXX..', '..XXXX...'],
  // Geist
  ghost: ['..XXXXX..', '.XXXXXXX.', '.XX.X.XX.', '.XX.X.XX.', '.XXXXXXX.', '.XXXXXXX.', '.XXXXXXX.', '.XXXXXXX.', '.X.X.X.X.'],
  // Sägeblatt mit schrägen Zähnen
  saw: drawn(9, (dx, dy) => (Math.hypot(dx, dy) < 0.9 ? '.' : onSaw(dx, dy, 2.5, 6, 0.3, 2) ? 'X' : '.')),
  // Strudel mit zwei Armen
  pull: drawn(9, (dx, dy) => {
    const d = Math.hypot(dx, dy);
    if (d < 0.8) return 'O';
    const ph = (Math.atan2(dy, dx) - d * 0.8) / Math.PI;
    return d <= 4.4 && ph - Math.floor(ph) < 0.44 ? 'X' : '.';
  }),
};

/** Munitionskern: Glaskugel mit leuchtendem Symbol. */
function core(kind: string, frame: number): Pix {
  const [rim, sym, dark] = CORE_COLORS[kind];
  const p = new Pix(17, 17);
  p.disc(8.5, 8.5, 6.6, 6.6, emi(rim));
  p.disc(8.5, 8.5, 5.3, 5.3, hex(dark));
  p.stamp(4, 4, CORE_SYMBOLS[kind], { X: emi(sym), O: E.white });
  // Glanzlicht auf dem Glas
  p.set(4, 3, E.white);
  p.set(3, 4, E.white);
  p.set(4, 4, emi(sym));
  p.outline(OUT);
  // Funkeln
  const sp: [number, number][] = frame ? [[1, 2], [15, 13], [13, 1]] : [[15, 3], [1, 13], [3, 15]];
  for (const [x, y] of sp) p.set(x, y, emi(sym));
  return p;
}

/** Sägeblatt im Flug (Säge-Kern): Stahl mit glühenden Zähnen; frame dreht es um einen halben Zahn weiter. */
function sawBlade(frame: number): Pix {
  const S = 15;
  const p = new Pix(S, S);
  const steel = ramp('#2b303d', '#474f61', '#6d788d', '#a3aec2');
  const rot = frame * (Math.PI / 8);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = x + 0.5 - S / 2,
        dy = y + 0.5 - S / 2;
      if (!onSaw(dx, dy, 4.4, 8, rot, 2.4)) continue;
      const d = Math.hypot(dx, dy);
      let c: Col;
      if (d < 1.3) c = hex('#1c0a0e');
      else if (d > 4.1) c = emi(d > 5.6 ? '#ff9aa0' : '#ff2a36');
      // Schliff: zwei helle Sektoren, die mit dem Blatt umlaufen
      else c = steel[clamp(Math.floor(1.6 + 1.5 * Math.sin(Math.atan2(dy, dx) * 2 + rot * 2 + 0.6) - (d > 3 ? 0 : 0.8)), 0, 3)];
      p.set(x, y, c);
    }
  }
  p.outline(OUT);
  return p;
}

/** Geist eines Gefallenen (Geister-Kern): ein kleiner Schemen mit wehendem Saum. */
/** Granate im Flug: dunkles Ei mit Zünderkappe; in jedem zweiten Bild blinkt die Lampe. */
function grenade(frame: number): Pix {
  const p = new Pix(9, 9);
  const g = ramp('#141c10', '#26341c', '#3c5028', '#587238', '#7c9a50');
  p.ball(4.5, 4.8, 3.3, 3.3, g, 1.2);
  p.rect(3, 0, 3, 2, hex('#2b3850'));
  p.set(4, 0, hex('#93adc8'));
  p.rect(2, 4, 5, 1, hex('#e0b01c'));
  p.set(4, 5, frame ? emi('#ff4a3a') : hex('#5a1410'));
  p.outline(hex('#06080a'));
  return p;
}

/** Plasmabolzen: ein gleißender Tropfen. */
function plasmaBolt(frame: number): Pix {
  const p = new Pix(11, 11);
  p.disc(5.5, 5.5, frame ? 4.6 : 4.1, frame ? 4.1 : 4.6, emi('#1fae92'));
  p.disc(5.5, 5.5, 3.2, 3.2, emi('#3dffd0'));
  p.disc(5.5, 5.5, 1.9, 1.9, emi('#eafffa'));
  if (frame) {
    p.set(1, 1, emi('#3dffd0'));
    p.set(9, 9, emi('#3dffd0'));
  } else {
    p.set(9, 1, emi('#3dffd0'));
    p.set(1, 9, emi('#3dffd0'));
  }
  return p;
}

/** Rakete von hinten: Leitwerk, Rumpf und das flackernde Triebwerk. */
function rocketBack(frame: number): Pix {
  const p = new Pix(13, 13);
  const g = ramp('#141c10', '#26341c', '#3c5028', '#587238');
  // Leitwerk
  p.rect(6, 0, 1, 13, hex('#2b3850'));
  p.rect(0, 6, 13, 1, hex('#2b3850'));
  p.ball(6.5, 6.5, 4.2, 4.2, g, 1.2);
  p.disc(6.5, 6.5, frame ? 2.9 : 2.4, frame ? 2.9 : 2.4, emi('#ff8a2a'));
  p.disc(6.5, 6.5, frame ? 1.7 : 1.3, frame ? 1.7 : 1.3, emi('#fff0b0'));
  p.outline(hex('#06080a'));
  return p;
}

function wisp(frame: number): Pix {
  const p = new Pix(11, 14);
  const body = ['...XXXXX...', '..XOOOOOX..', '.XOOOOOOOX.', '.XO.OOO.OX.', '.XO.OOO.OX.', '.XOOOOOOOX.', '.XOOOOOOOX.', '.XXOOOOOXX.', '..XOOOOOX..'];
  const tail = frame ? ['..XXOOOXX..', '...XXOXX...', '...X.XX....', '.....X.....'] : ['..XXOOOXX..', '...XXOXX...', '....XX.X...', '.....X.....'];
  p.stamp(0, 0, [...body, ...tail], { X: emi('#3fe06a'), O: emi('#d8ffdf') });
  p.outline(hex('#06260e'));
  return p;
}

function torch(frame: number, outer: Col, mid: Col): Pix {
  const p = new Pix(12, 18);
  const sway = [0, 1, -1][frame];
  // Flamme
  p.disc(6, 7.5, 3.6, 4.2, outer);
  p.tri(3.5, 6, 8.5, 6, 6 + sway * 1.6, 0.5, outer);
  p.disc(6, 8.5, 2.3, 2.9, mid);
  p.disc(6, 9.3, 1.2, 1.7, E.white);
  p.set(6 + sway * 2, 1, mid);
  if (frame === 1) p.set(2, 3, outer);
  if (frame === 2) p.set(9, 2, outer);
  // Halterung
  const m = R.metal;
  p.stamp(
    0,
    11,
    ['..ABBBBBBC..', '..BCCCCCCD..', '...BCCCCD...', '....BCCD....', '.....BD.....', '.....BD.....', '.....BD.....'],
    { A: m[5], B: m[4], C: m[2], D: m[1] },
  );
  return p;
}

/**
 * Fallgitter, eine Zelle breit und zwei hoch: Eisenstäbe mit Querbändern, unten Dornen.
 * Kachelt seitlich nahtlos; wird es hochgezogen, verschwindet der obere Teil im Sturz.
 */
function gate(): Pix {
  const p = new Pix(32, 64);
  const m = ramp('#0a0b10', '#191c25', '#2c313e', '#474f60', '#6c788b', '#9ca9ba');
  const rust = hex('#5a3524');
  const rng = mulberry32(77);
  for (let k = 0; k < 4; k++) {
    const x = 3 + k * 8;
    for (let y = 0; y < 60; y++) {
      p.set(x, y, m[4]);
      p.set(x + 1, y, m[3]);
      p.set(x + 2, y, m[1]);
      if (rng() < 0.07) p.set(x + 1, y, rust);
      if (rng() < 0.05) p.set(x, y, m[5]);
    }
    // Dorn
    p.set(x, 60, m[3]);
    p.set(x + 1, 60, m[3]);
    p.set(x + 2, 60, m[1]);
    p.set(x + 1, 61, m[4]);
    p.set(x + 2, 61, m[1]);
    p.set(x + 1, 62, m[5]);
    p.set(x + 1, 63, m[5]);
  }
  for (const y of [5, 21, 37, 53]) {
    for (let x = 0; x < 32; x++) {
      p.set(x, y, m[5]);
      p.set(x, y + 1, m[3]);
      p.set(x, y + 2, m[2]);
      p.set(x, y + 3, m[0]);
      if (rng() < 0.1) p.set(x, y + 1, rust);
    }
    // Nieten an den Kreuzungen
    for (let k = 0; k < 4; k++) {
      p.set(4 + k * 8, y + 1, m[5]);
      p.set(4 + k * 8, y + 2, m[1]);
    }
  }
  return p;
}

/**
 * Eispfropf in einem Tor der Frostwarte, eine Zelle breit und zweieinhalb hoch: massives Eis, darin
 * das Frostsiegel. stage 0 = unversehrt, 1 = erste Sprünge, 2 = kurz vor dem Bersten. Kachelt
 * seitlich nahtlos.
 */
function iceGate(stage: number): Pix {
  const W = 32,
    H = 80;
  const p = new Pix(W, H);
  const ice = ramp('#081a30', '#0f2d4c', '#18476f', '#286896', '#4a93bf', '#8ecbe6');
  const snow = ramp('#566d93', '#7c95b8', '#a3bad6', '#c8dbee', '#ecf5ff');
  const rng = mulberry32(311);
  const k1 = (6.283 * 3) / W,
    k2 = (6.283 * 2) / W;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      // senkrechte Schlieren, quer dazu die Schichten des Gletschers
      let i = 2 + (Math.sin(x * k1 + Math.sin(y * 0.13) * 1.5) > 0.3 ? 1 : 0) + (Math.sin(y * 0.4 + Math.sin(x * k2) * 2) > 0.72 ? 1 : 0);
      if ((y + Math.round(Math.sin(x * k2) * 2)) % 13 === 0) i--;
      if (rng() < 0.06) i += rng() < 0.5 ? -1 : 1;
      p.set(x, y, ice[clamp(i, 0, 5)]);
    }
  }
  // Reif an der Oberkante, eine Schneewehe am Fuß
  for (let x = 0; x < W; x++) {
    const top = 2 + Math.round(Math.sin(x * k2 + 1) * 1.2);
    for (let y = 0; y < top; y++) p.set(x, y, snow[3]);
    const foot = 4 + Math.round(Math.sin(x * k1 + 2) * 1.5 + Math.sin(x * k2) * 1);
    for (let y = H - foot; y < H; y++) p.set(x, y, snow[y === H - foot ? 4 : rng() < 0.2 ? 2 : 3]);
  }
  // das Siegel: ein Schneestern, der mit jedem Sprung heller glüht
  const lo = emi('#1f8fc9'),
    mid = emi('#5fe6ff'),
    hi = emi('#e2fdff');
  const ray = stage === 0 ? lo : mid,
    core = stage === 2 ? hi : stage === 1 ? mid : lo;
  const cx = 15.5,
    cy = 42.5;
  for (let a = 0; a < 6; a++) {
    const ang = (a / 6) * 6.283 + 0.5236;
    const dx = Math.cos(ang),
      dy = Math.sin(ang);
    for (let r = 1; r <= 11; r++) {
      p.set(Math.round(cx + dx * r), Math.round(cy + dy * r), r < 5 ? core : ray);
      if (r === 6 || r === 9) {
        for (const sd of [-1, 1]) {
          for (let b = 1; b <= 2; b++) p.set(Math.round(cx + dx * r + Math.cos(ang + sd * 1.05) * b), Math.round(cy + dy * r + Math.sin(ang + sd * 1.05) * b), ray);
        }
      }
    }
  }
  p.rect(14, 41, 4, 4, core);
  p.rect(15, 42, 2, 2, stage > 0 ? hi : mid);
  // Sprünge laufen vom Siegel aus durch den Pfropf
  const walks = stage === 0 ? 0 : stage === 1 ? 4 : 10;
  const crack = mulberry32(977);
  for (let k = 0; k < walks; k++) {
    let a = crack() * 6.283;
    let x = cx + Math.cos(a) * 6,
      y = cy + Math.sin(a) * 6;
    const len = stage === 1 ? 12 + crack() * 10 : 22 + crack() * 26;
    for (let s = 0; s < len; s++) {
      const px = ((Math.round(x) % W) + W) % W,
        py = Math.round(y);
      p.set(px, py, stage === 2 && s < len * 0.55 ? (s % 3 === 0 ? hi : mid) : snow[4]);
      if (stage === 2) p.set(px + 1, py, ice[0]);
      a += (crack() - 0.5) * 1.1;
      x += Math.cos(a);
      y += Math.sin(a) * 1.25;
    }
  }
  return p;
}

/** Eiskristalle, die aus dem Boden der Höhle wachsen: ein Büschel kalter, leuchtender Spitzen. */
function shard(frame: number): Pix {
  const p = new Pix(20, 28);
  const a = emi('#1f8fc9'),
    b = emi('#5fe6ff'),
    c = emi('#e2fdff');
  // [Fußpunkt x, Spitze x, Spitze y, halbe Breite]
  const spikes = [
    [5, 2, 10, 2.2],
    [15, 18, 8, 2.2],
    [8, 6, 4, 2.6],
    [12, 14, 1, 3],
    [10, 10, 12, 3.4],
  ];
  for (const [fx, tx, ty, hw] of spikes) {
    for (let y = ty; y < 28; y++) {
      const t = (y - ty) / (27 - ty);
      const mx = tx + (fx - tx) * t;
      const w = 0.5 + hw * Math.min(1, t * 1.6);
      for (let x = Math.ceil(mx - w); x <= Math.floor(mx + w); x++) {
        const nx = (x - mx) / w;
        p.set(x, y, nx < -0.3 ? c : nx < 0.35 ? b : a);
      }
    }
  }
  if (frame) {
    p.set(13, 5, E.white);
    p.set(14, 4, E.white);
    p.set(5, 13, E.white);
  } else {
    p.set(7, 8, E.white);
    p.set(16, 12, E.white);
  }
  p.outline(emi('#0f4f86'));
  return p;
}

function lamp(frame: number, glass = emi('#7dd62a'), core: number = E.lime, hot = emi('#f4ffd0')): Pix {
  const p = new Pix(10, 14);
  const m = R.metal;
  p.rect(4, 0, 2, 4, m[2]); // Kette
  p.set(4, 1, m[0]);
  p.set(5, 3, m[0]);
  p.rect(2, 4, 6, 1, m[4]);
  p.rect(1, 5, 8, 6, m[1]);
  p.rect(2, 5, 6, 6, glass);
  p.rect(3, 6, 4, 4, core);
  p.rect(4, 7 + (frame ? 0 : 1), 2, 2, hot);
  p.rect(4, 5, 1, 6, m[1]);
  p.rect(2, 11, 6, 1, m[4]);
  p.rect(4, 12, 2, 1, m[2]);
  return p;
}

/** Fangstange auf einem Blitzableiter: Kupferspitze über einem Kranz aus Zinken, an der Spitze das Elmsfeuer. */
function rodTip(frame: number): Pix {
  const p = new Pix(12, 30);
  const cu = [hex('#38190e'), hex('#874520'), hex('#da984e')];
  const pat = hex('#429a7d');
  // Stange, nach oben verjüngt
  p.rect(5, 6, 2, 24, cu[1]);
  p.rect(5, 6, 1, 24, cu[2]);
  p.rect(5, 2, 1, 5, cu[2]);
  p.set(6, 5, cu[1]);
  // Kranz: vier Zinken, vom Grünspan angelaufen
  p.rect(2, 20, 8, 1, cu[2]);
  p.rect(2, 21, 8, 1, cu[0]);
  for (const x of [1, 4, 7, 10]) {
    p.rect(x, 15, 1, 6, x === 4 || x === 7 ? cu[1] : pat);
    p.set(x, 14, cu[2]);
  }
  p.rect(3, 27, 6, 3, cu[0]);
  p.rect(3, 27, 6, 1, cu[2]);
  p.set(4, 24, pat);
  p.set(6, 12, pat);
  // Elmsfeuer: ein Büschel an der Spitze, es zuckt
  const hot = emi('#fffbd2'),
    glow = emi('#ffe04a');
  p.set(5, 1, hot);
  p.set(5, 0, glow);
  if (frame === 0) {
    p.set(4, 1, glow);
    p.set(6, 0, glow);
    p.set(1, 13, glow);
    p.set(10, 13, hot);
  } else {
    p.set(6, 1, glow);
    p.set(4, 0, glow);
    p.set(1, 13, hot);
    p.set(10, 13, glow);
    p.set(7, 13, glow);
  }
  return p;
}

function crystal(frame: number): Pix {
  const p = new Pix(16, 36);
  const cx = 8;
  for (let y = 1; y < 35; y++) {
    const hw = y < 11 ? lerp(0.6, 6.2, (y - 1) / 10) : lerp(6.2, 0.6, (y - 11) / 23);
    for (let x = Math.ceil(cx - hw - 0.5); x <= Math.floor(cx + hw - 0.5); x++) {
      const nx = (x + 0.5 - cx) / Math.max(hw, 0.6);
      let c: Col;
      if (nx < -0.35) c = emi('#f0d9ff');
      else if (nx < 0.25) c = emi('#c98bff');
      else c = emi('#7a3fe0');
      if (y < 11 && nx >= -0.35 && nx < 0.25) c = emi('#dcb4ff');
      p.set(x, y, c);
    }
  }
  // Facettenkante + Funkeln
  for (let y = 11; y < 30; y += 1) if ((y + frame) % 3 === 0) p.set(cx + 1, y, emi('#a060f0'));
  if (frame) {
    p.set(5, 8, E.white);
    p.set(4, 8, E.white);
    p.set(5, 7, E.white);
    p.set(5, 9, E.white);
  } else {
    p.set(6, 16, E.white);
    p.set(9, 5, E.white);
  }
  p.outline(emi('#4a1fa8'));
  return p;
}

function splat(seed: number): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(16, 16);
  for (let i = 0; i < 5; i++) {
    const a = rng() * 6.283,
      d = rng() * 3.2;
    const r = 1.4 + rng() * 2.4;
    p.disc(8 + Math.cos(a) * d, 8 + Math.sin(a) * d, r, r, WHITE);
  }
  for (let i = 0; i < 7; i++) {
    const a = rng() * 6.283,
      d = 4.5 + rng() * 3;
    p.set(8 + Math.cos(a) * d, 8 + Math.sin(a) * d, WHITE);
  }
  return p;
}

// ---------------------------------------------------------------- Waffe

/** Das MG aus der Ich-Perspektive (von hinten oben). frame 1 = Schussbild. */
function weapon(frame: number): Pix {
  const p = new Pix(128, 96);
  const cx = 64;
  const g = R.gun,
    m = R.metal;
  const box = ramp('#141a12', '#26331c', '#3d5226', '#5a7534', '#86a04c');

  const cyl = (y0: number, y1: number, hw0: number, hw1: number, rmp: Col[], dither: number): void => {
    for (let y = y0; y < y1; y++) {
      const hw = lerp(hw0, hw1, (y - y0) / Math.max(1, y1 - y0 - 1));
      for (let x = Math.ceil(cx - hw - 0.5); x <= Math.floor(cx + hw - 0.5); x++) {
        const nx = (x + 0.5 - cx) / hw;
        const nz = Math.sqrt(Math.max(0, 1 - nx * nx));
        let t = (nx * -0.55 + nz * 0.83 + 0.3) / 1.3;
        if (dither > 0) t += ((((x + y) & 1) ? 0.5 : -0.5) * dither) / rmp.length;
        p.set(x, y, rmp[clamp(Math.floor(t * rmp.length), 0, rmp.length - 1)]);
      }
    }
  };

  // Munitionskasten links
  for (let y = 68; y < 96; y++) {
    for (let x = 12; x < 40; x++) {
      let c = box[2];
      if (x < 14 || y < 70) c = box[4];
      else if (x > 36) c = box[1];
      else if (((x + y) & 1) === 0 && x > 26) c = box[1];
      p.set(x, y, c);
    }
  }
  p.rect(17, 78, 12, 2, hex('#e8b830'));
  p.rect(17, 82, 7, 2, hex('#e8b830'));
  p.rect(12, 74, 28, 1, box[0]);

  // Patronengurt: im Bogen vom Kasten ins Gehäuse
  const sh = frame ? 2.5 : 0;
  for (let i = 0; i < 6; i++) {
    const t = clamp((i * 5 + sh) / 27, 0, 1);
    const bx = lerp(19, 45, t);
    const by = 66 - Math.sin(t * Math.PI) * 7 - t * 5;
    p.rect(bx - 2, by + 1, 5, 2, g[1]); // Gurtglied
    p.capsule(bx, by - 2, bx, by + 5, 2.1, 2.1, R.brass);
    p.disc(bx, by - 4.5, 1.5, 2.2, hex('#d9703a'));
  }

  // Gehäuse: kantiger Kasten, flächig schattiert
  for (let y = 54; y < 96; y++) {
    const hw = lerp(21, 27, (y - 54) / 41);
    for (let x = Math.ceil(cx - hw - 0.5); x <= Math.floor(cx + hw - 0.5); x++) {
      const nx = (x + 0.5 - cx) / hw;
      let c = g[3];
      if (nx < -0.86) c = g[5];
      else if (nx < -0.76) c = g[4];
      else if (nx > 0.8) c = g[1];
      else if (nx > 0.68) c = g[2];
      else if (nx > 0.25 && ((x + y) & 1)) c = g[2];
      if (y === 54) c = g[5];
      else if (y === 55) c = g[4];
      p.set(x, y, c);
    }
  }
  // Deckel mit Rippen
  p.rect(cx - 14, 60, 28, 24, g[2]);
  p.rect(cx - 14, 60, 28, 1, g[5]);
  p.rect(cx - 14, 60, 1, 24, g[4]);
  p.rect(cx + 13, 60, 1, 24, g[0]);
  p.rect(cx - 14, 83, 28, 1, g[0]);
  for (let y = 64; y < 81; y += 4) {
    p.rect(cx - 10, y, 20, 1, g[0]);
    p.rect(cx - 10, y + 1, 20, 1, g[4]);
  }
  for (const sx of [-1, 1]) {
    p.set(cx + sx * 12 - (sx > 0 ? 1 : 0), 62, g[5]);
    p.set(cx + sx * 12 - (sx > 0 ? 1 : 0), 81, g[5]);
  }
  // Kernkammer im Deckel: leer dunkel, mit geladenem Kern leuchtet sie (HUD legt 'socket' darüber)
  p.disc(cx, 72, 6.2, 6.2, g[0]);
  p.disc(cx, 72, 5.2, 5.2, m[3]);
  p.disc(cx, 71.4, 5.2, 4.6, m[5]);
  p.disc(cx, 72.4, 4.6, 4.6, m[2]);
  p.disc(cx, 72, 3.6, 3.6, hex('#05050c'));
  p.set(cx - 2, 70, g[2]);
  // Kimme
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? cx - 6 : cx + 2;
    p.rect(x0, 87, 4, 6, g[4]);
    p.rect(x0, 87, 4, 1, g[5]);
    p.rect(x0 + 3, 88, 1, 5, g[1]);
  }
  // Spannhebel rechts
  p.rect(cx + 23, 66, 8, 4, g[3]);
  p.rect(cx + 23, 66, 8, 1, g[5]);
  p.rect(cx + 29, 64, 4, 8, g[4]);
  p.rect(cx + 29, 64, 4, 1, g[5]);
  p.rect(cx + 32, 65, 1, 7, g[1]);

  // Laufmantel mit Kühllöchern (das macht es zum MG)
  cyl(17, 51, 8, 11.5, [g[1], g[2], g[2], g[3], g[3], g[4]], 0.5);
  // schmaler Glanzstreifen
  for (let y = 19; y < 50; y++) p.set(cx - Math.round(lerp(3, 4.5, (y - 17) / 33)), y, g[5]);
  const rows = [21, 26, 32, 38, 45];
  rows.forEach((vy, k) => {
    const hw = lerp(8, 11.5, (vy - 17) / 33);
    for (const fx of [-0.52, 0, 0.52]) {
      const vx = Math.round(cx + fx * hw);
      const sz = k < 2 ? 2 : 3;
      p.rect(vx - 1, vy - 1, sz, sz, hex('#04040a'));
      p.rect(vx - 1, vy - 1 + sz, sz, 1, g[5]);
    }
  });
  // Manschette zwischen Lauf und Gehäuse
  p.rect(cx - 14, 50, 28, 5, m[3]);
  p.rect(cx - 14, 50, 28, 1, m[5]);
  p.rect(cx - 14, 54, 28, 1, g[0]);
  p.rect(cx - 14, 51, 2, 3, m[5]);
  p.rect(cx + 11, 51, 3, 3, m[1]);
  for (let x = cx - 9; x < cx + 10; x += 4) p.rect(x, 51, 1, 3, m[1]);

  // Mündung (Mündungsfeuerdämpfer)
  p.disc(cx, 15.5, 10, 5, m[4]);
  p.disc(cx, 14.6, 10, 4.2, m[5]);
  p.disc(cx, 15.5, 8, 3.9, g[1]);
  p.disc(cx, 15.5, 5, 2.4, frame ? emi('#ff9a2e') : hex('#04040a'));
  p.disc(cx, 15.5, 3, 1.4, frame ? E.yellow : hex('#000000'));

  // Korn mit Leuchtpunkt
  p.rect(cx - 1, 5, 2, 7, g[3]);
  p.rect(cx - 1, 3, 2, 2, E.lime);

  // Handschuhe an den Griffen
  for (const sx of [-1, 1]) {
    p.capsule(cx + sx * 19, 92, cx + sx * 19, 99, 4, 4, g.slice(0, 4));
    p.ball(cx + sx * 25, 93, 9.5, 8, R.glove, 0.5);
    for (let k = 0; k < 3; k++) p.rect(cx + sx * (21 + k * 4) - 1, 87, 2, 1, R.glove[3]);
  }

  p.outline(OUT);
  return p;
}

interface FlashStyle {
  /** Farben von innen nach außen */
  pal: [Col, Col, Col];
  spikes: number;
  /** höher = dünnere Zacken */
  sharp: number;
  /** Größe des runden Kerns */
  base: number;
  /** Mindestlänge der Zacken (0..1) */
  min: number;
}

const FLASH_STYLES: Record<string, FlashStyle> = {
  mg: { pal: [E.white, E.yellow, E.orange], spikes: 9, sharp: 1.6, base: 0.26, min: 0.45 },
  // breiter Fächer aus vielen kurzen Zacken
  split: { pal: [E.white, emi('#ffb8fb'), E.magenta], spikes: 14, sharp: 1.2, base: 0.3, min: 0.7 },
  // wenige lange, dünne Funken
  arc: { pal: [E.white, emi('#c8faff'), emi('#2fd6ff')], spikes: 6, sharp: 3.4, base: 0.17, min: 0.6 },
  // runder Feuerball
  burn: { pal: [emi('#fff3c0'), emi('#ffb52e'), emi('#ff4a12')], spikes: 7, sharp: 0.7, base: 0.36, min: 0.35 },
  // Eisstern: acht dünne, gleichmäßige Nadeln
  frost: { pal: [E.white, emi('#d8ecff'), emi('#6f9bff')], spikes: 8, sharp: 2.6, base: 0.2, min: 0.7 },
  // dicker, runder Mündungsknall
  blast: { pal: [emi('#fffbe0'), emi('#ffe14d'), emi('#ff7a1e')], spikes: 10, sharp: 0.9, base: 0.42, min: 0.5 },
  // fahle, breite Zungen
  ghost: { pal: [E.white, emi('#c9ffd2'), emi('#3fe06a')], spikes: 5, sharp: 1.3, base: 0.24, min: 0.5 },
  // vier scharfe Klingen
  saw: { pal: [E.white, emi('#ffc2c6'), emi('#ff3a44')], spikes: 4, sharp: 2.2, base: 0.2, min: 0.85 },
  // fast rund, mit kurzen Zacken
  pull: { pal: [emi('#f4eaff'), emi('#c9a2ff'), emi('#7a3df0')], spikes: 12, sharp: 0.6, base: 0.36, min: 0.3 },
};

function muzzleFlash(seed: number, style: FlashStyle = FLASH_STYLES.mg): Pix {
  const rng = mulberry32(seed);
  const S = 76;
  const p = new Pix(S, S);
  const N = style.spikes;
  const len: number[] = [];
  for (let i = 0; i < N; i++) len.push(style.min + rng() * (1 - style.min));
  const rot = rng() * 6.283;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = (x + 0.5 - S / 2) / (S / 2),
        dy = (y + 0.5 - S / 2) / (S / 2);
      const r = Math.hypot(dx, dy);
      const a = (((Math.atan2(dy, dx) + rot) / 6.283) * N + N * 4) % N;
      const i = Math.floor(a),
        fr = a - i;
      const spike = Math.pow(1 - Math.abs(fr - 0.5) * 2, style.sharp);
      const edge = style.base + spike * len[i] * (0.98 - style.base);
      if (r < edge * 0.36) p.set(x, y, style.pal[0]);
      else if (r < edge * 0.66) p.set(x, y, style.pal[1]);
      else if (r < edge) p.set(x, y, style.pal[2]);
    }
  }
  return p;
}

// ---------------------------------------------------------------- HUD

function hudHeart(): Pix {
  const p = new Pix(9, 8);
  p.stamp(0, 0, ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'], { X: WHITE });
  return p;
}

function crosshair(): Pix {
  const p = new Pix(9, 9);
  p.rect(4, 0, 1, 3, WHITE);
  p.rect(4, 6, 1, 3, WHITE);
  p.rect(0, 4, 3, 1, WHITE);
  p.rect(6, 4, 3, 1, WHITE);
  p.set(4, 4, WHITE);
  return p;
}

function hitmark(): Pix {
  const p = new Pix(11, 11);
  for (let i = 0; i < 4; i++) {
    p.set(i, i, WHITE);
    p.set(10 - i, i, WHITE);
    p.set(i, 10 - i, WHITE);
    p.set(10 - i, 10 - i, WHITE);
  }
  return p;
}

function radar(): Pix {
  const S = 45;
  const p = new Pix(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const d = Math.hypot(x + 0.5 - S / 2, y + 0.5 - S / 2);
      if (d > 22) continue;
      if (d > 20.8) p.set(x, y, WHITE);
      else if ((x + y) & 1) p.set(x, y, hex('#000000'));
    }
  }
  return p;
}

function dither(): Pix {
  const p = new Pix(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if ((x + y) & 1) p.set(x, y, hex('#000000'));
  return p;
}

function arrow(): Pix {
  // Trefferrichtungs-Pfeil (zeigt nach oben)
  const p = new Pix(15, 7);
  p.stamp(0, 0, ['......XXX......', '....XXXXXXX....', '..XXXXX.XXXXX..', 'XXXXX.....XXXXX', 'XXX.........XXX'], {
    X: WHITE,
  });
  return p;
}

/** Leuchtender Kern in der Kernkammer der Waffe (wird eingefärbt). */
function socket(): Pix {
  const p = new Pix(8, 8);
  p.disc(4, 4, 3.6, 3.6, E.white);
  return p;
}

/** Symbol der Entladung: Schockwellen-Ringe. */
function waveIcon(): Pix {
  const p = new Pix(11, 11);
  p.stamp(
    0,
    0,
    [
      '...XXXXX...',
      '..X.....X..',
      '.X..XXX..X.',
      'X..X...X..X',
      'X.X..X..X.X',
      'X.X.XXX.X.X',
      'X.X..X..X.X',
      'X..X...X..X',
      '.X..XXX..X.',
      '..X.....X..',
      '...XXXXX...',
    ],
    { X: WHITE },
  );
  return p;
}

/** Maus mit hervorgehobener rechter Taste. */
function mouseIcon(): Pix {
  const p = new Pix(7, 10);
  p.stamp(0, 0, ['.XXXXX.', 'X..XXXX', 'X..XXXX', 'X..XXXX', 'XXXXXXX', 'X.....X', 'X.....X', 'X.....X', 'X.....X', '.XXXXX.'], { X: WHITE });
  return p;
}

/** Runder Touch-Knopf: Ring mit gerasterter Füllung. */
function touchButton(): Pix {
  const S = 31;
  const p = new Pix(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const d = Math.hypot(x + 0.5 - S / 2, y + 0.5 - S / 2);
      if (d > 15) continue;
      if (d > 13.2) p.set(x, y, WHITE);
      else if ((x + y) & 1) p.set(x, y, hex('#000000'));
    }
  }
  return p;
}

/** Vorhängeschloss: markiert gesperrte Arenen (wird eingefärbt). */
function lockIcon(): Pix {
  const p = new Pix(9, 11);
  p.stamp(0, 0, ['..XXXXX..', '.XX...XX.', '.X.....X.', '.X.....X.', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXX.XXXX', 'XXXX.XXXX', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX'], {
    X: WHITE,
  });
  return p;
}

/** Um 90° im Uhrzeigersinn gedrehte Kopie (für die seitlichen Trefferpfeile). */
function rot90(src: Pix): Pix {
  const p = new Pix(src.h, src.w);
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const si = (y * src.w + x) * 4;
      const di = (x * p.w + (src.h - 1 - y)) * 4;
      for (let k = 0; k < 4; k++) p.d[di + k] = src.d[si + k];
    }
  }
  return p;
}

export const TORCH_COLORS: Record<string, [string, string]> = {
  m: ['#ff3df0', '#ffa8f8'],
  c: ['#2fd6ff', '#b8f6ff'],
  o: ['#ff7a1e', '#ffd166'],
  // Totenlicht im Beinhaus
  g: ['#2fe89a', '#c4ffe4'],
  // Elmsfeuer der Sturmfeste
  v: ['#7a5cff', '#dcd4ff'],
};

export function buildSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  s.grunt0 = grunt(0, false);
  s.grunt1 = grunt(1, false);
  s.gruntA = grunt(0, true);
  s.spitter0 = spitter(0, false);
  s.spitter1 = spitter(1, false);
  s.spitterA = spitter(0, true);
  s.brute0 = brute(0, false);
  s.brute1 = brute(1, false);
  s.bruteA = brute(0, true);
  s.skull0 = skull(0);
  s.skull1 = skull(1);
  s.bloater0 = bloater(0, false);
  s.bloater1 = bloater(1, false);
  s.bloaterA = bloater(0, true);
  s.lord0 = lord(0, false);
  s.lord1 = lord(1, false);
  s.lordA = lord(0, true);
  s.ash0 = lord(0, false, true);
  s.ash1 = lord(1, false, true);
  s.ashA = lord(0, true, true);
  s.leaper0 = leaper(0);
  s.leaper1 = leaper(1);
  s.leaperA = leaper(2);
  s.leaperL = leaper(3);
  s.wraith0 = wraith(0, false);
  s.wraith1 = wraith(1, false);
  s.wraithA = wraith(0, true);
  s.toad0 = toad(0, false);
  s.toad1 = toad(1, false);
  s.toadA = toad(0, true);
  s.ringer0 = ringer(0, false);
  s.ringer1 = ringer(1, false);
  s.ringerA = ringer(0, true);
  // Gallert in drei Größen: groß, mittel, klein
  for (const [k, S] of [
    ['slime', 40],
    ['slimeM', 28],
    ['slimeS', 18],
  ] as const) {
    s[k + '0'] = slime(S, 0);
    s[k + '1'] = slime(S, 1);
    s[k + 'A'] = slime(S, 2);
  }
  s.thief0 = thief(0);
  s.thief1 = thief(1);
  // das Grauen: Wiedergänger, Alb, Basilisk, Klageweib, Schinder – samt Klageschrei, Haken und Kette
  Object.assign(s, grauenSprites());
  Object.assign(s, wichteSprites());
  // der Schwarm: Blutschwingen
  Object.assign(s, schwarmSprites());

  s.spit0 = orb(0, emi('#3fbf2a'), E.lime);
  s.spit1 = orb(1, emi('#3fbf2a'), E.lime);
  // Flüche des Fürsten
  s.glut0 = orb(0, emi('#c8320f'), E.orange);
  s.glut1 = orb(1, emi('#c8320f'), E.orange);
  // Galle der Unke
  s.bile0 = orb(0, E.bileDim, E.bile);
  s.bile1 = orb(1, E.bileDim, E.bile);
  for (const k of Object.keys(MARK_ICONS)) s['mark_' + k] = icon(MARK_ICONS[k]);
  s.banner0 = icon(BANNER[0]);
  s.banner1 = icon(BANNER[1]);
  s.bubble = bubble();
  s.curse0 = orb(0, emi('#b01fc4'), E.magenta);
  s.curse1 = orb(1, emi('#b01fc4'), E.magenta);
  // Funken des Sturmfürsten
  s.volt0 = orb(0, emi('#c98a1c'), E.yellow);
  s.volt1 = orb(1, emi('#c98a1c'), E.yellow);
  s.heart = heart();
  s.over = over();
  s.ward = ward();
  for (let f = 0; f < 2; f++) {
    s['frost' + f] = frost(f);
    s['candle' + f] = candle(f);
    s['boon' + f] = boon(f);
  }
  for (const k of Object.keys(CORE_COLORS)) {
    s[`core_${k}0`] = core(k, 0);
    s[`core_${k}1`] = core(k, 1);
  }
  for (const k of Object.keys(TORCH_COLORS)) {
    const [a, b] = TORCH_COLORS[k];
    for (let f = 0; f < 3; f++) s[`torch_${k}${f}`] = torch(f, emi(a), emi(b));
  }
  s.gate = gate();
  // Frostwarte: der Eispfropf in drei Stadien, Eiskristalle, die Eissplitter des Frostfürsten
  for (let f = 0; f < 3; f++) s['icegate' + f] = iceGate(f);
  s.shard0 = shard(0);
  s.shard1 = shard(1);
  s.rime0 = orb(0, emi('#1f8fc9'), emi('#c4f6ff'));
  s.rime1 = orb(1, emi('#1f8fc9'), emi('#c4f6ff'));
  // ... und ihre Kulisse: Wimpel, Wegweiser, Eiszapfen, Pinguine, das Auge im Eis
  Object.assign(s, frostSprites());
  // Die Hölle: ihr Fürst, Höllenfeuer und Glutbrocken, Seelenlaternen, die Rippen des Titanen
  Object.assign(s, hellSprites());
  // Das Tech-Labor: der Maschinenfürst, Versuchstanks, Spulen und Hologramme
  Object.assign(s, laborSprites());
  // Die Nebelklamm: Steintüren, Leuchtpilze, Tropfsteine, Grabmale
  Object.assign(s, klammSprites());
  s.lamp0 = lamp(0);
  s.lamp1 = lamp(1);
  s.rod0 = rodTip(0);
  s.rod1 = rodTip(1);
  // dieselbe Laterne mit warmem Kerzenlicht (Stufenstadt)
  s.lantern0 = lamp(0, emi('#d9801c'), E.orange, emi('#fff1c4'));
  s.lantern1 = lamp(1, emi('#d9801c'), E.orange, emi('#fff1c4'));
  s.crystal0 = crystal(0);
  s.crystal1 = crystal(1);
  s.splat0 = splat(5);
  s.splat1 = splat(9);
  s.splat2 = splat(14);

  s.gun0 = weapon(0);
  s.gun1 = weapon(1);
  UZIS.forEach((u, i) => {
    s['uzi' + i] = u.pix;
    s[`uzi${i}_hot`] = u.hot;
    s[`uzi${i}_core`] = u.core;
  });
  s.flash0 = muzzleFlash(3);
  s.flash1 = muzzleFlash(8);
  s.flash2 = muzzleFlash(21);
  for (const k of Object.keys(CORE_COLORS)) {
    s[`flash_${k}0`] = muzzleFlash(5, FLASH_STYLES[k]);
    s[`flash_${k}1`] = muzzleFlash(17, FLASH_STYLES[k]);
  }
  // Sonderwaffen: Sichtfeld, Bildchen und was sie verschießen
  Object.assign(s, arsenalSprites());
  for (let f = 0; f < 2; f++) {
    s['nade' + f] = grenade(f);
    s['bolt' + f] = plasmaBolt(f);
    s['rkt' + f] = rocketBack(f);
  }
  // was die Kerne verschießen: Sägeblätter und Geister
  for (let f = 0; f < 2; f++) {
    s['saw' + f] = sawBlade(f);
    s['wisp' + f] = wisp(f);
  }

  const white = new Pix(4, 4);
  white.rect(0, 0, 4, 4, WHITE);
  s.white = white;
  s.hudheart = hudHeart();
  s.crosshair = crosshair();
  s.hitmark = hitmark();
  s.radar = radar();
  s.dither = dither();
  s.arrow = arrow();
  s.arrowR = rot90(s.arrow);
  s.socket = socket();
  s.waveicon = waveIcon();
  s.mouse = mouseIcon();
  s.touchbtn = touchButton();
  s.lock = lockIcon();
  for (const k of Object.keys(PERK_ICONS)) s['perk_' + k] = icon(PERK_ICONS[k]);
  // Symbol des Sprungs
  s.dashicon = icon(['X..X...', 'XX.XX..', '.XX.XX.', '..XX.XX', '.XX.XX.', 'XX.XX..', 'X..X...']);
  // Taschenlampe: Kopf links, Griff rechts
  s.lampicon = icon(['.......', 'XX.....', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XX.....', '.......']);
  // Lebenslicht im HUD: Flamme und Kerze getrennt, damit eine erloschene dunkel bleibt
  s.candle_flame = icon(['...X...', '..XXX..', '..XXX..', '...X...', '.......', '.......', '.......', '.......', '.......', '.......', '.......', '.......']);
  s.candle_body = icon(['.......', '.......', '.......', '.......', '...X...', '.XXXXX.', '.XXXXX.', '.XXXXX.', '.XXXXX.', '.XXXXX.', '.XXXXX.', 'XXXXXXX']);
  // Raureif und Seelenschale
  s.frosticon = icon(['...X...', '.X.X.X.', '..XXX..', 'XXXXXXX', '..XXX..', '.X.X.X.', '...X...']);
  s.soulicon = icon(['...X...', '...X...', '..XXX..', 'XXXXXXX', '..XXX..', '...X...', '...X...']);
  return s;
}
