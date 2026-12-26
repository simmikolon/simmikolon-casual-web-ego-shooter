// Kacheln des Grandhotels (Turmsturm, Etage 2): das Hotel „Zenit“, wie man es um 1935 einrichtete – Elfenbein, Puderrosa,
// Champagnergold und Türkis. Dazu der Palmenhof mit seinem Wandbild und der Glaskuppel, die Zimmer, Speisesaal, Küche und
// Weinkeller, das Badehaus (Schwimmhalle, Hammam, Höhensonne, Maschinenraum) und das Casino am Grund des Beckens.
//
// Wie in den Etagen darunter hat jede Höhe einer Wand ihre eigene Kachel (siehe strata() in game/tower/grandhotel.ts); Möbel
// sind einen halben Schritt hoch und zeigen die untere Hälfte. Große Lichtflächen stehen in SOFT, blanke Böden in GLOSS
// (tiles/index.ts).
import { Pix, ramp, emi, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { tileNoise } from './common';
import { BURL, CHROME, CREAM, DUSK, GLOW, GOLD, IVORY, LEAF, NAVY, NERO, OX, STONE, TEALG, bar, burl, fan, full, furn, marble, pick, speckle, wood } from './erdgeschoss';
import { T, TILE } from './ids';
import { INK, bevel } from './turm';

// ---------------------------------------------------------------- Farben

/** Puderrosa, Türkis, Porzellan, Nussbaum, Ziegel, Ultramarin, Zeder, Eisen */
export const ROSE = ramp('#5a3836', '#875a55', '#b3807a', '#d6a69d', '#ecc9bf', '#f9e6de');
export const AQUA = ramp('#0c3b41', '#165c64', '#29868c', '#54b0b0', '#92d3cd', '#cdeee8');
export const PORC = ramp('#6f8588', '#97abad', '#b9cacb', '#d5e0df', '#e8f0ee', '#f8fcfa');
export const WALN = ramp('#1e110a', '#351f13', '#4f311d', '#6b4529', '#885c38', '#a87a4e');
export const BRICK = ramp('#1b1110', '#30201c', '#4a322a', '#64463a', '#7e5c4b', '#99755f');
const LAPIS = ramp('#0a1138', '#121d58', '#1c2f7c', '#2b48a4', '#4a6cc6', '#86a4e4');
const CEDAR = ramp('#4a2616', '#6e3c22', '#935632', '#b57446', '#d0945f', '#e8b884');
export const IRON = ramp('#151a1c', '#232b2e', '#354043', '#4b585b', '#667578', '#8b999b');
export const PETROL = ramp('#08262b', '#0d383f', '#134c54', '#1b636c', '#2a7f88', '#4aa0a6');
export const FELT = ramp('#0b2c1e', '#0f4029', '#145636', '#1d6e47', '#2f8a5c');
const TERRA = ramp('#4a1c12', '#74301f', '#9a4730', '#bb6446', '#d78a68');
export const SILVER = ramp('#4d5a62', '#75848c', '#9dabb0', '#c1ccce', '#dfe6e6', '#f6f9f8');
/** Perlglas vor der Lampe (ruhig, siehe SOFT), Glasbausteine, Glühbirnen, Sterne */
export const PEARL = ['#a98a5e', '#cfb488', '#e8d3ac', '#f5e8cc', '#fcf7e8'].map((c) => emi(c));
export const LAGOON = ['#0e5a66', '#1f8f98', '#55c4c4', '#a5ebe4', '#e4fffb'].map((c) => emi(c));
const PINKG = ['#a85a5a', '#df9088', '#f7c3b6'].map((c) => emi(c));
export const BULB = ['#8a5210', '#ffb43c', '#ffe9a8'].map((c) => emi(c));
export const EMBERG = ['#6a1206', '#e04a14', '#ffb050'].map((c) => emi(c));

// ---------------------------------------------------------------- Bausteine

export const line0 = (p: Pix, c: Col = INK): void => p.rect(0, 31, TILE, 1, c);
/** Fliesen: jede ein wenig anders im Ton, helle Kante oben links */
export function tiles(p: Pix, R: Col[], base: number, w: number, h: number, seed: number, x0 = 0, y0 = 0, W = TILE, HH = TILE, bond = false): void {
  const rng = mulberry32(seed);
  for (let y = y0, r = 0; y < y0 + HH; y += h, r++) {
    for (let x = x0 - (bond && r & 1 ? w >> 1 : 0); x < x0 + W; x += w) {
      const b = base + (rng() < 0.22 ? 1 : rng() < 0.2 ? -1 : 0);
      for (let j = 0; j < h && y + j < y0 + HH; j++) {
        for (let i = 0; i < w; i++) {
          if (x + i < x0 || x + i >= x0 + W) continue;
          p.set(x + i, y + j, i === w - 1 || j === h - 1 ? pick(R, base - 2) : i === 0 || j === 0 ? pick(R, b + 1) : pick(R, b));
        }
      }
    }
  }
}
/** Fischschuppen: Bögen in versetzten Reihen, jede halb unter der nächsten; `ramps` färbt sie reihenweise, in jeder läuft ein goldener Bogen */
export function scales(p: Pix, ramps: Col[][], base: number, r: number, edge: Col, seed: number, x0 = 0, y0 = 0, W = TILE, HH = TILE): void {
  const rng = mulberry32(seed);
  const tone: number[] = [];
  for (let k = 0; k < 64; k++) tone.push(rng() < 0.3 ? 0.6 : rng() < 0.3 ? -0.6 : 0);
  const step = r / 2;
  for (let y = y0; y < y0 + HH; y++) {
    for (let x = x0; x < x0 + W; x++) {
      for (let row = Math.floor((y + 0.5) / step); row > (y + 0.5) / step - 3; row--) {
        const odd = ((row % 2) + 2) % 2;
        const cx = Math.round((x + 0.5 - odd * r) / (2 * r)) * 2 * r + odd * r;
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - row * step);
        if (d > r) continue;
        const R = ramps[odd % ramps.length];
        const wrap = ((row * step) % TILE + TILE) % TILE;
        const t = tone[(wrap * 3 + ((cx % TILE) + TILE) % TILE) % 64];
        p.set(x, y, d > r - 1 ? edge : r > 8 && Math.abs(d - r * 0.62) < 0.5 ? edge : pick(R, base + t + (d < r * 0.45 ? -1 : d > r * 0.8 ? 0.6 : 0)));
        break;
      }
    }
  }
}
/** Wellenband: laufender Hund in Gold auf farbigem Grund */
function waves(p: Pix, y0: number, h: number, A: Col[], c: Col, back = 1): void {
  p.rect(0, y0, TILE, h, pick(A, back));
  for (let x = 0; x < TILE; x++) {
    const t = (x % 16) / 16;
    const y = y0 + h * 0.55 - Math.sin(t * Math.PI * 2) * h * 0.26;
    for (let j = Math.floor(y); j < y0 + h - 1; j++) p.set(x, j, pick(A, back + 1 + (j - y < 2 ? 1 : 0)));
    p.set(x, y, c);
    p.set(x, y - 1, c);
  }
  for (const cx of [4, 20]) for (let a = 0; a < 14; a++) p.set(cx + 1 + Math.cos(a * 0.4) * (3 - a * 0.16), y0 + h * 0.34 + Math.sin(a * 0.4) * (3 - a * 0.16), c);
}
/** Lack oder Seide: glatt, mit einem Schimmer, der schräg darüberläuft */
export function silk(p: Pix, R: Col[], base: number, seed: number, x0 = 0, y0 = 0, w = TILE, h = TILE): void {
  const n = tileNoise(seed, 2, 3);
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) p.set(x, y, pick(R, base + (n((x + 0.5) / TILE, (y + 0.5) / TILE) > 0.64 ? 1 : 0) + ((x + y) % 32 < 3 ? 0.6 : 0)));
}
/** Falten eines Vorhangs oder Polsters */
export function folds(p: Pix, R: Col[], base: number, w: number, x0 = 0, y0 = 0, W = TILE, HH = TILE): void {
  for (let x = x0; x < x0 + W; x++) p.rect(x, y0, 1, HH, pick(R, base + Math.sin((((x % w) + 0.5) / w) * Math.PI) * 2.2 - 1));
}
/** Milchglas, gestuft: außen dunkler */
export function pane(p: Pix, x: number, y: number, w: number, h: number, soft: number, L: Col[] = PEARL): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.set(x + i, y + j, pick(L, 1 + (Math.min(i, j, w - 1 - i, h - 1 - j) / soft) * 3 + ((i ^ j) & 1 ? 0.3 : -0.2)));
}
export const arc = (p: Pix, cx: number, cy: number, r: number, c: Col, a0 = 0, a1 = Math.PI): void => {
  const n = Math.ceil(r * Math.abs(a1 - a0) * 1.5) + 2;
  for (let k = 0; k <= n; k++) p.set(cx + Math.cos(a0 + ((a1 - a0) * k) / n) * r, cy - Math.sin(a0 + ((a1 - a0) * k) / n) * r, c);
};
export const each = (fn: (x: number, y: number) => Col | undefined): Pix =>
  full((p) => {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const c = fn(x, y);
        if (c !== undefined) p.set(x, y, c);
      }
    }
  });
/** Kopie einer Kachel, die weiter bemalt wird */
export const over = (q: Pix, paint: (p: Pix) => void): Pix => {
  const p = new Pix(TILE, TILE);
  p.d.set(q.d);
  paint(p);
  return p;
};
/** ... quer gedreht */
export const turned = (q: Pix): Pix => each((x, y) => {
  const i = (x * TILE + y) * 4;
  return (q.d[i] << 16) | (q.d[i + 1] << 8) | q.d[i + 2] | (q.d[i + 3] === 128 ? 0x1000000 : 0);
});

// ---------------------------------------------------------------- Überall im Haus

const head = full((p) => {
  wood(p, WALN, 3, 9401, 0, 0, TILE, TILE, false);
  bevel(p, 0, 0, TILE, TILE, GOLD[4], WALN[1]);
});
/** Fuß erhöhter Böden: Rosenmarmor in Quadern; oben ein Band aus Fächern */
const ashlar = (upper: boolean): Pix =>
  full((p) => {
    marble(p, ROSE, 2, upper ? 9403 : 9402, [ROSE[1], ROSE[4], GOLD[3]], 2);
    if (upper) {
      bar(p, 0, 0, TILE, 2);
      p.rect(0, 3, TILE, 11, ROSE[1]);
      for (const x of [8, 24]) fan(p, x, 14, 8, 7, GOLD, [ROSE[0], ROSE[1], ROSE[2], ROSE[3], ROSE[4]]);
      bar(p, 0, 14, TILE, 1);
      p.rect(16, 15, 1, 17, ROSE[1]);
    } else {
      for (const y of [0, 14]) {
        p.rect(0, y, TILE, 1, ROSE[1]);
        p.rect(0, y + 1, TILE, 1, ROSE[4]);
      }
      p.rect(0, 0, 1, 14, ROSE[1]);
      p.rect(16, 14, 1, 13, ROSE[1]);
      p.rect(0, 27, TILE, 5, NERO[1]);
      p.rect(0, 27, TILE, 1, GOLD[4]);
      line0(p);
    }
  });
const jamb = full((p) => {
  silk(p, IVORY, 4, 9404);
  for (const x of [0, 16]) {
    p.rect(x + 4, 0, 2, TILE, GOLD[3]);
    p.rect(x + 4, 0, 1, TILE, GOLD[5]);
    p.rect(x + 10, 0, 1, TILE, IVORY[2]);
  }
});
const coffer = (lamp: boolean): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, IVORY[4]);
    bevel(p, 0, 0, TILE, TILE, IVORY[5], IVORY[2]);
    p.rect(3, 3, 26, 26, ROSE[3]);
    bevel(p, 3, 3, 26, 26, IVORY[2], GOLD[4]);
    speckle(p, ROSE, 4, 9405, 0.08, 5, 5, 22, 22);
    bevel(p, 6, 6, 20, 20, GOLD[2], IVORY[5]);
    if (lamp) for (let k = 0; k < 4; k++) p.disc(16, 16, 9 - k * 2.2, 9 - k * 2.2, k === 0 ? GOLD[3] : PEARL[1 + k]);
    else {
      for (const a of [0, 1, 2, 3]) arc(p, a & 1 ? 25 : 7, a & 2 ? 25 : 7, 8, GOLD[3], 0, 6.3);
      p.disc(16, 16, 3, 3, GOLD[5]);
      p.disc(16, 16, 1.4, 1.4, AQUA[3]);
    }
    bevel(p, 0, 0, TILE, TILE, IVORY[5], IVORY[2]);
  });
const tread = full((p) => {
  marble(p, IVORY, 4, 9406, [IVORY[2], IVORY[3], GOLD[4]], 1);
  for (let y = 0; y < TILE; y += 8) {
    p.rect(0, y, TILE, 1, GOLD[4]);
    p.rect(0, y + 1, TILE, 1, IVORY[2]);
  }
});
const stairfront = full((p) => {
  marble(p, ROSE, 3, 9407, [ROSE[1], ROSE[4], GOLD[3]], 1);
  for (let y = 0; y < TILE; y += 4) {
    p.rect(0, y, TILE, 1, GOLD[4]);
    p.rect(0, y + 1, TILE, 1, PEARL[2]);
    p.rect(0, y + 3, TILE, 1, ROSE[1]);
  }
});
/** Säule: Rosenmarmor, kanneliert; oben ein Kranz aus vergoldeten Palmwedeln */
const column = (kind: 'base' | 'shaft' | 'ring' | 'cap'): Pix =>
  full((p) => {
    const flute = [1, 3, 4, 5, 5, 4, 3, 2];
    for (let x = 0; x < TILE; x++) p.rect(x, 0, 1, TILE, ROSE[flute[x & 7]]);
    const rng = mulberry32(9410 + kind.length);
    for (let k = 0; k < 34; k++) p.set(rng() * 32, rng() * 32, ROSE[2]);
    if (kind === 'base') {
      marble(p, NERO, 2, 9411, [GOLD[0], GOLD[1], GOLD[3]], 2, 0, 14, TILE, 17);
      for (const [y, h] of [
        [12, 2],
        [18, 1],
        [25, 2],
      ]) bar(p, 0, y, TILE, h);
      line0(p);
    } else if (kind === 'ring') {
      p.rect(0, 9, TILE, 13, GOLD[1]);
      for (let x = 0; x < TILE; x += 8) {
        fan(p, x + 4, 20, 4.4, 5, GOLD, [AQUA[1], AQUA[2], AQUA[2], AQUA[3], AQUA[4]]);
        p.set(x + 4, 12, GOLD[5]);
      }
      bar(p, 0, 8, TILE, 2);
      bar(p, 0, 21, TILE, 2);
    } else if (kind === 'cap') {
      p.rect(0, 0, TILE, TILE, ROSE[1]);
      for (let x = 0; x < TILE; x += 8) {
        for (let y = 2; y < TILE; y++) {
          const b = 4.4 - (y / TILE) * 2.2;
          p.rect(x + 4 - b, y, b * 2, 1, GOLD[y % 4 === 0 ? 2 : 3]);
          p.set(x + 4 - b, y, GOLD[1]);
          p.set(x + 4, y, GOLD[5]);
          if (y % 4 === 1) p.rect(x + 4 - b + 1, y, b, 1, GOLD[4]);
        }
      }
      bar(p, 0, 0, TILE, 3);
      bar(p, 0, 28, TILE, 3);
    }
  });
/** Läufer in Petrol entlang x, darauf Muscheln in Gold. side: -1 = Nordkante, 1 = Südkante, 0 = Mitte */
const runner = (side: number): Pix =>
  full((p) => {
    speckle(p, PETROL, 2, 9420 + side, 0.12);
    for (const [cx, cy] of [
      [8, 8],
      [24, 24],
    ]) {
      for (const r of [7, 5, 3]) arc(p, cx - 3, cy, r, r === 5 ? ROSE[3] : GOLD[3], -Math.PI / 2, Math.PI / 2);
      p.rect(cx - 4, cy - 1, 2, 3, GOLD[5]);
    }
    if (side === 0) return;
    const y0 = side < 0 ? 0 : 24;
    p.rect(0, y0, TILE, 8, PETROL[0]);
    for (const o of [1, 6]) p.rect(0, y0 + o, TILE, 1, GOLD[4]);
    for (let x = 0; x < TILE; x += 8) {
      p.rect(x + 1, y0 + 3, 5, 2, ROSE[3]);
      p.rect(x + 1, y0 + 3, 1, 2, ROSE[5]);
    }
  });
const planter = furn((p) => {
  tiles(p, AQUA, 2, 8, 8, 9425, 0, 16, TILE, 16);
  bar(p, 0, 16, TILE, 2);
  for (const x of [8, 24]) fan(p, x, 29, 7, 7, GOLD, [AQUA[0], AQUA[1], AQUA[1], AQUA[2], AQUA[3]]);
});
/** Balustrade: Springbrunnen aus vergoldetem Eisen */
const rail = furn((p) => {
  p.rect(0, 16, TILE, 16, NERO[1]);
  for (const cx of [8, 24]) {
    p.rect(cx, 19, 1, 11, GOLD[4]);
    for (const [r, y] of [
      [3, 23],
      [5, 25],
      [7, 27],
    ]) {
      arc(p, cx - r / 2, y, r / 2, GOLD[4], 0, Math.PI);
      arc(p, cx + r / 2 + 0.5, y, r / 2, GOLD[4], 0, Math.PI);
    }
  }
  for (const x of [0, 16]) p.rect(x, 16, 1, 15, GOLD[3]);
  bar(p, 0, 16, TILE, 3);
  p.rect(0, 29, TILE, 2, GOLD[2]);
});
const railTop = full((p) => {
  p.rect(0, 0, TILE, TILE, NERO[2]);
  p.rect(0, 4, TILE, 24, GOLD[3]);
  p.rect(0, 5, TILE, 2, GOLD[5]);
  p.rect(0, 25, TILE, 2, GOLD[1]);
});
/** Fensterbank: Rosenmarmor */
const sill = furn((p) => {
  marble(p, ROSE, 3, 9426, [ROSE[1], ROSE[5], GOLD[3]], 1, 0, 16, TILE, 16);
  bar(p, 0, 16, TILE, 2);
  p.rect(0, 27, TILE, 4, NERO[2]);
  p.rect(0, 27, TILE, 1, GOLD[3]);
});

// ---------------------------------------------------------------- Hotelhalle

/** Sockel: Rosenmarmor in Gold gefasst, unten ein schwarzes Band */
const foyDado = full((p) => {
  silk(p, IVORY, 4, 9430);
  marble(p, ROSE, 3, 9431, [ROSE[1], ROSE[5], GOLD[4]], 2, 2, 4, 28, 19);
  bevel(p, 2, 4, 28, 19, GOLD[4], GOLD[1]);
  bevel(p, 4, 6, 24, 15, ROSE[2], ROSE[5]);
  bar(p, 0, 0, TILE, 2);
  p.rect(0, 25, TILE, 6, NERO[1]);
  p.rect(0, 25, TILE, 1, GOLD[4]);
  p.rect(0, 28, TILE, 1, NERO[3]);
  line0(p);
});
/** Wandfeld aus Lack; alt: mit einem Bündel goldener Stäbe */
const foyWall = (alt: boolean, upper = false): Pix =>
  full((p) => {
    silk(p, IVORY, 4, upper ? 9434 : 9433);
    p.rect(0, 0, 1, TILE, IVORY[2]);
    p.rect(1, 0, 1, TILE, GOLD[4]);
    if (alt) {
      for (let k = 0; k < 5; k++) {
        const x = 8 + k * 4;
        p.rect(x, 0, 2, TILE, GOLD[k === 2 ? 4 : 3]);
        p.rect(x, 0, 1, TILE, GOLD[5]);
        p.rect(x + 2, 0, 1, TILE, IVORY[2]);
      }
    } else if (upper) {
      for (let k = 0; k < 3; k++) for (let i = 0; i <= 12; i++) {
        p.set(16 - i, 8 + k * 7 + i * 0.6, GOLD[k === 1 ? 4 : 3]);
        p.set(17 + i, 8 + k * 7 + i * 0.6, GOLD[k === 1 ? 4 : 3]);
      }
    } else bevel(p, 6, 3, 22, 26, IVORY[2], IVORY[5]);
  });
/** Gesims mit Lichtkehle (zu sehen ist oft nur die untere Hälfte) */
const cornice = (A: Col[], L: Col[]): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, A[4]);
    for (const [y, h, c] of [
      [0, 7, 3],
      [7, 5, 5],
      [18, 5, 4],
      [23, 5, 5],
    ]) {
      p.rect(0, y, TILE, h, A[c]);
      p.rect(0, y, TILE, 1, A[5]);
      p.rect(0, y + h - 1, TILE, 1, A[1]);
    }
    p.rect(0, 12, TILE, 6, L[3]);
    p.rect(0, 17, TILE, 1, L[1]);
    for (let x = 0; x < TILE; x += 8) p.rect(x, 12, 1, 6, GOLD[2]);
    for (let x = 0; x < TILE; x += 4) p.rect(x + 1, 24, 2, 3, GOLD[x % 8 ? 3 : 4]);
    bar(p, 0, 28, TILE, 3);
  });
/** Wandleuchte: eine Muschel aus Perlglas, darunter ein Tropfen */
const shell = (q: Pix, L: Col[] = GLOW): Pix =>
  over(q, (p) => {
    p.disc(16, 17, 12, 12, GOLD[1]);
    fan(p, 16, 20, 12, 9, L, [L[1], L[1], L[2], L[3]], 0.2);
    fan(p, 16, 20, 7, 7, L, [L[2], L[2], L[3], L[3]], 0.3);
    p.rect(4, 20, 24, 2, GOLD[4]);
    p.rect(8, 22, 16, 2, GOLD[3]);
    p.rect(12, 24, 8, 2, GOLD[2]);
    p.rect(15, 26, 2, 4, GOLD[4]);
  });
/** Schlüsselbrett hinter der Rezeption: Fächer mit Nummern, Schlüsseln und Briefen */
const keys = full((p) => {
  wood(p, WALN, 2, 9436);
  const rng = mulberry32(9437);
  for (let y = 1; y < 30; y += 10) {
    for (let x = 1; x < 30; x += 8) {
      p.rect(x, y, 7, 8, INK);
      p.rect(x, y + 7, 7, 1, WALN[4]);
      p.rect(x + 2, y, 3, 2, IVORY[4]);
      const r = rng();
      if (r < 0.6) {
        p.rect(x + 3, y + 3, 1, 3, GOLD[5]);
        p.rect(x + 2, y + 5, 3, 2, r < 0.3 ? ROSE[3] : AQUA[3]);
      } else if (r < 0.85) {
        p.rect(x + 1, y + 4, 5, 3, IVORY[5]);
        p.set(x + 3, y + 5, OX[4]);
      }
    }
  }
  bar(p, 0, 30, TILE, 2);
});
/** Marmorboden: Elfenbein und Rosé im Schach, in den Ecken ein kleines schwarzes Karo */
const foyFloor = (alt: boolean): Pix =>
  full((p) => {
    marble(p, alt ? ROSE : IVORY, alt ? 3 : 5, alt ? 9442 : 9441, alt ? [ROSE[2], ROSE[4], GOLD[4]] : [IVORY[3], IVORY[4], GOLD[4]], 2);
    p.rect(0, 0, TILE, 1, alt ? ROSE[2] : IVORY[3]);
    p.rect(0, 0, 1, TILE, alt ? ROSE[2] : IVORY[3]);
    for (const [cx, cy] of [
      [0, 0],
      [31, 0],
      [0, 31],
      [31, 31],
    ]) for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) if (Math.abs(x) + Math.abs(y) < 7) p.set(cx + x, cy + y, Math.abs(x) + Math.abs(y) > 5 ? GOLD[4] : NERO[1]);
  });
const rosette = full((p) => {
  marble(p, IVORY, 5, 9443, [IVORY[3], IVORY[4], GOLD[4]], 1);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const dx = x - 15.5,
      dy = y - 15.5;
    const d = Math.hypot(dx, dy),
      a = ((Math.atan2(dy, dx) / 6.2832 + 1) * 16) % 2;
    if (d > 15) continue;
    p.set(x, y, d > 14 ? GOLD[4] : d < 3 ? GOLD[5] : d < 6 ? AQUA[a < 1 ? 1 : 2] : Math.abs(a - 1) < (15 - d) / 12 ? AQUA[2] : a < 1 ? ROSE[3] : ROSE[4]);
  }
});
const recep = furn((p) => {
  burl(p, 3, 9445, 0, 16, TILE, 16);
  bar(p, 0, 16, TILE, 2);
  for (const x of [8, 24]) {
    fan(p, x, 28, 7, 7, GOLD, [BURL[0], BURL[1], BURL[2], BURL[3], BURL[4]]);
    p.rect(x - 7, 28, 14, 1, GOLD[4]);
  }
  p.rect(0, 30, TILE, 1, GOLD[2]);
});
const recepTop = full((p) => {
  marble(p, NERO, 2, 9446, [GOLD[0], GOLD[1], GOLD[3]], 2);
  bevel(p, 0, 0, TILE, TILE, GOLD[4], GOLD[2]);
});
const sofa = (R: Col[], seed: number): [Pix, Pix] => [
  furn((p) => {
    folds(p, R, 3, 8, 0, 16, TILE, 12);
    p.rect(0, 16, TILE, 1, R[5] ?? R[4]);
    p.rect(0, 21, TILE, 1, R[1]);
    p.rect(0, 28, TILE, 3, GOLD[2]);
    p.rect(0, 28, TILE, 1, GOLD[4]);
  }),
  full((p) => {
    speckle(p, R, 3, seed, 0.1);
    for (const y of [0, 16]) {
      p.rect(0, y, TILE, 1, R[1]);
      p.rect(0, y + 1, TILE, 1, pick(R, 5));
    }
    for (const x of [0, 16]) p.rect(x, 0, 1, TILE, R[1]);
    for (const [x, y] of [
      [8, 8],
      [24, 8],
      [8, 24],
      [24, 24],
    ]) p.rect(x, y, 2, 2, R[1]);
  }),
];
const [sofaSide, sofaTop] = sofa(ROSE, 9447);
const [banq, banqTop] = sofa(ramp('#22070c', '#430f18', '#661a24', '#872733', '#a83a45', '#c8585e'), 9448);

// ---------------------------------------------------------------- Palmenhof

/** Spalier in Elfenbein vor Spiegelglas, daran Ranken */
const lattice = full((p) => {
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(AQUA, 2.2 - y / 40 + ((x + y * 2) % 19 < 2 ? 1 : 0)));
  for (let k = -TILE; k < TILE * 2; k += 8) for (let i = 0; i < 26; i++) {
    p.set(k + i, i, IVORY[4]);
    p.set(k + i + 1, i, IVORY[2]);
    p.set(k + 26 - i, i, IVORY[5]);
  }
  const rng = mulberry32(9450);
  for (let k = 0; k < 46; k++) {
    const x = rng() * 32,
      y = 6 + rng() * 19;
    p.rect(x, y, 2, 1, pick(LEAF, 2 + rng() * 4));
    if (rng() < 0.16) p.set(x, y - 1, ROSE[4]);
  }
  bar(p, 0, 0, TILE, 3);
  p.rect(0, 26, TILE, 5, AQUA[0]);
  p.rect(0, 26, TILE, 1, GOLD[4]);
  line0(p);
});
/** Das Wandbild des Palmenhofs: Flamingos im Schilf vor einer aufgehenden Sonne, vier Felder breit und zwei hoch */
const mural = ((): Pix[] => {
  const W = TILE * 4,
    H = TILE * 2;
  const p = new Pix(W, H);
  const SKY = ['#8fcfc6', '#b4dfd2', '#d8ebd8', '#f3e6cc', '#f6cfb8', '#eeb0a2'].map((c) => parseInt(c.slice(1), 16));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) p.set(x, y, SKY[Math.min(5, Math.floor((y / 46) * 6 + ((x ^ y) & 1 ? 0.25 : -0.25)))] ?? SKY[5]);
  // Sonne mit Strahlen bis an den Rand
  for (let y = 0; y < 46; y++) for (let x = 0; x < W; x++) {
    const dx = x - 63.5,
      dy = 45 - y;
    const d = Math.hypot(dx, dy);
    if (d < 17) p.set(x, y, d > 15.4 ? GOLD[5] : d > 13 ? GOLD[3] : ROSE[d > 7 ? 3 : 4]);
    else if (Math.floor((Math.atan2(dy, dx) / Math.PI) * 22) & 1 && (d % 9 < 6 || d < 30)) p.set(x, y, d < 34 ? 0xf9e2b0 : 0xe6ead0);
  }
  // Wasser in Schuppen
  for (let y = 45; y < H; y++) for (let x = 0; x < W; x++) {
    const v = (x + (Math.floor((y - 45) / 4) & 1 ? 8 : 0)) % 16;
    const e = Math.abs(((y - 45) % 4) - (v < 8 ? v / 3 : (16 - v) / 3));
    p.set(x, y, e < 0.7 ? 0xd8f2ea : pick(AQUA, 2 + ((x >> 4) + (y >> 2)) % 2));
  }
  // Flamingos
  const PINK = ramp('#8a3038', '#c4545c', '#e8848a', '#f8b4b2');
  const bird = (x: number, y: number, s: number, up: boolean): void => {
    p.disc(x, y, 8, 5.4, PINK[1]);
    p.disc(x, y - 1, 7.4, 4.6, PINK[2]);
    for (let k = 0; k < 4; k++) p.line(x - s * (2 + k), y - 1 + k, x - s * (11 - k), y + 1 + k, k & 1 ? PINK[3] : PINK[0]);
    // der Hals: ein S
    let nx = x + s * 6,
      ny = y - 2;
    for (let k = 0; k < 24; k++) {
      const a = k / 23;
      nx = x + s * (6 + Math.sin(a * Math.PI * 1.3) * 5 - (up ? 0 : a * -5));
      ny = up ? y - 2 - a * 19 : y - 2 - Math.sin(a * Math.PI) * 9 + a * 13;
      p.disc(nx, ny, 1.7, 1.5, PINK[2]);
      p.set(nx - s, ny, PINK[3]);
    }
    p.disc(nx + s, ny - 1, 2.6, 2.2, PINK[3]);
    p.set(nx + s * 1.5, ny - 2, INK);
    for (let k = 0; k < 4; k++) p.rect(nx + s * (3 + k * 0.7), ny - 1 + k, 1, 2, k > 1 ? INK : IVORY[4]);
    // Beine
    p.line(x - 1, y + 5, x - 1, y + 21, PINK[0]);
    p.line(x + 3, y + 5, x + 1 + s * 5, y + 12, PINK[0]);
    p.line(x + 1 + s * 5, y + 12, x + 1, y + 14, PINK[0]);
  };
  bird(27, 33, 1, true);
  bird(101, 34, -1, true);
  bird(84, 40, -1, false);
  // Schilf und Palmblätter, in Gold gehöht
  const rng = mulberry32(9455);
  for (let k = 0; k < 40; k++) {
    const side = k % 4;
    const x = side === 0 ? rng() * 14 : side === 1 ? W - rng() * 14 : side === 2 ? 44 + rng() * 8 : 116 - rng() * 60;
    const h = side > 1 ? 8 + rng() * 8 : 18 + rng() * 26;
    const lean = (rng() - 0.5) * 12;
    for (let i = 0; i < h; i++) p.set(x + lean * (i / h) ** 2, H - 3 - i, i % 5 === 0 ? GOLD[4] : pick(LEAF, 2 + rng() * 3));
  }
  for (const [cx, s] of [
    [0, 1],
    [W - 1, -1],
  ]) for (let k = 0; k < 7; k++) for (let i = 0; i < 26; i++) {
    const a = 0.2 + k * 0.24;
    const x = cx + s * Math.cos(a) * i,
      y = 4 + Math.sin(a) * i * 0.8 + (i * i) / 60;
    p.rect(x, y, 2, 1, pick(LEAF, 3 + (k & 1) + (i > 20 ? 1 : 0)));
    if (i % 3 === 0) p.set(x, y - 1, GOLD[4]);
  }
  for (const x of [0, W - 2]) p.rect(x, 0, 2, H, GOLD[3]);
  p.rect(0, 0, W, 1, GOLD[4]);
  p.rect(0, H - 2, W, 2, GOLD[3]);
  p.rect(0, H - 2, W, 1, GOLD[5]);
  return Array.from({ length: 8 }, (_, k) => full((q) => {
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const i = ((y + (k >> 2) * TILE) * W + x + (k & 3) * TILE) * 4;
      q.set(x, y, (p.d[i] << 16) | (p.d[i + 1] << 8) | p.d[i + 2]);
    }
  }));
})();
/** Der Tambour unter der Kuppel: hohe Scheiben aus rosa und türkisem Glas */
const drum = full((p) => {
  p.rect(0, 0, TILE, TILE, GOLD[1]);
  for (let k = 0; k < 4; k++) {
    const L = k & 1 ? PINKG : LAGOON.slice(2);
    for (let y = 2; y < 30; y++) for (let x = 0; x < 6; x++) p.set(k * 8 + 1 + x, y, pick(L, 1 + Math.sin((x / 5) * Math.PI) * 1.4 - (y > 24 ? 0.6 : 0)));
    p.rect(k * 8 + 1, 15, 6, 1, GOLD[2]);
  }
  bar(p, 0, 0, TILE, 2);
  bar(p, 0, 29, TILE, 3);
});
/** Die Kuppel: Schuppen aus Perlglas zwischen Stegen; sun: ihre Mitte */
const dome = (kind: 0 | 1 | 2 | 3): Pix =>
  full((p) => {
    if (kind === 3) {
      p.rect(0, 0, TILE, TILE, GOLD[2]);
      bevel(p, 0, 0, TILE, TILE, GOLD[4], GOLD[1]);
      for (const [x, y] of [
        [4, 4],
        [17, 4],
        [4, 17],
        [17, 17],
      ]) pane(p, x, y, 11, 11, 4, (x + y) % 2 ? PINKG : PEARL);
      return;
    }
    const n = tileNoise(9460 + kind, 3, 3);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const d = Math.hypot(x - 15.5, y - 15.5);
      if (kind === 2) p.set(x, y, d < 5 ? PEARL[4] : Math.floor((Math.atan2(y - 15.5, x - 15.5) / Math.PI + 1) * 8) & 1 ? PEARL[3] : PINKG[1 + (d > 11 ? 0 : 1)]);
      else p.set(x, y, pick(kind ? LAGOON : PEARL, 2.6 + (n(x / TILE, y / TILE) > 0.6 ? 0.8 : 0) - (d > 14 ? 0.7 : 0)));
    }
    if (kind !== 2) {
      for (const r of [15, 10, 5]) {
        arc(p, 16, 31, r, GOLD[2]);
        arc(p, 0, 15, r, GOLD[2]);
        arc(p, 32, 15, r, GOLD[2]);
      }
    } else for (const r of [5, 11, 15]) arc(p, 15.5, 15.5, r, GOLD[2], 0, 6.3);
    p.rect(0, 0, TILE, 1, GOLD[1]);
    p.rect(0, 0, 1, TILE, GOLD[1]);
  });
const scallop = (alt: boolean): Pix =>
  full((p) => {
    // (die Schuppen über den Rand hinweg sind immer Elfenbein: so passen beide Kacheln aneinander)
    scales(p, [alt ? AQUA : ROSE, IVORY], 4, 16, GOLD[4], 9464);
  });
/** Hof: Mosaik aus kleinen Steinen, eine Welle läuft hindurch */
const mosaic = (alt: boolean): Pix =>
  full((p) => {
    const rng = mulberry32(alt ? 9467 : 9466);
    for (let y = 0; y < TILE; y += 4) for (let x = 0; x < TILE; x += 4) {
      const v = Math.sin(((x + (alt ? 16 : 0)) / 32) * 6.283) * 6 + 16;
      const near = Math.abs(y + 2 - v);
      const R = near < 4 ? GOLD : near < 9 ? AQUA : ROSE;
      const b = (near < 4 ? 3 : near < 9 ? 2 : 4) + (rng() < 0.3 ? 1 : rng() < 0.25 ? -1 : 0);
      p.rect(x, y, 4, 4, pick(R, b - 2));
      p.rect(x, y, 3, 3, pick(R, b));
    }
  });
const tea = furn((p) => {
  p.rect(0, 16, TILE, 15, INK);
  p.rect(1, 16, 30, 4, ROSE[4]);
  bar(p, 1, 19, 30, 2);
  p.rect(14, 21, 4, 8, GOLD[3]);
  p.rect(14, 21, 1, 8, GOLD[5]);
  p.rect(8, 28, 16, 3, GOLD[2]);
});
const teaTop = full((p) => {
  marble(p, ROSE, 4, 9468, [ROSE[2], ROSE[5], GOLD[4]], 2);
  bevel(p, 0, 0, TILE, TILE, GOLD[4], GOLD[2]);
  bevel(p, 1, 1, 30, 30, GOLD[5], GOLD[3]);
});
const fount = furn((p) => {
  tiles(p, AQUA, 3, 4, 4, 9469, 0, 18, TILE, 10);
  bar(p, 0, 16, TILE, 3);
  waves(p, 20, 7, LAPIS, GOLD[5]);
  p.rect(0, 28, TILE, 3, ROSE[2]);
  p.rect(0, 28, TILE, 1, ROSE[5]);
});
const piano = furn((p) => {
  p.rect(0, 16, TILE, 15, NERO[1]);
  p.rect(0, 16, TILE, 1, NERO[5]);
  p.rect(0, 18, TILE, 1, GOLD[3]);
  for (let x = 0; x < TILE; x++) if ((x * 7) % 11 < 2) p.rect(x, 20, 1, 4, NERO[4]);
  p.rect(0, 26, TILE, 5, INK);
  p.rect(4, 26, 3, 5, NERO[2]);
  p.rect(25, 26, 3, 5, NERO[2]);
  p.rect(4, 29, 3, 2, GOLD[3]);
  p.rect(25, 29, 3, 2, GOLD[3]);
});
const pianoTop = full((p) => {
  speckle(p, NERO, 1, 9470, 0.05);
  for (let k = 0; k < TILE; k++) if ((k + 6) % 32 < 14) for (let j = 0; j < 3; j++) p.set(k, (k + 8 + j) % 32, NERO[3 + (j === 1 ? 2 : 0)]);
  bevel(p, 0, 0, TILE, TILE, NERO[5], NERO[0]);
});

// ---------------------------------------------------------------- Flure, Zimmer, Suite, Bad

const hallw = (upper: boolean): Pix =>
  full((p) => {
    silk(p, ROSE, 3, 9480);
    // Damast: Fächer in versetzten Reihen
    for (let y = 0; y < TILE + 8; y += 8) for (let x = (y >> 3) & 1 ? 0 : 8; x < TILE + 8; x += 16) for (const r of [6, 4, 2]) arc(p, x, y + 2, r, r === 4 ? GOLD[4] : ROSE[2]);
    if (upper) {
      p.rect(0, 0, TILE, 2, ROSE[2]);
      return;
    }
    p.rect(0, 12, TILE, 20, NAVY[2]);
    silk(p, NAVY, 3, 9481, 0, 13, TILE, 18);
    for (const x of [2, 18]) {
      p.rect(x, 16, 12, 10, NAVY[1]);
      bevel(p, x, 16, 12, 10, GOLD[3], GOLD[1]);
    }
    bar(p, 0, 11, TILE, 2);
    p.rect(0, 28, TILE, 3, NAVY[1]);
    p.rect(0, 28, TILE, 1, GOLD[3]);
    line0(p);
  });
const carpet = full((p) => {
  scales(p, [NAVY, PETROL], 2, 8, GOLD[3], 9482);
  for (let y = 0; y < TILE; y += 4) for (let x = (y >> 2) & 1 ? 8 : 0; x <= TILE; x += 16) p.rect(x - 1, y + 5, 2, 2, ROSE[3]);
});
/** Tapete der Zimmer: Streifen mit Muscheln bzw. mit Schilf; oben schlicht mit Bordüre */
const room = (A: Col[], alt: boolean, upper: boolean): Pix =>
  full((p) => {
    for (let x = 0; x < TILE; x++) p.rect(x, 0, 1, TILE, pick(A, x % 16 < 8 ? 4 : 3));
    for (const x of [0, 8, 16, 24]) p.rect(x, 0, 1, TILE, pick(A, 5));
    for (let y = upper ? 12 : 2; y < 30; y += 10) for (const x of [4, 20]) {
      if (alt) {
        p.line(x, y + 7, x - 2, y, GOLD[3]);
        p.line(x, y + 7, x + 1, y - 1, GOLD[4]);
        p.line(x + 1, y + 7, x + 3, y + 1, GOLD[3]);
      } else fan(p, x, y + 5, 4, 5, GOLD, [A[2], A[2], A[2], A[3], A[3]]);
    }
    if (upper) {
      p.rect(0, 0, TILE, 8, A[2]);
      for (const x of [0, 8, 16, 24]) fan(p, x + 4, 7, 4, 5, GOLD, [A[1], A[1], A[1], A[2], A[2]]);
      bar(p, 0, 8, TILE, 2);
    } else {
      p.rect(0, 25, TILE, 6, IVORY[4]);
      p.rect(0, 25, TILE, 1, GOLD[4]);
      p.rect(0, 28, TILE, 1, IVORY[2]);
      line0(p);
    }
  });
const rug = (A: Col[], B: Col[], seed: number): Pix =>
  full((p) => {
    speckle(p, A, 2, seed, 0.16);
    for (const [cx, cy] of [
      [8, 8],
      [24, 24],
    ]) {
      for (const r of [6, 4]) arc(p, cx, cy, r, B[r === 6 ? 3 : 4], 0, 6.3);
      p.rect(cx - 1, cy - 1, 2, 2, GOLD[4]);
    }
    for (let k = 0; k < TILE; k++) {
      p.set(k, (k + 16) % 32, A[1]);
      p.set(k, (48 - k) % 32, A[1]);
    }
  });
/** Fenster zur Nacht, davor Vorhänge; upper: mit Schabracke */
const night = (upper: boolean): Pix =>
  full((p) => {
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(DUSK, upper ? 1 + y / 20 : 2.4 + y / 24));
    const rng = mulberry32(9490);
    if (!upper) for (let k = 0; k < 6; k++) {
      const x = 6 + k * 4,
        h = 8 + Math.floor(rng() * 12);
      p.rect(x, 26 - h, 4, h, DUSK[0]);
      for (let y = 27 - h; y < 25; y += 2) for (const o of [0, 2]) if (rng() < 0.5) p.set(x + o, y, GLOW[1 + Math.floor(rng() * 2)]);
    } else for (let k = 0; k < 8; k++) p.set(7 + rng() * 18, 9 + rng() * 22, GLOW[3]);
    p.rect(15, 0, 2, TILE, IVORY[4]);
    p.rect(15, 0, 1, TILE, IVORY[5]);
    p.rect(5, 14, 22, 1, IVORY[3]);
    for (const x of [0, 25]) folds(p, AQUA, 3, 4, x, 0, 7, TILE);
    if (upper) {
      folds(p, AQUA, 3, 6, 0, 0, TILE, 7);
      for (let x = 0; x < TILE; x += 4) p.rect(x + 1, 7, 2, 2, GOLD[4]);
      p.rect(0, 6, TILE, 1, GOLD[4]);
    } else {
      for (const x of [0, 25]) p.rect(x, 12, 7, 2, GOLD[4]);
      p.rect(0, 26, TILE, 5, IVORY[4]);
      p.rect(0, 26, TILE, 1, GOLD[4]);
      line0(p);
    }
  });
const bed = furn((p) => {
  folds(p, ROSE, 3, 6, 0, 16, TILE, 12);
  p.rect(0, 16, TILE, 3, IVORY[5]);
  p.rect(0, 19, TILE, 1, GOLD[4]);
  p.rect(0, 28, TILE, 3, WALN[2]);
});
const bedTop = full((p) => {
  silk(p, ROSE, 4, 9492);
  for (let k = -32; k < 64; k += 8) for (let i = 0; i < 32; i++) {
    p.set(k + i, i, ROSE[2]);
    p.set(k + 32 - i, i, ROSE[2]);
  }
  for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x += 8) p.set(x + 4, y + 4, GOLD[4]);
});
const pillow = full((p) => {
  silk(p, IVORY, 4, 9493);
  p.rect(3, 4, 26, 24, IVORY[5]);
  bevel(p, 3, 4, 26, 24, 0xfffdf4, IVORY[2]);
  bevel(p, 6, 7, 20, 18, ROSE[4], ROSE[3]);
  fan(p, 16, 20, 6, 7, GOLD, [IVORY[4], IVORY[4], IVORY[5], IVORY[5]]);
});
const dresser = furn((p) => {
  burl(p, 3, 9494, 0, 16, TILE, 15);
  bar(p, 0, 16, TILE, 1);
  for (const x of [0, 16]) {
    bevel(p, x + 1, 18, 14, 11, BURL[5], BURL[0]);
    p.rect(x + 7, 22, 2, 3, GOLD[5]);
  }
});
const wardrobe = full((p) => {
  burl(p, 3, 9495);
  bevel(p, 1, 1, 14, 28, BURL[5], BURL[0]);
  bevel(p, 17, 1, 14, 28, BURL[5], BURL[0]);
  for (const x of [13, 18]) p.rect(x, 11, 1, 7, GOLD[5]);
  for (const x of [8, 24]) p.rect(x, 3, 1, 24, GOLD[3]);
  p.rect(0, 0, TILE, 1, GOLD[4]);
});
/** Suite: Paneele aus Blattsilber, darin ein Kranich; oben Lack in Rosé */
const suite = (upper: boolean): Pix =>
  full((p) => {
    if (!upper) {
      const rng = mulberry32(9500);
      for (let y = 0; y < TILE; y += 8) for (let x = 0; x < TILE; x += 8) {
        const b = 3 + Math.floor(rng() * 2);
        for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) p.set(x + i, y + j, pick(SILVER, b + (rng() < 0.08 ? -1 : 0) + (i === 0 || j === 0 ? 1 : 0)));
      }
      // Kranich
      p.line(16, 24, 14, 13, IVORY[5]);
      p.disc(16, 16, 5, 3, IVORY[5]);
      p.disc(18, 17, 3, 2, INK);
      for (let k = 0; k < 8; k++) p.set(11 - Math.sin(k * 0.5) * 2, 15 - k, IVORY[5]);
      p.set(11, 6, OX[4]);
      p.line(10, 7, 7, 8, GOLD[3]);
      p.line(17, 19, 17, 25, NERO[3]);
      for (let k = 0; k < 5; k++) p.line(26 + (k & 1), 26, 24 + k * 2, 8 + k * 2, LEAF[3]);
      bar(p, 0, 0, TILE, 2);
      p.rect(0, 26, TILE, 5, NERO[1]);
      p.rect(0, 26, TILE, 1, GOLD[4]);
      line0(p);
    } else {
      silk(p, ROSE, 3, 9501);
      p.rect(0, 0, 1, TILE, GOLD[3]);
      p.rect(16, 0, 1, TILE, GOLD[3]);
      for (const x of [8, 24]) for (let y = 4; y < 30; y += 9) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (Math.abs(i) + Math.abs(j) < 4) p.set(x + i, y + j, Math.abs(i) + Math.abs(j) > 2 ? GOLD[4] : ROSE[1]);
    }
  });
const suiteFloor = full((p) => {
  speckle(p, IVORY, 4, 9502, 0.14);
  for (let r = 6; r < 46; r += 8) arc(p, 0, 31, r, r % 16 === 6 ? GOLD[3] : ROSE[3], 0, Math.PI / 2);
});
const bath = full((p) => {
  tiles(p, AQUA, 4, 8, 8, 9510, 0, 0, TILE, 24);
  p.rect(0, 0, TILE, 4, NERO[1]);
  for (let x = 0; x < TILE; x += 4) p.rect(x, 1, 2, 2, x % 8 ? GOLD[4] : PORC[4]);
  p.rect(0, 24, TILE, 7, NERO[1]);
  p.rect(0, 24, TILE, 1, GOLD[4]);
  p.rect(0, 28, TILE, 1, NERO[4]);
  line0(p);
});
const bathFloor = each((x, y) => {
  // Sechsecke in Weiß, dazwischen Blüten in Schwarz
  const r = 4;
  const row = Math.floor(y / r),
    cx = Math.floor((x + (row & 1) * 2) / 4);
  const ex = (x + (row & 1) * 2) % 4,
    ey = y % r;
  if (ex === 3 || ey === 3) return PORC[1];
  return cx % 4 === 1 && row % 4 === 1 ? NERO[2] : cx % 4 === 3 && row % 4 === 3 ? AQUA[2] : pick(PORC, 4 + ((cx * 7 + row * 5) % 3 === 0 ? 1 : 0));
});
const tub = furn((p) => {
  speckle(p, PORC, 4, 9512, 0.05, 0, 16, TILE, 15);
  p.rect(0, 16, TILE, 2, PORC[5]);
  p.rect(0, 18, TILE, 1, PORC[2]);
  bar(p, 0, 22, TILE, 1);
  for (const x of [6, 25]) p.disc(x, 29, 2.4, 2, GOLD[3]);
});
const tubTop = full((p) => {
  p.rect(0, 0, TILE, TILE, PORC[5]);
  for (let y = 3; y < 29; y++) for (let x = 3; x < 29; x++) p.set(x, y, pick(AQUA, 4 + Math.sin(x * 0.7 + Math.sin(y * 0.5) * 2) * 0.7));
  bevel(p, 2, 2, 28, 28, PORC[2], PORC[4]);
  const rng = mulberry32(9513);
  for (let k = 0; k < 26; k++) p.disc(5 + rng() * 12, 5 + rng() * 22, 2, 2, PORC[4 + (k & 1)]);
});
const basin = furn((p) => {
  p.rect(0, 16, TILE, 15, INK);
  p.rect(0, 16, TILE, 6, PORC[4]);
  p.rect(0, 16, TILE, 1, PORC[5]);
  p.rect(0, 21, TILE, 1, PORC[1]);
  for (const x of [3, 27]) p.rect(x, 22, 2, 9, GOLD[4]);
  p.rect(14, 22, 4, 6, CHROME[4]);
});
const basinTop = full((p) => {
  marble(p, NERO, 2, 9514, [PORC[2], PORC[3], PORC[4]], 2);
  p.disc(16, 17, 11, 9.5, PORC[2]);
  p.disc(16, 17, 10, 8.5, PORC[5]);
  p.disc(16, 18, 7.6, 6, PORC[3]);
  p.disc(16, 18, 1.4, 1.4, NERO[1]);
  p.rect(14, 3, 4, 8, GOLD[4]);
  p.rect(14, 3, 1, 8, GOLD[5]);
  for (const x of [8, 22]) p.disc(x + 1, 6, 2, 2, GOLD[4]);
});

// ---------------------------------------------------------------- Dienst, Juwelier, Friseur

const serv = (upper: boolean): Pix =>
  full((p) => {
    speckle(p, CREAM, 4, 9520, 0.06);
    if (upper) {
      p.rect(0, 0, TILE, 1, CREAM[2]);
      return;
    }
    tiles(p, PORC, 3, 8, 4, 9521, 0, 6, TILE, 20, true);
    p.rect(0, 4, TILE, 2, AQUA[1]);
    p.rect(0, 26, TILE, 5, AQUA[0]);
    line0(p);
  });
const linen = full((p) => {
  wood(p, WALN, 3, 9522);
  const rng = mulberry32(9523);
  for (const y of [1, 11, 21]) {
    p.rect(1, y, 30, 9, WALN[0]);
    for (let x = 2; x < 30; x += 9) {
      const R = [IVORY, ROSE, AQUA, PORC][Math.floor(rng() * 4)];
      for (let k = 0; k < 3; k++) {
        p.rect(x, y + 7 - k * 2, 8, 2, pick(R, 4 - (k & 1)));
        p.rect(x, y + 7 - k * 2, 8, 1, pick(R, 5));
      }
    }
    p.rect(0, y + 9, TILE, 1, WALN[5]);
  }
});
const washer = full((p) => {
  speckle(p, PORC, 4, 9525, 0.04);
  bevel(p, 0, 0, TILE, TILE, PORC[5], PORC[1]);
  p.disc(16, 18, 10.6, 10.6, CHROME[5]);
  p.disc(16, 18, 9, 9, CHROME[1]);
  for (let y = 10; y < 27; y++) for (let x = 7; x < 26; x++) if (Math.hypot(x - 15.5, y - 17.5) < 8) p.set(x, y, pick(AQUA, 1.6 + Math.sin(x * 0.8 + y * 0.6) * 1.2));
  p.disc(13, 21, 3, 2, IVORY[4]);
  p.rect(3, 2, 26, 4, CHROME[4]);
  p.set(6, 4, emi('#ff5a3a'));
  p.set(9, 4, emi('#6dffb0'));
  p.disc(25, 4, 1.6, 1.6, NERO[2]);
  line0(p);
});
/** Samtnischen mit Schmuck unter kleinen Lampen */
const jewel = (seed: number): Pix =>
  full((p) => {
    burl(p, 2, 9530 + seed);
    const V = seed ? OX : NAVY;
    for (const x of [2, 17]) {
      p.rect(x, 3, 13, 20, INK);
      for (let y = 4; y < 22; y++) p.rect(x + 1, y, 11, 1, pick(V, y < 9 ? 4 : y < 15 ? 3 : 2));
      p.rect(x + 3, 4, 7, 1, PEARL[4]);
      bevel(p, x, 3, 13, 20, GOLD[4], GOLD[1]);
      if ((x > 9) === !!seed) {
        // Halsband
        for (let k = 0; k <= 10; k++) p.set(x + 2 + k * 0.85, 11 + Math.sin((k / 10) * Math.PI) * 7, k % 2 ? 0xffffff : AQUA[5]);
        p.disc(x + 6, 19, 1.6, 1.6, emi('#8ff0ff'));
      } else {
        p.disc(x + 6, 18, 3.4, 2.6, GOLD[4]);
        p.disc(x + 6, 14, 2, 2.4, emi('#ff7a90'));
        p.set(x + 5, 13, 0xffffff);
      }
    }
    p.rect(0, 25, TILE, 6, NERO[1]);
    p.rect(0, 25, TILE, 1, GOLD[4]);
    line0(p);
  });
const jewelFloor = each((x, y) => {
  const d = Math.abs((x % 16) - 7.5) + Math.abs((y % 16) - 7.5);
  return d < 3 ? GOLD[4] : d < 7 ? OX[2] : d < 8 ? GOLD[2] : pick(NERO, 2 + ((x * 3 + y * 5) % 7 === 0 ? 1 : 0));
});
const show = furn((p) => {
  burl(p, 3, 9535, 0, 26, TILE, 5);
  p.rect(0, 16, TILE, 10, NAVY[2]);
  p.rect(1, 17, 30, 1, PEARL[3]);
  for (const [x, c] of [
    [5, emi('#ff7a90')],
    [12, emi('#8ff0ff')],
    [19, 0xffffff],
    [26, emi('#ffd27a')],
  ] as [number, Col][]) {
    p.rect(x - 2, 23, 5, 2, GOLD[4]);
    p.rect(x, 21, 2, 2, c);
  }
  bar(p, 0, 16, TILE, 1);
  bar(p, 0, 25, TILE, 1);
});
const showTop = full((p) => {
  p.rect(0, 0, TILE, TILE, NAVY[3]);
  speckle(p, NAVY, 3, 9536, 0.1);
  const rng = mulberry32(9537);
  for (let y = 5; y < 28; y += 7) for (let x = 5; x < 28; x += 7) {
    p.disc(x + 1, y + 1, 2, 2, GOLD[4]);
    p.set(x + 1, y, [emi('#ff7a90'), emi('#8ff0ff'), emi('#b0ffcc'), 0xffffff][Math.floor(rng() * 4)]);
  }
  for (let k = 0; k < 14; k++) p.set(4 + k, 20 - k, 0x9ab8d8);
  bevel(p, 0, 0, TILE, TILE, GOLD[5], GOLD[2]);
});
/** Friseur und Garderobe: Spiegel, ringsum Glühbirnen */
const bulbMirror = (round: boolean): Pix =>
  full((p) => {
    silk(p, round ? ROSE : ramp('#22070c', '#430f18', '#661a24', '#872733', '#a83a45', '#c8585e'), round ? 4 : 2, 9540);
    if (round) {
      p.disc(16, 14, 13, 13, GOLD[3]);
      for (let y = 2; y < 27; y++) for (let x = 3; x < 29; x++) if (Math.hypot(x - 15.5, y - 13.5) < 11.6) p.set(x, y, pick(SILVER, 3 + ((x + y) % 24 < 4 ? 2 : 0) - y / 26));
      for (let k = 0; k < 10; k++) p.set(16 + Math.cos(k * 0.628) * 12.4, 14 + Math.sin(k * 0.628) * 12.4, PEARL[4]);
    } else {
      p.rect(2, 1, 28, 26, NERO[2]);
      for (let y = 5; y < 23; y++) for (let x = 6; x < 26; x++) p.set(x, y, pick(SILVER, 2.4 + ((x + y) % 22 < 4 ? 2 : 0) - y / 26));
      for (let x = 4; x < 30; x += 6) for (const y of [3, 25]) p.disc(x, y, 1.6, 1.6, BULB[2]);
      for (let y = 9; y < 22; y += 6) for (const x of [4, 28]) p.disc(x, y, 1.6, 1.6, BULB[2]);
    }
    p.rect(0, 28, TILE, 3, NERO[1]);
    p.rect(0, 28, TILE, 1, GOLD[4]);
    line0(p);
  });
const check = (A: Col[], base: number, seed: number): Pix =>
  full((p) => {
    marble(p, A, base, seed, [A[base - 1], A[base], A[Math.min(A.length - 1, base + 1)]], 1);
    p.rect(0, 0, TILE, 1, A[base - 2]);
    p.rect(0, 0, 1, TILE, A[base - 2]);
  });
const vanity = furn((p) => {
  silk(p, IVORY, 4, 9545, 0, 16, TILE, 15);
  bar(p, 0, 16, TILE, 2);
  for (const x of [1, 17]) {
    bevel(p, x, 20, 14, 9, IVORY[2], GOLD[3]);
    p.disc(x + 7, 24, 1.4, 1.4, GOLD[5]);
  }
});
const vanityTop = full((p) => {
  marble(p, ROSE, 5, 9546, [ROSE[3], ROSE[4], GOLD[4]], 2);
  bevel(p, 0, 0, TILE, TILE, GOLD[4], GOLD[2]);
  // Tiegel, Bürste, Puderquaste
  p.disc(8, 9, 3, 3, AQUA[2]);
  p.disc(8, 9, 1.8, 1.8, AQUA[5]);
  p.rect(16, 6, 3, 6, GOLD[4]);
  p.rect(22, 18, 8, 3, WALN[4]);
  p.rect(22, 21, 8, 1, IVORY[5]);
  p.disc(9, 24, 4, 3, ROSE[2]);
  p.disc(9, 23, 3, 2, 0xfff4ee);
});

// ---------------------------------------------------------------- Speisesaal, Küche, Weinkeller

const dineDado = full((p) => {
  burl(p, 3, 9550);
  bevel(p, 2, 4, 28, 19, GOLD[4], GOLD[1]);
  bevel(p, 4, 6, 24, 15, BURL[1], BURL[5]);
  bar(p, 0, 0, TILE, 2);
  p.rect(0, 26, TILE, 5, NERO[1]);
  p.rect(0, 26, TILE, 1, GOLD[4]);
  line0(p);
});
/** Wand aus Petrol-Seide; tree: ein Baum aus Blattsilber über zwei Felder */
const dine = (tree: boolean, upper: boolean): Pix =>
  full((p) => {
    silk(p, PETROL, 2, upper ? 9552 : 9551);
    if (!tree) {
      for (const x of [0, 31]) p.rect(x, 0, 1, TILE, GOLD[3]);
      for (let y = 7; y < 32; y += 16) for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (Math.abs(i) + Math.abs(j) === 4) p.set(16 + i, y + j, GOLD[2]);
      return;
    }
    p.rect(0, 0, 1, TILE, GOLD[4]);
    p.rect(31, 0, 1, TILE, GOLD[4]);
    const rng = mulberry32(9553);
    if (!upper) {
      p.rect(15, 0, 3, 28, SILVER[3]);
      p.rect(15, 0, 1, 28, SILVER[5]);
      for (const [y, s] of [
        [10, 1],
        [16, -1],
        [4, -1],
      ]) p.line(16, y, 16 + s * 9, y - 7, SILVER[4]);
      p.rect(2, 28, 28, 1, GOLD[4]);
      for (let k = 0; k < 9; k++) p.line(3 + k * 3, 28, 2 + k * 3 + rng() * 4, 22 + rng() * 3, SILVER[2]);
      // Pfau
      p.disc(23, 21, 3, 4, AQUA[3]);
      p.line(23, 17, 22, 12, AQUA[4]);
      p.disc(22, 11, 1.4, 1.4, AQUA[4]);
      p.set(22, 9, GOLD[5]);
      for (let k = 0; k < 4; k++) p.line(24, 23, 30 - k, 28, AQUA[2 + (k & 1)]);
    } else {
      p.rect(15, 14, 3, 18, SILVER[3]);
      for (let k = 0; k < 90; k++) {
        const a = rng() * 6.28,
          r = Math.sqrt(rng()) * 13;
        const x = 16 + Math.cos(a) * r,
          y = 13 + Math.sin(a) * r * 0.85;
        p.rect(x, y, 2, 1, pick(SILVER, 2 + rng() * 4));
        if (rng() < 0.12) p.rect(x, y + 1, 2, 2, GOLD[4]);
      }
    }
  });
const dineFloor = full((p) => {
  // Parkett in Rauten
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const u = (x + y) % 16,
      v = (x - y + 64) % 16;
    const d = Math.floor((x + y) / 16) + Math.floor((x - y + 64) / 16);
    p.set(x, y, u === 0 || v === 0 ? BURL[1] : pick(BURL, (d & 1 ? 3 : 4) + ((d & 1 ? u : v) % 4 === 0 ? -1 : 0)));
  }
});
const dineCeil = (lamp: boolean): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, IVORY[4]);
    for (let k = 0; k < 4; k++) bevel(p, k * 3, k * 3, TILE - k * 6, TILE - k * 6, k & 1 ? GOLD[4] : IVORY[5], k & 1 ? GOLD[2] : IVORY[3]);
    if (lamp) pane(p, 8, 8, 16, 16, 5);
    else {
      p.rect(12, 12, 8, 8, PETROL[2]);
      p.disc(16, 16, 3, 3, GOLD[4]);
    }
  });
const cloth = furn((p) => {
  folds(p, IVORY, 4, 5, 0, 16, TILE, 14);
  p.rect(0, 16, TILE, 1, 0xfffdf4);
  p.rect(0, 28, TILE, 1, GOLD[3]);
});
const clothTop = (alt: boolean): Pix =>
  full((p) => {
    speckle(p, IVORY, 5, 9556, 0.05);
    bevel(p, 1, 1, 30, 30, IVORY[4], IVORY[4]);
    if (!alt) {
      p.disc(16, 16, 9, 9, PORC[2]);
      p.disc(16, 16, 8.4, 8.4, PORC[5]);
      p.disc(16, 16, 5.6, 5.6, PORC[3]);
      p.disc(16, 16, 5, 5, PORC[4]);
      arc(p, 16, 16, 7.4, GOLD[4], 0, 6.3);
      p.rect(3, 9, 1, 14, SILVER[2]);
      p.rect(5, 9, 1, 14, SILVER[3]);
      p.rect(28, 9, 2, 14, SILVER[2]);
      p.disc(26, 5, 2.4, 2.4, PORC[2]);
    } else {
      p.disc(12, 19, 6, 6, PORC[2]);
      p.disc(12, 19, 5.4, 5.4, PORC[4]);
      p.disc(12, 19, 3, 2.6, OX[4]);
      p.disc(13, 18, 1.4, 1.2, LEAF[4]);
      p.disc(24, 9, 3, 3, SILVER[2]);
      p.disc(24, 9, 2, 2, OX[3]);
      p.rect(21, 20, 8, 5, ROSE[3]);
      p.rect(21, 20, 8, 1, ROSE[5]);
    }
  });
const buffet = furn((p) => {
  marble(p, NERO, 2, 9558, [GOLD[0], GOLD[1], GOLD[3]], 1, 0, 16, TILE, 15);
  p.rect(0, 16, TILE, 3, IVORY[5]);
  for (let x = 4; x < TILE; x += 8) fan(p, x, 28, 4, 5, GOLD, [NERO[0], NERO[1], NERO[2], NERO[2], NERO[3]]);
  p.rect(0, 28, TILE, 1, GOLD[4]);
});
const cook = (upper: boolean): Pix =>
  full((p) => {
    tiles(p, PORC, 4, 8, 8, upper ? 9561 : 9560);
    if (upper) return;
    p.rect(0, 2, TILE, 2, CHROME[3]);
    p.rect(0, 2, TILE, 1, CHROME[6]);
    // Pfannen und Kellen an der Stange
    for (const [x, r] of [
      [6, 4.4],
      [17, 5.4],
      [27, 3.6],
    ]) {
      p.rect(x, 3, 1, 5, CHROME[2]);
      p.disc(x, 8 + r, r, r, r > 5 ? TERRA[3] : CHROME[2]);
      p.disc(x, 8 + r, r - 1.2, r - 1.2, r > 5 ? TERRA[2] : CHROME[1]);
      arc(p, x, 8 + r, r - 0.4, r > 5 ? TERRA[4] : CHROME[4], 1.6, 3.4);
    }
    p.rect(0, 26, TILE, 5, AQUA[1]);
    line0(p);
  });
const cookFloor = each((x, y) => {
  const a = (Math.floor(x / 16) + Math.floor(y / 16)) & 1;
  const c = (x % 16) + (y % 16);
  return x % 16 === 0 || y % 16 === 0 ? CREAM[1] : c < 4 ? NERO[2] : pick(a ? TERRA : CREAM, (a ? 2 : 4) + ((x * 5 + y * 11) % 13 === 0 ? -1 : 0));
});
const stove = furn((p) => {
  p.rect(0, 16, TILE, 15, IRON[1]);
  bar(p, 0, 16, TILE, 1);
  for (const x of [1, 17]) {
    bevel(p, x, 19, 14, 10, IRON[4], IRON[0]);
    p.rect(x + 3, 22, 8, 4, EMBERG[0]);
    p.rect(x + 4, 23, 6, 2, EMBERG[1]);
    p.rect(x + 2, 20, 10, 1, CHROME[5]);
  }
});
const stoveTop = full((p) => {
  speckle(p, IRON, 2, 9563, 0.1);
  bevel(p, 0, 0, TILE, TILE, CHROME[4], IRON[0]);
  for (const [x, y] of [
    [9, 9],
    [23, 9],
    [9, 23],
    [23, 23],
  ]) {
    p.disc(x, y, 5.4, 5.4, IRON[0]);
    arc(p, x, y, 4.6, EMBERG[1], 0, 6.3);
    arc(p, x, y, 2.4, EMBERG[2], 0, 6.3);
  }
});
const prep = furn((p) => {
  speckle(p, CHROME, 4, 9564, 0.08, 0, 16, TILE, 15);
  p.rect(0, 16, TILE, 2, CHROME[6]);
  for (const x of [0, 16]) {
    bevel(p, x + 1, 19, 14, 10, CHROME[5], CHROME[2]);
    p.rect(x + 5, 21, 6, 1, CHROME[1]);
  }
});
const prepTop = full((p) => {
  speckle(p, CHROME, 5, 9565, 0.06);
  bevel(p, 0, 0, TILE, TILE, CHROME[6], CHROME[2]);
  p.rect(4, 6, 14, 10, CEDAR[4]);
  bevel(p, 4, 6, 14, 10, CEDAR[5], CEDAR[2]);
  for (let k = 0; k < 4; k++) p.disc(7 + k * 3, 11, 1.4, 1.4, k & 1 ? LEAF[5] : TERRA[3]);
  p.line(21, 7, 27, 14, CHROME[2]);
  p.line(22, 7, 28, 14, CHROME[6]);
  p.disc(22, 23, 5, 5, PORC[2]);
  p.disc(22, 23, 4, 4, PORC[5]);
  p.disc(22, 23, 2, 2, GOLD[4]);
});
const fridge = full((p) => {
  speckle(p, PORC, 4, 9566, 0.04);
  bevel(p, 1, 1, 30, 30, PORC[5], PORC[1]);
  p.rect(25, 8, 3, 12, CHROME[4]);
  p.rect(25, 8, 1, 12, CHROME[6]);
  p.rect(6, 5, 10, 3, AQUA[2]);
  for (const y of [4, 26]) p.rect(1, y, 4, 3, CHROME[3]);
});
const vault = (cask: boolean): Pix =>
  full((p) => {
    tiles(p, BRICK, 3, 8, 5, cask ? 9571 : 9570, 0, 0, TILE, 30, true);
    const rng = mulberry32(9572);
    for (let k = 0; k < 24; k++) p.set(rng() * 32, rng() * 28, BRICK[1]);
    if (cask) {
      // eine Nische, darin drei liegende Flaschenreihen
      p.disc(16, 13, 12, 12, BRICK[1]);
      p.rect(4, 13, 24, 15, BRICK[1]);
      p.disc(16, 13, 10.4, 10.4, INK);
      p.rect(6, 13, 21, 14, INK);
      for (let y = 7; y < 27; y += 5) for (let x = 7 + ((y / 5) & 1) * 2; x < 25; x += 4) {
        if (Math.hypot(x - 16, Math.min(0, y - 13)) > 9) continue;
        p.disc(x + 1, y + 1, 1.9, 1.9, LEAF[2]);
        p.set(x, y, LEAF[5]);
        p.set(x + 1, y + 1, OX[3]);
      }
    }
    p.rect(0, 30, TILE, 2, BRICK[0]);
  });
const vaultCeil = full((p) => {
  tiles(p, BRICK, 2, 5, 8, 9574);
  p.rect(0, 0, TILE, 3, BRICK[3]);
  p.rect(0, 0, 3, TILE, BRICK[3]);
  p.rect(0, 3, TILE, 1, BRICK[0]);
  p.rect(3, 0, 1, TILE, BRICK[0]);
});
const cobble = full((p) => {
  p.rect(0, 0, TILE, TILE, BRICK[0]);
  const rng = mulberry32(9575);
  for (let y = 0; y < 5; y++) for (let x = -1; x < 5; x++) {
    const cx = x * 8 + (y & 1) * 4 + 3 + rng() * 2,
      cy = y * 6.6 + 3;
    const b = 2 + Math.floor(rng() * 2);
    for (const o of [0, TILE, -TILE]) {
      p.disc(cx + o, cy, 3.6, 2.9, STONE[b]);
      p.disc(cx + o - 0.6, cy - 0.8, 2.6, 1.8, STONE[b + 1]);
    }
  }
});
const cask = full((p) => {
  p.rect(0, 0, TILE, TILE, INK);
  p.disc(16, 15.5, 15.6, 15.6, WALN[1]);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) if (Math.hypot(x - 15.5, y - 15) < 13.4) p.set(x, y, pick(WALN, 3 + ((x >> 2) & 1) + (x % 4 === 0 ? -2 : 0)));
  arc(p, 15.5, 15, 14.6, IRON[4], 0, 6.3);
  arc(p, 15.5, 15, 13.6, IRON[2], 0, 6.3);
  p.rect(6, 14, 20, 3, WALN[2]);
  p.disc(16, 23, 2, 2, GOLD[3]);
  p.rect(15, 24, 2, 4, GOLD[4]);
  p.rect(10, 6, 12, 5, CREAM[3]);
  p.rect(12, 8, 8, 1, OX[3]);
  line0(p);
});
const caskTop = full((p) => {
  for (let x = 0; x < TILE; x++) p.rect(x, 0, 1, TILE, pick(WALN, 2 + Math.sin(((x + 0.5) / TILE) * Math.PI) * 2.4 - (x % 5 === 0 ? 1 : 0)));
  for (const y of [3, 10, 20, 27]) {
    p.rect(0, y, TILE, 2, IRON[3]);
    p.rect(0, y, TILE, 1, IRON[5]);
  }
});
const wine = full((p) => {
  wood(p, WALN, 3, 9577);
  const rng = mulberry32(9578);
  for (let y = 0; y < TILE; y += 8) for (let x = 0; x < TILE; x += 8) {
    p.rect(x + 1, y + 1, 7, 7, INK);
    if (rng() < 0.12) continue;
    const C = rng() < 0.3 ? OX[3] : rng() < 0.4 ? GOLD[4] : LEAF[3];
    p.disc(x + 4, y + 4.5, 2.9, 2.9, LEAF[1]);
    p.disc(x + 4, y + 4.5, 1.8, 1.8, C);
    p.set(x + 3, y + 3, IVORY[5]);
  }
});

// ---------------------------------------------------------------- Badehaus

/** Glasierte Fliesen in Porzellan und Türkis, auf dem Sockel Schuppen; upper: weiß mit einer Linie */
const spa = (upper: boolean): Pix =>
  full((p) => {
    tiles(p, PORC, 4, 8, 8, upper ? 9581 : 9580);
    if (upper) {
      p.rect(0, 14, TILE, 3, AQUA[2]);
      p.rect(0, 15, TILE, 1, GOLD[4]);
      return;
    }
    scales(p, [AQUA], 3, 8, PORC[4], 9582, 0, 8, TILE, 16);
    bar(p, 0, 6, TILE, 2);
    bar(p, 0, 24, TILE, 1);
    p.rect(0, 25, TILE, 6, AQUA[0]);
    line0(p);
  });
const deckWall = full((p) => {
  tiles(p, PORC, 4, 8, 8, 9584, 0, 0, TILE, 16);
  waves(p, 9, 12, AQUA, GOLD[5], 1);
  bar(p, 0, 8, TILE, 1);
  bar(p, 0, 21, TILE, 1);
  tiles(p, LAPIS, 2, 4, 4, 9585, 0, 22, TILE, 9);
  line0(p);
});
const deckBand = full((p) => {
  tiles(p, PORC, 4, 8, 8, 9586);
  for (const x of [8, 24]) for (let k = 0; k < 4; k++) p.rect(x - 3 + k * 2, 4 + Math.abs(k - 1.5) * 4, 1, 24 - Math.abs(k - 1.5) * 8, k & 1 ? AQUA[2] : GOLD[4]);
});
const deckUp = full((p) => {
  tiles(p, PORC, 4, 8, 8, 9587);
  p.rect(0, 0, TILE, 1, PORC[2]);
});
/** Fries: Delfine über Wellen */
const deckFrieze = full((p) => {
  p.rect(0, 0, TILE, TILE, LAPIS[2]);
  speckle(p, LAPIS, 2, 9588, 0.12);
  waves(p, 19, 9, AQUA, GOLD[5], 2);
  for (let k = 0; k <= 20; k++) {
    const t = k / 20;
    const x = 5 + t * 22,
      y = 16 - Math.sin(t * Math.PI) * 10;
    p.disc(x, y, 0.8 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 2.9, 0.8 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 2.6, k > 17 ? GOLD[5] : GOLD[4]);
  }
  p.line(15, 5, 12, 1, GOLD[4]);
  p.line(4, 17, 2, 13, GOLD[4]);
  p.line(5, 17, 1, 19, GOLD[4]);
  p.set(24, 10, INK);
  bar(p, 0, 0, TILE, 2);
  bar(p, 0, 28, TILE, 3);
});
const deckPier = full((p) => {
  const flute = [2, 3, 4, 5, 5, 4, 3, 2];
  for (let x = 0; x < TILE; x++) p.rect(x, 0, 1, TILE, PORC[flute[x & 7]]);
  bar(p, 0, 0, 2, TILE);
  bar(p, 30, 0, 2, TILE);
  p.rect(15, 0, 2, TILE, AQUA[2]);
});
/** Hohe Fenster der Schwimmhalle: die Nacht über der Stadt; upper: der Bogen mit Strahlen */
const tallWin = (upper: boolean): Pix =>
  full((p) => {
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(DUSK, 2 + ((x * 3 + y) % 29 < 3 ? 1 : 0) - (upper ? 0.8 : 0)));
    const rng = mulberry32(9590);
    if (upper) {
      for (let r = 8; r < 40; r += 9) arc(p, 16, 31, r, AQUA[1]);
      for (let k = 1; k < 6; k++) p.line(16, 31, 16 + Math.cos((k / 6) * Math.PI) * 40, 31 - Math.sin((k / 6) * Math.PI) * 40, AQUA[1]);
      p.disc(16, 31, 6, 6, TEALG[1]);
    } else for (let k = 0; k < 10; k++) p.set(3 + rng() * 26, rng() * 32, GLOW[1 + Math.floor(rng() * 2)]);
    for (const x of [0, 15, 31]) p.rect(x, 0, 1, TILE, x === 15 ? CHROME[4] : GOLD[4]);
    p.rect(16, 0, 1, TILE, CHROME[1]);
    if (!upper) {
      p.rect(0, 15, TILE, 1, CHROME[4]);
      p.rect(0, 16, TILE, 1, CHROME[1]);
    }
  });
/** Beckenrand: kleine Platten in Porzellan, jede zweite Kachel mit einem Seestern */
const deckFloor = (alt: boolean): Pix =>
  full((p) => {
    tiles(p, PORC, 4, 8, 8, alt ? 9593 : 9592);
    if (!alt) return;
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const dx = x - 15.5,
        dy = y - 15.5;
      const d = Math.hypot(dx, dy);
      if (d < 12 * (0.42 + 0.58 * Math.max(0, Math.cos(Math.atan2(dy, dx) * 5 + 1.57)) ** 0.8)) p.set(x, y, d < 2.5 ? GOLD[5] : (x + y) % 4 === 0 ? AQUA[2] : AQUA[3]);
    }
  });
const gutter = full((p) => {
  tiles(p, LAPIS, 3, 4, 4, 9594);
  p.rect(0, 10, TILE, 12, IRON[0]);
  for (let x = 0; x < TILE; x += 4) p.rect(x, 11, 3, 10, GOLD[3]);
  p.rect(0, 11, TILE, 1, GOLD[5]);
  p.rect(0, 9, TILE, 1, PORC[5]);
  p.rect(0, 22, TILE, 1, PORC[5]);
});
const poolFloor = (alt: boolean): Pix => full((p) => tiles(p, AQUA, alt ? 3 : 4, 8, 8, alt ? 9596 : 9595));
const poolLane = over(poolFloor(false), (p) => {
  p.rect(8, 0, 16, TILE, LAPIS[1]);
  for (let y = 0; y < TILE; y += 8) for (const x of [8, 16]) {
    p.rect(x, y, 7, 7, LAPIS[2]);
    p.rect(x, y, 7, 1, LAPIS[3]);
  }
});
/** Beckenwand: Fliesen, oben ein Band aus Gold, darunter ein Bullauge mit Licht */
const poolWall = full((p) => {
  tiles(p, AQUA, 3, 8, 8, 9597);
  p.rect(0, 0, TILE, 4, LAPIS[1]);
  for (let x = 0; x < TILE; x += 4) p.rect(x, 1, 3, 2, x % 8 ? GOLD[4] : LAPIS[4]);
  p.disc(16, 17, 7, 7, CHROME[2]);
  p.disc(16, 17, 6, 6, GOLD[4]);
  p.disc(16, 17, 5, 5, LAGOON[2]);
  p.disc(16, 17, 3.6, 3.6, LAGOON[4]);
});
/** Der Abfluss: ein Stern aus Gold und Ultramarin über vier Kacheln, in der Mitte das Gitter */
const drain = (k: number): Pix => {
  const p = poolFloor(false);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const dx = x + (k & 1) * TILE - 31.5,
      dy = y + (k >> 1) * TILE - 31.5;
    const d = Math.hypot(dx, dy),
      a = Math.atan2(dy, dx);
    if (d > 30) continue;
    const ray = Math.abs(((a / 6.2832 + 1) * 12) % 1 - 0.5) * 2;
    const c = d > 28.6 ? GOLD[4] : d < 8 ? ((x + (k & 1)) % 3 === 0 || (y + (k >> 1)) % 3 === 0 ? CHROME[4] : INK) : d < 9.4 ? GOLD[5] : ray > d / 30 ? (Math.floor((a / 6.2832 + 1) * 12) & 1 ? GOLD[3] : ROSE[3]) : d < 20 ? LAPIS[2] : LAPIS[1];
    p.set(x, y, c);
  }
  return p;
};
/** Decke: über dem Becken Glasbausteine, dahinter Licht; sonst Porzellan in flachen Kassetten */
const glassb = (alt: boolean): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, PORC[3]);
    const rng = mulberry32(alt ? 9602 : 9601);
    for (let y = 0; y < TILE; y += 8) for (let x = 0; x < TILE; x += 8) {
      const b = 2 + rng() * 1.2 + (alt ? 0.4 : 0);
      for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) p.set(x + i, y + j, pick(LAGOON, b + (i === 0 || j === 0 ? 1 : i === 6 || j === 6 ? -1 : 0)));
    }
  });
const deckCeil = (lamp: boolean): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, PORC[4]);
    bevel(p, 0, 0, TILE, TILE, PORC[5], PORC[2]);
    bevel(p, 4, 4, 24, 24, PORC[2], GOLD[4]);
    if (lamp) {
      p.disc(16, 16, 9, 9, GOLD[3]);
      p.disc(16, 16, 8, 8, PEARL[2]);
      p.disc(16, 16, 6, 6, PEARL[4]);
    } else for (const x of [8, 16, 24]) p.rect(x - 1, 7, 2, 18, x === 16 ? AQUA[3] : PORC[2]);
  });
const wave = (alt: boolean): Pix =>
  full((p) => {
    tiles(p, alt ? AQUA : PORC, alt ? 2 : 4, 4, 4, alt ? 9604 : 9603);
    for (let k = 0; k < 2; k++) for (let x = 0; x < TILE; x++) {
      const y = 8 + k * 16 + Math.sin((x / 16) * 6.283) * 4;
      p.rect(x, y, 1, 3, alt ? PORC[4] : AQUA[2]);
      p.set(x, y, GOLD[4]);
    }
  });
/** Lattenrost über Fliesen */
const slats = full((p) => {
  for (let y = 0; y < TILE; y += 8) {
    p.rect(0, y, TILE, 8, AQUA[0]);
    wood(p, CEDAR, 3, 9605 + y, 0, y, TILE, 6, false);
    p.rect(0, y, TILE, 1, CEDAR[5]);
    p.rect(0, y + 5, TILE, 1, CEDAR[1]);
  }
  for (const x of [3, 27]) for (let y = 2; y < TILE; y += 8) p.set(x, y, IRON[1]);
});
/** Kabinen: gestreifte Türen in Türkis und Weiß, oben offen */
const cabin = full((p) => {
  p.rect(0, 0, TILE, TILE, INK);
  p.rect(0, 0, TILE, 29, PORC[4]);
  for (let x = 2; x < 30; x++) p.rect(x, 1, 1, 27, (x >> 2) & 1 ? pick(AQUA, 2 + (x % 4 === 0 ? 1 : 0)) : PORC[5]);
  bevel(p, 1, 0, 30, 29, GOLD[4], GOLD[2]);
  p.disc(16, 8, 4, 4, GOLD[4]);
  p.disc(16, 8, 3, 3, INK);
  p.disc(26, 17, 1.4, 1.4, GOLD[5]);
});
const slab = furn((p) => {
  marble(p, PORC, 4, 9608, [PORC[2], PORC[3], GOLD[4]], 1, 0, 16, TILE, 15);
  p.rect(0, 16, TILE, 2, PORC[5]);
  p.rect(0, 18, TILE, 1, PORC[2]);
  for (let x = 4; x < TILE; x += 8) p.rect(x, 20, 1, 8, AQUA[2]);
  p.rect(0, 28, TILE, 3, LAPIS[2]);
});
const slabTop = full((p) => {
  marble(p, PORC, 4, 9609, [PORC[2], PORC[3], GOLD[4]], 3);
  bevel(p, 0, 0, TILE, TILE, PORC[5], PORC[2]);
});
/** Hammam: Sterne in Ultramarin, Türkis und Gold; oben ein Band aus Stalaktiten */
const hammam = (kind: 0 | 1 | 2): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, LAPIS[2]);
    speckle(p, LAPIS, 2, 9610 + kind, 0.12);
    if (kind === 2) {
      for (let x = 0; x < TILE; x += 8) for (let y = 0; y < 26; y++) {
        const b = 4 * (1 - (y / 26) ** 2);
        p.rect(x + 4 - b, y, b * 2, 1, pick(AQUA, y < 10 ? 4 : 3));
        p.set(x + 4 - b, y, GOLD[4]);
        p.set(x + 3 + b, y, GOLD[2]);
      }
      bar(p, 0, 0, TILE, 2);
      return;
    }
    for (const [cx, cy] of [
      [8, 8],
      [24, 8],
      [8, 24],
      [24, 24],
    ]) {
      if (kind === 1 && (cx + cy) % 32 !== 0) continue;
      for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) {
        const s = Math.max(Math.abs(x), Math.abs(y)),
          t = (Math.abs(x) + Math.abs(y)) * 0.72;
        const d = Math.min(s, t);
        if (d < 5.2) p.set(cx + x, cy + y, d > 4.2 ? GOLD[4] : d > 2.4 ? AQUA[3] : PORC[5]);
      }
    }
    if (kind === 0) {
      p.rect(0, 26, TILE, 5, AQUA[1]);
      p.rect(0, 26, TILE, 1, GOLD[4]);
      line0(p);
    }
  });
const hammamFloor = (alt: boolean): Pix =>
  full((p) => {
    marble(p, alt ? LAPIS : PORC, alt ? 2 : 4, alt ? 9614 : 9613, alt ? [LAPIS[1], LAPIS[3], GOLD[3]] : [PORC[2], PORC[3], GOLD[4]], 2);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const d = Math.abs(x - 15.5) + Math.abs(y - 15.5);
      if (d < 7) p.set(x, y, d > 5.6 ? GOLD[4] : alt ? AQUA[4] : LAPIS[2]);
    }
    p.rect(0, 0, TILE, 1, GOLD[2]);
    p.rect(0, 0, 1, TILE, GOLD[2]);
  });
/** Kuppel mit Sternen aus Glas, durch die Licht fällt */
const domestar = full((p) => {
  speckle(p, LAPIS, 1, 9616, 0.1);
  for (const [cx, cy, r] of [
    [9, 10, 5],
    [24, 23, 6],
    [25, 6, 3],
    [7, 26, 3],
  ]) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = Math.min(Math.max(Math.abs(x), Math.abs(y)), (Math.abs(x) + Math.abs(y)) * 0.72);
    if (d < r * 0.8) p.set(cx + x, cy + y, d > r * 0.8 - 1 ? GOLD[3] : LAGOON[d < r * 0.4 ? 4 : 3]);
  }
});
const cedar = (upper: boolean): Pix =>
  full((p) => {
    for (let y = 0; y < TILE; y += 8) {
      wood(p, CEDAR, upper ? 3 : 4, 9620 + y + (upper ? 3 : 0), 0, y, TILE, 8, false);
      p.rect(0, y, TILE, 1, CEDAR[5]);
      p.rect(0, y + 7, TILE, 1, CEDAR[1]);
    }
    if (upper) return;
    p.rect(0, 27, TILE, 4, PORC[3]);
    p.rect(0, 27, TILE, 1, GOLD[4]);
    line0(p);
  });
const sunlamp = full((p) => {
  p.rect(0, 0, TILE, TILE, CHROME[4]);
  bevel(p, 0, 0, TILE, TILE, CHROME[6], CHROME[1]);
  for (let y = 4; y < 28; y += 6) {
    p.rect(3, y, 26, 4, BULB[1]);
    p.rect(3, y + 1, 26, 2, BULB[2]);
  }
});
const lounge = furn((p) => {
  p.rect(0, 16, TILE, 15, INK);
  for (let x = 0; x < TILE; x++) p.rect(x, 16, 1, 7, (x >> 2) & 1 ? AQUA[2] : PORC[5]);
  p.rect(0, 23, TILE, 2, CEDAR[4]);
  for (const x of [3, 26]) p.rect(x, 25, 3, 6, CEDAR[2]);
});
const loungeTop = full((p) => {
  for (let x = 0; x < TILE; x++) p.rect(x, 0, 1, TILE, (x >> 2) & 1 ? pick(AQUA, x % 4 ? 2 : 3) : PORC[x % 4 ? 4 : 5]);
  p.rect(0, 0, TILE, 1, CEDAR[3]);
  p.rect(0, 31, TILE, 1, CEDAR[1]);
});

// ---------------------------------------------------------------- Maschinenraum, Gang neben dem Becken

const rivets = (p: Pix, y: number, c: Col = IRON[5]): void => {
  for (let x = 3; x < TILE; x += 8) {
    p.set(x, y, c);
    p.set(x + 1, y + 1, IRON[0]);
  }
};
const engine = (gauges: boolean): Pix =>
  full((p) => {
    tiles(p, AQUA, 1, 16, 16, gauges ? 9631 : 9630);
    if (gauges) {
      p.rect(3, 2, 26, 22, IRON[1]);
      bevel(p, 3, 2, 26, 22, GOLD[4], GOLD[1]);
      for (const [x, y, a] of [
        [10, 8, 0.6],
        [22, 8, 2.2],
        [10, 18, 1.5],
        [22, 18, 2.8],
      ]) {
        p.disc(x, y, 4.6, 4.6, GOLD[3]);
        p.disc(x, y, 3.8, 3.8, emi('#d8c89a'));
        p.line(x, y, x + Math.cos(a) * 3, y - Math.sin(a) * 3, OX[3]);
      }
    } else for (const y of [2, 24]) rivets(p, y);
    p.rect(0, 27, TILE, 4, IRON[1]);
    p.rect(0, 27, TILE, 1, GOLD[3]);
    line0(p);
  });
const engineUp = full((p) => {
  tiles(p, AQUA, 1, 16, 16, 9632);
  p.rect(0, 0, TILE, 2, IRON[2]);
  rivets(p, 4);
  rivets(p, 26);
});
/** Rohre an der Wand: Kupfer, Messing, Porzellan, mit Flanschen */
const enginePipe = full((p) => {
  tiles(p, AQUA, 0, 16, 16, 9633);
  for (const [y, h, R] of [
    [3, 7, TERRA],
    [13, 5, GOLD],
    [21, 8, PORC],
  ] as [number, number, Col[]][]) {
    for (let j = 0; j < h; j++) p.rect(0, y + j, TILE, 1, pick(R, 1 + Math.sin(((j + 0.7) / h) * Math.PI) * 3));
    p.rect(6, y - 1, 3, h + 2, pick(R, 2));
    p.rect(6, y - 1, 1, h + 2, pick(R, 4));
  }
});
const plate = full((p) => {
  speckle(p, IRON, 2, 9634, 0.1);
  for (let y = 0; y < TILE; y += 8) for (let x = 0; x < TILE; x += 8) {
    const s = ((x + y) >> 3) & 1;
    for (let k = 0; k < 4; k++) p.set(x + 2 + k, y + (s ? 2 + k : 5 - k), IRON[4]);
  }
  p.rect(0, 0, TILE, 1, IRON[0]);
  p.rect(0, 0, 1, TILE, IRON[0]);
});
const engineCeil = (lamp: boolean): Pix =>
  full((p) => {
    speckle(p, IRON, 1, 9635, 0.1);
    for (const y of [4, 20]) for (let j = 0; j < 6; j++) p.rect(0, y + j, TILE, 1, pick(TERRA, 1 + Math.sin(((j + 0.7) / 6) * Math.PI) * 2));
    p.rect(14, 0, 4, TILE, IRON[3]);
    p.rect(14, 0, 1, TILE, IRON[5]);
    if (!lamp) return;
    p.disc(16, 16, 9, 9, IRON[0]);
    p.disc(16, 16, 7.6, 7.6, PEARL[2]);
    p.disc(16, 16, 5.4, 5.4, PEARL[4]);
    for (const x of [11, 16, 21]) p.rect(x, 8, 1, 17, IRON[3]);
  });
const boiler = full((p) => {
  speckle(p, TERRA, 2, 9637, 0.08);
  for (let x = 0; x < TILE; x++) if (x < 4 || x > 27) p.rect(x, 0, 1, TILE, TERRA[1]);
  for (const y of [2, 26]) {
    p.rect(0, y, TILE, 3, GOLD[3]);
    p.rect(0, y, TILE, 1, GOLD[5]);
    for (let x = 2; x < TILE; x += 5) p.set(x, y + 1, GOLD[1]);
  }
  p.disc(16, 15, 9, 8, IRON[1]);
  p.disc(16, 15, 7.6, 6.6, IRON[3]);
  p.rect(10, 13, 12, 6, IRON[0]);
  for (let x = 11; x < 21; x += 2) p.rect(x, 14, 1, 4, EMBERG[x % 4 === 1 ? 2 : 1]);
  line0(p);
});
const boilerTop = full((p) => {
  speckle(p, IRON, 3, 9638, 0.1);
  p.disc(16, 16, 11, 11, TERRA[2]);
  p.disc(16, 16, 9, 9, TERRA[3]);
  arc(p, 16, 16, 10, GOLD[4], 0, 6.3);
  p.disc(16, 16, 3, 3, GOLD[3]);
});
const pump = full((p) => {
  speckle(p, PETROL, 3, 9639, 0.08);
  bevel(p, 0, 0, TILE, TILE, PETROL[5], PETROL[0]);
  p.disc(16, 15, 11, 11, PETROL[1]);
  p.disc(16, 15, 9.6, 9.6, PETROL[4]);
  p.disc(16, 15, 5, 5, IRON[2]);
  p.disc(16, 15, 3, 3, GOLD[4]);
  for (let k = 0; k < 8; k++) p.disc(16 + Math.cos(k * 0.785) * 7.6, 15 + Math.sin(k * 0.785) * 7.6, 0.9, 0.9, GOLD[5]);
  p.rect(4, 27, 24, 2, GOLD[3]);
  line0(p);
});
const pipes = furn((p) => {
  for (const [y, R] of [
    [16, TERRA],
    [22, GOLD],
  ] as [number, Col[]][]) for (let j = 0; j < 6; j++) p.rect(0, y + j, TILE, 1, pick(R, 1 + Math.sin(((j + 0.7) / 6) * Math.PI) * 3));
  for (const x of [5, 21]) p.rect(x, 16, 3, 15, IRON[3]);
  p.rect(0, 28, TILE, 3, IRON[1]);
});
const pipesTop = turned(over(enginePipe, () => undefined));
const tunnel = (upper: boolean): Pix =>
  full((p) => {
    if (!upper) {
      tiles(p, PORC, 3, 8, 4, 9641, 0, 0, TILE, 26, true);
      waves(p, 8, 10, AQUA, GOLD[4], 1);
      p.rect(0, 26, TILE, 5, LAPIS[1]);
      p.rect(0, 26, TILE, 1, GOLD[4]);
      line0(p);
    } else {
      tiles(p, PORC, 3, 8, 4, 9642, 0, 0, TILE, TILE, true);
      p.rect(0, 0, TILE, 4, AQUA[1]);
      p.rect(0, 4, TILE, 1, GOLD[4]);
    }
  });
const tunnelFloor = full((p) => {
  tiles(p, LAPIS, 2, 8, 8, 9643);
  for (const [x, y] of [
    [8, 8],
    [24, 24],
  ]) p.rect(x, y, 7, 7, AQUA[3]);
});

// ---------------------------------------------------------------- Casino, Flüsterbar

/** Schwarzer Lack, darauf ein goldener Fächer */
const casDado = full((p) => {
  silk(p, NERO, 2, 9650);
  for (const x of [8, 24]) fan(p, x, 23, 8, 7, GOLD, [NERO[1], NERO[1], NERO[2], NERO[2], NERO[3]]);
  bar(p, 0, 0, TILE, 2);
  p.rect(0, 23, TILE, 1, GOLD[4]);
  p.rect(0, 26, TILE, 5, OX[1]);
  p.rect(0, 26, TILE, 1, GOLD[3]);
  line0(p);
});
/** Roter Samt in Falten; alt: ein Pfeiler aus Spiegel und Gold */
const cas = (alt: boolean, upper: boolean): Pix =>
  full((p) => {
    if (!alt) {
      folds(p, OX, 3, 8);
      for (let y = upper ? 6 : 12; y < TILE; y += 16) for (const x of [4, 20]) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) + Math.abs(j) < 3) p.set(x + i, y + j, GOLD[3]);
      return;
    }
    p.rect(0, 0, TILE, TILE, NERO[1]);
    for (const x of [4, 13, 22]) for (let y = 0; y < TILE; y++) p.rect(x, y, 7, 1, pick(SILVER, 2 + ((x + y * 2 + (upper ? 32 : 0)) % 26 < 5 ? 2 : 0)));
    for (const x of [2, 11, 20, 29]) bar(p, x, 0, 2, TILE);
    p.rect(0, 0, 1, TILE, OX[1]);
    p.rect(31, 0, 1, TILE, OX[1]);
  });
/** Band aus Glühbirnen */
const casBulbs = full((p) => {
  p.rect(0, 0, TILE, TILE, OX[1]);
  p.rect(0, 5, TILE, 22, NERO[1]);
  bar(p, 0, 3, TILE, 2);
  bar(p, 0, 27, TILE, 2);
  for (let k = 0; k < 4; k++) {
    p.disc(4 + k * 8, 16, 3.4, 3.4, BULB[0]);
    p.disc(4 + k * 8, 16, 2.4, 2.4, BULB[1]);
    p.disc(4 + k * 8, 16, 1.4, 1.4, BULB[2]);
    p.rect(k * 8, 7, 1, 18, GOLD[2]);
  }
});
const casCarpet = full((p) => {
  speckle(p, OX, 2, 9655, 0.14);
  for (const [cx, cy] of [
    [16, 31],
    [0, 15],
    [32, 15],
  ]) {
    fan(p, cx, cy, 13, 8, GOLD, [NERO[0], NERO[1], NERO[2], OX[2], OX[3]]);
    arc(p, cx, cy, 14, GOLD[3]);
  }
});
/** Lack mit Karten: Herz, Pik, Karo, Kreuz in den Ecken */
const casLacq = (alt: boolean): Pix =>
  full((p) => {
    silk(p, alt ? OX : NERO, 2, alt ? 9657 : 9656);
    p.rect(0, 0, TILE, 1, GOLD[3]);
    p.rect(0, 0, 1, TILE, GOLD[3]);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const d = Math.abs(x - 16) + Math.abs(y - 16);
      if (d < 9) p.set(x, y, d > 7.4 ? GOLD[4] : alt ? NERO[1] : OX[3]);
    }
  });
const casCeil = (lamp: boolean): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, NERO[1]);
    bevel(p, 0, 0, TILE, TILE, GOLD[4], GOLD[2]);
    for (let k = 1; k < 5; k++) bevel(p, k * 3, k * 3, TILE - k * 6, TILE - k * 6, k & 1 ? OX[3] : GOLD[3], k & 1 ? OX[1] : GOLD[1]);
    if (lamp) {
      p.disc(16, 16, 8, 8, GOLD[3]);
      p.disc(16, 16, 7, 7, BULB[1]);
      p.disc(16, 16, 5, 5, BULB[2]);
    }
  });
const casGold = full((p) => {
  // Blattgold in Strahlen
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const a = Math.floor((Math.atan2(y - 15.5, x - 15.5) / Math.PI + 1) * 12);
    p.set(x, y, pick(GOLD, (a & 1 ? 3 : 2) + ((x * 7 + y * 3) % 17 === 0 ? 1 : 0)));
  }
  p.disc(16, 16, 3, 3, GOLD[5]);
  bevel(p, 0, 0, TILE, TILE, GOLD[5], GOLD[1]);
});
const barFloor = full((p) => {
  for (let y = 0; y < TILE; y += 8) wood(p, WALN, 2 + ((y >> 3) & 1), 9660 + y, 0, y, TILE, 8, false);
  for (let y = 0; y < TILE; y += 8) {
    p.rect(0, y, TILE, 1, WALN[0]);
    p.rect((y * 5) % 32, y, 1, 8, WALN[0]);
  }
});
const speak = (upper: boolean): Pix =>
  full((p) => {
    if (upper) {
      silk(p, OX, 2, 9665);
      for (let y = 4; y < TILE; y += 8) for (let x = (y >> 3) & 1 ? 4 : 12; x < TILE; x += 16) arc(p, x, y + 3, 5, GOLD[2]);
      return;
    }
    burl(p, 2, 9666);
    for (const x of [1, 17]) {
      p.rect(x + 1, 3, 12, 20, OX[2]);
      silk(p, OX, 3, 9667, x + 1, 3, 12, 20);
      bevel(p, x, 2, 14, 22, GOLD[3], GOLD[1]);
    }
    p.rect(0, 26, TILE, 5, NERO[1]);
    p.rect(0, 26, TILE, 1, GOLD[3]);
    line0(p);
  });
const table = furn((p) => {
  p.rect(0, 16, TILE, 15, INK);
  p.rect(0, 16, TILE, 5, FELT[3]);
  p.rect(0, 16, TILE, 1, FELT[4]);
  burl(p, 3, 9670, 0, 20, TILE, 5);
  bar(p, 0, 24, TILE, 1);
  for (const x of [4, 22]) {
    p.rect(x, 25, 6, 6, BURL[2]);
    p.rect(x, 25, 1, 6, BURL[5]);
  }
});
/** Roulette: links der Kessel, rechts das Tableau */
const roulTop = (wheel: boolean): Pix =>
  full((p) => {
    speckle(p, FELT, 2, 9672, 0.1);
    if (wheel) {
      p.disc(16, 16, 14.6, 14.6, BURL[1]);
      p.disc(16, 16, 13.6, 13.6, BURL[4]);
      p.disc(16, 16, 11.4, 11.4, GOLD[3]);
      p.disc(16, 16, 10.6, 10.6, BURL[2]);
    } else {
      for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) {
        p.rect(2 + x * 5, 4 + y * 7, 5, 7, IVORY[4]);
        p.rect(3 + x * 5, 5 + y * 7, 4, 6, (x + y) & 1 ? OX[4] : NERO[1]);
      }
      p.rect(2, 26, 30, 1, IVORY[4]);
      for (const [x, y, c] of [
        [9, 13, GOLD[5]],
        [21, 7, AQUA[4]],
        [26, 20, ROSE[4]],
      ]) p.disc(x, y, 1.8, 1.8, c);
    }
    bevel(p, 0, 0, TILE, TILE, BURL[4], BURL[1]);
  });
const cardTop = full((p) => {
  speckle(p, FELT, 3, 9674, 0.1);
  arc(p, 16, 34, 22, GOLD[4]);
  arc(p, 16, 34, 26, GOLD[4]);
  for (const [x, y, c] of [
    [6, 9, OX[4]],
    [12, 7, NERO[1]],
    [22, 8, OX[4]],
    [20, 20, NERO[1]],
  ] as [number, number, Col][]) {
    p.rect(x, y, 6, 8, IVORY[5]);
    p.rect(x + 2, y + 2, 2, 3, c);
  }
  for (let k = 0; k < 4; k++) p.disc(8 + (k & 1) * 4, 23 + (k >> 1) * 3, 2, 2, [GOLD[4], OX[4], AQUA[3], NERO[2]][k]);
  bevel(p, 0, 0, TILE, TILE, BURL[4], BURL[1]);
});
const slot = (alt: boolean): Pix =>
  full((p) => {
    const R = alt ? AQUA : OX;
    p.rect(0, 0, TILE, TILE, INK);
    p.rect(2, 0, 28, 31, pick(R, 3));
    bevel(p, 2, 0, 28, 31, pick(R, 4), pick(R, 1));
    p.rect(5, 6, 22, 10, GOLD[3]);
    for (let k = 0; k < 3; k++) {
      p.rect(6 + k * 7, 7, 6, 8, emi('#f4ead0'));
      const s = (k + (alt ? 1 : 0)) % 3;
      if (s === 0) p.disc(9 + k * 7, 11, 2, 2, emi('#e02828'));
      else if (s === 1) p.rect(7 + k * 7, 9, 4, 4, emi('#e0a020'));
      else for (let i = 0; i < 4; i++) p.rect(7 + k * 7 + i, 9 + (i & 1), 1, 4 - i, emi('#208838'));
    }
    for (let x = 4; x < 28; x += 4) p.set(x, 3, BULB[1 + ((x >> 2) & 1)]);
    p.rect(6, 19, 20, 3, NERO[2]);
    for (const x of [8, 14, 20]) p.rect(x, 20, 3, 1, BULB[1]);
    p.rect(8, 25, 16, 4, CHROME[4]);
    p.rect(9, 26, 14, 2, INK);
    p.rect(29, 6, 2, 10, CHROME[5]);
    p.disc(29, 5, 2, 2, OX[5]);
    line0(p);
  });
const slotHead = full((p) => {
  p.rect(0, 0, TILE, TILE, INK);
  p.rect(2, 22, 28, 10, GOLD[2]);
  fan(p, 16, 31, 13, 9, BULB, [OX[2], OX[3], OX[3], OX[4], OX[5]]);
  for (let x = 4; x < 30; x += 4) p.set(x, 23, BULB[2]);
});
const barc = furn((p) => {
  p.rect(0, 16, TILE, 15, NERO[1]);
  for (let x = 1; x < TILE; x += 8) {
    for (let y = 18; y < 28; y++) p.rect(x, y, 6, 1, pick(GLOW, 0.4 + ((y - 18) / 10) * 1.4));
    p.rect(x - 1, 17, 1, 12, GOLD[3]);
    p.rect(x + 2, 18, 1, 10, GOLD[1]);
  }
  bar(p, 0, 16, TILE, 2);
  p.rect(0, 28, TILE, 1, GOLD[4]);
});
const barcTop = full((p) => {
  silk(p, NERO, 2, 9680);
  bevel(p, 0, 0, TILE, TILE, GOLD[4], GOLD[2]);
  p.disc(8, 10, 2.4, 2.4, SILVER[3]);
  p.disc(8, 10, 1.4, 1.4, emi('#d99a3a'));
  p.disc(22, 21, 3, 3, SILVER[2]);
});
const spirits = full((p) => {
  p.rect(0, 0, TILE, TILE, NERO[0]);
  const rng = mulberry32(9682);
  for (const y of [0, 16]) {
    for (let k = 0; k < 14; k++) p.rect(0, y + k, TILE, 1, pick(GLOW, 1.4 - k / 12));
    let x = 1;
    while (x < 30) {
      const w = 3 + Math.floor(rng() * 2),
        h = 6 + Math.floor(rng() * 5);
      const C = [LEAF[2], OX[3], BURL[3], AQUA[2], NERO[2], GOLD[2]][Math.floor(rng() * 6)];
      p.rect(x, y + 14 - h, w, h, C);
      p.rect(x + 1, y + 11 - h, 1, 3, C);
      p.rect(x, y + 14 - h, 1, h, 0xffe9b8);
      p.rect(x, y + 16 - h + 1, w, 2, IVORY[4]);
      x += w + 1;
    }
    p.rect(0, y + 14, TILE, 2, WALN[3]);
    p.rect(0, y + 14, TILE, 1, GOLD[4]);
  }
});
const cage = furn((p) => {
  burl(p, 3, 9684, 0, 16, TILE, 15);
  bar(p, 0, 16, TILE, 2);
  for (let x = 4; x < TILE; x += 8) {
    p.rect(x, 20, 1, 8, GOLD[4]);
    p.disc(x, 24, 2, 2, GOLD[3]);
  }
});
const costume = full((p) => {
  p.rect(0, 0, TILE, TILE, INK);
  p.rect(0, 1, TILE, 2, CHROME[4]);
  p.rect(0, 1, TILE, 1, CHROME[6]);
  const S = [ROSE, OX, AQUA, GOLD, LAPIS];
  for (let k = 0; k < 5; k++) {
    const x = 1 + k * 6;
    p.rect(x + 2, 3, 1, 2, CHROME[5]);
    folds(p, S[k], 3, 3, x, 5, 6, 22 - (k & 1) * 4);
    for (let y = 7; y < 24; y += 3) p.set(x + 1 + ((y * 5 + k) % 4), y, 0xfff6d8);
  }
  p.rect(0, 29, TILE, 2, NERO[2]);
});

export function grandhotelTiles(list: Pix[]): void {
  const casWall = cas(false, false);
  Object.entries({
    HEAD: head, ASHLAR: ashlar(false), ASHLAR_UP: ashlar(true), JAMB: jamb,
    FOY_TOP: cornice(IVORY, PEARL), FOY_DADO: foyDado, FOY_WALL2: foyWall(true), FOY_WALL: foyWall(false), FOY_UP: foyWall(false, true), FOY_SCONCE: shell(foyWall(false)), KEYS: keys,
    DRUM: drum, LATTICE: lattice, COURT_TOP: cornice(ROSE, PEARL),
    HALLW: hallw(false), HALLW_UP: hallw(true), HALL_SCONCE: shell(hallw(true)),
    ROOM: room(ROSE, false, false), ROOM_UP: room(ROSE, false, true), ROOM2: room(AQUA, true, false), ROOM2_UP: room(AQUA, true, true), NIGHT: night(false), NIGHT_UP: night(true),
    SUITE: suite(false), SUITE_UP: suite(true), BATH: bath, SPA_UP: spa(true), SERV: serv(false), SERV_UP: serv(true), JEWEL: jewel(0), JEWEL2: jewel(1), SALON: bulbMirror(true),
    DINE_TOP: cornice(ramp('#24130a', '#3e2210', '#5c3518', '#7a4a22', '#986333', '#b58049'), PEARL), DINE_DADO: dineDado, DINE2: dine(true, false), DINE: dine(false, false), DINE2_UP: dine(true, true), DINE_UP: dine(false, true),
    COOK: cook(false), COOK_UP: cook(true), VAULT2: vault(true), VAULT: vault(false),
    DECK_TOP: cornice(PORC, LAGOON), SPA: spa(false), DECK_WALL: deckWall, DECK_PIER: deckPier, WIN: tallWin(false), WIN_UP: tallWin(true), DECK_BAND: deckBand, DECK_UP: deckUp, DECK_FRIEZE: deckFrieze, POOL_WALL: poolWall,
    HAMMAM_TOP: hammam(2), HAMMAM: hammam(0), HAMMAM_UP: hammam(1), CEDAR: cedar(false), CEDAR_UP: cedar(true),
    ENGINE2: engine(true), ENGINE: engine(false), ENGINE_UP: engineUp, ENGINE_PIPE: enginePipe, TUNNEL: tunnel(false), TUNNEL_UP: tunnel(true),
    CAS_BULBS: casBulbs, CAS_DADO: casDado, CAS2: cas(true, false), CAS: casWall, CAS2_UP: cas(true, true), CAS_UP: cas(false, true), CAS_TOP: cornice(ramp('#07080c', '#0e1016', '#2f0a10', '#4a1119', '#691b25', '#8b2a34'), GLOW.concat(GLOW[3])), CAS_SCONCE: shell(casWall),
    SPEAK: speak(false), SPEAK_UP: speak(true), STAR: bulbMirror(false),
    DINE_LAMP: dineCeil(true), DINE_CEIL: dineCeil(false), VAULT_CEIL: vaultCeil, DECK_LAMP: deckCeil(true), DECK_CEIL: deckCeil(false), GLASSB: glassb(false), GLASSB2: glassb(true), DOMESTAR: domestar, SUNLAMP: sunlamp,
    ENGINE_LAMP: engineCeil(true), ENGINE_CEIL: engineCeil(false), CAS_LAMP: casCeil(true), CAS_CEIL: casCeil(false), CAS_GOLD: casGold, COFFER_LAMP: coffer(true), COFFER: coffer(false),
    TREAD: tread, STAIRFRONT: stairfront, COL_BASE: column('base'), COL_CAP: column('cap'), COL_RING: column('ring'), COL: column('shaft'),
    FOY_FLOOR: foyFloor(false), FOY_FLOOR2: foyFloor(true), SCALLOP: scallop(false), SCALLOP2: scallop(true), CARPET: carpet, RUG: rug(ROSE, IVORY, 9484), RUG2: rug(PETROL, AQUA, 9485), SUITE_FLOOR: suiteFloor, BATH_FLOOR: bathFloor,
    JEWEL_FLOOR: jewelFloor, SALON_FLOOR: check(IVORY, 5, 9542), SALON_FLOOR2: check(AQUA, 3, 9543), DINE_FLOOR: dineFloor, COOK_FLOOR: cookFloor, COBBLE: cobble, WAVE: wave(false), WAVE2: wave(true), SLATS: slats,
    DECK: deckFloor(false), DECK2: deckFloor(true), POOL: poolFloor(false), POOL2: poolFloor(true), HAMMAM_FLOOR: hammamFloor(false), HAMMAM_FLOOR2: hammamFloor(true), TUNNEL_FLOOR: tunnelFloor, PLATE: plate,
    CAS_CARPET: casCarpet, CAS_LACQ: casLacq(false), CAS_LACQ2: casLacq(true), BAR_FLOOR: barFloor,
    SILL: sill, RECEP: recep, RECEP_TOP: recepTop, SOFA: sofaSide, SOFA_TOP: sofaTop, PLANTER: planter, RAIL: rail, RAIL_TOP: railTop, TEA: tea, TEA_TOP: teaTop, FOUNT: fount, PIANO: piano, PIANO_TOP: pianoTop,
    BED: bed, BED_TOP: bedTop, PILLOW: pillow, DRESSER: dresser, WARDROBE: wardrobe, TUB: tub, TUB_TOP: tubTop, BASIN: basin, BASIN_TOP: basinTop, LINEN: linen, WASHER: washer, SHOW: show, SHOW_TOP: showTop, VANITY: vanity, VANITY_TOP: vanityTop,
    CLOTH: cloth, CLOTH_TOP: clothTop(false), CLOTH_TOP2: clothTop(true), BUFFET: buffet, BANQ: banq, BANQ_TOP: banqTop, STOVE: stove, STOVE_TOP: stoveTop, PREP: prep, PREP_TOP: prepTop, FRIDGE: fridge, CASK: cask, CASK_TOP: caskTop, WINE: wine,
    CABIN: cabin, SLAB: slab, SLAB_TOP: slabTop, LOUNGE: lounge, LOUNGE_TOP: loungeTop, BOILER: boiler, BOILER_TOP: boilerTop, PUMP: pump, PIPES: pipes, PIPES_TOP: pipesTop,
    TABLE: table, ROUL_TOP: roulTop(false), ROUL_TOP2: roulTop(true), CARD_TOP: cardTop, SLOT: slot(false), SLOT2: slot(true), SLOT_HEAD: slotHead, BARC: barc, BARC_TOP: barcTop, SPIRITS: spirits, CAGE: cage, COSTUME: costume,
    RUN_N: runner(-1), RUN_S: runner(1), RUN: runner(0), ROSETTE: rosette, DOME_RIB: dome(3), DOME: dome(0), DOME2: dome(1), DOME_SUN: dome(2), MOSAIC: mosaic(false), MOSAIC2: mosaic(true),
    GUTTER_X: gutter, GUTTER_Z: turned(gutter), POOL_LANE: poolLane,
  }).forEach(([name, p]) => {
    list[T[('E2_' + name) as keyof typeof T]] = p;
  });
  mural.forEach((p, k) => {
    list[T.E2_MURAL + k] = p;
  });
  for (let k = 0; k < 4; k++) list[T.E2_DRAIN + k] = drain(k);
}
