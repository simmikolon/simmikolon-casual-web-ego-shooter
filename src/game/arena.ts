// Arenen: Kartendaten, Geometrie-Aufbau, Kollision, Sichtlinien und Wegfindung.
import { T } from '../art/tiles';
import type { RGB, Theme } from '../gfx/renderer';

export interface LightDef {
  x: number;
  y: number;
  z: number;
  radius: number;
  col: RGB;
  /** Sprite-Präfix ('torch_m', 'lamp', 'crystal') – leer = unsichtbare Lichtquelle */
  sprite: string;
  /** Position des Sprites (untere Mitte) */
  sx: number;
  sy: number;
  sz: number;
  phase: number;
  /**
   * Statt des gewöhnlichen Flackerns: 'blink' = Warnlicht, das träge an- und abschwillt;
   * 'broken' = Wackelkontakt, fällt immer wieder aus; 'steady' = brennt ruhig.
   */
  mode?: 'blink' | 'broken' | 'steady';
}

/**
 * Requisite: ein Sprite, das fest in der Arena steht – Wimpel, Wegweiser, Eiszapfen, Schilder.
 * Requisiten sind Kulisse: man läuft und schießt durch sie hindurch. Was im Weg stehen soll,
 * bekommt in der Karte eine eigene (niedrige) Zelle als Sockel.
 */
export interface PropDef {
  /** Name des Sprites; bei mehreren Bildern ohne Nummer (name0, name1 ...) */
  sprite: string;
  /** untere Mitte – bei hängenden (`hang`) die obere */
  x: number;
  y: number;
  z: number;
  /** Größe in Zellen; ohne Höhe gilt das Seitenverhältnis des Sprites */
  w: number;
  h?: number;
  /** Bilder der Animation und ihr Tempo (Bilder je Sekunde) */
  frames?: number;
  rate?: number;
  phase?: number;
  /** hängt von der Decke: (x,y,z) ist die obere Mitte */
  hang?: boolean;
  /**
   * Steht fest im Raum statt sich zur Kamera zu drehen: Richtung, in der die Fläche verläuft
   * (Einheitsvektor). Für alles, was an einer Wand hängt.
   */
  face?: [number, number];
  /** nur mit `face`: dieses Sprite sieht, wer von hinten draufschaut (sonst dasselbe, gespiegelt) */
  back?: string;
  /** liegt flach auf dem Boden (Eisloch); `w` ist die Kantenlänge, `rot` die Drehung */
  flat?: boolean;
  rot?: number;
  /** leuchtet von selbst (0..1) */
  glow?: number;
  tint?: RGB;
  /** flattert im Wind: je stärker die Böe, desto schneller die Bilder */
  wind?: boolean;
  /** auch aus großer Ferne zu sehen (sonst blendet die Arena ferne Requisiten aus) */
  far?: boolean;
  /** Dampf, Frostnebel bzw. Schwefeldampf, der hier aufsteigt */
  emit?: 'steam' | 'mist' | 'fume';
  /** macht ab und zu ein Geräusch, wenn man in der Nähe ist ('radio' = Funkrauschen) */
  sound?: 'radio';
  /**
   * Sonderrolle, die das Spiel kennt: 'eye' = das Auge im Eis (öffnet sich, wenn man näher kommt),
   * 'shaft' = Lichtschacht (kein Sprite: `w` ist sein Radius, `h` seine Höhe).
   */
  role?: 'eye' | 'shaft';
}

/** Lichterkette: hängt durch zwischen zwei Punkten, mit so vielen Birnen */
export interface StringDef {
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
  bulbs: number;
  /** so tief hängt sie in der Mitte durch */
  sag: number;
  /** Farben der Birnen, der Reihe nach */
  cols: RGB[];
}

/** Leuchtfeuer: ein Lichtkegel, der sich um einen Turm dreht */
export interface BeaconDef {
  x: number;
  y: number;
  z: number;
  /** Umläufe je Sekunde */
  speed: number;
  /** so weit reicht der Kegel */
  reach: number;
  col: RGB;
}

/** Wo Getier lebt, das mit dem Kampf nichts zu tun hat (Pinguine) */
export interface CritterDef {
  x: number;
  z: number;
  /** so weit entfernen sie sich von ihrem Platz */
  roam: number;
  /** so viele sind es */
  count: number;
}

/** Etwas Großes zieht unter dem Eis seine Bahn: Wegpunkte der Runde */
export interface DeepDef {
  path: [number, number][];
  /** Zellen je Sekunde */
  speed: number;
}

/**
 * Versuchstank: steht auf einem Sockel und zerspringt unter Beschuss. Was dann geschieht, hängt
 * davon ab, was in ihm gärt: 0 = Kryo (alles ringsum gefriert), 1 = Tesla (Funken springen auf die
 * Brut über), 2 = Plasma (eine Explosion), 3 = Sog (ein Strudel reißt alles an sich).
 */
export interface TankDef {
  /** Mitte seines Sockels */
  x: number;
  z: number;
  kind: number;
}

/** Laserschranke: sperrt einen Korridor von Wand zu Wand – im Takt, mit Vorwarnung. */
export interface LaserDef {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  /** Versatz im Takt (0..1), damit nicht alle zugleich feuern */
  phase: number;
}

/** Ein Wasserfall: wo er aufschlägt – für Gischt und Rauschen. */
export interface FallDef {
  /** Mitte seines Fußes, an der Wand */
  x: number;
  z: number;
  /** Höhe des Wassers, in das er stürzt */
  y: number;
  /** Richtung von der Wand weg */
  dx: number;
  dz: number;
  /** Breite in Zellen */
  w: number;
}

export interface ArenaDef {
  id: string;
  name: string;
  /** Ortsangabe für Sätze wie „Überlebe 3:00 im Klosterhof“ */
  where: string;
  /**
   * So viele Minuten muss man in der vorherigen Arena überlebt haben, damit diese
   * freigeschaltet wird (0 = von Anfang an offen).
   */
  unlockMinutes: number;
  /** Zeilen von Nord nach Süd. Legende siehe CELLS (und `cells`). */
  map: string[];
  /**
   * Höhenkarte, Zeile für Zeile parallel zu `map`: je Zelle eine Ziffer in Viertelschritten
   * (4 = eine Einheit). Bei Treppen der Fuß, bei Mauern der Sockel. Fehlt sie, ist die Arena eben.
   */
  heights?: string[];
  /** Eigene Kartenzeichen der Arena – ergänzen bzw. ersetzen die Grundlegende */
  cells?: Record<string, CellType>;
  /** Textur des Gesimses über überdachten Bereichen (Standard: T.TRIM) */
  lintelTex?: number;
  /** Textur von Kanten, Stufen und Ufern – was man von unten an einem höheren Boden sieht */
  rimTex?: number;
  /** Textur der Ufer, vom Wasser aus gesehen (Standard: rimTex) */
  bankTex?: number;
  /** Textur der Oberseite niedriger Mauern, auf die man von weiter oben hinabsieht */
  capTex?: number;
  /** So weit (in Zellen) scheinen Glut bzw. Wasser auf Boden und Wände (Standard: 3,4) */
  glowReach?: number;
  start: { x: number; z: number; yaw: number };
  /** Mitte des Altars – dort erscheint zu jeder Welle ein Munitionskern */
  altar: { x: number; z: number };
  theme: Theme;
  lights: (a: Arena) => LightDef[];
  /** Hinweis, der mit der ersten Welle eingeblendet wird */
  tip?: string;
  tipCol?: RGB;
  /**
   * Nachschub erscheint höchstens so viele Schritte Fußweg vom Spieler entfernt
   * (0 = egal). Für verwinkelte Arenen, in denen Monster sonst ewig unterwegs wären.
   */
  spawnPath?: number;
  /** Gewichte für den Nachschub je Monsterart (1 = normal) */
  mix?: Record<string, number>;
  /** Tonart der Musik: Halbtöne über bzw. unter dem Grundton der ersten Arena */
  musicKey?: number;
  /** Name des Fürsten, der hier zum Blutmond erwacht (Standard: DER GRUFTFÜRST) */
  boss?: string;
  /**
   * 'ash' = der Aschefürst: eigene Gestalt, Glutgeschosse und Glutsäulen statt Flüchen.
   * 'bone' = der Gebeinfürst: wenn er Irrlichter ruft, wechseln die Fallgitter außer der Reihe.
   * 'tide' = der Flutfürst: statt des Fluchrings lässt er das Wasser steigen.
   * 'storm' = der Sturmfürst: statt des Fluchrings ruft er Blitze und die Gewitterfront herbei.
   * 'frost' = der Frostfürst: er schleudert Reifkugeln, lässt Eiszapfen fallen und ruft den Whiteout.
   * 'hell' = der Höllenfürst: eigene Gestalt, Höllenfeuer, das den Spieler in Brand setzt, und der Funkensturm.
   * 'tech' = der Maschinenfürst: eigene Gestalt, Plasmabolzen, die Abriegelung und der Schneidstrahl.
   */
  bossKind?: 'ash' | 'bone' | 'tide' | 'storm' | 'frost' | 'hell' | 'tech';
  /** Tönung seines Sprites */
  bossTint?: RGB;
  /** Farbe des Lichts an offenen Fallgittern (Standard: fahles Grün) */
  gateCol?: RGB;
  /** Wasserfälle der Arena */
  falls?: FallDef[];
  /** Unwetter: unter freiem Himmel regnet es, und dort schlagen Blitze ein */
  storm?: boolean;
  /** Schneefall: unter freiem Himmel treiben Flocken im Wind (kein Gewitter) */
  snow?: boolean;
  /**
   * Funkenflug: unter freiem Himmel treibt Glut durch die Luft – und immer wieder zieht der
   * Funkensturm auf, der dort Glutbrocken regnen lässt und alles in Brand setzt, was kein Dach findet.
   */
  embers?: boolean;
  /**
   * Eissiegel: die Tore der Arena sind zugefroren und brechen der Reihe nach auf, sobald der
   * Spieler genug Brut erschlagen hat. Eintrag n gehört zu den Torzellen mit `seal` = n + 1.
   */
  seals?: SealDef[];
  /** Lichter, die weiter als so von der Kamera entfernt sind, bleiben dunkel (Standard: 25) */
  lightReach?: number;
  /** Kulisse: Requisiten, Lichterketten, ein Leuchtfeuer */
  props?: (a: Arena) => PropDef[];
  strings?: (a: Arena) => StringDef[];
  beacon?: BeaconDef;
  /** Getier und das, was unter dem Eis schwimmt */
  critters?: CritterDef[];
  deep?: DeepDef;
  /**
   * Blöcke verschiedener Höhe stehen aneinander (Fahrerhaus hinter der Pritsche, Fass vor dem
   * Container): dann bekommt der höhere auch zum niedrigeren Nachbarn hin eine Wandfläche.
   */
  stacked?: boolean;
  /**
   * Hohe Mauern stehen auf verschieden hohen Sockeln nebeneinander (Kraterwand über drei Terrassen):
   * dann zeigt die höhere über der niedrigeren ihre Flanke, statt dort durchsichtig zu sein.
   */
  flanks?: boolean;
  /** Auf den Wänden steht Schrift (Kennungen, Schilder): dann spiegelt die Arena ihre Texturen auf keiner Seite. */
  readable?: boolean;
  /** Versuchstanks und Laserschranken (Tech-Labor) */
  tanks?: TankDef[];
  lasers?: LaserDef[];
}

/** Ein Eissiegel: versperrt einen oder mehrere Durchgänge, bis es bricht. */
export interface SealDef {
  /** Name des Bereichs, den es freigibt */
  name: string;
  /** ... und was den Spieler dort erwartet (Einblendung, wenn es bricht) */
  hint: string;
  /** so viele Abschüsse braucht es, bis es bricht */
  kills: number;
}

/** Ein Blitzableiter: fängt Blitze, die in seiner Nähe einschlagen würden. */
export interface Rod {
  /** Mitte seiner Zelle */
  x: number;
  z: number;
  /** Höhe seiner Spitze */
  top: number;
  /** > 0: eben getroffen, glüht nach (das Spiel zählt herunter) */
  hot: number;
}

/** Textur – fest oder je Zelle gewählt; bei Wänden nennt (dx, dz) die Richtung, in der man auf sie blickt */
type Tex = number | ((x: number, z: number, dx: number, dz: number) => number);

interface Seg {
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
  riserTex?: number;
  /** Blitzableiter (nur für solide Zellen) */
  rod?: boolean;
  /** Blankes Eis: wer darüber läuft, kommt ins Rutschen – der Spieler wie die Brut */
  ice?: boolean;
  /** Torzelle unter einem Eissiegel: die Nummer des Siegels (ab 1, siehe ArenaDef.seals) */
  seal?: number;
  /**
   * Nur für niedrige Blöcke unter einem Dach (Labortisch, Sockel, Serverschrank): Textur der Decke
   * über ihnen. Sie hängt so hoch wie über den offenen Zellen daneben – ohne sie klaffte dort ein
   * Loch im Dach. Bei solchen Blöcken gilt `shade` für ihre Oberseite.
   */
  roofTex?: Tex;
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
  /** Eissiegel, das diesen Durchgang versperrt (ab 1); 0 = ein gewöhnliches Fallgitter */
  seal: number;
}

/** So tief liegt die Glut unter dem Boden */
export const LAVA_DEPTH = 0.25;
/** ... und so tief der Wasserspiegel unter dem Ufer */
export const WATER_DEPTH = 0.2;
/** So viel Höhe überwindet eine Treppenzelle, in so vielen Stufen */
export const STAIR_RISE = 0.5;
const STEPS = 4;
const STEP_H = STAIR_RISE / STEPS;
/** Bis zu dieser Höhe steigt man im Gehen hinauf; alles darüber ist eine Kante */
export const STEP_UP = 0.3;
/** So hoch steigt die Flut des Flutfürsten (über Höhe null) */
export const FLOOD_TOP = 0.42;
/** So weit (in Zellen) scheint die Glut auf Boden und Wände */
const GLOW_REACH = 3.4;
/** Unter niedrigeren Decken hat der Fürst keinen Platz */
const TALL_CEIL = 2.3;

const h2 = (x: number, z: number): number => {
  let h = (x * 374761393 + z * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const floorMix = (x: number, z: number): number => {
  const r = h2(x, z);
  return r < 0.55 ? T.FLOOR : r < 0.85 ? T.FLOOR2 : T.FLOOR3;
};

const CEIL_H = 1.5;
const LINTEL = 0.5;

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

const DIRS: [number, number][] = [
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
  /** nur die Mauern: was auch den aufhält, der durch Gitterstäbe schlüpft */
  readonly hard: Uint8Array;
  /** blockiert Schüsse und Sicht (nur hohe Wände) */
  readonly shot: Uint8Array;
  /** Glut: begehbar, aber sie brennt */
  readonly lava: Uint8Array;
  readonly hasLava: boolean;
  /** Glut oder Wasser werfen einen Schein (siehe glow) */
  readonly hasGlow: boolean;
  /** Wasser: begehbar, aber es bremst */
  readonly water: Uint8Array;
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
  /** Die Flut kann steigen (Arena des Flutfürsten) */
  readonly hasFlood: boolean;
  /** Unwetter über der Arena (siehe ArenaDef.storm) */
  readonly hasStorm: boolean;
  /** Schneefall statt Regen (siehe ArenaDef.snow) */
  readonly hasSnow: boolean;
  /** Funkenflug und Funkensturm (siehe ArenaDef.embers) */
  readonly hasEmbers: boolean;
  /** Blankes Eis (siehe CellType.ice) */
  readonly ice: Uint8Array;
  readonly hasIce: boolean;
  /**
   * Eissiegel statt Fallgitter: was zu ist, ist massiv – kein Schuss, kein Blick und kein Irrlicht
   * kommt hindurch, und dahinter erscheint nichts.
   */
  readonly sealed: boolean;
  /** Begehbarer Boden unter freiem Himmel: dort regnet es, dort schlagen Blitze ein */
  readonly sky: Uint8Array;
  private skyCells: number[] = [];
  /** Blitzableiter der Arena */
  readonly rods: Rod[] = [];
  /** Je Zelle vier Bits: in diese Richtungen (DIRS) kommt man zu Fuß weiter, ohne zu klettern */
  private readonly walkMask: Uint8Array;
  /** Deckenhöhe je Zelle über null (0 = offener Himmel) */
  private readonly ceilY: Float32Array;
  /** was Bodenmonster nicht freiwillig betreten: Wände und Glut */
  readonly walkBlock: Uint8Array;
  /** was den Fürsten aufhält: Wände und niedrige Decken */
  readonly tall: Uint8Array;
  readonly ceil: Float32Array;
  readonly occ: Uint8Array;
  /** Glutschein je Zelle (0..1) – beleuchtet Boden, Wände und Sprites in der Nähe der Glut */
  readonly glow: Float32Array;
  /** Textur für den Level-Shader: R = Verdeckung, G = Glutschein */
  readonly lightMap: Uint8Array;
  readonly mesh: Float32Array;
  readonly lights: LightDef[];
  readonly props: PropDef[];
  readonly strings: StringDef[];
  /** Hat die Arena Kulisse – Requisiten, Lichterketten, Getier, Lichter mit eigener Betriebsart? */
  readonly hasScene: boolean;
  readonly falls: FallDef[];
  /** Fluss-Feld: Schritt-Entfernung jeder Zelle zum Spieler (Luftweg über die Glut hinweg) */
  readonly flow: Int16Array;
  /** dasselbe für Bodenmonster, die um die Glut herumlaufen müssen */
  readonly flowWalk: Int16Array;
  /** ... und für Irrlichter, die durch die Stäbe der Fallgitter schlüpfen */
  readonly flowSlip: Int16Array;
  /** Fallgitter der Arena (leer, wenn sie keine hat) */
  readonly gates: Gate[];
  /** zählt jede Änderung an den Gittern – wer Wege zwischenspeichert, erkennt daran, dass sie veraltet sind */
  gateRev = 0;
  private rooms = 0;
  private cells: Record<string, CellType>;
  private open: number[] = [];
  /** freie Zellen unter hoher Decke oder offenem Himmel, nie über der Glut */
  private tallOpen: number[] = [];
  /** Mit Eissiegeln: alle freien Zellen der Karte – `open` und `tallOpen` nennen dann nur, was schon zugänglich ist */
  private allOpen: number[] = [];
  private allTall: number[] = [];
  /** ... und was vom Start aus zu erreichen ist */
  private reach: Uint8Array | null = null;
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
    this.water = new Uint8Array(n);
    this.walkBlock = new Uint8Array(n);
    this.tall = new Uint8Array(n);
    this.ceil = new Float32Array(n);
    this.ceilY = new Float32Array(n);
    this.base = new Float32Array(n);
    this.floor = new Float32Array(n);
    this.stair = new Uint8Array(n);
    this.shade = new Float32Array(n);
    this.walkMask = new Uint8Array(n);
    this.occ = new Uint8Array(n);
    this.glow = new Float32Array(n);
    this.lightMap = new Uint8Array(n * 2);
    this.flow = new Int16Array(n);
    this.queue = new Int32Array(n);
    this.hasFlood = def.bossKind === 'tide';
    this.hasStorm = def.storm === true;
    this.hasSnow = def.snow === true;
    this.hasEmbers = def.embers === true;
    this.ice = new Uint8Array(n);
    this.sky = new Uint8Array(n);
    this.falls = def.falls ?? [];

    const hm = def.heights;
    if (hm && hm.length !== this.h) throw new Error(`Arena ${def.id}: Höhenkarte hat ${hm.length} statt ${this.h} Zeilen`);
    let heights = false,
      shaded = false,
      icy = false;
    for (let z = 0; z < this.h; z++) {
      if (map[z].length !== this.w) throw new Error(`Arena ${def.id}: Zeile ${z} hat falsche Länge`);
      if (hm && hm[z].length !== this.w) throw new Error(`Arena ${def.id}: Höhenzeile ${z} hat falsche Länge`);
      for (let x = 0; x < this.w; x++) {
        const c = this.cell(x, z);
        const i = z * this.w + x;
        this.solid[i] = c.solid ? 1 : 0;
        this.shot[i] = c.solid && c.height >= 0.9 ? 1 : 0;
        this.lava[i] = !c.solid && c.lava ? 1 : 0;
        this.water[i] = !c.solid && c.water ? 1 : 0;
        this.ice[i] = !c.solid && c.ice ? 1 : 0;
        if (this.ice[i]) icy = true;
        this.walkBlock[i] = this.solid[i] | this.lava[i];
        const b = hm ? (hm[z].charCodeAt(x) - 48) * 0.25 : 0;
        this.base[i] = b;
        this.floor[i] = b - (this.lava[i] ? LAVA_DEPTH : this.water[i] ? WATER_DEPTH : 0);
        if (!c.solid && c.stair) this.stair[i] = 1 + DIRS.findIndex((d) => d[0] === c.stair![0] && d[1] === c.stair![1]);
        if (b !== 0 || this.stair[i]) heights = true;
        // die Decke hängt über dem oberen Ende einer Treppe
        this.ceilY[i] = !c.solid && c.ceil > 0 ? b + (this.stair[i] ? STAIR_RISE : 0) + c.ceil : 0;
        this.tall[i] = c.solid || (c.ceil > 0 && c.ceil < TALL_CEIL) ? 1 : 0;
        this.ceil[i] = c.ceil;
        this.occ[i] = c.solid ? (c.height >= 0.9 ? 255 : 150) : 0;
        this.shade[i] = c.solid ? -9 : (c.shade ?? (c.ceil > 0 ? 0 : 1));
        if (c.shade !== undefined) shaded = true;
        if (!c.solid && c.ceil === 0) {
          this.sky[i] = 1;
          this.skyCells.push(i);
        }
        if (c.solid && c.rod) this.rods.push({ x: x + 0.5, z: z + 0.5, top: b + c.height, hot: 0 });
        if (this.lava[i]) this.lavaCells.push(i);
        else if (!c.solid && !c.gate) {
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
    this.hasWater = this.waterCells.length > 0;
    const tg = def.theme.glow;
    this.hasGlow = this.hasLava || (this.hasWater && tg[0] + tg[1] + tg[2] > 0);
    this.hasHeights = heights;
    this.hasShade = shaded;
    this.hasIce = icy;
    this.flowWalk = this.hasLava || this.hasHeights ? new Int16Array(n) : this.flow;
    this.gates = this.findGates();
    this.sealed = this.gates.some((g) => g.seal > 0);
    if (this.sealed) {
      this.allOpen = this.open;
      this.allTall = this.tallOpen;
      this.reach = new Uint8Array(n);
    }
    this.hard = this.gates.length > 0 ? this.solid.slice() : this.solid;
    this.flowSlip = this.gates.length > 0 ? new Int16Array(n) : this.flow;
    if (this.hasShade) this.softenShade();
    this.buildShade();
    if (this.hasHeights) this.buildWalkMask();
    this.buildGlow();
    for (let i = 0; i < n; i++) {
      this.lightMap[i * 2] = this.occ[i];
      this.lightMap[i * 2 + 1] = Math.round(this.glow[i] * 255);
    }
    this.mesh = this.buildMesh();
    this.lights = def.lights(this);
    this.props = def.props ? def.props(this) : [];
    this.strings = def.strings ? def.strings(this) : [];
    this.hasScene = this.props.length > 0 || this.strings.length > 0 || !!def.beacon || !!def.critters || !!def.deep || this.lights.some((l) => l.mode !== undefined);
  }

  private cell(x: number, z: number): CellType {
    if (x < 0 || z < 0 || x >= this.w || z >= this.h) return this.cells['#'];
    const c = this.cells[this.def.map[z][x]];
    if (!c) throw new Error(`Unbekanntes Kartenzeichen "${this.def.map[z][x]}"`);
    return c;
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
      return { cells, x: x / cells.length, z: z / cells.length, axis, half: cells.length / 2, height: this.ceil[cells[0]], a, b, closed: false, next: false, pos: 1, moving: 0, seal: this.cell(x0, z0).seal ?? 0 };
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
      this.walkBlock[i] = this.solid[i] | this.lava[i];
      if (this.sealed) {
        // ein Eissiegel ist ein massiver Pfropf, kein Gitter
        this.hard[i] = this.shot[i] = this.solid[i];
        this.tall[i] = closed || (this.ceil[i] > 0 && this.ceil[i] < TALL_CEIL) ? 1 : 0;
      }
    }
    this.gateRev++;
    if (this.sealed) this.findReach();
  }

  /**
   * Mit Eissiegeln: bestimmt neu, was vom Start aus zugänglich ist. Nur dort erscheinen Brut,
   * Beute und der Fürst – hinter einem Siegel bleibt es still, bis es bricht.
   */
  private findReach(): void {
    const { w, h, solid, queue } = this;
    const reach = this.reach!;
    reach.fill(0);
    const s = Math.floor(this.def.start.z) * w + Math.floor(this.def.start.x);
    let head = 0,
      tail = 0;
    queue[tail++] = s;
    reach[s] = 1;
    while (head < tail) {
      const i = queue[head++];
      const x = i % w,
        z = (i / w) | 0;
      for (const [dx, dz] of DIRS) {
        const nx = x + dx,
          nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
        const ni = nz * w + nx;
        if (solid[ni] || reach[ni]) continue;
        reach[ni] = 1;
        queue[tail++] = ni;
      }
    }
    this.open = this.allOpen.filter((i) => reach[i] === 1);
    this.tallOpen = this.allTall.filter((i) => reach[i] === 1);
  }

  /** Ist diese Stelle schon zugänglich? (Ohne Eissiegel: immer.) */
  reachable(x: number, z: number): boolean {
    if (!this.reach) return true;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.h) return false;
    return this.reach[cz * this.w + cx] === 1;
  }

  /** Steht man hier auf blankem Eis? */
  onIce(x: number, z: number): boolean {
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.h) return false;
    return this.ice[cz * this.w + cx] === 1;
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
    const src = this.hasLava ? this.lavaCells : this.waterCells;
    const { w, h, shot, glow } = this;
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
    for (let z = 0; z < h; z++) {
      for (let x = 0; x < w; x++) {
        const c = this.cell(x, z);
        const i = z * w + x;
        if (c.solid) {
          // Oberseite niedriger Blöcke (Altar) – von oben einsehbar; mit Höhen auch die niedriger Mauern
          if (c.topTex !== undefined) flat(x, z, base[i] + c.height, texOf(c.topTex, x, z), 1, c.roofTex !== undefined ? (c.shade ?? 0) : 1);
          else if (this.hasHeights && c.height <= 2) flat(x, z, base[i] + c.height, this.def.capTex ?? T.TRIM, 1, 1);
          if (c.roofTex !== undefined) {
            // unter einem Dach: die Decke der Halle zieht sich über den Block hinweg
            let lim = 0;
            for (const [ex, ez] of DIRS) {
              const j = (z + ez) * w + x + ex;
              if (x + ex < 0 || z + ez < 0 || x + ex >= w || z + ez >= h || this.solid[j]) continue;
              lim = Math.max(lim, ceilY[j]);
            }
            if (lim > base[i] + c.height) flat(x, z, lim, texOf(c.roofTex, x, z), -1, 0);
          }
          if (this.def.flanks && c.height > 2) {
            // Flanke zur niedrigeren Mauer daneben: was über deren Krone hinausragt, sieht man aus der Ferne
            const top = base[i] + c.height;
            for (const [dx, dz] of DIRS) {
              const nx = x + dx,
                nz = z + dz;
              if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
              const nb = this.cell(nx, nz);
              const low = base[nz * w + nx] + nb.height;
              if (!nb.solid || nb.height <= 2 || low >= top - 1e-4) continue;
              for (const s of c.segs ?? []) {
                const y0 = Math.max(base[i] + s.y0, low),
                  y1 = base[i] + s.y1;
                if (y0 < y1) wall(nx, nz, -dx, -dz, y0, y1, texOf(s.tex, x, z, -dx, -dz), 1, low - 9, base[i]);
              }
            }
          }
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
            if (!nb.solid || nb.height > 2 || low >= top - 1e-4) continue;
            // Licht und Deckenhöhe wie in der offenen Zelle neben dem niedrigen Block
            let sky = 1,
              lim = 1e9;
            for (const [ex, ez] of DIRS) {
              const j = (nz + ez) * w + nx + ex;
              if (nx + ex < 0 || nz + ez < 0 || nx + ex >= w || nz + ez >= h || this.solid[j]) continue;
              sky = this.shade[j];
              if (ceilY[j] > 0) lim = Math.min(lim, ceilY[j]);
            }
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
          const rt = c.riserTex ?? rimTex;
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
        } else flat(x, z, fy, ftex, 1, sky);
        // die Flut des Flutfürsten: liegt unsichtbar auf dem Boden, bis der Shader sie anhebt
        if (this.hasFlood && fy < FLOOD_TOP) flat(x, z, fy, T.FLOOD, 1, sky);
        // Decke
        const cy = ceilY[i];
        if (cy > 0) flat(x, z, cy, texOf(c.ceilTex ?? T.CEIL, x, z), -1, Math.min(sky, 0));
        for (let k = 0; k < 4; k++) {
          const [dx, dz] = DIRS[k];
          const nb = this.cell(x + dx, z + dz);
          const inside = x + dx >= 0 && z + dz >= 0 && x + dx < w && z + dz < h;
          const ni = (z + dz) * w + x + dx;
          if (nb.solid) {
            const nbBase = inside ? base[ni] : base[i];
            const nbTop = nbBase + nb.height;
            const top = cy > 0 ? Math.min(nbTop, cy) : nbTop;
            for (const s of nb.segs ?? []) {
              const y0 = Math.max(nbBase + s.y0, fy),
                y1 = Math.min(nbBase + s.y1, top);
              if (y0 >= y1) continue;
              wall(x, z, dx, dz, y0, y1, texOf(s.tex, x + dx, z + dz, dx, dz), sky, foot, nbBase);
            }
            // Sockel: der Wandfuß unter der Mauer, wo sie in Glut oder Wasser steht oder der Boden davor tiefer liegt
            if (fy < nbBase) {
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
            const rt = nb.riserTex ?? (c.water ? bankTex : rimTex);
            for (let q = 0; q < STEPS; ) {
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
    return new Float32Array(out);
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
  private blend(f: Float32Array, x: number, z: number): number {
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
    if (this.stair[i] || this.water[i]) return NaN;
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
    if (!this.hasHeights) return this.move(o, dx, dz, r, grid);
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
    if (!this.hasLava || this.inLava(o.x, o.z)) return this.moveStep(o, dx, dz, r);
    const top = this.hasHeights ? o.y + STEP_UP : 1e9;
    let hit = false;
    if (dx !== 0) {
      if (!this.collides(o.x + dx, o.z, r) && !this.inLava(o.x + dx, o.z) && (!this.hasHeights || this.groundBox(o.x + dx, o.z, r) <= top)) o.x += dx;
      else hit = true;
    }
    if (dz !== 0) {
      if (!this.collides(o.x, o.z + dz, r) && !this.inLava(o.x, o.z + dz) && (!this.hasHeights || this.groundBox(o.x, o.z + dz, r) <= top)) o.z += dz;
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

  // ---- Wegfindung

  /** Breitensuche vom Spieler aus: jede Zelle kennt danach ihre Entfernung in Schritten. */
  computeFlow(px: number, pz: number): void {
    this.fillField(this.flow, px, pz, false);
    if (this.hasLava || this.hasHeights) this.fillField(this.flowWalk, px, pz, true);
    if (this.gates.length > 0) this.fillField(this.flowSlip, px, pz, false, this.hard);
  }

  /**
   * Füllt ein Entfernungsfeld von (px,pz) aus. Mit `ground` zu Fuß: der Weg führt nie vom
   * festen Boden in die Glut (wohl aber aus ihr heraus – steht das Ziel in der Glut, endet
   * der Weg an ihrem Rand). `solid`: was den Weg versperrt.
   */
  fillField(field: Int16Array, px: number, pz: number, ground: boolean, solid: Uint8Array = this.solid): void {
    const { w, h, queue, lava, walkMask } = this;
    const climb = ground && this.hasHeights;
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
      while (head < tail) {
        const i = queue[head++];
        const x = i % w,
          z = (i / w) | 0;
        const d = field[i] + 1;
        for (let k = 0; k < 4; k++) {
          const nx = x + DIRS[k][0],
            nz = z + DIRS[k][1];
          if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
          const ni = nz * w + nx;
          if (solid[ni] || field[ni] >= 0) continue;
          if (ground && pass === 0 && lava[ni] && !lava[i]) continue;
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
   * Nächste freie Zelle (Mittelpunkt), die von (px,pz) aus zu Fuß erreichbar ist und deren Boden
   * mindestens auf `level` liegt – dorthin flieht, wer der Flut entkommen will.
   */
  nearestAbove(px: number, pz: number, level: number): { x: number; z: number } | null {
    const { w, h, queue, solid, walkMask, stair, floor } = this;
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
      if (!stair[i] && floor[i] >= level) return { x: (i % w) + 0.5, z: ((i / w) | 0) + 0.5 };
      const x = i % w,
        z = (i / w) | 0;
      for (let k = 0; k < 4; k++) {
        const nx = x + DIRS[k][0],
          nz = z + DIRS[k][1];
        if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
        const ni = nz * w + nx;
        if (solid[ni] || seen[ni]) continue;
        if (this.hasHeights && !(walkMask[i] & (1 << k))) continue;
        seen[ni] = 1;
        queue[tail++] = ni;
      }
    }
    return null;
  }

  /**
   * Richtung (normiert) von (x,z) entlang eines Entfernungsfelds zu dessen Ziel.
   * `ground`: zu Fuß – wer nicht schon in der Glut steht, weicht ihr aus.
   */
  fieldDir(field: Int16Array, x: number, z: number, out: { x: number; z: number }, ground: boolean, solid: Uint8Array = this.solid): void {
    const { w, h, lava, walkMask } = this;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    const inside = cx >= 0 && cz >= 0 && cx < w && cz < h;
    let best = inside ? field[cz * w + cx] : -1;
    if (best < 0) best = 32000;
    const avoid = ground && this.hasLava && !(inside && lava[cz * w + cx]);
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
        if (avoid && lava[ni]) continue;
        const mx = dx > 0 ? 1 : 2,
          mz = dz > 0 ? 4 : 8;
        // nicht diagonal um Ecken schneiden
        if (dx !== 0 && dz !== 0) {
          const a = cz * w + nx,
            b = nz * w + cx;
          if (solid[a] || solid[b] || (avoid && (lava[a] || lava[b]))) continue;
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

  // ---- Unwetter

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

  /** Die nächste Stelle unter einem Dach, zu Fuß erreichbar – dorthin flieht, wer vor dem Gewitter Schutz sucht. */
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
        if (this.lava[ni] && !this.lava[i]) continue;
        seen[ni] = 1;
        queue[tail++] = ni;
      }
    }
    return null;
  }

  /** Der Blitzableiter, in dessen Schutz die Stelle liegt (der nächste, falls es mehrere sind). */
  rodNear(x: number, z: number, reach: number): Rod | null {
    let best: Rod | null = null,
      bd = reach;
    for (const r of this.rods) {
      const d = Math.hypot(r.x - x, r.z - z);
      if (d < bd) {
        bd = d;
        best = r;
      }
    }
    return best;
  }

  /**
   * Die Lache, in der oder an deren Rand die Stelle liegt: ihre zusammenhängenden Wasserzellen,
   * höchstens `max` (leer, wenn dort kein Wasser ist). Wasser leitet den Blitz.
   */
  pool(x: number, z: number, max: number): number[] {
    if (!this.hasWater) return [];
    const { w, h, water } = this;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    let start = -1;
    if (cx >= 0 && cz >= 0 && cx < w && cz < h && water[cz * w + cx]) start = cz * w + cx;
    // sonst die Lache, an deren Rand der Blitz einschlägt
    for (let dz = -1; dz <= 1 && start < 0; dz++) {
      for (let dx = -1; dx <= 1 && start < 0; dx++) {
        const nx = cx + dx,
          nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= w || nz >= h || !water[nz * w + nx]) continue;
        if (Math.hypot(Math.max(nx - x, 0, x - nx - 1), Math.max(nz - z, 0, z - nz - 1)) < 0.6) start = nz * w + nx;
      }
    }
    if (start < 0) return [];
    const out = [start];
    const seen = new Set<number>(out);
    for (let k = 0; k < out.length && out.length < max; k++) {
      const ox = out[k] % w,
        oz = (out[k] / w) | 0;
      // nur auf gleicher Höhe: über das Wehr hinweg springt der Funke nicht
      for (const [dx, dz] of DIRS) {
        const nx = ox + dx,
          nz = oz + dz;
        if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
        const ni = nz * w + nx;
        if (!water[ni] || seen.has(ni) || this.base[ni] !== this.base[out[k]]) continue;
        seen.add(ni);
        out.push(ni);
        if (out.length >= max) break;
      }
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

// ---------------------------------------------------------------- Arena 1

const MAGENTA: RGB = [1.0, 0.16, 0.85];
const CYAN: RGB = [0.12, 0.8, 1.0];
const ORANGE: RGB = [1.0, 0.5, 0.12];
const LIME: RGB = [0.5, 0.95, 0.2];
const VIOLET: RGB = [0.66, 0.36, 1.0];
const GHOST: RGB = [0.2, 1.0, 0.62];
/** Elmsfeuer der Sturmfeste: fahles Violett */
const ELMS: RGB = [0.56, 0.46, 1.0];

/** Fackel an einer Wandfläche; (dx,dz) zeigt von der Wand weg in den Raum. */
function torch(x: number, z: number, dx: number, dz: number, kind: 'm' | 'c' | 'o' | 'g' | 'v', y = 0.82): LightDef {
  const col = kind === 'm' ? MAGENTA : kind === 'c' ? CYAN : kind === 'g' ? GHOST : kind === 'v' ? ELMS : ORANGE;
  return {
    x: x + dx * 0.4,
    y: y + 0.45,
    z: z + dz * 0.4,
    radius: 5.6,
    col: [col[0] * 1.25, col[1] * 1.25, col[2] * 1.25],
    sprite: 'torch_' + kind,
    sx: x + dx * 0.09,
    sy: y,
    sz: z + dz * 0.09,
    phase: (x * 3.7 + z * 1.3) % 6.28,
  };
}

/**
 * Für drehsymmetrische Arenen: stellt eine Fackel viermal auf, jeweils um 90° um die Mitte
 * (c,c) gedreht.
 */
function torch4(L: LightDef[], c: number, x: number, z: number, dx: number, dz: number, kind: 'm' | 'c' | 'o' | 'g', y?: number): void {
  for (let k = 0; k < 4; k++) {
    L.push(torch(x, z, dx, dz, kind, y));
    [x, z] = [2 * c - z, x];
    [dx, dz] = [-dz, dx];
  }
}

const GRUFT: ArenaDef = {
  id: 'gruft',
  name: 'DER KLOSTERHOF',
  where: 'IM KLOSTERHOF',
  unlockMinutes: 0,
  map: [
    '############################',
    '#,,,,,,,,,,,,,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,,,,,,,,,,,,,#',
    '#,,P,,P,,P,,P,,P,,P,,P,,P,,#',
    '#,,,....................,,,#',
    '#,,,....................,,,#',
    '#,,P.........WW.........P,,#',
    '#,,,....................,,,#',
    '#,,,....OO........OO....,,,#',
    '#,,P....OO........OO....P,,#',
    '#,,,....................,,,#',
    '#,,,.......::::::.......,,,#',
    '#,,P.......:....:.......P,,#',
    '#,,,..W....:.BB.:....W..,,,#',
    '#,,,..W....:.BB.:....W..,,,#',
    '#,,P.......:....:.......P,,#',
    '#,,,.......::::::.......,,,#',
    '#,,,....................,,,#',
    '#,,P....OO........OO....P,,#',
    '#,,,....OO........OO....,,,#',
    '#,,,....................,,,#',
    '#,,P.........WW.........P,,#',
    '#,,,....................,,,#',
    '#,,,....................,,,#',
    '#,,P,,P,,P,,P,,P,,P,,P,,P,,#',
    '#,,,,,,,,,,,,,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,,,,,,,,,,,,,#',
    '############################',
  ],
  start: { x: 14, z: 19.5, yaw: -Math.PI / 2 },
  altar: { x: 14, z: 14 },
  theme: {
    fog: [0.045, 0.022, 0.085],
    fogDensity: 0.058,
    ambient: [0.1, 0.085, 0.16],
    moonDir: [0.42, 0.78, 0.46],
    moonCol: [0.1, 0.14, 0.26],
    glow: [0, 0, 0],
    // fast schwarzer Zenit, violett glimmender Horizont, Polarlicht in Türkis -> Magenta
    sky: {
      top: [0.012, 0.008, 0.04],
      horizon: [0.2, 0.05, 0.26],
      auroraA: [0.1, 0.95, 0.65],
      auroraB: [0.85, 0.2, 0.95],
      moon: [0.56, 0.66, 0.86],
      moonDark: [0.36, 0.44, 0.7],
      halo: [0.2, 0.28, 0.55],
      ridge: [0.022, 0.012, 0.045],
    },
  },
  lights: () => {
    const L: LightDef[] = [];
    // Fackeln an den Arkadenpfeilern, dem Hof zugewandt
    const cols: ('m' | 'c')[] = ['m', 'c', 'c', 'm'];
    [6, 12, 15, 21].forEach((p, i) => {
      L.push(torch(p + 0.5, 4, 0, 1, cols[i]));
      L.push(torch(p + 0.5, 24, 0, -1, cols[3 - i] === 'm' ? 'c' : 'm'));
      L.push(torch(4, p + 0.5, 1, 0, cols[i] === 'm' ? 'c' : 'm'));
      L.push(torch(24, p + 0.5, -1, 0, cols[i]));
    });
    // Glutfackeln an den vier großen Pfeilern
    L.push(torch(10, 9, 1, 0, 'o', 1.0));
    L.push(torch(18, 9, -1, 0, 'o', 1.0));
    L.push(torch(10, 19, 1, 0, 'o', 1.0));
    L.push(torch(18, 19, -1, 0, 'o', 1.0));
    // Kristall über dem Altar
    L.push({ x: 14, y: 1.5, z: 14, radius: 9, col: VIOLET, sprite: 'crystal', sx: 14, sy: 0.72, sz: 14, phase: 0 });
    // Laternen im Kreuzgang
    for (const [x, z] of [
      [2, 2],
      [26, 2],
      [2, 26],
      [26, 26],
      [14, 1.6],
      [14, 26.4],
      [1.6, 14],
      [26.4, 14],
    ]) {
      L.push({
        x,
        y: 1.0,
        z,
        radius: 5.2,
        col: [LIME[0] * 0.8, LIME[1] * 0.8, LIME[2] * 0.8],
        sprite: 'lamp',
        sx: x,
        sy: CEIL_H - 14 / 32,
        sz: z,
        phase: x + z,
      });
    }
    return L;
  },
};

// ---------------------------------------------------------------- Arena 2

const EMBER: RGB = [1.0, 0.42, 0.1];
const VAULT_H = 2.5;

const basaltBase = (x: number, z: number): number => {
  const r = h2(x * 3 + 1, z * 5 + 2);
  return r < 0.1 ? T.EMBER_RUNE : r < 0.26 ? T.BASALT_CRACK : T.BASALT;
};
const basaltMid = (x: number, z: number): number => (h2(x * 7 + 3, z * 3 + 5) < 0.14 ? T.BASALT_CRACK : T.BASALT2);
const ashMix = (x: number, z: number): number => {
  const r = h2(x + 11, z + 7);
  return r < 0.5 ? T.ASH : r < 0.82 ? T.ASH2 : T.ASH3;
};

/**
 * Kartenzeichen der Glutkrypta:
 *   ~ Glut unter freiem Himmel   ^ Glut unter dem Gewölbe   F Glutfall (Wand)
 *   = Steg unter freiem Himmel   + Steg unter dem Gewölbe   S Sarkophag (niedrige Deckung)
 */
const KRYPTA_CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: basaltBase },
      { y0: 1, y1: 2, tex: basaltMid },
      { y0: 2, y1: 3, tex: T.EMBER_TRIM },
    ],
  },
  F: {
    solid: true,
    height: 3,
    ceil: 0,
    footTex: T.LAVAFALL,
    segs: [
      { y0: 0, y1: 1, tex: T.LAVAFALL },
      { y0: 1, y1: 2, tex: T.LAVAFALL },
      { y0: 2, y1: 3, tex: T.FALLMOUTH },
    ],
  },
  P: {
    solid: true,
    height: VAULT_H + LINTEL,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.EMBER_PILLAR },
      { y0: 1, y1: 2, tex: T.EMBER_PILLAR_TOP },
      { y0: 2, y1: VAULT_H, tex: T.EMBER_PILLAR_TOP },
      { y0: VAULT_H, y1: VAULT_H + LINTEL, tex: T.EMBER_TRIM },
    ],
  },
  O: {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.OBSIDIAN },
      { y0: 1, y1: 2, tex: T.OBSIDIAN2 },
      { y0: 2, y1: 3, tex: T.EMBER_TRIM },
    ],
  },
  S: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.SARC }], topTex: T.SARCTOP },
  '.': { solid: false, height: 0, ceil: 0, floorTex: ashMix },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.ASH_RUNE },
  ',': { solid: false, height: 0, ceil: VAULT_H, floorTex: ashMix, ceilTex: T.VAULT },
  '~': { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true },
  '^': { solid: false, height: 0, ceil: VAULT_H, floorTex: T.LAVA, ceilTex: T.VAULT, lava: true },
  '=': { solid: false, height: 0, ceil: 0, floorTex: T.GRATE },
  '+': { solid: false, height: 0, ceil: VAULT_H, floorTex: T.GRATE, ceilTex: T.VAULT },
};

/**
 * Die Glutkrypta: der Altar steht auf einer Insel unter freiem Himmel, umgeben von einem
 * Glutgraben. Vier Glutfälle speisen Rinnen, die das Gewölbe ringsum in vier Räume teilen.
 * Jeder Raum hat einen Steg zur Insel und je einen zu den beiden Nachbarräumen – alles
 * drehsymmetrisch wie ein Windrad.
 */
const KRYPTA: ArenaDef = {
  id: 'krypta',
  name: 'DIE GLUTKRYPTA',
  where: 'IN DER GLUTKRYPTA',
  unlockMinutes: 3,
  cells: KRYPTA_CELLS,
  lintelTex: T.EMBER_TRIM,
  map: [
    '###############FF###############',
    '####,,,,,,,,,,,^^,,,,,,,,,,,####',
    '###,,,,,,,,,,,,^^,,,,,,,,,,,,###',
    '##,,,,,,,,,,,,,^^,,,,,,,,,,,,,##',
    '#,,,OO,,,,,,,,,++,,,SS,,,,OO,,,#',
    '#,,,OO,,,,,SS,,++,,,,,,,,,OO,,,#',
    '#,,,,,,,,,,,,,,++,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,^^,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,^^,,,,,,,,,,,,,,#',
    '#,,,,,,,,P~~~==~~~~~~~P,,,,,,,,#',
    '#,,,S,,,,~~~~==~~~~~~~~,,,,,,,,#',
    '#,,,S,,,,~~~~==~~~~~~~~,,,S,,,,#',
    '#,,,,,,,,~~~........~~~,,,S,,,,#',
    '#,,,,,,,,~~~.::::::.===,,,,,,,,#',
    '#,,,,,,,,~~~.:....:.===,,,,,,,,#',
    'F^^^+++^^~~~.:.BB.:.~~~^^+++^^^F',
    'F^^^+++^^~~~.:.BB.:.~~~^^+++^^^F',
    '#,,,,,,,,===.:....:.~~~,,,,,,,,#',
    '#,,,,,,,,===.::::::.~~~,,,,,,,,#',
    '#,,,,S,,,~~~........~~~,,,,,,,,#',
    '#,,,,S,,,~~~~~~~~==~~~~,,,,S,,,#',
    '#,,,,,,,,~~~~~~~~==~~~~,,,,S,,,#',
    '#,,,,,,,,P~~~~~~~==~~~P,,,,,,,,#',
    '#,,,,,,,,,,,,,,^^,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,^^,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,++,,,,,,,,,,,,,,#',
    '#,,,OO,,,,,,,,,++,,SS,,,,,OO,,,#',
    '#,,,OO,,,,SS,,,++,,,,,,,,,OO,,,#',
    '##,,,,,,,,,,,,,^^,,,,,,,,,,,,,##',
    '###,,,,,,,,,,,,^^,,,,,,,,,,,,###',
    '####,,,,,,,,,,,^^,,,,,,,,,,,####',
    '###############FF###############',
  ],
  // im Südost-Raum, mit Blick über den Steg auf die Insel
  start: { x: 18, z: 27.2, yaw: -Math.PI / 2 },
  altar: { x: 16, z: 16 },
  tip: 'GLUT VERBRENNT - BODENMONSTER MÜSSEN AUSSEN HERUM',
  tipCol: [1, 0.6, 0.2],
  spawnPath: 30,
  mix: { skull: 1.35, spitter: 1.2, toad: 1.25 },
  musicKey: -3,
  boss: 'DER ASCHEFÜRST',
  bossKind: 'ash',
  theme: {
    fog: [0.06, 0.02, 0.026],
    fogDensity: 0.05,
    ambient: [0.125, 0.085, 0.1],
    moonDir: [0.42, 0.78, 0.46],
    moonCol: [0.14, 0.15, 0.24],
    glow: [1.25, 0.4, 0.07],
    // Glutnacht: dunkelroter Himmel, Feuerschein statt Polarlicht, ein bleicher Mond
    sky: {
      top: [0.03, 0.006, 0.012],
      horizon: [0.34, 0.075, 0.03],
      auroraA: [1.0, 0.5, 0.1],
      auroraB: [0.95, 0.12, 0.2],
      moon: [0.9, 0.86, 0.74],
      moonDark: [0.62, 0.5, 0.42],
      halo: [0.5, 0.22, 0.12],
      ridge: [0.04, 0.012, 0.016],
    },
  },
  lights: () => {
    const L: LightDef[] = [];
    // alles steht viermal da, jeweils um 90° um die Mitte gedreht
    const C = 16;
    const turn = (k: number, x: number, z: number): [number, number] => {
      for (let i = 0; i < k; i++) [x, z] = [2 * C - z, x];
      return [x, z];
    };
    // Kristall über dem Altar
    L.push({ x: C, y: 1.5, z: C, radius: 9, col: VIOLET, sprite: 'crystal', sx: C, sy: 0.72, sz: C, phase: 0 });
    // Glutfälle: unsichtbare Lichtquellen davor
    for (let k = 0; k < 4; k++) {
      const [x, z] = turn(k, C, 1.7);
      L.push({ x, y: 1.2, z, radius: 8.5, col: [EMBER[0] * 1.5, EMBER[1] * 1.5, EMBER[2] * 1.5], sprite: '', sx: x, sy: 0, sz: z, phase: k * 1.7 });
    }
    // kalte Flammen an den Eckpfeilern des Grabens, den Räumen zugewandt
    torch4(L, C, 22.5, 9, 0, -1, 'c', 1.0);
    torch4(L, C, 23, 9.5, 1, 0, 'c', 1.0);
    // ... und an den Außenwänden jedes Raums
    torch4(L, C, 21.5, 1, 0, 1, 'c');
    torch4(L, C, 31, 8.5, -1, 0, 'c');
    // Glutfackeln an den großen Pfeilern, zur Raummitte hin
    torch4(L, C, 26, 5, -1, 0, 'o', 1.0);
    torch4(L, C, 27, 6, 0, 1, 'o', 1.0);
    return L;
  },
};

// ---------------------------------------------------------------- Arena 3

/** Höhe der Durchgänge – darüber sitzt der Sturz mit dem Schädel */
const DOOR_H = 2;

/**
 * Das Beinhaus: neun Kammern im Quadrat – der Altarhof in der Mitte, vier Höfe mit Beintürmen
 * in den Ecken, dazwischen vier Grüfte unter dem Gewölbe. Zwölf Durchgänge verbinden die
 * Nachbarn, jeder mit einem Fallgitter. Drehsymmetrisch wie die Glutkrypta.
 *
 * Kartenzeichen:
 *   G Durchgang mit Fallgitter   J Türpfosten mit Führungsnut   S Gebeinkiste (niedrige Deckung)
 *   O Beinturm                   P Knochenpfeiler unter dem Gewölbe
 */
const BEIN_MAP = [
  '################################',
  '#........#,,,,,,,,,,,,#........#',
  '#.S......#,,,,,SS,,,,,#......S.#',
  '#........J,,,P,,,,P,,,J........#',
  '#...OO...G,,,,,,,,,,,,G...OO...#',
  '#...OO...G,,,,,,,,,,,,G...OO...#',
  '#........J,,,P,,,,P,,,J........#',
  '#........#,,,,,,,,,,,,#........#',
  '#........#,,,,,,,,,,,,#........#',
  '###JGGJ#######JGGJ#######JGGJ###',
  '#,,,,,,,,#............#,,,,,,,,#',
  '#,,,,,,,,#.O........O.#,,,,,,,,#',
  '#,,,,,,,,#............#,,,,,,,,#',
  '#,,P,,P,,#...::::::...#,,P,,P,,#',
  '#,,,,,,,,J...:....:...J,,,,,,,,#',
  '#,S,,,,,,G...:.BB.:...G,,,,,,S,#',
  '#,S,,,,,,G...:.BB.:...G,,,,,,S,#',
  '#,,,,,,,,J...:....:...J,,,,,,,,#',
  '#,,P,,P,,#...::::::...#,,P,,P,,#',
  '#,,,,,,,,#............#,,,,,,,,#',
  '#,,,,,,,,#.O........O.#,,,,,,,,#',
  '#,,,,,,,,#............#,,,,,,,,#',
  '###JGGJ#######JGGJ#######JGGJ###',
  '#........#,,,,,,,,,,,,#........#',
  '#........#,,,,,,,,,,,,#........#',
  '#........J,,,P,,,,P,,,J........#',
  '#...OO...G,,,,,,,,,,,,G...OO...#',
  '#...OO...G,,,,,,,,,,,,G...OO...#',
  '#........J,,,P,,,,P,,,J........#',
  '#.S......#,,,,,SS,,,,,#......S.#',
  '#........#,,,,,,,,,,,,#........#',
  '################################',
];

const beinAt = (x: number, z: number): string => BEIN_MAP[z]?.[x] ?? '#';
const ossBase = (x: number, z: number): number => (h2(x * 3 + 1, z * 5 + 2) < 0.16 ? T.OSS_SKULLS_LIT : T.OSS_SKULLS);
const ossFloor = (x: number, z: number): number => {
  const r = h2(x + 5, z + 13);
  return r < 0.5 ? T.OSS_FLOOR : r < 0.82 ? T.OSS_FLOOR2 : T.OSS_FLOOR3;
};
/** Schwelle und Schlitz darüber: die Schiene läuft quer zum Durchgang */
const sillTex = (x: number, z: number): number => (beinAt(x - 1, z) !== '.' && beinAt(x - 1, z) !== ',' ? T.OSS_SILL_H : T.OSS_SILL_V);
/** Der Sturz ist zwei Zellen breit: linke und rechte Hälfte des Schädels */
const archTex = (x: number, z: number): number => (beinAt(x - 1, z) === 'G' || beinAt(x, z - 1) === 'G' ? T.OSS_ARCH_R : T.OSS_ARCH_L);

const BEIN_CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: ossBase },
      { y0: 1, y1: 2, tex: T.OSS_BONES },
      { y0: 2, y1: 3, tex: T.OSS_STONE },
    ],
  },
  J: {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.OSS_JAMB },
      { y0: 1, y1: 2, tex: T.OSS_JAMB },
      { y0: 2, y1: 3, tex: T.OSS_STONE },
    ],
  },
  G: {
    solid: false,
    height: 0,
    ceil: DOOR_H,
    gate: true,
    floorTex: sillTex,
    ceilTex: sillTex,
    lintel: [{ y0: DOOR_H, y1: 3, tex: archTex }],
  },
  P: {
    solid: true,
    height: VAULT_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.OSS_PILLAR },
      { y0: 1, y1: 2, tex: T.OSS_PILLAR_TOP },
      { y0: 2, y1: VAULT_H, tex: T.OSS_PILLAR_TOP },
    ],
  },
  O: {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.OSS_SKULLS_LIT },
      { y0: 1, y1: 2, tex: T.OSS_BONES },
      { y0: 2, y1: 3, tex: T.OSS_SKULLS },
    ],
  },
  S: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.OSS_BOX }], topTex: T.OSS_BOXTOP },
  '.': { solid: false, height: 0, ceil: 0, floorTex: ossFloor },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.OSS_RUNE },
  ',': { solid: false, height: 0, ceil: VAULT_H, floorTex: ossFloor, ceilTex: T.OSS_VAULT },
};

const BEINHAUS: ArenaDef = {
  id: 'beinhaus',
  name: 'DAS BEINHAUS',
  where: 'IM BEINHAUS',
  unlockMinutes: 3,
  cells: BEIN_CELLS,
  map: BEIN_MAP,
  // in der Südgruft, mit Blick durch den Durchgang auf den Altar
  start: { x: 16, z: 27, yaw: -Math.PI / 2 },
  altar: { x: 16, z: 16 },
  tip: 'MIT JEDER WELLE FALLEN ANDERE GITTER',
  tipCol: [0.6, 1, 0.8],
  spawnPath: 34,
  mix: { skull: 1.3, wraith: 1.3 },
  musicKey: 2,
  boss: 'DER GEBEINFÜRST',
  bossKind: 'bone',
  bossTint: [0.82, 1, 0.8],
  theme: {
    fog: [0.02, 0.048, 0.044],
    fogDensity: 0.056,
    ambient: [0.085, 0.115, 0.105],
    moonDir: [0.42, 0.78, 0.46],
    moonCol: [0.13, 0.17, 0.15],
    glow: [0, 0, 0],
    // Totennacht: grünschwarzer Himmel, fahles Polarlicht, ein beinbleicher Mond
    sky: {
      top: [0.006, 0.02, 0.022],
      horizon: [0.05, 0.2, 0.15],
      auroraA: [0.25, 1.0, 0.55],
      auroraB: [0.75, 0.95, 0.4],
      moon: [0.9, 0.88, 0.7],
      moonDark: [0.6, 0.58, 0.42],
      halo: [0.3, 0.42, 0.26],
      ridge: [0.01, 0.03, 0.028],
    },
  },
  lights: () => {
    const L: LightDef[] = [];
    const C = 16;
    // Kristall über dem Altar
    L.push({ x: C, y: 1.5, z: C, radius: 9, col: VIOLET, sprite: 'crystal', sx: C, sy: 0.72, sz: C, phase: 0 });
    // Totenlichter an den Beintürmen der Höfe
    torch4(L, C, 6, 5, 1, 0, 'g', 1.0);
    torch4(L, C, 4, 5, -1, 0, 'g', 1.0);
    // Kerzenschein in den Grüften: an zwei Pfeilern über Kreuz ...
    torch4(L, C, 14, 3.5, 1, 0, 'o', 1.0);
    torch4(L, C, 18, 6.5, -1, 0, 'o', 1.0);
    // ... und eine Totenlaterne unter dem Gewölbe, vor dem Durchgang zum Altar
    let x = C,
      z = 5.5;
    for (let k = 0; k < 4; k++) {
      L.push({ x, y: 1.6, z, radius: 6, col: [GHOST[0] * 0.8, GHOST[1] * 0.8, GHOST[2] * 0.8], sprite: 'lamp', sx: x, sy: VAULT_H - 14 / 32, sz: z, phase: k * 1.9 });
      [x, z] = [2 * C - z, x];
    }
    return L;
  },
};

// ---------------------------------------------------------------- Arena 4

/** Häuser der Stadt sind vier Einheiten hoch, Laubengänge und Torbögen zwei */
const TOWN_H = 4;
const ARC_H = 2;
/** Himmelslicht in den Gassen: zwischen den Häusern kommt vom Mond kaum etwas an */
const ALLEY = -0.6;
const AMBER: RGB = [1.0, 0.62, 0.22];
const AQUA: RGB = [0.4, 0.88, 1.0];

/** Spiegelt die Westhälfte einer Karte nach Osten; Treppen, die nach West oder Ost steigen, drehen sich mit. */
const FLIP: Record<string, string> = { '<': '>', '>': '<', w: 'e', e: 'w' };
const mirror = (rows: string[]): string[] => rows.map((r) => r + [...r].reverse().map((c) => FLIP[c] ?? c).join(''));

/**
 * Die Stufenstadt: eine Stadt am Hang, spiegelgleich zu beiden Seiten des Kanals. Oben im Norden
 * die Terrasse mit dem großen Wasserfall und seinem Becken; über ein Wehr stürzt das Wasser auf
 * den Marktplatz hinab, fließt um die Altarinsel und weiter durch die Gracht der Unterstadt zum
 * Abfluss. Zwei Freitreppen führen vom Platz auf die Terrasse, Stufen in die erhöhten Laubengänge
 * im Westen und Osten – und dahinter, zwischen den Häusern, liegt das Gewirr der finsteren Gassen.
 * Hier steht nur die Westhälfte; die Osthälfte ist ihr Spiegelbild.
 *
 * Kartenzeichen:
 *   # Haus          X Stadtmauer     F Wasserfall    D Abfluss       P Pfeiler des Laubengangs
 *   O Obelisk       W Brüstung       M niedrige Mauer (Deckung)      B Altar
 *   . Pflaster      t Platten        : Runenring     , Laubengang    = Brücke
 *   ~ Wasser        V Wehr (Wasser, das über die Kante stürzt)       q Kai   u Gracht
 *   a Gasse         c Gasse unter einem Torbogen     y Hinterhof
 *   ^ < > Treppe, steigt nach Norden / Westen / Osten                N dasselbe im Laubengang
 *   n w e Treppe in der Gasse
 */
const STADT_MAP = mirror([
  'XXXXXXXXXXXXXXXXXXXXXXXFFF',
  '#aa######ttttttttttt~~~~~~',
  '#aa##yy##ttttttttOtt~~~~~~',
  '#aa##yy##ttttttttttt~~~~~~',
  '#aaaaaacctttttttttttt~~~~~',
  '#aaaaaacctttttttttttttttt~',
  '#aa######tttttttttttttttt=',
  '#aa######tttttttttttttttt~',
  '#aa######ttWWWOttttOWWWWtV',
  '#nn######NNP...^^^^......~',
  '#aa######,,,...^^^^......~',
  '#aa##yy##,,,.............~',
  '#aa##yy##,,P.............=',
  '#aaaaaacc,,,<............=',
  '#aaaaaacc,,,<............~',
  '#aa##aa##,,P...OO........~',
  '#aa##aa##,,,...OO.....~~~~',
  '#cc##aa##,,,.........~~~~~',
  '#cc##aa##,,P.....M..~~~ttt',
  '#aa##aa##,,,.....M..~~t:::',
  '#aa##aa##,,P........~~t:tt',
  '#aaaaaacc,,,<.......=>t:tB',
  '#aaaaaacc,,,<.......=>t:tB',
  '#aa#aa###,,P........~~t:tt',
  '#aa#aa###,,,.....M..~~t:::',
  '#cc#aa###,,,.....M..~~~ttt',
  '#cc#yyyy#,,P.........~~~~~',
  '#aa###aa#,,,...OO.....~~~~',
  '#aa###aa#,,P...OO........~',
  '#aaaaaacc,,,<............~',
  '#aaaaaacc,,,<............=',
  '#aa##yy##,,P.............=',
  '#aa##yy##,,,.............~',
  '#aa######,,,.............~',
  '#nn######NNP.............~',
  '#aa######cc#####cc#####qqu',
  '#aa######cc#####cc#####qqu',
  '#aaaaaaaaaaaaaaaaaaaaaaqq=',
  '#aaaaaaaaaaaaaaaaaaaaaaqq=',
  '#aa###aa#######aa######qqu',
  '#aa###aa###yyywaa######qqu',
  '#aa###aa###yyywaa######qqu',
  '#aa###aa#######aa######qqu',
  '#aaaaaaaaaaaaaaaaaaaaaaqq=',
  '#aaaaaaaaaaaaaaaaaaaaaaqq=',
  '#######################qqu',
  '#########################D',
]);

/** Höhen dazu, in Viertelschritten: Unterstadt und Platz 0, Laubengänge, Westgassen und Altarinsel 2, Terrasse 4 */
const STADT_HEIGHTS = mirror([
  '44444444444444444444444444',
  '44444444444444444444444444',
  '44444444444444444444444444',
  '44444444444444444444444444',
  '44444444444444444444444444',
  '44444444444444444444444444',
  '44444444444444444444444444',
  '44444444444444444444444444',
  '44444444444444444444444444',
  '22222222222200022220000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000222',
  '22222222222200000000002222',
  '22222222222200000000002222',
  '22222222222200000000002222',
  '22222222222200000000002222',
  '22222222222200000000002222',
  '22222222222200000000002222',
  '22222222222200000000000222',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '22222222222200000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
  '00000000000222000000000000',
  '00000000000222000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
  '00000000000000000000000000',
]);

const stadtAt = (x: number, z: number): string => STADT_MAP[z]?.[x] ?? '#';
/** Was im Licht liegt: Platz, Terrasse, Laubengang, Höfe und Gracht – dorthin zeigen die Häuser ihre Schauseite */
const SHOWY = '.t:~V=<>^,Nyqu';
const front = (x: number, z: number): boolean => SHOWY.includes(stadtAt(x + 1, z)) || SHOWY.includes(stadtAt(x - 1, z)) || SHOWY.includes(stadtAt(x, z + 1)) || SHOWY.includes(stadtAt(x, z - 1));

const houseBase = (x: number, z: number): number => {
  const r = h2(x * 3 + 1, z * 5 + 2);
  if (!front(x, z)) return r < 0.07 ? T.TOWN_DOOR : T.ALLEY_WALL;
  return r < 0.17 ? T.TOWN_DOOR : r < 0.42 ? T.TOWN_BLOCKS : T.TOWN_STONE;
};
const houseMid = (x: number, z: number): number => {
  const r = h2(x * 7 + 3, z * 3 + 5);
  if (!front(x, z)) return r < 0.1 ? T.TOWN_WINDOW : r < 0.26 ? T.TOWN_SHUTTER : T.ALLEY_WALL;
  return r < 0.34 ? T.TOWN_WINDOW : r < 0.56 ? T.TOWN_SHUTTER : T.TOWN_FRAME;
};
const houseTop = (x: number, z: number): number => {
  const r = h2(x * 5 + 9, z * 11 + 1);
  return r < (front(x, z) ? 0.26 : 0.09) ? T.TOWN_WINDOW : r < 0.42 ? T.TOWN_SHUTTER : T.TOWN_FRAME;
};
const cobble = (x: number, z: number): number => {
  const r = h2(x + 3, z + 17);
  return r < 0.55 ? T.COBBLE : r < 0.85 ? T.COBBLE2 : T.COBBLE3;
};
const flags = (x: number, z: number): number => (h2(x + 9, z + 4) < 0.7 ? T.FLAGS : T.FLAGS2);
const lane = (x: number, z: number): number => (h2(x + 21, z + 2) < 0.62 ? T.ALLEY_FLOOR : T.ALLEY_FLOOR2);

/** Über einem Torbogen geht das Haus weiter */
const ARCH: Seg[] = [
  { y0: ARC_H, y1: 3, tex: T.TOWN_FRAME },
  { y0: 3, y1: TOWN_H, tex: T.TOWN_ROOF },
];

const STADT_CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: TOWN_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: houseBase },
      { y0: 1, y1: 2, tex: houseMid },
      { y0: 2, y1: 3, tex: houseTop },
      { y0: 3, y1: TOWN_H, tex: T.TOWN_ROOF },
    ],
  },
  X: {
    solid: true,
    height: TOWN_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.TOWN_BLOCKS },
      { y0: 1, y1: 2, tex: T.TOWN_STONE },
      { y0: 2, y1: 3, tex: T.TOWN_BLOCKS },
      { y0: 3, y1: TOWN_H, tex: T.TOWN_TRIM },
    ],
  },
  F: {
    solid: true,
    height: TOWN_H,
    ceil: 0,
    footTex: T.WATERFALL,
    segs: [
      { y0: 0, y1: 1, tex: T.WATERFALL },
      { y0: 1, y1: 2, tex: T.WATERFALL },
      { y0: 2, y1: 3, tex: T.WATERFALL },
      { y0: 3, y1: TOWN_H, tex: T.WATERMOUTH },
    ],
  },
  D: {
    solid: true,
    height: TOWN_H,
    ceil: 0,
    footTex: T.DRAIN,
    segs: [
      { y0: 0, y1: 1, tex: T.DRAIN },
      { y0: 1, y1: 2, tex: T.ALLEY_WALL },
      { y0: 2, y1: 3, tex: T.TOWN_FRAME },
      { y0: 3, y1: TOWN_H, tex: T.TOWN_ROOF },
    ],
  },
  P: {
    solid: true,
    height: ARC_H + LINTEL,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.TOWN_PILLAR },
      { y0: 1, y1: ARC_H, tex: T.TOWN_PILLAR_TOP },
      { y0: ARC_H, y1: ARC_H + LINTEL, tex: T.TOWN_TRIM },
    ],
  },
  O: {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.TOWN_OBELISK },
      { y0: 1, y1: 2, tex: T.TOWN_OBELISK2 },
      { y0: 2, y1: 3, tex: T.TOWN_TRIM },
    ],
  },
  W: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.TOWN_LOW }] },
  M: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.TOWN_LOW }] },
  B: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.ALTAR }], topTex: T.ALTARTOP },
  '.': { solid: false, height: 0, ceil: 0, floorTex: cobble },
  t: { solid: false, height: 0, ceil: 0, floorTex: flags },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.TOWN_RUNE },
  ',': { solid: false, height: 0, ceil: ARC_H, floorTex: flags },
  '=': { solid: false, height: 0, ceil: 0, floorTex: T.BRIDGE, riserTex: T.BRIDGE },
  '~': { solid: false, height: 0, ceil: 0, floorTex: T.WATER, water: true },
  V: { solid: false, height: 0, ceil: 0, floorTex: T.WATER, water: true, riserTex: T.WATERFALL },
  u: { solid: false, height: 0, ceil: 0, floorTex: T.WATER, water: true, shade: 0.4 },
  q: { solid: false, height: 0, ceil: 0, floorTex: flags, shade: 0.4 },
  a: { solid: false, height: 0, ceil: 0, floorTex: lane, shade: ALLEY },
  c: { solid: false, height: 0, ceil: ARC_H, floorTex: lane, shade: -0.85, lintel: ARCH },
  y: { solid: false, height: 0, ceil: 0, floorTex: cobble, shade: 0.15 },
  '^': { solid: false, height: 0, ceil: 0, floorTex: T.STEP, stair: [0, -1] },
  '<': { solid: false, height: 0, ceil: 0, floorTex: T.STEP, stair: [-1, 0] },
  '>': { solid: false, height: 0, ceil: 0, floorTex: T.STEP, stair: [1, 0] },
  N: { solid: false, height: 0, ceil: ARC_H, floorTex: T.STEP, stair: [0, -1] },
  n: { solid: false, height: 0, ceil: 0, floorTex: T.STEP, stair: [0, -1], shade: ALLEY },
  w: { solid: false, height: 0, ceil: 0, floorTex: T.STEP, stair: [-1, 0], shade: ALLEY },
  e: { solid: false, height: 0, ceil: 0, floorTex: T.STEP, stair: [1, 0], shade: ALLEY },
};

const STUFENSTADT: ArenaDef = {
  id: 'stufenstadt',
  name: 'DIE STUFENSTADT',
  where: 'IN DER STUFENSTADT',
  unlockMinutes: 3,
  cells: STADT_CELLS,
  map: STADT_MAP,
  heights: STADT_HEIGHTS,
  lintelTex: T.TOWN_TRIM,
  rimTex: T.LEDGE,
  bankTex: T.WATERRIM,
  capTex: T.TOWN_CAP,
  glowReach: 2.6,
  // auf der Brücke über den Südkanal: der Blick geht über die Altarinsel hinauf zum Wasserfall
  start: { x: 26, z: 31, yaw: -Math.PI / 2 },
  altar: { x: 26, z: 22 },
  tip: 'WASSER BREMST - DIE MONSTER MEHR ALS DICH',
  tipCol: [0.5, 0.92, 1],
  spawnPath: 36,
  mix: { spitter: 1.25, skull: 1.2 },
  musicKey: 5,
  boss: 'DER FLUTFÜRST',
  bossKind: 'tide',
  bossTint: [0.74, 0.9, 1],
  falls: [
    { x: 26, z: 1, y: 0.8, dx: 0, dz: 1, w: 6 },
    { x: 26, z: 9, y: -WATER_DEPTH, dx: 0, dz: 1, w: 2 },
  ],
  theme: {
    fog: [0.03, 0.05, 0.1],
    fogDensity: 0.027,
    ambient: [0.16, 0.17, 0.25],
    moonDir: [0.42, 0.78, 0.46],
    moonCol: [0.24, 0.3, 0.42],
    // das Wasser wirft einen fahlen Schimmer auf Ufer und Kaimauern
    glow: [0.05, 0.17, 0.2],
    // helle Mondnacht: tiefblauer Zenit, türkis glimmender Horizont, ein großer weißer Mond
    sky: {
      top: [0.02, 0.035, 0.11],
      horizon: [0.14, 0.3, 0.42],
      auroraA: [0.2, 0.92, 0.8],
      auroraB: [0.45, 0.6, 1.0],
      moon: [0.95, 0.97, 1.0],
      moonDark: [0.6, 0.7, 0.86],
      halo: [0.3, 0.44, 0.66],
      ridge: [0.018, 0.03, 0.06],
    },
  },
  lights: (a) => {
    const L: LightDef[] = [];
    const W = a.w;
    /** Fackel samt Spiegelbild in der Osthälfte; die Höhe zählt ab dem Boden davor */
    const pair = (x: number, z: number, dx: number, dz: number, kind: 'm' | 'c' | 'o' | 'g', y = 0.82): void => {
      const g = a.baseAt(x + dx * 0.5, z + dz * 0.5);
      L.push(torch(x, z, dx, dz, kind, g + y));
      L.push(torch(W - x, z, -dx, dz, kind, g + y));
    };
    /** Laterne unter der Decke eines Laubengangs, samt Spiegelbild */
    const lantern = (x: number, z: number): void => {
      const g = a.baseAt(x, z);
      for (const lx of [x, W - x]) {
        L.push({ x: lx, y: g + 1.3, z, radius: 6, col: [AMBER[0] * 0.95, AMBER[1] * 0.95, AMBER[2] * 0.95], sprite: 'lantern', sx: lx, sy: g + ARC_H - 14 / 32, sz: z, phase: lx + z });
      }
    };
    /** unsichtbare Lichtquelle: der Schein von stürzendem Wasser */
    const shine = (x: number, y: number, z: number, radius: number, k: number): void => {
      L.push({ x, y, z, radius, col: [AQUA[0] * k, AQUA[1] * k, AQUA[2] * k], sprite: '', sx: x, sy: 0, sz: z, phase: x + z });
    };
    const C = W / 2;
    // Kristall über dem Altar
    L.push({ x: C, y: 2.0, z: 22, radius: 10, col: VIOLET, sprite: 'crystal', sx: C, sy: 1.22, sz: 22, phase: 0 });
    // der große Fall, das Wehr und der Abfluss
    shine(C, 2.7, 1.9, 10.5, 1.25);
    shine(C, 0.7, 9.8, 6.5, 0.9);
    shine(C, 0.7, 45.1, 5.5, 0.6);
    // Terrasse: kalte Flammen an den Obelisken der Freitreppen und am Becken, warme an den Häusern
    pair(15, 8.5, 1, 0, 'c', 1.0);
    pair(19, 8.5, -1, 0, 'c', 1.0);
    pair(17.5, 3, 0, 1, 'm', 1.0);
    pair(9, 2.5, 1, 0, 'o');
    // Platz: die vier Obelisken, dem Becken zugewandt
    pair(17, 16, 1, 0, 'm', 1.0);
    pair(17, 28, 1, 0, 'm', 1.0);
    // Laubengänge: Laternen unter der Decke
    lantern(10, 11.5);
    lantern(10, 21.9);
    lantern(10, 32.5);
    // Westgassen: Fackeln an den Kreuzungen und in den Höfen
    pair(1, 6.5, 1, 0, 'o');
    pair(1, 13.5, 1, 0, 'o');
    pair(1, 22, 1, 0, 'o');
    pair(1, 30, 1, 0, 'o');
    pair(6, 2, 0, 1, 'g');
    pair(6, 11, 0, 1, 'g');
    pair(5, 18, 1, 0, 'o');
    pair(7, 26, 0, 1, 'g');
    pair(6, 33, 0, -1, 'g');
    // Unterstadt: zwei Gassen, der erhöhte Hof und die Gracht
    pair(5.5, 37, 0, 1, 'o');
    pair(20.5, 37, 0, 1, 'o');
    pair(4.5, 45, 0, -1, 'o');
    pair(19.5, 45, 0, -1, 'o');
    pair(12.5, 40, 0, 1, 'g');
    pair(23, 40.5, 1, 0, 'c');
    return L;
  },
};

// ---------------------------------------------------------------- Arena 5

/** Mauern der Feste sind vier Einheiten hoch, Kasematten und Arkaden zwei, Hallen und das Tor drei */
const FORT_H = 4;
const CASE_H = 2;
const HALL_H = 3;
/** Schwefelgelb: Wicklungen der Blitzableiter, Male der Blitze */
const VOLT: RGB = [1.0, 0.88, 0.3];

/**
 * Die Sturmfeste: eine verfallene Festung auf der Klippe, über die ein Gewitter zieht –
 * spiegelgleich zu beiden Seiten der Mittelachse, in drei Stufen den Fels hinauf. Unten im Süden
 * die Vorburg, ein weites, aufgeweichtes Feld mit Lachen und Mauerresten; durch das Torhaus oder
 * die Bresche daneben geht es hinauf in den Burghof mit dem Altar; über die Freitreppen weiter auf
 * die Seeterrasse, hinter deren Zinnen die See liegt. Im Westen und Osten liegen unter Dach die
 * Arkaden und dahinter das Gewirr der Kasematten: Gänge, eine Waffenkammer, ein Lichthof.
 * Unter freiem Himmel regnet es, und dort schlagen die Blitze ein – nur die Blitzableiter fangen
 * sie ab. Hier steht nur die Westhälfte; die Osthälfte ist ihr Spiegelbild.
 *
 * Kartenzeichen:
 *   # Mauer          Z Zinne          _ Bordstein an der Klippe      W Brüstung    M Trümmer
 *   I Blitzableiter  O Turmstumpf     P Pfeiler der Arkade           Q Pfeiler der Halle   B Altar
 *   . Hofpflaster    : Runenring      t Terrasse      g Vorburg      ~ Wasser      V Wehr
 *   , Arkade         a Kasematte      c Kammer, Durchgang            y Lichthof
 *   k Halle auf der Terrasse          G Torhaus, Wachstube           K Treppe im Tor
 *   ^ Treppe, steigt nach Norden      n dasselbe in der Kasematte
 */
const STURM_MAP = mirror([
  '#' + 'Z__'.repeat(9) + 'Z_',
  '#ttttttttttttttttttttttttttttt',
  '#tttQkkQkkQttttttttttttttttttt',
  '#tttkkkkkkkttttttttttttttttttt',
  '#tttkkkkkkkttttttItttttttttttt',
  '#tttQkkQkkQttttttttttttttt~~~~',
  '#ttttttttttttttttttttttttt~~~~',
  '#tttttttttttMMtttttttttttt~~~~',
  '#tttttttttttttttttttttttttt~~~',
  '#nn###########WWWWWWttttWWWWVV',
  '#nn########,,P......^^^^...~~~',
  '#aa########,,,......^^^^...~~~',
  '#aaaaaaaaaa,,,..............~~',
  '#aaaaaaaaaa,,P................',
  '#aa###cc###,,,........OO......',
  '#aa#ccccc##,,,........OO......',
  '#aacccccc##,,P................',
  '#aacccccc##,,,..M.............',
  '#aa#ccccc##,,,..M..........:::',
  '#aa########,,P.............:..',
  '#aaaaaaaaaa,,,....I........:.B',
  '#aaaaaaaaaa,,,.............:.B',
  '#aa########,,P.............:..',
  '#aa#yyyyy##,,,..M..........:::',
  '#aacyyMyy##,,,..M.............',
  '#aacyyyyy##,,P................',
  '#aa#yyyyy##,,,........OO......',
  '#aa###cc###,,,........OO......',
  '#aaaaaaaaaa,,P..~~............',
  '#aaaaaaaaaa,,,.~~~~...........',
  '#aa########,,,..~~~...........',
  '#aa########,,P................',
  '#aa################...######GG',
  '#aa################...######GG',
  '#aa################^^^######GG',
  '#nn################ggg######KK',
  '#gggg,,,,,,,,,,ggggggggggggggg',
  '#ggggP,,P,,P,,Pggggggggggggggg',
  '#ggggggggggggggggggggggggggggg',
  '#gggggg~~~gggggggggMMggggggggg',
  '#ggggg~~~~~ggggggggggggggggggg',
  '#gggggg~~~~gggggggggggggggg~~~',
  '#gggggggggggggggIggggggggg~~~~',
  '#gggggggggggggggggggggggggg~~~',
  '#GGGGG#ggggggggggggg~~~ggggggg',
  '#GGGGGGgggggMgggggg~~~~~gggggg',
  '#GGGGGGgggggMggggggg~~~~gggggg',
  '#GGGGGGggggggggggggggggggggggg',
  '#GGGGGGggggggggggggggggggggggg',
  '#GGGGG#ggggggggggggggggggggggg',
  '##############################',
]);

/** Höhen dazu, in Viertelschritten: Vorburg 0, Burghof und Kasematten 2, Seeterrasse 6 */
const STURM_HEIGHTS = mirror([
  ...Array<string>(9).fill('6'.repeat(30)),
  '644' + '6'.repeat(27),
  '2'.repeat(20) + '4444' + '2'.repeat(6),
  ...Array<string>(23).fill('2'.repeat(30)),
  '2'.repeat(19) + '000' + '2'.repeat(8),
  '200' + '2'.repeat(16) + '000' + '2'.repeat(6) + '00',
  ...Array<string>(15).fill('0'.repeat(30)),
]);

const sturmAt = (x: number, z: number): string => STURM_MAP[z]?.[x] ?? '#';
/** Was man vom Hof, von der Terrasse oder aus Arkade und Halle sieht: dorthin zeigt die Feste ihre Quader */
const FORT_SHOWY = '.t:g~V^y,kGK';
const fortFront = (x: number, z: number): boolean => FORT_SHOWY.includes(sturmAt(x + 1, z)) || FORT_SHOWY.includes(sturmAt(x - 1, z)) || FORT_SHOWY.includes(sturmAt(x, z + 1)) || FORT_SHOWY.includes(sturmAt(x, z - 1));

const fortBase = (x: number, z: number): number => {
  const r = h2(x * 3 + 1, z * 5 + 2);
  if (!fortFront(x, z)) return r < 0.14 ? T.FORT_RING : T.FORT_BRICK;
  return r < 0.07 ? T.FORT_BANNER : r < 0.42 ? T.FORT_WALL2 : T.FORT_WALL;
};
const fortMid = (x: number, z: number): number => {
  if (!fortFront(x, z)) return T.FORT_BRICK;
  const r = h2(x * 7 + 3, z * 3 + 5);
  return r < 0.17 ? T.FORT_SLIT : r < 0.5 ? T.FORT_WALL2 : T.FORT_WALL;
};
const fortHigh = (x: number, z: number): number => (h2(x * 5 + 9, z * 11 + 1) < 0.5 ? T.FORT_WALL : T.FORT_WALL2);
const courtFloor = (x: number, z: number): number => {
  const r = h2(x + 5, z + 13);
  return r < 0.5 ? T.FORT_FLOOR : r < 0.8 ? T.FORT_FLOOR2 : T.FORT_FLOOR3;
};
const mudFloor = (x: number, z: number): number => {
  const r = h2(x + 11, z + 7);
  return r < 0.5 ? T.FORT_MUD : r < 0.8 ? T.FORT_MUD2 : T.FORT_MUD3;
};
const slabFloor = (x: number, z: number): number => (h2(x + 2, z + 19) < 0.65 ? T.FORT_SLAB : T.FORT_SLAB2);
const caseFloor = (x: number, z: number): number => (h2(x + 23, z + 3) < 0.7 ? T.FORT_CASE : T.FORT_CASE2);

/** Über Arkade, Kammer und Kasematte geht die Mauer weiter bis zum Zinnenkranz ... */
const OVER_CASE: Seg[] = [
  { y0: CASE_H, y1: CASE_H + LINTEL, tex: T.FORT_TRIM },
  { y0: CASE_H + LINTEL, y1: 3, tex: T.FORT_WALL2 },
  { y0: 3, y1: FORT_H, tex: T.FORT_TOP },
];
/** ... und über Tor und Wachstube */
const OVER_HALL: Seg[] = [{ y0: HALL_H, y1: FORT_H, tex: T.FORT_TOP }];

const STURM_CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: FORT_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: fortBase },
      { y0: 1, y1: 2, tex: fortMid },
      { y0: 2, y1: 3, tex: fortHigh },
      { y0: 3, y1: FORT_H, tex: T.FORT_TOP },
    ],
  },
  Z: {
    solid: true,
    height: 1.5,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.FORT_WALL },
      { y0: 1, y1: 1.5, tex: T.FORT_TRIM },
    ],
  },
  _: { solid: true, height: 0.25, ceil: 0, segs: [{ y0: 0, y1: 0.25, tex: T.FORT_LOW }] },
  W: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.FORT_LOW }] },
  M: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.FORT_LOW }] },
  I: {
    solid: true,
    height: FORT_H,
    ceil: 0,
    rod: true,
    segs: [
      { y0: 0, y1: 1, tex: T.FORT_ROD },
      { y0: 1, y1: 2, tex: T.FORT_ROD2 },
      { y0: 2, y1: 3, tex: T.FORT_ROD2 },
      { y0: 3, y1: FORT_H, tex: T.FORT_ROD3 },
    ],
  },
  O: {
    solid: true,
    height: 2,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.FORT_STUMP },
      { y0: 1, y1: 2, tex: T.FORT_STUMP2 },
    ],
  },
  P: {
    solid: true,
    height: FORT_H,
    ceil: 0,
    segs: [{ y0: 0, y1: 1, tex: T.FORT_PILLAR }, { y0: 1, y1: CASE_H, tex: T.FORT_PILLAR_TOP }, ...OVER_CASE],
  },
  Q: {
    solid: true,
    height: HALL_H + LINTEL,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.FORT_PILLAR },
      { y0: 1, y1: 2, tex: T.FORT_PILLAR },
      { y0: 2, y1: HALL_H, tex: T.FORT_PILLAR_TOP },
      { y0: HALL_H, y1: HALL_H + LINTEL, tex: T.FORT_TRIM },
    ],
  },
  B: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.ALTAR }], topTex: T.ALTARTOP },
  '.': { solid: false, height: 0, ceil: 0, floorTex: courtFloor },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.FORT_RUNE },
  t: { solid: false, height: 0, ceil: 0, floorTex: slabFloor },
  g: { solid: false, height: 0, ceil: 0, floorTex: mudFloor },
  '~': { solid: false, height: 0, ceil: 0, floorTex: T.WATER, water: true },
  V: { solid: false, height: 0, ceil: 0, floorTex: T.WATER, water: true, riserTex: T.WATERFALL },
  y: { solid: false, height: 0, ceil: 0, floorTex: courtFloor, shade: 0.55 },
  ',': { solid: false, height: 0, ceil: CASE_H, floorTex: slabFloor, ceilTex: T.FORT_VAULT, lintel: OVER_CASE },
  a: { solid: false, height: 0, ceil: CASE_H, floorTex: caseFloor, ceilTex: T.FORT_VAULT, shade: -0.45, lintel: OVER_CASE },
  c: { solid: false, height: 0, ceil: CASE_H, floorTex: caseFloor, ceilTex: T.FORT_VAULT, shade: -0.7, lintel: OVER_CASE },
  k: { solid: false, height: 0, ceil: HALL_H, floorTex: caseFloor, ceilTex: T.FORT_VAULT },
  G: { solid: false, height: 0, ceil: HALL_H, floorTex: caseFloor, ceilTex: T.FORT_VAULT, lintel: OVER_HALL },
  K: { solid: false, height: 0, ceil: HALL_H, floorTex: T.STEP, ceilTex: T.FORT_VAULT, stair: [0, -1], lintel: OVER_HALL },
  '^': { solid: false, height: 0, ceil: 0, floorTex: T.STEP, stair: [0, -1] },
  n: { solid: false, height: 0, ceil: CASE_H, floorTex: T.STEP, ceilTex: T.FORT_VAULT, stair: [0, -1], shade: -0.45, lintel: OVER_CASE },
};

const STURMFESTE: ArenaDef = {
  id: 'sturmfeste',
  name: 'DIE STURMFESTE',
  where: 'IN DER STURMFESTE',
  unlockMinutes: 3,
  cells: STURM_CELLS,
  map: STURM_MAP,
  heights: STURM_HEIGHTS,
  lintelTex: T.FORT_TRIM,
  rimTex: T.LEDGE,
  bankTex: T.WATERRIM,
  capTex: T.FORT_CAP,
  glowReach: 2.2,
  storm: true,
  // in der Vorburg, vor der großen Lache: der Blick geht durch das Tor hinauf in den Burghof
  start: { x: 30, z: 47.5, yaw: -Math.PI / 2 },
  altar: { x: 30, z: 21 },
  tip: 'BLITZE TREFFEN NUR UNTER FREIEM HIMMEL - AUCH DIE BRUT',
  tipCol: [1, 0.92, 0.45],
  spawnPath: 40,
  mix: { skull: 1.2, leaper: 1.15 },
  musicKey: -2,
  boss: 'DER STURMFÜRST',
  bossKind: 'storm',
  bossTint: [1, 0.93, 0.6],
  falls: [{ x: 30, z: 10, y: 0.5 - WATER_DEPTH, dx: 0, dz: 1, w: 4 }],
  theme: {
    fog: [0.035, 0.042, 0.075],
    fogDensity: 0.028,
    ambient: [0.17, 0.178, 0.265],
    moonDir: [0.3, 0.84, 0.45],
    moonCol: [0.2, 0.22, 0.35],
    // Lachen und Becken werfen nur einen matten Schimmer
    glow: [0.04, 0.09, 0.13],
    // Gewitternacht: der Himmel ist zugezogen, der Mond nur ein fahler Fleck hinter den Wolken;
    // auroraA/B sind hier die Wolken – ihr Dunkel und ihr Rand, wo das Wetterleuchten sie fasst
    sky: {
      top: [0.012, 0.016, 0.04],
      horizon: [0.14, 0.17, 0.3],
      auroraA: [0.04, 0.047, 0.09],
      auroraB: [0.62, 0.6, 0.95],
      moon: [0.6, 0.64, 0.8],
      moonDark: [0.36, 0.4, 0.56],
      halo: [0.16, 0.2, 0.34],
      ridge: [0.012, 0.016, 0.034],
    },
    storm: { cover: 1, flash: 0, dir: 0 },
  },
  lights: (a) => {
    const L: LightDef[] = [];
    const W = a.w;
    const C = W / 2;
    /** Fackel samt Spiegelbild in der Osthälfte; die Höhe zählt ab dem Boden davor */
    const pair = (x: number, z: number, dx: number, dz: number, kind: 'o' | 'v', y = 0.82): void => {
      const g = a.baseAt(x + dx * 0.5, z + dz * 0.5);
      L.push(torch(x, z, dx, dz, kind, g + y));
      L.push(torch(W - x, z, -dx, dz, kind, g + y));
    };
    /** Sturmlaterne unter einer Decke, samt Spiegelbild */
    const lantern = (x: number, z: number, ceil: number): void => {
      const g = a.baseAt(x, z);
      for (const lx of [x, W - x]) {
        L.push({ x: lx, y: g + ceil - 0.7, z, radius: 6.2, col: [AMBER[0] * 0.95, AMBER[1] * 0.95, AMBER[2] * 0.95], sprite: 'lantern', sx: lx, sy: g + ceil - 14 / 32, sz: z, phase: lx + z });
      }
    };
    // Kristall über dem Altar
    L.push({ x: C, y: 2.5, z: 21, radius: 10, col: VIOLET, sprite: 'crystal', sx: C, sy: 1.72, sz: 21, phase: 0 });
    // der Sturz vom Regenbecken der Terrasse in den Hof
    L.push({ x: C, y: 1.3, z: 10.7, radius: 6.5, col: [AQUA[0] * 0.7, AQUA[1] * 0.7, AQUA[2] * 0.7], sprite: '', sx: C, sy: 0, sz: 10.7, phase: 1 });
    // Blitzableiter: ihre Wicklung glimmt, an der Spitze sitzt die Fangstange
    for (const r of a.rods) {
      L.push({ x: r.x, y: r.top - 1.4, z: r.z, radius: 5.5, col: [VOLT[0] * 0.55, VOLT[1] * 0.55, VOLT[2] * 0.55], sprite: 'rod', sx: r.x, sy: r.top, sz: r.z, phase: r.x * 1.7 + r.z });
    }
    // Seeterrasse: Elmsfeuer an Turm und Mauer, eine Laterne unter jeder Halle
    pair(1, 4.5, 1, 0, 'v');
    pair(8.5, 9, 0, -1, 'v');
    lantern(7.5, 3.5, HALL_H);
    // Burghof: Elmsfeuer an den Turmstümpfen und am Torhaus
    pair(24, 15, 1, 0, 'v', 1.0);
    pair(24, 27, 1, 0, 'v', 1.0);
    pair(25.5, 32, 0, -1, 'v', 1.0);
    // Arkaden: Laternen unter der Decke
    lantern(12, 11.5, CASE_H);
    lantern(12, 20.5, CASE_H);
    lantern(12, 30, CASE_H);
    // Kasematten: warme Fackeln an den Kreuzungen, in der Waffenkammer, am Lichthof
    pair(1, 16.5, 1, 0, 'o');
    pair(1, 25.5, 1, 0, 'o');
    pair(6.5, 12, 0, 1, 'o');
    pair(5, 20, 0, 1, 'o');
    pair(4.5, 28, 0, 1, 'o');
    pair(9, 16.5, -1, 0, 'o');
    pair(1, 33, 1, 0, 'o');
    // Vorburg: Elmsfeuer am Torhaus und an der Ringmauer, Laternen unter Schleppdach und in der Wachstube
    pair(26.5, 36, 0, 1, 'v', 1.0);
    pair(1, 40.5, 1, 0, 'v');
    pair(14.5, 50, 0, -1, 'v');
    pair(24.5, 50, 0, -1, 'v');
    lantern(9.5, 36.5, CASE_H);
    lantern(3.5, 46.5, HALL_H);
    return L;
  },
};

// ---------------------------------------------------------------- Arena 6: Die Frostwarte

/**
 * Eine verlassene Polarstation über einer Gruft im Eis. Vom Stationshof in der Mitte führen vier
 * zugefrorene Tore hinaus: nach Osten auf den gefrorenen See mit dem Wrack, nach Westen in die
 * Gletscherspalte, nach Norden aufs Funkfeld, nach Süden ins Depot. Dahinter liegen der
 * Kristalldom und die Gruft – und zuletzt schließen zwei Passagen den Ring.
 *
 * Die Tore sind Eissiegel (Ziffern = Reihenfolge): jeder Abschuss lädt das nächste, bis es bricht.
 *
 * Legende: `#` Gletscherwand (vor Gruft bzw. Station: Mauerwerk bzw. Containerwand), `X` Fels,
 * `H` Container, `K`/`Q` Kiste (halb/ganz), `W` Schneemauer, `I` Eissäule, `O` Eisblock, `M` Funkmast,
 * `P` Pfeiler, `S` Sarkophag, `B` Altar, `J` Torpfosten; `.` Schnee, `t` Trampelpfad, `:` Runenring,
 * `p` Schnee der Terrasse, `~` blankes Eis, `,` Höhlenboden, `i` Eis in der Höhle, `o` das Loch in
 * der Kuppel, `c` Gruft, `y` ihr Lichthof, `s` Stahlboden unter Dach, `q` Ladehof, `d` Deck des
 * Wracks, `^ < >` Treppen, `1`–`8` Tore.
 *
 * Kulisse: `T` die Warte (der Turm), `v`/`V` Pistenraupe (Fahrerhaus/Pritsche), `R` Fässer, `F` der
 * Erfrorene, `E` gefrorener Wasserfall, `G`/`Y` Frachtcontainer (blau/gelb), `n` Schneehügel als
 * Sockel, `U` der aufgebrochene Sarkophag, `e` Schneewehe auf der Terrasse. Wo die Höhen um eine
 * Viertelstufe ansteigen, liegt eine Wehe – man läuft einfach darüber.
 */
const ICE_H = 4;
/** Durchgang unter einem Eisbogen */
const SEAL_H = 2.5;
/** Kuppel des Kristalldoms */
const DOME_H = 3.5;
/** Gewölbe der Gruft */
const CRYPT_H = 3;
/** Hallen und Depot der Station */
const SHED_H = 2.5;
/** die Warte: so hoch ragt der Turm über den Ausguck */
const TOWER_H = 10;

const FROST_MAP = [
  '####################################################################################',
  '####################################################################################',
  '#########,,##EEE#,,###########ppppppppppeeeeeeepppeeeee#####cccccccccccccccccccc####',
  '#######,,,,,,,,,,,,,##########pTTpppp<<pppppppppppppQpe####cccccccKcccccccKcccccc###',
  '####,,,,,,,,,,,,,,,,,#########pTTpppp<<RppppKpppppepppe###ccccccScccccccccccSccccc##',
  '####,,,,,,,,,,,,,,,,,#########pppppppppppppppppppeMeppe###ccSccccccccccccccccccccc##',
  '###,,,,,,,,,,,P,,,,,,#########ppppppppppppppppppppeeepe###cccccccccccccccccccccccc##',
  '###,,,,,,,,,,,,,,,,,,,,,,#####ppppppppppppeppppppppeepe###ccccPcccPcccPcccPcccPccc##',
  '##,,,,,,P,,,,,,,,,,,P,,,,,####epppppepppppMepppWWppeeee###cccccccccccccccccccccccc##',
  '##,,,,,,,,,,,,,,,,,,,,,,,,####eppppeMeWpppepppppppeHHHe###cccccccccXyyyyyccccccScc##',
  '##,,,,,,,,,iiiiii,,,,,,,,,####eppppKepWppppppppppppHHHe###cccccccccyyyyyyccccccccc##',
  '##,,,I,,,,,iooooi,,,,,,I,,####epppppppWppppppeeppppHHHe###cccccccccyyyyyyccccccccc##',
  '###,,,,,,,iiooooii,,,,,,,#####eWWpppppppKKpppeMepppppRe###cccccccccyyyyyXccccccScc##',
  '###,,,,,,,,iooooi,I,,,,,,,####eppppppppppppppeepppppppe###cccccccccccccccccccccccc##',
  '###,,,,,,,,iiiiii,,,,,,,,,####epppppppppppppppppppppppe###ccccPcccPcccPcccPcccPccc##',
  '###,,,,,,,,,,,,,,,,,,,,,,,####epp^^^pppppppppppp^^^pppe###cccccccccccccccccccccccc##',
  '###,,,,P,,,,,,,,,,,,,P,,,,####ppp^^^pppppppppppp^^^pppp###cccccccccccccccccccccccc##',
  '###,,,,,,,,,,,,,,,,,,##,,,####..........ttt............#J#ccccccScccUcccccccSccccc##',
  '########,,,,,,,,,,,,###,,,##J#..........ttt...vv.......t7ccccccccccccccccccccccccc##',
  '#########,,,,,P,,,,#####,,,,7t.I........ttt...VV.......t7cccccccccccccccccccccccc###',
  '#########,,,,,,,,,,#####,,,,7t.......K..ttt...VV.....I.t7ccccccccccccccccccccccc####',
  '#########,,,,,,,,,######,,,,7t..........ttt............#J###########ccc#############',
  '##########,,,,##############J#..........ttt............############J666J############',
  '###########,,,##########################ttt#####################...#ttt#############',
  '##########J555J#########################ttt#####################.........###########',
  '###########...#########################J333J####################.........###########',
  '###########...##########################ttt####################...###.~~~..#########',
  '##n...F##.......##......######..........ttt.........##########.~~~...~~~~~~..#######',
  '##..............##......#####...........ttt...HHHHHHH########.....~~~I~~~~~~..######',
  '##.....##...I...........####..HHHHHHH...ttt...HsssssH.#######.......~~~~~~~~...#####',
  '##~~#..E####..#####...######..HHHHHHH...ttt..WHssQssH.########..XX..~~~~~~~....#####',
  '##~~#..E####..#####...######............ttt..WHsssssH.########..X...~~~~~OO....#####',
  '##~~#.........#####..#######........WW..ttt...HsssssH.########....~~~~~~~~O~~~~.####',
  '##~~#.........###.....######...HH..n....ttt..M........#######.~~~~~~~~~~~~~~~~~~.###',
  '##~~####..#####..K.....#####..I.......::::::...K....R.###.....~~~~~~~~~~~~~~~~~~.###',
  '##~~####..####.........###J#..........:tttt:........R.#J#....~~~~~~~~~~~~~~~~~~~####',
  '##~~~~....####...I.......t2ttttttttttt:tBBt:ttttttttttt1ttt..~~~~~~~~~~~~~~~~~~.####',
  '##~~~~....####...........t2ttttttttttt:tBBt:ttttttttttt1ttt..~~~~~~~~~~~~~~~~~~.####',
  '##~~####..####...........t2ttttttttttt:tttt:ttttttttttt1ttt..~~~~~I~~~O~~~~~~~~.####',
  '##~~####.......I.......###J#..........::::::..........#J#....~~~~~~~~~~~~~~~~~~~.###',
  '##~~####...............#####..Qn.K......ttt....~~~~~..###....~~~~~~~~~~~~~~~~~~~...#',
  '##~~####..E######..#########......KK....ttt...~~~~~~~.###..~~~~~~~~~~~~~~~~~~~~~..##',
  '##~~####..E######..#########......KQ....ttt...~~~~~~~.###...~~~~~~~~~~~~~~~~~~O~.###',
  '##~~##........###..#########..n.........ttt....~~~~~..###....~O~~~~~~~~~~~~~~OO~.###',
  '##~~##...........~~~~#######...K....W...ttt.WWW.......##....~~O~~~~~~~~~~~~~~~~~~.##',
  '##~~~....II......~~~~~~.####........W...ttt........I..##....~~~~~~~~~~~~~~~~~~~~~.##',
  '##~~~............~~~~~~.#####...........ttt..........###....~~~~~~~~~~~~~~~~~~~~~###',
  '##~~##..K.....#######...######..........ttt.........########I~~~~~~~~~~~~~~~~~~~.###',
  '##~~##........#######...################ttt#################.~~~ddddddddddd~~~~.####',
  '##~~#####..###E######...###############J444J################.~ddRdddddKddddddd~.####',
  '##~~#####..###E######...################sss###############..>>dddHHHHdddMdddddd~.###',
  '##~~#####......######..#####ssssssssssssssssssssssssss####.~>>dddHHHHdddddddRdd~.###',
  '##~~#####......######..#####sssssssssHHsssssGGssssssss####..~~ddddddddddddKddd~~.###',
  '##~~#########..######...####ssGGGGGsssssssssssssYYYYss#####..~~~ddddddddddd~~~~.####',
  '##~~###..........####...####ssGGGGGsssssssssssssYYYYss#######.~~~~~~~~^^~~~~~~~.####',
  '##~~###.........Q.###...##J#sssssssssqqqqqqqqqssssssss#######.~~~~~~~~^^~~~~~~~I####',
  '##~~###..X................8ssQsssssssqqqqqqqqqKsssssss#J#...#.~~~~~~~~~~~~~~~~~~####',
  '##~~~.........I...........8sssYYYYYsRqqKqqqqqqssGGGGsss8......~~~~~~~~~~~~~~~~~.####',
  '##~~~.....................8sssYYYYYssqqqqMqqqqssGGGGsss8.......~~~~~~~~~~~~~~~~#####',
  '##..###..........####...##J#sssssssssqqqqqqKKqssGGGGsss8.......~~~~~~~~~~~O~~.######',
  '##..#######..########...####ssssssssKqqqQqqqqqRRssssQs#J#...##.~~~...~~~~~~...######',
  '##..#######..########...####ssHHHHHssqRqqqqqqqssssssss########.~~O...~~~~~~..#######',
  '##....~~~~~~~~~~~~~~....####sRHHHHHsssssssssssssHHHHss########.~~....~~~I~...#######',
  '##....~~~~~~~~~~~~~~....####ssHHHHHsssssssssssssHHHHss#########..###......##########',
  '##....~~~~~~~~~~~~~~....####sssssssssGGGYYYHHHssssssss###############....###########',
  '############################ssssssssssssssssssssssssss################..############',
  '####################################################################################',
  '####################################################################################',
];

const FROST_HEIGHTS = [
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000008888888844444444444444444440000000000000000000000000000',
  '000000000000000000000000000008888888844455555554445555540000000000000000000000000000',
  '000000000000000000000000000008888888864444444444444444540000000000000000000000000000',
  '000000000000000000000000000008888888864444444444445444540000000000000000000000000000',
  '000000000000000000000000000008888888844444444444454544540000000000000000000000000000',
  '000000000000000000000000000008888888844444444444445554540000000000000000000000000000',
  '000000000000000000000000000004444444444444544444444554540000000000000000000000000000',
  '000000000000000000000000000004544444544444454444444555540000000000000000000000000000',
  '000000000000000000000000000004544445454444544444445444540000000000000000000000000000',
  '000000000000000000000000000004544444544444444444444444540000000000000000000000000000',
  '000000000000000000000000000004544444444444444554444444540000000000000000000000000000',
  '000000000000000000000000000004544444444444444545444444540000000000000000000000000000',
  '000000000000000000000000000004544444444444444554444444540000000000000000000000000000',
  '000000000000000000000000000004544444444444444444444444540000000000000000000000000000',
  '000000000000000000000000000004544222444444444444222444540000000000000000000000000000',
  '000000000000000000000000000004444000444444444444000444440000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000011111111000001111111111100000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000011000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000010000000100000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000100000000000',
  '000000000001010000000000000000000000000000000000000000000000000100000100011000000000',
  '000010000110001100111000000000111111111000001111000000000000001000001000000100000000',
  '000000111000000100100001000001111111100000000100000000000000010111000000000001000000',
  '001010100111001111100011000011000000010000000100000001000000010111000000000000100000',
  '000000000000110000010100000011000000010000000000000001000000001100100000000000100000',
  '000000000000110000010100000010000001100000000000000001000000001101000000000000100000',
  '000000011111000000011000000010000000000000000000000001000000001010000000000000010000',
  '000000010011100000100100000010000000000000000010000011000000010000000000000000001000',
  '000000001100000000000010000010000000000000000100000001000111100000000000000000001000',
  '000000001100000000000010000000000000000000000000000000000000000000000000000000000000',
  '000000110100001000000001000000000000000000000000000000000000000000000000000000010000',
  '000000110100001000100000000000000000000000000000000000000000000000000000000000010000',
  '000000001100000001110000000000000000000000000000000000000000000000000000000000010000',
  '000000000000000011110000000000000000000000000000000000000000000000000000000000001000',
  '000000000011111111111000000010000000000000000000000011000100000000000000000000000000',
  '000000000100000001100000000010000000000000000000000001000100000000000000000000000100',
  '000000001100000001100000000010000000000000000000000001000100000000000000000000001000',
  '000000010011110001100000000010000011000000000000000001000100000000000000000000001000',
  '000000000001111110000000000010000011000000000001000001001000000000000000000000000100',
  '000000000001100000000001000010000000000000000011000001001000000000000000000000000100',
  '000000000000000000000001000000000000000000000000000010001000000000000000000000000000',
  '000000000000000000000101000000000011111000000000001100000000000000000000000000001000',
  '000000111001100000000101000000000000000000000000000000000000100044444444444000010000',
  '000000000110000000000101000000000000000000000000000000000000004444444444444444010000',
  '000000000110000000000101000000000000000000000000000000000010024444444444444444401000',
  '000000000101111000000110000000000000000000000000000000000010024444444444444444401000',
  '000000000111100000000110000000000000000000000000000000000010004444444444444444001000',
  '000000000000000000000011000000000000000000000000000000000001100044444444444000010000',
  '000000000011000110000011000000000000000000000000000000000000010000000022000000010000',
  '000000000100000001000011000000000000000000000000000000000000010000000000000000000000',
  '000000001010000000111000100000000000000000000000000000000111010000000000000000000000',
  '000001000100000000000000000000000000000000000000000000000000100000000000000000010000',
  '000000000000000001111000100000000000000000000000000000000000000000000000000000000000',
  '001100011110011110000101000000000000000000000000000000000000110000000000000000000000',
  '001000000001100000000101000000000000000000000000000000000000001000000000000100000000',
  '000000000001100000000101000000000000000000000000000000000000001000000000000000000000',
  '001000000000000000001001000000000000000000000000000000000000001001110000000000000000',
  '001000000000000000000001000000000000000000000000000000000000000110001000010000000000',
  '001111000000000000001111000000000000000000000000000000000000000000000110100000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000011000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
];

const frostAt = (x: number, z: number): string => FROST_MAP[z]?.[x] ?? '#';
/** Was liegt vor dieser Mauer? 1 = Gruft, 2 = Station, 0 = Gletscher */
const frostSide = (x: number, z: number): number => {
  let k = 0;
  for (const [dx, dz] of DIRS) {
    const c = frostAt(x + dx, z + dz);
    if (c === 'c' || c === 'y') return 1;
    if (c === 's' || c === 'q') k = 2;
  }
  return k;
};
const frostLow = (x: number, z: number): number => {
  const k = frostSide(x, z);
  const r = h2(x * 3 + 1, z * 5 + 2);
  if (k === 1) return r < 0.2 ? T.CRYPT_RUNE : r < 0.33 ? T.CRYPT_RELIEF : T.CRYPT_ICE;
  if (k === 2) return r < 0.14 ? T.STATION_DOOR : r < 0.25 ? T.STATION_VENT : r < 0.38 ? T.STATION_NUM : T.STATION;
  // im Westen – in Spalte und Dom – hat der Gletscher mehr verschluckt als anderswo: dort friert die Brut im Eis
  const brood = x < 27 ? 0.085 : 0.03;
  if (r < brood) return h2(x + 9, z + 4) < 0.5 ? T.ICE_BROOD : T.ICE_BROOD2;
  return r < brood + 0.09 ? T.ICE_VEIN : r < 0.5 ? T.ICE_WALL : r < 0.62 ? T.ICE_STRATA : T.ICE_WALL2;
};
const frostMid = (x: number, z: number): number => {
  const k = frostSide(x, z);
  const r = h2(x * 7 + 3, z * 3 + 5);
  if (k === 1) return r < 0.12 ? T.CRYPT_RUNE : T.CRYPT_ICE;
  if (k === 2) return r < 0.3 ? T.STATION_WIN : r < 0.46 ? T.STATION_DARK : T.STATION;
  return r < 0.13 ? T.ICE_VEIN : r < 0.45 ? T.ICE_WALL2 : r < 0.6 ? T.ICE_STRATA : T.ICE_WALL;
};
const frostHigh = (x: number, z: number): number => {
  const k = frostSide(x, z);
  if (k === 1) return T.CRYPT_ICE;
  if (k === 2) return T.STATION;
  const r = h2(x * 5 + 9, z * 11 + 1);
  return r < 0.07 ? T.ICE_VEIN : r < 0.45 ? T.ICE_WALL : r < 0.62 ? T.ICE_STRATA : T.ICE_WALL2;
};
/** die Krone des Gletschers: hier und da hängen lange Zapfen herab */
const frostTop = (x: number, z: number): number => (frostSide(x, z) === 0 && h2(x * 13 + 5, z * 7 + 3) < 0.3 ? T.ICE_TOP2 : T.ICE_TOP);
const boxLow = (x: number, z: number): number => {
  const r = h2(x * 3 + 7, z * 5 + 1);
  return r < 0.2 ? T.STATION_DOOR : r < 0.31 ? T.STATION_VENT : r < 0.45 ? T.STATION_NUM : T.STATION;
};
const boxMid = (x: number, z: number): number => {
  const r = h2(x * 7 + 1, z * 3 + 9);
  return r < 0.36 ? T.STATION_WIN : r < 0.5 ? T.STATION_DARK : T.STATION;
};
/** Frachtcontainer im Depot: blau oder gelb, mit Kennung, hier und da eine Tür */
const cargo = (plain: number, mark: number, door: number, top: number): CellType => ({
  solid: true,
  height: 3,
  ceil: 0,
  segs: [
    {
      y0: 0,
      y1: 1,
      tex: (x, z) => {
        const r = h2(x * 3 + 7, z * 5 + 1);
        return r < 0.24 ? door : r < 0.56 ? mark : plain;
      },
    },
    { y0: 1, y1: 2, tex: (x, z) => (h2(x * 7 + 1, z * 3 + 9) < 0.4 ? mark : plain) },
    { y0: 2, y1: 3, tex: top },
  ],
});
const snowFloor = (x: number, z: number): number => {
  const r = h2(x + 5, z + 13);
  // Windgangeln und – selten – die Spuren von etwas, das hier entlanglief
  return r < 0.5 ? T.SNOW : r < 0.73 ? T.SNOW2 : r < 0.84 ? T.SNOW3 : r < 0.965 ? T.SNOW4 : T.SNOW5;
};
/** Trampelpfad: in der Mitte der drei Zellen breiten Wege liegen die Kufenspuren der Schlitten */
const pathFloor = (x: number, z: number): number => {
  const t = (dx: number, dz: number): boolean => frostAt(x + dx, z + dz) === 't';
  if (!t(1, 0) || !t(-1, 0) || !t(0, 1) || !t(0, -1)) return T.SNOW_PATH;
  if (!t(2, 0) && !t(-2, 0)) return T.TRACK_NS;
  if (!t(0, 2) && !t(0, -2)) return T.TRACK_EW;
  return T.SNOW_PATH;
};
const iceFloor = (x: number, z: number): number => {
  const r = h2(x + 11, z + 7);
  // Luftblasen im Eis – und draußen auf dem See, selten, etwas Dunkles darunter
  return r < 0.4 ? T.ICE : r < 0.7 ? T.ICE2 : r < 0.86 ? T.ICE3 : r < 0.965 || frostAt(x, z) !== '~' ? T.ICE4 : T.ICE5;
};
const caveFloor = (x: number, z: number): number => (h2(x + 2, z + 19) < 0.6 ? T.FROST_FLOOR : T.FROST_FLOOR2);
const cryptFloor = (x: number, z: number): number => (h2(x + 23, z + 3) < 0.66 ? T.CRYPT_FLOOR : T.CRYPT_FLOOR2);
/** Stahlboden: hier und da gelbe Markierungen und eine Luke */
const deckFloor = (x: number, z: number): number => {
  const r = h2(x + 31, z + 17);
  return r < 0.045 ? T.DECK3 : r < 0.16 ? T.DECK2 : T.DECK;
};
/** Seiten der Pistenraupe: längs die Ketten, vorn und hinten Kühler bzw. Heck */
const catSide = (_x: number, _z: number, dx: number): number => (dx !== 0 ? T.CAT_TRACK : T.CAT_FRONT);

/** Über dem Eisbogen eines Tors: in der Mitte sitzt die Rune des Siegels */
const sealArch = (x: number, z: number): number => {
  const c = frostAt(x, z);
  const mid = (frostAt(x - 1, z) === c && frostAt(x + 1, z) === c) || (frostAt(x, z - 1) === c && frostAt(x, z + 1) === c);
  return mid ? T.ICE_ARCH : T.ICE_TOP;
};
const OVER_SEAL: Seg[] = [
  { y0: SEAL_H, y1: 3, tex: T.ICE_WALL2 },
  { y0: 3, y1: ICE_H, tex: sealArch },
];
/** Rand des Lochs in der Kuppel, Mauerkrone über der Gruft, Dachkante der Station */
const OVER_DOME: Seg[] = [{ y0: DOME_H, y1: ICE_H, tex: T.ICE_TOP }];
const OVER_CRYPT: Seg[] = [{ y0: CRYPT_H, y1: ICE_H, tex: T.ICE_TOP }];
const OVER_SHED: Seg[] = [{ y0: SHED_H, y1: 3, tex: T.STATION_TOP }];

const sealCell = (n: number): CellType => ({ solid: false, height: 0, ceil: SEAL_H, gate: true, seal: n, floorTex: T.ICE_SILL, ceilTex: T.ICE_SILL, lintel: OVER_SEAL });

const FROST_CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: ICE_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: frostLow },
      { y0: 1, y1: 2, tex: frostMid },
      { y0: 2, y1: 3, tex: frostHigh },
      { y0: 3, y1: ICE_H, tex: frostTop },
    ],
  },
  X: {
    solid: true,
    height: ICE_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.ROCK },
      { y0: 1, y1: 2, tex: T.ROCK2 },
      { y0: 2, y1: 3, tex: T.ROCK },
      { y0: 3, y1: ICE_H, tex: T.ROCK_TOP },
    ],
  },
  H: {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: boxLow },
      { y0: 1, y1: 2, tex: boxMid },
      { y0: 2, y1: 3, tex: T.STATION_TOP },
    ],
  },
  M: {
    solid: true,
    height: ICE_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.MAST },
      { y0: 1, y1: 2, tex: T.MAST },
      { y0: 2, y1: 3, tex: T.MAST },
      { y0: 3, y1: ICE_H, tex: T.MAST_TOP },
    ],
  },
  P: {
    solid: true,
    height: ICE_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.ICE_PILLAR },
      { y0: 1, y1: 2, tex: T.ICE_PILLAR },
      { y0: 2, y1: 3, tex: T.ICE_PILLAR_TOP },
      { y0: 3, y1: ICE_H, tex: T.ICE_TOP },
    ],
  },
  J: {
    solid: true,
    height: ICE_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.ICE_JAMB },
      { y0: 1, y1: 2, tex: T.ICE_JAMB },
      { y0: 2, y1: 3, tex: T.ICE_PILLAR_TOP },
      { y0: 3, y1: ICE_H, tex: T.ICE_TOP },
    ],
  },
  I: {
    solid: true,
    height: 2,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.ICE_PILLAR },
      { y0: 1, y1: 2, tex: T.ICE_PILLAR_TOP },
    ],
    topTex: T.SNOW,
  },
  O: {
    solid: true,
    height: 1.5,
    ceil: 0,
    segs: [
      { y0: 0, y1: 0.5, tex: T.ICE_WALL2 },
      { y0: 0.5, y1: 1.5, tex: T.ICE_BLOCK },
    ],
    topTex: T.SNOW2,
  },
  K: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.CRATE }], topTex: T.CRATE_TOP },
  Q: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.CRATE }], topTex: T.CRATE_TOP },
  W: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.SNOW_LOW }], topTex: T.SNOW_CAP },
  S: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.FROZEN_SARC }], topTex: T.FROZEN_SARCTOP },
  B: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.ALTAR }], topTex: T.ALTARTOP },
  // ---- Kulisse
  // die Warte: ein rot-weiß geringelter Turm auf dem Ausguck, oben das Lampenhaus; die Tür zeigt zur Treppe
  T: {
    solid: true,
    height: TOWER_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: (_x, z, dx) => (dx === -1 && z === 4 ? T.TOWER_DOOR : T.TOWER) },
      { y0: 1, y1: 2, tex: T.TOWER_RED },
      { y0: 2, y1: 3, tex: T.TOWER },
      { y0: 3, y1: 4, tex: (x, z, dx) => ((x + z + (dx !== 0 ? 1 : 0)) & 1 ? T.TOWER_WIN : T.TOWER) },
      { y0: 4, y1: 5, tex: T.TOWER_RED },
      { y0: 5, y1: 6, tex: T.TOWER },
      { y0: 6, y1: 7, tex: (x, z, dx) => ((x + z + (dx !== 0 ? 0 : 1)) & 1 ? T.TOWER_WIN : T.TOWER) },
      { y0: 7, y1: 8, tex: T.TOWER_RED },
      { y0: 8, y1: 9, tex: T.TOWER_LAMP },
      { y0: 9, y1: TOWER_H, tex: T.TOWER_CAP },
    ],
  },
  // die eingeschneite Pistenraupe: `v` ihr Fahrerhaus, `V` die Pritsche dahinter
  v: {
    solid: true,
    height: 2,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: catSide },
      { y0: 1, y1: 2, tex: T.CAT_CAB },
    ],
    topTex: T.SNOW_CAP,
  },
  V: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: catSide }], topTex: T.SNOW_CAP },
  R: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.BARREL }], topTex: T.BARREL_TOP },
  // der Erfrorene: ein Block aus Eis, von Süden sieht man, wer darin steckt
  F: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: (_x, _z, _dx, dz) => (dz === -1 ? T.FROZEN_MAN : T.ICE_BLOCK) }], topTex: T.SNOW2 },
  // gefrorener Wasserfall
  E: {
    solid: true,
    height: ICE_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.ICE_FALL },
      { y0: 1, y1: 2, tex: T.ICE_FALL },
      { y0: 2, y1: 3, tex: T.ICE_FALL },
      { y0: 3, y1: ICE_H, tex: T.ICE_FALL_TOP },
    ],
  },
  G: cargo(T.BOX_B0, T.BOX_B, T.BOX_B_DOOR, T.BOX_B_TOP),
  Y: cargo(T.BOX_Y0, T.BOX_Y, T.BOX_Y_DOOR, T.BOX_Y_TOP),
  // Schneehügel als Sockel: darauf stehen Zelt, Schlitten und Schneemann
  n: { solid: true, height: 0.25, ceil: 0, segs: [{ y0: 0, y1: 0.25, tex: T.SNOW_CAP }], topTex: T.SNOW_CAP },
  // der aufgebrochene Sarkophag
  U: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.FROZEN_SARC }], topTex: T.SARC_OPEN },
  '.': { solid: false, height: 0, ceil: 0, floorTex: snowFloor, riserTex: T.SNOW_BANK },
  p: { solid: false, height: 0, ceil: 0, floorTex: snowFloor },
  // Schneewehe auf der Terrasse
  e: { solid: false, height: 0, ceil: 0, floorTex: snowFloor, riserTex: T.SNOW_BANK },
  t: { solid: false, height: 0, ceil: 0, floorTex: pathFloor },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.ICE_RUNE },
  '~': { solid: false, height: 0, ceil: 0, floorTex: iceFloor, ice: true },
  ',': { solid: false, height: 0, ceil: DOME_H, floorTex: caveFloor, ceilTex: T.ICE_CEIL, lintel: OVER_DOME },
  i: { solid: false, height: 0, ceil: DOME_H, floorTex: iceFloor, ceilTex: T.ICE_CEIL, ice: true, lintel: OVER_DOME },
  o: { solid: false, height: 0, ceil: 0, floorTex: iceFloor, ice: true },
  c: { solid: false, height: 0, ceil: CRYPT_H, floorTex: cryptFloor, ceilTex: T.CRYPT_VAULT, shade: -0.15, lintel: OVER_CRYPT },
  y: { solid: false, height: 0, ceil: 0, floorTex: snowFloor },
  s: { solid: false, height: 0, ceil: SHED_H, floorTex: deckFloor, ceilTex: T.STATION_ROOF, lintel: OVER_SHED },
  q: { solid: false, height: 0, ceil: 0, floorTex: T.SNOW_PATH },
  d: { solid: false, height: 0, ceil: 0, floorTex: deckFloor, riserTex: T.STATION },
  '^': { solid: false, height: 0, ceil: 0, floorTex: T.ICE_STEP, stair: [0, -1] },
  '<': { solid: false, height: 0, ceil: 0, floorTex: T.ICE_STEP, stair: [-1, 0] },
  '>': { solid: false, height: 0, ceil: 0, floorTex: T.ICE_STEP, stair: [1, 0] },
  '1': sealCell(1),
  '2': sealCell(2),
  '3': sealCell(3),
  '4': sealCell(4),
  '5': sealCell(5),
  '6': sealCell(6),
  '7': sealCell(7),
  '8': sealCell(8),
};

/** Das Leuchten im Eis: gefrorenes Polarlicht */
const RIME: RGB = [0.42, 0.9, 1.0];
/** Warnlichter der Funkmasten */
const BEACON: RGB = [1.0, 0.2, 0.16];

const FROSTWARTE: ArenaDef = {
  id: 'frostwarte',
  name: 'DIE FROSTWARTE',
  where: 'IN DER FROSTWARTE',
  unlockMinutes: 3,
  cells: FROST_CELLS,
  map: FROST_MAP,
  heights: FROST_HEIGHTS,
  lintelTex: T.ICE_TOP,
  rimTex: T.ICE_LEDGE,
  capTex: T.SNOW_CAP,
  snow: true,
  lightReach: 19,
  seals: [
    { name: 'DER GEFRORENE SEE', hint: 'IM OSTEN - BLANKES EIS UND EIN WRACK', kills: 14 },
    { name: 'DIE GLETSCHERSPALTE', hint: 'IM WESTEN - ENGE SCHLUCHTEN IM EIS', kills: 30 },
    { name: 'DAS FUNKFELD', hint: 'IM NORDEN - MASTEN AUF DER TERRASSE', kills: 45 },
    { name: 'DAS DEPOT', hint: 'IM SÜDEN - LAGERGÄNGE UM DEN LADEHOF', kills: 55 },
    { name: 'DER KRISTALLDOM', hint: 'HINTER DER SPALTE - EINE HÖHLE IM GLETSCHER', kills: 65 },
    { name: 'DIE GRUFT IM EIS', hint: 'HINTER DEM SEE - WAS DIE STATION AUSGRUB', kills: 75 },
    { name: 'DIE NORDPASSAGE', hint: 'DOM, FUNKFELD UND GRUFT SIND VERBUNDEN', kills: 85 },
    { name: 'DIE SÜDPASSAGE', hint: 'SPALTE, DEPOT UND SEE SIND VERBUNDEN', kills: 95 },
  ],
  // im Stationshof, südlich des Altars: der Blick geht über den Runenring zum Nordtor
  start: { x: 41.5, z: 44.5, yaw: -Math.PI / 2 },
  altar: { x: 41, z: 37 },
  tip: 'ABSCHÜSSE SPRENGEN DIE EISSIEGEL - AUF BLANKEM EIS RUTSCHT ALLES',
  tipCol: [0.6, 0.94, 1],
  spawnPath: 40,
  mix: { skull: 1.2, leaper: 1.2, wraith: 1.15 },
  musicKey: 3,
  boss: 'DER FROSTFÜRST',
  bossKind: 'frost',
  bossTint: [0.7, 0.92, 1],
  gateCol: RIME,
  theme: {
    fog: [0.06, 0.09, 0.15],
    fogDensity: 0.03,
    ambient: [0.215, 0.243, 0.33],
    moonDir: [-0.34, 0.8, 0.5],
    moonCol: [0.31, 0.385, 0.52],
    glow: [0, 0, 0],
    // Polarnacht: tiefblauer Zenit, am Horizont ein Rest Dämmerung, darüber das Südlicht in Grün und Violett
    sky: {
      top: [0.012, 0.03, 0.09],
      horizon: [0.16, 0.3, 0.4],
      auroraA: [0.22, 1.0, 0.62],
      auroraB: [0.66, 0.42, 1.0],
      moon: [0.94, 0.97, 1.0],
      moonDark: [0.62, 0.72, 0.88],
      halo: [0.3, 0.46, 0.62],
      // am Horizont steht das Transantarktische Gebirge: `ridge` ist sein Schnee im Mondlicht
      ridge: [0.42, 0.55, 0.72],
      peaks: 1,
    },
  },
  lights: (a) => {
    const L: LightDef[] = [];
    /** Fackel an einer Wand; die Höhe zählt ab dem Boden davor */
    const tc = (x: number, z: number, dx: number, dz: number, kind: 'm' | 'c' | 'o', y = 0.82): void => {
      L.push(torch(x, z, dx, dz, kind, a.baseAt(x + dx * 0.5, z + dz * 0.5) + y));
    };
    /** Eiskristalle, die aus dem Boden wachsen und von innen leuchten */
    const shard = (x: number, z: number, k = 1): void => {
      const g = a.baseAt(x, z);
      L.push({ x, y: g + 0.9, z, radius: 5.6, col: [RIME[0] * k * 0.8, RIME[1] * k * 0.8, RIME[2] * k * 0.8], sprite: 'shard', sx: x, sy: g, sz: z, phase: x * 2.3 + z });
    };
    /** Arbeitslampe unter einem Stationsdach – manche hat einen Wackelkontakt */
    const lantern = (x: number, z: number, broken = false): void => {
      const g = a.baseAt(x, z);
      L.push({ x, y: g + SHED_H - 0.7, z, radius: 6.4, col: [AMBER[0] * 0.95, AMBER[1] * 0.95, AMBER[2] * 0.95], sprite: 'lantern', sx: x, sy: g + SHED_H - 14 / 32, sz: z, phase: x + z, mode: broken ? 'broken' : undefined });
    };
    /** Warnlicht an der Spitze eines Funkmasts (die Lampe selbst sitzt in seiner Textur): schwillt träge an und ab */
    const beacon = (x: number, z: number): void => {
      const g = a.baseAt(x, z);
      L.push({ x: x + 0.5, y: g + 3.7, z: z + 0.5, radius: 7.5, col: BEACON, sprite: '', sx: x, sy: 0, sz: z, phase: x * 1.3 + z, mode: 'blink' });
    };
    /** unsichtbare Lichtquelle: der Schein aus Bullaugen bzw. durch das Loch in der Kuppel */
    const shine = (x: number, y: number, z: number, radius: number, col: RGB, k: number, mode?: LightDef['mode']): void => {
      L.push({ x, y, z, radius, col: [col[0] * k, col[1] * k, col[2] * k], sprite: '', sx: x, sy: 0, sz: z, phase: x + z, mode });
    };

    // ---- Stationshof: Kristall über dem Altar, Signalfackeln der Station an den Toren, ihre Lampen
    L.push({ x: 41, y: 2.5, z: 37, radius: 10, col: [0.36, 0.82, 1.0], sprite: 'crystal', sx: 41, sy: 1.72, sz: 37, phase: 0 });
    tc(28, 33.5, 1, 0, 'o');
    tc(28, 41.5, 1, 0, 'o');
    tc(54, 33.5, -1, 0, 'o');
    tc(54, 41.5, -1, 0, 'o');
    tc(37.5, 27, 0, 1, 'o');
    tc(44.5, 27, 0, 1, 'o');
    tc(37.5, 48, 0, -1, 'o');
    tc(44.5, 48, 0, -1, 'o');
    lantern(49.5, 31.5);
    shine(33.5, 0.9, 31.4, 4.6, AMBER, 0.7);
    beacon(45, 33);
    shard(32.5, 45.5);
    shard(51.5, 34.5);
    shard(30.5, 37.9, 0.8);
    // im Zelt am Westrand brennt noch Licht, und vom Mast hängen die Lichterketten
    shine(30.5, 0.8, 43.5, 3.6, AMBER, 0.75, 'steady');
    shine(44.5, 2.6, 33.2, 6.5, AMBER, 0.5, 'steady');

    // ---- der gefrorene See: Kristalle am Ufer, Fackeln am Deckshaus des Wracks
    shard(63.5, 29.5);
    shard(69.5, 25.5);
    shard(77.5, 34.5);
    shard(81.5, 44.5);
    shard(58.5, 44.5);
    shard(70.5, 63.5);
    shard(62.5, 58.5, 0.8);
    tc(66.5, 52, 0, 1, 'o');
    tc(67.5, 50, 0, -1, 'o');
    beacon(72, 50);

    // ---- Gletscherspalte: Kristalle in den Kammern, kalte Fackeln in den Gängen
    shard(4.5, 28.5);
    // die Laterne des Erfrorenen im letzten Lager
    shine(6.5, 0.7, 28.4, 4.2, AMBER, 0.85, 'steady');
    tc(18, 28.5, 1, 0, 'c');
    shard(20.5, 30.6);
    shard(9.5, 33.5);
    tc(14, 36.5, 1, 0, 'c');
    tc(2, 40.5, 1, 0, 'c');
    shard(12.5, 40.5);
    tc(8, 42, 1, 0, 'c');
    shard(13.5, 46.5);
    shard(22.5, 48.5);
    tc(9, 50, 1, 0, 'c');
    tc(2, 52.5, 1, 0, 'c');
    shard(11.5, 54.5);
    shard(20.5, 57.5);
    shard(2.5, 60.5);
    shard(4.5, 63.5);
    shard(21.5, 63.5);

    // ---- Kristalldom: durch das Loch in der Kuppel fällt das Polarlicht, ringsum wachsen Kristalle
    shine(14, 2.7, 12.5, 9.5, [0.5, 0.9, 0.8], 0.75);
    shard(5.5, 9.5, 1.15);
    shard(22.5, 9.5, 1.15);
    shard(5.5, 15.5, 1.15);
    shard(22.5, 15.5, 1.15);
    shard(11.5, 4.5, 1.15);
    shard(17.5, 4.5, 1.15);
    shard(11.5, 19.5, 1.15);
    shard(17.5, 19.5, 1.15);
    tc(26.5, 19, 0, 1, 'c');
    tc(12.5, 22, 0, 1, 'c');

    // ---- Funkfeld: Warnlichter auf den Masten, der Schein der Funkbude, Kristalle am Hang
    beacon(36, 9);
    beacon(42, 8);
    beacon(50, 5);
    beacon(46, 12);
    shine(50.4, 1.9, 10.5, 4.8, AMBER, 0.8);
    shard(33.5, 20.5);
    shard(51.5, 21.5);
    shard(36.5, 13.5);
    shard(47.5, 3.5);
    shard(31.5, 9.5, 0.85);
    // das Lampenhaus der Warte
    shine(32, 2 + TOWER_H - 1.5, 4, 12, [1.0, 0.86, 0.55], 0.9, 'steady');
    tc(30, 19.5, 1, 0, 'c');
    tc(55, 21.5, -1, 0, 'c');

    // ---- Gruft im Eis: Neonfackeln an Pfeilern und Wänden – hier brennt noch, was die Station fand
    tc(62.5, 8, 0, 1, 'm');
    tc(70.5, 8, 0, 1, 'c');
    tc(78.5, 8, 0, 1, 'm');
    tc(62.5, 14, 0, -1, 'c');
    tc(66.5, 14, 0, -1, 'm');
    tc(74.5, 14, 0, -1, 'c');
    tc(64.5, 2, 0, 1, 'm');
    tc(75.5, 2, 0, 1, 'm');
    // zwei Strahler der Grabung beleuchten, was sie in der Nordwand fand – einer flackert
    shine(68.3, 1.5, 3.7, 6, [0.8, 0.9, 1.0], 0.85, 'steady');
    shine(71.7, 1.5, 3.7, 6, [0.8, 0.9, 1.0], 0.85, 'broken');
    tc(63.5, 21, 0, -1, 'c');
    tc(75.5, 21, 0, -1, 'm');
    tc(58, 11.5, 1, 0, 'm');
    tc(82, 10.5, -1, 0, 'c');

    // ---- Depot: Arbeitslampen in den Gängen, das Warnlicht über dem Ladehof
    lantern(41.5, 51.6);
    lantern(36, 53.5);
    lantern(46.5, 53.5);
    lantern(29, 56.5);
    lantern(52.8, 55.8);
    lantern(29, 60);
    lantern(52.8, 61, true);
    lantern(36, 62.5);
    lantern(46.5, 62.5);
    lantern(33, 65.5);
    lantern(49, 65.5);
    beacon(41, 58);
    shine(41.5, 2.6, 58.5, 7, AMBER, 0.55, 'steady');
    return L;
  },
  stacked: true,
  readable: true,
  // das Leuchtfeuer der Warte kreist über dem Funkfeld
  beacon: { x: 32, y: 2 + TOWER_H - 1.5, z: 4, speed: 0.075, reach: 30, col: [1.0, 0.86, 0.55] },
  // Pinguine: am Tümpel im Hof, zwei Trupps auf dem See – und einer hat sich in den Ladehof verirrt
  critters: [
    { x: 49.5, z: 41.5, roam: 3, count: 2 },
    { x: 74.5, z: 33.5, roam: 4.5, count: 3 },
    { x: 66.5, z: 57.5, roam: 3.5, count: 2 },
    { x: 41.5, z: 56.5, roam: 2.5, count: 1 },
  ],
  // ... und unter dem Eis des Sees zieht etwas seine Runden
  deep: {
    path: [
      [64, 36],
      [70, 31],
      [76, 35],
      [77, 41],
      [74, 46],
      [66, 45],
      [62, 41],
    ],
    speed: 1.5,
  },
  props: (a) => {
    const P: PropDef[] = [];
    /** Boden – oder die Oberkante des Blocks, der hier steht */
    const top = (x: number, z: number): number => {
      const c = FROST_CELLS[frostAt(Math.floor(x), Math.floor(z))];
      return a.baseAt(x, z) + (c?.solid ? c.height : 0);
    };
    const put = (sprite: string, x: number, z: number, w: number, o: Partial<PropDef> = {}): void => {
      P.push({ sprite, x, y: top(x, z), z, w, ...o });
    };
    /**
     * An einer Wand: (x, z) ist die Mitte auf der Wandfläche, y die Unterkante (bei `hang` die
     * Oberkante), `from` die Himmelsrichtung, aus der man draufschaut.
     */
    const on = (sprite: string, x: number, y: number, z: number, w: number, from: 'n' | 's' | 'w' | 'e', o: Partial<PropDef> = {}): void => {
      // ein Haar vor der Wand, damit nichts flimmert
      const e = 0.03;
      if (from === 's') P.push({ sprite, x, y, z: z + e, w, face: [1, 0], ...o });
      else if (from === 'n') P.push({ sprite, x, y, z: z - e, w, face: [-1, 0], ...o });
      else if (from === 'w') P.push({ sprite, x: x - e, y, z, w, face: [0, 1], ...o });
      else P.push({ sprite, x: x + e, y, z, w, face: [0, -1], ...o });
    };
    /** Markierungswimpel am Weg */
    const flag = (x: number, z: number): void => put('wimpel', x, z, 0.34, { frames: 3, rate: 5, wind: true, phase: x * 1.7 + z });
    const flags = (list: number[][]): void => list.forEach(([x, z]) => flag(x, z));
    /** Stationsflagge am Mast – man sieht sie von weitem */
    const banner = (x: number, z: number, w: number): void => put('fahne', x, z, w, { frames: 3, rate: 4, wind: true, far: true, phase: x });
    /** Eisloch der Angler, flach im Eis */
    const hole = (x: number, z: number, rot: number): void => {
      P.push({ sprite: 'loch', x, y: a.baseAt(x, z) + 0.014, z, w: 0.85, flat: true, rot });
    };
    /** Dampf bzw. Frostnebel ohne eigenes Bild */
    const vent = (x: number, y: number, z: number, emit: 'steam' | 'mist'): void => {
      P.push({ sprite: '', x, y, z, w: 0, emit });
    };

    // ---- Stationshof: Wimpel an den vier Wegen, Flagge und Wegweiser, das Lager am Westrand
    flags([
      [39.55, 28.5],
      [43.45, 30.5],
      [39.55, 32.5],
      [43.45, 40.6],
      [39.55, 42.5],
      [43.45, 44.5],
      [39.55, 46.5],
      [29.5, 35.55],
      [32.5, 39.45],
      [35.5, 35.55],
      [46.5, 39.45],
      [49.5, 35.55],
      [52.5, 39.45],
    ]);
    banner(37.3, 40.5, 0.9);
    P.push({ sprite: 'weiser_s', back: 'weiser_n', x: 44.9, y: a.baseAt(44.9, 41.4), z: 41.4, w: 2.5, face: [1, 0] });
    put('schneemann', 35.5, 33.5, 0.85);
    put('schlitten', 31.5, 40.5, 1.2);
    put('ski', 31.35, 41.25, 0.44);
    put('zelt', 30.5, 43.5, 1.7, { glow: 0.22 });
    hole(49.5, 41.8, 0);
    put('angel', 50.45, 41.45, 0.8);
    // über dem Tor des Hangars: der Name der Station, daneben hängen Zapfen von der Dachkante
    on('schild_fw', 49.5, 2.54, 33, 2.4, 's');
    on('zapfen0', 47.4, SHED_H, 33.01, 0.9, 's', { hang: true });
    on('zapfen0', 51.6, SHED_H, 33.01, 0.9, 's', { hang: true });
    put('schuessel', 33.5, 29.5, 1.0);
    put('windrad', 51.5, 28.5, 0.6, { frames: 4, rate: 6, wind: true });
    vent(35.5, 3.05, 29.6, 'steam');

    // ---- der gefrorene See: ein Tor aus Walrippen am Ufer, Gräber vor der Gruft, das Wrack der »Südlicht«
    P.push({ sprite: 'rippen', x: 59.9, y: a.baseAt(59.9, 37.5), z: 37.5, w: 3.3, face: [0, 1] });
    put('rippen', 75.9, 61.2, 2.3);
    put('grab', 64.5, 23.7, 0.58);
    put('grab', 65.6, 24.5, 0.58);
    put('grab', 64.45, 25.4, 0.58);
    hole(74.5, 36.5, 0.6);
    put('angel', 75.35, 36.2, 0.8);
    put('schlitten', 76.3, 37.5, 1.2);
    on('schild_ship', 67, 2.9, 50, 2.2, 'n');
    on('schild_ship', 67, 2.9, 52, 2.2, 's');
    on('boje', 69, 1.75, 51, 0.55, 'e');
    on('boje', 65, 1.75, 51, 0.55, 'w');
    on('zapfen1', 66, 4, 49.99, 0.9, 'n', { hang: true });
    on('zapfen1', 67.6, 4, 52.01, 0.9, 's', { hang: true });
    banner(77.5, 50.5, 0.8);

    // ---- Gletscherspalte: das letzte Lager der Expedition, ihre Leitern und Seile, Wimpel an den Abzweigen
    put('zelt', 2.5, 27.5, 1.7);
    put('schlitten', 4.3, 27.65, 1.2);
    put('ski', 3.55, 27.3, 0.44);
    on('leiter', 5, 0, 32.5, 0.6, 'e');
    on('leiter', 14, 0, 38.5, 0.6, 'e');
    on('seil', 10, ICE_H, 34.5, 0.28, 'w', { hang: true });
    on('seil', 24, ICE_H, 49.5, 0.28, 'w', { hang: true });
    on('seil', 11, ICE_H, 60.5, 0.28, 'e', { hang: true });
    on('warn0', 6.5, 1.0, 36, 0.58, 's');
    on('warn0', 4.5, 1.0, 59, 0.58, 'n');
    flags([
      [9.5, 28.4],
      [13.4, 32.5],
      [18.5, 40.5],
      [12.5, 44.5],
      [22.5, 52.5],
      [12.5, 56.5],
      [21.5, 60.5],
    ]);
    put('grab', 21.4, 62.6, 0.58);
    put('grab', 22.5, 63.5, 0.58);

    // ---- Kristalldom: Zapfen an der Kuppel, Stalagmiten am Boden, durch das Loch fällt das Polarlicht
    P.push({ sprite: '', x: 14, y: 0, z: 12.5, w: 1.9, h: 5.4, role: 'shaft' });
    [
      [11.5, 10.4],
      [16.5, 10.5],
      [10.5, 12.5],
      [17.5, 12.4],
      [11.6, 14.5],
      [16.4, 14.5],
      [13.9, 10.3],
      [14.3, 14.6],
      [6.5, 6.5],
      [9.5, 4.5],
      [18.5, 5.5],
      [21.5, 7.5],
      [4.5, 12.5],
      [23.5, 13.5],
      [9.5, 18.5],
      [17.5, 19.5],
      [12.5, 17.5],
      [20.5, 17.3],
      [24.5, 19.5],
      [12.3, 21.5],
      [7.5, 10.5],
      [20.5, 11.5],
      [15.5, 3.5],
      [25.3, 9.5],
    ].forEach(([x, z], k) => {
      P.push({ sprite: 'zapfen' + (k % 3), x, y: a.baseAt(x, z) + DOME_H, z, w: k % 3 === 2 ? 0.7 : 0.95, hang: true });
    });
    [
      [5.6, 7.4],
      [19.4, 4.6],
      [9.3, 15.6],
      [17.6, 16.5],
      [6.4, 13.6],
      [10.5, 7.4],
      [20.6, 14.5],
      [11.4, 20.3],
      [16.6, 20.6],
      [24.6, 8.6],
      [3.6, 9.5],
      [23.5, 17.5],
    ].forEach(([x, z], k) => put('stalag' + (k & 1), x, z, 0.7, { glow: 0.12 }));
    vent(13.4, 0.1, 12.1, 'mist');
    vent(14.7, 0.1, 13.0, 'mist');

    // ---- Funkfeld: die Funkbude raucht noch, Wimpel an den Treppen, die Flagge auf dem Ausguck
    on('schild_funk', 51, 2.8, 10.5, 1.5, 'w');
    put('schuessel', 52.5, 10.5, 1.0, { sound: 'radio' });
    put('windrad', 51.5, 9.5, 0.6, { frames: 4, rate: 6, wind: true });
    vent(53.5, 4.05, 11.5, 'steam');
    flags([
      [32.55, 16.5],
      [36.45, 16.5],
      [47.55, 16.5],
      [51.45, 16.5],
    ]);
    banner(35.6, 5.6, 0.9);
    put('schlitten', 47.0, 21.4, 1.2);
    put('ski', 45.6, 19.4, 0.44);

    // ---- Gruft im Eis: die Grabung vor der Nordwand – und was sie dort freigelegt hat
    on('auge', 70, 0.42, 2, 3.7, 's', { role: 'eye', glow: 0.55 });
    put('strahler', 67.5, 4.6, 0.58);
    put('strahler', 72.5, 4.6, 0.58);
    on('schild_grabung', 66.5, 1.3, 8, 0.94, 's');
    on('warn0', 74.5, 1.25, 8, 0.58, 's');
    vent(68.5, 0.62, 17.5, 'mist');

    // ---- Depot: Schilder an den Containern, eine Leiter, der Schlitten im Ladehof
    on('schild_depot', 44.5, 2.05, 48, 1.5, 'n');
    on('warn1', 32.5, 1.1, 55, 0.58, 's');
    on('warn0', 49.5, 1.1, 55, 0.58, 's');
    on('warn1', 32.5, 1.1, 61, 0.58, 'n');
    on('leiter', 35, 0, 62.5, 0.5, 'e', { h: SHED_H });
    put('schlitten', 44.3, 60.5, 1.2);
    return P;
  },
  strings: () => {
    const warm: RGB[] = [
      [1.0, 0.78, 0.4],
      [1.0, 0.36, 0.22],
      [1.0, 0.78, 0.4],
      [0.35, 0.9, 0.55],
      [1.0, 0.78, 0.4],
      [0.35, 0.6, 1.0],
    ];
    const dim: RGB[] = [[1.0, 0.72, 0.38]];
    const mark: RGB[] = [
      [1.0, 0.22, 0.16],
      [0.9, 0.92, 1.0],
    ];
    return [
      // Stationshof: vom Mast zu den Containern, zum Nordtor und zur Ostmauer
      { ax: 45.5, ay: 3.8, az: 33.5, bx: 36.9, by: 3.0, bz: 30.9, bulbs: 9, sag: 0.9, cols: warm },
      { ax: 45.5, ay: 3.8, az: 33.5, bx: 43.4, by: 3.6, bz: 27.1, bulbs: 6, sag: 0.6, cols: warm },
      { ax: 45.5, ay: 3.8, az: 33.5, bx: 53.9, by: 3.5, bz: 39.6, bulbs: 9, sag: 0.9, cols: warm },
      // Ladehof: ein Stern aus vier Ketten vom Mast zu den Dachkanten
      { ax: 41.5, ay: 3.85, az: 58.5, bx: 37.05, by: 2.95, bz: 55.05, bulbs: 6, sag: 0.6, cols: warm },
      { ax: 41.5, ay: 3.85, az: 58.5, bx: 45.95, by: 2.95, bz: 55.05, bulbs: 6, sag: 0.6, cols: warm },
      { ax: 41.5, ay: 3.85, az: 58.5, bx: 37.05, by: 2.95, bz: 61.95, bulbs: 6, sag: 0.6, cols: warm },
      { ax: 41.5, ay: 3.85, az: 58.5, bx: 45.95, by: 2.95, bz: 61.95, bulbs: 6, sag: 0.6, cols: warm },
      // das Wrack: Positionslichter vom Mast zum Deckshaus und zum Bug
      { ax: 72.5, ay: 4.8, az: 50.5, bx: 68.95, by: 4.0, bz: 50.9, bulbs: 4, sag: 0.3, cols: dim },
      { ax: 72.5, ay: 4.8, az: 50.5, bx: 78.4, by: 1.9, bz: 50.5, bulbs: 6, sag: 0.5, cols: dim },
      // Funkfeld: Warnlichter an den Abspannungen zwischen den Masten
      { ax: 42.5, ay: 4.85, az: 8.5, bx: 46.5, by: 4.85, bz: 12.5, bulbs: 4, sag: 0.5, cols: mark },
      { ax: 42.5, ay: 4.85, az: 8.5, bx: 36.5, by: 4.85, bz: 9.5, bulbs: 4, sag: 0.5, cols: mark },
      { ax: 50.5, ay: 4.85, az: 5.5, bx: 46.5, by: 4.85, bz: 12.5, bulbs: 5, sag: 0.6, cols: mark },
    ];
  },
};

// ---------------------------------------------------------------- Arena 7: Die Hölle

/** Die Kraterwand ragt fünf Einheiten auf; Baldachine sind zwei hoch (samt Dachstein 3,5), Hallen drei */
const HELL_H = 5;
const BALD_H = 2;
const BALD_TOP = 3.5;
const PFUHL_H = 3;
/** Obsidiannadeln: Landmarken, die man von überall sieht */
const NADEL_H = 11;
/** Höllenfeuer: Schalen, Glutfälle, Fackeln */
const HELLFIRE: RGB = [1.0, 0.38, 0.08];
/** Seelenlicht: unter jedem Dach hängt eine Laterne – kaltes Licht heißt Schutz vor dem Funkensturm */
const SOUL_LIGHT: RGB = [0.46, 0.9, 1.0];

/**
 * Die Hölle: ein Krater voller Glut unter einer schwarzen Sonne – spiegelgleich zu beiden Seiten
 * der Mittelachse und die größte aller Arenen. Im Süden das Höllentor mit seiner Torhalle; davor
 * das Knochenfeld, über dessen Weg sich die Rippen eines Titanen wölben. In der Mitte liegt der
 * Glutsee, darin die Insel mit der Stufenpyramide: auf ihrer Spitze steht der Altar. Drei Stege
 * führen hinüber – von Süden, Westen und Osten –, zwei weitere von der Insel nach Norden zu den
 * Treppen der Terrassen. Im Westen die Seelenschmiede, im Osten der Kerker: zwei Pfeilerhallen im
 * Fels, durch die je ein Glutfall stürzt. Im Norden steigen zwei Terrassen den Kraterrand hinauf:
 * oben speisen Glutfälle eine Rinne, die in den Kessel mündet – von dort stürzt die Glut über zwei
 * Wehre in den See. Hinter der Brüstung der oberen Terrasse liegt das Feuermeer.
 *
 * Unter freiem Himmel treibt Funkenflug – und immer wieder zieht der Funkensturm auf: dann regnet
 * es Glutbrocken, und wer kein Dach über sich hat, fängt Feuer. Schutz bieten die Hallen, die
 * Arkaden und die Baldachine, unter denen die Seelenlaternen brennen. Hier steht nur die
 * Westhälfte; die Osthälfte ist ihr Spiegelbild.
 *
 * Kartenzeichen:
 *   # Kraterwand     F Glutfall       f Glutfall in der Halle     G Höllentor      X Obsidiannadel
 *   Z Zinne          _ Bordstein      P Pfeiler eines Baldachins  Q Pfeiler der Hallen
 *   O Obelisk        S Sarkophag      K Knochenhaufen             M Felsbrocken    R Basaltsäulen im See
 *   Y Feuerschale    B Altar
 *   . Asche          k Knochenfeld    p Pflaster der Terrassen    t Stufen der Pyramide   : Runenring
 *   ~ Glut           V Glutwehr       % Glut in der Halle         = Steg           + Steg in der Halle
 *   , Baldachin, Arkade (im Tal)      g dasselbe auf den Terrassen     h Halle     T Torhalle
 *   ^ Treppe, steigt nach Norden      s ... nach Süden            > ... nach Osten (gespiegelt: <)
 */
const HELL_MAP = mirror([
  '############Z__Z__Z__Z__Z__Z__Z__Z__Z__Z__Z__Z__Z__Z',
  '#pppppppppppppppppPggPppppppppppppPggPpppppppppppppp',
  '#pppppOppppppppMppggggppOpppppppppggggpppYpppppppppp',
  '#pppppppYpppYpppppPggPppppppYpppYpPggPpMpp~~~~~~~~~~',
  'F~~~~~~~~===~~~~~~~~~~~~~~~~~===~~~~~~~~~~~~~~~~~~~~',
  'F~~~~~~~~===~~~~~~~~~~~~~~~~~===~~~~~~~~~~~~~~~~~~~~',
  'F~~~~~~~~===~~~~~~~~~~~~~~~~~===~~~~~~~~~~~~~~~~~~~~',
  'F~~~~~~~~===~~~~~~~~~~~~~~~~~===~~~~~~~~~~~~~~~~~~~~',
  '#MppppppYpppYpppppppppppppppYpppYppppppppp~~~~~~~~~~',
  '#pPggPppppppppPggPggPggPpppppppppppppPggPp~~~~~~~~~~',
  '#pggggpSppppppggggggggggppOppppppppppggggp~~~~~~~~~~',
  '#pggggpSppOpppggggggggggppppppMppppppggggpppppVVVVVV',
  '#pPggPppppppppPggPggPggPpppSSppppppppPggPpppXX~~~~~~',
  '#ppppppp^^^^pppppppppppppppppp^^^^^^ppppppppXX~~~~~~',
  '#ppppppp^^^^ppgggggggggggggppp^^^^^^MpppppppYp~~~~~~',
  '#KppppppppppppgggggggggggggppMpppppppppppppppp======',
  '#ppppppOppppppPggPggPggPggPpppppppppppPggPpppp======',
  '#pPggPppppMpppppppppppppppppppppppppppggggppYp~~~~~~',
  '#pggggppppppppppppppppppppppYpppppppppggggppppVVVVVV',
  '#pggggppppppYpppppppppppKppppppppOppppPggPpppp~~~~~~',
  '#pPggPpppppppppppppppppppppppppppppppppppppppp~~~~~~',
  '#ppppppppppppppp^^^^^^pppppppppppppppppp^^^^pp~~~~~~',
  '##############..^^^^^^......~~~~~~~~~~~~^^^^~~~~~~~~',
  '#hhhhhhhhhhhh#..............~~~~~~~~~~~~====~~~R~~~~',
  '#KhhhhhhhhhMh#...........K..~~R~~~~~~~~~====~~~~~~~~',
  '#hMhhhhhhhhhh#M.............~~~~~~~~~~~~====~R~~~~~~',
  '#hhhQhhhhQhhh#...P,,P.......~~~~~R~~~~~~====~~~~~~~~',
  '#hhhhhhhhhhhh#...,,,,.......~~~~~~~~R~~~====~~~~~~~~',
  '#hhhhhhhhhhhhh...,,,,.......~~~~~~~~~~~~====~~~~~~~~',
  '#hhhhhhhhhhhhh...P,,P.....M.~~~~~~~~~XXP,,,,P.......',
  '#hhhQhhhhQhhhh.......~......~R~~~~~~~XX.,,,,........',
  '#hhhhhhhhhhhh#.O....~~~.....~~~~~~~~~..P,,,,P.......',
  '#hhhhhhhhhhhh#.......~..P,,P~~~~~~~~~...ttttttttttss',
  '#hhhhhMMhhhhh#..........,,,,~~~R~~~~~...tttttttttttt',
  '#hhhQhhhhQhhh#..........,,,,~~~~~~~~~...ttYtttttttss',
  '#hhhhhhhhhhhh#...~......P,,P~~~~~~~~~...tttttttttttt',
  '#hhhhhhhhhhhK#..~~~.....,,,,~~~~~~R~~...ttttttttttss',
  '#Khhhhhhhhhhh#...~......,,,,~~~~~~~~~...tttttttttttt',
  '#hhhQhhhhQhhh#........O.P,,P~~~~~~~~~...ttttttYtttss',
  '#hhhhhhhhhhhh#....SS....,,,,~~R~~~~~~...tttttttttttt',
  '#hhhhhhhhhhhh#K.........,,,,~~~~~~~~~...tttttttttttt',
  '#hhhhhhhhhhYh#..Y....Y..P,,P~~~~~~~~~P.Pttttttttt:::',
  'f%%%++%%hhhhhh..............=========,,,>t>t>t>tt:tt',
  'f%%%++%%hhhhhh..............=========,,,>t>t>t>tt:tB',
  'f%%%++%%hhhhhh..............=========,,,>t>t>t>tt:tB',
  'f%%%++%%hhhhhh..............=========,,,>t>t>t>tt:tt',
  '#hhhhhhhhhhYh#..Y....Y..P,,P~~~~~~~~~P.Pttttttttt:::',
  '#hhhhhhhhhhhh#........O.,,,,~~~~~~~~~...tttttttttttt',
  '#hhhhhhhhhhhh#K.........,,,,~~~~~R~~~...tttttttttttt',
  '#hhhQhhhhQhhh#.......~..P,,P~~~~~~~~~...ttttttYttt^^',
  '#hShhhhhhhhhh#......~~~.,,,,~~~~~~~~~...tttttttttttt',
  '#hShhhhhhhhSh#.......~..,,,,~~R~~~~~~...tttttttttt^^',
  '#hhhhhhhhhhSh#.~........P,,P~~~~~~~~~...tttttttttttt',
  '#hhhQhhhhQhhh#~~~.......,,,,~~~~~~~~~...ttYttttttt^^',
  '#hhhhhhhhhhhhh.~..SS....,,,,~~~~~~R~~...tttttttttttt',
  '#hShhhhhhhhhhh..........P,,P~~~~~~~~~...tttttttttt^^',
  '#hShhhhhhhhhhh..............~~~~~~~~~............P,,',
  '#hhhQhhhhQhhh#.M............~R~~~~~~~XX...........,,',
  '#hhhhhhhhhhhh#...P,,P.......~~~~~~~~~XX..........P,,',
  '#hhhhhSShhhhh#...,,,,.......~~~~~~~~~~~~~~~~~~~~~~==',
  '#hhhhhhhhhhhh#...,,,,.....K.~~~~~~~~~~~~~~~~~~~~~~==',
  '######hh######...P,,P.......~~~R~~~~~~R~~~~~~~~~~~==',
  '###............O............~~~~~~~~~~~~~~R~~~~~~~==',
  '#...........................~~~~~~R~~~~~~~~~~~R~~~==',
  '#....~...............M.K....~~~~~~~~~~~~~~~~~~~~~~==',
  '#...~~~.....................~~~~~~~~~~~~~~~~~~~~~~==',
  '#....~........kkkkkkkkkkkkYkkkkkkkkkYkkkkkkkkkkYkkkk',
  '#...........O.kkkkMkkkkk~kkkkkkkkMkkkkkkkkkkkkkkkkkk',
  '#......M......kkkkkkkkk~~~kkkkkkkkkk~~~kkkkkkkkKkkkk',
  '#.............kkkkkkkkkk~kkkkkkkkkk~~~~~kkkkKkkkkkkk',
  '#.......P,,P..kSkkkkkkkkkkkkkkkkkkk~~~~~kkkkkkkkkkkk',
  '#..K....,,,,..kSkkkkkkkkkkkkP,,Pkkk~~~~~kkkkkkkkkkkk',
  '#.......,,,,..kkkkkkkkOkkkkk,,,,kkkk~~~kkkkkkkkKkkkk',
  '##......P,,P..kkkkkkkkkkkkkk,,,,kkkkkkkkkkkkkkkkkkkk',
  '##............kkkkkkkkkkkkkkP,,PkkKKkkkkkkkkkkkkkkkk',
  '#.M...........kkk~~~kkkkkkkkkkkkkkkkkkkkOkkkkkkkkkkk',
  '#.........K...kk~~~~~kkkkkkkkkkkkkkkkkkkkkkkkkkKkkkk',
  '#...~.........kk~~~~~kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  '#..~~~........kk~~~~~kkkkkkkkkSSkkkkkkkkkkSSkkkkkkkk',
  '#...~.........kkk~~~kkkkMkkkkkkkk~kkkkkkkkkkkkkkkkkk',
  '##...........Okkkkkkkkkkkkkkkkkk~~~kkkkkkkkkkkkKkkkk',
  '##............kkkkkkKkkkkkkkkkkkk~kkkkMkkkkkkkkkkkkk',
  '#...........................................Y.......',
  '#.K......~..........P,,P.................~..........',
  '#.......~~~.........,,,,.....K..........~~~...QTTQTT',
  '#........~..........,,,,.................~....TTTTTT',
  '#...............K...P,,P..........O...........TTTTTT',
  '#.....SS......................................QTTTTT',
  '####........M.............SS...##......K...XX.TTTTTT',
  '######.......####.....##......####....##...XX.QTTTTT',
  '################################################GGGG',
  '####################################################',
]);

const HELL_HEIGHTS = mirror([
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888444444',
  '8888888866668888888888888888886666668888888888444444',
  '4444444444444444444444444444444444444444444444444444',
  '4444444444444444444444444444444444444444444444444444',
  '4444444444444444444444444444444444444444444444444444',
  '4444444444444444444444444444444444444444444444444444',
  '4444444444444444444444444444444444444444444444444444',
  '4444444444444444444444444444444444444444444444000000',
  '4444444444444444444444444444444444444444444444000000',
  '4444444444444444222222444444444444444444222244000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000222222222200',
  '0000000000000000000000000000000000000000222222222222',
  '0000000000000000000000000000000000000000224444444422',
  '0000000000000000000000000000000000000000224444444444',
  '0000000000000000000000000000000000000000224466666644',
  '0000000000000000000000000000000000000000224466666666',
  '0000000000000000000000000000000000000000224466888866',
  '0000000000000000000000000000000000000000224466888888',
  '0000000000000000000000000000000000000000224466888888',
  '0000000000000000000000000000000000000000224466888888',
  '0000000000000000000000000000000000000000022446688888',
  '0000000000000000000000000000000000000000022446688888',
  '0000000000000000000000000000000000000000022446688888',
  '0000000000000000000000000000000000000000022446688888',
  '0000000000000000000000000000000000000000224466888888',
  '0000000000000000000000000000000000000000224466888888',
  '0000000000000000000000000000000000000000224466888888',
  '0000000000000000000000000000000000000000224466888866',
  '0000000000000000000000000000000000000000224466666666',
  '0000000000000000000000000000000000000000224466666644',
  '0000000000000000000000000000000000000000224444444444',
  '0000000000000000000000000000000000000000224444444422',
  '0000000000000000000000000000000000000000222222222222',
  '0000000000000000000000000000000000000000222222222200',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
]);

const hellAt = (x: number, z: number): string => HELL_MAP[z]?.[x] ?? '#';
/** Von drinnen gesehen (Halle, Torhalle) ist die Wand gemauert – sonst ist sie der rohe Fels des Kraters */
const hellIndoor = (x: number, z: number, dx: number, dz: number): boolean => 'h%+T'.includes(hellAt(x - dx, z - dz));

const hellBase = (x: number, z: number, dx: number, dz: number): number => {
  const r = h2(x * 3 + 1, z * 5 + 2);
  if (hellIndoor(x, z, dx, dz)) {
    // im Westen die Seelenschmiede mit ihren Essen, im Osten der Kerker mit seinen Zellen
    if (r < 0.15) return x < HELL_MAP[0].length / 2 ? T.HELL_FORGE : T.HELL_CELL;
    return r < 0.3 ? T.HELL_CHAINS : T.HELL_BRICK;
  }
  return r < 0.06 ? T.HELL_FACES : r < 0.19 ? T.HELL_VEIN : r < 0.6 ? T.HELL_ROCK : T.HELL_ROCK2;
};
const hellMid = (x: number, z: number, dx: number, dz: number): number => {
  const r = h2(x * 7 + 3, z * 3 + 5);
  if (hellIndoor(x, z, dx, dz)) return r < 0.12 ? T.HELL_RELIEF : T.HELL_BRICK;
  return r < 0.08 ? T.HELL_FACES : r < 0.2 ? T.HELL_VEIN : r < 0.6 ? T.HELL_ROCK2 : T.HELL_ROCK;
};
const hellHigh = (x: number, z: number, dx: number, dz: number): number => {
  if (hellIndoor(x, z, dx, dz)) return T.HELL_BRICK;
  const r = h2(x * 5 + 9, z * 11 + 1);
  return r < 0.13 ? T.HELL_VEIN : r < 0.56 ? T.HELL_ROCK : T.HELL_ROCK2;
};
const hellHigher = (x: number, z: number): number => {
  const r = h2(x * 11 + 2, z * 7 + 13);
  return r < 0.1 ? T.HELL_VEIN : r < 0.55 ? T.HELL_ROCK2 : T.HELL_ROCK;
};
/** Schaft einer Obsidiannadel: hier und da glimmt ein Spalt */
const nadel =
  (k: number) =>
  (x: number, z: number, dx: number, dz: number): number =>
    h2(x * 3 + k * 7 + dx, z * 5 + k + dz * 2) < 0.26 ? T.HELL_SPIRE2 : T.HELL_SPIRE;

const hellAsh = (x: number, z: number): number => {
  const r = h2(x + 11, z + 7);
  return r < 0.55 ? T.HELL_ASH2 : r < 0.88 ? T.HELL_ASH : T.HELL_ASH3;
};
const hellBones = (x: number, z: number): number => {
  const r = h2(x + 5, z + 13);
  return r < 0.36 ? T.HELL_BONES : r < 0.58 ? T.HELL_BONES2 : r < 0.9 ? T.HELL_ASH2 : T.HELL_ASH;
};
const hellSlab = (x: number, z: number): number => (h2(x + 2, z + 19) < 0.8 ? T.HELL_SLAB : T.HELL_SLAB2);
const hellPave = (x: number, z: number): number => (h2(x + 23, z + 3) < 0.66 ? T.HELL_PAVE : T.HELL_PAVE2);

/** Dachstein eines Baldachins: ein Block Obsidian mit glühendem Band, darauf das Gesims */
const OVER_BALD: Seg[] = [
  { y0: BALD_H, y1: BALD_H + 1, tex: T.HELL_ROOF },
  { y0: BALD_H + 1, y1: BALD_TOP, tex: T.HELL_TRIM },
];
/** Über den Türen der Hallen starren die Verdammten aus dem Fels, darüber die Fangzähne der Krone */
const OVER_PFUHL: Seg[] = [
  { y0: PFUHL_H, y1: PFUHL_H + 1, tex: T.HELL_FACES },
  { y0: PFUHL_H + 1, y1: HELL_H, tex: T.HELL_CROWN },
];

const HELL_CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: HELL_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: hellBase },
      { y0: 1, y1: 2, tex: hellMid },
      { y0: 2, y1: 3, tex: hellHigh },
      { y0: 3, y1: 4, tex: hellHigher },
      { y0: 4, y1: HELL_H, tex: T.HELL_CROWN },
    ],
  },
  F: {
    solid: true,
    height: HELL_H,
    ceil: 0,
    footTex: T.LAVAFALL,
    segs: [
      { y0: 0, y1: 4, tex: T.LAVAFALL },
      { y0: 4, y1: HELL_H, tex: T.FALLMOUTH },
    ],
  },
  f: {
    solid: true,
    height: HELL_H,
    ceil: 0,
    footTex: T.LAVAFALL,
    segs: [
      { y0: 0, y1: 2, tex: T.LAVAFALL },
      { y0: 2, y1: PFUHL_H, tex: T.FALLMOUTH },
      { y0: PFUHL_H, y1: 4, tex: T.HELL_BRICK },
      { y0: 4, y1: HELL_H, tex: T.HELL_CROWN },
    ],
  },
  G: {
    solid: true,
    height: HELL_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.HELL_GATE },
      { y0: 1, y1: 2, tex: T.HELL_GATE2 },
      { y0: 2, y1: 3, tex: T.HELL_GATE_TOP },
      { y0: 3, y1: 4, tex: T.HELL_BRICK },
      { y0: 4, y1: HELL_H, tex: T.HELL_CROWN },
    ],
  },
  X: {
    solid: true,
    height: NADEL_H,
    ceil: 0,
    segs: [...Array.from({ length: NADEL_H - 1 }, (_, k): Seg => ({ y0: k, y1: k + 1, tex: nadel(k) })), { y0: NADEL_H - 1, y1: NADEL_H, tex: T.HELL_SPIRE_TOP }],
  },
  Z: {
    solid: true,
    height: 1.5,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.HELL_BRICK },
      { y0: 1, y1: 1.5, tex: T.HELL_TRIM },
    ],
  },
  _: { solid: true, height: 0.25, ceil: 0, segs: [{ y0: 0, y1: 0.25, tex: T.HELL_LOW }] },
  P: {
    solid: true,
    height: BALD_TOP,
    ceil: 0,
    segs: [{ y0: 0, y1: 1, tex: T.HELL_PILLAR }, { y0: 1, y1: BALD_H, tex: T.HELL_PILLAR_TOP }, ...OVER_BALD],
  },
  Q: {
    solid: true,
    height: HELL_H,
    ceil: 0,
    segs: [{ y0: 0, y1: 1, tex: T.HELL_PILLAR }, { y0: 1, y1: 2, tex: T.HELL_PILLAR }, { y0: 2, y1: PFUHL_H, tex: T.HELL_PILLAR_TOP }, ...OVER_PFUHL],
  },
  O: {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.HELL_SPIRE2 },
      { y0: 1, y1: 2, tex: T.HELL_SPIRE },
      { y0: 2, y1: 3, tex: T.HELL_SPIRE_TOP },
    ],
  },
  S: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.HELL_SARC }], topTex: T.HELL_SARCTOP },
  K: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.OSS_BONES }], topTex: T.HELL_BONES },
  M: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.HELL_ROCK2 }], topTex: T.HELL_ROCK },
  R: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.HELL_COLUMN }], topTex: T.HELL_COLUMN_TOP },
  Y: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.HELL_BRAZIER }], topTex: T.HELL_BRAZIER_TOP },
  B: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.ALTAR }], topTex: T.ALTARTOP },
  '.': { solid: false, height: 0, ceil: 0, floorTex: hellAsh },
  k: { solid: false, height: 0, ceil: 0, floorTex: hellBones },
  p: { solid: false, height: 0, ceil: 0, floorTex: hellPave, riserTex: T.HELL_CLIFF },
  t: { solid: false, height: 0, ceil: 0, floorTex: hellSlab, riserTex: T.HELL_TIER },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.HELL_RUNE, riserTex: T.HELL_TIER },
  '~': { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true },
  V: { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true, riserTex: T.LAVAFALL },
  '%': { solid: false, height: 0, ceil: PFUHL_H, floorTex: T.LAVA, ceilTex: T.VAULT, lava: true, lintel: OVER_PFUHL },
  '=': { solid: false, height: 0, ceil: 0, floorTex: T.GRATE },
  '+': { solid: false, height: 0, ceil: PFUHL_H, floorTex: T.GRATE, ceilTex: T.VAULT, lintel: OVER_PFUHL },
  ',': { solid: false, height: 0, ceil: BALD_H, floorTex: hellPave, ceilTex: T.VAULT, lintel: OVER_BALD },
  g: { solid: false, height: 0, ceil: BALD_H, floorTex: hellPave, ceilTex: T.VAULT, lintel: OVER_BALD, riserTex: T.HELL_CLIFF },
  h: { solid: false, height: 0, ceil: PFUHL_H, floorTex: hellSlab, ceilTex: T.VAULT, lintel: OVER_PFUHL },
  T: { solid: false, height: 0, ceil: PFUHL_H, floorTex: hellPave, ceilTex: T.VAULT, lintel: OVER_PFUHL },
  '^': { solid: false, height: 0, ceil: 0, floorTex: T.HELL_STEP, riserTex: T.HELL_STEP, stair: [0, -1] },
  s: { solid: false, height: 0, ceil: 0, floorTex: T.HELL_STEP, riserTex: T.HELL_STEP, stair: [0, 1] },
  '>': { solid: false, height: 0, ceil: 0, floorTex: T.HELL_STEP, riserTex: T.HELL_STEP, stair: [1, 0] },
  '<': { solid: false, height: 0, ceil: 0, floorTex: T.HELL_STEP, riserTex: T.HELL_STEP, stair: [-1, 0] },
};

const HOELLE: ArenaDef = {
  id: 'hoelle',
  name: 'DIE HÖLLE',
  where: 'IN DER HÖLLE',
  unlockMinutes: 3,
  cells: HELL_CELLS,
  map: HELL_MAP,
  heights: HELL_HEIGHTS,
  lintelTex: T.HELL_TRIM,
  rimTex: T.HELL_LEDGE,
  capTex: T.HELL_SLAB,
  glowReach: 4.2,
  embers: true,
  flanks: true,
  lightReach: 19,
  // in der Torhalle vor dem Höllentor: der Blick geht über das Knochenfeld und den Südsteg zur Pyramide
  start: { x: 52, z: 87, yaw: -Math.PI / 2 },
  altar: { x: 52, z: 44 },
  tip: 'IM FUNKENSTURM BRENNT, WER KEIN DACH FINDET - GLUT VERBRENNT',
  tipCol: [1, 0.62, 0.22],
  spawnPath: 44,
  mix: { skull: 1.3, bloater: 1.2, brute: 1.12, spitter: 1.1, toad: 1.1 },
  musicKey: -5,
  boss: 'DER HÖLLENFÜRST',
  bossKind: 'hell',
  theme: {
    fog: [0.088, 0.024, 0.016],
    fogDensity: 0.02,
    ambient: [0.215, 0.128, 0.108],
    moonDir: [0.3, 0.8, 0.5],
    moonCol: [0.36, 0.16, 0.085],
    glow: [1.3, 0.42, 0.07],
    // Höllenhimmel: Aschewolken, von unten rot beleuchtet (auroraA ihr Dunkel, auroraB das Feuer, das
    // in ihnen aufleuchtet); `moon` ist die schwarze Sonne, `halo` ihr brennender Kranz, `ridge` der
    // Fels der Vulkane am Horizont
    sky: {
      top: [0.022, 0.004, 0.006],
      horizon: [0.5, 0.11, 0.024],
      auroraA: [0.055, 0.017, 0.013],
      auroraB: [1.0, 0.42, 0.1],
      moon: [0.012, 0.004, 0.006],
      moonDark: [0.035, 0.008, 0.006],
      halo: [1.0, 0.4, 0.09],
      ridge: [0.036, 0.011, 0.011],
      hell: 1,
    },
    storm: { cover: 0.6, flash: 0, dir: 0 },
  },
  lights: (a) => {
    const L: LightDef[] = [];
    const W = a.w;
    const C = W / 2;
    /** Fackel samt Spiegelbild; die Höhe zählt ab dem Boden davor. Im Osten brennt, wo es sein soll, anderes Feuer */
    const pair = (x: number, z: number, dx: number, dz: number, kind: 'o' | 'g' | 'm', y = 0.82, east: 'o' | 'g' | 'm' = kind): void => {
      const g = a.baseAt(x + dx * 0.5, z + dz * 0.5);
      L.push(torch(x, z, dx, dz, kind, g + y));
      L.push(torch(W - x, z, -dx, dz, east, g + y));
    };
    /** Seelenlaterne unter einem Dach, samt Spiegelbild */
    const soul = (x: number, z: number, ceil = BALD_H): void => {
      const g = a.baseAt(x, z);
      for (const lx of x === C ? [x] : [x, W - x]) {
        L.push({ x: lx, y: g + ceil - 0.62, z, radius: 5.8, col: SOUL_LIGHT, sprite: 'hseele', sx: lx, sy: g + ceil - 18 / 32, sz: z, phase: lx * 1.3 + z });
      }
    };
    /** unsichtbare Lichtquelle samt Spiegelbild: der Schein eines Glutfalls */
    const shine = (x: number, y: number, z: number, radius: number, k: number): void => {
      for (const lx of x === C ? [x] : [x, W - x]) {
        L.push({ x: lx, y, z, radius, col: [HELLFIRE[0] * k, HELLFIRE[1] * k, HELLFIRE[2] * k], sprite: '', sx: lx, sy: 0, sz: z, phase: lx * 0.7 + z });
      }
    };

    // Kristall über dem Altar auf der Spitze der Pyramide
    L.push({ x: C, y: 3.5, z: 44, radius: 11, col: VIOLET, sprite: 'crystal', sx: C, sy: 2.72, sz: 44, phase: 0 });
    // Feuerschalen: in jeder brennt Höllenfeuer
    for (let z = 0; z < a.h; z++) {
      for (let x = 0; x < a.w; x++) {
        if (HELL_MAP[z][x] !== 'Y') continue;
        const g = a.baseAt(x + 0.5, z + 0.5);
        L.push({ x: x + 0.5, y: g + 1.65, z: z + 0.5, radius: 7, col: [HELLFIRE[0] * 1.3, HELLFIRE[1] * 1.3, HELLFIRE[2] * 1.3], sprite: 'hfire', sx: x + 0.5, sy: g + 0.98, sz: z + 0.5, phase: x * 1.9 + z * 0.7 });
      }
    }

    // ---- Glutfälle: am Kraterrand, über den beiden Wehren, in den Hallen
    shine(1.9, 3.3, 6, 9.5, 1.5);
    shine(C, 2.5, 12.5, 9, 1.4);
    shine(C, 1.3, 19.5, 9, 1.4);
    shine(2, 1.3, 44, 9, 1.5);

    // ---- obere Terrasse: Laternen unter Baldachinen und Tempel, Fackeln am Tempel und an der Kraterwand
    soul(36, 2.5);
    soul(20, 2.5);
    soul(4, 11);
    soul(39, 11);
    soul(16, 11);
    soul(22, 11);
    pair(17.5, 13, 0, 1, 'o', 1.0);
    pair(20.5, 13, 0, 1, 'o', 1.0);
    pair(1, 1.5, 1, 0, 'o');
    pair(1, 10.5, 1, 0, 'o');

    // ---- mittlere Terrasse: Arkade unter der Klippe, zwei Baldachine
    soul(16, 15);
    soul(24.5, 15);
    soul(40, 18);
    soul(4, 19);
    pair(17.5, 17, 0, 1, 'o', 1.0);
    pair(23.5, 17, 0, 1, 'o', 1.0);
    pair(1, 16.5, 1, 0, 'o');

    // ---- Westufer (und Ostufer): Baldachine, die Kolonnade am See, die Türen der Halle
    soul(19, 28);
    soul(19, 60);
    soul(26, 34);
    soul(26, 39.5);
    soul(26, 48);
    soul(26, 53.5);
    pair(14, 41.5, 1, 0, 'o', 1.0, 'g');
    pair(14, 46.5, 1, 0, 'o', 1.0, 'g');
    pair(14, 31.5, 1, 0, 'o', 0.82, 'g');
    pair(14, 53.5, 1, 0, 'o', 0.82, 'g');

    // ---- die Hallen: im Westen (Schmiede) brennt Glut an den Pfeilern, im Osten (Kerker) Geisterfeuer
    for (const z of [26, 34, 49, 57]) {
      pair(5, z + 0.5, 1, 0, 'o', 1.0, 'g');
      pair(9, z + 0.5, -1, 0, 'o', 1.0, 'g');
    }
    pair(1, 30.5, 1, 0, 'o', 1.0, 'g');
    pair(1, 53.5, 1, 0, 'o', 1.0, 'g');

    // ---- die Insel: Torbögen an den Brückenköpfen
    soul(38.5, 44);
    soul(42, 30.5);
    soul(C, 57.5);
    // (die Fackeln brennen auf der Inselseite der Bögen – außen hängen die Banner)
    pair(40, 41.5, 1, 0, 'o', 1.0);
    pair(40, 46.5, 1, 0, 'o', 1.0);
    pair(39.5, 32, 0, 1, 'o', 1.0);
    pair(44.5, 32, 0, 1, 'o', 1.0);
    pair(49.5, 56, 0, -1, 'o', 1.0);

    // ---- Süden: Baldachine auf dem Knochenfeld, die Torhalle, Fackeln an der Kraterwand
    soul(30, 73);
    soul(10, 72);
    soul(22, 85);
    pair(47.5, 90, 0, -1, 'o', 1.1);
    pair(49.5, 85, 0, 1, 'o', 1.1);
    pair(9.5, 90, 0, -1, 'o');
    pair(19.5, 90, 0, -1, 'o');
    pair(27.5, 90, 0, -1, 'o');
    pair(36.5, 90, 0, -1, 'o');
    pair(1, 68.5, 1, 0, 'o');
    pair(1, 77.5, 1, 0, 'o');
    pair(1, 85.5, 1, 0, 'o');
    return L;
  },
  props: (a) => {
    const P: PropDef[] = [];
    const W = a.w;
    const C = W / 2;
    /** Boden – oder die Oberkante des Blocks, der hier steht */
    const top = (x: number, z: number): number => {
      const c = HELL_CELLS[hellAt(Math.floor(x), Math.floor(z))];
      return a.baseAt(x, z) + (c?.solid ? c.height : c?.lava ? -LAVA_DEPTH : 0);
    };
    /** steht frei – nur hier, ohne Spiegelbild */
    const one = (sprite: string, x: number, z: number, w: number, o: Partial<PropDef> = {}): void => {
      P.push({ sprite, x, y: top(x, z), z, w, ...o });
    };
    /** steht frei, samt Spiegelbild in der Osthälfte */
    const put = (sprite: string, x: number, z: number, w: number, o: Partial<PropDef> = {}): void => {
      one(sprite, x, z, w, o);
      if (x !== C) one(sprite, W - x, z, w, { ...o, phase: (o.phase ?? 0) + 1.7 });
    };
    /**
     * An einer Wand: (x, z) ist die Mitte auf der Wandfläche, y die Unterkante (bei `hang` die
     * Oberkante), `from` die Himmelsrichtung, aus der man draufschaut.
     */
    const on = (sprite: string, x: number, y: number, z: number, w: number, from: 'n' | 's' | 'w' | 'e', o: Partial<PropDef> = {}): void => {
      // ein Haar vor der Wand, damit nichts flimmert
      const e = 0.03;
      if (from === 's') P.push({ sprite, x, y, z: z + e, w, face: [1, 0], ...o });
      else if (from === 'n') P.push({ sprite, x, y, z: z - e, w, face: [-1, 0], ...o });
      else if (from === 'w') P.push({ sprite, x: x - e, y, z, w, face: [0, 1], ...o });
      else P.push({ sprite, x: x + e, y, z, w, face: [0, -1], ...o });
    };
    /** dasselbe samt Spiegelbild */
    const on2 = (sprite: string, x: number, y: number, z: number, w: number, from: 'n' | 's' | 'w' | 'e', o: Partial<PropDef> = {}): void => {
      on(sprite, x, y, z, w, from, o);
      on(sprite, W - x, y, z, w, from === 'w' ? 'e' : from === 'e' ? 'w' : from, { ...o, phase: (o.phase ?? 0) + 1.3 });
    };
    /** hängt von der Decke (nur hier, ohne Spiegelbild) */
    const hang = (sprite: string, x: number, z: number, w: number, ceil: number): void => {
      P.push({ sprite, x, y: a.baseAt(x, z) + ceil, z, w, hang: true });
    };
    /** Banner an einer Wand, das im heißen Wind weht */
    const banner = (x: number, y: number, z: number, from: 'n' | 's' | 'w' | 'e', w = 0.7): void => on2('hfahne', x, y, z, w, from, { hang: true, frames: 3, rate: 4, wind: true, phase: x * 1.7 + z });
    /** Schädel auf dem Pfahl */
    const stake = (x: number, z: number, kind = 0): void => put('hpfahl' + kind, x, z, 0.44);
    /** Knochenhand, die aus Asche oder Glut greift */
    const grasp = (x: number, z: number): void => put('hhand', x, z, 0.5, { frames: 2, rate: 0.9, phase: x * 0.9 + z * 0.4 });
    /** Schwefeldampf über einem Krater */
    const fume = (x: number, z: number): void => {
      for (const fx of [x, W - x]) P.push({ sprite: '', x: fx, y: a.baseAt(fx, z) - 0.1, z, w: 0, emit: 'fume' });
    };

    // ---- die Rippen des Titanen wölben sich über den Weg vom Tor zum Südsteg; sein Schädel liegt im Feld
    for (const z of [68, 72, 76, 80]) {
      P.push({ sprite: 'hrippe', x: 49.07, y: top(47.5, z + 0.5), z: z + 0.5, w: 4.2, face: [1, 0], far: true });
      P.push({ sprite: 'hrippe', x: W - 49.07, y: top(47.5, z + 0.5), z: z + 0.5, w: 4.2, face: [-1, 0], far: true });
    }
    one('hschaedel', 35, 74.5, 3.6, { far: true, glow: 0.12 });
    // im Osten stecken an seiner Stelle Pfähle im Knochenhaufen
    one('hpfahl1', 68.6, 74.5, 0.5);
    one('hpfahl0', 69.4, 74.4, 0.5);

    // ---- Pfähle mit Schädeln säumen die Wege
    stake(45.4, 70.5);
    stake(45.4, 74.5, 1);
    stake(45.4, 78.5);
    stake(48.4, 82.6, 1);
    stake(23.4, 41.6);
    stake(23.4, 46.4, 1);
    stake(15.5, 23.6);
    stake(22.4, 22.6, 1);
    stake(39.4, 66.6, 1);
    stake(16.5, 74.4);
    stake(27.5, 82.5);
    stake(6.5, 80.5, 1);
    stake(44.5, 20.5);
    stake(29.4, 20.5, 1);
    stake(46.5, 1.5);
    stake(13.4, 1.5, 1);

    // ---- Hände greifen aus der Glut am Ufer und aus der Asche des Knochenfelds
    grasp(30.5, 41.4);
    grasp(33.6, 46.5);
    grasp(28.5, 36.5);
    grasp(29.6, 53.5);
    grasp(38.5, 60.4);
    grasp(45.5, 27.5);
    grasp(47.5, 61.5);
    grasp(25.5, 69.5);
    grasp(37.5, 76.5);
    grasp(21.5, 73.6);
    grasp(42.5, 71.5);
    grasp(18.5, 79.4);

    // ---- Banner der Hölle: an der Torhalle, an den Torbögen der Insel, am Tempel
    banner(49.5, 2.7, 84, 'n', 0.8);
    banner(46.5, 2.7, 84, 'n', 0.8);
    banner(37, 1.95, 41.5, 'w');
    banner(37, 1.95, 46.5, 'w');
    banner(39.5, 1.95, 29, 'n');
    banner(44.5, 1.95, 29, 'n');
    banner(49.5, 1.95, 59, 's');
    banner(14.5, 3.95, 13, 's');
    banner(23.5, 3.95, 13, 's');
    banner(14, 3.6, 41.5, 'e', 0.8);
    banner(14, 3.6, 46.5, 'e', 0.8);

    // ---- die Seelenschmiede im Westen: Ambosse, an denen noch Klingen glühen, Ketten von der Decke
    one('hamboss', 6.5, 28.5, 1.0, { glow: 0.3 });
    one('hamboss', 7.5, 36.4, 1.0, { glow: 0.3 });
    one('hamboss', 6.5, 51.5, 1.0, { glow: 0.3 });
    one('hamboss', 10.5, 47.6, 1.0, { glow: 0.3 });
    for (const [x, z] of [
      [6.5, 31.5],
      [7.5, 39.5],
      [6.5, 48.4],
      [7.5, 55.5],
      [2.5, 28.5],
      [10.5, 32.5],
      [2.5, 58.5],
    ]) hang('hkette', x, z, 0.25, PFUHL_H);
    // ---- der Kerker im Osten: Käfige unter der Decke, Gerippe in Ketten an den Wänden
    for (const [x, z] of [
      [97.5, 28.5],
      [96.5, 36.5],
      [97.5, 51.5],
      [96.5, 55.5],
      [101.5, 31.5],
      [93.5, 47.6],
    ]) hang('hkaefig', x, z, 0.72, PFUHL_H);
    for (const z of [27.5, 32.5, 36.5, 51.5, 55.5]) on('hgerippe', 103, 0.5, z, 0.8, 'w');
    on('hgerippe', 91, 0.5, 33.5, 0.8, 'e');
    on('hgerippe', 91, 0.5, 49.5, 0.8, 'e');

    // ---- Schwefeldampf über Kratern und Gruben
    fume(17.5, 36.5);
    fume(21.5, 50.5);
    fume(15.5, 53.5);
    fume(21.5, 31.5);
    fume(37.5, 70.5);
    fume(18.5, 77.5);
    fume(5.5, 65.5);
    fume(4.5, 78.5);
    fume(9.5, 84.5);
    fume(33.5, 80.5);
    fume(24.5, 68.5);
    fume(41.5, 84.5);

    // ---- über dem Altar steigt eine Säule aus Licht in die schwarze Sonne
    P.push({ sprite: '', x: C, y: 2.5, z: 44, w: 0.8, h: 16, role: 'shaft', tint: [1.0, 0.3, 0.1], glow: 2, far: true });
    return P;
  },
  strings: (a) => {
    // Glutketten: von den Nadeln an den Ecken der Insel hinab zu den Feuerschalen der Pyramide
    const W = a.w;
    const coal: RGB[] = [
      [1.0, 0.45, 0.1],
      [1.0, 0.24, 0.06],
      [1.0, 0.62, 0.2],
    ];
    const S: StringDef[] = [];
    for (const [nx, nz, bx, bz] of [
      [38.6, 30.6, 42.5, 34.5],
      [38.6, 57.4, 42.5, 53.5],
    ]) {
      S.push({ ax: nx, ay: 8.5, az: nz, bx, by: 2.3, bz, bulbs: 7, sag: 1.1, cols: coal });
      S.push({ ax: W - nx, ay: 8.5, az: nz, bx: W - bx, by: 2.3, bz, bulbs: 7, sag: 1.1, cols: coal });
    }
    return S;
  },
};

// ---------------------------------------------------------------- Das Tech-Labor

const LAB_W = 96;
const LAB_D = 76;
/** Deckenhöhen: Hallen, Korridore (gerade hoch genug für den Fürsten), Nebenlabore und Nischen */
const LAB_H = 4;
const LAB_CORR_H = 2.5;
const LAB_SIDE_H = 3;

/** Deckenlicht: Korridore, Brutkammer, Rechenzentrum, Generatorhalle, Schleuse und Labore */
const LAB_WHITE: RGB = [0.62, 0.86, 1.0];
const LAB_GREEN: RGB = [0.42, 1.0, 0.6];
const LAB_BLUE: RGB = [0.3, 0.74, 1.0];
const LAB_AMBER: RGB = [1.0, 0.7, 0.28];
const LAB_PALE: RGB = [0.9, 0.94, 1.0];

interface LabLamp {
  x: number;
  z: number;
  ceil: number;
  col: RGB;
  radius: number;
  broken: boolean;
}

interface LabPlan {
  map: string[];
  tanks: TankDef[];
  lasers: LaserDef[];
  lamps: LabLamp[];
  /** Zellen, in deren Decke eine Leuchte sitzt */
  lampCells: Set<number>;
  /** Sektorschilder: Wandzelle -> Textur */
  marks: Map<number, number>;
}

/**
 * Der Grundriss des Labors entsteht aus Rechtecken statt aus getippten Zeilen: eine Kernhalle mit
 * Lichthof, vier große Hallen an den Enden langer Hauptkorridore, ein Ring aus Nebenkorridoren
 * außen herum, dazwischen vier Nebenlabore. Alles ist an beiden Achsen gespiegelt.
 *
 *   # Wand          h Halle (hoch)         c Korridor            l Nebenlabor, Nische
 *   . Lichthof      : Runenring            B Altar               = Schwelle einer Laserschranke
 *   g Gitterrost    z Warnstreifen         P Stütze              O Reaktorsäule
 *   S Serverschrank (im Osten: Generator)  t Labortisch          T Sockel eines Versuchstanks
 *   W Brutbehälter in der Wand             D Schott
 */
function planLab(): LabPlan {
  const W = LAB_W,
    D = LAB_D;
  const g: string[][] = [];
  for (let z = 0; z < D; z++) g.push(new Array<string>(W).fill('#'));
  const box = (x0: number, z0: number, x1: number, z1: number, ch: string): void => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) g[z][x] = ch;
  };
  /** ... samt Spiegelbild in der Osthälfte */
  const sym = (x0: number, z0: number, x1: number, z1: number, ch: string): void => {
    box(x0, z0, x1, z1, ch);
    box(W - 1 - x1, z0, W - 1 - x0, z1, ch);
  };
  /** ... in allen vier Vierteln */
  const quad = (x0: number, z0: number, x1: number, z1: number, ch: string): void => {
    sym(x0, z0, x1, z1, ch);
    sym(x0, D - 1 - z1, x1, D - 1 - z0, ch);
  };

  const tanks: TankDef[] = [];
  const tank = (x: number, z: number, kind: number): void => {
    g[z][x] = 'T';
    tanks.push({ x: x + 0.5, z: z + 0.5, kind });
  };
  const lamps: LabLamp[] = [];
  const lampCells = new Set<number>();
  /** Leuchte in der Decke über den Zellen (x0..x1, z0..z1) */
  const lamp = (x0: number, z0: number, x1: number, z1: number, ceil: number, col: RGB, radius: number, broken = false): void => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) lampCells.add(z * W + x);
    lamps.push({ x: (x0 + x1 + 1) / 2, z: (z0 + z1 + 1) / 2, ceil, col, radius, broken });
  };
  const marks = new Map<number, number>();
  const mark = (x: number, z: number, tex: number): void => {
    marks.set(z * W + x, tex);
  };

  // ---- Kernhalle, darin der Lichthof mit dem Altar
  box(38, 30, 57, 45, 'h');
  box(43, 33, 52, 42, '.');
  box(45, 35, 50, 40, ':');
  box(46, 36, 49, 39, '.');
  box(47, 37, 48, 38, 'B');
  quad(40, 32, 41, 33, 'O');
  // ---- die vier großen Hallen: Brutkammer (Nord), Schleuse (Süd), Rechenzentrum (West), Generatorhalle (Ost)
  box(30, 3, 65, 13, 'h');
  box(30, 62, 65, 72, 'h');
  sym(3, 24, 15, 51, 'h');
  // ---- Hauptkorridore: vier Zellen breit, von der Kernhalle in jede Himmelsrichtung
  box(46, 14, 49, 29, 'c');
  box(46, 46, 49, 61, 'c');
  sym(16, 36, 37, 39, 'c');
  // ---- Ringkorridore: drei Zellen breit, außen herum von Halle zu Halle
  quad(8, 7, 29, 9, 'c');
  quad(8, 10, 10, 23, 'c');
  // ... mit einer Lagernische an jeder Ecke
  quad(4, 4, 7, 9, 'l');
  // ---- Nebenlabore: eine Tür zum Hauptkorridor, ein Durchgang zur Kernhalle
  quad(38, 17, 44, 24, 'l');
  quad(45, 20, 45, 21, 'l');
  quad(38, 25, 39, 29, 'l');
  quad(40, 20, 42, 21, 't');

  // ---- Brutkammer: Brutbehälter in der Nordwand, davor ein Gitterrost; Stützen, Seziertische
  for (const x of [33, 38, 43]) sym(x, 2, x + 1, 2, 'W');
  box(31, 3, 64, 3, 'g');
  for (const x of [36, 43]) for (const z of [6, 10]) quad(x, z, x, z, 'P');
  sym(38, 8, 41, 8, 't');
  // ---- Schleuse: das Schott in der Südwand, Warnstreifen davor
  box(46, 73, 49, 73, 'D');
  box(45, 71, 50, 72, 'z');
  // ---- Rechenzentrum und Generatorhalle: Schrankreihen mit Gängen dazwischen
  for (const x of [5, 12]) for (const z of [27, 44]) sym(x, z, x + 1, z + 4, 'S');
  sym(5, 35, 6, 40, 'S');

  // ---- Versuchstanks: 0 = Kryo, 1 = Tesla, 2 = Plasma, 3 = Sog
  tank(44, 31, 0);
  tank(51, 31, 1);
  tank(44, 44, 2);
  tank(51, 44, 3);
  tank(33, 8, 3);
  tank(62, 8, 0);
  tank(33, 67, 2);
  tank(62, 67, 1);
  tank(9, 33, 0);
  tank(9, 42, 1);
  tank(86, 33, 1);
  tank(86, 42, 2);
  tank(38, 17, 3);
  tank(57, 17, 2);
  tank(38, 58, 1);
  tank(57, 58, 0);
  tank(5, 5, 2);
  tank(90, 5, 3);
  tank(5, 70, 0);
  tank(90, 70, 2);

  // ---- Laserschranken: Schwellen quer durch die Korridore
  for (const z of [17, 26]) {
    box(46, z, 49, z, '=');
    box(46, D - 1 - z, 49, D - 1 - z, '=');
  }
  for (const x of [20, 27, 34]) sym(x, 36, x, 39, '=');
  for (const x of [15, 23]) quad(x, 7, x, 9, '=');
  for (const z of [14, 19]) quad(8, z, 10, z, '=');
  const lasers: LaserDef[] = [];
  const seen = new Set<number>();
  for (let z = 0; z < D; z++) {
    for (let x = 0; x < W; x++) {
      if (g[z][x] !== '=' || seen.has(z * W + x)) continue;
      const across = g[z][x + 1] === '=';
      let n = 0;
      while (g[z + (across ? 0 : n)]?.[x + (across ? n : 0)] === '=') {
        seen.add((z + (across ? 0 : n)) * W + x + (across ? n : 0));
        n++;
      }
      const phase = (lasers.length * 0.37) % 1;
      lasers.push(across ? { ax: x, az: z + 0.5, bx: x + n, bz: z + 0.5, phase } : { ax: x + 0.5, az: z, bx: x + 0.5, bz: z + n, phase });
    }
  }

  // ---- Deckenleuchten
  for (const z of [15, 22, 28]) {
    lamp(47, z, 48, z, LAB_CORR_H, LAB_WHITE, 5.8);
    lamp(47, D - 1 - z, 48, D - 1 - z, LAB_CORR_H, LAB_WHITE, 5.8);
  }
  for (const x of [17, 24, 31, 36]) {
    lamp(x, 37, x, 38, LAB_CORR_H, LAB_WHITE, 5.8);
    lamp(W - 1 - x, 37, W - 1 - x, 38, LAB_CORR_H, LAB_WHITE, 5.8);
  }
  // Ringkorridore: je Viertel eine Leuchte mit Wackelkontakt
  for (const fx of [0, 1]) {
    for (const fz of [0, 1]) {
      const X = (x: number): number => (fx ? W - 1 - x : x),
        Z = (z: number): number => (fz ? D - 1 - z : z);
      const one = (x: number, z: number, broken = false): void => lamp(X(x), Z(z), X(x), Z(z), LAB_CORR_H, LAB_WHITE, 5.6, broken);
      for (const x of [13, 19, 26]) one(x, 8, x === 19 && fx !== fz);
      one(9, 8);
      for (const z of [13, 18, 22]) one(9, z, z === 18 && fx === fz);
      // Lagernische: gelbes Warnlicht
      lamp(X(6), Z(7), X(6), Z(7), LAB_SIDE_H, LAB_AMBER, 5.2);
      // Nebenlabor
      lamp(X(41), Z(20), X(41), Z(21), LAB_SIDE_H, LAB_PALE, 7.5);
    }
  }
  for (const x of [32, 39, 47, 55, 62]) {
    lamp(x, 7, x + 1, 8, LAB_H, LAB_GREEN, 9.5);
    lamp(x, 67, x + 1, 68, LAB_H, LAB_PALE, 9.5);
  }
  for (const z of [26, 32, 37, 42, 48]) {
    lamp(9, z, 10, z + 1, LAB_H, LAB_BLUE, 8.8);
    lamp(85, z, 86, z + 1, LAB_H, LAB_AMBER, 8.8);
  }
  lamp(47, 31, 48, 31, LAB_H, LAB_WHITE, 7);
  lamp(47, 44, 48, 44, LAB_H, LAB_WHITE, 7);
  lamp(40, 37, 40, 38, LAB_H, LAB_WHITE, 7);
  lamp(55, 37, 55, 38, LAB_H, LAB_WHITE, 7);

  // ---- Sektorschilder neben den Mündungen: sie nennen, wohin der Weg führt
  for (const x of [45, 50]) {
    mark(x, 29, T.LAB_MARK_N);
    mark(x, 46, T.LAB_MARK_S);
  }
  for (const z of [35, 40]) {
    mark(37, z, T.LAB_MARK_W);
    mark(58, z, T.LAB_MARK_E);
  }
  for (const z of [6, 10, 65, 69]) {
    mark(29, z, T.LAB_MARK_W);
    mark(66, z, T.LAB_MARK_E);
  }
  for (const x of [7, 11, 84, 88]) {
    mark(x, 23, T.LAB_MARK_N);
    mark(x, 52, T.LAB_MARK_S);
  }

  return { map: g.map((r) => r.join('')), tanks, lasers, lamps, lampCells, marks };
}

const LAB = planLab();
const labAt = (x: number, z: number): string => LAB.map[z]?.[x] ?? '#';
const LAB_OPEN = 'hcl.:=gz';
const labOpen = (x: number, z: number): boolean => LAB_OPEN.includes(labAt(x, z));

/** Sockel der Wände: Stahlplatten mit Lichtband, hier und da Lüftung oder eine Konsole; an den Schranken die Sender */
const labBase = (x: number, z: number, dx: number, dz: number): number => {
  const f = labAt(x - dx, z - dz);
  if (f === '=') return T.LAB_EMITTER;
  const r = h2(x * 3 + 1, z * 5 + 2);
  if (f === 'c') return r < 0.16 ? T.LAB_WALL2 : T.LAB_WALL;
  return r < 0.11 ? T.LAB_MONITOR : r < 0.3 ? T.LAB_WALL2 : T.LAB_WALL;
};
/** ... darüber helle Verkleidung: Sektorschilder an den Mündungen, Sichtfenster, in den Hallen ein Lichtband */
const labMid = (x: number, z: number, dx: number, dz: number): number => {
  const f = labAt(x - dx, z - dz);
  if (f === '=') return T.LAB_EMITTER;
  const m = LAB.marks.get(z * LAB_W + x);
  if (m !== undefined) return m;
  const r = h2(x * 7 + 3, z * 3 + 5);
  if (f === 'c') return r < 0.09 ? T.LAB_WINDOW : T.LAB_MID;
  return r < 0.12 ? T.LAB_WINDOW : r < 0.46 ? T.LAB_STRIP : T.LAB_MID;
};
const labHigh = (x: number, z: number): number => (h2(x * 5 + 9, z * 11 + 1) < 0.3 ? T.LAB_PIPES : T.LAB_TOP);
const labHallFloor = (x: number, z: number): number => {
  const r = h2(x + 2, z + 19);
  return r < 0.62 ? T.LAB_FLOOR : r < 0.92 ? T.LAB_FLOOR2 : T.LAB_FLOOR3;
};
/** Korridorboden: an den Rändern läuft eine Leitlinie mit */
const labCorrFloor = (x: number, z: number): number => {
  const wx = !labOpen(x - 1, z) || !labOpen(x + 1, z),
    wz = !labOpen(x, z - 1) || !labOpen(x, z + 1);
  return wx && !wz ? T.LAB_LANE_NS : wz && !wx ? T.LAB_LANE_EW : T.LAB_CORR;
};
const labCeil = (x: number, z: number): number => (LAB.lampCells.has(z * LAB_W + x) ? T.LAB_CEIL_LAMP : h2(x + 31, z + 7) < 0.06 ? T.LAB_CEIL_VENT : T.LAB_CEIL);

/** Wand in voller Höhe; `low` und `mid` ersetzen die unteren beiden Felder */
const labWall = (low: Tex = labBase, mid: Tex = labMid): CellType => ({
  solid: true,
  height: LAB_H,
  ceil: 0,
  segs: [
    { y0: 0, y1: 1, tex: low },
    { y0: 1, y1: 2, tex: mid },
    { y0: 2, y1: 3, tex: T.LAB_TOP },
    { y0: 3, y1: LAB_H, tex: labHigh },
  ],
});
/** Sturz über einer Korridormündung, von der höheren Halle aus gesehen */
const OVER_CORR: Seg[] = [
  { y0: LAB_CORR_H, y1: 3, tex: T.LAB_LINTEL },
  { y0: 3, y1: LAB_H, tex: T.LAB_TOP },
];
const labCorr = (floorTex: Tex): CellType => ({ solid: false, height: 0, ceil: LAB_CORR_H, floorTex, ceilTex: labCeil, shade: 0.14, lintel: OVER_CORR });
const labHall = (floorTex: Tex): CellType => ({ solid: false, height: 0, ceil: LAB_H, floorTex, ceilTex: labCeil, shade: 0.55 });

const LAB_CELLS: Record<string, CellType> = {
  '#': labWall(),
  // Brutbehälter in der Wand, das Schott der Schleuse
  W: labWall(T.LAB_TANK, T.LAB_TANK2),
  D: labWall(T.LAB_DOOR, T.LAB_DOOR2),
  P: {
    solid: true,
    height: LAB_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.LAB_PILLAR },
      { y0: 1, y1: LAB_H, tex: T.LAB_PILLAR_TOP },
    ],
  },
  O: {
    solid: true,
    height: LAB_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.LAB_CORE },
      { y0: 1, y1: LAB_H, tex: T.LAB_CORE2 },
    ],
  },
  // Schränke: im Westen Server, im Osten Generatoren – zwei Schritt hoch, sie nehmen Sicht und Schüsse
  S: {
    solid: true,
    height: 2,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: (x) => (x < LAB_W / 2 ? T.LAB_SERVER : T.LAB_GEN) },
      { y0: 1, y1: 2, tex: (x) => (x < LAB_W / 2 ? T.LAB_SERVER2 : T.LAB_GEN2) },
    ],
    roofTex: labCeil,
  },
  // Labortisch und Tanksockel: ein halber Schritt hoch – man schießt darüber hinweg
  t: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.LAB_BENCH }], topTex: T.LAB_BENCH_TOP, roofTex: labCeil, shade: 0.45 },
  T: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.LAB_SOCKET }], topTex: T.LAB_SOCKET_TOP, roofTex: labCeil, shade: 0.45 },
  B: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.LAB_SOCKET }], topTex: T.LAB_SOCKET_TOP },
  h: labHall(labHallFloor),
  g: labHall(T.LAB_GRATE),
  z: labHall(T.LAB_HAZARD),
  c: labCorr(labCorrFloor),
  '=': labCorr(T.LAB_HAZARD),
  l: {
    solid: false,
    height: 0,
    ceil: LAB_SIDE_H,
    floorTex: (x, z) => (h2(x + 23, z + 3) < 0.7 ? T.LAB_FLOOR2 : T.LAB_FLOOR),
    ceilTex: labCeil,
    shade: 0.38,
    lintel: [{ y0: LAB_SIDE_H, y1: LAB_H, tex: T.LAB_LINTEL }],
  },
  // Lichthof: der einzige Ort unter freiem Himmel
  '.': { solid: false, height: 0, ceil: 0, floorTex: (x, z) => ((x + z) & 1 ? T.LAB_FLOOR3 : T.LAB_FLOOR), shade: 1 },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.LAB_RUNE, shade: 1 },
};

const LABOR: ArenaDef = {
  id: 'labor',
  name: 'DAS TECH-LABOR',
  where: 'IM TECH-LABOR',
  unlockMinutes: 3,
  cells: LAB_CELLS,
  map: LAB.map,
  tanks: LAB.tanks,
  lasers: LAB.lasers,
  lintelTex: T.LAB_LINTEL,
  rimTex: T.LAB_SOCKET,
  capTex: T.LAB_SOCKET_TOP,
  stacked: true,
  readable: true,
  lightReach: 20,
  // in der Schleuse, vor dem Schott: der Blick geht durch den Südkorridor zur Kernhalle
  start: { x: 48, z: 68.5, yaw: -Math.PI / 2 },
  altar: { x: 48, z: 38 },
  tip: 'TANKS ZERSPRINGEN UNTER BESCHUSS - DER SPRUNG TRÄGT DURCH LASER',
  tipCol: [0.45, 0.95, 1],
  // der Nachschub kommt aus der Nähe: sonst liefe er auf dem langen Weg durch die Gänge reihenweise in die Schranken
  spawnPath: 30,
  // weniger Schädel (die holen die Schranken ohnehin aus der Luft), dafür mehr von allem, was in langen Gängen gefährlich ist
  mix: { skull: 0.8, spitter: 1.3, leaper: 1.25, ringer: 1.2, brute: 1.2, wraith: 1.15 },
  musicKey: 4,
  boss: 'DER MASCHINENFÜRST',
  bossKind: 'tech',
  theme: {
    fog: [0.022, 0.05, 0.072],
    fogDensity: 0.022,
    ambient: [0.2, 0.245, 0.315],
    // das „Mondlicht“ ist hier das Arbeitslicht der Hallen: es fällt fast senkrecht von der Decke
    moonDir: [0.24, 0.9, 0.36],
    moonCol: [0.3, 0.37, 0.45],
    glow: [0, 0, 0],
    // über dem Lichthof: Nachthimmel einer Stadt, die nie dunkel wird – Polarlicht in Türkis und Magenta
    sky: {
      top: [0.008, 0.012, 0.04],
      horizon: [0.07, 0.2, 0.3],
      auroraA: [0.1, 0.9, 1.0],
      auroraB: [1.0, 0.22, 0.8],
      moon: [0.7, 0.86, 0.95],
      moonDark: [0.4, 0.56, 0.74],
      halo: [0.16, 0.36, 0.56],
      ridge: [0.012, 0.02, 0.04],
    },
  },
  lights: () => {
    const L: LightDef[] = [];
    const W = LAB_W;
    // Kristall über dem Altar im Lichthof
    L.push({ x: 48, y: 1.5, z: 38, radius: 10, col: VIOLET, sprite: 'crystal', sx: 48, sy: 0.72, sz: 38, phase: 0 });
    for (const l of LAB.lamps) {
      L.push({ x: l.x, y: l.ceil - 0.35, z: l.z, radius: l.radius, col: l.col, sprite: '', sx: l.x, sy: 0, sz: l.z, phase: l.x * 1.3 + l.z * 0.7, mode: l.broken ? 'broken' : 'steady' });
    }
    const shine = (x: number, y: number, z: number, radius: number, col: RGB, k: number, mode: 'steady' | 'blink' = 'steady'): void => {
      L.push({ x, y, z, radius, col: [col[0] * k, col[1] * k, col[2] * k], sprite: '', sx: x, sy: 0, sz: z, phase: x * 0.7 + z, mode });
    };
    // Reaktorsäulen der Kernhalle: ihr Kern glüht
    for (const x of [41, W - 41]) for (const z of [33, LAB_D - 33]) shine(x, 2.1, z, 6, CYAN, 1.1);
    // Brutbehälter in der Nordwand: die Nährlösung schimmert grün in die Halle
    for (const x of [34, 39, 44]) for (const lx of [x, W - x]) shine(lx, 1.2, 3.7, 4.6, LAB_GREEN, 0.85);
    // Warnlicht über dem Schott
    shine(48, 2.3, 72.4, 6, BEACON, 0.9, 'blink');
    return L;
  },
  props: () => {
    const P: PropDef[] = [];
    const W = LAB_W,
      D = LAB_D;
    const one = (sprite: string, x: number, y: number, z: number, w: number, o: Partial<PropDef> = {}): void => {
      P.push({ sprite, x, y, z, w, ...o });
    };
    /**
     * An einer Wand: (x, z) ist die Mitte auf der Wandfläche, y die Unterkante (bei `hang` die
     * Oberkante), `from` die Himmelsrichtung, aus der man draufschaut.
     */
    const on = (sprite: string, x: number, y: number, z: number, w: number, from: 'n' | 's' | 'w' | 'e', o: Partial<PropDef> = {}): void => {
      // ein Haar vor der Wand, damit nichts flimmert
      const e = 0.03;
      if (from === 's') P.push({ sprite, x, y, z: z + e, w, face: [1, 0], ...o });
      else if (from === 'n') P.push({ sprite, x, y, z: z - e, w, face: [-1, 0], ...o });
      else if (from === 'w') P.push({ sprite, x: x - e, y, z, w, face: [0, 1], ...o });
      else P.push({ sprite, x: x + e, y, z, w, face: [0, -1], ...o });
    };
    const steam = (x: number, y: number, z: number): void => {
      P.push({ sprite: '', x, y, z, w: 0, emit: 'steam' });
    };

    // ---- Warnschilder vor jeder Laserschranke: eines je Richtung, aus der man kommt
    for (const l of LAB.lasers) {
      if (l.az === l.bz) {
        // die Schranke liegt quer in einem Korridor, der von Nord nach Süd läuft
        on('labwarn', l.ax, 1.2, l.az - 1, 0.5, 'e');
        on('labwarn', l.bx, 1.2, l.az + 1, 0.5, 'w');
      } else {
        on('labwarn', l.ax - 1, 1.2, l.az, 0.5, 's');
        on('labwarn', l.ax + 1, 1.2, l.bz, 0.5, 'n');
      }
    }

    // ---- Brutkammer: Warnzeichen zwischen den Behältern, auf den Seziertischen liegt, woran gearbeitet wird
    for (const x of [36.5, 41.5, W - 36.5, W - 41.5]) on('labbio', x, 1.25, 3, 0.47, 's');
    one('labkadaver', 39.1, 0.5, 8.5, 0.94);
    one('labarm', 41.1, 0.5, 8.4, 0.875);
    one('labkolben', 54.9, 0.5, 8.5, 0.56, { frames: 2, rate: 2.2 });
    one('labkadaver', 56.8, 0.5, 8.5, 0.94);
    one('labholo', 47.5, 0, 4.6, 0.5, { frames: 3, rate: 5, glow: 1 });
    one('labholo', 48.5, 0, 4.6, 0.5, { frames: 3, rate: 5, glow: 1, phase: 1.4 });
    steam(31.5, 0, 3.5);
    steam(64.5, 0, 3.5);

    // ---- Nebenlabore: auf jedem Tisch steht etwas anderes
    const island: [string, number, number, Partial<PropDef>][][] = [
      [
        ['labkolben', 40.6, 0.56, { frames: 2, rate: 2 }],
        ['labarm', 42.2, 0.875, {}],
      ],
      [
        ['labkadaver', 41.2, 0.94, {}],
        ['labkolben', 42.5, 0.56, { frames: 2, rate: 2.6, phase: 0.6 }],
      ],
      [
        ['labholo', 40.7, 0.5, { frames: 3, rate: 5, glow: 1 }],
        ['labkadaver', 41.9, 0.94, {}],
      ],
      [
        ['labarm', 40.8, 0.875, {}],
        ['labholo', 42.3, 0.5, { frames: 3, rate: 5, glow: 1, phase: 2 }],
      ],
    ];
    island.forEach((items, k) => {
      const east = k & 1,
        south = k >> 1;
      for (const [sprite, x, w, o] of items) one(sprite, east ? W - x : x, 0.5, south ? D - 21 : 21, w, o);
    });

    // ---- Rechenzentrum: Hologramme über der mittleren Schrankreihe; Generatorhalle: Teslaspulen auf den Blöcken
    for (const z of [36.5, 39.5]) one('labholo', 6, 2, z, 0.5, { frames: 3, rate: 5, glow: 1, phase: z });
    for (const x of [83, 90]) for (const z of [29.5, 46.5]) one('labspule', x, 2, z, 0.8, { frames: 3, rate: 11, glow: 1, phase: x + z });
    one('labspule', 90, 2, 38, 0.8, { frames: 3, rate: 11, glow: 1, phase: 0.5 });
    for (const z of [26, 50]) {
      on('labvolt', 93, 1.25, z, 0.5, 'w');
      on('labvolt', 80, 1.25, z, 0.5, 'e');
    }

    // ---- Schleuse: Fässer neben dem Schott und an den Wänden
    for (const [x, z] of [
      [44.4, 72.3],
      [43.6, 72.5],
      [51.7, 72.4],
      [31, 71.6],
      [31.7, 72.3],
      [64.6, 63.2],
    ]) {
      one('labfass', x, 0, z, 0.44);
    }
    on('labwarn', 45.5, 1.25, 73, 0.5, 'n');
    on('labwarn', 50.5, 1.25, 73, 0.5, 'n');

    // ---- Lagernischen: Fässer; Ringkorridore: loses Kabel von der Decke, Dampf aus den Schächten
    for (const fx of [0, 1]) {
      for (const fz of [0, 1]) {
        const X = (x: number): number => (fx ? W - x : x),
          Z = (z: number): number => (fz ? D - z : z);
        one('labfass', X(4.5), 0, Z(8.5), 0.44);
        one('labfass', X(5.2), 0, Z(9.4), 0.44);
        one('labfass', X(7.4), 0, Z(4.5), 0.44);
        one('labkabel', X(20.5), LAB_CORR_H, Z(7.4), 0.42, { hang: true, frames: 2, rate: 7, phase: fx * 2 + fz });
        one('labkabel', X(8.5), LAB_CORR_H, Z(16.5), 0.42, { hang: true, frames: 2, rate: 6, phase: fx + fz * 3 });
        steam(X(10.5), 0, Z(21.5));
        steam(X(27.5), 0, Z(9.5));
      }
    }
    // ... und in den Hauptkorridoren
    one('labkabel', 46.4, LAB_CORR_H, 23.5, 0.42, { hang: true, frames: 2, rate: 6 });
    one('labkabel', 49.6, LAB_CORR_H, D - 23.5, 0.42, { hang: true, frames: 2, rate: 7, phase: 1 });
    one('labkabel', 30.5, LAB_CORR_H, 36.4, 0.42, { hang: true, frames: 2, rate: 6, phase: 2 });
    one('labkabel', W - 30.5, LAB_CORR_H, 39.6, 0.42, { hang: true, frames: 2, rate: 7, phase: 3 });
    return P;
  },
};

export const ARENAS: ArenaDef[] = [GRUFT, KRYPTA, BEINHAUS, STUFENSTADT, STURMFESTE, FROSTWARTE, HOELLE, LABOR];
