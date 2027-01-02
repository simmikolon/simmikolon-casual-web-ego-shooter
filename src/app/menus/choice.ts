// Die Wahl: ist ein Fürst gefallen, hält das Spiel an, bis einer der angebotenen Segen gewählt ist – und wer am Altar
// die nächste Welle ruft, wählt ebenso, ob sie unter einem Pakt steht (Zeile 1: ohne). Dort wählt man auch den Kern – und vor
// der ersten Welle, mit den klassischen Waffen, womit man antritt.
import { clamp } from '../../core/util';
import { choiceHit } from '../../hud';
import { params } from '../../params';
import { store } from '../store';
import type { App } from '../app';
import type { Intent } from '../controls';

export class ChoiceMenu {
  /** markierte Zeile */
  sel = 0;
  /** > 0: Sperre gegen versehentliches Bestätigen */
  private lock = 0;
  /** aufgelaufene Mausbewegung */
  private acc = 0;

  constructor(private readonly app: App) {}

  /** Hält das Spiel an und legt n Karten vor; markiert ist zunächst Karte `sel`. */
  open(n: number, sel: number): void {
    this.app.mode = 'choice';
    this.sel = Math.min(sel, n - 1);
    this.lock = 0.6;
    this.acc = 0;
  }

  /** Ein Bild lang: Eingaben lesen und anwenden. */
  update(dt: number, want: Intent): void {
    const { app } = this;
    const { audio, input, r } = app;
    const { choice, pact } = app.game;
    const { relic, arsenal } = app.game.rules;
    const cores = relic.offer;
    const waffen = arsenal?.wahl;
    const n = waffen ? waffen.length : choice ? choice.length : cores ? cores.length + 1 : pact.offer ? pact.offer.length + 1 : 0;
    if (n === 0) {
      app.mode = 'playing';
      return;
    }
    this.lock = Math.max(0, this.lock - dt);
    // Markierung wandern lassen: W/S bzw. Pfeiltasten – oder die (eingefangene) Maus hoch und runter
    this.acc += input.lookDY;
    let step = 0;
    if (Math.abs(this.acc) > 34) {
      step = Math.sign(this.acc);
      this.acc = 0;
    }
    if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) step = -1;
    if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) step = 1;
    const moved = clamp(this.sel + step, 0, n - 1);
    if (moved !== this.sel) {
      this.sel = moved;
      audio.click();
    }
    // wählen: Zifferntaste, Tap bzw. Klick auf die Zeile, oder die Markierung bestätigen
    let take = -1;
    if (this.lock <= 0) {
      for (let i = 0; i < n; i++) if (input.pressed.has('Digit' + (i + 1)) || input.pressed.has('Numpad' + (i + 1))) take = i;
      if (input.clicked && input.clickFree) take = choiceHit(r.W, r.H, input.clickX, input.clickY, n);
      else if (want.go) take = this.sel;
      if (app.bot && !params.has('segen')) take = Math.floor(Math.random() * n);
    }
    if (take >= 0) {
      if (waffen) {
        arsenal.waehlt(take);
        if (!app.bot) store.set('startwaffe', take);
      } else if (choice) app.game.takePerk(choice[take]);
      else if (cores) relic.choose(take);
      else pact.sign(take > 0 ? pact.offer![take - 1] : null);
      app.mode = 'playing';
      app.hadLock = input.locked;
      input.requestLock();
    }
  }
}
