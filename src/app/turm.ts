// Der Turm, von außen gesehen: ab welcher Etage man einsteigt (gemerkt), der Weg von einer in die nächste und was danach im Bild steht. Gespielt wird
// er in game/turm/. Immer mit den klassischen Waffen.
//
// Der Spielstand: Steigt man in den Aufzug, merkt sich der Browser die nächste Etage und alles, was man bei sich hat – und nach jedem Kauf im Laden
// noch einmal. Solange der Laden offen war, geht es später in der Kabine weiter, sonst auf der Etage. Im Titel steht der Stand als erster Einstieg da
// (`weiter`), bis man oben hinaus ist oder ein neuer Aufstieg seinen ersten Aufzug erreicht.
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
  /** er steht noch im Aufzug dorthin, und der Laden ist offen */
  laden?: boolean;
}
const ERSTE_REIHE = [0, 4, 8, 13, 17, 21, 25, 30, 34, 40];
/** ... und im Spiel: die wievielte Etage */
interface Stand {
  etage: number;
  gepaeck: Gepaeck;
  laden?: boolean;
}
const STAND = 'turm.stand',
  WAHL = 'turm.stock';
/** Zum Testen: ?geld=500 – so viel hat er, wenn er einsteigt */
const TESTGELD = params.has('geld') ? Math.max(0, Math.floor(Number(params.get('geld')) || 0)) : null;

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
    return i > 0 ? { etage: i, gepaeck: s.gepaeck, laden: s.laden } : null;
  }
  private merke(stand: Stand | null): void {
    // (was der Autopilot erreicht, ist nicht der Aufstieg des Spielers)
    if (this.app.bot) return;
    this.stand = stand;
    this.weiter = stand !== null;
    const m: Gemerkt | null = stand && { v: 2, etage: stockwerk(stand.etage), gepaeck: stand.gepaeck, ...(stand.laden && { laden: true }) };
    store.leg(STAND, m);
  }

  /** Hier geht es los (Index der Etage) – und was man vom Angefangenen wissen will */
  get ab(): number {
    return this.weiter && this.stand ? this.stand.etage : this.wahl;
  }
  get bild(): { etage: string; nr: number; stand: { hp: number; waffen: number; score: number; geld: number } | null } {
    const { ab, stand } = this;
    const g = this.weiter ? stand?.gepaeck : undefined;
    return { etage: etagenName(ab), nr: ab, stand: g ? { hp: Math.ceil(g.hp), waffen: g.tasche?.waffen.length ?? 0, score: g.score, geld: g.geld ?? 0 } : null };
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
    const stand = this.weiter ? this.stand : null;
    this.gepaeck = stand && (TESTGELD === null ? stand.gepaeck : { ...stand.gepaeck, geld: TESTGELD });
    funkstille();
    if (stand?.laden) this.faehrt();
    else this.betritt();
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
      this.merke({ etage: this.etage, gepaeck: this.gepaeck, laden: true });
      this.faehrt();
      return;
    }
    this.betritt();
  }
  /** In die Kabine, hinauf zu `etage` */
  private faehrt(): void {
    this.app.betritt(fahrt(this.etage));
    this.packtAus();
  }
  /** Im Laden hat er etwas gekauft: gleich merken, sonst ist es nach dem Neuladen weg */
  gekauft(): void {
    this.merke({ etage: this.etage, gepaeck: this.app.game.turm!.packt(), laden: true });
  }
  /** ... und wer ihn verlässt, den führt der Stand gleich auf die Etage */
  verlassen(): void {
    this.merke({ etage: this.etage, gepaeck: this.app.game.turm!.packt() });
  }
  private packtAus(): void {
    const turm = this.app.game.turm!;
    if (this.gepaeck) {
      turm.packtAus(this.gepaeck);
      return;
    }
    turm.ruestet();
    turm.kasse.geld = TESTGELD ?? 0;
  }

  /** Oben hinaus: Hier gibt es nichts mehr fortzusetzen */
  geschafft(): void {
    this.merke(null);
  }

  private betritt(): void {
    const { app } = this;
    const def = etage(this.etage);
    app.betritt(def);
    const { notes } = app.game;
    this.packtAus();
    this.nachSel = 0;
    notes.stage(def.turm!.etage ? def.turm!.label : def.name, 4, { over: !def.turm!.etage ? 'CHRISTMAS EVE' : def.turm!.dach ? 'CORVIN TOWER' : def.name, sub: def.tip ?? '', subCol: [0.6, 0.85, 1] });
  }

  /** Zum Testen: ?turm=3 beginnt gleich auf der dritten Etage, mit &fahrt im Aufzug dorthin (und also mit dem Laden) */
  ausUrl(): void {
    this.weiter = false;
    this.wahl = clamp(Math.round(Number(params.get('turm')) || 1) - 1, 0, ETAGEN - 1);
    this.start();
    if (!params.has('fahrt') || !this.etage) return;
    // (mit dem, was man bis dorthin gefunden hätte)
    this.gepaeck = this.app.game.turm!.packt();
    this.faehrt();
  }
}
