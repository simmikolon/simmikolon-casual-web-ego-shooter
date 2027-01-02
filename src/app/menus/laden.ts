// Der Laden im Aufzug (game/turm/laden.ts, gezeichnet in hud/laden.ts): Auf jeder Fahrt geht er von selbst auf, und die Kabine fährt dahinter weiter.
// Links/rechts wechselt den Bereich, hoch/runter bewegt die Marke, Enter und Klick kaufen. Vorgewählt ist WEITER: Wer nichts will, drückt einmal.
// Nach jedem Kauf wird gespeichert (app/turm.ts).
import { angDiff } from '../../core/util';
import { BEREICHE } from '../../game/turm/laden';
import { type LadenUi, ladenHit, WEITER } from '../../hud/laden';
import { kassiert } from '../../klang/turm';
import type { App } from '../app';

/** So lange (s) gilt noch keine Eingabe: Man kommt mit dem Finger am Abzug herein */
const SPERRE = 0.35;
/** So schnell (je s) wendet sich der Blick dem Fenster zu */
const WENDET = 3;
const FENSTER = -Math.PI / 2;

export class LadenMenu implements LadenUi {
  bereich: LadenUi['bereich'] = 'waffen';
  sel = WEITER;
  eben = -1;
  ebenT = 0;
  arm = 0;
  private sperre = 0;

  constructor(private readonly app: App) {}

  private get laden() {
    return this.app.game.turm!.laden!;
  }
  /** so viele Waren liegen im Bereich */
  get n(): number {
    return this.app.game.turm?.laden?.waren[this.bereich].length ?? 0;
  }

  open(): void {
    const { app } = this;
    app.mode = 'laden';
    this.bereich = this.laden.waren.waffen.length ? 'waffen' : 'segen';
    this.sel = WEITER;
    this.eben = -1;
    this.ebenT = this.arm = 0;
    this.sperre = SPERRE;
    app.game.shake = 0;
    // (hier braucht es einen Zeiger)
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private blaettert(i: number): void {
    const b = BEREICHE[(i + BEREICHE.length) % BEREICHE.length];
    if (b === this.bereich) return;
    this.bereich = b;
    this.eben = -1;
    if (this.sel !== WEITER) this.sel = this.n ? Math.min(this.sel, this.n - 1) : WEITER;
    this.app.audio.click();
  }

  private kauft(i: number): void {
    const { app, laden } = this;
    const w = laden.waren[this.bereich][i];
    if (!laden.kauf(w)) {
      app.audio.denied();
      if (!w.fort) this.arm = 0.6;
      return;
    }
    this.eben = i;
    this.ebenT = 0.35;
    app.game.sfx.play(kassiert);
    // (das Spiel steht still: Ein Lichtblitz bliebe darin hängen)
    app.game.flashes.length = 0;
    app.turm.gekauft();
  }

  update(dt: number): void {
    const { app } = this;
    const { audio, input, r, game: g } = app;
    const { pressed } = input;
    this.sperre -= dt;
    this.ebenT = Math.max(0, this.ebenT - dt);
    this.arm = Math.max(0, this.arm - dt);
    g.turm!.kabine!.gleitet(dt);
    g.parts.update(dt);
    g.screenFlash = Math.max(0, g.screenFlash - dt * 5);
    g.yaw += angDiff(FENSTER, g.yaw) * Math.min(1, dt * WENDET);
    if (app.bot) {
      app.pilot.kauft(g);
      this.zu();
      return;
    }

    const seite = pressed.has('ArrowLeft') || pressed.has('KeyA') ? -1 : pressed.has('ArrowRight') || pressed.has('KeyD') ? 1 : 0;
    if (seite) this.blaettert(BEREICHE.indexOf(this.bereich) + seite);
    const step = pressed.has('ArrowUp') || pressed.has('KeyW') ? -1 : pressed.has('ArrowDown') || pressed.has('KeyS') ? 1 : input.swap;
    if (step) {
      // (WEITER liegt unter der letzten Ware)
      const n = this.n + 1,
        at = Math.min(this.sel, this.n);
      const neu = (at + step + n) % n;
      this.sel = neu === this.n ? WEITER : neu;
      audio.click();
    }
    if (input.ptrMoved && input.ptrX >= 0) {
      const { zeile } = ladenHit(r.W, r.H, input.ptrX, input.ptrY, this.n);
      if (zeile >= 0) this.sel = zeile;
    }
    if (this.sperre > 0) return;
    let act = -1;
    if (input.clicked && input.clickFree) {
      const { tab, zeile } = ladenHit(r.W, r.H, input.clickX, input.clickY, this.n);
      if (tab >= 0) this.blaettert(tab);
      else if (zeile >= 0) act = this.sel = zeile;
    } else if (input.clicked || pressed.has('Enter') || pressed.has('Space')) act = this.sel;
    if (pressed.has('Escape') || pressed.has('KeyQ') || input.altPressed || input.padBack) act = WEITER;
    if (act === WEITER) {
      audio.click();
      this.zu();
    } else if (act >= 0) this.kauft(act);
  }

  /** Genug gesehen: Die Fahrt geht zu Ende */
  private zu(): void {
    const { app } = this;
    this.laden.offen = false;
    app.turm.verlassen();
    app.mode = 'playing';
    app.hadLock = false;
    app.input.requestLock();
  }
}
