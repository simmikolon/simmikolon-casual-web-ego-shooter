// Was in einer Partie herumfliegt, -läuft und -liegt: die Datenformen von Monstern, Geschossen,
// Pickups, Effekten und den Mechaniken der Arenen. Die Logik dazu steht in game.ts,
// ai/ und mechanics/.
import type { Rivale } from './match/rivale';
import type { Flight } from './mechanics/wurf';
import type { RGB } from '../gfx/renderer';
import type { Figure } from './draw/bande';
import type { CoreKind } from './data/arms';
import type { Kaliber, WaffenId } from './data/arsenal';
import type { EType, EnemyDef, Mark } from './data/enemies';

export interface Enemy {
  type: EType;
  def: EnemyDef;
  /** ein Langfinger, der etwas überbringt (turm/auftrag.ts): Er verschwindet nicht von selbst und hat keinen Sack */
  bote?: boolean;
  /** Er kam mit dem Wachdienst (turm/alarm.ts) */
  wach?: boolean;
  /** Er kommt leibhaftig, statt zu erscheinen: fällt aus der Decke, steht im Aufzug (turm/hinterhalt.ts) */
  sturz?: boolean;
  /** Er ist hinter dem Spieler her, über alle Räume hinweg, und keine Welle wartet auf seinen Tod (turm/jaeger.ts) */
  jagt?: boolean;
  x: number;
  /** Höhe des Bodens, auf dem es steht bzw. über dem es schwebt */
  y: number;
  z: number;
  vx: number;
  /** Fallgeschwindigkeit, wenn es über eine Kante getreten ist */
  vy: number;
  vz: number;
  kx: number;
  kz: number;
  hp: number;
  state: number;
  t: number;
  anim: number;
  flash: number;
  cool: number;
  /** Restzeit des Brandes (Brand-Kern oder Glut) */
  burn: number;
  /** 0..1: steht in der Glut und versinkt darin */
  sink: number;
  /** > 0: hing an einer Ecke und folgt kurz dem Wegfeld, statt geradewegs auf den Spieler zuzulaufen */
  detour: number;
  /** > 0: vom Frosthauch erstarrt – lebt so lange in Zeitlupe */
  chill: number;
  seed: number;
  gone: boolean;
  /** so lange dauern Erscheinen und Zerfall */
  spawnT: number;
  dieT: number;
  /** der Schub, der dieses Monster zuletzt gerammt hat */
  dashHit: number;
  /** > 0: umgeworfen – so lange liegt es noch; wie lange insgesamt, und wohin es flog (fürs Bild) */
  toss: number;
  tossLen: number;
  tossX: number;
  tossZ: number;
  /** Mal eines Gezeichneten (null = gewöhnliches Monster) */
  mark: Mark | null;
  /** Schild: so viel fängt er noch ab; blitzt bei jedem Treffer auf */
  ward: number;
  wardFlash: number;
  // ---- der Fürst (und wer sich davon etwas leiht)
  maxHp: number;
  /** gewählter Zauber (ACT_*) und wie viele er schon gewirkt hat. Marodeur: act = 1: die Muskete ist leer; actN = was er gerade tut (JOB_* in ai/marauder.ts, ebenso sein Teufel). Gerippe: act = was es gerade tut (DO_* in ai/rattler.ts) */
  act: number;
  actN: number;
  /** noch ausstehende Salven des laufenden Zaubers und die Richtung, in die sie gehen */
  volley: number;
  aim: number;
  /**
   * so lange sieht er den Spieler nicht bzw. steht der ihm zu nah. Blutschwinge: so lange hätte sie
   * schon stoßen dürfen, stand aber über dem Bildrand (siehe BAT_BLIND). near auch: so lange läuft der Marodeur noch davon, ehe er
   * lädt; so schnell ist der Flaschenteufel im Satz
   */
  blind: number;
  near: number;
  // ---- die neue Brut
  /** > 0: vom Glockenschlag des Glöckners aufgepeitscht */
  frenzy: number;
  /**
   * Häscher: Richtung des Satzes, seine Restzeit und Dauer – und ob er schon getroffen hat.
   * Basilisk: leapX/leapZ = wo sein Blick zuletzt endete, leapD = in welcher Höhe.
   * Gerippe: leapX/leapZ = wohin er sich abrollt, leapD = so lange rollt er nicht wieder.
   * Marodeur: leapX/leapZ = wohin er zielt, struck = es brennt schon auf der Pfanne, er zielt nicht mehr nach.
   */
  leapX: number;
  leapZ: number;
  leapT: number;
  leapD: number;
  struck: boolean;
  /** zuletzt war es eine Druckwelle oder Explosion, die es traf: so fällt es dann auch (nur fürs Bild) */
  blown: boolean;
  /**
   * Schemen: Zeit bis zum nächsten Huschen. Langfinger: Zeit, bis er entwischt. Alb: so lange ist er
   * noch enttarnt. Basilisk: so lange hat er den Spieler beim Starren nicht gesehen. Schinder: Zeit
   * bis zum nächsten Hakenwurf. Blutschwinge: um so viel enger zieht sie gerade ihren Kreis.
   * Marodeur und Gerippe: so lange steht noch das Feuer vor der Mündung.
   */
  fuse: number;
  /** Uhr für die Schläge der Galle, solange es in einer Pfütze steht */
  acid: number;
  /** Marodeur: > 0: an seinem Bandelier brennt das Pulver – so lange noch */
  powder: number;
  /** > 0: benommen – steht und taumelt */
  daze: number;
  // ---- der Gnadenstoß (mercy.ts)
  /** noch nie vom Spieler getroffen */
  fresh: boolean;
  /** taumelt gerade, leuchtet und lässt sich mit dem Schub zerreißen – und: hat das schon einmal (kein zweites Mal) */
  reel: boolean;
  reeled: boolean;
  /** ... so lange noch (s) – eine eigene Uhr: kein weiterer Stoß verlängert das */
  reelT: number;
  /** > 0: dabei prallt noch alles an ihm ab (und am Fürsten zwischen zwei Akten: ai/lord.ts) */
  proof: number;
  /** Phase seines Pulsierens (rad) */
  throb: number;
  /** > 0: eben von einem Häscher umgerissen (nicht gleich noch einmal) */
  jolt: number;
  /** Häscher im Satz: wen er umgerissen hat – verfehlt er den Spieler, steckt es den Schlag ein */
  swept: Enemy[] | null;
  /** Bannerträger einer Rotte: die Farbe seines Banners ... */
  banner: RGB | null;
  /** ... sein Tross (auch die Gefallenen) und die Zeit seit dem Einzug; < 0: das Zeichen ist gegeben */
  pack: Enemy[] | null;
  packT: number;
  /** im Tross: der Bannerträger, bei dem es sich hält, solange `escort` gilt */
  lead: Enemy | null;
  escort: boolean;
  /**
   * Fühlung: so lange (s) hat es den Spieler weder gesehen noch gewittert – ab TRACK_LOST folgt es
   * nur noch der Fährte. Negativ: frisch aus der Pforte, es weiß noch, wohin es soll.
   */
  track: number;
  /** Zeit bis zum nächsten Wittern */
  senseT: number;
  // ---- das Grauen
  /** Wiedergänger: so oft steht er noch auf, wenn er fällt */
  lives: number;
  /** Alb: 0 = zu sehen … 1 = so gut wie unsichtbar */
  veil: number;
  /** Er steht Modell (schau.ts): Bild und Geräusche wie sonst, aber was er tut, bestimmt der Raum der Brut */
  posed?: boolean;
  /** Ein Söldner im Deathmatch: wer er ist und was er vorhat (match/rivale.ts) */
  rival?: Rivale;
  /** ein Wurfkreis hat es geschleudert: seine Flugbahn (mechanics/wurf.ts) – so lange tut es nichts anderes */
  wurf?: Flight | null;
  // ---- der Schwarm
  /**
   * Blutschwinge: der Drehsinn ihrer Bahn um den Spieler (+1/-1) – und so lange dreht sie nach
   * einem Anstoß nicht gleich wieder um. Bei ihr ist `y` die Flughöhe selbst, nicht der Boden
   * darunter; `leapD` nennt die Höhe, in der sie den Sturz abfängt, `vy` sein Gefälle.
   * (wheelT auch: so lange schlägt der Marodeur nicht wieder zu; wheel und wheelT: so herum läuft das Gerippe, und so lange noch)
   */
  wheel: number;
  wheelT: number;
  /** wie seine Figur gerade dasteht (draw/bande.ts) */
  fig?: Figure;
  /** Ein Dum-Dum-Geschoss hat es aufgerissen: So viel Leben läuft noch aus ihm heraus (weapons/wunden.ts) */
  wunde?: number;
  /** Es hängt im Sog eines Risses (weapons/riss.ts): so sehr (0..1), dorthin zieht es ihn, und so lange (s) wird er schon verschluckt (−1: noch nicht) */
  sog?: { k: number; x: number; y: number; z: number; weg: number };
  /** ... und ist darin verschwunden: Es bleibt nichts von ihm liegen */
  verschluckt?: boolean;
}

/** Galle der Unke: fliegt im hohen Bogen und lässt eine Pfütze zurück, wo sie aufschlägt */
export interface Glob {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** ihre Schwerkraft: unter Gewölben fliegt sie flacher */
  g: number;
  /** dort schlägt sie auf – und nach so vielen Sekunden */
  tx: number;
  tz: number;
  T: number;
  t: number;
  dmg: number;
  done: boolean;
}
/** Ätzende Pfütze: zehrt an jedem, der darin steht – im Sprung kommt man trocken hinüber */
export interface Puddle {
  x: number;
  y: number;
  z: number;
  r: number;
  t: number;
  life: number;
  rot: number;
}
/** Ein Marodeur fällt: gleich zerbricht seine Flasche, und zwei Teufel sind frei */
export interface Hatch {
  x: number;
  z: number;
  /** so lange hält sie noch */
  delay: number;
  chill: number;
  frenzy: number;
  /** welcher von beiden er war: der eine Teufel nimmt sich seinen Helm (nur fürs Bild) */
  face: number;
}

export interface Shot {
  x: number;
  y: number;
  z: number;
  vx: number;
  /** gezielte Geschosse steigen oder fallen zum Ziel; die anderen (0) folgen dem Gelände hinab */
  vy: number;
  vz: number;
  life: number;
  /**
   * 0 = Speichel des Speiers, 1 = Fluch (Gruft-, Gebein- und Nebelfürst), 2 = Glutgeschoss des Aschefürsten,
   * 3 = Pechschädel des Höllenfürsten, 4 = Klageschrei des Klageweibs (folgt dem Spieler und lässt sich
   * abschießen), 5 = Feuerball des Feuerteufels (verbrennt auch die Brut), 6 = Schlacke des Rippenmauls,
   * 7 = Freikugel des Marodeurs (biegt ein wenig nach, trifft auch die Brut), 8 = Kugel aus dem Feuerstoß des Gerippes
   */
  kind: number;
  dmg: number;
  /** Klageschrei: wer ihn ausgestoßen hat – fällt sie, verstummt er. Feuerball, Freikugel: wer sie geworfen oder geschossen hat (den treffen sie nicht) */
  owner?: Enemy;
  /** Kugeln: sie fliegen aus der Mitte des Mannes los, zu sehen sind sie aus der Mündung. So weit daneben, bald 0 */
  side?: number;
  /** ... und so weit darüber (der Fürst schreit aus dem Bauch) */
  rise?: number;
  /** Flüche eines Fürsten: welcher der sechs ihn geschrien hat – dessen Gesicht hat er auch */
  face?: number;
}
/** Der Haken des Schinders an seiner Kette: fliegt, sitzt – oder wird wieder eingeholt */
export interface Hook {
  owner: Enemy;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  /** 0 = fliegt, 1 = sitzt im Spieler und zieht, 2 = wird eingeholt */
  state: number;
  t: number;
  /** sitzt er: so lange hat der Schinder den Spieler schon nicht mehr im Blick */
  blind: number;
}
/**
 * Beute: Herz, Overdrive, Kern und Ampullen – dazu die Kraftgaben Schutzsiegel (`ward`) und
 * Raureif (`frost`), das Lebenslicht (`life`) und der Segen, der über dem Altar wartet (`boon`). Mit dem klassischen Arsenal statt Kern
 * und Ampullen: eine Waffe (`waffe`) und Munition (`mun`).
 */
export type PickupKind = 'heart' | 'over' | 'core' | 'ward' | 'frost' | 'life' | 'boon' | 'vial' | 'waffe' | 'mun';
export interface Pickup {
  x: number;
  y: number;
  z: number;
  kind: PickupKind;
  /** bei `core`: welcher; bei `vial`: in seiner Farbe leuchten die Ampullen */
  core?: CoreKind;
  /** bei `vial`: so viele Magazine für das Relikt */
  mags?: number;
  /** bei `waffe`: welche; bei `mun`: Kaliber und wie viel */
  waffe?: WaffenId;
  cal?: Kaliber;
  zahl?: number;
  /** Alter (für die Animation) */
  t: number;
  /** Restlebenszeit */
  ttl: number;
  /** kreist über dem Altar, bis der Spieler nah genug herankommt */
  orbit: boolean;
  /** fliegt dem Spieler ohne Reichweitengrenze zu */
  homing: boolean;
  /** Herz: so viel heilt es (sonst HEART_HEAL) – und > 0: so lange (s) springt es erst heraus, ehe es losfliegt */
  heal?: number;
  wait?: number;
}
export interface Decal {
  x: number;
  y: number;
  z: number;
  size: number;
  rot: number;
  spr: number;
  col: RGB;
  t: number;
  /** eine Brandstelle, keine Lache */
  soot?: boolean;
}
export interface Tracer {
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
  t: number;
  life: number;
  col: RGB;
  /** halbe Breite */
  w: number;
  /** eine Kugel, die ein leuchtendes Band zieht: kurz (1) oder lang, dann steht es noch in der Luft (2) */
  band?: 1 | 2;
  /** ein Blitz: gezackt und verästelt statt gerade */
  bolt?: boolean;
}
export interface Blast {
  x: number;
  y: number;
  z: number;
  delay: number;
  byPlayer: boolean;
}
export interface FlashLight {
  x: number;
  y: number;
  z: number;
  radius: number;
  /** so viel weiter als `radius` leuchtet er (ohne Angabe: nicht) */
  far?: number;
  col: RGB;
  t: number;
  life: number;
  ball: number;
}
/** Glutsäule des Aschefürsten: erst glimmt ein Mal auf dem Boden, dann bricht die Glut hervor */
export interface Omen {
  x: number;
  z: number;
  /** Radius, in dem die Säule trifft */
  r: number;
  t: number;
  /** Zeitpunkt des Ausbruchs (in t); danach steht die Säule noch OMEN_BURN Sekunden */
  at: number;
  dmg: number;
}
/** Kettenblitz: Folge von Punkten (x,y,z, x,y,z, ...) */
export interface Arc {
  pts: number[];
  t: number;
  life: number;
  /** eigene Farbe (Standard: die des Blitz-Kerns) */
  col?: RGB;
}
/** Schockwelle der Entladung */
export interface Ring {
  x: number;
  z: number;
  radius: number;
  col: RGB;
  t: number;
  life: number;
  /** Stärke des Lichts, das der Ring wirft (0 = keins) */
  glow: number;
}
/** Säge-Kern: ein Sägeblatt im Flug */
export interface Blade {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  t: number;
  life: number;
  bounces: number;
  /** so viele Schnitte hält es noch aus */
  cuts: number;
  dmg: number;
  /** so viel heilt es den Spieler, wenn unter ihm einer fällt */
  heal: number;
  /** wen es wann zuletzt getroffen hat */
  hits: Map<Enemy, number>;
  seed: number;
  /** Es kommt zurück (der Wolf, weapons/relic.ts): 1 noch auf dem Hinweg, 2 schon auf dem Rückweg */
  home?: 0 | 1 | 2;
  /** ... und seine Spur: x, y, z je Punkt, das Neueste zuerst */
  trail?: number[];
}

/**
 * Was dem Spieler ins Gesicht spritzt: Ort in der Welt, Menge (1 = ein gewöhnliches Monster) und
 * Farbe. Das Helm-Visier (siehe `Helm`) holt es ab und bringt es aufs Glas.
 */
export interface Spatter {
  x: number;
  y: number;
  z: number;
  amt: number;
  col: RGB;
  /** das eigene Blut: der Spieler wurde getroffen, (x, z) ist, woher der Schlag kam */
  own: boolean;
}

export interface Controls {
  /** -1..1 seitwärts (rechts positiv) */
  mx: number;
  /** -1..1 vorwärts */
  mz: number;
  /** Drehung in Radiant für diesen Frame */
  turn: number;
  fire: boolean;
  /** die zweite Taste: mit dem Relikt die Entladung, mit den klassischen Waffen, was die in der Hand tut (einmaliger Tastendruck) */
  alt: boolean;
  /** ... und ob sie gerade gehalten wird */
  halt?: boolean;
  /** Schub auslösen (einmaliger Tastendruck) */
  dash: boolean;
  /** Auto-Feuer: feuert von selbst, solange das Fadenkreuz auf einem Monster in Reichweite liegt */
  auto?: boolean;
  /** Nachladen (einmaliger Tastendruck) */
  load?: boolean;
  /** Klassisches Arsenal: zu dieser Waffe greifen (Taste 0, 1, 2, 3 …; −1 = keine), zur nächsten (1) oder vorigen (−1) */
  slot?: number;
  step?: number;
  /** ... und in die Waffe in der Hand andere Munition laden (einmaliger Tastendruck) */
  sorte?: boolean;
}
/**
 * Mündungen im Kameraraum (x rechts, y oben, z nach vorn) – deckungsgleich mit den
 * gezeichneten Waffen, damit die Leuchtspur wirklich aus dem Lauf kommt.
 */
export type V3 = [number, number, number];

/** Ein Plasmabolzen */
export interface Bolt {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  t: number;
  life: number;
  /** er zieht auf die Höhe dessen, worauf gezielt wurde: von y0 auf ty über die Strecke td */
  y0: number;
  ty: number;
  td: number;
  /** zurückgelegter Weg */
  s: number;
  /** das Monster, in das es eingeschlagen ist */
  hit: Enemy | null;
  seed: number;
  dmg: number;
  col: RGB;
}

/** Glutbrocken: erst ein Mal am Boden, dann stürzt er vom Himmel */
export interface Meteor {
  x: number;
  z: number;
  /** Höhe des Bodens dort */
  y: number;
  /** Radius, in dem er trifft */
  r: number;
  t: number;
  /** Zeitpunkt des Einschlags (in t); danach glüht der Krater noch METEOR_REST Sekunden */
  at: number;
  dmg: number;
  /** er kommt schräg herein: so weit liegt sein Weg am Himmel neben dem Mal */
  ox: number;
  oz: number;
  seed: number;
}
/** Brandherd: es brennt, wo ein Glutbrocken einschlug */
export interface Blaze {
  x: number;
  y: number;
  z: number;
  r: number;
  t: number;
  life: number;
  seed: number;
}

/** Brutpforte: hier tritt der Nachschub in die Arena */
export interface Rift {
  x: number;
  z: number;
  /** s, seit sie hier liegt – und wie lange sie höchstens bleibt */
  age: number;
  life: number;
  /** s, die sie dem Spieler schon zu fern liegt */
  far: number;
  /** > 0: eben ist hier etwas herausgetreten (für Radar und Funken) */
  glow: number;
  /** der wievielte Auftritt hier zuletzt war – die mit dem ältesten ist als Nächste dran */
  used: number;
  /** Der Spieler war zu Fuß nicht zu erreichen, als sie gesetzt wurde: ihr Abstand zählt durch die Luft */
  loose: boolean;
}
