// Der Marodeur und seine beiden Flaschenteufel.
//
// Er hält Abstand, pflanzt die Gabel auf und zielt. Zuletzt zischt das Pulver auf der Pfanne: Von da an steht fest, wohin er schießt – wer
// dann einen Haken schlägt oder springt, dem fliegt die Freikugel vorbei. Ein wenig biegt sie nach, denn zwei Teufel lenken sie. Und sie fragt
// nicht, wen sie trifft: Auch die Brut fängt sie ab (pierce). Danach ist die Muskete leer. Laden dauert, und dabei steht er still: das ist die
// Lücke. Rückt man ihm dabei auf den Leib, bricht er ab, schlägt mit dem Kolben zu oder tritt mit dem Huf, und läuft davon.
//
// Fällt er, zerbricht die Flasche auf seinem Rücken, und die beiden sind frei (falls, hatchOut): Sie rennen im Zickzack und stechen im Sprung. Am
// Bandelier aber hängen zwölf Ladungen Pulver. Fangen sie Feuer – vom Brand-Kern, in der Glut, durch den Feuerball eines Feuerteufels, einen
// Blitz oder eine Explosion –, brennt es einen Augenblick (spark, smoulder), dann reißt es ihn in Stücke, die Teufel mit, und alles ringsum auch.
//
// Geflogen und gezeichnet wird die Kugel mit den übrigen Geschossen (ai/shots.ts, Art FREIKUGEL). Welche Bilder die drei zeigen, steht in
// draw/marodeur.ts, die Bilder selbst in art/marodeur.ts und art/flaschenteufel.ts.
import type { Enemy, Hatch, Shot } from '../entities';
import type { Game } from '../game';
import { angDiff, clamp, rand } from '../../core/util';
import { EMBER_COLS, PLAYER_R, S_CHASE, S_DYING, S_LEAP, S_RECOVER, S_WINDUP } from '../common';
import { ENEMIES, MARKS, SPIRIT } from '../data/enemies';
import { figureOf } from '../draw/bande';
import { ALB_SHOWN } from './alb';
import { glide, tmpDir } from './common';

/** Shot.kind der Freikugel */
export const FREIKUGEL = 11;
/** Was e.actN heißt: Er zielt und schießt, schlägt mit dem Kolben, tritt mit dem Huf, lädt – und e.act = 1: die Muskete ist leer */
export const JOB_SHOT = 0,
  JOB_CLUB = 1,
  JOB_KICK = 2,
  JOB_LOAD = 3;
/** ... beim Flaschenteufel: Er sticht – oder ist eben erst aus der Flasche gefallen – oder schlägt einen Purzelbaum zurück */
export const JOB_STAB = 0,
  JOB_TUMBLE = 1,
  JOB_BACK = 2;
/** So lange brennt das Pulver auf der Pfanne, ehe der Schuss losgeht: Das Zischen ist die Warnung, von da an steht die Richtung fest */
export const PAN_TIME = 0.24;
/** So lange lädt er: beißen, schütten, spucken, viermal stopfen, Lunte anblasen */
export const LOAD_TIME = 2.4;
/** So lange holt er mit dem Kolben und mit dem Huf aus, so lange braucht er danach */
export const CLUB_TIME = 0.42,
  KICK_TIME = 0.3,
  CLUBBED = 0.5;
const CLUB_DMG = 14,
  KICK_DMG = 10,
  /** so nah schlägt er zu, und so nah bricht er das Laden ab */
  CLUB_NEAR = 1.35,
  LOAD_NEAR = 2;
/** Weiter weg rückt er auf, näher weicht er; und mit leerer Muskete läuft er davon, bis so viel Platz ist */
const FAR = 8.5,
  NEAR = 3.4,
  LOAD_ROOM = 5.2;
/**
 * Seine Kugel: in dieser Höhe verlässt sie den Lauf, so schnell ist sie, um so viel biegt sie in der Sekunde nach. Vorhalten tut er mal
 * weniger, mal mehr (Anteil am Weg, den der Spieler bis dahin zurücklegte) – und so viel richtet sie bei der Brut an
 */
export const MUZZLE_Y = 0.98;
const BALL_SPEED = 12.5,
  BALL_LIFE = 2,
  BALL_BEND = 0.35,
  LEAD0 = 0.35,
  LEAD1 = 1,
  BALL_FOE = 4;
/** So lange zischt es am Bandelier, bis alles auf einmal hochgeht */
const FUSE_TIME = 0.55;
/** So lange nach seinem Tod hält die Flasche noch (dann zerbricht sie auch im Bild: FALLS in draw/bande.ts) */
const BREAK_TIME = 0.42;
/** Die Teufel: so weit und so lange fliegen sie aus der Flasche, so lange rappeln sie sich auf; so schnell und so weit stechen sie */
export const TUMBLE_TIME = 0.46,
  SCRAMBLE = 0.3;
const TUMBLE_FAR = 1.9,
  STAB_SPEED = 8.5,
  STAB_FAR = 2.5,
  /** hat er getroffen, bleibt er so lange davor stehen und purzelt dann so weit wieder weg */
  GLOAT_TIME = 0.24,
  BACK_FAR = 1.7,
  WEAVE = 0.85;

export class Marauder {
  /** Auswertung: Schüsse, Kugeln in die Brut, in die Luft geflogene Marodeure, befreite Teufel */
  shots = 0;
  hits = 0;
  blown = 0;
  freed = 0;
  /** Flaschen, die gleich zerbrechen */
  private readonly hatch: Hatch[] = [];

  constructor(private readonly g: Game) {}

  /** So viele Teufel sitzen noch in Flaschen, die eben zerbrechen */
  get hatching(): number {
    return this.hatch.length * 2;
  }

  // ---------------------------------------------------------------- Der Marodeur

  /** Der Marodeur: heran, zielen, schießen, laden – und zuschlagen, wenn ihm jemand zu nah kommt. Schreibt die Wunschbewegung nach tmpDir. */
  step(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, level: boolean, fast: boolean): void {
    const g = this.g;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    e.fuse = Math.max(0, e.fuse - dt);
    e.wheelT = Math.max(0, e.wheelT - dt);
    if (e.state === S_CHASE) {
      e.near = Math.max(0, e.near - dt);
      const side = Math.sin(e.anim * 0.45 + e.seed) > 0 ? 1 : -1;
      if (e.powder > 0) {
        // es brennt an ihm: er rennt im Kreis
        const a = e.t * 7 + e.seed;
        tmpDir.x = Math.cos(a) * spd * 1.3;
        tmpDir.z = Math.sin(a) * spd * 1.3;
        return;
      }
      if (dist < CLUB_NEAR && level && e.wheelT <= 0 && !g.dead) {
        this.strike(e);
        return;
      }
      if (e.act === 1) {
        // die Muskete ist leer: erst weg von ihm – oder wenigstens weg von der Stelle –, dann laden
        if (see && e.near > 0) {
          const flee = dist < LOAD_ROOM ? 0.9 : 0.15,
            aside = dist < LOAD_ROOM ? 0.45 : 0.9;
          tmpDir.x = (-ux * flee - uz * side * aside) * spd * 1.3;
          tmpDir.z = (-uz * flee + ux * side * aside) * spd * 1.3;
          return;
        }
        e.state = S_RECOVER;
        e.actN = JOB_LOAD;
        e.t = 0;
        return;
      }
      if (!see || dist > FAR) {
        tmpDir.x = nx * spd;
        tmpDir.z = nz * spd;
      } else if (dist < NEAR) {
        tmpDir.x = (-ux * 0.8 - uz * side * 0.5) * spd;
        tmpDir.z = (-uz * 0.8 + ux * side * 0.5) * spd;
      } else {
        tmpDir.x = -uz * side * spd * 0.65;
        tmpDir.z = ux * side * spd * 0.65;
      }
      if (e.cool > 0 || g.dead || dist > d.reach || !g.arena.sight(e.x, e.y + MUZZLE_Y, e.z, g.x, g.y + 0.5, g.z)) return;
      e.state = S_WINDUP;
      e.actN = JOB_SHOT;
      e.struck = false;
      e.t = 0;
      return;
    }
    if (e.state === S_WINDUP) {
      if (e.actN !== JOB_SHOT) {
        if (e.t < (e.actN === JOB_KICK ? KICK_TIME : CLUB_TIME) * (fast ? 0.7 : 1)) return;
        if (dist < d.radius + PLAYER_R + (e.actN === JOB_KICK ? 0.75 : 0.9) && level) g.hurt(e.actN === JOB_KICK ? KICK_DMG : CLUB_DMG, e.x, e.z, e.type);
        e.state = S_RECOVER;
        e.t = 0;
        return;
      }
      const aims = d.windup * (fast ? 0.7 : 1);
      if (!e.struck) {
        e.leapX = ux;
        e.leapZ = uz;
        e.aim = Math.atan2(uz, ux);
        if (dist < CLUB_NEAR && level && e.wheelT <= 0) {
          // er steht ihm vor dem Lauf: dann eben mit dem Huf
          this.strike(e, JOB_KICK);
          return;
        }
        if (e.t < aims - PAN_TIME) return;
        // die Pfanne brennt: jetzt steht fest, wohin – mal fast dorthin, wo der Spieler steht, mal dorthin, wo er ankäme
        const lead = Math.min(1.1, PAN_TIME + dist / (BALL_SPEED * g.diff.speed)) * rand(LEAD0, LEAD1);
        e.aim = Math.atan2(g.z + g.pvz * lead - e.z, g.x + g.pvx * lead - e.x);
        e.leapX = Math.cos(e.aim);
        e.leapZ = Math.sin(e.aim);
        e.struck = true;
        return;
      }
      if (e.t >= aims) this.shoot(e, dist, fast);
      return;
    }
    if (e.state !== S_RECOVER) return;
    if (e.actN === JOB_SHOT) {
      if (e.t < d.recover) return;
      // er hat nachgesehen, ob es gereicht hat: jetzt laden – aber nicht dort, wo ihn alle haben stehen sehen
      e.state = S_CHASE;
      e.near = dist < LOAD_ROOM ? rand(1, 1.8) : rand(0.5, 1.2);
    } else if (e.actN === JOB_LOAD) {
      if (dist < LOAD_NEAR && level && !g.dead) {
        // gestört: er muss noch einmal von vorn anfangen
        e.state = S_CHASE;
        e.near = rand(1.1, 1.9);
      } else if (e.t >= LOAD_TIME * (fast ? 0.65 : 1)) {
        e.act = 0;
        e.cool = rand(0.5, 1.4);
        e.state = S_CHASE;
      }
    } else if (e.t >= CLUBBED) {
      e.state = S_CHASE;
      e.wheelT = rand(0.7, 1.1);
      e.near = Math.max(e.near, 1.2);
    }
  }

  /** Zu nah: er dreht die Muskete um und schlägt zu – oder tritt. */
  private strike(e: Enemy, job = Math.random() < 0.5 ? JOB_KICK : JOB_CLUB): void {
    e.state = S_WINDUP;
    e.actN = job;
    e.struck = true;
    e.t = 0;
  }

  private shoot(e: Enemy, dist: number, fast: boolean): void {
    const g = this.g;
    const sv = BALL_SPEED * g.diff.speed;
    const y0 = e.y + MUZZLE_Y;
    // sie zielt auch in der Höhe; hinter dem Ziel schlägt sie irgendwann in den Boden
    const vy = ((g.y + 0.5 - y0) * sv) / Math.max(dist, 1);
    g.shots.list.push({ x: e.x + e.leapX * 0.55, y: y0, z: e.z + e.leapZ * 0.55, vx: e.leapX * sv, vy: vy || 0.001, vz: e.leapZ * sv, life: BALL_LIFE, kind: FREIKUGEL, dmg: e.def.damage, owner: e });
    this.shots++;
    e.act = 1;
    e.fuse = 0.12;
    e.state = S_RECOVER;
    e.t = 0;
    e.cool = fast ? 0.2 : 0.5;
    g.shake = Math.min(2.5, g.shake + 0.35 * g.volAt(e.x, e.z));
  }

  /** Die Freikugel im Flug: Sie biegt ein wenig nach, dorthin, wo sie den Spieler träfe, liefe er so weiter. */
  bend(s: Shot, dt: number): void {
    const g = this.g;
    const cur = Math.atan2(s.vz, s.vx),
      sp = Math.hypot(s.vx, s.vz);
    const T = Math.hypot(g.x - s.x, g.z - s.z) / sp;
    const off = angDiff(Math.atan2(g.z + g.pvz * T - s.z, g.x + g.pvx * T - s.x), cur);
    // (ist sie vorbei, kehrt sie nicht um)
    if (Math.abs(off) > 1.2) return;
    const a = cur + clamp(off, -BALL_BEND * dt, BALL_BEND * dt);
    s.vx = Math.cos(a) * sp;
    s.vz = Math.sin(a) * sp;
  }

  /** Die Freikugel trifft einen von der Brut. Schilde zerspringen; was sie erschlägt, zählt als Eigentor. */
  pierce(o: Enemy, s: Shot): void {
    const g = this.g;
    const cy = o.y + o.def.fly + o.def.h * 0.5;
    this.hits++;
    if (Math.hypot(o.x - g.x, o.z - g.z) < 14) g.learn('kugel');
    if (o.ward > 0) {
      o.ward = 0;
      o.wardFlash = 1;
      g.parts.burst(o.x, cy, o.z, 14, MARKS.shield.col, 4, 0.5, 0.05, 2);
      return;
    }
    const sp = Math.hypot(s.vx, s.vz) || 1;
    o.hp -= BALL_FOE;
    o.flash = 1;
    o.kx += (s.vx / sp) * o.def.knock * 0.8;
    o.kz += (s.vz / sp) * o.def.knock * 0.8;
    g.parts.burst(s.x, s.y, s.z, 5, o.def.gore, 2.4, 0.5, 0.055, 1.2);
    if (o.type === 'alb') o.fuse = ALB_SHOWN;
    if (o.hp <= 0) g.brood.ownGoal(o);
  }

  // ---------------------------------------------------------------- Pulver

  /** Feuer kommt an ihn heran: das Pulver am Bandelier fängt an zu brennen. */
  spark(e: Enemy): void {
    if (e.type !== 'marauder' || e.powder > 0 || e.state === S_DYING) return;
    e.powder = FUSE_TIME;
    if (e.state === S_CHASE || e.state === S_RECOVER) {
      e.state = S_CHASE;
      e.t = 0;
    }
  }

  /** Es brennt an ihm. true, wenn es ihn eben zerrissen hat. */
  smoulder(e: Enemy, dt: number): boolean {
    const g = this.g;
    if (Math.random() < dt * 40) {
      g.parts.spawn(e.x + rand(-0.15, 0.15), e.y + rand(0.6, 0.95), e.z + rand(-0.15, 0.15), rand(-1.2, 1.2), rand(0.8, 2.6), rand(-1.2, 1.2), rand(0.2, 0.45), 0.045, EMBER_COLS[Math.floor(Math.random() * 3)], 3, 1);
    }
    e.powder = Math.max(0.001, e.powder - dt);
    if (e.powder > 0.001) return false;
    g.kill(e, true);
    return true;
  }

  /** Er fällt (kill): Entweder gehen die zwölf Ladungen hoch – oder die Flasche zerbricht gleich, und die beiden sind frei. */
  falls(e: Enemy): void {
    if (e.type !== 'marauder') return;
    const g = this.g;
    if (e.powder > 0) {
      this.blown++;
      g.blasts.push({ x: e.x, y: e.y, z: e.z, delay: 0.05, byPlayer: true });
      if (Math.hypot(e.x - g.x, e.z - g.z) < 14) g.learn('pulver');
      return;
    }
    this.hatch.push({ x: e.x, z: e.z, delay: BREAK_TIME, chill: e.chill, frenzy: e.frenzy, face: figureOf(e).turns });
  }

  // ---------------------------------------------------------------- Die Flaschenteufel

  /** Wo eine Flasche zerbricht, purzeln zwei heraus: jeder zu einer Seite. */
  hatchOut(dt: number): void {
    const g = this.g;
    const A = g.arena;
    for (let k = this.hatch.length - 1; k >= 0; k--) {
      const h = this.hatch[k];
      h.delay -= dt;
      if (h.delay > 0) continue;
      this.hatch.splice(k, 1);
      const r = ENEMIES.familiar.radius * 0.8;
      const away = Math.atan2(h.z - g.z, h.x - g.x);
      for (const s of [1, -1]) {
        const a = away + s * rand(0.9, 1.5);
        let x = h.x + Math.cos(a) * 0.2,
          z = h.z + Math.sin(a) * 0.2;
        // nicht in die Mauer und nicht vom festen Boden in die Glut
        if (A.collides(x, z, r) || (A.inLava(x, z) && !A.inLava(h.x, h.z))) {
          x = h.x;
          z = h.z;
        }
        const e = g.brood.spawn('familiar', x, z);
        this.tumble(e, JOB_TUMBLE, a, TUMBLE_FAR);
        // was ihn plagte, plagt auch sie
        e.chill = h.chill;
        e.frenzy = h.frenzy;
        // (der eine nimmt sich den Helm, der andere den Korken und den Ladestock)
        figureOf(e).turns = s > 0 ? h.face : 2;
        this.freed++;
      }
    }
  }

  /** Er überschlägt sich, so weit in diese Richtung – aber nicht in die Glut. */
  private tumble(e: Enemy, job: number, a: number, far: number): void {
    const A = this.g.arena;
    e.leapX = Math.cos(a);
    e.leapZ = Math.sin(a);
    if (A.hasLava) while (far > 0.2 && A.inLava(e.x + e.leapX * far, e.z + e.leapZ * far)) far -= 0.3;
    e.state = S_LEAP;
    e.actN = job;
    e.leapD = e.leapT = TUMBLE_TIME;
    e.near = Math.max(0, far) / TUMBLE_TIME;
    e.struck = true;
  }

  /** Flaschenteufel: im Zickzack heran, ducken, im Sprung zustechen, Purzelbaum zurück. Schreibt die Wunschbewegung nach tmpDir. */
  familiar(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, level: boolean, fast: boolean): void {
    const g = this.g;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    if (e.state === S_CHASE) {
      const weave = see && dist > 1.8 ? Math.sin(e.anim * 2.2 + e.seed) * WEAVE : 0;
      const cs = Math.cos(weave),
        sn = Math.sin(weave);
      tmpDir.x = (nx * cs - nz * sn) * spd;
      tmpDir.z = (nx * sn + nz * cs) * spd;
      if (dist < d.reach && see && level && e.cool <= 0 && !g.dead) {
        e.state = S_WINDUP;
        e.actN = JOB_STAB;
        e.t = 0;
      }
      return;
    }
    if (e.state === S_WINDUP) {
      if (e.t < d.windup * (fast ? 0.7 : 1)) return;
      // dorthin, wo der Spieler jetzt steht, und ein kleines Stück weiter
      e.leapX = ux;
      e.leapZ = uz;
      e.near = STAB_SPEED;
      e.leapD = e.leapT = Math.min(dist + 0.3, STAB_FAR) / STAB_SPEED;
      e.struck = false;
      e.state = S_LEAP;
      e.t = 0;
      return;
    }
    if (e.state === S_LEAP) {
      const bumped = glide(g.arena, e, e.near, dt);
      if (!e.struck && !g.dead && Math.hypot(g.x - e.x, g.z - e.z) < d.radius + PLAYER_R + 0.2 && Math.abs(e.y - g.y) < 0.9) {
        e.struck = true;
        g.hurt(d.damage, e.x - e.leapX * 0.5, e.z - e.leapZ * 0.5, e.type);
        // (er bleibt vor ihm stehen, nicht in ihm)
        e.near = 0;
        e.leapT = 0;
      }
      if (e.leapT > 0 && !bumped) return;
      if (e.actN !== JOB_STAB) g.parts.burst(e.x, e.y + 0.08, e.z, 6, SPIRIT, 1.8, 0.4, 0.045, 3, 0.3);
      e.leapT = 0;
      e.state = S_RECOVER;
      e.t = 0;
      e.cool = e.actN === JOB_STAB ? rand(0.6, 1.2) * (fast ? 0.7 : 1) : rand(0.2, 0.7);
      return;
    }
    if (e.actN === JOB_STAB && e.struck && e.t >= GLOAT_TIME && !g.dead) {
      // getroffen: schnell weg, ehe der andere sich umsieht
      this.tumble(e, JOB_BACK, Math.atan2(-uz, -ux) + rand(-0.7, 0.7), BACK_FAR);
      return;
    }
    if (e.t >= (e.actN === JOB_STAB ? d.recover : SCRAMBLE)) e.state = S_CHASE;
  }
}
