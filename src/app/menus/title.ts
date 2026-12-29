// Hauptmenü des Titels: Modus, Arena (im Turm die Etage, im Überfall das Abteil) und Schwierigkeitsgrad wählen, in die Einstellungen, los.
import { MENU_DIFF, MENU_ITEMS, MENU_MODE, MENU_SETTINGS, MENU_START, menuHit } from '../../hud';
import type { App } from '../app';
import type { Intent } from '../controls';

export function titleMenu(app: App, want: Intent): void {
  const { audio, input, r } = app;
  const { toSettings, pick, dpick, mpick } = want;
  // Hauptmenü: hoch/runter (W/S, Steuerkreuz) oder der Mauszeiger markiert, Enter/Klick führt aus
  let step = 0;
  if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) step = -1;
  if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) step = 1;
  if (step) {
    app.menuSel = (app.menuSel + step + MENU_ITEMS) % MENU_ITEMS;
    audio.click();
  }
  if (input.ptrMoved && input.ptrX >= 0) {
    const h = menuHit(r.W, r.H, input.ptrX, input.ptrY);
    if (h >= 0) app.menuSel = h;
  }
  let act = -1;
  if (input.clicked && input.clickFree) {
    act = menuHit(r.W, r.H, input.clickX, input.clickY);
    if (act >= 0) app.menuSel = act;
  } else if (input.clicked || input.pressed.has('Enter') || input.pressed.has('Space')) act = app.menuSel;
  if (toSettings) app.settingsMenu.open();
  else if (mpick) app.turnKind(mpick);
  else if (pick) app.step(pick);
  else if (dpick) app.setDiff(app.dsel + dpick);
  else if (act === MENU_START) {
    audio.init();
    audio.click();
    app.start();
  } else if (act === MENU_MODE) app.turnKind(1);
  else if (act === MENU_DIFF) app.setDiff(app.dsel + 1);
  else if (act === MENU_SETTINGS) app.settingsMenu.open();
}
