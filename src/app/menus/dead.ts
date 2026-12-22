// Nach dem Tod: die Welt läuft weiter, dazu das Ergebnis – noch einmal, andere Arena oder Stufe, oder ins Hauptmenü.
import { quitHit } from '../../hud';
import type { App } from '../app';
import { IDLE, type Intent } from '../controls';

export function deadScreen(app: App, dt: number, want: Intent): void {
  const { input, r } = app;
  const { go, pick, dpick } = want;
  app.game.update(dt, IDLE);
  if (app.game.deadT > 1.1) {
    // zurück ins Hauptmenü: Q, B am Gamepad oder Klick auf die Zeile (Esc bleibt frei, um die Maus loszulassen)
    const quit =
      !app.bot && (input.pressed.has('KeyQ') || (input.pad && input.altPressed) || (input.clicked && input.clickFree && quitHit(r.W, r.H, input.clickX, input.clickY, app.mode)));
    if (quit) app.toTitle();
    else if (pick) app.select(app.sel + pick);
    else if (dpick) app.setDiff(app.dsel + dpick);
    else if (go || input.pressed.has('KeyR') || (app.bot && app.game.deadT > 4)) app.start();
  }
}
