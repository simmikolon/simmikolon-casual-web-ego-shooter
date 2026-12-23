// Baukasten der Turm-Etagen (Modus Turmsturm): ein Grundriss aus Rechtecken, die Zellen eines Bürohochhauses
// (Wände, Fenster zur Stadt, Teppich, Parkett, Marmor, Aufzugskabine, Treppenhaus, Schiebetüren) und seine
// Möbel. Die Etagen selbst (etage1.ts, etage2.ts) zeichnen damit nur noch ihren Plan.
//
//   Wände      # Bürowand     W Fenster     G Glaswand     K Kern      O Holztäfelung   S Bücherwand
//              M Marmor       P Stütze
//   Böden      . Büro         : Halle (hoch)               c Gang      t Fliesen (Küche)
//              m Marmor (hoch)              n Marmor       p Parkett   h Parkett (hoch)
//              l Aufzugskabine              s Treppenhaus  D Schiebetür
//   Möbel      d Schreibtisch q Stellwand   k Schrank      g Pflanzkübel                T Tisch
//              o Sofa         x Kopierer    r Tresen       v Automat   B Kiste des Depots
//
// Niedrige Möbel (ein halber Schritt) versperren den Weg, aber weder Blick noch Schuss; Stellwände, Schränke,
// Kopierer und Automaten (ein ganzer Schritt) sind Deckung – für den Spieler wie für die Bande.
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { LightDef, PropDef } from '../arena-def';
import { type CellType, type Seg, type Tex, h2 } from '../arena';

/** Deckenhöhen: Büros und Gänge, Hallen – und die Türen */
export const TW_LOW = 1.5;
export const TW_HIGH = 2;
export const TW_DOOR = 1.25;

/** Deckenlicht: Büro (kühl), Chefetage (warm), Treppenhaus, Kabine, Notausgang, Warnlicht */
export const TW_COOL: RGB = [0.74, 0.86, 1.0];
export const TW_WARM: RGB = [1.0, 0.8, 0.52];
export const TW_PALE: RGB = [0.82, 0.86, 0.8];
export const TW_EXIT: RGB = [0.3, 1.0, 0.55];
export const TW_ALERT: RGB = [1.0, 0.22, 0.14];
export const TW_AMBER: RGB = [1.0, 0.66, 0.24];

export interface TwLamp {
  x: number;
  z: number;
  ceil: number;
  col: RGB;
  radius: number;
  broken: boolean;
}

/** Was unter einem Möbel liegt bzw. vor einer Wand: die Zeichen der Böden */
const OPEN = '.:ctmnphlsD';
const HIGH = ':mh';
const WOODEN = 'ph';

export class FloorPlan {
  readonly w: number;
  readonly d: number;
  /** was in der Zelle steht (Wand, Boden, Möbel) – und der Boden darunter */
  private readonly top: string[][] = [];
  private readonly base: string[][] = [];
  readonly lamps: TwLamp[] = [];
  /** Zellen, in deren Decke eine Leuchte sitzt */
  readonly lampCells = new Set<number>();
  /** Wandzelle -> Textur ihres unteren Felds (Schild, Bildschirm, Bild) */
  readonly marks = new Map<number, number>();
  /** Türzelle -> Textur ihres Sturzes (Aufzugsanzeige, Notausgang) */
  readonly lintels = new Map<number, number>();
  /** Requisiten, die der Plan nebenbei setzt (Pflanzen auf den Kübeln, Bildschirme auf den Tischen) */
  readonly props: PropDef[] = [];

  /** Ringsum Fenster zur Stadt, alle vier Zellen ein Pfeiler; innen zunächst alles Wand. */
  constructor(w: number, d: number) {
    this.w = w;
    this.d = d;
    for (let z = 0; z < d; z++) {
      this.top.push(new Array<string>(w).fill('#'));
      this.base.push(new Array<string>(w).fill('#'));
    }
    for (let x = 0; x < w; x++) for (const z of [0, d - 1]) this.top[z][x] = this.base[z][x] = x % 4 === 0 ? '#' : 'W';
    for (let z = 0; z < d; z++) for (const x of [0, w - 1]) this.top[z][x] = this.base[z][x] = z % 4 === 0 ? '#' : 'W';
  }

  at(x: number, z: number): string {
    return this.top[z]?.[x] ?? '#';
  }

  /** Der Boden, der hier liegt – auch unter einem Möbel; bei Wänden die Wand selbst */
  floor(x: number, z: number): string {
    return this.base[z]?.[x] ?? '#';
  }

  /** Raum oder Wand: das Rechteck (x0..x1, z0..z1) samt Rand */
  box(x0: number, z0: number, x1: number, z1: number, ch: string): void {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.top[z][x] = this.base[z][x] = ch;
  }

  /** Möbel: stehen auf dem Boden, der schon da ist */
  put(x0: number, z0: number, x1: number, z1: number, ch: string): void {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        if (!OPEN.includes(this.base[z][x])) throw new Error(`Turm: Möbel ${ch} bei ${x},${z} steht in der Wand`);
        this.top[z][x] = ch;
      }
    }
  }

  /** Pflanzkübel – mit der Pflanze darauf */
  plant(x: number, z: number): void {
    this.put(x, z, x, z, 'g');
    this.props.push({ sprite: 'twplant', x: x + 0.5, y: 0.5, z: z + 0.5, w: 0.75 });
  }

  /** Schreibtisch (x0..x1, z0..z1) – auf jedem zweiten Feld ein Bildschirm oder eine Lampe */
  desk(x0: number, z0: number, x1: number, z1: number): void {
    this.put(x0, z0, x1, z1, 'd');
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const r = h2(x * 5 + 3, z * 7 + 1);
        if (r < 0.42) this.props.push({ sprite: 'twmonitor', x: x + 0.5, y: 0.5, z: z + 0.5, w: 0.5, frames: 2, rate: 0.7 + r, phase: r * 9, glow: 0.9 });
        else if (r < 0.56) this.props.push({ sprite: 'twlampe', x: x + 0.5, y: 0.5, z: z + 0.5, w: 0.375, glow: 0.7 });
      }
    }
  }

  /** Leuchte in der Decke über der Zelle (x, z) */
  lamp(x: number, z: number, col: RGB, radius: number, broken = false): void {
    this.lampCells.add(z * this.w + x);
    this.lamps.push({ x: x + 0.5, z: z + 0.5, ceil: HIGH.includes(this.base[z][x]) ? TW_HIGH : TW_LOW, col, radius, broken });
  }

  /** Leuchten im Raster über einem Rechteck: alle `step` Zellen, ab (x0, z0) */
  grid(x0: number, z0: number, x1: number, z1: number, step: number, col: RGB, radius: number, broken: (x: number, z: number) => boolean = () => false): void {
    for (let z = z0; z <= z1; z += step) {
      for (let x = x0; x <= x1; x += step) if (OPEN.includes(this.base[z][x])) this.lamp(x, z, col, radius, broken(x, z));
    }
  }

  mark(x: number, z: number, tex: number): void {
    this.marks.set(z * this.w + x, tex);
  }

  /** Schiebetür über die Zellen (x0..x1, z0..z1); `sign` steht außen über ihr */
  door(x0: number, z0: number, x1: number, z1: number, sign: number = T.TW_LINTEL): void {
    this.box(x0, z0, x1, z1, 'D');
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.lintels.set(z * this.w + x, sign);
  }

  /** Das Statuslicht über einer Tür: grün am Aufzug, bernstein am Treppenhaus, sonst kühles Weiß */
  doorCol(x: number, z: number): RGB {
    const cx = Math.floor(x),
      cz = Math.floor(z);
    let col = TW_COOL;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const f = this.floor(cx + dx, cz + dz);
      if (f === 'l') return TW_EXIT;
      if (f === 's') col = TW_AMBER;
    }
    return col;
  }

  get map(): string[] {
    return this.top.map((row) => row.join(''));
  }

  /** Mitten in einer freien Zelle? (für Posten und Eingänge: ein Tippfehler soll auffallen) */
  free(x: number, z: number): boolean {
    return OPEN.includes(this.at(Math.floor(x), Math.floor(z)));
  }

  // ---- Zellen

  /** Die Zellen des Turms, an diesen Plan gebunden (Wände und Decken sehen nach, was neben ihnen liegt). */
  cells(): Record<string, CellType> {
    const W = this.w;
    const floorAt = (x: number, z: number): string => this.floor(x, z);
    const ceilTex = (x: number, z: number): number => {
      const f = floorAt(x, z);
      const lamp = this.lampCells.has(z * W + x);
      if (f === 'l') return T.TW_CABIN_CEIL;
      if (f === 's') return T.TW_CONCRETE_CEIL;
      if (f === 'D') return T.TW_LINTEL;
      if (WOODEN.includes(f)) return lamp ? T.TW_CEIL_SPOT : T.TW_CEIL_WOOD;
      return lamp ? T.TW_CEIL_LAMP : h2(x + 31, z + 7) < 0.05 ? T.TW_CEIL_VENT : T.TW_CEIL;
    };
    /** unteres und oberes Feld einer Wand: innen in Kabine und Treppenhaus sieht sie anders aus als außen */
    const wall = (low: Tex, up: Tex): CellType => ({
      solid: true,
      height: TW_HIGH,
      ceil: 0,
      segs: [
        {
          y0: 0,
          y1: 1,
          tex: (x, z, dx, dz) => {
            const f = floorAt(x - dx, z - dz);
            if (f === 'l') return T.TW_CABIN;
            if (f === 's') return T.TW_CONCRETE;
            return this.marks.get(z * W + x) ?? (typeof low === 'number' ? low : low(x, z, dx, dz));
          },
        },
        {
          y0: 1,
          y1: TW_HIGH,
          tex: (x, z, dx, dz) => {
            const f = floorAt(x - dx, z - dz);
            if (f === 'l') return T.TW_CABIN_UP;
            if (f === 's') return T.TW_CONCRETE_UP;
            return typeof up === 'number' ? up : up(x, z, dx, dz);
          },
        },
      ],
    });
    const open = (ceil: number, floorTex: Tex, shade = 0): CellType => ({ solid: false, height: 0, ceil, floorTex, ceilTex, shade });
    /** Möbel unter der Decke: die Seiten, die Oberseite – und darüber die Decke des Raums */
    const block = (height: number, side: Tex, topTex: Tex): CellType => ({
      solid: true,
      height,
      ceil: 0,
      segs: [{ y0: 0, y1: height, tex: side }],
      topTex,
      roofTex: ceilTex,
      // (so hoch wie der Raum, in dem sie stehen – auch mitten in der langen Tafel, wo kein Nachbar frei ist)
      roofY: (x, z) => (HIGH.includes(floorAt(x, z)) ? TW_HIGH : TW_LOW),
      shade: 0,
    });
    const carpet = (x: number, z: number): number => (h2(x + 2, z + 19) < 0.24 ? T.TW_CARPET2 : T.TW_CARPET);
    const lintel: Seg[] = [
      {
        y0: TW_DOOR,
        y1: TW_DOOR + 1,
        tex: (x, z, dx, dz) => {
          const f = floorAt(x - dx, z - dz);
          return f === 'l' ? T.TW_CABIN_UP : f === 's' ? T.TW_CONCRETE_UP : (this.lintels.get(z * W + x) ?? T.TW_LINTEL);
        },
      },
    ];
    return {
      '#': wall((x, z) => (h2(x * 3 + 1, z * 5 + 2) < 0.3 ? T.TW_WALL2 : T.TW_WALL), T.TW_WALL_UP),
      W: wall((x, z) => [T.TW_WIN_A, T.TW_WIN_B, T.TW_WIN_C][Math.floor(h2(x * 7 + 3, z * 3 + 5) * 3)], T.TW_WIN_UP),
      G: wall(T.TW_GLASS, T.TW_GLASS_UP),
      K: wall(T.TW_CORE, T.TW_CORE_UP),
      O: wall(T.TW_WOOD, T.TW_WOOD_UP),
      S: wall(T.TW_SHELF, T.TW_SHELF_UP),
      M: wall(T.TW_MARBLE, T.TW_MARBLE_UP),
      P: wall(T.TW_PILLAR, T.TW_PILLAR_UP),
      '.': open(TW_LOW, carpet),
      ':': open(TW_HIGH, carpet),
      c: open(TW_LOW, T.TW_CARPET_LANE),
      t: open(TW_LOW, T.TW_TILE_FLOOR),
      m: open(TW_HIGH, T.TW_MARBLE_FLOOR),
      n: open(TW_LOW, T.TW_MARBLE_FLOOR),
      p: open(TW_LOW, T.TW_PARQUET),
      h: open(TW_HIGH, T.TW_PARQUET),
      l: open(TW_LOW, T.TW_CABIN_FLOOR),
      s: open(TW_HIGH, T.TW_STAIR_FLOOR),
      D: { solid: false, height: 0, ceil: TW_DOOR, door: true, floorTex: T.TW_CABIN_FLOOR, ceilTex: T.TW_LINTEL, lintel },
      d: block(0.5, T.TW_DESK, (x, z) => (h2(x * 11 + 5, z * 13 + 3) < 0.5 ? T.TW_DESK_TOP : T.TW_DESK_TOP2)),
      q: block(1, T.TW_PARTITION, T.TW_PARTITION_TOP),
      k: block(1, T.TW_CABINET, T.TW_CABINET_TOP),
      g: block(0.5, T.TW_PLANTER, T.TW_PLANTER_TOP),
      T: block(0.5, T.TW_TABLE, T.TW_TABLE_TOP),
      o: block(0.5, T.TW_SOFA, T.TW_SOFA_TOP),
      x: block(1, T.TW_COPIER, T.TW_COPIER_TOP),
      r: block(0.5, T.TW_COUNTER, T.TW_COUNTER_TOP),
      v: block(1, T.TW_VENDING, T.TW_CABINET_TOP),
      B: block(0.5, T.TW_CRATE, T.TW_CRATE_TOP),
    };
  }

  // ---- Licht

  /** Die Deckenleuchten des Plans als Lichter der Arena. */
  lights(): LightDef[] {
    return this.lamps.map((l) => ({ x: l.x, y: l.ceil - 0.3, z: l.z, radius: l.radius, col: l.col, sprite: '', sx: l.x, sy: 0, sz: l.z, phase: l.x * 1.3 + l.z * 0.7, mode: l.broken ? ('broken' as const) : ('steady' as const) }));
  }
}

/** Ein Licht ohne Bild: Schein eines Schilds, eines Automaten, eines Fensters */
export function shine(L: LightDef[], x: number, y: number, z: number, radius: number, col: RGB, k = 1, mode: 'steady' | 'blink' = 'steady'): void {
  L.push({ x, y, z, radius, col: [col[0] * k, col[1] * k, col[2] * k], sprite: '', sx: x, sy: 0, sz: z, phase: x * 0.7 + z, mode });
}

/**
 * Requisit an einer Wand: (x, z) ist die Mitte auf der Wandfläche, y die Unterkante, `from` die
 * Himmelsrichtung, aus der man draufschaut.
 */
export function onWall(P: PropDef[], sprite: string, x: number, y: number, z: number, w: number, from: 'n' | 's' | 'w' | 'e', o: Partial<PropDef> = {}): void {
  // ein Haar vor der Wand, damit nichts flimmert
  const e = 0.03;
  if (from === 's') P.push({ sprite, x, y, z: z + e, w, face: [1, 0], ...o });
  else if (from === 'n') P.push({ sprite, x, y, z: z - e, w, face: [-1, 0], ...o });
  else if (from === 'w') P.push({ sprite, x: x - e, y, z, w, face: [0, 1], ...o });
  else P.push({ sprite, x: x + e, y, z, w, face: [0, -1], ...o });
}
