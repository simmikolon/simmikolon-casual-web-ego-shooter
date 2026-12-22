// Ersthinweise auf neue Monster, Kerne und Waffen: welche schon da waren (LORE), über den Besuch hinaus gemerkt.
import { LORE } from '../game/data/lessons';
import { store } from './store';

export class LoreLog {
  // was davon schon im Speicher steht
  private seen: number;
  private more: number;
  private cores: number;
  private arms: number;
  private dread: number;

  constructor(private readonly bot: boolean) {
    LORE.seen = bot ? 0 : store.get('brut', 0);
    LORE.more = bot ? 0 : store.get('lehren', 0);
    LORE.cores = bot ? 0 : store.get('kerne', 0);
    LORE.arms = bot ? 0 : store.get('waffen', 0);
    LORE.dread = bot ? 0 : store.get('grauen', 0);
    this.seen = LORE.seen;
    this.more = LORE.more;
    this.cores = LORE.cores;
    this.arms = LORE.arms;
    this.dread = LORE.dread;
  }

  /** Merkt, was seit dem letzten Bild dazugekommen ist. */
  save(): void {
    if (LORE.seen !== this.seen) {
      // die Ersthinweise auf neue Monster kommen nur die ersten paar Male (der Bot zählt nicht mit)
      this.seen = LORE.seen;
      if (!this.bot) store.set('brut', this.seen);
    }
    if (LORE.more !== this.more) {
      // ... sie füllen inzwischen zwei Zahlen
      this.more = LORE.more;
      if (!this.bot) store.set('lehren', this.more);
    }
    if (LORE.cores !== this.cores) {
      // ebenso die Ersthinweise auf neue Kerne
      this.cores = LORE.cores;
      if (!this.bot) store.set('kerne', this.cores);
    }
    if (LORE.arms !== this.arms) {
      this.arms = LORE.arms;
      if (!this.bot) store.set('waffen', this.arms);
    }
    if (LORE.dread !== this.dread) {
      // ... und die auf das Grauen
      this.dread = LORE.dread;
      if (!this.bot) store.set('grauen', this.dread);
    }
  }
}
