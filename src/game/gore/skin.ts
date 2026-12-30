// Die Haut der Arena: alle Flächen, auf denen etwas kleben bleibt – Boden, Wände, Decken, Stufen, Simse –, und was
// darauf klebt. Gemalt wird in ganzen Texeln, im selben Raster wie die Kacheln (32 je Schritt), darum sitzt jeder Fleck
// im Pixelbild der Wand und hört an ihrer Kante auf.
//
// SkinMap ist die Karte dazu: sie liest die Geometrie der Arena (Arena.mesh) und teilt sie in Flecken von einem Schritt
// Kantenlänge. Skin hält die Bilder: erst wenn ein Fleck etwas abbekommt, erhält er eine von PAGES Seiten zu 32 x 32
// Texeln. Der Level-Shader schlägt beim Zeichnen darin nach (gfx/stains.ts, LEVEL_FS) – was klebt, wird also beleuchtet,
// vernebelt und gespiegelt wie die Wand selbst.
//
// Ein Texel hat vier Bytes: Sorte (juice.ts), Dicke (0 = sauber), wann es zuletzt nass wurde (halbe Sekunden, 1..255 im
// Kreis; 0 = längst trocken) und eines, das frei ist.
import { T, TILE } from '../../art/tiles/ids';
import { STAMP_WRAP, STAIN_PAGES as PAGES, STAIN_ROW as ROW, type StainSource } from '../../gfx/stains';

/** Zahlen je Ecke und Ecken je Viereck in Arena.mesh */
const STRIDE = 11,
  CORNERS = 6;
/** Flächen, auf denen nichts haftet */
const LIQUID = new Set<number>([T.WATER, T.WATERFALL, T.LAVA, T.LAVAFALL]);
const NO_PATCH = -1e6;

/** So lange (halbe Sekunden) bleibt etwas nass; der Kehraus sieht jede Seite mindestens so oft (s) an */
export const WET = 44;
const SWEEP = 9;
/** Was dünner ist als das, verschwindet mit der Zeit ganz; je Durchgang wird es um so viel dünner */
const THIN = 96,
  FADE = 12,
  DRY = 30;
/** Beim Ausspülen geht der Kehraus so viel öfter durch, und so viel nimmt er jedes Mal mit */
const RINSE = 60,
  WASH = 46;
/** Sind nur noch so viele Seiten frei, wird auch Dickes dünner – die ältesten zuerst */
const SCARCE = 220;

/** Richtungen einer Fläche: 0/1 = Ost/West, 2/3 = oben/unten, 4/5 = Süd/Nord – dorthin zeigt sie */
export const UP = 2,
  DOWN = 3;
export const NORMALS: readonly (readonly [number, number, number])[] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

const keyOf = (dir: number, plane: number, cu: number, cv: number): number => ((dir * 32768 + Math.round(plane * 64) + 1024) * 1024 + cu) * 1024 + (dir === UP || dir === DOWN ? cv : 0);

export class SkinMap {
  /** je Ecke der Geometrie: welcher Fleck – für senkrechte Flächen kommt im Shader die Höhe (ganze Schritte) dazu */
  readonly patches: Float32Array;
  /** so viele Flecken gibt es */
  readonly count: number;
  /** je Fleck 32 Zeilen zu 32 Bit: wo wirklich Wand ist */
  readonly mask: Uint32Array;
  /** Säule (Richtung, Ebene, Spalte): ihr erster Fleck und die Höhen, über die sie reicht */
  private readonly columns = new Map<number, number>();
  private readonly base: number[] = [];
  private readonly low: number[] = [];
  private readonly high: number[] = [];

  // die Vierecke selbst, nach der Zelle sortiert, in die sie zeigen
  readonly dir: Uint8Array;
  readonly plane: Float32Array;
  readonly u0: Float32Array;
  readonly u1: Float32Array;
  readonly v0: Float32Array;
  readonly v1: Float32Array;
  /** 0 = Wasser oder Glut: dort verschwindet, was hineinfällt */
  readonly holds: Uint8Array;
  readonly start: Int32Array;

  constructor(
    readonly mesh: Float32Array,
    readonly w: number,
    readonly h: number,
    /** bis hier (Zahlen) reichen die geraden Flächen; dahinter stehen eigene Körper (formen.ts): schräg, nicht im Raster der Texel – an ihnen haftet nichts */
    end = mesh.length,
  ) {
    const n = end / STRIDE / CORNERS;
    const dir = new Uint8Array(n),
      flat: number[][] = [];
    const cell = new Int32Array(n).fill(-1);
    this.patches = new Float32Array(mesh.length / STRIDE).fill(NO_PATCH);
    const col = new Int32Array(n).fill(-1);
    for (let q = 0; q < n; q++) {
      const o = q * CORNERS * STRIDE;
      const nx = mesh[o + 6],
        ny = mesh[o + 7],
        nz = mesh[o + 8];
      const d = (dir[q] = nx > 0.5 ? 0 : nx < -0.5 ? 1 : ny > 0.5 ? 2 : ny < -0.5 ? 3 : nz > 0.5 ? 4 : 5);
      const lo = [1e9, 1e9, 1e9],
        hi = [-1e9, -1e9, -1e9];
      for (let k = 0; k < CORNERS; k++)
        for (let a = 0; a < 3; a++) {
          const v = mesh[o + k * STRIDE + a];
          if (v < lo[a]) lo[a] = v;
          if (v > hi[a]) hi[a] = v;
        }
      const au = d < 2 ? 2 : 0,
        av = d === UP || d === DOWN ? 2 : 1;
      const f = [lo[d < 2 ? 0 : d < 4 ? 1 : 2], lo[au], hi[au], lo[av], hi[av]];
      flat.push(f);
      const layer = mesh[o + 5];
      const cx = Math.floor((lo[0] + hi[0]) / 2 + nx * 0.01),
        cz = Math.floor((lo[2] + hi[2]) / 2 + nz * 0.01);
      if (cx < 0 || cz < 0 || cx >= w || cz >= h) continue;
      cell[q] = cz * w + cx;
      if (LIQUID.has(layer)) continue;
      const key = keyOf(d, f[0], Math.floor(f[1] + 1e-4), Math.floor(f[3] + 1e-4));
      let c = this.columns.get(key);
      const y0 = Math.floor(f[3] + 1e-4),
        y1 = Math.floor(f[4] - 1e-4);
      if (c === undefined) {
        this.columns.set(key, (c = this.base.length));
        this.base.push(0);
        this.low.push(y0);
        this.high.push(y1);
      } else {
        this.low[c] = Math.min(this.low[c], y0);
        this.high[c] = Math.max(this.high[c], y1);
      }
      col[q] = c;
    }
    // jede Säule bekommt ihre Flecken am Stück; oben und unten bleibt einer Luft, falls sich der Shader an der Kante um ein Texel irrt
    let count = 0;
    for (let c = 0; c < this.base.length; c++) {
      this.base[c] = count + 1;
      count += this.high[c] - this.low[c] + 3;
    }
    this.count = count;
    this.mask = new Uint32Array(count * TILE);
    for (let q = 0; q < n; q++) {
      const c = col[q];
      if (c < 0) continue;
      const level = dir[q] === UP || dir[q] === DOWN;
      this.patches.fill(level ? this.base[c] : this.base[c] - this.low[c], q * CORNERS, (q + 1) * CORNERS);
      const [, u0, u1, v0, v1] = flat[q];
      const a = Math.round((u0 - Math.floor(u0 + 1e-4)) * TILE),
        b = Math.min(TILE, a + Math.round((u1 - u0) * TILE));
      const row = b - a >= 32 ? 0xffffffff : (((1 << (b - a)) - 1) << a) >>> 0;
      const from = Math.floor(v0 * TILE + 0.01),
        to = Math.ceil(v1 * TILE - 0.01);
      const zero = this.base[c] * TILE - this.low[c] * TILE;
      for (let v = from; v < to; v++) this.mask[zero + v] |= row;
    }
    // nach Zellen ordnen
    this.start = new Int32Array(w * h + 1);
    let kept = 0;
    for (let q = 0; q < n; q++)
      if (cell[q] >= 0) {
        this.start[cell[q] + 1]++;
        kept++;
      }
    for (let i = 0; i < w * h; i++) this.start[i + 1] += this.start[i];
    const at = this.start.slice();
    this.dir = new Uint8Array(kept);
    this.holds = new Uint8Array(kept);
    this.plane = new Float32Array(kept);
    this.u0 = new Float32Array(kept);
    this.u1 = new Float32Array(kept);
    this.v0 = new Float32Array(kept);
    this.v1 = new Float32Array(kept);
    for (let q = 0; q < n; q++) {
      if (cell[q] < 0) continue;
      const i = at[cell[q]]++;
      this.dir[i] = dir[q];
      this.holds[i] = col[q] >= 0 ? 1 : 0;
      [this.plane[i], this.u0[i], this.u1[i], this.v0[i], this.v1[i]] = flat[q];
    }
  }

  /** Der Fleck an dieser Stelle einer Ebene (cu, cv = ganze Schritte darin) – -1: dort ist keiner */
  find(dir: number, plane: number, cu: number, cv: number): number {
    if (cu < 0) return -1;
    const c = this.columns.get(keyOf(dir, plane, cu, cv));
    if (c === undefined || cv < this.low[c] || cv > this.high[c]) return -1;
    return this.base[c] + cv - this.low[c];
  }
}

/** Wo etwas aufschlägt: auf welcher Ebene, wo im Raum – und ob es dort hält */
export interface Hit {
  dir: number;
  plane: number;
  x: number;
  y: number;
  z: number;
  holds: boolean;
}

// Die Bilder brauchen acht Megabyte: es gibt sie einmal, die laufende Partie hat sie
let shared: Uint8Array | null = null;
/** ... und die Karte der zuletzt gespielten Arena: beim Neustart ist sie schon da */
let known: SkinMap | null = null;

export class Skin implements StainSource {
  readonly map: SkinMap;
  readonly at: Uint16Array;
  atDirty = true;
  readonly dirty: number[] = [];
  /** Uhr in halben Sekunden */
  clock = 0;

  private readonly queued = new Uint8Array(PAGES);
  /** welcher Fleck auf dieser Seite steht (-1 = frei) und wann er zuletzt etwas abbekam */
  private readonly owner = new Int32Array(PAGES).fill(-1);
  private readonly touched = new Float32Array(PAGES);
  private readonly free: number[] = [];
  private broom = 0;
  private sweepT = 0;
  /** nasser Zeitstempel für diesen Augenblick */
  private now = 1;

  // die Ebene, auf der gerade gemalt wird, und der Fleck darauf, der zuletzt dran war
  private dir = 0;
  private plane = 0;
  private cu = NaN;
  private cv = NaN;
  private id = -1;

  constructor(mesh: Float32Array, w: number, h: number, end?: number) {
    if (known?.mesh.length !== mesh.length || !same(known.mesh, mesh)) known = new SkinMap(mesh, w, h, end);
    this.map = known;
    this.at = new Uint16Array(ROW * Math.ceil(this.map.count / ROW));
    shared ??= new Uint8Array(PAGES * TILE * TILE * 4);
    shared.fill(0);
    for (let p = PAGES - 1; p >= 0; p--) this.free.push(p);
  }

  /** Die Seiten, dicht an dicht (kein Feld der Partie: diff-lauf.mjs zählt sonst bei jeder Messung acht Megabyte durch) */
  get px(): Uint8Array {
    return shared!;
  }

  /** so viele Flecken haben etwas abbekommen */
  get used(): number {
    return PAGES - this.free.length;
  }

  // ---------------------------------------------------------------- Malen

  /** Ab jetzt wird auf dieser Ebene gemalt. */
  aim(dir: number, plane: number): void {
    this.dir = dir;
    this.plane = plane;
    this.cu = this.cv = NaN;
  }

  /** Fleck unter dem Texel (U, V) der Ebene – -1, wenn dort keine Wand ist */
  private patch(U: number, V: number): number {
    const cu = U >> 5,
      cv = V >> 5;
    if (cu !== this.cu || cv !== this.cv) {
      this.cu = cu;
      this.cv = cv;
      this.id = this.map.find(this.dir, this.plane, cu, cv);
    }
    if (this.id < 0 || !((this.map.mask[this.id * TILE + (V & 31)] >>> (U & 31)) & 1)) return -1;
    return this.id;
  }

  /** Ein Texel: so dick, von dieser Sorte. false: dort ist keine Wand. */
  dab(U: number, V: number, a: number, kind: number): boolean {
    const id = this.patch(U, V);
    if (id < 0) return false;
    let p = this.at[id] - 1;
    if (p < 0) p = this.open(id);
    const d = this.px,
      j = (p * TILE * TILE + (V & 31) * TILE + (U & 31)) * 4;
    const old = d[j + 1];
    // ein frischer Klecks überdeckt eine dünne Spur, eine Spur nicht den Klecks
    if (old === 0 || a > old * 0.55) d[j] = kind;
    d[j + 1] = Math.min(255, Math.max(old, a) + (old > 0 ? a * 0.2 : 0));
    d[j + 2] = this.now;
    this.touched[p] = this.clock;
    this.stale(p);
    return true;
  }

  /** Was klebt an diesem Texel? Dicke (0 = nichts) – Sorte und Alter (halbe Sekunden) stehen danach in `kind` und `age` */
  look(U: number, V: number): number {
    const id = this.patch(U, V);
    const p = id < 0 ? -1 : this.at[id] - 1;
    if (p < 0) return 0;
    const j = (p * TILE * TILE + (V & 31) * TILE + (U & 31)) * 4;
    this.kind = this.px[j];
    this.age = this.px[j + 2] ? (this.now - this.px[j + 2] + STAMP_WRAP) % STAMP_WRAP : 1e9;
    return this.px[j + 1];
  }
  kind = 0;
  age = 0;

  private stale(p: number): void {
    if (this.queued[p]) return;
    this.queued[p] = 1;
    this.dirty.push(p);
  }

  /** Der Renderer hat diese Seite geholt. */
  sent(p: number): void {
    this.queued[p] = 0;
  }

  /** Eine Seite für diesen Fleck – sind alle vergeben, muss die älteste weichen */
  private open(id: number): number {
    let p = this.free.pop();
    if (p === undefined) {
      p = 0;
      for (let i = 1; i < PAGES; i++) if (this.touched[i] < this.touched[p]) p = i;
      this.wipe(p);
      this.free.pop();
    }
    this.owner[p] = id;
    this.at[id] = p + 1;
    this.atDirty = true;
    return p;
  }

  private wipe(p: number): void {
    this.at[this.owner[p]] = 0;
    this.owner[p] = -1;
    this.px.fill(0, p * TILE * TILE * 4, (p + 1) * TILE * TILE * 4);
    this.free.push(p);
    this.atDirty = true;
  }

  // ---------------------------------------------------------------- Trocknen

  update(dt: number): void {
    this.clock += dt * 2;
    this.now = 1 + (Math.floor(this.clock) % STAMP_WRAP);
    // der Kehraus geht reihum durch alle Seiten
    this.sweepT += ((dt * PAGES) / SWEEP) * (this.rinse > 0 ? RINSE : 1);
    this.rinse = Math.max(0, this.rinse - dt);
    for (let n = Math.min(this.rinse > 0 ? 400 : 64, Math.floor(this.sweepT)); n > 0; n--) {
      this.sweepT--;
      const p = this.broom;
      this.broom = (p + 1) % PAGES;
      if (this.owner[p] >= 0) this.sweep(p);
    }
  }

  /** Alles wird dünner, gleich wie dick es ist ... */
  dries = false;
  /** > 0: ... und so lange noch (s) rasch, auch was nass ist: Gleich ist alles sauber */
  rinse = 0;

  private sweep(p: number): void {
    const d = this.px;
    // wird der Platz knapp, verblasst auch, was dick ist – je älter die Seite, desto schneller
    const old = this.clock - this.touched[p];
    const drain = this.free.length < SCARCE ? Math.min(60, 10 + old * 0.4) : 0;
    let any = false,
      changed = false;
    const from = p * TILE * TILE * 4,
      to = from + TILE * TILE * 4;
    for (let j = from; j < to; j += 4) {
      const a = d[j + 1];
      if (a === 0) continue;
      const s = d[j + 2];
      if (this.rinse > 0) {
        d[j + 1] = Math.max(0, a - WASH);
        changed = true;
      } else if (s !== 0) {
        if ((this.now - s + STAMP_WRAP) % STAMP_WRAP > WET) {
          d[j + 2] = 0;
          changed = true;
        }
      } else {
        const less = (a < THIN ? FADE : 0) + drain + (this.dries ? DRY : 0);
        if (less > 0) {
          d[j + 1] = Math.max(0, a - less);
          changed = true;
        }
      }
      if (d[j + 1] > 0) any = true;
    }
    if (!any) this.wipe(p);
    else if (changed) this.stale(p);
  }

  // ---------------------------------------------------------------- Aufschlag

  /** Trifft die Strecke von a nach b eine Fläche von vorn? Die erste zählt; sie steht danach in out. */
  hit(ax: number, ay: number, az: number, bx: number, by: number, bz: number, out: Hit): boolean {
    const { w, h } = this.map;
    const ca = Math.floor(ax),
      da = Math.floor(az),
      cb = Math.floor(bx),
      db = Math.floor(bz);
    let best = 2;
    if (ca >= 0 && da >= 0 && ca < w && da < h) best = this.probe(da * w + ca, ax, ay, az, bx, by, bz, out, best);
    if ((ca !== cb || da !== db) && cb >= 0 && db >= 0 && cb < w && db < h) best = this.probe(db * w + cb, ax, ay, az, bx, by, bz, out, best);
    return best <= 1;
  }

  private probe(cell: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, out: Hit, best: number): number {
    const m = this.map;
    for (let i = m.start[cell]; i < m.start[cell + 1]; i++) {
      const d = m.dir[i],
        P = m.plane[i];
      const a = d < 2 ? ax : d < 4 ? ay : az,
        b = d < 2 ? bx : d < 4 ? by : bz;
      // von vorn nach hinten: gerade Richtungen zeigen nach +, ungerade nach -
      if (d & 1 ? !(a <= P && b > P) : !(a >= P && b < P)) continue;
      const t = a === b ? 0 : (P - a) / (b - a);
      if (t >= best) continue;
      const x = ax + (bx - ax) * t,
        y = ay + (by - ay) * t,
        z = az + (bz - az) * t;
      const u = d < 2 ? z : x,
        v = d === UP || d === DOWN ? z : y;
      if (u < m.u0[i] - 1e-3 || u > m.u1[i] + 1e-3 || v < m.v0[i] - 1e-3 || v > m.v1[i] + 1e-3) continue;
      best = t;
      out.dir = d;
      out.plane = P;
      out.x = x;
      out.y = y;
      out.z = z;
      out.holds = m.holds[i] === 1;
    }
    return best;
  }
}

/** Dieselbe Arena? (jede Partie baut ihre Geometrie neu, sie ist Zahl für Zahl gleich) */
function same(a: Float32Array, b: Float32Array): boolean {
  for (let i = 0; i < a.length; i += 7) if (a[i] !== b[i]) return false;
  return true;
}

