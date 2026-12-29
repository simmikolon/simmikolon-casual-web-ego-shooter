// Die Nebelklamm: Steintüren, Tropfsteine, Kerzen und Kristalle. Bäume, Pilze, Ranken, Grabmale und die Wächter zeichnet deko/klamm.ts.
// Wie alle Grafiken entsteht auch das hier aus Code.
import { Pix, ramp, emi, hex } from '../gfx/pix';
import { mulberry32 } from '../core/util';

const OUT = hex('#06080b');
// nasser Fels der Klamm, Mauerstein, Moos, Eisen, Wachs
const ROCK = ramp('#0a0f12', '#151d21', '#222e33', '#33444a', '#4a5f64', '#688286');
const STONE = ramp('#15131c', '#262433', '#3b384d', '#555169', '#74708a', '#9a96ae');
const MOSS = ramp('#12301f', '#1f5230', '#3a8442', '#6cb85a');
const IRON = ramp('#0b0a0f', '#17161e', '#272631', '#3c3b49', '#59586e', '#7c7b92');
const WAX = ramp('#5a4a2c', '#8f7a48', '#c9b377', '#efe2b0');
const FLAME = [emi('#d9801c'), emi('#ffb52e'), emi('#fff1c4')];
// Leuchtpilze: Türkis (Klamm), Gelbgrün (Pilzhof), Violett (Kristallgrotte)
const GLOW_V = [emi('#4a2496'), emi('#9a56f6'), emi('#d2a6ff'), emi('#f4e6ff')];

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

// ---------------------------------------------------------------- Fels

/** Tropfstein: hängt von der Decke (`up` = false) oder wächst aus dem Boden. An der Spitze glänzt ein Tropfen. */
function tropf(w: number, h: number, up: boolean, seed: number): Pix {
  const p = new Pix(w, h);
  const rng = mulberry32(seed);
  for (let y = 0; y < h; y++) {
    // t = 0 am Ansatz, 1 an der Spitze
    const t = up ? 1 - y / (h - 1) : y / (h - 1);
    const r = (w / 2 - 0.5) * (1 - t) ** 0.8 + 0.4;
    const cx = w / 2 + Math.sin(t * 3 + seed) * 0.8 * t;
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const k = (x + 0.5 - cx) / Math.max(0.5, r);
      let i = k < -0.45 ? 4 : k < 0.15 ? 3 : k < 0.6 ? 2 : 1;
      // Sinterringe
      if (Math.floor(t * 7 + rng() * 0.4) % 2 === 0) i--;
      if (rng() < 0.1) i++;
      p.set(x, y, ROCK[Math.max(1, Math.min(5, i))]);
    }
  }
  const tip = up ? 0 : h - 1;
  p.set(Math.floor(w / 2), tip, hex('#bfe8ea'));
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Kerzen und Kristall

/** Kerzen auf einem Wachsstock: drei Flammen, die in zwei Bildern flackern. */
function kerzen(frame: number): Pix {
  const p = new Pix(16, 16);
  for (const [x, h, k] of [
    [3, 6, 0],
    [8, 9, 1],
    [12, 5, 2],
  ]) {
    const top = 15 - h;
    for (let y = top; y < 16; y++) {
      p.set(x, y, WAX[3]);
      p.set(x + 1, y, WAX[2]);
      p.set(x + 2, y, WAX[1]);
    }
    // Wachsnasen
    p.set(x, top + 2, WAX[3]);
    p.set(x - 1, top + 3, WAX[2]);
    const f = (frame + k) & 1;
    p.set(x + 1, top - 1, FLAME[1]);
    p.set(x + 1, top - 2, FLAME[2]);
    p.set(x + 1, top - 3, FLAME[f ? 1 : 0]);
    if (f) p.set(x + 2, top - 2, FLAME[0]);
    else p.set(x, top - 2, FLAME[0]);
  }
  p.rect(1, 15, 14, 1, WAX[1]);
  p.outline(OUT);
  return p;
}

/** Kristallstock: violette Spitzen, die von innen leuchten. */
function kristall(frame: number): Pix {
  const p = new Pix(20, 22);
  const spike = (bx: number, tx: number, ty: number, w: number): void => {
    for (let y = ty; y < 22; y++) {
      const t = (y - ty) / (21 - ty);
      const cx = tx + (bx - tx) * t;
      const half = 0.4 + w * Math.min(1, t * 2.2);
      for (let x = Math.floor(cx - half); x <= cx + half; x++) {
        const k = (x + 0.5 - cx) / Math.max(0.6, half);
        p.set(x, y, k < -0.3 ? GLOW_V[frame ? 3 : 2] : k < 0.35 ? GLOW_V[1] : GLOW_V[0]);
      }
    }
  };
  spike(5, 3, 8, 2.2);
  spike(15, 17, 6, 2);
  spike(10, 10, 0, 3);
  p.rect(1, 20, 18, 2, ROCK[2]);
  p.rect(1, 20, 18, 1, ROCK[4]);
  p.outline(OUT);
  return p;
}

export function klammSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  s.door = door();
  s.doorrune = doorRune();
  for (let f = 0; f < 2; f++) {
    s['klkerzen' + f] = kerzen(f);
    s['klkristall' + f] = kristall(f);
  }
  s.kltropf0 = tropf(10, 22, false, 1);
  s.kltropf1 = tropf(14, 30, false, 2);
  s.kltropf2 = tropf(8, 14, false, 3);
  s.klstalag0 = tropf(12, 18, true, 4);
  s.klstalag1 = tropf(16, 28, true, 5);
  return s;
}
