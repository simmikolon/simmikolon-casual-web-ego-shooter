// Die Menüs des Deathmatch: vorher die Aufstellung, danach die Tafel. Wie überall markiert hoch/runter, und links/rechts ändert die markierte Zeile.
// Gezeichnet werden sie in hud/duell.ts.
import { DUELL_BACK, DUELL_GO, DUELL_ROWS, DUELL_WAS, duellHit, NACH_AGAIN, NACH_CHANGE, NACH_ROWS, nachHit } from '../../hud/duell';
import type { App } from '../app';
import { IDLE } from '../controls';

/** So lange (s) gilt auf der Tafel noch keine Eingabe: Wer eben noch geschossen hat, soll nichts aus Versehen wählen */
const WAIT = 1;

const key = (app: App, ...codes: string[]): boolean => codes.some((c) => app.input.pressed.has(c));
const auf = (app: App): number => (key(app, 'ArrowUp', 'KeyW') ? -1 : key(app, 'ArrowDown', 'KeyS') ? 1 : 0);

/** Arena, Gegner, Können, Ende und Ziel – und hinein */
export function duellPage(app: App): void {
  const { audio, duell, input, r } = app;
  const step = auf(app);
  if (step) {
    // (Zurück und Los liegen nebeneinander: hinauf und hinab gilt Los)
    duell.sel = duell.sel >= DUELL_GO ? (step < 0 ? DUELL_GO - 1 : 0) : (duell.sel + step + DUELL_GO + 1) % (DUELL_GO + 1);
    audio.click();
  }
  const ptr = input.ptrX >= 0 ? duellHit(r.W, r.H, input.ptrX, input.ptrY) : null;
  if (input.ptrMoved && ptr && ptr.row >= 0) duell.sel = ptr.row;
  let dir = key(app, 'ArrowLeft', 'KeyA') ? -1 : key(app, 'ArrowRight', 'KeyD') ? 1 : 0;
  let act = -1;
  if (input.clicked) {
    const hit = input.clickFree ? duellHit(r.W, r.H, input.clickX, input.clickY) : { row: duell.sel, dir: 1 };
    if (hit.row < 0) return;
    act = duell.sel = hit.row;
    dir = hit.dir;
  } else if (key(app, 'Enter', 'Space')) {
    act = duell.sel;
    dir = 1;
  }
  if (key(app, 'Escape', 'KeyQ') || input.altPressed || act === DUELL_BACK) {
    audio.click();
    app.raus();
  } else if (act === DUELL_GO) {
    audio.init();
    audio.click();
    duell.start();
  } else if (dir && duell.sel >= DUELL_GO) duell.sel = dir < 0 ? DUELL_BACK : DUELL_GO;
  else if (dir && duell.sel < DUELL_ROWS) duell.dreh(DUELL_WAS[duell.sel], dir);
}

/** Es ist entschieden: die Tafel, noch einmal, anders aufstellen oder genug davon */
export function nachspiel(app: App, dt: number): void {
  const { audio, duell, input, r } = app;
  const m = app.game.match!;
  app.game.update(dt * m.lauf, IDLE);
  app.overT += dt;
  if (app.overT < WAIT) return;
  const step = auf(app);
  if (step) {
    duell.nachSel = (duell.nachSel + step + NACH_ROWS) % NACH_ROWS;
    audio.click();
  }
  if (input.ptrMoved && input.ptrX >= 0) duell.nachSel = Math.max(NACH_AGAIN, nachHit(r.W, r.H, input.ptrX, input.ptrY));
  let act = -1;
  if (input.clicked) act = input.clickFree ? Math.max(NACH_AGAIN, nachHit(r.W, r.H, input.clickX, input.clickY)) : duell.nachSel;
  else if (key(app, 'Enter', 'Space')) act = duell.nachSel;
  if (key(app, 'KeyR') || (app.bot && app.overT > 4)) act = NACH_AGAIN;
  if (act === NACH_AGAIN) duell.start();
  else if (act === NACH_CHANGE) app.toDuell();
  else if (act >= 0 || key(app, 'KeyQ') || (input.pad && input.padBack)) app.toTitle();
}
