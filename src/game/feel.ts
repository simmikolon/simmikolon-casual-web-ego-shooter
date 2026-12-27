// Was der Spieler am eigenen Leib spürt: Treffer stoßen den Kopf weg, Waffen schlagen zurück, der Boden bebt, nahe
// Explosionen drücken das Bild nach außen, und wer kaum noch Leben hat, sieht den Rand im Herzschlag dunkelrot werden.
//
// Von außen: Game und die Waffen melden, was geschieht (hit, block, fire, blast, ram); Picture ruft je Bild update und
// nimmt sich Kamera (view), Sichtfeld (zoom), Unschärfe (blur) und die Farben am Rand (hurt, side, low, pulse). Alle
// übrigen Erschütterungen laufen weiter über game.shake: das Beben hier folgt diesem Wert.
//
// Alles nur fürs Auge: Es steht neben der Partie, rechnet in der Zeit des Bildes und würfelt mit eigenem Zufall – die
// Partie läuft auf die Kommastelle gleich, ob jemand zusieht oder nicht. Der Blick neigt und hebt sich, aber er dreht
// sich nie: Geschossen wird immer dorthin, wo das Fadenkreuz steht. Welches Spiel das will, sagt rules.feel.
import type { Camera, RGB, SpriteBatch } from '../gfx/renderer';
import { angDiff, clamp, damp, mulberry32 } from '../core/util';
import { herz } from '../klang/herz';
import { LOW_HP } from './common';
import type { Game } from './game';
import { Particles } from './particles';

/** Höchstens so weit (Spielpixel, von 240) hebt oder senkt sich das Bild, so weit neigt es sich (Bogenmaß: am Rand sind das ebenso viele) */
const PITCH_MAX = 10,
  ROLL_MAX = 0.045;
/** ... so weit rückt der Kopf zur Seite und nach vorn (Schritt; er muss vor der Wand bleiben, an der man steht) ... */
const SHOVE_MAX = 0.12;
/** ... und so weit (Anteil) zieht sich das Sichtfeld zusammen: das Bild drückt nach außen */
const ZOOM_MAX = 0.1;
/** Feder, an der der Kopf hängt: nach einem Zwölftel einer Sekunde ist er am weitesten weg, nach drei Zehnteln steht er wieder */
const SPRING = 225,
  DRAG = 14;
/** Tempo, mit dem man die Feder anstoßen muss, damit sie um 1 ausschlägt */
const KICK = 29;
/** Beben: so viele Spielpixel bei game.shake = 1, und so schnell klingt es ab (1/s) */
const QUAKE = 1.4,
  QUAKE_FADE = 5;
/** So nah (Schritt) muss eine Explosion sein, damit sie einen erfasst; bis hierhin wirbelt sie Staub auf */
const BLAST_NEAR = 7,
  DUST_NEAR = 5;
/** So schnell verblasst der rote Rand nach einem Treffer (1/s) */
const HURT_FADE = 1.35;
const DUSTS: RGB[] = [
  [0.3, 0.27, 0.27],
  [0.22, 0.2, 0.22],
  [0.4, 0.34, 0.29],
];

/** Etwas, das nach einem Stoß zurückfedert */
class Spring {
  at = 0;
  private v = 0;

  constructor(private readonly most: number) {}

  /** Stößt es an: so weit schlägt es ungefähr aus. Viele Stöße zugleich schaukeln sich nicht auf. */
  kick(by: number): void {
    const top = this.most * KICK;
    this.v = clamp(this.v + by * KICK, -top, top);
  }

  step(h: number): void {
    this.v += (-SPRING * this.at - DRAG * this.v) * h;
    this.at = clamp(this.at + this.v * h, -this.most, this.most);
  }
}

export class Feel {
  /** Stärke von allem, was sich bewegt (Einstellung „Wackeln“): 0 = nichts, 1 = wie gedacht */
  amount = 1;
  /** 0..1: roter Rand nach einem Treffer */
  hurt = 0;
  /** ... woher er kam, im Bild: nach rechts, nach oben (= vorn) – und wie einseitig der Rand davon ist (0 = rundum gleich) */
  readonly side: [number, number, number] = [0, 0, 0];
  /** 0..1: so knapp steht es ums Leben (0 = über LOW_HP) */
  low = 0;
  /** 0..1: der Herzschlag dazu */
  pulse = 0;
  /** Unschärfe zum Rand hin (Anteil des Abstands zur Mitte) */
  blur = 0;

  private readonly pitch = new Spring(PITCH_MAX);
  private readonly roll = new Spring(ROLL_MAX);
  private readonly right = new Spring(SHOVE_MAX);
  private readonly ahead = new Spring(SHOVE_MAX);
  private readonly push = new Spring(ZOOM_MAX);
  private readonly springs = [this.pitch, this.roll, this.right, this.ahead, this.push];
  private quake = 0;
  private clock = 0;
  /** woher der letzte Treffer kam (Welt) */
  private from = 0;
  private struck = false;
  /** hurtFlash im letzten Bild: steigt er, ist etwas Neues geschehen */
  private flash = 0;
  private beat = 0;
  private readonly dust = new Particles();
  private readonly rng = mulberry32(77);

  constructor(private readonly g: Game) {}

  // ---------------------------------------------------------------- Was geschieht

  /** Ein Treffer aus dieser Richtung (Winkel in der Welt): der Kopf fliegt von ihm weg. */
  hit(dmg: number, from: number): void {
    if (!this.g.rules.feel) return;
    this.from = from;
    this.struck = true;
    this.jolt(Math.min(PITCH_MAX, 3.2 + dmg * 0.16), from);
  }

  /** ... und einer, den das Schutzsiegel fängt */
  block(from: number): void {
    if (this.g.rules.feel) this.jolt(3, from);
  }

  private jolt(px: number, from: number): void {
    const rel = angDiff(from, this.g.yaw);
    const front = Math.cos(rel),
      right = Math.sin(rel);
    // von vorn reißt es den Kopf in den Nacken, von hinten auf die Brust, von der Seite zur anderen Schulter
    this.pitch.kick(px * (Math.abs(front) > 0.3 ? front : 0.3));
    this.roll.kick(px * 0.0045 * right);
    this.right.kick(px * -0.009 * right);
    this.ahead.kick(px * -0.009 * front);
  }

  /** Rückstoß eines Schusses (Spielpixel); side = welche Hand (-1, 1; 0 = beide) */
  fire(px: number, side = 0): void {
    this.pitch.kick(px);
    this.roll.kick(px * 0.0016 * side);
    this.ahead.kick(px * -0.006);
  }

  /** Eine Explosion bei (x, z): je näher, desto mehr. power: 1 = Granate */
  blast(x: number, z: number, power = 1): void {
    const g = this.g;
    if (!g.rules.feel) return;
    const dx = g.x - x,
      dz = g.z - z;
    const d = Math.hypot(dx, dz);
    if (d >= BLAST_NEAR) return;
    const k = Math.pow(1 - d / BLAST_NEAR, 1.3) * power;
    this.push.kick(0.085 * k);
    this.pitch.kick(5 * k);
    this.blur = Math.max(this.blur, Math.min(0.08, 0.085 * k));
    if (d < DUST_NEAR && power >= 0.5) this.stir(d > 0.5 ? dx / d : 0, d > 0.5 ? dz / d : 0, k);
  }

  /** Ein Rammstoß: ein Ruck nach vorn, der Kopf nickt. weight: 0..1 */
  ram(weight: number): void {
    if (!this.g.rules.feel) return;
    this.ahead.kick(0.11 * weight);
    this.pitch.kick(-3.5 * weight);
    this.push.kick(0.045 * weight);
    this.blur = Math.max(this.blur, 0.06 * weight);
  }

  /** Staub und Splitt fliegen vor den Augen vorbei, fort von der Explosion */
  private stir(ax: number, az: number, k: number): void {
    const { g, rng } = this;
    // (im Zeitraffer sieht niemand zu, und er bliebe liegen)
    if (this.dust.n > 120) return;
    for (let i = Math.round(8 + 14 * Math.min(1, k)); i > 0; i--) {
      const a = g.yaw + (rng() - 0.5) * 1.5,
        d = 1.1 + rng() * 2.4;
      const v = 0.6 + rng() * 1.8 * k;
      this.dust.spawn(
        g.x + Math.cos(a) * d,
        g.y + 0.1 + rng() * 0.9,
        g.z + Math.sin(a) * d,
        ax * v + (rng() - 0.5) * 0.7,
        0.5 + rng() * 1.3,
        az * v + (rng() - 0.5) * 0.7,
        0.5 + rng() * 0.7,
        0.022 + rng() * 0.022,
        DUSTS[Math.floor(rng() * 3)],
        2.4,
        0,
      );
    }
  }

  // ---------------------------------------------------------------- Je Bild

  /** Einmal je Bild, in der Zeit des Bildes: auch während es beim Rammen stockt, federt der Kopf. */
  update(dt: number): void {
    const g = this.g;
    if (!g.rules.feel) return;
    this.clock += dt;
    for (let left = Math.min(dt, 0.1); left > 0; left -= 0.008) for (const s of this.springs) s.step(Math.min(left, 0.008));
    this.blur = Math.max(0, this.blur - dt * 0.32);
    this.quake = Math.max(g.shake, this.quake * Math.exp(-QUAKE_FADE * dt));
    this.dust.ground = g.parts.ground;
    this.dust.update(dt);

    // der rote Rand folgt hurtFlash und hält länger. Was keine Richtung hat (Glut, Flut, Galle), färbt ihn rundum
    this.hurt = Math.max(g.hurtFlash, this.hurt - dt * HURT_FADE, 0);
    if (this.struck) this.side[2] = 1;
    else if (g.hurtFlash > this.flash) this.side[2] = 0;
    this.flash = g.hurtFlash;
    this.struck = false;
    const rel = angDiff(this.from, g.yaw);
    this.side[0] = Math.sin(rel);
    this.side[1] = Math.cos(rel);

    // knapp am Tod: schon an der Schwelle deutlich, darunter mehr – und das Herz schlägt schneller
    const lack = 1 - g.hp / (g.maxHp * LOW_HP);
    const want = g.dead || lack < 0 ? 0 : 0.55 + 0.45 * lack;
    this.low = damp(this.low, want, want > this.low ? 7 : 2.5, dt);
    if (want === 0) {
      this.beat = 0;
      this.pulse = damp(this.pulse, 0, 6, dt);
      if (this.low < 0.01) this.low = 0;
      return;
    }
    const was = this.beat;
    this.beat += dt * (1.15 + 1.05 * lack);
    if (was === 0 || this.beat >= 1) {
      this.beat = this.beat >= 1 ? this.beat - 1 : 0.0001;
      g.sfx.play(herz(want));
    }
    // zwei Schläge: der zweite kommt gleich danach und schwächer
    const thump = (at: number): number => (this.beat < at ? 0 : Math.min(1, (this.beat - at) / 0.05) * Math.exp(-6.5 * Math.max(0, this.beat - at - 0.05)));
    this.pulse = Math.min(1, thump(0) + 0.6 * thump(0.27));
  }

  /** Sichtfeld: Faktor auf den Blickwinkel (unter 1 = das Bild drückt nach außen) */
  get zoom(): number {
    return 1 - this.push.at * this.amount;
  }

  /** Die Kamera des Spielers, durchgeschüttelt. In Ruhe ist es dieselbe. */
  view(cam: Camera): Camera {
    const k = this.amount;
    if (!this.g.rules.feel || k <= 0) return cam;
    // das Beben: zwei ungleiche Schwingungen je Achse, weich genug, dass man die Bewegung sieht statt eines Flimmerns
    const q = QUAKE * Math.pow(Math.min(2.5, this.quake), 1.3),
      t = this.clock;
    const pitch = clamp(this.pitch.at + q * (0.6 * Math.sin(t * 71) + 0.4 * Math.sin(t * 113 + 1.3)), -PITCH_MAX, PITCH_MAX) * k;
    const roll = clamp(this.roll.at + q * 0.0035 * (0.6 * Math.sin(t * 59 + 2.1) + 0.4 * Math.sin(t * 97)), -ROLL_MAX, ROLL_MAX) * k;
    if (Math.abs(pitch) < 0.02 && Math.abs(roll) < 0.0001 && Math.abs(this.right.at) + Math.abs(this.ahead.at) < 0.001) return cam;
    const fx = Math.cos(cam.yaw),
      fz = Math.sin(cam.yaw);
    const s = this.right.at * k,
      a = this.ahead.at * k;
    return { x: cam.x + fx * a - fz * s, y: cam.y, z: cam.z + fz * a + fx * s, yaw: cam.yaw, roll: cam.roll + roll, pitch };
  }

  /** Der aufgewirbelte Staub */
  draw(batch: SpriteBatch, rx: number, rz: number, cam: Camera): void {
    if (this.dust.n) this.dust.draw(batch, rx, rz, cam.x, cam.z);
  }
}
