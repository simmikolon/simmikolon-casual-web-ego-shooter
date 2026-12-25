// Die Bande im Turm (Modus Turmsturm): Schläger, Schütze, Söldner, Gardist, Brecher – Menschen statt Brut. Der Schläger
// läuft und schlägt wie jeder Nahkämpfer (foot.step); hier steht, was neu ist: der Schütze, der Abstand
// hält, mit dem Laservisier zielt und dann einen Feuerstoß abgibt; der Söldner, der stur auf einen zugeht,
// beide Läufe auf einmal abfeuert und dann nachladen muss; der Gardist, der im Seitwärtsgehen aus zwei Uzis
// feuert und sich unter Beschuss abrollt; der Brecher, der langsam anrückt, aus der
// Schrotflinte feuert und mit dem Kolben zuschlägt; und die Posten – wer auf einer Etage Wache steht,
// rührt sich erst, wenn er den Spieler sieht, hört oder gewarnt wird.
//
// Ihre Kugeln sind Geschosse wie alle anderen (ai/shots.ts, Art BULLET): man sieht sie kommen und weicht
// ihnen aus. Niedrige Möbel halten sie nicht auf – hohe (Schränke, Stellwände, Säulen) sind Deckung.
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { RGB } from '../../gfx/renderer';
import { angDiff, clamp, rand } from '../../core/util';
import { INTRO_TIME, S_CHASE, S_DYING, S_RECOVER, S_WINDUP } from '../common';
import { animate, doff, fall, figureOf, fired, stir, stroll, type Body } from '../draw/bande';
import { tmpDir } from './common';

/** Funken von der Weste des Söldners; sein Leder, das Barett des Gardisten (für die Hinweiszeile) */
const SPARK: RGB = [1, 0.72, 0.3],
  BUFF: RGB = [0.9, 0.66, 0.36],
  WINE: RGB = [0.95, 0.36, 0.48];
/** Shot.kind der Kugeln */
export const BULLET = 9;
/** in dieser Höhe sitzt die Mündung */
export const GUN_Y = 0.62;

/**
 * Schütze: weiter weg als GUN_FAR rückt er auf, näher als GUN_NEAR weicht er zurück, dazwischen geht er
 * seitwärts. Sein Visier folgt dem Spieler den ersten Teil (AIM_LOCK) des Zielens und rastet dann ein;
 * der Feuerstoß (GUN_BURST Kugeln im Abstand GUN_GAP) wandert dem Spieler nur träge nach (GUN_TURN je
 * Kugel) – wer in Bewegung bleibt, wird verfehlt.
 */
const GUN_FAR = 9.5,
  GUN_NEAR = 3.6,
  GUN_BURST = 3,
  GUN_GAP = 0.11,
  GUN_TURN = 0.07,
  GUN_SPREAD = 0.035,
  GUN_SPEED = 12.5;
export const AIM_LOCK = 0.6;
/**
 * Brecher: Schrotflinte bis SHOT_REACH – so lange zielt er, so viele Schrote in diesem Fächer, so
 * schnell und so weit fliegen sie, so viel richtet jedes an; danach lädt er durch.
 */
export const HEAVY_AIM = 0.75;
const SHOT_REACH = 7.5,
  SHOT_PELLETS = 5,
  SHOT_FAN = 0.2,
  SHOT_SPEED = 9.5,
  SHOT_LIFE = 0.85,
  SHOT_DMG = 12,
  SHOT_PUMP = 0.9;
/**
 * Söldner: bis MERC_REACH feuert er, und zwar beide Läufe: so viele Schrote in diesem Fächer. Eine Ladung trifft nur
 * einmal (danach ist der Spieler kurz unverwundbar) – dafür mit Wucht: MERC_NEAR aus nächster Nähe, MERC_FAR auf Reichweite.
 * Näher als MERC_STALK nimmt er die Flinte an die Schulter und geht langsamer (MERC_PACE). Der Tritt (MERC_KICK = so
 * lange holt er aus) wirft den Spieler zurück; so lange danach tritt er nicht wieder. MERC_PLATE = das lässt die Weste durch.
 */
const MERC_REACH = 6.4,
  MERC_STALK = 7.6,
  MERC_PACE = 0.72,
  MERC_LOCK = 0.68,
  MERC_PELLETS = 10,
  MERC_FAN = 0.24,
  MERC_SPEED = 11,
  MERC_LIFE = 0.72,
  MERC_NEAR = 34,
  MERC_FAR = 18,
  MERC_KICK = 0.34,
  MERC_KICK_TIME = 0.55,
  MERC_KICK_COOL = 2.6,
  MERC_SHOVE = 17,
  MERC_PLATE = 0.5;
/**
 * Gardist: weiter weg als UZI_FAR rückt er auf, näher als UZI_NEAR weicht er. Eine Garbe hat UZI_ROUNDS Kugeln im
 * Abstand UZI_GAP; sie setzt um UZI_OFF neben dem Spieler an und wandert ihm je Kugel höchstens um UZI_TURN nach –
 * wer in Bewegung bleibt, läuft ihr davon. Die Rolle dauert ROLL_TIME, trägt ihn mit ROLL_SPEED zur Seite; danach
 * rollt er ROLL_COOL lang nicht wieder: dann ist er fällig.
 */
const UZI_FAR = 8,
  UZI_NEAR = 3,
  UZI_ROUNDS = 18,
  UZI_GAP = 0.07,
  UZI_OFF = 0.42,
  UZI_TURN = 0.05,
  UZI_SPREAD = 0.045,
  UZI_SPEED = 11.5,
  UZI_PACE = 0.62,
  ROLL_SPEED = 5,
  ROLL_COOL = 2.8;
export const ROLL_TIME = 0.52;
/**
 * Posten: so nah bemerkt er den Spieler in jedem Fall, so weit sieht er (über Möbel hinweg), so weit
 * hört er dessen Schüsse und so weit trägt der Ruf eines Kameraden
 */
const POST_NEAR = 4.2,
  POST_SIGHT = 13,
  POST_HEAR = 15,
  POST_CALL = 8.5;

export class Gang {
  /** der Spieler hat in diesem Augenblick geschossen */
  private noise = false;
  /** > 0: gerade hat einer gerufen – der nächste Ruf wartet */
  private shoutT = 0;
  /** wie viele Posten noch nichts ahnen (für Anzeige und Auswertung) */
  idle = 0;
  /** wer in dieser Partie schon vorgestellt ist */
  private readonly met = new Set<Enemy['type']>();
  /** die Gefallenen: sie bleiben eine Weile liegen (und ein Hut, der einem vom Kopf geflogen ist) */
  readonly bodies: Body[] = [];

  constructor(private readonly g: Game) {}

  /** Einmal je Bild, vor der Schleife über alle. */
  tick(dt: number): void {
    const g = this.g;
    for (const e of g.enemies) if (e.def.drawn && e.state !== S_DYING) animate(g, e, dt);
    if (this.bodies.length) stir(g, this.bodies, dt);
    this.shoutT = Math.max(0, this.shoutT - dt);
    let idle = 0,
      ears = false;
    for (const e of g.enemies) {
      if (e.def.human) ears = true;
      if (e.post && e.state !== S_DYING) idle++;
    }
    this.idle = idle;
    // (nur die Bande horcht: Posten schreckt ein Schuss auf, Schützen treibt er zurück in die Deckung)
    this.noise = ears && g.gun.muzzle > 0.6;
  }

  /** Freie Schussbahn zum Spieler: über Schreibtische hinweg, nicht durch Wände. */
  private clear(e: Enemy): boolean {
    const g = this.g;
    return g.arena.sight(e.x, e.y + GUN_Y, e.z, g.x, g.y + 0.5, g.z);
  }

  /** Beim ersten Mal in einer Partie: wer da kommt, und was gegen ihn hilft. */
  private present(e: Enemy, title: string, tip: string, col: RGB): void {
    const g = this.g;
    if (!g.rules.presents || this.met.has(e.type)) return;
    this.met.add(e.type);
    g.introQueue.push({ title, tip, col, time: INTRO_TIME });
  }

  /** Zielt der Spieler gerade auf ihn – so genau, dass ein Schuss sitzen könnte? */
  private inSights(dist: number, ux: number, uz: number): boolean {
    const g = this.g;
    const c = Math.cos(g.yaw),
      s = Math.sin(g.yaw);
    return -(ux * c + uz * s) > 0 && Math.abs(ux * s - uz * c) * dist < 0.75;
  }

  // ---- Posten

  /**
   * Ein Posten, der noch nichts ahnt: steht er weiter still (true)? Er wird aufmerksam, wenn er
   * getroffen ist, den Spieler sieht, ihn kommen oder schießen hört – oder ein Kamerad ihn ruft.
   */
  waits(e: Enemy, dist: number, dt: number): boolean {
    const g = this.g;
    if (g.dead) return true;
    let wake = e.hp < e.maxHp || dist < POST_NEAR || (this.noise && dist < POST_HEAR);
    if (!wake && e.aim > 0) {
      // gerufen: einen Atemzug später ist er auf den Beinen
      e.aim -= dt;
      wake = e.aim <= 0;
    }
    if (!wake && dist < POST_SIGHT) {
      e.senseT -= dt;
      if (e.senseT <= 0) {
        e.senseT = 0.2;
        wake = g.arena.los(e.x, e.z, g.x, g.z, g.arena.shot);
      }
    }
    if (!wake) {
      stroll(g, e, dt);
      return true;
    }
    this.wake(e);
    return false;
  }

  /** Der Posten ist gewarnt: er geht los – und ruft die anderen in Hörweite. */
  wake(e: Enemy): void {
    const g = this.g;
    if (!e.post) return;
    g.rules.raise();
    e.post = false;
    e.aim = 0;
    e.track = Math.min(e.track, 0);
    // der Schreck: einen Augenblick braucht er, bis er anlegt
    e.cool = Math.max(e.cool, rand(0.3, 0.7));
    if (this.shoutT <= 0) {
      this.shoutT = 0.7;
      g.sfx.shout(g.volAt(e.x, e.z));
    }
    this.cry(e.x, e.z);
  }

  /** Ein Ruf (oder ein Schrei): Posten in Hörweite werden kurz darauf aufmerksam. */
  cry(x: number, z: number): void {
    for (const o of this.g.enemies) {
      if (!o.post || o.aim > 0 || o.state === S_DYING) continue;
      const d = Math.hypot(o.x - x, o.z - z);
      if (d < POST_CALL) o.aim = 0.25 + d * 0.06 + rand(0, 0.3);
    }
  }

  /** Alle Posten gehen los (die Etage ist fast leer, oder der Spieler lässt sie links liegen). */
  rouse(): void {
    for (const o of this.g.enemies) if (o.post && o.aim <= 0 && o.state !== S_DYING) o.aim = rand(0.2, 1.6);
  }

  /** Einer ist gefallen: ab jetzt zeigt ihn das Bild als Toten. torn: dem Rippenmaul hat es die Brust zerrissen */
  falls(e: Enemy, torn = false): void {
    this.bodies.push(fall(this.g, e, torn));
    // (wer den Hut noch aufhat, verliert ihn jetzt)
    if (e.type === 'merc' && !figureOf(e).bare) this.bodies.push(doff(this.g, e));
  }

  // ---- Schütze

  /** Eine Kugel aus dem Lauf von e, in Richtung a. */
  private bullet(e: Enemy, a: number, speed: number, life: number, dmg: number, side = e.type === 'gunner' ? 0.13 : 0.18, rise = e.type === 'gunner' ? 0 : 0.17): void {
    const g = this.g;
    const cx = Math.cos(a),
      cz = Math.sin(a);
    const sv = speed * g.diff.speed;
    // steht der Spieler deutlich höher oder tiefer (Freitreppe, Empore), zielt er hinauf bzw. hinab
    const dy = g.y - e.y;
    const vy = Math.abs(dy) > 0.3 ? (clamp(dy + 0.5 - GUN_Y, -4, 4) / Math.max(1.5, Math.hypot(g.x - e.x, g.z - e.z))) * sv : 0;
    g.shots.list.push({ x: e.x + cx * 0.42, y: e.y + GUN_Y, z: e.z + cz * 0.42, vx: cx * sv, vy, vz: cz * sv, life, kind: BULLET, dmg, side, rise });
  }

  gunner(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, fast: boolean): void {
    const g = this.g;
    const d = e.def;
    let wx = 0,
      wz = 0;
    // (fuse: wie lange das Mündungsfeuer noch steht)
    e.fuse = Math.max(0, e.fuse - dt);
    if (e.state === S_CHASE) {
      const clear = dist < d.reach + 4 && this.clear(e);
      // ab und zu wechselt er die Seite, nach der er ausweicht
      e.wheelT -= dt;
      if (e.wheelT <= 0) {
        e.wheelT = rand(0.9, 2.4);
        e.wheel = Math.random() < 0.5 ? 1 : -1;
      }
      // (act: 0 = er läuft, 1 = er weicht aus und behält den Spieler im Auge)
      e.act = !clear || dist > GUN_FAR ? 0 : 1;
      if (e.act === 0) {
        wx = nx * spd;
        wz = nz * spd;
      } else if (dist < GUN_NEAR) {
        wx = (-ux * 0.8 - uz * e.wheel * 0.5) * spd;
        wz = (-uz * 0.8 + ux * e.wheel * 0.5) * spd;
      } else {
        wx = -uz * e.wheel * spd * 0.55;
        wz = ux * e.wheel * spd * 0.55;
      }
      if (clear && dist < d.reach && e.cool <= 0 && !g.dead) {
        e.state = S_WINDUP;
        e.t = 0;
        e.leapX = ux;
        e.leapZ = uz;
      }
    } else if (e.state === S_WINDUP) {
      // er legt an: das Visier folgt dem Spieler – und rastet ein, kurz bevor er abdrückt
      if (e.t < d.windup * AIM_LOCK) {
        e.leapX = ux;
        e.leapZ = uz;
      }
      if (e.t >= d.windup) {
        e.state = S_RECOVER;
        e.t = 0;
        e.volley = GUN_BURST;
        e.leapT = 0;
        e.aim = Math.atan2(e.leapZ, e.leapX);
      }
    } else if (e.volley > 0) {
      // Feuerstoß: jede Kugel wandert dem Spieler ein Stück nach
      e.leapT -= dt;
      if (e.leapT <= 0) {
        e.leapT += GUN_GAP;
        e.volley--;
        e.aim += clamp(angDiff(Math.atan2(uz, ux), e.aim), -GUN_TURN, GUN_TURN);
        this.bullet(e, e.aim + rand(-GUN_SPREAD, GUN_SPREAD), GUN_SPEED, 1.7, d.damage);
        e.fuse = 0.07;
        fired(g, e);
        g.sfx.gunfire(g.volAt(e.x, e.z));
      }
    } else if (e.t >= GUN_BURST * GUN_GAP + d.recover) {
      e.state = S_CHASE;
      e.cool = rand(1.3, 2.1) * (fast ? 0.6 : 1);
    }
    tmpDir.x = wx;
    tmpDir.z = wz;
  }

  // ---- Söldner

  /** Die Weste des Söldners: was von einem Treffer durchkommt. Hält sie noch, springen Funken. */
  plated(e: Enemy, dmg: number, x: number, y: number, z: number): number {
    const g = this.g;
    if (figureOf(e).bare) return dmg;
    g.parts.burst(x, y, z, 5, SPARK, 3.2, 0.3, 0.035, 2.4);
    g.sfx.clink();
    return dmg * MERC_PLATE;
  }

  /** act: beim Anrücken 1 = die Flinte an der Schulter; beim Angriff 0 = Tritt, 1 = beide Läufe. wheelT: so lange tritt er nicht wieder. */
  merc(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, level: boolean, fast: boolean): void {
    const g = this.g;
    const d = e.def;
    let wx = 0,
      wz = 0;
    e.fuse = Math.max(0, e.fuse - dt);
    e.wheelT -= dt;
    if (e.state === S_CHASE) {
      const clear = dist < MERC_STALK && this.clear(e);
      if (clear) this.present(e, 'NEU: SÖLDNER', 'ER FEUERT BEIDE LÄUFE AUF EINMAL - SCHLAG ZU, WENN ER NACHLÄDT', BUFF);
      e.act = clear ? 1 : 0;
      // (dicht vor einem bleibt er stehen: er will schießen, nicht rempeln)
      const v = dist < 0.9 ? 0 : spd * (clear ? MERC_PACE : 1);
      wx = nx * v;
      wz = nz * v;
      if (!g.dead) {
        if (dist < d.reach && level && e.wheelT <= 0) {
          e.state = S_WINDUP;
          e.t = 0;
          e.act = 0;
        } else if (e.cool <= 0 && dist < MERC_REACH && clear) {
          e.state = S_WINDUP;
          e.t = 0;
          e.act = 1;
          e.leapX = ux;
          e.leapZ = uz;
          g.sfx.cock(g.volAt(e.x, e.z));
        }
      }
    } else if (e.state === S_WINDUP) {
      if (e.act === 0) {
        if (e.t >= MERC_KICK) {
          if (dist < d.reach + 0.45 && level) {
            const hp = g.hp;
            g.hurt(d.damage, e.x, e.z, e.type);
            if (g.hp < hp) g.shove(ux, uz, MERC_SHOVE);
            g.sfx.boot(g.volAt(e.x, e.z));
          }
          e.wheelT = MERC_KICK_COOL;
          e.state = S_RECOVER;
          e.t = 0;
        }
      } else {
        if (e.t < d.windup * MERC_LOCK) {
          e.leapX = ux;
          e.leapZ = uz;
        }
        if (e.t >= d.windup) {
          const a = Math.atan2(e.leapZ, e.leapX);
          const dmg = MERC_NEAR + (MERC_FAR - MERC_NEAR) * clamp((dist - 1.5) / (MERC_REACH - 1.5), 0, 1);
          for (let i = 0; i < MERC_PELLETS; i++) {
            this.bullet(e, a + ((i / (MERC_PELLETS - 1)) * 2 - 1) * MERC_FAN + rand(-0.025, 0.025), MERC_SPEED * rand(0.86, 1.1), MERC_LIFE, dmg);
          }
          const vol = g.volAt(e.x, e.z);
          e.fuse = 0.13;
          g.sfx.bothBarrels(vol);
          g.shake = Math.min(2.5, g.shake + 0.6 * vol);
          e.state = S_RECOVER;
          e.t = 0;
        }
      }
    } else if (e.t >= (e.act === 1 ? d.recover : MERC_KICK_TIME)) {
      if (e.act === 1) e.cool = rand(1.1, 2) * (fast ? 0.6 : 1);
      else e.cool = Math.max(e.cool, 0.4);
      e.state = S_CHASE;
    }
    tmpDir.x = wx;
    tmpDir.z = wz;
  }

  // ---- Gardist

  /**
   * act: beim Anrücken 0 = er läuft, 1 = er tänzelt seitwärts und behält den Spieler im Auge; beim Angriff
   * 1 = er legt an bzw. feuert, 2 = er rollt sich ab, 3 = er lädt nach. wheel = seine Seite, leapD = Pause bis zur nächsten Rolle
   */
  trooper(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, fast: boolean): void {
    const g = this.g;
    const d = e.def;
    let wx = 0,
      wz = 0;
    e.fuse = Math.max(0, e.fuse - dt);
    e.leapD = Math.max(0, e.leapD - dt);
    if (e.state === S_CHASE) {
      const clear = dist < d.reach + 4 && this.clear(e);
      if (clear && dist < d.reach) this.present(e, 'NEU: GARDIST', 'SEINE GARBE WANDERT DIR NACH - LAUF WEITER, BIS ER NACHLÄDT', WINE);
      e.wheelT -= dt;
      if (e.wheelT <= 0) {
        e.wheelT = rand(1.2, 2.8);
        e.wheel = Math.random() < 0.5 ? 1 : -1;
      }
      e.act = !clear || dist > UZI_FAR ? 0 : 1;
      if (e.act === 0) {
        wx = nx * spd;
        wz = nz * spd;
      } else {
        // seitwärts, dabei hält er seinen Abstand
        const back = dist < UZI_NEAR ? 0.8 : dist < UZI_NEAR + 1.5 ? 0.25 : 0;
        wx = (-uz * e.wheel * 0.7 - ux * back) * spd;
        wz = (ux * e.wheel * 0.7 - uz * back) * spd;
      }
      const scared = e.act === 1 && e.leapD <= 0 && !g.dead && (e.flash > 0.1 || dist < 1.8 || (this.noise && dist < 11 && this.inSights(dist, ux, uz)));
      if (scared && this.tumble(e, ux, uz)) {
        // (die Rolle übernimmt)
      } else if (clear && dist < d.reach && e.cool <= 0 && !g.dead) {
        e.state = S_WINDUP;
        e.t = 0;
        e.act = 1;
        g.sfx.swing(g.volAt(e.x, e.z) * 0.6);
      }
    } else if (e.state === S_WINDUP) {
      if (e.act === 2) {
        // am Ende läuft die Rolle aus
        const v = ROLL_SPEED * (e.t < ROLL_TIME * 0.7 ? 1 : 0.45);
        wx = e.leapX * v;
        wz = e.leapZ * v;
        e.vx = wx;
        e.vz = wz;
        if (e.t >= ROLL_TIME) {
          e.state = S_CHASE;
          e.act = 1;
          e.leapD = ROLL_COOL * (fast ? 0.7 : 1);
          e.cool = Math.min(e.cool, 0.2);
        }
      } else if (e.t >= d.windup) {
        e.state = S_RECOVER;
        e.t = 0;
        e.act = 1;
        e.volley = UZI_ROUNDS;
        e.leapT = 0;
        // die Garbe setzt auf der Seite an, zu der er hin geht
        e.aim = Math.atan2(uz, ux) + UZI_OFF * e.wheel;
      }
    } else if (e.volley > 0) {
      // im Seitwärtsgehen, abwechselnd rechts und links
      wx = -uz * e.wheel * spd * UZI_PACE;
      wz = ux * e.wheel * spd * UZI_PACE;
      e.leapT -= dt;
      if (e.leapT <= 0) {
        e.leapT += UZI_GAP;
        e.volley--;
        e.aim += clamp(angDiff(Math.atan2(uz, ux), e.aim), -UZI_TURN, UZI_TURN);
        this.bullet(e, e.aim + rand(-UZI_SPREAD, UZI_SPREAD), UZI_SPEED, 1.25, d.damage, e.volley & 1 ? -0.2 : 0.2, 0.2);
        e.fuse = 0.05;
        fired(g, e);
        g.sfx.uzi(g.volAt(e.x, e.z));
        if (e.volley === 0) {
          e.act = 3;
          e.t = 0;
        }
      }
    } else if (e.t >= d.recover) {
      e.state = S_CHASE;
      e.act = 1;
      e.cool = rand(0.9, 1.7) * (fast ? 0.6 : 1);
    }
    tmpDir.x = wx;
    tmpDir.z = wz;
  }

  /** Er rollt sich ab: quer zum Spieler, dorthin, wo Platz ist. false = nirgends. */
  private tumble(e: Enemy, ux: number, uz: number): boolean {
    const A = this.g.arena;
    const way = ROLL_SPEED * ROLL_TIME * 0.85;
    for (const s of [e.wheel, -e.wheel]) {
      const x = -uz * s,
        z = ux * s;
      const tx = e.x + x * way,
        tz = e.z + z * way;
      if (A.collides(tx, tz, e.def.radius + 0.1) || !A.losWalk(e.x, e.z, tx, tz) || Math.abs(A.groundAt(tx, tz) - e.y) > 0.15) continue;
      e.wheel = s;
      e.wheelT = 1.4;
      e.leapX = x;
      e.leapZ = z;
      e.state = S_WINDUP;
      e.act = 2;
      e.t = 0;
      this.g.sfx.tumble(this.g.volAt(e.x, e.z));
      return true;
    }
    e.leapD = 0.6;
    return false;
  }

  // ---- Brecher

  /** act: 0 = Kolbenhieb, 1 = Schrotflinte */
  heavy(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, level: boolean, fast: boolean): void {
    const g = this.g;
    const d = e.def;
    let wx = 0,
      wz = 0;
    e.fuse = Math.max(0, e.fuse - dt);
    if (e.state === S_CHASE) {
      wx = nx * spd;
      wz = nz * spd;
      if (!g.dead && e.cool <= 0) {
        if (dist < d.reach && level) {
          e.state = S_WINDUP;
          e.t = 0;
          e.act = 0;
        } else if (dist < SHOT_REACH && this.clear(e)) {
          e.state = S_WINDUP;
          e.t = 0;
          e.act = 1;
          e.leapX = ux;
          e.leapZ = uz;
        }
      }
    } else if (e.state === S_WINDUP) {
      if (e.act === 0) {
        if (e.t >= d.windup) {
          if (dist < d.reach + 0.4 && level) g.hurt(d.damage, e.x, e.z, e.type);
          e.state = S_RECOVER;
          e.t = 0;
        }
      } else {
        if (e.t < HEAVY_AIM * AIM_LOCK) {
          e.leapX = ux;
          e.leapZ = uz;
        }
        if (e.t >= HEAVY_AIM) {
          const a = Math.atan2(e.leapZ, e.leapX);
          for (let i = 0; i < SHOT_PELLETS; i++) {
            this.bullet(e, a + ((i / (SHOT_PELLETS - 1)) * 2 - 1) * SHOT_FAN + rand(-0.02, 0.02), SHOT_SPEED * rand(0.92, 1.08), SHOT_LIFE, SHOT_DMG);
          }
          e.fuse = 0.1;
          g.sfx.gunfire(g.volAt(e.x, e.z), true);
          g.shake = Math.min(2.5, g.shake + 0.25 * g.volAt(e.x, e.z));
          e.state = S_RECOVER;
          e.t = 0;
        }
      }
    } else if (e.t >= (e.act === 1 ? SHOT_PUMP : d.recover)) {
      e.state = S_CHASE;
      e.cool = e.act === 1 ? rand(1.6, 2.4) * (fast ? 0.6 : 1) : 0.2;
    }
    tmpDir.x = wx;
    tmpDir.z = wz;
  }
}
