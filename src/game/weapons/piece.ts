// Eine Waffe in einer Hand, wenn es sie für beide gibt: was sie gerade tut und wie viel in ihr steckt. Pistole (pistol.ts) und
// Maschinenpistole (smg.ts) haben davon eine oder zwei; was sie damit anstellen, steht dort.
import type { Seite } from '../../art/waffen/doppel';

/** Was man über die Bewegungen einer Waffe wissen muss */
export interface Moves<Z extends string> {
  /** Schuss in einem Magazin */
  mag: number;
  /** ab hier (s) darf wieder geschossen werden, auch wenn die Bewegung noch ausklingt */
  free: Partial<Record<Z, number>>;
  /** in diesen lädt sie – und in diese lädt niemand hinein */
  loads: readonly Z[];
  busy: readonly Z[];
}

export class Piece<Z extends string> {
  /** Schuss in ihr */
  ammo: number;
  /** so lange (s) läuft ihre Bewegung (clip) schon; < 0: sie wartet noch darauf */
  t = 0;
  /** Zeit seit ihrem letzten Schuss (s) */
  since = 9;
  cool = 0;

  constructor(
    readonly side: Seite,
    private readonly moves: Moves<Z>,
    public clip: Z,
  ) {
    this.ammo = moves.mag;
  }

  start(clip: Z, wait = 0): void {
    this.clip = clip;
    this.t = -wait;
  }

  /** Darf sie wieder schießen? */
  get free(): boolean {
    return this.t >= (this.moves.free[this.clip] ?? 0);
  }

  get reloading(): boolean {
    return this.moves.loads.includes(this.clip);
  }

  /** Wie weit das Nachladen ist (0..1) */
  get loaded(): number {
    return this.reloading ? Math.max(0, Math.min(1, this.t / this.moves.free[this.clip]!)) : 1;
  }

  get busy(): boolean {
    return this.reloading || this.moves.busy.includes(this.clip);
  }

  /** So voll wird ihr Magazin, wenn er jetzt lädt; `first`: die andere, wenn sie zuerst bekommt */
  next(rest: number, first: Piece<Z> | null): number {
    const { mag } = this.moves;
    const taken = first?.reloading ? mag - first.ammo : 0;
    return Math.min(mag, this.ammo + Math.max(0, rest - taken));
  }
}

/** Welche als nächste schießt: abwechselnd – oder die, die kann. `last`: diese war zuletzt dran. */
export function turnOf<Z extends string>(guns: readonly Piece<Z>[], last: Seite): Piece<Z> | null {
  const can = guns.filter((p) => p.free && p.ammo > 0 && p.cool <= 0);
  return can.find((p) => p.side !== last) ?? can[0] ?? null;
}
