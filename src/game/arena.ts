// Arenen: Geometrie-Aufbau, Kollision, Sichtlinien und Wegfindung. Die Karten selbst stehen in arenas/.
import type { Emit, Form, P3 } from './formen';
import { T } from '../art/tiles/ids';
import type { ArenaDef, FallDef, LightDef, PropDef, StringDef } from './arena-def';
import { type Bake, bakeLights } from './bake';

/** Textur – fest oder je Zelle gewählt; bei Wänden nennt (dx, dz) die Richtung, in der man auf sie blickt */
export type Tex = number | ((x: number, z: number, dx: number, dz: number) => number);

export interface Seg {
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
  topTex?: Tex;
  /**
   * Glut: abgesenkter, brennender Boden. Der Spieler kann hindurch (und verbrennt sich),
   * Bodenmonster meiden sie, Flieger schweben darüber hinweg.
   */
  lava?: boolean;
  /**
   * Leere: hier ist nichts – zwischen den schwebenden Inseln gähnt der Raum. Wer zu Fuß ist, meidet sie wie die Glut; wer doch
   * hineingerät, stürzt ab (mechanics/leere.ts). Flieger ziehen auf Höhe des nächsten Ufers darüber hinweg.
   */
  abyss?: boolean;
  /** Textur des Wandfußes unter Bodenhöhe, wo die Wand in der Glut steht (Standard: T.LAVARIM) */
  footTex?: number;
  /**
   * Durchgang mit Fallgitter: begehbar, solange das Gitter oben ist. Benachbarte Zellen bilden
   * ein Gitter; `ceil` ist die Höhe des Durchgangs.
   */
  gate?: boolean;
  /** Mauerwerk über einer niedrigeren Decke, vom höheren Nachbarn aus gesehen (Standard: Gesims) */
  lintel?: Seg[];
  /**
   * Treppe: steigt in diese Richtung ([dx, dz]) um STAIR_RISE an. Die Höhenkarte nennt ihren Fuß;
   * eine Decke hängt über ihrem oberen Ende.
   */
  stair?: [number, number];
  /**
   * Wasser: der Spiegel liegt etwas unter dem Ufer. Wer hindurchwatet, wird langsamer – Läufer
   * mehr als der Spieler, Flieger gar nicht.
   */
  water?: boolean;
  /** Himmelslicht: 1 = offen, 0 = überdacht (die Vorgaben), darunter = finsterer */
  shade?: number;
  /** Stirnseite dieser Zelle, vom tieferen Nachbarn aus gesehen (Standard: rimTex der Arena) */
  riserTex?: Tex;
  /**
   * Nur für niedrige Blöcke unter einem Dach (Sarkophag, Sockel, Brüstung): Textur der Decke
   * über ihnen. Sie hängt so hoch wie über den offenen Zellen daneben – ohne sie klaffte dort ein
   * Loch im Dach. Bei solchen Blöcken gilt `shade` für ihre Oberseite.
   */
  roofTex?: Tex;
  /**
   * ... und ihre Höhe, wo die Nachbarn sie nicht verraten: mitten in einer breiten Tafel hat ein Block keine
   * offene Zelle neben sich. Ohne Angabe gilt die höchste Decke der offenen Nachbarn.
   * Mit `lintel` (gezählt vom Nullpunkt) bekommt eine Brüstung in einer Arkade so auch ihr Gesims zum Freien hin.
   */
  roofY?: number | ((x: number, z: number) => number);
  /**
   * Finsternis: hierher dringt kein Himmelslicht (`shade` -1, wenn nicht anders angegeben), und wer
   * hier steht, schaltet von selbst die Taschenlampe ein.
   */
  dark?: boolean;
  /**
   * Glas (nur im Turm, siehe turm/glas.ts). innen: eine Scheibe auf offenem Boden, fest, bis sie zerspringt; fest: Panzerglas; aussen: ein Fenster – die Zelle
   * ist eine flache Brüstung, hält aber Schuss und Blick auf; leer: draußen vor der Fassade, dort ist nur der Himmel zu sehen.
   */
  glas?: 'innen' | 'fest' | 'aussen' | 'leer';
  /** ... so hoch ist sie (unter freiem Himmel; sonst reicht sie bis zur Decke) */
  glasH?: number;
  /** ... die Scheibe verläuft von Norden nach Süden */
  laengs?: boolean;
  /** Stehender Nebel: so dicht hängen hier die Schwaden (0..1) */
  mist?: number;
  /** ... und ihre Farbe: 0 = die erste Nebelfarbe der Arena (Theme.mist), 1 = die zweite */
  mistTint?: number;
  /**
   * Tür: fährt von selbst in den Sturz, wenn sich jemand nähert – der Spieler wie die Brut –, und
   * fällt hinter ihm wieder zu. Benachbarte Zellen bilden eine Tür; `ceil` ist ihre Höhe.
   */
  door?: boolean;
  /**
   * Fels über dem Dach (nur mit ArenaDef.flanks): bis in diese Höhe steht über der Decke das Gebirge.
   * Die Zelle zählt dann für die Flanken wie eine Mauer dieser Höhe – ihr Sturz (`lintel`, der bis
   * hier hinaufreichen muss) zeigt sich über jedem niedrigeren Nachbarn, und höhere Mauern zeigen
   * über ihr ihre Flanke. Für überdachte Zellen und für niedrige Blöcke unter einem Dach.
   */
  over?: number;
  /**
   * Nur für feste Zellen: statt des Würfels ein eigener Körper (formen.ts). `height` gilt weiter für Weg, Schuss und Blick; `segs` und
   * `topTex` entfallen. Der Boden des Nachbarn läuft darunter durch, ebenso seine Decke darüber.
   */
  form?: Form;
}

/** Eine Tür: versperrt Weg, Schuss und Blick, solange sie zu ist (siehe CellType.door). */
export interface Door {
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
  /** zu: versperrt den Weg */
  shut: boolean;
  /** 0 = zu, 1 = ganz im Sturz verschwunden – das Spiel bewegt sie */
  pos: number;
  /** -1 = fällt zu, 1 = fährt auf, 0 = ruht */
  moving: number;
  /** so lange bleibt sie noch offen, nachdem der Letzte gegangen ist */
  hold: number;
}

/** Eine Fläche, die erst im Spiel dazukommt und auf der man steht (die Stufe am Tor, der Altar dahinter): Rechteck und Höhe */
export interface Deck {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  y: number;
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
  /** Höhe des Bodens, auf dem es aufsetzt */
  y: number;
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
/** ... und so tief der Wasserspiegel unter dem Ufer */
export const WATER_DEPTH = 0.2;
/** So tief unter null „liegt“ die Leere: tief genug, dass niemand je unten ankommt */
export const ABYSS_DEPTH = 30;
/** Der Saum einer schwebenden Insel: so hoch ist ihr Mauerwerk, darunter beginnt der nackte Fels */
const HEM = 0.5;
/** So viel Höhe überwindet eine Treppenzelle, in so vielen Stufen */
export const STAIR_RISE = 0.5;
const STEPS = 4;
const STEP_H = STAIR_RISE / STEPS;
/** Bis zu dieser Höhe steigt man im Gehen hinauf; alles darüber ist eine Kante */
export const STEP_UP = 0.3;
/** So viele Schritte Weg zählt ein Wurf von Insel zu Insel */
const LEAP_STEPS = 5;
/** So weit (in Zellen) scheint die Glut auf Boden und Wände */
const GLOW_REACH = 3.4;
/** Unter niedrigeren Decken hat der Fürst keinen Platz */
const TALL_CEIL = 2.3;
/** Blöcke bis zu dieser Höhe überfliegt, wer hoch genug fliegt (siehe Arena.airBox) – alles Höhere ist eine Mauer */
const FLY_OVER = 1.2;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export const h2 = (x: number, z: number): number => {
  let h = (x * 374761393 + z * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export const floorMix = (x: number, z: number): number => {
  const r = h2(x, z);
  return r < 0.55 ? T.FLOOR : r < 0.85 ? T.FLOOR2 : T.FLOOR3;
};

export const CEIL_H = 1.5;
export const LINTEL = 0.5;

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

export const DIRS: [number, number][] = [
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
  /** nur die Mauern (und geschlossene Türen): was auch den aufhält, der durch Gitterstäbe schlüpft */
  readonly hard: Uint8Array;
  /** blockiert Schüsse und Sicht (nur hohe Wände) */
  readonly shot: Uint8Array;
  /** Glut: begehbar, aber sie brennt */
  readonly lava: Uint8Array;
  readonly hasLava: boolean;
  /** Leere (siehe CellType.abyss) */
  readonly abyss: Uint8Array;
  readonly hasAbyss: boolean;
  /** Glut und Leere zusammen: was Läufer nicht freiwillig betreten */
  readonly pit: Uint8Array;
  readonly hasPit: boolean;
  /** Je Zelle: die nächste, auf der man stehen kann, und deren Höhe – über der Leere fliegt man auf dieser (leer ohne Leere) */
  private readonly shore: Int32Array;
  private readonly glide: Float32Array;
  /** Wurfkreise: je Zelle, auf der einer landet, die Zellen, von denen er abwirft (siehe ArenaDef.leaps) */
  private readonly leapFrom = new Map<number, number[]>();
  /** Glut oder Wasser werfen einen Schein (siehe glow) */
  readonly hasGlow: boolean;
  /** Wasser: begehbar, aber es bremst */
  readonly water: Uint8Array;
  /** heile Scheiben (CellType.glas) */
  readonly glas: Uint8Array;
  readonly hasWater: boolean;
  /** Die Arena hat Höhen: Treppen, Terrassen, Kanten (sonst liegt aller Boden auf null) */
  readonly hasHeights: boolean;
  /** Höhe je Zelle laut Höhenkarte: der Boden, bei Treppen ihr Fuß, bei Mauern der Sockel */
  readonly base: Float32Array;
  /** Höhe der begehbaren Fläche: wie `base`, aber Glut und Wasser liegen tiefer */
  readonly floor: Float32Array;
  /** Treppen: 0 = keine, sonst 1 + Index (in DIRS) der Richtung, in die sie ansteigt */
  readonly stair: Uint8Array;
  /** Himmelslicht je Zelle (siehe CellType.shade) – beleuchtet die Sprites wie der Shader die Wände */
  readonly shade: Float32Array;
  readonly hasShade: boolean;
  /** Funkenflug und Funkensturm (siehe ArenaDef.embers) */
  hasEmbers: boolean;
  /** Begehbarer Boden unter freiem Himmel: dort fällt die Glut */
  readonly sky: Uint8Array;
  /** Je Zelle vier Bits: in diese Richtungen (DIRS) kommt man zu Fuß weiter, ohne zu klettern */
  private readonly walkMask: Uint8Array;
  /** Deckenhöhe je Zelle über null (0 = offener Himmel) */
  private readonly ceilY: Float32Array;
  /**
   * Oberkante niedriger Blöcke (Mäuerchen, Altar, Kisten) über null – über sie fliegt hinweg, wer
   * hoch genug fliegt. Für alles andere 1e9: Mauern, und was erst ein Gitter oder eine Tür versperrt.
   */
  private readonly top: Float32Array;
  /** was Bodenmonster nicht freiwillig betreten: Wände, Glut und Leere */
  readonly walkBlock: Uint8Array;
  /** was den Fürsten aufhält: Wände und niedrige Decken */
  readonly tall: Uint8Array;
  /** was jeden Schuss aufhält, wie hoch er auch fliegt: Mauern – aber kein Mäuerchen, über das eine Blutschwinge hinwegfliegt */
  readonly wall: Uint8Array;
  readonly ceil: Float32Array;
  readonly occ: Uint8Array;
  /** Glutschein je Zelle (0..1) – beleuchtet Boden, Wände und Sprites in der Nähe der Glut */
  readonly glow: Float32Array;
  /**
   * Zweiter Schein (Theme.glow2): wo eine Arena Glut und Wasser hat, schimmert das Wasser in seiner
   * eigenen Farbe – sonst leer.
   */
  readonly glow2: Float32Array;
  readonly hasGlow2: boolean;
  /** Textur für den Level-Shader, vier Bytes je Zelle: R = Verdeckung, G = Glutschein, B = zweiter Schein */
  readonly lightMap: Uint8Array;
  readonly mesh: Float32Array;
  /** so viele Zahlen davon sind gerade Flächen, je Viereck sechs Ecken; dahinter kommen die eigenen Körper (formen.ts) in Dreiecken */
  meshFlat = 0;
  readonly lights: LightDef[];
  /** Festes Licht der Karte (ArenaDef.fixed) – null, wenn sie keines hat */
  readonly bake: Bake | null;
  readonly props: PropDef[];
  readonly strings: StringDef[];
  /** Hat die Arena Kulisse – Requisiten, Lichterketten, Lichter mit eigener Betriebsart? */
  readonly hasScene: boolean;
  readonly falls: FallDef[];
  /** Fluss-Feld: Schritt-Entfernung jeder Zelle zum Spieler (Luftweg über die Glut hinweg) */
  readonly flow: Int16Array;
  /** dasselbe für Bodenmonster, die um die Glut herumlaufen müssen */
  readonly flowWalk: Int16Array;
  /** ... und für Irrlichter, die durch die Stäbe der Fallgitter schlüpfen */
  readonly flowSlip: Int16Array;
  /** Finstere Zellen (siehe CellType.dark) */
  readonly dark: Uint8Array;
  readonly hasDark: boolean;
  /** Stehender Nebel je Zelle (0..1), seine Farbmischung, die Höhe der Schwaden und ihr Eigenlicht */
  readonly mist: Float32Array;
  readonly mistTint: Float32Array;
  readonly mistTop: Float32Array;
  readonly mistLit: Float32Array;
  readonly hasMist: boolean;
  /**
   * Weg der Nebelflut: Schritte von der nächsten Nebelzelle bis hierher (-1 = dorthin kommt sie nie) –
   * und wie sehr die Hitze der Glut sie dort fernhält (0 = gar nicht, 1 = ganz).
   */
  readonly mistDist: Int16Array;
  readonly mistDry: Float32Array;
  /** die weiteste Strecke, die die Flut zurücklegt */
  mistReach = 0;
  /** Türen der Arena (leer, wenn sie keine hat) */
  readonly doors: Door[];
  /** je Zelle: 1 + Index der Tür, zu der sie gehört (0 = keine) */
  readonly doorAt: Uint8Array;
  /** Flächen, die erst im Spiel dazukamen (das Tor legt sie, wenn die Arena bezwungen ist) */
  readonly decks: Deck[] = [];
  /** Fallgitter der Arena (leer, wenn sie keine hat) */
  readonly gates: Gate[];
  /** zählt jede Änderung an Gittern – wer Wege zwischenspeichert, erkennt daran, dass sie veraltet sind */
  gateRev = 0;
  private rooms = 0;
  private cells: Record<string, CellType>;
  private open: number[] = [];
  /** freie Zellen unter hoher Decke oder offenem Himmel, nie über der Glut */
  private tallOpen: number[] = [];
  /** ... auf der ganzen Karte, wenn nur ein Teil davon gilt (siehe confine) */
  private everyOpen?: number[];
  private everyTall?: number[];
  private lavaCells: number[] = [];
  private waterCells: number[] = [];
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
    this.abyss = new Uint8Array(n);
    let deep = false;
    this.water = new Uint8Array(n);
    this.walkBlock = new Uint8Array(n);
    this.tall = new Uint8Array(n);
    this.wall = new Uint8Array(n);
    this.ceil = new Float32Array(n);
    this.ceilY = new Float32Array(n);
    this.top = new Float32Array(n);
    this.base = new Float32Array(n);
    this.floor = new Float32Array(n);
    this.stair = new Uint8Array(n);
    this.shade = new Float32Array(n);
    this.walkMask = new Uint8Array(n);
    this.occ = new Uint8Array(n);
    this.glow = new Float32Array(n);
    this.glow2 = new Float32Array(n);
    this.lightMap = new Uint8Array(n * 4);
    this.flow = new Int16Array(n);
    this.queue = new Int32Array(n);
    this.hasEmbers = def.embers === true;
    this.sky = new Uint8Array(n);
    this.dark = new Uint8Array(n);
    this.mist = new Float32Array(n);
    this.mistTint = new Float32Array(n);
    this.mistTop = new Float32Array(n);
    this.mistLit = new Float32Array(n);
    this.mistDist = new Int16Array(n).fill(-1);
    this.mistDry = new Float32Array(n);
    this.doorAt = new Uint8Array(n);
    this.glas = new Uint8Array(n);
    this.falls = def.falls ?? [];

    const hm = def.heights;
    if (hm && hm.length !== this.h) throw new Error(`Arena ${def.id}: Höhenkarte hat ${hm.length} statt ${this.h} Zeilen`);
    let heights = false,
      shaded = false,
      dim = false,
      misty = false;
    for (let z = 0; z < this.h; z++) {
      if (map[z].length !== this.w) throw new Error(`Arena ${def.id}: Zeile ${z} hat falsche Länge`);
      if (hm && hm[z].length !== this.w) throw new Error(`Arena ${def.id}: Höhenzeile ${z} hat falsche Länge`);
      for (let x = 0; x < this.w; x++) {
        const c = this.cell(x, z);
        const i = z * this.w + x;
        this.solid[i] = c.solid ? 1 : 0;
        this.shot[i] = c.solid && (c.height >= 0.9 || c.glas) ? 1 : 0;
        this.lava[i] = !c.solid && c.lava ? 1 : 0;
        this.water[i] = !c.solid && c.water ? 1 : 0;
        this.abyss[i] = !c.solid && c.abyss ? 1 : 0;
        if (this.abyss[i]) deep = true;
        this.walkBlock[i] = this.solid[i] | this.lava[i] | this.abyss[i];
        const b = hm ? (hm[z].charCodeAt(x) - 48) * 0.25 : 0;
        this.base[i] = b;
        this.floor[i] = this.abyss[i] ? -ABYSS_DEPTH : b - (this.lava[i] ? LAVA_DEPTH : this.water[i] ? WATER_DEPTH : 0);
        if (!c.solid && c.stair) this.stair[i] = 1 + DIRS.findIndex((d) => d[0] === c.stair![0] && d[1] === c.stair![1]);
        if (b !== 0 || this.stair[i]) heights = true;
        // die Decke hängt über dem oberen Ende einer Treppe
        this.ceilY[i] = !c.solid && c.ceil > 0 ? b + (this.stair[i] ? STAIR_RISE : 0) + c.ceil : 0;
        this.tall[i] = c.solid || (c.ceil > 0 && c.ceil < TALL_CEIL) ? 1 : 0;
        this.ceil[i] = c.ceil;
        this.top[i] = c.solid && c.height <= FLY_OVER && !c.glas ? b + c.height : 1e9;
        this.wall[i] = this.shot[i] && this.top[i] >= 1e8 ? 1 : 0;
        // (eine Form deckt ihre Zelle nicht ganz: sonst lägen ihre eigenen Schultern im Schatten)
        this.occ[i] = !c.solid || c.glas ? 0 : c.form ? 80 : c.height >= 0.9 ? 255 : 150;
        this.shade[i] = c.solid ? -9 : (c.shade ?? (c.dark ? -1 : c.ceil > 0 ? 0 : 1));
        if (c.shade !== undefined || c.dark) shaded = true;
        if (!c.solid && c.dark) {
          this.dark[i] = 1;
          dim = true;
        }
        if (!c.solid && c.mist) {
          this.mist[i] = c.mist;
          this.mistTint[i] = c.mistTint ?? 0;
          misty = true;
        }
        if (!c.solid && c.ceil === 0 && !this.abyss[i]) this.sky[i] = 1;
        if (this.lava[i]) this.lavaCells.push(i);
        else if (this.abyss[i]) continue;
        else if (!c.solid && !c.gate && !c.door && !c.glas) {
          if (this.water[i]) this.waterCells.push(i);
          // im Wasser und auf Treppen erscheint nichts
          else if (!this.stair[i]) {
            this.open.push(i);
            if (!this.tall[i]) this.tallOpen.push(i);
          }
        }
      }
    }
    this.hasLava = this.lavaCells.length > 0;
    this.hasAbyss = deep;
    this.hasPit = this.hasLava || deep;
    this.pit = deep ? this.lava.map((v, i) => v | this.abyss[i]) : this.lava;
    this.shore = new Int32Array(deep ? n : 0);
    this.glide = new Float32Array(deep ? n : 0);
    if (deep) this.findShores();
    this.hasWater = this.waterCells.length > 0;
    const tg = def.theme.glow;
    this.hasGlow = this.hasLava || (this.hasWater && tg[0] + tg[1] + tg[2] > 0);
    this.hasGlow2 = this.hasLava && this.hasWater && def.theme.glow2 !== undefined;
    // (auch ein Loch in einem ebenen Boden ist ein Höhenunterschied)
    this.hasHeights = heights || deep;
    this.hasShade = shaded;
    this.hasDark = dim;
    this.hasMist = misty;
    this.flowWalk = this.hasPit || this.hasHeights ? new Int16Array(n) : this.flow;
    this.gates = this.findGates();
    this.hard = this.gates.length > 0 ? this.solid.slice() : this.solid;
    this.flowSlip = this.gates.length > 0 ? new Int16Array(n) : this.flow;
    if (this.hasShade) this.softenShade();
    this.buildShade();
    if (this.hasHeights) this.buildWalkMask();
    this.buildGlow();
    for (let i = 0; i < n; i++) {
      this.lightMap[i * 4] = this.occ[i];
      this.lightMap[i * 4 + 1] = Math.round(this.glow[i] * 255);
      this.lightMap[i * 4 + 2] = Math.round(this.glow2[i] * 255);
      // (die Bodenhöhe: über tieferem Boden zeigt der Spiegel nichts, siehe SPRITE_VS)
      this.lightMap[i * 4 + 3] = def.mirrors ? Math.round(this.base[i] * 20) : 255;
    }
    this.mesh = this.buildMesh();
    this.linkLeaps();
    if (this.hasMist) this.buildMist();
    // Türen: erst jetzt, da Räume, Licht und Geometrie stehen – sie beginnen geschlossen
    this.doors = this.findDoors();
    for (const d of this.doors) this.setDoor(d, true);
    // ... und die Scheiben heil
    for (let i = 0; i < n; i++) if (this.cell(i % this.w, Math.floor(i / this.w)).glas === 'innen') this.solid[i] = this.hard[i] = this.walkBlock[i] = this.glas[i] = 1;
    this.lights = def.lights(this);
    this.bake = def.fixed ? bakeLights(this, def.fixed(this)) : null;
    this.props = def.props ? def.props(this) : [];
    this.strings = def.strings ? def.strings(this) : [];
    this.hasScene = this.props.length > 0 || this.strings.length > 0 || this.lights.some((l) => l.mode !== undefined);
  }

  cell(x: number, z: number): CellType {
    if (x < 0 || z < 0 || x >= this.w || z >= this.h) return this.cells['#'];
    const c = this.cells[this.def.map[z][x]];
    if (!c) throw new Error(`Unbekanntes Kartenzeichen "${this.def.map[z][x]}"`);
    return c;
  }

  // ---- Leere und Wurfkreise

  /** Breitensuche von allem festen Boden in die Leere hinein: jede Zelle kennt danach das nächste Ufer. */
  private findShores(): void {
    const { w, h, shore, glide, queue } = this;
    shore.fill(-1);
    let head = 0,
      tail = 0;
    for (let i = 0; i < w * h; i++) {
      if (this.solid[i] || this.pit[i]) continue;
      shore[i] = i;
      glide[i] = this.floor[i] + (this.stair[i] ? STAIR_RISE : 0);
      queue[tail++] = i;
    }
    while (head < tail) {
      const i = queue[head++];
      const x = i % w,
        z = (i / w) | 0;
      for (const [dx, dz] of DIRS) {
        const nx = x + dx,
          nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= w || nz >= h || shore[nz * w + nx] >= 0) continue;
        const ni = nz * w + nx;
        shore[ni] = shore[i];
        // (auf halbem Weg zwischen zwei Inseln gleitet man von der einen Höhe zur anderen: das besorgt die träge Bewegung der Flieger)
        glide[ni] = glide[shore[i]];
        queue[tail++] = ni;
      }
    }
  }

  /** Hängt dieser Punkt über der Leere? */
  inAbyss(x: number, z: number): boolean {
    if (!this.hasAbyss) return false;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.h) return false;
    return this.abyss[cz * this.w + cx] === 1;
  }

  /** Glut oder Leere: dorthin setzt keiner freiwillig den Fuß. */
  inPit(x: number, z: number): boolean {
    return this.inLava(x, z) || this.inAbyss(x, z);
  }

  /** Der nächste feste Boden (Zellenmitte) – der Punkt selbst, wenn er schon welcher ist */
  landNear(x: number, z: number): { x: number; z: number } {
    if (!this.inAbyss(x, z)) return { x, z };
    const i = this.shore[Math.floor(z) * this.w + Math.floor(x)];
    return { x: (i % this.w) + 0.5, z: ((i / this.w) | 0) + 0.5 };
  }

  /** Auf dieser Höhe schwebt, wer fliegt: der höchste Boden unter ihm – über der Leere der des nächsten Ufers. */
  glideBox(x: number, z: number, r: number): number {
    const y = this.groundBox(x, z, r);
    if (!this.hasAbyss || y > -1) return y;
    return this.glide[Math.floor(z) * this.w + Math.floor(x)];
  }

  /** Boden unter einem Geschoss, einer Säge, einem Irrlicht des Spielers: wie groundAt(), aber über der Leere das nächste Ufer */
  hoverAt(x: number, z: number): number {
    return this.inAbyss(x, z) ? this.glide[Math.floor(z) * this.w + Math.floor(x)] : this.groundAt(x, z);
  }

  /** Trägt die Wurfkreise ins Wegenetz ein: wer beim Landeplatz ankommt, kommt auch vom Kreis aus weiter. */
  private linkLeaps(): void {
    for (const l of this.def.leaps ?? []) {
      const to = Math.floor(l.tz) * this.w + Math.floor(l.tx);
      const from: number[] = this.leapFrom.get(to) ?? [];
      for (const [dx, dz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
        const i = Math.floor(l.z + dz) * this.w + Math.floor(l.x + dx);
        if (this.solid[i] || this.pit[i]) throw new Error(`Arena ${this.def.id}: Wurfkreis bei ${l.x},${l.z} liegt nicht auf festem Boden`);
        if (!from.includes(i)) from.push(i);
      }
      if (this.solid[to] || this.pit[to]) throw new Error(`Arena ${this.def.id}: Wurf nach ${l.tx},${l.tz} landet nicht auf festem Boden`);
      this.leapFrom.set(to, from);
    }
  }

  // ---- Festes Licht, polierter Boden

  /** Welcher Boden sich spiegelt, wenn die Kamera hier steht, und wie stark – zum Rand seines Rechtecks hin verliert es sich */
  mirrorAt(x: number, z: number): { y: number; k: number; sky: boolean } | null {
    for (const m of this.def.mirrors ?? []) {
      const d = Math.min(x - m.x0, m.x1 - x, z - m.z0, m.z1 - z);
      if (d > 0) return { y: m.y, k: m.k * Math.min(1, d / 1.2), sky: m.sky === true };
    }
    return null;
  }

  /** Die Deckenhöhen, die auf der Karte vorkommen */
  roofs(): Set<number> {
    return new Set(this.ceilY);
  }

  /** Steckt der Punkt in einer Wand, einem Möbel, über einer Decke oder in einer (geschlossenen) Tür? */
  blocked(x: number, y: number, z: number): boolean {
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.h) return true;
    const i = cz * this.w + cx;
    const c = this.cell(cx, cz);
    if (c.solid && c.glas) return true;
    if (c.solid) {
      if (y < this.base[i] + c.height) return true;
      const roof = typeof c.roofY === 'number' ? c.roofY : c.roofY ? c.roofY(cx, cz) : 0;
      return roof > 0 && y > roof;
    }
    return c.door === true || y < this.floor[i] || (this.ceilY[i] > 0 && y > this.ceilY[i]);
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
      return { cells, x: x / cells.length, z: z / cells.length, axis, half: cells.length / 2, height: this.ceil[cells[0]], y: this.base[cells[0]], a, b, closed: false, next: false, pos: 1, moving: 0 };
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
      // (ein Rolltor ist dicht, durch ein Gitter sieht und schießt man)
      if (this.def.turm) this.shot[i] = this.wall[i] = this.solid[i];
      this.walkBlock[i] = this.solid[i] | this.pit[i];
    }
    this.gateRev++;
  }

  /** Die Scheibe in dieser Zelle zerspringt: der Weg ist frei */
  bricht(i: number): void {
    this.glas[i] = 0;
    this.solid[i] = this.hard[i] = 0;
    this.walkBlock[i] = this.pit[i];
    this.gateRev++;
  }

  // ---- Türen

  /** Sucht die Türen der Karte: benachbarte Türzellen bilden eine. */
  private findDoors(): Door[] {
    const { w, h } = this;
    const isDoor = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < w && z < h && this.cell(x, z).door === true;
    const free = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < w && z < h && !this.cell(x, z).solid && !isDoor(x, z);
    const out: Door[] = [];
    for (let z = 0; z < h; z++) {
      for (let x = 0; x < w; x++) {
        if (!isDoor(x, z) || this.doorAt[z * w + x]) continue;
        const axis = free(x - 1, z) && free(x + 1, z) ? 0 : 1;
        // quer zur Laufrichtung, so weit die Türzellen reichen
        const cells: number[] = [];
        for (let k = 0; isDoor(axis === 0 ? x : x + k, axis === 0 ? z + k : z) && !this.doorAt[(axis === 0 ? z + k : z) * w + (axis === 0 ? x : x + k)]; k++) {
          const i = (axis === 0 ? z + k : z) * w + (axis === 0 ? x : x + k);
          cells.push(i);
          this.doorAt[i] = out.length + 1;
        }
        const n = cells.length;
        if (!(axis === 0 ? free(x - 1, z) && free(x + 1, z) : free(x, z - 1) && free(x, z + 1))) throw new Error(`Arena ${this.def.id}: Tür bei ${x},${z} führt nirgendwohin`);
        out.push({
          cells,
          x: axis === 0 ? x + 0.5 : x + n / 2,
          z: axis === 0 ? z + n / 2 : z + 0.5,
          axis,
          half: n / 2,
          height: this.ceil[cells[0]],
          shut: false,
          pos: 0,
          moving: 0,
          hold: 0,
        });
      }
    }
    if (out.length > 255) throw new Error(`Arena ${this.def.id}: zu viele Türen`);
    return out;
  }

  /** Schließt eine Tür bzw. gibt den Durchgang frei: zu versperrt sie Weg, Schuss und Blick. */
  setDoor(d: Door, shut: boolean): void {
    d.shut = shut;
    for (const i of d.cells) {
      this.solid[i] = this.hard[i] = this.shot[i] = this.wall[i] = shut ? 1 : 0;
      this.walkBlock[i] = this.solid[i] | this.pit[i];
      this.tall[i] = shut || (this.ceil[i] > 0 && this.ceil[i] < TALL_CEIL) ? 1 : 0;
    }
  }

  // ---- Finsternis und Nebel

  /** Ist es hier finster (siehe CellType.dark)? */
  darkAt(x: number, z: number): boolean {
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.h) return false;
    return this.dark[cz * this.w + cx] === 1;
  }

  /**
   * Bereitet den Nebel vor: wie hoch die Schwaden je Zelle stehen und wie hell sie sind, in welcher
   * Reihenfolge die Flut die Zellen erreicht, und wo die Glut sie fernhält.
   */
  private buildMist(): void {
    const { w, h, queue, mistDist, mistTop, mistLit, mistTint, mistDry } = this;
    const n = w * h;
    const open = (i: number): boolean => !this.cell(i % w, (i / w) | 0).solid;
    let head = 0,
      tail = 0;
    for (let i = 0; i < n; i++) {
      if (!open(i)) continue;
      // unter einem Dach füllt der Nebel den Gang, im Freien liegt er als Bank am Boden
      mistTop[i] = this.base[i] + (this.ceil[i] > 0 ? Math.min(this.ceil[i], 2.6) : 1.9);
      // im Finstern sind auch die Schwaden finster – dort zeichnet sich nur der Lampenkegel in ihnen ab
      mistLit[i] = 0.04 + 0.96 * clamp01(0.5 + 0.5 * this.shade[i]) ** 1.3;
      if (this.mist[i] > 0) {
        mistDist[i] = 0;
        queue[tail++] = i;
      }
    }
    // die Flut kriecht von jeder Nebelzelle aus durch alles, was offen ist – auch durch Türen und Gitter
    const weit = this.def.flut?.weit ?? Infinity;
    while (head < tail) {
      const i = queue[head++];
      const x = i % w,
        z = (i / w) | 0;
      if (mistDist[i] >= weit) continue;
      for (const [dx, dz] of DIRS) {
        const nx = x + dx,
          nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
        const ni = nz * w + nx;
        if (mistDist[ni] >= 0 || !open(ni)) continue;
        mistDist[ni] = mistDist[i] + 1;
        mistTint[ni] = mistTint[i];
        queue[tail++] = ni;
        this.mistReach = Math.max(this.mistReach, mistDist[ni]);
      }
    }
    // die Hitze der Glut hält ihn fern
    if (this.hasLava) for (let i = 0; i < n; i++) mistDry[i] = clamp01(this.glow[i] * 1.5);
    // Mauern übernehmen, was vor ihnen steht – sonst dünnte der Nebel an jeder Wand aus
    for (let i = 0; i < n; i++) {
      if (open(i)) continue;
      const x = i % w,
        z = (i / w) | 0;
      let c = 0,
        top = 0,
        lit = 0,
        tint = 0,
        dry = 0,
        dist = -1,
        m = 0;
      for (const [dx, dz] of DIRS) {
        const nx = x + dx,
          nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
        const ni = nz * w + nx;
        if (!open(ni)) continue;
        c++;
        top += mistTop[ni];
        lit += mistLit[ni];
        tint += mistTint[ni];
        dry += mistDry[ni];
        m += this.mist[ni];
        if (mistDist[ni] >= 0 && (dist < 0 || mistDist[ni] < dist)) dist = mistDist[ni];
      }
      if (c === 0) continue;
      mistTop[i] = top / c;
      mistLit[i] = lit / c;
      mistTint[i] = tint / c;
      mistDry[i] = dry / c;
      this.mist[i] = m / c;
      mistDist[i] = dist;
    }
  }

  /** Mauern übernehmen das Himmelslicht der Zellen davor, damit es sich weich überblenden lässt. */
  private buildShade(): void {
    const { w, h, shade } = this;
    for (let z = 0; z < h; z++) {
      for (let x = 0; x < w; x++) {
        const i = z * w + x;
        if (shade[i] > -8) continue;
        let sum = 0,
          n = 0;
        for (const [dx, dz] of DIRS) {
          const nx = x + dx,
            nz = z + dz;
          if (nx < 0 || nz < 0 || nx >= w || nz >= h || this.cell(nx, nz).solid) continue;
          sum += shade[nz * w + nx];
          n++;
        }
        shade[i] = n > 0 ? sum / n : -8;
      }
    }
    for (let i = 0; i < w * h; i++) if (shade[i] <= -8) shade[i] = 1;
  }

  /**
   * Weicht die Grenzen zwischen Hell und Dunkel auf: am Eingang einer Gasse dämmert es, bevor es
   * finster wird. Nur für Arenen, die ihr Himmelslicht selbst festlegen.
   */
  private softenShade(): void {
    const { w, h, shade } = this;
    const src = shade.slice();
    for (let z = 0; z < h; z++) {
      for (let x = 0; x < w; x++) {
        const i = z * w + x;
        if (this.cell(x, z).solid) continue;
        let sum = src[i] * 2,
          n = 2;
        for (const [dx, dz] of DIRS) {
          const nx = x + dx,
            nz = z + dz;
          if (nx < 0 || nz < 0 || nx >= w || nz >= h || this.cell(nx, nz).solid) continue;
          sum += src[nz * w + nx];
          n++;
        }
        shade[i] = sum / n;
      }
    }
  }

  /** Höhe des Bodens einer Zelle an ihrer Kante in Richtung k (DIRS): tiefster und höchster Punkt. */
  private edge(i: number, k: number, out: [number, number]): void {
    const f = this.floor[i];
    const s = this.stair[i];
    out[0] = out[1] = f;
    if (!s) return;
    if (k === s - 1) out[0] = out[1] = f + STAIR_RISE;
    else if (k !== ((s - 1) ^ 1)) out[1] = f + STAIR_RISE;
  }

  /**
   * Wegmaske: von welcher Zelle kommt man zu Fuß in welchen Nachbarn? Hinunter immer, hinauf nur
   * über Stufen bis STEP_UP – und zwar an jeder Stelle der gemeinsamen Kante, damit kein Monster
   * neben der Treppe an der Mauer hängt.
   */
  private buildWalkMask(): void {
    const { w, h } = this;
    const a: [number, number] = [0, 0],
      b: [number, number] = [0, 0];
    for (let z = 0; z < h; z++) {
      for (let x = 0; x < w; x++) {
        const i = z * w + x;
        if (this.cell(x, z).solid) continue;
        let m = 0;
        for (let k = 0; k < 4; k++) {
          const nx = x + DIRS[k][0],
            nz = z + DIRS[k][1];
          if (nx < 0 || nz < 0 || nx >= w || nz >= h || this.cell(nx, nz).solid) continue;
          const ni = nz * w + nx;
          this.edge(i, k, a);
          this.edge(ni, k ^ 1, b);
          // zwei Treppen nebeneinander, die gleich ansteigen: eine breite Treppe
          const twin = this.stair[i] !== 0 && this.stair[i] === this.stair[ni] && this.floor[i] === this.floor[ni];
          if (twin || b[1] <= a[0] + STEP_UP + 1e-4) m |= 1 << k;
        }
        this.walkMask[i] = m;
      }
    }
  }

  /**
   * Glutschein: fällt mit dem Abstand zur nächsten Glut ab und dringt nicht durch Wände.
   * In Arenen ohne Glut schimmert auf dieselbe Weise das Wasser.
   */
  private buildGlow(): void {
    if (!this.hasGlow) return;
    this.spreadGlow(this.hasLava ? this.lavaCells : this.waterCells, this.glow);
    if (this.hasGlow2) this.spreadGlow(this.waterCells, this.glow2);
  }

  /** Lässt den Schein von seinen Quellen aus in die Umgebung fallen. */
  private spreadGlow(src: number[], glow: Float32Array): void {
    const { w, h, shot } = this;
    const reach = this.def.glowReach ?? GLOW_REACH;
    const dist = new Float32Array(w * h).fill(1e9);
    for (const i of src) dist[i] = 0;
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
      const k = Math.max(0, 1 - dist[i] / reach);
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
    const { w, h, floor, base, stair, ceilY } = this;
    // elf Zahlen je Ecke: Ort, Textur, Normale, Himmelslicht, Fußhöhe (für die Verdeckung am Wandfuß)
    const vert = (x: number, y: number, z: number, u: number, v: number, layer: number, nx: number, ny: number, nz: number, sky: number, foot: number): void => {
      out.push(x, y, z, u, v, layer, nx, ny, nz, sky, foot);
    };
    // Viereck a-b-c-d als zwei Dreiecke
    const quad = (p: number[][], uv: number[][], layer: number, nx: number, ny: number, nz: number, sky: number, foot = 0): void => {
      for (const k of [0, 1, 2, 0, 2, 3]) vert(p[k][0], p[k][1], p[k][2], uv[k][0], uv[k][1], layer, nx, ny, nz, sky, foot);
    };
    /** Fläche eines eigenen Körpers (formen.ts): läuft sie oben in eine Spitze zusammen, genügt ein Dreieck. Sie kommen ans Ende des Netzes */
    const bodies: number[] = [];
    const facet = (p: number[][], uv: number[][], layer: number, n: number[], sky: number, foot: number): void => {
      const tip = p[0][0] === p[1][0] && p[0][1] === p[1][1] && p[0][2] === p[1][2];
      for (const k of tip ? [0, 2, 3] : [0, 1, 2, 0, 2, 3]) bodies.push(p[k][0], p[k][1], p[k][2], uv[k][0], uv[k][1], layer, n[0], n[1], n[2], sky, foot);
    };
    const texOf = (t: Tex, x: number, z: number, dx = 0, dz = 0): number => (typeof t === 'function' ? t(x, z, dx, dz) : t);
    // waagerechte Fläche
    const rect = (x0: number, z0: number, x1: number, z1: number, y: number, layer: number, ny: number, sky: number): void => {
      quad(
        [
          [x0, y, z0],
          [x1, y, z0],
          [x1, y, z1],
          [x0, y, z1],
        ],
        [
          [x0, z0],
          [x1, z0],
          [x1, z1],
          [x0, z1],
        ],
        layer,
        0,
        ny,
        0,
        sky,
      );
    };
    // ... über der ganzen Zelle
    const flat = (x: number, z: number, y: number, layer: number, ny: number, sky: number): void => rect(x, z, x + 1, z + 1, y, layer, ny, sky);

    /**
     * Senkrechte Wandfläche an der Grenze zwischen offener Zelle (x,z) und Nachbar (x+dx, z+dz).
     * foot = Höhe des Bodens davor, vref = Höhe, an der die Textur beginnt; e0..e1 = Ausschnitt der
     * Kante (in Richtung der wachsenden Koordinate).
     */
    const wall = (x: number, z: number, dx: number, dz: number, y0: number, y1: number, layer: number, sky: number, foot = 0, vref = 0, e0 = 0, e1 = 1): void => {
      let ax: number, az: number, bx: number, bz: number;
      if (dx === 1) {
        ax = x + 1;
        az = z + e0;
        bx = x + 1;
        bz = z + e1;
      } else if (dx === -1) {
        ax = x;
        az = z + e1;
        bx = x;
        bz = z + e0;
      } else if (dz === 1) {
        ax = x + e1;
        az = z + 1;
        bx = x + e0;
        bz = z + 1;
      } else {
        ax = x + e0;
        az = z;
        bx = x + e1;
        bz = z;
      }
      // nach Westen und Süden geblickt läuft die Koordinate von rechts nach links: dort stünde Schrift spiegelverkehrt
      const m = this.def.readable && (dx === -1 || dz === 1) ? -1 : 1;
      const ua = (dx !== 0 ? az : ax) * m,
        ub = (dx !== 0 ? bz : bx) * m;
      quad(
        [
          [ax, y1, az],
          [bx, y1, bz],
          [bx, y0, bz],
          [ax, y0, az],
        ],
        [
          [ua, vref - y1],
          [ub, vref - y1],
          [ub, vref - y0],
          [ua, vref - y0],
        ],
        layer,
        -dx,
        0,
        -dz,
        sky,
        foot,
      );
    };

    const under = this.hasAbyss ? this.undersides() : null;
    /** Wer im Bogen von Insel zu Insel fliegt (ArenaDef.leaps), sieht Mauerkronen und Dächer von oben */
    const fromAbove = !!this.def.leaps;
    /**
     * Saum einer Insel, von der Leere (x,z) aus gesehen: oben ihr Mauerwerk von der Höhe `top` abwärts, darunter nackter Fels bis dorthin,
     * wo die Unterseite beginnt; e0..e1 = Ausschnitt der Kante wie bei wall().
     */
    const hem = (x: number, z: number, dx: number, dz: number, top: number, tex: number, rock: number, e0 = 0, e1 = 1): void => {
      wall(x, z, dx, dz, top - HEM, top, tex, 1, -99, top, e0, e1);
      const W = w + 1;
      // die Kante läuft mit der wachsenden Koordinate von Ecke p nach Ecke q
      const px = dx === 1 ? x + 1 : x,
        pz = dz === 1 ? z + 1 : z;
      const p = under![pz * W + px],
        q = under![dx !== 0 ? (pz + 1) * W + px : pz * W + px + 1];
      const y = top - HEM,
        y0 = Math.min(y, p + (q - p) * e0),
        y1 = Math.min(y, p + (q - p) * e1);
      const at = (e: number, h: number): number[] => (dx !== 0 ? [px, h, pz + e] : [px + e, h, pz]);
      const c = dx !== 0 ? pz : px;
      facet([at(e0, y), at(e1, y), at(e1, y1), at(e0, y0)], [[c + e0, -y], [c + e1, -y], [c + e1, -y1], [c + e0, -y0]], rock, [-dx, 0, -dz], 1, -99);
    };

    /** Höhen, die man an der Kante einer Zelle in Richtung k sieht – in vier Abschnitten, Stufe für Stufe. */
    const profile = (i: number, k: number, out: number[]): void => {
      const f = floor[i];
      const s = stair[i];
      if (!s) {
        out[0] = out[1] = out[2] = out[3] = f;
        return;
      }
      const sd = s - 1;
      for (let q = 0; q < STEPS; q++) {
        if (k === sd) out[q] = f + STAIR_RISE - STEP_H * 0.5;
        else if (k === (sd ^ 1)) out[q] = f + STEP_H * 0.5;
        // seitlich: die Stufen der Reihe nach; sd 0 und 2 steigen mit der Koordinate an
        else out[q] = f + ((sd & 1 ? STEPS - 1 - q : q) + 0.5) * STEP_H;
      }
    };
    const pa = [0, 0, 0, 0],
      pn = [0, 0, 0, 0];

    const lintelTex = this.def.lintelTex ?? T.TRIM;
    const rimTex = this.def.rimTex ?? T.BLOCKS;
    const bankTex = this.def.bankTex ?? rimTex;
    /** So hoch steht das Mauerwerk in dieser Zelle: eine hohe Mauer – oder Fels über einem Dach (-1 = keins) */
    const massTop = (x: number, z: number): number => {
      const c = this.cell(x, z);
      const b = base[z * w + x];
      return c.over !== undefined ? b + c.over : c.solid && c.height > 2 ? b + c.height : -1;
    };
    /**
     * Fels über dem Dach der Zelle (x,z): was über den Nachbarn hinausragt – eine niedrigere Mauer,
     * ein niedrigeres Dach, ein Block unter freiem Himmel –, zeigt dort seine Flanke.
     */
    const overFlanks = (x: number, z: number, c: CellType): void => {
      if (!this.def.flanks || c.over === undefined) return;
      const i = z * w + x;
      // die Angaben des Sturzes zählen ab dem Boden unter der Decke
      const off = c.solid ? base[i] : ceilY[i] - c.ceil;
      const top = off + c.over;
      for (const [dx, dz] of DIRS) {
        const nx = x + dx,
          nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
        const nb = this.cell(nx, nz);
        let low = massTop(nx, nz);
        if (low < 0 && nb.solid) low = base[nz * w + nx] + nb.height;
        if (low < 0 || low >= top - 1e-4) continue;
        for (const s of c.lintel ?? []) {
          const y0 = Math.max(off + s.y0, low),
            y1 = Math.min(off + s.y1, top);
          if (y0 < y1) wall(nx, nz, -dx, -dz, y0, y1, texOf(s.tex, x, z, -dx, -dz), 1, low - 9, off);
        }
      }
    };
    /** Decke über einem niedrigen Block, die er selbst nennt (CellType.roofY) – sonst 0 */
    const roofOf = (x: number, z: number): number => {
      if (x < 0 || z < 0 || x >= w || z >= h) return 0;
      const c = this.cell(x, z);
      if (!c.solid || c.roofTex === undefined || c.roofY === undefined) return 0;
      return typeof c.roofY === 'number' ? c.roofY : c.roofY(x, z);
    };
    /** Der Sturz über dem Nachbarn (x+dx, z+dz), dessen Decke auf `low` hängt – von der Zelle (x,z) aus, deren Decke `top` höher ist. */
    const soffit = (x: number, z: number, dx: number, dz: number, low: number, top: number, sky: number, foot: number): void => {
      for (const s of this.cell(x + dx, z + dz).lintel ?? [{ y0: low, y1: low + LINTEL, tex: lintelTex }]) {
        const y0 = Math.max(s.y0, low),
          y1 = Math.min(s.y1, top);
        if (y0 < y1) wall(x, z, dx, dz, y0, y1, texOf(s.tex, x + dx, z + dz, dx, dz), sky, foot, 0);
      }
    };
    for (let z = 0; z < h; z++) {
      for (let x = 0; x < w; x++) {
        const c = this.cell(x, z);
        const i = z * w + x;
        if (c.solid && c.form) {
          // eine eigene Form: Boden und Decke gehören der offenen Zelle daneben, das Licht auch
          let k = -1;
          for (const [dx, dz] of DIRS) {
            const ni = (z + dz) * w + x + dx;
            if (x + dx < 0 || z + dz < 0 || x + dx >= w || z + dz >= h || this.solid[ni] || stair[ni]) continue;
            if (k < 0 || Math.abs(base[ni] - base[i]) < Math.abs(base[k] - base[i])) k = ni;
          }
          const nb = k < 0 ? undefined : this.cell(k % w, Math.floor(k / w));
          const sky = nb ? this.shade[k] : 1,
            wet = !!nb && (nb.lava || nb.water);
          flat(x, z, wet ? floor[k] : base[i], texOf(nb?.floorTex ?? T.FLOOR, x, z), 1, sky);
          if (nb && ceilY[k] > 0) flat(x, z, ceilY[k], texOf(nb.ceilTex ?? T.CEIL, x, z), -1, Math.min(sky, 0));
          c.form(x, z, base[i], (p, uv, tex, n) => facet(p, uv, tex, n, sky, base[i]));
          continue;
        }
        if (c.solid) {
          // Oberseite niedriger Blöcke (Altar) – von oben einsehbar; mit Höhen auch die niedriger Mauern
          if (c.topTex !== undefined) flat(x, z, base[i] + c.height, texOf(c.topTex, x, z), 1, c.roofTex !== undefined ? (c.shade ?? 0) : 1);
          else if (this.hasHeights && (c.height <= 2 || fromAbove)) flat(x, z, base[i] + c.height, this.def.capTex ?? T.TRIM, 1, 1);
          if (c.roofTex !== undefined) {
            // unter einem Dach: die Decke der Halle zieht sich über den Block hinweg
            let lim = c.roofY === undefined ? 0 : typeof c.roofY === 'number' ? c.roofY : c.roofY(x, z);
            if (c.roofY === undefined) {
              for (const [ex, ez] of DIRS) {
                const j = (z + ez) * w + x + ex;
                if (x + ex < 0 || z + ez < 0 || x + ex >= w || z + ez >= h || this.solid[j]) continue;
                lim = Math.max(lim, ceilY[j]);
              }
            }
            if (lim > base[i] + c.height) flat(x, z, lim, texOf(c.roofTex, x, z), -1, 0);
            // ... und wo daneben eine niedrigere Decke hängt, zeigt sich über ihr der Sturz
            const own = roofOf(x, z);
            if (own > 0) {
              for (const [dx, dz] of DIRS) {
                const nx = x + dx,
                  nz = z + dz;
                if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
                const low = this.cell(nx, nz).solid ? roofOf(nx, nz) : ceilY[nz * w + nx];
                if (low > 0 && low < own - 1e-4) soffit(x, z, dx, dz, low, own, 0, base[i] + c.height);
              }
            }
          }
          if (this.def.flanks && c.height > 2) {
            // Flanke zur niedrigeren Mauer daneben: was über deren Krone hinausragt, sieht man aus der Ferne
            const top = base[i] + c.height;
            for (const [dx, dz] of DIRS) {
              const nx = x + dx,
                nz = z + dz;
              if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
              const low = massTop(nx, nz);
              if (low < 0 || low >= top - 1e-4) continue;
              for (const s of c.segs ?? []) {
                const y0 = Math.max(base[i] + s.y0, low),
                  y1 = base[i] + s.y1;
                if (y0 < y1) wall(nx, nz, -dx, -dz, y0, y1, texOf(s.tex, x, z, -dx, -dz), 1, low - 9, base[i]);
              }
            }
          }
          if (c.over !== undefined) overFlanks(x, z, c);
          if (!this.def.stacked) continue;
          // Stirn zu einem niedrigen Block daneben: was über ihn hinausragt, sieht man von dort aus
          const top = base[i] + c.height;
          for (const [dx, dz] of DIRS) {
            const nx = x + dx,
              nz = z + dz;
            if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
            const nb = this.cell(nx, nz);
            const ni = nz * w + nx;
            const low = base[ni] + nb.height;
            // (im Turm reichen auch hohe Schränke nicht bis unter die Decke)
            if (!nb.solid || (nb.height > 2 && !this.def.turm) || low >= top - 1e-4) continue;
            // Licht und Deckenhöhe wie in der offenen Zelle neben dem niedrigen Block
            let sky = 1,
              lim = 1e9;
            for (const [ex, ez] of DIRS) {
              const j = (nz + ez) * w + nx + ex;
              if (nx + ex < 0 || nz + ez < 0 || nx + ex >= w || nz + ez >= h || this.solid[j]) continue;
              sky = this.shade[j];
              if (ceilY[j] > 0) lim = Math.min(lim, ceilY[j]);
            }
            // (nennt der Block die Decke über sich selbst, gilt die)
            const roof = roofOf(nx, nz);
            if (roof > 0) lim = roof;
            for (const s of c.segs ?? []) {
              const y0 = Math.max(base[i] + s.y0, low),
                y1 = Math.min(base[i] + s.y1, lim);
              if (y0 < y1) wall(nx, nz, -dx, -dz, y0, y1, texOf(s.tex, x, z, -dx, -dz), sky, low, base[i]);
            }
          }
          continue;
        }
        const sky = this.shade[i];
        // Boden – Glut und Wasser liegen etwas tiefer
        const fy = floor[i];
        // wo die Glut steht, bleibt der Wandfuß auf Höhe des Ufers – so war es, bevor es Höhen gab
        const foot = c.lava ? base[i] : fy;
        const ftex = texOf(c.floorTex ?? T.FLOOR, x, z);
        if (stair[i]) {
          // Stufen: Tritt und Stirn im Wechsel, vom Fuß zum Kopf der Treppe
          const [sx, sz] = DIRS[stair[i] - 1];
          const rt = texOf(c.riserTex ?? rimTex, x, z);
          for (let q = 0; q < STEPS; q++) {
            const y = fy + (q + 0.5) * STEP_H;
            const t0 = q / STEPS,
              t1 = (q + 1) / STEPS;
            let x0 = x,
              x1 = x + 1,
              z0 = z,
              z1 = z + 1;
            if (sx === 1) {
              x0 = x + t0;
              x1 = x + t1;
            } else if (sx === -1) {
              x0 = x + 1 - t1;
              x1 = x + 1 - t0;
            } else if (sz === 1) {
              z0 = z + t0;
              z1 = z + t1;
            } else {
              z0 = z + 1 - t1;
              z1 = z + 1 - t0;
            }
            rect(x0, z0, x1, z1, y, ftex, 1, sky);
            if (q === 0) continue;
            // Stirn zur Stufe darunter: wie eine Wand, vom tieferen Tritt aus gesehen
            const u0 = sx !== 0 ? z : x;
            const px = sx === 1 ? x0 : sx === -1 ? x1 : 0,
              pz = sz === 1 ? z0 : sz === -1 ? z1 : 0;
            const p = sx !== 0 ? [[px, z], [px, z + 1]] : [[x, pz], [x + 1, pz]];
            quad(
              [
                [p[0][0], y, p[0][1]],
                [p[1][0], y, p[1][1]],
                [p[1][0], y - STEP_H, p[1][1]],
                [p[0][0], y - STEP_H, p[0][1]],
              ],
              [
                [u0, 0],
                [u0 + 1, 0],
                [u0 + 1, STEP_H],
                [u0, STEP_H],
              ],
              rt,
              -sx,
              0,
              -sz,
              sky,
              y - STEP_H,
            );
          }
        } else if (!c.abyss) flat(x, z, fy, ftex, 1, sky);
        // Decke
        const cy = ceilY[i];
        if (cy > 0) flat(x, z, cy, texOf(c.ceilTex ?? T.CEIL, x, z), -1, Math.min(sky, 0));
        if (fromAbove && c.over !== undefined && cy > 0) flat(x, z, cy - c.ceil + c.over, this.def.capTex ?? T.TRIM, 1, 1);
        if (c.over !== undefined) overFlanks(x, z, c);
        for (let k = 0; k < 4; k++) {
          const [dx, dz] = DIRS[k];
          const nb = this.cell(x + dx, z + dz);
          const inside = x + dx >= 0 && z + dz >= 0 && x + dx < w && z + dz < h;
          const ni = (z + dz) * w + x + dx;
          if (c.abyss) {
            // in der Leere gibt es nur den Saum der Inseln zu sehen
            if (!inside || nb.abyss) continue;
            const rock = texOf(this.def.rockTex ?? rimTex, x + dx, z + dz, dx, dz);
            if (nb.solid) hem(x, z, dx, dz, base[ni], texOf(nb.footTex ?? rimTex, x + dx, z + dz, dx, dz), rock);
            else {
              profile(ni, k ^ 1, pn);
              const rt = texOf(nb.riserTex ?? rimTex, x + dx, z + dz, dx, dz);
              for (let q = 0; q < STEPS; ) {
                let e = q + 1;
                while (e < STEPS && pn[e] === pn[q]) e++;
                hem(x, z, dx, dz, pn[q], rt, rock, q / STEPS, e / STEPS);
                q = e;
              }
            }
          }
          if (nb.solid) {
            const nbBase = inside ? base[ni] : base[i];
            const nbTop = nbBase + nb.height;
            const top = cy > 0 ? Math.min(nbTop, cy) : nbTop;
            if (!nb.form) for (const s of nb.segs ?? []) {
              const y0 = Math.max(nbBase + s.y0, fy),
                y1 = Math.min(nbBase + s.y1, top);
              if (y0 >= y1) continue;
              wall(x, z, dx, dz, y0, y1, texOf(s.tex, x + dx, z + dz, dx, dz), sky, foot, nbBase);
            }
            // über einem Möbel, dessen Decke tiefer hängt als die eigene: der Sturz zwischen beiden
            const roof = roofOf(x + dx, z + dz);
            if (roof > 0 && cy > 0 && roof < cy - 1e-4) soffit(x, z, dx, dz, roof, cy, sky, foot);
            // ... und über einer Brüstung, die in einer Arkade steht, das Gesims – vom Freien aus gesehen
            else if (roof > 0 && cy === 0 && nb.lintel) soffit(x, z, dx, dz, roof, 1e9, sky, foot);
            // Sockel: der Wandfuß unter der Mauer, wo sie in Glut oder Wasser steht oder der Boden davor tiefer liegt
            if (fy < nbBase && !c.abyss && !(nb.form && (c.lava || c.water))) {
              const st = Math.min(nbBase, top);
              const ft = nb.footTex ?? (c.lava ? T.LAVARIM : c.water ? bankTex : rimTex);
              // die Glut frisst nur den Saum an: steht die Mauer auf einer Stufe darüber, ist der Rest gewöhnlicher Fels
              const lip = c.lava && nb.footTex === undefined ? Math.min(base[i], st) : st;
              if (lip >= st) wall(x, z, dx, dz, fy, st, ft, sky, foot, nbBase);
              else {
                wall(x, z, dx, dz, fy, lip, ft, sky, foot, lip);
                wall(x, z, dx, dz, lip, st, rimTex, sky, foot, nbBase);
              }
            }
          } else {
            // Kante zum höheren Nachbarn: Rand der Glutrinne, Ufer, Stufe, Terrasse
            profile(i, k, pa);
            profile(ni, k ^ 1, pn);
            const rt = texOf(nb.riserTex ?? (c.water ? bankTex : rimTex), x + dx, z + dz, dx, dz);
            for (let q = 0; q < STEPS && !c.abyss; ) {
              let e = q + 1;
              while (e < STEPS && pa[e] === pa[q] && pn[e] === pn[q]) e++;
              if (pn[q] > pa[q] + 1e-4) {
                if (!c.lava) wall(x, z, dx, dz, pa[q], pn[q], rt, sky, pa[q], pn[q], q / STEPS, e / STEPS);
                else {
                  // Rand der Glutrinne: glühender Saum bis zum Ufer – darüber, wenn es eine Klippe ist, deren Fels
                  // (oder was der Nachbar als Stirn zeigt: ein Glutfall stürzt in voller Höhe herab)
                  const lip = nb.riserTex !== undefined ? pa[q] : Math.min(base[i], pn[q]);
                  if (lip > pa[q]) wall(x, z, dx, dz, pa[q], lip, T.LAVARIM, sky, foot, lip, q / STEPS, e / STEPS);
                  if (pn[q] > lip + 1e-4) wall(x, z, dx, dz, lip, pn[q], rt, sky, foot, pn[q], q / STEPS, e / STEPS);
                }
              }
              q = e;
            }
            // Gesims über der Arkade, vom Hof aus gesehen – oder der Sturz über einem niedrigeren Durchgang
            const ncy = ceilY[ni];
            if (ncy > 0 && (cy === 0 || cy > ncy)) {
              const top = cy > 0 ? cy : 1e9;
              // die Angaben des Sturzes zählen ab dem Boden unter der Decke
              const off = ncy - nb.ceil;
              for (const s of nb.lintel ?? [{ y0: nb.ceil, y1: nb.ceil + LINTEL, tex: lintelTex }]) {
                if (off + s.y0 < top) wall(x, z, dx, dz, off + s.y0, Math.min(off + s.y1, top), texOf(s.tex, x + dx, z + dz, dx, dz), sky, foot, off);
              }
            }
          }
        }
      }
    }
    if (under) this.rock(under, (p, uv, tex, n) => facet(p, uv, tex, n, 1, -99));
    // freie Körper stehen auf keinem Boden: ihr Fuß liegt so tief, dass kein Wandfuß-Schatten auf ihnen entsteht
    this.def.bodies?.(this, (p, uv, tex, n) => facet(p, uv, tex, n, 1, -99));
    this.meshFlat = out.length;
    for (const v of bodies) out.push(v);
    return new Float32Array(out);
  }

  /**
   * Unterseite der schwebenden Inseln: je Zellenecke, wie tief ihr Fels dort reicht. Am Saum ist er dünn, zur Mitte hin hängt er wie ein
   * Berg, der auf dem Kopf steht.
   */
  private undersides(): Float32Array {
    const { w, h, base, abyss } = this;
    const W = w + 1,
      H = h + 1;
    const dist = new Float32Array(W * H).fill(1e9),
      ref = new Float32Array(W * H);
    for (let z = 0; z < H; z++) {
      for (let x = 0; x < W; x++) {
        let land = 0,
          low = 1e9;
        for (const [dx, dz] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) {
          const cx = x + dx,
            cz = z + dz;
          if (cx < 0 || cz < 0 || cx >= w || cz >= h || abyss[cz * w + cx]) continue;
          land++;
          low = Math.min(low, base[cz * w + cx]);
        }
        const i = z * W + x;
        ref[i] = land ? low : 0;
        if (land < 4) dist[i] = 0;
      }
    }
    // Abstand zum Rand, hin und zurück (3-4-Maske); die Bezugshöhe wandert mit
    const step = (i: number, j: number, d: number): void => {
      if (dist[j] + d >= dist[i]) return;
      dist[i] = dist[j] + d;
      ref[i] = ref[j];
    };
    for (let pass = 0; pass < 2; pass++) {
      for (let z = 0; z < H; z++) {
        for (let x = 0; x < W; x++) {
          const i = pass ? W * H - 1 - (z * W + x) : z * W + x;
          const s = pass ? -1 : 1;
          const X = pass ? W - 1 - x : x;
          if (x > 0) step(i, i - s, 1);
          if (z > 0) {
            step(i, i - s * W, 1);
            if (X > 0) step(i, i - s * W - 1, 1.4);
            if (X < W - 1) step(i, i - s * W + 1, 1.4);
          }
        }
      }
    }
    // grobes Rauschen aus h2, zwischen den Stützpunkten weich
    const soft = (x: number, z: number, f: number, s: number): number => {
      const fx = x / f,
        fz = z / f;
      const x0 = Math.floor(fx),
        z0 = Math.floor(fz);
      const u = fx - x0,
        v = fz - z0;
      const a = h2(x0 + s, z0),
        b = h2(x0 + 1 + s, z0),
        c = h2(x0 + s, z0 + 1),
        d = h2(x0 + 1 + s, z0 + 1);
      return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
    };
    const out = new Float32Array(W * H);
    for (let z = 0; z < H; z++) {
      for (let x = 0; x < W; x++) {
        const i = z * W + x;
        const d = dist[i];
        const hang = 0.25 + 0.6 * h2(x * 3 + 7, z * 5 + 11) + Math.pow(d, 0.94) * (0.55 + 0.95 * soft(x, z, 5.3, 71)) + Math.min(d, 3) * 0.55 * h2(x + 31, z + 17);
        // hie und da ein Zapfen
        const zapfen = d > 1.2 && h2(x * 7 + 3, z * 11 + 5) < 0.07 ? 1.2 + 0.35 * d : 0;
        out[i] = ref[i] - HEM - hang - zapfen;
      }
    }
    return out;
  }

  /** Der Fels unter den Inseln: ein Netz über den Ecken aus undersides(), innen leicht verrückt, damit es nicht nach Kästchen aussieht. */
  private rock(under: Float32Array, emit: Emit): void {
    const { w, h, abyss } = this;
    const W = w + 1;
    const free = (x: number, z: number): boolean => x < 0 || z < 0 || x >= w || z >= h || abyss[z * w + x] === 1;
    const at = (x: number, z: number): P3 => {
      const rand = free(x - 1, z - 1) || free(x, z - 1) || free(x - 1, z) || free(x, z);
      const j = rand ? 0 : 0.62;
      return [x + j * (h2(x * 5 + 1, z * 3 + 2) - 0.5), under[z * W + x], z + j * (h2(x * 3 + 4, z * 7 + 6) - 0.5)];
    };
    const tex = this.def.rockTex ?? this.def.rimTex ?? T.BLOCKS;
    for (let z = 0; z < h; z++) {
      for (let x = 0; x < w; x++) {
        if (free(x, z)) continue;
        const q = [at(x, z), at(x + 1, z), at(x + 1, z + 1), at(x, z + 1)];
        // zwei Dreiecke, jedes mit seiner eigenen Neigung: so bricht sich das Licht am Fels
        for (const k of [[0, 1, 2], [0, 2, 3]]) {
          const [a, b, c] = k.map((i) => q[i]);
          let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
            ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
            nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
          const l = (Math.hypot(nx, ny, nz) || 1) * (ny > 0 ? -1 : 1);
          nx /= l;
          ny /= l;
          nz /= l;
          // steile Flächen bekommen ihre Kachel von der Seite, sonst zöge sie sich in die Länge
          const uv = [a, b, c].map((p): [number, number] => (Math.abs(ny) > 0.6 ? [p[0], p[2]] : Math.abs(nx) > Math.abs(nz) ? [p[2], -p[1]] : [p[0], -p[1]]));
          const t = typeof tex === 'function' ? tex(x, z, 0, 0) : tex;
          emit([a, a, b, c], [uv[0], uv[0], uv[1], uv[2]], t, [nx, ny, nz]);
        }
      }
    }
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

  /** Steht der Punkt im Wasser? */
  inWater(x: number, z: number): boolean {
    if (!this.hasWater) return false;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.h) return false;
    return this.water[cz * this.w + cx] === 1;
  }

  /** Wert eines Zellfelds an einem Punkt, weich zwischen den Zellen überblendet wie im Shader. */
  blend(f: Float32Array, x: number, z: number): number {
    const { w, h } = this;
    const fx = Math.min(Math.max(x - 0.5, 0), w - 1.001),
      fz = Math.min(Math.max(z - 0.5, 0), h - 1.001);
    const x0 = Math.floor(fx),
      z0 = Math.floor(fz);
    const tx = fx - x0,
      tz = fz - z0;
    const i = z0 * w + x0;
    const a = f[i] + (f[i + 1] - f[i]) * tx;
    const b = f[i + w] + (f[i + w + 1] - f[i + w]) * tx;
    return a + (b - a) * tz;
  }

  /** Glutschein (bzw. Wasserschimmer) an einem Punkt (0..1). */
  glowAt(x: number, z: number): number {
    return this.hasGlow ? this.blend(this.glow, x, z) : 0;
  }

  /** Der zweite Schein an einem Punkt (0..1) – siehe `glow2`. */
  glow2At(x: number, z: number): number {
    return this.hasGlow2 ? this.blend(this.glow2, x, z) : 0;
  }

  /** Himmelslicht an einem Punkt: 1 = unter freiem Himmel, 0 = überdacht, darunter = finstere Gasse. */
  shadeAt(x: number, z: number): number {
    return this.blend(this.shade, x, z);
  }

  // ---- Gelände

  /** Bodenhöhe einer Zelle an einem Punkt: eben – oder die Schräge einer Treppe. */
  private cellGround(i: number, x: number, z: number): number {
    const s = this.stair[i];
    if (!s) return this.floor[i];
    const cx = i % this.w,
      cz = (i / this.w) | 0;
    const t = s === 1 ? x - cx : s === 2 ? cx + 1 - x : s === 3 ? z - cz : cz + 1 - z;
    return this.floor[i] + Math.min(1, Math.max(0, t)) * STAIR_RISE;
  }

  /** Höhe des Bodens (bzw. des Wasserspiegels) an einem Punkt. */
  groundAt(x: number, z: number): number {
    if (!this.hasHeights && !this.hasWater) return 0;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.h) return 0;
    return this.cellGround(cz * this.w + cx, x, z);
  }

  /**
   * Höhe der Fläche einer Zelle – anders als groundAt() auch in Arenen ohne Höhen, wo die Glut
   * unter null liegt: der Glutspiegel, der Wasserspiegel, sonst der Boden.
   */
  surfaceAt(x: number, z: number): number {
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.h) return 0;
    return this.cellGround(cz * this.w + cx, x, z);
  }

  /** Höhe, auf der ein Körper mit Radius r steht: der höchste Boden unter ihm. */
  groundBox(x: number, z: number, r: number): number {
    let y = this.cellBox(x, z, r);
    for (const d of this.decks) if (d.y > y && x + r > d.x0 && x - r < d.x1 && z + r > d.z0 && z - r < d.z1) y = d.y;
    return y;
  }

  /** ... was die Karte selbst dazu sagt */
  private cellBox(x: number, z: number, r: number): number {
    if (!this.hasHeights && !this.hasWater) return 0;
    const { w, h, hard, stair, floor } = this;
    const x0 = Math.floor(x - r),
      x1 = Math.floor(x + r),
      z0 = Math.floor(z - r),
      z1 = Math.floor(z + r);
    let g = -1e9;
    for (let cz = z0; cz <= z1; cz++) {
      for (let cx = x0; cx <= x1; cx++) {
        if (cx < 0 || cz < 0 || cx >= w || cz >= h) continue;
        const i = cz * w + cx;
        if (hard[i]) continue;
        let y = floor[i];
        const s = stair[i];
        if (s) {
          // die Schräge: es zählt die Ecke des Körpers, die am weitesten oben steht
          const t = s === 1 ? Math.min(x + r, cx + 1) - cx : s === 2 ? cx + 1 - Math.max(x - r, cx) : s === 3 ? Math.min(z + r, cz + 1) - cz : cz + 1 - Math.max(z - r, cz);
          y += Math.min(1, Math.max(0, t)) * STAIR_RISE;
        }
        if (y > g) g = y;
      }
    }
    return g > -1e8 ? g : this.groundAt(x, z);
  }

  /** Höhe des Bodens, wenn er eben ist und das auch im Umkreis r bleibt – sonst NaN (für Flecken am Boden). */
  levelAt(x: number, z: number, r: number): number {
    if (!this.hasHeights && !this.hasWater) return 0;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.h) return NaN;
    const i = cz * this.w + cx;
    if (this.stair[i] || this.water[i] || this.abyss[i]) return NaN;
    const y = this.floor[i];
    for (const [dx, dz] of DIRS) {
      const nx = Math.floor(x + dx * r),
        nz = Math.floor(z + dz * r);
      if (nx < 0 || nz < 0 || nx >= this.w || nz >= this.h) continue;
      const ni = nz * this.w + nx;
      if (!this.hard[ni] && (this.stair[ni] !== 0 || this.floor[ni] !== y)) return NaN;
    }
    return y;
  }

  /** Höhe, auf der ein Block wie der Altar steht – der Boden um ihn herum. */
  baseAt(x: number, z: number): number {
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.h) return 0;
    return this.base[cz * this.w + cx];
  }

  /** Ein Block (der Altar) hält niemanden mehr auf: man kann auf ihn steigen, wenn dort ein Deck liegt */
  unblock(x: number, z: number, half: number): void {
    for (let cz = z - half; cz < z + half; cz++) for (let cx = x - half; cx < x + half; cx++) this.solid[cz * this.w + cx] = 0;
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
   * Wie move(), aber mit Gelände: wer auf Höhe o.y steht, kommt höchstens `step` hinauf –
   * Treppen ja, Kanten nein. Hinunter geht es überall.
   */
  moveStep(o: { x: number; y: number; z: number }, dx: number, dz: number, r: number, step = STEP_UP, grid: Uint8Array = this.solid): boolean {
    if (!this.hasHeights && this.decks.length === 0) return this.move(o, dx, dz, r, grid);
    const top = o.y + step;
    let hit = false;
    if (dx !== 0) {
      if (!this.collides(o.x + dx, o.z, r, grid) && this.groundBox(o.x + dx, o.z, r) <= top) o.x += dx;
      else hit = true;
    }
    if (dz !== 0) {
      if (!this.collides(o.x, o.z + dz, r, grid) && this.groundBox(o.x, o.z + dz, r) <= top) o.z += dz;
      else hit = true;
    }
    return hit;
  }

  /**
   * Wie move(), aber für Bodenmonster aus eigenem Antrieb: ihr Mittelpunkt betritt keine Glut.
   * Wer schon drinsteht (hineingestoßen), darf sich frei bewegen – sonst käme er nie wieder heraus.
   */
  moveGround(o: { x: number; y: number; z: number }, dx: number, dz: number, r: number): boolean {
    if (!this.hasPit || this.inPit(o.x, o.z)) return this.moveStep(o, dx, dz, r);
    const top = this.hasHeights ? o.y + STEP_UP : 1e9;
    let hit = false;
    if (dx !== 0) {
      if (!this.collides(o.x + dx, o.z, r) && !this.inPit(o.x + dx, o.z) && (!this.hasHeights || this.groundBox(o.x + dx, o.z, r) <= top)) o.x += dx;
      else hit = true;
    }
    if (dz !== 0) {
      if (!this.collides(o.x, o.z + dz, r) && !this.inPit(o.x, o.z + dz) && (!this.hasHeights || this.groundBox(o.x, o.z + dz, r) <= top)) o.z += dz;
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

  /**
   * Freie Bahn zu Fuß: keine Mauer, keine Glut – und keine Kante, an der man hängen bliebe.
   */
  losWalk(ax: number, az: number, bx: number, bz: number): boolean {
    if (!this.los(ax, az, bx, bz, this.walkBlock)) return false;
    if (!this.hasHeights) return true;
    const dx = bx - ax,
      dz = bz - az;
    const d = Math.hypot(dx, dz);
    if (d < 1e-4) return true;
    const { w, walkMask } = this;
    let cx = Math.floor(ax),
      cz = Math.floor(az);
    const ex = Math.floor(bx),
      ez = Math.floor(bz);
    const sx = dx > 0 ? 1 : -1,
      sz = dz > 0 ? 1 : -1;
    const tdx = dx !== 0 ? Math.abs(d / dx) : 1e9,
      tdz = dz !== 0 ? Math.abs(d / dz) : 1e9;
    let tx = dx > 0 ? (cx + 1 - ax) * tdx : dx < 0 ? (ax - cx) * tdx : 1e9;
    let tz = dz > 0 ? (cz + 1 - az) * tdz : dz < 0 ? (az - cz) * tdz : 1e9;
    // Zelle für Zelle: jeder Übertritt muss ohne Klettern gehen
    for (let n = 0; n < 200 && (cx !== ex || cz !== ez); n++) {
      const m = walkMask[cz * w + cx];
      if (tx < tz) {
        if (!(m & (sx > 0 ? 1 : 2))) return false;
        tx += tdx;
        cx += sx;
      } else {
        if (!(m & (sz > 0 ? 4 : 8))) return false;
        tz += tdz;
        cz += sz;
      }
    }
    return true;
  }

  /**
   * Sicht von Punkt zu Punkt: keine hohe Mauer dazwischen und kein Gelände, das die Linie schneidet –
   * etwa die Kante einer Terrasse, hinter der das Ziel steht.
   */
  sight(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    if (!this.los(ax, az, bx, bz, this.shot)) return false;
    if (!this.hasHeights) return true;
    const dx = bx - ax,
      dz = bz - az;
    const d = Math.hypot(dx, dz);
    if (d < 1e-4) return true;
    const ux = dx / d,
      uz = dz / d;
    const w = this.w;
    let cx = Math.floor(ax),
      cz = Math.floor(az);
    const sx = ux > 0 ? 1 : -1,
      sz = uz > 0 ? 1 : -1;
    const tdx = ux !== 0 ? Math.abs(1 / ux) : 1e9,
      tdz = uz !== 0 ? Math.abs(1 / uz) : 1e9;
    let tx = ux > 0 ? (cx + 1 - ax) * tdx : ux < 0 ? (ax - cx) * tdx : 1e9;
    let tz = uz > 0 ? (cz + 1 - az) * tdz : uz < 0 ? (az - cz) * tdz : 1e9;
    for (let n = 0; n < 200; n++) {
      const t = Math.min(tx, tz);
      if (t >= d) return true;
      // an der Zellgrenze muss die Linie über dem Boden beider Zellen liegen
      const px = ax + ux * t,
        pz = az + uz * t;
      const y = ay + ((by - ay) * t) / d + 0.02;
      if (this.cellGround(cz * w + cx, px, pz) > y) return false;
      if (tx < tz) {
        tx += tdx;
        cx += sx;
      } else {
        tz += tdz;
        cz += sz;
      }
      if (this.cellGround(cz * w + cx, px, pz) > y) return false;
    }
    return true;
  }

  /**
   * Wie weit fliegt ein waagerechter Schuss auf Höhe y, bis er auf Mauer oder Gelände trifft?
   */
  rayLevel(ox: number, oz: number, y: number, dx: number, dz: number, maxDist: number): number {
    const far = this.ray(ox, oz, dx, dz, maxDist, this.shot);
    if (!this.hasHeights) return far;
    const w = this.w;
    let cx = Math.floor(ox),
      cz = Math.floor(oz);
    const sx = dx > 0 ? 1 : -1,
      sz = dz > 0 ? 1 : -1;
    const tdx = dx !== 0 ? Math.abs(1 / dx) : 1e9,
      tdz = dz !== 0 ? Math.abs(1 / dz) : 1e9;
    let tx = dx > 0 ? (cx + 1 - ox) * tdx : dx < 0 ? (ox - cx) * tdx : 1e9;
    let tz = dz > 0 ? (cz + 1 - oz) * tdz : dz < 0 ? (oz - cz) * tdz : 1e9;
    let t0 = 0;
    for (let n = 0; n < 200; n++) {
      const t = Math.min(tx, tz);
      if (t >= far) return far;
      const px = ox + dx * t,
        pz = oz + dz * t;
      // die Schräge einer Treppe trifft er mitten in der Zelle
      const i = cz * w + cx;
      const g1 = this.cellGround(i, px, pz);
      if (g1 > y) {
        const g0 = this.cellGround(i, ox + dx * t0, oz + dz * t0);
        return g1 > g0 ? t0 + ((t - t0) * Math.max(0, y - g0)) / (g1 - g0) : t0;
      }
      if (tx < tz) {
        tx += tdx;
        cx += sx;
      } else {
        tz += tdz;
        cz += sz;
      }
      if (this.cellGround(cz * w + cx, px, pz) > y) return t;
      t0 = t;
    }
    return far;
  }

  // ---- Luftraum: für Flieger, die wirklich in der Höhe unterwegs sind (die Blutschwingen)

  /**
   * Der Luftraum an einer Stelle für einen Körper mit Radius r: `lo` = worauf er aufsetzen würde
   * (der höchste Boden, Wasser- oder Glutspiegel oder niedrige Block unter ihm), `hi` = die
   * niedrigste Decke über ihm (Infinity unter freiem Himmel). Mauern zählen nicht – an ihnen kommt
   * er ohnehin nicht vorbei.
   */
  airBox(x: number, z: number, r: number, out: { lo: number; hi: number }): void {
    const { w, h, solid, top, floor, stair, ceilY } = this;
    const x0 = Math.floor(x - r),
      x1 = Math.floor(x + r),
      z0 = Math.floor(z - r),
      z1 = Math.floor(z + r);
    let lo = -1e9,
      hi = Infinity;
    for (let cz = z0; cz <= z1; cz++) {
      for (let cx = x0; cx <= x1; cx++) {
        if (cx < 0 || cz < 0 || cx >= w || cz >= h) continue;
        const i = cz * w + cx;
        if (solid[i]) {
          if (top[i] < 1e8 && top[i] > lo) lo = top[i];
          continue;
        }
        const g = this.hasAbyss && this.abyss[i] ? this.glide[i] : floor[i] + (stair[i] ? STAIR_RISE : 0);
        if (g > lo) lo = g;
        if (ceilY[i] > 0 && ceilY[i] < hi) hi = ceilY[i];
      }
    }
    out.lo = lo > -1e8 ? lo : 0;
    out.hi = hi;
  }

  /**
   * Passt ein Leib mit Radius r, der von y0 bis y1 reicht, an dieser Stelle in den Luftraum? Über
   * niedrige Blöcke kommt er hinweg, wenn er hoch genug fliegt, unter Decken hindurch, wenn tief genug.
   */
  airFree(x: number, z: number, r: number, y0: number, y1: number): boolean {
    const { w, h, solid, top, floor, ceilY } = this;
    const x0 = Math.floor(x - r),
      x1 = Math.floor(x + r),
      z0 = Math.floor(z - r),
      z1 = Math.floor(z + r);
    for (let cz = z0; cz <= z1; cz++) {
      for (let cx = x0; cx <= x1; cx++) {
        if (cx < 0 || cz < 0 || cx >= w || cz >= h) return false;
        const i = cz * w + cx;
        if (solid[i]) {
          if (top[i] > y0) return false;
        } else if (floor[i] > y0 || (ceilY[i] > 0 && ceilY[i] < y1)) return false;
      }
    }
    return true;
  }

  /** Wie move(), aber im Raum: aufgehalten wird nur, wessen Leib (y0 bis y1) nicht vorbeipasst (siehe airFree). */
  moveAir(o: { x: number; z: number }, dx: number, dz: number, r: number, y0: number, y1: number): boolean {
    let hit = false;
    if (dx !== 0) {
      if (this.airFree(o.x + dx, o.z, r, y0, y1)) o.x += dx;
      else hit = true;
    }
    if (dz !== 0) {
      if (this.airFree(o.x, o.z + dz, r, y0, y1)) o.z += dz;
      else hit = true;
    }
    return hit;
  }

  /** Liegt die Höhe y0 bis y1 an dieser Stelle einer Zelle im Freien? */
  private airCell(i: number, x: number, z: number, y0: number, y1: number): boolean {
    if (this.solid[i]) return this.top[i] <= y0 + 0.02;
    return this.cellGround(i, x, z) <= y0 + 0.02 && (this.ceilY[i] === 0 || this.ceilY[i] >= y1 - 0.02);
  }

  /**
   * Freie Flugbahn von Punkt zu Punkt für einen Leib der Höhe `tall` (die Punkte nennen seine
   * Unterkante): über Blöcke und Gelände hinweg, unter Decken hindurch – und an keiner Mauer vorbei.
   */
  airLine(ax: number, ay: number, az: number, bx: number, by: number, bz: number, tall: number): boolean {
    const dx = bx - ax,
      dz = bz - az;
    const d = Math.hypot(dx, dz);
    if (d < 1e-4) return true;
    const ux = dx / d,
      uz = dz / d;
    const { w, h } = this;
    let cx = Math.floor(ax),
      cz = Math.floor(az);
    if (cx < 0 || cz < 0 || cx >= w || cz >= h) return false;
    const sx = ux > 0 ? 1 : -1,
      sz = uz > 0 ? 1 : -1;
    const tdx = ux !== 0 ? Math.abs(1 / ux) : 1e9,
      tdz = uz !== 0 ? Math.abs(1 / uz) : 1e9;
    let tx = ux > 0 ? (cx + 1 - ax) * tdx : ux < 0 ? (ax - cx) * tdx : 1e9;
    let tz = uz > 0 ? (cz + 1 - az) * tdz : uz < 0 ? (az - cz) * tdz : 1e9;
    for (let n = 0; n < 200; n++) {
      const t = Math.min(tx, tz);
      if (t >= d) return true;
      // an der Zellgrenze muss der Leib in beide Zellen passen
      const px = ax + ux * t,
        pz = az + uz * t;
      const y = ay + ((by - ay) * t) / d;
      if (!this.airCell(cz * w + cx, px, pz, y, y + tall)) return false;
      if (tx < tz) {
        tx += tdx;
        cx += sx;
      } else {
        tz += tdz;
        cz += sz;
      }
      if (cx < 0 || cz < 0 || cx >= w || cz >= h) return false;
      if (!this.airCell(cz * w + cx, px, pz, y, y + tall)) return false;
    }
    return true;
  }

  // ---- Wegfindung

  /** Breitensuche vom Spieler aus: jede Zelle kennt danach ihre Entfernung in Schritten. */
  computeFlow(px: number, pz: number): void {
    this.fillField(this.flow, px, pz, false);
    if (this.hasPit || this.hasHeights) this.fillField(this.flowWalk, px, pz, true);
    if (this.gates.length > 0) this.fillField(this.flowSlip, px, pz, false, this.hard);
  }

  /**
   * Füllt ein Entfernungsfeld von (px,pz) aus. Mit `ground` zu Fuß: der Weg führt nie vom
   * festen Boden in die Glut (wohl aber aus ihr heraus – steht das Ziel in der Glut, endet
   * der Weg an ihrem Rand). `solid`: was den Weg versperrt.
   */
  fillField(field: Int16Array, px: number, pz: number, ground: boolean, solid: Uint8Array = this.solid): void {
    const { w, h, queue, pit, walkMask } = this;
    // Wurfkreise: ihre Zellen warten, bis die Suche so weit ist, wie der Flug zählt
    const due: number[] = [];
    const climb = ground && this.hasHeights;
    // Türen gehen von selbst auf: für den Weg zählen sie als offen
    const door = this.doors.length > 0 ? this.doorAt : null;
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
      while (head < tail || due.length) {
        if (due.length && (head >= tail || field[queue[head]] >= due[0])) {
          const d = due.shift()!,
            i = due.shift()!;
          if (field[i] < 0) {
            field[i] = d;
            queue[tail++] = i;
          }
          continue;
        }
        const i = queue[head++];
        const pads = ground && pass === 0 && this.leapFrom.size ? this.leapFrom.get(i) : undefined;
        if (pads) for (const p of pads) if (field[p] < 0) due.push(field[i] + LEAP_STEPS, p);
        const x = i % w,
          z = (i / w) | 0;
        const d = field[i] + 1;
        for (let k = 0; k < 4; k++) {
          const nx = x + DIRS[k][0],
            nz = z + DIRS[k][1];
          if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
          const ni = nz * w + nx;
          if (field[ni] >= 0 || (solid[ni] && !(door && door[ni]))) continue;
          if (ground && pass === 0 && pit[ni] && !pit[i]) continue;
          // der Weg läuft vom Nachbarn hierher: er muss von dort ohne Klettern herüberkommen
          // (liegt das Ziel in einem Block wie dem Altar, zählt jede Zelle daneben als angekommen)
          if (climb && !(walkMask[ni] & (1 << (k ^ 1))) && !(d === 1 && solid[i])) continue;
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
    const { w, h, pit, walkMask } = this;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    const inside = cx >= 0 && cz >= 0 && cx < w && cz < h;
    let best = inside ? field[cz * w + cx] : -1;
    if (best < 0) best = 32000;
    const avoid = ground && this.hasPit && !(inside && pit[cz * w + cx]);
    const climb = ground && this.hasHeights && inside;
    const m0 = climb ? walkMask[cz * w + cx] : 15;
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
        if (avoid && pit[ni]) continue;
        const mx = dx > 0 ? 1 : 2,
          mz = dz > 0 ? 4 : 8;
        // nicht diagonal um Ecken schneiden
        if (dx !== 0 && dz !== 0) {
          const a = cz * w + nx,
            b = nz * w + cx;
          if (solid[a] || solid[b] || (avoid && (pit[a] || pit[b]))) continue;
          // ... und nicht über Kanten: beide Wege um die Ecke müssen ohne Klettern gehen
          if (climb && !(m0 & mx && m0 & mz && walkMask[a] & mz && walkMask[b] & mx)) continue;
        } else if (climb && !(m0 & (dx !== 0 ? mx : mz))) continue;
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

  /** Begrenzt alles, was irgendwo erscheint, auf einen Teil der Karte (mechanics/stationen.ts) */
  confine(ok: (i: number) => boolean): void {
    this.everyOpen ??= this.open;
    this.everyTall ??= this.tallOpen;
    this.open = this.everyOpen.filter(ok);
    this.tallOpen = this.everyTall.filter(ok);
  }

  /** Alle freien Zellen (nie in der Glut) – als Indizes ins Gitter, zum Durchsuchen */
  get openCells(): readonly number[] {
    return this.open;
  }

  /**
   * Zufällige Zelle mit Platz nach oben, im gewünschten Abstand zu einem Punkt und möglichst mit
   * freier Sicht auf ihn – dort erscheint der Fürst.
   */
  randomTall(px: number, pz: number, minDist: number, maxDist: number): { x: number; z: number } {
    const cells = this.tallOpen.length > 0 ? this.tallOpen : this.open;
    const at = (i: number): { x: number; z: number } => ({ x: (i % this.w) + 0.5, z: ((i / this.w) | 0) + 0.5 });
    // erst alle Zellen im gewünschten Abstand heraussuchen: in weitläufigen Arenen träfe blindes
    // Würfeln über die ganze Karte dort kaum je eine
    const near: number[] = [];
    for (const i of cells) {
      const d = Math.hypot((i % this.w) + 0.5 - px, ((i / this.w) | 0) + 0.5 - pz);
      if (d >= minDist && d <= maxDist) near.push(i);
    }
    let fallback = -1;
    for (let tries = 0; tries < 80 && near.length > 0; tries++) {
      const i = near[Math.floor(Math.random() * near.length)];
      const p = at(i);
      if (this.los(p.x, p.z, px, pz, this.shot)) return p;
      if (fallback < 0) fallback = i;
    }
    return at(fallback >= 0 ? fallback : cells[Math.floor(Math.random() * cells.length)]);
  }

  // ---- Freier Himmel

  /** Steht man hier unter freiem Himmel? */
  openSky(x: number, z: number): boolean {
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.h) return false;
    return this.sky[cz * this.w + cx] === 1;
  }

  /** Zufällige Stelle unter freiem Himmel im Umkreis von (px,pz) – oder null, wenn dort keine ist. */
  randomSky(px: number, pz: number, minDist: number, maxDist: number): { x: number; z: number } | null {
    for (let tries = 0; tries < 24; tries++) {
      const a = Math.random() * 6.283,
        d = minDist + Math.sqrt(Math.random()) * (maxDist - minDist);
      const x = px + Math.cos(a) * d,
        z = pz + Math.sin(a) * d;
      if (this.openSky(x, z)) return { x, z };
    }
    return null;
  }

  /** Die nächste Stelle unter einem Dach, zu Fuß erreichbar – dorthin flieht, wer vor dem Funkensturm Schutz sucht. */
  nearestRoof(px: number, pz: number): { x: number; z: number } | null {
    const { w, h, queue, solid, walkMask, stair, sky } = this;
    const sx = Math.floor(px),
      sz = Math.floor(pz);
    if (sx < 0 || sz < 0 || sx >= w || sz >= h) return null;
    const seen = new Uint8Array(w * h);
    let head = 0,
      tail = 0;
    queue[tail++] = sz * w + sx;
    seen[sz * w + sx] = 1;
    while (head < tail) {
      const i = queue[head++];
      if (!sky[i] && !stair[i]) return { x: (i % w) + 0.5, z: ((i / w) | 0) + 0.5 };
      const x = i % w,
        z = (i / w) | 0;
      for (let k = 0; k < 4; k++) {
        const nx = x + DIRS[k][0],
          nz = z + DIRS[k][1];
        if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
        const ni = nz * w + nx;
        if (solid[ni] || seen[ni]) continue;
        if (this.hasHeights && !(walkMask[i] & (1 << k))) continue;
        // nicht durch die Glut – es sei denn, man steht schon drin
        if (this.pit[ni] && !this.pit[i]) continue;
        seen[ni] = 1;
        queue[tail++] = ni;
      }
    }
    return null;
  }

  /**
   * Was der Shader über die Glut wissen muss, vier Bytes je Zelle (gfx/glut.ts): r = an welchen der acht Nachbarn sie auf ein Ufer trifft
   * (W, O, N, S, NW, NO, SW, SO), g = von welchen der vier ein Glutfall herabkommt, a = 255, wo Glut liegt. null: die Karte hat keine.
   */
  glutMap(): Uint8Array | null {
    if (!this.hasLava) return null;
    const { w, h, lava, base } = this;
    const out = new Uint8Array(w * h * 4);
    const N = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
    for (let i = 0; i < w * h; i++) {
      const x = i % w,
        z = (i / w) | 0;
      // auch unter einem eigenen Körper, der in der Glut steht, liegt welche
      if (!lava[i] && !(this.cell(x, z).form && N.some(([dx, dz]) => this.inLava(x + dx + 0.5, z + dz + 0.5)))) continue;
      out[i * 4 + 3] = 255;
      N.forEach(([dx, dz], k) => {
        const X = x + dx,
          Z = z + dz;
        const c = this.cell(X, Z),
          j = Z * w + X;
        const glut = X >= 0 && Z >= 0 && X < w && Z < h && lava[j] === 1;
        if (k < 4 && (glut ? base[j] > base[i] + 1e-3 && c.riserTex === T.LAVAFALL : c.solid && c.footTex === T.LAVAFALL)) out[i * 4 + 1] |= 1 << k;
        // (ein eigener Körper steht mitten in der Glut: sein Umriss ist nicht der seiner Zelle)
        else if (!glut && !(c.solid && c.form)) out[i * 4] |= 1 << k;
      });
    }
    return out;
  }

  /** Zufällige Glut-Zelle (Mittelpunkt) – für aufsteigende Funken. */
  randomLava(): { x: number; z: number } | null {
    if (!this.hasLava) return null;
    const i = this.lavaCells[Math.floor(Math.random() * this.lavaCells.length)];
    return { x: (i % this.w) + 0.5, z: ((i / this.w) | 0) + 0.5 };
  }
}
