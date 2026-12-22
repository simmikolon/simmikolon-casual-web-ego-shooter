// Langfinger: zählt seine Beute, bis man ihm zu nahe kommt – dann rennt er, immer dorthin, wo der
// Spieler nicht ist. Wer ihn erlegt, bevor er entwischt, dem gehört sein Sack (kill()).
//
// Wann der nächste kommt, entscheidet die Regie (thief.wave, thief.due); dev/ ruft appear() mit
// &dieb (switches.ts) und liest seen und kills für die Auswertung (sim.ts).
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { rand } from '../../core/util';
import { DUST, S_DYING, WHITE } from '../common';
import { GOLD } from '../data/enemies';
import { tmpDir } from './common';

/** Ab dieser Welle schleicht einer herein */
export const THIEF_FROM = 4;
/** ... und so lange hat man, bevor er entwischt */
const THIEF_TIME = 13;

export class Thief {
  /** Der nächste kommt frühestens mit dieser Welle; due > 0: er ist unterwegs (beides stellt die Regie) */
  wave = THIEF_FROM;
  due = 0;
  /** sein Fluchtweg: Wegfeld zu einem Ziel fern vom Spieler – und die Uhr bis zum nächsten Plan */
  private field: Int16Array | null = null;
  private goal = { x: 0, z: 0 };
  private plan = 0;
  /** Uhr für das Klimpern seiner Schritte */
  private jingle = 0;
  /** gesichtete und erlegte Langfinger (für die Auswertung) */
  seen = 0;
  kills = 0;

  constructor(private readonly g: Game) {}

  /** Ein Langfinger schleicht herein – möglichst dort, wo man ihn gleich sieht. */
  appear(): Enemy {
    const g = this.g;
    const A = g.arena;
    const path = A.def.spawnPath ?? 0;
    let p = A.randomOpen(g.x, g.z, 5, 9, path);
    for (let k = 0; k < 12 && !A.los(p.x, p.z, g.x, g.z, A.shot); k++) p = A.randomOpen(g.x, g.z, 5, 9, path);
    const e = g.brood.spawn('thief', p.x, p.z);
    if (g.mutator !== 'brittle') e.hp = Math.round(e.def.hp + g.wave * 0.5);
    e.maxHp = e.hp;
    e.spawnT = 0.7;
    this.seen++;
    this.due = 0;
    g.popup = 'EIN LANGFINGER!';
    g.popupCol = GOLD;
    g.popupT = 2.2;
    g.flashes.push({ x: p.x, y: e.y + 0.5, z: p.z, radius: 7, col: GOLD, t: 0, life: 0.6, ball: 0.5 });
    g.parts.burst(p.x, e.y + 0.4, p.z, 20, GOLD, 3, 0.8, 0.05, 3);
    g.sfx.thief();
    return e;
  }

  /**
   * Langfinger: zählt seine Beute, bis man ihm zu nahe kommt – dann rennt er, immer dorthin, wo
   * der Spieler nicht ist. Wer ihn erlegt, bevor er sich davonmacht, dem gehört sein Sack.
   * Schreibt die Wunschbewegung nach tmpDir.
   */
  step(e: Enemy, dt: number, dist: number, spd: number): void {
    const g = this.g;
    const A = g.arena;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    if (e.act === 0) {
      if (dist > 4.5 && e.hp >= e.maxHp && e.t < 5) return;
      // aufgeschreckt
      e.act = 1;
      e.fuse = THIEF_TIME;
      this.plan = 0;
    }
    e.fuse -= dt;
    if (e.fuse <= 0) {
      this.vanish(e);
      return;
    }
    this.plan -= dt;
    if (this.plan <= 0 || !this.field || Math.hypot(e.x - this.goal.x, e.z - this.goal.z) < 1.2) this.planEscape(e);
    A.fieldDir(this.field!, e.x, e.z, tmpDir, true);
    tmpDir.x *= spd;
    tmpDir.z *= spd;
    // er verliert Münzen: eine goldene Spur – und jeder Schritt klimpert
    if (Math.random() < dt * 22) g.parts.spawn(e.x + rand(-0.15, 0.15), e.y + rand(0.25, 0.6), e.z + rand(-0.15, 0.15), rand(-0.5, 0.5), rand(0.8, 2), rand(-0.5, 0.5), rand(0.4, 0.7), 0.04, GOLD, 7, 1);
    this.jingle -= dt;
    if (this.jingle <= 0) {
      this.jingle = 0.21;
      g.sfx.jingle(g.volAt(e.x, e.z));
    }
    // kurz bevor er entwischt, wird er hektisch
    if (e.fuse < 2.5 && Math.random() < dt * 14) g.parts.spawn(e.x, e.y + d.h, e.z, rand(-1, 1), rand(1, 2.4), rand(-1, 1), 0.4, 0.045, WHITE, 5, 1);
  }

  /** Sucht dem Langfinger ein Fluchtziel: weit weg vom Spieler und für ihn früher zu erreichen als für den. */
  private planEscape(e: Enemy): void {
    const g = this.g;
    const A = g.arena;
    const n = A.w * A.h;
    if (!this.field || this.field.length !== n) this.field = new Int16Array(n);
    const f = this.field;
    A.fillField(f, e.x, e.z, true);
    let best = -1e9,
      bx = e.x,
      bz = e.z;
    for (let k = 0; k < 14; k++) {
      const p = A.randomOpen(g.x, g.z, 7);
      const i = Math.floor(p.z) * A.w + Math.floor(p.x);
      const mine = f[i];
      if (mine < 0) continue;
      const his = A.flowWalk[i] < 0 ? 60 : A.flowWalk[i];
      const score = his - 0.6 * mine + rand(0, 3);
      if (score > best) {
        best = score;
        bx = p.x;
        bz = p.z;
      }
    }
    this.goal.x = bx;
    this.goal.z = bz;
    A.fillField(f, bx, bz, true);
    this.plan = rand(1.6, 2.4);
  }

  /** Der Langfinger entwischt: er verschwindet im Boden – samt Sack. */
  private vanish(e: Enemy): void {
    const g = this.g;
    e.state = S_DYING;
    e.t = 0;
    e.dieT = 0.45;
    e.struck = true;
    g.parts.burst(e.x, e.y + 0.15, e.z, 18, DUST, 2.6, 0.6, 0.06, 2, 0.2);
    g.popup = 'ENTWISCHT!';
    g.popupCol = [0.8, 0.68, 0.4];
    g.popupT = 1.6;
    g.sfx.thiefGone();
  }
}
