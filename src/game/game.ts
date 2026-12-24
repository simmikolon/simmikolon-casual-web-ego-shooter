// Die Spielwelt: Spieler (samt Sprung), Rausch und geladener Kern, Schaden und Tod der Monster, Explosionen,
// Segen, Pickups und die Glut mancher Arenen. Wie hart das alles ausfällt, bestimmt der Schwierigkeitsgrad
// (difficulty.ts).
//
// Womit der Spieler schießt und was die Kerne anrichten: weapons/. Was die Monster tun, wer wann antritt und
// der Fürst: ai/. Was die Arenen mitbringen: mechanics/. Gezeichnet wird dort, wo die Dinge zu Hause sind, der
// Rest in draw/; Game.draw() ruft alles der Reihe nach.
import { bakeAt } from './bake';
import { Arena, STEP_UP } from './arena';
import type { ArenaDef } from './arena-def';
import { ARENA_GRADE, type ArenaDifficulty, DIFFICULTIES, DIFF_DEFAULT, type Difficulty, inArena } from './difficulty';
import { Particles } from './particles';
import type { Audio } from '../audio';
import type { Camera, Renderer, RGB, Theme } from '../gfx/renderer';
import { clamp, damp, lerp, rand } from '../core/util';
import { CORES, CORE_KINDS, type CoreKind, HEAT_LORD, HEAT_SIGHT, LEVEL_AT, LEVEL_COLORS, LEVEL_NAMES, levelOf } from './data/arms';
import { DREAD_ORDER, type EType, GOLD, GORY, INTRO_ORDER, INTROS, type Mark, MARKS, SOUL_OF, WINE } from './data/enemies';
import { type Lesson, LESSON_ORDER, LESSONS, LORE } from './data/lessons';
import { WAGE_SOULS, type WageId } from './data/pacts';
import { type MutId, PERKS, PERK_IDS, type PerkId } from './data/perks';
import type { Arc, Blast, Controls, Decal, Enemy, FlashLight, Pickup, PickupKind, Ring, Spatter, Tracer } from './entities';
import { BLOOD, BURN_TIME, CANDLE, DASH_STEP, EMBER_COLS, EYE, FLAME, FROST, GRAVITY, INTRO_TIME, LIFE_COOL, PLAYER_R, S_DOWN, S_DYING, S_FADE, S_LEAP, S_SPAWN, S_WINDUP, SOUL, SPEED, WHITE } from './common';
import { FLOOD_SLOW, Flood, SPRAY, WATER_SLOW } from './mechanics/flood';
import { Gates } from './mechanics/gates';
import { Doors } from './mechanics/doors';
import { Tower } from './mechanics/tower';
import { Mist } from './mechanics/mist';
import { Foyer } from './mechanics/foyer';
import { Rain } from './mechanics/rain';
import { Seals } from './mechanics/seals';
import { Torch } from './mechanics/torch';
import { Lab } from './mechanics/lab';
import { Scene } from './mechanics/scene';
// Unwetter, Schnee und Hölle würfeln beim Laden Regen, Flocken und Funken – in dieser Reihenfolge (README, „Umbauen“)
import { ROD_REACH, Storm } from './mechanics/storm';
import { ICE_GLIDE, ICE_GRIP, ICE_SPEED, NUMB_SLOW, Snow } from './mechanics/snow';
import { Hell, LAVA_SEAR } from './mechanics/hell';
// Die Gegner-KI erst danach: so bleibt es bei dieser Reihenfolge, auch wenn eine von ihnen eine Mechanik importiert
import { Alb, ALB_SHOWN } from './ai/alb';
import { Ringer } from './ai/ringer';
import { Banshee } from './ai/banshee';
import { FADE_TIME, Wraith } from './ai/wraith';
import { Thief } from './ai/thief';
import { Leaper } from './ai/leaper';
import { Pyro } from './ai/pyro';
import { Basilisk } from './ai/basilisk';
import { Toad } from './ai/toad';
import { Flayer } from './ai/flayer';
import { Bat, BAT_HEART, BAT_STOOP } from './ai/bat';
import { DOWN_GRACE, Foot } from './ai/foot';
import { Gang } from './ai/gang';
import { Shots } from './ai/shots';
import { Lord } from './ai/lord';
import { Pact } from './ai/pact';
import { Squads } from './ai/squads';
import { Brood } from './ai/brood';
import { Rifts } from './ai/rifts';
import { Director } from './ai/director';
import { HEART_PER, HEARTS_MAX, WRATH_PER_LORD } from './data/waves';
// ... und zuletzt die Waffen: sie lesen Werte aus Mechaniken und KI
import { Arms } from './weapons/arms';
import { Blades } from './weapons/blades';
import { Cores, SHATTER_DELAY } from './weapons/cores';
import { Discharge, DISCHARGE_LEVEL } from './weapons/discharge';
import { Gun } from './weapons/gun';
import { Missiles } from './weapons/missiles';
import { Vortices } from './weapons/vortex';
import { Wisps } from './weapons/wisps';
// Was draw() zeichnet, ohne dass es zu einer Mechanik, einem Monster oder einer Waffe gehört
import { broodLights, drawBrood } from './draw/brood';
import { drawBodies, STAIN } from './draw/bande';
import { drawArcs, drawDecals, drawFlashes, drawRings, drawTracers, flashLights, ringLights } from './draw/effects';
import { Lamps } from './draw/lamps';
import { altarLoot, drawAltarBeam, drawLoot, lootLights } from './draw/loot';
import { themeOf } from './draw/theme';

// ---------------------------------------------------------------- Glut

/** Schaden je Schlag, solange der Spieler in der Glut steht */
const LAVA_DMG = 6;
/** So lange darf man die Glut streifen, bevor sie zum ersten Mal zubeißt ... */
const LAVA_GRACE = 0.15;
/** ... und in diesem Takt danach */
const LAVA_TICK = 0.45;
/** So tief sinkt die Kamera beim Waten */
const WADE_DIP = 0.2;

// ---------------------------------------------------------------- Gelände
// (Wasser und Flut: mechanics/flood.ts)

/** So schnell folgt die Kamera einer Stufe hinauf bzw. hinab (Einheiten je Sekunde) – Treppen laufen sich weich */
const EYE_UP = 4.5,
  EYE_DOWN = 14;

// (Unwetter: mechanics/storm.ts)

// ---------------------------------------------------------------- Sprung

/** Dauer und Weite des Sprungs – weit genug für die Glutrinnen der Krypta, wenn man am Rand abspringt */
const DASH_TIME = 0.17;
const DASH_DIST = 3.3;
/** Pause bis zum nächsten Sprung */
const DASH_COOL = 1.6;
/** So oft bekommt man jeden Hinweis insgesamt zu sehen (wie lange er dasteht: INTRO_TIME). */
const INTRO_TIMES = 2;
/** Anteil Gezeichneter am Nachschub je gefallenem Fürsten (und seine Obergrenze) */
const MARK_CHANCE = 0.07,
  MARK_MAX = 0.3;

// ---------------------------------------------------------------- Rausch und Kerne
// (Waffen, Entladung und was die Kerne anrichten: weapons/)

/** Ein Level fällt erst, wenn der Rausch so weit unter die Schwelle sinkt – sonst flackert die zweite Waffe */
const LEVEL_HYST = 0.03;
/** Wie oft der Hinweis zu welchem Kern schon gezeigt wurde (zwei Bit je Kern, wie LORE.seen). */
const CORE_HINTS = 2;
export const CORE_TIME = 10;
/** So viele Sekunden gibt ein Kill dem geladenen Kern zurück (Schädel die Hälfte, Koloss das Vierfache) */
const CORE_REFILL = 0.5;

/** Höhe, in der der Kern über dem Altar kreist, und Abstand, ab dem er dem Spieler zufliegt */
const ALTAR_Y = 0.66;
const ALTAR_REACH = 2.5;

// ---------------------------------------------------------------- Herzen

/**
 * Mindestabstand zwischen zwei Herzen bzw. Overdrives: viele Kills sollen nicht unbegrenzt
 * heilen. Die Gruft wird mit jeder Welle geiziger (HEART_COOL + Welle * HEART_COOL_WAVE).
 */
const HEART_COOL = 4;
const HEART_COOL_WAVE = 0.2;
/**
 * Blutdurst wird mit den Wellen im selben Maß geiziger wie die Herzen (HEART_COOL_WAVE / HEART_COOL):
 * die Pause zwischen zwei Heilungen wächst je Welle um diesen Anteil. Sonst wäre er die einzige
 * Heilquelle, die nie versiegt.
 */
const VAMP_COOL_WAVE = 0.05;

// ---------------------------------------------------------------- Kraftgaben, Lebenslichter, Seelen

/**
 * Kraftgaben fallen selten und reihum: Overdrive, Raureif, Schutzsiegel. So oft lässt ein Kill
 * eine fallen (Irrlichter nie) – und frühestens nach dieser Pause (s).
 */
const POWER_CHANCE = 0.016,
  POWER_COOL = 28;
const POWER_KINDS: PickupKind[] = ['over', 'frost', 'ward'];
/** Raureif: so lange erstarrt die Brut (wie langsam sie dann ist: brood.slowOf) */
export const FROST_TIME = 5;
/** So viele Schutzsiegel trägt man höchstens */
const WARD_MAX = 3;
/**
 * Lebenslichter: erlischt das Leben, erlischt stattdessen eine Kerze und man steht mit halbem
 * Leben wieder auf. Wie viele man mitbringt, bestimmt der Schwierigkeitsgrad. Wer welche
 * mitbringt, findet selten auch eine als Beute (oder bekommt eine verlorene vom Fürsten zurück)
 * und trägt höchstens eine mehr als zu Beginn. Die Gruft gibt aber nur so viele her, wie man
 * tragen kann – danach ist Schluss. Auf den Stufen ohne Lebenslicht gibt es keine.
 */
const LIFE_CHANCE = 0.003,
  LIFE_CHANCE_BIG = 0.08,
  LIFE_FIRST = 60;
/**
 * Seelen: jeder Kill füllt die Seelenschale. Ist sie voll, wartet über dem Altar ein Segen –
 * so kommt man auch zwischen den Fürsten zu Segen. Jeder weitere kostet mehr.
 */
const SOUL_FIRST = 60,
  SOUL_STEP = 60,
  SOUL_CURVE = 6;
/** So viele Seelen kostet der nächste Segen am Altar, wenn schon n geholt sind */
function soulCost(n: number, diff: Difficulty): number {
  return (SOUL_FIRST + SOUL_STEP * n + SOUL_CURVE * n * n) * diff.souls;
}
/** Vergeltung schlägt höchstens so oft zurück (s) */
const THORN_COOL = 1.5;
/**
 * Zorn der Gruft: jeder gefallene Fürst macht ihre Brut gefährlicher – sie trifft härter, läuft
 * schneller und kommt zahlreicher. Das Gegengewicht zu den Segen: irgendwann gewinnt die Gruft doch.
 */
const WRATH_DMG = 0.1,
  /**
   * ... aber nur bis zu diesem Zorn (dem fünften Fürsten) in vollem Maß; darüber hinaus legt jeder
   * Zorn nur noch WRATH_DMG_LATE drauf. Sonst trifft nach einem Dutzend Fürsten alles vier- bis
   * fünfmal so hart, und lange Partien enden an einzelnen Treffern.
   */
  WRATH_KNEE = 8.5,
  WRATH_DMG_LATE = 0.05,
  /**
   * Dafür wird die Gruft jenseits des Knicks geiziger: je Zorn wächst die Pause zwischen zwei Herzen
   * (und zwei Schlucken Blutdurst) um diesen Anteil. Spät stirbt man so am aufgelaufenen Schaden –
   * abgestimmt darauf, dass Partien im Mittel so lange dauern wie mit dem vollen Zorn-Schaden.
   */
  WRATH_HEAL = 0.05;
/**
 * Der Zorn wächst mit jedem Fürsten schneller (der n-te legt 1 + WRATH_GROW * (n - 1) drauf):
 * wer sich mit Segen eindeckt, hält sonst ewig durch. Härter trifft die Brut damit ohne Grenze
 * (ab WRATH_KNEE flacher) – schneller und zahlreicher wird sie aber nur bis zu einer Grenze
 * (WRATH_SPEED_MAX, WRATH_FLOW_MAX: ai/director.ts).
 */
const WRATH_GROW = 0.35;
/** Kernregen: so oft lässt ein Kill einen Kern fallen, frühestens nach dieser Pause (s) */
const CORE_RAIN = 0.22,
  CORE_RAIN_COOL = 2.5;
// (Nebelklamm: mechanics/torch.ts, doors.ts, mist.ts)

// ---------------------------------------------------------------- Frostwarte: Eis, Siegel, Schnee

// (Eis und Schnee: mechanics/snow.ts; Eissiegel: mechanics/seals.ts)

// (Kulisse – Requisiten, Lichterketten, Leuchtfeuer, Getier, Fußspuren: mechanics/scene.ts)

// (Die Hölle – Funkenflug, Funkensturm, Glutbrocken, Brandherde: mechanics/hell.ts)

// (Das Tech-Labor – Laserschranken, Abriegelung, Versuchstanks, Schneidstrahl: mechanics/lab.ts)

// ---------------------------------------------------------------- Multikills

/** Kills innerhalb dieses Fensters zählen als ein Multikill (ab drei gibt es Bonuspunkte) */
const MULTI_WINDOW = 0.6;
const MULTI_NAMES: [number, string][] = [
  [10, 'APOKALYPSE'],
  [7, 'GEMETZEL'],
  [5, 'MASSAKER'],
  [4, 'VIERFACH'],
  [3, 'DREIFACH'],
];

/** Um so viel sind alle Punkte je Welle mehr wert (Welle 34: das Doppelte) */
const WAVE_WORTH = 0.03;

const BLACK: RGB = [0, 0, 0];

export class Game {
  arena: Arena;
  parts = new Particles();

  // Spieler
  x = 0;
  /** Höhe des Bodens unter den Füßen */
  y = 0;
  z = 0;
  vy = 0;
  /** die Höhe, der die Kamera folgt: geglättet, damit Stufen nicht ruckeln */
  eyeY = 0;
  /** Nachfedern nach einem Sturz von der Kante */
  private dip = 0;
  /** steht im Wasser (bremst) */
  wet = false;
  private wadeT = 0;
  yaw = 0;
  pvx = 0;
  pvz = 0;
  hp: number;
  /** je nach Schwierigkeitsgrad; wächst mit Eisenherz, schrumpft mit Gier */
  maxHp: number;
  /** Lebenslichter: so oft steht man noch wieder auf */
  lives: number;
  /** blitzt auf, wenn ein neues Lebenslicht brennt bzw. eines erlischt */
  lifeFlash = 0;
  lifeLost = 0;
  dead = false;
  deadT = 0;
  iframes = 0;
  // Sprung
  /** Restzeit des laufenden Sprungs */
  dashT = 0;
  /** > 0: der nächste Sprung ist noch nicht bereit (dashWait = volle Pause, für die Anzeige) */
  dashCool = 0;
  dashWait = DASH_COOL;
  dashes = 0;
  private dashX = 0;
  private dashZ = 0;
  private dashId = 0;
  /** 0..1: der Spieler watet durch Glut (senkt die Kamera) */
  wade = 0;
  /** Uhr für die Schläge der Glut: < 0 = gerade verbrannt, ab LAVA_GRACE beißt sie wieder zu */
  private lavaT = 0;
  private emberT = 0;

  // Rausch und die Waffe, die mit ihm wächst
  heat = 0;
  level = 1;
  sinceKill = 99;
  /** Ist ein Gegner in Sicht (alle paar Bilder nachgesehen)? Solange nicht, hält sich der Rausch. */
  private sighted = false;
  private lookT = 0;
  overdrive = 0;
  /** MG und Uzis (weapons/gun.ts) */
  readonly gun = new Gun(this);

  // Munitionskern
  core: CoreKind | null = null;
  coreT = 0;
  /** Kills laden den Kern nach – bis am Altar ein neuer erscheint */
  coreRefill = false;
  /** blitzt kurz auf, wenn ein Kill den Kern nachgeladen hat */
  coreFlash = 0;
  private coreBag: CoreKind[] = [];
  private lastCore: CoreKind | null = null;
  /** Kerne, die in dieser Partie schon im Beutel waren bzw. deren Hinweis schon kam */
  private coreKnown = new Set<CoreKind>();
  private coreTold = new Set<CoreKind>();
  /** Zum Testen: nur dieser Kern kommt vor */
  onlyCore: CoreKind | null = null;
  /** aufgesammelte Kerne je Art (für die Auswertung) */
  coreLog: Partial<Record<CoreKind, number>> = {};
  /** Sonderwaffen (weapons/arms.ts) */
  readonly arms = new Arms(this);
  /** Granaten, Plasmabolzen und Raketen (weapons/missiles.ts) */
  readonly missiles = new Missiles(this);
  // was die Kerne in die Welt setzen
  /** Kettenblitz, Eissplitter, Zünder (weapons/cores.ts) */
  readonly cores = new Cores(this);
  /** Geister (weapons/wisps.ts) */
  readonly wisps = new Wisps(this);
  /** Sägeblätter (weapons/blades.ts) */
  readonly blades = new Blades(this);
  /** Schlünde (weapons/vortex.ts) */
  readonly vortices = new Vortices(this);
  /** > 0: eben ist eine Sprengladung hochgegangen (dämpft Getöse und Geruckel bei Dauerfeuer) */
  private boomCool = 0;

  /** Entladung, Kern-Entladung und Schockwelle (weapons/discharge.ts) */
  readonly discharge = new Discharge(this);
  corePicks = 0;
  /** Wie oft die Glut den Spieler verbrannt hat. */
  scorches = 0;
  private heartCool = 0;

  // Kraftgaben und Seelen
  private powerCool = 0;
  private powerBag: PickupKind[] = [];
  lifeCool = LIFE_FIRST;
  /** so viele Lebenslichter gibt die Gruft in dieser Partie noch her */
  lifeStock: number;
  /** > 0: Raureif – die Brut ist erstarrt */
  frost = 0;
  /** Seelen in der Schale und wie viele der nächste Segen am Altar kostet */
  souls = 0;
  soulGoal: number;
  /** so viele Segen hat der Altar schon gewährt */
  boons = 0;
  /** so viele Segen hat die Schale schon freigegeben – danach richtet sich ihr Preis */
  private boonsDue = 0;
  /** aufgesammelte Kraftgaben und Lebenslichter (für die Auswertung) */
  powerPicks = 0;
  lifePicks = 0;
  /** so oft hat ein Lebenslicht (oder der Phönix) den Tod abgewendet */
  revives = 0;

  // Segen
  perks: Record<PerkId, number> = { vamp: 0, heart: 0, calm: 0, core: 0, swift: 0, echo: 0, thorn: 0, heavy: 0, ward: 0, greed: 0, phoenix: 0, magnet: 0, ember: 0, skin: 0, rob: 0, chill: 0 };
  /** in der Reihenfolge, in der sie gewählt wurden (jede Art einmal) */
  perkList: PerkId[] = [];
  /** drei Segen zur Wahl – solange das gesetzt ist, hält die Hauptschleife das Spiel an */
  choice: PerkId[] | null = null;
  /** woher die Wahl kommt: vom gefallenen Fürsten, von der vollen Seelenschale oder aus einem erfüllten Pakt */
  choiceWhy: 'lord' | 'altar' | 'pact' | 'lift' = 'lord';
  /** > 0: gleich darf gewählt werden */
  choiceT = 0;
  /** so viele Segen aus Pakten stehen noch aus: sie kommen, sobald keine andere Wahl ansteht */
  private owed = 0;
  private choiceNext: 'lord' | 'pact' = 'lord';
  /** Schutzsiegel, die in dieser Welle noch einen Treffer abfangen */
  wards = 0;
  /** blitzt auf, wenn ein Siegel bricht bzw. Blutdurst heilt */
  wardFlash = 0;
  healFlash = 0;
  phoenixUsed = false;
  private thornCool = 0;
  private vampCool = 0;

  // Fürst
  /** der Fürst, solange einer lebt (auch während er zerbirst) */
  boss: Enemy | null = null;
  /** 0..1: Blutmond */
  moon = 0;

  /** wer hier herrscht, was er zaubert und wie er fällt (ai/lord.ts) */
  readonly lord: Lord;
  /** die Flut des Flutfürsten (mechanics/flood.ts) */
  readonly flood = new Flood(this);

  // Unwetter
  /** Regen, Blitze und Gewitterfront (mechanics/storm.ts) */
  readonly storm = new Storm(this);
  /** Böe: 0 = Flaute, 1 = Sturm – Unwetter, Schnee und Funkenflug teilen sie sich */
  gust = 0.5;
  /** > 0: Hinweis auf den Sprung, wenn der erste Fürst zum ersten Mal zaubert */
  dashTipT = 0;

  /** Fallgitter (mechanics/gates.ts) */
  readonly gates = new Gates(this);

  // Frostwarte
  /** Eissiegel (mechanics/seals.ts) */
  readonly seals = new Seals(this);
  /** Eis, Schnee, Whiteout und Eiszapfen (mechanics/snow.ts) */
  readonly snow = new Snow(this);
  /** Kulisse: was in der Arena lebt und sich regt, ohne mitzukämpfen (mechanics/scene.ts) */
  readonly scene = new Scene(this);
  /** ... und was sich im Erdgeschoss des Turms dreht, fährt und strahlt (mechanics/foyer.ts) */
  readonly foyer = new Foyer(this);
  /** Landregen vor dem Turm (mechanics/rain.ts) */
  readonly rain = new Rain(this);
  /** Wind: Richtung und der Weg, den er die Flocken schon getragen hat – Schnee, Funkenflug und Kulisse teilen ihn */
  windA = 0.6;
  driftX = 0;
  driftZ = 0;

  // Die Hölle
  /** Funkenflug, Funkensturm, Glutbrocken, Brandherde und Glut auf der Haut (mechanics/hell.ts) */
  readonly hell = new Hell(this);

  // Die Nebelklamm
  /** Taschenlampe (mechanics/torch.ts) */
  readonly torch = new Torch(this);
  /** Steintüren (mechanics/doors.ts) */
  readonly doors = new Doors(this);
  /** Modus Turmsturm: Posten, Alarm, Aufzug (mechanics/tower.ts) – in den Arenen aus */
  readonly tower = new Tower(this);
  /** Nebel und Nebelflut (mechanics/mist.ts) */
  readonly mist = new Mist(this);

  // Das Tech-Labor
  /** Laserschranken, Abriegelung, Versuchstanks und Schneidstrahl (mechanics/lab.ts) */
  readonly lab = new Lab(this);

  // Gezeichnete und Vorzeichen
  eliteKills = 0;
  /** das Vorzeichen der laufenden Welle */
  mutator: MutId | null = null;
  /** 0..1: Finsternis – die Lichter der Arena sind erloschen */
  dark = 0;
  private coreRain = 0;

  // Multikills
  private multiN = 0;
  private multiT = 0;
  private multiLv = 1;
  multi = '';
  multiT2 = 0;
  multiCol: RGB = WHITE;
  bestMulti = 0;

  // Gefühl
  bobT = 0;
  bobAmp = 0;
  sway = 0;
  roll = 0;
  shake = 0;
  hurtFlash = 0;
  hitMarker = 0;
  killMarker = 0;
  screenFlash = 0;
  /** was seit dem letzten Bild gespritzt hat – die Hauptschleife reicht es ans Helm-Visier weiter */
  spatter: Spatter[] = [];
  dmgDirs: { a: number; t: number }[] = [];

  // Stand
  time = 0;
  score = 0;
  kills = 0;
  wave = 0;
  /** so viele Wellen sind geschafft */
  cleared = 0;
  bestLevel = 1;
  banner = '';
  bannerCol: RGB = WHITE;
  bannerSub = '';
  bannerSubCol: RGB = WHITE;
  bannerT = 0;
  popup = '';
  popupT = 0;
  popupCol: RGB = WHITE;
  /** Hinweiszeile unter dem Fadenkreuz – eine neue Art stellt sich vor, eine Rotte zieht ein –, solange introT > 0 */
  intro = '';
  introTip = '';
  introCol: RGB = WHITE;
  introT = 0;
  introLen = 1;
  introQueue: { title: string; tip: string; col: RGB; time: number }[] = [];
  private introMet = new Set<EType>();
  private learned = new Set<Lesson>();

  enemies: Enemy[] = [];
  // Die Gegner-KI: je Art eine Klasse mit Zustand, Konstanten und Verhalten (ai/)
  readonly alb = new Alb(this);
  readonly ringer = new Ringer(this);
  readonly banshee = new Banshee(this);
  readonly wraith = new Wraith(this);
  readonly thief = new Thief(this);
  readonly leaper = new Leaper(this);
  readonly pyro = new Pyro(this);
  readonly basilisk = new Basilisk(this);
  readonly toad = new Toad(this);
  readonly flayer = new Flayer(this);
  readonly bat = new Bat(this);
  readonly foot = new Foot(this);
  /** die Bande im Turm: Schütze, Brecher, Posten */
  readonly gang = new Gang(this);
  readonly shots = new Shots(this);
  readonly squads = new Squads(this);
  readonly brood = new Brood(this);
  readonly rifts = new Rifts(this);
  readonly director = new Director(this);
  /** Pakte am Altar: eine Last für die nächste Welle, dafür Lohn */
  readonly pact = new Pact(this);
  /** Säge und Schrot zerfetzen: was sie fällen, steht nicht wieder auf (nur während ihres Treffers gesetzt) */
  rend = false;
  /** Auswertung: woher der Schaden kam, den der Spieler eingesteckt hat (Art des Monsters oder des Geschosses) */
  hurtLog: Record<string, number> = {};
  pickups: Pickup[] = [];
  decals: Decal[] = [];
  tracers: Tracer[] = [];
  blasts: Blast[] = [];
  flashes: FlashLight[] = [];
  arcs: Arc[] = [];
  rings: Ring[] = [];

  /** der Schwierigkeitsgrad dieser Partie, samt Grundschwierigkeit der Arena */
  diff: ArenaDifficulty;

  /** > 0: Pause, bis der Weg zum Spieler für die Brut neu berechnet wird */
  flowT = 0;

  constructor(
    def: ArenaDef,
    readonly sfx: Audio,
    diff: Difficulty = DIFFICULTIES[DIFF_DEFAULT],
  ) {
    this.diff = inArena(diff, ARENA_GRADE[def.id] ?? 0);
    this.arena = new Arena(def);
    this.hp = this.maxHp = diff.hp;
    this.lives = diff.lives;
    this.soulGoal = soulCost(0, diff);
    this.lifeStock = this.livesMax;
    this.lord = new Lord(this, def.bossKind);
    this.x = def.start.x;
    this.z = def.start.z;
    this.y = this.eyeY = this.arena.groundBox(this.x, this.z, PLAYER_R);
    if (this.arena.hasHeights || this.arena.hasWater) this.parts.ground = (x, z) => this.arena.groundAt(x, z);
    this.yaw = def.start.yaw;
    this.scene.init();
    this.foyer.init();
    if (this.arena.gates.length > 0) {
      if (this.arena.sealed) this.seals.init();
      else this.gates.init();
    }
    this.lab.init();
    this.mist.init();
    this.tower.init();
    this.torch.yaw = this.yaw;
    this.arena.computeFlow(this.x, this.z);
  }

  /**
   * Turmsturm: der Spieler kommt mit dem Aufzug aus der Etage darunter – Leben, Verstärkungen, Waffen, Kern,
   * Punkte und Zähler fahren mit. Für eine frisch geladene Partie, bevor sie zum ersten Mal läuft.
   */
  inherit(prev: Game): void {
    this.hp = prev.hp;
    this.maxHp = prev.maxHp;
    this.lives = prev.lives;
    this.lifeStock = prev.lifeStock;
    this.lifeLost = prev.lifeLost;
    this.lifeCool = prev.lifeCool;
    this.score = prev.score;
    this.kills = prev.kills;
    this.time = prev.time;
    this.perks = { ...prev.perks };
    this.perkList = [...prev.perkList];
    this.wards = Math.max(prev.wards, prev.perks.ward);
    this.heat = prev.heat;
    this.level = prev.level;
    this.bestLevel = prev.bestLevel;
    this.bestMulti = prev.bestMulti;
    this.eliteKills = prev.eliteKills;
    this.core = prev.core;
    this.coreT = prev.coreT;
    this.coreRefill = prev.coreRefill;
    this.coreBag = [...prev.coreBag];
    this.lastCore = prev.lastCore;
    this.coreKnown = new Set(prev.coreKnown);
    this.coreTold = new Set(prev.coreTold);
    this.coreLog = { ...prev.coreLog };
    this.corePicks = prev.corePicks;
    this.powerPicks = prev.powerPicks;
    this.lifePicks = prev.lifePicks;
    this.revives = prev.revives;
    this.dashes = prev.dashes;
    this.introMet = new Set(prev.introMet);
    this.learned = new Set(prev.learned);
    this.arms.inherit(prev.arms);
    // (was eben im Aufzug gewählt wurde, steht noch kurz im Bild)
    this.popup = prev.popup;
    this.popupCol = prev.popupCol;
    this.popupT = prev.popupT;
    this.iframes = prev.iframes;
    // man steht in der Kabine, wie man unten eingestiegen ist (sie ist überall gleich groß, liegt aber nicht überall gleich)
    const out = prev.tower.floor?.exit,
      at = this.tower.floor?.arrive;
    const x = out && at ? prev.x - out.x + at.x : 0,
      z = out && at ? prev.z - out.z + at.z : 0;
    if (out && at && prev.tower.inExit(prev.x, prev.z) && !this.arena.collides(x, z, PLAYER_R)) {
      this.x = x;
      this.z = z;
      this.yaw = prev.yaw;
      this.arena.computeFlow(this.x, this.z);
    }
  }

  /** Stellt den Spieler an eine Stelle (für Sichtprüfungen). */
  place(x: number, z: number, yaw: number): void {
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.y = this.eyeY = this.arena.groundBox(x, z, PLAYER_R);
    this.arena.computeFlow(x, z);
  }

  private readonly skyAt = (x: number, z: number): number => this.arena.shadeAt(x, z);
  private readonly bakeLight = (x: number, y: number, z: number, out: [number, number, number]): void => bakeAt(this.arena.bake!, x, y, z, out, 1 - 0.85 * this.dark);
  private readonly glowAt = (x: number, z: number): number => this.arena.glowAt(x, z);
  private readonly glow2At = (x: number, z: number): number => this.arena.glow2At(x, z);
  /** Fackeln, Laternen, Kristalle der Arena: wie weit sie leuchten, ihr Licht und ihr Bild */
  readonly lamps = new Lamps(this);

  /** 0..1: wie laut der nächste Wasserfall rauscht */
  get fallVol(): number {
    let v = 0;
    for (const f of this.arena.falls) {
      const k = clamp(1 - Math.hypot(f.x - this.x, f.z - this.z) / (12 + f.w * 2), 0, 1);
      v = Math.max(v, k * k * Math.min(1, 0.45 + f.w * 0.14));
    }
    return v;
  }

  /** Unwetter: wie tief man unter Dach steht (0 = im Freien, 1 = im Gemäuer) – dämpft den Regen */
  get stormRoof(): number {
    return this.arena.hasStorm || this.arena.hasSnow || this.arena.hasEmbers || this.arena.def.rain ? 1 - clamp(this.arena.shadeAt(this.x, this.z), 0, 1) : 0;
  }

  /**
   * Steht der Spieler dort, wo ihn das Unwetter treffen kann? Im Gewitter: unter freiem Himmel und
   * in keinem Schutzkreis. In der Hölle: unter freiem Himmel – dort gibt es keine Ableiter.
   */
  get exposed(): boolean {
    const A = this.arena;
    if (A.hasEmbers) return A.openSky(this.x, this.z);
    return A.hasStorm && A.openSky(this.x, this.z) && !A.rodNear(this.x, this.z, ROD_REACH);
  }

  /** So lange hält ein frisch geladener Kern (Kernschmied verlängert) */
  get coreMax(): number {
    return CORE_TIME * (1 + 0.5 * this.perks.core);
  }

  /**
   * Gier vervielfacht alle Punkte, der Goldrausch verdoppelt sie – und jede Welle ist mehr wert
   * als die davor: die Gruft wird nicht mehr voller, dafür zählt, wer lange durchhält. Dazu die Rufserie.
   */
  get greed(): number {
    return Math.pow(1.5, this.perks.greed) * (this.mutator === 'gold' ? 2 : 1) * (1 + WAVE_WORTH * Math.max(0, this.wave - 1)) * (1 + this.director.streakBonus);
  }

  /** Zorn der Gruft: gefallene Fürsten – jeder wiegt schwerer als der davor –, gewichtet mit dem Schwierigkeitsgrad */
  get wrath(): number {
    const n = this.lord.kills * WRATH_PER_LORD;
    return (n + (WRATH_GROW * n * (n - 1)) / 2) * this.diff.wrath;
  }

  /** So viel länger lässt die Gruft im späten Zorn auf Herzen und Blutdurst warten */
  private get drought(): number {
    return 1 + WRATH_HEAL * Math.max(0, this.wrath - WRATH_KNEE);
  }
  /** So viel härter trifft die Brut im Zorn */
  private get wrathDmg(): number {
    const w = this.wrath;
    return 1 + WRATH_DMG * Math.min(w, WRATH_KNEE) + WRATH_DMG_LATE * Math.max(0, w - WRATH_KNEE);
  }

  /** So wahrscheinlich trägt ein neues Monster ein Mal */
  get markChance(): number {
    return Math.min(MARK_MAX, MARK_CHANCE * this.wrath) + (this.mutator === 'marked' ? 0.34 : 0) + (this.pact.load.marks ?? 0);
  }

  /** So viele Lebenslichter trägt man höchstens: eins mehr als zu Beginn – ohne Lebenslicht keins */
  get livesMax(): number {
    return this.diff.lives > 0 ? this.diff.lives + 1 : 0;
  }

  /** Wie oft Beute fällt: Schwierigkeitsgrad mal Grabräuber */
  private get loot(): number {
    return this.diff.loot * (1 + 0.4 * this.perks.rob);
  }

  /** So viel von jedem Schaden kommt an: Schwierigkeitsgrad mal Steinhaut mal Pakt */
  get toll(): number {
    return this.diff.hurt * Math.pow(0.85, this.perks.skin) * (this.pact.load.hurt ?? 1);
  }

  /** Gibt es noch einen Segen, der sich wählen ließe? */
  get perkLeft(): boolean {
    return PERK_IDS.some((id) => this.perks[id] < PERKS[id].max);
  }

  /** Wartet über dem Altar ein Segen? */
  get boonWaiting(): boolean {
    for (const p of this.pickups) if (p.kind === 'boon') return true;
    return false;
  }

  /** Unter diesen Wert kühlt der Rausch nicht von selbst ab – er steigt mit den Wellen leicht an */
  private get heatFloor(): number {
    return Math.min(0.3, Math.max(0, this.wave - 1) * 0.03);
  }

  get alive(): number {
    let n = 0;
    for (const e of this.enemies) if (e.state !== S_DYING) n++;
    return n;
  }

  // ================================================================ Update

  update(dt: number, c: Controls): void {
    const A = this.arena;

    if (!this.dead) {
      this.time += dt;
      this.updatePlayer(dt, c);
      // Auto-Feuer prüft nach der Drehung dieses Frames, damit es genau dorthin schießt, wo das Fadenkreuz jetzt liegt
      this.gun.autoLock = !!c.auto && this.gun.inSights();
      this.updateWeapon(dt, c.fire || this.gun.autoLock, c.alt, !!c.swap);
      this.director.update(dt);
      if (this.multiT > 0) {
        this.multiT -= dt;
        if (this.multiT <= 0) this.endMulti();
      }
      // der Fürst ist zerborsten: jetzt darf gewählt werden
      if (this.choiceT > 0) {
        this.choiceT -= dt;
        if (this.choiceT <= 0) {
          this.offer(this.choiceNext);
          this.choiceNext = 'lord';
        }
      } else if (this.owed > 0 && !this.choice) {
        this.owed--;
        this.choiceNext = 'pact';
        this.choiceT = 1.1;
      }
    } else {
      this.deadT += dt;
      this.pvx = damp(this.pvx, 0, 6, dt);
      this.pvz = damp(this.pvz, 0, 6, dt);
      this.bobAmp = damp(this.bobAmp, 0, 6, dt);
    }

    if (A.gates.length > 0) {
      if (A.sealed) this.seals.update(dt);
      else this.gates.update(dt);
    }
    if (A.doors.length > 0) this.doors.update(dt);
    if (this.tower.on) this.tower.update(dt);
    if (A.hasDark || this.tower.on) this.torch.update(dt);
    if (A.hasMist) this.mist.update(dt);
    this.flood.update(dt);
    if (A.hasWater) this.flood.spray(dt);
    this.flowT -= dt;
    if (this.flowT <= 0) {
      this.flowT = 0.15;
      A.computeFlow(this.x, this.z);
    }

    this.brood.update(dt);
    this.shots.update(dt);
    this.flayer.update(dt);
    this.cores.update(dt);
    this.wisps.update(dt);
    this.blades.update(dt);
    this.vortices.update(dt);
    this.missiles.update(dt);
    this.sfx.saw(!this.dead && this.arms.armed === 'chainsaw' ? this.arms.sawRev : 0, this.arms.sawBite > 0.3);
    this.sfx.stare(this.basilisk.stareVol, this.basilisk.stareK);
    this.toad.update(dt);
    this.updatePickups(dt);
    this.updateBlasts(dt);
    this.lord.update(dt);
    if (A.hasStorm) this.storm.update(dt);
    if (A.hasSnow) this.snow.update(dt);
    if (A.hasEmbers) this.hell.update(dt);
    if (this.lab.lasers.length || this.lab.tanks.length) this.lab.update(dt);
    this.snow.updateIcicles(dt);
    if (A.hasScene) this.scene.update(dt);
    if (this.foyer.on) this.foyer.update(dt);
    if (A.def.rain) this.rain.update(dt);
    if (A.hasLava) this.updateEmbers(dt);
    this.parts.update(dt);

    for (const t of this.tracers) t.t += dt;
    this.tracers = this.tracers.filter((t) => t.t < t.life);
    for (const f of this.flashes) f.t += dt;
    this.flashes = this.flashes.filter((f) => f.t < f.life);
    for (const a of this.arcs) a.t += dt;
    if (this.arcs.length) this.arcs = this.arcs.filter((a) => a.t < a.life);
    for (const g of this.rings) g.t += dt;
    if (this.rings.length) this.rings = this.rings.filter((g) => g.t < g.life);
    for (const d of this.decals) d.t += dt;
    if (this.decals.length > 0 && this.decals[0].t > 30) this.decals.shift();
    for (const d of this.dmgDirs) d.t -= dt;
    this.dmgDirs = this.dmgDirs.filter((d) => d.t > 0);

    // Abklingende Effekte
    this.gun.settle(dt);
    this.arms.settle(dt);
    this.coreFlash = Math.max(0, this.coreFlash - dt * 5);
    this.boomCool = Math.max(0, this.boomCool - dt);
    this.shake = Math.max(0, this.shake - dt * 5 * (0.6 + this.shake));
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.2);
    this.hitMarker = Math.max(0, this.hitMarker - dt * 7);
    this.killMarker = Math.max(0, this.killMarker - dt * 4);
    this.screenFlash = Math.max(0, this.screenFlash - dt * 5);
    this.bannerT = Math.max(0, this.bannerT - dt);
    this.popupT = Math.max(0, this.popupT - dt);
    this.discharge.tipT = Math.max(0, this.discharge.tipT - dt);
    this.iframes = Math.max(0, this.iframes - dt);
    this.multiT2 = Math.max(0, this.multiT2 - dt);
    this.wardFlash = Math.max(0, this.wardFlash - dt * 3);
    this.healFlash = Math.max(0, this.healFlash - dt * 4);
    this.thornCool = Math.max(0, this.thornCool - dt);
    this.vampCool = Math.max(0, this.vampCool - dt);
    this.dashTipT = Math.max(0, this.dashTipT - dt);
    this.snow.numb = Math.max(0, this.snow.numb - dt);
    this.introT = Math.max(0, this.introT - dt);
    if (this.introT <= 0 && this.introQueue.length) {
      // mehrere Hinweise in einer Welle kommen nacheinander
      const n = this.introQueue.shift()!;
      this.intro = n.title;
      this.introTip = n.tip;
      this.introCol = n.col;
      this.introT = this.introLen = n.time;
    }
    this.lifeFlash = Math.max(0, this.lifeFlash - dt * 1.2);
    this.lifeLost = Math.max(0, this.lifeLost - dt * 0.8);
    // (im Turm fällt der Strom schlagartig aus – und kommt ebenso wieder)
    if (this.tower.on) this.dark = this.tower.outage;
    else this.dark = damp(this.dark, this.mutator === 'dark' ? 1 : 0, 1.3, dt);
    // Blutmond: zieht auf, sobald der Fürst angekündigt ist, und verblasst mit seinem Fall
    const bloody = this.director.bossIn > 0 || (this.boss !== null && this.boss.state !== S_DYING);
    this.moon = damp(this.moon, bloody ? 1 : 0, bloody ? 1.1 : 0.7, dt);
  }

  private updatePlayer(dt: number, c: Controls): void {
    this.yaw += c.turn;
    const fx = Math.cos(this.yaw),
      fz = Math.sin(this.yaw);
    let mx = c.mx,
      mz = c.mz;
    const ml = Math.hypot(mx, mz);
    if (ml > 1) {
      mx /= ml;
      mz /= ml;
    }
    const A = this.arena;
    const terrain = A.hasHeights || A.hasWater;
    // Wasser bremst, die Flut erst recht – im Sprung ist man darüber hinweg
    const flooded = this.dashT <= 0 && this.flood.deep(this.y);
    const speed = SPEED * (1 + 0.12 * this.perks.swift) * (flooded ? FLOOD_SLOW : this.wet ? WATER_SLOW : 1) * (this.snow.numb > 0 ? NUMB_SLOW : 1);
    const wx = (fx * mz - fz * mx) * speed,
      wz = (fz * mz + fx * mx) * speed;

    this.dashCool = Math.max(0, this.dashCool - dt);
    // Sprung in Laufrichtung – wer stillsteht, springt nach vorn
    if (c.dash) this.dash(ml > 0.3 ? wx : fx, ml > 0.3 ? wz : fz);
    if (this.dashT > 0) {
      // in kleinen Schritten, damit der Satz nicht durch eine Mauer schlägt
      let left = (DASH_DIST / DASH_TIME) * Math.min(dt, this.dashT);
      this.dashT -= dt;
      while (left > 0) {
        const s = Math.min(0.2, left);
        A.moveStep(this, this.dashX * s, this.dashZ * s, PLAYER_R, DASH_STEP);
        // der Satz trägt auf jede Stufe, die er erreicht – und über alles Tiefere hinweg
        if (terrain) this.y = Math.max(this.y, A.groundBox(this.x, this.z, PLAYER_R));
        left -= s;
      }
      this.vy = 0;
      // er läuft im normalen Tempo aus
      this.pvx = this.dashX * speed;
      this.pvz = this.dashZ * speed;
      this.dashTrail(dt);
      if (this.perks.ember) this.singe();
    } else {
      // schnelles Ansprechen, minimales Nachgleiten – außer auf blankem Eis: dort kommt man nur
      // träge in Fahrt, wird dafür schneller und rutscht lange nach
      const slick = A.hasIce && A.onIce(this.x, this.z);
      const grip = slick ? (ml > 0.01 ? ICE_GRIP : ICE_GLIDE) : ml > 0.01 ? 13 : 10;
      const top = slick ? ICE_SPEED : 1;
      this.pvx = damp(this.pvx, wx * top, grip, dt);
      this.pvz = damp(this.pvz, wz * top, grip, dt);
      const hit = A.moveStep(this, this.pvx * dt, this.pvz * dt, PLAYER_R);
      // am Haken: die Kette zieht zum Schinder – dagegen anlaufen bremst nur
      if (this.flayer.hooked) this.flayer.drag(dt);
      if (slick) this.snow.skid(dt, hit);
      if (terrain) this.settle(dt);
    }
    if (terrain) {
      const d = this.y - this.eyeY;
      this.eyeY += clamp(d, -EYE_DOWN * dt, EYE_UP * dt);
      this.dip = damp(this.dip, 0, 9, dt);
      this.wading(dt, Math.hypot(this.pvx, this.pvz));
    }
    // die Flut: wer in ihr steht, den zehrt sie aus
    this.flood.soak(dt, flooded);

    // Glut: begehbar, aber sie kostet Leben – der Notausgang, wenn die Stege versperrt sind.
    // Im Sprung ist man darüber hinweg.
    const inLava = this.dashT <= 0 && A.inLava(this.x, this.z);
    // (wo die Glut auf Höhenstufen liegt, steht man in ihr ohnehin schon tiefer)
    this.wade = damp(this.wade, inLava && !A.hasHeights ? 1 : 0, 12, dt);
    if (inLava) {
      this.lavaT += dt;
      if (this.lavaT >= LAVA_GRACE) {
        this.lavaT -= LAVA_TICK;
        this.scorch();
      }
    } else {
      // draußen läuft die Uhr langsam auf null zurück: wer am Rand tänzelt, spart sich nichts
      this.lavaT = this.lavaT > 0 ? Math.max(0, this.lavaT - dt * 0.5) : Math.min(0, this.lavaT + dt);
    }

    const sp = Math.hypot(this.pvx, this.pvz);
    this.bobT += dt * sp * 1.75;
    this.bobAmp = damp(this.bobAmp, Math.min(1, sp / SPEED), 8, dt);
    // im Sprung legt sich die Kamera in die Kurve
    const lean = this.dashT > 0 ? (this.dashX * -fz + this.dashZ * fx) * -0.07 : 0;
    this.roll = damp(this.roll, -mx * 0.022 + lean, this.dashT > 0 ? 22 : 8, dt);
    this.sway = damp(this.sway, clamp(c.turn / Math.max(dt, 0.001), -6, 6) * -1.6 - mx * 3, 9, dt);
  }

  /**
   * Gelände unter den Füßen: Stufen hinauf und kleine Absätze hinab nimmt man im Gehen; wer über
   * eine Kante tritt, fällt – und federt bei der Landung nach.
   */
  private settle(dt: number): void {
    const g = this.arena.groundBox(this.x, this.z, PLAYER_R);
    if (this.vy === 0 && g >= this.y - STEP_UP) {
      this.y = g;
      return;
    }
    this.vy -= GRAVITY * dt;
    this.y += this.vy * dt;
    if (this.y > g) return;
    const hit = -this.vy;
    this.y = g;
    this.vy = 0;
    if (hit > 2.5) {
      this.dip = Math.min(0.16, hit * 0.022);
      this.shake = Math.min(2.5, this.shake + hit * 0.05);
      this.sfx.land(Math.min(1, hit / 7));
      if (this.arena.inWater(this.x, this.z)) this.splash(this.x, this.z, 14, 1);
    }
  }

  /** Waten: beim Hineinsteigen spritzt es, danach plätschert jeder Schritt. */
  private wading(dt: number, sp: number): void {
    const wet = this.dashT <= 0 && this.vy === 0 && this.arena.inWater(this.x, this.z);
    if (wet && !this.wet) this.splash(this.x, this.z, 9, 0.7);
    this.wet = wet;
    if (!wet || sp < 1) return;
    this.wadeT -= dt * sp;
    if (this.wadeT > 0) return;
    this.wadeT = 1.7;
    this.sfx.wade();
    const fx = Math.cos(this.yaw),
      fz = Math.sin(this.yaw);
    for (let i = 0; i < 3; i++) this.parts.spawn(this.x + fx * 0.3 + rand(-0.25, 0.25), this.y + 0.04, this.z + fz * 0.3 + rand(-0.25, 0.25), rand(-0.8, 0.8), rand(1, 2.2), rand(-0.8, 0.8), rand(0.25, 0.45), 0.04, SPRAY, 9, 0.5);
  }

  /** Wasser spritzt auf. */
  splash(x: number, z: number, n: number, vol: number): void {
    const y = this.arena.groundAt(x, z) + 0.04;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283,
        v = rand(0.5, 2);
      this.parts.spawn(x + Math.cos(a) * 0.2, y, z + Math.sin(a) * 0.2, Math.cos(a) * v, rand(1.5, 3.6), Math.sin(a) * v, rand(0.3, 0.6), 0.045, SPRAY, 9, 0.5);
    }
    if (vol > 0) this.sfx.splash(vol);
  }

  /** Sprung: ein kurzer Satz in gerader Linie. Trägt über die Glut und durch Geschosse und Hiebe. */
  private dash(dx: number, dz: number): void {
    if (this.dashCool > 0 || this.dashT > 0) return;
    const l = Math.hypot(dx, dz) || 1;
    this.dashX = dx / l;
    this.dashZ = dz / l;
    this.dashT = DASH_TIME;
    this.dashWait = DASH_COOL * Math.pow(0.65, this.perks.swift);
    this.dashCool = this.dashWait;
    this.dashes++;
    this.dashId++;
    this.iframes = Math.max(this.iframes, DASH_TIME + 0.12);
    this.gun.kicks[0] = Math.max(this.gun.kicks[0], 1.4);
    this.gun.kicks[1] = Math.max(this.gun.kicks[1], 1.4);
    this.sfx.dash();
  }

  /** Fahrtwind: Funken, die im Sprung an der Kamera vorbeirasen; mit Glutsprung eine Feuerspur am Boden. */
  private dashTrail(dt: number): void {
    const rx = -this.dashZ,
      rz = this.dashX;
    const n = Math.max(1, Math.round(dt * 240));
    for (let i = 0; i < n; i++) {
      const f = rand(2, 5.5),
        s = rand(0.5, 1.6) * (Math.random() < 0.5 ? -1 : 1);
      this.parts.spawn(this.x + this.dashX * f + rx * s, this.y + rand(0.15, 1.15), this.z + this.dashZ * f + rz * s, -this.dashX * 9, 0, -this.dashZ * 9, 0.22, 0.045, [0.6, 0.9, 1], 0, 1);
    }
    if (!this.perks.ember) return;
    for (let i = 0; i < 2; i++) {
      this.parts.spawn(this.x + rand(-0.25, 0.25), this.y + 0.05, this.z + rand(-0.25, 0.25), rand(-0.3, 0.3), rand(0.8, 2), rand(-0.3, 0.3), rand(0.4, 0.8), 0.07, FLAME[Math.floor(Math.random() * 3)], -1.2, 1);
    }
  }

  /** Glutsprung: der Sprung versengt und entzündet, was er streift – jedes Monster einmal je Sprung. */
  private singe(): void {
    for (const e of this.enemies) {
      if (e.state === S_DYING || e.dashHit === this.dashId) continue;
      if (Math.hypot(e.x - this.x, e.z - this.z) > e.def.radius + 0.8 || Math.abs(e.y - this.y) > 1) continue;
      e.dashHit = this.dashId;
      e.burn = BURN_TIME;
      this.damage(e, 2, this.dashX * 0.6, this.dashZ * 0.6, e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, true);
    }
  }

  private updateWeapon(dt: number, fire: boolean, alt: boolean, swap = false): void {
    // Der Rausch will gefüttert werden: er klingt ständig ab, ohne Kills schneller.
    this.sinceKill += dt;
    // (gibt es gerade nichts zu töten – Pause zwischen zwei Wellen –, hält er sich, ebenso Kern und Kraftgaben)
    const idle = this.director.idle;
    this.lookT -= dt;
    if (this.lookT <= 0) {
      this.lookT = 0.2;
      this.sighted = this.enemies.some((e) => e.state !== S_DYING && Math.hypot(e.x - this.x, e.z - this.z) < HEAT_SIGHT && this.arena.los(this.x, this.z, e.x, e.z, this.arena.shot));
    }
    if (!idle) this.overdrive = Math.max(0, this.overdrive - dt);
    if (this.overdrive > 0) {
      this.heat = 1;
    } else if (this.heat > this.heatFloor && this.mutator !== 'fever' && !idle && this.sighted) {
      // der Boden bremst nur das Abkühlen – nach einer Entladung muss man sich wieder hochschießen
      const rate = this.sinceKill < 0.9 ? 0.015 + 0.055 * this.heat : 0.035 + 0.12 * this.heat;
      this.heat = Math.max(this.heatFloor, this.heat - dt * rate * Math.pow(0.5, this.perks.calm) * this.diff.cool);
    }
    while (this.level > 1 && this.heat < LEVEL_AT[this.level - 1] - LEVEL_HYST) this.level--;

    // der Kern ruht, solange eine Sonderwaffe in der Hand liegt
    if (this.core && !this.arms.armed && !idle) {
      this.coreT -= dt;
      if (this.coreT <= 0) {
        this.core = null;
        this.coreT = 0;
        this.sfx.coreEnd();
      }
    }
    this.discharge.cool = Math.max(0, this.discharge.cool - dt);
    this.heartCool = Math.max(0, this.heartCool - dt);
    this.powerCool = Math.max(0, this.powerCool - dt);
    this.lifeCool = Math.max(0, this.lifeCool - dt);
    if (!idle) this.frost = Math.max(0, this.frost - dt);
    this.coreRain = Math.max(0, this.coreRain - dt);
    if (alt) this.discharge.fire();
    if (swap) this.arms.swap();
    this.arms.update(dt, fire);
    this.gun.update(dt, fire);
  }

  /**
   * Abstand entlang des Strahls, in dem er das Monster trifft, sonst -1. Gezielt wird nur seitlich:
   * die Höhe findet der Schuss von selbst – solange kein Gelände dazwischenliegt, etwa die Kante
   * einer Terrasse, hinter der das Monster steht.
   */
  rayHit(e: Enemy, dx: number, dz: number, maxT: number): number {
    if (e.state === S_DYING || (e.state === S_SPAWN && e.t < 0.2)) return -1;
    // ein Schemen, der sich gerade auflöst, ist nicht zu fassen
    if (e.state === S_FADE && e.t > FADE_TIME * 0.4) return -1;
    // ein Wiedergänger, der eben zusammensackt, lässt die Garbe durch: den Haufen muss man eigens zerschlagen
    if (e.state === S_DOWN && e.t < DOWN_GRACE) return -1;
    const ex = e.x - this.x,
      ez = e.z - this.z;
    const t = ex * dx + ez * dz;
    if (t < 0.05 || t > maxT) return -1;
    const hr = e.def.hitR;
    if (ex * ex + ez * ez - t * t >= hr * hr) return -1;
    const A = this.arena;
    if (e.type === 'bat') {
      // Hoch über dem Kopf fliegt sie über dem Bildrand: dort hinauf reicht kein Schuss. Sonst zählt
      // die Schusslinie im Raum – über Mäuerchen hinweg, aber nicht durch ein Dach.
      if (this.bat.aloft(e, t) || !A.airLine(this.x, this.y + EYE, this.z, this.x + dx * t, e.y + e.def.fly + e.def.h * 0.5, this.z + dz * t, 0)) return -1;
      return t;
    }
    // es genügt, wenn der Kopf über die Kante schaut
    if (A.hasHeights && !A.sight(this.x, this.y + EYE, this.z, this.x + dx * t, e.y + e.def.fly + e.def.h * 0.85, this.z + dz * t)) return -1;
    return t;
  }

  // ---------------------------------------------------------------- Explosionen

  /** Lässt sich das Monster gerade treffen? Nicht im Zerfall, nicht im ersten Augenblick, kein aufgelöster Schemen. */
  solidFoe(e: Enemy): boolean {
    if (e.state === S_DYING || (e.state === S_SPAWN && e.t < 0.2)) return false;
    return !(e.state === S_FADE && e.t > FADE_TIME * 0.4);
  }

  /**
   * Spreng-Kern: die Ladung geht am Einschlag hoch – Schaden und Rückstoß für alles im Umkreis,
   * Schilde zerspringen. Den Spieler trifft sie nicht.
   */
  explode(x: number, y: number, z: number, R: number, dmg: number, push: number, col: RGB = CORES.blast.col, size = 0): void {
    const A = this.arena;
    for (const e of this.enemies) {
      if (!this.solidFoe(e)) continue;
      const dx = e.x - x,
        dz = e.z - z;
      const d = Math.hypot(dx, dz);
      const cy = e.y + e.def.fly + e.def.h * 0.5;
      if (d > R + e.def.radius || Math.abs(cy - y) > 1.7 || !A.los(x, z, e.x, e.z, A.shot)) continue;
      if (e.type !== 'lord') {
        const n = d || 1;
        const p = push * (0.3 + 0.7 * Math.min(1, e.def.knock / 3.2));
        e.kx += (dx / n) * p;
        e.kz += (dz / n) * p;
      }
      this.damage(e, dmg, 0, 0, e.x, cy, e.z, true, true);
      e.flash = Math.min(e.flash, 0.6);
    }
    // Versuchstanks in Reichweite reißt sie mit: so pflanzt sich eine Explosion von Tank zu Tank fort
    if (this.lab.tanks.length) this.lab.burstTanks(x, z, R);
    if (this.shots.list.length) this.gun.quell(x, z, R);
    const dp = Math.hypot(this.x - x, this.z - z);
    // bei Dauerfeuer überlagern sich die Ladungen: jede weitere fällt leiser und sparsamer aus
    const calm = size === 0 && this.boomCool > 0;
    if (size === 0) this.boomCool = 0.09;
    // size: 0 = Sprengladung, 1 = Granate, 2 = Rakete
    const big = 1 + size * 0.5;
    this.parts.burst(x, y, z, Math.round((calm ? 9 : 16) * big), col, 5.5 * big, 0.45, 0.06, 2.5);
    this.parts.burst(x, y, z, Math.round((calm ? 4 : 8) * big), FLAME[1], 3.5 * big, 0.6, 0.07, 3);
    if (size > 0) {
      // Rauch und Trümmer
      this.parts.burst(x, y + 0.2, z, 6 + size * 5, [0.16, 0.14, 0.18], 2.2, 1.1, 0.11, 2.4, 0);
      this.parts.burst(x, y, z, 6 * size, WHITE, 7 * big, 0.3, 0.04, 3);
    }
    // direkt vor der Kamera würde der Feuerball blenden
    this.flashes.push({ x, y, z, radius: 5 + size * 2.5, col: [1, 0.68, 0.22], t: 0, life: 0.22 + size * 0.07, ball: clamp(0.15 + dp * 0.07, 0.25, 0.6) * (1 + size * 0.45) });
    this.rings.push({ x, z, radius: R, col, t: 0, life: 0.26 + size * 0.06, glow: size > 1 ? 1 : 0 });
    if (!calm) this.addDecal(x, z, 1.1 + size * 0.45, [0.2, 0.1, 0.05]);
    this.shake = Math.min(1.8 + size * 0.4, this.shake + (calm ? 0.2 : 0.45 + size * 0.4) / (1 + dp * 0.3));
    if (size > 0) this.sfx.blast(1 / (1 + dp * 0.08), size);
    else this.sfx.boom(1 / (1 + dp * 0.1));
  }

  /** breaker = Druckwelle oder Explosion: zerschlägt einen Schild und trifft trotzdem. */
  damage(e: Enemy, dmg: number, dx: number, dz: number, hx: number, hy: number, hz: number, byPlayer: boolean, breaker = false): void {
    if (e.state === S_DYING) return;
    if (e.ward > 0) {
      // Schild der Gezeichneten: fängt den Treffer ab, bis er bricht
      e.ward = breaker ? 0 : e.ward - dmg;
      e.wardFlash = 1;
      this.parts.burst(hx, hy, hz, 3, MARKS.shield.col, 2.4, 0.35, 0.045, 1);
      if (e.ward <= 0) {
        e.ward = 0;
        e.flash = 1;
        this.parts.burst(e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, 26, MARKS.shield.col, 5, 0.6, 0.055, 2);
        this.parts.burst(e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, 8, WHITE, 3, 0.4, 0.045, 2);
        this.flashes.push({ x: e.x, y: e.y + e.def.fly + e.def.h * 0.5, z: e.z, radius: 4.5, col: MARKS.shield.col, t: 0, life: 0.25, ball: 0 });
        this.sfx.shatter();
      } else if (byPlayer) this.sfx.clink();
      if (byPlayer) this.hitMarker = 1;
      if (!breaker) return;
    }
    // wer getroffen wird, weiß wieder, woher es kam
    if (byPlayer) e.track = Math.min(e.track, 0);
    // der Fürst heizt mit jedem Treffer, nicht erst, wenn er fällt (Schaden der Entladung nicht: sie kostet den Rausch)
    if (byPlayer && e.type === 'lord' && !this.discharge.killMul) this.addHeat(HEAT_LORD * Math.min(dmg, e.hp));
    // (der Söldner: solange seine Weste hält, schluckt sie die Hälfte – nur Explosionen nicht)
    if (e.type === 'merc' && !breaker) dmg = this.gang.plated(e, dmg, hx, hy, hz);
    e.hp -= dmg;
    e.flash = 1;
    // (die Bande: wen eine Explosion erfasst, der fällt anders als unter Kugeln)
    if (e.def.human) e.struck = breaker;
    e.kx += dx * e.def.knock;
    e.kz += dz * e.def.knock;
    // wer auf eine Rotte schießt, hat sie am Hals
    if (byPlayer) {
      if (e.escort && e.lead) this.squads.rally(e.lead);
      else if (e.pack && e.packT >= 0) this.squads.rally(e);
    }
    this.parts.burst(hx, hy, hz, 4, e.def.gore, 2.4, 0.5, 0.055, 1.2);
    if (byPlayer) {
      this.hitMarker = 1;
      this.sfx.hit();
    }
    // wer den Alb trifft, sieht ihn eine Weile
    if (e.type === 'alb') e.fuse = ALB_SHOWN;
    if (e.hp > 0) return;
    // Der Wiedergänger sackt unter Kugeln nur zusammen. Druckwelle und Explosion, Feuer und Frost,
    // Säge und Schrot zerschlagen ihn gleich ganz.
    if (e.lives > 0 && !breaker && !this.rend && e.burn <= 0 && this.brood.slowOf(e) >= 1) this.foot.collapse(e, byPlayer);
    else this.kill(e, byPlayer);
  }

  kill(e: Enemy, byPlayer: boolean): void {
    if (e.state === S_DYING) return;
    const d = e.def;
    // fällt der Glöckner mitten im Ausholen, bleibt der Schlag aus
    const tolling = e.type === 'ringer' && e.state === S_WINDUP;
    // eine Blutschwinge mitten im Sturz erlegt: abgefangen
    const stooped = e.type === 'bat' && e.state === S_LEAP && !e.struck;
    if (e.type === 'bat') {
      // sie trudelt in ihrer Richtung weiter zu Boden
      if (e.state === S_LEAP) {
        const vh = Math.sqrt(Math.max((BAT_STOOP * this.diff.speed) ** 2 - e.vy * e.vy, 1));
        e.vx = e.leapX * vh * 0.45;
        e.vz = e.leapZ * vh * 0.45;
        e.vy *= 0.45;
      } else e.vy = 1.5;
    }
    e.state = S_DYING;
    e.t = 0;
    e.flash = 1;
    // (im Turm hören es die Posten nebenan, wenn einer fällt – und spätestens jetzt ist Alarm)
    if (d.human) {
      this.gang.cry(e.x, e.z);
      this.gang.falls(e);
      this.tower.fell(e.x, e.z);
    }
    const cy = e.y + d.fly + d.h * 0.5;
    const lord = e.type === 'lord';
    const big = e.type === 'brute' || lord;
    this.parts.burst(e.x, cy, e.z, big ? 70 : d.minor ? 10 : 22, d.gore, big ? 5.5 : 4, 0.9, big ? 0.09 : 0.065, 2.6);
    this.parts.burst(e.x, cy, e.z, big ? 14 : 5, WHITE, 3, 0.35, 0.05, 2);
    const splats = big ? 5 : d.minor ? 1 : 2;
    for (let i = 0; i < splats; i++) {
      this.addDecal(e.x + rand(-0.5, 0.5) * d.w, e.z + rand(-0.5, 0.5) * d.w, rand(0.45, 0.95) * (big ? 1.5 : 1), d.human ? STAIN : d.gore);
    }
    this.flashes.push({ x: e.x, y: cy, z: e.z, radius: big ? 7 : 3.6, col: d.gore, t: 0, life: big ? 0.45 : 0.22, ball: 0 });
    this.spurt(e.x, cy, e.z, big ? 2.2 : d.minor ? 0.45 : 1, d.gore);
    this.sfx.kill(big);
    if (e.type === 'imp') this.sfx.squeak(this.volAt(e.x, e.z));
    else if (e.type === 'bat') this.sfx.batDie(this.volAt(e.x, e.z));

    if (e.type === 'bloater') this.blasts.push({ x: e.x, y: e.y, z: e.z, delay: 0.1, byPlayer });
    // fällt das Klageweib, verstummen ihre Schreie
    if (e.type === 'banshee') for (const s of this.shots.list) if (s.owner === e) s.life = 0;
    const flayer = e.type === 'flayer';
    if (flayer) {
      // der Schinder platzt wie ein nasser Sack
      this.parts.burst(e.x, cy, e.z, 34, GORY, 5, 1, 0.075, 2.8);
      this.addDecal(e.x, e.z, 1.5, d.gore);
      this.shake = Math.min(2.5, this.shake + 0.5);
    }
    this.foot.falls(e);
    // Frost-Kern: wer erstarrt fällt, zersplittert im nächsten Augenblick
    if (this.core === 'frost' && !lord && (e.chill > 0 || this.frost > 0)) this.cores.shatters.push({ x: e.x, y: cy, z: e.z, delay: SHATTER_DELAY });
    // Geister-Kern: was der Spieler erlegt, kehrt als Geist zurück
    if (byPlayer && this.core === 'ghost' && !lord && !this.wisps.haunted) this.wisps.haunt(e.x, cy, e.z);
    const thief = e.type === 'thief';
    if (thief) {
      // der Sack platzt: Gold regnet
      this.parts.burst(e.x, cy, e.z, 40, GOLD, 5.5, 1, 0.055, 4);
      this.parts.burst(e.x, cy, e.z, 14, WHITE, 3.5, 0.6, 0.045, 3);
      this.flashes.push({ x: e.x, y: cy, z: e.z, radius: 8, col: GOLD, t: 0, life: 0.45, ball: 0.7 });
      if (byPlayer) {
        this.thief.kills++;
        this.popup = 'BEUTE!';
        this.popupCol = GOLD;
        this.popupT = 1.8;
        this.sfx.jackpot();
      }
    }
    if (lord) this.lord.falls();
    const elite = e.mark !== null;
    if (e.mark) this.markFalls(e, e.mark, big);

    if (byPlayer) {
      this.kills++;
      if (this.seals.now > 0) this.seals.charge();
      const mul = this.discharge.killMul || this.level;
      // Gezeichnete sind das Dreifache wert
      this.score += Math.round(d.score * mul * this.greed * (elite ? 3 : 1));
      if (elite) this.eliteKills++;
      if (stooped) {
        // im Sturz abgefangen: das zählt doppelt – und steht kurz im Bild
        this.score += Math.round(d.score * mul * this.greed);
        this.bat.shotDown++;
        if (this.popupT < 0.5 || this.popup === 'ABGEFANGEN!') {
          this.popup = 'ABGEFANGEN!';
          this.popupCol = WINE;
          this.popupT = 1.1;
        }
      }
      this.killMarker = 1;
      // Multikill: alles, was kurz nacheinander fällt, zählt zusammen (Irrlichter nur halb)
      if (this.multiT <= 0) {
        this.multiT = MULTI_WINDOW;
        this.multiN = 0;
        this.multiLv = mul;
      }
      this.multiN += d.minor ? 0.5 : 1;
      this.multiLv = Math.max(this.multiLv, mul);
      // Blutdurst: ein Kill heilt – aber nicht öfter als einmal (zweite Stufe: zweimal) je Sekunde
      if (this.perks.vamp && this.vampCool <= 0 && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + 1);
        this.vampCool = ((1 + VAMP_COOL_WAVE * this.wave) * this.drought) / this.perks.vamp;
        this.healFlash = 1;
      }
      // Kills durch die Entladung heizen nur halb so stark auf – sie soll etwas kosten
      this.addHeat((this.discharge.killMul ? d.heat * 0.5 : d.heat) * (elite ? 2 : 1) * (this.mutator === 'hunt' ? 2 : 1));
      // wer tötet, behält seinen Kern
      if (this.core && this.coreRefill) {
        // (Wichte und Blutschwingen kommen zu fünft und sind billig: jede lädt nur ein Viertel nach)
        this.coreT = Math.min(this.coreMax, this.coreT + CORE_REFILL * (big ? 4 : e.type === 'imp' || e.type === 'bat' ? 0.25 : d.minor ? 0.5 : 1));
        this.coreFlash = 1;
      }
      // Seelen füllen die Schale am Altar (Gezeichnete doppelt)
      this.souls += SOUL_OF[e.type] * (elite ? 2 : 1);
      this.checkBoon();
      // Beute: Herzen häufiger, wenn es eng wird – wie oft überhaupt, hängt an Stufe und Grabräuber
      const loot = this.loot;
      const left = this.hp / this.diff.hp;
      const need = (left < 0.4 ? 0.17 : left < 0.7 ? 0.08 : 0.035) * loot;
      const heartCool = ((HEART_COOL + this.wave * HEART_COOL_WAVE) * this.drought) / loot;
      if (lord) {
        // seine Beute fällt erst, wenn er zerborsten ist (siehe lord.dying)
      } else if (big) {
        this.drop('core', e.x, e.z, this.nextCore());
        if (this.heartCool <= 0) {
          this.drop('heart', e.x + 0.5, e.z + 0.3);
          this.heartCool = heartCool;
        }
        if (this.powerCool <= 0 && Math.random() < 0.4 * loot) {
          this.drop(this.nextPower(), e.x - 0.5, e.z + 0.3);
          this.powerCool = POWER_COOL;
        }
      } else if (flayer) {
        // an seinem Gürtel hängt, was er anderen genommen hat
        if (this.heartCool <= 0) {
          this.drop('heart', e.x, e.z);
          this.heartCool = heartCool;
        }
      } else if (thief) {
        // sein Sack: ein Kern, ein Herz – und oft eine Kraftgabe
        this.drop('core', e.x, e.z, this.nextCore());
        this.drop('heart', e.x + 0.45, e.z + 0.25);
        this.heartCool = heartCool;
        if (Math.random() < 0.6) {
          this.drop(this.nextPower(), e.x - 0.45, e.z + 0.25);
          this.powerCool = POWER_COOL;
        }
      } else if (this.heartCool <= 0 && Math.random() < (d.minor ? (e.type === 'bat' ? need * BAT_HEART : 0) : elite ? Math.max(need, 0.4) : need)) {
        // (vom Kleinvieh trägt nur die Blutschwinge etwas: sie hat sich vollgesogen)
        this.drop('heart', e.x, e.z);
        this.heartCool = heartCool;
      } else if (!d.minor && this.powerCool <= 0 && Math.random() < POWER_CHANCE * loot) {
        this.drop(this.nextPower(), e.x, e.z);
        this.powerCool = POWER_COOL;
      }
      // Lebenslicht: selten – und nur, solange noch Platz für eine Kerze ist
      if (!lord && !d.minor && this.lifeStock > 0 && this.lives < this.livesMax && this.lifeCool <= 0 && Math.random() < (big ? LIFE_CHANCE_BIG : LIFE_CHANCE) * loot) {
        this.drop('life', e.x + 0.3, e.z - 0.4);
        this.lifeCool = LIFE_COOL;
        this.lifeStock--;
      }
      // Kernregen: die Brut trägt Kerne in sich
      if (this.mutator === 'cores' && !big && !d.minor && !thief && this.coreRain <= 0 && Math.random() < CORE_RAIN) {
        this.drop('core', e.x, e.z, this.nextCore());
        this.coreRain = CORE_RAIN_COOL;
      }
    }
    // zuletzt, damit ihre Einblendungen stehen bleiben
    if (e.type === 'ringer') this.ringer.falls(e, tolling);
    if (e.pack) this.squads.scatter(e, byPlayer);
  }

  /** Ein Gezeichneter fällt: sein Mal entlädt sich. */
  private markFalls(e: Enemy, mark: Mark, big: boolean): void {
    const A = this.arena;
    const col = MARKS[mark].col;
    this.parts.burst(e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, 24, col, 5, 0.8, 0.06, 2);
    this.rings.push({ x: e.x, z: e.z, radius: 2.2, col, t: 0, life: 0.35, glow: 0.7 });
    if (mark === 'brood') {
      // die Brut schlüpft: Irrlichter, die sofort ausschwärmen
      const n = this.director.fit('skull', big ? 6 : 3);
      for (let i = 0; i < n; i++) {
        const a = e.seed + (i / n) * 6.283;
        const x = e.x + Math.cos(a) * 0.45,
          z = e.z + Math.sin(a) * 0.45;
        const s = A.isSolid(x, z) ? this.brood.spawn('skull', e.x, e.z) : this.brood.spawn('skull', x, z);
        s.spawnT = 0.4;
        s.kx = Math.cos(a) * 4;
        s.kz = Math.sin(a) * 4;
      }
    } else if (mark === 'hex') {
      // der Fluch bricht nach allen Seiten aus
      const n = big ? 12 : 8;
      for (let i = 0; i < n; i++) this.lord.curse(e, e.seed + (i / n) * 6.283, 4.2, 7);
      this.sfx.spit();
    }
  }

  /** Das Fenster eines Multikills ist zu: ab drei Kills gibt es einen Namen und Bonuspunkte. */
  private endMulti(): void {
    const n = Math.floor(this.multiN);
    this.multiN = 0;
    this.multiT = 0;
    if (n < 3) return;
    const name = MULTI_NAMES.find((m) => n >= m[0])![1];
    // der Bonus wächst mit jedem weiteren Kill schneller – gedeckelt, damit eine Entladung kein Spiel entscheidet
    const k = Math.min(n, 12);
    const bonus = Math.round(10 * k * (k - 2) * this.multiLv * this.greed);
    this.score += bonus;
    this.bestMulti = Math.max(this.bestMulti, n);
    this.multi = name + ' x' + n + '  +' + bonus;
    this.multiCol = n >= 7 ? [1, 0.3, 0.9] : n >= 5 ? [1, 0.45, 0.3] : [1, 0.85, 0.4];
    this.multiT2 = 1.8;
    this.sfx.multi(n >= 10 ? 3 : n >= 7 ? 2 : n >= 5 ? 1 : 0);
  }

  // ---------------------------------------------------------------- Segen

  /** Stellt bis zu drei Segen zur Wahl, die noch nicht ausgereizt sind. */
  /** Turmsturm: im Aufzug nach oben gibt es eine Verstärkung zur Wahl. */
  liftChoice(): void {
    this.offer('lift');
  }

  private offer(why: 'lord' | 'altar' | 'pact' | 'lift'): void {
    if (this.dead) return;
    this.choiceWhy = why;
    const pool = PERK_IDS.filter((id) => this.perks[id] < PERKS[id].max);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    this.choice = pool.length > 0 ? pool.slice(0, 3) : null;
  }

  /** Nimmt einen Segen an (aus der Auswahl – oder zum Testen direkt). */
  takePerk(id: PerkId): void {
    this.choice = null;
    if (this.perks[id] >= PERKS[id].max) return;
    this.perks[id]++;
    if (!this.perkList.includes(id)) this.perkList.push(id);
    if (id === 'heart') {
      this.maxHp += 30;
      this.hp = this.maxHp;
    } else if (id === 'greed') {
      this.maxHp = Math.max(40, this.maxHp - 20);
      this.hp = Math.min(this.hp, this.maxHp);
    } else if (id === 'ward') {
      this.wards = Math.max(this.wards, this.perks.ward);
    }
    const p = PERKS[id];
    this.popup = p.name + '!';
    this.popupCol = p.col;
    this.popupT = 1.8;
    this.screenFlash = Math.max(this.screenFlash, 0.16);
    this.parts.burst(this.x, this.y + 0.5, this.z, 30, p.col, 4, 0.8, 0.05, 2.5);
    this.flashes.push({ x: this.x, y: this.y + 0.8, z: this.z, radius: 8, col: p.col, t: 0, life: 0.5, ball: 0 });
    // die Wahl soll nicht mit einem Treffer enden
    this.iframes = Math.max(this.iframes, 1);
    this.sfx.perk();
  }

  addHeat(v: number): void {
    this.heat = Math.min(1, this.heat + v);
    this.sinceKill = 0;
    const lv = levelOf(this.heat);
    if (lv > this.level) {
      this.level = lv;
      this.bestLevel = Math.max(this.bestLevel, lv);
      if (lv >= DISCHARGE_LEVEL && !this.discharge.tipShown) {
        this.discharge.tipShown = true;
        this.discharge.tipT = 5;
      }
      if (this.discharge.quiet) return;
      this.popup = LEVEL_NAMES[lv];
      this.popupCol = LEVEL_COLORS[lv];
      this.popupT = 1.5;
      this.screenFlash = Math.max(this.screenFlash, 0.1);
      this.sfx.levelUp(lv);
    }
  }

  // ---------------------------------------------------------------- Beute

  /** Legt ein Pickup auf den Boden. */
  drop(kind: PickupKind, x: number, z: number, core: CoreKind = 'split'): void {
    if (kind === 'heart' && this.pact.load.dearth) return;
    this.pickups.push({ x, y: this.arena.groundAt(x, z) + 0.28, z, kind, core, t: 0, ttl: 16, orbit: false, homing: false });
  }

  /**
   * Reihum, damit man alle Kerne zu sehen bekommt – nie zweimal derselbe hintereinander. Was erst
   * mit einer späteren Welle dazukommt (`from`), mischt sich dann in den laufenden Beutel.
   */
  nextCore(): CoreKind {
    if (this.onlyCore) return this.onlyCore;
    for (const k of CORE_KINDS) {
      if (this.coreKnown.has(k) || CORES[k].from > Math.max(2, this.wave)) continue;
      this.coreKnown.add(k);
      this.coreBag.splice(Math.floor(Math.random() * (this.coreBag.length + 1)), 0, k);
    }
    if (this.coreBag.length === 0) {
      const bag = [...this.coreKnown];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag[bag.length - 1] === this.lastCore) bag.reverse();
      this.coreBag = bag;
    }
    this.lastCore = this.coreBag.pop()!;
    return this.lastCore;
  }

  /** Kraftgaben reihum, damit man alle zu sehen bekommt; ein Siegel nur, solange noch eins Platz hat. */
  private nextPower(): PickupKind {
    for (let tries = 0; tries < 4; tries++) {
      if (this.powerBag.length === 0) {
        const bag = POWER_KINDS.slice();
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        this.powerBag = bag;
      }
      const kind = this.powerBag.pop()!;
      if (kind !== 'ward' || this.wards < WARD_MAX) return kind;
    }
    return 'over';
  }

  /**
   * Ist die Seelenschale voll, erscheint über dem Altar ein Segen. Der nächste erst, wenn dieser
   * geholt ist – die Seelen dafür sammeln sich derweil weiter.
   */
  private checkBoon(): void {
    // (im Turm gibt es keine Seelenschale: die Verstärkung wählt man im Aufzug)
    if (this.tower.on) return;
    if (this.souls < this.soulGoal || this.dead || this.boonWaiting || !this.perkLeft) return;
    this.souls -= this.soulGoal;
    this.boonsDue++;
    this.soulGoal = soulCost(this.boonsDue, this.diff);
    const al = this.altar;
    const ay = this.arena.baseAt(al.x, al.z);
    this.pickups.push({ x: al.x, y: ay + ALTAR_Y + 0.3, z: al.z, kind: 'boon', core: 'split', t: 0, ttl: 1e9, orbit: true, homing: false });
    this.popup = 'SEGEN AM ALTAR!';
    this.popupCol = SOUL;
    this.popupT = 2.4;
    this.flashes.push({ x: al.x, y: ay + 1.4, z: al.z, radius: 9, col: SOUL, t: 0, life: 0.7, ball: 0.8 });
    this.parts.burst(al.x, ay + 1.4, al.z, 30, SOUL, 3.5, 0.9, 0.05, 2.5);
    this.sfx.boon();
  }

  /** Mitte des Altars – im Turm das Depot, an dem gerade die Kerne liegen */
  get altar(): { x: number; z: number } {
    return this.tower.depot ?? this.arena.def.altar;
  }

  /** Wartet über dem Altar noch ein Kern? */
  get coreWaiting(): boolean {
    return this.pickups.some((p) => p.orbit && p.kind === 'core');
  }

  /** Mit jeder geschafften Welle und jedem Schub erscheint ein Kern über dem Altar; ein liegengebliebener wird ersetzt. */
  altarCore(): { name: string; col: RGB } {
    // der alte Kern lädt ab jetzt nicht mehr nach und läuft aus – der neue wartet
    this.coreRefill = false;
    const al = this.altar;
    this.pickups = this.pickups.filter((p) => !(p.orbit && p.kind === 'core'));
    const kind = this.nextCore();
    const c = CORES[kind];
    const ay = this.arena.baseAt(al.x, al.z);
    this.pickups.push({ x: al.x, y: ay + ALTAR_Y, z: al.z, kind: 'core', core: kind, t: 0, ttl: 1e9, orbit: true, homing: false });
    this.flashes.push({ x: al.x, y: ay + 1.1, z: al.z, radius: 9, col: c.col, t: 0, life: 0.7, ball: 0.8 });
    this.parts.burst(al.x, ay + 1.1, al.z, 26, c.col, 3.5, 0.8, 0.05, 2.5);
    this.sfx.coreSpawn();
    return c;
  }

  /** Die Welle ist geschafft: vom Altar kommen Herzen geflogen, je nachdem, wie viel Leben fehlt – und mit `power` eine Kraftgabe. */
  waveReward(power: boolean, most = HEARTS_MAX): void {
    const al = this.altar;
    const y = this.arena.baseAt(al.x, al.z) + 1;
    const bring = (kind: PickupKind, dx: number): void => {
      this.pickups.push({ x: al.x + dx, y, z: al.z, kind, core: 'split', t: 0, ttl: 12, orbit: false, homing: true });
    };
    const hearts = Math.min(Math.ceil(most * this.diff.loot), Math.ceil((this.maxHp - this.hp) / HEART_PER));
    for (let i = 0; i < hearts; i++) bring('heart', -0.4 - 0.35 * i);
    if (power) bring(this.nextPower(), 0.4);
  }

  /** Ein Pakt ist erfüllt: der Lohn kommt – ein Segen, sobald keine andere Wahl ansteht, alles übrige sofort. */
  payWage(wage: WageId): void {
    const al = this.altar;
    if (wage === 'boon') this.owed++;
    else if (wage === 'life') this.hp = this.maxHp;
    else if (wage === 'souls') {
      this.souls += this.soulGoal * WAGE_SOULS;
      this.checkBoon();
    } else for (const dx of [-0.5, 0.5]) this.pickups.push({ x: al.x + dx, y: this.arena.baseAt(al.x, al.z) + 1.4, z: al.z, kind: this.nextPower(), core: 'split', t: 0, ttl: 12, orbit: false, homing: true });
  }

  /** Was in der Arena tobt, legt sich: der Fürst ist gefallen, die Welle geschafft. Male am Boden verlöschen. */
  settleArena(): void {
    this.flood.end();
    this.storm.end();
    this.snow.end();
    this.hell.end();
    this.lab.end();
    this.mist.end();
  }

  /** Zum Testen: lädt diesen Kern sofort – und lässt fortan nur noch ihn vorkommen. */
  giveCore(kind: CoreKind): void {
    this.onlyCore = kind;
    this.loadCore(kind, this.x, this.z);
  }

  private loadCore(kind: CoreKind, x: number, z: number): void {
    const c = CORES[kind];
    this.core = kind;
    this.coreT = this.coreMax;
    this.coreRefill = true;
    this.corePicks++;
    this.coreLog[kind] = (this.coreLog[kind] ?? 0) + 1;
    if (!this.coreTold.has(kind)) {
      // die ersten paar Male steht dabei, was dieser Kern aus der Waffe macht
      this.coreTold.add(kind);
      const bit = CORE_KINDS.indexOf(kind) * 2;
      if (((LORE.cores >> bit) & 3) < CORE_HINTS) {
        LORE.cores += 1 << bit;
        this.introQueue.push({ title: c.name + '-KERN', tip: c.desc, col: c.col, time: INTRO_TIME });
      }
    }
    this.popup = c.name + '!';
    this.popupCol = c.col;
    this.popupT = 1.6;
    this.screenFlash = Math.max(this.screenFlash, 0.14);
    this.parts.burst(x, this.y + 0.5, z, 18, c.col, 3, 0.6, 0.05, 2);
    this.flashes.push({ x, y: this.y + 0.6, z, radius: 6, col: c.col, t: 0, life: 0.35, ball: 0 });
    this.sfx.corePickup();
  }

  /** Merkt vor, dass es bei (x, y, z) gespritzt hat (siehe `spatter`). Ohne Helm verfällt das ungenutzt. */
  spurt(x: number, y: number, z: number, amt: number, col: RGB, own = false, fine = false): void {
    if (this.spatter.length < 24) this.spatter.push({ x, y, z, amt, col, own, fine });
  }

  addDecal(x: number, z: number, size: number, col: RGB): void {
    // in der Glut bleibt kein Fleck liegen
    if (this.arena.isSolid(x, z) || this.arena.inLava(x, z)) return;
    // ... im Wasser auch nicht, und über Stufen und Kanten hinge er in der Luft
    const y = this.arena.levelAt(x, z, size * 0.4);
    if (Number.isNaN(y)) return;
    if (this.decals.length >= 150) this.decals.shift();
    this.decals.push({ x, y, z, size, rot: Math.random() * 6.283, spr: Math.floor(Math.random() * 3), col, t: 0 });
  }

  /** Ein Stoß: er wirft den Spieler mit diesem Tempo in Richtung (dx, dz) zurück; im Sprung geht er ins Leere. */
  shove(dx: number, dz: number, v: number): void {
    if (this.dead || this.dashT > 0) return;
    this.pvx += dx * v;
    this.pvz += dz * v;
  }

  hurt(dmg: number, fromX: number, fromZ: number, by = 'sonst'): void {
    if (this.dead || this.iframes > 0) return;
    this.dmgDirs.push({ a: Math.atan2(fromZ - this.z, fromX - this.x), t: 1 });
    if (this.wards > 0) {
      // Schutzsiegel: fängt den Treffer ab und zerspringt
      this.wards--;
      this.wardFlash = 1;
      this.iframes = 0.6;
      this.shake = Math.min(2.5, this.shake + 0.5);
      this.rings.push({ x: this.x, z: this.z, radius: 1.6, col: PERKS.ward.col, t: 0, life: 0.3, glow: 0.8 });
      this.parts.burst(this.x + Math.cos(this.yaw) * 0.6, this.y + EYE - 0.1, this.z + Math.sin(this.yaw) * 0.6, 16, PERKS.ward.col, 3, 0.5, 0.045, 1.5);
      this.sfx.block();
      return;
    }
    dmg *= this.wrathDmg * this.toll;
    this.hp -= dmg;
    this.hurtLog[by] = (this.hurtLog[by] ?? 0) + dmg;
    this.iframes = 0.35;
    this.hurtFlash = Math.min(1, 0.55 + dmg / 40);
    this.shake = Math.min(2.5, this.shake + 0.8 + dmg / 20);
    this.spurt(fromX, this.y + EYE, fromZ, dmg / 16, BLOOD, true);
    this.sfx.hurt();
    if (this.hp <= 0) this.die();
    if (!this.dead && this.perks.thorn && this.thornCool <= 0) {
      // Vergeltung: jeder Treffer schlägt als kleine Druckwelle zurück
      this.thornCool = THORN_COOL;
      const n = this.perks.thorn;
      this.discharge.shock(2.4 + 0.6 * n, 1 + 2 * n, 9, PERKS.thorn.col, 30);
    }
  }

  /** Die Glut verbrennt den Spieler. Kein Treffer von außen: keine Unverwundbarkeit, kein Richtungspfeil. */
  private scorch(): void {
    if (this.dead) return;
    this.hp -= LAVA_DMG * this.toll;
    this.scorches++;
    this.hell.addSear(LAVA_SEAR);
    this.hurtFlash = Math.max(this.hurtFlash, 0.5);
    this.shake = Math.min(2.5, this.shake + 0.45);
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * 6.283;
      this.parts.spawn(
        this.x + Math.cos(a) * 0.3,
        this.arena.surfaceAt(this.x, this.z) + 0.05,
        this.z + Math.sin(a) * 0.3,
        Math.cos(a) * rand(0.3, 1.4),
        rand(1.5, 3.2),
        Math.sin(a) * rand(0.3, 1.4),
        rand(0.3, 0.6),
        0.05,
        EMBER_COLS[i % 3],
        4,
        1,
      );
    }
    this.sfx.sizzle(true);
    if (this.hp <= 0) this.die();
  }

  die(): void {
    if (this.perks.phoenix && !this.phoenixUsed) {
      // Phönix: einmal aus der Asche – mit einer Schockwelle, die Luft verschafft
      this.phoenixUsed = true;
      this.rise(PERKS.phoenix.col, 'PHÖNIX!');
      this.sfx.phoenix();
      return;
    }
    if (this.lives > 0) {
      // Lebenslicht: statt des Lebens erlischt eine Kerze
      this.lives--;
      this.lifeLost = 1;
      this.rise(CANDLE, 'EIN LICHT ERLISCHT');
      this.sfx.rekindle();
      return;
    }
    this.hp = 0;
    this.dead = true;
    this.deadT = 0;
    this.pact.offer = null;
    this.owed = 0;
    this.choice = null;
    this.choiceT = 0;
    this.sfx.death();
  }

  /** Dem Tod entkommen (Phönix, Lebenslicht): halbes Leben und eine Schockwelle, die Luft verschafft. */
  private rise(col: RGB, text: string): void {
    this.revives++;
    this.hp = Math.ceil(this.maxHp * 0.5);
    this.iframes = 2.2;
    this.discharge.shock(6.5, 10, 14, col, 90);
    this.popup = text;
    this.popupCol = col;
    this.popupT = 2.2;
    this.screenFlash = 0.3;
    this.hurtFlash = 0;
    this.shake = 2.2;
    // was gerade an einem zehrt, lässt kurz los
    this.lavaT = -1;
    this.flood.soakT = -1;
    this.hell.blazeT = -1;
    this.hell.sear = 0;
    this.hell.ablaze = false;
  }

  // ---------------------------------------------------------------- Monster

  /** Eine Art der neuen Brut taucht zum ersten Mal in dieser Partie auf: kurz vorstellen. */
  meet(type: EType): void {
    if (!INTROS[type] || this.introMet.has(type)) return;
    this.introMet.add(type);
    const late = DREAD_ORDER.indexOf(type);
    const word = late >= 0 ? 'dread' : 'seen';
    const bit = (late >= 0 ? late : INTRO_ORDER.indexOf(type)) * 2;
    if (((LORE[word] >>> bit) & 3) >= INTRO_TIMES) return;
    LORE[word] += 2 ** bit;
    const [name, tip, col] = INTROS[type]!;
    this.introQueue.push({ title: 'NEU: ' + name, tip, col, time: INTRO_TIME });
  }

  /**
   * Etwas vom Zusammenspiel der Brut ist eben zum ersten Mal in dieser Partie geschehen. true, wenn
   * der Hinweis dazu noch fällig ist (die ersten paar Male) – dann steht er in der Hinweiszeile,
   * es sei denn, der Aufrufer bringt mit `quiet` seine eigene Zeile mit.
   */
  learn(key: Lesson, quiet = false): boolean {
    if (this.learned.has(key)) return false;
    this.learned.add(key);
    // zwei Bit je Hinweis, sechzehn Hinweise je Zahl: die ersten stehen in `seen`, die übrigen in `more`
    const n = INTRO_ORDER.length + LESSON_ORDER.indexOf(key);
    const word = n < 16 ? 'seen' : 'more';
    const bit = (n % 16) * 2;
    if (((LORE[word] >>> bit) & 3) >= INTRO_TIMES) return false;
    LORE[word] += 2 ** bit;
    const [title, tip, col] = LESSONS[key];
    if (!quiet) this.introQueue.push({ title, tip, col, time: INTRO_TIME });
    return true;
  }

  /** Lautstärke je nach Entfernung zum Spieler */
  volAt(x: number, z: number): number {
    return clamp(1.2 - Math.hypot(x - this.x, z - this.z) / 13, 0.15, 1);
  }

  private updatePickups(dt: number): void {
    const al = this.altar;
    const alY = this.arena.baseAt(al.x, al.z);
    for (const p of this.pickups) {
      p.t += dt;
      if (p.orbit) {
        // kreist um den Kristall, bis der Spieler an den Altar tritt – der Segen gegenüber dem Kern, etwas höher
        const boon = p.kind === 'boon';
        const a = p.t * 1.5 + (boon ? Math.PI : 0);
        p.x = al.x + Math.cos(a) * 0.72;
        p.z = al.z + Math.sin(a) * 0.72;
        p.y = alY + ALTAR_Y + (boon ? 0.3 : 0) + Math.sin(p.t * 2.3) * 0.05;
        if (!this.dead && Math.hypot(this.x - al.x, this.z - al.z) < ALTAR_REACH) {
          p.orbit = false;
          p.homing = true;
          p.ttl = 8;
        }
        continue;
      }
      // in der Pause zwischen zwei Wellen verfällt nichts: Zeit, alles einzusammeln
      if (!this.director.resting) p.ttl -= dt;
      if (this.dead) continue;
      const dx = this.x - p.x,
        dz = this.z - p.z;
      const d = Math.hypot(dx, dz);
      // Seelensog: Beute kommt aus der Ferne angeflogen
      const homing = p.homing || (this.perks.magnet > 0 && d < 11);
      if ((homing || d < 2.4) && d > 0.01) {
        // Magnet
        const pull = Math.min(d, (homing ? 9 : 9 - d * 2) * dt);
        p.x += (dx / d) * pull;
        p.z += (dz / d) * pull;
      }
      // schwebt knapp über dem Boden – was dem Spieler zufliegt, kommt auf seine Höhe
      p.y = damp(p.y, (homing && d < 3 ? this.y : this.arena.groundAt(p.x, p.z)) + 0.28, 6, dt);
      if (d < 0.6) {
        p.ttl = 0;
        if (p.kind === 'heart') {
          this.hp = Math.min(this.maxHp, this.hp + (this.perks.magnet ? 30 : 20));
          this.parts.burst(p.x, this.y + 0.5, p.z, 10, [1, 0.3, 0.45], 2, 0.5, 0.05, 2);
          this.sfx.pickup(false);
        } else if (p.kind === 'core') {
          this.loadCore(p.core, p.x, p.z);
        } else if (p.kind === 'arm') {
          this.arms.take(p.arm ?? 'shotgun', p.x, p.z);
        } else if (p.kind === 'boon') {
          // der Segen vom Altar: jetzt wird gewählt
          this.boons++;
          this.parts.burst(p.x, this.y + 0.6, p.z, 24, SOUL, 3.5, 0.7, 0.05, 2);
          this.offer('altar');
        } else if (p.kind === 'ward') {
          // Schutzsiegel: fängt den nächsten Treffer ab
          this.powerPicks++;
          this.wards = Math.min(WARD_MAX, this.wards + 1);
          this.gain('SCHUTZSIEGEL!', PERKS.ward.col, p.x, p.z);
          this.sfx.seal();
        } else if (p.kind === 'frost') {
          // Raureif: die Brut erstarrt
          this.powerPicks++;
          this.frost = FROST_TIME;
          this.gain('RAUREIF!', FROST, p.x, p.z);
          this.rings.push({ x: this.x, z: this.z, radius: 9, col: FROST, t: 0, life: 0.6, glow: 1 });
          this.sfx.frost();
        } else if (p.kind === 'life') {
          // Lebenslicht: eine Kerze mehr – ist kein Platz mehr, heilt sie ganz
          this.lifePicks++;
          if (this.lives < this.livesMax) {
            this.lives++;
            this.lifeFlash = 1;
            this.gain('LEBENSLICHT!', CANDLE, p.x, p.z);
          } else {
            this.hp = this.maxHp;
            this.gain('VOLL GEHEILT!', CANDLE, p.x, p.z);
          }
          this.sfx.candle();
        } else {
          this.powerPicks++;
          this.overdrive = 8;
          this.heat = 1;
          this.sinceKill = 0;
          if (this.level < 6) {
            this.level = 6;
            this.bestLevel = 6;
          }
          if (!this.discharge.tipShown) {
            this.discharge.tipShown = true;
            this.discharge.tipT = 5;
          }
          this.popup = 'OVERDRIVE!';
          this.popupCol = [1, 0.9, 0.3];
          this.popupT = 1.8;
          this.screenFlash = 0.25;
          this.parts.burst(p.x, this.y + 0.5, p.z, 16, [1, 0.9, 0.3], 3, 0.6, 0.05, 2);
          this.sfx.pickup(true);
        }
      }
    }
    this.pickups = this.pickups.filter((p) => p.ttl > 0);
  }

  /** Eine Kraftgabe ist aufgesammelt: Einblendung, Blitz, Funken in ihrer Farbe. */
  private gain(text: string, col: RGB, x: number, z: number): void {
    this.popup = text;
    this.popupCol = col;
    this.popupT = 1.8;
    this.screenFlash = Math.max(this.screenFlash, 0.16);
    this.parts.burst(x, this.y + 0.5, z, 18, col, 3, 0.6, 0.05, 2);
    this.flashes.push({ x, y: this.y + 0.6, z, radius: 6, col, t: 0, life: 0.35, ball: 0 });
  }

  /** Funken, die aus der Glut aufsteigen – nur in Sichtweite des Spielers. */
  private updateEmbers(dt: number): void {
    // (in der Hölle liegt die Glut weit verstreut: dort wird öfter gewürfelt, damit es in der Nähe genauso sprüht)
    this.emberT += dt * (this.arena.hasEmbers ? 190 : 34);
    while (this.emberT >= 1) {
      this.emberT -= 1;
      const p = this.arena.randomLava();
      if (!p || Math.hypot(p.x - this.x, p.z - this.z) > 15) continue;
      this.parts.spawn(
        p.x + rand(-0.5, 0.5),
        this.arena.surfaceAt(p.x, p.z) + 0.03,
        p.z + rand(-0.5, 0.5),
        rand(-0.15, 0.15),
        rand(0.35, 1.1),
        rand(-0.15, 0.15),
        rand(0.9, 2.4),
        rand(0.025, 0.045),
        EMBER_COLS[Math.floor(Math.random() * 3)],
        -0.25,
        1,
      );
    }
  }

  private updateBlasts(dt: number): void {
    for (const b of this.blasts) {
      b.delay -= dt;
      if (b.delay > 0) continue;
      const R = 2.8;
      for (const e of this.enemies) {
        if (e.state === S_DYING) continue;
        const dx = e.x - b.x,
          dz = e.z - b.z;
        const d = Math.hypot(dx, dz);
        if (d > R + e.def.radius) continue;
        const n = d || 1;
        if (e.type !== 'lord') {
          e.kx += (dx / n) * 5;
          e.kz += (dz / n) * 5;
        }
        this.damage(e, d < R * 0.55 ? 8 : 4, 0, 0, e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, b.byPlayer, true);
      }
      // platzt ein Blähbauch neben einem Versuchstank, birst der mit
      if (this.lab.tanks.length) this.lab.burstTanks(b.x, b.z, R * 0.8);
      if (this.shots.list.length) this.gun.quell(b.x, b.z, R);
      const dp = Math.hypot(this.x - b.x, this.z - b.z);
      if (dp < R) this.hurt(8 + 24 * (1 - dp / R), b.x, b.z, 'knall');
      this.parts.burst(b.x, b.y + 0.6, b.z, 46, [1, 0.6, 0.15], 7, 0.8, 0.08, 3);
      this.parts.burst(b.x, b.y + 0.6, b.z, 20, [1, 0.95, 0.6], 4, 0.5, 0.06, 3);
      this.flashes.push({ x: b.x, y: b.y + 0.8, z: b.z, radius: 10, col: [1, 0.6, 0.2], t: 0, life: 0.4, ball: 1.7 });
      this.addDecal(b.x, b.z, 2.2, [0.25, 0.1, 0.05]);
      this.shake = Math.min(2.5, this.shake + 1.6 / (1 + dp * 0.25));
      this.screenFlash = Math.max(this.screenFlash, 0.18 / (1 + dp * 0.3));
      this.sfx.explode();
    }
    this.blasts = this.blasts.filter((b) => b.delay > 0);
  }

  // ================================================================ Zeichnen

  camera(): Camera {
    const bob = Math.sin(this.bobT) * 0.024 * this.bobAmp;
    // der Sprung ist ein flacher Satz
    const hop = this.dashT > 0 ? Math.sin((1 - this.dashT / DASH_TIME) * Math.PI) * 0.1 : 0;
    let y = this.eyeY + EYE + bob + hop - this.wade * WADE_DIP - this.dip,
      roll = this.roll;
    if (this.dead) {
      const k = Math.min(1, this.deadT * 1.6);
      const e = 1 - (1 - k) * (1 - k);
      y = lerp(y, this.eyeY + 0.16, e);
      roll = lerp(roll, 0.42, e);
    }
    return { x: this.x, y, z: this.z, yaw: this.yaw, roll };
  }

  /** Farbstimmung der Arena – unter dem Blutmond ins Rote verschoben, in der Finsternis fast schwarz. */
  theme(): Theme {
    return themeOf(this);
  }

  /**
   * Ein Bild der Welt: erst die Lichter, dann alles, was zu sehen ist. Die Reihenfolge zählt: Lichter und
   * Stapel des Renderers sind begrenzt, und wer zu spät kommt, fehlt im Bild.
   */
  draw(r: Renderer, cam: Camera, time: number, th: Theme = this.theme()): void {
    const A = this.arena;
    const L = r.lights;
    if (A.hasShade) {
      // dunkle Gassen, heller Markt: die Sprites bekommen dasselbe Himmelslicht wie die Mauern
      for (let i = 0; i < 3; i++) {
        L.ambient[i] = th.ambient[i];
        L.sky[i] = th.moonCol[i] * 0.5;
      }
      L.skyAt = this.skyAt;
    } else {
      L.ambient[0] = th.ambient[0] + th.moonCol[0] * 0.5;
      L.ambient[1] = th.ambient[1] + th.moonCol[1] * 0.5;
      L.ambient[2] = th.ambient[2] + th.moonCol[2] * 0.5;
      L.skyAt = null;
    }
    L.bakeAt = A.bake ? this.bakeLight : null;
    L.glowAt = A.hasGlow ? this.glowAt : null;
    L.glowCol = th.glow;
    L.glow2At = A.hasGlow2 ? this.glow2At : null;
    L.glow2Col = th.glow2 ?? BLACK;
    const rx = -Math.sin(cam.yaw),
      rz = Math.cos(cam.yaw);

    // ---- Lichter (wichtigste zuerst, falls das Limit greift)
    if (A.hasDark || this.tower.on) this.torch.light(r, cam, time);
    this.gun.lights(L);
    ringLights(this, L);
    // schwache Laterne am Spieler, damit die Nähe lesbar bleibt – in der Finsternis das einzige stete Licht
    const dk = this.dark;
    const lamp = 1 + 2.2 * dk;
    L.add(cam.x, cam.y + 0.3, cam.z, 5 + 3 * dk, 0.22 * lamp, 0.2 * lamp, 0.3 * lamp);
    flashLights(this, L);
    this.lord.lights(L, time);
    if (A.hasEmbers) this.hell.lights(r, cam, time);
    if (this.lab.lasers.length || this.lab.tanks.length) this.lab.lights(r, cam, time);
    this.storm.lights(L);
    this.toad.lights(L, time);
    this.vortices.lights(L, time);
    broodLights(this, L, time);
    // wartet ein Kern am Altar, nimmt der Kristall dessen Farbe an – sonst die eines wartenden Segens
    const { altar, boon } = altarLoot(this);
    const reach = this.lamps.reach(cam);
    this.lamps.lights(L, cam, time, dk, reach, altar, boon);
    if (A.hasScene) this.scene.lights(r, cam, time);
    if (this.foyer.on) this.foyer.lights(r, cam, time);
    if (A.sealed) this.seals.lights(L, cam, time, dk, reach);
    if (!A.sealed) this.gates.lights(L, time, dk);
    if (this.tower.on) this.tower.lights(L, time);
    this.shots.lights(L);
    lootLights(this, L);
    this.blades.lights(L);
    this.wisps.lights(L);
    this.missiles.lights(L);

    // ---- Kulisse und Mechaniken der Arena
    this.lamps.draw(r, cam, time, rx, rz, dk, reach);
    if (A.hasScene) this.scene.draw(r, cam, time, rx, rz);
    if (this.foyer.on) this.foyer.draw(r, cam, time, rx, rz);
    if (this.lab.lasers.length || this.lab.tanks.length) this.lab.draw(r, cam, time, rx, rz);
    if (A.doors.length > 0) this.doors.draw(r, cam, time);
    if (this.tower.on) this.tower.draw(r, time, rx, rz);
    if (A.hasMist) this.mist.draw(r, cam, time, rx, rz);
    if (A.sealed) this.seals.draw(r, time);
    else if (A.gates.length > 0) this.gates.draw(r, time);

    // ---- was am Boden liegt, darauf die Monster
    drawDecals(this, r);
    this.toad.drawPuddles(r, time);
    if (this.gang.bodies.length) drawBodies(r, cam, this.gang.bodies, rx, rz);
    drawBrood(this, r, cam, time, rx, rz);

    // ---- was sie werfen und rufen, und die Beute
    this.flayer.draw(r, cam, rx, rz);
    this.shots.draw(r, cam, time, rx, rz);
    this.toad.drawGlobs(r, time, rx, rz);
    this.lord.draw(r, cam, time);
    drawLoot(this, r, cam, time, rx, rz);

    // ---- was die Kerne in die Welt setzen und die Sonderwaffen verschießen
    this.blades.draw(r, rx, rz);
    this.missiles.draw(r, rx, rz);
    this.wisps.draw(r, rx, rz);
    this.vortices.draw(r, time, rx, rz);
    if (altar) drawAltarBeam(this, r, cam, time, altar);

    // ---- Effekte und Wetter
    this.parts.draw(r.world, rx, rz, cam.x, cam.z);
    drawTracers(this, r, cam);
    if (A.hasStorm) this.storm.draw(r, cam, time, rx, rz);
    if (A.def.rain) this.rain.draw(r, cam, time);
    if (A.hasSnow) this.snow.draw(r, cam, time, rx, rz);
    if (A.hasEmbers) this.hell.draw(r, cam, time, rx, rz);
    drawArcs(this, r, cam, rx, rz);
    drawRings(this, r);
    drawFlashes(this, r, rx, rz);
  }
}
