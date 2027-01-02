// Wie eine Arena beschrieben wird: Karte, Lichter, Requisiten und was sie sonst mitbringt.
import type { Himmelsname } from '../art/himmel';
import type { RGB, Theme } from '../gfx/renderer';
import type { Arena, CellType, Tex } from './arena';
import type { Emit } from './formen';
import type { Lichtart, TurmDef } from './turm/plan';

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
  /** Fackel an einer Wand: so weit steht sie davon ab (x, z) – dazwischen sitzt ihr Halter */
  wall?: [number, number];
  phase: number;
  /**
   * Statt des gewöhnlichen Flackerns: 'steady' = brennt ruhig; die übrigen: Leuchten im Turm (turm/plan.ts).
   */
  mode?: 'steady' | Lichtart;
  /** brennt, so weit weg man auch steht (sonst nur bis ArenaDef.lightReach) – nur für Wahrzeichen: jedes solche Licht kostet immer */
  far?: boolean;
}

/** Ein Licht, das immer gleich brennt: es wird beim Laden einmal ausgerechnet, mit Schatten (siehe bake.ts) */
export interface FixedLight {
  x: number;
  y: number;
  z: number;
  radius: number;
  col: RGB;
  /** Strahler: leuchtet nur in diese Richtung (Einheitsvektor), mit diesem halben Öffnungswinkel */
  dir?: [number, number, number];
  cone?: number;
}

/**
 * Polierter Boden: steht die Kamera in diesem Rechteck, spiegeln sich in glänzenden Kacheln (GLOSS in art/tiles/index.ts),
 * die auf Höhe `y` liegen, Wände, Lichter und alles, was darüber steht. Zum Rand hin verliert sich der Glanz.
 */
export interface MirrorDef {
  y: number;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  /** wie blank er ist (0..1) */
  k: number;
  /** auch der Himmel spiegelt sich darin (Pfützen und Becken im Freien) */
  sky?: boolean;
}

/**
 * Requisite: ein Sprite, das fest in der Arena steht – Wimpel, Grabsteine, Ketten, Schilder.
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
  /** liegt flach auf dem Boden (Laub); `w` ist die Kantenlänge, `rot` die Drehung */
  flat?: boolean;
  rot?: number;
  /** leuchtet von selbst (0..1) */
  glow?: number;
  tint?: RGB;
  /** flattert im Wind: je stärker die Böe, desto schneller die Bilder */
  wind?: boolean;
  /** auch aus großer Ferne zu sehen (sonst blendet die Arena ferne Requisiten aus) */
  far?: boolean;
  /** Dampf, kalter Dunst bzw. Schwefeldampf, der hier aufsteigt – oder Wasser, das herabtropft und unten Ringe zieht */
  emit?: 'steam' | 'mist' | 'fume' | 'drip';
  /** 'shaft' = Lichtschacht (kein Sprite: `w` ist sein Radius, `h` seine Höhe) */
  role?: 'shaft';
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

/** Ein Rad auf seinem Pfahl, in das der Blitz schlägt (mechanics/gewitter.ts): `top` = so hoch ragt es über null, rx, rz = Halbachsen seiner Lache */
export interface RodDef {
  x: number;
  z: number;
  top: number;
  rx: number;
  rz: number;
}

/**
 * Wurfkreis (mechanics/wurf.ts): wer ihn betritt – der Spieler wie die Brut –, den schleudert er in hohem Bogen von (x,z) nach (tx,tz).
 * Er belegt die vier Zellen um seine Mitte (eine Zellenecke).
 */
export interface LeapDef {
  x: number;
  z: number;
  tx: number;
  tz: number;
  col: RGB;
}

/** Irrstern (mechanics/irrsterne.ts): ein Licht, das im Abstand r um (x,z) kreist, auf Höhe y, die um `bob` schwankt; turn = Bogenmaß je Sekunde */
export interface StarDef {
  x: number;
  z: number;
  r: number;
  y: number;
  col: RGB;
  turn: number;
  phase: number;
  bob: number;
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

/** Ein Ort in einer Arena, die ein Level ist (mechanics/stationen.ts) */
export interface StationDef {
  name: string;
  /** So viele Wellen muss man hier überstehen, bis es weitergeht */
  waves: number;
  /** Hier kommt man an (oder steht von Anfang an) – und dorthin geht es von der Station davor */
  start: { x: number; z: number; yaw: number };
  altar: { x: number; z: number };
  /** Eine Zelle des Fallgitters, das hinter dem Spieler fällt (fehlt der ersten) – und eine dessen, das zur nächsten führt (fehlt der letzten) */
  back?: [number, number];
  forth?: [number, number];
  /** Farbstimmung (Standard: die der Arena) */
  theme?: Theme;
  /** Gemalter Himmel (Standard: der der Arena; null: hier wird er gerechnet) */
  himmel?: Himmelsname | null;
  /** Wer hier zum Blutmond erwacht (siehe ArenaDef) */
  boss?: string;
  bossKind?: ArenaDef['bossKind'];
  /** Hier treibt Funkenflug, und der Funkensturm zieht auf (siehe ArenaDef.embers) */
  embers?: boolean;
  /** Hier gewittert es, und der Blitz fährt in diese Räder (siehe ArenaDef.rods) */
  rods?: RodDef[];
  /** Hier zieht der Sog (siehe ArenaDef.pull) */
  pull?: boolean;
  /** steht bei der Ankunft unter dem Namen */
  tip?: string;
}

export interface ArenaDef {
  id: string;
  name: string;
  /** Ortsangabe für Sätze wie „Schaffe Welle 8 im Klosterhof“ */
  where: string;
  /**
   * Diese Welle muss man in der vorherigen Arena geschafft haben, damit diese
   * freigeschaltet wird (0 = von Anfang an offen).
   */
  unlockWave: number;
  /** So viele Wellen hat sie, dann ist sie bezwungen – fehlt die Angabe, sind es WAVES (data/waves.ts) */
  waves?: number;
  /** Die Arena ist ein Level: diese Orte liegen hintereinander, zwischen ihnen Fallgitter (mechanics/stationen.ts). `waves`, `start` und `altar` sind dann die Summe und der erste davon */
  stations?: StationDef[];
  /** Die Arena ist eine Etage des Turms (turm/turm.ts): ihre erste und letzte Station sind die Aufzüge */
  turm?: TurmDef;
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
  /** Große Fenster über blankem Boden: Durch sie geht der Himmel unter dem Horizont weiter, im Boden steht er kopf (Renderer.floating) */
  durchblick?: boolean;
  /** Textur der Ufer, vom Wasser aus gesehen (Standard: rimTex) */
  bankTex?: number;
  /** Textur der Oberseite niedriger Mauern, auf die man von weiter oben hinabsieht */
  capTex?: number;
  /** So weit (in Zellen) scheinen Glut bzw. Wasser auf Boden und Wände (Standard: 3,4) */
  glowReach?: number;
  start: { x: number; z: number; yaw: number };
  /** Mitte des Altars – dort erscheinen die Kerne */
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
  /** So hell leuchtet hier das Mündungsfeuer (1 = normal; weniger, wo es ohnehin hell ist) */
  flare?: number;
  /** Tonart der Musik: Halbtöne über bzw. unter dem Grundton der ersten Arena */
  musicKey?: number;
  /** Name des Fürsten, der hier zum Blutmond erwacht (Standard: DER GRUFTFÜRST) */
  boss?: string;
  /**
   * 'ash' = der Aschefürst: Glutgeschosse und Glutsäulen statt Flüchen.
   * 'bone' = der Gebeinfürst: wenn er Irrlichter ruft, wechseln die Fallgitter außer der Reihe.
   * 'hell' = der Höllenfürst: Höllenfeuer, das den Spieler in Brand setzt, und der Funkensturm.
   * 'mist' = der Nebelfürst: statt des Fluchrings ruft er die Nebelflut.
   * 'storm' = der Rabenfürst: statt des Fluchrings ruft er den Blitz in alle Räder zugleich.
   * 'sun' = der Sonnenfresser: statt des Fluchrings ruft er den Sog.
   */
  bossKind?: 'ash' | 'bone' | 'hell' | 'mist' | 'storm' | 'sun';
  /** Es gewittert: Regen im Freien, und immer wieder schlägt der Blitz in eines dieser Räder – und in alles, was in seiner Lache steht */
  rods?: RodDef[];
  /** Wurfkreise von Insel zu Insel */
  leaps?: LeapDef[];
  /** Fels unter schwebenden Inseln (siehe CellType.abyss; Standard: rimTex) */
  rockTex?: Tex;
  /**
   * Der Sog: immer wieder zerrt das Schwarze Loch im Norden an allem, was dort draußen steht (mechanics/sog.ts). Schutz bietet, was
   * zwischen einem und ihm steht – oder ein Dach.
   */
  pull?: boolean;
  /** Irrsterne: wandernde Lichter */
  stars?: StarDef[];
  /** Wasserfälle der Arena */
  falls?: FallDef[];
  /**
   * Funkenflug: unter freiem Himmel treibt Glut durch die Luft – und immer wieder zieht der
   * Funkensturm auf, der dort Glutbrocken regnen lässt und alles in Brand setzt, was kein Dach findet.
   */
  embers?: boolean;
  /** Lichter, die weiter als so von der Kamera entfernt sind, bleiben dunkel (Standard: 25) */
  lightReach?: number;
  /**
   * Höchstens so viele Lichter der Arena brennen zugleich – die nächsten. Für Arenen mit so vielen
   * Lichtern, dass sonst die 64 des Shaders nicht reichten (der Rest bleibt für Schüsse, Brut und Beute).
   */
  lightBudget?: number;
  /** Festes Licht: beliebig viele Leuchten, die immer gleich brennen (siehe bake.ts) */
  fixed?: (a: Arena) => FixedLight[];
  /** Alle Kacheln doppelt so fein (art/tiles/fein/verfeinern.ts), nicht nur die, die eigens so gezeichnet sind. Ganz oder gar nicht: feine neben groben Mauern sähen falsch aus */
  fein?: boolean;
  /** Gemalter Himmel (art/himmel) statt des gerechneten: gezeichneter Mond, Wolken, Stadt am Horizont. Die Farben kommen weiter aus `theme.sky` */
  himmel?: Himmelsname;
  /** Polierte Böden, in denen sich der Raum spiegelt */
  mirrors?: MirrorDef[];
  /** Hier steht Wasser auf dem Boden (nur knöcheltief, ohne Wirkung): wer hindurchläuft, zieht Ringe – siehe mechanics/yard.ts */
  wet?: (x: number, z: number) => boolean;
  /** Plätze, auf denen Raben hocken (x, y, z): auf jedem zweiten sitzt anfangs einer */
  ravens?: [number, number, number][];
  /** Stellen am Ufer der Glut (x, z), an denen Glutechsen sitzen – siehe mechanics/newts.ts */
  newts?: [number, number][];
  /**
   * Schädel, die sich nach dem Spieler umdrehen – siehe mechanics/gaffer.ts: Ort (untere Mitte), Blickrichtung in Ruhe
   * (Winkel wie bei `start.yaw`) und Höhe in Schritten; `giant` = der des Riesen
   */
  gazers?: { x: number; y: number; z: number; yaw: number; h?: number; giant?: boolean }[];
  /** Die Knochenorgel zieht die Fallgitter: der Organist davor und die Rose, deren zwölf Blätter sie zeigen – siehe mechanics/orgel.ts */
  organ?: OrganDef;
  /** Kulisse: Requisiten und Lichterketten */
  props?: (a: Arena) => PropDef[];
  strings?: (a: Arena) => StringDef[];
  /** Körper im Netz der Karte, die zu keiner Zelle gehören (formen.ts) – nur zum Ansehen: Weg, Schuss und Blick wissen nichts von ihnen */
  bodies?: (a: Arena, emit: Emit) => void;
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
  /**
   * Nebelflut: aus den Zellen mit stehendem Nebel (CellType.mist) quillt er immer wieder hervor und
   * kriecht durch die ganze Arena – nur wo Glut den Boden heizt, hält er sich nicht.
   */
  mistTide?: boolean;
  /** Hier heißt die Flut anders, sie kriecht höchstens so viele Schritte weit (sonst überallhin), und der Nebelfürst ruft sie erst nach so vielen Sekunden wieder */
  flut?: { name: string; weit: number; pause: number };
  /**
   * So viele Fallgitter sind in den Wellen 1, 2–3 und danach höchstens unten (Standard: 2, 3, 4) –
   * weitläufige Arenen mit vielen Gittern brauchen mehr, damit der Wechsel auffällt.
   */
  gatesDown?: [number, number, number];
  /** Farbe der Rune auf einer Tür, je nachdem, wo sie steht (Standard: Bernstein) */
  doorCol?: (x: number, z: number) => RGB;
}

/** Knochenorgel und Rose (Beinhaus) */
export interface OrganDef {
  /** wo der Organist sitzt (untere Mitte) */
  x: number;
  y: number;
  z: number;
  /** Mündungen der Pfeifen, aus denen es beim Spiel bläst */
  pipes: [number, number, number][];
  /** die Rose: Mitte und Breite in Schritten; sie steht quer zur z-Achse, das Bild gilt von Süden her */
  rose: { x: number; y: number; z: number; w: number };
}
