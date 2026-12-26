// Alb: so gut wie unsichtbar, solange er schleicht. Wer ihn trifft, anzündet, erstarren lässt oder
// durchs Wasser treibt, sieht ihn; zum Hieb muss er sich ohnehin zeigen.
//
// Wie verborgen einer ist, steht am Monster selbst (e.veil, e.fuse = so lange noch enttarnt). Von
// außen lesen das Auto-Feuer, der Bot und das HUD den Schleier; Treffer und Feuerball enttarnen ihn
// mit ALB_SHOWN. Sein Flirren und seine Augen zeichnet draw/brood.ts, ihn selbst art/alb.ts (welches Bild: draw/bande.ts).
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { clamp, damp, rand } from '../../core/util';
import { S_CHASE, S_RECOVER, S_WINDUP } from '../common';
import { NIGHT } from '../data/enemies';
import { tmpDir } from './common';

/**
 * So wenig ist von ihm zu sehen, solange er sich verbirgt (aus der Nähe etwas mehr), so lange
 * bleibt er nach einem Treffer enttarnt – und in diesem Umkreis hört man ihn atmen.
 */
export const ALB_FAINT = 0.07,
  ALB_NEAR = 0.2,
  ALB_SHOWN = 1.1;
const ALB_HEAR = 7.5;
/** Seine Augen sitzen so weit links und rechts der Mitte (Schritt) */
export const ALB_EYES = [-0.052, 0.052];

export class Alb {
  /** Uhr für das Atmen der Albe (damit nicht alle zugleich schnaufen) */
  t = 0;

  constructor(private readonly g: Game) {}

  /** Einmal je Bild, bevor die Brut an der Reihe ist. */
  tick(real: number): void {
    this.t -= real;
  }

  /**
   * Der Alb verbirgt sich, solange er schleicht – wer ihn trifft, anzündet, erstarren lässt
   * oder durchs Wasser treibt, sieht ihn.
   */
  veil(e: Enemy, real: number): void {
    e.fuse = Math.max(0, e.fuse - real);
    const shown = e.state !== S_CHASE || e.fuse > 0 || e.burn > 0 || e.daze > 0 || e.flash > 0.05 || e.sink > 0.3 || this.g.brood.slowOf(e) < 1;
    e.veil = damp(e.veil, shown ? 0 : 1, shown ? 18 : 2.4, real);
  }

  /**
   * Schaut der Spieler in seine Richtung, schlägt er einen Bogen – er will ihm in den Rücken. Zum
   * Hieb muss er sich zeigen: dann faucht er, und man hat einen Augenblick. Schreibt die
   * Wunschbewegung nach tmpDir.
   */
  step(e: Enemy, dt: number, dist: number, ux: number, uz: number, nx: number, nz: number, spd: number, see: boolean, level: boolean, fast: boolean): void {
    const g = this.g;
    const d = e.def;
    tmpDir.x = tmpDir.z = 0;
    if (e.state === S_CHASE) {
      const fx = Math.cos(g.yaw),
        fz = Math.sin(g.yaw);
      const hidden = e.veil > 0.5;
      // so sehr steht er im Blick des Spielers (1 = mitten im Fadenkreuz)
      const facing = -(fx * ux + fz * uz);
      if (see && hidden && facing > 0.45 && dist > 2.4 && dist < 9) {
        // im Bogen aus dem Blickfeld heraus, auf der Seite, auf der er ohnehin steht
        const s = fz * ux - fx * uz >= 0 ? 1 : -1;
        tmpDir.x = (ux * 0.45 + uz * s * 0.9) * spd;
        tmpDir.z = (uz * 0.45 - ux * s * 0.9) * spd;
      } else {
        tmpDir.x = nx * spd;
        tmpDir.z = nz * spd;
      }
      if (hidden) {
        // er atmet – wer hinhört, weiß, dass er da ist
        if (dist < ALB_HEAR && this.t <= 0 && !g.dead) {
          this.t = rand(1.2, 2.2);
          g.sfx.albBreath(clamp(1.15 - dist / ALB_HEAR, 0.2, 1));
        }
        // ... und Nacht dampft von ihm ab: mehr verrät ihn nicht
        if (Math.random() < dt * 7) g.parts.spawn(e.x + rand(-0.22, 0.22), e.y + rand(0.15, 1.1), e.z + rand(-0.22, 0.22), 0, rand(0.15, 0.5), 0, rand(0.4, 0.7), 0.035, NIGHT, -0.2, 0.6);
      }
      if (dist < d.reach * 0.92 && level && e.cool <= 0 && !g.dead) {
        e.state = S_WINDUP;
        e.t = 0;
        g.sfx.albHiss(g.volAt(e.x, e.z));
      }
      return;
    }
    if (e.state === S_WINDUP) {
      tmpDir.x = nx * spd * 0.35;
      tmpDir.z = nz * spd * 0.35;
      if (e.t < d.windup * (fast ? 0.7 : 1)) return;
      if (dist < d.reach + 0.35 && level) g.hurt(d.damage, e.x, e.z, e.type);
      e.state = S_RECOVER;
      e.t = 0;
      return;
    }
    if (e.t >= d.recover) {
      e.state = S_CHASE;
      e.cool = 0.6;
      // einen Atemzug lang bleibt er noch zu sehen
      e.fuse = Math.max(e.fuse, 0.35);
    }
  }
}
