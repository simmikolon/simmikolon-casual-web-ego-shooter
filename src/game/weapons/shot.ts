// Ein Schuss mit geladenem Kern. Die Waffe bestimmt, wie geschossen wird, der Kern, was am Treffer geschieht – und zwar je Schuss,
// nicht je Kugel: Sonst löste eine Garbe fünfzig Kettenblitze in der Sekunde aus.
//
// Dafür hat jede Waffe eine Kammer (Chamber) mit ihrer Kernkraft. Jeder Schuss füllt sie um so viel, wie ihr Kaliber angibt
// (Caliber.power); ist sie voll, zündet er (live). Pistole und Flinte zünden jedes Mal, die Maschinenpistole mit jeder vierten
// Kugel. Was der Kern dann tut, steht unten in bullet (eine Kugel) und cone (eine Ladung Schrot); wie stark, im Kaliber.
//
// Welcher Kern in welche Waffe gehört, steht in charges.ts: Hierher kommt nur, was zu ihr passt. Ohne Kern – im Turm immer – ist
// ein Schuss nur eine Kugel. Sie fliegt durch Gun.ray wie jede andere, die Wirkung am Einschlag kommt aus Gun und cores.ts.
// Geister ruft kill() in Game: dafür genügt, dass der Kern geladen ist.
import type { RGB } from '../../gfx/renderer';
import * as sound from '../../klang/kern';
import { WHITE } from '../common';
import { type CoreKind, CORES } from '../data/arms';
import type { Enemy, V3 } from '../entities';
import type { Game } from '../game';
import type { FLARES } from './flare';
import type { Impact } from './gun';

/** Was eine Waffe aus ihren Kernen macht */
export interface Caliber {
  /** Kernkraft je Schuss: 1 = jeder zündet, 0,25 = jeder vierte */
  power: number;
  /** ... und was dann am Einschlag geschieht */
  effect: Impact;
  /** Splitter: Für jede dieser Abweichungen (rad) fliegt noch ein Splitter mit so viel vom Schaden */
  shards?: { off: readonly number[]; dmg: number };
}

/** Eine Kugel, wie die Waffe sie verschießt */
export interface Bullet {
  dmg: number;
  range: number;
  kick: number;
  pierce: boolean;
  through: boolean;
}

/** Splitter fliegen nicht weiter als so */
const SHARD_RANGE = 11;
/** Feuer trägt nicht so weit wie Schrot */
const FIRE_RANGE = 9;
/** Was mit einem Kern aus der Flinte schlägt, eine Flamme oder eisiger Atem: so weit vor ihm (m) quillt er auf, und so breit */
const GUST = [1, 1.8, 2.8, 4, 5.4, 7];
const GUST_WIDE = 0.16;

export class Chamber {
  private power = 0;

  constructor(
    private readonly g: Game,
    private readonly cal: Caliber,
    /** Farbe der Leuchtspur ohne Kern */
    private readonly flash: RGB,
  ) {}

  /** Der nächste Schuss: er trägt den Kern, der gerade geladen ist */
  next(): Shot {
    const { core } = this.g;
    this.power = core ? this.power + this.cal.power : 0;
    const live = this.power >= 1;
    if (live) this.power -= 1;
    return new Shot(this.g, this.cal, core, live, core ? CORES[core].col : this.flash);
  }
}

export class Shot {
  constructor(
    private readonly g: Game,
    private readonly cal: Caliber,
    readonly core: CoreKind | null,
    /** Zündet er? */
    readonly live: boolean,
    readonly col: RGB,
  ) {}

  private ray(a: number, core: CoreKind | null, from: V3, b: Bullet, dmg = b.dmg, range = b.range): Enemy | null {
    return this.g.gun.ray(a, this.col, core, from, b.pierce, dmg, range, b.kick, this.cal.effect, b.through);
  }

  /** Eine Kugel in Richtung a. Liefert, wen sie zuerst trifft. */
  bullet(a: number, from: V3, b: Bullet): Enemy | null {
    const { core, live, cal } = this;
    // (Splitter fliegen mit jeder Kugel, alles andere zündet)
    if (core !== 'split') return this.ray(a, live ? core : null, from, b);
    const { off, dmg } = cal.shards ?? { off: [], dmg: 0 };
    for (const o of off) this.ray(a + o, null, from, b, b.dmg * dmg, SHARD_RANGE);
    return this.ray(a, null, from, b);
  }

  /** Eine Ladung Schrot: so viele Körner in Richtung a, zur Mitte hin dichter. Brand und Frost trägt jedes. */
  cone(a: number, from: V3, pellets: number, spread: number, b: Bullet): void {
    const core = this.live ? this.core : null;
    const range = core === 'burn' ? FIRE_RANGE : b.range;
    for (let i = 0; i < pellets; i++) this.ray(a + (Math.random() + Math.random() - 1) * spread, core, from, b, b.dmg, range);
    if (core) this.gust(a, core === 'burn');
  }

  /** Man sieht, was vorn herauskommt: Flammen, die aufsteigen und innen weiß sind – oder Reif, der zu Boden sinkt */
  private gust(a: number, fire: boolean): void {
    const { g, col } = this;
    for (const d of GUST) {
      const at = a + (Math.random() - 0.5) * 2 * GUST_WIDE;
      const x = g.x + Math.cos(at) * d,
        z = g.z + Math.sin(at) * d;
      if (g.arena.isSolid(x, z)) return;
      const y = g.y + 0.5 + Math.random() * 0.15;
      g.parts.burst(x, y, z, 6, col, 1.4 + d * 0.25, fire ? 0.42 : 0.6, 0.05 + d * 0.008, fire ? 1.6 : -0.4);
      if (d < 3) g.parts.burst(x, y, z, 3, WHITE, 1.2, 0.2, 0.045, 0.6);
    }
  }

  /**
   * Der Schuss ist heraus: Licht vor der Mündung (daran hören ihn auch die Posten), der Ruck im Bild (`shake`, höchstens `most`)
   * und in den Gliedern (`push`, `side`: welche Hand, 0 = beide) – und was man vom Kern hört.
   */
  bang(from: V3, kind: keyof typeof FLARES, shake: number, most: number, push: number, side = 0): void {
    const { g } = this;
    g.gun.muzzle = 1;
    g.gun.muzzleLat = from[0];
    g.shake = Math.min(most, g.shake + shake);
    if (g.rules.feel) {
      g.feel.fire(push, side);
      g.flare.fire(kind, from[0]);
    }
    if (this.core && this.live) g.sfx.play(sound.core, this.core, this.cal.power);
  }
}
