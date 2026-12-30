// Kacheln des Beinhauses, wie es heute ist: Mauern aus Schädeln und Schienbeinen, die Nischen der Mönche, die Regale des
// Archivs, die Siederei, der Chor mit der Knochenorgel, Totenwasser und Gartenerde. Die alten Kacheln (beinhaus.ts)
// benutzen Höllenschlund und Nebelklamm weiter; Schwellen und Türpfosten der Fallgitter kommen auch hier von dort.
//
// Hier stehen nur die groben Fassungen von Stein, Holz und Wasser, 32 × 32. Das Spiel zeigt das ganze Beinhaus doppelt so fein: Stein und Böden in
// fein/beinhaus-mauern.ts und fein/beinhaus-boeden.ts, Schädelmauern, Mönche, Regale und Stürze in fein/beinhaus.ts, die Orgel in fein/orgel.ts,
// Chor, Gewölbe und Nachen in fein/chor.ts, Siederei und Balkendecke in fein/siederei.ts, Grabplatten, Gartenerde und der Stern in fein/boden.ts.
//
// Was zusammengehört:
//   BH_WET0..15    Pfützen: jedes Bit eine Ecke, an der Wasser steht (1 = Nordwest, 2 = Nordost, 4 = Südwest, 8 = Südost)
//   BH_ORGEL + n   der Prospekt der Knochenorgel: ORGEL_W × ORGEL_H Kacheln, zeilenweise von oben links
//   BH_HERD + n    die Feuerstelle der Siederei: 4 × 2 Kacheln
//   BH_INSCR0..3   der Sturz über dem Tor zum Altarhof mit der Inschrift
//   BH_MOENCH0..5  Nischen mit Mumien: je zwei Kacheln, erst die obere
import { Pix, ramp, emi, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { BONE, CRYPT, IRON, MOSS, TURF, bricks, mul, shine, slabs, tileNoise } from './common';
import { POLISHED, T, TILE, WET } from './ids';

/** Kalkstein der Kirche: heller als die Mauern der Grüfte, damit sich die Schauseite vom Nachthimmel löst */
export const CHALK = ramp('#10161a', '#20292d', '#354145', '#526063', '#7b8a87', '#acb8ae');
const FLAG = ramp('#0b1113', '#141e21', '#1f2d31', '#2e4045', '#41585c', '#5a7478');
const JET = ramp('#05080a', '#090e11', '#10181c', '#1a262b', '#2a3b41', '#48606a');
/** Altes Elfenbein und Gebein, in den Boden eingelegt */
export const OLD = ramp('#15110c', '#2e251a', '#4f412c', '#746345', '#9c8a63', '#c4b48a');
/** Altes, von Kerzenrauch geschwärztes Eichenholz */
export const WOOD = ramp('#0f0b09', '#1f1611', '#33251b', '#4b3828', '#6a5139', '#8d7050');
const BREW = ['#0f6a3c', '#1fc070', '#6dffb0', '#dcffe9'].map((c) => emi(c));

// ---------------------------------------------------------------- Decke

/** Balkendecke über Archiv und Siederei */
function beams(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(1421);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const e = y % 16;
      p.set(x, y, e < 6 ? WOOD[clamp((e === 0 ? 4 : e === 5 ? 0 : 3) - (rng() < 0.2 ? 1 : 0), 0, 5)] : WOOD[x % 8 === 7 || rng() < 0.08 ? 0 : 1]);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Böden

function puddle(bits: number): Pix {
  const p = slabs(1431 + (bits % 3), 1 + (bits % 4), FLAG, 2, 2, 1);
  const rim = tileNoise(1441, 5, 5),
    fine = tileNoise(1442, 11, 11);
  const c = [bits & 1, (bits >> 1) & 1, (bits >> 2) & 1, (bits >> 3) & 1];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const w = (c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[2] * (1 - u) + c[3] * u) * v + (rim(u, v) - 0.5) * 0.62 + (fine(u, v) - 0.5) * 0.16;
      if (w < 0.36) continue;
      if (w < 0.5 && bits !== 15) p.set(x, y, mul(p, x, y, 0.6, 0.66, 0.68));
      else {
        const m = 0.44 - 0.24 * clamp((w - 0.5) * 2.4, 0, 1);
        p.set(x, y, w < 0.55 && bits !== 15 ? FLAG[3] : mul(p, x, y, m * 0.8, m, m * 1.1));
        shine(p, x, y, WET);
      }
    }
  }
  return p;
}

/** Bodenplatte mit Knochensplittern */
function flag(seed: number, layout: number): Pix {
  const p = slabs(seed, layout, FLAG, 2, 3, 2);
  const rng = mulberry32(seed + 5);
  for (let k = 0; k < 4; k++) {
    const x = Math.floor(rng() * 28),
      y = Math.floor(rng() * 28);
    p.set(x, y, BONE[4]);
    p.set(x + 1, y + (rng() < 0.5 ? 0 : 1), BONE[3]);
    if (rng() < 0.4) p.set(x + 2, y, BONE[2]);
  }
  return p;
}

/** Boden des Chors: schwarzer Schiefer, poliert */
function choir(seed: number): Pix {
  const p = new Pix(TILE, TILE);
  const n = tileNoise(seed, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const v = n((x + 0.5) / TILE, (y + 0.5) / TILE);
      let c: Col = JET[1 + (v > 0.6 ? 1 : 0) + (Math.abs(v - 0.45) < 0.02 ? 2 : 0)];
      if (x === 0 || y === 0) c = JET[4];
      if (x === 31 || y === 31) c = JET[0];
      p.set(x, y, c);
      shine(p, x, y, POLISHED);
    }
  }
  return p;
}

/** Läufer im Chor: ein Band aus Wirbeln zwischen Elfenbeinleisten; side: -1 = linke Hälfte, 1 = rechte */
function runner(side: number): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const e = side < 0 ? x : TILE - 1 - x;
      let c: Col = JET[(x * 5 + y * 3) % 11 === 0 ? 2 : 1];
      if (e === 3 || e === 11) c = OLD[4];
      else if (e === 4 || e === 12) c = OLD[1];
      else if (e > 5 && e < 10) c = y % 8 < 5 ? OLD[y % 8 === 0 ? 5 : e === 6 || e === 9 ? 3 : 4] : JET[0];
      // in der Mitte Rauten, von beiden Hälften zusammen gebildet
      const d = TILE - 1 - e + Math.abs((y % 32) - 15.5);
      if (e > 13 && d > 14 && d < 16) c = OLD[3];
      if (e > 13 && d < 4) c = OLD[4];
      p.set(x, y, c);
      shine(p, x, y, POLISHED);
    }
  }
  return p;
}

/** Totenwasser: handbreit über schwarzem Grund */
function deadWater(): Pix {
  const R = ramp('#020506', '#050a0c', '#081114', '#0d1a1e', '#142a2e');
  const p = new Pix(TILE, TILE);
  const n = tileNoise(1481, 5, 5);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, R[1 + Math.floor(n((x + 0.5) / TILE, (y + 0.5) / TILE) * 2.4)]);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) shine(p, x, y, WET);
  return p;
}

/** Runen im Altarhof: der alte Kreis, in Schiefer eingelegt */
function rune(): Pix {
  const p = choir(1491);
  const V = [emi('#6d2fb8'), emi('#b56bff'), emi('#e6c8ff')];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.abs(x - 15.5) + Math.abs(y - 15.5);
      if (d > 11.5 && d < 13.2) p.set(x, y, V[(x + y) & 3 ? 1 : 0]);
      if (d < 3.2) p.set(x, y, V[d < 1.6 ? 2 : 1]);
      if (d > 5.5 && d < 7 && (x < 13 || x > 18) && (y < 13 || y > 18)) p.set(x, y, V[0]);
    }
  }
  return p;
}

const rows = (R: Col[], seed: number, fn: (x: number, y: number, r: number) => number): Pix => {
  const rng = mulberry32(seed);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, R[clamp(Math.round(fn(x, y, rng())), 0, R.length - 1)]);
  return p;
};

export function ossuarTiles(list: Pix[]): void {
  for (let k = 0; k < 4; k++) list[T.BH_FLAG0 + k] = flag(1551 + k, 1 + k);
  for (let k = 0; k < 16; k++) list[T.BH_WET0 + k] = puddle(k);
  list[T.BH_RUNE] = rune();
  list[T.BH_CHOIR] = choir(1561);
  list[T.BH_RUN_L] = runner(-1);
  list[T.BH_RUN_R] = runner(1);
  list[T.BH_WATER] = deadWater();
  list[T.BH_STEP] = rows(CHALK, 1581, (x, y, r) => (y % 8 === 0 ? 1 : y % 8 === 7 ? 5 : y % 8 > 1 && x % 16 === 15 ? 1 : 3) + (r < 0.1 ? 1 : r > 0.86 ? -1 : 0));
  list[T.BH_RISER] = rows(CHALK, 1582, (x, y, r) => (y % 4 === 0 ? 4 : y % 4 === 3 ? 0 : x % 16 === 15 ? 0 : 2 - (r < 0.14 ? 1 : 0)));
  list[T.BH_CAP] = rows(CHALK, 1583, (x, y, r) => (x === 0 || y === 0 ? 5 : x === 31 || y === 31 ? 1 : 3 + (r < 0.1 ? 1 : r > 0.88 ? -1 : 0)));
  list[T.BH_STONE] = bricks(1615, CRYPT, 32, 16, 0.1, 3);
  list[T.BH_BEAMS] = beams();
  list[T.BH_FACE] = bricks(1501, CHALK, 32, 16, 0.1, 2);
  list[T.BH_TABLE] = rows(WOOD, 1631, (x, y, r) => (y < 16 ? 0 : y < 19 ? 5 - (y - 16) : x % 28 < 4 ? 3 : y > 29 ? 2 : 0) - (r < 0.1 ? 1 : 0));
  // Kessel: genietetes Eisen, am Rand läuft es über
  const pot = rows(IRON, 1633, (x, y, r) => 4 - Math.abs((x % 32) - 11) * 0.16 - (y % 12 === 0 ? 1.4 : 0) - (y > 26 ? 1 : 0) - (r < 0.1 ? 1 : 0));
  for (let k = 0; k < 4; k++) for (const y of [10, 22]) pot.set(k * 8 + 4, y, IRON[4]);
  for (const [x, n] of [[5, 9], [13, 5], [22, 12], [28, 6]]) for (let y = 8; y < 8 + n; y++) pot.set(x, y, BREW[y < 10 ? 2 : 1]);
  list[T.BH_POT] = pot;
  const brew = new Pix(TILE, TILE);
  const bn = tileNoise(1634, 4, 4);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) brew.set(x, y, BREW[clamp(Math.floor(bn((x + 0.5) / TILE, (y + 0.5) / TILE) * 3), 0, 2)]);
  list[T.BH_BREW] = brew;
}
