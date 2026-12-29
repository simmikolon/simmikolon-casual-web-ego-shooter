// Ein Bild lang spielen: die Partie einen Schritt weiter rechnen – und wechseln, wenn pausiert wird, ein Fürst fällt,
// der Spieler durch das Tor geht oder stirbt.
import type { App } from './app';
import { humanControls, type Intent } from './controls';

/** So schnell läuft die Zeit, solange das Bild steht */
const STALL = 0.05;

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
  const { dash } = app.game;
  const hitsWas = dash.hits,
    boomsWas = dash.booms;
  // rammt der Schub, stockt das Bild einen Augenblick: die Zeit steht fast still, der Blick bleibt frei
  let step = dt;
  if (dash.stop > 0) {
    step = Math.max(dt - dash.stop, dt * STALL);
    dash.stop = Math.max(0, dash.stop - dt);
  }
  app.game.update(step, app.bot ? app.pilot.controls(app.game, dt) : humanControls(app, dt));
  // das Gamepad meldet Treffer, Rammstöße und Entladungen in der Hand
  if (app.game.discharge.count > disWas || dash.booms > boomsWas) input.rumble(1, 0.6, 260);
  else if (app.game.hp < hpWas) input.rumble(0.7, 0.4, 150);
  else if (dash.hits > hitsWas) input.rumble(0.8, 0.5, 90);
  audio.dread = app.game.boss !== null;
  // in der Pause zwischen zwei Wellen kommt auch die Musik zur Ruhe
  audio.intensity = app.game.director.resting ? 0 : app.game.rules.drive;
  // (der Turm schaltet keine Arena frei)
  if (!app.tower) {
    progress.checkUnlock(app.game, app.shown);
    if (app.game.rules.won) progress.record(app.game, app.shown, app.played);
  }
  if (app.game.choice) {
    // der Fürst ist gefallen: das Spiel hält an, bis ein Segen gewählt ist
    app.choiceMenu.open(app.game.choice.length, 1);
    return;
  }
  const cores = app.game.rules.relic?.offer;
  if (cores) {
    // am Altar kreisen zwei Kerne für das Relikt: einer davon – oder behalten, was man hat
    app.choiceMenu.open(cores.length + 1, 0);
    return;
  }
  if (app.game.pact.offer) {
    // am Altar gerufen: erst ist zu entscheiden, unter welchem Pakt die Welle kommt (vorgewählt: unter keinem)
    app.choiceMenu.open(app.game.pact.offer.length + 1, 0);
    return;
  }
  if (app.game.rules.done) {
    // Turmsturm: der Aufzug ist oben – weiter auf der nächsten Etage, oder der Turm ist bezwungen. In den Arenen: durch das Tor
    if (app.tower) app.climb();
    else app.leave();
    return;
  }
  if (app.game.dead) {
    app.mode = 'dead';
    audio.playing = false;
    // der Bestwert zählt je Arena und Schwierigkeitsgrad; die frisch freigeschaltete Arena ist gleich vorgewählt
    app.record();
  }
}
