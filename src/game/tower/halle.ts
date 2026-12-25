// Baukasten des Erdgeschosses (Turmsturm, Etage 0): die Große Halle des Turms und alles, was an ihr hängt. Er steht auf dem
// allgemeinen (kit.ts) und bringt mit, was es nur hier gibt: Räume über mehrere Stockwerke, Freitreppen, eine Straße unter
// freiem Himmel – und Wände, die auf jedem Meter Höhe anders aussehen.
//
//   Wände      X Wand: der Boden davor bestimmt, wie sie aussieht       Ш Säule       Щ Pfeiler des Portals
//              Ф Fassade des Turms (von der Straße)                      О о Häuser gegenüber (niedrig, hoch)
//              ъ Schaufenster: eine Brüstung, darüber Glas – man sieht und schießt hindurch
//   Böden      siehe zeichen.ts
//   Möbel      ф Wasserbecken    б Blumenbeet   к Theke des Kiosks    в Zeitungswand   и Auskunft    р Balustrade
//              с Klubsofa        т Tischchen    й Sockel (1 hoch)     я Koffer         ж ҝ Taxi      ч Lieferwagen
//              г Garderobentheke ю Mantelregal  п Fernsprechzelle     з Wartebank      а Automatenwand
//              н Marmortisch     ё Bar aus Chrom                      л Blumenstiege   у Bindetisch
//              ц Schaltpult      ы Bildschirmwand                     ш Schrank        э Schuhputzer   х Poller
//
// Höhen zählen immer ab der Halle: die Empore und die Straße liegen auf 2, die Aufzughalle auf 1.
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { FixedLight, PropDef } from '../arena-def';
import { type CellType, type Seg, type Tex, h2 } from '../arena';
import { FloorPlan } from './kit';
import { TALL_CEIL } from './zeichen';

/** So hoch stehen die Wände der Halle; die Straßenfronten und der Turm selbst ragen höher */
const TALL = 7;
const FRONT = 11,
  SPIRE = 20;
/** So viel heller brennt festes Licht, als im Plan steht: schwarzer Marmor schluckt es */
const GAIN = 1.65;
/** Auf dieser Höhe liegt der Boden vor einer Wand (wo das Zeichen es nicht sagt: nach der Höhenkarte) */
const LEVEL: Record<string, number> = { Г: 0, С: 0, П: 0, Н: 0, И: 0, К: 0, В: 0, А: 0, Ы: 0, Ж: 1, Э: 2, У: 2, Т: 2, Я: 2, Л: 2, Ц: 2, Й: 2 };
export type Dir = 'n' | 's' | 'w' | 'e';
/** Kacheln, die überall im Haus wiederkehren (jede Etage auf diesem Baukasten bringt ihre eigenen mit) */
export interface Trim {
  /** Kopf hoher Möbel, Fuß unter allem, was erhöht steht, Stirn eines höheren Bodens, Laibung und Schwelle der Türen */
  head: number;
  foot: number | [number, number];
  riser: number;
  jamb: number;
  sill: number;
}

export class HallPlan extends FloorPlan {
  /** einzelne Wandfelder, die anders aussehen: Ort, Himmelsrichtung, aus der man schaut, und das wievielte Feld über dem Boden */
  private readonly fields = new Map<string, number>();
  /** Bodenplatten, die vom Muster ihres Raums abweichen */
  protected readonly slabs = new Map<number, number>();
  /** Zeichen der Treppen – und die der Wände, die auf der Höhe der Halle stehen */
  protected readonly stairs: string = 'ПН';
  protected readonly walls: string = 'XШЩФОо';
  /** So hoch stehen die Wände – und so hoch reicht die über einer Tür */
  protected readonly high: number = TALL;
  protected readonly gate: number = TALL;
  protected readonly trim: Trim = { head: T.E0_HEAD, foot: T.E0_ASHLAR, riser: T.E0_RISER, jamb: T.E0_JAMB, sill: T.E0_BRASS };
  /** was immer gleich brennt */
  readonly fixed: FixedLight[] = [];

  constructor(w: number, d: number, tall = TALL) {
    super(w, d, tall);
    this.box(0, 0, w - 1, d - 1, 'X');
  }

  /** Raum: Boden, Höhe über der Halle (in Vierteln) */
  room(x0: number, z0: number, x1: number, z1: number, ch: string, q = 0): void {
    this.box(x0, z0, x1, z1, ch);
    if (q) this.raise(x0, z0, x1, z1, q);
  }

  /** Wandfeld k (ab dem Boden davor) der Wand (x, z), von `from` aus gesehen */
  field(x: number, z: number, from: Dir, k: number, tex: number): void {
    this.fields.set(`${x},${z},${from},${k}`, tex);
  }

  /** Bodenplatten nach Muster: fn nennt die Kachel (oder nichts) */
  pave(x0: number, z0: number, x1: number, z1: number, fn: number | ((x: number, z: number) => number | undefined)): void {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const t = typeof fn === 'number' ? fn : fn(x, z);
        if (t !== undefined) this.slabs.set(z * this.w + x, t);
      }
    }
  }

  /** Schaufenster: Brüstung und Scheibe */
  glazed(x0: number, z0: number, x1: number, z1: number, base: number, top: number, sprite = 'e0glas'): void {
    this.box(x0, z0, x1, z1, 'ъ');
    this.raise(x0, z0, x1, z1, base * 4);
    this.roof(x0, z0, x1, z1, top);
    const along = x1 > x0;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.props.push({ sprite, x: x + 0.5, y: base + 0.5, z: z + 0.5, w: 1, h: top - base - 0.5, face: along ? [1, 0] : [0, 1], far: true });
  }

  /** Ein Licht, das immer gleich brennt */
  glow(x: number, y: number, z: number, radius: number, col: RGB, k = 1, dir?: [number, number, number], cone = 0.6): void {
    const g = k * GAIN;
    this.fixed.push({ x, y, z, radius, col: [col[0] * g, col[1] * g, col[2] * g], dir, cone: dir ? cone : undefined });
  }

  /** Leuchte in der Decke */
  down(x: number, z: number, col: RGB, radius: number, k = 1): void {
    this.lampCells.add(z * this.w + x);
    this.glow(x + 0.5, this.ceilAt(x, z) - 0.3, z + 0.5, radius, col, k);
  }

  get heights(): string[] {
    // (Wände stehen alle auf der Höhe der Halle: so laufen ihre Felder überall glatt durch)
    const rows: string[] = [];
    for (let z = 0; z < this.d; z++) {
      let row = '';
      for (let x = 0; x < this.w; x++) {
        const f = this.floor(x, z);
        const wall = this.walls.includes(f);
        row += String.fromCharCode(48 + (wall ? 0 : (this.steps.get(z * this.w + x) ?? 0)));
      }
      rows.push(row);
    }
    return rows;
  }

  protected levelAt(x: number, z: number): number {
    return LEVEL[this.floor(x, z)] ?? Math.round((this.steps.get(z * this.w + x) ?? 0) * 0.25);
  }

  /** Feld, das eigens gesetzt ist (siehe field) */
  protected fieldAt(k: number, x: number, z: number, dx: number, dz: number): number | undefined {
    return this.fields.get(`${x},${z},${dz > 0 ? 'n' : dz < 0 ? 's' : dx > 0 ? 'w' : 'e'},${k}`);
  }

  /** So sieht Feld k (ab dem Boden davor) der Wand (x, z) aus, wenn man in Richtung (dx, dz) auf sie schaut */
  protected strata(k: number, x: number, z: number, dx: number, dz: number): number {
    const f = this.floor(x - dx, z - dz);
    const a = dx !== 0 ? z : x;
    const own = this.fieldAt(k, x, z, dx, dz);
    if (own !== undefined) return own;
    const of = (...t: number[]): number => t[Math.max(0, Math.min(t.length - 1, k))];
    switch (f) {
      case 's':
      case 'Ы':
        return k < 1 && f === 's' ? T.TW_CONCRETE : T.TW_CONCRETE_UP;
      case 'l':
        return k < 1 ? T.E0_CAB : T.E0_CAB_UP;
      case 'D':
        return T.E0_JAMB;
      case 'ъ':
      case 'Й':
        return T.E0_JAMB;
      case 'Г':
      case 'П':
      case 'Н': {
        if (k >= 4 && k < 6 && dx !== 0) {
          // Obergaden: hinter den Säulen Pfeiler, dazwischen Fenster in die Nacht
          const b = (z - 22 + 70) % 7;
          return b < 2 ? (k === 4 ? T.E0_PIER : T.E0_PIER_UP) : k === 4 ? (b % 2 ? T.E0_CLERE2 : T.E0_CLERE) : T.E0_CLERE_UP;
        }
        return k === 4 || k === 5 ? T.E0_NERO_UP : of(a % 7 === 5 ? T.E0_DADO2 : T.E0_DADO, T.E0_NERO, T.E0_NERO_UP, T.E0_FRIEZE, 0, 0, T.E0_CORNICE);
      }
      case 'С':
        return of(a % 7 === 5 ? T.E0_DADO2 : T.E0_DADO, T.E0_NERO, T.E0_AISLE_TOP);
      case 'Э':
        return of(T.E0_DADO, a % 3 === 1 ? T.E0_ONYX : T.E0_NERO, T.E0_FRIEZE, T.E0_NERO_UP, T.E0_CORNICE);
      case 'Ж':
        return of(T.E0_LIFT_WALL, T.E0_LIFT_WALL_UP, T.E0_LIFT_TOP);
      case 'И':
        return of(h2(x * 3 + 1, z * 5) < 0.3 ? T.E0_TRELLIS2 : T.E0_TRELLIS, h2(x * 5 + 1, z * 3) < 0.4 ? T.E0_IVY : T.E0_IRON, T.E0_IRON, T.E0_IRON, T.E0_IRON);
      case 'К':
        return of(T.E0_ROSEWOOD, T.E0_ROSEWOOD_UP, T.E0_ROSEWOOD_UP);
      case 'Л':
        return of(T.E0_FLORA, T.E0_FLORA_UP);
      case 'В':
        return of(T.E0_BURL, T.E0_BURL_UP, T.E0_SKYLINE, T.E0_BURL_UP);
      case 'А':
        return of(T.E0_JADE, T.E0_JADE_UP, T.E0_JADE_UP);
      case 'Ц':
        return of(T.E0_GUARD, T.E0_GUARD_UP);
      case 'Я':
        return of(T.E0_PORTAL, a % 4 === 0 ? T.E0_PORTAL_UP : T.E0_GRANITE_UP, T.E0_PORTAL_TOP);
      default:
        return this.outside(k, x, z, dx, dz);
    }
  }

  /** Was man von der Straße aus sieht: im Norden den Turm, im Süden und an den Enden die Häuser gegenüber */
  private outside(k: number, x: number, z: number, dx: number, dz: number): number {
    if (dz < 0) {
      const pier = Math.abs(x - 31.5) % 4 < 1;
      if (this.floor(x, z) === 'Я') {
        // die Front über dem Vordach: ein Band für die Leuchtschrift, dann Pfeiler und Fenster bis unter die Krone
        if (k <= 4) return T.E0_SIGNBAND;
        if (k === 5) return T.E0_ZIGZAG;
      } else {
        if (k === 0) return T.E0_GRANITE;
        if (k === 1) return pier ? T.E0_GRANITE_UP : [T.E0_DISPLAY, T.E0_DISPLAY2][Math.floor(x / 4) & 1];
        if (k === 2) return T.E0_ZIGZAG;
        if (k >= FRONT - 3) return T.E0_CROWN;
      }
      if (k >= SPIRE - 4) return T.E0_CROWN;
      return pier ? T.E0_SHAFT_EXT : h2(x * 7 + k * 3, k * 11 + 5) < 0.34 ? (h2(x + k, k) < 0.5 ? T.E0_WIN_LIT : T.E0_WIN_LIT2) : T.E0_WIN_DARK;
    }
    if (dx !== 0 && this.floor(x, z) === 'Я') return k <= 4 ? T.E0_SIGNBAND : k === 5 ? T.E0_ZIGZAG : T.E0_SHAFT_EXT;
    const block = dx !== 0 ? 3 : Math.floor(x / 6);
    if (dx !== 0 && z < 70 && k === 0) return T.E0_GRANITE;
    if (k === 0) return [T.E0_SHOP_BAR, T.E0_SHOP_PAWN, T.E0_SHUTTER, T.E0_SHOP_DINER][dx !== 0 ? 2 : (Math.floor(x / 3) + block) % 4];
    if (k === 1) return T.E0_AWNING;
    return h2(x * 5 + k, z + k * 7) < 0.3 ? T.E0_BRICK_LIT : h2(x * 3 + k * 5, z) < 0.6 ? T.E0_BRICK_WIN : T.E0_BRICK;
  }

  /** Sturz über einem Durchgang und Wand über einem Möbel: die Felder der Wand dahinter, ab der Höhe y (gezählt ab `base`) */
  protected over(y: number, base: number, top = this.high): Seg[] {
    const out: Seg[] = [];
    for (let k = Math.floor(y + 1e-4); k < top; k++) out.push({ y0: Math.max(y, k) - base, y1: Math.min(k + 1, top) - base, tex: (x, z, dx, dz) => this.strata(k - this.levelAt(x - dx, z - dz), x, z, dx, dz) });
    return out;
  }

  protected refit(ch: string, ceil: number, base: number): Partial<CellType> | null {
    // (die Decke hängt über dem oberen Ende einer Treppe; unter freiem Himmel gibt es keine)
    const foot = base + (this.stairs.includes(ch) ? 0.5 : 0);
    const y = ceil === 0 ? 0 : ceil - foot;
    return { ceil: y, lintel: ceil === 0 ? undefined : this.over(ceil, foot, ch === 'Я' ? SPIRE : ch === 'Й' ? FRONT : ch === 'D' ? this.gate : this.high), ...(ch === 'D' ? { floorTex: this.trim.sill, ceilTex: this.trim.jamb } : {}) };
  }

  /** Decke über (x, z) */
  protected ceiling(x: number, z: number): number {
    const lamp = this.lampCells.has(z * this.w + x);
    const own = this.roofTex.get(z * this.w + x);
    if (own !== undefined) return own;
    switch (this.floor(x, z)) {
      case 'С':
        return lamp ? T.E0_AISLE_LAMP : T.E0_AISLE_CEIL;
      case 'Ж':
        return lamp ? T.E0_LIFT_LAMP : T.E0_LIFT_CEIL;
      case 'И':
        return h2(x * 3, z * 7) < 0.12 ? T.E0_GLASSROOF2 : T.E0_GLASSROOF;
      case 'К':
      case 'В':
        return lamp ? T.E0_WOOD_LAMP : T.E0_WOOD_CEIL;
      case 'Л':
      case 'Ц':
        return lamp ? T.E0_TIN_LAMP : T.E0_TIN;
      case 'А':
        return lamp ? T.E0_CREAM_LAMP : T.E0_CREAM_CEIL;
      case 'Я':
        return lamp ? T.E0_CANOPY_LAMP : T.E0_CANOPY;
      case 'ъ':
        return this.trim.jamb;
      default:
        return lamp ? T.E0_COFFER_LAMP : (x + z) % 2 ? T.E0_COFFER : T.E0_COFFER2;
    }
  }

  /** Boden: Platten nach pave(), sonst sein Muster; die Decke aus der Liste der Zeichen */
  protected open(ch: string, floorTex: Tex, o: Partial<CellType> = {}): CellType {
    return {
      solid: false,
      height: 0,
      floorTex: (x, z, dx, dz) => this.slabs.get(z * this.w + x) ?? (typeof floorTex === 'function' ? floorTex(x, z, dx, dz) : floorTex),
      ceilTex: (x, z) => this.ceiling(x, z),
      riserTex: this.trim.riser,
      ...(this.refit(ch, TALL_CEIL[ch], 0) as { ceil: number }),
      ...o,
    };
  }

  /** Wand: Feld über Feld; ohne eigenes Muster nach strata() */
  protected wall(height: number, tex?: (k: number, x: number, z: number, dx: number, dz: number) => number): CellType {
    return {
      solid: true,
      height,
      ceil: 0,
      segs: Array.from({ length: Math.ceil(height) }, (_, k) => ({
        y0: k,
        y1: Math.min(height, k + 1),
        tex: (x: number, z: number, dx: number, dz: number) => (tex ? tex(k, x, z, dx, dz) : this.strata(k - this.levelAt(x - dx, z - dz), x, z, dx, dz)),
      })),
    };
  }

  protected sides(height: number, side: Tex, head: number): Seg[] {
    return height > 1 ? [{ y0: 0, y1: 1, tex: side }, { y0: 1, y1: height, tex: head }] : [{ y0: 0, y1: height, tex: side }];
  }

  /** Möbel: seine Seiten, seine Oberseite – und darüber die Decke des Raums */
  protected block(height: number, side: Tex, topTex: Tex, o: Partial<CellType> = {}, head: number = this.trim.head): CellType {
    return {
      solid: true,
      height,
      ceil: 0,
      segs: this.sides(height, side, head),
      topTex,
      footTex: this.trim.foot,
      roofTex: (x, z) => this.ceiling(x, z),
      roofY: (x, z) => this.ceilAt(x, z),
      lintel: this.over(0, 0),
      shade: 0,
      ...o,
    };
  }

  protected extra(out: Record<string, CellType>): void {
    const open = this.open.bind(this),
      wall = this.wall.bind(this),
      block = this.block.bind(this),
      sides = this.sides.bind(this);
    /** Möbel unter freiem Himmel: ohne Decke darüber */
    const outdoor = (height: number, side: Tex, topTex: Tex): CellType => ({ solid: true, height, ceil: 0, segs: sides(height, side, T.E0_VAN_HEAD), topTex, shade: 1 });
    const hall: Tex = (x, z) => ((x >> 1) + (z >> 1)) % 2 === 0 ? T.E0_HALL : T.E0_HALL2;

    Object.assign(out, {
      B: block(0.5, T.TW_CRATE, T.TW_CRATE_TOP),
      X: wall(TALL),
      // (Säulen tragen ihr Kapitell dort, wo die Decke hängt, unter der man steht)
      Ш: wall(TALL, (k, x, z, dx, dz) => {
        const at = this.levelAt(x - dx, z - dz);
        const n = Math.floor(this.ceilAt(x - dx, z - dz) - at + 0.01),
          q = k - at;
        return q <= 0 ? T.E0_COL_BASE : q >= n ? T.E0_COL_TOP : q === n - 1 ? T.E0_COL_CAP : q === 3 ? T.E0_COL_RING : T.E0_COL;
      }),
      Щ: wall(6, (k) => (k <= 2 ? T.E0_COL_BASE : k === 5 ? T.E0_COL_CAP : k === 4 ? T.E0_COL_RING : T.E0_COL)),
      Ф: wall(FRONT),
      О: wall(9),
      о: wall(12),
      Г: open('Г', hall),
      С: open('С', hall),
      Э: open('Э', (x, z) => ((x + z) % 2 === 0 ? T.E0_ONYX_FLOOR : T.E0_ONYX_FLOOR2)),
      Ж: open('Ж', (x, z) => ((x + z) % 2 === 0 ? T.E0_LIFT_FLOOR : T.E0_LIFT_FLOOR2)),
      У: open('У', (x, z) => (h2(x * 3 + 7, z * 5 + 1) < 0.16 ? T.E0_ASPHALT2 : T.E0_ASPHALT), { riserTex: T.E0_KERB }),
      Т: open('Т', (x, z) => (h2(x * 7 + 2, z * 3 + 1) < 0.2 ? T.E0_PAVING2 : T.E0_PAVING), { riserTex: T.E0_KERB }),
      Я: open('Я', (x, z) => ((x + z) % 2 === 0 ? T.E0_ONYX_FLOOR : T.E0_ONYX_FLOOR2)),
      И: open('И', (x, z) => ((x + z) % 2 === 0 ? T.E0_MOSAIC : T.E0_MOSAIC2)),
      К: open('К', T.E0_HERRING),
      Л: open('Л', (x, z) => ((x + z) % 2 === 0 ? T.E0_MOSAIC : T.E0_FLORA_FLOOR)),
      В: open('В', (x, z) => ((x + z) % 2 === 0 ? T.E0_TERRAZZO : T.E0_TERRAZZO2)),
      А: open('А', (x, z) => ((x + z) % 2 === 0 ? T.E0_CHECK : T.E0_CHECK2)),
      Ц: open('Ц', T.E0_LINO),
      П: open('П', T.E0_TREAD, { stair: [0, 1], riserTex: T.E0_STAIRFRONT }),
      Н: open('Н', T.E0_TREAD, { stair: [0, -1], riserTex: T.E0_STAIRFRONT }),
      Ы: open('Ы', T.TW_STAIR_FLOOR),
      Й: open('Й', T.E0_ONYX_FLOOR2),
      ъ: block(0.5, T.E0_SILL, T.E0_BRASS),
      ф: block(0.5, T.E0_BASIN, T.WATER),
      б: block(0.5, T.E0_BED, (x, z) => (h2(x * 7, z * 3) < 0.5 ? T.E0_BED_TOP : T.E0_BED_TOP2)),
      к: block(0.5, T.E0_KIOSK, (x, z) => ((x + z) % 2 ? T.E0_KIOSK_TOP : T.E0_KIOSK_TOP2)),
      в: block(1.25, (x, z) => ((x + z) % 2 ? T.E0_PRESS : T.E0_PRESS2), T.E0_WOODTOP),
      и: block(0.5, T.E0_INFO, T.E0_INFO_TOP),
      р: block(0.5, T.E0_BALUSTER, T.E0_RAIL),
      с: block(0.5, T.E0_CLUB, T.E0_CLUB_TOP),
      т: block(0.5, T.E0_TABLE, T.E0_TABLE_TOP),
      й: block(1, T.E0_PLINTH, T.E0_RAIL),
      я: block(0.5, (x, z) => ((x + z) % 2 ? T.E0_TRUNK : T.E0_TRUNK2), T.E0_TRUNK_TOP),
      г: block(0.5, T.E0_COUNTER, T.E0_WOODTOP),
      ю: block(1.25, (x, z) => ((x + z) % 2 ? T.E0_COATS : T.E0_COATS2), T.E0_WOODTOP),
      п: block(1.5, T.E0_BOOTH, T.E0_WOODTOP),
      з: block(0.5, T.E0_BENCH, T.E0_BENCH_TOP),
      а: block(1.25, (x, z, dx) => (dx !== 0 ? [T.E0_AUTO, T.E0_AUTO2, T.E0_AUTO3][z % 3] : [T.E0_AUTO, T.E0_AUTO2, T.E0_AUTO3][x % 3]), T.E0_CHROME_TOP, {}, T.E0_AUTO_HEAD),
      н: block(0.5, T.E0_BISTRO, T.E0_BISTRO_TOP),
      ё: block(0.5, T.E0_CHROME, T.E0_CHROME_TOP),
      л: block(0.5, (x, z) => ((x + z) % 2 ? T.E0_CRATES : T.E0_CRATES2), T.E0_CRATES_TOP),
      у: block(0.5, T.E0_BINDING, T.E0_BINDING_TOP),
      ц: block(0.5, T.E0_DESK, (x, z) => ((x + z) % 2 ? T.E0_DESK_TOP : T.E0_DESK_TOP2)),
      ы: block(1.25, (x, z) => ((x + z) % 2 ? T.E0_CRT : T.E0_CRT2), T.E0_CHROME_TOP, {}, T.E0_VAN_HEAD),
      ш: block(1, T.F4_LOCKER, T.F4_LOCKER_TOP),
      э: block(0.5, T.E0_SHINE, T.E0_CLUB_TOP),
      // (das Taxi steht nach Westen: vorn die Haube, dann die Kabine, hinten der Kofferraum)
      ж: outdoor(0.5, (_x, _z, dx) => (dx > 0 ? T.E0_TAXI_FRONT : dx < 0 ? T.E0_TAXI_BACK : T.E0_TAXI_END), T.E0_TAXI_HOOD),
      ҝ: outdoor(1, (_x, _z, dx) => (dx !== 0 ? T.E0_TAXI_WIND : T.E0_TAXI_SIDE), T.E0_TAXI_TOP),
      ч: outdoor(1.25, (x, _z, dx) => (dx > 0 ? T.E0_VAN_FRONT : dx < 0 ? T.E0_VAN_BACK : x % 2 ? T.E0_VAN_SIDE : T.E0_VAN_SIDE2), T.E0_VAN_TOP),
      х: outdoor(0.5, T.E0_BOLLARD, T.E0_RAIL),
    } satisfies Record<string, CellType>);
  }
}

/** Requisit flach auf dem Boden */
export const onFloor = (P: PropDef[], sprite: string, x: number, y: number, z: number, w: number, rot = 0, o: Partial<PropDef> = {}): void => {
  P.push({ sprite, x, y: y + 0.012, z, w, flat: true, rot, ...o });
};
