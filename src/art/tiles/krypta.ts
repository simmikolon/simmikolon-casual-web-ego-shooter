// Kacheln der Glutkrypta: Basalt, Asche, Glut und Lava.
import { Pix, emi } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { ASHES, BASALT, CINDER, CYAN, HEAT, IRON, bigPillar, bricks, floor, lava, lavaFall, pillar, runeFloor, runeWall, sarcSide, sarcTop, soot, tileNoise, trim, vault } from './common';
import { T, TILE } from './ids';

/** Mauerwerk mit einem glühenden Riss. */
function basaltCrack(seed: number): Pix {
  const p = bricks(seed, BASALT, 16, 8, 0.1, 1);
  const rng = mulberry32(seed * 3 + 7);
  let x = 10 + Math.floor(rng() * 12);
  const y0 = 3 + Math.floor(rng() * 6),
    y1 = 26 + Math.floor(rng() * 5);
  for (let y = y0; y <= y1; y++) {
    // zur Mitte hin breiter und heißer
    const k = 1 - Math.abs((y - y0) / (y1 - y0) - 0.55) * 1.8;
    p.set(x - 1, y, BASALT[0]);
    p.set(x + 1, y, BASALT[0]);
    p.set(x, y, k > 0.55 ? HEAT[4] : k > 0.2 ? HEAT[2] : HEAT[0]);
    if (k > 0.6 && rng() < 0.6) {
      const side = rng() < 0.5 ? -1 : 1;
      p.set(x + side, y, HEAT[1]);
      p.set(x + side * 2, y, BASALT[0]);
    }
    const r = rng();
    if (r < 0.3) x--;
    else if (r < 0.6) x++;
    x = clamp(x, 4, 27);
  }
  soot(p, seed + 1, 12);
  return p;
}

function ashFloor(seed: number, ash: number, sparks: number): Pix {
  const p = floor(seed, ash, CINDER, ASHES);
  const rng = mulberry32(seed * 5 + 3);
  // Glutreste in den Fugen
  for (let i = 0; i < sparks; i++) {
    const x = rng() < 0.5 ? 15 : Math.floor(rng() * TILE);
    const y = x === 15 ? Math.floor(rng() * TILE) : rng() < 0.5 ? 15 : 31;
    p.set(x, y, rng() < 0.3 ? HEAT[2] : HEAT[0]);
  }
  return p;
}

/** Rand der Glutrinne: sichtbar sind nur die obersten 8 Zeilen (die Glut liegt 0,25 tief). */
function lavaRim(): Pix {
  const rng = mulberry32(321);
  const p = new Pix(TILE, TILE);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, BASALT[x % 16 === 15 ? 2 : 5]); // Kante des Bodens
    p.set(x, 1, BASALT[3]);
    p.set(x, 2, BASALT[rng() < 0.3 ? 1 : 2]);
    p.set(x, 3, rng() < 0.35 ? HEAT[0] : BASALT[1]);
    p.set(x, 4, rng() < 0.75 ? HEAT[0] : BASALT[0]);
    p.set(x, 5, rng() < 0.3 ? HEAT[2] : HEAT[1]);
    p.set(x, 6, rng() < 0.3 ? HEAT[3] : HEAT[2]);
    for (let y = 7; y < TILE; y++) p.set(x, y, HEAT[rng() < 0.3 ? 4 : 3]);
  }
  return p;
}

/** Öffnung, aus der der Glutfall strömt. Sichtbar ist die untere Hälfte (das Gewölbe ist 2,5 hoch). */
function fallMouth(): Pix {
  const p = bricks(331, BASALT, 16, 8, 0.1, 1);
  const fall = lavaFall();
  for (let x = 0; x < TILE; x++) {
    // Sturz über der Öffnung
    p.set(x, 16, BASALT[5]);
    p.set(x, 17, BASALT[4]);
    p.set(x, 18, BASALT[3]);
    p.set(x, 19, BASALT[1]);
    for (let y = 20; y < TILE; y++) {
      // Bogen: an den Seiten setzt die Glut tiefer an
      const edge = Math.abs(x - 15.5);
      const top = 20 + Math.max(0, edge - 9) * 1.4;
      if (y < top) p.set(x, y, BASALT[0]);
      else if (y < top + 1.5) p.set(x, y, HEAT[6]);
      else {
        const i = (y * TILE + x) * 4;
        p.d[i] = fall.d[i];
        p.d[i + 1] = fall.d[i + 1];
        p.d[i + 2] = fall.d[i + 2];
        p.d[i + 3] = fall.d[i + 3];
      }
    }
  }
  return p;
}

/** Steg: Eisenrost, durch dessen Löcher die Glut heraufscheint. */
function grate(): Pix {
  const p = new Pix(TILE, TILE);
  const n = tileNoise(341, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const hole = x % 4 >= 1 && x % 4 <= 2 && y % 4 >= 1 && y % 4 <= 2;
      if (hole) {
        const h = n((x + 0.5) / TILE, (y + 0.5) / TILE);
        p.set(x, y, h > 0.62 ? HEAT[2] : h > 0.4 ? HEAT[1] : HEAT[0]);
      } else {
        p.set(x, y, x % 4 === 0 && y % 4 === 0 ? IRON[4] : x % 4 === 3 || y % 4 === 3 ? IRON[1] : IRON[3]);
      }
    }
  }
  // schwere Träger am Rand und in der Mitte, mit Nieten
  for (let i = 0; i < TILE; i++) {
    for (const k of [0, 15, 16, 31]) {
      const c = k === 0 || k === 16 ? IRON[4] : IRON[1];
      p.set(i, k, c);
      p.set(k, i, c);
    }
    for (const k of [1, 14, 17, 30]) {
      p.set(i, k, IRON[2]);
      p.set(k, i, IRON[2]);
    }
  }
  for (const a of [1, 14, 17, 30]) for (const b of [1, 14, 17, 30]) p.set(a, b, IRON[4]);
  return p;
}

// ---- Glutkrypta
export function kryptaTiles(list: Pix[]): void {
  const basalt = bricks(111, BASALT, 16, 8, 0.1, 2);
  soot(basalt, 112, 22);
  list[T.BASALT] = basalt;
  list[T.BASALT2] = bricks(113, BASALT, 16, 8, 0.12, 3);
  list[T.BASALT_CRACK] = basaltCrack(114);
  list[T.EMBER_RUNE] = runeWall(115, 2, emi('#ff9a2e'), BASALT, CINDER);
  list[T.EMBER_TRIM] = trim(BASALT, CINDER, emi('#ff9a2e'), CYAN);
  list[T.ASH] = ashFloor(121, 0, 0);
  list[T.ASH2] = ashFloor(122, 8, 0);
  list[T.ASH3] = ashFloor(123, 14, 5);
  list[T.ASH_RUNE] = runeFloor(floor(131, 0, CINDER, ASHES), CINDER);
  list[T.VAULT] = vault();
  list[T.LAVA] = lava();
  list[T.LAVAFALL] = lavaFall();
  list[T.LAVARIM] = lavaRim();
  list[T.FALLMOUTH] = fallMouth();
  list[T.GRATE] = grate();
  list[T.SARC] = sarcSide();
  list[T.SARCTOP] = sarcTop();
  list[T.EMBER_PILLAR] = pillar(false, BASALT);
  list[T.EMBER_PILLAR_TOP] = pillar(true, BASALT);
  list[T.OBSIDIAN] = bigPillar(false, CINDER, CYAN, false);
  list[T.OBSIDIAN2] = bigPillar(true, CINDER, CYAN, false);
}
