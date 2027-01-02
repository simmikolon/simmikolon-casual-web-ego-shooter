// Deathmatch, von außen gesehen: was eingestellt ist (gemerkt wie die Arena), und wie man hineinkommt. Gespielt wird es in game/match/.
import { ARENA_GRADE, DIFFICULTIES, inArena } from '../game/difficulty';
import { clamp } from '../core/util';
import type { ArenaDef } from '../game/arena-def';
import { ARENAS } from '../game/arenas';
import { type Aufstellung, BOTS_MOST, type Ende, ENDEN, STUFE_DEFAULT, STUFEN, ZIEL_DEFAULT, ZIELE } from '../game/match/data';
import { Match } from '../game/match/match';
import { DUELL_GO } from '../hud/duell';
import { params } from '../params';
import type { App } from './app';
import { store } from './store';

/** Hier wird gekämpft: in jeder Arena, die ein einziger Ort ist (die Level mit mehreren Stationen sind durch Gitter geteilt) – auch in denen, die in der
 * Kampagne noch verschlossen sind */
export const PLAETZE: readonly ArenaDef[] = ARENAS.filter((a) => !a.stations);

const klemm = (key: string, sonst: number, n: number): number => clamp(Math.round(store.get('duell.' + key, sonst)), 0, n - 1);

export class Duell {
  arena = klemm('arena', 0, PLAETZE.length);
  bots = klemm('bots', 3, BOTS_MOST + 1) || 1;
  stufe = klemm('stufe', STUFE_DEFAULT, STUFEN.length);
  ende: Ende = ENDEN[klemm('ende', 0, ENDEN.length)];
  /** je Ende gemerkt: das wievielte aus ZIELE */
  ziel: Record<Ende, number> = { kills: klemm('kills', ZIEL_DEFAULT.kills, ZIELE.kills.length), zeit: klemm('zeit', ZIEL_DEFAULT.zeit, ZIELE.zeit.length) };
  /** markierte Zeile: auf der Seite der Aufstellung – und auf der Tafel danach */
  sel: number = DUELL_GO;
  nachSel = 0;

  constructor(private readonly app: App) {}

  get wahl(): Aufstellung {
    return { bots: this.bots, stufe: this.stufe, ende: this.ende, ziel: this.ziel[this.ende] };
  }
  get def(): ArenaDef {
    return PLAETZE[this.arena];
  }

  /** Ändert eine Zeile der Aufstellung um einen Schritt, reihum */
  dreh(was: 'arena' | 'bots' | 'stufe' | 'ende' | 'ziel', um: number): void {
    const rund = (v: number, n: number): number => (v + um + n) % n;
    if (was === 'arena') {
      this.arena = rund(this.arena, PLAETZE.length);
      this.app.zeig(this.def);
    } else if (was === 'bots') this.bots = rund(this.bots - 1, BOTS_MOST) + 1;
    else if (was === 'stufe') this.stufe = rund(this.stufe, STUFEN.length);
    else if (was === 'ende') this.ende = ENDEN[rund(ENDEN.indexOf(this.ende), ENDEN.length)];
    else this.ziel[this.ende] = rund(this.ziel[this.ende], ZIELE[this.ende].length);
    this.app.audio.click();
    for (const [k, v] of Object.entries({ arena: this.arena, bots: this.bots, stufe: this.stufe, ende: ENDEN.indexOf(this.ende), ...this.ziel })) store.set('duell.' + k, v);
  }

  /** Hinein */
  start(): void {
    const { app } = this;
    app.betritt(this.def);
    // (die Nachsicht für die klassischen Waffen gilt der Brut, nicht den anderen Kämpfern)
    app.game.diff = inArena(DIFFICULTIES[app.dsel], ARENA_GRADE[this.def.id] ?? 0);
    new Match(app.game, this.wahl);
    this.nachSel = 0;
  }

  /** Zum Testen: ?deathmatch&arena=krypta&gegner=5&koennen=veteran&kills=10 (oder &minuten=3) beginnt gleich eins */
  ausUrl(): void {
    const i = PLAETZE.findIndex((a) => a.id === params.get('arena'));
    if (i >= 0) this.arena = i;
    this.bots = clamp(Number(params.get('gegner')) || this.bots, 1, BOTS_MOST);
    const k = STUFEN.findIndex((s, n) => s.id === params.get('koennen') || String(n + 1) === params.get('koennen'));
    if (k >= 0) this.stufe = k;
    for (const [key, ende] of [['kills', 'kills'], ['minuten', 'zeit']] as const) {
      const n = ZIELE[ende].indexOf(Number(params.get(key)));
      if (!params.has(key)) continue;
      this.ende = ende;
      if (n >= 0) this.ziel[ende] = n;
    }
    this.start();
  }
}
