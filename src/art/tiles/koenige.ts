// Kacheln der Glutkrypta, wie sie heute ist: Aschepflaster, die Insel aus Obsidian, die Arkaden am Glutsee, Urnenhalle,
// Zisterne und die Halle der Aschekönige. Basalt, Glut, Roste und Sarkophage stehen in krypta.ts (Hölle und Nebelklamm
// benutzen sie auch).
//
// Zwei Sätze gehören zusammen:
//   KR_POOL0..15   das Becken der Zisterne: jedes Bit eine Seite mit Randstein (1 = Nord, 2 = Ost, 4 = Süd, 8 = West)
//   KR_MASK + n    die Totenmaske über dem Tor: ein Bild aus MASK_W × MASK_H Kacheln, zeilenweise von oben links
import { Pix, ramp, emi, hex, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { Relief } from '../relief';
import { BASALT, CINDER, CYAN, HEAT, IRON, RUNES, arch, bricks, kerb, mul, shine, slabs, soot, tileNoise } from './common';
import { MASK_H, MASK_W, POLISHED, T, TILE, WET } from './ids';

/** Der Stein der Könige: heller als der Basalt der Mauern, damit sich die Schauseite vom Nachthimmel löst */
export const KING = ramp('#150c10', '#291a1e', '#423033', '#604a49', '#86706a', '#b39c90');
/** ... und derselbe Stein, wo ihn von unten die Glut anstrahlt */
export const KING_WARM = ramp('#1d0a08', '#43160c', '#772a10', '#ad4a18', '#dc7a2c', '#f5b060');
export const OBSIDIAN = ramp('#060509', '#0b0910', '#13101b', '#1e1928', '#322a42', '#574a6e');
export const BRASS = ramp('#2a1508', '#5a3010', '#93571a', '#cd8a2e', '#f2c765');
const WATER = ramp('#04070b', '#07101a', '#0b1a28', '#12293a');
const ICE = ['#0f5a74', '#22a8c8', '#8ff2ff'].map((c) => emi(c));
const FLAME = ['#c94f14', '#ff9a2e', '#ffe08a'].map((c) => emi(c));
const PITCH = hex('#0a0608');

// ---------------------------------------------------------------- Böden

/** Aschepflaster: große Platten, in manchen Fugen glimmt es noch */
function pave(seed: number, layout: number, glow: number): Pix {
  const p = slabs(seed, layout, CINDER, 2, 0, 2);
  const rng = mulberry32(seed * 7 + 1);
  const n = tileNoise(1101, 3, 3);
  const joint = (CINDER[0] >> 16) & 255;
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      // verwehte Asche in den Senken
      if (n(u, v) > 0.6 && rng() < 0.1) p.set(x, y, CINDER[rng() < 0.3 ? 5 : 4]);
      if (glow > 0 && p.d[(y * TILE + x) * 4] === joint && n(v, u) > 0.62 - glow) p.set(x, y, HEAT[rng() < 0.18 ? 2 : rng() < 0.6 ? 1 : 0]);
    }
  }
  return p;
}

/** Obsidian der Altarinsel: schwarzes Glas, muschelig gebrochen – poliert, der Himmel steht darin */
function obsidian(seed: number, vein: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const a = tileNoise(seed, 2, 2),
    b = tileNoise(seed + 1, 6, 6);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      // Bruchringe
      const r = a(u + b(u, v) * 0.08, v) * 9;
      const f = r - Math.floor(r);
      let c: Col = OBSIDIAN[f < 0.12 ? 3 : f < 0.3 ? 2 : 1];
      if (vein && Math.abs(b(v, u) - 0.5) < 0.02) c = HEAT[a(v, u) > 0.5 ? 1 : 0];
      if (x === 0 || y === 0) c = OBSIDIAN[4];
      if (x === 31 || y === 31) c = OBSIDIAN[0];
      p.set(x, y, c);
      shine(p, x, y, WET);
    }
  }
  return p;
}

/** Runenring auf dem Obsidian: die Zeichen brennen, das Glas dazwischen spiegelt */
function obsidianRune(): Pix {
  const p = obsidian(1121, false);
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

/** Boden der Königshalle: dunkelroter Porphyr und schwarzes Glas im Wechsel, mit Messing gefasst */
function hall(seed: number, dark: boolean): Pix {
  const R = dark ? OBSIDIAN : ramp('#16060a', '#260a10', '#3a1118', '#541c24', '#7c3036', '#ab5650');
  const p = new Pix(TILE, TILE);
  const w = tileNoise(seed, 3, 3),
    n = tileNoise(seed + 1, 8, 8);
  const rng = mulberry32(seed);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const k = n(u + w(u, v) * 0.2, v);
      let c: Col = R[1 + (k > 0.6 ? 1 : 0)];
      if (Math.abs(k - 0.47) < 0.022) c = R[4];
      if (!dark && rng() < 0.05) c = R[5];
      if (x === 0 || y === 0) c = BRASS[2];
      if (x === 31 || y === 31) c = BRASS[0];
      if ((x < 3 || x > 28) && (y < 3 || y > 28)) c = BRASS[x === 1 || y === 1 ? 4 : 3];
      p.set(x, y, c);
      shine(p, x, y, POLISHED);
    }
  }
  return p;
}

/** Prunkstreifen vom Tor zum Thron: Flammenzungen aus Messing in schwarzem Glas; side: -1 links, 1 rechts, 0 Mitte */
function path(side: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(1131);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const e = side < 0 ? x : side > 0 ? TILE - 1 - x : 99;
      let c: Col = OBSIDIAN[rng() < 0.12 ? 2 : 1];
      if (side === 0) {
        // Rauten, darin je eine Flamme
        const d = Math.abs(x - 15.5) + Math.abs(y - 15.5);
        if (d > 13 && d < 15) c = BRASS[3];
        else if (d > 15 && d < 16.2) c = BRASS[1];
        const t = (24 - y) / 17;
        if (t > 0 && t < 1) {
          const half = Math.sin(t * 2.6) * 5.2 * (1 - t * 0.55);
          const dx = Math.abs(x - 15.5 - Math.sin(t * 6) * 1.4);
          if (dx < half) c = HEAT[dx < half * 0.45 ? 4 : dx < half * 0.75 ? 3 : 2];
        }
      } else if (e === 2 || e === 9) c = BRASS[3];
      else if (e === 3 || e === 10) c = BRASS[1];
      else if (e > 3 && e < 9) {
        const s = (y + (e > 6 ? 4 : 0)) % 8;
        c = s < 3 ? BRASS[s === 1 ? 4 : 2] : OBSIDIAN[2];
      }
      p.set(x, y, c);
      shine(p, x, y, POLISHED);
    }
  }
  return p;
}

/** Das Becken der Zisterne: schwarzes, stilles Wasser, tief unten schimmern Fliesen */
function pool(sides: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(1141);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const joint = x % 8 === 7 || y % 8 === 7;
      const cx = x >> 3,
        cy = y >> 3;
      let c: Col = WATER[joint ? 0 : 1 + ((cx + cy) & 1)];
      if (!joint && (cx * 5 + cy * 3) % 7 === 0) c = hex('#0d3340');
      if (rng() < 0.015) c = WATER[3];
      p.set(x, y, c);
      shine(p, x, y, WET);
    }
  }
  return kerb(p, sides, 6, KING, 1142 + sides);
}

/** Stufe und Stirn der großen Treppen; hier und da glimmt es in einer Fuge */
function tread(): Pix {
  const rng = mulberry32(1151);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const e = y % 8;
      let i = 3 + (rng() < 0.1 ? 1 : 0) - (rng() < 0.16 ? 1 : 0);
      if (e === 0) i = 1;
      if (e === 7) i = 5;
      if (e > 1 && e < 6 && x % 16 === 15) i = 1;
      p.set(x, y, KING[clamp(i, 0, 5)]);
    }
  }
  return p;
}
function riser(): Pix {
  const rng = mulberry32(1152);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const e = y % 4;
      p.set(x, y, e === 3 && y > 24 && rng() < 0.16 ? HEAT[0] : KING[e === 0 ? 4 : e === 3 ? 0 : x % 16 === 15 ? 0 : 2 - (rng() < 0.14 ? 1 : 0)]);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Mauern der Gewölbe

/** Wand der Urnenhalle: vier Fächer, in jedem eine Urne – `lit` sagt, in welchen noch Glut liegt */
function urns(seed: number, lit: number): Pix {
  const p = bricks(seed, BASALT, 32, 16, 0.08, 0);
  const rng = mulberry32(seed + 3);
  for (let k = 0; k < 4; k++) {
    const cx = k & 1 ? 23.5 : 8.5,
      y0 = k > 1 ? 17 : 1;
    const hot = (lit >> k) & 1;
    for (let y = 0; y < 14; y++) {
      for (let x = -7; x < 7; x++) {
        const X = Math.abs(x + 0.5),
          top = X > 4.5 ? (X - 4.5) * 2 : 0;
        if (y < top) continue;
        const edge = X > 6 || y < top + 1.2;
        // unten liegt die Glut, nach oben verliert sich ihr Schein
        const k = (y - 3) / 5.5 + (((x + y) & 1) - 0.5) * 0.7;
        const c: Col = edge ? BASALT[x < 0 ? 5 : 4] : hot ? (k < 0 ? PITCH : HEAT[clamp(Math.floor(k), 0, 2)]) : PITCH;
        p.set(cx + x, y0 + y, c);
      }
    }
    // die Urne: Fuß, Bauch, Hals, Deckel – keine wie die andere
    const fat = 2.6 + rng() * 1.6,
      tall = 6 + Math.floor(rng() * 3);
    const U = rng() < 0.4 ? BRASS : rng() < 0.5 ? KING : IRON;
    for (let y = 0; y < tall; y++) {
      const t = y / (tall - 1);
      const r = t < 0.18 ? 1.6 : t < 0.32 ? 1.1 : 1.2 + (fat - 1.2) * Math.sin(((t - 0.3) / 0.7) * 2.7);
      for (let x = -5; x < 5; x++) if (Math.abs(x + 0.5) < r) p.set(cx + x, y0 + 14 - tall + y, U[clamp(3 - Math.floor((x + 0.5 + r) / (r * 0.9)) + (y < 2 ? 1 : 0), 0, U.length - 1)]);
    }
    if (hot) p.set(cx - 0.5, y0 + 13 - tall, HEAT[4]);
    for (let x = -7; x < 7; x++) p.set(cx + x, y0 + 14, BASALT[x === 6 ? 2 : 4]);
  }
  return p;
}

/** Nische mit Kerzen vor einem Bild des Feuers */
function flameNiche(): Pix {
  const p = bricks(1161, BASALT, 16, 8, 0.1, 1);
  arch(p, 16, 10, 13, 27, [BASALT[5], BASALT[2], PITCH], (x, y) => (y > 21 ? HEAT[0] : (x + y) % 5 === 0 ? BASALT[1] : PITCH));
  for (let y = 6; y < 20; y++) {
    const t = (20 - y) / 14;
    const half = Math.sin(t * 2.7) * 4.4 * (1 - t * 0.5);
    for (let x = 8; x < 24; x++) if (Math.abs(x - 15.5 - Math.sin(t * 5) * 1.2) < half) p.set(x, y, BRASS[Math.abs(x - 15.5) < half * 0.4 ? 3 : 2]);
  }
  [
    [8, 4],
    [11, 6],
    [15, 3],
    [19, 5],
    [22, 7],
  ].forEach(([x, h]) => {
    p.rect(x, 27 - h, 2, h, hex('#cbbf9a'));
    p.rect(x + 1, 27 - h, 1, h, hex('#8d8266'));
    p.set(x, 26 - h, FLAME[1]);
    p.set(x, 25 - h, FLAME[2]);
    p.set(x + 1, 26 - h, FLAME[0]);
    p.set(x, 24 - h, FLAME[0]);
  });
  for (let x = 4; x < 28; x++) {
    p.set(x, 27, BASALT[5]);
    p.set(x, 28, BASALT[3]);
    p.set(x, 29, BASALT[0]);
  }
  return p;
}

/** Fries über den Arkaden: Königsmasken im Wechsel mit Feuerscharten (`lit`) */
function attic(lit: boolean): Pix {
  const p = bricks(1171, BASALT, 16, 8, 0.08, 0);
  if (lit) {
    for (const cx of [8, 24]) arch(p, cx, 4.5, 14, 26, [BASALT[5], BASALT[1]], (_x, y) => HEAT[clamp(Math.floor((y - 7) / 5), 0, 4)]);
  } else {
    const m = new Relief(32, 32);
    m.ball(16, 15, 8, 11, 9).rod(16, 10, 16, 18, 1.2, 2, 12).rod(10, 10, 14, 11, 1.4, 1.2, 10).rod(22, 10, 18, 11, 1.2, 1.4, 10);
    m.dent(12, 13, 2.6, 1.8, 4).dent(20, 13, 2.6, 1.8, 4).dent(16, 22, 3.5, 1.6, 3);
    m.poly([[7, 6], [9, 0], [11, 5], [13.5, 0], [16, 5], [18.5, 0], [21, 5], [23, 0], [25, 6]], 10, 1);
    const f = m.carve(BASALT, { seed: 1172, base: 0.3 });
    p.blit(f, 0, 3);
    p.set(11, 16, HEAT[2]);
    p.set(12, 16, HEAT[3]);
    p.set(19, 16, HEAT[3]);
    p.set(20, 16, HEAT[2]);
  }
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, BASALT[5]);
    p.set(x, 1, BASALT[4]);
    p.set(x, 2, BASALT[2]);
    p.set(x, 3, BASALT[0]);
    p.set(x, 29, BASALT[4]);
    p.set(x, 30, BASALT[2]);
    p.set(x, 31, BASALT[0]);
  }
  return p;
}

/** Hohe Blendbögen im oberen Teil der Mauern; hinter manchen glüht es */
function blind(lit: boolean): Pix {
  const p = bricks(1181, BASALT, 16, 8, 0.1, 1);
  arch(p, 16, 9, 13, 31, [BASALT[5], BASALT[3], BASALT[0]], (x, y) => (lit ? (x % 6 < 2 || y % 9 === 0 ? IRON[1] : HEAT[clamp(Math.floor(y / 8), 0, 3)]) : BASALT[(x + y * 3) % 9 === 0 ? 2 : 1]));
  return p;
}

/** Stützmauer über der Glut: grobe Quader, unten angesengt */
function retain(): Pix {
  const p = bricks(1191, KING, 16, 16, 0.12, 2);
  const rng = mulberry32(1192);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const k = (y - 12) / 20 + (rng() - 0.5) * 0.25;
      if (k > 0.35) p.set(x, y, mul(p, x, y, 0.95, 0.66, 0.55));
      if (k > 0.7 && rng() < 0.3) p.set(x, y, KING_WARM[1 + Math.floor(rng() * 2)]);
      if (y > 26 && p.d[(y * TILE + x) * 4] < 40 && rng() < 0.6) p.set(x, y, HEAT[0]);
    }
  }
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, KING[5]);
    p.set(x, 1, KING[4]);
    p.set(x, 2, KING[3]);
    p.set(x, 3, KING[0]);
  }
  return p;
}

/** Brüstung aus stehenden Klingen (untere Hälfte der Kachel) */
function balustrade(): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, KING[(x * 5 + y * 3) % 13 === 0 ? 2 : 3]);
  for (let k = 0; k < 4; k++) {
    const cx = k * 8 + 4;
    for (let y = 19; y < 29; y++) {
      const half = 2.7 * Math.sin(clamp((y - 18.4) / 10.6, 0, 1) * 2.7 + 0.15);
      for (let x = cx - 4; x < cx + 4; x++) if (Math.abs(x + 0.5 - cx) < half) p.set(x, y, y > 26 ? HEAT[0] : PITCH);
        else if (Math.abs(x + 0.5 - cx) < half + 1) p.set(x, y, KING[5]);
    }
  }
  for (let x = 0; x < TILE; x++) {
    p.set(x, 16, KING[5]);
    p.set(x, 17, KING[4]);
    p.set(x, 18, KING[1]);
    p.set(x, 29, KING[4]);
    p.set(x, 30, KING[2]);
    p.set(x, 31, KING[0]);
  }
  return p;
}

/** Sockel (untere Hälfte): eine Platte mit einer glimmenden Rune */
function plinth(): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const e = y - 16;
      let i = 3 - ((x * 7 + y * 5) % 17 === 0 ? 1 : 0);
      if (e === 0) i = 5;
      else if (e === 1 || e === 13) i = 4;
      else if (e === 2 || e === 15) i = 0;
      else if (e === 14 || x < 2 || x > 29) i = 2;
      p.set(x, y, KING[i]);
    }
  }
  p.rect(11, 19, 10, 10, KING[1]);
  p.stamp(12, 20, RUNES[0].slice(1), { X: HEAT[3] });
  return p;
}

/** Abgebrochene Säule im Glutsee: 0 = der Fuß, an dem die Glut leckt, 1 = Schaft, 2 = Bruchfläche */
function stump(part: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(1201 + part);
  if (part === 2) {
    const n = tileNoise(1203, 4, 4);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const k = n((x + 0.5) / TILE, (y + 0.5) / TILE);
        p.set(x, y, BASALT[x < 1 || y < 1 ? 5 : clamp(1 + Math.floor(k * 4), 0, 5)]);
        if (Math.abs(k - 0.5) < 0.03) p.set(x, y, HEAT[1]);
      }
    }
    return p;
  }
  const prof = [1, 3, 4, 5, 4, 3, 2, 0];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const i = prof[x & 7] - (x < 4 || x > 27 ? 1 : 0) - (rng() < 0.08 ? 1 : 0) - (part === 0 && y > 18 ? 1 : 0);
      const hot = part === 0 && y > 20 && rng() < ((y - 20) / 13) ** 1.6;
      p.set(x, y, hot ? HEAT[y > 28 ? 1 : 0] : BASALT[clamp(i, 0, 5)]);
    }
  }
  // Bruchkerben
  if (part === 1) for (let k = 0; k < 3; k++) for (let x = 0; x < 9; x++) p.set((k * 11 + 3 + x) % 32, Math.round(8 + k * 8 + Math.sin(x) * 1.2), BASALT[0]);
  return p;
}

/**
 * Bündelpfeiler der Galerien: vier Dienste mit Kehlen dazwischen. 0 = Sockel, in dessen Mitte ein Feuerzeichen glimmt,
 * 1 = Schaft mit Schaftring, 2 = Kapitell aus Flammenzungen (untere Hälfte)
 */
function pier(part: number): Pix {
  const R = ramp('#0f0a0d', '#21171b', '#38282b', '#543f3f', '#785f5a', '#a48b80');
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(1206 + part);
  const prof = [1, 3, 5, 4, 3, 1, 0, 0];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const i = prof[x & 7] - (x > 23 ? 1 : 0) - (rng() < 0.06 ? 1 : 0);
      p.set(x, y, R[clamp(i, 0, 5)]);
    }
  }
  const band = (y: number, tones: number[]): void => tones.forEach((t, k) => {
    for (let x = 0; x < TILE; x++) p.set(x, y + k, R[clamp(t - (x > 25 ? 1 : 0), 0, 5)]);
  });
  if (part === 0) {
    band(12, [5, 4, 2, 0]);
    for (let y = 16; y < 29; y++) for (let x = 0; x < TILE; x++) p.set(x, y, R[x < 2 ? 4 : x > 29 ? 1 : (x * 5 + y * 3) % 17 === 0 ? 2 : 3]);
    p.rect(10, 17, 12, 11, R[0]);
    for (let y = 0; y < 9; y++) {
      const half = Math.sin((y / 9) * 2.8) * 3.6 * (0.5 + y / 18);
      for (let x = -4; x < 4; x++) if (Math.abs(x + 0.5) < half) p.set(16 + x, 18 + y, HEAT[clamp(1 + Math.floor(y / 3), 0, 3)]);
    }
    band(29, [5, 3, 1]);
  } else if (part === 1) {
    band(4, [5, 4, 3, 1, 0]);
  } else {
    for (let y = 16; y < 27; y++) {
      for (let x = 0; x < TILE; x++) {
        // Blätter, die sich nach oben öffnen
        const d = Math.abs((x % 8) - 3.5),
          h = (27 - y) / 11;
        p.set(x, y, R[d < 0.8 ? 5 : d < 1.2 + h * 2.6 ? (x % 8 < 4 ? 4 : 2) : 0]);
      }
    }
    band(16, [5, 5, 3, 0]);
    band(27, [4, 3, 1]);
  }
  return p;
}

// ---------------------------------------------------------------- Schauseite

/** Quader der Schauseite; kind 1 trägt einen Pfeiler, 2 ist der Abschluss mit Zahnschnitt und Feuerrauten */
function face(kind: number): Pix {
  const p = bricks(1210 + kind, KING, 32, 16, 0.08, 2);
  if (kind === 1) {
    for (const x0 of [2, 20]) for (let y = 0; y < TILE; y++) [3, 5, 4, 4, 3, 3, 2, 2, 1, 0].forEach((i, k) => p.set(x0 + k, y, KING[clamp(i - (y % 16 === 15 ? 1 : 0), 0, 5)]));
  } else if (kind === 2) {
    for (let x = 0; x < TILE; x++) {
      [5, 5, 3, 0, 2, 2, 2, 2, 2, 2, 4, 1].forEach((i, y) => p.set(x, y, KING[i]));
      const t = x % 8;
      for (let y = 12; y < 18; y++) p.set(x, y, t > 1 && t < 7 ? KING[y === 12 ? 5 : 3] : KING[0]);
    }
    for (const cx of [4, 12, 20, 28]) {
      p.rect(cx - 1, 5, 2, 4, HEAT[3]);
      p.rect(cx - 2, 6, 4, 2, HEAT[3]);
      p.rect(cx - 1, 6, 2, 2, HEAT[5]);
    }
  }
  return p;
}

/**
 * Die Totenmaske des ersten Aschekönigs, zwölf Schritt breit und zehn hoch: sein Mund ist das Tor zur Halle, aus den
 * Augen stürzt die Glut (die beiden Fälle sind eigene Zellen – hier endet das Bild am unteren Lid).
 */
function deathMask(): Pix {
  const W = MASK_W * TILE,
    H = MASK_H * TILE,
    C = W / 2;
  const m = new Relief(W, H, 0);
  // linke Hälfte; mirror() setzt die rechte dazu. X zählt von der Mitte nach außen
  const X = (d: number): number => C - d;
  // das Kopftuch fällt in Falten bis auf die Schultern
  m.poly([[X(150), 60], [X(0), 60], [X(0), H], [X(184), H], [X(186), 190], [X(172), 110]], 16, 7);
  m.add(0, 60, C, H, (x, y) => (C - x > 110 ? Math.sin((y + (C - x) * 0.45) * 0.42) * 2.6 : 0));
  // Gesicht: Schädel, Wangen, Kinn
  m.ball(C, 160, 132, 150, 62, 48);
  m.ball(X(74), 186, 44, 34, 66, 26);
  m.ball(X(30), 70, 70, 34, 58, 18);
  // Brauenwulst, nach innen gesenkt: er zürnt
  m.rod(X(16), 104, X(64), 84, 13, 15, 80, 78).rod(X(64), 84, X(116), 98, 15, 8, 78, 62);
  m.rod(X(0), 88, X(0), 112, 11, 12, 74, 84);
  // Augenhöhlen
  m.dent(X(80), 114, 38, 24, 34);
  m.rod(X(46), 112, X(76), 98, 4, 5, 66).rod(X(76), 98, X(114), 116, 5, 4, 66, 60);
  // Nase
  m.rod(X(0), 108, X(0), 196, 9, 19, 84, 104).ball(X(20), 200, 15, 12, 92, 12).ball(C, 204, 18, 13, 104, 13);
  m.dent(X(15), 209, 7, 5, 16);
  // Falte von der Nase zum Mundwinkel
  m.rod(X(34), 192, X(66), 232, 6, 5, 74, 66);
  // Schnurrbart: gedrehte Strähnen über der Lippe
  for (let k = 0; k < 4; k++) m.rod(X(2), 215 + k * 3.4, X(60), 219 + k * 5, 5, 5, 86 - k * 3, 76 - k * 2);
  // Oberlippe
  m.rod(X(0), 230, X(62), 234, 5, 5, 74, 68);
  // Bart: Zöpfe links und rechts des Tors, von Ringen gehalten
  for (let k = 0; k < 5; k++) {
    const d = 104 + k * 15,
      y0 = 226 - k * 17;
    m.rod(X(d - 6), y0, X(d), H + 8, 9, 8.5, 58 - k * 4, 50 - k * 4);
    m.add(X(d + 9), y0, X(d - 9), H, (x, y) => Math.sin((y + Math.abs(C - x - d) * 1.6) * 0.62) * 1.9);
    m.rod(X(d + 7), 262 + k * 6, X(d - 7), 262 + k * 6, 4, 4, 64 - k * 4);
  }
  // Krone: ein breiter Reif, darüber stehende Platten bis an den Rand der Mauer
  for (let k = 0; k < 7; k++) {
    const d = k * 24;
    m.poly([[X(d + 11), 40], [X(d + 9), -8], [X(d - 9), -8], [X(d - 11), 40]], 66 - k * 2.6, 4);
  }
  m.each(0, 34, C, 64, (x, y, h) => {
    const d = C - x,
      top = 36 + d * d * 0.0003,
      bot = 60 + d * d * 0.0004;
    if (d > 158 || y < top || y > bot) return h;
    return Math.max(h, 76 - d * 0.09 - Math.max(0, 3 - Math.min(y - top, bot - y)));
  });
  m.mirror();
  const p = m.carve(KING, { under: KING_WARM, seed: 1221, grain: 0.09, base: 0.1 });
  // gebaut ist er aus Quadern: Fugen im Verband
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const row = Math.floor(y / 40);
      const joint = y % 40 === 39 || (x + (row & 1 ? 32 : 0)) % 64 === 63;
      if (!joint || (x * 7 + y * 3) % 11 === 0) continue;
      const i = (y * W + x) * 4;
      p.set(x, y, (Math.round(p.d[i] * 0.55) << 16) | (Math.round(p.d[i + 1] * 0.52) << 8) | Math.round(p.d[i + 2] * 0.55));
    }
  }
  const rng = mulberry32(1222);
  // Edelsteine im Reif: abwechselnd kaltes und heißes Feuer
  for (let k = -6; k <= 6; k++) {
    const x = C + k * 24,
      y = 48 + (k * 24) ** 2 * 0.00035;
    const G = k & 1 ? ICE : [HEAT[1], HEAT[3], HEAT[5]];
    const r = k === 0 ? 8 : 5.2;
    p.disc(x, y, r + 1.6, r + 1.6, BRASS[1]);
    p.disc(x, y, r, r, G[0]);
    p.disc(x, y, r * 0.66, r * 0.66, G[1]);
    p.disc(x - r * 0.25, y - r * 0.25, r * 0.28, r * 0.28, G[2]);
  }
  for (const s of [-1, 1]) {
    const cx = C + s * 80;
    // Augen: dahinter kocht die Glut und quillt über das Lid
    for (let y = 98; y < 128; y++) {
      for (let x = cx - 36; x < cx + 36; x++) {
        const ex = ((x + 0.5 - cx) / 31) ** 2 + ((y + 0.5 - 115) / 13) ** 2;
        const spill = y > 113 && Math.abs(x + 0.5 - cx) < 16 + (128 - y) * 0.9;
        const lid = 105 + Math.abs(s * (x + 0.5 - C) - 104) * 0.13;
        if ((ex > 1 && !spill) || y < lid) continue;
        const k = 5.6 - Math.max(0, Math.sqrt(ex) * 2.6) + (rng() - 0.5) * 1.1 + (spill ? 0.8 : 0);
        p.set(x, y, HEAT[clamp(Math.round(k), 1, 6)]);
      }
    }
    // angesengte, glühende Ränder neben den Fällen
    for (let y = 118; y < H; y++) {
      for (const [edge, dir] of [
        [cx - 16, -1],
        [cx + 15, 1],
      ]) {
        const n = 2 + Math.floor(rng() * 4 + Math.sin(y * 0.21) * 1.4);
        for (let k = 1; k <= n; k++) if (p.has(edge + dir * k, y)) p.set(edge + dir * k, y, k < 2 ? HEAT[2] : k < 3 ? HEAT[1] : rng() < 0.6 ? HEAT[0] : KING_WARM[2]);
      }
    }
  }
  // Zähne: der Sturz des Tors
  for (let k = -4; k < 4; k++) {
    const x0 = C + k * 16;
    p.rect(x0, 233, 16, 7, PITCH);
    for (let y = 0; y < 7; y++) for (let x = 1; x < 15; x++) if (y < 6 || (x > 1 && x < 14)) p.set(x0 + x, 233 + y, ramp('#4a3a2c', '#8c7658', '#c9b48c', '#ecdcb6')[clamp(3 - (x > 10 ? 1 : 0) - (y > 4 ? 1 : 0) - (y === 0 ? 2 : 0) - (k === -2 && x > 6 ? 2 : 0), 0, 3)]);
  }
  // Sprünge, in denen es glüht
  for (const [x0, y0, a, n] of [
    [128, 70, 1.9, 70],
    [286, 150, 0.9, 62],
    [226, 76, 1.2, 34],
    [84, 176, 2.3, 44],
  ]) {
    let x = x0,
      y = y0,
      dir = a;
    for (let i = 0; i < n; i++) {
      const hot = 1 - Math.abs(i / n - 0.45) * 1.7;
      p.set(x, y, HEAT[hot > 0.6 ? 4 : hot > 0.25 ? 2 : 0]);
      p.set(x + 1, y, hot > 0.4 ? HEAT[1] : KING[0]);
      p.set(x - 1, y, KING[0]);
      x += Math.cos(dir) * 0.9;
      y += Math.sin(dir) * 0.9;
      dir = a + (rng() - 0.5) * 2.2;
    }
  }
  return p;
}

// ---------------------------------------------------------------- Halle der Könige

/** Wand der Halle: 0 = Sockel, 1 = hohe Felder mit Pfeilern, 2 = Fries unter der Decke (untere Hälfte) */
function hallWall(kind: number): Pix {
  const R = ramp('#0f090d', '#1e1318', '#322227', '#4b373a', '#6f5654', '#9a7f77');
  const p = bricks(1230 + kind, R, 32, 16, 0.07, 1);
  if (kind === 0) {
    for (const cx of [8, 24]) {
      for (let y = 6; y < 28; y++) for (let x = cx - 6; x < cx + 6; x++) p.set(x, y, R[x === cx - 6 || y === 6 ? 0 : x === cx + 5 || y === 27 ? 4 : 1]);
      p.stamp(cx - 3, 12, RUNES[cx === 8 ? 1 : 0], { X: BRASS[3] });
    }
    for (let x = 0; x < TILE; x++) {
      p.set(x, 0, BRASS[3]);
      p.set(x, 1, BRASS[1]);
      p.set(x, 29, R[5]);
      p.set(x, 30, R[3]);
      p.set(x, 31, R[0]);
    }
  } else if (kind === 1) {
    for (let y = 0; y < TILE; y++) [5, 4, 4, 3, 2, 0].forEach((i, k) => p.set(k, y, R[i]));
  } else {
    for (let x = 0; x < TILE; x++) {
      for (let y = 16; y < TILE; y++) p.set(x, y, R[y === 16 || y === 31 ? 0 : y === 17 || y === 28 ? 5 : y === 29 ? 3 : 2]);
      const t = (x % 8) - 3.5;
      for (let y = 19; y < 28; y++) if (Math.abs(t) < (y - 18) * 0.42) p.set(x, y, HEAT[clamp(Math.floor((y - 19) / 2.4), 0, 3)]);
    }
  }
  return p;
}

/** Säule der Halle: 0 = Fuß, 1 = Schaft mit einem Band aus Glut, das sich hinaufwindet, 2 = Kapitell (untere Hälfte) */
function column(part: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(1240 + part);
  const prof = [0, 1, 2, 3, 4, 5, 4, 3, 3, 4, 4, 3, 2, 2, 1, 0];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      p.set(x, y, OBSIDIAN[clamp(prof[x >> 1] - (rng() < 0.07 ? 1 : 0), 0, 5)]);
      const s = (((x + y) % 32) + 32) % 32;
      if (part < 2 && s < 5) p.set(x, y, s === 2 ? HEAT[(y >> 2) & 1 ? 3 : 2] : s === 1 || s === 3 ? HEAT[1] : OBSIDIAN[0]);
    }
  }
  const band = (y: number, h: number, R: Col[]): void => {
    for (let k = 0; k < h; k++) for (let x = 0; x < TILE; x++) p.set(x, y + k, R[k === 0 ? 4 : k === h - 1 ? 0 : 3 - (x > 22 ? 1 : 0)]);
  };
  if (part === 0) {
    band(21, 3, BRASS);
    band(24, 8, KING);
  } else if (part === 2) {
    band(16, 6, KING);
    band(22, 3, BRASS);
  }
  return p;
}

/** Decke der Halle: Kassetten, in jeder ein Stern aus Messing */
function coffer(): Pix {
  const R = ramp('#0a0609', '#150d11', '#23171b', '#362529');
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.min(x, y, 31 - x, 31 - y);
      p.set(x, y, R[d < 2 ? 3 : d < 3 ? 0 : d < 5 ? (x < y ? 2 : 1) : 0]);
      const X = Math.abs(x - 15.5),
        Y = Math.abs(y - 15.5);
      if (X * Y < 5 && X + Y < 9) p.set(x, y, BRASS[X + Y < 3 ? 4 : 2]);
    }
  }
  return p;
}

export function koenigeTiles(list: Pix[]): void {
  for (let k = 0; k < 5; k++) list[T.KR_PAVE0 + k] = pave(1102 + k, k, k === 1 || k === 3 ? 0.14 : 0);
  list[T.KR_OBS] = obsidian(1111, false);
  list[T.KR_OBS2] = obsidian(1115, true);
  list[T.KR_OBS_RUNE] = obsidianRune();
  list[T.KR_HALL] = hall(1125, false);
  list[T.KR_HALL2] = hall(1127, true);
  list[T.KR_PATH_L] = path(-1);
  list[T.KR_PATH] = path(0);
  list[T.KR_PATH_R] = path(1);
  list[T.KR_DAIS] = slabs(1135, 0, KING, 3, 0, 0);
  list[T.KR_FORE] = slabs(1136, 2, KING, 2, 0, 2);
  list[T.KR_FORE2] = slabs(1137, 4, KING, 2, 0, 3);
  list[T.KR_BRIDGE] = slabs(1138, 3, KING, 2, 0, 1);
  for (let k = 0; k < 16; k++) list[T.KR_POOL0 + k] = pool(k);
  list[T.KR_STEP] = tread();
  list[T.KR_RISER] = riser();
  list[T.KR_URNS] = urns(1155, 0);
  list[T.KR_URNS2] = urns(1156, 0b0110);
  list[T.KR_URNS3] = urns(1157, 0b1000);
  list[T.KR_FLAME] = flameNiche();
  list[T.KR_ATTIC] = attic(false);
  list[T.KR_ATTIC_LIT] = attic(true);
  list[T.KR_BLIND] = blind(false);
  list[T.KR_BLIND_LIT] = blind(true);
  list[T.KR_RETAIN] = retain();
  list[T.KR_BALU] = balustrade();
  list[T.KR_CAP] = slabs(1193, 0, KING, 3, 0, 0);
  list[T.KR_SOCKEL] = plinth();
  list[T.KR_STUMP] = stump(0);
  list[T.KR_STUMP2] = stump(1);
  list[T.KR_STUMPTOP] = stump(2);
  list[T.KR_PIER] = pier(0);
  list[T.KR_PIER2] = pier(1);
  list[T.KR_PIER3] = pier(2);
  list[T.KR_FACE] = face(0);
  list[T.KR_LISENE] = face(1);
  list[T.KR_FRIES] = face(2);
  list[T.KR_HALLW] = hallWall(0);
  list[T.KR_HALLW2] = hallWall(1);
  list[T.KR_HALLW3] = hallWall(2);
  list[T.KR_COL] = column(0);
  list[T.KR_SHAFT] = column(1);
  list[T.KR_CAPITAL] = column(2);
  list[T.KR_COFFER] = coffer();
  const m = deathMask();
  for (let k = 0; k < MASK_W * MASK_H; k++) {
    const t = new Pix(TILE, TILE);
    const x0 = (k % MASK_W) * TILE,
      y0 = Math.floor(k / MASK_W) * TILE;
    for (let y = 0; y < TILE; y++) t.d.set(m.d.subarray(((y0 + y) * m.w + x0) * 4, ((y0 + y) * m.w + x0 + TILE) * 4), y * TILE * 4);
    list[T.KR_MASK + k] = t;
  }
  soot(list[T.KR_FACE], 1215, 14);
}
