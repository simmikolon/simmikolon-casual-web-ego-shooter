// Die Pistole: Mit ihr fängt man an, im Turm wie in der Gruft. Halbautomatisch – wer klickt, schießt so schnell, wie er drückt; wer die Taste
// hält, schießt ruhig weiter. Acht Schuss, dann bleibt der Schlitten hinten stehen, und das Magazin wird gewechselt
// (von selbst, oder vorher mit R bzw. rechts geklickt). Was hineinkommt, gibt der Vorrat her (ammo.ts). Ist auch der leer,
// klickt es nur noch – und wer dann jemanden dicht vor sich hat, schlägt mit ihr zu.
//
// Findet man eine zweite (pair), liegt sie in der linken Hand – in der Gruft leiht sie der Rausch, auf Zeit (lend). Dann schießen beide im Wechsel, fast doppelt so schnell, dafür
// streut es mehr. Jede hat ihr eigenes Magazin und lädt für sich: ist eine leer, schießt die andere weiter.
//
// Was eine Waffe gerade tut (clip, t), steht in piece.ts; wie es aussieht, in art/waffen/adler-ablauf.ts und adler-doppel.ts; auf
// den Schirm bringt es hud/pistol.ts. Die Kugel selbst fliegt durch dieselbe Trefferprüfung wie bei der MG (Gun.ray).
import type { Zug } from '../../art/waffen/adler-ablauf';
import { HAND } from '../../art/waffen/adler-doppel';
import type { Seite } from '../../art/waffen/doppel';
import type { Sorte } from '../../art/waffen/munition';
import type { V3 } from '../entities';
import type { Game } from '../game';
import type { RGB } from '../../gfx/renderer';
import * as sound from '../../klang/pistole';
import type { Ammo } from './ammo';
import type { Terms } from './arsenal';
import type { Weapon } from './belt';
import { foe, strike } from './blow';
import type { Casings } from './casings';
import { type Moves, Piece, turnOf } from './piece';
import { type Caliber, Chamber } from './shot';

export const PISTOL = { name: 'ADLER .50', mag: 8, sort: 'fuenfzig' as Sorte };
const DAMAGE = 5;
/** Wer kurz vor der Zeit klickt, dessen Schuss kommt trotzdem */
const EAGER = 0.14;
/** Wucht: > 1 wirft zurück und lässt taumeln (Gun.ray) */
const KICK = 1.5;
/** Streuung (rad): der erste Schuss sitzt, schnelles Feuer verzieht – und wer zwei hält, zielt mit keiner so genau */
const SPREAD = 0.004,
  SPREAD2 = 0.009,
  WILD = 0.034;
const FLASH: RGB = [1, 0.82, 0.42];
/** Mit einem Kern zündet jeder Schuss */
const CALIBER: Caliber = {
  power: 1,
  chill: 0.8,
  jumps: 3,
  zap: 2,
  blast: [1.8, 2, 5],
  pull: 1,
  split: { off: [-0.16, 0.16], dmg: 0.6 },
  saws: [0],
  blade: { dmg: 3, cuts: 3, size: 1 },
};
/** Der Schlag mit der leeren Waffe: Schaden, Pause (s) – und wie lange er benommen macht */
const BLOW = 3,
  BLOW_PAUSE = 0.52,
  BLOW_DAZE = 0.55;

/** Die Mündung im Raum der Kamera, passend zum gezeichneten Lauf (Brennweite der Welt: 120 / tan 30°) */
const DEPTH = 0.6;
const muzzle = (side: Seite): V3 => [(HAND[side].muendung[0] / 207.85) * DEPTH, (-HAND[side].muendung[1] / 207.85) * DEPTH, DEPTH];
const MUZZLE: Record<Seite, V3> = { 1: muzzle(1), [-1]: muzzle(-1) };

/** Eine der Waffen in der Hand */
export type Gun = Piece<Zug>;
/** Bei diesen Bewegungen hilft die linke Hand: solange kann sie keine zweite halten */
const HELPED: readonly Zug[] = ['ziehen', 'laden', 'ladenLeer'];

type Beat = [number, (w: Pistol, p: Gun) => void];
const play =
  <A extends unknown[]>(f: (k: Parameters<typeof sound.shot>[0], ...a: A) => void, ...a: A) =>
  (w: Pistol): void =>
    w.g.sfx.play(f, ...a);
const oldMag = (w: Pistol, { side }: Gun): void => w.cases.drop('mag', [13 * side, -40, 44], -0.2 * side, -1.6, 0.25);
const eject = (w: Pistol, { side }: Gun): void => w.cases.eject(HAND[side].auswurf);
const fill = (w: Pistol, p: Gun): void => void (p.ammo += w.store.load(PISTOL.sort, w.next(p) - p.ammo));

/** Was während einer Bewegung wann geschieht (s) */
const BEATS: Partial<Record<Zug, Beat[]>> = {
  // (die Hülse springt, wenn der Schlitten hinten ist)
  schuss: [[0.03, eject]],
  letzter: [[0.03, eject]],
  ziehen: [[0.31, play(sound.slide, 0)], [0.46, play(sound.slide, 1)]],
  heben: [[0.335, play(sound.slide, 1)]],
  laden: [[0.13, play(sound.mag, 0)], [0.36, oldMag], [0.53, play(sound.mag, 1)], [0.6, play(sound.mag, 2)], [0.62, fill]],
  ladenLeer: [[0.13, play(sound.mag, 0)], [0.36, oldMag], [0.53, play(sound.mag, 1)], [0.6, play(sound.mag, 2)], [0.87, play(sound.slide, 0)], [0.955, play(sound.slide, 1)], [0.96, fill]],
  wechsel: [[0.1, play(sound.mag, 0)], [0.31, oldMag], [0.54, play(sound.mag, 1)], [0.6, play(sound.mag, 2)], [0.62, fill]],
  wechselLeer: [[0.1, play(sound.mag, 0)], [0.31, oldMag], [0.54, play(sound.mag, 1)], [0.6, play(sound.mag, 2)], [0.84, play(sound.slide, 1)], [0.845, fill]],
  hieb: [[0.09, play(sound.blow, 0)], [0.18, (w) => strike(w.g, BLOW, BLOW_DAZE)]],
};
const MOVES: Moves<Zug> = {
  mag: PISTOL.mag,
  // (weg: gar nicht)
  free: { ziehen: 0.66, heben: 0.46, her: 0.16, weg: 99, laden: 0.92, ladenLeer: 1.16, wechsel: 0.92, wechselLeer: 0.95, hieb: 0.4 },
  loads: ['laden', 'ladenLeer', 'wechsel', 'wechselLeer'],
  busy: ['ziehen', 'heben', 'her', 'weg', 'hieb'],
};
/** So viel schneller hebt er eine, die ihm nur der Rausch leiht: sie bleibt ja nicht lange */
const LENT = 1.5;
/** Laden beide zugleich, folgt die zweite so viel später (s): man hört und sieht beide */
const AFTER = 0.09;

export class Pistol implements Weapon {
  readonly name = PISTOL.name;
  readonly sort = PISTOL.sort;
  readonly owned = true;
  readonly right: Gun = new Piece<Zug>(1, MOVES, 'ziehen');
  left: Gun | null = null;
  /** abgegebene Schüsse (die Anzeige wählt danach das Mündungsfeuer) */
  shots = 0;
  /** Zahl für die Balance (?sim): seit so vielen Kills hat er zwei (−1: noch nicht) */
  paired = -1;
  /** Pause bis zum nächsten Schuss, gleich aus welcher */
  private cool = 0;
  /** 0..1: so sehr hat schnelles Feuer sie schon hochgerissen */
  private wild = 0;
  private held = false;
  /** > 0: eben geklickt, der Schuss steht noch aus */
  private eager = 0;
  /** Diese war zuletzt dran */
  private last: Seite = -1;

  private readonly chamber: Chamber;

  constructor(
    readonly g: Game,
    readonly store: Ammo,
    readonly cases: Casings,
    private readonly terms: Terms,
  ) {
    this.chamber = new Chamber(g, CALIBER, FLASH);
  }

  /** Eine Etage höher: was in den Händen liegt und in den Magazinen steckt, bleibt */
  inherit(prev: Pistol): void {
    this.shots = prev.shots;
    this.paired = prev.paired;
    if (prev.left) this.left = new Piece<Zug>(-1, MOVES, 'ruhe');
    for (const p of this.guns) {
      p.ammo = (p.side > 0 ? prev.right : prev.left!).ammo;
      p.clip = p.ammo > 0 ? 'ruhe' : 'leer';
    }
  }

  /**
   * Die zweite, für die linke Hand (geladen). `both`: man hält sie schon, wenn es losgeht – dann kommen beide zusammen hoch.
   * Steckt die erste gerade im Holster, kommt die zweite dazu und mit ihr heraus.
   */
  pair(both = false): void {
    if (this.left) return;
    this.paired = this.g.kills;
    this.left = new Piece<Zug>(-1, MOVES, 'weg');
    if (this.right.clip === 'weg') return void this.left.start('weg', -1);
    this.left.start('heben', both ? AFTER : 0);
    if (both) this.right.start('heben');
  }

  give(): void {
    this.pair();
  }

  /** Im Rausch liegt eine zweite in der linken Hand, geladen; kühlt er ab, steckt er sie wieder weg. */
  private lend(): void {
    const { twin } = this.terms;
    if (twin === null) return;
    const { left } = this;
    const leaving = left?.clip === 'weg';
    if (twin && (!left || leaving)) {
      this.left = null;
      this.pair();
    } else if (!twin && left && !leaving) left.start('weg', left.reloading ? -0.05 : 0);
    else if (leaving && left.t >= HAND[-1].art.ablauf.weg.ende) this.left = null;
  }

  /** Für alles gut, auf jede Entfernung */
  suits(): number {
    return 0.5;
  }

  /** Was er in Händen hält, die rechte zuerst */
  get guns(): Gun[] {
    return this.left ? [this.right, this.left] : [this.right];
  }

  get twin(): boolean {
    return this.left !== null;
  }

  /** Schuss in allen zusammen */
  get ammo(): number {
    return this.right.ammo + (this.left?.ammo ?? 0);
  }

  get size(): number {
    return PISTOL.mag * this.guns.length;
  }

  /** Patronen im Vorrat, ohne die Magazine */
  get rest(): number {
    return this.store.stock[PISTOL.sort];
  }

  /** So voll wird ihr Magazin, wenn er jetzt lädt (reicht es nicht für beide, bekommt die rechte zuerst) */
  next(p: Gun): number {
    return p.next(this.rest, p.side < 0 ? this.right : null);
  }

  /** Fehlt etwas in ihrem Magazin, gibt es Nachschub, und ist die Hand frei? */
  private fillable(p: Gun): boolean {
    return !p.busy && this.next(p) > p.ammo;
  }

  get canReload(): boolean {
    return this.guns.some((p) => this.fillable(p));
  }

  stow(): void {
    // (wer gerade lädt, hat sie schon halb unten; das Magazin bleibt, wie es war)
    for (const p of this.guns) p.start('weg', p.reloading ? -0.05 : 0);
  }

  get stowed(): boolean {
    return this.guns.every((p) => p.clip === 'weg' && p.t >= HAND[p.side].art.ablauf.weg.ende);
  }

  draw(): void {
    // (inzwischen kann der Rausch ein anderer sein)
    const { twin } = this.terms;
    if (twin === false) this.left = null;
    else if (twin) this.left ??= new Piece<Zug>(-1, MOVES, 'weg');
    this.held = false;
    this.guns.forEach((p, i) => p.start('her', i * 0.04));
  }

  private reload(p: Gun, wait = 0): void {
    if (this.left) p.start(p.ammo > 0 ? 'wechsel' : 'wechselLeer', wait);
    else p.start(p.ammo > 0 ? 'laden' : 'ladenLeer');
  }

  get loading(): boolean {
    return this.guns.every((p) => p.reloading);
  }

  /** Der Abzug, einmal je Bild, solange der Spieler lebt */
  update(dt: number, fire: boolean, reload: boolean): void {
    this.lend();
    const { guns } = this;
    const { trigger: T, pace } = this.terms;
    this.cool -= dt;
    for (const p of guns) p.cool -= dt;
    this.wild = Math.max(0, this.wild - dt * 2.6);
    this.eager = fire && !this.held ? EAGER : Math.max(0, this.eager - dt);
    const next = turnOf(guns, this.last);
    // (schießen beide, geht es auch bei gehaltener Taste schneller)
    const both = guns.length > 1 && guns.every((p) => p.free && p.ammo > 0);
    const slow = (both ? T.hold2 - T.click2 : T.hold - T.click) / pace;
    const shoots = next !== null && ((this.eager > 0 && this.cool <= 0) || (fire && this.held && this.cool <= -slow));
    if (shoots) {
      this.eager = 0;
      this.shoot(next, both);
    }
    // geladen wird auf Wunsch, was nicht voll ist – und von selbst, was leer ist
    let wait = 0;
    for (const p of guns) {
      if ((shoots && p === next) || !this.fillable(p) || !(reload || (p.ammo === 0 && p.t > 0.26))) continue;
      this.reload(p, wait);
      wait = AFTER;
    }
    if (fire && this.ammo + this.rest === 0 && this.cool <= 0) this.empty();
    this.held = fire;
  }

  /** Abgedrückt, und nichts ist mehr da: zuschlagen, wenn einer nah genug steht – sonst klickt es nur (einmal je Druck) */
  private empty(): void {
    const idle = this.guns.filter((p) => p.free && p.t > 0.2);
    const p = idle.find((q) => q.side !== this.last) ?? idle[0];
    if (!p) return;
    if (foe(this.g)) {
      p.start('hieb');
      this.cool = BLOW_PAUSE;
    } else if (!this.held) {
      p.start('klick');
      this.g.sfx.play(sound.dry);
    } else return;
    this.last = p.side;
  }

  /** Jedes Bild, auch wenn der Spieler fällt: die Bewegungen laufen weiter */
  settle(dt: number): void {
    for (const p of this.guns) {
      // (die zweite kommt erst, wenn die linke Hand nichts mehr an der ersten zu tun hat)
      if (p.clip === 'heben' && p.t <= 0 && HELPED.includes(this.right.clip)) continue;
      const was = p.t;
      p.t += dt * (p.reloading ? this.terms.loads : this.terms.twin !== null && p.clip === 'heben' ? LENT : 1);
      p.since += dt;
      for (const [at, act] of BEATS[p.clip] ?? []) if (at >= was && at < p.t) act(this, p);
      if (p.t >= HAND[p.side].art.ablauf[p.clip].ende && !['ruhe', 'leer', 'weg'].includes(p.clip)) {
        // (ruhig weiterzählen: wer leer geschossen ist, lädt gleich nach)
        p.clip = p.ammo > 0 ? 'ruhe' : 'leer';
      }
    }
  }

  private shoot(p: Gun, both: boolean): void {
    const g = this.g;
    const { trigger: T, pace, pins, through, damage } = this.terms;
    const slow = (g.perks.heavy ? 1.2 : 1) / pace;
    p.cool = T.click * slow;
    this.cool = (both ? T.click2 : T.click) * slow;
    this.last = p.side;
    p.ammo--;
    this.shots++;
    p.since = 0;
    p.start(p.ammo > 0 ? 'schuss' : 'letzter');
    const off = (Math.random() - 0.5) * 2 * ((this.left ? SPREAD2 : SPREAD) + WILD * this.wild * this.wild);
    this.wild = Math.min(1, this.wild + 0.34);
    const from = MUZZLE[p.side];
    const shot = this.chamber.next();
    shot.bullet(g.yaw + off, from, { dmg: DAMAGE * damage[this.sort] + g.perks.heavy, range: 40, kick: pins ? KICK : 1, pierce: true, through });
    shot.bang(from, 'adler', 0.5, 1.7, 1.5, this.left ? p.side : 0);
    g.sfx.play(sound.shot);
  }
}
