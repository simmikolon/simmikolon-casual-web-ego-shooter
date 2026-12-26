// Kacheln des Neonviertels (Turmsturm, Einsatz „Neonviertel“): nasser Asphalt, Beton und Rollläden, der Nachtmarkt, Spielhalle,
// Waschsalon und Nudelbar, der Club KRAKE und der Kai dahinter.
//
// Hier gilt eine Regel, an der alles hängt: Die Flächen selbst sind dunkel, ruhig und fast ohne Muster – Farbe kommt vom Licht.
// Deshalb gibt es nur eine Handvoll Grundtöne (Blauschwarz, Beton, Lack) und je Ort eine Leuchtfarbe; was leuchtet, leuchtet
// kräftig und klein, nicht blass und überall. Große Lichtflächen stehen in SOFT, was nass oder blank ist in GLOSS (index.ts).
import { Pix, emi, ramp, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { tileNoise } from './common';
import { T, TILE } from './ids';
import { INK, bevel, write } from './turm';

// ---------------------------------------------------------------- Farben

/** Asphalt, Gehweg und Beton, schwarzer Lack, Stahl, dunkles Holz, Ziegel */
export const TAR = ramp('#07090e', '#0c0f16', '#12161f', '#191e29', '#222836', '#303848');
export const PAVE = ramp('#0d1017', '#151a23', '#1e2430', '#28303e', '#354050', '#4a5668');
export const CONC = ramp('#10131a', '#191d26', '#232833', '#2e3541', '#3c4452', '#525c6c');
export const LACK = ramp('#05050a', '#0a0a12', '#11111c', '#1a1a28', '#272738', '#3b3b50');
export const IRON = ramp('#0b0e13', '#161b22', '#252c36', '#3a434f', '#5a6573', '#8894a2', '#c2ccd6');
export const PLANK = ramp('#0d0a09', '#191310', '#271e18', '#372b22', '#4a3b2e', '#61503f');
export const BRIK = ramp('#0f0a0d', '#1a1015', '#26171c', '#341f24', '#45292d');
export const TARP = ramp('#1c0608', '#3a0b0f', '#5e1217', '#861c1f', '#ad2e2a');
/** Leuchtfarben: Glut, Farbe, Kern */
const lamp = (a: string, b: string, c: string): Col[] => [a, b, c].map((x) => emi(x));
export const MAG = lamp('#5c0c38', '#ff2e88', '#ffc4de');
export const CYA = lamp('#07414c', '#1fdbe6', '#ccfdff');
export const VIO = lamp('#2a1260', '#8a4bff', '#dccaff');
export const AMB = lamp('#5e2c06', '#ff9226', '#ffe2ac');
export const GRN = lamp('#0b4a22', '#3df07a', '#d2ffdf');
export const RED = lamp('#560c0a', '#ff3426', '#ffc2ae');
export const ICE = lamp('#2b4a58', '#a8dcea', '#f2fcff');
export const YEL = lamp('#5a4606', '#ffd638', '#fff6c4');
export const BLU = lamp('#0a1c5c', '#2f6bff', '#c4d8ff');
/** Glas bei Nacht: nichts dahinter, nur ein Schimmer */
const NIGHT = ramp('#05070d', '#080b14', '#0d121e', '#141b2b', '#1f293e');

const pick = (R: Col[], i: number): Col => R[Math.max(0, Math.min(R.length - 1, Math.round(i)))];
const full = (paint: (p: Pix) => void): Pix => {
  const p = new Pix(TILE, TILE);
  paint(p);
  return p;
};
/** Fläche, die fast nichts tut: ein Ton, ganz selten ein Korn (kein Fleck: er käme in jeder Kachel wieder) */
const calm = (p: Pix, R: Col[], base: number, seed: number, k = 0.02, x0 = 0, y0 = 0, w = TILE, h = TILE): void => {
  const rng = mulberry32(seed);
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const r = rng();
      p.set(x, y, pick(R, base + (r < k ? -1 : r > 1 - k ? 1 : 0)));
    }
  }
};
/** Leuchtröhre: Kern, Farbe, ein Hauch Glut ringsum */
const tube = (p: Pix, x: number, y: number, w: number, h: number, N: Col[]): void => {
  p.rect(x - 1, y - 1, w + 2, h + 2, N[0]);
  p.rect(x, y, w, h, N[1]);
  if (w > h) p.rect(x, y + (h >> 1), w, 1, N[2]);
  else p.rect(x + (w >> 1), y, 1, h, N[2]);
};
/** Möbel: halb hoch, nur die untere Hälfte der Kachel ist zu sehen – hier ganz bemalt, damit auch hohe Blöcke stimmen */
const solidBase = (p: Pix, c: Col): void => p.rect(0, 0, TILE, TILE, c);

// ---------------------------------------------------------------- Boden im Freien

const asphalt = (kind: 0 | 1 | 'lane' | 'zebra' | 'hole' | 'stop'): Pix =>
  full((p) => {
    calm(p, TAR, 1.5, kind === 1 ? 7101 : 7102, 0.035);
    const rng = mulberry32(7103);
    if (kind === 1) {
      // eine Flickstelle, sauber geschnitten
      p.rect(5, 7, 21, 17, TAR[1]);
      p.rect(5, 7, 21, 1, TAR[0]);
      p.rect(5, 7, 1, 17, TAR[0]);
      p.rect(5, 23, 21, 1, TAR[3]);
    } else if (kind === 'lane') {
      p.rect(14, 3, 4, 26, PAVE[5]);
      for (let k = 0; k < 16; k++) p.set(14 + rng() * 4, 3 + rng() * 26, TAR[3]);
    } else if (kind === 'zebra') {
      p.rect(3, 0, 11, TILE, PAVE[5]);
      p.rect(19, 0, 11, TILE, PAVE[5]);
      for (let k = 0; k < 46; k++) p.set(rng() * 32, rng() * 32, TAR[3]);
    } else if (kind === 'stop') {
      p.rect(0, 10, TILE, 10, PAVE[5]);
      for (let k = 0; k < 24; k++) p.set(rng() * 32, 10 + rng() * 10, TAR[3]);
    } else if (kind === 'hole') {
      p.disc(16, 16, 12, 12, TAR[0]);
      p.disc(16, 16, 11, 11, IRON[2]);
      for (let y = 7; y < 26; y += 4) for (let x = 7; x < 26; x += 4) if (Math.hypot(x - 15, y - 15) < 9) p.rect(x, y, 2, 2, IRON[(x + y) % 8 ? 1 : 3]);
    }
  });
const sidewalk = (alt: boolean): Pix =>
  full((p) => {
    calm(p, PAVE, 1.6, alt ? 7112 : 7111, 0.03);
    // große Platten: nur Fugen, sonst nichts
    p.rect(0, 0, TILE, 1, PAVE[0]);
    p.rect(alt ? 16 : 0, 0, 1, TILE, PAVE[0]);
    p.rect(0, 1, TILE, 1, PAVE[3]);
    if (alt) p.disc(8, 21, 3, 2, PAVE[1]);
  });
const drain = full((p) => {
  calm(p, PAVE, 1, 7115, 0.03);
  p.rect(0, 6, TILE, 20, IRON[1]);
  for (let x = 1; x < TILE; x += 4) p.rect(x, 8, 2, 16, TAR[0]);
  p.rect(0, 6, TILE, 1, IRON[4]);
});
const tactile = full((p) => {
  calm(p, PAVE, 1.6, 7116, 0.03);
  p.rect(7, 0, 18, TILE, 0x7a5a10);
  for (let y = 2; y < TILE; y += 5) for (let x = 9; x < 24; x += 5) {
    p.rect(x, y, 3, 3, 0xb8891c);
    p.rect(x, y, 3, 1, 0xe0b43a);
  }
});
const kerb = full((p) => {
  calm(p, PAVE, 3, 7117, 0.03);
  p.rect(0, 0, TILE, 2, PAVE[5]);
  p.rect(31, 0, 1, TILE, PAVE[1]);
});
/** Der Markt: kleine Pflastersteine, nass – jeder ein Ton, keine zwei Fugen gleich */
const setts = (alt: boolean): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, TAR[0]);
    const rng = mulberry32(alt ? 7122 : 7121);
    for (let y = 0; y < TILE; y += 8) {
      const o = (y / 8) & 1 ? 4 : 0;
      for (let x = -4; x < TILE; x += 8) {
        const c = 2 + (rng() < 0.22 ? 1 : 0) - (rng() < 0.15 ? 1 : 0);
        for (const m of [0, TILE]) {
          p.rect(x + o + m, y, 7, 7, TAR[c]);
          p.rect(x + o + m, y, 7, 1, TAR[c + 1]);
        }
      }
    }
  });
const planks = (alt: boolean): Pix =>
  full((p) => {
    const rng = mulberry32(alt ? 7126 : 7125);
    for (let y = 0; y < TILE; y += 8) {
      const c = 2 + Math.floor(rng() * 2);
      p.rect(0, y, TILE, 8, PLANK[c]);
      p.rect(0, y, TILE, 1, PLANK[c + 1]);
      p.rect(0, y + 7, TILE, 1, PLANK[0]);
      for (let k = 0; k < 3; k++) p.rect(rng() * 26, y + 2 + rng() * 4, 4 + rng() * 8, 1, PLANK[c - 1]);
      const s = Math.floor(rng() * 28);
      p.rect(s, y, 1, 7, PLANK[0]);
      p.set(s + 2, y + 3, IRON[4]);
    }
  });
/** Schwarzes Wasser: eine glatte Haut mit wenigen, flachen Wellen */
const water = full((p) => {
  const n = tileNoise(7131, 3, 7);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const v = n((x + 0.5) / TILE, (y + 0.5) / TILE);
      p.set(x, y, v > 0.8 ? 0x1c2c44 : v > 0.66 ? 0x101a2c : v < 0.2 ? 0x04060c : 0x080d18);
    }
  }
});
const quay = full((p) => {
  calm(p, CONC, 1.4, 7133, 0.03);
  p.rect(0, 0, TILE, 1, CONC[0]);
  p.rect(0, 0, 1, TILE, CONC[0]);
  p.rect(1, 1, 31, 1, CONC[3]);
});
/** Kaimauer: grobe Quader, oben trocken, unten Tang */
const canal = full((p) => {
  calm(p, CONC, 1.6, 7134, 0.04);
  for (let y = 0; y < TILE; y += 16) {
    p.rect(0, y + 15, TILE, 1, CONC[0]);
    p.rect((y & 16) + 4, y, 1, 16, CONC[0]);
  }
  for (let x = 0; x < TILE; x++) p.rect(x, 22 + Math.sin(x * 0.7) * 2 + Math.sin(x * 1.9), 1, 10, x % 5 === 0 ? 0x16302a : 0x0e201d);
  p.rect(0, 0, TILE, 2, CONC[4]);
});
const step = full((p) => {
  calm(p, CONC, 2, 7135, 0.03);
  for (let y = 0; y < TILE; y += 16) {
    p.rect(0, y, TILE, 2, CONC[5]);
    p.rect(0, y + 2, TILE, 1, CONC[0]);
  }
});
/** Stirn einer Stufe: unter der Kante ein Streifen Licht */
const stepfront = (N: Col[]): Pix =>
  full((p) => {
    calm(p, LACK, 2, 7136, 0.02);
    for (let y = 0; y < TILE; y += 16) {
      p.rect(0, y, TILE, 1, LACK[5]);
      p.rect(0, y + 2, TILE, 2, N[1]);
      p.rect(0, y + 4, TILE, 1, N[0]);
    }
  });

// ---------------------------------------------------------------- Fassaden: Erdgeschoss

/** Rahmen eines Ladens: unten ein Sockel, ringsum dunkles Metall, dazwischen `inside` */
const shop = (glass: Col, inside: (p: Pix) => void, foot: Col[] = LACK): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, IRON[1]);
    p.rect(1, 1, 30, 25, glass);
    inside(p);
    p.rect(0, 0, TILE, 1, IRON[4]);
    p.rect(0, 0, 1, 26, IRON[3]);
    p.rect(31, 0, 1, 26, IRON[0]);
    // ein schräger Schimmer auf der Scheibe
    p.rect(0, 26, TILE, 6, foot[2]);
    p.rect(0, 26, TILE, 1, foot[5]);
    p.rect(0, 31, TILE, 1, INK);
  });
const konbini = (alt: boolean): Pix =>
  shop(emi('#7fb9b4'), (p) => {
    // Regale voller Bunt vor weißem Licht
    p.rect(1, 1, 30, 4, emi('#e6fbf6'));
    p.rect(1, 5, 30, 1, emi('#b4dcd6'));
    const rng = mulberry32(alt ? 7202 : 7201);
    const C = ['#d8433a', '#e8a62c', '#2f7fd0', '#36a35c', '#e8e2cc', '#c04a94'].map((c) => emi(c));
    for (let row = 0; row < 3; row++) {
      const y = 9 + row * 6;
      p.rect(2, y + 4, 28, 1, emi('#3c5c5c'));
      for (let x = 2; x < 29; x += 3) if (rng() < 0.86) p.rect(x, y + (rng() < 0.4 ? 1 : 0), 2, 4, C[Math.floor(rng() * C.length)]);
    }
    if (alt) {
      // Plakat an der Scheibe
      p.rect(17, 8, 11, 15, emi('#f4ead0'));
      p.rect(18, 9, 9, 7, emi('#e85a2c'));
      p.disc(22.5, 12.5, 3, 2.4, emi('#ffd25a'));
      p.rect(19, 18, 7, 1, emi('#a8342c'));
      p.rect(19, 20, 5, 1, emi('#a8342c'));
    }
  });
const laundry = shop(emi('#0f5a66'), (p) => {
  p.rect(1, 1, 30, 3, emi('#a8f4f4'));
  p.rect(1, 4, 30, 1, emi('#2ea2ac'));
  for (const x of [2, 12, 22]) {
    p.rect(x, 9, 9, 15, emi('#78b8bc'));
    p.rect(x, 9, 9, 3, emi('#4a8c94'));
    p.disc(x + 4.5, 17.5, 3.6, 3.6, emi('#d2f6f4'));
    p.disc(x + 4.5, 17.5, 2.6, 2.6, emi('#0b3a48'));
    p.rect(x + 3, 18, 3, 2, emi(['#e85a8c', '#e8c04a', '#6a8cf0'][Math.floor(x / 10)]));
  }
});
const ramen = shop(emi('#5a1e0a'), (p) => {
  p.rect(1, 1, 30, 24, emi('#7c300e'));
  p.rect(1, 1, 30, 2, emi('#ffbe62'));
  // Papierwand, davor drei Gäste am Tresen, unter der Markise kurze Vorhänge
  for (let x = 2; x < 30; x += 7) {
    p.rect(x, 4, 6, 7, emi('#e8a04c'));
    p.rect(x + 3, 4, 1, 7, emi('#7c300e'));
  }
  for (const x of [5, 14, 24]) {
    p.disc(x + 1.5, 15, 2.2, 2.4, emi('#1c0a06'));
    p.rect(x - 1, 17, 6, 5, emi('#1c0a06'));
  }
  p.rect(1, 21, 30, 2, emi('#c87830'));
  for (let x = 1; x < 30; x += 6) p.rect(x, 1, 5, 6, emi('#a81c1a'));
  for (let x = 3; x < 30; x += 6) p.rect(x, 3, 1, 2, emi('#ffd8b0'));
}, PLANK);
const arcade = (k: number): Pix =>
  shop(emi('#180a3a'), (p) => {
    p.rect(1, 1, 30, 2, VIO[1]);
    for (const [i, x] of [2, 12, 22].entries()) {
      const N = [CYA, MAG, YEL, GRN][(i + k) % 4];
      p.rect(x, 7, 8, 17, emi('#0b0620'));
      p.rect(x, 7, 8, 2, N[1]);
      p.rect(x + 1, 11, 6, 5, N[0]);
      p.rect(x + 2 + ((i + k) % 2) * 2, 12, 2, 2, N[2]);
      p.rect(x + 1, 18, 6, 1, N[1]);
    }
  });
const pharmacy = shop(emi('#0c3a20'), (p) => {
  p.rect(1, 1, 30, 24, emi('#1a6a3c'));
  p.rect(12, 5, 8, 17, GRN[1]);
  p.rect(7, 10, 18, 7, GRN[1]);
  p.rect(14, 7, 4, 13, GRN[2]);
  p.rect(9, 12, 14, 3, GRN[2]);
});
const pawn = shop(emi('#4a3208'), (p) => {
  p.rect(1, 1, 30, 24, emi('#6a470c'));
  p.rect(1, 1, 30, 2, YEL[1]);
  p.disc(8, 13, 3, 4, emi('#c08a3a'));
  p.rect(8, 6, 1, 8, emi('#c08a3a'));
  p.rect(14, 12, 8, 7, emi('#2c1c08'));
  p.disc(18, 15.5, 2.4, 2.4, emi('#e8c878'));
  p.disc(26, 12, 2.6, 2.6, emi('#ffe08a'));
  p.disc(26, 12, 1.6, 1.6, emi('#6a470c'));
  p.rect(2, 20, 28, 2, emi('#2c1c08'));
  for (let x = 3; x < 31; x += 4) p.rect(x, 3, 1, 22, IRON[2]);
});
const shutter = (paintIt: 0 | 1 | 2): Pix =>
  full((p) => {
    for (let y = 0; y < 30; y += 4) {
      p.rect(0, y, TILE, 4, IRON[2]);
      p.rect(0, y, TILE, 1, IRON[3]);
      p.rect(0, y + 3, TILE, 1, IRON[1]);
    }
    p.rect(0, 0, 1, TILE, IRON[0]);
    p.rect(0, 29, TILE, 3, IRON[0]);
    if (paintIt === 1) {
      // ein Tag, so breit wie der Laden: läuft über die Kachel hinaus
      const C = [0x9c2a6a, 0x2a8c98, 0xc8a83a];
      for (let k = 0; k < 3; k++) {
        const y = 9 + k;
        p.line(0, y + 8, 8, y, C[0]);
        p.line(8, y, 12, y + 11, C[0]);
        p.line(12, y + 11, 21, y + 1, C[0]);
        p.line(21, y + 1, 31, y + 8, C[0]);
      }
      p.line(1, 24, 30, 21, C[1]);
      p.line(1, 25, 30, 22, C[1]);
      p.disc(25, 7, 2, 2, C[2]);
    } else if (paintIt === 2) {
      // drei Arme und ein Auge: das Zeichen der Bande
      const c = 0x8a2a5c;
      p.disc(16, 10, 6, 6, c);
      p.disc(16, 10, 2.6, 2.6, 0xc8b8c8);
      p.disc(16, 10, 1.2, 1.4, LACK[0]);
      for (const m of [-1, 0, 1]) for (let i = 0; i < 12; i++) p.rect(15 + m * (3 + i * 0.6) + Math.sin(i * 0.8 + m) * 1.5, 15 + i, 3, 1, c);
    }
  });
/** Wand im Erdgeschoss: Beton mit Regenrinne, Plakaten oder Zählerkasten */
const plain = (kind: 'wall' | 'poster' | 'meter' | 'door'): Pix =>
  full((p) => {
    calm(p, CONC, 1.7, 7221, 0.02);
    p.rect(0, 26, TILE, 6, CONC[1]);
    p.rect(0, 26, TILE, 1, CONC[3]);
    if (kind === 'poster') {
      for (const [x, y, c, d] of [
        [3, 5, 0x7a1f4a, 0xd8609a],
        [13, 7, 0x1c4a58, 0x58b8c0],
        [22, 4, 0x6a4a14, 0xd8a83a],
      ]) {
        p.rect(x, y, 8, 12, c);
        p.rect(x + 1, y + 1, 6, 5, d);
        p.rect(x + 1, y + 8, 6, 1, d);
        p.rect(x + 1, y + 10, 4, 1, d);
        p.rect(x + 6, y + 10, 2, 2, CONC[2]);
      }
    } else if (kind === 'meter') {
      p.rect(4, 3, 2, TILE, IRON[3]);
      p.rect(4, 3, 1, TILE, IRON[5]);
      p.rect(11, 6, 15, 16, IRON[2]);
      bevel(p, 11, 6, 15, 16, IRON[4], IRON[0]);
      p.rect(13, 9, 4, 3, NIGHT[3]);
      p.rect(20, 9, 4, 3, NIGHT[3]);
      p.set(14, 16, GRN[1]);
      p.set(21, 16, RED[1]);
      p.rect(18, 0, 1, 6, IRON[1]);
    } else if (kind === 'door') {
      p.rect(6, 1, 20, 30, IRON[0]);
      p.rect(7, 2, 18, 29, IRON[2]);
      bevel(p, 7, 2, 18, 29, IRON[4], IRON[1]);
      p.rect(9, 5, 14, 9, IRON[1]);
      p.rect(9, 17, 14, 11, IRON[1]);
      p.rect(22, 15, 2, 3, IRON[6]);
    }
    p.rect(0, 31, TILE, 1, INK);
  });

/** Leuchtband über einem Laden */
const band = (N: Col[], marks: 0 | 1 | 2): Pix =>
  full((p) => {
    calm(p, CONC, 1, 7231, 0.02);
    p.rect(0, 9, TILE, 15, IRON[0]);
    p.rect(0, 10, TILE, 13, N[0]);
    p.rect(0, 11, TILE, 1, N[1]);
    p.rect(0, 21, TILE, 1, N[1]);
    if (marks === 1) for (let x = 2; x < TILE; x += 10) p.rect(x, 14, 7, 5, N[1]);
    if (marks === 2) {
      p.rect(0, 14, TILE, 3, N[2]);
      p.rect(0, 18, TILE, 2, N[1]);
    }
    p.rect(0, 0, TILE, 1, CONC[3]);
    p.rect(0, 29, TILE, 3, IRON[1]);
  });

// ---------------------------------------------------------------- Fassaden: darüber

type Above = 'wall' | 'dark' | 'warm' | 'tv' | 'pink' | 'ac' | 'balc' | 'pipe';
const upper = (R: Col[], kind: Above, seed: number, bricks: boolean): Pix =>
  full((p) => {
    calm(p, R, 1.6, seed, 0.02);
    if (bricks) {
      for (let y = 3; y < TILE; y += 4) p.rect(0, y, TILE, 1, R[1]);
      for (let y = 0; y < TILE; y += 4) for (let x = (y & 4) + 3; x < TILE; x += 8) p.rect(x, y, 1, 3, R[1]);
    } else {
      p.rect(0, 0, TILE, 1, R[0]);
      p.rect(0, 1, TILE, 1, R[3]);
    }
    if (kind === 'wall') return;
    if (kind === 'pipe') {
      p.rect(8, 0, 3, TILE, IRON[2]);
      p.rect(8, 0, 1, TILE, IRON[4]);
      p.rect(7, 14, 5, 2, IRON[3]);
      p.line(20, 0, 23, 31, TAR[0]);
      return;
    }
    const win = (x: number, y: number, w: number, h: number, lit: boolean): void => {
      p.rect(x - 1, y - 1, w + 2, h + 2, IRON[2]);
      p.rect(x, y, w, h, NIGHT[1]);
      for (let k = 0; k < h; k++) p.set(x + ((k * 3) >> 2) % w, y + k, NIGHT[3]);
      if (!lit) return;
      if (kind === 'warm') {
        p.rect(x, y, w, h, emi('#b0702a'));
        p.rect(x, y, w, 3, emi('#e8a850'));
        p.rect(x, y, 2, h, emi('#7a3420'));
        p.rect(x + w - 2, y, 2, h, emi('#7a3420'));
      } else if (kind === 'tv') {
        p.rect(x, y, w, h, emi('#123a5c'));
        p.rect(x + 2, y + h - 6, 6, 4, emi('#8ad0f4'));
        p.rect(x, y, w, 1, emi('#2a6a94'));
      } else if (kind === 'pink') {
        p.rect(x, y, w, h, emi('#7a1a58'));
        for (let k = x; k < x + w; k += 3) p.rect(k, y, 1, h, emi('#b83a84'));
      }
      p.rect(x + (w >> 1), y, 1, h, IRON[1]);
    };
    const lit = kind === 'warm' || kind === 'tv' || kind === 'pink';
    win(4, 6, 11, 16, lit);
    win(19, 6, 10, 16, false);
    p.rect(2, 23, 28, 2, R[4]);
    p.rect(2, 25, 28, 1, R[0]);
    if (kind === 'ac') {
      // ein Klimagerät unter dem Fenster, darunter läuft es seit Jahren herab
      p.rect(17, 17, 13, 9, IRON[3]);
      bevel(p, 17, 17, 13, 9, IRON[5], IRON[1]);
      p.disc(22, 21.5, 3.4, 3.4, IRON[1]);
      p.disc(22, 21.5, 1, 1, IRON[4]);
      p.rect(27, 26, 1, 6, R[0]);
    } else if (kind === 'balc') {
      p.rect(0, 16, TILE, 1, IRON[4]);
      for (let x = 1; x < TILE; x += 4) p.rect(x, 17, 1, 9, IRON[3]);
      p.rect(0, 26, TILE, 3, R[3]);
      p.rect(0, 29, TILE, 3, R[0]);
      // Wäsche, die keiner hereingeholt hat
      for (const [x, c] of [
        [4, 0x4a5a78],
        [10, 0x78404e],
        [22, 0x6a6a5a],
      ]) p.rect(x, 13, 5, 8, c);
    }
  });
const parapet = (R: Col[]): Pix =>
  full((p) => {
    calm(p, R, 1.4, 7261, 0.02);
    p.rect(0, 0, TILE, 5, R[3]);
    p.rect(0, 0, TILE, 1, R[4]);
    p.rect(0, 5, TILE, 2, R[0]);
  });
/** Glasturm im Hintergrund: Raster aus Fenstern, wenige brennen */
const towerGlass = (seed: number): Pix =>
  full((p) => {
    const rng = mulberry32(seed);
    p.rect(0, 0, TILE, TILE, NIGHT[1]);
    for (let y = 0; y < TILE; y += 8) {
      for (let x = 0; x < TILE; x += 8) {
        const r = rng();
        p.rect(x + 1, y + 1, 6, 5, r < 0.1 ? emi('#d89a4a') : r < 0.17 ? emi('#5a94b8') : NIGHT[2 + (r > 0.7 ? 1 : 0)]);
      }
      p.rect(0, y + 7, TILE, 1, NIGHT[0]);
    }
  });
/** Der Club von außen: schwarzer Stahl in Rippen, am Fuß und in jeder vierten Rippe Licht */
const clubSkin = (kind: 'foot' | 'rib' | 'led' | 'top'): Pix =>
  full((p) => {
    for (let x = 0; x < TILE; x += 4) {
      p.rect(x, 0, 4, TILE, LACK[1]);
      p.rect(x, 0, 1, TILE, LACK[4]);
      p.rect(x + 3, 0, 1, TILE, LACK[0]);
    }
    if (kind === 'led') tube(p, 15, 0, 3, TILE, VIO);
    if (kind === 'foot') {
      p.rect(0, 25, TILE, 7, LACK[0]);
      p.rect(0, 25, TILE, 1, LACK[5]);
      p.rect(0, 27, TILE, 2, MAG[1]);
      p.rect(0, 29, TILE, 1, MAG[0]);
    }
    if (kind === 'top') {
      p.rect(0, 0, TILE, 4, LACK[3]);
      tube(p, 0, 6, TILE, 2, MAG);
    }
  });

// ---------------------------------------------------------------- Der Markt

const stall = (C: Col[], N: Col[]): Pix =>
  full((p) => {
    solidBase(p, PLANK[2]);
    // Bretter, davor ein Tuch mit einem Saum aus Licht
    for (let x = 0; x < TILE; x += 8) p.rect(x, 0, 1, TILE, PLANK[0]);
    p.rect(0, 16, TILE, 2, PLANK[5]);
    p.rect(0, 18, TILE, 9, C[2]);
    for (let x = 0; x < TILE; x += 6) p.rect(x, 18, 2, 9, C[3]);
    p.rect(0, 27, TILE, 1, C[1]);
    p.rect(0, 19, TILE, 1, N[1]);
    p.rect(0, 31, TILE, 1, INK);
  });
const goods = (kind: number): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, PLANK[3]);
    bevel(p, 0, 0, TILE, TILE, PLANK[5], PLANK[1]);
    const rng = mulberry32(7300 + kind);
    if (kind === 0) {
      // Dampfkörbe
      for (const [x, y] of [
        [9, 9],
        [23, 9],
        [9, 23],
        [23, 23],
      ]) {
        p.disc(x, y, 6.4, 6.4, 0x5a3d1e);
        p.disc(x, y, 5.4, 5.4, 0xa87a44);
        for (let k = 0; k < 4; k++) p.disc(x + Math.cos(k * 1.57) * 2.4, y + Math.sin(k * 1.57) * 2.4, 1.6, 1.6, 0xe8dcc4);
      }
    } else if (kind === 1) {
      // Spieße über Glut
      p.rect(3, 3, 26, 26, LACK[1]);
      for (let k = 0; k < 60; k++) p.set(4 + rng() * 24, 4 + rng() * 24, rng() < 0.5 ? AMB[1] : RED[1]);
      for (let y = 6; y < 28; y += 6) {
        p.rect(2, y, 28, 1, 0xc8a878);
        for (let x = 4; x < 28; x += 5) p.rect(x, y - 1, 4, 3, 0x8a4a24);
      }
    } else if (kind === 2) {
      // Obst in Kisten
      const C = [0xd84a2c, 0xe8a020, 0x5aa83a, 0xc83a6a];
      for (let q = 0; q < 4; q++) {
        const x0 = (q & 1) * 16 + 1,
          y0 = (q >> 1) * 16 + 1;
        p.rect(x0, y0, 14, 14, PLANK[1]);
        for (let y = 2; y < 13; y += 4) for (let x = 2; x < 13; x += 4) {
          p.disc(x0 + x + 0.5, y0 + y + 0.5, 1.9, 1.9, C[q]);
          p.set(x0 + x, y0 + y, 0xffffff);
        }
      }
    } else {
      // Elektronik, Kabel, blinkende Kleinigkeiten
      for (let k = 0; k < 9; k++) {
        const x = 3 + (k % 3) * 9,
          y = 3 + Math.floor(k / 3) * 9;
        p.rect(x, y, 7, 6, LACK[3 + (k & 1)]);
        p.rect(x + 1, y + 1, 5, 3, [CYA, MAG, GRN, BLU][k % 4][k % 2]);
      }
    }
  });
/** Schabracke der Markise: Streifen, unten eine Reihe Bögen */
const valance = (C: Col[], light: Col): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, C[1]);
    for (let x = 0; x < TILE; x += 8) {
      p.rect(x, 0, 4, 32, C[3]);
      p.rect(x + 4, 0, 4, 32, light);
    }
    p.rect(0, 0, TILE, 2, C[1]);
    for (let i = 20 * TILE * 4; i < p.d.length; i++) if (i % 4 !== 3) p.d[i] = Math.round(p.d[i] * 0.72);
  });
const tarp = (C: Col[]): Pix =>
  full((p) => {
    for (let x = 0; x < TILE; x += 8) {
      p.rect(x, 0, 4, TILE, C[2]);
      p.rect(x + 4, 0, 4, TILE, C[1]);
    }
    p.rect(0, 15, TILE, 2, PLANK[1]);
  });

// ---------------------------------------------------------------- Innenräume

const floorSlab = (R: Col[], base: number, seed: number, joint: number, every = 16): Pix =>
  full((p) => {
    calm(p, R, base, seed, 0.02);
    for (let k = 0; k < TILE; k += every) {
      p.rect(0, k, TILE, 1, R[joint]);
      p.rect(k, 0, 1, TILE, R[joint]);
    }
  });
/** Kühlwand: weißes Licht, Reihen von Dosen und Flaschen */
const fridge = (seed: number): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, IRON[1]);
    p.rect(1, 2, 14, 27, emi('#5c94a0'));
    p.rect(17, 2, 14, 27, emi('#5c94a0'));
    const rng = mulberry32(seed);
    const C = ['#e0453c', '#f0b030', '#3a8ce0', '#3cc070', '#f0ece0', '#c850a0', '#60e0e0'].map((c) => emi(c));
    for (let y = 3; y < 28; y += 6) {
      for (const x0 of [2, 18]) {
        const c = C[Math.floor(rng() * C.length)],
          d = C[Math.floor(rng() * C.length)];
        for (let k = 0; k < 4; k++) p.rect(x0 + k * 3, y, 2, 5, k < 2 ? c : d);
        p.rect(x0 - 1, y + 5, 14, 1, emi('#cfeef2'));
      }
    }
    for (const x of [1, 17]) p.rect(x, 2, 1, 27, emi('#e8fbff'));
    p.rect(15, 0, 2, TILE, IRON[3]);
    p.rect(0, 30, TILE, 2, IRON[0]);
  });
const shelf = (seed: number): Pix =>
  full((p) => {
    solidBase(p, IRON[1]);
    const rng = mulberry32(seed);
    const C = [0xb83a34, 0xc8902c, 0x2f6cb0, 0x3a8a54, 0xc8c0a8, 0x9c4080];
    for (let y = 2; y < 30; y += 7) {
      let x = 1;
      while (x < 30) {
        const w = 3 + Math.floor(rng() * 3),
          c = C[Math.floor(rng() * C.length)];
        p.rect(x, y, w, 5, c);
        p.rect(x + 1, y + 1, 1, 2, 0xe8e4d8);
        x += w + 1;
      }
      p.rect(0, y + 5, TILE, 1, IRON[5]);
      p.rect(0, y + 6, TILE, 1, IRON[0]);
    }
  });
const washer = (k: number): Pix =>
  full((p) => {
    solidBase(p, IRON[4]);
    bevel(p, 0, 0, TILE, TILE, IRON[6], IRON[2]);
    p.rect(1, 2, 30, 5, IRON[2]);
    p.rect(3, 3, 8, 3, k ? CYA[1] : GRN[1]);
    for (const x of [16, 21, 26]) p.disc(x + 1, 4.5, 1.4, 1.4, IRON[6]);
    p.disc(16, 18.5, 10, 10, IRON[1]);
    p.disc(16, 18.5, 9, 9, IRON[6]);
    p.disc(16, 18.5, 7, 7, k ? emi('#0f5a6a') : NIGHT[2]);
    if (k) {
      // läuft gerade: Wäsche in türkisem Licht
      p.disc(13, 21, 3.4, 2.6, emi('#d85a90'));
      p.disc(19, 21, 3, 2.8, emi('#e8c860'));
      p.disc(16, 23, 4, 2, emi('#5aa0f0'));
      p.rect(11, 14, 4, 1, emi('#c8ffff'));
    } else p.line(12, 14, 15, 12, NIGHT[4]);
    p.rect(0, 31, TILE, 1, INK);
  });
/** Automat in der Spielhalle, 1 hoch: Leuchtschild, Bildschirm, Pult */
const cabinet = (k: number): Pix =>
  full((p) => {
    const N = [CYA, MAG, YEL, GRN][k];
    solidBase(p, LACK[1]);
    p.rect(2, 0, 28, TILE, LACK[2]);
    p.rect(3, 1, 26, 6, N[0]);
    p.rect(4, 2, 24, 4, N[1]);
    p.rect(6 + k * 2, 3, 9, 2, N[2]);
    p.rect(4, 9, 24, 13, LACK[0]);
    p.rect(6, 10, 20, 11, emi('#0a0a24'));
    if (k === 0) {
      // Raumschiffe in Reih und Glied
      for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) p.rect(8 + x * 4, 11 + y * 3, 2, 2, y ? MAG[1] : GRN[1]);
      p.rect(15, 19, 3, 1, CYA[2]);
    } else if (k === 1) {
      p.disc(12, 15, 3, 3, YEL[1]);
      p.tri(12, 15, 16, 12, 16, 18, emi('#0a0a24'));
      for (let x = 17; x < 25; x += 3) p.set(x, 15, ICE[2]);
      p.rect(6, 11, 20, 1, BLU[1]);
      p.rect(6, 19, 20, 1, BLU[1]);
    } else if (k === 2) {
      // Straße in den Sonnenuntergang
      p.disc(16, 15, 4, 3, AMB[1]);
      p.rect(6, 15, 20, 1, MAG[1]);
      p.tri(16, 15, 9, 21, 23, 21, VIO[1]);
      p.rect(15, 17, 2, 4, ICE[2]);
    } else {
      p.rect(8, 12, 3, 7, RED[1]);
      p.rect(20, 12, 3, 7, BLU[1]);
      p.rect(11, 14, 3, 1, ICE[2]);
      p.rect(7, 10, 8, 1, GRN[1]);
      p.rect(17, 10, 8, 1, GRN[1]);
    }
    p.rect(3, 23, 26, 4, LACK[4]);
    p.rect(3, 23, 26, 1, N[1]);
    p.disc(9, 24.6, 1.3, 1.3, RED[1]);
    for (const x of [16, 19, 22]) p.rect(x, 25, 2, 1, N[2]);
    p.rect(12, 28, 3, 2, AMB[1]);
    p.rect(18, 28, 3, 2, AMB[1]);
  });
const cabSide = full((p) => {
  solidBase(p, LACK[2]);
  p.rect(0, 0, TILE, 1, LACK[5]);
  for (let k = 0; k < 7; k++) p.line(0, 28 - k, 31, 8 - k, [VIO, MAG, MAG, CYA, CYA, VIO, VIO][k][0]);
  p.rect(0, 30, TILE, 2, INK);
});
/** Teppich der Spielhalle: wenige Blitze und Kringel, die nur im Schwarzlicht glühen */
const arcFloor = (alt: boolean): Pix =>
  full((p) => {
    calm(p, ramp('#080616', '#0c0920', '#120e2c', '#1a1440'), 1, alt ? 7352 : 7351, 0.02);
    const c = alt ? [0x2a7a8c, 0x8c2a6a] : [0x8c2a6a, 0x5a3cb0];
    if (alt) {
      p.disc(10, 11, 4, 4, c[0]);
      p.disc(10, 11, 2.6, 2.6, 0x0c0920);
      p.line(20, 20, 24, 25, c[1]);
      p.line(24, 25, 27, 20, c[1]);
    } else {
      p.line(6, 5, 10, 10, c[0]);
      p.line(10, 10, 7, 12, c[0]);
      p.line(7, 12, 11, 17, c[0]);
      p.rect(22, 22, 4, 1, c[1]);
      p.rect(22, 25, 4, 1, c[1]);
    }
  });
/** Dunkle Wand mit einer einzigen Lichtlinie auf Höhe y (0 = keine) */
const lineWall = (R: Col[], base: number, N: Col[] | null, y: number, seed: number, panel = 16): Pix =>
  full((p) => {
    calm(p, R, base, seed, 0.015);
    for (let x = 0; x < TILE; x += panel) {
      p.rect(x, 0, 1, TILE, R[Math.max(0, base - 1)]);
      p.rect(x + 1, 0, 1, TILE, pick(R, base + 1));
    }
    if (N) tube(p, 0, y, TILE, 2, N);
  });
const ceiling = (R: Col[], base: number, seed: number, light: ((p: Pix) => void) | null, beams = false): Pix =>
  full((p) => {
    calm(p, R, base, seed, 0.015);
    if (beams) {
      p.rect(0, 14, TILE, 4, pick(R, base + 1));
      p.rect(0, 18, TILE, 1, R[0]);
      p.rect(14, 0, 4, TILE, pick(R, base + 1));
    }
    light?.(p);
  });
const paper = full((p) => {
  // Schiebewand: Papier vor Licht, in dunklem Holz
  p.rect(0, 0, TILE, TILE, emi('#a85c22'));
  p.rect(0, 0, TILE, 12, emi('#c8762e'));
  for (let x = 0; x < TILE; x += 8) p.rect(x, 0, 1, TILE, PLANK[1]);
  for (let y = 0; y < TILE; y += 10) p.rect(0, y, TILE, 1, PLANK[1]);
  p.rect(0, 29, TILE, 3, PLANK[2]);
});
const redwood = full((p) => {
  calm(p, TARP, 1.4, 7361, 0.02);
  for (let x = 0; x < TILE; x += 8) p.rect(x, 0, 1, TILE, TARP[0]);
  p.rect(0, 3, TILE, 2, PLANK[4]);
  p.rect(0, 26, TILE, 6, PLANK[1]);
  p.rect(0, 26, TILE, 1, PLANK[4]);
});
const boards = (R: Col[], base: number, seed: number): Pix =>
  full((p) => {
    calm(p, R, base, seed, 0.02);
    for (let y = 0; y < TILE; y += 8) {
      p.rect(0, y, TILE, 1, pick(R, base - 1));
      p.rect(((y * 5) % 24) + 3, y, 1, 8, pick(R, base - 1));
    }
  });
const counter = (R: Col[], N: Col[] | null): Pix =>
  full((p) => {
    solidBase(p, R[2]);
    for (let x = 0; x < TILE; x += 8) p.rect(x, 0, 1, TILE, R[1]);
    p.rect(0, 16, TILE, 2, R[5]);
    if (N) {
      p.rect(0, 20, TILE, 2, N[1]);
      p.rect(0, 22, TILE, 1, N[0]);
    }
    p.rect(0, 29, TILE, 3, INK);
  });
const slab = (R: Col[], base: number, edge: Col): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, R[base]);
    bevel(p, 0, 0, TILE, TILE, pick(R, base + 2), pick(R, base - 1));
    p.rect(3, 3, 26, 1, edge);
  });

// ---------------------------------------------------------------- Der Club

/** Regal hinter der Bar: Flaschen vor Licht */
const bottles = (N: Col[], seed: number): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, LACK[1]);
    const rng = mulberry32(seed);
    const C = ['#ff8a2a', '#3ae08a', '#ffe06a', '#ff4a6a', '#6ac8ff', '#e8f4ff'].map((c) => emi(c));
    for (let y = 1; y < 30; y += 10) {
      p.rect(1, y, 30, 8, N[0]);
      p.rect(1, y + 7, 30, 1, N[1]);
      for (let x = 2; x < 30; x += 4) {
        const c = C[Math.floor(rng() * C.length)],
          h = 4 + Math.floor(rng() * 2);
        p.rect(x, y + 7 - h, 3, h, c);
        p.rect(x + 1, y + 5 - h, 1, 2, c);
      }
      p.rect(0, y + 8, TILE, 1, LACK[4]);
    }
  });
/** Die Theke leuchtet von innen: Glasbausteine */
const barFront = full((p) => {
  solidBase(p, LACK[1]);
  p.rect(0, 16, TILE, 2, IRON[5]);
  for (let x = 0; x < TILE; x += 8) {
    p.rect(x + 1, 19, 6, 9, emi('#8a1a5c'));
    p.rect(x + 1, 19, 6, 2, MAG[1]);
    p.rect(x + 2, 22, 3, 3, emi('#c83a88'));
  }
  p.rect(0, 29, TILE, 3, INK);
});
/** Fliese der Tanzfläche: Milchglas im Stahlrahmen (was darauf leuchtet, zeichnet mechanics/neon.ts) */
const dance = full((p) => {
  p.rect(0, 0, TILE, TILE, LACK[0]);
  p.rect(1, 1, 30, 30, LACK[2]);
  p.rect(2, 2, 28, 1, LACK[4]);
  p.rect(2, 2, 1, 28, LACK[4]);
});
/** Samt oder Leder in Steppung */
const quilt = (R: Col[], top: boolean): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, R[2]);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const a = (x + y) & 15,
        b = (x - y) & 15;
      if (a === 0 || b === 0) p.set(x, y, R[1]);
      else if (a < 3 || b < 3) p.set(x, y, R[3]);
    }
    if (!top) {
      p.rect(0, 16, TILE, 2, R[4]);
      p.rect(0, 28, TILE, 4, INK);
    }
  });
const speaker = full((p) => {
  solidBase(p, LACK[1]);
  bevel(p, 0, 0, TILE, TILE, LACK[4], LACK[0]);
  for (const [x, y, r] of [
    [16, 20, 10],
    [9, 6, 3.6],
    [23, 6, 3.6],
  ]) {
    p.disc(x, y, r, r, LACK[4]);
    p.disc(x, y, r - 1, r - 1, LACK[2]);
    p.disc(x, y, r * 0.42, r * 0.42, LACK[5]);
  }
});
/** Tunnel zum Club: Bögen aus Schwarzlicht (sechs Kacheln, die Farbe wandert mit dem Weg) */
const tunnel = (N: Col[]): Pix =>
  full((p) => {
    calm(p, LACK, 1.4, 7381, 0.015);
    tube(p, 14, 0, 4, TILE, N);
  });
const wcTile = (dirty: boolean): Pix =>
  full((p) => {
    const R = ramp('#0b1614', '#13241f', '#1c342d', '#28473d', '#3a6051');
    calm(p, R, 2, 7383, 0.02);
    for (let k = 0; k < TILE; k += 8) {
      p.rect(0, k, TILE, 1, R[1]);
      p.rect(k, 0, 1, TILE, R[1]);
    }
    if (dirty) {
      const c = 0x8c2a5c;
      p.line(5, 7, 9, 15, c);
      p.line(9, 15, 13, 7, c);
      p.line(16, 7, 16, 15, c);
      p.line(20, 15, 23, 7, c);
      p.line(23, 7, 26, 15, c);
      p.rect(21, 12, 4, 1, c);
    }
  });
const crateCase = (top: boolean): Pix =>
  full((p) => {
    solidBase(p, LACK[2]);
    bevel(p, 0, 0, TILE, TILE, IRON[5], IRON[2]);
    bevel(p, 2, 2, 28, 28, LACK[4], LACK[0]);
    for (const [x, y] of [
      [0, 0],
      [27, 0],
      [0, 27],
      [27, 27],
    ]) p.rect(x, y, 5, 5, IRON[4]);
    if (!top) {
      p.rect(0, 16, TILE, 2, IRON[4]);
      p.rect(8, 20, 4, 5, IRON[5]);
      p.rect(20, 20, 4, 5, IRON[5]);
      p.rect(0, 31, TILE, 1, INK);
    }
  });
/** Schminkspiegel: ringsum Birnen */
const vanity = full((p) => {
  calm(p, LACK, 2, 7391, 0.015);
  p.rect(3, 3, 26, 20, PLANK[2]);
  p.rect(6, 6, 20, 14, NIGHT[3]);
  p.line(8, 17, 17, 7, NIGHT[4]);
  p.line(12, 18, 21, 8, NIGHT[4]);
  for (let x = 4; x < 29; x += 5) for (const y of [4, 21]) p.rect(x, y, 2, 2, AMB[2]);
  for (let y = 9; y < 20; y += 5) for (const x of [4, 27]) p.rect(x, y, 2, 2, AMB[2]);
  p.rect(0, 26, TILE, 2, PLANK[4]);
});
/** Das Aquarium: vom Boden bis an die Decke, mit einem Fisch oder einer Koralle */
const aqua = (k: number): Pix =>
  full((p) => {
    for (let y = 0; y < TILE; y++) p.rect(0, y, TILE, 1, emi(y < 6 ? '#2a9ad8' : y < 14 ? '#1a70b8' : y < 23 ? '#12509a' : '#0c3878'));
    const rng = mulberry32(7395 + k);
    for (let i = 0; i < 9; i++) p.set(rng() * 32, rng() * 32, emi('#9ae0ff'));
    if (k === 0) {
      p.disc(14, 13, 4, 2.6, AMB[1]);
      p.tri(18, 13, 23, 10, 23, 16, AMB[1]);
      p.set(11, 12, INK);
      p.rect(14, 11, 1, 5, ICE[2]);
      p.disc(24, 24, 2.4, 1.6, YEL[1]);
      p.tri(26, 24, 29, 22, 29, 26, YEL[1]);
    } else if (k === 1) {
      for (const [x, h, c] of [
        [4, 13, '#c83a78'],
        [9, 9, '#e8703a'],
        [21, 16, '#5a3ac8'],
        [27, 10, '#c83a78'],
      ] as [number, number, string][]) for (let y = 0; y < h; y++) p.rect(x + Math.sin(y * 0.8 + x) * 1.6, 31 - y, 3, 1, emi(c));
    } else {
      for (let y = 0; y < 26; y++) p.rect(8 + Math.sin(y * 0.4) * 2, 31 - y, 2, 1, emi('#1a9a6a'));
      for (let y = 0; y < 20; y++) p.rect(24 + Math.sin(y * 0.5 + 1) * 2, 31 - y, 2, 1, emi('#168a58'));
      p.disc(16, 9, 2.6, 1.8, MAG[1]);
      p.tri(18, 9, 22, 7, 22, 11, MAG[1]);
    }
    p.rect(0, 0, TILE, 1, ICE[1]);
  });

// ---------------------------------------------------------------- Am Kai

const container = (R: Col[], mark: string): Pix =>
  full((p) => {
    for (let x = 0; x < TILE; x += 4) {
      p.rect(x, 0, 2, TILE, R[2]);
      p.rect(x + 2, 0, 2, TILE, R[1]);
      p.rect(x, 0, 1, TILE, R[3]);
    }
    p.rect(0, 0, TILE, 2, R[4]);
    p.rect(0, 30, TILE, 2, R[0]);
    if (mark) write(p, mark, 2, 12, 0xb8bcc4);
  });
export const CREDW = ramp('#2a0a0c', '#481216', '#6a1c1e', '#8c2a28', '#b04438');
export const CTEAL = ramp('#06201f', '#0c3534', '#154b48', '#21645e', '#348078');
export const COCH = ramp('#2c1a04', '#4e3008', '#74490e', '#9a6618', '#c48a2c');
/** Das andere Ufer: Lagerhäuser als Schatten, ein paar Lichter */
const shore = (k: number): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, 0x070a13);
    const rng = mulberry32(7401 + k);
    if (k < 3) {
      for (let x = 0; x < TILE; x += 8) p.rect(x, 0, 7, TILE, [0x090d18, 0x0b101c, 0x080b15][(x / 8 + k) % 3]);
      for (let i = 0; i < 6; i++) p.rect(1 + Math.floor(rng() * 15) * 2, 3 + Math.floor(rng() * 9) * 3, 1, 1, [AMB[1], AMB[2], CYA[1], RED[1], ICE[1]][Math.floor(rng() * 5)]);
    }
    if (k === 3) p.rect(0, 0, TILE, TILE, 0x05070d);
  });

// ---------------------------------------------------------------- Autos und Straßenmöbel

/** (vorn und hinten je zwei Kacheln: ein Wagen ist zwei Zellen breit, die Lichter sitzen außen) */
const CAR_PARTS = ['end', 'front0', 'front1', 'back0', 'back1', 'side', 'wind', 'hood', 'top'] as const;
type CarPart = (typeof CAR_PARTS)[number];
/** Ein flacher Wagen: Lack L, Zierstreifen S; die Kabine ist die obere Hälfte eines 1 hohen Blocks */
const car = (part: CarPart, L: Col[], S: Col | null): Pix =>
  full((p) => {
    const body = (y0: number, h: number): void => {
      p.rect(0, y0, TILE, h, L[2]);
      p.rect(0, y0, TILE, 1, L[4]);
      p.rect(0, y0 + 1, TILE, 2, L[3]);
    };
    if (part === 'top' || part === 'hood') {
      p.rect(0, 0, TILE, TILE, L[2]);
      bevel(p, 0, 0, TILE, TILE, L[4], L[1]);
      if (part === 'hood') {
        if (S !== null) p.rect(0, 12, TILE, 8, S);
        p.rect(6, 5, 12, 3, L[1]);
        p.rect(6, 24, 12, 3, L[1]);
      } else p.rect(4, 4, 24, 24, NIGHT[1]);
      return;
    }
    p.rect(0, 0, TILE, TILE, INK);
    if (part === 'side' || part === 'wind') {
      body(0, 2);
      p.rect(0, 2, TILE, 14, NIGHT[1]);
      for (let k = 0; k < 3; k++) p.line(4 + k, 15, 14 + k, 3, NIGHT[4]);
      if (part === 'side') p.rect(15, 2, 2, 14, L[1]);
      else for (const x of [0, 30]) p.rect(x, 2, 2, 14, L[2]);
    }
    body(16, 12);
    const right = part.endsWith('1');
    if (S !== null && !/front|back/.test(part)) p.rect(0, 20, TILE, 3, S);
    if (part === 'side') {
      p.rect(15, 17, 1, 11, L[1]);
      p.rect(10, 19, 4, 1, IRON[6]);
    } else if (part === 'end') {
      p.disc(16, 26, 7, 6.4, INK);
      p.disc(16, 27, 5.4, 4.8, TAR[2]);
      p.disc(16, 27, 3.4, 3, IRON[4]);
      p.disc(16, 27, 1.4, 1.2, IRON[6]);
    } else if (part.startsWith('front')) {
      p.rect(right ? 0 : 14, 20, 18, 4, INK);
      p.rect(right ? 0 : 14, 21, 18, 1, IRON[3]);
      p.rect(right ? 20 : 2, 19, 10, 4, ICE[2]);
      p.rect(right ? 0 : 22, 25, 10, 2, IRON[5]);
    } else if (part.startsWith('back')) {
      p.rect(0, 19, TILE, 3, RED[0]);
      p.rect(right ? 18 : 2, 19, 12, 3, RED[1]);
      p.rect(right ? 0 : 22, 23, 10, 3, IRON[6]);
    }
    p.rect(0, 28, TILE, 4, INK);
  });
const WINE = ramp('#1c0410', '#3a0820', '#5e0f34', '#8a1a4c', '#c8407a');
const YELLOW = ramp('#3a2604', '#6e4808', '#a87212', '#d89a1e', '#ffd05a');
const SLATE = ramp('#0c1116', '#161d24', '#232d36', '#33404c', '#546676');
const COP = ramp('#0a0f1c', '#121a2e', '#1a2742', '#263a60', '#3f5c90');

/** Getränkeautomat, 1,25 hoch: das hellste Ding in der Gasse */
const vending = (k: number): Pix =>
  full((p) => {
    const L = [ramp('#3a0808', '#7a1414', '#b0241c'), ramp('#06303c', '#0c5a6c', '#1488a0'), ramp('#2c2c34', '#50505c', '#808090')][k];
    solidBase(p, L[1]);
    bevel(p, 0, 0, TILE, TILE, L[2], L[0]);
    p.rect(2, 2, 28, 15, emi('#c8eef4'));
    const rng = mulberry32(7421 + k);
    const C = ['#e03a30', '#f0a828', '#2c78d8', '#2ca860', '#8a3ab0', '#303848'].map((c) => emi(c));
    for (const y of [3, 10]) for (let x = 3; x < 29; x += 4) {
      const c = C[Math.floor(rng() * C.length)];
      p.rect(x, y, 3, 5, c);
      p.set(x + 1, y + 1, emi('#ffffff'));
    }
    p.rect(2, 8, 28, 1, emi('#6a98a4'));
    p.rect(2, 16, 28, 1, emi('#6a98a4'));
    for (let x = 4; x < 20; x += 4) p.rect(x, 18, 2, 1, GRN[1]);
    p.rect(23, 18, 5, 6, IRON[1]);
    p.rect(24, 19, 3, 1, RED[1]);
    p.rect(4, 24, 17, 4, IRON[0]);
    p.rect(0, 31, TILE, 1, INK);
  });
const bin = (top: boolean): Pix =>
  full((p) => {
    const G = ramp('#06120f', '#0c1f1a', '#143028', '#1e4438', '#2e5e4c');
    solidBase(p, G[2]);
    if (top) {
      p.rect(0, 0, TILE, TILE, G[1]);
      bevel(p, 1, 1, 30, 30, G[3], G[0]);
      p.rect(0, 15, TILE, 2, G[0]);
      return;
    }
    for (let x = 3; x < TILE; x += 9) p.rect(x, 8, 2, 22, G[1]);
    p.rect(0, 4, TILE, 3, G[4]);
    p.rect(0, 7, TILE, 1, G[0]);
    p.rect(0, 30, TILE, 2, INK);
  });
const beer = (top: boolean): Pix =>
  full((p) => {
    const C = ramp('#3c2404', '#6a420a', '#986414', '#c88c24');
    solidBase(p, C[1]);
    if (top) {
      for (let y = 2; y < TILE; y += 8) for (let x = 2; x < TILE; x += 8) {
        p.rect(x, y, 6, 6, C[0]);
        p.disc(x + 3, y + 3, 1.9, 1.9, 0x3a5a34);
      }
      return;
    }
    for (const y of [0, 16]) {
      bevel(p, 0, y, TILE, 16, C[3], C[0]);
      p.rect(8, y + 4, 16, 4, C[0]);
      p.rect(3, y + 10, 26, 1, C[2]);
    }
  });
const powerbox = (top: boolean): Pix =>
  full((p) => {
    solidBase(p, IRON[2]);
    bevel(p, 0, 0, TILE, TILE, IRON[4], IRON[1]);
    if (top) return;
    p.rect(15, 2, 1, 28, IRON[0]);
    for (let y = 5; y < 13; y += 2) {
      p.rect(3, y, 9, 1, IRON[0]);
      p.rect(19, y, 9, 1, IRON[0]);
    }
    p.tri(7, 16, 2, 25, 12, 25, YEL[1]);
    p.line(8, 18, 6, 21, INK);
    p.line(6, 21, 8, 21, INK);
    p.line(8, 21, 6, 24, INK);
  });

// ---------------------------------------------------------------- Die Liste

export function neonTiles(list: Pix[]): void {
  const put = (all: [number, Pix][]): void => {
    for (const [i, p] of all) list[i] = p;
  };
  const down = (N: Col[]) => (p: Pix): void => {
    p.disc(16, 16, 6, 6, IRON[2]);
    p.disc(16, 16, 4.6, 4.6, N[1]);
    p.disc(16, 16, 2.6, 2.6, N[2]);
  };
  const strip = (N: Col[]) => (p: Pix): void => {
    p.rect(3, 13, 26, 6, IRON[2]);
    p.rect(4, 14, 24, 4, N[1]);
    p.rect(4, 15, 24, 2, N[2]);
  };
  const VEL = ramp('#12061c', '#220c34', '#36144e', '#4e206c', '#6c3492');
  put([
    [T.N_ASPH, asphalt(0)], [T.N_ASPH2, asphalt(1)], [T.N_LANE, asphalt('lane')], [T.N_ZEBRA, asphalt('zebra')], [T.N_STOP, asphalt('stop')], [T.N_HOLE, asphalt('hole')],
    [T.N_WALK, sidewalk(false)], [T.N_WALK2, sidewalk(true)], [T.N_DRAIN, drain], [T.N_TACT, tactile], [T.N_KERB, kerb], [T.N_SETT, setts(false)], [T.N_SETT2, setts(true)],
    [T.N_PLANK, planks(false)], [T.N_PLANK2, planks(true)], [T.N_WATER, water], [T.N_QUAY, quay], [T.N_CANAL, canal], [T.N_STEP, step],
    [T.N_FRONT_A, stepfront(AMB)], [T.N_FRONT_M, stepfront(MAG)], [T.N_FRONT_C, stepfront(CYA)],
    [T.N_KONB, konbini(false)], [T.N_KONB2, konbini(true)], [T.N_LAUND, laundry], [T.N_RAMEN, ramen], [T.N_ARC, arcade(0)], [T.N_ARC2, arcade(2)], [T.N_PHARM, pharmacy], [T.N_PAWN, pawn],
    [T.N_SHUT, shutter(0)], [T.N_SHUT2, shutter(1)], [T.N_SHUT3, shutter(2)], [T.N_BASE, plain('wall')], [T.N_POSTER, plain('poster')], [T.N_METER, plain('meter')], [T.N_DOOR, plain('door')],
    [T.N_BAND_G, band(GRN, 2)], [T.N_BAND_C, band(CYA, 1)], [T.N_BAND_R, band(RED, 1)], [T.N_BAND_V, band(VIO, 2)], [T.N_BAND_A, band(AMB, 1)], [T.N_BAND_M, band(MAG, 2)],
    [T.N_UP, upper(CONC, 'wall', 7251, false)], [T.N_UP_DARK, upper(CONC, 'dark', 7252, false)], [T.N_UP_WARM, upper(CONC, 'warm', 7253, false)], [T.N_UP_TV, upper(CONC, 'tv', 7254, false)],
    [T.N_UP_PINK, upper(CONC, 'pink', 7255, false)], [T.N_UP_AC, upper(CONC, 'ac', 7256, false)], [T.N_UP_BALC, upper(CONC, 'balc', 7257, false)], [T.N_UP_PIPE, upper(CONC, 'pipe', 7258, false)],
    [T.N_BR, upper(BRIK, 'wall', 7259, true)], [T.N_BR_DARK, upper(BRIK, 'dark', 7260, true)], [T.N_BR_WARM, upper(BRIK, 'warm', 7261, true)], [T.N_BR_AC, upper(BRIK, 'ac', 7262, true)], [T.N_TOP, parapet(CONC)],
    [T.N_GLASS, towerGlass(7271)], [T.N_GLASS2, towerGlass(7272)],
    [T.N_CLUB, clubSkin('foot')], [T.N_CLUB_RIB, clubSkin('rib')], [T.N_CLUB_LED, clubSkin('led')], [T.N_CLUB_TOP, clubSkin('top')],
    [T.N_STALL_R, stall(TARP, AMB)], [T.N_STALL_B, stall(CTEAL, CYA)], [T.N_STALL_O, stall(COCH, AMB)],
    [T.N_GOODS, goods(0)], [T.N_GOODS + 1, goods(1)], [T.N_GOODS + 2, goods(2)], [T.N_GOODS + 3, goods(3)],
    [T.N_VAL_R, valance(TARP, 0xa8998a)], [T.N_VAL_B, valance(CTEAL, 0x8aa09a)], [T.N_VAL_O, valance(COCH, 0xb0a488)], [T.N_TARP_R, tarp(TARP)], [T.N_TARP_B, tarp(CTEAL)], [T.N_TARP_O, tarp(COCH)],
    [T.N_KFLOOR, floorSlab(ramp('#1a2326', '#253236', '#324246', '#40545a', '#526a70'), 2, 7301, 1)], [T.N_KWALL, lineWall(ramp('#1a2422', '#26332f', '#33443f', '#425752', '#5a736c'), 2, GRN, 6, 7302)],
    [T.N_FRIDGE, fridge(7303)], [T.N_FRIDGE2, fridge(7304)], [T.N_SHELF, shelf(7305)], [T.N_SHELF2, shelf(7306)], [T.N_SHELFTOP, slab(IRON, 2, IRON[4])], [T.N_KCOUNT, counter(IRON, GRN)], [T.N_KCOUNTTOP, slab(IRON, 4, IRON[6])],
    [T.N_CEIL, ceiling(CONC, 1, 7307, null)], [T.N_CEIL_ICE, ceiling(CONC, 1, 7308, strip(ICE))], [T.N_CEIL_AMB, ceiling(CONC, 1, 7309, down(AMB))], [T.N_CEIL_RED, ceiling(CONC, 1, 7310, strip(RED))],
    [T.N_WFLOOR, floorSlab(ramp('#0a181c', '#10252b', '#17343c', '#20464f', '#2e5c66'), 2, 7311, 1)], [T.N_WWALL, lineWall(ramp('#0c1c20', '#13292e', '#1b3940', '#264b53', '#386470'), 2, CYA, 5, 7312)], [T.N_WASHER, washer(0)], [T.N_WASHER2, washer(1)], [T.N_WTOP, slab(IRON, 4, IRON[6])],
    [T.N_BENCH, counter(PLANK, null)], [T.N_BENCHTOP, boards(PLANK, 3, 7313)],
    [T.N_AFLOOR, arcFloor(false)], [T.N_AFLOOR2, arcFloor(true)], [T.N_AWALL, lineWall(LACK, 2, VIO, 4, 7321)], [T.N_AWALL_UP, lineWall(LACK, 1, null, 0, 7322)],
    [T.N_CAB, cabinet(0)], [T.N_CAB + 1, cabinet(1)], [T.N_CAB + 2, cabinet(2)], [T.N_CAB + 3, cabinet(3)], [T.N_CABSIDE, cabSide], [T.N_CABTOP, slab(LACK, 2, LACK[5])],
    [T.N_ACEIL, ceiling(LACK, 1, 7323, null)], [T.N_ACEIL_V, ceiling(LACK, 1, 7324, down(VIO))], [T.N_ACEIL_M, ceiling(LACK, 1, 7325, down(MAG))], [T.N_ACEIL_C, ceiling(LACK, 1, 7326, down(CYA))],
    [T.N_NFLOOR, boards(PLANK, 2, 7331)], [T.N_NWALL, redwood], [T.N_PAPER, paper], [T.N_NCOUNT, counter(PLANK, AMB)], [T.N_NCOUNTTOP, slab(PLANK, 3, PLANK[5])], [T.N_NCEIL, ceiling(PLANK, 1, 7332, null, true)],
    [T.N_GFLOOR, floorSlab(CONC, 1, 7341, 0, 32)], [T.N_GWALL, plain('wall')], [T.N_GUP, lineWall(CONC, 2, null, 0, 7342, 32)],
    [T.N_CFLOOR, floorSlab(LACK, 1.4, 7371, 0, 32)], [T.N_DANCE, dance], [T.N_CWALL, lineWall(LACK, 2, null, 0, 7372, 8)], [T.N_CWALL_M, lineWall(LACK, 2, MAG, 24, 7373, 8)], [T.N_CWALL_C, lineWall(LACK, 2, CYA, 24, 7374, 8)], [T.N_CWALL_UP, lineWall(LACK, 1, null, 0, 7375, 32)],
    [T.N_CCEIL, ceiling(LACK, 1, 7376, null, true)], [T.N_TUN_M, tunnel(MAG)], [T.N_TUN_V, tunnel(VIO)], [T.N_TUN_B, tunnel(BLU)],
    [T.N_BARF, barFront], [T.N_BART, slab(LACK, 3, MAG[1])], [T.N_BOTTLE, bottles(MAG, 7377)], [T.N_BOTTLE2, bottles(CYA, 7378)],
    [T.N_SOFA, quilt(VEL, false)], [T.N_SOFATOP, quilt(VEL, true)], [T.N_GTABLE, counter(LACK, CYA)], [T.N_GTABLETOP, slab(LACK, 3, CYA[1])],
    [T.N_STAGE, lineWall(LACK, 2, CYA, 4, 7379, 32)], [T.N_STAGETOP, boards(LACK, 2, 7380)], [T.N_SPEAKER, speaker], [T.N_SPEAKERTOP, slab(LACK, 2, LACK[4])], [T.N_DJ, counter(LACK, MAG)], [T.N_DJTOP, goods(3)],
    [T.N_RAILC, counter(IRON, CYA)], [T.N_RAILM, counter(IRON, MAG)], [T.N_RAILTOP, slab(IRON, 3, IRON[6])],
    [T.N_WC, wcTile(false)], [T.N_WC2, wcTile(true)], [T.N_WCFLOOR, floorSlab(ramp('#0b1211', '#121c1a', '#1a2826', '#243633'), 1.5, 7384, 0, 8)],
    [T.N_BWALL, upper(BRIK, 'wall', 7385, true)], [T.N_BFLOOR, boards(LACK, 2, 7386)], [T.N_CASE, crateCase(false)], [T.N_CASETOP, crateCase(true)], [T.N_VANITY, vanity],
    [T.N_OWALL, lineWall(ramp('#0a1018', '#101824', '#182434', '#223248', '#304460'), 2, null, 0, 7392)], [T.N_AQUA, aqua(0)], [T.N_AQUA + 1, aqua(1)], [T.N_AQUA + 2, aqua(2)],
    [T.N_CONT_R, container(CREDW, '')], [T.N_CONT_R2, container(CREDW, 'KRAKE')], [T.N_CONT_T, container(CTEAL, '')], [T.N_CONT_O, container(COCH, '')], [T.N_CONTTOP, slab(IRON, 2, IRON[3])],
    [T.N_SHORE, shore(0)], [T.N_SHORE + 1, shore(1)], [T.N_SHORE + 2, shore(2)], [T.N_SHORE + 3, shore(3)],
    [T.N_VEND, vending(0)], [T.N_VEND + 1, vending(1)], [T.N_VEND + 2, vending(2)], [T.N_VENDSIDE, slab(IRON, 2, IRON[2])],
    [T.N_BIN, bin(false)], [T.N_BINTOP, bin(true)], [T.N_BEER, beer(false)], [T.N_BEERTOP, beer(true)], [T.N_BOX, powerbox(false)], [T.N_BOXTOP, powerbox(true)],
    [T.N_JAMB, lineWall(IRON, 1, null, 0, 7411, 32)], [T.N_HEAD, slab(LACK, 1, LACK[2])],
  ]);
  CAR_PARTS.forEach((k, i) => {
    list[T.N_CAR + i] = car(k, WINE, 0xc8b8c0);
    list[T.N_COP + i] = car(k, COP, 0xc4ccd8);
    list[T.N_CAB_Y + i] = car(k, YELLOW, null);
    list[T.N_CAR_G + i] = car(k, SLATE, null);
  });
}
