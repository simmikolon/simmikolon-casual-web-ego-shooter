// Was der Spieler bei sich trägt, und was davon er gerade in Händen hält. Gewechselt wird mit der Taste dafür (reihum),
// mit der Ziffer der Waffe – und von selbst, wenn die eine ganz leer ist und die andere noch nicht.
//
// Eine Waffe muss dafür nur können, was unter Weapon steht; alles andere (Magazin, Hülsen, Bewegungen) ist ihre Sache.
import type { Sorte } from '../../art/waffen/munition';
import { S_DYING } from '../common';
import type { Game } from '../game';
import type { Charges } from './charges';

export interface Weapon {
  readonly name: string;
  /** diese Munition verschießt sie */
  readonly sort: Sorte;
  /** Hat er sie schon? */
  readonly owned: boolean;
  /** ... und sogar in jeder Hand eine? */
  readonly twin: boolean;
  /** Schuss in ihr, wie viele hineinpassen – und im Vorrat */
  readonly ammo: number;
  readonly size: number;
  readonly rest: number;
  readonly canReload: boolean;
  /** Lädt gerade alles, was er in Händen hält? */
  readonly loading: boolean;
  /** Der Abzug, einmal je Bild, solange sie in der Hand ist und der Spieler lebt */
  update(dt: number, fire: boolean, reload: boolean): void;
  /** Jedes Bild, solange sie in der Hand ist: ihre Bewegung läuft weiter */
  settle(dt: number): void;
  /** Weg damit – und: ist sie unten angekommen? */
  stow(): void;
  readonly stowed: boolean;
  /** Hoch damit */
  draw(): void;
  /** Er hat sie aufgehoben, geladen – oder die zweite dazu */
  give(): void;
  /**
   * Wie gut taugt sie für ein Ziel in dieser Entfernung (0..1, für den Autopiloten)? `big`: es hält viel aus; `crowd`: so viele sind
   * näher als so weit
   */
  suits(d: number, big: boolean, crowd: (within: number) => number): number;
}

/** So lange (s) nach dem letzten Schuss greift er von selbst zur anderen: die Hülse soll noch fliegen */
const SPENT = 0.55;
/** So viel lieber (für den Autopiloten) greift er zu einer mit geladenem Kern */
const CHARGED = 0.35;

export class Belt {
  /** Die in der Hand */
  hand: Weapon;
  /** ... und zu welcher er gerade greift */
  private next: Weapon | null = null;
  private spentT = 0;

  constructor(
    private readonly g: Game,
    private readonly all: readonly Weapon[],
    private readonly charges: Charges,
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
      this.charges.change(hand, this.next);
      this.hand = this.next;
      this.next = null;
      this.spentT = 0;
      this.hand.draw();
    }
  }

  /** Die Ziffer einer Waffe */
  slot(w: Weapon | undefined): number {
    return w ? this.all.indexOf(w) + 1 : 0;
  }

  /** Was in einer ruhigen Minute zu tun ist (für den Autopiloten): nachladen – oder zu einer greifen, die es nötig hat (ihre Ziffer) */
  get care(): 'reload' | number {
    const lacks = (w: Weapon): boolean => w.ammo < w.size && w.rest > 0;
    if (this.next) return 0;
    if (lacks(this.hand)) return this.hand.canReload ? 'reload' : 0;
    return this.slot(this.others.find(lacks));
  }

  /**
   * Taugt eine andere besser für ein Ziel in dieser Entfernung? Liefert ihre Ziffer, sonst 0 (für den Autopiloten; `big`: es ist
   * ein Brocken, der viel aushält). Zu einer leeren greift er nie, und mitten im Gefecht lieber zu einer anderen, als eine leere
   * zu laden.
   */
  better(d: number, big: boolean): number {
    if (this.next) return 0;
    const { g, hand } = this;
    const crowd = (within: number): number => g.enemies.filter((e) => e.state !== S_DYING && Math.hypot(e.x - g.x, e.z - g.z) < within).length;
    // (die in der Hand hat einen Vorsprung, sonst wechselte er ständig hin und her)
    let best: Weapon | undefined,
      most = hand.ammo > 0 ? hand.suits(d, big, crowd) + 0.3 + (g.core ? CHARGED : 0) : d < 9 ? 0 : 9;
    for (const w of this.others) {
      const k = w.ammo > 1 ? w.suits(d, big, crowd) + (this.charges.of(w) ? CHARGED : 0) : 0;
      if (k <= most) continue;
      most = k;
      best = w;
    }
    return this.slot(best);
  }
}
