// Das Rippenmaul: rückt an, umkreist den Spieler, bis sich in ihm genug angestaut hat – dann klappt es die Brust auf und
// speit Schlacke: erst drei Brocken im Fächer, einen Atemzug später zwei in die Lücken. Aus der Nähe setzt es die Krallen
// ein, mal von oben, mal quer.
//
// Seine Schwäche steht ihm offen: solange die Brust klafft, trifft alles doppelt – und wer genug hineinschießt, ehe es
// speit, dem verschluckt es sich (choke): es würgt, und die Lücke ist groß. Fällt es mit offener Brust, zerreißt es sie.
//
// Geflogen und gezeichnet wird die Schlacke mit den übrigen Geschossen (ai/shots.ts, Art SLAG); welches Bild es zeigt,
// steht in draw/bande.ts, die Bilder in art/rippenmaul.ts.
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { clamp, rand } from '../../core/util';
import { S_CHASE, S_RECOVER, S_WINDUP } from '../common';
import { SULFUR } from '../data/enemies';
import { choke, gape, roar, spew } from '../../klang/rippenmaul';
import { tmpDir } from './common';

/** Shot.kind der Schlacke */
export const SLAG = 10;
/** In dieser Höhe sitzt das Maul */
export const MAW_Y = 0.68;
/** So lange klappt die Brust auf, ehe es speit – und im letzten Teil (ab MAW_LOCK) steht fest, wohin */
export const MAW_OPEN = 0.95;
const MAW_LOCK = 0.8;
/** So lange würgt es, wenn es sich verschluckt hat */
export const MAW_CHOKE = 1.6;
/** Was e.act beim Angriff heißt: Krallen, Speien – und im S_RECOVER: verschluckt */
export const ACT_CLAW = 0,
  ACT_SPEW = 1,
  ACT_CHOKE = 2;
/**
 * Bis MAW_FAR rückt es an, zwischen MAW_NEAR und MAW_FAR umkreist es den Spieler, sobald es in MAW_PROWL Sekunden wieder
 * speien kann (sonst kommt es heran und schlägt zu). Speien kann es bis reach.
 */
const MAW_FAR = 8,
  MAW_NEAR = 2.8,
  MAW_PROWL = 1.1,
  MAW_PACE = 0.62;
/** Die Krallen: so weit reichen sie, so lange ruhen sie danach */
const CLAW_REACH = 1.35,
  CLAW_REST = 0.5;
/** Der Fächer: Winkel der ersten drei Brocken, Pause bis zu den beiden in den Lücken; Tempo, Lebensdauer, Schaden je Brocken */
const FAN = 0.27,
  FAN_GAP = 0.26,
  SLAG_SPEED = 6.6,
  SLAG_LIFE = 2.6,
  SLAG_DMG = 10;
/** In die offene Brust trifft alles so viel härter; so viel davon in einem Aufklappen, und es verschluckt sich */
const MAW_SOFT = 2,
  MAW_GULP = 6;

export class Maw {
  /** Auswertung: so oft gespien, so oft verschluckt, so oft hat es eins zerrissen */
  spewed = 0;
  choked = 0;
  torn = 0;

  constructor(private readonly g: Game) {}

  /** Klafft die Brust? Dann ist es verwundbar. */
  open(e: Enemy): boolean {
    return (e.state === S_WINDUP && e.act === ACT_SPEW) || (e.state === S_RECOVER && (e.act === ACT_CHOKE || (e.act === ACT_SPEW && e.volley > 0)));
  }

  /**
   * act: beim Anrücken 1 = es umkreist den Spieler. cool: Pause bis zum nächsten Speien, wheelT: bis zum nächsten Hieb.
   * aim: wohin es speit, volley: ob die zweite Ladung noch kommt (nach leapT s), actN: was es schon in die offene Brust
   * bekommen hat, fuse: so lange steht das Feuer noch vor dem Maul. Schreibt die Wunschbewegung nach tmpDir.
   */
  step(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, level: boolean, fast: boolean): void {
    const g = this.g;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    e.fuse = Math.max(0, e.fuse - dt);
    e.wheelT -= dt;
    if (e.state === S_CHASE) {
      // (wer eben noch speien wollte und dabei betäubt wurde, hat es vergessen)
      e.volley = 0;
      const clear = dist < d.reach + 1 && g.arena.sight(e.x, e.y + MAW_Y, e.z, g.x, g.y + 0.5, g.z);
      const lurks = clear && e.cool < MAW_PROWL && dist < MAW_FAR && dist > MAW_NEAR;
      if (lurks && e.act === 0) e.wheel = Math.random() < 0.5 ? 1 : -1;
      e.act = lurks ? 1 : 0;
      if (lurks) {
        tmpDir.x = -uz * e.wheel * spd * MAW_PACE;
        tmpDir.z = ux * e.wheel * spd * MAW_PACE;
      } else {
        // (dicht vor einem bleibt es stehen und holt aus, statt zu rempeln)
        const v = dist < 1.1 ? 0 : spd;
        tmpDir.x = nx * v;
        tmpDir.z = nz * v;
      }
      if (g.dead) return;
      if (dist < CLAW_REACH && level && e.wheelT <= 0) this.enter(e, S_WINDUP, ACT_CLAW);
      else if (clear && e.cool <= 0 && dist < d.reach && dist > MAW_NEAR * 0.7) {
        this.enter(e, S_WINDUP, ACT_SPEW);
        e.actN = 0;
        e.aim = Math.atan2(uz, ux);
        g.sfx.play(gape(g.volAt(e.x, e.z), MAW_OPEN * (fast ? 0.75 : 1)));
      }
      return;
    }
    if (e.state === S_WINDUP) {
      if (e.act === ACT_CLAW) {
        tmpDir.x = nx * spd * 0.35;
        tmpDir.z = nz * spd * 0.35;
        if (e.t < d.windup * (fast ? 0.7 : 1)) return;
        if (dist < CLAW_REACH + 0.35 && level) g.hurt(d.damage, e.x, e.z, e.type);
        this.enter(e, S_RECOVER, ACT_CLAW);
        return;
      }
      const k = e.t / (MAW_OPEN * (fast ? 0.75 : 1));
      if (k < MAW_LOCK) e.aim = Math.atan2(uz, ux);
      if (g.dead) {
        this.enter(e, S_CHASE, 0);
        return;
      }
      if (k < 1) return;
      this.enter(e, S_RECOVER, ACT_SPEW);
      e.volley = 1;
      e.leapT = FAN_GAP;
      this.spewed++;
      this.spit(e, [-FAN, 0, FAN]);
      return;
    }
    if (e.act === ACT_SPEW && e.volley > 0) {
      e.leapT -= dt;
      if (e.leapT > 0) return;
      e.volley = 0;
      this.spit(e, [-FAN / 2, FAN / 2]);
      return;
    }
    if (e.act === ACT_CHOKE && Math.random() < dt * 22) {
      // es raucht und tropft ihm aus der Brust
      g.parts.spawn(e.x + ux * 0.25, e.y + 0.5, e.z + uz * 0.25, rand(-0.5, 0.5), rand(-0.3, 0.9), rand(-0.5, 0.5), rand(0.3, 0.6), 0.045, SULFUR, 3, 1);
    }
    if (e.t < (e.act === ACT_CHOKE ? MAW_CHOKE : e.act === ACT_SPEW ? d.recover + FAN_GAP : d.recover)) return;
    if (e.act === ACT_CLAW) e.wheelT = CLAW_REST;
    else e.cool = (Math.max(2, 3.4 - g.wave * 0.05) + rand(0, 1.4)) * (fast ? 0.6 : 1);
    this.enter(e, S_CHASE, 0);
  }

  private enter(e: Enemy, state: number, act: number): void {
    e.state = state;
    e.t = 0;
    e.act = act;
  }

  /** Eine Ladung Schlacke, je Winkel (gegen e.aim) ein Brocken. */
  private spit(e: Enemy, fan: number[]): void {
    const g = this.g;
    const sv = SLAG_SPEED * g.diff.speed;
    const y = e.y + MAW_Y;
    // zielt auch in der Höhe: hinauf auf die Terrasse, hinab auf den Markt – dahinter klatscht sie auf den Boden
    const vy = (clamp(g.y + 0.45 - y, -4, 4) * sv) / Math.max(1.5, Math.hypot(g.x - e.x, g.z - e.z)) || 0.001;
    for (const a of fan) {
      const c = Math.cos(e.aim + a),
        s = Math.sin(e.aim + a);
      g.shots.list.push({ x: e.x + c * 0.4, y, z: e.z + s * 0.4, vx: c * sv, vy, vz: s * sv, life: SLAG_LIFE, kind: SLAG, dmg: SLAG_DMG, owner: e });
    }
    e.fuse = 0.16;
    g.flashes.push({ x: e.x, y, z: e.z, radius: 4, col: SULFUR, t: 0, life: 0.18, ball: 0 });
    g.sfx.play(spew(g.volAt(e.x, e.z)));
  }

  /** Ein Treffer: in die offene Brust geht er doppelt – und genug davon, ehe es speit, bringt es zum Würgen. Liefert, was durchkommt. */
  hit(e: Enemy, dmg: number, x: number, y: number, z: number): number {
    const g = this.g;
    if (!this.open(e)) return dmg;
    dmg *= MAW_SOFT;
    g.parts.burst(x, y, z, 5, SULFUR, 3, 0.4, 0.05, 1.6);
    if (e.state !== S_WINDUP) return dmg;
    e.actN += dmg;
    // (reicht es zum Töten, zerreißt es ihn gleich: falls)
    if (e.actN >= MAW_GULP && e.hp > dmg) this.choke(e);
    return dmg;
  }

  private choke(e: Enemy): void {
    const g = this.g;
    this.enter(e, S_RECOVER, ACT_CHOKE);
    e.volley = 0;
    this.choked++;
    const y = e.y + MAW_Y;
    g.parts.burst(e.x, y, e.z, 18, SULFUR, 3.6, 0.6, 0.06, 2.2);
    g.flashes.push({ x: e.x, y, z: e.z, radius: 4.5, col: SULFUR, t: 0, life: 0.25, ball: 0.3 });
    g.sfx.play(choke(g.volAt(e.x, e.z)));
    this.shout('VERSCHLUCKT!');
  }

  /** Es fällt. burst: mit offener Brust – was es speien wollte, zerreißt sie. */
  falls(e: Enemy, burst: boolean): void {
    const g = this.g;
    g.sfx.play(roar(g.volAt(e.x, e.z), burst));
    if (!burst) return;
    this.torn++;
    const y = e.y + MAW_Y;
    g.parts.burst(e.x, y, e.z, 30, SULFUR, 5, 0.8, 0.07, 2.4);
    g.parts.burst(e.x, y, e.z, 16, e.def.gore, 4, 1, 0.08, 2.8);
    g.flashes.push({ x: e.x, y, z: e.z, radius: 6, col: SULFUR, t: 0, life: 0.35, ball: 0.5 });
    g.shake = Math.min(2.5, g.shake + 0.35 * g.volAt(e.x, e.z));
    this.shout('ZERRISSEN!');
  }

  private shout(text: string): void {
    const g = this.g;
    if (g.popupT >= 0.5 && g.popup !== text) return;
    g.popup = text;
    g.popupCol = SULFUR;
    g.popupT = 1.1;
  }
}
