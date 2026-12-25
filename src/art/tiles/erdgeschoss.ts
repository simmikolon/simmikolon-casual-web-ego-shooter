// Kacheln des Erdgeschosses (Turmsturm, Etage 0): schwarzer Marmor mit goldenen Adern, Messing, Onyx und Rosenholz – die
// Eingangshalle eines Hochhauses, wie man sie um 1930 baute und nie wieder. Dazu der Wintergarten, das Automatenrestaurant
// in Jade und Chrom, der Blumenladen, die Wachzentrale und die nasse Straße davor.
//
// Die Wände der Halle sind bis zu sieben Kacheln hoch; jede Höhe hat ihre eigene (siehe strata() in game/tower/halle.ts).
// Möbel sind einen halben Schritt hoch: von ihrer Seite sieht man die untere Hälfte der Kachel.
import { Pix, ramp, emi, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { tileNoise } from './common';
import { T, TILE } from './ids';
import { INK, STEEL, bevel, write } from './turm';

// ---------------------------------------------------------------- Farben

/** Schwarzer Marmor, dunkelgrüner Marmor, Onyx (honigfarben), Messing */
export const NERO = ramp('#07080c', '#0e1016', '#161922', '#20242f', '#2d323f', '#3f4555');
export const VERDE = ramp('#06100e', '#0b1c18', '#112a24', '#1a3b33', '#275146', '#3a6a5c');
export const ONYX = ramp('#2c190c', '#4a2c14', '#6b431f', '#8d5f2f', '#ae8045', '#caa165', '#e2c68f');
export const GOLD = ramp('#2e1c06', '#5a3a0e', '#8a5e18', '#b98828', '#dcb04a', '#f6dc8c');
export const IVORY = ramp('#4b4333', '#74694f', '#9b8e6d', '#bdb08d', '#d6cbab', '#ebe3ca');
export const ROSEW = ramp('#16080a', '#280f0f', '#3d1815', '#54241d', '#6e3428', '#8a4936');
export const BURL = ramp('#24130a', '#3e2210', '#5c3518', '#7a4a22', '#986333', '#b58049');
export const JADE = ramp('#0c2b28', '#164440', '#256159', '#3d8277', '#63a596', '#95c8b8');
export const CREAM = ramp('#574c3a', '#7f7258', '#a69978', '#c5ba98', '#ddd4b6', '#eee8d2');
export const CHROME = ramp('#14181d', '#2a3138', '#48525c', '#6d7984', '#98a4ae', '#c6cfd6', '#eef3f6');
export const OX = ramp('#1a0609', '#2f0a10', '#4a1119', '#691b25', '#8b2a34', '#ad4148');
export const LEAF = ramp('#07180d', '#0e2a15', '#17401f', '#225a2a', '#317838', '#4e9c4c', '#7dc268');
export const SOIL = ramp('#110b07', '#1e140c', '#2d1f13', '#3e2c1b');
const BRICK = ramp('#1a0e0d', '#2b1714', '#3f221c', '#553026', '#6b4032');
const ASPH = ramp('#0a0c11', '#11141b', '#191d26', '#232833', '#303643');
export const STONE = ramp('#1c1f26', '#2b2f38', '#3b404b', '#4e5461', '#646b79', '#7f8795');
export const NAVY = ramp('#060a18', '#0b1228', '#121c3b', '#1c2a52', '#2a3d6e');
const TAXI = ramp('#5a3a04', '#916209', '#c98c10', '#efb51e', '#ffd75a');
export const BLOOMS = [ramp('#6b1030', '#b01f4e', '#e8487a', '#ff9ab8'), ramp('#5a1a6a', '#8d36a6', '#c06be0', '#e9b4ff'), ramp('#8a4a08', '#d27c14', '#ffb02e', '#ffe08a'), ramp('#8a8272', '#c9c0ab', '#efe9d8', '#ffffff'), ramp('#7a0f12', '#b81c1e', '#e8403a', '#ff8a70')];
/** Was von selbst leuchtet: Lampen hinter Alabaster, die Nacht im Fenster, Neon, Bildschirme */
export const GLOW = ['#8a5a1c', '#d99a3a', '#ffd27a', '#fff2c8'].map((c) => emi(c));
export const DUSK = ['#050a20', '#0a1434', '#12214c', '#1c3168', '#2a4688'].map((c) => emi(c));
export const TEALG = ['#0a4a52', '#14828a', '#3fd2d0', '#c4fff4'].map((c) => emi(c));
export const ROSEG = ['#5a1038', '#b02462', '#ff5a96', '#ffc8dc'].map((c) => emi(c));
export const CRTB = ['#04161e', '#0a3444', '#1f7f94', '#8ff0ff'].map((c) => emi(c));

export const pick = (R: Col[], i: number): Col => R[Math.max(0, Math.min(R.length - 1, Math.round(i)))];

// ---------------------------------------------------------------- Bausteine

/** Marmor: wolkiger Grund und Adern, die quer durch die Platte laufen – mit einem goldenen Kern, wo sie dick sind */
export function marble(p: Pix, R: Col[], base: number, seed: number, vein: Col[], veins = 2, x0 = 0, y0 = 0, w = TILE, h = TILE): void {
  const rng = mulberry32(seed);
  const n = tileNoise(seed, 3, 3);
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const m = n((x + 0.5) / TILE, (y + 0.5) / TILE);
      p.set(x, y, pick(R, base + (m > 0.66 ? 1 : m < 0.3 ? -1 : 0) + (rng() < 0.05 ? 1 : 0)));
    }
  }
  for (let k = 0; k < veins; k++) {
    let x = rng() * TILE,
      y = rng() * TILE;
    let a = 0.5 + rng() * 0.8 + (rng() < 0.5 ? 1.6 : 0);
    const len = 26 + rng() * 26;
    for (let i = 0; i < len; i++) {
      a += (rng() - 0.5) * 0.7;
      x += Math.cos(a);
      y += Math.sin(a) * 0.8;
      const px = ((Math.floor(x) % TILE) + TILE) % TILE,
        py = ((Math.floor(y) % TILE) + TILE) % TILE;
      if (px < x0 || py < y0 || px >= x0 + w || py >= y0 + h) continue;
      const t = i / len;
      p.set(px, py, pick(vein, t > 0.3 && t < 0.62 && rng() < 0.55 ? 2 : rng() < 0.4 ? 0 : 1));
    }
  }
}
export const VEIN = [GOLD[0], GOLD[1], GOLD[3]];
export const VEINL = [ONYX[3], ONYX[4], ONYX[6]];
export const VEING = [VERDE[3], VERDE[4], GOLD[3]];

/** Messingleiste, waagerecht bzw. senkrecht: oben Licht, unten Schatten */
export function bar(p: Pix, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, GOLD[3]);
  if (w >= h) {
    p.rect(x, y, w, 1, GOLD[5]);
    if (h > 2) p.rect(x, y + h - 1, w, 1, GOLD[1]);
  } else {
    p.rect(x, y, 1, h, GOLD[5]);
    if (w > 2) p.rect(x + w - 1, y, 1, h, GOLD[1]);
  }
}

/** Fächer aus Strahlen, nach oben offen: das Leitmotiv des Hauses */
export function fan(p: Pix, cx: number, cy: number, r: number, n: number, A: Col[], B: Col[], core = 0.24): void {
  for (let y = Math.floor(cy - r); y <= cy; y++) {
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = x + 0.5 - cx,
        dy = cy - y - 0.5;
      const d = Math.hypot(dx, dy) / r;
      if (d > 1 || dy < 0) continue;
      const a = (Math.atan2(dy, dx) / Math.PI) * n;
      const e = a - Math.floor(a);
      const R = Math.floor(a) & 1 ? A : B;
      p.set(x, y, d < core ? pick(A, 4) : e < 0.16 ? pick(R, 1) : pick(R, d > 0.86 ? 3 : 2));
    }
  }
}

/** Maserung: Holz, gestreckt entlang einer Richtung */
export function wood(p: Pix, R: Col[], base: number, seed: number, x0 = 0, y0 = 0, w = TILE, h = TILE, upright = true): void {
  const rng = mulberry32(seed);
  for (let a = 0; a < (upright ? w : h); a++) {
    let c = base;
    for (let b = 0; b < (upright ? h : w); b++) {
      if (rng() < 0.14) c = base - 1 + Math.floor(rng() * 3);
      p.set(x0 + (upright ? a : b), y0 + (upright ? b : a), pick(R, c));
    }
  }
}

/** Wurzelholz: Augen und Wirbel, in der Mitte gespiegelt wie ein aufgeschlagenes Furnier */
export function burl(p: Pix, base: number, seed: number, x0 = 0, y0 = 0, w = TILE, h = TILE): void {
  const n = tileNoise(seed, 4, 4);
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const mx = Math.abs(x - (x0 + w / 2 - 0.5));
      const v = Math.sin(n(mx / TILE, y / TILE) * 21 + mx * 0.3);
      p.set(x, y, pick(BURL, base + (v > 0.6 ? 1 : v < -0.55 ? -1 : 0)));
    }
  }
}

export function speckle(p: Pix, R: Col[], base: number, seed: number, amount = 0.1, x0 = 0, y0 = 0, w = TILE, h = TILE): void {
  const rng = mulberry32(seed);
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const r = rng();
      p.set(x, y, pick(R, base + (r < amount ? -1 : r > 1 - amount * 0.6 ? 1 : 0)));
    }
  }
}

/** Laub: Büschel aus Blättchen, unten dunkel */
export function foliage(p: Pix, seed: number, y0: number, y1: number, count: number, blooms: Col[][] = [], flower = 0): void {
  const rng = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const x = Math.floor(rng() * TILE),
      y = y0 + Math.floor(rng() * (y1 - y0));
    const c = 1 + Math.floor(rng() * 4) + (y < y0 + (y1 - y0) * 0.35 ? 1 : 0);
    const s = rng() < 0.5 ? 1 : -1;
    for (let k = 0; k < 3; k++) p.set((x + k * s + TILE) % TILE, y + (k === 2 ? 1 : 0), pick(LEAF, c + (k === 0 ? 1 : 0)));
  }
  for (let i = 0; i < flower; i++) {
    const x = Math.floor(rng() * TILE),
      y = y0 + Math.floor(rng() * (y1 - y0));
    const B = blooms[Math.floor(rng() * blooms.length)];
    p.set(x, y, B[2]);
    p.set((x + 1) % TILE, y, B[1]);
    p.set(x, y - 1, B[3]);
    p.set((x + TILE - 1) % TILE, y, B[1]);
    p.set(x, y + 1, B[0]);
  }
}

/** Halbe Kachel für ein niedriges Möbel: der obere Teil bleibt schwarz, er ist nie zu sehen */
export const furn = (paint: (p: Pix) => void): Pix => {
  const p = new Pix(TILE, TILE);
  p.rect(0, 0, TILE, TILE, INK);
  paint(p);
  p.rect(0, 31, TILE, 1, INK);
  return p;
};
export const full = (paint: (p: Pix) => void): Pix => {
  const p = new Pix(TILE, TILE);
  paint(p);
  return p;
};

// ---------------------------------------------------------------- Große Halle: Wände

/** Sockel: Platte in Messing gefasst. grille: mit einem Heizgitter aus Schuppen. */
const dado = (grille: boolean): Pix =>
  full((p) => {
    marble(p, VERDE, 2, grille ? 9002 : 9001, VEING, 2);
    bar(p, 0, 0, TILE, 2);
    p.rect(0, 2, TILE, 1, NERO[0]);
    p.rect(2, 5, 28, 18, VERDE[1]);
    marble(p, NERO, 2, 9003, VEIN, 1, 3, 6, 26, 16);
    bevel(p, 2, 5, 28, 18, GOLD[4], GOLD[1]);
    if (grille) {
      p.rect(4, 7, 24, 14, NERO[0]);
      for (let y = 7; y < 21; y += 4) {
        for (let x = 4; x < 28; x += 6) {
          const o = (y & 4) >> 1;
          for (let k = 0; k < 6; k++) p.set(4 + ((x - 4 + o + k) % 24), y + [3, 1, 0, 0, 1, 3][k], GOLD[k < 3 ? 4 : 2]);
        }
      }
    }
    p.rect(0, 25, TILE, 6, NERO[1]);
    p.rect(0, 25, TILE, 1, GOLD[3]);
    p.rect(0, 28, TILE, 1, NERO[3]);
    p.rect(0, 31, TILE, 1, INK);
  });

/** Wandplatten: schwarzer Marmor, dazwischen dünne Stäbe aus Messing */
const nero = (upper: boolean): Pix =>
  full((p) => {
    marble(p, NERO, 2, upper ? 9012 : 9011, VEIN, upper ? 2 : 3);
    for (const x of [0, 16]) {
      p.rect(x, 0, 1, TILE, NERO[0]);
      p.rect(x + 1, 0, 1, TILE, GOLD[x ? 1 : 3]);
      p.rect(x + 2, 0, 1, TILE, NERO[4]);
    }
    if (!upper) {
      p.rect(0, 31, TILE, 1, NERO[4]);
      p.rect(0, 0, TILE, 1, NERO[0]);
    }
  });

/** Wandleuchte: ein Fächer aus Alabaster in einer Fassung aus gestuftem Messing */
const sconce = (lift: boolean): Pix => {
  const p = lift ? liftWall(1) : nero(false);
  for (let r = 11; r >= 3; r -= 2) fan(p, 16, 21, r, 8, GLOW, [GLOW[1], GLOW[1], GLOW[2], GLOW[3]]);
  for (let i = 0; i < 4; i++) bar(p, 10 + i * 1.5, 21 + i * 2, 12 - i * 3, 2);
  p.rect(15, 28, 2, 3, GOLD[2]);
  p.set(16, 8, GLOW[3]);
  return p;
};

/** Fries: Sonnen und stilisierte Fontänen in getriebenem Gold, dazwischen Lapisblau */
const frieze = full((p) => {
  p.rect(0, 0, TILE, TILE, NAVY[1]);
  speckle(p, NAVY, 2, 9021, 0.2, 0, 3, TILE, 26);
  fan(p, 16, 27, 15, 14, GOLD, [GOLD[0], GOLD[1], GOLD[2], GOLD[3], GOLD[4]]);
  fan(p, 16, 27, 7, 6, [GOLD[1], GOLD[2], GOLD[4], GOLD[5], GOLD[5]], GOLD);
  for (const s of [-1, 1]) {
    // Fontänen am Rand der Kachel: zusammen mit der nächsten ergeben sie einen Lotos
    const cx = s < 0 ? 0 : 31;
    for (let k = 0; k < 11; k++) {
      p.set(cx - s * Math.round(k * k * 0.05), 26 - k, GOLD[4]);
      p.set(cx - s * Math.round(2 + k * 0.4), 26 - k, GOLD[k & 1 ? 2 : 3]);
    }
    p.disc(cx - s * 5 + 0.5, 14, 1.6, 1.6, GOLD[4]);
  }
  bar(p, 0, 0, TILE, 2);
  p.rect(0, 2, TILE, 1, GOLD[0]);
  bar(p, 0, 28, TILE, 3);
  p.rect(0, 31, TILE, 1, INK);
});

/** Obergaden, unteres Feld: Bleiglas in Türkis, Rosa und Bernstein vor der blauen Nacht */
const clere = (variant: number): Pix =>
  full((p) => {
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(DUSK, 2 + ((x * 3 + y * 5) % 11 === 0 ? 1 : 0) + (y < 8 ? 0 : y / 24)));
    const cols = variant ? [ROSEG[1], TEALG[1], GLOW[1]] : [TEALG[1], GLOW[1], ROSEG[1]];
    // Rauten und Winkel, Blei dazwischen
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const u = Math.abs(x - 15.5);
        const v = (u + y) % 16;
        if (u < 5 && y > 5) p.set(x, y, v < 8 ? cols[0] : DUSK[3]);
        else if (u > 10 && u < 13.5) p.set(x, y, v < 5 ? cols[1] : v > 11 ? cols[2] : DUSK[3]);
        if (Math.floor(v) === 0 || Math.abs(u - 5) < 0.6 || Math.abs(u - 10) < 0.6) p.set(x, y, NERO[1]);
      }
    }
    for (const x of [0, 29]) bar(p, x, 0, 3, TILE);
    bar(p, 0, 28, TILE, 3);
    p.rect(0, 31, TILE, 1, INK);
  });
const clereUp = full((p) => {
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(DUSK, 1.6 + y / 24));
  // oben eine halbe Sonne im Glas
  for (let y = 5; y < TILE; y++) {
    for (let x = 3; x < 29; x++) {
      const dx = x - 15.5,
        dy = 22 - y;
      const d = Math.hypot(dx, dy);
      if (dy >= 0 && d < 15) {
        const a = Math.floor(((Math.atan2(dy, dx) + 0.001) / Math.PI) * 9);
        p.set(x, y, d < 5 ? GLOW[2] : a & 1 ? GLOW[1] : d > 11 ? ROSEG[1] : TEALG[1]);
        if (Math.abs(d - 5) < 0.6 || Math.abs(d - 11) < 0.6) p.set(x, y, NERO[1]);
      } else if (dy < 0) {
        const u = Math.abs(dx);
        if (u < 5) p.set(x, y, TEALG[1]);
        if (Math.abs(u - 5) < 0.6 || Math.abs(u - 10) < 0.6) p.set(x, y, NERO[1]);
      }
    }
  }
  p.rect(0, 0, TILE, 4, NERO[1]);
  bar(p, 0, 3, TILE, 2);
  for (const x of [0, 29]) bar(p, x, 0, 3, TILE);
});
/** Pfeiler zwischen den Fenstern: gebündelte Stäbe, oben eine Knospe */
const pier = (upper: boolean): Pix =>
  full((p) => {
    marble(p, NERO, 2, upper ? 9032 : 9031, VEIN, 1);
    for (let k = 0; k < 5; k++) bar(p, 6 + k * 4 + (k > 2 ? 1 : 0), upper ? 4 + Math.abs(k - 2) * 5 : 0, 2, TILE);
    if (upper) {
      p.disc(16, 6, 4, 5, GOLD[3]);
      p.disc(15, 5, 2.4, 3.4, GOLD[5]);
      p.rect(0, 0, TILE, 2, GOLD[2]);
    }
  });
const cornice = full((p) => {
  // (zu sehen ist nur die untere Hälfte: darüber hängt die Decke)
  p.rect(0, 0, TILE, TILE, NERO[1]);
  for (let k = 0; k < 4; k++) {
    p.rect(0, 16 + k * 4, TILE, 4, NERO[3 - (k & 1)]);
    p.rect(0, 16 + k * 4, TILE, 1, GOLD[4 - (k & 1)]);
    p.rect(0, 19 + k * 4, TILE, 1, NERO[0]);
  }
  for (let x = 0; x < TILE; x += 4) p.rect(x, 21, 2, 2, GOLD[2]);
  for (let x = 1; x < TILE; x += 8) p.rect(x, 25, 5, 2, GLOW[1]);
});
const aisleTop = full((p) => {
  marble(p, NERO, 2, 9041, VEIN, 1);
  for (let x = 0; x < TILE; x += 8) for (let k = 0; k < 4; k++) p.rect(x + k, 9 - k, 8 - 2 * k, 1, GOLD[1 + k]);
  bar(p, 0, 10, TILE, 2);
  bar(p, 0, 2, TILE, 2);
  p.rect(0, 0, TILE, 2, NERO[0]);
});
/** Onyx, von hinten beleuchtet: er glimmt */
const onyx = full((p) => {
  const n = tileNoise(9051, 3, 3);
  const E = ['#5a3410', '#8a5418', '#b87826', '#dc9c3c', '#f4c468'].map((c) => emi(c));
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const v = Math.sin((x * 0.16 + y * 0.42 + n(x / TILE, y / TILE) * 9) * 1.5);
      p.set(x, y, pick(E, 1.4 + v * 1.2 + (y < 6 || y > 25 ? -0.8 : 0)));
    }
  }
  for (const x of [0, 30]) bar(p, x, 0, 2, TILE);
  bar(p, 0, 0, TILE, 2);
  bar(p, 0, 15, TILE, 2);
  bar(p, 0, 30, TILE, 2);
});

/** Säulen: schwarz, kanneliert, mit eingelegtem Messing; unten eine gestufte Basis, oben ein Kelch aus Fächern */
const column = (kind: 'base' | 'shaft' | 'ring' | 'cap' | 'top'): Pix =>
  full((p) => {
    for (let x = 0; x < TILE; x++) {
      const u = x % 8;
      const R = u === 0 ? GOLD[2] : u === 1 ? NERO[0] : u === 7 ? NERO[4] : pick(NERO, 1 + (u - 1) * 0.42);
      p.rect(x, 0, 1, TILE, R);
    }
    const rng = mulberry32(9060 + kind.length);
    for (let k = 0; k < 26; k++) p.set(rng() * 32, rng() * 32, NERO[3]);
    if (kind === 'base') {
      marble(p, NERO, 2, 9061, VEIN, 2, 0, 14, TILE, 17);
      for (const [y, h] of [
        [12, 2],
        [18, 1],
        [24, 2],
      ]) bar(p, 0, y, TILE, h);
      p.rect(0, 26, TILE, 1, NERO[4]);
      p.rect(0, 31, TILE, 1, INK);
    } else if (kind === 'ring') {
      p.rect(0, 8, TILE, 14, NERO[1]);
      bar(p, 0, 7, TILE, 2);
      bar(p, 0, 21, TILE, 2);
      for (let x = 0; x < TILE; x += 8) {
        p.rect(x + 1, 10, 6, 10, GLOW[1]);
        p.rect(x + 2, 11, 4, 8, GLOW[2]);
        p.rect(x + 3, 10, 1, 10, GOLD[1]);
        p.rect(x, 9, 1, 12, GOLD[4]);
      }
    } else if (kind === 'cap') {
      p.rect(0, 0, TILE, 24, NERO[1]);
      for (const cx of [0, 16, 32]) fan(p, cx, 22, 14, 10, GOLD, [GOLD[1], GOLD[2], GOLD[3], GOLD[4], GOLD[5]]);
      for (const cx of [8, 24]) fan(p, cx, 23, 8, 6, TEALG, [GOLD[0], GOLD[1], GOLD[2], GOLD[4], GOLD[4]]);
      bar(p, 0, 23, TILE, 2);
      bar(p, 0, 27, TILE, 1);
    } else if (kind === 'top') {
      p.rect(0, 0, TILE, TILE, NERO[1]);
      for (let k = 0; k < 4; k++) bar(p, 0, 16 + k * 4, TILE, 2);
      for (let x = 2; x < TILE; x += 6) p.rect(x, 18, 3, 2, GLOW[2]);
    }
  });

// ---------------------------------------------------------------- Große Halle: Böden, Treppen, Decken

const slabFloor = (green: boolean): Pix =>
  full((p) => {
    marble(p, green ? VERDE : NERO, 2, green ? 9102 : 9101, green ? VEING : VEIN, 3);
    p.rect(0, 0, TILE, 1, green ? VERDE[1] : NERO[0]);
    p.rect(0, 0, 1, TILE, green ? VERDE[1] : NERO[0]);
  });
const diamond = full((p) => {
  marble(p, NERO, 2, 9103, VEIN, 1);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.abs(x - 15.5) + Math.abs(y - 15.5);
      if (d < 5) p.set(x, y, d < 2 ? GOLD[4] : OX[3]);
      else if (d < 6.2) p.set(x, y, GOLD[3]);
      else if (d > 13 && d < 14.4) p.set(x, y, GOLD[2]);
      else if (d <= 13) p.set(x, y, pick(VERDE, 2 + ((x * 7 + y * 3) % 13 === 0 ? 1 : 0)));
    }
  }
});
/** Mäander aus Messing als Saum: entlang z bzw. x */
const edge = (alongX: boolean): Pix =>
  full((p) => {
    const q = new Pix(TILE, TILE);
    marble(q, NERO, 2, 9104, VEIN, 1);
    for (const x of [4, 27]) q.rect(x, 0, 1, TILE, GOLD[3]);
    for (let y = 0; y < TILE; y += 16) {
      for (const [a, b, w, h] of [
        [8, 0, 16, 1],
        [8, 0, 1, 12],
        [8, 11, 11, 1],
        [18, 5, 1, 7],
        [13, 5, 6, 1],
        [23, 0, 1, 16],
      ]) q.rect(a, y + b, w, h, GOLD[(a + b) % 3 ? 3 : 4]);
    }
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const i = (alongX ? x * TILE + y : y * TILE + x) * 4;
        p.set(x, y, (q.d[i] << 16) | (q.d[i + 1] << 8) | q.d[i + 2]);
      }
    }
  });
/** Läufer in Ochsenblut. side: -1 = Westkante, 1 = Ostkante, 0 = Mitte */
const carpet = (side: number): Pix =>
  full((p) => {
    speckle(p, OX, 3, 9110 + side, 0.14);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const cx = side === 0 ? 0 : side < 0 ? 32 : 0;
        const u = Math.abs(((x - cx + 48) % 32) - 16),
          v = Math.abs(((y + 16) % 32) - 16);
        const d = u + v;
        if (Math.abs(d - 16) < 0.6 || Math.abs(d - 11) < 0.6) p.set(x, y, GOLD[2]);
        else if (d < 4) p.set(x, y, d < 2 ? GOLD[4] : OX[1]);
      }
    }
    if (side !== 0) {
      const x0 = side < 0 ? 0 : 24;
      p.rect(x0, 0, 8, TILE, OX[1]);
      for (const o of [1, 6]) p.rect(x0 + o, 0, 1, TILE, GOLD[3]);
      for (let y = 0; y < TILE; y += 8) for (let k = 0; k < 3; k++) p.rect(x0 + 3 - (k > 1 ? 0 : 0), y + k * 2, 2, 1, GOLD[2 + k]);
    }
  });
const tread = full((p) => {
  // (jede Zelle trägt vier Stufen: der Läufer liegt in der Mitte der Treppe, siehe pave())
  marble(p, NERO, 3, 9121, VEIN, 2);
  for (let y = 0; y < TILE; y += 8) p.rect(0, y, TILE, 1, NERO[5]);
});
/** Stirn der Stufen: Messingkante, darunter ein Streifen Licht */
const stairfront = full((p) => {
  marble(p, NERO, 1, 9122, VEIN, 1);
  for (let y = 0; y < TILE; y += 4) {
    p.rect(0, y, TILE, 1, GOLD[3]);
    p.rect(0, y + 1, TILE, 1, GLOW[1]);
    p.rect(0, y + 3, TILE, 1, NERO[0]);
  }
});
/** Quadermauer unter der Empore: die Fugen sind mit Messing ausgelegt, dazwischen Reliefs */
const ashlar = full((p) => {
  marble(p, NERO, 2, 9123, VEIN, 2);
  for (const y of [0, 16]) {
    p.rect(0, y, TILE, 1, NERO[0]);
    p.rect(0, y + 1, TILE, 1, NERO[4]);
  }
  p.rect(0, 0, 1, 16, NERO[0]);
  p.rect(16, 16, 1, 16, NERO[0]);
  for (const [x, y] of [
    [16, 9],
    [0, 25],
    [32, 25],
  ]) fan(p, x, y + 4, 6, 6, GOLD, GOLD);
});

/** Kassetten: nachtblau, mit goldenem Stern; mit Lampe hinter gestuftem Glas */
const coffer = (kind: 0 | 1 | 2): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, NERO[1]);
    bevel(p, 0, 0, TILE, TILE, GOLD[1], NERO[0]);
    p.rect(3, 3, 26, 26, NAVY[1]);
    bevel(p, 3, 3, 26, 26, GOLD[0], GOLD[4]);
    speckle(p, NAVY, 1, 9130 + kind, 0.18, 6, 6, 20, 20);
    bevel(p, 6, 6, 20, 20, NAVY[0], GOLD[2]);
    if (kind === 1) {
      for (const [x, y] of [
        [11, 9],
        [21, 12],
        [9, 20],
        [18, 22],
        [23, 20],
      ]) p.set(x, y, GLOW[2]);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * 6.283;
        p.line(16, 16, 16 + Math.cos(a) * (k & 1 ? 3 : 6), 16 + Math.sin(a) * (k & 1 ? 3 : 6), GOLD[3]);
      }
      p.disc(16, 16, 2, 2, GOLD[5]);
    } else if (kind === 2) {
      for (let k = 0; k < 5; k++) p.rect(7 + k * 2, 7 + k * 2, 18 - k * 4, 18 - k * 4, k & 1 ? GOLD[2] : GLOW[Math.min(3, 1 + (k >> 1))]);
    } else {
      for (let k = 0; k < 3; k++) bevel(p, 9 + k * 3, 9 + k * 3, 14 - k * 6, 14 - k * 6, GOLD[1 + k], GOLD[0]);
    }
  });
/** Blattgold unter den Seitenschiffen, in versetzten Schuppen */
const leafCeil = (lamp: boolean): Pix =>
  full((p) => {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const o = Math.floor(y / 8) & 1 ? 8 : 0;
        const u = ((x + o) % 16) - 7.5,
          v = 8 - (y % 8);
        const d = Math.hypot(u, v * 1.1);
        p.set(x, y, d > 8.4 ? GOLD[0] : d > 7.2 ? GOLD[3] : d > 5 ? GOLD[1] : d > 4 ? GOLD[2] : GOLD[1]);
      }
    }
    if (!lamp) return;
    p.disc(16, 16, 11, 11, GOLD[3]);
    p.disc(16, 16, 10, 10, NERO[1]);
    p.disc(16, 16, 9, 9, GLOW[1]);
    p.disc(16, 16, 7, 7, GLOW[2]);
    p.disc(16, 16, 4, 4, GLOW[3]);
    for (let k = 0; k < 8; k++) p.line(16, 16, 16 + Math.cos(k * 0.785) * 9, 16 + Math.sin(k * 0.785) * 9, GOLD[2]);
  });
const onyxFloor = (dark: boolean): Pix =>
  full((p) => {
    marble(p, dark ? ROSEW : ONYX, dark ? 2 : 2, dark ? 9142 : 9141, dark ? VEIN : VEINL, 3);
    bevel(p, 0, 0, TILE, TILE, GOLD[1], dark ? ROSEW[0] : ONYX[0]);
    if (dark) for (let k = 0; k < 3; k++) bevel(p, 12 + k, 12 + k, 8 - k * 2, 8 - k * 2, GOLD[3], GOLD[2]);
  });

// ---------------------------------------------------------------- Aufzughalle

/** Einlegearbeit: Strahlen aus Messing auf schwarzem Lack. k = 0 unten, 1 Mitte, 2 oben */
function liftWall(k: number): Pix {
  return full((p) => {
    marble(p, NERO, 1, 9201 + k, VEIN, 1);
    for (let x = 0; x < TILE; x += 8) {
      const h = x === 0 || x === 24 ? 0 : 1;
      p.rect(x + 3 + h, 0, 1, TILE, GOLD[k === 1 ? 2 : 1]);
    }
    if (k === 0) {
      p.rect(0, 23, TILE, 9, OX[2]);
      bar(p, 0, 22, TILE, 2);
      bar(p, 0, 28, TILE, 1);
      p.rect(0, 31, TILE, 1, INK);
    } else if (k === 2) {
      fan(p, 16, 31, 20, 18, GOLD, [NERO[1], NERO[1], NERO[2], NERO[3], NERO[3]], 0.2);
      bar(p, 0, 0, TILE, 2);
    }
  });
}
/** Aufzugtür, ziseliert: links und rechts ein Flügel, unten Schilf und ein Reiher, oben die Sonne über dem Turm */
const liftDoor = (right: boolean, upper: boolean): Pix =>
  full((p) => {
    const q = new Pix(TILE, TILE);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) q.set(x, y, pick(GOLD, 2 + ((x * 5 + y * 3) % 17 === 0 ? 1 : 0) + (x > 24 ? -1 : 0)));
    bevel(q, 0, upper ? 8 : -2, TILE, upper ? 40 : TILE + 2, GOLD[5], GOLD[0]);
    if (upper) {
      q.rect(0, 0, TILE, 8, NERO[1]);
      bar(q, 0, 6, TILE, 2);
      for (let r = 20; r > 4; r -= 5) {
        for (let a = 0; a <= 90; a += 2) {
          const c = Math.cos((a * Math.PI) / 180) * r,
            s = Math.sin((a * Math.PI) / 180) * r;
          q.set(31 - c, 30 - s, GOLD[r === 20 ? 5 : 4]);
          q.set(31 - c, 31 - s, GOLD[0]);
        }
      }
      for (let k = 0; k < 6; k++) q.line(31, 30, 31 - Math.cos(k * 0.29 + 0.06) * 24, 30 - Math.sin(k * 0.29 + 0.06) * 20, k & 1 ? GOLD[4] : GOLD[0]);
    } else {
      // der Turm am Spalt, Schilfkolben davor
      for (let k = 0; k < 5; k++) q.rect(31 - (5 - k) * 1.5 - 1, k * 4, (5 - k) + 6, 30, k & 1 ? GOLD[3] : GOLD[1]);
      for (const [x, h] of [
        [5, 22],
        [9, 16],
        [13, 25],
        [17, 13],
      ]) {
        q.rect(x, 30 - h, 1, h, GOLD[4]);
        q.rect(x + 1, 30 - h, 1, h, GOLD[0]);
        q.rect(x - 1, 27 - h, 3, 6, GOLD[4]);
        q.rect(x + 1, 27 - h, 1, 6, GOLD[1]);
      }
      q.rect(0, 28, TILE, 3, GOLD[1]);
      q.rect(0, 28, TILE, 1, GOLD[4]);
      q.rect(0, 31, TILE, 1, INK);
    }
    q.rect(31, upper ? 8 : 0, 1, TILE, INK);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const i = (y * TILE + (right ? 31 - x : x)) * 4;
        p.set(x, y, (q.d[i] << 16) | (q.d[i + 1] << 8) | q.d[i + 2]);
      }
    }
  });
const liftFloor = (alt: boolean): Pix =>
  full((p) => {
    marble(p, alt ? OX : NERO, 1, alt ? 9212 : 9211, VEIN, 2);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const d = Math.min(Math.hypot(x, y), Math.hypot(31 - x, 31 - y));
        if (Math.abs(d - 15) < 0.7 || Math.abs(d - 10) < 0.6 || Math.abs(d - 5) < 0.6) p.set(x, y, GOLD[d > 12 ? 3 : 2]);
      }
    }
  });
const liftCeil = (lamp: boolean): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, GOLD[1]);
    for (let k = 0; k < 8; k++) bevel(p, k * 2, k * 2, TILE - k * 4, TILE - k * 4, k & 1 ? GOLD[0] : GOLD[3], k & 1 ? GOLD[2] : GOLD[0]);
    if (!lamp) return;
    for (let k = 0; k < 6; k++) p.rect(5 + k * 2, 5 + k * 2, 22 - k * 4, 22 - k * 4, k & 1 ? GOLD[3] : GLOW[Math.min(3, 1 + (k >> 1))]);
  });

// ---------------------------------------------------------------- Räume

const trellis = (alt: boolean): Pix =>
  full((p) => {
    speckle(p, STONE, 1, alt ? 9302 : 9301, 0.2);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) if ((x + y) % 8 === 0 || (x - y + 64) % 8 === 0) p.set(x, y, VERDE[4]);
    foliage(p, alt ? 9304 : 9303, alt ? 0 : 8, 30, alt ? 210 : 130, [BLOOMS[0], BLOOMS[3]], alt ? 9 : 4);
    p.rect(0, 28, TILE, 4, STONE[2]);
    p.rect(0, 28, TILE, 1, STONE[4]);
    p.rect(0, 31, TILE, 1, INK);
  });
/** Eisen und Glas des Wintergartens: dahinter Nacht und Mond */
const iron = (ivy: boolean): Pix =>
  full((p) => {
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(DUSK, 1.5 + ((x + y * 2) % 29 < 3 ? 1 : 0) + ((x ^ y) % 13 === 0 ? 0.6 : 0)));
    for (const x of [0, 15, 31]) p.rect(x, 0, 1, TILE, VERDE[4]);
    p.rect(1, 0, 1, TILE, VERDE[1]);
    for (const y of [0, 16]) p.rect(0, y, TILE, 1, VERDE[4]);
    for (const cx of [8, 23]) {
      p.line(cx - 6, 16, cx, 9, VERDE[4]);
      p.line(cx + 6, 16, cx, 9, VERDE[4]);
    }
    if (ivy) foliage(p, 9311, 0, 31, 190, [BLOOMS[1]], 5);
  });
const glassRoof = (moon: boolean): Pix =>
  full((p) => {
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(DUSK, 1.4 + ((x + y) % 31 < 4 ? 0.8 : 0)));
    const rng = mulberry32(moon ? 9322 : 9321);
    for (let k = 0; k < 5; k++) p.set(3 + rng() * 26, 3 + rng() * 26, emi('#aebfe8'));
    if (moon) foliage(p, 9323, 0, 32, 90);
    for (const a of [0, 15, 16, 31]) {
      p.rect(a, 0, 1, TILE, a & 1 ? VERDE[1] : VERDE[4]);
      p.rect(0, a, TILE, 1, a & 1 ? VERDE[1] : VERDE[4]);
    }
  });
/** Mosaik: kleine Steine, ein Stern in Türkis */
const mosaic = (alt: boolean): Pix =>
  full((p) => {
    const rng = mulberry32(alt ? 9332 : 9331);
    for (let y = 0; y < TILE; y += 4) {
      for (let x = 0; x < TILE; x += 4) {
        const d = Math.abs(x - 14) + Math.abs(y - 14);
        const R = alt ? (d < 7 ? JADE : d > 20 ? VERDE : CREAM) : d < 5 ? GOLD : d < 13 && (x === 12 || x === 16 || y === 12 || y === 16) ? JADE : CREAM;
        const c = (R === CREAM ? 1 : 3) + (rng() < 0.3 ? 1 : 0) - (rng() < 0.2 ? 1 : 0);
        p.rect(x, y, 4, 4, STONE[0]);
        p.rect(x, y, 3, 3, pick(R, c));
        p.set(x, y, pick(R, c + 1));
      }
    }
  });
const rosewood = (upper: boolean): Pix =>
  full((p) => {
    wood(p, ROSEW, 3, upper ? 9342 : 9341);
    if (!upper) {
      bevel(p, 3, 4, 26, 20, GOLD[2], ROSEW[0]);
      burl(p, 3, 9343, 5, 6, 22, 16);
      bevel(p, 4, 5, 24, 18, ROSEW[0], ROSEW[5]);
      p.rect(0, 27, TILE, 5, ROSEW[1]);
      bar(p, 0, 26, TILE, 1);
      p.rect(0, 31, TILE, 1, INK);
    } else {
      bar(p, 0, 14, TILE, 1);
      p.rect(0, 15, TILE, 17, OX[2]);
      for (let y = 17; y < 32; y += 5) for (let x = (y % 2) * 4 + 2; x < TILE; x += 8) fan(p, x, y + 2, 3, 3, GOLD, GOLD);
    }
  });
/** Fächer für Hüte, Pakete und Schlüssel */
const pigeon = full((p) => {
  wood(p, ROSEW, 2, 9351);
  const rng = mulberry32(9352);
  for (let y = 1; y < 30; y += 10) {
    for (let x = 1; x < 31; x += 10) {
      p.rect(x, y, 9, 9, NERO[0]);
      p.rect(x, y, 9, 1, NERO[1]);
      const r = rng();
      if (r < 0.32) {
        // Hut
        const R = rng() < 0.5 ? STONE : BURL;
        p.rect(x + 1, y + 7, 7, 1, R[3]);
        p.rect(x + 2, y + 4, 5, 3, R[2]);
        p.rect(x + 2, y + 6, 5, 1, OX[4]);
      } else if (r < 0.62) {
        p.rect(x + 1, y + 4, 6, 5, BURL[4]);
        p.rect(x + 3, y + 4, 1, 5, OX[5]);
        p.rect(x + 1, y + 6, 6, 1, OX[5]);
      } else if (r < 0.8) for (let k = 0; k < 3; k++) p.rect(x + 1, y + 8 - k * 2, 7, 1, IVORY[4 - k]);
      p.rect(x + 3, y + 9, 3, 1, GOLD[4]);
    }
  }
});
const woodCeil = (lamp: boolean): Pix =>
  full((p) => {
    wood(p, ROSEW, 2, 9361);
    bevel(p, 1, 1, 30, 30, ROSEW[4], ROSEW[0]);
    bevel(p, 4, 4, 24, 24, ROSEW[0], GOLD[2]);
    burl(p, 2, 9362, 6, 6, 20, 20);
    if (!lamp) return;
    for (let k = 0; k < 4; k++) p.rect(6 + k * 2, 6 + k * 2, 20 - k * 4, 20 - k * 4, k === 1 ? GOLD[3] : GLOW[Math.min(3, k + 1)]);
  });
const herring = full((p) => {
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const s = Math.floor(x / 8) & 1;
      const v = (y + (s ? x % 8 : 7 - (x % 8)) + 32) % 32;
      const plank = Math.floor(v / 4);
      const c = 2 + ((plank * 7 + Math.floor(x / 8) * 3) % 3) * 0.7;
      p.set(x, y, v % 4 === 0 || x % 8 === 0 ? BURL[0] : pick(BURL, c + (v % 4 === 1 ? 0.6 : 0)));
    }
  }
});
const flora = (upper: boolean): Pix =>
  full((p) => {
    // Tapete: Rosen und Ranken auf Altrosa
    const R = ramp('#3e2029', '#5a303b', '#7a4450', '#97606a');
    speckle(p, R, upper ? 2 : 1, upper ? 9372 : 9371, 0.1);
    for (const [x, y] of [
      [8, 8],
      [24, 22],
    ]) {
      p.disc(x, y, 4, 4, BLOOMS[0][1]);
      p.disc(x - 0.6, y - 0.6, 2.4, 2.4, BLOOMS[0][2]);
      p.set(x - 1, y - 1, BLOOMS[0][3]);
      for (const s of [-1, 1]) p.line(x + s * 4, y + 2, x + s * 8, y + 6, LEAF[3]);
      p.disc(x + 6, y + 5, 1.6, 1, LEAF[4]);
      p.disc(x - 6, y + 5, 1.6, 1, LEAF[4]);
    }
    if (upper) return;
    p.rect(0, 14, TILE, 18, VERDE[3]);
    bar(p, 0, 13, TILE, 1);
    for (let x = 0; x < TILE; x += 8) bevel(p, x, 16, 8, 12, VERDE[5], VERDE[1]);
    p.rect(0, 28, TILE, 3, VERDE[1]);
    p.rect(0, 31, TILE, 1, INK);
  });
const burlWall = (upper: boolean): Pix =>
  full((p) => {
    burl(p, upper ? 3 : 2, upper ? 9382 : 9381);
    bar(p, 0, 0, 1, TILE);
    if (upper) {
      p.rect(0, 0, TILE, 1, BURL[0]);
      return;
    }
    p.rect(0, 25, TILE, 7, NERO[1]);
    bar(p, 0, 24, TILE, 2);
    p.rect(0, 31, TILE, 1, INK);
  });
/** Wandbild im Wartesaal: die Stadt als Schattenriss vor einem Himmel in Streifen */
const skyline = full((p) => {
  const S = ramp('#2a1620', '#5a2a2c', '#96502e', '#cc8038', '#e8b45c');
  for (let y = 0; y < TILE; y++) p.rect(0, y, TILE, 1, pick(S, 0.4 + y / 7.5));
  p.disc(22, 19, 6, 6, IVORY[5]);
  for (let k = 0; k < 3; k++) p.rect(16, 17 + k * 3, 12, 1, S[3]);
  for (const [x, w, h] of [
    [0, 5, 14],
    [5, 4, 20],
    [6, 2, 24],
    [9, 5, 11],
    [14, 6, 16],
    [16, 2, 20],
    [20, 4, 8],
    [24, 5, 13],
    [29, 3, 9],
  ]) {
    p.rect(x, 31 - h, w, h, NERO[1]);
    p.rect(x, 31 - h, 1, h, GOLD[1]);
    for (let y = 33 - h; y < 30; y += 3) p.set(x + 2, y, GLOW[2]);
  }
  bar(p, 0, 0, TILE, 2);
  bar(p, 0, 30, TILE, 2);
});
const terrazzo = (alt: boolean): Pix =>
  full((p) => {
    const rng = mulberry32(alt ? 9392 : 9391);
    p.rect(0, 0, TILE, TILE, alt ? BURL[2] : ONYX[1]);
    for (let k = 0; k < 90; k++) {
      const x = rng() * TILE,
        y = rng() * TILE;
      const c = [IVORY[2], GOLD[2], OX[3], NERO[2], ONYX[4]][Math.floor(rng() * 5)];
      p.set(x, y, c);
      if (rng() < 0.4) p.set(x + 1, y, c);
    }
    bevel(p, 0, 0, TILE, TILE, GOLD[2], GOLD[0]);
  });
/** Vitrolit: Glasplatten in Jade, mit Chromleisten; oben Creme mit einem rosa Leuchtband */
const jade = (upper: boolean): Pix =>
  full((p) => {
    speckle(p, upper ? CREAM : JADE, upper ? 2 : 2, upper ? 9402 : 9401, 0.05);
    if (!upper) {
      for (let k = 0; k < 24; k++) p.set((k + 4) % 32, 24 - k, JADE[4]);
      for (const x of [0, 16]) p.rect(x, 0, 1, TILE, JADE[0]);
      for (const y of [0, 2, 4]) p.rect(0, y, TILE, 1, CHROME[5]);
      for (const y of [1, 3, 5]) p.rect(0, y, TILE, 1, CHROME[1]);
      p.rect(0, 27, TILE, 5, NERO[1]);
      p.rect(0, 27, TILE, 1, CHROME[5]);
      p.rect(0, 31, TILE, 1, INK);
      return;
    }
    p.rect(0, 24, TILE, 1, CHROME[2]);
    p.rect(0, 25, TILE, 3, ROSEG[2]);
    p.rect(0, 26, TILE, 1, ROSEG[3]);
    p.rect(0, 28, TILE, 1, CHROME[2]);
    p.rect(0, 18, TILE, 1, TEALG[2]);
    p.rect(0, 17, TILE, 1, TEALG[1]);
    p.rect(0, 0, TILE, 1, CREAM[0]);
  });
const check = (dark: boolean): Pix =>
  full((p) => {
    speckle(p, dark ? JADE : CREAM, dark ? 1 : 2, dark ? 9412 : 9411, 0.06);
    bevel(p, 0, 0, TILE, TILE, dark ? JADE[2] : CREAM[3], dark ? JADE[0] : CREAM[1]);
    if (dark) bevel(p, 10, 10, 12, 12, JADE[3], JADE[2]);
  });
const creamCeil = (lamp: boolean): Pix =>
  full((p) => {
    speckle(p, CREAM, 1, 9421, 0.05);
    bevel(p, 0, 0, TILE, TILE, CREAM[2], CREAM[0]);
    if (!lamp) return;
    p.disc(16, 16, 13, 13, CHROME[3]);
    p.disc(16, 16, 12, 12, ROSEG[1]);
    p.disc(16, 16, 10.6, 10.6, ROSEG[2]);
    p.disc(16, 16, 8.6, 8.6, CHROME[2]);
    p.disc(16, 16, 7.6, 7.6, emi('#f6ead0'));
    p.disc(16, 16, 5, 5, emi('#fffaf0'));
  });
const guard = (upper: boolean): Pix =>
  full((p) => {
    speckle(p, upper ? STONE : VERDE, upper ? 2 : 2, upper ? 9432 : 9431, 0.08);
    if (!upper) {
      p.rect(0, 6, TILE, 2, VERDE[4]);
      p.rect(0, 9, TILE, 1, IVORY[2]);
      p.rect(0, 28, TILE, 4, NERO[1]);
      p.rect(0, 31, TILE, 1, INK);
    }
    p.rect(0, 0, 1, TILE, upper ? STONE[1] : VERDE[1]);
  });
/** Geprägtes Blech an der Decke */
const tin = (lamp: boolean): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, IVORY[1]);
    for (let y = 0; y < TILE; y += 16) {
      for (let x = 0; x < TILE; x += 16) {
        bevel(p, x, y, 16, 16, IVORY[2], IVORY[0]);
        p.disc(x + 8, y + 8, 5, 5, IVORY[0]);
        p.disc(x + 7.6, y + 7.6, 4.4, 4.4, IVORY[2]);
        p.disc(x + 8, y + 8, 2, 2, IVORY[1]);
      }
    }
    if (!lamp) return;
    p.disc(16, 16, 11, 11, GOLD[2]);
    p.disc(16, 16, 9.6, 9.6, GLOW[2]);
    p.disc(16, 16, 6, 6, GLOW[3]);
  });
const lino = full((p) => {
  speckle(p, NAVY, 2, 9441, 0.24);
  for (let k = 0; k < 18; k++) p.set((k * 11) % 32, (k * 19) % 32, STONE[3]);
  p.rect(0, 0, TILE, 1, NAVY[1]);
  p.rect(0, 0, 1, TILE, NAVY[1]);
});
const jamb = full((p) => {
  marble(p, NERO, 2, 9451, VEIN, 1);
  for (const x of [2, 7, 24, 29]) bar(p, x, 0, 1, TILE);
});
const cab = (upper: boolean): Pix =>
  full((p) => {
    burl(p, 3, upper ? 9462 : 9461);
    for (const x of [0, 15, 30]) bar(p, x, 0, 2, TILE);
    if (upper) {
      bar(p, 0, 12, TILE, 2);
      p.rect(3, 15, 12, 14, GLOW[1]);
      p.rect(18, 15, 12, 14, GLOW[1]);
    } else {
      bar(p, 0, 9, TILE, 3);
      p.rect(0, 12, TILE, 1, BURL[0]);
      p.rect(0, 28, TILE, 4, NERO[1]);
    }
  });

// ---------------------------------------------------------------- Möbel

const basin = furn((p) => {
  marble(p, VERDE, 2, 9501, VEING, 1, 0, 16, TILE, 15);
  bar(p, 0, 16, TILE, 2);
  p.rect(0, 18, TILE, 1, TEALG[2]);
  p.rect(0, 19, TILE, 1, TEALG[1]);
  for (let x = 0; x < TILE; x += 8) fan(p, x + 4, 28, 5, 5, GOLD, GOLD);
  bar(p, 0, 29, TILE, 1);
});
const bed = furn((p) => {
  marble(p, NERO, 2, 9511, VEIN, 1, 0, 18, TILE, 13);
  bar(p, 0, 18, TILE, 1);
  foliage(p, 9512, 16, 21, 60, BLOOMS, 5);
  for (let x = 4; x < TILE; x += 8) p.rect(x, 22, 1, 6, GOLD[2]);
  p.rect(0, 22, TILE, 1, GOLD[2]);
  p.rect(0, 28, TILE, 1, GOLD[2]);
});
const bedTop = (alt: boolean): Pix =>
  full((p) => {
    speckle(p, SOIL, 1, alt ? 9522 : 9521, 0.3);
    foliage(p, alt ? 9524 : 9523, 1, 31, 250, alt ? [BLOOMS[2], BLOOMS[4], BLOOMS[3]] : [BLOOMS[0], BLOOMS[1], BLOOMS[3]], 22);
  });
const kiosk = furn((p) => {
  wood(p, VERDE, 3, 9531, 0, 16, TILE, 15);
  bar(p, 0, 16, TILE, 2);
  p.rect(2, 19, 28, 8, NERO[0]);
  p.rect(2, 19, 28, 1, GLOW[2]);
  // Auslage: Schokolade, Bonbons, Zigarrenkisten
  const rng = mulberry32(9532);
  for (let x = 3; x < 29; x += 4) {
    const c = [OX[5], GOLD[4], JADE[4], CREAM[4], BLOOMS[1][2], BURL[4]][Math.floor(rng() * 6)];
    p.rect(x, 22, 3, 4, c);
    p.rect(x, 23, 3, 1, IVORY[5]);
  }
  bar(p, 0, 28, TILE, 1);
});
const kioskTop = (alt: boolean): Pix =>
  full((p) => {
    wood(p, BURL, 2, 9541);
    bevel(p, 0, 0, TILE, TILE, GOLD[4], GOLD[1]);
    const rng = mulberry32(alt ? 9543 : 9542);
    // Stapel von Zeitungen und Heften, von oben
    for (const [x, y] of [
      [3, 3],
      [17, 4],
      [4, 17],
      [18, 18],
    ]) {
      if (alt) {
        p.rect(x, y, 11, 10, IVORY[4]);
        p.rect(x + 1, y + 1, 9, 2, NERO[2]);
        for (let k = 4; k < 9; k += 2) p.rect(x + 1, y + k, 4 + Math.floor(rng() * 2), 1, STONE[4]);
        p.rect(x + 6, y + 4, 4, 4, STONE[3]);
      } else {
        const B = [OX, JADE, GOLD, NAVY][Math.floor(rng() * 4)];
        p.rect(x, y, 10, 11, B[3]);
        p.rect(x + 1, y + 1, 8, 2, B[Math.min(5, B.length - 1)]);
        p.disc(x + 5, y + 7, 2.6, 2.8, IVORY[4]);
      }
    }
  });
/** Zeitungswand: Titelblätter in Reihen */
const press = (alt: boolean): Pix =>
  full((p) => {
    wood(p, ROSEW, 2, 9551);
    const rng = mulberry32(alt ? 9553 : 9552);
    for (let y = 1; y < 30; y += 10) {
      for (let x = 1; x < 31; x += 8) {
        const B = [OX, JADE, GOLD, NAVY, CREAM, VERDE, BLOOMS[1], BLOOMS[0]][Math.floor(rng() * 8)];
        const hi = B[B.length - 1];
        p.rect(x, y, 6, 8, B[2]);
        p.rect(x, y, 6, 2, hi);
        const r = rng();
        if (r < 0.35) p.disc(x + 3, y + 5, 1.6, 1.8, IVORY[4]);
        else if (r < 0.7) {
          p.rect(x + 1, y + 4, 4, 3, hi);
          p.rect(x + 2, y + 5, 2, 2, B[0]);
        } else for (let k = 4; k < 8; k += 2) p.rect(x + 1, y + k, 4, 1, hi);
      }
      p.rect(0, y + 8, TILE, 1, GOLD[3]);
      p.rect(0, y + 9, TILE, 1, ROSEW[0]);
    }
    p.rect(0, 31, TILE, 1, INK);
  });
const woodTop = full((p) => {
  burl(p, 3, 9561);
  bevel(p, 0, 0, TILE, TILE, GOLD[4], GOLD[1]);
});
const head = full((p) => {
  // Kopfleiste hoher Möbel: ein Fries aus Fächern (man sieht nur ihren unteren Teil)
  wood(p, ROSEW, 2, 9571, 0, 0, TILE, TILE, false);
  p.rect(0, 16, TILE, 8, NERO[1]);
  for (let x = 0; x < TILE; x += 8) fan(p, x + 4, 23, 4, 4, GLOW, GOLD);
  bar(p, 0, 24, TILE, 2);
  for (let x = 0; x < TILE; x += 8) fan(p, x + 4, 31, 4, 4, GOLD, GOLD);
});
const info = furn((p) => {
  marble(p, ONYX, 2, 9581, VEINL, 1, 0, 16, TILE, 15);
  bar(p, 0, 16, TILE, 2);
  for (let x = 0; x < TILE; x += 4) p.rect(x, 19, 1, 9, GOLD[x % 8 ? 2 : 4]);
  p.rect(0, 28, TILE, 3, NERO[1]);
  p.rect(0, 28, TILE, 1, GLOW[2]);
});
const infoTop = full((p) => {
  marble(p, NERO, 2, 9582, VEIN, 2);
  bevel(p, 0, 0, TILE, TILE, GOLD[4], GOLD[2]);
  p.rect(5, 6, 9, 7, IVORY[4]);
  p.rect(6, 7, 7, 1, OX[4]);
  for (const y of [9, 11]) p.rect(6, y, 6, 1, STONE[4]);
  p.rect(19, 18, 7, 8, OX[3]);
  p.rect(20, 19, 5, 6, IVORY[5]);
});
const baluster = furn((p) => {
  p.rect(0, 16, TILE, 15, NERO[0]);
  bar(p, 0, 16, TILE, 3);
  for (let x = 2; x < TILE; x += 8) {
    p.rect(x + 1, 19, 2, 9, GOLD[3]);
    p.rect(x + 1, 19, 1, 9, GOLD[5]);
    p.disc(x + 2, 24, 2.4, 2.6, GOLD[3]);
    p.set(x + 1, 23, GOLD[5]);
    for (let k = 0; k < 4; k++) p.set(x + 4 + k, 20 + k * 2, GOLD[2]);
    for (let k = 0; k < 4; k++) p.set(x + 7 - k, 20 + k * 2, GOLD[2]);
  }
  bar(p, 0, 28, TILE, 2);
});
const rail = full((p) => {
  marble(p, NERO, 3, 9591, VEIN, 2);
  bevel(p, 0, 0, TILE, TILE, GOLD[4], GOLD[1]);
  bevel(p, 4, 4, 24, 24, GOLD[1], GOLD[3]);
});
const club = furn((p) => {
  speckle(p, OX, 3, 9601, 0.1, 0, 16, TILE, 15);
  p.rect(0, 16, TILE, 1, OX[5]);
  p.rect(0, 17, TILE, 1, OX[4]);
  for (let x = 0; x < TILE; x += 8) {
    p.rect(x, 17, 1, 11, OX[1]);
    p.rect(x + 1, 18, 1, 9, OX[4]);
    p.set(x + 4, 20, GOLD[4]);
    p.set(x + 4, 25, GOLD[3]);
  }
  p.rect(0, 28, TILE, 3, ROSEW[1]);
  p.rect(0, 28, TILE, 1, GOLD[3]);
});
const clubTop = full((p) => {
  speckle(p, OX, 3, 9602, 0.1);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) if ((x + y) % 11 === 0 || (x - y + 66) % 11 === 0) p.set(x, y, OX[2]);
  for (let y = 5; y < TILE; y += 11) for (let x = 5; x < TILE; x += 11) p.set(x, y, GOLD[3]);
  bevel(p, 0, 0, TILE, TILE, OX[5], OX[1]);
});
const table = furn((p) => {
  p.rect(0, 16, TILE, 3, VERDE[4]);
  p.rect(0, 16, TILE, 1, GOLD[5]);
  p.rect(0, 19, TILE, 12, NERO[0]);
  p.rect(13, 19, 6, 9, GOLD[2]);
  p.rect(13, 19, 2, 9, GOLD[4]);
  p.rect(9, 28, 14, 3, GOLD[3]);
});
const tableTop = full((p) => {
  marble(p, VERDE, 3, 9611, VEING, 2);
  bevel(p, 0, 0, TILE, TILE, GOLD[4], GOLD[2]);
  // Aschenbecher, Zeitschrift
  p.disc(22, 9, 4, 4, CHROME[4]);
  p.disc(22, 9, 2.8, 2.8, NERO[1]);
  p.rect(5, 15, 10, 12, BLOOMS[2][1]);
  p.rect(6, 16, 8, 3, IVORY[5]);
  p.disc(10, 23, 2.6, 2.6, IVORY[4]);
});
const plinth = full((p) => {
  marble(p, NERO, 2, 9621, VEIN, 2);
  for (let k = 0; k < 3; k++) bar(p, 0, k * 3, TILE, 2);
  fan(p, 16, 26, 13, 12, GOLD, [NERO[1], NERO[1], NERO[2], NERO[3], NERO[3]]);
  bar(p, 0, 26, TILE, 2);
  p.rect(0, 31, TILE, 1, INK);
});
const trunk = (alt: boolean): Pix =>
  furn((p) => {
    const R = alt ? VERDE : BURL;
    speckle(p, R, 3, alt ? 9632 : 9631, 0.12, 0, 16, TILE, 15);
    for (const x of [0, 15, 30]) p.rect(x, 16, 2, 15, alt ? BURL[4] : OX[2]);
    p.rect(0, 16, TILE, 1, GOLD[4]);
    p.rect(0, 22, TILE, 1, R[0]);
    for (const x of [7, 22]) {
      p.rect(x, 20, 4, 5, GOLD[4]);
      p.set(x + 1, 22, NERO[0]);
    }
    // Aufkleber von Reisen
    p.rect(alt ? 4 : 18, 25, 6, 4, BLOOMS[alt ? 2 : 0][2]);
    p.rect(alt ? 20 : 4, 26, 5, 3, IVORY[4]);
  });
const trunkTop = full((p) => {
  speckle(p, BURL, 3, 9633, 0.1);
  for (const x of [0, 15, 30]) p.rect(x, 0, 2, TILE, OX[2]);
  bevel(p, 0, 0, TILE, TILE, GOLD[4], GOLD[1]);
  p.disc(9, 20, 4, 4, IVORY[4]);
  p.disc(9, 20, 3, 3, OX[4]);
  p.rect(19, 6, 9, 6, BLOOMS[1][2]);
  p.rect(20, 7, 7, 4, IVORY[5]);
});
const counter = furn((p) => {
  burl(p, 3, 9641, 0, 16, TILE, 15);
  bar(p, 0, 16, TILE, 2);
  for (const x of [1, 17]) bevel(p, x, 19, 14, 9, GOLD[3], BURL[0]);
  p.rect(0, 29, TILE, 2, NERO[1]);
});
/** Mäntel an der Stange: Schulter an Schulter, darüber Hüte */
const coats = (alt: boolean): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, NERO[0]);
    const rng = mulberry32(alt ? 9652 : 9651);
    p.rect(0, 5, TILE, 1, CHROME[4]);
    for (let x = 0; x < TILE; x += 5) {
      const R = [STONE, BURL, OX, NAVY, VERDE, ROSEW, IVORY][Math.floor(rng() * 7)];
      const len = 17 + Math.floor(rng() * 7);
      p.rect(x, 8, 5, len, R[2]);
      p.rect(x, 8, 1, len, R[3]);
      p.rect(x + 4, 8, 1, len, R[0]);
      p.rect(x + 1, 7, 3, 1, R[3]);
      p.set(x + 2, 6, CHROME[5]);
      if (rng() < 0.4) p.rect(x + 1, 9, 3, 3, IVORY[3]);
    }
    p.rect(0, 27, TILE, 4, ROSEW[2]);
    for (let x = 2; x < 30; x += 7) p.rect(x, 25, 5, 2, rng() < 0.5 ? NERO[3] : BURL[2]);
    p.rect(0, 0, TILE, 4, ROSEW[3]);
    bar(p, 0, 3, TILE, 1);
    p.rect(0, 31, TILE, 1, INK);
  });
/** Fernsprechzelle: Falttür mit Glas, innen brennt Licht */
const booth = full((p) => {
  wood(p, ROSEW, 3, 9661);
  p.rect(5, 2, 22, 27, GOLD[2]);
  p.rect(6, 3, 20, 26, ROSEW[2]);
  for (const x of [7, 17]) {
    p.rect(x, 4, 8, 14, GLOW[1]);
    p.rect(x + 1, 5, 6, 12, emi('#c98f48'));
    for (let k = 0; k < 6; k++) p.set(x + 1 + k, 14 - k, GLOW[3]);
    bevel(p, x, 20, 8, 8, ROSEW[4], ROSEW[0]);
  }
  // der Apparat hinter der Scheibe
  p.rect(18, 8, 5, 7, NERO[1]);
  p.disc(20.5, 12, 1.7, 1.7, CHROME[4]);
  p.rect(15, 14, 1, 5, GOLD[5]);
  p.rect(0, 31, TILE, 1, INK);
});
const bench = furn((p) => {
  wood(p, BURL, 3, 9671, 0, 16, TILE, 15, false);
  p.rect(0, 16, TILE, 1, BURL[5]);
  p.rect(0, 20, TILE, 1, BURL[0]);
  p.rect(0, 24, TILE, 1, BURL[0]);
  for (const x of [0, 28]) {
    p.rect(x, 16, 4, 15, GOLD[2]);
    p.rect(x, 16, 1, 15, GOLD[4]);
  }
  p.rect(4, 28, 24, 3, NERO[0]);
});
const benchTop = full((p) => {
  wood(p, BURL, 3, 9672, 0, 0, TILE, TILE, false);
  for (let y = 0; y < TILE; y += 5) p.rect(0, y, TILE, 1, BURL[1]);
  p.rect(0, 15, TILE, 2, BURL[0]);
  bevel(p, 0, 0, TILE, TILE, BURL[5], BURL[0]);
});
/** Automatenwand: hinter Klappen aus Glas stehen Kuchen, Brote, Kaffee; daneben der Schlitz für die Münze */
const automat = (kind: number): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, CHROME[3]);
    const rng = mulberry32(9680 + kind);
    for (let y = 1; y < 30; y += 10) {
      for (let x = 1; x < 31; x += 15) {
        p.rect(x, y, 14, 9, CHROME[1]);
        p.rect(x + 1, y + 1, 9, 7, emi('#3a2a18'));
        p.rect(x + 1, y + 1, 9, 1, emi('#ffe9b8'));
        const r = Math.floor(rng() * 5);
        if (r === 0) {
          p.tri(x + 2, y + 7, x + 8, y + 7, x + 8, y + 3, emi('#c85a6a'));
          p.rect(x + 3, y + 7, 6, 1, emi('#e8d0a0'));
        } else if (r === 1) {
          p.disc(x + 5.5, y + 5, 3, 2, emi('#b87a38'));
          p.rect(x + 3, y + 5, 5, 1, emi('#6aa84a'));
        } else if (r === 2) {
          p.rect(x + 4, y + 3, 4, 5, emi('#e8e0d0'));
          p.rect(x + 4, y + 3, 4, 1, emi('#5a3018'));
          p.set(x + 8, y + 5, emi('#e8e0d0'));
        } else if (r === 3) {
          p.disc(x + 5.5, y + 6, 3.4, 2, emi('#d8a23c'));
          p.disc(x + 5.5, y + 5, 1.6, 1.4, emi('#c8323a'));
        }
        bevel(p, x, y, 11, 9, CHROME[6], CHROME[2]);
        p.rect(x + 11, y + 2, 2, 5, GOLD[3]);
        p.set(x + 11, y + 3, NERO[0]);
        p.set(x + 12, y + 6, CHROME[6]);
      }
      p.rect(0, y + 9, TILE, 1, JADE[2]);
    }
    p.rect(0, 30, TILE, 2, NERO[1]);
  });
const autoHead = full((p) => {
  p.rect(0, 0, TILE, TILE, JADE[2]);
  p.rect(0, 24, TILE, 1, CHROME[6]);
  p.rect(0, 25, TILE, 4, ROSEG[1]);
  p.rect(0, 26, TILE, 2, ROSEG[2]);
  p.rect(0, 29, TILE, 1, CHROME[6]);
  p.rect(0, 30, TILE, 2, CHROME[2]);
});
const chromeTop = full((p) => {
  const rng = mulberry32(9691);
  for (let y = 0; y < TILE; y++) {
    let c = 3;
    for (let x = 0; x < TILE; x++) {
      if (rng() < 0.12) c = 2 + Math.floor(rng() * 2.4);
      p.set(x, y, CHROME[c]);
    }
  }
  bevel(p, 0, 0, TILE, TILE, CHROME[5], CHROME[1]);
});
const chrome = furn((p) => {
  p.rect(0, 16, TILE, 15, JADE[2]);
  for (const y of [16, 19, 22]) {
    p.rect(0, y, TILE, 2, CHROME[5]);
    p.rect(0, y + 1, TILE, 1, CHROME[2]);
  }
  p.rect(0, 25, TILE, 2, ROSEG[2]);
  p.rect(0, 28, TILE, 3, NERO[1]);
});
const bistro = furn((p) => {
  p.rect(0, 16, TILE, 3, CREAM[4]);
  p.rect(0, 16, TILE, 1, CREAM[5]);
  p.rect(0, 18, TILE, 1, CHROME[5]);
  p.rect(0, 19, TILE, 12, NERO[0]);
  p.rect(14, 19, 4, 9, CHROME[3]);
  p.rect(14, 19, 1, 9, CHROME[6]);
  p.rect(8, 28, 16, 3, CHROME[2]);
  p.rect(8, 28, 16, 1, CHROME[5]);
});
const bistroTop = full((p) => {
  marble(p, CREAM, 3, 9701, [CREAM[2], CREAM[1], STONE[4]], 2);
  bevel(p, 0, 0, TILE, TILE, CHROME[6], CHROME[2]);
  p.disc(9, 21, 5, 5, IVORY[5]);
  p.disc(9, 21, 3.4, 3.4, BURL[4]);
  p.rect(20, 5, 5, 5, CHROME[5]);
  p.rect(21, 6, 3, 3, IVORY[5]);
});
/** Blumenstiegen und Eimer: von der Seite nur Kisten und das, was über den Rand hängt */
const crates = (alt: boolean): Pix =>
  furn((p) => {
    p.rect(0, 16, TILE, 15, VERDE[1]);
    for (const x of [0, 16]) {
      wood(p, BURL, 4, 9711 + x, x + 1, 21, 14, 9, false);
      p.rect(x + 1, 25, 14, 1, BURL[0]);
      p.rect(x + 1, 21, 1, 9, BURL[1]);
    }
    foliage(p, alt ? 9713 : 9712, 16, 24, 90, alt ? [BLOOMS[2], BLOOMS[4]] : [BLOOMS[0], BLOOMS[1]], 14);
  });
const cratesTop = full((p) => {
  p.rect(0, 0, TILE, TILE, SOIL[1]);
  const rng = mulberry32(9721);
  for (let q = 0; q < 4; q++) {
    const B = BLOOMS[(q * 2 + 1) % 5];
    const x0 = (q & 1) * 16,
      y0 = (q >> 1) * 16;
    for (let k = 0; k < 40; k++) p.set(x0 + 1 + rng() * 14, y0 + 1 + rng() * 14, LEAF[2 + Math.floor(rng() * 3)]);
    for (let k = 0; k < 16; k++) {
      const x = x0 + 2 + rng() * 11,
        y = y0 + 2 + rng() * 11;
      p.rect(x, y, 2, 2, B[2]);
      p.set(x, y, B[3]);
      p.set(x + 1, y + 1, B[1]);
    }
    bevel(p, x0, y0, 16, 16, BURL[4], BURL[1]);
  }
});
const binding = furn((p) => {
  wood(p, IVORY, 2, 9731, 0, 16, TILE, 15);
  p.rect(0, 16, TILE, 2, IVORY[4]);
  for (const x of [1, 17]) bevel(p, x, 19, 14, 9, IVORY[4], IVORY[0]);
  for (const x of [7, 23]) p.rect(x, 21, 3, 1, GOLD[4]);
});
const bindingTop = full((p) => {
  wood(p, IVORY, 3, 9732, 0, 0, TILE, TILE, false);
  p.rect(4, 5, 12, 8, BLOOMS[1][3]);
  p.line(5, 12, 15, 6, BLOOMS[1][1]);
  p.rect(20, 4, 3, 9, CHROME[5]);
  p.disc(25, 21, 4, 4, OX[4]);
  p.disc(25, 21, 1.6, 1.6, IVORY[5]);
  for (let k = 0; k < 14; k++) p.set((k * 13 + 5) % 32, (k * 7 + 14) % 32, k & 1 ? LEAF[4] : BLOOMS[0][2]);
});
const desk = furn((p) => {
  speckle(p, STONE, 2, 9741, 0.08, 0, 16, TILE, 15);
  p.rect(0, 16, TILE, 2, STONE[4]);
  for (const x of [2, 18]) {
    bevel(p, x, 20, 12, 8, STONE[4], STONE[0]);
    p.rect(x + 4, 23, 4, 1, CHROME[5]);
  }
});
const deskTop = (alt: boolean): Pix =>
  full((p) => {
    speckle(p, STONE, 2, alt ? 9743 : 9742, 0.08);
    bevel(p, 0, 0, TILE, TILE, STONE[4], STONE[0]);
    const rng = mulberry32(alt ? 9745 : 9744);
    for (let y = 4; y < 14; y += 4) for (let x = 3; x < 29; x += 4) p.rect(x, y, 2, 2, [emi('#ff4a3a'), emi('#4affa0'), emi('#ffc24a'), CHROME[4], CHROME[3], CHROME[3]][Math.floor(rng() * 6)]);
    if (alt) {
      p.rect(4, 18, 14, 10, IVORY[4]);
      for (let k = 20; k < 27; k += 2) p.rect(5, k, 11, 1, STONE[4]);
      p.disc(25, 23, 3, 3, IVORY[5]);
      p.disc(25, 23, 2, 2, ROSEW[1]);
    } else for (let x = 4; x < 28; x += 5) {
      p.rect(x, 18, 1, 10, NERO[0]);
      p.rect(x - 1, 19 + Math.floor(rng() * 7), 3, 2, CHROME[5]);
    }
  });
/** Bildschirmwand: vier Röhren, auf jeder ein anderer Winkel des Hauses */
const crt = (alt: boolean): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, STONE[1]);
    const rng = mulberry32(alt ? 9752 : 9751);
    for (const [x, y] of [
      [1, 1],
      [17, 1],
      [1, 16],
      [17, 16],
    ]) {
      p.rect(x, y, 14, 13, NERO[1]);
      p.rect(x + 1, y + 1, 12, 10, CRTB[1]);
      for (let j = 0; j < 10; j += 2) p.rect(x + 1, y + 1 + j, 12, 1, CRTB[0]);
      const r = Math.floor(rng() * 4);
      if (r === 0) for (let k = 0; k < 5; k++) p.rect(x + 2 + k, y + 9 - k, 10 - k * 2, 1, CRTB[2]);
      else if (r === 1) {
        p.rect(x + 3, y + 3, 3, 7, CRTB[2]);
        p.rect(x + 9, y + 3, 3, 7, CRTB[2]);
        p.set(x + 7, y + 7, CRTB[3]);
        p.rect(x + 6, y + 8, 2, 3, CRTB[3]);
      } else if (r === 2) for (let k = 0; k < 26; k++) p.set(x + 1 + rng() * 12, y + 1 + rng() * 10, CRTB[rng() < 0.5 ? 2 : 3]);
      else {
        p.line(x + 1, y + 10, x + 6, y + 5, CRTB[2]);
        p.line(x + 13, y + 10, x + 7, y + 5, CRTB[2]);
        p.rect(x + 5, y + 2, 4, 3, CRTB[3]);
      }
      p.set(x + 12, y + 11, emi('#ff3a2a'));
    }
    p.rect(0, 30, TILE, 2, NERO[0]);
  });
const shine = furn((p) => {
  wood(p, ROSEW, 3, 9761, 0, 16, TILE, 15);
  bar(p, 0, 16, TILE, 1);
  p.rect(4, 20, 10, 8, ROSEW[1]);
  p.rect(18, 20, 10, 8, ROSEW[1]);
  p.disc(9, 22, 3, 1.4, GOLD[4]);
  p.disc(23, 22, 3, 1.4, GOLD[4]);
  p.rect(8, 23, 2, 5, GOLD[2]);
  p.rect(22, 23, 2, 5, GOLD[2]);
});

// ---------------------------------------------------------------- Portal und Fassade

const portal = (k: number): Pix =>
  full((p) => {
    marble(p, NERO, 2, 9801 + k, VEIN, 1);
    if (k === 2) {
      p.rect(0, 0, TILE, TILE, GOLD[1]);
      for (const cx of [0, 16, 32]) fan(p, cx, 28, 16, 12, GOLD, [GOLD[0], GOLD[1], GOLD[2], GOLD[3], GOLD[4]]);
      p.rect(0, 28, TILE, 4, NERO[1]);
      p.rect(0, 29, TILE, 2, GLOW[2]);
      return;
    }
    for (let x = 3; x < TILE; x += 9) {
      bar(p, x, 0, 3, TILE);
      p.rect(x + 3, 0, 1, TILE, NERO[0]);
      if (k === 1) for (let y = 4; y < TILE; y += 8) p.rect(x, y, 3, 3, GLOW[2]);
    }
    if (k === 0) {
      p.rect(0, 22, TILE, 10, NERO[1]);
      bar(p, 0, 21, TILE, 2);
      p.rect(0, 31, TILE, 1, INK);
    }
  });
const signband = full((p) => {
  marble(p, NERO, 1, 9811, VEIN, 1);
  bar(p, 0, 0, TILE, 1);
  bar(p, 0, 30, TILE, 2);
  for (let x = 2; x < TILE; x += 6) p.rect(x, 27, 2, 2, GLOW[2]);
});
const zigzag = full((p) => {
  p.rect(0, 0, TILE, TILE, NERO[2]);
  for (let y = 4; y < 28; y++) {
    for (let x = 0; x < TILE; x++) {
      const v = y - 4 + Math.abs((x % 16) - 8);
      const s = Math.floor(v / 4) % 3;
      if (s !== 2) p.set(x, y, v % 4 < 1 ? GOLD[4] : s ? JADE[2] : GOLD[2]);
    }
  }
  bar(p, 0, 1, TILE, 2);
  bar(p, 0, 28, TILE, 2);
});
const granite = (upper: boolean): Pix =>
  full((p) => {
    marble(p, NERO, 3, upper ? 9822 : 9821, [NERO[4], NERO[4], GOLD[2]], 2);
    p.rect(0, 0, TILE, 1, NERO[1]);
    p.rect(upper ? 16 : 0, 0, 1, TILE, NERO[1]);
    if (!upper) {
      bar(p, 0, 4, TILE, 1);
      p.rect(0, 27, TILE, 5, NERO[1]);
      p.rect(0, 27, TILE, 1, NERO[4]);
    }
  });
/** Schaukasten an der Straße: ein Hut, ein Kleid, warmes Licht */
const display = (alt: boolean): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, GOLD[2]);
    p.rect(2, 2, 28, 27, emi('#3a2114'));
    for (let y = 2; y < 29; y++) for (let x = 2; x < 30; x++) if (Math.hypot(x - 16, (y - 2) * 0.8) < 15) p.set(x, y, emi(y < 9 ? '#c98a3c' : '#7a4a22'));
    if (alt) {
      p.disc(16, 9, 2, 2.4, emi('#e8d6b8'));
      p.tri(16, 9, 9, 27, 23, 27, emi('#1f8f8a'));
      p.rect(14, 11, 5, 5, emi('#2fc0b8'));
      p.rect(9, 26, 15, 1, emi('#8ff0e0'));
    } else {
      for (const [x, y, c] of [
        [9, 18, '#c8323a'],
        [22, 14, '#e8e0d0'],
        [15, 24, '#3a4a9a'],
      ] as [number, number, string][]) {
        p.disc(x, y, 5, 1.4, emi(c));
        p.disc(x, y - 2, 2.8, 2.4, emi(c));
        p.rect(x, y + 1, 1, 27 - y, emi('#d9b060'));
      }
    }
    bevel(p, 1, 1, 30, 29, GOLD[5], GOLD[1]);
    p.rect(0, 30, TILE, 2, NERO[0]);
  });
const crown = full((p) => {
  p.rect(0, 0, TILE, TILE, NERO[1]);
  for (let x = 0; x < TILE; x += 8) {
    const h = [30, 24, 18, 24][x / 8];
    p.rect(x, TILE - h, 8, h, STONE[2]);
    p.rect(x, TILE - h, 1, h, STONE[4]);
    bar(p, x, TILE - h, 8, 2);
    p.rect(x + 3, 36 - h, 2, h - 6, GLOW[1]);
  }
});
/** Pfeiler und Fenster des Schafts: Kalkstein, dahinter hier und da noch Licht */
const shaft = full((p) => {
  speckle(p, STONE, 2, 9831, 0.12);
  for (const x of [4, 14, 24]) {
    p.rect(x, 0, 4, TILE, STONE[3]);
    p.rect(x, 0, 1, TILE, STONE[4]);
    p.rect(x + 4, 0, 1, TILE, STONE[0]);
  }
  p.rect(0, 0, TILE, 1, STONE[1]);
});
const facadeWin = (kind: number): Pix =>
  full((p) => {
    speckle(p, STONE, 1, 9841 + kind, 0.1);
    for (const x of [2, 17]) {
      p.rect(x, 3, 13, 20, NERO[0]);
      for (let y = 4; y < 22; y++) for (let i = 1; i < 12; i++) p.set(x + i, y, kind === 0 ? pick(DUSK, (i + y) % 14 < 2 ? 2 : 0.6) : kind === 1 ? emi(y < 9 ? '#f0c070' : '#b87a34') : emi(y % 2 ? '#c79a50' : '#8a6430'));
      if (kind === 1 && x === 17) {
        p.rect(x + 4, 13, 4, 9, NERO[1]);
        p.disc(x + 6, 11, 1.7, 1.9, NERO[1]);
      }
      p.rect(x + 6, 3, 1, 20, STONE[0]);
      p.rect(x, 12, 13, 1, STONE[0]);
      p.rect(x - 1, 23, 15, 2, STONE[4]);
    }
    // die Brüstung darunter: ein Relief
    p.rect(0, 25, TILE, 7, STONE[2]);
    for (let x = 0; x < TILE; x += 8) p.line(x, 30, x + 4, 26, STONE[4]);
    for (let x = 4; x < TILE; x += 8) p.line(x, 26, x + 4, 30, STONE[0]);
  });
const canopy = (lamp: boolean): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, GOLD[1]);
    for (let y = 0; y < TILE; y += 8) for (let x = 0; x < TILE; x += 8) bevel(p, x, y, 8, 8, GOLD[2], GOLD[0]);
    if (!lamp) {
      for (const [x, y] of [
        [4, 4],
        [20, 12],
        [12, 20],
        [28, 28],
      ]) p.disc(x, y, 1.4, 1.4, GLOW[2]);
      return;
    }
    for (let y = 4; y < TILE; y += 8) for (let x = 4; x < TILE; x += 8) {
      p.disc(x, y, 3, 3, GLOW[1]);
      p.disc(x, y, 1.8, 1.8, GLOW[3]);
    }
  });

// ---------------------------------------------------------------- Die Straße

/** Asphalt, regennass: Risse, Kiesel, und wo er spiegelt, etwas Blau */
const asphalt = (kind: 'a' | 'b' | 'line' | 'zebra' | 'hole'): Pix =>
  full((p) => {
    const n = tileNoise(9901, 4, 4);
    const rng = mulberry32(9902 + kind.length);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(ASPH, 1.6 + (rng() < 0.12 ? 1 : 0) + (n(x / TILE, y / TILE) > 0.6 ? -1 : 0)));
    if (kind === 'b') {
      let x = 4,
        y = 0;
      while (y < 32) {
        p.set(x, y, ASPH[0]);
        x += rng() < 0.6 ? 1 : 0;
        y += rng() < 0.7 ? 1 : 0;
      }
      p.disc(22, 22, 6, 4, ASPH[1]);
    } else if (kind === 'line') {
      p.rect(4, 14, 24, 4, TAXI[2]);
      for (let k = 0; k < 24; k++) p.set(4 + rng() * 24, 14 + rng() * 4, ASPH[2]);
    } else if (kind === 'zebra') {
      p.rect(4, 0, 24, TILE, IVORY[2]);
      for (let k = 0; k < 120; k++) p.set(4 + rng() * 24, rng() * 32, ASPH[3]);
    } else if (kind === 'hole') {
      p.disc(16, 16, 12, 12, STONE[0]);
      p.disc(16, 16, 11, 11, STONE[2]);
      for (let y = 6; y < 27; y += 3) for (let x = 6; x < 27; x += 3) if (Math.hypot(x - 16, y - 16) < 9) p.rect(x, y, 2, 2, STONE[(x + y) % 2 ? 3 : 1]);
      p.disc(16, 16, 3, 3, STONE[1]);
    }
  });
const paving = (alt: boolean): Pix =>
  full((p) => {
    speckle(p, STONE, 1, alt ? 9912 : 9911, 0.18);
    p.rect(0, 0, TILE, 1, STONE[0]);
    p.rect(0, 0, 1, TILE, STONE[0]);
    p.rect(1, 1, 30, 1, STONE[2]);
    p.rect(16, 0, 1, TILE, STONE[0]);
    if (alt) {
      p.disc(10, 20, 4, 2, STONE[0]);
      p.set(25, 9, IVORY[2]);
    }
  });
const kerb = full((p) => {
  speckle(p, STONE, 3, 9921, 0.14);
  p.rect(0, 0, TILE, 2, STONE[5]);
  p.rect(0, 0, 1, TILE, STONE[1]);
});
const grate = full((p) => {
  speckle(p, STONE, 1, 9931, 0.18);
  p.rect(2, 4, 28, 24, STONE[2]);
  for (let x = 4; x < 28; x += 3) p.rect(x, 6, 2, 20, NERO[0]);
  p.rect(3, 15, 26, 2, STONE[3]);
});
const brick = (kind: number): Pix =>
  full((p) => {
    const rng = mulberry32(9941 + kind);
    for (let y = 0; y < TILE; y += 4) {
      const o = (y / 4) & 1 ? 4 : 0;
      for (let x = -4; x < TILE; x += 8) {
        const c = 1 + Math.floor(rng() * 2.4);
        p.rect(x + o, y, 8, 4, BRICK[0]);
        p.rect(x + o, y, 7, 3, BRICK[c]);
        p.rect(x + o, y, 7, 1, BRICK[c + 1]);
      }
    }
    if (!kind) return;
    for (const x of [3, 18]) {
      const lit = kind === 2 && x === (3 as number);
      p.rect(x - 1, 5, 13, 20, STONE[2]);
      p.rect(x, 6, 11, 17, NERO[0]);
      for (let y = 7; y < 22; y++) for (let i = 1; i < 10; i++) p.set(x + i, y, lit ? emi(y < 12 ? '#f2c878' : '#c08a40') : pick(DUSK, (i + y) % 9 < 2 ? 1.6 : 0.4));
      if (lit) {
        p.rect(x + 1, 7, 2, 15, emi('#7a2a22'));
        p.rect(x + 8, 7, 2, 15, emi('#7a2a22'));
      }
      p.rect(x + 1, 14, 9, 1, STONE[1]);
      p.rect(x - 2, 23, 15, 2, STONE[3]);
    }
  });
/** Läden gegenüber */
const shop = (kind: 'bar' | 'pawn' | 'shut' | 'diner'): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, NERO[2]);
    if (kind === 'shut') {
      for (let y = 0; y < 30; y += 3) {
        p.rect(1, y, 30, 2, STONE[2]);
        p.rect(1, y, 30, 1, STONE[3]);
      }
      // jemand hat eine Dose geleert
      for (const [x, y] of [
        [8, 14],
        [12, 9],
        [16, 15],
        [20, 9],
        [24, 14],
      ]) p.disc(x, y, 2, 2, BLOOMS[1][2]);
      p.line(8, 14, 12, 9, BLOOMS[0][2]);
      p.line(12, 9, 16, 15, BLOOMS[0][2]);
      p.line(16, 15, 20, 9, BLOOMS[0][2]);
      p.line(20, 9, 24, 14, BLOOMS[0][2]);
    } else {
      const base = kind === 'bar' ? '#3a1230' : kind === 'pawn' ? '#4a3a10' : '#1a3a40';
      const hi = kind === 'bar' ? '#a83a78' : kind === 'pawn' ? '#d8a83a' : '#7ad0c8';
      p.rect(2, 3, 28, 20, emi(base));
      p.rect(2, 3, 28, 3, emi(hi));
      if (kind === 'bar') {
        for (let x = 4; x < 28; x += 3) p.rect(x, 9 + (x % 2), 2, 5, emi(['#c86a3a', '#6ac88a', '#d8c86a'][x % 3]));
        p.rect(3, 14, 26, 1, emi('#e8a0c8'));
        p.disc(10, 18, 2, 2.4, NERO[0]);
        p.rect(8, 20, 5, 3, NERO[0]);
        p.disc(21, 18, 2, 2.4, NERO[0]);
        p.rect(19, 20, 5, 3, NERO[0]);
      } else if (kind === 'pawn') {
        for (const x of [6, 14, 22]) p.disc(x + 1, 11, 2.4, 2.4, emi('#ffd25a'));
        p.rect(4, 17, 6, 5, emi('#8a5a28'));
        p.disc(20, 19, 3, 3, emi('#c8d0d8'));
        for (let x = 3; x < 30; x += 4) p.rect(x, 3, 1, 20, STONE[3]);
      } else {
        p.rect(3, 16, 26, 2, emi('#e8e0c8'));
        for (const x of [6, 13, 20]) {
          p.rect(x, 18, 1, 5, emi('#d8d8d8'));
          p.disc(x + 0.5, 18, 2, 1, emi('#c83a3a'));
        }
        p.rect(20, 9, 6, 6, emi('#f4f0e0'));
      }
      bevel(p, 1, 2, 30, 22, STONE[4], STONE[0]);
      p.rect(0, 24, TILE, 7, NERO[1]);
      p.rect(0, 24, TILE, 1, STONE[3]);
    }
    p.rect(0, 31, TILE, 1, INK);
  });
const awning = full((p) => {
  p.rect(0, 0, TILE, TILE, BRICK[1]);
  p.rect(0, 2, TILE, 9, NERO[2]);
  bevel(p, 0, 2, TILE, 9, STONE[3], STONE[0]);
  for (let x = 0; x < TILE; x += 8) {
    p.rect(x, 14, 4, 15, OX[3]);
    p.rect(x + 4, 14, 4, 15, IVORY[3]);
    p.disc(x + 2, 29, 2, 2, OX[2]);
    p.disc(x + 6, 29, 2, 2, IVORY[2]);
  }
  p.rect(0, 14, TILE, 1, IVORY[4]);
});
/** Taxi, einen halben Schritt hoch: Flanke mit Rad, Kühler, Heck – und die Kabine mit Fenstern */
const taxi = (part: 'end' | 'front' | 'back' | 'side' | 'wind' | 'hood' | 'top'): Pix =>
  full((p) => {
    const body = (y0: number, h: number): void => {
      p.rect(0, y0, TILE, h, TAXI[2]);
      p.rect(0, y0, TILE, 1, TAXI[4]);
      p.rect(0, y0 + 1, TILE, 1, TAXI[3]);
    };
    if (part === 'top' || part === 'hood') {
      body(0, TILE);
      bevel(p, 1, 1, 30, 30, TAXI[4], TAXI[1]);
      p.rect(0, 15, TILE, 1, TAXI[part === 'hood' ? 1 : 3]);
      if (part === 'hood') p.rect(0, 16, TILE, 1, CHROME[5]);
      return;
    }
    p.rect(0, 0, TILE, TILE, INK);
    if (part === 'side' || part === 'wind') {
      body(0, 3);
      p.rect(0, 3, TILE, 13, NERO[1]);
      for (let y = 4; y < 15; y++) for (let x = 1; x < 31; x++) p.set(x, y, pick(NAVY, (x + y) % 19 < 3 ? 4 : 1 + y / 10));
      if (part === 'side') {
        p.rect(14, 3, 3, 13, TAXI[2]);
        p.rect(0, 3, 1, 13, TAXI[1]);
      }
      body(16, 12);
      for (let x = 0; x < TILE; x += 4) for (let y = 0; y < 4; y += 2) p.rect(x + y, 19 + y, 2, 2, NERO[0]);
      p.rect(15, 16, 1, 12, TAXI[0]);
      p.rect(10, 24, 4, 1, CHROME[5]);
      p.rect(0, 28, TILE, 3, NERO[0]);
      return;
    }
    body(16, 12);
    if (part === 'end') {
      p.disc(16, 26, 7, 6, NERO[0]);
      p.disc(16, 27, 5, 4.6, NERO[2]);
      p.disc(16, 27, 2.6, 2.4, CHROME[5]);
      p.rect(0, 21, 6, 2, TAXI[1]);
    } else {
      p.rect(0, 25, TILE, 3, CHROME[4]);
      p.rect(0, 25, TILE, 1, CHROME[6]);
      if (part === 'front') {
        p.rect(9, 18, 23, 6, CHROME[1]);
        for (let x = 10; x < 32; x += 2) p.rect(x, 18, 1, 6, CHROME[5]);
        p.disc(4, 21, 3.4, 3.2, CHROME[5]);
        p.disc(4, 21, 2.6, 2.4, emi('#ffeeb8'));
      } else {
        p.rect(2, 18, 6, 5, emi('#ff3a2a'));
        p.rect(24, 18, 6, 5, emi('#ff3a2a'));
        p.rect(12, 19, 8, 4, IVORY[4]);
      }
    }
    p.rect(0, 28, TILE, 3, NERO[0]);
  });
const van = (part: 'front' | 'back' | 'side' | 'side2' | 'top' | 'head'): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, NERO[3]);
    speckle(p, NERO, 3, 9961, 0.05);
    if (part === 'top') {
      bevel(p, 0, 0, TILE, TILE, NERO[5], NERO[1]);
      for (let x = 5; x < 30; x += 7) p.rect(x, 2, 1, 28, NERO[1]);
      return;
    }
    p.rect(0, 0, TILE, 1, NERO[5]);
    if (part === 'head') return;
    if (part === 'front') {
      p.rect(2, 2, 28, 10, NERO[0]);
      for (let y = 3; y < 11; y++) for (let x = 3; x < 29; x++) p.set(x, y, pick(NAVY, (x + y) % 17 < 3 ? 4 : 1.4));
      for (const x of [2, 25]) {
        p.disc(x + 2.5, 19, 3, 3, CHROME[4]);
        p.disc(x + 2.5, 19, 2.2, 2.2, emi('#fff0c0'));
      }
      for (let y = 17; y < 23; y += 2) p.rect(9, y, 14, 1, CHROME[3]);
    } else if (part === 'back') {
      p.rect(15, 1, 2, 24, NERO[0]);
      p.rect(12, 14, 2, 4, CHROME[4]);
      p.rect(1, 18, 4, 5, emi('#ff3020'));
      p.rect(27, 18, 4, 5, emi('#ff3020'));
      write(p, 'EXP', 7, 6, STONE[4]);
    } else {
      if (part === 'side') {
        // was darauf steht, hat jemand schlecht überklebt
        write(p, 'EIL', 2, 6, STONE[5]);
        p.rect(20, 5, 9, 7, STONE[3]);
        p.disc(16, 26, 6.6, 6, INK);
        p.disc(16, 27, 5, 4.4, NERO[1]);
        p.disc(16, 27, 2.4, 2.2, CHROME[4]);
      } else {
        p.rect(4, 3, 24, 21, NERO[2]);
        bevel(p, 4, 3, 24, 21, NERO[5], NERO[0]);
        p.rect(24, 13, 3, 1, CHROME[5]);
      }
    }
    p.rect(0, 24, TILE, 1, OX[4]);
    p.rect(0, 28, TILE, 4, INK);
    if (part === 'side') {
      p.disc(16, 27, 5, 4.4, NERO[1]);
      p.disc(16, 27, 2.4, 2.2, CHROME[4]);
    }
  });
const bollard = furn((p) => {
  marble(p, NERO, 3, 9971, VEIN, 1, 0, 16, TILE, 15);
  bar(p, 0, 16, TILE, 2);
  p.rect(0, 21, TILE, 2, GLOW[2]);
  bar(p, 0, 23, TILE, 1);
});
const riser = full((p) => {
  marble(p, NERO, 3, 9981, VEIN, 1);
  bar(p, 0, 0, TILE, 2);
  p.rect(0, 2, TILE, 1, NERO[0]);
});
const gallery = full((p) => {
  // Tafelbild der Gründer: drei Köpfe im Relief
  marble(p, NERO, 2, 9991, VEIN, 1);
  bevel(p, 2, 4, 28, 22, GOLD[4], GOLD[1]);
  p.rect(3, 5, 26, 20, GOLD[1]);
  for (const x of [8, 16, 24]) {
    p.disc(x, 13, 3, 4, GOLD[3]);
    p.disc(x - 0.8, 12, 1.8, 2.6, GOLD[4]);
    p.rect(x - 3, 18, 7, 6, GOLD[2]);
    p.rect(x - 3, 9, 6, 1, GOLD[5]);
  }
});

export function erdgeschossTiles(list: Pix[]): void {
  const set: [number, Pix][] = [
    [T.E0_DADO, dado(false)], [T.E0_DADO2, dado(true)], [T.E0_NERO, nero(false)], [T.E0_NERO_UP, nero(true)], [T.E0_SCONCE, sconce(false)], [T.E0_FRIEZE, frieze],
    [T.E0_CLERE, clere(0)], [T.E0_CLERE2, clere(1)], [T.E0_CLERE_UP, clereUp], [T.E0_PIER, pier(false)], [T.E0_PIER_UP, pier(true)], [T.E0_CORNICE, cornice],
    [T.E0_AISLE_TOP, aisleTop], [T.E0_ONYX, onyx], [T.E0_GALLERY, gallery],
    [T.E0_COL_BASE, column('base')], [T.E0_COL, column('shaft')], [T.E0_COL_RING, column('ring')], [T.E0_COL_CAP, column('cap')], [T.E0_COL_TOP, column('top')],
    [T.E0_HALL, slabFloor(false)], [T.E0_HALL2, slabFloor(true)], [T.E0_HALL_DIA, diamond], [T.E0_HALL_EDGE_Z, edge(false)], [T.E0_HALL_EDGE_X, edge(true)],
    [T.E0_CARPET, carpet(0)], [T.E0_CARPET_L, carpet(-1)], [T.E0_CARPET_R, carpet(1)], [T.E0_TREAD, tread], [T.E0_STAIRFRONT, stairfront], [T.E0_ASHLAR, ashlar], [T.E0_RISER, riser],
    [T.E0_COFFER, coffer(0)], [T.E0_COFFER2, coffer(1)], [T.E0_COFFER_LAMP, coffer(2)], [T.E0_AISLE_CEIL, leafCeil(false)], [T.E0_AISLE_LAMP, leafCeil(true)],
    [T.E0_ONYX_FLOOR, onyxFloor(false)], [T.E0_ONYX_FLOOR2, onyxFloor(true)],
    [T.E0_LIFT_WALL, liftWall(0)], [T.E0_LIFT_WALL_UP, liftWall(1)], [T.E0_LIFT_TOP, liftWall(2)], [T.E0_LIFT_SCONCE, sconce(true)],
    [T.E0_LDOOR_L, liftDoor(false, false)], [T.E0_LDOOR_R, liftDoor(true, false)], [T.E0_LDOOR_UL, liftDoor(false, true)], [T.E0_LDOOR_UR, liftDoor(true, true)],
    [T.E0_LIFT_FLOOR, liftFloor(false)], [T.E0_LIFT_FLOOR2, liftFloor(true)], [T.E0_LIFT_CEIL, liftCeil(false)], [T.E0_LIFT_LAMP, liftCeil(true)],
    [T.E0_TRELLIS, trellis(false)], [T.E0_TRELLIS2, trellis(true)], [T.E0_IRON, iron(false)], [T.E0_IVY, iron(true)], [T.E0_GLASSROOF, glassRoof(false)], [T.E0_GLASSROOF2, glassRoof(true)],
    [T.E0_MOSAIC, mosaic(false)], [T.E0_MOSAIC2, mosaic(true)], [T.E0_ROSEWOOD, rosewood(false)], [T.E0_ROSEWOOD_UP, rosewood(true)], [T.E0_PIGEON, pigeon],
    [T.E0_WOOD_CEIL, woodCeil(false)], [T.E0_WOOD_LAMP, woodCeil(true)], [T.E0_HERRING, herring], [T.E0_FLORA, flora(false)], [T.E0_FLORA_UP, flora(true)], [T.E0_FLORA_FLOOR, check(true)],
    [T.E0_BURL, burlWall(false)], [T.E0_BURL_UP, burlWall(true)], [T.E0_SKYLINE, skyline], [T.E0_TERRAZZO, terrazzo(false)], [T.E0_TERRAZZO2, terrazzo(true)],
    [T.E0_JADE, jade(false)], [T.E0_JADE_UP, jade(true)], [T.E0_CHECK, check(false)], [T.E0_CHECK2, check(true)], [T.E0_CREAM_CEIL, creamCeil(false)], [T.E0_CREAM_LAMP, creamCeil(true)],
    [T.E0_GUARD, guard(false)], [T.E0_GUARD_UP, guard(true)], [T.E0_TIN, tin(false)], [T.E0_TIN_LAMP, tin(true)], [T.E0_LINO, lino], [T.E0_JAMB, jamb], [T.E0_CAB, cab(false)], [T.E0_CAB_UP, cab(true)],
    [T.E0_BASIN, basin], [T.E0_BED, bed], [T.E0_BED_TOP, bedTop(false)], [T.E0_BED_TOP2, bedTop(true)], [T.E0_KIOSK, kiosk], [T.E0_KIOSK_TOP, kioskTop(false)], [T.E0_KIOSK_TOP2, kioskTop(true)],
    [T.E0_PRESS, press(false)], [T.E0_PRESS2, press(true)], [T.E0_WOODTOP, woodTop], [T.E0_HEAD, head], [T.E0_INFO, info], [T.E0_INFO_TOP, infoTop], [T.E0_BALUSTER, baluster], [T.E0_RAIL, rail],
    [T.E0_CLUB, club], [T.E0_CLUB_TOP, clubTop], [T.E0_TABLE, table], [T.E0_TABLE_TOP, tableTop], [T.E0_PLINTH, plinth], [T.E0_TRUNK, trunk(false)], [T.E0_TRUNK2, trunk(true)], [T.E0_TRUNK_TOP, trunkTop],
    [T.E0_COUNTER, counter], [T.E0_COATS, coats(false)], [T.E0_COATS2, coats(true)], [T.E0_BOOTH, booth], [T.E0_BENCH, bench], [T.E0_BENCH_TOP, benchTop],
    [T.E0_AUTO, automat(0)], [T.E0_AUTO2, automat(1)], [T.E0_AUTO3, automat(2)], [T.E0_AUTO_HEAD, autoHead], [T.E0_CHROME, chrome], [T.E0_CHROME_TOP, chromeTop], [T.E0_BISTRO, bistro], [T.E0_BISTRO_TOP, bistroTop],
    [T.E0_CRATES, crates(false)], [T.E0_CRATES2, crates(true)], [T.E0_CRATES_TOP, cratesTop], [T.E0_BINDING, binding], [T.E0_BINDING_TOP, bindingTop],
    [T.E0_DESK, desk], [T.E0_DESK_TOP, deskTop(false)], [T.E0_DESK_TOP2, deskTop(true)], [T.E0_CRT, crt(false)], [T.E0_CRT2, crt(true)], [T.E0_SHINE, shine],
    [T.E0_PORTAL, portal(0)], [T.E0_PORTAL_UP, portal(1)], [T.E0_PORTAL_TOP, portal(2)], [T.E0_SIGNBAND, signband], [T.E0_ZIGZAG, zigzag], [T.E0_GRANITE, granite(false)], [T.E0_GRANITE_UP, granite(true)],
    [T.E0_DISPLAY, display(false)], [T.E0_DISPLAY2, display(true)], [T.E0_CROWN, crown], [T.E0_SHAFT_EXT, shaft], [T.E0_WIN_DARK, facadeWin(0)], [T.E0_WIN_LIT, facadeWin(1)], [T.E0_WIN_LIT2, facadeWin(2)],
    [T.E0_CANOPY, canopy(false)], [T.E0_CANOPY_LAMP, canopy(true)], [T.E0_SILL, granite(false)], [T.E0_BRASS, rail],
    [T.E0_ASPHALT, asphalt('a')], [T.E0_ASPHALT2, asphalt('b')], [T.E0_ASPHALT_LINE, asphalt('line')], [T.E0_CROSSWALK, asphalt('zebra')], [T.E0_MANHOLE, asphalt('hole')],
    [T.E0_PAVING, paving(false)], [T.E0_PAVING2, paving(true)], [T.E0_KERB, kerb], [T.E0_GRATE, grate], [T.E0_BRICK, brick(0)], [T.E0_BRICK_WIN, brick(1)], [T.E0_BRICK_LIT, brick(2)],
    [T.E0_SHOP_BAR, shop('bar')], [T.E0_SHOP_PAWN, shop('pawn')], [T.E0_SHUTTER, shop('shut')], [T.E0_SHOP_DINER, shop('diner')], [T.E0_AWNING, awning],
    [T.E0_TAXI_END, taxi('end')], [T.E0_TAXI_FRONT, taxi('front')], [T.E0_TAXI_BACK, taxi('back')], [T.E0_TAXI_SIDE, taxi('side')], [T.E0_TAXI_WIND, taxi('wind')], [T.E0_TAXI_HOOD, taxi('hood')], [T.E0_TAXI_TOP, taxi('top')],
    [T.E0_VAN_FRONT, van('front')], [T.E0_VAN_BACK, van('back')], [T.E0_VAN_SIDE, van('side')], [T.E0_VAN_SIDE2, van('side2')], [T.E0_VAN_TOP, van('top')], [T.E0_VAN_HEAD, van('head')], [T.E0_BOLLARD, bollard],
  ];
  for (const [i, p] of set) list[i] = p;
}
