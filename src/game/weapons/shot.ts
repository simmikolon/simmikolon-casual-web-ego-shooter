// Ein Schuss mit geladenem Kern. Die Waffe bestimmt, wie geschossen wird, der Kern, was am Treffer geschieht – und zwar je Schuss,
// nicht je Kugel: Sonst löste eine Ladung Schrot zwölf Explosionen aus und eine Garbe fünfzig in der Sekunde.
//
// Dafür hat jede Waffe eine Kammer (Chamber) mit ihrer Kernkraft. Jeder Schuss füllt sie um so viel, wie ihr Kaliber angibt
// (Caliber.power); ist sie voll, zündet er (live). Pistole und Flinte zünden jedes Mal, die Maschinenpistole mit jeder vierten
// Kugel. Was der Kern dann tut, steht unten in bullet (eine Kugel) und cone (eine Ladung Schrot); wie stark, im Kaliber.
//
// Ohne Kern – im Turm immer – ist ein Schuss nur eine Kugel. Die Kugel selbst fliegt durch Gun.ray wie jede andere, die Wirkung
// am Einschlag kommt aus cores.ts, vortex.ts und blades.ts. Geister ruft kill() in Game: dafür genügt, dass der Kern geladen ist.
import type { RGB } from '../../gfx/renderer';
import * as sound from '../../klang/kern';
import { BURN_TIME, S_DYING } from '../common';
import { type CoreKind, CORES } from '../data/arms';
import type { Enemy, V3 } from '../entities';
import type { Game } from '../game';
import type { Blank } from './blades';
import type { FLARES } from './flare';
import type { Impact } from './gun';

/** Was eine Waffe aus den Kernen macht */
export interface Caliber extends Impact {
  /** Kernkraft je Schuss: 1 = jeder zündet, 0,25 = jeder vierte */
  power: number;
  /** Splitter: Für jede dieser Abweichungen (rad) fliegt ein Splitter mit so viel vom Schaden – oder so viel mehr Schrot, so viel breiter */
  split: { off: readonly number[]; dmg: number } | { more: number; wide: number };
  /** Säge: Blätter in diesen Richtungen (rad) */
  saws: readonly number[];
  blade: Blank;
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
    return this.g.gun.ray(a, this.col, core, from, b.pierce, dmg, range, b.kick, this.cal, b.through);
  }

  /** Eine Kugel in Richtung a. Liefert, wen sie zuerst trifft. */
  bullet(a: number, from: V3, b: Bullet): Enemy | null {
    const { core, live, cal } = this;
    if (core === 'saw' && live) {
      // statt der Kugel ein Blatt
      this.saws(a, from);
      return null;
    }
    if (core === 'split' && 'off' in cal.split) {
      const { off, dmg } = cal.split;
      for (const o of off) this.ray(a + o, null, from, b, b.dmg * dmg, SHARD_RANGE);
    }
    const hit = this.ray(a, live && core !== 'split' ? core : null, from, b);
    // (was die übrigen Kugeln einer Garbe treffen, fängt wenigstens Feuer)
    if (core === 'burn' && !live && hit && hit.state !== S_DYING) hit.burn = Math.max(hit.burn, BURN_TIME * 0.5);
    return hit;
  }

  /** Eine Ladung Schrot: so viele Körner in Richtung a, zur Mitte hin dichter */
  cone(a: number, from: V3, pellets: number, spread: number, b: Bullet): void {
    const { g, core, live, cal } = this;
    if (core === 'split' && 'more' in cal.split) {
      pellets = Math.round(pellets * cal.split.more);
      spread *= cal.split.wide;
    }
    // Brand und Frost trägt jedes Korn, alles andere geht vom vordersten Treffer aus
    const each = live && (core === 'burn' || core === 'frost') ? core : null;
    let near: Enemy | null = null,
      best = 1e9;
    for (let i = 0; i < pellets; i++) {
      const hit = this.ray(a + (Math.random() + Math.random() - 1) * spread, each, from, b, b.dmg, core === 'burn' ? FIRE_RANGE : b.range);
      const d = hit ? Math.hypot(hit.x - g.x, hit.z - g.z) : 1e9;
      if (d >= best) continue;
      best = d;
      near = hit;
    }
    if (!live) return;
    if (core === 'saw') this.saws(a, from);
    else if (core === 'blast' || core === 'pull') {
      // (geht alles daneben, wirkt es dort, wohin er gezielt hat)
      if (!near) this.ray(a, core, from, b);
      else if (core === 'blast') g.explode(near.x, near.y + near.def.fly + near.def.h * 0.5, near.z, ...cal.blast);
      else g.vortices.open(near.x, near.z, cal.pull);
    } else if (core === 'arc' && near) g.cores.chain(near, near.y + near.def.fly + near.def.h * 0.5, cal.jumps, cal.zap);
  }

  private saws(a: number, from: V3): void {
    for (const o of this.cal.saws) this.g.blades.throw(a + o, from[0], this.cal.blade);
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
