// Der Turm, von außen gesehen: ab welcher Etage man einsteigt (gemerkt), der Weg von einer in die nächste und was danach im Bild steht. Gespielt wird
// er in game/turm/. Immer mit den klassischen Waffen.
//
// Der Spielstand: Steigt man in den Aufzug, merkt sich der Browser die nächste Etage und alles, was man bei sich hat. Im Titel steht er dann als
// erster Einstieg da (`weiter`), bis man oben hinaus ist oder ein neuer Aufstieg seinen ersten Aufzug erreicht.
import { clamp } from '../core/util';
import type { ArenaDef } from '../game/arena-def';
import { etage, ETAGEN, etagenName, etageZu, fahrt, stockwerk } from '../game/turm/etagen';
import { funkstille } from '../game/turm/funk';
import type { Gepaeck } from '../game/turm/turm';
import { TURM_GO } from '../hud/turm';
import { params } from '../params';
import type { App } from './app';
import { store } from './store';

/** Ein angefangener Aufstieg, so wie er im Browser liegt (Fassung: ändert sich das Gepäck, gilt ein alter nicht mehr) */
interface Gemerkt {
  v: 1 | 2;
  /** das Stockwerk – in der ersten Fassung war es die Nummer in der damaligen Reihe */
  etage: number;
  gepaeck: Gepaeck;
}
const ERSTE_REIHE = [0, 4, 8, 13, 17, 21, 25, 30, 34, 40];
/** ... und im Spiel: die wievielte Etage */
interface Stand {
  etage: number;
  gepaeck: Gepaeck;
}
const STAND = 'turm.stand',
  WAHL = 'turm.stock';

export class Turmfahrt {
  private stand: Stand | null = this.geladen();
  /** Im Titel ist der angefangene Aufstieg gewählt, nicht eine Etage */
  weiter = this.stand !== null;
  /** die gewählte Etage (Titel) – und die, auf der man gerade ist */
  wahl = Math.max(0, etageZu(Math.round(store.get(WAHL, 0))));
  etage = 0;
  /** Womit man sie betreten hat: Wer fällt, beginnt sie damit noch einmal (null: frisch eingestiegen) */
  private gepaeck: Gepaeck | null = null;
  /** markierte Zeile: auf der Seite im Titel – und auf der Tafel danach */
  sel: number = TURM_GO;
  nachSel = 0;

  constructor(private readonly app: App) {}

  private geladen(): Stand | null {
    const s = store.lies<Gemerkt>(STAND);
    if (!s || !(s.v === 1 || s.v === 2) || !(s.gepaeck?.hp > 0) || !s.gepaeck.tasche) return null;
    const i = etageZu(s.v === 1 ? ERSTE_REIHE[s.etage] : s.etage);
    return i > 0 ? { etage: i, gepaeck: s.gepaeck } : null;
  }
  private merke(stand: Stand | null): void {
    // (was der Autopilot erreicht, ist nicht der Aufstieg des Spielers)
    if (this.app.bot) return;
    this.stand = stand;
    this.weiter = stand !== null;
    const m: Gemerkt | null = stand && { v: 2, etage: stockwerk(stand.etage), gepaeck: stand.gepaeck };
    store.leg(STAND, m);
  }

  /** Hier geht es los (Index der Etage) – und was man vom Angefangenen wissen will */
  get ab(): number {
    return this.weiter && this.stand ? this.stand.etage : this.wahl;
  }
  get bild(): { etage: string; nr: number; stand: { hp: number; waffen: number; score: number } | null } {
    const { ab, stand } = this;
    const g = this.weiter ? stand?.gepaeck : undefined;
    return { etage: etagenName(ab), nr: ab, stand: g ? { hp: Math.ceil(g.hp), waffen: g.tasche?.waffen.length ?? 0, score: g.score } : null };
  }

  get def(): ArenaDef {
    return etage(this.ab);
  }

  /** Reihum: der angefangene Aufstieg (wenn es einen gibt), dann die Etagen von unten nach oben */
  dreh(um: number): void {
    const vorn = this.stand ? 1 : 0,
      alle = ETAGEN + vorn;
    const n = ((this.weiter ? 0 : this.wahl + vorn) + um + alle) % alle;
    this.weiter = n < vorn;
    if (!this.weiter) store.set(WAHL, stockwerk((this.wahl = n - vorn)));
    this.app.audio.click();
    this.app.zeig(this.def);
  }

  /** Hinein: von der gewählten Etage an – oder dort weiter, wo man war */
  start(): void {
    this.etage = this.ab;
    this.gepaeck = this.weiter && this.stand ? this.stand.gepaeck : null;
    funkstille();
    this.betritt();
  }

  /** Noch einmal, mit dem, womit man auf diese Etage kam */
  nochmal(): void {
    this.betritt();
  }

  /** Der Aufzug ist losgefahren: erst die Kabine – und ist die oben, die nächste Etage */
  hinauf(): void {
    const turm = this.app.game.turm!;
    this.gepaeck = turm.packt();
    if (!turm.kabine) {
      this.etage++;
      this.merke({ etage: this.etage, gepaeck: this.gepaeck });
      this.app.betritt(fahrt(this.etage));
      this.app.game.turm!.packtAus(this.gepaeck);
      return;
    }
    this.betritt();
    // (ein Segen für die geschaffte Etage)
    if (this.app.game.perkLeft) this.app.game.owed++;
  }

  /** Oben hinaus: Hier gibt es nichts mehr fortzusetzen */
  geschafft(): void {
    this.merke(null);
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
    this.weiter = false;
    this.wahl = clamp(Math.round(Number(params.get('turm')) || 1) - 1, 0, ETAGEN - 1);
    this.start();
  }
}
