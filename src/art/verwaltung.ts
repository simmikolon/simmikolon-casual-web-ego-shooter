// Turmsturm, Etage 6: die Kulisse des Achtzigerjahre-Büros – Türen aus Eiche und Mattglas, die Sicherheitstür mit
// Kartenleser, die Schlüsselkarte, Bäume und Palmen für den Lichthof, beige Terminals und was sonst so herumsteht.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { mulberry32 } from '../core/util';
import { write } from './tiles/turm';

const OUT = hex('#07080c');
const OAK = ramp('#2e190b', '#4f2d14', '#744620', '#98622f', '#b87e44', '#d59d61');
const STEEL = ramp('#10131a', '#1f242e', '#343b48', '#4e5868', '#717d8d', '#9da8b6');
const PUTTY = ramp('#413c31', '#615a4a', '#857c67', '#a59b83', '#bdb39a', '#d5ccb4');
const BRASS = ramp('#4a3412', '#7a5a22', '#a98538', '#d6b45c', '#f4dfa0');
const LEAF = ramp('#0a2012', '#12381c', '#1c5428', '#2b7436', '#469a48', '#74bd62');
const PALM = ramp('#10260f', '#1f4218', '#336322', '#4d8630', '#75aa48', '#a5cd6a');
const BARK = ramp('#1e130b', '#3a2616', '#5a3e26', '#7c5a3a', '#9a7850');
const TERRA = ramp('#4c1f10', '#7a3520', '#a34e30', '#c66e48');
const PAPER = hex('#e9e4d4');
const RED = hex('#a82a30');

// ---------------------------------------------------------------- Türen

/** Bürotür aus Eiche, eine Zelle breit und 1,125 hoch: zwei Füllungen, Messingknauf (Band links). */
function oakDoor(): Pix {
  const p = new Pix(32, 36);
  const rng = mulberry32(6101);
  for (let x = 0; x < 32; x++) {
    let tone = 3;
    for (let y = 0; y < 36; y++) {
      if (rng() < 0.12) tone = 2 + Math.floor(rng() * 3);
      p.set(x, y, OAK[tone]);
    }
  }
  p.rect(0, 0, 32, 1, OAK[5]);
  p.rect(0, 0, 1, 36, OAK[5]);
  p.rect(31, 0, 1, 36, OAK[0]);
  p.rect(0, 35, 32, 1, OUT);
  for (const [y, h] of [
    [4, 12],
    [20, 12],
  ]) {
    p.rect(5, y, 22, 1, OAK[0]);
    p.rect(5, y, 1, h, OAK[0]);
    p.rect(5, y + h - 1, 22, 1, OAK[5]);
    p.rect(26, y, 1, h, OAK[5]);
    p.rect(8, y + 2, 16, 1, OAK[5]);
    p.rect(8, y + h - 3, 16, 1, OAK[1]);
  }
  p.ball(28.5, 18.5, 1.9, 1.9, BRASS);
  p.rect(1, 5, 1, 3, BRASS[2]);
  p.rect(1, 28, 1, 3, BRASS[2]);
  return p;
}

/** Tür mit Mattglas im Eichenrahmen: dahinter steht verschwommen das Licht. */
function glassDoor(): Pix {
  const p = oakDoor();
  const G = ['#33565a', '#4a7376', '#6b9794', '#96bdb6'].map((c) => emi(c));
  p.rect(5, 3, 22, 24, OAK[1]);
  for (let y = 4; y < 26; y++) for (let x = 6; x < 26; x++) p.set(x, y, G[(x * 3 + y * 5 + ((x * y) >> 2)) % 7 < 2 ? 2 : (x + y) % 11 === 0 ? 0 : 1]);
  for (let k = 0; k < 12; k++) p.set(9 + k, 18 - k, G[3]);
  for (let k = 0; k < 8; k++) p.set(15 + k, 22 - k, G[2]);
  // ein Streifen auf Augenhöhe, damit niemand dagegen läuft
  p.rect(6, 11, 20, 1, BRASS[3]);
  p.rect(6, 13, 20, 1, BRASS[2]);
  p.rect(5, 29, 22, 4, OAK[2]);
  p.rect(5, 29, 22, 1, OAK[0]);
  p.rect(27, 14, 2, 8, BRASS[3]);
  p.rect(28, 14, 1, 8, BRASS[1]);
  return p;
}

/** Sicherheitstür: lackierter Stahl, Warnstreifen, neben der Fuge der Kartenleser. */
function vaultDoor(): Pix {
  const LACK = ramp('#3c4446', '#4a5456', '#58646a');
  const p = new Pix(32, 40);
  const rng = mulberry32(6111);
  for (let y = 0; y < 40; y++) for (let x = 0; x < 32; x++) p.set(x, y, LACK[rng() < 0.08 ? 0 : rng() < 0.06 ? 2 : 1]);
  p.rect(0, 0, 32, 1, PUTTY[5]);
  p.rect(0, 0, 1, 40, PUTTY[4]);
  p.rect(30, 0, 1, 40, PUTTY[5]);
  p.rect(31, 0, 1, 40, OUT);
  // Warnstreifen in Hüfthöhe
  for (let y = 0; y < 5; y++) for (let x = 0; x < 31; x++) p.set(x, 24 + y, (x + y) % 8 < 4 ? hex('#d6a020') : hex('#14130f'));
  p.rect(0, 23, 31, 1, PUTTY[5]);
  p.rect(0, 29, 31, 1, PUTTY[0]);
  for (const [x, y] of [
    [3, 3],
    [27, 3],
    [3, 20],
    [3, 33],
    [27, 33],
  ]) {
    p.set(x, y, PUTTY[5]);
    p.set(x + 1, y + 1, PUTTY[0]);
  }
  // der Leser
  p.rect(19, 8, 9, 12, STEEL[1]);
  p.rect(19, 8, 9, 1, STEEL[4]);
  p.rect(21, 10, 5, 2, emi('#ff3b30'));
  p.rect(20, 14, 7, 1, OUT);
  for (let y = 16; y < 19; y += 2) for (let x = 21; x < 27; x += 2) p.set(x, y, STEEL[5]);
  p.rect(5, 6, 10, 7, PAPER);
  p.rect(6, 7, 8, 2, RED);
  p.rect(6, 10, 8, 1, STEEL[3]);
  p.rect(0, 39, 32, 1, OUT);
  return p;
}

/** Scheibe eines Innenfensters: Rahmen, ein paar schräge Reflexe – dazwischen sieht man hindurch. */
function glassPane(): Pix {
  const p = new Pix(32, 24);
  p.rect(0, 0, 1, 24, OAK[3]);
  p.rect(31, 0, 1, 24, OAK[1]);
  p.rect(0, 23, 32, 1, OAK[4]);
  const G = hex('#7fa8a6');
  for (const [x0, l] of [
    [6, 9],
    [9, 14],
    [22, 7],
  ]) for (let k = 0; k < l; k++) if (k % 3 !== 2) p.set(x0 + k, 18 - k, G);
  return p;
}

// ---------------------------------------------------------------- Schlüsselkarte und Wegweiser

/** Die Schlüsselkarte: weißes Plastik, Magnetstreifen, ein Lichtreflex wandert darüber. */
function keyCard(frame: number): Pix {
  const p = new Pix(16, 12);
  const C = [hex('#8a6420'), hex('#d8a848'), emi('#ffe9b0')];
  p.rect(1, 1, 14, 10, C[1]);
  p.rect(1, 2, 14, 2, hex('#1a1410'));
  p.rect(3, 6, 4, 4, hex('#3f7f7c'));
  p.rect(4, 6, 2, 2, hex('#dba882'));
  p.rect(8, 6, 6, 1, C[0]);
  p.rect(8, 8, 4, 1, C[0]);
  const x = frame ? 10 : 4;
  for (let k = 0; k < 4; k++) p.set(x + k, 9 - k, C[2]);
  p.outline(OUT);
  return p;
}

/** Winkel nach unten: „hier“ – weiß, das Spiel färbt ihn. */
function marker(frame: number): Pix {
  const p = new Pix(16, 16);
  const W = emi('#ffffff');
  const o = frame ? 2 : 0;
  for (let k = 0; k < 6; k++) {
    p.rect(2 + k, 4 + k + o, 3, 2, W);
    p.rect(11 - k, 4 + k + o, 3, 2, W);
  }
  return p;
}

// ---------------------------------------------------------------- Bäume und Pflanzen

/** Blätterwolke: ein schattierter Ballen, aus dessen Rand einzelne Blätter ragen. */
function clump(p: Pix, rng: () => number, cx: number, cy: number, r: number, C: Col[]): void {
  p.ball(cx, cy, r, r * 0.8, C, 0.6);
  for (let k = 0; k < r * 9; k++) {
    const a = rng() * 6.283,
      d = r * (0.35 + rng() * 0.8);
    const x = cx + Math.cos(a) * d,
      y = cy + Math.sin(a) * d * 0.82;
    // oben im Licht, unten im Schatten
    const tone = Math.max(0, Math.min(5, Math.round(2.6 - ((y - cy) / r) * 2 + (rng() - 0.5) * 2)));
    p.set(x, y, C[tone]);
    p.set(x + 1, y, C[tone]);
    if (rng() < 0.5) p.set(x, y + 1, C[Math.max(0, tone - 1)]);
  }
}

/** Großer Ficus im Lichthof: gegabelter Stamm, eine lockere Krone in mehreren Etagen. */
function ficusTree(seed: number): Pix {
  const p = new Pix(72, 88);
  const rng = mulberry32(seed);
  const limb = (x0: number, y0: number, x1: number, y1: number, w0: number, w1: number): void => p.capsule(x0, y0, x1, y1, w0, w1, BARK, 0.5);
  limb(36, 87, 35, 56, 3.4, 2.6);
  limb(35, 58, 22, 36, 2.3, 1.2);
  limb(35, 57, 50, 34, 2.3, 1.2);
  limb(35, 58, 37, 24, 2, 1);
  limb(27, 44, 13, 38, 1.2, 0.8);
  limb(45, 43, 60, 40, 1.2, 0.8);
  // hinten dunkel, vorn hell
  const back = LEAF.slice(0, 4),
    dark = [...back, LEAF[3], LEAF[3]];
  for (const [x, y, r] of [
    [36, 30, 17],
    [18, 34, 11],
    [54, 33, 11],
    [36, 14, 12],
  ]) clump(p, rng, x + (rng() - 0.5) * 3, y, r, dark);
  for (const [x, y, r] of [
    [12, 37, 8.5],
    [60, 38, 8.5],
    [24, 24, 10],
    [48, 23, 10],
    [36, 10, 8.5],
    [29, 40, 7.5],
    [45, 41, 7.5],
    [36, 27, 9],
  ]) clump(p, rng, x + (rng() - 0.5) * 3, y + (rng() - 0.5) * 2, r, LEAF);
  p.outline(OUT);
  return p;
}

/** Kentiapalme: schlanker geringelter Stamm, überhängende Wedel. */
function palmTree(seed: number): Pix {
  const p = new Pix(56, 80);
  const rng = mulberry32(seed);
  for (let y = 26; y < 80; y++) {
    const x = 28 + Math.sin(y * 0.05) * 1.6,
      w = 2 + (y - 26) * 0.022;
    for (let i = -w; i <= w; i++) p.set(x + i, y, BARK[y % 4 === 0 ? 0 : i < -w * 0.3 ? 3 : i > w * 0.5 ? 1 : 2]);
  }
  const fronds: [number, number, number][] = [
    [-25, 34, 1],
    [25, 36, 1],
    [-27, 21, 2],
    [27, 22, 2],
    [-20, 9, 3],
    [20, 8, 3],
    [-9, 1, 4],
    [10, 2, 4],
    [-14, 42, 1],
    [15, 43, 1],
  ];
  for (const [dx, y1, tone] of fronds) {
    // die Rippe als Bogen: erst hinauf, dann hängt sie über
    const x0 = 28,
      y0 = 25,
      mx = 28 + dx * 0.55,
      my = Math.min(y0, y1) - 7;
    for (let k = 0; k <= 26; k++) {
      const t = k / 26,
        u = 1 - t;
      const x = u * u * x0 + 2 * u * t * mx + t * t * (28 + dx),
        y = u * u * y0 + 2 * u * t * my + t * t * y1;
      p.set(x, y, PALM[Math.min(5, tone + 1)]);
      const l = 7 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.08));
      if (k & 1) {
        p.line(x, y, x + Math.sign(dx) * 2, y + l, PALM[Math.max(0, tone - (rng() < 0.4 ? 1 : 0))]);
        p.line(x, y, x + Math.sign(dx) * 3, y - l * 0.35, PALM[Math.min(5, tone + (rng() < 0.4 ? 1 : 0))]);
      }
    }
  }
  p.outline(OUT);
  return p;
}

/** Ficus im Terrakottatopf: steht in jedem zweiten Büro und bekommt zu viel Wasser. */
function pottedFicus(): Pix {
  const p = new Pix(32, 48);
  const rng = mulberry32(6231);
  p.capsule(16, 40, 15, 22, 1.3, 1, BARK);
  p.capsule(15, 30, 21, 18, 0.9, 0.8, BARK);
  for (const [x, y, r] of [
    [16, 16, 9],
    [9, 20, 6],
    [23, 19, 6.5],
    [16, 8, 6.5],
    [12, 13, 5],
    [21, 11, 5],
  ]) clump(p, rng, x, y, r, LEAF);
  for (let y = 38; y < 48; y++) {
    const w = 7 - (y - 38) * 0.28;
    for (let i = -w; i <= w; i++) p.set(16 + i, y, TERRA[i < -w * 0.4 ? 3 : i > w * 0.45 ? 0 : y < 40 ? 3 : 2]);
  }
  p.outline(OUT);
  return p;
}

/** Farn: hängt buschig über den Rand. */
function fern(): Pix {
  const p = new Pix(28, 18);
  const rng = mulberry32(6241);
  for (let k = 0; k < 17; k++) {
    const a = Math.PI * (0.04 + (k / 16) * 0.92),
      l = 10 + rng() * 5;
    const x1 = 14 - Math.cos(a) * l,
      y1 = 13 - Math.sin(a) * l * 0.85 + Math.abs(Math.cos(a)) * 4;
    const tone = 1 + Math.floor(rng() * 4);
    p.line(14, 16, (14 + x1) / 2, (15 + y1) / 2 - 2, PALM[Math.max(0, tone - 1)]);
    p.line((14 + x1) / 2, (15 + y1) / 2 - 2, x1, y1, PALM[tone]);
    for (let j = 3; j < 9; j += 2) {
      const t = j / 10;
      p.set(14 + (x1 - 14) * t, 14 + (y1 - 14) * t + 1, PALM[tone]);
      p.set(14 + (x1 - 14) * t, 14 + (y1 - 14) * t - 2, PALM[Math.min(5, tone + 1)]);
    }
  }
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Bürogerät

/** Terminal: beiges Gehäuse, gewölbte Röhre, grüne Zeilen auf Schwarz, davor die Tastatur. */
function terminal(frame: number, amber: boolean): Pix {
  const p = new Pix(20, 18);
  const G = (amber ? ['#241604', '#a8660c', '#ffb43a', '#ffe0a0'] : ['#04180c', '#1f8a44', '#4dff88', '#c8ffd8']).map((c) => emi(c));
  p.rect(2, 0, 16, 13, PUTTY[4]);
  p.rect(2, 0, 16, 1, PUTTY[5]);
  p.rect(16, 1, 2, 12, PUTTY[2]);
  p.rect(4, 2, 11, 8, G[0]);
  const rows = [8, 5, 9, 3];
  for (let k = 0; k < 4; k++) p.rect(5, 3 + k * 2, k === 3 ? rows[k] + frame * 2 : rows[(k + frame) % 3], 1, G[k === 3 ? 2 : 1]);
  p.set(5 + rows[3] + frame * 2 + 1, 9, G[3]);
  p.set(5, 2, G[2]);
  p.set(14, 11, emi('#ff3b30'));
  p.rect(5, 11, 5, 1, PUTTY[2]);
  p.rect(7, 13, 6, 1, PUTTY[1]);
  p.rect(1, 14, 18, 3, PUTTY[3]);
  p.rect(1, 14, 18, 1, PUTTY[5]);
  for (let x = 2; x < 18; x += 2) p.set(x, 15, PUTTY[1]);
  p.outline(OUT);
  return p;
}

/** Wanduhr, wie sie in jedem Flur hängt: es ist kurz nach Mitternacht. */
function wallClock(): Pix {
  const p = new Pix(16, 16);
  p.disc(8, 8, 7.4, 7.4, STEEL[1]);
  p.disc(8, 8, 6.2, 6.2, PAPER);
  for (let k = 0; k < 12; k++) p.set(8 + Math.sin((k * Math.PI) / 6) * 5.2, 8 - Math.cos((k * Math.PI) / 6) * 5.2, STEEL[2]);
  p.line(8, 8, 8, 4, OUT);
  p.line(8, 8, 10, 4, STEEL[1]);
  p.line(8, 8, 5, 11, RED);
  return p;
}

/** Kaffeemaschine: die Kanne ist noch halb voll. */
function coffeeMaker(): Pix {
  const p = new Pix(14, 18);
  p.rect(1, 0, 12, 5, STEEL[1]);
  p.rect(1, 0, 12, 1, STEEL[4]);
  p.rect(9, 5, 4, 10, STEEL[1]);
  p.rect(1, 14, 12, 3, STEEL[2]);
  p.rect(2, 7, 6, 7, hex('#6a8a94'));
  p.rect(2, 10, 6, 4, hex('#2a140a'));
  p.rect(2, 7, 6, 1, RED);
  p.set(11, 15, emi('#ff3b30'));
  p.set(3, 8, hex('#c8dde2'));
  p.outline(OUT);
  return p;
}

/** Drehstuhl: Polster in Burgund, fünf Rollen. */
function swivelChair(): Pix {
  const p = new Pix(20, 28);
  const C = ramp('#30101a', '#4e1c2a', '#6f2c3c', '#924558');
  p.rect(4, 1, 12, 12, C[2]);
  p.rect(5, 0, 10, 1, C[3]);
  p.rect(4, 1, 1, 12, C[3]);
  p.rect(15, 1, 1, 12, C[0]);
  for (const x of [8, 12]) p.rect(x, 3, 1, 8, C[1]);
  p.rect(9, 13, 2, 3, STEEL[1]);
  p.rect(2, 16, 16, 4, C[2]);
  p.rect(2, 16, 16, 1, C[3]);
  p.rect(2, 19, 16, 1, C[0]);
  p.rect(1, 12, 2, 5, STEEL[2]);
  p.rect(17, 12, 2, 5, STEEL[1]);
  p.rect(9, 20, 2, 4, STEEL[3]);
  p.line(10, 23, 3, 26, STEEL[2]);
  p.line(10, 23, 17, 26, STEEL[2]);
  p.line(10, 23, 10, 26, STEEL[3]);
  for (const x of [2, 9, 16]) p.rect(x, 26, 2, 2, OUT);
  p.outline(OUT);
  return p;
}

/** Bankerlampe: grüner Glasschirm auf Messing. */
function bankerLamp(): Pix {
  const p = new Pix(16, 14);
  const G = ['#0f5a34', '#1fa05c', '#7ef0ac'].map((c) => emi(c));
  p.rect(1, 1, 14, 5, G[1]);
  p.rect(2, 0, 12, 1, G[2]);
  p.rect(1, 5, 14, 1, G[0]);
  p.rect(3, 6, 10, 1, emi('#fff0c0'));
  p.rect(7, 7, 2, 5, BRASS[3]);
  p.rect(4, 12, 8, 2, BRASS[2]);
  p.rect(4, 12, 8, 1, BRASS[4]);
  p.outline(OUT);
  return p;
}

/** Tastentelefon mit Spiralkabel: die Leitung ist tot. */
function phone(): Pix {
  const p = new Pix(14, 10);
  p.rect(1, 3, 12, 6, PUTTY[3]);
  p.rect(1, 3, 12, 1, PUTTY[5]);
  p.rect(0, 1, 14, 3, PUTTY[2]);
  p.rect(0, 1, 14, 1, PUTTY[4]);
  for (let y = 5; y < 8; y += 2) for (let x = 5; x < 11; x += 2) p.set(x, y, PUTTY[0]);
  p.set(3, 6, emi('#ff3b30'));
  p.outline(OUT);
  return p;
}

/** Papierkorb: übervoll. */
function bin(): Pix {
  const p = new Pix(14, 18);
  p.disc(5, 4, 2.6, 2.4, PAPER);
  p.disc(9, 3, 2.6, 2.6, hex('#cfc8b4'));
  for (let y = 5; y < 18; y++) {
    const w = 5.6 - (y - 5) * 0.13;
    for (let i = -w; i <= w; i++) p.set(7 + i, y, (Math.floor(i + 20) + y) % 3 === 0 ? STEEL[0] : STEEL[i < 0 ? 3 : 2]);
  }
  p.rect(1, 5, 12, 1, STEEL[5]);
  p.outline(OUT);
  return p;
}

/** Motivationsplakat: Berg, Sonnenaufgang, ein großes Wort, das keiner mehr liest. */
function poster(): Pix {
  const p = new Pix(24, 28);
  p.rect(0, 0, 24, 28, hex('#101014'));
  const S = ramp('#3a2456', '#7a3a5e', '#c8623e', '#eea64a');
  for (let y = 0; y < 15; y++) p.rect(2, 2 + y, 20, 1, S[Math.min(3, Math.floor(y / 4))]);
  p.disc(15, 13, 3.4, 3.4, hex('#ffe6a0'));
  p.tri(2, 17, 14, 17, 8, 6, hex('#1c2438'));
  p.tri(9, 17, 22, 17, 17, 10, hex('#2c3650'));
  p.tri(6, 9, 10, 9, 8, 6, hex('#dfe6ee'));
  p.rect(5, 20, 14, 2, PAPER);
  for (const x of [8, 11, 14]) p.rect(x, 20, 1, 2, hex('#101014'));
  p.rect(6, 24, 12, 1, hex('#8a8a90'));
  return p;
}

/** Pendelleuchte über dem Konferenztisch: ein flacher Schirm aus Messing, darunter Licht. */
function pendant(): Pix {
  const p = new Pix(24, 24);
  p.rect(11, 0, 2, 15, STEEL[1]);
  p.tri(2, 21, 22, 21, 12, 13, BRASS[2]);
  p.tri(5, 20, 12, 20, 11, 14, BRASS[4]);
  p.rect(3, 21, 18, 2, emi('#fff0c0'));
  p.outline(OUT);
  return p;
}

/** Der Firmenschriftzug über dem Empfang: Lettern aus Messing, doppelt so groß wie die der Schilder, auf einer Eichentafel. */
function companySign(): Pix {
  const text = new Pix(48, 8);
  write(text, 'ORBANEX', 0, 1, OUT);
  let wide = 0;
  for (let x = 0; x < 48; x++) for (let y = 0; y < 8; y++) if (text.has(x, y)) wide = x + 1;
  const p = new Pix(wide * 2 + 16, 22);
  const rng = mulberry32(6301);
  for (let y = 0; y < p.h; y++) {
    let tone = 1;
    for (let x = 0; x < p.w; x++) {
      if (rng() < 0.12) tone = Math.floor(rng() * 3);
      p.set(x, y, OAK[tone]);
    }
  }
  p.rect(0, 0, p.w, 1, BRASS[3]);
  p.rect(0, p.h - 1, p.w, 1, BRASS[1]);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < wide; x++) {
      if (!text.has(x, y)) continue;
      p.rect(9 + x * 2, 4 + y * 2, 2, 2, OUT);
    }
  }
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < wide; x++) {
      if (!text.has(x, y)) continue;
      p.rect(8 + x * 2, 3 + y * 2, 2, 1, emi('#fff0c4'));
      p.rect(8 + x * 2, 4 + y * 2, 2, 1, emi('#f0bc5c'));
    }
  }
  return p;
}

export function verwaltungSprites(): Record<string, Pix> {
  return {
    twholz: oakDoor(),
    twglas: glassDoor(),
    twsperr: vaultDoor(),
    twscheibe: glassPane(),
    twkarte0: keyCard(0),
    twkarte1: keyCard(1),
    twziel0: marker(0),
    twziel1: marker(1),
    twbaum: ficusTree(6201),
    twbaum2: ficusTree(6207),
    twpalme: palmTree(6211),
    twficus: pottedFicus(),
    twfarn: fern(),
    twterm0: terminal(0, false),
    twterm1: terminal(1, false),
    twbern0: terminal(0, true),
    twbern1: terminal(1, true),
    twuhr: wallClock(),
    twkaffee: coffeeMaker(),
    twstuhl: swivelChair(),
    twbanker: bankerLamp(),
    twtelefon: phone(),
    twkorb: bin(),
    twposter: poster(),
    twpendel: pendant(),
    twlogo: companySign(),
  };
}
