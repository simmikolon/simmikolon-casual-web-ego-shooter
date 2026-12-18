// Die Nebelklamm: Steintüren, Leuchtpilze, Tropfsteine, Grabmale, tote Bäume – die Kulisse der
// neunten Arena. Wie alle Grafiken entsteht auch das hier aus Code.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { mulberry32 } from '../core/util';

const OUT = hex('#06080b');
// nasser Fels der Klamm, Mauerstein, Moos, Gebein, Rinde, Eisen, Wachs
const ROCK = ramp('#0a0f12', '#151d21', '#222e33', '#33444a', '#4a5f64', '#688286');
const STONE = ramp('#15131c', '#262433', '#3b384d', '#555169', '#74708a', '#9a96ae');
const MOSS = ramp('#12301f', '#1f5230', '#3a8442', '#6cb85a');
const BONE = ramp('#1b1812', '#3b3528', '#625944', '#8d8266', '#b9ad8b', '#e0d7b8');
const BARK = ramp('#0b0907', '#1a1512', '#2b231d', '#40352b', '#5a4b3c', '#74634f');
const IRON = ramp('#0b0a0f', '#17161e', '#272631', '#3c3b49', '#59586e', '#7c7b92');
const WAX = ramp('#5a4a2c', '#8f7a48', '#c9b377', '#efe2b0');
const STEM = ramp('#1c2a30', '#33484e', '#587076', '#86a0a2', '#b9cfcc');
const LEAF = ramp('#0c2416', '#174024', '#256034', '#3c8a48', '#62b45e');
const FLAME = [emi('#d9801c'), emi('#ffb52e'), emi('#fff1c4')];
// Leuchtpilze: Türkis (Klamm), Gelbgrün (Pilzhof), Violett (Kristallgrotte)
const GLOW_T = [emi('#0e5f66'), emi('#1fc2b4'), emi('#6dffe6'), emi('#e2fff8')];
const GLOW_G = [emi('#2f5a10'), emi('#78c81e'), emi('#c4ff5a'), emi('#f4ffd0')];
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

// ---------------------------------------------------------------- Pilze

/** Obere Hälfte einer Ellipse, von oben links beleuchtet – ein Pilzhut. */
function dome(p: Pix, cx: number, cy: number, rx: number, ry: number, R: Col[]): void {
  for (let y = Math.floor(cy - ry); y <= cy; y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x + 0.5 - cx) / rx,
        ny = (y + 0.5 - cy) / ry;
      if (nx * nx + ny * ny > 1 || ny > 0) continue;
      const s = -nx * 0.45 - ny * 0.75;
      p.set(x, y, R[Math.max(0, Math.min(R.length - 1, Math.floor((s + 0.25) * R.length)))]);
    }
  }
}

/** Großer Leuchtpilz: fahler Stiel, dunkler Hut mit glühenden Tupfen und leuchtenden Lamellen; atmet in zwei Bildern. */
function pilz(frame: number, G: Col[], seed: number): Pix {
  const p = new Pix(28, 32);
  const rng = mulberry32(seed);
  const cap = ramp('#0f1c26', '#18303c', '#254a56', '#356a72', '#4f8e8e');
  // Stiel: unten breit, leicht gebogen
  for (let y = 12; y < 32; y++) {
    const t = (y - 12) / 19;
    const cx = 14 + Math.sin(t * 2.2) * 1.4;
    const r = 2 + t * 1.8;
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const k = (x + 0.5 - cx) / r;
      p.set(x, y, STEM[k < -0.5 ? 4 : k < 0.1 ? 3 : k < 0.6 ? 2 : 1]);
    }
  }
  // Manschette
  p.rect(11, 17, 6, 1, STEM[4]);
  p.rect(12, 18, 5, 1, STEM[1]);
  dome(p, 14, 13, 13, 11, cap);
  // Lamellen: ein leuchtender Saum unter dem Hut
  for (let x = 2; x < 26; x++) {
    const edge = Math.abs(x - 13.5) / 12.5;
    p.set(x, 13, G[frame ? 2 : 1]);
    if (edge < 0.8) p.set(x, 14, x % 2 ? G[1] : G[0]);
    if (edge < 0.5 && x % 3 === 0) p.set(x, 15, G[0]);
  }
  // Tupfen
  for (let k = 0; k < 9; k++) {
    const a = rng() * Math.PI,
      d = 0.25 + rng() * 0.62;
    const x = Math.round(14 - Math.cos(a) * d * 11),
      y = Math.round(13 - Math.sin(a) * d * 9.4) - 1;
    p.set(x, y, G[frame ? 3 : 2]);
    if (rng() < 0.6) p.set(x + 1, y, G[frame ? 2 : 1]);
    if (rng() < 0.4) p.set(x, y + 1, G[1]);
  }
  p.outline(OUT);
  return p;
}

/** Ein Büschel kleiner Leuchtpilze am Boden. */
function pilzBusch(frame: number, G: Col[], seed: number): Pix {
  const p = new Pix(22, 14);
  const rng = mulberry32(seed);
  for (const [cx, h, r] of [
    [4, 6, 3],
    [10, 10, 4],
    [16, 7, 3.4],
    [19, 4, 2],
    [7, 3, 1.8],
  ]) {
    const top = 13 - h;
    for (let y = top; y < 14; y++) p.set(cx, y, STEM[y === top ? 4 : 3]);
    if (r > 2.5) for (let y = top + 2; y < 14; y++) p.set(cx + 1, y, STEM[1]);
    dome(p, cx + 0.5, top + 1, r, r * 0.9, [G[0], G[1], G[1], G[frame ? 3 : 2]]);
    if (rng() < 0.7) p.set(cx, top - 1, G[3]);
  }
  p.outline(OUT);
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

// ---------------------------------------------------------------- Gräber

/** Grabmal: 0 = runder Stein, 1 = Kreuz, 2 = schiefer Stein, 3 = Obelisk. Moos am Fuß, bei manchen glimmt eine Inschrift. */
function grab(kind: number): Pix {
  const rng = mulberry32(800 + kind);
  const S = ramp('#12161a', '#222a2e', '#364146', '#4f5d61', '#6e7d7f', '#93a19f');
  let p: Pix;
  const fill = (x: number, y: number, lean = 0): void => {
    const X = x + Math.round(lean * (22 - y));
    let i = 3 + (rng() < 0.16 ? (rng() < 0.5 ? -1 : 1) : 0);
    if (!p.has(X - 1, y)) i = 5;
    p.set(X, y, S[i]);
  };
  if (kind === 1) {
    p = new Pix(14, 24);
    for (let y = 0; y < 24; y++) for (let x = 5; x < 9; x++) fill(x, y);
    for (let y = 5; y < 9; y++) for (let x = 0; x < 14; x++) fill(x, y);
    for (let y = 0; y < 24; y++) p.set(8, y, S[2]);
    for (let x = 0; x < 14; x++) p.set(x, 8, S[1]);
    p.rect(3, 21, 8, 3, S[2]);
    p.rect(3, 21, 8, 1, S[4]);
  } else if (kind === 3) {
    p = new Pix(12, 28);
    for (let y = 0; y < 28; y++) {
      const half = y < 4 ? y * 0.8 : 2.6 + (y - 4) * 0.07;
      for (let x = Math.ceil(6 - half); x < 6 + half; x++) fill(x, y);
    }
    for (let y = 4; y < 25; y++) p.set(7, y, S[2]);
    p.rect(1, 25, 10, 3, S[2]);
    p.rect(1, 25, 10, 1, S[4]);
    // Inschrift
    for (const y of [9, 12, 15]) p.set(5, y, emi('#3dffa6'));
    p.set(6, 12, emi('#3dffa6'));
  } else {
    p = new Pix(16, 20);
    const lean = kind === 2 ? 0.14 : 0;
    for (let y = 0; y < 20; y++) {
      const dy = Math.max(0, 6 - y);
      const half = Math.sqrt(Math.max(0, 36 - dy * dy)) * (kind === 2 ? 0.86 : 1);
      for (let x = Math.ceil(8 - half); x < 8 + half; x++) fill(x - (kind === 2 ? 2 : 0), y, lean);
    }
    // Inschrift: ein paar dunkle Zeilen, beim runden Stein glimmt ein Zeichen
    for (const y of [7, 10, 13]) for (let x = 5; x < 11; x++) if (rng() < 0.7) p.set(x - (kind === 2 ? 1 : 0), y, S[1]);
    if (kind === 0) {
      p.set(7, 4, emi('#3dffa6'));
      p.set(8, 4, emi('#3dffa6'));
      p.set(7, 5, emi('#d4ffe9'));
      p.set(8, 3, emi('#3dffa6'));
    }
  }
  // Moos und Flechten am Fuß
  for (let k = 0; k < 16; k++) {
    const x = Math.floor(rng() * p.w),
      y = p.h - 1 - Math.floor(rng() * rng() * 8);
    if (p.has(x, y)) p.set(x, y, MOSS[Math.floor(rng() * 3)]);
  }
  p.outline(OUT);
  return p;
}

/** Schädelhaufen. */
function schaedel(): Pix {
  const p = new Pix(22, 12);
  for (const [cx, cy, r] of [
    [5, 8, 3.6],
    [16, 8.5, 3.4],
    [10.5, 5, 4],
  ]) {
    p.ball(cx, cy, r, r * 0.92, BONE.slice(1), 0.5);
    p.set(cx - 1.6, cy - 0.4, BONE[0]);
    p.set(cx + 1, cy - 0.4, BONE[0]);
    p.set(cx - 0.4, cy + 1.2, BONE[1]);
    p.rect(Math.round(cx - 1.5), Math.round(cy + r - 1), 3, 1, BONE[2]);
  }
  // lose Knochen
  p.line(0, 11, 6, 10, BONE[4]);
  p.line(13, 11, 21, 11, BONE[3]);
  p.outline(OUT);
  return p;
}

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

// ---------------------------------------------------------------- Gewächs

/** Toter Baum: ein krummer Stamm mit kahlen Ästen. */
function baum(seed: number): Pix {
  const p = new Pix(44, 60);
  const rng = mulberry32(seed);
  const limb = (x: number, y: number, a: number, len: number, r: number, depth: number): void => {
    const ex = x + Math.cos(a) * len,
      ey = y + Math.sin(a) * len;
    p.capsule(x, y, ex, ey, r, Math.max(0.5, r * 0.62), BARK.slice(1), 0.3);
    if (depth <= 0 || r < 0.7) return;
    const n = depth > 2 ? 2 : rng() < 0.7 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const turn = (k === 0 ? -1 : 1) * (0.35 + rng() * 0.55);
      limb(ex, ey, a + turn, len * (0.62 + rng() * 0.2), r * 0.62, depth - 1);
    }
  };
  // Wurzelansatz
  p.capsule(22, 59, 16, 59, 2.4, 1, BARK.slice(1));
  p.capsule(22, 59, 29, 59, 2.4, 1, BARK.slice(1));
  limb(22, 59, -Math.PI / 2 + (rng() - 0.5) * 0.2, 19, 3.6, 4);
  // Astloch und Rindenrisse
  p.disc(21.5, 48, 1.6, 2.2, BARK[0]);
  for (let k = 0; k < 8; k++) p.set(20 + Math.floor(rng() * 5), 42 + Math.floor(rng() * 16), BARK[1]);
  p.outline(OUT);
  return p;
}

/** Ranken und Moosbärte, die von einem Sims hängen. */
function ranke(seed: number): Pix {
  const p = new Pix(18, 30);
  const rng = mulberry32(seed);
  for (let k = 0; k < 6; k++) {
    let x = 1 + k * 3 + Math.floor(rng() * 2);
    const len = 8 + Math.floor(rng() * 21);
    for (let y = 0; y < len; y++) {
      p.set(x, y, LEAF[y < 2 ? 3 : 2 - (rng() < 0.3 ? 1 : 0)]);
      if (rng() < 0.35) p.set(x + (rng() < 0.5 ? -1 : 1), y, LEAF[rng() < 0.4 ? 4 : 3]);
      if (rng() < 0.22) x += rng() < 0.5 ? -1 : 1;
      x = Math.max(1, Math.min(16, x));
    }
  }
  p.rect(0, 0, 18, 2, MOSS[1]);
  for (let x = 0; x < 18; x++) if (rng() < 0.5) p.set(x, 0, MOSS[3]);
  p.outline(OUT);
  return p;
}

/** Schilf am Ufer. */
function schilf(seed: number): Pix {
  const p = new Pix(18, 26);
  const rng = mulberry32(seed);
  for (let k = 0; k < 9; k++) {
    const x0 = 2 + rng() * 14;
    const h = 10 + rng() * 15;
    const bend = (rng() - 0.5) * 6;
    for (let t = 0; t < h; t++) {
      const x = x0 + bend * (t / h) ** 2;
      p.set(x, 25 - t, LEAF[t > h - 3 ? 4 : 2 + (k & 1)]);
    }
    // Kolben
    if (k % 3 === 0) {
      const x = Math.floor(x0 + bend);
      p.rect(x, 25 - Math.floor(h) - 1, 1, 4, BARK[3]);
      p.set(x, 25 - Math.floor(h) - 2, BARK[5]);
    }
  }
  p.outline(OUT);
  return p;
}

/** Farnwedel am Boden. */
function farn(seed: number): Pix {
  const p = new Pix(24, 14);
  const rng = mulberry32(seed);
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI * (0.12 + (k / 6) * 0.76);
    const len = 8 + rng() * 5;
    for (let t = 1; t < len; t++) {
      const x = 12 + Math.cos(a) * t,
        y = 13 + Math.sin(a) * t * 0.9 + (t / len) ** 2 * 3;
      p.set(x, y, LEAF[2 + (k & 1)]);
      // Fiedern
      if (t % 2 === 0) {
        p.set(x + Math.sin(a), y - Math.cos(a), LEAF[4]);
        p.set(x - Math.sin(a), y + Math.cos(a), LEAF[1]);
      }
    }
  }
  p.outline(OUT);
  return p;
}

/** Seerosenblatt, liegt flach auf dem Wasser; manche tragen eine Blüte. */
function seerose(bloom: boolean): Pix {
  const p = new Pix(16, 16);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = x + 0.5 - 8,
        dy = y + 0.5 - 8;
      const d = Math.hypot(dx, dy);
      if (d > 7) continue;
      // die Kerbe
      if (dx > 0 && Math.abs(dy) < dx * 0.32) continue;
      p.set(x, y, LEAF[d > 6 ? 1 : (x + y) % 5 === 0 ? 2 : 3]);
    }
  }
  if (bloom) {
    p.disc(6.5, 7.5, 2.6, 2.6, hex('#d8c8e8'));
    p.disc(6.5, 7.5, 1.4, 1.4, hex('#f6f0ff'));
    p.set(6, 7, emi('#ffd75a'));
  }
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

/** Wächterfigur: eine verhüllte Gestalt aus Stein auf einem Sockel; in der Kapuze glimmen zwei Augen. */
function statue(): Pix {
  const p = new Pix(22, 48);
  const S = STONE;
  // Sockel
  p.rect(2, 42, 18, 6, S[2]);
  p.rect(2, 42, 18, 1, S[4]);
  p.rect(1, 46, 20, 2, S[1]);
  // Gewand: fällt in Falten
  for (let y = 12; y < 42; y++) {
    const half = 4 + (y - 12) * 0.13 + (y > 36 ? (y - 36) * 0.3 : 0);
    for (let x = Math.ceil(11 - half); x < 11 + half; x++) {
      const k = (x - 11) / half;
      let i = k < -0.5 ? 4 : k < 0.2 ? 3 : 2;
      if ((x + Math.floor(y / 9)) % 3 === 0 && y > 20) i--;
      p.set(x, y, S[i]);
    }
  }
  // Kapuze und Schultern
  p.ball(11, 9, 5.5, 6, S.slice(1), 0.4);
  p.ball(11, 15, 7, 3.4, S.slice(1), 0.4);
  // das Gesicht liegt im Schatten
  p.disc(11, 10, 3, 3.6, S[0]);
  p.set(9, 9, emi('#6dffe6'));
  p.set(12, 9, emi('#6dffe6'));
  // gefaltete Hände
  p.rect(9, 23, 5, 3, S[4]);
  p.rect(9, 25, 5, 1, S[2]);
  for (let k = 0; k < 14; k++) {
    const rng = mulberry32(900 + k)();
    p.set(3 + Math.floor(rng * 16), 44 + (k % 4), MOSS[k % 3]);
  }
  p.outline(OUT);
  return p;
}

export function klammSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  s.door = door();
  s.doorrune = doorRune();
  for (let f = 0; f < 2; f++) {
    s['klpilz' + f] = pilz(f, GLOW_T, 61);
    s['klpilzg' + f] = pilz(f, GLOW_G, 62);
    s['klpilzv' + f] = pilz(f, GLOW_V, 63);
    s['klbusch' + f] = pilzBusch(f, GLOW_T, 64);
    s['klbuschg' + f] = pilzBusch(f, GLOW_G, 65);
    s['klkerzen' + f] = kerzen(f);
    s['klkristall' + f] = kristall(f);
  }
  s.kltropf0 = tropf(10, 22, false, 1);
  s.kltropf1 = tropf(14, 30, false, 2);
  s.kltropf2 = tropf(8, 14, false, 3);
  s.klstalag0 = tropf(12, 18, true, 4);
  s.klstalag1 = tropf(16, 28, true, 5);
  for (let k = 0; k < 4; k++) s['klgrab' + k] = grab(k);
  s.klschaedel = schaedel();
  s.klbaum0 = baum(31);
  s.klbaum1 = baum(47);
  s.klranke0 = ranke(11);
  s.klranke1 = ranke(12);
  s.klschilf = schilf(21);
  s.klfarn = farn(22);
  s.klseerose0 = seerose(false);
  s.klseerose1 = seerose(true);
  s.klstatue = statue();
  return s;
}
