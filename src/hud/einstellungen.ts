// Das Einstellungsmenü: seine Seiten (Spiel, Controller, Bild, Shader), welche Zeilen darauf stehen, wo ein Klick sie trifft
// und wie alles aussieht. Die Werte selbst liegen in app/settings.ts, was Tasten und Klicks bewirken, steht in
// app/menus/settings.ts.
import { AUTO_RANGE } from '../game/weapons/gun';
import type { Renderer } from '../gfx/renderer';
import type { Ui } from '../hud';
import { ASH, BONE, ember, HOT, plate, ticks } from './eisen';
import { badge, cap, drawPad } from './knoepfe';
import { cardTab, COL_W, dim, INK, keyLine, title, WHITE } from './kit';

/** Womit gespielt wird: Danach richtet sich, welche Regler die Seite „Spiel“ zeigt */
export const DEV_MOUSE = 0,
  DEV_PAD = 1,
  DEV_TOUCH = 2;

/** Seiten des Einstellungsmenüs */
export const PAGES = ['SPIEL', 'CONTROLLER', 'BILD', 'SHADER'] as const;
export const PAGE_GAME = 0,
  PAGE_PAD = 1,
  PAGE_VIEW = 2,
  PAGE_SHADER = 3;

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
/** waffen: womit man kämpft – an = die klassischen Waffen, aus = das Relikt (Standard) */
export type FlagId = 'sound' | 'auto' | 'waffen' | 'full' | 'detail' | 'visor' | 'fps' | 'curve' | 'lines' | 'bloom' | 'fringe' | 'grain' | 'vignette';
/** Stufen des Gegnerkontrasts, wie sie in der Zeile stehen */
export const CONTRASTS = ['AUS', 'NORMAL', 'STARK'] as const;

/** Manche Browser (iPhone) kennen kein Vollbild: Dort fehlt die Zeile */
const CAN_FULL = document.fullscreenEnabled === true;

/**
 * Zeilen des Einstellungsmenüs: die erste ist immer die Reiterleiste der Seiten, die letzte „Zurück“.
 * Spiel: Ton, Waffen, Auto-Feuer und die Regler dessen, womit man gerade spielt. Controller: seine Regler. Bild: Vollbild, Detail
 * (Auflösung), Sichtfeld, Bewegungsunschärfe, Wackeln, Blut, Helm-Visier, Bildzeit-Anzeige. Shader: was beim Nachbearbeiten
 * des Bildes an ist, und der Gegnerkontrast.
 */
export type SetRow = 'page' | SliderId | FlagId | 'contrast' | 'back';
const DEV_ROWS: readonly (readonly SliderId[])[] = [['sens'], [], ['touchLook', 'touchMove']];
export const settingRows = (page: number, dev: number): SetRow[] =>
  page === PAGE_GAME
    ? ['page', 'sound', 'waffen', 'auto', ...DEV_ROWS[dev], 'back']
    : page === PAGE_PAD
      ? ['page', 'padLook', 'padDead', 'back']
      : page === PAGE_VIEW
        ? ['page', ...(CAN_FULL ? (['full'] as const) : []), 'detail', 'fov', 'blur', 'shake', 'gore', 'visor', 'fps', 'back']
        : ['page', 'curve', 'lines', 'bloom', 'fringe', 'grain', 'vignette', 'contrast', 'back'];
/** so viele Zeilen stehen unter der Reiterleiste höchstens – danach richtet sich die Karte mit der Erklärung, damit sie nicht springt */
const SET_MAX_ROWS = 9;
const isSlider = (row: SetRow): row is SliderId => row in SLIDERS;

/** Reiterleiste der Seiten (Oberkante, Höhe, Fuge zwischen zweien) */
const TAB_Y = 47,
  TAB_H = 12,
  TAB_GAP = 3;
/** Oberkante der ersten Zeile darunter, Zeilenhöhe, Abstand, Breite */
const SET_Y = 67,
  SET_H = 12,
  SET_GAP = 2,
  SET_W = COL_W;
/** Wertebereich rechts in jeder Zeile: Pfeile und die Leiste der Empfindlichkeit, vom rechten Rand aus gemessen */
const SET_LEFT = 104,
  SET_BAR0 = 91,
  SET_BAR_W = 45;

/** Reiter i der Leiste: linke Kante und Breite. Jeder ist so breit wie sein Name, was übrig bleibt, teilen sie sich */
const tabBox = (W: number, i: number): [number, number] => {
  const text = (k: number): number => PAGES[k].length * 6;
  let free = SET_W - (PAGES.length - 1) * TAB_GAP;
  for (let k = 0; k < PAGES.length; k++) free -= text(k);
  const pad = free / PAGES.length;
  let x = 0;
  for (let k = 0; k < i; k++) x += text(k) + pad + TAB_GAP;
  const a = Math.round(x),
    b = Math.round(x + text(i) + pad);
  return [Math.round(W / 2 - SET_W / 2) + a, b - a];
};

/** Zeile i (ab 1, unter der Reiterleiste): Oberkante */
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
  if (y >= TAB_Y - 3 && y < TAB_Y + TAB_H + 3) {
    out.row = 0;
    for (let i = 0; i < PAGES.length; i++) {
      const [tx, tw] = tabBox(W, i);
      if (x >= tx - 1 && x < tx + tw + 2) out.tab = i;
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

/** Beschriftung jeder Zeile */
const SET_NAMES: Record<Exclude<SetRow, 'back'>, string> = {
  page: 'SEITE',
  sound: 'TON',
  waffen: 'WAFFEN',
  auto: 'AUTO-FEUER',
  sens: 'MAUS-TEMPO',
  padLook: 'BLICK (R-STICK)',
  padDead: 'TOTZONE',
  touchLook: 'ZIELEN (RECHTS)',
  touchMove: 'LAUFEN (LINKS)',
  full: 'VOLLBILD',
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
      return [
        [ui.setDev === DEV_PAD ? 'TON, WAFFEN UND AUTO-FEUER' : 'TON, WAFFEN UND EMPFINDLICHKEIT'],
        ui.padNow ? ['DRÜCK EINEN KNOPF: ER GLÜHT AUF.', 'B FÜHRT ZURÜCK'] : ['NOCH KEIN CONTROLLER DA - DRÜCK EINEN', 'SEINER KNÖPFE, DANN MELDET ER SICH'],
        ['WIE FEIN, WIE WEIT, WIE BLUTIG'],
        ['WAS NACH DEM ZEICHNEN NOCH', 'MIT DEM BILD GESCHIEHT'],
      ][ui.setPage];
    case 'sound':
      return ['MUSIK UND GERÄUSCHE' + (keys ? ' - TASTE M' : '')];
    case 'waffen':
      return [ui.flags.waffen ? 'MACHETE UND ZEHN WAFFEN, MIT MAGAZIN' : 'EINE WAFFE, DIE MIT DIR WÄCHST:', (ui.flags.waffen ? 'UND MUNITION' : 'KERNE FORMEN SIE') + (ui.setFrom === 'paused' ? ' - AB DER NÄCHSTEN PARTIE' : '')];
    case 'full':
      return [ui.pad ? 'DAS ERLAUBT DER BROWSER NUR PER KLICK' : 'OHNE DIE LEISTEN DES BROWSERS' + (keys ? ' - TASTE F' : '')];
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
      return ['WIE FEIN DIE WELT GEZEICHNET WIRD:', ui.flags.detail && ui.resMax < 2 ? 'DIESER BILDSCHIRM SCHAFFT NUR 240P' : 'LOW = 240P, HIGH = 480P (STANDARD)'];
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

/** Was man im Spiel drückt, mit Tastatur und Maus: links und rechts je eine Spalte, erst die Tasten (oder ein Bild), dann die Wirkung */
const BOARD: readonly (readonly [string, readonly string[], string])[][] = [
  [['', ['W', 'A', 'S', 'D'], 'LAUFEN'], ['k_maus', [], 'ZIELEN']],
  [['k_maus_l', [], 'FEUERN'], ['k_maus_r', [], 'ENTLADUNG']],
  [['', ['SHIFT'], 'SCHUB'], ['', ['R'], 'LADEN']],
  [['', ['P'], 'PAUSE'], ['', ['V'], 'HELM-VISIER']],
];
/** ... und mit den klassischen Waffen */
const BOARD_ARSENAL: typeof BOARD = [BOARD[0], [BOARD[1][0], ['k_maus_r', [], 'ZWEITSCHUSS']], BOARD[2], [['', ['0-9'], 'WAFFE'], ['', ['P'], 'PAUSE']]];
const BOARD_STEP = 14;
/** ... so weit vom linken Rand der Spalte enden die Tasten */
const BOARD_KEYS = [60, 152] as const;

function drawKeys(r: Renderer, x0: number, y: number, arsenal: boolean): void {
  plate(r, x0, y, SET_W, BOARD.length * BOARD_STEP + 6);
  (arsenal ? BOARD_ARSENAL : BOARD).forEach((pair, i) => {
    const ky = y + 5 + i * BOARD_STEP;
    pair.forEach(([icon, keys, what], side) => {
      let x = x0 + BOARD_KEYS[side];
      if (icon) r.hud.sprite2d(icon, x - r.hud.rects[icon].w, ky, 1, [1, 1, 1], 0.1);
      for (const k of [...keys].reverse()) x = cap(r, k, x, ky) - 1;
      r.hud.text(what, x0 + BOARD_KEYS[side] + 7, ky + 1, 1, ASH);
    });
  });
}

/**
 * Das Einstellungsmenü: unter dem Schriftzug die Reiter der Seiten, darunter die Zeilen der gewählten Seite und eine Karte mit
 * der Erklärung zur markierten Zeile. Wo die Zeilen Platz lassen, steht, womit man spielt: Tastatur und Maus oder der Controller.
 */
export function drawSettings(r: Renderer, ui: Ui): void {
  const hud = r.hud;
  const cx = r.W / 2;
  dim(r);
  if (ui.setFrom === 'paused') dim(r);
  title(r, 'EINSTELLUNGEN', 15);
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
    hud.text(PAGES[i], tx + tw / 2, TAB_Y + 2, 1, open ? (barOn ? WHITE : HOT) : ASH, 0.5, open ? 0.3 : 0);
  }
  if (barOn) ticks(r, x0, TAB_Y, SET_W, TAB_H, ui.clock);
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const y = setTop(i);
    const on = i === sel;
    plate(r, x0, y, SET_W, SET_H, on ? ember(ui.clock) : 0);
    const ty = y + Math.floor((SET_H - 7) / 2);
    if (on) ticks(r, x0, y, SET_W, SET_H, ui.clock);
    hud.text(nameOf(row), x0 + 10, ty, 1, on ? WHITE : BONE, 0, on ? 0.3 : 0);
    if (row === 'back') {
      if (ui.pad) badge(r, 'B', x1 - 4, y + SET_H / 2);
      continue;
    }
    if (row === 'page') continue;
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
    } else if (row === 'contrast') {
      const n = ui.contrast;
      hud.text(CONTRASTS[n], mid, ty, 1, n ? HOT : ASH, 0.5, n * 0.3);
    } else {
      const val = ui.flags[row];
      // die Waffen und das Detail sind eine Wahl zwischen zweien, kein An/Aus
      if (row === 'waffen') hud.text(val ? 'KLASSISCH' : 'RELIKT', mid, ty, 1, HOT, 0.5, 0.4);
      else if (row === 'detail') hud.text(val ? 'HIGH' : 'LOW', mid, ty, 1, val ? HOT : BONE, 0.5, val ? 0.4 : 0.2);
      else hud.text(val ? 'AN' : 'AUS', mid, ty, 1, val ? HOT : ASH, 0.5, val ? 0.4 : 0);
    }
  }
  // Karte mit der Erklärung zur markierten Zeile; ihr Reiter nennt die Zeile. Sie steht immer unter der
  // längsten Liste, damit sie beim Wechsel der Seite nicht springt.
  const cy = setTop(SET_MAX_ROWS + 1) + 5;
  // was dazwischen frei bleibt
  const free = (setTop(rows.length) + cy - 8) / 2;
  if (ui.setPage === PAGE_PAD) drawPad(r, cx, Math.round(free), ui.padNow, ui.clock, ui.flags.waffen);
  else if (ui.setPage === PAGE_GAME && ui.setDev === DEV_MOUSE) drawKeys(r, x0, Math.round(free - (BOARD.length * BOARD_STEP + 6) / 2), ui.flags.waffen);
  else if (ui.setPage === PAGE_GAME && ui.setDev === DEV_TOUCH) {
    // (die beiden Knöpfe tragen ihre Namen selbst)
    plate(r, x0, Math.round(free - 9), SET_W, 17);
    keyLine(r, [['LINKS', 'LAUFEN'], ['RECHTS', 'ZIELEN + FEUERN']], cx, Math.round(free - 4));
  }
  const lines = settingHelp(rows[sel], ui);
  plate(r, x0, cy, SET_W, 25);
  cardTab(r, cx, cy, [[sel === 0 ? PAGES[ui.setPage] : nameOf(rows[sel]), ASH]]);
  let ly = cy + (lines.length > 1 ? 7 : 11);
  for (const l of lines) {
    hud.text(l, cx, ly, 1, BONE, 0.5);
    ly += 9;
  }
}
