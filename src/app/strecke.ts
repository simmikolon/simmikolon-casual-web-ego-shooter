// Die Strecke: wie viele man von jeder Art schon erlegt hat, über alle Partien (Game.bag). Sie steht im Raum der Brut an der Tafel.
import type { Game } from '../game/game';
import { store } from './store';

export class Bag {
  constructor(
    /** der Autopilot spielt: Was er erlegt, zählt nicht */
    private readonly bot: boolean,
  ) {}

  /** key = Kin.key (game/data/brut.ts) */
  count(key: string): number {
    return store.get('erlegt.' + key, 0);
  }

  /** Schreibt gut, was in dieser Partie seit dem letzten Mal gefallen ist. */
  credit(g: Game): void {
    if (!this.bot) for (const key in g.bag) store.set('erlegt.' + key, this.count(key) + g.bag[key]);
    g.bag = {};
  }
}
