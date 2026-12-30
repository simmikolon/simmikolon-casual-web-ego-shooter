// Ersthinweise auf neue Monster, Kerne: welche schon da waren (LORE), über den Besuch hinaus gemerkt.
import { LORE } from '../game/data/lessons';
import { store } from './store';

export class LoreLog {
  // was davon schon im Speicher steht (die Schlüssel mit -2: Arten, Lektionen und Kerne sind weniger geworden, ihre Bits verrutscht)
  private seen: number;
  private more: number;
  private cores: number;
  private dread: number;

  constructor(private readonly bot: boolean) {
    LORE.seen = bot ? 0 : store.get('brut-2', 0);
    LORE.more = bot ? 0 : store.get('lehren-2', 0);
    LORE.cores = bot ? 0 : store.get('kerne-2', 0);
    LORE.dread = bot ? 0 : store.get('grauen', 0);
    this.seen = LORE.seen;
    this.more = LORE.more;
    this.cores = LORE.cores;
    this.dread = LORE.dread;
  }

  /** Merkt, was seit dem letzten Bild dazugekommen ist. */
  save(): void {
    if (LORE.seen !== this.seen) {
      // die Ersthinweise auf neue Monster kommen nur die ersten paar Male (der Bot zählt nicht mit)
      this.seen = LORE.seen;
      if (!this.bot) store.set('brut-2', this.seen);
    }
    if (LORE.more !== this.more) {
      // ... sie füllen inzwischen zwei Zahlen
      this.more = LORE.more;
      if (!this.bot) store.set('lehren-2', this.more);
    }
    if (LORE.cores !== this.cores) {
      // ebenso die Ersthinweise auf neue Kerne
      this.cores = LORE.cores;
      if (!this.bot) store.set('kerne-2', this.cores);
    }
    if (LORE.dread !== this.dread) {
      // ... und die auf das Grauen
      this.dread = LORE.dread;
      if (!this.bot) store.set('grauen', this.dread);
    }
  }
}
