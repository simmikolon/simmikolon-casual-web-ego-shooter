// HUD und Menüs. Alles wird in denselben Niedrig-Auflösungs-Puffer gezeichnet
// wie die Welt und bekommt dadurch Bloom und Röhren-Look gratis dazu.
import { lordWave } from './game/data/waves';
import { FROST_TIME, type Game } from './game/game';
import { CORES, stageAt, STAGES } from './game/data/arms';
import { GOLD, INFERNO, MARKS, WINE } from './game/data/enemies';
import { MERCY_TEXT } from './game/mercy';
import { PACTS } from './game/data/pacts';
import { MUTATORS, PERKS, type PerkId } from './game/data/perks';
import { CANDLE, FROST, LOW_HP, SOUL } from './game/common';
import { DISCHARGE_LEVEL } from './game/weapons/discharge';
import { AUTO_RANGE } from './game/weapons/gun';
import { TRACK_LOST } from './game/ai/brood';
import { type Deal, Pact } from './game/ai/pact';
import { GATE_DUE, GATE_FREE, GATE_SHUT } from './game/mechanics/gates';
import { SEAR_OUT } from './game/mechanics/hell';
import type { Difficulty } from './game/difficulty';
import { visorInset } from './art/visor';
import type { Renderer, RGB } from './gfx/renderer';
import { angDiff, clamp } from './core/util';
import { dashBar, dashCount, dashLines } from './hud/dash';
import { coreCards, drawRelic, drawRelicPanel } from './hud/relic';
import * as arena from './hud/arena';
import type { Frame } from './hud/frame';
import { type ArenaSpot, drawTitle, type Page } from './hud/titel';
import { ASH, BONE, DULL_INK, ember, GLOW, HOT, HOT_INK, IRON, plate, pointers, row as bar, STEEL_INK, ticks, word } from './hud/eisen';
import { drawWord, inkOf } from './hud/lettering';
import { drawBonus, drawCard, drawCry, drawStage, drawTicker } from './hud/notes';
import { BLOOD, box, cardTab, COL_W, CURSE, CYAN, DIM, dim, EMBER, headline, INK, keyLine, LAV, mmss, OFF, PANEL, perkRow, PINK, RED, tagline, title, WHITE, YELLOW } from './hud/kit';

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
export type SliderId = 'sens' | 'padLook' | 'padDead' | 'touchMove' | 'touchLook' | 'fov' | 'blur' | 'shake' | 'gore';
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
  /** Wackeln der Kamera bei Treffern, Schüssen und Explosionen: Stärke (0 = aus, 1 = wie gedacht) */
  shake: { min: 0, max: 1.5, step: 0.25, def: 1, fmt: (v) => (v <= 0 ? 'AUS' : Math.round(v * 100) + '%') },
  /** Blut: wie viel spritzt, klebt und tropft (0 = keins, 1 = wie gedacht) */
  gore: { min: 0, max: 2, step: 0.25, def: 1, fmt: (v) => (v <= 0 ? 'AUS' : Math.round(v * 100) + '%') },
};

/** Schalter des Einstellungsmenüs (an/aus) */
/** detail: Auflösung der Welt – an = HIGH (480p, Standard), aus = LOW (240p) */
export type FlagId = 'auto' | 'detail' | 'visor' | 'fps' | 'curve' | 'lines' | 'bloom' | 'fringe' | 'grain' | 'vignette';
/** Stufen des Gegnerkontrasts, wie sie in der Zeile stehen */
export const CONTRASTS = ['AUS', 'NORMAL', 'STARK'] as const;

/**
 * Zeilen des Einstellungsmenüs: die erste ist immer die Reiterleiste der Seiten, die letzte „Zurück“.
 * Steuerung: die Steuerungsart, darunter ihre Regler, dann Auto-Feuer. Bild: Detail (Auflösung), Sichtfeld,
 * Bewegungsunschärfe, Wackeln, Blut, Helm-Visier, Bildzeit-Anzeige. Shader: was beim Nachbearbeiten des Bildes an ist, und der Gegnerkontrast.
 */
export type SetRow = 'page' | 'dev' | SliderId | FlagId | 'contrast' | 'back';
const DEV_ROWS: readonly (readonly SliderId[])[] = [['sens'], ['padLook', 'padDead'], ['touchLook', 'touchMove']];
export const settingRows = (page: number, dev: number): SetRow[] =>
  page === PAGE_CONTROLS
    ? ['page', 'dev', ...DEV_ROWS[dev], 'auto', 'back']
    : page === PAGE_VIEW
      ? ['page', 'detail', 'fov', 'blur', 'shake', 'gore', 'visor', 'fps', 'back']
      : ['page', 'curve', 'lines', 'bloom', 'fringe', 'grain', 'vignette', 'contrast', 'back'];
/** so viele Zeilen stehen unter der Reiterleiste höchstens – danach richtet sich die Karte mit der Erklärung, damit sie nicht springt */
const SET_MAX_ROWS = Math.max(...[0, 1, 2].flatMap((p) => [0, 1, 2].map((d) => settingRows(p, d).length - 1)));
const isSlider = (row: SetRow): row is SliderId => row in SLIDERS;

export interface Ui {
  mode: Mode;
  clock: number;
  best: number;
  newBest: boolean;
  /** Arenen: schnellster Sieg (s, 0: noch keiner) – und ob diese Partie es war */
  bestTime: number;
  newTime: boolean;
  muted: boolean;
  /** Werte der Schieberegler ... */
  sliders: Record<SliderId, number>;
  /** ... und der Schalter */
  flags: Record<FlagId, boolean>;
  /** Gegnerkontrast: Stufe aus CONTRASTS */
  contrast: number;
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
  /** gewonnen: das Ergebnis steht da wie nach dem Tod, nur mit besserem Ausgang */
  won: boolean;
  /** ... und gewählt ist die Arena, die auf die eben bezwungene folgt */
  onward: boolean;
  /** so lange steht das Ergebnis schon da (s) */
  overT: number;
  // ---- Auswahl (Titel und nach dem Tod): die Arena
  /** so viele stehen zur Wahl */
  arenas: number;
  /** gewählt ist die ... (ab 0) */
  sel: number;
  selName: string;
  selOpen: boolean;
  /** Bedingung, falls sie noch gesperrt ist, z. B. „SCHAFFE WELLE 8 IM KLOSTERHOF“ */
  selNeed: string;
  /** so viele Wellen hat sie, und wer am Ende wartet */
  selWaves: number;
  selLord: string;
  /** so lange ist sie schon gewählt (s) */
  selT: number;
  /** je Schwierigkeitsgrad: Bestwert und schnellster Sieg dort (s; 0: noch keiner) */
  ranks: readonly { score: number; time: number }[];
  /** welche Arenen offen und welche schon bezwungen sind, gleich auf welcher Stufe */
  open: readonly boolean[];
  beaten: readonly boolean[];
  /** gewählter Schwierigkeitsgrad */
  diff: Difficulty;
  // ---- Freischaltung in der laufenden Partie
  /** diese Welle muss man schaffen, um die nächste Arena freizuschalten (0 = nichts mehr offen) */
  goal: number;
  goalName: string;
  /** in dieser Partie freigeschaltete Arena ('' = keine) */
  earned: string;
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
  // ---- Titel
  /** so lange läuft der Vorspann schon (s; -1: er ist vorbei) */
  intro: number;
  /** seine Seite, und seit wann sie offen ist (s) */
  page: Page;
  pageT: number;
  /** markierter Eintrag der Startseite */
  menuSel: number;
  /** worüber der Zeiger auf der Arenen-Seite steht */
  spot: ArenaSpot;
  /** der Zeiger steht über der Zeile des Schwierigkeitsgrads (nach dem Tod) */
  diffHover: boolean;
  /** ... bzw. über der Zeile der Arena */
  selHover: boolean;
}

/** Warnmarke für den Blick des Basilisken */
const GAZE: RGB = [1, 0.6, 0.15];
/** Warnung vor dem Funkensturm der Hölle */
const CINDER_DUE: RGB = [1, 0.62, 0.22];
/** Warnung vor der Nebelflut der Nebelklamm: fahles Nebelgrün */
const MIST_DUE: RGB = [0.62, 0.95, 0.86];
/** Schein der Taschenlampe */
const LAMP: RGB = [1, 0.93, 0.7];
/** Glut auf der Haut, kurz vor dem Entflammen */
const WHITE_HOT: RGB = [1, 0.86, 0.5];
/** Seelenlicht: so leuchten die Laternen unter den Dächern der Hölle – und so zeigt das Radar das nächste Dach */
const SHELTER: RGB = [0.46, 0.9, 1];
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
  SET_H = 12,
  SET_GAP = 1,
  SET_W = COL_W;
/** Wertebereich rechts in jeder Zeile: Pfeile und die Leiste der Empfindlichkeit, vom rechten Rand aus gemessen */
const SET_LEFT = 104,
  SET_BAR0 = 91,
  SET_BAR_W = 45;
/** Nach dem Tod: Zeilen Nochmal, Arena, Schwierigkeit, Hauptmenü – dieselben Platten wie auf der Startseite, enger gesetzt */
const DEAD_Y = 150,
  DEAD_GAP = 3,
  DEAD_ROWS = 4,
  DEAD_VALUE_W = 122;
const DEAD_ROW_H = [27, 13, 13, 13] as const;
/** ... und der Schriftzug darüber: so hoch sind seine Lettern samt Klingen */
const DEAD_WORD = 23;
/** ... die Zeile, die ins Hauptmenü führt */
const DEAD_QUIT = 3;
const deadTop = (i: number): number => {
  let y = DEAD_Y;
  for (let k = 0; k < i; k++) y += DEAD_ROW_H[k] + DEAD_GAP;
  return y;
};
/** Pause: Zeilen Weiterspielen (groß), Einstellungen und Hauptmenü; darunter die Karte der Segen */
const PAUSE_Y = 54;
export const PAUSE_ROWS = 3;
export const PAUSE_RESUME = 0,
  PAUSE_SETTINGS = 1,
  PAUSE_QUIT = 2;
const PAUSE_GAP = 4;
const PAUSE_ROW_H = [27, 14, 14] as const;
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
/** ... im Einstellungsmenü ein Stück tiefer: seine Liste ist lang */
const SET_FOOT = FOOT_Y + 6;

/** Nach dem Tod: trifft ein Klick/Tap die Zeile der Arena? (fx, fy) in Anteilen des Bildes. Liefert -1 (vorherige), 1 (nächste) oder 0. */
export function selectorHit(W: number, H: number, fx: number, fy: number, mode: Mode): number {
  return mode === 'dead' ? deadRowHit(W, fx * W, fy * H, 1) : 0;
}

/** Nach dem Tod: trifft (x, y) die Zeile row (1 = Arena, 2 = Schwierigkeit, 3 = Hauptmenü)? Links auf dem Pfeil -1, sonst 1, daneben 0. */
function deadRowHit(W: number, x: number, y: number, row: number): number {
  const y0 = deadTop(row);
  if (y < y0 - DEAD_GAP / 2 || y >= y0 + DEAD_ROW_H[row] + DEAD_GAP / 2 || Math.abs(x - W / 2) > COL_W / 2 + 2) return 0;
  if (row === DEAD_QUIT) return 1;
  const vx = Math.round(W / 2 - COL_W / 2) + COL_W - DEAD_VALUE_W;
  return x >= vx - 6 && x < vx + 14 ? -1 : 1;
}

/** ... oder die des Schwierigkeitsgrads? Liefert -1 (leichter), 1 (härter) oder 0. */
export function diffHit(W: number, H: number, fx: number, fy: number, mode: Mode): number {
  return mode === 'dead' ? deadRowHit(W, fx * W, fy * H, 2) : 0;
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

/** Fußzeile unter einer feinen Linie: Zeilen aus Taste/Wirkung-Paaren; eine Zeile mit Abstand davor bekommt null davor. */
function footer(r: Renderer, lines: readonly (readonly (readonly [string, string])[] | null)[], at = FOOT_Y): void {
  const cx = r.W / 2;
  r.hud.fill(Math.round(cx - COL_W / 2), at - 6, COL_W, 1, IRON);
  let y = at;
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
  ['C', 'WÖLBUNG ' + (ui.flags.curve ? 'AN' : 'AUS')],
  ['F', 'VOLLBILD'],
];

/**
 * Pause: Schriftzug, darunter Arena und Schwierigkeit der Partie; die Zeilen Weiterspielen,
 * Einstellungen und Hauptmenü, darunter eine Karte mit den Segen der Partie und unten die Steuerung.
 */
function drawPause(r: Renderer, g: Game, ui: Ui): void {
  const hud = r.hud;
  const cx = r.W / 2;
  const x0 = Math.round(cx - COL_W / 2),
    x1 = x0 + COL_W;
  // zweimal: das Spiel tritt weiter zurück als im Titel
  dim(r);
  dim(r);
  title(r, 'PAUSE', 11);
  tagline(r, [[g.arena.def.name, BONE], ['-', ASH], [g.diff.name, g.diff.col]], 39);
  // Weiterspielen (ein Klick irgendwohin genügt), Einstellungen, Hauptmenü – die markierte Zeile leuchtet
  for (let i = 0; i < PAUSE_ROWS; i++) {
    const y = pauseTop(i),
      h = PAUSE_ROW_H[i];
    const ty = y + Math.round((h - 7) / 2);
    const on = i === ui.pauseSel;
    bar(r, x0, y, COL_W, h, on, ui.clock);
    if (i === PAUSE_RESUME) {
      if (on) pointers(r, x0, y, COL_W, h, ui.clock);
      word(hud, 'WEITER', cx, y + 3, on ? HOT_INK : STEEL_INK, on ? 0.35 : 0);
      const key = ui.touch ? '' : ui.pad ? 'START' : '[P]';
      if (key) hud.text(key, x1 - 12, ty, 1, on ? HOT : ASH, 1);
      continue;
    }
    if (on) ticks(r, x0, y, COL_W, h, ui.clock);
    hud.text(i === PAUSE_SETTINGS ? 'EINSTELLUNGEN' : 'HAUPTMENÜ', x0 + 12, ty, 1, on ? WHITE : BONE, 0, on ? 0.3 : 0);
    const key = ui.touch ? '' : i === PAUSE_SETTINGS ? (ui.pad ? 'Y' : '[O]') : ui.pad ? '' : '[Q]';
    if (key) hud.text(key, x1 - 12, ty, 1, on ? HOT : ASH, 1);
  }
  // Karte mit den Segen der Partie: bis acht mit Namen in zwei Spalten, mehr nur als Symbole
  const n = g.perkList.length;
  const cy = PAUSE_CARD_Y;
  const rows = Math.ceil(n / 2);
  const ch = n === 0 ? 22 : n <= PAUSE_NAMED ? 9 + rows * 11 + 1 : 26;
  plate(r, x0, cy, COL_W, ch);
  cardTab(r, cx, cy, n > 0 ? [['SEGEN', ASH], ['' + n, BONE]] : [['SEGEN', ASH]]);
  if (n === 0) hud.text('KILLS FÜLLEN DIE SEELENSCHALE', cx, cy + 9, 1, ASH, 0.5);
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
      if (g.perks[id] > 1) hud.text('x' + g.perks[id], px + 14 + hud.textWidth(p.name) + 4, py + 1, 1, ASH);
    });
  }
  // unten die Steuerung, die man im Eifer vergisst, und die Schalter
  const dl = 'ENTLADUNG AB ' + STAGES.find((s) => s.level >= DISCHARGE_LEVEL)!.name;
  if (ui.touch) footer(r, [[['KNOPF RECHTS', dl]], [['KNOPF DARUNTER', 'SCHUB']]]);
  else if (ui.pad) footer(r, [[['B / RB', dl]], [['A / LB', 'SCHUB'], ['RT', 'FEUERN']], null, toggles(ui)]);
  else footer(r, [[['RECHTSKLICK / LEERTASTE', dl]], [['SHIFT / MITTLERE MAUSTASTE', 'SCHUB'], ['R', 'LADEN']], null, toggles(ui)]);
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
    // Eisen wie überall; die markierte trägt einen Rahmen in ihrer Farbe, der leuchtet, und außen die Zeiger
    if (on) box(r, x0, y, PICK_W, PICK_H, p.col, [p.col[0] * 0.16 + 0.03, p.col[1] * 0.16 + 0.02, p.col[2] * 0.16 + 0.05], 0.55 + 0.25 * Math.sin(ui.clock * 7));
    else plate(r, x0, y, PICK_W, PICK_H);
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
    hud.text(p.desc, tx, y + 22, 1, on ? BONE : ASH);
    if (!p.note) return;
    // reicht der Name bis unter den Vermerk, sitzt der als Schild oben auf dem Rahmen
    const w = hud.textWidth(p.note);
    const tight = tx + hud.textWidth(p.name, 2) + 6 > x1 - 6 - w;
    if (tight) hud.fill(x1 - 9 - w, y - 6, w + 5, 9, INK);
    hud.text(p.note, x1 - 6, tight ? y - 5 : y + 5, 1, p.noteCol ?? (on ? p.col : ASH), 1);
  });
  const yh = PICK_Y + cards.length * (PICK_H + PICK_GAP) + 2;
  if (ui.touch) hud.text(touchHint, cx, yh, 1, ASH, 0.5);
  else if (ui.pad) keyLine(r, [['STICK', 'WÄHLEN'], ['A', 'NEHMEN']], cx, yh);
  else keyLine(r, [['MAUS', 'WÄHLEN'], ['KLICK', 'NEHMEN'], ['1 2 3', 'DIREKT']], cx, yh);
  return yh;
}

/** Am Altar gerufen: unter welchem Pakt soll die Welle kommen? Zuerst: unter keinem. Rechts oben steht der Lohn. */
function drawPact(r: Renderer, g: Game, ui: Ui, offer: readonly Deal[]): void {
  dim(r);
  dim(r);
  title(r, 'PAKT', 16, [0.6, 0.3, 0.05]);
  const wave = g.wave + 1;
  tagline(r, lordWave(wave) ? [['WELLE ' + wave, BONE], ['MIT FÜRST', BLOOD]] : [['WELLE ' + wave + ' IST GERUFEN', BONE]], 48);
  const cards: Pick[] = [{ name: 'OHNE PAKT', desc: 'DIE WELLE KOMMT, WIE SIE IST', col: CYAN }];
  for (const d of offer) {
    const p = PACTS[d.id];
    cards.push({ name: p.name, desc: p.desc, col: p.col, note: '+ ' + Pact.wage(d), noteCol: YELLOW });
  }
  pickCards(r, ui, cards, 'ANTIPPEN ZUM WÄHLEN');
}

/** Am Altar kreisen zwei Kerne für das Relikt: einer davon – oder behalten, was man hat */
function drawCores(r: Renderer, g: Game, ui: Ui): void {
  dim(r);
  dim(r);
  title(r, 'KERN', 16, [0.08, 0.26, 0.55]);
  // (wer den Zwilling hat und Plasma trägt, soll wissen, wie er wieder zwei in die Hände bekommt)
  const split = g.perks.twin > 0 && g.core === 'plasma';
  tagline(r, split ? [['MIT JEDEM ANDEREN KERN WIEDER', BONE], ['LINKS UND RECHTS', WHITE]] : g.core ? [['DER ALTE GEHT VERLOREN', BONE]] : [['ER FORMT DEIN RELIKT', BONE]], 48);
  pickCards(r, ui, coreCards(g.rules.relic, g.core, g.perks), 'KERN ANTIPPEN ZUM NEHMEN');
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
  title(r, 'SEGEN', 16, [0.45, 0.08, 0.42]);
  tagline(r, arena.boonFrom(g), 48);
  const cards = choice.map((id): Pick => {
    const p = PERKS[id];
    const { desc, fits } = g.rules.perkWords(id);
    // was er gerade jetzt bewirken würde; mehrstufige Segen zeigen sonst, die wievielte Stufe das wäre
    return { name: p.name, desc, col: p.col, icon: 'perk_' + id, note: fits || (p.max > 1 ? g.perks[id] + 1 + '/' + p.max : undefined), noteCol: fits ? YELLOW : undefined };
  });
  const yh = pickCards(r, ui, cards, 'SEGEN ANTIPPEN ZUM NEHMEN');
  // die Segen, die man schon hat
  if (g.perkList.length > 0) {
    const cy = yh + 16;
    plate(r, x0, cy, PICK_W, 24);
    cardTab(r, cx, cy, [['BISHER', ASH], ['' + g.perkList.length, BONE]]);
    perkRow(r, g, cx, cy + 8, 16, true);
  }
}

/** Beschriftung jeder Zeile des Einstellungsmenüs */
/** Was man im Spiel drückt, je Steuerungsart (Maus, Controller, Touch) */
type KeyLines = readonly (readonly (readonly [string, string])[])[];
const KEYS: readonly KeyLines[] = [
  [
    [['WASD', 'LAUFEN'], ['MAUS', 'ZIELEN'], ['R', 'LADEN']],
    [['KLICK', 'FEUERN'], ['RECHTSKLICK', 'ENTLADUNG']],
    [['SHIFT', 'SCHUB'], ['P', 'PAUSE'], ['V', 'HELM-VISIER']],
  ],
  [
    [['STICKS', 'LAUFEN UND ZIELEN'], ['RT', 'FEUERN']],
    [['A / LB', 'SCHUB'], ['B / RB', 'ENTLADUNG']],
    [['START', 'PAUSE']],
  ],
  [
    [['LINKS', 'LAUFEN'], ['RECHTS', 'ZIELEN + FEUERN']],
    [['KNOPF RECHTS', 'ENTLADUNG']],
    [['KNOPF DARUNTER', 'SCHUB']],
  ],
];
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
  shake: 'WACKELN',
  gore: 'BLUT',
  visor: 'HELM-VISIER',
  fps: 'BILDZEIT',
  curve: 'CRT-WÖLBUNG',
  lines: 'INTERLACED',
  bloom: 'LEUCHTEN (BLOOM)',
  fringe: 'FARBSÄUME',
  grain: 'KÖRNUNG',
  vignette: 'VIGNETTE',
  contrast: 'GEGNERKONTRAST',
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
    case 'shake':
      return ['WIE STARK DIE KAMERA RUCKT: TREFFER,', 'RÜCKSTOSS, RAMMEN UND EXPLOSIONEN'];
    case 'gore':
      return ['WAS SPRITZT, AN WÄNDEN KLEBT UND VON', 'DER DECKE TROPFT - 100% IST SCHON VIEL'];
    case 'visor':
      return ['MASKE VOR DEN AUGEN: GEWÖLBTES GLAS,', keys ? 'ANZEIGEN IM VISIER, BLUT - TASTE V' : 'ANZEIGEN IM VISIER, BLUT AM GLAS'];
    case 'fps':
      return ['BILDER JE SEKUNDE UND BILDZEIT IN MS', 'LINKS AM RAND, MIT CPU, GPU, LICHTERN'];
    case 'curve':
      return ['ALTE BILDRÖHRE: GEWÖLBTES BILD', keys ? 'MIT RUNDEN ECKEN - TASTE C' : 'MIT RUNDEN ECKEN'];
    case 'lines':
      return ['BILDZEILEN UND LOCHMASKE WIE AUF DEM', 'RÖHRENFERNSEHER - AUCH OHNE WÖLBUNG'];
    case 'bloom':
      return ['HELLES STRAHLT ÜBER SEINEN RAND:', 'NEON, FEUER, MÜNDUNGSFEUER'];
    case 'fringe':
      return ['FARBSÄUME ZUM BILDRAND HIN,', 'STÄRKER BEI TREFFERN UND IM RAUSCH'];
    case 'grain':
      return ['FEINES RAUSCHEN ÜBER DEM GANZEN', 'BILD, WIE AUF ALTEM FILM'];
    case 'vignette':
      return ['DUNKLE ECKEN UND RÄNDER:', 'SIE LENKEN DEN BLICK IN DIE MITTE'];
    case 'contrast':
      return ['SAUM UM DEN UMRISS UND MEHR LICHT:', 'GEGNER HEBEN SICH VOM HINTERGRUND AB'];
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
  title(r, 'EINSTELLUNGEN', 14);
  const x0 = Math.round(cx - SET_W / 2),
    x1 = x0 + SET_W;
  const rows = settingRows(ui.setPage, ui.setDev);
  const sel = Math.min(ui.setSel, rows.length - 1);
  const nameOf = (row: SetRow): string => (row === 'back' ? (ui.setFrom === 'paused' ? 'ZURÜCK ZUR PAUSE' : 'ZURÜCK') : SET_NAMES[row]);
  // Reiterleiste: der Reiter der offenen Seite ist hell; ist die Leiste markiert, leuchtet er und trägt die Zeiger
  const barOn = sel === 0;
  for (let i = 0; i < PAGES.length; i++) {
    const [tx, tw] = tabBox(r.W, i);
    const open = i === ui.setPage;
    plate(r, tx, TAB_Y, tw, TAB_H, open ? (barOn ? ember(ui.clock) : 0.5) : 0);
    hud.text(PAGES[i], tx + tw / 2, TAB_Y + 1, 1, open ? (barOn ? WHITE : HOT) : ASH, 0.5, open ? 0.3 : 0);
  }
  if (barOn) ticks(r, x0, TAB_Y, SET_W, TAB_H, ui.clock);
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const y = setTop(i);
    const on = i === sel;
    plate(r, x0, y, SET_W, SET_H, on ? ember(ui.clock) : 0);
    const ty = y + Math.floor((SET_H - 7) / 2);
    if (on) ticks(r, x0, y, SET_W, SET_H, ui.clock);
    // die Regler einer Steuerungsart sind eingerückt: sie gehören zur Zeile darüber
    const sub = ui.setPage === PAGE_CONTROLS && isSlider(row) ? 4 : 0;
    hud.text(nameOf(row), x0 + 10 + sub, ty, 1, on ? WHITE : row === 'dev' ? GLOW : BONE, 0, on ? 0.3 : 0);
    if (row === 'back') {
      const key = ui.touch ? '' : ui.pad ? 'B' : '[ESC]';
      if (key) hud.text(key, x1 - 10, ty, 1, on ? HOT : ASH, 1);
      continue;
    }
    // Wert rechts, zwischen zwei Pfeilen
    const arrow = on ? HOT : ASH;
    hud.text('<', x1 - SET_LEFT, ty, 1, arrow, 0, on ? 0.5 : 0);
    hud.text('>', x1 - 15, ty, 1, arrow, 0, on ? 0.5 : 0);
    const mid = x1 - (SET_LEFT + 15) / 2 + 3;
    if (isSlider(row)) {
      const S = SLIDERS[row];
      const v = ui.sliders[row];
      const k = (v - S.min) / (S.max - S.min);
      const bx = x1 - SET_BAR0;
      hud.fill(bx - 1, ty + 1, SET_BAR_W + 2, 5, INK);
      hud.fill(bx, ty + 2, SET_BAR_W, 3, [0.13, 0.11, 0.16]);
      const w = Math.max(1, Math.round(SET_BAR_W * k));
      hud.fill(bx, ty + 2, w, 3, on ? HOT : [0.7, 0.42, 0.18], on ? 0.5 : 0.1);
      // die Grundeinstellung ist markiert
      hud.fill(bx + Math.round((SET_BAR_W * (S.def - S.min)) / (S.max - S.min)), ty + 1, 1, 5, ASH);
      hud.text(S.fmt(v), x1 - 21, ty, 1, on ? WHITE : BONE, 1, on ? 0.3 : 0);
    } else if (row === 'dev') {
      hud.text(DEVICES[ui.setDev], mid, ty, 1, HOT, 0.5, on ? 0.5 : 0.2);
    } else if (row === 'contrast') {
      const n = ui.contrast;
      hud.text(CONTRASTS[n], mid, ty, 1, n ? HOT : ASH, 0.5, n * 0.3);
    } else if (row !== 'page') {
      const val = ui.flags[row];
      // das Detail ist eine Wahl zwischen zwei Stufen, kein An/Aus
      if (row === 'detail') hud.text(val ? 'HIGH' : 'LOW', mid, ty, 1, val ? HOT : BONE, 0.5, val ? 0.4 : 0.2);
      else hud.text(val ? 'AN' : 'AUS', mid, ty, 1, val ? HOT : ASH, 0.5, val ? 0.4 : 0);
    }
  }
  // Steuerung: die Regler lassen Platz – dort steht, was welche Taste tut
  if (ui.setPage === PAGE_CONTROLS) {
    const ky = Math.round((setTop(rows.length) + setTop(SET_MAX_ROWS + 1)) / 2) - 17;
    plate(r, x0, ky, SET_W, 33);
    KEYS[ui.setDev].forEach((l, i) => keyLine(r, l, cx, ky + 3 + i * 10));
  }
  // Karte mit der Erklärung zur markierten Zeile; ihr Reiter nennt die Zeile. Sie steht immer unter der
  // längsten Liste, damit sie beim Wechsel der Seite nicht springt.
  const cy = setTop(SET_MAX_ROWS + 1) + 5;
  const lines = settingHelp(rows[sel], ui);
  plate(r, x0, cy, SET_W, 25);
  cardTab(r, cx, cy, [[sel === 0 ? PAGES[ui.setPage] : nameOf(rows[sel]), ASH]]);
  let ly = cy + (lines.length > 1 ? 7 : 11);
  for (const l of lines) {
    hud.text(l, cx, ly, 1, BONE, 0.5);
    ly += 9;
  }
  if (ui.touch) {
    r.hud.fill(x0, SET_FOOT - 6, COL_W, 1, IRON);
    hud.text('ZEILE ANTIPPEN ZUM ÄNDERN', cx, SET_FOOT, 1, ASH, 0.5);
  } else if (ui.pad) footer(r, [[['STEUERKREUZ', 'WÄHLEN UND ÄNDERN'], ['B', 'ZURÜCK']], null, toggles(ui)], SET_FOOT);
  else footer(r, [[['W/S', 'WÄHLEN'], ['A/D', 'ÄNDERN'], ['ESC', 'ZURÜCK']], null, toggles(ui)], SET_FOOT);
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

/**
 * Ergebniskarte nach dem Tod, von oben nach unten: Punkte, Bestwert, Trennlinie, drei Zeilen Zahlen,
 * dazu die Segen und die Freischaltung, falls es sie gibt. Liefert die Oberkante jeder Zeile relativ
 * zur Karte (-1 = entfällt) und deren Höhe.
 */
function resultLayout(g: Game, ui: Ui): { best: number; rule: number; stats: number; perks: number; unlock: number; h: number } {
  let y = 33;
  const best = ui.newBest || ui.newTime || ui.best > 0 ? y : -1;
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
 * Zeilen Nochmal, Arena, Schwierigkeit, Hauptmenü – darunter ein Hinweis.
 */
function drawDead(r: Renderer, g: Game, ui: Ui): void {
  const hud = r.hud;
  const cx = r.W / 2;
  const x0 = Math.round(cx - COL_W / 2),
    x1 = x0 + COL_W;
  const t = ui.overT;
  const won = ui.won;
  const L = resultLayout(g, ui);
  const ch = L.h;
  // Schriftzug + Abstand mit Reiter (14) + Karte, mittig zwischen 6 und der ersten Zeile unten
  const room = deadTop(0) - 6 - 6;
  const top = Math.max(7, Math.round(6 + (room - (DEAD_WORD + 14 + ch)) / 2));
  if (t > 0.5) {
    dim(r);
    // die Lettern schlagen eine nach der anderen ein; wer gefallen ist, von dessen Namen tropft es
    if (won) drawWord(hud, 'GESCHAFFT!', cx, top, inkOf(GOLD), t - 0.5, 9, 1, 8);
    else drawWord(hud, 'ERWISCHT!', cx, top, inkOf(PINK, true), t - 0.5, 9, 1, 9);
  }
  if (t > 0.8) {
    const y = top + DEAD_WORD + 14;
    plate(r, x0, y, COL_W, ch);
    cardTab(r, cx, y, [['PUNKTE', ASH], [g.diff.name, g.diff.col]]);
    hud.text(String(g.score), cx, y + 9, 3, WHITE, 0.5, 0.3);
    if (ui.newBest || ui.newTime) {
      const what = ui.newBest && ui.newTime ? 'NEUER BESTWERT UND BESTZEIT!' : ui.newTime ? 'NEUE BESTZEIT!' : 'NEUER BESTWERT!';
      if (Math.floor(ui.clock * 5) & 1) hud.text(what, cx, y + L.best, 1, YELLOW, 0.5, 0.8);
    } else if (L.best >= 0) keyLine(r, [['BESTWERT', '' + ui.best], ...(ui.bestTime > 0 ? [['BESTZEIT', mmss(ui.bestTime)] as const] : [])], cx, y + L.best, ASH, BONE);
    hud.fill(x0 + 16, y + L.rule, COL_W - 32, 1, IRON);
    let cy = y + L.stats;
    keyLine(r, [['ZEIT', mmss(g.rules.clock)], ['KILLS', '' + g.kills], ['WELLE', g.wave + '/' + g.rules.waves]], cx, cy, ASH, BONE);
    // der größte Multikill und die gestürzten Fürsten stehen dabei, sobald es sie gab
    const best = stageAt(g.bestLevel);
    const rausch: [string, string, RGB][] = [['RELIKT BIS', best.name, best.col]];
    if (g.bestMulti >= 3) rausch.push(['MULTIKILL', 'x' + g.bestMulti, BONE]);
    keyLine(r, rausch, cx, (cy += 10), ASH, BONE);
    const more: [string, string, RGB][] = [
      ['KERNE', '' + g.corePicks, BONE],
      ['ENTLADUNGEN', '' + g.discharge.count, BONE],
    ];
    if (g.lord.kills > 0) more.push(['FÜRSTEN', '' + g.lord.kills, CURSE]);
    keyLine(r, more, cx, (cy += 10), ASH, BONE);
    if (L.perks >= 0) perkRow(r, g, cx, y + L.perks, 16, true);
    // Freischaltung: geschafft – oder wie viel noch fehlt
    if (ui.earned) {
      if (Math.floor(ui.clock * 5) & 1) hud.text('FREIGESCHALTET: ' + ui.earned, cx, y + L.unlock, 1, YELLOW, 0.5, 0.8);
    } else if (won) hud.text(g.arena.def.name + ' IST BEZWUNGEN', cx, y + L.unlock, 1, GOLD, 0.5, 0.4);
    else if (ui.goal > 0) {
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
      bar(r, x0, y, COL_W, h, !locked, ui.clock);
      if (!locked) pointers(r, x0, y, COL_W, h, ui.clock);
      word(hud, locked ? 'GESPERRT' : ui.onward ? 'WEITER' : 'NOCHMAL', cx, y + 3, locked ? (warn ? STEEL_INK : DULL_INK) : HOT_INK, locked ? 0 : 0.35);
      const key = locked || ui.touch ? '' : ui.pad ? 'A' : '[R]';
      if (key) hud.text(key, x1 - 12, ty, 1, HOT, 1);
      continue;
    }
    if (i === DEAD_QUIT) {
      // zurück ins Hauptmenü: Bestwert und Freischaltungen sind schon gemerkt
      const on = ui.quitHover;
      bar(r, x0, y, COL_W, h, on, ui.clock);
      hud.text('HAUPTMENÜ', x0 + 12, ty, 1, on ? WHITE : BONE, 0, on ? 0.3 : 0);
      const key = ui.touch ? '' : ui.pad ? 'B' : '[Q]';
      if (key) hud.text(key, x1 - 12, ty, 1, on ? HOT : ASH, 1);
      continue;
    }
    // Arena bzw. Schwierigkeit: links die Beschriftung, rechts der Name zwischen seinen Pfeilen
    const on = i === 1 ? ui.selHover : ui.diffHover;
    bar(r, x0, y, COL_W, h, on, ui.clock);
    hud.text(i === 1 ? 'ARENA' : 'SCHWIERIGKEIT', x0 + 12, ty, 1, on ? WHITE : BONE, 0, on ? 0.3 : 0);
    const name = i === 1 ? ui.selName : ui.diff.name;
    const col: RGB = i === 1 ? (ui.selOpen ? HOT : GLOW) : ui.diff.col;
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
  } else if (ui.touch) hud.text('PFEILE ANTIPPEN ZUM WECHSELN', cx, hy, 1, ASH, 0.5);
  else if (ui.pad) keyLine(r, [['STEUERKREUZ', 'ARENA UND SCHWIERIGKEIT']], cx, hy);
  else keyLine(r, [['A/D', 'ARENA'], ['W/S', 'SCHWIERIGKEIT']], cx, hy);
}

/** Die eine Statuszeile unter der Welle */
const STATUS_Y = 20;

/** Was in der Arena gerade droht – die Warnung mit ihrer Frist, dann, solange es tobt, wohin man gehört. on: blinkt sie eben? */
function warning(g: Game, clock: number): { text: string; col: RGB; on: boolean } | null {
  const say = (text: string, col: RGB, rate: number): { text: string; col: RGB; on: boolean } => ({ text, col, on: (Math.floor(clock * rate) & 1) === 1 });
  // (ist die Arena bezwungen, tut nichts mehr weh)
  if (g.rules.won) return null;
  const { hell, mist } = g;
  if (hell.dueIn > 0) return say('FUNKENSTURM IN ' + Math.ceil(hell.dueIn) + ' - UNTER EIN DACH', CINDER_DUE, 6);
  if ((hell.left > 0 || hell.ablaze) && g.exposed) return say(hell.ablaze ? 'DU BRENNST! UNTER EIN DACH' : 'FUNKENSTURM! UNTER EIN DACH', BLOOD, 8);
  if (mist.dueIn > 0) return say('NEBELFLUT IN ' + Math.ceil(mist.dueIn) + ' - AN DER GLUT BLEIBT ES KLAR', MIST_DUE, 6);
  if (g.gates.shiftIn > 0 && g.arena.gates.some((gt) => g.gates.due(gt))) return say('GITTERWECHSEL IN ' + Math.ceil(g.gates.shiftIn), GATE_DUE, 5);
  return null;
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
    drawTitle(r, ui);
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
  if (ui.mode === 'choice' && g.rules.relic.offer) {
    drawCores(r, g, ui);
    return;
  }
  if (ui.mode === 'choice' && g.pact.offer) {
    drawPact(r, g, ui, g.pact.offer);
    return;
  }

  // (wer fällt, lässt sie sinken – danach ist das Bild frei fürs Ergebnis)
  // (hinter dem Tor einer Arena ebenso)
  const over = g.dead || (ui.mode === 'dead' && g.rules.won);
  if (!over || (g.dead && g.deadT < 0.6)) drawRelic({ r, g, ui, W, H, cx });
  if (!over) {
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
    const f: Frame = { r, g, ui, W, H, cx };
    // ---- im Schub: Striche am Rand, und wie viele er erwischt hat
    dashLines(f);
    dashCount(f);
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
        const n = (Math.floor(ui.clock * 9) + i * 2) % 3;
        const dy = Math.round(2 * Math.sin(ui.clock * 7 + i * 1.9));
        r.hands.sprite2d('hsaum' + n, x, r.H - 28 + lift + dy, 0.5, WHITE, 0.9, g.hell.ablaze ? 0.9 : 0.35 + 0.4 * heat);
      }
    }

    // ---- Leben (unten links)
    const low = g.hp <= g.maxHp * LOW_HP;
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

    // ---- Schub (über dem Leben): Symbol und Leiste, je Ladung ein Stück (hud/dash.ts)
    // mit Touch-Steuerung zeigt deren Schub-Knopf, wie weit er wieder bereit ist
    if (!ui.touch && ui.mode !== 'choice') dashBar(f);

    // ---- Raureif (über dem Schub): so lange ist die Brut noch erstarrt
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
      // drei kurze Strahlen, für jeden Kopf einer (der Strahler in der Mitte): sie gehen mit ihnen an und aus
      g.torch.lamps.forEach((l, i) => l.on && hud.fill(18, ly + 3 + [0, -2, 2][i], i ? 2 : 3, 1, lc, 0.7 * l.glow));
      hud.text('LAMPE', 24, ly + 1, 1, lc, 0, 0.3 * g.torch.glow);
    }

    drawRelicPanel(f);

    const D = g.director;
    // ---- Punkte, Zeit (oben links)
    const N = g.notes;
    const score = String(Math.round(N.score));
    hud.text(score, 8, 7, 2, WHITE, 0, N.bonus.t > 0.05 && N.bonus.t < 0.3 ? 0.7 : 0.1);
    const afterScore = 14 + hud.textWidth(score) * 2;
    // (Rufserie: so viel mehr ist alles wert)
    if (N.bonus.t > 0) drawBonus(f, afterScore, 7);
    else if (g.rules.bonus > 0) hud.text('+' + Math.round(100 * g.rules.bonus) + '%', afterScore, 7, 1, YELLOW, 0, 0.3);
    const time = mmss(g.rules.clock);
    hud.text(time, 8, 25, 1, LAV);
    hud.text(ui.best > 0 ? 'BEST ' + Math.max(ui.best, g.score) : 'KILLS ' + g.kills, 16 + hud.textWidth(time), 25, 1, DIM);
    const gaugeY = arena.gauge(f);
    perkRow(r, g, 8, gaugeY, 7);
    drawCard(f, gaugeY + Math.ceil(g.perkList.length / 7) * 14 + 6);

    // ---- Kopfzeile (oben Mitte): wo man ist, das Vorzeichen (in seiner Farbe) und der Zorn: so viele Fürsten sind gefallen
    const wTxt = arena.where(g),
      mTxt = g.mutator ? '  ' + MUTATORS[g.mutator].name : '',
      zTxt = g.lord.kills > 0 ? '   ZORN ' + g.lord.kills : '';
    const wx0 = Math.round(cx - hud.textWidth(wTxt + mTxt + zTxt) / 2);
    hud.text(wTxt, wx0, 7, 1, LAV);
    if (g.mutator) hud.text(mTxt, wx0 + hud.textWidth(wTxt), 7, 1, MUTATORS[g.mutator].col, 0, 0.4);
    if (zTxt) hud.text(zTxt, wx0 + hud.textWidth(wTxt + mTxt), 7, 1, DIM);
    // so viel der Welle ist gefallen; die Kerben zeigen, wo der nächste Schub beginnt
    if (!g.boss && D.phase !== 'rest') {
      const bw = 64,
        bx0 = Math.round(cx - bw / 2);
      hud.fill(bx0 - 1, 15, bw + 2, 3, INK);
      hud.fill(bx0, 16, bw, 1, [0.2, 0.14, 0.3]);
      hud.fill(bx0, 16, Math.round(bw * D.progress), 1, CYAN, 0.5);
      for (const m of D.marks) hud.fill(bx0 + Math.round(bw * m), 15, 1, 3, D.progress >= m ? CYAN : DIM);
    }
    // darunter genau eine Zeile: droht etwas in der Arena, geht das vor; sonst, was im Spiel ansteht.
    // (Nur neben einem Fürsten hat die Warnung ihre eigene Zeile unter seiner Leiste.)
    const alert = warning(g, ui.clock);
    // (links und rechts stehen Punkte und Radar; unter der Leiste des Fürsten ist mehr Platz)
    const room = W - 236;
    if (alert && !g.boss) {
      if (alert.on) headline(f, alert.text, STATUS_Y, room, alert.col, 0.7);
    } else {
      arena.status(f, STATUS_Y);
      if (alert?.on) headline(f, alert.text, STATUS_Y + 18, W - 120, alert.col, 0.7);
    }

    // ---- Radar (oben rechts)
    const rcx = W - 30,
      rcy = 30;
    hud.sprite2d('radar', rcx - 22.5, rcy - 22.5, 1, [0.5, 0.3, 0.8]);
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    const sc = 20 / 15;
    const gates = g.arena.gates;
    // Fallgitter: rot = unten, gelb blinkend = wechselt gleich, ein matter Punkt = offen
    for (const gt of gates) {
      const dx = gt.x - g.x,
        dz = gt.z - g.z;
      const px = (-fz * dx + fx * dz) * sc,
        py = -(fx * dx + fz * dz) * sc;
      if (Math.hypot(px, py) > 18) continue;
      const due = g.gates.due(gt);
      if (due && Math.floor(ui.clock * 6) & 1) hud.fill(Math.round(rcx + px - 1.5), Math.round(rcy + py - 1.5), 3, 3, GATE_DUE, 1);
      else if (g.gates.down(gt)) hud.fill(Math.round(rcx + px - 1.5), Math.round(rcy + py - 1.5), 3, 3, GATE_SHUT, 0.6);
      else hud.fill(Math.round(rcx + px - 0.5), Math.round(rcy + py - 0.5), 1, 1, GATE_FREE, 0.2);
    }
    arena.radar(f, rcx, rcy);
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
      const big = lord ? 4 : g.director.lastFew > 0 || e.type === 'brute' || e.type === 'flayer' || e.type === 'thief' || e.mark || e.banner || e.reel ? 3 : 2;
      // ... und der Langfinger blinkt golden: eine Gelegenheit, kein Gegner
      const thief = e.type === 'thief';
      // ... und die Letzten einer Welle blinken: sie sind gesucht
      const wanted = g.director.lastFew > 0;
      // ... wer taumelt, blinkt blau: den kann man jetzt rammen
      const dot: RGB = e.reel ? (Math.floor(ui.clock * 8) & 1 ? WHITE : MERCY_TEXT) : (lord || thief || wanted) && Math.floor(ui.clock * 6) & 1 ? WHITE : e.mark ? MARKS[e.mark].col : e.def.gore;
      // wer die Fährte verloren hat, verblasst – und ein Haufen Gebein glimmt nur
      hud.fill(Math.round(rcx + px - big / 2), Math.round(rcy + py - big / 2), big, big, dot, e.state === 7 && !wanted ? 0.25 : lord || thief || wanted || e.mark || e.reel ? 1 : e.track > TRACK_LOST ? 0.22 : 0.5);
    }
    for (const p of g.pickups) {
      const dx = p.x - g.x,
        dz = p.z - g.z;
      let px = (-fz * dx + fx * dz) * sc,
        py = -(fx * dx + fz * dz) * sc;
      const l = Math.hypot(px, py);
      if (p.kind === 'core' || p.kind === 'boon' || p.kind === 'life') {
        // Kerne bleiben auch am Radarrand sichtbar: sie sind das Ziel der Welle – ebenso der Segen
        // am Altar und ein Lebenslicht
        if (l > 19) {
          px *= 19 / l;
          py *= 19 / l;
        }
        const big = Math.floor(ui.clock * 5) & 1 ? 3 : 2;
        hud.fill(Math.round(rcx + px - big / 2), Math.round(rcy + py - big / 2), big, big, p.kind === 'core' ? CORES[p.core!].col : p.kind === 'boon' ? SOUL : CANDLE, 1);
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

    // ---- was das Spiel sagt, jedes an seinem Platz (hud/notes.ts)
    drawTicker(f);
    drawCry(f);
    drawStage(f);
    hud.ox = hud.oy = 0;
  }

  // ---------------------------------------------------------------- Overlays
  if (ui.mode === 'dead') {
    drawDead(r, g, ui);
  }
}
