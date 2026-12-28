// Die Flinte, das Gegenstück zur Pistole: langsam, laut und kurz – aber wer davor steht, fliegt. Jeder Schuss ist ein Kegel aus
// Schrot, breit genug für mehrere auf einmal; ganz nah sitzen alle Körner in einem, auf Entfernung verlieren sie sich. Und
// wen der Druck aus der Mündung erfasst, der taumelt, ob getroffen oder nicht. Die Pistole fällt einen nach dem anderen, die
// Flinte schafft Platz.
//
// Nach jedem Schuss wird durchgeladen: der Vorderschaft läuft zurück, die rote Hülse springt heraus, und erst wenn er wieder vorn
// ist, geht der nächste. Geladen wird Patrone für Patrone, und wer zwischendurch abdrückt, schießt mit dem, was schon drin ist.
//
// Eine zweite in der linken Hand gibt es nicht. Wo der Rausch die anderen verdoppelt, schießt sie doppelt: Jedem Schuss folgt sofort
// noch einer, der keine Patrone kostet.
//
// Wie sie aussieht, steht in art/waffen/keiler-ablauf.ts; auf den Schirm bringt sie hud/shotgun.ts. Die Körner fliegen durch
// dieselbe Trefferprüfung wie jede Kugel (Gun.ray).
import { AUSWURF_ORT, KEILER, MITTE, type Zug } from '../../art/waffen/keiler-ablauf';
import type { Sorte } from '../../art/waffen/munition';
import type { RGB } from '../../gfx/renderer';
import * as sound from '../../klang/flinte';
import { blow, dry } from '../../klang/pistole';
import { S_DYING } from '../common';
import type { V3 } from '../entities';
import type { Game } from '../game';
import type { Ammo } from './ammo';
import type { Terms } from './arsenal';
import type { Weapon } from './belt';
import { before, foe, strike } from './blow';
import type { Casings } from './casings';
import { type Caliber, Chamber } from './shot';

export const SHOTGUN = { name: 'KEILER 12', mag: 6, sort: 'kaliber12' as Sorte };
/** So viele stecken im Halter am Kasten: die kommen mit, wenn man sie aufhebt */
export const HOLDER = 4;
const PELLETS = 12,
  DAMAGE = 2;
/** Streuung (rad, zur Mitte hin dichter) und wie weit das Schrot trägt */
const SPREAD = 0.19,
  RANGE = 18;
/** Der Druck vor der Mündung: so weit (von Rand zu Rand), so breit (Kosinus), so lange (s) taumelt man */
const BLAST = 2.7,
  BLAST_CONE = 0.82,
  BLAST_DAZE = 0.6;
/** Wucht: > 1 wirft zurück und lässt taumeln (Gun.ray) */
const KICK = 1.8;
const EAGER = 0.16;
const FLASH: RGB = [1, 0.66, 0.3];
/** Mit einem Kern zündet jeder Schuss, und zwar kräftig */
const CALIBER: Caliber = {
  power: 1,
  chill: 1.1,
  jumps: 7,
  zap: 3,
  blast: [2.7, 5, 8],
  pull: 1.35,
  split: { more: 1.6, wide: 1.4 },
  saws: [-0.17, 0, 0.17],
  blade: { dmg: 2.5, cuts: 5, size: 1.15 },
};
/** Doppelschuss: so viel später (s) kommt der zweite */
const AGAIN = 0.11;
/** Der Hieb mit der ganzen Flinte: schwerer als der mit der Pistole, und langsamer */
const BLOW = 5,
  BLOW_PAUSE = 0.66,
  BLOW_DAZE = 0.75;

/** Die Mündung im Raum der Kamera, passend zum gezeichneten Lauf (Brennweite der Welt: 120 / tan 30°) */
const DEPTH = 0.6;
const MUZZLE: V3 = [(MITTE[0] / 207.85) * DEPTH, (-MITTE[1] / 207.85) * DEPTH, DEPTH];

type Beat = [number, (w: Shotgun) => void];
const pump =
  (step: 0 | 1): Beat[1] =>
  (w) =>
    w.g.sfx.play(sound.pump, step);
const out = (w: Shotgun): void => w.eject();
const cock = (w: Shotgun): void => w.cock();

/** Was während einer Bewegung wann geschieht (s) */
const BEATS: Partial<Record<Zug, Beat[]>> = {
  schuss: [[0.21, pump(0)], [0.28, out], [0.37, pump(1)], [0.41, cock]],
  ziehen: [[0.27, pump(0)], [0.32, out], [0.42, pump(1)], [0.45, cock]],
  patrone: [[0.12, (w) => w.g.sfx.play(sound.shell, 0)], [0.185, (w) => w.push()]],
  fertigLeer: [[0.24, pump(0)], [0.38, pump(1)], [0.42, cock]],
  hieb: [[0.11, (w) => w.g.sfx.play(blow, 0)], [0.21, (w) => strike(w.g, BLOW, BLOW_DAZE)]],
};
/** Ab hier (s) darf wieder geschossen werden, auch wenn die Bewegung noch ausklingt (weg: gar nicht) */
const FREE: Partial<Record<Zug, number>> = { schuss: 0.5, ziehen: 0.52, her: 0.18, weg: 99, hieb: 0.48, laden: 99, patrone: 99, fertig: 0.18, fertigLeer: 0.5 };
const LOADS: readonly Zug[] = ['laden', 'patrone', 'fertig', 'fertigLeer'];

export class Shotgun implements Weapon {
  readonly name = SHOTGUN.name;
  readonly sort = SHOTGUN.sort;
  readonly size = SHOTGUN.mag;
  readonly twin = false;
  /** seit so vielen Kills hat er sie (−1: noch nicht) */
  since = -1;
  ammo = 0;
  /** ihre Bewegung und wie lange schon (s) */
  clip: Zug = 'ruhe';
  t = 0;
  /** Zeit seit dem letzten Schuss (s), abgegebene Schüsse */
  shotT = 9;
  /** ... und seit die letzte Patrone hineinkam */
  fillT = 9;
  shots = 0;
  /** Liegt eine Patrone im Lauf? Und steckt dort noch eine leere Hülse? */
  private cocked = false;
  private spent = false;
  private held = false;
  /** > 0: eben geklickt, der Schuss steht noch aus */
  private eager = 0;
  /** Beim Laden abgedrückt: nach dieser Patrone ist Schluss */
  private enough = false;
  private cool = 0;
  /** > 0: gleich kommt der zweite Schuss */
  private again = 0;
  private readonly chamber: Chamber;

  constructor(
    readonly g: Game,
    private readonly store: Ammo,
    private readonly cases: Casings,
    private readonly terms: Terms,
  ) {
    this.chamber = new Chamber(g, CALIBER, FLASH);
  }

  /** Er hat sie: geladen, der Halter am Kasten ist voll */
  give(): void {
    if (this.owned) return;
    this.since = this.g.kills;
    this.ammo = SHOTGUN.mag;
    this.store.stock[this.sort] += HOLDER;
  }

  /** Eine Etage höher */
  inherit(prev: Shotgun): void {
    const { since, ammo, shots, spent } = prev;
    Object.assign(this, { since, ammo, shots, spent, cocked: prev.cocked });
  }

  get owned(): boolean {
    return this.since >= 0;
  }

  get rest(): number {
    return this.store.stock[this.sort];
  }

  /** Für die Nähe, wenn es eng wird – oder ein Brocken vor ihm steht */
  suits(d: number, big: boolean, crowd: (within: number) => number): number {
    return big || crowd(4.5) > 2 ? (d < 4 ? 1 : d < 5.5 ? 0.5 : 0.1) : 0.1;
  }

  get free(): boolean {
    return this.t >= (FREE[this.clip] ?? 0);
  }

  get loading(): boolean {
    return LOADS.includes(this.clip);
  }

  private get room(): boolean {
    return this.ammo < SHOTGUN.mag && this.rest > 0;
  }

  get canReload(): boolean {
    return this.room && !this.loading;
  }

  private start(clip: Zug, t = 0): void {
    this.clip = clip;
    this.t = t;
  }

  stow(): void {
    this.again = 0;
    // (aus dem Laden heraus ist sie schon halb unten)
    this.start('weg', this.loading ? 0.05 : 0);
  }

  get stowed(): boolean {
    return this.clip === 'weg' && this.t >= KEILER.ablauf.weg.ende;
  }

  /** Hoch damit – und durchgeladen wird, wenn sie es nicht ist */
  draw(): void {
    this.held = false;
    this.start(this.cocked || this.ammo === 0 ? 'her' : 'ziehen');
  }

  update(dt: number, fire: boolean, reload: boolean): void {
    this.cool -= dt;
    if (this.again > 0 && (this.again -= dt) <= 0) {
      this.start('schuss');
      this.blast();
    }
    const press = fire && !this.held;
    this.eager = press ? EAGER : Math.max(0, this.eager - dt);
    if (this.loading && !this.free) {
      // wer beim Laden abdrückt, will schießen: sobald die Hand wieder am Schaft ist
      if (press) this.enough = true;
    } else if (this.free && this.cool <= 0) {
      const wants = this.eager > 0 || fire || this.enough;
      this.enough = false;
      if (this.ammo > 0 && !this.cocked) this.start('ziehen');
      else if (this.ammo > 0 && wants) this.shoot();
      else if (this.room && (reload || this.ammo === 0)) this.start('laden');
      else if (fire && this.ammo + this.rest === 0) this.empty();
    }
    this.held = fire;
  }

  /** Nichts mehr da: zuschlagen, wenn einer nah genug steht – sonst klickt es nur (einmal je Druck) */
  private empty(): void {
    if (foe(this.g)) {
      this.start('hieb');
      this.cool = BLOW_PAUSE;
    } else if (!this.held) {
      this.start('klick');
      this.g.sfx.play(dry);
    }
  }

  settle(dt: number): void {
    const was = this.t;
    this.t += dt * (this.loading ? this.terms.loads : this.clip === 'schuss' ? this.terms.pace : 1);
    this.shotT += dt;
    this.fillT += dt;
    for (const [at, act] of BEATS[this.clip] ?? []) if (at >= was && at < this.t) act(this);
    if (this.clip === 'ruhe' || this.clip === 'weg' || this.t < KEILER.ablauf[this.clip].ende) return;
    const more = this.room && !(this.enough && this.ammo > 0);
    if ((this.clip === 'laden' || this.clip === 'patrone') && more) this.start('patrone');
    else if (this.clip === 'laden' || this.clip === 'patrone') this.start(this.cocked ? 'fertig' : 'fertigLeer');
    else this.start('ruhe');
  }

  /** Eine Patrone steckt im Magazin */
  push(): void {
    this.ammo += this.store.load(this.sort, 1);
    this.fillT = 0;
    this.g.sfx.play(sound.shell, 1);
  }

  /** Der Vorderschaft ist hinten: heraus mit der leeren Hülse */
  eject(): void {
    if (!this.spent) return;
    this.spent = false;
    this.cases.eject(AUSWURF_ORT, 'shell');
  }

  /** ... und wieder vorn: die nächste liegt im Lauf */
  cock(): void {
    this.cocked = this.ammo > 0;
  }

  private shoot(): void {
    this.eager = 0;
    this.ammo--;
    this.shots++;
    this.cocked = false;
    this.spent = true;
    this.start('schuss');
    this.again = this.terms.twin ? AGAIN : 0;
    this.blast();
  }

  /** Was vorn herauskommt: das Schrot – und der Druck, der umwirft, wer dicht davor steht */
  private blast(): void {
    const g = this.g;
    const { pins, through, damage } = this.terms;
    this.shotT = 0;
    const dmg = DAMAGE * damage[this.sort] * (1 + 0.3 * g.perks.heavy);
    const shot = this.chamber.next();
    shot.cone(g.yaw, MUZZLE, PELLETS, SPREAD, { dmg, range: RANGE, kick: KICK, pierce: true, through });
    if (pins) for (const e of before(g, BLAST, BLAST_CONE)) if (e.state !== S_DYING) g.brood.stun(e, BLAST_DAZE);
    shot.bang(MUZZLE, 'keiler', 0.8, 1.8, 3.2);
    g.sfx.play(sound.shot);
  }
}
