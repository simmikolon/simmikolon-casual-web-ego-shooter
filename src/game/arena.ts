// Arenen: Kartendaten, Geometrie-Aufbau, Kollision, Sichtlinien und Wegfindung.
import { T } from '../art/tiles';
import type { RGB, Theme } from '../gfx/renderer';

export interface LightDef {
  x: number;
  y: number;
  z: number;
  radius: number;
  col: RGB;
  /** Sprite-Präfix ('torch_m', 'lamp', 'crystal') – leer = unsichtbare Lichtquelle */
  sprite: string;
  /** Position des Sprites (untere Mitte) */
  sx: number;
  sy: number;
  sz: number;
  phase: number;
}

export interface ArenaDef {
  id: string;
  name: string;
  /** Zeilen von Nord nach Süd. Legende siehe CELLS. */
  map: string[];
  start: { x: number; z: number; yaw: number };
  /** Mitte des Altars – dort erscheint zu jeder Welle ein Munitionskern */
  altar: { x: number; z: number };
  theme: Theme;
  lights: (a: Arena) => LightDef[];
}

interface Seg {
  y0: number;
  y1: number;
  tex: number | ((x: number, z: number) => number);
}

interface CellType {
  solid: boolean;
  /** Wandhöhe (nur für solide Zellen) */
  height: number;
  /** Deckenhöhe (0 = offener Himmel) */
  ceil: number;
  floorTex?: number | ((x: number, z: number) => number);
  segs?: Seg[];
  topTex?: number;
}

const h2 = (x: number, z: number): number => {
  let h = (x * 374761393 + z * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const floorMix = (x: number, z: number): number => {
  const r = h2(x, z);
  return r < 0.55 ? T.FLOOR : r < 0.85 ? T.FLOOR2 : T.FLOOR3;
};

const CEIL_H = 1.5;
const LINTEL = 0.5;

const CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      {
        y0: 0,
        y1: 1,
        tex: (x, z) => {
          const r = h2(x * 3 + 1, z * 5 + 2);
          return r < 0.1 ? T.RUNE_C : r < 0.2 ? T.RUNE_M : T.BRICK;
        },
      },
      { y0: 1, y1: 2, tex: T.BRICK2 },
      { y0: 2, y1: 3, tex: T.BLOCKS },
    ],
  },
  P: {
    solid: true,
    height: CEIL_H + LINTEL,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.PILLAR },
      { y0: 1, y1: CEIL_H, tex: T.PILLAR_TOP },
      { y0: CEIL_H, y1: CEIL_H + LINTEL, tex: T.TRIM },
    ],
  },
  O: {
    solid: true,
    height: 2.5,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.BIGPILLAR },
      { y0: 1, y1: 2, tex: T.BIGPILLAR2 },
      { y0: 2, y1: 2.5, tex: T.TRIM },
    ],
  },
  W: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.LOWWALL }] },
  B: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.ALTAR }], topTex: T.ALTARTOP },
  '.': { solid: false, height: 0, ceil: 0, floorTex: floorMix },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.RUNEFLOOR },
  ',': { solid: false, height: 0, ceil: CEIL_H, floorTex: floorMix },
};

const DIRS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export class Arena {
  readonly w: number;
  readonly h: number;
  /** blockiert Bewegung */
  readonly solid: Uint8Array;
  /** blockiert Schüsse und Sicht (nur hohe Wände) */
  readonly shot: Uint8Array;
  readonly ceil: Float32Array;
  readonly occ: Uint8Array;
  readonly mesh: Float32Array;
  readonly lights: LightDef[];
  /** Fluss-Feld: Schritt-Entfernung jeder Zelle zum Spieler */
  readonly flow: Int16Array;
  private open: number[] = [];
  private queue: Int32Array;

  constructor(readonly def: ArenaDef) {
    const map = def.map;
    this.h = map.length;
    this.w = map[0].length;
    const n = this.w * this.h;
    this.solid = new Uint8Array(n);
    this.shot = new Uint8Array(n);
    this.ceil = new Float32Array(n);
    this.occ = new Uint8Array(n);
    this.flow = new Int16Array(n);
    this.queue = new Int32Array(n);

    for (let z = 0; z < this.h; z++) {
      if (map[z].length !== this.w) throw new Error(`Arena ${def.id}: Zeile ${z} hat falsche Länge`);
      for (let x = 0; x < this.w; x++) {
        const c = this.cell(x, z);
        const i = z * this.w + x;
        this.solid[i] = c.solid ? 1 : 0;
        this.shot[i] = c.solid && c.height >= 0.9 ? 1 : 0;
        this.ceil[i] = c.ceil;
        this.occ[i] = c.solid ? (c.height >= 0.9 ? 255 : 150) : 0;
        if (!c.solid) this.open.push(i);
      }
    }
    this.mesh = this.buildMesh();
    this.lights = def.lights(this);
  }

  private cell(x: number, z: number): CellType {
    if (x < 0 || z < 0 || x >= this.w || z >= this.h) return CELLS['#'];
    const c = CELLS[this.def.map[z][x]];
    if (!c) throw new Error(`Unbekanntes Kartenzeichen "${this.def.map[z][x]}"`);
    return c;
  }

  // ---- Geometrie

  private buildMesh(): Float32Array {
    const out: number[] = [];
    const vert = (x: number, y: number, z: number, u: number, v: number, layer: number, nx: number, ny: number, nz: number, sky: number): void => {
      out.push(x, y, z, u, v, layer, nx, ny, nz, sky);
    };
    // Viereck a-b-c-d als zwei Dreiecke
    const quad = (p: number[][], uv: number[][], layer: number, nx: number, ny: number, nz: number, sky: number): void => {
      for (const k of [0, 1, 2, 0, 2, 3]) vert(p[k][0], p[k][1], p[k][2], uv[k][0], uv[k][1], layer, nx, ny, nz, sky);
    };
    const texOf = (t: number | ((x: number, z: number) => number), x: number, z: number): number => (typeof t === 'function' ? t(x, z) : t);

    // senkrechte Wandfläche an der Grenze zwischen offener Zelle (x,z) und Nachbar (x+dx, z+dz)
    const wall = (x: number, z: number, dx: number, dz: number, y0: number, y1: number, layer: number, sky: number): void => {
      let ax: number, az: number, bx: number, bz: number;
      if (dx === 1) {
        ax = x + 1;
        az = z;
        bx = x + 1;
        bz = z + 1;
      } else if (dx === -1) {
        ax = x;
        az = z + 1;
        bx = x;
        bz = z;
      } else if (dz === 1) {
        ax = x + 1;
        az = z + 1;
        bx = x;
        bz = z + 1;
      } else {
        ax = x;
        az = z;
        bx = x + 1;
        bz = z;
      }
      const ua = dx !== 0 ? az : ax,
        ub = dx !== 0 ? bz : bx;
      quad(
        [
          [ax, y1, az],
          [bx, y1, bz],
          [bx, y0, bz],
          [ax, y0, az],
        ],
        [
          [ua, -y1],
          [ub, -y1],
          [ub, -y0],
          [ua, -y0],
        ],
        layer,
        -dx,
        0,
        -dz,
        sky,
      );
    };

    for (let z = 0; z < this.h; z++) {
      for (let x = 0; x < this.w; x++) {
        const c = this.cell(x, z);
        if (c.solid) {
          // Oberseite niedriger Blöcke (Altar) – von oben einsehbar
          if (c.topTex !== undefined) {
            const y = c.height;
            quad(
              [
                [x, y, z],
                [x + 1, y, z],
                [x + 1, y, z + 1],
                [x, y, z + 1],
              ],
              [
                [x, z],
                [x + 1, z],
                [x + 1, z + 1],
                [x, z + 1],
              ],
              c.topTex,
              0,
              1,
              0,
              1,
            );
          }
          continue;
        }
        const sky = c.ceil > 0 ? 0 : 1;
        // Boden
        quad(
          [
            [x, 0, z],
            [x + 1, 0, z],
            [x + 1, 0, z + 1],
            [x, 0, z + 1],
          ],
          [
            [x, z],
            [x + 1, z],
            [x + 1, z + 1],
            [x, z + 1],
          ],
          texOf(c.floorTex ?? T.FLOOR, x, z),
          0,
          1,
          0,
          sky,
        );
        // Decke
        if (c.ceil > 0) {
          quad(
            [
              [x, c.ceil, z],
              [x + 1, c.ceil, z],
              [x + 1, c.ceil, z + 1],
              [x, c.ceil, z + 1],
            ],
            [
              [x, z],
              [x + 1, z],
              [x + 1, z + 1],
              [x, z + 1],
            ],
            T.CEIL,
            0,
            -1,
            0,
            0,
          );
        }
        for (const [dx, dz] of DIRS) {
          const nb = this.cell(x + dx, z + dz);
          if (nb.solid) {
            const top = c.ceil > 0 ? Math.min(nb.height, c.ceil) : nb.height;
            for (const s of nb.segs ?? []) {
              if (s.y0 >= top) continue;
              wall(x, z, dx, dz, s.y0, Math.min(s.y1, top), texOf(s.tex, x + dx, z + dz), sky);
            }
          } else if (c.ceil === 0 && nb.ceil > 0) {
            // Gesims über der Arkade, vom Hof aus gesehen
            wall(x, z, dx, dz, nb.ceil, nb.ceil + LINTEL, T.TRIM, 1);
          }
        }
      }
    }
    return new Float32Array(out);
  }

  // ---- Kollision

  isSolid(x: number, z: number): boolean {
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.h) return true;
    return this.solid[cz * this.w + cx] === 1;
  }

  collides(x: number, z: number, r: number): boolean {
    const x0 = Math.floor(x - r),
      x1 = Math.floor(x + r),
      z0 = Math.floor(z - r),
      z1 = Math.floor(z + r);
    for (let cz = z0; cz <= z1; cz++) {
      for (let cx = x0; cx <= x1; cx++) {
        if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.h) return true;
        if (this.solid[cz * this.w + cx]) return true;
      }
    }
    return false;
  }

  /** Bewegt ein Objekt achsweise und lässt es an Wänden entlanggleiten. */
  move(o: { x: number; z: number }, dx: number, dz: number, r: number): boolean {
    let hit = false;
    if (dx !== 0) {
      if (!this.collides(o.x + dx, o.z, r)) o.x += dx;
      else hit = true;
    }
    if (dz !== 0) {
      if (!this.collides(o.x, o.z + dz, r)) o.z += dz;
      else hit = true;
    }
    return hit;
  }

  /** Strahl durchs Gitter (DDA). Liefert die Distanz bis zur ersten blockierenden Zelle. */
  ray(ox: number, oz: number, dx: number, dz: number, maxDist: number, grid: Uint8Array): number {
    let cx = Math.floor(ox),
      cz = Math.floor(oz);
    const sx = dx > 0 ? 1 : -1,
      sz = dz > 0 ? 1 : -1;
    const tdx = dx !== 0 ? Math.abs(1 / dx) : 1e9,
      tdz = dz !== 0 ? Math.abs(1 / dz) : 1e9;
    let tx = dx > 0 ? (cx + 1 - ox) * tdx : dx < 0 ? (ox - cx) * tdx : 1e9;
    let tz = dz > 0 ? (cz + 1 - oz) * tdz : dz < 0 ? (oz - cz) * tdz : 1e9;
    let t = 0;
    while (t < maxDist) {
      if (tx < tz) {
        t = tx;
        tx += tdx;
        cx += sx;
      } else {
        t = tz;
        tz += tdz;
        cz += sz;
      }
      if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.h) return Math.min(t, maxDist);
      if (grid[cz * this.w + cx]) return Math.min(t, maxDist);
    }
    return maxDist;
  }

  los(ax: number, az: number, bx: number, bz: number, grid: Uint8Array): boolean {
    const dx = bx - ax,
      dz = bz - az;
    const d = Math.hypot(dx, dz);
    if (d < 1e-4) return true;
    return this.ray(ax, az, dx / d, dz / d, d, grid) >= d - 1e-3;
  }

  // ---- Wegfindung

  /** Breitensuche vom Spieler aus: jede Zelle kennt danach ihre Entfernung in Schritten. */
  computeFlow(px: number, pz: number): void {
    const { w, h, flow, queue, solid } = this;
    flow.fill(-1);
    const sx = Math.floor(px),
      sz = Math.floor(pz);
    if (sx < 0 || sz < 0 || sx >= w || sz >= h) return;
    let head = 0,
      tail = 0;
    queue[tail++] = sz * w + sx;
    flow[sz * w + sx] = 0;
    while (head < tail) {
      const i = queue[head++];
      const x = i % w,
        z = (i / w) | 0;
      const d = flow[i] + 1;
      for (const [dx, dz] of DIRS) {
        const nx = x + dx,
          nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
        const ni = nz * w + nx;
        if (solid[ni] || flow[ni] >= 0) continue;
        flow[ni] = d;
        queue[tail++] = ni;
      }
    }
  }

  /** Richtung (normiert) von (x,z) entlang des Fluss-Felds zum Spieler. */
  flowDir(x: number, z: number, out: { x: number; z: number }): void {
    const { w, h, flow, solid } = this;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    let best = cx >= 0 && cz >= 0 && cx < w && cz < h ? flow[cz * w + cx] : -1;
    if (best < 0) best = 32000;
    let bx = cx,
      bz = cz;
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dz === 0) continue;
        const nx = cx + dx,
          nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
        const f = flow[nz * w + nx];
        if (f < 0 || f >= best) continue;
        // nicht diagonal um Ecken schneiden
        if (dx !== 0 && dz !== 0 && (solid[cz * w + nx] || solid[nz * w + cx])) continue;
        best = f;
        bx = nx;
        bz = nz;
      }
    }
    const tx = bx + 0.5 - x,
      tz = bz + 0.5 - z;
    const l = Math.hypot(tx, tz) || 1;
    out.x = tx / l;
    out.z = tz / l;
  }

  /** Zufällige freie Zelle mit Mindestabstand zu einem Punkt. */
  randomOpen(px: number, pz: number, minDist: number, maxDist = 1e9): { x: number; z: number } {
    for (let tries = 0; tries < 60; tries++) {
      const i = this.open[Math.floor(Math.random() * this.open.length)];
      const x = (i % this.w) + 0.5,
        z = ((i / this.w) | 0) + 0.5;
      const d = Math.hypot(x - px, z - pz);
      if (d >= minDist && d <= maxDist) return { x, z };
    }
    const i = this.open[Math.floor(Math.random() * this.open.length)];
    return { x: (i % this.w) + 0.5, z: ((i / this.w) | 0) + 0.5 };
  }
}

// ---------------------------------------------------------------- Arena 1

const MAGENTA: RGB = [1.0, 0.16, 0.85];
const CYAN: RGB = [0.12, 0.8, 1.0];
const ORANGE: RGB = [1.0, 0.5, 0.12];
const LIME: RGB = [0.5, 0.95, 0.2];
const VIOLET: RGB = [0.66, 0.36, 1.0];

/** Fackel an einer Wandfläche; (dx,dz) zeigt von der Wand weg in den Raum. */
function torch(x: number, z: number, dx: number, dz: number, kind: 'm' | 'c' | 'o', y = 0.82): LightDef {
  const col = kind === 'm' ? MAGENTA : kind === 'c' ? CYAN : ORANGE;
  return {
    x: x + dx * 0.4,
    y: y + 0.45,
    z: z + dz * 0.4,
    radius: 5.6,
    col: [col[0] * 1.25, col[1] * 1.25, col[2] * 1.25],
    sprite: 'torch_' + kind,
    sx: x + dx * 0.09,
    sy: y,
    sz: z + dz * 0.09,
    phase: (x * 3.7 + z * 1.3) % 6.28,
  };
}

const GRUFT: ArenaDef = {
  id: 'gruft',
  name: 'DER KLOSTERHOF',
  map: [
    '############################',
    '#,,,,,,,,,,,,,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,,,,,,,,,,,,,#',
    '#,,P,,P,,P,,P,,P,,P,,P,,P,,#',
    '#,,,....................,,,#',
    '#,,,....................,,,#',
    '#,,P.........WW.........P,,#',
    '#,,,....................,,,#',
    '#,,,....OO........OO....,,,#',
    '#,,P....OO........OO....P,,#',
    '#,,,....................,,,#',
    '#,,,.......::::::.......,,,#',
    '#,,P.......:....:.......P,,#',
    '#,,,..W....:.BB.:....W..,,,#',
    '#,,,..W....:.BB.:....W..,,,#',
    '#,,P.......:....:.......P,,#',
    '#,,,.......::::::.......,,,#',
    '#,,,....................,,,#',
    '#,,P....OO........OO....P,,#',
    '#,,,....OO........OO....,,,#',
    '#,,,....................,,,#',
    '#,,P.........WW.........P,,#',
    '#,,,....................,,,#',
    '#,,,....................,,,#',
    '#,,P,,P,,P,,P,,P,,P,,P,,P,,#',
    '#,,,,,,,,,,,,,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,,,,,,,,,,,,,#',
    '############################',
  ],
  start: { x: 14, z: 19.5, yaw: -Math.PI / 2 },
  altar: { x: 14, z: 14 },
  theme: {
    fog: [0.045, 0.022, 0.085],
    fogDensity: 0.058,
    ambient: [0.1, 0.085, 0.16],
    moonDir: [0.42, 0.78, 0.46],
    moonCol: [0.1, 0.14, 0.26],
  },
  lights: () => {
    const L: LightDef[] = [];
    // Fackeln an den Arkadenpfeilern, dem Hof zugewandt
    const cols: ('m' | 'c')[] = ['m', 'c', 'c', 'm'];
    [6, 12, 15, 21].forEach((p, i) => {
      L.push(torch(p + 0.5, 4, 0, 1, cols[i]));
      L.push(torch(p + 0.5, 24, 0, -1, cols[3 - i] === 'm' ? 'c' : 'm'));
      L.push(torch(4, p + 0.5, 1, 0, cols[i] === 'm' ? 'c' : 'm'));
      L.push(torch(24, p + 0.5, -1, 0, cols[i]));
    });
    // Glutfackeln an den vier großen Pfeilern
    L.push(torch(10, 9, 1, 0, 'o', 1.0));
    L.push(torch(18, 9, -1, 0, 'o', 1.0));
    L.push(torch(10, 19, 1, 0, 'o', 1.0));
    L.push(torch(18, 19, -1, 0, 'o', 1.0));
    // Kristall über dem Altar
    L.push({ x: 14, y: 1.5, z: 14, radius: 9, col: VIOLET, sprite: 'crystal', sx: 14, sy: 0.72, sz: 14, phase: 0 });
    // Laternen im Kreuzgang
    for (const [x, z] of [
      [2, 2],
      [26, 2],
      [2, 26],
      [26, 26],
      [14, 1.6],
      [14, 26.4],
      [1.6, 14],
      [26.4, 14],
    ]) {
      L.push({
        x,
        y: 1.0,
        z,
        radius: 5.2,
        col: [LIME[0] * 0.8, LIME[1] * 0.8, LIME[2] * 0.8],
        sprite: 'lamp',
        sx: x,
        sy: CEIL_H - 14 / 32,
        sz: z,
        phase: x + z,
      });
    }
    return L;
  },
};

export const ARENAS: ArenaDef[] = [GRUFT];
