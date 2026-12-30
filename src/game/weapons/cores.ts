// Was zwei Kerne am Einschlag tun: der Kettenblitz (Blitz) und die Zünder (Spreng). Bolzen und Sägeblätter haben eigene Dateien.
//
// Von außen: der Schuss ruft chain und braucht BLAST_*; Zünder legen die Kern-Entladung und der Mörser des Relikts.
// Die Explosion selbst (explode) bleibt in Game: auch Blählinge lösen sie aus.
//
// Welcher Kern geladen ist (core, loadCore), führt Game.
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { S_DYING, S_SPAWN } from '../common';
import { CORES } from '../data/arms';

/** Blitz: so oft springt er über, höchstens so weit */
export const ARC_JUMPS = 3;
const ARC_RANGE = 3.4;
/** Spreng: Radius, Schaden und Rückstoß der Explosion am Einschlag (den Spieler trifft sie nicht) */
export const BLAST_R = 1.8,
  BLAST_DMG = 2,
  BLAST_PUSH = 5;

/** Eine Sprengladung: so lange (s) noch, dann geht sie hoch */
interface Fuse {
  x: number;
  y: number;
  z: number;
  delay: number;
}

export class Cores {
  /** Sprengladungen, die eine nach der anderen hochgehen */
  fuses: Fuse[] = [];

  constructor(private readonly g: Game) {}

  /** Blitz-Kern: der Treffer springt auf die nächsten Monster über, so oft und mit so viel Schaden. Liefert, wen er traf, der Reihe nach. */
  chain(from: Enemy, fromY: number, jumps = ARC_JUMPS, dmg = 1): Enemy[] {
    const g = this.g;
    const A = g.arena;
    const hit: Enemy[] = [from];
    const pts = [from.x, fromY, from.z];
    let cur = from;
    for (let j = 0; j < jumps; j++) {
      let next: Enemy | null = null;
      let bd = ARC_RANGE * ARC_RANGE;
      for (const e of g.enemies) {
        if (e.state === S_DYING || (e.state === S_SPAWN && e.t < 0.2) || hit.includes(e)) continue;
        const d2 = (e.x - cur.x) * (e.x - cur.x) + (e.z - cur.z) * (e.z - cur.z);
        if (d2 >= bd || !A.los(cur.x, cur.z, e.x, e.z, A.shot)) continue;
        bd = d2;
        next = e;
      }
      if (!next) break;
      hit.push(next);
      const ny = next.y + next.def.fly + next.def.h * 0.55;
      const l = Math.sqrt(bd) || 1;
      pts.push(next.x, ny, next.z);
      g.damage(next, dmg, ((next.x - cur.x) / l) * 0.5, ((next.z - cur.z) / l) * 0.5, next.x, ny, next.z, true);
      // übergesprungene Treffer blitzen schwächer als der direkte
      next.flash = Math.min(next.flash, 0.55);
      cur = next;
    }
    if (pts.length > 3) {
      g.arcs.push({ pts, t: 0, life: 0.13 });
      g.flashes.push({ x: cur.x, y: pts[pts.length - 2], z: cur.z, radius: 3.4, col: CORES.arc.col, t: 0, life: 0.12, ball: 0 });
      g.sfx.zap();
    }
    return hit;
  }

  /** Sperrfeuer: Sprengladungen, die eine nach der anderen hochgehen. Einmal je Bild. */
  update(dt: number): void {
    if (!this.fuses.length) return;
    const g = this.g;
    for (const f of this.fuses) {
      f.delay -= dt;
      if (f.delay <= 0) g.explode(f.x, f.y, f.z, BLAST_R * 1.15, BLAST_DMG + 1, BLAST_PUSH);
    }
    this.fuses = this.fuses.filter((f) => f.delay > 0);
  }
}
