// Corvin Tower: was in der Personalabteilung, im Technikraum, in der Bank und am Großrechner steht und hängt. 64 Bildpunkte je Schritt, Licht von links oben.
import { emi, hex, Pix, ramp } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { schaltkasten } from '../tiles/fein/turm-technik';
import { bild, breite, etage, kiste, neon, schrift } from './buero';
import type { Deko } from './werkzeug';

const STAHL = ramp('#121519', '#20252c', '#313842', '#46505b', '#616d79', '#85929d', '#b0bcc5');
const MESSING = ramp('#3d2a0e', '#6b4c19', '#9a7126', '#c8983a', '#ecc664', '#fff0b0');
const GOLD = ramp('#4a2a06', '#7d4c0c', '#b57a16', '#e0a52a', '#ffd052', '#fff4b8');
const KUPFER = ramp('#220f08', '#432012', '#6d361e', '#96502e', '#bf7445', '#e4a473');
const ROST = ramp('#170a06', '#2e150b', '#4c2412', '#70391b', '#94532a', '#b9763f');
const PAPIER = ramp('#6a665c', '#938e81', '#b8b3a5', '#d5d1c5', '#ebe8df', '#fbfaf5');
const PETROL = ramp('#071a20', '#0c2a33', '#134049', '#1c5964', '#2a7682', '#4599a2');
const SENF = ramp('#3a2609', '#5f3f10', '#8a5f19', '#b38127', '#d6a641');
const ANZUG = ramp('#07090c', '#10141a', '#1b212a', '#29313d', '#3a4553');
const KITTEL = ramp('#4c5554', '#727d7b', '#98a3a0', '#bcc6c2', '#dbe3df');
const BLAUMANN = ramp('#0a1420', '#122438', '#1d3856', '#2c5078', '#41699a');
const HAUT = ramp('#3a3634', '#625a53', '#8a7f73', '#aa9f90', '#c5bcab');
const HAAR = ramp('#0b0706', '#1c120e', '#312019', '#493126');
const BLUT = ramp('#22060a', '#3e090d', '#5e1014', '#84191d');
const BEIN = ramp('#2c2721', '#4a4237', '#6d6251', '#92846d', '#b5a78b', '#d6caae');
const KNOCHEN = ramp('#2a2822', '#48453a', '#6c6858', '#928d79', '#b6b19b', '#d8d4c0');
const KOHLE = ramp('#050505', '#0c0c0e', '#17181b', '#26282c', '#3b3e44');
const SCHWARZ = hex('#050608');

const schaedel = (p: Pix, x: number, y: number, r: number): void => {
  p.ball(x, y, r, r * 0.94, BEIN), p.rect(x - r * 0.45, y + r * 0.6, r * 0.9, r * 0.6, BEIN[3]);
  p.disc(x - r * 0.38, y + r * 0.1, r * 0.26, r * 0.3, SCHWARZ), p.disc(x + r * 0.38, y + r * 0.1, r * 0.26, r * 0.3, SCHWARZ);
};
const rinnt = (p: Pix, ...wo: [number, number, number][]): void => {
  for (const [x, y, l] of wo) p.rect(x, y, 2, l, BLUT[2]), p.rect(x, y + l - 2, 2, 3, BLUT[3]);
};

// ---------------------------------------------------------------- Personalabteilung

/** Sitzt noch beim Gespräch, mit der eigenen Krawatte an die Lehne gebunden; auf der Stirn ein Stempel */
const bewerber = (): Pix =>
  bild(72, 106, (p) => {
    p.rect(12, 30, 48, 42, ANZUG[1]), p.rect(14, 32, 44, 38, PETROL[2]), p.rect(14, 32, 44, 2, PETROL[4]);
    for (const x of [14, 54]) p.rect(x, 70, 4, 34, STAHL[4]), p.rect(x, 70, 1, 34, STAHL[6]);
    p.capsule(36, 44, 36, 70, 14, 13, ANZUG);
    p.capsule(28, 72, 24, 80, 7, 6, ANZUG), p.capsule(44, 72, 48, 80, 7, 6, ANZUG);
    p.capsule(24, 80, 24, 98, 5, 4, ANZUG), p.capsule(48, 80, 48, 98, 5, 4, ANZUG);
    p.ball(22, 101, 6, 3.4, KOHLE), p.ball(50, 101, 6, 3.4, KOHLE);
    p.tri(28, 32, 44, 32, 36, 60, PAPIER[4]);
    p.capsule(23, 42, 15, 62, 5, 4, ANZUG), p.capsule(49, 42, 57, 62, 5, 4, ANZUG), p.ball(15, 66, 3.6, 4, HAUT), p.ball(57, 66, 3.6, 4, HAUT);
    // gebunden
    for (const y of [48, 54]) p.rect(13, y, 46, 3, SENF[3]), p.rect(13, y, 46, 1, SENF[4]);
    p.ball(33, 20, 9, 10, HAUT), p.ball(32, 13, 9.4, 6, HAAR), p.rect(28, 21, 3, 1, SCHWARZ), p.rect(35, 21, 3, 1, SCHWARZ), p.disc(32, 27, 2.6, 1.6, SCHWARZ);
    rinnt(p, [32, 28, 16], [36, 34, 20], [29, 58, 24], [40, 60, 30]);
    // das Klemmbrett auf dem Schoß: eingestellt
    p.rect(26, 66, 21, 15, ROST[3]), p.rect(28, 68, 17, 12, PAPIER[5]), p.rect(33, 65, 7, 3, STAHL[6]);
    schrift(p, 'NO', 31, 70, 1, () => PETROL[3]);
  });
/** Garderobe: Mäntel – und einer davon hat noch Hände */
const garderobe = (): Pix =>
  bild(70, 122, (p) => {
    p.rect(33, 8, 4, 104, STAHL[4]), p.rect(33, 8, 1, 104, STAHL[6]);
    for (const [x, y] of [[14, 118], [35, 120], [56, 118]]) p.capsule(35, 106, x, y, 2, 2, STAHL);
    for (const [x, y] of [[12, 12], [58, 12], [24, 6], [46, 6]]) p.capsule(35, 18, x, y, 1.6, 1.4, STAHL);
    for (const [x, R, h] of [[14, ANZUG, 66], [55, SENF, 58]] as const) {
      for (let y = 14; y < 14 + h; y++) {
        const b = Math.min(13, 4 + (y - 14) * 0.5);
        for (let q = -b; q <= b; q++) p.set(x + q, y, R[Math.max(0, Math.min(R.length - 1, Math.floor(2 - (q / b) * 1.2 + Math.sin(q * 0.9) * 0.8)))]);
      }
    }
    // der dritte ist keiner aus Stoff
    for (let y = 18; y < 88; y++) {
      const b = 5 + Math.sin((y - 18) * 0.05) * 6 + (y > 70 ? (y % 7) * 0.3 : 0);
      for (let q = -b; q <= b; q++) p.set(35 + q, y, HAUT[Math.max(0, Math.min(4, Math.floor(2.4 - (q / b) * 1.3 + Math.sin(q * 0.8 + y * 0.1) * 0.7)))]);
    }
    p.capsule(27, 24, 20, 62, 3, 2, HAUT), p.capsule(43, 24, 49, 64, 3, 2, HAUT);
    for (const x of [18, 21, 47, 50]) p.rect(x, 62, 2, 7, HAUT[3]);
    p.disc(35, 27, 3.4, 4, SCHWARZ), p.disc(30, 21, 1.8, 2, SCHWARZ), p.disc(40, 21, 1.8, 2, SCHWARZ);
    rinnt(p, [30, 84, 14], [38, 86, 18], [43, 70, 9]);
  });
/** Ein Stapel Akten, so hoch wie ein Mann; unten kam jemand nicht mehr heraus */
const aktenberg = (): Pix =>
  bild(92, 94, (p) => {
    const rng = mulberry32(4101);
    for (let j = 0; j < 17; j++) {
      const b = 40 - j * 1.5 + rng() * 6,
        x = 46 - b / 2 - 8 + rng() * 15,
        y = 84 - j * 5;
      const R = [PAPIER, SENF, PAPIER, PETROL, PAPIER][Math.floor(rng() * 5)];
      kiste(p, x, y, b + 8, 5, R, R === PAPIER ? 3 : 2), p.rect(x + b, y + 1, 6, 3, PAPIER[5]);
    }
    p.capsule(66, 84, 84, 88, 4, 3, ANZUG), p.ball(87, 88, 3.4, 3, HAUT);
    for (let i = 0; i < 4; i++) p.rect(86 + i, 89 - i * 2, 4, 1, HAUT[3]);
    p.disc(70, 90, 18, 3, BLUT[2]);
  });
/** Der Automat mit den Wartenummern: Zunge aus Papier, sehr lang */
const nummern = (): Pix =>
  bild(44, 108, (p) => {
    p.rect(18, 46, 8, 54, STAHL[3]), p.rect(18, 46, 2, 54, STAHL[5]), p.ball(22, 102, 16, 5, STAHL);
    kiste(p, 4, 6, 36, 42, PETROL, 3);
    p.rect(8, 10, 28, 15, SCHWARZ), schrift(p, '666', 11, 13, 1, () => emi('#ffb84a'));
    p.disc(22, 33, 5, 5, SENF[4]), p.disc(21, 32, 3, 3, PAPIER[4]), p.rect(12, 42, 20, 2, SCHWARZ);
    for (let i = 0; i < 44; i++) p.rect(15 + Math.sin(i * 0.18) * 4, 44 + i, 14, 1, PAPIER[i % 11 === 0 ? 1 : 4]);
  });

// ---------------------------------------------------------------- Heizung

/** Ventil an der Wand, aus der Nähe bekommt man eines ab (dampf.ts): Rohrstutzen, Handrad, Düse */
const ventil = (): Pix =>
  bild(64, 64, (p) => {
    p.rect(26, 0, 12, 64, KUPFER[3]), p.rect(26, 0, 3, 64, KUPFER[5]), p.rect(35, 0, 3, 64, KUPFER[1]);
    for (const y of [8, 50]) kiste(p, 22, y, 20, 6, KUPFER, 3);
    p.ball(32, 32, 15, 15, STAHL), p.disc(32, 32, 8, 8, SCHWARZ), p.disc(32, 32, 5, 5, emi('#8fe4ff'));
    for (let k = 0; k < 120; k++) p.rect(31 + Math.cos((k / 120) * 6.283) * 20, 31 + Math.sin((k / 120) * 6.283) * 20, 3, 3, SENF[k > 30 && k < 70 ? 2 : 4]);
    for (let k = 0; k < 4; k++) p.capsule(32 + Math.cos(k * 1.57 + 0.8) * 9, 32 + Math.sin(k * 1.57 + 0.8) * 9, 32 + Math.cos(k * 1.57 + 0.8) * 19, 32 + Math.sin(k * 1.57 + 0.8) * 19, 1.6, 1.6, SENF);
  });
/** Der Heizer: Blaumann, Schaufel; der Kopf steckt im Helm, der Rest ist gekocht */
const heizer = (): Pix =>
  bild(78, 84, (p) => {
    p.capsule(32, 62, 12, 74, 7, 6, BLAUMANN), p.capsule(42, 62, 62, 74, 7, 6, BLAUMANN), p.ball(8, 77, 8, 5, KOHLE), p.ball(67, 77, 8, 5, KOHLE);
    p.capsule(37, 38, 37, 60, 14, 13, BLAUMANN), p.rect(29, 34, 3, 22, SENF[3]), p.rect(42, 34, 3, 22, SENF[3]);
    p.capsule(24, 38, 14, 58, 5, 4, BLAUMANN), p.ball(13, 62, 4, 4, HAUT);
    p.capsule(50, 38, 60, 54, 5, 4, BLAUMANN), p.ball(61, 57, 4, 4, HAUT);
    p.capsule(66, 6, 60, 70, 1.8, 1.8, ROST), p.tri(50, 66, 70, 64, 62, 82, STAHL[3]), p.tri(50, 66, 70, 64, 52, 78, STAHL[5]);
    p.ball(38, 21, 9, 10, HAUT), p.ball(38, 14, 11, 8, SENF), p.rect(26, 17, 24, 3, SENF[2]), p.disc(38, 12, 3, 3, emi('#ffe6a0'));
    for (const [x, y] of [[33, 24], [41, 22], [36, 28], [43, 27]]) p.disc(x, y, 2, 2, BLUT[3]);
    rinnt(p, [35, 30, 12], [41, 31, 18]);
  });
/** Brennstoff: Koks, und dazwischen das, womit hier sonst geheizt wird */
const koks = (): Pix =>
  bild(132, 62, (p) => {
    const rng = mulberry32(4201);
    for (let i = 0; i < 190; i++) {
      const x = rng() * 2 - 1,
        h = (1 - x * x) * 46 * rng();
      p.ball(66 + x * 58, 56 - h, 4 + rng() * 5, 3 + rng() * 4, KOHLE);
    }
    schaedel(p, 44, 36, 8), schaedel(p, 78, 24, 7), schaedel(p, 98, 48, 7);
    p.capsule(54, 46, 78, 42, 2, 2, BEIN), p.ball(54, 46, 3.4, 3.4, BEIN), p.ball(79, 42, 3.4, 3.4, BEIN), p.capsule(24, 52, 36, 46, 2, 2, BEIN);
    for (const [x, y] of [[60, 20], [88, 38], [30, 48], [68, 50]]) p.disc(x, y, 2.4, 1.6, emi('#ff9a2e'));
  });
/** Lampe im Drahtkorb, an ihrem Kabel */
const korblampe = (): Pix =>
  bild(40, 84, (p) => {
    p.rect(19, 0, 2, 40, SCHWARZ), kiste(p, 12, 38, 16, 9, STAHL, 3);
    for (let y = 47; y < 74; y++) {
      const b = Math.sqrt(Math.max(0, 1 - ((y - 57) / 18) ** 2)) * 12;
      for (let x = -b; x <= b; x++) p.set(20 + x, y, emi(Math.hypot(x, y - 57) < 7 ? '#fff4cc' : '#ffb850'));
      if ((y - 47) % 9 === 0) p.rect(20 - b - 1, y, b * 2 + 2, 2, STAHL[2]);
    }
    for (const x of [8, 19, 30]) p.rect(x, 47, 2, 24, STAHL[2]);
  });
/** Rohrbündel unter der Decke, ein Flansch tropft */
const rohrbuendel = (): Pix =>
  bild(220, 52, (p) => {
    for (const [y, h, R] of [[2, 14, KUPFER], [20, 10, STAHL], [33, 14, ROST]] as const) for (let j = 0; j < h; j++) p.rect(0, y + j, 220, 1, R[Math.max(0, Math.min(R.length - 1, Math.floor(Math.sin(((j + 0.6) / h) * 3.14) * R.length * 0.86 - (j / h) * 1.2)))]);
    for (const x of [26, 108, 186]) kiste(p, x, 0, 8, 50, STAHL, 2);
    for (const [x, l] of [[70, 4], [140, 3]]) p.rect(x, 47, 2, l, hex('#8fd0e8'));
  }, false);

// ---------------------------------------------------------------- Bank

/** Die Tür des Haupttresors: dreimal so groß wie nötig, in ihrer Mitte der Rabe; sie rollt zur Seite */
const grosstuer = (): Pix => {
  const S = 256,
    M = S / 2 - 0.5;
  const p = new Pix(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x - M,
      dy = y - M,
      r = Math.hypot(dx, dy),
      w = Math.atan2(dy, dx);
    if (r > 127 || (r > 120 && Math.sin(w * 28) < 0)) continue;
    const licht = (-dx - dy) / (r || 1) / 1.42;
    let t = 3 + licht * 0.9 + (((x * 7 + y * 13) % 11) / 11 - 0.5) * 0.5;
    if (r > 120) t = 2.4 + licht;
    else if (r > 104) t = 4.2 + licht * 1.6;
    else if (r > 100) t = 0.6;
    else if (r > 66) t = 3.1 + licht * 0.8 - (Math.abs(Math.sin(w * 8)) < 0.06 ? 1.8 : 0);
    else if (r > 60) t = 5 + licht;
    else t = 2.1 + licht * 0.9;
    const gold = (r > 92 && r < 97) || (r > 62 && r < 65);
    p.set(x, y, gold ? MESSING[Math.max(0, Math.min(5, Math.round(3 + licht * 1.8)))] : STAHL[Math.max(0, Math.min(6, Math.round(t)))]);
  }
  for (let i = 0; i < 24; i++) p.ball(M + Math.cos((i / 24) * 6.283) * 112, M + Math.sin((i / 24) * 6.283) * 112, 5, 5, STAHL);
  // die Riegel, und in der Mitte das Rad
  for (let i = 0; i < 8; i++) {
    const w = (i / 8) * 6.283 + 0.39;
    p.capsule(M + Math.cos(w) * 66, M + Math.sin(w) * 66, M + Math.cos(w) * 90, M + Math.sin(w) * 90, 6, 6, MESSING), p.ball(M + Math.cos(w) * 90, M + Math.sin(w) * 90, 7, 7, MESSING);
  }
  for (let i = 0; i < 6; i++) {
    const w = (i / 6) * 6.283;
    p.capsule(M, M, M + Math.cos(w) * 50, M + Math.sin(w) * 50, 3.4, 3, MESSING), p.ball(M + Math.cos(w) * 52, M + Math.sin(w) * 52, 5, 5, MESSING);
  }
  for (let k = 0; k < 260; k++) p.rect(M - 1 + Math.cos((k / 260) * 6.283) * 38, M - 1 + Math.sin((k / 260) * 6.283) * 38, 4, 4, MESSING[Math.sin((k / 260) * 6.283 + 0.8) < 0 ? 5 : 2]);
  p.ball(M, M, 19, 19, STAHL), p.ball(M - 2, M + 2, 9, 11, [SCHWARZ]), p.ball(M + 2, M - 7, 6, 6, [SCHWARZ]), p.tri(M + 6, M - 10, M + 16, M - 6, M + 6, M - 4, MESSING[4]), p.rect(M + 3, M - 9, 3, 3, emi('#ffd24a'));
  for (const [x, y, l] of [[78, 150, 40], [84, 156, 26], [150, 176, 30]]) p.rect(x, y, 3, l, BLUT[2]);
  return p;
};
/** Barren auf einer Palette, über Kopf gestapelt – dahinter schläft keiner mehr */
const goldstapel = (): Pix =>
  bild(150, 124, (p) => {
    for (const x of [8, 66, 124]) kiste(p, x, 112, 18, 10, ROST, 3);
    kiste(p, 2, 106, 146, 7, ROST, 4);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) {
      if ((j === 8 && (i < 2 || i === 4)) || (j === 7 && i === 0)) continue;
      const x = 6 + i * 23 + (j & 1 ? 2 : 0),
        y = 95 - j * 11;
      p.tri(x, y + 10, x + 22, y + 10, x + 3, y, GOLD[2]), p.tri(x + 22, y + 10, x + 19, y, x + 3, y, GOLD[2]);
      p.rect(x + 3, y, 16, 2, GOLD[5]), p.rect(x + 2, y + 2, 18, 4, GOLD[3]), p.rect(x + 1, y + 6, 20, 3, GOLD[2]), p.rect(x, y + 9, 22, 1, GOLD[0]), p.rect(x + 7, y + 4, 8, 2, GOLD[1]);
    }
    p.capsule(118, 104, 140, 110, 4, 3, ANZUG), p.ball(143, 111, 3.6, 3, HAUT), rinnt(p, [120, 30, 20], [124, 34, 38], [96, 52, 24]);
  });
/** Barren, heruntergefallen */
const goldlose = (): Pix =>
  bild(96, 38, (p) => {
    for (const [x, y, k] of [[4, 24, 0], [34, 26, 1], [64, 24, 0], [18, 14, 1], [48, 13, 0], [34, 3, 0]]) {
      p.rect(x + 2, y, 24, 4, GOLD[k ? 4 : 5]), p.rect(x, y + 4, 28, 6, GOLD[3]), p.rect(x, y + 9, 28, 2, GOLD[1]), p.rect(x + 9, y + 5, 10, 2, GOLD[1]);
    }
  });
/** Scheine, gebündelt und lose, in einer offenen Tasche */
const geldtasche = (): Pix =>
  bild(74, 50, (p) => {
    p.capsule(14, 34, 60, 34, 13, 13, KOHLE), p.disc(37, 25, 24, 6, SCHWARZ);
    for (let i = 0; i < 8; i++) {
      const x = 16 + i * 5,
        y = 15 + ((i * 5) % 9);
      p.rect(x, y, 13, 9, hex('#3d6a4a')), p.rect(x, y, 13, 1, hex('#8ab58e')), p.rect(x + 5, y, 3, 9, PAPIER[4]);
    }
    for (let k = 0; k < 40; k++) p.rect(18 + k, 24 - Math.sin((k / 40) * 3.14) * 19, 3, 3, KOHLE[3]);
    rinnt(p, [46, 30, 12], [50, 30, 16]);
  });
/** Poller mit Kordel: wer hier wartet, wartet lange */
const kordel = (): Pix =>
  bild(132, 66, (p) => {
    for (const x of [10, 122]) p.rect(x - 2, 10, 5, 48, MESSING[3]), p.rect(x - 2, 10, 1, 48, MESSING[5]), p.ball(x, 7, 6, 6, MESSING), p.ball(x, 60, 9, 4, MESSING);
    for (let k = 0; k <= 104; k++) p.ball(14 + k, 15 + Math.sin((k / 104) * 3.14) * 18, 3, 3, PETROL);
  });
/** Sender einer Lichtschranke (strahlen.ts), flach an der Wand */
const sender = (an: boolean): Pix =>
  bild(20, 76, (p) => {
    kiste(p, 1, 1, 18, 74, STAHL, 2);
    for (const y of [14, 36, 58]) p.disc(10, y, 5, 5, SCHWARZ), p.disc(10, y, 3, 3, an ? emi('#ff66e0') : STAHL[1]);
    if (!an) p.line(3, 8, 16, 66, SCHWARZ), p.line(4, 30, 17, 20, SCHWARZ);
  });

// ---------------------------------------------------------------- Großrechner

/** Der Operator: seit 1974 am Platz; die Kabel gehen in den Schädel, die Finger sind in den Tasten */
const operator = (): Pix =>
  bild(84, 112, (p) => {
    for (const [x0, x1, y1] of [[8, 34, 20], [24, 38, 12], [60, 46, 12], [76, 50, 18], [42, 42, 8]]) for (let t = 0; t <= 40; t++) {
      const k = t / 40;
      p.rect(x0 + (x1 - x0) * k + Math.sin(k * 6 + x0) * 3, y1 * k, 2, 2, [hex('#1d6a44'), hex('#8a5a18'), hex('#1c5a6a')][x0 % 3]);
    }
    p.rect(18, 40, 48, 46, KOHLE[2]), p.rect(18, 40, 48, 2, KOHLE[4]), p.rect(39, 86, 6, 18, STAHL[3]);
    for (const x of [22, 42, 62]) p.ball(x, 107, 4, 4, KOHLE);
    p.capsule(42, 46, 42, 76, 15, 13, KITTEL), p.tri(35, 34, 49, 34, 42, 54, PAPIER[2]), p.rect(41, 38, 3, 24, ANZUG[1]);
    p.capsule(30, 82, 26, 102, 6, 4, ANZUG), p.capsule(54, 82, 58, 102, 6, 4, ANZUG);
    p.capsule(28, 46, 18, 64, 5, 4, KITTEL), p.capsule(18, 64, 30, 74, 4, 3, KITTEL), p.capsule(56, 46, 66, 64, 5, 4, KITTEL), p.capsule(66, 64, 54, 74, 4, 3, KITTEL);
    schaedel(p, 42, 22, 11), p.rect(30, 12, 24, 4, STAHL[4]);
    p.disc(38, 23, 2, 2, emi('#54ffa0')), p.disc(46, 23, 2, 2, emi('#54ffa0'));
    for (const x of [33, 38, 46, 51]) p.ball(x, 11, 2.4, 2.4, MESSING);
    rinnt(p, [36, 34, 20], [48, 36, 14], [40, 60, 26]);
  });
/** Lochkarten, verstreut */
const lochkarten = (): Pix =>
  bild(116, 84, (p) => {
    const rng = mulberry32(4301);
    for (let i = 0; i < 13; i++) {
      const x = 4 + rng() * 76,
        y = 4 + rng() * 58;
      p.rect(x + 1, y + 1, 31, 15, KNOCHEN[0]), p.rect(x, y, 31, 15, KNOCHEN[4 + (i & 1)]);
      for (let k = 0; k < 14; k++) p.rect(x + 2 + Math.floor(rng() * 13) * 2, y + 2 + Math.floor(rng() * 4) * 3, 1, 2, SCHWARZ);
    }
    p.disc(70, 46, 15, 9, BLUT[1]), p.disc(68, 45, 11, 6, BLUT[2]);
  }, false);
/** Endlospapier quillt aus dem Drucker: immer derselbe Satz */
const drucker = (): Pix =>
  bild(92, 92, (p) => {
    for (let y = 30; y < 90; y++) {
      const o = Math.sin(y * 0.16) * 5 + (y > 72 ? (y - 72) * 0.8 : 0);
      p.rect(22 + o, y, 48, 1, PAPIER[y % 14 < 1 ? 1 : y % 14 < 7 ? 4 : 3]);
      for (const x of [23, 67]) if (y % 4 === 0) p.set(x + o, y, SCHWARZ);
    }
    for (const y of [40, 50, 60]) schrift(p, 'OBEY', 32 + Math.sin(y * 0.16) * 5, y - 2, 1, () => PETROL[2]);
    kiste(p, 4, 12, 84, 22, KNOCHEN, 3), p.rect(12, 8, 68, 5, KNOCHEN[2]), p.rect(14, 30, 64, 3, SCHWARZ);
    for (const [i, c] of ['#3affa0', '#ffb02a', '#3affa0'].entries()) p.disc(66 + i * 7, 20, 2, 2, emi(c));
    for (const x of [8, 80]) p.rect(x, 34, 4, 56, STAHL[3]);
  });
/** Kabelstrang, dick wie ein Arm, aus der Decke; unten hält er jemanden */
const verkabelt = (): Pix =>
  bild(64, 168, (p) => {
    for (const [x0, a, c] of [[20, 5, '#1d6a44'], [28, -4, '#1c5a6a'], [34, 6, '#3b4b50'], [42, -6, '#8a5a18'], [26, 8, '#26302c'], [38, 3, '#124a34']] as const) for (let y = 0; y < 74; y++) p.rect(x0 + Math.sin(y * 0.06 + a) * a + (32 - x0) * (y / 90), y, 3, 1, hex(c)), p.set(x0 + Math.sin(y * 0.06 + a) * a + (32 - x0) * (y / 90), y, KNOCHEN[2]);
    p.capsule(32, 90, 32, 120, 12, 10, KITTEL), p.capsule(27, 120, 25, 160, 5, 3, ANZUG), p.capsule(37, 120, 39, 160, 5, 3, ANZUG), p.ball(24, 163, 5, 3, KOHLE), p.ball(40, 163, 5, 3, KOHLE);
    p.capsule(22, 90, 16, 124, 4, 3, KITTEL), p.capsule(42, 90, 48, 124, 4, 3, KITTEL), p.ball(16, 127, 3, 4, HAUT), p.ball(48, 127, 3, 4, HAUT);
    p.ball(32, 76, 8, 9, HAUT), p.ball(32, 71, 9, 5, KOHLE), p.disc(32, 81, 2.4, 3, emi('#3affa0'));
    rinnt(p, [30, 86, 24], [35, 90, 34], [26, 104, 30]);
  });
/** Der Schaltkasten, nachdem er hochging: schwarz, offen, die Hebel hängen */
const kastenAus = (): Pix => {
  const p = schaltkasten();
  for (let i = 0; i < p.d.length; i += 4) for (let c = 0; c < 3; c++) p.d[i + c] *= 0.34;
  for (let i = 3; i < p.d.length; i += 4) p.d[i] = 255;
  p.disc(32, 66, 25, 32, KOHLE[0]);
  for (const [x, a, R] of [[16, 5, KUPFER], [26, -7, STAHL], [36, 6, KUPFER], [44, -4, PETROL]] as const) for (let y = 40; y < 104; y++) p.rect(x + Math.sin(y * 0.13 + x) * a, y, 2, 1, R[3]);
  for (const [x, y] of [[20, 62], [42, 82], [33, 50]]) p.disc(x, y, 1.6, 1.6, emi('#bff4ff'));
  return p;
};

/** Leuchtkasten über zwei Zeilen: klein, was es ist, groß, die wievielte Nummer */
const aufruf = (): Pix =>
  bild(150, 56, (p) => {
    kiste(p, 0, 0, 150, 56, KOHLE, 2);
    schrift(p, 'NOW SERVING', 75 - breite('NOW SERVING', 2) / 2, 7, 2, () => emi('#58d8e8'));
    schrift(p, '0000665', 75 - breite('0000665', 3) / 2, 27, 3, (_, y) => emi(y < 34 ? '#fff0c0' : '#ffb030'));
  });

export const turmVierDeko: Deko = {
  tu_etage_6: () => etage('06'),
  tu_etage_15: () => etage('15'),
  tu_etage_27: () => etage('27'),
  tu_etage_32: () => etage('32'),
  tu_bewerber: bewerber,
  tu_garderobe: garderobe,
  tu_aktenberg: aktenberg,
  tu_nummern: nummern,
  tu_aufruf: aufruf,
  tu_willkommen: () => neon('WELCOME ABOARD', '#ffc24a', 3),
  tu_ventil: ventil,
  tu_heizer: heizer,
  tu_koks: koks,
  tu_korblampe: korblampe,
  tu_rohrbuendel: rohrbuendel,
  tu_druck: () => neon('PRESSURE', '#8fe4ff', 4, true),
  tu_grosstuer: grosstuer,
  tu_goldstapel: goldstapel,
  tu_goldlose: goldlose,
  tu_geldtasche: geldtasche,
  tu_kordel: kordel,
  tu_sender: () => sender(true),
  tu_sender_aus: () => sender(false),
  tu_schatzamt: () => neon('THE TREASURY', '#ffc24a', 5),
  tu_corvac: () => neon('CORVAC', '#4dffa6', 9),
  tu_denkt: () => neon('THINKING', '#ffb030', 4, true),
  tu_operator: operator,
  tu_lochkarten: lochkarten,
  tu_drucker: drucker,
  tu_verkabelt: verkabelt,
  tu_kasten_aus: kastenAus,
};
