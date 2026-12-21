// Kacheln des Beinhauses: Schädelwände, Gebein, Bögen.
import { Pix, ramp, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { BONE, CRYPT, GHOST, GHOST_HI, IRON, bricks, floor, pillar, runeFloor, sarcSide, sarcTop, vault } from './common';
import { T, TILE } from './ids';

const FLAG = ramp('#0b1113', '#141e21', '#1f2d31', '#2e4045', '#41585c', '#5a7478');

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

// ---- Beinhaus
export function beinhausTiles(list: Pix[]): void {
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
}
