// Wie eine Arena beschrieben wird: Karte, Lichter, Requisiten und was sie sonst mitbringt.
import type { RGB, Theme } from '../gfx/renderer';
import type { Arena, CellType } from './arena';
import type { EType } from './data/enemies';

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
  /** er liegt um das Schwimmbecken: sinkt dessen Spiegel, spiegelt nur noch das Wasser */
  pool?: boolean;
}

/** Schwimmbecken (siehe POOL in gfx/shaders.ts): Zellen von (x0, z0) bis vor (x1, z1). Wo das Wasser tief steht, kommt niemand hinein. */
export interface PoolDef {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  /** der Wasserspiegel, solange es voll ist – und sein tiefster Grund */
  y: number;
  floor: number;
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
   * 'shaft' = Lichtschacht (kein Sprite: `w` ist sein Radius, `h` seine Höhe),
   * 'beam' = Lichtkegel eines Projektors (kein Sprite: von hier nach `to`, dort so breit wie `w`).
   * Im Erdgeschoss des Turms: 'glanz' = derselbe Kegel, aber ruhig (Strahler an einer Säule),
   * 'dreh' = Drehtür (`w` = Breite eines Flügels, `h` = Höhe),
   * 'kabine' = Aufzug im gläsernen Schacht (fährt von `y` aus `h` Einheiten hinauf und wieder herab),
   * 'planeten' = die Planetenuhr (`w` = äußerste Bahn), 'brunnen' = Lichtbrunnen (`h` = Höhe des Strahls),
   * 'lauf' = Lauflicht von hier nach `to` mit `frames` Birnen, 'sucher' = Suchscheinwerfer, `h` lang.
   * Im Kontor darüber: 'paternoster' = Kabinen im offenen Schacht (`h` = Höhe des Durchgangs, `rate` = Tempo, negativ = hinab),
   * 'rohrpost' = Rohrstück nach `to` (`h` = Länge der ganzen Leitung, `phase` = so weit liegt dieses Stück darin),
   * 'ventilator' = Deckenventilator (`w` = Durchmesser), 'luftschiff' = Luftschiff (`w` = Länge, `h` = Weg bis zur Wiederkehr).
   * Im Hochbahnhof: 'gegenzug' = fährt auf Gleis 2 durch die Halle (`w` = Länge der Halle), 'klapptafel' = Klappen der Abfahrtstafel,
   * 'modellbahn' = Zug auf der Modellbahn, 'quecksilber' = flackernder Schein eines Gleichrichters, 'signal' = zeigt, ob der Zug fahren darf.
   * Im Neonviertel: 'krake' = der Tintenfisch aus Neonröhren (`w` = Maßstab, `h` = 1 nach Süden, -1 nach Norden), 'blaulicht' = Balken auf
   * dem Streifenwagen, 'tanzboden' = Felder, die im Takt leuchten (`w` mal `h` Zellen), 'ledwand', 'laser', 'kopf' = beweglicher Scheinwerfer.
   * Im Grandhotel: 'spiegelkugel' (hängt an `y`), 'kreuz' = Drehkreuz eines Roulettetischs, 'treibt' = schwimmt auf dem Becken.
   */
  role?: 'eye' | 'shaft' | 'beam' | 'glanz' | 'dreh' | 'kabine' | 'planeten' | 'brunnen' | 'lauf' | 'sucher' | 'paternoster' | 'rohrpost' | 'ventilator' | 'luftschiff' | 'spiegelkugel' | 'kreuz' | 'treibt' | 'gegenzug' | 'klapptafel' | 'modellbahn' | 'quecksilber' | 'signal' | 'krake' | 'blaulicht' | 'tanzboden' | 'ledwand' | 'laser' | 'kopf';
  to?: [number, number, number];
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

/** Ein Posten im Turm: wer dort steht, und wo */
export interface PostDef {
  type: EType;
  x: number;
  z: number;
}

/** Eine Welle auf einer Etage des Turms: die Verstärkung, die nach dem Alarm nachrückt. */
export interface FloorWave {
  /** so schwer wie diese Welle der Arenen: Tempo der Bande, Druck, Vorrat */
  grade: number;
  /** Verstärkung: Kontingent (Kosten), Nachschub je Sekunde, Platz, Verlauf – wie der Plan einer Welle */
  plan: { cost: number; rate: number; room: number; shape: 'steady' | 'surges' | 'swell' | 'rush' };
  /** wer nachrückt: Art, Gewicht und wie viele davon höchstens zugleich */
  cast: { type: EType; weight: number; max: number }[];
  /** Hinweis unter dem Banner dieser Welle (unter dem der ersten steht der Hinweis der Etage) */
  tip?: string;
  /** Mitte des Depots, an dem in dieser Welle die Kerne liegen (Standard: der Altar der Karte) */
  depot?: { x: number; z: number };
}

/** Der Sicherungskasten: ist Welle `after` überstanden, wird es dunkel auf der Etage – bis man hier genug Zeit verbracht hat. */
export interface FuseDef {
  after: number;
  /** davor muss man stehen */
  x: number;
  z: number;
  /** so lange (s) – wer weggeht, verliert langsam wieder, was er geschafft hat */
  time: number;
  /** wer den Lärm hört und einer nach dem anderen durch die Treppenhäuser kommt, sobald man anfängt */
  raid: EType[];
}

/** Das Ventil: nach Welle `after` lässt man an ihm das Schwimmbecken der Karte (ArenaDef.pool) leerlaufen – erst dann geht auf, was an seinem Grund liegt. */
export interface ValveDef {
  after: number;
  /** davor muss man stehen */
  x: number;
  z: number;
  /** so lange (s) – wer weggeht, findet es so vor, wie er es verlassen hat */
  time: number;
  /** wer den Lärm hört, sobald man anfängt */
  raid: EType[];
  /** das Handrad: seine Mitte, sein Durchmesser, und in welcher Richtung seine Fläche verläuft */
  wheel: { x: number; y: number; z: number; w: number; face: [number, number] };
  /** wo das Wasser abläuft: dort dreht sich der Strudel */
  drain: { x: number; z: number };
}

/** Ein Lichtschalter: davor muss man stehen, bis er umgelegt ist */
export interface LeverDef {
  /** wo er ist, wie es im Bild steht */
  name: string;
  x: number;
  z: number;
  /** in dieser Farbe strahlt danach sein Teil der Sonne */
  col: RGB;
  /** der Schaltkasten selbst: untere Mitte seines Bilds */
  box: [number, number, number];
}

/** Das Sonnentor: nach Welle `after` gehen mehrere Lichtschalter in Betrieb. Sind alle umgelegt, geht das Tor auf. */
export interface LeversDef {
  after: number;
  /** so lange steht man vor jedem (s) */
  time: number;
  at: LeverDef[];
  /** wer kommt, sobald man an einem beginnt */
  raid: EType[];
  /** die Sonne über dem Tor: Mitte, und so breit ist sie; jeder Schalter lässt einen Teil von ihr leuchten */
  sun: { x: number; y: number; z: number; w: number };
}

/**
 * Ein Schloss im Turm: es versperrt eine oder mehrere Türen – und mit ihnen einen Flügel der Etage –, bis
 * seine Bedingung erfüllt ist. Genau eine davon gilt: `wave` = diese Welle der Etage ist überstanden,
 * `fuse` = nach einer Welle fällt der Strom aus, und erst wer am Sicherungskasten ausharrt, bringt ihn zurück,
 * `kills` = so viele Gegner sind auf der Etage gefallen (und man kommt schon an die Tür heran), `card` = nach dieser Welle liegt dort, wo der Letzte
 * gefallen ist, eine Schlüsselkarte – sie öffnet die Türen, sobald man damit vor einer steht –, `levers` = nach einer
 * Welle sind an mehreren Stellen der Etage Lichtschalter umzulegen, `valve` = nach einer Welle ist das Schwimmbecken
 * leerlaufen zu lassen, `train` = nach einer Welle geht es mit dem Zug weiter, `rescue` = nach einer Welle ist jemand zu befreien.
 */
export interface LockDef {
  /** Name des Flügels, wie er im Bild steht */
  name: string;
  /** die Türen: eine Stelle in jeder von ihnen */
  doors: { x: number; z: number }[];
  wave?: number;
  kills?: number;
  card?: number;
  fuse?: FuseDef;
  levers?: LeversDef;
  valve?: ValveDef;
  train?: TrainDef;
  rescue?: RescueDef;
  /** wer dahinter Posten steht – sie sind erst da, wenn das Schloss aufgeht */
  posts?: PostDef[];
  /** dort liegt eine Sonderwaffe (mit ein paar Herzen), sobald das Schloss aufgeht */
  gift?: { x: number; z: number };
}

/**
 * Ein Zug, mit dem es auf der Etage weitergeht (mechanics/zug.ts): nach Welle `after` stellt man an einem Hebel das Signal auf
 * Fahrt – dann gehen seine Türen auf (LockDef.doors). Ist der Spieler eingestiegen, fährt er ab, die nächste Welle kommt an
 * Bord, und nach ihr hält er an der Endstation.
 */
export interface TrainDef {
  after: number;
  /** hier steht man, um den Hebel umzulegen; so lange (s) dauert es, und wer dabei stört */
  x: number;
  z: number;
  time: number;
  raid: EType[];
  /** der Hebel */
  lever: { x: number; y: number; z: number };
  /** das Innere des Zuges (Zellen, einschließlich) – und die Stelle, zu der man beim Einsteigen läuft */
  car: { x0: number; z0: number; x1: number; z1: number };
  seat: { x: number; z: number };
  /** die Tür zur Endstation: sie geht erst auf, wenn er hält */
  out: { x: number; z: number };
  /** Läden, die bei der Abfahrt vor die Fenster zum Bahnsteig fallen: ihre Ebene, die Höhe der Fenster, von Zelle bis Zelle */
  blinds: { z: number; y0: number; y1: number; x: [number, number][] };
}

/**
 * Eine Geisel (mechanics/rettung.ts): nach Welle `after` weist der Weg zu ihr. Man bleibt bei ihr stehen, bis die Fesseln durch
 * sind; dann geht das Schloss auf, sie läuft mit, und die nächste Welle rückt an.
 */
export interface RescueDef {
  after: number;
  /** hier sitzt sie; so lange (s) dauert es, und wer dabei stört */
  x: number;
  z: number;
  time: number;
  raid: EType[];
  /** wie sie heißt; ihre Nachricht zu Beginn, wo sie zu finden ist, was sie sagt, wenn sie frei ist, und beim Ablegen */
  name: string;
  call: string;
  hint: string;
  thanks: string;
  bye: string;
  /** das hat sie beiseitegeschafft: Munition und, falls noch eine fehlt, eine Waffe */
  gift: { x: number; z: number };
  /** ihr Boot: so kommt es (from), hier macht es fest, bis dahin (x) fährt es davon, dorthin (Leuchtreklame) geht dabei der Blick zurück */
  boat: { x: number; z: number; from: { x: number; z: number }; end: number; krake: { x: number; z: number } };
}

/** Etwas, das hochgeht, wenn man darauf schießt (mechanics/knall.ts) */
export interface BangDef {
  kind: 'gas' | 'trafo';
  x: number;
  z: number;
}

/**
 * Eine Etage des Turms (Modus Turmsturm). Statt endloser Wellen gibt es je Etage eine Besatzung: Posten,
 * die schon dort stehen, und Verstärkung, die in einer oder mehreren Wellen über die Treppenhäuser
 * nachrückt. Ist die letzte überstanden, gibt der Aufzug die Fahrt nach oben frei.
 */
export interface FloorDef {
  /** Nummer der Etage, wie sie im Bild steht (0 = Erdgeschoss) */
  no: number;
  /** die Wellen, die man hier überstehen muss */
  waves: FloorWave[];
  /** Posten: wer schon auf der Etage steht, und wo */
  posts: PostDef[];
  /** Treppenhäuser: dort tritt die Verstärkung an (nur aus denen, die schon zugänglich sind) */
  entries: { x: number; z: number }[];
  /** verriegelte Flügel */
  locks?: LockDef[];
  /** Mitte der Kabine, in der man ankommt (fehlt im Erdgeschoss: dort kommt man von der Straße) */
  arrive?: { x: number; z: number };
  /** Kabine des Aufzugs nach oben: Mitte und halbe Kantenlänge */
  exit: { x: number; z: number; r: number };
  /** Titelbild: um diese Stelle kreist die Kamera (Standard: um das Depot) */
  view?: { x: number; z: number };
  /** ein Einsatz für sich: er hat einen eigenen Namen, kein Aufzug führt hinein oder weiter, und wer ihn schafft, hat gewonnen */
  solo?: boolean;
  /** was am Start bereitliegt: Munition und die erste Waffe, die noch fehlt */
  gift?: { x: number; z: number };
  /** Gasflaschen und Stromkästen */
  bangs?: BangDef[];
  /** Verstärkung kommt nur aus Eingängen, die höchstens so weit weg sind (sonst wäre sie auf langen Karten ewig unterwegs) */
  near?: number;
}

/** So sieht eine Tür im Turm aus: ihr Bild, ob sie aufschwingt (statt zur Seite zu fahren) und ob über ihr ein Statuslicht sitzt */
export interface DoorLook {
  sprite: string;
  swing: boolean;
  lamp: boolean;
  /** ein Bild über die ganze Breite des Tors: seine Hälften fahren auseinander */
  whole?: boolean;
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
  /** Festes Licht: beliebig viele Leuchten, die immer gleich brennen (siehe bake.ts) */
  fixed?: (a: Arena) => FixedLight[];
  /** Polierte Böden, in denen sich der Raum spiegelt */
  mirrors?: MirrorDef[];
  /** Schwimmbecken – es gibt höchstens eins */
  pool?: PoolDef;
  /** Es regnet, wo kein Dach ist – ohne Gewitter */
  rain?: boolean;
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
  /**
   * Türen als Schiebetüren aus Stahl (Turm): die Flügel fahren zur Seite in die Wand statt nach oben in
   * den Sturz, ihr Bild ist `twdoor`, und über ihnen sitzt statt der Rune ein Statuslicht.
   */
  doorSlide?: boolean;
  /** ... und je Tür ein eigenes Bild: Bürotüren schwingen auf (Standard: Stahlflügel, die zur Seite fahren) */
  doorLook?: (x: number, z: number) => DoorLook;
  /** Modus Turmsturm: diese Karte ist eine Etage des Turms – was dort steht, nachrückt und wo es weitergeht */
  tower?: FloorDef;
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
