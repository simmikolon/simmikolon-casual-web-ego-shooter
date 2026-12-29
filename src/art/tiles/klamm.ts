// Kacheln der Nebelklamm: Fels, Moos, Graberde und Menhire. Kolosse und Steinmasken: fein/klamm.ts.
import { Pix, ramp, emi, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { AQUA, ASHES, BONE, CRYPT, CYAN, DARK, FOAM, FORT, GHOST, GHOST_HI, GRASS, HEAT, MAGENTA, RUNES, STONE, TOWN, VIOLET, VIOLET_HI, bricks, floor, lowWall, runeWall, sarcSide, sarcTop, soot, tileNoise } from './common';
import { T, TILE } from './ids';

// ---------------------------------------------------------------- Nebelklamm

// nasser Fels der Klamm, Moos, Graberde, glimmende Sporen
export const KLROCK = ramp('#080c0f', '#121a1e', '#1f2b30', '#2f4046', '#45595e', '#62797c');
export const KLMOSS = ramp('#0f2a1c', '#1b4a2c', '#2f7a3c', '#5aac4e', '#93d86a');
const EARTH = ramp('#0c0a09', '#181411', '#27201a', '#392f25', '#4e4133', '#675845');
export const GLUTROCK = ramp('#0d0808', '#1b1011', '#2e1c1a', '#452c26', '#614236', '#85604c');
export const SPORE = ['#0e5f66', '#1fc2b4', '#6dffe6', '#e2fff8'].map((c) => emi(c));
const LIMEGLOW = ['#2f5a10', '#78c81e', '#c4ff5a', '#f4ffd0'].map((c) => emi(c));
const MOONGLOW = ['#3a5a8c', '#7fb2e6', '#c9e6ff', '#f2fbff'].map((c) => emi(c));

/**
 * Klammfels: nasses, waagrecht geschichtetes Gestein. Jede Schicht springt als Sims vor (heller
 * Grat, darunter Schatten) und ist von Klüften in Blöcke geteilt; auf den Simsen sitzt Moos.
 */
export function klRock(seed: number, mossAmt = 0, R: Col[] = KLROCK): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 4, 4),
    b = tileNoise(seed + 2, 8, 8),
    w = tileNoise(seed + 3, 4, 2),
    j = tileNoise(seed + 4, 2, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const k = a(u, v) * 0.6 + b(u, v) * 0.4;
      const s = v * 3 + (w(u, v) - 0.5) * 0.8;
      const f = ((s % 1) + 1) % 1;
      const layer = ((Math.floor(s) % 3) + 3) % 3;
      // Klüfte: in jeder Schicht versetzt
      const g = (((u * 2 + layer * 0.37 + (j(u, v) - 0.5) * 0.3) % 1) + 1) % 1;
      let i = 1 + Math.floor(k * 4.2);
      if (f < 0.1) i = 0;
      else if (f < 0.2) i--;
      else if (f > 0.86) i++;
      if (g < 0.045) i = Math.min(i, 1) - (f > 0.5 ? 0 : 1);
      if (rng() < 0.06) i--;
      p.set(x, y, R[clamp(i, 0, 5)]);
      if (f > 0.84 && rng() < mossAmt) p.set(x, y, KLMOSS[f > 0.93 ? 3 : 2]);
      else if (f < 0.12 && rng() < mossAmt * 0.6) p.set(x, y, KLMOSS[rng() < 0.5 ? 0 : 1]);
    }
  }
  return p;
}

/** Moospolster, das am Wandfuß hochkriecht. */
function klMossFoot(p: Pix, seed: number, amount: number): Pix {
  const rng = mulberry32(seed);
  for (let i = 0; i < amount; i++) {
    const x = Math.floor(rng() * TILE);
    const y = TILE - 1 - Math.floor(rng() * rng() * 16);
    p.set(x, y, KLMOSS[Math.floor(rng() * 3)]);
    if (rng() < 0.5) p.set(x + 1, y, KLMOSS[Math.floor(rng() * 2)]);
    if (rng() < 0.2) p.set(x, y - 1, KLMOSS[3]);
  }
  return p;
}

/** Rinnsale: Wasser läuft in glänzenden Bahnen über den Fels. */
function klRuns(p: Pix, seed: number, runs: number): Pix {
  const rng = mulberry32(seed);
  for (let k = 0; k < runs; k++) {
    const x0 = 3 + Math.floor(rng() * (TILE - 6));
    let x = x0;
    for (let y = 0; y < TILE; y++) {
      p.set(x, y, y % 7 === (k * 3) % 7 ? FOAM : AQUA[y % 3 === 0 ? 4 : 3]);
      if (rng() < 0.5) p.set(x + 1, y, KLROCK[0]);
      // der Lauf muss oben und unten an derselben Stelle ankommen, sonst reißt er zwischen den Kacheln
      if (y >= TILE - 8) x += Math.sign(x0 - x);
      else if (y > 1 && rng() < 0.22) x = clamp(x + (rng() < 0.5 ? -1 : 1), Math.max(1, x0 - 3), Math.min(TILE - 2, x0 + 3));
    }
  }
  return p;
}

/** Kristallader: ein glimmender Zickzack quer durch den Fels, mit kleinen Drusen. */
function klVein(p: Pix, seed: number, G: Col[], dark: Col = KLROCK[0]): Pix {
  const rng = mulberry32(seed);
  const y0 = 9 + Math.floor(rng() * 12);
  let y = y0;
  for (let x = 0; x < TILE; x++) {
    p.set(x, y - 1, dark);
    p.set(x, y + 1, dark);
    p.set(x, y, G[x % 5 === 2 ? 3 : 1 + (x & 1)]);
    if (rng() < 0.18) {
      const up = rng() < 0.5 ? -1 : 1;
      p.set(x, y + up, G[2]);
      p.set(x, y + up * 2, G[1]);
      p.set(x, y + up * 3, G[0]);
      p.set(x + 1, y + up, G[0]);
    }
    if (x >= TILE - 9) y += Math.sign(y0 - y);
    else if (x > 1) {
      const r = rng();
      if (r < 0.28) y--;
      else if (r < 0.56) y++;
    }
    y = clamp(y, 5, 26);
  }
  return p;
}

/** Fels mit einer grob behauenen Nische, in der ein Zeichen glimmt. */
function klRune(seed: number, glyph: number, col: Col, R: Col[] = KLROCK): Pix {
  const p = klRock(seed, 0.2, R);
  for (let y = 7; y < 25; y++) {
    for (let x = 9; x < 23; x++) p.set(x, y, R[y === 7 || x === 9 ? 0 : (x * 3 + y * 5 + seed) % 7 === 0 ? 2 : 1]);
  }
  for (let x = 9; x < 23; x++) p.set(x, 25, R[4]);
  for (let y = 7; y < 25; y++) p.set(23, y, R[4]);
  p.stamp(13, 11, RUNES[glyph], { X: col });
  return p;
}

/** Fels, an dem Leuchtpilze wie Konsolen sitzen: fahle Hüte, glimmende Unterseite. */
function klFungus(seed: number, G: Col[]): Pix {
  const p = klRock(seed, 0.5);
  const rng = mulberry32(seed + 9);
  const cap = ramp('#33484e', '#587076', '#86a0a2');
  for (let k = 0; k < 7; k++) {
    const cx = 4 + Math.floor(rng() * 24),
      cy = 6 + Math.floor(rng() * 22),
      r = 2 + Math.floor(rng() * 3);
    for (let dx = -r; dx <= r; dx++) {
      const h = Math.max(1, Math.round(Math.sqrt(r * r - dx * dx) * 0.6));
      p.set(cx + dx, cy + 1, G[0]);
      p.set(cx + dx, cy, G[dx === 0 ? 3 : 2]);
      for (let dy = 1; dy <= h; dy++) p.set(cx + dx, cy - dy, cap[dy === h ? 2 : dx > 0 ? 0 : 1]);
    }
  }
  return p;
}

/** Felskrone unter freiem Himmel: Gras und Moos hängen über die Kante. */
function klRockTop(seed: number, R: Col[] = KLROCK): Pix {
  const p = klRock(seed, 0.3, R);
  const rng = mulberry32(seed + 5);
  for (let x = 0; x < TILE; x++) {
    const d = 3 + Math.floor(rng() * 4);
    for (let y = 0; y < d; y++) p.set(x, y, KLMOSS[y === 0 ? 3 : y < d - 1 ? 2 : 1]);
    if (rng() < 0.3) for (let y = d; y < d + 2 + Math.floor(rng() * 6); y++) p.set(x, y, KLMOSS[y & 1]);
  }
  return p;
}

/** Höhlendecke: roher Fels, von unten gesehen – mit den Stümpfen kleiner Tropfsteine. */
function klCaveCeil(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(2301);
  const a = tileNoise(2302, 4, 4),
    b = tileNoise(2303, 8, 8);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      let i = Math.floor((a(u, v) * 0.65 + b(u, v) * 0.35) * 4.6);
      if (rng() < 0.07) i--;
      p.set(x, y, KLROCK[clamp(i, 0, 4)]);
    }
  }
  for (let n = 0; n < 5; n++) {
    const cx = 5 + rng() * 22,
      cy = 5 + rng() * 22,
      r = 1.5 + rng() * 1.8;
    p.disc(cx + 0.7, cy + 0.7, r + 0.9, r + 0.9, KLROCK[0]);
    p.disc(cx, cy, r, r, KLROCK[3]);
    p.disc(cx - 0.4, cy - 0.4, r * 0.5, r * 0.5, KLROCK[5]);
  }
  return p;
}

/** Höhlenboden: buckliger Fels mit Rillen und Kieseln; in `puddles` Mulden steht Wasser. */
function klCaveFloor(seed: number, puddles: number, R: Col[] = KLROCK): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 4, 4),
    b = tileNoise(seed + 2, 8, 8),
    c = tileNoise(seed + 3, 16, 16);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      let i = 1 + Math.floor((a(u, v) * 0.5 + b(u, v) * 0.3 + c(u, v) * 0.2) * 3.7);
      // Rillen: wo das grobe Rauschen durch die Mitte läuft
      if (Math.abs(a(u, v) - 0.5) < 0.03) i = 0;
      if (rng() < 0.07) i += rng() < 0.5 ? -1 : 1;
      p.set(x, y, R[clamp(i, 0, 4)]);
    }
  }
  for (let n = 0; n < 7; n++) {
    const x = Math.floor(rng() * (TILE - 2)),
      y = Math.floor(rng() * (TILE - 2));
    p.set(x, y, R[5]);
    p.set(x + 1, y, R[4]);
    p.set(x, y + 1, R[2]);
    p.set(x + 1, y + 1, R[0]);
  }
  for (let n = 0; n < puddles; n++) {
    const cx = 6 + rng() * 20,
      cy = 6 + rng() * 20,
      rx = 2.5 + rng() * 3,
      ry = 1.5 + rng() * 2;
    p.disc(cx, cy, rx + 0.9, ry + 0.9, R[0]);
    p.disc(cx, cy, rx, ry, AQUA[1]);
    p.disc(cx - rx * 0.3, cy - ry * 0.3, rx * 0.45, ry * 0.4, AQUA[3]);
    p.set(cx - rx * 0.4, cy - ry * 0.4, FOAM);
  }
  return p;
}

/** Moosboden: Fels, über den sich Polster ziehen; mit `glow` sprießen winzige Leuchtpilze darin. */
function klMossFloor(seed: number, amount: number, glow: Col[] | null = null, tufts = 6): Pix {
  const p = klCaveFloor(seed, 0);
  const rng = mulberry32(seed + 7);
  const m = tileNoise(seed + 8, 4, 4),
    d = tileNoise(seed + 9, 8, 8);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const k = m(u, v) * 0.7 + d(u, v) * 0.3;
      if (k <= 1 - amount) continue;
      const t = (k - (1 - amount)) / amount;
      let i = t < 0.1 ? 0 : 1 + Math.floor(d(v, u) * 2.6);
      if (rng() < 0.1) i++;
      p.set(x, y, KLMOSS[clamp(i, 0, 4)]);
    }
  }
  for (let k = 0; k < tufts; k++) {
    const x = 1 + Math.floor(rng() * (TILE - 2)),
      y = 2 + Math.floor(rng() * (TILE - 3));
    p.set(x, y, KLMOSS[2]);
    p.set(x, y - 1, KLMOSS[4]);
    p.set(x - 1, y, KLMOSS[1]);
    if (rng() < 0.5) p.set(x + 1, y - 1, KLMOSS[3]);
  }
  if (glow) {
    for (let n = 0; n < 5; n++) {
      const x = 2 + Math.floor(rng() * (TILE - 4)),
        y = 2 + Math.floor(rng() * (TILE - 4));
      p.set(x, y, glow[2]);
      p.set(x + 1, y, glow[1]);
      p.set(x, y + 1, glow[0]);
    }
  }
  return p;
}

/** Graberde: dunkler, schwerer Boden mit dürrem Gras; hier und da ragt Gebein heraus. */
function klEarth(seed: number, grass: number, bones: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 4, 4),
    b = tileNoise(seed + 2, 8, 8);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const v = a(x / TILE, y / TILE) * 0.6 + b(x / TILE, y / TILE) * 0.4;
      let i = 1 + Math.floor(v * 3.6);
      if (rng() < 0.12) i += rng() < 0.5 ? -1 : 1;
      p.set(x, y, EARTH[clamp(i, 0, 5)]);
    }
  }
  for (let k = 0; k < 5; k++) {
    const x = Math.floor(rng() * (TILE - 2)),
      y = Math.floor(rng() * (TILE - 2));
    p.set(x, y, FORT[4]);
    p.set(x + 1, y, FORT[3]);
    p.set(x, y + 1, FORT[1]);
  }
  for (let k = 0; k < grass; k++) {
    const x = 1 + Math.floor(rng() * (TILE - 2)),
      y = 2 + Math.floor(rng() * (TILE - 3));
    p.set(x, y, GRASS[1]);
    p.set(x, y - 1, GRASS[2]);
    p.set(x - 1, y, GRASS[0]);
    if (rng() < 0.5) p.set(x + 1, y - 1, GRASS[1]);
  }
  for (let k = 0; k < bones; k++) {
    const x = 3 + Math.floor(rng() * (TILE - 10)),
      y = 3 + Math.floor(rng() * (TILE - 8));
    if (k % 3 === 2) {
      // ein Schädeldach
      p.disc(x + 2, y + 2, 2.6, 2.2, BONE[3]);
      p.disc(x + 1.6, y + 1.6, 1.4, 1.1, BONE[5]);
      p.set(x + 1, y + 3, BONE[0]);
      p.set(x + 3, y + 3, BONE[0]);
    } else {
      const dy = rng() < 0.5 ? 1 : -1;
      p.line(x, y, x + 4, y + dy, BONE[4]);
      p.set(x, y, BONE[5]);
      p.set(x + 4, y + dy, BONE[5]);
      p.set(x + 2, y + (dy > 0 ? 1 : 0), BONE[2]);
    }
  }
  return p;
}

/** Zinnenkranz des Haupthofs: Scharten, darunter ein Band mit Leuchtsteinen. */
function klCren(R: Col[] = STONE, gemA: Col = MAGENTA, gemB: Col = CYAN): Pix {
  const p = bricks(2311, R, 16, 8, 0.1, 1);
  for (let x = 0; x < TILE; x++) {
    const gap = x % 16 >= 10;
    for (let y = 0; y < 11; y++) {
      if (gap) p.set(x, y, y === 10 ? R[1] : 0x07060c);
      else if (y === 0) p.set(x, y, R[5]);
      else if (x % 16 === 0 || x % 16 === 9) p.set(x, y, R[x % 16 === 0 ? 4 : 1]);
    }
    p.set(x, 13, R[5]);
    p.set(x, 14, R[3]);
    p.set(x, 15, R[0]);
    for (let y = 16; y < 19; y++) p.set(x, y, R[1]);
    p.set(x, 19, R[0]);
    p.set(x, 20, R[4]);
    if (x % 8 === 3 || x % 8 === 4) p.set(x, 17, x % 16 < 8 ? gemA : gemB);
  }
  return p;
}

/** Brunnenschacht von oben: ein Steinkranz, darin dunkles Wasser. */
function klWellTop(): Pix {
  const p = floor(2321, 0, STONE);
  const rng = mulberry32(2322);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.hypot(x - 15.5, y - 15.5);
      if (d > 15.2) continue;
      if (d > 14.2) p.set(x, y, STONE[0]);
      else if (d > 10.6) p.set(x, y, STONE[(Math.floor(Math.atan2(y - 15.5, x - 15.5) * 2.55 + 8) & 1 ? 3 : 4) + (d > 13.2 ? -1 : 0)]);
      else if (d > 9.6) p.set(x, y, STONE[0]);
      else p.set(x, y, Math.floor(d * 0.8 + 0.4) % 3 === 0 ? AQUA[2] : AQUA[rng() < 0.2 ? 1 : 0]);
    }
  }
  p.set(12, 11, FOAM);
  p.set(13, 11, FOAM);
  p.set(18, 19, FOAM);
  return p;
}

/** Sturz ohne Schlussstein: der Fries des Fallgitterbogens, für die äußeren Zellen breiter Tore. */
function archPlain(): Pix {
  const p = bricks(452, CRYPT, 32, 16, 0.08, 2);
  for (let x = 0; x < TILE; x++) {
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
  for (let k = 0; k < 4; k++) {
    const x = 4 + k * 8;
    p.rect(x - 1, 23, 3, 3, BONE[2]);
    p.rect(x - 1, 23, 2, 2, BONE[4]);
  }
  return p;
}

/** Sturz über einer Steintür: ein schwerer Balken mit Zickzackband. */
function klDoorArch(): Pix {
  const p = bricks(2331, DARK, 32, 16, 0.08, 2);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 16, DARK[0]);
    p.set(x, 17, STONE[5]);
    p.set(x, 18, STONE[4]);
    for (let y = 19; y < 29; y++) p.set(x, y, STONE[(x * 7 + y * 3) % 11 === 0 ? 2 : 3]);
    const zig = 22 + Math.abs((x % 8) - 4);
    p.set(x, zig - 1, STONE[5]);
    p.set(x, zig, STONE[1]);
    p.set(x, zig + 1, STONE[0]);
    p.set(x, 29, STONE[1]);
    p.set(x, 30, STONE[4]);
    p.set(x, 31, STONE[0]);
  }
  return p;
}

/** Mondstein: ein fahler Monolith, in den eine leuchtende Sichel gehauen ist. */
function klMoonstone(upper: boolean): Pix {
  const p = klRock(upper ? 2342 : 2341, 0, TOWN);
  if (upper) {
    for (let y = 4; y < 28; y++) {
      for (let x = 4; x < 28; x++) {
        const a = Math.hypot(x - 15.5, y - 15.5),
          b = Math.hypot(x - 19, y - 13);
        if (a < 9.6 && b >= 7.6) p.set(x, y, a > 8.4 ? TOWN[0] : MOONGLOW[b < 8.8 ? 3 : a > 7.2 ? 1 : 2]);
      }
    }
    for (let x = 0; x < TILE; x++) {
      p.set(x, 0, TOWN[5]);
      p.set(x, 1, TOWN[4]);
    }
  } else {
    for (const [x, y] of [
      [8, 7],
      [22, 5],
      [15, 13],
      [25, 16],
      [6, 18],
    ]) {
      p.set(x, y, MOONGLOW[2]);
      p.set(x - 1, y, MOONGLOW[0]);
      p.set(x + 1, y, MOONGLOW[0]);
      p.set(x, y - 1, MOONGLOW[0]);
      p.set(x, y + 1, MOONGLOW[0]);
    }
    klMossFoot(p, 2343, 34);
  }
  return p;
}

/** Menhir: ein roh behauener Stein, um den sich eine glühende Spirale windet. */
function klMenhir(upper: boolean): Pix {
  const p = klRock(upper ? 2346 : 2345, 0, DARK);
  if (upper) {
    // Spirale
    for (let t = 0; t < 400; t++) {
      const a = t * 0.045,
        r = 1 + a * 0.62;
      if (r > 10.5) break;
      const x = 15.5 + Math.cos(a) * r,
        y = 16 + Math.sin(a) * r;
      p.set(x, y, t % 9 < 2 ? VIOLET_HI : t % 2 ? MAGENTA : VIOLET);
    }
    for (let x = 0; x < TILE; x++) {
      p.set(x, 0, DARK[5]);
      p.set(x, 1, DARK[4]);
    }
  } else {
    p.stamp(5, 6, RUNES[0], { X: VIOLET });
    p.stamp(20, 12, RUNES[1], { X: MAGENTA });
    klMossFoot(p, 2347, 30);
  }
  return p;
}

/** Findling: Seite und moosige Oberseite. */
function klBoulder(top: boolean): Pix {
  if (top) return klMossFloor(2351, 0.62, null, 9);
  const p = klRock(2352, 0.35);
  for (let x = 0; x < TILE; x++) {
    const d = 1 + ((x * 7) % 3);
    for (let y = 0; y < d; y++) p.set(x, y, KLMOSS[y === 0 ? 4 : 2]);
    p.set(x, d, KLMOSS[1]);
  }
  return klMossFoot(p, 2353, 20);
}

/** Glutfelskrone unter freiem Himmel: Asche liegt auf der Kante, Ruß rinnt daran herab. */
function klAshTop(seed: number): Pix {
  const p = klRock(seed, 0, GLUTROCK);
  const rng = mulberry32(seed + 5);
  for (let x = 0; x < TILE; x++) {
    const d = 2 + Math.floor(rng() * 3);
    for (let y = 0; y < d; y++) p.set(x, y, ASHES[y === 0 ? 2 : y < d - 1 ? 1 : 0]);
    if (rng() < 0.3) for (let y = d; y < d + 2 + Math.floor(rng() * 7); y++) p.set(x, y, GLUTROCK[y & 1]);
  }
  return p;
}

// ---- Die Nebelklamm
export function klammTiles(list: Pix[]): void {
  list[T.KL_ROCK] = klRock(2201, 0.12);
  list[T.KL_ROCK2] = klRock(2202, 0.3);
  list[T.KL_ROCK_MOSS] = klMossFoot(klRock(2203, 0.5), 2204, 60);
  list[T.KL_ROCK_WET] = klRuns(klRock(2205, 0.15), 2206, 3);
  list[T.KL_ROCK_VEIN] = klVein(klRock(2207, 0.1), 2208, SPORE);
  list[T.KL_ROCK_RUNE] = klRune(2209, 0, CYAN);
  list[T.KL_ROCK_FUNGUS] = klFungus(2211, LIMEGLOW);
  list[T.KL_ROCK_TOP] = klRockTop(2213);
  list[T.KL_GLUTROCK] = klRock(2215, 0, GLUTROCK);
  const glutRock = klRock(2216, 0, GLUTROCK);
  soot(glutRock, 2217, 44);
  list[T.KL_GLUTROCK2] = glutRock;
  list[T.KL_GLUTROCK_VEIN] = klVein(klRock(2218, 0, GLUTROCK), 2219, [HEAT[1], HEAT[3], HEAT[5], HEAT[6]], GLUTROCK[0]);
  list[T.KL_GLUTROCK_TOP] = klAshTop(2220);
  list[T.KL_CAVE_CEIL] = klCaveCeil();
  list[T.KL_CAVE_FLOOR] = klCaveFloor(2221, 0);
  list[T.KL_CAVE_FLOOR2] = klCaveFloor(2222, 0);
  list[T.KL_CAVE_FLOOR3] = klCaveFloor(2223, 2);
  list[T.KL_MOSS_FLOOR] = klMossFloor(2225, 0.3);
  list[T.KL_MOSS_FLOOR2] = klMossFloor(2226, 0.5);
  list[T.KL_MOSS_FLOOR3] = klMossFloor(2227, 0.72, null, 10);
  list[T.KL_SHROOM_FLOOR] = klMossFloor(2228, 0.55, LIMEGLOW);
  list[T.KL_SHROOM_FLOOR2] = klMossFloor(2229, 0.45, SPORE);
  list[T.KL_EARTH] = klEarth(2231, 4, 0);
  list[T.KL_EARTH2] = klEarth(2232, 12, 0);
  list[T.KL_EARTH_BONES] = klEarth(2233, 5, 4);
  list[T.KL_CREN] = klCren();
  list[T.KL_WELL] = lowWall(STONE, 2235);
  list[T.KL_WELL_TOP] = klWellTop();
  list[T.KL_ARCH_PLAIN] = archPlain();
  list[T.KL_DOOR_ARCH] = klDoorArch();
  list[T.KL_MOONSTONE] = klMoonstone(false);
  list[T.KL_MOONSTONE2] = klMoonstone(true);
  list[T.KL_MENHIR] = klMenhir(false);
  list[T.KL_MENHIR2] = klMenhir(true);
  list[T.KL_RUNE_V] = runeWall(2241, 2, VIOLET, DARK, DARK);
  list[T.KL_RUNE_G] = runeWall(2242, 1, GHOST, CRYPT, CRYPT);
  list[T.KL_RUNE_L] = runeWall(2243, 0, emi('#b6ff3d'));
  list[T.KL_RUNE_A] = runeWall(2244, 2, emi('#ffb52e'));
  list[T.KL_BOULDER] = klBoulder(false);
  list[T.KL_BOULDER_TOP] = klBoulder(true);
  list[T.KL_ROCK_RUNE2] = klRune(2246, 1, VIOLET);
  list[T.KL_ROCK_VEIN_V] = klVein(klRock(2247, 0.1), 2248, ['#4a2496', '#9a56f6', '#d2a6ff', '#f4e6ff'].map((c) => emi(c)));
  list[T.KL_CREN_G] = klCren(CRYPT, GHOST, GHOST_HI);
  list[T.KL_CREN_M] = klCren(TOWN, MOONGLOW[1], MOONGLOW[2]);
  list[T.KL_CREN_V] = klCren(DARK, VIOLET, MAGENTA);
  list[T.KL_TOMB] = sarcSide(CRYPT, GHOST, 2251);
  list[T.KL_TOMB_TOP] = sarcTop(CRYPT, GHOST, 2252);
}
