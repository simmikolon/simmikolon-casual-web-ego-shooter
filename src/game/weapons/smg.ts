// Die Maschinenpistole: Dauerfeuer. Eine Kugel tut wenig, aber es kommen dreizehn in der Sekunde, und wen eine trifft, der kommt
// nicht zum Zielen: Wer die Garbe über eine Gruppe zieht, hält sie nieder. Das ist es, was die anderen nicht können – die
// Pistole fällt einen nach dem anderen, die Flinte schafft Platz vor den Füßen.
//
// Kurze Feuerstöße sitzen; wer den Abzug festhält, dem wandert sie aus (heat). Ist das Magazin leer, wechselt er es von selbst.
//
// Findet man eine zweite (twin), hat jede Hand eine. Sie schießen im Wechsel, zusammen gut anderthalbmal so schnell, streuen aber
// mehr: Keine Hand stützt mehr. Jede hat ihr eigenes Magazin. Wer nachlädt und dabei weiterfeuert, lädt nur die leerere, die
// andere hält drauf – wer das kann, dessen Garbe reißt nicht ab.
//
// In der Gruft leiht ihm der Rausch die zweite, auf Zeit (lend).
//
// Was jede gerade tut, steht in piece.ts; wie es aussieht, in art/waffen/wespe-ablauf.ts und wespe-doppel.ts; auf den Schirm
// bringt es hud/smg.ts. Die Kugeln fliegen durch dieselbe Trefferprüfung wie jede andere (Gun.ray).
import type { Seite } from '../../art/waffen/doppel';
import type { Sorte } from '../../art/waffen/munition';
import { SCHUESSE, type Zug } from '../../art/waffen/wespe-ablauf';
import { griffVon } from '../../art/waffen/wespe-doppel';
import type { RGB } from '../../gfx/renderer';
import * as sound from '../../klang/mp';
import { blow, dry, mag } from '../../klang/pistole';
import { S_DYING } from '../common';
import type { V3 } from '../entities';
import type { Game } from '../game';
import type { Ammo } from './ammo';
import type { Terms } from './arsenal';
import type { Weapon } from './belt';
import { foe, strike } from './blow';
import type { Casings } from './casings';
import { type Moves, Piece, turnOf } from './piece';
import { type Caliber, Chamber } from './shot';

export const SMG = { name: 'WESPE 9', mag: 32, sort: 'neun' as Sorte };
/** Der Gardist trägt zwei und hat Magazine genug: eines kommt mit */
export const SPARE = SMG.mag;
const DAMAGE = 2.5;
/** Zeit (s) von Schuss zu Schuss – und mit zweien, von der einen zur anderen */
const GAP = 0.075,
  GAP2 = 0.0475;
/** So lange (s) kommt nicht zum Zielen, wen eine trifft */
const PIN = 0.28;
/** Streuung (rad, zur Mitte hin dichter): die ersten sitzen, im Dauerfeuer wandert sie aus – so viel je Schuss, so viel erholt sich je Sekunde */
const SPREAD = 0.014,
  SPREAD2 = 0.03,
  WILD = 0.07,
  HEAT = 0.075,
  HEAT2 = 0.05,
  CALM = 2.4;
const EAGER = 0.12;
const FLASH: RGB = [1, 0.86, 0.5];
/** Mit einem Kern zündet jede vierte Kugel */
const CALIBER: Caliber = {
  power: 0.25,
  chill: 0.55,
  jumps: 2,
  zap: 1.2,
  blast: [1.25, 1.5, 3],
  pull: 0.75,
  split: { off: [0.055], dmg: 0.6 },
  saws: [0],
  blade: { dmg: 1.4, cuts: 3, size: 0.65 },
};
/** So viel schneller wirbelt er eine, die ihm nur der Rausch leiht */
const LENT = 1.7;
/** So viele Schüsse sind eine Garbe: danach hört man sie im Raum nachhallen */
const BURST = 4;
const BLOW = 3,
  BLOW_PAUSE = 0.56,
  BLOW_DAZE = 0.55;
/** Ist das Magazin leer, lädt er nach so viel Zeit (s) von selbst; laden beide zugleich, folgt die zweite so viel später */
const SPENT = 0.16,
  AFTER = 0.09;
/** So lange (s) nach dem letzten Schuss greift er wieder mit beiden Händen zu, wenn die zweite weg ist */
const REGRIP = 0.3;
/** So viel später (s) als die erste wirbelt die zweite – und so lange nach der letzten Kugel, wenn die Welle geschafft ist */
const LATE = 0.05,
  PROUD = 0.7;

/** Die Mündung im Raum der Kamera, passend zum gezeichneten Lauf (Brennweite der Welt: 120 / tan 30°) */
const DEPTH = 0.6;
const muzzle = (side: Seite, both: boolean): V3 => {
  const [x, y] = griffVon(side, both).muendung;
  return [(x / 207.85) * DEPTH, (-y / 207.85) * DEPTH, DEPTH];
};
const MUZZLE = { both: muzzle(1, true), 1: muzzle(1, false), [-1]: muzzle(-1, false) };

type Held = Piece<Zug>;
type Beat = [number, (w: Smg, p: Held) => void];
const play =
  <A extends unknown[]>(f: (k: Parameters<typeof sound.shot>[0], ...a: A) => void, ...a: A): Beat[1] =>
  (w) =>
    w.g.sfx.play(f, ...a);
// (die der linken springen gerade hoch: sonst flögen sie einem quer durchs Bild)
const eject: Beat[1] = (w, { side }) => w.cases.eject(griffVon(side, w.both).auswurf, 'small', side > 0 ? 1 : -0.5);
const fill: Beat[1] = (w, p) => w.fill(p);
const oldMag: Beat[1] = (w, { side }) => w.cases.drop('long', [(w.both ? 10 : 17) * side, -40, 44], -0.2 * side, -1.6, 0.25);

/** Was während einer Bewegung wann geschieht (s) */
const BEATS: Partial<Record<Zug, Beat[]>> = {
  schuss: [[0.02, eject]],
  schussB: [[0.02, eject]],
  schussC: [[0.02, eject]],
  ziehen: [[0.09, play(sound.twirl)], [0.37, play(mag, 2)], [0.52, play(sound.bolt, 0)], [0.595, play(sound.bolt, 1)]],
  heben: [[0.12, play(sound.twirl)], [0.43, play(mag, 2)]],
  frei: [[0.14, play(sound.twirl)], [0.45, play(mag, 2)]],
  kuer: [[0.12, play(sound.twirl)], [0.38, play(sound.twirl)], [0.67, play(mag, 2)]],
  laden: [[0.14, play(mag, 0)], [0.42, oldMag], [0.57, play(mag, 1)], [0.64, play(mag, 2)], [0.66, fill]],
  ladenLeer: [[0.14, play(mag, 0)], [0.42, oldMag], [0.57, play(mag, 1)], [0.64, play(mag, 2)], [0.91, play(sound.bolt, 0)], [0.985, play(sound.bolt, 1)], [0.99, fill]],
  wechsel: [[0.1, play(mag, 0)], [0.33, oldMag], [0.54, play(mag, 1)], [0.6, play(mag, 2)], [0.62, fill]],
  wechselLeer: [[0.1, play(mag, 0)], [0.33, oldMag], [0.52, play(mag, 1)], [0.57, play(mag, 2)], [0.64, play(sound.bolt, 0)], [0.86, play(sound.bolt, 1)], [0.87, fill]],
  hieb: [[0.09, play(blow, 0)], [0.18, (w) => strike(w.g, BLOW, BLOW_DAZE)]],
};
const MOVES: Moves<Zug> = {
  mag: SMG.mag,
  // (weg: gar nicht)
  free: { ziehen: 0.68, heben: 0.48, frei: 0.5, her: 0.17, weg: 99, hieb: 0.42, laden: 0.94, ladenLeer: 1.18, wechsel: 0.94, wechselLeer: 0.97 },
  loads: ['laden', 'ladenLeer', 'wechsel', 'wechselLeer'],
  busy: ['ziehen', 'heben', 'frei', 'her', 'weg', 'hieb'],
};

export class Smg implements Weapon {
  readonly name = SMG.name;
  readonly sort = SMG.sort;
  /** seit so vielen Kills hat er sie, seit so vielen zwei (−1: noch nicht) */
  since = -1;
  paired = -1;
  readonly right: Held = new Piece<Zug>(1, MOVES, 'ruhe');
  left: Held | null = null;
  /** Beide Hände sind an der rechten: solange er nur eine hat – und bis die linke dort fertig ist */
  both = true;
  /** abgegebene Schüsse */
  shots = 0;
  /** 0..1: so weit ist die Garbe schon ausgewandert */
  heat = 0;
  /** Schüsse, seit er den Abzug hält */
  private burst = 0;
  /** Pause bis zum nächsten Schuss, gleich aus welcher */
  private cool = 0;
  private held = false;
  /** > 0: eben geklickt, der Schuss steht noch aus */
  private eager = 0;
  /** Diese war zuletzt dran */
  private last: Seite = -1;
  /** Er hatte sie noch nie in der Hand: dann wirbelt er sie einmal um den Finger, wie der Gardist */
  private fresh = false;
  /** Die Welle ist geschafft: dann dürfen beide noch einmal wirbeln, sobald sie ruhig liegen */
  private proud = false;
  private calm = true;
  private readonly chamber: Chamber;

  constructor(
    readonly g: Game,
    private readonly store: Ammo,
    readonly cases: Casings,
    private readonly terms: Terms,
  ) {
    this.chamber = new Chamber(g, CALIBER, FLASH);
  }

  /** Er hat sie, oder noch eine dazu: geladen, und ein Magazin dabei */
  give(): void {
    if (this.twin) return;
    this.store.stock[this.sort] += SPARE;
    if (!this.owned) {
      this.since = this.g.kills;
      this.fresh = true;
      return;
    }
    this.paired = this.g.kills;
    this.left = new Piece<Zug>(-1, MOVES, 'ruhe');
  }

  /** Im Rausch hat er eine zweite in der linken Hand, geladen; kühlt er ab, steckt er sie weg und stützt wieder die erste. */
  private lend(): void {
    const { twin } = this.terms;
    if (twin === null) return;
    const { left, right } = this;
    const leaving = left?.clip === 'weg';
    if (twin && (!left || leaving)) {
      // (hält er die erste noch mit beiden Händen, lässt er sie erst los: settle)
      this.left = new Piece<Zug>(-1, MOVES, 'ruhe');
      if (!this.both) this.left.start('heben');
    } else if (!twin && left && this.both) this.left = null;
    else if (!twin && left && !leaving) left.start('weg', left.reloading ? -0.05 : 0);
    else if (leaving && this.ended(left)) this.left = null;
    else if (!left && !this.both && right.clip === 'ruhe' && right.since > REGRIP) {
      this.both = true;
      right.start('her');
    }
  }

  /** Eine Etage höher */
  inherit({ since, paired, shots, right, left }: Smg): void {
    Object.assign(this, { since, paired, shots, both: !left });
    this.right.ammo = right.ammo;
    if (!left) return;
    this.left = new Piece<Zug>(-1, MOVES, 'ruhe');
    this.left.ammo = left.ammo;
  }

  get owned(): boolean {
    return this.since >= 0;
  }

  get twin(): boolean {
    return this.left !== null;
  }

  /** Was er in Händen hält, die rechte zuerst */
  get guns(): Held[] {
    return this.both || !this.left ? [this.right] : [this.right, this.left];
  }

  /** Schuss in allen zusammen */
  get ammo(): number {
    return this.owned ? this.right.ammo + (this.left?.ammo ?? 0) : 0;
  }

  get size(): number {
    return this.twin ? 2 * SMG.mag : SMG.mag;
  }

  get rest(): number {
    return this.store.stock[this.sort];
  }

  /** Gut auf mittlere Entfernung, wenn es viele sind – oder einer, der viel aushält */
  suits(d: number, big: boolean, crowd: (within: number) => number): number {
    return d < 11 && (big || crowd(9) > 1) ? 0.8 : 0.4;
  }

  /** So voll wird ihr Magazin, wenn er jetzt lädt (reicht es nicht für beide, bekommt die rechte zuerst) */
  next(p: Held): number {
    return p.next(this.rest, p.side < 0 ? this.right : null);
  }

  /** Fehlt etwas in ihrem Magazin, gibt es Nachschub, und ist die Hand frei? */
  private fillable(p: Held): boolean {
    return !p.busy && this.next(p) > p.ammo;
  }

  get canReload(): boolean {
    return this.guns.some((p) => this.fillable(p));
  }

  stow(): void {
    this.release();
    for (const p of this.guns) p.start('weg', p.reloading ? -0.05 : 0);
  }

  get stowed(): boolean {
    return this.guns.every((p) => p.clip === 'weg' && this.ended(p));
  }

  private ended(p: Held): boolean {
    return p.t >= griffVon(p.side, this.both).art.ablauf[p.clip].ende;
  }

  get loading(): boolean {
    return this.guns.every((p) => p.reloading);
  }

  draw(): void {
    const { twin } = this.terms;
    if (twin === false) this.left = null;
    else if (twin) this.left ??= new Piece<Zug>(-1, MOVES, 'ruhe');
    // (kommt die zweite dazu, während sie im Holster stecken, wirbeln beide auf dem Weg heraus)
    const fresh = this.fresh || (this.both && this.twin);
    this.both = !this.twin;
    this.held = this.fresh = false;
    this.guns.forEach((p, i) => p.start(!fresh ? 'her' : this.both ? 'ziehen' : 'heben', i * LATE));
  }

  update(dt: number, fire: boolean, reload: boolean): void {
    this.lend();
    const { guns } = this;
    // (nie mehr als einen Schuss im Rückstand: sonst käme nach einem Ruckler eine Salve)
    this.cool = Math.max(this.cool - dt, -dt);
    for (const p of guns) p.cool -= dt;
    this.eager = fire && !this.held ? EAGER : Math.max(0, this.eager - dt);
    const wants = fire || this.eager > 0;
    const next = wants && this.cool <= 0 ? turnOf(guns, this.last) : null;
    if (next) this.shoot(next, guns.length > 1 && guns.every((p) => p.free && p.ammo > 0));
    let wait = 0;
    for (const p of this.due(fire, reload)) {
      if (p === next) continue;
      if (this.both) p.start(p.ammo > 0 ? 'laden' : 'ladenLeer');
      else p.start(p.ammo > 0 ? 'wechsel' : 'wechselLeer', wait);
      wait = AFTER;
    }
    if (fire && this.ammo + this.rest === 0 && this.cool <= 0) this.empty();
    if (!wants || guns.every((p) => p.ammo === 0)) this.release();
    this.held = fire;
  }

  /** Welche jetzt laden: von selbst, was leer ist; auf Wunsch alle – wer dabei weiterfeuert, lädt nur eine, und zwar die leerere */
  private due(fire: boolean, reload: boolean): Held[] {
    const { guns } = this;
    const can = guns.filter((p) => this.fillable(p));
    const spent = can.filter((p) => p.ammo === 0 && p.since > SPENT);
    if (!reload || spent.length) return spent;
    if (!fire || guns.length < 2) return can;
    return guns.some((p) => p.reloading) ? [] : can.sort((a, b) => a.ammo - b.ammo).slice(0, 1);
  }

  /** Der Abzug ist los: hinter einer Garbe her rollt der Hall durch den Raum */
  private release(): void {
    if (this.burst >= BURST) this.g.sfx.play(sound.tail);
    this.burst = 0;
  }

  /** Nichts mehr da: zuschlagen, wenn einer nah genug steht – sonst klickt es nur (einmal je Druck) */
  private empty(): void {
    const idle = this.guns.filter((p) => p.free);
    const p = idle.find((q) => q.side !== this.last) ?? idle[0];
    if (!p) return;
    if (foe(this.g)) {
      p.start('hieb');
      this.cool = BLOW_PAUSE;
    } else if (!this.held) {
      p.start('klick');
      this.g.sfx.play(dry);
    } else return;
    this.last = p.side;
  }

  settle(dt: number): void {
    const { right, left } = this;
    // die zweite ist da: Sobald die linke Hand an der ersten nichts mehr zu tun hat, lässt sie los – und beide wirbeln
    if (left && this.both && !right.busy) {
      this.both = false;
      right.start('frei');
      left.start('heben', LATE);
    }
    if (Math.min(right.since, left?.since ?? 9) > GAP * 1.5) this.heat = Math.max(0, this.heat - dt * CALM);
    for (const p of this.guns) {
      const was = p.t;
      p.t += dt * (p.reloading ? this.terms.loads : this.terms.twin !== null && (p.clip === 'heben' || p.clip === 'frei') ? LENT : 1);
      p.since += dt;
      for (const [at, act] of BEATS[p.clip] ?? []) if (at >= was && at < p.t) act(this, p);
      if (p.clip !== 'ruhe' && p.clip !== 'weg' && this.ended(p)) p.start('ruhe');
    }
    this.show();
  }

  /** Alle liegen: mit einer in jeder Hand lässt er es sich nicht nehmen */
  private show(): void {
    const calm = this.g.director.resting;
    if (calm !== this.calm) this.proud = calm && !this.both;
    this.calm = calm;
    // (hat ihm der Rausch die zweite wieder genommen, wirbelt er nicht)
    if (this.both) this.proud = false;
    if (!this.proud || !this.guns.every((p) => p.clip === 'ruhe' && p.since > PROUD)) return;
    this.proud = false;
    this.guns.forEach((p, i) => p.start('kuer', i * LATE));
  }

  /** Das volle Magazin sitzt */
  fill(p: Held): void {
    p.ammo += this.store.load(this.sort, this.next(p) - p.ammo);
  }

  /** `duo`: es feuern gerade beide */
  private shoot(p: Held, duo: boolean): void {
    const g = this.g;
    const { heavy } = g.perks;
    const { pace, pins, through, damage } = this.terms;
    const slow = (heavy ? 1.12 : 1) / pace;
    this.eager = 0;
    p.cool = GAP * slow;
    this.cool += (duo ? GAP2 : GAP) * slow;
    this.last = p.side;
    p.ammo--;
    this.shots++;
    this.burst++;
    p.since = 0;
    // (jede geht ihre drei Bilder für sich durch)
    p.start(SCHUESSE[p.ammo % SCHUESSE.length]);
    const off = (Math.random() + Math.random() - 1) * ((this.both ? SPREAD : SPREAD2) + WILD * this.heat * this.heat);
    this.heat = Math.min(1, this.heat + (duo ? HEAT2 : HEAT));
    const from = MUZZLE[this.both ? 'both' : p.side];
    const shot = this.chamber.next();
    const hit = shot.bullet(g.yaw + off, from, { dmg: DAMAGE * damage[this.sort] * (1 + 0.3 * heavy), range: 40, kick: 1, pierce: through, through });
    if (pins && hit && hit.state !== S_DYING) g.brood.stun(hit, PIN);
    shot.bang(from, 'wespe', 0.24, 0.9, 0.55, this.both ? 0 : p.side);
    g.sfx.play(sound.shot, p.ammo, p.side);
  }
}
