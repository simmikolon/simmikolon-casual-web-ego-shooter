// Kacheln des Forums (Turmsturm, Etage 4): das Geschoss für Besucher, wie man es Ende der Achtziger baute. Rosa Granit
// und Messing in der Lobby, weiße Kacheln mit einem Streifen Türkis in den Waschräumen, Mint und Pfirsich in der
// Cafeteria, Edelstahl in der Küche, Nussbaum und ein Zottelteppich im Aufenthaltsraum, Stoffpaneele in den
// Tagungsräumen, Burgund und Nussbaumlamellen im Saal.
//
// Wie in verwaltung.ts tragen die unteren Felder Sockel und Leisten; die oberen (…_UP) bleiben ruhig, weil jede Decke
// in anderer Höhe anschneidet. Weiß heißt hier: ein helles Grau – das Licht der Leuchten macht es erst weiß.
import { Pix, ramp, emi, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { tileNoise } from './common';
import { T, TILE } from './ids';
import { AMBER, BRASSP, EXIT, INK, RED, STEEL, bevel, grain, write } from './turm';

// ---------------------------------------------------------------- Farben

const WHITE = ramp('#505a60', '#7f8a91', '#a6b1b6', '#bcc6ca', '#ccd4d7', '#dde3e5');
const TURQ = ramp('#0b2f33', '#134a4e', '#1f6b6e', '#34908f', '#66b9b2');
/** Rosa Granit, schwarzer Granit */
const ROSE = ramp('#3a2b29', '#5a4441', '#7a5f59', '#927570', '#a88a82', '#c0a297');
const BLACK = ramp('#0c0d10', '#15171b', '#1f2227', '#2d3138', '#434852', '#6a717d');
const MINT = ramp('#29433c', '#3e6055', '#587d70', '#769a8b', '#96b5a6');
const PEACH = ramp('#5a3528', '#7f4d3a', '#a46a52', '#c48a6e', '#dcaa8d');
const CREAM = ramp('#5b5445', '#7d7460', '#9d937c', '#b8ae96', '#cdc4ad', '#ded7c3');
const INOX = ramp('#23282d', '#3a4249', '#566069', '#77828c', '#98a3ac', '#bcc5cc');
const QUAR = ramp('#2a1512', '#44221b', '#5e3125', '#763f30', '#8c5140');
const WALNUT = ramp('#1a0f0a', '#2c1910', '#412617', '#573421', '#6f452d', '#8a5b3d');
const SHAG = ramp('#24150e', '#3a2115', '#54311c', '#6f4424');
const ORANGE = ramp('#6a2c0c', '#9a4512', '#c5651e', '#e08a3a');
const MUSTARD = ramp('#4c390c', '#7a5d16', '#a88424', '#cfab42');
const SLATEB = ramp('#1a1f29', '#262d3a', '#343d4d', '#454f62', '#596479', '#717d92');
const FABRICP = ramp('#33363c', '#494d55', '#60656e', '#777d86', '#8f959d');
const BURG = ramp('#1c070c', '#300d14', '#4a1520', '#66202e', '#84303f', '#a34a56');
const FELT = ramp('#08301f', '#0d4a30', '#146542', '#1f8155');
const LEATHERT = ramp('#1c0f08', '#351d10', '#542f19', '#754424', '#965c35');
const PAPER = 0xe4e0d2;
const TUBE = [emi('#a9c4cf'), emi('#d7ecf3'), emi('#f7fdff')];

const pick = (R: Col[], i: number): Col => R[Math.max(0, Math.min(R.length - 1, i))];

/** Kachelspiegel: Fliesen von n Pixeln, jede mit Glanzkante, dazwischen Fugen */
function tiled(p: Pix, R: Col[], base: number, n: number, seed: number, grout: Col, x0 = 0, y0 = 0, w = TILE, h = TILE): void {
  const rng = mulberry32(seed);
  for (let y = y0; y < y0 + h; y += n) {
    for (let x = x0; x < x0 + w; x += n) {
      const c = base + (rng() < 0.16 ? -1 : 0);
      p.rect(x, y, n, n, grout);
      p.rect(x + 1, y + 1, n - 1, n - 1, pick(R, c));
      p.rect(x + 1, y + 1, n - 1, 1, pick(R, c + 1));
      p.set(x + 1, y + 2, pick(R, c + 1));
    }
  }
}

/** Gebürsteter Edelstahl: waagerechte Schlieren */
function inox(p: Pix, x: number, y: number, w: number, h: number, base: number, seed: number): void {
  const rng = mulberry32(seed);
  for (let j = 0; j < h; j++) {
    let c = base;
    for (let i = 0; i < w; i++) {
      if (rng() < 0.16) c = base - 1 + Math.floor(rng() * 3);
      p.set(x + i, y + j, pick(INOX, c));
    }
  }
}

/** Nussbaum: stehende Maserung */
function walnut(p: Pix, x: number, y: number, w: number, h: number, base: number, seed: number, upright = true): void {
  const rng = mulberry32(seed);
  for (let a = 0; a < (upright ? w : h); a++) {
    let c = base;
    for (let b = 0; b < (upright ? h : w); b++) {
      if (rng() < 0.12) c = base - 1 + Math.floor(rng() * 3);
      p.set(x + (upright ? a : b), y + (upright ? b : a), pick(WALNUT, c));
    }
  }
}

/** Granit: Körner in drei Tönen, poliert */
function granite(p: Pix, R: Col[], base: number, seed: number, x0 = 0, y0 = 0, w = TILE, h = TILE): void {
  const rng = mulberry32(seed);
  const n = tileNoise(seed, 3, 3);
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const r = rng();
      const m = n((x + 0.5) / TILE, (y + 0.5) / TILE);
      p.set(x, y, pick(R, base + (r < 0.03 ? -2 : r < 0.17 ? -1 : r > 0.94 ? 1 : 0) + (m > 0.66 ? 1 : 0)));
    }
  }
}

const skirt = (p: Pix, c: Col, h = 4): void => {
  p.rect(0, 31 - h, TILE, h, c);
  p.rect(0, 31, TILE, 1, INK);
};

// ---------------------------------------------------------------- Waschräume

/** Weiße Kacheln vom Boden bis zur Decke, auf Hüfthöhe ein doppelter Streifen in Türkis. */
function wcWall(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  tiled(p, WHITE, 4, 8, upper ? 7002 : 7001, WHITE[2]);
  if (upper) return p;
  p.rect(0, 16, TILE, 4, TURQ[3]);
  p.rect(0, 16, TILE, 1, TURQ[4]);
  for (let x = 0; x < TILE; x += 4) p.rect(x, 16, 1, 4, TURQ[1]);
  p.rect(0, 21, TILE, 1, TURQ[2]);
  p.rect(0, 28, TILE, 3, WHITE[2]);
  p.rect(0, 28, TILE, 1, WHITE[4]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Bodenmosaik, blank gewischt. drain: mit einem Ablauf aus Messing. */
function wcFloor(drain: boolean): Pix {
  const p = new Pix(TILE, TILE);
  tiled(p, WHITE, 4, 8, drain ? 7012 : 7011, WHITE[2]);
  // an jeder zweiten Kreuzung ein türkises Steinchen
  for (const [x, y] of [
    [0, 0],
    [16, 16],
  ]) for (let j = -2; j <= 2; j++) for (let i = -2 + Math.abs(j); i <= 2 - Math.abs(j); i++) p.set((x + i + TILE) % TILE, (y + j + TILE) % TILE, TURQ[2]);
  if (drain) {
    p.rect(11, 11, 10, 10, INOX[1]);
    bevel(p, 11, 11, 10, 10, INOX[5], INOX[0]);
    for (let y = 13; y < 20; y += 2) for (let x = 13; x < 19; x += 2) p.set(x, y, INK);
  }
  return p;
}

/** Spiegel über den Waschtischen: oben die Röhre, im Glas der helle Raum. */
function mirror(): Pix {
  const p = wcWall(false);
  p.rect(1, 0, 30, 15, INOX[2]);
  for (let y = 4; y < 14; y++) {
    for (let x = 2; x < 30; x++) {
      const d = (x + y * 2) % 23;
      p.set(x, y, d < 3 ? WHITE[5] : d < 5 ? WHITE[4] : y > 10 ? SLATEB[4] : pick(SLATEB, 5));
    }
  }
  p.rect(2, 11, 28, 1, WHITE[3]);
  bevel(p, 1, 3, 30, 12, INOX[5], INOX[0]);
  p.rect(2, 0, 28, 3, TUBE[1]);
  p.rect(2, 1, 28, 1, TUBE[2]);
  for (const x of [1, 30]) p.rect(x, 0, 1, 3, INOX[1]);
  // darunter: Seifenspender
  p.rect(23, 17, 4, 6, INOX[4]);
  p.rect(23, 17, 4, 1, INOX[5]);
  p.set(24, 23, INOX[1]);
  return p;
}

/** Waschtisch: weiße Platte, darunter Schürze, Siphon und Schatten. */
function basin(): Pix {
  const p = new Pix(TILE, TILE);
  // (das Möbel ist einen halben Schritt hoch: zu sehen ist die untere Hälfte)
  p.rect(0, 0, TILE, TILE, INK);
  p.rect(0, 16, TILE, 5, WHITE[4]);
  p.rect(0, 16, TILE, 1, WHITE[5]);
  p.rect(0, 20, TILE, 1, WHITE[2]);
  p.rect(0, 21, TILE, 10, BLACK[2]);
  tiled(p, WHITE, 1, 4, 7031, WHITE[0], 0, 24, TILE, 8);
  p.rect(14, 21, 3, 6, INOX[4]);
  p.rect(14, 26, 9, 2, INOX[3]);
  p.rect(14, 21, 1, 6, INOX[5]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

function basinTop(): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, WHITE, 4, 7032, 0.04);
  p.disc(16, 17, 11, 9, WHITE[2]);
  p.disc(16, 17.6, 10, 8, WHITE[5]);
  p.disc(16, 18, 7.5, 5.5, WHITE[4]);
  p.disc(16, 18, 1.8, 1.4, INOX[1]);
  p.rect(15, 5, 3, 6, INOX[4]);
  p.rect(15, 5, 1, 6, INOX[5]);
  for (const x of [11, 20]) p.disc(x + 0.5, 6, 1.6, 1.6, INOX[4]);
  p.rect(0, 0, TILE, 1, WHITE[2]);
  p.rect(0, 0, 1, TILE, WHITE[3]);
  return p;
}

/** Toilettenkabine: lackierte Tür zwischen zwei Pfosten, unten ein Spalt, am Riegel die Anzeige. */
function stall(busy: boolean): Pix {
  const p = new Pix(TILE, TILE);
  p.rect(0, 0, TILE, TILE, WHITE[1]);
  p.rect(3, 1, 26, 26, TURQ[2]);
  grainOn(p, 3, 1, 26, 26, TURQ, 2, busy ? 7042 : 7041);
  bevel(p, 3, 1, 26, 26, TURQ[4], TURQ[0]);
  for (const x of [0, 29]) {
    p.rect(x, 0, 3, 28, WHITE[4]);
    p.rect(x, 0, 1, 28, WHITE[5]);
    p.rect(x + 2, 0, 1, 28, WHITE[1]);
  }
  p.rect(0, 0, TILE, 1, INOX[4]);
  // Riegel mit Anzeige, Haken
  p.rect(23, 12, 5, 6, INOX[4]);
  p.rect(23, 12, 5, 1, INOX[5]);
  p.rect(24, 14, 3, 2, busy ? 0xb03028 : 0x3aa05a);
  p.rect(5, 5, 1, 3, INOX[3]);
  // der Spalt: dahinter Dunkel und ein Streifen Boden
  p.rect(3, 27, 26, 4, BLACK[1]);
  p.rect(3, 30, 26, 1, WHITE[1]);
  if (busy) {
    // jemand sitzt noch darin – oder nur seine Schuhe
    p.rect(11, 28, 4, 2, 0x2a1a12);
    p.rect(17, 28, 4, 2, 0x2a1a12);
  }
  for (const x of [1, 30]) p.rect(x, 28, 1, 3, INOX[3]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Rauschen in einem Ausschnitt */
function grainOn(p: Pix, x0: number, y0: number, w: number, h: number, R: Col[], base: number, seed: number): void {
  const rng = mulberry32(seed);
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) p.set(x, y, pick(R, base + (rng() < 0.05 ? -1 : 0)));
}

/** Trennwand zwischen zwei Kabinen, von der offenen aus gesehen: Papierrolle und was man so an Wände schreibt. */
function stallSide(): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, WHITE, 3, 7051, 0.04);
  p.rect(0, 0, TILE, 2, INOX[4]);
  p.rect(0, 27, TILE, 4, BLACK[1]);
  p.rect(0, 26, TILE, 1, WHITE[1]);
  p.rect(18, 15, 7, 6, INOX[3]);
  p.rect(19, 16, 5, 4, WHITE[5]);
  p.rect(20, 20, 3, 4, WHITE[5]);
  p.rect(18, 15, 7, 1, INOX[5]);
  // Gekritzel
  p.line(5, 8, 8, 6, 0x2c4a7a);
  p.line(8, 6, 9, 10, 0x2c4a7a);
  p.line(11, 9, 14, 7, 0x2c4a7a);
  p.line(6, 13, 12, 12, 0x7a2c2c);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

function stallBack(): Pix {
  const p = wcWall(false);
  // Spülkasten und Rohr
  p.rect(8, 6, 16, 8, WHITE[5]);
  p.rect(8, 6, 16, 1, 0xe4eaec);
  p.rect(8, 13, 16, 1, WHITE[2]);
  p.rect(14, 4, 4, 2, INOX[4]);
  p.rect(15, 14, 2, 8, INOX[4]);
  return p;
}

/** Offene Dusche: Kacheln in Türkis, Brause, Hebel, ein nasser Schatten am Fuß. */
function shower(): Pix {
  const p = new Pix(TILE, TILE);
  tiled(p, TURQ, 3, 8, 7061, TURQ[1]);
  p.rect(15, 3, 2, 20, INOX[4]);
  p.rect(15, 3, 1, 20, INOX[5]);
  p.rect(11, 2, 10, 2, INOX[5]);
  p.rect(11, 4, 10, 1, INOX[1]);
  p.rect(12, 17, 8, 3, INOX[4]);
  p.rect(12, 17, 8, 1, INOX[5]);
  p.set(13, 18, 0xb03028);
  p.set(18, 18, 0x2c5ab0);
  p.rect(0, 27, TILE, 4, TURQ[1]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Spinde: drei schmale Türen, eine steht einen Spalt offen. */
function locker(): Pix {
  const p = new Pix(TILE, TILE);
  const B = ramp('#1d3038', '#2c4650', '#3e606c', '#557c88', '#749aa5');
  p.rect(0, 0, TILE, TILE, B[2]);
  for (let k = 0; k < 3; k++) {
    const x = k * 11,
      w = k === 2 ? 10 : 11;
    bevel(p, x, 0, w, 30, B[4], B[0]);
    for (const y of [4, 6, 8]) p.rect(x + 3, y, w - 6, 1, B[0]);
    p.rect(x + 3, 12, w - 6, 3, PAPER);
    p.rect(x + w - 4, 17, 2, 4, INOX[4]);
    p.set(x + w - 4, 19, INOX[1]);
  }
  p.rect(20, 1, 1, 28, INK);
  p.rect(0, 30, TILE, 1, B[0]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

// ---------------------------------------------------------------- Decken, Leisten

/** Glatte weiße Metalldecke. kind 1 = eingelassene Leuchte, 2 = Lüftung. */
function cleanCeil(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, WHITE, 4, 7101 + kind, 0.02);
  p.rect(0, 0, TILE, 1, WHITE[1]);
  p.rect(0, 0, 1, TILE, WHITE[1]);
  p.rect(1, 1, 31, 1, WHITE[5]);
  p.rect(1, 1, 1, 31, WHITE[5]);
  if (kind === 1) {
    p.rect(3, 9, 26, 14, INOX[3]);
    p.rect(4, 10, 24, 12, TUBE[1]);
    for (const y of [12, 17]) p.rect(4, y, 24, 3, TUBE[2]);
    for (let x = 6; x < 28; x += 4) p.rect(x, 10, 1, 12, TUBE[0]);
  } else if (kind === 2) {
    p.disc(16, 16, 9, 9, WHITE[2]);
    for (const r of [8, 6, 4, 2]) p.disc(16, 16, r, r, r % 4 === 0 ? WHITE[1] : WHITE[4]);
  }
  return p;
}

/** Kassettendecke hoch über der Lobby: tiefe Felder zwischen Balken aus Messing und Rosé. lamp: im Feld eine Leuchte. */
function coffer(lamp: boolean): Pix {
  const p = new Pix(TILE, TILE);
  p.rect(0, 0, TILE, TILE, ROSE[1]);
  grainOn(p, 5, 5, 22, 22, ROSE, 1, 7111);
  p.rect(5, 5, 22, 3, ROSE[0]);
  p.rect(5, 5, 3, 22, ROSE[0]);
  p.rect(0, 0, TILE, 4, ROSE[4]);
  p.rect(0, 0, 4, TILE, ROSE[4]);
  p.rect(28, 0, 4, TILE, ROSE[3]);
  p.rect(0, 28, TILE, 4, ROSE[3]);
  bevel(p, 4, 4, 24, 24, BRASSP[1], BRASSP[4]);
  if (lamp) {
    p.disc(16, 16, 7.5, 7.5, BRASSP[3]);
    p.disc(16, 16, 6, 6, emi('#ffe2b0'));
    p.disc(16, 16, 3.4, 3.4, emi('#fff8ea'));
  }
  return p;
}

const trim = (): Pix => {
  const p = new Pix(TILE, TILE);
  inox(p, 0, 0, TILE, TILE, 4, 7121);
  for (let y = 0; y < TILE; y += 4) p.rect(0, y, TILE, 1, INOX[1]);
  for (let y = 1; y < TILE; y += 4) p.rect(0, y, TILE, 1, INOX[5]);
  return p;
};

const jamb = (): Pix => {
  const p = new Pix(TILE, TILE);
  inox(p, 0, 0, TILE, TILE, 3, 7122);
  for (const x of [0, 15, 30]) {
    p.rect(x, 0, 1, TILE, INOX[5]);
    p.rect(x + 1, 0, 1, TILE, INOX[1]);
  }
  return p;
};

// ---------------------------------------------------------------- Lobby

/** Rosa Granit in großen Platten; unten ein Sockel aus schwarzem Granit unter einer Messingleiste. */
function stone(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  granite(p, ROSE, 3, upper ? 7202 : 7201);
  p.rect(0, 0, TILE, 1, ROSE[1]);
  p.rect(0, 1, TILE, 1, ROSE[5]);
  p.rect(0, 0, 1, TILE, ROSE[1]);
  p.rect(1, 0, 1, TILE, ROSE[4]);
  if (upper) {
    p.rect(0, 16, TILE, 1, BRASSP[3]);
    p.rect(0, 17, TILE, 1, BRASSP[0]);
    return p;
  }
  granite(p, BLACK, 2, 7203, 0, 24, TILE, 7);
  p.rect(0, 22, TILE, 2, BRASSP[3]);
  p.rect(0, 22, TILE, 1, BRASSP[4]);
  p.rect(0, 24, TILE, 1, BLACK[0]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Polierter Boden: helle und dunklere Platten im Wechsel, in der Mitte der hellen ein schwarzer Rhombus. */
function lobbyFloor(dark: boolean): Pix {
  const p = new Pix(TILE, TILE);
  granite(p, ROSE, dark ? 2 : 4, dark ? 7212 : 7211);
  // Spiegelungen: schräge helle Schlieren
  const rng = mulberry32(dark ? 7214 : 7213);
  for (let k = 0; k < 4; k++) {
    const x = Math.floor(rng() * 26),
      y = Math.floor(rng() * 26);
    for (let j = 0; j < 5; j++) p.set(x + j, y + 5 - j, pick(ROSE, dark ? 3 : 5));
  }
  if (!dark) {
    for (let y = -5; y <= 5; y++) for (let x = -5 + Math.abs(y); x <= 5 - Math.abs(y); x++) p.set(16 + x, 16 + y, Math.abs(x) + Math.abs(y) === 5 ? BRASSP[3] : BLACK[2]);
  }
  p.rect(0, 0, TILE, 1, BRASSP[1]);
  p.rect(0, 0, 1, TILE, BRASSP[1]);
  return p;
}

/** Schwarzer Granit: die Scheibe, über die das Wasser läuft, und der Empfangstresen. */
function slate(seed: number): Pix {
  const p = new Pix(TILE, TILE);
  granite(p, BLACK, 2, seed);
  for (const y of [0, 16]) p.rect(0, y, TILE, 1, BLACK[0]);
  p.rect(0, 1, TILE, 1, BLACK[4]);
  p.rect(0, 0, 1, TILE, BLACK[0]);
  return p;
}

/** Beckenrand: schwarzer Granit, an der Wasserlinie hell gescheuert. */
function poolRim(): Pix {
  const p = slate(7222);
  p.rect(0, 0, TILE, 2, BLACK[5]);
  p.rect(0, 2, TILE, 1, BLACK[1]);
  p.rect(0, 5, TILE, 1, TURQ[2]);
  return p;
}

/** Empfang: Rosé auf schwarzem Granit, dazwischen Messing. */
function desk(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  granite(p, BLACK, 2, top ? 7232 : 7231);
  if (top) {
    p.rect(0, 0, TILE, 1, BLACK[5]);
    p.rect(0, 0, 1, TILE, BLACK[4]);
    return p;
  }
  granite(p, ROSE, 3, 7233, 0, 19, TILE, 8);
  for (const y of [18, 27]) {
    p.rect(0, y, TILE, 1, BRASSP[4]);
    p.rect(0, y + 1, TILE, 1, BRASSP[1]);
  }
  p.rect(0, 16, TILE, 1, BLACK[5]);
  for (const x of [0, 16]) p.rect(x, 20, 1, 7, ROSE[1]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Lederbank auf Messingfüßen. */
function bench(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 7242 : 7241);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, LEATHERT[rng() < 0.08 ? 3 : 2]);
  if (top) {
    for (const k of [0, 16]) {
      p.rect(0, k, TILE, 1, LEATHERT[0]);
      p.rect(0, k + 1, TILE, 1, LEATHERT[4]);
      p.rect(k, 0, 1, TILE, LEATHERT[0]);
    }
    for (const x of [8, 24]) for (const y of [8, 24]) p.set(x, y, LEATHERT[0]);
    return p;
  }
  p.rect(0, 16, TILE, 1, LEATHERT[4]);
  for (const x of [0, 16]) p.rect(x, 17, 1, 7, LEATHERT[0]);
  p.rect(0, 24, TILE, 2, BRASSP[2]);
  p.rect(0, 24, TILE, 1, BRASSP[4]);
  p.rect(0, 26, TILE, 5, BLACK[0]);
  for (const x of [3, 27]) p.rect(x, 26, 2, 5, BRASSP[3]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Vitrine: Sockel aus Nussbaum, die Platte von unten beleuchtet. */
function vitrine(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  if (top) {
    p.rect(0, 0, TILE, TILE, WALNUT[3]);
    for (let y = 2; y < 30; y++) for (let x = 2; x < 30; x++) p.set(x, y, (x + y) & 1 ? WHITE[4] : WHITE[5]);
    bevel(p, 1, 1, 30, 30, BRASSP[4], BRASSP[1]);
    return p;
  }
  walnut(p, 0, 0, TILE, TILE, 3, 7251);
  p.rect(0, 16, TILE, 2, TUBE[1]);
  p.rect(0, 18, TILE, 1, BRASSP[3]);
  p.rect(9, 21, 14, 5, BRASSP[3]);
  p.rect(9, 21, 14, 1, BRASSP[4]);
  for (const y of [23, 24]) p.rect(11, y, 10 - (y & 1) * 3, 1, BRASSP[0]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

// ---------------------------------------------------------------- Cafeteria und Küche

/** Kunststoffboden im Schachbrett: Creme und Mint, mit Sprenkeln. */
function cafeFloor(mint: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const R = mint ? MINT : CREAM;
  grain(p, R, 3, mint ? 7302 : 7301, 0.06);
  const rng = mulberry32(7303 + (mint ? 1 : 0));
  for (let k = 0; k < 14; k++) p.rect(Math.floor(rng() * 31), Math.floor(rng() * 31), 1 + Math.floor(rng() * 2), 1, rng() < 0.5 ? PEACH[2] : mint ? CREAM[4] : MINT[2]);
  p.rect(0, 0, TILE, 1, R[1]);
  p.rect(0, 0, 1, TILE, R[1]);
  return p;
}

/** Wand der Cafeteria: oben Creme, unten pfirsichfarbene Kacheln, dazwischen ein Zickzack. memphis: mit den Formen der Zeit. */
function cafeWall(memphis: boolean): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, CREAM, 4, 7311, 0.04);
  tiled(p, PEACH, 3, 8, 7312, PEACH[1], 0, 16, TILE, 16);
  p.rect(0, 14, TILE, 3, TURQ[2]);
  for (let x = 0; x < TILE; x++) p.set(x, 14 + Math.abs((x % 6) - 3 < 0 ? 3 - (x % 6) : (x % 6) - 3) * 0.99, CREAM[5]);
  if (memphis) {
    p.tri(4, 11, 12, 11, 8, 4, ORANGE[2]);
    p.disc(22, 6, 3.6, 3.6, TURQ[3]);
    p.disc(22, 6, 1.6, 1.6, CREAM[4]);
    for (const [x, y] of [
      [15, 3],
      [14, 10],
      [28, 11],
      [2, 2],
    ]) p.rect(x, y, 2, 1, BURG[4]);
    p.line(26, 2, 28, 4, MUSTARD[2]);
    p.line(28, 4, 30, 2, MUSTARD[2]);
  }
  skirt(p, TURQ[1], 3);
  return p;
}

/** Oberes Feld: ein breites Band aus Kreisen und Wellen, wie es ein Grafiker 1987 für modern hielt. */
function cafeUp(): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, CREAM, 4, 7321, 0.04);
  p.rect(0, 14, TILE, 12, TURQ[2]);
  p.rect(0, 14, TILE, 1, TURQ[4]);
  p.rect(0, 25, TILE, 1, TURQ[0]);
  for (let x = 0; x < TILE; x++) {
    const y = 20 + Math.sin((x / TILE) * Math.PI * 2) * 3;
    p.rect(x, y, 1, 2, PEACH[4]);
  }
  p.disc(8, 23, 1.6, 1.6, MUSTARD[3]);
  p.disc(24, 17, 1.6, 1.6, ORANGE[3]);
  return p;
}

/** Ausgabe: Edelstahl mit Tablettschiene, dahinter glimmt die Wärmelampe. */
function line(): Pix {
  const p = new Pix(TILE, TILE);
  inox(p, 0, 16, TILE, 16, 3, 7331);
  p.rect(0, 16, TILE, 1, INOX[5]);
  p.rect(0, 17, TILE, 1, emi('#ff9a4a'));
  for (const y of [19, 21]) {
    p.rect(0, y, TILE, 1, INOX[5]);
    p.rect(0, y + 1, TILE, 1, INOX[0]);
  }
  for (const x of [0, 16]) p.rect(x, 23, 1, 8, INOX[1]);
  for (const x of [1, 17]) p.rect(x, 23, 1, 8, INOX[5]);
  p.rect(0, 28, TILE, 3, INOX[0]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Oberseite der Ausgabe: Wannen mit Essen – oder ein Stapel Tabletts. */
function lineTop(trays: boolean): Pix {
  const p = new Pix(TILE, TILE);
  inox(p, 0, 0, TILE, TILE, 4, 7332);
  if (trays) {
    p.rect(5, 6, 22, 18, BURG[2]);
    bevel(p, 5, 6, 22, 18, BURG[5], BURG[0]);
    p.rect(8, 9, 16, 12, BURG[3]);
    p.disc(13, 15, 4, 4, WHITE[5]);
    p.disc(13, 15, 2.6, 2.6, WHITE[4]);
    p.rect(20, 11, 1, 8, INOX[5]);
    return p;
  }
  const FOOD: [number, number, Col[]][] = [
    [2, 3, ramp('#7a2c12', '#a8451c', '#cf6a30')],
    [17, 3, ramp('#2c5a1c', '#458030', '#6aa648')],
    [2, 17, ramp('#8a6a20', '#b8923a', '#dcbc62')],
    [17, 17, ramp('#8a8068', '#b4aa90', '#d8d0ba')],
  ];
  const rng = mulberry32(7333);
  for (const [x, y, C] of FOOD) {
    p.rect(x, y, 13, 12, INOX[1]);
    for (let j = 1; j < 11; j++) for (let i = 1; i < 12; i++) p.set(x + i, y + j, C[Math.floor(rng() * 3)]);
    bevel(p, x, y, 13, 12, INOX[1], INOX[5]);
  }
  return p;
}

/** Runder Tisch auf einem Fuß: von der Seite sieht man vor allem den Schatten darunter. */
function cafeTable(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  if (top) {
    grain(p, CREAM, 4, 7342, 0.05);
    const rng = mulberry32(7343);
    for (let k = 0; k < 16; k++) p.line(rng() * 28 + 1, rng() * 28 + 1, rng() * 28 + 1, rng() * 2, CREAM[4]);
    bevel(p, 0, 0, TILE, TILE, TURQ[4], TURQ[1]);
    bevel(p, 1, 1, 30, 30, INOX[5], INOX[2]);
    // Serviettenspender, ein Becher
    p.rect(13, 13, 6, 5, INOX[3]);
    p.rect(14, 14, 4, 3, WHITE[5]);
    p.disc(23, 9, 2.4, 2.4, WHITE[5]);
    p.disc(23, 9, 1.5, 1.5, 0x3a2012);
    return p;
  }
  p.rect(0, 0, TILE, TILE, BLACK[0]);
  p.rect(0, 16, TILE, 3, TURQ[3]);
  p.rect(0, 16, TILE, 1, TURQ[4]);
  p.rect(0, 18, TILE, 1, INOX[4]);
  p.rect(0, 19, TILE, 12, BLACK[1]);
  p.rect(14, 19, 4, 10, INOX[3]);
  p.rect(14, 19, 1, 10, INOX[5]);
  p.rect(7, 29, 18, 2, INOX[2]);
  p.rect(7, 29, 18, 1, INOX[4]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Klinker: rutschfest, dunkelrot, in den Fugen steht das Fett von zehn Jahren. */
function quarry(): Pix {
  const p = new Pix(TILE, TILE);
  tiled(p, QUAR, 2, 8, 7351, QUAR[0]);
  const rng = mulberry32(7352);
  for (let k = 0; k < 20; k++) p.set(rng() * TILE, rng() * TILE, QUAR[4]);
  return p;
}

/** Küchenwand: weiße Kacheln, ein Bord aus Edelstahl, daran Kellen und Pfannen. */
function kitchenWall(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  tiled(p, WHITE, 3, 8, upper ? 7362 : 7361, WHITE[1]);
  if (upper) return p;
  p.rect(0, 5, TILE, 2, INOX[4]);
  p.rect(0, 5, TILE, 1, INOX[5]);
  p.rect(0, 7, TILE, 1, INOX[1]);
  p.disc(6, 13, 3.6, 3.6, BLACK[2]);
  p.disc(6, 13, 2.4, 2.4, BLACK[3]);
  p.rect(5, 7, 2, 3, BLACK[2]);
  p.rect(14, 7, 1, 8, INOX[4]);
  p.disc(14.5, 16, 2, 1.6, INOX[3]);
  p.rect(19, 7, 1, 7, INOX[4]);
  p.rect(18, 13, 3, 4, INOX[3]);
  p.disc(27, 12, 3, 3, INOX[2]);
  p.disc(27, 12, 2, 2, INOX[4]);
  p.rect(26, 7, 1, 3, INOX[3]);
  skirt(p, INOX[1], 3);
  return p;
}

function stove(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  inox(p, 0, 0, TILE, TILE, top ? 3 : 2, top ? 7372 : 7371);
  if (top) {
    for (const [x, y] of [
      [8, 8],
      [24, 8],
      [8, 24],
      [24, 24],
    ]) {
      p.disc(x, y, 6, 6, BLACK[1]);
      p.disc(x, y, 4, 4, x === 24 && y === 8 ? emi('#ff5a1a') : BLACK[3]);
      p.disc(x, y, 2, 2, x === 24 && y === 8 ? emi('#ffb050') : BLACK[1]);
    }
    return p;
  }
  p.rect(0, 16, TILE, 4, INOX[4]);
  for (const x of [4, 10, 16, 22, 28]) {
    p.disc(x, 18, 1.6, 1.6, BLACK[1]);
    p.set(x, 17, INOX[5]);
  }
  p.rect(3, 21, 26, 9, BLACK[1]);
  bevel(p, 3, 21, 26, 9, INOX[4], INOX[0]);
  p.rect(6, 22, 20, 1, INOX[5]);
  p.rect(7, 25, 18, 3, 0x3a1a0c);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

function fridge(): Pix {
  const p = new Pix(TILE, TILE);
  inox(p, 0, 0, TILE, TILE, 4, 7381);
  for (const x of [0, 16]) {
    bevel(p, x, 2, 16, 27, INOX[5], INOX[1]);
    p.rect(x + (x ? 2 : 12), 8, 2, 13, INOX[1]);
    p.rect(x + (x ? 2 : 12), 8, 1, 13, INOX[5]);
  }
  p.rect(5, 4, 6, 3, BLACK[1]);
  p.rect(6, 5, 1, 1, EXIT[2]);
  p.rect(8, 5, 2, 1, EXIT[1]);
  p.rect(20, 5, 7, 5, PAPER);
  p.rect(21, 6, 5, 1, STEEL[3]);
  p.rect(21, 8, 3, 1, STEEL[3]);
  p.rect(0, 29, TILE, 2, INOX[0]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

function prep(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  inox(p, 0, 0, TILE, TILE, 4, top ? 7392 : 7391);
  if (top) {
    p.rect(0, 0, TILE, 1, INOX[5]);
    p.rect(0, 0, 1, TILE, INOX[5]);
    return p;
  }
  p.rect(0, 16, TILE, 2, INOX[5]);
  p.rect(0, 18, TILE, 13, BLACK[1]);
  p.rect(0, 26, TILE, 2, INOX[3]);
  // Töpfe auf dem unteren Bord
  p.rect(4, 21, 8, 5, INOX[3]);
  p.rect(4, 21, 8, 1, INOX[5]);
  p.rect(17, 20, 10, 6, INOX[2]);
  p.rect(17, 20, 10, 1, INOX[4]);
  for (const x of [0, 30]) p.rect(x, 18, 2, 13, INOX[4]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Kühlraum: isolierte Paneele, an den Kanten Reif. */
function cold(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const C = ramp('#4a606c', '#69828f', '#869fab', '#a2b9c3', '#c3d6dd');
  grain(p, C, 2, upper ? 7402 : 7401, 0.05);
  for (const x of [0, 16]) {
    p.rect(x, 0, 1, TILE, C[0]);
    p.rect(x + 1, 0, 1, TILE, C[4]);
  }
  const rng = mulberry32(7403);
  for (let k = 0; k < 60; k++) {
    const x = Math.floor(rng() * TILE),
      y = upper ? Math.floor(rng() * rng() * 14) : 31 - Math.floor(rng() * rng() * 16);
    p.set(x, y, C[4]);
    if (rng() < 0.5) p.set(x + 1, y, C[3]);
  }
  if (!upper) p.rect(0, 31, TILE, 1, C[0]);
  return p;
}

// ---------------------------------------------------------------- Technik

/** Technikraum: Sichtbeton, darüber Rohre in Signalfarben. */
function tech(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const C = ramp('#25272a', '#383b3f', '#4d5156', '#63686e', '#7b8187');
  grain(p, C, 2, upper ? 7502 : 7501, 0.1);
  const pipe = (y: number, h: number, R: Col[]): void => {
    p.rect(0, y, TILE, h, R[1]);
    p.rect(0, y, TILE, 1, R[2]);
    p.rect(0, y + h - 1, TILE, 1, R[0]);
    p.rect(14, y - 1, 3, h + 2, INOX[2]);
    p.rect(14, y - 1, 1, h + 2, INOX[4]);
  };
  if (upper) {
    pipe(20, 5, ramp('#5a1410', '#8a241c', '#b84436'));
    pipe(8, 4, ramp('#123a5a', '#1c5a8a', '#3f86b8'));
    return p;
  }
  pipe(4, 4, ramp('#5a4408', '#8f6d12', '#c29a2c'));
  p.rect(23, 8, 3, 19, INOX[2]);
  p.rect(23, 8, 1, 19, INOX[4]);
  skirt(p, C[0], 3);
  return p;
}

/** Schaltschrank mit den Sicherungen der Etage. side: linke, rechte Hälfte. */
function fuseBox(side: number): Pix {
  const p = tech(false);
  const x0 = side ? 0 : 3,
    w = 29;
  p.rect(x0, 1, w, 28, 0x54604c);
  bevel(p, x0, 1, w, 28, 0x8a9a7c, 0x2c3426);
  p.rect(x0 + 2, 4, w - 4, 14, BLACK[1]);
  const rng = mulberry32(7511 + side);
  // drei Reihen Automaten, manche gefallen
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 8; k++) {
      const x = x0 + 3 + k * 3,
        y = 5 + r * 4;
      const off = rng() < 0.4;
      p.rect(x, y, 2, 3, INOX[1]);
      p.rect(x, y + (off ? 2 : 0), 2, 1, off ? RED : EXIT[1]);
    }
  }
  if (side) {
    // der Hauptschalter
    p.rect(x0 + 8, 20, 12, 7, BLACK[2]);
    p.rect(x0 + 12, 20, 4, 5, 0xb83428);
    p.rect(x0 + 12, 20, 4, 1, 0xe06050);
  } else {
    // Warndreieck
    p.tri(x0 + 7, 27, x0 + 19, 27, x0 + 13, 19, 0xd6a020);
    p.rect(x0 + 13, 22, 1, 3, INK);
    p.set(x0 + 13, 26, INK);
  }
  return p;
}

function generator(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const G = ramp('#3a2a08', '#6a5010', '#9c7a1c', '#c8a034', '#e2c25c');
  if (top) {
    grain(p, G, 2, 7522, 0.05);
    p.disc(16, 16, 11, 11, BLACK[1]);
    for (const r of [10, 7, 4]) p.disc(16, 16, r, r, r === 7 ? BLACK[1] : INOX[2]);
    return p;
  }
  grain(p, G, 2, 7521, 0.05);
  bevel(p, 0, 0, TILE, 30, G[4], G[0]);
  p.rect(3, 4, 16, 16, BLACK[1]);
  for (let y = 5; y < 20; y += 2) p.rect(4, y, 14, 1, INOX[2]);
  p.rect(21, 4, 8, 9, BLACK[2]);
  p.disc(25, 8, 3, 3, PAPER);
  p.line(25, 8, 27, 6, RED & 0xffffff);
  p.set(22, 15, RED);
  p.set(25, 15, AMBER[2]);
  p.set(28, 15, EXIT[0]);
  for (let x = 0; x < TILE; x++) p.rect(x, 23, 1, 4, (x >> 2) & 1 ? INK : G[3]);
  p.rect(0, 30, TILE, 2, INK);
  return p;
}

// ---------------------------------------------------------------- Aufenthaltsraum

/** Teppich: braun, mit großen Kreisen in Orange und Senf. */
function shag(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(7601);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.hypot(x - 15.5, y - 15.5);
      const e = Math.min(Math.hypot(x, y), Math.hypot(x - 31, y), Math.hypot(x, y - 31), Math.hypot(x - 31, y - 31));
      const R = d < 4 ? MUSTARD : d < 8 ? SHAG : d < 12 ? ORANGE : e < 5 ? MUSTARD : e < 9 ? SHAG : SHAG;
      p.set(x, y, pick(R, 1 + (rng() < 0.35 ? -1 : rng() < 0.25 ? 1 : 0)));
    }
  }
  return p;
}

/** Nussbaumvertäfelung mit schwarzer Fuge, Stuhlleiste aus Messing. */
function panelling(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  walnut(p, 0, 0, TILE, TILE, 3, upper ? 7612 : 7611);
  for (const x of [0, 8, 16, 24]) {
    p.rect(x, 0, 1, TILE, WALNUT[0]);
    p.rect(x + 1, 0, 1, TILE, WALNUT[4]);
  }
  if (upper) return p;
  p.rect(0, 13, TILE, 1, BRASSP[4]);
  p.rect(0, 14, TILE, 1, BRASSP[1]);
  skirt(p, WALNUT[0], 4);
  return p;
}

/** Bar: gestepptes Leder, darüber eine Lichtkante. */
function bar(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  if (top) {
    walnut(p, 0, 0, TILE, TILE, 2, 7622, false);
    p.rect(0, 0, TILE, 1, WALNUT[5]);
    p.disc(9, 20, 3, 3, WALNUT[1]);
    p.disc(9, 20, 2, 2, WALNUT[2]);
    return p;
  }
  p.rect(0, 16, TILE, 16, BURG[2]);
  p.rect(0, 16, TILE, 2, WALNUT[4]);
  p.rect(0, 18, TILE, 1, emi('#ffb45a'));
  for (let y = 19; y < 29; y++) for (let x = 0; x < TILE; x++) if ((x + y) % 8 === 0 || (x - y + 64) % 8 === 0) p.set(x, y, BURG[0]);
  for (let x = 1; x < TILE; x += 8) p.set(x, 23, BRASSP[4]);
  p.rect(0, 29, TILE, 2, BRASSP[2]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Billard: Zarge aus Nussbaum; die Platte über zwei Zellen, side 0 = linke, 1 = rechte Hälfte. */
function billard(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  if (kind < 0) {
    walnut(p, 0, 16, TILE, 9, 3, 7631, false);
    p.rect(0, 16, TILE, 1, WALNUT[5]);
    p.rect(0, 19, TILE, 1, BRASSP[3]);
    p.rect(0, 25, TILE, 6, BLACK[0]);
    for (const x of [4, 25]) {
      p.rect(x, 25, 4, 6, WALNUT[3]);
      p.rect(x, 25, 1, 6, WALNUT[5]);
    }
    p.rect(0, 31, TILE, 1, INK);
    return p;
  }
  walnut(p, 0, 0, TILE, TILE, 3, 7632, false);
  const x0 = kind ? 0 : 4,
    w = 28;
  const rng = mulberry32(7633 + kind);
  for (let y = 4; y < 28; y++) for (let x = x0; x < x0 + w; x++) p.set(x, y, FELT[rng() < 0.08 ? 1 : 2]);
  p.rect(x0, 4, w, 1, FELT[0]);
  p.rect(x0, 27, w, 1, FELT[3]);
  p.rect(kind ? 27 : 4, 4, 1, 24, kind ? FELT[3] : FELT[0]);
  for (const [x, y] of kind ? [[27, 4], [27, 27], [0, 3], [0, 28]] : [[4, 4], [4, 27], [31, 3], [31, 28]]) p.disc(x + 0.5, y + 0.5, 2.4, 2.4, INK);
  const ball = (x: number, y: number, c: Col): void => {
    p.disc(x + 1, y + 1, 1.7, 1.7, FELT[0]);
    p.disc(x, y, 1.7, 1.7, c);
    p.set(x - 1, y - 1, 0xffffff);
  };
  if (kind) {
    for (const [x, y, c] of [
      [8, 16, 0xd8b020],
      [12, 14, 0x2848a8],
      [12, 18, 0xb02828],
      [16, 12, 0x6a2c80],
      [16, 16, 0x181818],
      [16, 20, 0xd06a1c],
      [22, 23, 0x1c7a40],
    ]) ball(x, y, c);
  } else ball(14, 17, 0xf0ece0);
  return p;
}

/** Spielautomat: Bild und Bedienpult; zwei Spiele, wie es sie nie gab. */
function arcade(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const A = kind ? ramp('#1a1038', '#38207a', '#6a3fc0') : ramp('#380c14', '#7a1c2a', '#c03a48');
  p.rect(0, 0, TILE, TILE, BLACK[1]);
  p.rect(2, 0, 28, 6, A[1]);
  write(p, kind ? 'ORBIT' : 'RITTER', kind ? 2 : -1, 0, emi(kind ? '#8df7ff' : '#ffd24a'));
  p.rect(3, 7, 26, 13, INK);
  const S = (c: string): Col => emi(c);
  if (kind) {
    for (const [x, y] of [[5, 9], [12, 8], [20, 11], [26, 9], [8, 14]]) p.set(x, y, S('#c8d8ff'));
    p.disc(21, 14, 3, 3, S('#3fb0a0'));
    p.disc(20, 13, 1.4, 1.4, S('#8df7d8'));
    p.tri(6, 17, 12, 17, 9, 12, S('#ffb43a'));
    p.line(12, 14, 17, 14, S('#ff5a4a'));
  } else {
    for (let k = 0; k < 4; k++) p.rect(5 + k * 6, 9 + (k & 1), 4, 2, S(['#ff5a4a', '#4dff88', '#5ab4ff', '#ffd24a'][k]));
    p.rect(4, 17, 24, 1, S('#5a3a8a'));
    p.rect(14, 14, 3, 3, S('#f0f0ff'));
    p.set(15, 12, S('#f0f0ff'));
  }
  p.rect(2, 21, 28, 5, A[1]);
  p.rect(2, 21, 28, 1, A[2]);
  p.rect(7, 20, 2, 4, INOX[4]);
  p.disc(8, 20, 1.6, 1.6, 0xd03028);
  for (const [x, c] of [[17, '#ff5a4a'], [21, '#ffd24a'], [25, '#4dff88']] as [number, string][]) p.rect(x, 23, 2, 1, S(c));
  p.rect(12, 27, 8, 3, INOX[2]);
  p.rect(14, 28, 1, 2, RED);
  p.rect(17, 28, 1, 2, RED);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

function arcadeSide(): Pix {
  const p = new Pix(TILE, TILE);
  p.rect(0, 0, TILE, TILE, BLACK[2]);
  p.tri(0, 31, 31, 31, 31, 4, 0x4a2a80);
  p.tri(0, 31, 31, 31, 31, 14, 0xb0385a);
  p.tri(0, 31, 31, 31, 31, 22, 0xd89a30);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Aquarium im Sockel aus Nussbaum: Wasser, Pflanzen, Fische – leuchtet. */
function aquarium(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const W = ['#04243a', '#07405c', '#0c6480', '#1c8ca4', '#6fd0dc'].map((c) => emi(c));
  walnut(p, 0, 0, TILE, TILE, 2, 7641 + kind);
  p.rect(0, 0, TILE, 3, BLACK[1]);
  for (let y = 3; y < 22; y++) for (let x = 0; x < TILE; x++) p.set(x, y, W[Math.max(0, 3 - Math.floor((y - 3 + ((x + y) & 1 ? 2 : 0)) / 5))]);
  p.rect(0, 3, TILE, 1, W[4]);
  p.rect(0, 20, TILE, 2, emi('#a88a50'));
  const rng = mulberry32(7643 + kind);
  for (let k = 0; k < 5; k++) {
    const x = 2 + Math.floor(rng() * 28),
      h = 5 + Math.floor(rng() * 9);
    for (let j = 0; j < h; j++) p.set(x + Math.round(Math.sin(j * 0.9 + k)), 20 - j, emi(k & 1 ? '#2f9a48' : '#1c6a38'));
  }
  const fish = (x: number, y: number, c: string, d: number): void => {
    p.rect(x, y, 4, 2, emi(c));
    p.set(x + (d > 0 ? -1 : 4), y - 1, emi(c));
    p.set(x + (d > 0 ? -1 : 4), y + 2, emi(c));
    p.set(x + (d > 0 ? 3 : 0), y, emi('#ffffff'));
  };
  if (kind) {
    fish(6, 8, '#ff9a3a', 1);
    fish(20, 13, '#ffe06a', -1);
  } else {
    fish(18, 7, '#ff6a5a', -1);
    fish(8, 14, '#8ae0ff', 1);
  }
  p.rect(0, 22, TILE, 1, BRASSP[3]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Polstermöbel in Senf und Orange. */
function sofa(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 7652 : 7651);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(ORANGE, (x & 7) === 7 ? 0 : rng() < 0.15 ? 2 : 1));
  if (top) {
    for (const k of [0, 16]) {
      p.rect(0, k, TILE, 1, ORANGE[0]);
      p.rect(0, k + 1, TILE, 1, ORANGE[3]);
    }
    p.rect(6, 7, 9, 8, MUSTARD[2]);
    bevel(p, 6, 7, 9, 8, MUSTARD[3], MUSTARD[0]);
    return p;
  }
  p.rect(0, 16, TILE, 2, ORANGE[3]);
  p.rect(0, 22, TILE, 1, ORANGE[0]);
  p.rect(0, 28, TILE, 3, BLACK[0]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

// ---------------------------------------------------------------- Tagungsräume

function meetCarpet(): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, SLATEB, 2, 7701, 0.16);
  for (let y = 4; y < TILE; y += 8) for (let x = 4 + ((y >> 3) & 1) * 4; x < TILE; x += 8) p.rect(x, y, 2, 1, ((x + y) & 16) === 0 ? TURQ[3] : BURG[5]);
  return p;
}

/** Stoffpaneele zwischen hellen Leisten; plan: darauf hängt der Fluchtplan. */
function fabric(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(7711 + kind);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(FABRICP, ((x ^ y) & 1 ? 2 : 3) - (rng() < 0.08 ? 1 : 0)));
  p.rect(0, 0, 1, TILE, FABRICP[0]);
  p.rect(1, 0, 1, TILE, FABRICP[4]);
  if (kind === 2) return p;
  p.rect(0, 15, TILE, 3, WALNUT[4]);
  p.rect(0, 15, TILE, 1, WALNUT[5]);
  p.rect(0, 18, TILE, 1, FABRICP[0]);
  if (kind === 1) {
    p.rect(9, 3, 15, 10, WHITE[5]);
    bevel(p, 9, 3, 15, 10, INOX[4], INOX[1]);
    p.rect(11, 5, 6, 5, 0x3aa05a);
    p.rect(18, 5, 4, 3, STEEL[4]);
    p.line(12, 10, 21, 10, RED & 0xffffff);
    p.rect(18, 9, 4, 1, STEEL[4]);
  }
  skirt(p, SLATEB[1], 4);
  return p;
}

/** Weißwandtafel: ein Diagramm, drei Kreise, ein Pfeil und das Wort, das alle rettet. */
function whiteboard(): Pix {
  const p = fabric(0);
  p.rect(1, 1, 30, 19, INOX[4]);
  p.rect(2, 2, 28, 16, 0xdfe5e6);
  p.rect(2, 2, 28, 1, 0xf2f6f6);
  const B = 0x2850a0,
    R = 0xb02c2c,
    G = 0x207a40;
  p.line(5, 13, 10, 9, B);
  p.line(10, 9, 14, 11, B);
  p.line(14, 11, 19, 5, B);
  p.line(17, 5, 19, 5, B);
  p.line(19, 5, 19, 7, B);
  p.rect(4, 4, 1, 11, STEEL[3]);
  p.rect(4, 14, 16, 1, STEEL[3]);
  p.disc(25, 7, 3, 3, R);
  p.disc(25, 7, 2, 2, 0xdfe5e6);
  p.rect(22, 13, 7, 1, G);
  p.rect(22, 15, 5, 1, G);
  p.rect(4, 18, 24, 2, INOX[2]);
  for (const [x, c] of [[8, B], [12, R], [16, G]]) p.rect(x, 18, 3, 1, c);
  return p;
}

/** Konferenztisch: helles Furnier, schwarze Kante, Wangen. */
function confTable(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const O = ramp('#5a4028', '#7a5a3a', '#97744e', '#b08d64', '#c7a77e');
  const rng = mulberry32(top ? 7732 : 7731);
  for (let y = 0; y < TILE; y++) {
    let c = 2;
    for (let x = 0; x < TILE; x++) {
      if (rng() < 0.1) c = 1 + Math.floor(rng() * 3);
      p.set(x, y, O[c]);
    }
  }
  if (top) {
    // Block, Stift, ein Glas
    p.rect(5, 6, 9, 12, PAPER);
    for (let y = 9; y < 17; y += 2) p.rect(6, y, 7 - (y & 2), 1, STEEL[4]);
    p.line(16, 8, 17, 15, BLUEPEN);
    p.disc(24, 11, 2.6, 2.6, WHITE[4]);
    p.disc(24, 11, 1.6, 1.6, WHITE[2]);
    return p;
  }
  p.rect(0, 16, TILE, 2, BLACK[2]);
  p.rect(0, 16, TILE, 1, BLACK[5]);
  p.rect(0, 20, TILE, 11, BLACK[1]);
  p.rect(11, 20, 10, 11, O[1]);
  p.rect(11, 20, 1, 11, O[3]);
  p.rect(0, 31, TILE, 1, INK);
  return p;
}
const BLUEPEN = 0x2850a0;

// ---------------------------------------------------------------- Saal

/** Läufer in Burgund mit goldenen Rauten. */
function aisle(): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, BURG, 2, 7801, 0.14);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.abs(((x + 8) % 16) - 8) + Math.abs(((y + 8) % 16) - 8);
      if (d === 8) p.set(x, y, BURG[4]);
      if (d === 0) p.rect(x - 1, y, 3, 1, MUSTARD[2]);
    }
  }
  return p;
}

/** Akustikwand: Nussbaumlamellen vor schwarzem Vlies. */
function slats(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  for (let x = 0; x < TILE; x++) {
    const k = x & 3;
    for (let y = 0; y < TILE; y++) p.set(x, y, k === 0 ? WALNUT[4] : k === 1 ? WALNUT[3] : k === 2 ? WALNUT[1] : INK);
  }
  const rng = mulberry32(upper ? 7812 : 7811);
  for (let k = 0; k < 40; k++) {
    const x = Math.floor(rng() * 8) * 4;
    p.rect(x, Math.floor(rng() * 28), 2, 2 + Math.floor(rng() * 3), WALNUT[rng() < 0.5 ? 2 : 4]);
  }
  if (upper) return p;
  p.rect(0, 12, TILE, 1, BRASSP[3]);
  p.rect(0, 13, TILE, 1, BRASSP[0]);
  skirt(p, BURG[1], 4);
  return p;
}

function hallCeil(spot: boolean): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, BLACK, 2, spot ? 7822 : 7821, 0.05);
  p.rect(0, 0, TILE, 2, BLACK[3]);
  p.rect(0, 2, TILE, 1, BLACK[0]);
  p.rect(0, 16, TILE, 2, BLACK[3]);
  p.rect(0, 18, TILE, 1, BLACK[0]);
  if (spot) {
    p.disc(16, 24, 6, 6, BLACK[4]);
    p.disc(16, 24, 4.8, 4.8, emi('#ffd9a0'));
    p.disc(16, 24, 2.6, 2.6, emi('#fff6e0'));
  }
  return p;
}

/** Klappsitze. kind 0 = von vorn, 1 = von hinten (mit Platznummern), 2 = von oben. */
function seats(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  p.rect(0, 0, TILE, TILE, BLACK[0]);
  for (const x of [0, 16]) {
    if (kind === 2) {
      p.rect(x + 2, 3, 12, 5, BURG[4]);
      p.rect(x + 2, 3, 12, 1, BURG[5]);
      p.rect(x + 2, 9, 12, 18, BURG[3]);
      bevel(p, x + 2, 9, 12, 18, BURG[4], BURG[1]);
      p.rect(x, 5, 2, 20, WALNUT[4]);
      continue;
    }
    p.rect(x + 1, 16, 14, kind ? 11 : 8, BURG[3]);
    bevel(p, x + 1, 16, 14, kind ? 11 : 8, BURG[5], BURG[1]);
    if (kind) {
      p.rect(x + 2, 26, 12, 1, WALNUT[2]);
      p.rect(x + 6, 18, 4, 2, BRASSP[4]);
    } else {
      p.rect(x + 2, 24, 12, 4, BURG[4]);
      p.rect(x + 2, 24, 12, 1, BURG[5]);
    }
    p.rect(x, 18, 1, 13, WALNUT[4]);
  }
  if (kind !== 2) p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Bühnenbretter: schwarz gebeizt, mit Klebekreuzen. */
function stage(): Pix {
  const p = new Pix(TILE, TILE);
  walnut(p, 0, 0, TILE, TILE, 2, 7841, false);
  for (let y = 0; y < TILE; y += 8) p.rect(0, y, TILE, 1, WALNUT[0]);
  for (const [x, y] of [[8, 0], [24, 8], [12, 16], [28, 24]]) p.rect(x, y, 1, 8, WALNUT[0]);
  p.rect(5, 12, 5, 1, PAPER);
  p.rect(7, 10, 1, 5, PAPER);
  return p;
}

/** Stufenkante: Teppich, darin ein Band kleiner Lichter – damit im Dunkeln niemand stolpert. */
function step(): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, BURG, 1, 7851, 0.1);
  for (let y = 0; y < TILE; y += 8) {
    p.rect(0, y, TILE, 1, BRASSP[4]);
    p.rect(0, y + 1, TILE, 1, BRASSP[1]);
    for (let x = 3; x < TILE; x += 8) p.rect(x, y + 4, 2, 1, emi('#ffc26a'));
  }
  return p;
}

/** Vorhang in Burgund: tiefe Falten; unten eine goldene Borte. */
function drape(upper: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(upper ? 7862 : 7861);
  for (let x = 0; x < TILE; x++) {
    const f = Math.sin((x / 8) * Math.PI * 2) * 1.7 + Math.sin((x / 16) * Math.PI * 2 + 1) * 0.6;
    for (let y = 0; y < TILE; y++) p.set(x, y, pick(BURG, Math.round(2.4 + f + (rng() < 0.08 ? -1 : 0))));
  }
  if (upper) return p;
  for (let x = 0; x < TILE; x++) p.rect(x, 26, 1, 3, pick(MUSTARD, 1 + ((x >> 1) & 1)));
  p.rect(0, 31, TILE, 1, INK);
  return p;
}

/** Mischpult: Regler, Knöpfe, eine Reihe Aussteuerung. */
function mixer(): Pix {
  const p = new Pix(TILE, TILE);
  p.rect(0, 0, TILE, TILE, BLACK[2]);
  bevel(p, 0, 0, TILE, TILE, BLACK[5], BLACK[0]);
  const rng = mulberry32(7871);
  for (let k = 0; k < 7; k++) {
    const x = 3 + k * 4;
    const v = 1 + Math.floor(rng() * 5);
    for (let j = 0; j < 5; j++) p.rect(x, 8 - j, 2, 1, j < v ? (j > 3 ? RED : j > 2 ? AMBER[2] : EXIT[1]) : BLACK[0]);
    for (const y of [11, 14]) p.rect(x, y, 2, 2, [0xb03028, 0x3a70b0, 0xc8a030, 0x9aa4ae][Math.floor(rng() * 4)]);
    p.rect(x, 18, 1, 11, BLACK[0]);
    p.rect(x - 1, 19 + Math.floor(rng() * 8), 3, 2, INOX[5]);
  }
  return p;
}

/** Rollkiste der Technik: schwarze Platten, Kanten und Ecken aus Aluminium. */
function flightCase(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, BLACK, 2, top ? 7882 : 7881, 0.06);
  const y0 = top ? 0 : 16;
  bevel(p, 0, y0, TILE, TILE - y0, INOX[5], INOX[2]);
  bevel(p, 1, y0 + 1, 30, 30 - y0, INOX[4], INOX[1]);
  for (const x of [0, 28]) for (const y of [y0, 28]) p.rect(x, y, 4, 4, INOX[4]);
  if (top) write(p, 'TON', 7, 12, PAPER);
  else {
    p.rect(12, 21, 8, 4, BLACK[0]);
    p.rect(13, 22, 6, 1, INOX[4]);
  }
  return p;
}

/** Lautsprecherturm. */
function speaker(): Pix {
  const p = new Pix(TILE, TILE);
  grain(p, BLACK, 1, 7891, 0.06);
  bevel(p, 0, 0, TILE, TILE, BLACK[4], BLACK[0]);
  p.disc(16, 7, 4.6, 4.6, BLACK[3]);
  p.disc(16, 7, 3.4, 3.4, BLACK[1]);
  p.disc(16, 7, 1.4, 1.4, BLACK[4]);
  p.disc(16, 21, 9, 9, BLACK[3]);
  p.disc(16, 21, 7.4, 7.4, BLACK[1]);
  p.disc(16, 21, 3, 3, BLACK[4]);
  p.disc(15, 20, 1.2, 1.2, BLACK[5]);
  p.set(28, 3, RED);
  return p;
}

const plain = (R: Col[], base: number, seed: number, amount: number): Pix => {
  const p = new Pix(TILE, TILE);
  grain(p, R, base, seed, amount);
  return p;
};

export function forumTiles(list: Pix[]): void {
  list[T.F4_WC] = wcWall(false);
  list[T.F4_WC_UP] = wcWall(true);
  list[T.F4_WC_FLOOR] = wcFloor(false);
  list[T.F4_DRAIN] = wcFloor(true);
  list[T.F4_MIRROR] = mirror();
  list[T.F4_BASIN] = basin();
  list[T.F4_BASIN_TOP] = basinTop();
  list[T.F4_STALL] = stall(false);
  list[T.F4_STALL_BUSY] = stall(true);
  list[T.F4_STALL_SIDE] = stallSide();
  list[T.F4_STALL_BACK] = stallBack();
  list[T.F4_STALL_TOP] = plain(WHITE, 2, 7071, 0.05);
  list[T.F4_SHOWER] = shower();
  list[T.F4_LOCKER] = locker();
  list[T.F4_LOCKER_TOP] = plain(INOX, 2, 7072, 0.05);
  list[T.F4_CEIL] = cleanCeil(0);
  list[T.F4_CEIL_LAMP] = cleanCeil(1);
  list[T.F4_CEIL_VENT] = cleanCeil(2);
  list[T.F4_TRIM] = trim();
  list[T.F4_SOFFIT] = plain(WHITE, 3, 7123, 0.02);
  list[T.F4_JAMB] = jamb();
  list[T.F4_STONE] = stone(false);
  list[T.F4_STONE_UP] = stone(true);
  list[T.F4_LOBBY] = lobbyFloor(false);
  list[T.F4_LOBBY2] = lobbyFloor(true);
  list[T.F4_COFFER] = coffer(false);
  list[T.F4_COFFER_LAMP] = coffer(true);
  list[T.F4_SLATE] = slate(7221);
  list[T.F4_SLATE_UP] = slate(7223);
  list[T.F4_POOL] = poolRim();
  list[T.F4_DESK] = desk(false);
  list[T.F4_DESK_TOP] = desk(true);
  list[T.F4_BENCH] = bench(false);
  list[T.F4_BENCH_TOP] = bench(true);
  list[T.F4_VITRINE] = vitrine(false);
  list[T.F4_VITRINE_TOP] = vitrine(true);
  list[T.F4_CAFE] = cafeFloor(false);
  list[T.F4_CAFE2] = cafeFloor(true);
  list[T.F4_CAFE_WALL] = cafeWall(false);
  list[T.F4_CAFE_WALL2] = cafeWall(true);
  list[T.F4_CAFE_UP] = cafeUp();
  list[T.F4_LINE] = line();
  list[T.F4_LINE_TOP] = lineTop(false);
  list[T.F4_LINE_TOP2] = lineTop(true);
  list[T.F4_CTABLE] = cafeTable(false);
  list[T.F4_CTABLE_TOP] = cafeTable(true);
  list[T.F4_QUARRY] = quarry();
  list[T.F4_KWALL] = kitchenWall(false);
  list[T.F4_KWALL_UP] = kitchenWall(true);
  list[T.F4_STOVE] = stove(false);
  list[T.F4_STOVE_TOP] = stove(true);
  list[T.F4_FRIDGE] = fridge();
  list[T.F4_PREP] = prep(false);
  list[T.F4_PREP_TOP] = prep(true);
  list[T.F4_COLD] = cold(false);
  list[T.F4_COLD_UP] = cold(true);
  list[T.F4_COLD_FLOOR] = (() => {
    const p = new Pix(TILE, TILE);
    tiled(p, INOX, 3, 16, 7404, INOX[1]);
    const rng = mulberry32(7405);
    for (let k = 0; k < 70; k++) p.set(rng() * TILE, rng() * TILE, WHITE[5]);
    return p;
  })();
  list[T.F4_TECH] = tech(false);
  list[T.F4_TECH_UP] = tech(true);
  list[T.F4_FUSE] = fuseBox(0);
  list[T.F4_FUSE2] = fuseBox(1);
  list[T.F4_GEN] = generator(false);
  list[T.F4_GEN_TOP] = generator(true);
  list[T.F4_SHAG] = shag();
  list[T.F4_WALNUT] = panelling(false);
  list[T.F4_WALNUT_UP] = panelling(true);
  list[T.F4_BAR] = bar(false);
  list[T.F4_BAR_TOP] = bar(true);
  list[T.F4_BILLARD] = billard(-1);
  list[T.F4_BILLARD_L] = billard(0);
  list[T.F4_BILLARD_R] = billard(1);
  list[T.F4_ARCADE] = arcade(0);
  list[T.F4_ARCADE2] = arcade(1);
  list[T.F4_ARCADE_SIDE] = arcadeSide();
  list[T.F4_AQUA] = aquarium(0);
  list[T.F4_AQUA2] = aquarium(1);
  list[T.F4_AQUA_TOP] = plain(BLACK, 2, 7645, 0.05);
  list[T.F4_SOFA] = sofa(false);
  list[T.F4_SOFA_TOP] = sofa(true);
  list[T.F4_MEET] = meetCarpet();
  list[T.F4_FABRIC] = fabric(0);
  list[T.F4_FABRIC2] = fabric(1);
  list[T.F4_FABRIC_UP] = fabric(2);
  list[T.F4_WHITEB] = whiteboard();
  list[T.F4_CONF] = confTable(false);
  list[T.F4_CONF_TOP] = confTable(true);
  list[T.F4_AISLE] = aisle();
  list[T.F4_SLATS] = slats(false);
  list[T.F4_SLATS_UP] = slats(true);
  list[T.F4_HALL_CEIL] = hallCeil(false);
  list[T.F4_HALL_SPOT] = hallCeil(true);
  list[T.F4_SEAT] = seats(0);
  list[T.F4_SEAT_BACK] = seats(1);
  list[T.F4_SEAT_TOP] = seats(2);
  list[T.F4_STAGE] = stage();
  list[T.F4_STEP] = step();
  list[T.F4_DRAPE] = drape(false);
  list[T.F4_DRAPE_UP] = drape(true);
  list[T.F4_MIX] = flightCase(false);
  list[T.F4_MIX_TOP] = mixer();
  list[T.F4_CASE] = flightCase(false);
  list[T.F4_CASE_TOP] = flightCase(true);
  list[T.F4_SPEAKER] = speaker();
}
