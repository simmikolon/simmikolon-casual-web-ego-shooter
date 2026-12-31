// Der Raum der Brut (hud/brut.ts, game/schau.ts): links/rechts blättert, hoch/runter bewegt die Marke, Enter und Leertaste führen aus –
// und wer feuert (die Maus auf ihn, der Finger, RT), der trifft, wo immer die Marke steht.
import { BROOD_BACK, BROOD_FIGHT, BROOD_KILL, BROOD_ROWS, broodHit } from '../../hud/brut';
import type { App } from '../app';

export function broodMenu(app: App, dt: number): void {
  const { audio, input, r, show } = app;
  if (!show) return;
  const { pressed } = input;
  const turn = (d: number): void => {
    show.turn(show.at + d);
    app.kin = show.at;
    app.kinAt = app.clock;
    audio.click();
  };
  if (pressed.has('Escape') || pressed.has('KeyQ') || input.padBack) {
    app.leaveBrood();
    return;
  }
  const step = pressed.has('ArrowUp') || pressed.has('KeyW') ? -1 : pressed.has('ArrowDown') || pressed.has('KeyS') ? 1 : 0;
  if (step) {
    app.broodSel = (app.broodSel + step + BROOD_ROWS) % BROOD_ROWS;
    audio.click();
  }
  const page = pressed.has('ArrowLeft') || pressed.has('KeyA') ? -1 : pressed.has('ArrowRight') || pressed.has('KeyD') ? 1 : 0;
  if (page) turn(page);

  // der Zeiger: über einer Zeile markiert er sie
  if (input.ptrMoved && input.ptrX >= 0) {
    const { row } = broodHit(r.W, r.H, input.ptrX, input.ptrY);
    if (row >= 0) app.broodSel = row;
  }
  const wide = r.W / r.H,
    tan = Math.tan(r.fovY / 2);
  const at = (x: number, y: number): { x: number; y: number } => show.aim(x * 2 - 1, 1 - y * 2, wide, tan);

  const press = input.clicked || pressed.has('Enter') || pressed.has('Space');
  app.broodHeld = press || (app.broodHeld && (input.mouseFire || input.down('Space', 'Enter')));
  let act = -1;
  if (input.clicked && input.clickFree) {
    const spot = broodHit(r.W, r.H, input.clickX, input.clickY);
    if (spot.pick) turn(spot.pick);
    else if (spot.row >= 0) act = app.broodSel = spot.row;
    else if (spot.foe) show.shoot(at(input.clickX, input.clickY));
  } else if (press) act = app.broodSel;
  if (act === BROOD_BACK) {
    app.leaveBrood();
    return;
  }
  if (act === BROOD_FIGHT) {
    audio.click();
    app.toTrial();
    return;
  }
  if (act === BROOD_KILL) show.shoot();
  // wer den Finger am Abzug lässt, schießt weiter
  else if (input.padFire) show.shoot();
  else if (!app.broodHeld) {
    // (die Taste ist noch von der Startseite her unten: Sie gilt hier nicht)
  } else if (app.broodSel === BROOD_KILL && input.down('Space', 'Enter')) show.shoot();
  else if (input.mouseFire && input.ptrX >= 0 && broodHit(r.W, r.H, input.ptrX, input.ptrY).foe) show.shoot(at(input.ptrX, input.ptrY));

  show.update(Math.min(dt, 0.05));
}
