// Die Seelenschale: jeder Kill füllt sie. Ist sie voll, wartet über dem Altar ein Segen – so kommt man
// auch zwischen den Fürsten zu Segen. Jeder weitere kostet mehr. Im Turm gibt sie Geld statt Segen: Die kauft man dort (turm/laden.ts).
//
// Von außen: die Regeln füllen sie (add), das HUD zeigt now und goal, Game nimmt den Segen auf.
import type { ArenaDifficulty } from '../difficulty';
import type { Game } from '../game';
import { ALTAR_Y, SOUL } from '../common';

const SOUL_FIRST = 60,
  SOUL_STEP = 60,
  SOUL_CURVE = 6;
/** So viele Seelen kostet der nächste Segen am Altar, wenn schon n geholt sind */
const soulCost = (n: number, diff: ArenaDifficulty): number => (SOUL_FIRST + SOUL_STEP * n + SOUL_CURVE * n * n) * diff.souls;

export class Souls {
  /** Seelen in der Schale und wie viele der nächste Segen kostet */
  now = 0;
  goal: number;
  /** so viele Segen hat die Schale schon freigegeben – danach richtet sich ihr Preis */
  private due = 0;

  constructor(private readonly g: Game) {
    this.goal = soulCost(0, g.diff);
  }

  add(n: number): void {
    this.now += n;
    this.check();
  }

  /**
   * Ist die Seelenschale voll, erscheint über dem Altar ein Segen. Der nächste erst, wenn dieser
   * geholt ist – die Seelen dafür sammeln sich derweil weiter. Im Turm zahlt sie gleich aus, und es fliegt einem zu.
   */
  check(): void {
    const g = this.g;
    if (this.now < this.goal || g.dead || (!g.turm && (g.boonWaiting || !g.perkLeft))) return;
    this.now -= this.goal;
    this.due++;
    this.goal = soulCost(this.due, g.diff);
    const al = g.altar;
    const ay = g.arena.baseAt(al.x, al.z);
    if (g.turm) {
      g.turm.kasse.schale(al.x, ay + 1.4, al.z);
      return;
    }
    g.pickups.push({ x: al.x, y: ay + ALTAR_Y + 0.3, z: al.z, kind: 'boon', t: 0, ttl: 1e9, orbit: true, homing: false });
    g.notes.tick('BOON AT THE ALTAR', SOUL, 3.2);
    g.flashes.push({ x: al.x, y: ay + 1.4, z: al.z, radius: 9, col: SOUL, t: 0, life: 0.7, ball: 0.8 });
    g.parts.burst(al.x, ay + 1.4, al.z, 30, SOUL, 3.5, 0.9, 0.05, 2.5);
    g.sfx.boon();
  }
}
