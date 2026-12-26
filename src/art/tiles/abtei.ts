// Kacheln des Klosterhofs, wie er heute ist: Pflaster nach dem Regen, Beete und Becken, Kreuzgang, Terrasse und die Kirche.
// Bruchstein, Runen, Säulen und Altar stehen in kloster.ts (die Nebelklamm benutzt sie auch).
//
// Drei Böden setzen sich aus je 16 Kacheln zusammen:
//   KH_WET0..15   Pfützen: jedes Bit eine Ecke, an der Wasser steht (1 = Nordwest, 2 = Nordost, 4 = Südwest, 8 = Südost)
//   KH_BED0..15   Beete, KH_POOL0..15 das Becken: jedes Bit eine Seite mit Randstein (1 = Nord, 2 = Ost, 4 = Süd, 8 = West)
// Welche Kachel wohin gehört, sagt die Karte (arenas/gruft.ts).
import { Pix, ramp, emi, hex, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { CYAN, DARK, MAGENTA, RUNES, STONE, VIOLET, WOOD, bricks, moss, tileNoise } from './common';
import { POLISHED, T, TILE, WET } from './ids';

/** Stein der Kirche: heller und wärmer als der des Hofs, damit sie sich vom Nachthimmel löst */
const ABBEY = ramp('#17131f', '#2b2539', '#433b57', '#5f5577', '#81769b', '#aca2c4');
/** Pflaster: das Blaugrau des alten Hofs */
const PAVE = ramp('#0f1119', '#1c212d', '#2d3544', '#414c5d', '#596678', '#79879d');
const WATER = ramp('#05060d', '#080b16', '#0c1120', '#131b30');
const SOIL = ramp('#0b0910', '#15111b', '#1f1927', '#2b2434', '#3a3145');
const TURF = ramp('#0e1a1c', '#152a2a', '#1f403c', '#2f5a4e', '#4a7c66');
const LEAF = ramp('#0d1f1e', '#143230', '#1e4d43', '#2e6e58', '#52987a');
const SLATE = ramp('#0a0b14', '#141725', '#1f2438', '#2d344e', '#404a69', '#5b6688');
const NERO = ramp('#07070f', '#0c0d1a', '#131528', '#1d203a', '#2e3358', '#4a5285');
const GOLD = ramp('#2a1a0c', '#553512', '#8a5c1e', '#c08a34', '#ecc56a');
const CLOTH = ramp('#22061c', '#3d0c30', '#5e1445', '#84205c', '#ad3a78');
const FLAME = ['#d9641c', '#ffa63c', '#fff0b8'].map((c) => emi(c));
const PANE = ['#5a2c9c', '#9a4be8', '#e0a8ff'].map((c) => emi(c));
const WARM = ['#8a3f14', '#d07a26', '#ffc25a', '#ffeaa8'].map((c) => emi(c));

/** Macht einen Texel zum Spiegel (siehe WET, POLISHED) */
const shine = (p: Pix, x: number, y: number, how: number): void => {
  const i = (y * TILE + x) * 4 + 3;
  if (p.d[i] === 255) p.d[i] = how;
};

/** Liegt der Punkt in einem Spitzbogen? Mitte cx, halbe Breite, Kämpferhöhe ys; darunter gerade Wände */
const inArch = (x: number, y: number, cx: number, half: number, ys: number): boolean =>
  y >= ys ? Math.abs(x - cx) <= half : Math.hypot(x - cx + half, y - ys) <= 2 * half && Math.hypot(x - cx - half, y - ys) <= 2 * half;

/** Malt einen Spitzbogen: Gewände (`edge`, von außen nach innen heller), dahinter `fill` */
function arch(p: Pix, cx: number, half: number, ys: number, bottom: number, edge: Col[], fill: (x: number, y: number) => Col): void {
  for (let y = 0; y < bottom; y++) {
    for (let x = 0; x < TILE; x++) {
      const X = x + 0.5,
        Y = y + 0.5;
      if (!inArch(X, Y, cx, half, ys)) continue;
      let c: Col | null = null;
      for (let k = 0; k < edge.length; k++) {
        if (!inArch(X, Y, cx, half - k - 1, ys)) {
          c = edge[k];
          break;
        }
      }
      p.set(x, y, c ?? fill(x, y));
    }
  }
}

// ---------------------------------------------------------------- Böden

/** Pflaster aus großen Platten: [x, y, Breite, Höhe] je Platte; an den Kachelrändern läuft immer eine Fuge */
const LAYOUTS: [number, number, number, number][][] = [
  [[0, 0, 32, 32]],
  [[0, 0, 19, 14], [19, 0, 13, 14], [0, 14, 12, 18], [12, 14, 20, 18]],
  [[0, 0, 16, 32], [16, 0, 16, 15], [16, 15, 16, 17]],
  [[0, 0, 32, 13], [0, 13, 15, 19], [15, 13, 17, 19]],
  [[0, 0, 13, 17], [13, 0, 19, 17], [0, 17, 21, 15], [21, 17, 11, 15]],
];

function slabs(seed: number, layout: number, R: Col[] = PAVE, base = 2, weeds = 0, cracks = 2): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(TILE, TILE);
  const worn = tileNoise(seed + 7, 4, 4);
  for (const [x0, y0, w, h] of LAYOUTS[layout]) {
    const tone = base + (rng() < 0.35 ? 1 : 0);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let i = tone + (worn((x0 + x) / TILE, (y0 + y) / TILE) > 0.62 ? 1 : 0);
        if (x === w - 1 || y === h - 1) i = 0;
        else if (x === 0 || y === 0) i++;
        else if (x === w - 2 || y === h - 2) i--;
        else if (rng() < 0.1) i += rng() < 0.6 ? -1 : 1;
        // ausgebrochene Ecken
        if ((x < 2 || x > w - 4) && (y < 2 || y > h - 4) && rng() < 0.4) i = 0;
        p.set(x0 + x, y0 + y, R[clamp(i, 0, R.length - 1)]);
      }
    }
  }
  for (let c = 0; c < cracks; c++) {
    let x = 4 + rng() * 24,
      y = 4 + rng() * 24;
    const a = rng() * 6.28;
    for (let i = 0; i < 6 + rng() * 8; i++) {
      p.set(x, y, R[0]);
      p.set(x + 1, y + 1, R[clamp(base + 1, 0, R.length - 1)]);
      x += Math.cos(a) + (rng() - 0.5);
      y += Math.sin(a) + (rng() - 0.5);
      if (x < 1 || y < 1 || x > 30 || y > 30) break;
    }
  }
  // Moos und Halme in den Fugen
  for (let k = 0; k < weeds; k++) {
    const x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * TILE);
    if (p.d[(y * TILE + x) * 4] !== ((R[0] >> 16) & 255)) continue;
    p.set(x, y, TURF[2 + Math.floor(rng() * 3)]);
    if (rng() < 0.5) p.set(x, y - 1, TURF[2 + Math.floor(rng() * 2)]);
  }
  return p;
}

const mul = (p: Pix, x: number, y: number, r: number, g: number, b: number): Col => {
  const i = (y * TILE + x) * 4;
  return (Math.round(p.d[i] * r) << 16) | (Math.round(p.d[i + 1] * g) << 8) | Math.round(p.d[i + 2] * b);
};

/** Eine Pfütze auf dem Pflaster: Wasser steht um die Ecken der Kachel, die in `bits` genannt sind. */
function puddle(bits: number): Pix {
  const p = slabs(911 + (bits % 3), 1 + (bits % 4), PAVE, 2, 0, 1);
  // der Saum folgt einem Rauschen, das über die Kachelgrenzen hinweg passt – so schließen benachbarte Kacheln nahtlos an
  const rim = tileNoise(921, 5, 5),
    fine = tileNoise(922, 11, 11);
  const c = [bits & 1, (bits >> 1) & 1, (bits >> 2) & 1, (bits >> 3) & 1];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const w = (c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[2] * (1 - u) + c[3] * u) * v + (rim(u, v) - 0.5) * 0.62 + (fine(u, v) - 0.5) * 0.16;
      if (bits === 0 || w < 0.36) continue;
      if (w < 0.5 && bits !== 15) p.set(x, y, mul(p, x, y, 0.6, 0.62, 0.7));
      else {
        // die Steine schimmern durch, je tiefer das Wasser, desto weniger
        const deep = clamp((w - 0.5) * 2.4, 0, 1);
        const m = 0.44 - 0.24 * deep;
        p.set(x, y, w < 0.55 && bits !== 15 ? PAVE[3] : mul(p, x, y, m * 0.8, m * 0.95, m * 1.25));
        shine(p, x, y, WET);
      }
    }
  }
  return p;
}

/** Grabhügelerde mit totem Gras; `kind` = wie viel Gras noch steht, dazu verwehte Blütenblätter */
function turf(seed: number, kind: number): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(TILE, TILE);
  const n = tileNoise(931, 4, 4),
    m = tileNoise(932, 9, 9);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const g = n(u, v) * 0.6 + m(u, v) * 0.4 + kind * 0.09;
      const R = g > 0.5 ? TURF : SOIL;
      let i = 1 + Math.floor(m(v, u) * 2.6);
      if (rng() < 0.16) i++;
      p.set(x, y, R[clamp(i, 0, 4)]);
    }
  }
  // Halme: kurze helle Striche mit dunklem Fuß
  for (let k = 0; k < 10 + kind * 9; k++) {
    const x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * TILE);
    p.set(x, y, TURF[1]);
    p.set(x, (y + TILE - 1) % TILE, TURF[3]);
    p.set((x + (rng() < 0.5 ? 1 : TILE - 1)) % TILE, (y + TILE - 2) % TILE, TURF[rng() < 0.3 ? 4 : 3]);
  }
  for (let k = 0; k < 3; k++) p.set(rng() * TILE, rng() * TILE, rng() < 0.5 ? CLOTH[4] : CLOTH[3]);
  return p;
}

/** Randstein an den Seiten, die `sides` nennt (1 = Nord, 2 = Ost, 4 = Süd, 8 = West) */
function kerb(p: Pix, sides: number, w: number, R: Col[], seed: number): Pix {
  const rng = mulberry32(seed);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = [sides & 1 ? y : 99, sides & 2 ? TILE - 1 - x : 99, sides & 4 ? TILE - 1 - y : 99, sides & 8 ? x : 99];
      const k = Math.min(...d);
      if (k > w) continue;
      const along = d[0] === k || d[2] === k ? x : y;
      let i: number;
      if (k === w) i = 0;
      else if (k === 0) i = 1;
      else if (along % 16 === 15) i = 0;
      else i = (d[0] === k || d[3] === k ? 3 : 2) + (k === 1 ? 1 : 0) + (rng() < 0.14 ? (rng() < 0.5 ? -1 : 1) : 0);
      p.set(x, y, R[clamp(i, 0, R.length - 1)]);
    }
  }
  return p;
}

/** Das Spiegelbecken: handbreit klares Wasser über einem Mosaik, ringsum Randstein */
function pool(sides: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(941);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const tess = x % 4 === 3 || y % 4 === 3;
      const cx = x >> 2,
        cy = y >> 2;
      let c: Col = WATER[tess ? 0 : 1 + ((cx * 3 + cy * 5) % 3 === 0 ? 1 : 0)];
      // im Mosaik ein Kranz aus türkisen Steinchen
      const d = Math.abs(cx - 3.5) + Math.abs(cy - 3.5);
      if (!tess && d === 3) c = hex('#0f3a45');
      else if (!tess && d === 1) c = hex('#2a1748');
      if (!tess && rng() < 0.02) c = WATER[3];
      p.set(x, y, c);
      shine(p, x, y, WET);
    }
  }
  return kerb(p, sides, 6, ABBEY, 942 + sides);
}

/** Marmor der Kirche: poliert – in ihm stehen die Fenster noch einmal */
function marble(seed: number, dark: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const w = tileNoise(seed, 3, 3),
    v1 = tileNoise(seed + 1, 5, 5);
  const R = dark ? NERO : ramp('#17162a', '#252440', '#353457', '#494872', '#64648f', '#8d8fb6');
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const n = v1(u + w(u, v) * 0.3, v + w(v, u) * 0.3);
      const vein = Math.abs(n - 0.5) < 0.028;
      let i = 1 + (n > 0.62 ? 1 : 0);
      if (vein) i = dark ? 4 : 5;
      if (x === 0 || y === 0) i = 3;
      if (x === 31 || y === 31) i = 0;
      p.set(x, y, R[i]);
    }
  }
  if (!dark) {
    // eingelegtes Vierpassmuster aus Messing
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const d = Math.abs(x - 15.5) + Math.abs(y - 15.5);
        if (d > 9.5 && d < 11.2) p.set(x, y, GOLD[2]);
        if (d < 2.6) p.set(x, y, GOLD[3]);
      }
    }
  }
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) shine(p, x, y, POLISHED);
  return p;
}

/** Läufer im Mittelgang; side: -1 = linker Rand, 1 = rechter Rand */
function rug(side: number): Pix {
  const rng = mulberry32(951);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const e = side < 0 ? x : side > 0 ? TILE - 1 - x : 99;
      let c: Col = CLOTH[clamp(1 + ((x + y) & 1) + (rng() < 0.12 ? -1 : 0), 0, 4)];
      // Rautenmuster
      const d = Math.abs(((x + (side === 0 ? 0 : 16)) % 32) - 15.5) + Math.abs((y % 32) - 15.5);
      if (e === 99 && d > 12.5 && d < 15) c = CLOTH[4];
      if (e === 99 && d < 4) c = d < 2 ? GOLD[4] : CLOTH[4];
      if (e === 0 || e === 6) c = CLOTH[0];
      else if (e === 2 || e === 4) c = GOLD[2 + ((y >> 1) & 1)];
      else if (e === 3) c = y % 6 < 3 ? GOLD[4] : CLOTH[3];
      p.set(x, y, c);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Mauern des Hofs

/** Efeu, der sich über Mauerwerk legt: `dense` 0..1, von unten (`up`) oder von oben gewachsen */
function ivy(p: Pix, seed: number, dense: number, up = false): Pix {
  const rng = mulberry32(seed);
  for (let k = 0; k < 9; k++) {
    let x = rng() * TILE;
    const len = TILE * (0.35 + rng() * 0.65) * (0.6 + dense * 0.5);
    for (let i = 0; i < len; i++) {
      const y = up ? TILE - 1 - i : i;
      x += (rng() - 0.5) * 1.6;
      const X = ((Math.floor(x) % TILE) + TILE) % TILE;
      p.set(X, y, LEAF[1]);
      if (rng() < dense * (1 - (i / len) * 0.5)) {
        const s = rng() < 0.5 ? 1 : -1;
        p.set((X + s + TILE) % TILE, y, LEAF[3]);
        p.set((X + s + TILE) % TILE, y + 1, LEAF[2]);
        p.set((X + s * 2 + TILE) % TILE, y, LEAF[rng() < 0.25 ? 4 : 2]);
        p.set(X, y + 1, LEAF[0]);
      }
    }
  }
  return p;
}

/** Nische im Bruchstein: ein Totenschädel, davor zwei brennende Kerzen */
function niche(): Pix {
  const p = bricks(961, STONE, 16, 8, 0.1, 1);
  arch(p, 16, 9, 14, 26, [STONE[5], STONE[1]], (x, y) => (y > 22 ? DARK[1] : (x + y) % 5 === 0 ? DARK[1] : DARK[0]));
  for (let x = 6; x < 26; x++) {
    p.set(x, 26, STONE[5]);
    p.set(x, 27, STONE[3]);
    p.set(x, 28, STONE[0]);
  }
  const BONE = ramp('#3b3528', '#746a52', '#b0a482', '#e2d9ba');
  p.ball(16, 19, 4, 3.8, BONE, 0.4);
  p.rect(14, 22, 5, 3, BONE[2]);
  p.rect(14, 24, 5, 1, BONE[1]);
  for (const x of [14, 17]) p.rect(x, 19, 2, 2, hex('#0a0810'));
  p.set(16, 21, hex('#0a0810'));
  for (const [x, h] of [
    [10, 4],
    [21, 6],
  ]) {
    p.rect(x, 26 - h, 2, h, hex('#cbbf9a'));
    p.set(x + 1, 25, hex('#8d8266'));
    p.set(x, 25 - h, FLAME[1]);
    p.set(x + 1, 25 - h, FLAME[1]);
    p.set(x, 24 - h, FLAME[2]);
    p.set(x + 1, 24 - h, FLAME[0]);
    p.set(x, 23 - h, FLAME[0]);
  }
  return p;
}

/** Zwillingsfenster unter Spitzbögen; lit: 0 = blind, 1 = Kerzenschein, 2 = violettes Licht */
function twin(seed: number, R: Col[], lit: number, base = 26): Pix {
  const p = bricks(seed, R, 16, 8, 0.08, 1);
  const rng = mulberry32(seed + 1);
  const G = lit === 2 ? PANE : WARM;
  for (const cx of [9, 23]) {
    arch(p, cx, 6, 12, base, [R[5], R[1]], (x, y) => {
      if (lit === 0) return y < 12 ? DARK[0] : (x * 3 + y) % 7 === 0 ? DARK[1] : DARK[0];
      // Bleiruten, und nach unten hin wird es heller: das Licht steht im Zimmer
      if (x === cx || (y - 4) % 7 === 0) return R[0];
      const k = (y / base) * (G.length - 0.6) + (rng() - 0.5) * 0.7;
      return G[clamp(Math.floor(k), 0, G.length - 1)];
    });
  }
  for (let x = 1; x < 31; x++) {
    p.set(x, base, R[5]);
    p.set(x, base + 1, R[3]);
    p.set(x, base + 2, R[0]);
  }
  return p;
}

/** Traufe: Schieferdach über einem Konsolenfries (sichtbar ist nur die untere Hälfte der Kachel) */
function eave(): Pix {
  const rng = mulberry32(971);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const row = y >> 2,
        k = (x + (row & 1 ? 3 : 0)) % 6;
      let i = 2 + ((((x + (row & 1 ? 3 : 0)) / 6) | 0) * 7 + row * 3) % 2 + (y % 4 === 0 ? 1 : 0);
      if (y % 4 === 3) i = 0;
      else if (k === 5) i = 1;
      if (rng() < 0.08) i--;
      p.set(x, y, SLATE[clamp(i, 0, 5)]);
    }
  }
  for (let x = 0; x < TILE; x++) {
    p.set(x, 23, SLATE[5]);
    p.set(x, 24, SLATE[3]);
    p.set(x, 25, STONE[0]);
    const c = x % 8;
    for (let y = 26; y < 31; y++) p.set(x, y, c > 1 && c < 6 && y < 31 - (c === 2 || c === 5 ? 2 : 0) ? STONE[y === 26 ? 4 : 3] : STONE[1]);
    p.set(x, 31, STONE[0]);
  }
  return p;
}

// ---------------------------------------------------------------- Terrasse

function retain(): Pix {
  const p = bricks(981, ABBEY, 16, 8, 0.1, 2);
  // flache Blendnische mit einem eingemeißelten Kreuz
  arch(p, 16, 10, 15, 28, [ABBEY[5], ABBEY[2], ABBEY[0]], (x, y) => ABBEY[(x + y * 3) % 11 === 0 ? 2 : 1]);
  p.rect(15, 11, 2, 14, ABBEY[0]);
  p.rect(12, 15, 8, 2, ABBEY[0]);
  p.rect(14, 11, 1, 14, ABBEY[3]);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, ABBEY[5]);
    p.set(x, 1, ABBEY[4]);
    p.set(x, 2, ABBEY[1]);
    p.set(x, 29, ABBEY[4]);
    p.set(x, 30, ABBEY[2]);
    p.set(x, 31, ABBEY[0]);
  }
  moss(p, 982, 20);
  return p;
}

/** Brüstung mit durchbrochenen Vierpässen (untere Hälfte der Kachel) */
function balustrade(): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, ABBEY[3 - ((x * 5 + y * 3) % 13 === 0 ? 1 : 0)]);
  for (const cx of [8, 24]) {
    for (const [dx, dy] of [
      [-2.4, 0],
      [2.4, 0],
      [0, -2.2],
      [0, 2.2],
    ]) {
      p.disc(cx + dx, 23.5 + dy, 3.1, 2.7, ABBEY[5]);
    }
    for (const [dx, dy] of [
      [-2.4, 0],
      [2.4, 0],
      [0, -2],
      [0, 2],
    ]) {
      p.disc(cx + dx, 23.5 + dy, 2.2, 1.9, hex('#0a0812'));
    }
  }
  for (let x = 0; x < TILE; x++) {
    p.set(x, 16, ABBEY[5]);
    p.set(x, 17, ABBEY[4]);
    p.set(x, 18, ABBEY[1]);
    p.set(x, 29, ABBEY[4]);
    p.set(x, 30, ABBEY[2]);
    p.set(x, 31, ABBEY[0]);
    if (x % 16 === 0) for (let y = 19; y < 29; y++) p.set(x, y, ABBEY[1]);
    if (x % 16 === 1) for (let y = 19; y < 29; y++) p.set(x, y, ABBEY[4]);
  }
  return p;
}

/** Sockel für Standbilder (untere Hälfte): eine Platte mit einer glimmenden Rune */
function plinth(): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 16; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let i = 3 - ((x * 7 + y * 5) % 17 === 0 ? 1 : 0);
      if (y === 16) i = 5;
      else if (y === 17) i = 4;
      else if (y === 18 || y === 31) i = 0;
      else if (y === 29) i = 4;
      else if (y === 30) i = 2;
      else if (x < 2 || x > 29) i = 2;
      p.set(x, y, ABBEY[i]);
    }
  }
  p.rect(11, 19, 10, 10, ABBEY[1]);
  p.stamp(12, 20, RUNES[2].slice(1), { X: MAGENTA });
  return p;
}

function tread(): Pix {
  const rng = mulberry32(991);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const e = y % 8;
      // in der Mitte sind die Stufen ausgetreten
      let i = 3 + (rng() < 0.1 ? 1 : 0) - (rng() < 0.12 ? 1 : 0);
      if (e === 0) i = 1;
      if (e === 7) i = 5;
      p.set(x, y, ABBEY[clamp(i, 0, 5)]);
    }
  }
  return p;
}

function riser(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(992);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const e = y % 4;
      p.set(x, y, ABBEY[e === 0 ? 4 : e === 3 ? 0 : x % 16 === 15 ? 0 : 2 - (rng() < 0.12 ? 1 : 0)]);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Kirche

/** Lisene: ein flacher Pfeiler an den Kanten von Türmen und Giebel */
function lisene(): Pix {
  const p = bricks(1001, ABBEY, 16, 16, 0.07, 1);
  for (const x0 of [3, 21]) {
    for (let y = 0; y < TILE; y++) {
      const s = y % 16 === 15 ? -1 : 0;
      [4, 5, 4, 3, 3, 2, 1, 0].forEach((i, k) => p.set(x0 + k, y, ABBEY[clamp(i + s, 0, 5)]));
    }
  }
  return p;
}

/** Rundbogenfries: der obere Abschluss von Türmen und Giebelstufen, darüber eine Zinnenplatte mit Neonrauten */
function frieze(): Pix {
  const p = bricks(1002, ABBEY, 16, 16, 0.07, 0);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 0, ABBEY[5]);
    p.set(x, 1, ABBEY[5]);
    p.set(x, 2, ABBEY[3]);
    p.set(x, 3, ABBEY[0]);
    for (let y = 4; y < 11; y++) p.set(x, y, ABBEY[2]);
    p.set(x, 11, ABBEY[4]);
    p.set(x, 12, ABBEY[1]);
  }
  for (let k = 0; k < 4; k++) {
    const cx = 4 + k * 8;
    const c = k & 1 ? CYAN : MAGENTA;
    p.rect(cx - 1, 6, 2, 3, c);
    p.rect(cx - 2, 7, 4, 1, c);
    // die kleinen Bögen hängen unter dem Gesims
    for (let y = 13; y < 22; y++) {
      for (let x = cx - 4; x < cx + 4; x++) {
        const X = x + 0.5 - cx,
          Y = y + 0.5 - 18;
        const r = Math.hypot(X, Math.min(0, Y));
        if (r < 2.8) p.set(x, y, ABBEY[0]);
        else if (y < 21) p.set(x, y, ABBEY[r < 3.5 ? 5 : 3]);
      }
    }
    p.rect(cx - 4, 19, 1, 3, ABBEY[4]);
  }
  return p;
}

/** Schmales Turmfenster, hinter dem etwas brennt */
function slit(): Pix {
  const p = bricks(1003, ABBEY, 16, 16, 0.07, 1);
  arch(p, 16, 5, 11, 30, [ABBEY[5], ABBEY[1]], (x, y) => PANE[clamp(Math.floor(y / 11 + ((x + y) % 3 === 0 ? 0.5 : 0)), 0, 2)]);
  for (let x = 9; x < 23; x++) p.set(x, 30, ABBEY[5]);
  return p;
}

/** Wand des Kirchenschiffs: 0 = Sockel mit Blendarkaden, 1 = Quader mit Diensten, 2 = Fries unter dem Gewölbe */
function nave(kind: number): Pix {
  const R = ramp('#100e1a', '#1e1b2e', '#302b45', '#454060', '#625c82', '#8f88b0');
  const p = bricks(1010 + kind, R, 32, 16, 0.07, 1);
  if (kind === 0) {
    for (const cx of [8, 24]) arch(p, cx, 6.5, 14, 28, [R[5], R[3], R[0]], (x, y) => R[(x + y) % 6 === 0 ? 2 : 1]);
    for (let x = 0; x < TILE; x++) {
      p.set(x, 0, GOLD[3]);
      p.set(x, 1, GOLD[1]);
      p.set(x, 28, R[5]);
      p.set(x, 29, R[3]);
      p.set(x, 30, R[2]);
      p.set(x, 31, R[0]);
    }
  } else if (kind === 1) {
    for (let y = 0; y < TILE; y++) [5, 4, 3, 1].forEach((i, k) => p.set(k, y, R[i]));
  } else {
    for (let x = 0; x < TILE; x++) {
      for (let y = 16; y < TILE; y++) p.set(x, y, R[y === 16 || y === 31 ? 0 : y === 17 || y === 28 ? 5 : y === 29 ? 3 : 2]);
      const d = Math.abs((x % 16) - 7.5);
      for (let y = 19; y < 27; y++) if (d + Math.abs(y - 22.5) < 3.6) p.set(x, y, d + Math.abs(y - 22.5) < 1.6 ? VIOLET : GOLD[3]);
    }
  }
  return p;
}

/** Bündelpfeiler des Schiffs: 0 = Fuß, 1 = Schaft, 2 = Kapitell (untere Hälfte) */
function cluster(part: number): Pix {
  const R = ramp('#15121f', '#282339', '#3f3854', '#5a5274', '#7d7499', '#aaa0c4');
  const p = new Pix(TILE, TILE);
  const prof = [0, 2, 3, 4, 3, 1, 1, 3, 4, 5, 5, 4, 3, 1, 0, 0];
  const rng = mulberry32(1020 + part);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, R[clamp(prof[x % 16] - (rng() < 0.05 ? 1 : 0), 0, 5)]);
  const ring = (y: number, h: number, gold = false): void => {
    for (let x = 0; x < TILE; x++) {
      for (let j = 0; j < h; j++) p.set(x, y + j, j === 0 ? (gold ? GOLD[4] : R[5]) : j === h - 1 ? R[0] : gold ? GOLD[2 + ((x >> 1) & 1)] : R[3 + ((x >> 2) & 1)]);
    }
  };
  if (part === 0) {
    ring(20, 3);
    ring(23, 4);
    ring(27, 5);
  } else if (part === 2) {
    ring(16, 4, true);
    // Blattkranz
    for (let x = 0; x < TILE; x++) {
      const k = x % 8;
      for (let y = 20; y < 28; y++) p.set(x, y, Math.abs(k - 3.5) < 3.8 - (y - 20) * 0.42 ? R[k < 3 ? 5 : k < 5 ? 4 : 3] : R[0]);
    }
    ring(28, 4, true);
  } else ring(14, 3, true);
  return p;
}

/** Sternengewölbe: nachtblau, Rippen und goldene Sterne */
function starVault(): Pix {
  const p = new Pix(TILE, TILE);
  const N = ramp('#060714', '#0a0c20', '#0f132e', '#171d42');
  const rng = mulberry32(1031);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, N[1 + (rng() < 0.3 ? 1 : 0)]);
  for (let i = 0; i < TILE; i++) {
    for (const x of [i, TILE - 1 - i]) {
      p.set(x, i, GOLD[2]);
      p.set(x + 1, i, GOLD[1]);
      p.set(x - 1, i, N[0]);
    }
  }
  p.disc(16, 16, 3.2, 3.2, GOLD[1]);
  p.disc(16, 16, 2.2, 2.2, GOLD[3]);
  p.rect(15, 15, 2, 2, emi('#ffe9a8'));
  for (const [x, y] of [
    [16, 5],
    [5, 15],
    [26, 17],
    [15, 27],
  ]) {
    p.set(x, y, emi('#ffe08a'));
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      p.set(x + dx, y + dy, emi('#8a6a34'));
    }
  }
  return p;
}

/** Kirchenbank von der Seite (untere Hälfte) und von oben */
function pew(top: boolean): Pix {
  const rng = mulberry32(top ? 1042 : 1041);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let i = 2 + (rng() < 0.15 ? 1 : 0) - (rng() < 0.12 ? 1 : 0);
      if (top) {
        // Lehne im Norden, davor die Sitzfläche
        if (y < 5) i = y === 0 ? 5 : y === 4 ? 0 : 4;
        else if (y > 28) i = y === 31 ? 0 : 4;
        else if (y % 8 === 7) i = 1;
      } else {
        if (y === 16) i = 5;
        else if (y === 17) i = 4;
        else if (y === 18) i = 0;
        else if (x % 16 < 2 || x % 16 > 13) i = 3;
        else if (y > 20 && y < 29) i = (x % 16 === 7 || y === 24) && y < 28 ? 4 : 1;
        if (y === 31) i = 0;
      }
      p.set(x, y, WOOD[clamp(i, 0, 5)]);
    }
  }
  return p;
}

/** Hochaltar (untere Hälfte): goldgefasst, mit leuchtenden Runen; top: seine Platte mit dem Altartuch */
function shrine(top: boolean): Pix {
  const p = bricks(1051, ABBEY, 32, 16, 0.06, 0);
  if (top) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const c: Col = y > 5 && y < 26 ? CLOTH[(x + y) % 4 === 0 ? 3 : 2] : ABBEY[4];
        p.set(x, y, y === 5 || y === 26 ? GOLD[3] : c);
      }
    }
    return p;
  }
  for (let x = 0; x < TILE; x++) {
    p.set(x, 16, GOLD[4]);
    p.set(x, 17, GOLD[2]);
    p.set(x, 18, ABBEY[0]);
    p.set(x, 30, GOLD[2]);
    p.set(x, 31, ABBEY[0]);
  }
  for (const x0 of [4, 20]) {
    p.rect(x0, 19, 9, 11, ABBEY[1]);
    p.stamp(x0 + 1, 20, RUNES[(x0 >> 4) & 1], { X: CYAN });
  }
  return p;
}

/** Tumba auf dem Friedhof (untere Hälfte) – und ihre Deckplatte mit der liegenden Figur, zwei Kacheln lang (part 0 = Haupt) */
function tomb(): Pix {
  const p = bricks(1061, STONE, 16, 16, 0.08, 1);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 16, STONE[5]);
    p.set(x, 17, STONE[4]);
    p.set(x, 18, STONE[0]);
    p.set(x, 30, STONE[4]);
    p.set(x, 31, STONE[0]);
  }
  for (const cx of [5.5, 16, 26.5]) {
    for (let y = 19; y < 30; y++) for (let x = Math.floor(cx - 4); x < cx + 4; x++) if (inArch(x + 0.5, y + 0.5, cx, 3.6, 23.5)) p.set(x, y, inArch(x + 0.5, y + 0.5, cx, 2.6, 23.5) ? DARK[0] : STONE[4]);
    p.set(cx - 0.5, 26, emi('#3dffa6'));
  }
  moss(p, 1062, 12);
  return p;
}
function effigy(part: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(1063 + part);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const e = Math.min(x, TILE - 1 - x, part === 0 ? y : TILE - 1 - y);
      p.set(x, y, STONE[e === 0 ? 5 : e === 1 ? 3 : e === 2 ? 0 : 2 + (rng() < 0.12 ? -1 : 0)]);
    }
  }
  const B = STONE.slice(1);
  if (part === 0) {
    // Kissen, Haupt, Schultern, gefaltete Hände
    p.rect(9, 5, 14, 8, STONE[4]);
    p.rect(9, 12, 14, 1, STONE[1]);
    p.ball(16, 10, 4.2, 4.6, B, 0.3);
    p.set(14, 10, STONE[0]);
    p.set(17, 10, STONE[0]);
    p.ball(16, 24, 8, 10, B, 0.4);
    p.capsule(9, 21, 15, 27, 2, 1.6, B);
    p.capsule(23, 21, 17, 27, 2, 1.6, B);
    p.rect(15, 23, 3, 6, STONE[5]);
  } else {
    // das Gewand fällt in Falten bis zu den Füßen
    for (let y = 0; y < 25; y++) {
      const half = 7.5 - y * 0.06;
      for (let x = Math.ceil(16 - half); x < 16 + half; x++) p.set(x, y, STONE[clamp(4 - Math.abs((x % 5) - 2), 1, 5)]);
    }
    p.ball(13, 26, 3, 2.6, B);
    p.ball(19, 26, 3, 2.6, B);
  }
  return p;
}

export function abteiTiles(list: Pix[]): void {
  for (let k = 0; k < 5; k++) list[T.KH_PAVE0 + k] = slabs(901 + k, k, PAVE, 2, 60, k === 0 ? 3 : 1);
  for (let k = 0; k < 16; k++) {
    list[T.KH_WET0 + k] = puddle(k);
    list[T.KH_BED0 + k] = kerb(turf(931 + (k % 3), 1), k, 5, STONE, 951 + k);
    list[T.KH_POOL0 + k] = pool(k);
  }
  list[T.KH_TURF] = turf(934, 0);
  list[T.KH_TURF2] = turf(935, 1);
  list[T.KH_TURF3] = turf(936, 2);
  list[T.KH_MARBLE] = marble(945, true);
  list[T.KH_MARBLE2] = marble(947, false);
  list[T.KH_RUG_L] = rug(-1);
  list[T.KH_RUG] = rug(0);
  list[T.KH_RUG_R] = rug(1);
  list[T.KH_DAIS] = slabs(955, 0, ABBEY, 3, 0, 0);
  list[T.KH_TERR] = slabs(956, 2, ABBEY, 2, 20, 1);
  list[T.KH_TERR2] = slabs(957, 4, ABBEY, 2, 40, 2);
  list[T.KH_WALK] = slabs(958, 3, STONE, 2, 0, 1);
  list[T.KH_WALK2] = slabs(959, 1, STONE, 2, 0, 2);
  list[T.KH_STEP] = tread();
  list[T.KH_RISER] = riser();
  list[T.KH_RETAIN] = retain();
  list[T.KH_BALU] = balustrade();
  list[T.KH_CAP] = slabs(960, 0, ABBEY, 3, 0, 0);
  list[T.KH_SOCKEL] = plinth();
  const green = bricks(962, STONE, 16, 8, 0.1, 1);
  moss(green, 963, 24);
  list[T.KH_IVY] = ivy(green, 964, 0.85);
  list[T.KH_NICHE] = niche();
  list[T.KH_BLIND] = twin(965, STONE, 0);
  list[T.KH_LIT] = twin(966, STONE, 1);
  list[T.KH_STOREY] = twin(967, STONE, 0, 25);
  list[T.KH_STOREY_LIT] = twin(968, STONE, 2, 25);
  list[T.KH_EAVE] = eave();
  list[T.KH_FACE] = bricks(1004, ABBEY, 32, 16, 0.08, 1);
  list[T.KH_FACE2] = bricks(1005, ABBEY, 16, 16, 0.1, 2);
  list[T.KH_LISENE] = lisene();
  list[T.KH_FRIES] = frieze();
  list[T.KH_SLIT] = slit();
  list[T.KH_NAVE] = nave(0);
  list[T.KH_NAVE2] = nave(1);
  list[T.KH_NAVE3] = nave(2);
  list[T.KH_COL] = cluster(0);
  list[T.KH_SHAFT] = cluster(1);
  list[T.KH_CAPITAL] = cluster(2);
  list[T.KH_VAULT] = starVault();
  list[T.KH_PEW] = pew(false);
  list[T.KH_PEWTOP] = pew(true);
  list[T.KH_SHRINE] = shrine(false);
  list[T.KH_SHRINETOP] = shrine(true);
  list[T.KH_GRAVE] = tomb();
  list[T.KH_EFFIGY] = effigy(0);
  list[T.KH_EFFIGY2] = effigy(1);
}
