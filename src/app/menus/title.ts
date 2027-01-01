// Der Titel: auf der Startseite losgehen, sich die Brut ansehen oder in die Einstellungen, auf der Seite der Arenen Arena und Schwierigkeitsgrad
// wählen und hinein in den Kampf. Gezeichnet wird er in hud/titel.ts.
import { ARENAS } from '../../game/arenas';
import { arenaHit, START_BROOD, START_DUELL, START_ITEMS, START_PLAY, START_TURM, startHit } from '../../hud/titel';
import { CUES, INTRO_TIME } from '../../hud/logo';
import * as sound from '../../klang/vorspann';
import type { App } from '../app';
import type { Intent } from '../controls';
import { duellPage } from './duell';
import { turmPage } from './turm';

export function titleMenu(app: App, dt: number, want: Intent): void {
  if (app.intro >= 0) prologue(app, dt);
  else if (want.toSettings) app.settingsMenu.open();
  else if (app.page === 'start') startPage(app);
  else if (app.page === 'duell') duellPage(app);
  else if (app.page === 'turm') turmPage(app);
  else arenaPage(app, want);
}

/** Der Vorspann; jede Taste, jeder Klick überspringt ihn (und bewirkt sonst nichts) */
function prologue(app: App, dt: number): void {
  const { audio, input } = app;
  const was = app.intro;
  app.intro += dt;
  for (const c of CUES) if (was < c.at && app.intro >= c.at) audio.play(sound[c.what], c.i);
  if (app.intro < INTRO_TIME && !input.pressed.size && !input.clicked && !input.altPressed && !input.dashPressed) return;
  app.intro = -1;
  app.open('start');
}

/** Startseite: hoch/runter (W/S, Steuerkreuz) oder der Mauszeiger markiert, Enter/Klick führt aus */
function startPage(app: App): void {
  const { audio, input, r } = app;
  let step = 0;
  if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) step = -1;
  if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) step = 1;
  if (step) {
    app.menuSel = (app.menuSel + step + START_ITEMS) % START_ITEMS;
    audio.click();
  }
  if (input.ptrMoved && input.ptrX >= 0) {
    const h = startHit(r.W, r.H, input.ptrX, input.ptrY);
    if (h >= 0) app.menuSel = h;
  }
  let act = -1;
  if (input.clicked && input.clickFree) {
    act = startHit(r.W, r.H, input.clickX, input.clickY);
    if (act >= 0) app.menuSel = act;
  } else if (input.clicked || input.pressed.has('Enter') || input.pressed.has('Space')) act = app.menuSel;
  if (act < 0) return;
  if (act === START_PLAY) {
    audio.click();
    app.open('arenen');
  } else if (act === START_TURM) app.toTurm();
  else if (act === START_DUELL) app.toDuell();
  else if (act === START_BROOD) app.toBrood();
  else app.settingsMenu.open();
}

/** Arenen: links/rechts blättert, hoch/runter wählt die Stufe, Enter oder ein Klick auf „Kampf“ beginnt, Esc führt zurück */
function arenaPage(app: App, { go, pick, dpick }: Intent): void {
  const { audio, input, r } = app;
  // (ein Klick ohne Stelle – die Maus ist noch gefangen – gilt wie Enter)
  const spot = input.clicked && input.clickFree ? arenaHit(r.W, r.H, input.clickX, input.clickY, ARENAS.length) : null;
  if (spot?.back || input.pressed.has('Escape') || input.pressed.has('KeyQ') || input.altPressed) {
    audio.click();
    app.open('start');
  } else if (pick) app.select(app.sel + pick);
  else if (dpick) app.setDiff(app.dsel + dpick);
  else if (spot ? spot.go : go) {
    audio.init();
    audio.click();
    app.start();
  }
}
