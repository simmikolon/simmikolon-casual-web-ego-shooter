// HUD und Menüs. Alles wird in denselben Niedrig-Auflösungs-Puffer gezeichnet
// wie die Welt und bekommt dadurch Bloom und Röhren-Look gratis dazu.
import { lordWave } from './game/data/waves';
import { FROST_TIME, type Game } from './game/game';
import { CORES, stageAt, STAGES } from './game/data/arms';
import { GOLD, INFERNO, MARKS, WINE } from './game/data/enemies';
import { MERCY_TEXT } from './game/mercy';
import { PACTS } from './game/data/pacts';
import { WAFFEN, type WaffenId } from './game/data/arsenal';
import { MUTATORS, PERKS, type PerkId } from './game/data/perks';
import { CANDLE, FROST, LOW_HP, SOUL } from './game/common';
import { DISCHARGE_LEVEL } from './game/weapons/discharge';
import { TRACK_LOST } from './game/ai/brood';
import { type Deal, Pact } from './game/ai/pact';
import { GATE_DUE, GATE_FREE, GATE_SHUT } from './game/mechanics/gates';
import { SEAR_OUT } from './game/mechanics/hell';
import type { Difficulty } from './game/difficulty';
import { visorInset } from './art/visor';
import type { Renderer, RGB } from './gfx/renderer';
import { angDiff, clamp } from './core/util';
import { dashBar, dashCount, dashLines } from './hud/dash';
import { lootColor } from './game/draw/loot';
import { drawArsenal, drawArsenalPanel, waffenbild } from './hud/arsenal';
import { coreCards, drawRelic, drawRelicPanel } from './hud/relic';
import * as arena from './hud/arena';
import type { Frame } from './hud/frame';
import { drawSettings, type FlagId, type SliderId } from './hud/einstellungen';
import { badge } from './hud/knoepfe';
import { drawLaden, type LadenUi } from './hud/laden';
import { drawGate, type GateUi } from './hud/pforte';
import { type ArenaSpot, drawTitle, type Page } from './hud/titel';
import { BLITZ_COL } from './game/mechanics/gewitter';
import { SOG_COL } from './game/mechanics/sog';
import type { PadState } from './input';
import { ASH, BONE, DULL_INK, ember, GLOW, HOT, HOT_INK, IRON, plate, pointers, row as bar, STEEL_INK, ticks, word } from './hud/eisen';
import { type BroodUi, drawBrood, drawTrial } from './hud/brut';
import { drawKampf, drawLiegt, drawNach, type DuellUi } from './hud/duell';
import { drawGeld, drawTurmEnde, type TurmUi } from './hud/turm';
import { drawWord, inkOf } from './hud/lettering';
import { drawBonus, drawCard, drawCry, drawStage, drawTicker } from './hud/notes';
import { BLOOD, box, cardTab, COL_W, CURSE, CYAN, DIM, dim, EMBER, headline, INK, keyLine, LAV, mmss, OFF, PANEL, perkRow, PINK, RED, tagline, title, WHITE, YELLOW } from './hud/kit';

export type Mode = 'title' | 'playing' | 'paused' | 'choice' | 'dead' | 'settings' | 'brut' | 'laden';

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
  /** zuletzt wurde ein Gamepad benutzt: Auf den Schaltflächen stehen dessen Knöpfe */
  pad: boolean;
  /** ... und was daran gerade gedrückt ist (null: es ist keines da) */
  padNow: PadState | null;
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
  /** markierte Zeile nach dem Tod: 0 = Nochmal, 1 = Arena, 2 = Schwierigkeit, 3 = Hauptmenü */
  deadSel: number;
  // ---- Titel
  /** die Pforte davor: wer nicht 18 ist, kommt nicht hinein (null: sie steht offen) */
  gate: GateUi | null;
  /** so lange läuft der Vorspann schon (s; -1: er ist vorbei) */
  intro: number;
  /** Links zu Impressum und Datenschutz: worüber der Zeiger steht (-1: keiner; die Startseite und die Pforte zeigen sie) */
  legal: number;
  /** seine Seite, und seit wann sie offen ist (s) */
  page: Page;
  pageT: number;
  /** markierter Eintrag der Startseite */
  menuSel: number;
  /** worüber der Zeiger auf der Arenen-Seite steht */
  spot: ArenaSpot;
  // ---- Der Raum der Brut
  /** die Tafel (null: man ist nicht dort) */
  brut: BroodUi | null;
  /** ... oder der Kampf darin: gegen wen, und wie viele schon gefallen sind */
  trial: { name: string; kills: number } | null;
  /** Deathmatch: was eingestellt ist (der Kampf selbst: game.match) */
  duell: DuellUi;
  /** Der Turm: auf welcher Etage es losgeht – und der Laden in seinem Aufzug */
  turm: TurmUi;
  laden: LadenUi;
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
/** Nach dem Tod: Zeilen Nochmal, Arena, Schwierigkeit, Hauptmenü – dieselben Platten wie auf der Startseite, enger gesetzt */
export const DEAD_ROWS = 4;
export const DEAD_GO = 0,
  DEAD_ARENA = 1,
  DEAD_DIFF = 2,
  DEAD_QUIT = 3;
const DEAD_Y = 150,
  DEAD_GAP = 3,
  DEAD_VALUE_W = 122;
const DEAD_ROW_H = [27, 13, 13, 13] as const;
/** ... und der Schriftzug darüber: so hoch sind seine Lettern samt Klingen */
const DEAD_WORD = 23;
const deadTop = (i: number): number => {
  let y = DEAD_Y;
  for (let k = 0; k < i; k++) y += DEAD_ROW_H[k] + DEAD_GAP;
  return y;
};
/** Pause: Zeilen Weiterspielen (groß), Einstellungen und Hauptmenü; darunter die Karte der Segen */
const PAUSE_Y = 66;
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
/**
 * Nach dem Tod: Welche Zeile liegt unter (fx, fy), in Anteilen des Bildes? row: ihre Nummer (DEAD_GO …) oder -1; dir: auf dem
 * linken Pfeil von Arena und Schwierigkeit -1, überall sonst 1.
 */
export function deadHit(W: number, H: number, fx: number, fy: number): { row: number; dir: number } {
  const x = fx * W,
    y = fy * H;
  if (Math.abs(x - W / 2) > COL_W / 2 + 2) return { row: -1, dir: 1 };
  const vx = Math.round(W / 2 - COL_W / 2) + COL_W - DEAD_VALUE_W;
  for (let row = 0; row < DEAD_ROWS; row++) {
    const y0 = deadTop(row);
    if (y >= y0 - DEAD_GAP / 2 && y < y0 + DEAD_ROW_H[row] + DEAD_GAP / 2) return { row, dir: x >= vx - 6 && x < vx + 14 ? -1 : 1 };
  }
  return { row: -1, dir: 1 };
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

/**
 * Pause: Schriftzug, darunter Arena und Schwierigkeit der Partie; die Zeilen Weiterspielen,
 * Einstellungen und Hauptmenü und eine Karte mit den Segen der Partie.
 */
function drawPause(r: Renderer, g: Game, ui: Ui): void {
  const hud = r.hud;
  const cx = r.W / 2;
  const x0 = Math.round(cx - COL_W / 2),
    x1 = x0 + COL_W;
  // zweimal: das Spiel tritt weiter zurück als im Titel
  dim(r);
  dim(r);
  title(r, 'PAUSED', 23);
  tagline(r, [[ui.trial?.name ?? g.arena.def.name, BONE], ['-', ASH], [g.diff.name, g.diff.col]], 51);
  // Weiterspielen (ein Klick irgendwohin genügt), Einstellungen, Hauptmenü – die markierte Zeile leuchtet
  for (let i = 0; i < PAUSE_ROWS; i++) {
    const y = pauseTop(i),
      h = PAUSE_ROW_H[i];
    const ty = y + Math.round((h - 7) / 2);
    const on = i === ui.pauseSel;
    bar(r, x0, y, COL_W, h, on, ui.clock);
    if (i === PAUSE_RESUME) {
      if (on) pointers(r, x0, y, COL_W, h, ui.clock);
      word(hud, 'RESUME', cx, y + 3, on ? HOT_INK : STEEL_INK, on ? 0.35 : 0);
      if (ui.pad) badge(r, on ? 'A' : 'START', x1 - 4, y + h / 2);
      continue;
    }
    if (on) ticks(r, x0, y, COL_W, h, ui.clock);
    hud.text(i === PAUSE_SETTINGS ? 'SETTINGS' : ui.trial ? 'BACK TO THE HORDE' : 'MAIN MENU', x0 + 12, ty, 1, on ? WHITE : BONE, 0, on ? 0.3 : 0);
    if (ui.pad && (on || i === PAUSE_SETTINGS)) badge(r, on ? 'A' : 'Y', x1 - 4, y + h / 2);
  }
  // (im Raum der Brut und im Deathmatch gibt es keine Segen)
  if (ui.trial || g.match) return;
  // Karte mit den Segen der Partie: bis acht mit Namen in zwei Spalten, mehr nur als Symbole
  const n = g.perkList.length;
  const cy = PAUSE_CARD_Y;
  const rows = Math.ceil(n / 2);
  const ch = n === 0 ? 22 : n <= PAUSE_NAMED ? 9 + rows * 11 + 1 : 26;
  plate(r, x0, cy, COL_W, ch);
  cardTab(r, cx, cy, n > 0 ? [['BOONS', ASH], ['' + n, BONE]] : [['BOONS', ASH]]);
  if (n === 0) hud.text(g.turm ? 'FOR SALE IN THE ELEVATOR' : 'KILLS FILL THE SOUL CHALICE', cx, cy + 9, 1, ASH, 0.5);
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
}

/** Eine Karte zur Wahl: Symbol (falls es eins gibt), Name, Wirkung und rechts oben ein kurzer Zusatz */
interface Pick {
  name: string;
  desc: string;
  col: RGB;
  icon?: string;
  /** ein breites Bild am rechten Rand (eine Waffe) */
  bild?: string;
  note?: string;
  /** Farbe des Zusatzes (sonst: matt, auf der markierten Karte deren Farbe) */
  noteCol?: RGB;
}

/**
 * Die Karten einer Wahl untereinander in Spaltenbreite, die markierte leuchtet in ihrer Farbe. Liefert die Zeile, in der sie enden.
 */
function pickCards(r: Renderer, ui: Ui, cards: readonly Pick[]): number {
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
    if (p.bild) {
      const q = r.rects[p.bild],
        bx = x1 - 8 - q.w,
        by = y + 11 - Math.round(q.h / 2);
      hud.sprite2d(p.bild, bx + 1, by + 1, 1, INK);
      hud.sprite2d(p.bild, bx, by, 1, on ? p.col : LAV, on ? 0.35 : 0);
    }
    if (on && ui.pad) badge(r, 'A', x1 + 29, y + PICK_H / 2);
    if (!p.note) return;
    // reicht der Name bis unter den Vermerk, sitzt der als Schild oben auf dem Rahmen
    const w = hud.textWidth(p.note);
    const tight = tx + hud.textWidth(p.name, 2) + 6 > x1 - 6 - w;
    if (tight) hud.fill(x1 - 9 - w, y - 6, w + 5, 9, INK);
    hud.text(p.note, x1 - 6, tight ? y - 5 : y + 5, 1, p.noteCol ?? (on ? p.col : ASH), 1);
  });
  return PICK_Y + cards.length * (PICK_H + PICK_GAP) - PICK_GAP;
}

/** Am Altar gerufen: unter welchem Pakt soll die Welle kommen? Zuerst: unter keinem. Rechts oben steht der Lohn. */
function drawPact(r: Renderer, g: Game, ui: Ui, offer: readonly Deal[]): void {
  dim(r);
  dim(r);
  title(r, 'PACT', 16, [0.6, 0.3, 0.05]);
  const wave = g.wave + 1;
  tagline(r, lordWave(wave) ? [['WAVE ' + wave, BONE], ['WITH A LORD', BLOOD]] : [['WAVE ' + wave + ' HAS BEEN CALLED', BONE]], 48);
  const cards: Pick[] = [{ name: 'NO PACT', desc: 'THE WAVE COMES AS IT IS', col: CYAN }];
  for (const d of offer) {
    const p = PACTS[d.id];
    cards.push({ name: p.name, desc: p.desc, col: p.col, note: '+ ' + Pact.wage(d), noteCol: YELLOW });
  }
  pickCards(r, ui, cards);
}

/** Vor der ersten Welle, mit den klassischen Waffen: welche er mitnimmt */
function drawStartwaffe(r: Renderer, ui: Ui, wahl: readonly WaffenId[]): void {
  dim(r);
  dim(r);
  title(r, 'WEAPON', 16, [0.08, 0.26, 0.55]);
  tagline(r, [['TAKE ONE - THE ALTAR HOLDS THE REST', BONE]], 48);
  pickCards(r, ui, wahl.map((id) => ({ name: WAFFEN[id].eine.name, desc: WAFFEN[id].sagt, col: WAFFEN[id].col, bild: waffenbild(r, id) ?? undefined })));
}

/** Am Altar kreisen zwei Kerne für das Relikt: einer davon – oder behalten, was man hat */
function drawCores(r: Renderer, g: Game, ui: Ui): void {
  dim(r);
  dim(r);
  title(r, 'CORE', 16, [0.08, 0.26, 0.55]);
  // (wer den Zwilling hat und Plasma trägt, soll wissen, wie er wieder zwei in die Hände bekommt)
  const split = g.perks.twin > 0 && g.core === 'plasma';
  tagline(r, split ? [['ANY OTHER CORE BRINGS BACK', BONE], ['THE TWINS', WHITE]] : g.core ? [['THE OLD ONE IS LOST', BONE]] : [['IT SHAPES YOUR RELIC', BONE]], 48);
  pickCards(r, ui, coreCards(g.rules.relic, g.core, g.perks));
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
  title(r, 'BOON', 16, [0.45, 0.08, 0.42]);
  tagline(r, arena.boonFrom(g), 48);
  const cards = choice.map((id): Pick => {
    const p = PERKS[id];
    const { desc, fits } = g.rules.perkWords(id);
    // was er gerade jetzt bewirken würde; mehrstufige Segen zeigen sonst, die wievielte Stufe das wäre
    return { name: p.name, desc, col: p.col, icon: 'perk_' + id, note: fits || (p.max > 1 ? g.perks[id] + 1 + '/' + p.max : undefined), noteCol: fits ? YELLOW : undefined };
  });
  const foot = pickCards(r, ui, cards);
  // die Segen, die man schon hat
  if (g.perkList.length > 0) {
    const cy = foot + 18;
    plate(r, x0, cy, PICK_W, 24);
    cardTab(r, cx, cy, [['SO FAR', ASH], ['' + g.perkList.length, BONE]]);
    perkRow(r, g, cx, cy + 8, 16, true);
  }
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
 * Nach dem Tod: oben der Schriftzug und die Ergebniskarte, gemeinsam mittig im freien Raum; unten die Zeilen Nochmal, Arena,
 * Schwierigkeit und Hauptmenü, die markierte leuchtet. Ist die gewählte Arena gesperrt, steht darunter, was noch fehlt.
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
    if (won) drawWord(hud, 'SURVIVED!', cx, top, inkOf(GOLD), t - 0.5, 9, 1, 8);
    else drawWord(hud, 'BUTCHERED!', cx, top, inkOf(PINK, true), t - 0.5, 9, 1, 9);
  }
  if (t > 0.8) {
    const y = top + DEAD_WORD + 14;
    plate(r, x0, y, COL_W, ch);
    cardTab(r, cx, y, [['SCORE', ASH], [g.diff.name, g.diff.col]]);
    hud.text(String(g.score), cx, y + 9, 3, WHITE, 0.5, 0.3);
    if (ui.newBest || ui.newTime) {
      const what = ui.newBest && ui.newTime ? 'NEW BEST SCORE AND BEST TIME!' : ui.newTime ? 'NEW BEST TIME!' : 'NEW BEST SCORE!';
      if (Math.floor(ui.clock * 5) & 1) hud.text(what, cx, y + L.best, 1, YELLOW, 0.5, 0.8);
    } else if (L.best >= 0) keyLine(r, [['BEST SCORE', '' + ui.best], ...(ui.bestTime > 0 ? [['BEST TIME', mmss(ui.bestTime)] as const] : [])], cx, y + L.best, ASH, BONE);
    hud.fill(x0 + 16, y + L.rule, COL_W - 32, 1, IRON);
    let cy = y + L.stats;
    keyLine(r, [['TIME', mmss(g.rules.clock)], ['KILLS', '' + g.kills], ['WAVE', g.wave + '/' + g.rules.waves]], cx, cy, ASH, BONE);
    // der größte Multikill und die gestürzten Fürsten stehen dabei, sobald es sie gab
    const best = stageAt(g.bestLevel);
    const rausch: [string, string, RGB][] = [g.rules.arsenal ? ['PEAK FRENZY', 'X' + best.level, best.col] : ['RELIC PEAK', best.name, best.col]];
    if (g.bestMulti >= 3) rausch.push(['MULTIKILL', 'x' + g.bestMulti, BONE]);
    keyLine(r, rausch, cx, (cy += 10), ASH, BONE);
    const more: [string, string, RGB][] = [
      g.rules.arsenal ? ['SHOTS', '' + g.rules.arsenal.log.shots, BONE] : ['CORES', '' + g.corePicks, BONE],
      g.rules.arsenal ? ['ALT-FIRES', '' + g.rules.arsenal.log.zweit, BONE] : ['NOVAS', '' + g.discharge.count, BONE],
    ];
    if (g.lord.kills > 0) more.push(['LORDS', '' + g.lord.kills, CURSE]);
    keyLine(r, more, cx, (cy += 10), ASH, BONE);
    if (L.perks >= 0) perkRow(r, g, cx, y + L.perks, 16, true);
    // Freischaltung: geschafft – oder wie viel noch fehlt
    if (ui.earned) {
      if (Math.floor(ui.clock * 5) & 1) hud.text('UNLOCKED: ' + ui.earned, cx, y + L.unlock, 1, YELLOW, 0.5, 0.8);
    } else if (won) hud.text(g.arena.def.name + ' CONQUERED', cx, y + L.unlock, 1, GOLD, 0.5, 0.4);
    else if (ui.goal > 0) {
      const n = Math.max(1, ui.goal - g.cleared);
      hud.text((n === 1 ? 'ONE MORE WAVE' : n + ' MORE WAVES') + ' FOR ' + ui.goalName, cx, y + L.unlock, 1, EMBER, 0.5, 0.3);
    }
  }
  if (t <= 1.1) return;
  for (let i = 0; i < DEAD_ROWS; i++) {
    const y = deadTop(i),
      h = DEAD_ROW_H[i];
    const ty = y + Math.round((h - 7) / 2);
    const on = i === ui.deadSel;
    if (i === DEAD_GO) {
      const locked = !ui.selOpen;
      const warn = locked && ui.denyT > 0 && Math.floor(ui.clock * 14) & 1;
      const hot = on && !locked;
      bar(r, x0, y, COL_W, h, hot, ui.clock);
      if (on) pointers(r, x0, y, COL_W, h, ui.clock);
      word(hud, locked ? 'LOCKED' : ui.onward ? 'ONWARD' : 'RISE AGAIN', cx, y + 3, hot ? HOT_INK : locked && !warn ? DULL_INK : STEEL_INK, hot ? 0.35 : 0);
      if (ui.pad && hot) badge(r, 'A', x1 - 4, y + h / 2);
      continue;
    }
    bar(r, x0, y, COL_W, h, on, ui.clock);
    if (on) ticks(r, x0, y, COL_W, h, ui.clock);
    hud.text(i === DEAD_ARENA ? 'ARENA' : i === DEAD_DIFF ? 'DIFFICULTY' : 'MAIN MENU', x0 + 12, ty, 1, on ? WHITE : BONE, 0, on ? 0.3 : 0);
    if (i === DEAD_QUIT) {
      // (Bestwert und Freischaltungen sind da schon gemerkt)
      if (ui.pad) badge(r, on ? 'A' : 'B', x1 - 4, y + h / 2);
      continue;
    }
    // Arena bzw. Schwierigkeit: rechts der Name zwischen seinen Pfeilen; die der markierten Zeile locken
    const name = i === DEAD_ARENA ? ui.selName : ui.diff.name;
    const col: RGB = i === DEAD_ARENA ? (ui.selOpen ? HOT : GLOW) : ui.diff.col;
    const vx = x1 - DEAD_VALUE_W;
    const n = on ? Math.round(Math.sin(ui.clock * 5) * 1.5) : 0;
    const arrow = on ? WHITE : ASH;
    hud.text('<', vx - n, ty, 1, arrow, 0, on ? 0.5 : 0);
    hud.text('>', x1 - 15 + n, ty, 1, arrow, 0, on ? 0.5 : 0);
    hud.text(name, (vx + 5 + x1 - 15) / 2, ty, 1, col, 0.5, on ? 0.4 : 0.15);
  }
  // darunter: bei gesperrter Arena die Bedingung
  const hy = deadTop(DEAD_ROWS) - DEAD_GAP + 2;
  if (!ui.selOpen) {
    const warn = ui.denyT > 0 && Math.floor(ui.clock * 14) & 1;
    const col: RGB = warn ? WHITE : PINK;
    const w = hud.textWidth(ui.selNeed) + 13;
    hud.sprite2d('lock', cx - w / 2, hy - 1, 1, col, 0.4);
    hud.text(ui.selNeed, cx - w / 2 + 13, hy, 1, col, 0, 0.3);
  }
}

/** Die eine Statuszeile unter der Welle */
const STATUS_Y = 20;

/** Was in der Arena gerade droht – die Warnung mit ihrer Frist, dann, solange es tobt, wohin man gehört. on: blinkt sie eben? */
function warning(g: Game, clock: number): { text: string; col: RGB; on: boolean } | null {
  const say = (text: string, col: RGB, rate: number): { text: string; col: RGB; on: boolean } => ({ text, col, on: (Math.floor(clock * rate) & 1) === 1 });
  // (ist die Arena bezwungen, tut nichts mehr weh)
  if (g.rules.won) return null;
  const { hell, mist, gewitter, sog } = g;
  if (hell.dueIn > 0) return say('CINDERSTORM IN ' + Math.ceil(hell.dueIn) + ' - GET UNDER A ROOF', CINDER_DUE, 6);
  if ((hell.left > 0 || hell.ablaze) && g.exposed) return say(hell.ablaze ? "YOU'RE BURNING! GET UNDER A ROOF" : 'CINDERSTORM! GET UNDER A ROOF', BLOOD, 8);
  if (mist.dueIn > 0) return say('MIST TIDE IN ' + Math.ceil(mist.dueIn) + ' - THE LAVA KEEPS IT AWAY', MIST_DUE, 6);
  if (gewitter.dueIn > 0 || gewitter.danger(g.x, g.z)) {
    const wet = !!gewitter.danger(g.x, g.z, 0.3);
    return say(wet ? 'GET OUT OF THE WATER!' : 'LIGHTNING IN ' + Math.ceil(gewitter.dueIn) + ' - AWAY FROM THE WHEELS', BLITZ_COL, wet ? 9 : 6);
  }
  if (sog.dueIn > 0) return say('THE PULL IN ' + Math.ceil(sog.dueIn) + ' - BEHIND A WALL, AWAY FROM THE EDGE', SOG_COL, 6);
  if (sog.left > 0 && sog.grip(g.x, g.z) > 0.3) return say('THE PULL! RUN SOUTH', SOG_COL, 8);
  if (g.gates.shiftIn > 0 && g.arena.gates.some((gt) => g.gates.due(gt))) return say('GATES SHIFT IN ' + Math.ceil(g.gates.shiftIn), GATE_DUE, 5);
  return null;
}

export function drawHud(r: Renderer, g: Game, ui: Ui): void {
  const hud = r.hud;
  let W = r.W,
    H = r.H;
  let cx = W / 2;

  if (ui.gate) {
    drawGate(r, ui);
    return;
  }

  if (ui.mode === 'settings') {
    drawSettings(r, ui);
    return;
  }

  if (ui.mode === 'title') {
    drawTitle(r, ui);
    return;
  }

  if (ui.brut) {
    drawBrood(r, ui, ui.brut);
    return;
  }

  // Pause und Segenswahl sind eigene Bilder: Waffe und Anzeigen treten ganz zurück
  if (ui.mode === 'paused') {
    drawPause(r, g, ui);
    return;
  }
  if (ui.mode === 'laden') {
    drawLaden(r, g, ui);
    return;
  }
  if (ui.mode === 'choice' && g.rules.arsenal?.wahl) {
    drawStartwaffe(r, ui, g.rules.arsenal.wahl);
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
  const over = g.dead || (ui.mode === 'dead' && (g.rules.won || g.match !== null));
  if (!over || (g.dead && g.deadT < 0.6)) (g.rules.arsenal ? drawArsenal : drawRelic)({ r, g, ui, W, H, cx });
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
      hud.text('LAMP', 24, ly + 1, 1, lc, 0, 0.3 * g.torch.glow);
    }

    if (g.rules.arsenal) drawArsenalPanel(f);
    else drawRelicPanel(f);

    // (im Raum der Brut gibt es weder Punkte noch Wellen noch ein Radar)
    if (ui.trial) {
      drawTrial(r, cx, ui.trial.name, ui.trial.kills);
      hud.ox = hud.oy = 0;
      return;
    }

    if (g.match) {
      drawKampf(f);
      drawTicker(f);
      drawCry(f);
      drawStage(f);
      hud.ox = hud.oy = 0;
      return;
    }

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
    if (g.turm) drawGeld(f, 16 + hud.textWidth(time), 25);
    else hud.text(ui.best > 0 ? 'BEST ' + Math.max(ui.best, g.score) : 'KILLS ' + g.kills, 16 + hud.textWidth(time), 25, 1, DIM);
    const gaugeY = arena.gauge(f);
    perkRow(r, g, 8, gaugeY, 7);
    const unter = gaugeY + Math.ceil(g.perkList.length / 7) * 14;
    // (seltene Kerne aus den Lagern des Turms: eine eigene Reihe)
    const kerne = g.rules.arsenal?.kerne.list ?? [];
    kerne.forEach((k, i) => r.hud.sprite2d('core_' + k + '0', 8 + i * 14, unter, 1, WHITE, 0.3));
    drawCard(f, unter + (kerne.length ? 15 : 0) + 6);

    // ---- Kopfzeile (oben Mitte): wo man ist, das Vorzeichen (in seiner Farbe) und der Zorn: so viele Fürsten sind gefallen
    const wTxt = arena.where(g),
      mTxt = g.mutator ? '  ' + MUTATORS[g.mutator].name : '',
      zTxt = g.lord.kills > 0 ? '   WRATH ' + g.lord.kills : '';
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
      if (p.kind === 'core' || p.kind === 'waffe' || p.kind === 'boon' || p.kind === 'life') {
        // Kerne bleiben auch am Radarrand sichtbar: sie sind das Ziel der Welle – ebenso der Segen
        // am Altar und ein Lebenslicht
        if (l > 19) {
          px *= 19 / l;
          py *= 19 / l;
        }
        const big = Math.floor(ui.clock * 5) & 1 ? 3 : 2;
        hud.fill(Math.round(rcx + px - big / 2), Math.round(rcy + py - big / 2), big, big, p.kind === 'core' || p.kind === 'waffe' ? lootColor(p) : p.kind === 'boon' ? SOUL : CANDLE, 1);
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
  if (g.match && ui.mode === 'dead') drawNach(r, g, ui);
  else if (g.match) drawLiegt(r, g, ui);
  else if (g.turm && ui.mode === 'dead') drawTurmEnde(r, g, ui);
  else if (ui.mode === 'dead') {
    drawDead(r, g, ui);
  }
}
