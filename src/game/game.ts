// Die Spielwelt: Spieler (samt Sprung), die mit dem Rausch wachsende Waffe (MG,
// dann zwei Uzis, dann glühende Läufe) samt Munitionskernen und Entladung,
// Monster, der Fürst des Blutmonds und seine Segen, Geschosse, Pickups, die
// Glut mancher Arenen und der Spawn-Regisseur. Wie hart das alles ausfällt, bestimmt der
// Schwierigkeitsgrad (difficulty.ts).
import { Arena, FLOOD_TOP, LAVA_DEPTH, STEP_UP, type ArenaDef, type Door, type Gate, type PropDef, type Rod } from './arena';
import { DIFFICULTIES, DIFF_DEFAULT, type Difficulty } from './difficulty';
import { Particles } from './particles';
import type { Audio } from '../audio';
import type { Camera, Renderer, RGB, Theme } from '../gfx/renderer';
import { angDiff, clamp, damp, lerp, rand } from '../core/util';
import { uziMuzzle } from '../art/uzi';
import { ARSENAL } from '../art/arsenal';

export const EYE = 0.6;
const PLAYER_R = 0.28;
const SPEED = 5.4;

// ---------------------------------------------------------------- Glut

/** Schaden je Schlag, solange der Spieler in der Glut steht */
const LAVA_DMG = 6;
/** So lange darf man die Glut streifen, bevor sie zum ersten Mal zubeißt ... */
const LAVA_GRACE = 0.15;
/** ... und in diesem Takt danach */
const LAVA_TICK = 0.45;
/** So tief sinkt die Kamera beim Waten */
const WADE_DIP = 0.2;

// ---------------------------------------------------------------- Gelände, Wasser, Flut

/** Wer über eine Kante tritt, fällt */
const GRAVITY = 22;
/** So schnell folgt die Kamera einer Stufe hinauf bzw. hinab (Einheiten je Sekunde) – Treppen laufen sich weich */
const EYE_UP = 4.5,
  EYE_DOWN = 14;
/** Im Sprung nimmt man auch eine halbe Etage: vom Markt auf die Arkaden */
const DASH_STEP = 0.56;
/** Wasser bremst – den Spieler wenig, Läufer deutlich; Flieger gar nicht */
const WATER_SLOW = 0.76,
  WATER_SLOW_MOB = 0.6;
/** Die Flut des Flutfürsten: Vorwarnung, Anstieg, Dauer, Ablauf – und die Pause bis zur nächsten */
const FLOOD_WARN = 3,
  FLOOD_RISE = 0.7,
  FLOOD_HOLD = 4.5,
  FLOOD_FALL = 1.3,
  FLOOD_COOL = 15;
/** Während der Vorwarnung sickert sie schon über das Pflaster */
const FLOOD_SEEP = 0.07;
/** Schaden je Schlag, solange der Spieler in der Flut steht, und der Takt dazu */
const FLOOD_DMG = 5,
  FLOOD_TICK = 0.5,
  FLOOD_SLOW = 0.62;
/** So tief muss man in ihr stehen, damit sie zählt */
const FLOOD_DEEP = 0.14;
const SPRAY: RGB = [0.62, 0.9, 0.95];
const TIDE: RGB = [0.72, 0.36, 1.0];

// ---- Unwetter (Sturmfeste)
/** In diesem Umkreis trifft ein Blitz */
export const BOLT_R = 1.3;
/** Schaden am Spieler bzw. an der Brut */
const BOLT_DMG = 22,
  BOLT_HIT = 4;
/** So lange glimmt das Mal, bevor es einschlägt – einzeln und in der Gewitterfront */
const BOLT_WARN = 1.3,
  BOLT_WARN_FRONT = 0.95;
/** So lange steht der Blitz nach dem Einschlag am Himmel (nur Schau) */
const BOLT_GLOW = 0.32;
/** Ein Blitzableiter fängt, was in diesem Umkreis einschlüge ... */
export const ROD_REACH = 4.2;
/** ... und schleudert die Ladung auf die Brut in diesem Umkreis */
const ROD_ARC = 6,
  ROD_DMG = 5;
/** Schlägt es in eine Lache ein, trifft es alle, die darin stehen – so lange knistert sie nach */
const POOL_DMG = 12,
  POOL_HIT = 4,
  POOL_TIME = 0.6;
/** Gewitterfront: die erste nach so vielen Sekunden, dann in diesem Abstand; Vorwarnung, Dauer, Schonfrist */
const FRONT_FIRST = 50,
  FRONT_EVERY = 42,
  FRONT_WARN = 5,
  FRONT_WARN_LORD = 3.2,
  FRONT_TIME = 9,
  FRONT_COOL = 12;
/** Schwefelgelb der Male und Ableiter, fahles Violett der Blitze */
const VOLT: RGB = [1, 0.88, 0.3];
const BOLT_COL: RGB = [0.72, 0.7, 1.0];
/** Regen: so viele Fäden fallen in einem Kasten dieser halben Breite und Höhe um die Kamera */
const RAIN_N = 420,
  RAIN_R = 10,
  RAIN_H = 9;
const RAIN = new Float32Array(RAIN_N * 4);
for (let i = 0; i < RAIN.length; i++) RAIN[i] = Math.random();
const RAIN_COL: RGB = [0.5, 0.58, 0.86];

// ---------------------------------------------------------------- Sprung

/** Dauer und Weite des Sprungs – weit genug für die Glutrinnen der Krypta, wenn man am Rand abspringt */
const DASH_TIME = 0.17;
const DASH_DIST = 3.3;
/** Pause bis zum nächsten Sprung */
const DASH_COOL = 1.6;
const EMBER_COLS: RGB[] = [
  [1, 0.85, 0.35],
  [1, 0.55, 0.14],
  [1, 0.3, 0.08],
];

// ---------------------------------------------------------------- Monster

export type EType =
  | 'grunt'
  | 'skull'
  | 'spitter'
  | 'bloater'
  | 'brute'
  | 'leaper'
  | 'wraith'
  | 'toad'
  | 'ringer'
  | 'slime'
  | 'slimeM'
  | 'slimeS'
  | 'thief'
  | 'revenant'
  | 'alb'
  | 'basilisk'
  | 'banshee'
  | 'flayer'
  | 'imp'
  | 'pyro'
  | 'bat'
  | 'lord';

interface EnemyDef {
  hp: number;
  speed: number;
  radius: number;
  /** Trefferradius für die MG (etwas großzügig, es gibt kein Hoch/Runter) */
  hitR: number;
  w: number;
  h: number;
  /** Höhe der Sprite-Unterkante über dem Boden */
  fly: number;
  frames: [string, string];
  attack: string;
  animRate: number;
  gore: RGB;
  score: number;
  heat: number;
  cost: number;
  knock: number;
  damage: number;
  reach: number;
  windup: number;
  recover: number;
  /** Kleinvieh (Irrlicht, Gallertling, Wicht, Blutschwinge): zählt im Multikill halb, trägt nie ein Mal und – bis auf die Blutschwinge (BAT_HEART) – nie Beute */
  minor?: boolean;
  /** Gallerte hüpfen: so viele Sätze je Einheit ihrer Animation */
  hop?: number;
}

/** Farben der neuen Brut: Schemen, Galle der Unke, Bronze des Glöckners, Gold des Langfingers */
const WISP: RGB = [0.58, 0.64, 1];
const BILE: RGB = [0.15, 0.95, 0.75];
const BRASS: RGB = [1, 0.66, 0.26];
const GOLD: RGB = [1, 0.86, 0.3];
const JELLY: RGB = [0.3, 0.55, 1];
/** Farben des Grauens: Leichenlicht des Wiedergängers, Nacht des Albs, Blick des Basilisken, Klage, Blut des Schinders */
const GRAVE: RGB = [0.45, 1, 0.6];
const NIGHT: RGB = [0.62, 0.36, 1];
const GAZE: RGB = [1, 0.2, 0.12];
const KEEN: RGB = [0.62, 0.78, 1];
const GORY: RGB = [0.85, 0.1, 0.12];
/** Farben der Wichte: Lehm des Wichts, Lohe des Feuerteufels */
const CLAY: RGB = [0.95, 0.6, 0.3];
const BLAZE: RGB = [1, 0.5, 0.1];
/** Farbe des Schwarms: das geronnene Blut der Blutschwingen */
export const WINE: RGB = [0.95, 0.14, 0.36];

/**
 * Ersthinweise auf die neue Brut: Name, Rat und Farbe. Eingeblendet, wenn eine Art zum ersten Mal
 * in einer Partie auftaucht – und das nur die ersten paar Partien, danach kennt man sich.
 */
const INTROS: Partial<Record<EType, readonly [string, string, RGB]>> = {
  leaper: ['HÄSCHER', 'DUCKT ER SICH: ZUR SEITE!', [1, 0.5, 0.34]],
  slime: ['GALLERT', 'ZERPLATZT IN IMMER KLEINERE', JELLY],
  wraith: ['SCHEMEN', 'GEHT DURCH MAUERN, ZEHRT AM RAUSCH', WISP],
  toad: ['UNKE', 'SPEIT GALLE IM BOGEN - RAUS AUS DEM RING!', BILE],
  ringer: ['GLÖCKNER', 'SEIN GELÄUT MACHT DIE BRUT RASEND', BRASS],
  thief: ['LANGFINGER', 'ERLEG IHN, EHE ER ENTWISCHT', GOLD],
  revenant: ['WIEDERGÄNGER', 'ZERSCHLAG SEIN GEBEIN - SONST STEHT ER WIEDER AUF', GRAVE],
  alb: ['ALB', 'FAST UNSICHTBAR - NUR SEINE AUGEN GLIMMEN IM DUNKEL', NIGHT],
  basilisk: ['BASILISK', 'SEIN BLICK BRENNT - BRICH DIE SICHT ODER SPRING!', GAZE],
  banshee: ['KLAGEWEIB', 'IHR SCHREI FOLGT DIR - SCHIESS IHN AB', KEEN],
  flayer: ['SCHINDER', 'SEIN HAKEN ZIEHT DICH HERAN - SPRING DICH FREI!', GORY],
  imp: ['WICHT', 'KANONENFUTTER - ABER SIE KOMMEN IM RUDEL', CLAY],
  pyro: ['FEUERTEUFEL', 'WEICH AUS - SEIN FEUERBALL VERBRENNT AUCH DIE BRUT', BLAZE],
  bat: ['BLUTSCHWINGE', 'STÖSST VON OBEN HERAB - FANG SIE IM STURZ AB', WINE],
};
const INTRO_ORDER: EType[] = ['leaper', 'slime', 'wraith', 'toad', 'ringer', 'thief'];
/**
 * Das Grauen kam später dazu (und nach ihm die Wichte und der Schwarm): ihre Hinweise zählt ein
 * eigenes Wort (`LORE.dread`), damit die alten Plätze bleiben.
 */
const DREAD_ORDER: EType[] = ['revenant', 'alb', 'basilisk', 'banshee', 'flayer', 'imp', 'pyro', 'bat'];
/** So oft bekommt man jeden Hinweis insgesamt zu sehen, und so lange steht er da. */
const INTRO_TIMES = 2;
const INTRO_TIME = 4.5;
/**
 * Was man über das Zusammenspiel der Brut wissen sollte – eingeblendet, wenn es zum ersten Mal vor
 * den Augen des Spielers geschieht (wie die Ersthinweise: einmal je Partie, die ersten paar Male).
 */
const LESSONS = {
  rotte: ['', 'FÄLLT DER BANNERTRÄGER ZUERST, TAUMELT DER REST', [1, 1, 1]],
  galle: ['GALLE ÄTZT AUCH DIE BRUT', 'LOCK SIE HINDURCH', BILE],
  satz: ['DER HÄSCHER REISST UM, WAS IM WEG STEHT', 'WEICH AUS - UND ER TRIFFT DIE SEINEN', [1, 0.5, 0.34]],
  gift: ['GIFTIGER GALLERT', 'ER HAT GALLE GETRUNKEN - UND LÄSST SIE ZURÜCK', BILE],
  bann: ['DER BANN BRICHT', 'OHNE GLÖCKNER TAUMELT, WEN ER TRIEB', BRASS],
  blitz: ['DER BLITZ TRIFFT AUCH DIE BRUT', 'LOCK SIE INS FREIE', [1, 0.88, 0.3]],
  ableiter: ['BLITZABLEITER', 'IN SEINEM KREIS BIST DU SICHER - DIE BRUT NICHT', [1, 0.88, 0.3]],
  lache: ['WASSER LEITET', 'SCHLÄGT ES IN EINE LACHE EIN, TRIFFT ES ALLE DARIN', [0.5, 0.92, 1]],
  brocken: ['DER GLUTBROCKEN TRIFFT AUCH DIE BRUT', 'LOCK SIE INS FREIE', [1, 0.34, 0.06]],
  laser: ['LASERSCHRANKE', 'IM SPRUNG KOMMST DU UNVERSEHRT HINDURCH', [1, 0.32, 0.22]],
  schranke: ['DER LASER SCHNEIDET AUCH DIE BRUT', 'LOCK SIE DURCH DIE SCHRANKEN', [1, 0.32, 0.22]],
  tank: ['VERSUCHSTANK GEBORSTEN', 'FROST, BLITZ, FEUER, SOG - JE NACH FARBE', [0.45, 0.95, 1]],
  lampe: ['TASCHENLAMPE', 'IM FINSTERN GEHT SIE VON SELBST AN', [1, 0.93, 0.7]],
  tuer: ['STEINTÜREN', 'SIE ÖFFNEN SICH VON SELBST - AUCH DER BRUT', [1, 0.72, 0.3]],
  nebel: ['NEBELFLUT', 'ER KRIECHT AUS DEN GRÜFTEN - NUR DIE GLUT HÄLT IHN FERN', [0.62, 0.95, 0.86]],
  faehrte: ['ABGEHÄNGT', 'OHNE SICHT VERLIERT DIE BRUT DEINE FÄHRTE', [0.72, 0.3, 1]],
  blick: ['DER BLICK TRIFFT, WAS IM WEG STEHT', 'BRING ETWAS DICKES ZWISCHEN DICH UND DEN BASILISKEN', GAZE],
  feuer: ['DER FEUERBALL VERBRENNT AUCH DIE BRUT', 'LASS SIE IHM IN DIE BAHN LAUFEN', BLAZE],
} as const satisfies Record<string, readonly [string, string, RGB]>;
type Lesson = keyof typeof LESSONS;
const LESSON_ORDER = Object.keys(LESSONS) as Lesson[];
/**
 * Wie oft welcher Hinweis schon gezeigt wurde (zwei Bit je Art bzw. Lektion; was in `seen` keinen
 * Platz mehr hat, steht in `more`). main.ts merkt es sich über die Sitzung hinaus.
 */
export const LORE = { seen: 0, more: 0, cores: 0, arms: 0, dread: 0 };

/**
 * Rotten: feste Trupps, die gemeinsam aus einer Richtung einziehen, statt dass der Regisseur jede
 * Art einzeln würfelt. `from`: ab dieser Welle; `spread`: jeder kommt von einer anderen Seite
 * (mit `clump` in Grüppchen).
 */
interface Squad {
  name: string;
  desc: string;
  col: RGB;
  from: number;
  /** der Erste ist der Bannerträger (außer bei `spread`), die anderen ziehen in seinem Tross */
  who: readonly EType[];
  spread?: boolean;
  /** mit `spread`: so viele kommen jeweils gemeinsam von einer Seite (sonst jeder von seiner eigenen) */
  clump?: number;
}
export const SQUADS: Record<string, Squad> = {
  meute: { name: 'MEUTE', desc: 'DREI HÄSCHER AUF EINMAL', col: [1, 0.5, 0.34], from: 5, who: ['leaper', 'leaper', 'leaper'] },
  wache: { name: 'LEIBWACHE', desc: 'EINE UNKE, ZWEI HÄSCHER', col: BILE, from: 6, who: ['toad', 'leaper', 'leaper'] },
  spuk: { name: 'SPUK', desc: 'DREI SCHEMEN VON DREI SEITEN', col: WISP, from: 6, who: ['wraith', 'wraith', 'wraith'], spread: true },
  gelaeut: { name: 'GELÄUT', desc: 'EIN GLÖCKNER MIT GEFOLGE', col: BRASS, from: 7, who: ['ringer', 'grunt', 'grunt', 'grunt', 'grunt'] },
  sumpf: { name: 'SUMPFBRUT', desc: 'EINE UNKE UND IHRE GALLERTE', col: JELLY, from: 8, who: ['toad', 'slime', 'slimeM', 'slimeM'] },
  zug: { name: 'PROZESSION', desc: 'EIN KOLOSS, VOM GLÖCKNER GETRIEBEN', col: BRASS, from: 10, who: ['brute', 'ringer', 'grunt', 'grunt'] },
  // das Grauen
  grab: { name: 'GRABWACHE', desc: 'VIER WIEDERGÄNGER - ZERSCHLAG IHR GEBEIN', col: GRAVE, from: 6, who: ['revenant', 'revenant', 'revenant', 'revenant'] },
  albdruck: { name: 'ALBDRUCK', desc: 'DREI ALBE - HÖRST DU SIE ATMEN?', col: NIGHT, from: 9, who: ['alb', 'alb', 'alb'], spread: true },
  tanz: { name: 'TOTENTANZ', desc: 'EIN KLAGEWEIB FÜHRT DIE GEFALLENEN', col: KEEN, from: 10, who: ['banshee', 'revenant', 'revenant', 'revenant'] },
  gericht: { name: 'HOCHGERICHT', desc: 'EIN SCHINDER UND ZWEI BASILISKEN', col: GORY, from: 13, who: ['flayer', 'basilisk', 'basilisk'] },
  // die Wichte
  gewimmel: { name: 'GEWIMMEL', desc: 'ACHT WICHTE VON ALLEN SEITEN', col: CLAY, from: 5, who: ['imp', 'imp', 'imp', 'imp', 'imp', 'imp', 'imp', 'imp'], spread: true },
  brand: { name: 'BRANDSTIFTER', desc: 'ZWEI FEUERTEUFEL UND IHRE WICHTE', col: BLAZE, from: 7, who: ['pyro', 'pyro', 'imp', 'imp', 'imp', 'imp'] },
  // der Schwarm
  schwarm: { name: 'HÖLLENSCHWARM', desc: 'NEUN BLUTSCHWINGEN - SIE KOMMEN VON OBEN', col: WINE, from: 6, who: ['bat', 'bat', 'bat', 'bat', 'bat', 'bat', 'bat', 'bat', 'bat'], spread: true, clump: 3 },
};
/** Ab dieser Welle zieht je Welle eine Rotte ein, ab der zweiten Marke zwei. */
const SQUAD_FROM = 5,
  SQUAD_TWO = 12;
/**
 * Der Tross hält sich beim Bannerträger, bis der das Zeichen gibt (sein erster Angriff), der Spieler
 * so nahe kommt, auf die Rotte schießt – oder so viele Sekunden um sind.
 */
const ESCORT_NEAR = 5,
  ESCORT_TIME = 14;
/** Fällt der Bannerträger als Erster, taumelt der Rest so lange (sonst nur kurz) – und jeder Taumelnde ist so viele Punkte wert */
const ROUT_DAZE = 2.6,
  ROUT_DAZE_LATE = 1.2,
  ROUT_SCORE = 40;

export const ENEMIES: Record<EType, EnemyDef> = {
  grunt: {
    hp: 3,
    speed: 2.7,
    radius: 0.32,
    hitR: 0.4,
    w: 1,
    h: 1,
    fly: 0,
    frames: ['grunt0', 'grunt1'],
    attack: 'gruntA',
    animRate: 6,
    gore: [1.0, 0.22, 0.5],
    score: 10,
    heat: 0.05,
    cost: 1,
    knock: 3.2,
    damage: 10,
    reach: 0.95,
    windup: 0.24,
    recover: 0.4,
  },
  skull: {
    hp: 1,
    speed: 4.5,
    radius: 0.2,
    hitR: 0.3,
    w: 0.5,
    h: 0.5,
    fly: 0.42,
    frames: ['skull0', 'skull1'],
    attack: 'skull1',
    animRate: 10,
    gore: [0.3, 0.9, 1.0],
    score: 5,
    heat: 0.018,
    cost: 0.45,
    knock: 5,
    damage: 7,
    reach: 0.55,
    windup: 0,
    recover: 0,
    minor: true,
  },
  spitter: {
    hp: 4,
    speed: 2.0,
    radius: 0.34,
    hitR: 0.42,
    w: 1,
    h: 1,
    fly: 0.22,
    frames: ['spitter0', 'spitter1'],
    attack: 'spitterA',
    animRate: 4,
    gore: [0.55, 1.0, 0.25],
    score: 25,
    heat: 0.07,
    cost: 2.2,
    knock: 2.6,
    damage: 12,
    reach: 12,
    windup: 0.5,
    recover: 0.3,
  },
  bloater: {
    hp: 5,
    speed: 1.75,
    radius: 0.42,
    hitR: 0.5,
    w: 1.15,
    h: 1.15,
    fly: 0,
    frames: ['bloater0', 'bloater1'],
    attack: 'bloaterA',
    animRate: 4,
    gore: [1.0, 0.85, 0.25],
    score: 20,
    heat: 0.07,
    cost: 2.2,
    knock: 1.6,
    damage: 30,
    reach: 1.6,
    windup: 0.7,
    recover: 0,
  },
  brute: {
    hp: 30,
    speed: 1.55,
    radius: 0.55,
    hitR: 0.62,
    w: 1.6,
    h: 1.6,
    fly: 0,
    frames: ['brute0', 'brute1'],
    attack: 'bruteA',
    animRate: 3.2,
    gore: [1.0, 0.5, 0.1],
    score: 100,
    heat: 0.25,
    cost: 7,
    knock: 0.5,
    damage: 28,
    reach: 1.5,
    windup: 0.5,
    recover: 0.65,
  },
  // Häscher: umschleicht den Spieler, duckt sich – und springt ihn in gerader Linie an (reach = Sprungweite)
  leaper: {
    hp: 4,
    speed: 3.3,
    radius: 0.3,
    hitR: 0.4,
    w: 1,
    h: 1,
    fly: 0,
    frames: ['leaper0', 'leaper1'],
    attack: 'leaperA',
    animRate: 7,
    gore: [1, 0.2, 0.22],
    score: 20,
    heat: 0.06,
    cost: 2.2,
    knock: 3,
    damage: 14,
    reach: 6,
    windup: 0.45,
    recover: 0.7,
  },
  // Schemen: schwebt durch jede Mauer, huscht näher heran, und seine Berührung zehrt am Rausch
  wraith: {
    hp: 5,
    speed: 1.5,
    radius: 0.3,
    hitR: 0.4,
    w: 1,
    h: 1.25,
    fly: 0.12,
    frames: ['wraith0', 'wraith1'],
    attack: 'wraithA',
    animRate: 3,
    gore: WISP,
    score: 30,
    heat: 0.07,
    cost: 2.6,
    knock: 1.8,
    damage: 11,
    reach: 1,
    windup: 0.45,
    recover: 0.5,
  },
  // Unke: hält Abstand und speit Galle im hohen Bogen – wo sie aufschlägt, bleibt eine ätzende Pfütze
  toad: {
    hp: 7,
    speed: 1.6,
    radius: 0.4,
    hitR: 0.48,
    w: 1.25,
    h: 1,
    fly: 0,
    frames: ['toad0', 'toad1'],
    attack: 'toadA',
    animRate: 3,
    gore: BILE,
    score: 35,
    heat: 0.08,
    cost: 3.3,
    knock: 1.6,
    damage: 10,
    reach: 10.5,
    windup: 0.7,
    recover: 0.4,
  },
  // Glöckner: greift nie selbst an – sein Glockenschlag peitscht die Brut ringsum auf (reach = Hörweite)
  ringer: {
    hp: 9,
    speed: 1.9,
    radius: 0.36,
    hitR: 0.46,
    w: 1.25,
    h: 1.375,
    fly: 0,
    frames: ['ringer0', 'ringer1'],
    attack: 'ringerA',
    animRate: 3.5,
    gore: BRASS,
    score: 50,
    heat: 0.1,
    cost: 4,
    knock: 1.8,
    damage: 0,
    reach: 7,
    windup: 0.8,
    recover: 0.5,
  },
  // Gallert: träge und zäh – zerplatzt in zwei mittlere, die wieder in je zwei kleine
  slime: {
    hp: 8,
    speed: 1.5,
    radius: 0.48,
    hitR: 0.56,
    w: 1.25,
    h: 1.25,
    fly: 0,
    frames: ['slime0', 'slime1'],
    attack: 'slimeA',
    animRate: 1,
    gore: JELLY,
    score: 20,
    heat: 0.05,
    cost: 3.5,
    knock: 1.2,
    damage: 14,
    reach: 1.05,
    windup: 0.3,
    recover: 0.5,
    hop: 1.5,
  },
  slimeM: {
    hp: 3,
    speed: 2.2,
    radius: 0.34,
    hitR: 0.42,
    w: 0.875,
    h: 0.875,
    fly: 0,
    frames: ['slimeM0', 'slimeM1'],
    attack: 'slimeMA',
    animRate: 1,
    gore: JELLY,
    score: 8,
    heat: 0.025,
    cost: 1.2,
    knock: 2.4,
    damage: 9,
    reach: 0.9,
    windup: 0.26,
    recover: 0.45,
    hop: 2,
  },
  slimeS: {
    hp: 1,
    speed: 3.1,
    radius: 0.22,
    hitR: 0.3,
    w: 0.5625,
    h: 0.5625,
    fly: 0,
    frames: ['slimeS0', 'slimeS1'],
    attack: 'slimeSA',
    animRate: 1,
    gore: JELLY,
    score: 3,
    heat: 0.01,
    cost: 0.4,
    knock: 4,
    damage: 5,
    reach: 0.72,
    windup: 0.2,
    recover: 0.4,
    minor: true,
    hop: 2.6,
  },
  // Langfinger: kein Gegner, sondern eine Gelegenheit – er rennt mit seinem Sack davon (siehe thief())
  thief: {
    hp: 6,
    speed: 4.4,
    radius: 0.24,
    hitR: 0.36,
    w: 0.75,
    h: 0.75,
    fly: 0,
    frames: ['thief0', 'thief1'],
    attack: 'thief0',
    animRate: 9,
    gore: GOLD,
    score: 150,
    heat: 0.12,
    cost: 0,
    knock: 1.5,
    damage: 0,
    reach: 0,
    windup: 0,
    recover: 0,
  },
  // ---- das Grauen
  // Wiedergänger: fällt er unter Kugeln, sackt er nur zusammen – und steht wieder auf, wenn niemand sein Gebein zerschlägt
  revenant: {
    hp: 4,
    speed: 2.4,
    radius: 0.32,
    hitR: 0.42,
    w: 1,
    h: 1.25,
    fly: 0,
    frames: ['revenant0', 'revenant1'],
    attack: 'revenantA',
    animRate: 5,
    gore: [0.86, 0.82, 0.66],
    score: 20,
    heat: 0.05,
    cost: 2,
    knock: 2.6,
    damage: 12,
    reach: 1,
    windup: 0.3,
    recover: 0.45,
  },
  // Alb: so gut wie unsichtbar, bis er zuschlägt (oder getroffen wird) – und er kommt gern von hinten
  alb: {
    hp: 4,
    speed: 3.1,
    radius: 0.3,
    hitR: 0.4,
    w: 1,
    h: 1.25,
    fly: 0,
    frames: ['alb0', 'alb1'],
    attack: 'albA',
    animRate: 7,
    gore: [0.5, 0.28, 0.85],
    score: 30,
    heat: 0.07,
    cost: 2.5,
    knock: 3,
    damage: 16,
    reach: 1.15,
    windup: 0.5,
    recover: 0.7,
  },
  // Basilisk: hält Abstand und starrt – hält sein Blick lange genug, brennt er (reach = so weit reicht er)
  basilisk: {
    hp: 8,
    speed: 1.75,
    radius: 0.38,
    hitR: 0.46,
    w: 1.25,
    h: 1.375,
    fly: 0,
    frames: ['basilisk0', 'basilisk1'],
    attack: 'basiliskA',
    animRate: 4,
    gore: [0.95, 0.16, 0.2],
    score: 45,
    heat: 0.09,
    cost: 4.2,
    knock: 1.6,
    damage: 18,
    reach: 13,
    windup: 1.4,
    recover: 0.6,
  },
  // Klageweib: schwebt auf Abstand und schickt einen Schrei, der dem Spieler folgt (reach = so weit trägt er)
  banshee: {
    hp: 7,
    speed: 1.6,
    radius: 0.32,
    hitR: 0.42,
    w: 1,
    h: 1.375,
    fly: 0.14,
    frames: ['banshee0', 'banshee1'],
    attack: 'bansheeA',
    animRate: 3,
    gore: [0.86, 0.9, 1],
    score: 45,
    heat: 0.09,
    cost: 3.4,
    knock: 2,
    damage: 12,
    reach: 12,
    windup: 0.8,
    recover: 0.5,
  },
  // Schinder: ein Schlächter mit Beil – und einem Haken an der Kette, der den Spieler zu ihm heranzieht
  flayer: {
    hp: 16,
    speed: 1.9,
    radius: 0.44,
    hitR: 0.52,
    w: 1.375,
    h: 1.5,
    fly: 0,
    frames: ['flayer0', 'flayer1'],
    attack: 'flayerA',
    animRate: 3.4,
    gore: [0.8, 0.12, 0.12],
    score: 80,
    heat: 0.14,
    cost: 5.5,
    knock: 0.9,
    damage: 22,
    reach: 1.5,
    windup: 0.45,
    recover: 0.6,
  },
  // ---- die Wichte
  // Wicht: Kanonenfutter – ein Treffer genügt, dafür kommen sie zu fünft und huschen im Zickzack heran
  imp: {
    hp: 1,
    speed: 3.4,
    radius: 0.24,
    hitR: 0.34,
    w: 0.75,
    h: 0.75,
    fly: 0,
    frames: ['imp0', 'imp1'],
    attack: 'impA',
    animRate: 9,
    gore: [0.95, 0.5, 0.2],
    score: 4,
    heat: 0.01,
    cost: 0.2,
    knock: 4,
    damage: 6,
    reach: 0.8,
    windup: 0.18,
    recover: 0.45,
    minor: true,
  },
  // Feuerteufel: hält Abstand und wirft Feuerbälle – langsam genug zum Ausweichen, und sie
  // verbrennen auch die Brut, die ihnen in die Bahn läuft (reach = so weit wirft er)
  pyro: {
    hp: 3,
    speed: 2.3,
    radius: 0.3,
    hitR: 0.4,
    w: 1,
    h: 1.25,
    fly: 0,
    frames: ['pyro0', 'pyro1'],
    attack: 'pyroA',
    animRate: 5,
    gore: [1, 0.45, 0.1],
    score: 15,
    heat: 0.05,
    cost: 1,
    knock: 2.8,
    damage: 10,
    reach: 11,
    windup: 0.55,
    recover: 0.4,
  },
  // Blutschwinge: kreist im Schwarm hoch über dem Spieler, kündigt sich mit einem Schrei an – und
  // stößt in gerader Linie auf ihn herab (reach = aus welchem Abstand, windup = so lange schreit sie
  // vorher, recover = so lange flattert sie benommen in Kopfhöhe, wenn sie ihn verfehlt hat)
  bat: {
    hp: 1,
    speed: 4.2,
    radius: 0.2,
    hitR: 0.38,
    w: 1,
    h: 0.75,
    fly: 0.3,
    frames: ['bat0', 'bat2'],
    attack: 'batS',
    animRate: 13,
    gore: WINE,
    score: 6,
    heat: 0.02,
    cost: 0.5,
    knock: 4,
    damage: 8,
    reach: 8.5,
    windup: 0.55,
    recover: 1.1,
    minor: true,
  },
  // Der Fürst erscheint nur zum Blutmond (siehe lord()); Leben und Zauber wachsen mit jedem Auftritt
  lord: {
    hp: 130,
    speed: 2.3,
    radius: 0.6,
    hitR: 0.72,
    w: 2,
    h: 2,
    fly: 0.2,
    frames: ['lord0', 'lord1'],
    attack: 'lordA',
    animRate: 2.6,
    gore: [0.78, 0.35, 1.0],
    score: 600,
    heat: 0.3,
    cost: 0,
    knock: 0,
    damage: 10,
    reach: 14,
    windup: 0.62,
    recover: 0.45,
  },
};

/** Der Aschefürst der Glutkrypta: dieselbe Gestalt in Asche und Glut */
const ASH: RGB = [1, 0.5, 0.14];
const ASH_LORD: EnemyDef = { ...ENEMIES.lord, frames: ['ash0', 'ash1'], attack: 'ashA', gore: ASH };
/** Der Höllenfürst: Farbe seiner Zauber, des Funkensturms und der Glutbrocken */
export const INFERNO: RGB = [1, 0.34, 0.06];
/** ... und eine eigene Gestalt, größer als die anderen Fürsten: gehörnt, mit Schwingen aus Glut */
const HELL_LORD: EnemyDef = { ...ENEMIES.lord, frames: ['hell0', 'hell1'], attack: 'hellA', gore: [1, 0.36, 0.08], w: 2.5, h: 2.5, hitR: 0.85 };
/** Der Maschinenfürst des Tech-Labors: Farbe seiner Plasmabolzen und des Schneidstrahls */
export const PLASM: RGB = [0.35, 1, 0.55];
/** ... und seine Gestalt, so groß wie der Höllenfürst: eine gepanzerte Kugel mit einem einzigen Auge */
const TECH_LORD: EnemyDef = { ...ENEMIES.lord, frames: ['tech0', 'tech1'], attack: 'techA', gore: [0.4, 1, 0.6], w: 2.5, h: 2.5, hitR: 0.85 };

/**
 * Male der Gezeichneten: Monster, die der Zorn der Gruft gezeichnet hat. Jedes Mal verlangt
 * eine eigene Antwort – und entlädt sich, wenn sein Träger fällt.
 */
export type Mark = 'shield' | 'haste' | 'brood' | 'hex';
export const MARKS: Record<Mark, { name: string; col: RGB; tint: RGB }> = {
  // fängt Schüsse ab, bis er bricht – Druckwellen und Explosionen zerschlagen ihn sofort
  shield: { name: 'SCHILD', col: [0.45, 0.9, 1], tint: [0.82, 0.96, 1] },
  // rennt und schlägt schneller
  haste: { name: 'HAST', col: [1, 0.25, 0.2], tint: [1, 0.6, 0.52] },
  // zerfällt in Irrlichter
  brood: { name: 'BRUT', col: [0.5, 1, 0.4], tint: [0.72, 1, 0.68] },
  // stirbt mit einem Ring aus Flüchen
  hex: { name: 'FLUCH', col: [1, 0.3, 0.92], tint: [1, 0.68, 1] },
};
const MARK_IDS = Object.keys(MARKS) as Mark[];
/** Anteil Gezeichneter am Nachschub je gefallenem Fürsten (und seine Obergrenze) */
const MARK_CHANCE = 0.07,
  MARK_MAX = 0.3;

const S_SPAWN = 0,
  S_CHASE = 1,
  S_WINDUP = 2,
  S_RECOVER = 3,
  S_DYING = 4,
  // der Häscher im Satz; der Schemen, während er sich auflöst
  S_LEAP = 5,
  S_FADE = 6,
  // der Wiedergänger als Haufen Gebein: er rührt sich nicht – noch nicht
  S_DOWN = 7;
const SPAWN_TIME = 0.55;
const DIE_TIME = 0.28;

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
  /** der Sprung (Glutsprung), der dieses Monster zuletzt versengt hat */
  dashHit: number;
  /** Mal eines Gezeichneten (null = gewöhnliches Monster) */
  mark: Mark | null;
  /** Schild: so viel fängt er noch ab; blitzt bei jedem Treffer auf */
  ward: number;
  wardFlash: number;
  // ---- nur der Fürst
  maxHp: number;
  /** gewählter Zauber (ACT_*) und wie viele er schon gewirkt hat */
  act: number;
  actN: number;
  /** noch ausstehende Salven des laufenden Zaubers und die Richtung, in die sie gehen */
  volley: number;
  aim: number;
  /**
   * so lange sieht er den Spieler nicht bzw. steht der ihm zu nah. Blutschwinge: so lange hätte sie
   * schon stoßen dürfen, stand aber über dem Bildrand (siehe BAT_BLIND)
   */
  blind: number;
  near: number;
  // ---- die neue Brut
  /** > 0: vom Glockenschlag des Glöckners aufgepeitscht */
  frenzy: number;
  /**
   * Häscher: Richtung des Satzes, seine Restzeit und Dauer – und ob er schon getroffen hat.
   * Basilisk: leapX/leapZ = wo sein Blick zuletzt endete, leapD = in welcher Höhe.
   */
  leapX: number;
  leapZ: number;
  leapT: number;
  leapD: number;
  struck: boolean;
  /**
   * Schemen: Zeit bis zum nächsten Huschen. Langfinger: Zeit, bis er entwischt. Alb: so lange ist er
   * noch enttarnt. Basilisk: so lange hat er den Spieler beim Starren nicht gesehen. Schinder: Zeit
   * bis zum nächsten Hakenwurf. Blutschwinge: um so viel enger zieht sie gerade ihren Kreis.
   */
  fuse: number;
  /** Uhr für die Schläge der Galle, solange es in einer Pfütze steht */
  acid: number;
  /** Gallert, der Galle aufgesogen hat: unempfindlich gegen sie – und hinterlässt selbst eine Pfütze */
  toxic: boolean;
  /** > 0: benommen – steht und taumelt */
  daze: number;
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
   */
  wheel: number;
  wheelT: number;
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
/** Ein Gallert ist zerplatzt: im nächsten Augenblick schlüpfen dort zwei kleinere */
interface Hatch {
  type: EType;
  x: number;
  z: number;
  burn: number;
  chill: number;
  frenzy: number;
  toxic: boolean;
  seed: number;
}

interface Shot {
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
   * lässt sich abschießen), 8 = Feuerball des Feuerteufels (verbrennt auch die Brut)
   */
  kind: number;
  dmg: number;
  /** Klageschrei: wer ihn ausgestoßen hat – fällt sie, verstummt er. Feuerball: wer ihn geworfen hat (den trifft er nicht) */
  owner?: Enemy;
}
/** Klageschrei und Feuerball: die Art des Geschosses (Shot.kind) */
const WAIL = 7,
  FIREBALL = 8;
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
export type PickupKind = 'heart' | 'over' | 'core' | 'ward' | 'frost' | 'life' | 'boon' | 'arm';
export interface Pickup {
  x: number;
  y: number;
  z: number;
  kind: PickupKind;
  core: CoreKind;
  /** bei `arm`: welche Sonderwaffe hier liegt */
  arm?: WeaponKind;
  /** Alter (für die Animation) */
  t: number;
  /** Restlebenszeit */
  ttl: number;
  /** kreist über dem Altar, bis der Spieler nah genug herankommt */
  orbit: boolean;
  /** fliegt dem Spieler ohne Reichweitengrenze zu */
  homing: boolean;
}
interface Decal {
  x: number;
  y: number;
  z: number;
  size: number;
  rot: number;
  spr: number;
  col: RGB;
  t: number;
}
interface Tracer {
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
}
interface Blast {
  x: number;
  y: number;
  z: number;
  delay: number;
  byPlayer: boolean;
}
interface FlashLight {
  x: number;
  y: number;
  z: number;
  radius: number;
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
interface Arc {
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
interface Ring {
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
interface Shatter {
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
  /** wen es wann zuletzt getroffen hat */
  hits: Map<Enemy, number>;
  seed: number;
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
  /** Sprung auslösen (einmaliger Tastendruck) */
  dash: boolean;
  /** Auto-Feuer: feuert von selbst, solange das Fadenkreuz auf einem Monster in Reichweite liegt */
  auto?: boolean;
  /** Wechsel zwischen Sonderwaffe und MG bzw. Uzis (einmaliger Tastendruck) */
  swap?: boolean;
}

const LEVEL_AT = [0, 0.12, 0.28, 0.46, 0.66, 0.86];
export const LEVEL_NAMES = ['', '', 'WARMGELAUFEN', 'DOPPEL-UZIS!', 'RASEND!', 'ROTGLUT!', 'BLUTRAUSCH!!'];
/** Farbe von Mündungsfeuer und Leuchtspur je Rausch-Level */
export const LEVEL_COLORS: RGB[] = [
  [1, 0.85, 0.45],
  [1, 0.85, 0.45],
  [1, 0.72, 0.3],
  [1, 0.5, 0.22],
  [1, 0.35, 0.5],
  [1, 0.3, 0.9],
  [0.75, 0.5, 1],
];

const levelOf = (heat: number): number => {
  let l = 1;
  for (let i = 1; i < LEVEL_AT.length; i++) if (heat >= LEVEL_AT[i]) l = i + 1;
  return l;
};
/** Ein Level fällt erst, wenn der Rausch so weit unter die Schwelle sinkt – sonst flackert die zweite Waffe */
const LEVEL_HYST = 0.03;

// ---------------------------------------------------------------- Waffenformen

/** Ab diesem Rausch-Level tauscht man die MG gegen zwei Uzis, die abwechselnd feuern ... */
export const TWIN_LEVEL = 3;
/** ... und ab diesem glühen deren Läufe: die Schüsse durchschlagen ein Monster */
export const HOT_LEVEL = 5;
/** zusätzliche Schüsse pro Sekunde durch die zweite Waffe */
const TWIN_BONUS = 2;
/**
 * Mündungen im Kameraraum (x rechts, y oben, z nach vorn) – deckungsgleich mit den
 * gezeichneten Waffen, damit die Leuchtspur wirklich aus dem Lauf kommt.
 */
type V3 = [number, number, number];
const MG_MUZZLE: V3 = [0, -0.095, 0.45];
const UZI_MUZZLE: [V3, V3] = [uziMuzzle(-1), uziMuzzle(1)];

// ---------------------------------------------------------------- Sonderwaffen

/**
 * Sonderwaffen: alle zwei Wellen liegt irgendwo in der Arena eine bereit. Sie haben begrenzte
 * Munition und ersetzen so lange MG bzw. Uzis; ist sie leer, kommt die alte Waffe zurück. Mit den
 * Kernen haben sie nichts zu tun – der Kern ruht, solange man eine von ihnen in der Hand hat.
 * `rate` = Schüsse je Sekunde, `reach` = so weit löst das Auto-Feuer aus.
 */
export type WeaponKind = 'shotgun' | 'chainsaw' | 'launcher' | 'plasma' | 'rocket';
export const WEAPONS: Record<WeaponKind, { name: string; desc: string; col: RGB; ammo: number; rate: number; from: number; reach: number }> = {
  shotgun: { name: 'FLINTE', desc: 'ZEHN SCHROTE AUF EINMAL - JE NÄHER, DESTO BÖSER', col: [1, 0.66, 0.32], ammo: 18, rate: 1.35, from: 2, reach: 9 },
  chainsaw: { name: 'KETTENSÄGE', desc: 'FEUER HALTEN UND HINEIN - WAS SIE FÄLLT, HEILT DICH', col: [1, 0.4, 0.22], ammo: 100, rate: 11, from: 2, reach: 2.1 },
  launcher: { name: 'GRANATWERFER', desc: 'GRANATEN SPRINGEN UM DIE ECKE UND REISSEN LÜCKEN', col: [0.66, 0.95, 0.36], ammo: 12, rate: 1.7, from: 4, reach: 12 },
  plasma: { name: 'PLASMAWERFER', desc: 'DAUERFEUER AUS GLÜHENDEN BOLZEN - BRICHT SCHILDE', col: [0.24, 1, 0.82], ammo: 90, rate: 11, from: 4, reach: 16 },
  rocket: { name: 'RAKETENWERFER', desc: 'EINE RAKETE, EIN KRATER - ZIEL AUF DIE MEUTE', col: [1, 0.5, 0.3], ammo: 6, rate: 0.95, from: 6, reach: 16 },
};
export const WEAPON_KINDS = Object.keys(WEAPONS) as WeaponKind[];
/** Mündungen im Kameraraum – aus denselben Modellen, die im Sichtfeld zu sehen sind */
const ARM_MUZZLE = Object.fromEntries(WEAPON_KINDS.map((k) => [k, ARSENAL[k].muzzle])) as Record<WeaponKind, V3>;
/** ab dieser Welle liegt alle ARM_EVERY Wellen eine Sonderwaffe bereit – kurz nach dem Wellenbanner */
const ARM_FROM = 2,
  ARM_EVERY = 2,
  ARM_DELAY = 3.5,
  ARM_TTL = 45;
/** so oft erklärt ein Hinweis eine neue Sonderwaffe */
const ARM_HINTS = 2;
/** auch die Sonderwaffen feuern im Rausch schneller – um so viel bei vollem Rausch */
const ARM_HEAT = 0.35;
// Flinte: ein Kegel aus Schroten, kurze Reichweite, jedes durchschlägt ein Monster und wirft zurück
const SG_PELLETS = 10,
  SG_SPREAD = 0.27,
  SG_RANGE = 11,
  SG_DMG = 1.8,
  SG_KICK = 1.7,
  SG_DAZE = 0.25;
// Kettensäge: schneidet alles im Bogen vor dem Spieler, solange Sprit da ist
const CS_RANGE = 1.9,
  CS_ARC = 0.95,
  CS_TICK = 0.09,
  CS_DMG = 2,
  CS_FUEL = 5.5,
  CS_MAX = 4,
  CS_HEAL = 4,
  CS_DAZE = 0.3;
// Granaten: fliegen im Bogen, springen auf und gehen nach kurzer Zeit oder am ersten Monster hoch
const NADE_SPEED = 13.5,
  NADE_UP = 3.4,
  NADE_GRAV = 15,
  NADE_FUSE = 1.25,
  NADE_R = 2.7,
  NADE_DMG = 7,
  NADE_PUSH = 7;
// Plasma: schnelle Bolzen, die Schilde brechen
const PL_SPEED = 28,
  PL_DMG = 2.4,
  PL_LIFE = 1.3;
// Rakete: beschleunigt, großer Krater, Volltreffer zählt extra
const RK_SPEED0 = 10,
  RK_SPEED = 27,
  RK_ACC = 42,
  RK_LIFE = 3,
  RK_R = 3.5,
  RK_DMG = 14,
  RK_HIT = 8,
  RK_PUSH = 10;
const M_NADE = 0,
  M_PLASMA = 1,
  M_ROCKET = 2;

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
}

// ---------------------------------------------------------------- Munitionskerne

export type CoreKind = 'split' | 'arc' | 'burn' | 'frost' | 'blast' | 'ghost' | 'saw' | 'pull';
/**
 * Laden die Waffe für kurze Zeit mit anderer Munition – jeder Kern macht aus ihr eine andere Waffe.
 * `desc`: der Rat, der beim ersten Aufsammeln eingeblendet wird. `from`: ab dieser Welle kommt er vor.
 * `rate`: Faktor auf die Feuerrate (die schweren Kerne feuern langsamer). `nova`: so heißt die
 * Entladung, solange er geladen ist (siehe Game.nova).
 */
export const CORES: Record<CoreKind, { name: string; desc: string; col: RGB; from: number; rate: number; nova: string }> = {
  // Fächer aus Projektilen, kurze Reichweite
  split: { name: 'SPLITTER', desc: 'FÄCHER AUS FÜNF SPLITTERN - GEH NAH RAN', col: [1, 0.3, 0.92], from: 2, rate: 0.62, nova: 'SPLITTERKRANZ' },
  // Treffer springt auf Nachbarn über
  arc: { name: 'BLITZ', desc: 'TREFFER SPRINGEN AUF DIE NÄCHSTEN ÜBER', col: [0.3, 0.88, 1], from: 2, rate: 1, nova: 'GEWITTER' },
  // durchschlägt alles und setzt in Brand
  burn: { name: 'BRAND', desc: 'DURCHSCHLÄGT ALLES UND SETZT IN BRAND', col: [1, 0.52, 0.14], from: 2, rate: 1, nova: 'FEUERSTURM' },
  // Treffer lassen erstarren; wer erstarrt fällt, zersplittert und reißt die Umstehenden mit
  frost: { name: 'FROST', desc: 'FRIERT EIN - WER SO FÄLLT, ZERSPLITTERT', col: [0.5, 0.66, 1], from: 2, rate: 1, nova: 'FROSTNOVA' },
  // jeder Schuss explodiert: Flächenschaden und Rückstoß, zerschlägt Schilde
  blast: { name: 'SPRENG', desc: 'JEDER SCHUSS EXPLODIERT UND BRICHT SCHILDE', col: [1, 0.9, 0.3], from: 3, rate: 0.42, nova: 'SPERRFEUER' },
  // was fällt, kehrt als Geist zurück und stürzt sich auf die nächste Brut
  ghost: { name: 'GEISTER', desc: 'WAS FÄLLT, KEHRT ALS GEIST ZURÜCK UND JAGT', col: [0.45, 1, 0.55], from: 3, rate: 1, nova: 'GEISTERSTURM' },
  // Sägeblätter: durchschlagen alles und prallen von den Mauern ab
  saw: { name: 'SÄGE', desc: 'SÄGEBLÄTTER DURCHSCHLAGEN ALLES UND PRALLEN AB', col: [1, 0.22, 0.26], from: 3, rate: 0.4, nova: 'SÄGENKRANZ' },
  // reißt einen Schlund auf, der die Brut zusammenzieht und zermalmt
  pull: { name: 'SOG', desc: 'EIN SCHLUND, DER DIE BRUT ZU SICH ZIEHT', col: [0.66, 0.42, 1], from: 3, rate: 0.36, nova: 'MAHLSTROM' },
};
export const CORE_KINDS = Object.keys(CORES) as CoreKind[];
/** Wie oft der Hinweis zu welchem Kern schon gezeigt wurde (zwei Bit je Kern, wie LORE.seen). */
const CORE_HINTS = 2;
export const CORE_TIME = 10;
/** So viele Sekunden gibt ein Kill dem geladenen Kern zurück (Schädel die Hälfte, Koloss das Vierfache) */
const CORE_REFILL = 0.5;

const SPLIT_PELLETS = 5;
const SPLIT_FAN = 0.36;
const SPLIT_RANGE = 7.5;
/** Reichweite des Auto-Feuers – weiter weg muss man selbst abdrücken */
export const AUTO_RANGE = 16;
const ARC_JUMPS = 3;
const ARC_RANGE = 3.4;
const BURN_TIME = 3;
/**
 * Frost: so lange erstarrt, was getroffen wird. Fällt ein Erstarrtes, zersplittert es einen
 * Augenblick später – Schaden und Frost für die Nächsten im Umkreis (höchstens so viele: im
 * dichten Gedränge fröre sonst alles auf einmal ein), die dann wieder zersplittern können.
 */
const FROST_BITE = 0.3,
  SHATTER_MAX = 4,
  SHATTER_R = 2,
  SHATTER_DMG = 0.75,
  SHATTER_CHILL = 0.8,
  SHATTER_DELAY = 0.09;
/** Spreng: Radius, Schaden und Rückstoß der Explosion am Einschlag (den Spieler trifft sie nicht) */
const BLAST_R = 1.8,
  BLAST_DMG = 2,
  BLAST_PUSH = 5;
/**
 * Geister: was mit geladenem Kern fällt, kehrt als Geist zurück, sucht sich die nächste Brut –
 * durch Mauern hindurch – und trifft sie mit diesem Schaden. So viele sind höchstens unterwegs.
 */
const GHOST_DMG = 1.75,
  GHOST_SPEED = 12.5,
  GHOST_LIFE = 3.2,
  GHOST_RANGE = 15,
  GHOST_MAX = 20;
/**
 * Säge: Tempo, Flugzeit und Schaden eines Blatts; so oft prallt es ab, frühestens nach dieser
 * Pause trifft es dasselbe Monster noch einmal, und nach so vielen Schnitten ist es stumpf.
 */
const SAW_SPEED = 13,
  SAW_LIFE = 2.2,
  SAW_DMG = 1.75,
  SAW_BOUNCES = 3,
  SAW_REHIT = 0.6,
  SAW_CUTS = 6,
  SAW_Y = 0.45;
/**
 * Sog: der Schlund zieht in diesem Umkreis, zermalmt in seinem Inneren im Takt und fällt nach
 * seiner Dauer in sich zusammen. Ein Schuss in einen offenen Schlund füttert ihn, statt einen
 * zweiten aufzureißen.
 */
const PULL_R = 3.6,
  PULL_CORE = 1.35,
  PULL_LIFE = 1.5,
  PULL_FORCE = 32,
  PULL_TICK = 0.4,
  PULL_END = 1,
  PULL_MERGE = 1.3;
/** Frostnova: so lange erstarrt, was die Entladung mit geladenem Frost-Kern erfasst */
const NOVA_CHILL = 2.5;
const ICE: RGB = [0.72, 0.9, 1];

/** Höhe, in der der Kern über dem Altar kreist, und Abstand, ab dem er dem Spieler zufliegt */
const ALTAR_Y = 0.66;
const ALTAR_REACH = 2.5;

// ---------------------------------------------------------------- Entladung

/** Ab diesem Rausch-Level lässt sich die Entladung zünden */
export const DISCHARGE_LEVEL = 3;
const DISCHARGE_DMG = [0, 0, 0, 4, 6, 9, 14];
/** Pause zwischen zwei Entladungen – im dichten Gedränge wäre der Rausch sonst sofort wieder da */
const DISCHARGE_COOL = 4;
/**
 * Mindestabstand zwischen zwei Herzen bzw. Overdrives: viele Kills sollen nicht unbegrenzt
 * heilen. Die Gruft wird mit jeder Welle geiziger (HEART_COOL + Welle * HEART_COOL_WAVE).
 */
const HEART_COOL = 4;
const HEART_COOL_WAVE = 0.2;
const dischargeRadius = (level: number): number => 3 + 0.9 * (level - 2);

// ---------------------------------------------------------------- Kraftgaben, Lebenslichter, Seelen

/**
 * Kraftgaben fallen selten und reihum: Overdrive, Raureif, Schutzsiegel. So oft lässt ein Kill
 * eine fallen (Irrlichter nie) – und frühestens nach dieser Pause (s).
 */
const POWER_CHANCE = 0.016,
  POWER_COOL = 28;
const POWER_KINDS: PickupKind[] = ['over', 'frost', 'ward'];
/** Raureif: so lange erstarrt die Brut, und so langsam ist sie dann (der Fürst gibt weniger nach) */
export const FROST_TIME = 5;
const FROST_SLOW = 0.25,
  FROST_LORD = 0.6;
/** Frosthauch (Segen): so lange erstarrt, was die Entladung trifft */
const CHILL_TIME = 3;
export const FROST: RGB = [0.62, 0.9, 1];
const FROST_TINT: RGB = [0.6, 0.82, 1.15];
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
  LIFE_COOL = 120,
  LIFE_FIRST = 60;
export const CANDLE: RGB = [1, 0.8, 0.42];
/**
 * Seelen: jeder Kill füllt die Seelenschale. Ist sie voll, wartet über dem Altar ein Segen –
 * so kommt man auch zwischen den Fürsten zu Segen. Jeder weitere kostet mehr.
 */
const SOUL_FIRST = 60,
  SOUL_STEP = 60,
  SOUL_CURVE = 6;
const SOUL_OF: Record<EType, number> = {
  grunt: 1,
  skull: 0.4,
  spitter: 2,
  bloater: 2,
  brute: 6,
  leaper: 1.5,
  wraith: 2,
  toad: 3,
  ringer: 3,
  slime: 1.5,
  slimeM: 0.75,
  slimeS: 0.25,
  thief: 5,
  revenant: 1.5,
  alb: 2,
  basilisk: 3,
  banshee: 3,
  flayer: 5,
  imp: 0.2,
  pyro: 1,
  bat: 0.3,
  lord: 0,
};
export const SOUL: RGB = [0.86, 0.6, 1];
/** So viele Seelen kostet der nächste Segen am Altar, wenn schon n geholt sind */
function soulCost(n: number, diff: Difficulty): number {
  return (SOUL_FIRST + SOUL_STEP * n + SOUL_CURVE * n * n) * diff.souls;
}

// ---------------------------------------------------------------- Segen

export type PerkId = 'vamp' | 'heart' | 'calm' | 'core' | 'swift' | 'echo' | 'thorn' | 'heavy' | 'ward' | 'greed' | 'phoenix' | 'magnet' | 'ember' | 'skin' | 'rob' | 'chill';
/**
 * Wer den Fürsten besiegt oder die Seelenschale füllt, wählt einen von drei Segen; sie gelten
 * bis zum Ende der Partie. max: so oft lässt sich ein Segen stapeln (jede Stufe wirkt noch einmal).
 */
export const PERKS: Record<PerkId, { name: string; desc: string; col: RGB; max: number }> = {
  vamp: { name: 'BLUTDURST', desc: 'KILLS HEILEN (MAX. 1 LEBEN/SEK.)', col: [1, 0.25, 0.35], max: 2 },
  heart: { name: 'EISENHERZ', desc: '+30 MAX. LEBEN UND VOLL GEHEILT', col: [1, 0.55, 0.65], max: 3 },
  calm: { name: 'LANGER ATEM', desc: 'DER RAUSCH KÜHLT LANGSAMER AB', col: [1, 0.72, 0.3], max: 2 },
  core: { name: 'KERNSCHMIED', desc: 'KERNE HALTEN 50% LÄNGER', col: [0.3, 0.88, 1], max: 2 },
  swift: { name: 'WINDLÄUFER', desc: 'SCHNELLER LAUFEN, ÖFTER SPRINGEN', col: [0.55, 1, 0.75], max: 2 },
  echo: { name: 'NACHHALL', desc: 'ENTLADUNG LÄSST DEN HALBEN RAUSCH', col: [0.75, 0.5, 1], max: 1 },
  thorn: { name: 'VERGELTUNG', desc: 'TREFFER LÖSEN EINE DRUCKWELLE AUS', col: [1, 0.4, 0.2], max: 2 },
  heavy: { name: 'SCHWERES KALIBER', desc: '+1 SCHADEN, ETWAS LANGSAMER', col: [1, 0.85, 0.4], max: 1 },
  ward: { name: 'SCHUTZSIEGEL', desc: 'JEDE WELLE BLOCKT 1 TREFFER', col: [0.5, 0.75, 1], max: 2 },
  greed: { name: 'GIER', desc: 'PUNKTE x1.5, DAFÜR -20 MAX. LEBEN', col: [1, 0.92, 0.35], max: 2 },
  phoenix: { name: 'PHÖNIX', desc: 'EINMAL DEM TOD ENTKOMMEN', col: [1, 0.6, 0.15], max: 1 },
  magnet: { name: 'SEELENSOG', desc: 'BEUTE FLIEGT DIR ZU, HERZEN +10', col: [1, 0.3, 0.92], max: 1 },
  ember: { name: 'GLUTSPRUNG', desc: 'SPRUNG ENTZÜNDET, WAS ER STREIFT', col: [1, 0.52, 0.14], max: 1 },
  skin: { name: 'STEINHAUT', desc: 'TREFFER SCHMERZEN 15% WENIGER', col: [0.72, 0.78, 0.9], max: 2 },
  rob: { name: 'GRABRÄUBER', desc: 'DIE BRUT LÄSST MEHR BEUTE FALLEN', col: [0.95, 0.75, 0.4], max: 2 },
  chill: { name: 'FROSTHAUCH', desc: 'ENTLADUNG FRIERT DIE BRUT EIN', col: FROST, max: 1 },
};
export const PERK_IDS = Object.keys(PERKS) as PerkId[];
/** Vergeltung schlägt höchstens so oft zurück (s) */
const THORN_COOL = 1.5;
/**
 * Zorn der Gruft: jeder gefallene Fürst macht ihre Brut gefährlicher – sie trifft härter, läuft
 * schneller und kommt zahlreicher. Das Gegengewicht zu den Segen: irgendwann gewinnt die Gruft doch.
 */
const WRATH_DMG = 0.1,
  WRATH_SPEED = 0.01,
  WRATH_FLOW = 0.1,
  /** ... und hebt die Druckgrenze des Regisseurs */
  WRATH_PRESS = 0.5;
/**
 * Der Zorn wächst mit jedem Fürsten schneller (der n-te legt 1 + WRATH_GROW * (n - 1) drauf):
 * wer sich mit Segen eindeckt, hält sonst ewig durch. Härter trifft die Brut damit ohne Grenze –
 * schneller und zahlreicher wird sie aber nur bis hierhin, und mehr als ALIVE_MAX stehen nie
 * zugleich im Raum.
 */
const WRATH_GROW = 0.35,
  WRATH_SPEED_MAX = 0.1,
  WRATH_FLOW_MAX = 0.5,
  WRATH_PRESS_MAX = 5,
  ALIVE_MAX = 48;
/**
 * Mit den Wellen wird die Brut schneller – aber nur bis hierhin: das Fußvolk bleibt deutlich
 * langsamer als der Spieler (davonlaufen muss sich lohnen). Schnell sind die, deren Art es ist:
 * Irrlichter, Häscher im Satz, Raserei, Glockenschlag, Hetzjagd.
 */
const SPEED_WAVE = 0.0125,
  SPEED_WAVE_MAX = 0.2;

// ---------------------------------------------------------------- Vorzeichen (Wellen-Mutatoren)

/**
 * Jede dritte Welle steht unter einem Vorzeichen (3, 6, 9, ...), das ihr eine Eigenheit gibt.
 * Auf Welle 9, 21, ... trifft es mit dem Blutmond zusammen. `from` = früheste Welle, in der
 * es vorkommt.
 */
export type MutId = 'gold' | 'swarm' | 'dark' | 'brittle' | 'fever' | 'hunt' | 'powder' | 'cores' | 'marked';
export const MUTATORS: Record<MutId, { name: string; desc: string; col: RGB; from: number }> = {
  gold: { name: 'GOLDRAUSCH', desc: 'ALLE PUNKTE ZÄHLEN DOPPELT', col: [1, 0.86, 0.3], from: 3 },
  swarm: { name: 'SCHWARM', desc: 'NUR IRRLICHTER - DAFÜR IN SCHAREN', col: [0.35, 0.9, 1], from: 3 },
  dark: { name: 'FINSTERNIS', desc: 'DIE LICHTER ERLÖSCHEN', col: [0.62, 0.56, 1], from: 3 },
  brittle: { name: 'MORSCH', desc: 'EIN TREFFER GENÜGT - DAFÜR KOMMEN MEHR', col: [0.92, 0.86, 0.7], from: 3 },
  fever: { name: 'FIEBER', desc: 'DER RAUSCH KÜHLT NICHT AB - ES KOMMEN MEHR', col: [1, 0.4, 0.62], from: 6 },
  hunt: { name: 'HETZJAGD', desc: 'DIE BRUT RENNT - KILLS HEIZEN DOPPELT', col: [1, 0.42, 0.3], from: 6 },
  powder: { name: 'PULVERFASS', desc: 'EIN BLÄHLING ZÜNDET DEN NÄCHSTEN', col: [1, 0.72, 0.2], from: 6 },
  cores: { name: 'KERNREGEN', desc: 'DIE BRUT LÄSST KERNE FALLEN', col: [0.5, 1, 0.8], from: 6 },
  marked: { name: 'GEZEICHNETE', desc: 'JEDES DRITTE MONSTER TRÄGT EIN MAL', col: [1, 0.3, 0.92], from: 6 },
};
const MUT_IDS = Object.keys(MUTATORS) as MutId[];
const MUT_EVERY = 3;
/** Fällt das Vorzeichen auf einen Blutmond, hat erst sein Banner Zeit – dann geht der Mond auf */
const MUT_HERALD = 3.2;
/**
 * So viel dichter kommt der Nachschub unter einem Vorzeichen: was beim ersten Treffer zerfällt
 * oder den Rausch füttert, darf zahlreicher sein.
 */
const MUT_FLOW: Partial<Record<MutId, number>> = { brittle: 1.7, swarm: 1.2, fever: 1.25, powder: 1.3 };
/** Kernregen: so oft lässt ein Kill einen Kern fallen, frühestens nach dieser Pause (s) */
const CORE_RAIN = 0.22,
  CORE_RAIN_COOL = 2.5;
/** Pulverfass: Blählinge kommen zu dritt und platzen schon bei einem Streifschuss der Nachbarn */
const POWDER_PACK = 3,
  POWDER_HP = 3;

// ---------------------------------------------------------------- Fallgitter

/** So lange vor dem Wechsel rasseln die Gitter, die sich gleich bewegen (s) */
const GATE_WARN = 3;
/** Der Gebeinfürst lässt weniger Zeit */
const GATE_WARN_LORD = 1.8;
/** Ein Gitter fällt in dieser Zeit herab ... */
const GATE_FALL = 0.2;
/** ... und wird in dieser wieder hochgezogen */
const GATE_RISE = 1.1;
/** ab dieser Höhe (0..1) passt man unter einem aufgehenden Gitter hindurch */
const GATE_PASS = 0.6;
/** so viel vom hochgezogenen Gitter ragt noch aus dem Sturz: die Dornen */
const GATE_REST = 0.22;
/** Schaden für den Spieler bzw. für Monster unter einem fallenden Gitter */
const GATE_HURT = 20,
  GATE_CRUSH = 12;
/** Augen des Schädels im Sturz: Weg versperrt / wechselt gleich */
export const GATE_SHUT: RGB = [1, 0.16, 0.12];
export const GATE_DUE: RGB = [1, 0.82, 0.3];
export const GATE_FREE: RGB = [0.2, 1, 0.62];
const DUST: RGB = [0.6, 0.62, 0.56];
/** Lautstärke eines Gitters je nach Entfernung */
const gateVol = (d: number): number => clamp(1.15 - d / 16, 0.12, 1);

// ---------------------------------------------------------------- Nebelklamm: Taschenlampe, Türen, Nebelflut

/** Taschenlampe: so lange brennt sie nach, wenn man aus dem Finstern tritt */
const TORCH_HOLD = 1.2;
/** ... so weit reicht ihr Kegel, und so weit öffnet er sich (halber Winkel außen und innen) */
const TORCH_RANGE = 16,
  TORCH_OUTER = 0.52,
  TORCH_INNER = 0.25;
const TORCH_COL: RGB = [1.24, 1.15, 0.94];
/** Türen: so nah muss man ihnen kommen (längs und quer zum Durchgang) – die Brut etwas näher */
const DOOR_NEAR = 3.1,
  DOOR_NEAR_FOE = 2.3,
  DOOR_SIDE = 0.8;
/**
 * ... so schnell fahren sie auf und fallen wieder zu, ab dieser Höhe (0..1) passt man hindurch, so
 * lange warten sie auf Nachzügler, und so viel von ihnen ragt offen noch aus dem Sturz
 */
const DOOR_RISE = 0.34,
  DOOR_FALL = 0.5,
  DOOR_PASS = 0.5,
  DOOR_HOLD = 0.9,
  DOOR_REST = 0.1;
const DOOR_RUNE: RGB = [1, 0.66, 0.24];
/**
 * Nebelflut: die erste nach so vielen Sekunden, mit so viel Vorwarnung; so lange steht sie, so
 * schnell kriecht sie (Zellen je Sekunde), über so viele Zellen verdichtet sich ihr Saum – und so
 * dicht wird sie. Ruft sie der Nebelfürst, bleibt weniger Zeit.
 */
const MIST_FIRST = 40,
  MIST_WARN = 4,
  MIST_WARN_LORD = 2,
  MIST_TIME = 15,
  MIST_COOL = 12,
  MIST_SPEED = 12,
  MIST_BAND = 9,
  MIST_TIDE = 0.9;
const MIST_COL: RGB = [0.62, 0.95, 0.86];

// ---------------------------------------------------------------- Frostwarte: Eis, Siegel, Schnee

/** Blankes Eis: so träge spricht die Bewegung des Spielers an – mit bzw. ohne Eingabe (sonst 13 bzw. 10) */
const ICE_GRIP = 2.5,
  ICE_GLIDE = 0.7;
/** ... dafür wird er darauf etwas schneller */
const ICE_SPEED = 1.14;
/** ... und so träge die Brut: Antritt und Abklingen des Rückstoßes (sonst 8 bzw. 7) */
const ICE_ACC = 2.3,
  ICE_KDEC = 1.9;
/** Eissiegel: so lange reißt ein geladenes Siegel, bevor es birst */
const SEAL_BREAK = 3.2;
/** Seine Splitter treffen die Brut in diesem Umkreis */
const SEAL_BLAST = 2.8,
  SEAL_DMG = 8;
/** Farbe der Eissiegel, ihres Lichts und der Zauber des Frostfürsten */
export const RIME: RGB = [0.45, 0.92, 1];
/** Ein Siegel hört man auch aus der Ferne brechen – die Arena ist groß */
const sealVol = (d: number): number => clamp(1.15 - d / 30, 0.3, 1);
/** Schneefall: Flocken in einem Kasten um die Kamera (x, z, Phase, Eigenart je Flocke) */
const SNOW_N = 820,
  SNOW_R = 9,
  SNOW_H = 7.5;
const FLAKES = new Float32Array(SNOW_N * 4);
for (let i = 0; i < FLAKES.length; i++) FLAKES[i] = Math.random();
const SNOW_COL: RGB = [0.8, 0.9, 1];
/** ... unter dem Blutmond fällt er rosig */
const BLOOD_SNOW: RGB = [1, 0.5, 0.55];
/** Schneefegen: so viele Schlieren treibt der Wind dicht über den Boden */
const SWEEP_N = 90;

// ---- Kulisse: Requisiten, Lichterketten, Leuchtfeuer, Getier
/** Requisiten, die weiter weg sind, zeichnet die Arena nicht (außer denen, die man von weitem sehen soll) */
const PROP_FAR = 46;
/** Lichterketten und Dampf blenden mit dem Abstand aus */
const STRING_FAR = 34;
/** Wackelkontakt: brennt meist, zuckt, fällt für Augenblicke ganz aus */
const brokenK = (t: number, ph: number): number => {
  if (Math.sin(t * 0.9 + ph) + Math.sin(t * 2.3 + ph * 1.7) > 1.35) return 0.04;
  return Math.sin(t * 37 + ph) * Math.sin(t * 13.7 + ph * 3) > 0.45 ? 0.25 : 1;
};
const LAMP_SPARK: RGB = [1, 0.75, 0.3];
/** Dampf aus einem Schornstein, Frostnebel über dem Eis */
const STEAM: RGB = [0.62, 0.68, 0.8],
  MIST: RGB = [0.4, 0.72, 0.85];
/** das Polarlicht, das durch ein Loch in der Decke fällt */
const SHAFT: RGB = [0.35, 0.95, 0.75];
/** das Auge im Eis: ab hier blinzelt es, ab hier sieht es einen an */
const EYE_WAKE = 14,
  EYE_OPEN = 7.5;
const EYE_COL: RGB = [0.55, 0.9, 1],
  EYE_BLOOD: RGB = [1, 0.22, 0.16];
/** Pinguine: so nah lassen sie den Spieler heran, so schnell watscheln, flüchten und rutschen sie */
const CRITTER_SCARE = 2.7,
  CRITTER_WALK = 0.75,
  CRITTER_RUN = 2.1,
  CRITTER_SLIDE = 3.5;
const C_IDLE = 0,
  C_WALK = 1,
  C_FLEE = 2;
/** die Gestalt unter dem Eis: so viele Glieder, so weit auseinander – und so dick ist jedes */
const DEEP_GAP = 0.8;
const DEEP_BODY = [0.5, 0.85, 1.1, 1.25, 1.25, 1.12, 0.95, 0.76, 0.58, 0.42, 0.3];
/** Fußspuren im Schnee: Schrittlänge, Lebensdauer, Höchstzahl */
const STEP_LEN = 0.62,
  STEP_LIFE = 26,
  STEP_MAX = 44;
const STEP_COL: RGB = [0.3, 0.38, 0.52];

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
interface Footstep {
  x: number;
  y: number;
  z: number;
  rot: number;
  t: number;
}

/** Schneeböen ziehen von selbst durch: die erste nach so vielen Sekunden, jede so lang und so stark */
const SQUALL_FIRST = 40,
  SQUALL_TIME = 7,
  SQUALL_K = 0.5;
/** Whiteout des Frostfürsten: Dauer und Pause danach */
const WHITE_TIME = 8,
  WHITE_COOL = 12;
/** So schnell treibt der Sturm den Spieler unter freiem Himmel vor sich her */
const WHITE_PUSH = 1.3;
/** Dorthin verschwimmen Nebel und Himmel im Schneetreiben */
const WHITE_VEIL: RGB = [0.36, 0.44, 0.56];
const BLOOD_VEIL: RGB = [0.42, 0.14, 0.17];
/** Frostbiss: von einer Reifkugel getroffen, läuft man so lange so viel langsamer */
const NUMB_TIME = 1.5,
  NUMB_SLOW = 0.62;
/** Eiszapfen: so lange stürzt er, nachdem er abgebrochen ist – und so lange stecken die Trümmer */
const ICICLE_FALL = 0.26,
  ICICLE_REST = 0.5;

// ---------------------------------------------------------------- Die Hölle: Funkenflug und Funkensturm

/** Die helle Glut der Funken – ihr Rot ist INFERNO, die Farbe des Höllenfürsten */
const CINDER_HOT: RGB = [1, 0.8, 0.34];
/** Schlacke, die ein Glutbrocken beim Einschlag verspritzt */
const SLAG: RGB = [0.2, 0.1, 0.07];
/** Funkenflug: so viele Funken treiben in einem Kasten dieser halben Breite und Höhe um die Kamera (x, z, Phase, Eigenart je Funke) */
const CINDER_N = 900,
  CINDER_R = 10,
  CINDER_H = 8;
/** ... so viele davon treiben schon bei ruhigem Himmel; der Rest kommt mit dem Sturm */
const CINDER_CALM = 0.3;
/** Glutfegen: so viele Schlieren aus Funken jagt der Sturm dicht über den Boden */
const CINDER_SWEEP = 110;
const CINDERS = new Float32Array(CINDER_N * 4);
for (let i = 0; i < CINDERS.length; i++) CINDERS[i] = Math.random();
/** ... so schnell steigen sie, solange der Himmel ruhig ist – und so schnell stürzen sie im Sturm */
const CINDER_UP = 0.55,
  CINDER_DOWN = 3.6;
/** Funkensturm: der erste nach so vielen Sekunden, dann in diesem Abstand; Vorwarnung, Dauer, Schonfrist */
const CINDER_FIRST = 46,
  CINDER_EVERY = 44,
  CINDER_WARN = 5,
  CINDER_WARN_LORD = 3.2,
  CINDER_TIME = 9,
  CINDER_COOL = 12;
/** Dorthin verglühen Nebel, Grundlicht und Himmel im Funkensturm */
const CINDER_VEIL: RGB = [0.3, 0.085, 0.03],
  CINDER_AMB: RGB = [0.4, 0.17, 0.09],
  CINDER_TOP: RGB = [0.12, 0.02, 0.012],
  CINDER_GLOW: RGB = [0.95, 0.3, 0.06];
/**
 * Glut auf der Haut: so schnell wird man im Funkensturm unter freiem Himmel heiß – und so schnell
 * kühlt man wieder ab: unter einem Dach bzw. im Freien, wenn der Himmel ruhig ist.
 */
const SEAR_RISE = 1 / 3.4,
  SEAR_COOL = 1 / 1.3,
  SEAR_FADE = 1 / 3.2;
/** Wer brennt, verliert so viel je Schlag, in diesem Takt ... */
const SEAR_DMG = 4,
  SEAR_TICK = 0.5;
/** ... bis die Glut unter diese Marke gekühlt ist */
export const SEAR_OUT = 0.45;
/** So viel Glut bleibt je Schlag kleben, wenn man durch die Lava watet */
const LAVA_SEAR = 0.22;
/** Glutbrocken: in diesem Umkreis trifft er */
export const METEOR_R = 1.35;
/** ... mit diesem Schaden am Spieler bzw. an der Brut; so viel Glut bleibt an einem Getroffenen kleben */
const METEOR_DMG = 20,
  METEOR_HIT = 6,
  METEOR_SEAR = 0.3;
/** So lange glimmt sein Mal, bevor er einschlägt – einzeln und im Funkensturm; die letzten Augenblicke davon sieht man ihn stürzen */
const METEOR_WARN = 1.5,
  METEOR_WARN_STORM = 1.05,
  METEOR_FALL = 0.6;
/** ... aus dieser Höhe; danach glüht der Krater so lange nach (nur Schau) */
const METEOR_TOP = 15,
  METEOR_REST = 0.5;
/** Brandherd: was ein Glutbrocken hinterlässt – Dauer, Radius, Schaden je Schlag samt Takt, Glut je Schlag, Höchstzahl */
const FIRE_TIME = 5.5,
  FIRE_R = 1.0,
  FIRE_DMG = 4,
  FIRE_GRACE = 0.12,
  FIRE_TICK = 0.5,
  FIRE_SEAR = 0.2,
  FIRE_MAX = 22;
/** Pechschädel des Höllenfürsten: so viel Glut bleibt an einem kleben */
const PITCH_SEAR = 0.34;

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

// ---------------------------------------------------------------- Das Tech-Labor

/**
 * Laserschranken: jede läuft in ihrem eigenen Takt um – erst ist sie aus, dann flackert die
 * Warnung, dann brennt der Strahl. So lange dauern Pause, Warnung und Brennen.
 */
const LASER_OFF = 3.6,
  LASER_WARN = 1.1,
  LASER_ON = 1.7;
const LASER_CYCLE = LASER_OFF + LASER_WARN + LASER_ON;
/** So nah an der Linie trifft der Strahl */
export const LASER_R = 0.3;
/** Schaden am Spieler bzw. an der Brut – die trifft er höchstens in diesem Takt */
const LASER_DMG = 14,
  LASER_HIT = 2,
  LASER_TICK = 0.4;
/** Höhen der vier Strahlen einer Schranke: dort sitzen die Linsen in der Wand */
const LASER_Y = [0.27, 0.7, 1.27, 1.7];
export const LASER_COL: RGB = [1, 0.16, 0.1];
/**
 * Abriegelung: Alarm, dann brennen alle Schranken zugleich. Die erste nach so vielen Sekunden,
 * dann in diesem Abstand; Vorwarnung (die des Fürsten ist kürzer), Dauer, Schonfrist.
 */
const LOCK_FIRST = 50,
  LOCK_EVERY = 46,
  LOCK_WARN = 5,
  LOCK_WARN_LORD = 3.2,
  LOCK_TIME = 8,
  LOCK_COOL = 12;
/** Alarmlicht: dorthin kippen Nebel, Grundlicht und Deckenlicht, solange der Alarm läuft */
const ALARM_FOG: RGB = [0.1, 0.016, 0.014],
  ALARM_AMB: RGB = [0.36, 0.07, 0.06],
  ALARM_LAMP: RGB = [1, 0.14, 0.1];
/**
 * Versuchstanks: so viel halten sie aus, so nah an ihrer Mitte trifft ein Schuss, so lange
 * dauert es, bis ein geborstener nachgefüllt ist – und zwischen diesen Höhen steht das Glas
 * (der Tank steht auf seinem Sockel).
 */
const TANK_HP = 4,
  TANK_REFILL = 26,
  TANK_Y0 = 0.5,
  TANK_Y1 = 1.94;
export const TANK_R = 0.4;
/** Was in ihnen steckt (TankDef.kind): Kryo, Tesla, Plasma, Sog – Name, Farbe und Bild */
export const TANKS: { name: string; col: RGB; sprite: string }[] = [
  { name: 'KRYO', col: [0.4, 0.9, 1], sprite: 'labkryo' },
  { name: 'TESLA', col: [1, 0.88, 0.3], sprite: 'labtesla' },
  { name: 'PLASMA', col: [1, 0.45, 0.14], sprite: 'labplasma' },
  { name: 'SOG', col: [0.6, 0.36, 1], sprite: 'labsog' },
];
/** Kryo: in diesem Umkreis erstarrt alles so lange – die Splitter richten etwas Schaden an */
const KRYO_R = 4.6,
  KRYO_CHILL = 4.5,
  KRYO_DMG = 2;
/** Tesla: so viele Blitze fahren in die nächste Brut in diesem Umkreis; was überlebt, taumelt */
const TESLA_N = 6,
  TESLA_R = 7,
  TESLA_DMG = 5,
  TESLA_DAZE = 1.6;
/** Plasma: Radius, Schaden und Rückstoß der Explosion – was sie überlebt, brennt */
const PLASMA_R = 3.8,
  PLASMA_DMG = 9,
  PLASMA_PUSH = 9;
/** Sog: so groß ist der Schlund, der sich auftut */
const SOG_SIZE = 1.3;
const GLASS: RGB = [0.75, 0.93, 1];
/**
 * Schneidstrahl des Maschinenfürsten: so lange glimmt die Warnung, so lange brennt er, so
 * schnell dreht er sich (rad/s) und so weit reicht er; so nah an der Linie trifft er – mit
 * diesem Schaden an der Brut, höchstens im Takt der Laserschranken.
 */
const CUT_WARN = 1.05,
  CUT_TIME = 2.8,
  CUT_SPEED = 0.95,
  CUT_REACH = 26,
  CUT_R = 0.3,
  CUT_HIT = 2;
/** Erst ab diesem Abstand vom Fürsten trifft er: der Strahl beginnt an seinem Leib */
const CUT_FROM = 0.9;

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

/** Wo steht eine Schranke in ihrem Umlauf? 0 = aus, 1 = die Warnung flackert, 2 = sie brennt */
const laserState = (t: number): number => (t < LASER_OFF ? 0 : t < LASER_OFF + LASER_WARN ? 1 : 2);

/** Quadrat des Abstands eines Punkts von der Linie einer Laserschranke */
function laserDist2(l: Laser, x: number, z: number): number {
  const t = clamp((x - l.ax) * l.ux + (z - l.az) * l.uz, 0, l.len);
  const dx = x - (l.ax + l.ux * t),
    dz = z - (l.az + l.uz * t);
  return dx * dx + dz * dz;
}

// ---------------------------------------------------------------- Fürst und Blutmond

/** Der erste Fürst erwacht mit dieser Welle, danach alle BOSS_EVERY Wellen */
const BOSS_WAVE = 5;
const BOSS_EVERY = 4;
const BOSS_HP = 130;
/** jeder weitere Fürst hält so viel mehr aus */
const BOSS_HP_STEP = 80;
/** so lange nach dem Banner erscheint er – Zeit, sich umzusehen */
const BOSS_DELAY = 2.6;
const BOSS_SPAWN = 1.3;
const BOSS_DIE = 1.5;
/** Unter diesem Anteil seiner Leben gerät er in Raserei: schnellere, dichtere Zauber */
const BOSS_RAGE = 0.4;
/** Nach seinem Fall kommt so lange kein Nachschub */
const BOSS_CALM = 3.5;
// seine Zauber: Fächer, Ring und Beschwörung reihum, der Sprung durch den Raum nach Bedarf
const ACT_FAN = 0,
  ACT_RING = 1,
  ACT_SUMMON = 2,
  ACT_BLINK = 3,
  // nur der Flutfürst: das Wasser steigt
  ACT_FLOOD = 4,
  // nur der Sturmfürst: er ruft die Gewitterfront
  ACT_STORM = 5,
  // nur der Frostfürst: er ruft den Whiteout
  ACT_WHITE = 6,
  // nur der Höllenfürst: er ruft den Funkensturm
  ACT_CINDER = 7,
  // nur der Maschinenfürst: er löst die Abriegelung aus
  ACT_LOCK = 8,
  // nur der Nebelfürst: er ruft die Nebelflut
  ACT_MIST = 9;
const BLINK_TIME = 0.32;
const CURSE: RGB = [1, 0.3, 0.92];
const BLOOD: RGB = [1, 0.22, 0.26];
/** Farben der Geschosse je Art (Shot.kind) */
const SHOT_COLS: RGB[] = [ENEMIES.spitter.gore, CURSE, ASH, VOLT, RIME, INFERNO, PLASM, KEEN, BLAZE];
const SHOT_SPRITES = ['spit', 'curse', 'glut', 'volt', 'rime', 'pech', 'techb', 'wail', 'fire'];
/** So lange steht eine Glutsäule nach dem Ausbruch (nur Schau – getroffen wird im ersten Augenblick) */
const OMEN_BURN = 0.45;
/** Blutmond: dorthin wandern Himmel, Nebel und Mondlicht, solange ein Fürst wütet */
const BLOOD_MOON = {
  fog: [0.09, 0.012, 0.03],
  ambient: [0.15, 0.065, 0.085],
  moonCol: [0.34, 0.07, 0.08],
  top: [0.04, 0.0, 0.012],
  horizon: [0.44, 0.03, 0.06],
  auroraA: [1, 0.14, 0.18],
  auroraB: [0.9, 0.1, 0.5],
  moon: [1, 0.2, 0.15],
  moonDark: [0.62, 0.06, 0.08],
  halo: [0.8, 0.1, 0.1],
  ridge: [0.03, 0.004, 0.01],
} satisfies Record<string, RGB>;
/** Gewitterwolken und Wetterleuchten unter dem Blutmond (die Sturmfeste nutzt die Nordlichtfarben dafür) */
const BLOOD_CLOUD: RGB = [0.2, 0.022, 0.045];
const BLOOD_FLASH: RGB = [1, 0.5, 0.56];
/** Unter dem Blutmond regnet es rot, und rot fahren die Blitze herab: Regen, Schein, Kern und Mal */
const BLOOD_RAIN: RGB = [1, 0.17, 0.2];
const BLOOD_BOLT: RGB = [1, 0.16, 0.2];
const BLOOD_CORE: RGB = [1, 0.74, 0.7];
const BLOOD_MARK: RGB = [1, 0.26, 0.12];
const mix3 = (a: RGB, b: RGB, k: number): RGB => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

// ---------------------------------------------------------------- Die neue Brut

/** Häscher: Tempo und größte Weite seines Satzes */
const LEAP_SPEED = 13,
  LEAP_MAX = 6.5;
/** Schemen: so lange löst er sich auf, bevor er näher wieder erscheint – und so viel Rausch zehrt seine Berührung */
const FADE_TIME = 0.28,
  WRAITH_DRAIN = 0.18;
/** Unke: Radius von Einschlag und Pfütze, deren Dauer, Schaden und Takt */
const GLOB_R = 1.15,
  PUDDLE_TIME = 5.5,
  PUDDLE_DMG = 4,
  PUDDLE_GRACE = 0.15,
  PUDDLE_TICK = 0.5,
  PUDDLE_MAX = 14;
/**
 * Zusammenspiel: die Brut kommt sich gegenseitig in die Quere. Galle verätzt auch Monster (so viel
 * je Schlag, in diesem Takt), ein springender Häscher reißt um, was in seiner Bahn steht (und
 * verfehlt er den Spieler, steckt es diesen Schlag ein), und fällt der Glöckner, taumelt, wen er
 * aufgepeitscht hat.
 */
const ACID_DMG = 1,
  ACID_TICK = 0.4,
  BUMP_DMG = 3,
  BUMP_PUSH = 6.5,
  DAZE_TIME = 2.6;
/** Giftige Gallerte: Radius und Dauer der Pfütze, die sie beim Zerplatzen hinterlassen */
const TOXIC_POOL: Partial<Record<EType, readonly [number, number]>> = { slime: [1, 4.5], slimeM: [0.75, 3.5], slimeS: [0.5, 2.5] };
const TOXIC_TINT: RGB = [0.55, 1.35, 0.4];
/** Glöckner: so lange rast, wer seine Glocke hört */
const FRENZY_TIME = 4.5;
const FRENZY_TINT: RGB = [1.1, 0.74, 0.5];
/** Gallerte: dieser Teil eines Hüpfers ist der Satz, der Rest das Zusammensacken */
const HOP_AIR = 0.6;
/** Ein Gallert zerplatzt in zwei der nächstkleineren Art */
const SPLIT: Partial<Record<EType, EType>> = { slime: 'slimeM', slimeM: 'slimeS' };
/** Langfinger: ab dieser Welle schleicht einer herein; so lange hat man, bevor er entwischt */
const THIEF_FROM = 4,
  THIEF_TIME = 13;

// ---------------------------------------------------------------- Das Grauen

/**
 * Wiedergänger: so lange liegt sein Gebein, bevor er wieder aufsteht (davon zuletzt so lange zuckend),
 * so viel hält der Haufen aus, im ersten Augenblick ist er nicht zu treffen – und so lange braucht
 * er zum Aufstehen.
 */
const DOWN_TIME = 2.9,
  DOWN_STIR = 0.9,
  DOWN_HP = 2,
  DOWN_GRACE = 0.3,
  RISE_TIME = 0.55;
/**
 * Alb: so wenig ist von ihm zu sehen, solange er sich verbirgt (aus der Nähe etwas mehr), so lange
 * bleibt er nach einem Treffer enttarnt – und in diesem Umkreis hört man ihn atmen.
 */
const ALB_FAINT = 0.07,
  ALB_NEAR = 0.2,
  ALB_SHOWN = 1.1,
  ALB_HEAR = 7.5;
/** Seine Augen sitzen so weit links und rechts der Mitte (Schritt) */
const ALB_EYES = [-0.078, 0.078];
/**
 * Basilisk: so lange darf der Spieler beim Starren außer Sicht sein, ehe der Blick bricht; so viel
 * steckt die Brut ein, die ihm in den Blick läuft – und ab diesem Leibesumfang verdeckt sie den Spieler.
 */
const GAZE_BLIND = 0.3,
  GAZE_FOE = 6,
  GAZE_COVER = 0.38;
/** Klageschrei: Tempo, Wendigkeit (rad/s), Lebensdauer und Trefferradius für die Kugeln des Spielers */
const WAIL_SPEED = 4.5,
  WAIL_TURN = 2.1,
  WAIL_LIFE = 5.5,
  WAIL_R = 0.36;
/** Wichte kommen im Rudel: so viele auf einmal – und so weit schlagen sie im Lauf Haken (rad) */
const IMP_PACK = 5,
  IMP_WEAVE = 0.6;
/**
 * Wichte und Feuerteufel sind Beigabe: sie kommen zum übrigen Nachschub hinzu, nicht an seiner
 * Stelle. Ihr Auftritt verbraucht deshalb nur diesen Bruchteil des Takts, in dem der Regisseur
 * nachschiebt – sonst füllt das billige Kanonenfutter die Reihen langsamer wieder auf als ein
 * Auftritt, der mehr kostet, und das Spiel wird leichter (der Bot hielt als Templer 6 % länger durch).
 */
const FODDER_BEAT = 0.25;
/**
 * Feuerteufel: bis hierhin rückt er heran, ab hier weicht er zurück; so hoch über seinen Füßen
 * verlässt der Feuerball die Hand – und so viel vom Weg des Spielers hält er mindestens und
 * höchstens vor (der Anteil wird bei jedem Wurf neu gewürfelt: mal fast dorthin, wo man steht, mal
 * dorthin, wo man ankäme – wer den Ball kommen sieht und die Richtung wechselt, entgeht ihm immer).
 */
const PYRO_FAR = 8.5,
  PYRO_NEAR = 3.4,
  PYRO_HAND = 0.95,
  PYRO_LEAD0 = 0.2,
  PYRO_LEAD1 = 1.1;
/**
 * Sein Feuerball: Tempo (auf jeder Stufe langsamer, als der Spieler läuft), Lebensdauer, Trefferradius – und was er
 * der Brut antut, die ihm in die Bahn läuft: Schaden und so lange brennt sie.
 */
const BALL_SPEED = 5,
  BALL_LIFE = 3.4,
  BALL_R = 0.48,
  BALL_FOE = 2,
  BALL_BURN = 1.5;
/**
 * Blutschwingen kommen im Schwarm: so viele auf einmal. Jede kreist in dieser Höhe über dem Boden
 * (bzw. dem Kopf des Spielers) und in diesem Abstand um ihn – auf ihrer eigenen Bahn (die *_VAR
 * obendrauf). Erscheinen sie, senken sie sich aus BAT_ENTRY herab.
 */
const BAT_PACK = 5,
  BAT_LIFT = 1.75,
  BAT_LIFT_VAR = 0.45,
  BAT_RING = 5,
  BAT_RING_VAR = 1.6,
  /** stößt sie beim Kreisen an, zieht sie die Bahn enger: höchstens um so viel – und so schnell weitet sie sich wieder */
  BAT_TIGHT = 2.2,
  BAT_WIDEN = 0.12,
  BAT_ENTRY = 4.4,
  /** so schnell steigen und sinken sie */
  BAT_CLIMB = 3.4,
  BAT_SINK = 3;
/**
 * Ihr Sturzflug: Tempo, wie weit sie über das Ziel hinausschießt – und wie viel vom Lauf des
 * Spielers sie mindestens und höchstens vorhält (bei jedem Stoß neu gewürfelt: wer beim Schrei
 * die Richtung wechselt, entgeht ihr; wer stur weiterläuft, nicht immer). Näher als BAT_NEAR stößt
 * keine: von dort kreist sie erst wieder hinaus.
 */
const BAT_STOOP = 9.5,
  BAT_PAST = 1.5,
  BAT_LEAD0 = 0.55,
  BAT_LEAD1 = 1.05,
  BAT_NEAR = 2.4;
/**
 * So lange braucht eine, bis sie wieder stößt – und so lange lässt der Schwarm zwischen zwei Stößen
 * vergehen: sie kommen nacheinander, nicht im Pulk (ab den Wellen BAT_TWO und BAT_THREE dürfen
 * zwei bzw. drei zugleich unterwegs sein). In den ersten Wellen (ab BAT_FROM) gönnt er dem Spieler
 * nach jedem Stoß außerdem einen Atemzug: anfangs BAT_REST*, bis Welle BAT_TWO schwindet er.
 */
const BAT_COOL0 = 2.6,
  BAT_COOL1 = 4.2,
  BAT_GAP0 = 0.55,
  BAT_GAP1 = 0.95,
  BAT_FROM = 3,
  BAT_TWO = 9,
  BAT_THREE = 17,
  BAT_REST0 = 0.9,
  BAT_REST1 = 1.5,
  /** ... und so lange nach dem Erscheinen wartet eine mit dem ersten Stoß */
  BAT_FIRST0 = 0.6,
  BAT_FIRST1 = 2.2;
/**
 * So steil über dem Spieler (Tangens des Winkels) reicht kein Schuss hinauf: dort fliegt sie über
 * dem Bildrand. Von dort stößt sie auch nicht gleich: wäre sie an der Reihe, wartet sie erst – bis
 * zu BAT_BLIND Sekunden –, ob sie wieder ins Bild kommt; solange stößt eine andere. Man soll jeden
 * Stoß kommen sehen und abfangen können. Und so lange trudelt eine Getroffene zu Boden.
 */
const BAT_STEEP = 0.62,
  BAT_BLIND = 2,
  BAT_FALL = 0.5;
/**
 * Anders als das übrige Kleinvieh lässt eine Blutschwinge ab und zu ein Herz fallen – so oft wie ein
 * halber Ghul: ein Schwarm kostet den Regisseur zweieinhalb Ghule und verdrängt sie auch. Trüge er
 * nichts, fehlten deren Herzen.
 */
const BAT_HEART = 0.5;
/**
 * Schinder: so lange schwingt er den Haken, so schnell und so weit fliegt der, so viel reißt er –
 * und so zieht die Kette: Tempo, längste Dauer und der Abstand, bei dem sie loslässt.
 */
const HOOK_WINDUP = 0.65,
  HOOK_SPEED = 15,
  HOOK_RANGE = 9.5,
  HOOK_DMG = 6,
  HOOK_PULL = 9,
  HOOK_HOLD = 1.3,
  HOOK_NEAR = 1.75,
  HOOK_BACK = 24;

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

// ---------------------------------------------------------------- Regisseur

/** So lange dauert eine Welle (s) */
const WAVE_TIME = 24;
/** Um so viel sind alle Punkte je Welle mehr wert (Welle 34: das Doppelte) */
const WAVE_WORTH = 0.03;
/**
 * Nachschub je Sekunde (in Kosten der Brut): die ersten Wellen zieht er zügig an, ab FLOW_KNEE nur
 * noch sacht. Die Gruft wird mit der Zeit gefährlicher – Arten, Rotten, Male, Zorn –, aber nicht
 * mehr voller.
 */
const FLOW_BASE = 0.5,
  FLOW_WAVE = 0.34,
  FLOW_KNEE = 8,
  FLOW_LATE = 0.11;
/**
 * Gezeiten: jede Welle rollt an und ebbt ab. Bis TIDE_TURN (Anteil der Welle) kommt der Ansturm,
 * danach nur noch ein Rinnsal – Zeit, aufzuräumen und Luft zu holen, ehe die nächste anrollt.
 */
const TIDE_TURN = 0.58,
  TIDE_SURGE = 1.5,
  TIDE_EBB = 0.3;
/**
 * Auftakt: die Partie beginnt mit einer Handvoll, nicht mit einem Schwall. Die Zahl der Monster,
 * die zugleich da sein dürfen, wächst von OPEN_HEADS um OPEN_RATE je Sekunde (drei sind es immer;
 * später greifen die Grenzen der Welle); und die erste Welle bekommt nur FLOW_FIRST des Nachschubs.
 */
const OPEN_HEADS = 2,
  OPEN_RATE = 0.25,
  FLOW_FIRST = 0.75;
/**
 * Druck: die Kosten aller Monster, die dem Spieler im Umkreis PRESS_R auf den Fersen sind. Liegt
 * er über der Grenze der Welle, hält der Regisseur den Nachschub zurück – wer bedrängt ist,
 * bekommt nicht noch mehr auf den Hals. Die Grenze wächst wie der Nachschub: erst zügig, dann sacht.
 */
const PRESS_R = 10,
  PRESS_BASE = 6,
  PRESS_WAVE = 1.3,
  PRESS_KNEE = 11,
  PRESS_LATE = 0.2,
  PRESS_MAX = 30,
  /** in der Ebbe liegt die Grenze so viel tiefer */
  PRESS_EBB = 0.55,
  /**
   * Solange ein Fürst wütet, liegt sie ebenfalls tiefer (der Kampf soll lesbar bleiben) – aber ab der
   * Welle BOSS_PRESS_FROM mit jeder Welle etwas weniger: sein Gefolge wächst. So steigt der Druck auch
   * nach den ersten Minuten weiter, ohne dass die Grenze selbst höher läge als ohne Fürst.
   */
  BOSS_PRESS = 0.7,
  BOSS_PRESS_FROM = 12,
  BOSS_PRESS_STEP = 0.011,
  /** so viel darf in der ganzen Arena unterwegs sein (in Kosten: Vielfaches der Druckgrenze; in Köpfen dazu) */
  FIELD_PER_PRESS = 1.9,
  ALIVE_PER_PRESS = 1.25,
  /** ... und so viel davon darf noch auf dem Weg zu ihm sein: wer davonläuft, zieht kein Heer hinter sich her */
  ROUTE_PER_PRESS = 1.2,
  /** sucht ein so großer Teil der Brut (in Kosten) noch nach dem Spieler, schickt die Gruft nichts nach: wer sie abhängt, hat Ruhe */
  LOST_HOLD = 0.4,
  LOST_HOLD_MAX = 10;
/**
 * Fühlung: die Brut weiß nicht mehr von selbst, wo der Spieler steckt. Sie sieht ihn (freie Sicht
 * bis SIGHT) oder wittert ihn aus der Nähe (bis SENSE_STEPS Schritte Weg). Reißt beides länger als
 * TRACK_LOST ab, folgt sie nur noch seiner Fährte – mit TRAIL_SPEED ihres Tempos. Irrlichter und
 * Schemen sind Geister: sie verlieren niemanden.
 */
const SIGHT = 15,
  SENSE_STEPS = 9,
  SENSE_EVERY = 0.25,
  TRAIL_SPEED = 0.5,
  /** frisch aus der Pforte weiß die Brut so lange (s), wohin sie soll – auch ohne Sicht */
  FRESH_SCENT = 10;
export const TRACK_LOST = 2;
/**
 * Abgehängt: wer die Fährte so lange (s) verloren hat, so weit (Schritte Weg) zurückliegt und außer
 * Sicht ist, den holt die Gruft zurück – er verschwindet, und sein Preis fließt in den Nachschub,
 * der an den Brutpforten beim Spieler neu antritt.
 */
const RECALL_AFTER = 6,
  RECALL_STEPS = 24;
/**
 * Brutpforten: der Nachschub tritt nicht mehr irgendwo ringsum aus dem Licht, sondern an wenigen
 * Stellen, die RIFT_MIN bis RIFT_MAX Schritte Weg vom Spieler entfernt liegen. So hat der Kampf
 * eine Front – und einen Rücken, in den man ausweichen kann. Läuft der Spieler davon, rücken die
 * Pforten erst nach RIFT_FOLLOW Sekunden nach; kommt er einer zu nahe, weicht sie sofort.
 */
const RIFT_MIN = 9,
  RIFT_MAX = 22,
  RIFT_NEAR = 6.5,
  RIFT_FOLLOW = 4,
  /** ab diesen Wellen gibt es eine zweite und eine dritte Pforte */
  RIFT_TWO = 3,
  RIFT_THREE = 9;
export const RIFT: RGB = [0.72, 0.3, 1];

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
  /** Der Spieler war zu Fuß nicht zu erreichen, als sie gesetzt wurde: ihr Abstand zählt durch die Luft */
  loose: boolean;
}

const WHITE: RGB = [1, 1, 1];
const BLACK: RGB = [0, 0, 0];
const SPARK: RGB = [1, 0.85, 0.4];
const FLAME: RGB[] = [
  [1, 0.85, 0.3],
  [1, 0.5, 0.12],
  [1, 0.25, 0.08],
];
const tmpDir = { x: 0, z: 0 };
const tmpAir = { lo: 0, hi: 0 };
/** Der Flügelschlag der Blutschwinge: oben, gestreckt, unten, gestreckt */
const BAT_FLAP = ['bat0', 'bat1', 'bat2', 'bat1'] as const;
const tmpL: [number, number, number] = [1, 1, 1];
const tmpTint: [number, number, number] = [1, 1, 1];

export class Game {
  arena: Arena;
  parts = new Particles();

  // Spieler
  x = 0;
  /** Höhe des Bodens unter den Füßen */
  y = 0;
  z = 0;
  private vy = 0;
  /** die Höhe, der die Kamera folgt: geglättet, damit Stufen nicht ruckeln */
  private eyeY = 0;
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

  // Waffe / Rausch
  heat = 0;
  level = 1;
  sinceKill = 99;
  overdrive = 0;
  fireCool = 0;
  muzzle = 0;
  flashIdx = 0;
  gunFrame = 0;
  /** Rückstoß je Waffe (0 = MG bzw. linke Uzi, 1 = rechte Uzi) */
  kicks: [number, number] = [0, 0];
  /** die Waffe, die zuletzt gefeuert hat */
  side = 0;
  /** 0..1: Wechsel von der MG (0) zu den beiden Uzis (1) */
  twin = 0;
  /** seitlicher Versatz des letzten Mündungsfeuers (für sein Licht) */
  private muzzleLat = 0;

  // Munitionskern
  core: CoreKind | null = null;
  coreT = 0;
  /** Kills laden den Kern nach – bis die nächste Welle einen neuen an den Altar bringt */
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
  // Sonderwaffe: welche man hat, was noch in ihr steckt und ob sie gerade in der Hand liegt
  arm: WeaponKind | null = null;
  armAmmo = 0;
  armOut = false;
  /** 0..1: wie weit sie gehoben ist (0 = MG bzw. Uzis sind dran) */
  armUp = 0;
  /** Sekunden seit dem letzten Schuss (Durchladen, Trommel, Nachladen) */
  armT = 9;
  armKick = 0;
  /** läuft mit dem, was sich an der Waffe dreht: Kette, Plasmaspulen */
  armSpin = 0;
  private armCool = 0;
  private armPumped = true;
  /** Kettensäge: Drehzahl 0..1 und wie frisch der letzte Schnitt ist */
  sawRev = 0;
  sawBite = 0;
  private sawTick = 0;
  missiles: Missile[] = [];
  private armBag: WeaponKind[] = [];
  private lastArm: WeaponKind | null = null;
  private armIn = 0;
  private armTold = new Set<WeaponKind>();
  /** Zum Testen: nur diese Sonderwaffe kommt vor – bzw. gar keine */
  onlyArm: WeaponKind | null = null;
  noArms = false;
  /** aufgesammelte Sonderwaffen je Art (für die Auswertung) */
  armLog: Partial<Record<WeaponKind, number>> = {};
  // was die Kerne in die Welt setzen: Eissplitter, Geister, Sägeblätter, Schlünde
  private shatters: Shatter[] = [];
  private fuses: Shatter[] = [];
  wisps: Wisp[] = [];
  blades: Blade[] = [];
  vortices: Vortex[] = [];
  /** > 0: eben ist eine Sprengladung hochgegangen (dämpft Getöse und Geruckel bei Dauerfeuer) */
  private boomCool = 0;
  /** gerade schlägt ein Geist zu (was dabei fällt, kehrt nicht wieder) */
  private haunted = false;

  // Entladung
  dischargeCool = 0;
  discharges = 0;
  /** ... und wie viele davon ein geladener Kern gefärbt hat */
  novas = 0;
  corePicks = 0;
  /** Wie oft die Glut den Spieler verbrannt hat. */
  scorches = 0;
  /** > 0, solange der Hinweis auf die Entladung eingeblendet wird */
  tipT = 0;
  private tipShown = false;
  private quiet = false;
  private killMul = 0;
  private heartCool = 0;

  // Kraftgaben und Seelen
  private powerCool = 0;
  private powerBag: PickupKind[] = [];
  private lifeCool = LIFE_FIRST;
  /** so viele Lebenslichter gibt die Gruft in dieser Partie noch her */
  private lifeStock: number;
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
  /** woher die Wahl kommt: vom gefallenen Fürsten oder von der vollen Seelenschale */
  choiceWhy: 'lord' | 'altar' = 'lord';
  private choiceT = 0;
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
  bossKills = 0;
  private bossCount = 0;
  /** > 0: der Fürst ist angekündigt und erscheint gleich */
  private bossIn = 0;
  /** ein Fürst war fällig, während der letzte noch lebte */
  private bossDue = false;
  /** > 0: der Blutmond wartet noch, bis das Vorzeichen der Welle sein Banner hatte */
  private heraldIn = 0;
  private calmT = 0;
  /** 0..1: Blutmond */
  moon = 0;

  /** die Arena hat ihren eigenen Fürsten: den Aschefürsten mit seinen Glutsäulen */
  private readonly ash: boolean;
  /** ... bzw. den Gebeinfürsten, der über die Fallgitter gebietet */
  private readonly bone: boolean;
  /** ... bzw. den Flutfürsten, der das Wasser steigen lässt */
  private readonly tide: boolean;
  /** Pegel der Flut über Höhe null (0 = keine) */
  flood = 0;
  /** 0 = Ruhe, 1 = sie kündigt sich an, 2 = steigt, 3 = steht, 4 = läuft ab */
  floodPhase = 0;
  /** Zeit in der laufenden Phase */
  floodT = 0;
  private floodCool = 0;
  private tideT = 0;
  /** Wie oft die Flut den Spieler erwischt hat. */
  drownings = 0;
  omens: Omen[] = [];

  // Unwetter
  /** ... bzw. den Sturmfürsten, der Blitze und die Gewitterfront ruft */
  private readonly storm: boolean;
  /** Blitze: angekündigte und eben eingeschlagene */
  bolts: Bolt[] = [];
  /** Lachen, in die es eben eingeschlagen hat: sie knistern nach */
  private pools: { cells: number[]; t: number }[] = [];
  /** Gewitterfront: 0 = Ruhe, 1 = sie zieht auf, 2 = sie tobt */
  frontPhase = 0;
  private frontT = 0;
  private frontWarn = FRONT_WARN;
  private frontLen = FRONT_TIME;
  private frontNext = FRONT_FIRST;
  private frontCool = 0;
  private frontTick = 0;
  /** 0..1: wie sehr sich der Himmel zuzieht (weich nachgeführt) */
  private frontMood = 0;
  private strikeT = 6;
  /** Wetterleuchten: Helligkeit (klingt ab) und Richtung; dazu Nachzucken und verzögerter Donner */
  skyFlash = 0;
  private skyFlashDir = 0;
  private sheetT = 3;
  private flickers: { t: number; v: number }[] = [];
  private thunders: { t: number; vol: number }[] = [];
  /** Böe: 0 = Flaute, 1 = Sturm */
  gust = 0.5;
  /** Wie oft der Blitz den Spieler getroffen hat – und wie viele der Brut er erschlug. */
  shocks = 0;
  boltKills = 0;
  /** > 0: Hinweis auf den Sprung, wenn der erste Fürst zum ersten Mal zaubert */
  dashTipT = 0;

  // Fallgitter
  /** > 0: so viele Sekunden, bis die rasselnden Gitter wechseln */
  gateT = 0;
  /** bis zu dieser Welle ist der Wechsel schon angekündigt */
  private gateFor = 0;
  private gateTick = 0;

  // Frostwarte
  /** ... ihr Fürst: Reifkugeln, Eiszapfen und der Whiteout */
  private readonly frostLord: boolean;
  /** Eissiegel, das gerade geladen wird (ab 1; 0 = keines mehr) – und sein Stand */
  sealNow = 0;
  sealKills = 0;
  sealNeed = 0;
  /** > 0: so viele Sekunden, bis das geladene Siegel birst */
  sealT = 0;
  private sealTick = 0;
  /** wann welches Siegel brach (für die Auswertung) */
  sealLog: number[] = [];
  icicles: Icicle[] = [];
  // ---- Kulisse: was in der Arena lebt und sich regt, ohne mitzukämpfen
  critters: Critter[] = [];
  /** die Gestalt unter dem Eis: ihre Runde als Punktfolge (x, z, x, z ...), wo ihr Kopf gerade ist, Pause bis zum nächsten Ächzen */
  private deepPath: number[] = [];
  private deepS = 0;
  private deepCool = 6;
  /** Fußspuren des Spielers im Schnee */
  private steps: Footstep[] = [];
  private stepX = 0;
  private stepZ = 0;
  private stepSide = 1;
  /** Eiskristalle klingen, wenn man sie streift: Sperrzeit je Licht */
  private chimeCool = new Float32Array(0);
  /** das Auge im Eis: die Requisite, wie weit es offen ist (0..2) und ob es den Spieler schon einmal angesehen hat */
  private eyeProp: PropDef | null = null;
  eyeK = 0;
  private eyeSeen = false;
  /** Zeit bis zum nächsten Funkspruch aus der Funkbude */
  private radioT = 5;
  /** Schneetreiben: Restdauer und Stärke der laufenden Böe, Pause bis zum nächsten Whiteout, Zeit bis zur nächsten Böe */
  private whiteT = 0;
  private whiteK = 0;
  private whiteCool = 0;
  private squallT = SQUALL_FIRST;
  /** 0..1: wie dicht es gerade treibt (weich nachgeführt) */
  white = 0;
  /** Wind: Richtung und der Weg, den er die Flocken schon getragen hat */
  private windA = 0.6;
  private driftX = 0;
  private driftZ = 0;
  /** > 0: Frostbiss – die Beine sind taub */
  numb = 0;

  // Die Hölle
  /** ... ihr Fürst: Pechschädel, Glutbrocken, Glutsäulen und der Funkensturm */
  private readonly hell: boolean;
  /** Funkensturm: 0 = Ruhe, 1 = er zieht auf, 2 = er tobt */
  cinderPhase = 0;
  private cinderT = 0;
  private cinderWarn = CINDER_WARN;
  private cinderLen = CINDER_TIME;
  private cinderNext = CINDER_FIRST;
  private cinderCool = 0;
  private cinderTick = 0;
  /** 0..1: wie sehr er tobt (weich nachgeführt) – danach richten sich Himmel, Nebel und Funkenflug */
  cinder = 0;
  /** so weit sind die Funken schon gestiegen (im Sturm: gefallen) */
  private cinderRise = 0;
  /** Zeit bis zum nächsten einzelnen Glutbrocken zwischen den Stürmen */
  private meteorT = 9;
  meteors: Meteor[] = [];
  blazes: Blaze[] = [];
  /** 0..1: Glut auf der Haut – ist sie voll, brennt man */
  sear = 0;
  /** der Spieler brennt, bis er abgekühlt ist */
  ablaze = false;
  private searT = 0;
  /** das nächste Dach (zu Fuß), solange der Funkensturm droht oder tobt und man im Freien steht – das Radar zeigt dorthin */
  shelter: { x: number; z: number } | null = null;
  private shelterT = 0;
  /** Uhr für die Schläge der Brandherde (wie lavaT) */
  private blazeT = 0;
  /** Für die Auswertung: Funkenstürme, wie oft der Spieler Feuer fing, in einem Brandherd stand und von einem Glutbrocken getroffen wurde – und wie viele der Brut einer erschlug */
  cinderStorms = 0;
  ignitions = 0;
  fireBurns = 0;
  meteorHits = 0;
  meteorKills = 0;

  // Die Nebelklamm
  /** ... ihr Fürst: statt des Fluchrings ruft er die Nebelflut */
  private readonly mistLord: boolean;
  /** Taschenlampe: brennt sie – und wie hell (0..1, weich nachgeführt) */
  torchOn = false;
  torch = 0;
  private torchHold = 0;
  /** ihr Kegel folgt dem Blick mit einem Hauch Verzug; > 0: sie flackert noch vom Einschalten */
  private torchYaw = 0;
  private torchFlick = 0;
  /** wie oft sie angegangen ist (für die Auswertung) */
  torchUses = 0;
  /** wie oft sich eine Tür geöffnet hat (für die Auswertung) */
  doorOpens = 0;
  /** Nebel je Zelle, so wie er gerade steht (0..1) – und dasselbe als Textur für den Renderer */
  private mistNow = new Float32Array(0);
  private mistData = new Uint8Array(0);
  /** der Stand der Flut, mit dem die Textur zuletzt gefüllt wurde (-1 = noch nie) */
  private mistDrawn = -1;
  private mistSent = false;
  /** Nebelflut: 0 = Ruhe, 1 = sie kündigt sich an, 2 = sie steigt und steht, 3 = sie zieht sich zurück */
  mistPhase = 0;
  private mistT = 0;
  private mistWarn = MIST_WARN;
  private mistLen = MIST_TIME;
  /** so viele Schritte weit ist sie aus ihren Quellen gekrochen */
  private mistFront = 0;
  private mistNext = MIST_FIRST;
  private mistCool = 0;
  /** 0..1: wie dicht der Nebel um den Spieler steht (weich nachgeführt) – und welche seiner beiden Farben er dort hat */
  fog = 0;
  private fogTint = 0;
  /** wie oft die Flut kam (für die Auswertung) */
  mistTides = 0;

  // Das Tech-Labor
  /** ... sein Fürst: Plasmabolzen, die Abriegelung und der Schneidstrahl */
  private readonly tech: boolean;
  /** Versuchstanks auf ihren Sockeln und die Laserschranken in den Gängen */
  tanks: Tank[] = [];
  lasers: Laser[] = [];
  /** Abstand des Tanks, den tankRay() zuletzt gefunden hat */
  private tankT = 0;
  /** Abriegelung: 0 = Ruhe, 1 = der Alarm läuft, 2 = alle Schranken brennen */
  lockPhase = 0;
  private lockT = 0;
  private lockWarn = LOCK_WARN;
  private lockLen = LOCK_TIME;
  private lockNext = LOCK_FIRST;
  private lockCool = 0;
  private sirenT = 0;
  /** 0..1: Alarmlicht (weich nachgeführt) – danach richten sich Nebel, Grundlicht und Lampen */
  alarm = 0;
  /** der Schneidstrahl des Maschinenfürsten, solange er glimmt oder brennt */
  cutter: Cutter | null = null;
  /**
   * Sektoren des Labors: je Zelle die Nummer des Abschnitts, in dem sie liegt (-1 = Wand oder
   * Schwelle einer Schranke) – das, was man erreicht, ohne durch eine Laserschranke zu gehen.
   * Dazu je Sektor seine Zellen. Abgeriegelt kommt der Nachschub in den Sektor des Spielers.
   */
  private sector: Int16Array | null = null;
  private sectorCells: number[][] = [];
  /**
   * Für die Auswertung: Abriegelungen, wie oft eine Schranke den Spieler versengt und wie viele der
   * Brut sie zerschnitten hat, geborstene Tanks und was dabei fiel, Treffer und Opfer des Schneidstrahls
   */
  lockdowns = 0;
  laserHits = 0;
  laserKills = 0;
  tankBursts = 0;
  tankKills = 0;
  beamHits = 0;
  beamKills = 0;

  // Gezeichnete und Vorzeichen
  eliteKills = 0;
  /** das Vorzeichen der laufenden Welle */
  mutator: MutId | null = null;
  private lastMut: MutId | null = null;
  /** alle Vorzeichen der Partie, in der Reihenfolge ihres Auftretens (für die Auswertung) */
  mutLog: MutId[] = [];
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
  /** Auto-Feuer hat in diesem Frame ein Monster im Fadenkreuz */
  autoLock = false;
  screenFlash = 0;
  /** was seit dem letzten Bild gespritzt hat – die Hauptschleife reicht es ans Helm-Visier weiter */
  spatter: Spatter[] = [];
  dmgDirs: { a: number; t: number }[] = [];

  // Stand
  time = 0;
  score = 0;
  kills = 0;
  wave = 0;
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
  private introQueue: { title: string; tip: string; col: RGB; time: number }[] = [];
  private introMet = new Set<EType>();
  // Rotten: > 0: die nächste ist unterwegs; so viele kommen in dieser Welle noch
  private squadIn = 0;
  private squadLeft = 0;
  private lastSquad = '';
  /** eingezogene und zersprengte Rotten (für die Auswertung) */
  squads = 0;
  routs = 0;
  private learned = new Set<Lesson>();

  enemies: Enemy[] = [];
  shots: Shot[] = [];
  /** Galle der Unken in der Luft und die Pfützen, die sie hinterlässt */
  globs: Glob[] = [];
  puddles: Puddle[] = [];
  private hatch: Hatch[] = [];
  /** Haken der Schinder – und der, an dem der Spieler gerade hängt */
  hooks: Hook[] = [];
  hooked: Hook | null = null;
  /** Blicke der Basilisken, die gerade auf dem Spieler liegen: Richtung – und wie weit sie sind (0..1) */
  gazes: { a: number; k: number }[] = [];
  /** Uhr für das Atmen der Albe (damit nicht alle zugleich schnaufen) */
  private albT = 0;
  /** der Blick, der gerade am meisten droht: wie laut und wie weit – danach richtet sich sein Ton */
  private stareVol = 0;
  private stareK = 0;
  /** Säge und Schrot zerfetzen: was sie fällen, steht nicht wieder auf (nur während ihres Treffers gesetzt) */
  private rend = false;
  /** der Klageschrei, den wailRay zuletzt auf dem Strahl gefunden hat */
  private wailHit: Shot | null = null;
  /** Auswertung: woher der Schaden kam, den der Spieler eingesteckt hat (Art des Monsters oder des Geschosses) */
  hurtLog: Record<string, number> = {};
  /** ... und wie viele von jeder Art angetreten sind */
  spawnLog: Partial<Record<EType, number>> = {};
  /** Auswertung: aufgestandene Wiedergänger, abgeschossene Klageschreie, Hakentreffer, gebrochene Blicke */
  risen = 0;
  wailsShot = 0;
  hookHits = 0;
  gazesBroken = 0;
  /** ... und Feuerbälle: geworfen, in die Brut gegangen – und wie viele sie dabei auf der Stelle erschlugen */
  ballsThrown = 0;
  ballHits = 0;
  ballKills = 0;
  /**
   * Blutschwingen im Anflug: aus dieser Richtung stößt gerade eine herab (k = 0 solange sie schreit,
   * dann bis 1 kurz vor dem Biss; up = sie steht noch über dem Bildrand) – das HUD warnt vor denen,
   * die man nicht im Blick hat.
   */
  stoops: { a: number; k: number; up: boolean }[] = [];
  /** so viele fliegen gerade, so viele davon schreien oder stürzen – und die Zeit, bis die nächste stoßen darf */
  private flock = 0;
  private stooping = 0;
  private stoopT = 0;
  /** Auswertung: ihre Sturzflüge, ihre Bisse – und wie viele der Spieler im Sturz abgefangen hat */
  stoopsMade = 0;
  stoopBites = 0;
  stoopsShot = 0;
  /** Uhr für die Schläge der Galle (wie lavaT) */
  private bileT = 0;
  /** Wie oft eine Pfütze den Spieler verätzt hat. */
  acidBurns = 0;
  /** Eigentore: Monster, die an der eigenen Brut zugrunde gingen (Galle, Häschersprung). */
  ownGoals = 0;
  // Langfinger: der nächste kommt frühestens mit dieser Welle; > 0: er ist unterwegs
  private thiefWave = THIEF_FROM;
  private thiefIn = 0;
  /** sein Fluchtweg: Wegfeld zu einem Ziel fern vom Spieler */
  private thiefField: Int16Array | null = null;
  private thiefGoal = { x: 0, z: 0 };
  private thiefPlan = 0;
  private thiefStep = 0;
  /** gesichtete und erlegte Langfinger (für die Auswertung) */
  thiefSeen = 0;
  thiefKills = 0;
  /** Zum Testen: nur diese Art kommt als Nachschub – bzw. diese Arten kommen gar nicht */
  only: EType | null = null;
  readonly banned = new Set<EType>();
  pickups: Pickup[] = [];
  decals: Decal[] = [];
  tracers: Tracer[] = [];
  blasts: Blast[] = [];
  flashes: FlashLight[] = [];
  arcs: Arc[] = [];
  rings: Ring[] = [];

  // Regisseur
  private budget = 0;
  private spawnT = 0.6;
  private nextWave = 0;
  private flowT = 0;
  private speedMul = 1;
  /** Brutpforten: von hier tritt der Nachschub in die Arena */
  rifts: Rift[] = [];
  private riftT = 0;
  /** Arbeitsspeicher für die Platzsuche der Pforten */
  private riftCells: number[] = [];
  /** s, die der Nachschub schon auf Abgehängte wartet */
  private astrayT = 0;
  /** Druck auf den Spieler und seine Grenze, wie der Regisseur sie zuletzt gemessen hat (für die Auswertung) */
  press = 0;
  pressCap = 0;
  /** Ebbt die Welle gerade ab? */
  ebb = false;
  /** Wie viele gerade nur der Fährte folgen – und wie viele die Gruft zurückgeholt hat (für die Auswertung) */
  lost = 0;
  recalls = 0;
  /**
   * Was den Nachschub zuletzt aufgehalten hat (für die Auswertung): 0 nichts, 1 Druck, 2 Feld, 3 auf dem
   * Weg, 4 Abgehängte, 5 Köpfe, 6 Vorrat leer, 7 keine Pforte recht, 8 Atempause nach dem Fürsten
   */
  hold = 0;

  constructor(
    def: ArenaDef,
    private sfx: Audio,
    /** der Schwierigkeitsgrad dieser Partie */
    readonly diff: Difficulty = DIFFICULTIES[DIFF_DEFAULT],
  ) {
    this.arena = new Arena(def);
    this.hp = this.maxHp = diff.hp;
    this.lives = diff.lives;
    this.soulGoal = soulCost(0, diff);
    this.lifeStock = this.livesMax;
    this.ash = def.bossKind === 'ash';
    this.bone = def.bossKind === 'bone';
    this.tide = def.bossKind === 'tide';
    this.storm = def.bossKind === 'storm';
    this.frostLord = def.bossKind === 'frost';
    this.hell = def.bossKind === 'hell';
    this.tech = def.bossKind === 'tech';
    this.mistLord = def.bossKind === 'mist';
    this.x = def.start.x;
    this.z = def.start.z;
    this.y = this.eyeY = this.arena.groundBox(this.x, this.z, PLAYER_R);
    if (this.arena.hasHeights || this.arena.hasWater) this.parts.ground = (x, z) => this.arena.groundAt(x, z);
    this.yaw = def.start.yaw;
    this.initScene();
    this.initGates();
    this.initLab();
    this.initMist();
    this.torchYaw = this.yaw;
    this.arena.computeFlow(this.x, this.z);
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
  private readonly glowAt = (x: number, z: number): number => this.arena.glowAt(x, z);
  private readonly glow2At = (x: number, z: number): number => this.arena.glow2At(x, z);
  /** Abstand jedes Arenalichts zur Kamera, sortiert (siehe ArenaDef.lightBudget) */
  private lightRank = new Float32Array(0);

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
    return this.arena.hasStorm || this.arena.hasSnow || this.arena.hasEmbers ? 1 - clamp(this.arena.shadeAt(this.x, this.z), 0, 1) : 0;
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

  get fireRate(): number {
    const twin = this.level >= TWIN_LEVEL ? TWIN_BONUS : 0;
    return (3.6 + 11.4 * this.heat + twin) * (this.core ? CORES[this.core].rate : 1) * (this.perks.heavy ? 0.8 : 1);
  }

  /** So lange hält ein frisch geladener Kern (Kernschmied verlängert) */
  get coreMax(): number {
    return CORE_TIME * (1 + 0.5 * this.perks.core);
  }

  /**
   * Gier vervielfacht alle Punkte, der Goldrausch verdoppelt sie – und jede Welle ist mehr wert
   * als die davor: die Gruft wird nicht mehr voller, dafür zählt, wer lange durchhält.
   */
  private get greed(): number {
    return Math.pow(1.5, this.perks.greed) * (this.mutator === 'gold' ? 2 : 1) * (1 + WAVE_WORTH * Math.max(0, this.wave - 1));
  }

  /** Farbe der Zauber des Fürsten dieser Arena */
  get bossCol(): RGB {
    return this.ash ? ASH : this.tide ? TIDE : this.storm ? VOLT : this.frostLord ? RIME : this.hell ? INFERNO : this.tech ? PLASM : CURSE;
  }

  /** Zorn der Gruft: gefallene Fürsten – jeder wiegt schwerer als der davor –, gewichtet mit dem Schwierigkeitsgrad */
  private get wrath(): number {
    const n = this.bossKills;
    return (n + (WRATH_GROW * n * (n - 1)) / 2) * this.diff.wrath;
  }

  /** So wahrscheinlich trägt ein neues Monster ein Mal */
  private get markChance(): number {
    return Math.min(MARK_MAX, MARK_CHANCE * this.wrath) + (this.mutator === 'marked' ? 0.34 : 0);
  }

  /** So viele Lebenslichter trägt man höchstens: eins mehr als zu Beginn – ohne Lebenslicht keins */
  get livesMax(): number {
    return this.diff.lives > 0 ? this.diff.lives + 1 : 0;
  }

  /** Wie oft Beute fällt: Schwierigkeitsgrad mal Grabräuber */
  private get loot(): number {
    return this.diff.loot * (1 + 0.4 * this.perks.rob);
  }

  /** So viel von jedem Schaden kommt an: Schwierigkeitsgrad mal Steinhaut */
  private get toll(): number {
    return this.diff.hurt * Math.pow(0.85, this.perks.skin);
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

  /** Zeitlupe eines Monsters: 1 = keine; unter Raureif oder Frosthauch deutlich weniger */
  private slowOf(e: Enemy): number {
    return this.frost > 0 || e.chill > 0 ? (e.type === 'lord' ? FROST_LORD : FROST_SLOW) : 1;
  }

  /** Name des Fürsten dieser Arena */
  get bossName(): string {
    return this.arena.def.boss ?? 'DER GRUFTFÜRST';
  }

  /** Die Sonderwaffe, mit der gerade gefeuert wird – null, solange MG bzw. Uzis dran sind */
  get armed(): WeaponKind | null {
    return this.arm && this.armOut && this.armAmmo > 0 ? this.arm : null;
  }

  /** Schüsse je Sekunde der Sonderwaffe in der Hand: der Rausch treibt auch sie an */
  get armRate(): number {
    return this.arm ? WEAPONS[this.arm].rate * (1 + ARM_HEAT * this.heat) * (this.perks.heavy ? 0.8 : 1) : 1;
  }

  /** Schwere Kugeln wirken auch in den Sonderwaffen */
  private get armDmg(): number {
    return 1 + 0.25 * this.perks.heavy;
  }

  /** Ab x5 glühen die Läufe: Schüsse durchschlagen ein Monster */
  get hot(): boolean {
    return this.level >= HOT_LEVEL;
  }

  /** Farbe von Mündungsfeuer und Leuchtspur: der Kern übersteuert den Rausch */
  get shotColor(): RGB {
    return this.core ? CORES[this.core].col : LEVEL_COLORS[this.level];
  }

  get canDischarge(): boolean {
    return !this.dead && this.level >= DISCHARGE_LEVEL && this.dischargeCool <= 0;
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
      this.autoLock = !!c.auto && this.inSights();
      this.updateWeapon(dt, c.fire || this.autoLock, c.alt, !!c.swap);
      this.direct(dt);
      if (this.multiT > 0) {
        this.multiT -= dt;
        if (this.multiT <= 0) this.endMulti();
      }
      // der Fürst ist zerborsten: jetzt darf gewählt werden
      if (this.choiceT > 0) {
        this.choiceT -= dt;
        if (this.choiceT <= 0) this.offer();
      }
    } else {
      this.deadT += dt;
      this.pvx = damp(this.pvx, 0, 6, dt);
      this.pvz = damp(this.pvz, 0, 6, dt);
      this.bobAmp = damp(this.bobAmp, 0, 6, dt);
    }

    if (A.gates.length > 0) this.updateGates(dt);
    if (A.doors.length > 0) this.updateDoors(dt);
    if (A.hasDark) this.updateTorch(dt);
    if (A.hasMist) this.updateMist(dt);
    if (this.floodPhase > 0 || this.floodCool > 0) this.updateFlood(dt);
    if (A.hasWater) this.updateSpray(dt);
    this.flowT -= dt;
    if (this.flowT <= 0) {
      this.flowT = 0.15;
      A.computeFlow(this.x, this.z);
    }

    this.updateEnemies(dt);
    this.updateShots(dt);
    if (this.hooks.length) this.updateHooks(dt);
    if (this.fuses.length) this.updateFuses(dt);
    if (this.shatters.length) this.updateShatters(dt);
    if (this.wisps.length) this.updateWisps(dt);
    if (this.blades.length) this.updateBlades(dt);
    if (this.vortices.length) this.updateVortices(dt);
    if (this.missiles.length) this.updateMissiles(dt);
    this.sfx.saw(!this.dead && this.armed === 'chainsaw' ? this.sawRev : 0, this.sawBite > 0.3);
    this.sfx.stare(this.stareVol, this.stareK);
    if (this.globs.length || this.puddles.length || this.bileT !== 0) this.updateBile(dt);
    this.updatePickups(dt);
    this.updateBlasts(dt);
    if (this.omens.length) this.updateOmens(dt);
    if (A.hasStorm) this.updateStorm(dt);
    if (A.hasSnow) this.updateSnow(dt);
    if (A.hasEmbers) this.updateCinders(dt);
    if (this.lasers.length || this.tanks.length) this.updateLab(dt);
    if (this.icicles.length) this.updateIcicles(dt);
    if (A.hasScene) this.updateScene(dt);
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
    this.muzzle = Math.max(0, this.muzzle - dt * 16);
    this.kicks[0] = damp(this.kicks[0], 0, 18, dt);
    this.kicks[1] = damp(this.kicks[1], 0, 18, dt);
    this.twin = damp(this.twin, !this.dead && this.level >= TWIN_LEVEL ? 1 : 0, 8, dt);
    // die leere Waffe bleibt noch einen Augenblick oben, damit man den letzten Schuss sieht
    this.armUp = damp(this.armUp, !this.dead && this.arm && this.armOut && (this.armAmmo > 0 || this.armT < 0.45) ? 1 : 0, 11, dt);
    this.armKick = damp(this.armKick, 0, 13, dt);
    this.sawBite = Math.max(0, this.sawBite - dt * 6);
    this.coreFlash = Math.max(0, this.coreFlash - dt * 5);
    this.boomCool = Math.max(0, this.boomCool - dt);
    this.shake = Math.max(0, this.shake - dt * 5 * (0.6 + this.shake));
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.2);
    this.hitMarker = Math.max(0, this.hitMarker - dt * 7);
    this.killMarker = Math.max(0, this.killMarker - dt * 4);
    this.screenFlash = Math.max(0, this.screenFlash - dt * 5);
    this.bannerT = Math.max(0, this.bannerT - dt);
    this.popupT = Math.max(0, this.popupT - dt);
    this.tipT = Math.max(0, this.tipT - dt);
    this.iframes = Math.max(0, this.iframes - dt);
    this.multiT2 = Math.max(0, this.multiT2 - dt);
    this.wardFlash = Math.max(0, this.wardFlash - dt * 3);
    this.healFlash = Math.max(0, this.healFlash - dt * 4);
    this.thornCool = Math.max(0, this.thornCool - dt);
    this.vampCool = Math.max(0, this.vampCool - dt);
    this.dashTipT = Math.max(0, this.dashTipT - dt);
    this.numb = Math.max(0, this.numb - dt);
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
    this.dark = damp(this.dark, this.mutator === 'dark' ? 1 : 0, 1.3, dt);
    // Blutmond: zieht auf, sobald der Fürst angekündigt ist, und verblasst mit seinem Fall
    const bloody = this.heraldIn > 0 || this.bossIn > 0 || (this.boss !== null && this.boss.state !== S_DYING);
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
    const flooded = this.dashT <= 0 && this.floodPhase >= 2 && this.flood - this.y > FLOOD_DEEP;
    const speed = SPEED * (1 + 0.12 * this.perks.swift) * (flooded ? FLOOD_SLOW : this.wet ? WATER_SLOW : 1) * (this.numb > 0 ? NUMB_SLOW : 1);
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
      if (this.hooked) this.drag(dt);
      if (slick) this.skid(dt, hit);
      if (terrain) this.settle(dt);
    }
    if (terrain) {
      const d = this.y - this.eyeY;
      this.eyeY += clamp(d, -EYE_DOWN * dt, EYE_UP * dt);
      this.dip = damp(this.dip, 0, 9, dt);
      this.wading(dt, Math.hypot(this.pvx, this.pvz));
    }
    // die Flut: wer in ihr steht, den zehrt sie aus
    if (flooded) {
      this.tideT += dt;
      if (this.tideT >= FLOOD_TICK) {
        this.tideT -= FLOOD_TICK;
        this.drown();
      }
    } else this.tideT = Math.max(0, this.tideT - dt * 0.5);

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
  private splash(x: number, z: number, n: number, vol: number): void {
    const y = this.arena.groundAt(x, z) + 0.04;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283,
        v = rand(0.5, 2);
      this.parts.spawn(x + Math.cos(a) * 0.2, y, z + Math.sin(a) * 0.2, Math.cos(a) * v, rand(1.5, 3.6), Math.sin(a) * v, rand(0.3, 0.6), 0.045, SPRAY, 9, 0.5);
    }
    if (vol > 0) this.sfx.splash(vol);
  }

  /** Am Haken des Schinders: die Kette zieht den Spieler heran. */
  private drag(dt: number): void {
    const o = this.hooked!.owner;
    const dx = o.x - this.x,
      dz = o.z - this.z;
    const d = Math.hypot(dx, dz) || 1;
    this.arena.moveStep(this, (dx / d) * HOOK_PULL * dt, (dz / d) * HOOK_PULL * dt, PLAYER_R);
    this.shake = Math.max(this.shake, 0.3);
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
    this.kicks[0] = Math.max(this.kicks[0], 1.4);
    this.kicks[1] = Math.max(this.kicks[1], 1.4);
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
    this.overdrive = Math.max(0, this.overdrive - dt);
    if (this.overdrive > 0) {
      this.heat = 1;
    } else if (this.heat > this.heatFloor && this.mutator !== 'fever') {
      // der Boden bremst nur das Abkühlen – nach einer Entladung muss man sich wieder hochschießen
      const rate = this.sinceKill < 0.9 ? 0.015 + 0.055 * this.heat : 0.035 + 0.12 * this.heat;
      this.heat = Math.max(this.heatFloor, this.heat - dt * rate * Math.pow(0.5, this.perks.calm) * this.diff.cool);
    }
    while (this.level > 1 && this.heat < LEVEL_AT[this.level - 1] - LEVEL_HYST) this.level--;

    // der Kern ruht, solange eine Sonderwaffe in der Hand liegt
    if (this.core && !this.armed) {
      this.coreT -= dt;
      if (this.coreT <= 0) {
        this.core = null;
        this.coreT = 0;
        this.sfx.coreEnd();
      }
    }
    this.dischargeCool = Math.max(0, this.dischargeCool - dt);
    this.heartCool = Math.max(0, this.heartCool - dt);
    this.powerCool = Math.max(0, this.powerCool - dt);
    this.lifeCool = Math.max(0, this.lifeCool - dt);
    this.frost = Math.max(0, this.frost - dt);
    this.coreRain = Math.max(0, this.coreRain - dt);
    if (alt) this.discharge();
    if (swap && this.arm && this.armAmmo > 0) {
      this.armOut = !this.armOut;
      this.armCool = Math.max(this.armCool, 0.25);
      this.sfx.swap();
    }
    this.updateArm(dt, fire);

    this.fireCool -= dt;
    if (fire && !this.armed && this.armUp < 0.3) {
      const interval = 1 / this.fireRate;
      if (this.fireCool < -interval) this.fireCool = 0;
      let n = 0;
      while (this.fireCool <= 0 && n++ < 3) {
        this.fireCool += interval;
        this.shoot();
      }
    } else if (this.fireCool < 0) this.fireCool = 0;
  }

  private shoot(): void {
    const core = this.core;
    const col = this.shotColor;
    const hot = this.hot;
    // mit den Uzis feuern linke und rechte Hand abwechselnd
    const two = this.level >= TWIN_LEVEL;
    this.side = two ? this.side ^ 1 : 0;
    const muzzle = two ? UZI_MUZZLE[this.side] : MG_MUZZLE;
    const spread = (Math.random() - 0.5) * (0.018 + this.heat * 0.035);
    if (core === 'split') {
      // Fächer: das mittlere Projektil geht genau dorthin, wohin man zielt
      for (let i = 0; i < SPLIT_PELLETS; i++) {
        const a = this.yaw + (i / (SPLIT_PELLETS - 1) - 0.5) * SPLIT_FAN + (Math.random() - 0.5) * 0.05;
        this.fireRay(a, col, core, muzzle, hot);
      }
    } else if (core === 'saw') {
      // Säge: kein Schuss, ein Blatt – es fliegt, durchschlägt und prallt ab
      this.throwBlade(this.yaw + spread * 0.5, muzzle[0]);
    } else {
      this.fireRay(this.yaw + spread, col, core, muzzle, hot);
    }

    // Hülse: die MG wirft nach rechts aus, die Uzis jeweils nach außen
    const fx = Math.cos(this.yaw),
      fz = Math.sin(this.yaw);
    const rx = -fz,
      rz = fx;
    const out = two && !this.side ? -1 : 1;
    const lat = two ? muzzle[0] * 0.9 : 0.2;
    this.parts.spawn(
      this.x + fx * (two ? 0.55 : 0.75) + rx * lat,
      this.eyeY + EYE - (two ? 0.15 : 0.2),
      this.z + fz * (two ? 0.55 : 0.75) + rz * lat,
      rx * out * rand(1.6, 2.8) + fx * 0.6 + this.pvx,
      rand(1.4, 2.4),
      rz * out * rand(1.6, 2.8) + fz * 0.6 + this.pvz,
      0.7,
      0.03,
      [1, 0.8, 0.3],
      11,
      0.35,
    );

    // Splitter, Spreng, Säge und Sog feuern schwere Ladungen: mehr Rückstoß
    const heavy = core !== null && CORES[core].rate < 1;
    this.muzzle = 1;
    this.muzzleLat = muzzle[0];
    this.flashIdx = (this.flashIdx + 1 + Math.floor(Math.random() * 2)) % 3;
    this.gunFrame ^= 1;
    this.kicks[this.side] = heavy ? 1.5 : 1;
    this.shake = Math.min(1.6, this.shake + (heavy ? 0.3 : 0.16) + this.heat * 0.14);
    this.sfx.shot(this.heat, core, two, two ? (this.side ? 1 : -1) : 0);
  }

  /**
   * Liegt das Fadenkreuz auf einem Monster in Reichweite, ohne Wand dazwischen? Dieselbe Prüfung wie ein
   * echter Schuss (ohne Streuung); mit dem Splitter-Kern zählt dessen kürzere Reichweite.
   */
  inSights(range = AUTO_RANGE): boolean {
    if (this.dead) return false;
    const A = this.arena;
    const dx = Math.cos(this.yaw),
      dz = Math.sin(this.yaw);
    const arm = this.armed;
    const reach = arm ? WEAPONS[arm].reach : this.core === 'split' ? SPLIT_RANGE : range;
    const maxT = Math.min(A.ray(this.x, this.z, dx, dz, range, A.shot), reach);
    // (Blutschwingen fliegen über Mäuerchen hinweg: sie erfasst es noch dahinter)
    const skyT = this.flock > 0 ? Math.min(A.ray(this.x, this.z, dx, dz, range, A.wall), reach) : maxT;
    for (const e of this.enemies) {
      // einen Alb, der sich verbirgt, erfasst es erst aus der Nähe – sonst wäre das Fadenkreuz ein Spürhund
      if (e.veil > 0.5 && Math.hypot(e.x - this.x, e.z - this.z) > 3) continue;
      if (this.rayHit(e, dx, dz, e.type === 'bat' ? skyT : maxT) >= 0) return true;
    }
    return this.shots.length > 0 && this.wailRay(dx, dz, maxT) >= 0;
  }

  /**
   * Abstand entlang des Strahls zum vordersten Klageschrei, den er trifft, sonst -1 (der Schrei
   * steht danach in wailHit). Wie bei den Monstern zählt nur die Richtung, nicht die Höhe.
   */
  private wailRay(dx: number, dz: number, maxT: number): number {
    let best = -1;
    this.wailHit = null;
    for (const s of this.shots) {
      if (s.kind !== WAIL || s.life <= 0) continue;
      const ex = s.x - this.x,
        ez = s.z - this.z;
      const t = ex * dx + ez * dz;
      if (t < 0.05 || t > maxT || (best >= 0 && t > best)) continue;
      if (ex * ex + ez * ez - t * t >= WAIL_R * WAIL_R) continue;
      best = t;
      this.wailHit = s;
    }
    return best;
  }

  /** Ein Klageschrei zerplatzt unter dem Feuer des Spielers. */
  private popWail(s: Shot): void {
    if (s.life <= 0) return;
    // (Funken und Lichtblitz kommen von updateShots, wenn er erlischt)
    s.life = 0;
    this.wailsShot++;
    this.hitMarker = 1;
    this.parts.burst(s.x, s.y, s.z, 12, KEEN, 3.2, 0.45, 0.05, 1);
    this.sfx.wailPop(this.volAt(s.x, s.z));
  }

  /** Explosionen bringen Klageschreie im Umkreis zum Schweigen. */
  private quell(x: number, z: number, R: number): void {
    for (const s of this.shots) if (s.kind === WAIL && Math.hypot(s.x - x, s.z - z) < R) this.popWail(s);
  }

  /**
   * Abstand entlang des Strahls, in dem er das Monster trifft, sonst -1. Gezielt wird nur seitlich:
   * die Höhe findet der Schuss von selbst – solange kein Gelände dazwischenliegt, etwa die Kante
   * einer Terrasse, hinter der das Monster steht.
   */
  private rayHit(e: Enemy, dx: number, dz: number, maxT: number): number {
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
      if (this.aloft(e, t) || !A.airLine(this.x, this.y + EYE, this.z, this.x + dx * t, e.y + e.def.fly + e.def.h * 0.5, this.z + dz * t, 0)) return -1;
      return t;
    }
    // es genügt, wenn der Kopf über die Kante schaut
    if (A.hasHeights && !A.sight(this.x, this.y + EYE, this.z, this.x + dx * t, e.y + e.def.fly + e.def.h * 0.85, this.z + dz * t)) return -1;
    return t;
  }

  /**
   * Fliegt die Blutschwinge so steil über dem Spieler, dass kein Schuss hinaufreicht? Dann ist sie
   * auch nicht im Bild: hinaufschauen kann man nicht.
   */
  aloft(e: Enemy, dist = Math.hypot(e.x - this.x, e.z - this.z)): boolean {
    return e.y + e.def.fly + e.def.h * 0.5 - (this.y + EYE) > Math.max(dist, 0.3) * BAT_STEEP;
  }

  /**
   * Ein Projektil: Trefferprüfung, Schaden, Leuchtspur.
   * muzzle = Mündung der feuernden Waffe im Kameraraum; pierce = durchschlägt ein Monster.
   */
  private fireRay(a: number, col: RGB, core: CoreKind | null, muzzle: V3, pierce: boolean, dmg = 1 + this.perks.heavy, range = 40, kick = 1): void {
    const A = this.arena;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    let hy = this.y + 0.42 + Math.random() * 0.3;
    // ohne Ziel fliegt der Schuss waagerecht – bis zur Mauer oder zur nächsten Kante
    const wallT = A.rayLevel(this.x, this.z, hy, dx, dz, 40);
    const reach = core === 'split' ? SPLIT_RANGE : range;
    let endT = Math.min(wallT, reach);
    // Monster auf anderer Höhe trifft er bis zur Mauer dahinter (siehe rayHit)
    const farT = A.hasHeights ? Math.min(A.ray(this.x, this.z, dx, dz, 40, A.shot), reach) : endT;
    // Blutschwingen fliegen über Mäuerchen hinweg: sie trifft er noch dahinter, bis zur nächsten Mauer
    const skyT = this.flock > 0 ? Math.min(A.ray(this.x, this.z, dx, dz, 40, A.wall), reach) : farT;
    // bleibt das Projektil in einem Monster stecken, gibt es keine Funken an der Wand
    let stopped = false;
    // Spreng und Sog wirken am Einschlag: sie bleiben im ersten Monster stecken, auch wenn die Läufe glühen
    const impact = core === 'blast' || core === 'pull';
    if (impact) pierce = false;

    if (core === 'burn') {
      // durchschlägt alles bis zur Wand und setzt in Brand
      for (const e of this.enemies) {
        const t = this.rayHit(e, dx, dz, e.type === 'bat' ? skyT : farT);
        if (t < 0) continue;
        const ey = e.y + e.def.fly + e.def.h * (0.4 + Math.random() * 0.25);
        e.burn = BURN_TIME;
        this.damage(e, dmg, dx, dz, this.x + dx * t, ey, this.z + dz * t, true);
      }
      // ... auch durch jeden Versuchstank auf seinem Weg
      for (const tk of this.tanks) if (this.tankOnRay(tk, dx, dz, endT) >= 0) this.hitTank(tk, dmg);
      // ... und jeden Klageschrei
      if (this.shots.length) while (this.wailRay(dx, dz, farT) >= 0) this.popWail(this.wailHit!);
    } else {
      // ein Versuchstank in der Schusslinie fängt ab, was hinter ihm steht
      const tank = this.tanks.length ? this.tankRay(dx, dz, endT) : null;
      const lim = tank ? Math.min(farT, this.tankT) : farT;
      const skyLim = tank ? Math.min(skyT, this.tankT) : skyT;
      // das vorderste Monster – und bei glühenden Läufen noch das dahinter
      let first: Enemy | null = null,
        second: Enemy | null = null;
      let t1 = Infinity,
        t2 = Infinity;
      for (const e of this.enemies) {
        const t = this.rayHit(e, dx, dz, Math.min(e.type === 'bat' ? skyLim : lim, pierce ? t2 : t1));
        if (t < 0) continue;
        if (t < t1) {
          second = first;
          t2 = t1;
          first = e;
          t1 = t;
        } else if (pierce) {
          second = e;
          t2 = t;
        }
      }
      // ein Klageschrei in der Schusslinie zerplatzt – und fängt die Kugel ab, solange die Läufe nicht glühen
      const wail = this.shots.length && this.wailRay(dx, dz, first ? t1 : lim) >= 0 ? this.wailHit : null;
      if (wail) {
        const wt = (wail.x - this.x) * dx + (wail.z - this.z) * dz;
        this.popWail(wail);
        if (!pierce) {
          first = null;
          endT = wt;
          hy = wail.y;
          stopped = true;
        }
      }
      // Schrot zerfetzt: was es fällt, steht nicht wieder auf
      this.rend = kick > 1;
      if (first) {
        hy = first.y + first.def.fly + first.def.h * (0.4 + Math.random() * 0.25);
        // Frost: erst erstarrt es, dann der Treffer – fällt es dabei, zersplittert es schon
        if (core === 'frost') first.chill = Math.max(first.chill, FROST_BITE);
        this.damage(first, dmg, dx * kick, dz * kick, this.x + dx * t1, hy, this.z + dz * t1, true);
        // Schrot wirft zurück und lässt taumeln
        if (kick > 1 && first.type !== 'lord' && first.state !== S_DYING) this.stun(first, SG_DAZE);
        if (core === 'arc') this.chain(first, hy);
        if (!pierce) {
          endT = t1;
          stopped = true;
        } else if (second) {
          const sy = second.y + second.def.fly + second.def.h * (0.4 + Math.random() * 0.25);
          if (core === 'frost') second.chill = Math.max(second.chill, FROST_BITE);
          this.damage(second, dmg, dx, dz, this.x + dx * t2, sy, this.z + dz * t2, true);
          endT = t2;
          stopped = true;
        }
      }
      this.rend = false;
      if (tank && !stopped) {
        // der Schuss schlägt ins Glas
        endT = this.tankT;
        stopped = true;
        hy = TANK_Y0 + rand(0.35, 1.1);
        this.hitTank(tank, dmg);
      }
    }

    const hx = this.x + dx * endT,
      hz = this.z + dz * endT;
    const fx = Math.cos(this.yaw),
      fz = Math.sin(this.yaw);
    // Steht etwas direkt vor der Mündung, rückt der Startpunkt auf demselben Sehstrahl näher heran
    const k = Math.min(1, (endT * 0.8) / muzzle[2]);
    this.tracers.push({
      ax: this.x + (fx * muzzle[2] - fz * muzzle[0]) * k,
      ay: this.eyeY + EYE + muzzle[1] * k,
      az: this.z + (fz * muzzle[2] + fx * muzzle[0]) * k,
      bx: hx,
      by: hy,
      bz: hz,
      t: 0,
      life: clamp(endT / 70, 0.05, 0.14) * (core === 'burn' || impact ? 1.6 : 1),
      col,
      w: core === 'burn' || impact ? 0.032 : core === 'split' || pierce ? 0.02 : 0.016,
    });
    if (impact) {
      // ein Stück vor der Mauer, damit die Wirkung nicht in ihr steckt
      const back = stopped ? 0 : Math.min(endT, 0.2);
      if (core === 'blast') this.explode(hx - dx * back, hy, hz - dz * back, BLAST_R, BLAST_DMG, BLAST_PUSH);
      else this.openVortex(hx - dx * back, hz - dz * back);
      return;
    }

    // Funken an der Wand (Splitter verpuffen vorher in der Luft)
    if (!stopped && endT >= wallT - 0.001) {
      const sc = core ? col : SPARK;
      for (let i = 0; i < (core === 'split' || range < 40 ? 3 : 5); i++) {
        this.parts.spawn(
          hx - dx * 0.06,
          hy,
          hz - dz * 0.06,
          -dx * rand(0.5, 3) + rand(-1.5, 1.5),
          rand(0, 3),
          -dz * rand(0.5, 3) + rand(-1.5, 1.5),
          rand(0.15, 0.4),
          0.04,
          sc,
          9,
          1,
        );
      }
    }
  }

  // ---------------------------------------------------------------- Sonderwaffen

  /** Welche Sonderwaffe als Nächstes bereitliegt: reihum, nie zweimal dieselbe – die erste ist immer die Flinte. */
  private nextArm(): WeaponKind {
    if (this.onlyArm) return this.onlyArm;
    if (!this.lastArm) return (this.lastArm = 'shotgun');
    if (this.armBag.length === 0) {
      const bag = WEAPON_KINDS.filter((k) => WEAPONS[k].from <= this.wave && k !== this.lastArm);
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      this.armBag = bag;
    }
    this.lastArm = this.armBag.pop() ?? 'shotgun';
    return this.lastArm;
  }

  /** Legt eine Sonderwaffe in die Arena: ein Stück weg vom Spieler, aber zu Fuß erreichbar. Eine liegengebliebene verschwindet. */
  spawnArm(kind: WeaponKind = this.nextArm()): void {
    if (this.dead) return;
    const w = WEAPONS[kind];
    const at = this.arena.randomOpen(this.x, this.z, 5, 13, 26);
    this.pickups = this.pickups.filter((p) => p.kind !== 'arm');
    const y = this.arena.groundAt(at.x, at.z);
    this.pickups.push({ x: at.x, y: y + 0.45, z: at.z, kind: 'arm', core: 'split', arm: kind, t: 0, ttl: ARM_TTL, orbit: false, homing: false });
    this.popup = w.name + ' LIEGT BEREIT!';
    this.popupCol = w.col;
    this.popupT = 2.4;
    this.flashes.push({ x: at.x, y: y + 1, z: at.z, radius: 8, col: w.col, t: 0, life: 0.6, ball: 0.7 });
    this.parts.burst(at.x, y + 0.8, at.z, 22, w.col, 3.5, 0.8, 0.05, 2.5);
    this.sfx.armSpawn();
  }

  /** Nimmt eine Sonderwaffe auf: dieselbe füllt nur auf, eine andere ersetzt die alte. */
  takeArm(kind: WeaponKind, x = this.x, z = this.z): void {
    const w = WEAPONS[kind];
    if (this.arm === kind) this.armAmmo = Math.min(w.ammo * 1.5, this.armAmmo + w.ammo);
    else {
      this.arm = kind;
      this.armAmmo = w.ammo;
      this.armUp = 0;
    }
    this.armOut = true;
    this.armT = 9;
    this.armCool = 0.3;
    this.armPumped = true;
    this.armLog[kind] = (this.armLog[kind] ?? 0) + 1;
    if (!this.armTold.has(kind)) {
      // die ersten paar Male steht dabei, was diese Waffe kann
      this.armTold.add(kind);
      const bit = WEAPON_KINDS.indexOf(kind) * 2;
      if (((LORE.arms >> bit) & 3) < ARM_HINTS) {
        LORE.arms += 1 << bit;
        this.introQueue.push({ title: w.name, tip: w.desc, col: w.col, time: INTRO_TIME });
      }
    }
    this.popup = w.name + '!';
    this.popupCol = w.col;
    this.popupT = 1.6;
    this.screenFlash = Math.max(this.screenFlash, 0.14);
    this.parts.burst(x, this.y + 0.5, z, 18, w.col, 3, 0.6, 0.05, 2);
    this.flashes.push({ x, y: this.y + 0.6, z, radius: 6, col: w.col, t: 0, life: 0.35, ball: 0 });
    this.sfx.armPickup();
  }

  /** Die Sonderwaffe in der Hand: Abzug, Munition und alles, was sich an ihr bewegt. */
  private updateArm(dt: number, fire: boolean): void {
    this.armT += dt;
    this.armCool = Math.max(0, this.armCool - dt);
    // leer und gesenkt: weg damit
    if (this.arm && this.armAmmo <= 0 && this.armUp < 0.05) {
      this.arm = null;
      this.armOut = false;
    }
    if (this.arm === 'shotgun' && !this.armPumped && this.armT > 0.24) {
      // durchladen: die leere Hülse fliegt nach rechts heraus
      this.armPumped = true;
      this.sfx.pump();
      const fx = Math.cos(this.yaw),
        fz = Math.sin(this.yaw);
      this.parts.spawn(this.x + fx * 0.6 - fz * 0.22, this.eyeY + EYE - 0.16, this.z + fz * 0.6 + fx * 0.22, -fz * rand(1.5, 2.4) + this.pvx, rand(1.6, 2.6), fx * rand(1.5, 2.4) + this.pvz, 0.8, 0.045, [0.9, 0.2, 0.18], 11, 0.3);
    }
    const arm = this.armed;
    const ready = arm !== null && this.armUp > 0.8;
    if (arm !== 'chainsaw') this.sawRev = 0;
    else {
      const rev = ready && fire;
      this.sawRev = damp(this.sawRev, rev ? 1 : 0.3, rev ? 10 : 5, dt);
      this.armSpin += dt * (1.5 + this.sawRev * 20);
      if (rev) {
        this.armAmmo = Math.max(0, this.armAmmo - CS_FUEL * dt);
        this.armT = 0;
        this.sawTick -= dt;
        if (this.sawTick <= 0) {
          this.sawTick = CS_TICK;
          this.sawCut();
        }
        this.shake = Math.max(this.shake, 0.1 + this.sawBite * 0.3);
        if (this.armAmmo <= 0) this.armSpent();
      }
      return;
    }
    if (arm === 'plasma') this.armSpin += dt * (fire && ready ? 14 : 2.5);
    if (!arm || !ready || !fire || this.armCool > 0) return;
    this.armCool = 1 / this.armRate;
    this.armAmmo--;
    this.armT = 0;
    this.armKick = 1;
    if (arm === 'shotgun') this.fireShotgun();
    else if (arm === 'launcher') this.fireMissile(M_NADE);
    else if (arm === 'plasma') this.fireMissile(M_PLASMA);
    else this.fireMissile(M_ROCKET);
    if (this.armAmmo <= 0) this.armSpent();
  }

  private armSpent(): void {
    this.popup = WEAPONS[this.arm!].name + ' LEER';
    this.popupCol = [0.75, 0.75, 0.8];
    this.popupT = 1.2;
    this.sfx.armEmpty();
  }

  /** Flinte: zehn Schrote in einem Kegel, zur Mitte hin dichter. */
  private fireShotgun(): void {
    const mz = ARM_MUZZLE.shotgun;
    const dmg = SG_DMG * this.armDmg;
    for (let i = 0; i < SG_PELLETS; i++) {
      const a = this.yaw + (Math.random() + Math.random() - 1) * SG_SPREAD * 0.5;
      this.fireRay(a, WEAPONS.shotgun.col, null, mz, true, dmg, SG_RANGE, SG_KICK);
    }
    this.armPumped = false;
    this.muzzle = 1;
    this.muzzleLat = mz[0];
    this.flashIdx = (this.flashIdx + 1 + Math.floor(Math.random() * 2)) % 3;
    this.shake = Math.min(1.8, this.shake + 0.55);
    this.sfx.shotgun();
  }

  /** Kettensäge: schneidet die nächsten Monster im Bogen vor dem Spieler. Was sie trifft, kommt nicht zum Zug. */
  private sawCut(): void {
    const A = this.arena;
    const fx = Math.cos(this.yaw),
      fz = Math.sin(this.yaw);
    const near: [number, Enemy][] = [];
    for (const e of this.enemies) {
      if (!this.solidFoe(e)) continue;
      const dx = e.x - this.x,
        dz = e.z - this.z;
      const d = Math.hypot(dx, dz);
      if (d > CS_RANGE + e.def.radius) continue;
      // was einem auf den Füßen steht, erwischt die Kette immer
      if (d > 0.7 && Math.abs(angDiff(Math.atan2(dz, dx), this.yaw)) > CS_ARC) continue;
      if (Math.abs(e.y + e.def.fly + e.def.h * 0.5 - (this.y + 0.5)) > 1.2 + e.def.h * 0.5) continue;
      if (!A.los(this.x, this.z, e.x, e.z, A.shot)) continue;
      near.push([d, e]);
    }
    const dmg = CS_DMG * this.armDmg;
    // die Kette frisst sich auch ins Glas der Versuchstanks
    for (const t of this.tanks) {
      if (t.down > 0) continue;
      const dx = t.x - this.x,
        dz = t.z - this.z;
      const d = Math.hypot(dx, dz);
      if (d > CS_RANGE + TANK_R || Math.abs(angDiff(Math.atan2(dz, dx), this.yaw)) > CS_ARC) continue;
      this.hitTank(t, dmg);
      this.sawBite = 1;
    }
    if (near.length === 0) return;
    near.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < Math.min(CS_MAX, near.length); i++) {
      const [d, e] = near[i];
      const n = d || 1;
      const hx = e.x - ((e.x - this.x) / n) * e.def.hitR * 0.7,
        hz = e.z - ((e.z - this.z) / n) * e.def.hitR * 0.7;
      const hy = e.y + e.def.fly + e.def.h * (0.35 + Math.random() * 0.3);
      // (was die Säge fällt, steht nicht wieder auf)
      this.rend = true;
      this.damage(e, dmg, fx * 0.3, fz * 0.3, hx, hy, hz, true);
      this.rend = false;
      this.parts.burst(hx, hy, hz, 3, e.def.gore, 4.5, 0.5, 0.06, 2.2);
      this.spurt(hx, hy, hz, 1, e.def.gore, false, true);
      if (Math.random() < 0.5) this.parts.burst(hx, hy, hz, 2, SPARK, 4, 0.2, 0.035, 1.5);
      if (e.state === S_DYING) {
        // was die Säge fällt, gibt ein wenig Leben zurück
        if (this.hp < this.maxHp) {
          this.hp = Math.min(this.maxHp, this.hp + CS_HEAL);
          this.healFlash = 1;
        }
      } else if (e.type !== 'lord') this.stun(e, CS_DAZE);
    }
    this.sawBite = 1;
  }

  /** Wohin zielt das Fadenkreuz? Höhe und Abstand des vordersten Monsters – oder null, wenn dort keins steht. */
  private aimAt(dx: number, dz: number): { y: number; t: number } | null {
    const A = this.arena;
    const maxT = A.ray(this.x, this.z, dx, dz, 40, A.shot);
    let best: Enemy | null = null,
      bt = maxT;
    for (const e of this.enemies) {
      const t = this.rayHit(e, dx, dz, bt);
      if (t >= 0) {
        best = e;
        bt = t;
      }
    }
    return best ? { y: best.y + best.def.fly + best.def.h * 0.5, t: bt } : null;
  }

  /** Steckt an dieser Stelle auf Höhe y eine Mauer oder das Gelände? */
  private solidAt(x: number, z: number, y: number): boolean {
    const A = this.arena;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= A.w || cz >= A.h || A.shot[cz * A.w + cx] === 1) return true;
    return A.hasHeights && A.groundAt(x, z) > y + 0.05;
  }

  /** Granate, Plasmabolzen oder Rakete: fliegt aus der Mündung der Waffe los. */
  private fireMissile(kind: number): void {
    const arm = kind === M_NADE ? 'launcher' : kind === M_PLASMA ? 'plasma' : 'rocket';
    const mz = ARM_MUZZLE[arm];
    const spread = kind === M_PLASMA ? (Math.random() - 0.5) * 0.035 : 0;
    const a = this.yaw + spread;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const fx = Math.cos(this.yaw),
      fz = Math.sin(this.yaw);
    let x = this.x + fx * mz[2] - fz * mz[0],
      z = this.z + fz * mz[2] + fx * mz[0];
    const y = this.eyeY + EYE + mz[1];
    // wer mit der Nase an der Mauer steht, feuert von dort, wo er steht
    if (this.solidAt(x, z, y)) {
      x = this.x;
      z = this.z;
    }
    const aim = kind === M_NADE ? null : this.aimAt(dx, dz);
    const sp = kind === M_NADE ? NADE_SPEED : kind === M_PLASMA ? PL_SPEED : RK_SPEED0;
    this.missiles.push({
      kind,
      x,
      y,
      z,
      vx: dx * sp + (kind === M_NADE ? this.pvx * 0.5 : 0),
      vy: kind === M_NADE ? NADE_UP : 0,
      vz: dz * sp + (kind === M_NADE ? this.pvz * 0.5 : 0),
      t: 0,
      life: kind === M_NADE ? NADE_FUSE : kind === M_PLASMA ? PL_LIFE : RK_LIFE,
      y0: y,
      ty: aim ? aim.y : y,
      td: aim ? Math.max(0.5, aim.t) : 1,
      s: 0,
      hit: null,
      seed: Math.random() * 6.283,
    });
    this.muzzle = kind === M_PLASMA ? 0.7 : 1;
    this.muzzleLat = mz[0];
    this.flashIdx = (this.flashIdx + 1 + Math.floor(Math.random() * 2)) % 3;
    if (kind === M_NADE) {
      this.shake = Math.min(1.6, this.shake + 0.3);
      this.sfx.grenade();
    } else if (kind === M_PLASMA) {
      this.shake = Math.min(1.2, this.shake + 0.06);
      this.sfx.plasma();
    } else {
      this.shake = Math.min(1.8, this.shake + 0.5);
      this.sfx.rocket();
      // Rückstrahl
      this.parts.burst(this.x - fx * 0.5, y, this.z - fz * 0.5, 8, [0.3, 0.28, 0.32], 2, 0.7, 0.09, 1.2, 0);
    }
  }

  private updateMissiles(dt: number): void {
    const A = this.arena;
    for (const m of this.missiles) {
      let left = dt;
      while (left > 0 && m.t < m.life) {
        let sp = Math.hypot(m.vx, m.vz);
        const h = Math.min(left, 0.2 / Math.max(5, sp));
        left -= h;
        m.t += h;
        if (m.kind === M_NADE) {
          m.vy -= NADE_GRAV * h;
          const nx = m.x + m.vx * h,
            nz = m.z + m.vz * h;
          let hit = false;
          if (this.solidAt(nx, m.z, m.y)) {
            m.vx = -m.vx * 0.5;
            hit = true;
          } else m.x = nx;
          if (this.solidAt(m.x, nz, m.y)) {
            m.vz = -m.vz * 0.5;
            hit = true;
          } else m.z = nz;
          m.y += m.vy * h;
          const gy = Math.max(A.groundAt(m.x, m.z), this.flood) + 0.1;
          if (m.y < gy) {
            m.y = gy;
            if (m.vy < -2) hit = true;
            m.vy = m.vy < -2 ? -m.vy * 0.42 : 0;
            m.vx *= 0.75;
            m.vz *= 0.75;
          }
          if (hit) {
            this.parts.burst(m.x, m.y, m.z, 3, SPARK, 2.4, 0.25, 0.035, 1.5);
            this.sfx.tink(1 / (1 + Math.hypot(this.x - m.x, this.z - m.z) * 0.12));
          }
        } else {
          if (m.kind === M_ROCKET && sp < RK_SPEED) {
            const k = Math.min(RK_SPEED, sp + RK_ACC * h) / sp;
            m.vx *= k;
            m.vz *= k;
            sp *= k;
          }
          m.s += sp * h;
          m.y = m.y0 + (m.ty - m.y0) * Math.min(1, m.s / m.td);
          const nx = m.x + m.vx * h,
            nz = m.z + m.vz * h;
          if (this.solidAt(nx, nz, m.y)) {
            m.life = m.t;
            break;
          }
          m.x = nx;
          m.z = nz;
        }
        for (const e of this.enemies) {
          if (!this.solidFoe(e)) continue;
          const ex = e.x - m.x,
            ez = e.z - m.z;
          const rr = e.def.hitR + 0.22;
          if (ex * ex + ez * ez > rr * rr) continue;
          if (Math.abs(e.y + e.def.fly + e.def.h * 0.5 - m.y) > e.def.h * 0.5 + 0.55) continue;
          m.hit = e;
          m.life = m.t;
          break;
        }
        // ein Versuchstank im Weg: was nicht über ihn hinwegfliegt, schlägt ins Glas
        if (m.t < m.life && this.tanks.length && m.y < TANK_Y1) {
          const tk = this.tankAt(m.x, m.z, 0.12);
          if (tk) {
            m.life = m.t;
            // der Plasmabolzen sprengt nichts: er ritzt nur das Glas
            if (m.kind === M_PLASMA) this.hitTank(tk, PL_DMG * this.armDmg);
          }
        }
      }
      if (m.t >= m.life) this.missileEnds(m);
      else if (m.kind === M_ROCKET) {
        // Rauchfahne und Funken aus dem Triebwerk
        if (Math.random() < dt * 60) this.parts.spawn(m.x, m.y, m.z, rand(-0.4, 0.4), rand(0.1, 0.7), rand(-0.4, 0.4), rand(0.5, 0.9), 0.09, [0.2, 0.18, 0.22], -0.6, 0);
        if (Math.random() < dt * 50) this.parts.spawn(m.x, m.y, m.z, -m.vx * 0.15 + rand(-1, 1), rand(-0.5, 1), -m.vz * 0.15 + rand(-1, 1), rand(0.12, 0.25), 0.04, FLAME[1], 4, 1);
      } else if (m.kind === M_PLASMA && Math.random() < dt * 22) {
        this.parts.spawn(m.x, m.y, m.z, rand(-0.5, 0.5), rand(-0.3, 0.6), rand(-0.5, 0.5), rand(0.12, 0.22), 0.035, WEAPONS.plasma.col, 0, 1);
      }
    }
    this.missiles = this.missiles.filter((m) => m.t < m.life);
  }

  /** Einschlag oder Ende der Zündschnur. */
  private missileEnds(m: Missile): void {
    const k = this.armDmg;
    if (m.kind === M_NADE) {
      this.explode(m.x, m.y + 0.25, m.z, NADE_R, NADE_DMG * k, NADE_PUSH, WEAPONS.launcher.col, 1);
    } else if (m.kind === M_ROCKET) {
      // Volltreffer: erst die Rakete selbst, dann der Krater
      if (m.hit) this.damage(m.hit, RK_HIT * k, 0, 0, m.x, m.y, m.z, true, true);
      this.explode(m.x, m.y, m.z, RK_R, RK_DMG * k, RK_PUSH, WEAPONS.rocket.col, 2);
    } else {
      const col = WEAPONS.plasma.col;
      const l = Math.hypot(m.vx, m.vz) || 1;
      if (m.hit) this.damage(m.hit, PL_DMG * k, (m.vx / l) * 0.3, (m.vz / l) * 0.3, m.x, m.y, m.z, true, true);
      this.parts.burst(m.x, m.y, m.z, 6, col, 3.2, 0.3, 0.045, 1.2);
      this.flashes.push({ x: m.x, y: m.y, z: m.z, radius: 2.6, col, t: 0, life: 0.12, ball: 0.22 });
      this.sfx.plasmaHit(1 / (1 + Math.hypot(this.x - m.x, this.z - m.z) * 0.1));
    }
  }

  /** Blitz-Kern: der Treffer springt auf die nächsten Monster über. */
  private chain(from: Enemy, fromY: number): void {
    const A = this.arena;
    const hit: Enemy[] = [from];
    const pts = [from.x, fromY, from.z];
    let cur = from;
    for (let j = 0; j < ARC_JUMPS; j++) {
      let next: Enemy | null = null;
      let bd = ARC_RANGE * ARC_RANGE;
      for (const e of this.enemies) {
        if (e.state === S_DYING || (e.state === S_SPAWN && e.t < 0.2) || hit.includes(e)) continue;
        const d2 = (e.x - cur.x) * (e.x - cur.x) + (e.z - cur.z) * (e.z - cur.z);
        if (d2 >= bd || !A.los(cur.x, cur.z, e.x, e.z, A.shot)) continue;
        bd = d2;
        next = e;
      }
      if (!next) break;
      hit.push(next);
      const ny = next.y + next.def.fly + next.def.h * 0.55;
      const l = Math.sqrt(bd) || 1;
      pts.push(next.x, ny, next.z);
      this.damage(next, 1, ((next.x - cur.x) / l) * 0.5, ((next.z - cur.z) / l) * 0.5, next.x, ny, next.z, true);
      // übergesprungene Treffer blitzen schwächer als der direkte
      next.flash = Math.min(next.flash, 0.55);
      cur = next;
    }
    if (pts.length > 3) {
      this.arcs.push({ pts, t: 0, life: 0.13 });
      this.flashes.push({ x: cur.x, y: pts[pts.length - 2], z: cur.z, radius: 3.4, col: CORES.arc.col, t: 0, life: 0.12, ball: 0 });
      this.sfx.zap();
    }
  }

  // ---------------------------------------------------------------- Frost, Spreng, Geister, Säge, Sog

  /** Lässt sich das Monster gerade treffen? Nicht im Zerfall, nicht im ersten Augenblick, kein aufgelöster Schemen. */
  private solidFoe(e: Enemy): boolean {
    if (e.state === S_DYING || (e.state === S_SPAWN && e.t < 0.2)) return false;
    return !(e.state === S_FADE && e.t > FADE_TIME * 0.4);
  }

  /**
   * Spreng-Kern: die Ladung geht am Einschlag hoch – Schaden und Rückstoß für alles im Umkreis,
   * Schilde zerspringen. Den Spieler trifft sie nicht.
   */
  private explode(x: number, y: number, z: number, R: number, dmg: number, push: number, col: RGB = CORES.blast.col, size = 0): void {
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
    if (this.tanks.length) this.burstTanks(x, z, R);
    if (this.shots.length) this.quell(x, z, R);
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

  /** Sperrfeuer: Sprengladungen, die eine nach der anderen hochgehen. */
  private updateFuses(dt: number): void {
    for (const f of this.fuses) {
      f.delay -= dt;
      if (f.delay <= 0) this.explode(f.x, f.y, f.z, BLAST_R * 1.15, BLAST_DMG + 1, BLAST_PUSH);
    }
    this.fuses = this.fuses.filter((f) => f.delay > 0);
  }

  /** Frost-Kern: was erstarrt gefallen ist, zersplittert – Schaden und Frost für die Umstehenden. */
  private updateShatters(dt: number): void {
    const A = this.arena;
    // Splitter, die dabei jemanden erledigen, hängen sich hinten an: die Kette läuft Bild für Bild weiter
    for (const s of this.shatters) {
      s.delay -= dt;
      if (s.delay > 0) continue;
      // die Splitter treffen die Nächsten
      const near: [Enemy, number][] = [];
      for (const e of this.enemies) {
        if (!this.solidFoe(e)) continue;
        const d = Math.hypot(e.x - s.x, e.z - s.z);
        if (d <= SHATTER_R + e.def.radius && A.los(s.x, s.z, e.x, e.z, A.shot)) near.push([e, d]);
      }
      near.sort((p, q) => p[1] - q[1]);
      for (const [e, d] of near.slice(0, SHATTER_MAX)) {
        const n = d || 1;
        e.chill = Math.max(e.chill, SHATTER_CHILL);
        this.damage(e, SHATTER_DMG, ((e.x - s.x) / n) * 0.5, ((e.z - s.z) / n) * 0.5, e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, true);
        e.flash = Math.min(e.flash, 0.55);
      }
      this.parts.burst(s.x, s.y, s.z, 16, ICE, 5.5, 0.5, 0.055, 2.2);
      this.parts.burst(s.x, s.y, s.z, 6, WHITE, 3.5, 0.35, 0.045, 2);
      this.flashes.push({ x: s.x, y: s.y, z: s.z, radius: 4.5, col: ICE, t: 0, life: 0.2, ball: 0 });
      this.rings.push({ x: s.x, z: s.z, radius: SHATTER_R, col: ICE, t: 0, life: 0.3, glow: 0 });
      this.sfx.icebreak(1 / (1 + Math.hypot(this.x - s.x, this.z - s.z) * 0.1));
    }
    this.shatters = this.shatters.filter((s) => s.delay > 0);
  }

  /** Geister-Kern: ein Gefallener kehrt als Geist zurück. kick = wie heftig er aus dem Leib fährt. */
  private haunt(x: number, y: number, z: number, kick = 2.6): void {
    if (this.wisps.length >= GHOST_MAX) return;
    const a = Math.random() * 6.283;
    this.wisps.push({ x, y, z, vx: Math.cos(a) * kick, vy: rand(2.4, 3.6), vz: Math.sin(a) * kick, t: 0, target: null, seed: a });
    this.sfx.wisp();
  }

  /** Die nächste Brut, die nicht schon genug Geister am Hals hat. */
  private ghostTarget(w: Wisp): Enemy | null {
    let best: Enemy | null = null;
    let bd = GHOST_RANGE * GHOST_RANGE;
    for (const e of this.enemies) {
      if (!this.solidFoe(e)) continue;
      const d2 = (e.x - w.x) * (e.x - w.x) + (e.z - w.z) * (e.z - w.z);
      if (d2 >= bd) continue;
      let due = 0;
      for (const o of this.wisps) if (o.target === e) due += GHOST_DMG;
      if (due >= e.hp + e.ward) continue;
      bd = d2;
      best = e;
    }
    return best;
  }

  private updateWisps(dt: number): void {
    const col = CORES.ghost.col;
    for (const w of this.wisps) {
      w.t += dt;
      if (w.t < 0.2) {
        // fährt erst aus dem Gefallenen auf
        w.vy -= 7 * dt;
      } else {
        let tg = w.target;
        if (tg && !this.solidFoe(tg)) tg = null;
        if (!tg) tg = w.target = this.ghostTarget(w);
        if (tg) {
          // jagt sein Ziel und wird dabei schneller – Mauern halten ihn nicht auf
          const dx = tg.x - w.x,
            dy = tg.y + tg.def.fly + tg.def.h * 0.55 - w.y,
            dz = tg.z - w.z;
          const d = Math.hypot(dx, dy, dz) || 0.001;
          const sp = Math.min(GHOST_SPEED, 4 + w.t * 16);
          const k = 1 - Math.exp(-10 * dt);
          w.vx += ((dx / d) * sp - w.vx) * k;
          w.vy += ((dy / d) * sp - w.vy) * k;
          w.vz += ((dz / d) * sp - w.vz) * k;
          if (d < tg.def.radius + 0.35) {
            w.t = GHOST_LIFE;
            this.parts.burst(w.x, w.y, w.z, 9, col, 3.2, 0.35, 0.05, 1.5);
            this.flashes.push({ x: w.x, y: w.y, z: w.z, radius: 3.2, col, t: 0, life: 0.16, ball: 0 });
            this.sfx.wispHit();
            // was ein Geist erlegt, kehrt nicht selbst wieder: sonst nähme die Kette kein Ende
            this.haunted = true;
            this.damage(tg, GHOST_DMG, (dx / d) * 0.4, (dz / d) * 0.4, w.x, w.y, w.z, true);
            this.haunted = false;
            continue;
          }
        } else {
          // niemand in Reichweite: er steigt auf und verweht
          const k = 1 - Math.exp(-3 * dt);
          w.vx -= w.vx * k;
          w.vz -= w.vz * k;
          w.vy += (0.9 - w.vy) * k;
        }
      }
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.z += w.vz * dt;
      if (Math.random() < dt * 34) this.parts.spawn(w.x + rand(-0.06, 0.06), w.y + rand(-0.06, 0.06), w.z + rand(-0.06, 0.06), 0, rand(-0.2, 0.3), 0, rand(0.2, 0.36), 0.05, [col[0] * 0.7, col[1] * 0.7, col[2] * 0.7], 0, 1);
    }
    this.wisps = this.wisps.filter((w) => w.t < GHOST_LIFE);
  }

  /** Hält eine Mauer – oder eine Kante, die zu hoch ist – ein Sägeblatt auf Höhe y auf? */
  private sawBlocked(x: number, z: number, y: number): boolean {
    const A = this.arena;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= A.w || cz >= A.h || A.shot[cz * A.w + cx] === 1) return true;
    return A.hasHeights && A.groundAt(x, z) > y - SAW_Y + 0.4;
  }

  /** Säge-Kern: wirft ein Sägeblatt in Richtung a. lat = seitlicher Versatz der feuernden Waffe. */
  private throwBlade(a: number, lat = 0): void {
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const y = this.y + SAW_Y;
    let x = this.x + dx * 0.45 - dz * lat * 0.6,
      z = this.z + dz * 0.45 + dx * lat * 0.6;
    // wer mit der Nase an der Mauer steht, wirft es von dort, wo er steht
    if (this.sawBlocked(x, z, y)) {
      x = this.x;
      z = this.z;
    }
    this.blades.push({ x, y, z, vx: dx * SAW_SPEED, vz: dz * SAW_SPEED, t: 0, life: SAW_LIFE, bounces: SAW_BOUNCES, cuts: SAW_CUTS, dmg: SAW_DMG + this.perks.heavy, hits: new Map(), seed: Math.random() * 6.283 });
  }

  private updateBlades(dt: number): void {
    const A = this.arena;
    const col = CORES.saw.col;
    // in kleinen Schritten, damit kein Blatt durch eine Mauer oder ein Irrlicht hindurchspringt
    const step = 0.2 / SAW_SPEED;
    for (const b of this.blades) {
      let left = dt;
      while (left > 0 && b.t < b.life) {
        const h = Math.min(left, step);
        left -= h;
        b.t += h;
        const nx = b.x + b.vx * h,
          nz = b.z + b.vz * h;
        let hit = false;
        if (this.sawBlocked(nx, b.z, b.y)) {
          b.vx = -b.vx;
          hit = true;
        } else b.x = nx;
        if (this.sawBlocked(b.x, nz, b.y)) {
          b.vz = -b.vz;
          hit = true;
        } else b.z = nz;
        if (hit) {
          // prallt ab – nach dem letzten Mal zerspringt es
          if (--b.bounces < 0) b.life = b.t;
          this.parts.burst(b.x, b.y, b.z, 6, SPARK, 3.2, 0.3, 0.04, 1.5);
          this.sfx.sawBounce(1 / (1 + Math.hypot(this.x - b.x, this.z - b.z) * 0.12));
        }
        // folgt dem Gelände: Treppen hinauf, über Kanten hinab
        if (A.hasHeights) b.y += clamp(A.groundAt(b.x, b.z) + SAW_Y - b.y, -8 * h, 8 * h);
        const l = Math.hypot(b.vx, b.vz) || 1;
        for (const e of this.enemies) {
          if (!this.solidFoe(e)) continue;
          const ex = e.x - b.x,
            ez = e.z - b.z;
          const rr = e.def.hitR + 0.24;
          if (ex * ex + ez * ez > rr * rr) continue;
          const cy = e.y + e.def.fly + e.def.h * 0.5;
          if (Math.abs(cy - b.y) > e.def.h * 0.5 + 0.45) continue;
          const last = b.hits.get(e);
          if (last !== undefined && b.t - last < SAW_REHIT) continue;
          b.hits.set(e, b.t);
          this.damage(e, b.dmg, (b.vx / l) * 0.45, (b.vz / l) * 0.45, b.x, b.y, b.z, true);
          // nach dem letzten Schnitt zerspringt es
          if (--b.cuts <= 0) {
            b.life = b.t;
            break;
          }
        }
        // am Glas eines Versuchstanks zerspringt es – und der Tank gleich mit
        if (b.t < b.life && this.tanks.length) {
          const tk = this.tankAt(b.x, b.z, 0.2);
          if (tk) {
            this.hitTank(tk, TANK_HP);
            b.life = b.t;
          }
        }
      }
      if (b.t >= b.life) {
        this.parts.burst(b.x, b.y, b.z, 8, col, 3, 0.35, 0.045, 1.5);
        this.parts.burst(b.x, b.y, b.z, 4, WHITE, 2, 0.25, 0.04, 1.5);
      } else if (Math.random() < dt * 46) {
        // Funkenspur
        this.parts.spawn(b.x, b.y - 0.12, b.z, -b.vx * 0.12 + rand(-0.8, 0.8), rand(0.4, 1.8), -b.vz * 0.12 + rand(-0.8, 0.8), rand(0.18, 0.32), 0.035, Math.random() < 0.5 ? SPARK : col, 7, 1);
      }
    }
    this.blades = this.blades.filter((b) => b.t < b.life);
  }

  /** Sog-Kern: reißt am Einschlag einen Schlund auf – oder füttert den, der dort schon offen ist. */
  private openVortex(x: number, z: number, size = 1): void {
    for (const v of this.vortices) {
      if (Math.hypot(v.x - x, v.z - z) > PULL_MERGE * v.size) continue;
      v.life = Math.max(v.life, Math.min(v.life + 0.45, v.t + PULL_LIFE));
      v.size = Math.min(1.45, Math.max(v.size, size) + 0.1);
      return;
    }
    const y = this.arena.groundAt(x, z);
    this.vortices.push({ x, y, z, t: 0, life: PULL_LIFE, tick: PULL_TICK * 0.5, size, seed: Math.random() * 6.283 });
    this.flashes.push({ x, y: y + 0.5, z, radius: 5, col: CORES.pull.col, t: 0, life: 0.3, ball: 0 });
    this.sfx.vortex(1 / (1 + Math.hypot(this.x - x, this.z - z) * 0.08));
  }

  private updateVortices(dt: number): void {
    const A = this.arena;
    const col = CORES.pull.col;
    for (const v of this.vortices) {
      v.t += dt;
      const end = v.t >= v.life;
      const R = PULL_R * v.size,
        inner = PULL_CORE * v.size;
      v.tick -= dt;
      const bite = v.tick <= 0;
      if (bite) v.tick += PULL_TICK;
      for (const e of this.enemies) {
        if (e.state === S_DYING || e.state === S_SPAWN) continue;
        const dx = v.x - e.x,
          dz = v.z - e.z;
        const d = Math.hypot(dx, dz);
        if (d > R + e.def.radius || Math.abs(e.y - v.y) > 1.6 || !A.los(v.x, v.z, e.x, e.z, A.shot)) continue;
        const n = d || 1;
        const lord = e.type === 'lord';
        if (!lord && !end && d > 0.2) {
          // schwere Brocken zieht er langsamer; am Rand zerrt er schwächer als in der Mitte
          const f = PULL_FORCE * (0.35 + 0.65 * Math.min(1, e.def.knock / 3.2)) * (0.4 + 0.6 * (1 - d / (R + e.def.radius)));
          e.kx += (dx / n) * f * dt;
          e.kz += (dz / n) * f * dt;
        }
        if (d > inner + e.def.radius || !this.solidFoe(e)) continue;
        const cy = e.y + e.def.fly + e.def.h * 0.5;
        if (end) {
          // er fällt in sich zusammen: ein letzter Schlag, der alles wieder auseinanderwirft
          if (!lord) {
            e.kx -= (dx / n) * 3.5;
            e.kz -= (dz / n) * 3.5;
          }
          this.damage(e, PULL_END, 0, 0, e.x, cy, e.z, true);
          e.flash = Math.min(e.flash, 0.6);
        } else if (bite) {
          this.damage(e, 1, 0, 0, e.x, cy, e.z, true);
          e.flash = Math.min(e.flash, 0.4);
        }
      }
      const near = Math.hypot(v.x - this.x, v.z - this.z) < 20;
      if (end) {
        this.parts.burst(v.x, v.y + 0.5, v.z, 22, col, 5.5, 0.5, 0.055, 2);
        this.parts.burst(v.x, v.y + 0.5, v.z, 7, WHITE, 3, 0.35, 0.045, 2);
        this.flashes.push({ x: v.x, y: v.y + 0.5, z: v.z, radius: 6, col, t: 0, life: 0.28, ball: 0.45 });
        this.rings.push({ x: v.x, z: v.z, radius: inner * 1.7, col, t: 0, life: 0.3, glow: 0 });
        this.sfx.vortexEnd(1 / (1 + Math.hypot(this.x - v.x, this.z - v.z) * 0.08));
      } else if (near) {
        // Staub, der mit Drall hineinstürzt
        for (let k = dt * 80; k > Math.random(); k--) {
          const a = Math.random() * 6.283,
            rr = R * rand(0.4, 1);
          const sp = rr / 0.42;
          const c = Math.cos(a),
            s = Math.sin(a);
          const j = rand(0.6, 1.2);
          this.parts.spawn(v.x + c * rr, v.y + rand(0.05, 1.1), v.z + s * rr, (-c - s * 0.55) * sp, 0, (-s + c * 0.55) * sp, 0.4, 0.045, [col[0] * j, col[1] * j, col[2] * j], 0, 1);
        }
      }
    }
    this.vortices = this.vortices.filter((v) => v.t < v.life);
  }

  /** Ein Strahl vom Spieler aus, der alles auf seiner Bahn trifft (für den Splitterkranz). */
  private lance(a: number, range: number, dmg: number, col: RGB): void {
    const A = this.arena;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const y = this.y + 0.5;
    const wallT = A.rayLevel(this.x, this.z, y, dx, dz, range);
    const farT = A.hasHeights ? A.ray(this.x, this.z, dx, dz, range, A.shot) : wallT;
    for (const e of this.enemies) {
      const t = this.rayHit(e, dx, dz, farT);
      if (t >= 0) this.damage(e, dmg, dx, dz, this.x + dx * t, e.y + e.def.fly + e.def.h * 0.5, this.z + dz * t, true);
    }
    this.tracers.push({ ax: this.x + dx * 0.3, ay: y, az: this.z + dz * 0.3, bx: this.x + dx * wallT, by: y, bz: this.z + dz * wallT, t: 0, life: 0.16, col, w: 0.024 });
  }

  /**
   * Kern-Entladung: mit geladenem Kern nimmt die Entladung dessen Wesen an. Das kommt zur
   * Schockwelle hinzu – die bleibt, was sie ist: der Notausgang.
   */
  private nova(core: CoreKind, lv: number, R: number): void {
    const A = this.arena;
    const col = CORES[core].col;
    const a0 = Math.random() * 6.283;
    /** freie Stelle in Richtung a, höchstens d entfernt und vom Spieler aus zu sehen */
    const spot = (a: number, d: number): [number, number] => {
      const dx = Math.cos(a),
        dz = Math.sin(a);
      const t = Math.max(0.3, Math.min(d, A.ray(this.x, this.z, dx, dz, d, A.shot) - 0.4));
      return [this.x + dx * t, this.z + dz * t];
    };
    const reach = (e: Enemy, d: number): boolean => this.solidFoe(e) && Math.hypot(e.x - this.x, e.z - this.z) < d && A.los(this.x, this.z, e.x, e.z, A.shot);
    switch (core) {
      case 'split': {
        // Splitterkranz: Splitter nach allen Seiten, weit über die Welle hinaus
        const n = 14 + lv * 2;
        for (let i = 0; i < n; i++) this.lance(a0 + (i / n) * 6.283, R + 5, 2 + this.perks.heavy, col);
        break;
      }
      case 'arc': {
        // Gewitter: Blitze schlagen in die Nächsten ein, die die Welle überlebt haben, und springen weiter
        const hit = this.enemies.filter((e) => reach(e, R + 6)).sort((p, q) => Math.hypot(p.x - this.x, p.z - this.z) - Math.hypot(q.x - this.x, q.z - this.z));
        for (const e of hit.slice(0, 1 + lv)) {
          if (e.state === S_DYING) continue;
          const ey = e.y + e.def.fly + e.def.h * 0.55;
          this.arcs.push({ pts: [this.x, this.y + 0.9, this.z, e.x, ey, e.z], t: 0, life: 0.2 });
          this.damage(e, 2, 0, 0, e.x, ey, e.z, true);
          this.chain(e, ey);
        }
        this.sfx.zap();
        break;
      }
      case 'burn': {
        // Feuersturm: alles ringsum fängt Feuer, weit über die Welle hinaus
        for (const e of this.enemies) if (reach(e, R + 3.5)) e.burn = Math.max(e.burn, BURN_TIME * 1.3);
        for (let i = 0; i < 46; i++) {
          const a = Math.random() * 6.283,
            d = rand(0.8, R + 3.5);
          const [x, z] = spot(a, d);
          this.parts.spawn(x, A.groundAt(x, z) + 0.05, z, rand(-0.4, 0.4), rand(1.2, 3.2), rand(-0.4, 0.4), rand(0.45, 0.9), 0.08, FLAME[i % 3], -1.4, 1);
        }
        break;
      }
      case 'frost': {
        // Frostnova: auch wer jenseits der Welle steht, erstarrt – und zersplittert, wenn er so fällt
        for (const e of this.enemies) if (reach(e, R + 3.5)) e.chill = Math.max(e.chill, NOVA_CHILL);
        this.rings.push({ x: this.x, z: this.z, radius: R + 3.5, col: ICE, t: -0.05, life: 0.5, glow: 0.6 });
        this.sfx.frost();
        break;
      }
      case 'blast': {
        // Sperrfeuer: ein Kranz aus Sprengladungen knapp jenseits der Welle, reihum gezündet
        const n = 5 + lv;
        for (let i = 0; i < n; i++) {
          const [x, z] = spot(a0 + (i / n) * 6.283, R + 1.2);
          this.fuses.push({ x, y: A.groundAt(x, z) + 0.5, z, delay: 0.08 + i * 0.04 });
        }
        break;
      }
      case 'ghost':
        // Geistersturm: eine Schar Geister fährt aus – zu denen, die die Welle ohnehin freisetzt
        for (let i = 0; i < 3 + lv; i++) this.haunt(this.x, this.y + 0.7, this.z, 4.5);
        break;
      case 'saw': {
        // Sägenkranz: Blätter nach allen Seiten
        const n = 6 + lv;
        for (let i = 0; i < n; i++) this.throwBlade(a0 + (i / n) * 6.283);
        break;
      }
      case 'pull':
        // Mahlstrom: drei große Schlünde ringsum reißen fort, was nachrückt
        for (let i = 0; i < 3; i++) {
          const [x, z] = spot(a0 + i * 2.094, R + 0.8);
          this.openVortex(x, z, 1.3);
        }
        break;
    }
  }

  /**
   * Entladung: zündet den Rausch als Schockwelle. Je höher das Level, desto
   * größer und stärker – danach beginnt der Rausch von vorn. Kills durch die
   * Welle heizen sofort wieder auf.
   */
  private discharge(): void {
    if (this.dead) return;
    if (!this.canDischarge) {
      this.sfx.denied();
      return;
    }
    const lv = this.level;
    // mit geladenem Kern nimmt die Entladung dessen Farbe und Wesen an
    const core = this.core;
    const col = core ? CORES[core].col : LEVEL_COLORS[lv];

    this.overdrive = 0;
    // Nachhall: der halbe Rausch bleibt stehen
    this.heat = this.perks.echo ? this.heat * 0.5 : 0;
    this.level = levelOf(this.heat);
    this.sinceKill = 0;
    this.dischargeCool = DISCHARGE_COOL;
    this.discharges++;
    this.tipT = 0;
    // kurz unverwundbar: die Welle ist auch der Notausgang
    this.iframes = Math.max(this.iframes, 0.5);

    // Punkte zählen noch mit dem alten Level; Level-Einblendungen bleiben stumm
    this.quiet = true;
    this.killMul = lv;
    // Frosthauch: was die Welle erfasst, erstarrt – mit dem Frost-Kern erst recht
    const R = dischargeRadius(lv);
    this.shock(R, DISCHARGE_DMG[lv], 8 + lv * 1.6, col, 70, Math.max(this.perks.chill ? CHILL_TIME : 0, core === 'frost' ? NOVA_CHILL : 0));
    if (core) {
      this.nova(core, lv, R);
      this.novas++;
    }
    this.quiet = false;
    this.killMul = 0;

    this.shake = Math.min(2.5, this.shake + 1.2 + lv * 0.2);
    this.screenFlash = Math.max(this.screenFlash, 0.08 + lv * 0.015);
    this.kicks[0] = this.kicks[1] = 2.4;
    this.muzzle = 0;
    this.popup = core ? CORES[core].nova + '!' : 'ENTLADUNG!';
    this.popupCol = col;
    this.popupT = core ? 1.4 : 1.1;
    this.sfx.discharge(lv);
  }

  /**
   * Schockwelle um den Spieler: Schaden und Rückstoß für alles in Sicht, Geschosse verpuffen.
   * Kern der Entladung – und von Vergeltung, Phönix und Lebenslicht. sparks = Zahl der Funken,
   * chill = so lange erstarrt, was getroffen wird (Frosthauch).
   */
  private shock(R: number, dmg: number, push: number, col: RGB, sparks: number, chill = 0): void {
    const A = this.arena;
    for (const e of this.enemies) {
      if (e.state === S_DYING) continue;
      const dx = e.x - this.x,
        dz = e.z - this.z;
      const d = Math.hypot(dx, dz) || 0.001;
      if (d > R + e.def.radius || !A.los(this.x, this.z, e.x, e.z, A.shot)) continue;
      // wer überlebt, wird weggeschleudert und aus dem Angriff gerissen – nur der Fürst steht wie ein Fels
      if (e.type !== 'lord') {
        const p = push * (0.3 + 0.7 * Math.min(1, e.def.knock / 3.2));
        e.kx += (dx / d) * p;
        e.kz += (dz / d) * p;
        if (e.state === S_WINDUP || e.state === S_LEAP) {
          // auch den Häscher holt die Welle aus dem Satz
          e.state = S_CHASE;
          e.t = 0;
          e.leapT = 0;
          e.cool = e.type === 'leaper' ? 1.2 : 0.5;
        }
      }
      // erst erstarrt es, dann trifft die Welle: so zersplittert mit dem Frost-Kern auch, was sie erschlägt
      if (chill > 0) e.chill = Math.max(e.chill, chill);
      this.damage(e, dmg, 0, 0, e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, true, true);
      // alle Getroffenen blitzen gleichzeitig – gedämpft, sonst wird das Bild weiß
      e.flash = Math.min(e.flash, 0.5);
      if (chill > 0 && e.state !== S_DYING) {
        this.parts.burst(e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, 6, FROST, 1.6, 0.5, 0.045, 0.5);
      }
    }
    for (const s of this.shots) if (Math.hypot(s.x - this.x, s.z - this.z) < R) s.life = 0;
    for (const s of this.globs) {
      if (s.done || Math.hypot(s.x - this.x, s.z - this.z) >= R) continue;
      s.done = true;
      this.parts.burst(s.x, s.y, s.z, 10, BILE, 3, 0.4, 0.05, 1);
    }
    // ... und die Versuchstanks ringsum bersten
    if (this.tanks.length) this.burstTanks(this.x, this.z, R);

    // Wucht
    this.rings.push({ x: this.x, z: this.z, radius: R, col, t: 0, life: 0.45, glow: 1.25 });
    this.rings.push({ x: this.x, z: this.z, radius: R * 0.7, col: WHITE, t: -0.07, life: 0.38, glow: 0 });
    for (let i = 0; i < sparks; i++) {
      const a = (i / sparks) * 6.283 + rand(-0.05, 0.05);
      const sp = R * rand(2.2, 3.1);
      const k = rand(0.6, 1.2);
      this.parts.spawn(
        this.x + Math.cos(a) * 0.5,
        this.y + rand(0.08, 0.5),
        this.z + Math.sin(a) * 0.5,
        Math.cos(a) * sp,
        rand(0, 1.6),
        Math.sin(a) * sp,
        rand(0.22, 0.4),
        0.055,
        i & 3 ? [col[0] * k, col[1] * k, col[2] * k] : WHITE,
        3,
        1,
      );
    }
  }

  /** breaker = Druckwelle oder Explosion: zerschlägt einen Schild und trifft trotzdem. */
  private damage(e: Enemy, dmg: number, dx: number, dz: number, hx: number, hy: number, hz: number, byPlayer: boolean, breaker = false): void {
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
    e.hp -= dmg;
    e.flash = 1;
    e.kx += dx * e.def.knock;
    e.kz += dz * e.def.knock;
    // wer auf eine Rotte schießt, hat sie am Hals
    if (byPlayer) {
      if (e.escort && e.lead) this.rally(e.lead);
      else if (e.pack && e.packT >= 0) this.rally(e);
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
    if (e.lives > 0 && !breaker && !this.rend && e.burn <= 0 && this.slowOf(e) >= 1) this.collapse(e, byPlayer);
    else this.kill(e, byPlayer);
  }

  /**
   * Der Wiedergänger fällt unter Kugeln: er sackt zu einem Haufen Gebein zusammen. Wer den nicht
   * zerschlägt, hat ihn gleich wieder vor sich. Noch kein Kill – nur der Rausch bekommt seinen
   * Teil, damit die Kette nicht reißt.
   */
  private collapse(e: Enemy, byPlayer: boolean): void {
    const d = e.def;
    e.lives--;
    e.state = S_DOWN;
    e.t = 0;
    // (unter Morsch genügt auch beim Gebein ein Treffer)
    e.hp = this.mutator === 'brittle' ? 1 : DOWN_HP;
    e.flash = 1;
    e.vx = e.vz = 0;
    e.kx *= 0.3;
    e.kz *= 0.3;
    e.ward = 0;
    e.daze = 0;
    e.frenzy = 0;
    this.parts.burst(e.x, e.y + d.h * 0.45, e.z, 14, d.gore, 3.2, 0.7, 0.06, 2.6, 0.3);
    this.parts.burst(e.x, e.y + 0.1, e.z, 6, DUST, 2, 0.5, 0.05, 2, 0.2);
    this.sfx.bones(this.volAt(e.x, e.z));
    if (byPlayer) this.addHeat(d.heat * 0.5);
  }

  /** Das Gebein fügt sich wieder zusammen: der Wiedergänger steht auf – ein Mal. */
  private arise(e: Enemy): void {
    e.state = S_SPAWN;
    e.t = 0;
    e.spawnT = RISE_TIME;
    e.hp = this.mutator === 'brittle' ? 1 : e.def.hp;
    e.cool = 0.4;
    e.track = Math.min(e.track, 0);
    this.risen++;
    this.parts.burst(e.x, e.y + 0.3, e.z, 12, GRAVE, 2.4, 0.6, 0.05, 2.5);
    this.flashes.push({ x: e.x, y: e.y + 0.5, z: e.z, radius: 3.5, col: GRAVE, t: 0, life: 0.3, ball: 0 });
    this.sfx.arise(this.volAt(e.x, e.z));
  }

  private kill(e: Enemy, byPlayer: boolean): void {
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
    const cy = e.y + d.fly + d.h * 0.5;
    const lord = e.type === 'lord';
    const big = e.type === 'brute' || lord;
    this.parts.burst(e.x, cy, e.z, big ? 70 : d.minor ? 10 : 22, d.gore, big ? 5.5 : 4, 0.9, big ? 0.09 : 0.065, 2.6);
    this.parts.burst(e.x, cy, e.z, big ? 14 : 5, WHITE, 3, 0.35, 0.05, 2);
    const splats = big ? 5 : d.minor ? 1 : 2;
    for (let i = 0; i < splats; i++) {
      this.addDecal(e.x + rand(-0.5, 0.5) * d.w, e.z + rand(-0.5, 0.5) * d.w, rand(0.45, 0.95) * (big ? 1.5 : 1), d.gore);
    }
    this.flashes.push({ x: e.x, y: cy, z: e.z, radius: big ? 7 : 3.6, col: d.gore, t: 0, life: big ? 0.45 : 0.22, ball: 0 });
    this.spurt(e.x, cy, e.z, big ? 2.2 : d.minor ? 0.45 : 1, d.gore);
    this.sfx.kill(big);
    if (e.type === 'imp') this.sfx.squeak(this.volAt(e.x, e.z));
    else if (e.type === 'bat') this.sfx.batDie(this.volAt(e.x, e.z));

    if (e.type === 'bloater') this.blasts.push({ x: e.x, y: e.y, z: e.z, delay: 0.1, byPlayer });
    // fällt das Klageweib, verstummen ihre Schreie
    if (e.type === 'banshee') for (const s of this.shots) if (s.owner === e) s.life = 0;
    const flayer = e.type === 'flayer';
    if (flayer) {
      // der Schinder platzt wie ein nasser Sack
      this.parts.burst(e.x, cy, e.z, 34, GORY, 5, 1, 0.075, 2.8);
      this.addDecal(e.x, e.z, 1.5, d.gore);
      this.shake = Math.min(2.5, this.shake + 0.5);
    }
    // Gallerte zerplatzen in kleinere – die schlüpfen erst im nächsten Augenblick, damit dieselbe
    // Explosion oder Druckwelle sie nicht gleich mit erwischt
    const child = SPLIT[e.type];
    if (child) {
      this.hatch.push({ type: child, x: e.x, z: e.z, burn: e.burn, chill: e.chill, frenzy: e.frenzy, toxic: e.toxic, seed: Math.random() * 6.283 });
      this.sfx.squelch(child === 'slimeS');
    }
    // ein giftiger Gallert hinterlässt, was er aufgesogen hat
    const pool = e.toxic ? TOXIC_POOL[e.type] : undefined;
    if (pool && this.pool(e.x, e.z, e.y, pool[0], pool[1])) this.parts.burst(e.x, e.y + 0.15, e.z, 14, BILE, 3, 0.5, 0.05, 3, 0.4);
    // Frost-Kern: wer erstarrt fällt, zersplittert im nächsten Augenblick
    if (this.core === 'frost' && !lord && (e.chill > 0 || this.frost > 0)) this.shatters.push({ x: e.x, y: cy, z: e.z, delay: SHATTER_DELAY });
    // Geister-Kern: was der Spieler erlegt, kehrt als Geist zurück
    if (byPlayer && this.core === 'ghost' && !lord && !this.haunted) this.haunt(e.x, cy, e.z);
    const thief = e.type === 'thief';
    if (thief) {
      // der Sack platzt: Gold regnet
      this.parts.burst(e.x, cy, e.z, 40, GOLD, 5.5, 1, 0.055, 4);
      this.parts.burst(e.x, cy, e.z, 14, WHITE, 3.5, 0.6, 0.045, 3);
      this.flashes.push({ x: e.x, y: cy, z: e.z, radius: 8, col: GOLD, t: 0, life: 0.45, ball: 0.7 });
      if (byPlayer) {
        this.thiefKills++;
        this.popup = 'BEUTE!';
        this.popupCol = GOLD;
        this.popupT = 1.8;
        this.sfx.jackpot();
      }
    }
    if (lord) this.lordFalls();
    const elite = e.mark !== null;
    if (e.mark) this.markFalls(e, e.mark, big);

    if (byPlayer) {
      this.kills++;
      if (this.sealNow > 0) this.chargeSeal();
      const mul = this.killMul || this.level;
      // Gezeichnete sind das Dreifache wert
      this.score += Math.round(d.score * mul * this.greed * (elite ? 3 : 1));
      if (elite) this.eliteKills++;
      if (stooped) {
        // im Sturz abgefangen: das zählt doppelt – und steht kurz im Bild
        this.score += Math.round(d.score * mul * this.greed);
        this.stoopsShot++;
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
        this.vampCool = 1 / this.perks.vamp;
        this.healFlash = 1;
      }
      // Kills durch die Entladung heizen nur halb so stark auf – sie soll etwas kosten
      this.addHeat((this.killMul ? d.heat * 0.5 : d.heat) * (elite ? 2 : 1) * (this.mutator === 'hunt' ? 2 : 1));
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
      const heartCool = (HEART_COOL + this.wave * HEART_COOL_WAVE) / loot;
      if (lord) {
        // seine Beute fällt erst, wenn er zerborsten ist (siehe lordDying)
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
    if (e.type === 'ringer') this.hush(e, tolling);
    if (e.pack) this.scatter(e, byPlayer);
  }

  /** Ein Gezeichneter fällt: sein Mal entlädt sich. */
  private markFalls(e: Enemy, mark: Mark, big: boolean): void {
    const A = this.arena;
    const col = MARKS[mark].col;
    this.parts.burst(e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, 24, col, 5, 0.8, 0.06, 2);
    this.rings.push({ x: e.x, z: e.z, radius: 2.2, col, t: 0, life: 0.35, glow: 0.7 });
    if (mark === 'brood') {
      // die Brut schlüpft: Irrlichter, die sofort ausschwärmen
      const n = big ? 6 : 3;
      for (let i = 0; i < n; i++) {
        const a = e.seed + (i / n) * 6.283;
        const x = e.x + Math.cos(a) * 0.45,
          z = e.z + Math.sin(a) * 0.45;
        const s = A.isSolid(x, z) ? this.spawn('skull', e.x, e.z) : this.spawn('skull', x, z);
        s.spawnT = 0.4;
        s.kx = Math.cos(a) * 4;
        s.kz = Math.sin(a) * 4;
      }
    } else if (mark === 'hex') {
      // der Fluch bricht nach allen Seiten aus
      const n = big ? 12 : 8;
      for (let i = 0; i < n; i++) this.curse(e, e.seed + (i / n) * 6.283, 4.2, 7);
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
  private offer(why: 'lord' | 'altar' = 'lord'): void {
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

  private addHeat(v: number): void {
    this.heat = Math.min(1, this.heat + v);
    this.sinceKill = 0;
    const lv = levelOf(this.heat);
    if (lv > this.level) {
      this.level = lv;
      this.bestLevel = Math.max(this.bestLevel, lv);
      if (lv >= DISCHARGE_LEVEL && !this.tipShown) {
        this.tipShown = true;
        this.tipT = 5;
      }
      if (this.quiet) return;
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
    this.pickups.push({ x, y: this.arena.groundAt(x, z) + 0.28, z, kind, core, t: 0, ttl: 16, orbit: false, homing: false });
  }

  /**
   * Reihum, damit man alle Kerne zu sehen bekommt – nie zweimal derselbe hintereinander. Was erst
   * mit einer späteren Welle dazukommt (`from`), mischt sich dann in den laufenden Beutel.
   */
  private nextCore(): CoreKind {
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
    if (this.souls < this.soulGoal || this.dead || this.boonWaiting || !this.perkLeft) return;
    this.souls -= this.soulGoal;
    this.boonsDue++;
    this.soulGoal = soulCost(this.boonsDue, this.diff);
    const al = this.arena.def.altar;
    const ay = this.arena.baseAt(al.x, al.z);
    this.pickups.push({ x: al.x, y: ay + ALTAR_Y + 0.3, z: al.z, kind: 'boon', core: 'split', t: 0, ttl: 1e9, orbit: true, homing: false });
    this.popup = 'SEGEN AM ALTAR!';
    this.popupCol = SOUL;
    this.popupT = 2.4;
    this.flashes.push({ x: al.x, y: ay + 1.4, z: al.z, radius: 9, col: SOUL, t: 0, life: 0.7, ball: 0.8 });
    this.parts.burst(al.x, ay + 1.4, al.z, 30, SOUL, 3.5, 0.9, 0.05, 2.5);
    this.sfx.boon();
  }

  /** Zu jeder Welle erscheint ein Kern über dem Altar; ein liegengebliebener wird ersetzt. */
  private altarCore(): void {
    const al = this.arena.def.altar;
    this.pickups = this.pickups.filter((p) => !(p.orbit && p.kind === 'core'));
    const kind = this.nextCore();
    const c = CORES[kind];
    const ay = this.arena.baseAt(al.x, al.z);
    this.pickups.push({ x: al.x, y: ay + ALTAR_Y, z: al.z, kind: 'core', core: kind, t: 0, ttl: 1e9, orbit: true, homing: false });
    this.bannerSub = 'KERN AM ALTAR: ' + c.name;
    this.bannerSubCol = c.col;
    this.flashes.push({ x: al.x, y: ay + 1.1, z: al.z, radius: 9, col: c.col, t: 0, life: 0.7, ball: 0.8 });
    this.parts.burst(al.x, ay + 1.1, al.z, 26, c.col, 3.5, 0.8, 0.05, 2.5);
    this.sfx.coreSpawn();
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
  private spurt(x: number, y: number, z: number, amt: number, col: RGB, own = false, fine = false): void {
    if (this.spatter.length < 24) this.spatter.push({ x, y, z, amt, col, own, fine });
  }

  private addDecal(x: number, z: number, size: number, col: RGB): void {
    // in der Glut bleibt kein Fleck liegen
    if (this.arena.isSolid(x, z) || this.arena.inLava(x, z)) return;
    // ... im Wasser auch nicht, und über Stufen und Kanten hinge er in der Luft
    const y = this.arena.levelAt(x, z, size * 0.4);
    if (Number.isNaN(y)) return;
    if (this.decals.length >= 150) this.decals.shift();
    this.decals.push({ x, y, z, size, rot: Math.random() * 6.283, spr: Math.floor(Math.random() * 3), col, t: 0 });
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
    dmg *= (1 + WRATH_DMG * this.wrath) * this.toll;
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
      this.shock(2.4 + 0.6 * n, 1 + 2 * n, 9, PERKS.thorn.col, 30);
    }
  }

  /** Die Glut verbrennt den Spieler. Kein Treffer von außen: keine Unverwundbarkeit, kein Richtungspfeil. */
  private scorch(): void {
    if (this.dead) return;
    this.hp -= LAVA_DMG * this.toll;
    this.scorches++;
    this.addSear(LAVA_SEAR);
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

  /** Die Flut zehrt am Spieler – wie die Glut kein Treffer von außen. */
  private drown(): void {
    if (this.dead) return;
    this.hp -= FLOOD_DMG * this.toll;
    this.drownings++;
    this.hurtFlash = Math.max(this.hurtFlash, 0.45);
    this.shake = Math.min(2.5, this.shake + 0.35);
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * 6.283;
      this.parts.spawn(this.x + Math.cos(a) * 0.3, this.flood + 0.03, this.z + Math.sin(a) * 0.3, Math.cos(a) * rand(0.3, 1.2), rand(1.2, 2.8), Math.sin(a) * rand(0.3, 1.2), rand(0.3, 0.6), 0.05, TIDE, 5, 1);
    }
    this.sfx.drown();
    if (this.hp <= 0) this.die();
  }

  private die(): void {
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
    this.choice = null;
    this.choiceT = 0;
    this.sfx.death();
  }

  /** Dem Tod entkommen (Phönix, Lebenslicht): halbes Leben und eine Schockwelle, die Luft verschafft. */
  private rise(col: RGB, text: string): void {
    this.revives++;
    this.hp = Math.ceil(this.maxHp * 0.5);
    this.iframes = 2.2;
    this.shock(6.5, 10, 14, col, 90);
    this.popup = text;
    this.popupCol = col;
    this.popupT = 2.2;
    this.screenFlash = 0.3;
    this.hurtFlash = 0;
    this.shake = 2.2;
    // was gerade an einem zehrt, lässt kurz los
    this.lavaT = -1;
    this.tideT = -1;
    this.blazeT = -1;
    this.sear = 0;
    this.ablaze = false;
  }

  // ---------------------------------------------------------------- Monster

  /** Eine Art der neuen Brut taucht zum ersten Mal in dieser Partie auf: kurz vorstellen. */
  private meet(type: EType): void {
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
  private learn(key: Lesson, quiet = false): boolean {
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

  spawn(type: EType, x: number, z: number): Enemy {
    const def = ENEMIES[type];
    this.spawnLog[type] = (this.spawnLog[type] ?? 0) + 1;
    const e: Enemy = {
      type,
      def,
      x,
      y: this.arena.groundAt(x, z),
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      kx: 0,
      kz: 0,
      hp: def.hp,
      state: S_SPAWN,
      t: 0,
      anim: Math.random() * 3,
      flash: 0,
      cool:
        type === 'spitter'
          ? rand(0.6, 1.6)
          : type === 'toad'
            ? rand(1, 2.2)
            : type === 'ringer'
              ? rand(2, 3)
              : type === 'leaper'
                ? rand(0.5, 1.3)
                : type === 'basilisk'
                  ? rand(1.2, 2.4)
                  : type === 'banshee'
                    ? rand(1.5, 3)
                    : type === 'pyro'
                      ? rand(0.5, 1.4)
                      : type === 'bat'
                        ? rand(BAT_FIRST0, BAT_FIRST1)
                        : 0,
      burn: 0,
      sink: 0,
      detour: 0,
      chill: 0,
      seed: Math.random() * 6.283,
      gone: false,
      spawnT: SPAWN_TIME,
      dieT: type === 'bat' ? BAT_FALL : DIE_TIME,
      dashHit: 0,
      mark: null,
      ward: 0,
      wardFlash: 0,
      maxHp: def.hp,
      act: 0,
      actN: 0,
      volley: 0,
      aim: 0,
      blind: 0,
      near: 0,
      frenzy: 0,
      leapX: 0,
      leapZ: 0,
      leapT: 0,
      leapD: 1,
      struck: false,
      fuse: type === 'wraith' ? rand(1.4, 2.8) : type === 'flayer' ? rand(1.5, 3.5) : 0,
      acid: 0,
      toxic: false,
      daze: 0,
      jolt: 0,
      swept: null,
      banner: null,
      pack: null,
      packT: 0,
      lead: null,
      escort: false,
      laserT: 0,
      track: -FRESH_SCENT,
      senseT: Math.random() * SENSE_EVERY,
      lives: type === 'revenant' ? 1 : 0,
      veil: 0,
      wheel: Math.random() < 0.5 ? 1 : -1,
      wheelT: 0,
    };
    // Morsch: alles zerfällt beim ersten Treffer – nur Koloss und Schinder (und der Langfinger) halten ein paar mehr aus
    if (this.mutator === 'brittle' && type !== 'lord') e.hp = type === 'brute' || type === 'flayer' ? Math.ceil(def.hp / 5) : type === 'thief' ? 3 : 1;
    else if (this.mutator === 'powder' && type === 'bloater') e.hp = POWDER_HP;
    this.meet(type);
    this.enemies.push(e);
    // (Blutschwingen erscheinen hoch oben und senken sich herab)
    if (type === 'bat') this.roost(e);
    this.parts.burst(x, e.y + def.fly + def.h * 0.5, z, 8, def.gore, 1.6, 0.5, 0.05, 2.2);
    // (ein Rudel Wichte kündigt sich nicht mit Grollen an – es keckert; ein Schwarm flattert)
    if (type === 'imp') this.sfx.chitter(this.volAt(x, z));
    else if (type === 'bat') this.sfx.flutter(this.volAt(x, z));
    else this.sfx.spawn();
    return e;
  }

  /** Zeichnet ein Monster: es trägt fortan ein Mal (zufällig, wenn keins genannt ist). */
  brand(e: Enemy, mark: Mark = MARK_IDS[Math.floor(Math.random() * MARK_IDS.length)]): void {
    if (e.type === 'lord' || e.type === 'thief' || e.def.minor) return;
    e.mark = mark;
    // der Schild wächst mit dem Zorn; ein Koloss trägt einen dickeren
    if (mark === 'shield') e.ward = 4 + Math.min(4, this.bossKills) + (e.type === 'brute' ? 6 : 0);
    e.spawnT = 0.8;
    const col = MARKS[mark].col;
    this.parts.burst(e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, 14, col, 2.5, 0.6, 0.05, 2.2);
    this.flashes.push({ x: e.x, y: e.y + e.def.fly + e.def.h * 0.5, z: e.z, radius: 4, col, t: 0, life: 0.4, ball: 0 });
  }

  // ---------------------------------------------------------------- Fürst

  /** Der Fürst erscheint – möglichst mit freier Sicht auf den Spieler, damit man ihn kommen sieht. */
  spawnBoss(): void {
    const n = ++this.bossCount;
    const p = this.arena.randomTall(this.x, this.z, 5.5, 9);
    const e = this.spawn('lord', p.x, p.z);
    if (this.ash) e.def = ASH_LORD;
    if (this.hell) e.def = HELL_LORD;
    if (this.tech) e.def = TECH_LORD;
    e.hp = e.maxHp = Math.round((BOSS_HP + BOSS_HP_STEP * (n - 1)) * this.diff.bossHp);
    e.spawnT = BOSS_SPAWN;
    e.dieT = BOSS_DIE;
    e.cool = 0.7;
    this.boss = e;
    this.bossIn = 0;
    this.flashes.push({ x: p.x, y: e.y + 1.2, z: p.z, radius: 12, col: this.bossCol, t: 0, life: 0.9, ball: 1.2 });
    this.parts.burst(p.x, e.y + 1.2, p.z, 50, this.bossCol, 5, 1, 0.07, 3);
    this.shake = Math.min(2.5, this.shake + 1);
    this.sfx.bossSpawn();
  }

  /**
   * Der Fürst hält Abstand, umkreist den Spieler und wirkt reihum seine Zauber: Fluchfächer,
   * Fluchring, Irrlichter beschwören. Wer ihm zu nahe kommt oder sich vor ihm versteckt, dem
   * entzieht er sich mit einem Sprung durch den Raum. Schreibt die Wunschbewegung nach tmpDir.
   *
   * Der Aschefürst wirft statt Flüchen Glutgeschosse und lässt statt des Rings Glutsäulen aus
   * dem Boden brechen (siehe erupt).
   *
   * Der Höllenfürst wirft Pechschädel, ruft statt des Rings den Funkensturm und lässt Glutbrocken
   * regnen (siehe hail) – wer sich vor ihnen unter ein Dach rettet, unter dem bricht die Glut hervor.
   */
  private lord(e: Enemy, dt: number, dist: number, ux: number, uz: number): void {
    const A = this.arena;
    const d = e.def;
    const rage = e.hp < e.maxHp * BOSS_RAGE;
    // der erste Fürst lässt sich Zeit, jeder weitere zaubert etwas schneller – in Raserei erst recht
    // (und je nach Schwierigkeitsgrad gemächlicher oder hastiger)
    const tempo = ((rage ? 0.62 : 1) * Math.max(0.7, 1.14 - (this.bossCount - 1) * 0.07)) / this.diff.speed;
    e.blind = A.sight(e.x, e.y + 1.2, e.z, this.x, this.y + EYE, this.z) ? 0 : e.blind + dt;
    e.near = dist < 3 ? e.near + dt : 0;
    tmpDir.x = tmpDir.z = 0;
    let cy = e.y + d.fly + d.h * 0.55;
    const col = this.bossCol;

    if (e.state === S_CHASE) {
      const side = Math.sin(e.anim * 0.35 + e.seed) > 0 ? 1 : -1;
      if (dist > 9) {
        tmpDir.x = ux * d.speed;
        tmpDir.z = uz * d.speed;
      } else if (dist < 5) {
        tmpDir.x = (-ux * 0.85 - uz * side * 0.5) * d.speed;
        tmpDir.z = (-uz * 0.85 + ux * side * 0.5) * d.speed;
      } else {
        tmpDir.x = -uz * side * d.speed * 0.7;
        tmpDir.z = ux * side * d.speed * 0.7;
      }
      if (e.cool > 0 || this.dead) return;
      if (e.near > 0.6 || e.blind > 1.5 || dist > 13) {
        e.act = ACT_BLINK;
      } else {
        e.act = e.actN++ % 3;
        // genug Irrlichter unterwegs? Dann lieber noch ein Fächer
        let skulls = 0;
        for (const o of this.enemies) if (o.type === 'skull' && o.state !== S_DYING) skulls++;
        if (e.act === ACT_SUMMON && skulls >= 8) e.act = ACT_FAN;
        // der Flutfürst ruft statt des Rings das Wasser – steht es noch, bleibt es beim Ring
        if (e.act === ACT_RING && this.tide && this.floodPhase === 0 && this.floodCool <= 0) e.act = ACT_FLOOD;
        // der Sturmfürst ruft statt des Rings die Gewitterfront – tobt sie schon, schleudert er Blitze (siehe volley)
        if (e.act === ACT_RING && this.storm && this.frontPhase === 0 && this.frontCool <= 0) e.act = ACT_STORM;
        // der Frostfürst ruft statt des Rings den Whiteout – tobt er schon, lässt er Eiszapfen fallen (siehe volley)
        if (e.act === ACT_RING && this.frostLord && this.whiteK < 1 && this.whiteCool <= 0) e.act = ACT_WHITE;
        // der Höllenfürst ruft statt des Rings den Funkensturm – tobt er schon, lässt er Glutbrocken regnen (siehe volley)
        if (e.act === ACT_RING && this.hell && this.cinderPhase === 0 && this.cinderCool <= 0) e.act = ACT_CINDER;
        // der Maschinenfürst löst statt des Rings die Abriegelung aus – läuft sie schon, zündet er den Schneidstrahl (siehe volley)
        if (e.act === ACT_RING && this.tech && this.lockPhase === 0 && this.lockCool <= 0) e.act = ACT_LOCK;
        // der Nebelfürst ruft statt des Rings die Nebelflut – steht sie schon, bleibt es beim Ring
        if (e.act === ACT_RING && this.mistLord && this.mistPhase === 0 && this.mistCool <= 0) e.act = ACT_MIST;
      }
      e.state = S_WINDUP;
      e.t = 0;
      this.sfx.bossCast(e.act === ACT_BLINK);
      return;
    }

    if (e.state === S_WINDUP) {
      if (e.act === ACT_BLINK) {
        if (e.t < BLINK_TIME) return;
        // löst sich auf und setzt sich anderswo wieder zusammen
        this.parts.burst(e.x, cy, e.z, 30, col, 4, 0.6, 0.06, 1);
        this.flashes.push({ x: e.x, y: cy, z: e.z, radius: 6, col, t: 0, life: 0.3, ball: 0 });
        const p = A.randomTall(this.x, this.z, 5.5, 9);
        e.x = p.x;
        e.z = p.z;
        e.y = A.groundAt(p.x, p.z);
        cy = e.y + d.fly + d.h * 0.55;
        e.vx = e.vz = e.kx = e.kz = 0;
        e.state = S_SPAWN;
        e.t = 0;
        e.spawnT = 0.5;
        e.cool = 0.35;
        e.blind = e.near = 0;
        this.parts.burst(e.x, cy, e.z, 20, col, 3, 0.6, 0.06, 1);
        this.sfx.bossBlink();
        return;
      }
      // der Zauber sammelt sich: Funken strömen auf ihn zu
      if (Math.random() < dt * 45) {
        const a = Math.random() * 6.283,
          r = rand(0.9, 1.6);
        this.parts.spawn(e.x + Math.cos(a) * r, cy + rand(-0.7, 0.7), e.z + Math.sin(a) * r, -Math.cos(a) * r * 2.6, 0, -Math.sin(a) * r * 2.6, 0.34, 0.05, col, 0, 1);
      }
      if (e.t < (e.act === ACT_SUMMON ? 0.8 : d.windup) * Math.max(0.75, tempo)) return;
      if (e.act === ACT_FLOOD) {
        this.startFlood();
        this.flashes.push({ x: e.x, y: cy, z: e.z, radius: 9, col: TIDE, t: 0, life: 0.4, ball: 0 });
      } else if (e.act === ACT_STORM) {
        this.startFront(FRONT_WARN_LORD, 5.5 + Math.min(3, this.bossCount) + (rage ? 1.5 : 0));
        this.flashes.push({ x: e.x, y: cy, z: e.z, radius: 9, col: VOLT, t: 0, life: 0.4, ball: 0 });
      } else if (e.act === ACT_WHITE) {
        this.startWhiteout(WHITE_TIME + Math.min(3, this.bossCount) + (rage ? 1.5 : 0));
        this.flashes.push({ x: e.x, y: cy, z: e.z, radius: 9, col: RIME, t: 0, life: 0.4, ball: 0 });
      } else if (e.act === ACT_CINDER) {
        this.startCinders(CINDER_WARN_LORD, 6 + Math.min(3, this.bossCount) + (rage ? 1.5 : 0));
        this.flashes.push({ x: e.x, y: cy, z: e.z, radius: 9, col: INFERNO, t: 0, life: 0.4, ball: 0 });
      } else if (e.act === ACT_LOCK) {
        this.startLockdown(LOCK_WARN_LORD, 6 + Math.min(3, this.bossCount) + (rage ? 1.5 : 0));
        this.flashes.push({ x: e.x, y: cy, z: e.z, radius: 9, col: LASER_COL, t: 0, life: 0.4, ball: 0 });
      } else if (e.act === ACT_MIST) {
        this.startMist(MIST_WARN_LORD, 9 + Math.min(3, this.bossCount) + (rage ? 1.5 : 0));
        this.mistCool = MIST_COOL;
        this.flashes.push({ x: e.x, y: cy, z: e.z, radius: 9, col: MIST_COL, t: 0, life: 0.4, ball: 0 });
      } else if (e.act === ACT_SUMMON) {
        const n = (rage ? 5 : 3) + Math.min(2, this.bossCount - 1);
        for (let i = 0; i < n; i++) {
          const a = e.seed + (i / n) * 6.283;
          const x = e.x + Math.cos(a) * 1.3,
            z = e.z + Math.sin(a) * 1.3;
          if (!A.isSolid(x, z)) this.spawn('skull', x, z);
        }
        this.flashes.push({ x: e.x, y: cy, z: e.z, radius: 7, col: ENEMIES.skull.gore, t: 0, life: 0.35, ball: 0 });
        // der Gebeinfürst gebietet über die Gitter: mit seinen Irrlichtern wechseln sie außer der Reihe
        if (this.bone && this.gateT <= 0) {
          this.warnGates(GATE_WARN_LORD, this.gateCount(this.wave));
          // steht die nächste Welle ohnehin bevor, wechseln sie dann nicht gleich noch einmal
          if (this.nextWave - this.time < 8) this.gateFor = this.wave + 1;
        }
      } else {
        // in Raserei (und ab dem dritten Fürsten) folgt jeder Salve eine zweite
        e.volley = rage || this.bossCount >= 3 ? 1 : 0;
        e.aim = Math.random() * 6.283;
        this.volley(e, rage, dist, false);
      }
      e.state = S_RECOVER;
      e.t = 0;
      return;
    }

    // S_RECOVER
    if (e.volley > 0 && e.t >= 0.3) {
      e.volley--;
      this.volley(e, rage, dist, true);
    }
    // solange sein Schneidstrahl brennt, steht er still und hält ihn
    if (e.t >= d.recover && e.volley <= 0 && !this.cutter) {
      e.state = S_CHASE;
      e.t = 0;
      e.cool = rand(1.0, 1.6) * tempo;
    }
  }

  /** Eine Salve Flüche: Fächer auf den Spieler oder Ring nach allen Seiten. second = die Nachsalve. */
  private volley(e: Enemy, rage: boolean, dist: number, second: boolean): void {
    const dmg = e.def.damage;
    // wer beim ersten Zauber des ersten Fürsten noch nie gesprungen ist, bekommt einen Wink
    if (this.bossCount === 1 && this.dashes === 0 && !second) this.dashTipT = 3.5;
    if (e.act !== ACT_FAN && this.ash) {
      this.erupt(e, second);
      return;
    }
    // der Sturmfürst lässt es um den Spieler einschlagen – steht der unter Dach, bleibt ihm nur der Ring
    if (e.act !== ACT_FAN && this.storm && this.arena.openSky(this.x, this.z)) {
      this.thunderbolts(e, second);
      return;
    }
    // der Frostfürst bricht Eiszapfen los: sie stürzen auf den Spieler herab, wo immer er steht
    if (e.act !== ACT_FAN && this.frostLord) {
      this.icefall(e, second);
      return;
    }
    // der Höllenfürst lässt Glutbrocken regnen – wer unter einem Dach steht, unter dem bricht stattdessen die Glut hervor
    if (e.act !== ACT_FAN && this.hell) {
      if (this.arena.openSky(this.x, this.z)) this.hail(e, second);
      else this.erupt(e, second);
      return;
    }
    // der Maschinenfürst zündet den Schneidstrahl – einmal je Zauber, auch wenn eine Nachsalve fällig wäre
    if (e.act !== ACT_FAN && this.tech) {
      if (!second) this.sweep(e, rage);
      return;
    }
    const kind = this.ash ? 2 : this.storm ? 3 : this.frostLord ? 4 : this.hell ? 5 : this.tech ? 6 : 1;
    if (e.act === ACT_FAN) {
      const n = 5 + (rage ? 2 : 0);
      // leicht vorgehalten, wie beim Speier; die Nachsalve zielt neu
      const lead = Math.min(0.4, dist / 6.8 / 2.5);
      const base = Math.atan2(this.z + this.pvz * lead - e.z, this.x + this.pvx * lead - e.x);
      const fan = rage ? 1.1 : 0.85;
      const sp = second ? 5.6 : 6.8;
      // der Fächer zielt auch in der Höhe: hinauf auf die Terrasse, hinab auf den Markt
      const rise = ((this.y + 0.5 - (e.y + 0.66)) * sp) / Math.max(dist, 2);
      for (let i = 0; i < n; i++) this.curse(e, base + (i / (n - 1) - 0.5) * fan, sp, dmg, kind, rise);
    } else {
      // Ring: langsam, mit Lücken zum Durchschlüpfen; die Nachsalve steht auf Lücke
      const n = Math.min(20, 12 + 2 * this.bossCount);
      const off = e.aim + (second ? Math.PI / n : 0);
      for (let i = 0; i < n; i++) this.curse(e, off + (i / n) * 6.283, 4.4, dmg - 2, this.storm ? 3 : 1);
    }
    this.flashes.push({ x: e.x, y: e.y + 1, z: e.z, radius: 7, col: this.bossCol, t: 0, life: 0.25, ball: 0 });
    this.sfx.spit();
  }

  private curse(e: Enemy, a: number, speed: number, dmg: number, kind = 1, vy = 0): void {
    const dx = Math.cos(a),
      dz = Math.sin(a);
    // Flüche fliegen je nach Schwierigkeitsgrad langsamer oder schneller
    const k = this.diff.speed;
    this.shots.push({ x: e.x + dx * 0.5, y: e.y + 0.66, z: e.z + dz * 0.5, vx: dx * speed * k, vy: vy * k, vz: dz * speed * k, life: 3.4, kind, dmg });
  }

  // ---------------------------------------------------------------- Unwetter

  /** Sekunden, bis die Gewitterfront losbricht (0 = keine Warnung läuft) */
  get frontIn(): number {
    return this.frontPhase === 1 ? this.frontWarn - this.frontT : 0;
  }

  /** Tobt die Gewitterfront gerade? Dann die Sekunden, die sie noch dauert (sonst 0). */
  get frontLeft(): number {
    return this.frontPhase === 2 ? Math.max(0.01, this.frontLen - this.frontT) : 0;
  }

  /** Farbe des Regens – unter dem Blutmond färbt sich das ganze Unwetter rot */
  private get rainCol(): RGB {
    return this.moon > 0.004 ? mix3(RAIN_COL, BLOOD_RAIN, this.moon) : RAIN_COL;
  }

  /** Farbe des Blitzes: sein Schein und das Licht, das er wirft */
  private get boltCol(): RGB {
    return this.moon > 0.004 ? mix3(BOLT_COL, BLOOD_BOLT, this.moon) : BOLT_COL;
  }

  /** Farbe seines weißglühenden Kerns */
  private get boltCore(): RGB {
    return this.moon > 0.004 ? mix3(WHITE, BLOOD_CORE, this.moon) : WHITE;
  }

  /** Farbe der Male, Funken und Überschläge */
  private get markCol(): RGB {
    return this.moon > 0.004 ? mix3(VOLT, BLOOD_MARK, this.moon) : VOLT;
  }

  /** Die Gewitterfront zieht auf: nach `warn` Sekunden schlägt es `secs` Sekunden lang Blitz auf Blitz ein. */
  startFront(warn: number, secs: number): void {
    if (this.frontPhase !== 0) return;
    this.frontPhase = 1;
    this.frontT = 0;
    this.frontWarn = warn;
    this.frontLen = secs;
    this.sheet(0.9, Math.random() * 6.283, 0.5, 0.6);
    this.sfx.frontWarn();
  }

  /** Die Front legt sich sofort (der Fürst ist gefallen). */
  private endFront(): void {
    if (this.frontPhase === 0) return;
    this.frontPhase = 0;
    this.frontCool = FRONT_COOL;
    this.frontNext = this.time + FRONT_EVERY + rand(0, 8);
  }

  /** Wetterleuchten: der Himmel zuckt auf (und noch ein-, zweimal nach), der Donner folgt mit Verzug. */
  private sheet(v: number, dir: number, delay: number, vol: number): void {
    if (v > this.skyFlash) {
      this.skyFlash = v;
      this.skyFlashDir = dir;
    }
    const n = Math.random() < 0.6 ? 2 : 1;
    for (let i = 1; i <= n; i++) this.flickers.push({ t: i * rand(0.07, 0.16), v: v * rand(0.45, 0.85) });
    if (vol > 0) this.thunders.push({ t: delay, vol });
  }

  private updateStorm(dt: number): void {
    const A = this.arena;
    const out = A.openSky(this.x, this.z);
    // Böen: der Wind schwillt an und ab, in der Front stürmt es
    const tt = this.time;
    this.frontMood = damp(this.frontMood, this.frontPhase ? 1 : 0, 1.2, dt);
    this.gust = clamp(0.42 + 0.3 * Math.sin(tt * 0.37) + 0.2 * Math.sin(tt * 0.83 + 1.3) + 0.45 * this.frontMood, 0.08, 1.2);

    // Wetterleuchten klingt ab und zuckt nach; in der Ferne blitzt es immer wieder
    this.skyFlash = Math.max(0, this.skyFlash - dt * (this.skyFlash > 0.5 ? 6 : 2.2));
    for (const f of this.flickers) {
      f.t -= dt;
      if (f.t <= 0) this.skyFlash = Math.max(this.skyFlash, f.v);
    }
    if (this.flickers.length) this.flickers = this.flickers.filter((f) => f.t > 0);
    this.sheetT -= dt;
    if (this.sheetT <= 0) {
      this.sheetT = rand(3, 8) / (1 + 1.6 * this.frontMood);
      this.sheet(rand(0.3, 0.7), Math.random() * 6.283, rand(0.7, 2.2), rand(0.16, 0.4));
    }
    for (const th of this.thunders) {
      th.t -= dt;
      if (th.t <= 0) this.sfx.thunder(th.vol);
    }
    if (this.thunders.length) this.thunders = this.thunders.filter((th) => th.t > 0);

    // der Regen prasselt: Spritzer auf dem Boden rings um den Spieler
    let drops = dt * (70 + 60 * this.frontMood);
    const rc = this.rainCol;
    while (drops > 0 && Math.random() < drops--) {
      const a = Math.random() * 6.283,
        d = Math.sqrt(Math.random()) * 8;
      const x = this.x + Math.cos(a) * d,
        z = this.z + Math.sin(a) * d;
      if (!A.openSky(x, z)) continue;
      this.parts.spawn(x, A.groundAt(x, z) + 0.02, z, rand(-0.5, 0.5), rand(0.7, 1.5), rand(-0.5, 0.5), rand(0.12, 0.22), 0.028, rc, 9, 0.5);
    }

    for (const r of A.rods) r.hot = Math.max(0, r.hot - dt);
    for (const p of this.pools) p.t += dt;
    if (this.pools.length) this.pools = this.pools.filter((p) => p.t < POOL_TIME);

    if (!this.dead) {
      // die Gewitterfront: sie kommt reihum – solange ein Fürst wütet, ruft nur er sie
      if (this.frontPhase === 0) {
        this.frontCool = Math.max(0, this.frontCool - dt);
        if (this.boss || this.calmT > 0 || this.choice) this.frontNext = Math.max(this.frontNext, tt + 10);
        else if (this.wave >= 2 && tt >= this.frontNext) this.startFront(FRONT_WARN, FRONT_TIME + Math.min(5, this.wave * 0.3));
      } else {
        this.frontT += dt;
        if (this.frontPhase === 1) {
          if (this.frontT >= this.frontWarn) {
            this.frontPhase = 2;
            this.frontT = 0;
            this.frontTick = 0;
            this.shake = Math.min(2.5, this.shake + 0.6);
          }
        } else {
          this.frontTick -= dt;
          if (this.frontTick <= 0) {
            // im Freien hagelt es Blitze; wer unter Dach steht, hört sie nur noch halb so dicht fallen
            this.frontTick = rand(0.24, 0.4) * Math.max(0.7, 1 - this.wave * 0.012) * (out ? 1 : 2);
            this.frontBolt(out);
          }
          if (this.frontT >= this.frontLen) this.endFront();
        }
      }
      // dazwischen: einzelne Blitze, mit den Wellen häufiger. Im Freien gilt ein guter Teil dem Spieler.
      this.strikeT -= dt;
      if (this.strikeT <= 0 && this.wave >= 1) {
        this.strikeT = rand(0.7, 1.3) * Math.max(3, 6.6 - this.wave * 0.2);
        if (this.frontPhase !== 2) {
          const r = Math.random();
          if (out && tt > 18 && r < 0.45) {
            const a = Math.random() * 6.283,
              d = Math.sqrt(Math.random()) * 1.7;
            this.callBolt(this.x + this.pvx * 0.7 + Math.cos(a) * d, this.z + this.pvz * 0.7 + Math.sin(a) * d, BOLT_WARN);
          } else if (r < 0.7 || !this.boltAtBrood(BOLT_WARN)) {
            // meist irgendwohin: wer die Brut vom Blitz erschlagen sehen will, muss sie ins Freie locken
            const p = A.randomSky(this.x, this.z, 3.5, 17);
            if (p) this.callBolt(p.x, p.z, BOLT_WARN);
          }
        }
      }
    }

    // Male glimmen, Blitze schlagen ein
    const mc = this.markCol,
      core = this.boltCore;
    for (const b of this.bolts) {
      const before = b.t;
      b.t += dt;
      if (before >= b.at) continue;
      if (b.t >= b.at) {
        this.strike(b);
        continue;
      }
      // die Luft knistert: Funken steigen auf, immer dichter
      if (Math.random() < dt * (5 + 22 * (b.t / b.at))) {
        const a = Math.random() * 6.283,
          d = b.rod ? 0.3 : Math.sqrt(Math.random()) * BOLT_R;
        this.parts.spawn(b.x + Math.cos(a) * d, b.y + 0.05, b.z + Math.sin(a) * d, 0, rand(0.8, 2.4), 0, rand(0.2, 0.4), 0.04, Math.random() < 0.3 ? core : mc, -0.6, 1);
      }
    }
    if (this.bolts.length) this.bolts = this.bolts.filter((b) => b.t < b.at + BOLT_GLOW);
  }

  /** Ein Blitz der Front: dicht am Spieler, wenn der im Freien steht – sonst auf die Brut oder irgendwohin. */
  private frontBolt(out: boolean): void {
    const r = Math.random();
    if (out && r < 0.55) {
      const a = Math.random() * 6.283,
        d = Math.sqrt(Math.random()) * 3.4;
      if (this.callBolt(this.x + this.pvx * 0.55 + Math.cos(a) * d, this.z + this.pvz * 0.55 + Math.sin(a) * d, BOLT_WARN_FRONT)) return;
    }
    if (r > 0.75 && this.boltAtBrood(BOLT_WARN_FRONT)) return;
    const p = this.arena.randomSky(this.x, this.z, 2, 16);
    if (p) this.callBolt(p.x, p.z, BOLT_WARN_FRONT);
  }

  /** Lässt es bei einem Monster einschlagen, das unter freiem Himmel steht. false, wenn es keines gibt. */
  private boltAtBrood(warn: number): boolean {
    const es = this.enemies;
    if (es.length === 0) return false;
    for (let tries = 0; tries < 6; tries++) {
      const e = es[Math.floor(Math.random() * es.length)];
      if (e.state === S_DYING || e.type === 'lord' || !this.arena.openSky(e.x, e.z)) continue;
      if (Math.hypot(e.x - this.x, e.z - this.z) > 22) continue;
      // ein Stück voraus – wer weiterläuft, läuft hinein
      if (this.callBolt(e.x + e.vx * 0.5 + rand(-0.5, 0.5), e.z + e.vz * 0.5 + rand(-0.5, 0.5), warn)) return true;
    }
    return false;
  }

  /**
   * Kündigt einen Blitz an: ein Mal am Boden, nach `warn` Sekunden schlägt er dort ein. Unter Dach
   * schlägt nichts ein; im Schutzkreis eines Blitzableiters fährt der Blitz in dessen Fangstange.
   */
  callBolt(x: number, z: number, warn: number): boolean {
    const A = this.arena;
    if (!A.openSky(x, z) || this.bolts.length >= 40) return false;
    const seed = Math.random() * 100;
    const rod = A.rodNear(x, z, ROD_REACH);
    if (rod) {
      // ist schon einer zu diesem Ableiter unterwegs, bleibt es bei dem
      for (const b of this.bolts) if (b.rod === rod && b.t < b.at) return false;
      this.bolts.push({ x: rod.x, z: rod.z, y: rod.top + 0.9, t: 0, at: warn, rod, pool: [], pts: null, seed });
      return true;
    }
    // weg von Dachkanten: das Mal soll nicht unter die Arkade ragen, wo niemand getroffen wird
    for (let k = 0; k < 8; k++) {
      const dx = Math.cos((k * Math.PI) / 4),
        dz = Math.sin((k * Math.PI) / 4);
      if (!A.openSky(x + dx * BOLT_R * 0.8, z + dz * BOLT_R * 0.8) && !A.isSolid(x + dx * BOLT_R * 0.8, z + dz * BOLT_R * 0.8)) {
        x -= dx * 0.55;
        z -= dz * 0.55;
      }
    }
    if (!A.openSky(x, z)) return false;
    // nicht zwei Male übereinander
    for (const b of this.bolts) if (!b.rod && b.t < b.at && Math.hypot(b.x - x, b.z - z) < BOLT_R) return false;
    this.bolts.push({ x, z, y: A.groundAt(x, z), t: 0, at: warn, rod: null, pool: A.pool(x, z, 48), pts: null, seed });
    if (Math.hypot(x - this.x, z - this.z) < 8) this.sfx.boltWarn();
    return true;
  }

  /** Der Blitz schlägt ein: trifft, wer im Mal steht – oder fährt in den Ableiter, der ihn weiterschleudert. */
  private strike(b: Bolt): void {
    const A = this.arena;
    const dp = Math.hypot(this.x - b.x, this.z - b.z);
    const bc = this.boltCol,
      mc = this.markCol,
      core = this.boltCore;
    // sein Weg: gezackt vom Himmel herab, mit ein, zwei Ästen, die im Leeren enden
    const top = b.y + 17;
    const main: number[] = [];
    let px = b.x + rand(-3, 3),
      pz = b.z + rand(-3, 3);
    const N = 9;
    for (let i = 0; i <= N; i++) {
      const k = i / N,
        j = 0.3 + (1 - k) * 0.95;
      main.push(lerp(px, b.x, k) + (i < N ? rand(-j, j) : 0), lerp(top, b.y, k), lerp(pz, b.z, k) + (i < N ? rand(-j, j) : 0));
    }
    b.pts = [main];
    for (let n = 0; n < 2; n++) {
      const i = 3 * (2 + Math.floor(Math.random() * 4));
      const br = [main[i], main[i + 1], main[i + 2]];
      const a = Math.random() * 6.283;
      for (let k = 1; k <= 3; k++) br.push(br[0] + Math.cos(a) * k * rand(0.7, 1.3), br[1] - k * rand(0.7, 1.5), br[2] + Math.sin(a) * k * rand(0.7, 1.3));
      b.pts.push(br);
    }
    this.sheet(clamp(1.5 - dp * 0.05, 0.55, 1.4), Math.atan2(b.z - this.z, b.x - this.x), 0, 0);
    this.flashes.push({ x: b.x, y: b.y + 1.2, z: b.z, radius: 15, col: bc, t: 0, life: 0.42, ball: 0 });
    this.shake = Math.min(2.5, this.shake + 1.5 / (1 + dp * 0.3));
    if (dp < 7) this.screenFlash = Math.max(this.screenFlash, 0.2 * (1 - dp / 7));
    const vol = clamp(1 - dp / 28, 0.1, 1);
    this.sfx.strike(vol);

    if (b.rod) {
      // gefangen: die Fangstange glüht, die Ladung springt auf die Brut ringsum
      const rod = b.rod;
      rod.hot = 1.3;
      this.parts.burst(rod.x, rod.top + 0.6, rod.z, 26, mc, 5, 0.5, 0.05, 3);
      this.parts.burst(rod.x, rod.top + 0.6, rod.z, 10, core, 3, 0.35, 0.045, 3);
      let n = 0;
      for (const e of this.enemies) {
        if (e.state === S_DYING || e.type === 'lord' || !A.openSky(e.x, e.z)) continue;
        if (Math.hypot(e.x - rod.x, e.z - rod.z) > ROD_ARC) continue;
        this.arcs.push({ pts: [rod.x, rod.top - 0.6, rod.z, e.x, e.y + e.def.fly + e.def.h * 0.5, e.z], t: 0, life: 0.24, col: mc });
        this.zapBrood(e, ROD_DMG, 0.9);
        if (++n >= 4) break;
      }
      this.sfx.rodCatch(vol);
      if (dp < ROD_REACH + 0.5) this.learn('ableiter');
      return;
    }

    this.rings.push({ x: b.x, z: b.z, radius: BOLT_R * 2.3, col: bc, t: 0, life: 0.32, glow: 1.1 });
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * 6.283,
        v = rand(1.5, 6.5);
      this.parts.spawn(b.x, b.y + 0.1, b.z, Math.cos(a) * v, rand(1.5, 6), Math.sin(a) * v, rand(0.25, 0.6), 0.05, i % 3 === 0 ? core : i % 3 === 1 ? mc : bc, 9, 1);
    }
    this.addDecal(b.x, b.z, 1.9, [0.06, 0.06, 0.1]);
    // getroffen wird nur, wer unter freiem Himmel steht: ein Dach schützt, auch an seiner Kante
    if (!this.dead && dp < BOLT_R + PLAYER_R * 0.5 && A.openSky(this.x, this.z)) this.shockPlayer(BOLT_DMG, b.x, b.z);
    for (const e of this.enemies) {
      if (e.state === S_DYING || e.type === 'lord' || !A.openSky(e.x, e.z)) continue;
      if (Math.hypot(e.x - b.x, e.z - b.z) > BOLT_R + e.def.radius) continue;
      this.zapBrood(e, BOLT_HIT, 1.4);
    }
    if (b.pool.length > 0) {
      // das Wasser leitet: wer in der Lache steht, bekommt seinen Teil ab
      const w = A.w;
      const wet = new Set(b.pool);
      this.pools.push({ cells: b.pool, t: 0 });
      const inPool = (x: number, z: number): boolean => wet.has(Math.floor(z) * w + Math.floor(x));
      if (!this.dead && this.dashT <= 0 && inPool(this.x, this.z)) this.shockPlayer(POOL_DMG, b.x, b.z);
      let hit = false;
      for (const e of this.enemies) {
        if (e.state === S_DYING || e.type === 'lord' || e.def.fly > 0 || !inPool(e.x, e.z)) continue;
        this.zapBrood(e, POOL_HIT, 1.3);
        hit = true;
      }
      if (dp < 9 && (hit || inPool(this.x, this.z))) this.learn('lache');
    }
  }

  /** Der Blitz trifft den Spieler – ein Treffer wie jeder andere: Sprung und Schutzsiegel helfen. */
  private shockPlayer(dmg: number, x: number, z: number): void {
    const hp = this.hp,
      wards = this.wards;
    this.hurt(dmg, x, z);
    if (this.hp >= hp && this.wards >= wards) return;
    this.shocks++;
    this.parts.burst(this.x, this.y + 0.7, this.z, 14, this.markCol, 3.5, 0.4, 0.045, 2);
  }

  /** Der Blitz trifft ein Monster: Schilde zerspringen, was überlebt, taumelt. Erschlagene zählen als Eigentor. */
  private zapBrood(e: Enemy, dmg: number, daze: number): void {
    const cy = e.y + e.def.fly + e.def.h * 0.5;
    if (e.ward > 0) {
      e.ward = 0;
      e.wardFlash = 1;
      this.parts.burst(e.x, cy, e.z, 14, MARKS.shield.col, 4, 0.5, 0.05, 2);
    }
    e.hp -= dmg;
    e.flash = 1;
    this.parts.burst(e.x, cy, e.z, 8, this.markCol, 3.2, 0.45, 0.05, 1.5);
    if (e.hp > 0) {
      this.stun(e, daze);
      return;
    }
    this.ownGoal(e);
    this.boltKills++;
    if (Math.hypot(e.x - this.x, e.z - this.z) < 16) this.learn('blitz');
  }

  /**
   * Blitze des Sturmfürsten: die erste Salve schlägt rings um den Spieler ein – das erste Mal dort,
   * wo er gleich steht. Die Nachsalve läuft als Spur vom Fürsten auf ihn zu. Unter Dach und im
   * Schutzkreis der Ableiter verpufft sie.
   */
  private thunderbolts(e: Enemy, second: boolean): void {
    if (second) {
      const dx = this.x - e.x,
        dz = this.z - e.z;
      const l = Math.hypot(dx, dz) || 1;
      const n = Math.min(10, Math.ceil(l / 1.7) + 2);
      for (let i = 1; i <= n; i++) this.callBolt(e.x + (dx / l) * i * 1.7, e.z + (dz / l) * i * 1.7, 0.6 + i * 0.12);
    } else {
      const n = Math.min(8, 4 + this.bossCount);
      for (let i = 0; i < n; i++) {
        let x = this.x + this.pvx * 0.45,
          z = this.z + this.pvz * 0.45;
        if (i > 0) {
          const a = e.aim + (i / (n - 1)) * 6.283,
            d = rand(1.9, 4);
          x = this.x + Math.cos(a) * d;
          z = this.z + Math.sin(a) * d;
        }
        this.callBolt(x, z, 0.9 + i * 0.12);
      }
    }
    this.flashes.push({ x: e.x, y: e.y + 1, z: e.z, radius: 7, col: VOLT, t: 0, life: 0.25, ball: 0 });
    this.sfx.boltWarn();
  }

  // ---------------------------------------------------------------- Die Hölle: Funkensturm

  /** Sekunden, bis der Funkensturm losbricht (0 = keine Warnung läuft) */
  get cinderIn(): number {
    return this.cinderPhase === 1 ? this.cinderWarn - this.cinderT : 0;
  }

  /** Tobt der Funkensturm gerade? Dann die Sekunden, die er noch dauert (sonst 0). */
  get cinderLeft(): number {
    return this.cinderPhase === 2 ? Math.max(0.01, this.cinderLen - this.cinderT) : 0;
  }

  /** Der Funkensturm zieht auf: nach `warn` Sekunden regnet es `secs` Sekunden lang Funken und Glutbrocken. */
  startCinders(warn: number, secs: number): void {
    if (this.cinderPhase !== 0) return;
    this.cinderPhase = 1;
    this.cinderT = 0;
    this.cinderWarn = warn;
    this.cinderLen = secs;
    this.cinderStorms++;
    this.sfx.cinderWarn();
  }

  /** Der Funkensturm legt sich (seine Zeit ist um, oder der Fürst ist gefallen). */
  private endCinders(): void {
    if (this.cinderPhase === 0) return;
    this.cinderPhase = 0;
    this.cinderCool = CINDER_COOL;
    this.cinderNext = this.time + CINDER_EVERY + rand(0, 8);
  }

  /**
   * Der Himmel der Hölle: Funken treiben im heißen Wind, ab und zu stürzt ein Glutbrocken herab –
   * und reihum bricht der Funkensturm los. Dann regnet es Glut: wer unter freiem Himmel bleibt,
   * fängt Feuer. Nur ein Dach schützt.
   */
  private updateCinders(dt: number): void {
    const A = this.arena;
    const out = A.openSky(this.x, this.z);
    const tt = this.time;
    // er schwillt an, sobald er sich ankündigt, und flaut danach langsam ab
    const raging = this.cinderPhase === 2;
    this.cinder = damp(this.cinder, raging ? 1 : this.cinderPhase === 1 ? 0.3 : 0, raging ? 2.2 : 0.8, dt);
    const c = this.cinder;
    // der heiße Wind dreht langsam und trägt die Funken mit; im Sturm fegt er über den Krater
    this.gust = clamp(0.3 + 0.14 * Math.sin(tt * 0.33) + 0.1 * Math.sin(tt * 0.81 + 1.3) + 0.85 * c, 0.08, 1.3);
    this.windA = 2.2 + 0.6 * Math.sin(tt * 0.06) + 0.3 * Math.sin(tt * 0.17 + 2);
    const ws = 0.4 + 6 * this.gust;
    const ux = Math.cos(this.windA),
      uz = Math.sin(this.windA);
    this.driftX += ux * ws * dt;
    this.driftZ += uz * ws * dt;
    this.cinderRise += (CINDER_UP * (1 - c) - CINDER_DOWN * c * c) * dt;

    // im Sturm prasseln die Funken auf den Boden rings um den Spieler und zerstieben
    let hits = dt * 90 * c * c;
    while (hits > 0 && Math.random() < hits--) {
      const a = Math.random() * 6.283,
        d = Math.sqrt(Math.random()) * 9;
      const x = this.x + Math.cos(a) * d,
        z = this.z + Math.sin(a) * d;
      if (!A.openSky(x, z)) continue;
      this.parts.spawn(x, A.surfaceAt(x, z) + 0.03, z, ux * 1.4 + rand(-0.8, 0.8), rand(0.6, 1.9), uz * 1.4 + rand(-0.8, 0.8), rand(0.2, 0.5), 0.035, Math.random() < 0.3 ? CINDER_HOT : INFERNO, 7, 1);
      if (Math.random() < 0.3) this.sfx.crackle(out ? c : 0.35 * c);
    }

    if (!this.dead) {
      // der Funkensturm kommt reihum – solange ein Fürst wütet oder sich ankündigt, ruft nur er ihn
      if (this.cinderPhase === 0) {
        this.cinderCool = Math.max(0, this.cinderCool - dt);
        if (this.boss || this.bossIn > 0 || this.heraldIn > 0 || this.calmT > 0 || this.choice) this.cinderNext = Math.max(this.cinderNext, tt + 10);
        else if (this.wave >= 2 && tt >= this.cinderNext) this.startCinders(CINDER_WARN, CINDER_TIME + Math.min(5, this.wave * 0.3));
      } else {
        this.cinderT += dt;
        if (this.cinderPhase === 1) {
          if (this.cinderT >= this.cinderWarn) {
            this.cinderPhase = 2;
            this.cinderT = 0;
            this.cinderTick = 0.25;
            this.shake = Math.min(2.5, this.shake + 0.7);
            this.sfx.cinderBreak();
          }
        } else {
          this.cinderTick -= dt;
          if (this.cinderTick <= 0) {
            // im Freien hagelt es Glutbrocken; wer unter Dach steht, hört sie nur noch halb so dicht fallen
            this.cinderTick = rand(0.34, 0.56) * Math.max(0.7, 1 - this.wave * 0.012) * (out ? 1 : 1.8);
            this.stormMeteor(out);
          }
          if (this.cinderT >= this.cinderLen) this.endCinders();
        }
      }
      // dazwischen: einzelne Glutbrocken, mit den Wellen häufiger. Im Freien gilt ein guter Teil dem Spieler.
      this.meteorT -= dt;
      if (this.meteorT <= 0 && this.wave >= 1) {
        this.meteorT = rand(0.7, 1.3) * Math.max(3.4, 7.4 - this.wave * 0.2);
        if (this.cinderPhase !== 2) {
          const r = Math.random();
          if (out && tt > 18 && r < 0.4) {
            const a = Math.random() * 6.283,
              d = Math.sqrt(Math.random()) * 1.8;
            this.callMeteor(this.x + this.pvx * 0.8 + Math.cos(a) * d, this.z + this.pvz * 0.8 + Math.sin(a) * d, METEOR_WARN);
          } else if (r < 0.7 || !this.meteorAtBrood(METEOR_WARN)) {
            // meist irgendwohin: wer die Brut erschlagen sehen will, muss sie ins Freie locken
            const p = A.randomSky(this.x, this.z, 3.5, 18);
            if (p) this.callMeteor(p.x, p.z, METEOR_WARN);
          }
        }
      }
      // im Sturm fängt auch die Brut Feuer, die unter freiem Himmel steht – sie schwelt aber nur
      // (Blutschwingen sind im Funkenflug zu Hause: ihnen tut er nichts)
      if (this.cinderPhase === 2) {
        for (const e of this.enemies) {
          if (e.state === S_DYING || e.state === S_SPAWN || e.type === 'lord' || e.type === 'skull' || e.type === 'wraith' || e.type === 'bat') continue;
          if (e.burn > 0.4 || Math.random() > dt * 0.16 || !A.openSky(e.x, e.z)) continue;
          e.burn = 1.3;
        }
      }
      this.updateSear(dt, out);
    }
    // wohin? Solange der Sturm droht oder tobt (oder man brennt), sucht das Radar das nächste Dach
    if (!this.dead && out && (this.cinderPhase !== 0 || this.ablaze)) {
      this.shelterT -= dt;
      if (this.shelterT <= 0) {
        this.shelterT = 0.3;
        this.shelter = A.nearestRoof(this.x, this.z);
      }
    } else {
      this.shelter = null;
      this.shelterT = 0;
    }
    if (this.meteors.length) this.updateMeteors(dt);
    if (this.blazes.length || this.blazeT !== 0) this.updateBlazes(dt);
  }

  /** Ein Glutbrocken des Sturms: dicht am Spieler, wenn der im Freien steht – sonst auf die Brut oder irgendwohin. */
  private stormMeteor(out: boolean): void {
    const r = Math.random();
    if (out && r < 0.5) {
      const a = Math.random() * 6.283,
        d = Math.sqrt(Math.random()) * 3.6;
      if (this.callMeteor(this.x + this.pvx * 0.6 + Math.cos(a) * d, this.z + this.pvz * 0.6 + Math.sin(a) * d, METEOR_WARN_STORM)) return;
    }
    if (r > 0.72 && this.meteorAtBrood(METEOR_WARN_STORM)) return;
    const p = this.arena.randomSky(this.x, this.z, 2, 17);
    if (p) this.callMeteor(p.x, p.z, METEOR_WARN_STORM);
  }

  /** Lässt einen Glutbrocken auf ein Monster stürzen, das unter freiem Himmel steht. false, wenn es keines gibt. */
  private meteorAtBrood(warn: number): boolean {
    const es = this.enemies;
    if (es.length === 0) return false;
    for (let tries = 0; tries < 6; tries++) {
      const e = es[Math.floor(Math.random() * es.length)];
      if (e.state === S_DYING || e.type === 'lord' || !this.arena.openSky(e.x, e.z)) continue;
      if (Math.hypot(e.x - this.x, e.z - this.z) > 22) continue;
      // ein Stück voraus – wer weiterläuft, läuft hinein
      if (this.callMeteor(e.x + e.vx * 0.6 + rand(-0.5, 0.5), e.z + e.vz * 0.6 + rand(-0.5, 0.5), warn)) return true;
    }
    return false;
  }

  /**
   * Kündigt einen Glutbrocken an: ein Mal am Boden, nach `warn` Sekunden schlägt er dort ein.
   * Unter ein Dach fällt keiner.
   */
  callMeteor(x: number, z: number, warn: number): boolean {
    const A = this.arena;
    if (!A.openSky(x, z) || this.meteors.length >= 36) return false;
    // weg von Dachkanten: das Mal soll nicht unter den Baldachin ragen, wo niemand getroffen wird
    for (let k = 0; k < 8; k++) {
      const dx = Math.cos((k * Math.PI) / 4),
        dz = Math.sin((k * Math.PI) / 4);
      if (!A.openSky(x + dx * METEOR_R * 0.8, z + dz * METEOR_R * 0.8) && !A.isSolid(x + dx * METEOR_R * 0.8, z + dz * METEOR_R * 0.8)) {
        x -= dx * 0.55;
        z -= dz * 0.55;
      }
    }
    if (!A.openSky(x, z)) return false;
    // nicht zwei Male übereinander
    for (const m of this.meteors) if (m.t < m.at && Math.hypot(m.x - x, m.z - z) < METEOR_R) return false;
    // er kommt mit dem Wind schräg herein
    const slant = 3 + 4 * this.gust;
    this.meteors.push({
      x,
      z,
      y: A.surfaceAt(x, z),
      r: METEOR_R,
      t: 0,
      at: Math.max(warn, METEOR_FALL),
      dmg: METEOR_DMG,
      ox: -Math.cos(this.windA) * slant + rand(-1.2, 1.2),
      oz: -Math.sin(this.windA) * slant + rand(-1.2, 1.2),
      seed: Math.random() * 100,
    });
    if (Math.hypot(x - this.x, z - this.z) < 9) this.sfx.meteorWarn();
    return true;
  }

  private updateMeteors(dt: number): void {
    for (const m of this.meteors) {
      const before = m.t;
      m.t += dt;
      if (before >= m.at) continue;
      if (m.t >= m.at) {
        this.impact(m);
        continue;
      }
      // das Mal glimmt: Funken steigen auf, immer dichter
      if (Math.random() < dt * (5 + 20 * (m.t / m.at))) {
        const a = Math.random() * 6.283,
          d = Math.sqrt(Math.random()) * m.r;
        this.parts.spawn(m.x + Math.cos(a) * d, m.y + 0.05, m.z + Math.sin(a) * d, 0, rand(0.7, 2), 0, rand(0.22, 0.42), 0.04, Math.random() < 0.3 ? CINDER_HOT : INFERNO, -0.5, 1);
      }
      // im Sturz zieht er einen Schweif aus Glut hinter sich her
      const left = m.at - m.t;
      if (left < METEOR_FALL) {
        const k = left / METEOR_FALL;
        let n = dt * 80;
        while (n > 0 && Math.random() < n--) {
          this.parts.spawn(m.x + m.ox * k + rand(-0.18, 0.18), m.y + METEOR_TOP * k + rand(-0.18, 0.18), m.z + m.oz * k + rand(-0.18, 0.18), rand(-0.6, 0.6), rand(-0.4, 1.2), rand(-0.6, 0.6), rand(0.3, 0.65), 0.07, FLAME[Math.floor(Math.random() * 3)], 1.5, 1);
        }
      }
    }
    this.meteors = this.meteors.filter((m) => m.t < m.at + METEOR_REST);
  }

  /**
   * Der Glutbrocken schlägt ein: trifft, wer im Mal unter freiem Himmel steht – auch die eigene
   * Brut – und hinterlässt einen Brandherd.
   */
  private impact(m: Meteor): void {
    const A = this.arena;
    const dp = Math.hypot(this.x - m.x, this.z - m.z);
    const lava = A.inLava(m.x, m.z);
    this.flashes.push({ x: m.x, y: m.y + 0.8, z: m.z, radius: 11, col: INFERNO, t: 0, life: 0.4, ball: 1.1 });
    this.rings.push({ x: m.x, z: m.z, radius: m.r * 2.3, col: INFERNO, t: 0, life: 0.34, glow: 1 });
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * 6.283,
        v = rand(1.5, 7);
      this.parts.spawn(m.x, m.y + 0.12, m.z, Math.cos(a) * v, rand(2, 7.5), Math.sin(a) * v, rand(0.3, 0.8), i % 4 === 0 ? 0.09 : 0.055, i % 3 === 0 ? CINDER_HOT : FLAME[i % 3], 9, 1);
    }
    // Schlacke fliegt davon
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * 6.283,
        v = rand(1, 4);
      this.parts.spawn(m.x, m.y + 0.15, m.z, Math.cos(a) * v, rand(3, 6.5), Math.sin(a) * v, rand(0.5, 0.9), 0.07, SLAG, 12, 0);
    }
    this.shake = Math.min(2.5, this.shake + 1.6 / (1 + dp * 0.3));
    if (dp < 7) this.screenFlash = Math.max(this.screenFlash, 0.16 * (1 - dp / 7));
    this.sfx.meteor(clamp(1 - dp / 30, 0.08, 1));
    if (!lava) this.addDecal(m.x, m.z, 2.1, [0.07, 0.035, 0.03]);

    // getroffen wird nur, wer unter freiem Himmel steht: ein Dach schützt, auch an seiner Kante
    if (!this.dead && dp < m.r + PLAYER_R * 0.5 && Math.abs(this.y - m.y) < 1.3 && A.openSky(this.x, this.z)) {
      const hp = this.hp,
        wards = this.wards;
      this.hurt(m.dmg, m.x, m.z);
      if (this.hp < hp || this.wards < wards) this.meteorHits++;
      if (this.hp < hp && !this.dead) this.addSear(METEOR_SEAR);
    }
    for (const e of this.enemies) {
      if (e.state === S_DYING || e.type === 'lord' || !A.openSky(e.x, e.z)) continue;
      if (Math.hypot(e.x - m.x, e.z - m.z) > m.r + e.def.radius || Math.abs(e.y - m.y) > 1.6) continue;
      this.crushBrood(e);
    }
    // was er trifft, brennt eine Weile weiter – in der Glut und im Wasser nicht
    if (!lava && !A.inWater(m.x, m.z)) {
      if (this.blazes.length >= FIRE_MAX) this.blazes.shift();
      this.blazes.push({ x: m.x, y: m.y, z: m.z, r: FIRE_R, t: 0, life: FIRE_TIME * rand(0.85, 1.15), seed: Math.random() * 100 });
    }
  }

  /** Der Glutbrocken trifft ein Monster: Schilde zerspringen; was überlebt, brennt und taumelt. Erschlagene zählen als Eigentor. */
  private crushBrood(e: Enemy): void {
    const cy = e.y + e.def.fly + e.def.h * 0.5;
    if (e.ward > 0) {
      e.ward = 0;
      e.wardFlash = 1;
      this.parts.burst(e.x, cy, e.z, 14, MARKS.shield.col, 4, 0.5, 0.05, 2);
    }
    e.hp -= METEOR_HIT;
    e.flash = 1;
    e.burn = Math.max(e.burn, BURN_TIME);
    this.parts.burst(e.x, cy, e.z, 8, INFERNO, 3.2, 0.45, 0.05, 1.5);
    if (e.hp > 0) {
      this.stun(e, 0.8);
      return;
    }
    this.ownGoal(e);
    this.meteorKills++;
    if (Math.hypot(e.x - this.x, e.z - this.z) < 16) this.learn('brocken');
  }

  /** Brandherde: es brennt, wo ein Glutbrocken einschlug – wer hindurchläuft, fängt Feuer. */
  private updateBlazes(dt: number): void {
    let inFire = false;
    for (const b of this.blazes) {
      b.t += dt;
      const k = Math.min(1, b.t * 5, (b.life - b.t) / 1.2);
      if (k <= 0) continue;
      // Flammen züngeln, Funken steigen (nur in Sichtweite)
      if (Math.random() < dt * 20 * k && Math.hypot(b.x - this.x, b.z - this.z) < 26) {
        const a = Math.random() * 6.283,
          d = Math.sqrt(Math.random()) * b.r * 0.8;
        this.parts.spawn(b.x + Math.cos(a) * d, b.y + 0.08, b.z + Math.sin(a) * d, rand(-0.25, 0.25), rand(0.9, 2.4), rand(-0.25, 0.25), rand(0.3, 0.7), rand(0.04, 0.075), FLAME[Math.floor(Math.random() * 3)], -1.2, 1);
      }
      // was erlischt, brennt nicht mehr
      if (k < 0.4) continue;
      if (!this.dead && this.dashT <= 0 && Math.abs(this.y - b.y) < 1 && Math.hypot(this.x - b.x, this.z - b.z) < b.r + PLAYER_R * 0.4) inFire = true;
      for (const e of this.enemies) {
        if (e.burn > 1 || e.def.fly > 0 || e.state === S_DYING || e.type === 'lord') continue;
        if (Math.abs(e.y - b.y) > 1 || Math.hypot(e.x - b.x, e.z - b.z) > b.r + e.def.radius * 0.5) continue;
        e.burn = BURN_TIME;
      }
    }
    if (this.blazes.length) this.blazes = this.blazes.filter((b) => b.t < b.life);
    // die Uhr läuft wie in der Glut: eine kurze Schonfrist, dann Schlag auf Schlag
    if (inFire) {
      this.blazeT += dt;
      if (this.blazeT >= FIRE_GRACE) {
        this.blazeT -= FIRE_TICK;
        this.fireBurns++;
        this.flame(FIRE_DMG);
        this.addSear(FIRE_SEAR);
      }
    } else this.blazeT = this.blazeT > 0 ? Math.max(0, this.blazeT - dt * 0.5) : Math.min(0, this.blazeT + dt);
  }

  /**
   * Glut auf der Haut: im Funkensturm wird heiß, wer unter freiem Himmel steht – und fängt Feuer,
   * wenn er bleibt. Dann brennt er, bis er abgekühlt ist: unter einem Dach geht das schnell.
   */
  private updateSear(dt: number, out: boolean): void {
    if (this.cinderPhase === 2 && out) this.sear = Math.min(1, this.sear + SEAR_RISE * dt);
    else this.sear = Math.max(0, this.sear - (out ? SEAR_FADE : SEAR_COOL) * dt);
    if (!this.ablaze) {
      if (this.sear >= 1) {
        this.ablaze = true;
        this.searT = SEAR_TICK * 0.5;
        this.ignitions++;
        this.popup = 'DU BRENNST!';
        this.popupCol = INFERNO;
        this.popupT = 1.4;
        this.sfx.ignite();
      }
      return;
    }
    if (this.sear < SEAR_OUT) {
      this.ablaze = false;
      this.sfx.douse();
      return;
    }
    this.searT += dt;
    if (this.searT >= SEAR_TICK) {
      this.searT -= SEAR_TICK;
      this.flame(SEAR_DMG);
    }
  }

  /** Glut bleibt an einem kleben: Glutbrocken, Brandherd, Pechschädel, Lava. Nur in der Hölle. */
  private addSear(k: number): void {
    if (this.arena.hasEmbers && !this.dead) this.sear = Math.min(1, this.sear + k);
  }

  /** Flammen zehren am Spieler – wie die Glut kein Treffer von außen: keine Unverwundbarkeit, kein Richtungspfeil. */
  private flame(dmg: number): void {
    if (this.dead) return;
    this.hp -= dmg * this.toll;
    this.hurtFlash = Math.max(this.hurtFlash, 0.42);
    this.shake = Math.min(2.5, this.shake + 0.3);
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * 6.283;
      this.parts.spawn(this.x + Math.cos(a) * 0.3, this.y + rand(0.1, 0.9), this.z + Math.sin(a) * 0.3, Math.cos(a) * rand(0.2, 1), rand(1.2, 2.8), Math.sin(a) * rand(0.2, 1), rand(0.25, 0.5), 0.05, EMBER_COLS[i % 3], -1, 1);
    }
    this.sfx.sizzle(true);
    if (this.hp <= 0) this.die();
  }

  /**
   * Glutbrocken des Höllenfürsten: die erste Salve stürzt rings um den Spieler herab – der erste
   * dorthin, wo er gleich steht. Die Nachsalve läuft als Spur vom Fürsten auf ihn zu. Unter ein
   * Dach fällt keiner (dort lässt er stattdessen Glutsäulen aus dem Boden brechen, siehe volley).
   */
  private hail(e: Enemy, second: boolean): void {
    if (second) {
      const dx = this.x - e.x,
        dz = this.z - e.z;
      const l = Math.hypot(dx, dz) || 1;
      const n = Math.min(9, Math.ceil(l / 1.9) + 2);
      for (let i = 1; i <= n; i++) this.callMeteor(e.x + (dx / l) * i * 1.9, e.z + (dz / l) * i * 1.9, 0.75 + i * 0.12);
    } else {
      const n = Math.min(8, 4 + this.bossCount);
      for (let i = 0; i < n; i++) {
        let x = this.x + this.pvx * 0.5,
          z = this.z + this.pvz * 0.5;
        if (i > 0) {
          const a = e.aim + (i / (n - 1)) * 6.283,
            d = rand(2.2, 4.4);
          x = this.x + Math.cos(a) * d;
          z = this.z + Math.sin(a) * d;
        }
        this.callMeteor(x, z, 1.0 + i * 0.12);
      }
    }
    this.flashes.push({ x: e.x, y: e.y + 1, z: e.z, radius: 7, col: INFERNO, t: 0, life: 0.25, ball: 0 });
    this.sfx.meteorWarn();
  }

  // ---------------------------------------------------------------- Flut

  /** Der Flutfürst ruft das Wasser: erst sickert es über das Pflaster, dann steigt es. */
  private startFlood(): void {
    if (this.floodPhase !== 0) return;
    this.floodPhase = 1;
    this.floodT = 0;
    this.sfx.floodWarn();
  }

  /** Lässt die Flut sofort ablaufen (der Fürst ist gefallen). */
  private endFlood(): void {
    if (this.floodPhase === 0 || this.floodPhase === 4) return;
    // läuft von dem Pegel ab, den sie gerade hat
    this.floodT = FLOOD_FALL * (1 - this.flood / FLOOD_TOP);
    this.floodPhase = 4;
  }

  /** Sekunden, bis die Flut steigt (0 = keine Warnung läuft) */
  get floodIn(): number {
    return this.floodPhase === 1 ? FLOOD_WARN - this.floodT : 0;
  }

  /** Steht die Flut hoch genug, um zu schaden (oder ist sie auf dem Weg dorthin)? */
  get floodUp(): boolean {
    return this.floodPhase === 2 || this.floodPhase === 3;
  }

  private updateFlood(dt: number): void {
    this.floodCool = Math.max(0, this.floodCool - dt);
    if (this.floodPhase === 0) return;
    this.floodT += dt;
    const t = this.floodT;
    if (this.floodPhase === 1) {
      this.flood = FLOOD_SEEP * Math.min(1, t / (FLOOD_WARN * 0.6));
      if (t >= FLOOD_WARN) {
        this.floodPhase = 2;
        this.floodT = 0;
        this.shake = Math.min(2.5, this.shake + 0.7);
        this.sfx.floodRise();
      }
    } else if (this.floodPhase === 2) {
      const k = Math.min(1, t / FLOOD_RISE);
      this.flood = lerp(FLOOD_SEEP, FLOOD_TOP, k * k * (3 - 2 * k));
      if (t >= FLOOD_RISE) {
        this.floodPhase = 3;
        this.floodT = 0;
      }
    } else if (this.floodPhase === 3) {
      // sie wogt leicht
      this.flood = FLOOD_TOP + Math.sin(t * 2.6) * 0.012;
      if (t >= FLOOD_HOLD) {
        this.floodPhase = 4;
        this.floodT = 0;
      }
    } else {
      const k = Math.min(1, t / FLOOD_FALL);
      this.flood = FLOOD_TOP * (1 - k) * (1 - k);
      if (t >= FLOOD_FALL) {
        this.floodPhase = 0;
        this.flood = 0;
        this.floodCool = FLOOD_COOL;
      }
    }
    // Blasen steigen auf, wo sie steht – nur in der Nähe des Spielers
    if (this.flood > 0.02 && Math.random() < dt * (this.floodPhase === 1 ? 26 : 40)) {
      const a = Math.random() * 6.283,
        d = Math.sqrt(Math.random()) * 9;
      const x = this.x + Math.cos(a) * d,
        z = this.z + Math.sin(a) * d;
      if (!this.arena.isSolid(x, z) && this.arena.groundAt(x, z) < this.flood) {
        this.parts.spawn(x, this.flood + 0.02, z, rand(-0.2, 0.2), rand(0.5, 1.5), rand(-0.2, 0.2), rand(0.3, 0.7), 0.04, TIDE, -0.4, 1);
      }
    }
  }

  /** Gischt am Fuß der Wasserfälle – nur in Sichtweite des Spielers. */
  private updateSpray(dt: number): void {
    for (const f of this.arena.falls) {
      const d = Math.hypot(f.x - this.x, f.z - this.z);
      if (d > 22) continue;
      if (Math.random() > dt * 46 * f.w) continue;
      const along = rand(-0.5, 0.5) * f.w;
      const x = f.x + (f.dz !== 0 ? along : f.dx * rand(0.05, 0.4)),
        z = f.z + (f.dx !== 0 ? along : f.dz * rand(0.05, 0.4));
      // feiner Dunst, der aufsteigt und abtreibt
      if (Math.random() < 0.6) this.parts.spawn(x, f.y + rand(0, 0.25), z, f.dx * rand(0.2, 1.3) + rand(-0.3, 0.3), rand(0.5, 2.2), f.dz * rand(0.2, 1.3) + rand(-0.3, 0.3), rand(0.4, 0.9), rand(0.035, 0.06), SPRAY, 4, 0.35);
      else this.parts.spawn(x, f.y + rand(0.1, 0.5), z, f.dx * rand(0.1, 0.5), rand(0.1, 0.5), f.dz * rand(0.1, 0.5), rand(0.7, 1.5), rand(0.05, 0.085), [0.5, 0.72, 0.8], -0.5, 0.2);
    }
  }

  /**
   * Glutsäulen des Aschefürsten: Male glimmen auf dem Boden, kurz darauf bricht dort die Glut
   * hervor. Die erste Salve zielt auf den Spieler und streut um ihn herum – stehenbleiben ist
   * keine gute Idee. Die Nachsalve läuft als Spur vom Fürsten auf ihn zu.
   */
  private erupt(e: Enemy, second: boolean): void {
    const A = this.arena;
    const dmg = e.def.damage + 4;
    if (second) {
      const dx = this.x - e.x,
        dz = this.z - e.z;
      const l = Math.hypot(dx, dz) || 1;
      const n = Math.min(10, Math.ceil(l / 1.5) + 2);
      for (let i = 1; i <= n; i++) {
        const x = e.x + (dx / l) * i * 1.5,
          z = e.z + (dz / l) * i * 1.5;
        if (!A.isSolid(x, z)) this.omens.push({ x, z, r: 1, t: 0, at: 0.55 + i * 0.11, dmg });
      }
    } else {
      const n = Math.min(8, 4 + this.bossCount);
      for (let i = 0; i < n; i++) {
        // die erste dorthin, wo der Spieler gleich steht
        let x = this.x + this.pvx * 0.45,
          z = this.z + this.pvz * 0.45;
        if (i > 0) {
          const a = e.aim + (i / (n - 1)) * 6.283,
            d = rand(1.7, 3.6);
          x = this.x + Math.cos(a) * d;
          z = this.z + Math.sin(a) * d;
        }
        if (!A.isSolid(x, z)) this.omens.push({ x, z, r: 1.15, t: 0, at: 0.85 + i * 0.12, dmg });
      }
    }
    this.flashes.push({ x: e.x, y: e.y + 1, z: e.z, radius: 7, col: this.bossCol, t: 0, life: 0.25, ball: 0 });
    this.sfx.omen();
  }

  private updateOmens(dt: number): void {
    const A = this.arena;
    // wo es Höhenstufen gibt, liegt das Mal auf dem Boden dort – und trifft nur, wer auf dieser Höhe steht
    const level = A.hasHeights;
    for (const o of this.omens) {
      const before = o.t;
      o.t += dt;
      if (before >= o.at) continue;
      const oy = A.surfaceAt(o.x, o.z);
      if (o.t < o.at) {
        // das Mal glimmt: Funken steigen auf, immer dichter
        if (Math.random() < dt * (6 + 22 * (o.t / o.at))) {
          const a = Math.random() * 6.283,
            d = Math.sqrt(Math.random()) * o.r;
          this.parts.spawn(o.x + Math.cos(a) * d, oy + 0.05, o.z + Math.sin(a) * d, 0, rand(0.7, 1.9), 0, rand(0.25, 0.45), 0.045, FLAME[Math.floor(Math.random() * 3)], -0.5, 1);
        }
        continue;
      }
      // Ausbruch: trifft, wer jetzt darauf steht – auch die eigene Brut
      const dp = Math.hypot(this.x - o.x, this.z - o.z);
      if (!this.dead && dp < o.r + PLAYER_R * 0.5 && (!level || Math.abs(this.y - oy) < 1.2)) {
        const hp = this.hp;
        this.hurt(o.dmg, o.x, o.z);
        if (this.hp < hp && !this.dead) this.addSear(METEOR_SEAR);
      }
      for (const e of this.enemies) {
        if (e.state === S_DYING || e.type === 'lord' || e.def.fly > 0) continue;
        if (Math.hypot(e.x - o.x, e.z - o.z) > o.r + e.def.radius || (level && Math.abs(e.y - oy) > 1.2)) continue;
        e.burn = BURN_TIME;
        this.damage(e, 5, 0, 0, e.x, e.y + e.def.h * 0.5, e.z, false, true);
      }
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * 6.283,
          d = Math.sqrt(Math.random()) * o.r * 0.8;
        this.parts.spawn(o.x + Math.cos(a) * d, oy + 0.1, o.z + Math.sin(a) * d, Math.cos(a) * rand(0, 1.2), rand(3, 8), Math.sin(a) * rand(0, 1.2), rand(0.35, 0.75), 0.08, FLAME[i % 3], 6, 1);
      }
      this.addDecal(o.x, o.z, 1.7, [0.22, 0.09, 0.04]);
      this.shake = Math.min(2.5, this.shake + 0.9 / (1 + dp * 0.4));
      this.sfx.erupt();
    }
    this.omens = this.omens.filter((o) => o.t < o.at + OMEN_BURN);
  }

  /** Der Fürst fällt: seine Brut zerfällt mit ihm, seine Flüche verpuffen, die Gruft hält den Atem an. */
  private lordFalls(): void {
    for (const o of this.enemies) {
      if (o.state === S_DYING || o.type === 'lord') continue;
      o.state = S_DYING;
      o.t = 0;
      o.flash = 1;
      this.parts.burst(o.x, o.y + o.def.fly + o.def.h * 0.5, o.z, 10, o.def.gore, 3, 0.7, 0.06, 2.4);
    }
    for (const s of this.shots) s.life = 0;
    for (const s of this.globs) s.done = true;
    this.omens = this.omens.filter((o) => o.t >= o.at);
    this.endFlood();
    // mit ihm legt sich die Front; Male, die noch glimmen, verlöschen
    this.bolts = this.bolts.filter((b) => b.t >= b.at);
    this.endFront();
    // ... und das Schneetreiben; Zapfen, die noch hängen, bleiben oben
    this.icicles = this.icicles.filter((o) => o.t >= o.at - ICICLE_FALL);
    if (this.whiteK >= 1) this.whiteT = Math.min(this.whiteT, 0.01);
    // ... und der Funkensturm; Glutbrocken, deren Mal erst glimmt, bleiben am Himmel
    this.meteors = this.meteors.filter((m) => m.t >= m.at - METEOR_FALL);
    this.endCinders();
    // ... und die Abriegelung ist aufgehoben, sein Schneidstrahl erloschen
    this.cutter = null;
    this.endLockdown();
    this.bossKills++;
    this.calmT = BOSS_DIE + BOSS_CALM;
    this.budget = Math.min(this.budget, 4);
    this.banner = 'GEFALLEN!';
    this.bannerCol = WHITE;
    this.bannerSub = 'DIE GRUFT ZÜRNT - IHRE BRUT WIRD STÄRKER';
    this.bannerSubCol = BLOOD;
    this.bannerT = 2.6;
    this.shake = 2.5;
    this.sfx.bossDie();
  }

  /** Todeskampf: er zerbirst in einer Reihe von Explosionen, dann fällt die Beute und ein Segen winkt. */
  private lordDying(e: Enemy, dt: number): void {
    const cy = e.y + e.def.fly + e.def.h * 0.5;
    if (e.t < e.dieT) {
      if (Math.random() < dt * 10) {
        const x = e.x + rand(-0.7, 0.7),
          y = cy + rand(-0.8, 0.8),
          z = e.z + rand(-0.7, 0.7);
        this.flashes.push({ x, y, z, radius: 6, col: Math.random() < 0.5 ? this.bossCol : WHITE, t: 0, life: 0.25, ball: rand(0.35, 0.75) });
        this.parts.burst(x, y, z, 12, e.def.gore, 5, 0.7, 0.07, 2.5);
        this.shake = Math.min(2.5, this.shake + 0.35);
        this.sfx.kill(false);
      }
      return;
    }
    this.flashes.push({ x: e.x, y: cy, z: e.z, radius: 16, col: this.bossCol, t: 0, life: 0.7, ball: 2.6 });
    this.parts.burst(e.x, cy, e.z, 120, e.def.gore, 8, 1.2, 0.09, 3.5);
    this.parts.burst(e.x, cy, e.z, 40, WHITE, 5, 0.6, 0.06, 3);
    this.rings.push({ x: e.x, z: e.z, radius: 9, col: this.bossCol, t: 0, life: 0.7, glow: 1.4 });
    this.addDecal(e.x, e.z, 2.6, this.ash || this.hell ? [0.3, 0.12, 0.05] : this.tech ? [0.08, 0.3, 0.16] : [0.3, 0.1, 0.4]);
    this.endFlood();
    this.shake = 2.5;
    this.screenFlash = Math.max(this.screenFlash, 0.3);
    this.sfx.explode();
    // Beute: fliegt dem Spieler zu, wo immer er steht
    this.bring('heart', e.x + 0.5, e.z);
    this.bring('heart', e.x - 0.5, e.z);
    this.bring('core', e.x, e.z + 0.5, this.nextCore());
    // ... und ein erloschenes Lebenslicht entzündet sich neu – solange die Gruft noch welche hergibt
    if (this.lives < this.diff.lives && this.lifeStock > 0) {
      this.bring('life', e.x, e.z - 0.5);
      this.lifeStock--;
      this.lifeCool = LIFE_COOL;
    }
    this.boss = null;
    this.choiceT = 1.1;
  }

  /** Wie drop(), aber die Beute findet von selbst zum Spieler. */
  private bring(kind: PickupKind, x: number, z: number, core: CoreKind = 'split'): void {
    this.pickups.push({ x, y: this.arena.groundAt(x, z) + 1, z, kind, core, t: 0, ttl: 12, orbit: false, homing: true });
  }

  /**
   * Gelände unter einem Monster: Läufer stehen auf dem Boden und fallen über Kanten hinab;
   * Flieger gleiten über alles hinweg und steigen schon vor einer Kante auf deren Höhe.
   */
  private settleEnemy(e: Enemy, ground: boolean, dt: number): void {
    const A = this.arena;
    if (!ground) {
      const g = A.groundBox(e.x, e.z, 0.7);
      e.y += clamp(g - e.y, -4 * dt, 6 * dt);
      return;
    }
    const g = A.groundBox(e.x, e.z, e.def.radius * 0.8);
    if (e.vy === 0 && g >= e.y - STEP_UP) {
      e.y = g;
      return;
    }
    e.vy -= GRAVITY * dt;
    e.y += e.vy * dt;
    if (e.y > g) return;
    e.y = g;
    e.vy = 0;
  }

  /** Schiebt ein Monster beiseite: Läufer nie in die Glut, den Fürsten nie unter niedrige Decken. */
  private shove(e: Enemy, dx: number, dz: number): void {
    const A = this.arena;
    const r = e.def.radius * 0.8;
    if (e.type === 'wraith') this.drift(e, dx, dz);
    else if (e.type === 'bat') A.moveAir(e, dx, dz, r, e.y + e.def.fly, e.y + e.def.fly + e.def.h);
    else if (e.def.fly === 0) A.moveGround(e, dx, dz, r);
    else A.move(e, dx, dz, r, e.type === 'lord' ? A.tall : e.type === 'skull' ? A.hard : A.solid);
  }

  /** Der Schemen kennt keine Mauern: er treibt frei durch den Raum und bleibt nur in der Arena. */
  private drift(e: Enemy, dx: number, dz: number): void {
    e.x = clamp(e.x + dx, 1.2, this.arena.w - 1.2);
    e.z = clamp(e.z + dz, 1.2, this.arena.h - 1.2);
  }

  private updateEnemies(real: number): void {
    const A = this.arena;
    const px = this.x,
      pz = this.z;
    const terrain = A.hasHeights || A.hasWater;
    if (this.hatch.length) this.hatchOut();
    let lost = 0;
    this.albT -= real;
    this.gazes.length = 0;
    this.stareVol = this.stareK = 0;
    // der Schwarm: wie viele fliegen, wie viele davon schreien oder stürzen gerade
    this.stoops.length = 0;
    this.stoopT -= real;
    const before = this.stooping;
    this.flock = this.stooping = 0;
    for (const e of this.enemies) {
      if (e.type !== 'bat' || e.state === S_DYING) continue;
      this.flock++;
      if (e.state === S_WINDUP || e.state === S_LEAP) this.stooping++;
    }
    // ein Stoß ist vorbei (vorbeigeschossen, zugebissen oder abgefangen): in den ersten Wellen
    // lässt der Schwarm danach einen Atemzug vergehen, bevor die nächste schreit
    if (this.stooping < before && this.wave < BAT_TWO) {
      this.stoopT = Math.max(this.stoopT, (rand(BAT_REST0, BAT_REST1) * (BAT_TWO - this.wave)) / (BAT_TWO - BAT_FROM));
    }

    for (const e of this.enemies) {
      const d = e.def;
      if (e.type === 'alb') {
        // der Alb verbirgt sich, solange er schleicht – wer ihn trifft, anzündet, erstarren lässt
        // oder durchs Wasser treibt, sieht ihn
        e.fuse = Math.max(0, e.fuse - real);
        const shown = e.state !== S_CHASE || e.fuse > 0 || e.burn > 0 || e.daze > 0 || e.flash > 0.05 || e.sink > 0.3 || this.slowOf(e) < 1;
        e.veil = damp(e.veil, shown ? 0 : 1, shown ? 18 : 2.4, real);
      }
      e.flash = Math.max(0, e.flash - real * 9);
      e.wardFlash = Math.max(0, e.wardFlash - real * 6);
      e.chill = Math.max(0, e.chill - real);
      // Raureif und Frosthauch: erstarrte Monster leben in Zeitlupe – sie laufen, schlagen und
      // zaubern langsamer. Wer schon zerfällt, zerfällt im gewohnten Tempo.
      const slowed = e.state === S_DYING ? 1 : this.slowOf(e);
      const dt = real * slowed;
      // auf blankem Eis kommen Läufer nur träge in Fahrt – und schlittern weit, wenn man sie trifft
      const slick = d.fly === 0 && A.hasIce && A.onIce(e.x, e.z);
      const acc = 1 - Math.exp(-(slick ? ICE_ACC : 8) * dt);
      const kdec = Math.exp(-(slick ? ICE_KDEC : 7) * dt);
      if (slowed < 1 && Math.random() < real * 7) {
        this.parts.spawn(e.x + rand(-0.3, 0.3) * d.w, e.y + d.fly + d.h * rand(0.2, 0.95), e.z + rand(-0.3, 0.3) * d.w, 0, rand(-0.5, -0.1), 0, rand(0.3, 0.5), 0.04, FROST, 0, 1);
      }
      e.t += dt;
      // Flieger schweben über die Glut hinweg; wer läuft, muss außen herum – oder brennt
      const ground = d.fly === 0;
      // (Blutschwingen fliegen in ihrer eigenen Höhe)
      if (e.type === 'bat') this.soar(e, dt);
      else if (terrain) this.settleEnemy(e, ground, dt);
      // Wasser: Läufer waten hindurch und werden langsam; was brennt, erlischt
      const inWater = terrain && ground && e.state !== S_DYING && e.vy === 0 && A.inWater(e.x, e.z);
      if (inWater) {
        if (e.sink < 0.05 && Math.hypot(e.x - px, e.z - pz) < 14) this.splash(e.x, e.z, 6, Math.random() < 0.3 ? 0.35 : 0);
        e.burn = 0;
      }
      const inLava = ground && A.hasLava && e.state !== S_DYING && A.inLava(e.x, e.z);
      if (inLava) {
        if (e.sink < 0.05) {
          // hineingestoßen: es zischt und spritzt
          this.sfx.sizzle(false);
          for (let i = 0; i < 10; i++) {
            this.parts.spawn(e.x + rand(-0.3, 0.3), A.surfaceAt(e.x, e.z) + 0.05, e.z + rand(-0.3, 0.3), rand(-1.5, 1.5), rand(1.5, 3.5), rand(-1.5, 1.5), rand(0.3, 0.6), 0.055, EMBER_COLS[i % 3], 5, 1);
          }
        }
        e.burn = BURN_TIME;
      }
      e.sink = damp(e.sink, inLava || inWater ? 1 : 0, 12, dt);
      if (e.burn > 0 && e.state !== S_DYING) {
        // Brand frisst sich durch: große Monster verlieren entsprechend mehr (der Fürst nicht mehr als ein Koloss)
        e.burn -= dt;
        e.hp -= (0.8 + 0.08 * Math.min(d.hp, 30)) * dt;
        if (Math.random() < dt * 26) {
          this.parts.spawn(
            e.x + rand(-0.3, 0.3) * d.w,
            e.y + d.fly + d.h * rand(0.25, 0.85),
            e.z + rand(-0.3, 0.3) * d.w,
            rand(-0.3, 0.3),
            rand(0.9, 1.9),
            rand(-0.3, 0.3),
            rand(0.25, 0.45),
            0.07,
            FLAME[Math.floor(Math.random() * 3)],
            -1.5,
            1,
          );
        }
        if (e.hp <= 0) {
          this.kill(e, true);
          continue;
        }
      }
      if (e.state === S_SPAWN) {
        if (e.t >= e.spawnT) {
          e.state = S_CHASE;
          e.t = 0;
        }
        continue;
      }
      if (e.state === S_DYING) {
        if (e.type === 'lord') this.lordDying(e, dt);
        if (e.t >= e.dieT) e.gone = true;
        continue;
      }
      if (e.state === S_DOWN) {
        // das Gebein des Wiedergängers: liegt still, beginnt zu zucken – und fügt sich wieder zusammen
        if (e.t > DOWN_TIME - DOWN_STIR && Math.random() < dt * 16) {
          this.parts.spawn(e.x + rand(-0.3, 0.3), e.y + rand(0.05, 0.35), e.z + rand(-0.3, 0.3), 0, rand(0.6, 1.7), 0, rand(0.3, 0.6), 0.045, GRAVE, -0.4, 1);
        }
        if (e.t >= DOWN_TIME) this.arise(e);
        continue;
      }
      e.cool -= dt;
      e.frenzy = Math.max(0, e.frenzy - dt);
      e.jolt = Math.max(0, e.jolt - dt);
      // Galle ätzt auch die Brut – nur wer fliegt oder springt, kommt trocken hinüber
      if (this.puddles.length && ground && e.state !== S_LEAP && this.soak(e, dt)) continue;

      const dx = px - e.x,
        dz = pz - e.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const ux = dx / dist,
        uz = dz / dist;
      // Irrlichter schlüpfen durch die Stäbe der Fallgitter, Speier spucken hindurch
      const slip = e.type === 'skull';
      // der Schemen schwebt durch jede Mauer
      const ghost = e.type === 'wraith';
      // freie Bahn zum Spieler? Für Läufer zählt Glut dabei als Hindernis
      // (Blutschwingen brauchen freie Bahn im Raum: über Mäuerchen hinweg, unter Dächern hindurch)
      const see =
        ghost ||
        (e.type === 'bat'
          ? A.airLine(e.x, e.y + d.fly, e.z, px, this.y + d.fly, pz, d.h)
          : ground
            ? A.losWalk(e.x, e.z, px, pz)
            : A.los(e.x, e.z, px, pz, slip || e.type === 'spitter' ? A.hard : A.solid));
      // Hiebe und Bisse treffen nur, wer auf gleicher Höhe steht – nicht den, der oben an der Kante lehnt
      const level = Math.abs(e.y - this.y) < 0.75;
      let nx = ux,
        nz = uz;
      e.detour -= dt;
      if (!see || e.detour > 0) {
        A.flowDir(e.x, e.z, tmpDir, ground, slip);
        nx = tmpDir.x;
        nz = tmpDir.z;
      }
      // Fühlung: sehen oder aus der Nähe wittern. Reißt beides ab, bleibt nur die Fährte – und wer
      // weit abgehängt ist, den holt die Gruft zurück (Geister, Fürst und Langfinger ausgenommen)
      let trail = 1;
      if (!slip && !ghost && e.type !== 'lord' && e.type !== 'thief' && !this.dead) {
        e.senseT -= real;
        if (e.senseT <= 0) {
          e.senseT += SENSE_EVERY;
          const steps = this.stepsAt(e.x, e.z, ground);
          // (unter dem Vorzeichen Hetzjagd verliert niemand die Fährte)
          if ((steps >= 0 && steps <= SENSE_STEPS) || e.frenzy > 0 || this.mutator === 'hunt' || (dist < SIGHT && (see || A.los(e.x, e.z, px, pz, A.shot)))) e.track = Math.min(e.track, 0);
          else {
            e.track += SENSE_EVERY;
            if (e.track > RECALL_AFTER && (steps < 0 || steps > RECALL_STEPS) && this.recall(e, dist)) continue;
          }
        }
        if (e.track > TRACK_LOST) {
          trail = TRAIL_SPEED;
          lost++;
        }
      }
      // Raserei (Mal), der Glockenschlag des Glöckners und Hetzjagd (Mutator) machen Beine
      const haste = e.mark === 'haste';
      const fast = haste || e.frenzy > 0;
      const slow = !ground ? 1 : this.floodPhase >= 2 && this.flood - e.y > FLOOD_DEEP ? FLOOD_SLOW : inWater ? WATER_SLOW_MOB : 1;
      // der Langfinger rennt immer gleich schnell – er soll einzuholen bleiben
      const spd = d.speed * (e.type === 'thief' ? 1 : this.speedMul * (haste ? 1.45 : fast ? 1.4 : 1) * (this.mutator === 'hunt' ? 1.25 : 1)) * slow * trail;
      if (fast && Math.random() < dt * 18) {
        this.parts.spawn(e.x + rand(-0.25, 0.25) * d.w, e.y + d.fly + d.h * rand(0.1, 0.75), e.z + rand(-0.25, 0.25) * d.w, 0, rand(0.2, 0.9), 0, 0.32, 0.05, haste ? MARKS.haste.col : BRASS, 0, 1);
      }
      let wx = 0,
        wz = 0;

      // benommen: steht, taumelt und holt zu nichts aus – gleich, was es ist
      const dazed = e.daze > 0;
      if (dazed) {
        e.daze -= dt;
        e.cool = Math.max(e.cool, 0.25);
      }
      // Rotte: der Tross hält sich beim Bannerträger, bis der das Zeichen gibt oder der Spieler zu nahe kommt
      if (e.escort) {
        if (!e.lead) e.escort = false;
        else if (dist < ESCORT_NEAR) this.rally(e.lead);
      }
      if (e.escort && !dazed) {
        this.follow(e, spd, nx, nz);
        wx = tmpDir.x;
        wz = tmpDir.z;
      }
      switch (dazed || e.escort ? null : e.type) {
        case 'grunt':
        case 'brute':
        case 'revenant':
        case 'slime':
        case 'slimeM':
        case 'slimeS':
        case 'imp':
          if (e.state === S_CHASE) {
            // Gallerte schnellen vor und sacken zusammen
            const pace = d.hop ? ((e.anim * d.hop) % 1 < HOP_AIR ? 1.45 : 0.2) : 1;
            wx = nx * spd * pace;
            wz = nz * spd * pace;
            if (e.type === 'imp' && see && dist > 1.6) {
              // Wichte huschen im Zickzack heran, jeder in seinem Takt – erst kurz vor dem Ziel geradeaus
              const weave = Math.sin(e.anim * 2.6 + e.seed) * IMP_WEAVE;
              const cs = Math.cos(weave),
                sn = Math.sin(weave);
              wx = (nx * cs - nz * sn) * spd;
              wz = (nx * sn + nz * cs) * spd;
            }
            if (dist < d.reach && level && e.cool <= 0 && !this.dead) {
              e.state = S_WINDUP;
              e.t = 0;
            }
          } else if (e.state === S_WINDUP) {
            wx = nx * spd * 0.3;
            wz = nz * spd * 0.3;
            if (e.t >= d.windup * (fast ? 0.7 : 1)) {
              if (dist < d.reach + 0.4 && level) this.hurt(d.damage, e.x, e.z, e.type);
              if (e.type === 'brute') {
                // Faustschlag in den Boden
                this.shake = Math.min(2.5, this.shake + 0.9 / (1 + dist * 0.3));
                this.parts.burst(e.x + ux * 0.8, e.y + 0.1, e.z + uz * 0.8, 14, [0.6, 0.55, 0.7], 3, 0.5, 0.06, 2.5, 0.2);
              }
              e.state = S_RECOVER;
              e.t = 0;
            }
          } else if (e.t >= d.recover) {
            e.state = S_CHASE;
            e.cool = 0.15;
          }
          break;

        case 'skull': {
          // Schlangenlinien, kurz vor dem Ziel dann geradeaus
          const weave = dist > 2 ? Math.sin(e.anim * 4 + e.seed) * 0.75 : 0;
          const cs = Math.cos(weave),
            sn = Math.sin(weave);
          wx = (nx * cs - nz * sn) * spd;
          wz = (nx * sn + nz * cs) * spd;
          if (dist < d.reach && level && !this.dead) {
            this.hurt(d.damage, e.x, e.z, e.type);
            this.kill(e, false);
          }
          break;
        }

        case 'spitter':
          if (e.state === S_CHASE) {
            const side = Math.sin(e.anim * 0.45 + e.seed) > 0 ? 1 : -1;
            if (!see || dist > 9) {
              wx = nx * spd;
              wz = nz * spd;
            } else if (dist < 4.5) {
              wx = (-ux * 0.8 - uz * side * 0.5) * spd;
              wz = (-uz * 0.8 + ux * side * 0.5) * spd;
            } else {
              wx = -uz * side * spd * 0.6;
              wz = ux * side * spd * 0.6;
            }
            if (see && dist < d.reach && e.cool <= 0 && !this.dead && A.sight(e.x, e.y + 0.62, e.z, px, this.y + 0.5, pz)) {
              e.state = S_WINDUP;
              e.t = 0;
            }
          } else if (e.state === S_WINDUP) {
            if (e.t >= d.windup) {
              // leicht vorhalten
              const lead = Math.min(0.35, dist / 7 / 3);
              const tx = px + this.pvx * lead - e.x,
                tz = pz + this.pvz * lead - e.z;
              const tl = Math.hypot(tx, tz) || 1;
              const sv = 6.2 * this.diff.speed;
              // zielt auch in der Höhe: hinauf auf die Terrasse, hinab auf den Markt
              const vy = ((this.y + 0.5 - (e.y + 0.62)) * sv) / Math.max(tl, 1);
              this.shots.push({ x: e.x + (tx / tl) * 0.3, y: e.y + 0.62, z: e.z + (tz / tl) * 0.3, vx: (tx / tl) * sv, vy, vz: (tz / tl) * sv, life: 4, kind: 0, dmg: d.damage });
              this.sfx.spit();
              e.state = S_RECOVER;
              e.t = 0;
              e.cool = (Math.max(1.4, 2.6 - this.wave * 0.07) + rand(0, 0.6)) * (fast ? 0.6 : 1);
            }
          } else if (e.t >= d.recover) {
            e.state = S_CHASE;
          }
          break;

        case 'bloater':
          wx = nx * spd;
          wz = nz * spd;
          if (e.state === S_CHASE) {
            if (dist < d.reach && level && !this.dead) {
              e.state = S_WINDUP;
              e.t = 0;
            }
          } else if (e.state === S_WINDUP) {
            wx *= 0.5;
            wz *= 0.5;
            e.flash = 0.35 + 0.35 * Math.sin(e.t * 40);
            if (e.t >= d.windup) this.kill(e, false);
          }
          break;

        case 'leaper':
          this.leaper(e, dt, dist, ux, uz, nx, nz, spd, see, level, fast);
          wx = tmpDir.x;
          wz = tmpDir.z;
          break;

        case 'wraith':
          this.wraith(e, dt, dist, ux, uz, spd, level, fast);
          // ist er gerade gehuscht, steht er schon woanders
          if (e.state === S_SPAWN) continue;
          wx = tmpDir.x;
          wz = tmpDir.z;
          break;

        case 'toad':
          this.toad(e, dist, ux, uz, nx, nz, spd, see, fast);
          wx = tmpDir.x;
          wz = tmpDir.z;
          break;

        case 'ringer':
          this.ringer(e, dist, ux, uz, nx, nz, spd, see);
          wx = tmpDir.x;
          wz = tmpDir.z;
          break;

        case 'thief':
          this.thief(e, dt, dist, spd);
          // entwischt?
          if (e.state === S_DYING) continue;
          wx = tmpDir.x;
          wz = tmpDir.z;
          break;

        case 'alb':
          this.alb(e, dt, dist, ux, uz, nx, nz, spd, see, level, fast);
          wx = tmpDir.x;
          wz = tmpDir.z;
          break;

        case 'basilisk':
          this.basilisk(e, dt, dist, ux, uz, nx, nz, spd, fast);
          wx = tmpDir.x;
          wz = tmpDir.z;
          break;

        case 'banshee':
          this.banshee(e, dist, ux, uz, nx, nz, spd, see, fast);
          wx = tmpDir.x;
          wz = tmpDir.z;
          break;

        case 'flayer':
          this.flayer(e, dt, dist, ux, uz, nx, nz, spd, see, level, fast);
          wx = tmpDir.x;
          wz = tmpDir.z;
          break;

        case 'pyro':
          this.pyro(e, dist, ux, uz, nx, nz, spd, see, fast);
          wx = tmpDir.x;
          wz = tmpDir.z;
          break;

        case 'bat':
          this.bat(e, dt, dist, ux, uz, nx, nz, spd, see, fast);
          wx = tmpDir.x;
          wz = tmpDir.z;
          break;

        case 'lord':
          this.lord(e, dt, dist, ux, uz);
          // ist er gerade durch den Raum gesprungen, steht er schon woanders
          if (e.state === S_SPAWN) continue;
          wx = tmpDir.x;
          wz = tmpDir.z;
          break;
      }

      if (e.pack && e.packT >= 0) {
        // der Bannerträger holt zum ersten Mal aus: das ist das Zeichen
        e.packT += dt;
        if (e.state === S_WINDUP || e.state === S_LEAP || e.packT > ESCORT_TIME) this.rally(e);
      }
      e.anim += dt * (0.4 + (0.6 * Math.hypot(wx, wz)) / Math.max(spd, 0.01));
      e.vx += (wx - e.vx) * acc;
      e.vz += (wz - e.vz) * acc;
      e.kx *= kdec;
      e.kz *= kdec;
      let bumped: boolean;
      if (ghost) {
        this.drift(e, (e.vx + e.kx) * dt, (e.vz + e.kz) * dt);
        bumped = false;
      } else if (e.type === 'bat') {
        bumped = A.moveAir(e, (e.vx + e.kx) * dt, (e.vz + e.kz) * dt, d.radius * 0.8, e.y + d.fly, e.y + d.fly + d.h);
        // stößt sie beim Kreisen an (eine Mauer, ein Dach, zu niedrig für ihre Höhe), dreht sie um –
        // und zieht ihren Kreis fortan enger
        if (bumped && e.state === S_CHASE && e.wheelT <= 0) {
          e.wheel = -e.wheel;
          e.wheelT = 0.8;
          e.fuse = Math.min(BAT_TIGHT, e.fuse + 0.7);
        }
      } else if (ground && A.hasLava) {
        // aus eigenem Antrieb nie in die Glut – Rückstoß dagegen schleudert sie auch hinein
        bumped = A.moveGround(e, e.vx * dt, e.vz * dt, d.radius * 0.8);
        A.moveStep(e, e.kx * dt, e.kz * dt, d.radius * 0.8);
      } else if (ground) {
        // Läufer nehmen Treppen, aber keine Kanten – hinunter fallen sie einfach
        bumped = A.moveStep(e, (e.vx + e.kx) * dt, (e.vz + e.kz) * dt, d.radius * 0.8);
      } else {
        bumped = A.move(e, (e.vx + e.kx) * dt, (e.vz + e.kz) * dt, d.radius * 0.8, e.type === 'lord' ? A.tall : slip ? A.hard : A.solid);
      }
      // Der Sichtstrahl ist dünn, der Körper nicht: wer trotz freier Sicht an einer Ecke hängt, nimmt den Weg außen herum
      if (bumped && ground && see) e.detour = 0.5;
    }

    this.lost = lost;
    // die ersten Male steht dabei, was eben geschehen ist
    if (lost >= 4) this.learn('faehrte');

    // Gedränge auflösen
    const list = this.enemies;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      // (über einen Haufen Gebein steigt man hinweg)
      if (a.state === S_DYING || a.state === S_DOWN) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.state === S_DYING || b.state === S_DOWN) continue;
        // (was hoch über dem anderen fliegt, drängt ihn nicht)
        if ((a.type === 'bat' || b.type === 'bat') && Math.abs(a.y - b.y) > 0.7) continue;
        const dx = b.x - a.x,
          dz = b.z - a.z;
        const min = (a.def.radius + b.def.radius) * 0.92;
        const d2 = dx * dx + dz * dz;
        if (d2 >= min * min) continue;
        const d = Math.sqrt(d2);
        let nx: number, nz: number;
        if (d < 1e-4) {
          const ang = Math.random() * 6.283;
          nx = Math.cos(ang);
          nz = Math.sin(ang);
        } else {
          nx = dx / d;
          nz = dz / d;
        }
        // schwere Monster weichen weniger; niemand wird dabei in die Glut gedrängt
        const wa = b.def.radius / (a.def.radius + b.def.radius);
        const push = (min - d) * 0.6;
        this.shove(a, -nx * push * wa, -nz * push * wa);
        this.shove(b, nx * push * (1 - wa), nz * push * (1 - wa));
      }
      // nicht im Spieler stehen
      const dx = a.x - px,
        dz = a.z - pz;
      const min = a.def.radius + PLAYER_R;
      const d2 = dx * dx + dz * dz;
      // (eine Blutschwinge über seinem Kopf oder im Sturz schiebt er nicht beiseite)
      if (d2 < min * min && d2 > 1e-6 && a.state !== S_SPAWN && !(a.type === 'bat' && (a.state === S_LEAP || a.y - this.y > 0.9))) {
        const d = Math.sqrt(d2);
        this.shove(a, (dx / d) * (min - d), (dz / d) * (min - d));
      }
    }

    if (list.some((e) => e.gone)) this.enemies = list.filter((e) => !e.gone);
  }

  /** Schritte Weg von dort bis zum Spieler (zu Fuß um Glut und Kanten herum); -1: kein Weg */
  private stepsAt(x: number, z: number, ground: boolean): number {
    const A = this.arena;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= A.w || cz >= A.h) return -1;
    return (ground ? A.flowWalk : A.flow)[cz * A.w + cx];
  }

  /**
   * Abgehängt und außer Sicht: die Gruft holt das Monster zurück. Es verschwindet ohne Aufhebens,
   * sein Preis fließt in den Nachschub – der tritt an den Brutpforten beim Spieler neu an.
   * Rotten bleiben beisammen, Gezeichnete bleiben in der Arena: die will man noch erlegen.
   */
  private recall(e: Enemy, dist: number): boolean {
    if (e.state !== S_CHASE || e.mark || e.banner || e.lead || e.pack || e.daze > 0) return false;
    if (dist < 30 && this.arena.los(e.x, e.z, this.x, this.z, this.arena.shot)) return false;
    e.state = S_DYING;
    e.t = 0;
    e.dieT = 0;
    e.gone = true;
    this.budget += e.def.cost;
    this.recalls++;
    return true;
  }

  // ---------------------------------------------------------------- Die neue Brut

  /**
   * Die Brut erledigt sich gegenseitig: zählt als Kill des Spielers – und doppelt, denn er hat sie
   * dorthin gelockt.
   */
  private ownGoal(e: Enemy): void {
    const bonus = Math.round(e.def.score * this.level * this.greed);
    this.kill(e, true);
    this.score += bonus;
    this.ownGoals++;
    if (this.popupT < 0.5) {
      this.popup = 'EIGENTOR!';
      this.popupCol = BILE;
      this.popupT = 1.1;
    }
  }

  /**
   * Ein Läufer steht in der Galle: sie verätzt ihn wie den Spieler. Unken macht die eigene Galle
   * nichts, Gallerte saugen sie auf und werden giftig. true, wenn das Monster daran zugrunde ging.
   */
  private soak(e: Enemy, dt: number): boolean {
    if (e.type === 'toad' || e.type === 'lord' || e.toxic) return false;
    let inside = false;
    for (const p of this.puddles) {
      const k = Math.min(1, (p.life - p.t) / 1.2);
      if (Math.abs(e.y - p.y) < 0.4 && Math.hypot(e.x - p.x, e.z - p.z) < p.r * (0.6 + 0.4 * k)) {
        inside = true;
        break;
      }
    }
    if (!inside) {
      e.acid = Math.max(0, e.acid - dt * 0.5);
      return false;
    }
    const d = e.def;
    if (d.hop) {
      // der Gallert trinkt sich voll
      e.toxic = true;
      e.flash = 0.8;
      this.parts.burst(e.x, e.y + d.h * 0.4, e.z, 12, BILE, 2.6, 0.5, 0.05, 1.5);
      this.sfx.squelch(e.type === 'slimeS');
      if (Math.hypot(e.x - this.x, e.z - this.z) < 12) this.learn('gift');
      return false;
    }
    e.acid += dt;
    if (e.acid < ACID_TICK) return false;
    e.acid -= ACID_TICK;
    e.hp -= ACID_DMG;
    e.flash = 0.7;
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * 6.283;
      this.parts.spawn(e.x + Math.cos(a) * 0.2, e.y + 0.05, e.z + Math.sin(a) * 0.2, Math.cos(a) * rand(0.2, 0.9), rand(1, 2.4), Math.sin(a) * rand(0.2, 0.9), rand(0.3, 0.5), 0.045, BILE, 4, 1);
    }
    if (Math.hypot(e.x - this.x, e.z - this.z) < 12) this.sfx.sizzle(false);
    if (e.hp > 0) return false;
    this.ownGoal(e);
    this.learn('galle');
    return true;
  }

  /**
   * Legt eine Pfütze Galle ab. In Glut, Wasser und Flut verzischt sie, und auf Stufen und an Kanten
   * fände sie keinen Halt: dann false.
   */
  private pool(x: number, z: number, y: number, r: number, life: number): boolean {
    const A = this.arena;
    if (A.inLava(x, z) || A.inWater(x, z) || this.flood > A.groundAt(x, z) + 0.02 || Number.isNaN(A.levelAt(x, z, r * 0.5))) return false;
    if (this.puddles.length >= PUDDLE_MAX) this.puddles.shift();
    this.puddles.push({ x, y, z, r, t: 0, life, rot: Math.random() * 6.283 });
    return true;
  }

  /**
   * Der Häscher im Satz reißt um, was in seiner Bahn steht: es fliegt zur Seite. Ob es dabei auch
   * einen Schlag einsteckt, entscheidet sich bei der Landung (siehe crash).
   */
  private plough(e: Enemy): void {
    const d = e.def;
    for (const o of this.enemies) {
      if (o === e || o.jolt > 0 || o.state === S_DYING || o.state === S_SPAWN || o.state === S_DOWN || o.type === 'lord' || o.type === 'wraith' || o.def.fly > 0.3) continue;
      if (Math.abs(o.y - e.y) > 0.9) continue;
      const bx = o.x - e.x,
        bz = o.z - e.z;
      if (Math.hypot(bx, bz) > d.radius + o.def.radius + 0.12) continue;
      o.jolt = 0.9;
      // zur Seite weg – auf die Seite, auf der es ohnehin stand
      const side = bz * e.leapX - bx * e.leapZ >= 0 ? 1 : -1;
      const push = BUMP_PUSH * Math.min(1, o.def.knock / 3);
      o.kx += (e.leapX * 0.45 - e.leapZ * side * 0.9) * push;
      o.kz += (e.leapZ * 0.45 + e.leapX * side * 0.9) * push;
      this.parts.burst(o.x, o.y + 0.08, o.z, 4, DUST, 2, 0.4, 0.05, 2, 0.2);
      this.sfx.bump(this.volAt(o.x, o.z));
      (e.swept ??= []).push(o);
    }
  }

  /**
   * Der Häscher landet. Hat er den Spieler verfehlt, war der Satz ein Eigentor: alles, was er dabei
   * umgerissen hat, steckt einen Schlag ein (ein Schild zerspringt stattdessen). Wer ausweicht,
   * lässt die Brut die Arbeit tun.
   */
  private crash(e: Enemy): void {
    const swept = e.swept;
    e.swept = null;
    if (!swept || e.struck || this.dead) return;
    let felled = false;
    for (const o of swept) {
      if (o.state === S_DYING || o.gone) continue;
      const hy = o.y + o.def.fly + o.def.h * 0.5;
      this.parts.burst(o.x, hy, o.z, 7, o.def.gore, 2.8, 0.5, 0.055, 1.4);
      if (o.ward > 0) {
        o.ward = 0;
        o.wardFlash = 1;
        this.sfx.shatter();
        continue;
      }
      o.hp -= BUMP_DMG;
      o.flash = 1;
      if (o.hp <= 0) {
        this.ownGoal(o);
        felled = true;
      }
    }
    if (felled) this.learn('satz');
  }

  /** Reißt ein Monster aus dem, was es gerade vorhatte, und lässt es benommen stehen. */
  private stun(o: Enemy, secs: number): void {
    // ein Haufen Gebein taumelt nicht
    if (o.state === S_DOWN) return;
    o.daze = Math.max(o.daze, secs);
    if (o.state === S_LEAP) {
      o.leapT = 0;
      o.swept = null;
    }
    if (o.state !== S_SPAWN) {
      o.state = S_CHASE;
      o.t = 0;
    }
  }

  // ---- Rotten

  /**
   * Im Tross: hält sich dicht beim Bannerträger und zieht mit ihm. Ist der außer Sicht, nimmt es
   * denselben Weg zum Spieler wie er. Schreibt die Wunschbewegung nach tmpDir.
   */
  private follow(e: Enemy, spd: number, nx: number, nz: number): void {
    const L = e.lead!;
    const dx = L.x - e.x,
      dz = L.z - e.z;
    const dl = Math.hypot(dx, dz) || 1;
    const near = L.def.radius + e.def.radius + 0.45;
    // Gallerte hüpfen auch im Tross
    const hop = e.def.hop;
    const pace = hop ? ((e.anim * hop) % 1 < HOP_AIR ? 1.45 : 0.2) : 1;
    if (dl < near) {
      // im Gleichschritt
      tmpDir.x = L.vx;
      tmpDir.z = L.vz;
    } else if (dl < 7 && this.arena.losWalk(e.x, e.z, L.x, L.z)) {
      const k = Math.min(1, 0.4 + (dl - near)) * spd * pace;
      tmpDir.x = (dx / dl) * k;
      tmpDir.z = (dz / dl) * k;
    } else {
      tmpDir.x = nx * spd * pace;
      tmpDir.z = nz * spd * pace;
    }
  }

  /** Der Bannerträger gibt das Zeichen: der Tross löst sich und stürmt los – nicht alle im selben Augenblick. */
  private rally(lead: Enemy): void {
    lead.packT = -1;
    let n = 0;
    for (const m of lead.pack ?? []) {
      if (!m.escort) continue;
      m.escort = false;
      if (m.state === S_DYING) continue;
      m.cool = Math.max(m.cool, rand(0.1, 0.6));
      if (lead.banner) this.parts.burst(m.x, m.y + m.def.h * 0.8, m.z, 5, lead.banner, 2, 0.4, 0.045, 0.5);
      n++;
    }
    if (n && lead.state !== S_DYING) this.sfx.rally(this.volAt(lead.x, lead.z));
  }

  /**
   * Der Bannerträger fällt. Lebt sein ganzer Tross noch, ist die Rotte zersprengt: alle taumeln
   * lange, und jeder Taumelnde zählt. Sonst erschrecken die Übrigen nur kurz.
   */
  private scatter(lead: Enemy, byPlayer: boolean): void {
    const pack = lead.pack!;
    lead.pack = null;
    const left = pack.filter((m) => m.state !== S_DYING && !m.gone);
    const first = byPlayer && left.length === pack.length;
    for (const m of left) {
      m.escort = false;
      m.lead = null;
      m.frenzy = 0;
      this.stun(m, first ? ROUT_DAZE : ROUT_DAZE_LATE);
      if (lead.banner) this.parts.burst(m.x, m.y + m.def.fly + m.def.h, m.z, 6, lead.banner, 1.8, 0.5, 0.045, 0.3);
    }
    if (!first || !left.length) return;
    this.routs++;
    this.score += Math.round(ROUT_SCORE * left.length * this.level * this.greed);
    this.popup = 'ROTTE ZERSPRENGT!';
    this.popupCol = lead.banner ?? WHITE;
    this.popupT = 1.6;
    this.sfx.rout();
  }

  /**
   * Der Glöckner fällt: sein Bann bricht. Wen er aufgepeitscht hat, der taumelt benommen – und fiel
   * er mitten im Ausholen, erschrickt alles, was ihm gerade zuhörte.
   */
  private hush(e: Enemy, tolling: boolean): void {
    const R = e.def.reach;
    let n = 0;
    for (const o of this.enemies) {
      if (o === e || !this.hears(o) || o.state === S_SPAWN) continue;
      if (!(o.frenzy > 0 || (tolling && Math.hypot(o.x - e.x, o.z - e.z) < R + o.def.radius))) continue;
      o.frenzy = 0;
      // was es gerade vorhatte, ist vergessen
      this.stun(o, DAZE_TIME * (tolling ? 1 : 0.65));
      this.parts.burst(o.x, o.y + o.def.fly + o.def.h, o.z, 5, BRASS, 1.6, 0.5, 0.045, 0.3);
      n++;
    }
    if (!n) return;
    this.sfx.hush(this.volAt(e.x, e.z));
    this.learn('bann');
    if (tolling) {
      this.rings.push({ x: e.x, z: e.z, radius: R, col: [0.45, 0.45, 0.5], t: 0, life: 0.5, glow: 0.6 });
      this.popup = 'VERSTUMMT!';
      this.popupCol = BRASS;
      this.popupT = 1.4;
    }
  }

  /** Lautstärke je nach Entfernung zum Spieler */
  private volAt(x: number, z: number): number {
    return clamp(1.2 - Math.hypot(x - this.x, z - this.z) / 13, 0.15, 1);
  }

  /** Gallerte zerfallen: wo eben eines zerplatzt ist, schlüpfen zwei der nächstkleineren Art. */
  private hatchOut(): void {
    const A = this.arena;
    for (const h of this.hatch) {
      const r = ENEMIES[h.type].radius * 0.8;
      for (let i = 0; i < 2; i++) {
        const a = h.seed + i * Math.PI;
        let x = h.x + Math.cos(a) * 0.3,
          z = h.z + Math.sin(a) * 0.3;
        // nicht in die Mauer und nicht vom festen Boden in die Glut
        if (A.collides(x, z, r) || (A.inLava(x, z) && !A.inLava(h.x, h.z))) {
          x = h.x;
          z = h.z;
        }
        const e = this.spawn(h.type, x, z);
        e.spawnT = 0.22;
        e.kx = Math.cos(a) * 4.2;
        e.kz = Math.sin(a) * 4.2;
        // was die Mutter plagte, plagt auch die Kinder
        e.burn = h.burn;
        e.chill = h.chill;
        e.frenzy = h.frenzy;
        e.toxic = h.toxic;
      }
    }
    this.hatch.length = 0;
  }

  /**
   * Häscher: schleicht auf Sprungweite um den Spieler, duckt sich – und springt ihn in gerader
   * Linie an. Wer rechtzeitig zur Seite tritt, an dem fliegt er vorbei; wer springt, durch den
   * hindurch. Schreibt die Wunschbewegung nach tmpDir.
   */
  private leaper(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, level: boolean, fast: boolean): void {
    const A = this.arena;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    if (e.state === S_CHASE) {
      // zu Fuß muss er um die Glut herum – sein Satz aber trägt darüber hinweg
      const clear = see || (A.hasLava && dist < d.reach && A.los(e.x, e.z, this.x, this.z, A.solid));
      if (!see || dist > 5.5) {
        tmpDir.x = nx * spd;
        tmpDir.z = nz * spd;
      } else {
        // umkreist ihn und hält dabei Abstand
        const side = Math.sin(e.anim * 0.3 + e.seed) > 0 ? 1 : -1;
        const pull = clamp((dist - 3.6) * 0.6, -0.8, 0.8);
        tmpDir.x = (ux * pull - uz * side * 0.75) * spd;
        tmpDir.z = (uz * pull + ux * side * 0.75) * spd;
      }
      if (clear && level && e.cool <= 0 && dist < d.reach && dist > 1 && !this.dead) {
        e.state = S_WINDUP;
        e.t = 0;
        this.sfx.leapWarn(this.volAt(e.x, e.z));
      }
      return;
    }
    if (e.state === S_WINDUP) {
      if (e.t < d.windup * (fast ? 0.7 : 1)) return;
      // der Satz geht dorthin, wo der Spieler jetzt steht – und ein Stück darüber hinaus
      e.leapX = ux;
      e.leapZ = uz;
      let far = Math.min(dist + 1.3, LEAP_MAX);
      // über die Glut hinweg, aber nie mitten hinein: dann lieber kürzer
      if (A.hasLava) while (far > 1 && A.inLava(e.x + ux * far, e.z + uz * far)) far -= 0.5;
      e.leapD = e.leapT = far / LEAP_SPEED;
      e.struck = false;
      e.swept = null;
      e.state = S_LEAP;
      e.t = 0;
      this.sfx.leap(this.volAt(e.x, e.z));
      this.parts.burst(e.x, e.y + 0.08, e.z, 6, DUST, 2, 0.4, 0.05, 2, 0.2);
      return;
    }
    if (e.state === S_LEAP) {
      // in kleinen Schritten, damit der Satz nicht durch eine Mauer schlägt
      let left = LEAP_SPEED * Math.min(dt, e.leapT);
      e.leapT -= dt;
      const r = d.radius * 0.8;
      let bumped = false;
      while (left > 0 && !bumped) {
        const s = Math.min(0.2, left);
        const x0 = e.x,
          z0 = e.z;
        // der Satz trägt über die Glut und eine halbe Etage hinauf
        if (A.hasHeights) A.moveStep(e, e.leapX * s, e.leapZ * s, r, DASH_STEP);
        else A.move(e, e.leapX * s, e.leapZ * s, r);
        // eine Ecke streifen bremst ihn nicht – erst eine Mauer, an der es nicht weitergeht
        bumped = Math.hypot(e.x - x0, e.z - z0) < s * 0.4;
        left -= s;
      }
      if (A.hasHeights) {
        e.y = Math.max(e.y, A.groundBox(e.x, e.z, r));
        e.vy = 0;
      }
      e.vx = e.vz = 0;
      // trifft, wen er im Flug streift – ein Mal
      if (!e.struck && !this.dead && Math.hypot(this.x - e.x, this.z - e.z) < d.radius + PLAYER_R + 0.22 && Math.abs(e.y - this.y) < 0.9) {
        e.struck = true;
        this.hurt(d.damage, e.x - e.leapX * 0.5, e.z - e.leapZ * 0.5, e.type);
      }
      this.plough(e);
      if (e.leapT <= 0 || bumped) {
        // gelandet: er schlittert aus und braucht einen Moment
        this.crash(e);
        e.leapT = 0;
        e.state = S_RECOVER;
        e.t = 0;
        e.vx = e.leapX * 2.5;
        e.vz = e.leapZ * 2.5;
        e.cool = rand(1.6, 2.4) * (fast ? 0.7 : 1);
        this.parts.burst(e.x, e.y + 0.08, e.z, 8, DUST, 2.2, 0.4, 0.05, 2, 0.2);
      }
      return;
    }
    if (e.t >= d.recover) e.state = S_CHASE;
  }

  /**
   * Schemen: schwebt geradewegs auf den Spieler zu, durch jede Mauer. Alle paar Sekunden löst er
   * sich auf und setzt sich ein Stück näher wieder zusammen. Seine Berührung zehrt am Rausch.
   * Schreibt die Wunschbewegung nach tmpDir.
   */
  private wraith(e: Enemy, dt: number, dist: number, ux: number, uz: number, spd: number, level: boolean, fast: boolean): void {
    const A = this.arena;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    const cy = e.y + d.fly + d.h * 0.5;
    if (e.state === S_FADE) {
      if (e.t < FADE_TIME) return;
      // näher heran, leicht versetzt – wenn es geht, nicht mitten in eine Mauer
      const far = Math.max(1.9, dist - rand(2.2, 3));
      const back = Math.atan2(-uz, -ux);
      let x = e.x,
        z = e.z;
      for (let tries = 0; tries < 6; tries++) {
        const a = back + rand(-0.6, 0.6);
        x = this.x + Math.cos(a) * far;
        z = this.z + Math.sin(a) * far;
        if (!A.isSolid(x, z)) break;
      }
      e.x = clamp(x, 1.2, A.w - 1.2);
      e.z = clamp(z, 1.2, A.h - 1.2);
      if (A.hasHeights) e.y = A.groundBox(e.x, e.z, 0.7);
      e.vx = e.vz = e.kx = e.kz = 0;
      e.state = S_SPAWN;
      e.t = 0;
      e.spawnT = 0.3;
      e.fuse = rand(2.4, 3.6) * (fast ? 0.7 : 1);
      this.parts.burst(e.x, e.y + d.fly + d.h * 0.5, e.z, 10, WISP, 2, 0.5, 0.05, 0.4);
      this.sfx.wraith(this.volAt(e.x, e.z));
      return;
    }
    if (e.state === S_CHASE) {
      // in leichtem Bogen, wie vom Wind getragen
      const sway = Math.sin(e.anim * 1.7 + e.seed) * 0.45;
      tmpDir.x = (ux - uz * sway) * spd;
      tmpDir.z = (uz + ux * sway) * spd;
      e.fuse -= dt;
      // aus der Mauer heraus greift er nicht an: wer zupackt, lässt sich auch treffen
      if (dist < d.reach && level && e.cool <= 0 && !this.dead && A.los(e.x, e.z, this.x, this.z, A.shot)) {
        e.state = S_WINDUP;
        e.t = 0;
      } else if (e.fuse <= 0 && dist > 3.2 && !this.dead) {
        e.state = S_FADE;
        e.t = 0;
        this.parts.burst(e.x, cy, e.z, 10, WISP, 2, 0.5, 0.05, 0.4);
      }
      return;
    }
    if (e.state === S_WINDUP) {
      tmpDir.x = ux * spd * 0.5;
      tmpDir.z = uz * spd * 0.5;
      if (e.t < d.windup * (fast ? 0.7 : 1)) return;
      if (dist < d.reach + 0.45 && level && A.los(e.x, e.z, this.x, this.z, A.shot)) {
        const before = this.hp;
        this.hurt(d.damage, e.x, e.z, e.type);
        // die Kälte zieht den Rausch aus den Adern – nur, wenn die Berührung wirklich ankam
        if (this.hp < before && !this.dead) {
          this.heat = Math.max(0, this.heat - WRAITH_DRAIN);
          this.popup = 'AUSGEZEHRT!';
          this.popupCol = WISP;
          this.popupT = 1.2;
          for (let i = 0; i < 12; i++) {
            const k = rand(0.15, 0.9);
            this.parts.spawn(lerp(this.x, e.x, k), this.y + rand(0.3, 0.9), lerp(this.z, e.z, k), -ux * rand(1, 3), rand(-0.2, 0.6), -uz * rand(1, 3), rand(0.3, 0.6), 0.05, WISP, 0, 1);
          }
          this.sfx.chillTouch();
        }
      }
      e.state = S_RECOVER;
      e.t = 0;
      return;
    }
    if (e.t >= d.recover) {
      e.state = S_CHASE;
      e.cool = 0.3;
    }
  }

  /**
   * Unke: hält Abstand und speit Galle im hohen Bogen – über Glut, Gräben und niedrige Mauern
   * hinweg. Schreibt die Wunschbewegung nach tmpDir.
   */
  private toad(e: Enemy, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, fast: boolean): void {
    const A = this.arena;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    if (e.state === S_CHASE) {
      const side = Math.sin(e.anim * 0.4 + e.seed) > 0 ? 1 : -1;
      // freie Wurfbahn genügt ihr – zu Fuß hinkommen muss sie nicht
      const clear = dist < d.reach && (see || A.los(e.x, e.z, this.x, this.z, A.shot));
      if (!clear || dist > 8.5) {
        tmpDir.x = nx * spd;
        tmpDir.z = nz * spd;
      } else if (dist < 4.2) {
        tmpDir.x = (-ux * 0.85 - uz * side * 0.4) * spd;
        tmpDir.z = (-uz * 0.85 + ux * side * 0.4) * spd;
      } else {
        tmpDir.x = -uz * side * spd * 0.45;
        tmpDir.z = ux * side * spd * 0.45;
      }
      if (e.cool <= 0 && clear && dist > 1.6 && !this.dead && A.los(e.x, e.z, this.x, this.z, A.shot)) {
        e.state = S_WINDUP;
        e.t = 0;
        this.sfx.croak(this.volAt(e.x, e.z));
      }
      return;
    }
    if (e.state === S_WINDUP) {
      if (e.t < d.windup * (fast ? 0.7 : 1)) return;
      this.lob(e, dist);
      e.state = S_RECOVER;
      e.t = 0;
      e.cool = (Math.max(2.6, 3.8 - this.wave * 0.06) + rand(0, 0.8)) * (fast ? 0.7 : 1);
      return;
    }
    if (e.t >= d.recover) e.state = S_CHASE;
  }

  /** Die Unke speit: die Galle fliegt dorthin, wo der Spieler gleich steht. */
  private lob(e: Enemy, dist: number): void {
    const A = this.arena;
    const T = clamp(dist / 7.5, 0.6, 1.1) / this.diff.speed;
    // halb vorgehalten: wer geradeaus weiterläuft, kommt noch davon
    let tx = this.x + this.pvx * T * 0.55,
      tz = this.z + this.pvz * T * 0.55;
    if (A.isSolid(tx, tz)) {
      tx = this.x;
      tz = this.z;
    }
    const y0 = e.y + 0.6;
    const ty = A.surfaceAt(tx, tz);
    // unter Gewölben fliegt sie flach, im Freien im hohen Bogen
    let low = false;
    for (let k = 0; k <= 4 && !low; k++) {
      const cx = Math.floor(lerp(e.x, tx, k / 4)),
        cz = Math.floor(lerp(e.z, tz, k / 4));
      low = cx >= 0 && cz >= 0 && cx < A.w && cz < A.h && A.ceil[cz * A.w + cx] > 0;
    }
    const g = low ? 5 : 10;
    this.globs.push({ x: e.x, y: y0, z: e.z, vx: (tx - e.x) / T, vy: (ty - y0) / T + 0.5 * g * T, vz: (tz - e.z) / T, g, tx, tz, T, t: 0, dmg: e.def.damage, done: false });
    this.flashes.push({ x: e.x, y: y0, z: e.z, radius: 3.5, col: BILE, t: 0, life: 0.2, ball: 0 });
    this.sfx.lob(this.volAt(e.x, e.z));
  }

  /** Galle in der Luft, Pfützen am Boden – und was sie dem antun, der darin steht. */
  private updateBile(real: number): void {
    const A = this.arena;
    // unter Raureif hängt auch die Galle fast still in der Luft
    const dt = this.frost > 0 ? real * FROST_SLOW : real;
    for (const s of this.globs) {
      s.t += dt;
      s.vy -= s.g * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      const cx = Math.floor(s.x),
        cz = Math.floor(s.z);
      const wall = cx < 0 || cz < 0 || cx >= A.w || cz >= A.h || A.shot[cz * A.w + cx] === 1;
      const floor = wall ? 0 : A.inLava(s.x, s.z) ? A.surfaceAt(s.x, s.z) : Math.max(A.groundAt(s.x, s.z), this.flood);
      if (wall || s.y < floor - 0.08) {
        // an einer Mauer oder Kante zerplatzt: keine Pfütze
        s.done = true;
        this.parts.burst(s.x - s.vx * dt, s.y, s.z - s.vz * dt, 14, BILE, 3, 0.5, 0.05, 2);
        this.flashes.push({ x: s.x, y: s.y, z: s.z, radius: 3, col: BILE, t: 0, life: 0.18, ball: 0 });
      } else if (s.vy < 0 && s.y <= floor + 0.06) this.splat(s, floor);
      else if (Math.random() < dt * 30) this.parts.spawn(s.x, s.y, s.z, rand(-0.3, 0.3), rand(-0.6, 0.1), rand(-0.3, 0.3), 0.35, 0.045, BILE, 2, 1);
    }
    if (this.globs.length) this.globs = this.globs.filter((s) => !s.done);

    let inside = false;
    for (const p of this.puddles) {
      p.t += real;
      const k = Math.min(1, (p.life - p.t) / 1.2);
      // sie brodelt
      if (Math.random() < real * 9 * k) {
        const a = Math.random() * 6.283,
          r = Math.sqrt(Math.random()) * p.r * 0.85;
        this.parts.spawn(p.x + Math.cos(a) * r, p.y + 0.04, p.z + Math.sin(a) * r, 0, rand(0.3, 1), 0, rand(0.3, 0.6), 0.04, BILE, -0.3, 1);
      }
      if (!this.dead && this.dashT <= 0 && Math.abs(this.y - p.y) < 0.4 && Math.hypot(this.x - p.x, this.z - p.z) < p.r * (0.6 + 0.4 * k) - 0.08) inside = true;
    }
    if (this.puddles.some((p) => p.t >= p.life)) this.puddles = this.puddles.filter((p) => p.t < p.life);
    if (inside) {
      this.bileT += real;
      if (this.bileT >= PUDDLE_GRACE) {
        this.bileT -= PUDDLE_TICK;
        this.corrode();
      }
    } else {
      // draußen läuft die Uhr langsam auf null zurück – wie bei der Glut
      this.bileT = this.bileT > 0 ? Math.max(0, this.bileT - real * 0.5) : Math.min(0, this.bileT + real);
    }
  }

  /** Die Galle schlägt auf: sie trifft, wer dort steht, und bleibt als Pfütze liegen. */
  private splat(s: Glob, floor: number): void {
    const A = this.arena;
    s.done = true;
    const dp = Math.hypot(this.x - s.x, this.z - s.z);
    if (!this.dead && dp < GLOB_R * 0.8 + PLAYER_R && Math.abs(this.y - floor) < 0.9) this.hurt(s.dmg, s.x, s.z, 'galle');
    this.parts.burst(s.x, floor + 0.15, s.z, 30, BILE, 4, 0.7, 0.055, 3, 0.4);
    this.flashes.push({ x: s.x, y: floor + 0.4, z: s.z, radius: 5, col: BILE, t: 0, life: 0.3, ball: 0 });
    this.rings.push({ x: s.x, z: s.z, radius: GLOB_R * 1.25, col: BILE, t: 0, life: 0.3, glow: 0 });
    this.shake = Math.min(2.5, this.shake + 0.5 / (1 + dp * 0.5));
    this.sfx.bile(this.volAt(s.x, s.z));
    // in Glut, Wasser und Flut verzischt sie – und auf Stufen und an Kanten fände sie keinen Halt
    if (!this.pool(s.x, s.z, floor, GLOB_R, PUDDLE_TIME)) {
      for (let i = 0; i < 10; i++) this.parts.spawn(s.x + rand(-0.5, 0.5), floor + 0.05, s.z + rand(-0.5, 0.5), rand(-0.3, 0.3), rand(0.8, 2), rand(-0.3, 0.3), rand(0.4, 0.8), 0.07, [0.6, 0.8, 0.75], -0.6, 0.4);
    }
  }

  /** Die Galle verätzt den Spieler. Wie die Glut kein Treffer von außen: keine Unverwundbarkeit, kein Richtungspfeil. */
  private corrode(): void {
    if (this.dead) return;
    this.hp -= PUDDLE_DMG * this.toll;
    this.acidBurns++;
    this.hurtFlash = Math.max(this.hurtFlash, 0.42);
    this.shake = Math.min(2.5, this.shake + 0.35);
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * 6.283;
      this.parts.spawn(this.x + Math.cos(a) * 0.3, this.y + 0.05, this.z + Math.sin(a) * 0.3, Math.cos(a) * rand(0.3, 1.2), rand(1.2, 2.8), Math.sin(a) * rand(0.3, 1.2), rand(0.3, 0.6), 0.05, BILE, 4, 1);
    }
    this.sfx.sizzle(true);
    if (this.hp <= 0) this.die();
  }

  /** Hört dieses Monster auf die Glocke? Der Fürst nicht, andere Glöckner nicht – und der Langfinger hat anderes im Sinn. */
  private hears(o: Enemy): boolean {
    return o.state !== S_DYING && o.type !== 'lord' && o.type !== 'ringer' && o.type !== 'thief';
  }

  /**
   * Glöckner: greift nie selbst an. Er hält sich im Hintergrund und läutet – und wer die Glocke
   * hört, rennt und schlägt eine Weile schneller. Schreibt die Wunschbewegung nach tmpDir.
   */
  private ringer(e: Enemy, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean): void {
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    if (e.state === S_CHASE) {
      const side = Math.sin(e.anim * 0.35 + e.seed) > 0 ? 1 : -1;
      if (!see || dist > 8.5) {
        tmpDir.x = nx * spd;
        tmpDir.z = nz * spd;
      } else if (dist < 5) {
        tmpDir.x = (-ux * 0.8 - uz * side * 0.5) * spd;
        tmpDir.z = (-uz * 0.8 + ux * side * 0.5) * spd;
      } else {
        tmpDir.x = -uz * side * spd * 0.5;
        tmpDir.z = ux * side * spd * 0.5;
      }
      if (e.cool > 0 || this.dead || dist > 14) return;
      // er läutet nur, wenn jemand zuhört
      let n = 0;
      for (const o of this.enemies) if (o !== e && this.hears(o) && o.frenzy < 1 && Math.hypot(o.x - e.x, o.z - e.z) < d.reach) n++;
      if (n >= 2) {
        e.state = S_WINDUP;
        e.t = 0;
      } else e.cool = 0.4;
      return;
    }
    if (e.state === S_WINDUP) {
      if (e.t < d.windup) return;
      this.chime(e);
      e.state = S_RECOVER;
      e.t = 0;
      e.cool = rand(5.5, 7.5);
      return;
    }
    if (e.t >= d.recover) e.state = S_CHASE;
  }

  /** Der Glockenschlag: ein Ring aus Bronze rollt durch den Raum und peitscht auf, wen er erreicht. */
  private chime(e: Enemy): void {
    const d = e.def;
    const R = d.reach;
    const dp = Math.hypot(e.x - this.x, e.z - this.z);
    // gedämpft: der Ring soll zeigen, wie weit die Glocke trägt – nicht blenden
    this.rings.push({ x: e.x, z: e.z, radius: R, col: [0.5, 0.33, 0.13], t: 0, life: 0.6, glow: 1.2 });
    this.rings.push({ x: e.x, z: e.z, radius: R * 0.55, col: [0.3, 0.2, 0.08], t: -0.12, life: 0.5, glow: 0 });
    this.flashes.push({ x: e.x, y: e.y + 1, z: e.z, radius: 6, col: BRASS, t: 0, life: 0.35, ball: 0 });
    this.shake = Math.min(2.5, this.shake + 0.6 / (1 + dp * 0.25));
    this.sfx.bell(clamp(1.25 - dp / 14, 0.25, 1));
    for (const o of this.enemies) {
      if (o === e || !this.hears(o) || Math.hypot(o.x - e.x, o.z - e.z) > R + o.def.radius) continue;
      o.frenzy = FRENZY_TIME;
      this.parts.burst(o.x, o.y + o.def.fly + o.def.h * 0.6, o.z, 5, BRASS, 2, 0.4, 0.045, 0.5);
    }
  }

  // ---- das Grauen

  /**
   * Alb: so gut wie unsichtbar, solange er schleicht. Schaut der Spieler in seine Richtung, schlägt
   * er einen Bogen – er will ihm in den Rücken. Zum Hieb muss er sich zeigen: dann faucht er, und
   * man hat einen Augenblick. Schreibt die Wunschbewegung nach tmpDir.
   */
  private alb(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, level: boolean, fast: boolean): void {
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    if (e.state === S_CHASE) {
      const fx = Math.cos(this.yaw),
        fz = Math.sin(this.yaw);
      const hidden = e.veil > 0.5;
      // so sehr steht er im Blick des Spielers (1 = mitten im Fadenkreuz)
      const facing = -(fx * ux + fz * uz);
      if (see && hidden && facing > 0.45 && dist > 2.4 && dist < 9) {
        // im Bogen aus dem Blickfeld heraus, auf der Seite, auf der er ohnehin steht
        const s = fz * ux - fx * uz >= 0 ? 1 : -1;
        tmpDir.x = (ux * 0.45 + uz * s * 0.9) * spd;
        tmpDir.z = (uz * 0.45 - ux * s * 0.9) * spd;
      } else {
        tmpDir.x = nx * spd;
        tmpDir.z = nz * spd;
      }
      if (hidden) {
        // er atmet – wer hinhört, weiß, dass er da ist
        if (dist < ALB_HEAR && this.albT <= 0 && !this.dead) {
          this.albT = rand(1.2, 2.2);
          this.sfx.albBreath(clamp(1.15 - dist / ALB_HEAR, 0.2, 1));
        }
        // ... und Nacht dampft von ihm ab: mehr verrät ihn nicht
        if (Math.random() < dt * 7) this.parts.spawn(e.x + rand(-0.22, 0.22), e.y + rand(0.15, 1.1), e.z + rand(-0.22, 0.22), 0, rand(0.15, 0.5), 0, rand(0.4, 0.7), 0.035, NIGHT, -0.2, 0.6);
      }
      if (dist < d.reach * 0.92 && level && e.cool <= 0 && !this.dead) {
        e.state = S_WINDUP;
        e.t = 0;
        this.sfx.albHiss(this.volAt(e.x, e.z));
      }
      return;
    }
    if (e.state === S_WINDUP) {
      tmpDir.x = nx * spd * 0.35;
      tmpDir.z = nz * spd * 0.35;
      if (e.t < d.windup * (fast ? 0.7 : 1)) return;
      if (dist < d.reach + 0.35 && level) this.hurt(d.damage, e.x, e.z, e.type);
      e.state = S_RECOVER;
      e.t = 0;
      return;
    }
    if (e.t >= d.recover) {
      e.state = S_CHASE;
      e.cool = 0.6;
      // einen Atemzug lang bleibt er noch zu sehen
      e.fuse = Math.max(e.fuse, 0.35);
    }
  }

  /**
   * Steht etwas Dickes zwischen Basilisk und Spieler? Dann fängt es den Blick ab – wer die Brut
   * vor sich herschiebt, lässt sie den Schlag einstecken.
   */
  private coverOf(e: Enemy, dist: number, ux: number, uz: number): Enemy | null {
    let best: Enemy | null = null;
    let bt = dist - 0.35;
    for (const o of this.enemies) {
      if (o === e || o.type === 'lord' || o.def.radius < GAZE_COVER || o.def.fly > 0.3) continue;
      if (o.state === S_DYING || o.state === S_DOWN || (o.state === S_SPAWN && o.t < 0.2) || Math.abs(o.y - e.y) > 1) continue;
      const bx = o.x - e.x,
        bz = o.z - e.z;
      const t = bx * ux + bz * uz;
      if (t < 0.6 || t >= bt) continue;
      if (bx * bx + bz * bz - t * t >= o.def.radius * o.def.radius * 0.8) continue;
      best = o;
      bt = t;
    }
    return best;
  }

  /**
   * Basilisk: hält Abstand und starrt. Der Blick braucht seine Zeit – eine Linie aus Glut zeigt,
   * wohin er geht –, dann brennt er. Wer die Sicht bricht, im rechten Augenblick springt oder
   * etwas Dickes zwischen sich und ihn bringt, bleibt heil. Schreibt die Wunschbewegung nach tmpDir.
   */
  private basilisk(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, fast: boolean): void {
    const A = this.arena;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    // freier Blick: keine Mauer dazwischen – und keine Kante
    const clear = dist < d.reach && A.los(e.x, e.z, this.x, this.z, A.shot) && (!A.hasHeights || A.sight(e.x, e.y + d.h * 0.78, e.z, this.x, this.y + EYE, this.z));
    if (e.state === S_CHASE) {
      const side = Math.sin(e.anim * 0.4 + e.seed) > 0 ? 1 : -1;
      if (!clear || dist > 9.5) {
        tmpDir.x = nx * spd;
        tmpDir.z = nz * spd;
      } else if (dist < 4.5) {
        tmpDir.x = (-ux * 0.85 - uz * side * 0.45) * spd;
        tmpDir.z = (-uz * 0.85 + ux * side * 0.45) * spd;
      } else {
        tmpDir.x = -uz * side * spd * 0.5;
        tmpDir.z = ux * side * spd * 0.5;
      }
      if (e.cool <= 0 && clear && dist > 1.5 && !this.dead) {
        e.state = S_WINDUP;
        e.t = 0;
        e.fuse = 0;
        e.act = 0;
        e.struck = true;
        this.sfx.gaze(this.volAt(e.x, e.z));
      }
      return;
    }
    if (e.state === S_WINDUP) {
      const T = d.windup * (fast ? 0.75 : 1);
      e.fuse = clear ? 0 : e.fuse + dt;
      if (this.dead || e.fuse > GAZE_BLIND) {
        // der Blick bricht
        e.state = S_RECOVER;
        e.t = 0;
        e.cool = rand(2.2, 3.2);
        if (!this.dead) {
          this.gazesBroken++;
          this.sfx.gazeBreak(this.volAt(e.x, e.z));
        }
        return;
      }
      // worauf er starrt: auf den Spieler – oder auf das, was sich dazwischenschiebt
      const cover = this.coverOf(e, dist, ux, uz);
      e.struck = !cover;
      if (cover) {
        e.leapX = cover.x;
        e.leapZ = cover.z;
        e.leapD = cover.y + cover.def.fly + cover.def.h * 0.55;
      } else this.gazes.push({ a: Math.atan2(e.z - this.z, e.x - this.x), k: Math.min(1, e.t / T) });
      // der Ton des Blicks: starren mehrere, hört man den, der am meisten droht
      const k = Math.min(1, e.t / T);
      const v = this.volAt(e.x, e.z) * (cover ? 0.6 : 1);
      if (v * (0.3 + k) > this.stareVol * (0.3 + this.stareK)) {
        this.stareVol = v;
        this.stareK = k;
      }
      if (e.t < T) return;
      // ... und jetzt brennt er
      if (cover) {
        const cy = e.leapD;
        this.parts.burst(cover.x, cy, cover.z, 14, GAZE, 4, 0.5, 0.055, 1.6);
        this.flashes.push({ x: cover.x, y: cy, z: cover.z, radius: 4, col: GAZE, t: 0, life: 0.25, ball: 0 });
        if (Math.hypot(cover.x - this.x, cover.z - this.z) < 14) this.learn('blick');
        if (cover.ward > 0) {
          cover.ward = 0;
          cover.wardFlash = 1;
          this.sfx.shatter();
        } else {
          cover.hp -= GAZE_FOE;
          cover.flash = 1;
          if (cover.hp <= 0) this.ownGoal(cover);
        }
      } else if (clear) {
        const hp = this.hp;
        this.hurt(d.damage, e.x, e.z, e.type);
        if (this.hp < hp && !this.dead) {
          this.screenFlash = Math.max(this.screenFlash, 0.22);
          this.parts.burst(this.x + ux * -0.5, this.y + EYE - 0.2, this.z + uz * -0.5, 12, GAZE, 3, 0.4, 0.045, 1.5);
        }
      }
      e.act = 1;
      e.state = S_RECOVER;
      e.t = 0;
      e.cool = (Math.max(3.6, 5 - this.wave * 0.05) + rand(0, 1)) * (fast ? 0.7 : 1);
      this.sfx.gazeFire(this.volAt(e.x, e.z));
      return;
    }
    if (e.t >= d.recover) {
      e.state = S_CHASE;
      e.act = 0;
    }
  }

  /**
   * Klageweib: schwebt auf Abstand, holt Luft – und schreit. Der Schrei folgt dem Spieler: man
   * schießt ihn ab, lässt ihn gegen eine Mauer laufen oder hängt ihn ab, bis er verhallt.
   * Schreibt die Wunschbewegung nach tmpDir.
   */
  private banshee(e: Enemy, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, fast: boolean): void {
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    if (e.state === S_CHASE) {
      const side = Math.sin(e.anim * 0.35 + e.seed) > 0 ? 1 : -1;
      if (!see || dist > 9) {
        tmpDir.x = nx * spd;
        tmpDir.z = nz * spd;
      } else if (dist < 5) {
        tmpDir.x = (-ux * 0.8 - uz * side * 0.5) * spd;
        tmpDir.z = (-uz * 0.8 + ux * side * 0.5) * spd;
      } else {
        tmpDir.x = -uz * side * spd * 0.55;
        tmpDir.z = ux * side * spd * 0.55;
      }
      if (e.cool > 0 || this.dead || !see || dist > d.reach || dist < 2) return;
      // solange ihr letzter Schrei noch jagt, schweigt sie
      for (const s of this.shots) {
        if (s.owner !== e) continue;
        e.cool = 0.4;
        return;
      }
      e.state = S_WINDUP;
      e.t = 0;
      this.sfx.inhale(this.volAt(e.x, e.z));
      return;
    }
    if (e.state === S_WINDUP) {
      if (e.t < d.windup * (fast ? 0.7 : 1)) return;
      const sv = WAIL_SPEED * this.diff.speed;
      const y0 = e.y + d.fly + d.h * 0.66;
      this.shots.push({ x: e.x + ux * 0.35, y: y0, z: e.z + uz * 0.35, vx: ux * sv, vy: 0.001, vz: uz * sv, life: WAIL_LIFE, kind: WAIL, dmg: d.damage, owner: e });
      this.rings.push({ x: e.x, z: e.z, radius: 2.4, col: [0.3, 0.4, 0.62], t: 0, life: 0.4, glow: 0.7 });
      this.flashes.push({ x: e.x, y: y0, z: e.z, radius: 4.5, col: KEEN, t: 0, life: 0.25, ball: 0 });
      this.sfx.wail(this.volAt(e.x, e.z));
      e.state = S_RECOVER;
      e.t = 0;
      e.cool = (Math.max(4.4, 6 - this.wave * 0.06) + rand(0, 1)) * (fast ? 0.7 : 1);
      return;
    }
    if (e.t >= d.recover) e.state = S_CHASE;
  }

  /**
   * Feuerteufel: hält Abstand, holt über dem Kopf aus – und wirft einen Feuerball. Der fliegt
   * langsamer, als der Spieler läuft: wer ihn kommen sieht, weicht aus. Und er verbrennt auch die
   * Brut, die ihm in die Bahn läuft. Schreibt die Wunschbewegung nach tmpDir.
   */
  private pyro(e: Enemy, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, fast: boolean): void {
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    if (e.state === S_CHASE) {
      const side = Math.sin(e.anim * 0.5 + e.seed) > 0 ? 1 : -1;
      if (!see || dist > PYRO_FAR) {
        tmpDir.x = nx * spd;
        tmpDir.z = nz * spd;
      } else if (dist < PYRO_NEAR) {
        tmpDir.x = (-ux * 0.8 - uz * side * 0.5) * spd;
        tmpDir.z = (-uz * 0.8 + ux * side * 0.5) * spd;
      } else {
        tmpDir.x = -uz * side * spd * 0.6;
        tmpDir.z = ux * side * spd * 0.6;
      }
      // er wirft, sobald die Bahn frei ist – auch über die Glut hinweg und von der Terrasse herab
      if (e.cool > 0 || this.dead || dist > d.reach || !this.arena.sight(e.x, e.y + PYRO_HAND, e.z, this.x, this.y + 0.5, this.z)) return;
      e.state = S_WINDUP;
      e.t = 0;
      this.sfx.kindle(this.volAt(e.x, e.z));
      return;
    }
    if (e.state === S_WINDUP) {
      if (e.t < d.windup * (fast ? 0.7 : 1)) return;
      const sv = BALL_SPEED * this.diff.speed;
      // mal fast dorthin, wo der Spieler steht, mal dorthin, wo er ankäme, wenn er so weiterliefe
      const lead = Math.min(1.6, dist / sv) * rand(PYRO_LEAD0, PYRO_LEAD1);
      const tx = this.x + this.pvx * lead - e.x,
        tz = this.z + this.pvz * lead - e.z;
      const tl = Math.hypot(tx, tz) || 1;
      const y0 = e.y + PYRO_HAND;
      // zielt auch in der Höhe; hinter dem Ziel schlägt er irgendwann auf dem Boden auf
      const vy = ((this.y + 0.5 - y0) * sv) / Math.max(tl, 1);
      this.shots.push({ x: e.x + (tx / tl) * 0.35, y: y0, z: e.z + (tz / tl) * 0.35, vx: (tx / tl) * sv, vy: vy || 0.001, vz: (tz / tl) * sv, life: BALL_LIFE, kind: FIREBALL, dmg: d.damage, owner: e });
      this.ballsThrown++;
      this.flashes.push({ x: e.x, y: y0, z: e.z, radius: 4, col: BLAZE, t: 0, life: 0.2, ball: 0 });
      this.sfx.fireball(this.volAt(e.x, e.z));
      e.state = S_RECOVER;
      e.t = 0;
      e.cool = (Math.max(1.5, 2.5 - this.wave * 0.05) + rand(0, 0.7)) * (fast ? 0.6 : 1);
      return;
    }
    if (e.t >= d.recover) e.state = S_CHASE;
  }

  /**
   * Der Feuerball trifft die Brut: Schilde zerspringen, und was er nicht gleich erschlägt, brennt.
   * Erschlagene zählen als Eigentor.
   */
  private torchBrood(o: Enemy, s: Shot): void {
    const cy = o.y + o.def.fly + o.def.h * 0.5;
    if (o.ward > 0) {
      o.ward = 0;
      o.wardFlash = 1;
      this.parts.burst(o.x, cy, o.z, 14, MARKS.shield.col, 4, 0.5, 0.05, 2);
    }
    const sp = Math.hypot(s.vx, s.vz) || 1;
    o.hp -= BALL_FOE;
    o.flash = 1;
    o.burn = Math.max(o.burn, BALL_BURN);
    o.kx += (s.vx / sp) * o.def.knock * 0.6;
    o.kz += (s.vz / sp) * o.def.knock * 0.6;
    // (wen das Feuer erfasst, den sieht man – auch den Alb)
    if (o.type === 'alb') o.fuse = ALB_SHOWN;
    this.ballHits++;
    const near = Math.hypot(o.x - this.x, o.z - this.z) < 14;
    if (o.hp <= 0) {
      this.ownGoal(o);
      this.ballKills++;
    }
    if (near) this.learn('feuer');
  }

  // ---- der Schwarm

  /**
   * Der Luftraum einer Blutschwinge, in tmpAir: so tief (lo) und so hoch (hi) darf ihr `y` liegen.
   * Mit `ahead` schaut sie so viele Schritte in Flugrichtung voraus: vor einem Mäuerchen steigt sie
   * rechtzeitig, vor einem Gewölbe duckt sie sich.
   */
  private batAir(e: Enemy, ahead = 0): void {
    const A = this.arena;
    const d = e.def;
    A.airBox(e.x, e.z, 0.35, tmpAir);
    let lo = tmpAir.lo,
      hi = tmpAir.hi;
    for (let k = 1; k <= ahead; k++) {
      A.airBox(e.x + e.vx * 0.3 * k, e.z + e.vz * 0.3 * k, 0.35, tmpAir);
      lo = Math.max(lo, tmpAir.lo);
      hi = Math.min(hi, tmpAir.hi);
    }
    tmpAir.lo = lo;
    tmpAir.hi = Math.max(lo, hi - d.fly - d.h - 0.06);
  }

  /** Eine Blutschwinge erscheint: hoch über der Stelle – unter einem Gewölbe dicht unter der Decke. */
  private roost(e: Enemy): void {
    this.batAir(e);
    e.y = Math.min(tmpAir.hi, Math.max(tmpAir.lo, this.y) + BAT_ENTRY);
  }

  /**
   * Die Flughöhe einer Blutschwinge: sie hält sich über dem Boden bzw. über dem Kopf des Spielers,
   * steigt über Mäuerchen und duckt sich unter Gewölbe. Im Sturz bestimmt die Bahn die Höhe; wer
   * verfehlt hat oder benommen ist, flattert tief – und eine Getroffene trudelt zu Boden.
   */
  private soar(e: Enemy, dt: number): void {
    const d = e.def;
    if (e.state === S_DYING) {
      this.batAir(e);
      e.vy -= GRAVITY * 0.6 * dt;
      e.y = Math.max(tmpAir.lo - d.fly + 0.04, e.y + e.vy * dt);
      const k = Math.exp(-3 * dt);
      e.vx *= k;
      e.vz *= k;
      e.kx *= k;
      e.kz *= k;
      this.arena.moveAir(e, (e.vx + e.kx) * dt, (e.vz + e.kz) * dt, d.radius * 0.8, e.y + d.fly, e.y + d.fly + d.h);
      return;
    }
    if (e.state === S_LEAP) return;
    e.vy = 0;
    this.batAir(e, 2);
    const lo = tmpAir.lo;
    const base = Math.max(lo, this.y);
    const own = BAT_LIFT + BAT_LIFT_VAR * (0.5 + 0.5 * Math.sin(e.seed * 7.3));
    let lift = own,
      sink = BAT_SINK;
    if (e.daze > 0) {
      lift = 0.15;
      sink = 5;
    } else if (e.state === S_WINDUP) lift = own + 0.25;
    else if (e.state === S_RECOVER && !e.struck) lift = 0.1;
    const want = clamp(base + lift, lo, tmpAir.hi);
    e.y += clamp(want - e.y, -sink * dt, BAT_CLIMB * dt);
  }

  /**
   * Blutschwinge: kreist hoch über dem Spieler, jede auf ihrer eigenen Bahn. Ist sie an der Reihe,
   * steht sie in der Luft und schreit – dann stößt sie in gerader Linie dorthin herab, wo er gleich
   * steht. Trifft sie, zieht sie davon und steigt wieder auf. Verfehlt sie ihn, flattert sie einen
   * Moment benommen in Kopfhöhe: leichte Beute. Schreibt die Wunschbewegung nach tmpDir.
   */
  private bat(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, fast: boolean): void {
    const A = this.arena;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    e.wheelT -= dt;
    e.fuse = Math.max(0, e.fuse - dt * BAT_WIDEN);
    if (e.state === S_CHASE) {
      // (wer ihn aus den Augen verliert, fliegt ihm ein Stück nach – auch wenn die Sicht gleich wieder frei ist)
      if (!see) e.detour = 0.3;
      if (!see || e.detour > 0 || dist > d.reach + 1.5) {
        tmpDir.x = nx * spd;
        tmpDir.z = nz * spd;
      } else {
        // jede zieht ihren eigenen Kreis um ihn – enger, wo der Raum nicht mehr hergibt, aber nie so
        // eng, dass sie über dem Bildrand stünde: dort käme kein Schuss mehr an sie heran
        const high = (e.y + d.fly + d.h * 0.5 - (this.y + EYE)) / BAT_STEEP;
        const ring = Math.max(BAT_RING + BAT_RING_VAR * (0.5 + 0.5 * Math.sin(e.seed * 3.1)) - e.fuse, high + 0.8, BAT_NEAR + 0.4);
        const pull = clamp((dist - ring) * 0.7, -0.9, 0.9);
        tmpDir.x = (ux * pull - uz * e.wheel * 0.85) * spd;
        tmpDir.z = (uz * pull + ux * e.wheel * 0.85) * spd;
      }
      // sie stoßen nacheinander, nicht im Pulk – erst spät sind zwei oder drei zugleich unterwegs
      const most = this.wave >= BAT_THREE ? 3 : this.wave >= BAT_TWO ? 2 : 1;
      if (!see || e.cool > 0 || this.stoopT > 0 || this.stooping >= most || dist < BAT_NEAR || dist > d.reach || this.dead) return;
      // (über dem Bildrand wartet sie erst, ob er sie wieder sehen kann – aber nicht ewig)
      if (this.aloft(e, dist) && (e.blind += dt) < BAT_BLIND) return;
      e.blind = 0;
      e.state = S_WINDUP;
      e.t = 0;
      this.stooping++;
      this.stoopT = rand(BAT_GAP0, BAT_GAP1);
      this.sfx.screech(this.volAt(e.x, e.z));
      return;
    }
    if (e.state === S_WINDUP) {
      this.stoops.push({ a: Math.atan2(e.z - this.z, e.x - this.x), k: 0, up: this.aloft(e, dist) });
      if (e.t < d.windup * (fast ? 0.7 : 1)) return;
      // sie nimmt Maß: dorthin, wo er gleich steht – mal knapper, mal ganz vorgehalten
      const sv = BAT_STOOP * this.diff.speed;
      const lead = (dist / sv) * rand(BAT_LEAD0, BAT_LEAD1);
      const y0 = e.y + d.fly;
      let tx = this.x + this.pvx * lead,
        tz = this.z + this.pvz * lead;
      let ty = Math.max(A.groundAt(tx, tz), this.y);
      if (A.collides(tx, tz, 0.2) || !A.airLine(e.x, y0, e.z, tx, ty + d.fly, tz, d.h)) {
        tx = this.x;
        tz = this.z;
        ty = this.y;
        if (!A.airLine(e.x, y0, e.z, tx, ty + d.fly, tz, d.h)) {
          // die Bahn ist verstellt: sie kreist weiter und versucht es gleich wieder
          e.state = S_CHASE;
          e.cool = rand(0.6, 1.2);
          return;
        }
      }
      const hx = tx - e.x,
        hz = tz - e.z;
      const far = Math.hypot(hx, hz) || 0.001;
      const drop = ty - e.y;
      const len = Math.hypot(far, drop);
      e.leapX = hx / far;
      e.leapZ = hz / far;
      // (das Gefälle der Bahn; in Höhe leapD fängt sie den Sturz ab und schießt flach weiter)
      e.vy = (drop / len) * sv;
      e.leapD = ty;
      e.leapT = (len + BAT_PAST) / sv;
      e.struck = false;
      e.state = S_LEAP;
      e.t = 0;
      this.stoopsMade++;
      this.sfx.stoop(this.volAt(e.x, e.z));
      return;
    }
    if (e.state === S_LEAP) {
      const sv = BAT_STOOP * this.diff.speed;
      const vh = Math.sqrt(Math.max(sv * sv - e.vy * e.vy, 1));
      // in kleinen Schritten, damit der Sturz nicht durch eine Mauer schlägt
      let left = vh * Math.min(dt, Math.max(e.leapT, 0));
      e.leapT -= dt;
      const r = d.radius * 0.8;
      let bumped = false;
      while (left > 0 && !bumped) {
        const s = Math.min(0.2, left);
        const x0 = e.x,
          z0 = e.z;
        if (e.vy !== 0) {
          e.y += (e.vy * s) / vh;
          if (e.vy < 0 ? e.y <= e.leapD : e.y >= e.leapD) {
            e.y = e.leapD;
            e.vy = 0;
          }
        }
        A.moveAir(e, e.leapX * s, e.leapZ * s, r, e.y + d.fly, e.y + d.fly + d.h);
        bumped = Math.hypot(e.x - x0, e.z - z0) < s * 0.4;
        left -= s;
      }
      e.vx = e.vz = 0;
      const cy = e.y + d.fly + d.h * 0.5;
      // sie zieht einen roten Strich durch die Luft
      if (Math.random() < dt * 70) this.parts.spawn(e.x + rand(-0.12, 0.12), cy + rand(-0.1, 0.1), e.z + rand(-0.12, 0.12), 0, 0, 0, rand(0.2, 0.34), 0.05, WINE, 0, 1);
      const gap = Math.hypot(this.x - e.x, this.z - e.z);
      if (!e.struck) this.stoops.push({ a: Math.atan2(e.z - this.z, e.x - this.x), k: clamp(1 - gap / 6, 0.25, 1), up: this.aloft(e, gap) });
      // sie beißt, wen sie im Sturz erwischt – ein Mal. Wer gerade springt, durch den fährt sie hindurch
      if (!e.struck && !this.dead && this.iframes <= 0 && gap < d.radius + PLAYER_R + 0.2 && Math.abs(e.y - this.y) < 0.8) {
        e.struck = true;
        this.stoopBites++;
        this.hurt(d.damage, e.x - e.leapX * 0.5, e.z - e.leapZ * 0.5, e.type);
        e.leapT = Math.min(e.leapT, 0.12);
      }
      if (e.leapT <= 0 || bumped) {
        e.leapT = 0;
        e.vy = 0;
        e.state = S_RECOVER;
        e.t = 0;
        e.vx = e.leapX * 3;
        e.vz = e.leapZ * 3;
        e.cool = rand(BAT_COOL0, BAT_COOL1) * (fast ? 0.7 : 1);
        if (bumped) {
          // gegen die Mauer geprallt
          e.struck = false;
          this.parts.burst(e.x, cy, e.z, 6, DUST, 2, 0.4, 0.05, 1.5, 0.2);
        }
      }
      return;
    }
    // S_RECOVER
    if (e.struck) {
      // zugebissen: sie zieht in ihrer Richtung davon und steigt wieder auf
      tmpDir.x = e.leapX * spd;
      tmpDir.z = e.leapZ * spd;
      if (e.t >= 0.45) e.state = S_CHASE;
      return;
    }
    // verfehlt: sie flattert benommen in Kopfhöhe, bis sie sich gefangen hat
    const a = e.seed + e.anim * 1.7;
    tmpDir.x = Math.cos(a) * spd * 0.22;
    tmpDir.z = Math.sin(a) * spd * 0.22;
    if (e.t >= d.recover) e.state = S_CHASE;
  }

  /** Der Haken dieses Schinders, solange er draußen ist */
  private hookOf(e: Enemy): Hook | null {
    for (const h of this.hooks) if (h.owner === e) return h;
    return null;
  }

  /**
   * Schinder: stapft heran und hackt zu, wenn er den Spieler erreicht. Ist der noch fern, schwingt
   * er den Haken an der Kette und wirft ihn dorthin, wo der Spieler steht. Trifft er, zieht die
   * Kette den Spieler heran – bis ein Sprung sie reißt. Schreibt die Wunschbewegung nach tmpDir.
   */
  private flayer(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, level: boolean, fast: boolean): void {
    const A = this.arena;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    e.fuse -= dt;
    const mine = this.hookOf(e);
    if (e.state === S_CHASE) {
      tmpDir.x = nx * spd;
      tmpDir.z = nz * spd;
      if (this.dead) return;
      if (dist < d.reach && level && e.cool <= 0) {
        e.state = S_WINDUP;
        e.t = 0;
        e.act = 0;
      } else if (e.fuse <= 0 && !mine && !this.hooked && see && dist > 3.2 && dist < HOOK_RANGE - 1 && Math.abs(e.y - this.y) < 1 && A.los(e.x, e.z, this.x, this.z, A.shot)) {
        e.state = S_WINDUP;
        e.t = 0;
        e.act = 1;
        this.sfx.chainWhirl(this.volAt(e.x, e.z));
      }
      return;
    }
    if (e.state === S_WINDUP) {
      if (e.act === 1) {
        // er schwingt den Haken über dem Kopf – und wirft ihn dorthin, wo der Spieler jetzt steht
        if (e.t < HOOK_WINDUP * (fast ? 0.75 : 1)) return;
        this.hooks.push({ owner: e, x: e.x + ux * 0.5, y: e.y + 1, z: e.z + uz * 0.5, vx: ux, vz: uz, state: 0, t: 0, blind: 0 });
        e.state = S_RECOVER;
        e.t = 0;
        e.fuse = rand(6, 8) * (fast ? 0.7 : 1);
        this.sfx.chainThrow(this.volAt(e.x, e.z));
        return;
      }
      tmpDir.x = nx * spd * 0.3;
      tmpDir.z = nz * spd * 0.3;
      if (e.t < d.windup * (fast ? 0.7 : 1)) return;
      if (dist < d.reach + 0.4 && level) this.hurt(d.damage, e.x, e.z, e.type);
      // das Beil fährt in den Boden
      this.shake = Math.min(2.5, this.shake + 0.7 / (1 + dist * 0.3));
      this.parts.burst(e.x + ux * 0.8, e.y + 0.1, e.z + uz * 0.8, 10, SPARK, 3.4, 0.35, 0.045, 2.5, 0.6);
      this.sfx.chop(this.volAt(e.x, e.z));
      e.state = S_RECOVER;
      e.t = 0;
      return;
    }
    if (e.act === 1) {
      // der Haken ist draußen: er steht und holt ein. Hängt der Spieler daran und ist heran, hackt er gleich zu.
      if (mine) {
        if (mine.state === 1 && dist < d.reach + 0.3 && level) {
          e.state = S_WINDUP;
          e.t = 0;
          e.act = 0;
        }
        return;
      }
      if (e.t >= 0.3) {
        e.state = S_CHASE;
        e.act = 0;
        e.cool = Math.max(e.cool, 0.2);
      }
      return;
    }
    if (e.t >= d.recover) {
      e.state = S_CHASE;
      e.cool = 0.25;
    }
  }

  /** Der Haken sitzt: ab jetzt zieht die Kette. */
  private snag(h: Hook): void {
    h.state = 1;
    h.t = 0;
    h.blind = 0;
    this.hooked = h;
    this.hookHits++;
    this.popup = 'AM HAKEN!';
    this.popupCol = GORY;
    this.popupT = 1.2;
    this.shake = Math.min(2.5, this.shake + 0.8);
    this.sfx.hookHit();
  }

  /** Die Kette lässt los – oder reißt (torn): dann taumelt der Schinder, der eben noch zog. */
  private unhook(h: Hook, torn: boolean): void {
    if (this.hooked === h) this.hooked = null;
    h.state = 2;
    h.t = 0;
    if (!torn) return;
    const o = h.owner;
    this.popup = 'LOSGERISSEN!';
    this.popupCol = WHITE;
    this.popupT = 1.1;
    for (let i = 0; i < 10; i++) {
      const k = rand(0.1, 0.6);
      this.parts.spawn(lerp(this.x, o.x, k), this.y + rand(0.5, 1), lerp(this.z, o.z, k), rand(-2, 2), rand(0.5, 2.5), rand(-2, 2), rand(0.25, 0.45), 0.04, SPARK, 6, 1);
    }
    this.sfx.chainSnap();
    if (o.state !== S_DYING) this.stun(o, 0.9);
  }

  /** Haken der Schinder: fliegen, sitzen und ziehen – und werden wieder eingeholt. */
  private updateHooks(real: number): void {
    const A = this.arena;
    // unter Raureif hängt auch der Haken fast still in der Luft
    const dt = this.frost > 0 ? real * FROST_SLOW : real;
    let done = false;
    for (const h of this.hooks) {
      const o = h.owner;
      h.t += real;
      // wer fällt oder taumelt, dem gleitet die Kette aus der Hand
      const lost = o.state === S_DYING || o.gone || o.daze > 0;
      if (h.state === 0) {
        if (lost) {
          h.state = 2;
          h.t = 0;
          continue;
        }
        // in kleinen Schritten, damit er nicht durch eine Mauer – oder den Spieler – schlägt
        let left = HOOK_SPEED * dt;
        while (left > 0 && h.state === 0) {
          const s = Math.min(0.25, left);
          left -= s;
          h.x += h.vx * s;
          h.z += h.vz * s;
          const cx = Math.floor(h.x),
            cz = Math.floor(h.z);
          const wall =
            cx < 0 ||
            cz < 0 ||
            cx >= A.w ||
            cz >= A.h ||
            A.shot[cz * A.w + cx] === 1 ||
            (A.hasHeights && A.groundAt(h.x, h.z) > h.y - 0.15) ||
            (this.tanks.length > 0 && h.y < TANK_Y1 && this.tankAt(h.x, h.z, 0.08) !== null);
          if (wall) {
            this.parts.burst(h.x - h.vx * s, h.y, h.z - h.vz * s, 7, SPARK, 3, 0.3, 0.04, 1.5);
            this.sfx.chainClank(this.volAt(h.x, h.z));
            h.state = 2;
            h.t = 0;
          } else if (Math.hypot(h.x - o.x, h.z - o.z) > HOOK_RANGE) {
            h.state = 2;
            h.t = 0;
          } else if (!this.dead && this.iframes <= 0 && Math.hypot(h.x - this.x, h.z - this.z) < 0.5 && Math.abs(h.y - (this.y + 0.8)) < 1.1) {
            // (im Sprung fliegt er durch einen hindurch)
            const hp = this.hp;
            this.hurt(HOOK_DMG, o.x, o.z, 'haken');
            // er greift nur, wenn er wirklich Fleisch findet – ein Schutzsiegel lässt ihn abgleiten
            if (this.hp < hp && !this.dead && !this.hooked) this.snag(h);
            else {
              h.state = 2;
              h.t = 0;
            }
          }
        }
      } else if (h.state === 1) {
        h.x = this.x;
        h.z = this.z;
        h.y = this.y + 0.75;
        const d = Math.hypot(o.x - this.x, o.z - this.z);
        h.blind = A.los(o.x, o.z, this.x, this.z, A.shot) ? 0 : h.blind + real;
        // ein Sprung reißt die Kette – und um eine Mauerecke hält sie auch nicht
        if (!this.dead && !lost && (this.dashT > 0 || h.blind > 0.25)) this.unhook(h, true);
        else if (this.dead || lost || d < HOOK_NEAR || h.t > HOOK_HOLD) this.unhook(h, false);
      } else {
        // eingeholt: zurück in seine Hand
        const dx = o.x - h.x,
          dz = o.z - h.z;
        const d = Math.hypot(dx, dz);
        const step = HOOK_BACK * real;
        if (lost || d <= step + 0.45 || h.t > 1.2) {
          h.state = 3;
          done = true;
        } else {
          h.x += (dx / d) * step;
          h.z += (dz / d) * step;
          h.y = damp(h.y, o.y + 1, 8, real);
        }
      }
    }
    if (done) this.hooks = this.hooks.filter((h) => h.state !== 3);
  }

  /**
   * Langfinger: zählt seine Beute, bis man ihm zu nahe kommt – dann rennt er, immer dorthin, wo
   * der Spieler nicht ist. Wer ihn erlegt, bevor er sich davonmacht, dem gehört sein Sack.
   * Schreibt die Wunschbewegung nach tmpDir.
   */
  private thief(e: Enemy, dt: number, dist: number, spd: number): void {
    const A = this.arena;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    if (e.act === 0) {
      if (dist > 4.5 && e.hp >= e.maxHp && e.t < 5) return;
      // aufgeschreckt
      e.act = 1;
      e.fuse = THIEF_TIME;
      this.thiefPlan = 0;
    }
    e.fuse -= dt;
    if (e.fuse <= 0) {
      this.vanish(e);
      return;
    }
    this.thiefPlan -= dt;
    if (this.thiefPlan <= 0 || !this.thiefField || Math.hypot(e.x - this.thiefGoal.x, e.z - this.thiefGoal.z) < 1.2) this.planEscape(e);
    A.fieldDir(this.thiefField!, e.x, e.z, tmpDir, true);
    tmpDir.x *= spd;
    tmpDir.z *= spd;
    // er verliert Münzen: eine goldene Spur – und jeder Schritt klimpert
    if (Math.random() < dt * 22) this.parts.spawn(e.x + rand(-0.15, 0.15), e.y + rand(0.25, 0.6), e.z + rand(-0.15, 0.15), rand(-0.5, 0.5), rand(0.8, 2), rand(-0.5, 0.5), rand(0.4, 0.7), 0.04, GOLD, 7, 1);
    this.thiefStep -= dt;
    if (this.thiefStep <= 0) {
      this.thiefStep = 0.21;
      this.sfx.jingle(this.volAt(e.x, e.z));
    }
    // kurz bevor er entwischt, wird er hektisch
    if (e.fuse < 2.5 && Math.random() < dt * 14) this.parts.spawn(e.x, e.y + d.h, e.z, rand(-1, 1), rand(1, 2.4), rand(-1, 1), 0.4, 0.045, WHITE, 5, 1);
  }

  /** Sucht dem Langfinger ein Fluchtziel: weit weg vom Spieler und für ihn früher zu erreichen als für den. */
  private planEscape(e: Enemy): void {
    const A = this.arena;
    const n = A.w * A.h;
    if (!this.thiefField || this.thiefField.length !== n) this.thiefField = new Int16Array(n);
    const f = this.thiefField;
    A.fillField(f, e.x, e.z, true);
    let best = -1e9,
      bx = e.x,
      bz = e.z;
    for (let k = 0; k < 14; k++) {
      const p = A.randomOpen(this.x, this.z, 7);
      const i = Math.floor(p.z) * A.w + Math.floor(p.x);
      const mine = f[i];
      if (mine < 0) continue;
      const his = A.flowWalk[i] < 0 ? 60 : A.flowWalk[i];
      const score = his - 0.6 * mine + rand(0, 3);
      if (score > best) {
        best = score;
        bx = p.x;
        bz = p.z;
      }
    }
    this.thiefGoal.x = bx;
    this.thiefGoal.z = bz;
    A.fillField(f, bx, bz, true);
    this.thiefPlan = rand(1.6, 2.4);
  }

  /** Der Langfinger entwischt: er verschwindet im Boden – samt Sack. */
  private vanish(e: Enemy): void {
    e.state = S_DYING;
    e.t = 0;
    e.dieT = 0.45;
    e.struck = true;
    this.parts.burst(e.x, e.y + 0.15, e.z, 18, DUST, 2.6, 0.6, 0.06, 2, 0.2);
    this.popup = 'ENTWISCHT!';
    this.popupCol = [0.8, 0.68, 0.4];
    this.popupT = 1.6;
    this.sfx.thiefGone();
  }

  /** Ein Langfinger schleicht herein – möglichst dort, wo man ihn gleich sieht. */
  spawnThief(): Enemy {
    const A = this.arena;
    const path = A.def.spawnPath ?? 0;
    let p = A.randomOpen(this.x, this.z, 5, 9, path);
    for (let k = 0; k < 12 && !A.los(p.x, p.z, this.x, this.z, A.shot); k++) p = A.randomOpen(this.x, this.z, 5, 9, path);
    const e = this.spawn('thief', p.x, p.z);
    if (this.mutator !== 'brittle') e.hp = Math.round(e.def.hp + this.wave * 0.5);
    e.maxHp = e.hp;
    e.spawnT = 0.7;
    this.thiefSeen++;
    this.thiefIn = 0;
    this.popup = 'EIN LANGFINGER!';
    this.popupCol = GOLD;
    this.popupT = 2.2;
    this.flashes.push({ x: p.x, y: e.y + 0.5, z: p.z, radius: 7, col: GOLD, t: 0, life: 0.6, ball: 0.5 });
    this.parts.burst(p.x, e.y + 0.4, p.z, 20, GOLD, 3, 0.8, 0.05, 3);
    this.sfx.thief();
    return e;
  }

  private updateShots(real: number): void {
    const A = this.arena;
    // unter Raureif hängen auch Speichel und Flüche fast still in der Luft
    const dt = this.frost > 0 ? real * FROST_SLOW : real;
    for (const s of this.shots) {
      s.life -= dt;
      if (s.kind === WAIL && !this.dead && s.life > 0) {
        // der Klageschrei folgt dem Spieler – aber er wendet träge: wer Haken schlägt, lässt ihn ins Leere laufen
        const sp = Math.hypot(s.vx, s.vz);
        const cur = Math.atan2(s.vz, s.vx);
        const a = cur + clamp(angDiff(Math.atan2(this.z - s.z, this.x - s.x), cur), -WAIL_TURN * dt, WAIL_TURN * dt);
        s.vx = Math.cos(a) * sp;
        s.vz = Math.sin(a) * sp;
        // (nie genau 0: sonst gälte er als ungezielt und folgte dem Gelände)
        s.vy = clamp((this.y + 0.7 - s.y) * 3, -2.5, 2.5) || 0.001;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      const cx = Math.floor(s.x),
        cz = Math.floor(s.z);
      let wall = cx < 0 || cz < 0 || cx >= A.w || cz >= A.h || A.shot[cz * A.w + cx] === 1;
      if (A.hasHeights && !wall) {
        const g = A.groundAt(s.x, s.z);
        // was nicht gezielt ist, folgt dem Gelände hinab – eine Kante hinauf hält es auf
        if (s.vy === 0 && s.y > g + 0.66) s.y = Math.max(g + 0.66, s.y - 2.6 * dt);
        if (s.y < g + 0.1) wall = true;
      }
      // ein heiler Versuchstank fängt Geschosse ab: Deckung, solange das Glas hält
      if (!wall && this.tanks.length && s.y < TANK_Y1) {
        const tk = this.tankAt(s.x, s.z, 0.08);
        if (tk) {
          wall = true;
          tk.flash = Math.max(tk.flash, 0.6);
        }
      }
      const ball = s.kind === FIREBALL;
      // der Feuerball ist geworfen, nicht geschossen: hinter seinem Ziel schlägt er auf dem Boden auf
      if (ball && !wall && s.y < A.groundAt(s.x, s.z) + 0.14) wall = true;
      const dp = Math.hypot(s.x - this.x, s.z - this.z);
      const col = SHOT_COLS[s.kind];
      if (ball && !wall && s.life > 0) {
        // ... und er verbrennt auch die Brut, die ihm in die Bahn läuft – nur über die Wichte fliegt
        // er hinweg, und die eigene Sippe wirft sich nichts an den Kopf
        for (const o of this.enemies) {
          if (o === s.owner || o.type === 'imp' || o.type === 'pyro' || o.type === 'lord') continue;
          if (o.state === S_DYING || o.state === S_SPAWN || o.state === S_DOWN || o.state === S_FADE) continue;
          const oy = o.y + o.def.fly;
          if (s.y < oy - 0.1 || s.y > oy + o.def.h + 0.1) continue;
          const reach = o.def.radius + 0.2;
          const ex = o.x - s.x,
            ez = o.z - s.z;
          if (ex * ex + ez * ez >= reach * reach) continue;
          this.torchBrood(o, s);
          s.life = 0;
          break;
        }
      }
      if (!this.dead && dp < (ball ? BALL_R : 0.42) && s.life > 0 && s.y > this.y - 0.2 && s.y < this.y + 1.3) {
        const hp = this.hp;
        this.hurt(s.dmg, s.x - s.vx, s.z - s.vz, SHOT_SPRITES[s.kind]);
        // Reifkugeln des Frostfürsten: wen sie verwunden, dem werden die Beine taub
        if (s.kind === 4 && this.hp < hp && !this.dead) this.frostbite();
        // Pechschädel des Höllenfürsten: wen sie verwunden, an dem bleibt die Glut kleben
        if (s.kind === 5 && this.hp < hp && !this.dead) this.addSear(PITCH_SEAR);
        s.life = 0;
      }
      if (wall || s.life <= 0) {
        // (ein Klageschrei, der gegen eine Mauer läuft, verhallt hörbar: man soll wissen, dass er fort ist)
        if (wall && s.kind === WAIL && s.life > 0) this.sfx.wailPop(this.volAt(s.x, s.z) * 0.7);
        s.life = 0;
        if (ball) {
          // der Feuerball zerplatzt in einer Stichflamme
          for (let i = 0; i < 12; i++) {
            this.parts.spawn(s.x - s.vx * dt, s.y, s.z - s.vz * dt, rand(-1.6, 1.6), rand(0.2, 2.4), rand(-1.6, 1.6), rand(0.25, 0.5), 0.07, FLAME[i % 3], -1.5, 1);
          }
          this.flashes.push({ x: s.x, y: s.y, z: s.z, radius: 4, col, t: 0, life: 0.22, ball: 0.4 });
          this.sfx.fireHit(this.volAt(s.x, s.z));
          continue;
        }
        this.parts.burst(s.x - s.vx * dt, s.y, s.z - s.vz * dt, s.kind ? 6 : 10, col, 2.5, 0.4, 0.05, 1);
        this.flashes.push({ x: s.x, y: s.y, z: s.z, radius: 2.5, col, t: 0, life: 0.15, ball: 0 });
      } else if (ball) {
        // er zieht eine Fahne aus Flammen hinter sich her
        if (Math.random() < dt * 34) this.parts.spawn(s.x + rand(-0.1, 0.1), s.y + rand(-0.1, 0.1), s.z + rand(-0.1, 0.1), rand(-0.3, 0.3), rand(0.3, 1.1), rand(-0.3, 0.3), rand(0.2, 0.4), 0.06, FLAME[Math.floor(Math.random() * 3)], -1.2, 1);
      } else if (Math.random() < dt * (s.kind ? 10 : 24)) {
        this.parts.spawn(s.x, s.y, s.z, rand(-0.4, 0.4), rand(-0.2, 0.5), rand(-0.4, 0.4), 0.3, 0.04, col, 0, 1);
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
  }

  private updatePickups(dt: number): void {
    const al = this.arena.def.altar;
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
      p.ttl -= dt;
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
          this.takeArm(p.arm ?? 'shotgun', p.x, p.z);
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
          if (!this.tipShown) {
            this.tipShown = true;
            this.tipT = 5;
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
      if (this.tanks.length) this.burstTanks(b.x, b.z, R * 0.8);
      if (this.shots.length) this.quell(b.x, b.z, R);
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

  // ---------------------------------------------------------------- Regisseur

  /** Füttert die Arena laufend mit Nachschub; der Druck wächst mit der Zeit. */
  private direct(dt: number): void {
    const t = this.time;
    // Fallgitter wechseln im Takt der Wellen: kurz vorher rasseln die, die sich gleich bewegen
    if (this.arena.gates.length > 0 && !this.arena.sealed && this.wave >= 1 && this.gateT <= 0 && this.gateFor <= this.wave && t >= this.nextWave - GATE_WARN) {
      this.gateFor = this.wave + 1;
      this.warnGates(this.nextWave - t, this.gateCount(this.wave + 1));
    }
    if (t >= this.nextWave) {
      this.wave++;
      this.nextWave = t + WAVE_TIME;
      // die Welle rollt an: ein Schwung gleich zu Beginn
      this.budget += Math.min(12, 1 + this.wave) * this.diff.flow;
      this.speedMul = (1 + Math.min(SPEED_WAVE_MAX, (this.wave - 1) * SPEED_WAVE) + Math.min(WRATH_SPEED_MAX, WRATH_SPEED * this.wrath)) * this.diff.speed;
      // ... und aus neuer Richtung: eine der Pforten zieht um
      if (this.rifts.length) this.rifts[this.wave % this.rifts.length].life = 0;
      this.banner = 'WELLE ' + this.wave;
      this.bannerCol = WHITE;
      this.bannerSub = '';
      this.bannerT = 2.6;
      const def = this.arena.def;
      if (this.wave === 1 && def.tip) {
        // was an dieser Arena anders ist, steht gleich unter der ersten Welle
        this.bannerSub = def.tip;
        this.bannerSubCol = def.tipCol ?? WHITE;
        this.bannerT = 4.5;
      }
      if (this.wave > 1) {
        this.sfx.wave();
        // der alte Kern lädt ab jetzt nicht mehr nach und läuft aus – der neue wartet am Altar
        this.coreRefill = false;
        this.altarCore();
      }
      if (!this.noArms && this.wave >= ARM_FROM && (this.wave - ARM_FROM) % ARM_EVERY === 0) this.armIn = ARM_DELAY;
      // Schutzsiegel laden sich mit jeder Welle neu – aufgesammelte bleiben
      this.wards = Math.max(this.wards, this.perks.ward);
      // jede dritte Welle steht unter einem Vorzeichen
      const mut = this.wave % MUT_EVERY === 0 ? this.pickMutator() : null;
      this.setMutator(mut);
      if ((this.wave >= BOSS_WAVE && (this.wave - BOSS_WAVE) % BOSS_EVERY === 0) || this.bossDue) {
        // Blutmond: ein Fürst erwacht – lebt der letzte noch, kommt der nächste eine Welle später
        this.bossDue = this.boss !== null;
        if (!this.bossDue) {
          // unter einem Vorzeichen hat erst dessen Banner Zeit, dann geht der Mond auf
          if (mut) this.heraldIn = MUT_HERALD;
          else this.heraldBoss();
        }
      } else {
        if (this.wave >= 7 && this.wave % 3 === 1) this.spawnPack('brute');
        // ab und zu schleicht ein Langfinger herein (zum Goldrausch immer) – nie zum Blutmond
        if ((this.wave >= this.thiefWave || mut === 'gold') && this.wave >= THIEF_FROM && !this.boss) {
          this.thiefIn = rand(5, 14);
          this.thiefWave = this.wave + 3 + Math.floor(Math.random() * 2);
        }
        // Rotten: je Welle zieht ein fester Trupp gemeinsam ein, später zwei – nur nicht, wenn das
        // Vorzeichen ohnehin bestimmt, was kommt
        if (this.wave >= SQUAD_FROM && mut !== 'swarm' && mut !== 'powder' && !this.only) {
          this.squadIn = rand(6, 12);
          this.squadLeft = this.wave >= SQUAD_TWO ? 2 : 1;
        }
      }
    }
    if (this.armIn > 0) {
      this.armIn -= dt;
      if (this.armIn <= 0) this.spawnArm();
    }
    if (this.squadIn > 0) {
      this.squadIn -= dt;
      if (this.squadIn <= 0) {
        // solange ein Fürst wütet oder die Gruft den Atem anhält, wartet die Rotte vor der Tür
        if (this.boss || this.bossIn > 0 || this.heraldIn > 0 || this.calmT > 0) this.squadIn = 1;
        else {
          this.sendSquad();
          if (--this.squadLeft > 0) this.squadIn = rand(8, 11);
        }
      }
    }
    if (this.thiefIn > 0) {
      this.thiefIn -= dt;
      if (this.thiefIn <= 0 && !this.boss && this.bossIn <= 0 && this.heraldIn <= 0 && !this.banned.has('thief')) this.spawnThief();
    }
    if (this.heraldIn > 0) {
      this.heraldIn -= dt;
      if (this.heraldIn <= 0) this.heraldBoss();
    }
    if (this.bossIn > 0) {
      this.bossIn -= dt;
      if (this.bossIn <= 0) this.spawnBoss();
    }
    // nach dem Fall des Fürsten hält die Gruft kurz den Atem an
    this.updateRifts(dt);
    if (this.calmT > 0) {
      this.calmT -= dt;
      this.hold = 8;
      return;
    }
    // solange er wütet, kommt weniger Fußvolk nach – der Kampf soll lesbar bleiben
    const bossK = this.boss ? 0.55 : 1;
    const D = this.diff;
    const w = this.wave;
    const wrath = this.wrath;
    const mutK = (this.mutator && MUT_FLOW[this.mutator]) || 1;
    // Gezeiten: erst der Ansturm, dann die Ebbe (die erste Welle ist ohnehin ein Rinnsal)
    const ebb = (this.ebb = w > 1 && 1 - (this.nextWave - t) / WAVE_TIME > TIDE_TURN);
    // Der Nachschub wächst die ersten Wellen zügig, danach nur noch sacht – und er staut sich nicht
    // mehr zu einem Schwall auf: was der Regisseur zurückhält, verfällt bis auf einen kleinen Vorrat.
    // (Zurückgeholte zählen obendrauf: sie kommen wieder.)
    const flow = (FLOW_BASE + FLOW_WAVE * Math.min(w, FLOW_KNEE) + FLOW_LATE * D.ramp * Math.max(0, w - FLOW_KNEE)) * (ebb ? TIDE_EBB : w > 1 ? TIDE_SURGE : FLOW_FIRST) * bossK * mutK * (1 + Math.min(WRATH_FLOW_MAX, WRATH_FLOW * wrath)) * D.flow;
    const stock = Math.min(30, 10 + 1.5 * w);
    if (this.budget < stock) this.budget = Math.min(stock, this.budget + flow * dt);
    this.spawnT -= dt;
    // Druck: was dem Spieler im Umkreis auf den Fersen ist – und was insgesamt unterwegs ist
    let alive = 0,
      press = 0,
      field = 0,
      astray = 0;
    for (const e of this.enemies) {
      if (e.state === S_DYING) continue;
      alive++;
      field += e.def.cost;
      if (e.track > TRACK_LOST) astray += e.def.cost;
      else if (Math.hypot(e.x - this.x, e.z - this.z) < PRESS_R) press += e.def.cost;
    }
    // Die Grenze des Drucks steigt mit den Wellen (und dem Zorn) – aber sie hat ein Ende: mehr, als
    // sich lesen und bekämpfen lässt, stürzt sich nie zugleich auf den Spieler.
    const cap =
      Math.min(PRESS_MAX, PRESS_BASE + PRESS_WAVE * Math.min(w, PRESS_KNEE) + PRESS_LATE * D.ramp * Math.max(0, w - PRESS_KNEE) + Math.min(WRATH_PRESS_MAX, WRATH_PRESS * wrath)) *
      (ebb ? PRESS_EBB : 1) *
      (this.boss ? Math.min(1, BOSS_PRESS + BOSS_PRESS_STEP * Math.max(0, w - BOSS_PRESS_FROM)) : 1) *
      (mutK > 1 ? 1.3 : 1) *
      D.flow;
    this.press = press;
    this.pressCap = cap;
    // Abgehängte halten den Nachschub auf – aber nur eine Weile: wer sich bloß versteckt und die
    // Verirrten im Kreis führt, bekommt nach ein paar Sekunden trotzdem wieder Besuch.
    const strayed = astray > field * LOST_HOLD;
    this.astrayT = strayed ? this.astrayT + dt : Math.max(0, this.astrayT - dt * 0.5);
    if (alive === 0 && t > 0.5) this.spawnT = Math.min(this.spawnT, 0);
    if (this.spawnT > 0) return;
    // ein paar sind immer da; darüber hinaus nur, solange der Spieler Luft hat
    this.hold =
      alive < 3
        ? 0
        : press >= cap
          ? 1
          : field >= cap * FIELD_PER_PRESS
            ? 2
            : field - press >= cap * ROUTE_PER_PRESS
              ? 3
              : strayed && this.astrayT < LOST_HOLD_MAX
                ? 4
                : alive >= Math.min(ALIVE_MAX, 6 + cap * ALIVE_PER_PRESS, OPEN_HEADS + t * OPEN_RATE * D.flow)
                  ? 5
                  : 0;
    if (this.hold) {
      this.spawnT = 0.15;
      return;
    }

    const type = this.pickType();
    // Irrlichter, Wichte und Blutschwingen kommen im Rudel; die Dreierrotte des Pulverfasses gibt es zum Preis von zweien
    const cost = ENEMIES[type].cost * (type === 'skull' ? 4 : type === 'imp' ? IMP_PACK : type === 'bat' ? BAT_PACK : type === 'bloater' && this.mutator === 'powder' ? 2 : 1);
    // (liegen gerade alle Pforten zu fern, wartet der Nachschub, bis eine nachgerückt ist – der
    // Schwarm braucht keine Pforte: er kommt von oben)
    const p = this.budget >= cost || alive < 3 ? (type === 'bat' ? this.swoopIn() : this.entry(false)) : null;
    if (p) {
      this.spawnPack(type, p);
      this.budget = Math.max(-3, this.budget - cost);
      // im Takt, nicht im Schwall: auch ein voller Vorrat kommt Stück für Stück
      this.spawnT = rand(0.2, 0.7) / (1 + Math.min(1, 0.05 * w));
      // (Wichte und Feuerteufel sind Beigabe: nach ihnen geht es fast ohne Pause weiter – außer es
      // kommt zum Testen ohnehin nichts anderes)
      if (!this.only && (type === 'imp' || type === 'pyro')) this.spawnT *= FODDER_BEAT;
    } else {
      this.hold = this.budget >= cost || alive < 3 ? 7 : 6;
      this.spawnT = 0.15;
    }
  }

  // ---------------------------------------------------------------- Brutpforten

  /** So viele Pforten stehen in dieser Welle offen */
  private get riftCount(): number {
    return this.wave >= RIFT_THREE ? 3 : this.wave >= RIFT_TWO ? 2 : 1;
  }

  /**
   * Schritte Weg von einer Zelle zum Spieler, wie die Pforten sie zählen: zu Fuß – und nur mit
   * `loose` (der Spieler ist zu Fuß nicht zu erreichen) ersatzweise durch die Luft oder durchs Gitter.
   */
  private riftSteps(i: number, loose: boolean): number {
    const A = this.arena;
    const s = A.flowWalk[i];
    if (s >= 0 || !loose) return s;
    return A.flow[i] >= 0 ? A.flow[i] : A.flowSlip[i];
  }

  private riftStepsAt(x: number, z: number, loose: boolean): number {
    const A = this.arena;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= A.w || cz >= A.h) return -1;
    return this.riftSteps(cz * A.w + cx, loose);
  }

  /**
   * Sucht einer Pforte einen neuen Platz: im rechten Abstand (Schritte Weg) zum Spieler, am liebsten
   * außer Sicht, nicht dort, wohin er gerade läuft, und abseits der anderen Pforten.
   */
  private placeRift(r: Rift): void {
    const A = this.arena;
    const px = this.x,
      pz = this.z;
    // die ersten Sekunden nah genug, damit sofort etwas passiert
    const early = this.time < 6;
    const min = early ? 5 : RIFT_MIN,
      max = early ? 11 : RIFT_MAX;
    // Erst alle Zellen im rechten Abstand sammeln (würfeln allein trifft in weiten Arenen oder hinter
    // herabgelassenen Gittern zu selten), dann unter einer Handvoll davon die beste nehmen.
    // Zweiter Anlauf, wenn zu Fuß gar kein Weg zum Spieler führt (er steht hinter Gittern oder wohin
    // die Brut nicht klettern kann): dann zählt der Weg durch die Luft – der Nachschub versiegt nie,
    // bloß weil der Spieler unerreichbar steht.
    const cells = this.riftCells;
    let n = 0;
    for (let pass = 0; pass < 2 && n === 0; pass++) {
      r.loose = pass === 1;
      for (const i of A.openCells) {
        const steps = this.riftSteps(i, r.loose);
        if (steps < min || steps > max) continue;
        if (Math.hypot((i % A.w) + 0.5 - px, ((i / A.w) | 0) + 0.5 - pz) < (early ? 5.5 : 7.5)) continue;
        cells[n++] = i;
      }
    }
    let best = -1e9,
      found = false;
    for (let tries = 0; tries < Math.min(n, 48); tries++) {
      const i = cells[n <= 48 ? tries : Math.floor(Math.random() * n)];
      const x = (i % A.w) + 0.5,
        z = ((i / A.w) | 0) + 0.5;
      const dx = x - px,
        dz = z - pz;
      const d = Math.hypot(dx, dz);
      let score = Math.random() * 1.5;
      if (!A.los(x, z, px, pz, A.shot)) score += 1.5;
      score -= (2.5 * Math.max(0, this.pvx * dx + this.pvz * dz)) / (d * SPEED);
      const a = Math.atan2(dz, dx);
      for (const o of this.rifts) if (o !== r) score += 0.7 * Math.min(1.6, Math.abs(angDiff(a, Math.atan2(o.z - pz, o.x - px)))) - (Math.hypot(o.x - x, o.z - z) < 5 ? 2 : 0);
      if (score > best) {
        best = score;
        r.x = x;
        r.z = z;
        found = true;
      }
    }
    if (!found) {
      const p = A.randomOpen(px, pz, 7.5, 1e9, A.def.spawnPath ?? 0);
      r.x = p.x;
      r.z = p.z;
    }
    r.age = 0;
    r.far = 0;
    // (eine Pforte auf Verdacht bleibt nur kurz: sobald wieder ein Weg zu Fuß führt, zählt der)
    r.life = r.loose ? 5 : rand(20, 34);
  }

  /** Liegt die Pforte so, dass aus ihr gerade Nachschub treten kann? */
  private riftReady(r: Rift): boolean {
    const steps = this.riftStepsAt(r.x, r.z, r.loose);
    return steps >= 0 && steps <= RIFT_MAX + 6 && Math.hypot(r.x - this.x, r.z - this.z) >= RIFT_NEAR;
  }

  /**
   * Die Pforten wandern: kommt der Spieler einer zu nahe, weicht sie sofort; läuft er ihr davon,
   * rückt sie erst nach einer Weile nach – das ist die Verschnaufpause, die sich erlaufen lässt.
   */
  private updateRifts(dt: number): void {
    while (this.rifts.length < this.riftCount) {
      const r: Rift = { x: 0, z: 0, age: 0, life: 0, far: 0, glow: 0, loose: false };
      this.placeRift(r);
      this.rifts.push(r);
    }
    for (const r of this.rifts) {
      r.age += dt;
      r.glow = Math.max(0, r.glow - dt);
      // ein Dunst steigt auf, wo die Brut hervorkommt – dichter, solange gerade etwas heraustritt
      if (Math.random() < dt * (5 + 16 * r.glow) && Math.hypot(r.x - this.x, r.z - this.z) < 30) {
        const x = r.x + rand(-1.1, 1.1),
          z = r.z + rand(-1.1, 1.1);
        this.parts.spawn(x, this.arena.groundAt(x, z) + 0.05, z, rand(-0.15, 0.15), rand(0.5, 1.4), rand(-0.15, 0.15), rand(0.7, 1.3), 0.045, RIFT, -0.4, 1);
      }
    }
    this.riftT -= dt;
    if (this.riftT > 0) return;
    this.riftT = 0.25;
    for (const r of this.rifts) {
      const steps = this.riftStepsAt(r.x, r.z, r.loose);
      const near = Math.hypot(r.x - this.x, r.z - this.z) < RIFT_NEAR;
      r.far = steps < 0 || steps > RIFT_MAX + 6 ? r.far + 0.25 : 0;
      if (near || r.far >= RIFT_FOLLOW || r.age > r.life) this.placeRift(r);
    }
  }

  /**
   * Eine Stelle, an der Nachschub antritt: bei einer der Pforten (im abgeriegelten Labor: mitten im
   * Sektor des Spielers). Liegt gerade keine Pforte recht, gibt es mit `force` sofort eine neue –
   * sonst null: der Nachschub wartet.
   */
  private entry(force: boolean): { x: number; z: number } | null {
    const sec = this.sectorSpawn();
    if (sec) return sec;
    const A = this.arena;
    if (!this.rifts.length) this.updateRifts(0);
    const ready = this.rifts.filter((r) => this.riftReady(r));
    let r = ready[Math.floor(Math.random() * ready.length)];
    if (!r) {
      if (!force) return null;
      r = this.rifts[Math.floor(Math.random() * this.rifts.length)];
      this.placeRift(r);
    }
    r.glow = 1;
    const base = this.riftStepsAt(r.x, r.z, r.loose);
    // ein paar Schritte um die Pforte gestreut – aber nicht hinter die nächste Mauer und nicht in die Glut
    for (let tries = 0; tries < 10; tries++) {
      const x = r.x + rand(-2.4, 2.4),
        z = r.z + rand(-2.4, 2.4);
      if (A.collides(x, z, 0.4) || A.inLava(x, z) || Math.hypot(x - this.x, z - this.z) < RIFT_NEAR - 1) continue;
      const steps = this.riftStepsAt(x, z, r.loose);
      if (steps < 0 || Math.abs(steps - base) > 4 || !A.los(x, z, r.x, r.z, A.solid)) continue;
      return { x, z };
    }
    return { x: r.x, z: r.z };
  }

  /**
   * Wo ein Schwarm Blutschwingen erscheint: an keiner Pforte, sondern hoch über einer freien Stelle
   * in der Nähe des Spielers – am liebsten dort, wo Platz nach oben ist, mit freier Flugbahn zu ihm
   * und vor seinen Augen: man soll sie kommen sehen.
   */
  private swoopIn(): { x: number; z: number } {
    const sec = this.sectorSpawn();
    if (sec) return sec;
    const A = this.arena;
    const path = A.def.spawnPath ?? 0;
    const fx = Math.cos(this.yaw),
      fz = Math.sin(this.yaw);
    let best = { x: this.x, z: this.z },
      top = -1e9;
    for (let n = 0; n < 10; n++) {
      const c = A.randomOpen(this.x, this.z, 5.5, 10, path);
      A.airBox(c.x, c.z, 0.5, tmpAir);
      const y = Math.max(tmpAir.lo, Math.min(tmpAir.hi - 1.2, Math.max(tmpAir.lo, this.y) + BAT_LIFT));
      const dx = c.x - this.x,
        dz = c.z - this.z;
      const score =
        Math.min(tmpAir.hi - tmpAir.lo, 6) * 0.5 + (A.airLine(c.x, y, c.z, this.x, this.y + 0.3, this.z, 0.75) ? 3 : 0) + ((dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1)) * 1.2 + Math.random();
      if (score <= top) continue;
      top = score;
      best = c;
    }
    return best;
  }

  /** Ein Vorzeichen, das zu dieser Welle passt – nie dasselbe zweimal hintereinander. */
  private pickMutator(): MutId {
    const pool = MUT_IDS.filter((id) => MUTATORS[id].from <= this.wave && id !== this.lastMut);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /** Stellt die Welle unter ein Vorzeichen (oder hebt es auf). Öffentlich nur zum Testen. */
  setMutator(id: MutId | null): void {
    this.mutator = id;
    if (!id) return;
    this.lastMut = id;
    this.mutLog.push(id);
    const m = MUTATORS[id];
    this.banner = m.name;
    this.bannerCol = m.col;
    this.bannerSub = m.desc;
    this.bannerSubCol = m.col;
    this.bannerT = 4.2;
    this.sfx.mutator();
    if (id === 'brittle') {
      // auch wer schon da ist, wird morsch
      for (const e of this.enemies) if (e.type !== 'lord') e.hp = Math.min(e.hp, e.type === 'brute' || e.type === 'flayer' ? Math.ceil(e.def.hp / 5) : e.type === 'thief' ? 3 : 1);
    }
  }

  /** Kündigt den Fürsten an: Banner, Glocke, der Mond färbt sich rot. Kurz darauf erscheint er. */
  heraldBoss(): void {
    this.bossIn = BOSS_DELAY;
    this.banner = 'BLUTMOND';
    this.bannerCol = BLOOD;
    this.bannerSub = this.bossName + ' ERWACHT';
    this.bannerSubCol = BLOOD;
    this.bannerT = 4;
    this.sfx.bossWarn();
  }

  private pickType(): EType {
    const w = this.wave;
    if (this.only) return this.only;
    if (this.mutator === 'swarm') return 'skull';
    if (this.mutator === 'powder') return Math.random() < 0.7 ? 'bloater' : 'grunt';
    // von den Besonderen sind nie zu viele zugleich unterwegs
    const count: Partial<Record<EType, number>> = {};
    for (const e of this.enemies) count[e.type] = (count[e.type] ?? 0) + 1;
    const has = (t: EType): number => count[t] ?? 0;
    const opts: [EType, number][] = [['grunt', 5]];
    if (w >= 2) opts.push(['skull', 2]);
    if (w >= 3 && has('spitter') < 2 + w / 3) opts.push(['spitter', 1.5 + w * 0.1]);
    if (w >= 3 && has('leaper') < Math.min(6, 2 + w / 4)) opts.push(['leaper', 1.2 + w * 0.05]);
    if (w >= 4) opts.push(['bloater', 1.4]);
    if (w >= 4 && has('slime') < Math.min(4, 1 + w / 5)) opts.push(['slime', 0.9]);
    if (w >= 5 && has('wraith') < Math.min(5, 1 + w / 4)) opts.push(['wraith', 0.9 + w * 0.04]);
    if (w >= 6 && has('brute') < 1 + w / 6) opts.push(['brute', 0.3 + w * 0.03]);
    if (w >= 6 && has('toad') < Math.min(3, 1 + w / 7)) opts.push(['toad', 0.8 + w * 0.03]);
    if (w >= 7 && has('ringer') < (w >= 12 ? 2 : 1)) opts.push(['ringer', 0.5]);
    // das Grauen: erst die Wiedergänger, dann nach und nach, was schlimmer ist
    if (w >= 5 && has('revenant') < Math.min(5, 1 + w / 4)) opts.push(['revenant', 1.1 + w * 0.03]);
    if (w >= 7 && has('alb') < Math.min(4, 2 + Math.floor((w - 6) / 6))) opts.push(['alb', 0.8 + w * 0.03]);
    if (w >= 8 && has('basilisk') < (w >= 14 ? 2 : 1)) opts.push(['basilisk', 0.6 + w * 0.02]);
    if (w >= 9 && has('banshee') < (w >= 15 ? 2 : 1)) opts.push(['banshee', 0.55]);
    if (w >= 10 && has('flayer') < (w >= 18 ? 2 : 1)) opts.push(['flayer', 0.3 + w * 0.015]);
    // die Wichte: Kanonenfutter im Rudel – und die Feuerteufel, die aus der zweiten Reihe werfen
    if (w >= 2 && has('imp') < 12) opts.push(['imp', 1.7]);
    if (w >= 4 && has('pyro') < Math.min(5, 1 + w / 3)) opts.push(['pyro', 1 + w * 0.05]);
    // der Schwarm: Blutschwingen – ein neuer erst, wenn vom letzten kaum noch welche kreisen
    if (w >= BAT_FROM && has('bat') < Math.min(8, 2 + w / 3)) opts.push(['bat', 0.9 + w * 0.03]);
    // manche Arenen mischen anders, z. B. mehr Flieger, wo Läufer Umwege machen müssen
    const mix = this.arena.def.mix;
    if (mix) for (const o of opts) o[1] *= mix[o[0]] ?? 1;
    if (this.banned.size) for (const o of opts) if (this.banned.has(o[0])) o[1] = 0;
    let sum = 0;
    for (const o of opts) sum += o[1];
    let r = Math.random() * sum;
    for (const o of opts) {
      r -= o[1];
      if (r <= 0) return o[0];
    }
    return 'grunt';
  }

  /**
   * Schickt eine Rotte herein: alle Mitglieder treten kurz nacheinander an derselben Stelle aus dem
   * Licht (oder, beim Spuk, rings um den Spieler). Ihr Preis geht vom Budget ab – der übrige
   * Nachschub stockt so lange. Mit id öffentlich zum Testen.
   */
  sendSquad(id?: string): void {
    const A = this.arena;
    const pool = id ? [id] : Object.keys(SQUADS).filter((k) => SQUADS[k].from <= this.wave && k !== this.lastSquad && !SQUADS[k].who.some((t) => this.banned.has(t)));
    if (!pool.length || !SQUADS[pool[0]]) return;
    const key = pool[Math.floor(Math.random() * pool.length)];
    const q = SQUADS[key];
    this.lastSquad = key;
    this.squads++;
    // die ersten Male steht dabei, worauf es ankommt – danach, wer kommt
    const fresh = !q.spread && this.learn('rotte', true);
    this.introQueue.push({ title: 'ROTTE: ' + q.name, tip: fresh ? LESSONS.rotte[1] : q.desc, col: q.col, time: fresh ? INTRO_TIME : 3 });
    this.sfx.rotte();
    let lead: Enemy | null = null;
    const path = A.def.spawnPath ?? 0;
    // die Rotte zieht durch eine der Pforten ein (im abgeriegelten Labor im Sektor des Spielers)
    // (der Spuk kommt von allen Seiten – er braucht keine Pforte)
    const p = q.spread ? { x: this.x, z: this.z } : this.entry(true)!;
    const turn = Math.random() * 6.283;
    const angles: number[] = [];
    const last = { x: p.x, z: p.z };
    let cost = 0;
    q.who.forEach((type, i) => {
      const def = ENEMIES[type];
      let x = p.x,
        z = p.z;
      if (q.spread && q.clump && i % q.clump !== 0) {
        // im Grüppchen: dicht bei dem, der eben von dieser Seite kam
        x = last.x + rand(-1.1, 1.1);
        z = last.z + rand(-1.1, 1.1);
        if (A.collides(x, z, 0.3)) {
          x = last.x;
          z = last.z;
        }
      } else if (q.spread) {
        // von mehreren Seiten: unter ein paar Plätzen den, der am weitesten von den schon gewählten Richtungen liegt
        let best = -1;
        const bat = type === 'bat';
        for (let n = 0; n < (i || bat ? 8 : 1); n++) {
          const c = A.randomOpen(this.x, this.z, 7, 12, path);
          const a = Math.atan2(c.z - this.z, c.x - this.x);
          let gap = 9;
          for (const b of angles) gap = Math.min(gap, Math.abs(angDiff(a, b)));
          if (bat) {
            // (der Schwarm fällt am liebsten dort ein, wo Platz nach oben ist)
            A.airBox(c.x, c.z, 0.5, tmpAir);
            gap = Math.min(gap, 3.2) + (tmpAir.hi - tmpAir.lo >= 3.5 ? 4 : 0);
          }
          if (gap > best) {
            best = gap;
            x = c.x;
            z = c.z;
          }
        }
        angles.push(Math.atan2(z - this.z, x - this.x));
        last.x = x;
        last.z = z;
      } else if (i > 0) {
        // im Halbkreis um den Anführer – aber nicht in die Mauer und nicht in die Glut
        const a = turn + (i / (q.who.length - 1)) * 6.283;
        const sx = p.x + Math.cos(a) * 0.7,
          sz = p.z + Math.sin(a) * 0.7;
        if (!A.collides(sx, sz, def.radius * 0.8) && !A.inLava(sx, sz)) {
          x = sx;
          z = sz;
        }
      }
      const e = this.spawn(type, x, z);
      e.spawnT = SPAWN_TIME + i * 0.12;
      cost += def.cost;
      if (q.spread) {
        if (Math.random() < this.markChance) this.brand(e);
      } else if (!lead) {
        // der Erste trägt das Banner (und kein Mal – das eine Zeichen genügt)
        lead = e;
        e.banner = q.col;
        e.pack = [];
      } else {
        e.lead = lead;
        e.escort = true;
        lead.pack!.push(e);
        if (Math.random() < this.markChance) this.brand(e);
      }
    });
    this.budget = Math.max(-12, this.budget - cost);
  }

  private spawnPack(type: EType, p: { x: number; z: number } = this.entry(true)!): void {
    const bat = type === 'bat';
    const n = type === 'skull' ? (this.mutator === 'swarm' ? 6 : 4) : type === 'imp' ? IMP_PACK : bat ? BAT_PACK : type === 'bloater' && this.mutator === 'powder' ? POWDER_PACK : 1;
    for (let i = 0; i < n; i++) {
      let x = p.x,
        z = p.z;
      if (i > 0) {
        // (der Schwarm erscheint locker verteilt – aber nicht in der Mauer)
        const far = bat ? 1.3 : 0.3;
        x += rand(-far, far);
        z += rand(-far, far);
        if (bat && this.arena.collides(x, z, 0.3)) {
          x = p.x;
          z = p.z;
        }
      }
      const e = this.spawn(type, x, z);
      // (Wichte purzeln einer nach dem anderen aus der Pforte, Blutschwingen fallen nacheinander ein)
      if (type === 'imp') e.spawnT = SPAWN_TIME + i * 0.1;
      else if (bat) e.spawnT = SPAWN_TIME + i * 0.09;
      // der Zorn der Gruft zeichnet einen Teil des Nachschubs
      if (Math.random() < this.markChance) this.brand(e);
    }
  }

  // ================================================================ Fallgitter

  /** So viele Gitter sind in dieser Welle höchstens unten */
  private gateCount(wave: number): number {
    const n = this.arena.def.gatesDown ?? [2, 3, 4];
    return wave <= 1 ? n[0] : wave <= 3 ? n[1] : n[2];
  }

  /** Das erste Muster steht von Anfang an – der Durchgang vor dem Spieler bleibt offen. */
  private initGates(): void {
    const A = this.arena;
    if (A.gates.length === 0) return;
    if (A.sealed) {
      this.initSeals();
      return;
    }
    const far = (g: Gate): number => Math.hypot(g.x - this.x, g.z - this.z);
    let keep = A.gates[0];
    for (const g of A.gates) if (far(g) < far(keep)) keep = g;
    A.planGates(this.gateCount(1), keep);
    for (const g of A.gates) {
      A.setGate(g, g.next);
      g.pos = g.closed ? 0 : 1;
    }
  }

  /** Ist dieses Gitter unten oder auf dem Weg dorthin? */
  gateDown(g: Gate): boolean {
    return g.moving !== 0 ? g.moving < 0 : g.closed;
  }

  /** Wird sich dieses Gitter beim angekündigten Wechsel bewegen? */
  gateDue(g: Gate): boolean {
    return this.gateT > 0 && g.next !== this.gateDown(g);
  }

  /** Kündigt einen Wechsel an: in `delay` Sekunden fallen bis zu `count` andere Gitter. */
  private warnGates(delay: number, count: number): void {
    this.arena.planGates(count);
    this.gateT = delay;
    this.gateTick = 0;
  }

  private updateGates(dt: number): void {
    const A = this.arena;
    if (A.sealed) {
      this.updateSeals(dt);
      return;
    }
    const far = (g: Gate): number => Math.hypot(g.x - this.x, g.z - this.z);
    if (this.gateT > 0) {
      this.gateT -= dt;
      this.gateTick -= dt;
      // Was sich öffnet, wird schon vor dem Schlag hochgezogen: der neue Weg ist frei, bevor der
      // alte zufällt – eingesperrt ist man nie.
      if (this.gateT <= GATE_RISE * GATE_PASS) {
        let near = 1e9;
        for (const g of A.gates) {
          if (g.next || !this.gateDown(g)) continue;
          g.moving = 1;
          near = Math.min(near, far(g));
        }
        if (near < 1e9) this.sfx.gateRise(gateVol(near));
      }
      if (this.gateT <= 0) {
        for (const g of A.gates) if (g.next && !this.gateDown(g)) g.moving = -1;
      } else if (this.gateTick <= 0) {
        // was gleich wechselt, rasselt in seiner Führung
        this.gateTick = 0.42;
        let near = 1e9;
        for (const g of A.gates) if (this.gateDue(g)) near = Math.min(near, far(g));
        if (near < 1e9) this.sfx.gateWarn(gateVol(near));
      }
    }
    for (const g of A.gates) {
      if (g.moving < 0) {
        g.pos -= dt / GATE_FALL;
        if (g.pos <= 0) {
          g.pos = 0;
          g.moving = 0;
          this.gateLands(g);
        }
      } else if (g.moving > 0) {
        g.pos += dt / GATE_RISE;
        if (g.closed && g.pos >= GATE_PASS) {
          A.setGate(g, false);
          this.flowT = 0;
        }
        if (g.pos >= 1) {
          g.pos = 1;
          g.moving = 0;
        }
      }
    }
  }

  /** Ein Gitter schlägt auf: der Durchgang ist zu, und wer darunter steht, bekommt es zu spüren. */
  private gateLands(g: Gate): void {
    const A = this.arena;
    A.setGate(g, true);
    this.flowT = 0;
    // drückt zur näheren Seite hinaus; true = stand wirklich unter dem Gitter
    const squash = (o: { x: number; z: number }, r: number): boolean => {
      const along = g.axis === 0 ? o.x - g.x : o.z - g.z,
        across = g.axis === 0 ? o.z - g.z : o.x - g.x;
      if (Math.abs(along) >= 0.5 + r || Math.abs(across) >= g.half + r) return false;
      const to = (along >= 0 ? 1 : -1) * (0.5 + r + 0.002);
      if (g.axis === 0) o.x = g.x + to;
      else o.z = g.z + to;
      return Math.abs(along) < 0.5;
    };
    const dist = Math.hypot(g.x - this.x, g.z - this.z);
    // im Sprung rutscht man gerade noch darunter durch
    if (squash(this, PLAYER_R)) this.hurt(GATE_HURT, g.x, g.z);
    for (const e of this.enemies) {
      if (e.state === S_DYING || e.type === 'skull' || e.type === 'wraith' || e.type === 'lord') continue;
      if (squash(e, e.def.radius * 0.8)) this.damage(e, GATE_CRUSH, 0, 0, e.x, e.y + e.def.fly + e.def.h * 0.6, e.z, true, true);
    }
    // Staub und Funken entlang der Schwelle
    for (let i = 0; i < 16; i++) {
      const s = rand(-g.half, g.half),
        v = rand(-1.6, 1.6),
        w = rand(-0.3, 0.3);
      const spark = i % 4 === 0;
      this.parts.spawn(g.axis === 0 ? g.x : g.x + s, 0.06, g.axis === 0 ? g.z + s : g.z, g.axis === 0 ? v : w, rand(0.4, 1.9), g.axis === 0 ? w : v, rand(0.3, 0.6), 0.05, spark ? SPARK : DUST, 3, spark ? 1 : 0);
    }
    this.shake = Math.min(2.5, this.shake + 1.1 / (1 + dist * 0.35));
    this.sfx.gateSlam(gateVol(dist));
  }

  // ================================================================ Eissiegel

  /** Alle Siegel sind zu; das erste lädt sich mit den ersten Abschüssen. */
  private initSeals(): void {
    const A = this.arena;
    for (const g of A.gates) {
      A.setGate(g, g.seal > 0);
      g.pos = g.closed ? 0 : 1;
      g.moving = 0;
    }
    this.sealNow = 0;
    this.sealKills = 0;
    this.nextSeal();
  }

  /** Das nächste Siegel ist an der Reihe – oder keines mehr. */
  private nextSeal(): void {
    const seals = this.arena.def.seals ?? [];
    this.sealNow = this.sealNow < seals.length ? this.sealNow + 1 : 0;
    // wo weniger Brut kommt, braucht es auch weniger Abschüsse
    this.sealNeed = this.sealNow > 0 ? Math.max(1, Math.round(seals[this.sealNow - 1].kills * this.diff.flow)) : 0;
  }

  /** Name des Bereichs hinter dem Siegel, das gerade lädt bzw. birst ('' = keines mehr) */
  get sealName(): string {
    return this.sealNow > 0 ? this.arena.def.seals![this.sealNow - 1].name : '';
  }

  /** Gehört dieses Tor zum Siegel, das gerade lädt bzw. birst? */
  sealDue(g: Gate): boolean {
    return g.closed && g.seal > 0 && g.seal === this.sealNow;
  }

  /** Ein Abschuss lädt das Siegel; ist es voll, beginnt das Eis zu reißen. */
  private chargeSeal(): void {
    this.sealKills++;
    if (this.sealT <= 0 && this.sealKills >= this.sealNeed) this.wakeSeal();
  }

  private wakeSeal(): void {
    this.sealT = SEAL_BREAK;
    this.sealTick = 0.3;
    let near = 1e9;
    for (const g of this.arena.gates) if (g.seal === this.sealNow) near = Math.min(near, Math.hypot(g.x - this.x, g.z - this.z));
    this.sfx.sealWake(sealVol(near));
  }

  /** Bricht alle Siegel auf einmal (für Sichtprüfungen). */
  openSeals(): void {
    const A = this.arena;
    if (!A.sealed) return;
    for (const g of A.gates) {
      A.setGate(g, false);
      g.pos = 1;
    }
    this.sealNow = 0;
    this.sealT = 0;
    A.computeFlow(this.x, this.z);
  }

  private updateSeals(dt: number): void {
    if (this.sealT <= 0) return;
    const A = this.arena;
    this.sealT -= dt;
    this.sealTick -= dt;
    const k = clamp(1 - this.sealT / SEAL_BREAK, 0, 1);
    let near = 1e9;
    for (const g of A.gates) {
      if (g.seal !== this.sealNow) continue;
      g.pos = k;
      near = Math.min(near, Math.hypot(g.x - this.x, g.z - this.z));
      // Splitter rieseln aus den Rissen
      if (Math.random() < dt * (8 + 34 * k)) {
        const s = rand(-g.half, g.half),
          side = Math.random() < 0.5 ? -1 : 1;
        const x = g.axis === 0 ? g.x + side * 0.42 : g.x + s,
          z = g.axis === 0 ? g.z + s : g.z + side * 0.42;
        const out = side * rand(0.4, 1.8);
        this.parts.spawn(x, rand(0.3, g.height), z, g.axis === 0 ? out : 0, rand(-0.4, 0.9), g.axis === 0 ? 0 : out, rand(0.4, 0.8), 0.05, Math.random() < 0.3 ? WHITE : RIME, 6, 1);
      }
    }
    if (this.sealT <= 0) {
      this.breakSeal();
      return;
    }
    if (this.sealTick <= 0) {
      // das Eis knackt, immer schneller
      this.sealTick = 0.55 - 0.38 * k;
      this.sfx.sealCrack(sealVol(near), k);
      this.shake = Math.min(2.5, this.shake + (0.1 + 0.3 * k) / (1 + near * 0.2));
    }
  }

  /** Das Siegel birst: der Weg ist frei, und die Splitter treffen, was davor steht. */
  private breakSeal(): void {
    const A = this.arena;
    const n = this.sealNow;
    const def = A.def.seals![n - 1];
    // erst die Buchführung – was die Splitter erschlagen, zählt schon für das nächste Siegel
    this.sealKills = Math.max(0, this.sealKills - this.sealNeed);
    this.sealT = 0;
    this.nextSeal();
    this.sealLog.push(this.time);
    let near = 1e9;
    for (const g of A.gates) {
      if (g.seal !== n) continue;
      A.setGate(g, false);
      g.pos = 1;
      const dist = Math.hypot(g.x - this.x, g.z - this.z);
      near = Math.min(near, dist);
      // der Pfropf zerspringt: Brocken und Splitter fliegen nach beiden Seiten
      for (let i = 0; i < 70; i++) {
        const s = rand(-g.half, g.half),
          v = rand(-7, 7),
          w = rand(-1.2, 1.2),
          o = rand(-0.3, 0.3);
        this.parts.spawn(g.axis === 0 ? g.x + o : g.x + s, rand(0.1, g.height), g.axis === 0 ? g.z + s : g.z + o, g.axis === 0 ? v : w, rand(0.5, 5), g.axis === 0 ? w : v, rand(0.5, 1.2), i % 5 === 0 ? 0.11 : 0.055, i % 3 === 0 ? WHITE : RIME, 9, 1);
      }
      this.flashes.push({ x: g.x, y: g.height * 0.5, z: g.z, radius: 11, col: RIME, t: 0, life: 0.5, ball: 1.4 });
      this.rings.push({ x: g.x, z: g.z, radius: 5, col: RIME, t: 0, life: 0.5, glow: 1.2 });
      for (const e of this.enemies) {
        if (e.state === S_DYING || e.type === 'lord') continue;
        const dx = e.x - g.x,
          dz = e.z - g.z;
        const d = Math.hypot(dx, dz);
        if (d > SEAL_BLAST + e.def.radius) continue;
        const l = d || 1;
        e.kx += (dx / l) * 5;
        e.kz += (dz / l) * 5;
        this.damage(e, SEAL_DMG, 0, 0, e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, true, true);
      }
      this.shake = Math.min(2.5, this.shake + 1.6 / (1 + dist * 0.12));
    }
    this.flowT = 0;
    this.screenFlash = Math.max(this.screenFlash, 0.2 / (1 + near * 0.08));
    this.sfx.sealBreak(sealVol(near));
    this.introQueue.push({ title: def.name + ' IST OFFEN', tip: def.hint, col: RIME, time: INTRO_TIME });
    if (this.sealNow > 0 && this.sealT <= 0 && this.sealKills >= this.sealNeed) this.wakeSeal();
  }

  // ================================================================ Eis und Schnee

  /** Rutschpartie: unter den Sohlen stiebt der Reif – erst recht, wenn man gegen etwas schlittert. */
  private skid(dt: number, hit: boolean): void {
    const v = Math.hypot(this.pvx, this.pvz);
    if (v < 2.2 || Math.random() > dt * (hit ? 40 : 3 + v * 2.2)) return;
    const a = Math.random() * 6.283;
    this.parts.spawn(this.x + Math.cos(a) * 0.2, this.y + 0.04, this.z + Math.sin(a) * 0.2, -this.pvx * 0.12 + rand(-0.5, 0.5), rand(0.3, 1), -this.pvz * 0.12 + rand(-0.5, 0.5), rand(0.25, 0.5), 0.04, Math.random() < 0.5 ? WHITE : RIME, 3, 0.4);
  }

  /** Frostbiss: die Beine werden taub. */
  private frostbite(): void {
    if (this.numb <= 0) {
      this.popup = 'FROSTBISS!';
      this.popupCol = RIME;
      this.popupT = 1.2;
      this.sfx.chillTouch();
    }
    this.numb = NUMB_TIME;
  }

  /** Der Frostfürst ruft den Whiteout: so lange sieht man kaum die Hand vor Augen, und der Sturm schiebt. */
  startWhiteout(time: number): void {
    this.whiteT = time;
    this.whiteK = 1;
    this.whiteCool = time + WHITE_COOL;
    this.popup = 'WHITEOUT!';
    this.popupCol = RIME;
    this.popupT = 2;
    this.sfx.whiteout();
  }

  private updateSnow(dt: number): void {
    const A = this.arena;
    this.whiteCool = Math.max(0, this.whiteCool - dt);
    if (this.whiteT > 0) {
      this.whiteT -= dt;
      if (this.whiteT <= 0) this.whiteK = 0;
    } else if (!this.dead) {
      // Schneeböen ziehen von selbst durch – dichter, aber harmlos
      this.squallT -= dt;
      if (this.squallT <= 0) {
        this.squallT = rand(34, 62);
        this.whiteT = SQUALL_TIME;
        this.whiteK = SQUALL_K;
      }
    }
    this.white = damp(this.white, this.whiteK, this.whiteK > 0 ? 1.5 : 0.8, dt);
    const tt = this.time;
    this.gust = clamp(0.3 + 0.16 * Math.sin(tt * 0.31) + 0.1 * Math.sin(tt * 0.77 + 1.3) + 0.85 * this.white, 0.08, 1.3);
    // der Wind dreht langsam und trägt die Flocken mit
    this.windA = 0.6 + 0.5 * Math.sin(tt * 0.07) + 0.25 * Math.sin(tt * 0.19 + 2);
    const ws = 0.5 + 5.5 * this.gust;
    this.driftX += Math.cos(this.windA) * ws * dt;
    this.driftZ += Math.sin(this.windA) * ws * dt;
    // im Whiteout treibt der Sturm den Spieler vor sich her – unter einem Dach ist Ruhe
    if (!this.dead && this.white > 0.6 && this.dashT <= 0 && A.openSky(this.x, this.z)) {
      const p = ((WHITE_PUSH * (this.white - 0.6)) / 0.4) * dt;
      A.moveStep(this, Math.cos(this.windA) * p, Math.sin(this.windA) * p, PLAYER_R);
    }
  }

  // ================================================================ Die Nebelklamm

  /**
   * Taschenlampe: wo es finster ist, geht sie von selbst an – und brennt, solange man dort bleibt
   * (sie wird nie leer). Zurück im Licht, glimmt sie einen Augenblick nach.
   */
  private updateTorch(dt: number): void {
    const A = this.arena;
    // in der Finsternis (Mutator) brennt sie überall
    const want = !this.dead && (A.darkAt(this.x, this.z) || this.mutator === 'dark');
    if (want) this.torchHold = TORCH_HOLD;
    else this.torchHold = Math.max(0, this.torchHold - dt);
    const on = !this.dead && this.torchHold > 0;
    if (on !== this.torchOn) {
      this.torchOn = on;
      this.sfx.torch(on);
      if (on) {
        this.torchFlick = 0.22;
        this.torchUses++;
        this.learn('lampe');
      }
    }
    this.torchFlick = Math.max(0, this.torchFlick - dt);
    this.torch = damp(this.torch, on ? 1 : 0, on ? 16 : 7, dt);
    // der Kegel hängt dem Blick einen Hauch nach
    this.torchYaw += angDiff(this.yaw, this.torchYaw) * Math.min(1, dt * 22);
  }

  /** Stellt die Taschenlampe in die Lichter dieses Frames (wenn sie brennt). */
  private torchLight(r: Renderer, cam: Camera, time: number): void {
    let k = this.torch;
    if (k < 0.02) return;
    // beim Einschalten zuckt sie kurz, danach brennt sie fast ruhig
    if (this.torchFlick > 0 && Math.sin(time * 95) > 0.2) k *= 0.35;
    k *= 0.97 + 0.03 * Math.sin(time * 13.7);
    const a = this.torchYaw + Math.sin(this.bobT) * 0.012 * this.bobAmp;
    const fx = Math.cos(a),
      fz = Math.sin(a);
    // sie sitzt rechts unter dem Auge und zielt eine Spur nach unten
    const dy = -0.07 + Math.cos(this.bobT * 2) * 0.006 * this.bobAmp;
    const l = Math.hypot(1, dy);
    r.lights.spot(cam.x - fz * 0.14, cam.y - 0.1, cam.z + fx * 0.14, fx / l, dy / l, fz / l, TORCH_RANGE, TORCH_OUTER, TORCH_INNER, TORCH_COL[0] * k, TORCH_COL[1] * k, TORCH_COL[2] * k);
  }

  /** Steht jemand an (x,z) vor dieser Tür – höchstens `reach` davor oder dahinter, und nicht hinter der Mauer daneben? */
  private atDoor(d: Door, x: number, z: number, reach: number): boolean {
    const along = d.axis === 0 ? x - d.x : z - d.z,
      across = d.axis === 0 ? z - d.z : x - d.x;
    if (Math.abs(along) >= reach || Math.abs(across) >= d.half + DOOR_SIDE) return false;
    if (Math.abs(along) < 0.75) return true;
    // freie Bahn bis vor die Schwelle? Sonst steht er nur im Gang nebenan
    const s = (along > 0 ? 1 : -1) * 0.7;
    const tx = d.axis === 0 ? d.x + s : d.x,
      tz = d.axis === 0 ? d.z : d.z + s;
    return this.arena.los(x, z, tx, tz, this.arena.shot);
  }

  /**
   * Türen: sie fahren in den Sturz, sobald sich der Spieler oder die Brut nähert, und fallen wieder
   * zu, wenn eine Weile niemand mehr davorsteht. Zu versperren sie Weg, Schuss und Blick.
   */
  private updateDoors(dt: number): void {
    const A = this.arena;
    for (const d of A.doors) {
      let near = !this.dead && this.atDoor(d, this.x, this.z, DOOR_NEAR);
      if (!near) {
        for (const e of this.enemies) {
          // Schemen gehen durch die Mauer, der Fürst passt nicht hindurch
          if (e.state === S_DYING || e.type === 'wraith' || e.type === 'lord') continue;
          if (Math.abs(e.x - d.x) > 4 || Math.abs(e.z - d.z) > 4) continue;
          if (this.atDoor(d, e.x, e.z, DOOR_NEAR_FOE)) {
            near = true;
            break;
          }
        }
      }
      if (near) {
        d.hold = DOOR_HOLD;
        if (d.pos < 1 && d.moving <= 0) {
          if (d.moving === 0 && d.pos <= 0) {
            this.doorOpens++;
            const dist = Math.hypot(d.x - this.x, d.z - this.z);
            if (dist < 20) this.sfx.doorOpen(gateVol(dist));
            if (dist < 6) this.learn('tuer');
          }
          d.moving = 1;
        }
      } else if (d.pos > 0 && d.moving === 0) {
        d.hold -= dt;
        if (d.hold <= 0) d.moving = -1;
      }
      if (d.moving > 0) {
        d.pos = Math.min(1, d.pos + dt / DOOR_RISE);
        if (d.shut && d.pos >= DOOR_PASS) {
          A.setDoor(d, false);
          this.flowT = 0;
        }
        if (d.pos >= 1) d.moving = 0;
      } else if (d.moving < 0) {
        d.pos = Math.max(0, d.pos - dt / DOOR_FALL);
        if (!d.shut && d.pos < DOOR_PASS) A.setDoor(d, true);
        if (d.pos <= 0) {
          d.moving = 0;
          const dist = Math.hypot(d.x - this.x, d.z - this.z);
          if (dist < 20) {
            this.sfx.doorShut(gateVol(dist));
            // Staub rieselt von der Schwelle
            for (let i = 0; i < 6; i++) {
              const o = rand(-d.half, d.half);
              this.parts.spawn(d.axis === 0 ? d.x : d.x + o, A.groundAt(d.x, d.z) + 0.05, d.axis === 0 ? d.z + o : d.z, rand(-0.5, 0.5), rand(0.2, 0.9), rand(-0.5, 0.5), rand(0.3, 0.5), 0.04, DUST, 3, 0);
            }
          }
        }
      }
    }
  }

  /** Zeichnet die Türen: eine Steinplatte quer im Durchgang, die nach oben in den Sturz fährt; ihre Rune glüht. */
  private drawDoors(r: Renderer, cam: Camera, time: number): void {
    const A = this.arena;
    const L = r.lights;
    const rect = r.rects.door,
      rune = r.rects.doorrune;
    const tintOf = A.def.doorCol;
    const dk = this.dark;
    for (const d of A.doors) {
      const dist = Math.hypot(d.x - cam.x, d.z - cam.z);
      if (dist > 48) continue;
      const top = d.height;
      const base = A.groundAt(d.x, d.z);
      const raise = d.pos * (top - DOOR_REST);
      // von der Seite beleuchtet, auf der der Betrachter steht
      const side = (d.axis === 0 ? cam.x - d.x : cam.z - d.z) >= 0 ? 1 : -1;
      const col = tintOf ? tintOf(d.x, d.z) : DOOR_RUNE;
      // die Rune pulsiert träge; fährt die Tür, flammt sie auf
      const pulse = (0.62 + 0.2 * Math.sin(time * 2.1 + d.x * 1.7 + d.z)) * (1 - 0.3 * dk) + (d.moving !== 0 ? 0.5 : 0);
      const rc: RGB = [col[0] * pulse, col[1] * pulse, col[2] * pulse];
      const n = d.cells.length;
      for (let k = 0; k < n; k++) {
        const i = d.cells[k];
        const cx = i % A.w,
          cz = (i / A.w) | 0;
        // zweiflüglig: die rechte Hälfte ist das Spiegelbild der linken
        const flip = n > 1 && k >= n / 2;
        if (d.axis === 0) {
          L.sample(cx + 0.5 + side * 0.45, base + 0.9, cz + 0.5, tmpL, 0.07);
          const a = flip ? cz + 1 : cz,
            b = flip ? cz : cz + 1;
          r.world.wallQuad(rect, cx + 0.5, a, cx + 0.5, b, base + raise, base + top, 0, raise * 32, 32, top * 32, tmpL);
        } else {
          L.sample(cx + 0.5, base + 0.9, cz + 0.5 + side * 0.45, tmpL, 0.07);
          const a = flip ? cx + 1 : cx,
            b = flip ? cx : cx + 1;
          r.world.wallQuad(rect, a, cz + 0.5, b, cz + 0.5, base + raise, base + top, 0, raise * 32, 32, top * 32, tmpL);
        }
      }
      // die Rune sitzt in der Mitte der Platte, auf beiden Seiten, und fährt mit ihr hoch
      const ry0 = base + raise + 0.78,
        ry1 = Math.min(base + top, ry0 + 0.5);
      if (ry1 - ry0 > 0.03) {
        const cut = 16 - (ry1 - ry0) * 32;
        for (const off of [-0.02, 0.02]) {
          if (d.axis === 0) r.world.wallQuad(rune, d.x + off, d.z - 0.25, d.x + off, d.z + 0.25, ry0, ry1, 0, cut, 16, 16, WHITE, rc, 1);
          else r.world.wallQuad(rune, d.x - 0.25, d.z + off, d.x + 0.25, d.z + off, ry0, ry1, 0, cut, 16, 16, WHITE, rc, 1);
        }
      }
    }
  }

  /** Legt das Nebelfeld an: zu Beginn steht er nur dort, wo er zu Hause ist. */
  private initMist(): void {
    const A = this.arena;
    if (!A.hasMist) return;
    const n = A.w * A.h;
    this.mistNow = new Float32Array(n);
    this.mistData = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      this.mistData[i * 4 + 1] = Math.round(clamp(A.mistTint[i], 0, 1) * 255);
      this.mistData[i * 4 + 2] = Math.round(clamp((A.mistTop[i] - 0.4) / 5, 0, 1) * 255);
      this.mistData[i * 4 + 3] = Math.round(clamp(A.mistLit[i], 0, 1) * 255);
    }
    this.fillMist();
    this.fog = A.blend(this.mistNow, this.x, this.z);
    this.fogTint = A.blend(A.mistTint, this.x, this.z);
  }

  /** Schreibt den Nebel so ins Feld, wie er beim jetzigen Stand der Flut steht. */
  private fillMist(): void {
    const A = this.arena;
    const { mist, mistDist, mistDry } = A;
    const now = this.mistNow,
      data = this.mistData;
    const front = this.mistFront;
    for (let i = 0; i < now.length; i++) {
      let v = mist[i];
      if (front > 0 && mistDist[i] >= 0) {
        // die Flut: ihr Saum ist dünn, dahinter verdichtet sie sich – wo die Glut heizt, verfliegt sie
        const t = clamp((front - mistDist[i]) / MIST_BAND, 0, 1) * MIST_TIDE * (1 - mistDry[i]);
        if (t > v) v = t;
      }
      now[i] = v;
      data[i * 4] = Math.round(v * 255);
    }
    this.mistDrawn = front;
    this.mistSent = false;
  }

  /** Kündigt sich die Nebelflut an? Dann die Sekunden bis dahin (sonst 0). */
  get mistIn(): number {
    return this.mistPhase === 1 ? Math.max(0.01, this.mistWarn - this.mistT) : 0;
  }

  /** Steht die Flut (oder steigt sie noch)? */
  get mistUp(): boolean {
    return this.mistPhase === 2;
  }

  /** Die Nebelflut: nach `warn` Sekunden quillt er aus seinen Quellen und steht dann `secs` Sekunden in der ganzen Arena. */
  startMist(warn: number, secs: number): void {
    if (this.mistPhase !== 0 || !this.arena.hasMist) return;
    this.mistPhase = 1;
    this.mistT = 0;
    this.mistWarn = warn;
    this.mistLen = secs;
    this.mistTides++;
    this.sfx.mistHorn();
    this.learn('nebel');
  }

  private updateMist(dt: number): void {
    const A = this.arena;
    this.mistCool = Math.max(0, this.mistCool - dt);
    const full = A.mistReach + MIST_BAND;
    if (this.mistPhase === 0) {
      if (A.def.mistTide && !this.dead && this.wave >= 1) {
        this.mistNext -= dt;
        if (this.mistNext <= 0) this.startMist(MIST_WARN, MIST_TIME);
      }
    } else if (this.mistPhase === 1) {
      this.mistT += dt;
      if (this.mistT >= this.mistWarn) {
        this.mistPhase = 2;
        this.mistT = 0;
        this.popup = 'NEBELFLUT!';
        this.popupCol = MIST_COL;
        this.popupT = 2;
        this.sfx.mistRise();
      }
    } else if (this.mistPhase === 2) {
      this.mistFront = Math.min(full, this.mistFront + MIST_SPEED * dt);
      if (this.mistFront >= full) {
        this.mistT += dt;
        if (this.mistT >= this.mistLen) this.mistPhase = 3;
      }
    } else {
      this.mistFront = Math.max(0, this.mistFront - MIST_SPEED * 0.7 * dt);
      if (this.mistFront <= 0) {
        this.mistPhase = 0;
        this.mistNext = rand(44, 62);
      }
    }
    if (this.mistFront !== this.mistDrawn) this.fillMist();
    this.fog = damp(this.fog, A.blend(this.mistNow, this.x, this.z), 2.6, dt);
    this.fogTint = damp(this.fogTint, A.blend(A.mistTint, this.x, this.z), 2, dt);
  }

  /** Nebel um den Betrachter: der Himmel verschwimmt, die Ferne rückt heran; unter dem Blutmond färbt er sich rot. */
  private mistTheme(t: Theme): Theme {
    const m = t.mist;
    if (!m || !this.arena.hasMist) return t;
    const dk = this.dark,
      km = this.moon * 0.6;
    const tone = (c: RGB): RGB => {
      const v = km > 0.004 ? mix3(c, BLOOD_VEIL, km) : c;
      return dk > 0.004 ? [v[0] * (1 - 0.6 * dk), v[1] * (1 - 0.6 * dk), v[2] * (1 - 0.6 * dk)] : v;
    };
    const a = tone(m.a),
      b = tone(m.b);
    const f = this.fog;
    if (f < 0.004 && dk < 0.004 && km < 0.004) return t;
    const veil = mix3(a, b, this.fogTint);
    const s = t.sky;
    const dim = (c: RGB, by: number): RGB => [c[0] * (1 - by * f), c[1] * (1 - by * f), c[2] * (1 - by * f)];
    return {
      ...t,
      fog: mix3(t.fog, [veil[0] * 0.55, veil[1] * 0.55, veil[2] * 0.55], 0.6 * f),
      fogDensity: t.fogDensity * (1 + 0.6 * f),
      sky: {
        ...s,
        top: mix3(s.top, [veil[0] * 0.35, veil[1] * 0.35, veil[2] * 0.35], 0.7 * f),
        horizon: mix3(s.horizon, veil, 0.85 * f),
        auroraA: dim(s.auroraA, 0.85),
        auroraB: dim(s.auroraB, 0.85),
        moon: mix3(s.moon, veil, 0.55 * f),
        moonDark: mix3(s.moonDark, veil, 0.6 * f),
        halo: mix3(s.halo, veil, 0.4 * f),
        ridge: mix3(s.ridge, [veil[0] * 0.7, veil[1] * 0.7, veil[2] * 0.7], 0.8 * f),
      },
      mist: { a, b, k: m.k },
    };
  }

  /** Lichter im Nebel bekommen einen Hof – und die Nebelkarte geht an den Renderer, wenn sie sich geändert hat. */
  private drawMist(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const A = this.arena;
    if (!this.mistSent) {
      r.setMist(this.mistData, A.w, A.h);
      this.mistSent = true;
    }
    const dk = this.dark;
    for (const l of A.lights) {
      const d = Math.hypot(l.x - cam.x, l.z - cam.z);
      if (d > 26 || d < 0.6) continue;
      const m = A.blend(this.mistNow, l.x, l.z);
      if (m < 0.12) continue;
      // je dichter der Nebel und je näher das Licht, desto größer sein Hof
      const k = Math.min(1, m * 1.4) * clamp(1.15 - d / 26, 0, 1) * (1 - 0.8 * dk) * (0.9 + 0.1 * Math.sin(time * 9 + l.phase));
      const c = l.col;
      r.add.disc(rx, rz, l.x, l.y, l.z, 0.7 + 0.9 * m, c[0], c[1], c[2], 0.085 * k);
    }
  }

  // ================================================================ Das Tech-Labor

  /** Stellt die Versuchstanks auf ihre Sockel und schaltet die Laserschranken ein. */
  private initLab(): void {
    const def = this.arena.def;
    for (const t of def.tanks ?? []) this.tanks.push({ x: t.x, z: t.z, kind: t.kind, hp: TANK_HP, down: 0, flash: 0, seed: Math.random() * 6.283 });
    for (const l of def.lasers ?? []) {
      const len = Math.hypot(l.bx - l.ax, l.bz - l.az) || 1;
      const t = (l.phase % 1) * LASER_CYCLE;
      const state = laserState(t);
      this.lasers.push({ ax: l.ax, az: l.az, bx: l.bx, bz: l.bz, ux: (l.bx - l.ax) / len, uz: (l.bz - l.az) / len, len, x: (l.ax + l.bx) / 2, z: (l.az + l.bz) / 2, t, state, k: state === 2 ? 1 : 0 });
    }
    if (this.lasers.length === 0) return;
    // ---- Sektoren: alles, was zusammenhängt, ohne dass eine Schranke dazwischenliegt
    const A = this.arena;
    const W = A.w,
      H = A.h;
    const sec = new Int16Array(W * H).fill(-1);
    const sill = new Uint8Array(W * H);
    for (const l of this.lasers) {
      for (let d = 0.25; d < l.len; d += 0.5) sill[Math.floor(l.az + l.uz * d) * W + Math.floor(l.ax + l.ux * d)] = 1;
    }
    const stack: number[] = [];
    for (let i0 = 0; i0 < W * H; i0++) {
      if (A.solid[i0] || sill[i0] || sec[i0] >= 0) continue;
      const id = this.sectorCells.length;
      const cells: number[] = [];
      sec[i0] = id;
      stack.push(i0);
      while (stack.length) {
        const i = stack.pop()!;
        // (Glut, Wasser und Treppen gehören zum Sektor – nur erscheint dort nichts)
        if (!A.lava[i] && !A.water[i] && !A.stair[i]) cells.push(i);
        const x = i % W;
        for (const j of [i - W, i + W, x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1]) {
          if (j < 0 || j >= W * H || A.solid[j] || sill[j] || sec[j] >= 0) continue;
          sec[j] = id;
          stack.push(j);
        }
      }
      this.sectorCells.push(cells);
    }
    this.sector = sec;
  }

  /**
   * Abgeriegelt: der Nachschub tritt im Sektor des Spielers aus dem Licht – er ist mit der Brut
   * eingeschlossen. Eine freie Stelle dort, nicht zu nah und nicht zu fern; null, wenn sich keine
   * findet (dann kommt der Nachschub wie sonst von irgendwo).
   */
  private sectorSpawn(): { x: number; z: number } | null {
    const sec = this.sector;
    if (!sec || this.lockPhase !== 2) return null;
    const W = this.arena.w;
    const id = sec[Math.floor(this.z) * W + Math.floor(this.x)];
    if (id === undefined || id < 0) return null;
    const cells = this.sectorCells[id];
    if (cells.length === 0) return null;
    // in einem kurzen Gangstück ist nirgends Platz in gebührendem Abstand: dort darf es näher sein
    for (const min of [6.5, 4.5]) {
      for (let tries = 0; tries < 24; tries++) {
        const i = cells[Math.floor(Math.random() * cells.length)];
        const x = (i % W) + 0.5,
          z = ((i / W) | 0) + 0.5;
        const d = Math.hypot(x - this.x, z - this.z);
        if (d >= min && d <= 17) return { x, z };
      }
    }
    return null;
  }

  /** Sekunden, bis die Abriegelung greift (0 = kein Alarm läuft) */
  get lockIn(): number {
    return this.lockPhase === 1 ? this.lockWarn - this.lockT : 0;
  }

  /** Sind die Gänge abgeriegelt? Dann die Sekunden, die es noch dauert (sonst 0). */
  get lockLeft(): number {
    return this.lockPhase === 2 ? Math.max(0.01, this.lockLen - this.lockT) : 0;
  }

  /** Alarm: nach `warn` Sekunden brennen `secs` Sekunden lang alle Laserschranken zugleich. */
  startLockdown(warn: number, secs: number): void {
    if (this.lockPhase !== 0 || this.lasers.length === 0) return;
    this.lockPhase = 1;
    this.lockT = 0;
    this.lockWarn = warn;
    this.lockLen = secs;
    this.sirenT = 0.85;
    this.lockdowns++;
    this.sfx.alarm();
  }

  /** Die Abriegelung ist aufgehoben (ihre Zeit ist um, oder der Fürst ist gefallen). */
  private endLockdown(): void {
    if (this.lockPhase === 0) return;
    const open = this.lockPhase === 2;
    this.lockPhase = 0;
    this.lockCool = LOCK_COOL;
    this.lockNext = this.time + LOCK_EVERY + rand(0, 8);
    if (!open) return;
    // alle Schranken erlöschen; die, die ohnehin gleich wieder dran wären, lassen sich etwas Zeit
    for (const l of this.lasers) if (laserState(l.t) !== 0) l.t = rand(0, LASER_OFF - 1.4);
    this.sfx.lockEnd();
  }

  /**
   * Brennt an dieser Stelle eine Laserschranke – oder zündet sie im nächsten Augenblick? Für alles,
   * was ihr aus dem Weg gehen will (der Bot) oder sie anzeigt (das Radar).
   */
  laserNear(x: number, z: number, pad = 0.6): boolean {
    const all = this.lockPhase === 1 && this.lockWarn - this.lockT < 0.6;
    for (const l of this.lasers) {
      if (l.state !== 2 && !all && !(l.state === 1 && this.lockPhase === 0 && LASER_OFF + LASER_WARN - l.t < 0.5)) continue;
      if (laserDist2(l, x, z) < pad * pad) return true;
    }
    return false;
  }

  /**
   * Das Labor läuft weiter, auch wenn niemand mehr forscht: die Laserschranken in den Gängen
   * schalten reihum – Pause, Warnung, Strahl –, und von Zeit zu Zeit riegelt der Alarm alles ab:
   * dann brennen sie alle zugleich. Wer hindurchmuss, springt; die Brut läuft hinein und wird
   * zerschnitten. Dazu die Versuchstanks, die sich nach dem Bersten wieder füllen, und der
   * Schneidstrahl des Maschinenfürsten.
   */
  private updateLab(dt: number): void {
    const tt = this.time;
    if (!this.dead && this.lasers.length) {
      // die Abriegelung kommt reihum – solange ein Fürst wütet oder sich ankündigt, löst nur er sie aus
      if (this.lockPhase === 0) {
        this.lockCool = Math.max(0, this.lockCool - dt);
        if (this.boss || this.bossIn > 0 || this.heraldIn > 0 || this.calmT > 0 || this.choice) this.lockNext = Math.max(this.lockNext, tt + 10);
        else if (this.wave >= 2 && tt >= this.lockNext) this.startLockdown(LOCK_WARN, LOCK_TIME + Math.min(4, this.wave * 0.25));
      } else {
        this.lockT += dt;
        if (this.lockPhase === 1) {
          this.sirenT -= dt;
          if (this.sirenT <= 0) {
            this.sirenT += 0.85;
            this.sfx.siren();
          }
          if (this.lockT >= this.lockWarn) {
            this.lockPhase = 2;
            this.lockT = 0;
            this.shake = Math.min(2.5, this.shake + 0.6);
            this.sfx.lockdown();
          }
        } else if (this.lockT >= this.lockLen) this.endLockdown();
      }
    }
    const locked = this.lockPhase === 2;
    this.alarm = damp(this.alarm, locked ? 1 : this.lockPhase === 1 ? 0.55 : 0, locked ? 5 : 2.2, dt);

    // ---- Laserschranken: jede in ihrem Takt; abgeriegelt brennen alle, und ihre Uhren stehen
    for (const l of this.lasers) {
      let state = 2;
      if (!locked) {
        l.t = (l.t + dt) % LASER_CYCLE;
        state = laserState(l.t);
        // der Alarm läuft: was noch aus ist, flackert schon
        if (this.lockPhase === 1 && state === 0) state = 1;
      }
      if (state !== l.state) {
        // einzelne Schranken hört man schalten – im Alarm geht das in der Sirene unter
        if (this.lockPhase === 0 && state !== 0) {
          const d = Math.hypot(l.x - this.x, l.z - this.z);
          if (d < 22) {
            const vol = clamp(1.15 - d / 20, 0.08, 1);
            if (state === 2) this.sfx.laserOn(vol);
            else this.sfx.laserWarn(vol);
          }
        }
        l.state = state;
      }
      l.k = damp(l.k, state === 2 ? 1 : 0, state === 2 ? 30 : 16, dt);
    }
    // wer in einem brennenden Strahl steht, wird versengt – ein Treffer wie jeder andere: im Sprung geht man hindurch
    if (!this.dead && this.iframes <= 0) {
      const rr = LASER_R + PLAYER_R * 0.35;
      for (const l of this.lasers) {
        if (l.state !== 2 || laserDist2(l, this.x, this.z) > rr * rr) continue;
        // der Schlag kommt von dem Sender, der näher ist
        const a = Math.hypot(l.ax - this.x, l.az - this.z) < Math.hypot(l.bx - this.x, l.bz - this.z);
        this.hurt(LASER_DMG, a ? l.ax : l.bx, a ? l.az : l.bz);
        this.laserHits++;
        this.parts.burst(this.x, this.y + 0.7, this.z, 14, LASER_COL, 3.5, 0.4, 0.045, 2);
        this.sfx.laserBurn();
        this.learn('laser');
        break;
      }
    }
    // ... und die Brut erst recht: sie kennt die Schranken nicht
    for (const e of this.enemies) {
      e.laserT = Math.max(0, e.laserT - dt);
      if (e.laserT > 0 || e.type === 'lord' || e.state === S_SPAWN || !this.solidFoe(e)) continue;
      // (eine Blutschwinge, die hoch genug fliegt, zieht über den obersten Strahl hinweg)
      if (e.type === 'bat' && e.y + e.def.fly > LASER_Y[LASER_Y.length - 1] + 0.1) continue;
      const rr = LASER_R + e.def.radius * 0.5;
      for (const l of this.lasers) {
        if (l.state !== 2 || laserDist2(l, e.x, e.z) > rr * rr) continue;
        this.cutBrood(e, LASER_HIT, LASER_COL);
        break;
      }
    }

    // ---- Versuchstanks: geborstene füllen sich wieder
    for (const t of this.tanks) {
      t.flash = Math.max(0, t.flash - dt * 5);
      if (t.down <= 0) continue;
      t.down -= dt;
      if (t.down > 0) continue;
      t.down = 0;
      t.hp = TANK_HP;
      t.flash = 1;
      const c = TANKS[t.kind].col;
      const d = Math.hypot(t.x - this.x, t.z - this.z);
      if (d < 30) {
        this.parts.burst(t.x, TANK_Y0 + 0.7, t.z, 12, c, 1.6, 0.6, 0.045, 1.2);
        this.flashes.push({ x: t.x, y: TANK_Y0 + 0.7, z: t.z, radius: 4.5, col: c, t: 0, life: 0.4, ball: 0 });
      }
      if (d < 16) this.sfx.tankFill(this.volAt(t.x, t.z));
    }
    if (this.cutter) this.updateCutter(dt);
  }

  /**
   * Ein Strahl schneidet ein Monster – die Laserschranke oder (beam) der Schneidstrahl des Fürsten.
   * Ein Schild fängt den Schnitt ab und zerspringt. Was daran zugrunde geht, zählt für den Spieler
   * und bringt seine Punkte – aber mehr nicht: kein Rausch, keine Beute, keine Seelen. Die Arbeit
   * hat ja das Labor getan. (Nur der Langfinger lässt seinen Sack auch hier fallen.)
   */
  private cutBrood(e: Enemy, dmg: number, col: RGB, beam = false): void {
    const cy = e.y + e.def.fly + e.def.h * 0.5;
    e.laserT = LASER_TICK;
    this.parts.burst(e.x, cy, e.z, 6, col, 3, 0.35, 0.045, 1.5);
    const near = Math.hypot(e.x - this.x, e.z - this.z);
    if (e.ward > 0) {
      e.ward = 0;
      e.wardFlash = 1;
      this.parts.burst(e.x, cy, e.z, 14, MARKS.shield.col, 4, 0.5, 0.05, 2);
      if (near < 14) this.sfx.shatter();
      return;
    }
    e.hp -= dmg;
    e.flash = 1;
    if (near < 14) this.sfx.laserCut(this.volAt(e.x, e.z));
    if (e.hp > 0) return;
    if (e.type === 'thief') this.kill(e, true);
    else {
      this.kill(e, false);
      this.kills++;
      this.score += Math.round(e.def.score * this.level * this.greed);
      if (near < 12 && this.popupT < 0.5) {
        this.popup = 'ZERSCHNITTEN!';
        this.popupCol = col;
        this.popupT = 1;
      }
    }
    if (beam) this.beamKills++;
    else {
      this.laserKills++;
      if (near < 16) this.learn('schranke');
    }
  }

  /** Trifft ein Strahl vom Spieler aus das Glas dieses Tanks? Dann der Abstand bis dorthin, sonst -1. */
  private tankOnRay(t: Tank, dx: number, dz: number, maxT: number): number {
    if (t.down > 0) return -1;
    const ex = t.x - this.x,
      ez = t.z - this.z;
    const along = ex * dx + ez * dz;
    if (along < 0.05 || along > maxT + TANK_R) return -1;
    const off2 = ex * ex + ez * ez - along * along;
    if (off2 >= TANK_R * TANK_R) return -1;
    const hit = Math.max(0.05, along - Math.sqrt(TANK_R * TANK_R - off2));
    return hit > maxT ? -1 : hit;
  }

  /** Der vorderste Versuchstank auf einem Strahl vom Spieler aus – sein Abstand steht danach in tankT. */
  private tankRay(dx: number, dz: number, maxT: number): Tank | null {
    let best: Tank | null = null;
    this.tankT = maxT;
    for (const t of this.tanks) {
      const d = this.tankOnRay(t, dx, dz, this.tankT);
      if (d < 0) continue;
      best = t;
      this.tankT = d;
    }
    return best;
  }

  /** Der Versuchstank, der an dieser Stelle steht (im Umkreis r um sein Glas) – oder null. */
  private tankAt(x: number, z: number, r: number): Tank | null {
    for (const t of this.tanks) {
      if (t.down > 0) continue;
      const dx = t.x - x,
        dz = t.z - z;
      const rr = TANK_R + r;
      if (dx * dx + dz * dz < rr * rr) return t;
    }
    return null;
  }

  /** Alle Versuchstanks im Umkreis R, die von dort aus zu sehen sind, bersten (Explosion, Druckwelle). */
  private burstTanks(x: number, z: number, R: number): void {
    const A = this.arena;
    for (const t of this.tanks) {
      if (t.down > 0 || Math.hypot(t.x - x, t.z - z) > R + TANK_R || !A.los(x, z, t.x, t.z, A.shot)) continue;
      this.burstTank(t);
    }
  }

  /** Ein Treffer schlägt ins Glas: es splittert – und birst, wenn es genug abbekommen hat. */
  private hitTank(t: Tank, dmg: number): void {
    if (t.down > 0) return;
    t.hp -= dmg;
    t.flash = 1;
    this.hitMarker = 1;
    this.parts.burst(t.x, TANK_Y0 + rand(0.3, 1.1), t.z, 4, GLASS, 2.6, 0.35, 0.04, 2);
    if (t.hp <= 0) this.burstTank(t);
    else this.sfx.tankHit(this.volAt(t.x, t.z));
  }

  /**
   * Der Tank birst, und was in ihm steckt, bricht aus: Kryo lässt alles ringsum erstarren, Tesla
   * schleudert Blitze in die nächste Brut, Plasma geht als Feuerball hoch, Sog reißt einen Schlund
   * auf. Dem Spieler tut nichts davon etwas – wer die Brut an einen Tank lockt, hat eine Falle.
   */
  private burstTank(t: Tank): void {
    if (t.down > 0) return;
    // zuallererst: eine Explosion kann den nächsten Tank mitreißen – diesen hier nicht noch einmal
    t.down = TANK_REFILL + rand(0, 6);
    t.hp = 0;
    t.flash = 0;
    this.tankBursts++;
    const A = this.arena;
    const { col, name } = TANKS[t.kind];
    const y = TANK_Y0 + 0.7;
    const kills = this.kills;
    const dp = Math.hypot(t.x - this.x, t.z - this.z);
    // Glas und Brühe
    this.parts.burst(t.x, y, t.z, 26, GLASS, 5, 0.6, 0.045, 3);
    this.parts.burst(t.x, y, t.z, 30, col, 4, 0.8, 0.06, 2.5);
    this.flashes.push({ x: t.x, y, z: t.z, radius: 8, col, t: 0, life: 0.4, ball: 0.7 });
    this.shake = Math.min(2.2, this.shake + 0.7 / (1 + dp * 0.25));
    this.sfx.tankBreak(t.kind, 1 / (1 + dp * 0.08));

    if (t.kind === 0) {
      // Kryo: Kältewelle – alles ringsum erstarrt, die Splitter ritzen
      for (const e of this.enemies) {
        if (!this.solidFoe(e)) continue;
        const d = Math.hypot(e.x - t.x, e.z - t.z);
        if (d > KRYO_R + e.def.radius || !A.los(t.x, t.z, e.x, e.z, A.shot)) continue;
        const cy = e.y + e.def.fly + e.def.h * 0.5;
        e.chill = Math.max(e.chill, KRYO_CHILL);
        this.damage(e, KRYO_DMG, 0, 0, e.x, cy, e.z, true, true);
        e.flash = Math.min(e.flash, 0.5);
        if (e.state !== S_DYING) this.parts.burst(e.x, cy, e.z, 6, FROST, 1.6, 0.5, 0.045, 0.5);
      }
      this.rings.push({ x: t.x, z: t.z, radius: KRYO_R, col: ICE, t: 0, life: 0.5, glow: 0.7 });
      this.parts.burst(t.x, y, t.z, 40, FROST, 6, 0.7, 0.05, 1);
    } else if (t.kind === 1) {
      // Tesla: Blitze fahren in die Nächsten – was überlebt, taumelt
      const near: [number, Enemy][] = [];
      for (const e of this.enemies) {
        if (!this.solidFoe(e)) continue;
        const d = Math.hypot(e.x - t.x, e.z - t.z);
        if (d <= TESLA_R + e.def.radius && A.los(t.x, t.z, e.x, e.z, A.shot)) near.push([d, e]);
      }
      near.sort((p, q) => p[0] - q[0]);
      for (const [, e] of near.slice(0, TESLA_N)) {
        if (e.state === S_DYING) continue;
        const cy = e.y + e.def.fly + e.def.h * 0.55;
        this.arcs.push({ pts: [t.x, y + 0.3, t.z, e.x, cy, e.z], t: 0, life: 0.24, col });
        this.damage(e, TESLA_DMG, 0, 0, e.x, cy, e.z, true, true);
        e.flash = Math.min(e.flash, 0.6);
        if (e.type !== 'lord' && e.state !== S_DYING) this.stun(e, TESLA_DAZE);
      }
      // ein paar Blitze schlagen ins Leere, damit es auch ohne Opfer knistert
      for (let i = near.length; i < 3; i++) {
        const a = Math.random() * 6.283,
          d = Math.min(rand(1.5, 3.2), A.ray(t.x, t.z, Math.cos(a), Math.sin(a), 3.2, A.shot) - 0.1);
        if (d > 0.4) this.arcs.push({ pts: [t.x, y + 0.3, t.z, t.x + Math.cos(a) * d, rand(0.1, 1.6), t.z + Math.sin(a) * d], t: 0, life: 0.2, col });
      }
      this.rings.push({ x: t.x, z: t.z, radius: TESLA_R * 0.6, col, t: 0, life: 0.3, glow: 0.8 });
    } else if (t.kind === 2) {
      // Plasma: ein Feuerball – was ihn überlebt, brennt
      for (const e of this.enemies) {
        if (!this.solidFoe(e)) continue;
        if (Math.hypot(e.x - t.x, e.z - t.z) <= PLASMA_R + e.def.radius && A.los(t.x, t.z, e.x, e.z, A.shot)) e.burn = Math.max(e.burn, BURN_TIME);
      }
      this.explode(t.x, 1, t.z, PLASMA_R, PLASMA_DMG, PLASMA_PUSH, col, 1);
    } else {
      // Sog: ein Schlund tut sich auf, wo der Tank stand
      this.openVortex(t.x, t.z, SOG_SIZE);
    }

    const fell = this.kills - kills;
    this.tankKills += fell;
    if (this.popupT < 0.5 || fell > 0) {
      this.popup = name + '!';
      this.popupCol = col;
      this.popupT = 1.2;
    }
    this.learn('tank');
  }

  /**
   * Schneidstrahl des Maschinenfürsten: Arme aus Licht fahren aus ihm heraus und drehen sich um
   * ihn – erst glimmen sie nur, dann brennen sie. Mauern halten sie auf; wer im Freien steht,
   * springt hindurch oder läuft mit. In Raserei sind es drei statt zwei.
   */
  private sweep(e: Enemy, rage: boolean): void {
    const arms = rage ? 3 : 2;
    this.cutter = {
      t: 0,
      warn: CUT_WARN,
      len: CUT_TIME + Math.min(1.5, 0.5 * (this.bossCount - 1)),
      // der Spieler steht zu Beginn genau zwischen zwei Armen
      a: Math.atan2(this.z - e.z, this.x - e.x) + Math.PI / arms,
      w: (Math.random() < 0.5 ? 1 : -1) * CUT_SPEED * (rage ? 1.2 : 1),
      arms,
      dmg: e.def.damage + 6,
      reach: new Array<number>(arms).fill(0),
    };
    this.flashes.push({ x: e.x, y: e.y + 1, z: e.z, radius: 7, col: PLASM, t: 0, life: 0.25, ball: 0 });
    this.sfx.beamWarn();
  }

  /** Zum Testen: der Maschinenfürst zündet sofort den Schneidstrahl – `hot`: er brennt schon. */
  castSweep(hot = false): void {
    const e = this.boss;
    if (!this.tech || !e || e.state === S_DYING || this.cutter) return;
    this.sweep(e, false);
    if (hot) this.cutter!.t = CUT_WARN + 0.4;
    // gleich vermessen, damit er auch im stehenden Bild zu sehen ist
    this.updateCutter(0);
  }

  private updateCutter(dt: number): void {
    const c = this.cutter!;
    const e = this.boss;
    // fällt der Fürst, erlischt der Strahl mit ihm
    if (!e || e.state === S_DYING) {
      this.cutter = null;
      return;
    }
    const A = this.arena;
    // erstarrt der Fürst, dreht sich auch sein Strahl langsamer
    const sdt = dt * this.slowOf(e);
    const cold = c.t < c.warn;
    c.t += sdt;
    const hot = c.t >= c.warn;
    if (c.t >= c.warn + c.len) {
      this.cutter = null;
      return;
    }
    if (hot && cold) {
      this.shake = Math.min(2.5, this.shake + 0.5);
      this.sfx.beam();
    }
    if (hot) c.a += c.w * sdt;
    const cy = e.y + e.def.fly + e.def.h * 0.42;
    const near = Math.hypot(e.x - this.x, e.z - this.z) < 34;
    for (let i = 0; i < c.arms; i++) {
      const a = c.a + (i / c.arms) * 6.283;
      const dx = Math.cos(a),
        dz = Math.sin(a);
      // jedes Bild neu vermessen: die nächste Mauer hält den Arm auf
      const reach = A.ray(e.x, e.z, dx, dz, CUT_REACH, A.shot);
      c.reach[i] = reach;
      if (!hot) continue;
      // Funken, wo er sich in die Wand frisst
      if (near && Math.random() < dt * 34) {
        this.parts.spawn(e.x + dx * (reach - 0.06), cy + rand(-0.1, 0.1), e.z + dz * (reach - 0.06), -dx * rand(0.5, 3) + rand(-1.5, 1.5), rand(0, 3), -dz * rand(0.5, 3) + rand(-1.5, 1.5), rand(0.15, 0.4), 0.04, PLASM, 9, 1);
      }
      // der Spieler: ein Treffer wie jeder andere – der Sprung trägt hindurch
      const px = this.x - e.x,
        pz = this.z - e.z;
      const along = px * dx + pz * dz;
      if (!this.dead && this.iframes <= 0 && along > CUT_FROM && along < reach + 0.1 && Math.abs(px * dz - pz * dx) < CUT_R + PLAYER_R * 0.35) {
        this.hurt(c.dmg, e.x, e.z, 'strahl');
        this.beamHits++;
        this.parts.burst(this.x, this.y + 0.7, this.z, 14, PLASM, 3.5, 0.4, 0.045, 2);
        this.sfx.laserBurn();
      }
      // die eigene Brut schont er nicht
      for (const o of this.enemies) {
        if (o.laserT > 0 || o.type === 'lord' || o.state === S_SPAWN || !this.solidFoe(o)) continue;
        const ox = o.x - e.x,
          oz = o.z - e.z;
        const al = ox * dx + oz * dz;
        if (al < CUT_FROM || al > reach + 0.1 || Math.abs(ox * dz - oz * dx) > CUT_R + o.def.radius * 0.5) continue;
        this.cutBrood(o, CUT_HIT, PLASM, true);
      }
      // ... und die Tanks, über die er streicht, bersten
      for (const t of this.tanks) {
        if (t.down > 0) continue;
        const tx = t.x - e.x,
          tz = t.z - e.z;
        const al = tx * dx + tz * dz;
        if (al < CUT_FROM || al > reach + TANK_R || Math.abs(tx * dz - tz * dx) > TANK_R) continue;
        this.burstTank(t);
      }
    }
  }

  /** Alarm: Nebel, Grundlicht und Arbeitslicht kippen ins Rot und pulsieren mit der Sirene. */
  private labTheme(t: Theme): Theme {
    const a = this.alarm;
    if (a < 0.004) return t;
    const k = a * (0.72 + 0.28 * Math.sin(this.time * 5.2));
    return { ...t, fog: mix3(t.fog, ALARM_FOG, 0.8 * k), ambient: mix3(t.ambient, ALARM_AMB, 0.78 * k), moonCol: mix3(t.moonCol, ALARM_AMB, 0.7 * k) };
  }

  /** Lichter des Labors: der Schneidstrahl, brennende Schranken in der Nähe, der Schimmer der Tanks. */
  private labLights(r: Renderer, cam: Camera, time: number): void {
    const L = r.lights;
    const dk = this.dark;
    const c = this.cutter,
      e = this.boss;
    if (c && e && c.t >= c.warn) {
      const k = 0.75 * Math.min(1, (c.warn + c.len - c.t) * 4) * (0.9 + 0.1 * Math.sin(time * 47));
      for (let i = 0; i < c.arms; i++) {
        const a = c.a + (i / c.arms) * 6.283;
        // zwei Lichter je Arm: eines nah am Fürsten, eines weiter draußen
        for (const f of [3, 9]) {
          const d = Math.min(f, c.reach[i] - 0.4);
          if (d > 1) L.add(e.x + Math.cos(a) * d, e.y + 1, e.z + Math.sin(a) * d, 5.5, PLASM[0] * k, PLASM[1] * k, PLASM[2] * k);
        }
      }
    }
    // brennende Schranken tauchen ihren Gang in Rot
    for (const l of this.lasers) {
      if (l.k < 0.05) continue;
      const d = Math.hypot(l.x - cam.x, l.z - cam.z);
      if (d > 17) continue;
      const k = 0.8 * l.k * clamp((17 - d) / 4, 0, 1);
      L.add(l.x, 1, l.z, 4.6, LASER_COL[0] * k, LASER_COL[1] * k, LASER_COL[2] * k);
    }
    // die Tanks schimmern in der Farbe dessen, was in ihnen steckt
    for (const t of this.tanks) {
      if (t.down > 0) continue;
      const d = Math.hypot(t.x - cam.x, t.z - cam.z);
      if (d > 15) continue;
      const col = TANKS[t.kind].col;
      const k = (0.5 + 0.08 * Math.sin(time * 2.6 + t.seed) + 0.6 * t.flash) * (1 - 0.5 * dk) * clamp((15 - d) / 4, 0, 1);
      L.add(t.x, TANK_Y0 + 0.75, t.z, 4.2, col[0] * k, col[1] * k, col[2] * k);
    }
  }

  /** Was das Labor ausmacht: die Versuchstanks, die Strahlen der Laserschranken, der Schneidstrahl. */
  private drawLab(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const L = r.lights;
    // ---- Versuchstanks: ein Glaszylinder auf seinem Sockel; geborsten bleibt ein Stumpf mit Scherben
    for (const t of this.tanks) {
      const dx = t.x - cam.x,
        dz = t.z - cam.z;
      const d2 = dx * dx + dz * dz;
      if (d2 > 52 * 52) continue;
      L.sample(t.x, TANK_Y0 + 0.7, t.z, tmpL, 0.3);
      const { col, sprite } = TANKS[t.kind];
      if (t.down > 0) {
        const rect = r.rects.labscherben;
        r.world.billboard(rect, rx, rz, t.x, TANK_Y0, t.z, 0.75, (0.75 * rect.h) / rect.w, tmpL);
        // kurz bevor er wieder voll ist, steigt die Brühe schon: ein Schimmer über dem Stumpf
        if (t.down < 1.5 && d2 < 30 * 30) r.add.disc(rx, rz, t.x, TANK_Y0 + 0.5, t.z, 0.5, col[0], col[1], col[2], 0.3 * (1 - t.down / 1.5));
        continue;
      }
      const rect = r.rects[sprite + (Math.floor(time * 2.6 + t.seed) & 1)];
      r.world.billboard(rect, rx, rz, t.x, TANK_Y0, t.z, 0.75, (0.75 * rect.h) / rect.w, tmpL, WHITE, 1, t.flash * 0.55);
      if (d2 < 30 * 30) r.add.disc(rx, rz, t.x, TANK_Y0 + 0.72, t.z, 0.95, col[0], col[1], col[2], 0.1 + 0.03 * Math.sin(time * 2.6 + t.seed) + 0.25 * t.flash);
    }

    // ---- Laserschranken: vier Strahlen von Linse zu Linse. Die Warnung flackert als dünner Faden.
    const C = LASER_COL;
    for (const l of this.lasers) {
      if (l.state === 0 && l.k < 0.02) continue;
      if (Math.hypot(l.x - cam.x, l.z - cam.z) > 48) continue;
      if (l.state === 1) {
        // im Alarm flackern sie hastiger
        const fl = Math.sin(time * (this.lockPhase === 1 ? 52 : 34) + l.x * 3 + l.z) > 0 ? 0.7 : 0.2;
        for (const y of LASER_Y) {
          r.add.beam(l.ax, y, l.az, l.bx, y, l.bz, cam.x, cam.y, cam.z, 0.016, C[0], C[1], C[2], fl);
          // die Linsen glimmen schon
          r.add.disc(rx, rz, l.ax, y, l.az, 0.09, C[0], C[1], C[2], fl);
          r.add.disc(rx, rz, l.bx, y, l.bz, 0.09, C[0], C[1], C[2], fl);
        }
        r.add.beam(l.ax, 0.025, l.az, l.bx, 0.025, l.bz, l.x, 60, l.z, 0.3, C[0], C[1], C[2], 0.17 * fl);
      }
      if (l.k < 0.02) continue;
      const k = l.k * (0.9 + 0.1 * Math.sin(time * 53 + l.x * 2 + l.z));
      for (const y of LASER_Y) {
        r.add.beam(l.ax, y, l.az, l.bx, y, l.bz, cam.x, cam.y, cam.z, 0.075, C[0], C[1], C[2], 0.42 * k);
        r.add.beam(l.ax, y, l.az, l.bx, y, l.bz, cam.x, cam.y, cam.z, 0.022, 1, 0.82, 0.74, 0.95 * k);
        // die Linsen glühen
        r.add.disc(rx, rz, l.ax, y, l.az, 0.13, C[0], C[1], C[2], 0.8 * k);
        r.add.disc(rx, rz, l.bx, y, l.bz, 0.13, C[0], C[1], C[2], 0.8 * k);
      }
      // Widerschein auf dem Boden
      r.add.beam(l.ax, 0.025, l.az, l.bx, 0.025, l.bz, l.x, 60, l.z, 0.5, C[0], C[1], C[2], 0.16 * k);
    }

    // ---- Schneidstrahl: erst dünne Fäden und ein Streifen am Boden, dann gleißende Balken
    const c = this.cutter,
      e = this.boss;
    if (!c || !e) return;
    const P = PLASM;
    const y = e.y + e.def.fly + e.def.h * 0.42;
    const hot = c.t >= c.warn;
    for (let i = 0; i < c.arms; i++) {
      const a = c.a + (i / c.arms) * 6.283;
      const dx = Math.cos(a),
        dz = Math.sin(a);
      const reach = Math.max(CUT_FROM, c.reach[i]);
      const x0 = e.x + dx * CUT_FROM * 0.5,
        z0 = e.z + dz * CUT_FROM * 0.5;
      const x1 = e.x + dx * reach,
        z1 = e.z + dz * reach;
      const mx = (x0 + x1) * 0.5,
        mz = (z0 + z1) * 0.5;
      if (!hot) {
        const w = c.t / c.warn;
        const fl = (0.2 + 0.6 * w) * (Math.sin(time * 44 + i * 2.1) > 0 ? 1 : 0.45);
        r.add.beam(x0, y, z0, x1, y, z1, cam.x, cam.y, cam.z, 0.02, P[0], P[1], P[2], fl);
        r.add.beam(x0, 0.03, z0, x1, 0.03, z1, mx, 60, mz, 0.34, P[0], P[1], P[2], 0.08 + 0.2 * w);
      } else {
        const fade = Math.min(1, (c.warn + c.len - c.t) * 4, (c.t - c.warn) * 9);
        const fl = 0.86 + 0.14 * Math.sin(time * 61 + i * 2.1);
        r.add.beam(x0, y, z0, x1, y, z1, cam.x, cam.y, cam.z, 0.3, P[0], P[1], P[2], 0.22 * fade * fl);
        r.add.beam(x0, y, z0, x1, y, z1, cam.x, cam.y, cam.z, 0.13, P[0], P[1], P[2], 0.7 * fade * fl);
        r.add.beam(x0, y, z0, x1, y, z1, cam.x, cam.y, cam.z, 0.045, 1, 1, 1, fade);
        r.add.beam(x0, 0.03, z0, x1, 0.03, z1, mx, 60, mz, 0.55, P[0], P[1], P[2], 0.2 * fade);
        // wo er auftrifft, gleißt es
        r.add.disc(rx, rz, x1 - dx * 0.1, y, z1 - dz * 0.1, 0.55 + 0.1 * fl, P[0], P[1], P[2], 0.75 * fade);
        r.add.disc(rx, rz, x1 - dx * 0.1, y, z1 - dz * 0.1, 0.22, 1, 1, 1, 0.9 * fade);
      }
    }
    // der Kern, aus dem er kommt
    const kk = hot ? 1 : c.t / c.warn;
    r.add.disc(rx, rz, e.x, y, e.z, 0.5 + 0.3 * kk, P[0], P[1], P[2], 0.5 * kk);
  }

  // ================================================================ Kulisse

  /** Stellt auf, was in der Arena lebt: Pinguine, die Gestalt unter dem Eis, das Auge. */
  private initScene(): void {
    const A = this.arena;
    const def = A.def;
    this.chimeCool = new Float32Array(A.lights.length);
    this.eyeProp = A.props.find((p) => p.role === 'eye') ?? null;
    for (const c of def.critters ?? []) {
      for (let i = 0; i < c.count; i++) {
        // im Kreis um ihren Platz verteilt; wo kein Platz ist, rücken sie zusammen
        const a = (i / c.count) * 6.283 + c.x;
        let x = c.x + Math.cos(a) * c.roam * 0.4,
          z = c.z + Math.sin(a) * c.roam * 0.4;
        if (A.isSolid(x, z)) {
          x = c.x;
          z = c.z;
        }
        this.critters.push({ x, y: A.groundAt(x, z), z, hx: c.x, hz: c.z, roam: c.roam, a: a + 2, state: C_IDLE, t: 1 + i * 1.3, tx: x, tz: z, anim: 0, slide: false, call: 0, cool: 2 + i });
      }
    }
    // die Runde der Gestalt: eine geschlossene, weiche Kurve durch die Wegpunkte, in gleich langen Schritten
    const path = def.deep?.path ?? [];
    const n = path.length;
    if (n >= 3) {
      const raw: number[] = [];
      for (let i = 0; i < n; i++) {
        const p0 = path[(i + n - 1) % n],
          p1 = path[i],
          p2 = path[(i + 1) % n],
          p3 = path[(i + 2) % n];
        for (let q = 0; q < 24; q++) {
          const t = q / 24;
          for (let k = 0; k < 2; k++) raw.push(0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t));
        }
      }
      const m = raw.length / 2;
      let x = raw[0],
        z = raw[1],
        left = 0;
      for (let i = 1; i <= m; i++) {
        const bx = raw[(i % m) * 2],
          bz = raw[(i % m) * 2 + 1];
        let d = Math.hypot(bx - x, bz - z);
        while (d >= 0.25 - left) {
          const f = (0.25 - left) / d;
          x += (bx - x) * f;
          z += (bz - z) * f;
          this.deepPath.push(x, z);
          d = Math.hypot(bx - x, bz - z);
          left = 0;
        }
        left += d;
        x = bx;
        z = bz;
      }
    }
  }

  /** Ort auf der Runde der Gestalt, s Zellen hinter dem Start (in tmpL: x, z) */
  private deepAt(s: number, out: [number, number, number]): void {
    const P = this.deepPath;
    const m = P.length / 2;
    const f = (((s / 0.25) % m) + m) % m;
    const i = Math.floor(f),
      j = (i + 1) % m,
      k = f - i;
    out[0] = lerp(P[i * 2], P[j * 2], k);
    out[1] = lerp(P[i * 2 + 1], P[j * 2 + 1], k);
  }

  private updateScene(dt: number): void {
    const A = this.arena;
    // Eiskristalle klingen, wenn man sie streift – jeder in seinem Ton
    A.lights.forEach((l, i) => {
      if (l.sprite === 'shard') {
        if (this.chimeCool[i] > 0) this.chimeCool[i] -= dt;
        else if (!this.dead && (l.sx - this.x) ** 2 + (l.sz - this.z) ** 2 < 1.15 && Math.abs(l.sy - this.y) < 1.5) {
          this.chimeCool[i] = 2.5;
          this.sfx.chime(i);
          this.parts.burst(l.sx, l.sy + 0.5, l.sz, 7, RIME, 1.3, 0.6, 0.035, 1, 1);
        }
      } else if (l.mode === 'broken' && Math.random() < dt * 0.45) {
        // Wackelkontakt: ab und zu sprüht die Lampe Funken
        const d = Math.hypot(l.sx - this.x, l.sz - this.z);
        if (d < 22) {
          for (let k = 0; k < 6; k++) this.parts.spawn(l.x, l.y, l.z, rand(-1.2, 1.2), rand(-0.5, 1.6), rand(-1.2, 1.2), rand(0.3, 0.7), 0.03, LAMP_SPARK, 9, 1);
          this.sfx.spark(clamp(1 - d / 16, 0, 1));
        }
      }
    });
    // die Funkbude: Rauschen und Morsezeichen, wenn man in der Nähe ist
    this.radioT -= dt;
    if (this.radioT <= 0) {
      this.radioT = rand(7, 15);
      for (const p of A.props) {
        if (p.sound === 'radio') this.sfx.radio(clamp(1.1 - Math.hypot(p.x - this.x, p.z - this.z) / 11, 0, 1));
      }
    }
    // das Auge im Eis: blinzelt, wenn man näher kommt – und sieht einen an; unter dem Blutmond ist es weit offen
    const eye = this.eyeProp;
    if (eye) {
      const d = Math.hypot(eye.x - this.x, eye.z - this.z);
      const want = this.moon > 0.5 || d < EYE_OPEN ? 2 : d < EYE_WAKE ? 1 : 0;
      this.eyeK = damp(this.eyeK, want, want > this.eyeK ? 2.2 : 0.9, dt);
      if (!this.eyeSeen && this.eyeK > 1.5 && d < EYE_WAKE && !this.dead) {
        this.eyeSeen = true;
        this.sfx.eyeOpen();
        this.popup = 'ES SIEHT DICH AN';
        this.popupCol = RIME;
        this.popupT = 1.8;
      }
    }
    if (this.critters.length) this.updateCritters(dt);
    // unter dem Eis des Sees zieht etwas seine Runden: kommt es nah, ächzt das Eis – direkt darüber stiebt der Reif
    if (this.deepPath.length) {
      this.deepS += (A.def.deep?.speed ?? 1.5) * dt;
      this.deepCool -= dt;
      this.deepAt(this.deepS, tmpL);
      const d = Math.hypot(tmpL[0] - this.x, tmpL[1] - this.z);
      if (this.deepCool <= 0 && d < 10 && !this.dead) {
        this.deepCool = rand(15, 24);
        this.sfx.iceGroan(clamp(1.25 - d / 10, 0.3, 1));
        if (d < 4.5) this.shake = Math.min(1.2, this.shake + 0.25);
      }
      if (d < 2.4 && A.onIce(this.x, this.z) && Math.random() < dt * 14) {
        const a = Math.random() * 6.283;
        this.parts.spawn(this.x + Math.cos(a) * 0.5, this.y + 0.03, this.z + Math.sin(a) * 0.5, rand(-0.3, 0.3), rand(0.3, 0.9), rand(-0.3, 0.3), rand(0.3, 0.6), 0.035, RIME, 2.5, 0.6);
      }
    }
    // Fußspuren: unter freiem Himmel liegt Schnee, darin bleibt jeder Schritt eine Weile stehen
    for (const f of this.steps) f.t += dt;
    if (this.steps.length && this.steps[0].t > STEP_LIFE) this.steps.shift();
    if (A.hasSnow) {
      const sx = this.x - this.stepX,
        sz = this.z - this.stepZ;
      const d = Math.hypot(sx, sz);
      // im Sprung, im Fall und nach einem Satz durch die Luft bleibt keine Spur
      if (d > 1.6 || this.dead || this.vy !== 0 || this.dashT > 0) {
        this.stepX = this.x;
        this.stepZ = this.z;
      } else if (d >= STEP_LEN) {
        this.stepX = this.x;
        this.stepZ = this.z;
        this.stepSide = -this.stepSide;
        const a = Math.atan2(sz, sx);
        const x = this.x - Math.sin(a) * 0.11 * this.stepSide,
          z = this.z + Math.cos(a) * 0.11 * this.stepSide;
        if (A.openSky(x, z) && !A.onIce(x, z)) {
          const y = A.levelAt(x, z, 0.16);
          if (!Number.isNaN(y)) {
            if (this.steps.length >= STEP_MAX) this.steps.shift();
            this.steps.push({ x, y, z, rot: a + Math.PI / 2, t: 0 });
          }
        }
      }
    }
  }

  /** Pinguine: stehen herum, watscheln ein paar Schritte, rufen – und nehmen Reißaus, wenn ihnen jemand zu nahe kommt. */
  private updateCritters(dt: number): void {
    const A = this.arena;
    for (const c of this.critters) {
      const dx = c.x - this.x,
        dz = c.z - this.z;
      const d = Math.hypot(dx, dz);
      // weit weg steht für sie die Zeit still
      if (d > 42) continue;
      c.cool = Math.max(0, c.cool - dt);
      c.call = Math.max(0, c.call - dt);
      // wer kommt da? der Spieler – oder die Brut
      let fx = 0,
        fz = 0,
        scare = false;
      if (!this.dead && d < CRITTER_SCARE) {
        fx = dx / (d || 1);
        fz = dz / (d || 1);
        scare = true;
      } else {
        for (const e of this.enemies) {
          const ex = c.x - e.x,
            ez = c.z - e.z;
          const ed = ex * ex + ez * ez;
          if (ed > 3) continue;
          const q = Math.sqrt(ed) || 1;
          fx = ex / q;
          fz = ez / q;
          scare = true;
          break;
        }
      }
      if (scare && c.state !== C_FLEE) {
        c.state = C_FLEE;
        c.t = rand(1.4, 2.2);
        if (c.cool <= 0) {
          c.cool = rand(3, 5);
          this.sfx.squawk(clamp(1.2 - d / 14, 0, 1));
        }
      }
      if (c.state === C_FLEE) {
        if (scare) {
          // weg von der Gefahr – aber wer sich zu weit vom Trupp entfernt hat, biegt dorthin ab
          const hx = c.hx - c.x,
            hz = c.hz - c.z;
          const hd = Math.hypot(hx, hz) || 1;
          const pull = hd > c.roam * 1.7 ? 0.9 : 0;
          c.a = Math.atan2(fz + (hz / hd) * pull, fx + (hx / hd) * pull);
          c.t = Math.max(c.t, 0.6);
        }
        // auf blankem Eis wirft er sich auf den Bauch und rutscht
        c.slide = A.onIce(c.x, c.z);
        const sp = (c.slide ? CRITTER_SLIDE : CRITTER_RUN) * dt;
        if (A.moveStep(c, Math.cos(c.a) * sp, Math.sin(c.a) * sp, 0.2)) c.a += rand(1.2, 2.2) * (Math.random() < 0.5 ? -1 : 1);
        c.anim += dt * 10;
        if (c.slide && Math.random() < dt * 16) this.parts.spawn(c.x, c.y + 0.04, c.z, rand(-0.4, 0.4), rand(0.2, 0.7), rand(-0.4, 0.4), rand(0.2, 0.4), 0.03, WHITE, 3, 0.4);
        c.t -= dt;
        if (c.t <= 0) {
          c.state = C_IDLE;
          c.t = rand(0.8, 1.8);
          c.slide = false;
        }
      } else if (c.state === C_WALK) {
        const tx = c.tx - c.x,
          tz = c.tz - c.z;
        const td = Math.hypot(tx, tz);
        c.t -= dt;
        if (td < 0.15 || c.t <= 0) {
          c.state = C_IDLE;
          c.t = rand(1.5, 5);
        } else {
          c.a = Math.atan2(tz, tx);
          if (A.moveStep(c, (tx / td) * CRITTER_WALK * dt, (tz / td) * CRITTER_WALK * dt, 0.2)) c.t = 0;
          c.anim += dt * 5;
        }
      } else {
        c.t -= dt;
        if (c.t <= 0) {
          // weiter: ein paar Schritte, immer in der Nähe des Trupps
          const a = Math.random() * 6.283,
            r = Math.sqrt(Math.random()) * c.roam;
          const tx = c.hx + Math.cos(a) * r,
            tz = c.hz + Math.sin(a) * r;
          if (!A.isSolid(tx, tz) && A.reachable(tx, tz) && Math.abs(A.groundAt(tx, tz) - c.y) < 0.6) {
            c.tx = tx;
            c.tz = tz;
            c.state = C_WALK;
            c.t = 7;
          } else c.t = 0.5;
          // ... oder er reckt den Hals und ruft
          if (Math.random() < 0.16 && c.cool <= 0 && d < 18) {
            c.state = C_IDLE;
            c.t = 1.2;
            c.call = 0.7;
            c.cool = rand(6, 11);
            this.sfx.squawk(clamp(0.85 - d / 22, 0, 0.6));
          }
        }
      }
      c.y = A.groundAt(c.x, c.z);
    }
  }

  /** Lichter der Kulisse: das Leuchtfeuer streicht über das Gelände, das Auge glimmt, unter dem Eis schimmert es. */
  private sceneLights(r: Renderer, cam: Camera, time: number): void {
    const A = this.arena;
    const L = r.lights;
    const dk = this.dark;
    const b = A.def.beacon;
    if (b && Math.hypot(b.x - cam.x, b.z - cam.z) < b.reach + 16) {
      const a = time * b.speed * 6.283;
      const k = 0.55 * (1 - 0.5 * dk);
      for (const s of [1, -1]) L.add(b.x + Math.cos(a) * 9 * s, b.y - 5.5, b.z + Math.sin(a) * 9 * s, 10, b.col[0] * k, b.col[1] * k, b.col[2] * k);
    }
    const eye = this.eyeProp;
    if (eye && this.eyeK > 0.3 && Math.hypot(eye.x - cam.x, eye.z - cam.z) < 26) {
      const c = this.moon > 0.5 ? EYE_BLOOD : EYE_COL;
      const k = 0.4 * this.eyeK * (0.85 + 0.15 * Math.sin(time * 2.3));
      L.add(eye.x, eye.y + 1.2, eye.z + 0.9, 6.5, c[0] * k, c[1] * k, c[2] * k);
    }
    if (this.deepPath.length) {
      this.deepAt(this.deepS - DEEP_GAP * 2, tmpL);
      if (Math.hypot(tmpL[0] - cam.x, tmpL[1] - cam.z) < 24) L.add(tmpL[0], 0.3, tmpL[1], 4.2, 0.06, 0.42, 0.46);
    }
  }

  /**
   * Die Kulisse: Requisiten (Wimpel, Schilder, Eiszapfen ...), Lichterketten, das Leuchtfeuer, Pinguine,
   * die Gestalt unter dem Eis und die Fußspuren des Spielers.
   */
  private drawScene(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const A = this.arena;
    const L = r.lights;
    const dk = this.dark;
    const gust = A.hasSnow || A.hasEmbers ? this.gust : 0.3;
    const wx = Math.cos(this.windA),
      wz = Math.sin(this.windA);
    for (const p of A.props) {
      const dx = p.x - cam.x,
        dz = p.z - cam.z;
      const d2 = dx * dx + dz * dz;
      if (!p.far && d2 > PROP_FAR * PROP_FAR) continue;
      const near = d2 < STRING_FAR * STRING_FAR ? clamp((STRING_FAR - Math.sqrt(d2)) / 6, 0, 1) : 0;
      if (p.role === 'shaft') {
        // Lichtschacht: das Polarlicht fällt durch das Loch in der Decke
        // (in der Hölle: eine Säule aus Feuerschein, die über dem Altar in die schwarze Sonne steigt)
        const base = p.tint ?? SHAFT;
        const c = this.moon > 0.004 ? mix3(base, EYE_BLOOD, this.moon) : base;
        const k = (0.8 + 0.2 * Math.sin(time * 0.7)) * (1 - 0.5 * dk) * (p.glow ?? 1);
        const hh = p.h ?? 4;
        r.add.beam(p.x, p.y, p.z, p.x, p.y + hh, p.z, cam.x, cam.y, cam.z, p.w, c[0], c[1], c[2], 0.05 * k);
        if (p.tint) {
          // die Säule der Hölle steht gerade: zur Mitte hin heller
          r.add.beam(p.x, p.y, p.z, p.x, p.y + hh, p.z, cam.x, cam.y, cam.z, p.w * 0.56, c[0], c[1], c[2], 0.045 * k);
          r.add.beam(p.x, p.y, p.z, p.x, p.y + hh, p.z, cam.x, cam.y, cam.z, p.w * 0.24, c[0], c[1], c[2], 0.06 * k);
        } else r.add.beam(p.x + 0.3, p.y, p.z - 0.2, p.x + 0.3, p.y + hh, p.z - 0.2, cam.x, cam.y, cam.z, p.w * 0.55, c[0], c[1], c[2], 0.05 * k);
        r.add.floorDisc(p.x, p.y + 0.02, p.z, p.w * 1.15, c[0], c[1], c[2], 0.1 * k);
        continue;
      }
      if (p.emit === 'fume') {
        // Schwefeldampf: dunkle Schwaden über einem Schlund, in dem es glimmt
        if (near > 0) {
          const fy = A.surfaceAt(p.x, p.z);
          for (let i = 0; i < 5; i++) {
            const t = (time * 0.3 + i / 5 + p.x * 0.37) % 1;
            const fade = Math.min(1, t * 5) * (1 - t) * near;
            const dr = t * t * 2.4 * (0.4 + gust);
            r.shadows.disc(rx, rz, p.x + wx * dr + Math.sin(time * 1.1 + i * 2.1 + p.z) * 0.1, fy + 0.25 + t * 2.4, p.z + wz * dr, 0.22 + 0.6 * t, 0, 0, 0, 0.36 * fade);
          }
          r.add.floorDisc(p.x, fy + 0.03, p.z, 0.6, 1, 0.34, 0.06, 0.2 * near * (0.8 + 0.2 * Math.sin(time * 3.1 + p.x)));
        }
        continue;
      }
      if (p.emit && near > 0) {
        // Dampf und Frostnebel: weiche Schwaden, die aufsteigen und verwehen
        const steam = p.emit === 'steam';
        const c = steam ? STEAM : MIST;
        const n = steam ? 6 : 4;
        for (let i = 0; i < n; i++) {
          const t = (time * (steam ? 0.42 : 0.2) + i / n + p.x * 0.37) % 1;
          const fade = Math.min(1, t * 5) * (1 - t) * near * (1 - 0.6 * dk);
          const wob = Math.sin(time * 1.3 + i * 2.1 + p.z);
          if (steam) {
            const dr = t * t * 1.8 * (0.4 + gust);
            r.add.disc(rx, rz, p.x + wx * dr + wob * 0.08, p.y + t * 1.7, p.z + wz * dr, 0.12 + 0.42 * t, c[0], c[1], c[2], 0.2 * fade);
          } else r.add.disc(rx, rz, p.x + Math.cos(i * 2.4 + p.x) * 0.5 + wob * 0.15, p.y + 0.1 + t * 0.7, p.z + Math.sin(i * 2.4 + p.x) * 0.5, 0.35 + 0.35 * t, c[0], c[1], c[2], 0.09 * fade);
        }
      }
      if (!p.sprite) continue;
      let name = p.sprite;
      let glow = p.glow ?? 0;
      if (p.role === 'eye') {
        // das Auge im Eis: zu, halb offen, offen – unter dem Blutmond rot
        name += (this.eyeK < 0.5 ? 0 : this.eyeK < 1.5 ? 1 : 2) + (this.moon > 0.5 ? 'r' : '');
        glow *= 0.3 + 0.35 * this.eyeK + 0.06 * Math.sin(time * 2.3);
      } else if (p.frames) {
        const rate = (p.rate ?? 4) * (p.wind ? 0.45 + 1.5 * gust : 1);
        name += Math.floor(time * rate + (p.phase ?? 0)) % p.frames;
      }
      let rect = r.rects[name];
      if (!rect) continue;
      const hh = p.h ?? (p.w * rect.h) / rect.w;
      const y0 = p.hang ? p.y - hh : p.y;
      if (p.flat) {
        L.sample(p.x, p.y + 0.2, p.z, tmpL, 0.3);
        r.decals.floorQuad(rect, p.x, p.y, p.z, p.w, p.rot ?? 0, tmpL, p.tint ?? WHITE, 1, glow);
      } else if (p.face) {
        const [fx, fz] = p.face;
        // die Vorderseite zeigt nach (-fz, fx); wer dahinter steht, sieht die Rückseite – ungespiegelt, wenn es eine gibt
        const behind = dx * fz - dz * fx < 0;
        let s = 0.5 * p.w;
        if (behind && p.back) {
          rect = r.rects[p.back] ?? rect;
          s = -s;
        }
        const e = behind ? -0.4 : 0.4;
        L.sample(p.x - fz * e, y0 + hh * 0.5, p.z + fx * e, tmpL, 0.3);
        r.world.wallQuad(rect, p.x - fx * s, p.z - fz * s, p.x + fx * s, p.z + fz * s, y0, y0 + hh, 0, 0, rect.w, rect.h, tmpL, p.tint ?? WHITE, glow);
      } else {
        L.sample(p.x, y0 + hh * 0.5, p.z, tmpL, 0.3);
        r.world.billboard(rect, rx, rz, p.x, y0, p.z, p.w, hh, tmpL, p.tint ?? WHITE, 1, 0, glow);
      }
    }

    // ---- Warnlichter: ein Hof um die Lampe, der mit ihr an- und abschwillt
    for (const l of A.lights) {
      if (l.mode !== 'blink') continue;
      const d = Math.hypot(l.x - cam.x, l.z - cam.z);
      if (d > 60) continue;
      const s = 0.5 + 0.5 * Math.sin(time * 2.1 + l.phase);
      const k = s * s * s * (1 - 0.6 * dk);
      r.add.disc(rx, rz, l.x, l.y, l.z, 0.16 + 0.3 * k, l.col[0], l.col[1], l.col[2], 0.5 * k);
    }

    // ---- Lichterketten: sie hängen durch und schaukeln im Wind; jede Birne hat ihren Hof
    for (const s of A.strings) {
      const d = Math.hypot((s.ax + s.bx) * 0.5 - cam.x, (s.az + s.bz) * 0.5 - cam.z);
      if (d > STRING_FAR + 8) continue;
      const fade = clamp((STRING_FAR + 8 - d) / 6, 0, 1) * (1 - 0.85 * dk);
      const sway = 0.05 + 0.12 * gust;
      let px = s.ax,
        py = s.ay,
        pz = s.az;
      for (let i = 0; i <= s.bulbs; i++) {
        // die Birnen sitzen zwischen den Enden; das Kabel läuft von Birne zu Birne
        const t = i < s.bulbs ? (i + 0.5) / s.bulbs : 1;
        const hang = 4 * t * (1 - t);
        const sw = Math.sin(time * 1.1 + s.ax + t * 2.5) * sway * hang;
        const x = lerp(s.ax, s.bx, t) + wz * sw,
          y = lerp(s.ay, s.by, t) - s.sag * hang,
          z = lerp(s.az, s.bz, t) - wx * sw;
        r.shadows.beam(px, py, pz, x, y, z, cam.x, cam.y, cam.z, 0.012, 0, 0, 0, 0.5);
        px = x;
        py = y;
        pz = z;
        if (i === s.bulbs) break;
        const c = s.cols[i % s.cols.length];
        const k = (0.75 + 0.25 * Math.sin(time * 2.7 + i * 1.9 + s.bx)) * fade;
        r.add.disc(rx, rz, x, y - 0.06, z, 0.085, c[0], c[1], c[2], k);
        r.add.disc(rx, rz, x, y - 0.06, z, 0.36, c[0], c[1], c[2], 0.22 * k);
      }
    }

    // ---- das Leuchtfeuer: zwei Lichtkegel kreisen um das Lampenhaus
    const b = A.def.beacon;
    if (b && Math.hypot(b.x - cam.x, b.z - cam.z) < 76) {
      const a = time * b.speed * 6.283;
      const k = (1 - 0.4 * dk) * (1 + 0.5 * this.white);
      r.add.disc(rx, rz, b.x, b.y, b.z, 2.6, b.col[0], b.col[1], b.col[2], 0.3 * k);
      r.add.disc(rx, rz, b.x, b.y, b.z, 1.1, b.col[0], b.col[1], b.col[2], 0.55 * k);
      const N = 8;
      for (const s of [1, -1]) {
        const ux = Math.cos(a) * s,
          uz = Math.sin(a) * s;
        for (let i = 0; i < N; i++) {
          const t0 = i / N,
            t1 = (i + 1) / N;
          const d0 = 0.9 + (b.reach - 0.9) * t0,
            d1 = 0.9 + (b.reach - 0.9) * t1;
          r.add.beam(b.x + ux * d0, b.y - 2.6 * t0, b.z + uz * d0, b.x + ux * d1, b.y - 2.6 * t1, b.z + uz * d1, cam.x, cam.y, cam.z, 0.3 + 1.7 * (t0 + t1) * 0.5, b.col[0], b.col[1], b.col[2], 0.3 * (1 - t0) * (1 - 0.6 * t0) * k);
        }
      }
    }

    // ---- Pinguine
    for (const c of this.critters) {
      if ((c.x - cam.x) ** 2 + (c.z - cam.z) ** 2 > PROP_FAR * PROP_FAR) continue;
      let name = 'ping0',
        w = 0.5,
        hh = 0.66;
      if (c.state === C_FLEE && c.slide) {
        name = 'ping4';
        w = 0.75;
        hh = 0.375;
      } else if (c.state !== C_IDLE) name = 'ping' + (1 + (Math.floor(c.anim) & 1));
      else if (c.call > 0) name = 'ping3';
      L.sample(c.x, c.y + 0.3, c.z, tmpL, 0.3);
      r.world.billboard(r.rects[name], rx, rz, c.x, c.y, c.z, w, hh, tmpL, WHITE, 1, 0, 0, Math.cos(c.a) * rx + Math.sin(c.a) * rz < 0);
      r.shadows.floorDisc(c.x, c.y + 0.012, c.z, c.slide ? 0.3 : 0.2, 0, 0, 0, 0.35);
    }

    // ---- die Gestalt unter dem Eis: ein langer Schatten, der sich windet – an seinen Flanken schimmern Lichter
    if (this.deepPath.length) {
      this.deepAt(this.deepS, tmpL);
      if (Math.hypot(tmpL[0] - cam.x, tmpL[1] - cam.z) < 44) {
        for (let i = 0; i < DEEP_BODY.length; i++) {
          const s = this.deepS - i * DEEP_GAP;
          this.deepAt(s + 0.3, tmpL);
          const ax = tmpL[0],
            az = tmpL[1];
          this.deepAt(s, tmpL);
          // quer zur Bahn schlängelt sie sich
          const tx = ax - tmpL[0],
            tz = az - tmpL[1];
          const tl = Math.hypot(tx, tz) || 1;
          const wig = Math.sin(time * 1.5 - i * 0.75) * 0.32 * (i / DEEP_BODY.length);
          const x = tmpL[0] - (tz / tl) * wig,
            z = tmpL[1] + (tx / tl) * wig;
          if (!A.onIce(x, z)) continue;
          const fy = A.groundAt(x, z);
          r.shadows.floorDisc(x, fy + 0.007, z, DEEP_BODY[i], 0, 0, 0, 0.72);
          const glim = 0.6 + 0.4 * Math.sin(time * 2.6 - i * 0.9);
          if (i === 0) {
            // die Augen
            for (const e of [-1, 1]) {
              const ex = x - (tz / tl) * 0.22 * e + (tx / tl) * 0.15,
                ez = z + (tx / tl) * 0.22 * e + (tz / tl) * 0.15;
              r.add.floorDisc(ex, fy + 0.012, ez, 0.09, 0.6, 1, 0.9, 0.9);
              r.add.floorDisc(ex, fy + 0.012, ez, 0.3, 0.2, 0.9, 0.8, 0.2);
            }
          } else if (i % 2 === 0) {
            for (const e of [-1, 1]) {
              const ex = x - (tz / tl) * DEEP_BODY[i] * 0.6 * e,
                ez = z + (tx / tl) * DEEP_BODY[i] * 0.6 * e;
              r.add.floorDisc(ex, fy + 0.012, ez, 0.13, 0.2, 0.95, 0.85, 0.8 * glim);
              r.add.floorDisc(ex, fy + 0.012, ez, 0.34, 0.1, 0.7, 0.7, 0.14 * glim);
            }
          }
        }
      }
    }

    // ---- Fußspuren
    if (this.steps.length) {
      const rect = r.rects.tritt;
      for (const f of this.steps) {
        const a = Math.min(1, f.t * 6) * clamp((STEP_LIFE - f.t) / 6, 0, 1) * 0.55;
        L.sample(f.x, f.y + 0.1, f.z, tmpL);
        r.decals.floorQuad(rect, f.x, f.y + 0.011, f.z, 0.32, f.rot, tmpL, STEP_COL, a, 0);
      }
    }
  }

  /** Eiszapfen: um den Spieler herum – oder, als Nachsalve, in einer Reihe auf ihn zu. */
  private icefall(e: Enemy, second: boolean): void {
    const A = this.arena;
    const dmg = e.def.damage + 3;
    const drop = (x: number, z: number, r: number, at: number): void => {
      if (A.isSolid(x, z) || !A.reachable(x, z)) return;
      this.icicles.push({ x, z, y: A.groundAt(x, z), r, t: 0, at, dmg });
    };
    if (second) {
      const dx = this.x - e.x,
        dz = this.z - e.z;
      const l = Math.hypot(dx, dz) || 1;
      const n = Math.min(10, Math.ceil(l / 1.5) + 2);
      for (let i = 1; i <= n; i++) drop(e.x + (dx / l) * i * 1.5, e.z + (dz / l) * i * 1.5, 0.95, 0.6 + i * 0.1);
    } else {
      const n = Math.min(9, 5 + this.bossCount);
      for (let i = 0; i < n; i++) {
        // der erste dorthin, wo der Spieler gleich steht – auf dem Eis rutscht er dem Zapfen entgegen
        if (i === 0) drop(this.x + this.pvx * 0.5, this.z + this.pvz * 0.5, 1.1, 0.9);
        else {
          const a = e.aim + (i / (n - 1)) * 6.283,
            d = rand(1.7, 3.8);
          drop(this.x + Math.cos(a) * d, this.z + Math.sin(a) * d, 1.1, 0.9 + i * 0.12);
        }
      }
    }
    this.flashes.push({ x: e.x, y: e.y + 1, z: e.z, radius: 7, col: RIME, t: 0, life: 0.25, ball: 0 });
    this.sfx.sealCrack(0.9, 0.2);
  }

  private updateIcicles(dt: number): void {
    for (const o of this.icicles) {
      const before = o.t;
      o.t += dt;
      if (before >= o.at) continue;
      if (o.t < o.at) {
        // über dem Mal rieselt es schon
        if (Math.random() < dt * (5 + 16 * (o.t / o.at))) {
          const a = Math.random() * 6.283,
            d = Math.sqrt(Math.random()) * o.r;
          this.parts.spawn(o.x + Math.cos(a) * d, o.y + rand(1.6, 3), o.z + Math.sin(a) * d, 0, rand(-2.5, -1), 0, rand(0.3, 0.5), 0.035, WHITE, 3, 0.6);
        }
        continue;
      }
      // Einschlag: trifft, wer jetzt darunter steht – auch die eigene Brut, und die erstarrt
      const dp = Math.hypot(this.x - o.x, this.z - o.z);
      if (!this.dead && dp < o.r + PLAYER_R * 0.5 && Math.abs(this.y - o.y) < 1.2) {
        const hp = this.hp;
        this.hurt(o.dmg, o.x, o.z);
        if (this.hp < hp && !this.dead) this.frostbite();
      }
      for (const e of this.enemies) {
        if (e.state === S_DYING || e.type === 'lord') continue;
        if (Math.hypot(e.x - o.x, e.z - o.z) > o.r + e.def.radius) continue;
        e.chill = Math.max(e.chill, 2.5);
        this.damage(e, 5, 0, 0, e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, false, true);
      }
      for (let i = 0; i < 24; i++) {
        const a = Math.random() * 6.283,
          v = rand(1, 5);
        this.parts.spawn(o.x, o.y + 0.15, o.z, Math.cos(a) * v, rand(1, 5), Math.sin(a) * v, rand(0.35, 0.8), i % 4 === 0 ? 0.09 : 0.05, i % 3 === 0 ? WHITE : RIME, 9, 1);
      }
      this.flashes.push({ x: o.x, y: o.y + 0.5, z: o.z, radius: 5, col: RIME, t: 0, life: 0.25, ball: 0 });
      this.shake = Math.min(2.5, this.shake + 0.8 / (1 + dp * 0.4));
      this.sfx.icebreak(clamp(1.2 - dp / 14, 0.25, 1));
    }
    this.icicles = this.icicles.filter((o) => o.t < o.at + ICICLE_REST);
  }

  /** Schneetreiben: Nebel und Himmel verschwimmen im Weiß (unter dem Blutmond im Rot). */
  private snowTheme(t: Theme): Theme {
    const w = this.white;
    if (!this.arena.hasSnow || w < 0.004) return t;
    const veil = this.moon > 0.004 ? mix3(WHITE_VEIL, BLOOD_VEIL, this.moon * 0.85) : WHITE_VEIL;
    const s = t.sky;
    const dim = (c: RGB, by: number): RGB => [c[0] * (1 - by * w), c[1] * (1 - by * w), c[2] * (1 - by * w)];
    return {
      fog: mix3(t.fog, veil, 0.7 * w),
      fogDensity: t.fogDensity * (1 + 2.6 * w),
      ambient: mix3(t.ambient, veil, 0.22 * w),
      moonDir: t.moonDir,
      moonCol: dim(t.moonCol, 0.45),
      glow: t.glow,
      glow2: t.glow2,
      sky: {
        top: mix3(s.top, veil, 0.5 * w),
        horizon: mix3(s.horizon, veil, 0.62 * w),
        auroraA: dim(s.auroraA, 0.8),
        auroraB: dim(s.auroraB, 0.8),
        moon: mix3(s.moon, veil, 0.5 * w),
        moonDark: mix3(s.moonDark, veil, 0.5 * w),
        halo: mix3(s.halo, veil, 0.45 * w),
        ridge: mix3(s.ridge, veil, 0.6 * w),
        peaks: s.peaks,
        hell: s.hell,
      },
      storm: t.storm,
      mist: t.mist,
    };
  }

  /** Funkensturm: Nebel, Grundlicht und Himmel verglühen – der Krater steht in Flammen, die Vulkane brechen aus. */
  private cinderTheme(t: Theme): Theme {
    const c = this.cinder;
    if (!this.arena.hasEmbers || c < 0.004) return t;
    const s = t.sky;
    return {
      fog: mix3(t.fog, CINDER_VEIL, 0.62 * c),
      fogDensity: t.fogDensity * (1 + 1.1 * c),
      ambient: mix3(t.ambient, CINDER_AMB, 0.55 * c),
      moonDir: t.moonDir,
      moonCol: mix3(t.moonCol, CINDER_GLOW, 0.28 * c),
      glow: t.glow,
      glow2: t.glow2,
      // (hell über 1: so sehr wütet der Himmel – siehe SKY_FS)
      sky: { ...s, top: mix3(s.top, CINDER_TOP, 0.7 * c), horizon: mix3(s.horizon, CINDER_GLOW, 0.5 * c), hell: (s.hell ?? 1) + c },
      storm: t.storm ? { cover: Math.min(1, t.storm.cover + 0.32 * c), flash: t.storm.flash, dir: t.storm.dir } : undefined,
      mist: t.mist,
    };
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
    const t = this.mistTheme(this.labTheme(this.cinderTheme(this.snowTheme(this.stormTheme()))));
    const dk = this.dark;
    if (dk < 0.004) return t;
    // Finsternis: Himmel, Nebel und Grundlicht versinken; nur was selbst leuchtet, bleibt
    const dim = (c: RGB, by: number): RGB => [c[0] * (1 - by * dk), c[1] * (1 - by * dk), c[2] * (1 - by * dk)];
    const s = t.sky;
    return {
      fog: dim(t.fog, 0.8),
      fogDensity: t.fogDensity * (1 + 0.5 * dk),
      ambient: dim(t.ambient, 0.82),
      moonDir: t.moonDir,
      moonCol: dim(t.moonCol, 0.9),
      glow: t.glow,
      glow2: t.glow2,
      sky: {
        top: dim(s.top, 0.85),
        horizon: dim(s.horizon, 0.9),
        auroraA: dim(s.auroraA, 0.93),
        auroraB: dim(s.auroraB, 0.93),
        moon: dim(s.moon, 0.55),
        moonDark: dim(s.moonDark, 0.7),
        halo: dim(s.halo, 0.85),
        ridge: dim(s.ridge, 0.6),
        peaks: s.peaks,
        hell: s.hell,
      },
      storm: t.storm,
      mist: t.mist,
    };
  }

  /**
   * Unwetter: zieht die Front auf, wird es finsterer; zuckt ein Blitz, hellt er auf, was unter
   * freiem Himmel liegt – als kaltes Mondlicht, das der Shader nur dorthin lässt.
   */
  private stormTheme(): Theme {
    const t = this.moonTheme();
    if (!this.arena.hasStorm) return t;
    const f = this.skyFlash,
      m = this.frontMood;
    const d = 1 - 0.16 * m;
    const km = this.moon * 0.85,
      base = this.arena.def.theme.sky,
      bc = this.boltCol;
    return {
      fog: [t.fog[0] * d + bc[0] * f * 0.035, t.fog[1] * d + bc[1] * f * 0.035, t.fog[2] * d + bc[2] * f * 0.04],
      fogDensity: t.fogDensity * (1 + 0.25 * m),
      ambient: [t.ambient[0] * d + bc[0] * f * 0.07, t.ambient[1] * d + bc[1] * f * 0.07, t.ambient[2] * d + bc[2] * f * 0.07],
      moonDir: t.moonDir,
      moonCol: [t.moonCol[0] * d + bc[0] * f * 0.85, t.moonCol[1] * d + bc[1] * f * 0.85, t.moonCol[2] * d + bc[2] * f * 0.85],
      glow: t.glow,
      glow2: t.glow2,
      // unter dem Blutmond bleiben die Wolken Wolken: dunkelrot statt im grellen Rot des Nordlichts
      sky: km > 0.004 ? { ...t.sky, auroraA: mix3(base.auroraA, BLOOD_CLOUD, km), auroraB: mix3(base.auroraB, BLOOD_FLASH, km) } : t.sky,
      storm: { cover: 0.78 + 0.22 * m, flash: f, dir: this.skyFlashDir },
      mist: t.mist,
    };
  }

  private moonTheme(): Theme {
    const base = this.arena.def.theme;
    const k = this.moon * 0.85;
    if (k < 0.004) return base;
    const B = BLOOD_MOON,
      s = base.sky;
    return {
      fog: mix3(base.fog, B.fog, k),
      fogDensity: base.fogDensity,
      ambient: mix3(base.ambient, B.ambient, k),
      moonDir: base.moonDir,
      moonCol: mix3(base.moonCol, B.moonCol, k),
      glow: base.glow,
      glow2: base.glow2,
      sky: {
        top: mix3(s.top, B.top, k),
        horizon: mix3(s.horizon, B.horizon, k),
        auroraA: mix3(s.auroraA, B.auroraA, k),
        auroraB: mix3(s.auroraB, B.auroraB, k),
        moon: mix3(s.moon, B.moon, k),
        moonDark: mix3(s.moonDark, B.moonDark, k),
        halo: mix3(s.halo, B.halo, k),
        ridge: mix3(s.ridge, B.ridge, k),
        peaks: s.peaks,
        hell: s.hell,
      },
      storm: base.storm,
      mist: base.mist,
    };
  }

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
    L.glowAt = A.hasGlow ? this.glowAt : null;
    L.glowCol = th.glow;
    L.glow2At = A.hasGlow2 ? this.glow2At : null;
    L.glow2Col = th.glow2 ?? BLACK;
    const rx = -Math.sin(cam.yaw),
      rz = Math.cos(cam.yaw);
    const heat = this.heat;

    // ---- Lichter (wichtigste zuerst, falls das Limit greift)
    if (A.hasDark) this.torchLight(r, cam, time);
    if (this.muzzle > 0) {
      const c = this.shotColor;
      const k = this.muzzle * 1.7;
      // das Licht sitzt an der Waffe, die gerade gefeuert hat
      const lx = this.x + Math.cos(this.yaw) * 0.7 - Math.sin(this.yaw) * this.muzzleLat,
        lz = this.z + Math.sin(this.yaw) * 0.7 + Math.cos(this.yaw) * this.muzzleLat;
      L.add(lx, this.eyeY + EYE, lz, 7 + heat * 2.5, c[0] * k, c[1] * k, c[2] * k);
    }
    for (const g of this.rings) {
      if (g.glow <= 0) continue;
      const k = (1 - g.t / g.life) * g.glow;
      L.add(g.x, A.groundAt(g.x, g.z) + 0.6, g.z, g.radius * 1.9, g.col[0] * k, g.col[1] * k, g.col[2] * k);
    }
    // schwache Laterne am Spieler, damit die Nähe lesbar bleibt – in der Finsternis das einzige stete Licht
    const dk = this.dark;
    const lamp = 1 + 2.2 * dk;
    L.add(cam.x, cam.y + 0.3, cam.z, 5 + 3 * dk, 0.22 * lamp, 0.2 * lamp, 0.3 * lamp);
    for (const f of this.flashes) {
      const k = (1 - f.t / f.life) * 2.2;
      L.add(f.x, f.y, f.z, f.radius, f.col[0] * k, f.col[1] * k, f.col[2] * k);
    }
    // der Fürst leuchtet aus sich heraus – beim Zaubern heller
    const lordE = this.boss;
    if (lordE && lordE.state !== S_DYING) {
      const k = (lordE.state === S_WINDUP ? 1.05 + 0.3 * Math.sin(time * 30) : 0.6) * (lordE.state === S_SPAWN ? Math.min(1, lordE.t / lordE.spawnT) : 1);
      if (this.ash) L.add(lordE.x, 1.3, lordE.z, 5.5, 0.95 * k, 0.45 * k, 0.12 * k);
      else if (this.hell) L.add(lordE.x, lordE.y + 1.5, lordE.z, 7, 1.0 * k, 0.34 * k, 0.08 * k);
      else if (this.tech) L.add(lordE.x, lordE.y + 1.5, lordE.z, 7, 0.32 * k, 1.0 * k, 0.5 * k);
      else L.add(lordE.x, lordE.y + 1.3, lordE.z, 5.5, 0.75 * k, 0.25 * k, 0.95 * k);
    }
    // Glutsäulen: das Mal glimmt, der Ausbruch leuchtet den Raum aus
    for (const o of this.omens) {
      const oy = A.hasHeights ? A.surfaceAt(o.x, o.z) : 0;
      if (o.t < o.at) {
        const k = 0.12 + 0.3 * (o.t / o.at);
        L.add(o.x, oy + 0.4, o.z, 2.2, k, 0.4 * k, 0.08 * k);
      } else {
        const k = (1 - (o.t - o.at) / OMEN_BURN) * 0.7;
        L.add(o.x, oy + 1, o.z, 4.5, k, 0.45 * k, 0.1 * k);
      }
    }
    if (A.hasEmbers) this.cinderLights(r, cam, time);
    if (this.lasers.length || this.tanks.length) this.labLights(r, cam, time);
    // Unwetter: Male glimmen schwefelgelb; getroffene Ableiter glühen nach
    const markCol = this.markCol;
    for (const b of this.bolts) {
      if (b.t >= b.at) continue;
      const k = 0.08 + 0.22 * (b.t / b.at);
      L.add(b.x, b.y + 0.4, b.z, b.rod ? 4 : 2.6, markCol[0] * k, markCol[1] * k, markCol[2] * k);
    }
    for (const rod of A.rods) {
      if (rod.hot <= 0) continue;
      const k = rod.hot * 1.1;
      L.add(rod.x, rod.top - 0.5, rod.z, 9, VOLT[0] * k, VOLT[1] * k, VOLT[2] * k);
    }
    // die neue Brut: Galle leuchtet in der Luft und am Boden; Unke und Glöckner glühen auf, wenn sie ausholen
    for (const s of this.globs) L.add(s.x, s.y, s.z, 3.4, 0.12, 0.95, 0.7);
    for (const p of this.puddles) {
      const k = Math.min(1, p.t * 6, (p.life - p.t) / 1.2) * (0.55 + 0.08 * Math.sin(time * 9 + p.rot));
      L.add(p.x, p.y + 0.35, p.z, 2.4, 0.07 * k, 0.6 * k, 0.45 * k);
    }
    // Schlünde des Sog-Kerns glimmen violett
    for (const v of this.vortices) {
      const k = Math.min(1, v.t * 6, (v.life - v.t) * 5) * (0.8 + 0.2 * Math.sin(time * 23 + v.seed));
      L.add(v.x, v.y + 0.6, v.z, 4.6 * v.size, 0.55 * k, 0.32 * k, 0.95 * k);
    }
    for (const e of this.enemies) {
      if (e.type === 'toad' && e.state === S_WINDUP) {
        const k = Math.min(1, e.t / e.def.windup);
        L.add(e.x, e.y + 0.5, e.z, 3, 0.1 * k, 0.8 * k, 0.6 * k);
      } else if (e.type === 'ringer' && (e.state === S_WINDUP || e.state === S_RECOVER)) {
        const k = e.state === S_WINDUP ? Math.min(1, e.t / e.def.windup) * 0.8 : 1.3 * (1 - e.t / e.def.recover);
        L.add(e.x, e.y + 1, e.z, 4.5, k, 0.62 * k, 0.2 * k);
      } else if (e.type === 'thief' && e.state !== S_DYING) {
        const k = 0.5 + 0.15 * Math.sin(time * 12 + e.seed);
        L.add(e.x, e.y + 0.5, e.z, 2.6, k, 0.8 * k, 0.25 * k);
      } else if (e.type === 'basilisk' && e.state === S_WINDUP) {
        // das Grauen: der Blick des Basilisken glüht auf, das Klageweib leuchtet fahl, im Gebein glimmt es
        const k = Math.min(1, e.t / e.def.windup);
        L.add(e.x, e.y + 1, e.z, 3.5, 1.1 * k, 0.2 * k, 0.12 * k);
      } else if (e.type === 'banshee' && e.state !== S_DYING) {
        const k = e.state === S_WINDUP ? 0.35 + 0.6 * Math.min(1, e.t / e.def.windup) : 0.3;
        L.add(e.x, e.y + 0.9, e.z, 2.8, 0.5 * k, 0.62 * k, 0.95 * k);
      } else if (e.type === 'revenant' && e.state === S_DOWN && e.t > DOWN_TIME - DOWN_STIR) {
        const k = (e.t - (DOWN_TIME - DOWN_STIR)) / DOWN_STIR;
        L.add(e.x, e.y + 0.3, e.z, 2.4, 0.3 * k, 0.8 * k, 0.45 * k);
      } else if (e.type === 'pyro' && e.state === S_WINDUP) {
        // der Feuerball wächst über seinem Kopf
        const k = Math.min(1, e.t / e.def.windup);
        L.add(e.x, e.y + 1.1, e.z, 3.4, k, 0.5 * k, 0.1 * k);
      } else if (e.type === 'bat' && (e.state === S_WINDUP || e.state === S_LEAP)) {
        // die Blutschwinge schreit: ihr Rachen glüht auf – und bleibt im Sturz offen
        const k = (e.state === S_WINDUP ? Math.min(1, e.t / e.def.windup) : 1) * 0.55;
        L.add(e.x, e.y + e.def.fly - 0.5, e.z, 3.2, WINE[0] * k, WINE[1] * k, WINE[2] * k);
      }
    }
    // wartet ein Kern am Altar, nimmt der Kristall dessen Farbe an – sonst die eines wartenden Segens
    let altar: Pickup | null = null,
      boon: Pickup | null = null;
    for (const p of this.pickups) {
      if (!p.orbit) continue;
      if (p.kind === 'core') altar = p;
      else boon = p;
    }
    // in weitläufigen Arenen brennen ferne Lichter nicht mit: sie blenden mit dem Abstand aus
    const far = A.lights.length > 32;
    let reach = A.def.lightReach ?? 25;
    const budget = A.def.lightBudget ?? 0;
    if (budget > 0 && A.lights.length > budget) {
      // sehr viele Lichter: nur die nächsten brennen – die Reichweite schrumpft so weit, dass das Limit hält,
      // und weil sie das stetig tut, blendet dabei nichts schlagartig weg
      let rank = this.lightRank;
      if (rank.length !== A.lights.length) rank = this.lightRank = new Float32Array(A.lights.length);
      for (let i = 0; i < rank.length; i++) {
        const l = A.lights[i];
        rank[i] = Math.hypot(l.x - cam.x, l.z - cam.z) - l.radius;
      }
      rank.sort();
      reach = Math.min(reach, rank[budget]);
    }
    const alarm = this.alarm;
    for (const l of A.lights) {
      let k: number;
      let c = l.col;
      let near = 1;
      if (far) {
        near = clamp((reach + l.radius - Math.hypot(l.x - cam.x, l.z - cam.z)) / 6, 0, 1);
        if (near <= 0) continue;
      }
      if (l.sprite === 'crystal') {
        if (altar || boon) {
          k = 1.7 + 0.5 * Math.sin(time * 6);
          c = altar ? CORES[altar.core].col : SOUL;
        } else {
          // der Kristall pulsiert und glüht mit dem Rausch auf
          k = 1.15 + 0.2 * Math.sin(time * 1.7) + heat * 0.9;
          c = [lerp(l.col[0], 1.0, heat), lerp(l.col[1], 0.25, heat), lerp(l.col[2], 0.7, heat)];
        }
        k *= 1 - 0.45 * dk;
      } else if (l.mode === 'blink') {
        // Warnlicht: schwillt träge an und ab
        const s = 0.5 + 0.5 * Math.sin(time * 2.1 + l.phase);
        k = (0.1 + 0.9 * s * s * s) * (1 - 0.6 * dk);
      } else if (l.mode === 'broken') k = brokenK(time, l.phase) * (1 - 0.92 * dk);
      else if (l.mode === 'steady') {
        k = 1 - 0.92 * dk;
        if (alarm > 0.004) {
          // Alarm: das Arbeitslicht kippt ins Rot und pulsiert mit der Sirene
          c = mix3(l.col, ALARM_LAMP, 0.86 * alarm);
          k *= 1 - 0.5 * alarm * (0.5 - 0.5 * Math.sin(this.time * 5.2));
        }
      } else {
        // Fackeln und Laternen flackern – in der Finsternis sind sie so gut wie aus
        k = (0.88 + 0.12 * Math.sin(time * 11 + l.phase) * Math.sin(time * 7.3 + l.phase * 2.1)) * (1 - 0.92 * dk);
      }
      k *= near;
      L.add(l.x, l.y, l.z, l.radius, c[0] * k, c[1] * k, c[2] * k);
    }
    if (A.hasScene) this.sceneLights(r, cam, time);
    // Eissiegel: das Eis glimmt von innen – das Siegel, das gerade lädt, umso heller, je voller es ist;
    // reißt es, flackert es
    if (A.sealed) {
      const charge = this.sealNeed > 0 ? clamp(this.sealKills / this.sealNeed, 0, 1) : 0;
      for (const g of A.gates) {
        if (!g.closed) continue;
        const d = Math.hypot(g.x - cam.x, g.z - cam.z);
        if (d > reach + 6) continue;
        const due = g.seal === this.sealNow;
        let k = due ? 0.32 + 0.4 * charge + 0.08 * Math.sin(time * 3 + g.x) : 0.24;
        if (due && this.sealT > 0) k = 0.8 + 0.35 * Math.sin(time * (16 + 30 * g.pos));
        k *= (1 - 0.4 * dk) * clamp((reach + 6 - d) / 6, 0, 1);
        L.add(g.x, 1.3, g.z, due ? 6.5 : 4.6, RIME[0] * k, RIME[1] * k, RIME[2] * k);
      }
    }
    // Fallgitter: rotes Glimmen, wo der Weg versperrt ist; was gleich wechselt, flackert
    for (const g of A.sealed ? [] : A.gates) {
      const due = this.gateDue(g);
      if (!due && !this.gateDown(g)) continue;
      const c = due ? GATE_DUE : GATE_SHUT;
      const k = (due ? 0.35 + 0.35 * Math.sin(time * 22) : 0.62) * (1 - 0.4 * dk);
      L.add(g.x, 1.3, g.z, 4.4, c[0] * k, c[1] * k, c[2] * k);
    }
    // viele Flüche auf einmal: nur jeder dritte wirft Licht, sonst sind die Lichter schnell aufgebraucht
    let curses = 0;
    for (const s of this.shots) {
      if (s.kind === 0) L.add(s.x, s.y, s.z, 3.2, 0.5, 1.1, 0.2);
      else if (s.kind === WAIL) L.add(s.x, s.y, s.z, 3.4, 0.4, 0.55, 1);
      else if (s.kind === FIREBALL) L.add(s.x, s.y, s.z, 3.8, 1.1, 0.5, 0.1);
      else if (curses++ % 3 === 0) {
        if (s.kind === 2) L.add(s.x, s.y, s.z, 3.2, 0.9, 0.42, 0.1);
        else if (s.kind === 3) L.add(s.x, s.y, s.z, 3.2, 0.9, 0.78, 0.2);
        else if (s.kind === 4) L.add(s.x, s.y, s.z, 3.2, 0.3, 0.8, 0.95);
        else if (s.kind === 5) L.add(s.x, s.y, s.z, 3.2, 1.0, 0.36, 0.06);
        else if (s.kind === 6) L.add(s.x, s.y, s.z, 3.2, 0.3, 1.0, 0.5);
        else L.add(s.x, s.y, s.z, 3.2, 0.8, 0.22, 0.75);
      }
    }
    for (const p of this.pickups) {
      if (p.kind === 'heart') L.add(p.x, p.y + 0.22, p.z, 2.2, 0.9, 0.15, 0.3);
      else if (p.kind === 'over') L.add(p.x, p.y + 0.22, p.z, 3, 1.0, 0.8, 0.2);
      else if (p.kind === 'ward') L.add(p.x, p.y + 0.22, p.z, 3, 0.35, 0.6, 1.1);
      else if (p.kind === 'frost') L.add(p.x, p.y + 0.22, p.z, 3.2, 0.5, 0.85, 1.1);
      else if (p.kind === 'life') L.add(p.x, p.y + 0.3, p.z, 3.4, 1.1, 0.7, 0.25);
      else if (p.kind === 'boon') L.add(p.x, p.y + 0.25, p.z, 3.8, SOUL[0] * 1.2, SOUL[1] * 1.2, SOUL[2] * 1.2);
      else if (p.kind === 'arm') {
        const c = WEAPONS[p.arm ?? 'shotgun'].col;
        L.add(p.x, p.y + 0.3, p.z, 4.2, c[0] * 1.3, c[1] * 1.3, c[2] * 1.3);
      } else if (!p.orbit) {
        const c = CORES[p.core].col;
        L.add(p.x, p.y + 0.25, p.z, 3.6, c[0] * 1.3, c[1] * 1.3, c[2] * 1.3);
      }
    }
    // Sägeblätter und Geister: nur jedes zweite bzw. dritte wirft Licht, sonst sind die Lichter schnell aufgebraucht
    for (let i = 0; i < this.blades.length; i += 2) L.add(this.blades[i].x, this.blades[i].y, this.blades[i].z, 2.6, 0.9, 0.2, 0.22);
    for (let i = 0; i < this.wisps.length; i += 3) L.add(this.wisps[i].x, this.wisps[i].y, this.wisps[i].z, 2.8, 0.28, 0.8, 0.38);
    // Raketen leuchten alle, von den Plasmabolzen nur jeder dritte
    let bolts = 0;
    for (const m of this.missiles) {
      if (m.kind === M_ROCKET) L.add(m.x, m.y, m.z, 4.2, 1.2, 0.6, 0.2);
      else if (m.kind === M_PLASMA && bolts++ % 3 === 0) L.add(m.x, m.y, m.z, 3, 0.2, 0.9, 0.72);
    }

    // ---- Dekoration: Fackeln, Laternen, Kristall
    for (const l of A.lights) {
      if (l.sprite === 'crystal') {
        const rect = r.rects['crystal' + (Math.floor(time * 3) & 1)];
        r.world.billboard(rect, rx, rz, l.sx, l.sy + Math.sin(time * 1.4) * 0.07, l.sz, 0.5, 1.125, WHITE);
      } else if (l.sprite === 'lamp' || l.sprite === 'lantern') {
        // erloschene Lichter zerfallen ins Raster, bis nur noch ein Glimmen bleibt
        const rect = r.rects[l.sprite + (Math.floor(time * 4 + l.phase) & 1)];
        const on = l.mode === 'broken' ? 0.3 + 0.7 * brokenK(time, l.phase) : 1;
        r.world.billboard(rect, rx, rz, l.sx, l.sy, l.sz, 10 / 32, 14 / 32, WHITE, on < 1 ? [on, on, on] : WHITE, 1 - 0.8 * dk);
      } else if (l.sprite === 'shard') {
        // Eiskristalle leuchten von innen und pulsieren träge
        if (far && Math.hypot(l.sx - cam.x, l.sz - cam.z) > reach + 14) continue;
        const rect = r.rects['shard' + (Math.floor(time * 2.4 + l.phase) & 1)];
        const k = (0.8 + 0.12 * Math.sin(time * 1.9 + l.phase)) * (1 - 0.7 * dk);
        r.world.billboard(rect, rx, rz, l.sx, l.sy, l.sz, 20 / 32, 28 / 32, [k, k, k]);
      } else if (l.sprite === 'rod') {
        // Fangstange auf dem Blitzableiter: an ihrer Spitze zuckt das Elmsfeuer
        const rect = r.rects['rod' + (Math.floor(time * 7 + l.phase) & 1)];
        L.sample(l.sx, l.sy + 0.4, l.sz, tmpL, 0.3);
        r.world.billboard(rect, rx, rz, l.sx, l.sy, l.sz, 12 / 32, 30 / 32, tmpL, WHITE, 1);
      } else if (l.sprite === 'hfire') {
        // Höllenfeuer in den Feuerschalen: es leuchtet aus sich heraus und ist von weitem zu sehen;
        // im Funkensturm lodert es höher
        const rect = r.rects['hfire' + (Math.floor(time * 9 + l.phase) % 3)];
        const k = 1 - 0.75 * dk;
        const up = 1 + 0.4 * this.cinder + 0.06 * Math.sin(time * 7 + l.phase);
        r.world.billboard(rect, rx, rz, l.sx, l.sy, l.sz, 22 / 32, (30 / 32) * up, WHITE, k < 1 ? [k, k, k] : WHITE, 1, 0, 1);
        if (Math.hypot(l.sx - cam.x, l.sz - cam.z) < 40) r.add.disc(rx, rz, l.sx, l.sy + 0.45, l.sz, 0.85, 1, 0.36, 0.07, 0.15 * k);
      } else if (l.sprite === 'hseele') {
        // Seelenlaternen: fahles Licht, das leise atmet
        const rect = r.rects['hseele' + (Math.floor(time * 5 + l.phase) % 3)];
        const k = (0.86 + 0.14 * Math.sin(time * 2.3 + l.phase)) * (1 - 0.7 * dk);
        r.world.billboard(rect, rx, rz, l.sx, l.sy, l.sz, 12 / 32, 18 / 32, WHITE, [k, k, k], 1, 0, 1);
      } else if (l.sprite) {
        const rect = r.rects[l.sprite + (Math.floor(time * 9 + l.phase) % 3)];
        L.sample(l.sx, l.sy, l.sz, tmpL, 0.3);
        r.world.billboard(rect, rx, rz, l.sx, l.sy, l.sz, 12 / 32, 18 / 32, tmpL, WHITE, 1 - 0.8 * dk);
      }
    }

    if (A.hasScene) this.drawScene(r, cam, time, rx, rz);
    if (this.lasers.length || this.tanks.length) this.drawLab(r, cam, time, rx, rz);
    if (A.doors.length > 0) this.drawDoors(r, cam, time);
    if (A.hasMist) this.drawMist(r, cam, time, rx, rz);

    // ---- Eissiegel: ein Pfropf aus Eis füllt den Durchgang – von beiden Seiten eine Fläche, knapp
    // hinter der Laibung. Je weiter es reißt, desto heller glüht es aus den Sprüngen.
    if (A.sealed) {
      for (const g of A.gates) {
        if (!g.closed) continue;
        const due = g.seal === this.sealNow;
        const breaking = due && this.sealT > 0;
        const rect = r.rects['icegate' + (breaking ? (g.pos < 0.34 ? 0 : g.pos < 0.67 ? 1 : 2) : 0)];
        const top = g.height;
        const jit = breaking ? Math.sin(time * 61 + g.x * 3) * 0.012 * (0.4 + g.pos) : 0;
        const glow = breaking ? 0.25 + 0.5 * g.pos * (0.6 + 0.4 * Math.sin(time * 23)) : due ? 0.12 + 0.1 * Math.sin(time * 2.4 + g.z) : 0.05;
        for (const i of g.cells) {
          const cx = i % A.w,
            cz = (i / A.w) | 0;
          for (const side of [0.12, 0.88]) {
            if (g.axis === 0) {
              L.sample(cx + (side < 0.5 ? -0.2 : 1.2), 1, cz + 0.5, tmpL, 0.3);
              r.world.wallQuad(rect, cx + side + jit, cz, cx + side + jit, cz + 1, 0, top, 0, 0, 32, top * 32, tmpL, WHITE, glow);
            } else {
              L.sample(cx + 0.5, 1, cz + (side < 0.5 ? -0.2 : 1.2), tmpL, 0.3);
              r.world.wallQuad(rect, cx, cz + side + jit, cx + 1, cz + side + jit, 0, top, 0, 0, 32, top * 32, tmpL, WHITE, glow);
            }
          }
        }
      }
    } else if (A.gates.length > 0) {
      const rect = r.rects.gate,
        white = r.rects.white;
      for (const g of A.gates) {
        const due = this.gateDue(g);
        const top = g.height;
        // was gleich wechselt, rüttelt in seiner Führung
        const raise = clamp(g.pos * (top - GATE_REST) + (due ? 0.016 + Math.sin(time * 47 + g.x * 3) * 0.016 : 0), 0, top - GATE_REST);
        for (const i of g.cells) {
          const cx = i % A.w,
            cz = (i / A.w) | 0;
          L.sample(cx + 0.5, 0.9, cz + 0.5, tmpL, 0.14);
          // quer im Durchgang, in der Mitte der Zelle; der obere Teil steckt im Sturz
          if (g.axis === 0) r.world.wallQuad(rect, cx + 0.5, cz, cx + 0.5, cz + 1, raise, top, 0, raise * 32, 32, top * 32, tmpL);
          else r.world.wallQuad(rect, cx, cz + 0.5, cx + 1, cz + 0.5, raise, top, 0, raise * 32, 32, top * 32, tmpL);
        }
        // die Augenhöhlen des Schädels im Sturz glühen: rot = Weg versperrt, grün = frei
        let eye: RGB = this.gateDown(g) ? GATE_SHUT : GATE_FREE;
        if (due && Math.sin(time * 22) > 0) eye = GATE_DUE;
        for (const side of [-0.516, 0.516]) {
          for (const e of [-1, 1]) {
            const a = (e * 2) / 32,
              b = (e * 6) / 32;
            if (g.axis === 0) r.world.wallQuad(white, g.x + side, g.z + a, g.x + side, g.z + b, top + 7 / 32, top + 12 / 32, 1, 1, 3, 3, WHITE, eye, 1);
            else r.world.wallQuad(white, g.x + a, g.z + side, g.x + b, g.z + side, top + 7 / 32, top + 12 / 32, 1, 1, 3, 3, WHITE, eye, 1);
          }
        }
      }
    }

    // ---- Blutflecken
    for (const d of this.decals) {
      L.sample(d.x, d.y + 0.1, d.z, tmpL);
      const fade = d.t > 26 ? 1 - (d.t - 26) / 4 : Math.min(1, d.t * 8);
      r.decals.floorQuad(r.rects['splat' + d.spr], d.x, d.y + 0.012, d.z, d.size, d.rot, tmpL, d.col, fade, 0.3);
    }

    // ---- Pfützen der Unken: ein leuchtender Fleck mit hellem Rand – wo der endet, ist man sicher
    for (let i = 0; i < this.puddles.length; i++) {
      const p = this.puddles[i];
      const k = Math.min(1, (p.life - p.t) / 1.2);
      const fade = Math.min(1, p.t * 6) * k;
      const rad = p.r * (0.6 + 0.4 * k);
      const pulse = 0.85 + 0.15 * Math.sin(time * 7 + p.rot * 3);
      r.decals.floorQuad(r.rects['splat' + (i % 3)], p.x, p.y + 0.014, p.z, rad * 2.4, p.rot, WHITE, BILE, fade * 0.7, 1);
      r.add.floorDisc(p.x, p.y + 0.02, p.z, rad, 0.04, 0.5, 0.36, 0.2 * fade * pulse);
      r.add.ring(p.x, p.y + 0.022, p.z, rad, BILE[0], BILE[1], BILE[2], 0.3 * fade * pulse);
    }

    // ---- Monster
    for (const e of this.enemies) {
      const d = e.def;
      const lord = e.type === 'lord';
      let name = e.state === S_WINDUP ? d.attack : d.frames[Math.floor(e.anim * d.animRate) & 1];
      if ((e.type === 'spitter' || e.type === 'ringer' || lord) && e.state === S_RECOVER) name = d.attack;
      let alpha = 1,
        glow = 0,
        flash = e.flash;
      let tint: RGB = WHITE;
      // Höhe über dem Boden und Verzerrung: der Häscher im Satz, hüpfende Gallerte
      let lift = 0,
        sw = 1,
        sh = 1,
        flip = false;
      if (e.type === 'leaper') {
        if (e.state === S_LEAP) {
          name = 'leaperL';
          lift = Math.sin(clamp(1 - e.leapT / e.leapD, 0, 1) * Math.PI) * 0.34;
        } else if (e.state === S_RECOVER && e.t < 0.3) name = d.attack;
      } else if (d.hop) {
        if (e.state === S_WINDUP) {
          // reckt sich zum Biss
          sh = 1 + 0.12 * Math.min(1, e.t / d.windup);
        } else if (e.state === S_RECOVER) name = d.frames[1];
        else {
          const ph = (e.anim * d.hop) % 1;
          if (ph < HOP_AIR) {
            const k = Math.sin((ph / HOP_AIR) * Math.PI);
            name = d.frames[0];
            lift = k * 0.2 * d.h;
            sh = 1 + 0.1 * k;
            sw = 1 - 0.07 * k;
          } else {
            name = d.frames[1];
            // schwappt nach
            const k = Math.sin(((ph - HOP_AIR) / (1 - HOP_AIR)) * Math.PI);
            sh = 1 - 0.06 * k;
            sw = 1 + 0.05 * k;
          }
        }
      } else if (e.type === 'thief') {
        // er schaut dorthin, wohin er rennt
        flip = e.vx * rx + e.vz * rz > 0.3;
        if (e.act === 0 && e.state !== S_DYING) name = d.frames[Math.floor(time * 2.5 + e.seed) & 1];
      } else if (e.type === 'revenant') {
        // ein Haufen Gebein – zuletzt zuckt es darin
        if (e.state === S_DOWN) name = e.t > DOWN_TIME - DOWN_STIR && Math.floor(time * 13) & 1 ? 'revenantD1' : 'revenantD0';
      } else if (e.type === 'flayer') {
        // er schwingt den Haken über dem Kopf – und holt ihn mit vorgerecktem Arm wieder ein
        if (e.act === 1 && e.state === S_WINDUP) name = 'flayerH';
        else if (e.act === 1 && e.state === S_RECOVER) name = 'flayerC';
      } else if (e.type === 'basilisk' || e.type === 'banshee') {
        if (e.state === S_RECOVER && e.t < 0.3) name = d.attack;
      } else if (e.type === 'pyro') {
        // nach dem Wurf steht er mit vorgerecktem Arm da
        if (e.state === S_RECOVER) name = 'pyroT';
      } else if (e.type === 'bat') {
        if (e.state === S_LEAP) name = 'batD';
        else if (e.state === S_DYING) {
          // getroffen: sie überschlägt sich im Fallen
          name = 'bat2';
          flip = (Math.floor(e.t * 16) & 1) === 1;
          sw = 0.82;
        } else if (e.state === S_WINDUP) {
          // sie bäumt sich auf und zittert vor dem Stoß
          const k = Math.min(1, e.t / d.windup);
          sw = 1 + 0.05 * k * Math.sin(time * 70 + e.seed);
          sh = 1 + 0.08 * k;
        } else if (e.state === S_RECOVER && !e.struck) {
          // verfehlt: sie flattert hektisch auf der Stelle
          name = Math.floor(time * 17 + e.seed) & 1 ? 'bat0' : 'bat2';
        } else name = BAT_FLAP[Math.floor(e.anim * d.animRate) & 3];
      }
      if (e.state === S_SPAWN && e.type === 'revenant' && e.lives === 0) {
        // das Gebein fügt sich zusammen: er richtet sich aus dem Haufen auf
        const k = Math.min(1, e.t / e.spawnT);
        if (k < 0.4) name = 'revenantD1';
        else sh = 0.5 + 0.5 * ((k - 0.4) / 0.6);
        glow = 0.6 * (1 - k);
        r.add.disc(rx, rz, e.x, e.y + d.h * 0.35, e.z, d.w * (0.9 - k * 0.3), GRAVE[0], GRAVE[1], GRAVE[2], (1 - k) * 0.5);
      } else if (e.state === S_SPAWN) {
        alpha = Math.min(1, e.t / e.spawnT);
        glow = 1 - alpha;
        // Lichtsäule beim Erscheinen
        r.add.disc(rx, rz, e.x, e.y + d.fly + d.h * 0.5, e.z, d.w * (1.1 - alpha * 0.6), d.gore[0], d.gore[1], d.gore[2], (1 - alpha) * 0.7);
        if (lord) r.add.beam(e.x, e.y, e.z, e.x, e.y + 9, e.z, cam.x, cam.y, cam.z, 0.5 * (1 - alpha) + 0.05, d.gore[0], d.gore[1], d.gore[2], (1 - alpha) * 0.5);
      } else if (e.state === S_DYING) {
        if (lord) {
          // der Fürst flackert, solange er zerbirst, und löst sich erst ganz am Ende auf
          const end = e.dieT - 0.3;
          alpha = e.t < end ? 1 : Math.max(0, 1 - (e.t - end) / 0.3);
          flash = 0.4 + 0.4 * Math.sin(e.t * 55);
        } else {
          // zerfällt in Pixel; nah an der Kamera gedämpft, sonst blendet es
          alpha = 1 - e.t / e.dieT;
          flash = 0.75 * alpha;
        }
      } else if (lord && e.state === S_WINDUP && e.act === ACT_BLINK) {
        // löst sich auf, bevor er durch den Raum springt
        alpha = Math.max(0, 1 - e.t / BLINK_TIME);
        glow = 1 - alpha;
      } else if (e.state === S_FADE) {
        // der Schemen zerfällt ins Raster, bevor er näher wieder erscheint
        alpha = Math.max(0, 1 - e.t / FADE_TIME);
        glow = 1 - alpha;
      }
      if (e.type === 'thief' && e.state === S_DYING && e.struck) {
        // entwischt: er versinkt im Boden, statt zu zerfallen
        alpha = 1;
        flash = 0;
        sh = Math.max(0.05, 1 - e.t / e.dieT);
        sw = 1 + 0.2 * (e.t / e.dieT);
      }
      if (lord) {
        // jede Arena darf ihren Fürsten färben; in Raserei glüht er rot
        const bt = A.def.bossTint ?? WHITE;
        const rage = e.hp < e.maxHp * BOSS_RAGE && e.state !== S_DYING ? 0.75 + 0.25 * Math.sin(time * 14) : 0;
        tmpTint[0] = bt[0];
        tmpTint[1] = bt[1] * (1 - 0.4 * rage);
        tmpTint[2] = bt[2] * (1 - 0.45 * rage);
        tint = tmpTint;
      } else if (e.frenzy > 0 && Math.sin(time * 16 + e.seed) > -0.4) {
        // vom Glockenschlag aufgepeitscht: flackert in Bronze
        tint = FRENZY_TINT;
      } else if (e.toxic) tint = TOXIC_TINT;
      else if (e.mark) tint = MARKS[e.mark].tint;
      if (e.daze > 0 && e.state !== S_DYING) {
        // benommen: schwankt auf der Stelle
        const k = Math.min(1, e.daze * 2);
        sw *= 1 + 0.05 * k * Math.sin(time * 9 + e.seed);
        sh *= 1 - 0.04 * k * Math.sin(time * 9 + e.seed);
      }
      // erstarrt: von Raureif überzogen
      if (e.state !== S_DYING && this.slowOf(e) < 1) tint = FROST_TINT;
      // nie ganz weiß: mit Splitter, Blitz und Entladung blitzen oft viele Monster zugleich,
      // und nah an der Kamera würde es sonst blenden
      const camDist = Math.hypot(e.x - cam.x, e.z - cam.z);
      flash *= clamp(0.22 + 0.07 * camDist, 0.22, 0.5);
      // der Alb: von seinem Leib bleibt nur ein Flirren im Raster, aus der Nähe etwas mehr – Schatten,
      // Mal und Banner verraten ihn trotzdem
      let body = alpha;
      if (e.veil > 0.01) body *= lerp(1, ALB_FAINT + ALB_NEAR * clamp(1 - (camDist - 1.2) / 2.6, 0, 1), e.veil);
      // (eine Blutschwinge, die einem ins Gesicht fährt, verdeckt nicht das ganze Bild)
      if (e.type === 'bat') body *= clamp(0.2 + (camDist - 0.3) / 0.9, 0.2, 1);
      // wer in der Glut steht, versinkt ein Stück darin
      // ... und wer durchs Wasser watet, steht bis zu den Knöcheln darin
      const y = e.y + d.fly + (d.fly > 0 ? Math.sin(e.anim * 3 + e.seed) * 0.06 : -e.sink * (A.hasLava && !A.hasHeights ? LAVA_DEPTH + 0.1 : 0.1));
      L.sample(e.x, y + d.h * 0.5, e.z, tmpL, 0.2);
      if (e.burn > 0 && e.state !== S_DYING) {
        // brennende Monster glühen flackernd
        const f = Math.min(1, e.burn * 2) * (0.7 + 0.3 * Math.sin(time * 31 + e.seed * 7));
        tmpL[0] += 0.75 * f;
        tmpL[1] += 0.28 * f;
        tmpL[2] += 0.03 * f;
      }
      if (e.toxic && e.state !== S_DYING) {
        // voll Galle: leuchtet giftgrün aus sich heraus, auch im violetten Licht der Gruft
        tmpL[1] += 0.32;
        tmpL[2] -= 0.12;
      }
      if (e.type === 'wraith') {
        // der Schemen leuchtet fahl aus sich heraus und ist nie ganz da
        tmpL[0] += 0.16;
        tmpL[1] += 0.18;
        tmpL[2] += 0.3;
        alpha *= 0.86 + 0.08 * Math.sin(time * 5 + e.seed);
        if (e.state === S_WINDUP) r.add.disc(rx, rz, e.x, y + d.h * 0.55, e.z, 0.6, WISP[0], WISP[1], WISP[2], 0.25 * Math.min(1, e.t / d.windup));
      } else if (e.type === 'thief' && e.state !== S_DYING) {
        r.add.disc(rx, rz, e.x, y + d.h * 0.55, e.z, 0.42, GOLD[0], GOLD[1], GOLD[2], 0.16 + 0.07 * Math.sin(time * 12 + e.seed));
      } else if (e.type === 'leaper' && e.state === S_WINDUP) {
        // geduckt zum Satz: die Augen glühen auf – jetzt zur Seite!
        r.add.disc(rx, rz, e.x, y + d.h * 0.55, e.z, 0.5, 1, 0.15, 0.12, 0.3 * Math.min(1, e.t / d.windup));
      } else if (e.type === 'revenant' && e.state === S_DOWN && e.t > DOWN_TIME - DOWN_STIR) {
        // es zuckt im Gebein: gleich steht er wieder
        const k = (e.t - (DOWN_TIME - DOWN_STIR)) / DOWN_STIR;
        r.add.disc(rx, rz, e.x, y + 0.22, e.z, 0.3 + 0.3 * k, GRAVE[0], GRAVE[1], GRAVE[2], (0.12 + 0.3 * k) * (0.7 + 0.3 * Math.sin(time * 30)));
      } else if (e.type === 'alb' && e.state === S_WINDUP) {
        // er zeigt sich zum Hieb: die Augen glühen auf
        r.add.disc(rx, rz, e.x, y + d.h * 0.72, e.z, 0.4, 1, 0.12, 0.2, 0.28 * Math.min(1, e.t / d.windup));
      } else if (e.type === 'pyro' && e.state !== S_DYING) {
        // seine Flammenkrone leuchtet ihn selbst an; holt er aus, wächst der Feuerball über seinem Kopf
        tmpL[0] += 0.16;
        tmpL[1] += 0.07;
        if (e.state === S_WINDUP) {
          const k = Math.min(1, e.t / d.windup);
          r.add.disc(rx, rz, e.x, y + d.h * 0.86, e.z, 0.2 + 0.26 * k, BLAZE[0], BLAZE[1], BLAZE[2], (0.2 + 0.3 * k) * (0.8 + 0.2 * Math.sin(time * 40 + e.seed)));
        }
      } else if (e.type === 'bat' && e.state !== S_DYING) {
        // im Dunkel unter der Decke soll man sie kreisen sehen: sie glimmt blutrot aus sich heraus
        tmpL[0] += 0.26;
        tmpL[1] += 0.1;
        tmpL[2] += 0.15;
        if (e.state === S_WINDUP) {
          // der Schrei: ihr Rachen glüht auf – jetzt zur Seite, oder schieß sie ab!
          const k = Math.min(1, e.t / d.windup);
          r.add.disc(rx, rz, e.x, y + d.h * 0.42, e.z, 0.16 + 0.16 * k, WINE[0], WINE[1], WINE[2], (0.12 + 0.2 * k) * (0.75 + 0.25 * Math.sin(time * 50 + e.seed)));
        } else if (e.state === S_LEAP) r.add.disc(rx, rz, e.x, y + d.h * 0.42, e.z, 0.26, WINE[0], WINE[1], WINE[2], 0.2);
      } else if (e.type === 'banshee' && e.state !== S_DYING) {
        // bleich leuchtet sie aus sich heraus; holt sie Luft, schwillt der Schein an
        tmpL[0] += 0.1;
        tmpL[1] += 0.12;
        tmpL[2] += 0.2;
        if (e.state === S_WINDUP) r.add.disc(rx, rz, e.x, y + d.h * 0.7, e.z, 0.6, KEEN[0], KEEN[1], KEEN[2], 0.3 * Math.min(1, e.t / d.windup));
      } else if (e.type === 'basilisk' && (e.state === S_WINDUP || (e.state === S_RECOVER && e.act === 1 && e.t < 0.16))) {
        // sein Blick: eine Linie aus Glut vom Auge zum Ziel – sie schwillt an, flackert und gleißt im Schlag
        const ey = y + d.h * 0.8;
        let bx = e.leapX,
          by = e.leapD,
          bz = e.leapZ;
        if (e.struck) {
          // auf den Spieler: die Linie endet kurz vor der Brust, nicht im Auge der Kamera
          const gx = cam.x - e.x,
            gz = cam.z - e.z;
          const gl = Math.hypot(gx, gz) || 1;
          bx = cam.x - (gx / gl) * 0.5;
          bz = cam.z - (gz / gl) * 0.5;
          by = cam.y - 0.22;
        }
        if (e.state === S_WINDUP) {
          const k = Math.min(1, e.t / (d.windup * (e.mark === 'haste' || e.frenzy > 0 ? 0.75 : 1)));
          // (es flackert erst im letzten Fünftel: wer dann springt, ist im Schlag noch unverwundbar)
          const fl = k > 0.8 ? 0.7 + 0.3 * Math.sin(time * 60) : 1;
          // (auf den Spieler zu läuft sie auf die Kamera zu und wird von selbst breit: dort schmaler)
          r.add.beam(e.x, ey, e.z, bx, by, bz, cam.x, cam.y, cam.z, (e.struck ? 0.01 : 0.015) + (e.struck ? 0.02 : 0.035) * k, GAZE[0], GAZE[1], GAZE[2], (0.18 + 0.6 * k) * fl);
          r.add.disc(rx, rz, e.x, ey, e.z, 0.14 + 0.2 * k, GAZE[0], GAZE[1], GAZE[2], (0.25 + 0.4 * k) * fl);
        } else {
          const k = 1 - e.t / 0.16;
          r.add.beam(e.x, ey, e.z, bx, by, bz, cam.x, cam.y, cam.z, 0.02 + 0.1 * k, 1, 0.75, 0.5, k);
          r.add.disc(rx, rz, e.x, ey, e.z, 0.6 * k, 1, 0.6, 0.35, 0.8 * k);
        }
      }
      r.world.billboard(r.rects[name], rx, rz, e.x, y + lift, e.z, d.w * sw, d.h * sh, tmpL, tint, body, flash, glow, flip);
      if (e.veil > 0.01 && e.state !== S_DYING) {
        // im Dunkel glimmen nur seine Augen – und heller, sooft er blinzelt
        const p = Math.max(0, Math.sin(time * 2.3 + e.seed * 3));
        const a = e.veil * alpha * (0.18 + 0.6 * p * p * p * p);
        for (const s of ALB_EYES) r.add.disc(rx, rz, e.x + rx * s, y + lift + d.h * 0.8, e.z + rz * s, 0.034, 1, 0.14, 0.1, a);
      }
      if (e.daze > 0 && e.state !== S_DYING) {
        // ... und sieht Sterne
        const k = Math.min(1, e.daze * 2);
        for (let i = 0; i < 3; i++) {
          const a = time * 6 + e.seed + i * 2.094;
          const sx = e.x + (rx * Math.cos(a) - rz * Math.sin(a) * 0.35) * 0.3 * d.w,
            sz = e.z + (rz * Math.cos(a) + rx * Math.sin(a) * 0.35) * 0.3 * d.w;
          // Gallerte füllen ihr Bild nicht bis oben aus
          r.add.disc(rx, rz, sx, y + lift + d.h * (d.hop ? 0.78 : 1.06) + Math.sin(a) * 0.03, sz, 0.07, 1, i === 1 ? 1 : 0.8, i === 1 ? 0.9 : 0.35, k);
        }
      } else if (e.toxic && e.state !== S_DYING) {
        r.add.disc(rx, rz, e.x, y + d.h * 0.45, e.z, d.w * 0.55, BILE[0], BILE[1], BILE[2], 0.16 + 0.05 * Math.sin(time * 7 + e.seed));
      }
      // (über einem Haufen Gebein hängen Wimpel und Mal tiefer)
      const top = e.state === S_DOWN ? d.h * 0.42 : d.h;
      if (e.banner && e.state !== S_DYING) {
        // Bannerträger einer Rotte: der Wimpel weht über seinem Kopf
        const bc = e.banner;
        const bh = 0.46,
          bw = (bh * 9) / 11;
        r.world.billboard(r.rects[Math.floor(time * 5 + e.seed) & 1 ? 'banner1' : 'banner0'], rx, rz, e.x + rx * bw * 0.4, y + lift + top * (d.hop ? 0.8 : 1) + 0.04, e.z + rz * bw * 0.4, bw, bh, WHITE, bc, alpha, 0, 1);
        r.add.disc(rx, rz, e.x, y + d.h * 0.5, e.z, d.w * 0.7, bc[0], bc[1], bc[2], 0.1 * alpha);
      }
      if (e.mark && e.state !== S_DYING) {
        // Gezeichnete: Lichthof in der Farbe des Mals, das Mal selbst schwebt über dem Kopf
        const mc = MARKS[e.mark].col;
        const pulse = 0.75 + 0.25 * Math.sin(time * 7 + e.seed);
        r.add.disc(rx, rz, e.x, y + d.h * 0.5, e.z, d.w * 0.8, mc[0], mc[1], mc[2], 0.2 * pulse * alpha);
        const ms = 0.26 + 0.05 * d.w;
        r.world.billboard(r.rects['mark_' + e.mark], rx, rz, e.x, y + top + 0.1 + Math.sin(time * 4 + e.seed) * 0.04, e.z, ms, ms, WHITE, mc, alpha, 0, 1);
        if (e.ward > 0) {
          // der Schild: eine gerasterte Blase vor dem Monster, die bei jedem Treffer aufblitzt
          const bx = e.x - Math.cos(cam.yaw) * 0.06,
            bz = e.z - Math.sin(cam.yaw) * 0.06;
          const ba = (0.42 + 0.5 * e.wardFlash) * alpha;
          r.world.billboard(r.rects.bubble, rx, rz, bx, y - d.h * 0.08, bz, d.w * 1.3, d.h * 1.2, WHITE, e.wardFlash > 0.5 ? WHITE : mc, ba, 0, 1);
        }
      }
      // der Schatten liegt auf dem Boden darunter – wer gerade von einer Kante fällt, hat ihn unter sich
      const fy = A.inLava(e.x, e.z) ? A.surfaceAt(e.x, e.z) + 0.01 : (e.vy !== 0 || d.fly > 0 ? A.groundAt(e.x, e.z) : e.y) + 0.01;
      if (e.type === 'bat') {
        // je höher sie fliegt, desto größer und blasser ihr Schatten – er verrät, wo sie über einem kreist
        const up = Math.max(0, y - fy);
        r.shadows.floorDisc(e.x, fy, e.z, 0.26 + 0.07 * up, 0, 0, 0, 0.5 * clamp(1.1 - up * 0.17, 0.3, 1) * alpha);
      } else r.shadows.floorDisc(e.x, fy, e.z, d.radius * (d.fly > 0 ? 1.0 : 1.35), 0, 0, 0, (d.fly > 0 ? 0.4 : 0.6) * alpha * (1 - 0.4 * e.veil));
    }

    // ---- Haken der Schinder: die Kette hängt Glied für Glied zwischen seiner Hand und dem Haken
    for (const h of this.hooks) {
      const o = h.owner;
      // (seine Hand: im Bild links oben, solange er den Arm vorreckt)
      const ax = o.x - rx * 0.6,
        ay = o.y + 1.08,
        az = o.z - rz * 0.6;
      let bx = h.x,
        by = h.y,
        bz = h.z;
      if (h.state === 1) {
        // sitzt er im Spieler, läuft die Kette von unten ins Bild
        bx = cam.x + Math.cos(cam.yaw) * 0.45;
        by = cam.y - 0.46;
        bz = cam.z + Math.sin(cam.yaw) * 0.45;
      }
      const len = Math.hypot(bx - ax, by - ay, bz - az);
      const n = Math.max(2, Math.ceil(len / 0.2));
      // straff, wenn sie zieht – sonst hängt sie durch
      const sag = h.state === 1 ? 0.04 : Math.min(0.5, len * 0.06);
      L.sample((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, tmpL, 0.2);
      // (blankes Eisen: die Kette soll man auch im Dunkeln sehen – an ihr hängt, ob man springen muss)
      tmpL[0] += 0.2;
      tmpL[1] += 0.2;
      tmpL[2] += 0.25;
      for (let i = 1; i < n; i++) {
        const k = i / n;
        r.world.billboard(r.rects[i & 1 ? 'link1' : 'link0'], rx, rz, lerp(ax, bx, k), lerp(ay, by, k) - Math.sin(k * Math.PI) * sag - 0.09, lerp(az, bz, k), 0.1875, 0.1875, tmpL, WHITE);
      }
      if (h.state !== 1) r.world.billboard(r.rects.hook0, rx, rz, h.x, h.y - 0.19, h.z, 0.375, 0.375, tmpL, WHITE);
    }

    // ---- Geschosse, Pickups
    for (const s of this.shots) {
      // (Pechschädel und Plasmabolzen sind eine Spur größer, der Klageschrei erst recht – und er heult langsamer)
      const wail = s.kind === WAIL,
        ball = s.kind === FIREBALL;
      const sz = wail || ball ? 0.5 : s.kind >= 5 ? 0.4375 : 0.375;
      r.world.billboard(r.rects[SHOT_SPRITES[s.kind] + (Math.floor(time * (wail ? 9 : 14)) & 1)], rx, rz, s.x, s.y - (wail || ball ? 0.25 : s.kind >= 5 ? 0.22 : 0.19), s.z, sz, sz, WHITE);
      if (wail) r.add.disc(rx, rz, s.x, s.y, s.z, 0.42, KEEN[0], KEEN[1], KEEN[2], 0.2);
      // (der Feuerball lodert: sein Schein flackert)
      else if (ball) r.add.disc(rx, rz, s.x, s.y, s.z, 0.5, BLAZE[0], BLAZE[1], BLAZE[2], 0.2 + 0.08 * Math.sin(time * 37 + s.life * 9));
    }
    // Galle im Flug – und am Boden das Mal, wo sie gleich aufschlägt
    for (const s of this.globs) {
      const sz = 0.44 + 0.04 * Math.sin(time * 20 + s.tx);
      r.world.billboard(r.rects['bile' + (Math.floor(time * 12) & 1)], rx, rz, s.x, s.y - sz * 0.5, s.z, sz, sz, WHITE);
      const fy = (A.inLava(s.tx, s.tz) ? A.surfaceAt(s.tx, s.tz) : Math.max(A.groundAt(s.tx, s.tz), this.flood)) + 0.03;
      const k = clamp(s.t / s.T, 0, 1);
      const pulse = 0.65 + 0.35 * Math.sin(time * 26);
      r.add.ring(s.tx, fy, s.tz, GLOB_R * (1.8 - 0.8 * k), BILE[0], BILE[1], BILE[2], 0.3 + 0.5 * k);
      r.add.floorDisc(s.tx, fy - 0.005, s.tz, GLOB_R, 0.05, 0.7, 0.5, (0.08 + 0.3 * k) * pulse);
      r.shadows.floorDisc(s.x, A.groundAt(s.x, s.z) + 0.01, s.z, 0.16, 0, 0, 0, 0.4);
    }
    for (const o of this.omens) {
      const fy = A.surfaceAt(o.x, o.z) + 0.03;
      if (o.t < o.at) {
        // das Mal: ein Ring zieht sich zusammen, die Fläche darin glimmt immer heller
        const k = o.t / o.at;
        const pulse = 0.65 + 0.35 * Math.sin(time * 28);
        r.add.ring(o.x, fy, o.z, o.r * (1.9 - 0.9 * k), 1, 0.45, 0.1, 0.35 + 0.45 * k);
        r.add.floorDisc(o.x, fy - 0.005, o.z, o.r, 1, 0.3, 0.05, (0.1 + 0.4 * k) * pulse);
      } else {
        // die Säule: außen rot glühend, innen fast weiß, sie fällt in sich zusammen
        // die Säule: drei gestufte Flammenzungen, unten breit und rot, oben schmal und hell; sie
        // flackert und fällt in sich zusammen. Direkt vor der Kamera gedämpft, sonst blendet sie.
        const k = (o.t - o.at) / OMEN_BURN;
        const a = (1 - k) * clamp(0.35 + 0.11 * Math.hypot(o.x - cam.x, o.z - cam.z), 0.35, 1);
        const h = 3.3 * (1 - k * k * 0.5) * (1 + 0.1 * Math.sin(time * 41 + o.x * 7 + o.z * 3));
        const w = o.r * (1 - 0.4 * k);
        const y0 = A.hasHeights ? fy : 0;
        r.add.beam(o.x, fy, o.z, o.x, y0 + h * 0.4, o.z, cam.x, cam.y, cam.z, w * 0.62, 1, 0.22, 0.04, a * 0.3);
        r.add.beam(o.x, fy, o.z, o.x, y0 + h * 0.72, o.z, cam.x, cam.y, cam.z, w * 0.38, 1, 0.38, 0.07, a * 0.32);
        r.add.beam(o.x, fy, o.z, o.x, y0 + h, o.z, cam.x, cam.y, cam.z, w * 0.16, 1, 0.66, 0.26, a * 0.45);
        r.add.floorDisc(o.x, fy, o.z, o.r * 1.1, 1, 0.42, 0.07, a * 0.4);
      }
    }
    for (const p of this.pickups) {
      if (p.ttl < 3.5 && Math.floor(p.t * 8) & 1) continue; // blinkt vor dem Verschwinden
      const spin = Math.max(0.2, Math.abs(Math.cos(p.t * 3.2)));
      // in der Flut treibt die Beute oben
      const y = (p.orbit ? p.y : Math.max(p.y, this.flood + 0.06)) + (p.orbit ? 0 : Math.sin(p.t * 4) * 0.07);
      if (p.kind === 'heart') r.world.billboard(r.rects.heart, rx, rz, p.x, y, p.z, (15 / 32) * spin, 13 / 32, WHITE);
      else if (p.kind === 'over') r.world.billboard(r.rects.over, rx, rz, p.x, y, p.z, (13 / 32) * 1.2 * spin, (15 / 32) * 1.2, WHITE);
      else if (p.kind === 'ward') r.world.billboard(r.rects.ward, rx, rz, p.x, y, p.z, (13 / 32) * 1.15 * spin, (15 / 32) * 1.15, WHITE);
      else if (p.kind === 'frost') {
        // der Eisstern dreht sich nicht, er funkelt
        const sz = (15 / 32) * (1.1 + 0.08 * Math.sin(p.t * 6));
        r.world.billboard(r.rects['frost' + (Math.floor(p.t * 5) & 1)], rx, rz, p.x, y, p.z, sz, sz, WHITE);
        r.add.disc(rx, rz, p.x, y + sz * 0.5, p.z, 0.45, FROST[0], FROST[1], FROST[2], 0.22 + 0.08 * Math.sin(p.t * 6));
      } else if (p.kind === 'life') {
        // die Kerze steht still, nur ihre Flamme flackert
        r.world.billboard(r.rects['candle' + (Math.floor(p.t * 9) & 1)], rx, rz, p.x, y, p.z, (9 / 32) * 1.3, (15 / 32) * 1.3, WHITE);
        r.add.disc(rx, rz, p.x, y + 0.5, p.z, 0.42, CANDLE[0], CANDLE[1], CANDLE[2], 0.24 + 0.1 * Math.sin(p.t * 11));
      } else if (p.kind === 'boon') {
        // der Segen: ein Stern, der pulsiert – von überall her an seiner Lichtsäule zu erkennen
        const sz = (15 / 32) * (1.25 + 0.14 * Math.sin(p.t * 5));
        r.world.billboard(r.rects['boon' + (Math.floor(p.t * 6) & 1)], rx, rz, p.x, y, p.z, sz, sz, WHITE);
        r.add.disc(rx, rz, p.x, y + sz * 0.5, p.z, 0.55, SOUL[0], SOUL[1], SOUL[2], 0.32 + 0.12 * Math.sin(p.t * 5));
        if (p.orbit) {
          const k = 0.75 + 0.25 * Math.sin(time * 5 + 1);
          r.add.beam(p.x, y + 0.3, p.z, p.x, y + 9, p.z, cam.x, cam.y, cam.z, 0.14, SOUL[0], SOUL[1], SOUL[2], 0.1 * k);
          r.add.beam(p.x, y + 0.3, p.z, p.x, y + 9, p.z, cam.x, cam.y, cam.z, 0.04, SOUL[0], SOUL[1], SOUL[2], 0.34 * k);
        }
      } else if (p.kind === 'arm') {
        // Sonderwaffe: schwebt in ihrer Lichtsäule, von überall im Hof zu sehen
        const c = WEAPONS[p.arm ?? 'shotgun'].col;
        const rect = r.rects['wi_' + (p.arm ?? 'shotgun')];
        const w = rect.w / 42,
          h = rect.h / 42;
        const k = 0.75 + 0.25 * Math.sin(time * 5 + 2);
        r.world.billboard(rect, rx, rz, p.x, y - h * 0.5 + 0.12, p.z, w, h, WHITE);
        r.add.disc(rx, rz, p.x, y + 0.12, p.z, 0.75, c[0], c[1], c[2], 0.16 + 0.06 * k);
        r.add.beam(p.x, y + 0.3, p.z, p.x, y + 9, p.z, cam.x, cam.y, cam.z, 0.16, c[0], c[1], c[2], 0.1 * k);
        r.add.beam(p.x, y + 0.3, p.z, p.x, y + 9, p.z, cam.x, cam.y, cam.z, 0.045, c[0], c[1], c[2], 0.34 * k);
        r.add.ring(p.x, Math.max(A.groundAt(p.x, p.z), this.flood) + 0.03, p.z, 0.5 + 0.12 * Math.sin(p.t * 3), c[0], c[1], c[2], 0.5);
      } else {
        // Kerne drehen sich nicht, sie pulsieren – so bleibt das Symbol lesbar
        const c = CORES[p.core].col;
        const sz = (17 / 32) * (1.12 + 0.1 * Math.sin(p.t * 7));
        r.world.billboard(r.rects['core_' + p.core + (Math.floor(p.t * 6) & 1)], rx, rz, p.x, y, p.z, sz, sz, WHITE);
        r.add.disc(rx, rz, p.x, y + sz * 0.5, p.z, 0.5, c[0], c[1], c[2], 0.3 + 0.1 * Math.sin(p.t * 7));
      }
      if (!p.orbit) r.shadows.floorDisc(p.x, A.surfaceAt(p.x, p.z) + 0.01, p.z, 0.2, 0, 0, 0, 0.4);
    }
    // ---- was die Kerne in die Welt setzen: Sägeblätter, Geister, Schlünde
    for (const b of this.blades) {
      const c = CORES.saw.col;
      const sz = 0.46;
      r.world.billboard(r.rects[Math.floor(b.t * 26 + b.seed) & 1 ? 'saw1' : 'saw0'], rx, rz, b.x, b.y - sz * 0.5, b.z, sz, sz, WHITE);
      r.add.disc(rx, rz, b.x, b.y, b.z, 0.34, c[0], c[1] * 0.6, c[2] * 0.6, 0.22);
      r.shadows.floorDisc(b.x, A.groundAt(b.x, b.z) + 0.01, b.z, 0.17, 0, 0, 0, 0.4);
    }
    // ---- was die Sonderwaffen verschießen
    for (const m of this.missiles) {
      const f = Math.floor(m.t * 16 + m.seed) & 1;
      if (m.kind === M_NADE) {
        r.world.billboard(r.rects['nade' + f], rx, rz, m.x, m.y - 0.12, m.z, 0.24, 0.24, WHITE);
        if (f) r.add.disc(rx, rz, m.x, m.y, m.z, 0.2, 1, 0.25, 0.15, 0.5);
        r.shadows.floorDisc(m.x, A.groundAt(m.x, m.z) + 0.01, m.z, 0.14, 0, 0, 0, 0.4);
      } else if (m.kind === M_PLASMA) {
        const c = WEAPONS.plasma.col;
        r.world.billboard(r.rects['bolt' + f], rx, rz, m.x, m.y - 0.16, m.z, 0.32, 0.32, WHITE);
        r.add.disc(rx, rz, m.x, m.y, m.z, 0.42, c[0], c[1], c[2], 0.3);
      } else {
        r.world.billboard(r.rects['rkt' + f], rx, rz, m.x, m.y - 0.2, m.z, 0.4, 0.4, WHITE);
        r.add.disc(rx, rz, m.x, m.y, m.z, 0.5 + 0.12 * f, 1, 0.55, 0.15, 0.4);
        r.shadows.floorDisc(m.x, A.groundAt(m.x, m.z) + 0.01, m.z, 0.2, 0, 0, 0, 0.4);
      }
    }
    for (const w of this.wisps) {
      const c = CORES.ghost.col;
      // erscheint aus dem Gefallenen und verweht am Ende
      const fade = Math.min(1, w.t * 8, (GHOST_LIFE - w.t) * 2.5);
      r.world.billboard(r.rects[Math.floor(w.t * 9 + w.seed) & 1 ? 'wisp1' : 'wisp0'], rx, rz, w.x, w.y - 0.22, w.z, 0.33, 0.42, WHITE, WHITE, fade, 0, 1);
      r.add.disc(rx, rz, w.x, w.y, w.z, 0.38, c[0], c[1], c[2], 0.26 * fade);
    }
    for (const v of this.vortices) {
      const c = CORES.pull.col;
      const k = Math.min(1, v.t * 6, (v.life - v.t) * 5);
      const R = PULL_R * v.size;
      const fy = Math.max(A.groundAt(v.x, v.z), this.flood) + 0.03;
      // ein dunkler Grund, in den Ring um Ring hineinstürzt
      r.shadows.floorDisc(v.x, fy - 0.01, v.z, PULL_CORE * v.size * 1.5, 0, 0, 0, 0.75 * k);
      for (let i = 0; i < 3; i++) {
        const ph = (time * 1.9 + i / 3 + v.seed) % 1;
        r.add.ring(v.x, fy, v.z, 0.25 + R * 0.8 * (1 - ph), c[0], c[1], c[2], 0.65 * k * ph);
      }
      // das Auge: ein greller Punkt, der pulsiert
      const pulse = v.size * (0.8 + 0.2 * Math.sin(time * 23 + v.seed));
      r.add.disc(rx, rz, v.x, v.y + 0.55, v.z, 0.36 * pulse, c[0], c[1], c[2], 0.8 * k);
      r.add.disc(rx, rz, v.x, v.y + 0.55, v.z, 0.15 * pulse, 1, 1, 1, 0.9 * k);
    }
    if (altar) {
      // Lichtsäule über dem Altar: von überall im Hof zu sehen
      const c = CORES[altar.core].col;
      const al = A.def.altar;
      const k = 0.75 + 0.25 * Math.sin(time * 6);
      const ay = A.baseAt(al.x, al.z);
      r.add.beam(al.x, ay + 0.5, al.z, al.x, ay + 9, al.z, cam.x, cam.y, cam.z, 0.2, c[0], c[1], c[2], 0.1 * k);
      r.add.beam(al.x, ay + 0.5, al.z, al.x, ay + 9, al.z, cam.x, cam.y, cam.z, 0.05, c[0], c[1], c[2], 0.38 * k);
    }

    this.parts.draw(r.world, rx, rz, cam.x, cam.z);

    // ---- Leuchtspuren: ein kurzes Stück Licht, das den Strahl entlangrast
    for (const t of this.tracers) {
      const f = t.t / t.life;
      const h = Math.min(1, f * 1.5 + 0.25),
        tl = Math.max(0, h - 0.45);
      const ax = lerp(t.ax, t.bx, tl),
        ay = lerp(t.ay, t.by, tl),
        az = lerp(t.az, t.bz, tl);
      const bx = lerp(t.ax, t.bx, h),
        by = lerp(t.ay, t.by, h),
        bz = lerp(t.az, t.bz, h);
      const a = 1 - f * 0.6;
      r.add.beam(ax, ay, az, bx, by, bz, cam.x, cam.y, cam.z, t.w, t.col[0], t.col[1], t.col[2], a);
    }
    // ---- Unwetter: Regen, Male, Blitze
    if (A.hasStorm) this.drawStorm(r, cam, time, rx, rz);
    if (A.hasSnow) this.drawSnow(r, cam, time, rx, rz);
    if (A.hasEmbers) this.drawCinders(r, cam, time, rx, rz);
    // ---- Kettenblitze: gezackt und jedes Bild neu gewürfelt, damit sie knistern
    for (const a of this.arcs) {
      const fade = 1 - (a.t / a.life) * 0.7;
      const c = a.col ?? CORES.arc.col;
      const pts = a.pts;
      // ein Stück zur Kamera gezogen, sonst verschwindet der Blitz hinter den Monstern
      const ox = -Math.cos(cam.yaw) * 0.4,
        oz = -Math.sin(cam.yaw) * 0.4;
      for (let i = 0; i + 5 < pts.length; i += 3) {
        let px = pts[i] + ox,
          py = pts[i + 1],
          pz = pts[i + 2] + oz;
        const ex = pts[i + 3] + ox,
          ey = pts[i + 4],
          ez = pts[i + 5] + oz;
        const sx = px,
          sy = py,
          sz = pz;
        for (let k = 1; k <= 3; k++) {
          let qx = lerp(sx, ex, k / 3),
            qy = lerp(sy, ey, k / 3),
            qz = lerp(sz, ez, k / 3);
          if (k < 3) {
            qx += rand(-0.16, 0.16);
            qy += rand(-0.16, 0.16);
            qz += rand(-0.16, 0.16);
          }
          r.add.beam(px, py, pz, qx, qy, qz, cam.x, cam.y, cam.z, 0.045, c[0], c[1], c[2], fade * 0.9);
          r.add.beam(px, py, pz, qx, qy, qz, cam.x, cam.y, cam.z, 0.016, 1, 1, 1, fade);
          px = qx;
          py = qy;
          pz = qz;
        }
        r.add.disc(rx, rz, ex, ey, ez, 0.3, c[0], c[1], c[2], fade * 0.8);
      }
    }
    // ---- Schockwelle der Entladung: Ring, der über den Boden rast
    for (const g of this.rings) {
      if (g.t < 0) continue;
      const k = g.t / g.life;
      const rad = g.radius * (0.25 + 0.75 * (1 - (1 - k) * (1 - k)));
      r.add.ring(g.x, Math.max(A.groundAt(g.x, g.z), this.flood) + 0.03, g.z, rad, g.col[0], g.col[1], g.col[2], (1 - k) * 1.3);
    }
    // ---- Explosionen und Todesblitze als Feuerball
    for (const f of this.flashes) {
      const k = f.t / f.life;
      if (f.ball > 0) {
        r.add.disc(rx, rz, f.x, f.y, f.z, f.ball * (0.5 + k * 0.9), f.col[0], f.col[1], f.col[2], (1 - k) * 1.2);
        r.add.disc(rx, rz, f.x, f.y, f.z, f.ball * (0.25 + k * 0.5), 1, 0.95, 0.7, (1 - k) * 1.2);
      } else {
        r.add.disc(rx, rz, f.x, f.y, f.z, 0.3 + k * 0.5, f.col[0], f.col[1], f.col[2], (1 - k) * 0.8);
      }
    }
  }
  /** Regen unter freiem Himmel, die Male der Blitze, die Blitze selbst, knisternde Lachen, die Kreise der Ableiter. */
  /**
   * Schneefall: Flocken in einem Kasten um die Kamera. Sie hängen an der Welt, nicht am Blick; der
   * Wind trägt sie, im Schneetreiben fegen sie fast waagerecht – und wo ein Dach ist, fällt keine.
   * Dazu die Eiszapfen des Frostfürsten.
   */
  private drawSnow(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const A = this.arena;
    const w = A.w,
      h = A.h;
    const col = this.moon > 0.004 ? mix3(SNOW_COL, BLOOD_SNOW, this.moon) : SNOW_COL;
    const wh = this.white;
    const ws = 0.5 + 5.5 * this.gust;
    const wx = Math.cos(this.windA) * ws,
      wz = Math.sin(this.windA) * ws;
    const n = Math.round(SNOW_N * (0.68 + 0.32 * Math.min(1, wh * 1.5)));
    const top = cam.y + 4.3;
    const box = SNOW_R * 2;
    for (let i = 0; i < n; i++) {
      const s = FLAKES[i * 4 + 3];
      const fall = 1.2 + 1.5 * s;
      const k = (FLAKES[i * 4 + 2] + (time * fall) / SNOW_H) % 1;
      const y = top - k * SNOW_H;
      // jede Flocke lässt sich etwas anders treiben und taumelt dabei
      const par = 0.7 + 0.6 * s;
      let x = FLAKES[i * 4] * box + this.driftX * par + Math.sin(time * (0.8 + s) + i * 1.7) * 0.22 - cam.x,
        z = FLAKES[i * 4 + 1] * box + this.driftZ * par + Math.cos(time * (0.7 + s) + i * 2.3) * 0.22 - cam.z;
      x = cam.x + (((x % box) + box) % box) - SNOW_R;
      z = cam.z + (((z % box) + box) % box) - SNOW_R;
      const cx = Math.floor(x),
        cz = Math.floor(z);
      if (cx < 0 || cz < 0 || cx >= w || cz >= h) continue;
      const ci = cz * w + cx;
      if (!A.sky[ci] || y < A.floor[ci]) continue;
      // dicht vor dem Auge wären sie Kleckse: dort blasser
      const d = Math.hypot(x - cam.x, z - cam.z, y - cam.y);
      const a = (0.34 + 0.4 * s) * clamp(d / 1.6, 0.2, 1);
      const size = 0.019 + 0.022 * s;
      if (ws > 2.6) {
        // im Wind ziehen sie Striche
        const len = 0.0042 * (ws - 2.6) * par;
        r.add.beam(x, y, z, x - wx * len, y + fall * len, z - wz * len, cam.x, cam.y, cam.z, size * 0.8, col[0], col[1], col[2], a * clamp((d - 0.6) / 1.6, 0, 1));
      } else r.add.disc(rx, rz, x, y, z, size, col[0], col[1], col[2], a);
    }

    // Schneefegen: dicht über dem Boden treibt der Wind den Schnee in Schlieren vor sich her
    const sweep = clamp(this.gust * 1.5, 0.25, 1.4);
    const ux = Math.cos(this.windA),
      uz = Math.sin(this.windA);
    for (let i = 0; i < SWEEP_N; i++) {
      const s = FLAKES[i * 4 + 2];
      const par = 2.4 + 1.8 * s;
      let x = FLAKES[i * 4 + 1] * box + this.driftX * par - cam.x,
        z = FLAKES[i * 4 + 3] * box + this.driftZ * par - cam.z;
      x = cam.x + (((x % box) + box) % box) - SNOW_R;
      z = cam.z + (((z % box) + box) % box) - SNOW_R;
      const cx = Math.floor(x),
        cz = Math.floor(z);
      if (cx < 0 || cz < 0 || cx >= w || cz >= h) continue;
      const ci = cz * w + cx;
      if (!A.sky[ci] || A.solid[ci]) continue;
      const d = Math.hypot(x - cam.x, z - cam.z);
      // zum Rand des Kastens hin blenden sie aus, damit keine auftaucht oder verschwindet
      const a = (0.05 + 0.1 * s) * sweep * clamp((SNOW_R - d) / 2.5, 0, 1) * clamp(d / 1.2, 0, 1);
      if (a <= 0.004) continue;
      const y = A.floor[ci] + 0.03 + 0.09 * s + 0.02 * Math.sin(time * 3 + i);
      const len = (0.35 + 0.5 * s) * (0.6 + 0.5 * sweep);
      r.add.beam(x, y, z, x - ux * len, y, z - uz * len, cam.x, cam.y + 2, cam.z, 0.014 + 0.012 * s, col[0], col[1], col[2], a);
    }

    for (const o of this.icicles) {
      const fy = o.y + 0.03;
      if (o.t < o.at) {
        // das Mal: ein Ring zieht sich zusammen, darin wächst der Schatten des Zapfens
        const k = o.t / o.at;
        const pulse = 0.65 + 0.35 * Math.sin(time * 26);
        r.add.ring(o.x, fy, o.z, o.r * (1.9 - 0.9 * k), RIME[0], RIME[1], RIME[2], 0.3 + 0.45 * k);
        r.add.floorDisc(o.x, fy - 0.005, o.z, o.r, 0.25, 0.7, 1, (0.06 + 0.3 * k) * pulse);
        r.shadows.floorDisc(o.x, fy - 0.01, o.z, o.r * (0.3 + 0.6 * k), 0, 0, 0, 0.25 + 0.3 * k);
        const left = o.at - o.t;
        if (left < ICICLE_FALL) {
          // er stürzt: ein heller Keil, die Spitze voran
          const yy = o.y + (left / ICICLE_FALL) * 7;
          r.add.beam(o.x, yy, o.z, o.x, yy + 1.5, o.z, cam.x, cam.y, cam.z, 0.2, 0.75, 0.95, 1, 0.9);
          r.add.beam(o.x, yy + 0.2, o.z, o.x, yy + 1.5, o.z, cam.x, cam.y, cam.z, 0.09, 1, 1, 1, 0.9);
        }
      } else {
        // Trümmer: der Stumpf steckt noch einen Augenblick im Boden
        const k = (o.t - o.at) / ICICLE_REST;
        const a = 1 - k;
        r.add.beam(o.x, fy, o.z, o.x, o.y + 1.1 * (1 - 0.5 * k), o.z, cam.x, cam.y, cam.z, 0.24 * (1 - 0.3 * k), 0.6, 0.9, 1, a * 0.8);
        r.add.ring(o.x, fy, o.z, o.r * (1 + 0.8 * k), RIME[0], RIME[1], RIME[2], a * 0.5);
      }
    }
  }

  private drawStorm(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const A = this.arena;
    const w = A.w,
      h = A.h;
    // unter dem Blutmond fällt roter Regen, und rot zucken die Blitze
    const rc = this.rainCol,
      bc = this.boltCol,
      core = this.boltCore,
      mc = this.markCol;
    // roter Regen ist dunkler als fahler: etwas kräftiger, damit er sich vom Himmel abhebt
    const rainA = 1 + 0.5 * this.moon;
    // Regen: Fäden in einem Kasten um die Kamera, vom Wind schräg gelegt. Sie hängen an der Welt,
    // nicht am Blick – und wo ein Dach ist, fällt keiner.
    const g = this.gust;
    const wx = 2.2 + 4.2 * g,
      wz = 1.2 + 2.4 * g;
    const fall = 15;
    const n = Math.round(RAIN_N * (0.62 + 0.38 * this.frontMood));
    const top = cam.y + 5.5;
    const box = RAIN_R * 2;
    for (let i = 0; i < n; i++) {
      const sp = 0.8 + 0.4 * RAIN[i * 4 + 3];
      const k = (RAIN[i * 4 + 2] + (time * sp * fall) / RAIN_H) % 1;
      const y = top - k * RAIN_H;
      // der Wind treibt den Faden, während er fällt
      let x = RAIN[i * 4] * box + wx * k * (RAIN_H / fall) - cam.x,
        z = RAIN[i * 4 + 1] * box + wz * k * (RAIN_H / fall) - cam.z;
      x = cam.x + (((x % box) + box) % box) - RAIN_R;
      z = cam.z + (((z % box) + box) % box) - RAIN_R;
      const cx = Math.floor(x),
        cz = Math.floor(z);
      if (cx < 0 || cz < 0 || cx >= w || cz >= h) continue;
      const ci = cz * w + cx;
      if (!A.sky[ci] || y < A.floor[ci]) continue;
      const len = 0.5 * sp;
      r.add.beam(x, y, z, x - (wx / fall) * len, y + len, z - (wz / fall) * len, cam.x, cam.y, cam.z, 0.013, rc[0], rc[1], rc[2], (0.16 + 0.1 * RAIN[i * 4 + 3]) * rainA);
    }

    // Blitzableiter: ihr Schutzkreis schimmert am Boden – deutlicher, wenn die Front tobt oder sie eben trafen.
    // Unter dem Blutmond wird er weiß, damit er sich von den roten Malen abhebt.
    const ring = this.moon > 0.004 ? mix3(VOLT, WHITE, this.moon) : VOLT;
    for (const rod of A.rods) {
      const d = Math.hypot(rod.x - cam.x, rod.z - cam.z);
      if (d > 22) continue;
      const a = (0.07 + 0.1 * this.frontMood + 0.5 * rod.hot) * (0.85 + 0.15 * Math.sin(time * 3 + rod.x));
      r.add.ring(rod.x, A.groundAt(rod.x + 1.2, rod.z) + 0.03, rod.z, ROD_REACH, ring[0], ring[1], ring[2], a);
      if (rod.hot > 0) r.add.disc(rx, rz, rod.x, rod.top + 0.6, rod.z, 0.5 + rod.hot * 0.5, VOLT[0], VOLT[1], VOLT[2], rod.hot * 0.8);
    }

    for (const b of this.bolts) {
      if (b.t < b.at) {
        const k = b.t / b.at;
        const flick = 0.62 + 0.38 * Math.sin(time * 34 + b.seed * 9);
        if (b.rod) {
          // der Ableiter zieht ihn auf sich: an der Fangstange sammeln sich die Funken
          r.add.disc(rx, rz, b.x, b.y - 0.2, b.z, 0.22 + 0.4 * k, mc[0], mc[1], mc[2], (0.3 + 0.6 * k) * flick);
        } else {
          // das Mal: ein Ring zieht sich zusammen, die Fläche darin flackert immer heller
          const fy = b.y + 0.03;
          r.add.ring(b.x, fy, b.z, BOLT_R * (1.9 - 0.9 * k), mc[0], mc[1], mc[2], 0.28 + 0.4 * k);
          r.add.floorDisc(b.x, fy - 0.005, b.z, BOLT_R, mc[0], mc[1] * 0.9, mc[2] * 0.75, (0.05 + 0.2 * k) * flick);
          // Lachen, in die er fährt, flimmern mit
          for (let i = 0; i < b.pool.length; i++) {
            const ci = b.pool[i];
            r.add.floorDisc((ci % w) + 0.5, A.floor[ci] + 0.02, ((ci / w) | 0) + 0.5, 0.62, mc[0], mc[1], mc[2], (0.05 + 0.13 * k) * (0.6 + 0.4 * Math.sin(time * 27 + ci)));
          }
        }
        // Vorentladung: ein dünner Faden tastet sich vom Himmel herab
        const sky = b.y + 16;
        const tip = lerp(sky, b.y + 0.3, k * k);
        const jx = Math.sin(time * 61 + b.seed) * 0.12,
          jz = Math.cos(time * 53 + b.seed * 2) * 0.12;
        r.add.beam(b.x + jx * 4, sky, b.z + jz * 4, b.x + jx, tip, b.z + jz, cam.x, cam.y, cam.z, 0.035, bc[0], bc[1], bc[2], (0.1 + 0.3 * k) * flick);
        continue;
      }
      if (!b.pts) continue;
      // der Blitz: breiter, fahler Schein um einen weißen Kern; er zuckt, bevor er verlischt
      const k = (b.t - b.at) / BOLT_GLOW;
      const fade = (1 - k) * (Math.sin(time * 85 + b.seed * 5) > -0.25 ? 1 : 0.3);
      for (let p = 0; p < b.pts.length; p++) {
        const pts = b.pts[p];
        const thin = p > 0 ? 0.5 : 1;
        for (let i = 0; i + 5 < pts.length; i += 3) {
          r.add.beam(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], pts[i + 4], pts[i + 5], cam.x, cam.y, cam.z, 0.2 * thin, bc[0], bc[1], bc[2], fade * 0.3);
          r.add.beam(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], pts[i + 4], pts[i + 5], cam.x, cam.y, cam.z, 0.055 * thin, core[0], core[1], core[2], fade);
        }
      }
      r.add.disc(rx, rz, b.x, b.y + 0.3, b.z, 1.0 - 0.4 * k, bc[0], bc[1], bc[2], fade * 0.7);
      r.add.disc(rx, rz, b.x, b.y + 0.3, b.z, 0.42, core[0], core[1], core[2] * 0.92, fade);
    }

    // Lachen, in die es einschlug: Funken zucken von Zelle zu Zelle über das Wasser
    for (const p of this.pools) {
      const fade = 1 - p.t / POOL_TIME;
      const cs = p.cells;
      for (let i = 0; i < cs.length; i++) {
        const ci = cs[i];
        r.add.floorDisc((ci % w) + 0.5, A.floor[ci] + 0.02, ((ci / w) | 0) + 0.5, 0.66, mc[0], mc[1], mc[2], fade * (0.1 + 0.2 * Math.random()));
      }
      const arcs = Math.min(10, cs.length);
      for (let i = 0; i < arcs; i++) {
        const a = cs[Math.floor(Math.random() * cs.length)],
          c = cs[Math.floor(Math.random() * cs.length)];
        const ax = (a % w) + Math.random(),
          az = ((a / w) | 0) + Math.random(),
          bx = (c % w) + Math.random(),
          bz = ((c / w) | 0) + Math.random();
        if (Math.hypot(ax - bx, az - bz) > 3) continue;
        r.add.beam(ax, A.floor[a] + 0.06, az, bx, A.floor[c] + 0.06, bz, cam.x, cam.y, cam.z, 0.035, core[0], core[1] * 0.95, core[2] * 0.6, fade);
      }
    }
  }

  /** Lichter der Hölle: Male glimmen, Krater glühen nach, Brandherde flackern (nur in der Nähe – die Lichter sind knapp). */
  private cinderLights(r: Renderer, cam: Camera, time: number): void {
    const L = r.lights;
    let n = 0;
    for (const m of this.meteors) {
      if (n >= 8) break;
      if (Math.hypot(m.x - cam.x, m.z - cam.z) > 28) continue;
      if (m.t < m.at) {
        const k = 0.12 + 0.34 * (m.t / m.at);
        L.add(m.x, m.y + 0.5, m.z, 3, k, 0.36 * k, 0.07 * k);
      } else {
        const k = (1 - (m.t - m.at) / METEOR_REST) * 0.6;
        L.add(m.x, m.y + 0.8, m.z, 4.5, k, 0.4 * k, 0.08 * k);
      }
      n++;
    }
    n = 0;
    for (const b of this.blazes) {
      if (n >= 6) break;
      if (Math.hypot(b.x - cam.x, b.z - cam.z) > 24) continue;
      const k = Math.min(1, b.t * 5, (b.life - b.t) / 1.2) * (0.62 + 0.12 * Math.sin(time * 13 + b.seed));
      L.add(b.x, b.y + 0.6, b.z, 4.2, k, 0.4 * k, 0.08 * k);
      n++;
    }
  }

  /**
   * Funkenflug: Funken in einem Kasten um die Kamera. Sie hängen an der Welt, nicht am Blick.
   * Solange der Himmel ruhig ist, steigen sie träge aus dem Krater auf; im Funkensturm jagt sie
   * der Wind fast waagerecht vor sich her, und sie stürzen herab – wo ein Dach ist, fällt keiner.
   * Dazu die Glutbrocken (Mal, Sturz, Krater) und die Brandherde, die sie hinterlassen.
   */
  private drawCinders(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const A = this.arena;
    const w = A.w,
      h = A.h;
    const c = this.cinder;
    const ws = 0.4 + 6 * this.gust;
    const wx = Math.cos(this.windA) * ws,
      wz = Math.sin(this.windA) * ws;
    const vy = CINDER_UP * (1 - c) - CINDER_DOWN * c * c;
    const n = Math.round(CINDER_N * (CINDER_CALM + (1 - CINDER_CALM) * Math.min(1, c * 1.3)));
    const bottom = cam.y - CINDER_H * 0.42;
    const box = CINDER_R * 2;
    for (let i = 0; i < n; i++) {
      const s = CINDERS[i * 4 + 3];
      const par = 0.6 + 0.8 * s;
      const k = (((CINDERS[i * 4 + 2] + (this.cinderRise * par) / CINDER_H) % 1) + 1) % 1;
      const y = bottom + k * CINDER_H;
      // jeder Funke lässt sich etwas anders treiben und taumelt dabei
      let x = CINDERS[i * 4] * box + this.driftX * par + Math.sin(time * (0.9 + s) + i * 1.7) * 0.3 - cam.x,
        z = CINDERS[i * 4 + 1] * box + this.driftZ * par + Math.cos(time * (0.8 + s) + i * 2.3) * 0.3 - cam.z;
      x = cam.x + (((x % box) + box) % box) - CINDER_R;
      z = cam.z + (((z % box) + box) % box) - CINDER_R;
      const cx = Math.floor(x),
        cz = Math.floor(z);
      if (cx < 0 || cz < 0 || cx >= w || cz >= h) continue;
      const ci = cz * w + cx;
      if (!A.sky[ci] || y < A.floor[ci]) continue;
      // sie glimmen auf und verlöschen, jeder in seinem Takt; am Rand des Kastens blenden sie aus,
      // und dicht vor dem Auge wären sie Kleckse: dort blasser
      const flick = 0.55 + 0.45 * Math.sin(time * (5 + 9 * s) + i * 3.1);
      const dh = Math.hypot(x - cam.x, z - cam.z);
      const d = Math.hypot(dh, y - cam.y);
      const a = (0.4 + 0.5 * s + 0.2 * c) * flick * clamp((k < 0.5 ? k : 1 - k) * 8, 0, 1) * clamp((CINDER_R - dh) / 2, 0, 1) * clamp(d / 1.4, 0.15, 1);
      if (a <= 0.01) continue;
      // in der Ferne wären sie dünner als ein Bildpunkt und fielen durchs Raster: dort mindestens einen breit
      const px = d * 0.0048;
      const size = 0.016 + 0.02 * s + 0.008 * c;
      const col = s > 0.7 ? CINDER_HOT : INFERNO;
      if (ws > 2.4) {
        // im Wind ziehen sie Striche
        // (dicht vor dem Auge wären es Balken quer durchs Bild: dort verblassen sie ganz)
        const len = 0.009 * (ws - 2.4) * par;
        r.add.beam(x, y, z, x - wx * len, y - vy * par * len, z - wz * len, cam.x, cam.y, cam.z, Math.min(Math.max(size * 0.7, px), px * 2), col[0], col[1], col[2], a * clamp((d - 1.3) / 2.6, 0, 1));
      } else r.add.disc(rx, rz, x, y, z, Math.max(size, px * 0.75), col[0], col[1], col[2], a);
    }

    // Glutfegen: im Sturm jagt der Wind Schlieren aus Funken dicht über den Boden
    if (c > 0.12) {
      const ux = Math.cos(this.windA),
        uz = Math.sin(this.windA);
      const sweep = clamp((c - 0.12) * 1.5, 0, 1);
      for (let i = 0; i < CINDER_SWEEP; i++) {
        const s = CINDERS[i * 4 + 2];
        const par = 1.5 + 1.3 * s;
        let x = CINDERS[i * 4 + 1] * box + this.driftX * par - cam.x,
          z = CINDERS[i * 4 + 3] * box + this.driftZ * par - cam.z;
        x = cam.x + (((x % box) + box) % box) - CINDER_R;
        z = cam.z + (((z % box) + box) % box) - CINDER_R;
        const cx = Math.floor(x),
          cz = Math.floor(z);
        if (cx < 0 || cz < 0 || cx >= w || cz >= h) continue;
        const ci = cz * w + cx;
        if (!A.sky[ci] || A.solid[ci]) continue;
        const d = Math.hypot(x - cam.x, z - cam.z);
        // zum Rand des Kastens hin blenden sie aus, damit keine auftaucht oder verschwindet
        const a = (0.16 + 0.3 * s) * sweep * clamp((CINDER_R - d) / 2.5, 0, 1) * clamp(d / 1.2, 0, 1) * (0.7 + 0.3 * Math.sin(time * 11 + i * 2.7));
        if (a <= 0.006) continue;
        const y = A.floor[ci] + 0.04 + 0.16 * s + 0.03 * Math.sin(time * 4 + i);
        const len = (0.5 + 0.8 * s) * (0.5 + 0.6 * sweep);
        const col = i % 3 === 0 ? CINDER_HOT : INFERNO;
        r.add.beam(x, y, z, x - ux * len, y + 0.03, z - uz * len, cam.x, cam.y + 2, cam.z, 0.016 + 0.014 * s, col[0], col[1], col[2], a);
      }
    }

    // ---- Glutbrocken
    const mal = r.rects.hmal;
    for (const m of this.meteors) {
      if (Math.hypot(m.x - cam.x, m.z - cam.z) > 64) continue;
      const fy = m.y + 0.03;
      if (m.t < m.at) {
        // das Mal: ein Ring zieht sich zusammen, die Fläche darin glüht immer heller – und in ihr
        // wächst der Schatten des Brockens
        const k = m.t / m.at;
        const pulse = 0.65 + 0.35 * Math.sin(time * 24 + m.seed);
        r.add.ring(m.x, fy, m.z, m.r * (1.9 - 0.9 * k), 1, 0.4, 0.08, 0.35 + 0.45 * k);
        r.add.floorDisc(m.x, fy - 0.005, m.z, m.r, 1, 0.26, 0.04, (0.1 + 0.36 * k) * pulse);
        r.shadows.floorDisc(m.x, fy - 0.01, m.z, m.r * (0.25 + 0.6 * k), 0, 0, 0, 0.2 + 0.3 * k);
        r.decals.floorQuad(mal, m.x, fy + 0.004, m.z, m.r * 2, m.seed + time * 0.9, WHITE, INFERNO, 0.35 + 0.6 * k, 1);
        const left = m.at - m.t;
        if (left < METEOR_FALL) {
          // er stürzt: ein glühender Brocken, schräg aus dem Himmel, mit einem Schweif aus Feuer
          const q = left / METEOR_FALL,
            tq = Math.min(1, q + 0.17);
          const x = m.x + m.ox * q,
            y = m.y + METEOR_TOP * q,
            z = m.z + m.oz * q;
          const tx = m.x + m.ox * tq,
            ty = m.y + METEOR_TOP * tq,
            tz = m.z + m.oz * tq;
          // der Schweif: am Brocken breit und hell, nach hinten läuft er dünn aus
          const dq = (tq - q) / 5;
          for (let i = 0; i < 5; i++) {
            const q0 = q + dq * i,
              q1 = q + dq * (i + 1.15);
            const f = 1 - i / 5;
            r.add.beam(m.x + m.ox * q0, m.y + 0.35 + METEOR_TOP * q0, m.z + m.oz * q0, m.x + m.ox * q1, m.y + 0.35 + METEOR_TOP * q1, m.z + m.oz * q1, cam.x, cam.y, cam.z, 0.05 + 0.27 * f, 1, 0.28, 0.045, 0.5 * f * f + 0.05);
          }
          r.add.beam(x, y + 0.35, z, m.x + m.ox * (q + dq * 2), m.y + 0.35 + METEOR_TOP * (q + dq * 2), m.z + m.oz * (q + dq * 2), cam.x, cam.y, cam.z, 0.1, 1, 0.72, 0.3, 0.6);
          r.add.disc(rx, rz, x, y + 0.3, z, 0.7, 1, 0.34, 0.06, 0.32);
          r.world.billboard(r.rects['hbrocken' + (Math.floor(time * 12 + m.seed) & 1)], rx, rz, x, y - 0.3, z, 22 / 32, 40 / 32, WHITE, WHITE, 1, 0, 1);
        }
      } else {
        // der Krater glüht nach: eine Stichflamme, die in sich zusammenfällt
        const k = (m.t - m.at) / METEOR_REST;
        const a = (1 - k) * clamp(0.35 + 0.11 * Math.hypot(m.x - cam.x, m.z - cam.z), 0.35, 1);
        r.add.floorDisc(m.x, fy, m.z, m.r * (1 + 0.5 * k), 1, 0.4, 0.07, a * 0.5);
        r.add.beam(m.x, fy, m.z, m.x, m.y + 2.6 * (1 - 0.5 * k), m.z, cam.x, cam.y, cam.z, m.r * 0.5 * (1 - 0.4 * k), 1, 0.26, 0.04, a * 0.32);
        r.add.beam(m.x, fy, m.z, m.x, m.y + 1.7 * (1 - 0.5 * k), m.z, cam.x, cam.y, cam.z, m.r * 0.24, 1, 0.66, 0.26, a * 0.45);
      }
    }

    // ---- Brandherde: drei Flammenzungen über einem glühenden Fleck
    for (const b of this.blazes) {
      if (Math.hypot(b.x - cam.x, b.z - cam.z) > 46) continue;
      const k = Math.min(1, b.t * 5, (b.life - b.t) / 1.2);
      if (k <= 0) continue;
      const fl = 0.85 + 0.15 * Math.sin(time * 17 + b.seed);
      r.add.floorDisc(b.x, b.y + 0.02, b.z, b.r * 1.25, 1, 0.3, 0.05, 0.3 * k * fl);
      for (let i = 0; i < 3; i++) {
        const a = b.seed + i * 2.094;
        const hh = (0.6 + 0.16 * Math.sin(time * 9 + b.seed + i * 2)) * k * (i === 0 ? 1.3 : 1);
        const rect = r.rects['hbrand' + (Math.floor(time * 10 + b.seed + i * 1.3) % 3)];
        r.world.billboard(rect, rx, rz, b.x + Math.cos(a) * b.r * 0.42, b.y, b.z + Math.sin(a) * b.r * 0.42, hh * 1.25, hh, WHITE, WHITE, 1, 0, 1, i === 1);
      }
    }
  }
}
