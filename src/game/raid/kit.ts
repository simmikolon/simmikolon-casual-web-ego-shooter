// Baukasten der Konzernzentrale ACHERON (Modus Überfall): ein modernes Haus, in dem jeder Raum nach seinem Boden gekleidet ist –
// Paneele, Filz, Eiche, Moos, Glas, Epoxid, Stahl. Er steht auf dem allgemeinen Baukasten (tower/kit.ts) und bringt mit, was es
// nur hier gibt: Räume verschiedener Höhe bis acht Meter, Säulen, Scheiben, durch die man schießt, festes Licht in Mengen.
//
// Der Plan (acheron.ts) nennt alles beim Namen: Böden aus F (zeichen.ts), Möbel und Wände aus M. Möbel von einem halben Schritt
// versperren den Weg, halten aber keine Kugel auf; Hecke, Stellwand, Schrank, Stele sind einen Schritt und höher – Deckung.
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { FixedLight } from '../arena-def';
import { type CellType, type Seg, type Tex, h2 } from '../arena';
import { type DoorKind, FloorPlan } from '../tower/kit';
import { F, SITE_CEIL } from './zeichen';

/** So hoch stehen die Wände; die Fassade und die Häuser gegenüber ragen höher */
const TALL = 8,
  FRONT = 15;
/** So viel heller brennt festes Licht, als im Plan steht */
const GAIN = 1.5;
type Dir = 'n' | 's' | 'w' | 'e';

/** Wände, Säulen und Möbel */
export const M = {
  wand: 'X',
  fassade: 'Ф',
  gegenueber: 'О',
  saeule: 'Ш',
  stahlsaeule: 'Щ',
  /** freistehende Wand voller Moos: hinter dem Empfang */
  moos: 'Ъ',
  /** der Mantel des Reaktors */
  mantel: 'Ю',
  scheibe: 'ъ',
  // ---- einen halben Schritt hoch
  tisch: 'd',
  tresen: 'r',
  kuebel: 'g',
  becken: 'u',
  sofa: 'o',
  insel: 'J',
  holztisch: 'T',
  werkbank: 'Y',
  liege: 'Z',
  beet: 'V',
  pult: 'R',
  kiste: 'B',
  rohre: 'C',
  sperre: 'I',
  sockel: 'P',
  auto: 'x',
  // ---- Deckung
  hecke: 'H',
  stellwand: 'j',
  spind: 'k',
  kaffee: 'v',
  rack: 'E',
  kuehlschrank: 'y',
  usv: 'N',
  stele: 'S',
  kabine: 'K',
} as const;

/** Kacheln einer Wand, vom Boden davor aus: Feld für Feld nach oben, das letzte wiederholt sich */
type Face = (a: number, k: number, x: number, z: number) => number;
const of =
  (...t: number[]): Face =>
  (_a, k) =>
    t[Math.min(t.length - 1, k)];
const FACES: Record<string, Face> = {
  [F.atrium]: (a, k) => (k === 0 ? (a % 6 === 2 ? T.AC_PANEL2 : T.AC_PANEL) : k === 2 || k === 5 ? T.AC_PANEL_TOP : T.AC_PANEL_UP),
  [F.lounge]: (a, k) => (a % 9 < 3 ? (k === 0 ? (a % 2 ? T.AC_MOSS : T.AC_MOSS2) : T.AC_MOSS_UP) : k === 0 ? T.AC_SLAT : T.AC_SLAT_UP),
  [F.seite]: of(T.AC_BETON, T.AC_BETON_UP, T.AC_BETON_UP),
  [F.schleuse]: of(T.AC_SLUICEW, T.AC_SLUICEW_UP),
  [F.buero]: (a, k, x, z) => (k ? T.AC_FELT_UP : h2(x * 3 + 1, z * 5) < 0.2 ? T.AC_FELT2 : T.AC_FELT),
  [F.gang]: (a, k) => (k === 0 ? (a % 5 === 2 ? T.AC_PIN : T.AC_PANEL) : T.AC_PANEL_UP),
  [F.konferenz]: (a, k) => (k ? T.AC_FELT_UP : a % 3 === 1 ? T.AC_PIN : T.AC_FELT),
  [F.kueche]: (a, k) => (k ? T.AC_SLAT_UP : T.AC_SLAT),
  [F.chef]: (a, k) => (a % 7 === 3 ? (k ? T.AC_MOSS_UP : T.AC_MOSS) : k ? T.AC_SLAT_UP : T.AC_SLAT),
  [F.labor]: (a, k, x, z) => (k === 1 && a % 5 === 2 ? T.AC_LAB_LIGHT : k ? T.AC_LAB_UP : h2(x * 5 + 2, z * 3) < 0.26 ? T.AC_LAB2 : h2(x * 7, z * 5 + 3) < 0.3 ? T.AC_LAB_CAB : T.AC_LAB),
  [F.hydro]: of(T.AC_HYDROW, T.AC_HYDROW_UP),
  [F.sektion]: (a, k) => (k ? T.AC_OPW_UP : a % 4 === 1 ? T.AC_XRAY : T.AC_OPW),
  [F.kalt]: (a, k) => (k ? T.AC_LAB_UP : a % 3 === 1 ? T.AC_LAB2 : T.AC_LAB),
  [F.server]: (a, k) => (a % 6 === 2 ? T.AC_CABLE : k ? T.AC_DARKW_UP : a % 6 === 5 ? T.AC_DARKW2 : T.AC_DARKW),
  [F.warte]: (a, k) => (k ? T.AC_DARKW_UP : a % 4 === 1 ? T.AC_DARKW2 : T.AC_DARKW),
  [F.strom]: (a, k) => (a % 5 === 1 ? T.AC_CABLE : k ? T.AC_BETON_UP : T.AC_BETON2),
  [F.kern]: (a, k) => (k === 0 ? (a % 4 === 1 ? T.AC_STEELW2 : T.AC_STEELW) : a % 4 === 1 ? T.AC_STEELW_TOP : T.AC_STEELW_UP),
  [F.nische]: of(T.AC_CAPS, T.AC_CAPS_UP, T.AC_STEELW_UP),
  [F.steg]: of(T.AC_STEELW, T.AC_STEELW_UP),
  [F.kuehl]: of(T.AC_STEELW, T.AC_STEELW_UP),
  [F.schacht]: (a, k) => (k ? T.AC_BETON_UP : T.AC_SHAFT),
  [M.scheibe]: of(T.AC_JAMB),
  D: of(T.AC_JAMB),
};
/** Decken, und wie eine Leuchte darin aussieht */
const CEILS: Record<string, [number, number]> = {
  [F.atrium]: [T.AC_CEIL, T.AC_CEIL_LAMP],
  [F.lounge]: [T.AC_CEIL_OAK, T.AC_CEIL_OAK_LAMP],
  [F.seite]: [T.AC_CEIL, T.AC_CEIL_LINE_Z],
  [F.schleuse]: [T.AC_CEIL_STEEL, T.AC_CEIL_LAB_LAMP],
  [F.buero]: [T.AC_CEIL_OPEN, T.AC_CEIL_OPEN_LAMP],
  [F.gang]: [T.AC_CEIL_OPEN2, T.AC_CEIL_OPEN_LAMP],
  [F.konferenz]: [T.AC_CEIL, T.AC_CEIL_LINE_X],
  [F.kueche]: [T.AC_CEIL_OAK, T.AC_CEIL_OAK_LAMP],
  [F.chef]: [T.AC_CEIL_OAK, T.AC_CEIL_OAK_LAMP],
  [F.labor]: [T.AC_CEIL_LAB, T.AC_CEIL_LAB_LAMP],
  [F.hydro]: [T.AC_CEIL_OPEN, T.AC_CEIL_GROW],
  [F.sektion]: [T.AC_CEIL_LAB, T.AC_CEIL_LAB_LAMP],
  [F.kalt]: [T.AC_CEIL_LAB, T.AC_CEIL_LAB_LAMP],
  [F.server]: [T.AC_CEIL_DARK, T.AC_CEIL_DARK_LED],
  [F.warte]: [T.AC_CEIL_DARK, T.AC_CEIL_DARK_LED],
  [F.strom]: [T.AC_CEIL_OPEN2, T.AC_CEIL_OPEN_LAMP],
  [F.kern]: [T.AC_CEIL_STEEL, T.AC_CEIL_STEEL],
  [F.nische]: [T.AC_CEIL_STEEL, T.AC_CEIL_STEEL],
  [F.steg]: [T.AC_CEIL_STEEL, T.AC_CEIL_STEEL],
  [F.kuehl]: [T.AC_CEIL_STEEL, T.AC_CEIL_STEEL],
  [F.schacht]: [T.AC_CEIL_OPEN2, T.AC_CEIL_OPEN_LAMP],
  [M.scheibe]: [T.AC_JAMB, T.AC_JAMB],
  D: [T.AC_JAMB, T.AC_JAMB],
};
/** Fußleiste, wo eine Decke tiefer hängt als die nebenan: ihr Rand und die Fläche darüber */
const EDGE: Record<string, number> = { [F.buero]: T.AC_LINTEL, [F.gang]: T.AC_LINTEL, [F.server]: T.AC_LINTEL, [F.warte]: T.AC_LINTEL, [F.nische]: T.AC_LINTEL, [F.hydro]: T.AC_LINTEL };

export class SitePlan extends FloorPlan {
  /** einzelne Wandfelder, die anders aussehen: Ort, Himmelsrichtung, aus der man schaut, und das wievielte Feld über dem Boden */
  private readonly fields = new Map<string, number>();
  /** Bodenplatten, die vom Muster ihres Raums abweichen */
  private readonly slabs = new Map<number, number>();
  /** was immer gleich brennt */
  readonly fixed: FixedLight[] = [];

  constructor(w: number, d: number) {
    super(w, d, TALL);
    this.box(0, 0, w - 1, d - 1, M.wand);
  }

  /** Raum: Boden, Höhe (in Vierteln) – und eine eigene Deckenhöhe, wenn sie vom Üblichen abweicht */
  room(x0: number, z0: number, x1: number, z1: number, ch: string, q = 0, top?: number): void {
    this.box(x0, z0, x1, z1, ch);
    if (q) this.raise(x0, z0, x1, z1, q);
    if (top !== undefined) this.roof(x0, z0, x1, z1, top);
  }

  /** Wandfelder (x0..x1, z0..z1), von `from` aus gesehen: Kachel für Feld k über dem Boden davor */
  field(x0: number, z0: number, x1: number, z1: number, from: Dir, k: number, tex: number | ((i: number) => number)): void {
    let i = 0;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.fields.set(`${x},${z},${from},${k}`, typeof tex === 'number' ? tex : tex(i++));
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

  /** Scheibe über einer Brüstung: man sieht hindurch, und Kugeln gehen durch */
  glazed(x0: number, z0: number, x1: number, z1: number, top: number, sprite = 'acscheibe'): void {
    this.box(x0, z0, x1, z1, M.scheibe);
    this.roof(x0, z0, x1, z1, top);
    const along = x1 > x0;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.props.push({ sprite, x: x + 0.5, y: 0.5, z: z + 0.5, w: 1, h: top - 0.5, face: along ? [1, 0] : [0, 1] });
  }

  /** Tür: `top` ist ihre Höhe */
  gate(x0: number, z0: number, x1: number, z1: number, kind: DoorKind, top = 1.5): void {
    this.leaf(x0, z0, x1, z1, kind, top);
  }

  /** Ein Licht, das immer gleich brennt; mit `dir` ein Strahler */
  glow(x: number, y: number, z: number, radius: number, col: RGB, k = 1, dir?: [number, number, number], cone = 0.6): void {
    const g = k * GAIN;
    this.fixed.push({ x, y, z, radius, col: [col[0] * g, col[1] * g, col[2] * g], dir, cone: dir ? cone : undefined });
  }

  /** Leuchte in der Decke */
  down(x: number, z: number, col: RGB, radius: number, k = 1): void {
    this.lampCells.add(z * this.w + x);
    this.glow(x + 0.5, this.ceilAt(x, z) - 0.3, z + 0.5, radius, col, k);
  }

  /** Leuchten im Raster; `skip` lässt welche aus (dort brennt keine mehr) */
  downs(x0: number, z0: number, x1: number, z1: number, sx: number, sz: number, col: RGB, radius: number, k = 1, skip: (x: number, z: number) => boolean = () => false): void {
    for (let z = z0; z <= z1; z += sz) for (let x = x0; x <= x1; x += sx) if (!skip(x, z)) this.down(x, z, col, radius, k);
  }

  /** So hoch liegt der Boden dieser Zelle */
  ground(x: number, z: number): number {
    return (this.steps.get(z * this.w + x) ?? 0) * 0.25;
  }

  get heights(): string[] {
    const rows: string[] = [];
    for (let z = 0; z < this.d; z++) {
      let row = '';
      for (let x = 0; x < this.w; x++) {
        const wall = 'XФОШЩЪЮ'.includes(this.floor(x, z));
        row += String.fromCharCode(48 + (wall ? 0 : (this.steps.get(z * this.w + x) ?? 0)));
      }
      rows.push(row);
    }
    return rows;
  }

  /** So sieht Feld k der Wand (x, z) aus, wenn man in Richtung (dx, dz) auf sie schaut */
  private strata(k: number, x: number, z: number, dx: number, dz: number): number {
    const own = this.fields.get(`${x},${z},${dz > 0 ? 'n' : dz < 0 ? 's' : dx > 0 ? 'w' : 'e'},${k}`);
    if (own !== undefined) return own;
    const f = this.floor(x - dx, z - dz);
    if (f === F.platz) return this.front(k, x, z, dz);
    return (FACES[f] ?? FACES[F.seite])(dx !== 0 ? z : x, Math.max(0, k), x, z);
  }

  /** Was man vom Vorplatz sieht: die Fassade des Hauses – und rundum die Nachbarn, bei denen nachts noch jemand arbeitet */
  private front(k: number, x: number, z: number, dz: number): number {
    if (dz < 0) return k % 4 === 3 ? T.AC_FAC_BAND : h2(x * 7 + k * 3, k * 11 + 5) < 0.2 ? T.AC_FAC_LIT : h2(x + k, k * 3) < 0.4 ? T.AC_FAC_DARK : T.AC_FAC;
    return k === 0 ? T.AC_BETON : k % 5 === 4 ? T.AC_BETON_UP : h2(x * 3 + k * 5, z * 7 + k) < 0.16 ? T.AC_FAC_LIT : T.AC_FAC_DARK;
  }

  /** Sturz: die Wand über einer niedrigeren Decke, ab der Höhe y (gezählt ab `base`) */
  private over(y: number, base: number, edge: number | undefined, top = TALL): Seg[] {
    const out: Seg[] = [];
    for (let k = Math.floor(y + 1e-4); k < top; k++) {
      out.push({ y0: Math.max(y, k) - base, y1: Math.min(k + 1, top) - base, tex: edge !== undefined && k <= y + 0.01 ? edge : (x, z, dx, dz) => this.strata(k, x, z, dx, dz) });
    }
    return out;
  }

  protected refit(ch: string, ceil: number, base: number): Partial<CellType> | null {
    return {
      ceil: ceil === 0 ? 0 : ceil - base,
      lintel: ceil === 0 ? undefined : this.over(ceil, base, EDGE[ch], ch === 'D' ? FRONT : TALL),
      ...(ch === 'D' ? { floorTex: T.AC_HAZARD, ceilTex: T.AC_JAMB } : {}),
    };
  }

  protected extra(out: Record<string, CellType>): void {
    const W = this.w;
    const ceilTex = (x: number, z: number): number => {
      const f = this.floor(x, z),
        lamp = this.lampCells.has(z * W + x);
      const own = this.roofTex.get(z * W + x);
      if (own !== undefined && !lamp) return own;
      if (!lamp && (f === F.buero || f === F.schacht) && h2(x, z >> 3) < 0.2) return T.AC_CEIL_OPEN2;
      return (CEILS[f] ?? CEILS[F.seite])[lamp ? 1 : 0];
    };
    const open = (ch: string, floorTex: Tex, o: Partial<CellType> = {}): CellType => ({
      solid: false,
      height: 0,
      floorTex: (x, z, dx, dz) => this.slabs.get(z * W + x) ?? (typeof floorTex === 'function' ? floorTex(x, z, dx, dz) : floorTex),
      ceilTex,
      riserTex: T.AC_STEELW2,
      ...(this.refit(ch, SITE_CEIL[ch], 0) as { ceil: number }),
      ...o,
    });
    const wall = (height: number, tex?: (k: number, x: number, z: number, dx: number, dz: number) => number): CellType => ({
      solid: true,
      height,
      ceil: 0,
      segs: Array.from({ length: height }, (_, k) => ({ y0: k, y1: k + 1, tex: (x: number, z: number, dx: number, dz: number) => (tex ? tex(k, x, z, dx, dz) : this.strata(k, x, z, dx, dz)) })),
    });
    const block = (height: number, side: Tex, topTex: Tex, head: Tex = side): CellType => ({
      solid: true,
      height,
      ceil: 0,
      segs: height > 1 ? [{ y0: 0, y1: 1, tex: side }, { y0: 1, y1: height, tex: head }] : [{ y0: 0, y1: height, tex: side }],
      topTex,
      footTex: T.AC_STEELW,
      roofTex: ceilTex,
      roofY: (x, z) => this.ceilAt(x, z),
      lintel: this.over(0, 0, undefined),
      shade: 0,
    });
    /** Möbel unter freiem Himmel: ohne Decke darüber */
    const outdoor = (height: number, side: Tex, topTex: Tex): CellType => ({ solid: true, height, ceil: 0, segs: [{ y0: 0, y1: height, tex: side }], topTex, shade: 1 });
    /** in Reihen: von Süden und Norden die Stirn, sonst die Front (oder umgekehrt) */
    const column = (base: number, up: number, cap: number) => (k: number, x: number, z: number, dx: number, dz: number): number => {
      const n = Math.floor(this.ceilAt(x - dx, z - dz) + 0.01);
      return k === 0 ? base : k >= n - 1 ? cap : up;
    };
    const mix =
      (a: number, b: number, p: number): Tex =>
      (x, z) =>
        h2(x * 7 + 2, z * 3 + 1) < p ? b : a;

    Object.assign(out, {
      [M.wand]: wall(TALL),
      [M.fassade]: wall(FRONT),
      [M.gegenueber]: wall(12),
      [M.saeule]: wall(TALL, column(T.AC_COL, T.AC_COL_UP, T.AC_COL_TOP)),
      [M.stahlsaeule]: wall(TALL, column(T.AC_DCOL, T.AC_DCOL_UP, T.AC_DCOL_UP)),
      [M.moos]: wall(TALL, (k, x, z, dx, dz) => (dz === 0 ? T.AC_PANEL_UP : k === 0 ? (x % 2 ? T.AC_MOSS : T.AC_MOSS2) : k < 4 ? T.AC_MOSS_UP : T.AC_PANEL_UP)),
      [M.mantel]: wall(TALL, (k) => (k === 0 || k === 6 ? T.AC_COREW : k === 7 || k === 3 ? T.AC_COREW_CAP : T.AC_COREW_UP)),
      // ---- Böden
      [F.platz]: open(F.platz, (x, z) => (z === 89 ? T.AC_PLAZA_LED : (x + z) % 3 ? T.AC_PLAZA : T.AC_PLAZA2)),
      [F.atrium]: open(F.atrium, (x, z) => ((x >> 1) + (z >> 1)) % 2 ? T.AC_TERRA : T.AC_TERRA2),
      [F.lounge]: open(F.lounge, T.AC_OAKF),
      [F.seite]: open(F.seite, T.AC_TERRA2),
      [F.schleuse]: open(F.schleuse, T.AC_SLUICEF),
      [F.buero]: open(F.buero, (x, z) => (h2(x, z) < 0.5 ? T.AC_CARPET : T.AC_CARPET2)),
      [F.gang]: open(F.gang, T.AC_CARPET_LANE),
      [F.konferenz]: open(F.konferenz, T.AC_CARPET2),
      [F.kueche]: open(F.kueche, T.AC_HEX),
      [F.chef]: open(F.chef, T.AC_OAKF),
      [F.labor]: open(F.labor, mix(T.AC_LABF, T.AC_LABF2, 0.24)),
      [F.hydro]: open(F.hydro, T.AC_GRATING),
      [F.sektion]: open(F.sektion, T.AC_OPF),
      [F.kalt]: open(F.kalt, mix(T.AC_LABF2, T.AC_LABF, 0.4)),
      [F.server]: open(F.server, mix(T.AC_RAISED, T.AC_RAISED2, 0.4)),
      [F.warte]: open(F.warte, T.AC_CARPET),
      [F.strom]: open(F.strom, T.AC_DECK2),
      [F.kern]: open(F.kern, mix(T.AC_DECK, T.AC_DECK2, 0.3)),
      [F.nische]: open(F.nische, T.AC_DECK2),
      [F.steg]: open(F.steg, T.AC_DECK_GLOW),
      [F.kuehl]: open(F.kuehl, T.WATER, { water: true }),
      [F.schacht]: open(F.schacht, T.AC_DECK2),
      [M.scheibe]: { ...block(0.5, (x, z, dx, dz) => (this.floor(x - dx, z - dz) === F.platz ? T.AC_FAC : this.strata(0, x, z, dx, dz)), T.AC_SILL), lintel: this.over(0, 0, undefined, FRONT) },
      // ---- Möbel
      [M.tisch]: block(0.5, T.AC_DESK, (x, z) => [T.AC_DESK_TOP, T.AC_DESK_TOP2, T.AC_DESK_TOP, T.AC_DESK_TOP3, T.AC_DESK_TOP2][Math.floor(h2(x * 11 + 5, z * 13 + 3) * 5)]),
      [M.tresen]: block(0.5, T.AC_COUNTER, T.AC_COUNTER_TOP),
      [M.kuebel]: block(0.5, T.AC_PLANTER, mix(T.AC_SOIL, T.AC_SOIL2, 0.5)),
      [M.becken]: block(0.5, T.AC_BASIN, T.WATER),
      [M.sofa]: block(0.5, T.AC_SOFA, T.AC_SOFA_TOP),
      [M.insel]: block(0.5, T.AC_ISLAND, T.AC_ISLAND_TOP),
      [M.holztisch]: block(0.5, T.AC_TABLE, T.AC_TABLE_TOP),
      [M.werkbank]: block(0.5, T.AC_BENCH, (x, z) => [T.AC_BENCH_TOP, T.AC_BENCH_TOP2, T.AC_BENCH_TOP3][Math.floor(h2(x * 5 + 1, z * 9 + 4) * 3)]),
      [M.liege]: block(0.5, T.AC_OPT, T.AC_OPT_TOP),
      [M.beet]: block(0.5, T.AC_HYDRO, mix(T.AC_HYDRO_TOP, T.AC_HYDRO_TOP2, 0.22)),
      [M.pult]: block(0.5, T.AC_CONSOLE, T.AC_CONSOLE_TOP),
      [M.kiste]: block(0.5, T.AC_CRATE, T.AC_CRATE_TOP),
      [M.rohre]: block(0.5, T.AC_PIPES, T.AC_PIPES_TOP),
      [M.sperre]: block(0.5, T.AC_TURN, T.AC_TURN_TOP),
      [M.sockel]: block(0.5, T.AC_CONSOLE, T.AC_SILL),
      [M.auto]: outdoor(0.5, (_x, _z, dx) => (dx !== 0 ? T.AC_CAR_END : T.AC_CAR), T.AC_CAR_TOP),
      [M.hecke]: block(1, T.AC_HEDGE, T.AC_HEDGE_TOP),
      [M.stellwand]: block(1, T.AC_PART, T.AC_PART_TOP),
      [M.spind]: block(1, T.AC_LOCKER, T.AC_PART_TOP),
      [M.kaffee]: block(1, T.AC_COFFEE, T.AC_COUNTER_TOP),
      // (die Fronten der Serverschränke zeigen in die Gänge)
      [M.rack]: block(1.25, (x, z, dx) => (dx !== 0 ? T.AC_RACK_SIDE : [T.AC_RACK, T.AC_RACK2, T.AC_RACK, T.AC_RACK3, T.AC_RACK2][Math.floor(h2(x * 3 + 1, z * 7 + 2) * 5)]), T.AC_RACK_TOP, T.AC_RACK_SIDE),
      [M.kuehlschrank]: block(1.25, mix(T.AC_FREEZER, T.AC_FREEZER2, 0.45), T.AC_PART_TOP, T.AC_LOCKER),
      [M.usv]: block(1.25, T.AC_UPS, T.AC_RACK_TOP, T.AC_RACK_SIDE),
      [M.stele]: block(1.25, (x, z, dx) => ((x + z + (dx !== 0 ? 1 : 0)) % 2 ? T.AC_STELE2 : T.AC_STELE), T.AC_PART_TOP, T.AC_LINTEL),
      [M.kabine]: outdoor(1, (_x, _z, dx) => (dx !== 0 ? T.AC_CAR_WIN : T.AC_CAR_WIN), T.AC_CAR_WIN_TOP),
    } satisfies Record<string, CellType>);
  }
}
