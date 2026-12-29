// Kacheln: Farbrampen und Bausteine, die mehrere Arenen teilen.
import { Pix, ramp, emi, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { buildFont } from '../font';
import { TILE } from './ids';

export const STONE = ramp('#17131f', '#2a2638', '#423d55', '#5e5975', '#7f7a96', '#a5a1ba');
const STONE_RAMP = STONE;
export const DARK = ramp('#120f1a', '#221d2e', '#353046', '#4c4662', '#676080', '#8a83a3');
const DARK_RAMP = DARK;
const SLATE = ramp('#10121a', '#1d222e', '#2e3645', '#424d5e', '#5a677a', '#7a889e');
const SLATE_RAMP = SLATE;
export const WOOD = ramp('#150d13', '#2b1a22', '#46282e', '#663c38', '#875846', '#a87a5c');
export const MOSS = ramp('#1d3a2a', '#2f6a3a', '#5fa046');
// Glutkrypta: warmer, rußiger Stein und Eisen
export const BASALT = ramp('#130b0e', '#23161a', '#392629', '#533b3a', '#725852', '#967a6e');
const BASALT_RAMP = BASALT;
export const CINDER = ramp('#0f0a0d', '#1c1417', '#2c2124', '#413234', '#5a4847', '#776460');
export const IRON = ramp('#0b0a0f', '#17161e', '#272631', '#3c3b49', '#59586e');
export const ASHES = ramp('#4a3d3f', '#6b5a58', '#8d7b74');
// Glut von dunkelrot bis weißgelb – alles leuchtend
export const HEAT = ['#7a1408', '#b5270a', '#e2480e', '#ff7a18', '#ffab2e', '#ffdc66', '#fff4b8'].map((c) => emi(c));
export const CRUST = ramp('#1c0907', '#2e100a', '#43190e');

// Beinhaus: Gebein, kühler grünlicher Stein, dunkle Bodenplatten
export const BONE = ramp('#1b1812', '#3b3528', '#625944', '#8d8266', '#b9ad8b', '#e0d7b8');
export const CRYPT = ramp('#0d1312', '#19231f', '#28362f', '#3b4d43', '#536a5c', '#718a79');
export const GHOST = emi('#3dffa6');
export const GHOST_HI = emi('#d4ffe9');

// Heller Sandstein im Mondlicht, Wasser und Gischt, erleuchtete Fenster (Klamm, Sturmfeste, Frostwarte, Turm)
export const TOWN = ramp('#1a1d2b', '#2f3447', '#4a5068', '#697089', '#8d94aa', '#b4bacb');
export const AQUA = ramp('#0a2230', '#0f3344', '#16485c', '#1f6076', '#2b7d92', '#49a3b4');
export const FOAM = emi('#9fe8f2');
export const FOAM_HI = emi('#ecffff');
export const WINDOW = ['#b8621a', '#f09a2e', '#ffc45a', '#ffe9a8'].map((c) => emi(c));

// Sturmfeste: kalter, nasser Granit, Kupfer mit Grünspan, schwefelgelbes Elmsfeuer
export const FORT = ramp('#0f1418', '#1e272e', '#323f49', '#4b5b67', '#6a7c89', '#93a4ae');
export const COPPER = ramp('#1c0e09', '#38190e', '#5c2c14', '#874520', '#b36a30', '#da984e');
export const GRASS = ramp('#13231c', '#1f3d2a', '#31603a');
export const VOLT = emi('#ffe04a');
export const VOLT_LO = emi('#c98a1c');
export const BEACON = emi('#ff3b30');

export const CYAN = emi('#4df3ff');
export const MAGENTA = emi('#ff3df0');
export const VIOLET = emi('#b56bff');
export const VIOLET_HI = emi('#e6c8ff');

export function bricks(seed: number, R: Col[], bw: number, bh: number, noise = 0.1, cracks = 2): Pix {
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

export function moss(p: Pix, seed: number, amount: number): void {
  const rng = mulberry32(seed);
  for (let i = 0; i < amount; i++) {
    const x = Math.floor(rng() * TILE);
    const y = TILE - 1 - Math.floor(rng() * rng() * 14);
    p.set(x, y, MOSS[Math.floor(rng() * 3)]);
    if (rng() < 0.5) p.set(x + 1, y, MOSS[Math.floor(rng() * 2)]);
  }
}

export const RUNES: string[][] = [
  ['..X.X..', '.X.X.X.', 'X..X..X', '...X...', '..XXX..', '.X.X.X.', 'X..X..X', '...X...', '...X...'],
  ['X.....X', '.X...X.', '..X.X..', '...X...', '..X.X..', '.X...X.', 'X..X..X', '...X...', '..XXX..'],
  ['...X...', '..XXX..', '.X.X.X.', 'X..X..X', '...X...', '...X...', '.XXXXX.', '...X...', '..X.X..'],
];

export function runeWall(seed: number, glyph: number, col: Col, R: Col[] = STONE, D: Col[] = DARK): Pix {
  const p = bricks(seed, R, 16, 8, 0.1, 1);
  // vertiefte Platte mit leuchtender Glyphe
  p.rect(10, 8, 12, 16, D[0]);
  p.rect(11, 9, 10, 14, D[1]);
  for (let x = 10; x < 22; x++) p.set(x, 24, R[4]);
  for (let y = 8; y < 24; y++) p.set(22, y, R[4]);
  p.stamp(12, 11, RUNES[glyph], { X: col });
  return p;
}

export function pillar(top: boolean, STONE: Col[] = STONE_RAMP): Pix {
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

export function trim(STONE: Col[] = STONE_RAMP, DARK: Col[] = DARK_RAMP, gemA: Col = MAGENTA, gemB: Col = CYAN): Pix {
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

export function floor(seed: number, mossAmt: number, SLATE: Col[] = SLATE_RAMP, speck: Col[] = MOSS): Pix {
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

export function runeFloor(p: Pix = floor(31, 0), SLATE: Col[] = SLATE_RAMP): Pix {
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

export function lowWall(STONE: Col[] = STONE_RAMP, seed = 81): Pix {
  const p = bricks(seed, STONE, 16, 8, 0.12, 3);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, STONE[5]);
    p.set(x, 1, STONE[4]);
    p.set(x, 2, STONE[4]);
    p.set(x, 3, x % 16 === 15 ? STONE[1] : STONE[3]);
    p.set(x, 4, STONE[0]);
  }
  moss(p, seed + 1, 26);
  return p;
}

export function bigPillar(upper: boolean, DARK: Col[] = DARK_RAMP, band: Col = emi('#ff9a2e'), mossy = true): Pix {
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
export function tileNoise(seed: number, perX: number, perY: number): (u: number, v: number) => number {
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
export function soot(p: Pix, seed: number, amount: number): void {
  const rng = mulberry32(seed);
  for (let i = 0; i < amount; i++) {
    const x = Math.floor(rng() * TILE);
    const y = TILE - 1 - Math.floor(rng() * rng() * 12);
    p.set(x, y, rng() < 0.75 ? BASALT[0] : ASHES[0]);
    if (rng() < 0.4) p.set(x + 1, y, BASALT[1]);
  }
}

/** Deckengewölbe: Steinplatten mit Kreuzrippen, die sich in jeder Zellenmitte treffen. */
export function vault(slab: Col[] = CINDER, rib: Col[] = BASALT, seed = 57): Pix {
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
export function lava(): Pix {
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
export function lavaFall(): Pix {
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

/** Sarkophag von der Seite – sichtbar ist die untere Hälfte (er ist 0,5 hoch). */
export function sarcSide(BASALT: Col[] = BASALT_RAMP, glyph: Col = CYAN, seed = 351): Pix {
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
export function sarcTop(BASALT: Col[] = BASALT_RAMP, gem: Col = CYAN, seed = 352): Pix {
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

/** Kopfsteinpflaster: runde Steine in versetzten Reihen, in beide Richtungen kachelbar. */
export function cobble(seed: number, R: Col[], n: number, mossAmt: number, wet = 0): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(TILE, TILE);
  const cs = TILE / n;
  const pts: number[][] = [];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      pts.push([(i + (j & 1 ? 0.5 : 0) + 0.5 + (rng() - 0.5) * 0.35) * cs, (j + 0.5 + (rng() - 0.5) * 0.35) * cs, rng()]);
    }
  }
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let d1 = 1e9,
        d2 = 1e9,
        best = pts[0];
      for (const q of pts) {
        // über den Kachelrand hinweg
        let dx = Math.abs(x + 0.5 - q[0]),
          dy = Math.abs(y + 0.5 - q[1]);
        if (dx > TILE / 2) dx = TILE - dx;
        if (dy > TILE / 2) dy = TILE - dy;
        const d = Math.hypot(dx, dy * 1.12);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          best = q;
        } else if (d < d2) d2 = d;
      }
      let i: number;
      if (d2 - d1 < 1.15) i = 0;
      else {
        i = 2 + Math.floor(best[2] * 2.2);
        // Licht von oben links: der Stein ist gewölbt
        let sx = x + 0.5 - best[0],
          sy = y + 0.5 - best[1];
        if (sx > TILE / 2) sx -= TILE;
        if (sx < -TILE / 2) sx += TILE;
        if (sy > TILE / 2) sy -= TILE;
        if (sy < -TILE / 2) sy += TILE;
        const k = -(sx + sy) / cs;
        if (k > 0.28) i++;
        else if (k < -0.3) i--;
        if (rng() < 0.08) i--;
      }
      p.set(x, y, R[clamp(i, 0, R.length - 1)]);
    }
  }
  for (let k = 0; k < mossAmt; k++) p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), MOSS[Math.floor(rng() * 2)]);
  // Nässe: einzelne Steine glänzen
  for (let k = 0; k < wet; k++) {
    const q = pts[Math.floor(rng() * pts.length)];
    p.set(Math.floor(q[0] - 1 + TILE) % TILE, Math.floor(q[1] - 1 + TILE) % TILE, R[R.length - 1]);
    p.set(Math.floor(q[0] + TILE) % TILE, Math.floor(q[1] - 1 + TILE) % TILE, R[R.length - 2]);
  }
  return p;
}

/** Wasserfall: senkrechte Strähnen, dazwischen leuchtende Gischt. Läuft im Shader nach unten. */
export function waterFall(): Pix {
  const p = new Pix(TILE, TILE);
  const streak = tileNoise(601, 8, 2),
    fine = tileNoise(602, 16, 4),
    blob = tileNoise(603, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const n = streak(u, v) * 0.6 + fine(u, v) * 0.3 + blob(u, v) * 0.25;
      const i = Math.floor(n * 7.2);
      p.set(x, y, i >= 6 ? FOAM_HI : i === 5 ? FOAM : AQUA[clamp(i + 1, 2, 5)]);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Spiegel, Bogen, Platten, Randsteine

/** Moos und totes Gras in den Fugen */
export const TURF = ramp('#0e1a1c', '#152a2a', '#1f403c', '#2f5a4e', '#4a7c66');

/** Macht einen Texel zum Spiegel (siehe WET, POLISHED) */
export const shine = (p: Pix, x: number, y: number, how: number): void => {
  const i = (y * TILE + x) * 4 + 3;
  if (p.d[i] === 255) p.d[i] = how;
};

/** Liegt der Punkt in einem Spitzbogen? Mitte cx, halbe Breite, Kämpferhöhe ys; darunter gerade Wände */
export const inArch = (x: number, y: number, cx: number, half: number, ys: number): boolean =>
  y >= ys ? Math.abs(x - cx) <= half : Math.hypot(x - cx + half, y - ys) <= 2 * half && Math.hypot(x - cx - half, y - ys) <= 2 * half;

/** Malt einen Spitzbogen: Gewände (`edge`, von außen nach innen heller), dahinter `fill` */
export function arch(p: Pix, cx: number, half: number, ys: number, bottom: number, edge: Col[], fill: (x: number, y: number) => Col): void {
  for (let y = 0; y < bottom; y++) {
    for (let x = 0; x < TILE; x++) {
      const X = x + 0.5,
        Y = y + 0.5;
      if (!inArch(X, Y, cx, half, ys)) continue;
      let c: Col | null = null;
      for (let k = 0; k < edge.length; k++) {
        if (!inArch(X, Y, cx, half - k - 1, ys)) {
          c = edge[k];
          break;
        }
      }
      p.set(x, y, c ?? fill(x, y));
    }
  }
}

/** Pflaster aus großen Platten: [x, y, Breite, Höhe] je Platte; an den Kachelrändern läuft immer eine Fuge */
const LAYOUTS: [number, number, number, number][][] = [
  [[0, 0, 32, 32]],
  [[0, 0, 19, 14], [19, 0, 13, 14], [0, 14, 12, 18], [12, 14, 20, 18]],
  [[0, 0, 16, 32], [16, 0, 16, 15], [16, 15, 16, 17]],
  [[0, 0, 32, 13], [0, 13, 15, 19], [15, 13, 17, 19]],
  [[0, 0, 13, 17], [13, 0, 19, 17], [0, 17, 21, 15], [21, 17, 11, 15]],
];

export function slabs(seed: number, layout: number, R: Col[], base = 2, weeds = 0, cracks = 2): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(TILE, TILE);
  const worn = tileNoise(seed + 7, 4, 4);
  for (const [x0, y0, w, h] of LAYOUTS[layout]) {
    const tone = base + (rng() < 0.35 ? 1 : 0);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let i = tone + (worn((x0 + x) / TILE, (y0 + y) / TILE) > 0.62 ? 1 : 0);
        if (x === w - 1 || y === h - 1) i = 0;
        else if (x === 0 || y === 0) i++;
        else if (x === w - 2 || y === h - 2) i--;
        else if (rng() < 0.1) i += rng() < 0.6 ? -1 : 1;
        // ausgebrochene Ecken
        if ((x < 2 || x > w - 4) && (y < 2 || y > h - 4) && rng() < 0.4) i = 0;
        p.set(x0 + x, y0 + y, R[clamp(i, 0, R.length - 1)]);
      }
    }
  }
  for (let c = 0; c < cracks; c++) {
    let x = 4 + rng() * 24,
      y = 4 + rng() * 24;
    const a = rng() * 6.28;
    for (let i = 0; i < 6 + rng() * 8; i++) {
      p.set(x, y, R[0]);
      p.set(x + 1, y + 1, R[clamp(base + 1, 0, R.length - 1)]);
      x += Math.cos(a) + (rng() - 0.5);
      y += Math.sin(a) + (rng() - 0.5);
      if (x < 1 || y < 1 || x > 30 || y > 30) break;
    }
  }
  // Moos und Halme in den Fugen
  for (let k = 0; k < weeds; k++) {
    const x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * TILE);
    if (p.d[(y * TILE + x) * 4] !== ((R[0] >> 16) & 255)) continue;
    p.set(x, y, TURF[2 + Math.floor(rng() * 3)]);
    if (rng() < 0.5) p.set(x, y - 1, TURF[2 + Math.floor(rng() * 2)]);
  }
  return p;
}

export const mul = (p: Pix, x: number, y: number, r: number, g: number, b: number): Col => {
  const i = (y * TILE + x) * 4;
  return (Math.round(p.d[i] * r) << 16) | (Math.round(p.d[i + 1] * g) << 8) | Math.round(p.d[i + 2] * b);
};

/** Randstein an den Seiten, die `sides` nennt (1 = Nord, 2 = Ost, 4 = Süd, 8 = West) */
export function kerb(p: Pix, sides: number, w: number, R: Col[], seed: number): Pix {
  const rng = mulberry32(seed);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = [sides & 1 ? y : 99, sides & 2 ? TILE - 1 - x : 99, sides & 4 ? TILE - 1 - y : 99, sides & 8 ? x : 99];
      const k = Math.min(...d);
      if (k > w) continue;
      const along = d[0] === k || d[2] === k ? x : y;
      let i: number;
      if (k === w) i = 0;
      else if (k === 0) i = 1;
      else if (along % 16 === 15) i = 0;
      else i = (d[0] === k || d[3] === k ? 3 : 2) + (k === 1 ? 1 : 0) + (rng() < 0.14 ? (rng() < 0.5 ? -1 : 1) : 0);
      p.set(x, y, R[clamp(i, 0, R.length - 1)]);
    }
  }
  return p;
}

export const FONT = buildFont();
