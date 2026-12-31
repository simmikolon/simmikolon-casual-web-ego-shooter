// Pausemenü: weiterspielen, in die Einstellungen oder zurück ins Hauptmenü.
import { PAUSE_QUIT, PAUSE_RESUME, PAUSE_ROWS, PAUSE_SETTINGS, pauseHit } from '../../hud';
import type { App } from '../app';
import type { Intent } from '../controls';

export function pauseMenu(app: App, want: Intent): void {
  const { audio, input, r } = app;
  const { toSettings } = want;
  // markieren: W/S bzw. Pfeiltasten (Steuerkreuz) oder der freie Mauszeiger – neben den Zeilen gilt Weiterspielen
  let step = 0;
  if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) step = -1;
  if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) step = 1;
  if (step) {
    app.pauseSel = (app.pauseSel + step + PAUSE_ROWS) % PAUSE_ROWS;
    audio.click();
  }
  if (input.ptrMoved && input.ptrX >= 0) app.pauseSel = Math.max(PAUSE_RESUME, pauseHit(r.W, r.H, input.ptrX, input.ptrY));
  // ausführen: Klick auf eine Zeile (ein Klick daneben spielt weiter), Enter/Leertaste/A auf der markierten, P/Start, Q
  let act = -1;
  if (input.clicked) act = input.clickFree ? Math.max(PAUSE_RESUME, pauseHit(r.W, r.H, input.clickX, input.clickY)) : PAUSE_RESUME;
  else if (input.pressed.has('Enter') || input.pressed.has('Space')) act = app.pauseSel;
  if (input.pressed.has('KeyP')) act = PAUSE_RESUME;
  if (input.pressed.has('KeyQ')) act = PAUSE_QUIT;
  if (toSettings || act === PAUSE_SETTINGS) app.settingsMenu.open();
  else if (act === PAUSE_QUIT) {
    // (aus dem Kampf im Raum der Brut geht es zurück vor die Tafel)
    if (app.trial) app.toBrood();
    else app.toTitle();
  } else if (act === PAUSE_RESUME) {
    app.mode = 'playing';
    app.hadLock = false;
    audio.init();
    audio.resume();
    input.requestLock();
  }
}
