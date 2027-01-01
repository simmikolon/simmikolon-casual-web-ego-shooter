// Der Turm, von außen gesehen: ab welcher Etage man einsteigt (gemerkt), der Weg von einer in die nächste und was danach im Bild steht. Gespielt wird
// er in game/turm/. Immer mit den klassischen Waffen.
import { clamp } from '../core/util';
import type { ArenaDef } from '../game/arena-def';
import { etage, ETAGEN } from '../game/turm/etagen';
import type { Gepaeck } from '../game/turm/turm';
import { TURM_GO } from '../hud/turm';
import { params } from '../params';
import type { App } from './app';
import { store } from './store';

export class Turmfahrt {
  /** die gewählte Etage (Titel) – und die, auf der man gerade ist */
  wahl = clamp(Math.round(store.get('turm.etage', 0)), 0, ETAGEN - 1);
  etage = 0;
  /** Womit man sie betreten hat: Wer fällt, beginnt sie damit noch einmal (null: frisch eingestiegen) */
  private gepaeck: Gepaeck | null = null;
  /** markierte Zeile: auf der Seite im Titel – und auf der Tafel danach */
  sel: number = TURM_GO;
  nachSel = 0;

  constructor(private readonly app: App) {}

  get def(): ArenaDef {
    return etage(this.wahl);
  }

  dreh(um: number): void {
    this.wahl = (this.wahl + um + ETAGEN) % ETAGEN;
    store.set('turm.etage', this.wahl);
    this.app.audio.click();
    this.app.zeig(this.def);
  }

  /** Hinein: von der gewählten Etage an */
  start(): void {
    this.etage = this.wahl;
    this.gepaeck = null;
    this.betritt();
  }

  /** Noch einmal, mit dem, womit man auf diese Etage kam */
  nochmal(): void {
    this.betritt();
  }

  /** Der Aufzug ist oben */
  hinauf(): void {
    this.gepaeck = this.app.game.turm!.packt();
    this.etage++;
    this.betritt();
    // (ein Segen für die geschaffte Etage)
    if (this.app.game.perkLeft) this.app.game.owed++;
  }

  private betritt(): void {
    const { app } = this;
    const def = etage(this.etage);
    app.betritt(def);
    const { turm, notes } = app.game;
    if (this.gepaeck) turm!.packtAus(this.gepaeck);
    else turm!.ruestet();
    this.nachSel = 0;
    notes.stage(def.turm!.etage ? def.turm!.label : def.name, 4, { over: !def.turm!.etage ? 'CHRISTMAS EVE' : def.turm!.dach ? 'CORVIN TOWER' : def.name, sub: def.tip ?? '', subCol: [0.6, 0.85, 1] });
  }

  /** Zum Testen: ?turm=3 beginnt gleich auf der dritten Etage */
  ausUrl(): void {
    this.wahl = clamp(Math.round(Number(params.get('turm')) || 1) - 1, 0, ETAGEN - 1);
    this.start();
  }
}
