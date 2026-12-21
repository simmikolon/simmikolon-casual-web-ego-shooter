// Kacheln des Tech-Labors: Paneele, Server, Tanks, Warnstreifen.
import { Pix, ramp, emi, hex, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { BEACON, COPPER, FONT, IRON, VOLT, runeFloor, tileNoise } from './common';
import { T, TILE } from './ids';

// ---------------------------------------------------------------- Das Tech-Labor

/** Stahl der Sockel und Böden, helle Verkleidung der Wände, dunkle Gehäuse */
const LABR = ramp('#0a0f16', '#141d29', '#22303f', '#34475a', '#4c6278', '#6d859b');
const PANEL = ramp('#1b242e', '#2e3b48', '#465564', '#62727f', '#8494a0', '#aebbc4');
const LABD = ramp('#06090e', '#0d131b', '#161f2a', '#22303d', '#314353', '#455a6d');
const HAZ = ramp('#5c440c', '#96721a', '#c99a1e', '#ecc23e');
/** Lichtbänder und Kernglühen – und das Grün der Nährlösung */
const TEAL = ['#0a3a44', '#12677a', '#1fb4d2', '#4df3ff', '#d8fdff'].map((c) => emi(c));
const BIO = ['#06301c', '#0c5a35', '#18a05a', '#4dff8c', '#d2ffe2'].map((c) => emi(c));
const LED = [emi('#4dff8c'), emi('#4df3ff'), emi('#ffb52e'), emi('#ff3b30')];

/** Warnstreifen: schräg, gelb auf schwarz */
function hazard(p: Pix, x0: number, y0: number, w: number, h: number): void {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) p.set(x, y, (x + y) % 8 < 4 ? HAZ[2] : LABD[0]);
}

/**
 * Wandverkleidung des Labors: Stahlplatten mit Fugen und Nieten. kind 0 = Sockel mit dem Lichtband
 * am Boden, 1 = Sockel mit Lüftungsgitter, 2 = helles Mittelfeld, 3 = Mittelfeld mit Lichtband,
 * 4 = dunkle Rippen (im unteren Teil das Lichtband, das die Korridore unter der Decke säumt),
 * 5 = Rippen mit Rohren davor.
 */
function labWall(seed: number, kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const R = kind >= 4 ? LABD : kind >= 2 ? PANEL : LABR;
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 15;
      let i = 3;
      if (lx === 0) i = 4;
      else if (lx === 15) i = 1;
      else if (lx === 14 || rng() < 0.05) i = 2;
      p.set(x, y, R[i]);
    }
  }
  const rivets = (y: number): void => {
    for (const x of [2, 12, 18, 28]) {
      p.set(x, y, R[5]);
      p.set(x, y + 1, R[1]);
    }
  };
  if (kind <= 1) {
    p.rect(0, 0, TILE, 1, R[5]);
    p.rect(0, 1, TILE, 1, R[1]);
    rivets(4);
    p.rect(0, 13, TILE, 1, R[1]);
    p.rect(0, 14, TILE, 1, R[4]);
    // Fußleiste: dunkel, darin das Lichtband
    p.rect(0, 24, TILE, 8, LABD[1]);
    p.rect(0, 24, TILE, 1, LABD[4]);
    for (let x = 0; x < TILE; x++) {
      if (x % 8 >= 6) continue;
      p.set(x, 27, TEAL[2]);
      p.set(x, 28, TEAL[1]);
    }
    p.rect(0, 31, TILE, 1, LABD[0]);
    if (kind === 1) {
      p.rect(8, 16, 16, 7, LABD[0]);
      for (let y = 17; y < 22; y += 2) {
        p.rect(9, y, 14, 1, LABD[4]);
        p.rect(9, y + 1, 14, 1, LABD[1]);
      }
      for (const [x, y] of [
        [8, 16],
        [23, 16],
        [8, 22],
        [23, 22],
      ]) {
        p.set(x, y, R[5]);
      }
    } else rivets(18);
  } else if (kind <= 3) {
    p.rect(0, 0, TILE, 1, R[1]);
    p.rect(0, 1, TILE, 1, R[5]);
    p.rect(0, 30, TILE, 1, R[2]);
    p.rect(0, 31, TILE, 1, R[0]);
    rivets(4);
    rivets(26);
    if (kind === 3) {
      p.rect(0, 13, TILE, 6, LABD[1]);
      p.rect(0, 13, TILE, 1, LABD[4]);
      p.rect(0, 15, TILE, 1, TEAL[3]);
      p.rect(0, 16, TILE, 1, TEAL[2]);
      for (let x = 7; x < TILE; x += 16) p.rect(x, 14, 2, 4, LABD[3]);
    } else {
      // ein Typenschild und ein paar Kratzer
      p.rect(19, 12, 8, 5, R[1]);
      p.rect(20, 13, 6, 3, HAZ[2]);
      p.rect(21, 14, 4, 1, LABD[0]);
      for (let k = 0; k < 3; k++) {
        const x = 2 + Math.floor(rng() * 10),
          y = 8 + Math.floor(rng() * 16);
        p.line(x, y, x + 2, y + 2, R[2]);
      }
    }
  } else {
    for (let y = 0; y < TILE; y += 4) {
      p.rect(0, y, TILE, 1, R[4]);
      p.rect(0, y + 3, TILE, 1, R[0]);
    }
    if (kind === 4) {
      p.rect(0, 16, TILE, 1, R[5]);
      p.rect(0, 19, TILE, 7, LABD[0]);
      p.rect(0, 21, TILE, 1, TEAL[2]);
      p.rect(0, 22, TILE, 1, TEAL[3]);
      p.rect(0, 23, TILE, 1, TEAL[1]);
      for (let x = 15; x < TILE; x += 16) p.rect(x, 19, 2, 7, R[3]);
    } else {
      // ein dickes Rohr aus Kupfer, ein dünnes aus Stahl, zwei Schellen
      for (let y = 5; y < 11; y++) p.rect(0, y, TILE, 1, COPPER[[1, 3, 5, 4, 2, 0][y - 5]]);
      for (let y = 14; y < 17; y++) p.rect(0, y, TILE, 1, IRON[[4, 3, 1][y - 14]]);
      for (const x of [6, 22]) {
        p.rect(x, 4, 3, 8, COPPER[2]);
        p.rect(x, 4, 1, 8, COPPER[4]);
        p.rect(x + 1, 13, 2, 5, IRON[2]);
      }
    }
  }
  return p;
}

/** Beobachtungsfenster: dahinter ein dunkler Raum, in dem etwas grün glimmt. */
function labWindow(): Pix {
  const p = labWall(2101, 2);
  p.rect(3, 5, 26, 21, LABD[0]);
  p.rect(4, 6, 24, 19, LABD[3]);
  const night = hex('#04100c');
  for (let y = 7; y < 24; y++) {
    for (let x = 5; x < 27; x++) {
      const d = Math.hypot(x - 19, (y - 17) * 1.3);
      p.set(x, y, d < 2.6 ? BIO[2] : d < 5 ? BIO[1] : d < 8 ? BIO[0] : night);
    }
  }
  // Spiegelung im Glas, Mittelsprosse
  p.line(7, 20, 12, 9, hex('#1a3a34'));
  p.line(9, 21, 13, 12, hex('#12261f'));
  p.rect(15, 6, 2, 19, LABD[2]);
  p.rect(15, 6, 1, 19, LABD[4]);
  return p;
}

/** Serverschrank: Einschübe mit Lüftungsschlitzen und Lämpchen; `upper` ist die obere Hälfte mit dem Deckel. */
function labServer(seed: number, upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  for (const ox of [0, 16]) {
    p.rect(ox, 0, 16, TILE, LABD[2]);
    p.rect(ox, 0, 1, TILE, LABD[4]);
    p.rect(ox + 15, 0, 1, TILE, LABD[0]);
    for (let y = upper ? 4 : 1; y < TILE - (upper ? 1 : 5); y += 4) {
      p.rect(ox + 2, y, 12, 3, LABD[0]);
      p.rect(ox + 2, y, 12, 1, LABD[3]);
      for (let x = ox + 7; x < ox + 13; x += 2) p.set(x, y + 1, LABD[2]);
      const n = rng();
      p.set(ox + 3, y + 1, LED[n < 0.5 ? 0 : n < 0.78 ? 1 : n < 0.92 ? 2 : 3]);
      if (rng() < 0.5) p.set(ox + 5, y + 1, LED[rng() < 0.6 ? 1 : 0]);
    }
  }
  if (upper) {
    p.rect(0, 0, TILE, 2, LABD[4]);
    p.rect(0, 2, TILE, 1, LABD[0]);
  } else {
    p.rect(0, 28, TILE, 4, LABD[1]);
    p.rect(0, 28, TILE, 1, LABD[3]);
    for (let x = 2; x < TILE; x += 8) p.rect(x, 30, 4, 1, TEAL[1]);
  }
  return p;
}

/** Generator: Kupferwicklungen hinter Gitterstäben; oben ein Bernsteinlicht, unten Warnstreifen. */
function labGen(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  p.rect(0, 0, TILE, TILE, LABD[2]);
  p.rect(0, 0, 1, TILE, LABD[4]);
  p.rect(31, 0, 1, TILE, LABD[0]);
  const y0 = upper ? 7 : 1,
    y1 = upper ? 31 : 23;
  p.rect(4, y0 - 1, 24, y1 - y0 + 2, LABD[0]);
  for (let y = y0; y < y1; y++) for (let x = 5; x < 27; x++) p.set(x, y, COPPER[[1, 3, 5, 3][y & 3] - (x === 5 || x === 26 ? 1 : 0)]);
  for (const x of [10, 16, 21]) p.rect(x, y0 - 1, 1, y1 - y0 + 2, LABD[1]);
  if (upper) {
    p.rect(0, 0, TILE, 2, LABD[4]);
    p.rect(0, 2, TILE, 1, LABD[0]);
    p.rect(13, 3, 6, 2, LED[2]);
  } else {
    hazard(p, 1, 25, 30, 4);
    p.rect(0, 29, TILE, 3, LABD[1]);
  }
  return p;
}

/** Konsole in der Wand: ein Schirm mit Messkurve, darunter das Pult. */
function labMonitor(): Pix {
  const p = labWall(2111, 0);
  p.rect(5, 3, 22, 15, LABD[0]);
  p.rect(6, 4, 20, 13, emi('#062a2e'));
  for (let x = 7; x < 25; x++) p.set(x, 11 + Math.round(Math.sin(x * 0.9) * (x > 12 && x < 20 ? 3.4 : 1)), BIO[3]);
  for (let k = 0; k < 3; k++) p.rect(7, 5 + k * 2, 4 + ((k * 7) % 5), 1, TEAL[2]);
  p.rect(22, 5, 3, 2, LED[3]);
  p.rect(4, 19, 24, 3, LABD[3]);
  p.rect(4, 19, 24, 1, LABD[5]);
  for (let x = 6; x < 26; x += 2) p.set(x, 20, x % 6 === 0 ? LED[2] : LABD[1]);
  return p;
}

/** Schott: zwei Stahlflügel mit Riegeln; unten Warnstreifen, oben (`upper`) das rote Sperrlicht. */
function labDoor(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) p.set(x, y, x === 15 || x === 16 ? LABR[0] : x === 14 || x === 17 ? LABR[4] : LABR[(y >> 2) & 1 ? 3 : 2]);
  }
  p.rect(0, 0, 2, TILE, LABD[1]);
  p.rect(30, 0, 2, TILE, LABD[1]);
  p.rect(2, 0, 1, TILE, LABD[4]);
  if (upper) {
    p.rect(0, 0, TILE, 4, LABD[1]);
    p.rect(0, 4, TILE, 1, LABD[4]);
    p.rect(9, 7, 14, 3, LABD[0]);
    p.rect(10, 8, 12, 1, BEACON);
  } else {
    hazard(p, 3, 22, 27, 6);
    p.rect(0, 28, TILE, 4, LABD[1]);
  }
  for (const y of upper ? [15, 25] : [5, 14]) {
    p.rect(10, y, 12, 3, LABD[4]);
    p.rect(10, y + 2, 12, 1, LABD[0]);
    p.rect(15, y, 2, 3, LABD[2]);
  }
  return p;
}

/** Sektorschild: Schablonenschrift auf hellem Feld, darunter ein Balken in der Farbe des Sektors. */
function labMark(text: string, bar: Col, seed: number): Pix {
  const p = labWall(seed, 2);
  p.rect(1, 7, 30, 17, LABD[1]);
  p.rect(2, 8, 28, 15, PANEL[5]);
  let cx = Math.floor((TILE - (text.length * 6 - 1)) / 2);
  for (const ch of text) {
    const g = FONT['f_' + ch];
    if (g) for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) if (g.has(i, j)) p.set(cx + i, 10 + j, LABD[0]);
    cx += 6;
  }
  p.rect(3, 19, 26, 3, bar);
  return p;
}

/**
 * Brutbehälter in der Wand: Nährlösung hinter Glas, darin hängt, was das Labor gezüchtet hat.
 * Zwei Kacheln hoch – unten Rumpf und Sockel, oben (`upper`) Kopf, Schläuche und Deckel.
 */
function labTank(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(upper ? 2122 : 2121);
  for (let y = 0; y < TILE; y++) {
    for (let x = 3; x < 29; x++) {
      const d = Math.abs(x - 15.5) / 13;
      p.set(x, y, d < 0.35 ? BIO[2] : d < 0.75 ? BIO[1] : BIO[0]);
    }
  }
  p.rect(0, 0, 3, TILE, LABD[2]);
  p.rect(2, 0, 1, TILE, LABD[4]);
  p.rect(29, 0, 3, TILE, LABD[2]);
  p.rect(29, 0, 1, TILE, LABD[0]);
  const dark = hex('#03170d');
  if (upper) {
    p.rect(0, 0, TILE, 5, LABD[2]);
    p.rect(0, 4, TILE, 1, LABD[4]);
    p.rect(0, 5, TILE, 1, LABD[0]);
    for (let x = 4; x < 28; x += 4) p.rect(x, 1, 2, 2, x & 4 ? HAZ[2] : LABD[0]);
    p.line(12, 6, 14, 13, dark);
    p.line(20, 6, 18, 13, dark);
    p.disc(16, 17, 5, 5.5, dark);
    p.rect(13, 16, 2, 2, BIO[4]);
    p.rect(18, 16, 2, 2, BIO[4]);
    p.disc(16, 28, 8, 5, dark);
  } else {
    p.disc(16, 5, 7.5, 8, dark);
    for (const [ax, bx] of [
      [8, 6],
      [9, 7],
      [23, 25],
      [24, 26],
    ]) {
      p.line(ax, 0, bx, 13, dark);
    }
    p.rect(12, 11, 3, 10, dark);
    p.rect(17, 11, 3, 10, dark);
    p.rect(11, 20, 4, 2, dark);
    p.rect(17, 20, 4, 2, dark);
    p.rect(0, 25, TILE, 7, LABD[2]);
    p.rect(0, 25, TILE, 1, LABD[4]);
    for (let x = 0; x < TILE; x++) if ((x + 1) % 8 < 5) p.set(x, 28, BIO[3]);
    p.rect(0, 31, TILE, 1, LABD[0]);
  }
  // Blasen steigen an den Rändern auf
  for (let k = 0; k < 8; k++) {
    const x = rng() < 0.5 ? 4 + Math.floor(rng() * 3) : 25 + Math.floor(rng() * 3);
    p.set(x, (upper ? 7 : 1) + Math.floor(rng() * 22), BIO[k % 3 === 0 ? 4 : 3]);
  }
  return p;
}

/** Sender einer Laserschranke: ein Gehäuse mit zwei roten Linsen zwischen Warnstreifen. */
function labEmitter(): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, LABR[x === 0 ? 4 : x === 31 ? 1 : 3]);
  hazard(p, 2, 0, 5, TILE);
  hazard(p, 25, 0, 5, TILE);
  p.rect(9, 0, 14, TILE, LABD[1]);
  p.rect(9, 0, 1, TILE, LABD[4]);
  p.rect(22, 0, 1, TILE, LABD[0]);
  for (const cy of [9.5, 23.5]) {
    p.disc(16, cy, 4.5, 4.5, LABD[4]);
    p.disc(16, cy, 3.4, 3.4, LABD[0]);
    p.disc(16, cy, 2.3, 2.3, emi('#a8140e'));
    p.disc(16, cy, 1.2, 1.2, BEACON);
  }
  return p;
}

/** Bodenplatten: vier je Kachel, verschraubt. kind 1 = Schleifspuren, 2 = Bodenklappe mit Warnecken. */
function labFloor(seed: number, kind: number, R: Col[] = LABR): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 15,
        ly = y & 15;
      let i = 2;
      if (lx === 15 || ly === 15) i = 0;
      else if (lx === 0 || ly === 0) i = 3;
      else if (rng() < 0.07) i = 1;
      p.set(x, y, R[i]);
    }
  }
  for (const ox of [0, 16]) {
    for (const oy of [0, 16]) {
      for (const [a, b] of [
        [2, 2],
        [13, 2],
        [2, 13],
        [13, 13],
      ]) {
        p.set(ox + a, oy + b, R[4]);
      }
    }
  }
  if (kind === 1) {
    for (let k = 0; k < 5; k++) {
      const x = 3 + Math.floor(rng() * 20),
        y = 3 + Math.floor(rng() * 24);
      p.line(x, y, x + 4 + Math.floor(rng() * 5), y + (rng() < 0.5 ? 1 : -1), R[1]);
    }
  } else if (kind === 2) {
    p.rect(8, 8, 16, 16, R[0]);
    p.rect(9, 9, 14, 14, R[3]);
    p.rect(10, 10, 12, 12, R[2]);
    for (const [x, y] of [
      [9, 9],
      [20, 9],
      [9, 20],
      [20, 20],
    ]) {
      p.rect(x, y, 3, 3, HAZ[2]);
    }
    p.rect(14, 15, 4, 2, R[0]);
  }
  return p;
}

/** Korridorboden mit Leitlinie: ein gestricheltes Lichtband, längs (`ew`: quer) durch die Kachel. */
function labLane(ew: boolean): Pix {
  const p = labFloor(2141, 0, LABD);
  for (let t = 0; t < TILE; t++) {
    const on = t % 16 < 11;
    for (const k of [14, 15, 16, 17]) {
      const c = k === 14 || k === 17 ? LABD[0] : on ? TEAL[k === 15 ? 3 : 2] : LABD[1];
      if (ew) p.set(t, k, c);
      else p.set(k, t, c);
    }
  }
  return p;
}

/** Schwelle einer Laserschranke: Warnstreifen, abgewetzt. */
function labHazard(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(2145);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) p.set(x, y, (x + y) % 16 < 8 ? HAZ[rng() < 0.14 ? 1 : 2] : LABD[rng() < 0.1 ? 2 : 1]);
  }
  for (let k = 0; k < 30; k++) p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), LABD[2]);
  return p;
}

/** Gitterrost über dem Kühlkreislauf: darunter glimmt es türkis. */
function labGrate(): Pix {
  const p = new Pix(TILE, TILE);
  const n = tileNoise(2147, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const hole = x % 4 >= 1 && x % 4 <= 2 && y % 4 >= 1 && y % 4 <= 2;
      if (hole) {
        const h = n((x + 0.5) / TILE, (y + 0.5) / TILE);
        p.set(x, y, TEAL[h > 0.62 ? 2 : h > 0.42 ? 1 : 0]);
      } else p.set(x, y, x % 4 === 0 && y % 4 === 0 ? LABD[5] : x % 4 === 3 || y % 4 === 3 ? LABD[1] : LABD[3]);
    }
  }
  for (let i = 0; i < TILE; i++) {
    for (const k of [0, 15, 16, 31]) {
      const c = k === 0 || k === 16 ? LABD[5] : LABD[0];
      p.set(i, k, c);
      p.set(k, i, c);
    }
  }
  return p;
}

/** Decke: Kassetten. kind 1 = mit Leuchte, 2 = mit Lüftungsgitter. */
function labCeil(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(2150 + kind);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 15,
        ly = y & 15;
      p.set(x, y, LABD[lx === 0 || ly === 0 ? 0 : lx === 1 || ly === 1 ? 3 : rng() < 0.05 ? 1 : 2]);
    }
  }
  if (kind === 1) {
    p.rect(5, 9, 22, 14, LABD[4]);
    p.rect(6, 10, 20, 12, emi('#9fe9f5'));
    p.rect(7, 11, 18, 10, emi('#ecffff'));
    p.rect(15, 10, 2, 12, emi('#9fe9f5'));
  } else if (kind === 2) {
    p.rect(8, 8, 16, 16, LABD[0]);
    for (let y = 10; y < 23; y += 3) {
      p.rect(9, y, 14, 1, LABD[4]);
      p.rect(9, y + 1, 14, 1, LABD[1]);
    }
  }
  return p;
}

/** Stahlstütze, rund und von links beleuchtet; unten Warnband und Fuß. */
function labPillar(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const sh = [1, 2, 3, 4, 5, 5, 4, 4, 3, 3, 3, 2, 2, 1, 1, 0];
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, LABR[sh[x >> 1]]);
  if (top) {
    p.rect(0, 5, TILE, 1, LABR[5]);
    p.rect(0, 6, TILE, 2, LABD[1]);
    p.rect(0, 24, TILE, 1, LABD[1]);
  } else {
    for (let y = 15; y < 21; y++) for (let x = 0; x < TILE; x++) p.set(x, y, (x + y) % 8 < 4 ? HAZ[x < 8 ? 3 : x > 22 ? 1 : 2] : LABD[0]);
    p.rect(0, 26, TILE, 6, LABD[2]);
    p.rect(0, 26, TILE, 1, LABD[4]);
    p.rect(0, 31, TILE, 1, LABD[0]);
    for (const x of [4, 12, 20, 28]) p.set(x, 28, LABD[5]);
  }
  return p;
}

/** Sockel eines Versuchstanks (ein halber Schritt hoch: von der Seite sieht man die untere Hälfte). */
function labSocket(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  p.rect(0, 0, TILE, TILE, LABD[2]);
  if (top) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const d = Math.hypot(x - 15.5, y - 15.5);
        if (x === 0 || y === 0) p.set(x, y, LABD[4]);
        else if (x === 31 || y === 31) p.set(x, y, LABD[0]);
        else if (d < 9.5) p.set(x, y, LABD[1]);
        else if (d < 11) p.set(x, y, LABD[0]);
        else if (d < 13) p.set(x, y, LABD[4]);
      }
    }
    for (const [x, y] of [
      [3, 3],
      [28, 3],
      [3, 28],
      [28, 28],
    ]) {
      p.set(x, y, TEAL[2]);
    }
  } else {
    p.rect(0, 16, TILE, 1, LABD[5]);
    p.rect(0, 17, TILE, 1, LABD[3]);
    for (let x = 0; x < TILE; x++) {
      if (x % 8 >= 5) continue;
      p.set(x, 21, TEAL[3]);
      p.set(x, 22, TEAL[1]);
    }
    for (let x = 4; x < 28; x += 3) p.rect(x, 25, 1, 4, LABD[0]);
    p.rect(0, 31, TILE, 1, LABD[0]);
  }
  return p;
}

/** Labortisch: von der Seite Schranktüren (untere Hälfte), von oben die Arbeitsfläche mit Gerät. */
function labBench(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 2162 : 2161);
  if (top) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) p.set(x, y, PANEL[x === 0 || y === 0 ? 5 : x === 31 || y === 31 ? 2 : rng() < 0.04 ? 3 : 4]);
    }
    // Petrischale, ein Ständer mit Röhrchen, Papier, ein Messkopf
    p.disc(8, 9, 4, 4, PANEL[2]);
    p.disc(8, 9, 3, 3, BIO[1]);
    p.set(7, 8, BIO[3]);
    p.rect(17, 5, 10, 7, LABD[2]);
    p.rect(18, 6, 8, 5, LABD[4]);
    [BIO[3], TEAL[3], VOLT].forEach((c, k) => p.rect(19 + k * 3, 7, 1, 3, c));
    p.rect(5, 19, 9, 8, PANEL[5]);
    for (let k = 0; k < 3; k++) p.rect(6, 21 + k * 2, 5 + k, 1, PANEL[2]);
    p.disc(23, 23, 3.5, 3.5, LABD[3]);
    p.disc(23, 23, 2, 2, TEAL[2]);
  } else {
    p.rect(0, 0, TILE, TILE, PANEL[2]);
    p.rect(0, 16, TILE, 2, PANEL[5]);
    p.rect(0, 18, TILE, 1, PANEL[1]);
    for (const ox of [0, 16]) {
      p.rect(ox + 1, 20, 14, 10, PANEL[3]);
      p.rect(ox + 1, 20, 14, 1, PANEL[4]);
      p.rect(ox + 14, 20, 1, 10, PANEL[1]);
      p.rect(ox + 10, 24, 3, 1, LABD[0]);
    }
    p.rect(0, 30, TILE, 2, LABD[1]);
  }
  return p;
}

/** Reaktorsäule: hinter einem Sichtschlitz glüht der Kern, darum liegen Spulenringe. */
function labCore(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, LABD[x < 2 ? 4 : x > 29 ? 0 : (x & 7) === 7 ? 1 : 2]);
  for (let y = 0; y < TILE; y++) {
    for (let x = 10; x < 22; x++) {
      const d = Math.abs(x - 15.5);
      p.set(x, y, TEAL[d < 1.5 ? 4 : d < 3.2 ? 3 : d < 4.8 ? 2 : 1]);
    }
  }
  p.rect(9, 0, 1, TILE, LABD[4]);
  p.rect(22, 0, 1, TILE, LABD[0]);
  for (const y of upper ? [4, 14, 24] : [3, 12]) {
    p.rect(5, y, 22, 3, LABD[3]);
    p.rect(5, y, 22, 1, LABD[5]);
    p.rect(5, y + 2, 22, 1, LABD[0]);
  }
  if (!upper) {
    p.rect(0, 20, TILE, 12, LABD[1]);
    p.rect(0, 20, TILE, 1, LABD[4]);
    hazard(p, 0, 23, TILE, 4);
    p.rect(0, 31, TILE, 1, LABD[0]);
  }
  return p;
}

/** Sturz über einer Korridormündung: ein dunkler Träger mit Warnstreifen. */
function labLintel(): Pix {
  const p = new Pix(TILE, TILE);
  p.rect(0, 0, TILE, TILE, LABD[2]);
  for (const y of [0, 16]) {
    p.rect(0, y, TILE, 1, LABD[5]);
    p.rect(0, y + 1, TILE, 1, LABD[3]);
    hazard(p, 0, y + 4, TILE, 8);
    p.rect(0, y + 15, TILE, 1, LABD[0]);
    for (let x = 3; x < TILE; x += 8) p.set(x, y + 13, LABD[5]);
  }
  return p;
}

// ---- Das Tech-Labor
export function laborTiles(list: Pix[]): void {
  list[T.LAB_WALL] = labWall(2001, 0);
  list[T.LAB_WALL2] = labWall(2002, 1);
  list[T.LAB_MID] = labWall(2003, 2);
  list[T.LAB_STRIP] = labWall(2004, 3);
  list[T.LAB_TOP] = labWall(2005, 4);
  list[T.LAB_PIPES] = labWall(2006, 5);
  list[T.LAB_WINDOW] = labWindow();
  list[T.LAB_SERVER] = labServer(2011, false);
  list[T.LAB_SERVER2] = labServer(2012, true);
  list[T.LAB_GEN] = labGen(false);
  list[T.LAB_GEN2] = labGen(true);
  list[T.LAB_MONITOR] = labMonitor();
  list[T.LAB_DOOR] = labDoor(false);
  list[T.LAB_DOOR2] = labDoor(true);
  list[T.LAB_MARK_N] = labMark('BRUT', BIO[3], 2021);
  list[T.LAB_MARK_S] = labMark('TOR', HAZ[3], 2022);
  list[T.LAB_MARK_W] = labMark('NETZ', TEAL[3], 2023);
  list[T.LAB_MARK_E] = labMark('VOLT', emi('#ffb52e'), 2024);
  list[T.LAB_TANK] = labTank(false);
  list[T.LAB_TANK2] = labTank(true);
  list[T.LAB_EMITTER] = labEmitter();
  list[T.LAB_FLOOR] = labFloor(2031, 0);
  list[T.LAB_FLOOR2] = labFloor(2032, 1);
  list[T.LAB_FLOOR3] = labFloor(2033, 2);
  list[T.LAB_CORR] = labFloor(2141, 0, LABD);
  list[T.LAB_LANE_NS] = labLane(false);
  list[T.LAB_LANE_EW] = labLane(true);
  list[T.LAB_HAZARD] = labHazard();
  list[T.LAB_GRATE] = labGrate();
  list[T.LAB_RUNE] = runeFloor(labFloor(2034, 0), LABR);
  list[T.LAB_CEIL] = labCeil(0);
  list[T.LAB_CEIL_LAMP] = labCeil(1);
  list[T.LAB_CEIL_VENT] = labCeil(2);
  list[T.LAB_PILLAR] = labPillar(false);
  list[T.LAB_PILLAR_TOP] = labPillar(true);
  list[T.LAB_SOCKET] = labSocket(false);
  list[T.LAB_SOCKET_TOP] = labSocket(true);
  list[T.LAB_BENCH] = labBench(false);
  list[T.LAB_BENCH_TOP] = labBench(true);
  list[T.LAB_CORE] = labCore(false);
  list[T.LAB_CORE2] = labCore(true);
  list[T.LAB_LINTEL] = labLintel();
}
