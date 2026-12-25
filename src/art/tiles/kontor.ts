// Kacheln des Kontors (Turmsturm, Etage 1): die Hauptverwaltung der Zenit-Werke, wie man sie um 1935 einrichtete – heller
// Travertin, Jade und Koralle, Messing, Nussbaum und Zebrano, darüber Decken aus Milchglas, die von selbst leuchten. Dazu die
// Zimmer dahinter: Registratur, Rohrpost, Fernamt, Zeichensaal, Kassenhalle samt Tresor, die Direktion und die Dachterrasse.
//
// Wie im Erdgeschoss hat jede Höhe einer Wand ihre eigene Kachel (siehe strata() in game/tower/kontor.ts); Möbel sind einen
// halben Schritt hoch und zeigen die untere Hälfte. Große Lichtflächen stehen in SOFT: sie leuchten, ohne zu überstrahlen.
import { Pix, ramp, emi, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { tileNoise } from './common';
import {
  BURL, CHROME, CREAM, DUSK, GLOW, GOLD, IVORY, JADE, NAVY, NERO, OX, STONE, TEALG, VERDE,
  bar, burl, fan, full, furn, marble, pick, speckle, wood,
} from './erdgeschoss';
import { T, TILE } from './ids';
import { INK, STEEL, bevel, write } from './turm';

// ---------------------------------------------------------------- Farben

/** Travertin, Nussbaum, Zebrano, Seegrün, Koralle, Papier, Blaupause */
export const TRAV = ramp('#6b5d47', '#8d7d62', '#ae9d7e', '#c8b895', '#dbcdac', '#ece1c6');
export const WALN = ramp('#1e110a', '#351f13', '#4f311d', '#6b4529', '#885c38', '#a87a4e');
const ZEBRA = ramp('#2a1a10', '#4a2f1c', '#7a5230', '#a3744a', '#c69a68', '#dfbb88');
export const SEA = ramp('#1f4a44', '#33695f', '#4f8b7e', '#74ab9b', '#9ecabb', '#cbe6da');
export const CORAL = ramp('#5a1e18', '#8a3428', '#b8513e', '#d97560', '#ee9f88', '#f8c9b6');
const PAPER = ramp('#8d8670', '#b5ae96', '#d6cfb8', '#ebe6d3', '#f8f5e8');
const BLUEP = ramp('#10264f', '#183a74', '#245096', '#8fb4e4', '#dcebff');
const FELT = ramp('#0d2a20', '#14402f', '#1c5640', '#286d52', '#3a8767');
const LINO = ramp('#4f5d55', '#66766c', '#7f9084', '#98a99c', '#b0c0b2');
/** Milchglas vor der Lampe (ruhig, siehe SOFT): von der Kante zur Mitte */
const OPAL = ['#a98a56', '#cdb07a', '#e6d0a0', '#f3e6c4', '#fbf5e2'].map((c) => emi(c));
/** Kontrollampen, Glut der Schaltschränke, das Blau der Lichtpausen */
const PILOT = ['#ff5a3a', '#ffc24a', '#6dffb0'].map((c) => emi(c));
const PAUSE = ['#0c2a6a', '#1f5fd0', '#69b4ff', '#e2f4ff'].map((c) => emi(c));

// ---------------------------------------------------------------- Bausteine

/** Travertin: waagerechte Bänder, offene Poren */
function trav(p: Pix, base: number, seed: number, x0 = 0, y0 = 0, w = TILE, h = TILE, R: Col[] = TRAV): void {
  const rng = mulberry32(seed);
  const n = tileNoise(seed, 2, 8);
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const m = n((x + 0.5) / TILE, (y + 0.5) / TILE);
      p.set(x, y, pick(R, base + (m > 0.68 ? 1 : m < 0.3 ? -1 : 0)));
    }
  }
  for (let k = 0; k < (w * h) / 60; k++) {
    const x = x0 + Math.floor(rng() * w),
      y = y0 + Math.floor(rng() * h);
    const l = 1 + Math.floor(rng() * 3);
    for (let i = 0; i < l && x + i < x0 + w; i++) p.set(x + i, y, pick(R, base - 2));
  }
}
/** Zebrano: dunkle Streifen, senkrecht, ein wenig unruhig */
function zebrano(p: Pix, base: number, seed: number, x0 = 0, y0 = 0, w = TILE, h = TILE, upright = true): void {
  const n = tileNoise(seed, 6, 2);
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const a = upright ? x : y,
        b = upright ? y : x;
      const v = Math.sin((a + n(a / TILE, b / TILE) * 3) * 1.9);
      p.set(x, y, pick(ZEBRA, base + (v > 0.55 ? -1.6 : v < -0.5 ? 0.8 : 0)));
    }
  }
}
/** Terrazzo: Splitter in Jade, Koralle und Umbra */
function terrazzo(p: Pix, base: number, seed: number, R: Col[] = CREAM): void {
  speckle(p, R, base, seed, 0.08);
  const rng = mulberry32(seed + 1);
  const C = [SEA[1], SEA[2], CORAL[2], TRAV[0], WALN[3], IVORY[5], GOLD[3]];
  for (let k = 0; k < 44; k++) {
    const x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * TILE),
      c = C[Math.floor(rng() * C.length)];
    p.set(x, y, c);
    if (rng() < 0.6) p.set((x + 1) % TILE, y, c);
    if (rng() < 0.3) p.set(x, (y + 1) % TILE, c);
  }
}
/** Gestufte Fläche aus Milchglas: außen dunkler, innen hell */
function opal(p: Pix, x: number, y: number, w: number, h: number, soft = 5): void {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const e = Math.min(i, j, w - 1 - i, h - 1 - j);
      p.set(x + i, y + j, pick(OPAL, 1 + (e / soft) * 3 + ((i ^ j) & 1 ? 0.3 : -0.2)));
    }
  }
}
/** Bücherrücken in einem Fach: jeder ein wenig anders hoch */
function spines(p: Pix, x0: number, y0: number, w: number, h: number, seed: number, Rs: Col[][]): void {
  const rng = mulberry32(seed);
  p.rect(x0, y0, w, h, INK);
  let x = x0;
  while (x < x0 + w) {
    const b = Math.min(x0 + w - x, 2 + Math.floor(rng() * 3)),
      t = Math.floor(rng() * 3);
    if (rng() < 0.06) {
      x += b;
      continue;
    }
    const R = Rs[Math.floor(rng() * Rs.length)];
    p.rect(x, y0 + t, b, h - t, pick(R, 2));
    p.rect(x, y0 + t, 1, h - t, pick(R, 3));
    p.rect(x + b - 1, y0 + t, 1, h - t, pick(R, 1));
    if (b > 2 && rng() < 0.7) {
      p.rect(x, y0 + t + 2, b, 1, GOLD[4]);
      p.rect(x, y0 + h - 3, b, 1, GOLD[3]);
    }
    x += b;
  }
}
/** Kopie einer Kachel, quer gedreht */
const turned = (q: Pix): Pix =>
  full((p) => {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const i = (x * TILE + y) * 4;
        p.set(x, y, (q.d[i] << 16) | (q.d[i + 1] << 8) | q.d[i + 2] | (q.d[i + 3] === 128 ? 0x1000000 : 0));
      }
    }
  });
const floorLine = (p: Pix, c: Col = INK): void => p.rect(0, 31, TILE, 1, c);

// ---------------------------------------------------------------- Der Große Schreibsaal: Wände

/** Sockel: Jade in Messing; grille: mit Heizgitter */
const dado = (grille: boolean): Pix =>
  full((p) => {
    trav(p, 3, 8101);
    p.rect(2, 4, 28, 20, SEA[0]);
    marble(p, JADE, 2, grille ? 8103 : 8102, [JADE[4], JADE[5], GOLD[4]], 2, 3, 5, 26, 18);
    bevel(p, 2, 4, 28, 20, GOLD[4], GOLD[1]);
    if (grille) {
      p.rect(5, 7, 22, 14, NERO[1]);
      for (let x = 5; x < 27; x += 2) p.rect(x, 7, 1, 14, GOLD[x % 4 === 1 ? 4 : 2]);
      for (const r of [3, 6, 9]) for (let a = 0; a <= 20; a++) p.set(16 + Math.cos((a / 20) * Math.PI) * r, 20 - Math.sin((a / 20) * Math.PI) * r, GOLD[5]);
      bevel(p, 4, 6, 24, 16, GOLD[5], GOLD[1]);
    }
    bar(p, 0, 0, TILE, 2);
    p.rect(0, 26, TILE, 6, VERDE[2]);
    p.rect(0, 26, TILE, 1, GOLD[4]);
    p.rect(0, 28, TILE, 1, VERDE[4]);
    floorLine(p);
  });
/** Wandplatten aus Travertin zwischen Stäben aus Messing; upper: mit Kannelur in der Mitte */
const plates = (upper: boolean): Pix =>
  full((p) => {
    trav(p, 4, upper ? 8112 : 8111);
    for (const x of [0, 16]) {
      p.rect(x, 0, 1, TILE, TRAV[1]);
      p.rect(x + 1, 0, 1, TILE, x ? TRAV[5] : GOLD[4]);
      if (!x) p.rect(2, 0, 1, TILE, GOLD[2]);
    }
    if (upper) {
      for (let k = 0; k < 4; k++) {
        p.rect(20 + k * 3, 0, 1, TILE, TRAV[2]);
        p.rect(21 + k * 3, 0, 1, TILE, TRAV[5]);
      }
    } else {
      p.rect(0, 15, TILE, 1, TRAV[2]);
      p.rect(0, 16, TILE, 1, TRAV[5]);
    }
  });
/** Wandleuchte: drei Schalen aus Milchglas, gestuft */
const sconce = (): Pix => {
  const p = plates(false);
  p.rect(13, 3, 6, 25, GOLD[2]);
  p.rect(13, 3, 1, 25, GOLD[5]);
  p.rect(18, 3, 1, 25, GOLD[1]);
  for (let k = 0; k < 3; k++) {
    const w = 18 - k * 5,
      y = 8 + k * 6;
    fan(p, 16, y + 4, w / 2, 8, GLOW, [GLOW[1], GLOW[2], GLOW[2], GLOW[3]], 0.5);
    p.rect(16 - w / 2, y + 4, w, 1, GOLD[5]);
  }
  p.rect(15, 27, 2, 3, GOLD[3]);
  return p;
};
/** Fries: Koralle, darauf Schreibfedern und Zahnräder im Wechsel mit halben Sonnen */
const frieze = full((p) => {
  speckle(p, CORAL, 2, 8121, 0.12);
  fan(p, 16, 26, 13, 12, GOLD, [CORAL[0], CORAL[1], CORAL[1], CORAL[2], CORAL[3]]);
  p.disc(16, 26, 4.4, 4.4, GOLD[5]);
  p.rect(11, 26, 11, 2, CORAL[2]);
  for (const s of [-1, 1]) {
    const cx = s < 0 ? 0 : 32;
    for (let k = 0; k < 5; k++) p.disc(cx, 9 + k * 3.6, 4.2 - Math.abs(k - 1.6) * 0.8, 2.6, k & 1 ? SEA[3] : SEA[4]);
    p.rect(cx - 1, 4, 2, 22, GOLD[4]);
  }
  bar(p, 0, 0, TILE, 2);
  p.rect(0, 2, TILE, 1, CORAL[0]);
  bar(p, 0, 28, TILE, 3);
  floorLine(p, TRAV[0]);
});
/** Obergaden: hohe Scheiben aus Milchglas in Bronze, dahinter brennt Licht; unten ein Streifen buntes Glas */
const clere = (upper: boolean): Pix =>
  full((p) => {
    opal(p, 0, 0, TILE, TILE, 9);
    for (let y = 0; y < TILE; y++) for (let x = 3; x < 29; x++) p.set(x, y, pick(OPAL, 2.4 + (upper ? -y / 40 + 0.6 : y / 30) + ((x * 5 + y * 3) % 13 === 0 ? 0.6 : 0)));
    if (!upper) {
      for (let y = 20; y < 29; y++) for (let x = 3; x < 29; x++) p.set(x, y, [TEALG[2], emi('#f0a070'), OPAL[3]][Math.floor((x - 3 + Math.abs(y - 24)) / 4) % 3]);
      p.rect(3, 19, 26, 1, WALN[1]);
    } else {
      for (let r = 6; r < 22; r += 5) for (let a = 0; a <= 60; a++) p.set(16 + Math.cos((a / 60) * Math.PI) * r * 0.62, 24 - Math.sin((a / 60) * Math.PI) * r, WALN[2]);
      p.rect(3, 24, 26, 1, WALN[1]);
    }
    for (const x of [9, 15, 16, 22]) p.rect(x, 0, 1, TILE, WALN[x === 16 ? 3 : 1]);
    for (const x of [0, 29]) bar(p, x, 0, 3, TILE);
    if (upper) bar(p, 0, 0, TILE, 3);
    else bar(p, 0, 29, TILE, 3);
  });
/** Pfeiler dazwischen: ein Bündel Stäbe, das sich oben auffächert */
const pier = full((p) => {
  trav(p, 4, 8131);
  for (let k = 0; k < 5; k++) {
    const x = 5 + k * 5;
    p.rect(x, 0, 2, TILE, TRAV[5]);
    p.rect(x + 2, 0, 1, TILE, TRAV[1]);
  }
  bar(p, 0, 0, 2, TILE);
  bar(p, 30, 0, 2, TILE);
});
/** Gesims unter der Decke: Stufen, darin eine Lichtkehle (zu sehen ist die untere Hälfte) */
const cornice = full((p) => {
  trav(p, 4, 8141);
  for (const [y, h, c] of [
    [0, 8, 3],
    [8, 5, 4],
    [18, 5, 5],
    [23, 5, 4],
    [28, 4, 3],
  ]) {
    p.rect(0, y, TILE, h, TRAV[c]);
    p.rect(0, y, TILE, 1, TRAV[5]);
    p.rect(0, y + h - 1, TILE, 1, TRAV[1]);
  }
  p.rect(0, 13, TILE, 5, OPAL[3]);
  p.rect(0, 17, TILE, 1, OPAL[1]);
  for (let x = 0; x < TILE; x += 8) p.rect(x, 13, 1, 5, GOLD[2]);
  for (let x = 0; x < TILE; x += 4) p.rect(x + 1, 24, 2, 3, GOLD[x % 8 ? 3 : 4]);
  bar(p, 0, 28, TILE, 2);
});
/** Quader unter der Empore: ein Relief aus Wellen und Flügeln, oben die Kante der Empore */
const ashlar = (upper: boolean): Pix =>
  full((p) => {
    trav(p, 3, upper ? 8152 : 8151);
    if (upper) {
      bar(p, 0, 0, TILE, 2);
      for (let x = 0; x < TILE; x += 16) {
        for (let k = 0; k < 4; k++) for (let a = 0; a <= 24; a++) p.set(x + 8 + Math.cos((a / 24) * Math.PI) * (7 - k * 1.9), 27 - Math.sin((a / 24) * Math.PI) * (13 - k * 3.2), k & 1 ? TRAV[5] : TRAV[1]);
        p.rect(x + 7, 20, 2, 8, GOLD[3]);
      }
      p.rect(0, 28, TILE, 1, TRAV[5]);
      p.rect(0, 29, TILE, 1, TRAV[1]);
    } else {
      for (const y of [0, 14]) {
        p.rect(0, y, TILE, 1, TRAV[1]);
        p.rect(0, y + 1, TILE, 1, TRAV[5]);
      }
      p.rect(0, 0, 1, 14, TRAV[1]);
      p.rect(16, 14, 1, 13, TRAV[1]);
      p.rect(0, 26, TILE, 6, VERDE[2]);
      p.rect(0, 26, TILE, 1, GOLD[4]);
      floorLine(p);
    }
  });

/** Säule: elfenbeinfarben, kanneliert; Fuß aus Jade, oben ein Kelch, der sich zur Lichtdecke öffnet */
const column = (kind: 'base' | 'shaft' | 'ring' | 'cap'): Pix =>
  full((p) => {
    const flute = [1, 3, 4, 5, 5, 4, 4, 2];
    for (let x = 0; x < TILE; x++) p.rect(x, 0, 1, TILE, TRAV[flute[x & 7]]);
    const rng = mulberry32(8160 + kind.length);
    for (let k = 0; k < 30; k++) p.set(rng() * 32, rng() * 32, TRAV[2]);
    if (kind === 'base') {
      marble(p, JADE, 2, 8161, [JADE[4], JADE[5], GOLD[4]], 2, 0, 10, TILE, 21);
      for (const [y, h] of [
        [8, 2],
        [15, 1],
        [23, 2],
      ]) bar(p, 0, y, TILE, h);
      floorLine(p);
    } else if (kind === 'ring') {
      p.rect(0, 8, TILE, 14, GOLD[1]);
      for (let x = 0; x < TILE; x += 8) {
        p.rect(x + 1, 10, 6, 10, OPAL[2]);
        p.rect(x + 2, 11, 4, 8, OPAL[4]);
        p.rect(x + 3, 10, 1, 10, GOLD[3]);
      }
      bar(p, 0, 7, TILE, 2);
      bar(p, 0, 21, TILE, 2);
    } else if (kind === 'cap') {
      // Blätter, die sich nach oben neigen
      p.rect(0, 0, TILE, TILE, TRAV[3]);
      for (let x = 0; x < TILE; x += 8) {
        for (let y = 0; y < TILE; y++) {
          const b = 4 - (y / TILE) * 1.4;
          p.rect(x + 4 - b, y, b * 2, 1, TRAV[4]);
          p.set(x + 4 - b, y, TRAV[1]);
          p.set(x + 3, y, TRAV[5]);
        }
        p.rect(x + 3, 0, 2, 7, GOLD[4]);
      }
      bar(p, 0, 27, TILE, 3);
    }
  });
/** Seerosenblatt über der Säule, von unten: Ringe; edge: seine Stirn mit Lichtkante; rib: Rippen am Rand */
const pad = (rib: boolean): Pix =>
  full((p) => {
    trav(p, 4, rib ? 8172 : 8171);
    if (rib) {
      for (let k = 0; k < 32; k += 8) {
        for (let q = 0; q < TILE; q++) {
          p.set(k + 3, q, TRAV[5]);
          p.set(k + 5, q, TRAV[2]);
        }
      }
      bevel(p, 0, 0, TILE, TILE, GOLD[3], GOLD[2]);
      return;
    }
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) if ((x + y) % 8 === 0) p.set(x, y, TRAV[5]);
    bevel(p, 0, 0, TILE, TILE, GOLD[4], GOLD[2]);
    bevel(p, 4, 4, 24, 24, TRAV[2], TRAV[5]);
  });
const padEdge = full((p) => {
  // (die Stirn ist drei viertel Schritt hoch und beginnt auf jeder Höhe: das Muster läuft senkrecht durch)
  for (let x = 0; x < TILE; x++) p.rect(x, 0, 1, TILE, TRAV[[2, 4, 5, 4][x & 3]]);
  for (const y of [2, 10, 18, 26]) p.rect(0, y, TILE, 2, OPAL[3]);
  for (const y of [4, 12, 20, 28]) bar(p, 0, y, TILE, 2);
});

// ---------------------------------------------------------------- ... Böden, Treppen, Decken

/** Terrazzo mit Fugen aus Messing; alt: seegrün */
const terr = (alt: boolean): Pix =>
  full((p) => {
    terrazzo(p, alt ? 3 : 4, alt ? 8203 : 8201, alt ? SEA : CREAM);
    p.rect(0, 0, TILE, 1, GOLD[2]);
    p.rect(0, 0, 1, TILE, GOLD[2]);
    p.rect(1, 1, 31, 1, alt ? SEA[4] : CREAM[5]);
  });
/** Stern aus Jade, Koralle und Messing */
const star = full((p) => {
  terrazzo(p, 4, 8205);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const dx = x - 15.5,
        dy = y - 15.5;
      const d = Math.hypot(dx, dy),
        a = Math.atan2(dy, dx);
      const s = 15 * (0.42 + 0.58 * Math.pow(Math.abs(Math.cos(a * 4)), 1.6) * (Math.abs(Math.cos(a * 2)) > 0.7 ? 1 : 0.72));
      if (d < s) p.set(x, y, d < 3 ? GOLD[5] : Math.sin(a * 8) > 0 ? (d < 7 ? CORAL[2] : SEA[1]) : d < 7 ? CORAL[3] : SEA[3]);
      else if (d < s + 1) p.set(x, y, GOLD[3]);
    }
  }
  p.rect(0, 0, TILE, 1, GOLD[2]);
  p.rect(0, 0, 1, TILE, GOLD[2]);
});
/** Saum: Winkel in Jade und Koralle zwischen zwei Messingleisten, entlang z */
const border = full((p) => {
  terrazzo(p, 4, 8207);
  p.rect(6, 0, 20, TILE, SEA[1]);
  for (let y = 0; y < TILE; y++) {
    for (let x = 6; x < 26; x++) {
      const v = (y + Math.abs(x - 15.5)) % 16;
      p.set(x, y, v < 5 ? CORAL[2] : v < 7 ? GOLD[4] : v < 12 ? SEA[2] : CREAM[4]);
    }
  }
  for (const x of [4, 26]) bar(p, x, 0, 2, TILE);
});
/** Läufer in Petrol mit goldenen Fächern. side: -1 = Westkante, 1 = Ostkante, 0 = Mitte */
const RUNR = ramp('#0b2c30', '#0f3d42', '#155055', '#1d666b', '#2b8085');
const runner = (side: number): Pix =>
  full((p) => {
    speckle(p, RUNR, 2, 8210 + side, 0.14);
    for (const [cx, cy] of [
      [0, 15],
      [32, 15],
      [16, 31],
    ]) for (const r of [13, 9, 5]) for (let a = 0; a <= 40; a++) p.set(cx + Math.cos((a / 40) * Math.PI) * r, cy - Math.sin((a / 40) * Math.PI) * r, r === 5 ? CORAL[3] : r === 9 ? GOLD[3] : RUNR[4]);
    if (side !== 0) {
      const x0 = side < 0 ? 0 : 24;
      p.rect(x0, 0, 8, TILE, RUNR[0]);
      for (const o of [1, 6]) p.rect(x0 + o, 0, 1, TILE, GOLD[4]);
      for (let y = 0; y < TILE; y += 8) {
        p.rect(x0 + 3, y + 1, 2, 5, CORAL[3]);
        p.rect(x0 + 3, y + 1, 2, 1, CORAL[4]);
      }
    }
  });
/** Empore und Ankunft: große Platten in Elfenbein und Koralle, in der Fuge ein goldenes Karo */
const gallery = (alt: boolean): Pix =>
  full((p) => {
    marble(p, alt ? CORAL : CREAM, alt ? 2 : 4, alt ? 8222 : 8221, alt ? [CORAL[3], CORAL[4], CREAM[4]] : [TRAV[2], TRAV[3], GOLD[4]], 2);
    p.rect(0, 0, TILE, 1, alt ? CORAL[1] : TRAV[2]);
    p.rect(0, 0, 1, TILE, alt ? CORAL[1] : TRAV[2]);
    for (const [cx, cy] of [
      [0, 0],
      [31, 0],
      [0, 31],
      [31, 31],
    ]) for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (Math.abs(x) + Math.abs(y) < 6) p.set(cx + x, cy + y, Math.abs(x) + Math.abs(y) > 4 ? GOLD[4] : SEA[1]);
  });
const tread = full((p) => {
  trav(p, 4, 8231);
  for (let y = 0; y < TILE; y += 8) {
    p.rect(0, y, TILE, 1, GOLD[4]);
    p.rect(0, y + 1, TILE, 1, TRAV[2]);
  }
});
const stairfront = full((p) => {
  trav(p, 3, 8232);
  for (let y = 0; y < TILE; y += 4) {
    p.rect(0, y, TILE, 1, GOLD[4]);
    p.rect(0, y + 1, TILE, 1, OPAL[2]);
    p.rect(0, y + 3, TILE, 1, TRAV[1]);
  }
});
/** Die Lichtdecke: Milchglas in einem Raster aus Bronze. kind 0 schlicht, 1 mit Rauten, 2 mit Sonne */
const lay = (kind: number): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, WALN[1]);
    bar(p, 0, 0, TILE, 2);
    bar(p, 0, 0, 2, TILE);
    opal(p, 3, 3, 28, 28, 8);
    if (kind === 1) {
      for (let y = 3; y < 31; y++) for (let x = 3; x < 31; x++) {
        const d = Math.abs(x - 16.5) + Math.abs(y - 16.5);
        if (Math.abs(d - 13) < 0.7 || Math.abs(d - 7) < 0.7) p.set(x, y, GOLD[2]);
        else if (d < 6.4) p.set(x, y, pick(TEALG, 2.6 - d * 0.1));
      }
    } else if (kind === 2) {
      for (let y = 3; y < 31; y++) for (let x = 3; x < 31; x++) {
        const dx = x - 16.5,
          dy = y - 16.5;
        const d = Math.hypot(dx, dy);
        if (d < 13 && d > 5 && Math.floor(((Math.atan2(dy, dx) + 3.15) / 6.3) * 16) & 1) p.set(x, y, emi('#efb27c'));
        if (Math.abs(d - 13) < 0.6 || Math.abs(d - 5) < 0.6) p.set(x, y, GOLD[2]);
      }
    } else {
      p.rect(16, 3, 1, 28, WALN[2]);
      p.rect(3, 16, 28, 1, WALN[2]);
    }
  });
/** Kassette in Elfenbein und Gold; lamp: mit gestufter Leuchte */
const coffer = (lamp: boolean): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, CREAM[4]);
    bevel(p, 0, 0, TILE, TILE, CREAM[5], CREAM[2]);
    p.rect(3, 3, 26, 26, SEA[3]);
    bevel(p, 3, 3, 26, 26, CREAM[2], GOLD[4]);
    speckle(p, SEA, 4, 8241, 0.1, 5, 5, 22, 22);
    bevel(p, 6, 6, 20, 20, GOLD[2], CREAM[5]);
    if (lamp) {
      for (let k = 0; k < 4; k++) p.rect(7 + k * 2, 7 + k * 2, 18 - k * 4, 18 - k * 4, k === 1 ? GOLD[3] : OPAL[Math.min(4, 2 + k)]);
    } else {
      for (let k = 0; k < 8; k++) p.line(16, 16, 16 + Math.cos(k * 0.785) * 7, 16 + Math.sin(k * 0.785) * 7, GOLD[k & 1 ? 3 : 4]);
      p.disc(16, 16, 3, 3, GOLD[5]);
      p.disc(16, 16, 1.6, 1.6, CORAL[3]);
    }
  });
/** Glatter Putz mit zwei Goldlinien – unter niedrigen Decken; lamp: runde Schale */
const plaster = (lamp: boolean): Pix =>
  full((p) => {
    speckle(p, CREAM, 4, 8251, 0.06);
    bevel(p, 0, 0, TILE, TILE, CREAM[5], CREAM[3]);
    bevel(p, 3, 3, 26, 26, GOLD[3], GOLD[4]);
    if (!lamp) return;
    p.disc(16, 16, 11, 11, GOLD[2]);
    p.disc(16, 16, 10, 10, OPAL[1]);
    p.disc(16, 16, 8.6, 8.6, OPAL[3]);
    p.disc(16, 16, 5, 5, OPAL[4]);
    p.disc(16, 16, 1.6, 1.6, GOLD[4]);
  });
/** Oberlicht: Glas im Raster, dahinter der Nachthimmel; lit: von einer Röhre erhellt */
const skylight = (lit: boolean): Pix =>
  full((p) => {
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, lit ? pick(OPAL, 2.6 + ((x + y) % 23 < 4 ? 0.8 : 0) - (x % 16 < 3 ? 0.6 : 0)) : pick(DUSK, 2.2 + ((x + y) % 31 < 5 ? 1 : 0)));
    for (const a of [0, 15, 16, 31]) {
      p.rect(a, 0, 1, TILE, a & 1 ? SEA[0] : SEA[3]);
      p.rect(0, a, TILE, 1, a & 1 ? SEA[0] : SEA[3]);
    }
  });

// ---------------------------------------------------------------- Registratur, Bibliothek

/** Karteischränke: Schubladen mit Messinggriff und Schild. head: das obere Ende mit Gesims */
const files = (seed: number, head = false): Pix =>
  full((p) => {
    wood(p, WALN, 3, seed);
    const rng = mulberry32(seed + 1);
    for (let y = 0; y < 32; y += 8) {
      for (let x = 0; x < 32; x += 8) {
        const open = rng() < 0.07;
        p.rect(x, y, 8, 8, WALN[0]);
        p.rect(x + 1, y + 1, 7, 7, open ? INK : pick(WALN, 3 + (rng() < 0.4 ? 1 : 0)));
        if (open) {
          p.rect(x + 1, y + 3, 7, 3, PAPER[3]);
          for (let k = 0; k < 3; k++) p.set(x + 2 + k * 2, y + 3, CORAL[2 + k]);
          p.rect(x + 1, y + 5, 7, 3, WALN[4]);
        } else p.rect(x + 1, y + 1, 7, 1, WALN[5]);
        p.rect(x + 3, y + 3, 4, 2, PAPER[3]);
        p.rect(x + 3, y + 5, 4, 1, GOLD[4]);
        p.set(x + 4, y + 6, GOLD[2]);
      }
    }
    if (head) {
      p.rect(0, 16, TILE, 5, WALN[2]);
      p.rect(0, 16, TILE, 1, GOLD[5]);
      p.rect(0, 19, TILE, 1, GOLD[2]);
    }
  });
/** Ganz oben: Hauptbücher mit Nummern, davor die Schiene für die Leiter */
const ledgers = full((p) => {
  spines(p, 0, 2, TILE, 12, 8311, [CORAL, SEA, WALN, OX]);
  spines(p, 0, 16, TILE, 9, 8312, [SEA, PAPER, WALN, FELT]);
  p.rect(0, 14, TILE, 2, WALN[3]);
  p.rect(0, 14, TILE, 1, WALN[5]);
  p.rect(0, 0, TILE, 2, WALN[2]);
  p.rect(0, 25, TILE, 7, WALN[2]);
  bar(p, 0, 27, TILE, 2);
});
const cabTop = full((p) => {
  wood(p, WALN, 3, 8313, 0, 0, TILE, TILE, false);
  bevel(p, 0, 0, TILE, TILE, WALN[5], WALN[1]);
  p.rect(7, 9, 9, 12, PAPER[2]);
  p.rect(8, 8, 9, 12, PAPER[3]);
  p.rect(20, 15, 8, 6, CORAL[2]);
  p.rect(20, 15, 8, 1, CORAL[4]);
});
const parquet = full((p) => {
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const s = Math.floor(x / 16) & 1;
      const v = (y + (s ? x % 16 : 15 - (x % 16)) * 0.5 + 32) % 32;
      const plank = Math.floor(v / 4);
      p.set(x, y, Math.floor(v) % 4 === 0 || x % 16 === 0 ? WALN[2] : pick(ZEBRA, 2.4 + ((plank * 7 + s * 3) % 4) * 0.45));
    }
  }
});
const bookcase = (kind: 0 | 1 | 2): Pix =>
  full((p) => {
    zebrano(p, 2, 8320 + kind);
    const S = [OX, FELT, NAVY.slice(1), WALN, IVORY, CORAL];
    if (kind === 0) {
      spines(p, 2, 1, 28, 12, 8325, S);
      p.rect(0, 13, TILE, 2, ZEBRA[3]);
      p.rect(0, 13, TILE, 1, ZEBRA[5]);
      bevel(p, 2, 16, 13, 11, ZEBRA[5], ZEBRA[0]);
      bevel(p, 17, 16, 13, 11, ZEBRA[5], ZEBRA[0]);
      for (const x of [13, 18]) p.rect(x, 20, 1, 3, GOLD[5]);
      p.rect(0, 28, TILE, 3, WALN[0]);
      floorLine(p);
    } else if (kind === 1) {
      spines(p, 2, 1, 28, 13, 8326, S);
      spines(p, 2, 17, 28, 13, 8327, S);
      p.rect(0, 15, TILE, 2, ZEBRA[3]);
      p.rect(0, 15, TILE, 1, ZEBRA[5]);
      p.rect(0, 31, TILE, 1, ZEBRA[1]);
    } else {
      spines(p, 2, 18, 28, 13, 8328, S);
      p.rect(0, 14, TILE, 4, ZEBRA[2]);
      bar(p, 0, 12, TILE, 2);
      fan(p, 16, 11, 9, 9, GOLD, [ZEBRA[0], ZEBRA[1], ZEBRA[1], ZEBRA[2], ZEBRA[2]]);
      p.rect(0, 0, TILE, 2, GOLD[3]);
    }
    for (const x of [0, 30]) {
      p.rect(x, 0, 2, TILE, ZEBRA[x ? 1 : 3]);
      p.rect(x, 0, 1, TILE, ZEBRA[4]);
    }
  });

// ---------------------------------------------------------------- Raucherzimmer, Waschraum

const smoke = (upper: boolean): Pix =>
  full((p) => {
    if (upper) {
      // Tapete: Fächer in Flaschengrün und Gold
      p.rect(0, 0, TILE, TILE, FELT[1]);
      for (const [cx, cy] of [
        [0, 15],
        [32, 15],
        [16, 31],
        [16, -1],
      ]) {
        fan(p, cx, cy, 15, 9, FELT, [FELT[0], FELT[2], FELT[3], FELT[3], FELT[4]], 0.2);
        for (let a = 0; a <= 50; a++) p.set(cx + Math.cos((a / 50) * Math.PI) * 15, cy - Math.sin((a / 50) * Math.PI) * 15, GOLD[3]);
        p.disc(cx, cy, 2.2, 2.2, GOLD[4]);
      }
      return;
    }
    wood(p, WALN, 2, 8331);
    burl(p, 3, 8332, 3, 5, 26, 19);
    bevel(p, 2, 4, 28, 21, GOLD[3], WALN[0]);
    bar(p, 0, 0, TILE, 2);
    p.rect(0, 27, TILE, 5, WALN[0]);
    p.rect(0, 27, TILE, 1, GOLD[3]);
    floorLine(p);
  });
const smokeFloor = full((p) => {
  speckle(p, FELT, 2, 8335, 0.12);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = Math.abs((x % 16) - 7.5) + Math.abs((y % 16) - 7.5);
      if (Math.abs(u - 7) < 0.6) p.set(x, y, FELT[4]);
      else if (u < 2.2) p.set(x, y, (x >> 4) + (y >> 4) === 1 ? CORAL[3] : GOLD[3]);
    }
  }
});
const bath = (upper: boolean): Pix =>
  full((p) => {
    for (let y = 0; y < TILE; y += 8) {
      for (let x = 0; x < TILE; x += 8) {
        p.rect(x, y, 8, 8, CREAM[3]);
        p.rect(x, y, 7, 7, CREAM[5]);
        p.rect(x, y, 7, 1, IVORY[5]);
      }
    }
    if (upper) {
      p.rect(0, 16, TILE, 16, SEA[2]);
      for (let x = 0; x < TILE; x += 16) fan(p, x + 8, 30, 8, 7, SEA, [SEA[1], SEA[3], SEA[4], SEA[4], SEA[5]]);
      bar(p, 0, 14, TILE, 2);
      return;
    }
    p.rect(0, 0, TILE, 4, SEA[1]);
    p.rect(0, 0, TILE, 1, SEA[4]);
    for (let x = 0; x < TILE; x += 8) p.rect(x, 0, 1, 4, SEA[0]);
    p.rect(0, 8, TILE, 2, NERO[2]);
    p.rect(0, 26, TILE, 6, SEA[0]);
    p.rect(0, 26, TILE, 1, SEA[3]);
    floorLine(p);
  });
const bathFloor = full((p) => {
  for (let y = 0; y < TILE; y += 4) {
    for (let x = 0; x < TILE; x += 4) {
      const ox = (y >> 2) & 1 ? 2 : 0;
      const k = ((x >> 2) + (y >> 2) * 3) % 8;
      const R = k === 0 ? NERO : k === 4 ? SEA : CREAM;
      p.rect((x + ox) % TILE, y, 4, 4, TRAV[1]);
      for (let i = 0; i < 3; i++) p.rect((x + ox + i) % TILE, y, 1, 3, pick(R, k === 0 ? 3 : k === 4 ? 2 : 4));
    }
  }
});
/** Trennwände der Kabinen: Jade in Messing, mit rundem Schloss */
const stall = furnTall((p) => {
  p.rect(0, 0, TILE, TILE, SEA[1]);
  speckle(p, SEA, 2, 8341, 0.08, 3, 3, 26, 26);
  bevel(p, 3, 3, 26, 26, SEA[4], SEA[0]);
  for (const x of [0, 30]) bar(p, x, 0, 2, TILE);
  p.disc(25, 17, 2.4, 2.4, GOLD[4]);
  p.set(25, 17, CORAL[2]);
  p.rect(0, 28, TILE, 3, INK);
});
function furnTall(paint: (p: Pix) => void): Pix {
  return full((p) => {
    paint(p);
    floorLine(p);
  });
}
const basin = furn((p) => {
  p.rect(0, 16, TILE, 16, NERO[1]);
  for (const cx of [8, 24]) {
    p.rect(cx - 7, 16, 14, 7, CREAM[4]);
    p.rect(cx - 7, 16, 14, 1, IVORY[5]);
    p.rect(cx - 6, 22, 12, 1, CREAM[2]);
    p.rect(cx - 2, 23, 4, 9, CREAM[3]);
    p.rect(cx - 2, 23, 1, 9, IVORY[5]);
  }
  for (const x of [15, 31]) p.rect(x, 18, 1, 13, GOLD[4]);
});
const basinTop = full((p) => {
  p.rect(0, 0, TILE, TILE, NERO[2]);
  for (const cx of [8, 24]) {
    p.disc(cx, 17, 7.4, 9, CREAM[4]);
    p.disc(cx, 18, 5.6, 7, CREAM[2]);
    p.disc(cx, 19, 4.6, 5.4, CREAM[3]);
    p.disc(cx, 19, 1.2, 1.2, STEEL[1]);
    p.rect(cx - 1, 7, 2, 6, CHROME[5]);
    p.rect(cx - 4, 7, 2, 2, GOLD[4]);
    p.rect(cx + 2, 7, 2, 2, GOLD[4]);
  }
});

// ---------------------------------------------------------------- Zeichensaal, Lichtpauserei

const draft = (upper: boolean): Pix =>
  full((p) => {
    speckle(p, upper ? CREAM : LINO, upper ? 4 : 4, upper ? 8402 : 8401, 0.06);
    if (upper) {
      p.rect(0, 24, TILE, 1, SEA[2]);
      p.rect(0, 26, TILE, 2, SEA[1]);
      for (const x of [0, 31]) p.rect(x, 0, 1, TILE, SEA[2]);
      return;
    }
    // Leiste, an der die Pläne hängen
    p.rect(0, 0, TILE, 3, WALN[3]);
    p.rect(0, 0, TILE, 1, WALN[5]);
    p.rect(3, 4, 15, 17, BLUEP[1]);
    bevel(p, 3, 4, 15, 17, BLUEP[2], BLUEP[0]);
    for (let k = 0; k < 4; k++) p.rect(8 - (k & 1), 7 + k * 3, 5 + (k & 1) * 2, 2, BLUEP[3]);
    p.rect(10, 5, 1, 2, BLUEP[4]);
    p.rect(20, 5, 10, 13, PAPER[3]);
    p.rect(20, 17, 10, 1, PAPER[1]);
    for (const [a, b, c, d] of [
      [22, 15, 22, 9],
      [22, 9, 25, 6],
      [25, 6, 28, 9],
      [28, 9, 28, 15],
      [22, 15, 28, 15],
      [22, 11, 28, 11],
    ]) p.line(a, b, c, d, SEA[1]);
    for (const x of [5, 15, 25]) p.set(x, 5, CORAL[3]);
    p.rect(0, 26, TILE, 6, SEA[1]);
    p.rect(0, 26, TILE, 1, SEA[4]);
    floorLine(p);
  });
const lino = (alt: boolean): Pix =>
  full((p) => {
    marble(p, LINO, alt ? 2 : 3, alt ? 8412 : 8411, [LINO[1], LINO[4], LINO[4]], 3);
    p.rect(0, 0, TILE, 1, LINO[1]);
    p.rect(0, 0, 1, TILE, LINO[1]);
  });
/** Zeichentisch: Böcke aus Nussbaum, die Platte schräg; oben Papier bzw. eine Blaupause */
const drafter = furn((p) => {
  p.rect(0, 16, TILE, 16, WALN[0]);
  p.rect(0, 16, TILE, 4, ZEBRA[4]);
  p.rect(0, 16, TILE, 1, ZEBRA[5]);
  p.rect(0, 20, TILE, 1, ZEBRA[1]);
  for (const x of [2, 26]) {
    p.rect(x, 21, 4, 11, WALN[4]);
    p.rect(x, 21, 1, 11, WALN[5]);
  }
  p.line(6, 30, 26, 22, WALN[3]);
  p.line(6, 31, 26, 23, WALN[2]);
  p.disc(16, 26, 2, 2, GOLD[4]);
});
const drafterTop = (blue: boolean): Pix =>
  full((p) => {
    wood(p, ZEBRA, 4, blue ? 8422 : 8421, 0, 0, TILE, TILE, false);
    bevel(p, 0, 0, TILE, TILE, ZEBRA[5], ZEBRA[1]);
    const L = blue ? BLUEP[3] : SEA[1];
    p.rect(3, 4, 26, 22, blue ? BLUEP[1] : PAPER[3]);
    bevel(p, 3, 4, 26, 22, blue ? BLUEP[2] : PAPER[4], blue ? BLUEP[0] : PAPER[1]);
    for (let k = 0; k < 5; k++) {
      p.rect(16 - (5 - k) * 2, 21 - k * 3, (5 - k) * 4, 1, L);
      p.rect(16 - (5 - k) * 2, 21 - k * 3 - 2, 1, 3, L);
      p.rect(15 + (5 - k) * 2, 21 - k * 3 - 2, 1, 3, L);
    }
    p.rect(16, 5, 1, 4, L);
    p.line(5, 8, 11, 8, L);
    p.line(5, 10, 9, 10, L);
    // Reißschiene, Dreieck, Bleistift
    p.rect(1, 23, 30, 2, WALN[4]);
    p.rect(1, 23, 30, 1, WALN[5]);
    p.tri(22, 22, 30, 22, 30, 13, blue ? CORAL[3] : GOLD[4]);
    p.line(8, 28, 16, 27, CORAL[3]);
  });
/** Planschrank: flache breite Schubladen */
const planChest = furn((p) => {
  wood(p, WALN, 3, 8431, 0, 16, TILE, 16, false);
  for (let y = 16; y < 32; y += 4) {
    bevel(p, 1, y, 30, 4, WALN[5], WALN[0]);
    for (const x of [7, 22]) p.rect(x, y + 1, 4, 1, GOLD[5]);
    p.rect(14, y + 1, 4, 1, PAPER[3]);
  }
});
const modelTop = full((p) => {
  // Straßennetz der Stadt, wie die Zenit-Werke sie bauen wollen
  p.rect(0, 0, TILE, TILE, PAPER[2]);
  for (const a of [7, 8, 23, 24]) {
    p.rect(a, 0, 1, TILE, TRAV[1]);
    p.rect(0, a, TILE, 1, TRAV[1]);
  }
  for (const [x, y] of [
    [10, 10],
    [17, 10],
    [10, 17],
  ]) {
    p.rect(x, y, 5, 5, PAPER[4]);
    p.rect(x + 1, y + 5, 5, 1, TRAV[0]);
    p.rect(x + 5, y + 1, 1, 5, TRAV[1]);
  }
  p.rect(17, 17, 5, 5, SEA[2]);
  for (const [x, y] of [
    [1, 1],
    [26, 2],
    [2, 27],
    [27, 27],
  ]) p.rect(x, y, 4, 4, PAPER[4]);
});
const model = furn((p) => {
  zebrano(p, 3, 8441, 0, 16, TILE, 16);
  p.rect(0, 16, TILE, 2, PAPER[4]);
  p.rect(0, 18, TILE, 1, GOLD[3]);
  p.rect(0, 28, TILE, 3, NERO[1]);
  p.rect(10, 21, 12, 5, GOLD[4]);
  p.rect(11, 22, 10, 1, GOLD[1]);
  p.rect(11, 24, 7, 1, GOLD[1]);
});
/** Gekachelte Arbeitsräume: Lichtpauserei, Dunkelkammer */
const lab = (upper: boolean): Pix =>
  full((p) => {
    for (let y = 0; y < TILE; y += 8) {
      const o = (y >> 3) & 1 ? 8 : 0;
      for (let x = -8; x < TILE; x += 16) {
        p.rect(x + o, y, 16, 8, STONE[4]);
        p.rect(x + o, y, 15, 7, upper ? CREAM[4] : CREAM[5]);
        p.rect(x + o, y, 15, 1, IVORY[5]);
      }
    }
    if (!upper) {
      p.rect(0, 0, TILE, 2, NERO[1]);
      p.rect(0, 25, TILE, 7, NERO[2]);
      p.rect(0, 25, TILE, 1, NERO[4]);
      floorLine(p);
    }
  });
/** Lichtpausmaschine: eine Walze, hinter der es blau brennt */
const pauser = furn((p) => {
  p.rect(0, 16, TILE, 16, STEEL[2]);
  p.rect(0, 16, TILE, 1, STEEL[5]);
  p.rect(2, 19, 28, 6, STEEL[0]);
  for (let x = 3; x < 29; x++) p.rect(x, 20, 1, 4, pick(PAUSE, 1.4 + Math.sin(x * 0.9) * 0.9));
  p.rect(3, 26, 26, 1, CHROME[5]);
  for (const x of [4, 24]) p.disc(x + 2, 29, 1.6, 1.6, GOLD[4]);
  p.rect(12, 28, 8, 2, GOLD[2]);
});
const pauserTop = full((p) => {
  speckle(p, STEEL, 3, 8451, 0.08);
  bevel(p, 0, 0, TILE, TILE, STEEL[5], STEEL[1]);
  p.rect(2, 8, 28, 7, CHROME[2]);
  p.rect(2, 9, 28, 2, CHROME[5]);
  p.rect(2, 15, 28, 1, PAUSE[2]);
  p.rect(7, 16, 18, 15, BLUEP[1]);
  for (let k = 0; k < 4; k++) p.rect(10, 18 + k * 3, 12 - k * 2, 1, BLUEP[3]);
});

// ---------------------------------------------------------------- Fernamt, Rohrpost

/** Schallschluckende Platten: gelocht, in Messing gefasst */
const acoustic = (upper: boolean): Pix =>
  full((p) => {
    speckle(p, SEA, upper ? 4 : 3, upper ? 8502 : 8501, 0.06);
    for (let y = 2; y < TILE; y += 4) for (let x = 2; x < TILE; x += 4) p.set(x, y, SEA[upper ? 1 : 0]);
    bevel(p, 0, 0, 16, TILE, SEA[5], SEA[1]);
    bevel(p, 16, 0, 16, TILE, SEA[5], SEA[1]);
    if (upper) {
      bar(p, 0, 12, TILE, 2);
      return;
    }
    p.rect(0, 22, TILE, 10, WALN[2]);
    bar(p, 0, 21, TILE, 2);
    floorLine(p);
  });
/** Vermittlungsschrank: Klinken, Stöpselschnüre, Lampen */
const switchboard = (seed: number): Pix =>
  full((p) => {
    wood(p, WALN, 2, seed);
    p.rect(2, 1, 28, 16, NERO[1]);
    bevel(p, 1, 0, 30, 18, GOLD[4], GOLD[1]);
    const rng = mulberry32(seed + 1);
    for (let y = 2; y < 16; y += 2) for (let x = 3; x < 29; x += 2) p.set(x, y, rng() < 0.13 ? PILOT[Math.floor(rng() * 3)] : rng() < 0.75 ? GOLD[2] : GOLD[4]);
    // Schnüre hängen in Bögen aus dem Feld ins Pult
    for (let k = 0; k < 5; k++) {
      const x0 = 4 + rng() * 24,
        x1 = 4 + k * 5.6,
        y0 = 4 + rng() * 9;
      const c = [CORAL[3], SEA[3], PAPER[3], GOLD[4], CORAL[4]][k];
      for (let t = 0; t <= 1; t += 0.03) p.set(x0 + (x1 - x0) * t, y0 + (19 - y0) * t + Math.sin(t * 3.14) * 3, c);
    }
    p.rect(0, 18, TILE, 5, WALN[4]);
    p.rect(0, 18, TILE, 1, WALN[5]);
    for (let x = 3; x < 30; x += 4) p.rect(x, 19, 2, 3, x % 8 === 3 ? CORAL[2] : NERO[3]);
    p.rect(0, 23, TILE, 1, GOLD[3]);
    bevel(p, 2, 24, 28, 7, WALN[4], WALN[0]);
    floorLine(p);
  });
const switchHead = full((p) => {
  // (nur das untere Viertel ist zu sehen: der Kopf des Schranks)
  p.rect(0, 0, TILE, TILE, WALN[2]);
  p.rect(0, 24, TILE, 8, WALN[3]);
  bar(p, 0, 24, TILE, 2);
  for (let x = 2; x < TILE; x += 10) p.rect(x, 27, 7, 4, OPAL[3]);
});
const cork = (alt: boolean): Pix =>
  full((p) => {
    speckle(p, ZEBRA, alt ? 3 : 2, alt ? 8522 : 8521, 0.24);
    bevel(p, 0, 0, TILE, TILE, ZEBRA[4], ZEBRA[1]);
  });
/** Rohrpostzentrale: unten Kacheln in Jade, darüber läuft Rohr neben Rohr */
const post = (k: number): Pix =>
  full((p) => {
    if (k === 0) {
      for (let y = 0; y < TILE; y += 8) for (let x = 0; x < TILE; x += 16) {
        const o = (y >> 3) & 1 ? 8 : 0;
        for (let i = 0; i < 16; i++) p.rect((x + o + i) % TILE, y, 1, 8, i === 15 ? JADE[1] : JADE[3]);
        p.rect(0, y + 7, TILE, 1, JADE[1]);
        p.rect(0, y, TILE, 1, JADE[4]);
      }
      p.rect(0, 0, TILE, 3, GOLD[3]);
      p.rect(0, 0, TILE, 1, GOLD[5]);
      p.rect(0, 26, TILE, 6, NERO[2]);
      floorLine(p);
      return;
    }
    speckle(p, CREAM, 3, 8530 + k, 0.06);
    if (k === 1) {
      for (let x = 1; x < TILE; x += 6) {
        const R = x % 12 === 1 ? GOLD : CHROME;
        for (let i = 0; i < 4; i++) p.rect(x + i, 0, 1, TILE, pick(R, [2, 5, 4, 1][i]));
        p.rect(x + 4, 0, 1, TILE, TRAV[0]);
      }
      for (const y of [6, 22]) {
        p.rect(0, y, TILE, 3, WALN[2]);
        p.rect(0, y, TILE, 1, GOLD[5]);
      }
    } else {
      for (let y = 2; y < 26; y += 6) {
        const R = y % 12 === 2 ? GOLD : CHROME;
        for (let i = 0; i < 4; i++) p.rect(0, y + i, TILE, 1, pick(R, [4, 5, 3, 1][i]));
        p.rect(0, y + 4, TILE, 1, TRAV[0]);
      }
      for (const x of [7, 24]) {
        p.rect(x, 0, 3, 28, WALN[2]);
        p.rect(x, 0, 1, 28, GOLD[5]);
      }
      p.rect(0, 28, TILE, 4, TRAV[1]);
    }
  });
const postFloor = full((p) => {
  for (let y = 0; y < TILE; y += 16) for (let x = 0; x < TILE; x += 16) {
    const R = ((x + y) >> 4) & 1 ? CORAL : TRAV;
    speckle(p, R, R === CORAL ? 1 : 3, 8541 + x + y * 3, 0.14, x, y, 16, 16);
    p.rect(x, y, 16, 1, WALN[1]);
    p.rect(x, y, 1, 16, WALN[1]);
  }
});
/** Rohrpoststation: Klappen und Manometer, aus jeder Öffnung schaut eine Büchse */
const console_ = furn((p) => {
  p.rect(0, 16, TILE, 16, GOLD[2]);
  p.rect(0, 16, TILE, 1, GOLD[5]);
  for (const x of [1, 12]) {
    p.disc(x + 5, 23, 4.6, 4.6, GOLD[4]);
    p.disc(x + 5, 23, 3.6, 3.6, INK);
    p.disc(x + 5, 23.6, 2.6, 2.4, CORAL[3]);
    p.set(x + 4, 22, CORAL[5]);
  }
  p.disc(27, 21, 3.4, 3.4, CHROME[4]);
  p.disc(27, 21, 2.6, 2.6, PAPER[4]);
  p.line(27, 21, 29, 19, CORAL[1]);
  p.rect(25, 27, 5, 1, PILOT[2]);
  p.rect(0, 29, TILE, 1, GOLD[4]);
  p.rect(0, 30, TILE, 2, GOLD[0]);
});
const consoleTop = full((p) => {
  speckle(p, GOLD, 3, 8551, 0.06);
  bevel(p, 0, 0, TILE, TILE, GOLD[5], GOLD[1]);
  for (const x of [8, 22]) {
    p.disc(x, 12, 5, 5, GOLD[1]);
    p.disc(x, 12, 3.8, 3.8, INK);
  }
  p.rect(4, 22, 24, 7, WALN[2]);
  for (let x = 6; x < 26; x += 5) p.rect(x, 24, 3, 3, PILOT[(x >> 2) % 3]);
});
/** Sortiertisch: Fächer mit Briefen */
const sorting = (upper: boolean): Pix =>
  full((p) => {
    wood(p, WALN, 3, 8561);
    const rng = mulberry32(8562);
    for (let y = 1; y < 28; y += 7) for (let x = 1; x < 30; x += 8) {
      p.rect(x, y, 7, 6, INK);
      const n = Math.floor(rng() * 5);
      for (let k = 0; k < n; k++) p.rect(x + 1, y + 5 - k, 5, 1, [PAPER[3], PAPER[2], CORAL[4], SEA[4], PAPER[4]][(k + x) % 5]);
      p.rect(x + 2, y + 6, 3, 1, GOLD[4]);
    }
    if (upper) p.rect(0, 0, TILE, 1, GOLD[5]);
    floorLine(p);
  });
const sortTop = full((p) => {
  wood(p, WALN, 4, 8565, 0, 0, TILE, TILE, false);
  bevel(p, 0, 0, TILE, TILE, WALN[5], WALN[1]);
  const rng = mulberry32(8566);
  for (let k = 0; k < 9; k++) {
    const x = 2 + rng() * 20,
      y = 2 + rng() * 22;
    const c = rng() < 0.2 ? SEA : PAPER;
    p.rect(x, y, 8, 5, pick(c, 3));
    p.rect(x, y, 8, 1, pick(c, 4));
    p.rect(x, y + 5, 8, 1, WALN[2]);
    p.set(x + 6, y + 1, CORAL[2]);
  }
});
/** Postsäcke, übereinander */
const sacks = furn((p) => {
  const S = ramp('#3d3322', '#5f5136', '#85744f', '#a8966a', '#c6b588');
  p.rect(0, 16, TILE, 16, S[0]);
  for (const [x, y, w] of [
    [5, 27, 7],
    [18, 28, 8],
    [29, 26, 6],
    [11, 20, 7],
    [25, 20, 6],
  ]) {
    p.ball(x, y, w, 5, S);
    p.rect(x - 3, y - 1, 6, 1, CORAL[2]);
  }
});
const sacksTop = full((p) => {
  const S = ramp('#3d3322', '#5f5136', '#85744f', '#a8966a', '#c6b588');
  p.rect(0, 0, TILE, TILE, S[0]);
  for (const [x, y, w] of [
    [8, 8, 8],
    [24, 7, 7],
    [8, 24, 7],
    [23, 23, 9],
  ]) {
    p.ball(x, y, w, w * 0.9, S);
    p.rect(x - 1, y - 2, 3, 3, S[1]);
    p.set(x, y - 1, CORAL[3]);
  }
});

// ---------------------------------------------------------------- Kassenhalle, Tresor

const bank = (k: number): Pix =>
  full((p) => {
    if (k === 0) {
      marble(p, VERDE, 3, 8601, [VERDE[4], VERDE[5], GOLD[4]], 3);
      for (const x of [0, 30]) bar(p, x, 0, 2, TILE);
      bar(p, 0, 0, TILE, 2);
      bevel(p, 5, 5, 22, 18, GOLD[3], VERDE[0]);
      p.rect(0, 26, TILE, 6, NERO[1]);
      p.rect(0, 26, TILE, 1, GOLD[4]);
      floorLine(p);
      return;
    }
    marble(p, CREAM, 4, 8602, [CREAM[2], CREAM[3], GOLD[4]], 2);
    for (const x of [0, 30]) bar(p, x, 0, 2, TILE);
    for (let i = 0; i < 3; i++) {
      p.rect(9 + i * 6, 0, 2, TILE, VERDE[3]);
      p.rect(9 + i * 6, 0, 1, TILE, VERDE[5]);
    }
  });
const bankFloor = (alt: boolean): Pix =>
  full((p) => {
    marble(p, alt ? VERDE : CREAM, alt ? 2 : 4, alt ? 8612 : 8611, alt ? [VERDE[3], VERDE[5], GOLD[3]] : [CREAM[2], CREAM[3], GOLD[4]], 2);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const d = Math.max(Math.abs(x - 15.5), Math.abs(y - 15.5));
      if (Math.abs(d - 12.5) < 0.6) p.set(x, y, GOLD[4]);
    }
    p.rect(0, 0, TILE, 1, alt ? VERDE[0] : TRAV[2]);
    p.rect(0, 0, 1, TILE, alt ? VERDE[0] : TRAV[2]);
  });
const teller = furn((p) => {
  marble(p, VERDE, 3, 8621, [VERDE[4], VERDE[5], GOLD[4]], 2, 0, 16, TILE, 16);
  p.rect(0, 16, TILE, 2, CREAM[5]);
  p.rect(0, 18, TILE, 1, GOLD[4]);
  for (let x = 3; x < TILE; x += 9) {
    p.rect(x, 20, 7, 9, GOLD[2]);
    p.rect(x + 1, 21, 5, 7, VERDE[2]);
    p.rect(x + 3, 20, 1, 9, GOLD[4]);
  }
});
const tellerTop = full((p) => {
  marble(p, CREAM, 4, 8622, [CREAM[2], CREAM[3], GOLD[4]], 2);
  bevel(p, 0, 0, TILE, TILE, GOLD[5], GOLD[2]);
  p.rect(5, 8, 10, 7, PAPER[4]);
  p.rect(6, 10, 7, 1, SEA[1]);
  p.rect(6, 12, 5, 1, SEA[1]);
  for (const [x, y] of [
    [21, 11],
    [24, 11],
    [22, 14],
  ]) p.disc(x, y, 1.8, 1.8, GOLD[5]);
  p.rect(20, 20, 8, 4, SEA[2]);
  p.rect(20, 20, 8, 1, SEA[4]);
});
/** Schließfächer aus Stahl, manche stehen offen */
const boxes = (seed: number): Pix =>
  full((p) => {
    const rng = mulberry32(seed);
    p.rect(0, 0, TILE, TILE, STEEL[0]);
    for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x += 8) {
      if (rng() < 0.12) {
        p.rect(x + 1, y + 1, 6, 6, INK);
        p.rect(x + 1, y + 5, 5, 2, rng() < 0.5 ? GOLD[4] : PAPER[3]);
        continue;
      }
      const c = 3 + (rng() < 0.3 ? 1 : 0);
      p.rect(x, y, 7, 7, STEEL[c]);
      bevel(p, x, y, 7, 7, STEEL[5], STEEL[1]);
      p.set(x + 2, y + 3, GOLD[4]);
      p.set(x + 4, y + 3, GOLD[5]);
    }
  });
const steelFloor = full((p) => {
  speckle(p, STEEL, 2, 8641, 0.08);
  for (let y = 0; y < TILE; y += 8) for (let x = 0; x < TILE; x += 8) {
    const o = (y >> 3) & 1 ? 4 : 0;
    p.line(x + o, y + 2, x + o + 3, y + 5, STEEL[4]);
  }
  bevel(p, 0, 0, TILE, TILE, STEEL[4], STEEL[0]);
});
const steelCeil = (lamp: boolean): Pix =>
  full((p) => {
    speckle(p, STEEL, 2, 8645, 0.06);
    bevel(p, 0, 0, TILE, TILE, STEEL[4], STEEL[0]);
    for (const [x, y] of [
      [3, 3],
      [28, 3],
      [3, 28],
      [28, 28],
    ]) p.disc(x, y, 1.4, 1.4, STEEL[5]);
    if (!lamp) return;
    p.rect(6, 11, 20, 10, STEEL[0]);
    opal(p, 7, 12, 18, 8, 3);
    for (let x = 9; x < 25; x += 4) p.rect(x, 11, 1, 10, STEEL[1]);
  });
const ingots = (top: boolean): Pix =>
  (top ? full : furn)((p) => {
    p.rect(0, top ? 0 : 16, TILE, top ? 32 : 16, GOLD[0]);
    for (let y = top ? 0 : 16; y < 32; y += top ? 6 : 5) {
      const o = Math.floor(y / 5) & 1 ? 5 : 0;
      for (let x = -5; x < TILE; x += 11) {
        p.rect(x + o, y, 10, top ? 5 : 4, GOLD[4]);
        p.rect(x + o, y, 10, 1, GOLD[5]);
        p.rect(x + o + 9, y, 1, top ? 5 : 4, GOLD[2]);
        p.rect(x + o, y + (top ? 4 : 3), 10, 1, GOLD[2]);
        if (top) p.rect(x + o + 3, y + 2, 4, 1, GOLD[2]);
      }
    }
  });

// ---------------------------------------------------------------- Büros, Möbel des Schreibsaals

const office = (upper: boolean): Pix =>
  full((p) => {
    if (upper) {
      speckle(p, SEA, 4, 8701, 0.06);
      for (const x of [0, 16]) p.rect(x, 0, 1, TILE, GOLD[3]);
      p.rect(0, 8, TILE, 1, GOLD[4]);
      p.rect(0, 10, TILE, 1, GOLD[2]);
      return;
    }
    speckle(p, SEA, 4, 8702, 0.06, 0, 0, TILE, 11);
    p.rect(0, 11, TILE, 21, WALN[3]);
    for (const x of [1, 17]) {
      zebrano(p, 3, 8703 + x, x, 14, 14, 11);
      bevel(p, x, 14, 14, 11, WALN[1], WALN[5]);
    }
    bar(p, 0, 11, TILE, 2);
    p.rect(0, 27, TILE, 5, WALN[1]);
    floorLine(p);
  });
const officeFloor = full((p) => {
  speckle(p, SEA, 1, 8711, 0.14);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const u = (x + y) % 16,
      v = (x - y + 32) % 16;
    if (u === 0 || v === 0) p.set(x, y, SEA[2]);
    if ((u < 2 || u > 14) && (v < 2 || v > 14)) p.set(x, y, CORAL[3]);
  }
});
/** Schreibtisch der Stenotypistinnen: Nussbaum mit runden Ecken und drei Messingbändern */
const desk = furn((p) => {
  wood(p, WALN, 3, 8721, 0, 16, TILE, 16, false);
  p.rect(0, 16, TILE, 2, WALN[5]);
  for (const y of [20, 23, 26]) {
    p.rect(0, y, TILE, 1, GOLD[4]);
    p.rect(0, y + 1, TILE, 1, WALN[1]);
  }
  p.rect(0, 28, TILE, 3, WALN[0]);
});
const deskTop = (kind: number): Pix =>
  full((p) => {
    wood(p, WALN, 4, 8725 + kind, 0, 0, TILE, TILE, false);
    bevel(p, 0, 0, TILE, TILE, WALN[5], WALN[1]);
    if (kind === 0) {
      p.rect(5, 8, 20, 15, FELT[2]);
      bevel(p, 5, 8, 20, 15, FELT[4], FELT[0]);
      p.rect(9, 10, 9, 11, PAPER[4]);
      for (let k = 0; k < 4; k++) p.rect(10, 12 + k * 2, 7 - (k & 1) * 2, 1, PAPER[1]);
      p.line(20, 12, 23, 19, GOLD[5]);
    } else {
      for (let k = 0; k < 4; k++) {
        p.rect(4 + k, 5 + k, 10, 13, PAPER[k & 1 ? 2 : 4]);
        p.rect(4 + k, 17 + k, 10, 1, PAPER[0]);
      }
      p.rect(19, 6, 9, 7, CORAL[2]);
      p.rect(19, 6, 9, 1, CORAL[4]);
      p.disc(23, 22, 4, 4, NERO[2]);
      p.disc(23, 22, 2.4, 2.4, WALN[2]);
    }
  });
/** Insel der Aufsicht: Wurzelholz in Wülsten, unten eine Lichtkante */
const island = furn((p) => {
  burl(p, 3, 8731, 0, 16, TILE, 16);
  bar(p, 0, 16, TILE, 2);
  bar(p, 0, 21, TILE, 1);
  bar(p, 0, 25, TILE, 1);
  p.rect(0, 28, TILE, 2, OPAL[3]);
  p.rect(0, 30, TILE, 2, NERO[1]);
});
const islandTop = full((p) => {
  burl(p, 4, 8732);
  bevel(p, 0, 0, TILE, TILE, GOLD[5], GOLD[2]);
  p.rect(4, 6, 12, 9, PAPER[3]);
  for (let k = 0; k < 3; k++) p.rect(5, 8 + k * 2, 9, 1, SEA[2]);
  p.rect(20, 5, 8, 11, CORAL[2]);
  p.rect(21, 6, 6, 3, PAPER[4]);
  p.rect(8, 21, 16, 5, NERO[2]);
  for (let x = 9; x < 23; x += 3) p.rect(x, 22, 2, 2, PILOT[(x / 3) % 3 | 0]);
});
/** Der Rohrturm in ihrer Mitte: Messing- und Glasrohre, in manchen steckt gerade eine Büchse */
const tubes = (base: boolean): Pix =>
  full((p) => {
    p.rect(0, 0, TILE, TILE, WALN[0]);
    for (let k = 0; k < 4; k++) {
      const x = k * 8;
      const glass = k & 1;
      for (let i = 0; i < 7; i++) p.rect(x + i, 0, 1, TILE, glass ? pick(TEALG, [0.4, 1.4, 2.2, 1.6, 1.2, 0.8, 0.3][i]) : pick(GOLD, [1, 3, 5, 4, 3, 2, 1][i]));
      if (glass) p.rect(x + 1, 6 + k * 4, 5, 8, CORAL[3]);
      if (glass) p.rect(x + 1, 6 + k * 4, 5, 1, CORAL[5]);
    }
    for (const y of base ? [2, 14] : [14]) bar(p, 0, y, TILE, 3);
    if (!base) return;
    for (let k = 0; k < 2; k++) {
      p.disc(8 + k * 16, 24, 6, 5.4, GOLD[4]);
      p.disc(8 + k * 16, 24, 4.6, 4, INK);
      p.disc(8 + k * 16, 25, 3, 2.6, CORAL[2]);
    }
    floorLine(p);
  });
const rail = furn((p) => {
  p.rect(0, 16, TILE, 16, SEA[0]);
  p.rect(0, 16, TILE, 3, TRAV[5]);
  p.rect(0, 19, TILE, 1, TRAV[1]);
  for (let x = 0; x < TILE; x += 16) {
    for (let r = 8; r > 1; r -= 3) for (let a = 0; a <= 24; a++) p.set(x + 8 + Math.cos((a / 24) * Math.PI) * r, 28 - Math.sin((a / 24) * Math.PI) * r, GOLD[r === 8 ? 5 : 3]);
    p.rect(x, 20, 1, 9, GOLD[4]);
    p.rect(x + 8, 21, 1, 7, GOLD[4]);
  }
  p.rect(0, 28, TILE, 3, TRAV[4]);
  p.rect(0, 28, TILE, 1, TRAV[5]);
});
const railTop = full((p) => {
  trav(p, 4, 8741);
  bevel(p, 0, 0, TILE, TILE, TRAV[5], TRAV[2]);
  bevel(p, 6, 6, 20, 20, GOLD[4], GOLD[3]);
});
const planter = furn((p) => {
  marble(p, JADE, 3, 8745, [JADE[4], JADE[5], GOLD[4]], 1, 0, 16, TILE, 16);
  bar(p, 0, 16, TILE, 2);
  for (let x = 4; x < TILE; x += 12) for (let k = 0; k < 3; k++) p.rect(x + k * 2, 20 + k, 1, 8 - k * 2, GOLD[4]);
  p.rect(0, 29, TILE, 2, GOLD[2]);
});
const sofa = furn((p) => {
  p.rect(0, 16, TILE, 16, CORAL[1]);
  speckle(p, CORAL, 2, 8751, 0.1, 0, 16, TILE, 11);
  p.rect(0, 16, TILE, 2, CORAL[4]);
  for (const x of [0, 16]) p.rect(x, 18, 1, 9, CORAL[0]);
  bar(p, 0, 22, TILE, 1);
  p.rect(0, 27, TILE, 1, CORAL[0]);
  p.rect(0, 28, TILE, 3, CHROME[3]);
  p.rect(0, 28, TILE, 1, CHROME[6]);
});
const sofaTop = full((p) => {
  speckle(p, CORAL, 3, 8752, 0.08);
  bevel(p, 0, 0, 16, TILE, CORAL[4], CORAL[1]);
  bevel(p, 16, 0, 16, TILE, CORAL[4], CORAL[1]);
  for (const x of [8, 24]) for (const y of [8, 24]) p.set(x, y, CORAL[0]);
});
const table = furn((p) => {
  p.rect(0, 16, TILE, 3, NERO[3]);
  p.rect(0, 16, TILE, 1, CHROME[6]);
  p.rect(0, 19, TILE, 13, NERO[0]);
  for (const x of [5, 14, 23]) {
    p.rect(x, 19, 4, 12, CHROME[3]);
    p.rect(x, 19, 1, 12, CHROME[6]);
    p.rect(x + 3, 19, 1, 12, CHROME[1]);
  }
  p.rect(0, 28, TILE, 3, WALN[2]);
});
const tableTop = full((p) => {
  marble(p, NERO, 2, 8761, [GOLD[1], GOLD[2], GOLD[4]], 2);
  bevel(p, 0, 0, TILE, TILE, CHROME[6], CHROME[2]);
  p.disc(11, 13, 4, 4, CHROME[3]);
  p.disc(11, 13, 2.8, 2.8, NERO[0]);
  p.rect(17, 14, 10, 12, PAPER[3]);
  p.rect(18, 15, 8, 4, CORAL[3]);
  p.rect(18, 20, 8, 1, PAPER[1]);
  p.rect(18, 22, 6, 1, PAPER[1]);
});
const jamb = full((p) => {
  trav(p, 4, 8771);
  for (const x of [0, 10, 21]) bar(p, x, 0, 2, TILE);
});
const sill = furn((p) => {
  trav(p, 4, 8772, 0, 16, TILE, 16);
  bar(p, 0, 16, TILE, 2);
  bevel(p, 3, 20, 26, 8, TRAV[2], TRAV[5]);
  p.rect(0, 29, TILE, 2, VERDE[2]);
});
/** Schacht des Paternosters: hinter den Kabinen läuft die Kette */
const shaft = full((p) => {
  speckle(p, STEEL, 1, 8775, 0.12);
  for (const x of [7, 23]) {
    p.rect(x, 0, 2, TILE, STEEL[0]);
    for (let y = 0; y < TILE; y += 4) p.rect(x, y, 2, 2, STEEL[4]);
  }
  for (const y of [0, 16]) p.rect(0, y, TILE, 1, STEEL[2]);
});

// ---------------------------------------------------------------- Direktion

/** Zebrano, spiegelgleich gestürzt; band: oben ein goldener Streifen aus Dreiecken */
const zeb = (k: number): Pix =>
  full((p) => {
    zebrano(p, 3, 8801, 0, 0, 16, TILE);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < 16; x++) {
      const i = (y * TILE + x) * 4;
      p.set(31 - x, y, (p.d[i] << 16) | (p.d[i + 1] << 8) | p.d[i + 2]);
    }
    p.rect(0, 0, 1, TILE, GOLD[4]);
    p.rect(31, 0, 1, TILE, ZEBRA[0]);
    if (k === 0) {
      p.rect(0, 25, TILE, 7, NERO[1]);
      bar(p, 0, 24, TILE, 2);
      p.rect(0, 28, TILE, 1, GOLD[2]);
      floorLine(p);
    } else if (k === 2) {
      p.rect(0, 4, TILE, 14, NERO[1]);
      for (let x = 0; x < TILE; x += 8) for (let r = 0; r < 8; r++) p.rect(x + r / 2, 16 - r * 1.4, 8 - r, 1, GOLD[2 + (r >> 1)]);
      bar(p, 0, 17, TILE, 2);
      bar(p, 0, 3, TILE, 2);
    }
  });
/** Einlegearbeit: die Stadt vor der aufgehenden Sonne, über vier Felder. k = welches Feld */
const marquetry = (k: number): Pix =>
  full((p) => {
    const W4 = 128;
    for (let y = 0; y < TILE; y++) {
      for (let i = 0; i < TILE; i++) {
        const x = k * TILE + i;
        const dx = x - W4 / 2 + 0.5,
          dy = 30 - y;
        const d = Math.hypot(dx * 0.8, dy);
        const ray = Math.floor((Math.atan2(dy, dx) / Math.PI) * 26) & 1;
        p.set(i, y, d < 11 ? GOLD[5] : d < 13 ? GOLD[2] : ray ? pick(ZEBRA, 4 - d / 40) : pick(CORAL, 3 - d / 30));
      }
    }
    const rng = mulberry32(8811);
    for (let q = 0; q < 26; q++) {
      const x = Math.floor(rng() * W4),
        w = 4 + Math.floor(rng() * 6),
        c = Math.abs(x - W4 / 2) / 64;
      const h = Math.floor(8 + rng() * 12 * (1.1 - c * 0.5));
      const R = q % 3 ? WALN : NERO;
      p.rect(x - k * TILE, 30 - h, w, h, pick(R, q % 3 ? 2 : 2));
      p.rect(x - k * TILE, 30 - h, 1, h, pick(R, 4));
      for (let y = 33 - h; y < 28; y += 4) p.rect(x - k * TILE + 2, y, 1, 2, (q + y) % 3 ? GOLD[4] : GOLD[1]);
    }
    bar(p, 0, 0, TILE, 2);
    bar(p, 0, 29, TILE, 3);
  });
const plush = (alt: boolean): Pix =>
  full((p) => {
    speckle(p, alt ? CORAL : RUNR, alt ? 1 : 2, alt ? 8822 : 8821, 0.12);
    const R = alt ? CORAL : RUNR;
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const v = (y + Math.abs((x % 16) - 7.5)) % 16;
      if (v < 1) p.set(x, y, pick(R, alt ? 2 : 3));
      else if (v >= 8 && v < 9) p.set(x, y, pick(R, alt ? 3 : 4));
    }
  });
/** Spiegelboden der Direktion: schwarzes Glas in Messing, auf jeder zweiten Platte ein Fächer */
const lacquer = (alt: boolean): Pix =>
  full((p) => {
    marble(p, NERO, alt ? 2 : 1, alt ? 8826 : 8825, [NERO[3], NERO[4], GOLD[2]], 2);
    if (alt) for (const r of [28, 21, 14, 7]) for (let a = 0; a <= 60; a++) p.set((Math.cos((a / 120) * Math.PI) * r) % 32, 31 - Math.sin((a / 120) * Math.PI) * r, GOLD[r > 20 ? 4 : 3]);
    p.rect(0, 0, TILE, 1, GOLD[3]);
    p.rect(0, 0, 1, TILE, GOLD[3]);
  });
const conf = furn((p) => {
  burl(p, 4, 8831, 0, 16, TILE, 16);
  bar(p, 0, 16, TILE, 2);
  p.rect(0, 21, TILE, 11, NERO[0]);
  for (const x of [3, 12, 21]) {
    p.rect(x, 21, 7, 10, BURL[3]);
    p.rect(x, 21, 1, 10, BURL[5]);
    p.rect(x + 6, 21, 1, 10, BURL[1]);
  }
});
const confTop = (alt: boolean): Pix =>
  full((p) => {
    burl(p, 4, alt ? 8833 : 8832);
    for (let x = 0; x < TILE; x++) p.set(x, 0, BURL[2]);
    if (alt) {
      p.rect(6, 9, 11, 13, CORAL[1]);
      p.rect(7, 10, 9, 11, PAPER[4]);
      for (let k = 0; k < 4; k++) p.rect(8, 12 + k * 2, 7 - (k & 1) * 2, 1, PAPER[1]);
      p.disc(24, 12, 3, 3, CHROME[4]);
      p.disc(24, 12, 2, 2, CHROME[6]);
    }
  });
const exec = furn((p) => {
  zebrano(p, 3, 8841, 0, 16, TILE, 16, false);
  p.rect(0, 16, TILE, 3, IVORY[5]);
  p.rect(0, 18, TILE, 1, IVORY[2]);
  for (const x of [0, 14, 28]) bar(p, x, 19, 4, 10);
  p.rect(0, 29, TILE, 2, NERO[1]);
});
const execTop = full((p) => {
  p.rect(0, 0, TILE, TILE, IVORY[4]);
  burl(p, 4, 8842, 3, 3, 26, 26);
  bevel(p, 2, 2, 28, 28, GOLD[5], GOLD[2]);
  p.rect(7, 8, 17, 13, FELT[1]);
  p.rect(10, 9, 10, 11, PAPER[4]);
  p.rect(11, 11, 7, 1, SEA[1]);
  p.rect(11, 13, 8, 1, SEA[1]);
  p.rect(11, 16, 4, 1, CORAL[2]);
  p.line(21, 10, 26, 18, GOLD[5]);
});
/** Hausbar: Spiegel, davor Flaschen, von hinten beleuchtet */
const barFront = furnTall((p) => {
  opal(p, 0, 0, TILE, 18, 12);
  const rng = mulberry32(8851);
  for (const y of [8, 17]) {
    for (let x = 1; x < 31; x += 4) {
      const R = [FELT, CORAL, GOLD, OX, SEA][Math.floor(rng() * 5)];
      const h = 4 + Math.floor(rng() * 3);
      p.rect(x, y - h + 1, 3, h, pick(R, 3));
      p.rect(x, y - h + 1, 1, h, pick(R, 4));
      p.rect(x + 1, y - h - 1, 1, 2, pick(R, 2));
      p.rect(x, y - 1, 3, 1, PAPER[3]);
    }
    bar(p, 0, y + 1, TILE, 1);
  }
  zebrano(p, 2, 8852, 0, 19, TILE, 12);
  bar(p, 0, 19, TILE, 1);
  bevel(p, 2, 21, 28, 9, GOLD[3], ZEBRA[0]);
});
/** Kamin aus dunklem Marmor (zwei Felder breit): die Öffnung in der Mitte, darin die Glut */
const hearth = (right: boolean): Pix =>
  full((p) => {
    const X = (x: number): number => (right ? 31 - x : x);
    marble(p, VERDE, 2, 8861, [VERDE[4], VERDE[5], GOLD[4]], 2);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      if (y > 9 + (x < 16 ? 3 : 0) && x > 11) p.set(X(x), y, y > 26 ? emi(x % 3 ? '#b8400c' : '#ff9a34') : pick(NERO, y / 14));
    }
    for (let y = 10; y < 32; y++) {
      p.set(X(10), y, GOLD[4]);
      p.set(X(11), y, GOLD[2]);
    }
    for (let x = 10; x < 32; x++) p.set(X(x), x < 16 ? 12 : 9, GOLD[5]);
    p.rect(0, 0, TILE, 3, VERDE[4]);
    bar(p, 0, 3, TILE, 2);
    for (let k = 0; k < 3; k++) for (let y = 7; y < 28; y++) p.set(X(2 + k * 3), y, GOLD[3]);
    floorLine(p);
  });

// ---------------------------------------------------------------- Terrasse

const facade = (k: number): Pix =>
  full((p) => {
    trav(p, 2, 8901 + k);
    if (k === 0) {
      p.rect(0, 22, TILE, 10, VERDE[2]);
      bar(p, 0, 21, TILE, 2);
      floorLine(p);
    } else {
      for (let x = 2; x < TILE; x += 6) {
        p.rect(x, 0, 2, TILE, TRAV[4]);
        p.rect(x + 2, 0, 1, TILE, TRAV[0]);
      }
      if (k === 2) {
        fan(p, 16, 28, 15, 10, GOLD, [TRAV[1], TRAV[2], TRAV[3], TRAV[4], TRAV[5]]);
        bar(p, 0, 28, TILE, 3);
      }
    }
  });
const terrace = (alt: boolean): Pix =>
  full((p) => {
    marble(p, STONE, alt ? 3 : 2, alt ? 8912 : 8911, [STONE[1], STONE[4], STONE[5]], 1);
    bevel(p, 0, 0, TILE, TILE, STONE[4], STONE[0]);
    const rng = mulberry32(alt ? 8914 : 8913);
    for (let k = 0; k < 5; k++) p.disc(rng() * 32, rng() * 32, 2 + rng() * 4, 1 + rng() * 2, STONE[1]);
  });
const parapet = furn((p) => {
  trav(p, 2, 8921, 0, 16, TILE, 16);
  p.rect(0, 16, TILE, 3, TRAV[4]);
  p.rect(0, 19, TILE, 1, TRAV[0]);
  for (let x = 4; x < TILE; x += 8) for (let k = 0; k < 3; k++) p.rect(x + k, 22 + k, 5 - k * 2, 7 - k, TRAV[k + 2]);
});
/** Tief unten die Straße, wie man sie von hier oben sieht: Scheinwerfer, Laternen, Dächer */
const abyss = (street: boolean): Pix =>
  full((p) => {
    const rng = mulberry32(street ? 8932 : 8931);
    p.rect(0, 0, TILE, TILE, NAVY[0]);
    if (street) {
      p.rect(0, 6, TILE, 20, NERO[1]);
      for (let x = 0; x < TILE; x += 8) p.rect(x, 15, 4, 1, STONE[2]);
      for (let k = 0; k < 5; k++) {
        const x = Math.floor(rng() * 28);
        const up = k & 1;
        p.rect(x, up ? 10 : 20, 3, 2, NERO[4]);
        p.rect(up ? x + 3 : x - 1, up ? 10 : 20, 1, 2, emi('#ffe9b0'));
        p.rect(up ? x - 1 : x + 3, up ? 10 : 20, 1, 2, emi('#d8301c'));
      }
      for (const x of [4, 20]) p.disc(x, 5, 1.4, 1.4, GLOW[2]);
      return;
    }
    for (let y = 0; y < TILE; y += 16) for (let x = 0; x < TILE; x += 16) {
      p.rect(x + 1, y + 1, 14, 14, pick(STONE, 0.6 + rng()));
      bevel(p, x + 1, y + 1, 14, 14, STONE[2], NERO[0]);
      if (rng() < 0.6) p.rect(x + 4 + rng() * 5, y + 4 + rng() * 5, 3, 3, STONE[3]);
      if (rng() < 0.5) p.set(x + 3 + rng() * 9, y + 3 + rng() * 9, GLOW[1]);
    }
  });
/** Messingtafel mit dem Zeichen des Hauses */
const plaque = full((p) => {
  trav(p, 4, 8941);
  p.rect(0, 5, 32, 21, GOLD[2]);
  bevel(p, 0, 5, 32, 21, GOLD[5], GOLD[0]);
  fan(p, 16, 17, 9, 9, GOLD, [GOLD[0], GOLD[1], GOLD[1], GOLD[2], GOLD[2]]);
  p.rect(1, 17, 30, 8, GOLD[1]);
  write(p, 'ZENIT', 2, 18, GOLD[5]);
});

export function kontorTiles(list: Pix[]): void {
  list[T.E1_DADO] = dado(false);
  list[T.E1_DADO2] = dado(true);
  list[T.E1_TRAV] = plates(false);
  list[T.E1_TRAV_UP] = plates(true);
  list[T.E1_SCONCE] = sconce();
  list[T.E1_FRIEZE] = frieze;
  list[T.E1_CLERE] = clere(false);
  list[T.E1_CLERE_UP] = clere(true);
  list[T.E1_PIER] = pier;
  list[T.E1_CORNICE] = cornice;
  list[T.E1_ASHLAR] = ashlar(false);
  list[T.E1_ASHLAR_UP] = ashlar(true);
  list[T.E1_COL_BASE] = column('base');
  list[T.E1_COL] = column('shaft');
  list[T.E1_COL_RING] = column('ring');
  list[T.E1_COL_CAP] = column('cap');
  list[T.E1_PAD] = pad(false);
  list[T.E1_PAD_RIB] = pad(true);
  list[T.E1_PAD_EDGE] = padEdge;
  list[T.E1_TERR] = terr(false);
  list[T.E1_TERR2] = terr(true);
  list[T.E1_STAR] = star;
  list[T.E1_BORDER_Z] = border;
  list[T.E1_BORDER_X] = turned(border);
  list[T.E1_RUN] = runner(0);
  list[T.E1_RUN_L] = runner(-1);
  list[T.E1_RUN_R] = runner(1);
  list[T.E1_GALLERY] = gallery(false);
  list[T.E1_GALLERY2] = gallery(true);
  list[T.E1_TREAD] = tread;
  list[T.E1_STAIRFRONT] = stairfront;
  list[T.E1_LAY] = lay(0);
  list[T.E1_LAY2] = lay(1);
  list[T.E1_LAY3] = lay(2);
  list[T.E1_COFFER] = coffer(false);
  list[T.E1_COFFER_LAMP] = coffer(true);
  list[T.E1_PLASTER] = plaster(false);
  list[T.E1_PLASTER_LAMP] = plaster(true);
  list[T.E1_SKYLIGHT] = skylight(false);
  list[T.E1_SKYLIGHT_LIT] = skylight(true);
  list[T.E1_FILES] = files(8301);
  list[T.E1_FILES2] = files(8303);
  list[T.E1_FILES_HEAD] = files(8305, true);
  list[T.E1_LEDGERS] = ledgers;
  list[T.E1_CAB_TOP] = cabTop;
  list[T.E1_PARQUET] = parquet;
  list[T.E1_BOOKS] = bookcase(0);
  list[T.E1_BOOKS_UP] = bookcase(1);
  list[T.E1_BOOKS_TOP] = bookcase(2);
  list[T.E1_SMOKE] = smoke(false);
  list[T.E1_SMOKE_UP] = smoke(true);
  list[T.E1_SMOKE_FLOOR] = smokeFloor;
  list[T.E1_BATH] = bath(false);
  list[T.E1_BATH_UP] = bath(true);
  list[T.E1_BATH_FLOOR] = bathFloor;
  list[T.E1_STALL] = stall;
  list[T.E1_BASIN] = basin;
  list[T.E1_BASIN_TOP] = basinTop;
  list[T.E1_DRAFT] = draft(false);
  list[T.E1_DRAFT_UP] = draft(true);
  list[T.E1_LINO] = lino(false);
  list[T.E1_LINO2] = lino(true);
  list[T.E1_DRAFTER] = drafter;
  list[T.E1_DRAFTER_TOP] = drafterTop(false);
  list[T.E1_DRAFTER_TOP2] = drafterTop(true);
  list[T.E1_PLANS] = planChest;
  list[T.E1_MODEL] = model;
  list[T.E1_MODEL_TOP] = modelTop;
  list[T.E1_LAB] = lab(false);
  list[T.E1_LAB_UP] = lab(true);
  list[T.E1_PAUSER] = pauser;
  list[T.E1_PAUSER_TOP] = pauserTop;
  list[T.E1_ACOUSTIC] = acoustic(false);
  list[T.E1_ACOUSTIC_UP] = acoustic(true);
  list[T.E1_SWITCH] = switchboard(8511);
  list[T.E1_SWITCH2] = switchboard(8514);
  list[T.E1_SWITCH_HEAD] = switchHead;
  list[T.E1_CORK] = cork(false);
  list[T.E1_CORK2] = cork(true);
  list[T.E1_POST] = post(0);
  list[T.E1_POST_UP] = post(1);
  list[T.E1_POST_TOP] = post(2);
  list[T.E1_POST_FLOOR] = postFloor;
  list[T.E1_CONSOLE] = console_;
  list[T.E1_CONSOLE_TOP] = consoleTop;
  list[T.E1_SORT] = sorting(false);
  list[T.E1_SORT_TOP] = sortTop;
  list[T.E1_SACKS] = sacks;
  list[T.E1_SACKS_TOP] = sacksTop;
  list[T.E1_BANK] = bank(0);
  list[T.E1_BANK_UP] = bank(1);
  list[T.E1_BANK_FLOOR] = bankFloor(false);
  list[T.E1_BANK_FLOOR2] = bankFloor(true);
  list[T.E1_TELLER] = teller;
  list[T.E1_TELLER_TOP] = tellerTop;
  list[T.E1_BOXES] = boxes(8631);
  list[T.E1_BOXES2] = boxes(8632);
  list[T.E1_STEEL_FLOOR] = steelFloor;
  list[T.E1_STEEL_CEIL] = steelCeil(false);
  list[T.E1_STEEL_LAMP] = steelCeil(true);
  list[T.E1_INGOTS] = ingots(false);
  list[T.E1_INGOTS_TOP] = ingots(true);
  list[T.E1_OFFICE] = office(false);
  list[T.E1_OFFICE_UP] = office(true);
  list[T.E1_OFFICE_FLOOR] = officeFloor;
  list[T.E1_DESK] = desk;
  list[T.E1_DESK_TOP] = deskTop(0);
  list[T.E1_DESK_TOP2] = deskTop(1);
  list[T.E1_ISLAND] = island;
  list[T.E1_ISLAND_TOP] = islandTop;
  list[T.E1_TUBES] = tubes(false);
  list[T.E1_TUBES_BASE] = tubes(true);
  list[T.E1_RAIL] = rail;
  list[T.E1_RAIL_TOP] = railTop;
  list[T.E1_PLANTER] = planter;
  list[T.E1_SOFA] = sofa;
  list[T.E1_SOFA_TOP] = sofaTop;
  list[T.E1_TABLE] = table;
  list[T.E1_TABLE_TOP] = tableTop;
  list[T.E1_JAMB] = jamb;
  list[T.E1_SILL] = sill;
  list[T.E1_SHAFT] = shaft;
  list[T.E1_ZEB] = zeb(0);
  list[T.E1_ZEB_UP] = zeb(1);
  list[T.E1_ZEB_TOP] = zeb(2);
  for (let k = 0; k < 4; k++) list[T.E1_MARQ + k] = marquetry(k);
  list[T.E1_PLUSH] = plush(false);
  list[T.E1_PLUSH2] = plush(true);
  list[T.E1_LACQUER] = lacquer(false);
  list[T.E1_LACQUER2] = lacquer(true);
  list[T.E1_CONF] = conf;
  list[T.E1_CONF_TOP] = confTop(false);
  list[T.E1_CONF_TOP2] = confTop(true);
  list[T.E1_EXEC] = exec;
  list[T.E1_EXEC_TOP] = execTop;
  list[T.E1_BAR] = barFront;
  list[T.E1_HEARTH_L] = hearth(false);
  list[T.E1_HEARTH_R] = hearth(true);
  list[T.E1_FACADE] = facade(0);
  list[T.E1_FACADE_UP] = facade(1);
  list[T.E1_FACADE_TOP] = facade(2);
  list[T.E1_TERRACE] = terrace(false);
  list[T.E1_TERRACE2] = terrace(true);
  list[T.E1_PARAPET] = parapet;
  list[T.E1_ABYSS] = abyss(false);
  list[T.E1_ABYSS2] = abyss(true);
  list[T.E1_PLAQUE] = plaque;
}
