// Die Pistole: Standardwaffe des Turms. Halbautomatisch – wer klickt, schießt so schnell, wie er drückt; wer die Taste
// hält, schießt ruhig weiter. Acht Schuss, dann bleibt der Schlitten hinten stehen, und das Magazin wird gewechselt
// (von selbst, oder vorher mit R bzw. rechts geklickt). Was hineinkommt, gibt der Vorrat her (ammo.ts). Ist auch der leer,
// klickt es nur noch – und wer dann jemanden dicht vor sich hat, schlägt mit ihr zu.
//
// Welche Bewegung gerade läuft (clip, t), steht hier; wie sie aussieht, in art/waffen/adler-ablauf.ts; auf den Schirm
// bringt sie hud/pistol.ts. Die Kugel selbst fliegt durch dieselbe Trefferprüfung wie bei der MG (Gun.ray).
import { ADLER, AUSWURF_ORT, MUENDUNG_BILD, type Zug } from '../../art/waffen/adler-ablauf';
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
/** Wer kurz vor der Zeit klickt, dessen Schuss kommt trotzdem */
const EAGER = 0.14;
/** Wucht: > 1 wirft zurück und lässt taumeln (Gun.ray) */
const KICK = 1.5;
/** Streuung (rad): der erste Schuss sitzt, schnelles Feuer verzieht */
const SPREAD = 0.004,
  WILD = 0.034;
const FLASH: RGB = [1, 0.82, 0.42];
/** Der Schlag mit der leeren Waffe: Schaden, Reichweite (von Rand zu Rand), Pause (s) – und wie lange er benommen macht */
const BLOW = 3,
  BLOW_REACH = 1.15,
  BLOW_PAUSE = 0.52,
  BLOW_DAZE = 0.55;

/** Die Mündung im Raum der Kamera, passend zum gezeichneten Lauf (Brennweite der Welt: 120 / tan 30°) */
const DEPTH = 0.6;
const MUZZLE: V3 = [(MUENDUNG_BILD[0] / 207.85) * DEPTH, (-MUENDUNG_BILD[1] / 207.85) * DEPTH, DEPTH];

type Beat = [number, (p: Pistol) => void];
const play =
  <A extends unknown[]>(f: (k: Parameters<typeof sound.shot>[0], ...a: A) => void, ...a: A) =>
  (p: Pistol): void =>
    p.g.sfx.play(f, ...a);
const oldMag = (p: Pistol): void => p.cases.drop('mag', [13, -40, 44], -0.2, -1.6, 0.25);
const eject = (p: Pistol): void => p.cases.eject(AUSWURF_ORT);
const fill = (p: Pistol): void => void (p.ammo += p.store.load(PISTOL.sort, PISTOL.mag - p.ammo));

/** Was während einer Bewegung wann geschieht (s) */
const BEATS: Partial<Record<Zug, Beat[]>> = {
  // (die Hülse springt, wenn der Schlitten hinten ist)
  schuss: [[0.03, eject]],
  letzter: [[0.03, eject]],
  ziehen: [[0.31, play(sound.slide, 0)], [0.46, play(sound.slide, 1)]],
  laden: [[0.13, play(sound.mag, 0)], [0.36, oldMag], [0.53, play(sound.mag, 1)], [0.6, play(sound.mag, 2)], [0.62, fill]],
  ladenLeer: [[0.13, play(sound.mag, 0)], [0.36, oldMag], [0.53, play(sound.mag, 1)], [0.6, play(sound.mag, 2)], [0.87, play(sound.slide, 0)], [0.955, play(sound.slide, 1)], [0.96, fill]],
  hieb: [[0.09, play(sound.blow, 0)], [0.18, (p) => p.strike()]],
};
/** Ab hier (s) darf wieder geschossen werden, auch wenn die Bewegung noch ausklingt */
const FREE: Partial<Record<Zug, number>> = { ziehen: 0.66, laden: 0.92, ladenLeer: 1.16, hieb: 0.4 };

export class Pistol {
  /** Schuss in der Waffe */
  ammo = PISTOL.mag;
  /** die laufende Bewegung und wie lange schon (s) */
  clip: Zug = 'ziehen';
  t = 0;
  /** abgegebene Schüsse (die Anzeige wählt danach das Mündungsfeuer), Zeit seit dem letzten (s) */
  shots = 0;
  since = 9;
  readonly cases: Casings;
  private cool = 0;
  /** 0..1: so sehr hat schnelles Feuer sie schon hochgerissen */
  private wild = 0;
  private held = false;
  /** > 0: eben geklickt, der Schuss steht noch aus */
  private eager = 0;

  constructor(
    readonly g: Game,
    readonly store: Ammo,
  ) {
    this.cases = new Casings(g);
  }

  /** Eine Etage höher: was im Magazin steckt, bleibt */
  inherit(prev: Pistol): void {
    this.ammo = prev.ammo;
    this.shots = prev.shots;
    this.clip = prev.ammo > 0 ? 'ruhe' : 'leer';
  }

  get reloading(): boolean {
    return this.clip === 'laden' || this.clip === 'ladenLeer';
  }

  /** Patronen im Vorrat, ohne das Magazin */
  get rest(): number {
    return this.store.stock[PISTOL.sort];
  }

  /** So voll wird das Magazin, wenn er jetzt lädt */
  get next(): number {
    return Math.min(PISTOL.mag, this.ammo + this.rest);
  }

  /** Fehlt etwas im Magazin, gibt es Nachschub, und sind die Hände frei? */
  get canReload(): boolean {
    return this.ammo < PISTOL.mag && this.rest > 0 && !this.reloading && this.clip !== 'ziehen' && this.clip !== 'hieb';
  }

  /** Wie weit das Nachladen ist (0..1) */
  get loaded(): number {
    return this.reloading ? Math.min(1, this.t / FREE[this.clip]!) : 1;
  }

  private start(clip: Zug): void {
    this.clip = clip;
    this.t = 0;
  }

  /** Der Abzug, einmal je Bild, solange der Spieler lebt */
  update(dt: number, fire: boolean, reload: boolean): void {
    const g = this.g;
    this.cool -= dt;
    this.wild = Math.max(0, this.wild - dt * 2.6);
    this.eager = fire && !this.held ? EAGER : Math.max(0, this.eager - dt);
    const heavy = g.perks.heavy ? 1.2 : 1;
    const free = this.t >= (FREE[this.clip] ?? 0);
    if (free && this.ammo > 0 && ((this.eager > 0 && this.cool <= 0) || (fire && this.held && this.cool <= CLICK - HOLD))) {
      this.eager = 0;
      this.cool = CLICK * heavy;
      this.shoot();
    } else if (this.canReload && (reload || (this.ammo === 0 && this.t > 0.26))) this.start(this.ammo > 0 ? 'laden' : 'ladenLeer');
    else if (free && fire && this.ammo === 0 && this.rest === 0 && this.cool <= 0 && this.t > 0.2) this.empty();
    this.held = fire;
  }

  /** Abgedrückt, und nichts ist mehr da: zuschlagen, wenn einer nah genug steht – sonst klickt es nur (einmal je Druck) */
  private empty(): void {
    if (this.foe()) {
      this.start('hieb');
      this.cool = BLOW_PAUSE;
    } else if (!this.held) {
      this.start('klick');
      this.g.sfx.play(sound.dry);
    }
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

  /** Jedes Bild, auch wenn der Spieler fällt: die Bewegung läuft weiter, Hülsen fallen */
  settle(dt: number): void {
    const was = this.t;
    this.t += dt;
    this.since += dt;
    for (const [at, act] of BEATS[this.clip] ?? []) if (at >= was && at < this.t) act(this);
    if (this.t >= ADLER.ablauf[this.clip].ende && this.clip !== 'ruhe' && this.clip !== 'leer') {
      // (ruhig weiterzählen: wer leer geschossen ist, lädt gleich nach)
      this.clip = this.ammo > 0 ? 'ruhe' : 'leer';
    }
    this.cases.update(dt);
  }

  private shoot(): void {
    const g = this.g;
    this.ammo--;
    this.shots++;
    this.since = 0;
    this.start(this.ammo > 0 ? 'schuss' : 'letzter');
    const off = (Math.random() - 0.5) * 2 * (SPREAD + WILD * this.wild * this.wild);
    this.wild = Math.min(1, this.wild + 0.34);
    g.gun.ray(g.yaw + off, FLASH, null, MUZZLE, true, DAMAGE + g.perks.heavy, 40, KICK);
    // (Gun trägt das Licht vor der Mündung – und daran hören die Posten den Schuss)
    g.gun.muzzle = 1;
    g.gun.muzzleLat = MUZZLE[0];
    g.shake = Math.min(1.7, g.shake + 0.5);
    g.sfx.play(sound.shot);
  }
}
