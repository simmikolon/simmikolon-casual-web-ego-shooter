// Eingaben: was das Fenster meldet (listen), was der Spieler im Spiel tut (humanControls), die Tasten, die überall
// gelten (globalKeys), und was Tasten, Klicks und Berührungen in den Menüs bedeuten (readIntent).
import { clamp } from '../core/util';
import { DIFFICULTIES } from '../game/difficulty';
import type { Controls } from '../game/entities';
import { MENU_DIFF, MENU_MODE, MENU_START, diffHit, menuHit, quitHit, selectorHit, settingsButtonHit } from '../hud';
import type { App } from './app';
import { store } from './store';

/** nichts */
export const IDLE: Controls = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false };

/** Hängt die Ereignisse des Fensters ein: erste Geste, Mausfang, Vollbild und Pause beim Verlassen. */
export function listen(app: App): void {
  const { audio, input, r } = app;
  // Audio und Vollbild dürfen nur direkt aus einer Nutzergeste heraus starten
  input.onGesture = () => audio.init();
  // Klicks auf die Arena-Auswahl (oder auf eine gesperrte Arena) fangen die Maus nicht ein
  // ... ebenso der Knopf zu den Einstellungen und alles im Einstellungsmenü; im Titel fängt nur „Spiel starten“ die Maus ein
  input.keepCursor = (x, y) => {
    if (app.mode === 'settings' || settingsButtonHit(r.W, r.H, x, y, app.mode) || quitHit(r.W, r.H, x, y, app.mode)) return true;
    if (app.mode === 'title') return !(app.canStart && menuHit(r.W, r.H, x, y) === MENU_START);
    if (app.mode === 'dead') return !app.canStart || selectorHit(r.W, r.H, x, y, app.mode) !== 0 || diffHit(r.W, r.H, x, y, app.mode) !== 0;
    return false;
  };
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyF' || e.repeat) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) app.pause();
  });
  window.addEventListener('blur', () => app.pause());
}

/** Mit den Ziffern greift man im Turm gleich zu einer Waffe */
const SLOTS = [1, 2, 3, 4];

/** Tastatur, Maus, Finger und Gamepad zu dem, was der Spieler in diesem Bild tut */
export function humanControls(app: App, dt: number): Controls {
  const { input, settings } = app;
  let mx = 0,
    mz = 0;
  if (input.down('KeyW', 'ArrowUp')) mz += 1;
  if (input.down('KeyS', 'ArrowDown')) mz -= 1;
  if (input.down('KeyD')) mx += 1;
  if (input.down('KeyA')) mx -= 1;
  mx += input.stickX + input.padX;
  mz -= input.stickY + input.padY;
  let turn = input.lookDX * 0.0022 * settings.sliders.sens + input.touchDX * 0.00528 * settings.sliders.touchLook + input.padLook * 3.6 * settings.sliders.padLook * dt;
  if (input.down('ArrowRight', 'KeyE')) turn += 2.8 * dt;
  if (input.down('ArrowLeft', 'KeyQ')) turn -= 2.8 * dt;
  // R lädt nach – in den Arenen gibt es nichts zu laden, dort wechselt es die Waffe wie Tab
  const r = input.pressed.has('KeyR');
  const { crypt } = app.game.rules;
  return {
    mx: clamp(mx, -1, 1),
    mz: clamp(mz, -1, 1),
    turn,
    fire: input.mouseFire || input.touchFire || input.padFire || input.down('KeyJ', 'Enter'),
    auto: settings.autoFire,
    alt: input.altPressed || input.pressed.has('Space') || input.pressed.has('KeyK') || (r && !crypt),
    dash: input.dashPressed || input.pressed.has('ShiftLeft') || input.pressed.has('ShiftRight') || input.pressed.has('KeyL'),
    swap: input.swapPressed || input.pressed.has('Tab') || input.pressed.has('KeyX') || (r && crypt),
    ...(crypt ? null : { slot: SLOTS.find((n) => input.pressed.has('Digit' + n) || input.pressed.has('Numpad' + n)) }),
  };
}

/** Tasten, die in jedem Zustand gelten: Ton, Röhre, Visier, Empfindlichkeit der Maus */
export function globalKeys(app: App): void {
  const { audio, input, settings } = app;
  if (input.pressed.has('KeyM')) audio.toggleMute();
  if (input.pressed.has('KeyC')) {
    settings.crt = !settings.crt;
    store.set('crt', settings.crt ? 1 : 0);
  }
  if (input.pressed.has('KeyV')) settings.change('visor', 1);
  for (const [codes, d] of [
    [['Equal', 'NumpadAdd', 'BracketRight'], 0.1],
    [['Minus', 'NumpadSubtract', 'BracketLeft', 'Slash'], -0.1],
  ] as [string[], number][]) {
    if (codes.some((c) => input.pressed.has(c))) settings.setSlider('sens', settings.sliders.sens + d);
  }
}

/** Was die Eingaben dieses Bildes in den Menüs bedeuten */
export interface Intent {
  /** in die Einstellungen */
  toSettings: boolean;
  /** bestätigt (Klick, Enter, Leertaste) */
  go: boolean;
  /** Schritt in der Arena-Auswahl (-1/0/1) */
  pick: number;
  /** Schritt des Schwierigkeitsgrades */
  dpick: number;
  /** Wechsel des Modus (Arenen oder Turm) – nur im Titel */
  mpick: number;
}

export function readIntent(app: App): Intent {
  const { input, r } = app;
  // Einstellungen: O (Gamepad: Y/Select) oder Klick auf den Knopf im Titel bzw. in der Pause
  const toSettings =
    !app.bot &&
    (((app.mode === 'title' || app.mode === 'paused' || app.mode === 'playing') && input.pressed.has('KeyO')) ||
      (input.clicked && input.clickFree && settingsButtonHit(r.W, r.H, input.clickX, input.clickY, app.mode)));

  const go = input.clicked || input.pressed.has('Enter') || input.pressed.has('Space');
  // Arena-Auswahl: Tasten oder Klick/Tap auf die Pfeile neben dem Namen.
  // Schwierigkeitsgrad: im Titel dieselben Tasten, solange seine Menüzeile markiert ist; nach dem
  // Tod hoch/runter; überall ein Klick/Tap auf seine Pfeile oder gleich die Ziffer der Stufe.
  let pick = 0,
    dpick = 0,
    mpick = 0;
  if (app.mode === 'title' || app.mode === 'dead') {
    const side = input.pressed.has('ArrowLeft') || input.pressed.has('KeyA') ? -1 : input.pressed.has('ArrowRight') || input.pressed.has('KeyD') ? 1 : 0;
    if (app.mode === 'title' && app.menuSel === MENU_DIFF) dpick = side;
    else if (app.mode === 'title' && app.menuSel === MENU_MODE) mpick = side;
    else if (app.choices > 1) pick = side;
    if (!pick && !dpick && !mpick && input.clicked && input.clickFree) {
      if (app.choices > 1) pick = selectorHit(r.W, r.H, input.clickX, input.clickY, app.mode);
      if (!pick) dpick = diffHit(r.W, r.H, input.clickX, input.clickY, app.mode);
      // (ein Klick auf die Zeile des Modus wechselt ihn: das erledigt das Hauptmenü selbst)
    }
    if (app.mode === 'dead' && !pick && !dpick) {
      if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) dpick = 1;
      else if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) dpick = -1;
    }
    if (!pick && !dpick && !mpick) {
      for (let d = 0; d < DIFFICULTIES.length; d++) if (input.pressed.has('Digit' + (d + 1)) || input.pressed.has('Numpad' + (d + 1))) dpick = d - app.dsel;
    }
  }
  return { toSettings, go, pick, dpick, mpick };
}
