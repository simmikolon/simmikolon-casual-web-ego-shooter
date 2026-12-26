// Baukasten des Hochbahnhofs (Turmsturm, Etage 3): ein Bahnhof mitten im Turm und der Zug, der von ihm aus um das Haus fährt.
// Er steht auf dem des Grandhotels (grandhotel.ts: Treppen, Achtecke, Fenster) und tauscht Rosenmarmor gegen gelbe und grüne
// Keramik. Neu ist der Zug: er steht als Geometrie am Bahnsteig, von außen Blech, von innen fünf Wagen.
//
//   Wände      X Wand: der Boden davor bestimmt, wie sie aussieht       Ш Säule       Ս genietete Stütze
//              Վ Wagenwand: vom Bahnsteig aus Blech, von innen Holz, Seide oder Lack   ւ ... mit Fenster
//              ъ Fenster, Schalter
//   Böden      siehe zeichen.ts (RAIL_CEIL)
//   Möbel      ա Auskunft, Kiosk    բ Bank (Latten)      գ Klubsessel         դ Buffettheke      ե Kuchenvitrine
//              զ Kofferregal (1,5)  է Kofferband         ը Schließfach (1,5)  թ Schreibtisch     ժ Gleisbett
//              ի Geländer           լ Werkbank           խ Räder, Kessel (2)  ծ Radsatz (1)      կ Schalttafel (1,5)
//              հ Gleichrichter (1)  ձ Hebelwerk          ղ Modellbahn         ճ Pflanzkübel
//   im Zug     մ Postsäcke          յ Bank               ն Trennwand (1)      շ Plüschbank       ո Speisetisch
//              չ Bordküche          պ Sofa               ջ Bar
//   draußen    ռ Sims (läuft mit dem Zug)                ս Brüstung
//   dazu aus Halle und Hotel: т Tischchen, й Sockel, я Koffer, ŧ Teetisch, ŵ Waschtisch, ẃ, ķ Herd, ǩ Küchenblock, ĸ Kühlschrank
//
// Höhen zählen ab dem Gleis (0): Bahnsteig und Zug liegen auf 1, der Bahnhof auf 2, das Stellwerk auf 3.
import { T } from '../../art/tiles/ids';
import { type CellType, type Tex, h2 } from '../arena';
import { GrandPlan } from './grandhotel';
import type { Trim } from './halle';

const TALL = 9;
/** So hoch reicht der Zug, und so hoch seine Fenster und Türen: nur bis dorthin steht über ihnen Blech */
export const CAR_TOP = 4.25;
export const CAR_PANE = 2.625;

export class RailPlan extends GrandPlan {
  protected override readonly walls: string = 'XШՍՎ';
  protected override readonly trim: Trim = { head: T.E2_HEAD, foot: [T.E3_ASHLAR, T.E3_ASHLAR_UP], riser: T.E3_ASHLAR_UP, jamb: T.E3_JAMB, sill: T.E0_BRASS };

  /** Fenster zum Bahnsteig, von Zelle bis Zelle (vor ihnen fallen bei der Abfahrt die Läden) */
  readonly windows: [number, number][] = [];

  /** Wagenfenster über die Zellen (x0..x1) der Wagenwand in Reihe z */
  pane3(x0: number, x1: number, z: number): void {
    this.box(x0, z, x1, z, 'ւ');
    if (z === 60) this.windows.push([x0, x1]);
    this.raise(x0, z, x1, z, 4);
    this.roof(x0, z, x1, z, CAR_PANE);
    for (let x = x0; x <= x1; x++) this.props.push({ sprite: 'e3glas', x: x + 0.5, y: 1.5, z: z + 0.5, w: 1, h: CAR_PANE - 1.5, face: [1, 0], far: true });
  }

  /** (die Tür eines Wagens trägt nur sein Dach über sich) */
  protected override refit(ch: string, ceil: number, base: number): Partial<CellType> | null {
    const own = super.refit(ch, ceil, base);
    if (ch === 'D' && ceil === CAR_PANE && own) own.lintel = this.over(ceil, base, CAR_TOP);
    return own;
  }

  protected override strata(k: number, x: number, z: number, dx: number, dz: number): number {
    const fx = x - dx,
      fz = z - dz;
    const f = this.faces.get(fz * this.w + fx)?.[0] ?? this.floor(fx, fz);
    const a = dx !== 0 ? z : x;
    const own = this.fieldAt(k, x, z, dx, dz);
    if (own !== undefined) return own;
    const of = (...t: number[]): number => t[Math.max(0, Math.min(t.length - 1, k))];
    const here = this.floor(x, z);
    /** über einer offenen Zelle desselben Raums: die Stirn einer Stufe in der Decke */
    const step = here === f;
    // vom Bahnsteig aus: Blech
    if (f === 'Ծ' && (here === 'Վ' || here === 'ւ' || (here === 'D' && z > 58))) {
      const y = k + 1;
      return y <= 1 ? (x % 6 === 1 && here === 'Վ' ? T.E3_CAR_CREST : T.E3_CAR) : y === 2 ? T.E3_CAR_BAND : T.E3_CAR_ROOF;
    }
    switch (f) {
      case 's':
        if (z > 59) return T.E3_BELLOWS;
        break;
      case 'D':
      case 'ъ':
        return z > 59 ? T.E3_COMP : T.E3_JAMB;
      case 'ւ':
        return T.E0_BRASS;
      case 'Ա': {
        if (step) return k > 5 ? T.E3_HALL_TOP : T.E3_HALL_UP;
        const m = ((a % 4) + 4) % 4;
        if (k === 1 || k === 2) return m === 1 ? T.E3_HALL_PIL : k === 1 ? T.E3_HALL_WALL : T.E3_HALL_UP;
        if (k === 3 || k === 4) return m === 1 ? T.E3_HALL_PIL : m === 3 ? (k === 3 ? T.E3_ARCH : T.E3_ARCH_UP) : T.E3_HALL_UP;
        return of(T.E3_HALL_DADO, 0, 0, 0, 0, T.E3_FRIEZE, T.E3_HALL_TOP);
      }
      case 'Բ':
        return step ? T.E3_HALL_TOP : of(T.E3_HALL_DADO, a % 3 === 1 ? T.E3_HALL_PIL : T.E3_HALL_WALL, T.E3_FRIEZE, T.E3_HALL_UP);
      case 'Գ':
        return step ? T.E3_HALL_TOP : of(T.E3_CON_DADO, T.E3_CON_WALL, T.E3_CON_UP, T.E3_CON_WALL, T.E3_CON_WALL, T.E3_FRIEZE, T.E3_HALL_TOP);
      case 'Դ':
        return of(T.E3_THIRD, T.E3_THIRD_UP, T.E3_ARCH_UP, T.E3_THIRD_UP);
      case 'Ե':
        return step ? T.E3_FIRST_TOP : of(a % 3 === 1 ? T.E3_FIRST2 : T.E3_FIRST, T.E3_FIRST_UP, T.E3_FIRST_UP, T.E3_FIRST_TOP);
      case 'Զ':
        return of(T.E3_BUF, T.E3_BUF_UP, T.E3_BUF_UP);
      case 'Ը':
        return of(T.E3_LUG, T.E3_LUG_UP, T.E3_LUG_UP);
      case 'Թ':
        return of(T.E3_CON_DADO, T.E3_CON_UP, T.E3_CON_WALL);
      case 'Ժ':
        return of(T.E3_TICKETS, T.E3_TICKETS_UP, T.E3_TICKETS_UP);
      case 'Ի':
        return of(T.E3_POSTER + ((a >> 1) % 3), T.E3_TICKETS_UP, T.E3_TICKETS_UP);
      case 'Լ':
        return of(T.E3_WIRE, T.E3_WIRE_UP, T.E3_WIRE_UP);
      case 'Խ':
        return step ? T.E3_FIRST_TOP : of(T.E3_FIRST, T.E3_BUF_UP, T.E3_BUF_UP);
      case 'Ծ': {
        if (here === 'Տ') return k === 4 ? T.E3_PORTAL_UP : T.E3_PORTAL;
        if (step) return T.E3_VAULT;
        // (die Tunnelwand unten, die Ecken der Halle)
        const y = k + this.levelAt(fx, fz);
        return y <= 0 ? T.E3_FACE : y === 1 ? (a % 6 === 3 ? T.E3_PNAME : T.E3_PWALL) : y === 6 ? T.E3_PWALL_TOP : T.E3_PWALL_UP;
      }
      case 'Տ':
        return T.E3_TUNNEL;
      case 'Հ':
      case 'Ձ':
        return step ? T.E3_SHED_CEIL : of(T.E3_SHED, a % 4 === 0 ? T.E3_SHED_UP : T.E3_SHED_WIN, a % 4 === 0 ? T.E3_SHED_UP : T.E3_SHED_WIN, T.E3_SHED_UP, T.E3_PWALL_TOP, T.E3_SHED_UP);
      case 'Ղ':
        return of(h2(x * 3 + 1, z * 5) < 0.4 ? T.E3_GEAR : T.E3_CONV, T.E3_CONV_UP, T.E3_CONV_UP);
      case 'Ճ':
        return of(T.E3_CABIN, T.E3_CABIN_UP, T.E3_CABIN_UP);
      case 'Մ':
        return of(T.E3_PWALL, T.E3_PWALL_UP, T.E3_PWALL_UP);
      case 'Յ':
        return of(T.E3_VAN, T.E3_VAN_UP, T.E3_VAN_UP);
      case 'Ն':
        return T.E3_BELLOWS;
      case 'Շ':
        return of(T.E3_WOOD3, T.E3_WOOD3_UP, T.E3_WOOD3_UP);
      case 'Ո':
        return of(z === 63 ? T.E3_COMP_GLASS : T.E3_COMP, T.E3_COMP_UP, T.E3_COMP);
      case 'Չ':
        return of(T.E3_COMP, T.E3_COMP_UP, T.E3_COMP);
      case 'Պ':
        return of(T.E3_DINER, T.E3_DINER_UP, T.E3_DINER_UP);
      case 'Ջ':
        return of(a % 3 === 0 ? T.E3_LOUNGE2 : T.E3_LOUNGE, T.E3_LOUNGE_UP, T.E3_LOUNGE_UP);
      case 'Ռ':
        return step ? T.E3_END_TOP : of(a % 3 === 1 ? T.E3_END2 : T.E3_END, T.E3_END_UP, T.E3_END_UP, T.E3_END_UP, T.E3_END_UP, T.E3_END_TOP);
      default:
    }
    return super.strata(k, x, z, dx, dz);
  }

  protected override ceiling(x: number, z: number): number {
    const i = z * this.w + x;
    const lamp = this.lampCells.has(i);
    const own = this.roofTex.get(i);
    if (own !== undefined) return own;
    switch (this.floor(x, z)) {
      case 'Գ':
        return lamp ? T.E3_COFFER_LAMP : T.E3_COFFER;
      case 'Ծ':
        // Binder alle sechs Felder, in jedem zweiten Feld eine Lampe
        return x % 6 === 2 ? (lamp ? T.E3_VAULT_LAMP : T.E3_VAULT_RIB) : T.E3_VAULT;
      case 'Տ':
        return T.E3_TUNNEL;
      case 'Հ':
      case 'Ձ':
      case 'Ղ':
      case 'Մ':
      case 'Ը':
        return lamp ? T.E3_SHED_LAMP : T.E3_SHED_CEIL;
      case 'Զ':
      case 'Դ':
      case 'Ժ':
      case 'Ի':
      case 'Լ':
      case 'Ճ':
        return lamp ? T.E1_PLASTER_LAMP : T.E1_PLASTER;
      case 'Յ':
      case 'Շ':
        return lamp ? T.E3_ROOF3_LAMP : T.E3_ROOF3;
      case 'Ն':
        return T.E3_BELLOWS;
      case 'Ո':
      case 'Չ':
      case 'Պ':
        return lamp ? T.E3_DINER_LAMP : T.E3_DINER_ROOF;
      case 'Ջ':
        return lamp ? T.E3_LOUNGE_LAMP : T.E3_LOUNGE_ROOF;
      case 'Ռ':
        return lamp ? T.E3_END_LAMP : T.E3_END_CEIL;
      case 'ւ':
        return T.E0_BRASS;
      case 'ъ':
        return T.E3_JAMB;
      case 's':
        return z > 59 ? T.E3_BELLOWS : super.ceiling(x, z);
      case 'l':
        return super.ceiling(x, z);
      default:
        return lamp ? T.E3_COFFER_LAMP : T.E3_COFFER;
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
    const stair = (ch: string, dx: number, dz: number): CellType => open(ch, T.E3_TREAD, { stair: [dx, dz], riserTex: T.E3_STAIRFRONT });
    /** Säule: das Kapitell sitzt unter der Decke, unter der man steht */
    const post =
      (base: number, shaft: number, cap: number, ring = shaft) =>
      (k: number, x: number, z: number, dx: number, dz: number): number => {
        const at = this.levelAt(x - dx, z - dz);
        const n = Math.ceil(this.ceilAt(x - dx, z - dz) - at - 0.01),
          q = k - at;
        return q <= 0 ? base : q >= n - 1 ? cap : q === 2 ? ring : shaft;
      };
    /** Seite eines Wagenfensters: von draußen Blech, von drinnen die Verkleidung des Wagens */
    const side: Tex = (x, z, dx, dz) => this.strata(0, x, z, dx, dz);
    Object.assign(out, {
      X: wall(TALL),
      Ш: wall(TALL, post(T.E3_COL_BASE, T.E3_COL, T.E3_COL_CAP, T.E3_COL_RING)),
      Ս: wall(TALL, post(T.E3_PILLAR_BASE, T.E3_PILLAR, T.E3_PILLAR_CAP)),
      Վ: wall(CAR_TOP),
      ւ: { ...block(0.5, side, T.E0_BRASS), lintel: this.over(0, 0, CAR_TOP) },
      Ǹ: stair('Ǹ', 0, -1),
      Ṩ: stair('Ṩ', 0, 1),
      Ẇ: stair('Ẇ', -1, 0),
      Ọ: stair('Ọ', 1, 0),
      Ա: open('Ա', T.E3_TERR),
      Բ: open('Բ', two(T.E3_TERR_HONEY, T.E3_TERR)),
      Գ: open('Գ', two(T.E3_CON_FLOOR, T.E3_CON_FLOOR2)),
      Դ: open('Դ', T.E3_THIRD_FLOOR),
      Ե: open('Ե', T.E3_FIRST_FLOOR),
      Զ: open('Զ', two(T.E3_BUF_FLOOR, T.E3_BUF_FLOOR2)),
      Ը: open('Ը', T.E3_LUG_FLOOR),
      Թ: open('Թ', two(T.E3_CON_FLOOR, T.E3_CON_FLOOR2)),
      Ժ: open('Ժ', T.E0_HERRING),
      Ի: open('Ի', T.E0_HERRING),
      Լ: open('Լ', two(T.E3_BUF_FLOOR, T.E3_CON_FLOOR)),
      Խ: open('Խ', T.E3_FIRST_FLOOR),
      Ծ: open('Ծ', two(T.E3_PLAT, T.E3_PLAT2), { riserTex: T.E3_FACE }),
      Տ: open('Տ', T.E3_BED),
      Հ: open('Հ', T.E3_SHED_FLOOR, { riserTex: T.E3_PIT }),
      Ձ: open('Ձ', T.E3_SHED_FLOOR),
      Ղ: open('Ղ', T.E2_PLATE),
      Ճ: open('Ճ', T.E0_HERRING),
      Մ: open('Մ', T.E3_PLAT2),
      Յ: open('Յ', T.E3_VAN_FLOOR),
      Ն: open('Ն', T.E3_BELLOWS_FLOOR),
      Շ: open('Շ', T.E3_LINO3),
      Ո: open('Ո', T.E3_COMP_FLOOR),
      Չ: open('Չ', T.E3_COMP_FLOOR),
      Պ: open('Պ', T.E3_DINER_FLOOR),
      Ջ: open('Ջ', two(T.E3_LOUNGE_FLOOR, T.E3_LOUNGE_FLOOR2)),
      Ռ: open('Ռ', two(T.E3_END_FLOOR, T.E3_END_FLOOR2)),
      ъ: block(0.5, T.E3_SILL, T.E0_BRASS),
      ա: block(0.5, T.E3_KIOSK, T.E3_KIOSK_TOP),
      բ: block(0.5, T.E3_SLAT, T.E3_SLAT_TOP),
      գ: block(0.5, T.E3_LEATHER, T.E3_LEATHER_TOP),
      դ: block(0.5, T.E3_COUNTER, T.E3_COUNTER_TOP),
      ե: block(0.5, T.E3_CAKES, T.E3_CAKES_TOP),
      զ: block(1.5, (x, z) => (h2(x * 5, z * 3) < 0.5 ? T.E3_RACK : T.E3_RACK2), T.E2_HEAD, {}, T.E3_RACK2),
      է: block(0.5, T.E3_BELT, T.E3_BELT_TOP),
      ը: block(1.5, (x, z) => (h2(x * 7, z * 3) < 0.5 ? T.E3_LOCKER : T.E3_LOCKER2), T.E2_HEAD, {}, T.E3_LOCKER2),
      թ: block(0.5, T.E0_DESK, two(T.E0_DESK_TOP, T.E0_DESK_TOP2)),
      ժ: block(0.125, T.E3_FACE, (_x, z) => (z === 48 || z === 49 ? T.E3_TRACK : T.E3_BED)),
      ի: block(0.5, T.E3_RAIL, T.E3_RAIL_TOP),
      լ: block(0.5, T.E3_BENCHW, T.E3_BENCHW_TOP),
      խ: block(2, T.E3_WHEELS, T.E3_BOILER_TOP, {}, T.E3_BOILER),
      ծ: block(1, T.E3_WHEELS, T.E2_BOILER_TOP),
      կ: block(1.5, T.E3_GEAR, T.E3_RECT_TOP, {}, T.E3_CONV_UP),
      հ: block(1, T.E3_RECT, T.E3_RECT_TOP),
      ձ: block(0.5, T.E3_LEVERS, T.E3_LEVERS_TOP),
      ղ: block(0.5, T.E3_MODEL, (x, z) => T.E3_MODEL_TOP + Math.floor(h2(x * 3 + 1, z * 7) * 3)),
      ճ: block(0.5, T.E3_SILL, (x, z) => (h2(x * 7, z * 3) < 0.5 ? T.E0_BED_TOP : T.E0_BED_TOP2)),
      մ: block(0.5, T.E3_MAIL, T.E3_MAIL_TOP),
      յ: block(0.5, T.E3_SEAT3, T.E3_SEAT3_TOP),
      ն: block(1, T.E3_WOOD3, T.E0_WOODTOP),
      շ: block(0.5, T.E3_PLUSH, T.E3_PLUSH_TOP),
      ո: block(0.5, T.E2_CLOTH, (x, z) => (h2(x * 5, z * 11) < 0.5 ? T.E2_CLOTH_TOP : T.E2_CLOTH_TOP2)),
      չ: block(0.5, T.E3_GALLEY, T.E0_CHROME_TOP),
      պ: block(0.5, T.E3_COUCH, T.E3_COUCH_TOP),
      ջ: block(0.5, T.E3_BARS, T.E0_CHROME_TOP),
      // (unter freiem Himmel, ohne Decke darüber)
      ռ: { solid: true, height: 0.25, ceil: 0, segs: [], topTex: (_x, z) => T.E3_RUN + 4 * (z - 67), shade: 1 },
      ս: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.E3_RUN + 12 }], topTex: T.E3_RUN + 16, shade: 1 },
    } satisfies Record<string, CellType>);
  }
}
