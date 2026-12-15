// Prozedural erzeugte 32x32-Texturen für Wände, Böden und Decken.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';

export const TILE = 32;

export const T = {
  BRICK: 0,
  BRICK2: 1,
  RUNE_C: 2,
  RUNE_M: 3,
  BLOCKS: 4,
  PILLAR: 5,
  PILLAR_TOP: 6,
  TRIM: 7,
  FLOOR: 8,
  FLOOR2: 9,
  FLOOR3: 10,
  RUNEFLOOR: 11,
  CEIL: 12,
  ALTAR: 13,
  ALTARTOP: 14,
  LOWWALL: 15,
  BIGPILLAR: 16,
  BIGPILLAR2: 17,
  COUNT: 18,
} as const;

const STONE = ramp('#17131f', '#2a2638', '#423d55', '#5e5975', '#7f7a96', '#a5a1ba');
const DARK = ramp('#120f1a', '#221d2e', '#353046', '#4c4662', '#676080', '#8a83a3');
const SLATE = ramp('#10121a', '#1d222e', '#2e3645', '#424d5e', '#5a677a', '#7a889e');
const WOOD = ramp('#150d13', '#2b1a22', '#46282e', '#663c38', '#875846', '#a87a5c');
const MOSS = ramp('#1d3a2a', '#2f6a3a', '#5fa046');

const CYAN = emi('#4df3ff');
const MAGENTA = emi('#ff3df0');
const VIOLET = emi('#b56bff');
const VIOLET_HI = emi('#e6c8ff');

function bricks(seed: number, R: Col[], bw: number, bh: number, noise = 0.1, cracks = 2): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(TILE, TILE);
  const rows = TILE / bh;
  for (let r = 0; r < rows; r++) {
    const off = r & 1 ? bw >> 1 : 0;
    for (let b = 0; b < TILE / bw; b++) {
      const base = 2 + (rng() < 0.3 ? 1 : 0) - (rng() < 0.25 ? 1 : 0);
      for (let py = 0; py < bh; py++) {
        for (let px = 0; px < bw; px++) {
          const X = (off + b * bw + px) % TILE,
            Y = r * bh + py;
          let i: number;
          if (py === bh - 1 || px === bw - 1) i = 0;
          else {
            i = base;
            if (py === 0 || px === 0) i++;
            else if (py === bh - 2 || px === bw - 2) i--;
            if (rng() < noise) i += rng() < 0.5 ? -1 : 1;
            i = clamp(i, 1, R.length - 1);
          }
          p.set(X, Y, R[i]);
        }
      }
    }
  }
  // Risse: kurze dunkle Zufallspfade
  for (let c = 0; c < cracks; c++) {
    let x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * TILE);
    const n = 4 + Math.floor(rng() * 6);
    for (let i = 0; i < n; i++) {
      p.set((x + TILE) % TILE, (y + TILE) % TILE, R[0]);
      x += rng() < 0.5 ? 1 : rng() < 0.5 ? -1 : 0;
      y += rng() < 0.7 ? 1 : 0;
    }
  }
  return p;
}

function moss(p: Pix, seed: number, amount: number): void {
  const rng = mulberry32(seed);
  for (let i = 0; i < amount; i++) {
    const x = Math.floor(rng() * TILE);
    const y = TILE - 1 - Math.floor(rng() * rng() * 14);
    p.set(x, y, MOSS[Math.floor(rng() * 3)]);
    if (rng() < 0.5) p.set(x + 1, y, MOSS[Math.floor(rng() * 2)]);
  }
}

const RUNES: string[][] = [
  ['..X.X..', '.X.X.X.', 'X..X..X', '...X...', '..XXX..', '.X.X.X.', 'X..X..X', '...X...', '...X...'],
  ['X.....X', '.X...X.', '..X.X..', '...X...', '..X.X..', '.X...X.', 'X..X..X', '...X...', '..XXX..'],
  ['...X...', '..XXX..', '.X.X.X.', 'X..X..X', '...X...', '...X...', '.XXXXX.', '...X...', '..X.X..'],
];

function runeWall(seed: number, glyph: number, col: Col): Pix {
  const p = bricks(seed, STONE, 16, 8, 0.1, 1);
  // vertiefte Platte mit leuchtender Glyphe
  p.rect(10, 8, 12, 16, DARK[0]);
  p.rect(11, 9, 10, 14, DARK[1]);
  for (let x = 10; x < 22; x++) p.set(x, 24, STONE[4]);
  for (let y = 8; y < 24; y++) p.set(22, y, STONE[4]);
  p.stamp(12, 11, RUNES[glyph], { X: col });
  return p;
}

function pillar(top: boolean): Pix {
  const rng = mulberry32(top ? 91 : 90);
  const p = new Pix(TILE, TILE);
  const prof = [1, 2, 3, 4, 4, 3, 2, 1];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let i = prof[x & 7];
      if (x < 2 || x > 29) i -= 1;
      if (rng() < 0.06) i -= 1;
      p.set(x, y, STONE[clamp(i, 0, 5)]);
    }
  }
  const band = (y: number, h: number): void => {
    for (let x = 0; x < TILE; x++) {
      p.set(x, y, STONE[5]);
      for (let j = 1; j < h - 1; j++) p.set(x, y + j, STONE[(x >> 2) & 1 ? 3 : 4]);
      p.set(x, y + h - 1, STONE[0]);
    }
  };
  if (top) {
    band(16, 5); // Kapitell (sichtbar direkt unter dem Gesims)
  } else {
    band(26, 6); // Sockel
    band(12, 3); // Zierring
  }
  return p;
}

function trim(): Pix {
  // vertikal 16er-periodisch: das Gesims wird immer nur halb hoch gezeigt
  const p = new Pix(TILE, TILE);
  for (let half = 0; half < 2; half++) {
    const o = half * 16;
    for (let x = 0; x < TILE; x++) {
      p.set(x, o, STONE[0]);
      p.set(x, o + 1, STONE[5]);
      p.set(x, o + 2, STONE[4]);
      p.set(x, o + 3, STONE[3]);
      p.set(x, o + 4, STONE[1]);
      for (let y = 5; y <= 10; y++) p.set(x, o + y, DARK[2 - ((x + y) % 7 === 0 ? 1 : 0)]);
      p.set(x, o + 11, STONE[1]);
      p.set(x, o + 12, STONE[4]);
      p.set(x, o + 13, STONE[3]);
      p.set(x, o + 14, STONE[2]);
      p.set(x, o + 15, STONE[0]);
    }
    // leuchtende Rauten und Punkte im Fries
    for (let k = 0; k < 4; k++) {
      const cx = 4 + k * 8;
      const c = k & 1 ? CYAN : MAGENTA;
      p.set(cx, o + 6, c);
      p.set(cx - 1, o + 7, c);
      p.set(cx, o + 7, emi('#ffffff'));
      p.set(cx + 1, o + 7, c);
      p.set(cx, o + 8, c);
    }
  }
  return p;
}

function floor(seed: number, mossAmt: number): Pix {
  const p = bricks(seed, SLATE, 16, 16, 0.16, 3);
  const rng = mulberry32(seed * 7 + 1);
  // kleine Kiesel / Abplatzer
  for (let i = 0; i < 10; i++) {
    const x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * TILE);
    p.set(x, y, SLATE[rng() < 0.5 ? 1 : 4]);
  }
  if (mossAmt > 0) {
    for (let i = 0; i < mossAmt; i++) {
      p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), MOSS[Math.floor(rng() * 2)]);
    }
  }
  return p;
}

function runeFloor(): Pix {
  const p = floor(31, 0);
  // eingelassene, leuchtende Raute
  const cx = 15.5,
    cy = 15.5;
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.abs(x - cx) + Math.abs(y - cy);
      if (d > 9.5 && d < 12.5) p.set(x, y, SLATE[0]);
      if (d > 10.2 && d < 11.8) p.set(x, y, VIOLET);
      if (d < 2.2) p.set(x, y, VIOLET_HI);
      else if (d < 3.6) p.set(x, y, SLATE[0]);
    }
  }
  for (const [x, y] of [
    [15, 7],
    [16, 7],
    [15, 24],
    [16, 24],
    [7, 15],
    [7, 16],
    [24, 15],
    [24, 16],
  ]) {
    p.set(x, y, VIOLET);
  }
  return p;
}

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

function lowWall(): Pix {
  const p = bricks(81, STONE, 16, 8, 0.12, 3);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, STONE[5]);
    p.set(x, 1, STONE[4]);
    p.set(x, 2, STONE[4]);
    p.set(x, 3, x % 16 === 15 ? STONE[1] : STONE[3]);
    p.set(x, 4, STONE[0]);
  }
  moss(p, 82, 26);
  return p;
}

function bigPillar(upper: boolean): Pix {
  const p = bricks(upper ? 96 : 95, DARK, 16, 16, 0.1, 2);
  for (let x = 0; x < TILE; x++) {
    if (upper) {
      // umlaufendes Leuchtband
      p.set(x, 13, DARK[0]);
      p.set(x, 14, x % 4 === 3 ? DARK[1] : emi('#ff9a2e'));
      p.set(x, 15, DARK[0]);
    } else {
      p.set(x, 24, DARK[5]);
      for (let y = 25; y < 31; y++) p.set(x, y, DARK[(x >> 3) & 1 ? 3 : 4]);
      p.set(x, 31, DARK[0]);
    }
  }
  if (!upper) moss(p, 97, 14);
  return p;
}

/** Baut alle Kacheln und liefert sie als ein RGBA-Puffer (Layer hintereinander). */
export function buildTiles(): { data: Uint8Array; list: Pix[] } {
  const list: Pix[] = new Array(T.COUNT);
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

  const data = new Uint8Array(T.COUNT * TILE * TILE * 4);
  list.forEach((p, i) => data.set(p.d, i * TILE * TILE * 4));
  return { data, list };
}
