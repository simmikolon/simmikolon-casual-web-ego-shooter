// Kacheln des Klosterhofs (Gruft): Bruchstein, Runen, Säulen, Altar.
import { Pix, hex } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { CYAN, DARK, MAGENTA, RUNES, STONE, VIOLET, WOOD, bigPillar, bricks, floor, lowWall, moss, pillar, runeFloor, runeWall, trim } from './common';
import { T, TILE } from './ids';

function ceiling(): Pix {
  const rng = mulberry32(57);
  const p = new Pix(TILE, TILE);
  for (let pl = 0; pl < 4; pl++) {
    const base = 2 + (pl % 2);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < TILE; x++) {
        let i = base;
        if (y === 0) i++;
        if (y === 7) i = 0;
        else if (rng() < 0.18) i--;
        p.set(x, pl * 8 + y, WOOD[clamp(i, 0, 5)]);
      }
    }
    // Maserung
    for (let g = 0; g < 3; g++) {
      const y = pl * 8 + 2 + Math.floor(rng() * 4);
      const x0 = Math.floor(rng() * TILE),
        len = 5 + Math.floor(rng() * 12);
      for (let x = 0; x < len; x++) p.set((x0 + x) % TILE, y, WOOD[1]);
    }
    // Nägel
    p.set(3 + (pl & 1) * 16, pl * 8 + 3, hex('#8f8aa6'));
    p.set(19 - (pl & 1) * 16 + 8, pl * 8 + 3, hex('#8f8aa6'));
  }
  return p;
}

function altarSide(): Pix {
  const p = bricks(71, DARK, 16, 8, 0.08, 0);
  // sichtbar ist nur die untere Hälfte (der Altar ist 0,5 hoch)
  for (let x = 0; x < TILE; x++) {
    p.set(x, 16, DARK[5]);
    p.set(x, 17, DARK[4]);
    p.set(x, 18, DARK[1]);
    p.set(x, 30, DARK[1]);
    p.set(x, 31, DARK[0]);
  }
  for (let k = 0; k < 2; k++) {
    const x0 = 4 + k * 16;
    p.rect(x0, 20, 9, 9, DARK[0]);
    p.stamp(x0 + 1, 20, RUNES[k + 1].slice(0, 9), { X: VIOLET });
  }
  return p;
}

function altarTop(): Pix {
  const p = bricks(72, DARK, 16, 16, 0.1, 1);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.max(Math.abs(x - 15.5), Math.abs(y - 15.5));
      if (d > 11 && d < 14) p.set(x, y, DARK[0]);
      if (d > 12 && d < 13) p.set(x, y, VIOLET);
    }
  }
  return p;
}

// ---- Klosterhof (Gruft)
export function klosterTiles(list: Pix[]): void {
  const brick = bricks(11, STONE, 16, 8, 0.1, 2);
  moss(brick, 12, 18);
  list[T.BRICK] = brick;
  list[T.BRICK2] = bricks(13, STONE, 16, 8, 0.12, 3);
  list[T.RUNE_C] = runeWall(14, 0, CYAN);
  list[T.RUNE_M] = runeWall(15, 1, MAGENTA);
  list[T.BLOCKS] = bricks(16, DARK, 32, 16, 0.08, 3);
  list[T.PILLAR] = pillar(false);
  list[T.PILLAR_TOP] = pillar(true);
  list[T.TRIM] = trim();
  list[T.FLOOR] = floor(21, 0);
  list[T.FLOOR2] = floor(22, 6);
  list[T.FLOOR3] = floor(23, 14);
  list[T.RUNEFLOOR] = runeFloor();
  list[T.CEIL] = ceiling();
  list[T.ALTAR] = altarSide();
  list[T.ALTARTOP] = altarTop();
  list[T.LOWWALL] = lowWall();
  list[T.BIGPILLAR] = bigPillar(false);
  list[T.BIGPILLAR2] = bigPillar(true);
}
