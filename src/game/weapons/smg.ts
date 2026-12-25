// Die Maschinenpistole: Dauerfeuer. Eine Kugel tut wenig, aber es kommen dreizehn in der Sekunde, und wen eine trifft, der kommt
// nicht zum Zielen: Wer die Garbe über eine Gruppe zieht, hält sie nieder. Das ist es, was die anderen nicht können – die
// Pistole fällt einen nach dem anderen, die Flinte schafft Platz vor den Füßen.
//
// Kurze Feuerstöße sitzen; wer den Abzug festhält, dem wandert sie aus (heat). Ist das Magazin leer, wechselt er es von selbst.
//
// Wie sie aussieht, steht in art/waffen/wespe-ablauf.ts; auf den Schirm bringt sie hud/smg.ts. Die Kugeln fliegen durch
// dieselbe Trefferprüfung wie jede andere (Gun.ray).
import type { Sorte } from '../../art/waffen/munition';
import { AUSWURF_ORT, MITTE, SCHUESSE, WESPE, type Zug } from '../../art/waffen/wespe-ablauf';
import type { RGB } from '../../gfx/renderer';
import * as sound from '../../klang/mp';
import { blow, dry, mag } from '../../klang/pistole';
import { S_DYING } from '../common';
import type { V3 } from '../entities';
import type { Game } from '../game';
import type { Ammo } from './ammo';
import type { Weapon } from './belt';
import { foe, strike } from './blow';
import type { Casings } from './casings';

export const SMG = { name: 'WESPE 9', mag: 32, sort: 'neun' as Sorte };
/** Der Gardist trägt zwei: das Magazin der anderen kommt mit */
export const SPARE = SMG.mag;
const DAMAGE = 2.5;
/** Zeit (s) von Schuss zu Schuss */
const GAP = 0.075;
/** So lange (s) kommt nicht zum Zielen, wen eine trifft */
const PIN = 0.28;
/** Streuung (rad, zur Mitte hin dichter): die ersten sitzen, im Dauerfeuer wandert sie aus – so viel je Schuss, so viel erholt sich je Sekunde */
const SPREAD = 0.014,
  WILD = 0.07,
  HEAT = 0.075,
  CALM = 2.4;
const EAGER = 0.12;
const FLASH: RGB = [1, 0.86, 0.5];
/** So viele Schüsse sind eine Garbe: danach hört man sie im Raum nachhallen */
const BURST = 4;
const BLOW = 3,
  BLOW_PAUSE = 0.56,
  BLOW_DAZE = 0.55;

/** Die Mündung im Raum der Kamera, passend zum gezeichneten Lauf (Brennweite der Welt: 120 / tan 30°) */
const DEPTH = 0.6;
const MUZZLE: V3 = [(MITTE[0] / 207.85) * DEPTH, (-MITTE[1] / 207.85) * DEPTH, DEPTH];

type Beat = [number, (w: Smg) => void];
const play =
  <A extends unknown[]>(f: (k: Parameters<typeof sound.shot>[0], ...a: A) => void, ...a: A): Beat[1] =>
  (w) =>
    w.g.sfx.play(f, ...a);
const eject = (w: Smg): void => w.cases.eject(AUSWURF_ORT, 'small');
const fill = (w: Smg): void => w.fill();
const oldMag: Beat = [0.42, (w) => w.cases.drop('long', [10, -40, 44], -0.2, -1.6, 0.25)];

/** Was während einer Bewegung wann geschieht (s) */
const BEATS: Partial<Record<Zug, Beat[]>> = {
  schuss: [[0.02, eject]],
  schussB: [[0.02, eject]],
  schussC: [[0.02, eject]],
  ziehen: [[0.09, play(sound.twirl)], [0.37, play(mag, 2)], [0.52, play(sound.bolt, 0)], [0.595, play(sound.bolt, 1)]],
  laden: [[0.14, play(mag, 0)], oldMag, [0.57, play(mag, 1)], [0.64, play(mag, 2)], [0.66, fill]],
  ladenLeer: [[0.14, play(mag, 0)], oldMag, [0.57, play(mag, 1)], [0.64, play(mag, 2)], [0.91, play(sound.bolt, 0)], [0.985, play(sound.bolt, 1)], [0.99, fill]],
  hieb: [[0.09, play(blow, 0)], [0.18, (w) => strike(w.g, BLOW, BLOW_DAZE)]],
};
/** Ab hier (s) darf wieder geschossen werden, auch wenn die Bewegung noch ausklingt (weg: gar nicht) */
const FREE: Partial<Record<Zug, number>> = { ziehen: 0.68, her: 0.17, weg: 99, hieb: 0.42, laden: 0.94, ladenLeer: 1.18 };

export class Smg implements Weapon {
  readonly name = SMG.name;
  readonly sort = SMG.sort;
  readonly size = SMG.mag;
  /** seit so vielen Kills hat er sie (−1: noch nicht) */
  since = -1;
  ammo = 0;
  /** ihre Bewegung und wie lange schon (s) */
  clip: Zug = 'ruhe';
  t = 0;
  /** Zeit seit dem letzten Schuss (s), abgegebene Schüsse */
  shotT = 9;
  shots = 0;
  /** 0..1: so weit ist die Garbe schon ausgewandert */
  heat = 0;
  /** Schüsse, seit er den Abzug hält */
  private burst = 0;
  private cool = 0;
  private held = false;
  /** > 0: eben geklickt, der Schuss steht noch aus */
  private eager = 0;
  /** Er hatte sie noch nie in der Hand: dann wirbelt er sie einmal um den Finger, wie der Gardist */
  private fresh = false;

  constructor(
    readonly g: Game,
    private readonly store: Ammo,
    readonly cases: Casings,
  ) {}

  /** Er hat sie: geladen, und ein Magazin dazu */
  give(): void {
    if (this.owned) return;
    this.since = this.g.kills;
    this.ammo = SMG.mag;
    this.store.stock[this.sort] += SPARE;
    this.fresh = true;
  }

  /** Eine Etage höher */
  inherit({ since, ammo, shots }: Smg): void {
    Object.assign(this, { since, ammo, shots });
  }

  get owned(): boolean {
    return this.since >= 0;
  }

  get rest(): number {
    return this.store.stock[this.sort];
  }

  /** Gut auf mittlere Entfernung, wenn es viele sind – oder einer, der viel aushält */
  suits(d: number, big: boolean, crowd: (within: number) => number): number {
    return d < 11 && (big || crowd(9) > 1) ? 0.8 : 0.4;
  }

  get free(): boolean {
    return this.t >= (FREE[this.clip] ?? 0);
  }

  get loading(): boolean {
    return this.clip === 'laden' || this.clip === 'ladenLeer';
  }

  /** Wie weit das Nachladen ist (0..1) */
  get loaded(): number {
    return this.loading ? Math.min(1, this.t / FREE[this.clip]!) : 1;
  }

  /** So voll wird ihr Magazin, wenn er jetzt lädt */
  get next(): number {
    return Math.min(SMG.mag, this.ammo + this.rest);
  }

  get canReload(): boolean {
    return !this.loading && this.free && this.next > this.ammo;
  }

  private start(clip: Zug, t = 0): void {
    this.clip = clip;
    this.t = t;
  }

  stow(): void {
    this.release();
    this.start('weg', this.loading ? 0.05 : 0);
  }

  get stowed(): boolean {
    return this.clip === 'weg' && this.t >= WESPE.ablauf.weg.ende;
  }

  draw(): void {
    this.held = false;
    this.start(this.fresh ? 'ziehen' : 'her');
    this.fresh = false;
  }

  update(dt: number, fire: boolean, reload: boolean): void {
    // (nie mehr als einen Schuss im Rückstand: sonst käme nach einem Ruckler eine Salve)
    this.cool = Math.max(this.cool - dt, -dt);
    this.eager = fire && !this.held ? EAGER : Math.max(0, this.eager - dt);
    const wants = fire || this.eager > 0;
    const shoots = wants && this.ammo > 0 && this.free && this.cool <= 0;
    if (shoots) this.shoot();
    else if (this.canReload && (reload || (this.ammo === 0 && this.shotT > 0.16))) this.start(this.ammo > 0 ? 'laden' : 'ladenLeer');
    else if (fire && this.ammo + this.rest === 0 && this.free && this.cool <= 0) this.empty();
    if (!wants || this.ammo === 0) this.release();
    this.held = fire;
  }

  /** Der Abzug ist los: hinter einer Garbe her rollt der Hall durch den Raum */
  private release(): void {
    if (this.burst >= BURST) this.g.sfx.play(sound.tail);
    this.burst = 0;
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
    this.t += dt;
    this.shotT += dt;
    if (this.shotT > GAP * 1.5) this.heat = Math.max(0, this.heat - dt * CALM);
    for (const [at, act] of BEATS[this.clip] ?? []) if (at >= was && at < this.t) act(this);
    if (this.clip !== 'ruhe' && this.clip !== 'weg' && this.t >= WESPE.ablauf[this.clip].ende) this.start('ruhe');
  }

  /** Das volle Magazin sitzt */
  fill(): void {
    this.ammo += this.store.load(this.sort, SMG.mag - this.ammo);
  }

  private shoot(): void {
    const g = this.g;
    const { heavy } = g.perks;
    this.eager = 0;
    this.cool += GAP * (heavy ? 1.12 : 1);
    this.ammo--;
    this.shots++;
    this.burst++;
    this.shotT = 0;
    this.start(SCHUESSE[this.shots % SCHUESSE.length]);
    const off = (Math.random() + Math.random() - 1) * (SPREAD + WILD * this.heat * this.heat);
    this.heat = Math.min(1, this.heat + HEAT);
    const hit = g.gun.ray(g.yaw + off, FLASH, null, MUZZLE, false, DAMAGE * (1 + 0.3 * heavy));
    if (hit && hit.state !== S_DYING) g.brood.stun(hit, PIN);
    // (Gun trägt das Licht vor der Mündung – und daran hören die Posten den Schuss)
    g.gun.muzzle = 1;
    g.gun.muzzleLat = MUZZLE[0];
    g.shake = Math.min(0.9, g.shake + 0.24);
    g.sfx.play(sound.shot, this.ammo);
  }
}
