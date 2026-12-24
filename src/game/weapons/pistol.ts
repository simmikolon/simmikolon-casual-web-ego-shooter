// Die Pistole: Standardwaffe des Turms. Halbautomatisch – wer klickt, schießt so schnell, wie er drückt; wer die Taste
// hält, schießt ruhig weiter. Acht Schuss, dann bleibt der Schlitten hinten stehen, und das Magazin wird gewechselt
// (von selbst, oder vorher mit R bzw. rechts geklickt). Was hineinkommt, gibt der Vorrat her (ammo.ts). Ist auch der leer,
// klickt es nur noch – und wer dann jemanden dicht vor sich hat, schlägt mit ihr zu.
//
// Findet man eine zweite (pair), liegt sie in der linken Hand. Dann schießen beide im Wechsel, fast doppelt so schnell, dafür
// streut es mehr. Jede hat ihr eigenes Magazin und lädt für sich: ist eine leer, schießt die andere weiter.
//
// Was eine Waffe gerade tut (clip, t), steht in Piece; wie es aussieht, in art/waffen/adler-ablauf.ts und adler-doppel.ts; auf
// den Schirm bringt es hud/pistol.ts. Die Kugel selbst fliegt durch dieselbe Trefferprüfung wie bei der MG (Gun.ray).
import type { Zug } from '../../art/waffen/adler-ablauf';
import { HAND, type Seite } from '../../art/waffen/adler-doppel';
import type { Sorte } from '../../art/waffen/munition';
import { S_DYING } from '../common';
import type { Enemy, V3 } from '../entities';
import type { Game } from '../game';
import type { RGB } from '../../gfx/renderer';
import * as sound from '../../klang/pistole';
import type { Ammo } from './ammo';
import { Casings } from './casings';

export const PISTOL = { name: 'ADLER .50', mag: 8, sort: 'fuenfzig' as Sorte };
const DAMAGE = 5;
/** Pause (s) zwischen zwei Schüssen: höchstens so schnell geklickt, so ruhig bei gehaltener Taste */
const CLICK = 0.17,
  HOLD = 0.3;
/** ... und mit zweien, von der einen zur anderen */
const CLICK2 = 0.1,
  HOLD2 = 0.17;
/** Wer kurz vor der Zeit klickt, dessen Schuss kommt trotzdem */
const EAGER = 0.14;
/** Wucht: > 1 wirft zurück und lässt taumeln (Gun.ray) */
const KICK = 1.5;
/** Streuung (rad): der erste Schuss sitzt, schnelles Feuer verzieht – und wer zwei hält, zielt mit keiner so genau */
const SPREAD = 0.004,
  SPREAD2 = 0.009,
  WILD = 0.034;
const FLASH: RGB = [1, 0.82, 0.42];
/** Der Schlag mit der leeren Waffe: Schaden, Reichweite (von Rand zu Rand), Pause (s) – und wie lange er benommen macht */
const BLOW = 3,
  BLOW_REACH = 1.15,
  BLOW_PAUSE = 0.52,
  BLOW_DAZE = 0.55;

/** Die Mündung im Raum der Kamera, passend zum gezeichneten Lauf (Brennweite der Welt: 120 / tan 30°) */
const DEPTH = 0.6;
const muzzle = (side: Seite): V3 => [(HAND[side].muendung[0] / 207.85) * DEPTH, (-HAND[side].muendung[1] / 207.85) * DEPTH, DEPTH];
const MUZZLE: Record<Seite, V3> = { 1: muzzle(1), [-1]: muzzle(-1) };

/** Eine der Waffen in der Hand */
export class Piece {
  /** Schuss in ihr */
  ammo = PISTOL.mag;
  /** ihre Bewegung und wie lange schon (s; < 0: sie wartet noch darauf) */
  clip: Zug = 'ruhe';
  t = 0;
  /** Zeit seit ihrem letzten Schuss (s) */
  since = 9;
  cool = 0;

  constructor(readonly side: Seite) {}

  start(clip: Zug, wait = 0): void {
    this.clip = clip;
    this.t = -wait;
  }

  /** Darf sie wieder schießen, auch wenn die Bewegung noch ausklingt? */
  get free(): boolean {
    return this.t >= (FREE[this.clip] ?? 0);
  }

  get reloading(): boolean {
    return RELOADS.includes(this.clip);
  }

  /** Wie weit das Nachladen ist (0..1) */
  get loaded(): number {
    return this.reloading ? Math.max(0, Math.min(1, this.t / FREE[this.clip]!)) : 1;
  }

  /** Bewegungen, in die niemand hineinlädt */
  get busy(): boolean {
    return this.reloading || this.clip === 'ziehen' || this.clip === 'heben' || this.clip === 'hieb';
  }

  /** Bei diesen hilft die linke Hand: solange kann sie keine zweite halten */
  get helped(): boolean {
    return this.clip === 'ziehen' || this.clip === 'laden' || this.clip === 'ladenLeer';
  }
}

type Beat = [number, (w: Pistol, p: Piece) => void];
const play =
  <A extends unknown[]>(f: (k: Parameters<typeof sound.shot>[0], ...a: A) => void, ...a: A) =>
  (w: Pistol): void =>
    w.g.sfx.play(f, ...a);
const oldMag = (w: Pistol, { side }: Piece): void => w.cases.drop('mag', [13 * side, -40, 44], -0.2 * side, -1.6, 0.25);
const eject = (w: Pistol, { side }: Piece): void => w.cases.eject(HAND[side].auswurf);
const fill = (w: Pistol, p: Piece): void => void (p.ammo += w.store.load(PISTOL.sort, w.next(p) - p.ammo));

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
  hieb: [[0.09, play(sound.blow, 0)], [0.18, (w) => w.strike()]],
};
const RELOADS: readonly Zug[] = ['laden', 'ladenLeer', 'wechsel', 'wechselLeer'];
/** Ab hier (s) darf wieder geschossen werden, auch wenn die Bewegung noch ausklingt */
const FREE: Partial<Record<Zug, number>> = { ziehen: 0.66, heben: 0.46, laden: 0.92, ladenLeer: 1.16, wechsel: 0.92, wechselLeer: 0.95, hieb: 0.4 };
/** Laden beide zugleich, folgt die zweite so viel später (s): man hört und sieht beide */
const AFTER = 0.09;

export class Pistol {
  readonly right = new Piece(1);
  left: Piece | null = null;
  /** abgegebene Schüsse (die Anzeige wählt danach das Mündungsfeuer) */
  shots = 0;
  /** Zahl für die Balance (?sim): seit so vielen Kills hat er zwei (−1: noch nicht) */
  paired = -1;
  readonly cases: Casings;
  /** Pause bis zum nächsten Schuss, gleich aus welcher */
  private cool = 0;
  /** 0..1: so sehr hat schnelles Feuer sie schon hochgerissen */
  private wild = 0;
  private held = false;
  /** > 0: eben geklickt, der Schuss steht noch aus */
  private eager = 0;
  /** Diese war zuletzt dran */
  private last: Seite = -1;

  constructor(
    readonly g: Game,
    readonly store: Ammo,
  ) {
    this.cases = new Casings(g);
    this.right.start('ziehen');
  }

  /** Eine Etage höher: was in den Händen liegt und in den Magazinen steckt, bleibt */
  inherit(prev: Pistol): void {
    this.shots = prev.shots;
    this.paired = prev.paired;
    if (prev.left) this.left = new Piece(-1);
    for (const p of this.guns) {
      p.ammo = (p.side > 0 ? prev.right : prev.left!).ammo;
      p.clip = p.ammo > 0 ? 'ruhe' : 'leer';
    }
  }

  /** Die zweite, für die linke Hand (geladen). `both`: man hält sie schon, wenn es losgeht – dann kommen beide zusammen hoch. */
  pair(both = false): void {
    if (this.left) return;
    this.paired = this.g.kills;
    this.left = new Piece(-1);
    this.left.start('heben', both ? AFTER : 0);
    if (both) this.right.start('heben');
  }

  /** Was er in Händen hält, die rechte zuerst */
  get guns(): Piece[] {
    return this.left ? [this.right, this.left] : [this.right];
  }

  /** Schuss in allen zusammen */
  get ammo(): number {
    return this.right.ammo + (this.left?.ammo ?? 0);
  }

  /** Patronen im Vorrat, ohne die Magazine */
  get rest(): number {
    return this.store.stock[PISTOL.sort];
  }

  /** So voll wird ihr Magazin, wenn er jetzt lädt (reicht es nicht für beide, bekommt die rechte zuerst) */
  next(p: Piece): number {
    const first = p.side < 0 && this.right.reloading ? PISTOL.mag - this.right.ammo : 0;
    return Math.min(PISTOL.mag, p.ammo + Math.max(0, this.rest - first));
  }

  /** Fehlt etwas in ihrem Magazin, gibt es Nachschub, und ist die Hand frei? */
  private fillable(p: Piece): boolean {
    return !p.busy && this.next(p) > p.ammo;
  }

  get canReload(): boolean {
    return this.guns.some((p) => this.fillable(p));
  }

  private reload(p: Piece, wait = 0): void {
    if (this.left) p.start(p.ammo > 0 ? 'wechsel' : 'wechselLeer', wait);
    else p.start(p.ammo > 0 ? 'laden' : 'ladenLeer');
  }

  /** Welche als nächste schießt: abwechselnd – oder die, die kann */
  private get turn(): Piece | null {
    const can = this.guns.filter((p) => p.free && p.ammo > 0 && p.cool <= 0);
    return can.find((p) => p.side !== this.last) ?? can[0] ?? null;
  }

  /** Der Abzug, einmal je Bild, solange der Spieler lebt */
  update(dt: number, fire: boolean, reload: boolean): void {
    const { guns } = this;
    this.cool -= dt;
    for (const p of guns) p.cool -= dt;
    this.wild = Math.max(0, this.wild - dt * 2.6);
    this.eager = fire && !this.held ? EAGER : Math.max(0, this.eager - dt);
    const next = this.turn;
    // (schießen beide, geht es auch bei gehaltener Taste schneller)
    const both = guns.length > 1 && guns.every((p) => p.free && p.ammo > 0);
    const slow = both ? HOLD2 - CLICK2 : HOLD - CLICK;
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
    if (this.foe()) {
      p.start('hieb');
      this.cool = BLOW_PAUSE;
    } else if (!this.held) {
      p.start('klick');
      this.g.sfx.play(sound.dry);
    } else return;
    this.last = p.side;
  }

  /** Wen ein Schlag jetzt träfe: der Nächste vor ihm */
  private foe(): Enemy | null {
    const g = this.g;
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    let best: Enemy | null = null,
      near = BLOW_REACH;
    for (const e of g.enemies) {
      if (e.state === S_DYING || Math.abs(e.y - g.y) > 0.9) continue;
      const dx = e.x - g.x,
        dz = e.z - g.z;
      const d = Math.hypot(dx, dz) || 0.01;
      const gap = d - e.def.radius;
      if (gap >= near || (dx * fx + dz * fz) / d < 0.6 || !g.arena.los(g.x, g.z, e.x, e.z, g.arena.shot)) continue;
      near = gap;
      best = e;
    }
    return best;
  }

  /** Der Schlag trifft. Laut ist er nicht: Posten nebenan hören ihn nicht. */
  strike(): void {
    const g = this.g;
    const e = this.foe();
    if (!e) return;
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    g.sfx.play(sound.blow, 1);
    g.shake = Math.min(1.7, g.shake + 0.45);
    g.damage(e, BLOW + g.perks.heavy, fx * 2.2, fz * 2.2, e.x - fx * e.def.radius, e.y + e.def.h * 0.8, e.z - fz * e.def.radius, true);
    if (e.state !== S_DYING) g.brood.stun(e, BLOW_DAZE);
  }

  /** Jedes Bild, auch wenn der Spieler fällt: die Bewegungen laufen weiter, Hülsen fallen */
  settle(dt: number): void {
    for (const p of this.guns) {
      // (die zweite kommt erst, wenn die linke Hand nichts mehr an der ersten zu tun hat)
      if (p.clip === 'heben' && p.t <= 0 && this.right.helped) continue;
      const was = p.t;
      p.t += dt;
      p.since += dt;
      for (const [at, act] of BEATS[p.clip] ?? []) if (at >= was && at < p.t) act(this, p);
      if (p.t >= HAND[p.side].art.ablauf[p.clip].ende && p.clip !== 'ruhe' && p.clip !== 'leer') {
        // (ruhig weiterzählen: wer leer geschossen ist, lädt gleich nach)
        p.clip = p.ammo > 0 ? 'ruhe' : 'leer';
      }
    }
    this.cases.update(dt);
  }

  private shoot(p: Piece, both: boolean): void {
    const g = this.g;
    const heavy = g.perks.heavy ? 1.2 : 1;
    p.cool = CLICK * heavy;
    this.cool = (both ? CLICK2 : CLICK) * heavy;
    this.last = p.side;
    p.ammo--;
    this.shots++;
    p.since = 0;
    p.start(p.ammo > 0 ? 'schuss' : 'letzter');
    const off = (Math.random() - 0.5) * 2 * ((this.left ? SPREAD2 : SPREAD) + WILD * this.wild * this.wild);
    this.wild = Math.min(1, this.wild + 0.34);
    const from = MUZZLE[p.side];
    g.gun.ray(g.yaw + off, FLASH, null, from, true, DAMAGE + g.perks.heavy, 40, KICK);
    // (Gun trägt das Licht vor der Mündung – und daran hören die Posten den Schuss)
    g.gun.muzzle = 1;
    g.gun.muzzleLat = from[0];
    g.shake = Math.min(1.7, g.shake + 0.5);
    g.sfx.play(sound.shot);
  }
}
