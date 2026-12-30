// Blut und Schlimmeres: was aus der Brut herausspritzt, wohin es fliegt und was danach an der Arena klebt.
//
// Ein Treffer reißt einen Schwall auf, aus ihm fliegen Tropfen – in Schussrichtung aus dem Rücken heraus, bei Explosionen
// nach allen Seiten – und jeder klatscht dort auf, wo er wirklich hinkommt (skin.ts). An Wänden läuft es herunter, von
// Decken tropft es nach, auch aufs Visier. Wer stirbt, blutet aus Fontänen; wen es zerreißt, der regnet in Brocken herab.
// Unter den Toten wächst eine Lache, und wer hindurchläuft, hinterlässt Spuren.
//
// Von außen: Game meldet, was geschieht (hit, kill, blast, own, spray); Picture ruft je Bild update, Game.draw() zeichnet.
//
// Alles nur fürs Auge, wie feel.ts: Es steht neben der Partie, rechnet in der Zeit des Bildes und würfelt mit eigenem
// Zufall – die Partie läuft auf die Kommastelle gleich, ob jemand zusieht oder nicht. Im Zeitraffer (?sim) und beim
// Vorspulen sieht niemand zu: dann geschieht hier gar nichts (`on`).
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { SPURT_FRAMES } from '../../art/deko/gore';
import { TILE } from '../../art/tiles/ids';
import { clamp, mulberry32 } from '../../core/util';
import { gush, plip, slap } from '../../klang/blut';
import { EYE, S_DYING } from '../common';
import { poolOf, type Body } from '../draw/bande';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { BLUT, EITER, GLUT, JUICES, mixOf, POOLS, STAUB } from './juice';
import { DOWN, type Hit, NORMALS, Skin, UP } from './skin';

/** So viele Tropfen fliegen höchstens zugleich; wird es eng, spritzt jeder neue Treffer sparsamer */
const DROPS = 1200;
/** ... Rinnsale, tropfende Stellen, Brocken, Lachen, Fontänen */
const RUNS = 220,
  LEAKS = 150,
  GIBS = 90,
  POOLS_MAX = 40,
  JETS = 14;
/** Fallbeschleunigung der Tropfen (Schritt/s²) – träger als in Wirklichkeit, damit man sie fliegen sieht */
const FALL = 9.5;
/** So lange liegt ein Brocken, so lange löst er sich auf (s) */
const GIB_LIE = 16,
  GIB_FADE = 0.8;
/** Schrittlänge der Spuren – und so viele Abdrücke gibt ein Tritt in eine Lache her */
const STRIDE = 0.4,
  PRINTS = 11;
/** So nah (Schritt) muss ein Tropfen von der Decke am Gesicht vorbeikommen, damit er auf dem Visier landet */
const FACE = 0.42;

/** Pixel eines Brockens im Verhältnis zu denen der Wand: so fein wie die der Figuren, aus denen er stammt */
const GIB_SIZE = 0.72;
/** Abstufung der fliegenden Tropfen: die meisten dunkel, einzelne hell – sonst wird der Schwall eine rote Fläche */
const TONES = [0.52, 0.95, 0.7, 0.44, 1.12, 0.6, 0.82];

type Dice = () => number;

/** Das Blitzlicht eines Todes soll das Blut nicht grell machen: Licht bis 1, darüber wird gestaucht */
function dull(l: [number, number, number]): void {
  const m = Math.max(l[0], l[1], l[2]);
  if (m <= 0.8) return;
  const k = (0.8 + (1 - Math.exp(-(m - 0.8))) * 0.25) / m;
  l[0] *= k;
  l[1] *= k;
  l[2] *= k;
}

/** Ein Rinnsal: kriecht stockend die Wand hinab */
interface Run {
  dir: number;
  plane: number;
  U: number;
  V: number;
  f: number;
  v: number;
  vt: number;
  /** so viele Texel reicht es noch */
  m: number;
  kind: number;
  hold: number;
  next: number;
  wide: boolean;
}

/** Eine Stelle an der Decke, von der es tropft */
interface Leak {
  x: number;
  y: number;
  z: number;
  kind: number;
  /** so viele Tropfen noch; bis zum nächsten (s) – kurz davor hängt er schon da */
  n: number;
  t: number;
  gap: number;
}

interface Gib {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  sprite: string;
  tint: RGB | null;
  rot: number;
  spin: number;
  kind: number;
  t: number;
  /** er blutet noch: bis zum nächsten Tropfen */
  drip: number;
  /** > 0: er klebt an Wand oder Decke */
  stuck: number;
  rest: boolean;
  dry: boolean;
  bounces: number;
  light: [number, number, number];
}

/** Eine Lache, die wächst */
interface Pool {
  x: number;
  y: number;
  z: number;
  kind: number;
  /** Halbmesser am Ende und jetzt (Texel) */
  R: number;
  r: number;
  t: number;
  seed: number;
}

/** Eine Fontäne: hängt an dem, der gerade fällt */
interface Jet {
  body: Body | null;
  x: number;
  y: number;
  z: number;
  h: number;
  a: number;
  up: number;
  t: number;
  life: number;
  due: number;
  kind: number;
}

interface Puff {
  x: number;
  y: number;
  z: number;
  t: number;
  rate: number;
  sprite: string;
  w: number;
  flip: boolean;
  tint: RGB;
  glow: number;
  light: [number, number, number];
}

interface Feet {
  x: number;
  z: number;
  left: number;
  kind: number;
  side: number;
}

export class Gore {
  /** Wie viel (Einstellung „Blut“): 0 = keins, 1 = wie gedacht */
  amount = 1;
  /** Auch dicke Lachen trocknen mit der Zeit weg (im Raum der Brut: schau.ts) */
  dries = false;
  private skin: Skin | null = null;
  private readonly rng: Dice = mulberry32(4711);

  // die Tropfen, flach nebeneinander
  private n = 0;
  private readonly x = new Float32Array(DROPS);
  private readonly y = new Float32Array(DROPS);
  private readonly z = new Float32Array(DROPS);
  private readonly vx = new Float32Array(DROPS);
  private readonly vy = new Float32Array(DROPS);
  private readonly vz = new Float32Array(DROPS);
  /** Halbmesser (Texel) */
  private readonly size = new Float32Array(DROPS);
  private readonly life = new Float32Array(DROPS);
  private readonly kind = new Uint8Array(DROPS);
  /** 1 = er kommt von der Decke: er macht ein Geräusch und trifft vielleicht das Visier */
  private readonly late = new Uint8Array(DROPS);
  private readonly lit = new Float32Array(DROPS * 3);

  private readonly runs: Run[] = [];
  private readonly leaks: Leak[] = [];
  private readonly gibs: Gib[] = [];
  private readonly pools: Pool[] = [];
  private readonly jets: Jet[] = [];
  private readonly puffs: Puff[] = [];
  private readonly feet = new WeakMap<object, Feet>();
  /** Tote, unter denen schon eine Lache wächst */
  private readonly bled = new WeakSet<Body>();
  private readonly at: Hit = { dir: 0, plane: 0, x: 0, y: 0, z: 0, holds: false };
  private frame = 0;
  /** bis das nächste Klatschen bzw. Zerreißen zu hören sein darf */
  private hush = 0;
  private hushBig = 0;
  // woher der letzte Treffer kam (Einheitsvektor) – wer daran stirbt, fällt in dieser Richtung auseinander
  private dx = 0;
  private dz = 0;

  constructor(private readonly g: Game) {}

  /** Sieht jemand zu – und will er es sehen? */
  get on(): boolean {
    return this.skin !== null && this.amount > 0;
  }

  /** Blut unter den Toten wird gemalt statt als Bild hingelegt */
  get paints(): Readonly<Record<string, number>> | null {
    return this.on ? POOLS : null;
  }

  private rand(a: number, b: number): number {
    return a + (b - a) * this.rng();
  }

  // ---------------------------------------------------------------- Was geschieht

  /** Die Sorte, die aus ihm läuft – die Beimischung kommt nach ihrem Anteil gewürfelt */
  private juice(e: Enemy): number {
    const [main, side, share] = mixOf(this.g, e);
    return side !== undefined && this.rng() < share! ? side : main;
  }

  /** So bunt darf sein, was sonst beim Treffer aufstiebt: Fleisch rot und klein, der Rest wie bisher (null) */
  bits(e: Enemy): RGB | null {
    if (!this.on) return null;
    const k = mixOf(this.g, e)[0];
    return JUICES[k].glow > 0.3 ? null : JUICES[k].body;
  }

  /** Getroffen: dmg Schaden an der Stelle (hx, hy, hz), Richtung (dx, dz) – beides null, wenn ihn eine Druckwelle erfasst. */
  hit(e: Enemy, dmg: number, dx: number, dz: number, hx: number, hy: number, hz: number): void {
    if (!this.on) return;
    let n = Math.hypot(dx, dz);
    if (n < 0.01) {
      // die Druckwelle selbst hat keine Richtung – aber er fliegt schon in eine
      dx = e.kx;
      dz = e.kz;
      n = Math.hypot(dx, dz);
    }
    this.dx = n > 0.01 ? dx / n : 0;
    this.dz = n > 0.01 ? dz / n : 0;
    const k = clamp(dmg / Math.max(1, e.maxHp), 0, 1);
    const count = this.share(5 + 13 * Math.sqrt(k));
    const a = Math.atan2(this.dz, this.dx);
    for (let i = 0; i < count; i++) {
      // das meiste tritt hinten aus, ein Teil spritzt dem Schützen entgegen
      const back = this.rng() < 0.24;
      const dir = n > 0.01 ? a + (back ? Math.PI : 0) + this.rand(-0.55, 0.55) : this.rng() * 6.283;
      const v = back ? this.rand(0.6, 2.4) : this.rand(1.8, 6.4);
      const r = back ? -0.1 : e.def.hitR * 0.7;
      this.drop(hx + this.dx * r, hy + this.rand(-0.1, 0.1), hz + this.dz * r, Math.cos(dir) * v, this.rand(-0.4, 2.9), Math.sin(dir) * v, this.rand(0.6, 1.6) + (this.rng() < 0.16 ? 1.6 : 0), this.juice(e));
    }
    this.puff(hx - this.dx * 0.12, hy, hz - this.dz * 0.12, 'spurt', this.rand(0.55, 0.85) + 0.3 * k, this.juice(e));
  }

  /** Gefallen. Zuletzt traf ihn hit(). */
  kill(e: Enemy): void {
    if (!this.on) return;
    const d = e.def;
    const lord = e.type === 'lord',
      big = lord || d.h > 1.35 || e.type === 'brute' || e.type === 'flayer' || e.type === 'maw';
    const cy = e.y + d.fly + d.h * 0.55;
    const bang = e.blown || (big && !lord);
    // (der Blähling platzt erst einen Augenblick später: dann fliegt alles)
    const soon = e.type === 'bloater';
    const dust = mixOf(this.g, e)[0] === STAUB;
    this.shower(e.x, cy, e.z, (big ? 170 : d.minor ? 26 : 84) * (bang ? 1.45 : 1) * (soon ? 0.4 : 1), bang ? 1.3 : 1, bang ? 0.35 : 0.62, d.h * 0.3, () => this.juice(e));
    this.puff(e.x, cy, e.z, 'gush', (big ? 2.5 : d.minor ? 0.8 : 1.5) * (bang ? 1.2 : 1), this.juice(e));
    if (!soon && (bang || this.rng() < (d.minor ? 0.15 : 0.3))) this.burst(e.x, cy, e.z, big ? 13 : d.minor ? 3 : bang ? 9 : 3, bang ? 1.25 : 0.8, this.juice(e), dust);
    if (!e.blown && !dust && !d.minor && !lord && this.rng() < 0.6) this.fountain(e, cy - e.y);
    if (this.hushBig <= 0) {
      this.hushBig = 0.09;
      this.g.sfx.play(gush(this.g.volAt(e.x, e.z) * (big ? 1 : d.minor ? 0.45 : 0.75), this.rng));
    }
  }

  /** Etwas Pralles ist geplatzt (der Blähling, ein Fürst): Blut in alle Richtungen, bis an die Decke. */
  blast(x: number, y: number, z: number, count = 170, kinds: readonly number[] = [BLUT, BLUT, EITER]): void {
    if (!this.on) return;
    const pick = (): number => kinds[Math.floor(this.rng() * kinds.length)];
    this.dx = this.dz = 0;
    this.shower(x, y, z, count, 1.45, 0, 0.2, pick);
    this.puff(x, y, z, 'gush', count > 100 ? 2.8 : 1.8, pick());
    this.burst(x, y, z, Math.round(count / 14), 1.5, kinds[0], false);
    if (count > 100) this.star(x, y - 0.6, z, kinds);
  }

  /** Wo es ihn zerrissen hat: ein Stern aus Strahlen am Boden, dick in der Mitte */
  private star(x: number, y: number, z: number, kinds: readonly number[]): void {
    const S = this.skin!;
    S.aim(UP, y);
    const u = x * TILE,
      v = z * TILE;
    for (let i = this.share(34); i > 0; i--) {
      const a = this.rng() * 6.283,
        far = this.rand(16, 52),
        kind = kinds[Math.floor(this.rng() * kinds.length)];
      let w = this.rand(1, 3.4);
      // (nach außen dünner und löchrig)
      for (let d = this.rand(0, 6); d < far; d += Math.max(0.8, w * 0.7)) {
        w *= 0.965;
        if (this.rng() < 0.12 + (d / far) * 0.35) continue;
        this.blob(u + Math.cos(a) * d, v + Math.sin(a) * d, w, 1.4, Math.cos(a), Math.sin(a), kind, 225 - (d / far) * 60);
      }
    }
    this.pool(x, y, z, kinds[0], 20);
  }

  /** Der Fürst zerbirst: einer von vielen Stößen – oder der letzte */
  lord(e: Enemy, x: number, y: number, z: number, last: boolean): void {
    if (!this.on) return;
    const [main, side] = mixOf(this.g, e);
    this.blast(x, y, z, last ? 420 : 46, side === undefined ? [main] : [main, main, side]);
    if (last) this.pool(e.x, e.y, e.z, main, 46);
  }

  /** Im Raum der Brut (schau.ts) darf es mehr sein: n Tropfen über das hinaus, was ein Treffer ohnehin kostet, und unter ihm wächst eine Lache (Texel) */
  flood(e: Enemy, x: number, y: number, z: number, n: number, pool: number): void {
    if (!this.on) return;
    const juice = (): number => this.juice(e);
    this.shower(x, y, z, n, 1.15, 0.5, 0.16, juice);
    this.puff(x, y, z, 'gush', this.rand(0.7, 1.1), juice());
    // (Blut darf stehen; was leuchtet oder nach Galle aussieht, färbte sonst den ganzen Boden bunt)
    const kind = mixOf(this.g, e)[0];
    this.pool(e.x + this.rand(-0.35, 0.35), e.y, e.z + this.rand(-0.35, 0.35), kind, kind === BLUT ? pool : pool * 0.5);
  }

  /** Der Nächste soll auf blankem Boden stehen: Was klebt, verschwindet in einem Atemzug, was herumliegt, mit ihm */
  rinse(): void {
    if (!this.skin) return;
    this.skin.rinse = 1.1;
    this.pools.length = this.jets.length = this.runs.length = 0;
    for (const b of this.gibs) b.t = Math.max(b.t, GIB_LIE - 0.3);
  }

  /** Der Spieler blutet: der Schlag kam aus Richtung `from`. */
  own(dmg: number, from: number): void {
    if (!this.on) return;
    const g = this.g;
    for (let i = this.share(5 + Math.min(16, dmg * 0.7)); i > 0; i--) {
      const a = from + Math.PI + this.rand(-1.2, 1.2),
        v = this.rand(0.8, 3.6);
      this.drop(g.x + Math.cos(a) * 0.3, g.y + EYE * 0.62, g.z + Math.sin(a) * 0.3, Math.cos(a) * v, this.rand(0.2, 2.2), Math.sin(a) * v, this.rand(0.6, 1.8), BLUT);
    }
    // wer fällt, liegt in seinem eigenen Blut – und sieht es wachsen
    if (g.dead) this.pool(g.x + Math.cos(g.yaw) * 0.75, g.y, g.z + Math.sin(g.yaw) * 0.75, BLUT, 34);
  }

  /** n nach der Einstellung und danach, wie viel gerade fliegt */
  private share(n: number): number {
    const room = 1 - this.n / DROPS;
    return Math.round(n * this.amount * Math.min(1, room * 1.6) + this.rng() * 0.6);
  }

  /**
   * Es regnet: `count` Tropfen aus einem Körper, `force` mal so wild; `lean` (0..1): so sehr folgen sie dem Schuss.
   * Ein paar davon sind Batzen, die als Ganzes aufklatschen.
   */
  private shower(x: number, y: number, z: number, count: number, force: number, lean: number, spread: number, kind: Dice): void {
    for (let i = this.share(count); i > 0; i--) {
      const a = this.rng() * 6.283;
      const v = this.rand(0.5, 4.6) * force;
      const heavy = this.rng() < 0.17;
      const up = (this.rng() ** 1.4 * 5.4 + 0.5) * force * (heavy ? 0.8 : 1);
      this.drop(
        x + Math.cos(a) * 0.1,
        y + this.rand(-spread, spread),
        z + Math.sin(a) * 0.1,
        Math.cos(a) * v + this.dx * lean * this.rand(1, 6) * force,
        up,
        Math.sin(a) * v + this.dz * lean * this.rand(1, 6) * force,
        heavy ? this.rand(2.6, 6.2) : this.rand(0.7, 2.1),
        kind(),
      );
    }
  }

  private drop(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, kind: number, late = false): void {
    if (this.n >= DROPS) return;
    const i = this.n++;
    this.x[i] = x;
    this.y[i] = y;
    this.z[i] = z;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.vz[i] = vz;
    this.size[i] = size;
    this.life[i] = 4;
    this.kind[i] = kind;
    this.late[i] = late ? 1 : 0;
    this.lit[i * 3] = -1;
  }

  private puff(x: number, y: number, z: number, of: 'spurt' | 'gush', w: number, kind: number): void {
    if (this.puffs.length > 48) this.puffs.shift();
    const J = JUICES[kind];
    this.puffs.push({ x, y, z, t: 0, rate: of === 'gush' ? 17 : 25, sprite: of + (this.rng() < 0.5 ? 0 : 1) + '_', w: w * (0.75 + 0.25 * this.amount), flip: this.rng() < 0.5, tint: J.body, glow: J.glow * 0.6, light: [-1, 0, 0] });
  }

  /** Eine Fontäne aus dem, der gerade fällt */
  private fountain(e: Enemy, h: number): void {
    if (this.jets.length >= JETS) return;
    const { bodies } = this.g.gang;
    const body = bodies.find((b) => b.seed === e.seed && b.t < 0.05) ?? null;
    this.jets.push({ body, x: e.x, y: e.y, z: e.z, h: h * 1.25, a: this.rng() * 6.283, up: this.rand(2.6, 4.6), t: 0, life: this.rand(0.7, 1.5), due: 0, kind: this.juice(e) });
  }

  /** Brocken: es reißt ihn auseinander. dust: Knochen statt Fleisch */
  private burst(x: number, y: number, z: number, count: number, force: number, kind: number, dust: boolean): void {
    const flesh = kind === BLUT || kind === EITER;
    for (let i = Math.round(count * Math.min(1.5, this.amount)); i > 0; i--) {
      if (this.gibs.length >= GIBS) this.gibs.shift();
      const r = this.rng();
      const piece = dust ? 'bone' : !flesh ? (r < 0.5 ? 'glump' : 'gchunk') : r < 0.3 ? 'lump' : r < 0.56 ? 'chunk' : r < 0.7 ? 'shank' : r < 0.8 ? 'gut' : r < 0.88 ? 'ribs' : r < 0.95 ? 'bone' : 'ball';
      const a = this.rng() * 6.283,
        v = this.rand(0.8, 3.6) * force;
      this.gibs.push({
        x,
        y: y + this.rand(-0.15, 0.15),
        z,
        vx: Math.cos(a) * v + this.dx * 1.4,
        vy: this.rand(1.6, 5.4) * Math.sqrt(force),
        vz: Math.sin(a) * v + this.dz * 1.4,
        sprite: 'gib_' + piece,
        tint: flesh || dust ? null : JUICES[kind].body,
        rot: Math.floor(this.rng() * 4),
        spin: this.rand(7, 15) * (this.rng() < 0.5 ? -1 : 1),
        kind: dust ? STAUB : kind,
        t: 0,
        drip: 0,
        stuck: 0,
        rest: false,
        dry: dust,
        bounces: 0,
        light: [-1, 0, 0],
      });
    }
  }

  private pool(x: number, y: number, z: number, kind: number, R: number): void {
    if (this.pools.length >= POOLS_MAX) this.pools.shift();
    this.pools.push({ x, y, z, kind, R: R * (0.55 + 0.45 * Math.min(1.6, this.amount)), r: 0, t: 0, seed: this.rng() * 6.283 });
  }

  // ---------------------------------------------------------------- Was daraus wird

  /** Jedes Bild, solange gespielt wird – ab dem ersten Aufruf sieht jemand zu. */
  update(dt: number): void {
    if (this.amount <= 0) return;
    const g = this.g;
    this.skin ??= new Skin(g.arena.mesh, g.arena.w, g.arena.h, g.arena.meshFlat);
    this.frame++;
    this.hush -= dt;
    this.hushBig -= dt;
    this.skin.dries = this.dries;
    this.skin.update(dt);
    this.fly(dt);
    this.tumble(dt);
    this.trickle(dt);
    this.leak(dt);
    this.squirt(dt);
    this.spill(dt);
    this.walk();
    for (const p of this.puffs) p.t += dt * p.rate;
    for (let i = this.puffs.length - 1; i >= 0; i--) if (this.puffs[i].t >= SPURT_FRAMES) this.puffs.splice(i, 1);
  }

  private fly(dt: number): void {
    const { x, y, z, vx, vy, vz, size, life, kind, late, lit } = this;
    const g = this.g,
      S = this.skin!,
      A = g.arena;
    // (in kleinen Schritten: sonst fliegen schnelle Tropfen durch Kanten)
    const steps = dt > 0.024 ? 2 : 1,
      h = dt / steps;
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < this.n; ) {
        const ax = x[i],
          ay = y[i],
          az = z[i];
        vy[i] -= FALL * h;
        const bx = ax + vx[i] * h,
          by = ay + vy[i] * h,
          bz = az + vz[i] * h;
        life[i] -= h;
        let gone = life[i] <= 0 || by < -6;
        if (!gone && S.hit(ax, ay, az, bx, by, bz, this.at)) {
          if (this.at.holds) this.land(this.at, vx[i], vy[i], vz[i], size[i], kind[i], late[i] === 1);
          gone = true;
        }
        // (Türen sind keine Wände der Karte: wer in eine geschlossene fliegt, ist weg)
        if (!gone && A.doors.length && A.isSolid(bx, bz) && !A.isSolid(ax, az)) gone = true;
        if (!gone && late[i] && !g.dead && ay > g.y + EYE && by <= g.y + EYE && Math.hypot(bx - g.x, bz - g.z) < FACE) {
          // mitten ins Gesicht: auf dem Visier läuft es weiter
          const c = Math.cos(g.yaw),
            q = Math.sin(g.yaw),
            off = this.rand(-0.35, 0.35);
          g.spurt(g.x + c * 0.7 - q * off, g.y + EYE + this.rand(0, 0.3), g.z + q * 0.7 + c * off, 0.12, JUICES[kind[i]].body);
          gone = true;
        }
        if (gone) {
          const l = --this.n;
          x[i] = x[l];
          y[i] = y[l];
          z[i] = z[l];
          vx[i] = vx[l];
          vy[i] = vy[l];
          vz[i] = vz[l];
          size[i] = size[l];
          life[i] = life[l];
          kind[i] = kind[l];
          late[i] = late[l];
          lit[i * 3] = lit[l * 3];
          lit[i * 3 + 1] = lit[l * 3 + 1];
          lit[i * 3 + 2] = lit[l * 3 + 2];
          continue;
        }
        x[i] = bx;
        y[i] = by;
        z[i] = bz;
        i++;
      }
    }
  }

  /** Ein Tropfen klatscht auf: Fleck in Flugrichtung, Spritzer davor – an der Wand läuft er los, an der Decke bleibt er hängen. */
  private land(at: Hit, vx: number, vy: number, vz: number, size: number, kind: number, late: boolean): void {
    const { dir } = at;
    const level = dir === UP || dir === DOWN;
    const vu = dir < 2 ? vz : vx,
      vv = level ? vz : vy;
    const vn = Math.abs(dir < 2 ? vx : level ? vy : vz) + 0.4;
    this.splash(at, size, kind, vu, vv, vn);
    const J = JUICES[kind];
    if (level) {
      if (dir === DOWN && J.runs > 0 && size > 0.9 && this.leaks.length < LEAKS && this.rng() < 0.3 + size * 0.1) {
        const gap = this.rand(0.35, 2.2) / J.runs;
        this.leaks.push({ x: at.x, y: at.y, z: at.z, kind, n: 1 + Math.floor(this.rng() * size * 2.4), t: this.rand(0.15, 1.4), gap });
      }
      if (late && this.hush <= 0) {
        this.hush = 0.07;
        this.g.sfx.play(plip(this.g.volAt(at.x, at.z), this.rng));
      }
    } else if (J.runs > 0 && size > 0.95 && this.rng() < size * 0.36) {
      this.run(at.dir, at.plane, Math.floor((dir < 2 ? at.z : at.x) * TILE), Math.floor(at.y * TILE), size, kind);
    }
    if (size > 3 && this.hush <= 0) {
      this.hush = 0.06;
      this.g.sfx.play(slap(this.g.volAt(at.x, at.z) * 0.5, this.rng));
    }
  }

  /** Malt einen Fleck: (vu, vv) = Tempo in der Ebene, vn = Tempo auf sie zu; je flacher er kommt, desto länger zieht er sich. */
  private splash(at: Hit, size: number, kind: number, vu: number, vv: number, vn: number): void {
    const S = this.skin!;
    const { dir } = at;
    const u = (dir < 2 ? at.z : at.x) * TILE,
      v = (dir === UP || dir === DOWN ? at.z : at.y) * TILE;
    S.aim(dir, at.plane);
    const vt = Math.hypot(vu, vv);
    const long = 1 + Math.min(2.4, (vt / vn) * 0.55);
    const cu = vt > 0.05 ? vu / vt : 1,
      cv = vt > 0.05 ? vv / vt : 0;
    this.blob(u, v, size, long, cu, cv, kind, 150 + size * 34);
    // Spritzer: die meisten fliegen in Flugrichtung weiter
    const n = Math.floor(size * this.rand(0.8, 2.6));
    for (let i = 0; i < n; i++) {
      const a = Math.atan2(cv, cu) + (this.rng() - 0.5) * (long > 1.5 ? 1.5 : 6.283);
      const far = size * long * this.rand(1.2, 1.7 + this.rng() * 2.6);
      const pu = u + Math.cos(a) * far,
        pv = v + Math.sin(a) * far;
      const r = size * this.rand(0.14, 0.36);
      if (r < 0.75) {
        S.dab(Math.floor(pu), Math.floor(pv), 130 + this.rng() * 70, kind);
        // weit geflogene ziehen einen Strich hinter sich her
        if (far > size * 2.4) S.dab(Math.floor(pu - Math.cos(a)), Math.floor(pv - Math.sin(a)), 105, kind);
      } else this.blob(pu, pv, r, 1, 1, 0, kind, 170);
    }
  }

  /** Ein Klecks mit unruhigem Rand, `long` mal so lang wie breit in Richtung (cu, cv) */
  private blob(u: number, v: number, r: number, long: number, cu: number, cv: number, kind: number, a: number): void {
    const S = this.skin!;
    if (r < 0.8 && long < 1.5) {
      S.dab(Math.floor(u), Math.floor(v), Math.min(255, a), kind);
      return;
    }
    const p1 = this.rng() * 6.283,
      p2 = this.rng() * 6.283;
    const R = Math.ceil(r * long * 1.35) + 1;
    for (let V = Math.floor(v - R); V <= v + R; V++)
      for (let U = Math.floor(u - R); U <= u + R; U++) {
        const du = U + 0.5 - u,
          dv = V + 0.5 - v;
        const along = (du * cu + dv * cv) / long,
          across = dv * cu - du * cv;
        const d = Math.hypot(along, across);
        if (d > r * 1.4) continue;
        const ang = Math.atan2(across, along);
        const edge = r * (1 + 0.2 * Math.sin(ang * 3 + p1) + 0.15 * Math.sin(ang * 5 + p2));
        if (d > edge) continue;
        // zur Mitte hin dicker: das gibt dem Fleck seine Wölbung
        S.dab(U, V, Math.min(255, a * (0.72 + 0.4 * (1 - d / (edge + 0.01)))), kind);
      }
  }

  private run(dir: number, plane: number, U: number, V: number, size: number, kind: number): void {
    if (this.runs.length >= RUNS) return;
    this.runs.push({ dir, plane, U, V, f: 0, v: 0, vt: this.rand(8, 34), m: size * this.rand(6, 17) * JUICES[kind].runs, kind, hold: this.rand(0, 0.7), next: this.rand(0.2, 0.8), wide: size > 2.1 && this.rng() < 0.6 });
  }

  /** Rinnsale stocken, laufen wieder los und ziehen eine dünne Spur; am Fuß der Wand sammelt es sich. */
  private trickle(dt: number): void {
    const S = this.skin!;
    for (let i = this.runs.length - 1; i >= 0; i--) {
      const r = this.runs[i];
      if (r.hold > 0) {
        r.hold -= dt;
        continue;
      }
      r.next -= dt;
      if (r.next <= 0) {
        r.next = this.rand(0.2, 0.9);
        r.vt = this.rand(6, 34) * (0.6 + r.m / 60);
        if (this.rng() < 0.25) {
          r.hold = this.rand(0.15, 0.8);
          r.v *= 0.25;
        }
      }
      r.v += (r.vt - r.v) * Math.min(1, dt * 4);
      r.f += r.v * dt;
      if (r.f >= 1) S.aim(r.dir, r.plane);
      while (r.f >= 1 && r.m > 0) {
        r.f--;
        r.m--;
        const V = r.V - 1;
        if (!S.dab(r.U, V, 235, r.kind)) {
          // hier endet die Wand: es tropft von der Kante – steht sie auf dem Boden, sammelt es sich dort
          const [nx, , nz] = NORMALS[r.dir];
          const u = (r.U + 0.5) / TILE;
          const x = r.dir < 2 ? r.plane + nx * 0.03 : u,
            z = r.dir < 2 ? u : r.plane + nz * 0.03;
          for (let k = r.wide ? 2 : 1; k > 0; k--) this.drop(x, (r.V + 0.5) / TILE, z, nx * this.rand(0, 0.5), 0, nz * this.rand(0, 0.5), this.rand(1, 1.9), r.kind);
          r.m = 0;
          break;
        }
        r.V = V;
        if (r.wide) S.dab(r.U + 1, V, 205, r.kind);
        // was schon dort klebt, nimmt es mit
        if (S.look(r.U, V - 1) > 90) r.m += 0.8;
        if (this.rng() < 0.06) r.U += this.rng() < 0.5 ? -1 : 1;
      }
      if (r.m <= 0) this.runs.splice(i, 1);
    }
  }

  private leak(dt: number): void {
    for (let i = this.leaks.length - 1; i >= 0; i--) {
      const l = this.leaks[i];
      l.t -= dt;
      if (l.t > 0) continue;
      this.drop(l.x, l.y - 0.05, l.z, 0, 0, 0, this.rand(1, 1.7), l.kind, true);
      l.gap *= this.rand(1.05, 1.5);
      l.t = l.gap * this.rand(0.7, 1.3);
      if (--l.n <= 0) this.leaks.splice(i, 1);
    }
  }

  /** Fontänen pumpen im Takt des Herzens, das noch nicht weiß, dass es vorbei ist. */
  private squirt(dt: number): void {
    for (let i = this.jets.length - 1; i >= 0; i--) {
      const j = this.jets[i];
      j.t += dt;
      if (j.t >= j.life) {
        this.jets.splice(i, 1);
        continue;
      }
      if (j.body) {
        j.x = j.body.x;
        j.y = j.body.y;
        j.z = j.body.z;
      }
      const left = 1 - j.t / j.life;
      const beat = 0.35 + 0.65 * Math.max(0, Math.sin(j.t * 15));
      // er sinkt zusammen, und mit ihm der Strahl
      const y = j.y + Math.max(0.16, j.h * (1 - Math.min(0.85, j.t * 1.5)));
      j.due += dt * 95 * this.amount * beat * left;
      while (j.due >= 1) {
        j.due--;
        const a = j.a + this.rand(-0.3, 0.3),
          v = this.rand(0.5, 1.5) * (0.5 + beat * 0.7);
        this.drop(j.x, y, j.z, Math.cos(a) * v, j.up * (0.45 + 0.6 * beat) * this.rand(0.8, 1.1) * (0.5 + 0.5 * left), Math.sin(a) * v, this.rand(0.7, 1.7), j.kind);
      }
    }
  }

  /** Lachen wachsen: erst schnell, dann immer langsamer – und nur, so weit der Boden reicht. */
  private spill(dt: number): void {
    const S = this.skin!;
    for (const b of this.g.gang.bodies) {
      if (!b.down || this.bled.has(b)) continue;
      this.bled.add(b);
      const p = poolOf(b);
      if (p && p.of in POOLS) this.pool(p.x, b.y, p.z, POOLS[p.of], 19 * p.big);
    }
    for (let i = this.pools.length - 1; i >= 0; i--) {
      const p = this.pools[i];
      p.t += dt;
      const r = p.R * (1 - Math.exp(-p.t * 0.62));
      if (p.t > 8) {
        this.pools.splice(i, 1);
        continue;
      }
      if (r - p.r < 0.6) continue;
      S.aim(UP, p.y);
      const u = p.x * TILE,
        v = p.z * TILE;
      const most = Math.ceil(r * 1.4);
      for (let dv = -most; dv <= most; dv++)
        for (let du = -most; du <= most; du++) {
          const d = Math.hypot(du, dv);
          if (d < p.r * 0.62 - 2 || d > r * 1.4) continue;
          const a = Math.atan2(dv, du);
          const edge = r * (1 + 0.17 * Math.sin(a * 2 + p.seed) + 0.12 * Math.sin(a * 5 + p.seed * 3) + 0.07 * Math.sin(a * 9 + p.seed * 7));
          if (d <= edge) S.dab(Math.floor(u + du), Math.floor(v + dv), Math.min(255, 165 + (edge - d) * 14), p.kind);
        }
      p.r = r;
    }
  }

  /** Brocken fliegen, bluten, prallen ab – manche bleiben an Wand oder Decke kleben, bis sie sich lösen. */
  private tumble(dt: number): void {
    const S = this.skin!,
      g = this.g;
    const h = Math.min(dt, 0.033);
    for (let i = this.gibs.length - 1; i >= 0; i--) {
      const b = this.gibs[i];
      b.t += dt;
      if (b.t > GIB_LIE + GIB_FADE) {
        this.gibs.splice(i, 1);
        continue;
      }
      if (b.rest) continue;
      if (b.stuck > 0) {
        b.stuck -= dt;
        continue;
      }
      b.vy -= FALL * 1.15 * h;
      const x = b.x + b.vx * h,
        y = b.y + b.vy * h,
        z = b.z + b.vz * h;
      b.rot += b.spin * h;
      b.drip -= dt;
      if (!b.dry && b.drip <= 0 && this.n < DROPS * 0.8) {
        b.drip = 0.035 + b.t * 0.05;
        this.drop(b.x, b.y, b.z, b.vx * 0.3, b.vy * 0.2, b.vz * 0.3, this.rand(0.6, 1.4), b.kind);
      }
      if (!S.hit(b.x, b.y, b.z, x, y, z, this.at)) {
        b.x = x;
        b.y = y;
        b.z = z;
        if (y < -6) this.gibs.splice(i, 1);
        continue;
      }
      const { at } = this;
      if (!at.holds) {
        this.gibs.splice(i, 1);
        continue;
      }
      const [nx, ny, nz] = NORMALS[at.dir];
      const vn = -(b.vx * nx + b.vy * ny + b.vz * nz);
      if (!b.dry && vn > 0.8) {
        this.splash(at, Math.min(4.6, 1.3 + vn * 0.6) * (b.bounces ? 0.7 : 1), b.kind, at.dir < 2 ? b.vz : b.vx, at.dir === UP || at.dir === DOWN ? b.vz : b.vy, vn);
        if (at.dir !== UP && at.dir !== DOWN) this.run(at.dir, at.plane, Math.floor((at.dir < 2 ? at.z : at.x) * TILE), Math.floor(at.y * TILE), 2.4, b.kind);
        if (this.hush <= 0) {
          this.hush = 0.08;
          g.sfx.play(slap(g.volAt(b.x, b.z) * Math.min(0.8, vn * 0.2), this.rng));
        }
      }
      b.x = at.x + nx * 0.02;
      b.y = at.y + ny * 0.02;
      b.z = at.z + nz * 0.02;
      b.bounces++;
      if (at.dir !== UP && !b.dry && this.rng() < 0.45) {
        // es klebt – und rutscht dann ab
        b.stuck = this.rand(0.5, 3.2);
        b.vx = nx * 0.3;
        b.vy = 0;
        b.vz = nz * 0.3;
        continue;
      }
      // abgeprallt: der Stoß geht verloren, Fleisch federt kaum
      const e = b.dry ? 0.45 : 0.3;
      b.vx = (b.vx + nx * vn * (1 + e)) * (ny ? 0.6 : 0.8);
      b.vy = b.vy + ny * vn * (1 + e);
      b.vz = (b.vz + nz * vn * (1 + e)) * (ny ? 0.6 : 0.8);
      b.spin *= 0.6;
      if (at.dir === UP && vn < 1.5) {
        b.rest = true;
        b.rot = Math.round(b.rot);
      }
    }
  }

  /** Wer durch Nasses läuft, trägt es ein Stück weit mit. */
  private walk(): void {
    const g = this.g;
    if (!g.dead && g.dash.t <= 0) this.step(g, g.x, g.y, g.z, 0.1, 1.15);
    for (const e of g.enemies) if (e.def.fly < 0.05 && e.type !== 'bat' && e.type !== 'toad' && e.type !== 'basilisk' && e.state !== S_DYING) this.step(e, e.x, e.y, e.z, 0.09, 1);
  }

  private step(who: object, x: number, y: number, z: number, wide: number, long: number): void {
    let f = this.feet.get(who);
    if (!f) this.feet.set(who, (f = { x, z, left: 0, kind: 0, side: 1 }));
    const dx = x - f.x,
      dz = z - f.z;
    const d = Math.hypot(dx, dz);
    if (d < STRIDE) return;
    f.x = x;
    f.z = z;
    // (ein Satz ist kein Schritt)
    if (d > 1.5) return;
    const S = this.skin!;
    const c = dx / d,
      s = dz / d;
    f.side = -f.side;
    const u = (x - s * wide * f.side) * TILE,
      v = (z + c * wide * f.side) * TILE;
    S.aim(UP, y);
    if (S.look(Math.floor(u), Math.floor(v)) > 120 && S.age < 34 && S.kind !== STAUB && S.kind !== GLUT) {
      f.left = PRINTS;
      f.kind = S.kind;
      return;
    }
    if (f.left <= 0) return;
    const a = 70 + (f.left / PRINTS) * 130;
    f.left--;
    // Ballen und Ferse
    for (const [at, r] of [
      [2.6, 1.7],
      [0.8, 1.2],
      [-2.2, 1.3],
    ]) {
      const pu = u + c * at * long,
        pv = v + s * at * long;
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) if (Math.hypot(p, q) <= r - 0.2 && this.rng() < 0.4 + f.left / PRINTS) S.dab(Math.floor(pu + p), Math.floor(pv + q), a, f.kind);
    }
  }

  // ---------------------------------------------------------------- Zeichnen

  draw(r: Renderer, rx: number, rz: number, cam: Camera): void {
    r.stains.show(this.amount > 0 ? this.skin : null);
    if (!this.on) return;
    const L = r.lights,
      W = r.world;
    this.drawDrops(r, L, rx, rz, cam);
    const tmp: [number, number, number] = [1, 1, 1];
    // Tropfen, die gleich fallen, hängen schon da
    for (const l of this.leaks) {
      if (l.t > 0.45) continue;
      const k = 1 - l.t / 0.45,
        J = JUICES[l.kind];
      L.sample(l.x, l.y - 0.1, l.z, tmp, 0.2);
      const h = (1 + 1.6 * k) / TILE;
      W.billboard(W.rects.white, rx, rz, l.x, l.y - h, l.z, 1.5 / TILE, h, tmp, J.body, 1, 0, J.glow);
    }
    for (const b of this.gibs) {
      if (b.light[0] < 0 || (this.frame & 7) === 0) {
        L.sample(b.x, b.y + 0.1, b.z, b.light, 0.18);
        dull(b.light);
      }
      const near = Math.hypot(b.x - cam.x, b.z - cam.z);
      const name = b.sprite + (((Math.round(b.rot) % 4) + 4) % 4);
      const full = W.rects[name],
        w = (full.w / full.ppu!) * GIB_SIZE,
        h = (full.h / full.ppu!) * GIB_SIZE;
      const q = r.prop(name, near, w)!;
      if (near < 0.25) continue;
      const k = near < 1.2 ? 0.45 + (0.55 * near) / 1.2 : 1;
      W.billboard(q, rx, rz, b.x, b.y - (b.rest ? 0.03 : h * 0.5 * k), b.z, w * k, h * k, b.light, b.tint ?? [1, 1, 1], b.t > GIB_LIE ? 1 - (b.t - GIB_LIE) / GIB_FADE : 1, 0, b.tint ? JUICES[b.kind].glow * 0.5 : 0);
    }
    for (const p of this.puffs) {
      if (p.light[0] < 0) {
        L.sample(p.x, p.y, p.z, p.light, 0.3);
        dull(p.light);
      }
      // ein Stück zur Kamera gezogen, sonst steckt er im Leib des Getroffenen – und dicht vor den Augen nur noch klein
      const dx = cam.x - p.x,
        dz = cam.z - p.z,
        d = Math.hypot(dx, dz) || 1;
      const q = r.prop(p.sprite + Math.min(SPURT_FRAMES - 1, Math.floor(p.t)), d, p.w)!;
      const k = clamp((d - 0.2) / 2.6, 0.2, 1),
        w = p.w * k;
      const pull = Math.min(0.3, d * 0.3);
      W.billboard(q, rx, rz, p.x + (dx / d) * pull, p.y - w * 0.5, p.z + (dz / d) * pull, w, w, p.light, p.tint, 1, 0, p.glow, p.flip);
    }
  }

  private drawDrops(r: Renderer, L: LightSet, rx: number, rz: number, cam: Camera): void {
    const W = r.world,
      white = W.rects.white;
    const { x, y, z, vx, vy, vz, size, kind, lit } = this;
    const c = Math.cos(cam.yaw),
      s = Math.sin(cam.yaw);
    const tmp: [number, number, number] = [1, 1, 1],
      tint: [number, number, number] = [1, 1, 1];
    for (let i = 0; i < this.n; i++) {
      const dx = x[i] - cam.x,
        dz = z[i] - cam.z;
      const ahead = dx * c + dz * s;
      if (ahead < 0.1) continue;
      if (lit[i * 3] < 0 || (i & 7) === (this.frame & 7)) {
        L.sample(x[i], y[i], z[i], tmp, 0.24);
        dull(tmp);
        lit.set(tmp, i * 3);
      } else {
        tmp[0] = lit[i * 3];
        tmp[1] = lit[i * 3 + 1];
        tmp[2] = lit[i * 3 + 2];
      }
      const J = JUICES[kind[i]];
      // (Reihe um Reihe etwas heller oder dunkler, sonst wirkt der Schwall flach)
      const k = TONES[i % TONES.length];
      tint[0] = J.body[0] * k;
      tint[1] = J.body[1] * k;
      tint[2] = J.body[2] * k;
      // direkt vor der Linse würden Tropfen zu Klötzen
      const near = ahead < 2.2 ? Math.max(0.16, ahead / 2.2) : 1;
      const w = ((0.75 + Math.min(4, size[i]) * 0.62) / TILE) * near;
      W.billboard(white, rx, rz, x[i], y[i] - w * 0.5, z[i], w, w, tmp, tint, 1, 0, J.glow);
      if (ahead > 13) continue;
      // der Schweif: was schnell ist, zieht sich in die Länge
      const v = Math.hypot(vx[i], vy[i], vz[i]);
      if (v < 1.6) continue;
      const lag = Math.min(0.022, (w * 1.1) / v);
      for (let q = 1; q <= (v > 3.4 ? 2 : 1); q++) {
        const t = w * (1 - 0.3 * q);
        W.billboard(white, rx, rz, x[i] - vx[i] * lag * q, y[i] - vy[i] * lag * q - t * 0.5, z[i] - vz[i] * lag * q, t, t, tmp, tint, 1, 0, J.glow);
      }
    }
  }

  /** Nur zum Messen: was gerade unterwegs ist und wie viele Flecken etwas abbekommen haben */
  get load(): Record<string, number> {
    return { drops: this.n, runs: this.runs.length, leaks: this.leaks.length, gibs: this.gibs.length, pools: this.pools.length, patches: this.skin?.used ?? 0 };
  }
}
