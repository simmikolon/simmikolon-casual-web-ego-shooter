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
  /** Ortsangabe für Sätze wie „Überlebe 3:00 im Klosterhof“ */
  where: string;
  /**
   * So viele Minuten muss man in der vorherigen Arena überlebt haben, damit diese
   * freigeschaltet wird (0 = von Anfang an offen).
   */
  unlockMinutes: number;
  /** Zeilen von Nord nach Süd. Legende siehe CELLS (und `cells`). */
  map: string[];
  /** Eigene Kartenzeichen der Arena – ergänzen bzw. ersetzen die Grundlegende */
  cells?: Record<string, CellType>;
  /** Textur des Gesimses über überdachten Bereichen (Standard: T.TRIM) */
  lintelTex?: number;
  start: { x: number; z: number; yaw: number };
  /** Mitte des Altars – dort erscheint zu jeder Welle ein Munitionskern */
  altar: { x: number; z: number };
  theme: Theme;
  lights: (a: Arena) => LightDef[];
  /** Hinweis, der mit der ersten Welle eingeblendet wird */
  tip?: string;
  tipCol?: RGB;
  /**
   * Nachschub erscheint höchstens so viele Schritte Fußweg vom Spieler entfernt
   * (0 = egal). Für verwinkelte Arenen, in denen Monster sonst ewig unterwegs wären.
   */
  spawnPath?: number;
  /** Gewichte für den Nachschub je Monsterart (1 = normal) */
  mix?: Record<string, number>;
  /** Tonart der Musik: Halbtöne über bzw. unter dem Grundton der ersten Arena */
  musicKey?: number;
  /** Name des Fürsten, der hier zum Blutmond erwacht (Standard: DER GRUFTFÜRST) */
  boss?: string;
  /**
   * 'ash' = der Aschefürst: eigene Gestalt, Glutgeschosse und Glutsäulen statt Flüchen.
   * 'bone' = der Gebeinfürst: wenn er Irrlichter ruft, wechseln die Fallgitter außer der Reihe.
   */
  bossKind?: 'ash' | 'bone';
  /** Tönung seines Sprites */
  bossTint?: RGB;
  /** Farbe des Lichts an offenen Fallgittern (Standard: fahles Grün) */
  gateCol?: RGB;
}

type Tex = number | ((x: number, z: number) => number);

interface Seg {
  y0: number;
  y1: number;
  tex: Tex;
}

export interface CellType {
  solid: boolean;
  /** Wandhöhe (nur für solide Zellen) */
  height: number;
  /** Deckenhöhe (0 = offener Himmel) */
  ceil: number;
  floorTex?: Tex;
  ceilTex?: Tex;
  segs?: Seg[];
  topTex?: number;
  /**
   * Glut: abgesenkter, brennender Boden. Der Spieler kann hindurch (und verbrennt sich),
   * Bodenmonster meiden sie, Flieger schweben darüber hinweg.
   */
  lava?: boolean;
  /** Textur des Wandfußes unter Bodenhöhe, wo die Wand in der Glut steht (Standard: T.LAVARIM) */
  footTex?: number;
  /**
   * Durchgang mit Fallgitter: begehbar, solange das Gitter oben ist. Benachbarte Zellen bilden
   * ein Gitter; `ceil` ist die Höhe des Durchgangs.
   */
  gate?: boolean;
  /** Mauerwerk über einer niedrigeren Decke, vom höheren Nachbarn aus gesehen (Standard: Gesims) */
  lintel?: Seg[];
}

/** Ein Fallgitter: sperrt einen Durchgang zwischen zwei Räumen, solange es unten ist. */
export interface Gate {
  /** Zellen des Durchgangs */
  cells: number[];
  /** Mitte des Durchgangs */
  x: number;
  z: number;
  /** Richtung, in der man hindurchgeht: 0 = entlang x, 1 = entlang z */
  axis: 0 | 1;
  /** halbe Breite quer dazu */
  half: number;
  /** Höhe des Durchgangs */
  height: number;
  /** die beiden Räume, die es verbindet */
  a: number;
  b: number;
  /** unten: sperrt den Weg */
  closed: boolean;
  /** Zustand nach dem nächsten Wechsel (siehe planGates) */
  next: boolean;
  /** 0 = unten, 1 = ganz hochgezogen – die Darstellung; das Spiel bewegt es */
  pos: number;
  /** -1 = fällt, 1 = wird hochgezogen, 0 = ruht */
  moving: number;
}

/** So tief liegt die Glut unter dem Boden */
export const LAVA_DEPTH = 0.25;
/** So weit (in Zellen) scheint die Glut auf Boden und Wände */
const GLOW_REACH = 3.4;
/** Unter niedrigeren Decken hat der Fürst keinen Platz */
const TALL_CEIL = 2.3;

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
  /** blockiert Bewegung – Mauern und alle Fallgitter, die gerade unten sind */
  readonly solid: Uint8Array;
  /** nur die Mauern: was auch den aufhält, der durch Gitterstäbe schlüpft */
  readonly hard: Uint8Array;
  /** blockiert Schüsse und Sicht (nur hohe Wände) */
  readonly shot: Uint8Array;
  /** Glut: begehbar, aber sie brennt */
  readonly lava: Uint8Array;
  readonly hasLava: boolean;
  /** was Bodenmonster nicht freiwillig betreten: Wände und Glut */
  readonly walkBlock: Uint8Array;
  /** was den Fürsten aufhält: Wände und niedrige Decken */
  readonly tall: Uint8Array;
  readonly ceil: Float32Array;
  readonly occ: Uint8Array;
  /** Glutschein je Zelle (0..1) – beleuchtet Boden, Wände und Sprites in der Nähe der Glut */
  readonly glow: Float32Array;
  /** Textur für den Level-Shader: R = Verdeckung, G = Glutschein */
  readonly lightMap: Uint8Array;
  readonly mesh: Float32Array;
  readonly lights: LightDef[];
  /** Fluss-Feld: Schritt-Entfernung jeder Zelle zum Spieler (Luftweg über die Glut hinweg) */
  readonly flow: Int16Array;
  /** dasselbe für Bodenmonster, die um die Glut herumlaufen müssen */
  readonly flowWalk: Int16Array;
  /** ... und für Irrlichter, die durch die Stäbe der Fallgitter schlüpfen */
  readonly flowSlip: Int16Array;
  /** Fallgitter der Arena (leer, wenn sie keine hat) */
  readonly gates: Gate[];
  /** zählt jede Änderung an den Gittern – wer Wege zwischenspeichert, erkennt daran, dass sie veraltet sind */
  gateRev = 0;
  private rooms = 0;
  private cells: Record<string, CellType>;
  private open: number[] = [];
  /** freie Zellen unter hoher Decke oder offenem Himmel, nie über der Glut */
  private tallOpen: number[] = [];
  private lavaCells: number[] = [];
  private queue: Int32Array;

  constructor(readonly def: ArenaDef) {
    const map = def.map;
    this.cells = def.cells ? { ...CELLS, ...def.cells } : CELLS;
    this.h = map.length;
    this.w = map[0].length;
    const n = this.w * this.h;
    this.solid = new Uint8Array(n);
    this.shot = new Uint8Array(n);
    this.lava = new Uint8Array(n);
    this.walkBlock = new Uint8Array(n);
    this.tall = new Uint8Array(n);
    this.ceil = new Float32Array(n);
    this.occ = new Uint8Array(n);
    this.glow = new Float32Array(n);
    this.lightMap = new Uint8Array(n * 2);
    this.flow = new Int16Array(n);
    this.queue = new Int32Array(n);

    for (let z = 0; z < this.h; z++) {
      if (map[z].length !== this.w) throw new Error(`Arena ${def.id}: Zeile ${z} hat falsche Länge`);
      for (let x = 0; x < this.w; x++) {
        const c = this.cell(x, z);
        const i = z * this.w + x;
        this.solid[i] = c.solid ? 1 : 0;
        this.shot[i] = c.solid && c.height >= 0.9 ? 1 : 0;
        this.lava[i] = !c.solid && c.lava ? 1 : 0;
        this.walkBlock[i] = this.solid[i] | this.lava[i];
        this.tall[i] = c.solid || (c.ceil > 0 && c.ceil < TALL_CEIL) ? 1 : 0;
        this.ceil[i] = c.ceil;
        this.occ[i] = c.solid ? (c.height >= 0.9 ? 255 : 150) : 0;
        if (this.lava[i]) this.lavaCells.push(i);
        else if (!c.solid && !c.gate) {
          this.open.push(i);
          if (!this.tall[i]) this.tallOpen.push(i);
        }
      }
    }
    this.hasLava = this.lavaCells.length > 0;
    this.flowWalk = this.hasLava ? new Int16Array(n) : this.flow;
    this.gates = this.findGates();
    this.hard = this.gates.length > 0 ? this.solid.slice() : this.solid;
    this.flowSlip = this.gates.length > 0 ? new Int16Array(n) : this.flow;
    this.buildGlow();
    for (let i = 0; i < n; i++) {
      this.lightMap[i * 2] = this.occ[i];
      this.lightMap[i * 2 + 1] = Math.round(this.glow[i] * 255);
    }
    this.mesh = this.buildMesh();
    this.lights = def.lights(this);
  }

  private cell(x: number, z: number): CellType {
    if (x < 0 || z < 0 || x >= this.w || z >= this.h) return this.cells['#'];
    const c = this.cells[this.def.map[z][x]];
    if (!c) throw new Error(`Unbekanntes Kartenzeichen "${this.def.map[z][x]}"`);
    return c;
  }

  // ---- Fallgitter

  /** Sucht die Durchgänge der Karte und die Räume, die sie verbinden. */
  private findGates(): Gate[] {
    const { w, h, solid } = this;
    const isGate = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < w && z < h && this.cell(x, z).gate === true;
    const free = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < w && z < h && !solid[z * w + x] && !isGate(x, z);
    // zusammenhängende Zellen von (x,z) aus, soweit `ok` reicht
    const seen = new Uint8Array(w * h);
    const flood = (x: number, z: number, ok: (x: number, z: number) => boolean): number[] => {
      const out = [z * w + x];
      seen[z * w + x] = 1;
      for (let k = 0; k < out.length; k++) {
        const cx = out[k] % w,
          cz = (out[k] / w) | 0;
        for (const [dx, dz] of DIRS) {
          const nx = cx + dx,
            nz = cz + dz;
          if (!ok(nx, nz) || seen[nz * w + nx]) continue;
          seen[nz * w + nx] = 1;
          out.push(nz * w + nx);
        }
      }
      return out;
    };
    const groups: number[][] = [];
    for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) if (isGate(x, z) && !seen[z * w + x]) groups.push(flood(x, z, isGate));
    if (groups.length === 0) return [];
    // Räume: was an freien Zellen zusammenhängt, wenn alle Gitter unten wären
    const room = new Int16Array(w * h).fill(-1);
    for (let z = 0; z < h; z++) {
      for (let x = 0; x < w; x++) {
        if (!free(x, z) || seen[z * w + x]) continue;
        for (const i of flood(x, z, free)) room[i] = this.rooms;
        this.rooms++;
      }
    }
    return groups.map((cells) => {
      const x0 = cells[0] % w,
        z0 = (cells[0] / w) | 0;
      const axis = free(x0 - 1, z0) && free(x0 + 1, z0) ? 0 : 1;
      const step = axis === 0 ? 1 : w;
      let x = 0,
        z = 0;
      for (const i of cells) {
        x += (i % w) + 0.5;
        z += ((i / w) | 0) + 0.5;
      }
      const a = room[cells[0] - step],
        b = room[cells[0] + step];
      if (a < 0 || b < 0) throw new Error(`Arena ${this.def.id}: Fallgitter bei ${x0},${z0} verbindet keine zwei Räume`);
      return { cells, x: x / cells.length, z: z / cells.length, axis, half: cells.length / 2, height: this.ceil[cells[0]], a, b, closed: false, next: false, pos: 1, moving: 0 };
    });
  }

  /**
   * Legt fest, welche Gitter nach dem nächsten Wechsel unten sind (`next`) – höchstens `count`.
   * Ein zufälliger Spannbaum über die Räume bleibt offen: von jedem Raum führt immer ein Weg in
   * jeden anderen. Was gerade unten ist, kommt zuerst in den Baum – es geht also hoch, und dafür
   * fallen andere. `keep` bleibt auf jeden Fall offen.
   */
  planGates(count: number, keep?: Gate): void {
    const order = this.gates.slice();
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const rank = (g: Gate): number => (g === keep ? 0 : g.closed ? 1 : 2);
    order.sort((p, q) => rank(p) - rank(q));
    const parent: number[] = [];
    for (let i = 0; i < this.rooms; i++) parent.push(i);
    const find = (i: number): number => {
      while (parent[i] !== i) i = parent[i] = parent[parent[i]];
      return i;
    };
    let left = count;
    for (const g of order) {
      const a = find(g.a),
        b = find(g.b);
      if (a !== b) {
        parent[a] = b;
        g.next = false;
      } else {
        // schließt nur einen Kreis: auf dieses Gitter kann das Wegenetz verzichten
        g.next = left > 0 && g !== keep;
        if (g.next) left--;
      }
    }
  }

  /** Lässt ein Gitter fallen bzw. gibt den Durchgang frei. */
  setGate(g: Gate, closed: boolean): void {
    g.closed = closed;
    for (const i of g.cells) {
      this.solid[i] = closed ? 1 : 0;
      this.walkBlock[i] = this.solid[i] | this.lava[i];
    }
    this.gateRev++;
  }

  /** Glutschein: fällt mit dem Abstand zur nächsten Glut ab und dringt nicht durch Wände. */
  private buildGlow(): void {
    if (!this.hasLava) return;
    const { w, h, shot, glow } = this;
    const dist = new Float32Array(w * h).fill(1e9);
    for (const i of this.lavaCells) dist[i] = 0;
    // ein paar Durchläufe Entfernungs-Ausbreitung über die acht Nachbarn genügen bei dieser Reichweite
    for (let pass = 0; pass < 6; pass++) {
      for (let z = 0; z < h; z++) {
        for (let x = 0; x < w; x++) {
          const i = z * w + x;
          if (shot[i]) continue;
          let d = dist[i];
          for (let dz = -1; dz <= 1; dz++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nx = x + dx,
                nz = z + dz;
              if ((dx === 0 && dz === 0) || nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
              if (shot[nz * w + nx]) continue;
              // nicht diagonal um Mauerecken herum
              if (dx !== 0 && dz !== 0 && (shot[z * w + nx] || shot[nz * w + x])) continue;
              d = Math.min(d, dist[nz * w + nx] + (dx !== 0 && dz !== 0 ? 1.414 : 1));
            }
          }
          dist[i] = d;
        }
      }
    }
    for (let i = 0; i < w * h; i++) {
      const k = Math.max(0, 1 - dist[i] / GLOW_REACH);
      glow[i] = k * k;
    }
    // Mauern übernehmen den Schein der Zelle davor – sonst hätte der Boden an der Wand einen dunklen Saum
    for (let z = 0; z < h; z++) {
      for (let x = 0; x < w; x++) {
        const i = z * w + x;
        if (!shot[i]) continue;
        let g = 0;
        for (const [dx, dz] of DIRS) {
          const nx = x + dx,
            nz = z + dz;
          if (nx < 0 || nz < 0 || nx >= w || nz >= h || shot[nz * w + nx]) continue;
          g = Math.max(g, glow[nz * w + nx]);
        }
        glow[i] = g;
      }
    }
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
    const texOf = (t: Tex, x: number, z: number): number => (typeof t === 'function' ? t(x, z) : t);
    // waagerechte Fläche über der ganzen Zelle
    const flat = (x: number, z: number, y: number, layer: number, ny: number, sky: number): void => {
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
        layer,
        0,
        ny,
        0,
        sky,
      );
    };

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

    const lintelTex = this.def.lintelTex ?? T.TRIM;
    for (let z = 0; z < this.h; z++) {
      for (let x = 0; x < this.w; x++) {
        const c = this.cell(x, z);
        if (c.solid) {
          // Oberseite niedriger Blöcke (Altar) – von oben einsehbar
          if (c.topTex !== undefined) flat(x, z, c.height, c.topTex, 1, 1);
          continue;
        }
        const sky = c.ceil > 0 ? 0 : 1;
        // Boden – Glut liegt etwas tiefer
        const floorY = c.lava ? -LAVA_DEPTH : 0;
        flat(x, z, floorY, texOf(c.floorTex ?? T.FLOOR, x, z), 1, sky);
        // Decke
        if (c.ceil > 0) flat(x, z, c.ceil, texOf(c.ceilTex ?? T.CEIL, x, z), -1, 0);
        for (const [dx, dz] of DIRS) {
          const nb = this.cell(x + dx, z + dz);
          if (nb.solid) {
            const top = c.ceil > 0 ? Math.min(nb.height, c.ceil) : nb.height;
            for (const s of nb.segs ?? []) {
              if (s.y0 >= top) continue;
              wall(x, z, dx, dz, s.y0, Math.min(s.y1, top), texOf(s.tex, x + dx, z + dz), sky);
            }
            // Wandfuß, der in der Glut steht
            if (c.lava) wall(x, z, dx, dz, floorY, 0, nb.footTex ?? T.LAVARIM, sky);
          } else {
            // Rand der Glutrinne
            if (c.lava && !nb.lava) wall(x, z, dx, dz, floorY, 0, T.LAVARIM, sky);
            // Gesims über der Arkade, vom Hof aus gesehen – oder der Sturz über einem niedrigeren Durchgang
            if (nb.ceil > 0 && (c.ceil === 0 || c.ceil > nb.ceil)) {
              const top = c.ceil > 0 ? c.ceil : 1e9;
              for (const s of nb.lintel ?? [{ y0: nb.ceil, y1: nb.ceil + LINTEL, tex: lintelTex }]) {
                if (s.y0 < top) wall(x, z, dx, dz, s.y0, Math.min(s.y1, top), texOf(s.tex, x + dx, z + dz), sky);
              }
            }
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

  /** Steht der Punkt in der Glut? */
  inLava(x: number, z: number): boolean {
    if (!this.hasLava) return false;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.h) return false;
    return this.lava[cz * this.w + cx] === 1;
  }

  /** Glutschein an einem Punkt (0..1), weich zwischen den Zellen überblendet wie im Shader. */
  glowAt(x: number, z: number): number {
    if (!this.hasLava) return 0;
    const { w, h, glow } = this;
    const fx = Math.min(Math.max(x - 0.5, 0), w - 1.001),
      fz = Math.min(Math.max(z - 0.5, 0), h - 1.001);
    const x0 = Math.floor(fx),
      z0 = Math.floor(fz);
    const tx = fx - x0,
      tz = fz - z0;
    const i = z0 * w + x0;
    const a = glow[i] + (glow[i + 1] - glow[i]) * tx;
    const b = glow[i + w] + (glow[i + w + 1] - glow[i + w]) * tx;
    return a + (b - a) * tz;
  }

  collides(x: number, z: number, r: number, grid: Uint8Array = this.solid): boolean {
    const x0 = Math.floor(x - r),
      x1 = Math.floor(x + r),
      z0 = Math.floor(z - r),
      z1 = Math.floor(z + r);
    for (let cz = z0; cz <= z1; cz++) {
      for (let cx = x0; cx <= x1; cx++) {
        if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.h) return true;
        if (grid[cz * this.w + cx]) return true;
      }
    }
    return false;
  }

  /** Bewegt ein Objekt achsweise und lässt es an Wänden entlanggleiten. `grid`: was es aufhält. */
  move(o: { x: number; z: number }, dx: number, dz: number, r: number, grid: Uint8Array = this.solid): boolean {
    let hit = false;
    if (dx !== 0) {
      if (!this.collides(o.x + dx, o.z, r, grid)) o.x += dx;
      else hit = true;
    }
    if (dz !== 0) {
      if (!this.collides(o.x, o.z + dz, r, grid)) o.z += dz;
      else hit = true;
    }
    return hit;
  }

  /**
   * Wie move(), aber für Bodenmonster aus eigenem Antrieb: ihr Mittelpunkt betritt keine Glut.
   * Wer schon drinsteht (hineingestoßen), darf sich frei bewegen – sonst käme er nie wieder heraus.
   */
  moveGround(o: { x: number; z: number }, dx: number, dz: number, r: number): boolean {
    if (!this.hasLava || this.inLava(o.x, o.z)) return this.move(o, dx, dz, r);
    let hit = false;
    if (dx !== 0) {
      if (!this.collides(o.x + dx, o.z, r) && !this.inLava(o.x + dx, o.z)) o.x += dx;
      else hit = true;
    }
    if (dz !== 0) {
      if (!this.collides(o.x, o.z + dz, r) && !this.inLava(o.x, o.z + dz)) o.z += dz;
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
    this.fillField(this.flow, px, pz, false);
    if (this.hasLava) this.fillField(this.flowWalk, px, pz, true);
    if (this.gates.length > 0) this.fillField(this.flowSlip, px, pz, false, this.hard);
  }

  /**
   * Füllt ein Entfernungsfeld von (px,pz) aus. Mit `ground` zu Fuß: der Weg führt nie vom
   * festen Boden in die Glut (wohl aber aus ihr heraus – steht das Ziel in der Glut, endet
   * der Weg an ihrem Rand). `solid`: was den Weg versperrt.
   */
  fillField(field: Int16Array, px: number, pz: number, ground: boolean, solid: Uint8Array = this.solid): void {
    const { w, h, queue, lava } = this;
    field.fill(-1);
    const sx = Math.floor(px),
      sz = Math.floor(pz);
    if (sx < 0 || sz < 0 || sx >= w || sz >= h) return;
    let head = 0,
      tail = 0;
    queue[tail++] = sz * w + sx;
    field[sz * w + sx] = 0;
    // Zweiter Durchgang (nur zu Fuß): von allem Erreichten aus in die übrige Glut – das ist der
    // Fluchtweg für Monster, die hineingestoßen wurden.
    for (let pass = 0; pass < (ground && this.hasLava ? 2 : 1); pass++) {
      if (pass === 1) head = 0;
      while (head < tail) {
        const i = queue[head++];
        const x = i % w,
          z = (i / w) | 0;
        const d = field[i] + 1;
        for (const [dx, dz] of DIRS) {
          const nx = x + dx,
            nz = z + dz;
          if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
          const ni = nz * w + nx;
          if (solid[ni] || field[ni] >= 0) continue;
          if (ground && pass === 0 && lava[ni] && !lava[i]) continue;
          field[ni] = d;
          queue[tail++] = ni;
        }
      }
    }
  }

  /**
   * Richtung (normiert) von (x,z) entlang eines Entfernungsfelds zu dessen Ziel.
   * `ground`: zu Fuß – wer nicht schon in der Glut steht, weicht ihr aus.
   */
  fieldDir(field: Int16Array, x: number, z: number, out: { x: number; z: number }, ground: boolean, solid: Uint8Array = this.solid): void {
    const { w, h, lava } = this;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    const inside = cx >= 0 && cz >= 0 && cx < w && cz < h;
    let best = inside ? field[cz * w + cx] : -1;
    if (best < 0) best = 32000;
    const avoid = ground && this.hasLava && !(inside && lava[cz * w + cx]);
    let bx = cx,
      bz = cz;
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dz === 0) continue;
        const nx = cx + dx,
          nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
        const ni = nz * w + nx;
        const f = field[ni];
        if (f < 0 || f >= best) continue;
        if (avoid && lava[ni]) continue;
        // nicht diagonal um Ecken schneiden
        if (dx !== 0 && dz !== 0) {
          const a = cz * w + nx,
            b = nz * w + cx;
          if (solid[a] || solid[b] || (avoid && (lava[a] || lava[b]))) continue;
        }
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

  /**
   * Richtung (normiert) von (x,z) entlang des Fluss-Felds zum Spieler. `ground`: zu Fuß um die
   * Glut herum; `slip`: durch die Stäbe der Fallgitter hindurch.
   */
  flowDir(x: number, z: number, out: { x: number; z: number }, ground = false, slip = false): void {
    if (slip) this.fieldDir(this.flowSlip, x, z, out, false, this.hard);
    else this.fieldDir(ground ? this.flowWalk : this.flow, x, z, out, ground);
  }

  /**
   * Zufällige freie Zelle (nie in der Glut) mit Mindestabstand zu einem Punkt.
   * maxPath > 0: höchstens so viele Schritte Fußweg vom Spieler entfernt.
   */
  randomOpen(px: number, pz: number, minDist: number, maxDist = 1e9, maxPath = 0): { x: number; z: number } {
    for (let tries = 0; tries < 80; tries++) {
      const i = this.open[Math.floor(Math.random() * this.open.length)];
      const x = (i % this.w) + 0.5,
        z = ((i / this.w) | 0) + 0.5;
      const d = Math.hypot(x - px, z - pz);
      if (d < minDist || d > maxDist) continue;
      // die Weg-Grenze nur die ersten Versuche lang ernst nehmen – lieber weit weg als gar nicht
      if (maxPath > 0 && tries < 50 && (this.flowWalk[i] < 0 || this.flowWalk[i] > maxPath)) continue;
      return { x, z };
    }
    const i = this.open[Math.floor(Math.random() * this.open.length)];
    return { x: (i % this.w) + 0.5, z: ((i / this.w) | 0) + 0.5 };
  }

  /**
   * Zufällige Zelle mit Platz nach oben, im gewünschten Abstand zu einem Punkt und möglichst mit
   * freier Sicht auf ihn – dort erscheint der Fürst.
   */
  randomTall(px: number, pz: number, minDist: number, maxDist: number): { x: number; z: number } {
    const cells = this.tallOpen.length > 0 ? this.tallOpen : this.open;
    const at = (i: number): { x: number; z: number } => ({ x: (i % this.w) + 0.5, z: ((i / this.w) | 0) + 0.5 });
    let fallback = -1;
    for (let tries = 0; tries < 80; tries++) {
      const i = cells[Math.floor(Math.random() * cells.length)];
      const p = at(i);
      const d = Math.hypot(p.x - px, p.z - pz);
      if (d < minDist || d > maxDist) continue;
      if (this.los(p.x, p.z, px, pz, this.shot)) return p;
      if (fallback < 0) fallback = i;
    }
    return at(fallback >= 0 ? fallback : cells[Math.floor(Math.random() * cells.length)]);
  }

  /** Zufällige Glut-Zelle (Mittelpunkt) – für aufsteigende Funken. */
  randomLava(): { x: number; z: number } | null {
    if (!this.hasLava) return null;
    const i = this.lavaCells[Math.floor(Math.random() * this.lavaCells.length)];
    return { x: (i % this.w) + 0.5, z: ((i / this.w) | 0) + 0.5 };
  }
}

// ---------------------------------------------------------------- Arena 1

const MAGENTA: RGB = [1.0, 0.16, 0.85];
const CYAN: RGB = [0.12, 0.8, 1.0];
const ORANGE: RGB = [1.0, 0.5, 0.12];
const LIME: RGB = [0.5, 0.95, 0.2];
const VIOLET: RGB = [0.66, 0.36, 1.0];
const GHOST: RGB = [0.2, 1.0, 0.62];

/** Fackel an einer Wandfläche; (dx,dz) zeigt von der Wand weg in den Raum. */
function torch(x: number, z: number, dx: number, dz: number, kind: 'm' | 'c' | 'o' | 'g', y = 0.82): LightDef {
  const col = kind === 'm' ? MAGENTA : kind === 'c' ? CYAN : kind === 'g' ? GHOST : ORANGE;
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

/**
 * Für drehsymmetrische Arenen: stellt eine Fackel viermal auf, jeweils um 90° um die Mitte
 * (c,c) gedreht.
 */
function torch4(L: LightDef[], c: number, x: number, z: number, dx: number, dz: number, kind: 'm' | 'c' | 'o' | 'g', y?: number): void {
  for (let k = 0; k < 4; k++) {
    L.push(torch(x, z, dx, dz, kind, y));
    [x, z] = [2 * c - z, x];
    [dx, dz] = [-dz, dx];
  }
}

const GRUFT: ArenaDef = {
  id: 'gruft',
  name: 'DER KLOSTERHOF',
  where: 'IM KLOSTERHOF',
  unlockMinutes: 0,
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
    glow: [0, 0, 0],
    // fast schwarzer Zenit, violett glimmender Horizont, Polarlicht in Türkis -> Magenta
    sky: {
      top: [0.012, 0.008, 0.04],
      horizon: [0.2, 0.05, 0.26],
      auroraA: [0.1, 0.95, 0.65],
      auroraB: [0.85, 0.2, 0.95],
      moon: [0.56, 0.66, 0.86],
      moonDark: [0.36, 0.44, 0.7],
      halo: [0.2, 0.28, 0.55],
      ridge: [0.022, 0.012, 0.045],
    },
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

// ---------------------------------------------------------------- Arena 2

const EMBER: RGB = [1.0, 0.42, 0.1];
const VAULT_H = 2.5;

const basaltBase = (x: number, z: number): number => {
  const r = h2(x * 3 + 1, z * 5 + 2);
  return r < 0.1 ? T.EMBER_RUNE : r < 0.26 ? T.BASALT_CRACK : T.BASALT;
};
const basaltMid = (x: number, z: number): number => (h2(x * 7 + 3, z * 3 + 5) < 0.14 ? T.BASALT_CRACK : T.BASALT2);
const ashMix = (x: number, z: number): number => {
  const r = h2(x + 11, z + 7);
  return r < 0.5 ? T.ASH : r < 0.82 ? T.ASH2 : T.ASH3;
};

/**
 * Kartenzeichen der Glutkrypta:
 *   ~ Glut unter freiem Himmel   ^ Glut unter dem Gewölbe   F Glutfall (Wand)
 *   = Steg unter freiem Himmel   + Steg unter dem Gewölbe   S Sarkophag (niedrige Deckung)
 */
const KRYPTA_CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: basaltBase },
      { y0: 1, y1: 2, tex: basaltMid },
      { y0: 2, y1: 3, tex: T.EMBER_TRIM },
    ],
  },
  F: {
    solid: true,
    height: 3,
    ceil: 0,
    footTex: T.LAVAFALL,
    segs: [
      { y0: 0, y1: 1, tex: T.LAVAFALL },
      { y0: 1, y1: 2, tex: T.LAVAFALL },
      { y0: 2, y1: 3, tex: T.FALLMOUTH },
    ],
  },
  P: {
    solid: true,
    height: VAULT_H + LINTEL,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.EMBER_PILLAR },
      { y0: 1, y1: 2, tex: T.EMBER_PILLAR_TOP },
      { y0: 2, y1: VAULT_H, tex: T.EMBER_PILLAR_TOP },
      { y0: VAULT_H, y1: VAULT_H + LINTEL, tex: T.EMBER_TRIM },
    ],
  },
  O: {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.OBSIDIAN },
      { y0: 1, y1: 2, tex: T.OBSIDIAN2 },
      { y0: 2, y1: 3, tex: T.EMBER_TRIM },
    ],
  },
  S: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.SARC }], topTex: T.SARCTOP },
  '.': { solid: false, height: 0, ceil: 0, floorTex: ashMix },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.ASH_RUNE },
  ',': { solid: false, height: 0, ceil: VAULT_H, floorTex: ashMix, ceilTex: T.VAULT },
  '~': { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true },
  '^': { solid: false, height: 0, ceil: VAULT_H, floorTex: T.LAVA, ceilTex: T.VAULT, lava: true },
  '=': { solid: false, height: 0, ceil: 0, floorTex: T.GRATE },
  '+': { solid: false, height: 0, ceil: VAULT_H, floorTex: T.GRATE, ceilTex: T.VAULT },
};

/**
 * Die Glutkrypta: der Altar steht auf einer Insel unter freiem Himmel, umgeben von einem
 * Glutgraben. Vier Glutfälle speisen Rinnen, die das Gewölbe ringsum in vier Räume teilen.
 * Jeder Raum hat einen Steg zur Insel und je einen zu den beiden Nachbarräumen – alles
 * drehsymmetrisch wie ein Windrad.
 */
const KRYPTA: ArenaDef = {
  id: 'krypta',
  name: 'DIE GLUTKRYPTA',
  where: 'IN DER GLUTKRYPTA',
  unlockMinutes: 3,
  cells: KRYPTA_CELLS,
  lintelTex: T.EMBER_TRIM,
  map: [
    '###############FF###############',
    '####,,,,,,,,,,,^^,,,,,,,,,,,####',
    '###,,,,,,,,,,,,^^,,,,,,,,,,,,###',
    '##,,,,,,,,,,,,,^^,,,,,,,,,,,,,##',
    '#,,,OO,,,,,,,,,++,,,SS,,,,OO,,,#',
    '#,,,OO,,,,,SS,,++,,,,,,,,,OO,,,#',
    '#,,,,,,,,,,,,,,++,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,^^,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,^^,,,,,,,,,,,,,,#',
    '#,,,,,,,,P~~~==~~~~~~~P,,,,,,,,#',
    '#,,,S,,,,~~~~==~~~~~~~~,,,,,,,,#',
    '#,,,S,,,,~~~~==~~~~~~~~,,,S,,,,#',
    '#,,,,,,,,~~~........~~~,,,S,,,,#',
    '#,,,,,,,,~~~.::::::.===,,,,,,,,#',
    '#,,,,,,,,~~~.:....:.===,,,,,,,,#',
    'F^^^+++^^~~~.:.BB.:.~~~^^+++^^^F',
    'F^^^+++^^~~~.:.BB.:.~~~^^+++^^^F',
    '#,,,,,,,,===.:....:.~~~,,,,,,,,#',
    '#,,,,,,,,===.::::::.~~~,,,,,,,,#',
    '#,,,,S,,,~~~........~~~,,,,,,,,#',
    '#,,,,S,,,~~~~~~~~==~~~~,,,,S,,,#',
    '#,,,,,,,,~~~~~~~~==~~~~,,,,S,,,#',
    '#,,,,,,,,P~~~~~~~==~~~P,,,,,,,,#',
    '#,,,,,,,,,,,,,,^^,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,^^,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,++,,,,,,,,,,,,,,#',
    '#,,,OO,,,,,,,,,++,,SS,,,,,OO,,,#',
    '#,,,OO,,,,SS,,,++,,,,,,,,,OO,,,#',
    '##,,,,,,,,,,,,,^^,,,,,,,,,,,,,##',
    '###,,,,,,,,,,,,^^,,,,,,,,,,,,###',
    '####,,,,,,,,,,,^^,,,,,,,,,,,####',
    '###############FF###############',
  ],
  // im Südost-Raum, mit Blick über den Steg auf die Insel
  start: { x: 18, z: 27.2, yaw: -Math.PI / 2 },
  altar: { x: 16, z: 16 },
  tip: 'GLUT VERBRENNT - BODENMONSTER MÜSSEN AUSSEN HERUM',
  tipCol: [1, 0.6, 0.2],
  spawnPath: 30,
  mix: { skull: 1.35, spitter: 1.2 },
  musicKey: -3,
  boss: 'DER ASCHEFÜRST',
  bossKind: 'ash',
  theme: {
    fog: [0.06, 0.02, 0.026],
    fogDensity: 0.05,
    ambient: [0.125, 0.085, 0.1],
    moonDir: [0.42, 0.78, 0.46],
    moonCol: [0.14, 0.15, 0.24],
    glow: [1.25, 0.4, 0.07],
    // Glutnacht: dunkelroter Himmel, Feuerschein statt Polarlicht, ein bleicher Mond
    sky: {
      top: [0.03, 0.006, 0.012],
      horizon: [0.34, 0.075, 0.03],
      auroraA: [1.0, 0.5, 0.1],
      auroraB: [0.95, 0.12, 0.2],
      moon: [0.9, 0.86, 0.74],
      moonDark: [0.62, 0.5, 0.42],
      halo: [0.5, 0.22, 0.12],
      ridge: [0.04, 0.012, 0.016],
    },
  },
  lights: () => {
    const L: LightDef[] = [];
    // alles steht viermal da, jeweils um 90° um die Mitte gedreht
    const C = 16;
    const turn = (k: number, x: number, z: number): [number, number] => {
      for (let i = 0; i < k; i++) [x, z] = [2 * C - z, x];
      return [x, z];
    };
    // Kristall über dem Altar
    L.push({ x: C, y: 1.5, z: C, radius: 9, col: VIOLET, sprite: 'crystal', sx: C, sy: 0.72, sz: C, phase: 0 });
    // Glutfälle: unsichtbare Lichtquellen davor
    for (let k = 0; k < 4; k++) {
      const [x, z] = turn(k, C, 1.7);
      L.push({ x, y: 1.2, z, radius: 8.5, col: [EMBER[0] * 1.5, EMBER[1] * 1.5, EMBER[2] * 1.5], sprite: '', sx: x, sy: 0, sz: z, phase: k * 1.7 });
    }
    // kalte Flammen an den Eckpfeilern des Grabens, den Räumen zugewandt
    torch4(L, C, 22.5, 9, 0, -1, 'c', 1.0);
    torch4(L, C, 23, 9.5, 1, 0, 'c', 1.0);
    // ... und an den Außenwänden jedes Raums
    torch4(L, C, 21.5, 1, 0, 1, 'c');
    torch4(L, C, 31, 8.5, -1, 0, 'c');
    // Glutfackeln an den großen Pfeilern, zur Raummitte hin
    torch4(L, C, 26, 5, -1, 0, 'o', 1.0);
    torch4(L, C, 27, 6, 0, 1, 'o', 1.0);
    return L;
  },
};

// ---------------------------------------------------------------- Arena 3

/** Höhe der Durchgänge – darüber sitzt der Sturz mit dem Schädel */
const DOOR_H = 2;

/**
 * Das Beinhaus: neun Kammern im Quadrat – der Altarhof in der Mitte, vier Höfe mit Beintürmen
 * in den Ecken, dazwischen vier Grüfte unter dem Gewölbe. Zwölf Durchgänge verbinden die
 * Nachbarn, jeder mit einem Fallgitter. Drehsymmetrisch wie die Glutkrypta.
 *
 * Kartenzeichen:
 *   G Durchgang mit Fallgitter   J Türpfosten mit Führungsnut   S Gebeinkiste (niedrige Deckung)
 *   O Beinturm                   P Knochenpfeiler unter dem Gewölbe
 */
const BEIN_MAP = [
  '################################',
  '#........#,,,,,,,,,,,,#........#',
  '#.S......#,,,,,SS,,,,,#......S.#',
  '#........J,,,P,,,,P,,,J........#',
  '#...OO...G,,,,,,,,,,,,G...OO...#',
  '#...OO...G,,,,,,,,,,,,G...OO...#',
  '#........J,,,P,,,,P,,,J........#',
  '#........#,,,,,,,,,,,,#........#',
  '#........#,,,,,,,,,,,,#........#',
  '###JGGJ#######JGGJ#######JGGJ###',
  '#,,,,,,,,#............#,,,,,,,,#',
  '#,,,,,,,,#.O........O.#,,,,,,,,#',
  '#,,,,,,,,#............#,,,,,,,,#',
  '#,,P,,P,,#...::::::...#,,P,,P,,#',
  '#,,,,,,,,J...:....:...J,,,,,,,,#',
  '#,S,,,,,,G...:.BB.:...G,,,,,,S,#',
  '#,S,,,,,,G...:.BB.:...G,,,,,,S,#',
  '#,,,,,,,,J...:....:...J,,,,,,,,#',
  '#,,P,,P,,#...::::::...#,,P,,P,,#',
  '#,,,,,,,,#............#,,,,,,,,#',
  '#,,,,,,,,#.O........O.#,,,,,,,,#',
  '#,,,,,,,,#............#,,,,,,,,#',
  '###JGGJ#######JGGJ#######JGGJ###',
  '#........#,,,,,,,,,,,,#........#',
  '#........#,,,,,,,,,,,,#........#',
  '#........J,,,P,,,,P,,,J........#',
  '#...OO...G,,,,,,,,,,,,G...OO...#',
  '#...OO...G,,,,,,,,,,,,G...OO...#',
  '#........J,,,P,,,,P,,,J........#',
  '#.S......#,,,,,SS,,,,,#......S.#',
  '#........#,,,,,,,,,,,,#........#',
  '################################',
];

const beinAt = (x: number, z: number): string => BEIN_MAP[z]?.[x] ?? '#';
const ossBase = (x: number, z: number): number => (h2(x * 3 + 1, z * 5 + 2) < 0.16 ? T.OSS_SKULLS_LIT : T.OSS_SKULLS);
const ossFloor = (x: number, z: number): number => {
  const r = h2(x + 5, z + 13);
  return r < 0.5 ? T.OSS_FLOOR : r < 0.82 ? T.OSS_FLOOR2 : T.OSS_FLOOR3;
};
/** Schwelle und Schlitz darüber: die Schiene läuft quer zum Durchgang */
const sillTex = (x: number, z: number): number => (beinAt(x - 1, z) !== '.' && beinAt(x - 1, z) !== ',' ? T.OSS_SILL_H : T.OSS_SILL_V);
/** Der Sturz ist zwei Zellen breit: linke und rechte Hälfte des Schädels */
const archTex = (x: number, z: number): number => (beinAt(x - 1, z) === 'G' || beinAt(x, z - 1) === 'G' ? T.OSS_ARCH_R : T.OSS_ARCH_L);

const BEIN_CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: ossBase },
      { y0: 1, y1: 2, tex: T.OSS_BONES },
      { y0: 2, y1: 3, tex: T.OSS_STONE },
    ],
  },
  J: {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.OSS_JAMB },
      { y0: 1, y1: 2, tex: T.OSS_JAMB },
      { y0: 2, y1: 3, tex: T.OSS_STONE },
    ],
  },
  G: {
    solid: false,
    height: 0,
    ceil: DOOR_H,
    gate: true,
    floorTex: sillTex,
    ceilTex: sillTex,
    lintel: [{ y0: DOOR_H, y1: 3, tex: archTex }],
  },
  P: {
    solid: true,
    height: VAULT_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.OSS_PILLAR },
      { y0: 1, y1: 2, tex: T.OSS_PILLAR_TOP },
      { y0: 2, y1: VAULT_H, tex: T.OSS_PILLAR_TOP },
    ],
  },
  O: {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.OSS_SKULLS_LIT },
      { y0: 1, y1: 2, tex: T.OSS_BONES },
      { y0: 2, y1: 3, tex: T.OSS_SKULLS },
    ],
  },
  S: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.OSS_BOX }], topTex: T.OSS_BOXTOP },
  '.': { solid: false, height: 0, ceil: 0, floorTex: ossFloor },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.OSS_RUNE },
  ',': { solid: false, height: 0, ceil: VAULT_H, floorTex: ossFloor, ceilTex: T.OSS_VAULT },
};

const BEINHAUS: ArenaDef = {
  id: 'beinhaus',
  name: 'DAS BEINHAUS',
  where: 'IM BEINHAUS',
  unlockMinutes: 3,
  cells: BEIN_CELLS,
  map: BEIN_MAP,
  // in der Südgruft, mit Blick durch den Durchgang auf den Altar
  start: { x: 16, z: 27, yaw: -Math.PI / 2 },
  altar: { x: 16, z: 16 },
  tip: 'MIT JEDER WELLE FALLEN ANDERE GITTER',
  tipCol: [0.6, 1, 0.8],
  spawnPath: 34,
  mix: { skull: 1.3 },
  musicKey: 2,
  boss: 'DER GEBEINFÜRST',
  bossKind: 'bone',
  bossTint: [0.82, 1, 0.8],
  theme: {
    fog: [0.02, 0.048, 0.044],
    fogDensity: 0.056,
    ambient: [0.085, 0.115, 0.105],
    moonDir: [0.42, 0.78, 0.46],
    moonCol: [0.13, 0.17, 0.15],
    glow: [0, 0, 0],
    // Totennacht: grünschwarzer Himmel, fahles Polarlicht, ein beinbleicher Mond
    sky: {
      top: [0.006, 0.02, 0.022],
      horizon: [0.05, 0.2, 0.15],
      auroraA: [0.25, 1.0, 0.55],
      auroraB: [0.75, 0.95, 0.4],
      moon: [0.9, 0.88, 0.7],
      moonDark: [0.6, 0.58, 0.42],
      halo: [0.3, 0.42, 0.26],
      ridge: [0.01, 0.03, 0.028],
    },
  },
  lights: () => {
    const L: LightDef[] = [];
    const C = 16;
    // Kristall über dem Altar
    L.push({ x: C, y: 1.5, z: C, radius: 9, col: VIOLET, sprite: 'crystal', sx: C, sy: 0.72, sz: C, phase: 0 });
    // Totenlichter an den Beintürmen der Höfe
    torch4(L, C, 6, 5, 1, 0, 'g', 1.0);
    torch4(L, C, 4, 5, -1, 0, 'g', 1.0);
    // Kerzenschein in den Grüften: an zwei Pfeilern über Kreuz ...
    torch4(L, C, 14, 3.5, 1, 0, 'o', 1.0);
    torch4(L, C, 18, 6.5, -1, 0, 'o', 1.0);
    // ... und eine Totenlaterne unter dem Gewölbe, vor dem Durchgang zum Altar
    let x = C,
      z = 5.5;
    for (let k = 0; k < 4; k++) {
      L.push({ x, y: 1.6, z, radius: 6, col: [GHOST[0] * 0.8, GHOST[1] * 0.8, GHOST[2] * 0.8], sprite: 'lamp', sx: x, sy: VAULT_H - 14 / 32, sz: z, phase: k * 1.9 });
      [x, z] = [2 * C - z, x];
    }
    return L;
  },
};

export const ARENAS: ArenaDef[] = [GRUFT, KRYPTA, BEINHAUS];
