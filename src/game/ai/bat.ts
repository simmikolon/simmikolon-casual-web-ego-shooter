// Blutschwingen: ein Schwarm, der über dem Spieler kreist (S_CHASE); reihum schreit eine (S_WINDUP),
// stürzt herab (S_LEAP), beißt oder schießt vorbei (S_RECOVER). Sie fliegen in ihrer eigenen Höhe (soar).
//
// Das HUD liest stoops, die Waffen flock und aloft (was so steil oben fliegt, trifft kein Schuss), der
// Bot aloft; spawn() setzt sie mit roost() in die Luft.
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { clamp, rand } from '../../core/util';
import { DUST, EYE, GRAVITY, PLAYER_R, S_CHASE, S_DYING, S_LEAP, S_RECOVER, S_WINDUP } from '../common';
import { WINE } from '../data/enemies';
import { tmpAir, tmpDir } from './common';

/**
 * Sie kommen im Schwarm: so viele auf einmal. Jede kreist in dieser Höhe über dem Boden
 * (bzw. dem Kopf des Spielers) und in diesem Abstand um ihn – auf ihrer eigenen Bahn (die *_VAR
 * obendrauf). Erscheinen sie, senken sie sich aus BAT_ENTRY herab.
 */
export const BAT_PACK = 5,
  BAT_LIFT = 1.75;
const BAT_LIFT_VAR = 0.45,
  BAT_RING = 5,
  BAT_RING_VAR = 1.6,
  BAT_ENTRY = 4.4,
  /** so schnell steigen und sinken sie */
  BAT_CLIMB = 3.4,
  BAT_SINK = 3;
/** Stößt sie beim Kreisen an, zieht sie die Bahn enger: höchstens um so viel – und so schnell weitet sie sich wieder */
export const BAT_TIGHT = 2.2;
const BAT_WIDEN = 0.12;
/**
 * Ihr Sturzflug: Tempo, wie weit sie über das Ziel hinausschießt – und wie viel vom Lauf des
 * Spielers sie mindestens und höchstens vorhält (bei jedem Stoß neu gewürfelt: wer beim Schrei
 * die Richtung wechselt, entgeht ihr; wer stur weiterläuft, nicht immer). Näher als BAT_NEAR stößt
 * keine: von dort kreist sie erst wieder hinaus.
 */
export const BAT_STOOP = 9.5;
const BAT_PAST = 1.5,
  BAT_LEAD0 = 0.55,
  BAT_LEAD1 = 1.05,
  BAT_NEAR = 2.4;
/**
 * So lange braucht eine, bis sie wieder stößt – und so lange lässt der Schwarm zwischen zwei Stößen
 * vergehen: sie kommen nacheinander, nicht im Pulk (ab den Wellen BAT_TWO und BAT_THREE dürfen
 * zwei bzw. drei zugleich unterwegs sein). In den ersten Wellen (ab BAT_FROM) gönnt er dem Spieler
 * nach jedem Stoß außerdem einen Atemzug: anfangs BAT_REST*, bis Welle BAT_TWO schwindet er.
 */
export const BAT_FROM = 3;
const BAT_COOL0 = 2.6,
  BAT_COOL1 = 4.2,
  BAT_GAP0 = 0.55,
  BAT_GAP1 = 0.95,
  BAT_TWO = 9,
  BAT_THREE = 17,
  BAT_REST0 = 0.9,
  BAT_REST1 = 1.5;
/** ... und so lange nach dem Erscheinen wartet eine mit dem ersten Stoß */
export const BAT_FIRST0 = 0.6,
  BAT_FIRST1 = 2.2;
/**
 * So steil über dem Spieler (Tangens des Winkels) reicht kein Schuss hinauf: dort fliegt sie über
 * dem Bildrand. Von dort stößt sie auch nicht gleich: wäre sie an der Reihe, wartet sie erst – bis
 * zu BAT_BLIND Sekunden –, ob sie wieder ins Bild kommt; solange stößt eine andere. Man soll jeden
 * Stoß kommen sehen und abfangen können.
 */
const BAT_STEEP = 0.62,
  BAT_BLIND = 2;
/** So lange trudelt eine Getroffene zu Boden */
export const BAT_FALL = 0.5;
/**
 * Anders als das übrige Kleinvieh lässt eine Blutschwinge ab und zu ein Herz fallen – so oft wie ein
 * halber Ghul: ein Schwarm kostet den Regisseur zweieinhalb Ghule und verdrängt sie auch. Trüge er
 * nichts, fehlten deren Herzen.
 */
export const BAT_HEART = 0.5;

export class Bat {
  /**
   * Blutschwingen im Anflug: aus dieser Richtung stößt gerade eine herab (k = 0 solange sie schreit,
   * dann bis 1 kurz vor dem Biss; up = sie steht noch über dem Bildrand) – das HUD warnt vor denen,
   * die man nicht im Blick hat.
   */
  stoops: { a: number; k: number; up: boolean }[] = [];
  /** so viele fliegen gerade, so viele davon schreien oder stürzen – und die Zeit, bis die nächste stoßen darf */
  flock = 0;
  private stooping = 0;
  private stoopT = 0;
  /** Auswertung: ihre Sturzflüge, ihre Bisse – und wie viele der Spieler im Sturz abgefangen hat */
  dives = 0;
  bites = 0;
  shotDown = 0;

  constructor(private readonly g: Game) {}

  /**
   * Einmal je Bild, bevor die Brut an der Reihe ist: wie viele fliegen, wie viele davon schreien oder
   * stürzen gerade – und wann die nächste stoßen darf.
   */
  tick(real: number): void {
    const g = this.g;
    this.stoops.length = 0;
    this.stoopT -= real;
    const before = this.stooping;
    this.flock = this.stooping = 0;
    for (const e of g.enemies) {
      if (e.type !== 'bat' || e.state === S_DYING) continue;
      this.flock++;
      if (e.state === S_WINDUP || e.state === S_LEAP) this.stooping++;
    }
    // ein Stoß ist vorbei (vorbeigeschossen, zugebissen oder abgefangen): in den ersten Wellen
    // lässt der Schwarm danach einen Atemzug vergehen, bevor die nächste schreit
    if (this.stooping < before && g.wave < BAT_TWO) {
      this.stoopT = Math.max(this.stoopT, (rand(BAT_REST0, BAT_REST1) * (BAT_TWO - g.wave)) / (BAT_TWO - BAT_FROM));
    }
  }

  /**
   * Blutschwinge: kreist hoch über dem Spieler, jede auf ihrer eigenen Bahn. Ist sie an der Reihe,
   * steht sie in der Luft und schreit – dann stößt sie in gerader Linie dorthin herab, wo er gleich
   * steht. Trifft sie, zieht sie davon und steigt wieder auf. Verfehlt sie ihn, flattert sie einen
   * Moment benommen in Kopfhöhe: leichte Beute. Schreibt die Wunschbewegung nach tmpDir.
   */
  step(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, fast: boolean): void {
    const g = this.g;
    const A = g.arena;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    e.wheelT -= dt;
    e.fuse = Math.max(0, e.fuse - dt * BAT_WIDEN);
    if (e.state === S_CHASE) {
      // (wer ihn aus den Augen verliert, fliegt ihm ein Stück nach – auch wenn die Sicht gleich wieder frei ist)
      if (!see) e.detour = 0.3;
      if (!see || e.detour > 0 || dist > d.reach + 1.5) {
        tmpDir.x = nx * spd;
        tmpDir.z = nz * spd;
      } else {
        // jede zieht ihren eigenen Kreis um ihn – enger, wo der Raum nicht mehr hergibt, aber nie so
        // eng, dass sie über dem Bildrand stünde: dort käme kein Schuss mehr an sie heran
        const high = (e.y + d.fly + d.h * 0.5 - (g.y + EYE)) / BAT_STEEP;
        const ring = Math.max(BAT_RING + BAT_RING_VAR * (0.5 + 0.5 * Math.sin(e.seed * 3.1)) - e.fuse, high + 0.8, BAT_NEAR + 0.4);
        const pull = clamp((dist - ring) * 0.7, -0.9, 0.9);
        tmpDir.x = (ux * pull - uz * e.wheel * 0.85) * spd;
        tmpDir.z = (uz * pull + ux * e.wheel * 0.85) * spd;
      }
      // sie stoßen nacheinander, nicht im Pulk – erst spät sind zwei oder drei zugleich unterwegs
      const most = g.wave >= BAT_THREE ? 3 : g.wave >= BAT_TWO ? 2 : 1;
      if (!see || e.cool > 0 || this.stoopT > 0 || this.stooping >= most || dist < BAT_NEAR || dist > d.reach || g.dead) return;
      // (über dem Bildrand wartet sie erst, ob er sie wieder sehen kann – aber nicht ewig)
      if (this.aloft(e, dist) && (e.blind += dt) < BAT_BLIND) return;
      e.blind = 0;
      e.state = S_WINDUP;
      e.t = 0;
      this.stooping++;
      this.stoopT = rand(BAT_GAP0, BAT_GAP1);
      g.sfx.screech(g.volAt(e.x, e.z));
      return;
    }
    if (e.state === S_WINDUP) {
      this.stoops.push({ a: Math.atan2(e.z - g.z, e.x - g.x), k: 0, up: this.aloft(e, dist) });
      if (e.t < d.windup * (fast ? 0.7 : 1)) return;
      // sie nimmt Maß: dorthin, wo er gleich steht – mal knapper, mal ganz vorgehalten
      const sv = BAT_STOOP * g.diff.speed;
      const lead = (dist / sv) * rand(BAT_LEAD0, BAT_LEAD1);
      const y0 = e.y + d.fly;
      let tx = g.x + g.pvx * lead,
        tz = g.z + g.pvz * lead;
      let ty = Math.max(A.groundAt(tx, tz), g.y);
      if (A.collides(tx, tz, 0.2) || !A.airLine(e.x, y0, e.z, tx, ty + d.fly, tz, d.h)) {
        tx = g.x;
        tz = g.z;
        ty = g.y;
        if (!A.airLine(e.x, y0, e.z, tx, ty + d.fly, tz, d.h)) {
          // die Bahn ist verstellt: sie kreist weiter und versucht es gleich wieder
          e.state = S_CHASE;
          e.cool = rand(0.6, 1.2);
          return;
        }
      }
      const hx = tx - e.x,
        hz = tz - e.z;
      const far = Math.hypot(hx, hz) || 0.001;
      const drop = ty - e.y;
      const len = Math.hypot(far, drop);
      e.leapX = hx / far;
      e.leapZ = hz / far;
      // (das Gefälle der Bahn; in Höhe leapD fängt sie den Sturz ab und schießt flach weiter)
      e.vy = (drop / len) * sv;
      e.leapD = ty;
      e.leapT = (len + BAT_PAST) / sv;
      e.struck = false;
      e.state = S_LEAP;
      e.t = 0;
      this.dives++;
      g.sfx.stoop(g.volAt(e.x, e.z));
      return;
    }
    if (e.state === S_LEAP) {
      const sv = BAT_STOOP * g.diff.speed;
      const vh = Math.sqrt(Math.max(sv * sv - e.vy * e.vy, 1));
      // in kleinen Schritten, damit der Sturz nicht durch eine Mauer schlägt
      let left = vh * Math.min(dt, Math.max(e.leapT, 0));
      e.leapT -= dt;
      const r = d.radius * 0.8;
      let bumped = false;
      while (left > 0 && !bumped) {
        const s = Math.min(0.2, left);
        const x0 = e.x,
          z0 = e.z;
        if (e.vy !== 0) {
          e.y += (e.vy * s) / vh;
          if (e.vy < 0 ? e.y <= e.leapD : e.y >= e.leapD) {
            e.y = e.leapD;
            e.vy = 0;
          }
        }
        A.moveAir(e, e.leapX * s, e.leapZ * s, r, e.y + d.fly, e.y + d.fly + d.h);
        bumped = Math.hypot(e.x - x0, e.z - z0) < s * 0.4;
        left -= s;
      }
      e.vx = e.vz = 0;
      const cy = e.y + d.fly + d.h * 0.5;
      // sie zieht einen roten Strich durch die Luft
      if (Math.random() < dt * 70) g.parts.spawn(e.x + rand(-0.12, 0.12), cy + rand(-0.1, 0.1), e.z + rand(-0.12, 0.12), 0, 0, 0, rand(0.2, 0.34), 0.05, WINE, 0, 1);
      const gap = Math.hypot(g.x - e.x, g.z - e.z);
      if (!e.struck) this.stoops.push({ a: Math.atan2(e.z - g.z, e.x - g.x), k: clamp(1 - gap / 6, 0.25, 1), up: this.aloft(e, gap) });
      // sie beißt, wen sie im Sturz erwischt – ein Mal. Wer gerade springt, durch den fährt sie hindurch
      if (!e.struck && !g.dead && g.iframes <= 0 && gap < d.radius + PLAYER_R + 0.2 && Math.abs(e.y - g.y) < 0.8) {
        e.struck = true;
        this.bites++;
        g.hurt(d.damage, e.x - e.leapX * 0.5, e.z - e.leapZ * 0.5, e.type);
        e.leapT = Math.min(e.leapT, 0.12);
      }
      if (e.leapT <= 0 || bumped) {
        e.leapT = 0;
        e.vy = 0;
        e.state = S_RECOVER;
        e.t = 0;
        e.vx = e.leapX * 3;
        e.vz = e.leapZ * 3;
        e.cool = rand(BAT_COOL0, BAT_COOL1) * (fast ? 0.7 : 1);
        if (bumped) {
          // gegen die Mauer geprallt
          e.struck = false;
          g.parts.burst(e.x, cy, e.z, 6, DUST, 2, 0.4, 0.05, 1.5, 0.2);
        }
      }
      return;
    }
    // S_RECOVER
    if (e.struck) {
      // zugebissen: sie zieht in ihrer Richtung davon und steigt wieder auf
      tmpDir.x = e.leapX * spd;
      tmpDir.z = e.leapZ * spd;
      if (e.t >= 0.45) e.state = S_CHASE;
      return;
    }
    // verfehlt: sie flattert benommen in Kopfhöhe, bis sie sich gefangen hat
    const a = e.seed + e.anim * 1.7;
    tmpDir.x = Math.cos(a) * spd * 0.22;
    tmpDir.z = Math.sin(a) * spd * 0.22;
    if (e.t >= d.recover) e.state = S_CHASE;
  }

  /**
   * Die Flughöhe einer Blutschwinge: sie hält sich über dem Boden bzw. über dem Kopf des Spielers,
   * steigt über Mäuerchen und duckt sich unter Gewölbe. Im Sturz bestimmt die Bahn die Höhe; wer
   * verfehlt hat oder benommen ist, flattert tief – und eine Getroffene trudelt zu Boden.
   */
  soar(e: Enemy, dt: number): void {
    const g = this.g;
    const d = e.def;
    if (e.state === S_DYING) {
      this.air(e);
      e.vy -= GRAVITY * 0.6 * dt;
      e.y = Math.max(tmpAir.lo - d.fly + 0.04, e.y + e.vy * dt);
      const k = Math.exp(-3 * dt);
      e.vx *= k;
      e.vz *= k;
      e.kx *= k;
      e.kz *= k;
      g.arena.moveAir(e, (e.vx + e.kx) * dt, (e.vz + e.kz) * dt, d.radius * 0.8, e.y + d.fly, e.y + d.fly + d.h);
      return;
    }
    if (e.state === S_LEAP) return;
    e.vy = 0;
    this.air(e, 2);
    const lo = tmpAir.lo;
    const base = Math.max(lo, g.y);
    const own = BAT_LIFT + BAT_LIFT_VAR * (0.5 + 0.5 * Math.sin(e.seed * 7.3));
    let lift = own,
      sink = BAT_SINK;
    if (e.daze > 0) {
      lift = 0.15;
      sink = 5;
    } else if (e.state === S_WINDUP) lift = own + 0.25;
    else if (e.state === S_RECOVER && !e.struck) lift = 0.1;
    const want = clamp(base + lift, lo, tmpAir.hi);
    e.y += clamp(want - e.y, -sink * dt, BAT_CLIMB * dt);
  }

  /** Eine Blutschwinge erscheint: hoch über der Stelle – unter einem Gewölbe dicht unter der Decke. */
  roost(e: Enemy): void {
    const g = this.g;
    this.air(e);
    e.y = Math.min(tmpAir.hi, Math.max(tmpAir.lo, g.y) + BAT_ENTRY);
  }

  /**
   * Der Luftraum einer Blutschwinge, in tmpAir: so tief (lo) und so hoch (hi) darf ihr `y` liegen.
   * Mit `ahead` schaut sie so viele Schritte in Flugrichtung voraus: vor einem Mäuerchen steigt sie
   * rechtzeitig, vor einem Gewölbe duckt sie sich.
   */
  private air(e: Enemy, ahead = 0): void {
    const g = this.g;
    const A = g.arena;
    const d = e.def;
    A.airBox(e.x, e.z, 0.35, tmpAir);
    let lo = tmpAir.lo,
      hi = tmpAir.hi;
    for (let k = 1; k <= ahead; k++) {
      A.airBox(e.x + e.vx * 0.3 * k, e.z + e.vz * 0.3 * k, 0.35, tmpAir);
      lo = Math.max(lo, tmpAir.lo);
      hi = Math.min(hi, tmpAir.hi);
    }
    tmpAir.lo = lo;
    tmpAir.hi = Math.max(lo, hi - d.fly - d.h - 0.06);
  }

  /**
   * Fliegt die Blutschwinge so steil über dem Spieler, dass kein Schuss hinaufreicht? Dann ist sie
   * auch nicht im Bild: hinaufschauen kann man nicht.
   */
  aloft(e: Enemy, dist = Math.hypot(e.x - this.g.x, e.z - this.g.z)): boolean {
    const g = this.g;
    return e.y + e.def.fly + e.def.h * 0.5 - (g.y + EYE) > Math.max(dist, 0.3) * BAT_STEEP;
  }

  /**
   * Wo ein Schwarm Blutschwingen erscheint: an keiner Pforte, sondern hoch über einer freien Stelle
   * in der Nähe des Spielers – am liebsten dort, wo Platz nach oben ist, mit freier Flugbahn zu ihm
   * und vor seinen Augen: man soll sie kommen sehen.
   */
  swoopIn(): { x: number; z: number } {
    const g = this.g;
    const sec = g.lab.sectorSpawn();
    if (sec) return sec;
    const A = g.arena;
    const path = A.def.spawnPath ?? 0;
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    let best = { x: g.x, z: g.z },
      top = -1e9;
    for (let n = 0; n < 10; n++) {
      const c = A.randomOpen(g.x, g.z, 5.5, 10, path);
      A.airBox(c.x, c.z, 0.5, tmpAir);
      const y = Math.max(tmpAir.lo, Math.min(tmpAir.hi - 1.2, Math.max(tmpAir.lo, g.y) + BAT_LIFT));
      const dx = c.x - g.x,
        dz = c.z - g.z;
      const score =
        Math.min(tmpAir.hi - tmpAir.lo, 6) * 0.5 + (A.airLine(c.x, y, c.z, g.x, g.y + 0.3, g.z, 0.75) ? 3 : 0) + ((dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1)) * 1.2 + Math.random();
      if (score <= top) continue;
      top = score;
      best = c;
    }
    return best;
  }
}
