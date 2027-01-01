// Die Menüs des Turms: vorher Schwierigkeit und Etage, danach die Tafel. Hoch/runter markiert, links/rechts ändert die markierte Zeile.
// Gezeichnet werden sie in hud/turm.ts.
import { ENDE_AGAIN, ENDE_CHANGE, ENDE_ROWS, endeHit, TURM_BACK, TURM_ETAGE, TURM_GO, TURM_STUFE, turmHit } from '../../hud/turm';
import type { App } from '../app';
import { IDLE } from '../controls';

/** So lange (s) gilt auf der Tafel noch keine Eingabe */
const WAIT = 1.1;

const key = (app: App, ...codes: string[]): boolean => codes.some((c) => app.input.pressed.has(c));
const auf = (app: App): number => (key(app, 'ArrowUp', 'KeyW') ? -1 : key(app, 'ArrowDown', 'KeyS') ? 1 : 0);

export function turmPage(app: App): void {
  const { audio, turm, input, r } = app;
  const step = auf(app);
  if (step) {
    // (Zurück und Los liegen nebeneinander)
    turm.sel = turm.sel >= TURM_GO ? (step < 0 ? TURM_GO - 1 : 0) : (turm.sel + step + TURM_GO + 1) % (TURM_GO + 1);
    audio.click();
  }
  const ptr = input.ptrX >= 0 ? turmHit(r.W, r.H, input.ptrX, input.ptrY) : null;
  if (input.ptrMoved && ptr && ptr.row >= 0) turm.sel = ptr.row;
  let dir = key(app, 'ArrowLeft', 'KeyA') ? -1 : key(app, 'ArrowRight', 'KeyD') ? 1 : 0;
  let act = -1;
  if (input.clicked) {
    const hit = input.clickFree ? turmHit(r.W, r.H, input.clickX, input.clickY) : { row: turm.sel, dir: 1 };
    if (hit.row < 0) return;
    act = turm.sel = hit.row;
    dir = hit.dir;
  } else if (key(app, 'Enter', 'Space')) {
    act = turm.sel;
    dir = 1;
  }
  if (key(app, 'Escape', 'KeyQ') || input.altPressed || act === TURM_BACK) {
    audio.click();
    app.raus();
  } else if (act === TURM_GO) {
    audio.init();
    audio.click();
    turm.start();
  } else if (dir && turm.sel >= TURM_GO) turm.sel = dir < 0 ? TURM_BACK : TURM_GO;
  else if (dir && turm.sel === TURM_STUFE) app.setDiff(app.dsel + dir);
  else if (dir && turm.sel === TURM_ETAGE) turm.dreh(dir);
}

/** Gefallen – oder oben hinaus */
export function turmEnde(app: App, dt: number): void {
  const { audio, turm, input, r } = app;
  if (app.won) {
    app.wonT += dt;
    app.game.screenFlash = Math.max(0, app.game.screenFlash - dt * 1.6);
  } else app.game.update(dt, IDLE);
  const t = app.won ? app.wonT : app.game.deadT;
  if (t < WAIT) return;
  const step = auf(app);
  if (step) {
    turm.nachSel = (turm.nachSel + step + ENDE_ROWS) % ENDE_ROWS;
    audio.click();
  }
  if (input.ptrMoved && input.ptrX >= 0) turm.nachSel = Math.max(ENDE_AGAIN, endeHit(r.W, r.H, input.ptrX, input.ptrY));
  let act = -1;
  if (input.clicked) act = input.clickFree ? Math.max(ENDE_AGAIN, endeHit(r.W, r.H, input.clickX, input.clickY)) : turm.nachSel;
  else if (key(app, 'Enter', 'Space')) act = turm.nachSel;
  if (key(app, 'KeyR') || (app.bot && t > 4)) act = ENDE_AGAIN;
  if (act === ENDE_AGAIN) {
    // (wer es hinaus geschafft hat, fängt dort wieder an, wo er eingestiegen war)
    if (app.won) turm.start();
    else turm.nochmal();
  } else if (act === ENDE_CHANGE) app.toTurm();
  else if (act >= 0 || key(app, 'KeyQ') || (input.pad && input.padBack)) app.toTitle();
}
