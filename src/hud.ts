// HUD und Menüs. Alles wird in denselben Niedrig-Auflösungs-Puffer gezeichnet
// wie die Welt und bekommt dadurch Bloom und Röhren-Look gratis dazu.
import { CALL_HOLD, CALL_LEAD } from './game/data/waves';
import { FROST_TIME, type Game } from './game/game';
import { CORES, HOT_LEVEL, LEVEL_COLORS, TWIN_LEVEL, WEAPONS } from './game/data/arms';
import { INFERNO, MARKS, WINE } from './game/data/enemies';
import { PACTS } from './game/data/pacts';
import { MUTATORS, PERKS, type PerkId } from './game/data/perks';
import { FLOOD_TOP } from './game/arena';
import { CANDLE, EYE, FROST, RIME, SOUL } from './game/common';
import { DISCHARGE_LEVEL } from './game/weapons/discharge';
import { AUTO_RANGE } from './game/weapons/gun';
import { TRACK_LOST } from './game/ai/brood';
import { Director } from './game/ai/director';
import { type Deal, Pact } from './game/ai/pact';
import { RIFT } from './game/ai/rifts';
import { FLOORS, floorName, TOWER_HOUSE, TOWER_NAME } from './game/tower';
import { GATE_DUE, GATE_FREE, GATE_SHUT } from './game/mechanics/gates';
import { SEAR_OUT } from './game/mechanics/hell';
import { LASER_COL, TANKS } from './game/mechanics/lab';
import type { Difficulty } from './game/difficulty';
import { UZIS } from './art/uzi';
import { ARSENAL } from './art/arsenal';
import { visorInset } from './art/visor';
import type { Renderer, RGB } from './gfx/renderer';
import { angDiff, clamp } from './core/util';

export type Mode = 'title' | 'playing' | 'paused' | 'choice' | 'dead' | 'settings';

/** Steuerungsarten, für die das Einstellungsmenü eigene Regler hat */
export const DEV_MOUSE = 0,
  DEV_PAD = 1,
  DEV_TOUCH = 2;
const DEVICES = ['MAUS', 'CONTROLLER', 'TOUCH'] as const;

/** Seiten des Einstellungsmenüs */
export const PAGES = ['STEUERUNG', 'BILD', 'SHADER'] as const;
export const PAGE_CONTROLS = 0,
  PAGE_VIEW = 1,
  PAGE_SHADER = 2;

/** Schieberegler des Einstellungsmenüs: Grenzen, Schrittweite, Grundeinstellung und wie der Wert dasteht */
export type SliderId = 'sens' | 'padLook' | 'padDead' | 'touchMove' | 'touchLook' | 'fov' | 'blur';
const mult = (v: number): string => v.toFixed(1);
export const SLIDERS: Record<SliderId, { min: number; max: number; step: number; def: number; fmt: (v: number) => string }> = {
  /** Maus: Drehung je Mausbewegung */
  sens: { min: 0.2, max: 3, step: 0.1, def: 1, fmt: mult },
  /** Controller: Drehgeschwindigkeit des rechten Sticks am Anschlag */
  padLook: { min: 0.2, max: 3, step: 0.1, def: 1, fmt: mult },
  /** Controller: Totzone beider Sticks (Anteil des Ausschlags) */
  padDead: { min: 0.04, max: 0.4, step: 0.02, def: 0.18, fmt: (v) => Math.round(v * 100) + '%' },
  /** Touch: linker Stick – höher = kürzerer Daumenweg bis zum vollen Tempo */
  touchMove: { min: 0.5, max: 2, step: 0.1, def: 1, fmt: mult },
  /** Touch: Drehung je Wischer auf der rechten Seite */
  touchLook: { min: 0.2, max: 3, step: 0.1, def: 1, fmt: mult },
  /** Sichtfeld: senkrechter Blickwinkel in Grad (60 = wie bisher) */
  fov: { min: 50, max: 85, step: 5, def: 60, fmt: (v) => v + '°' },
  /** Bewegungsunschärfe: Stärke (0 = aus, 1 = wie gedacht) */
  blur: { min: 0, max: 1.5, step: 0.25, def: 1, fmt: (v) => (v <= 0 ? 'AUS' : Math.round(v * 100) + '%') },
};

/** Schalter des Einstellungsmenüs (an/aus) */
/** detail: Auflösung der Welt – an = HIGH (480p, Standard), aus = LOW (240p) */
export type FlagId = 'auto' | 'detail' | 'visor' | 'fps' | 'crt' | 'bloom' | 'fringe' | 'grain' | 'vignette';

/**
 * Zeilen des Einstellungsmenüs: die erste ist immer die Reiterleiste der Seiten, die letzte „Zurück“.
 * Steuerung: die Steuerungsart, darunter ihre Regler, dann Auto-Feuer. Bild: Detail (Auflösung), Sichtfeld,
 * Bewegungsunschärfe, Helm-Visier, Bildzeit-Anzeige. Shader: was beim Nachbearbeiten des Bildes an ist.
 */
export type SetRow = 'page' | 'dev' | SliderId | FlagId | 'back';
const DEV_ROWS: readonly (readonly SliderId[])[] = [['sens'], ['padLook', 'padDead'], ['touchLook', 'touchMove']];
export const settingRows = (page: number, dev: number): SetRow[] =>
  page === PAGE_CONTROLS
    ? ['page', 'dev', ...DEV_ROWS[dev], 'auto', 'back']
    : page === PAGE_VIEW
      ? ['page', 'detail', 'fov', 'blur', 'visor', 'fps', 'back']
      : ['page', 'crt', 'bloom', 'fringe', 'grain', 'vignette', 'back'];
/** so viele Zeilen stehen unter der Reiterleiste höchstens – danach richtet sich die Karte mit der Erklärung, damit sie nicht springt */
const SET_MAX_ROWS = Math.max(...[0, 1, 2].flatMap((p) => [0, 1, 2].map((d) => settingRows(p, d).length - 1)));
const isSlider = (row: SetRow): row is SliderId => row in SLIDERS;

export interface Ui {
  mode: Mode;
  clock: number;
  best: number;
  newBest: boolean;
  muted: boolean;
  crt: boolean;
  /** Werte der Schieberegler ... */
  sliders: Record<SliderId, number>;
  /** ... und der Schalter */
  flags: Record<FlagId, boolean>;
  /** Seite des Einstellungsmenüs */
  setPage: number;
  /** feinste Auflösung, die der Bildschirm darstellen kann (Vielfaches von 240 Zeilen) */
  resMax: number;
  /** Steuerungsart, deren Regler das Einstellungsmenü gerade zeigt */
  setDev: number;
  /** Auto-Feuer eingeschaltet */
  autoFire: boolean;
  /** Helm-Visier eingeschaltet (die Einstellung) ... */
  visor: boolean;
  /** ... und ob der Helm gerade im Bild ist: dann rücken die Anzeigen vom Rand ab, ins Glas */
  helm: boolean;
  touch: boolean;
  /** zuletzt wurde ein Gamepad benutzt: Hinweise nennen dessen Knöpfe */
  pad: boolean;
  // ---- Modus Turmsturm
  /** der Turm statt der Arenen: im Titel gewählt, gilt für die laufende Partie */
  tower: boolean;
  /** im gewählten Schwierigkeitsgrad ist der Turm schon bezwungen */
  towerWon: boolean;
  /** der Turm ist bezwungen: das Ergebnis nach der obersten Etage (im Bild des Todes) */
  won: boolean;
  /** so lange steht das Ergebnis schon da (s) */
  overT: number;
  // ---- Arena-Auswahl (Titel und nach dem Tod) – im Turm: die Etage, auf der es losgeht
  /** Anzahl der Arenen */
  arenas: number;
  /** gewählte Arena */
  sel: number;
  selName: string;
  selOpen: boolean;
  /** Bedingung, falls sie noch gesperrt ist, z. B. „SCHAFFE WELLE 8 IM KLOSTERHOF“ */
  selNeed: string;
  selBest: number;
  /** längste überlebte Zeit in der gewählten Arena (s) */
  selTime: number;
  /** gewählter Schwierigkeitsgrad – Bestwert und Zeit oben gelten für ihn */
  diff: Difficulty;
  // ---- Freischaltung in der laufenden Partie
  /** diese Welle muss man schaffen, um die nächste Arena freizuschalten (0 = nichts mehr offen) */
  goal: number;
  goalName: string;
  /** in dieser Partie freigeschaltete Arena ('' = keine) */
  earned: string;
  /** > 0, solange die Meldung dazu eingeblendet wird */
  unlockT: number;
  /** > 0 nach dem Versuch, eine gesperrte Arena zu starten */
  denyT: number;
  /** Segenswahl: markierte Zeile */
  pick: number;
  // ---- Einstellungen
  /** markierte Zeile im Einstellungsmenü */
  setSel: number;
  /** von wo aus das Menü geöffnet wurde – dorthin führt „Zurück“ */
  setFrom: 'title' | 'paused';
  /** markierte Zeile der Pause: 0 = Weiterspielen, 1 = Einstellungen, 2 = Hauptmenü */
  pauseSel: number;
  /** der Zeiger steht über der Zeile „Hauptmenü“ (nach dem Tod) */
  quitHover: boolean;
  /** markierter Eintrag im Hauptmenü des Titels */
  menuSel: number;
  /** der Zeiger steht über der Zeile des Schwierigkeitsgrads (nach dem Tod) */
  diffHover: boolean;
  /** ... bzw. über der Zeile der Arena */
  selHover: boolean;
}

const WHITE: RGB = [1, 1, 1];
const DIM: RGB = [0.55, 0.5, 0.7];
const LAV: RGB = [0.78, 0.72, 0.95];
const YELLOW: RGB = [1, 0.92, 0.35];
const PINK: RGB = [1, 0.3, 0.55];
const MAGENTA: RGB = [1, 0.25, 0.9];
const RED: RGB = [1, 0.2, 0.25];
/** Warnmarke für den Blick des Basilisken */
const GAZE: RGB = [1, 0.6, 0.15];
const INK: RGB = [0.03, 0.01, 0.06];
const OFF: RGB = [0.3, 0.24, 0.42];
const EMBER: RGB = [1, 0.6, 0.2];
const CYAN: RGB = [0.55, 0.95, 1];
const BLOOD: RGB = [1, 0.22, 0.26];
const TIDE_DUE: RGB = [0.45, 0.95, 1];
/** Warnung vor der Gewitterfront: Schwefelgelb */
const VOLT_DUE: RGB = [1, 0.9, 0.35];
/** Warnung vor dem Funkensturm der Hölle */
const CINDER_DUE: RGB = [1, 0.62, 0.22];
/** Warnung vor der Abriegelung des Tech-Labors: Alarmrot, das ins Orange spielt */
const LOCK_DUE: RGB = [1, 0.42, 0.2];
/** Warnung vor der Nebelflut der Nebelklamm: fahles Nebelgrün */
const MIST_DUE: RGB = [0.62, 0.95, 0.86];
/** Schein der Taschenlampe */
const LAMP: RGB = [1, 0.93, 0.7];
/** Glut auf der Haut, kurz vor dem Entflammen */
const WHITE_HOT: RGB = [1, 0.86, 0.5];
/** Seelenlicht: so leuchten die Laternen unter den Dächern der Hölle – und so zeigt das Radar das nächste Dach */
const SHELTER: RGB = [0.46, 0.9, 1];
/** Stand des Eissiegels, solange es noch lädt */
const SEAL_DIM: RGB = [0.36, 0.7, 0.82];
const CURSE: RGB = [1, 0.3, 0.92];
const PANEL: RGB = [0.07, 0.04, 0.13];
/** Turmsturm: das Bernstein seines Schriftzugs – und das Grün des freien Aufzugs */
const TOWER: RGB = [1, 0.72, 0.3];
const LIFT: RGB = [0.4, 1, 0.55];
/** ... und die Schlüsselkarte */
const CARD: RGB = [1, 0.82, 0.35];
/** Titelbild: alles steht in einer Spalte dieser Breite */
const COL_W = 232;
/** Karte der Arena im Titel: Oberkante und Höhe; so breit ist links und rechts die Zone der Pfeile */
const CARD_Y = 60,
  CARD_H = 40,
  CARD_ARROW_W = 44;
/** Segenswahl: Oberkante der ersten Zeile, Zeilenhöhe, Abstand, Breite */
const PICK_Y = 62,
  PICK_H = 33,
  PICK_GAP = 4,
  PICK_W = COL_W;
/** Einstellungen: Reiterleiste der Seiten (Oberkante, Höhe) */
const TAB_Y = 46,
  TAB_H = 11;
/** ... Oberkante der ersten Zeile darunter, Zeilenhöhe, Abstand, Breite */
const SET_Y = 62,
  SET_H = 13,
  SET_GAP = 3,
  SET_W = COL_W;
/** Wertebereich rechts in jeder Zeile: Pfeile und die Leiste der Empfindlichkeit, vom rechten Rand aus gemessen */
const SET_LEFT = 104,
  SET_BAR0 = 91,
  SET_BAR_W = 45;
/** Hauptmenü im Titel: Oberkante der ersten Zeile, Höhe der Zeilen (der Start ist größer), Abstand */
const MENU_Y = 108,
  MENU_GAP = 3;
const MENU_ROW_H = [20, 13, 13, 13] as const;
const menuTop = (i: number): number => {
  let y = MENU_Y;
  for (let k = 0; k < i; k++) y += MENU_ROW_H[k] + MENU_GAP;
  return y;
};
/** Einträge des Hauptmenüs: Spiel starten, Modus (Arenen oder Turm), Schwierigkeitsgrad, Einstellungen */
export const MENU_ITEMS = 4;
export const MENU_START = 0,
  MENU_MODE = 1,
  MENU_DIFF = 2,
  MENU_SETTINGS = 3;
/** Schriftzug und Unterzeile des Titels: Oberkanten */
const TITLE_Y = 10,
  TITLE_SUB_Y = 43;
/** Zeile des Schwierigkeitsgrads: so breit ist rechts der Bereich mit Pfeilen und Name */
const MENU_VALUE_W = 82;
/** Nach dem Tod: Zeilen Nochmal, Arena, Schwierigkeit, Hauptmenü – wie die des Hauptmenüs, nur etwas enger gesetzt */
const DEAD_Y = 156,
  DEAD_GAP = 3,
  DEAD_ROWS = 4,
  DEAD_VALUE_W = 122;
const DEAD_ROW_H = [20, 13, 13, 13] as const;
/** ... die Zeile, die ins Hauptmenü führt */
const DEAD_QUIT = 3;
const deadTop = (i: number): number => {
  let y = DEAD_Y;
  for (let k = 0; k < i; k++) y += DEAD_ROW_H[k] + DEAD_GAP;
  return y;
};
/** Pause: Zeilen Weiterspielen (groß), Einstellungen und Hauptmenü wie im Hauptmenü; darunter die Karte der Segen */
const PAUSE_Y = 62;
export const PAUSE_ROWS = 3;
export const PAUSE_RESUME = 0,
  PAUSE_SETTINGS = 1,
  PAUSE_QUIT = 2;
const PAUSE_GAP = 4;
const PAUSE_ROW_H = [20, 14, 14] as const;
const pauseTop = (i: number): number => {
  let y = PAUSE_Y;
  for (let k = 0; k < i; k++) y += PAUSE_ROW_H[k] + PAUSE_GAP;
  return y;
};
const PAUSE_CARD_Y = pauseTop(PAUSE_ROWS) - PAUSE_GAP + 14;
/** so viele Segen stehen auf der Karte der Pause mit Namen, mehr nur als Symbole */
const PAUSE_NAMED = 8;
/** Oberkante der ersten Zeile der Fußzeile (Pause, Einstellungen, Titel) */
const FOOT_Y = 197;
const FOOT_W = 344;
const tmpL: [number, number, number] = [1, 1, 1];

export const mmss = (t: number): string => {
  const m = Math.floor(t / 60),
    s = Math.floor(t % 60);
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
};

function dim(r: Renderer): void {
  for (let y = 0; y < r.H; y += 64) for (let x = 0; x < r.W; x += 64) r.hud.sprite2d('dither', x, y);
}

function title(r: Renderer, text: string, y: number, scale: number, a: RGB, b: RGB, clock: number): void {
  const cx = r.W / 2;
  const wob = Math.round(Math.sin(clock * 2.2) * 1.2);
  // dunkler Schlagschatten, farbige Kante, heller Schriftzug
  r.hud.text(text, cx + scale + wob, y + scale, scale, [0.04, 0.01, 0.08], 0.5, 0, false);
  r.hud.text(text, cx + scale * 0.4 + wob, y + scale * 0.4, scale, b, 0.5, 0.25, false);
  r.hud.text(text, cx, y, scale, a, 0.5, 0.3, false);
}

/**
 * Trifft ein Klick/Tap einen der Pfeile der Arena-Auswahl? (fx, fy) in Anteilen des Bildes.
 * Liefert -1 (vorherige), 1 (nächste) oder 0.
 */
export function selectorHit(W: number, H: number, fx: number, fy: number, mode: Mode): number {
  if (mode !== 'title' && mode !== 'dead') return 0;
  const x = fx * W,
    y = fy * H;
  if (mode === 'title') {
    // im Titel: die äußeren Streifen der Karte, in denen die Pfeile stehen
    if (y < CARD_Y - 2 || y > CARD_Y + CARD_H + 2) return 0;
    const d = x - W / 2;
    if (Math.abs(d) > COL_W / 2 + 6 || Math.abs(d) < COL_W / 2 - CARD_ARROW_W) return 0;
    return d < 0 ? -1 : 1;
  }
  return deadRowHit(W, x, y, 1);
}

/** Nach dem Tod: trifft (x, y) die Zeile row (1 = Arena, 2 = Schwierigkeit, 3 = Hauptmenü)? Links auf dem Pfeil -1, sonst 1, daneben 0. */
function deadRowHit(W: number, x: number, y: number, row: number): number {
  const y0 = deadTop(row);
  if (y < y0 - DEAD_GAP / 2 || y >= y0 + DEAD_ROW_H[row] + DEAD_GAP / 2 || Math.abs(x - W / 2) > COL_W / 2 + 2) return 0;
  if (row === DEAD_QUIT) return 1;
  const vx = Math.round(W / 2 - COL_W / 2) + COL_W - DEAD_VALUE_W;
  return x >= vx - 6 && x < vx + 14 ? -1 : 1;
}

/**
 * Trifft ein Klick/Tap die Wahl des Schwierigkeitsgrads? Im Titel ist das die zweite Zeile des
 * Hauptmenüs, nach dem Tod eine eigene Zeile unter der Arena-Auswahl. Liefert -1 (leichter),
 * 1 (härter) oder 0.
 */
export function diffHit(W: number, H: number, fx: number, fy: number, mode: Mode): number {
  const x = fx * W,
    y = fy * H;
  if (mode === 'title') {
    if (menuHit(W, H, fx, fy) !== MENU_DIFF) return 0;
    // links vom Namen: leichter; auf dem Namen, rechts davon oder auf der Beschriftung: härter
    const x1 = Math.round(W / 2 - COL_W / 2) + COL_W;
    return x >= x1 - MENU_VALUE_W - 6 && x < x1 - MENU_VALUE_W + 14 ? -1 : 1;
  }
  if (mode !== 'dead') return 0;
  return deadRowHit(W, x, y, 2);
}

/** Trifft ein Klick/Tap einen Eintrag des Hauptmenüs im Titel? Liefert seine Nummer oder -1. */
export function menuHit(W: number, H: number, fx: number, fy: number): number {
  const x = fx * W,
    y = fy * H;
  if (Math.abs(x - W / 2) > COL_W / 2 + 2) return -1;
  for (let i = 0; i < MENU_ITEMS; i++) {
    const y0 = menuTop(i);
    if (y >= y0 - MENU_GAP / 2 && y < y0 + MENU_ROW_H[i] + MENU_GAP / 2) return i;
  }
  return -1;
}

/** Trifft ein Klick/Tap eine Zeile der Pause? Liefert ihre Nummer (PAUSE_RESUME …) oder -1. */
export function pauseHit(W: number, H: number, fx: number, fy: number): number {
  const x = fx * W,
    y = fy * H;
  if (Math.abs(x - W / 2) > COL_W / 2 + 2) return -1;
  for (let i = 0; i < PAUSE_ROWS; i++) {
    const y0 = pauseTop(i);
    if (y >= y0 - PAUSE_GAP / 2 && y < y0 + PAUSE_ROW_H[i] + PAUSE_GAP / 2) return i;
  }
  return -1;
}

/** Liegt (fx, fy) auf dem Knopf „Einstellungen“ in der Pause? */
export function settingsButtonHit(W: number, H: number, fx: number, fy: number, mode: Mode): boolean {
  return mode === 'paused' && pauseHit(W, H, fx, fy) === PAUSE_SETTINGS;
}

/** Liegt (fx, fy) auf der Zeile „Hauptmenü“ – in der Pause oder nach dem Tod? */
export function quitHit(W: number, H: number, fx: number, fy: number, mode: Mode): boolean {
  if (mode === 'paused') return pauseHit(W, H, fx, fy) === PAUSE_QUIT;
  if (mode === 'dead') return deadRowHit(W, fx * W, fy * H, DEAD_QUIT) !== 0;
  return false;
}

/** Reiter i der Leiste im Einstellungsmenü: linke Kante und Breite (alle gleich breit, mit Fuge) */
const tabBox = (W: number, i: number): [number, number] => {
  const w = Math.floor((SET_W - 2 * 4) / PAGES.length);
  return [Math.round(W / 2 - SET_W / 2) + i * (w + 4), w];
};

/** Zeile i (ab 1, unter der Reiterleiste) des Einstellungsmenüs: Oberkante */
const setTop = (i: number): number => SET_Y + (i - 1) * (SET_H + SET_GAP);

/**
 * Trifft ein Klick/Tap eine Zeile des Einstellungsmenüs (mit diesen Zeilen)? row = Zeile (-1 = keine; 0 =
 * Reiterleiste, dann ist tab der getroffene Reiter), dir = -1/1 auf einem der Pfeile, bar = Stelle auf der
 * Leiste eines Schiebereglers (0..1, sonst -1).
 */
export function settingsHit(W: number, H: number, fx: number, fy: number, rows: readonly SetRow[]): { row: number; dir: number; bar: number; tab: number } {
  const x = fx * W,
    y = fy * H;
  const x1 = Math.round(W / 2 - SET_W / 2) + SET_W;
  const out = { row: -1, dir: 0, bar: -1, tab: -1 };
  if (Math.abs(x - W / 2) > SET_W / 2 + 2) return out;
  if (y >= TAB_Y - 2 && y < TAB_Y + TAB_H + 2) {
    out.row = 0;
    for (let i = 0; i < PAGES.length; i++) {
      const [tx, tw] = tabBox(W, i);
      if (x >= tx - 2 && x < tx + tw + 2) out.tab = i;
    }
    return out;
  }
  for (let i = 1; i < rows.length; i++) {
    const y0 = setTop(i);
    if (y < y0 - SET_GAP / 2 || y >= y0 + SET_H + SET_GAP / 2) continue;
    out.row = i;
    if (rows[i] === 'back') break;
    if (x >= x1 - SET_LEFT - 6 && x < x1 - SET_BAR0 - 1) out.dir = -1;
    else if (x >= x1 - 18) out.dir = 1;
    else if (isSlider(rows[i]) && x >= x1 - SET_BAR0 - 1 && x <= x1 - SET_BAR0 + SET_BAR_W + 1) out.bar = Math.min(1, Math.max(0, (x - (x1 - SET_BAR0)) / SET_BAR_W));
    break;
  }
  return out;
}

/** Rahmen mit Füllung: 1 Pixel Kante außen herum */
function box(r: Renderer, x: number, y: number, w: number, h: number, edge: RGB, inner: RGB, glow = 0): void {
  r.hud.fill(x - 1, y - 1, w + 2, h + 2, edge, glow);
  r.hud.fill(x, y, w, h, inner);
}

/** Eine Zeile aus Paaren „Taste Wirkung“: die Taste hell, die Wirkung matt; zentriert um cx. */
function keyLine(r: Renderer, pairs: readonly (readonly [string, string, RGB?])[], cx: number, y: number, key: RGB = LAV, act: RGB = DIM): void {
  const hud = r.hud;
  const SP = 16;
  let w = -SP;
  for (const [k, a] of pairs) w += hud.textWidth(k) + 6 + hud.textWidth(a) + SP;
  let x = Math.round(cx - w / 2);
  for (const [k, a, c] of pairs) {
    hud.text(k, x, y, 1, key);
    x += hud.textWidth(k) + 6;
    hud.text(a, x, y, 1, c ?? act);
    x += hud.textWidth(a) + SP;
  }
}

/**
 * Karte der Arena im Titel: oben auf der Kante ein Reiter mit der Nummer, darin der Name zwischen zwei
 * Pfeilen und darunter die Bestwerte im gewählten Schwierigkeitsgrad bzw. die Bedingung zum Freischalten.
 */
function arenaCard(r: Renderer, ui: Ui): void {
  const hud = r.hud;
  const cx = r.W / 2;
  const x0 = Math.round(cx - COL_W / 2),
    x1 = x0 + COL_W;
  const y = CARD_Y;
  const warn = !ui.selOpen && ui.denyT > 0 && Math.floor(ui.clock * 14) & 1;
  const edge: RGB = ui.selOpen ? OFF : warn ? RED : [0.45, 0.1, 0.2];
  box(r, x0, y, COL_W, CARD_H, edge, PANEL);
  // Reiter: sitzt mittig auf der Oberkante
  cardTab(r, cx, y, [[ui.tower ? 'START: ' + floorName(FLOORS[ui.sel].tower!.no) : 'ARENA ' + (ui.sel + 1) + ' VON ' + ui.arenas, DIM]], edge);
  // Name samt Pfeilen
  const ny = y + 10;
  hud.text(ui.selName, cx, ny, 2, ui.selOpen ? YELLOW : LAV, 0.5, ui.selOpen ? 0.4 : 0);
  if (ui.arenas > 1) {
    // die Pfeile wippen, damit man sie als Schaltflächen erkennt
    const nudge = Math.round(Math.sin(ui.clock * 5) * 1.5);
    hud.text('<', x0 + 8 - nudge, ny, 2, WHITE, 0, 0.5);
    hud.text('>', x1 - 17 + nudge, ny, 2, WHITE, 0, 0.5);
  }
  const sy = y + CARD_H - 12;
  if (!ui.selOpen) {
    const col: RGB = warn ? WHITE : PINK;
    const w = hud.textWidth(ui.selNeed) + 13;
    hud.sprite2d('lock', cx - w / 2, sy - 1, 1, col, 0.4);
    hud.text(ui.selNeed, cx - w / 2 + 13, sy, 1, col, 0, 0.3);
  } else if (ui.tower && (ui.selBest > 0 || ui.towerWon)) {
    // Turmsturm: der Bestwert gilt dem ganzen Turm – und ob er in dieser Stufe schon bezwungen ist
    keyLine(r, [['BESTWERT', '' + ui.selBest], ['TURM', ui.towerWon ? 'BEZWUNGEN' : 'NOCH BESETZT', ui.towerWon ? LIFT : LAV]], cx, sy, DIM, LAV);
  } else if (ui.selBest > 0 || ui.selTime > 0) {
    keyLine(r, [['BESTWERT', '' + ui.selBest], ['ZEIT', mmss(ui.selTime)]], cx, sy, DIM, LAV);
  } else {
    hud.text('NOCH NICHT GESPIELT', cx, sy, 1, DIM, 0.5);
  }
}

/**
 * Hauptmenü im Titel: Spiel starten (bei gesperrter Arena das Schloss), Schwierigkeitsgrad und
 * Einstellungen. Alle Zeilen sind gleich breit; der Start ist höher und trägt die große Schrift.
 * Die markierte Zeile leuchtet, außen neben ihr wippen zwei Zeiger. Darunter steht, was die
 * markierte Stufe bedeutet – sonst, wie man sich im Menü bewegt.
 */
function mainMenu(r: Renderer, ui: Ui): void {
  const hud = r.hud;
  const cx = r.W / 2;
  const x0 = Math.round(cx - COL_W / 2),
    x1 = x0 + COL_W;
  const nudge = Math.round(Math.sin(ui.clock * 6) * 1.5);
  for (let i = 0; i < MENU_ITEMS; i++) {
    const y = menuTop(i),
      h = MENU_ROW_H[i];
    const on = i === ui.menuSel;
    const locked = i === MENU_START && !ui.selOpen;
    const warn = locked && ui.denyT > 0 && Math.floor(ui.clock * 14) & 1;
    const accent: RGB = locked ? RED : CYAN;
    const glow = on ? 0.55 + 0.25 * Math.sin(ui.clock * 7) : 0;
    box(r, x0, y, COL_W, h, on ? accent : OFF, on ? (locked ? [0.16, 0.03, 0.06] : [0.06, 0.1, 0.16]) : PANEL, glow);
    const ty = y + Math.round((h - 7) / 2);
    if (on) {
      hud.text('>', x0 - 10 + nudge, ty, 1, accent, 0, 0.5);
      hud.text('<', x1 + 5 - nudge, ty, 1, accent, 0, 0.5);
    }
    const label: RGB = on ? WHITE : LAV;
    if (i === MENU_START) {
      const text = locked ? 'GESPERRT' : 'SPIEL STARTEN';
      const col: RGB = locked ? (warn ? WHITE : on ? RED : PINK) : on ? YELLOW : LAV;
      hud.text(text, cx, y + 3, 2, col, 0.5, on ? 0.5 : 0);
      if (locked) {
        const w = hud.textWidth(text, 2);
        hud.sprite2d('lock', cx - w / 2 - 14, y + 5, 1, col, 0.4);
        hud.sprite2d('lock', cx + w / 2 + 6, y + 5, 1, col, 0.4);
      }
    } else if (i === MENU_MODE) {
      // links die Beschriftung, rechts der Modus zwischen seinen Pfeilen
      hud.text('MODUS', x0 + 10, ty, 1, label, 0, on ? 0.3 : 0);
      const vx = x1 - MENU_VALUE_W;
      const n = on ? nudge : 0;
      hud.text('<', vx - n, ty, 1, on ? WHITE : DIM, 0, on ? 0.5 : 0);
      hud.text('>', x1 - 15 + n, ty, 1, on ? WHITE : DIM, 0, on ? 0.5 : 0);
      hud.text(ui.tower ? TOWER_NAME : 'ARENEN', (vx + 5 + x1 - 15) / 2, ty, 1, ui.tower ? TOWER : CYAN, 0.5, on ? 0.6 : 0.3);
    } else if (i === MENU_DIFF) {
      // links die Beschriftung, rechts der Name in der Farbe der Stufe zwischen seinen Pfeilen
      const d = ui.diff;
      hud.text('SCHWIERIGKEIT', x0 + 10, ty, 1, label, 0, on ? 0.3 : 0);
      const vx = x1 - MENU_VALUE_W;
      const n = on ? nudge : 0;
      hud.text('<', vx - n, ty, 1, on ? WHITE : DIM, 0, on ? 0.5 : 0);
      hud.text('>', x1 - 15 + n, ty, 1, on ? WHITE : DIM, 0, on ? 0.5 : 0);
      hud.text(d.name, (vx + 5 + x1 - 15) / 2, ty, 1, d.col, 0.5, on ? 0.6 : 0.3);
    } else {
      hud.text('EINSTELLUNGEN', x0 + 10, ty, 1, label, 0, on ? 0.3 : 0);
      const key = ui.touch ? '' : ui.pad ? 'Y' : '[O]';
      if (key) hud.text(key, x1 - 10, ty, 1, on ? LAV : OFF, 1);
    }
  }
  const hy = menuTop(MENU_ITEMS) + 2;
  if (ui.menuSel === MENU_DIFF) hud.text(ui.diff.desc, cx, hy, 1, ui.diff.col, 0.5, 0.3);
  else if (ui.menuSel === MENU_MODE) hud.text(ui.tower ? 'TESTMODUS: ETAGE FÜR ETAGE DURCH DEN ' + TOWER_HOUSE : 'WELLE UM WELLE IN DEN ARENEN DER GRUFT', cx, hy, 1, ui.tower ? TOWER : CYAN, 0.5, 0.3);
  else if (ui.touch) hud.text('ANTIPPEN ZUM AUSWÄHLEN', cx, hy, 1, DIM, 0.5);
  else keyLine(r, [[ui.pad ? 'STEUERKREUZ' : 'PFEILE', ui.tower ? 'WÄHLEN UND ETAGE' : 'WÄHLEN UND ARENA'], [ui.pad ? 'A' : 'ENTER', 'OK']], cx, hy);
}

/** Unterzeile unter einem Schriftzug: Textstücke in eigenen Farben zwischen zwei feinen Linien, so breit wie die Spalte. */
function tagline(r: Renderer, parts: readonly (readonly [string, RGB])[], y: number): void {
  const hud = r.hud;
  const cx = r.W / 2;
  const x0 = Math.round(cx - COL_W / 2);
  let w = -6;
  for (const [t] of parts) w += hud.textWidth(t) + 6;
  let x = Math.round(cx - w / 2);
  for (const [t, c] of parts) {
    hud.text(t, x, y, 1, c);
    x += hud.textWidth(t) + 6;
  }
  const lw = Math.round((COL_W - w) / 2) - 8;
  if (lw < 4) return;
  hud.fill(x0, y + 3, lw, 1, MAGENTA, 0.4);
  hud.fill(x0 + COL_W - lw, y + 3, lw, 1, MAGENTA, 0.4);
}

/** Fußzeile unter einer feinen Linie: Zeilen aus Taste/Wirkung-Paaren; eine Zeile mit Abstand davor bekommt null davor. */
function footer(r: Renderer, lines: readonly (readonly (readonly [string, string])[] | null)[]): void {
  const cx = r.W / 2;
  r.hud.fill(Math.round(cx - COL_W / 2), FOOT_Y - 6, COL_W, 1, OFF);
  let y = FOOT_Y;
  for (const l of lines) {
    if (l === null) {
      y += 5;
      continue;
    }
    keyLine(r, l, cx, y);
    y += 10;
  }
}

/** Die Schalter, die überall gelten (nur mit Tastatur) */
const toggles = (ui: Ui): [string, string][] => [
  ['M', 'TON ' + (ui.muted ? 'AUS' : 'AN')],
  ['C', 'CRT ' + (ui.crt ? 'AN' : 'AUS')],
  ['F', 'VOLLBILD'],
];

/**
 * Pause: Schriftzug, darunter Arena und Schwierigkeit der Partie; die Zeilen Weiterspielen und
 * Einstellungen wie im Hauptmenü, darunter eine Karte mit den Segen der Partie und unten die Steuerung.
 */
function drawPause(r: Renderer, g: Game, ui: Ui): void {
  const hud = r.hud;
  const cx = r.W / 2;
  const x0 = Math.round(cx - COL_W / 2),
    x1 = x0 + COL_W;
  // zweimal: das Spiel tritt weiter zurück als im Titel
  dim(r);
  dim(r);
  title(r, 'PAUSE', 14, 4, WHITE, [0.85, 0.12, 0.75], ui.clock);
  tagline(r, [[g.arena.def.name, LAV], ['-', DIM], [g.diff.name, g.diff.col]], 48);
  const nudge = Math.round(Math.sin(ui.clock * 6) * 1.5);
  // Weiterspielen (ein Klick irgendwohin genügt), Einstellungen, Hauptmenü – die markierte Zeile leuchtet
  for (let i = 0; i < PAUSE_ROWS; i++) {
    const y = pauseTop(i),
      h = PAUSE_ROW_H[i];
    const ty = y + Math.round((h - 7) / 2);
    const on = i === ui.pauseSel;
    box(r, x0, y, COL_W, h, on ? CYAN : OFF, on ? [0.06, 0.1, 0.16] : PANEL, on ? 0.55 + 0.25 * Math.sin(ui.clock * 7) : 0);
    if (on) {
      hud.text('>', x0 - 10 + nudge, ty, 1, CYAN, 0, 0.5);
      hud.text('<', x1 + 5 - nudge, ty, 1, CYAN, 0, 0.5);
    }
    if (i === PAUSE_RESUME) {
      const key = ui.touch ? '' : ui.pad ? 'START' : '[P]';
      // die Schrift steht in der Mitte – und rückt nach links, wenn die Taste daneben ihr zu nahe käme
      const room = x1 - 18 - hud.textWidth(key) - hud.textWidth('WEITERSPIELEN', 2) / 2;
      hud.text('WEITERSPIELEN', Math.min(cx, room), y + 3, 2, on ? YELLOW : LAV, 0.5, on ? 0.5 : 0);
      if (key) hud.text(key, x1 - 10, ty, 1, on ? LAV : OFF, 1);
      continue;
    }
    hud.text(i === PAUSE_SETTINGS ? 'EINSTELLUNGEN' : 'HAUPTMENÜ', x0 + 10, ty, 1, on ? WHITE : LAV, 0, on ? 0.3 : 0);
    const key = ui.touch ? '' : i === PAUSE_SETTINGS ? (ui.pad ? 'Y' : '[O]') : ui.pad ? '' : '[Q]';
    if (key) hud.text(key, x1 - 10, ty, 1, on ? LAV : OFF, 1);
  }
  // Karte mit den Segen der Partie: bis acht mit Namen in zwei Spalten, mehr nur als Symbole
  const n = g.perkList.length;
  const cy = PAUSE_CARD_Y;
  const rows = Math.ceil(n / 2);
  const ch = n === 0 ? 22 : n <= PAUSE_NAMED ? 9 + rows * 11 + 1 : 26;
  box(r, x0, cy, COL_W, ch, OFF, PANEL);
  // (im Turm gibt es keine Seelenschale: dort wählt man im Aufzug)
  const what = ui.tower ? 'VERSTÄRKUNG' : 'SEGEN';
  cardTab(r, cx, cy, n > 0 ? [[what, DIM], ['' + n, LAV]] : [[what, DIM]], OFF);
  if (n === 0) hud.text(ui.tower ? 'IM AUFZUG WÄHLST DU EINE VERSTÄRKUNG' : 'KILLS FÜLLEN DIE SEELENSCHALE', cx, cy + 9, 1, DIM, 0.5);
  else if (n > PAUSE_NAMED) perkRow(r, g, cx, cy + 9, 16, true);
  else {
    g.perkList.forEach((id, i) => {
      const p = PERKS[id];
      const px = i % 2 ? cx + 6 : x0 + 12,
        py = cy + 9 + Math.floor(i / 2) * 11;
      // ein verbrauchter Phönix bleibt als Asche stehen
      const spent = id === 'phoenix' && g.phoenixUsed;
      hud.sprite2d('perk_' + id, px + 1, py + 1, 1, INK);
      hud.sprite2d('perk_' + id, px, py, 1, spent ? OFF : p.col, spent ? 0 : 0.35);
      hud.text(p.name, px + 13, py + 1, 1, spent ? OFF : p.col, 0, 0.15);
      if (g.perks[id] > 1) hud.text('x' + g.perks[id], px + 14 + hud.textWidth(p.name) + 4, py + 1, 1, DIM);
    });
  }
  // unten die Steuerung, die man im Eifer vergisst, und die Schalter
  const dl = 'ENTLADUNG AB x' + DISCHARGE_LEVEL;
  if (ui.touch) footer(r, [[['KNOPF RECHTS', dl]], [['KNOPF DARUNTER', 'SPRUNG'], ['ANZEIGE ANTIPPEN', 'WAFFE']]]);
  else if (ui.pad) footer(r, [[['B / RB', dl]], [['A / LB', 'SPRUNG'], ['RT', 'FEUERN'], ['STICK-KLICK', 'WAFFE']], null, toggles(ui)]);
  else footer(r, [[['RECHTSKLICK / LEERTASTE', dl]], [['SHIFT / MITTLERE MAUSTASTE', 'SPRUNG'], ['TAB', 'WAFFE']], null, toggles(ui)]);
}

/** Eine Karte zur Wahl: Symbol (falls es eins gibt), Name, Wirkung und rechts oben ein kurzer Zusatz */
interface Pick {
  name: string;
  desc: string;
  col: RGB;
  icon?: string;
  note?: string;
  /** Farbe des Zusatzes (sonst: matt, auf der markierten Karte deren Farbe) */
  noteCol?: RGB;
}

/**
 * Die Karten einer Wahl untereinander in Spaltenbreite, die markierte leuchtet in ihrer Farbe. Darunter, wie man wählt.
 * Liefert die Zeile, in der das steht.
 */
function pickCards(r: Renderer, ui: Ui, cards: readonly Pick[], touchHint: string): number {
  const hud = r.hud;
  const cx = r.W / 2;
  const x0 = Math.round(cx - PICK_W / 2),
    x1 = x0 + PICK_W;
  const nudge = Math.round(Math.sin(ui.clock * 6) * 1.5);
  cards.forEach((p, i) => {
    const y = PICK_Y + i * (PICK_H + PICK_GAP);
    const on = i === ui.pick;
    const glow = on ? 0.55 + 0.25 * Math.sin(ui.clock * 7) : 0;
    // Rahmen in der Farbe der Karte, die markierte leuchtet und trägt außen die Zeiger
    box(r, x0, y, PICK_W, PICK_H, on ? p.col : OFF, on ? [p.col[0] * 0.16 + 0.03, p.col[1] * 0.16 + 0.02, p.col[2] * 0.16 + 0.05] : PANEL, glow);
    if (on) {
      hud.text('>', x0 - 10 + nudge, y + 13, 1, p.col, 0, 0.5);
      hud.text('<', x1 + 5 - nudge, y + 13, 1, p.col, 0, 0.5);
    }
    const tx = x0 + (p.icon ? 30 : 8);
    if (p.icon) {
      hud.sprite2d(p.icon, x0 + 7, y + 8, 2, INK);
      hud.sprite2d(p.icon, x0 + 6, y + 7, 2, p.col, on ? 0.7 : 0.25);
    }
    hud.text(p.name, tx, y + 5, 2, on ? WHITE : p.col, 0, on ? 0.4 : 0.15);
    hud.text(p.desc, tx, y + 22, 1, on ? LAV : DIM);
    if (p.note) hud.text(p.note, x1 - 6, y + 5, 1, p.noteCol ?? (on ? p.col : DIM), 1);
  });
  const yh = PICK_Y + cards.length * (PICK_H + PICK_GAP) + 2;
  if (ui.touch) hud.text(touchHint, cx, yh, 1, DIM, 0.5);
  else if (ui.pad) keyLine(r, [['STICK', 'WÄHLEN'], ['A', 'NEHMEN']], cx, yh);
  else keyLine(r, [['MAUS', 'WÄHLEN'], ['KLICK', 'NEHMEN'], ['1 2 3', 'DIREKT']], cx, yh);
  return yh;
}

/** Am Altar gerufen: unter welchem Pakt soll die Welle kommen? Zuerst: unter keinem. Rechts oben steht der Lohn. */
function drawPact(r: Renderer, g: Game, ui: Ui, offer: readonly Deal[]): void {
  dim(r);
  dim(r);
  title(r, 'PAKT', 14, 4, WHITE, [0.95, 0.55, 0.1], ui.clock);
  const wave = g.wave + 1;
  tagline(r, Director.lordWave(wave) ? [['WELLE ' + wave, LAV], ['MIT FÜRST', BLOOD]] : [['WELLE ' + wave + ' IST GERUFEN', LAV]], 48);
  const cards: Pick[] = [{ name: 'OHNE PAKT', desc: 'DIE WELLE KOMMT, WIE SIE IST', col: CYAN }];
  for (const d of offer) {
    const p = PACTS[d.id];
    cards.push({ name: p.name, desc: p.desc, col: p.col, note: '+ ' + Pact.wage(d), noteCol: YELLOW });
  }
  pickCards(r, ui, cards, 'ANTIPPEN ZUM WÄHLEN');
}

/**
 * Segenswahl: Schriftzug, darunter woher der Segen kommt; bis zu drei Karten (bei mehrstufigen Segen mit der Stufe).
 * Darunter eine Karte mit den Segen, die man schon hat.
 */
function drawChoice(r: Renderer, g: Game, ui: Ui, choice: readonly PerkId[]): void {
  const cx = r.W / 2;
  const x0 = Math.round(cx - PICK_W / 2);
  dim(r);
  dim(r);
  if (g.choiceWhy === 'lift') title(r, 'VERSTÄRKUNG', 17, 3, WHITE, [0.9, 0.34, 0.08], ui.clock);
  else title(r, 'SEGEN', 14, 4, WHITE, [0.85, 0.12, 0.75], ui.clock);
  // woher der Segen kommt: vom gefallenen Fürsten, aus der vollen Seelenschale oder aus einem Pakt – im Turm: aus dem Aufzug
  if (g.choiceWhy === 'lift') tagline(r, [['DER AUFZUG FÄHRT - NÄCHSTER HALT:', LAV], [floorName((g.tower.floor?.no ?? 0) + 1), TOWER]], 48);
  else if (g.choiceWhy === 'altar') tagline(r, [['DIE SEELENSCHALE IST VOLL', SOUL]], 48);
  else if (g.choiceWhy === 'pact') tagline(r, [['DER PAKT IST ERFÜLLT', YELLOW]], 48);
  else tagline(r, [[g.lord.name, g.lord.col], ['IST GEFALLEN', LAV]], 48);
  const cards = choice.map((id): Pick => {
    const p = PERKS[id];
    // mehrstufige Segen zeigen, die wievielte Stufe das wäre
    return { name: p.name, desc: p.desc, col: p.col, icon: 'perk_' + id, note: p.max > 1 ? g.perks[id] + 1 + '/' + p.max : undefined };
  });
  const yh = pickCards(r, ui, cards, 'SEGEN ANTIPPEN ZUM NEHMEN');
  // die Segen, die man schon hat
  if (g.perkList.length > 0) {
    const cy = yh + 16;
    box(r, x0, cy, PICK_W, 24, OFF, PANEL);
    cardTab(r, cx, cy, [['BISHER', DIM], ['' + g.perkList.length, LAV]], OFF);
    perkRow(r, g, cx, cy + 8, 16, true);
  }
}

/** Beschriftung jeder Zeile des Einstellungsmenüs */
const SET_NAMES: Record<Exclude<SetRow, 'back'>, string> = {
  page: 'SEITE',
  dev: 'GERÄT',
  sens: 'EMPFINDLICHKEIT',
  padLook: 'BLICK (R-STICK)',
  padDead: 'TOTZONE',
  touchLook: 'ZIELEN (RECHTS)',
  touchMove: 'LAUFEN (LINKS)',
  auto: 'AUTO-FEUER',
  detail: 'DETAIL',
  fov: 'SICHTFELD',
  blur: 'UNSCHÄRFE',
  visor: 'HELM-VISIER',
  fps: 'BILDZEIT',
  crt: 'CRT-RÖHRE',
  bloom: 'LEUCHTEN (BLOOM)',
  fringe: 'FARBSÄUME',
  grain: 'KÖRNUNG',
  vignette: 'VIGNETTE',
};

/** Erklärung zur markierten Zeile: höchstens zwei Zeilen */
function settingHelp(row: SetRow, ui: Ui): string[] {
  const keys = !ui.touch && !ui.pad;
  switch (row) {
    case 'page':
      return ['DREI SEITEN: STEUERUNG, BILD, SHADER', ui.touch ? 'REITER ANTIPPEN ZUM WECHSELN' : ui.pad ? 'STEUERKREUZ LINKS/RECHTS WECHSELT' : 'A/D ODER KLICK WECHSELT DIE SEITE'];
    case 'dev':
      return ['FÜR WELCHES GERÄT DIE REGLER DARUNTER', 'GELTEN: MAUS, CONTROLLER ODER TOUCH'];
    case 'sens':
      return ['WIE WEIT SICH DER BLICK DREHT,', 'JE STRECKE, DIE DIE MAUS FÄHRT'];
    case 'padLook':
      return ['WIE SCHNELL SICH DER BLICK DREHT,', 'WENN DER RECHTE STICK AM ANSCHLAG IST'];
    case 'padDead':
      return ['SO WEIT BLEIBEN DIE STICKS STUMM -', 'MEHR, WENN DER BLICK SELBST WANDERT'];
    case 'touchLook':
      return ['WIE WEIT SICH DER BLICK DREHT, JE', 'WISCHER AUF DER RECHTEN BILDHÄLFTE'];
    case 'touchMove':
      return ['WIE EMPFINDLICH DER STICK LINKS IST:', 'HÖHER = KÜRZERER WEG ZUM VOLLTEMPO'];
    case 'auto':
      return ['FEUERT VON SELBST, SOBALD EIN MONSTER', 'IM FADENKREUZ IST (BIS ' + AUTO_RANGE + ' SCHRITT)'];
    case 'detail':
      return [
        'WIE FEIN DIE WELT GEZEICHNET WIRD:',
        ui.flags.detail && ui.resMax < 2 ? 'DIESER BILDSCHIRM SCHAFFT NUR 240P' : 'LOW = 240P, HIGH = 480P (STANDARD)',
      ];
    case 'fov':
      return ['WIE VIEL VON DER WELT INS BILD PASST', 'STANDARD: ' + SLIDERS.fov.def + '° (WIE BISHER)'];
    case 'blur':
      return ['BEWEGUNGSUNSCHÄRFE BEIM DREHEN,', 'LAUFEN UND FALLEN - MIT UND OHNE VISIER'];
    case 'visor':
      return ['MASKE VOR DEN AUGEN: GEWÖLBTES GLAS,', keys ? 'ANZEIGEN IM VISIER, BLUT - TASTE V' : 'ANZEIGEN IM VISIER, BLUT AM GLAS'];
    case 'fps':
      return ['BILDER JE SEKUNDE UND BILDZEIT IN MS', 'LINKS AM RAND, MIT CPU, GPU, LICHTERN'];
    case 'crt':
      return ['ALTE BILDRÖHRE: GEWÖLBTES BILD,', keys ? 'BILDZEILEN, LOCHMASKE - TASTE C' : 'BILDZEILEN UND LOCHMASKE'];
    case 'bloom':
      return ['HELLES STRAHLT ÜBER SEINEN RAND:', 'NEON, FEUER, MÜNDUNGSFEUER'];
    case 'fringe':
      return ['FARBSÄUME ZUM BILDRAND HIN,', 'STÄRKER BEI TREFFERN UND IM RAUSCH'];
    case 'grain':
      return ['FEINES RAUSCHEN ÜBER DEM GANZEN', 'BILD, WIE AUF ALTEM FILM'];
    case 'vignette':
      return ['DUNKLE ECKEN UND RÄNDER:', 'SIE LENKEN DEN BLICK IN DIE MITTE'];
    case 'back':
      return ['ALLES WIRD IM BROWSER GEMERKT', ui.setFrom === 'paused' ? 'ES GEHT WEITER, WO DU AUFGEHÖRT HAST' : 'ZURÜCK INS HAUPTMENÜ'];
  }
}

/**
 * Das Einstellungsmenü: unter dem Schriftzug die Reiter der Seiten (Steuerung, Bild, Shader), darunter
 * die Zeilen der gewählten Seite und eine Karte mit der Erklärung zur markierten Zeile.
 */
function drawSettings(r: Renderer, ui: Ui): void {
  const hud = r.hud;
  const cx = r.W / 2;
  dim(r);
  if (ui.setFrom === 'paused') dim(r);
  // der Schriftzug ist lang: eine Stufe kleiner – und etwas höher, darunter stehen die Reiter
  title(r, 'EINSTELLUNGEN', 18, 3, WHITE, [0.85, 0.12, 0.75], ui.clock);
  const x0 = Math.round(cx - SET_W / 2),
    x1 = x0 + SET_W;
  const nudge = Math.round(Math.sin(ui.clock * 6) * 1.5);
  const rows = settingRows(ui.setPage, ui.setDev);
  const sel = Math.min(ui.setSel, rows.length - 1);
  const nameOf = (row: SetRow): string => (row === 'back' ? (ui.setFrom === 'paused' ? 'ZURÜCK ZUR PAUSE' : 'ZURÜCK') : SET_NAMES[row]);
  const glow = 0.55 + 0.25 * Math.sin(ui.clock * 7);
  // Reiterleiste: der Reiter der offenen Seite ist hell; ist die Leiste markiert, leuchtet er und trägt die Zeiger
  const barOn = sel === 0;
  for (let i = 0; i < PAGES.length; i++) {
    const [tx, tw] = tabBox(r.W, i);
    const open = i === ui.setPage;
    box(r, tx, TAB_Y, tw, TAB_H, open ? (barOn ? CYAN : LAV) : OFF, open ? [0.06, 0.1, 0.16] : PANEL, open && barOn ? glow : 0);
    hud.text(PAGES[i], tx + tw / 2, TAB_Y + 2, 1, open ? (barOn ? WHITE : YELLOW) : DIM, 0.5, open ? 0.3 : 0);
  }
  if (barOn) {
    hud.text('>', x0 - 10 + nudge, TAB_Y + 2, 1, CYAN, 0, 0.5);
    hud.text('<', x1 + 5 - nudge, TAB_Y + 2, 1, CYAN, 0, 0.5);
  }
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const y = setTop(i);
    const on = i === sel;
    box(r, x0, y, SET_W, SET_H, on ? CYAN : OFF, on ? [0.06, 0.1, 0.16] : PANEL, on ? glow : 0);
    const ty = y + Math.round((SET_H - 7) / 2);
    if (on) {
      hud.text('>', x0 - 10 + nudge, ty, 1, CYAN, 0, 0.5);
      hud.text('<', x1 + 5 - nudge, ty, 1, CYAN, 0, 0.5);
    }
    // die Regler einer Steuerungsart sind eingerückt: sie gehören zur Zeile darüber
    const sub = ui.setPage === PAGE_CONTROLS && isSlider(row) ? 4 : 0;
    hud.text(nameOf(row), x0 + 10 + sub, ty, 1, on ? WHITE : row === 'dev' ? CYAN : LAV, 0, on ? 0.3 : 0);
    if (row === 'back') {
      const key = ui.touch ? '' : ui.pad ? 'B' : '[ESC]';
      if (key) hud.text(key, x1 - 10, ty, 1, on ? LAV : OFF, 1);
      continue;
    }
    // Wert rechts, zwischen zwei Pfeilen
    const arrow = on ? WHITE : DIM;
    hud.text('<', x1 - SET_LEFT, ty, 1, arrow, 0, on ? 0.5 : 0);
    hud.text('>', x1 - 15, ty, 1, arrow, 0, on ? 0.5 : 0);
    const mid = x1 - (SET_LEFT + 15) / 2 + 3;
    if (isSlider(row)) {
      const S = SLIDERS[row];
      const v = ui.sliders[row];
      const k = (v - S.min) / (S.max - S.min);
      const bx = x1 - SET_BAR0;
      hud.fill(bx - 1, ty + 1, SET_BAR_W + 2, 5, INK);
      hud.fill(bx, ty + 2, SET_BAR_W, 3, [0.14, 0.09, 0.22]);
      const w = Math.max(1, Math.round(SET_BAR_W * k));
      hud.fill(bx, ty + 2, w, 3, on ? CYAN : LAV, on ? 0.5 : 0.1);
      // die Grundeinstellung ist markiert
      hud.fill(bx + Math.round((SET_BAR_W * (S.def - S.min)) / (S.max - S.min)), ty + 1, 1, 5, DIM);
      hud.text(S.fmt(v), x1 - 21, ty, 1, on ? WHITE : LAV, 1, on ? 0.3 : 0);
    } else if (row === 'dev') {
      hud.text(DEVICES[ui.setDev], mid, ty, 1, YELLOW, 0.5, on ? 0.5 : 0.2);
    } else if (row !== 'page') {
      const val = ui.flags[row];
      // das Detail ist eine Wahl zwischen zwei Stufen, kein An/Aus
      if (row === 'detail') hud.text(val ? 'HIGH' : 'LOW', mid, ty, 1, val ? CYAN : LAV, 0.5, val ? 0.6 : 0.2);
      else hud.text(val ? 'AN' : 'AUS', mid, ty, 1, val ? CYAN : DIM, 0.5, val ? 0.6 : 0);
    }
  }
  // Karte mit der Erklärung zur markierten Zeile; ihr Reiter nennt die Zeile. Sie steht immer unter der
  // längsten Liste, damit sie beim Wechsel der Seite nicht springt.
  const cy = setTop(SET_MAX_ROWS + 1) + 5;
  const lines = settingHelp(rows[sel], ui);
  box(r, x0, cy, SET_W, 25, OFF, PANEL);
  cardTab(r, cx, cy, [[sel === 0 ? PAGES[ui.setPage] : nameOf(rows[sel]), DIM]], OFF);
  let ly = cy + (lines.length > 1 ? 7 : 11);
  for (const l of lines) {
    hud.text(l, cx, ly, 1, LAV, 0.5);
    ly += 9;
  }
  if (ui.touch) {
    r.hud.fill(x0, FOOT_Y - 6, COL_W, 1, OFF);
    hud.text('ZEILE ANTIPPEN ZUM ÄNDERN', cx, FOOT_Y, 1, DIM, 0.5);
  } else if (ui.pad) footer(r, [[['STEUERKREUZ', 'WÄHLEN UND ÄNDERN'], ['B', 'ZURÜCK']], null, toggles(ui)]);
  else footer(r, [[['W/S', 'WÄHLEN'], ['A/D', 'ÄNDERN'], ['ESC', 'ZURÜCK']], null, toggles(ui)]);
}

/** Trifft ein Klick/Tap eine Zeile der Segenswahl? Liefert ihre Nummer oder -1. */
export function choiceHit(W: number, H: number, fx: number, fy: number, n: number): number {
  const x = fx * W,
    y = fy * H;
  if (Math.abs(x - W / 2) > PICK_W / 2) return -1;
  for (let i = 0; i < n; i++) {
    const y0 = PICK_Y + i * (PICK_H + PICK_GAP);
    if (y >= y0 - PICK_GAP / 2 && y < y0 + PICK_H + PICK_GAP / 2) return i;
  }
  return -1;
}

/** Die Segen der Partie als Reihe kleiner Symbole; Punkte darunter zählen die Stufen. */
function perkRow(r: Renderer, g: Game, x0: number, y: number, perRow: number, center = false): void {
  const n = g.perkList.length;
  for (let i = 0; i < n; i++) {
    const id = g.perkList[i];
    const p = PERKS[id];
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, n - row * perRow);
    const x = (center ? x0 - (inRow * 12 - 3) / 2 : x0) + (i % perRow) * 12,
      yy = y + row * 14;
    // ein verbrauchter Phönix bleibt als Asche stehen
    const spent = id === 'phoenix' && g.phoenixUsed;
    r.hud.sprite2d('perk_' + id, x + 1, yy + 1, 1, INK);
    r.hud.sprite2d('perk_' + id, x, yy, 1, spent ? OFF : p.col, spent ? 0 : 0.35);
    if (p.max > 1) for (let k = 0; k < g.perks[id]; k++) r.hud.fill(x + k * 3, yy + 10, 2, 1, p.col, 0.3);
  }
}

/** Reiter mittig auf der Oberkante einer Karte; der Text in Stücken, jedes in eigener Farbe. */
function cardTab(r: Renderer, cx: number, y: number, parts: readonly (readonly [string, RGB])[], edge: RGB): void {
  const hud = r.hud;
  let w = 0;
  for (const [t] of parts) w += hud.textWidth(t) + 6;
  w -= 6;
  box(r, Math.round(cx - w / 2 - 6), y - 5, w + 12, 9, edge, PANEL);
  let x = Math.round(cx - w / 2);
  for (const [t, c] of parts) {
    hud.text(t, x, y - 4, 1, c, 0, 0, false);
    x += hud.textWidth(t) + 6;
  }
}

/**
 * Ergebniskarte nach dem Tod, von oben nach unten: Punkte, Bestwert, Trennlinie, drei Zeilen Zahlen,
 * dazu die Segen und die Freischaltung, falls es sie gibt. Liefert die Oberkante jeder Zeile relativ
 * zur Karte (-1 = entfällt) und deren Höhe.
 */
function resultLayout(g: Game, ui: Ui): { best: number; rule: number; stats: number; perks: number; unlock: number; h: number } {
  let y = 33;
  const best = ui.newBest || ui.best > 0 ? y : -1;
  if (best >= 0) y += 11;
  const rule = y + 1;
  y += 7;
  const stats = y;
  y += 30;
  const perks = g.perkList.length > 0 ? y + 1 : -1;
  if (perks >= 0) y += 15;
  const unlock = ui.earned || ui.goal > 0 || ui.won ? y + 2 : -1;
  if (unlock >= 0) y += 12;
  return { best, rule, stats, perks, unlock, h: y + 4 };
}

/**
 * Nach dem Tod: oben der Schriftzug und die Ergebniskarte, gemeinsam mittig im freien Raum; unten
 * Zeilen wie im Hauptmenü: Nochmal, Arena, Schwierigkeit, Hauptmenü – darunter ein Hinweis.
 */
function drawDead(r: Renderer, g: Game, ui: Ui): void {
  const hud = r.hud;
  const cx = r.W / 2;
  const x0 = Math.round(cx - COL_W / 2),
    x1 = x0 + COL_W;
  const t = ui.overT;
  const L = resultLayout(g, ui);
  const ch = L.h;
  // Schriftzug + Abstand mit Reiter (14) + Karte, mittig zwischen 6 und der ersten Zeile unten;
  // wird es eng (viele Segen und Zahlen), tritt der Schriftzug eine Stufe zurück
  const room = deadTop(0) - 8 - 6;
  const ts = 28 + 14 + ch <= room ? 4 : 3;
  const top = Math.max(6, Math.round(6 + (room - (ts * 7 + 14 + ch)) / 2));
  if (t > 0.5) {
    dim(r);
    if (ui.won) title(r, 'GESCHAFFT!', top, ts, LIFT, [0.05, 0.4, 0.3], ui.clock);
    else title(r, 'ERWISCHT!', top, ts, PINK, [0.5, 0.05, 0.3], ui.clock);
  }
  if (t > 0.8) {
    const y = top + ts * 7 + 14;
    box(r, x0, y, COL_W, ch, OFF, PANEL);
    cardTab(r, cx, y, [['PUNKTE', DIM], [g.diff.name, g.diff.col]], OFF);
    hud.text(String(g.score), cx, y + 9, 3, WHITE, 0.5, 0.3);
    if (ui.newBest) {
      if (Math.floor(ui.clock * 5) & 1) hud.text('NEUER BESTWERT!', cx, y + L.best, 1, YELLOW, 0.5, 0.8);
    } else if (L.best >= 0) keyLine(r, [['BESTWERT', '' + ui.best]], cx, y + L.best, DIM, LAV);
    hud.fill(x0 + 16, y + L.rule, COL_W - 32, 1, OFF);
    let cy = y + L.stats;
    keyLine(r, [['ZEIT', mmss(g.time)], ['KILLS', '' + g.kills], g.tower.floor ? ['ETAGE', g.tower.floor.no === 0 ? 'EG' : '' + g.tower.floor.no] : ['WELLE', '' + g.wave]], cx, cy, DIM, LAV);
    // der größte Multikill und die gestürzten Fürsten stehen dabei, sobald es sie gab
    const rausch: [string, string, RGB][] = [['RAUSCH', 'x' + g.bestLevel, LEVEL_COLORS[g.bestLevel]]];
    if (g.bestMulti >= 3) rausch.push(['MULTIKILL', 'x' + g.bestMulti, LAV]);
    keyLine(r, rausch, cx, (cy += 10), DIM, LAV);
    const more: [string, string, RGB][] = [
      ['KERNE', '' + g.corePicks, LAV],
      ['ENTLADUNGEN', '' + g.discharge.count, LAV],
    ];
    if (g.lord.kills > 0) more.push(['FÜRSTEN', '' + g.lord.kills, CURSE]);
    keyLine(r, more, cx, (cy += 10), DIM, LAV);
    if (L.perks >= 0) perkRow(r, g, cx, y + L.perks, 16, true);
    // Freischaltung: geschafft – oder wie viel noch fehlt
    if (ui.won) hud.text('DER ' + TOWER_HOUSE + ' IST WIEDER FREI', cx, y + L.unlock, 1, LIFT, 0.5, 0.4);
    else if (ui.earned) {
      if (Math.floor(ui.clock * 5) & 1) hud.text('FREIGESCHALTET: ' + ui.earned, cx, y + L.unlock, 1, YELLOW, 0.5, 0.8);
    } else if (ui.goal > 0) {
      const n = Math.max(1, ui.goal - g.cleared);
      hud.text('NOCH ' + (n === 1 ? 'EINE WELLE' : n + ' WELLEN') + ' FÜR ' + ui.goalName, cx, y + L.unlock, 1, EMBER, 0.5, 0.3);
    }
  }
  if (t <= 1.1) return;
  const nudge = Math.round(Math.sin(ui.clock * 6) * 1.5);
  for (let i = 0; i < DEAD_ROWS; i++) {
    const y = deadTop(i),
      h = DEAD_ROW_H[i];
    const ty = y + Math.round((h - 7) / 2);
    if (i === 0) {
      // Nochmal: der Knopf, der ohnehin gilt – er leuchtet immer
      const locked = !ui.selOpen;
      const warn = locked && ui.denyT > 0 && Math.floor(ui.clock * 14) & 1;
      const accent: RGB = locked ? RED : CYAN;
      box(r, x0, y, COL_W, h, accent, locked ? [0.16, 0.03, 0.06] : [0.06, 0.1, 0.16], 0.55 + 0.25 * Math.sin(ui.clock * 7));
      hud.text('>', x0 - 10 + nudge, ty, 1, accent, 0, 0.5);
      hud.text('<', x1 + 5 - nudge, ty, 1, accent, 0, 0.5);
      const text = locked ? 'GESPERRT' : 'NOCHMAL';
      const col: RGB = locked ? (warn ? WHITE : RED) : YELLOW;
      hud.text(text, cx, y + 3, 2, col, 0.5, 0.5);
      if (locked) {
        const w = hud.textWidth(text, 2);
        hud.sprite2d('lock', cx - w / 2 - 14, y + 5, 1, col, 0.4);
        hud.sprite2d('lock', cx + w / 2 + 6, y + 5, 1, col, 0.4);
      } else {
        const key = ui.touch ? '' : ui.pad ? 'A' : '[R]';
        if (key) hud.text(key, x1 - 10, ty, 1, LAV, 1);
      }
      continue;
    }
    if (i === DEAD_QUIT) {
      // zurück ins Hauptmenü: Bestwert und Freischaltungen sind schon gemerkt
      const on = ui.quitHover;
      box(r, x0, y, COL_W, h, on ? CYAN : OFF, on ? [0.06, 0.1, 0.16] : PANEL, on ? 0.5 : 0);
      hud.text('HAUPTMENÜ', x0 + 10, ty, 1, on ? WHITE : LAV, 0, on ? 0.3 : 0);
      const key = ui.touch ? '' : ui.pad ? 'B' : '[Q]';
      if (key) hud.text(key, x1 - 10, ty, 1, on ? LAV : OFF, 1);
      continue;
    }
    // Arena bzw. Schwierigkeit: links die Beschriftung, rechts der Name zwischen seinen Pfeilen
    const on = i === 1 ? ui.selHover : ui.diffHover;
    box(r, x0, y, COL_W, h, on ? CYAN : OFF, on ? [0.06, 0.1, 0.16] : PANEL, on ? 0.5 : 0);
    hud.text(i === 1 ? (ui.tower ? 'START AUF' : 'ARENA') : 'SCHWIERIGKEIT', x0 + 10, ty, 1, on ? WHITE : LAV, 0, on ? 0.3 : 0);
    const name = i === 1 ? (ui.tower ? floorName(FLOORS[ui.sel].tower!.no) : ui.selName) : ui.diff.name;
    const col: RGB = i === 1 ? (ui.selOpen ? YELLOW : PINK) : ui.diff.col;
    const vx = x1 - DEAD_VALUE_W;
    const n = Math.round(Math.sin(ui.clock * 5 + i * 1.5) * 1.5);
    hud.text('<', vx - n, ty, 1, WHITE, 0, 0.5);
    hud.text('>', x1 - 15 + n, ty, 1, WHITE, 0, 0.5);
    hud.text(name, (vx + 5 + x1 - 15) / 2, ty, 1, col, 0.5, 0.4);
  }
  // darunter: bei gesperrter Arena die Bedingung, sonst wie man wählt
  const hy = deadTop(DEAD_ROWS) - DEAD_GAP + 2;
  if (!ui.selOpen) {
    const warn = ui.denyT > 0 && Math.floor(ui.clock * 14) & 1;
    const col: RGB = warn ? WHITE : PINK;
    const w = hud.textWidth(ui.selNeed) + 13;
    hud.sprite2d('lock', cx - w / 2, hy - 1, 1, col, 0.4);
    hud.text(ui.selNeed, cx - w / 2 + 13, hy, 1, col, 0, 0.3);
  } else if (ui.touch) hud.text('PFEILE ANTIPPEN ZUM WECHSELN', cx, hy, 1, DIM, 0.5);
  else if (ui.pad) keyLine(r, [['STEUERKREUZ', (ui.tower ? 'ETAGE' : 'ARENA') + ' UND SCHWIERIGKEIT']], cx, hy);
  else keyLine(r, [['A/D', ui.tower ? 'ETAGE' : 'ARENA'], ['W/S', 'SCHWIERIGKEIT']], cx, hy);
}

export function drawHud(r: Renderer, g: Game, ui: Ui): void {
  const hud = r.hud;
  let W = r.W,
    H = r.H;
  let cx = W / 2;

  if (ui.mode === 'settings') {
    drawSettings(r, ui);
    return;
  }

  if (ui.mode === 'title') {
    // die Welt tritt zurück; eine gesperrte Arena sieht man noch dunkler, wie durch ein Gitter
    dim(r);
    if (!ui.selOpen) dim(r);
    if (ui.tower) {
      title(r, TOWER_NAME, TITLE_Y, 4, [1, 0.92, 0.66], [0.9, 0.34, 0.08], ui.clock);
      tagline(r, [['EIN TURM. EINE NACHT. ETAGE FÜR ETAGE.', LAV]], TITLE_SUB_Y);
    } else {
      title(r, 'NEONGRUFT', TITLE_Y, 4, [0.75, 1, 1], [0.85, 0.12, 0.75], ui.clock);
      tagline(r, [['ÜBERLEBE. SO LANGE DU KANNST.', LAV]], TITLE_SUB_Y);
    }
    // (der helle Marmor der Empfangshalle schluckt die Fußzeile: im Turm steht sie auf einer eigenen Tafel,
    // so breit wie der längste Kniff)
    if (ui.tower) box(r, Math.round(cx - FOOT_W / 2), menuTop(MENU_ITEMS) - 1, FOOT_W, FOOT_Y + 35 - menuTop(MENU_ITEMS), OFF, PANEL);
    arenaCard(r, ui);
    mainMenu(r, ui);
    // Fußzeile: die Steuerung, darunter abwechselnd ein Kniff des Spiels
    if (ui.touch) footer(r, [[['LINKS', 'LAUFEN'], ['RECHTS', 'ZIELEN + FEUERN']], [['KNÖPFE RECHTS', 'ENTLADUNG UND SPRUNG']]]);
    else if (ui.pad)
      footer(r, [
        [['STICKS', 'LAUFEN UND ZIELEN'], ['RT', 'FEUERN']],
        [['A', 'SPRUNG'], ['B', 'ENTLADUNG'], ['START', 'PAUSE']],
      ]);
    else
      footer(r, [
        [['WASD', 'LAUFEN'], ['MAUS', 'ZIELEN'], ['SHIFT', 'SPRUNG']],
        [['LINKSKLICK', 'FEUERN'], ['RECHTSKLICK', 'ENTLADUNG']],
      ]);
    const tips: [string, RGB][] = ui.tower
      ? [
          ['POSTEN AHNEN NICHTS - BIS EINER DICH SIEHT ODER HÖRT', TOWER],
          ['ROTER LASER: DER SCHÜTZE ZIELT - RAUS AUS DER LINIE', BLOOD],
          ['SCHREIBTISCHE HALTEN KEINE KUGEL AUF - STELLWÄNDE SCHON', CYAN],
          ['NACH DEM ALARM KOMMT VERSTÄRKUNG DURCHS TREPPENHAUS', EMBER],
          ['ETAGE GESICHERT: DER AUFZUG FÄHRT NACH OBEN', LIFT],
          ['IM AUFZUG WÄHLST DU EINE VERSTÄRKUNG', CORES.arc.col],
          ['KERNE UND HERZEN LIEGEN AM DEPOT BEREIT', CORES.pull.col],
        ]
      : [
          ['KILLS HEIZEN AUF: x' + TWIN_LEVEL + ' DOPPEL-UZIS - x' + HOT_LEVEL + ' ROTGLUT', PINK],
          ['KERN VOM ALTAR HOLEN - KILLS LADEN IHN NACH', CORES.arc.col],
          ['ACHT KERNE - JEDER FÄRBT AUCH DIE ENTLADUNG', CORES.pull.col],
          [ui.touch ? 'FLINTE, SÄGE, RAKETEN: SONDERWAFFEN LIEGEN BEREIT' : 'SONDERWAFFEN LIEGEN BEREIT - ' + (ui.pad ? 'STICK-KLICK' : 'TAB') + ' WECHSELT', WEAPONS.shotgun.col],
          ['KILLS FÜLLEN DIE SEELENSCHALE: SEGEN AM ALTAR', SOUL],
          ['BLUTMOND: FÜRST STÜRZEN, SEGEN WÄHLEN', [1, 0.5, 0.45]],
          ['LEBENSLICHTER: ERST ERLISCHT DIE KERZE, DANN DU', CANDLE],
        ];
    const tp = (ui.clock / 4) % tips.length;
    const [tipText, tipCol] = tips[Math.floor(tp)];
    // kurzes Ein- und Ausblenden über das Flackern der Zeile
    const edge = tp % 1;
    if (edge > 0.06 && edge < 0.96) hud.text(tipText, cx, FOOT_Y + 25, 1, tipCol, 0.5, 0.2);
    return;
  }

  // Pause und Segenswahl sind eigene Bilder: Waffe und Anzeigen treten ganz zurück
  if (ui.mode === 'paused') {
    drawPause(r, g, ui);
    return;
  }
  if (ui.mode === 'choice' && g.choice) {
    drawChoice(r, g, ui, g.choice);
    return;
  }
  if (ui.mode === 'choice' && g.pact.offer) {
    drawPact(r, g, ui, g.pact.offer);
    return;
  }

  // ---------------------------------------------------------------- Waffe
  // (eine eigene Schicht: Waffen und Hände gehören zur Welt – durch das Helm-Visier sieht man sie hinter dem Glas)
  const gun = r.hands;
  const lvCol = LEVEL_COLORS[g.level];
  if (!g.dead || g.deadT < 0.6) {
    const bobX = Math.cos(g.bobT * 0.5) * 5 * g.bobAmp;
    const bobY = Math.abs(Math.sin(g.bobT * 0.5)) * 4 * g.bobAmp;
    const drop = g.dead ? g.deadT * g.deadT * 600 : 0;
    r.lights.sample(g.x, EYE, g.z, tmpL, 0.3);
    tmpL[0] = Math.min(1.25, tmpL[0]);
    tmpL[1] = Math.min(1.25, tmpL[1]);
    tmpL[2] = Math.min(1.25, tmpL[2]);
    const core = g.dead ? null : g.core;
    const coreOn = core && !(g.coreT < 2.5 && Math.floor(g.coreT * 8) & 1);
    const sway = bobX + g.sway;

    // ---- MG (x1-x2): sinkt weg, sobald die Uzis kommen
    if (g.gun.twin < 0.98 && g.arms.up < 0.98) {
      const gx = Math.round(cx - 64 + sway);
      const gy = Math.round(H - 91 + bobY + g.gun.kicks[0] * 7 * (1 - g.gun.twin) + drop + g.gun.twin * 120 + g.arms.up * 130);
      const fired = g.gun.twin < 0.5 && g.gun.muzzle > 0.3;
      if (fired) {
        if (core) {
          // jeder Kern hat sein eigenes Mündungsfeuer; die schweren (langsamen) ein besonders breites
          const sc = CORES[core].rate < 1 ? 1.3 : 1;
          gun.sprite2d('flash_' + core + (g.gun.flashIdx & 1), gx + 64 - 38 * sc, gy + 9 - 38 * sc, sc, WHITE, 1);
        } else {
          gun.sprite2d('flash' + g.gun.flashIdx, gx + 64 - 38, gy + 9 - 38, 1, lvCol, 1);
        }
      }
      gun.sprite2d(fired && g.gun.muzzle > 0.45 ? 'gun1' : 'gun0', gx, gy, 1, WHITE, 0, 1, tmpL);
      if (coreOn) {
        // geladener Kern glüht in der Kammer und färbt das Korn
        const cc = CORES[core].col;
        gun.sprite2d('socket', gx + 60, gy + 68, 1, cc, 1);
        gun.fill(gx + 63, gy + 71, 2, 2, WHITE, 1);
        gun.fill(gx + 63, gy + 3, 2, 2, cc, 1);
      }
    }

    // ---- Zwei Uzis (ab x3): kommen aus den unteren Ecken und zielen auf das Fadenkreuz
    if (g.gun.twin > 0.02 && g.arms.up < 0.98) {
      const hot = !g.dead && g.gun.hot;
      for (let i = 0; i < 2; i++) {
        const u = UZIS[i];
        const out = i ? 1 : -1;
        // Rückstoß schiebt die Waffe entlang ihres Laufs zurück: nach unten außen
        const ox = Math.round(sway * 0.6 + out * (g.gun.kicks[i] * 3 + (1 - g.gun.twin) * 40));
        const oy = Math.round(bobY + g.gun.kicks[i] * 5 + drop + (1 - g.gun.twin) * 110 + g.arms.up * 130);
        const fired = g.gun.side === i && g.gun.twin > 0.5 && g.gun.muzzle > 0.3;
        if (fired) {
          const mx = cx + u.mx + ox,
            my = H / 2 + u.my + oy;
          if (core) {
            const sc = CORES[core].rate < 1 ? 1 : 0.8;
            gun.sprite2d('flash_' + core + (g.gun.flashIdx & 1), mx - 38 * sc, my - 38 * sc, sc, WHITE, 1);
          } else {
            gun.sprite2d('flash' + g.gun.flashIdx, mx - 38 * 0.8, my - 38 * 0.8, 0.8, lvCol, 1);
          }
        }
        const gx = Math.round(cx + u.ax) + ox,
          gy = Math.round(H / 2 + u.ay) + oy;
        gun.sprite2d('uzi' + i, gx, gy, 1, WHITE, 0, 1, tmpL);
        if (hot) {
          // Rotglut: der Lauf glüht und flammt mit jedem Schuss auf
          const k = 0.75 + 0.15 * Math.sin(ui.clock * 9 + i * 2.4) + (fired ? g.gun.muzzle * 0.4 : 0);
          gun.sprite2d(`uzi${i}_hot`, gx, gy, 1, [k, 0.36 * k, 0.1 * k], 1);
        }
        if (coreOn) gun.sprite2d(`uzi${i}_core`, gx, gy, 1, CORES[core].col, 1);
      }
    }

    // ---- Sonderwaffe: kommt von unten rechts ins Bild und zielt auf das Fadenkreuz
    if (g.arms.kind && g.arms.up > 0.02) {
      const art = ARSENAL[g.arms.kind];
      const w = WEAPONS[g.arms.kind];
      const t = g.arms.t;
      let frame = 0,
        jx = 0,
        jy = 0,
        dip = 0,
        flash = 0;
      if (g.arms.kind === 'shotgun') {
        // durchladen: der Vorderschaft fährt zurück und wieder vor
        frame = t > 0.2 && t < 0.5 ? (t > 0.27 && t < 0.4 ? 2 : 1) : 0;
        flash = 1.25;
      } else if (g.arms.kind === 'chainsaw') {
        frame = Math.floor(g.arms.spin) % 3;
        // der Motor schüttelt die Säge – beim Schneiden heftig; mit Gas stößt sie nach vorn
        const amp = 0.5 + g.arms.sawRev * 1.1 + g.arms.sawBite * 2;
        const push = Math.max(0, g.arms.sawRev - 0.3) * 12;
        jx = Math.sin(ui.clock * 71) * amp - push;
        jy = Math.cos(ui.clock * 93) * amp - push * 0.6;
      } else if (g.arms.kind === 'launcher') {
        // die Trommel dreht nach dem Schuss eine Kammer weiter
        frame = t < 0.07 ? 0 : t < 0.15 ? 1 : t < 0.23 ? 2 : 0;
        flash = 0.8;
      } else if (g.arms.kind === 'plasma') {
        frame = Math.floor(g.arms.spin) % 3;
        flash = 0.55;
      } else {
        // nach dem Schuss ist das Rohr leer: die Waffe taucht ab und kommt geladen wieder
        const u = (t * g.arms.rate - 0.3) / 0.55;
        if (g.arms.ammo <= 0) frame = 1;
        else if (u < 1) {
          if (u > 0) dip = Math.sin(u * Math.PI) * 70;
          frame = u < 0.5 ? 1 : 0;
        }
        flash = 1.1;
      }
      const f = art.frames[frame];
      // Rückstoß schiebt die Waffe entlang ihres Laufs zurück: nach unten rechts
      const kick = g.arms.kick * (g.arms.kind === 'plasma' ? 3 : g.arms.kind === 'chainsaw' ? 0 : g.arms.kind === 'launcher' ? 10 : 15);
      const rise = 1 - g.arms.up;
      const ox = Math.round(sway * 0.7 + kick * 0.8 + rise * 50 + jx);
      const oy = Math.round(bobY + kick * 0.6 + drop + rise * 135 + dip + jy);
      if (flash > 0 && g.gun.muzzle > 0.3 && t < 0.12) {
        const mx = cx + art.mx + ox,
          my = H / 2 + art.my + oy;
        gun.sprite2d('flash' + g.gun.flashIdx, mx - 38 * flash, my - 38 * flash, flash, w.col, 1);
      }
      const gx = Math.round(cx + f.ax) + ox,
        gy = Math.round(H / 2 + f.ay) + oy;
      gun.sprite2d('w_' + g.arms.kind + frame, gx, gy, 1, WHITE, 0, 1, tmpL);
    }
  }

  if (!g.dead) {
    if (ui.helm) {
      // Helm-Visier: die Anzeigen stehen im Glas – also rückt alles vom Bildrand ab, hinter den Rahmen
      // passt nichts. Die Mitte bleibt, wo sie ist.
      const pad = visorInset(W);
      hud.ox = pad.x;
      hud.oy = pad.y;
      W -= 2 * pad.x;
      H -= 2 * pad.y;
      cx = W / 2;
    }
    // ---- Fadenkreuz + Treffermarker
    hud.sprite2d('crosshair', cx - 4.5, H / 2 - 4.5, 1, g.hitMarker > 0.2 ? YELLOW : WHITE, 0.3);
    if (ui.autoFire && ui.mode === 'playing') {
      // Auto-Feuer: zwei Klammern neben dem Fadenkreuz, die aufleuchten, solange es ein Monster erfasst
      const lk = g.gun.autoLock;
      const ac: RGB = lk ? CYAN : OFF;
      for (const sx of [-9, 8]) {
        hud.fill(cx + sx, H / 2 - 3, 1, 7, ac, lk ? 0.6 : 0);
        hud.fill(cx + sx + (sx < 0 ? 1 : -1), H / 2 - 3, 1, 1, ac, lk ? 0.6 : 0);
        hud.fill(cx + sx + (sx < 0 ? 1 : -1), H / 2 + 3, 1, 1, ac, lk ? 0.6 : 0);
      }
    }
    if (g.killMarker > 0.35) hud.sprite2d('hitmark', cx - 5.5, H / 2 - 5.5, 1, PINK, 1);
    else if (g.hitMarker > 0.45) hud.sprite2d('hitmark', cx - 5.5, H / 2 - 5.5, 1, WHITE, 0.4);

    // ---- Trefferrichtung
    for (const d of g.dmgDirs) {
      if (d.t < 0.35 && Math.floor(d.t * 20) & 1) continue;
      const rel = angDiff(d.a, g.yaw);
      const ar = r.rects.arrow,
        arR = r.rects.arrowR;
      if (Math.abs(rel) < 0.79) hud.rect2d(ar, cx - 7, H / 2 - 50, 15, 7, RED, 1);
      else if (Math.abs(rel) > 2.36) hud.rect2d(ar, cx - 7, H / 2 + 40, 15, -7, RED, 1);
      else if (rel > 0) hud.rect2d(arR, cx + 46, H / 2 - 7, 7, 15, RED, 1);
      else hud.rect2d(arR, cx - 46, H / 2 - 7, -7, 15, RED, 1);
    }

    // ---- Blick des Basilisken: von dort starrt er einen an – die Marke blinkt schneller, je näher der Schlag.
    // (Liegt er vor einem, sieht man die Linie selbst.)
    for (const z of g.basilisk.gazes) {
      const rel = angDiff(z.a, g.yaw);
      if (Math.abs(rel) < 0.6 || Math.floor(ui.clock * (5 + 13 * z.k)) & 1) continue;
      const ar = r.rects.arrow,
        arR = r.rects.arrowR;
      if (Math.abs(rel) < 0.79) hud.rect2d(ar, cx - 7, H / 2 - 60, 15, 7, GAZE, 1);
      else if (Math.abs(rel) > 2.36) hud.rect2d(ar, cx - 7, H / 2 + 50, 15, -7, GAZE, 1);
      else if (rel > 0) hud.rect2d(arR, cx + 56, H / 2 - 7, 7, 15, GAZE, 1);
      else hud.rect2d(arR, cx - 56, H / 2 - 7, -7, 15, GAZE, 1);
    }

    // ---- Blutschwingen: von dort stößt eine herab. Die Marke steht, solange sie schreit, und blinkt
    // im Sturz – schneller, je näher sie ist. (Hat man sie vor sich im Bild, sieht man sie selbst.)
    for (const z of g.bat.stoops) {
      const rel = angDiff(z.a, g.yaw);
      if ((Math.abs(rel) < 0.6 && !z.up) || (z.k > 0 && Math.floor(ui.clock * (7 + 14 * z.k)) & 1)) continue;
      const ar = r.rects.arrow,
        arR = r.rects.arrowR;
      if (Math.abs(rel) < 0.79) hud.rect2d(ar, cx - 7, H / 2 - 70, 15, 7, WINE, 1);
      else if (Math.abs(rel) > 2.36) hud.rect2d(ar, cx - 7, H / 2 + 60, 15, -7, WINE, 1);
      else if (rel > 0) hud.rect2d(arR, cx + 66, H / 2 - 7, 7, 15, WINE, 1);
      else hud.rect2d(arR, cx - 66, H / 2 - 7, -7, 15, WINE, 1);
    }

    // ---- Die Hölle: wer brennt (oder gleich Feuer fängt), dem züngeln Flammen vom unteren Bildrand herauf
    const heat = g.hell.ablaze ? 1 : clamp((g.hell.sear - 0.55) / 0.45, 0, 1);
    if (heat > 0) {
      const lift = Math.round((1 - heat) * 20);
      // (sie brennen draußen, vor dem Visier: also in der Schicht der Waffen und am wirklichen Bildrand)
      for (let x = -6, i = 0; x < r.W; x += 44, i++) {
        const f = (Math.floor(ui.clock * 9) + i * 2) % 3;
        const dy = Math.round(2 * Math.sin(ui.clock * 7 + i * 1.9));
        gun.sprite2d('hsaum' + f, x, r.H - 28 + lift + dy, 1, WHITE, 0.9, g.hell.ablaze ? 0.9 : 0.35 + 0.4 * heat);
      }
    }

    // ---- Leben (unten links)
    const low = g.hp <= g.maxHp * 0.3;
    const heal = g.healFlash;
    const hpBase: RGB = low ? (Math.floor(ui.clock * 6) & 1 ? RED : [1, 0.6, 0.6]) : g.hp <= g.maxHp * 0.6 ? YELLOW : [0.45, 1, 0.5];
    // Blutdurst: jede Heilung lässt die Anzeige kurz weiß aufleuchten
    const hpCol: RGB = heal > 0 ? [hpBase[0] + (1 - hpBase[0]) * heal, hpBase[1] + (1 - hpBase[1]) * heal, hpBase[2] + (1 - hpBase[2]) * heal] : hpBase;
    const hpText = String(Math.ceil(g.hp));
    hud.sprite2d('hudheart', 9, H - 24, 2, INK);
    hud.sprite2d('hudheart', 8, H - 25, 2, hpCol, low ? 0.6 : 0.2 + heal * 0.5);
    hud.text(hpText, 28, H - 24, 2, hpCol, 0, low ? 0.5 : 0.15 + heal * 0.5);
    // Schutzsiegel: was noch einen Treffer abfängt, leuchtet; ein brechendes blitzt weiß
    const seals = Math.max(g.perks.ward, g.wards + (g.wardFlash > 0.3 ? 1 : 0));
    let hx = 32 + hpText.length * 12;
    for (let i = 0; i < seals; i++) {
      const on = i < g.wards;
      const broke = i === g.wards && g.wardFlash > 0.3;
      hud.sprite2d('perk_ward', hx, H - 22, 1, broke ? WHITE : on ? PERKS.ward.col : OFF, broke ? 1 : on ? 0.5 : 0);
      hx += 11;
    }
    // Lebenslichter: jede brennende Kerze fängt einen Tod ab; erloschene bleiben dunkel stehen
    const candles = Math.max(g.lives, g.diff.lives);
    hx += seals > 0 ? 3 : 1;
    for (let i = 0; i < candles; i++) {
      const lit = i < g.lives;
      // die Kerze, die gerade erloschen ist (oder frisch brennt), blinkt
      const blink = lit ? g.lifeFlash > 0 && i === g.lives - 1 && Math.floor(g.lifeFlash * 12) & 1 : g.lifeLost > 0 && i === g.lives && Math.floor(g.lifeLost * 12) & 1;
      hud.sprite2d('candle_body', hx + 1, H - 24, 1, INK);
      hud.sprite2d('candle_body', hx, H - 25, 1, blink ? WHITE : lit ? [0.85, 0.78, 0.62] : OFF, blink ? 0.8 : 0);
      if (lit) {
        const f = 0.75 + 0.25 * Math.sin(ui.clock * 13 + i * 2.1);
        hud.sprite2d('candle_flame', hx, H - 25, 1, [CANDLE[0] * f, CANDLE[1] * f, CANDLE[2] * f], 0.9);
      }
      hx += 9;
    }

    // ---- Sprung (über dem Leben): Symbol und Leiste, die sich wieder füllt
    const dashReady = g.dashCool <= 0 && g.dashT <= 0;
    const dashK = dashReady ? 1 : 1 - g.dashCool / g.dashWait;
    const dashCol: RGB = dashReady ? CYAN : OFF;
    // mit Touch-Steuerung zeigt deren Sprung-Knopf, wie weit er wieder bereit ist
    if (!ui.touch && ui.mode !== 'choice') {
      hud.sprite2d('dashicon', 10, H - 39, 1, INK);
      hud.sprite2d('dashicon', 9, H - 40, 1, dashCol, dashReady ? 0.7 : 0);
      hud.fill(20, H - 38, 32, 4, INK);
      hud.fill(21, H - 37, 30, 2, [0.14, 0.09, 0.22]);
      const dw = Math.round(30 * dashK);
      if (dw > 0) hud.fill(21, H - 37, dw, 2, dashReady ? CYAN : [0.3, 0.5, 0.6], dashReady ? 0.6 : 0.1);
      // in den ersten Sekunden steht die Taste dabei
      if (g.time < 14 && g.dashes === 0) hud.text(ui.pad ? 'A' : 'SHIFT', 56, H - 40, 1, Math.floor(ui.clock * 2) & 1 ? CYAN : LAV, 0, 0.3);
    }

    // ---- Raureif (über dem Sprung): so lange ist die Brut noch erstarrt
    if (g.frost > 0 && (g.frost > 1.2 || Math.floor(ui.clock * 10) & 1)) {
      const fy = ui.touch ? H - 40 : H - 53;
      hud.sprite2d('frosticon', 9, fy + 1, 1, INK);
      hud.sprite2d('frosticon', 8, fy, 1, FROST, 0.8);
      hud.fill(20, fy + 2, 32, 4, INK);
      hud.fill(21, fy + 3, 30, 2, [0.14, 0.09, 0.22]);
      hud.fill(21, fy + 3, Math.max(1, Math.round((30 * g.frost) / FROST_TIME)), 2, FROST, 0.7);
    }

    // ---- Glut (über Sprung und Raureif): so heiß ist einem schon – voll heißt: man brennt,
    // und zwar, bis die Anzeige unter die Marke gefallen ist
    if (g.hell.sear > 0.02) {
      const gy = (ui.touch ? H - 40 : H - 53) - (g.frost > 0 ? 13 : 0);
      const blink = (Math.floor(ui.clock * 10) & 1) === 1;
      const gc: RGB = g.hell.ablaze ? (blink ? WHITE_HOT : BLOOD) : g.hell.sear > 0.7 && blink ? WHITE_HOT : INFERNO;
      hud.sprite2d('gluticon', 10, gy, 1, INK);
      hud.sprite2d('gluticon', 9, gy - 1, 1, gc, g.hell.ablaze ? 1 : 0.7);
      hud.fill(20, gy + 2, 32, 4, INK);
      hud.fill(21, gy + 3, 30, 2, [0.2, 0.06, 0.05]);
      hud.fill(21, gy + 3, Math.max(1, Math.round(30 * g.hell.sear)), 2, gc, g.hell.ablaze ? 0.9 : 0.6);
      if (g.hell.ablaze) hud.fill(21 + Math.round(30 * SEAR_OUT), gy + 2, 1, 4, WHITE, 0.4);
    }

    // ---- Taschenlampe (zuoberst): sie brennt, solange es finster ist – und wird nie leer
    if (g.torch.glow > 0.05) {
      const ly = (ui.touch ? H - 40 : H - 53) - (g.frost > 0 ? 13 : 0) - (g.hell.sear > 0.02 ? 13 : 0);
      const lk = (0.82 + 0.18 * Math.sin(ui.clock * 5.3)) * g.torch.glow;
      const lc: RGB = [LAMP[0] * lk, LAMP[1] * lk, LAMP[2] * lk];
      hud.sprite2d('lampicon', 10, ly + 1, 1, INK);
      hud.sprite2d('lampicon', 9, ly, 1, lc, 0.8 * g.torch.glow);
      // ihr Kegel: drei kurze Strahlen
      for (let i = -1; i <= 1; i++) hud.fill(18, ly + 3 + i * 2, 3 - Math.abs(i), 1, lc, 0.7 * g.torch.glow);
      hud.text('LAMPE', 24, ly + 1, 1, lc, 0, 0.3 * g.torch.glow);
    }

    // ---- Feuerrate / Rausch (unten rechts)
    const bx = W - 104,
      by = H - 17,
      bw = 62,
      bh = 7;
    const od = g.overdrive > 0;
    // die Leiste trägt den Namen der Waffenform, die der Rausch gerade freigeschaltet hat
    const form = g.level >= HOT_LEVEL ? 'ROTGLUT' : g.level >= TWIN_LEVEL ? 'DOPPEL-UZIS' : 'FEUERRATE';
    hud.text(od ? 'OVERDRIVE' : form, bx + bw, by - 10, 1, od ? YELLOW : g.level >= TWIN_LEVEL ? lvCol : LAV, 1);
    hud.fill(bx - 1, by - 1, bw + 2, bh + 2, INK);
    hud.fill(bx, by, bw, bh, [0.14, 0.09, 0.22]);
    const fillW = Math.round(bw * g.heat);
    const pulse = od ? 0.6 + 0.4 * Math.sin(ui.clock * 14) : 1;
    if (fillW > 0) hud.fill(bx, by, fillW, bh, [lvCol[0] * pulse, lvCol[1] * pulse, lvCol[2] * pulse], 0.25 + g.heat * 0.5);
    // die Schwellen zu den Uzis (x3) und zur Rotglut (x5) sind hell markiert
    for (const at of [0.12, 0.28, 0.46, 0.66, 0.86]) hud.fill(bx + Math.round(bw * at), by, 1, bh, at === 0.28 || at === 0.66 ? LAV : INK);
    hud.text('x' + g.level, W - 8, H - 24, 2, lvCol, 1, 0.2 + g.heat * 0.5);

    // ---- Entladung: ab x3 bereit (Marke über der Leiste, Symbol daneben)
    const ready = g.discharge.ready;
    const beat = 0.85 + 0.15 * Math.sin(ui.clock * 9);
    // mit geladenem Kern trägt die Entladung dessen Farbe: sie wird zur Kern-Entladung
    const dBase = g.core ? CORES[g.core].col : lvCol;
    const dCol: RGB = ready ? [(dBase[0] * 0.7 + 0.3) * beat, (dBase[1] * 0.7 + 0.3) * beat, (dBase[2] * 0.7 + 0.3) * beat] : OFF;
    hud.fill(bx + Math.round(bw * 0.28) - 1, by - 3, 3, 2, ready ? WHITE : OFF, ready ? 0.6 : 0);
    // mit Touch-Steuerung leuchtet stattdessen deren Entladungs-Knopf auf
    if (!ui.touch) {
      // auf schmalen Bildern steht links der Leiste die zweite Waffe: dann sitzt das Symbol über dem Level
      const wide = W >= 380;
      if (wide) {
        hud.sprite2d('waveicon', bx - 29, by - 3, 1, dCol, ready ? 0.7 : 0);
        if (!ui.pad) hud.sprite2d('mouse', bx - 14, by - 2, 1, dCol, ready ? 0.5 : 0);
      } else {
        hud.sprite2d('waveicon', W - 21, by - 19, 1, dCol, ready ? 0.7 : 0);
      }
    }
    if (g.dashTipT > 0 && g.dashes === 0) {
      // der erste Fürst zaubert, und gesprungen wurde noch nie: jetzt wäre der Moment
      if (Math.floor(ui.clock * 5) & 1) hud.text(ui.touch ? 'KNOPF RECHTS UNTEN: SPRUNG!' : ui.pad ? 'A: SPRUNG!' : 'SHIFT: SPRUNG!', cx, H / 2 - 30, 1, CYAN, 0.5, 0.8);
    } else if (g.discharge.tipT > 0 && ready && Math.floor(ui.clock * 3) % 3 !== 0) {
      hud.text(ui.touch ? 'KNOPF RECHTS: ENTLADUNG' : ui.pad ? 'B: ENTLADUNG' : 'RECHTSKLICK: ENTLADUNG', cx, H / 2 - 30, 1, lvCol, 0.5, 0.6);
    }

    // ---- Sonderwaffe: Bildchen und was noch in ihr steckt (unten, links der Mitte – dort sitzt sonst die MG)
    if (g.arms.kind) {
      const w = WEAPONS[g.arms.kind];
      const out = g.arms.out && g.arms.ammo > 0;
      const ic = r.rects['wi_' + g.arms.kind];
      // geschultert rückt die Anzeige nach links: in der Mitte steht dann wieder die MG mit ihrem Gurt
      const ax = cx - 26 - Math.round((1 - g.arms.up) * 24);
      const low = g.arms.ammo <= w.ammo * 0.25;
      const col: RGB = !out ? DIM : low && Math.floor(ui.clock * 6) & 1 ? WHITE : w.col;
      const n = g.arms.kind === 'chainsaw' ? Math.ceil(g.arms.ammo) + '%' : String(Math.ceil(g.arms.ammo));
      hud.sprite2d('wi_' + g.arms.kind, ax - ic.w + 1, by - 11 - ic.h + 1, 1, INK);
      hud.sprite2d('wi_' + g.arms.kind, ax - ic.w, by - 11 - ic.h, 1, out ? WHITE : [0.45, 0.45, 0.5]);
      hud.text(n, ax, by - 8, 2, col, 1, out ? 0.4 : 0);
      // geschultert: wie man sie wieder in die Hand bekommt
      if (!out && g.arms.ammo > 0 && !ui.touch) hud.text(ui.pad ? 'STICK-KLICK' : 'TAB', ax - ic.w - 4, by - 18, 1, LAV, 1);
      else if (g.core && out) hud.text('RUHT', bx + bw, by - 39, 1, DIM, 1);
    }

    // ---- Munitionskern: Name, Restzeit, Symbol (über der Feuerrate)
    if (g.core) {
      const c = CORES[g.core];
      const hide = g.coreT < 2.5 && Math.floor(g.coreT * 8) & 1;
      // "+": Kills laden den Kern nach. Ab der nächsten Welle läuft er aus (gedimmt, ohne Plus)
      hud.text(c.name, bx, by - 29, 1, c.col, 0, 0.5);
      if (g.coreRefill) hud.text('+', bx + c.name.length * 6 + 3, by - 29, 1, g.coreFlash > 0.3 ? WHITE : c.col, 0, 0.5 + g.coreFlash * 0.5);
      hud.fill(bx - 1, by - 21, bw + 2, 5, INK);
      hud.fill(bx, by - 20, bw, 3, [0.14, 0.09, 0.22]);
      const cw = Math.round((bw * Math.min(g.coreT, g.coreMax)) / g.coreMax);
      const f = g.coreFlash * 0.75,
        d = g.coreRefill ? 1 : 0.5;
      const cc: RGB = [(c.col[0] + (1 - c.col[0]) * f) * d, (c.col[1] + (1 - c.col[1]) * f) * d, (c.col[2] + (1 - c.col[2]) * f) * d];
      if (cw > 0 && !hide) hud.fill(bx, by - 20, cw, 3, cc, g.coreRefill ? 0.7 + f * 0.3 : 0.25);
      if (!hide) hud.sprite2d('core_' + g.core + (Math.floor(ui.clock * 6) & 1), W - 30, by - 36, 1, WHITE);
    }

    const D = g.director;
    // ---- Punkte (oben links)
    hud.text(String(g.score), 8, 7, 2, WHITE, 0, 0.1);
    // (Rufserie: so viel mehr ist alles wert)
    if (D.streakBonus > 0) hud.text('+' + Math.round(100 * D.streakBonus) + '%', 14 + hud.textWidth(String(g.score)) * 2, 7, 1, YELLOW, 0, 0.3);
    hud.text(ui.best > 0 ? 'BEST ' + Math.max(ui.best, g.score) : 'KILLS ' + g.kills, 8, 25, 1, DIM);
    // ---- Seelenschale: Kills füllen sie; ist sie voll, wartet am Altar ein Segen
    let py = 37;
    // (im Turm gibt es keine Schale: dort wählt man im Aufzug)
    if ((g.perkLeft || g.boonWaiting) && !g.tower.on) {
      const waiting = g.boonWaiting;
      const k = waiting ? 1 : Math.min(1, g.souls / g.soulGoal);
      const beat = waiting ? 0.6 + 0.4 * Math.sin(ui.clock * 9) : 1;
      hud.sprite2d('soulicon', 9, 36, 1, INK);
      hud.sprite2d('soulicon', 8, 35, 1, [SOUL[0] * beat, SOUL[1] * beat, SOUL[2] * beat], waiting ? 0.9 : 0.3);
      hud.fill(18, 37, 44, 4, INK);
      hud.fill(19, 38, 42, 2, [0.14, 0.09, 0.22]);
      const sw = Math.round(42 * k);
      if (sw > 0) hud.fill(19, 38, sw, 2, [SOUL[0] * beat, SOUL[1] * beat, SOUL[2] * beat], waiting ? 0.8 : 0.3);
      if (waiting && Math.floor(ui.clock * 3) % 3 !== 0) hud.text('SEGEN AM ALTAR', 66, 35, 1, SOUL, 0, 0.6);
      py = 47;
    }
    perkRow(r, g, 8, py, 7);

    // ---- Zeit + Welle (oben Mitte)
    hud.text(mmss(g.time), cx, 7, 1, LAV, 0.5);
    // Welle, ihr Mutator (in seiner Farbe) und der Zorn: so viele Fürsten sind gefallen
    const floor = g.tower.floor;
    const wTxt = floor ? floorName(floor.no) + (floor.waves.length > 1 ? ' - WELLE ' + Math.max(1, g.tower.wave + 1) + '/' + floor.waves.length : '') : 'WELLE ' + g.wave,
      mTxt = g.mutator ? '  ' + MUTATORS[g.mutator].name : '',
      zTxt = g.lord.kills > 0 ? '   ZORN ' + g.lord.kills : '';
    const wx0 = Math.round(cx - hud.textWidth(wTxt + mTxt + zTxt) / 2);
    hud.text(wTxt, wx0, 17, 1, DIM);
    if (g.mutator) hud.text(mTxt, wx0 + hud.textWidth(wTxt), 17, 1, MUTATORS[g.mutator].col, 0, 0.4);
    if (zTxt) hud.text(zTxt, wx0 + hud.textWidth(wTxt + mTxt), 17, 1, DIM);
    const boss = g.boss;
    // so viel der Welle ist gefallen; die Kerben zeigen, wo der nächste Schub beginnt
    if (!boss && D.phase !== 'rest') {
      const bw = 64,
        bx0 = Math.round(cx - bw / 2);
      hud.fill(bx0 - 1, 24, bw + 2, 3, INK);
      hud.fill(bx0, 25, bw, 1, [0.2, 0.14, 0.3]);
      hud.fill(bx0, 25, Math.round(bw * D.progress), 1, CYAN, 0.5);
      for (const m of D.marks) hud.fill(bx0 + Math.round(bw * m), 24, 1, 3, D.progress >= m ? CYAN : DIM);
    }
    // die Zeile für das, was in der Arena ansteht, rückt unter das, was hier schon steht
    const infoY = boss && ui.unlockT <= 0 ? 46 : ui.goal > 0 || g.pact.deal || D.resting || D.lastFew > 0 || floor ? 38 : 28;
    if (floor) {
      // Turmsturm: was auf der Etage ansteht – unentdeckt, die Letzten, der Weg zum Aufzug, die Fahrt
      const T = g.tower;
      if (T.stage >= 2) {
        if (Math.floor(ui.clock * 4) & 1) hud.text(T.last ? 'AUFZUG FÄHRT ...' : 'AUFZUG FÄHRT ZU ETAGE ' + (floor.no + 1), cx, 28, 1, LIFT, 0.5, 0.5);
      } else if (T.secured) {
        if (Math.floor(ui.clock * 3) % 3 !== 0) hud.text('GESICHERT - ZUM AUFZUG', cx, 28, 1, LIFT, 0.5, 0.5);
      } else if (T.fuse) {
        // der Strom ist aus: der Weg zum Kasten – und dort, wie weit die Arbeit ist
        const k = Math.min(1, T.fuse.k);
        const txt = T.fuse.busy ? 'SICHERUNGEN ' + Math.floor(k * 100) + '% - HALTE DIE STELLUNG' : k > 0 ? 'ZURÜCK ZUM SICHERUNGSKASTEN' : 'STROMAUSFALL - ZUM SICHERUNGSKASTEN';
        if (T.fuse.busy || Math.floor(ui.clock * 3) % 3 !== 0) hud.text(txt, cx, 28, 1, CYAN, 0.5, 0.5);
        if (k > 0) {
          hud.fill(Math.round(cx - 41), 37, 82, 3, INK);
          hud.fill(Math.round(cx - 40), 38, Math.round(80 * k), 1, LIFT, 0.6);
        }
      } else if (T.levers) {
        // die Lichtschalter: welcher als nächster dran ist, und wie viele schon brennen
        const all = T.levers.at;
        const at = all.find((s) => s.busy) ?? all.find((s) => s.def === T.lever)!;
        const txt = 'LICHTSCHALTER ' + all.filter((s) => s.done).length + '/' + all.length + ' - ' + (at.busy ? 'BLEIB STEHEN' : at.def.name);
        if (at.busy || Math.floor(ui.clock * 3) % 3 !== 0) hud.text(txt, cx, 28, 1, at.def.col, 0.5, 0.5);
        if (at.k > 0) {
          hud.fill(Math.round(cx - 41), 37, 82, 3, INK);
          hud.fill(Math.round(cx - 40), 38, Math.round(80 * Math.min(1, at.k)), 1, at.def.col, 0.6);
        }
      } else if (T.card) {
        if (Math.floor(ui.clock * 3) % 3 !== 0) hud.text('HOL DIE SCHLÜSSELKARTE', cx, 28, 1, CARD, 0.5, 0.5);
      } else if (T.keyed) {
        if (Math.floor(ui.clock * 3) % 3 !== 0) hud.text('MIT DER KARTE ZUR TÜR: ' + T.keyed.def.name, cx, 28, 1, CARD, 0.5, 0.5);
      } else if (D.resting) {
        if (T.wave >= 0) hud.text('NÄCHSTE WELLE IN ' + Math.max(1, Math.ceil(D.restT)), cx, 28, 1, LAV, 0.5, 0.2);
      } else if (D.lastFew > 0) hud.text(D.lastFew === 1 ? 'NOCH EIN GEGNER' : 'NOCH ' + D.lastFew + ' GEGNER', cx, 28, 1, YELLOW, 0.5, 0.4);
      else if (!T.alarm) hud.text('UNENTDECKT', cx, 28, 1, DIM, 0.5);
      else if (D.posted > 0) hud.text(D.posted === 1 ? 'EIN POSTEN AHNT NOCH NICHTS' : D.posted + ' POSTEN AHNEN NOCH NICHTS', cx, 28, 1, OFF, 0.5);
      // ein Schloss, das nach genug Abschüssen aufgeht: wie weit es ist (nur, solange darüber nichts Dringenderes steht)
      const due = T.due;
      if (due && T.alarm && !D.resting && T.stage === 0) {
        const need = due.def.kills!;
        const txt = due.def.name + ' ' + Math.min(T.kills, need) + '/' + need;
        const y = D.lastFew > 0 || D.posted > 0 ? 38 : 28;
        const w = hud.textWidth(txt);
        hud.text(txt, cx, y, 1, DIM, 0.5);
        const x0 = Math.round(cx - w / 2);
        hud.fill(x0, y + 9, w, 1, [0.2, 0.14, 0.3]);
        hud.fill(x0, y + 9, Math.round(w * Math.min(1, T.kills / need)), 1, CARD, 0.4);
      }
    } else if (boss && ui.unlockT <= 0) {
      // der Fürst: Name und Lebensleiste; unter der Marke gerät er in Raserei
      const k = Math.max(0, boss.hp / boss.maxHp) * (boss.state === 0 ? Math.min(1, boss.t / Math.max(0.01, boss.spawnT)) : 1);
      const raging = boss.hp < boss.maxHp * 0.4;
      const fw = W >= 380 ? 150 : 118;
      const fx0 = Math.round(cx - fw / 2);
      const bc = g.lord.col;
      const fc: RGB = raging ? (Math.floor(ui.clock * 8) & 1 ? BLOOD : [1, 0.6, 0.5]) : bc;
      hud.text(g.lord.name, cx, 27, 1, raging ? BLOOD : bc, 0.5, 0.4);
      hud.fill(fx0 - 1, 37, fw + 2, 6, INK);
      hud.fill(fx0, 38, fw, 4, [0.16, 0.05, 0.14]);
      if (k > 0) hud.fill(fx0, 38, Math.max(1, Math.round(fw * k)), 4, fc, 0.5 + boss.flash * 0.5);
      hud.fill(fx0 + Math.round(fw * 0.4), 38, 1, 4, raging ? INK : LAV);
    } else if (D.resting && g.wave > 0) {
      // Pause: wann es weitergeht – und wie man nicht so lange wartet
      const soon = D.restT <= 5;
      if (!soon || Math.floor(ui.clock * 4) & 1) hud.text('NÄCHSTE WELLE IN ' + Math.ceil(D.restT), cx, 28, 1, soon ? YELLOW : LAV, 0.5, soon ? 0.5 : 0.2);
      if (D.restT > CALL_LEAD) {
        const y = g.arena.sealed && g.seals.now > 0 ? 48 : 38;
        if (D.callT > 0) {
          const w = 60,
            x = Math.round(cx - w / 2);
          hud.text('DIE WELLE KOMMT - BLEIB STEHEN', cx, y, 1, CYAN, 0.5, 0.5);
          hud.fill(x - 1, y + 9, w + 2, 4, INK);
          hud.fill(x, y + 10, Math.round((w * D.callT) / CALL_HOLD), 2, CYAN, 0.7);
        } else if (D.streak > 0) hud.text('RUFSERIE X' + D.streak + ' - RUF SIE AM ALTAR', cx, y, 1, YELLOW, 0.5, 0.2);
        else hud.text('AM ALTAR RUFST DU SIE SOFORT', cx, y, 1, DIM, 0.5);
      }
    } else if (D.lastFew > 0) {
      hud.text(D.lastFew === 1 ? 'NOCH EIN GEGNER' : 'NOCH ' + D.lastFew + ' GEGNER', cx, 28, 1, YELLOW, 0.5, 0.4);
    } else if (g.pact.deal) {
      // der Pakt, unter dem die Welle steht
      const p = PACTS[g.pact.deal.id];
      hud.text('PAKT: ' + p.name, cx, 28, 1, p.col, 0.5, 0.3);
    } else if (ui.goal > 0) {
      // Ziel der Partie: diese Welle schaffen, dann öffnet sich die nächste Arena
      const soon = g.wave >= ui.goal;
      hud.text('NEUE ARENA NACH WELLE ' + ui.goal, cx, 28, 1, soon ? YELLOW : OFF, 0.5, soon ? 0.3 : 0);
    }
    // Fallgitter: gleich wechseln sie – unter dem, was oben in der Mitte schon steht
    const gates = g.arena.gates;
    if (g.gates.shiftIn > 0 && gates.some((gt) => g.gates.due(gt)) && Math.floor(ui.clock * 5) & 1) {
      hud.text('GITTERWECHSEL IN ' + Math.ceil(g.gates.shiftIn), cx, infoY, 1, GATE_DUE, 0.5, 0.5);
    }

    // Eissiegel: wie weit das nächste geladen ist – und, wenn es reißt, was gleich offen steht
    if (g.arena.sealed && g.seals.now > 0) {
      const y = infoY;
      if (g.seals.breakIn > 0) {
        if (Math.floor(ui.clock * 6) & 1) hud.text('DAS EIS BRICHT: ' + g.seals.name, cx, y, 1, RIME, 0.5, 0.7);
      } else hud.text('EISSIEGEL ' + Math.min(g.seals.kills, g.seals.need) + '/' + g.seals.need + ' - ' + g.seals.name, cx, y, 1, SEAL_DIM, 0.5, 0.2);
    }

    // die Flut: erst die Warnung mit Frist, dann – solange sie steht – wohin man gehört
    if (g.flood.dueIn > 0) {
      if (Math.floor(ui.clock * 6) & 1) hud.text('DIE FLUT STEIGT IN ' + Math.ceil(g.flood.dueIn) + ' - NACH OBEN', cx, boss && ui.unlockT <= 0 ? 46 : 37, 1, TIDE_DUE, 0.5, 0.7);
    } else if (g.flood.up && g.y < FLOOD_TOP && Math.floor(ui.clock * 8) & 1) {
      hud.text('RAUS AUS DEM WASSER', cx, boss && ui.unlockT <= 0 ? 46 : 37, 1, BLOOD, 0.5, 0.7);
    }

    // die Gewitterfront: erst die Warnung mit Frist, dann – solange sie tobt – wohin man gehört
    if (g.storm.dueIn > 0) {
      if (Math.floor(ui.clock * 6) & 1) hud.text('GEWITTERFRONT IN ' + Math.ceil(g.storm.dueIn) + ' - UNTER EIN DACH', cx, boss && ui.unlockT <= 0 ? 46 : 37, 1, VOLT_DUE, 0.5, 0.7);
    } else if (g.storm.left > 0 && g.exposed && Math.floor(ui.clock * 8) & 1) {
      hud.text('BLITZE! UNTER EIN DACH ODER ZUM ABLEITER', cx, boss && ui.unlockT <= 0 ? 46 : 37, 1, BLOOD, 0.5, 0.7);
    }

    // der Funkensturm: erst die Warnung mit Frist, dann – solange er tobt – wohin man gehört
    if (g.hell.dueIn > 0) {
      if (Math.floor(ui.clock * 6) & 1) hud.text('FUNKENSTURM IN ' + Math.ceil(g.hell.dueIn) + ' - UNTER EIN DACH', cx, boss && ui.unlockT <= 0 ? 46 : 37, 1, CINDER_DUE, 0.5, 0.7);
    } else if ((g.hell.left > 0 || g.hell.ablaze) && g.exposed && Math.floor(ui.clock * 8) & 1) {
      hud.text(g.hell.ablaze ? 'DU BRENNST! UNTER EIN DACH' : 'FUNKENSTURM! UNTER EIN DACH', cx, boss && ui.unlockT <= 0 ? 46 : 37, 1, BLOOD, 0.5, 0.7);
    }

    // die Abriegelung: erst die Warnung mit Frist, dann – solange sie gilt – wie lange noch
    if (g.lab.lockIn > 0) {
      if (Math.floor(ui.clock * 6) & 1) hud.text('ABRIEGELUNG IN ' + Math.ceil(g.lab.lockIn) + ' - ALLE SCHRANKEN ZÜNDEN', cx, boss && ui.unlockT <= 0 ? 46 : 37, 1, LOCK_DUE, 0.5, 0.7);
    } else if (g.lab.lockLeft > 0) {
      hud.text('ABGERIEGELT: ' + Math.ceil(g.lab.lockLeft) + ' - SPRING DURCH DIE STRAHLEN', cx, boss && ui.unlockT <= 0 ? 46 : 37, 1, BLOOD, 0.5, Math.floor(ui.clock * 4) & 1 ? 0.7 : 0.35);
    }

    // die Nebelflut: die Warnung mit Frist – und wo man dann noch etwas sieht
    if (g.mist.dueIn > 0 && Math.floor(ui.clock * 6) & 1) {
      hud.text('NEBELFLUT IN ' + Math.ceil(g.mist.dueIn) + ' - AN DER GLUT BLEIBT ES KLAR', cx, boss && ui.unlockT <= 0 ? 46 : 37, 1, MIST_DUE, 0.5, 0.7);
    }

    // ---- Radar (oben rechts)
    const rcx = W - 30,
      rcy = 30;
    hud.sprite2d('radar', rcx - 22.5, rcy - 22.5, 1, [0.5, 0.3, 0.8]);
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    const sc = 20 / 15;
    // Tech-Labor: Laserschranken als rote Striche (brennt) bzw. blinkend (zündet gleich), heile Versuchstanks als Punkt in ihrer Farbe
    for (const l of g.lab.lasers) {
      if (l.state === 0 || (l.state === 1 && !(Math.floor(ui.clock * 8) & 1))) continue;
      const n = Math.max(2, Math.round(l.len * sc * 0.8));
      for (let i = 0; i <= n; i++) {
        const dx = l.ax + (l.bx - l.ax) * (i / n) - g.x,
          dz = l.az + (l.bz - l.az) * (i / n) - g.z;
        const px = (-fz * dx + fx * dz) * sc,
          py = -(fx * dx + fz * dz) * sc;
        if (Math.hypot(px, py) > 18) continue;
        hud.fill(Math.round(rcx + px - 0.5), Math.round(rcy + py - 0.5), 1, 1, LASER_COL, l.state === 2 ? 1 : 0.6);
      }
    }
    for (const t of g.lab.tanks) {
      if (t.down > 0) continue;
      const dx = t.x - g.x,
        dz = t.z - g.z;
      const px = (-fz * dx + fx * dz) * sc,
        py = -(fx * dx + fz * dz) * sc;
      if (Math.hypot(px, py) > 18) continue;
      hud.fill(Math.round(rcx + px - 0.5), Math.round(rcy + py - 1), 1, 2, TANKS[t.kind].col, 0.9);
    }
    // Fallgitter: rot = unten, gelb blinkend = wechselt gleich, ein matter Punkt = offen
    for (const gt of gates) {
      const dx = gt.x - g.x,
        dz = gt.z - g.z;
      let px = (-fz * dx + fx * dz) * sc,
        py = -(fx * dx + fz * dz) * sc;
      if (gt.seal > 0) {
        // Eissiegel: das, was gerade lädt, zeigt auch aus der Ferne die Richtung (am Rand des Radars);
        // die übrigen sind matte Punkte, gebrochene verschwinden
        if (!gt.closed) continue;
        const due = g.seals.due(gt);
        const l = Math.hypot(px, py);
        if (l > 19) {
          if (!due) continue;
          px *= 19 / l;
          py *= 19 / l;
        }
        if (due) {
          if (g.seals.breakIn <= 0 || Math.floor(ui.clock * 8) & 1) hud.fill(Math.round(rcx + px - 1.5), Math.round(rcy + py - 1.5), 3, 3, g.seals.breakIn > 0 ? WHITE : RIME, 1);
        } else hud.fill(Math.round(rcx + px - 1), Math.round(rcy + py - 1), 2, 2, RIME, 0.35);
        continue;
      }
      if (Math.hypot(px, py) > 18) continue;
      const due = g.gates.due(gt);
      if (due && Math.floor(ui.clock * 6) & 1) hud.fill(Math.round(rcx + px - 1.5), Math.round(rcy + py - 1.5), 3, 3, GATE_DUE, 1);
      else if (g.gates.down(gt)) hud.fill(Math.round(rcx + px - 1.5), Math.round(rcy + py - 1.5), 3, 3, GATE_SHUT, 0.6);
      else hud.fill(Math.round(rcx + px - 0.5), Math.round(rcy + py - 0.5), 1, 1, GATE_FREE, 0.2);
    }
    // Brutpforten: ein kleines Kreuz dort, woher der Nachschub kommt (am Rand, wenn es weiter weg liegt) –
    // so sieht man, wo die Front steht und wo der Rücken frei ist
    for (const r of g.rifts.list) {
      const dx = r.x - g.x,
        dz = r.z - g.z;
      let px = (-fz * dx + fx * dz) * sc,
        py = -(fx * dx + fz * dz) * sc;
      const l = Math.hypot(px, py);
      if (l > 19) {
        px *= 19 / l;
        py *= 19 / l;
      }
      const a = 0.4 + 0.6 * r.glow;
      hud.fill(Math.round(rcx + px - 1.5), Math.round(rcy + py - 0.5), 3, 1, RIFT, a);
      hud.fill(Math.round(rcx + px - 0.5), Math.round(rcy + py - 1.5), 1, 3, RIFT, a);
    }
    // Turmsturm: die Treppenhäuser, aus denen nach dem Alarm Verstärkung kommt (ein Kreuz wie die Pforten) –
    // und, sobald die Etage gesichert ist, der Aufzug nach oben (blinkt, am Rand, wenn er weiter weg liegt)
    const tw = g.tower.floor;
    if (tw) {
      // (ebenso die Schlüsselkarte, die Tür, zu der sie passt, und eine Tür, die eben aufgegangen ist)
      const spots: { x: number; z: number; col: RGB | null }[] = [];
      const aim = g.tower.target;
      if (g.tower.secured) spots.push({ x: tw.exit.x, z: tw.exit.z, col: LIFT });
      else if (g.tower.alarm) for (const p of tw.entries) if (g.arena.reachable(p.x, p.z)) spots.push({ x: p.x, z: p.z, col: null });
      if (g.tower.fuse) spots.push({ x: g.tower.fuse.def.x, z: g.tower.fuse.def.z, col: CYAN });
      else if (g.tower.levers) for (const s of g.tower.levers.at) s.done || spots.push({ x: s.def.x, z: s.def.z, col: s.def.col });
      else if (g.tower.card) spots.push({ x: g.tower.card.x, z: g.tower.card.z, col: CARD });
      else if (aim && !g.tower.secured) spots.push({ x: aim.door.x, z: aim.door.z, col: aim.col });
      for (const p of spots) {
        const dx = p.x - g.x,
          dz = p.z - g.z;
        let px = (-fz * dx + fx * dz) * sc,
          py = -(fx * dx + fz * dz) * sc;
        const l = Math.hypot(px, py);
        if (l > 19) {
          px *= 19 / l;
          py *= 19 / l;
        }
        if (p.col) {
          if (Math.floor(ui.clock * 5) & 1) hud.fill(Math.round(rcx + px - 2), Math.round(rcy + py - 2), 4, 4, p.col, 1);
          else hud.fill(Math.round(rcx + px - 1), Math.round(rcy + py - 1), 2, 2, p.col, 0.6);
        } else {
          hud.fill(Math.round(rcx + px - 1.5), Math.round(rcy + py - 0.5), 3, 1, EMBER, 0.5);
          hud.fill(Math.round(rcx + px - 0.5), Math.round(rcy + py - 1.5), 1, 3, EMBER, 0.5);
        }
      }
    }
    for (const e of g.enemies) {
      // ein Alb, der sich verbirgt, steht auch nicht auf dem Radar – nur sein Mal verriete ihn
      if (e.veil > 0.5 && !e.mark && !g.director.lastFew) continue;
      const dx = e.x - g.x,
        dz = e.z - g.z;
      let px = (-fz * dx + fx * dz) * sc,
        py = -(fx * dx + fz * dz) * sc;
      const l = Math.hypot(px, py);
      if (l > 19) {
        px *= 19 / l;
        py *= 19 / l;
      }
      const lord = e.type === 'lord';
      // Gezeichnete tragen die Farbe ihres Mals und fallen etwas größer aus
      const big = lord ? 4 : g.director.lastFew > 0 || e.type === 'brute' || e.type === 'flayer' || e.type === 'thief' || e.mark || e.banner ? 3 : 2;
      // ... und der Langfinger blinkt golden: eine Gelegenheit, kein Gegner
      const thief = e.type === 'thief';
      // ... und die Letzten einer Welle blinken: sie sind gesucht
      const wanted = g.director.lastFew > 0;
      const dot: RGB = (lord || thief || wanted) && Math.floor(ui.clock * 6) & 1 ? WHITE : e.mark ? MARKS[e.mark].col : e.def.gore;
      // wer die Fährte verloren hat, verblasst – und ein Haufen Gebein glimmt nur
      hud.fill(Math.round(rcx + px - big / 2), Math.round(rcy + py - big / 2), big, big, dot, e.state === 7 && !wanted ? 0.25 : lord || thief || wanted || e.mark ? 1 : e.track > TRACK_LOST ? 0.22 : 0.5);
    }
    for (const p of g.pickups) {
      const dx = p.x - g.x,
        dz = p.z - g.z;
      let px = (-fz * dx + fx * dz) * sc,
        py = -(fx * dx + fz * dz) * sc;
      const l = Math.hypot(px, py);
      if (p.kind === 'core' || p.kind === 'boon' || p.kind === 'life' || p.kind === 'arm') {
        // Kerne bleiben auch am Radarrand sichtbar: sie sind das Ziel der Welle – ebenso der Segen
        // am Altar und ein Lebenslicht
        if (l > 19) {
          px *= 19 / l;
          py *= 19 / l;
        }
        const big = Math.floor(ui.clock * 5) & 1 ? 3 : 2;
        hud.fill(Math.round(rcx + px - big / 2), Math.round(rcy + py - big / 2), big, big, p.kind === 'core' ? CORES[p.core].col : p.kind === 'boon' ? SOUL : p.kind === 'arm' ? WEAPONS[p.arm ?? 'shotgun'].col : CANDLE, 1);
      } else if (l < 19 && Math.floor(ui.clock * 5) & 1) hud.fill(Math.round(rcx + px), Math.round(rcy + py), 1, 1, WHITE, 1);
    }
    // die Hölle: droht oder tobt der Funkensturm, blinkt das nächste Dach als kleiner Giebel –
    // außer Reichweite bleibt er als Richtungsmarke am Radarrand hängen
    const roof = g.hell.shelter;
    if (roof) {
      const dx = roof.x - g.x,
        dz = roof.z - g.z;
      let px = (-fz * dx + fx * dz) * sc,
        py = -(fx * dx + fz * dz) * sc;
      const l = Math.hypot(px, py);
      if (l > 18) {
        px *= 18 / l;
        py *= 18 / l;
      }
      const rx0 = Math.round(rcx + px),
        ry0 = Math.round(rcy + py);
      const rc: RGB = Math.floor(ui.clock * 6) & 1 ? WHITE : SHELTER;
      hud.fill(rx0, ry0 - 2, 1, 1, rc, 1);
      hud.fill(rx0 - 1, ry0 - 1, 3, 1, rc, 1);
      hud.fill(rx0 - 2, ry0, 5, 1, rc, 1);
      hud.fill(rx0 - 2, ry0 + 1, 1, 1, rc, 1);
      hud.fill(rx0 + 2, ry0 + 1, 1, 1, rc, 1);
    }
    hud.fill(rcx - 1, rcy - 1, 2, 2, WHITE, 0.6);
    hud.fill(rcx - 0.5, rcy - 4, 1, 3, WHITE, 0.3);

    // ---- Einblendungen
    if (ui.unlockT > 0 && (ui.unlockT > 0.5 || Math.floor(ui.unlockT * 16) & 1)) {
      // neue Arena freigeschaltet – wichtiger als das Wellen-Banner, dessen Zeile zum Kern bleibt
      if (ui.unlockT < 5.2 || Math.floor(ui.clock * 12) & 1) hud.text('NEUE ARENA FREIGESCHALTET', cx, 43, 1, YELLOW, 0.5, 0.8);
      hud.text(ui.earned, cx + 2, 55 + 2, 3, EMBER, 0.5, 0.3, false);
      hud.text(ui.earned, cx, 55, 3, WHITE, 0.5, 0.6, false);
      // der Untertitel der Welle bleibt lesbar; ein Vorzeichen bringt seinen Namen mit
      const pre = g.mutator && g.banner === MUTATORS[g.mutator].name ? g.banner + ': ' : '';
      if (g.bannerT > 0 && g.bannerSub) hud.text(pre + g.bannerSub, cx, 84, 1, g.bannerSubCol, 0.5, 0.7);
    } else if (g.bannerT > 0 && (g.bannerT > 0.5 || Math.floor(g.bannerT * 16) & 1)) {
      const s = g.bannerT > 2.45 && g.bannerT < 2.6 ? 4 : 3;
      // weiße Banner tragen die übliche Magenta-Kante, farbige (Blutmond) ihre eigene, dunklere
      const bc = g.bannerCol;
      const plain = bc[1] > 0.9;
      hud.text(g.banner, cx + 2, 52 + 2, s, plain ? MAGENTA : [bc[0] * 0.4, bc[1] * 0.4, bc[2] * 0.4], 0.5, 0.3, false);
      hud.text(g.banner, cx, 52, s, bc, 0.5, plain ? 0.6 : 0.9, false);
      if (g.bannerSub) hud.text(g.bannerSub, cx, 52 + s * 7 + 6, 1, g.bannerSubCol, 0.5, 0.7);
    }
    if (g.multiT2 > 0 && (g.multiT2 > 0.4 || Math.floor(g.multiT2 * 18) & 1)) {
      // Multikill: springt kurz groß auf, bleibt dann klein stehen
      const punch = g.multiT2 > 1.62;
      // unter einem Banner rückt er tiefer, damit sich nichts überdeckt
      const my = g.bannerT > 0 || ui.unlockT > 0 ? 100 : H / 2 - 46;
      hud.text(g.multi, cx, my - (punch ? 4 : 0), punch ? 2 : 1, punch ? WHITE : g.multiCol, 0.5, 0.9);
    }
    if (g.popupT > 0 && (g.popupT > 0.4 || Math.floor(g.popupT * 18) & 1)) {
      const rise = Math.round((1.5 - Math.min(1.5, g.popupT)) * 6);
      hud.text(g.popup, cx, H / 2 + 26 - rise, 2, g.popupCol, 0.5, 0.8);
    }
    if (g.introT > 0 && (g.introT > 0.5 || Math.floor(g.introT * 16) & 1)) {
      // eine neue Art stellt sich vor, eine Rotte zieht ein: Titel in ihrer Farbe, darunter eine Zeile dazu
      const fresh = g.introT > g.introLen - 0.4 && Math.floor(ui.clock * 14) & 1;
      hud.text(g.intro, cx, H / 2 + 48, 1, fresh ? WHITE : g.introCol, 0.5, 0.8);
      hud.text(g.introTip, cx, H / 2 + 59, 1, WHITE, 0.5, 0.35);
    }
    hud.ox = hud.oy = 0;
  }

  // ---------------------------------------------------------------- Overlays
  if (ui.mode === 'dead') {
    drawDead(r, g, ui);
  }
}
