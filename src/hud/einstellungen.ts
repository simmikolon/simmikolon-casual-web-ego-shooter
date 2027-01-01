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
export const PAGES = ['GAME', 'CONTROLLER', 'VIDEO', 'SHADERS'] as const;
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
  blur: { min: 0, max: 1.5, step: 0.25, def: 1, fmt: (v) => (v <= 0 ? 'OFF' : Math.round(v * 100) + '%') },
  /** Wackeln der Kamera bei Treffern, Schüssen und Explosionen: Stärke (0 = aus, 1 = wie gedacht) */
  shake: { min: 0, max: 1.5, step: 0.25, def: 1, fmt: (v) => (v <= 0 ? 'OFF' : Math.round(v * 100) + '%') },
  /** Blut: wie viel spritzt, klebt und tropft (0 = keins, 1 = wie gedacht) */
  gore: { min: 0, max: 2, step: 0.25, def: 1, fmt: (v) => (v <= 0 ? 'OFF' : Math.round(v * 100) + '%') },
};

/** Schalter des Einstellungsmenüs (an/aus) */
/** detail: Auflösung der Welt – an = HIGH (480p, Standard), aus = LOW (240p) */
/** waffen: womit man kämpft – an = die klassischen Waffen, aus = das Relikt (Standard) */
export type FlagId = 'sound' | 'auto' | 'waffen' | 'full' | 'detail' | 'visor' | 'fps' | 'curve' | 'lines' | 'bloom' | 'fringe' | 'grain' | 'vignette';
/** Stufen des Gegnerkontrasts, wie sie in der Zeile stehen */
export const CONTRASTS = ['OFF', 'NORMAL', 'STRONG'] as const;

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
  page: 'PAGE',
  sound: 'SOUND',
  waffen: 'WEAPONS',
  auto: 'AUTO-FIRE',
  sens: 'MOUSE SPEED',
  padLook: 'LOOK (R-STICK)',
  padDead: 'DEAD ZONE',
  touchLook: 'AIM (RIGHT)',
  touchMove: 'MOVE (LEFT)',
  full: 'FULLSCREEN',
  detail: 'DETAIL',
  fov: 'FIELD OF VIEW',
  blur: 'MOTION BLUR',
  shake: 'SCREEN SHAKE',
  gore: 'BLOOD',
  visor: 'HELMET VISOR',
  fps: 'FRAME TIME',
  curve: 'CRT CURVE',
  lines: 'INTERLACED',
  bloom: 'BLOOM',
  fringe: 'COLOR FRINGES',
  grain: 'FILM GRAIN',
  vignette: 'VIGNETTE',
  contrast: 'ENEMY CONTRAST',
};

/** Erklärung zur markierten Zeile: höchstens zwei Zeilen */
function settingHelp(row: SetRow, ui: Ui): string[] {
  const keys = !ui.touch && !ui.pad;
  switch (row) {
    case 'page':
      return [
        [ui.setDev === DEV_PAD ? 'SOUND, WEAPONS AND AUTO-FIRE' : 'SOUND, WEAPONS AND SENSITIVITY'],
        ui.padNow ? ['PRESS A BUTTON: IT LIGHTS UP.', 'B TAKES YOU BACK'] : ['NO CONTROLLER YET - PRESS ONE OF ITS', 'BUTTONS AND IT WILL SHOW UP'],
        ['HOW SHARP, HOW WIDE, HOW BLOODY'],
        ['WHAT HAPPENS TO THE PICTURE', 'ONCE IT HAS BEEN DRAWN'],
      ][ui.setPage];
    case 'sound':
      return ['MUSIC AND SOUND EFFECTS' + (keys ? ' - KEY M' : '')];
    case 'waffen':
      return [ui.flags.waffen ? 'A MACHETE AND TEN GUNS,' : 'ONE WEAPON THAT GROWS WITH YOU:', (ui.flags.waffen ? 'WITH MAGAZINES AND AMMO' : 'CORES SHAPE IT') + (ui.setFrom === 'paused' ? ' - FROM NEXT GAME' : '')];
    case 'full':
      return [ui.pad ? 'THE BROWSER ONLY ALLOWS THIS BY CLICK' : "HIDES THE BROWSER'S BARS" + (keys ? ' - KEY F' : '')];
    case 'sens':
      return ['HOW FAR THE VIEW TURNS', 'AS YOU MOVE THE MOUSE'];
    case 'padLook':
      return ['HOW FAST THE VIEW TURNS WITH', 'THE RIGHT STICK PUSHED ALL THE WAY'];
    case 'padDead':
      return ['HOW FAR THE STICKS STAY SILENT -', 'RAISE IT IF THE VIEW DRIFTS BY ITSELF'];
    case 'touchLook':
      return ['HOW FAR THE VIEW TURNS PER SWIPE', 'ON THE RIGHT HALF OF THE SCREEN'];
    case 'touchMove':
      return ['HOW SENSITIVE THE LEFT STICK IS:', 'HIGHER = SHORTER WAY TO FULL SPEED'];
    case 'auto':
      return ['FIRES BY ITSELF AS SOON AS A MONSTER', 'IS IN YOUR CROSSHAIR (UP TO ' + AUTO_RANGE + ' STEPS)'];
    case 'detail':
      return ['HOW FINELY THE WORLD IS DRAWN:', ui.flags.detail && ui.resMax < 2 ? 'THIS SCREEN CAN ONLY DO 240P' : 'LOW = 240P, HIGH = 480P (DEFAULT)'];
    case 'fov':
      return ['HOW MUCH OF THE WORLD YOU CAN SEE', 'DEFAULT: ' + SLIDERS.fov.def + '°'];
    case 'blur':
      return ['MOTION BLUR WHEN TURNING, RUNNING', 'AND FALLING - WITH OR WITHOUT VISOR'];
    case 'shake':
      return ['HOW HARD THE CAMERA SHAKES: HITS,', 'RECOIL, RAMMING AND EXPLOSIONS'];
    case 'gore':
      return ['WHAT SPLATTERS, STICKS TO WALLS AND', 'DRIPS FROM CEILINGS - 100% IS A LOT'];
    case 'visor':
      return ['A MASK OVER YOUR EYES: CURVED GLASS,', keys ? 'HUD IN THE VISOR, BLOOD - KEY V' : 'HUD IN THE VISOR, BLOOD ON THE GLASS'];
    case 'fps':
      return ['FRAMES PER SECOND, FRAME TIME IN MS,', 'CPU, GPU AND LIGHTS ON THE LEFT'];
    case 'curve':
      return ['OLD PICTURE TUBE: A CURVED SCREEN', keys ? 'WITH ROUND CORNERS - KEY C' : 'WITH ROUND CORNERS'];
    case 'lines':
      return ['SCANLINES AND SHADOW MASK LIKE ON AN', 'OLD TV - EVEN WITHOUT THE CURVE'];
    case 'bloom':
      return ['BRIGHT THINGS GLOW PAST THEIR EDGES:', 'NEON, FIRE, MUZZLE FLASH'];
    case 'fringe':
      return ['COLORS SPLIT TOWARD THE SCREEN EDGE,', 'MORE SO WHEN HIT AND IN A FRENZY'];
    case 'grain':
      return ['FINE NOISE ACROSS THE WHOLE', 'PICTURE, LIKE ON OLD FILM'];
    case 'vignette':
      return ['DARK CORNERS AND EDGES:', 'THEY DRAW YOUR EYE TO THE CENTER'];
    case 'contrast':
      return ['A RIM AROUND THE OUTLINE, MORE LIGHT:', 'ENEMIES STAND OUT FROM THE BACKGROUND'];
    case 'back':
      return ['YOUR BROWSER REMEMBERS IT ALL', ui.setFrom === 'paused' ? 'YOU RESUME RIGHT WHERE YOU LEFT OFF' : 'BACK TO THE MAIN MENU'];
  }
}

/** Was man im Spiel drückt, mit Tastatur und Maus: links und rechts je eine Spalte, erst die Tasten (oder ein Bild), dann die Wirkung */
const BOARD: readonly (readonly [string, readonly string[], string])[][] = [
  [['', ['W', 'A', 'S', 'D'], 'MOVE'], ['k_maus', [], 'AIM']],
  [['k_maus_l', [], 'FIRE'], ['k_maus_r', [], 'NOVA']],
  [['', ['SHIFT'], 'DASH'], ['', ['R'], 'RELOAD']],
  [['', ['P'], 'PAUSE'], ['', ['V'], 'VISOR']],
];
/** ... und mit den klassischen Waffen */
const BOARD_ARSENAL: typeof BOARD = [BOARD[0], [BOARD[1][0], ['k_maus_r', [], 'ALT-FIRE']], BOARD[2], [['', ['0-9'], 'WEAPON'], ['', ['P'], 'PAUSE']]];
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
  title(r, 'SETTINGS', 15);
  const x0 = Math.round(cx - SET_W / 2),
    x1 = x0 + SET_W;
  const rows = settingRows(ui.setPage, ui.setDev);
  const sel = Math.min(ui.setSel, rows.length - 1);
  const nameOf = (row: SetRow): string => (row === 'back' ? (ui.setFrom === 'paused' ? 'BACK TO PAUSE' : 'BACK') : SET_NAMES[row]);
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
      if (row === 'waffen') hud.text(val ? 'CLASSIC' : 'RELIC', mid, ty, 1, HOT, 0.5, 0.4);
      else if (row === 'detail') hud.text(val ? 'HIGH' : 'LOW', mid, ty, 1, val ? HOT : BONE, 0.5, val ? 0.4 : 0.2);
      else hud.text(val ? 'ON' : 'OFF', mid, ty, 1, val ? HOT : ASH, 0.5, val ? 0.4 : 0);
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
    keyLine(r, [['LEFT', 'MOVE'], ['RIGHT', 'AIM + FIRE']], cx, Math.round(free - 4));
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
