// Was in einer Partie herumfliegt, -läuft und -liegt: die Datenformen von Monstern, Geschossen,
// Pickups, Effekten und den Mechaniken der Arenen. Die Logik dazu steht in game.ts,
// ai/ und mechanics/.
import type { Rod } from './arena-def';
import type { RGB } from '../gfx/renderer';
import type { Figure } from './draw/bande';
import type { CoreKind, WeaponKind } from './data/arms';
import type { EType, EnemyDef, Mark } from './data/enemies';

export interface Enemy {
  type: EType;
  def: EnemyDef;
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
   * Gardist und Gerippe: leapX/leapZ = wohin er sich abrollt, leapD = so lange rollt er nicht wieder.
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
  /** > 0: eben von einer Laserschranke oder dem Schneidstrahl versengt (nicht gleich noch einmal) */
  laserT: number;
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
  // ---- der Schwarm
  /**
   * Blutschwinge: der Drehsinn ihrer Bahn um den Spieler (+1/-1) – und so lange dreht sie nach
   * einem Anstoß nicht gleich wieder um. Bei ihr ist `y` die Flughöhe selbst, nicht der Boden
   * darunter; `leapD` nennt die Höhe, in der sie den Sturz abfängt, `vy` sein Gefälle.
   * (wheelT auch: so lange schlagen Marodeur und Söldner nicht wieder zu; wheel und wheelT: so herum läuft das Gerippe, und so lange noch)
   */
  wheel: number;
  wheelT: number;
  // ---- Turmsturm
  /** Posten: steht auf seinem Platz, bis er den Spieler bemerkt (mechanics/tower.ts) */
  post: boolean;
  /** die Bande: wie er gerade dasteht (draw/bande.ts) */
  fig?: Figure;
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
   * 0 = Speichel des Speiers, 1 = Fluch des Gruftfürsten, 2 = Glutgeschoss des Aschefürsten,
   * 3 = Funke des Sturmfürsten, 4 = Reifkugel des Frostfürsten, 5 = Pechschädel des Höllenfürsten,
   * 6 = Plasmabolzen des Maschinenfürsten, 7 = Klageschrei des Klageweibs (folgt dem Spieler und
   * lässt sich abschießen), 8 = Feuerball des Feuerteufels (verbrennt auch die Brut), 9 = Kugel (die Bande im Turm),
   * 10 = Schlacke des Rippenmauls, 11 = Freikugel des Marodeurs (biegt ein wenig nach, trifft auch die Brut),
   * 12 = Kugel aus dem Feuerstoß des Gerippes
   */
  kind: number;
  dmg: number;
  /** Klageschrei: wer ihn ausgestoßen hat – fällt sie, verstummt er. Feuerball, Freikugel: wer sie geworfen oder geschossen hat (den treffen sie nicht) */
  owner?: Enemy;
  /** Kugeln: sie fliegen aus der Mitte des Mannes los, zu sehen sind sie aus der Mündung. So weit daneben, bald 0 */
  side?: number;
  /** ... und so weit darüber (Flinten liegen höher; der Fürst schreit aus dem Bauch) */
  rise?: number;
  /** Flüche eines Fürsten: welcher der zehn ihn geschrien hat – dessen Gesicht hat er auch */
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
 * Beute: Herz, Overdrive und Munitionskern – dazu die Kraftgaben Schutzsiegel (`ward`) und
 * Raureif (`frost`), das Lebenslicht (`life`) und der Segen, der über dem Altar wartet (`boon`).
 */
export type PickupKind = 'heart' | 'over' | 'core' | 'ward' | 'frost' | 'life' | 'boon' | 'arm' | 'vial';
export interface Pickup {
  x: number;
  y: number;
  z: number;
  kind: PickupKind;
  core: CoreKind;
  /** bei `arm`: welche Sonderwaffe hier liegt */
  arm?: WeaponKind;
  /** bei `vial`: so viele Magazine für das Relikt */
  mags?: number;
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
  /** in den Arenen leuchtet er so viel weiter als `radius` (siehe rules.feel; ohne Angabe: nicht) */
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
/** Eiszapfen des Frostfürsten: erst ein Mal am Boden, dann stürzt er herab. */
export interface Icicle {
  x: number;
  z: number;
  /** Höhe des Bodens dort */
  y: number;
  /** Radius, in dem er trifft */
  r: number;
  t: number;
  /** Zeitpunkt des Einschlags (in t) */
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
/** Ein Blitz des Unwetters: erst glimmt sein Mal am Boden, dann schlägt er ein */
export interface Bolt {
  x: number;
  z: number;
  /** Höhe des Einschlags: der Boden – oder die Spitze des Ableiters, der ihn fängt */
  y: number;
  t: number;
  /** Zeitpunkt des Einschlags (in t); danach steht der Blitz noch BOLT_GLOW Sekunden */
  at: number;
  /** der Blitzableiter, der ihn auf sich zieht (dann trifft er niemanden am Boden) */
  rod: Rod | null;
  /** Zellen der Lache, in die er fährt (leer, wenn er auf trockenen Boden trifft) */
  pool: number[];
  /** sein gezackter Weg vom Himmel herab samt Ästen – erst mit dem Einschlag */
  pts: number[][] | null;
  seed: number;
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
/** Frost-Kern: ein Erstarrtes ist gefallen und zersplittert gleich */
export interface Shatter {
  x: number;
  y: number;
  z: number;
  delay: number;
}
/** Geister-Kern: der Geist eines Gefallenen auf der Jagd nach der nächsten Brut */
export interface Wisp {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t: number;
  target: Enemy | null;
  seed: number;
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
/** Sog-Kern: ein offener Schlund */
export interface Vortex {
  x: number;
  y: number;
  z: number;
  t: number;
  life: number;
  tick: number;
  /** 1 = gewöhnlich; gefüttert oder als Mahlstrom größer */
  size: number;
  seed: number;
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
  /** nur ein Sprühnebel (Kettensäge) */
  fine: boolean;
}

export interface Controls {
  /** -1..1 seitwärts (rechts positiv) */
  mx: number;
  /** -1..1 vorwärts */
  mz: number;
  /** Drehung in Radiant für diesen Frame */
  turn: number;
  fire: boolean;
  /** Entladung auslösen (einmaliger Tastendruck) */
  alt: boolean;
  /** Schub auslösen (einmaliger Tastendruck) */
  dash: boolean;
  /** Auto-Feuer: feuert von selbst, solange das Fadenkreuz auf einem Monster in Reichweite liegt */
  auto?: boolean;
  /** Zur nächsten Waffe, mit dem alten Arsenal zwischen Sonderwaffe und MG bzw. Uzis (einmaliger Tastendruck) */
  swap?: boolean;
  /** Gleich zu dieser Waffe (1, 2 …) */
  slot?: number;
  /** Nachladen (einmaliger Tastendruck) */
  load?: boolean;
}
/**
 * Mündungen im Kameraraum (x rechts, y oben, z nach vorn) – deckungsgleich mit den
 * gezeichneten Waffen, damit die Leuchtspur wirklich aus dem Lauf kommt.
 */
export type V3 = [number, number, number];

/** Was die Sonderwaffen verschießen: Granaten springen, Plasmabolzen und Raketen fliegen geradeaus. */
export interface Missile {
  kind: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t: number;
  life: number;
  /** Bolzen und Raketen ziehen auf die Höhe dessen, worauf gezielt wurde: von y0 auf ty über die Strecke td */
  y0: number;
  ty: number;
  td: number;
  /** zurückgelegter Weg */
  s: number;
  /** das Monster, in das es eingeschlagen ist */
  hit: Enemy | null;
  seed: number;
  /** Bolzen aus dem Relikt: sein Schaden und seine Farbe (sonst die des Plasmawerfers) */
  dmg?: number;
  col?: RGB;
}

/** Getier, das mit dem Kampf nichts zu tun hat: ein Pinguin */
export interface Critter {
  x: number;
  y: number;
  z: number;
  /** sein Platz und wie weit er sich davon entfernt */
  hx: number;
  hz: number;
  roam: number;
  /** Blickrichtung */
  a: number;
  state: number;
  /** Zeit, die der Zustand noch dauert */
  t: number;
  /** Ziel des Spaziergangs */
  tx: number;
  tz: number;
  anim: number;
  /** rutscht gerade auf dem Bauch */
  slide: boolean;
  /** > 0: reckt den Hals und ruft */
  call: number;
  /** Pause bis zum nächsten Ruf */
  cool: number;
}
export interface Footstep {
  x: number;
  y: number;
  z: number;
  rot: number;
  t: number;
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

/** Ein Versuchstank auf seinem Sockel */
export interface Tank {
  x: number;
  z: number;
  /** was in ihm steckt (Index in TANKS) */
  kind: number;
  hp: number;
  /** > 0: geborsten – nach so vielen Sekunden ist er nachgefüllt */
  down: number;
  /** blitzt auf, wenn ein Schuss ins Glas schlägt */
  flash: number;
  seed: number;
}
/** Eine Laserschranke quer durch einen Gang */
export interface Laser {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  /** Richtung (normiert), Länge und Mitte */
  ux: number;
  uz: number;
  len: number;
  x: number;
  z: number;
  /** Zeit in ihrem Umlauf */
  t: number;
  /** 0 = aus, 1 = die Warnung flackert, 2 = sie brennt */
  state: number;
  /** 0..1: wie hell der Strahl gerade steht (weich nachgeführt) */
  k: number;
}
/** Der Schneidstrahl: Arme aus Licht, die sich um den Maschinenfürsten drehen */
export interface Cutter {
  /** Zeit seit dem Zauber: nach `warn` Sekunden wird er heiß und dreht sich `len` Sekunden lang */
  t: number;
  warn: number;
  len: number;
  /** Winkel des ersten Arms, Drehsinn mal Tempo, Zahl der Arme */
  a: number;
  w: number;
  arms: number;
  dmg: number;
  /** so weit reicht jeder Arm bis zur nächsten Mauer (jedes Bild neu vermessen) */
  reach: number[];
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
