// Kacheln des Beinhauses: Boden, Mauern, Bögen. Die Schädelwände und der Schädel im Sturz sind doppelt so fein: fein/gebein.ts.
import { Pix, ramp, type Col } from '../../gfx/pix';
import { BONE, CRYPT, GHOST, IRON, bricks, floor, pillar, runeFloor, sarcSide, sarcTop, vault } from './common';
import { T, TILE } from './ids';

const FLAG = ramp('#0b1113', '#141e21', '#1f2d31', '#2e4045', '#41585c', '#5a7478');

// ---------------------------------------------------------------- Beinhaus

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

/** Der Stein des Sturzes über einem Fallgitter, zwei Zellen breit: oben Quader, unten das Band für den Fries. Gebein und Schädel setzt fein/gebein.ts davor. */
export function archStein(): Pix {
  const W = TILE * 2;
  const p = new Pix(W, TILE);
  const top = bricks(451, CRYPT, 32, 16, 0.08, 2);
  p.blit(top, 0, 0);
  p.blit(top, TILE, 0);
  for (let x = 0; x < W; x++) {
    // Fries: Wulst, vertieftes Band, Wulst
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
  return p;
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
  list[T.OSS_STONE] = bricks(414, CRYPT, 32, 16, 0.08, 3);
  list[T.OSS_FLOOR] = floor(421, 0, FLAG, chips);
  list[T.OSS_FLOOR2] = floor(422, 5, FLAG, chips);
  list[T.OSS_FLOOR3] = floor(423, 12, FLAG, chips);
  list[T.OSS_RUNE] = runeFloor(floor(431, 0, FLAG, chips), FLAG);
  list[T.OSS_VAULT] = vault(CRYPT, BONE, 58);
  list[T.OSS_JAMB] = jamb();
  list[T.OSS_PILLAR] = pillar(false, BONE);
  list[T.OSS_PILLAR_TOP] = pillar(true, BONE);
  list[T.OSS_BOX] = sarcSide(CRYPT, GHOST, 471);
  list[T.OSS_BOXTOP] = sarcTop(CRYPT, GHOST, 472);
  list[T.OSS_SILL_H] = sill(true);
  list[T.OSS_SILL_V] = sill(false);
}
