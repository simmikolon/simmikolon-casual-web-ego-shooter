// Was die übrigen Kerne am Einschlag tun: Kettenblitz (Blitz), Eissplitter (Frost) und die Zünder des
// Sperrfeuers (Spreng). Geister, Sägeblätter und Schlünde haben eigene Dateien.
//
// Von außen: der Schuss ruft chain und braucht FROST_BITE und BLAST_*; kill() in Game hängt Splitter an,
// wo ein Erstarrtes fällt, die Kern-Entladung Zünder. Die Explosion selbst (explode) bleibt in Game: auch
// Granaten, Raketen und Versuchstanks lösen sie aus.
//
// Welcher Kern geladen ist und wie lange noch (core, coreT, loadCore ...), führt Game.
import type { Enemy, Shatter } from '../entities';
import type { Game } from '../game';
import { ICE, S_DYING, S_SPAWN, WHITE } from '../common';
import { CORES } from '../data/arms';

/** Blitz: so oft springt er über, höchstens so weit */
export const ARC_JUMPS = 3;
const ARC_RANGE = 3.4;
/** Frost: so lange erstarrt, was getroffen wird */
export const FROST_BITE = 0.3;
/**
 * Fällt ein Erstarrtes, zersplittert es einen Augenblick später – Schaden und Frost für die Nächsten
 * im Umkreis (höchstens so viele: im dichten Gedränge fröre sonst alles auf einmal ein), die dann
 * wieder zersplittern können.
 */
export const SHATTER_DELAY = 0.09;
const SHATTER_MAX = 4,
  SHATTER_R = 2,
  SHATTER_DMG = 0.75,
  SHATTER_CHILL = 0.8;
/** Spreng: Radius, Schaden und Rückstoß der Explosion am Einschlag (den Spieler trifft sie nicht) */
export const BLAST_R = 1.8,
  BLAST_DMG = 2,
  BLAST_PUSH = 5;

export class Cores {
  /** Erstarrte, die gleich zersplittern */
  shatters: Shatter[] = [];
  /** Sprengladungen, die eine nach der anderen hochgehen */
  fuses: Shatter[] = [];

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

  /** Einmal je Bild: erst die Zünder, dann die Splitter. */
  update(dt: number): void {
    if (this.fuses.length) this.updateFuses(dt);
    if (this.shatters.length) this.updateShatters(dt);
  }

  /** Sperrfeuer: Sprengladungen, die eine nach der anderen hochgehen. */
  private updateFuses(dt: number): void {
    const g = this.g;
    for (const f of this.fuses) {
      f.delay -= dt;
      if (f.delay <= 0) g.explode(f.x, f.y, f.z, BLAST_R * 1.15, BLAST_DMG + 1, BLAST_PUSH);
    }
    this.fuses = this.fuses.filter((f) => f.delay > 0);
  }

  /** Frost-Kern: was erstarrt gefallen ist, zersplittert – Schaden und Frost für die Umstehenden. */
  private updateShatters(dt: number): void {
    const g = this.g;
    const A = g.arena;
    // Splitter, die dabei jemanden erledigen, hängen sich hinten an: die Kette läuft Bild für Bild weiter
    for (const s of this.shatters) {
      s.delay -= dt;
      if (s.delay > 0) continue;
      // die Splitter treffen die Nächsten
      const near: [Enemy, number][] = [];
      for (const e of g.enemies) {
        if (!g.solidFoe(e)) continue;
        const d = Math.hypot(e.x - s.x, e.z - s.z);
        if (d <= SHATTER_R + e.def.radius && A.los(s.x, s.z, e.x, e.z, A.shot)) near.push([e, d]);
      }
      near.sort((p, q) => p[1] - q[1]);
      for (const [e, d] of near.slice(0, SHATTER_MAX)) {
        const n = d || 1;
        e.chill = Math.max(e.chill, SHATTER_CHILL);
        g.damage(e, SHATTER_DMG, ((e.x - s.x) / n) * 0.5, ((e.z - s.z) / n) * 0.5, e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, true);
        e.flash = Math.min(e.flash, 0.55);
      }
      g.parts.burst(s.x, s.y, s.z, 16, ICE, 5.5, 0.5, 0.055, 2.2);
      g.parts.burst(s.x, s.y, s.z, 6, WHITE, 3.5, 0.35, 0.045, 2);
      g.flashes.push({ x: s.x, y: s.y, z: s.z, radius: 4.5, col: ICE, t: 0, life: 0.2, ball: 0 });
      g.rings.push({ x: s.x, z: s.z, radius: SHATTER_R, col: ICE, t: 0, life: 0.3, glow: 0 });
      g.sfx.icebreak(1 / (1 + Math.hypot(g.x - s.x, g.z - s.z) * 0.1));
    }
    this.shatters = this.shatters.filter((s) => s.delay > 0);
  }
}
