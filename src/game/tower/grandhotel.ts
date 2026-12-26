// Baukasten des Grandhotels (Turmsturm, Etage 2): das Hotel „Zenit“ mit seinem Badehaus und dem, was darunter liegt. Er steht
// auf dem der Großen Halle (halle.ts) und tauscht deren schwarzen Marmor gegen Elfenbein, Puderrosa, Champagnergold und
// Türkis. Neu sind Treppen in alle vier Himmelsrichtungen (flight), Räume mit gestutzten Ecken (octagon) und das
// Schwimmbecken, dessen Wände unter Wasser anders aussehen als darüber.
//
//   Wände      X Wand: der Boden davor bestimmt, wie sie aussieht       Ш Säule
//              ъ Fenster: eine Brüstung, darüber Glas – man sieht und schießt hindurch
//   Böden      siehe zeichen.ts (GRAND_CEIL)
//   Möbel      ŕ Rezeption      ḧ Sofa           ṗ Pflanzkübel    ḃ Balustrade     ŧ Teetisch       ƀ Brunnen       ṕ Flügel
//              ł Bett           ń ... sein Kopf  ņ Kommode        ŝ Schrank (1,5)  ẃ Wanne          ŵ Waschtisch
//              ľ Wäscheregal    ẘ Waschmaschine (1)               ĵ Vitrine        ƒ Frisiertisch   ĸ Kühlschrank (1,5)
//              ṙ Tafel          ȓ Buffet         ş Polsterbank    ķ Herd           ǩ Küchenblock
//              ƈ Fass (1)       ẁ Weinregal (1,5)                 ų Kabine (1,5)   ū Bank           ḋ Liege
//              ḥ Bauchstein     ĥ Marmorbank     ṃ Kessel (1,5)   ṁ Pumpe (1)      ṇ Rohre          ṡ Schaltpult
//              č Roulette       ć Kartentisch    ċ Spielautomat (1,25)             ƣ Bar            ƥ Flaschenregal (1,5)
//              ǫ Sitznische     ĝ Kasse          ḿ Schminktisch   ǵ Kostüme (1,5)
//   dazu aus der Halle: г Theke, т Tischchen, й Sockel, я Koffer, н Marmortisch
//
// Höhen zählen ab der Grube des Casinos (0): dessen Boden, der Maschinenraum und der tiefe Grund des Beckens liegen auf 1, der
// Hof des Palmenhofs auf 2, das Hotel und der Beckenrand auf 3.
import { T } from '../../art/tiles/ids';
import { type CellType, type Tex, h2 } from '../arena';
import type { Dir, Trim } from './halle';
import { HallPlan } from './halle';

const TALL = 9;
/** So hoch steht das Wasser im Becken, und so hoch liegt der Boden ringsum */
export const WATERLINE = 3;
/** Zeichen der Treppen, nach der Richtung, in die sie steigen */
const UP: Record<Dir, string> = { n: 'Ǹ', s: 'Ṩ', w: 'Ẇ', e: 'Ọ' };
/** Die Fenster der Schwimmhalle: alle so viele Felder ein Pfeiler */
const BAY = 4;

export class GrandPlan extends HallPlan {
  protected override readonly stairs = 'ǸṨẆỌ';
  protected override readonly walls: string = 'XШ';
  protected override readonly high = TALL;
  protected override readonly gate = TALL;
  protected override readonly trim: Trim = { head: T.E2_HEAD, foot: [T.E2_ASHLAR, T.E2_ASHLAR_UP], riser: T.E2_ASHLAR_UP, jamb: T.E2_JAMB, sill: T.E0_BRASS };
  /** Treppen: der Raum, zu dem ihre Wände gehören, und die Höhe, ab der sie zählen */
  protected readonly faces = new Map<number, [string, number]>();

  constructor(w: number, d: number) {
    super(w, d, TALL);
  }

  /** (auch der tiefste Boden setzt seine Höhe: Gruben liegen mitten in höheren Räumen) */
  override room(x0: number, z0: number, x1: number, z1: number, ch: string, q = 0): void {
    this.box(x0, z0, x1, z1, ch);
    this.raise(x0, z0, x1, z1, q);
  }

  /** Treppe über das Rechteck, steigt nach `to`; `q` ist ihr Fuß in Vierteln, `room`/`level` wie die Wände daneben */
  flight(x0: number, z0: number, x1: number, z1: number, to: Dir, q: number, room: string, level: number, roof: number): void {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const k = to === 'n' ? z1 - z : to === 's' ? z - z0 : to === 'w' ? x1 - x : x - x0;
        this.room(x, z, x, z, UP[to], q + 2 * k);
        this.faces.set(z * this.w + x, [room, level]);
      }
    }
    this.roof(x0, z0, x1, z1, roof);
  }

  /** Ruft fn für jede Zelle eines Achtecks um (cx, cz): r ist sein halber Durchmesser, `cut` schneidet die Ecken ab; dazu, wie weit sie innen liegt */
  octagon(cx: number, cz: number, r: number, cut: number, fn: (x: number, z: number, edge: number) => void): void {
    for (let z = cz - r; z < cz + r; z++) {
      for (let x = cx - r; x < cx + r; x++) {
        const a = Math.abs(x + 0.5 - cx),
          b = Math.abs(z + 0.5 - cz);
        if (a + b <= cut) fn(x, z, Math.min(r - 0.5 - a, r - 0.5 - b, (cut - a - b) * 0.7));
      }
    }
  }

  /** Fenster: Brüstung, Glas in Bronze */
  sash(x0: number, z0: number, x1: number, z1: number, base: number, top: number, sprite = 'e2glas'): void {
    this.glazed(x0, z0, x1, z1, base, top, sprite);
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
    const of = (...t: number[]): number => t[Math.max(0, Math.min(t.length - 1, k))];
    /** über einer offenen Zelle desselben Raums: die Stirn einer Stufe in der Decke */
    const step = this.floor(x, z) === f;
    switch (f) {
      case 's':
        return k < 1 ? T.TW_CONCRETE : T.TW_CONCRETE_UP;
      case 'l':
        return k < 1 ? T.E0_CAB : T.E0_CAB_UP;
      case 'D':
      case 'ъ':
        return T.E2_JAMB;
      case 'Ḧ':
        return step ? T.E2_FOY_TOP : of(T.E2_FOY_DADO, a % 4 === 1 ? T.E2_FOY_WALL2 : T.E2_FOY_WALL, T.E2_FOY_UP, T.E2_FOY_TOP);
      case 'Ṗ':
        return step ? T.E2_DRUM : of(T.E2_LATTICE, T.E2_MURAL + 4 + (a & 3), T.E2_MURAL + (a & 3), T.E2_COURT_TOP);
      case 'Ḟ':
        return of(T.E2_HALLW, T.E2_HALLW_UP, T.E2_HALLW_UP);
      case 'Ẑ':
        return of(T.E2_ROOM, T.E2_ROOM_UP, T.E2_ROOM_UP);
      case 'Ẓ':
        return of(T.E2_ROOM2, T.E2_ROOM2_UP, T.E2_ROOM2_UP);
      case 'Ṡ':
        return step ? T.E2_FOY_TOP : of(T.E2_SUITE, T.E2_SUITE_UP, T.E2_SUITE_UP, T.E2_FOY_TOP);
      case 'Ḃ':
        return of(T.E2_BATH, T.E2_SPA_UP, T.E2_SPA_UP);
      case 'Ẅ':
        return of(T.E2_SERV, T.E2_SERV_UP, T.E2_SERV_UP);
      case 'Ĵ':
        return of(h2(x * 3 + 1, z * 7) < 0.5 ? T.E2_JEWEL : T.E2_JEWEL2, T.E2_SUITE_UP, T.E2_SUITE_UP);
      case 'Ƒ':
        return of(T.E2_SALON, T.E2_ROOM_UP, T.E2_ROOM_UP);
      case 'Ṙ':
        return step ? T.E2_DINE_TOP : of(T.E2_DINE_DADO, a % 3 === 1 ? T.E2_DINE2 : T.E2_DINE, a % 3 === 1 ? T.E2_DINE2_UP : T.E2_DINE_UP, T.E2_DINE_UP, T.E2_DINE_TOP);
      case 'Ǩ':
        return of(T.E2_COOK, T.E2_COOK_UP, T.E2_COOK_UP);
      case 'Ẉ':
        return of(h2(x * 5, z * 3 + 2) < 0.3 ? T.E2_VAULT2 : T.E2_VAULT, T.E2_VAULT);
      case 'Ṽ':
        return step ? T.E2_DECK_TOP : of(T.E2_SPA, T.E2_SPA_UP, T.E2_SPA_UP, T.E2_DECK_TOP);
      case 'Ų':
        return of(T.E2_SPA, T.E2_SPA_UP, T.E2_SPA_UP);
      case 'Ḋ': {
        if (step || this.floor(x, z) === 'Ḇ') return T.E2_DECK_TOP;
        // im Osten hohe Fenster auf die Stadt, zwischen Pfeilern
        if (dx > 0 && x > 70) return z % BAY === 1 ? (k < 1 ? T.E2_DECK_WALL : T.E2_DECK_PIER) : of(T.E2_DECK_WALL, T.E2_WIN, T.E2_WIN, T.E2_WIN_UP, T.E2_DECK_TOP);
        return of(T.E2_DECK_WALL, T.E2_DECK_BAND, T.E2_DECK_UP, T.E2_DECK_FRIEZE, T.E2_DECK_TOP);
      }
      case 'Ḇ': {
        const y = k + this.levelAt(fx, fz);
        if (this.floor(x, z) === 'Ḋ') return y === 7 ? T.E2_DECK_FRIEZE : T.E2_DECK_TOP;
        return y < WATERLINE ? T.E2_POOL_WALL : [T.E2_DECK_BAND, T.E2_DECK_UP, T.E2_DECK_UP, T.E2_DECK_UP, T.E2_DECK_FRIEZE, T.E2_DECK_TOP][Math.min(5, y - WATERLINE)];
      }
      case 'Ḥ':
        return step ? T.E2_HAMMAM_TOP : of(T.E2_HAMMAM, T.E2_HAMMAM_UP, T.E2_HAMMAM_TOP, T.E2_HAMMAM_UP);
      case 'Ḻ':
        return of(T.E2_CEDAR, T.E2_CEDAR_UP, T.E2_CEDAR_UP);
      case 'Ṃ':
        return of(h2(x * 7 + 1, z * 3) < 0.35 ? T.E2_ENGINE2 : T.E2_ENGINE, T.E2_ENGINE_UP, h2(x, z * 5) < 0.5 ? T.E2_ENGINE_UP : T.E2_ENGINE_PIPE, T.E2_ENGINE_PIPE, T.E2_ENGINE_UP);
      case 'Ṉ':
        return of(T.E2_TUNNEL, T.E2_TUNNEL_UP, T.E2_TUNNEL_UP);
      case 'Č':
        return step ? T.E2_CAS_BULBS : of(T.E2_CAS_DADO, a % 4 === 1 ? T.E2_CAS2 : T.E2_CAS, a % 4 === 1 ? T.E2_CAS2_UP : T.E2_CAS_UP, T.E2_CAS_BULBS, T.E2_CAS_UP, T.E2_CAS_UP, T.E2_CAS_TOP);
      case 'Ç':
        return this.floor(x, z) === 'Č' || step ? T.E2_CAS_BULBS : T.E2_CAS_DADO;
      case 'Ǫ':
      case 'Ṿ':
        return of(T.E2_SPEAK, T.E2_SPEAK_UP, T.E2_SPEAK_UP);
      case 'Ǵ':
        return of(T.E2_STAR, T.E2_SPEAK_UP, T.E2_SPEAK_UP);
      default:
        return T.E2_FOY_UP;
    }
  }

  protected override ceiling(x: number, z: number): number {
    const i = z * this.w + x;
    const lamp = this.lampCells.has(i);
    const own = this.roofTex.get(i);
    if (own !== undefined) return own;
    switch (this.floor(x, z)) {
      case 'Ṙ':
        return lamp ? T.E2_DINE_LAMP : T.E2_DINE_CEIL;
      case 'Ṡ':
        return lamp ? T.E2_DINE_LAMP : T.E2_DINE_CEIL;
      case 'Ẉ':
        return T.E2_VAULT_CEIL;
      case 'Ḋ':
      case 'Ṽ':
      case 'Ų':
      case 'Ṉ':
      case 'Ḃ':
        return lamp ? T.E2_DECK_LAMP : T.E2_DECK_CEIL;
      case 'Ḇ':
        return (x + z) % 2 ? T.E2_GLASSB : T.E2_GLASSB2;
      case 'Ḥ':
        return h2(x * 5 + 1, z * 3 + 2) < 0.6 ? T.E2_DOMESTAR : T.E2_HAMMAM_UP;
      case 'Ḻ':
        return lamp ? T.E2_SUNLAMP : T.E2_CEDAR_UP;
      case 'Ṃ':
        return lamp ? T.E2_ENGINE_LAMP : T.E2_ENGINE_CEIL;
      case 'Č':
      case 'Ç':
        return lamp ? T.E2_CAS_LAMP : T.E2_CAS_CEIL;
      case 'Ǫ':
      case 'Ṿ':
      case 'Ǵ':
        return lamp ? T.E0_TIN_LAMP : T.E0_TIN;
      case 'Ẑ':
      case 'Ẓ':
      case 'Ẅ':
      case 'Ǩ':
      case 'Ƒ':
      case 'Ĵ':
        return lamp ? T.E1_PLASTER_LAMP : T.E1_PLASTER;
      case 'ъ':
        return T.E2_JAMB;
      default:
        return lamp ? T.E2_COFFER_LAMP : T.E2_COFFER;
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
    const stair = (ch: string, dx: number, dz: number): CellType => open(ch, T.E2_TREAD, { stair: [dx, dz], riserTex: T.E2_STAIRFRONT });
    Object.assign(out, {
      X: wall(TALL),
      // (Säulen: das Kapitell sitzt unter der Decke, unter der man steht)
      Ш: wall(TALL, (k, x, z, dx, dz) => {
        const at = this.levelAt(x - dx, z - dz);
        const n = Math.ceil(this.ceilAt(x - dx, z - dz) - at - 0.01),
          q = k - at;
        return q <= 0 ? T.E2_COL_BASE : q >= n - 1 ? T.E2_COL_CAP : q === 2 ? T.E2_COL_RING : T.E2_COL;
      }),
      Ǹ: stair('Ǹ', 0, -1),
      Ṩ: stair('Ṩ', 0, 1),
      Ẇ: stair('Ẇ', -1, 0),
      Ọ: stair('Ọ', 1, 0),
      Ḧ: open('Ḧ', two(T.E2_FOY_FLOOR, T.E2_FOY_FLOOR2)),
      Ṗ: open('Ṗ', two(T.E2_SCALLOP, T.E2_SCALLOP2)),
      Ḟ: open('Ḟ', T.E2_CARPET),
      Ẑ: open('Ẑ', T.E2_RUG),
      Ẓ: open('Ẓ', T.E2_RUG2),
      Ṡ: open('Ṡ', T.E2_SUITE_FLOOR),
      Ḃ: open('Ḃ', T.E2_BATH_FLOOR),
      Ẅ: open('Ẅ', T.E1_LINO2),
      Ĵ: open('Ĵ', T.E2_JEWEL_FLOOR),
      Ƒ: open('Ƒ', two(T.E2_SALON_FLOOR, T.E2_SALON_FLOOR2)),
      Ṙ: open('Ṙ', T.E2_DINE_FLOOR),
      Ǩ: open('Ǩ', T.E2_COOK_FLOOR),
      Ẉ: open('Ẉ', T.E2_COBBLE),
      Ṽ: open('Ṽ', two(T.E2_WAVE, T.E2_WAVE2)),
      Ų: open('Ų', T.E2_SLATS),
      Ḋ: open('Ḋ', two(T.E2_DECK, T.E2_DECK2), { riserTex: T.E2_POOL_WALL }),
      // (die Stirn zum Becken und die Stufen darin: Fliesen wie seine Wände)
      Ḇ: open('Ḇ', two(T.E2_POOL, T.E2_POOL2), { riserTex: T.E2_POOL_WALL }),
      Ḥ: open('Ḥ', two(T.E2_HAMMAM_FLOOR, T.E2_HAMMAM_FLOOR2)),
      Ḻ: open('Ḻ', T.E2_SLATS),
      Ṉ: open('Ṉ', T.E2_TUNNEL_FLOOR),
      Ṃ: open('Ṃ', T.E2_PLATE, { riserTex: T.E2_ENGINE_PIPE }),
      Č: open('Č', T.E2_CAS_CARPET, { riserTex: T.E2_CAS_BULBS }),
      Ç: open('Ç', two(T.E2_CAS_LACQ, T.E2_CAS_LACQ2)),
      Ǫ: open('Ǫ', T.E2_BAR_FLOOR),
      Ṿ: open('Ṿ', T.E2_BAR_FLOOR),
      Ǵ: open('Ǵ', T.E2_BAR_FLOOR),
      ъ: block(0.5, T.E2_SILL, T.E0_BRASS),
      ŕ: block(0.5, T.E2_RECEP, T.E2_RECEP_TOP),
      ḧ: block(0.5, T.E2_SOFA, T.E2_SOFA_TOP),
      ṗ: block(0.5, T.E2_PLANTER, (x, z) => (h2(x * 7, z * 3) < 0.5 ? T.E0_BED_TOP : T.E0_BED_TOP2)),
      ḃ: block(0.5, T.E2_RAIL, T.E2_RAIL_TOP),
      ŧ: block(0.5, T.E2_TEA, T.E2_TEA_TOP),
      ƀ: block(0.5, T.E2_FOUNT, T.WATER),
      ṕ: block(0.5, T.E2_PIANO, T.E2_PIANO_TOP),
      ł: block(0.5, T.E2_BED, T.E2_BED_TOP),
      ń: block(0.5, T.E2_BED, T.E2_PILLOW),
      ņ: block(0.5, T.E2_DRESSER, T.E0_WOODTOP),
      ŝ: block(1.5, T.E2_WARDROBE, T.E2_HEAD, {}, T.E2_WARDROBE),
      ẃ: block(0.5, T.E2_TUB, T.E2_TUB_TOP),
      ŵ: block(0.5, T.E2_BASIN, T.E2_BASIN_TOP),
      ľ: block(1.25, T.E2_LINEN, T.E2_HEAD),
      ẘ: block(1, T.E2_WASHER, T.E0_CHROME_TOP),
      ĵ: block(0.5, T.E2_SHOW, T.E2_SHOW_TOP),
      ƒ: block(0.5, T.E2_VANITY, T.E2_VANITY_TOP),
      ṙ: block(0.5, T.E2_CLOTH, (x, z) => (h2(x * 5, z * 11) < 0.5 ? T.E2_CLOTH_TOP : T.E2_CLOTH_TOP2)),
      ȓ: block(0.5, T.E2_BUFFET, T.E2_CLOTH_TOP2),
      ş: block(0.5, T.E2_BANQ, T.E2_BANQ_TOP),
      ķ: block(0.5, T.E2_STOVE, T.E2_STOVE_TOP),
      ǩ: block(0.5, T.E2_PREP, T.E2_PREP_TOP),
      ĸ: block(1.5, T.E2_FRIDGE, T.E0_CHROME_TOP, {}, T.E2_FRIDGE),
      ƈ: block(1, T.E2_CASK, T.E2_CASK_TOP),
      ẁ: block(1.5, T.E2_WINE, T.E2_HEAD, {}, T.E2_WINE),
      ų: block(1.5, T.E2_CABIN, T.E2_HEAD, {}, T.E2_CABIN),
      ū: block(0.5, T.E2_SLAB, T.E2_SLATS),
      ḋ: block(0.5, T.E2_LOUNGE, T.E2_LOUNGE_TOP),
      ḥ: block(0.5, T.E2_SLAB, T.E2_SLAB_TOP),
      ĥ: block(0.5, T.E2_SLAB, T.E2_HAMMAM_FLOOR2),
      ṃ: block(1.5, T.E2_BOILER, T.E2_BOILER_TOP, {}, T.E2_ENGINE_PIPE),
      ṁ: block(1, T.E2_PUMP, T.E2_BOILER_TOP),
      ṇ: block(0.5, T.E2_PIPES, T.E2_PIPES_TOP),
      ṡ: block(0.5, T.E0_DESK, (x, z) => ((x + z) % 2 ? T.E0_DESK_TOP : T.E0_DESK_TOP2)),
      č: block(0.5, T.E2_TABLE, (x, z) => ((x + z) % 2 ? T.E2_ROUL_TOP : T.E2_ROUL_TOP2)),
      ć: block(0.5, T.E2_TABLE, T.E2_CARD_TOP),
      ċ: block(1.25, (x, z) => ((x + z) % 2 ? T.E2_SLOT : T.E2_SLOT2), T.E2_HEAD, {}, T.E2_SLOT_HEAD),
      ƣ: block(0.5, T.E2_BARC, T.E2_BARC_TOP),
      ƥ: block(1.5, T.E2_SPIRITS, T.E2_HEAD, {}, T.E2_SPIRITS),
      ǫ: block(0.5, T.E2_BANQ, T.E2_BANQ_TOP),
      ĝ: block(0.5, T.E2_CAGE, T.E2_RECEP_TOP),
      ḿ: block(0.5, T.E2_VANITY, T.E2_VANITY_TOP),
      ǵ: block(1.5, T.E2_COSTUME, T.E2_HEAD, {}, T.E2_COSTUME),
    } satisfies Record<string, CellType>);
  }
}
