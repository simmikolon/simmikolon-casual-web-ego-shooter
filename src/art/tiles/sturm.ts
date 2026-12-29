// Kacheln der Sturmfeste: Granit, Kupfer, Zinnen, Schlamm, Blitzableiter.
import { Pix, ramp, emi, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { COPPER, CYAN, FORT, GRASS, IRON, MOSS, VOLT, VOLT_LO, bricks, floor, lowWall, moss, pillar, runeFloor, tileNoise, trim, vault } from './common';
import { T, TILE } from './ids';

export const FORT_DARK = ramp('#0a0e12', '#151c22', '#232e36', '#35434d', '#4c5d68', '#687b86');
export const PATINA = ramp('#0e2925', '#184a40', '#28705d', '#429a7d', '#6ec4a2');
const MUD = ramp('#0c0d0e', '#17181a', '#252624', '#36372f', '#4a4a3c', '#63624f');
const CLOTH = ramp('#170a26', '#2b1247', '#45206e', '#63329a');
const VOLT_HI = emi('#fffbd2');

/** Baut alle Kacheln und liefert sie als ein RGBA-Puffer (Layer hintereinander). */
// ---------------------------------------------------------------- Sturmfeste

/** Regen läuft an der Mauer herab: dunkle Bahnen, am Fuß Flechten. */
export function drenched(p: Pix, seed: number, runs: number, R: Col[], lichen: number): Pix {
  const rng = mulberry32(seed);
  for (let k = 0; k < runs; k++) {
    let x = Math.floor(rng() * TILE);
    const y0 = Math.floor(rng() * 10);
    const len = 10 + Math.floor(rng() * 20);
    for (let y = y0; y < Math.min(TILE, y0 + len); y++) {
      p.set(x, y, R[y === y0 ? 1 : 0]);
      if (rng() < 0.16) x = clamp(x + (rng() < 0.5 ? -1 : 1), 0, TILE - 1);
    }
  }
  for (let i = 0; i < lichen; i++) {
    const x = Math.floor(rng() * TILE);
    const y = TILE - 1 - Math.floor(rng() * rng() * 13);
    p.set(x, y, rng() < 0.6 ? PATINA[Math.floor(rng() * 2)] : MOSS[Math.floor(rng() * 2)]);
    if (rng() < 0.4) p.set(x + 1, y, PATINA[0]);
  }
  return p;
}

/** Schießscharte: ein schmaler Schlitz mit Kreuzbalken, tiefschwarz, darunter eine nasse Bahn. */
function arrowSlit(): Pix {
  const p = drenched(bricks(705, FORT, 16, 8, 0.1, 1), 706, 2, FORT, 12);
  p.rect(13, 5, 6, 20, FORT[1]);
  p.rect(14, 6, 4, 18, FORT[0]);
  p.rect(15, 7, 2, 16, 0x05070a);
  p.rect(11, 12, 10, 4, FORT[1]);
  p.rect(12, 13, 8, 2, 0x05070a);
  for (let x = 12; x < 20; x++) p.set(x, 4, FORT[5]);
  for (let y = 25; y < TILE; y++) p.set(15 + (y & 1), y, FORT[0]);
  return p;
}

/** Zinnenkranz: Kupferband mit Grünspan, darüber Zinnen vor schwarzen Scharten. */
function battlement(): Pix {
  const p = bricks(707, FORT, 16, 8, 0.1, 1);
  const rng = mulberry32(708);
  for (let x = 0; x < TILE; x++) {
    // Scharten: zwei je Kachel
    const gap = x % 16 >= 10;
    for (let y = 0; y < 11; y++) {
      if (gap) p.set(x, y, y === 10 ? FORT[1] : 0x06080c);
      else if (y === 0) p.set(x, y, FORT[5]);
      else if (x % 16 === 0 || x % 16 === 9) p.set(x, y, FORT[x % 16 === 0 ? 4 : 1]);
    }
    // Kupferband
    p.set(x, 15, FORT[0]);
    p.set(x, 16, rng() < 0.3 ? PATINA[3] : COPPER[4]);
    p.set(x, 17, rng() < 0.45 ? PATINA[2] : COPPER[3]);
    p.set(x, 18, x % 8 === 3 ? COPPER[5] : rng() < 0.5 ? PATINA[1] : COPPER[2]);
    p.set(x, 19, FORT[0]);
    if (rng() < 0.22) for (let y = 20; y < 20 + Math.floor(rng() * 8); y++) p.set(x, y, PATINA[y & 1]);
  }
  return p;
}

/** Zerfetztes Banner an der Mauer: violettes Tuch mit dem Blitz der Feste. */
function banner(): Pix {
  const p = drenched(bricks(709, FORT, 32, 16, 0.09, 2), 710, 2, FORT, 8);
  const rng = mulberry32(711);
  p.rect(7, 2, 18, 2, COPPER[2]);
  for (let x = 7; x < 25; x++) p.set(x, 2, COPPER[x % 6 === 0 ? 5 : 4]);
  for (let x = 9; x < 23; x++) {
    // unten ausgefranst
    const len = 21 + Math.floor(rng() * 6) - (x === 9 || x === 22 ? 3 : 0);
    for (let y = 4; y < 4 + len; y++) {
      const fold = (x + (y >> 3)) % 5 === 0 ? 1 : (x + (y >> 2)) % 7 === 0 ? 3 : 2;
      p.set(x, y, CLOTH[y > 2 + len ? 0 : fold]);
    }
  }
  // der Blitz
  const Z = ['...XX.', '..XX..', '.XX...', 'XXXXX.', '..XX..', '.XX...', 'XX....', 'X.....'];
  Z.forEach((row, j) =>
    [...row].forEach((c, i) => {
      if (c !== 'X') return;
      p.rect(13 + i, 8 + j * 2, 1, 2, j < 4 ? VOLT : VOLT_LO);
    }),
  );
  p.set(15, 14, VOLT_HI);
  p.set(16, 14, VOLT_HI);
  return p;
}

/** Eisenring mit Kette in der Kasemattenmauer. */
function ironRing(): Pix {
  const p = bricks(715, FORT_DARK, 16, 8, 0.12, 2);
  p.rect(14, 6, 4, 4, IRON[1]);
  p.rect(15, 7, 2, 2, IRON[4]);
  for (let a = 0; a < 16; a++) {
    const x = Math.round(15.5 + Math.cos((a / 16) * 6.283) * 4),
      y = Math.round(14 + Math.sin((a / 16) * 6.283) * 4);
    p.set(x, y, IRON[a < 8 ? 2 : 4]);
  }
  for (let y = 19; y < 30; y++) p.set(15 + ((y >> 1) & 1), y, IRON[y & 1 ? 4 : 2]);
  moss(p, 716, 14);
  return p;
}

/** Nasses Hofpflaster: Platten, in deren Fugen das Wasser steht; einzelne Glanzlichter. */
function wetFlags(seed: number, pools: number, mossAmt: number): Pix {
  const p = floor(seed, mossAmt, FORT_DARK, [PATINA[0], MOSS[0]]);
  const rng = mulberry32(seed * 5 + 3);
  const n = tileNoise(seed + 9, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const v = n(x / TILE, y / TILE);
      if (v > 0.74 - pools * 0.05) {
        // Wasserfilm: dunkel und glatt, am Rand ein matter Saum, darin ein, zwei Glanzlichter
        const edge = v < 0.775 - pools * 0.05;
        p.set(x, y, edge ? FORT_DARK[3] : rng() < 0.025 ? FORT[4] : FORT_DARK[(x + (y >> 1)) % 9 === 0 ? 2 : 1]);
      } else if (rng() < 0.004) p.set(x, y, FORT[4]);
    }
  }
  return p;
}

/** Aufgeweichter Boden der Vorburg: Schlamm, Kiesel, Grasbüschel, kleine Lachen. */
function mud(seed: number, grass: number, stones: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 4, 4),
    b = tileNoise(seed + 2, 8, 8);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const v = a(x / TILE, y / TILE) * 0.65 + b(x / TILE, y / TILE) * 0.35;
      let i = v < 0.3 ? 1 : v < 0.5 ? 2 : v < 0.72 ? 3 : 4;
      if (rng() < 0.1) i += rng() < 0.5 ? -1 : 1;
      p.set(x, y, v < 0.2 ? ((x + y) % 7 === 0 ? FORT[3] : FORT_DARK[1]) : MUD[clamp(i, 1, 5)]);
    }
  }
  for (let k = 0; k < stones; k++) {
    const x = Math.floor(rng() * (TILE - 3)),
      y = Math.floor(rng() * (TILE - 2));
    p.rect(x, y, 2 + Math.floor(rng() * 2), 2, FORT[2 + Math.floor(rng() * 2)]);
    p.set(x, y, FORT[5]);
    p.set(x + 1, y + 1, FORT[1]);
  }
  for (let k = 0; k < grass; k++) {
    const x = 1 + Math.floor(rng() * (TILE - 2)),
      y = 2 + Math.floor(rng() * (TILE - 3));
    p.set(x, y, GRASS[1]);
    p.set(x, y - 1, GRASS[2]);
    p.set(x - 1, y, GRASS[0]);
    if (rng() < 0.5) p.set(x + 1, y - 1, GRASS[1]);
  }
  return p;
}

/**
 * Blitzableiter: ein Pfeiler aus genieteten Kupferplatten, von Grünspan überlaufen.
 * part 0 = Sockel, 1 = Schaft mit glimmender Wicklung, 2 = Fangkorb an der Spitze.
 */
function rod(part: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(731 + part);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 15,
        ly = y & 15;
      let i = 3 + (((x >> 4) + (y >> 4)) & 1 ? 0 : 1);
      if (lx === 15 || ly === 15) i = 0;
      else if (lx === 0 || ly === 0) i++;
      else if (rng() < 0.1) i--;
      p.set(x, y, COPPER[clamp(i, 0, 5)]);
    }
  }
  // Nieten
  for (let y = 2; y < TILE; y += 16) {
    for (let x = 2; x < TILE; x += 16) {
      for (const [dx, dy] of [
        [0, 0],
        [10, 0],
        [0, 10],
        [10, 10],
      ]) {
        p.set(x + dx, y + dy, COPPER[5]);
        p.set(x + dx + 1, y + dy + 1, COPPER[1]);
      }
    }
  }
  // Grünspan läuft von den Fugen herab
  for (let k = 0; k < 14; k++) {
    let x = Math.floor(rng() * TILE);
    const y0 = rng() < 0.5 ? 0 : 16;
    const len = 4 + Math.floor(rng() * 11);
    for (let y = y0; y < y0 + len; y++) {
      p.set(x, y, PATINA[y - y0 < 2 ? 3 : y & 1 ? 2 : 1]);
      if (rng() < 0.2) x = clamp(x + (rng() < 0.5 ? -1 : 1), 0, TILE - 1);
    }
  }
  if (part === 0) {
    // Sockel: Stein mit Kupferkante
    for (let x = 0; x < TILE; x++) {
      p.set(x, 21, COPPER[5]);
      p.set(x, 22, COPPER[1]);
      for (let y = 23; y < TILE; y++) p.set(x, y, y === 23 ? FORT[5] : y === 31 ? FORT[0] : FORT[(x >> 3) & 1 ? 2 : 3]);
    }
    drenched(p, 741, 0, FORT, 12);
  } else if (part === 1) {
    // Wicklung: drei glimmende Windungen zwischen Isolatoren
    for (const y of [5, 14, 23]) {
      for (let x = 0; x < TILE; x++) {
        p.set(x, y - 1, COPPER[0]);
        p.set(x, y, (x + y) % 6 < 4 ? VOLT : VOLT_LO);
        p.set(x, y + 1, (x + y) % 6 === 1 ? VOLT_HI : VOLT_LO);
        p.set(x, y + 2, COPPER[0]);
      }
    }
  } else {
    // Fangkorb: Gitterstäbe vor dem Dunkel, in der Mitte der glühende Kern
    for (let y = 3; y < 22; y++) {
      for (let x = 0; x < TILE; x++) {
        const bar = x % 8 === 0 || x % 8 === 1;
        p.set(x, y, bar ? COPPER[x % 8 === 0 ? 5 : 2] : y > 8 && y < 17 ? ((x + y) & 1 ? VOLT : VOLT_LO) : 0x07090c);
      }
    }
    for (let x = 0; x < TILE; x++) {
      p.set(x, 0, COPPER[5]);
      p.set(x, 1, PATINA[3]);
      p.set(x, 2, COPPER[1]);
      p.set(x, 22, COPPER[5]);
      p.set(x, 23, COPPER[1]);
      if (x % 8 > 1) {
        p.set(x, 12, VOLT_HI);
        p.set(x, 13, VOLT_HI);
      }
    }
  }
  return p;
}

/** Abgebrochener Turmstumpf: oben ausgebrochenes Mauerwerk mit einem Band aus Grünspan. */
function stump(upper: boolean): Pix {
  const p = drenched(bricks(upper ? 752 : 751, FORT_DARK, 16, 16, 0.1, 3), upper ? 754 : 753, 3, FORT_DARK, upper ? 4 : 16);
  for (let x = 0; x < TILE; x++) {
    if (upper) {
      p.set(x, 0, FORT[5]);
      p.set(x, 1, FORT[x % 5 === 0 ? 1 : 4]);
      p.set(x, 12, FORT_DARK[0]);
      p.set(x, 13, x % 4 === 3 ? PATINA[1] : PATINA[3]);
      p.set(x, 14, x % 4 === 1 ? PATINA[4] : PATINA[2]);
      p.set(x, 15, FORT_DARK[0]);
    } else {
      p.set(x, 24, FORT[5]);
      for (let y = 25; y < 31; y++) p.set(x, y, FORT_DARK[(x >> 3) & 1 ? 3 : 4]);
      p.set(x, 31, FORT_DARK[0]);
    }
  }
  return p;
}

// ---- Sturmfeste
export function sturmTiles(list: Pix[]): void {
  list[T.FORT_WALL] = drenched(bricks(701, FORT, 16, 8, 0.1, 2), 702, 4, FORT, 26);
  list[T.FORT_WALL2] = drenched(bricks(703, FORT, 32, 16, 0.09, 3), 704, 3, FORT, 14);
  list[T.FORT_SLIT] = arrowSlit();
  list[T.FORT_TOP] = battlement();
  list[T.FORT_BANNER] = banner();
  const caseWall = bricks(713, FORT_DARK, 16, 8, 0.12, 3);
  moss(caseWall, 714, 20);
  list[T.FORT_BRICK] = caseWall;
  list[T.FORT_RING] = ironRing();
  list[T.FORT_FLOOR] = wetFlags(721, 0, 0);
  list[T.FORT_FLOOR2] = wetFlags(722, 2, 6);
  list[T.FORT_FLOOR3] = wetFlags(723, 4, 12);
  list[T.FORT_MUD] = mud(725, 5, 3);
  list[T.FORT_MUD2] = mud(726, 12, 2);
  list[T.FORT_MUD3] = mud(727, 2, 7);
  list[T.FORT_CASE] = floor(741, 0, FORT_DARK, [FORT[3], FORT[4]]);
  list[T.FORT_CASE2] = floor(742, 7, FORT_DARK, [FORT[3], MOSS[0]]);
  list[T.FORT_SLAB] = floor(745, 4, FORT, [PATINA[0], PATINA[1]]);
  list[T.FORT_SLAB2] = floor(746, 12, FORT, [PATINA[0], MOSS[0]]);
  list[T.FORT_RUNE] = runeFloor(floor(747, 0, FORT_DARK), FORT_DARK);
  list[T.FORT_VAULT] = vault(FORT_DARK, FORT, 59);
  list[T.FORT_PILLAR] = pillar(false, FORT);
  list[T.FORT_PILLAR_TOP] = pillar(true, FORT);
  list[T.FORT_TRIM] = trim(FORT, FORT_DARK, VOLT, CYAN);
  list[T.FORT_LOW] = lowWall(FORT, 761);
  list[T.FORT_CAP] = bricks(763, FORT, 16, 16, 0.1, 1);
  list[T.FORT_ROD] = rod(0);
  list[T.FORT_ROD2] = rod(1);
  list[T.FORT_ROD3] = rod(2);
  list[T.FORT_STUMP] = stump(false);
  list[T.FORT_STUMP2] = stump(true);
}
