// Nach dem Tod: die Welt läuft weiter, dazu das Ergebnis – noch einmal, andere Arena oder Stufe, oder ins Hauptmenü.
// Dasselbe Bild steht hinter dem Tor einer Arena (app.won): dann hält die Welt an.
import { DIFFICULTIES } from '../../game/difficulty';
import { DEAD_ARENA, DEAD_DIFF, DEAD_GO, DEAD_QUIT, DEAD_ROWS, deadHit } from '../../hud';
import type { App } from '../app';
import { IDLE } from '../controls';
import { nachspiel } from './duell';
import { turmEnde } from './turm';

/** So lange (s) gilt noch keine Eingabe: Wer eben noch gekämpft hat, soll nichts aus Versehen wählen */
const WAIT = 1.1;

export function deadScreen(app: App, dt: number): void {
  if (app.game.match) {
    nachspiel(app, dt);
    return;
  }
  if (app.game.turm) {
    turmEnde(app, dt);
    return;
  }
  if (app.won) {
    app.wonT += dt;
    // (im Tor war es gleißend hell)
    app.game.screenFlash = Math.max(0, app.game.screenFlash - dt * 1.6);
  } else app.game.update(dt, IDLE);
  const t = app.won ? app.wonT : app.game.deadT;
  if (t > WAIT) menu(app, t);
  else app.deadSel = DEAD_GO;
}

/** Wie in den Einstellungen: hoch/runter markiert, links/rechts ändert die markierte Zeile, Bestätigen führt sie aus */
function menu(app: App, t: number): void {
  const { audio, input, r } = app;
  const key = (...codes: string[]): boolean => codes.some((c) => input.pressed.has(c));
  const step = key('ArrowUp', 'KeyW') ? -1 : key('ArrowDown', 'KeyS') ? 1 : 0;
  if (step) {
    app.deadSel = (app.deadSel + step + DEAD_ROWS) % DEAD_ROWS;
    audio.click();
  }
  // (neben den Zeilen gilt Nochmal, wie in der Pause das Weiterspielen)
  if (input.ptrMoved && input.ptrX >= 0) app.deadSel = Math.max(DEAD_GO, deadHit(r.W, r.H, input.ptrX, input.ptrY).row);

  let act = -1;
  let dir = key('ArrowLeft', 'KeyA') ? -1 : key('ArrowRight', 'KeyD') ? 1 : 0;
  if (input.clicked) {
    // (ein Klick ohne Stelle – die Maus ist noch gefangen – gilt wie Enter)
    const hit = input.clickFree ? deadHit(r.W, r.H, input.clickX, input.clickY) : { row: app.deadSel, dir: 1 };
    act = app.deadSel = Math.max(DEAD_GO, hit.row);
    dir = hit.dir;
  } else if (key('Enter', 'Space')) {
    act = app.deadSel;
    dir = 1;
  }
  // Kürzel, die in jeder Zeile gelten: R noch einmal, Q oder B ins Hauptmenü (Esc bleibt frei, um die Maus loszulassen), Ziffern die Stufe
  if (key('KeyR') || (app.bot && t > 4)) act = DEAD_GO;
  if (key('KeyQ') || (input.pad && input.padBack)) act = DEAD_QUIT;
  const rank = DIFFICULTIES.findIndex((_, d) => key('Digit' + (d + 1), 'Numpad' + (d + 1)));

  if (act === DEAD_QUIT) {
    if (!app.bot) app.toTitle();
  } else if (act === DEAD_GO) app.start();
  else if (rank >= 0) app.setDiff(rank);
  else if (dir && app.deadSel === DEAD_ARENA) app.select(app.sel + dir);
  else if (dir && app.deadSel === DEAD_DIFF) app.setDiff(app.dsel + dir);
}
