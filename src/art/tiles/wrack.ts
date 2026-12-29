// Kacheln der Sturmfeste, wie sie heute ist: das Hofpflaster mit seinen Pfützen, Stützmauer und Brüstung der Seeterrasse,
// der Leuchtturm, der Rumpf des gestrandeten Schiffs, Strand, Kerker und die Kapelle im Galgenfeld. Granit, Kupfer und
// Blitzableiter stehen in sturm.ts.
//
// Was zusammengehört:
//   SF_WET0..15   Pfützen: jedes Bit eine Ecke, an der Wasser steht (1 = Nordwest, 2 = Nordost, 4 = Südwest, 8 = Südost)
//   SF_PAVE0..4   das Pflaster darunter
//   SF_HULL0..4   Bordwand: Wasserlinie, Planken, Stückpforte, Schanzkleid, geborstene Planken
//   SF_LIGHT...   Leuchtturm: Kalkstein, geteerter Streifen, Fenster, Kranz, Eckquader
import { Pix, ramp, emi, hex, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { BONE, COPPER, FORT, IRON, MOSS, TURF, VOLT, VOLT_LO, arch, bricks, inArch, moss, mul, shine, slabs, tileNoise } from './common';
import { T, TILE, WET } from './ids';
import { FORT_DARK, PATINA, drenched } from './sturm';

/** Hofpflaster: nasser Schiefer, eine Spur dunkler als die Mauern */
const FLAG = ramp('#0a0e13', '#151c24', '#222d37', '#324150', '#495b6b', '#667a8a');
/** Der Kalkstein des Leuchtturms und der Kapelle: heller als alles andere, damit sie sich vom Gewitterhimmel lösen */
const CHALK = ramp('#12171c', '#252d34', '#3f4a51', '#5d6a70', '#808d90', '#aab4b2');
const TAR = ramp('#07090c', '#0e1216', '#181e24', '#252d35', '#364049', '#4c5862');
/** Schiffsplanken: von Salz und Teer geschwärzte Eiche */
const HULL = ramp('#0a0a0b', '#161412', '#26211c', '#393028', '#524538', '#716250');
const WEED = ramp('#0b1a17', '#14302a', '#21493c', '#356a54');
const SAND = ramp('#0c0e10', '#181b1d', '#27292a', '#39393a', '#50504c', '#6c6b62');
const PANE = ['#2d2470', '#5746c0', '#9a8cff', '#dcd6ff'].map((c) => emi(c));
const BEAM = ['#2c5a78', '#5fa6c4', '#b6ecff'].map((c) => emi(c));
const PITCH = hex('#05070a');

// ---------------------------------------------------------------- Hof und Terrasse

/** Eine Pfütze auf dem Pflaster: Wasser steht um die Ecken der Kachel, die in `bits` genannt sind. */
function puddle(bits: number): Pix {
  const p = slabs(1301 + (bits % 3), 1 + (bits % 4), FLAG, 2, 0, 1);
  // der Saum folgt einem Rauschen, das über die Kachelgrenzen hinweg passt – so schließen benachbarte Kacheln nahtlos an
  const rim = tileNoise(1311, 5, 5),
    fine = tileNoise(1312, 11, 11);
  const c = [bits & 1, (bits >> 1) & 1, (bits >> 2) & 1, (bits >> 3) & 1];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const w = (c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[2] * (1 - u) + c[3] * u) * v + (rim(u, v) - 0.5) * 0.62 + (fine(u, v) - 0.5) * 0.16;
      if (bits === 0 || w < 0.36) continue;
      if (w < 0.5 && bits !== 15) p.set(x, y, mul(p, x, y, 0.6, 0.64, 0.7));
      else {
        const deep = clamp((w - 0.5) * 2.4, 0, 1);
        const m = 0.44 - 0.24 * deep;
        p.set(x, y, w < 0.55 && bits !== 15 ? FLAG[3] : mul(p, x, y, m * 0.8, m, m * 1.2));
        shine(p, x, y, WET);
      }
    }
  }
  return p;
}

function pave(k: number): Pix {
  const p = slabs(1321 + k, [0, 1, 2, 3, 4][k], FLAG, 2, [3, 8, 4, 12, 6][k], 1 + (k & 1));
  const rng = mulberry32(1331 + k);
  // nasse Stellen: einzelne Platten glänzen matt
  for (let i = 0; i < 9; i++) p.set(rng() * TILE, rng() * TILE, FLAG[rng() < 0.4 ? 5 : 4]);
  return p;
}

/**
 * Stützmauer der Seeterrasse. Sie ist anderthalb Kacheln hoch, darum steht die Arkade aus blinden Bögen in der oberen
 * Hälfte: einmal als Fries unter der Kante, einmal am Fuß; dazwischen Quader, an denen das Wasser herabläuft.
 */
function retain(): Pix {
  const p = drenched(bricks(1341, FORT, 16, 8, 0.1, 1), 1342, 5, FORT, 0);
  for (let x = 0; x < TILE; x++) {
    for (let y = 0; y < 16; y++) p.set(x, y, FORT[2 - ((x * 5 + y * 3) % 11 === 0 ? 1 : 0)]);
    p.set(x, 0, FORT[5]);
    p.set(x, 1, FORT[4]);
    p.set(x, 2, FORT[3]);
    p.set(x, 3, FORT[0]);
  }
  for (let k = 0; k < 2; k++) {
    const cx = 8 + k * 16;
    for (let y = 4; y < 16; y++) {
      for (let x = cx - 8; x < cx + 8; x++) {
        const X = x + 0.5 - cx,
          Y = Math.min(0, y + 0.5 - 11);
        const r = Math.hypot(X, Y);
        if (r < 4.6) p.set(x, y, (x * 3 + y) % 7 === 0 ? FORT[1] : FORT[0]);
        else if (r < 5.8) p.set(x, y, FORT[X < 0 ? 5 : 3]);
      }
    }
  }
  const rng = mulberry32(1343);
  for (let k = 0; k < 7; k++) {
    let x = Math.floor(rng() * TILE);
    for (let y = 3; y < 8 + rng() * 22; y++) {
      p.set(x, y, WEED[y & 1 ? 1 : 2]);
      if (rng() < 0.2) x = clamp(x + (rng() < 0.5 ? -1 : 1), 0, TILE - 1);
    }
  }
  return p;
}

/** Geböschter Mauerfuß (sichtbar ist nur die obere Hälfte) */
function plinth(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(1345);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const h = y & 15;
      let i = h === 0 ? 5 : h === 1 ? 4 : h === 2 ? 1 : h < 9 ? 3 : 2;
      if (h > 2 && (x + (h > 8 ? 8 : 0)) % 16 === 15) i = 0;
      if (h === 9 || h === 15) i = 0;
      if (rng() < 0.14) i--;
      p.set(x, y, FORT[clamp(i, 0, 5)]);
    }
  }
  moss(p, 1346, 12);
  return p;
}

/** Brüstung: gedrungene Spitzbögen, jeder dritte ausgebrochen (untere Hälfte der Kachel) */
function balustrade(): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, FORT[3 - ((x * 5 + y * 3) % 13 === 0 ? 1 : 0)]);
  for (const cx of [5.5, 16, 26.5]) {
    for (let y = 19; y < 29; y++) {
      for (let x = 0; x < TILE; x++) {
        if (inArch(x + 0.5, y + 0.5, cx, 3.6, 23)) p.set(x, y, inArch(x + 0.5, y + 0.5, cx, 2.6, 23) ? PITCH : FORT[x < cx ? 1 : 5]);
      }
    }
  }
  for (let x = 0; x < TILE; x++) {
    p.set(x, 16, FORT[5]);
    p.set(x, 17, FORT[4]);
    p.set(x, 18, FORT[1]);
    p.set(x, 29, FORT[4]);
    p.set(x, 30, FORT[2]);
    p.set(x, 31, FORT[0]);
  }
  const rng = mulberry32(1348);
  for (let k = 0; k < 9; k++) p.set(rng() * TILE, 16 + rng() * 3, PATINA[1]);
  return p;
}

/** Sockel der Standbilder: Kupferband, darauf der Blitz der Feste (untere Hälfte) */
function socket(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(1349);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const h = y & 15;
      let i = h === 0 ? 5 : h === 1 ? 4 : h === 2 ? 0 : h === 13 ? 4 : h === 15 ? 0 : x < 2 || x > 29 ? 2 : 3;
      if (rng() < 0.1) i--;
      p.set(x, y, FORT[clamp(i, 0, 5)]);
    }
  }
  for (const o of [0, 16]) {
    for (let x = 0; x < TILE; x++) p.set(x, o + 4, rng() < 0.4 ? PATINA[3] : COPPER[4]);
    p.stamp(13, o + 5, ['...XX', '..XX.', '.XXXX', '...X.', '..X..', '.X...'], { X: VOLT });
    p.set(14, o + 10, VOLT_LO);
  }
  return p;
}

function tread(): Pix {
  const rng = mulberry32(1351);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const e = y % 8;
      let i = 3 + (rng() < 0.1 ? 1 : 0) - (rng() < 0.14 ? 1 : 0);
      if (e === 0) i = 1;
      if (e === 7) i = 5;
      p.set(x, y, FORT[clamp(i, 0, 5)]);
    }
  }
  return p;
}

function riser(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(1352);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const e = y % 4;
      p.set(x, y, FORT[e === 0 ? 4 : e === 3 ? 0 : x % 16 === 15 ? 0 : 2 - (rng() < 0.12 ? 1 : 0)]);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Mauern der Feste

/** Wehrgang über den Arkaden: Zwillingsluken, hinter manchen steht fahles Licht (sichtbar ist nur die obere Hälfte) */
function storey(lit: boolean): Pix {
  const p = drenched(bricks(1355, FORT, 16, 8, 0.08, 0), 1356, 2, FORT, 0);
  for (const cx of [8.5, 23.5]) {
    for (let y = 2; y < 15; y++) {
      for (let x = 0; x < TILE; x++) {
        const X = x + 0.5,
          Y = y + 0.5;
        if (!inArch(X, Y, cx, 4.8, 8)) continue;
        const mid = Math.abs(X - cx) < 0.8;
        if (!inArch(X, Y, cx, 3.6, 8)) p.set(x, y, FORT[X < cx ? 5 : 1]);
        else p.set(x, y, mid ? IRON[1] : lit ? PANE[clamp(Math.floor(y / 4.6 + ((x + y) % 3 === 0 ? 0.5 : 0)), 0, 3)] : PITCH);
      }
    }
    for (let x = cx - 5.5; x < cx + 5.5; x++) p.set(x, 15, FORT[5]);
  }
  return p;
}

/** Blendnische, in der einer eingemauert wurde: er hängt noch in seinen Ketten */
function niche(): Pix {
  const p = drenched(bricks(1358, FORT, 16, 8, 0.1, 1), 1359, 3, FORT, 10);
  arch(p, 16, 9, 13, 29, [FORT[5], FORT[1]], (x, y) => (y > 26 ? FORT_DARK[2] : (x * 5 + y * 3) % 11 === 0 ? FORT_DARK[1] : PITCH));
  const B = BONE;
  // Schädel, zur Seite gesunken; Rippen; ein Arm oben in der Schelle
  p.ball(14.5, 11.5, 2.9, 2.7, B, 0.4);
  p.rect(13, 11, 1, 2, PITCH);
  p.rect(15, 11, 1, 2, PITCH);
  p.rect(14, 14, 2, 1, B[3]);
  for (let r = 0; r < 4; r++) {
    p.rect(12, 16 + r * 2, 8, 1, B[r < 2 ? 4 : 3]);
    p.set(16, 17 + r * 2, B[3]);
  }
  p.rect(13, 24, 6, 1, B[3]);
  p.line(12, 25, 11, 28, B[4]);
  p.line(18, 25, 20, 28, B[3]);
  p.line(20, 16, 22, 9, B[4]);
  p.line(12, 16, 10, 21, B[3]);
  p.rect(21, 7, 3, 2, IRON[4]);
  for (let y = 4; y < 7; y++) p.set(22, y, IRON[y & 1 ? 4 : 2]);
  for (let x = 6; x < 26; x++) {
    p.set(x, 29, FORT[5]);
    p.set(x, 30, FORT[3]);
    p.set(x, 31, FORT[0]);
  }
  return p;
}

/** Zwillingsfenster im Obergeschoss, dahinter violettes Licht */
function litWindow(): Pix {
  const p = drenched(bricks(1361, FORT, 16, 8, 0.08, 1), 1362, 3, FORT, 0);
  const rng = mulberry32(1363);
  for (const cx of [9, 23]) {
    arch(p, cx, 6, 12, 27, [FORT[5], FORT[1]], (x, y) => {
      if (x === cx || (y - 4) % 6 === 0) return IRON[1];
      return PANE[clamp(Math.floor((y / 27) * 3.4 + (rng() - 0.5) * 0.8), 0, 3)];
    });
  }
  for (let x = 1; x < 31; x++) {
    p.set(x, 27, FORT[5]);
    p.set(x, 28, FORT[3]);
    p.set(x, 29, FORT[0]);
  }
  return p;
}

/** Turmkranz: Zinnen, Kupferrinne, darunter ein Kranz aus Kragsteinen mit Gusslöchern */
function crown(R: Col[], seed: number): Pix {
  const p = bricks(seed, R, 16, 8, 0.08, 0);
  const rng = mulberry32(seed + 1);
  for (let x = 0; x < TILE; x++) {
    const gap = x % 16 >= 10;
    for (let y = 0; y < 10; y++) {
      if (gap) p.set(x, y, y === 9 ? R[1] : PITCH);
      else p.set(x, y, y === 0 ? R[5] : x % 16 === 0 ? R[4] : x % 16 === 9 ? R[1] : R[3 - (rng() < 0.15 ? 1 : 0)]);
    }
    p.set(x, 10, R[5]);
    p.set(x, 11, rng() < 0.45 ? PATINA[3] : COPPER[4]);
    p.set(x, 12, rng() < 0.5 ? PATINA[1] : COPPER[2]);
    p.set(x, 13, R[0]);
    for (let y = 14; y < 24; y++) {
      const c = x % 8;
      const on = c < 4 && y < 23 - (c === 0 || c === 3 ? 1 : 0) - Math.max(0, y - 18 > 2 && c === 3 ? 1 : 0);
      p.set(x, y, on ? R[y === 14 ? 5 : c === 0 ? 4 : c === 3 ? 1 : 3] : y < 21 ? PITCH : R[1]);
    }
    p.set(x, 24, R[4]);
    p.set(x, 25, R[1]);
    if (rng() < 0.2) for (let y = 14; y < 18 + rng() * 14; y++) p.set(x, y, PATINA[y & 1]);
  }
  return p;
}

// ---------------------------------------------------------------- Leuchtturm

/** kind 0 = Kalkstein, 1 = geteerter Streifen, 2 = Kalkstein mit einem Fenster, hinter dem es fahl brennt */
function lighthouse(kind: number): Pix {
  const R = kind === 1 ? TAR : CHALK;
  const p = drenched(bricks(1371 + kind, R, 16, 8, 0.09, 2), 1374 + kind, 4, R, 0);
  if (kind === 2) {
    arch(p, 16, 5, 11, 28, [CHALK[5], CHALK[1]], (x, y) => (x === 16 || y % 7 === 0 ? IRON[1] : BEAM[clamp(Math.floor(y / 11 + ((x + y) % 3 === 0 ? 0.5 : 0)), 0, 2)]));
    for (let x = 9; x < 23; x++) p.set(x, 28, CHALK[5]);
    for (let y = 29; y < TILE; y++) p.set(14 + (y & 1), y, CHALK[0]);
  }
  return p;
}

/** Eckquader: im Wechsel lang und kurz, wie verzahnt */
function quoins(): Pix {
  const p = bricks(1381, CHALK, 16, 8, 0.08, 1);
  for (let y = 0; y < TILE; y++) {
    const long = (y >> 3) & 1;
    const h = y & 7;
    for (let x = 0; x < TILE; x++) {
      const e = Math.min(x, TILE - 1 - x);
      const w = long ? 12 : 8;
      if (e < w) p.set(x, y, CHALK[h === 7 || e === w - 1 ? 0 : h === 0 ? 5 : 4 - ((x * 3 + y * 7) % 9 === 0 ? 1 : 0)]);
    }
  }
  return drenched(p, 1382, 3, CHALK, 6);
}

// ---------------------------------------------------------------- Das Schiff

/** Planken, waagerecht; mit Nägeln und Nähten, deren Pech herausläuft */
function planks(seed: number, R: Col[], n = 4): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const h = TILE / n;
  for (let r = 0; r < n; r++) {
    const tone = 2 + (rng() < 0.45 ? 1 : 0),
      joint = Math.floor(rng() * TILE);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < TILE; x++) {
        let i = tone + (y === 0 ? 1 : y === h - 2 ? -1 : 0);
        // Maserung läuft längs
        if ((x * 3 + r * 17 + Math.floor(y * 1.7) * 11) % 23 < 3) i--;
        if (rng() < 0.07) i += rng() < 0.4 ? 1 : -1;
        if (y === h - 1 || x === joint) i = 0;
        p.set(x, r * h + y, R[clamp(i, 0, 5)]);
      }
    }
    for (const d of [2, TILE - 3]) {
      p.set((joint + d) % TILE, r * h + 2, IRON[4]);
      p.set((joint + d) % TILE, r * h + h - 3, IRON[3]);
    }
  }
  return p;
}

/** kind 0 = Wasserlinie (Seepocken, Tang), 1 = Planken, 2 = Stückpforte, 3 = Schanzkleid, 4 = geborsten: man sieht die Spanten */
function hull(kind: number): Pix {
  const p = planks(1391 + kind, HULL);
  const rng = mulberry32(1396 + kind);
  if (kind === 0) {
    for (let k = 0; k < 60; k++) {
      const x = Math.floor(rng() * TILE),
        y = TILE - 1 - Math.floor(rng() * rng() * 24);
      p.set(x, y, rng() < 0.4 ? CHALK[4] : CHALK[3]);
      p.set(x + 1, y + 1, CHALK[1]);
    }
    for (let k = 0; k < 11; k++) {
      let x = Math.floor(rng() * TILE);
      for (let y = Math.floor(rng() * 14); y < TILE; y++) {
        p.set(x, y, WEED[y % 3 === 0 ? 3 : 1 + (y & 1)]);
        if (rng() < 0.3) x = clamp(x + (rng() < 0.5 ? -1 : 1), 0, TILE - 1);
        if (rng() < 0.06) break;
      }
    }
  } else if (kind === 2) {
    // offene Stückpforte, aus der ein Rohr schaut; der Deckel hängt darüber
    p.rect(7, 9, 18, 16, HULL[5]);
    p.rect(8, 10, 16, 14, PITCH);
    p.rect(6, 3, 20, 6, HULL[4]);
    p.rect(6, 3, 20, 1, HULL[5]);
    p.rect(6, 8, 20, 1, HULL[0]);
    for (const x of [9, 21]) p.rect(x, 2, 2, 7, IRON[3]);
    p.disc(16, 18, 5, 5, IRON[4]);
    p.disc(15.6, 17.6, 4, 4, IRON[3]);
    p.disc(16, 18, 2.6, 2.6, PITCH);
    for (let y = 25; y < TILE; y++) for (const x of [9, 16, 22]) if (rng() < 0.7) p.set(x, y, HULL[0]);
  } else if (kind === 3) {
    // Schanzkleid: Handlauf, Gestänge, ein Band aus Schnitzwerk, von dem das Gold ab ist
    for (let x = 0; x < TILE; x++) {
      p.set(x, 0, HULL[5]);
      p.set(x, 1, HULL[4]);
      p.set(x, 2, HULL[4]);
      p.set(x, 3, HULL[0]);
      p.set(x, 12, HULL[5]);
      for (let y = 13; y < 17; y++) p.set(x, y, HULL[(x + y * 2) % 8 < 3 ? 4 : 1]);
      p.set(x, 17, HULL[0]);
      if (x % 8 === 4 && rng() < 0.75) p.set(x, 15, COPPER[5]);
    }
    for (let y = 4; y < 12; y++) for (let x = 0; x < TILE; x++) if (x % 8 > 1) p.set(x, y, PITCH);
    // eine Stütze fehlt, eine Latte hängt schief
    p.rect(16, 4, 2, 8, PITCH);
    p.line(17, 4, 22, 11, HULL[4]);
  } else if (kind === 4) {
    const rim = tileNoise(1399, 4, 4);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const d = Math.hypot((x - 16) / 13, (y - 15) / 11) + (rim(x / TILE, y / TILE) - 0.5) * 0.7 + ((y >> 3) & 1 ? 0.12 : 0);
        if (d < 0.72) p.set(x, y, x % 11 < 3 ? HULL[x % 11 === 0 ? 4 : 2] : PITCH);
        else if (d < 0.86) p.set(x, y, HULL[5]);
      }
    }
  }
  return p;
}

/** Bordwand von innen: Spanten vor Planken, in Kniehöhe eine Balkweger */
function ribs(): Pix {
  const p = planks(1401, ramp('#070707', '#100e0c', '#1b1713', '#29221b', '#3b3026', '#54463a'));
  for (const x0 of [2, 18]) {
    for (let y = 0; y < TILE; y++) [4, 5, 4, 3, 3, 2, 1].forEach((i, k) => p.set(x0 + k, y, HULL[(y * 5 + k) % 17 === 0 ? i - 1 : i]));
  }
  for (let x = 0; x < TILE; x++) {
    p.set(x, 13, HULL[5]);
    p.set(x, 14, HULL[3]);
    p.set(x, 15, HULL[3]);
    p.set(x, 16, HULL[0]);
  }
  for (const x of [5, 21]) p.rect(x, 14, 2, 2, IRON[4]);
  return p;
}

/** Deck: Planken der Länge nach; `gore`: hier ist einer verblutet, längst schwarz geworden */
function deck(seed: number, gore: boolean): Pix {
  const p = planks(seed, HULL);
  if (gore) {
    const n = tileNoise(seed + 3, 4, 4);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) if (n(x / TILE, y / TILE) > 0.62) p.set(x, y, mul(p, x, y, 0.62, 0.42, 0.42));
  }
  return p;
}

/** Decksbalken von unten */
function beams(): Pix {
  const p = planks(1411, ramp('#060606', '#0d0c0b', '#171411', '#231d18', '#33291f', '#473a2d'), 4);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 11, HULL[0]);
    for (let y = 12; y < 20; y++) p.set(x, y, HULL[y === 12 ? 4 : y === 19 ? 1 : 3 - ((x * 7 + y * 3) % 13 === 0 ? 1 : 0)]);
    p.set(x, 20, HULL[0]);
  }
  return p;
}

function crate(top: boolean): Pix {
  const p = planks(top ? 1416 : 1415, HULL, 4);
  for (let k = 0; k < TILE; k++) {
    for (const o of [0, 1, 2, TILE - 3, TILE - 2, TILE - 1]) {
      p.set(k, o, HULL[o === 0 || o === TILE - 3 ? 5 : o === 2 || o === TILE - 1 ? 1 : 4]);
      p.set(o, k, HULL[o === 0 || o === TILE - 3 ? 5 : o === 2 || o === TILE - 1 ? 1 : 4]);
    }
    if (!top && k > 2 && k < 29) {
      p.set(k, k, HULL[5]);
      p.set(k + 1, k, HULL[3]);
      p.set(k, k + 1, HULL[0]);
    }
  }
  for (const [x, y] of [[1, 1], [29, 1], [1, 29], [29, 29]]) p.rect(x, y, 2, 2, IRON[4]);
  return p;
}

/** Strand: Kiesel, Muscheln, angeschwemmter Tang; dazwischen Knochen */
function strand(seed: number, kelp: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(1421, 4, 4),
    b = tileNoise(1422, 9, 9);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const v = a(x / TILE, y / TILE) * 0.6 + b(x / TILE, y / TILE) * 0.4;
      let i = v < 0.32 ? 1 : v < 0.58 ? 2 : 3;
      if (rng() < 0.14) i += rng() < 0.5 ? -1 : 1;
      p.set(x, y, SAND[clamp(i, 0, 4)]);
    }
  }
  for (let k = 0; k < 13; k++) {
    const x = Math.floor(rng() * (TILE - 4)),
      y = Math.floor(rng() * (TILE - 3)),
      R = rng() < 0.7 ? FORT : SAND;
    p.rect(x, y, 3, 2, R[3]);
    p.set(x, y, R[5]);
    p.set(x + 1, y, R[4]);
    p.rect(x, y + 2, 3, 1, SAND[0]);
  }
  for (let k = 0; k < kelp; k++) {
    let x = rng() * TILE,
      y = rng() * TILE;
    const s = rng() * 6.28;
    for (let i = 0; i < 12; i++) {
      p.set(((x % TILE) + TILE) % TILE, ((y % TILE) + TILE) % TILE, WEED[i % 3 === 0 ? 3 : 1]);
      x += Math.cos(s + Math.sin(i * 0.7) * 0.9);
      y += Math.sin(s + Math.sin(i * 0.7) * 0.9);
    }
  }
  if (kelp > 2) p.capsule(20, 8, 26, 11, 1, 1, BONE);
  return p;
}

// ---------------------------------------------------------------- Kerker und Kapelle

/** Kerkerwand, in die einer die Tage geritzt hat */
function tally(): Pix {
  const p = bricks(1431, FORT_DARK, 16, 8, 0.12, 2);
  const rng = mulberry32(1432);
  for (const [x0, y0, n] of [[4, 6, 3], [6, 15, 2], [3, 23, 1], [22, 22, 1]]) {
    for (let g = 0; g < n; g++) {
      for (let k = 0; k < 4; k++) {
        const x = x0 + g * 9 + k * 2 - (rng() < 0.3 ? 1 : 0);
        for (let y = 0; y < 5; y++) p.set(x, y0 + y, FORT[y === 4 ? 3 : 5]);
      }
      p.line(x0 + g * 9 - 1, y0 + 4, x0 + g * 9 + 7, y0 + 1, FORT[4]);
    }
  }
  moss(p, 1433, 16);
  return p;
}

/** Vergittertes Loch unter der Decke, dahinter flackert das Gewitter */
function barred(): Pix {
  const p = drenched(bricks(1435, FORT_DARK, 16, 8, 0.12, 2), 1436, 2, FORT_DARK, 0);
  p.rect(8, 5, 16, 12, FORT_DARK[4]);
  p.rect(9, 6, 14, 10, FORT_DARK[0]);
  for (let y = 6; y < 16; y++) for (let x = 9; x < 23; x++) if ((x + y * 2) % 5 !== 0) p.set(x, y, PANE[y > 12 ? 1 : 0]);
  for (const x of [11, 15, 19]) p.rect(x, 5, 2, 12, IRON[2]), p.rect(x, 5, 1, 12, IRON[4]);
  p.rect(8, 17, 16, 1, FORT_DARK[5]);
  for (let y = 18; y < TILE; y++) {
    p.set(12 + (y & 1), y, FORT_DARK[0]);
    if (y < 28) p.set(19, y, FORT_DARK[1]);
  }
  return p;
}

/** Kapelle: heller Kalk, unten eine Blendarkade mit ausgekratzten Heiligen, oben gebrochene Steine */
function chapel(upper: boolean): Pix {
  const p = drenched(bricks(1441 + (upper ? 1 : 0), CHALK, 16, 8, 0.12, 4), 1443, 4, CHALK, 0);
  if (!upper) {
    for (const cx of [8, 24]) {
      arch(p, cx, 6, 14, 28, [CHALK[5], CHALK[1]], (x, y) => {
        // Umriss einer Gestalt, das Gesicht herausgeschlagen
        const head = Math.hypot(x + 0.5 - cx, y + 0.5 - 14) < 2.6,
          body = y > 16 && Math.abs(x + 0.5 - cx) < 2 + (y - 16) * 0.16;
        return head ? CHALK[0] : body ? CHALK[(x + y) % 5 === 0 ? 2 : 3] : CHALK[1];
      });
    }
    for (let x = 0; x < TILE; x++) {
      p.set(x, 28, CHALK[5]);
      p.set(x, 29, CHALK[3]);
      p.set(x, 30, CHALK[2]);
      p.set(x, 31, CHALK[0]);
    }
  } else {
    const rng = mulberry32(1445);
    for (let x = 0; x < TILE; x++) {
      const d = Math.floor(2 + Math.abs(Math.sin(x * 0.45)) * 3 + rng() * 2);
      for (let y = 0; y < d; y++) p.set(x, y, CHALK[y === d - 1 ? 5 : 1]);
    }
    for (let k = 0; k < 10; k++) {
      let x = Math.floor(rng() * TILE);
      for (let y = 0; y < 6 + rng() * 16; y++) {
        p.set(x, y, TURF[1 + (y & 1)]);
        if (rng() < 0.3) x = clamp(x + (rng() < 0.5 ? -1 : 1), 0, TILE - 1);
      }
    }
  }
  return p;
}

function check(seed: number, dark: boolean): Pix {
  const p = slabs(seed, 0, dark ? FLAG : CHALK, dark ? 1 : 2, 0, 5);
  const rng = mulberry32(seed + 1);
  const n = tileNoise(seed + 2, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const v = n(x / TILE, y / TILE);
      // aus den gesprungenen Platten wächst das Gras der Richtstätte
      if (v > 0.7) p.set(x, y, rng() < 0.3 ? TURF[2] : rng() < 0.5 ? MOSS[0] : SAND[1]);
    }
  }
  return p;
}

export function wrackTiles(list: Pix[]): void {
  for (let b = 0; b < 16; b++) list[T.SF_WET0 + b] = puddle(b);
  for (let k = 0; k < 5; k++) list[T.SF_PAVE0 + k] = pave(k);
  list[T.SF_RETAIN] = retain();
  list[T.SF_PLINTH] = plinth();
  list[T.SF_BALU] = balustrade();
  list[T.SF_SOCKEL] = socket();
  list[T.SF_STEP] = tread();
  list[T.SF_RISER] = riser();
  list[T.SF_STOREY] = storey(false);
  list[T.SF_STOREY_LIT] = storey(true);
  list[T.SF_NICHE] = niche();
  list[T.SF_LIT] = litWindow();
  list[T.SF_FRIES] = crown(FORT, 1365);
  for (let k = 0; k < 3; k++) list[T.SF_LIGHT0 + k] = lighthouse(k);
  list[T.SF_LIGHT_TOP] = crown(CHALK, 1385);
  list[T.SF_LIGHT_EDGE] = quoins();
  for (let k = 0; k < 5; k++) list[T.SF_HULL0 + k] = hull(k);
  list[T.SF_RIBS] = ribs();
  list[T.SF_DECK] = deck(1405, false);
  list[T.SF_DECK2] = deck(1406, true);
  list[T.SF_BEAMS] = beams();
  list[T.SF_CRATE] = crate(false);
  list[T.SF_CRATETOP] = crate(true);
  list[T.SF_SAND] = strand(1425, 1);
  list[T.SF_SAND2] = strand(1426, 4);
  list[T.SF_TALLY] = tally();
  list[T.SF_BARRED] = barred();
  list[T.SF_CHAPEL] = chapel(false);
  list[T.SF_CHAPEL2] = chapel(true);
  list[T.SF_CHECK] = check(1451, false);
  list[T.SF_CHECK2] = check(1454, true);
}
