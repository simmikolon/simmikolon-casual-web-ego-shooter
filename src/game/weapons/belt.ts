// Was der Spieler im Turm bei sich trägt, und was davon er gerade in Händen hält. Gewechselt wird mit der Taste dafür (reihum),
// mit der Ziffer der Waffe – und von selbst, wenn die eine ganz leer ist und die andere noch nicht.
//
// Eine Waffe muss dafür nur können, was unter Weapon steht; alles andere (Magazin, Hülsen, Bewegungen) ist ihre Sache.
import type { Sorte } from '../../art/waffen/munition';
import { S_DYING } from '../common';
import type { Game } from '../game';

export interface Weapon {
  readonly name: string;
  /** diese Munition verschießt sie */
  readonly sort: Sorte;
  /** Hat er sie schon? */
  readonly owned: boolean;
  /** Schuss in ihr, wie viele hineinpassen – und im Vorrat */
  readonly ammo: number;
  readonly size: number;
  readonly rest: number;
  /** Ist sie eine für die Nähe? */
  readonly close: boolean;
  readonly canReload: boolean;
  /** Der Abzug, einmal je Bild, solange sie in der Hand ist und der Spieler lebt */
  update(dt: number, fire: boolean, reload: boolean): void;
  /** Jedes Bild, solange sie in der Hand ist: ihre Bewegung läuft weiter */
  settle(dt: number): void;
  /** Weg damit – und: ist sie unten angekommen? */
  stow(): void;
  readonly stowed: boolean;
  /** Hoch damit */
  draw(): void;
}

/** So lange (s) nach dem letzten Schuss greift er von selbst zur anderen: die Hülse soll noch fliegen */
const SPENT = 0.55;

export class Belt {
  /** Die in der Hand */
  hand: Weapon;
  /** ... und zu welcher er gerade greift */
  private next: Weapon | null = null;
  private spentT = 0;

  constructor(
    private readonly g: Game,
    private readonly all: readonly Weapon[],
  ) {
    this.hand = all[0];
  }

  /** Eine Etage höher: dieselbe Waffe in der Hand */
  inherit(prev: Belt): void {
    this.hand = this.all[prev.all.indexOf(prev.next ?? prev.hand)];
  }

  /** Die anderen, die er bei sich trägt */
  get others(): Weapon[] {
    return this.all.filter((w) => w.owned && w !== this.hand);
  }

  take(w: Weapon): void {
    if (this.next || w === this.hand || !w.owned) return;
    this.next = w;
    this.hand.stow();
    this.g.sfx.swap();
  }

  /** Die nächste, reihum */
  private cycle(): void {
    const own = this.all.filter((w) => w.owned);
    this.take(own[(own.indexOf(this.hand) + 1) % own.length]);
  }

  /** `slot`: die Ziffer einer Waffe, 0 = keine */
  update(dt: number, fire: boolean, reload: boolean, swap: boolean, slot: number): void {
    const { hand } = this;
    if (slot > 0 && slot <= this.all.length) this.take(this.all[slot - 1]);
    else if (swap) this.cycle();
    this.spentT = hand.ammo + hand.rest > 0 ? 0 : this.spentT + dt;
    if (this.spentT > SPENT) {
      const other = this.others.find((w) => w.ammo + w.rest > 0);
      if (other) this.take(other);
    }
    if (!this.next) hand.update(dt, fire, reload);
    else if (hand.stowed) {
      this.hand = this.next;
      this.next = null;
      this.spentT = 0;
      this.hand.draw();
    }
  }

  /** Was in einer ruhigen Minute zu tun ist (für den Autopiloten): nachladen – oder zu einer greifen, die es nötig hat */
  get care(): 'reload' | 'swap' | null {
    const lacks = (w: Weapon): boolean => w.ammo < w.size && w.rest > 0;
    if (this.next) return null;
    if (lacks(this.hand)) return this.hand.canReload ? 'reload' : null;
    return this.others.some(lacks) ? 'swap' : null;
  }

  /**
   * Taugt eine andere besser für ein Ziel in dieser Entfernung? (für den Autopiloten: die eine, wenn es eng wird, die andere
   * für alles, was weiter weg ist – und niemals zu einer leeren) `big`: es ist ein Brocken, der viel aushält
   */
  better(d: number, big: boolean): boolean {
    if (this.next) return false;
    const { hand } = this;
    // (mitten im Gefecht greift man lieber zur anderen, als eine leere zu laden)
    if (hand.ammo === 0 && d < 9) return this.others.some((w) => w.ammo > 1);
    const { g } = this;
    const crowd = big || g.enemies.filter((e) => e.state !== S_DYING && Math.hypot(e.x - g.x, e.z - g.z) < 4.5).length > 2;
    const want = d < 4 && crowd ? true : d > 5.5 || !crowd ? false : hand.close;
    return want !== hand.close && this.others.some((w) => w.close === want && w.ammo > 1);
  }
}
