// Turmsturm, Etage 6: die Kulisse des Forums – Türen, Kloschüsseln und Händetrockner, Fahnen und das Modell des Turms,
// alles für Küche und Cafeteria, Jukebox und Fernseher, Flipchart und Projektor, und was hinter einer Bühne steht.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { mulberry32 } from '../core/util';
import { write } from './tiles/turm';

const OUT = hex('#07080c');
const WHITE = ramp('#4a545b', '#7b868d', '#a7b1b7', '#c8d0d4', '#e2e7e9', '#f6f9f9');
const INOX = ramp('#1c2126', '#363f47', '#58636d', '#7f8b96', '#a8b4bd', '#d2dbe1');
const BLACK = ramp('#0b0c0f', '#16181d', '#23262d', '#363b44', '#545b67');
const BRASS = ramp('#4a3412', '#7a5a22', '#a98538', '#d6b45c', '#f4dfa0');
const WALNUT = ramp('#1e110a', '#38200f', '#573320', '#774a2e', '#9a6843');
const TURQ = ramp('#0b2f33', '#155055', '#24777a', '#3fa09d', '#86cfc7');
const PEACH = ramp('#6b3626', '#9c5740', '#cb7d61', '#e6a68a', '#f6cdb8');
const BURG = ramp('#23080e', '#430f1a', '#681b2a', '#8f2c3e', '#b84a5a');
const ORANGE = ramp('#5e260a', '#94420f', '#c9671e', '#ee9442');
const MUST = ramp('#4c390c', '#83641a', '#b8922c', '#e2c052');
const YELLOW = ramp('#7a5c08', '#b88c10', '#e8bc22', '#ffe06a');
const LEAF = ramp('#0a2012', '#12381c', '#1c5428', '#2b7436', '#469a48', '#74bd62');
const PAPER = hex('#e9e4d4');
const RED = hex('#a82a30');

const frame = (p: Pix, x: number, y: number, w: number, h: number, hi: Col, lo: Col): void => {
  p.rect(x, y, w, 1, hi);
  p.rect(x, y, 1, h, hi);
  p.rect(x, y + h - 1, w, 1, lo);
  p.rect(x + w - 1, y, 1, h, lo);
};

// ---------------------------------------------------------------- Türen (32 × 36, Band links)

/** Weiß lackiert, unten ein Trittblech, oben ein Lüftungsgitter. */
function whiteDoor(): Pix {
  const p = new Pix(32, 36);
  p.rect(0, 0, 32, 36, WHITE[3]);
  frame(p, 0, 0, 32, 36, WHITE[5], WHITE[1]);
  frame(p, 4, 3, 24, 23, WHITE[2], WHITE[4]);
  for (const y of [28, 30, 32]) p.rect(3, y, 26, 1, INOX[4]);
  p.rect(3, 27, 26, 7, INOX[3]);
  p.rect(3, 27, 26, 1, INOX[5]);
  p.rect(9, 7, 13, 1, TURQ[2]);
  p.rect(9, 9, 13, 1, TURQ[3]);
  p.rect(25, 16, 4, 6, INOX[3]);
  p.rect(25, 16, 4, 1, INOX[5]);
  p.rect(24, 18, 3, 1, INOX[1]);
  p.rect(0, 35, 32, 1, OUT);
  return p;
}

/** Schwingtür der Küche: Edelstahl mit Bullauge, unten zerkratzt von zehn Jahren Servierwagen. */
function kitchenDoor(): Pix {
  const p = new Pix(32, 36);
  const rng = mulberry32(8101);
  for (let y = 0; y < 36; y++) {
    let c = 3;
    for (let x = 0; x < 32; x++) {
      if (rng() < 0.12) c = 2 + Math.floor(rng() * 2.2);
      p.set(x, y, INOX[c]);
    }
  }
  frame(p, 0, 0, 32, 36, INOX[5], INOX[0]);
  p.disc(16, 11, 7.5, 7.5, INOX[1]);
  p.disc(16, 11, 6.4, 6.4, INOX[5]);
  p.disc(16, 11, 5.4, 5.4, emi('#e8c98c'));
  p.disc(16, 12.5, 4.4, 3.4, emi('#c99a58'));
  p.line(13, 13, 18, 8, emi('#fff6dc'));
  p.rect(2, 21, 28, 13, INOX[2]);
  p.rect(2, 21, 28, 1, INOX[5]);
  for (let k = 0; k < 12; k++) p.line(4 + rng() * 22, 23 + rng() * 9, 4 + rng() * 22, 23 + rng() * 9, INOX[rng() < 0.5 ? 1 : 3]);
  p.rect(0, 35, 32, 1, OUT);
  return p;
}

/** Glas in gebürstetem Aluminium, mit senkrechter Griffstange. */
function aluDoor(): Pix {
  const p = new Pix(32, 36);
  p.rect(0, 0, 32, 36, INOX[4]);
  frame(p, 0, 0, 32, 36, INOX[5], INOX[1]);
  const G = ['#2b4a52', '#3d646c', '#5b8a90', '#a6d0d2'].map((c) => emi(c));
  p.rect(4, 3, 24, 28, INOX[1]);
  for (let y = 4; y < 30; y++) for (let x = 5; x < 27; x++) p.set(x, y, G[(x + y) % 17 < 3 ? 2 : (x * 2 + y) % 13 === 0 ? 0 : 1]);
  for (let k = 0; k < 14; k++) p.set(7 + k, 22 - k, G[3]);
  p.rect(5, 12, 22, 1, WHITE[4]);
  p.rect(5, 14, 22, 1, WHITE[3]);
  p.rect(23, 8, 2, 16, INOX[5]);
  p.rect(25, 8, 1, 16, INOX[0]);
  p.rect(0, 35, 32, 1, OUT);
  return p;
}

/** Saaltür: gestepptes Kunstleder mit Messingnägeln – sie schluckt den Schall. */
function hallDoor(): Pix {
  const p = new Pix(32, 36);
  p.rect(0, 0, 32, 36, WALNUT[2]);
  frame(p, 0, 0, 32, 36, WALNUT[4], WALNUT[0]);
  p.rect(3, 3, 26, 30, BURG[2]);
  for (let y = 3; y < 33; y++) {
    for (let x = 3; x < 29; x++) {
      const a = (x + y) % 9,
        b = (x - y + 90) % 9;
      if (a === 0 || b === 0) p.set(x, y, BURG[1]);
      else if (a === 1 || b === 1) p.set(x, y, BURG[3]);
      if (a === 0 && b === 0) p.set(x, y, BRASS[4]);
    }
  }
  frame(p, 3, 3, 26, 30, BRASS[2], BRASS[1]);
  p.rect(23, 13, 3, 11, BRASS[2]);
  p.rect(23, 13, 1, 11, BRASS[4]);
  p.rect(0, 35, 32, 1, OUT);
  return p;
}

/** Scheibe im Aluminiumrahmen (siehe twscheibe) */
function pane(): Pix {
  const p = new Pix(32, 24);
  p.rect(0, 0, 1, 24, INOX[4]);
  p.rect(31, 0, 1, 24, INOX[1]);
  p.rect(0, 23, 32, 1, INOX[5]);
  const G = hex('#9cc4c8');
  for (const [x0, l] of [
    [4, 12],
    [7, 9],
    [21, 9],
  ]) for (let k = 0; k < l; k++) if (k % 3 !== 2) p.set(x0 + k, 19 - k, G);
  return p;
}

// ---------------------------------------------------------------- Waschräume

/** Kloschüssel von vorn, der Deckel steht offen. */
function toilet(): Pix {
  const p = new Pix(18, 22);
  p.rect(3, 1, 12, 9, WHITE[3]);
  p.rect(4, 2, 10, 7, WHITE[4]);
  p.rect(3, 1, 12, 1, WHITE[5]);
  p.disc(9, 12, 7.5, 3.6, WHITE[4]);
  p.disc(9, 12, 6, 2.6, WHITE[1]);
  p.disc(9, 12.8, 4.4, 1.5, TURQ[3]);
  p.rect(3, 13, 12, 3, WHITE[4]);
  p.rect(3, 13, 2, 3, WHITE[5]);
  p.rect(5, 16, 8, 3, WHITE[3]);
  p.rect(4, 19, 10, 2, WHITE[2]);
  p.outline(OUT);
  return p;
}

function urinal(): Pix {
  const p = new Pix(16, 24);
  p.rect(7, 0, 2, 4, INOX[4]);
  p.rect(6, 2, 4, 2, INOX[5]);
  p.rect(2, 4, 12, 17, WHITE[4]);
  p.rect(2, 4, 1, 17, WHITE[5]);
  p.rect(13, 4, 1, 17, WHITE[2]);
  p.disc(8, 11, 4.2, 5.6, WHITE[1]);
  p.disc(8, 12, 3.4, 5, WHITE[2]);
  p.rect(1, 16, 14, 5, WHITE[4]);
  p.rect(1, 16, 14, 1, WHITE[5]);
  p.rect(5, 17, 6, 1, WHITE[1]);
  p.rect(4, 21, 8, 2, WHITE[2]);
  p.outline(OUT);
  return p;
}

/** Händetrockner: er braucht dreimal so lange wie versprochen. */
function dryer(): Pix {
  const p = new Pix(14, 14);
  p.rect(1, 1, 12, 9, INOX[4]);
  p.rect(1, 1, 12, 1, INOX[5]);
  p.rect(1, 9, 12, 1, INOX[1]);
  p.disc(7, 5, 2.6, 2.6, INOX[2]);
  p.disc(7, 5, 1.7, 1.7, INOX[5]);
  p.rect(5, 10, 4, 3, INOX[2]);
  p.set(11, 3, emi('#ff5040'));
  p.outline(OUT);
  return p;
}

function towels(): Pix {
  const p = new Pix(12, 18);
  p.rect(1, 1, 10, 11, WHITE[3]);
  p.rect(1, 1, 10, 1, WHITE[5]);
  p.rect(2, 3, 2, 7, TURQ[3]);
  p.rect(3, 12, 6, 4, WHITE[5]);
  p.line(3, 16, 8, 15, WHITE[2]);
  p.outline(OUT);
  return p;
}

/** Aufsteller: Vorsicht, nass. */
function wetSign(): Pix {
  const p = new Pix(16, 22);
  p.tri(8, -3, 0, 21, 15, 21, YELLOW[2]);
  p.rect(5, 1, 6, 3, YELLOW[2]);
  p.rect(5, 1, 1, 18, YELLOW[3]);
  p.rect(4, 0, 8, 1, YELLOW[3]);
  // der Mann, der rutscht
  p.disc(8, 8, 1.4, 1.4, OUT);
  p.line(8, 9, 6, 13, OUT);
  p.line(6, 13, 10, 15, OUT);
  p.line(7, 11, 11, 10, OUT);
  p.line(6, 13, 4, 16, OUT);
  p.rect(3, 18, 10, 1, YELLOW[0]);
  p.outline(OUT);
  return p;
}

function puddle(): Pix {
  const p = new Pix(32, 24);
  for (const [x, y, a, b] of [
    [14, 12, 11, 7],
    [22, 14, 7, 5],
    [8, 8, 5, 3],
  ]) p.disc(x, y, a, b, hex('#6f929c'));
  for (const [x, y, a, b] of [
    [15, 11, 8, 4],
    [23, 14, 4, 2.4],
  ]) p.disc(x, y, a, b, hex('#a9cbd3'));
  p.line(9, 11, 15, 8, hex('#eefaff'));
  p.line(20, 13, 24, 11, hex('#eefaff'));
  return p;
}

function mopBucket(): Pix {
  const p = new Pix(24, 40);
  p.line(17, 1, 11, 27, WALNUT[4]);
  p.line(18, 1, 12, 27, WALNUT[3]);
  p.rect(4, 24, 15, 10, YELLOW[2]);
  p.rect(4, 24, 15, 2, YELLOW[3]);
  p.rect(16, 26, 3, 8, YELLOW[1]);
  p.rect(9, 21, 8, 4, INOX[2]);
  p.rect(9, 21, 8, 1, INOX[4]);
  for (let k = 0; k < 6; k++) p.rect(9 + k, 25, 1, 3 + (k & 1) * 2, WHITE[3 + (k & 1)]);
  p.disc(6, 36, 1.8, 1.8, BLACK[2]);
  p.disc(16, 36, 1.8, 1.8, BLACK[2]);
  p.outline(OUT);
  return p;
}

/** Piktogramm neben der Tür. f: Damen, sonst Herren. */
function pictogram(f: boolean): Pix {
  const p = new Pix(14, 16);
  p.rect(0, 0, 14, 16, TURQ[1]);
  frame(p, 0, 0, 14, 16, INOX[5], INOX[2]);
  p.disc(7, 4, 1.7, 1.7, WHITE[5]);
  if (f) {
    p.tri(7, 5, 3, 12, 10, 12, WHITE[5]);
    p.rect(5, 12, 1, 2, WHITE[5]);
    p.rect(8, 12, 1, 2, WHITE[5]);
  } else {
    p.rect(5, 6, 4, 5, WHITE[5]);
    p.rect(4, 6, 1, 4, WHITE[5]);
    p.rect(9, 6, 1, 4, WHITE[5]);
    p.rect(5, 11, 1, 3, WHITE[5]);
    p.rect(8, 11, 1, 3, WHITE[5]);
  }
  return p;
}

// ---------------------------------------------------------------- Lobby

/** Fahne an einer Messingstange. */
function flag(k: number): Pix {
  const p = new Pix(24, 60);
  const C = [
    [TURQ[2], TURQ[3], WHITE[4]],
    [BURG[2], BURG[3], BRASS[3]],
    [hex('#c8c2ae'), PAPER, TURQ[2]],
  ][k];
  p.rect(5, 2, 2, 55, BRASS[2]);
  p.rect(5, 2, 1, 55, BRASS[4]);
  p.ball(6, 2, 2, 2, BRASS);
  for (let y = 0; y < 34; y++) {
    for (let x = 0; x < 14 - Math.max(0, y - 24) * 0.5; x++) {
      const f = Math.sin(x * 0.7 + y * 0.12);
      p.set(8 + x, 5 + y + x * 0.35, f > 0.1 ? C[1] : C[0]);
    }
  }
  p.disc(14, 20, 3.4, 3.4, C[2]);
  p.disc(14, 20, 1.6, 1.6, C[0]);
  p.disc(6, 57, 4.5, 2, BRASS[1]);
  p.disc(6, 56, 3.6, 1.4, BRASS[3]);
  p.outline(OUT);
  return p;
}

/** Zwei Messingpfosten, dazwischen die Kordel. */
function rope(): Pix {
  const p = new Pix(36, 26);
  for (const x of [3, 31]) {
    p.rect(x, 4, 2, 19, BRASS[2]);
    p.rect(x, 4, 1, 19, BRASS[4]);
    p.ball(x + 1, 3, 2, 2, BRASS);
    p.disc(x + 1, 23, 3, 1.4, BRASS[2]);
  }
  for (let x = 5; x < 31; x++) {
    const y = 7 + Math.sin(((x - 5) / 26) * Math.PI) * 6;
    p.rect(x, y, 1, 2, BURG[(x >> 1) & 1 ? 3 : 4]);
  }
  p.outline(OUT);
  return p;
}

/** Modell des Turms unter Glas: das Haus, in dem man steht – an der sechsten Etage brennt ein Licht. */
function model(): Pix {
  const p = new Pix(30, 44);
  p.rect(2, 38, 26, 5, WALNUT[2]);
  p.rect(2, 38, 26, 1, WALNUT[4]);
  p.rect(4, 35, 22, 3, LEAF[2]);
  for (const x of [5, 8, 21, 24]) p.disc(x, 35, 1.6, 1.6, LEAF[4]);
  for (let y = 7; y < 36; y++) {
    for (let x = 0; x < 12; x++) {
      const win = y % 2 === 0;
      p.set(9 + x, y, win ? (x % 3 === 0 ? BLACK[3] : x < 5 ? TURQ[3] : TURQ[1]) : x < 5 ? WHITE[4] : WHITE[2]);
    }
  }
  p.rect(11, 3, 8, 4, WHITE[3]);
  p.rect(14, 0, 1, 4, INOX[4]);
  p.set(14, 0, emi('#ff4030'));
  p.rect(9, 28, 12, 1, emi('#ffd27a'));
  p.rect(10, 33, 10, 3, emi('#c98f3c'));
  // die Haube
  p.rect(1, 1, 1, 37, hex('#bfe0e4'));
  p.rect(28, 1, 1, 37, hex('#7ea4aa'));
  for (let k = 0; k < 8; k++) p.set(4 + (k >> 1), 14 - k, hex('#eefaff'));
  return p;
}

/** Münztelefon unter einer Haube aus Acryl. */
function payphone(): Pix {
  const p = new Pix(18, 28);
  p.rect(0, 0, 18, 27, TURQ[1]);
  frame(p, 0, 0, 18, 27, INOX[5], INOX[1]);
  p.rect(3, 4, 12, 19, INOX[2]);
  frame(p, 3, 4, 12, 19, INOX[4], INOX[0]);
  p.rect(9, 6, 5, 2, emi('#7ee6a0'));
  for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) p.set(9 + x * 2, 10 + y * 2, WHITE[5]);
  p.rect(4, 6, 3, 13, BLACK[1]);
  p.rect(4, 6, 3, 3, BLACK[3]);
  p.rect(4, 16, 3, 3, BLACK[3]);
  p.line(5, 19, 8, 24, BLACK[4]);
  p.rect(9, 19, 4, 2, BLACK[0]);
  p.rect(1, 1, 16, 2, emi('#8fd8ea'));
  p.outline(OUT);
  return p;
}

/** Wegweiser: weiße Schrift auf Schwarz, jede Zeile mit Pfeil. */
function directory(): Pix {
  const rows = ['< WC', '^ KANTINE', '> TAGUNG', '> SAAL'];
  const p = new Pix(64, 44);
  p.rect(0, 0, 64, 44, BLACK[1]);
  frame(p, 0, 0, 64, 44, BRASS[4], BRASS[1]);
  p.rect(2, 2, 60, 1, BRASS[2]);
  rows.forEach((r, i) => {
    const y = 5 + i * 10;
    const a = r[0];
    const X = 6;
    if (a === '<') p.tri(X, y + 3, X + 4, y, X + 4, y + 6, BRASS[4]);
    else if (a === '>') p.tri(X + 4, y + 3, X, y, X, y + 6, BRASS[4]);
    else p.tri(X + 2, y, X - 1, y + 5, X + 5, y + 5, BRASS[4]);
    write(p, r.slice(2), 14, y, WHITE[5]);
  });
  return p;
}

/** Aufsteller am Eingang: WILLKOMMEN. */
function easel(): Pix {
  const p = new Pix(34, 46);
  p.line(6, 30, 2, 45, WALNUT[3]);
  p.line(27, 30, 31, 45, WALNUT[3]);
  p.line(16, 28, 16, 44, WALNUT[1]);
  p.rect(1, 2, 32, 30, WALNUT[3]);
  p.rect(2, 3, 30, 28, BLACK[1]);
  p.rect(1, 2, 32, 1, WALNUT[4]);
  write(p, 'HEUTE', 2, 6, BRASS[4]);
  p.rect(5, 15, 24, 1, BRASS[2]);
  write(p, 'SAAL', 5, 18, WHITE[5]);
  p.rect(6, 27, 14, 1, WHITE[2]);
  p.outline(OUT);
  return p;
}

/** Banner von der hohen Decke: das Zeichen der Firma, darunter Streifen im Geschmack der Zeit. */
function banner(k: number): Pix {
  const p = new Pix(28, 80);
  const [A, B, C] = k ? [TURQ, PEACH, BRASS] : [BURG, BRASS, TURQ];
  p.rect(0, 0, 28, 2, BRASS[3]);
  for (let y = 2; y < 74; y++) for (let x = 1; x < 27; x++) p.set(x, y, Math.sin(x * 0.55 + 1) > 0.55 ? A[3] : Math.sin(x * 0.55 + 1) < -0.6 ? A[1] : A[2]);
  p.disc(14, 18, 8.5, 8.5, B[3]);
  p.disc(14, 18, 6, 6, A[1]);
  p.disc(17, 15, 4.4, 4.4, B[4] ?? B[3]);
  for (let i = 0; i < 4; i++) p.rect(4 + i * 2, 38 + i * 6, 20 - i * 4, 3, i & 1 ? C[3] : B[3]);
  for (let x = 1; x < 27; x++) p.rect(x, 74, 1, 1 + (x % 4 === 0 ? 4 : x % 2 === 0 ? 3 : 2), B[3]);
  return p;
}

/** Hängende Ranken über dem Beckenrand. */
function vine(seed: number): Pix {
  const p = new Pix(40, 44);
  const rng = mulberry32(seed);
  for (let k = 0; k < 11; k++) {
    let x = 3 + k * 3.4,
      y = 0;
    const len = 14 + rng() * 28;
    while (y < len) {
      p.set(x, y, LEAF[1]);
      if (rng() < 0.6) {
        const d = rng() < 0.5 ? -1 : 1;
        p.rect(x + d, y, 2, 1, LEAF[3 + Math.floor(rng() * 3)]);
        p.set(x + d * 2, y + 1, LEAF[2]);
      }
      x += (rng() - 0.5) * 0.9;
      y++;
    }
  }
  return p;
}

/** Seerosen: Blätter flach auf dem Wasser, eine Blüte. */
function lily(): Pix {
  const p = new Pix(32, 32);
  for (const [x, y, r] of [
    [9, 10, 6],
    [22, 8, 5],
    [18, 22, 7],
    [6, 24, 4],
  ]) {
    p.disc(x, y, r, r, LEAF[2]);
    p.disc(x, y, r - 1.2, r - 1.2, LEAF[4]);
    p.tri(x, y, x + r + 1, y - 2, x + r + 1, y + 2, LEAF[2]);
    p.line(x, y, x - r + 2, y, LEAF[5]);
    for (let a = -2; a < 3; a++) for (let q = 0; q < r + 2; q++) if (Math.abs(a) <= q * 0.35) p.erase(x + q, y + a);
  }
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * 6.283;
    p.disc(10 + Math.cos(a) * 2.4, 9 + Math.sin(a) * 2.4, 1.4, 1.4, k & 1 ? PEACH[4] : hex('#ffe9ee'));
  }
  p.disc(10, 9, 1.4, 1.4, YELLOW[3]);
  return p;
}

/** Hoher Strauß in einer Vase. */
function bouquet(): Pix {
  const p = new Pix(26, 34);
  const rng = mulberry32(8301);
  for (let k = 0; k < 16; k++) {
    const x = 3 + rng() * 20,
      y = 2 + rng() * 15;
    p.line(13, 22, x, y, LEAF[2 + (k & 1)]);
    if (k & 1) p.disc(x, y, 2.3, 2.3, [PEACH[3], hex('#f4e6ea'), BURG[4], ORANGE[3]][k % 4]);
    p.set(x, y, k & 1 ? YELLOW[3] : LEAF[5]);
  }
  p.rect(9, 22, 8, 10, TURQ[2]);
  p.rect(9, 22, 2, 10, TURQ[4]);
  p.rect(15, 22, 2, 10, TURQ[1]);
  p.rect(10, 21, 6, 1, TURQ[4]);
  p.outline(OUT);
  return p;
}

/** Kronleuchter aus Messingringen und Glaskugeln, zwei Meter breit. */
function chandelier(): Pix {
  const p = new Pix(72, 52);
  p.rect(35, 0, 2, 20, BRASS[2]);
  for (const [y, r] of [
    [18, 14],
    [32, 32],
  ]) {
    p.line(36, y - 14, 36 - r, y, BRASS[1]);
    p.line(36, y - 14, 36 + r, y, BRASS[1]);
    for (let a = 0; a < 80; a++) {
      const t = (a / 80) * 6.283;
      p.rect(36 + Math.cos(t) * r, y + Math.sin(t) * r * 0.2, 2, 2, Math.sin(t) > 0 ? BRASS[4] : BRASS[2]);
    }
    const n = r > 20 ? 9 : 5;
    for (let i = 0; i < n; i++) {
      const x = 36 + (i - (n - 1) / 2) * ((r * 2) / (n - 1)),
        h = y + Math.sqrt(Math.max(0, 1 - ((x - 36) / r) ** 2)) * r * 0.2 + 3;
      p.disc(x, h + 2, 3.4, 3.4, emi('#d8a24e'));
      p.disc(x, h + 2, 2.6, 2.6, emi('#ffe0a0'));
      p.disc(x - 0.5, h + 1.5, 1.3, 1.3, emi('#fffbe8'));
    }
  }
  return p;
}

// ---------------------------------------------------------------- Cafeteria und Küche

/** Leuchttafel über der Ausgabe. */
function menu(): Pix {
  const p = new Pix(116, 30);
  p.rect(0, 0, 116, 30, INOX[2]);
  frame(p, 0, 0, 116, 30, INOX[5], INOX[0]);
  const col = [emi('#fff2cf'), emi('#e8d2a0')];
  for (let k = 0; k < 3; k++) {
    const x = 3 + k * 37;
    p.rect(x, 3, 36, 24, col[0]);
    p.rect(x, 25, 36, 2, col[1]);
    write(p, ['SUPPE', 'BURGER', 'KUCHEN'][k], x + (k ? 0 : 3), 5, emi(['#1c6a68', '#a83a20', '#8a3a5a'][k]));
    for (let i = 0; i < 2; i++) {
      p.rect(x + 3, 16 + i * 4, 17 - i * 4, 1, emi('#8a7a5a'));
      p.rect(x + 27, 16 + i * 4, 6, 1, emi('#c0392b'));
    }
  }
  return p;
}

/** Leuchtschrift in zwei Farben; `on` = ein Buchstabe flackert. */
function neon(text: string, c: string, hot: string, dead = -1): Pix {
  const raw = new Pix(text.length * 6 + 2, 9);
  write(raw, text, 1, 1, 0xffffff);
  const p = new Pix(raw.w * 2 + 8, 26);
  for (let y = 0; y < raw.h; y++) {
    for (let x = 0; x < raw.w; x++) {
      if (!raw.has(x, y)) continue;
      const off = Math.floor((x - 1) / 6) === dead;
      p.rect(4 + x * 2, 4 + y * 2, 2, 2, off ? BLACK[4] : emi(c));
      if (!off) p.set(4 + x * 2, 4 + y * 2, emi(hot));
    }
  }
  p.rect(4, 23, p.w - 8, 1, emi(c));
  p.rect(10, 25, p.w - 20, 1, emi(hot));
  return p;
}

function trays(): Pix {
  const p = new Pix(20, 14);
  for (let k = 0; k < 5; k++) {
    p.rect(1 + (k & 1), 11 - k * 2, 17, 2, [BURG[3], TURQ[2], BURG[3], ORANGE[2], BURG[3]][k]);
    p.rect(1 + (k & 1), 11 - k * 2, 17, 1, [BURG[4], TURQ[4], BURG[4], ORANGE[3], BURG[4]][k]);
  }
  p.outline(OUT);
  return p;
}

function register(): Pix {
  const p = new Pix(20, 20);
  p.rect(1, 10, 18, 9, hex('#b9ad92'));
  p.rect(1, 10, 18, 1, hex('#d8cdb2'));
  p.rect(1, 15, 18, 1, hex('#6a604c'));
  p.rect(8, 17, 4, 1, BLACK[1]);
  p.rect(4, 5, 14, 5, hex('#9d9178'));
  for (let y = 6; y < 10; y += 2) for (let x = 6; x < 17; x += 2) p.set(x, y, x > 13 ? RED : WHITE[5]);
  p.rect(6, 0, 11, 4, BLACK[1]);
  p.rect(7, 1, 9, 2, emi('#2fe08a'));
  p.rect(2, 3, 3, 7, PAPER);
  p.outline(OUT);
  return p;
}

/** Hustenschutz: gebogenes Glas auf Bügeln – hindurch sieht man die Wannen. */
function sneeze(): Pix {
  const p = new Pix(32, 16);
  p.rect(0, 0, 32, 1, INOX[3]);
  p.rect(0, 1, 32, 1, INOX[1]);
  p.rect(0, 1, 1, 15, INOX[2]);
  p.rect(3, 2, 26, 1, emi('#c97a3a'));
  const G = hex('#5f8288');
  for (const x0 of [5, 9, 22]) for (let k = 0; k < 8; k++) if (k % 3 !== 2) p.set(x0 + k, 14 - k, G);
  return p;
}

function pot(k: number): Pix {
  const p = new Pix(22, 18);
  const R = k ? ramp('#4a1410', '#8a2c20', '#c04a34', '#e0785c') : [INOX[1], INOX[3], INOX[4], INOX[5]];
  p.rect(3, 6, 16, 10, R[1]);
  p.rect(3, 6, 5, 10, R[2]);
  p.rect(4, 6, 1, 10, R[3]);
  p.rect(16, 6, 3, 10, R[0]);
  p.rect(2, 5, 18, 2, R[3]);
  p.rect(0, 8, 3, 2, BLACK[2]);
  p.rect(19, 8, 3, 2, BLACK[2]);
  if (k) p.line(12, 5, 19, 0, WALNUT[4]);
  else {
    p.rect(3, 3, 16, 2, R[2]);
    p.rect(9, 1, 4, 2, BLACK[2]);
  }
  p.outline(OUT);
  return p;
}

/** Schalenstuhl aus Kunststoff auf Stahlrohr. */
function cafeChair(C: Col[]): Pix {
  const p = new Pix(18, 26);
  p.rect(2, 1, 14, 10, C[2]);
  p.rect(2, 1, 14, 1, C[4]);
  p.rect(3, 2, 1, 8, C[4]);
  p.rect(14, 2, 2, 9, C[1]);
  p.rect(6, 4, 6, 1, C[1]);
  p.rect(3, 11, 2, 3, INOX[3]);
  p.rect(13, 11, 2, 3, INOX[3]);
  p.rect(1, 14, 16, 3, C[3]);
  p.rect(1, 14, 16, 1, C[4]);
  p.rect(1, 16, 16, 1, C[0]);
  p.line(3, 17, 1, 25, INOX[4]);
  p.line(14, 17, 16, 25, INOX[4]);
  p.line(6, 17, 6, 23, INOX[2]);
  p.line(11, 17, 11, 23, INOX[2]);
  p.outline(OUT);
  return p;
}

function condiments(): Pix {
  const p = new Pix(14, 14);
  p.rect(2, 4, 3, 9, hex('#c02c20'));
  p.rect(3, 1, 1, 3, hex('#e8e2d2'));
  p.rect(6, 5, 3, 8, YELLOW[2]);
  p.rect(7, 2, 1, 3, YELLOW[3]);
  p.rect(10, 8, 3, 5, WHITE[5]);
  p.rect(10, 7, 3, 1, INOX[3]);
  p.outline(OUT);
  return p;
}

/** Saftspender: Orange, Kirsche – der Rührer dreht sich noch. */
function juice(k: number): Pix {
  const p = new Pix(24, 28);
  p.rect(1, 17, 22, 9, INOX[3]);
  p.rect(1, 17, 22, 1, INOX[5]);
  for (const [x, a, b] of [
    [2, '#ff9a24', '#ffc860'],
    [13, '#c8283c', '#f0607a'],
  ] as [number, string, string][]) {
    p.rect(x, 2, 9, 15, hex('#cfe6ea'));
    p.rect(x + 1, 5, 7, 12, emi(a));
    p.rect(x + 1, 5, 7, 1, emi(b));
    p.rect(x + (k ? 2 : 5), 8, 2, 6, emi(b));
    p.rect(x, 1, 9, 1, INOX[4]);
    p.rect(x + 3, 20, 3, 3, BLACK[2]);
  }
  p.outline(OUT);
  return p;
}

/** Mülleimer mit Klappe: DANKE. */
function trash(): Pix {
  const p = new Pix(20, 30);
  p.rect(2, 5, 16, 24, WALNUT[3]);
  p.rect(2, 5, 2, 24, WALNUT[4]);
  p.rect(15, 5, 3, 24, WALNUT[1]);
  p.rect(1, 2, 18, 4, BLACK[3]);
  p.rect(1, 2, 18, 1, BLACK[4]);
  p.rect(5, 8, 10, 7, BLACK[1]);
  p.rect(5, 8, 10, 1, INOX[3]);
  p.rect(6, 18, 8, 5, PAPER);
  p.rect(7, 20, 6, 1, RED);
  p.outline(OUT);
  return p;
}

function hood(): Pix {
  const p = new Pix(96, 26);
  p.rect(38, 0, 20, 10, INOX[2]);
  p.rect(38, 0, 4, 10, INOX[4]);
  for (let y = 0; y < 14; y++) {
    const d = Math.max(0, 14 - y * 1.6);
    p.rect(d, 10 + y, 96 - d * 2, 1, INOX[y < 1 ? 5 : y > 10 ? 2 : 3 + (y & 1)]);
  }
  p.rect(0, 23, 96, 2, INOX[5]);
  p.rect(0, 25, 96, 1, INOX[0]);
  for (let x = 12; x < 90; x += 18) p.rect(x, 24, 10, 1, emi('#ffe8b8'));
  return p;
}

function crates(): Pix {
  const p = new Pix(30, 30);
  const box = (x: number, y: number, C: Col[], fill: Col[]): void => {
    p.rect(x, y, 16, 11, C[1]);
    p.rect(x, y, 16, 2, C[2]);
    for (let i = 0; i < 5; i++) p.disc(x + 2 + i * 3, y, 1.8, 1.8, fill[i % fill.length]);
    p.rect(x, y + 1, 16, 1, C[2]);
    for (let i = 2; i < 14; i += 3) p.rect(x + i, y + 5, 2, 3, C[0]);
    p.rect(x, y + 10, 16, 1, C[0]);
  };
  box(2, 18, WALNUT.slice(1), [LEAF[4], LEAF[5], LEAF[3]]);
  box(13, 18, [TURQ[0], TURQ[2], TURQ[3]], [hex('#c8362a'), hex('#e0604a')]);
  box(7, 6, WALNUT.slice(1), [ORANGE[3], YELLOW[2], ORANGE[2]]);
  p.outline(OUT);
  return p;
}

/** Am Haken im Kühlraum: ein halbes Schwein oder ein paar Würste. */
function meat(k: number): Pix {
  const p = new Pix(20, 48);
  p.rect(9, 0, 2, 7, INOX[4]);
  p.line(10, 7, 13, 9, INOX[5]);
  if (k) {
    for (const [x, y, l] of [
      [4, 10, 22],
      [9, 9, 28],
      [14, 10, 18],
    ]) {
      p.rect(x, y, 3, l, hex('#7c2a22'));
      p.rect(x, y, 1, l, hex('#b45a48'));
      for (let j = 6; j < l; j += 7) p.rect(x, y + j, 3, 1, hex('#e8d8b8'));
    }
  } else {
    p.disc(10, 18, 5, 9, hex('#c0705e'));
    p.disc(10, 31, 7, 12, hex('#b05848'));
    p.disc(8, 30, 4, 10, hex('#d89a88'));
    for (let y = 22; y < 40; y += 3) p.line(9, y, 15, y + 1, hex('#ecd8c4'));
    p.disc(10, 9, 2, 2, hex('#e8d8c4'));
  }
  p.outline(OUT);
  return p;
}

function knives(): Pix {
  const p = new Pix(28, 16);
  p.rect(0, 0, 28, 3, WALNUT[2]);
  p.rect(0, 0, 28, 1, WALNUT[4]);
  [9, 11, 7, 10, 6].forEach((l, i) => {
    const x = 3 + i * 5;
    p.rect(x, 1, 2, 4, BLACK[1]);
    p.rect(x, 5, 2, l - 2, INOX[5]);
    p.rect(x + 1, 5, 1, l - 2, INOX[3]);
  });
  return p;
}

// ---------------------------------------------------------------- Aufenthaltsraum

function jukebox(k: number): Pix {
  const p = new Pix(30, 44);
  const A = k ? '#ff6ab0' : '#ff9a3a',
    B = k ? '#4adfe0' : '#c060ff';
  p.disc(15, 15, 14, 14, WALNUT[2]);
  p.rect(1, 15, 28, 27, WALNUT[2]);
  p.disc(15, 15, 12.5, 12.5, emi(A));
  p.disc(15, 15, 10.6, 10.6, WALNUT[1]);
  p.rect(2, 15, 2, 26, emi(A));
  p.rect(26, 15, 2, 26, emi(A));
  p.rect(5, 15, 20, 26, WALNUT[1]);
  p.disc(15, 14, 9, 9, emi(B));
  p.disc(15, 14, 7.6, 7.6, BLACK[1]);
  p.disc(15, 15, 5.4, 5.4, BLACK[3]);
  p.disc(15, 15, 1.8, 1.8, RED);
  p.rect(6, 22, 18, 5, emi('#fff0c8'));
  for (let x = 7; x < 23; x += 4) p.rect(x, 23, 3, 1, RED);
  for (let x = 7; x < 23; x += 4) p.rect(x, 25, 3, 1, BLACK[3]);
  for (let y = 29; y < 40; y += 2) p.rect(7, y, 16, 1, BRASS[y % 4 === 1 ? 3 : 2]);
  p.rect(14, 28, 2, 13, emi(B));
  p.rect(1, 42, 28, 1, BRASS[3]);
  p.outline(OUT);
  return p;
}

/** Röhrenfernseher auf Beinen: ein Spiel läuft noch. */
function tv(k: number): Pix {
  const p = new Pix(32, 32);
  p.line(13, 0, 16, 5, INOX[4]);
  p.line(22, 0, 17, 5, INOX[4]);
  p.rect(1, 5, 30, 20, WALNUT[3]);
  p.rect(1, 5, 30, 1, WALNUT[4]);
  p.rect(3, 7, 20, 16, BLACK[0]);
  p.rect(4, 8, 18, 14, emi('#2f8a44'));
  p.rect(4, 8, 18, 3, emi('#8ab8d8'));
  p.rect(4, 15, 18, 1, emi('#cfeecb'));
  p.rect(12, 11, 1, 11, emi('#cfeecb'));
  p.rect(k ? 7 : 9, 13, 2, 3, emi('#ffffff'));
  p.rect(k ? 16 : 14, 17, 2, 3, emi('#ff5a4a'));
  p.set(k ? 11 : 13, 18, emi('#ffe06a'));
  p.disc(27, 10, 2, 2, INOX[4]);
  p.disc(27, 16, 2, 2, INOX[4]);
  for (let y = 19; y < 24; y += 2) p.rect(25, y, 5, 1, WALNUT[1]);
  p.line(5, 25, 3, 31, WALNUT[2]);
  p.line(26, 25, 28, 31, WALNUT[2]);
  p.outline(OUT);
  return p;
}

function floorLamp(): Pix {
  const p = new Pix(20, 50);
  p.tri(10, -6, 0, 13, 20, 13, emi('#e8a04a'));
  p.rect(0, 0, 20, 3, 0);
  for (let y = 0; y < 3; y++) for (let x = 0; x < 20; x++) p.erase(x, y);
  p.rect(1, 12, 18, 2, emi('#ffd890'));
  p.rect(9, 14, 2, 32, BRASS[3]);
  p.rect(9, 14, 1, 32, BRASS[4]);
  p.disc(10, 47, 6, 1.8, BRASS[2]);
  return p;
}

function cueRack(): Pix {
  const p = new Pix(26, 40);
  p.rect(1, 6, 24, 3, WALNUT[3]);
  p.rect(1, 33, 24, 4, WALNUT[3]);
  p.rect(1, 6, 24, 1, WALNUT[4]);
  p.rect(1, 33, 24, 1, WALNUT[4]);
  for (let k = 0; k < 5; k++) {
    if (k === 3) continue;
    p.rect(4 + k * 4, 1, 1, 24, hex('#d8b888'));
    p.rect(4 + k * 4, 24, 2, 10, BURG[2]);
    p.set(4 + k * 4, 1, hex('#4a86c8'));
  }
  return p;
}

function dartboard(): Pix {
  const p = new Pix(20, 20);
  p.disc(10, 10, 9.6, 9.6, BLACK[1]);
  for (let y = 0; y < 20; y++) {
    for (let x = 0; x < 20; x++) {
      const dx = x + 0.5 - 10,
        dy = y + 0.5 - 10;
      const r = Math.hypot(dx, dy);
      if (r > 8.2) continue;
      const s = Math.floor(((Math.atan2(dy, dx) + 6.283) / 6.283) * 20) & 1;
      p.set(x, y, r < 1.4 ? hex('#c03028') : r > 7.2 || (r > 4 && r < 5) ? (s ? hex('#c03028') : hex('#2c7a40')) : s ? BLACK[2] : hex('#dccba0'));
    }
  }
  p.line(12, 7, 17, 3, INOX[5]);
  p.rect(17, 1, 2, 3, ORANGE[3]);
  return p;
}

function beanbag(): Pix {
  const p = new Pix(28, 18);
  const R = ramp('#5e260a', '#94420f', '#c9671e', '#ee9442');
  p.ball(14, 11, 13, 7, R, 0.3);
  p.disc(11, 7, 6, 3, R[1]);
  p.outline(OUT);
  return p;
}

/** Flaschen auf der Bar, von hinten beleuchtet. */
function bottles(): Pix {
  const p = new Pix(36, 18);
  const C = ['#b8641c', '#2f8a50', '#d8a83a', '#8a2c38', '#c8d8dc', '#3a6ab0', '#a84a1c'];
  C.forEach((c, i) => {
    const x = 1 + i * 5,
      h = 9 + ((i * 7) % 4);
    p.rect(x, 17 - h + 4, 4, h - 4, emi(c));
    p.rect(x, 17 - h + 4, 1, h - 4, emi('#fff0d0'));
    p.rect(x + 1, 17 - h, 2, 4, emi(c));
    p.rect(x + 1, 17 - h, 2, 1, BLACK[2]);
    p.rect(x, 12, 4, 2, PAPER);
  });
  return p;
}

function stool(): Pix {
  const p = new Pix(16, 28);
  p.disc(8, 4, 7, 2.6, BURG[3]);
  p.disc(8, 3.4, 6, 1.8, BURG[4]);
  p.rect(1, 5, 14, 2, INOX[4]);
  p.rect(7, 7, 2, 18, INOX[4]);
  p.rect(7, 7, 1, 18, INOX[5]);
  p.rect(3, 17, 10, 1, INOX[4]);
  p.disc(8, 25, 6, 1.8, INOX[3]);
  p.outline(OUT);
  return p;
}

/** Leuchte über dem Billardtisch: drei grüne Schirme an einer Stange. */
function poolLamp(): Pix {
  const p = new Pix(60, 24);
  p.line(16, 0, 16, 8, BRASS[2]);
  p.line(44, 0, 44, 8, BRASS[2]);
  p.rect(4, 8, 52, 2, BRASS[3]);
  for (const x of [11, 30, 49]) {
    for (let y = 0; y < 8; y++) p.rect(x - 2 - y, 10 + y, 5 + y * 2, 1, emi(y < 2 ? '#0c4a2c' : y < 5 ? '#14704a' : '#23a068'));
    p.rect(x - 8, 18, 17, 1, emi('#fff0c0'));
    p.disc(x, 20, 3, 2, emi('#fffbe6'));
  }
  return p;
}

/** Leuchtreklame: ein Glas mit Schirmchen. */
function neonGlass(k: number): Pix {
  const p = new Pix(28, 34);
  const L = (a: number, b: number, c: number, d: number, s: string): void => p.line(a, b, c, d, emi(s));
  const T1 = k ? '#ff5aa8' : '#d83a88';
  L(3, 6, 14, 18, T1);
  L(25, 6, 14, 18, T1);
  L(3, 6, 25, 6, T1);
  L(14, 18, 14, 28, T1);
  L(7, 29, 21, 29, T1);
  L(7, 10, 21, 10, '#5af0ff');
  L(18, 9, 24, 1, '#ffe06a');
  p.disc(11, 8, 1.8, 1.8, emi('#8aff7a'));
  return p;
}

/** Plakate: ein Konzert und eine Reise, die nie jemand gemacht hat. */
function poster(k: number): Pix {
  const p = new Pix(24, 32);
  p.rect(0, 0, 24, 32, k ? hex('#1c1444') : PEACH[3]);
  if (k) {
    // Raster bis zum Horizont, darüber die Sonne
    p.disc(12, 13, 7, 7, emi('#ff8a3a'));
    p.rect(0, 17, 24, 11, hex('#140c30'));
    for (let y = 10; y < 17; y += 2) p.rect(4, y, 16, 1, hex('#1c1444'));
    for (let y = 17; y < 28; y += 3) p.rect(0, y, 24, 1, hex('#c03a9a'));
    for (let k2 = -3; k2 < 4; k2++) p.line(12 + k2 * 2, 17, 12 + k2 * 7, 28, hex('#c03a9a'));
    p.rect(4, 29, 16, 2, hex('#5ae0f0'));
  } else {
    p.disc(16, 8, 4.4, 4.4, YELLOW[2]);
    p.rect(0, 18, 24, 6, TURQ[3]);
    p.rect(0, 23, 24, 4, hex('#ead9a8'));
    p.line(6, 24, 8, 10, WALNUT[2]);
    for (const [x, y] of [[2, 9], [4, 6], [9, 5], [13, 8], [12, 12]]) p.line(8, 10, x, y, LEAF[2]);
    p.rect(4, 28, 16, 2, BURG[3]);
  }
  frame(p, 0, 0, 24, 32, INOX[4], INOX[1]);
  return p;
}

// ---------------------------------------------------------------- Tagung

function flipchart(): Pix {
  const p = new Pix(28, 46);
  p.line(7, 30, 2, 45, INOX[4]);
  p.line(21, 30, 26, 45, INOX[4]);
  p.line(14, 30, 14, 43, INOX[2]);
  p.rect(2, 2, 24, 30, hex('#eef0ec'));
  p.rect(2, 1, 24, 3, INOX[3]);
  const B = hex('#2850a0'),
    R = hex('#b02c2c');
  p.rect(5, 7, 15, 1, B);
  p.rect(5, 10, 10, 1, B);
  p.line(5, 24, 10, 19, R);
  p.line(10, 19, 14, 22, R);
  p.line(14, 22, 21, 14, R);
  p.line(18, 14, 21, 14, R);
  p.line(21, 14, 21, 17, R);
  p.rect(4, 26, 19, 1, BLACK[3]);
  p.rect(2, 31, 24, 1, INOX[2]);
  p.outline(OUT);
  return p;
}

/** Tageslichtprojektor: die Lampe ist noch an. */
function overhead(): Pix {
  const p = new Pix(24, 32);
  p.rect(2, 19, 20, 11, hex('#a89c82'));
  p.rect(2, 19, 20, 1, hex('#d2c7ac'));
  for (let x = 5; x < 20; x += 3) p.rect(x, 24, 2, 4, BLACK[2]);
  p.rect(3, 16, 18, 3, emi('#f4fbff'));
  p.rect(3, 16, 18, 1, emi('#ffffff'));
  p.rect(20, 3, 2, 14, INOX[3]);
  p.rect(9, 2, 12, 3, BLACK[3]);
  p.disc(10, 6, 3, 3, INOX[2]);
  p.disc(10, 7, 2, 1.4, emi('#e8f8ff'));
  p.outline(OUT);
  return p;
}

function confPhone(): Pix {
  const p = new Pix(18, 9);
  p.tri(9, 0, 0, 8, 17, 8, BLACK[3]);
  p.rect(1, 6, 16, 2, BLACK[2]);
  p.rect(8, 3, 2, 1, emi('#6af08a'));
  p.set(6, 5, WHITE[4]);
  p.set(9, 5, WHITE[4]);
  p.set(12, 5, WHITE[4]);
  p.outline(OUT);
  return p;
}

function carafe(): Pix {
  const p = new Pix(20, 16);
  p.rect(1, 13, 18, 2, INOX[4]);
  p.rect(1, 13, 18, 1, INOX[5]);
  const G = hex('#a9ccd4');
  p.rect(3, 4, 6, 9, G);
  p.rect(4, 1, 4, 3, G);
  p.rect(4, 7, 4, 6, hex('#6fa2b0'));
  p.rect(3, 4, 1, 9, WHITE[5]);
  for (const x of [11, 15]) {
    p.rect(x, 8, 3, 5, G);
    p.rect(x, 8, 1, 5, WHITE[5]);
  }
  p.outline(OUT);
  return p;
}

/** Vier Uhren, vier Städte – keine geht richtig. */
function worldClocks(): Pix {
  const p = new Pix(80, 24);
  p.rect(0, 0, 80, 24, WALNUT[2]);
  frame(p, 0, 0, 80, 24, WALNUT[4], WALNUT[0]);
  [
    [2, 5],
    [8, 1],
    [5, 10],
    [11, 7],
  ].forEach(([h, m], i) => {
    const x = 11 + i * 19.4;
    p.disc(x, 10, 7.4, 7.4, BRASS[3]);
    p.disc(x, 10, 6.4, 6.4, PAPER);
    const a = (h / 12) * 6.283,
      b = (m / 12) * 6.283;
    p.line(x, 10, x + Math.sin(a) * 3, 10 - Math.cos(a) * 3, OUT);
    p.line(x, 10, x + Math.sin(b) * 5, 10 - Math.cos(b) * 5, OUT);
    p.rect(x - 5, 20, 10, 2, BRASS[2]);
    p.rect(x - 3, 20, 6, 1, BRASS[4]);
  });
  return p;
}

// ---------------------------------------------------------------- Saal

/** Dias des Vortrags, den hier niemand zu Ende hören wollte. */
function slide(k: number): Pix {
  const W = 176,
    H = 58;
  const p = new Pix(W, H);
  const E = (s: string): Col => emi(s);
  const bg = [
    ['#0b1a4a', '#16307a'],
    ['#0b1a4a', '#16307a'],
    ['#083a3c', '#0f5c5a'],
    ['#3a0c1c', '#6a1a30'],
  ][k];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) p.set(x, y, E(y / H + ((x + y) & 1) * 0.12 > 0.55 ? bg[1] : bg[0]));
  const big = (text: string, x: number, y: number, c: string, s = 2): void => {
    const t = new Pix(text.length * 6 + 2, 9);
    write(t, text, 0, 0, 0xffffff);
    for (let j = 0; j < 9; j++) for (let i = 0; i < t.w; i++) if (t.has(i, j)) p.rect(x + i * s, y + j * s, s, s, E(c));
  };
  if (k === 0) {
    big('ORBANEX', 14, 10, '#ffffff', 3);
    p.rect(14, 38, 126, 2, E('#ff9a3a'));
    write(p, 'DIE WELT VON MORGEN', 14, 44, E('#ffd890'));
    p.disc(158, 20, 9, 9, E('#5ab4e8'));
    p.disc(161, 17, 5, 5, E('#bfe8ff'));
  } else if (k === 1) {
    write(p, 'UMSATZ 1983 BIS 1988', 10, 5, E('#ffffff'));
    p.rect(12, 50, 108, 1, E('#8ab0ff'));
    p.rect(12, 16, 1, 35, E('#8ab0ff'));
    [8, 11, 15, 19, 25, 33].forEach((h, i) => {
      p.rect(18 + i * 17, 50 - h, 11, h, E(['#ff6a4a', '#ff9a3a', '#ffd24a', '#8ae06a', '#4ad0e0', '#8a8aff'][i]));
      p.rect(18 + i * 17, 50 - h, 11, 1, E('#ffffff'));
    });
    p.line(20, 40, 118, 12, E('#ffffff'));
    p.tri(124, 8, 116, 9, 121, 16, E('#ffffff'));
    p.disc(150, 32, 14, 14, E('#ffd24a'));
    p.tri(150, 32, 166, 22, 166, 44, E('#ff6a4a'));
    p.disc(150, 32, 5, 5, E(bg[0]));
  } else if (k === 2) {
    write(p, 'UNSER TEAM', 10, 6, E('#ffffff'));
    for (let i = 0; i < 6; i++) {
      const x = 22 + i * 26;
      p.disc(x, 26, 5, 6, E(['#f0c8a0', '#c08a60', '#f4d8b8', '#8a5a3a', '#f0c8a0', '#d8a878'][i]));
      p.rect(x - 5, 19, 10, 4, E(['#3a2010', '#101010', '#c8862a', '#101010', '#7a7a80', '#5a2a14'][i]));
      p.rect(x - 8, 33, 16, 14, E(i & 1 ? '#2a3a5a' : '#5a5a66'));
      p.rect(x - 2, 33, 4, 8, E('#ffffff'));
      p.rect(x - 1, 34, 2, 9, E(i & 1 ? '#c03a3a' : '#2a8a8a'));
    }
    p.rect(10, 50, 156, 1, E('#ffd890'));
  } else {
    big('FRAGEN', 14, 14, '#ffe0a0', 3);
    p.disc(150, 26, 15, 15, E('#ff9a3a'));
    for (const [x, y, w, h] of [[145, 17, 10, 3], [153, 19, 3, 7], [149, 24, 5, 3], [149, 26, 3, 5], [149, 34, 3, 3]]) p.rect(x, y, w, h, E('#3a0c1c'));
    write(p, 'KAFFEE IN DER LOBBY', 14, 47, E('#ffffff'));
  }
  return p;
}

function lectern(): Pix {
  const p = new Pix(28, 38);
  p.line(14, 6, 18, 0, INOX[4]);
  p.disc(18, 1, 1.5, 1.5, BLACK[3]);
  p.rect(2, 7, 24, 4, WALNUT[4]);
  p.rect(2, 10, 24, 1, WALNUT[1]);
  p.rect(4, 11, 20, 24, WALNUT[2]);
  p.rect(4, 11, 2, 24, WALNUT[3]);
  p.rect(22, 11, 2, 24, WALNUT[0]);
  p.disc(14, 21, 5.4, 5.4, BRASS[3]);
  p.disc(14, 21, 3.8, 3.8, WALNUT[1]);
  p.disc(16, 19, 2.6, 2.6, BRASS[4]);
  p.rect(2, 35, 24, 2, WALNUT[3]);
  p.rect(8, 6, 8, 1, PAPER);
  p.outline(OUT);
  return p;
}

function stageSpot(): Pix {
  const p = new Pix(18, 22);
  p.rect(8, 0, 2, 5, BLACK[4]);
  p.rect(3, 5, 12, 2, BLACK[3]);
  p.rect(4, 7, 10, 8, BLACK[2]);
  p.rect(4, 7, 2, 8, BLACK[4]);
  p.disc(9, 17, 5.4, 3, BLACK[3]);
  p.disc(9, 17.4, 4.2, 2.2, emi('#ffcf8a'));
  p.disc(9, 17.6, 2.4, 1.2, emi('#fff8e6'));
  p.outline(OUT);
  return p;
}

function microphone(): Pix {
  const p = new Pix(14, 44);
  p.rect(6, 6, 1, 34, INOX[4]);
  p.ball(6.5, 4, 2.4, 3, [BLACK[1], BLACK[3], INOX[3], INOX[5]]);
  p.disc(6.5, 41, 5.6, 1.8, BLACK[3]);
  p.outline(OUT);
  return p;
}

function projector(): Pix {
  const p = new Pix(28, 18);
  p.rect(2, 5, 22, 10, BLACK[3]);
  p.rect(2, 5, 22, 1, BLACK[4]);
  p.disc(9, 4, 4, 4, BLACK[2]);
  p.disc(18, 4, 4, 4, BLACK[2]);
  p.disc(9, 4, 1.2, 1.2, INOX[5]);
  p.disc(18, 4, 1.2, 1.2, INOX[5]);
  p.disc(13, 11, 3.6, 3.6, INOX[2]);
  p.disc(13, 11, 2.4, 2.4, emi('#f0faff'));
  p.set(21, 12, emi('#ff5040'));
  p.rect(5, 15, 3, 2, BLACK[2]);
  p.rect(18, 15, 3, 2, BLACK[2]);
  p.outline(OUT);
  return p;
}

/** Kleiderstange der Garderobe: Kostüme, die zu keinem Vortrag passen. */
function wardrobe(): Pix {
  const p = new Pix(44, 44);
  p.rect(2, 3, 40, 2, INOX[4]);
  for (const x of [2, 40]) p.rect(x, 3, 2, 38, INOX[3]);
  const C = [BURG, TURQ, BLACK, MUST, ORANGE, WHITE];
  C.forEach((R, i) => {
    const x = 5 + i * 6,
      h = 22 + ((i * 5) % 9);
    p.rect(x, 7, 6, h, R[2]);
    p.rect(x, 7, 1, h, R[3]);
    p.rect(x + 5, 7, 1, h, R[0]);
    p.rect(x + 2, 5, 1, 2, INOX[5]);
  });
  for (const x of [3, 41]) p.disc(x, 41, 1.8, 1.8, BLACK[3]);
  p.outline(OUT);
  return p;
}

/** Garderobenspiegel im Kranz von Glühbirnen – eine ist durchgebrannt. */
function makeupMirror(): Pix {
  const p = new Pix(40, 28);
  p.rect(0, 0, 40, 28, WALNUT[2]);
  p.rect(5, 5, 30, 18, hex('#6a8a94'));
  for (let k = 0; k < 9; k++) p.line(9 + k * 2, 20, 17 + k * 2, 8, k < 3 ? hex('#a8c6cc') : hex('#7c9ca6'));
  frame(p, 4, 4, 32, 20, BRASS[2], BRASS[3]);
  for (let i = 0; i < 6; i++) {
    for (const y of [2, 26]) {
      p.disc(4 + i * 6.4, y, 1.7, 1.7, i === 4 && y === 2 ? BLACK[4] : emi('#ffd890'));
      if (!(i === 4 && y === 2)) p.set(3.6 + i * 6.4, y - 0.6, emi('#fffbe8'));
    }
  }
  return p;
}

function ladder(): Pix {
  const p = new Pix(28, 56);
  p.line(10, 2, 2, 54, INOX[4]);
  p.line(11, 2, 3, 54, INOX[2]);
  p.line(17, 2, 25, 54, INOX[4]);
  p.line(16, 2, 24, 54, INOX[2]);
  for (let y = 9; y < 54; y += 7) {
    const d = (y - 2) * 0.155;
    p.rect(10 - d, y, 7 + d * 2, 2, INOX[3]);
    p.rect(10 - d, y, 7 + d * 2, 1, INOX[5]);
  }
  p.rect(9, 1, 10, 2, YELLOW[2]);
  p.outline(OUT);
  return p;
}

/** Kabelrolle, flach am Boden */
function cable(): Pix {
  const p = new Pix(32, 32);
  for (const [r, c] of [
    [12, BLACK[3]],
    [10, BLACK[1]],
    [8, ORANGE[2]],
    [6, BLACK[1]],
  ] as [number, Col][]) {
    for (let a = 0; a < 120; a++) p.rect(15 + Math.cos((a / 120) * 6.283) * r, 15 + Math.sin((a / 120) * 6.283) * r * 0.92, 2, 2, c);
  }
  p.line(26, 18, 31, 28, BLACK[3]);
  return p;
}

/** Warnschild: Hochspannung. */
function voltSign(): Pix {
  const p = new Pix(20, 18);
  p.tri(10, 0, 0, 17, 20, 17, OUT);
  p.tri(10, 2, 2, 16, 18, 16, YELLOW[2]);
  p.tri(11, 5, 7, 11, 11, 11, OUT);
  p.tri(9, 10, 13, 10, 9, 15, OUT);
  return p;
}

/** Aushang über der Tür: Name des Raums auf einer Leuchttafel. */
function plate(text: string, c: string): Pix {
  const p = new Pix(text.length * 6 + 6, 13);
  p.rect(0, 0, p.w, 13, BLACK[1]);
  frame(p, 0, 0, p.w, 13, INOX[4], INOX[1]);
  write(p, text, 3, 3, emi(c));
  return p;
}

export function forumSprites(): Record<string, Pix> {
  return {
    tw4weiss: whiteDoor(),
    tw4schwing: kitchenDoor(),
    tw4alu: aluDoor(),
    tw4saal: hallDoor(),
    tw4scheibe: pane(),
    tw4klo: toilet(),
    tw4urinal: urinal(),
    tw4foen: dryer(),
    tw4papier: towels(),
    tw4nass: wetSign(),
    tw4pfuetze: puddle(),
    tw4eimer: mopBucket(),
    tw4damen: pictogram(true),
    tw4herren: pictogram(false),
    tw4fahne0: flag(0),
    tw4fahne1: flag(1),
    tw4fahne2: flag(2),
    tw4kordel: rope(),
    tw4modell: model(),
    tw4muenz: payphone(),
    tw4weg: directory(),
    tw4staffelei: easel(),
    tw4banner0: banner(0),
    tw4banner1: banner(1),
    tw4ranke0: vine(8311),
    tw4ranke1: vine(8312),
    tw4seerose: lily(),
    tw4strauss: bouquet(),
    tw4luester: chandelier(),
    tw4karte: menu(),
    tw4neon: neon('KANTINE', '#ff6a5a', '#ffd8c8', 4),
    tw4tablett: trays(),
    tw4kasse: register(),
    tw4schutz: sneeze(),
    tw4topf0: pot(0),
    tw4topf1: pot(1),
    tw4schale0: cafeChair(TURQ),
    tw4schale1: cafeChair(PEACH),
    tw4sosse: condiments(),
    tw4saft0: juice(0),
    tw4saft1: juice(1),
    tw4muell: trash(),
    tw4haube: hood(),
    tw4kisten: crates(),
    tw4fleisch0: meat(0),
    tw4fleisch1: meat(1),
    tw4messer: knives(),
    tw4juke0: jukebox(0),
    tw4juke1: jukebox(1),
    tw4tv0: tv(0),
    tw4tv1: tv(1),
    tw4steh: floorLamp(),
    tw4queue: cueRack(),
    tw4dart: dartboard(),
    tw4sack: beanbag(),
    tw4flaschen: bottles(),
    tw4hocker: stool(),
    tw4billard: poolLamp(),
    tw4glas0: neonGlass(0),
    tw4glas1: neonGlass(1),
    tw4plakat0: poster(0),
    tw4plakat1: poster(1),
    tw4flip: flipchart(),
    tw4folien: overhead(),
    tw4konf: confPhone(),
    tw4karaffe: carafe(),
    tw4welt: worldClocks(),
    tw4dia0: slide(0),
    tw4dia1: slide(1),
    tw4dia2: slide(2),
    tw4dia3: slide(3),
    tw4pult: lectern(),
    tw4spot: stageSpot(),
    tw4mikro: microphone(),
    tw4projektor: projector(),
    tw4kleider: wardrobe(),
    tw4schmink: makeupMirror(),
    tw4leiter: ladder(),
    tw4kabel: cable(),
    tw4volt: voltSign(),
    tw4schsaal: plate('SAAL', '#ffd27a'),
    tw4schtagung: plate('TAGUNG', '#ffd27a'),
    tw4schkantine: plate('KANTINE', '#ffd27a'),
    tw4schlounge: plate('LOUNGE', '#ffd27a'),
    tw4schtechnik: plate('TECHNIK', '#ff9a6a'),
    tw4schbuehne: plate('NUR PERSONAL', '#ff9a6a'),
  };
}
