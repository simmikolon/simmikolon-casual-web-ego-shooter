// Kacheln des Büroturms (Turmsturm): Wandpaneele und die Fensterfront mit der Stadt bei Nacht, Teppich, Parkett
// und Marmor, Rasterdecken mit Leuchten, Möbel als Blöcke, dazu Aufzug und Treppenhaus.
//
// Wände sind hier zwei Kacheln hoch. Die Büros haben eine Decke auf 1,5: von der oberen Kachel (…_UP) sieht man
// dort nur die untere Hälfte, in den hohen Hallen (Decke auf 2) die ganze.
import { Pix, ramp, emi, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { FONT, tileNoise } from './common';
import { T, TILE } from './ids';

// ---------------------------------------------------------------- Farben

/** Helle Wandpaneele, Stahl von Kern und Aufzug, Sichtbeton des Treppenhauses */
const WALLP = ramp('#39404e', '#525b6c', '#6d7789', '#8a94a6', '#a9b2c1', '#c9d0db');
export const STEEL = ramp('#10131a', '#1f242e', '#343b48', '#4e5868', '#717d8d', '#9da8b6');
export const CONC = ramp('#17181c', '#27292e', '#3a3d43', '#52565d', '#6d727a', '#8b9098');
/** Holz der Chefetage, Marmor der Halle, Messing */
const WOODP = ramp('#1a0e09', '#2e170d', '#472313', '#63351c', '#82492a', '#a2643b');
const MARB = ramp('#2c2e36', '#494c56', '#686b76', '#868995', '#a3a6b0', '#bfc1c9');
export const BRASSP = ramp('#3a2408', '#6b4512', '#9c6c1f', '#c99a3a', '#ecc86a');
/** Teppich: Nachtblau, in den Laufzonen Petrol; Leder der Sofas, Grün der Pflanzen, Oliv der Kisten */
const CARP = ramp('#10162a', '#18213c', '#212d50', '#2b3a66', '#37497d');
const TEALC = ramp('#0c2a30', '#123f47', '#1a5863', '#247380');
const LEATHER = ramp('#120b0a', '#24130f', '#3a1f17', '#55301f', '#70432b');
export const LEAF = ramp('#0b2414', '#14401f', '#1f602c', '#2f8a3c', '#52b356');
const OLIVE = ramp('#14180c', '#252c14', '#39431f', '#50602c', '#6c8040');
/** Die Stadt hinter dem Glas leuchtet aus sich heraus: Himmel, Türme, erleuchtete Fenster */
export const SKY = ['#03061a', '#070c26', '#0c1434', '#131e46', '#1c2b5a', '#2a3a6e'].map((c) => emi(c));
const TOWERS = [emi('#02030a'), emi('#05070f'), emi('#080b16')];
export const LIT = [emi('#ffd27a'), emi('#ffe9b0'), emi('#9fd8ff'), emi('#ff9a4a')];
export const STAR = emi('#8fa4d8');
/** Leuchtstoffröhren, Notausgang, Anzeigen */
export const LAMP = [emi('#9fc6e6'), emi('#cfe6f7'), emi('#f2fbff')];
export const EXIT = [emi('#0f7a40'), emi('#22c06a'), emi('#7dffb0')];
export const AMBER = [emi('#7a4a08'), emi('#d98a14'), emi('#ffc24a')];
export const RED = emi('#ff3b30');
const CYANL = emi('#4df3ff');
export const INK = 0x05070c;

// ---------------------------------------------------------------- Bausteine

/** Fläche mit leichtem Rauschen: meist der Ton `base`, hier und da einer dunkler oder heller */
export function grain(p: Pix, R: Col[], base: number, seed: number, amount = 0.08): void {
  const rng = mulberry32(seed);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const r = rng();
      p.set(x, y, R[r < amount ? base - 1 : r > 1 - amount * 0.5 ? base + 1 : base]);
    }
  }
}

/** Schrift aus dem Zeichensatz des Spiels, linksbündig ab (x, y) */
export function write(p: Pix, text: string, x: number, y: number, c: Col): void {
  for (const ch of text) {
    const g = FONT['f_' + ch];
    if (g) for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) if (g.has(i, j)) p.set(x + i, y + j, c);
    x += 6;
  }
}

/** Erhabenes Feld: oben und links im Licht, unten und rechts im Schatten */
export function bevel(p: Pix, x: number, y: number, w: number, h: number, hi: Col, lo: Col): void {
  p.rect(x, y, w, 1, hi);
  p.rect(x, y, 1, h, hi);
  p.rect(x, y + h - 1, w, 1, lo);
  p.rect(x + w - 1, y, 1, h, lo);
}

// ---------------------------------------------------------------- Wände

/** Bürowand aus hellen Paneelen. kind 0 = unten, 1 = unten mit Lüftungsgitter und Steckdose, 2 = oben. */
function officeWall(seed: number, kind: number): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, WALLP, 3, seed, 0.02);
  for (let x = 0; x < TILE; x += 16) {
    p.rect(x, 0, 1, TILE, WALLP[4]);
    p.rect(x + 15, 0, 1, TILE, WALLP[1]);
  }
  if (kind === 2) {
    // Schattenfuge unter der Decke – der hohen (oben) und der niedrigen (auf halber Höhe)
    p.rect(0, 0, TILE, 2, WALLP[0]);
    p.rect(0, 2, TILE, 1, WALLP[1]);
    p.rect(0, 16, TILE, 1, WALLP[1]);
    p.rect(0, 17, TILE, 1, WALLP[4]);
    return p;
  }
  // Scheuerleiste und Sockel
  p.rect(0, 19, TILE, 1, WALLP[5]);
  p.rect(0, 20, TILE, 2, WALLP[2]);
  p.rect(0, 22, TILE, 1, WALLP[1]);
  p.rect(0, 27, TILE, 5, WALLP[0]);
  p.rect(0, 27, TILE, 1, WALLP[2]);
  p.rect(0, 31, TILE, 1, STEEL[0]);
  if (kind === 1) {
    p.rect(4, 6, 9, 7, WALLP[1]);
    for (let y = 7; y < 12; y += 2) p.rect(5, y, 7, 1, WALLP[0]);
    p.rect(21, 23, 5, 3, WALLP[5]);
    p.set(22, 24, WALLP[0]);
    p.set(24, 24, WALLP[0]);
  }
  return p;
}

/** Glaswand der Besprechungsräume: dunkles Glas mit einem Band aus Milchglas, in Stahl gefasst. */
function glassWall(upper: boolean): Pix {
  const G = ramp('#08131c', '#0e202c', '#16303f', '#214457', '#2e5b72', '#4a7f97');
  const p = upper ? officeWall(4103, 2) : new Pix(TILE, TILE);
  const y0 = upper ? 19 : 0;
  for (let y = y0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      // zwei schräge Spiegelungen ziehen sich durch die Scheibe
      const d = (x + y * 0.6 + (upper ? 8 : 27)) % 40;
      p.set(x, y, G[d < 3 ? 3 : d > 17 && d < 19 ? 2 : 1]);
    }
  }
  if (upper) {
    p.rect(0, 16, TILE, 1, STEEL[5]);
    p.rect(0, 17, TILE, 2, STEEL[2]);
  } else {
    // Milchglas: ein Band in Augenhöhe, darin feine klare Streifen
    for (let y = 6; y < 19; y++) for (let x = 0; x < TILE; x++) p.set(x, y, y % 4 === 1 ? G[2] : (x + y) & 1 ? G[4] : G[5]);
    p.rect(0, 27, TILE, 5, STEEL[1]);
    p.rect(0, 27, TILE, 1, STEEL[4]);
    p.rect(0, 31, TILE, 1, STEEL[0]);
  }
  for (const x of [0, 30]) {
    p.rect(x, y0, 2, TILE - y0, STEEL[2]);
    p.rect(x + (x ? 0 : 1), y0, 1, TILE - y0, x ? STEEL[1] : STEEL[4]);
  }
  return p;
}

/** Zeile des Nachthimmels hinter dem Glas (0 = oben am Sturz, 34 = an der Brüstung): zum Horizont hin heller */
export const skyAt = (gy: number, x: number): Col => SKY[Math.min(5, Math.floor((gy + ((x ^ gy) & 1 ? 3 : 0)) / 7))];

/** Pfosten der Fensterfront links und rechts */
export function mullions(p: Pix, y0: number, y1: number): void {
  p.rect(0, y0, 2, y1 - y0, STEEL[2]);
  p.rect(1, y0, 1, y1 - y0, STEEL[4]);
  p.rect(30, y0, 2, y1 - y0, STEEL[2]);
  p.rect(31, y0, 1, y1 - y0, STEEL[0]);
}

/** Fensterfront, unten: die Stadt bei Nacht – Türme, in deren Fassaden hier und da Licht brennt –, darunter die Brüstung. */
function cityWindow(seed: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  for (let y = 0; y < 22; y++) for (let x = 0; x < TILE; x++) p.set(x, y, skyAt(13 + y, x));
  let x = 2;
  while (x < 30) {
    const w = Math.min(3 + Math.floor(rng() * 5), 30 - x),
      h = 5 + Math.floor(rng() * 15);
    const c = TOWERS[Math.floor(rng() * 3)];
    const top = 22 - h;
    p.rect(x, top, w, h, c);
    // die höchsten tragen eine Antenne mit Warnlicht
    if (h > 15 && w > 3) {
      p.rect(x + (w >> 1), top - 3, 1, 3, c);
      p.set(x + (w >> 1), top - 3, RED);
    }
    for (let wy = top + 1; wy < 21; wy += 2) for (let wx = x + 1; wx < x + w - 1; wx += 2) if (rng() < 0.3) p.set(wx, wy, LIT[Math.floor(rng() * rng() * 4)]);
    x += w + (rng() < 0.3 ? 1 : 0);
  }
  mullions(p, 0, 22);
  // Fensterbank, Brüstung mit Heizkörper
  p.rect(0, 22, TILE, 1, STEEL[5]);
  p.rect(0, 23, TILE, 1, STEEL[2]);
  p.rect(0, 24, TILE, 8, WALLP[2]);
  for (let hx = 3; hx < 29; hx += 2) p.rect(hx, 25, 1, 5, WALLP[0]);
  p.rect(0, 31, TILE, 1, STEEL[0]);
  return p;
}

/** Fensterfront, oben: Glas bis zum Sturz, ein paar Sterne; darüber (nur in hohen Räumen zu sehen) Wand. */
function cityWindowUp(): Pix {
  const p = officeWall(4107, 2);
  const rng = mulberry32(4108);
  for (let y = 19; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, skyAt(y - 19, x));
  for (let k = 0; k < 6; k++) p.set(3 + Math.floor(rng() * 26), 20 + Math.floor(rng() * 10), STAR);
  p.rect(0, 16, TILE, 1, STEEL[5]);
  p.rect(0, 17, TILE, 2, STEEL[2]);
  mullions(p, 19, TILE);
  return p;
}

/** Holzvertäfelung der Chefetage: Kassetten, Maserung als Strähnen. upper: die obere Kachel mit dem Kranz. */
function woodWall(seed: number, upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  for (let x = 0; x < TILE; x++) {
    let tone = 3;
    for (let y = 0; y < TILE; y++) {
      if (rng() < 0.12) tone = 2 + Math.floor(rng() * 3);
      p.set(x, y, WOODP[tone]);
    }
  }
  const field = (x: number, y: number, w: number, h: number): void => {
    bevel(p, x, y, w, h, WOODP[1], WOODP[5]);
    bevel(p, x + 1, y + 1, w - 2, h - 2, WOODP[5], WOODP[1]);
  };
  if (upper) {
    // Kranzleiste mit Messing unter der hohen Decke, eine Leiste unter der niedrigen
    p.rect(0, 0, TILE, 1, WOODP[0]);
    p.rect(0, 1, TILE, 1, BRASSP[3]);
    p.rect(0, 2, TILE, 1, WOODP[1]);
    field(2, 4, 12, 10);
    field(18, 4, 12, 10);
    p.rect(0, 16, TILE, 1, WOODP[1]);
    p.rect(0, 17, TILE, 1, WOODP[5]);
    field(2, 20, 12, 11);
    field(18, 20, 12, 11);
    return p;
  }
  field(2, 2, 12, 15);
  field(18, 2, 12, 15);
  // Brüstungsleiste und Sockel
  p.rect(0, 19, TILE, 1, WOODP[5]);
  p.rect(0, 20, TILE, 1, WOODP[3]);
  p.rect(0, 21, TILE, 1, WOODP[1]);
  p.rect(0, 27, TILE, 5, WOODP[1]);
  p.rect(0, 27, TILE, 1, WOODP[4]);
  p.rect(0, 31, TILE, 1, WOODP[0]);
  return p;
}

/** Bücherwand: Fächer voller Buchrücken, unten ein Sockelschrank. */
function shelfWall(seed: number, upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const BOOKS = ramp('#5c1f1f', '#1f3c5c', '#2c5a3a', '#6b5a1e', '#4a2a5c', '#7a7468', '#8a3a1a', '#22262e');
  p.rect(0, 0, TILE, TILE, WOODP[0]);
  for (let s = 0; s < (upper ? 4 : 3); s++) {
    const board = s * 8 + 7;
    let x = 2;
    while (x < 30) {
      const w = Math.min(1 + Math.floor(rng() * 3), 30 - x),
        h = 4 + Math.floor(rng() * 3);
      if (rng() < 0.1) {
        x += 2;
        continue;
      }
      const c = BOOKS[Math.floor(rng() * BOOKS.length)];
      p.rect(x, board - h, w, h, c);
      // ein Titelschild auf den dickeren
      if (w > 1) p.set(x + 1, board - h + 1, BRASSP[4]);
      p.rect(x + w - 1, board - h, 1, h, INK);
      x += w;
    }
    p.rect(0, board, TILE, 1, WOODP[4]);
  }
  p.rect(0, 0, 2, TILE, WOODP[3]);
  p.rect(30, 0, 2, TILE, WOODP[2]);
  if (!upper) {
    p.rect(0, 24, TILE, 8, WOODP[2]);
    p.rect(0, 24, TILE, 1, WOODP[4]);
    p.rect(15, 25, 2, 6, WOODP[1]);
    p.set(13, 28, BRASSP[4]);
    p.set(18, 28, BRASSP[4]);
    p.rect(0, 31, TILE, 1, WOODP[0]);
  }
  return p;
}

/** Vertäfelung, daran ein Gemälde im Goldrahmen: Farbflächen, wie sie in Vorstandsetagen hängen. */
function artWall(): Pix {
  const p = woodWall(4121, false);
  const rng = mulberry32(4122);
  const PAINT = ramp('#1c2d4a', '#b8482c', '#e0b23a', '#d9d2c0', '#2c5a4a');
  p.rect(4, 1, 24, 17, WOODP[3]);
  bevel(p, 5, 2, 22, 15, BRASSP[4], BRASSP[1]);
  bevel(p, 6, 3, 20, 13, BRASSP[2], BRASSP[3]);
  p.rect(7, 4, 18, 11, PAINT[3]);
  for (let k = 0; k < 5; k++) {
    const x = 7 + Math.floor(rng() * 12),
      y = 4 + Math.floor(rng() * 6),
      w = 3 + Math.floor(rng() * 6),
      h = 2 + Math.floor(rng() * 5);
    p.rect(x, y, Math.min(w, 25 - x), Math.min(h, 15 - y), PAINT[k % 5]);
  }
  return p;
}

/** Marmorverkleidung der Halle: große Platten, feine Adern. upper: mit dem Messingband unter der niedrigen Decke. */
function marbleWall(seed: number, upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const n = tileNoise(seed, 4, 4),
    f = tileNoise(seed + 1, 8, 8);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const m = n(u, v) * 0.7 + f(u, v) * 0.3;
      p.set(x, y, Math.abs(m - 0.5) < 0.016 ? MARB[2] : MARB[m < 0.24 ? 3 : m > 0.78 ? 5 : 4]);
    }
  }
  p.rect(0, 0, 1, TILE, MARB[2]);
  if (upper) {
    p.rect(0, 0, TILE, 2, MARB[1]);
    p.rect(0, 16, TILE, 1, BRASSP[4]);
    p.rect(0, 17, TILE, 1, BRASSP[2]);
  } else {
    p.rect(0, 0, TILE, 1, MARB[2]);
    p.rect(0, 27, TILE, 5, MARB[0]);
    p.rect(0, 27, TILE, 1, MARB[2]);
    p.rect(0, 31, TILE, 1, INK);
  }
  return p;
}

/** Firmenschild in der Halle: der Name des Turms in leuchtenden Lettern. */
function signWall(): Pix {
  const p = marbleWall(4131, false);
  p.rect(0, 7, TILE, 15, STEEL[0]);
  p.rect(0, 7, TILE, 1, BRASSP[4]);
  p.rect(0, 21, TILE, 1, BRASSP[2]);
  write(p, 'ZENIT', 2, 11, LIT[1]);
  return p;
}

/** Bildschirm an der Wand: Kurse, die niemand mehr liest. */
function screenWall(): Pix {
  const p = officeWall(4141, 0);
  const rng = mulberry32(4142);
  p.rect(2, 2, 28, 16, STEEL[0]);
  p.rect(3, 3, 26, 14, emi('#04101a'));
  let y = 12;
  for (let x = 4; x < 28; x++) {
    y = Math.max(5, Math.min(14, y + Math.floor(rng() * 5) - 2 - (x > 16 ? 1 : 0) * (rng() < 0.4 ? 1 : 0)));
    p.set(x, y, x > 16 ? EXIT[2] : RED);
    for (let k = y + 1; k < 16; k++) if ((x + k) & 1) p.set(x, k, x > 16 ? EXIT[0] : emi('#4a0f0c'));
  }
  p.rect(4, 15, 22, 1, AMBER[1]);
  return p;
}

/** Wand des Gebäudekerns: gebürsteter Stahl in liegenden Bahnen. */
function coreWall(seed: number, upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  for (let y = 0; y < TILE; y++) {
    let tone = 3;
    for (let x = 0; x < TILE; x++) {
      if (rng() < 0.1) tone = 2 + Math.floor(rng() * 3);
      p.set(x, y, STEEL[tone]);
    }
  }
  for (let y = 0; y < TILE; y += 8) {
    p.rect(0, y, TILE, 1, STEEL[1]);
    p.rect(0, y + 1, TILE, 1, STEEL[5]);
  }
  p.rect(0, 0, 1, TILE, STEEL[1]);
  if (upper) p.rect(0, 0, TILE, 2, STEEL[0]);
  else {
    p.rect(0, 27, TILE, 5, STEEL[1]);
    p.rect(0, 27, TILE, 1, STEEL[4]);
    p.rect(0, 31, TILE, 1, INK);
  }
  return p;
}

/**
 * Über einer Tür des Kerns (der Streifen in halber Höhe ist der Sturz über der Tür): `lift` = die Anzeige des
 * Aufzugs mit dem Pfeil nach oben, sonst das grüne Schild des Notausgangs am Treppenhaus.
 */
function doorSign(lift: boolean): Pix {
  const p = coreWall(lift ? 4151 : 4152, true);
  p.rect(0, 16, TILE, 8, STEEL[0]);
  if (lift) {
    p.rect(5, 17, 22, 6, emi('#120a02'));
    // Pfeil nach oben, daneben die Balken der Etagenanzeige
    for (let k = 0; k < 4; k++) p.rect(11 - k, 18 + k, 1 + 2 * k, 1, AMBER[2]);
    for (let k = 0; k < 4; k++) p.rect(17 + k * 2, 21 - k, 1, 1 + k, AMBER[k < 2 ? 1 : 2]);
  } else {
    p.rect(4, 17, 24, 6, EXIT[1]);
    // ein Pfeil zur Tür, davor die laufende Figur als ein paar Punkte
    p.rect(17, 19, 7, 2, EXIT[2]);
    p.rect(22, 18, 1, 4, EXIT[2]);
    p.rect(23, 19, 2, 2, EXIT[2]);
    p.rect(8, 18, 2, 2, EXIT[2]);
    p.rect(7, 20, 4, 2, EXIT[2]);
    p.set(12, 21, EXIT[2]);
    p.set(6, 22, EXIT[2]);
  }
  return p;
}

/** Aufzugkabine: gebürsteter Stahl mit Handlauf, oben ein Spiegel. */
function cabinWall(upper: boolean): Pix {
  const p = coreWall(upper ? 4162 : 4161, upper);
  if (upper) {
    const M = ramp('#1b2a36', '#2c4354', '#44627a', '#6a8aa3', '#9cb7cb');
    for (let y = 18; y < TILE; y++) for (let x = 2; x < 30; x++) p.set(x, y, M[Math.min(4, Math.floor(((x + (31 - y) * 1.4) % 34) / 8))]);
    bevel(p, 1, 17, 30, 15, STEEL[5], STEEL[1]);
  } else {
    p.rect(0, 12, TILE, 1, STEEL[5]);
    p.rect(0, 13, TILE, 2, STEEL[4]);
    p.rect(0, 15, TILE, 1, STEEL[0]);
    for (const x of [5, 26]) p.rect(x, 15, 2, 2, STEEL[1]);
  }
  return p;
}

/** Sichtbeton des Treppenhauses: Schalungsfugen und Ankerlöcher; unten ein Leitstreifen. */
function concreteWall(seed: number, upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, CONC, 3, seed, 0.14);
  for (const y of [0, 16]) p.rect(0, y, TILE, 1, CONC[1]);
  p.rect(0, 0, 1, TILE, CONC[2]);
  for (const x of [8, 24]) for (const y of [6, 22]) p.set(x, y, CONC[0]);
  if (!upper) {
    p.rect(0, 23, TILE, 3, AMBER[1] & 0xffffff);
    for (let x = 0; x < TILE; x++) if ((x >> 2) & 1) p.rect(x, 23, 1, 3, INK);
    p.rect(0, 30, TILE, 2, CONC[0]);
  }
  return p;
}

/** Getränkeautomat in der Teeküche: ein leuchtendes Schaufach voller Dosen, daneben die Tasten. */
function vending(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(4171);
  const BODY = ramp('#2a0c10', '#4a141a', '#6e1f25', '#93303a');
  p.rect(0, 0, TILE, TILE, BODY[1]);
  bevel(p, 0, 0, TILE, TILE, BODY[3], BODY[0]);
  p.rect(3, 3, 19, 20, emi('#0a1c26'));
  const CANS = [emi('#ff5a4a'), emi('#4df3ff'), emi('#ffd24a'), emi('#7dff9a'), emi('#ff8ae0')];
  for (let row = 0; row < 4; row++) {
    for (let x = 4; x < 21; x += 3) p.rect(x, 4 + row * 5, 2, 3, CANS[Math.floor(rng() * CANS.length)]);
    p.rect(3, 8 + row * 5 - 1, 19, 1, STEEL[3]);
  }
  p.rect(24, 4, 5, 8, STEEL[0]);
  for (let k = 0; k < 3; k++) p.rect(25, 5 + k * 2, 3, 1, k === 1 ? EXIT[2] : AMBER[2]);
  p.rect(24, 14, 5, 2, STEEL[4]);
  p.rect(5, 25, 16, 4, STEEL[0]);
  p.rect(5, 25, 16, 1, STEEL[3]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

// ---------------------------------------------------------------- Böden

/** Teppichfliesen. kind 0 = uni, 1 = mit eingewebtem Muster, 2 = Laufzone in Petrol mit Randstreifen. */
function carpet(seed: number, kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const R = kind === 2 ? TEALC : CARP;
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const r = rng();
      let i = r < 0.22 ? 1 : r > 0.86 ? 3 : 2;
      if (kind === 1 && (x + y) % 8 === 0) i = 3;
      if (kind === 1 && (x - y + 64) % 8 === 0) i = 1;
      p.set(x, y, R[Math.min(i, R.length - 1)]);
    }
  }
  // Fliesenstoß
  for (const k of [0, 16]) {
    for (let j = 0; j < TILE; j++) {
      if (j & 1) p.set(k, j, R[0]);
      else p.set(j, k, R[0]);
    }
  }
  if (kind === 2) {
    for (const k of [3, 28]) for (let j = 0; j < TILE; j++) if (j % 4 !== 3) p.set(j, k, TEALC[3]);
  }
  return p;
}

/** Parkett der Chefetage: Stäbe im Verband. */
function parquet(seed: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  for (let row = 0; row < 8; row++) {
    const y = row * 4;
    let x = -((row * 11) % 16);
    while (x < TILE) {
      const tone = 2 + Math.floor(rng() * 3);
      for (let i = 0; i < 16; i++) {
        for (let j = 0; j < 4; j++) p.set(x + i, y + j, WOODP[j === 3 || i === 15 ? 1 : rng() < 0.1 ? tone - 1 : tone]);
      }
      x += 16;
    }
  }
  return p;
}

/** Marmorboden der Halle: helle und dunkle Platten im Schachbrett, je vier auf eine Zelle. */
function marbleFloor(seed: number): Pix {
  const p = new Pix(TILE, TILE);
  const n = tileNoise(seed, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const dark = ((x >> 4) + (y >> 4)) & 1;
      const m = n((x + 0.5) / TILE, (y + 0.5) / TILE);
      const vein = Math.abs(m - 0.5) < 0.02;
      // (die hellen Platten bleiben gedämpft: unter den Leuchten der Halle strahlt der Boden sonst wie Schnee)
      p.set(x, y, dark ? MARB[vein ? 1 : 0] : MARB[vein ? 2 : m > 0.8 ? 4 : 3]);
      if ((x & 15) === 0 || (y & 15) === 0) p.set(x, y, dark ? INK : MARB[1]);
    }
  }
  return p;
}

/** Fliesen der Teeküche: klein, hell, dunkle Fugen. */
function tileFloor(seed: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const tone = rng() < 0.2 ? 2 : 3;
      p.rect(tx * 8, ty * 8, 8, 8, WALLP[tone]);
      p.rect(tx * 8, ty * 8, 8, 1, WALLP[0]);
      p.rect(tx * 8, ty * 8, 1, 8, WALLP[0]);
      p.set(tx * 8 + 2, ty * 8 + 2, WALLP[tone + 1]);
    }
  }
  return p;
}

/** Boden der Aufzugkabine und der Türschwellen: Riffelblech. */
function cabinFloor(): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, STEEL, 2, 4181, 0.1);
  for (let y = 0; y < TILE; y += 4) {
    for (let x = (y >> 2) & 1 ? 2 : 0; x < TILE; x += 4) {
      p.set(x, y, STEEL[4]);
      p.set(x + 1, y + 1, STEEL[4]);
      p.set(x + 1, y, STEEL[0]);
    }
  }
  return p;
}

/** Estrich des Treppenhauses: grau, mit gelbem Rand. */
function stairFloor(): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, CONC, 2, 4183, 0.16);
  for (const k of [1, 29]) {
    p.rect(0, k, TILE, 2, AMBER[1] & 0xffffff);
    p.rect(k, 0, 2, TILE, AMBER[1] & 0xffffff);
  }
  return p;
}

// ---------------------------------------------------------------- Decken

/** Rasterdecke. kind 0 = Platten, 1 = eine Rasterleuchte, 2 = ein Luftauslass. */
function gridCeil(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, WALLP, 2, 4191 + kind, 0.015);
  for (let y = 2; y < TILE; y += 4) for (let x = ((y >> 2) & 1) * 2 + 2; x < TILE; x += 4) p.set(x, y, WALLP[1]);
  for (const k of [0, 16]) {
    p.rect(0, k, TILE, 1, WALLP[0]);
    p.rect(k, 0, 1, TILE, WALLP[0]);
  }
  if (kind === 1) {
    // Leuchte über die ganze Platte: zwei Röhren hinter dem Raster
    p.rect(2, 9, 28, 14, STEEL[1]);
    p.rect(3, 10, 26, 12, LAMP[0]);
    for (const y of [12, 18]) {
      p.rect(4, y, 24, 2, LAMP[2]);
      p.rect(4, y - 1, 24, 1, LAMP[1]);
      p.rect(4, y + 2, 24, 1, LAMP[1]);
    }
    for (let x = 8; x < 28; x += 6) p.rect(x, 10, 1, 12, STEEL[2]);
  } else if (kind === 2) {
    p.rect(8, 8, 16, 16, WALLP[0]);
    for (let k = 0; k < 4; k++) bevel(p, 9 + k * 2, 9 + k * 2, 14 - k * 4, 14 - k * 4, WALLP[3], WALLP[1]);
  }
  return p;
}

/** Holzdecke der Chefetage: Kassetten; mit `spot` sitzt ein Strahler darin. */
function woodCeil(spot: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(4201 + (spot ? 1 : 0));
  for (let y = 0; y < TILE; y++) {
    let tone = 2;
    for (let x = 0; x < TILE; x++) {
      if (rng() < 0.1) tone = 1 + Math.floor(rng() * 3);
      p.set(x, y, WOODP[tone]);
    }
  }
  bevel(p, 0, 0, TILE, TILE, WOODP[0], WOODP[0]);
  bevel(p, 1, 1, 30, 30, WOODP[4], WOODP[1]);
  if (spot) {
    p.disc(16, 16, 6, 6, BRASSP[2]);
    p.disc(16, 16, 5, 5, emi('#ffd9a0'));
    p.disc(16, 16, 3, 3, emi('#fff6e0'));
  }
  return p;
}

/** Decke der Aufzugkabine: Stahl mit einem Lichtband – und die rohe Decke des Treppenhauses mit ihrer Röhre. */
function serviceCeil(cabin: boolean): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, cabin ? STEEL : CONC, 2, cabin ? 4211 : 4212, 0.1);
  if (cabin) {
    bevel(p, 0, 0, TILE, TILE, STEEL[4], STEEL[0]);
    p.rect(5, 12, 22, 8, STEEL[0]);
    p.rect(6, 13, 20, 6, LAMP[1]);
    p.rect(7, 15, 18, 2, LAMP[2]);
  } else {
    p.rect(0, 0, TILE, 1, CONC[1]);
    p.rect(0, 0, 1, TILE, CONC[1]);
    p.rect(13, 4, 6, 24, STEEL[1]);
    p.rect(14, 5, 4, 22, LAMP[0]);
    p.rect(15, 6, 2, 20, LAMP[2]);
  }
  return p;
}

// ---------------------------------------------------------------- Möbel (Blöcke)

/** Schreibtisch von der Seite (ein halber Schritt hoch: zu sehen ist die untere Hälfte). */
function deskSide(): Pix {
  const p = new Pix(TILE, TILE);
  p.rect(0, 0, TILE, TILE, STEEL[2]);
  p.rect(0, 16, TILE, 1, WALLP[5]);
  p.rect(0, 17, TILE, 2, WALLP[3]);
  p.rect(0, 19, TILE, 1, STEEL[0]);
  // Blende mit Schubladen, darunter die Füße im Schatten
  p.rect(1, 20, 30, 9, STEEL[3]);
  for (const x of [1, 16]) {
    bevel(p, x, 20, 15, 4, STEEL[4], STEEL[1]);
    bevel(p, x, 24, 15, 5, STEEL[4], STEEL[1]);
    p.rect(x + 5, 22, 5, 1, STEEL[5]);
    p.rect(x + 5, 26, 5, 1, STEEL[5]);
  }
  p.rect(0, 29, TILE, 3, INK);
  for (const x of [2, 28]) p.rect(x, 29, 2, 3, STEEL[1]);
  return p;
}

/** Schreibtisch von oben. kind 0 = Tastatur, Unterlage und Becher; 1 = Akten, Telefon und Notizen. */
function deskTop(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, WALLP, 4, 4221 + kind, 0.06);
  bevel(p, 0, 0, TILE, TILE, WALLP[5], WALLP[2]);
  if (kind === 0) {
    p.rect(6, 5, 20, 12, STEEL[1]);
    p.rect(7, 6, 18, 10, CARP[2]);
    p.rect(8, 19, 15, 6, STEEL[0]);
    for (let y = 20; y < 24; y += 2) for (let x = 9; x < 22; x += 2) p.set(x, y, STEEL[4]);
    p.disc(26, 23, 2.5, 2.5, WALLP[5]);
    p.disc(26, 23, 1.5, 1.5, WOODP[1]);
  } else {
    p.rect(3, 4, 11, 14, 0xe6e2d6);
    p.rect(5, 6, 11, 14, 0xf3f0e6);
    for (let y = 8; y < 18; y += 2) p.rect(7, y, 7, 1, STEEL[4]);
    p.rect(19, 5, 9, 12, STEEL[0]);
    p.rect(20, 6, 3, 10, STEEL[2]);
    for (let y = 7; y < 16; y += 3) for (let x = 24; x < 27; x++) p.set(x, y, STEEL[4]);
    p.set(26, 7, RED);
    p.rect(18, 21, 8, 7, 0xe8d86a);
    p.rect(19, 23, 5, 1, STEEL[3]);
  }
  return p;
}

/** Stellwand zwischen den Arbeitsplätzen (drei Viertel hoch): Stoff in einem Rahmen aus Aluminium. */
function partition(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 4232 : 4231);
  if (top) {
    grain(p, STEEL, 3, 4233, 0.08);
    bevel(p, 0, 0, TILE, TILE, STEEL[5], STEEL[1]);
    p.rect(3, 3, 26, 26, STEEL[2]);
    bevel(p, 3, 3, 26, 26, STEEL[1], STEEL[4]);
    return p;
  }
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, CARP[rng() < 0.3 ? 3 : 4]);
  // oben ein Band aus Milchglas in einem Stahlrahmen – eine Stellwand, über die man nicht hinwegsieht
  for (let y = 0; y < 8; y++) for (let x = 0; x < TILE; x++) p.set(x, y, WALLP[rng() < 0.2 ? 4 : 5]);
  p.rect(0, 0, TILE, 1, STEEL[5]);
  p.rect(0, 1, TILE, 1, STEEL[2]);
  for (const x of [0, 15, 16, 31]) p.rect(x, 0, 1, 8, STEEL[x === 15 || x === 31 ? 2 : 4]);
  for (let i = 0; i < 4; i++) p.line(3 + i * 7, 6, 6 + i * 7, 3, WALLP[3]);
  p.rect(0, 8, TILE, 1, STEEL[5]);
  p.rect(0, 9, TILE, 1, STEEL[3]);
  for (const x of [0, 31]) p.rect(x, 8, 1, 24, STEEL[x ? 1 : 4]);
  p.rect(15, 10, 1, 18, CARP[2]);
  p.rect(0, 28, TILE, 2, STEEL[3]);
  p.rect(0, 30, TILE, 2, INK);
  for (const x of [3, 27]) p.rect(x, 30, 2, 2, STEEL[2]);
  return p;
}

/** Aktenschrank (einen Schritt hoch): Schubladen mit Griff und Schildchen. */
function cabinet(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, STEEL, 3, top ? 4242 : 4241, 0.06);
  if (top) {
    bevel(p, 0, 0, TILE, TILE, STEEL[5], STEEL[1]);
    p.rect(4, 6, 12, 9, 0xe6e2d6);
    p.rect(5, 8, 8, 1, STEEL[3]);
    p.rect(5, 10, 9, 1, STEEL[3]);
    return p;
  }
  for (const x of [0, 16]) {
    for (let k = 0; k < 4; k++) {
      const y = k * 8;
      bevel(p, x, y, 16, 8, STEEL[5], STEEL[1]);
      p.rect(x + 5, y + 5, 6, 1, STEEL[0]);
      p.rect(x + 5, y + 4, 6, 1, STEEL[5]);
      p.rect(x + 6, y + 2, 4, 1, 0xe6e2d6);
    }
  }
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Pflanzkübel (ein halber Schritt hoch): Stein, oben Erde unter dichtem Laub. */
function planter(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 4252 : 4251);
  if (top) {
    p.rect(0, 0, TILE, TILE, MARB[2]);
    bevel(p, 0, 0, TILE, TILE, MARB[4], MARB[0]);
    p.rect(3, 3, 26, 26, WOODP[0]);
    for (let k = 0; k < 70; k++) {
      const x = 3 + Math.floor(rng() * 24),
        y = 3 + Math.floor(rng() * 24);
      const c = LEAF[1 + Math.floor(rng() * 4)];
      p.rect(x, y, 2 + Math.floor(rng() * 2), 1, c);
      p.set(x + 1, y + 1, c);
    }
    return p;
  }
  grain(p, MARB, 3, 4253, 0.1);
  p.rect(0, 16, TILE, 2, MARB[5]);
  p.rect(0, 18, TILE, 1, MARB[1]);
  p.rect(0, 29, TILE, 3, MARB[0]);
  for (let x = 0; x < TILE; x += 8) p.rect(x, 19, 1, 10, MARB[2]);
  return p;
}

/** Konferenztisch (ein halber Schritt hoch): poliertes Holz mit einer Einlage aus Messing. */
function table(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 4262 : 4261);
  for (let y = 0; y < TILE; y++) {
    let tone = 3;
    for (let x = 0; x < TILE; x++) {
      if (rng() < 0.08) tone = 2 + Math.floor(rng() * 3);
      p.set(x, y, WOODP[tone]);
    }
  }
  if (top) {
    // der Schein der Deckenleuchten auf der Platte
    for (let k = 0; k < TILE; k++) {
      p.set(k, (k * 0.5 + 6) | 0, WOODP[5]);
      p.set(k, (k * 0.5 + 7) | 0, WOODP[4]);
    }
    return p;
  }
  p.rect(0, 16, TILE, 1, WOODP[5]);
  p.rect(0, 17, TILE, 1, BRASSP[3]);
  p.rect(0, 18, TILE, 2, WOODP[2]);
  p.rect(0, 20, TILE, 12, INK);
  // die Wange, auf der er steht
  p.rect(6, 20, 20, 12, WOODP[1]);
  p.rect(6, 20, 1, 12, WOODP[3]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Ledersofa der Lounge (ein halber Schritt hoch): gesteppte Polster. */
function sofa(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, LEATHER, 3, top ? 4272 : 4271, 0.12);
  if (top) {
    for (const x of [0, 16]) {
      for (const y of [0, 16]) {
        bevel(p, x, y, 16, 16, LEATHER[4], LEATHER[1]);
        p.set(x + 8, y + 8, LEATHER[0]);
        p.set(x + 7, y + 7, LEATHER[4]);
      }
    }
    return p;
  }
  p.rect(0, 16, TILE, 2, LEATHER[4]);
  p.rect(0, 18, TILE, 1, LEATHER[1]);
  for (let x = 7; x < TILE; x += 8) p.rect(x, 19, 1, 9, LEATHER[1]);
  for (let x = 3; x < TILE; x += 8) p.set(x, 23, LEATHER[0]);
  p.rect(0, 28, TILE, 4, INK);
  for (const x of [2, 28]) p.rect(x, 28, 2, 4, STEEL[3]);
  return p;
}

/** Kopierer (einen Schritt hoch): Papierfächer, Bedienfeld mit grüner Anzeige. */
function copier(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, WALLP, 4, top ? 4282 : 4281, 0.05);
  if (top) {
    bevel(p, 0, 0, TILE, TILE, WALLP[5], WALLP[2]);
    p.rect(4, 6, 24, 18, WALLP[2]);
    bevel(p, 4, 6, 24, 18, WALLP[1], WALLP[5]);
    p.rect(6, 26, 10, 3, STEEL[0]);
    p.rect(7, 27, 5, 1, EXIT[2]);
    return p;
  }
  p.rect(0, 0, TILE, 2, WALLP[5]);
  p.rect(0, 2, TILE, 7, STEEL[1]);
  p.rect(3, 4, 12, 3, emi('#06301c'));
  p.rect(4, 5, 7, 1, EXIT[2]);
  for (let x = 18; x < 29; x += 3) p.rect(x, 5, 2, 2, x === 24 ? RED : STEEL[5]);
  for (let k = 0; k < 3; k++) {
    const y = 11 + k * 7;
    bevel(p, 2, y, 28, 6, WALLP[5], WALLP[1]);
    p.rect(12, y + 2, 8, 1, STEEL[1]);
  }
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Tresen von Empfang und Teeküche (drei Viertel hoch): Marmor mit Messing. */
function counter(top: boolean): Pix {
  const p = marbleWall(top ? 4292 : 4291, false);
  if (top) {
    bevel(p, 0, 0, TILE, TILE, MARB[5], MARB[1]);
    p.rect(0, 27, TILE, 5, MARB[4]);
    p.rect(0, 31, TILE, 1, MARB[1]);
    return p;
  }
  // (ein halber Schritt hoch: zu sehen ist nur die untere Hälfte)
  p.rect(0, 0, TILE, 16, INK);
  p.rect(0, 16, TILE, 2, MARB[5]);
  p.rect(0, 18, TILE, 1, BRASSP[3]);
  p.rect(0, 19, TILE, 1, MARB[1]);
  p.rect(0, 30, TILE, 2, MARB[0]);
  return p;
}

/** Stütze: Marmor über einem Fuß aus Messing. */
function pillar(upper: boolean): Pix {
  const p = marbleWall(upper ? 4302 : 4301, upper);
  // die Rundung: zu den Kanten hin dunkler
  for (let y = 0; y < TILE; y++) {
    for (const x of [0, 1, 30, 31]) p.set(x, y, MARB[1]);
    for (const x of [2, 3, 28, 29]) p.set(x, y, MARB[2]);
  }
  if (!upper) {
    p.rect(0, 25, TILE, 2, BRASSP[4]);
    p.rect(0, 27, TILE, 4, BRASSP[2]);
    p.rect(0, 31, TILE, 1, INK);
  }
  return p;
}

/** Die Waffenkiste des Depots (ein halber Schritt hoch): Oliv, Schablonenschrift, Verschlüsse. */
function crate(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, OLIVE, 2, top ? 4312 : 4311, 0.12);
  if (top) {
    bevel(p, 0, 0, TILE, TILE, OLIVE[4], OLIVE[0]);
    bevel(p, 2, 2, 28, 28, OLIVE[0], OLIVE[3]);
    for (const y of [9, 22]) p.rect(2, y, 28, 1, OLIVE[0]);
    p.rect(11, 13, 10, 6, OLIVE[0]);
    p.rect(12, 14, 8, 4, CYANL);
    p.rect(13, 15, 6, 2, emi('#d8fdff'));
    return p;
  }
  p.rect(0, 16, TILE, 1, OLIVE[4]);
  p.rect(0, 17, TILE, 1, OLIVE[0]);
  p.rect(0, 22, TILE, 1, OLIVE[0]);
  p.rect(0, 23, TILE, 1, OLIVE[3]);
  for (const x of [5, 24]) {
    p.rect(x, 18, 3, 6, STEEL[4]);
    p.rect(x, 18, 3, 1, STEEL[5]);
    p.set(x + 1, 21, INK);
  }
  write(p, 'MUN', 9, 24, 0xd9d2a0);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Sturz über einem niedrigeren Durchgang: ein Stahlprofil vor der Wand. */
function lintel(): Pix {
  const p = officeWall(4321, 2);
  p.rect(0, 10, TILE, 6, STEEL[2]);
  p.rect(0, 10, TILE, 1, STEEL[5]);
  p.rect(0, 15, TILE, 1, STEEL[0]);
  return p;
}

export function turmTiles(list: Pix[]): void {
  list[T.TW_WALL] = officeWall(4101, 0);
  list[T.TW_WALL2] = officeWall(4102, 1);
  list[T.TW_WALL_UP] = officeWall(4104, 2);
  list[T.TW_GLASS] = glassWall(false);
  list[T.TW_GLASS_UP] = glassWall(true);
  list[T.TW_WIN_A] = cityWindow(4111);
  list[T.TW_WIN_B] = cityWindow(4112);
  list[T.TW_WIN_C] = cityWindow(4113);
  list[T.TW_WIN_UP] = cityWindowUp();
  list[T.TW_WOOD] = woodWall(4123, false);
  list[T.TW_WOOD_UP] = woodWall(4124, true);
  list[T.TW_SHELF] = shelfWall(4125, false);
  list[T.TW_SHELF_UP] = shelfWall(4126, true);
  list[T.TW_ART] = artWall();
  list[T.TW_MARBLE] = marbleWall(4132, false);
  list[T.TW_MARBLE_UP] = marbleWall(4134, true);
  list[T.TW_SIGN] = signWall();
  list[T.TW_SCREEN] = screenWall();
  list[T.TW_CORE] = coreWall(4153, false);
  list[T.TW_CORE_UP] = coreWall(4154, true);
  list[T.TW_LIFT_UP] = doorSign(true);
  list[T.TW_STAIR_UP] = doorSign(false);
  list[T.TW_CABIN] = cabinWall(false);
  list[T.TW_CABIN_UP] = cabinWall(true);
  list[T.TW_CONCRETE] = concreteWall(4163, false);
  list[T.TW_CONCRETE_UP] = concreteWall(4164, true);
  list[T.TW_VENDING] = vending();
  list[T.TW_CARPET] = carpet(4172, 0);
  list[T.TW_CARPET2] = carpet(4173, 1);
  list[T.TW_CARPET_LANE] = carpet(4174, 2);
  list[T.TW_PARQUET] = parquet(4175);
  list[T.TW_MARBLE_FLOOR] = marbleFloor(4176);
  list[T.TW_TILE_FLOOR] = tileFloor(4177);
  list[T.TW_CABIN_FLOOR] = cabinFloor();
  list[T.TW_STAIR_FLOOR] = stairFloor();
  list[T.TW_CEIL] = gridCeil(0);
  list[T.TW_CEIL_LAMP] = gridCeil(1);
  list[T.TW_CEIL_VENT] = gridCeil(2);
  list[T.TW_CEIL_WOOD] = woodCeil(false);
  list[T.TW_CEIL_SPOT] = woodCeil(true);
  list[T.TW_CABIN_CEIL] = serviceCeil(true);
  list[T.TW_CONCRETE_CEIL] = serviceCeil(false);
  list[T.TW_DESK] = deskSide();
  list[T.TW_DESK_TOP] = deskTop(0);
  list[T.TW_DESK_TOP2] = deskTop(1);
  list[T.TW_PARTITION] = partition(false);
  list[T.TW_PARTITION_TOP] = partition(true);
  list[T.TW_CABINET] = cabinet(false);
  list[T.TW_CABINET_TOP] = cabinet(true);
  list[T.TW_PLANTER] = planter(false);
  list[T.TW_PLANTER_TOP] = planter(true);
  list[T.TW_TABLE] = table(false);
  list[T.TW_TABLE_TOP] = table(true);
  list[T.TW_SOFA] = sofa(false);
  list[T.TW_SOFA_TOP] = sofa(true);
  list[T.TW_COPIER] = copier(false);
  list[T.TW_COPIER_TOP] = copier(true);
  list[T.TW_COUNTER] = counter(false);
  list[T.TW_COUNTER_TOP] = counter(true);
  list[T.TW_PILLAR] = pillar(false);
  list[T.TW_PILLAR_UP] = pillar(true);
  list[T.TW_CRATE] = crate(false);
  list[T.TW_CRATE_TOP] = crate(true);
  list[T.TW_LINTEL] = lintel();
}
