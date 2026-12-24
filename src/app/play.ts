// Ein Bild lang spielen: die Partie einen Schritt weiter rechnen – und wechseln, wenn pausiert wird, ein Fürst fällt
// oder der Spieler stirbt.
import type { App } from './app';
import { humanControls, type Intent } from './controls';

export function play(app: App, dt: number, want: Intent): void {
  const { audio, input, progress } = app;
  if (input.locked) app.hadLock = true;
  else if (app.hadLock && !app.bot && !app.zoo && !input.touch) {
    app.pause();
    return;
  } else if (input.clicked) input.requestLock();
  if (input.pressed.has('KeyP') || input.pressed.has('Escape')) {
    app.pause();
    return;
  }
  if (want.toSettings) {
    app.settingsMenu.open();
    return;
  }
  if (app.zoo) return;
  const hpWas = app.game.hp,
    disWas = app.game.discharge.count;
  app.game.update(dt, app.bot ? app.pilot.controls(app.game, dt) : humanControls(app, dt));
  // das Gamepad meldet Treffer und Entladungen in der Hand
  if (app.game.discharge.count > disWas) input.rumble(1, 0.6, 260);
  else if (app.game.hp < hpWas) input.rumble(0.7, 0.4, 150);
  // unter dem Blutmond bleibt die Musik oben, auch wenn der Rausch gerade abgekühlt ist
  audio.dread = app.game.boss !== null;
  // ... und in der Pause zwischen zwei Wellen kommt auch sie zur Ruhe
  audio.intensity = app.game.director.resting ? 0 : Math.max(app.game.level - 1 + (app.game.overdrive > 0 ? 1 : 0), app.game.boss ? 3 : 0);
  // (der Turm schaltet keine Arena frei)
  if (!app.tower) progress.checkUnlock(app.game, app.shown);
  if (app.game.choice) {
    // der Fürst ist gefallen: das Spiel hält an, bis ein Segen gewählt ist
    app.choiceMenu.open(app.game.choice.length, 1);
    return;
  }
  if (app.game.pact.offer) {
    // am Altar gerufen: erst ist zu entscheiden, unter welchem Pakt die Welle kommt (vorgewählt: unter keinem)
    app.choiceMenu.open(app.game.pact.offer.length + 1, 0);
    return;
  }
  if (app.game.rules.done) {
    // Turmsturm: der Aufzug ist oben – weiter auf der nächsten Etage, oder der Turm ist bezwungen
    app.climb();
    return;
  }
  if (app.game.dead) {
    app.mode = 'dead';
    audio.playing = false;
    // Bestwert und längste Zeit zählen je Arena und Schwierigkeitsgrad; die frisch freigeschaltete Arena ist gleich vorgewählt
    app.record();
  }
}
