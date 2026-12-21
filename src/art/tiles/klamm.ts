// Kacheln der Nebelklamm: Fels, Moos, Graberde, Menhire und Kolosse.
import { Pix, ramp, emi, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { AQUA, ASHES, BONE, CRUST, CRYPT, CYAN, DARK, FOAM, FOAM_HI, FORT, GHOST, GHOST_HI, GRASS, HEAT, MAGENTA, RUNES, STONE, TOWN, VIOLET, VIOLET_HI, bricks, floor, lavaFall, lowWall, runeWall, sarcSide, sarcTop, soot, tileNoise, waterFall } from './common';
import { T, TILE } from './ids';

// ---------------------------------------------------------------- Nebelklamm

// nasser Fels der Klamm, Moos, Graberde, glimmende Sporen
const KLROCK = ramp('#080c0f', '#121a1e', '#1f2b30', '#2f4046', '#45595e', '#62797c');
const KLMOSS = ramp('#0f2a1c', '#1b4a2c', '#2f7a3c', '#5aac4e', '#93d86a');
const EARTH = ramp('#0c0a09', '#181411', '#27201a', '#392f25', '#4e4133', '#675845');
const GLUTROCK = ramp('#0d0808', '#1b1011', '#2e1c1a', '#452c26', '#614236', '#85604c');
const SPORE = ['#0e5f66', '#1fc2b4', '#6dffe6', '#e2fff8'].map((c) => emi(c));
const LIMEGLOW = ['#2f5a10', '#78c81e', '#c4ff5a', '#f4ffd0'].map((c) => emi(c));
const MOONGLOW = ['#3a5a8c', '#7fb2e6', '#c9e6ff', '#f2fbff'].map((c) => emi(c));

/**
 * Klammfels: nasses, waagrecht geschichtetes Gestein. Jede Schicht springt als Sims vor (heller
 * Grat, darunter Schatten) und ist von Klüften in Blöcke geteilt; auf den Simsen sitzt Moos.
 */
function klRock(seed: number, mossAmt = 0, R: Col[] = KLROCK): Pix {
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

const MASK = ['....AAAAAA....', '..AABBBBBBAA..', '.ABBBBBBBBBBC.', '.AAAABBBBAAAC.', 'ABDDDDBBDDDDBC', 'ABDeeDBBDeeDBC', 'ABBDDBBBBDDBBC', 'ABBBBBAnBBBBBC', '.ABBBBAnBBBBC.', '.ABBBAAnnBBBC.', '.ABBBBBBBBBBC.', '..ABmmmmmmBC..', '..ABmtmtmtBC..', '..ABmmmmmmBC..', '...ABBBBBBC...', '....CCCCCC....'];

/** Mauer mit einer Nische, aus der eine steinerne Maske starrt; ihre Augen glimmen. */
function klMask(seed: number, eye: Col, R: Col[] = STONE, D: Col[] = DARK): Pix {
  const p = bricks(seed, R, 16, 8, 0.1, 1);
  p.rect(7, 5, 18, 22, D[0]);
  p.rect(8, 6, 16, 20, D[1]);
  for (let x = 7; x < 25; x++) p.set(x, 27, R[4]);
  for (let y = 5; y < 27; y++) p.set(25, y, R[4]);
  p.stamp(9, 8, MASK, { A: R[5], B: R[3], C: R[1], D: D[0], e: eye, n: R[1], m: D[0], t: R[4] });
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

/**
 * Der Koloss: ein Riesengesicht, aus der Felswand gehauen, vier Kacheln breit und fünf hoch
 * (Reihe 0 ist die oberste). Aus seinem Maul stürzt Wasser (kind 0) oder Glut (kind 1) – die
 * beiden mittleren Kacheln der untersten Reihe ersetzt die Arena durch den strömenden Fall. Das
 * Bild ist spiegelgleich, damit es von jeder Seite stimmt.
 */
function colossus(kind: number): Pix[] {
  const W = TILE * 4,
    H = TILE * 5;
  const R = kind ? GLUTROCK : KLROCK;
  const G = kind ? [HEAT[1], HEAT[3], HEAT[5], HEAT[6]] : SPORE;
  const TOOTH = kind ? ramp('#3d2c25', '#5d4636', '#86694f', '#b29472') : ramp('#34464a', '#52666a', '#7b9092', '#a9bcb9');
  const seed = kind ? 2420 : 2400;
  const rng = mulberry32(seed);
  const n1 = tileNoise(seed + 1, 8, 10),
    n2 = tileNoise(seed + 2, 16, 20),
    wob = tileNoise(seed + 3, 4, 10);
  const rock = klRock(seed + 4, kind ? 0 : 0.25, R);
  const fall = kind ? lavaFall() : waterFall();
  const sm = (t: number): number => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
  // Oberkante des Mauls: ein flacher Bogen
  const archY = (ax: number): number => 101 + (ax / 32) ** 2 * 13;
  const height = (X: number, Y: number): number => {
    const ax = Math.abs(X + 0.5 - 64),
      y = Y + 0.5;
    // Schädel: eine flache Kuppel
    const e = (ax / 58) ** 2 + ((y - 78) / 86) ** 2;
    let h = e < 1 ? 9 * Math.sqrt(1 - e) : -2;
    // Stirnwulst: fällt zur Mitte hin ab – der Koloss blickt finster
    if (ax > 3 && ax < 52) {
      const by = 50 - clamp((ax - 6) / 40, 0, 1) * 9;
      h += 6 * sm(1 - Math.abs(y - by) / 7) * sm((52 - ax) / 6);
    }
    // Augenhöhlen
    {
      const ex = (ax - 24) / 12.5,
        ey = (y - 60 + (ax - 24) * 0.12) / 7.5;
      const d = ex * ex + ey * ey;
      if (d < 1) h -= 10 * sm(1 - d);
    }
    // Nase
    if (y > 46 && y < 97) {
      const t = (y - 46) / 51;
      h += (4 + t * 8) * sm(1 - ax / (3.5 + t * 8)) * sm((97 - y) / 5);
    }
    // Nüstern
    {
      const d = Math.hypot(ax - 5.5, (y - 93) * 1.3);
      if (d < 3.2) h -= 5 * sm(1 - d / 3.2);
    }
    // Wangenknochen
    {
      const d = Math.hypot((ax - 36) / 15, (y - 84) / 12);
      if (d < 1) h += 4.5 * sm(1 - d);
    }
    // Oberlippe: ein Wulst über dem Maul
    if (ax < 40) h += 4.5 * sm(1 - Math.abs(y - (archY(Math.min(ax, 34)) - 4.5)) / 5) * sm((40 - ax) / 5);
    // Kiefer neben dem Maul
    if (ax >= 32 && ax < 47 && y > 106) h += 3.5 * sm(1 - Math.abs(ax - 39) / 8);
    // der Fels selbst
    h += (n1(X / W, Y / H) - 0.5) * 3 + (n2(X / W, Y / H) - 0.5) * 1.6;
    return h;
  };
  const p = new Pix(W, H);
  for (let Y = 0; Y < H; Y++) {
    for (let X = 0; X < W / 2; X++) {
      const ax = Math.abs(X + 0.5 - 64),
        y = Y + 0.5;
      const e = (ax / 58) ** 2 + ((y - 78) / 86) ** 2;
      let c: Col;
      if (ax < 32 && y > archY(ax)) {
        // das Maul: finster, unten quillt der Fall hervor
        if (Y >= H - TILE) {
          const i = ((Y % TILE) * TILE + (X % TILE)) * 4;
          c = (fall.d[i] << 16) | (fall.d[i + 1] << 8) | fall.d[i + 2] | (fall.d[i + 3] < 200 ? 0x1000000 : 0);
        } else if (Y >= H - TILE - 3) c = kind ? HEAT[rng() < 0.4 ? 6 : 5] : rng() < 0.45 ? FOAM_HI : rng() < 0.6 ? FOAM : AQUA[5];
        else if (y < archY(ax) + 2.5) c = R[0];
        else {
          const t = (y - 101) / (H - TILE - 101);
          if (kind) c = t > 0.8 ? HEAT[2] : t > 0.62 ? HEAT[1] : t > 0.4 ? HEAT[0] : rng() < t * 1.6 ? CRUST[1] : CRUST[0];
          else c = t > 0.8 ? AQUA[2] : t > 0.55 ? AQUA[1] : rng() < t * 1.3 ? AQUA[0] : 0x04090b;
        }
      } else if (e >= 1.07) {
        const i = ((Y % TILE) * TILE + (X % TILE)) * 4;
        c = (rock.d[i] << 16) | (rock.d[i + 1] << 8) | rock.d[i + 2];
      } else if (e >= 1) c = R[e > 1.035 ? 1 : 0];
      else {
        const h = height(X, Y);
        const gy = height(X, Y + 1) - height(X, Y - 1),
          gx = height(X + 1, Y) - height(X - 1, Y);
        // Licht von oben; steile Flanken (Nase, Wangen) liegen im Schatten
        let l = 0.43 + gy * 0.125 - Math.abs(gx) * 0.06 + (h - 4) * 0.024;
        // Schichtfugen laufen quer über das Gesicht
        const f = (((Y / H) * 15 + (wob(X / W, Y / H) - 0.5) * 0.6) % 1 + 1) % 1;
        if (f < 0.09) l -= 0.17;
        else if (f > 0.9) l += 0.06;
        c = R[clamp(Math.floor(l * 6 + (rng() - 0.5) * 0.9), 0, 5)];
        if (kind) {
          // von unten her glüht die Glut die Unterseiten an
          if (gy < -1.1 && Y > 30 && rng() < 0.5) c = gy < -2 ? 0x8a3312 : 0x5c2210;
        } else if (gy > 1.2 && rng() < 0.38) c = KLMOSS[gy > 2 ? 3 : 2];
        else if (gy < -1.6 && rng() < 0.2) c = KLMOSS[0];
      }
      p.set(X, Y, c);
    }
  }
  // Augen: tief in den Höhlen glimmt es
  for (let Y = 50; Y < 72; Y++) {
    for (let X = 28; X < 52; X++) {
      const d = Math.hypot((X + 0.5 - 40) / 5.6, (Y + 0.5 - 61.5) / 3.8);
      if (d < 1) p.set(X, Y, G[d < 0.3 ? 3 : d < 0.58 ? 2 : d < 0.82 ? 1 : 0]);
      else if (d < 1.25) p.set(X, Y, R[0]);
    }
  }
  // Tränen: aus den Augen rinnt es über die Wangen
  {
    let x = 40;
    for (let Y = 66; Y < 101; Y++) {
      p.set(x, Y, G[Y % 6 === 0 ? 2 : Y % 2 ? 1 : 0]);
      if (Y % 6 === 0) p.set(x - 1, Y, G[0]);
      if (rng() < 0.3 && x > 36) x--;
    }
  }
  // Zähne: Hauer, die von der Oberlippe ins Maul ragen
  for (const [tx, tw, tl] of [
    [5, 8, 15],
    [15, 9, 22],
    [25.5, 8, 12],
  ]) {
    for (let X = 32; X < 64; X++) {
      const ax = 63.5 - X;
      const k = Math.abs(ax - tx) / (tw / 2);
      if (k >= 1) continue;
      const y1 = archY(tx) + tl * (1 - k ** 1.6);
      for (let Y = Math.floor(archY(ax)) - 1; Y < y1; Y++) {
        if (Y >= H - TILE) break;
        p.set(X, Y, k > 0.78 || Y > y1 - 1.2 ? TOOTH[0] : k < 0.3 ? TOOTH[3] : k < 0.55 ? TOOTH[2] : TOOTH[1]);
      }
    }
  }
  // Risse
  for (let n = 0; n < 5; n++) {
    let x = 6 + Math.floor(rng() * 50),
      y = 6 + Math.floor(rng() * 80);
    const len = 8 + Math.floor(rng() * 14);
    for (let k = 0; k < len; k++) {
      const e = ((63.5 - x) / 58) ** 2 + ((y + 0.5 - 78) / 86) ** 2;
      if (e < 0.95 && Math.hypot((x - 40) / 9, (y - 61.5) / 7) > 1) p.set(x, y, kind && k % 4 === 1 ? HEAT[1] : R[0]);
      y++;
      if (rng() < 0.5) x += rng() < 0.5 ? -1 : 1;
    }
  }
  // spiegeln
  for (let Y = 0; Y < H; Y++) {
    for (let X = 0; X < W / 2; X++) {
      const i = (Y * W + X) * 4,
        o = (Y * W + (W - 1 - X)) * 4;
      for (let k = 0; k < 4; k++) p.d[o + k] = p.d[i + k];
    }
  }
  // das Zeichen auf der Stirn
  RUNES[2].forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      if (row[rx] !== 'X') continue;
      p.rect(57 + rx * 2, 14 + ry * 2, 2, 2, G[ry < 4 ? 2 : 1]);
    }
  });
  const out: Pix[] = [];
  for (let r = 0; r < 5; r++) {
    for (let cidx = 0; cidx < 4; cidx++) {
      const t = new Pix(TILE, TILE);
      for (let y = 0; y < TILE; y++) {
        for (let x = 0; x < TILE; x++) {
          const i = ((r * TILE + y) * W + cidx * TILE + x) * 4,
            o = (y * TILE + x) * 4;
          for (let k = 0; k < 4; k++) t.d[o + k] = p.d[i + k];
        }
      }
      out.push(t);
    }
  }
  return out;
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
  list[T.KL_MASK] = klMask(2237, CYAN);
  list[T.KL_MASK_G] = klMask(2238, GHOST, CRYPT, CRYPT);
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
  colossus(0).forEach((p, i) => (list[T.KL_FACE + i] = p));
  colossus(1).forEach((p, i) => (list[T.KL_GLUTFACE + i] = p));
  list[T.KL_CREN_G] = klCren(CRYPT, GHOST, GHOST_HI);
  list[T.KL_CREN_M] = klCren(TOWN, MOONGLOW[1], MOONGLOW[2]);
  list[T.KL_CREN_V] = klCren(DARK, VIOLET, MAGENTA);
  list[T.KL_TOMB] = sarcSide(CRYPT, GHOST, 2251);
  list[T.KL_TOMB_TOP] = sarcTop(CRYPT, GHOST, 2252);
}
