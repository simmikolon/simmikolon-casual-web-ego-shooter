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
  // Glutkrypta
  BASALT: 18,
  BASALT2: 19,
  BASALT_CRACK: 20,
  EMBER_RUNE: 21,
  EMBER_TRIM: 22,
  ASH: 23,
  ASH2: 24,
  ASH3: 25,
  ASH_RUNE: 26,
  VAULT: 27,
  LAVA: 28,
  LAVAFALL: 29,
  LAVARIM: 30,
  FALLMOUTH: 31,
  GRATE: 32,
  SARC: 33,
  SARCTOP: 34,
  EMBER_PILLAR: 35,
  EMBER_PILLAR_TOP: 36,
  OBSIDIAN: 37,
  OBSIDIAN2: 38,
  // Beinhaus
  OSS_SKULLS: 39,
  OSS_SKULLS_LIT: 40,
  OSS_BONES: 41,
  OSS_STONE: 42,
  OSS_FLOOR: 43,
  OSS_FLOOR2: 44,
  OSS_FLOOR3: 45,
  OSS_RUNE: 46,
  OSS_VAULT: 47,
  OSS_JAMB: 48,
  OSS_ARCH_L: 49,
  OSS_ARCH_R: 50,
  OSS_PILLAR: 51,
  OSS_PILLAR_TOP: 52,
  OSS_BOX: 53,
  OSS_BOXTOP: 54,
  OSS_SILL_H: 55,
  OSS_SILL_V: 56,
  COUNT: 57,
} as const;

const STONE = ramp('#17131f', '#2a2638', '#423d55', '#5e5975', '#7f7a96', '#a5a1ba');
const STONE_RAMP = STONE;
const DARK = ramp('#120f1a', '#221d2e', '#353046', '#4c4662', '#676080', '#8a83a3');
const DARK_RAMP = DARK;
const SLATE = ramp('#10121a', '#1d222e', '#2e3645', '#424d5e', '#5a677a', '#7a889e');
const SLATE_RAMP = SLATE;
const WOOD = ramp('#150d13', '#2b1a22', '#46282e', '#663c38', '#875846', '#a87a5c');
const MOSS = ramp('#1d3a2a', '#2f6a3a', '#5fa046');
// Glutkrypta: warmer, rußiger Stein und Eisen
const BASALT = ramp('#130b0e', '#23161a', '#392629', '#533b3a', '#725852', '#967a6e');
const BASALT_RAMP = BASALT;
const CINDER = ramp('#0f0a0d', '#1c1417', '#2c2124', '#413234', '#5a4847', '#776460');
const IRON = ramp('#0b0a0f', '#17161e', '#272631', '#3c3b49', '#59586e');
const ASHES = ramp('#4a3d3f', '#6b5a58', '#8d7b74');
// Glut von dunkelrot bis weißgelb – alles leuchtend
const HEAT = ['#7a1408', '#b5270a', '#e2480e', '#ff7a18', '#ffab2e', '#ffdc66', '#fff4b8'].map((c) => emi(c));
const CRUST = ramp('#1c0907', '#2e100a', '#43190e');

// Beinhaus: Gebein, kühler grünlicher Stein, dunkle Bodenplatten
const BONE = ramp('#1b1812', '#3b3528', '#625944', '#8d8266', '#b9ad8b', '#e0d7b8');
const CRYPT = ramp('#0d1312', '#19231f', '#28362f', '#3b4d43', '#536a5c', '#718a79');
const FLAG = ramp('#0b1113', '#141e21', '#1f2d31', '#2e4045', '#41585c', '#5a7478');
const GHOST = emi('#3dffa6');
const GHOST_HI = emi('#d4ffe9');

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

function runeWall(seed: number, glyph: number, col: Col, R: Col[] = STONE, D: Col[] = DARK): Pix {
  const p = bricks(seed, R, 16, 8, 0.1, 1);
  // vertiefte Platte mit leuchtender Glyphe
  p.rect(10, 8, 12, 16, D[0]);
  p.rect(11, 9, 10, 14, D[1]);
  for (let x = 10; x < 22; x++) p.set(x, 24, R[4]);
  for (let y = 8; y < 24; y++) p.set(22, y, R[4]);
  p.stamp(12, 11, RUNES[glyph], { X: col });
  return p;
}

function pillar(top: boolean, STONE: Col[] = STONE_RAMP): Pix {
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

function trim(STONE: Col[] = STONE_RAMP, DARK: Col[] = DARK_RAMP, gemA: Col = MAGENTA, gemB: Col = CYAN): Pix {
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
      const c = k & 1 ? gemB : gemA;
      p.set(cx, o + 6, c);
      p.set(cx - 1, o + 7, c);
      p.set(cx, o + 7, emi('#ffffff'));
      p.set(cx + 1, o + 7, c);
      p.set(cx, o + 8, c);
    }
  }
  return p;
}

function floor(seed: number, mossAmt: number, SLATE: Col[] = SLATE_RAMP, speck: Col[] = MOSS): Pix {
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
      p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), speck[Math.floor(rng() * 2)]);
    }
  }
  return p;
}

function runeFloor(p: Pix = floor(31, 0), SLATE: Col[] = SLATE_RAMP): Pix {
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

function bigPillar(upper: boolean, DARK: Col[] = DARK_RAMP, band: Col = emi('#ff9a2e'), mossy = true): Pix {
  const p = bricks(upper ? 96 : 95, DARK, 16, 16, 0.1, 2);
  for (let x = 0; x < TILE; x++) {
    if (upper) {
      // umlaufendes Leuchtband
      p.set(x, 13, DARK[0]);
      p.set(x, 14, x % 4 === 3 ? DARK[1] : band);
      p.set(x, 15, DARK[0]);
    } else {
      p.set(x, 24, DARK[5]);
      for (let y = 25; y < 31; y++) p.set(x, y, DARK[(x >> 3) & 1 ? 3 : 4]);
      p.set(x, 31, DARK[0]);
    }
  }
  if (!upper && mossy) moss(p, 97, 14);
  return p;
}

// ---------------------------------------------------------------- Glutkrypta

/** Kachelbares Wertrauschen: Zufallsgitter mit Periode perX x perY, weich interpoliert. u,v in Kacheln. */
function tileNoise(seed: number, perX: number, perY: number): (u: number, v: number) => number {
  const rng = mulberry32(seed);
  const g = new Float32Array(perX * perY);
  for (let i = 0; i < g.length; i++) g[i] = rng();
  const ease = (t: number): number => t * t * (3 - 2 * t);
  return (u, v) => {
    const fx = (((u % 1) + 1) % 1) * perX,
      fy = (((v % 1) + 1) % 1) * perY;
    const x0 = Math.floor(fx) % perX,
      y0 = Math.floor(fy) % perY;
    const x1 = (x0 + 1) % perX,
      y1 = (y0 + 1) % perY;
    const tx = ease(fx - Math.floor(fx)),
      ty = ease(fy - Math.floor(fy));
    const a = g[y0 * perX + x0],
      b = g[y0 * perX + x1],
      c = g[y1 * perX + x0],
      d = g[y1 * perX + x1];
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
}

/** Ruß und Asche, die sich am Wandfuß sammeln. */
function soot(p: Pix, seed: number, amount: number): void {
  const rng = mulberry32(seed);
  for (let i = 0; i < amount; i++) {
    const x = Math.floor(rng() * TILE);
    const y = TILE - 1 - Math.floor(rng() * rng() * 12);
    p.set(x, y, rng() < 0.75 ? BASALT[0] : ASHES[0]);
    if (rng() < 0.4) p.set(x + 1, y, BASALT[1]);
  }
}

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

/** Deckengewölbe: Steinplatten mit Kreuzrippen, die sich in jeder Zellenmitte treffen. */
function vault(slab: Col[] = CINDER, rib: Col[] = BASALT, seed = 57): Pix {
  const p = bricks(seed, slab, 16, 16, 0.12, 2);
  for (let i = 0; i < TILE; i++) {
    for (const x of [i, TILE - 1 - i]) {
      p.set(x, i, rib[4]);
      p.set(x + 1, i, rib[2]);
      p.set(x - 1, i, slab[0]);
    }
  }
  // Schlussstein
  p.disc(16, 16, 3.4, 3.4, rib[1]);
  p.disc(16, 16, 2.4, 2.4, rib[4]);
  p.disc(15.6, 15.6, 1.2, 1.2, rib[5]);
  return p;
}

/** Glut: dunkle Krustenplatten, dazwischen glühende Adern. In beide Richtungen kachelbar. */
function lava(): Pix {
  const p = new Pix(TILE, TILE);
  const n1 = tileNoise(301, 4, 4),
    n2 = tileNoise(302, 8, 8),
    w1 = tileNoise(303, 3, 3),
    w2 = tileNoise(304, 3, 3),
    grain = tileNoise(305, 16, 16);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      // verzerrtes Rauschen; wo es durch die Mitte läuft, liegt eine Ader
      const wu = u + (w1(u, v) - 0.5) * 0.4,
        wv = v + (w2(u, v) - 0.5) * 0.4;
      const n = n1(wu, wv) * 0.65 + n2(wu, wv) * 0.35;
      const vein = 0.96 - Math.abs(n - 0.5) * 8.2 + (grain(u, v) - 0.5) * 0.24;
      let c: Col;
      if (vein > 0.86) c = HEAT[6];
      else if (vein > 0.7) c = HEAT[5];
      else if (vein > 0.52) c = HEAT[4];
      else if (vein > 0.34) c = HEAT[3];
      else if (vein > 0.16) c = HEAT[2];
      else if (vein > -0.02) c = HEAT[1];
      else if (vein > -0.2) c = HEAT[0];
      else c = CRUST[vein > -0.5 ? 2 : grain(v, u) > 0.5 ? 1 : 0];
      p.set(x, y, c);
    }
  }
  return p;
}

/** Glutfall: senkrechte Strähnen, nach oben und unten kachelbar (die Textur läuft im Shader). */
function lavaFall(): Pix {
  const p = new Pix(TILE, TILE);
  const streak = tileNoise(311, 8, 2),
    fine = tileNoise(312, 16, 4),
    blob = tileNoise(313, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      let n = streak(u, v) * 0.6 + fine(u, v) * 0.25 + blob(u, v) * 0.3;
      // zu den Seiten hin kühler, damit der Fall wie eine runde Säule wirkt
      n -= Math.pow(Math.abs(u - 0.5) * 2, 3) * 0.12;
      p.set(x, y, HEAT[clamp(Math.floor(n * 6.5), 1, 6)]);
    }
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

/** Sarkophag von der Seite – sichtbar ist die untere Hälfte (er ist 0,5 hoch). */
function sarcSide(BASALT: Col[] = BASALT_RAMP, glyph: Col = CYAN, seed = 351): Pix {
  const p = bricks(seed, BASALT, 32, 16, 0.08, 1);
  for (let x = 0; x < TILE; x++) {
    // überstehender Deckel
    p.set(x, 16, BASALT[5]);
    p.set(x, 17, BASALT[4]);
    p.set(x, 18, BASALT[4]);
    p.set(x, 19, BASALT[0]);
    for (let y = 20; y < 30; y++) p.set(x, y, BASALT[x % 16 === 0 ? 1 : 3]);
    p.set(x, 30, BASALT[1]);
    p.set(x, 31, BASALT[0]);
  }
  for (let k = 0; k < 2; k++) {
    // vertieftes Feld mit kalt leuchtender Rune
    const x0 = 3 + k * 16;
    p.rect(x0, 21, 10, 8, BASALT[1]);
    p.rect(x0 + 1, 22, 8, 6, BASALT[0]);
    p.stamp(x0 + 2, 22, ['.X..X.', 'X.XX.X', '..XX..', 'X.XX.X', '.X..X.', '..XX..'], { X: glyph });
  }
  return p;
}

/** Deckplatte des Sarkophags mit erhabenem Kreuz. */
function sarcTop(BASALT: Col[] = BASALT_RAMP, gem: Col = CYAN, seed = 352): Pix {
  const p = bricks(seed, BASALT, 32, 32, 0.1, 2);
  for (let i = 0; i < TILE; i++) {
    for (const k of [0, 31]) {
      p.set(i, k, BASALT[1]);
      p.set(k, i, BASALT[1]);
    }
    for (const k of [1, 30]) {
      p.set(i, k, BASALT[5]);
      p.set(k, i, BASALT[5]);
    }
    for (const k of [3, 28]) {
      if (i < 3 || i > 28) continue;
      p.set(i, k, BASALT[1]);
      p.set(k, i, BASALT[1]);
    }
  }
  // Kreuz als Relief: helle Oberseite, dunkle Schattenkante
  p.rect(14, 6, 5, 21, BASALT[0]);
  p.rect(8, 11, 17, 5, BASALT[0]);
  p.rect(13, 5, 5, 21, BASALT[4]);
  p.rect(7, 10, 17, 5, BASALT[4]);
  p.rect(13, 5, 4, 1, BASALT[5]);
  p.rect(7, 10, 16, 1, BASALT[5]);
  p.rect(14, 11, 3, 3, gem);
  p.set(15, 12, emi('#ffffff'));
  return p;
}

// ---------------------------------------------------------------- Beinhaus

/** Ein Schädel von vorn, 7x7 Pixel. */
const SKULL = ['.AABBB.', 'AABBBBC', 'AooBooC', 'BooBooC', 'BBBoBCC', '.BCBCB.', '.CoCoC.'];

/** Schädelwand: versetzt gestapelte Schädel. `lit`: aus einigen Augenhöhlen glimmt es. */
function skullWall(seed: number, lit: boolean): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, BONE[rng() < 0.2 ? 1 : 0]);
  for (let r = 0; r < 4; r++) {
    for (let k = 0; k < 4; k++) {
      const x0 = (k * 8 + (r & 1 ? 4 : 0)) % TILE,
        y0 = r * 8;
      // manche sind älter und dunkler
      const o = rng() < 0.3 ? 1 : 0;
      const glow = lit && rng() < 0.28;
      const pal: Record<string, Col> = { A: BONE[5 - o], B: BONE[4 - o], C: BONE[2], o: glow ? GHOST : BONE[0] };
      for (let j = 0; j < 7; j++) {
        for (let i = 0; i < 7; i++) {
          const c = pal[SKULL[j][i]];
          if (c !== undefined) p.set((x0 + i) % TILE, y0 + j, c);
        }
      }
      if (glow) {
        p.set((x0 + 1) % TILE, y0 + 2, GHOST_HI);
        p.set((x0 + 4) % TILE, y0 + 2, GHOST_HI);
      }
    }
  }
  return p;
}

/** Gestapelte Langknochen: abwechselnd liegende Schäfte und eine Reihe Gelenkköpfe von vorn. */
function boneWall(seed: number): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, BONE[rng() < 0.15 ? 1 : 0]);
  for (let r = 0; r < 8; r++) {
    const y0 = r * 4;
    if (r & 1) {
      // Gelenkköpfe
      for (let k = 0; k < 8; k++) {
        const x0 = k * 4 + (r & 2 ? 2 : 0);
        const o = rng() < 0.3 ? 1 : 0;
        p.set((x0 + 1) % TILE, y0, BONE[5 - o]);
        p.set((x0 + 2) % TILE, y0, BONE[4 - o]);
        p.set(x0 % TILE, y0 + 1, BONE[5 - o]);
        p.set((x0 + 1) % TILE, y0 + 1, rng() < 0.5 ? BONE[2] : BONE[3]);
        p.set((x0 + 2) % TILE, y0 + 1, BONE[3 - o]);
        p.set(x0 % TILE, y0 + 2, BONE[3]);
        p.set((x0 + 1) % TILE, y0 + 2, BONE[3 - o]);
        p.set((x0 + 2) % TILE, y0 + 2, BONE[2]);
      }
    } else {
      // zwei liegende Knochen je Reihe, mit verdickten Enden
      for (let k = 0; k < 2; k++) {
        const x0 = k * 16 + (r & 2 ? 8 : 0);
        const o = rng() < 0.35 ? 1 : 0;
        for (let i = 0; i < 15; i++) {
          const end = i < 3 || i > 11;
          const X = (x0 + i) % TILE;
          if (end) p.set(X, y0, BONE[5 - o]);
          p.set(X, y0 + 1, BONE[(end ? 4 : 5) - o]);
          p.set(X, y0 + 2, BONE[end ? 3 : 2]);
          if (end && i !== 2 && i !== 12) p.set(X, y0 + 3, BONE[2]);
        }
        p.set((x0 + 1) % TILE, y0 + 1, BONE[2]);
        p.set((x0 + 13) % TILE, y0 + 1, BONE[2]);
      }
    }
  }
  return p;
}

/** Türpfosten: Quader mit der Führungsnut, in der das Fallgitter läuft. */
function jamb(): Pix {
  const p = bricks(441, CRYPT, 32, 16, 0.08, 1);
  for (let y = 0; y < TILE; y++) {
    p.set(13, y, CRYPT[5]);
    p.set(14, y, CRYPT[1]);
    p.set(15, y, CRYPT[0]);
    p.set(16, y, CRYPT[0]);
    p.set(17, y, CRYPT[1]);
    p.set(18, y, CRYPT[4]);
    // Eisenbeschlag
    if (y % 8 === 3) for (const x of [12, 19]) p.set(x, y, IRON[4]);
  }
  return p;
}

/**
 * Sturz über einem Fallgitter, zwei Zellen breit: oben Quader, unten ein Fries mit einem großen
 * Schädel als Schlussstein. Unter dem Gewölbe ist nur die untere Hälfte zu sehen. Seine
 * Augenhöhlen bleiben dunkel – das Spiel lässt sie je nach Zustand des Gitters glühen.
 */
function arch(): [Pix, Pix] {
  const W = TILE * 2;
  const p = new Pix(W, TILE);
  const top = bricks(451, CRYPT, 32, 16, 0.08, 2);
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < 16; y++) {
      const i = (y * TILE + (x % TILE)) * 4,
        o = (y * W + x) * 4;
      for (let k = 0; k < 4; k++) p.d[o + k] = top.d[i + k];
    }
    // Fries: Wulst, vertieftes Band mit Gelenkköpfen, Wulst
    p.set(x, 16, CRYPT[0]);
    p.set(x, 17, BONE[5]);
    p.set(x, 18, BONE[3]);
    p.set(x, 19, CRYPT[0]);
    for (let y = 20; y <= 27; y++) p.set(x, y, CRYPT[(x + y) % 9 === 0 ? 1 : 2]);
    p.set(x, 28, CRYPT[0]);
    p.set(x, 29, BONE[4]);
    p.set(x, 30, BONE[2]);
    p.set(x, 31, CRYPT[0]);
  }
  for (let k = 0; k < 8; k++) {
    const x = 4 + k * 8;
    if (Math.abs(x - 32) < 14) continue;
    p.rect(x - 1, 23, 3, 3, BONE[2]);
    p.rect(x - 1, 23, 2, 2, BONE[4]);
  }
  // Schlussstein-Schädel über der Fuge
  p.ball(32, 22.5, 10.5, 6, BONE.slice(1), 0.6);
  p.rect(26, 27, 12, 4, BONE[3]);
  for (let x = 26; x < 38; x++) {
    p.set(x, 27, BONE[4]);
    p.set(x, 30, BONE[1]);
    if (x % 2 === 1) for (let y = 28; y < 30; y++) p.set(x, y, BONE[0]);
  }
  p.set(25, 27, BONE[2]);
  p.set(38, 27, BONE[2]);
  // Augenhöhlen und Nase
  p.rect(26, 20, 4, 5, BONE[0]);
  p.rect(34, 20, 4, 5, BONE[0]);
  p.rect(25, 21, 1, 3, BONE[0]);
  p.rect(38, 21, 1, 3, BONE[0]);
  p.rect(31, 24, 2, 3, BONE[0]);
  p.set(30, 26, BONE[0]);
  p.set(33, 26, BONE[0]);
  const half = (x0: number): Pix => {
    const h = new Pix(TILE, TILE);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const i = (y * W + x0 + x) * 4,
          o = (y * TILE + x) * 4;
        for (let k = 0; k < 4; k++) h.d[o + k] = p.d[i + k];
      }
    }
    return h;
  };
  return [half(0), half(TILE)];
}

/** Schwelle unter einem Fallgitter: Bodenplatte mit der Eisenschiene, auf der es aufsetzt. */
function sill(across: boolean): Pix {
  const p = floor(461, 0, FLAG, [BONE[3], BONE[4]]);
  for (let i = 0; i < TILE; i++) {
    const put = (k: number, c: Col): void => (across ? p.set(i, k, c) : p.set(k, i, c));
    put(13, IRON[4]);
    put(14, IRON[2]);
    put(15, IRON[0]);
    put(16, IRON[0]);
    put(17, IRON[2]);
    put(18, IRON[3]);
    // Löcher für die Dornen
    if (i % 8 === 3 || i % 8 === 4) {
      put(15, CRYPT[0]);
      put(16, CRYPT[0]);
    } else if (i % 8 === 7) put(14, IRON[4]);
  }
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

  // ---- Glutkrypta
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

  // ---- Beinhaus
  const chips = [BONE[3], BONE[4]];
  list[T.OSS_SKULLS] = skullWall(411, false);
  list[T.OSS_SKULLS_LIT] = skullWall(412, true);
  list[T.OSS_BONES] = boneWall(413);
  list[T.OSS_STONE] = bricks(414, CRYPT, 32, 16, 0.08, 3);
  list[T.OSS_FLOOR] = floor(421, 0, FLAG, chips);
  list[T.OSS_FLOOR2] = floor(422, 5, FLAG, chips);
  list[T.OSS_FLOOR3] = floor(423, 12, FLAG, chips);
  list[T.OSS_RUNE] = runeFloor(floor(431, 0, FLAG, chips), FLAG);
  list[T.OSS_VAULT] = vault(CRYPT, BONE, 58);
  list[T.OSS_JAMB] = jamb();
  [list[T.OSS_ARCH_L], list[T.OSS_ARCH_R]] = arch();
  list[T.OSS_PILLAR] = pillar(false, BONE);
  list[T.OSS_PILLAR_TOP] = pillar(true, BONE);
  list[T.OSS_BOX] = sarcSide(CRYPT, GHOST, 471);
  list[T.OSS_BOXTOP] = sarcTop(CRYPT, GHOST, 472);
  list[T.OSS_SILL_H] = sill(true);
  list[T.OSS_SILL_V] = sill(false);

  const data = new Uint8Array(T.COUNT * TILE * TILE * 4);
  list.forEach((p, i) => data.set(p.d, i * TILE * TILE * 4));
  return { data, list };
}
