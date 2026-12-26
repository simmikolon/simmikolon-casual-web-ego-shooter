// Das Gerippe: ein Skelett mit einem Maschinengewehr.
//
// Es rennt, immer. Im Bogen kommt es heran, bremst, reißt die Waffe herum und spannt durch – das hört man, und die Augen glühen auf: Das ist die
// Warnung. Dann ein Feuerstoß. Der setzt neben dem Spieler an und wandert ihm träge nach: wer steht, den holt er ein, wer weiterläuft, den nicht.
// Läuft der Spieler schon, setzt er hinter ihm an – umkehren sollte man dann nicht.
//
// Danach wirft es sich zur Seite, aus dem Fadenkreuz heraus, und rennt weiter. Aber nur jedes zweite Mal: Bis zur nächsten Rolle braucht es so lange,
// dass es nach dem Feuerstoß darauf mit rauchendem Lauf stehen bleibt. Das ist die Lücke.
//
// Mehrere von ihnen legen nie im selben Augenblick an (next): Man soll jedes einzelne spannen hören.
// Die Kugeln fliegen mit den übrigen Geschossen (ai/shots.ts, Art SALVO). Welche Bilder es zeigt, steht in draw/gerippe.ts, die Bilder selbst in
// art/gerippe.ts.
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { angDiff, clamp, rand } from '../../core/util';
import { S_CHASE, S_RECOVER, S_WINDUP } from '../common';
import { rattled } from '../draw/gerippe';
import { tmpDir } from './common';

/** Shot.kind seiner Kugeln */
export const SALVO = 12;
/** Was e.act heißt: Es rennt, es legt an oder feuert, es rollt sich ab, es steht mit rauchendem Lauf da */
export const DO_RUN = 0,
  DO_GUN = 1,
  DO_ROLL = 2,
  DO_LULL = 3;
/** Weiter weg läuft es geradewegs heran, sonst kreist es in dieser Entfernung */
const FAR = 8,
  RING = 5.6;
/**
 * Der Feuerstoß: so viele Kugeln, in diesem Abstand; er setzt so weit neben dem Spieler an (Bogenmaß) und wandert mit jeder Kugel höchstens so weit
 * nach; so weit streut er, so schnell fliegen sie, und aus dieser Höhe kommen sie
 */
export const ROUNDS = 10;
const OFF = 0.34,
  TURN = 0.05,
  SPREAD = 0.03,
  SPEED = 12,
  LIFE = 1.3;
export const GAP = 0.085,
  MUZZLE_Y = 0.74;
/** Die Rolle: so lange, so schnell, und so lange danach keine zweite */
export const ROLL_TIME = 0.56;
const ROLL_SPEED = 5.2,
  ROLL_COOL = 4.6;
/** So lange rennt es mindestens, bis es wieder anlegt */
const RUN0 = 1.2,
  RUN1 = 2;
/** ... und so lange nach einem legt kein zweites an */
const APART = 0.5;
/** In Raserei geht alles schneller */
const HASTY = 0.75;

/** So lange legt es an */
export const aimTime = (e: Enemy, fast = e.mark === 'haste' || e.frenzy > 0): number => e.def.windup * (fast ? HASTY : 1);

export class Rattler {
  /** Auswertung: Feuerstöße, Rollen – und wie oft es danach stehen blieb */
  bursts = 0;
  rolls = 0;
  lulls = 0;
  /** vorher legt keines mehr an (Spielzeit) */
  private next = 0;

  constructor(private readonly g: Game) {}

  /** Rennen, anlegen, feuern, rollen. Schreibt die Wunschbewegung nach tmpDir. wheel = so herum läuft es (und dorthin rollt es), leapD = Pause bis zur nächsten Rolle */
  step(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, fast: boolean): void {
    const g = this.g;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    e.fuse = Math.max(0, e.fuse - dt);
    e.leapD = Math.max(0, e.leapD - dt);
    if (e.state === S_CHASE) {
      // (auch wer mitten im Feuerstoß betäubt wurde, fängt von vorn an)
      e.volley = 0;
      e.act = DO_RUN;
      this.run(e, dt, dist, ux, uz, nx, nz, spd, see);
      if (e.cool > 0 || g.dead || dist > d.reach || g.time < this.next || !g.arena.sight(e.x, e.y + MUZZLE_Y, e.z, g.x, g.y + 0.5, g.z)) return;
      e.state = S_WINDUP;
      e.act = DO_GUN;
      e.t = 0;
      e.aim = Math.atan2(uz, ux);
      this.next = g.time + APART;
      return;
    }
    if (e.state === S_WINDUP) {
      if (e.act === DO_ROLL) {
        // am Ende läuft die Rolle aus
        const v = ROLL_SPEED * (e.t < ROLL_TIME * 0.7 ? 1 : 0.5);
        tmpDir.x = e.vx = e.leapX * v;
        tmpDir.z = e.vz = e.leapZ * v;
        if (e.t >= ROLL_TIME) this.away(e, fast);
        return;
      }
      e.aim = Math.atan2(uz, ux);
      if (e.t < aimTime(e, fast)) return;
      // läuft er quer dazu, setzt der Feuerstoß hinter ihm an, sonst auf irgendeiner Seite
      const lat = g.pvz * ux - g.pvx * uz;
      e.aim += OFF * (Math.abs(lat) > 0.8 ? -Math.sign(lat) : Math.random() < 0.5 ? 1 : -1);
      e.state = S_RECOVER;
      e.t = 0;
      e.volley = ROUNDS;
      e.leapT = 0;
      this.bursts++;
      return;
    }
    if (e.state !== S_RECOVER) return;
    if (e.volley > 0) {
      e.leapT -= dt;
      if (e.leapT > 0) return;
      e.leapT += GAP;
      e.volley--;
      e.aim += clamp(angDiff(Math.atan2(uz, ux), e.aim), -TURN, TURN);
      this.shoot(e, dist);
      e.t = 0;
      return;
    }
    // (die letzte Hülse fällt noch, dann rollt es – oder es bleibt stehen)
    if (e.act === DO_GUN) {
      if (e.t < GAP) return;
      if (e.leapD <= 0 && this.roll(e, ux, uz)) return;
      e.act = DO_LULL;
      e.t = 0;
      this.lulls++;
      return;
    }
    if (e.t < d.recover * (fast ? HASTY : 1)) return;
    this.away(e, fast, e.leapD);
  }

  /** Es rennt weiter */
  private away(e: Enemy, fast: boolean, rest = ROLL_COOL * (fast ? HASTY : 1)): void {
    e.state = S_CHASE;
    e.act = DO_RUN;
    e.t = 0;
    e.leapD = rest;
    e.cool = rand(RUN0, RUN1) * (fast ? HASTY : 1);
    e.wheelT = rand(1.6, 3);
  }

  /** Der Lauf: geradewegs heran, dann im Bogen um den Spieler herum. Stehen bleibt es dabei nie. */
  private run(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean): void {
    e.wheelT -= dt;
    e.near = Math.max(0, e.near - dt);
    // angestoßen (dann nimmt es kurz den Weg außen herum: brood.ts) oder lange genug so herum gelaufen: andersherum
    if (e.wheelT <= 0 || (e.detour > 0.4 && e.near <= 0)) {
      e.wheel = -e.wheel;
      e.wheelT = rand(1.6, 3);
      e.near = 0.7;
    }
    if (!see || dist > FAR) {
      // (auch von weitem nicht schnurgerade)
      const w = see ? 0.35 * e.wheel : 0;
      const l = Math.hypot(1, w);
      tmpDir.x = ((nx - uz * w) / l) * spd;
      tmpDir.z = ((nz + ux * w) / l) * spd;
      return;
    }
    const to = clamp((dist - RING) / 2, -1, 1),
      by = 1 - 0.45 * Math.abs(to);
    const l = Math.hypot(to, by);
    tmpDir.x = ((ux * to - uz * e.wheel * by) / l) * spd;
    tmpDir.z = ((uz * to + ux * e.wheel * by) / l) * spd;
  }

  private shoot(e: Enemy, dist: number): void {
    const g = this.g;
    const a = e.aim + rand(-SPREAD, SPREAD);
    const cx = Math.cos(a),
      cz = Math.sin(a),
      sv = SPEED * g.diff.speed,
      y = e.y + MUZZLE_Y;
    // (auch hinauf und hinab: dorthin, wo der Spieler steht)
    const vy = (clamp(g.y + 0.5 - y, -4, 4) / Math.max(1.5, dist)) * sv || 0.001;
    g.shots.list.push({ x: e.x + cx * 0.5, y, z: e.z + cz * 0.5, vx: cx * sv, vy, vz: cz * sv, life: LIFE, kind: SALVO, dmg: e.def.damage, side: 0.08, owner: e });
    e.fuse = GAP * 0.55;
    rattled(g, e);
  }

  /** Es wirft sich zur Seite: quer zum Spieler, aus seinem Fadenkreuz heraus, wenn dort Platz ist, sonst andersherum. false = nirgends. */
  private roll(e: Enemy, ux: number, uz: number): boolean {
    const g = this.g;
    const A = g.arena;
    const way = ROLL_SPEED * ROLL_TIME * 0.85;
    const c = Math.cos(g.yaw),
      s = Math.sin(g.yaw);
    // so weit rechts vom Fadenkreuz steht es – und so herum kommt es noch weiter davon weg
    const off = ux * s - uz * c;
    if (Math.abs(off) > 0.02) e.wheel = Math.sign(off * (ux * c + uz * s)) || e.wheel;
    for (const w of [e.wheel, -e.wheel]) {
      const x = -uz * w,
        z = ux * w;
      const tx = e.x + x * way,
        tz = e.z + z * way;
      if (A.collides(tx, tz, e.def.radius + 0.1) || !A.losWalk(e.x, e.z, tx, tz) || Math.abs(A.groundAt(tx, tz) - e.y) > 0.15) continue;
      e.wheel = w;
      e.leapX = x;
      e.leapZ = z;
      e.state = S_WINDUP;
      e.act = DO_ROLL;
      e.t = 0;
      this.rolls++;
      return true;
    }
    return false;
  }
}
