// Kacheln der Hölle: Höllenfels, Obsidian, versengte Erde, Tore und Kohlebecken.
import { Pix, ramp, hex, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { ASHES, BASALT, BONE, HEAT, IRON, RUNES, bigPillar, bricks, floor, lava, pillar, sarcSide, sarcTop, soot, tileNoise, trim } from './common';
import { T, TILE } from './ids';

// ---------------------------------------------------------------- Die Hölle

// verbrannter, blutroter Fels; Obsidian mit violettem Schimmer; versengte Erde
const HELLR = ramp('#0e0607', '#1d0c0d', '#301514', '#48201b', '#653226', '#8a4d39');
const OBSID = ramp('#07060b', '#110e19', '#1d192a', '#2d2840', '#453e5c', '#6f688d');
const SCORCH = ramp('#0b0808', '#181011', '#281a19', '#3b2723', '#523830', '#6d4d40');

/** Glühender Riss: läuft von (x, y0) hinab bis y1 – zur Mitte hin breiter und heißer, mit kurzen Seitenästen. */
function emberCrack(p: Pix, rng: () => number, x: number, y0: number, y1: number, dark: Col): void {
  for (let y = y0; y <= y1; y++) {
    const k = 1 - Math.abs((y - y0) / Math.max(1, y1 - y0) - 0.5) * 1.9;
    p.set(x - 1, y, dark);
    p.set(x + 1, y, dark);
    p.set(x, y, k > 0.6 ? HEAT[5] : k > 0.3 ? HEAT[3] : k > 0 ? HEAT[1] : HEAT[0]);
    if (k > 0.45 && rng() < 0.3) {
      const side = rng() < 0.5 ? -1 : 1;
      const n = 1 + Math.floor(rng() * 3);
      for (let j = 1; j <= n; j++) p.set(x + side * j, y - (j >> 1), j === n ? HEAT[0] : HEAT[2]);
      p.set(x + side * (n + 1), y - (n >> 1), dark);
    }
    const r = rng();
    if (r < 0.3) x--;
    else if (r < 0.6) x++;
    x = clamp(x, 3, 28);
  }
}

/** Höllenfels: in Säulen geklüftetes, verbranntes Gestein; mit `veins` ziehen sich glühende Risse hindurch. */
function hellRock(seed: number, veins = 0, R: Col[] = HELLR): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 4, 4),
    b = tileNoise(seed + 2, 8, 8),
    w = tileNoise(seed + 3, 2, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const k = a(u, v) * 0.6 + b(u, v) * 0.4;
      const f = (((u * 3 + (w(u, v) - 0.5) * 1.2) % 1) + 1) % 1;
      let i = 1 + Math.floor(k * 4.4);
      if (f < 0.08) i = 0;
      else if (f < 0.17) i++;
      if (rng() < 0.06) i--;
      p.set(x, y, R[clamp(i, 0, 5)]);
    }
  }
  for (let k = 0; k < veins; k++) emberCrack(p, rng, 6 + Math.floor(rng() * 20), 1 + Math.floor(rng() * 5), 23 + Math.floor(rng() * 8), R[0]);
  return p;
}

/** Ein schreiendes Gesicht, das aus dem Fels drängt. */
const FACE = ['..AAAAA..', '.ABBBBBA.', 'ABBBBBBBC', 'AeeBBeeBC', 'AeeBBeeBC', 'ABBBnBBBC', '.ABBBBBC.', '.ABmmmBC.', '.ABmmmBC.', '..BmmmC..', '...CCC...'];

/** Fels, aus dem die Verdammten schreien: in manchen Augenhöhlen glimmt es noch. */
function hellFaces(seed: number): Pix {
  const p = hellRock(seed);
  const rng = mulberry32(seed * 3 + 1);
  for (const [x0, y0] of [
    [2, 2],
    [18, 6],
    [9, 18],
  ]) {
    const lit = rng() < 0.55;
    const o = rng() < 0.4 ? 1 : 0;
    p.stamp(x0 + Math.floor(rng() * 3), y0 + Math.floor(rng() * 2), FACE, { A: HELLR[5 - o], B: HELLR[4 - o], C: HELLR[2], n: HELLR[1], m: HELLR[0], e: lit ? HEAT[rng() < 0.5 ? 2 : 3] : HELLR[0] });
  }
  return p;
}

/** Krone des Kraterrands: ein Fries aus Fangzähnen, darunter ein Band, in dem es glimmt. */
function hellCrown(seed: number): Pix {
  const p = hellRock(seed, 0);
  const rng = mulberry32(seed + 9);
  for (let x = 0; x < TILE; x++) {
    const lx = x % 8;
    const tip = Math.abs(lx - 3.5);
    for (let y = 0; y < 10; y++) {
      // Zahn: oben spitz, unten breit
      const inside = tip <= 0.5 + y * 0.36;
      p.set(x, y, inside ? HELLR[lx < 3 ? 5 : lx > 4 ? 3 : 4] : HELLR[0]);
    }
    p.set(x, 10, HELLR[0]);
    p.set(x, 11, rng() < 0.75 ? HEAT[rng() < 0.3 ? 3 : 1] : HELLR[1]);
    p.set(x, 12, HELLR[0]);
  }
  return p;
}

/** Geschwärztes Mauerwerk der Hallen. */
function hellBrick(seed: number): Pix {
  const p = bricks(seed, SCORCH, 16, 8, 0.1, 2);
  soot(p, seed + 1, 22);
  return p;
}

/** Relief: eine gehörnte Fratze, in deren Augen und Maul es glüht. */
function hellRelief(): Pix {
  const p = hellBrick(911);
  p.rect(5, 4, 22, 24, SCORCH[0]);
  p.rect(6, 5, 20, 22, SCORCH[1]);
  p.stamp(7, 6, ['A................A', 'AA..............AA', '.AA............AA.', '.AAA..BBBBBB..AAA.', '..AAABBBBBBBBAAA..', '...ABBBBBBBBBBA...', '...BBBBBBBBBBBC...', '...BeeBBBBBBeeC...', '...BBeeBBBBeeBC...', '...BBBBBCCBBBBC...', '...BBBBBCCBBBBC...', '....BBBCCCCBBC....', '....BmBmBBmBmC....', '....BmmmmmmmmC....', '....BBmBmmBmBC....', '.....BBBBBBBC.....', '......BBBBCC......', '.......CCCC.......'], {
    A: SCORCH[5],
    B: SCORCH[4],
    C: SCORCH[2],
    e: HEAT[4],
    m: HEAT[1],
  });
  return p;
}

/** Kerkermauer: zwei Ketten hängen herab, unten die Schellen. */
function hellChains(): Pix {
  const p = hellBrick(913);
  for (const x of [9, 22]) {
    p.rect(x - 1, 2, 3, 2, IRON[4]);
    for (let y = 4; y < 22; y++) {
      const l = (y - 4) % 4;
      if (l === 0 || l === 3) p.set(x, y, IRON[4]);
      else {
        p.set(x - 1, y, IRON[3]);
        p.set(x + 1, y, IRON[2]);
      }
    }
    // Schelle
    p.rect(x - 2, 22, 5, 1, IRON[4]);
    p.rect(x - 2, 23, 1, 3, IRON[3]);
    p.rect(x + 2, 23, 1, 3, IRON[2]);
    p.rect(x - 2, 26, 5, 1, IRON[2]);
  }
  return p;
}

/** Kerkernische: hinter den Stäben glimmt ein Augenpaar. */
function hellCell(): Pix {
  const p = hellBrick(915);
  p.rect(7, 6, 18, 21, SCORCH[5]);
  p.rect(8, 7, 16, 19, hex('#050304'));
  p.set(13, 15, HEAT[3]);
  p.set(14, 15, HEAT[1]);
  p.set(18, 15, HEAT[3]);
  p.set(17, 15, HEAT[1]);
  for (let x = 10; x < 24; x += 4) {
    for (let y = 7; y < 26; y++) {
      p.set(x, y, IRON[4]);
      p.set(x + 1, y, IRON[2]);
    }
  }
  p.rect(8, 16, 16, 1, IRON[3]);
  p.rect(7, 26, 18, 1, SCORCH[1]);
  return p;
}

/** Esse: ein Maul in der Wand, hinter dessen Zähnen die Glut steht. */
function hellForge(): Pix {
  const p = hellBrick(917);
  const fall = lava();
  for (let y = 9; y < 29; y++) {
    for (let x = 6; x < 26; x++) {
      const e = Math.abs(x - 15.5);
      const top = 9 + Math.max(0, e - 5) * 1.3;
      if (y < top) continue;
      if (y < top + 1.5 || e > 8.6) {
        p.set(x, y, SCORCH[5]);
        continue;
      }
      // oben Schwärze, nach unten hin Glut
      if (y < 17) p.set(x, y, hex('#070304'));
      else if (y < 20) p.set(x, y, HEAT[y - 17]);
      else {
        const i = (y * TILE + x) * 4;
        p.d.set(fall.d.subarray(i, i + 4), i);
      }
    }
  }
  // Zähne
  for (let x = 8; x < 24; x += 4) {
    p.rect(x, 11, 2, 4, SCORCH[4]);
    p.set(x, 15, SCORCH[4]);
    p.rect(x + 1, 26, 2, 3, SCORCH[3]);
  }
  p.rect(5, 29, 22, 1, SCORCH[5]);
  p.rect(5, 30, 22, 1, SCORCH[1]);
  return p;
}

/** Pfeiler aus Obsidian: in den Kanneluren steht die Glut. */
function hellPillar(top: boolean): Pix {
  const p = pillar(top, OBSID);
  for (let x = 3; x < TILE; x += 8) {
    for (let y = top ? 0 : 2; y < (top ? 14 : 10); y++) p.set(x, y, y % 5 === 4 ? OBSID[1] : HEAT[y % 5 === 2 ? 2 : 1]);
    if (!top) for (let y = 17; y < 24; y++) p.set(x, y, y % 5 === 4 ? OBSID[1] : HEAT[y % 5 === 1 ? 2 : 0]);
  }
  return p;
}

/**
 * Verbrannte Erde: aufgerissener Boden – in manchen Rissen glimmt es. `glow`: wie viel der Risse
 * (0..1); `bones`: so viel Gebein liegt in der Asche.
 */
function scorched(seed: number, glow: number, bones = 0): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const n1 = tileNoise(seed + 1, 4, 4),
    n2 = tileNoise(seed + 2, 8, 8),
    w1 = tileNoise(seed + 3, 3, 3),
    w2 = tileNoise(seed + 4, 3, 3),
    hot = tileNoise(seed + 5, 2, 2),
    grain = tileNoise(seed + 6, 16, 16);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const wu = u + (w1(u, v) - 0.5) * 0.35,
        wv = v + (w2(u, v) - 0.5) * 0.35;
      const n = n1(wu, wv) * 0.6 + n2(wu, wv) * 0.4;
      // wo das Rauschen durch die Mitte läuft, klafft ein Riss
      const crack = 1 - Math.abs(n - 0.5) * 16;
      let c: Col;
      if (crack > 0.3) {
        const h = hot(u, v);
        c = h > 1 - glow ? (crack > 0.75 ? HEAT[h > 1 - glow * 0.5 ? 3 : 2] : HEAT[0]) : SCORCH[0];
      } else {
        let i = 1 + Math.floor((n * 0.6 + grain(u, v) * 0.5) * 3.6);
        if (crack > 0) i--;
        if (rng() < 0.05) i++;
        c = SCORCH[clamp(i, 1, 4)];
      }
      p.set(x, y, c);
    }
  }
  // Ascheflocken
  for (let i = 0; i < 12; i++) p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), ASHES[rng() < 0.6 ? 0 : 1]);
  for (let i = 0; i < bones; i++) {
    const x = 2 + Math.floor(rng() * 26),
      y = 2 + Math.floor(rng() * 26);
    if (i % 3 === 0) {
      // Schädel von oben
      p.rect(x, y, 4, 4, BONE[3]);
      p.rect(x, y, 3, 3, BONE[4]);
      p.set(x + 1, y + 3, BONE[0]);
      p.set(x + 3, y + 3, BONE[0]);
      p.set(x + 4, y + 1, BONE[2]);
    } else {
      // Langknochen, schräg
      const dx = rng() < 0.5 ? 1 : -1,
        len = 4 + Math.floor(rng() * 4);
      for (let k = 0; k < len; k++) p.set(x + k * dx, y + (k >> 1), k === 0 || k === len - 1 ? BONE[5] : BONE[3]);
      p.set(x, y + 1, BONE[4]);
      p.set(x + (len - 1) * dx, y + ((len - 1) >> 1) - 1, BONE[4]);
    }
  }
  return p;
}

/** Obsidianplatten der Stufenpyramide; mit `glyph` ist ein Zeichen eingelassen, das schwach glimmt. */
function hellSlab(seed: number, glyph = false): Pix {
  const p = bricks(seed, OBSID, 16, 16, 0.1, 2);
  const rng = mulberry32(seed + 5);
  // der Glanz des Glases: kurze helle Schrammen
  for (let i = 0; i < 7; i++) {
    const x = Math.floor(rng() * 28),
      y = Math.floor(rng() * 30);
    for (let k = 0; k < 3; k++) p.set(x + k, y + k, OBSID[5]);
  }
  if (glyph) p.stamp(20, 4, RUNES[2], { X: HEAT[1] });
  return p;
}

/** Runenring um den Altar: eine Raute, in der die Glut steht. */
function hellRune(): Pix {
  const p = bricks(931, OBSID, 16, 16, 0.08, 0);
  const cx = 15.5,
    cy = 15.5;
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.abs(x - cx) + Math.abs(y - cy);
      if (d > 9.5 && d < 12.5) p.set(x, y, OBSID[0]);
      if (d > 10.2 && d < 11.8) p.set(x, y, HEAT[3]);
      if (d < 2.2) p.set(x, y, HEAT[5]);
      else if (d < 3.6) p.set(x, y, OBSID[0]);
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
    p.set(x, y, HEAT[2]);
  }
  return p;
}

/**
 * Stirn der Pyramidenstufen: Obsidianquader, durch die ein Band aus Glut läuft. Von einer Stufe
 * sieht man die obere Hälfte – das Band liegt dort, damit die Pyramide von weitem in Ringen glüht.
 */
function hellTier(): Pix {
  const p = bricks(933, OBSID, 16, 16, 0.08, 1);
  for (let half = 0; half < 2; half++) {
    const o = half * 16;
    for (let x = 0; x < TILE; x++) {
      p.set(x, o, OBSID[5]);
      p.set(x, o + 1, OBSID[x % 16 === 15 ? 1 : 4]);
      p.set(x, o + 5, OBSID[0]);
      p.set(x, o + 6, x % 8 === 7 ? OBSID[1] : HEAT[x % 8 === 3 ? 4 : 2]);
      p.set(x, o + 7, x % 8 === 7 ? OBSID[1] : HEAT[0]);
      p.set(x, o + 8, OBSID[0]);
      p.set(x, o + 15, OBSID[0]);
    }
    // Zeichen zwischen den Fugen
    for (let k = 0; k < 2; k++) p.stamp(4 + k * 16, o + 10, ['X.X.X', '.XXX.', 'X.X.X'], { X: HEAT[0] });
  }
  return p;
}

/** Klippe der Terrassen und Kanten im Fels: oben die Trittkante, darunter Gestein. */
function hellCliff(seed: number, veins: number): Pix {
  const p = hellRock(seed, veins);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, HELLR[5]);
    p.set(x, 1, HELLR[x % 8 === 7 ? 2 : 4]);
    p.set(x, 2, HELLR[x % 8 === 7 ? 1 : 3]);
    p.set(x, 3, HELLR[0]);
  }
  return p;
}

/** Stufen aus Obsidian. */
function hellStep(): Pix {
  const rng = mulberry32(937);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const lx = x & 7,
        ly = y & 7;
      let i = 3 + ((((x >> 3) * 5 + (y >> 3) * 3) % 3) === 0 ? 1 : 0);
      if (lx === 7 || ly === 7) i = 1;
      else if (lx === 0 || ly === 0) i++;
      else if (rng() < 0.12) i--;
      p.set(x, y, OBSID[clamp(i, 0, 5)]);
    }
  }
  return p;
}

/**
 * Obsidiannadel: 0 = glatte Facetten, 1 = mit einem Schlitz, hinter dem es glüht, 2 = die Spitze
 * mit ihrem Zackenkranz.
 */
function hellSpire(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(941 + kind);
  const prof = [1, 2, 4, 5, 3, 2, 3, 4, 2, 1, 2, 3, 5, 4, 2, 1];
  const warp = tileNoise(945 + kind, 2, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const sx = Math.floor(x + (warp(x / TILE, y / TILE) - 0.5) * 5 + TILE) % 16;
      let i = prof[sx];
      if (rng() < 0.05) i--;
      p.set(x, y, OBSID[clamp(i, 0, 5)]);
    }
  }
  if (kind === 1) {
    // Schlitz mit Glut: ein schmales, hohes Auge
    for (let y = 6; y < 26; y++) {
      const k = 1 - Math.abs(y - 15.5) / 10;
      const hw = k > 0.5 ? 2 : 1;
      p.rect(15 - hw, y, hw * 2 + 2, 1, OBSID[0]);
      p.rect(16 - hw, y, hw * 2, 1, k > 0.6 ? HEAT[4] : k > 0.25 ? HEAT[2] : HEAT[0]);
    }
    p.rect(15, 14, 2, 4, HEAT[6]);
  } else if (kind === 2) {
    for (let x = 0; x < TILE; x++) {
      const lx = x % 8;
      const tip = Math.abs(lx - 3.5);
      for (let y = 0; y < 12; y++) p.set(x, y, tip <= 0.5 + y * 0.3 ? OBSID[lx < 3 ? 5 : lx > 4 ? 2 : 4] : OBSID[0]);
      p.set(x, 12, OBSID[0]);
      p.set(x, 13, x % 4 === 3 ? OBSID[1] : HEAT[3]);
      p.set(x, 14, x % 4 === 3 ? OBSID[1] : HEAT[1]);
      p.set(x, 15, OBSID[0]);
    }
  }
  return p;
}

/** Feuerschale: ein Block aus Obsidian mit vergitterter Öffnung, hinter der die Kohlen glühen – bzw. ihre Oberseite. */
function hellBrazier(top: boolean): Pix {
  const p = bricks(951, OBSID, 16, 16, 0.08, 0);
  const coals = lava();
  if (top) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const d = Math.max(Math.abs(x - 15.5), Math.abs(y - 15.5));
        if (d > 13.5) p.set(x, y, IRON[d > 15 ? 1 : 4]);
        else if (d > 11.5) p.set(x, y, IRON[2]);
        else {
          const i = (y * TILE + x) * 4;
          p.d.set(coals.d.subarray(i, i + 4), i);
          // dunkle Kruste wird zu glühender Kohle
          if (p.d[i + 3] === 255) p.set(x, y, HEAT[(x * 7 + y * 3) % 3]);
        }
      }
    }
    return p;
  }
  for (let x = 0; x < TILE; x++) {
    // eiserner Rand der Schale
    p.set(x, 0, IRON[4]);
    p.set(x, 1, IRON[3]);
    p.set(x, 2, IRON[1]);
    p.set(x, 3, x % 4 === 1 ? IRON[4] : IRON[2]);
    p.set(x, 4, IRON[0]);
    p.set(x, 30, OBSID[4]);
    p.set(x, 31, OBSID[0]);
  }
  p.rect(7, 9, 18, 15, OBSID[0]);
  for (let y = 10; y < 23; y++) {
    for (let x = 8; x < 24; x++) {
      const i = (y * TILE + x) * 4;
      p.d.set(coals.d.subarray(i, i + 4), i);
      if (p.d[i + 3] === 255) p.set(x, y, HEAT[(x + y) % 2]);
    }
  }
  for (let x = 10; x < 24; x += 4) p.rect(x, 10, 1, 13, IRON[3]);
  p.rect(8, 16, 16, 1, IRON[2]);
  return p;
}

/**
 * Das Höllentor: eiserne Torflügel mit Nieten und Bändern – unter ihnen dringt Licht hervor.
 * `top`: der Sturz darüber, von dem Fangzähne herabhängen.
 */
function hellGate(top: boolean, upper = false): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 961 : upper ? 964 : 962);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const plank = x % 8;
      let i = plank === 0 ? 0 : plank === 1 ? 3 : plank === 7 ? 1 : 2;
      if (rng() < 0.07) i = Math.max(0, i - 1);
      p.set(x, y, IRON[i]);
    }
  }
  if (top) {
    const r = hellBrick(963);
    for (let y = 0; y < 16; y++) for (let x = 0; x < TILE; x++) p.d.set(r.d.subarray((y * TILE + x) * 4, (y * TILE + x) * 4 + 4), (y * TILE + x) * 4);
    for (let x = 0; x < TILE; x++) {
      p.set(x, 14, HEAT[x % 6 === 2 ? 3 : 1]);
      p.set(x, 15, SCORCH[0]);
      p.set(x, 16, SCORCH[5]);
      p.set(x, 17, SCORCH[3]);
      // Fangzähne
      const lx = x % 8;
      const len = 9 - Math.abs(lx - 3.5) * 2.3;
      for (let y = 18; y < 18 + len; y++) p.set(x, y, BONE[lx < 3 ? 4 : lx > 4 ? 2 : 3]);
    }
    return p;
  }
  // Bänder mit Nieten
  for (const y of [4, 15, 25]) {
    for (let x = 0; x < TILE; x++) {
      p.set(x, y, IRON[4]);
      p.set(x, y + 1, IRON[2]);
      p.set(x, y + 2, IRON[0]);
    }
    for (let x = 3; x < TILE; x += 8) p.set(x, y + 1, hex('#8a8aa6'));
  }
  if (upper) {
    // der obere Torflügel: ein großer gehörnter Schädel aus Eisen, in dessen Augen es glüht
    p.stamp(
      6,
      6,
      [
        'A..................A',
        'AA................AA',
        'AAB..............BAA',
        '.AAB............BAA.',
        '.AAABBBBBBBBBBBBAAA.',
        '..ABBCCCCCCCCCCBBA..',
        '..BCCCCCCCCCCCCCCB..',
        '..BCeeeCCCCCCeeeCB..',
        '..BCeEeeCCCCeeEeCB..',
        '..BCCeeeCCCCeeeCCB..',
        '..BCCCCCCmmCCCCCCB..',
        '...BCCCCmmmmCCCCB...',
        '...BCCCCCCCCCCCCB...',
        '....BCmCmCCmCmCB....',
        '....BCmCmCCmCmCB....',
        '.....BBBBBBBBBB.....',
      ],
      { A: IRON[5], B: IRON[4], C: IRON[3], e: HEAT[2], E: HEAT[5], m: IRON[0] },
    );
    return p;
  }
  // Beschlag: ein gehörnter Schädel
  p.stamp(11, 7, ['A........A', 'AA......AA', '.ABBBBBBA.', '.BeeBBeeB.', '.BBBCCBBB.', '..BmBBmB..', '...BBBB...'], { A: IRON[4], B: IRON[3], C: IRON[1], e: HEAT[2], m: IRON[0] });
  // unter dem Tor dringt es hervor
  for (let x = 0; x < TILE; x++) {
    p.set(x, 28, IRON[0]);
    p.set(x, 29, HEAT[0]);
    p.set(x, 30, HEAT[rng() < 0.4 ? 3 : 2]);
    p.set(x, 31, HEAT[rng() < 0.4 ? 5 : 4]);
  }
  return p;
}

/** Basaltsäulen im Glutsee: sechseckige Stängel von der Seite (unten leckt die Glut) bzw. von oben. */
function hellColumn(top: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(top ? 971 : 972);
  if (top) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        // Wabenmuster: versetzte Reihen
        const row = Math.floor(y / 8);
        const lx = (x + (row & 1 ? 5 : 0)) % 10,
          ly = y % 8;
        const edge = ly === 0 || lx === 0 || (ly === 7 && (lx < 2 || lx > 8));
        const i = 2 + ((row * 3 + Math.floor((x + (row & 1 ? 5 : 0)) / 10)) % 3);
        p.set(x, y, edge ? BASALT[0] : BASALT[clamp(i - (rng() < 0.1 ? 1 : 0), 1, 5)]);
      }
    }
    return p;
  }
  let x = 0;
  while (x < TILE) {
    const w = Math.min(TILE - x, 4 + Math.floor(rng() * 4));
    const sh = 2 + Math.floor(rng() * 3);
    const cut = Math.floor(rng() * 5);
    for (let i = 0; i < w; i++) {
      for (let y = 0; y < TILE; y++) {
        let c = BASALT[i === 0 ? 0 : i === 1 ? Math.min(5, sh + 1) : i === w - 1 ? sh - 1 : sh];
        if (y < cut) c = BASALT[0];
        else if (y === cut) c = BASALT[5];
        // am Fuß glüht der Stein
        if (y > 27 && i > 0) c = HEAT[y - 28 + (rng() < 0.3 ? 1 : 0)];
        p.set(x + i, y, c);
      }
    }
    x += w;
  }
  return p;
}

/** Brüstung und Bordstein der Terrassen: dunkle Quader mit heller Kante. */
function hellLow(): Pix {
  const p = bricks(981, OBSID, 16, 8, 0.1, 2);
  for (let x = 0; x < TILE; x++) {
    for (const o of [0, 16, 24]) {
      p.set(x, o, OBSID[5]);
      p.set(x, o + 1, OBSID[x % 16 === 15 ? 1 : 4]);
    }
  }
  return p;
}

// ---- Die Hölle
export function hoelleTiles(list: Pix[]): void {
  list[T.HELL_ROCK] = hellRock(901);
  list[T.HELL_ROCK2] = hellRock(905);
  list[T.HELL_VEIN] = hellRock(909, 2);
  list[T.HELL_FACES] = hellFaces(907);
  list[T.HELL_CROWN] = hellCrown(903);
  list[T.HELL_BRICK] = hellBrick(919);
  list[T.HELL_RELIEF] = hellRelief();
  list[T.HELL_CHAINS] = hellChains();
  list[T.HELL_CELL] = hellCell();
  list[T.HELL_FORGE] = hellForge();
  list[T.HELL_TRIM] = trim(HELLR, OBSID, HEAT[3], HEAT[5]);
  list[T.HELL_ROOF] = bigPillar(true, OBSID, HEAT[2], false);
  list[T.HELL_PILLAR] = hellPillar(false);
  list[T.HELL_PILLAR_TOP] = hellPillar(true);
  list[T.HELL_ASH] = scorched(921, 0.22);
  list[T.HELL_ASH2] = scorched(923, 0);
  list[T.HELL_ASH3] = scorched(925, 0.5);
  list[T.HELL_BONES] = scorched(927, 0, 7);
  list[T.HELL_BONES2] = scorched(929, 0.15, 4);
  list[T.HELL_SLAB] = hellSlab(935);
  list[T.HELL_SLAB2] = hellSlab(936, true);
  list[T.HELL_RUNE] = hellRune();
  list[T.HELL_PAVE] = floor(938, 9, HELLR, ASHES);
  list[T.HELL_PAVE2] = floor(939, 3, HELLR, ASHES);
  list[T.HELL_TIER] = hellTier();
  list[T.HELL_CLIFF] = hellCliff(943, 1);
  list[T.HELL_LEDGE] = hellCliff(947, 0);
  list[T.HELL_STEP] = hellStep();
  list[T.HELL_SPIRE] = hellSpire(0);
  list[T.HELL_SPIRE2] = hellSpire(1);
  list[T.HELL_SPIRE_TOP] = hellSpire(2);
  list[T.HELL_BRAZIER] = hellBrazier(false);
  list[T.HELL_BRAZIER_TOP] = hellBrazier(true);
  list[T.HELL_GATE] = hellGate(false);
  list[T.HELL_GATE_TOP] = hellGate(true);
  list[T.HELL_GATE2] = hellGate(false, true);
  list[T.HELL_COLUMN] = hellColumn(false);
  list[T.HELL_COLUMN_TOP] = hellColumn(true);
  list[T.HELL_LOW] = hellLow();
  list[T.HELL_SARC] = sarcSide(BASALT, HEAT[3], 983);
  list[T.HELL_SARCTOP] = sarcTop(BASALT, HEAT[4], 984);
}
