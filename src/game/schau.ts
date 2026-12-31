// Der Raum der Brut (arenas/schau.ts): Hier stellt sich einer nach dem anderen ins Licht, führt vor, wie er geht und zuschlägt, und wird
// erschossen. Show ist die Vorführung – der Spieler steht davor, die Kamera gehört ihr –, Trial der Kampf im selben Raum: Da lebt er.
//
// Wer Modell steht (Enemy.posed), denkt nicht: Er bleibt, wo er ist, und bekommt von hier gesagt, was er tut. Bild und Geräusche kommen
// von denselben Stellen wie im Kampf (draw/bande.ts), auch was ihm abfliegt, wie er fällt und wie er blutet. Damit er dabei auf der
// Stelle laufen kann, zieht ihm der Boden unter den Füßen weg: Seine Figur misst den Weg seit dem letzten Bild, und den verlegen wir.
import type { Camera } from '../gfx/renderer';
import * as klang from '../klang/relikt';
import { damp, rand } from '../core/util';
import { LAMPS, SPOT } from './arenas/schau';
import { S_CHASE, S_DOWN, S_DYING, S_RECOVER, S_SPAWN, S_WINDUP } from './common';
import type { Controls, Enemy } from './entities';
import { BROOD, type Kin } from './data/brut';
import { ASH_LORD, ENEMIES, HELL_LORD } from './data/enemies';
import { figureOf } from './draw/bande';
import type { Game } from './game';
import { ACT_SPEW } from './ai/maw';

const IDLE: Controls = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false };
const TURN = 2 * Math.PI;

/** Was einer reihum tut: stehen, eine Runde gehen, zuschlagen, eine Runde rennen, zuschlagen – und wie lange (s; zuschlagen dauert, so lange es dauert) */
const ROUND = ['stand', 'walk', 'strike', 'stand', 'run', 'strike'] as const;
const LASTS = { stand: 1.9, walk: 5.2, run: 3.6, strike: 9 };
/** So schnell geht er, in Teilen seines Tempos */
const STROLL = 0.55;

/** Zwischen zwei Schüssen vergeht mindestens so viel (s) */
export const PACE = 0.13;
/** Wie lange der Nächste auf sich warten lässt, wenn einer gefallen ist, und wie schnell er aus dem Dunst steigt (s) */
const NEXT = 1.5,
  RISE = 0.5;
/** Jeder dritte Tod ist eine Explosion */
const BOOM_EVERY = 3;

/** Wo der Schuss herkommt: rechts unter dem Auge, ein Stück davor */
const MUZZLE = { right: 0.3, down: 0.24, ahead: 0.5 };
const POWDER: [number, number, number] = [1, 0.86, 0.6];
const FIRE: [number, number, number] = [1, 0.68, 0.22];

/** Augenhöhe: niedrig, damit sie über einem aufragen */
const EYE = 0.62;
/** Hier steht er im Bild: so weit links der Mitte (Anteil des halben Bildes) */
const ASIDE = 0.5;

/** Setzt einen in den Raum, wie ihn die Tafel nennt (den Fürsten samt Gewand) */
function call(g: Game, k: Kin, x: number, z: number): Enemy {
  if (k.type === 'lord') g.arena.def.bossKind = k.lord;
  const e = g.brood.spawn(k.type, x, z);
  if (k.lord === 'ash') e.def = ASH_LORD;
  if (k.lord === 'hell') e.def = HELL_LORD;
  return e;
}

/** So hell brennen die Lichter: für die Fürsten heller. Der Langfinger ist keine gezeichnete Figur: Er wirft jedes Licht ungedämpft zurück, für ihn brennen sie klein */
function dim(g: Game, k: Kin, more = 1): void {
  const f = more * (k.type === 'lord' ? 1.4 : ENEMIES[k.type].drawn ? 1 : 0.3);
  g.arena.lights.forEach((l, i) => (l.col = [LAMPS[i][0] * f, LAMPS[i][1] * f, LAMPS[i][2] * f]));
}

/** Rückt die Lichter um die Stelle (x, z); k = so groß ist, was sie beleuchten. Der Betrachter steht in +z davor */
function light(g: Game, x: number, z: number, k: number): void {
  const [key, back, side, low] = g.arena.lights;
  Object.assign(low, { x: x + 0.7 * k, y: 0.9, z: z + 1.5 * k, radius: 4 * k });
  Object.assign(key, { x: x - 2.1 * k, y: 2.3 * k, z: z + 1.9 * k, radius: 7.5 * k });
  Object.assign(back, { x: x + 0.9 * k, y: 1.8 * k, z: z - 1.1 * k, radius: 5.5 * k });
  Object.assign(side, { x: x - 2.9 * k, y: 1.3 * k, z: z - 1.1 * k, radius: 4.5 * k });
}

export class Show {
  /** wer gerade dran ist (BROOD) und sein Körper – null, solange der Nächste noch nicht da ist */
  at: number;
  e: Enemy | null = null;
  /** So viele hat man hier schon erlegt */
  kills = 0;
  /** bis der Nächste kommt (s) */
  private wait = 0;
  private cool = 0;
  /** was er gerade tut (ROUND), und wie lange schon */
  private step = 0;
  private t = 0;
  private blows = 0;
  /** So weit hat ihn der letzte Schuss zurückgestoßen (Schritt) */
  private shove = 0;
  private far = 0;
  private side = 1;

  constructor(
    private readonly g: Game,
    at: number,
  ) {
    g.staged = true;
    g.director.off = true;
    // (sonst stünde nach dem fünften die ganze Halle unter Blut)
    g.gore.dries = true;
    this.at = at;
    this.far = this.reach;
    this.call();
  }

  get kin(): Kin {
    return BROOD[this.at];
  }

  /** Wie viel er noch aushält (0..1) */
  get left(): number {
    const { e } = this;
    if (!e || e.state === S_DYING) return 0;
    return e.state === S_DOWN ? 0 : Math.max(0, e.hp / e.maxHp);
  }

  /** So weit steht die Kamera weg */
  private get reach(): number {
    const { kin } = this;
    return kin.far ?? 0.45 + 1.4 * size(kin);
  }

  private call(rise = RISE): void {
    const { g } = this;
    const e = (this.e = call(g, this.kin, SPOT.x, SPOT.z));
    e.posed = true;
    e.spawnT = rise;
    if (e.type === 'lord') {
      e.dieT = 1.3;
      g.boss = e;
    } else g.boss = null;
    // wer vorher hier fiel, vergeht, solange der Nächste aufsteht – sein Blut bleibt
    for (const b of g.gang.bodies) b.end = Math.min(b.end ?? 1e9, b.t);
    // (auch der Alb zeigt sich)
    e.fuse = 1e9;
    dim(g, this.kin);
    figureOf(e).yaw = Math.atan2(g.z - e.z, g.x - e.x);
    this.shove = 0;
    this.step = this.kills % 2 ? 1 : 0;
    this.t = 0;
  }

  /** Blättert weiter. Wer da war, löst sich auf und sein Blut mit ihm */
  turn(at: number): void {
    const { g } = this;
    this.at = ((at % BROOD.length) + BROOD.length) % BROOD.length;
    g.enemies.length = 0;
    g.blasts.length = 0;
    for (const b of g.gang.bodies) b.end = Math.min(b.end ?? b.t, b.t);
    g.gore.rinse();
    g.decals.length = 0;
    this.wait = 0;
    this.call(0.34);
  }

  /** Ein Schuss auf ihn (at: dorthin, sonst irgendwo in den Leib). true, wenn es geknallt hat */
  shoot(at?: { x: number; y: number }): boolean {
    if (this.cool > 0) return false;
    this.cool = PACE;
    const { g, e } = this;
    const alive = e !== null && e.state !== S_DYING;
    const d = e?.def ?? ENEMIES[this.kin.type];
    const heap = e?.state === S_DOWN;
    // wohin: in den Leib – ist da keiner mehr, in das, was von ihm übrig ist
    const x = at?.x ?? SPOT.x + rand(-0.16, 0.16),
      y = alive ? (heap ? 0.15 : Math.max(0.12, at?.y ?? e.y + d.fly + d.h * rand(0.38, 0.8))) : 0.06,
      z = alive ? e.z + 0.1 : SPOT.z + rand(-0.5, 0.3);
    this.bang(x, y, z);
    // (daneben ist daneben: Dann hat nur der Boden etwas abbekommen)
    if (alive && at && Math.abs(at.x - e.x) > d.w * 0.62) return true;
    if (!alive) {
      g.gore.blast(x, 0.12, z, 16);
      g.sfx.hit();
      return true;
    }
    const gone = heap ? e.hp : e.maxHp / this.kin.shots + 1e-3;
    const last = e.hp - gone <= 1e-3,
      boom = last && !heap && (this.kills + 1) % BOOM_EVERY === 0;
    const dx = x - g.x,
      dz = z - g.z,
      l = Math.hypot(dx, dz) || 1;
    if (boom) this.explode(x, e.y + d.fly + d.h * 0.45, z);
    // (was er abbekommt, soll man sehen: Es spritzt mehr als im Kampf, und unter ihm steht es bald)
    const heft = Math.max(1, d.h);
    g.gore.flood(e, x, y, z, (last ? 150 : 60) * heft, (last ? 19 : 7) * heft);
    this.shove = Math.min(0.3, this.shove + 0.05 + 0.02 * d.knock);
    g.damage(e, gone, dx / l, dz / l, x, y, z, false, boom);
    g.sfx.hit();
    if ((e.state as number) !== S_DYING) return true;
    this.fell();
    return true;
  }

  /** Er ist hin: Der Nächste macht sich auf den Weg */
  private fell(): void {
    this.kills++;
    this.wait = NEXT + (this.kin.type === 'lord' ? 1.3 : 0);
  }

  /** Mündungsfeuer, Leuchtspur, Knall – bis (x, y, z) */
  private bang(x: number, y: number, z: number): void {
    const { g } = this;
    this.side = -this.side;
    const c = Math.cos(g.yaw),
      s = Math.sin(g.yaw),
      lat = MUZZLE.right * (0.6 + 0.4 * this.side);
    g.tracers.push({ ax: g.x + c * MUZZLE.ahead - s * lat, ay: EYE - MUZZLE.down, az: g.z + s * MUZZLE.ahead + c * lat, bx: x, by: y, bz: z, t: 0, life: 0.07, col: POWDER, w: 0.012 });
    g.flashes.push({ x, y, z: z + 0.1, radius: 2.4, col: POWDER, t: 0, life: 0.09, ball: 0 });
    g.flare.fire(lat, POWDER);
    g.shake = Math.min(0.7, g.shake + 0.12);
    g.feel.fire(0.35, this.side);
    g.sfx.play(klang.shot, 'lead', 3, false, true, this.side);
  }

  /** ... und wenn es ihn zerreißt */
  private explode(x: number, y: number, z: number): void {
    const { g } = this;
    g.flashes.push({ x, y, z, radius: 6, col: FIRE, t: 0, life: 0.3, ball: 0.5, far: 1.2 });
    g.rings.push({ x, z, radius: 2.2, col: FIRE, t: 0, life: 0.3, glow: 0 });
    g.parts.burst(x, y, z, 26, FIRE, 5.5, 0.5, 0.06, 2.5);
    g.shake = Math.min(1.6, g.shake + 0.8);
    g.sfx.boom(0.9);
  }

  update(dt: number): void {
    const { g } = this;
    this.cool = Math.max(0, this.cool - dt);
    this.far = damp(this.far, this.reach, 9, dt);
    const e = this.e;
    if (e && e.state !== S_DYING) this.pose(e, dt);
    else if ((this.wait -= dt) <= 0) this.call();
    light(g, SPOT.x, SPOT.z, 0.55 + 0.45 * size(this.kin));
    // (ihm selbst geschieht hier nichts)
    g.iframes = 9;
    g.hp = g.maxHp;
    g.update(dt, IDLE);
    this.tidy();
    // (es hat ihn ohne unser Zutun erwischt: Der Blähling platzt von selbst)
    if (e && e === this.e && e.state === S_DYING && this.wait <= 0) this.fell();
    if (e?.gone && e === this.e) this.e = null;
  }

  /** Was der Kampf sonst liegen lässt, gibt es hier nicht; und wer nicht dran ist, verschwindet (Flaschenteufel des Marodeurs) */
  private tidy(): void {
    const { g } = this;
    clear(g);
    for (const o of g.enemies) if (o !== this.e) o.gone = true;
  }

  /** Sagt ihm, was er tut, und legt ihm den Boden unter die Füße */
  private pose(e: Enemy, dt: number): void {
    const { g } = this;
    const f = figureOf(e);
    e.fuse = 1e9;
    this.shove *= Math.exp(-6 * dt);
    const k = Math.exp(-7 * dt);
    e.kx *= k;
    e.kz *= k;
    const [px, pz] = [e.x, e.z];
    e.z = SPOT.z - this.shove;
    e.x = SPOT.x;
    if (e.type === 'bat') e.y = 0.02 + 0.1 * Math.sin(g.time * 2.1);
    // (der Stoß ist kein Schritt)
    f.px += e.x - px;
    f.pz += e.z - pz;
    if (e.state === S_SPAWN || e.state === S_DOWN) {
      this.t = 0;
      return;
    }
    this.t += dt;
    // (danach wechseln die Bilder derer, die keine Figur sind)
    e.anim += dt * (ROUND[this.step] === 'run' ? 1.6 : 1);
    const does = ROUND[this.step];
    if (does === 'strike') this.strike(e);
    else if (does !== 'stand') {
      // eine Runde auf der Stelle: Er läuft einmal im Kreis und zeigt sich von allen Seiten
      const a = Math.atan2(g.z - e.z, g.x - e.x) + TURN * (this.t / LASTS[does]);
      const v = e.def.speed * (does === 'walk' ? STROLL : 1);
      f.px = e.x - Math.cos(a) * v * dt;
      f.pz = e.z - Math.sin(a) * v * dt;
      e.vx = Math.cos(a) * v;
      e.vz = Math.sin(a) * v;
      if (e.type === 'thief') e.act = 1;
    } else {
      e.vx = e.vz = 0;
      if (e.type === 'thief') e.act = 0;
    }
    if (does === 'strike' || this.t < LASTS[does]) return;
    this.next();
  }

  private next(): void {
    this.step = (this.step + 1) % ROUND.length;
    this.t = 0;
  }

  /** Er holt aus, schlägt zu und fasst sich wieder */
  private strike(e: Enemy): void {
    const { g } = this;
    const { def } = e;
    const set = (state: number): void => {
      e.state = state;
      e.t = 0;
    };
    // (das Irrlicht holt nicht aus, und der Langfinger tut keinem etwas)
    if (!def.windup) return this.next();
    if (e.state === S_CHASE) {
      if (this.t > 0.1) return this.next();
      e.vx = e.vz = 0;
      e.struck = false;
      // (der Fürst zaubert reihum, das Rippenmaul klappt jedes zweite Mal die Brust auf)
      e.act = e.type === 'lord' ? this.blows % 3 : e.type === 'maw' && this.blows & 1 ? ACT_SPEW : 0;
      e.volley = 0;
      this.blows++;
      set(S_WINDUP);
    } else if (e.state === S_WINDUP) {
      if (e.t < (e.type === 'lord' ? g.lord.windup(e) : def.windup)) return;
      // (einen Blähling fasst nichts mehr: Er platzt)
      if (e.type === 'bloater') g.kill(e, false);
      else {
        e.struck = true;
        set(S_RECOVER);
      }
    } else if (e.state === S_RECOVER && e.t >= Math.max(def.recover, 0.5)) {
      e.act = 0;
      set(S_CHASE);
      this.t = 1;
    }
  }

  /** Der Blick auf ihn: Er steht links, rechts ist Platz für die Tafel. wide = Breite durch Höhe, tan = Tangens des halben Blickwinkels in der Höhe */
  camera(wide: number, tan: number): Camera {
    const { g } = this;
    g.x = SPOT.x + this.far * tan * wide * ASIDE;
    g.z = SPOT.z + this.far;
    g.yaw = -Math.PI / 2;
    return { x: g.x, y: EYE, z: g.z, yaw: g.yaw, roll: 0 };
  }

  /** Was unter dem Zeiger liegt, dort, wo er steht: (nx, ny) von -1 bis 1, nach rechts und nach oben */
  aim(nx: number, ny: number, wide: number, tan: number): { x: number; y: number } {
    return { x: this.g.x + nx * this.far * tan * wide, y: EYE + ny * this.far * tan };
  }
}

/** Wie groß er im Bild ist (Schritt) */
const size = (k: Kin): number => SIZES[k.key] ?? 1;
const SIZES: Record<string, number> = {
  skull: 0.9,
  imp: 0.8,
  thief: 0.75,
  bat: 1.1,
  bloater: 1.15,
  toad: 1.05,
  maw: 1.2,
  brute: 1.35,
  flayer: 1.35,
  ringer: 1.3,
  marauder: 1.3,
  rattler: 1.2,
  revenant: 1.2,
  wraith: 1.25,
  alb: 1.2,
  banshee: 1.2,
  basilisk: 1.2,
  'lord.gruft': 2.25,
  'lord.ash': 2.25,
  'lord.bone': 2.25,
  'lord.hell': 2.2,
  'lord.mist': 2.4,
  'lord.storm': 2.4,
  'lord.sun': 2.4,
  'lord.bell': 2.4,
};

/** Beute, Segen und Zorn gibt es im Raum der Brut nicht */
function clear(g: Game): void {
  g.pickups.length = 0;
  g.choiceT = g.owed = 0;
  g.choice = null;
  g.lord.kills = 0;
}

/** So viele stehen höchstens zugleich gegen einen – und einer mehr je Runde, bis dahin */
const crowd = (k: Kin): number => (k.type === 'lord' ? 1 : k.shots < 3 ? 8 : k.shots > 4 ? 3 : 5);

/** Der Kampf: Jetzt lebt er. Fallen alle, kommt einer mehr. Man selbst kann nicht sterben */
export class Trial {
  /** So viele sind gefallen */
  kills = 0;
  private round = 0;
  private wait = 0.9;
  /** Diese liegen schon – ihr Blut ist vergossen */
  private readonly spent = new WeakSet<Enemy>();

  constructor(
    private readonly g: Game,
    readonly at: number,
  ) {
    g.staged = true;
    g.director.off = true;
    // (mit einer kalten Pistole wäre man an einem Koloss lange zugange)
    g.heat = 0.62;
    light(g, g.x, g.z, 1);
    // (im Kampf stehen sie weiter weg, und man muss sehen, was kommt)
    dim(g, this.kin, 1.9);
  }

  get kin(): Kin {
    return BROOD[this.at];
  }

  update(dt: number): void {
    const { g, kin } = this;
    clear(g);
    g.heat = Math.max(g.heat, 0.5);
    g.hp = Math.min(g.maxHp, g.hp + 14 * dt);
    // (gezählt wird, wer fällt, nicht, wer verschwindet)
    this.kills = g.kills;
    // (hier darf der Boden schwimmen: Wer fällt, blutet mehr als in der Partie, und nichts trocknet)
    for (const e of g.enemies) {
      if (e.state !== S_DYING || this.spent.has(e)) continue;
      this.spent.add(e);
      const heft = Math.max(1, e.def.h);
      g.gore.flood(e, e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, 230 * heft, 52 * heft);
    }
    if (g.enemies.some((e) => e.state !== S_DYING)) this.wait = 1.4;
    else if ((this.wait -= dt) <= 0) {
      const n = Math.min(crowd(kin), ++this.round);
      for (let i = 0; i < n; i++) {
        // vor einem, in einem Bogen, und nie hinter der Mauer
        const a = g.yaw + (n > 1 ? (i / (n - 1) - 0.5) * 1.5 : 0),
          d = 6 + (i & 1);
        const x = Math.min(56, Math.max(5, g.x + Math.cos(a) * d)),
          z = Math.min(56, Math.max(5, g.z + Math.sin(a) * d));
        const e = call(g, kin, x, z);
        if (e.type !== 'lord') continue;
        g.boss = e;
        e.spawnT = 1.3;
        e.dieT = 1.5;
        e.cool = 0.7;
        g.sfx.bossSpawn();
      }
    }
    // das Licht geht mit: eines über einem selbst, eines über dem Nächsten, eines dahinter
    const near = g.enemies.reduce<Enemy | null>((a, e) => (!a || Math.hypot(e.x - g.x, e.z - g.z) < Math.hypot(a.x - g.x, a.z - g.z) ? e : a), null);
    const [key, back, side, low] = g.arena.lights;
    const c = Math.cos(g.yaw),
      s = Math.sin(g.yaw);
    const go = (l: { x: number; y: number; z: number; radius: number }, x: number, y: number, z: number, radius: number, k: number): void => {
      l.x = damp(l.x, x, k, dt);
      l.y = damp(l.y, y, k, dt);
      l.z = damp(l.z, z, k, dt);
      l.radius = damp(l.radius, radius, k, dt);
    };
    go(key, g.x + c * 4.5, 3.2, g.z + s * 4.5, 11, 5);
    go(back, near ? near.x + c * 1.4 : g.x + c * 6, 2.6, near ? near.z + s * 1.4 : g.z + s * 6, 8, 5);
    // (und eines vor ihm: Man soll sein Gesicht sehen)
    go(low, near ? near.x - c * 1.6 : g.x + c * 4, 1.9, near ? near.z - s * 1.6 : g.z + s * 4, 6, 6);
    go(side, g.x + c * 9, 2, g.z + s * 9, 9, 3);
  }
}
