// Eingaben: was das Fenster meldet (listen), was der Spieler im Spiel tut (humanControls), die Tasten, die überall
// gelten (globalKeys), und was Tasten, Klicks und Berührungen in den Menüs bedeuten (readIntent).
import { clamp } from '../core/util';
import { ARENAS } from '../game/arenas';
import { DIFFICULTIES } from '../game/difficulty';
import type { Controls } from '../game/entities';
import { DEAD_GO, deadHit, PAUSE_QUIT, pauseHit, settingsButtonHit } from '../hud';
import { BROOD_FIGHT, broodHit } from '../hud/brut';
import { DUELL_GO, duellHit, NACH_AGAIN, nachHit } from '../hud/duell';
import { ladenHit, WEITER } from '../hud/laden';
import { arenaHit } from '../hud/titel';
import { ENDE_AGAIN, endeHit, TURM_GO, turmHit } from '../hud/turm';
import type { App } from './app';
import { retryFullscreen, toggleFullscreen } from './vollbild';

/** nichts */
export const IDLE: Controls = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false };

/** Hängt die Ereignisse des Fensters ein: erste Geste, Mausfang, Vollbild und Pause beim Verlassen. */
export function listen(app: App): void {
  const { audio, input, r } = app;
  // Audio und Vollbild dürfen nur direkt aus einer Nutzergeste heraus starten
  input.onGesture = () => {
    audio.init();
    retryFullscreen(input.touch);
  };
  // Klicks auf die Arena-Auswahl (oder auf eine gesperrte Arena) fangen die Maus nicht ein
  // ... ebenso der Knopf zu den Einstellungen und alles im Einstellungsmenü; im Titel fängt nur „Kampf“ die Maus ein
  input.keepCursor = (x, y) => {
    if (app.gate) return true;
    if (app.mode === 'settings' || settingsButtonHit(r.W, r.H, x, y, app.mode) || (app.mode === 'paused' && pauseHit(r.W, r.H, x, y) === PAUSE_QUIT)) return true;
    if (app.mode === 'title' && app.page === 'duell') return duellHit(r.W, r.H, x, y).row !== DUELL_GO;
    if (app.mode === 'title' && app.page === 'turm') return turmHit(r.W, r.H, x, y).row !== TURM_GO;
    if (app.mode === 'dead' && app.game.turm) return endeHit(r.W, r.H, x, y) > ENDE_AGAIN;
    if (app.mode === 'dead' && app.game.match) return nachHit(r.W, r.H, x, y) > NACH_AGAIN;
    if (app.mode === 'title') return !(app.page === 'arenen' && app.canStart && arenaHit(r.W, r.H, x, y, ARENAS.length).go);
    if (app.mode === 'laden') return ladenHit(r.W, r.H, x, y, app.ladenMenu.n).zeile !== WEITER;
    if (app.mode === 'brut') return broodHit(r.W, r.H, x, y).row !== BROOD_FIGHT;
    if (app.mode === 'dead') return !app.canStart || deadHit(r.W, r.H, x, y).row > DEAD_GO;
    return false;
  };
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyF' && !e.repeat) toggleFullscreen();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) app.pause();
  });
  window.addEventListener('blur', () => app.pause());
}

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
  // (rückt der Blick heran, bewegt er sich um so viel langsamer)
  turn *= app.game.zoom;
  if (input.down('ArrowRight', 'KeyE')) turn += 2.8 * dt;
  if (input.down('ArrowLeft', 'KeyQ')) turn -= 2.8 * dt;
  return {
    mx: clamp(mx, -1, 1),
    mz: clamp(mz, -1, 1),
    turn,
    fire: input.mouseFire || input.touchFire || input.padFire || input.down('KeyJ', 'Enter'),
    auto: settings.autoFire,
    alt: input.altPressed || input.pressed.has('Space') || input.pressed.has('KeyK'),
    halt: input.altHeld || input.padAlt || input.down('Space', 'KeyK'),
    dash: input.dashPressed || input.pressed.has('ShiftLeft') || input.pressed.has('ShiftRight') || input.pressed.has('KeyL'),
    load: input.pressed.has('KeyR'),
    slot: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].findIndex((n) => input.pressed.has('Digit' + n) || input.pressed.has('Numpad' + n)),
    step: input.swap,
    sorte: input.sorte || input.pressed.has('KeyT'),
  };
}

/** Tasten, die in jedem Zustand gelten: Ton, Wölbung der Röhre, Visier, Empfindlichkeit der Maus */
export function globalKeys(app: App): void {
  const { input, settings } = app;
  if (input.pressed.has('KeyM')) settings.change('sound', 1);
  if (input.pressed.has('KeyC')) settings.change('curve', 1);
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
}

export function readIntent(app: App): Intent {
  const { input, r } = app;
  // Einstellungen: O (Gamepad: Y/Select) oder Klick auf den Knopf im Titel bzw. in der Pause
  const toSettings =
    !app.bot &&
    (((app.mode === 'title' || app.mode === 'paused' || app.mode === 'playing') && input.pressed.has('KeyO')) ||
      (input.clicked && input.clickFree && settingsButtonHit(r.W, r.H, input.clickX, input.clickY, app.mode)));

  const go = input.clicked || input.pressed.has('Enter') || input.pressed.has('Space');
  // Auf der Seite der Arenen: links/rechts blättert, ebenso ein Klick/Tap auf die Pfeile neben dem Namen – oder gleich auf einen
  // Grabstein. Schwierigkeitsgrad: hoch/runter (die leichteste Stufe steht oben), Klick/Tap auf seine Zeile oder seine Ziffer.
  let pick = 0,
    dpick = 0;
  if (app.mode === 'title' && app.page === 'arenen') {
    pick = input.pressed.has('ArrowLeft') || input.pressed.has('KeyA') ? -1 : input.pressed.has('ArrowRight') || input.pressed.has('KeyD') ? 1 : 0;
    if (!pick && input.clicked && input.clickFree) {
      const spot = arenaHit(r.W, r.H, input.clickX, input.clickY, ARENAS.length);
      pick = spot.arena >= 0 ? spot.arena - app.sel : spot.pick;
      if (spot.diff >= 0) dpick = spot.diff - app.dsel;
    }
    if (!pick && !dpick) {
      if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) dpick = -1;
      else if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) dpick = 1;
    }
    if (!pick && !dpick) {
      for (let d = 0; d < DIFFICULTIES.length; d++) if (input.pressed.has('Digit' + (d + 1)) || input.pressed.has('Numpad' + (d + 1))) dpick = d - app.dsel;
    }
  }
  return { toSettings, go, pick, dpick };
}
