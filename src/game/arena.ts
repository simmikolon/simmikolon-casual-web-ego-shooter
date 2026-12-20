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
   * Was abseits der Brutpforten erscheint (der Spuk, der Langfinger, Nachschub ohne passende
   * Pforte), erscheint höchstens so viele Schritte Fußweg vom Spieler entfernt (0 = egal). Für
   * verwinkelte Arenen, in denen Monster sonst ewig unterwegs wären.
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
   * 'mist' = der Nebelfürst: statt des Fluchrings ruft er die Nebelflut.
   */
  bossKind?: 'ash' | 'bone' | 'tide' | 'storm' | 'frost' | 'hell' | 'tech' | 'mist';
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
  /**
   * Höchstens so viele Lichter der Arena brennen zugleich – die nächsten. Für Arenen mit so vielen
   * Lichtern, dass sonst die 64 des Shaders nicht reichten (der Rest bleibt für Schüsse, Brut und Beute).
   */
  lightBudget?: number;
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
  /**
   * Nebelflut: aus den Zellen mit stehendem Nebel (CellType.mist) quillt er immer wieder hervor und
   * kriecht durch die ganze Arena – nur wo Glut den Boden heizt, hält er sich nicht.
   */
  mistTide?: boolean;
  /**
   * So viele Fallgitter sind in den Wellen 1, 2–3 und danach höchstens unten (Standard: 2, 3, 4) –
   * weitläufige Arenen mit vielen Gittern brauchen mehr, damit der Wechsel auffällt.
   */
  gatesDown?: [number, number, number];
  /** Farbe der Rune auf einer Tür, je nachdem, wo sie steht (Standard: Bernstein) */
  doorCol?: (x: number, z: number) => RGB;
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
  /**
   * Finsternis: hierher dringt kein Himmelslicht (`shade` -1, wenn nicht anders angegeben), und wer
   * hier steht, schaltet von selbst die Taschenlampe ein.
   */
  dark?: boolean;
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
/** Blöcke bis zu dieser Höhe überfliegt, wer hoch genug fliegt (siehe Arena.airBox) – alles Höhere ist eine Mauer */
const FLY_OVER = 1.2;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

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
  /** nur die Mauern (und geschlossene Türen): was auch den aufhält, der durch Gitterstäbe schlüpft */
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
  /**
   * Oberkante niedriger Blöcke (Mäuerchen, Altar, Kisten) über null – über sie fliegt hinweg, wer
   * hoch genug fliegt. Für alles andere 1e9: Mauern, und was erst ein Gitter oder eine Tür versperrt.
   */
  private readonly top: Float32Array;
  /** was Bodenmonster nicht freiwillig betreten: Wände und Glut */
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
    this.hasFlood = def.bossKind === 'tide';
    this.hasStorm = def.storm === true;
    this.hasSnow = def.snow === true;
    this.hasEmbers = def.embers === true;
    this.ice = new Uint8Array(n);
    this.sky = new Uint8Array(n);
    this.dark = new Uint8Array(n);
    this.mist = new Float32Array(n);
    this.mistTint = new Float32Array(n);
    this.mistTop = new Float32Array(n);
    this.mistLit = new Float32Array(n);
    this.mistDist = new Int16Array(n).fill(-1);
    this.mistDry = new Float32Array(n);
    this.doorAt = new Uint8Array(n);
    this.falls = def.falls ?? [];

    const hm = def.heights;
    if (hm && hm.length !== this.h) throw new Error(`Arena ${def.id}: Höhenkarte hat ${hm.length} statt ${this.h} Zeilen`);
    let heights = false,
      shaded = false,
      icy = false,
      dim = false,
      misty = false;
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
        this.top[i] = c.solid && c.height <= FLY_OVER ? b + c.height : 1e9;
        this.wall[i] = this.shot[i] && this.top[i] >= 1e8 ? 1 : 0;
        this.occ[i] = c.solid ? (c.height >= 0.9 ? 255 : 150) : 0;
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
        if (!c.solid && c.ceil === 0) {
          this.sky[i] = 1;
          this.skyCells.push(i);
        }
        if (c.solid && c.rod) this.rods.push({ x: x + 0.5, z: z + 0.5, top: b + c.height, hot: 0 });
        if (this.lava[i]) this.lavaCells.push(i);
        else if (!c.solid && !c.gate && !c.door) {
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
    this.hasGlow2 = this.hasLava && this.hasWater && def.theme.glow2 !== undefined;
    this.hasHeights = heights;
    this.hasShade = shaded;
    this.hasIce = icy;
    this.hasDark = dim;
    this.hasMist = misty;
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
      this.lightMap[i * 4] = this.occ[i];
      this.lightMap[i * 4 + 1] = Math.round(this.glow[i] * 255);
      this.lightMap[i * 4 + 2] = Math.round(this.glow2[i] * 255);
      this.lightMap[i * 4 + 3] = 255;
    }
    this.mesh = this.buildMesh();
    if (this.hasMist) this.buildMist();
    // Türen: erst jetzt, da Räume, Licht und Geometrie stehen – sie beginnen geschlossen
    this.doors = this.findDoors();
    for (const d of this.doors) this.setDoor(d, true);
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
        this.hard[i] = this.shot[i] = this.wall[i] = this.solid[i];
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
      this.walkBlock[i] = this.solid[i] | this.lava[i];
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
    while (head < tail) {
      const i = queue[head++];
      const x = i % w,
        z = (i / w) | 0;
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
        if (c.over !== undefined) overFlanks(x, z, c);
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
        const g = floor[i] + (stair[i] ? STAIR_RISE : 0);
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
          if (field[ni] >= 0 || (solid[ni] && !(door && door[ni]))) continue;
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

  /** Alle freien, zugänglichen Zellen (nie in der Glut) – als Indizes ins Gitter, zum Durchsuchen */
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
  mix: { skull: 1.35, spitter: 1.2, toad: 1.25, pyro: 1.3 },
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
  mix: { skull: 1.3, wraith: 1.3, revenant: 1.4 },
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
  mix: { skull: 1.2, leaper: 1.15, bat: 1.2 },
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
  mix: { skull: 1.2, leaper: 1.2, wraith: 1.15, banshee: 1.3 },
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
  mix: { skull: 1.3, bloater: 1.2, brute: 1.12, spitter: 1.1, toad: 1.1, basilisk: 1.15, flayer: 1.25, imp: 1.3, pyro: 1.5, bat: 1.6 },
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

// ---------------------------------------------------------------- Die Nebelklamm

const KL_W = 128;
const KL_D = 104;

/** Schein der Leuchtpilze (Gelbgrün, Türkis), des Mondsteins und der Kristalle */
const KL_LIME: RGB = [0.56, 1.0, 0.26];
const KL_TEAL: RGB = [0.16, 0.92, 0.8];
const KL_SILVER: RGB = [0.62, 0.82, 1.0];
const KL_AMETHYST: RGB = [0.72, 0.4, 1.0];
/** Tönung für Tropfsteine im Glutfels */
const KL_SCORCH: RGB = [1.0, 0.62, 0.46];

/**
 * Bereiche der Klamm. Jeder hat sein eigenes Mauerwerk, seinen Boden und seine Höhe – die Wände
 * zeigen jedem Raum das Gesicht, das zu ihm gehört.
 */
const KZ = {
  MAIN: 0,
  PNW: 1,
  PNE: 2,
  PSW: 3,
  PSE: 4,
  GORGE: 5,
  CAVE: 6,
  CRYS: 7,
  SHROOM: 8,
  FORGE: 9,
  GLUT: 10,
  ASH: 11,
  GRAVE: 12,
  MAUS: 13,
  CATA: 14,
  MOON: 15,
  RUNE: 16,
  CORR: 17,
  SHAFT: 18,
} as const;

interface KlZone {
  /** Deckenhöhe (0 = offener Himmel) */
  ceil: number;
  /**
   * Unter freiem Himmel: Höhe der Mauern ringsum – und wie stark ihre Krone zackt. Unter einem Dach:
   * 0 = der Bereich liegt im Gebirge (dessen Höhe gilt), sonst steht er als Gebäude so hoch im Hof.
   */
  wall: number;
  jag: number;
  floor: Tex;
  ceilTex: number;
  /** Gesims über einem niedrigeren Durchgang */
  trim: number;
  /** 1 = Glutfels statt grauem Fels, wo das Gebirge über das Mauerwerk hinauswächst */
  glut: number;
  /** Mauerwerk: Reihe r (0 = unten); `top` = die Krone unter freiem Himmel */
  tex: (r: number, top: boolean, x: number, z: number) => number;
  /** Himmelslicht unter dem Dach (siehe CellType.shade) */
  shade?: number;
  dark?: boolean;
}

/** Grauer Fels der Klamm: Bänder und Fugen, am Fuß Moos, hier und da eine Ader – und Rinnsale */
const klRock = (r: number, top: boolean, x: number, z: number): number => {
  if (top) return T.KL_ROCK_TOP;
  // ein Rinnsal läuft die ganze Wand hinab: die Spalte entscheidet, nicht die Reihe
  if (h2(x * 11 + 5, z * 17 + 9) < 0.085) return T.KL_ROCK_WET;
  const q = h2(x * 7 + r * 13 + 3, z * 5 + r * 3 + 1);
  if (r === 0) return q < 0.3 ? T.KL_ROCK_MOSS : q < 0.64 ? T.KL_ROCK : T.KL_ROCK2;
  return q < 0.07 ? T.KL_ROCK_VEIN : q < 0.56 ? T.KL_ROCK : T.KL_ROCK2;
};
/** Glutfels der Esse: schwarz, von glimmenden Rissen durchzogen */
const klGlutRock = (r: number, top: boolean, x: number, z: number): number => {
  if (top) return T.KL_GLUTROCK_TOP;
  const q = h2(x * 7 + r * 13 + 3, z * 5 + r * 3 + 1);
  return q < 0.13 ? T.KL_GLUTROCK_VEIN : q < 0.6 ? T.KL_GLUTROCK : T.KL_GLUTROCK2;
};
/** Mauerwerk der Höfe: unten Runensteine, darüber Masken, oben der Zinnenkranz */
const klCourt =
  (runeA: number, runeB: number, cren: number, mask: number) =>
  (r: number, top: boolean, x: number, z: number): number => {
    if (top) return cren;
    if (r === 0) {
      const q = h2(x * 3 + 1, z * 5 + 2);
      return q < 0.1 ? runeA : q < 0.2 ? runeB : T.BRICK;
    }
    if (r === 1) return h2(x * 7 + 3, z * 3 + 5) < 0.07 ? mask : T.BRICK2;
    return T.BLOCKS;
  };
/** Gebeinmauern der Gruft und der Finstergänge */
const klBone = (r: number, top: boolean, x: number, z: number): number => (top ? T.KL_CREN_G : r === 0 ? ossBase(x, z) : r === 1 ? T.OSS_BONES : T.OSS_STONE);

const klMoss = (x: number, z: number): number => {
  const r = h2(x + 3, z + 17);
  return r < 0.5 ? T.KL_MOSS_FLOOR : r < 0.84 ? T.KL_MOSS_FLOOR2 : T.KL_MOSS_FLOOR3;
};
const klCave = (x: number, z: number): number => {
  const r = h2(x + 11, z + 7);
  return r < 0.5 ? T.KL_CAVE_FLOOR : r < 0.92 ? T.KL_CAVE_FLOOR2 : T.KL_CAVE_FLOOR3;
};
const klSpore = (x: number, z: number): number => {
  const r = h2(x + 5, z + 23);
  return r < 0.3 ? T.KL_SHROOM_FLOOR : r < 0.52 ? T.KL_SHROOM_FLOOR2 : r < 0.8 ? T.KL_MOSS_FLOOR2 : T.KL_MOSS_FLOOR3;
};
const klEarth = (x: number, z: number): number => {
  const r = h2(x + 13, z + 29);
  return r < 0.52 ? T.KL_EARTH : r < 0.88 ? T.KL_EARTH2 : T.KL_EARTH_BONES;
};
const klAsh = (x: number, z: number): number => (h2(x * 3 + 7, z * 5 + 31) < 0.16 ? hellBones(x, z) : hellAsh(x, z));

const KL_ZONES: KlZone[] = [
  // MAIN – der Altarhof: Mauerwerk und Kreuzgang wie im Klosterhof
  { ceil: 0, wall: 4, jag: 0, floor: floorMix, ceilTex: T.CEIL, trim: T.TRIM, glut: 0, tex: klCourt(T.RUNE_C, T.RUNE_M, T.KL_CREN, T.KL_MASK) },
  // PNW, PNE, PSW, PSE – die vier kleinen Höfe: Brunnen (Türkis), Kristall (Violett), Pilze (Gelbgrün), Feuer (Bernstein)
  { ceil: 0, wall: 4, jag: 0, floor: floorMix, ceilTex: T.CEIL, trim: T.TRIM, glut: 0, tex: klCourt(T.RUNE_C, T.RUNE_C, T.KL_CREN, T.KL_MASK) },
  { ceil: 0, wall: 4, jag: 0, floor: floorMix, ceilTex: T.CEIL, trim: T.TRIM, glut: 0, tex: klCourt(T.KL_RUNE_V, T.RUNE_M, T.KL_CREN, T.KL_MASK) },
  { ceil: 0, wall: 4, jag: 0, floor: floorMix, ceilTex: T.CEIL, trim: T.TRIM, glut: 0, tex: klCourt(T.KL_RUNE_L, T.KL_RUNE_L, T.KL_CREN, T.KL_MASK) },
  { ceil: 0, wall: 4, jag: 0, floor: floorMix, ceilTex: T.CEIL, trim: T.TRIM, glut: 1, tex: klCourt(T.KL_RUNE_A, T.KL_RUNE_A, T.KL_CREN, T.KL_MASK) },
  // GORGE – die Quellklamm: hohe, zackige Felswände, Moos, Runennischen, Leuchtpilze
  {
    ceil: 0,
    wall: 7,
    jag: 2,
    floor: klMoss,
    ceilTex: T.KL_CAVE_CEIL,
    trim: T.KL_ROCK,
    glut: 0,
    tex: (r, top, x, z) => {
      if (!top && r === 0) {
        const q = h2(x * 5 + 2, z * 9 + 4);
        if (q < 0.07) return T.KL_ROCK_RUNE;
        if (q < 0.13) return T.KL_ROCK_FUNGUS;
      }
      return klRock(r, top, x, z);
    },
  },
  // CAVE – Tropfsteinhöhle, Wurzelkeller, Quellgrotte
  { ceil: 3, wall: 0, jag: 0, floor: klCave, ceilTex: T.KL_CAVE_CEIL, trim: T.KL_ROCK, glut: 0, tex: klRock, shade: -0.5 },
  // CRYS – die Kristallgrotte: violette Adern im Fels
  {
    ceil: 3,
    wall: 0,
    jag: 0,
    floor: klCave,
    ceilTex: T.KL_CAVE_CEIL,
    trim: T.KL_ROCK,
    glut: 0,
    shade: -0.45,
    tex: (r, top, x, z) => {
      if (!top) {
        const q = h2(x * 5 + 2 + r * 7, z * 9 + 4);
        if (q < 0.2) return T.KL_ROCK_VEIN_V;
        if (r === 0 && q < 0.3) return T.KL_ROCK_RUNE2;
      }
      return klRock(r, top, x, z);
    },
  },
  // SHROOM – der Pilzhof: Fels, an dem die Leuchtpilze in Konsolen sitzen
  {
    ceil: 0,
    wall: 6,
    jag: 1,
    floor: klSpore,
    ceilTex: T.KL_CAVE_CEIL,
    trim: T.KL_ROCK,
    glut: 0,
    tex: (r, top, x, z) => {
      if (!top && r < 2) {
        const q = h2(x * 5 + 2 + r * 3, z * 9 + 4);
        if (q < 0.26) return T.KL_ROCK_FUNGUS;
        if (r === 0 && q < 0.6) return T.KL_ROCK_MOSS;
      }
      return klRock(r, top, x, z);
    },
  },
  // FORGE – die Glutesse: Basalt wie in der Glutkrypta, unter der Decke ein Glutband
  {
    ceil: 5,
    wall: 0,
    jag: 0,
    floor: ashMix,
    ceilTex: T.VAULT,
    trim: T.EMBER_TRIM,
    glut: 1,
    shade: -0.15,
    tex: (r, top, x, z) => (top ? T.KL_GLUTROCK_TOP : r === 0 ? basaltBase(x, z) : r === 4 ? T.EMBER_TRIM : r > 4 ? klGlutRock(r, false, x, z) : r === 2 && h2(x * 5 + 9, z * 11 + 1) < 0.22 ? T.KL_GLUTROCK_VEIN : basaltMid(x, z)),
  },
  // GLUT – Glutkammer und die Gänge um den Aschehof
  { ceil: 3, wall: 0, jag: 0, floor: ashMix, ceilTex: T.KL_CAVE_CEIL, trim: T.KL_GLUTROCK, glut: 1, tex: klGlutRock, shade: -0.4 },
  // ASH – der Aschehof
  {
    ceil: 0,
    wall: 5,
    jag: 1,
    floor: klAsh,
    ceilTex: T.KL_CAVE_CEIL,
    trim: T.KL_GLUTROCK,
    glut: 1,
    tex: (r, top, x, z) => (!top && r === 0 && h2(x * 5 + 2, z * 9 + 4) < 0.08 ? T.EMBER_RUNE : klGlutRock(r, top, x, z)),
  },
  // GRAVE – die Nebelgräber: Friedhofsmauer mit Totenrunen, Masken und einem Fries aus Gebein
  {
    ceil: 0,
    wall: 4,
    jag: 0,
    floor: klEarth,
    ceilTex: T.OSS_VAULT,
    trim: T.OSS_STONE,
    glut: 0,
    tex: (r, top, x, z) => {
      if (top) return T.KL_CREN_G;
      if (r === 0) return h2(x * 3 + 1, z * 5 + 2) < 0.12 ? T.KL_RUNE_G : T.OSS_STONE;
      if (r === 1) return h2(x * 7 + 3, z * 3 + 5) < 0.09 ? T.KL_MASK_G : T.OSS_STONE;
      return T.OSS_BONES;
    },
  },
  // MAUS – das Mausoleum (ein Gebäude: fünf Reihen hoch); CATA – die Finstergänge. Hier brennt nur die Lampe.
  { ceil: 3, wall: 5, jag: 0, floor: ossFloor, ceilTex: T.OSS_VAULT, trim: T.OSS_STONE, glut: 0, tex: klBone, dark: true },
  { ceil: 2.5, wall: 0, jag: 0, floor: ossFloor, ceilTex: T.OSS_VAULT, trim: T.OSS_STONE, glut: 0, tex: klBone, dark: true },
  // MOON – der Mondhof: bleicher Stein
  { ceil: 0, wall: 4, jag: 0, floor: flags, ceilTex: T.CEIL, trim: T.TOWN_TRIM, glut: 0, tex: (r, top) => (top ? T.KL_CREN_M : r === 0 ? T.TOWN_BLOCKS : T.TOWN_STONE) },
  // RUNE – der Runenhof
  { ceil: 0, wall: 4, jag: 0, floor: floorMix, ceilTex: T.CEIL, trim: T.TRIM, glut: 0, tex: klCourt(T.KL_RUNE_V, T.RUNE_M, T.KL_CREN_V, T.KL_MASK) },
  // CORR – Gänge, Torhaus, Totengräberkammer
  { ceil: 2.5, wall: 0, jag: 0, floor: lane, ceilTex: T.CEIL, trim: T.TRIM, glut: 0, tex: (r, top) => (top ? T.KL_CREN : r === 0 ? T.BLOCKS : T.BRICK2), shade: -0.4 },
  // SHAFT – der Schlot über dem Glutsee der Esse: ein Krater aus Glutfels
  { ceil: 0, wall: 7, jag: 1, floor: ashMix, ceilTex: T.KL_CAVE_CEIL, trim: T.KL_GLUTROCK, glut: 1, tex: klGlutRock },
];

/** Bodenbeläge, die vom Boden des Bereichs abweichen: Runenringe, Stege, Wege */
const KF = { RUNE: 1, BRIDGE: 2, GRATE: 3, OSS: 4, OSSRUNE: 5, ASHRUNE: 6, COBBLE: 7, TOWNRUNE: 8, PUDDLE: 9, MOSS: 10, BONES: 11, PLAZA: 12 } as const;
const KL_FLOORS: Tex[] = [0, T.RUNEFLOOR, T.BRIDGE, T.GRATE, ossFloor, T.OSS_RUNE, T.ASH_RUNE, cobble, T.TOWN_RUNE, T.KL_CAVE_FLOOR3, T.KL_MOSS_FLOOR3, T.KL_EARTH_BONES, floorMix];

/** Was in der Klamm im Weg steht: Pfeiler, Findlinge, Grabmale – und die beiden Kolosse */
interface KlBlock {
  height: number;
  segs: Seg[];
  topTex?: Tex;
  footTex?: number;
}
const KB = {
  PIL: 1,
  PILV: 2,
  TPIL: 3,
  BIG: 4,
  LOW: 5,
  ALTAR: 6,
  WELL: 7,
  BOULDER: 8,
  MOUND: 9,
  ROCK: 10,
  MENHIR: 11,
  MOONSTONE: 12,
  OBSID: 13,
  OSSPIL: 14,
  SARC: 15,
  TOMB: 16,
  BOX: 17,
  TOWER: 18,
  TLOW: 19,
  OBEL: 20,
  BRAZ: 21,
  ROCKPIL: 22,
  GLUTPIL: 23,
  FACEW: 24,
  FACEW_MID: 25,
  FACEL: 26,
  FACEL_MID: 27,
  FALL: 28,
  MAUSW: 29,
  PLINTH: 30,
  STUB: 31,
} as const;

/** Arkadenpfeiler: Schaft, Kapitell unter der Decke, Gesims, darüber der Zinnenkranz des Hofs */
const klPillar = (shaft: number, cap: number, trim: number, cren: number): KlBlock => ({
  height: 4,
  segs: [
    { y0: 0, y1: 1, tex: shaft },
    { y0: 1, y1: 2, tex: cap },
    { y0: 2, y1: 2.5, tex: cap },
    { y0: 2.5, y1: 3, tex: trim },
    { y0: 3, y1: 4, tex: cren },
  ],
});
/** Die Kolosse: vier Zellen breit, fünf Reihen hoch – aus dem Maul stürzt Wasser bzw. Glut */
const klFace = (first: number, fall: number, mid: boolean, x0: number, flip: boolean, height: number, glut: boolean): KlBlock => {
  const segs: Seg[] = [];
  for (let r = 0; r < height; r++) {
    const row = r;
    segs.push({
      y0: r,
      y1: r + 1,
      tex: (x, z) => {
        if (row >= 5) return glut ? klGlutRock(row, row === height - 1, x, z) : klRock(row, row === height - 1, x, z);
        if (row === 0 && mid) return fall;
        return first + (4 - row) * 4 + (flip ? x0 + 3 - x : x - x0);
      },
    });
  }
  return mid ? { height, segs, footTex: fall } : { height, segs };
};

const KL_BLOCKS: KlBlock[] = [
  { height: 0, segs: [] },
  klPillar(T.PILLAR, T.PILLAR_TOP, T.TRIM, T.KL_CREN),
  klPillar(T.PILLAR, T.PILLAR_TOP, T.TRIM, T.KL_CREN_V),
  klPillar(T.TOWN_PILLAR, T.TOWN_PILLAR_TOP, T.TOWN_TRIM, T.KL_CREN_M),
  // BIG: die großen Pfeiler des Altarhofs
  {
    height: 3.5,
    segs: [
      { y0: 0, y1: 1, tex: T.BIGPILLAR },
      { y0: 1, y1: 2, tex: T.BIGPILLAR2 },
      { y0: 2, y1: 3, tex: T.BIGPILLAR2 },
      { y0: 3, y1: 3.5, tex: T.TRIM },
    ],
  },
  { height: 1, segs: [{ y0: 0, y1: 1, tex: T.LOWWALL }], topTex: T.BLOCKS },
  { height: 0.5, segs: [{ y0: 0, y1: 0.5, tex: T.ALTAR }], topTex: T.ALTARTOP },
  { height: 0.6, segs: [{ y0: 0, y1: 0.6, tex: T.KL_WELL }], topTex: T.KL_WELL_TOP },
  { height: 1, segs: [{ y0: 0, y1: 1, tex: T.KL_BOULDER }], topTex: T.KL_BOULDER_TOP },
  // MOUND: Moospolster – darauf stehen Riesenpilze, Bäume, Kristalle
  { height: 0.25, segs: [{ y0: 0, y1: 0.25, tex: T.KL_BOULDER }], topTex: T.KL_MOSS_FLOOR3 },
  // ROCK: Felsnadel
  {
    height: 2,
    segs: [
      { y0: 0, y1: 1, tex: T.KL_ROCK_MOSS },
      { y0: 1, y1: 2, tex: T.KL_ROCK_TOP },
    ],
  },
  {
    height: 2,
    segs: [
      { y0: 0, y1: 1, tex: T.KL_MENHIR },
      { y0: 1, y1: 2, tex: T.KL_MENHIR2 },
    ],
  },
  {
    height: 2,
    segs: [
      { y0: 0, y1: 1, tex: T.KL_MOONSTONE },
      { y0: 1, y1: 2, tex: T.KL_MOONSTONE2 },
    ],
  },
  // OBSID: Obsidiansäulen der Esse, bis unter die Decke
  {
    height: 5,
    segs: [
      { y0: 0, y1: 1, tex: T.OBSIDIAN },
      { y0: 1, y1: 2, tex: T.OBSIDIAN2 },
      { y0: 2, y1: 3, tex: T.OBSIDIAN2 },
      { y0: 3, y1: 4, tex: T.OBSIDIAN2 },
      { y0: 4, y1: 5, tex: T.EMBER_TRIM },
    ],
  },
  {
    height: 3,
    segs: [
      { y0: 0, y1: 1, tex: T.OSS_PILLAR },
      { y0: 1, y1: 2, tex: T.OSS_PILLAR_TOP },
      { y0: 2, y1: 3, tex: T.OSS_PILLAR_TOP },
    ],
  },
  { height: 0.5, segs: [{ y0: 0, y1: 0.5, tex: T.SARC }], topTex: T.SARCTOP },
  { height: 0.5, segs: [{ y0: 0, y1: 0.5, tex: T.KL_TOMB }], topTex: T.KL_TOMB_TOP },
  { height: 0.5, segs: [{ y0: 0, y1: 0.5, tex: T.OSS_BOX }], topTex: T.OSS_BOXTOP },
  // TOWER: Beinturm
  {
    height: 3,
    segs: [
      { y0: 0, y1: 1, tex: T.OSS_SKULLS_LIT },
      { y0: 1, y1: 2, tex: T.OSS_BONES },
      { y0: 2, y1: 3, tex: T.OSS_SKULLS },
    ],
  },
  { height: 1, segs: [{ y0: 0, y1: 1, tex: T.TOWN_LOW }], topTex: T.TOWN_CAP },
  {
    height: 3,
    segs: [
      { y0: 0, y1: 1, tex: T.TOWN_OBELISK },
      { y0: 1, y1: 2, tex: T.TOWN_OBELISK2 },
      { y0: 2, y1: 3, tex: T.TOWN_TRIM },
    ],
  },
  { height: 1, segs: [{ y0: 0, y1: 1, tex: T.HELL_BRAZIER }], topTex: T.HELL_BRAZIER_TOP },
  // ROCKPIL, GLUTPIL: Felssäulen, die eine Höhlendecke tragen
  { height: 3, segs: [0, 1, 2].map((r) => ({ y0: r, y1: r + 1, tex: (x: number, z: number) => klRock(r, false, x, z) })) },
  { height: 3, segs: [0, 1, 2].map((r) => ({ y0: r, y1: r + 1, tex: (x: number, z: number) => klGlutRock(r, false, x, z) })) },
  klFace(T.KL_FACE, T.WATERFALL, false, 62, false, 9, false),
  klFace(T.KL_FACE, T.WATERFALL, true, 62, false, 9, false),
  klFace(T.KL_GLUTFACE, T.LAVAFALL, false, 62, true, 6, true),
  klFace(T.KL_GLUTFACE, T.LAVAFALL, true, 62, true, 6, true),
  // FALL: Glutfall aus der Wand
  {
    height: 6,
    footTex: T.LAVAFALL,
    segs: [
      { y0: 0, y1: 1, tex: T.LAVAFALL },
      { y0: 1, y1: 2, tex: T.LAVAFALL },
      { y0: 2, y1: 3, tex: T.FALLMOUTH },
      { y0: 3, y1: 4, tex: T.KL_GLUTROCK },
      { y0: 4, y1: 5, tex: T.KL_GLUTROCK2 },
      { y0: 5, y1: 6, tex: T.KL_GLUTROCK_TOP },
    ],
  },
  // MAUSW: die Mauern des Mausoleums
  {
    height: 5,
    segs: [
      { y0: 0, y1: 1, tex: ossBase },
      { y0: 1, y1: 2, tex: T.OSS_BONES },
      { y0: 2, y1: 3, tex: T.OSS_STONE },
      { y0: 3, y1: 4, tex: T.OSS_STONE },
      { y0: 4, y1: 5, tex: T.KL_CREN_G },
    ],
  },
  { height: 0.5, segs: [{ y0: 0, y1: 0.5, tex: T.TOWN_LOW }], topTex: T.TOWN_CAP },
  // STUB: Obsidianstumpf
  {
    height: 2,
    segs: [
      { y0: 0, y1: 1, tex: T.OBSIDIAN },
      { y0: 1, y1: 2, tex: T.OBSIDIAN2 },
    ],
  },
];

const KL_GATE = 1,
  KL_DOOR = 2,
  KL_DARK = 4,
  /** Durchgang verläuft entlang x (sonst entlang z) */
  KL_AXIS_X = 8;
/** kein eigener Wert: es gilt das Himmelslicht des Bereichs */
const KL_AUTO = 9;

/** Abweichungen einer Zelle von ihrem Bereich */
interface KlRoom {
  ceil?: number;
  dark?: boolean;
  shade?: number;
  mist?: number;
  tint?: number;
}

interface KlPlan {
  map: string[];
  cells: Record<string, CellType>;
  lights: LightDef[];
  props: PropDef[];
  /** Farbe der Rune, je Türzelle */
  doorHue: Map<number, RGB>;
}

/** Weiches Rauschen (-1..1): daraus bekommen die Felskronen ihre Zacken */
const klJag = (x: number, z: number): number => {
  const fx = x / 2.6,
    fz = z / 2.6;
  const ix = Math.floor(fx),
    iz = Math.floor(fz);
  const tx = fx - ix,
    tz = fz - iz;
  const sx = tx * tx * (3 - 2 * tx),
    sz = tz * tz * (3 - 2 * tz);
  const a = h2(ix * 7 + 11, iz * 13 + 5),
    b = h2(ix * 7 + 18, iz * 13 + 5),
    c = h2(ix * 7 + 11, iz * 13 + 18),
    d = h2(ix * 7 + 18, iz * 13 + 18);
  const n = a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
  return Math.max(-1, Math.min(1, (n - 0.5) * 3.2));
};
/** So hoch steht die Mauer eines Bereichs an dieser Stelle */
const klWallAt = (zn: number, x: number, z: number): number => KL_ZONES[zn].wall + Math.round(klJag(x, z) * KL_ZONES[zn].jag);

/**
 * Der Grundriss der Nebelklamm entsteht – wie der des Labors – aus Rechtecken und Ovalen statt aus
 * getippten Zeilen; dazu kommt hier für jede Zelle ihr Bereich (KZ). Am Ende wird daraus die Karte:
 * jede Mauer bekommt die Höhe, die der Raum davor verlangt, und zeigt ihm sein Mauerwerk; das
 * Gebirge dahinter steigt in Stufen an.
 *
 * In der Mitte liegt der Altarhof mit Kreuzgängen, einem Wasser- und einem Glutgraben. Um ihn herum
 * ein Ring aus acht Bereichen: Quellklamm (Nord), Runenhof und Kristallgrotte (Nordost), die
 * Finstergänge (Ost), Aschehof und Glutkammer (Südost), die Glutesse (Süd), Pilzhof und Quellgrotte
 * (Südwest), die Nebelgräber (West), Mondhof und Tropfsteinhöhle (Nordwest). Sechzehn Fallgitter
 * verbinden sie; in den Ecken des Altarhofs liegen hinter Steintüren vier kleine Höfe.
 */
function planKlamm(): KlPlan {
  const W = KL_W,
    D = KL_D,
    N = W * D;
  /** 0 = Fels, 1 = offen, 2 = Block */
  const kind = new Uint8Array(N);
  const zone = new Uint8Array(N);
  const ceil = new Float32Array(N);
  const floorId = new Uint8Array(N);
  /** 1 = Wasser, 2 = Glut */
  const liquid = new Uint8Array(N);
  const flag = new Uint8Array(N);
  const mistV = new Float32Array(N);
  const tint = new Uint8Array(N);
  const shadeV = new Float32Array(N).fill(KL_AUTO);
  const block = new Uint8Array(N);
  /** Fallgitter: die Mitte des Durchgangs, quer zur Laufrichtung */
  const mid = new Float32Array(N);
  const lights: LightDef[] = [];
  const props: PropDef[] = [];
  const doorHue = new Map<number, RGB>();

  // ---------------- Werkzeug: Räume
  const cell = (x: number, z: number, zn: number, o: KlRoom = {}): void => {
    const i = z * W + x;
    const Z = KL_ZONES[zn];
    kind[i] = 1;
    zone[i] = zn;
    block[i] = 0;
    liquid[i] = 0;
    floorId[i] = 0;
    ceil[i] = o.ceil ?? Z.ceil;
    flag[i] = (o.dark ?? Z.dark ?? false) ? KL_DARK : 0;
    shadeV[i] = o.shade ?? KL_AUTO;
    mistV[i] = o.mist ?? 0;
    tint[i] = o.tint ?? 0;
  };
  const box = (x0: number, z0: number, x1: number, z1: number, zn: number, o: KlRoom = {}): void => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) cell(x, z, zn, o);
  };
  /** alle Zellen, deren Mitte im Oval liegt */
  const inOval = (cx: number, cz: number, rx: number, rz: number, f: (x: number, z: number, i: number) => void): void => {
    for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        if (((x + 0.5 - cx) / rx) ** 2 + ((z + 0.5 - cz) / rz) ** 2 <= 1) f(x, z, z * W + x);
      }
    }
  };
  const oval = (cx: number, cz: number, rx: number, rz: number, zn: number, o: KlRoom = {}): void => inOval(cx, cz, rx, rz, (x, z) => cell(x, z, zn, o));
  const roof = (x0: number, z0: number, x1: number, z1: number, c: number): void => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (kind[z * W + x] === 1) ceil[z * W + x] = c;
  };
  const wet = (x0: number, z0: number, x1: number, z1: number, what: number): void => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (kind[z * W + x] === 1) liquid[z * W + x] = what;
  };
  const wetOval = (cx: number, cz: number, rx: number, rz: number, what: number): void =>
    inOval(cx, cz, rx, rz, (_x, _z, i) => {
      if (kind[i] === 1) liquid[i] = what;
    });
  /** trockener Boden: Inseln, Dämme, Stege */
  const dry = (x0: number, z0: number, x1: number, z1: number, floor = 0): void => {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const i = z * W + x;
        if (kind[i] !== 1) continue;
        liquid[i] = 0;
        floorId[i] = floor;
      }
    }
  };
  /** anderer Belag, wo der Boden trocken ist */
  const fl = (x0: number, z0: number, x1: number, z1: number, floor: number): void => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (kind[z * W + x] === 1 && !liquid[z * W + x]) floorId[z * W + x] = floor;
  };
  const put = (x: number, z: number, b: number): void => {
    const i = z * W + x;
    kind[i] = 2;
    block[i] = b;
    liquid[i] = 0;
  };
  const puts = (x0: number, z0: number, x1: number, z1: number, b: number): void => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) put(x, z, b);
  };
  /** Block mitten im Fels (ein Koloss, ein Glutfall): er gehört zum Bereich davor */
  const putWall = (x: number, z: number, b: number, zn: number): void => {
    put(x, z, b);
    zone[z * W + x] = zn;
    ceil[z * W + x] = 0;
  };

  // ---------------- Werkzeug: Fallgitter und Türen
  /** Höhe des Vorraums vor einem Fallgitter: unter freiem Himmel offen, sonst hoch genug für den ganzen Sturz */
  const gap = (zn: number): number => (KL_ZONES[zn].ceil === 0 ? 0 : Math.max(3, KL_ZONES[zn].ceil));
  /** Zelle eines Fallgitters bzw. einer Tür zwischen den Zellen a und b: sie gehört zum Bereich mit der höheren Mauer */
  const portal = (x: number, z: number, a: number, b: number, f: number): void => {
    const zn = KL_ZONES[zone[a]].wall >= KL_ZONES[zone[b]].wall ? zone[a] : zone[b];
    cell(x, z, zn, { ceil: DOOR_H, dark: (flag[a] & KL_DARK) !== 0 && (flag[b] & KL_DARK) !== 0 });
    flag[z * W + x] |= f;
  };
  /** Fallgitter in einer Mauer, die von West nach Ost läuft: davor und dahinter je eine Reihe Vorraum */
  const gateNS = (x0: number, x1: number, z: number, zn: number, zs: number, on: KlRoom = {}, os: KlRoom = {}): void => {
    for (let x = x0; x <= x1; x++) {
      cell(x, z - 1, zn, { ceil: gap(zn), ...on });
      cell(x, z + 1, zs, { ceil: gap(zs), ...os });
      portal(x, z, (z - 1) * W + x, (z + 1) * W + x, KL_GATE);
      mid[z * W + x] = (x0 + x1 + 1) / 2;
    }
  };
  /** ... und in einer Mauer, die von Nord nach Süd läuft */
  const gateEW = (x: number, z0: number, z1: number, zw: number, ze: number, ow: KlRoom = {}, oe: KlRoom = {}): void => {
    for (let z = z0; z <= z1; z++) {
      cell(x - 1, z, zw, { ceil: gap(zw), ...ow });
      cell(x + 1, z, ze, { ceil: gap(ze), ...oe });
      portal(x, z, z * W + x - 1, z * W + x + 1, KL_GATE | KL_AXIS_X);
      mid[z * W + x] = (z0 + z1 + 1) / 2;
    }
  };
  /** Steintür, durch die man von Nord nach Süd geht (die Zellen davor und dahinter müssen schon offen sein) */
  const doorNS = (x0: number, x1: number, z: number, hue: RGB): void => {
    for (let x = x0; x <= x1; x++) {
      portal(x, z, (z - 1) * W + x, (z + 1) * W + x, KL_DOOR);
      doorHue.set(z * W + x, hue);
    }
  };
  /** ... und von West nach Ost */
  const doorEW = (x: number, z0: number, z1: number, hue: RGB): void => {
    for (let z = z0; z <= z1; z++) {
      portal(x, z, z * W + x - 1, z * W + x + 1, KL_DOOR | KL_AXIS_X);
      doorHue.set(z * W + x, hue);
    }
  };

  // ---------------- Werkzeug: Licht und Kulisse
  const tor = (x: number, z: number, dx: number, dz: number, k: 'm' | 'c' | 'o' | 'g' | 'v', y?: number, radius?: number): void => {
    const t = torch(x, z, dx, dz, k, y);
    if (radius !== undefined) t.radius = radius;
    lights.push(t);
  };
  /** Lichtquelle ohne Sprite: Kristalle und Pilze glimmen ruhig, Kerzen (`flicker`) flackern */
  const glim = (x: number, y: number, z: number, radius: number, col: RGB, k = 1, flicker = false): void => {
    lights.push({ x, y, z, radius, col: [col[0] * k, col[1] * k, col[2] * k], sprite: '', sx: x, sy: 0, sz: z, phase: (x * 0.7 + z * 1.3) % 6.28, mode: flicker ? undefined : 'steady' });
  };
  /** Laterne unter einer Decke der Höhe c */
  const lamp = (x: number, z: number, c: number, col: RGB, radius = 5.2, k = 0.8): void => {
    lights.push({ x, y: c - 0.8, z, radius, col: [col[0] * k, col[1] * k, col[2] * k], sprite: 'lamp', sx: x, sy: c - 14 / 32, sz: z, phase: x + z });
  };
  /** Seelenlaterne */
  const soul = (x: number, z: number, c: number): void => {
    lights.push({ x, y: c - 0.62, z, radius: 5.8, col: KL_SILVER, sprite: 'hseele', sx: x, sy: c - 18 / 32, sz: z, phase: x * 1.3 + z });
  };
  /** Feuerschale */
  const fire = (x: number, z: number, radius = 7): void => {
    put(x, z, KB.BRAZ);
    lights.push({ x: x + 0.5, y: 1.65, z: z + 0.5, radius, col: [HELLFIRE[0] * 1.3, HELLFIRE[1] * 1.3, HELLFIRE[2] * 1.3], sprite: 'hfire', sx: x + 0.5, sy: 0.98, sz: z + 0.5, phase: x * 1.9 + z * 0.7 });
  };
  const prop = (sprite: string, x: number, y: number, z: number, w: number, o: Partial<PropDef> = {}): void => {
    props.push({ sprite, x, y, z, w, ...o });
  };
  /**
   * An einer Wand: (x, z) ist die Mitte auf der Wandfläche, y die Unterkante (bei `hang` die
   * Oberkante), `from` die Himmelsrichtung, aus der man draufschaut.
   */
  const on = (sprite: string, x: number, y: number, z: number, w: number, from: 'n' | 's' | 'w' | 'e', o: Partial<PropDef> = {}): void => {
    const e = 0.03;
    if (from === 's') props.push({ sprite, x, y, z: z + e, w, face: [1, 0], ...o });
    else if (from === 'n') props.push({ sprite, x, y, z: z - e, w, face: [-1, 0], ...o });
    else if (from === 'w') props.push({ sprite, x: x - e, y, z, w, face: [0, 1], ...o });
    else props.push({ sprite, x: x + e, y, z, w, face: [0, -1], ...o });
  };
  /** Riesenpilz auf einem Moospolster: er leuchtet ('' = Türkis, g = Gelbgrün, v = Violett) */
  const shroom = (x: number, z: number, k: '' | 'g' | 'v', w: number, radius = 5.4): void => {
    put(x, z, KB.MOUND);
    prop('klpilz' + k, x + 0.5, 0.25, z + 0.5, w, { frames: 2, rate: 1.1, phase: x * 0.9 + z, glow: 0.7 });
    if (radius > 0) glim(x + 0.5, 0.25 + w * 0.85, z + 0.5, radius, k === 'g' ? KL_LIME : k === 'v' ? KL_AMETHYST : KL_TEAL, 0.9);
  };
  /** Kristalldruse – auf einem Polster (`on` = true) oder am Boden */
  const crystal = (x: number, z: number, w: number, radius: number, col: RGB, k = 0.85, mound = false): void => {
    if (mound) put(Math.floor(x), Math.floor(z), KB.MOUND);
    const y = mound ? 0.25 : 0;
    prop('klkristall', x, y, z, w, { frames: 2, rate: 1.4, phase: x + z * 0.7, glow: 0.85 });
    if (radius > 0) glim(x, y + w * 0.7, z, radius, col, k);
  };
  /** toter Baum auf seinem Wurzelstock */
  const tree = (x: number, z: number, v: number): void => {
    put(x, z, KB.MOUND);
    prop('klbaum' + v, x + 0.5, 0.2, z + 0.5, 2.3);
  };
  /** steinerne Gestalt auf einem Sockel: ihre Augen glimmen */
  const statue = (x: number, z: number): void => {
    put(x, z, KB.PLINTH);
    prop('klstatue', x + 0.5, 0.5, z + 0.5, 0.8);
  };
  /** Kerzen, die etwas Licht geben */
  const candles = (x: number, y: number, z: number, radius = 3): void => {
    prop('klkerzen', x, y, z, 0.5, { frames: 2, rate: 6, phase: x * 3 + z, glow: 0.9 });
    if (radius > 0) glim(x, y + 0.45, z, radius, ORANGE, 0.75, true);
  };

  // ================================================================ Räume

  // ---- der Altarhof, an beiden Längsseiten ein Kreuzgang; in seinen Ecken, hinter Türen, vier kleine Höfe
  box(48, 38, 79, 65, KZ.MAIN);
  roof(48, 38, 51, 65, 2.5);
  roof(76, 38, 79, 65, 2.5);
  box(38, 34, 44, 42, KZ.PNW);
  box(83, 34, 89, 42, KZ.PNE);
  box(38, 61, 44, 69, KZ.PSW);
  box(83, 61, 89, 69, KZ.PSE);
  for (const z of [39, 63]) {
    box(45, z, 45, z + 1, z === 39 ? KZ.PNW : KZ.PSW);
    box(47, z, 47, z + 1, KZ.MAIN, { ceil: 2.5 });
    box(82, z, 82, z + 1, z === 39 ? KZ.PNE : KZ.PSE);
    box(80, z, 80, z + 1, KZ.MAIN, { ceil: 2.5 });
  }

  // ---- die Quellklamm im Norden: das Becken, der Hals zum Hof, zwei Buchten
  oval(64, 15.5, 16, 10.5, KZ.GORGE, { mist: 0.5 });
  box(60, 4, 67, 6, KZ.GORGE, { mist: 0.5 });
  box(59, 24, 68, 34, KZ.GORGE, { mist: 0.3 });
  oval(50.5, 27.5, 5, 4.5, KZ.GORGE, { mist: 0.35 });
  oval(77.5, 27.5, 5, 4.5, KZ.GORGE, { mist: 0.35 });
  box(54, 25, 59, 29, KZ.GORGE, { mist: 0.3 });
  box(68, 25, 73, 29, KZ.GORGE, { mist: 0.3 });

  // ---- Tropfsteinhöhle (finster) im Nordwesten, Kristallgrotte im Nordosten; Stollen führen zu den Eckhöfen
  oval(37.5, 26, 5.5, 5, KZ.CAVE, { dark: true });
  box(35, 15, 36, 21, KZ.CAVE, { ceil: 2.5, dark: true });
  box(31, 15, 36, 16, KZ.CAVE, { ceil: 2.5, dark: true });
  box(40, 29, 41, 30, KZ.CAVE, { ceil: 2.5, dark: true });
  oval(90.5, 26, 5.5, 5, KZ.CRYS);
  box(91, 15, 92, 21, KZ.CRYS, { ceil: 2.5 });
  box(91, 15, 96, 16, KZ.CRYS, { ceil: 2.5 });
  box(86, 29, 87, 30, KZ.CRYS, { ceil: 2.5 });

  // ---- Mondhof (Nordwest) und Runenhof (Nordost), je mit einem Kreuzgang an der Außenseite
  box(8, 6, 29, 25, KZ.MOON);
  roof(8, 6, 10, 25, 2.5);
  box(98, 6, 119, 25, KZ.RUNE);
  roof(117, 6, 119, 25, 2.5);
  // ... der Gang vom Mondhof nach Süden, die Kammer des Totengräbers
  box(13, 26, 14, 31, KZ.CORR);
  box(13, 30, 22, 31, KZ.CORR);
  box(19, 33, 27, 38, KZ.CORR, { ceil: 3 });
  // ... der Stollen vom Runenhof nach Süden
  box(113, 26, 114, 30, KZ.CRYS, { ceil: 2.5 });
  box(109, 29, 114, 30, KZ.CRYS, { ceil: 2.5 });
  box(109, 29, 110, 35, KZ.CRYS, { ceil: 2.5 });
  box(109, 34, 114, 35, KZ.CRYS, { ceil: 2.5 });

  // ---- die Nebelgräber im Westen, in ihrer Mitte das Mausoleum (finster)
  box(8, 42, 35, 61, KZ.GRAVE, { mist: 0.8, tint: 1 });
  puts(18, 46, 29, 54, KB.MAUSW);
  box(19, 47, 28, 53, KZ.MAUS, { mist: 0.3, tint: 1 });
  // ... der Gang zum Torhaus vor dem Westtor des Altarhofs
  box(36, 51, 39, 52, KZ.CORR);
  box(40, 49, 44, 54, KZ.CORR, { ceil: 3 });
  // ... der Gang von den Gräbern nach Süden, der Wurzelkeller
  box(19, 65, 20, 68, KZ.CORR);
  box(19, 67, 28, 68, KZ.CORR);
  box(27, 67, 28, 71, KZ.CORR);
  box(24, 72, 31, 76, KZ.CAVE);
  box(25, 77, 26, 80, KZ.CAVE, { ceil: 2.5 });

  // ---- der Pilzhof im Südwesten und die Quellgrotte, von der es zur Esse geht
  oval(19.5, 88.5, 11, 9, KZ.SHROOM, { mist: 0.45, tint: 1 });
  oval(30.5, 84.5, 6, 5, KZ.SHROOM, { mist: 0.45, tint: 1 });
  box(33, 81, 36, 83, KZ.SHROOM, { mist: 0.3, tint: 1 });
  oval(40, 81, 4.6, 4.1, KZ.CAVE);
  box(40, 73, 41, 77, KZ.CAVE, { ceil: 2.5 });

  // ---- die Glutesse im Süden: eine hohe Halle, davor die Vorhalle
  box(50, 72, 77, 97, KZ.FORGE);
  box(61, 69, 66, 71, KZ.FORGE, { ceil: 3 });
  box(48, 80, 49, 81, KZ.FORGE, { ceil: 3 });
  box(78, 80, 79, 81, KZ.FORGE, { ceil: 3 });

  // ---- Glutkammer und Aschehof im Südosten, der Stollen zu den Finstergängen
  oval(88, 81, 4.6, 4.1, KZ.GLUT);
  box(86, 73, 87, 77, KZ.GLUT, { ceil: 2.5 });
  box(92, 80, 95, 81, KZ.GLUT, { ceil: 2.5 });
  box(96, 80, 119, 97, KZ.ASH);
  box(107, 76, 108, 79, KZ.GLUT, { ceil: 2.5 });
  box(101, 75, 108, 76, KZ.GLUT, { ceil: 2.5 });
  box(101, 70, 102, 76, KZ.GLUT, { ceil: 2.5 });
  box(101, 70, 108, 71, KZ.GLUT, { ceil: 2.5 });
  box(107, 69, 108, 71, KZ.GLUT, { ceil: 2.5 });

  // ---- die Finstergänge im Osten: ein Ring, ein Kreuz, in der Mitte die Halle, in den Vierteln vier Kammern
  box(83, 49, 87, 54, KZ.CATA, { ceil: 3, dark: false, shade: -0.55 });
  box(88, 51, 90, 52, KZ.CATA);
  box(91, 40, 119, 41, KZ.CATA);
  box(91, 62, 119, 63, KZ.CATA);
  box(91, 40, 92, 63, KZ.CATA);
  box(118, 40, 119, 63, KZ.CATA);
  box(93, 51, 101, 52, KZ.CATA);
  box(110, 51, 117, 52, KZ.CATA);
  box(105, 42, 106, 47, KZ.CATA);
  box(105, 56, 106, 61, KZ.CATA);
  box(102, 48, 109, 55, KZ.CATA, { ceil: 3, mist: 0.3, tint: 1 });
  for (const x of [94, 111]) for (const z of [43, 55]) box(x, z, x + 6, z + 5, KZ.CATA, { ceil: 3 });
  for (const x of [97, 113]) {
    box(x, 49, x + 1, 49, KZ.CATA);
    box(x, 54, x + 1, 54, KZ.CATA);
  }
  box(113, 39, 114, 39, KZ.CATA);
  box(107, 64, 108, 65, KZ.CATA);

  // ================================================================ Fallgitter und Türen

  // ---- vier Tore am Altarhof: zur Klamm, zur Esse, zu den Gräbern, zu den Finstergängen
  gateNS(61, 66, 36, KZ.GORGE, KZ.MAIN, { mist: 0.3 });
  gateNS(61, 66, 67, KZ.MAIN, KZ.FORGE, {}, { ceil: 3 });
  gateEW(46, 51, 52, KZ.CORR, KZ.MAIN, {}, { ceil: 2.5 });
  gateEW(81, 51, 52, KZ.MAIN, KZ.CATA, { ceil: 2.5 }, { dark: false, shade: -0.55 });
  // ---- vier an den kleinen Höfen: jeder hat einen zweiten Ausgang nach draußen
  gateNS(40, 41, 32, KZ.CAVE, KZ.PNW, { dark: true });
  gateNS(86, 87, 32, KZ.CRYS, KZ.PNE);
  gateNS(40, 41, 71, KZ.PSW, KZ.CAVE);
  gateNS(86, 87, 71, KZ.PSE, KZ.GLUT);
  // ---- acht im äußeren Ring
  gateEW(44, 26, 27, KZ.CAVE, KZ.GORGE, { dark: true }, { mist: 0.35 });
  gateEW(83, 26, 27, KZ.GORGE, KZ.CRYS, { mist: 0.35 });
  gateNS(23, 24, 40, KZ.CORR, KZ.GRAVE, {}, { mist: 0.8, tint: 1 });
  gateNS(19, 20, 63, KZ.GRAVE, KZ.CORR, { mist: 0.8, tint: 1 });
  gateEW(46, 80, 81, KZ.CAVE, KZ.FORGE, {}, { ceil: 3 });
  gateEW(81, 80, 81, KZ.FORGE, KZ.GLUT, { ceil: 3 });
  gateNS(107, 108, 67, KZ.CATA, KZ.GLUT);
  gateNS(113, 114, 37, KZ.CRYS, KZ.CATA);

  // ---- Steintüren: zu den kleinen Höfen, an Mond- und Runenhof, am Mausoleum, in den Finstergängen
  doorEW(46, 39, 40, AQUA);
  doorEW(81, 39, 40, KL_AMETHYST);
  doorEW(46, 63, 64, KL_LIME);
  doorEW(81, 63, 64, AMBER);
  doorEW(30, 15, 16, KL_SILVER);
  doorNS(13, 14, 27, KL_SILVER);
  doorEW(97, 15, 16, MAGENTA);
  doorNS(113, 114, 27, MAGENTA);
  doorNS(21, 22, 32, AMBER);
  doorNS(23, 24, 46, GHOST);
  doorNS(23, 24, 54, GHOST);
  for (const x of [97, 113]) for (const z of [42, 50, 53, 61]) doorNS(x, x + 1, z, GHOST);

  // ================================================================ Wasser und Glut

  // ---- Quellteich der Klamm; sein Abfluss läuft durch das Nordtor in den Wassergraben des Altarhofs
  wetOval(64, 9.5, 9.5, 4.6, 1);
  wet(60, 4, 67, 6, 1);
  wet(63, 14, 64, 45, 1);
  wet(58, 46, 69, 51, 1);
  // ---- Glutsee der Esse; seine Rinne läuft durch das Südtor in den Glutgraben
  wet(58, 52, 69, 57, 2);
  wet(63, 58, 64, 86, 2);
  wetOval(64, 90.5, 9.2, 5.2, 2);
  wet(61, 94, 66, 97, 2);
  wet(50, 90, 54, 91, 2);
  wet(73, 90, 77, 91, 2);
  // ---- die Altarinsel zwischen Wasser und Glut, zwei Dämme, Stege über Bach und Rinne
  dry(61, 49, 66, 54, KF.RUNE);
  dry(62, 50, 65, 53);
  dry(58, 51, 60, 52);
  dry(67, 51, 69, 52);
  for (const z of [20, 30, 41]) dry(63, z, 64, z + 1, KF.BRIDGE);
  for (const z of [61, 75, 81]) dry(63, z, 64, z + 1, KF.GRATE);
  dry(52, 90, 53, 91, KF.GRATE);
  dry(74, 90, 75, 91, KF.GRATE);
  // ---- Teiche im Mondhof und im Pilzhof, ein Tümpel in der Tropfsteinhöhle, die Quelle der Quellgrotte
  wetOval(18.5, 15.5, 5.2, 3.6, 1);
  wetOval(15, 91.5, 3.6, 2.6, 1);
  wetOval(35.5, 27.5, 1.7, 1.3, 1);
  wetOval(40, 83, 1.9, 1.0, 1);
  // ---- Glutpfuhl der Glutkammer, Glutsee und Risse im Aschehof
  wetOval(88, 83, 1.9, 1.0, 2);
  wetOval(108, 89.5, 4.2, 3.1, 2);
  wet(107, 93, 108, 97, 2);
  wet(100, 85, 103, 85, 2);
  wet(113, 83, 113, 86, 2);
  wet(99, 93, 101, 93, 2);
  wet(113, 94, 116, 94, 2);
  // über dem Glutsee der Esse steht der Schlot offen: ein Krater, durch den man den Himmel sieht
  inOval(64, 90.5, 5.2, 3.2, (_x, _z, i) => {
    if (kind[i] !== 1) return;
    ceil[i] = 0;
    zone[i] = KZ.SHAFT;
  });

  // ================================================================ Einrichtung

  // ---- Altarhof
  for (const z of [40, 43, 46, 49, 54, 57, 60, 63]) {
    put(51, z, KB.PIL);
    put(76, z, KB.PIL);
  }
  for (const x of [54, 72]) for (const z of [42, 60]) puts(x, z, x + 1, z + 1, KB.BIG);
  puts(63, 51, 64, 52, KB.ALTAR);
  for (const x of [58, 67]) for (const z of [44, 59]) puts(x, z, x + 2, z, KB.LOW);
  for (const x of [60, 67]) for (const z of [38, 65]) statue(x, z);
  // Runenplatten vor den Toren
  fl(61, 38, 66, 38, KF.RUNE);
  fl(61, 65, 66, 65, KF.RUNE);
  fl(48, 51, 51, 52, KF.RUNE);
  fl(76, 51, 79, 52, KF.RUNE);
  // Kristall über dem Altar
  lights.push({ x: 64, y: 1.5, z: 52, radius: 10, col: VIOLET, sprite: 'crystal', sx: 64, sy: 0.72, sz: 52, phase: 0 });
  // Fackeln an jedem zweiten Arkadenpfeiler, dem Hof zugewandt – Magenta und Türkis im Wechsel
  [43, 49, 54, 60].forEach((z, k) => {
    tor(52, z + 0.5, 1, 0, k & 1 ? 'c' : 'm');
    tor(76, z + 0.5, -1, 0, k & 1 ? 'm' : 'c');
  });
  // Glutfackeln an den vier großen Pfeilern
  tor(55, 44, 0, 1, 'o', 1.0);
  tor(73, 44, 0, 1, 'o', 1.0);
  tor(55, 60, 0, -1, 'o', 1.0);
  tor(73, 60, 0, -1, 'o', 1.0);
  // Laternen in den Kreuzgängen
  for (const z of [41.5, 47.5, 56.5, 62.5]) {
    lamp(49.5, z, 2.5, LIME);
    lamp(78.5, z, 2.5, LIME);
  }

  // ---- Brunnenhof (Nordwest): ein Brunnen, aus dem es türkis heraufscheint
  put(41, 38, KB.WELL);
  fl(40, 37, 42, 39, KF.RUNE);
  glim(41.5, 1.2, 38.5, 5.4, AQUA, 0.95);
  tor(38, 36.5, 1, 0, 'c');
  tor(41.5, 43, 0, -1, 'c');
  puts(38, 41, 38, 42, KB.LOW);
  // ---- Kristallhof (Nordost)
  fl(85, 37, 87, 39, KF.RUNE);
  crystal(86.5, 38.5, 1.5, 5.8, KL_AMETHYST, 1, true);
  tor(83, 36.5, 1, 0, 'v');
  tor(85.5, 43, 0, -1, 'v');
  puts(89, 41, 89, 42, KB.LOW);
  // ---- Pilzgarten (Südwest)
  shroom(40, 64, 'g', 1.3, 5.6);
  shroom(42, 67, 'g', 0.95, 4.6);
  shroom(39, 68, '', 0.8, 0);
  tor(41.5, 61, 0, 1, 'g');
  // ---- Feuerhof (Südost)
  fl(84, 64, 86, 66, KF.RUNE);
  fire(85, 65, 6.4);
  tor(83, 67.5, 1, 0, 'o');
  puts(89, 61, 89, 62, KB.LOW);

  // ---- Quellklamm: der Wasserkoloss im Norden – aus seinem Maul stürzt der Quell in den Teich
  for (let x = 62; x <= 65; x++) putWall(x, 3, x === 62 || x === 65 ? KB.FACEW : KB.FACEW_MID, KZ.GORGE);
  glim(64, 3.1, 4.7, 7.5, CYAN, 0.8);
  glim(64, 0.6, 9.5, 8, KL_TEAL, 0.5);
  tor(60.5, 35, 0, -1, 'c');
  tor(67.5, 35, 0, -1, 'c');
  tor(46, 25.5, 1, 0, 'c');
  tor(46, 28.5, 1, 0, 'c');
  tor(82, 25.5, -1, 0, 'c');
  tor(82, 28.5, -1, 0, 'c');
  shroom(52, 11, '', 1.5);
  shroom(75, 11, '', 1.3);
  shroom(50, 19, '', 1.1);
  shroom(77, 18, '', 1.6);
  shroom(49, 29, '', 1.2);
  shroom(78, 26, '', 1.2);

  // ---- Tropfsteinhöhle: zwei Säulen, ein Tümpel, zwei Kristalle – sonst nur die Lampe
  put(36, 24, KB.ROCKPIL);
  put(39, 28, KB.ROCKPIL);
  crystal(33.7, 25.6, 0.7, 3, KL_TEAL, 0.5);
  crystal(40.6, 24.3, 0.6, 2.6, KL_AMETHYST, 0.5);
  // ---- Kristallgrotte: Drusen in Violett, dazwischen zwei Säulen
  put(91, 24, KB.ROCKPIL);
  put(88, 28, KB.ROCKPIL);
  crystal(87.5, 23.6, 1.1, 6.6, KL_AMETHYST, 1.15);
  crystal(93.4, 25.2, 0.9, 6, KL_AMETHYST, 1.1);
  crystal(89.3, 29.2, 0.8, 5.4, MAGENTA, 0.8);
  crystal(92.3, 28.1, 1.3, 6.8, KL_AMETHYST, 1.15);
  crystal(92.6, 18.5, 0.6, 4.6, KL_AMETHYST, 0.9);
  crystal(111.5, 29.4, 0.6, 4.6, KL_AMETHYST, 0.9);
  crystal(110.6, 34.6, 0.7, 4.6, MAGENTA, 0.7);

  // ---- Mondhof: Kreuzgang im Westen, in der Mitte der Teich mit dem Mondstein
  for (const z of [8, 11, 14, 17, 20, 23]) put(10, z, KB.TPIL);
  inOval(18.5, 15.5, 6.7, 5.1, (_x, _z, i) => {
    if (kind[i] === 1 && !liquid[i]) floorId[i] = KF.COBBLE;
  });
  fl(18, 11, 19, 11, KF.TOWNRUNE);
  fl(18, 19, 19, 19, KF.TOWNRUNE);
  fl(12, 15, 12, 16, KF.TOWNRUNE);
  fl(24, 15, 24, 16, KF.TOWNRUNE);
  put(18, 15, KB.MOONSTONE);
  glim(18.5, 1.6, 15.5, 8.5, KL_SILVER, 1.1);
  for (const x of [13, 23]) for (const z of [9, 22]) puts(x, z, x + 1, z, KB.TLOW);
  put(27, 8, KB.OBEL);
  put(27, 23, KB.OBEL);
  for (const z of [9.5, 15.5, 21.5]) soul(9, z, 2.5);
  tor(16.5, 6, 0, 1, 'v');
  tor(23.5, 6, 0, 1, 'v');
  tor(18.5, 26, 0, -1, 'v');
  tor(24.5, 26, 0, -1, 'v');
  statue(8, 6);
  statue(8, 25);
  tree(27, 19, 0);

  // ---- Runenhof: Kreuzgang im Osten, ein Steinkreis um den großen Kristall
  for (const z of [8, 11, 14, 17, 20, 23]) put(117, z, KB.PILV);
  inOval(108.5, 15.5, 3.2, 3.2, (_x, _z, i) => {
    if (kind[i] === 1) floorId[i] = KF.RUNE;
  });
  for (const [x, z] of [
    [113, 17],
    [110, 20],
    [106, 20],
    [103, 17],
    [103, 13],
    [106, 10],
    [110, 10],
    [113, 13],
  ]) {
    put(x, z, KB.MENHIR);
  }
  crystal(108.5, 15.5, 1.8, 9, MAGENTA, 0.95, true);
  for (const z of [9.5, 15.5, 21.5]) lamp(118.5, z, 2.5, VIOLET, 5.6, 0.9);
  tor(103.5, 6, 0, 1, 'm');
  tor(111.5, 6, 0, 1, 'm');
  tor(103.5, 26, 0, -1, 'm');
  tor(109.5, 26, 0, -1, 'm');
  puts(100, 9, 101, 9, KB.LOW);
  puts(100, 22, 101, 22, KB.LOW);
  statue(119, 6);
  statue(119, 25);

  // ---- Gang und Kammer des Totengräbers: Kisten, ein Sarg, Kerzen
  tor(18.5, 30, 0, 1, 'o');
  lamp(23, 35.5, 3, GHOST, 5.4, 0.7);
  puts(26, 33, 27, 33, KB.BOX);
  put(19, 37, KB.TOMB);
  put(19, 38, KB.TOMB);
  candles(26.5, 0.5, 33.5);
  prop('klschaedel', 26.4, 0, 37.6, 0.8);
  on('hgerippe', 28, 0.5, 36, 0.8, 'w');

  // ---- Nebelgräber: Grabplatten in Reihen, am Kopf jeder ein Stein – keiner wie der andere
  for (const gx of [10, 13, 16, 31, 34]) {
    for (const gz of [44, 47, 50, 53, 56, 59]) {
      const r = h2(gx * 7 + 3, gz * 5 + 1);
      if (r < 0.18) continue;
      put(gx, gz, KB.TOMB);
      const v = Math.floor(r * 53) % 4;
      prop('klgrab' + v, gx + 0.5, 0, gz - 0.05, v === 3 ? 0.62 : v === 1 ? 0.72 : 0.85);
    }
  }
  for (const gx of [22, 25, 28]) {
    put(gx, 58, KB.TOMB);
    prop('klgrab' + (gx % 4), gx + 0.5, 0, 57.95, 0.8);
  }
  // Wege aus Gebeinpflaster: vom Nordtor zum Mausoleum, um es herum, zum Torhaus und zum Südtor
  fl(23, 41, 24, 45, KF.OSS);
  fl(17, 45, 30, 45, KF.OSS);
  fl(17, 55, 30, 55, KF.OSS);
  fl(17, 45, 17, 55, KF.OSS);
  fl(30, 45, 30, 55, KF.OSS);
  fl(31, 51, 35, 52, KF.OSS);
  fl(19, 56, 20, 62, KF.OSS);
  // Beintürme in den Ecken, an jedem ein Totenlicht
  for (const z of [43, 60]) {
    put(9, z, KB.TOWER);
    put(34, z, KB.TOWER);
    tor(10, z + 0.5, 1, 0, 'g', 1.0);
    tor(34, z + 0.5, -1, 0, 'g', 1.0);
  }
  statue(22, 44);
  statue(25, 44);
  tree(15, 51, 0);
  tree(32, 45, 1);
  tree(11, 57, 1);
  tree(32, 57, 0);
  candles(13.5, 0.5, 50.5, 2.8);
  candles(31.5, 0.5, 47.5, 2.8);
  candles(25.5, 0.5, 58.5, 2.8);
  // vor den Türen des Mausoleums glimmt es – gerade so weit, dass man sie findet
  glim(24, 1.5, 45.3, 3.6, GHOST, 0.8);
  glim(24, 1.5, 55.7, 3.6, GHOST, 0.8);
  // ---- im Mausoleum: vier Pfeiler, in der Mitte der Sarkophag
  for (const x of [21, 26]) for (const z of [48, 52]) put(x, z, KB.OSSPIL);
  puts(23, 50, 24, 50, KB.TOMB);
  candles(23.5, 0.5, 50.5, 0);
  glim(24, 1.3, 50.5, 3.6, GHOST, 0.35);
  prop('klschaedel', 19.6, 0, 52.6, 0.8);
  prop('klschaedel', 27.5, 0, 47.6, 0.7);
  on('hgerippe', 19, 0.5, 50, 0.8, 'e');
  on('hgerippe', 29, 0.5, 51, 0.8, 'w');
  // ---- Torhaus vor dem Westtor
  put(40, 49, KB.BOX);
  put(44, 54, KB.BOX);
  tor(42.5, 49, 0, 1, 'o');
  tor(42.5, 55, 0, -1, 'o');
  prop('hkette', 41.5, 3, 53.4, 0.25, { hang: true });
  prop('hkette', 43.5, 3, 50.4, 0.25, { hang: true });

  // ---- Gang nach Süden, Wurzelkeller
  tor(21, 65.5, -1, 0, 'g');
  tor(24.5, 67, 0, 1, 'g');
  shroom(30, 73, 'g', 0.9, 4.4);
  shroom(24, 76, '', 0.8, 4.2);
  put(31, 76, KB.BOX);
  put(24, 72, KB.BOX);

  // ---- Pilzhof: Riesenpilze in drei Farben, jeder ein Licht
  shroom(13, 84, 'g', 2.0, 6.2);
  shroom(21, 83, '', 1.5);
  shroom(27, 88, 'g', 1.4);
  shroom(10, 90, '', 1.3);
  shroom(22, 93, 'g', 1.9, 6);
  shroom(14, 95, 'v', 1.2);
  shroom(31, 84, '', 1.6);
  shroom(33, 87, 'g', 1.1, 4.8);
  shroom(18, 87, 'v', 1.0, 4.6);
  // ---- Quellgrotte
  put(37, 79, KB.ROCKPIL);
  put(43, 82, KB.ROCKPIL);
  glim(40, 0.5, 83, 4.6, KL_TEAL, 0.8);
  shroom(37, 82, '', 0.8, 0);

  // ---- Glutesse: acht Obsidiansäulen, im Süden der Glutsee unter dem Schlot – und über ihm der Glutkoloss
  for (const x of [55, 59, 68, 72]) for (const z of [76, 82]) put(x, z, KB.OBSID);
  for (let x = 62; x <= 65; x++) putWall(x, 98, x === 62 || x === 65 ? KB.FACEL : KB.FACEL_MID, KZ.FORGE);
  for (const z of [90, 91]) {
    putWall(49, z, KB.FALL, KZ.FORGE);
    putWall(78, z, KB.FALL, KZ.FORGE);
  }
  fl(61, 72, 62, 73, KF.ASHRUNE);
  fl(65, 72, 66, 73, KF.ASHRUNE);
  glim(64, 3.1, 97.2, 8, EMBER, 1.0);
  glim(50.4, 1.7, 91, 5.6, EMBER, 0.8);
  glim(77.6, 1.7, 91, 5.6, EMBER, 0.8);
  fire(52, 74, 9.5);
  fire(75, 74, 9.5);
  fire(52, 95, 9.5);
  fire(75, 95, 9.5);
  for (const z of [77.5, 85.5]) {
    tor(50, z, 1, 0, 'o', 1.3, 7);
    tor(78, z, -1, 0, 'o', 1.3, 7);
  }
  tor(56.5, 72, 0, 1, 'o', 1.3, 7);
  tor(71.5, 72, 0, 1, 'o', 1.3, 7);
  tor(60, 76.5, 1, 0, 'o', 1.2);
  tor(68, 76.5, -1, 0, 'o', 1.2);
  tor(60, 82.5, 1, 0, 'o', 1.2);
  tor(68, 82.5, -1, 0, 'o', 1.2);
  tor(61, 70.5, 1, 0, 'o');
  tor(67, 70.5, -1, 0, 'o');
  puts(54, 96, 55, 96, KB.SARC);
  puts(72, 96, 73, 96, KB.SARC);
  puts(51, 78, 51, 79, KB.SARC);
  puts(76, 78, 76, 79, KB.SARC);
  prop('hamboss', 54.5, 0, 74.6, 1.0, { glow: 0.3 });
  prop('hamboss', 73.5, 0, 74.6, 1.0, { glow: 0.3 });
  for (const [x, z] of [
    [57.5, 73.5],
    [70.5, 73.5],
    [53.5, 85.5],
    [74.5, 85.5],
    [57.3, 79.4],
    [70.7, 79.4],
  ]) {
    prop('hkette', x, 5, z, 0.25, { hang: true });
  }
  prop('hkaefig', 61.5, 5, 79.5, 0.72, { hang: true });
  prop('hkaefig', 66.5, 5, 79.5, 0.72, { hang: true });
  // durch den Schlot fällt das Licht des Himmels auf die Glut; Schwefeldampf steigt hinauf
  props.push({ sprite: '', x: 64, y: 0, z: 90.5, w: 1.2, h: 9, role: 'shaft', tint: [1.0, 0.42, 0.14], glow: 1.1 });
  props.push({ sprite: '', x: 62.5, y: 0, z: 90.5, w: 0, emit: 'fume' });
  props.push({ sprite: '', x: 66, y: 0, z: 91.5, w: 0, emit: 'fume' });

  // ---- Glutkammer
  put(90, 79, KB.GLUTPIL);
  put(84, 82, KB.GLUTPIL);
  tor(93.5, 80, 0, 1, 'o');
  // ---- Aschehof: ein Glutfall speist den See; Feuerschalen, Obsidianstümpfe, Gebein
  putWall(107, 98, KB.FALL, KZ.ASH);
  putWall(108, 98, KB.FALL, KZ.ASH);
  glim(108, 1.7, 97.4, 6.4, EMBER, 0.9);
  fire(98, 82, 9);
  fire(117, 82, 9);
  fire(98, 95, 9);
  fire(117, 95, 9);
  tor(96, 88.5, 1, 0, 'o', 1.3, 6.4);
  tor(120, 89.5, -1, 0, 'o', 1.3, 6.4);
  for (const [x, z] of [
    [101, 89],
    [115, 88],
    [103, 96],
    [112, 82],
    [118, 91],
  ]) {
    put(x, z, KB.STUB);
  }
  puts(97, 88, 97, 89, KB.SARC);
  tor(106.5, 80, 0, 1, 'o');
  tor(109.5, 80, 0, 1, 'o');
  props.push({ sprite: 'rippen', x: 104.5, y: 0, z: 82.6, w: 3.0, face: [1, 0] });
  prop('hschaedel', 116.2, 0, 96.2, 2.2, { glow: 0.12 });
  on('hgerippe', 120, 0.5, 86.5, 0.8, 'w');
  on('hgerippe', 96, 0.5, 91.5, 0.8, 'e');
  for (const [x, z] of [
    [101.5, 85.5],
    [113.5, 84.5],
    [114.5, 94.5],
  ]) {
    props.push({ sprite: '', x, y: 0, z, w: 0, emit: 'fume' });
  }
  tor(104.5, 75, 0, 1, 'o');

  // ---- Finstergänge: die Vorkammer hat noch Licht – dahinter brennt nur die Lampe
  tor(85.5, 49, 0, 1, 'g');
  tor(85.5, 55, 0, -1, 'g');
  put(83, 49, KB.BOX);
  put(87, 54, KB.BOX);
  prop('klschaedel', 86.5, 0, 49.5, 0.8);
  prop('klschaedel', 83.5, 0, 53.6, 0.7);
  // die Halle in der Mitte: vier Knochenpfeiler, ein Sarkophag, auf dem Kerzen brennen
  for (const x of [103, 108]) for (const z of [49, 54]) put(x, z, KB.OSSPIL);
  puts(105, 51, 106, 52, KB.TOMB);
  candles(106, 0.5, 52, 0);
  glim(106, 1.4, 52, 4.8, GHOST, 0.5);
  // die vier Kammern: Gebeinkisten, eine Grabplatte, Schädelhaufen – und je eine Kerze
  for (const x0 of [94, 111]) {
    for (const z0 of [43, 55]) {
      const k = (x0 === 94 ? 0 : 1) + (z0 === 43 ? 0 : 2);
      put(x0, z0, KB.BOX);
      put(x0 + 6, z0 + 5, KB.BOX);
      put(x0 + (k & 1 ? 0 : 6), z0 + (k & 2 ? 0 : 5), KB.BOX);
      puts(x0 + (k & 1 ? 6 : 0), z0 + 2, x0 + (k & 1 ? 6 : 0), z0 + 3, KB.TOMB);
      candles(x0 + (k & 1 ? 6.5 : 0.5), 0.5, z0 + 2.5 + (k & 2 ? 0.5 : 0), 2.6);
      prop('klschaedel', x0 + 1.4 + (k & 1) * 3.4, 0, z0 + 0.5 + (k & 2 ? 0 : 4.9), 0.8);
      prop('klschaedel', x0 + 5.3 - (k & 1) * 4, 0, z0 + 3.4, 0.7);
    }
  }
  // Gerippe an den Wänden des Rings, Ketten von der Decke
  for (const x of [96.5, 102.5, 109.5, 116.5]) {
    on('hgerippe', x, 0.5, 40, 0.8, 's');
    on('hgerippe', x + 0.6, 0.5, 64, 0.8, 'n');
  }
  for (const z of [45.5, 58.5]) {
    on('hgerippe', 91, 0.5, z, 0.8, 'e');
    on('hgerippe', 120, 0.5, z + 1, 0.8, 'w');
  }
  for (const [x, z] of [
    [91.6, 40.6],
    [119.4, 40.6],
    [91.6, 63.4],
    [119.4, 63.4],
    [105.6, 44.5],
    [106.4, 58.5],
    [96.5, 51.4],
    [113.5, 52.6],
  ]) {
    prop('hkette', x, 2.5, z, 0.25, { hang: true });
  }

  // ================================================================ Streugut: Findlinge, Farn, Tropfsteine

  const dryAt = (i: number): boolean => kind[i] === 1 && !liquid[i] && !(flag[i] & (KL_GATE | KL_DOOR)) && !floorId[i];
  /** Steht die Zelle frei – ringsum nur trockener Boden desselben Bereichs? Dann versperrt ein Block dort keinen Weg. */
  const lone = (x: number, z: number): boolean => {
    const i = z * W + x;
    if (!dryAt(i)) return false;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (!dryAt(i + dz * W + dx) || zone[i + dz * W + dx] !== zone[i]) return false;
    return true;
  };
  // Findlinge und Felsnadeln in der Klamm, Findlinge im Pilzhof
  for (let z = 2; z < D - 2; z++) {
    for (let x = 2; x < W - 2; x++) {
      const i = z * W + x;
      if (zone[i] !== KZ.GORGE && zone[i] !== KZ.SHROOM) continue;
      if (!lone(x, z)) continue;
      const r = h2(x * 31 + 7, z * 17 + 3);
      if (r < 0.03) put(x, z, KB.BOULDER);
      else if (r < 0.05 && zone[i] === KZ.GORGE) put(x, z, KB.ROCK);
    }
  }
  for (let z = 2; z < D - 2; z++) {
    for (let x = 2; x < W - 2; x++) {
      const i = z * W + x;
      if (kind[i] !== 1) continue;
      const zn = zone[i];
      const r = h2(x * 13 + 5, z * 29 + 11),
        r2 = h2(x * 19 + 2, z * 7 + 23),
        r3 = h2(x * 5 + 31, z * 11 + 13);
      const px = x + 0.2 + 0.6 * r2,
        pz = z + 0.2 + 0.6 * r3;
      const gate = (flag[i] & (KL_GATE | KL_DOOR)) !== 0;
      if (liquid[i]) {
        // Seerosen auf den stillen Teichen
        const pond = zn === KZ.MOON || zn === KZ.SHROOM || (zn === KZ.GORGE && z <= 13 && z >= 6);
        if (liquid[i] === 1 && pond && r < 0.15) props.push({ sprite: 'klseerose' + (r2 < 0.4 ? 1 : 0), x: px, y: -WATER_DEPTH + 0.02, z: pz, w: 0.5 + 0.2 * r3, flat: true, rot: r2 * 6.28 });
        continue;
      }
      if (gate || floorId[i] === KF.BRIDGE || floorId[i] === KF.GRATE) continue;
      // Schilf am Ufer
      let shore = -1;
      for (let k = 0; k < 4; k++) {
        const j = i + DIRS[k][1] * W + DIRS[k][0];
        if (kind[j] === 1 && liquid[j] === 1) shore = k;
      }
      const green = zn === KZ.GORGE || zn === KZ.SHROOM || zn === KZ.MOON || zn === KZ.CAVE;
      if (shore >= 0 && green && r < 0.2) {
        prop('klschilf', x + 0.5 + DIRS[shore][0] * 0.34, 0, z + 0.5 + DIRS[shore][1] * 0.34, 0.6 + 0.25 * r2);
        continue;
      }
      if (ceil[i] > 0 && (zn === KZ.CAVE || zn === KZ.CRYS || zn === KZ.GLUT)) {
        // unter Fels: Tropfsteine an der Decke, hier und da einer am Boden; im Wurzelkeller hängen Wurzeln herab
        const cellar = zn === KZ.CAVE && z >= 72 && z <= 76 && x <= 31;
        if (r < 0.24) {
          if (cellar) prop('klranke' + (r2 < 0.5 ? 0 : 1), px, ceil[i], pz, 0.55 + 0.2 * r3, { hang: true });
          else {
            const v = r2 < 0.4 ? 0 : r2 < 0.7 ? 1 : 2;
            prop('kltropf' + v, px, ceil[i], pz, (v === 1 ? 0.44 : v === 0 ? 0.32 : 0.25) * (0.9 + 0.5 * r3), zn === KZ.GLUT ? { hang: true, tint: KL_SCORCH } : { hang: true });
          }
        } else if (r < 0.31 && !floorId[i]) prop('klstalag' + (r2 < 0.6 ? 0 : 1), px, 0, pz, r2 < 0.6 ? 0.36 : 0.5, zn === KZ.GLUT ? { tint: KL_SCORCH } : {});
        else if (r < 0.36 && zn === KZ.CAVE && !(flag[i] & KL_DARK)) prop('klbusch' + (r2 < 0.5 ? '' : 'g'), px, 0, pz, 0.6, { frames: 2, rate: 1.3, phase: r3 * 6, glow: 0.7 });
        continue;
      }
      if (floorId[i]) continue;
      if (zn === KZ.GORGE) {
        if (r < 0.05) prop('klfarn', px, 0, pz, 0.7 + 0.3 * r2);
        else if (r < 0.085) prop('klbusch', px, 0, pz, 0.6 + 0.2 * r2, { frames: 2, rate: 1.2, phase: r3 * 6, glow: 0.7 });
      } else if (zn === KZ.SHROOM) {
        if (r < 0.1) prop('klbusch' + (r2 < 0.6 ? 'g' : ''), px, 0, pz, 0.6 + 0.3 * r3, { frames: 2, rate: 1.2, phase: r3 * 6, glow: 0.7 });
        else if (r < 0.14) prop('klfarn', px, 0, pz, 0.7 + 0.3 * r2);
      } else if (zn === KZ.PSW) {
        if (r < 0.12) prop('klbuschg', px, 0, pz, 0.55 + 0.2 * r3, { frames: 2, rate: 1.2, phase: r3 * 6, glow: 0.7 });
      } else if (zn === KZ.PNW) {
        if (r < 0.07) prop('klfarn', px, 0, pz, 0.7);
      } else if (zn === KZ.GRAVE) {
        if (r < 0.03) prop('klschaedel', px, 0, pz, 0.6 + 0.2 * r2);
        else if (r < 0.05) prop('klfarn', px, 0, pz, 0.7);
      } else if (zn === KZ.CATA || zn === KZ.MAUS) {
        if (r < 0.035 && ceil[i] <= 2.5) prop('klschaedel', x + (r2 < 0.5 ? 0.3 : 0.7), 0, z + (r3 < 0.5 ? 0.3 : 0.7), 0.6);
      } else if (zn === KZ.ASH) {
        if (r < 0.025) prop('klschaedel', px, 0, pz, 0.7);
      }
      // Ranken an den Felswänden unter freiem Himmel
      if ((zn === KZ.GORGE || zn === KZ.SHROOM || zn === KZ.PNW || zn === KZ.PSW) && ceil[i] === 0 && r3 < 0.1) {
        const k = Math.floor(r2 * 4);
        const j = i + DIRS[k][1] * W + DIRS[k][0];
        if (kind[j] !== 0) continue;
        const y = 2.3 + 1.2 * r;
        const v = 'klranke' + (r < 0.5 ? 0 : 1);
        if (k === 0) on(v, x + 1, y, z + 0.5, 0.6, 'w', { hang: true });
        else if (k === 1) on(v, x, y, z + 0.5, 0.6, 'e', { hang: true });
        else if (k === 2) on(v, x + 0.5, y, z + 1, 0.6, 'n', { hang: true });
        else on(v, x + 0.5, y, z, 0.6, 's', { hang: true });
      }
    }
  }

  // ================================================================ aus dem Plan wird die Karte

  /**
   * Das Gebirge. Jede Zelle, über der kein Himmel steht – Fels, aber auch Höhlen, Gänge und Arkaden
   * samt allem, was darin steht –, bekommt eine Höhe: am Rand eines Hofs die seiner Mauer, dahinter
   * steigt es in Stufen an. So steht es lückenlos, von welchem Hof aus man auch hinaufsieht (die
   * Engine zieht über jedem Dach die Flanken, siehe CellType.over). Gebäude – überdachte Bereiche
   * mit eigener Mauerhöhe – behalten die ihre.
   */
  const hOf = new Uint8Array(N),
    ownOf = new Uint8Array(N),
    baseOf = new Uint8Array(N);
  const dist = new Int16Array(N).fill(-1);
  const queue: number[] = [];
  const massif = (i: number): boolean => kind[i] === 0 || ceil[i] > 0;
  const building = (i: number): boolean => kind[i] !== 0 && ceil[i] > 0 && KL_ZONES[zone[i]].ceil > 0 && KL_ZONES[zone[i]].wall > 0;
  /** über einer Decke steht mindestens eine volle Reihe: für Gesims oder Sturz */
  const need = (i: number): number => (kind[i] !== 0 ? Math.floor(ceil[i]) + 1 : 0);
  for (let z = 0; z < D; z++) {
    for (let x = 0; x < W; x++) {
      const i = z * W + x;
      if (!massif(i)) continue;
      if (building(i)) {
        hOf[i] = baseOf[i] = KL_ZONES[zone[i]].wall;
        ownOf[i] = zone[i];
        dist[i] = 0;
        continue;
      }
      // am Rand eines Hofs: so hoch wie dessen Mauer – grenzen zwei an, die höhere
      let h = 0,
        own = 0;
      for (const [dx, dz] of DIRS) {
        const nx = x + dx,
          nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= W || nz >= D) continue;
        const j = nz * W + nx;
        if (kind[j] !== 1 || ceil[j] > 0) continue;
        const hj = klWallAt(zone[j], x, z);
        if (hj > h) {
          h = hj;
          own = zone[j];
        }
      }
      if (h === 0) continue;
      hOf[i] = baseOf[i] = Math.max(h, need(i));
      ownOf[i] = own;
      dist[i] = 0;
      queue.push(i);
    }
  }
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k];
    const x = i % W,
      z = (i / W) | 0;
    const d = dist[i] + 1;
    // jede zweite Reihe eine Stufe höher, drei Stufen weit
    const up = d >= 2 && d <= 6 && d % 2 === 0 ? 1 : 0;
    for (const [dx, dz] of DIRS) {
      const nx = x + dx,
        nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= W || nz >= D) continue;
      const j = nz * W + nx;
      if (!massif(j) || building(j)) continue;
      const h = Math.max(hOf[i] + up, need(j));
      if (dist[j] < 0) {
        dist[j] = d;
        queue.push(j);
      } else if (dist[j] !== d || h <= hOf[j]) continue;
      // gleich weit von zwei Rändern: der höhere gewinnt
      hOf[j] = h;
      ownOf[j] = ownOf[i];
      baseOf[j] = baseOf[i];
    }
  }
  for (let i = 0; i < N; i++) if (massif(i) && dist[i] < 0) hOf[i] = baseOf[i] = Math.max(4, need(i));

  /**
   * Textur der Reihe r des Mauerwerks in Zelle i, vom Nachbarn vi aus gesehen. Einem Raum zeigt es
   * dessen Mauerwerk – unter einem Dach bis an die Decke, unter freiem Himmel bis zur Krone seiner
   * Mauer; was darüber hinausragt, und jede Flanke im Gebirge, ist das eigene Gestein der Zelle.
   */
  const face = (r: number, i: number, vi: number): number => {
    const x = i % W,
      z = (i / W) | 0;
    const h = hOf[i];
    if (kind[vi] !== 0) {
      // Laibung von Fallgittern und Türen: Pfosten mit Führungsnut
      if (r < DOOR_H && kind[vi] === 1 && flag[vi] & (KL_GATE | KL_DOOR)) return T.OSS_JAMB;
      const zn = zone[vi];
      if (ceil[vi] > 0) {
        if (r < ceil[vi]) return KL_ZONES[zn].tex(r, false, x, z);
      } else if (!building(i)) {
        const H = klWallAt(zn, x, z);
        if (r < H) return KL_ZONES[zn].tex(r, h === H && r === H - 1, x, z);
      }
    }
    const Z = KL_ZONES[ownOf[i]];
    if (r < baseOf[i]) return Z.tex(r, r === h - 1, x, z);
    return Z.glut ? klGlutRock(r, r === h - 1, x, z) : klRock(r, r === h - 1, x, z);
  };
  const rowTex =
    (r: number): Tex =>
    (x, z, dx, dz) =>
      face(r, z * W + x, (z - dz) * W + x - dx);

  const cells: Record<string, CellType> = {};
  const chars = new Map<string, string>();
  const charOf = (key: string, make: () => CellType): string => {
    let c = chars.get(key);
    if (c === undefined) {
      c = key === '#' ? '#' : String.fromCharCode(0x100 + chars.size);
      chars.set(key, c);
      cells[c] = make();
    }
    return c;
  };
  // jenseits des Kartenrands steht Fels (zu sehen ist er nie)
  charOf('#', () => ({ solid: true, height: 4, ceil: 0, segs: [{ y0: 0, y1: 4, tex: T.KL_ROCK }] }));
  const wallType = (h: number): CellType => ({ solid: true, height: h, ceil: 0, segs: Array.from({ length: h }, (_, r) => ({ y0: r, y1: r + 1, tex: rowTex(r) })) });
  const blockType = (B: KlBlock): CellType => {
    const c: CellType = { solid: true, height: B.height, ceil: 0, segs: B.segs };
    if (B.topTex !== undefined) c.topTex = B.topTex;
    if (B.footTex !== undefined) c.footTex = B.footTex;
    return c;
  };

  /** Sturz des Fallgitters: der Schädel sitzt auf den beiden mittleren Zellen, außen läuft nur der Fries weiter */
  const archTex = (x: number, z: number, dx: number, dz: number): number => {
    const i = z * W + x;
    const off = ((flag[i] & KL_AXIS_X ? z : x) + 0.5 - mid[i]) * (dz === -1 || dx === 1 ? 1 : -1);
    return off === -0.5 ? T.OSS_ARCH_L : off === 0.5 ? T.OSS_ARCH_R : T.KL_ARCH_PLAIN;
  };
  /** Gesims über einer Arkade: das des Raums, aus dem man hinsieht */
  const trimTex = (x: number, z: number, dx: number, dz: number): number => KL_ZONES[zone[(z - dz) * W + x - dx]].trim;
  /** Mauerwerk über einer Decke der Höhe c, bis hinauf auf t: Sturz (1 = Fallgitter, 2 = Tür) oder Gesims, darüber Reihe um Reihe */
  const lintelOf = (c: number, t: number, special: number): Seg[] => {
    const segs: Seg[] = [];
    let r = Math.floor(c);
    if (special) {
      segs.push({ y0: c, y1: c + 1, tex: special === 1 ? archTex : T.KL_DOOR_ARCH });
      r++;
    } else if (c > r) {
      segs.push({ y0: c, y1: r + 1, tex: trimTex });
      r++;
    }
    for (; r < t; r++) segs.push({ y0: r, y1: r + 1, tex: rowTex(r) });
    return segs;
  };

  const rows: string[] = [];
  for (let z = 0; z < D; z++) {
    let row = '';
    for (let x = 0; x < W; x++) {
      const i = z * W + x;
      const zn = zone[i];
      const Z = KL_ZONES[zn];
      const h = hOf[i];
      if (kind[i] === 0) {
        row += charOf(`w${h}`, () => wallType(h));
        continue;
      }
      const c0 = ceil[i];
      const dark = (flag[i] & KL_DARK) !== 0;
      const sh = shadeV[i] !== KL_AUTO ? shadeV[i] : c0 > 0 ? Z.shade : undefined;
      if (kind[i] === 2) {
        const B = KL_BLOCKS[block[i]];
        if (c0 === 0) row += charOf(`b${block[i]}`, () => blockType(B));
        else if (B.height < c0) {
          // niedrig, unter einem Dach: die Decke zieht sich über den Block hinweg – und über ihr steht das Gebirge
          row += charOf(`u${block[i]}:${zn}:${dark ? 'd' : sh}:${c0}:${h}`, () => ({ ...blockType(B), roofTex: Z.ceilTex, shade: dark ? -1 : (sh ?? 0), over: h, lintel: lintelOf(c0, h, 0) }));
        } else {
          // trägt die Decke: über ihr wächst der Pfeiler als Fels weiter
          row += charOf(`t${block[i]}:${h}`, () => {
            const segs = [...B.segs];
            for (let r = Math.ceil(B.height); r < h; r++) segs.push({ y0: r, y1: r + 1, tex: rowTex(r) });
            return { ...blockType(B), height: Math.max(B.height, h), segs };
          });
        }
        continue;
      }
      const f = flag[i];
      const special = f & KL_GATE ? 1 : f & KL_DOOR ? 2 : 0;
      const m = Math.round(mistV[i] * 20);
      row += charOf(`o${zn}:${c0}:${c0 > 0 ? h : 0}:${floorId[i]}:${liquid[i]}:${f}:${sh}:${m}:${tint[i]}`, () => {
        const sill = f & KL_AXIS_X ? T.OSS_SILL_V : T.OSS_SILL_H;
        const c: CellType = {
          solid: false,
          height: 0,
          ceil: c0,
          floorTex: liquid[i] === 1 ? T.WATER : liquid[i] === 2 ? T.LAVA : special ? sill : floorId[i] ? KL_FLOORS[floorId[i]] : Z.floor,
        };
        if (c0 > 0) {
          c.ceilTex = special ? sill : Z.ceilTex;
          c.over = h;
          c.lintel = lintelOf(c0, h, special);
        }
        if (liquid[i] === 1) c.water = true;
        if (liquid[i] === 2) c.lava = true;
        if (floorId[i] === KF.BRIDGE) c.riserTex = T.BRIDGE;
        if (f & KL_GATE) c.gate = true;
        if (f & KL_DOOR) c.door = true;
        if (dark) c.dark = true;
        else if (sh !== undefined) c.shade = sh;
        if (m > 0) {
          c.mist = m / 20;
          c.mistTint = tint[i];
        }
        return c;
      });
    }
    rows.push(row);
  }
  return { map: rows, cells, lights, props, doorHue };
}

const KLAMM = planKlamm();

const NEBELKLAMM: ArenaDef = {
  id: 'klamm',
  name: 'DIE NEBELKLAMM',
  where: 'IN DER NEBELKLAMM',
  unlockMinutes: 3,
  cells: KLAMM.cells,
  map: KLAMM.map,
  rimTex: T.BLOCKS,
  bankTex: T.WATERRIM,
  // Mauern, Felswände und Dächer stehen verschieden hoch nebeneinander – und die Kolosse sind Bilder aus vielen Kacheln
  stacked: true,
  flanks: true,
  readable: true,
  // an die 140 Lichter: es brennen die nächsten
  lightReach: 22,
  lightBudget: 40,
  glowReach: 4.6,
  // sechzehn Fallgitter um neun Bereiche: damit der Wechsel auffällt, sind mehr unten als anderswo
  gatesDown: [3, 5, 6],
  mistTide: true,
  doorCol: (x, z) => KLAMM.doorHue.get(Math.floor(z) * KL_W + Math.floor(x)) ?? AMBER,
  falls: [{ x: 64, z: 4, y: -WATER_DEPTH, dx: 0, dz: 1, w: 2 }],
  // auf dem Rost über der Glutrinne: der Blick geht über den Glutgraben zum Altar – und durch das Nordtor in die Klamm
  start: { x: 64, z: 62, yaw: -Math.PI / 2 },
  altar: { x: 64, z: 52 },
  tip: 'IM FINSTERN BRENNT DIE LAMPE - DER NEBEL KOMMT IN FLUTEN',
  tipCol: [0.6, 1, 0.9],
  // die Klamm ist weitläufig: der Nachschub kommt aus der Nähe
  spawnPath: 34,
  // mehr von dem, was aus Nebel und Finsternis kommt: Irrlichter, Schädel, Springer – und Blutschwingen
  mix: { wraith: 1.3, skull: 1.15, leaper: 1.15, alb: 1.35, bat: 1.25 },
  musicKey: -1,
  boss: 'DER NEBELFÜRST',
  bossKind: 'mist',
  bossTint: [0.72, 1, 0.95],
  theme: {
    fog: [0.02, 0.045, 0.055],
    fogDensity: 0.036,
    ambient: [0.12, 0.148, 0.18],
    moonDir: [0.42, 0.78, 0.46],
    moonCol: [0.165, 0.225, 0.31],
    // die Glut scheint rot, das Wasser türkis
    glow: [1.25, 0.4, 0.07],
    glow2: [0.08, 0.5, 0.62],
    // Schwaden: kühl über dem Wasser der Klamm, fahlgrün über Gräbern und Pilzen
    mist: { a: [0.15, 0.3, 0.33], b: [0.24, 0.33, 0.19], k: 0.3 },
    sky: {
      top: [0.008, 0.016, 0.035],
      horizon: [0.06, 0.2, 0.24],
      auroraA: [0.1, 0.95, 0.8],
      auroraB: [0.55, 0.3, 0.95],
      moon: [0.75, 0.86, 0.9],
      moonDark: [0.45, 0.56, 0.68],
      halo: [0.2, 0.38, 0.5],
      ridge: [0.012, 0.03, 0.04],
    },
  },
  lights: () => KLAMM.lights.map((l) => ({ ...l })),
  props: () => KLAMM.props.map((p) => ({ ...p })),
};

export const ARENAS: ArenaDef[] = [GRUFT, KRYPTA, BEINHAUS, STUFENSTADT, STURMFESTE, FROSTWARTE, HOELLE, LABOR, NEBELKLAMM];
