// Baukasten des Neonviertels (Einsatz „Neonviertel“): Straßen unter freiem Himmel, Häuser mit Läden und Leuchtreklame, ein Markt
// am Kanal, ein Club, der Kai. Er steht auf dem der Großen Halle (halle.ts), teilt mit dem Turm aber nur die Technik.
//
//   Wände      X Mauer: der Boden davor bestimmt, wie sie aussieht – im Freien das Haus, zu dem sie gehört (house)
//              Ħ hohes Haus     Ŧ Glasturm     Ш Stütze     門 Pfosten eines Tors (4,5)     ъ Schaufenster     Σ das andere Ufer
//   Böden      siehe zeichen.ts (CITY_CEIL)
//   im Freien  ア イ Auto (flach, Kabine; siehe car)   ロ Lieferwagen   ゴ Müllcontainer   ビ Bierkästen   自 Getränkeautomat (1,25)
//              電 Stromkasten   水 Wasser   柵 Geländer am Kanal   台 Marktstand   鉢 Blumenkübel   函 Container (2,5)   杭 Poller
//   drinnen    棚 Regal (1)    冷 Kühlwand (1,5)    会 Kasse    洗 Waschmaschine (1)    椅 Bank    機 Spielautomat (1)    食 Tresen    衣 Mäntel
//              卓 Tisch        酒 Bar               革 Sofa     光 Leuchttisch           響 Lautsprecher (2)   皿 DJ-Pult
//              欄 Geländer im Club    箱 Flightcase   鏡 Schminktisch   魚 Aquarium (2)   机 Schreibtisch   個 Kabine (1)
//
// Höhen zählen ab der Tanzfläche (0): Straße, Markt und Kai liegen auf 1, Terrasse, Bühne und VIP auf 2, das Wasser bei 0,3.
import { T } from '../../art/tiles/ids';
import { type CellType, type Seg, type Tex, h2 } from '../arena';
import { HallPlan, type Trim } from './halle';
import { CITY_CEIL } from './zeichen';

const TALL = 9;
/** So hoch steht das Wasser im Kanal und im Hafen */
export const SEA = 0.3125;
/** So hoch ist ein Tor im Freien: darüber liegt nur ein Balken, keine Mauer */
export const GATE = 3.125;
/** Böden unter freiem Himmel */
const OUT = 'აბგდვზეთ';

/** Ein Haus: was unten steht (der Reihe nach), das Leuchtband darüber, und woraus es gebaut ist */
export interface House {
  shops: number[];
  band?: number;
  skin: 'beton' | 'ziegel' | 'glas' | 'club' | 'speicher';
}
const SKIN = {
  beton: [T.N_UP, T.N_UP_DARK, T.N_UP_WARM, T.N_UP_TV, T.N_UP_PINK, T.N_UP_AC, T.N_UP_BALC, T.N_UP_PIPE],
  ziegel: [T.N_BR, T.N_BR_DARK, T.N_BR_WARM, T.N_BR_WARM, T.N_BR_DARK, T.N_BR_AC, T.N_BR_AC, T.N_BR],
};
/** so oft kommt jede davon vor */
const ODDS = [0.16, 0.46, 0.58, 0.68, 0.74, 0.88, 0.96, 1];

/** Wohin ein Auto schaut */
export type Heading = 'n' | 's' | 'w' | 'e';
interface CarCell {
  /** erste Kachel seiner Teile (T.N_CAR …), Nase, wievielte Zelle von vorn, linke oder rechte Hälfte (in Fahrtrichtung) */
  tex: number;
  to: Heading;
  k: number;
  right: boolean;
}

export class CityPlan extends HallPlan {
  protected override readonly stairs: string = 'ფქღყ';
  protected override readonly walls: string = 'XĦŦШΣ門';
  protected override readonly high: number = TALL;
  protected override readonly gate: number = TALL;
  protected override readonly trim: Trim = { head: T.N_HEAD, foot: T.N_CANAL, riser: T.N_KERB, jamb: T.N_JAMB, sill: T.N_JAMB };
  private readonly houses = new Map<number, House & { a: number }>();
  private readonly cars = new Map<number, CarCell>();

  /** Hauswand: alles, was man von draußen von ihr sieht, gehört zu diesem Haus */
  house(x0: number, z0: number, x1: number, z1: number, h: House): void {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.houses.set(z * this.w + x, { ...h, a: x1 > x0 && z1 === z0 ? x - x0 : z - z0 });
  }

  /** Auto, zwei Zellen breit und vier lang, die Nase nach `to` */
  car(x: number, z: number, to: Heading, tex: number): void {
    const along = to === 'w' || to === 'e';
    for (let k = 0; k < 4; k++) {
      for (let s = 0; s < 2; s++) {
        // k zählt von der Nase, s von links (in Fahrtrichtung)
        const cx = along ? x + (to === 'w' ? k : 3 - k) : x + (to === 'n' ? s : 1 - s),
          cz = along ? z + (to === 'e' ? s : 1 - s) : z + (to === 'n' ? k : 3 - k);
        this.put(cx, cz, cx, cz, k === 0 || k === 3 ? 'ア' : 'イ');
        this.cars.set(cz * this.w + cx, { tex, to, k, right: s === 1 });
      }
    }
  }

  /** Was man von einem Auto sieht: Seite, Nase, Heck */
  private carSide(cx: number, cz: number, dx: number, dz: number): number {
    const c = this.cars.get(cz * this.w + cx);
    if (!c) return T.N_CAR + 5;
    const look = dx > 0 ? 'e' : dx < 0 ? 'w' : dz > 0 ? 's' : 'n';
    const back: Record<Heading, Heading> = { n: 's', s: 'n', w: 'e', e: 'w' };
    // (von vorn liegt seine linke Hälfte rechts)
    if (look === back[c.to]) return c.k === 0 ? c.tex + (c.right ? 1 : 2) : c.tex + 6;
    if (look === c.to) return c.k === 3 ? c.tex + (c.right ? 4 : 3) : c.tex + 6;
    return c.k === 0 || c.k === 3 ? c.tex : c.tex + 5;
  }

  /** Marktstand: ein Dach auf vier Seiten, darunter der Tresen – die Zeichen C (Tresen) und . (frei) geben seine Form */
  stand(x0: number, z0: number, rows: string[], kind: 0 | 1 | 2): void {
    const w = rows[0].length;
    this.box(x0, z0, x0 + w - 1, z0 + rows.length - 1, 'ე');
    this.raise(x0, z0, x0 + w - 1, z0 + rows.length - 1, 4);
    for (let z = z0; z < z0 + rows.length; z++) for (let x = x0; x < x0 + w; x++) this.kinds.set(z * this.w + x, kind);
    rows.forEach((row, j) => {
      for (let i = 0; i < w; i++) if (row[i] === 'C') this.put(x0 + i, z0 + j, x0 + i, z0 + j, '台');
    });
  }
  private readonly kinds = new Map<number, number>();
  private kind(x: number, z: number): number {
    return this.kinds.get(z * this.w + x) ?? 0;
  }

  protected override levelAt(x: number, z: number): number {
    return Math.floor((this.steps.get(z * this.w + x) ?? 0) * 0.25 + 0.01);
  }

  protected override strata(k: number, x: number, z: number, dx: number, dz: number): number {
    const fx = x - dx,
      fz = z - dz;
    const f = this.floor(fx, fz);
    const own = this.fieldAt(k, x, z, dx, dz);
    if (own !== undefined) return own;
    if (this.floor(x, z) === 'Σ') return T.N_SHORE + (k > 1 ? 3 : Math.floor(h2(x * 3 + 1, k * 7) * 3));
    if (this.floor(x, z) === 'ე') return [T.N_VAL_R, T.N_VAL_B, T.N_VAL_O][this.kind(x, z)];
    const a = dx !== 0 ? z : x;
    const of = (...t: number[]): number => t[Math.max(0, Math.min(t.length - 1, k))];
    const step = this.floor(x, z) === f;
    if (OUT.includes(f)) return this.outer(k, x, z, dx, dz);
    switch (f) {
      case 's':
        return k < 1 ? T.TW_CONCRETE : T.TW_CONCRETE_UP;
      case 'D':
      case 'ъ':
        return T.N_JAMB;
      case 'ი':
        return of(T.N_KWALL, T.N_KWALL, T.N_KWALL);
      case 'კ':
        return of(T.N_WWALL, T.N_WWALL, T.N_WWALL);
      case 'ლ':
        return k === 0 ? T.N_AWALL_UP : k === 1 ? T.N_AWALL : T.N_AWALL_UP;
      case 'მ':
        return of(T.N_NWALL, T.N_PAPER, T.N_NWALL);
      case 'ნ':
        return of(a % 5 === 2 ? T.N_METER : T.N_GWALL, T.N_GUP, T.N_GUP);
      case 'ო':
        return of(T.N_CWALL_M, T.N_CWALL, T.N_CWALL_UP);
      case 'ჟ':
        return [T.N_TUN_M, T.N_TUN_V, T.N_TUN_B][((a % 3) + 3) % 3];
      case 'პ':
      case 'რ':
      case 'ფ':
      case 'ქ':
      case 'ღ':
      case 'ყ':
        if (step) return T.N_CWALL_UP;
        return k <= 0 ? (f === 'რ' ? T.N_STAGE : T.N_CWALL_C) : k === 1 ? T.N_CWALL : T.N_CWALL_UP;
      case 'ს':
        return of(h2(x * 3, z * 7) < 0.3 ? T.N_WC2 : T.N_WC, T.N_WC, T.N_GUP);
      case 'ტ':
        return of(h2(x * 5, z * 3) < 0.16 ? T.N_POSTER : T.N_BWALL, T.N_BWALL, T.N_BWALL);
      case 'უ':
        return T.N_OWALL;
      default:
        return this.outer(k, x, z, dx, dz);
    }
  }

  /** Von draußen: Laden, Leuchtband, Stockwerke, Dachkante */
  private outer(k: number, x: number, z: number, dx: number, dz: number): number {
    const h = this.houses.get(z * this.w + x);
    const ch = this.floor(x, z);
    const top = (ch === 'Ħ' ? 12 : ch === 'Ŧ' ? 16 : TALL) - 1;
    const fz = z - dz,
      fx = x - dx;
    const lv = k + this.levelAt(fx, fz);
    if (!h) {
      // hinten hinaus: Zähler, Rohre, Klimageräte
      if (k <= 0) return h2(x * 3 + 5, z * 7 + 1) < 0.3 ? T.N_METER : h2(x * 5 + 2, z * 3) < 0.25 ? T.N_POSTER : T.N_BASE;
      if (lv >= top) return T.N_TOP;
      return SKIN.ziegel[ODDS.findIndex((o) => h2(x * 7 + k * 3, z * 5 + k * 11) < o)];
    }
    if (h.skin === 'club') {
      const m = ((x % 4) + 4) % 4;
      return k <= 0 ? T.N_CLUB : lv >= top ? T.N_CLUB_TOP : m === 1 ? T.N_CLUB_LED : T.N_CLUB_RIB;
    }
    if (k <= 0) return h.shops[h.a % h.shops.length];
    if (k === 1 && h.band !== undefined) return h.band;
    if (lv >= top) return T.N_TOP;
    if (h.skin === 'glas') return h2(x + k * 3, z + k) < 0.5 ? T.N_GLASS : T.N_GLASS2;
    if (h.skin === 'speicher') return h2(x * 3 + k, z * 5) < 0.2 ? T.N_BR_DARK : T.N_BR;
    return SKIN[h.skin][ODDS.findIndex((o) => h2(x * 7 + k * 3, z * 5 + k * 11) < o)];
  }

  protected override ceiling(x: number, z: number): number {
    const i = z * this.w + x;
    const lamp = this.lampCells.has(i);
    const own = this.roofTex.get(i);
    if (own !== undefined) return own;
    switch (this.floor(x, z)) {
      case 'ე':
        return [T.N_TARP_R, T.N_TARP_B, T.N_TARP_O][this.kind(x, z)];
      case 'ი':
      case 'კ':
        return lamp ? T.N_CEIL_ICE : T.N_CEIL;
      case 'ნ':
        return lamp ? T.N_CEIL_ICE : T.N_CEIL;
      case 'ს':
        return lamp ? T.N_CEIL_ICE : T.N_CEIL;
      case 'ლ':
        return lamp ? [T.N_ACEIL_V, T.N_ACEIL_M, T.N_ACEIL_C][(x + z) % 3] : T.N_ACEIL;
      case 'მ':
        return T.N_NCEIL;
      case 'ო':
        return lamp ? T.N_ACEIL_M : T.N_ACEIL;
      case 'ტ':
      case 'უ':
        return lamp ? T.N_CEIL_AMB : T.N_CEIL;
      case 'ჟ':
        return [T.N_TUN_M, T.N_TUN_V, T.N_TUN_B][z % 3];
      case 's':
        return T.TW_CONCRETE_CEIL;
      case 'ъ':
        return T.N_JAMB;
      default:
        return lamp ? T.N_ACEIL_V : T.N_CCEIL;
    }
  }

  protected override refit(ch: string, ceil: number, base: number): Partial<CellType> | null {
    const own = super.refit(ch, ceil, base);
    // das Dach eines Stands trägt nur seine Schabracke
    if (ch === 'ე' && own) own.lintel = this.cloth(ceil - base);
    if (ch === 'D' && ceil === GATE && own) own.lintel = [{ y0: ceil - base, y1: 4.5 - base, tex: T.N_JAMB }];
    return own;
  }

  /** Schabracke unter der Dachkante eines Stands, ab dieser Höhe über seinem Boden */
  private cloth(y0: number): Seg[] {
    return [{ y0, y1: y0 + 0.5, tex: (x, z) => [T.N_VAL_R, T.N_VAL_B, T.N_VAL_O][this.kind(x, z)] }];
  }

  protected override extra(out: Record<string, CellType>): void {
    const open = this.open.bind(this),
      wall = this.wall.bind(this),
      block = this.block.bind(this);
    const outdoor = (height: number, side: Tex, topTex: Tex, head: number = T.N_HEAD): CellType => ({ solid: true, height, ceil: 0, segs: this.sides(height, side, head), topTex, footTex: T.N_CANAL, shade: 1 });
    const two =
      (a: number, b: number, share = 0.16): Tex =>
      (x, z) =>
        h2(x * 3 + 7, z * 5 + 1) < share ? b : a;
    const stair = (ch: string, dx: number, dz: number): CellType => open(ch, (x, z) => (this.ceilAt(x, z) > 5 ? T.N_STAGETOP : T.N_STEP), { stair: [dx, dz], riserTex: dz ? T.N_FRONT_M : T.N_FRONT_C });
    const goods: Tex = (x, z) => T.N_GOODS + (this.kind(x, z) === 1 ? (h2(x, z) < 0.6 ? 3 : 2) : Math.floor(h2(x * 3 + 1, z * 7) * 3));
    const carTop: Tex = (x, z) => {
      const c = this.cars.get(z * this.w + x);
      return c ? c.tex + (c.k === 0 || c.k === 3 ? 7 : 8) : T.N_CAR + 7;
    };
    const carSide: Tex = (x, z, dx, dz) => this.carSide(x, z, dx, dz);
    const cab: Tex = (x, z, dx, dz) => {
      const c = this.cars.get(z * this.w + x);
      const along = c && (c.to === 'n' || c.to === 's' ? dz !== 0 : dx !== 0);
      return (c?.tex ?? T.N_CAR) + (along ? 6 : 5);
    };

    Object.assign(out, {
      B: block(0.5, T.TW_CRATE, T.TW_CRATE_TOP),
      X: wall(TALL),
      Ħ: wall(12),
      Ŧ: wall(16),
      Σ: wall(4),
      門: wall(4.5, (k) => (k % 4 === 3 ? T.N_CWALL_M : T.N_JAMB)),
      Ш: wall(TALL, (k, x, z, dx, dz) => (this.floor(x - dx, z - dz) === 'ნ' ? (k <= 1 ? T.N_GWALL : T.N_GUP) : OUT.includes(this.floor(x - dx, z - dz)) ? T.N_UP : k <= this.levelAt(x - dx, z - dz) ? T.N_CWALL_M : k % 3 === 2 ? T.N_CWALL_C : T.N_CWALL)),
      ა: open('ა', two(T.N_ASPH, T.N_ASPH2, 0.07), { riserTex: T.N_CANAL }),
      ბ: open('ბ', (_x, z) => (z % 2 ? T.N_WALK : T.N_WALK2), { riserTex: T.N_CANAL }),
      გ: open('გ', two(T.N_ASPH2, T.N_ASPH, 0.7), { riserTex: T.N_CANAL }),
      დ: open('დ', two(T.N_SETT, T.N_SETT2, 0.4), { riserTex: T.N_FRONT_A }),
      ე: open('ე', two(T.N_SETT, T.N_SETT2, 0.4)),
      ვ: open('ვ', two(T.N_PLANK, T.N_PLANK2, 0.4), { riserTex: T.N_CANAL }),
      ზ: open('ზ', T.N_QUAY, { riserTex: T.N_CANAL }),
      თ: open('თ', T.N_WATER),
      ი: open('ი', T.N_KFLOOR),
      კ: open('კ', T.N_WFLOOR),
      ლ: open('ლ', two(T.N_AFLOOR, T.N_AFLOOR2, 0.5)),
      მ: open('მ', T.N_NFLOOR),
      ნ: open('ნ', T.N_GFLOOR),
      ო: open('ო', T.N_CFLOOR),
      ჟ: open('ჟ', T.N_CFLOOR),
      პ: open('პ', T.N_CFLOOR, { riserTex: T.N_STAGE }),
      რ: open('რ', T.N_DANCE),
      ს: open('ს', T.N_WCFLOOR),
      ტ: open('ტ', T.N_BFLOOR),
      უ: open('უ', T.N_CFLOOR),
      l: open('l', T.N_PLANK2, { riserTex: T.N_PLANK }),
      ფ: stair('ფ', 0, -1),
      ქ: stair('ქ', 0, 1),
      ღ: stair('ღ', -1, 0),
      ყ: stair('ყ', 1, 0),
      ъ: block(0.5, (x, z, dx, dz) => (OUT.includes(this.floor(x - dx, z - dz)) ? T.N_BASE : T.N_JAMB), T.N_JAMB),
      // ---- im Freien
      ア: outdoor(0.5, carSide, carTop),
      イ: outdoor(1, cab, carTop),
      ロ: outdoor(1.25, (x, z, dx, dz) => (dz > 0 ? T.E0_VAN_BACK : dz < 0 ? T.E0_VAN_FRONT : z % 2 ? T.E0_VAN_SIDE : T.E0_VAN_SIDE2), T.E0_VAN_TOP, T.E0_VAN_HEAD),
      ゴ: outdoor(0.75, T.N_BIN, T.N_BINTOP),
      ビ: outdoor(1, T.N_BEER, T.N_BEERTOP),
      自: outdoor(1.25, (x, z, dx, dz) => (this.front(x, z, dx, dz) ? T.N_VEND + ((x + z) % 3) : T.N_VENDSIDE), T.N_VENDSIDE, T.N_VENDSIDE),
      電: outdoor(1, T.N_BOX, T.N_BOXTOP),
      水: { solid: true, height: 0.0625, ceil: 0, segs: [], topTex: T.N_WATER, shade: 1 },
      柵: outdoor(0.5, T.N_RAILC, T.N_RAILTOP),
      台: block(0.5, (x, z) => [T.N_STALL_R, T.N_STALL_B, T.N_STALL_O][this.kind(x, z)], goods, { lintel: this.cloth(CITY_CEIL.ე - 1) }),
      鉢: outdoor(0.5, T.N_BENCH, (x, z) => (h2(x * 7, z * 3) < 0.5 ? T.E0_BED_TOP : T.E0_BED_TOP2)),
      函: { ...outdoor(2.5, T.N_CONT_R, T.N_CONTTOP), segs: [0, 1, 2].map((k) => ({ y0: k, y1: Math.min(2.5, k + 1), tex: (x: number, z: number) => this.box3(x, z) })) },
      杭: outdoor(0.5, T.N_JAMB, T.N_RAILTOP),
      // ---- drinnen
      棚: block(1, two(T.N_SHELF, T.N_SHELF2, 0.5), T.N_SHELFTOP),
      冷: block(1.5, two(T.N_FRIDGE, T.N_FRIDGE2, 0.5), T.N_SHELFTOP),
      麦: block(1, T.N_BEER, T.N_BEERTOP),
      会: block(0.5, T.N_KCOUNT, T.N_KCOUNTTOP),
      洗: block(1, two(T.N_WASHER, T.N_WASHER2, 0.45), T.N_WTOP),
      椅: block(0.5, T.N_BENCH, T.N_BENCHTOP),
      機: block(1, (x, z, dx) => (dx !== 0 ? T.N_CAB + Math.floor(h2(x * 3 + 2, z * 5) * 4) : T.N_CABSIDE), T.N_CABTOP),
      食: block(0.5, T.N_NCOUNT, T.N_NCOUNTTOP),
      卓: block(0.5, T.N_NCOUNT, T.N_NCOUNTTOP),
      酒: block(0.5, T.N_BARF, T.N_BART),
      革: block(0.5, T.N_SOFA, T.N_SOFATOP),
      光: block(0.5, T.N_GTABLE, T.N_GTABLETOP),
      響: block(2, T.N_SPEAKER, T.N_SPEAKERTOP, {}, T.N_SPEAKER),
      皿: block(0.5, T.N_DJ, T.N_DJTOP),
      欄: block(0.5, (x, _z) => (x < 32 ? T.N_RAILC : T.N_RAILM), T.N_RAILTOP),
      箱: block(0.5, T.N_CASE, T.N_CASETOP),
      鏡: block(0.5, T.N_BENCH, T.N_BENCHTOP),
      魚: block(2.5, (x, z) => T.N_AQUA + ((x + z) % 3), T.N_HEAD, {}, T.N_AQUA + 1),
      机: block(0.5, T.N_NCOUNT, T.N_NCOUNTTOP),
      衣: block(1.25, (x, z) => ((x + z) % 2 ? T.E0_COATS : T.E0_COATS2), T.N_HEAD),
      個: block(1, (x, z, dx, dz) => (dz !== 0 ? T.F4_STALL_SIDE : h2(x, z) < 0.5 ? T.F4_STALL : T.F4_STALL_BUSY), T.F4_STALL_TOP),
    } satisfies Record<string, CellType>);
    // (drinnen steht nichts auf Kaimauer: auf der Bühne und den Podesten ist der Fuß dunkel und glatt)
    for (const ch of '酒革光響皿欄箱') out[ch].footTex = T.N_JAMB;
  }

  /** Farbe eines Containers: je zwei Zellen mal vier dieselbe */
  private box3(x: number, z: number): number {
    const c = Math.floor(h2((x >> 2) * 3 + 1, (z >> 1) * 7) * 3);
    return [T.N_CONT_R, T.N_CONT_T, T.N_CONT_O][c];
  }

  /** Schaut man hier auf die Vorderseite eines Automaten? (sie zeigt dorthin, wo hinter ihm eine Wand steht) */
  private front(x: number, z: number, dx: number, dz: number): boolean {
    return this.walls.includes(this.floor(x + dx, z + dz)) && !this.walls.includes(this.floor(x - dx, z - dz));
  }
}
