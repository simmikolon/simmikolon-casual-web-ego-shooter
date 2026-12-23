// Rotten: der Einzug (send), der Tross am Bannerträger (follow), sein Zeichen zum Angriff (rally)
// und was geschieht, wenn er fällt (scatter). Aus welchen Arten sie bestehen, steht in
// data/enemies.ts (SQUADS); wann die nächste kommt (due, left), zählt die Regie (SQUADS_AT in data/waves.ts).
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { angDiff, rand } from '../../core/util';
import { INTRO_TIME, S_DYING, SPAWN_TIME, WHITE } from '../common';
import { HEAD_OF } from '../data/waves';
import { ENEMIES, SQUADS } from '../data/enemies';
import { LESSONS } from '../data/lessons';
import { tmpAir, tmpDir } from './common';
import { HOP_AIR } from './foot';

/**
 * Der Tross hält sich beim Bannerträger, bis der das Zeichen gibt (sein erster Angriff), der Spieler
 * so nahe kommt, auf die Rotte schießt – oder so viele Sekunden um sind.
 */
export const ESCORT_NEAR = 5,
  ESCORT_TIME = 14;
/** Fällt der Bannerträger als Erster, taumelt der Rest so lange (sonst nur kurz) – und jeder Taumelnde ist so viele Punkte wert */
const ROUT_DAZE = 2.6,
  ROUT_DAZE_LATE = 1.2,
  ROUT_SCORE = 40;

export class Squads {
  /** > 0: die nächste ist unterwegs; so viele kommen in dieser Welle noch */
  due = 0;
  left = 0;
  private last = '';
  /** eingezogene und zersprengte Rotten (für die Auswertung) */
  sent = 0;
  routs = 0;

  constructor(private readonly g: Game) {}

  /**
   * Schickt eine Rotte herein: alle Mitglieder treten kurz nacheinander an derselben Stelle aus dem
   * Licht (oder, beim Spuk, rings um den Spieler). Ihr Preis geht vom Budget ab – der übrige
   * Nachschub stockt so lange. Es kommt nur eine, die noch ganz hineinpasst – sonst keine (false).
   * Mit id öffentlich zum Testen.
   */
  send(id?: string): boolean {
    const g = this.g;
    const A = g.arena;
    const free = g.director.free;
    const fits = (k: string): boolean => SQUADS[k].who.reduce((n, t) => n + (HEAD_OF[t] ?? 1), 0) <= free;
    const pool = id ? [id] : Object.keys(SQUADS).filter((k) => SQUADS[k].from <= g.wave && k !== this.last && !SQUADS[k].who.some((t) => g.director.banned.has(t)) && fits(k));
    if (!pool.length || !SQUADS[pool[0]]) return false;
    const key = pool[Math.floor(Math.random() * pool.length)];
    const q = SQUADS[key];
    this.last = key;
    this.sent++;
    // die ersten Male steht dabei, worauf es ankommt – danach, wer kommt
    const fresh = !q.spread && g.learn('rotte', true);
    g.introQueue.push({ title: 'ROTTE: ' + q.name, tip: fresh ? LESSONS.rotte[1] : q.desc, col: q.col, time: fresh ? INTRO_TIME : 3 });
    g.sfx.rotte();
    let lead: Enemy | null = null;
    const path = A.def.spawnPath ?? 0;
    // die Rotte zieht durch eine der Pforten ein (im abgeriegelten Labor im Sektor des Spielers)
    // (der Spuk kommt von allen Seiten – er braucht keine Pforte)
    const p = q.spread ? { x: g.x, z: g.z } : g.rifts.entry(true)!;
    const turn = Math.random() * 6.283;
    const angles: number[] = [];
    const last = { x: p.x, z: p.z };
    let cost = 0;
    q.who.forEach((type, i) => {
      const def = ENEMIES[type];
      let x = p.x,
        z = p.z;
      if (q.spread && q.clump && i % q.clump !== 0) {
        // im Grüppchen: dicht bei dem, der eben von dieser Seite kam
        x = last.x + rand(-1.1, 1.1);
        z = last.z + rand(-1.1, 1.1);
        if (A.collides(x, z, 0.3)) {
          x = last.x;
          z = last.z;
        }
      } else if (q.spread) {
        // von mehreren Seiten: unter ein paar Plätzen den, der am weitesten von den schon gewählten Richtungen liegt
        let best = -1;
        const bat = type === 'bat';
        for (let n = 0; n < (i || bat ? 8 : 1); n++) {
          const c = A.randomOpen(g.x, g.z, 7, 12, path);
          const a = Math.atan2(c.z - g.z, c.x - g.x);
          let gap = 9;
          for (const b of angles) gap = Math.min(gap, Math.abs(angDiff(a, b)));
          if (bat) {
            // (der Schwarm fällt am liebsten dort ein, wo Platz nach oben ist)
            A.airBox(c.x, c.z, 0.5, tmpAir);
            gap = Math.min(gap, 3.2) + (tmpAir.hi - tmpAir.lo >= 3.5 ? 4 : 0);
          }
          if (gap > best) {
            best = gap;
            x = c.x;
            z = c.z;
          }
        }
        angles.push(Math.atan2(z - g.z, x - g.x));
        last.x = x;
        last.z = z;
      } else if (i > 0) {
        // im Halbkreis um den Anführer – aber nicht in die Mauer und nicht in die Glut
        const a = turn + (i / (q.who.length - 1)) * 6.283;
        const sx = p.x + Math.cos(a) * 0.7,
          sz = p.z + Math.sin(a) * 0.7;
        if (!A.collides(sx, sz, def.radius * 0.8) && !A.inLava(sx, sz)) {
          x = sx;
          z = sz;
        }
      }
      const e = g.brood.spawn(type, x, z);
      e.spawnT = SPAWN_TIME + i * 0.12;
      cost += def.cost;
      if (q.spread) {
        if (Math.random() < g.markChance) g.brood.brand(e);
      } else if (!lead) {
        // der Erste trägt das Banner (und kein Mal – das eine Zeichen genügt)
        lead = e;
        e.banner = q.col;
        e.pack = [];
      } else {
        e.lead = lead;
        e.escort = true;
        lead.pack!.push(e);
        if (Math.random() < g.markChance) g.brood.brand(e);
      }
    });
    g.director.spend(cost);
    return true;
  }

  /**
   * Im Tross: hält sich dicht beim Bannerträger und zieht mit ihm. Ist der außer Sicht, nimmt es
   * denselben Weg zum Spieler wie er. Schreibt die Wunschbewegung nach tmpDir.
   */
  follow(e: Enemy, spd: number, nx: number, nz: number): void {
    const g = this.g;
    const L = e.lead!;
    const dx = L.x - e.x,
      dz = L.z - e.z;
    const dl = Math.hypot(dx, dz) || 1;
    const near = L.def.radius + e.def.radius + 0.45;
    // Gallerte hüpfen auch im Tross
    const hop = e.def.hop;
    const pace = hop ? ((e.anim * hop) % 1 < HOP_AIR ? 1.45 : 0.2) : 1;
    if (dl < near) {
      // im Gleichschritt
      tmpDir.x = L.vx;
      tmpDir.z = L.vz;
    } else if (dl < 7 && g.arena.losWalk(e.x, e.z, L.x, L.z)) {
      const k = Math.min(1, 0.4 + (dl - near)) * spd * pace;
      tmpDir.x = (dx / dl) * k;
      tmpDir.z = (dz / dl) * k;
    } else {
      tmpDir.x = nx * spd * pace;
      tmpDir.z = nz * spd * pace;
    }
  }

  /** Der Bannerträger gibt das Zeichen: der Tross löst sich und stürmt los – nicht alle im selben Augenblick. */
  rally(lead: Enemy): void {
    const g = this.g;
    lead.packT = -1;
    let n = 0;
    for (const m of lead.pack ?? []) {
      if (!m.escort) continue;
      m.escort = false;
      if (m.state === S_DYING) continue;
      m.cool = Math.max(m.cool, rand(0.1, 0.6));
      if (lead.banner) g.parts.burst(m.x, m.y + m.def.h * 0.8, m.z, 5, lead.banner, 2, 0.4, 0.045, 0.5);
      n++;
    }
    if (n && lead.state !== S_DYING) g.sfx.rally(g.volAt(lead.x, lead.z));
  }

  /**
   * Der Bannerträger fällt. Lebt sein ganzer Tross noch, ist die Rotte zersprengt: alle taumeln
   * lange, und jeder Taumelnde zählt. Sonst erschrecken die Übrigen nur kurz.
   */
  scatter(lead: Enemy, byPlayer: boolean): void {
    const g = this.g;
    const pack = lead.pack!;
    lead.pack = null;
    const left = pack.filter((m) => m.state !== S_DYING && !m.gone);
    const first = byPlayer && left.length === pack.length;
    for (const m of left) {
      m.escort = false;
      m.lead = null;
      m.frenzy = 0;
      g.brood.stun(m, first ? ROUT_DAZE : ROUT_DAZE_LATE);
      if (lead.banner) g.parts.burst(m.x, m.y + m.def.fly + m.def.h, m.z, 6, lead.banner, 1.8, 0.5, 0.045, 0.3);
    }
    if (!first || !left.length) return;
    this.routs++;
    g.score += Math.round(ROUT_SCORE * left.length * g.level * g.greed);
    g.popup = 'ROTTE ZERSPRENGT!';
    g.popupCol = lead.banner ?? WHITE;
    g.popupT = 1.6;
    g.sfx.rout();
  }
}
