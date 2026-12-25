// Baukasten des Kontors (Turmsturm, Etage 1): die Hauptverwaltung der Zenit-Werke. Er steht auf dem der Großen Halle
// (halle.ts) – Räume über mehrere Stockwerke, Freitreppen, Wände, die auf jedem Meter Höhe anders aussehen, festes Licht –
// und tauscht deren schwarzen Marmor gegen Travertin, Nussbaum und Milchglas. Neu ist: Säulen, die sich unter der Decke zu
// Seerosenblättern öffnen (lily), und Treppen, deren Wände man eigens zuordnen kann (like).
//
//   Wände      X Wand: der Boden davor bestimmt, wie sie aussieht       Ш Säule      Ŧ Rohrturm der Aufsicht
//              Ф Fassade über der Terrasse       О о Häuser gegenüber (niedrig, hoch)
//              ъ Fenster: eine Brüstung, darüber Glas – man sieht und schießt hindurch
//   Böden      siehe zeichen.ts (KONTOR_CEIL)
//   Möbel      ď Schreibtisch  ř Balustrade     ĭ Pult der Aufsicht   ĝ Pflanzbeet    š Sofa (Koralle)   ţ Tischchen
//              ķ Karteischrank (1,5 hoch)       ĺ Karteikasten (1 hoch)               ł Bücherregal      ĕ Hausbar
//              ž Zeichentisch  ź Planschrank    ṁ Stadtmodell         ļ Lichtpausmaschine
//              ĥ Vermittlungsschrank            ṕ Rohrpoststation     ń Sortierregal  ő Sortiertisch     ṡ Postsäcke
//              ć Schalter      ģ Goldbarren     ƃ Schließfächer       ċ Konferenztisch                   ē Schreibtisch der Direktion
//              ŵ Waschtisch    ẃ Kabine         ā Schacht des Paternosters (offen, aber nicht zu betreten)
//              ẕ Brüstung der Terrasse          ü die Straße tief unten
//   dazu alles aus der Halle: с Klubsessel, т Tischchen, б Blumenbeet, й Sockel, г Theke, ю Mantelregal, я Koffer
//
// Höhen zählen ab dem Schreibsaal: Empore, Registratur, Zeichensaal und Direktion liegen auf 2, das Fernamt auf 1.
import { T } from '../../art/tiles/ids';
import { type CellType, type Tex, h2 } from '../arena';
import { HallPlan, type Trim } from './halle';

const TALL = 7;
/** ... und so hoch die Fassade über der Terrasse */
const FACADE = 16;
/** Obergaden des Schreibsaals: so viele Felder von Pfeiler zu Pfeiler */
const BAY = 4;

export class KontorPlan extends HallPlan {
  protected override readonly stairs = 'ŃȘ';
  protected override readonly walls = 'XШŦФОо';
  protected override readonly gate = FACADE;
  protected override readonly trim: Trim = { head: T.E1_FILES_HEAD, foot: [T.E1_ASHLAR, T.E1_ASHLAR_UP], riser: T.E1_ASHLAR_UP, jamb: T.E1_JAMB, sill: T.E0_BRASS };
  /** Zellen, über denen ein Seerosenblatt hängt */
  private readonly pads = new Set<number>();
  /** Treppen: der Raum, zu dem ihre Wände gehören, und die Höhe, ab der sie zählen */
  private readonly faces = new Map<number, [string, number]>();

  /** Treppe aus Stufenzellen: (x0..x1) breit, zwischen z0 und z1; `ch` ist die Richtung, `q` ihr Fuß in Vierteln, `room`/`level` wie die Wände daneben */
  flight(x0: number, x1: number, z0: number, z1: number, ch: 'Ń' | 'Ș', q: number, room: string, level: number, roof?: number): void {
    const n = z1 - z0;
    for (let z = z0; z <= z1; z++) {
      this.room(x0, z, x1, z, ch, q + 2 * (ch === 'Ń' ? n - (z - z0) : z - z0));
      for (let x = x0; x <= x1; x++) this.faces.set(z * this.w + x, [room, level]);
      if (roof) this.roof(x0, z, x1, z, roof);
    }
  }

  /** Säule aus vier Zellen ab (x, z), darüber zwei Blätter: ein kleines tief, ein großes darüber – beide mit gestutzten Ecken */
  lily(x: number, z: number, low: number, high: number): void {
    const leaf = (r: number, y: number, tex: number): void => {
      for (let b = -r; b <= r + 1; b++) {
        for (let a = -r; a <= r + 1; a++) {
          if ((a === -r || a === r + 1) && (b === -r || b === r + 1)) continue;
          const i = (z + b) * this.w + x + a;
          this.pads.add(i);
          this.roof(x + a, z + b, x + a, z + b, y, tex);
        }
      }
    };
    leaf(2, high, T.E1_PAD_RIB);
    leaf(1, low, T.E1_PAD);
    this.box(x, z, x + 1, z + 1, 'Ш');
  }

  /** Innenfenster bzw. Fenster der Fassade: Brüstung aus Travertin, Glas mit geätztem Fächer */
  sash(x0: number, z0: number, x1: number, z1: number, base: number, top: number): void {
    this.glazed(x0, z0, x1, z1, base, top, 'e1glas');
  }

  protected override levelAt(x: number, z: number): number {
    return this.faces.get(z * this.w + x)?.[1] ?? Math.floor((this.steps.get(z * this.w + x) ?? 0) * 0.25 + 0.01);
  }

  protected override strata(k: number, x: number, z: number, dx: number, dz: number): number {
    const fx = x - dx,
      fz = z - dz;
    const f = this.faces.get(fz * this.w + fx)?.[0] ?? this.floor(fx, fz);
    const a = dx !== 0 ? z : x;
    const own = this.fieldAt(k, x, z, dx, dz);
    if (own !== undefined) return own;
    if (this.pads.has(z * this.w + x)) return T.E1_PAD_EDGE;
    const of = (...t: number[]): number => t[Math.max(0, Math.min(t.length - 1, k))];
    switch (f) {
      case 's':
        return k < 1 ? T.TW_CONCRETE : T.TW_CONCRETE_UP;
      case 'l':
        return k < 1 ? T.E0_CAB : T.E0_CAB_UP;
      case 'D':
      case 'ъ':
        return T.E1_JAMB;
      case 'Ĥ': {
        if (k === 4 || k === 5) {
          // Obergaden: ein Band aus Milchglas, alle vier Felder ein Pfeiler
          return (a - (dx !== 0 ? 1 : 0)) % BAY === 0 ? T.E1_PIER : k === 4 ? T.E1_CLERE : T.E1_CLERE_UP;
        }
        return of(a % 6 === 2 ? T.E1_DADO2 : T.E1_DADO, T.E1_TRAV, T.E1_TRAV_UP, T.E1_FRIEZE, 0, 0, T.E1_CORNICE);
      }
      case 'Ğ':
        return of(a % 6 === 2 ? T.E1_DADO2 : T.E1_DADO, T.E1_TRAV, T.E1_CORNICE);
      case 'Ŕ':
        return of(h2(x * 3 + 1, z * 5) < 0.5 ? T.E1_FILES2 : T.E1_FILES, h2(x * 7, z * 3 + 1) < 0.5 ? T.E1_FILES : T.E1_FILES2, T.E1_LEDGERS, T.E1_LEDGERS);
      case 'Ř':
        return of(T.E1_SMOKE, T.E1_SMOKE_UP);
      case 'Ŵ':
        return of(T.E1_BATH, T.E1_BATH_UP);
      case 'Ż': {
        // Sägedach: in der hohen Stirn sitzt Glas
        const drop = this.floor(x, z) === 'Ż' ? this.ceilAt(fx, fz) - this.ceilAt(x, z) : 0;
        if (drop > 1) return T.E1_SKYLIGHT_LIT;
        return of(drop ? T.E1_DRAFT_UP : T.E1_DRAFT, T.E1_DRAFT_UP);
      }
      case 'Ĺ':
        return of(T.E1_LAB, T.E1_LAB_UP);
      case 'Ť':
        return of(T.E1_ACOUSTIC, T.E1_ACOUSTIC_UP);
      case 'Ķ':
        return of(T.E1_BANK, T.E1_BANK_UP, T.E1_BANK_UP, T.E1_FRIEZE, T.E1_CORNICE);
      case 'Ţ':
        return h2(x + k * 3, z * 3) < 0.5 ? T.E1_BOXES : T.E1_BOXES2;
      case 'Ć':
        return of(T.E1_OFFICE, T.E1_OFFICE_UP);
      case 'Ṕ':
        return of(T.E1_POST, T.E1_POST_UP, T.E1_POST_TOP);
      case 'Á':
      case 'Đ':
      case 'Ő':
      case 'Ś':
        return of(T.E1_ZEB, T.E1_ZEB_UP, T.E1_ZEB_TOP);
      case 'Ł':
        return of(T.E1_BOOKS, T.E1_BOOKS_UP, T.E1_BOOKS_TOP);
      default:
        return this.street(k, x, z, dz);
    }
  }

  /** Unter freiem Himmel: die Fassade des Turms über der Terrasse – und gegenüber die Häuser der Stadt */
  private street(k: number, x: number, z: number, dz: number): number {
    if (dz < 0) {
      if (k < 3 || x % 3 === 0) return k === 0 ? T.E1_FACADE : k === 2 ? T.E1_FACADE_TOP : T.E1_FACADE_UP;
      return h2(x * 7 + k * 3, k * 11 + 5) < 0.4 ? (h2(x + k, k) < 0.5 ? T.E0_WIN_LIT : T.E0_WIN_LIT2) : T.E0_WIN_DARK;
    }
    return h2(x * 5 + k, z + k * 7) < 0.34 ? T.E0_BRICK_LIT : h2(x * 3 + k * 5, z) < 0.62 ? T.E0_BRICK_WIN : T.E0_BRICK;
  }

  protected override ceiling(x: number, z: number): number {
    const i = z * this.w + x;
    const lamp = this.lampCells.has(i);
    const own = this.roofTex.get(i);
    if (own !== undefined) return own;
    switch (this.floor(x, z)) {
      case 'Ĥ':
        return (x + z) % 2 ? T.E1_LAY : T.E1_LAY2;
      case 'Ŕ':
      case 'Ł':
      case 'Á':
        return lamp ? T.E0_WOOD_LAMP : T.E0_WOOD_CEIL;
      case 'Ř':
        return lamp ? T.E0_TIN_LAMP : T.E0_TIN;
      case 'Đ':
        return lamp ? T.E0_LIFT_LAMP : T.E0_LIFT_CEIL;
      case 'Ţ':
        return lamp ? T.E1_STEEL_LAMP : T.E1_STEEL_CEIL;
      case 'Ğ':
      case 'Ķ':
      case 'Ő':
      case 'Ś':
        return lamp ? T.E1_COFFER_LAMP : T.E1_COFFER;
      case 'ъ':
        return T.E1_JAMB;
      default:
        return lamp ? T.E1_PLASTER_LAMP : T.E1_PLASTER;
    }
  }

  protected override extra(out: Record<string, CellType>): void {
    super.extra(out);
    const open = this.open.bind(this),
      wall = this.wall.bind(this),
      block = this.block.bind(this);
    const two =
      (a: number, b: number): Tex =>
      (x, z) =>
        (x + z) % 2 === 0 ? a : b;
    /** flach und offen: zu sehen ist nur der Grund, betreten kann man ihn nicht */
    const pit = (tex: Tex): CellType => ({ ...block(0.03, T.E1_SHAFT, tex), lintel: undefined });
    Object.assign(out, {
      // (Säulen: der Kelch sitzt unter der Decke, unter der man steht)
      Ш: wall(TALL, (k, x, z, dx, dz) => {
        const at = this.levelAt(x - dx, z - dz);
        const n = Math.ceil(this.ceilAt(x - dx, z - dz) - at - 0.01),
          q = k - at;
        return q <= 0 ? T.E1_COL_BASE : q >= n - 1 ? T.E1_COL_CAP : q === 2 ? T.E1_COL_RING : T.E1_COL;
      }),
      Ŧ: wall(TALL, (k) => (k === 0 ? T.E1_TUBES_BASE : T.E1_TUBES)),
      Ф: wall(FACADE),
      О: wall(4.5),
      о: wall(6.5),
      Ĥ: open('Ĥ', T.E1_TERR),
      Ń: open('Ń', T.E1_TREAD, { stair: [0, -1], riserTex: T.E1_STAIRFRONT }),
      Ș: open('Ș', T.E1_TREAD, { stair: [0, 1], riserTex: T.E1_STAIRFRONT }),
      Ğ: open('Ğ', two(T.E1_GALLERY, T.E1_GALLERY2)),
      Ŕ: open('Ŕ', T.E1_PARQUET),
      Ř: open('Ř', T.E1_SMOKE_FLOOR),
      Ŵ: open('Ŵ', T.E1_BATH_FLOOR),
      Ż: open('Ż', two(T.E1_LINO, T.E1_LINO2)),
      Ĺ: open('Ĺ', T.E1_LINO2),
      Ť: open('Ť', two(T.E1_CORK, T.E1_CORK2)),
      Ķ: open('Ķ', two(T.E1_BANK_FLOOR, T.E1_BANK_FLOOR2)),
      Ţ: open('Ţ', T.E1_STEEL_FLOOR),
      Ć: open('Ć', T.E1_OFFICE_FLOOR),
      Ṕ: open('Ṕ', T.E1_POST_FLOOR),
      Á: open('Á', T.E1_PARQUET),
      Đ: open('Đ', two(T.E1_LACQUER, T.E1_LACQUER2)),
      Ő: open('Ő', T.E1_PLUSH),
      Ś: open('Ś', T.E1_PLUSH2),
      Ł: open('Ł', T.E1_PARQUET),
      Ö: open('Ö', two(T.E1_TERRACE, T.E1_TERRACE2)),
      Ü: open('Ü', T.E1_ABYSS),
      ъ: block(0.5, T.E1_SILL, T.E0_BRASS, { lintel: this.over(0, 0, FACADE) }),
      ď: block(0.5, T.E1_DESK, (x, z) => (h2(x * 11 + 5, z * 13 + 3) < 0.5 ? T.E1_DESK_TOP : T.E1_DESK_TOP2)),
      ř: block(0.5, T.E1_RAIL, T.E1_RAIL_TOP),
      ĭ: block(0.5, T.E1_ISLAND, T.E1_ISLAND_TOP),
      ĝ: block(0.5, T.E1_PLANTER, (x, z) => (h2(x * 7, z * 3) < 0.5 ? T.E0_BED_TOP : T.E0_BED_TOP2)),
      š: block(0.5, T.E1_SOFA, T.E1_SOFA_TOP),
      ţ: block(0.5, T.E1_TABLE, T.E1_TABLE_TOP),
      ķ: block(1.5, (x, z) => (h2(x * 3, z * 7) < 0.5 ? T.E1_FILES : T.E1_FILES2), T.E1_CAB_TOP),
      ĺ: block(1, T.E1_FILES2, T.E1_CAB_TOP),
      ł: block(1.5, T.E1_BOOKS, T.E1_CAB_TOP, {}, T.E1_BOOKS_UP),
      ĕ: block(1, T.E1_BAR, T.E1_TABLE_TOP),
      ž: block(0.5, T.E1_DRAFTER, (x, z) => (h2(x * 5 + 1, z * 9) < 0.55 ? T.E1_DRAFTER_TOP : T.E1_DRAFTER_TOP2)),
      ź: block(0.5, T.E1_PLANS, T.E1_DRAFTER_TOP2),
      ṁ: block(0.5, T.E1_MODEL, T.E1_MODEL_TOP),
      ļ: block(0.5, T.E1_PAUSER, T.E1_PAUSER_TOP),
      ĥ: block(1.25, (x, z) => ((x + z) % 2 ? T.E1_SWITCH : T.E1_SWITCH2), T.E1_CAB_TOP, {}, T.E1_SWITCH_HEAD),
      ṕ: block(0.5, T.E1_CONSOLE, T.E1_CONSOLE_TOP),
      ń: block(1.5, T.E1_SORT, T.E1_CAB_TOP, {}, T.E1_SORT),
      ő: block(0.5, T.E1_SORT, T.E1_SORT_TOP),
      ṡ: block(0.5, T.E1_SACKS, T.E1_SACKS_TOP),
      ć: block(0.5, T.E1_TELLER, T.E1_TELLER_TOP),
      ģ: block(0.5, T.E1_INGOTS, T.E1_INGOTS_TOP),
      ƃ: block(1, (x, z) => ((x + z) % 2 ? T.E1_BOXES : T.E1_BOXES2), T.E1_STEEL_CEIL),
      ċ: block(0.5, T.E1_CONF, (x, z) => ((x + z) % 2 ? T.E1_CONF_TOP : T.E1_CONF_TOP2)),
      ē: block(0.5, T.E1_EXEC, T.E1_EXEC_TOP),
      ŵ: block(0.5, T.E1_BASIN, T.E1_BASIN_TOP),
      ẃ: block(1.5, T.E1_STALL, T.E1_CAB_TOP, {}, T.E1_STALL),
      ā: pit(T.E1_SHAFT),
      // (Brüstung und Straße liegen unter freiem Himmel: keine Decke darüber)
      ẕ: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.E1_PARAPET }], topTex: T.E1_RAIL_TOP, footTex: [T.E0_BRICK_WIN, T.E1_FACADE_UP], shade: 1 },
      ü: { solid: true, height: 0.03, ceil: 0, segs: [{ y0: 0, y1: 0.03, tex: T.E1_ABYSS }], topTex: (_x, z) => (z % 3 === 0 ? T.E1_ABYSS2 : T.E1_ABYSS), shade: 1 },
    } satisfies Record<string, CellType>);
  }
}
