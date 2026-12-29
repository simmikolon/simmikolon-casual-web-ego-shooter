// Kacheln, die sich mehrere Schauplätze teilen: Sandstein, Pflaster, Stufen, Brücke und Wasser (Nebelklamm, Sturmfeste, Turm).
import { Pix, ramp, emi, hex, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { AQUA, CYAN, FOAM, FOAM_HI, IRON, MOSS, TOWN, WOOD, bigPillar, bricks, cobble, floor, lowWall, moss, pillar, runeFloor, tileNoise, trim, waterFall } from './common';
import { T, TILE } from './ids';

const TOWN_DARK = ramp('#12141f', '#212534', '#343a4e', '#4b526a', '#666e88', '#8890a8');
const COB = ramp('#151722', '#262b3a', '#3b4254', '#545d71', '#707a8f', '#929cae');
const WET = ramp('#0a0c12', '#141822', '#1f2531', '#2c3442', '#3d4757', '#536072');
const CURSED = ramp('#160828', '#27104a', '#3d1870', '#57239a');
const CURSED_GLOW = ['#8a3fe0', '#c45cff', '#f0c8ff'].map((c) => emi(c));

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

export function pflasterTiles(list: Pix[]): void {
  const townStone = bricks(501, TOWN, 16, 8, 0.1, 2);
  moss(townStone, 502, 22);
  list[T.TOWN_STONE] = townStone;
  list[T.TOWN_BLOCKS] = bricks(503, TOWN, 32, 16, 0.09, 3);
  list[T.COBBLE] = cobble(531, COB, 5, 0);
  list[T.COBBLE2] = cobble(532, COB, 5, 8);
  list[T.COBBLE3] = cobble(533, COB, 4, 16);
  list[T.TOWN_RUNE] = runeFloor(floor(534, 0, TOWN_DARK), TOWN_DARK);
  list[T.FLAGS] = floor(535, 0, TOWN);
  list[T.FLAGS2] = floor(536, 8, TOWN);
  list[T.ALLEY_FLOOR] = cobble(541, WET, 5, 4, 3);
  list[T.ALLEY_FLOOR2] = cobble(542, WET, 4, 12, 6);
  list[T.STEP] = step();
  list[T.LEDGE] = ledge();
  list[T.WATERRIM] = waterRim();
  list[T.WATER] = water(591, AQUA, [FOAM, FOAM_HI], 0.9);
  list[T.WATERFALL] = waterFall();
  list[T.FLOOD] = water(641, CURSED, CURSED_GLOW, 0.62);
  list[T.BRIDGE] = bridge();
  list[T.TOWN_PILLAR] = pillar(false, TOWN);
  list[T.TOWN_PILLAR_TOP] = pillar(true, TOWN);
  list[T.TOWN_TRIM] = trim(TOWN, TOWN_DARK, emi('#ffc45a'), CYAN);
  list[T.TOWN_OBELISK] = bigPillar(false, TOWN_DARK, CYAN, true);
  list[T.TOWN_OBELISK2] = bigPillar(true, TOWN_DARK, CYAN, true);
  list[T.TOWN_LOW] = lowWall(TOWN, 651);
  list[T.TOWN_CAP] = bricks(653, TOWN, 16, 16, 0.1, 1);
}
