// Kacheln der Stufenstadt: Sandstein, Fachwerk, Pflaster, Wasser.
import { Pix, ramp, emi, hex, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { AQUA, CYAN, FOAM, FOAM_HI, IRON, MOSS, TOWN, WINDOW, WOOD, bigPillar, bricks, cobble, floor, lowWall, moss, pillar, runeFloor, tileNoise, trim, waterFall } from './common';
import { T, TILE } from './ids';

const TOWN_DARK = ramp('#12141f', '#212534', '#343a4e', '#4b526a', '#666e88', '#8890a8');
const PLASTER = ramp('#3d3c4c', '#5c5a6c', '#7d7a8a', '#9d99a6', '#bab5bd', '#d4cecf');
const SHINGLE = ramp('#0c0e16', '#161a26', '#232938', '#33394d', '#474e66', '#5f6781');
const COB = ramp('#151722', '#262b3a', '#3b4254', '#545d71', '#707a8f', '#929cae');
const WET = ramp('#0a0c12', '#141822', '#1f2531', '#2c3442', '#3d4757', '#536072');
const CURSED = ramp('#160828', '#27104a', '#3d1870', '#57239a');
const CURSED_GLOW = ['#8a3fe0', '#c45cff', '#f0c8ff'].map((c) => emi(c));

// ---------------------------------------------------------------- Stufenstadt

/** Fachwerk: Putzfelder zwischen dunklen Balken. win: 0 = Strebe, 1 = erleuchtetes Fenster, 2 = Fensterladen. */
function fachwerk(seed: number, win: number): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let i = 3 + (rng() < 0.12 ? 1 : 0) - (rng() < 0.14 ? 1 : 0);
      // Putz dunkelt zum Balken darunter hin nach
      if (y > 26) i--;
      p.set(x, y, PLASTER[clamp(i, 1, 5)]);
    }
  }
  const beamH = (y: number, h: number): void => {
    for (let x = 0; x < TILE; x++) {
      for (let j = 0; j < h; j++) p.set(x, y + j, WOOD[j === 0 ? 3 : j === h - 1 ? 0 : rng() < 0.2 ? 1 : 2]);
    }
  };
  const beamV = (x: number, w: number, y0 = 0, y1 = TILE): void => {
    for (let y = y0; y < y1; y++) {
      for (let j = 0; j < w; j++) p.set(x + j, y, WOOD[j === 0 ? 3 : j === w - 1 ? 0 : rng() < 0.2 ? 1 : 2]);
    }
  };
  if (win === 0) {
    // Streben: ein liegendes Kreuz im linken Feld, eine Schräge im rechten
    for (let k = 0; k < 13; k++) {
      const y = 4 + Math.round((k * 24) / 12);
      for (let j = 0; j < 2; j++) {
        p.set(3 + k, y + j, WOOD[2 - j]);
        p.set(15 - k, y + j, WOOD[2 - j]);
        p.set(19 + k, 28 - Math.round((k * 24) / 12) + j, WOOD[2 - j]);
      }
    }
    beamV(16, 3);
  } else {
    // Fenster mit Rahmen, Kreuz und Bank
    const x0 = 9,
      y0 = 7,
      w = 14,
      h = 16;
    p.rect(x0 - 1, y0 - 1, w + 2, h + 2, WOOD[1]);
    if (win === 1) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          // das Licht sitzt unten in der Stube: oben dunkler, dazu der Schatten eines Vorhangs
          const k = y / h + (rng() - 0.5) * 0.25 - (x < 3 || x > w - 4 ? 0.3 : 0);
          p.set(x0 + x, y0 + y, WINDOW[clamp(Math.floor(k * 3.6) + 1, 0, 3)]);
        }
      }
      for (let y = 0; y < h; y++) p.set(x0 + 6, y0 + y, WOOD[0]), p.set(x0 + 7, y0 + y, WOOD[1]);
      for (let x = 0; x < w; x++) p.set(x0 + x, y0 + 7, WOOD[0]);
    } else {
      // geschlossene Läden: Bretter mit Querriegeln
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) p.set(x0 + x, y0 + y, x === 6 || x === 7 ? WOOD[0] : WOOD[x % 3 === 0 ? 2 : 3]);
      }
      for (const y of [3, 12]) for (let x = 0; x < w; x++) if (x !== 6 && x !== 7) p.set(x0 + x, y0 + y, WOOD[4]), p.set(x0 + x, y0 + y + 1, WOOD[1]);
    }
    for (let x = x0 - 2; x < x0 + w + 2; x++) {
      p.set(x, y0 + h + 1, WOOD[4]);
      p.set(x, y0 + h + 2, WOOD[1]);
    }
  }
  beamV(0, 3);
  beamH(0, 3);
  return p;
}

/** Dachkante: Traufe mit Rinne, darüber Schindeln. */
function roof(): Pix {
  const rng = mulberry32(511);
  const p = new Pix(TILE, TILE);
  for (let row = 0; row < 5; row++) {
    const off = row & 1 ? 4 : 0;
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < TILE; x++) {
        const k = (x + off) % 8;
        let i = 2 + (((x + off) >> 3) + row) % 2;
        if (y === 0) i += 1;
        if (y === 4) i = k === 0 || k === 7 ? 0 : 1;
        else if (k === 7) i = 0;
        else if (rng() < 0.12) i--;
        p.set(x, row * 5 + y, SHINGLE[clamp(i, 0, 5)]);
      }
    }
  }
  for (let x = 0; x < TILE; x++) {
    // Rinne, Stirnbrett, Schatten unter dem Überstand
    p.set(x, 25, SHINGLE[5]);
    p.set(x, 26, SHINGLE[3]);
    p.set(x, 27, WOOD[x % 8 === 0 ? 1 : 3]);
    p.set(x, 28, WOOD[2]);
    p.set(x, 29, WOOD[0]);
    p.set(x, 30, PLASTER[1]);
    p.set(x, 31, PLASTER[2]);
  }
  return p;
}

/** Mauerwerk mit einer Bohlentür im Rundbogen. */
function door(): Pix {
  const p = bricks(521, TOWN, 16, 8, 0.1, 1);
  for (let y = 5; y < TILE; y++) {
    for (let x = 7; x < 25; x++) {
      // Rundbogen: oben schmaler
      const dy = Math.max(0, 14 - y);
      const half = Math.sqrt(Math.max(0, 81 - dy * dy));
      const d = Math.abs(x - 15.5);
      if (d > half) continue;
      if (d > half - 1.6 || y < 6) p.set(x, y, TOWN[d > half - 0.8 ? 5 : 1]);
      else {
        const plank = (x - 8) % 4;
        p.set(x, y, WOOD[plank === 3 ? 0 : plank === 0 ? 3 : 2]);
      }
    }
  }
  for (const y of [13, 24]) {
    for (let x = 9; x < 23; x++) {
      p.set(x, y, IRON[4]);
      p.set(x, y + 1, IRON[1]);
    }
  }
  // Ring und Schwelle
  p.set(20, 19, IRON[4]);
  p.set(21, 19, IRON[4]);
  p.set(20, 20, IRON[2]);
  for (let x = 6; x < 26; x++) p.set(x, 31, TOWN[1]);
  return p;
}

/** Feuchte Gassenmauer: dunkler Backstein, Moos am Fuß, Rinnsale von oben. */
function alleyWall(): Pix {
  const p = bricks(551, WET, 16, 8, 0.12, 3);
  const rng = mulberry32(552);
  for (let k = 0; k < 4; k++) {
    let x = Math.floor(rng() * TILE);
    const len = 8 + Math.floor(rng() * 16);
    for (let y = 0; y < len; y++) {
      p.set(x, y, WET[0]);
      if (rng() < 0.2) x = clamp(x + (rng() < 0.5 ? -1 : 1), 0, TILE - 1);
    }
  }
  moss(p, 553, 30);
  return p;
}

/** Tritt einer Treppe: Platten im Stufenraster, damit jede Stufe ihre eigene Reihe zeigt. */
function step(): Pix {
  const rng = mulberry32(561);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 7,
        ly = y & 7;
      let i = 3 + ((((x >> 3) * 5 + (y >> 3) * 3) % 3) === 0 ? 1 : 0);
      if (lx === 7 || ly === 7) i = 1;
      else if (lx === 0 || ly === 0) i++;
      else if (rng() < 0.12) i--;
      p.set(x, y, TOWN[clamp(i, 0, 5)]);
    }
  }
  return p;
}

/**
 * Stirnseite von Stufen, Kanten und Terrassen: oben die helle Trittkante (an einer Stufe sieht man
 * nur diese vier Zeilen), darunter Quader.
 */
function ledge(): Pix {
  const p = bricks(571, TOWN_DARK, 16, 8, 0.1, 2);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, TOWN[5]);
    p.set(x, 1, TOWN[x % 8 === 7 ? 2 : 4]);
    p.set(x, 2, TOWN[x % 8 === 7 ? 2 : 3]);
    p.set(x, 3, TOWN[0]);
  }
  moss(p, 572, 16);
  return p;
}

/** Ufer vom Wasser aus: Kante, nasser Stein, Moos, Schaum an der Wasserlinie (sichtbar sind die obersten Zeilen). */
function waterRim(): Pix {
  const rng = mulberry32(581);
  const p = new Pix(TILE, TILE);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, TOWN[x % 16 === 15 ? 2 : 5]);
    p.set(x, 1, TOWN[3]);
    p.set(x, 2, rng() < 0.3 ? MOSS[1] : TOWN[2]);
    p.set(x, 3, rng() < 0.5 ? MOSS[0] : WET[2]);
    p.set(x, 4, rng() < 0.3 ? MOSS[0] : WET[1]);
    p.set(x, 5, rng() < 0.4 ? FOAM : AQUA[3]);
    for (let y = 6; y < TILE; y++) p.set(x, y, AQUA[rng() < 0.3 ? 2 : 1]);
  }
  return p;
}

/** Wasser: dunkle Fläche mit hellen Wellenkämmen quer zur Strömung; einzelne Glanzlichter leuchten. */
function water(seed: number, R: Col[], glint: Col[], crest: number): Pix {
  const p = new Pix(TILE, TILE);
  const n1 = tileNoise(seed, 4, 8),
    n2 = tileNoise(seed + 1, 8, 16),
    wob = tileNoise(seed + 2, 4, 4),
    grain = tileNoise(seed + 3, 16, 16);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const wv = v + (wob(u, v) - 0.5) * 0.22;
      const n = n1(u, wv) * 0.6 + n2(u, wv) * 0.4;
      // wo das Rauschen durch die Mitte läuft, liegt ein Wellenkamm
      const k = 1 - Math.abs(n - 0.5) * 7.5 + (grain(u, v) - 0.5) * 0.3;
      let c: Col;
      if (k > crest + 0.16) c = glint[glint.length - 1];
      else if (k > crest) c = glint[0];
      else if (k > 0.55) c = R[R.length - 1];
      else if (k > 0.2) c = R[R.length - 2];
      else if (k > -0.3) c = R[R.length - 3];
      else c = R[grain(v, u) > 0.55 ? R.length - 4 : Math.max(0, R.length - 5)];
      p.set(x, y, c);
    }
  }
  return p;
}

/** Wasserspeier: die Öffnung in der Mauer, aus der der Fall stürzt. */
function waterMouth(): Pix {
  const p = bricks(611, TOWN, 32, 16, 0.08, 2);
  const fall = waterFall();
  for (let x = 0; x < TILE; x++) {
    for (let y = 9; y < TILE; y++) {
      const edge = Math.abs(x - 15.5);
      const top = 12 + Math.max(0, edge - 8) * 1.3;
      if (y < top - 3) continue;
      if (y < top - 2) p.set(x, y, TOWN[5]);
      else if (y < top) p.set(x, y, TOWN[1]);
      else if (y < top + 1.5) p.set(x, y, FOAM_HI);
      else {
        const i = (y * TILE + x) * 4;
        for (let k = 0; k < 4; k++) p.d[i + k] = fall.d[i + k];
      }
    }
  }
  return p;
}

/** Brücke: Bohlen quer zum Weg, mit Eisenbändern an den Rändern. */
function bridge(): Pix {
  const rng = mulberry32(621);
  const p = new Pix(TILE, TILE);
  for (let x = 0; x < TILE; x++) {
    const lx = x & 7;
    const tone = 3 + (((x >> 3) * 3) % 2);
    for (let y = 0; y < TILE; y++) {
      let i = tone;
      if (lx === 7) i = 0;
      else if (lx === 0) i++;
      else if (rng() < 0.16) i--;
      p.set(x, y, WOOD[clamp(i, 0, 5)]);
    }
  }
  for (const y of [2, 28]) {
    for (let x = 0; x < TILE; x++) {
      p.set(x, y, IRON[4]);
      p.set(x, y + 1, IRON[2]);
      if ((x & 7) === 3) p.set(x, y, hex('#9aa3b8'));
    }
  }
  return p;
}

/** Abfluss: Rundbogen mit Eisenstäben, dahinter verschwindet der Kanal im Dunkeln. */
function drain(): Pix {
  const p = bricks(631, TOWN, 16, 8, 0.1, 1);
  for (let y = 6; y < TILE; y++) {
    for (let x = 3; x < 29; x++) {
      const dy = Math.max(0, 18 - y);
      const half = Math.sqrt(Math.max(0, 144 - dy * dy));
      const d = Math.abs(x - 15.5);
      if (d > half) continue;
      if (d > half - 1.6) p.set(x, y, TOWN[d > half - 0.8 ? 5 : 1]);
      else if (x % 5 === 1) p.set(x, y, IRON[4]);
      else if (x % 5 === 2) p.set(x, y, IRON[1]);
      else p.set(x, y, y > 25 ? AQUA[1] : hex('#06080d'));
    }
  }
  for (let x = 5; x < 27; x++) if (x % 5 !== 1 && x % 5 !== 2 && (x * 7) % 3 !== 0) p.set(x, 25, FOAM);
  return p;
}

// ---- Stufenstadt
export function stadtTiles(list: Pix[]): void {
  const townStone = bricks(501, TOWN, 16, 8, 0.1, 2);
  moss(townStone, 502, 22);
  list[T.TOWN_STONE] = townStone;
  list[T.TOWN_BLOCKS] = bricks(503, TOWN, 32, 16, 0.09, 3);
  list[T.TOWN_DOOR] = door();
  list[T.TOWN_FRAME] = fachwerk(505, 0);
  list[T.TOWN_WINDOW] = fachwerk(506, 1);
  list[T.TOWN_SHUTTER] = fachwerk(507, 2);
  list[T.TOWN_ROOF] = roof();
  list[T.COBBLE] = cobble(531, COB, 5, 0);
  list[T.COBBLE2] = cobble(532, COB, 5, 8);
  list[T.COBBLE3] = cobble(533, COB, 4, 16);
  list[T.TOWN_RUNE] = runeFloor(floor(534, 0, TOWN_DARK), TOWN_DARK);
  list[T.FLAGS] = floor(535, 0, TOWN);
  list[T.FLAGS2] = floor(536, 8, TOWN);
  list[T.ALLEY_FLOOR] = cobble(541, WET, 5, 4, 3);
  list[T.ALLEY_FLOOR2] = cobble(542, WET, 4, 12, 6);
  list[T.ALLEY_WALL] = alleyWall();
  list[T.STEP] = step();
  list[T.LEDGE] = ledge();
  list[T.WATERRIM] = waterRim();
  list[T.WATER] = water(591, AQUA, [FOAM, FOAM_HI], 0.9);
  list[T.WATERFALL] = waterFall();
  list[T.WATERMOUTH] = waterMouth();
  list[T.BRIDGE] = bridge();
  list[T.DRAIN] = drain();
  list[T.FLOOD] = water(641, CURSED, CURSED_GLOW, 0.62);
  list[T.TOWN_PILLAR] = pillar(false, TOWN);
  list[T.TOWN_PILLAR_TOP] = pillar(true, TOWN);
  list[T.TOWN_TRIM] = trim(TOWN, TOWN_DARK, emi('#ffc45a'), CYAN);
  list[T.TOWN_OBELISK] = bigPillar(false, TOWN_DARK, CYAN, true);
  list[T.TOWN_OBELISK2] = bigPillar(true, TOWN_DARK, CYAN, true);
  list[T.TOWN_LOW] = lowWall(TOWN, 651);
  list[T.TOWN_CAP] = bricks(653, TOWN, 16, 16, 0.1, 1);
}
