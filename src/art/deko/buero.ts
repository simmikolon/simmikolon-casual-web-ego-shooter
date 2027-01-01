// Corvin Tower: Büro, Weihnachtsfeier und was davon übrig ist. Alles gezeichnet mit 64 Bildpunkten je Schritt, das Licht kommt von links oben.
import { Pix, emi, hex, ramp, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { G, GLYPH_H, GLYPH_W } from '../font';
import type { Deko } from './werkzeug';

const STAHL = ramp('#121519', '#20252c', '#313842', '#46505b', '#616d79', '#85929d', '#b0bcc5');
const PLASTIK = ramp('#0a0b0e', '#14161b', '#20242b', '#2f353e', '#454d58', '#67717d');
const WEISS = ramp('#4d545b', '#747d85', '#9ba4ab', '#c0c7cc', '#dfe3e5', '#f6f7f7');
const BLATT = ramp('#081a10', '#0f2c19', '#184426', '#256034', '#3a8046', '#63a85c');
const TANNE = ramp('#06150f', '#0a2318', '#103524', '#184a31', '#236340', '#3d8455');
const GOLD = ramp('#3d2a0e', '#6b4c19', '#9a7126', '#c8983a', '#ecc664', '#fff0b0');
const ANZUG = ramp('#07090d', '#0f1319', '#191f28', '#262e3a', '#37414f', '#4d5867');
const HEMD = ramp('#5d5f62', '#8b8e91', '#b6b9ba', '#d8dada', '#efefec');
const HAUT = ramp('#4a3630', '#75574b', '#9c7a69', '#bd9a86', '#d6b8a3');
const HAAR = ramp('#0b0706', '#1c120e', '#312019', '#493126');
const BLUT = ramp('#22060a', '#3e090d', '#5e1014', '#84191d');
const KRAWATTE = ramp('#0c2c38', '#15495c', '#226d86');
const HOLZ = ramp('#170b07', '#2c160d', '#472717', '#653b22', '#875533');
const UMRISS = hex('#050608');

export const bild = (w: number, h: number, f: (p: Pix) => void, rand = true): Pix => {
  const p = new Pix(w, h);
  f(p);
  if (rand) p.outline(UMRISS);
  return p;
};
export const kiste = (p: Pix, x: number, y: number, w: number, h: number, R: Col[], t = 3): void => {
  p.rect(x, y, w, h, R[t]);
  p.rect(x, y, w, 1, R[Math.min(R.length - 1, t + 2)]);
  p.rect(x, y, 1, h, R[Math.min(R.length - 1, t + 1)]);
  p.rect(x, y + h - 1, w, 1, R[Math.max(0, t - 2)]);
  p.rect(x + w - 1, y, 1, h, R[Math.max(0, t - 1)]);
};

/** Schrift aus dem Zeichensatz des Spiels, s Punkte je Bildpunkt */
export function schrift(p: Pix, text: string, x: number, y: number, s: number, c: (x: number, y: number) => Col | null): void {
  for (const ch of text) {
    const g = G[ch];
    if (g) for (let j = 0; j < GLYPH_H; j++) for (let i = 0; i < GLYPH_W; i++) if ((g[j] >> (GLYPH_W - 1 - i)) & 1) for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) {
      const X = x + i * s + a,
        Y = y + j * s + b,
        f = c(X, Y);
      if (f !== null) p.set(X, Y, f);
    }
    x += (GLYPH_W + 1) * s;
  }
}
export const breite = (text: string, s: number): number => text.length * (GLYPH_W + 1) * s - s;

// ---------------------------------------------------------------- Schreibtisch

function monitor(art: number): Pix {
  return bild(38, 34, (p) => {
    p.rect(16, 24, 6, 6, PLASTIK[2]);
    p.rect(10, 30, 18, 3, PLASTIK[3]);
    kiste(p, 1, 1, 36, 24, PLASTIK, 2);
    if (art === 0) {
      // Fehlermeldung
      p.rect(3, 3, 32, 20, emi('#0f3fb0'));
      for (let y = 6; y < 20; y += 3) p.rect(6, y, 10 + ((y * 7) % 16), 1, emi('#d8e8ff'));
    } else if (art === 1) {
      p.rect(3, 3, 32, 20, emi('#04261a'));
      for (let y = 5; y < 22; y += 2) p.rect(5, y, 4 + ((y * 11) % 22), 1, emi('#3dffa0'));
    } else {
      // gesprungen und dunkel
      p.rect(3, 3, 32, 20, hex('#0a0d12'));
      for (const [a, b] of [[4, 20], [14, 4], [33, 7], [30, 21], [20, 22]]) p.line(20, 12, a, b, hex('#56626e'));
      p.rect(18, 10, 4, 4, BLUT[2]);
    }
  });
}

const stuhl = (): Pix =>
  bild(44, 70, (p) => {
    for (const x of [8, 22, 36]) p.line(22, 56, x, 65, STAHL[4]), p.line(22, 57, x, 66, STAHL[2]), p.disc(x, 67, 2.5, 2.5, PLASTIK[1]);
    p.rect(20, 44, 4, 13, STAHL[3]);
    p.ball(22, 41, 18, 6, PLASTIK);
    for (let y = 4; y < 36; y++) for (let x = 7; x < 37; x++) {
      const e = ((x - 22) / 15) ** 4 + ((y - 20) / 17) ** 4;
      if (e < 1) p.set(x, y, e > 0.72 ? PLASTIK[4] : (x + y) & 1 ? PLASTIK[2] : PLASTIK[1]);
    }
    for (const x of [3, 38]) p.rect(x, 26, 3, 12, PLASTIK[3]), p.rect(x - 1, 25, 5, 3, PLASTIK[5]);
  });
const stuhlUm = (): Pix =>
  bild(74, 40, (p) => {
    p.ball(46, 27, 8, 12, PLASTIK);
    for (let y = 18; y < 38; y++) for (let x = 6; x < 42; x++) {
      const e = ((x - 24) / 18) ** 4 + ((y - 28) / 9) ** 4;
      if (e < 1) p.set(x, y, e > 0.72 ? PLASTIK[4] : (x + y) & 1 ? PLASTIK[2] : PLASTIK[1]);
    }
    p.rect(52, 25, 10, 4, STAHL[3]);
    for (const y of [8, 26, 37]) p.line(62, 27, 69, y, STAHL[4]), p.disc(70, y, 2.5, 2.5, PLASTIK[2]);
  });

// ---------------------------------------------------------------- Grün

function pflanze(palme: boolean): Pix {
  const rng = mulberry32(palme ? 41 : 43);
  return bild(80, palme ? 124 : 104, (p) => {
    const H = p.h;
    if (palme) {
      p.capsule(40, H - 2, 38, 52, 3, 2, HOLZ);
      for (let i = 0; i < 13; i++) {
        const a = -Math.PI * (0.02 + (i / 12) * 0.96),
          l = 32 + rng() * 8;
        let x = 38,
          y = 50,
          vx = Math.cos(a),
          vy = Math.sin(a) * 1.1;
        for (let k = 0; k < l; k++) {
          x += vx;
          y += vy;
          vy += 0.042;
          const w = Math.sin((k / l) * Math.PI) * 5;
          for (let s = -w; s <= w; s++) if ((Math.floor(s + k) & 1) === 0 || Math.abs(s) < 1) p.set(x + s * 0.3, y + Math.abs(s) * 0.9, BLATT[Math.abs(s) < 1 ? 4 : i % 3 === 0 ? 1 : 2 + (k & 1)]);
        }
      }
    } else {
      p.capsule(40, H - 2, 34, 60, 2.5, 2, HOLZ);
      p.capsule(39, 76, 50, 48, 2, 1.5, HOLZ);
      for (let i = 0; i < 90; i++) {
        const a = rng() * 6.283,
          r = Math.sqrt(rng()),
          x = 40 + Math.cos(a) * r * 33,
          y = 38 + Math.sin(a) * r * 34;
        p.ball(x, y, 4 + rng() * 3, 2.5 + rng() * 2, r > 0.75 && rng() < 0.4 ? HOLZ : BLATT.slice(y > 46 ? 0 : 1, y > 46 ? 4 : 6));
      }
    }
  });
}

/** Der Baum der Weihnachtsfeier: Kugeln, Lichter – und an der Spitze steckt kein Stern */
function baum(f: number): Pix {
  const rng = mulberry32(47);
  const p = new Pix(160, 250);
  p.rect(73, 226, 14, 20, HOLZ[2]);
  p.rect(73, 226, 4, 20, HOLZ[3]);
  kiste(p, 60, 238, 40, 11, GOLD, 2);
  for (let s = 0; s < 7; s++) {
    const y0 = 20 + s * 27,
      w = 20 + s * 9.4,
      h = 46;
    for (let y = 0; y < h; y++) {
      const b = (y / h) * w;
      for (let x = -b; x <= b; x++) {
        const k = Math.sin(x * 0.9 + y * 0.55 + s) + Math.sin(x * 0.37 - y * 1.1);
        if (y > h - 7 && k > 0.5) continue;
        p.set(80 + x, y0 + y, TANNE[Math.max(0, Math.min(5, Math.floor(2.6 + k * 0.9 - (x / (b + 1)) * 1.1 - (y / h) * 0.9 + (y < 6 ? -1 : 0))))]);
      }
    }
  }
  p.outline(UMRISS);
  // Ketten und Kugeln
  const F = ['#ffcf5a', '#4fd8ff', '#ff5ad0', '#7dff8a', '#ffffff'];
  for (let s = 0; s < 8; s++) {
    const y0 = 48 + s * 23,
      w = (y0 - 14) * 0.37;
    for (let i = 0; i <= 11; i++) {
      const u = i / 11,
        x = 80 - w + u * w * 2,
        y = y0 + Math.sin(u * Math.PI) * 9;
      if (!p.has(Math.round(x), Math.round(y))) continue;
      const an = (i + s + f) % 3 !== 0;
      p.rect(Math.round(x), Math.round(y), 3, 3, an ? emi(F[(i + s * 2) % 5]) : hex('#2c3a30'));
      if (an) p.set(Math.round(x) + 1, Math.round(y) + 1, emi('#ffffff'));
    }
    for (let i = 0; i < 3; i++) {
      const x = 80 + (rng() - 0.5) * w * 1.6,
        y = y0 + 8 + rng() * 10;
      if (p.has(Math.round(x), Math.round(y) + 4)) p.ball(x, y, 4, 4, i === 1 ? GOLD : i === 2 ? ramp('#1a2a4a', '#2c4a80', '#4f7fc0', '#a8d0ff') : ramp('#3a0c2a', '#6c1a50', '#a83a84', '#f0a0d8'));
    }
  }
  // auf der Spitze sitzt ein Schädel
  p.ball(80, 17, 10, 10, HEMD);
  p.rect(74, 23, 12, 6, HEMD[2]);
  for (const x of [75, 82]) p.rect(x, 15, 4, 5, UMRISS), p.set(x + 1, 17, emi('#ffd24a')), p.set(x + 2, 17, emi('#ffd24a'));
  for (let x = 75; x < 86; x += 2) p.rect(x, 25, 1, 4, UMRISS);
  for (const [x, l] of [[76, 16], [84, 24], [80, 10]]) p.rect(x, 28, 2, l, BLUT[2]);
  return p;
}

const geschenke = (): Pix =>
  bild(84, 44, (p) => {
    const F = [ramp('#14253e', '#22406a', '#3767a0', '#6e9fd6'), ramp('#3a2a0c', '#6e5219', '#a8802c', '#e0b850'), ramp('#123023', '#1e4f39', '#2f7a57', '#62b48a')];
    for (const [x, y, w, h, c, b] of [[4, 20, 26, 23, 0, 0xe8e8ee], [46, 12, 32, 31, 1, 0x5a1030], [26, 28, 24, 15, 2, 0xe8c860]]) {
      kiste(p, x, y, w, h, F[c], 1);
      p.rect(x + (w >> 1) - 2, y, 4, h, b);
      p.rect(x, y + (h >> 1) - 1, w, 3, b);
      p.disc(x + (w >> 1) - 4, y - 2, 4, 2.5, b);
      p.disc(x + (w >> 1) + 4, y - 2, 4, 2.5, b);
    }
    // aus dem großen läuft etwas
    for (let i = 0; i < 20; i++) p.rect(56 + i, 42 - (i % 3), 1, 2, BLUT[2]);
    for (const x of [60, 66, 71]) p.rect(x, 30, 2, 12, BLUT[3]);
  });

// ---------------------------------------------------------------- Geräte und Lampen

const stehlampe = (): Pix =>
  bild(36, 112, (p) => {
    p.rect(17, 34, 2, 74, STAHL[5]);
    p.disc(18, 108, 11, 3, STAHL[2]);
    for (let y = 4; y < 36; y++) {
      const w = 9 + (y - 4) * 0.22;
      for (let x = -w; x <= w; x++) p.set(18 + x, y, emi(Math.abs(x) < w * 0.45 ? '#fff0c4' : Math.abs(x) < w * 0.8 ? '#ffd083' : '#c9883a'));
    }
  });

/** Deckenleuchte am Seil (hängt von der Decke) */
const haengelampe = (): Pix =>
  bild(48, 60, (p) => {
    p.rect(23, 0, 2, 36, PLASTIK[1]);
    for (let y = 0; y < 14; y++) for (let x = -(6 + y); x <= 6 + y; x++) p.set(24 + x, 34 + y, PLASTIK[x < -y * 0.5 ? 4 : x < y * 0.5 ? 2 : 1]);
    for (let x = -18; x <= 18; x++) for (let y = 0; y < 4 - Math.abs(x) / 7; y++) p.set(24 + x, 48 + y, emi(Math.abs(x) < 9 ? '#fff6d8' : '#ffd27e'));
  });

const spender = (): Pix =>
  bild(34, 84, (p) => {
    kiste(p, 5, 34, 24, 48, WEISS, 3);
    p.rect(9, 42, 16, 12, WEISS[0]);
    p.rect(11, 42, 4, 4, emi('#4fb8ff'));
    p.rect(19, 42, 4, 4, emi('#ff8a4a'));
    for (let y = 2; y < 34; y++) for (let x = 7; x < 27; x++) if (y > 5 || Math.abs(x - 17) < 7) p.set(x, y, ramp('#123a52', '#1f5f80', '#3a8fb4', '#8fd4ea')[x < 10 ? 3 : x < 20 ? (y < 14 ? 2 : 1) : 0]);
    // im Wasser treibt Blut
    for (let i = 0; i < 40; i++) p.set(12 + (i * 7) % 12, 16 + (i * 5) % 16, BLUT[2 + (i & 1)]);
  });

function automat(f: number): Pix {
  return bild(68, 124, (p) => {
    kiste(p, 1, 1, 66, 122, ramp('#08121e', '#0d1f33', '#15324f', '#1f4870', '#2f6a9c'), 2);
    p.rect(5, 6, 44, 84, emi('#0d5f8a'));
    const F = ['#ffd24a', '#ff6ad0', '#6dff9c', '#ffffff', '#ff9a4a', '#8fd0ff'];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) if ((r * 5 + c * 3) % 7 !== 2) p.rect(7 + c * 8, 9 + r * 16, 6, 11, emi(F[(r * 2 + c) % 6])), p.rect(7 + c * 8, 13 + r * 16, 6, 3, emi('#123a5a'));
      p.rect(5, 20 + r * 16, 44, 2, STAHL[2]);
    }
    p.rect(52, 20, 11, 22, PLASTIK[1]);
    p.rect(53, 22, 9, 4, emi(f ? '#6dffb0' : '#1c6a48'));
    for (let i = 0; i < 9; i++) p.rect(53 + (i % 3) * 3, 29 + Math.floor(i / 3) * 4, 2, 2, STAHL[5]);
    p.rect(9, 97, 38, 14, PLASTIK[0]);
    for (const [x, y] of [[20, 40], [34, 62]]) for (const [a, b] of [[-14, -9], [12, -14], [16, 8], [-8, 15], [2, 19]]) p.line(x, y, x + a, y + b, emi('#c8f0ff'));
  });
}

const kopierer = (): Pix =>
  bild(72, 76, (p) => {
    kiste(p, 4, 22, 62, 52, WEISS, 2);
    kiste(p, 2, 14, 66, 9, WEISS, 3);
    p.rect(6, 12, 48, 2, emi('#b8ffdc'));
    for (const y of [36, 48, 60]) p.rect(8, y, 54, 1, WEISS[0]), p.rect(28, y + 4, 14, 2, WEISS[0]);
    p.rect(50, 26, 12, 6, PLASTIK[1]);
    p.rect(51, 27, 6, 4, emi('#44ffa8'));
    for (let i = 0; i < 4; i++) p.rect(58 + i * 2, 20 - i * 2, 12, 2, WEISS[5 - (i & 1)]);
  });

const warnschild = (): Pix =>
  bild(32, 48, (p) => {
    p.tri(16, 2, 4, 46, 28, 46, GOLD[4]);
    p.tri(16, 8, 9, 42, 23, 42, hex('#ffd83a'));
    p.disc(17, 20, 2, 2, UMRISS);
    p.line(16, 23, 14, 30, UMRISS);
    p.line(15, 23, 13, 30, UMRISS);
    p.line(14, 30, 20, 35, UMRISS);
    p.line(14, 30, 11, 35, UMRISS);
    p.line(16, 25, 21, 24, UMRISS);
  });

// ---------------------------------------------------------------- Schilder

export function neon(text: string, c: string, s = 3, rahmen = false): Pix {
  const w = breite(text, s) + 14,
    h = GLYPH_H * s + 14;
  const p = new Pix(w, h);
  if (rahmen) {
    kiste(p, 0, 0, w, h, PLASTIK, 1);
    for (let x = 3; x < w - 3; x++) p.set(x, 3, emi(c)), p.set(x, h - 4, emi(c));
    for (let y = 3; y < h - 3; y++) p.set(3, y, emi(c)), p.set(w - 4, y, emi(c));
  }
  schrift(p, text, 8, 8, s, () => hex('#0a0a10'));
  schrift(p, text, 7, 7, s, (_, y) => emi(y < 7 + GLYPH_H * s * 0.5 ? '#ffffff' : c));
  return p;
}

/** Etagennummer: große Ziffern aus Messing auf dunklem Grund, dahinter glimmt eine Leiste */
export function etage(text: string): Pix {
  const s = 9,
    w = breite(text, s) + 30,
    h = GLYPH_H * s + 30;
  const p = new Pix(w, h);
  kiste(p, 0, 0, w, h, ramp('#06070a', '#0c0e13', '#14171e', '#20252e'), 1);
  for (let x = 4; x < w - 4; x++) p.set(x, h - 6, emi('#ffc46a')), p.set(x, h - 5, emi('#a8641e'));
  schrift(p, text, 17, 15, s, () => hex('#000000'));
  schrift(p, text, 15, 12, s, (x, y) => GOLD[(x + y) % 23 < 4 ? 5 : y < 30 ? 4 : y < 52 ? 3 : 2]);
  return p;
}

const firma = (): Pix => {
  const p = new Pix(300, 68);
  schrift(p, 'CORVIN', 46, 6, 6, () => hex('#1a120a'));
  schrift(p, 'CORVIN', 44, 3, 6, (_, y) => (y < 18 ? emi('#fff2c8') : emi('#ffc668')));
  schrift(p, 'HOLDINGS', 102, 50, 2, () => GOLD[4]);
  // ein Rabe
  p.tri(4, 18, 40, 8, 26, 34, GOLD[3]);
  p.tri(14, 20, 36, 14, 20, 50, GOLD[2]);
  p.ball(34, 13, 6, 6, GOLD);
  p.tri(38, 10, 46, 15, 38, 17, GOLD[5]);
  p.set(35, 12, UMRISS);
  return p;
};

function blutschrift(zeilen: string[], s = 4): Pix {
  const rng = mulberry32(zeilen[0].length * 7 + 51);
  const w = Math.max(...zeilen.map((z) => breite(z, s))) + 10;
  const p = new Pix(w, zeilen.length * (GLYPH_H + 2) * s + 34);
  zeilen.forEach((z, n) => {
    schrift(p, z, 4 + Math.floor(rng() * 4), 3 + n * (GLYPH_H + 2) * s, s, (x, y) => (rng() < 0.08 ? null : BLUT[(x * 3 + y) % 7 < 3 ? 3 : 2]));
  });
  for (let i = 0; i < 16; i++) {
    const x = Math.floor(rng() * w);
    let y = 0;
    for (let k = p.h - 30; k > 0; k--) if (p.has(x, k)) {
      y = k;
      break;
    }
    if (y) for (let k = 0, l = 6 + rng() * 22; k < l; k++) p.set(x, y + k, BLUT[2]);
  }
  return p;
}

// ---------------------------------------------------------------- Flach auf dem Boden

const papier = (): Pix => {
  const rng = mulberry32(61);
  const p = new Pix(96, 96);
  for (let i = 0; i < 9; i++) {
    const x = 16 + rng() * 64,
      y = 16 + rng() * 64,
      a = rng() * 6.283,
      c = Math.cos(a),
      s = Math.sin(a);
    for (let v = -9; v < 9; v += 0.5) for (let u = -6.5; u < 6.5; u += 0.5) {
      const zeile = v > -7 && v < 7 && Math.floor(v) % 3 === 0 && u > -5 && u < 4 - ((i * 5 + v) % 4);
      p.set(x + u * c - v * s, y + u * s + v * c, zeile ? 0x77777a : i & 1 ? 0xd6d4ca : 0xb9bdbe);
    }
  }
  return p;
};
const scherben = (): Pix => {
  const rng = mulberry32(67);
  const p = new Pix(96, 96);
  const C = ramp('#2f5560', '#6ba3b0', '#b8e4ec', '#eafcff');
  for (let i = 0; i < 46; i++) {
    const a = rng() * 6.283,
      r = Math.sqrt(rng()) * 44,
      x = 48 + Math.cos(a) * r,
      y = 48 + Math.sin(a) * r,
      g = 1 + rng() * 5;
    p.tri(x, y, x + g, y + (rng() - 0.5) * 6, x + (rng() - 0.5) * 6, y + g, C[Math.floor(rng() * 4)]);
  }
  return p;
};
/** Schleifspur: jemand wurde weggezogen */
const spur = (): Pix => {
  const rng = mulberry32(71);
  const p = new Pix(128, 128);
  for (let y = 4; y < 124; y++) for (let x = 0; x < 128; x++) {
    const m = 64 + Math.sin(y / 22) * 9,
      d = Math.abs(x - m) / (13 - Math.abs(y - 64) / 14);
    if (d < 1 && rng() < 0.96 - d * 0.35 && (x * 5) % 7 !== 2) p.set(x, y, BLUT[d < 0.5 ? 2 : 1]);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.disc(64 + s * (20 + i * 3), 24 + i * 34, 4, 6, BLUT[2]);
  return p;
};
const landeplatz = (): Pix => {
  const rng = mulberry32(73);
  const p = new Pix(512, 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const d = Math.hypot(x - 256, y - 256);
    const H = Math.abs(y - 256) < 120 && ((Math.abs(x - 256) > 62 && Math.abs(x - 256) < 96) || (Math.abs(x - 256) < 96 && Math.abs(y - 256) < 17));
    if (((d > 222 && d < 246) || H) && rng() > 0.13) p.set(x, y, d > 200 && !H ? hex('#c9a233') : hex('#c8ccc9'));
  }
  return p;
};

// ---------------------------------------------------------------- Hängendes und Wrack

const kabel = (): Pix =>
  bild(40, 96, (p) => {
    const F = [hex('#151a20'), hex('#3c1c10'), hex('#14384c'), hex('#151a20')];
    F.forEach((c, i) => {
      let x = 10 + i * 6;
      for (let y = 0; y < 60 + ((i * 17) % 30); y++) {
        x += Math.sin(y / 11 + i * 1.7) * 0.35;
        p.rect(Math.round(x), y, 2, 1, c);
      }
      if (i === 1 || i === 2) {
        const y = 60 + ((i * 17) % 30);
        p.rect(Math.round(x), y, 2, 3, emi('#ffe9a0'));
        p.set(Math.round(x) - 2, y + 2, emi('#9fe0ff'));
        p.set(Math.round(x) + 4, y + 4, emi('#9fe0ff'));
      }
    });
  }, false);

const leuchter = (): Pix =>
  bild(150, 110, (p) => {
    p.rect(74, 0, 2, 30, GOLD[2]);
    for (const [r, y] of [[66, 46], [44, 68], [22, 86]]) {
      for (let x = -r; x <= r; x++) {
        const e = Math.sqrt(1 - (x / r) ** 2) * 6;
        p.rect(75 + x, y + e, 1, 3, GOLD[x < 0 ? 4 : 2]);
        p.rect(75 + x, y - e, 1, 2, GOLD[1]);
        if (x % 5 === 0) for (let k = 0; k < 12; k++) p.set(75 + x, y + e + 3 + k, emi(k % 4 === 0 ? '#ffffff' : k & 1 ? '#ffd890' : '#a86a2a'));
        if (x % 15 === 0) p.rect(74 + x, y - e - 7, 3, 7, emi('#fff6dc'));
      }
      for (const s of [-1, 1]) p.line(75, 26, 75 + s * r, y, GOLD[2]);
    }
  });

const gemaelde = (): Pix => {
  const p = new Pix(90, 110);
  kiste(p, 0, 0, 90, 110, GOLD, 3);
  kiste(p, 6, 6, 78, 98, GOLD, 1);
  for (let y = 9; y < 101; y++) for (let x = 9; x < 81; x++) p.set(x, y, ramp('#0d0a10', '#16111a', '#211a26')[(x * 3 + y * 5) % 11 < 3 ? 2 : y > 60 ? 0 : 1]);
  // der Vorstand: Anzug, kein Gesicht
  p.ball(45, 90, 32, 30, ANZUG);
  p.tri(38, 62, 52, 62, 45, 86, HEMD[3]);
  p.tri(43, 64, 47, 64, 45, 88, KRAWATTE[2]);
  p.ball(45, 44, 13, 17, HAUT);
  p.ball(45, 33, 14, 9, HAAR);
  for (let i = 0; i < 60; i++) p.line(36 + (i % 18), 36 + ((i * 7) % 12), 40 + ((i * 5) % 14), 46 + ((i * 3) % 10), i & 1 ? hex('#0a070c') : hex('#1a121c'));
  p.rect(39, 42, 3, 2, emi('#ffd24a'));
  p.rect(48, 42, 3, 2, emi('#ffd24a'));
  p.rect(0, 109, 90, 1, GOLD[0]);
  return p;
};

/** Der Hubschrauber, der sie holen sollte */
const wrack = (): Pix =>
  bild(330, 150, (p) => {
    const R = ramp('#0d1116', '#1a212a', '#2b3541', '#40505f', '#5d7183', '#8399a9');
    p.capsule(110, 92, 300, 66, 15, 5, R);
    p.tri(292, 66, 318, 22, 322, 70, R[2]);
    p.ball(88, 96, 66, 38, R);
    for (let y = 70; y < 112; y++) for (let x = 28; x < 74; x++) if (((x - 60) / 32) ** 2 + ((y - 92) / 22) ** 2 < 1) p.set(x, y, ramp('#05080c', '#0b1720', '#16303d')[(x + y) % 24 < 5 ? 2 : 1]);
    for (const [a, b] of [[30, 80], [70, 72], [72, 108], [44, 112]]) p.line(52, 92, a, b, hex('#9cc4d0'));
    kiste(p, 92, 74, 34, 42, R, 1);
    p.rect(96, 78, 26, 20, hex('#070a0d'));
    p.rect(92, 50, 12, 14, R[2]);
    p.line(98, 50, 8, 30, R[4]);
    p.line(98, 51, 8, 31, R[1]);
    p.line(98, 50, 214, 62, R[4]);
    p.line(98, 51, 214, 63, R[1]);
    p.line(214, 62, 232, 90, R[3]);
    p.capsule(40, 142, 150, 144, 2, 2, R);
    p.line(60, 128, 56, 142, R[3]);
    p.line(118, 128, 124, 143, R[3]);
    // ausgebrannt: Ruß und Glimmen
    for (let i = 0; i < 260; i++) {
      const x = 110 + ((i * 37) % 70),
        y = 64 + ((i * 23) % 50);
      if (p.has(x, y)) p.rect(x, y, 2, 2, hex('#08080a'));
    }
    for (const [x, y] of [[132, 92], [140, 84], [128, 104], [150, 90], [146, 98]]) p.rect(x, y, 4, 3, emi('#ff8a2a')), p.rect(x + 1, y, 2, 2, emi('#ffe08a'));
    schrift(p, 'CORVIN', 186, 74, 2, () => GOLD[3]);
  });

const antenne = (): Pix =>
  bild(60, 320, (p) => {
    for (let y = 30; y < 320; y++) {
      const w = 3 + (y / 320) * 22;
      p.rect(30 - w, y, 2, 1, STAHL[4]);
      p.rect(30 + w, y, 2, 1, STAHL[2]);
    }
    for (let y = 30; y < 312; y += 18) {
      const a = 3 + (y / 320) * 22,
        b = 3 + ((y + 18) / 320) * 22;
      p.line(30 - a, y, 30 + b, y + 18, STAHL[3]);
      p.line(30 + a, y, 30 - b, y + 18, STAHL[2]);
      p.line(30 - a, y, 30 + a, y, STAHL[4]);
    }
    p.rect(30, 4, 1, 28, STAHL[5]);
    p.disc(30, 6, 3.5, 3.5, emi('#ff5a7a'));
    p.disc(30, 5, 1.5, 1.5, emi('#ffe0e8'));
  });
const schuessel = (): Pix =>
  bild(74, 84, (p) => {
    p.line(36, 82, 36, 48, STAHL[4]);
    p.line(37, 82, 37, 48, STAHL[2]);
    p.line(36, 64, 22, 82, STAHL[3]);
    p.line(36, 64, 52, 82, STAHL[3]);
    p.ball(36, 32, 32, 28, WEISS);
    p.ball(33, 30, 27, 23, WEISS.slice(0, 4));
    p.line(33, 30, 52, 12, STAHL[5]);
    p.ball(52, 12, 4, 4, STAHL);
  });

// ---------------------------------------------------------------- Die Toten der Feier

/** Sitzt an die Wand gesunken, der Kopf hängt: mit = 0 Anzug, 1 Wachmann, 2 Papierhut */
function sitzend(art: number): Pix {
  return bild(66, 72, (p) => {
    const J = art === 1 ? ramp('#08121e', '#0e1f33', '#18334f', '#26496c', '#386289') : ANZUG;
    // Beine nach vorn
    p.capsule(28, 52, 12, 64, 6, 5, J);
    p.capsule(38, 52, 54, 64, 6, 5, J);
    p.ball(9, 66, 7, 5, PLASTIK);
    p.ball(58, 66, 7, 5, PLASTIK);
    p.capsule(33, 30, 33, 50, 13, 12, J);
    p.capsule(21, 28, 13, 48, 4.5, 4, J);
    p.capsule(45, 28, 51, 50, 4.5, 4, J);
    p.ball(12, 51, 3.5, 3.5, HAUT);
    p.ball(52, 53, 3.5, 3.5, HAUT);
    if (art !== 1) {
      p.tri(27, 20, 40, 20, 34, 46, HEMD[3]);
      p.line(33, 24, 35, 44, KRAWATTE[2]);
      p.line(34, 24, 36, 44, KRAWATTE[1]);
    } else {
      p.rect(38, 30, 5, 6, GOLD[4]);
      p.rect(22, 47, 24, 4, PLASTIK[0]);
      p.rect(32, 47, 4, 4, GOLD[3]);
    }
    p.ball(35, 16, 8.5, 9.5, HAUT);
    p.ball(35, 11, 9, 6.5, HAAR);
    p.rect(31, 18, 2, 1, UMRISS);
    p.rect(37, 18, 2, 1, UMRISS);
    if (art === 2) p.tri(26, 9, 44, 7, 38, -6, hex('#c8983a')), p.tri(30, 8, 36, 8, 37, 0, hex('#2a89a6'));
    if (art === 1) p.ball(35, 8, 11, 4.5, J);
    // die Wunde
    for (const [x, y, r] of [[30, 36, 7], [37, 42, 6], [26, 46, 5]]) p.disc(x, y, r, r * 0.8, BLUT[2]);
    for (const [x, y, l] of [[28, 38, 14], [34, 44, 10], [40, 40, 13], [33, 22, 12]]) p.rect(x, y, 2, l, BLUT[3]);
    p.disc(33, 66, 15, 4, BLUT[1]);
  });
}

/** Liegt auf dem Bauch, von der Seite */
const liegend = (): Pix =>
  bild(112, 32, (p) => {
    p.disc(34, 28, 30, 3, BLUT[1]);
    p.capsule(66, 23, 98, 25, 6, 4, ANZUG);
    p.capsule(66, 20, 92, 15, 5, 4, ANZUG);
    p.ball(103, 23, 6, 5, PLASTIK);
    p.ball(97, 14, 5, 4, PLASTIK);
    p.capsule(34, 20, 64, 20, 10, 8, ANZUG);
    p.capsule(34, 24, 10, 27, 4, 3, ANZUG);
    p.ball(7, 27, 3, 3, HAUT);
    p.ball(21, 20, 8, 7.5, HAUT);
    p.ball(18, 17, 8, 7, HAAR);
    for (const [x, y] of [[40, 14], [49, 16], [44, 20]]) p.disc(x, y, 3.5, 2.6, BLUT[3]);
  });

/** Hängt an Lichterketten von der Decke */
const erhaengt = (): Pix =>
  bild(48, 130, (p) => {
    for (let y = 0; y < 32; y++) p.rect(23 + (y % 6 < 3 ? 0 : 1), y, 2, 1, hex('#18241c'));
    p.capsule(24, 50, 24, 74, 9, 8, ANZUG);
    p.capsule(17, 48, 13, 78, 4, 3, ANZUG);
    p.capsule(31, 48, 35, 78, 4, 3, ANZUG);
    p.ball(13, 81, 3, 3.5, HAUT);
    p.ball(35, 81, 3, 3.5, HAUT);
    p.capsule(20, 78, 19, 112, 5, 4, ANZUG);
    p.capsule(28, 78, 30, 110, 5, 4, ANZUG);
    p.ball(18, 117, 4, 6, PLASTIK);
    p.ball(31, 115, 4, 6, PLASTIK);
    p.tri(20, 43, 29, 43, 24, 64, HEMD[3]);
    p.line(24, 46, 24, 66, KRAWATTE[2]);
    p.ball(27, 34, 7, 8, HAUT);
    p.ball(28, 30, 7.5, 5.5, HAAR);
    for (const x of [21, 26, 30]) p.rect(x, 52, 1, 26, BLUT[2]);
    for (let i = 0; i < 9; i++) p.rect(14 + i * 2, 42 + ((i * 3) % 4), 3, 3, emi(['#ffcf5a', '#4fd8ff', '#ff5ad0'][i % 3]));
    p.rect(23, 8, 3, 3, emi('#4fd8ff'));
    p.rect(22, 20, 3, 3, emi('#ffcf5a'));
  });

// ---------------------------------------------------------------- Türen

/** Stahlrolltor zwischen den Bereichen einer Etage: 1 × 4 Schritte, unten der Wulst */
const rolltor = (): Pix => {
  const p = new Pix(64, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) p.set(x, y, STAHL[[1, 3, 4, 4, 3, 3, 2, 0][y % 8]]);
  for (let y = 232; y < 256; y++) for (let x = 0; x < 64; x++) p.set(x, y, y > 252 ? UMRISS : (x + y) % 32 < 16 ? 0xb58a1e : 0x16140f);
  for (const [x, y] of [[14, 80], [44, 140], [30, 196]]) p.ball(x, y, 6, 5, STAHL.slice(0, 4));
  return p;
};
/** Aufzugtür: eine Hälfte, 1 × 2,5 Schritte; die andere ist ihr Spiegelbild (innen = rechts) */
const aufzugtuer = (): Pix => {
  const rng = mulberry32(81);
  const p = new Pix(64, 160);
  const spalte = Array.from({ length: 64 }, () => rng());
  for (let y = 0; y < 160; y++) for (let x = 0; x < 64; x++) p.set(x, y, STAHL[Math.max(1, Math.min(6, Math.floor(3.4 + (spalte[x] - 0.5) * 1.4 + ((x + y) % 90 < 16 ? 1 : 0) - (x > 61 ? 3 : 0))))]);
  for (const x of [6, 7, 52, 53]) for (let y = 0; y < 160; y++) p.set(x, y, GOLD[x & 1 ? 2 : 4]);
  for (const y of [6, 7, 150, 151]) for (let x = 6; x < 54; x++) p.set(x, y, GOLD[y & 1 ? 2 : 4]);
  // ein Abdruck: jemand wollte hinein
  p.disc(36, 84, 6, 7, BLUT[2]);
  for (let i = 0; i < 4; i++) p.capsule(31 + i * 4, 78, 29 + i * 5, 66 - (i === 1 || i === 2 ? 3 : 0), 1.6, 1.4, BLUT);
  for (let i = 0; i < 4; i++) p.rect(32 + i * 3, 88, 2, 18 + ((i * 11) % 22), BLUT[2]);
  return p;
};
/** Glastür im Büroflur: 1 × 2,25 Schritte */
/** Glas ist fast nur Rahmen: Wo nichts gezeichnet ist, sieht man hindurch, den Glanz legt turm/glas.ts darüber */
const MATT = ramp('#4d6a72', '#7c9ca4', '#a9c6cb', '#d3e6e8');
/** Streifen aus Mattglas; zwischen den Punkten bleibt es durchsichtig */
const streifen = (p: Pix, y0: number, y1: number, x0 = 3, x1 = 61): void => {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if ((x + y) & 1 && y % 7 < 5) p.set(x, y, MATT[(x + y * 2) % 23 < 5 ? 3 : y % 7 === 0 ? 2 : 1]);
};
/** Die Tür: Stahlrahmen, Griffstange, Mattstreifen in Brusthöhe */
const glastuer = (): Pix => {
  const p = new Pix(64, 144);
  streifen(p, 62, 90, 5, 59);
  for (let y = 0; y < 144; y++) for (let i = 0; i < 5; i++) p.set(i, y, STAHL[[5, 4, 3, 2, 1][i]]), p.set(59 + i, y, STAHL[[5, 4, 3, 2, 0][i]]);
  for (let x = 0; x < 64; x++) for (let i = 0; i < 6; i++) p.set(x, i, STAHL[[5, 4, 3, 3, 2, 1][i]]), p.set(x, 138 + i, STAHL[[4, 3, 3, 2, 1, 0][i]]);
  p.rect(50, 56, 4, 38, STAHL[6]);
  p.rect(53, 57, 1, 38, STAHL[1]);
  return p;
};
/** Trennscheibe: 0 = am Boden, 1 = darüber, 2 = was nach dem Bruch im Rahmen steckt */
const scheibe = (art: 0 | 1 | 2): Pix => {
  const p = new Pix(64, 64);
  if (art !== 1) for (let x = 0; x < 64; x++) for (let i = 0; i < 6; i++) p.set(x, 58 + i, STAHL[[6, 4, 3, 2, 1, 0][i]]);
  if (art === 0) streifen(p, 4, 32, 0, 64);
  // (die Fuge zur nächsten)
  if (art < 2) for (let y = 0; y < 58 + art * 6; y++) p.set(0, y, MATT[y % 9 < 2 ? 3 : 1]), p.set(63, y, MATT[0]);
  if (art === 2) {
    const r = mulberry32(77);
    for (let x = 0; x < 64; ) {
      const w = 4 + Math.floor(r() * 8),
        h = 3 + Math.floor(r() * r() * 24);
      for (let i = 0; i < w; i++) {
        const k = Math.floor(h * (1 - Math.abs(i / w - 0.4) * 1.5));
        for (let y = 0; y < k; y++) if (y === k - 1 || i === 0 || (i + y) % 3 === 0) p.set(x + i, 57 - y, MATT[y === k - 1 ? 3 : 1]);
      }
      x += w;
    }
  }
  return p;
};
/** Fenster: oben die Kachel, die sich wiederholt, darunter der Fuß mit der Brüstung, auf der draußen Schnee liegt */
const fenster = (): Pix => {
  const p = new Pix(64, 128);
  for (let y = 0; y < 128; y++) for (let i = 0; i < 4; i++) p.set(i, y, STAHL[[5, 4, 2, 1][i]]);
  for (let x = 4; x < 64; x++) {
    const s = 3 + Math.round(2 * Math.sin(x * 0.17) + 1.5 * Math.sin(x * 0.41));
    for (let y = 0; y < s; y++) p.set(x, 117 - y, MATT[y === s - 1 ? 3 : 2]);
  }
  for (let x = 0; x < 64; x++) for (let i = 0; i < 10; i++) p.set(x, 118 + i, STAHL[[6, 5, 4, 3, 3, 3, 2, 2, 1, 0][i]]);
  return p;
};

/** Leuchtfeld, das flackert: weiß, die Farbe kommt vom Licht (game/turm/turm.ts) */
const leuchte = (): Pix => {
  const p = new Pix(64, 64);
  for (let y = 5; y < 61; y++) for (let x = 5; x < 61; x++) {
    const r = Math.abs(((y - 5) % 19) - 9);
    p.set(x, y, emi((x - 5) % 8 === 7 ? '#6c6c6c' : r < 3 ? '#ffffff' : r < 6 ? '#c8c8c8' : '#7c7c7c'));
  }
  return p;
};

export const bueroDeko: Deko = {
  tu_leuchte: leuchte,
  tu_monitor_a: () => monitor(0),
  tu_monitor_b: () => monitor(1),
  tu_monitor_c: () => monitor(2),
  tu_stuhl: stuhl,
  tu_stuhl_um: stuhlUm,
  tu_ficus: () => pflanze(false),
  tu_palme: () => pflanze(true),
  tu_baum0: () => baum(0),
  tu_baum1: () => baum(1),
  tu_baum2: () => baum(2),
  tu_geschenke: geschenke,
  tu_stehlampe: stehlampe,
  tu_haengelampe: haengelampe,
  tu_spender: spender,
  tu_automat0: () => automat(0),
  tu_automat1: () => automat(1),
  tu_kopierer: kopierer,
  tu_warnschild: warnschild,
  tu_exit: () => neon('EXIT', '#35ff9a', 3, true),
  tu_bar: () => neon('BAR', '#ff5ad8', 6),
  tu_archiv: () => neon('ARCHIVE', '#ffd24a', 3, true),
  tu_server: () => neon('SERVER', '#4fc8ff', 3, true),
  tu_party: () => neon('MERRY XMAS', '#4fe0ff', 4),
  tu_etage_l: () => etage('L'),
  tu_etage_4: () => etage('04'),
  tu_etage_13: () => etage('13'),
  tu_etage_21: () => etage('21'),
  tu_etage_30: () => etage('30'),
  tu_firma: firma,
  tu_hoho: () => blutschrift(['HO HO HO'], 5),
  tu_raus: () => blutschrift(['NO WAY', 'DOWN'], 4),
  tu_hoeher: () => blutschrift(['THEY WENT', 'UP'], 4),
  tu_papier: papier,
  tu_scherben: scherben,
  tu_spur: spur,
  tu_landeplatz: landeplatz,
  tu_kabel: kabel,
  tu_leuchter: leuchter,
  tu_gemaelde: gemaelde,
  tu_wrack: wrack,
  tu_antenne: antenne,
  tu_schuessel: schuessel,
  tu_toter: () => sitzend(0),
  tu_toter_wache: () => sitzend(1),
  tu_toter_hut: () => sitzend(2),
  tu_toter_liegt: liegend,
  tu_erhaengt: erhaengt,
  tu_rolltor: rolltor,
  tu_aufzugtuer: aufzugtuer,
  tu_glastuer: glastuer,
  tu_scheibe: () => scheibe(0),
  tu_scheibe_o: () => scheibe(1),
  tu_scheibe_rest: () => scheibe(2),
  tu_fenster: fenster,
};
