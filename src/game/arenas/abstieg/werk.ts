// Baukasten für ein Level aus mehreren Orten: Jeder Ort (Bau) hat seine eigene kleine Karte mit eigener Legende und rechnet nur in
// eigenen Koordinaten. `plan()` setzt die Teile auf eine gemeinsame Karte; damit sich gleiche Kartenzeichen nicht in die Quere kommen,
// bekommt jeder Bau dort seinen eigenen Bereich an Zeichen. `Werk` ist die Hand, die einen Ort einrichtet: Lichter, festes Licht und
// Requisiten, ebenfalls in den Koordinaten des Ortes.
import type { RGB } from '../../../gfx/renderer';
import type { FixedLight, LightDef, PropDef } from '../../arena-def';
import type { CellType, Seg, Tex } from '../../arena';
import { torch } from '../common';

export interface Bau {
  /** Zeilen von Nord nach Süd; ein Leerzeichen lässt die Karte darunter, wie sie ist */
  map: string[];
  /** Boden der Zelle über dem des Ortes, in Viertelschritten (Standard: 0) */
  hoehe?: (c: string, x: number, z: number) => number;
  cells: Record<string, CellType>;
  richte?: (w: Werk) => void;
}

/** ein Bau an seinem Platz: Nordwestecke und Bodenhöhe (Viertelschritte) */
export interface Platz {
  bau: Bau;
  x: number;
  z: number;
  y: number;
}

/** Richtungen für Bilder an der Wand (PropDef.face): wohin sie schauen */
export const SOUTH: [number, number] = [1, 0],
  NORTH: [number, number] = [-1, 0],
  EAST: [number, number] = [0, -1],
  WEST: [number, number] = [0, 1];

export const dim = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
/** Größe eines Sprites in Schritten: 32 Pixel sind einer */
const px = (n: number): number => n / 32;

export class Werk {
  constructor(
    readonly platz: Platz,
    readonly lichter: LightDef[],
    readonly fest: FixedLight[],
    readonly deko: PropDef[],
  ) {}

  private get y0(): number {
    return this.platz.y / 4;
  }

  /** Worauf man etwas stellt: der Boden – oder die Oberseite des niedrigen Blocks, der dort steht */
  boden(x: number, z: number): number {
    const { map, hoehe, cells } = this.platz.bau;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    const c = map[cz]?.[cx] ?? ' ';
    const t = cells[c];
    return (hoehe?.(c, cx, cz) ?? 0) / 4 + (t?.solid && t.height <= 2 ? t.height : 0);
  }

  /** steht frei und dreht sich zur Kamera */
  put(sprite: string, x: number, z: number, w: number, more: Partial<PropDef> = {}, dy = 0): void {
    this.deko.push({ sprite, x: x + this.platz.x, y: this.y0 + this.boden(x, z) + dy, z: z + this.platz.z, w: px(w), ...more });
  }

  /** ... in dieser Höhe über dem Boden des Ortes (auf Mauern, an Decken) */
  hoch(sprite: string, x: number, y: number, z: number, w: number, more: Partial<PropDef> = {}): void {
    this.deko.push({ sprite, x: x + this.platz.x, y: this.y0 + y, z: z + this.platz.z, w: px(w), ...more });
  }

  /** flach an einer Wand; y ist die Unterkante, mit `hang` die Oberkante */
  wand(sprite: string, x: number, y: number, z: number, w: number, face: [number, number], more: Partial<PropDef> = {}): void {
    this.hoch(sprite, x, y, z, w, { face, ...more });
  }

  /** Dampf, Dunst, Schwefel, Tropfen */
  dunst(emit: PropDef['emit'], x: number, z: number, more: Partial<PropDef> = {}, y = this.boden(x, z)): void {
    this.deko.push({ sprite: '', x: x + this.platz.x, y: this.y0 + y, z: z + this.platz.z, w: 0, emit, ...more });
  }

  /** Fackel an einer Wand; (dx,dz) zeigt in den Raum, y zählt ab dem Boden davor */
  fackel(x: number, z: number, dx: number, dz: number, kind: 'm' | 'c' | 'o' | 'g' | 'v', y = 0.9): void {
    this.lichter.push(torch(x + this.platz.x, z + this.platz.z, dx, dz, kind, this.y0 + this.boden(x + dx * 0.5, z + dz * 0.5) + y));
  }

  /** Licht einer Flamme, die als Requisite dasteht; y zählt ab dem Boden dort */
  schein(x: number, z: number, y: number, radius: number, col: RGB, k = 1, more: Partial<LightDef> = {}): void {
    const X = x + this.platz.x,
      Z = z + this.platz.z;
    this.lichter.push({ x: X, y: this.y0 + this.boden(x, z) + y, z: Z, radius, col: dim(col, k), sprite: '', sx: X, sy: 0, sz: Z, phase: X * 1.7 + Z, ...more });
  }

  /** Licht mit eigenem Bild (Laterne, Seelenlicht, Höllenfeuer, Kristall): sy ist die Unterkante des Bilds, dy der Abstand des Lichts dazu */
  lampe(sprite: string, x: number, z: number, sy: number, dy: number, radius: number, col: RGB, k = 1): void {
    const y = this.y0 + sy;
    this.schein(x, z, 0, radius, col, k, { sprite, y: y + dy, sy: y });
  }

  /** festes Licht: Strahler von (x,y,z) in Richtung (dx,dy,dz); ohne Richtung nach allen Seiten */
  strahl(x: number, y: number, z: number, radius: number, col: RGB, k: number, dir?: [number, number, number], cone = 0.8): void {
    const l = dir ? Math.hypot(...dir) : 1;
    this.fest.push({ x: x + this.platz.x, y: this.y0 + y, z: z + this.platz.z, radius, col: dim(col, k), ...(dir ? { dir: [dir[0] / l, dir[1] / l, dir[2] / l] as [number, number, number], cone } : {}) });
  }
}

/** Texturen und Höhen eines Baus wählen nach Ort: Auf der gemeinsamen Karte müssen sie wissen, wo er liegt */
function verschoben(c: CellType, p: Platz): CellType {
  const tex = <X extends Tex | undefined>(t: X): X => (typeof t === 'function' ? (((x, z, dx, dz) => t(x - p.x, z - p.z, dx, dz)) as Tex as X) : t);
  const segs = (s: Seg[] | undefined): Seg[] | undefined => s?.map((q) => ({ ...q, tex: tex(q.tex) }));
  const { roofY } = c;
  return {
    ...c,
    floorTex: tex(c.floorTex),
    ceilTex: tex(c.ceilTex),
    topTex: tex(c.topTex),
    riserTex: tex(c.riserTex),
    roofTex: tex(c.roofTex),
    segs: segs(c.segs),
    lintel: segs(c.lintel),
    // (roofY zählt vom Nullpunkt der Karte)
    roofY: typeof roofY === 'function' ? (x, z) => roofY(x - p.x, z - p.z) + p.y / 4 : roofY === undefined ? undefined : roofY + p.y / 4,
  };
}

/** Zeichen des Baus n auf der gemeinsamen Karte: ein eigener Bereich hinter allem, was man tippen kann */
const zeichen = (n: number, c: string): string => String.fromCharCode(0xe000 + n * 0x80 + c.charCodeAt(0));

export interface Karte {
  map: string[];
  heights: string[];
  cells: Record<string, CellType>;
}

/** Setzt die Teile zusammen; was frei bleibt, ist massives Gestein */
export function plan(w: number, h: number, teile: Platz[]): Karte {
  const map = Array.from({ length: h }, () => Array<string>(w).fill('#'));
  const heights = Array.from({ length: h }, () => Array<number>(w).fill(0));
  const cells: Record<string, CellType> = { '#': { solid: true, height: 3, ceil: 0, segs: [] } };
  teile.forEach((p, n) => {
    for (const [c, t] of Object.entries(p.bau.cells)) cells[zeichen(n, c)] = verschoben(t, p);
    p.bau.map.forEach((row, z) => {
      if (row.length !== p.bau.map[0].length) throw new Error(`Bau ${n}: Zeile ${z} hat ${row.length} statt ${p.bau.map[0].length} Zeichen`);
      [...row].forEach((c, x) => {
        if (c === ' ') return;
        if (!p.bau.cells[c]) throw new Error(`Bau ${n}: Zeichen „${c}“ in Zeile ${z} fehlt in der Legende`);
        map[z + p.z][x + p.x] = zeichen(n, c);
        heights[z + p.z][x + p.x] = p.y + (p.bau.hoehe?.(c, x, z) ?? 0);
      });
    });
  });
  return { map: map.map((r) => r.join('')), heights: heights.map((r) => r.map((v) => String.fromCharCode(48 + v)).join('')), cells };
}

/** Lichter, festes Licht und Requisiten aller Teile */
export function einrichtung(teile: Platz[]): { lichter: LightDef[]; fest: FixedLight[]; deko: PropDef[] } {
  const lichter: LightDef[] = [],
    fest: FixedLight[] = [],
    deko: PropDef[] = [];
  for (const p of teile) p.bau.richte?.(new Werk(p, lichter, fest, deko));
  return { lichter, fest, deko };
}
