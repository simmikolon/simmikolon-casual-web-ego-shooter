// Die Steintüren der Nebelklamm. Bäume, Pilze, Ranken, Grabmale und die Wächter zeichnet deko/klamm.ts, Tropfsteine und Kristalle
// deko/klamm-stein.ts, Kerzen deko/kerzen.ts.
// Wie alle Grafiken entsteht auch das hier aus Code.
import { Pix, ramp, emi, hex } from '../gfx/pix';
import { mulberry32 } from '../core/util';

const OUT = hex('#06080b');
// Mauerstein, Moos, Eisen
const STONE = ramp('#15131c', '#262433', '#3b384d', '#555169', '#74708a', '#9a96ae');
const MOSS = ramp('#12301f', '#1f5230', '#3a8442', '#6cb85a');
const IRON = ramp('#0b0a0f', '#17161e', '#272631', '#3c3b49', '#59586e', '#7c7b92');

// ---------------------------------------------------------------- Steintür

/**
 * Türflügel, eine Zelle breit und zwei hoch: eine Steinplatte mit Eisenbändern. Die Kante bei x = 31
 * ist die Fuge zur anderen Hälfte – dort sitzt die halbe Mulde, in der die Rune glüht (das Spiel
 * spiegelt den zweiten Flügel und legt die Rune darüber).
 */
function door(): Pix {
  const p = new Pix(32, 64);
  const rng = mulberry32(4711);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 32; x++) {
      // drei senkrechte Platten mit Fase
      const lx = x % 11;
      let i = 3;
      if (x < 31 && (lx === 10 || x === 0)) i = 1;
      else if (lx === 0 || lx === 1) i = 4;
      else if (lx === 9) i = 2;
      if (rng() < 0.12) i += rng() < 0.5 ? -1 : 1;
      // nach unten dunkler: dort sammeln sich Schmutz und Feuchte
      if (y > 52 && rng() < (y - 52) / 16) i--;
      p.set(x, y, STONE[Math.max(0, Math.min(5, i))]);
    }
  }
  // Rahmen oben und unten
  for (let x = 0; x < 32; x++) {
    p.set(x, 0, STONE[5]);
    p.set(x, 1, STONE[4]);
    p.set(x, 2, STONE[1]);
    p.set(x, 62, STONE[1]);
    p.set(x, 63, STONE[0]);
  }
  // Eisenbänder mit Nieten
  for (const y0 of [9, 50]) {
    for (let x = 0; x < 32; x++) {
      p.set(x, y0, IRON[5]);
      p.set(x, y0 + 1, IRON[3]);
      p.set(x, y0 + 2, IRON[3]);
      p.set(x, y0 + 3, IRON[1]);
      p.set(x, y0 + 4, STONE[0]);
      if (rng() < 0.1) p.set(x, y0 + 1, hex('#5a3524'));
    }
    for (const x of [4, 15, 26]) {
      p.set(x, y0 + 1, IRON[5]);
      p.set(x + 1, y0 + 1, IRON[4]);
      p.set(x, y0 + 2, IRON[4]);
      p.set(x + 1, y0 + 2, IRON[1]);
    }
  }
  // die halbe Mulde an der Fuge: ein vertieftes Rund mit hellem Rand
  for (let y = 18; y < 46; y++) {
    for (let x = 16; x < 32; x++) {
      const d = Math.hypot(x + 0.5 - 32, y + 0.5 - 31.5);
      if (d > 12.4) continue;
      if (d > 11.2) p.set(x, y, y < 31 ? STONE[0] : STONE[5]);
      else if (d > 10) p.set(x, y, STONE[1]);
      else p.set(x, y, STONE[rng() < 0.2 ? 1 : 0]);
    }
  }
  // Risse
  for (let c = 0; c < 3; c++) {
    let x = 3 + Math.floor(rng() * 12),
      y = 14 + Math.floor(rng() * 30);
    const n = 5 + Math.floor(rng() * 9);
    for (let k = 0; k < n; k++) {
      p.set(x, y, STONE[0]);
      y++;
      if (rng() < 0.45) x += rng() < 0.5 ? -1 : 1;
    }
  }
  // Moos am Fuß
  for (let k = 0; k < 22; k++) {
    const x = Math.floor(rng() * 32),
      y = 63 - Math.floor(rng() * rng() * 9);
    p.set(x, y, MOSS[Math.floor(rng() * 3)]);
  }
  return p;
}

/** Rune auf der Tür: weiß – das Spiel färbt sie und lässt sie glühen. Spiegelsymmetrisch, sie liegt auf der Fuge. */
function doorRune(): Pix {
  const p = new Pix(16, 16);
  const W = emi('#ffffff');
  p.stamp(0, 0, ['.......XX.......', '......XXXX......', '.....XX..XX.....', '....XX....XX....', '...XX..XX..XX...', '..XX..XXXX..XX..', '.XX...XXXX...XX.', '..XX...XX...XX..', '...XX..XX..XX...', '....XX.XX.XX....', '.....XXXXXX.....', '......XXXX......', '.......XX.......', '..XX...XX...XX..', '...XXXXXXXXXX...', '.......XX.......'], { X: W });
  return p;
}

export function klammSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  s.door = door();
  s.doorrune = doorRune();
  return s;
}
