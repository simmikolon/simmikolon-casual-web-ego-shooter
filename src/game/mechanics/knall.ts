// Was im Neonviertel in die Luft geht, wenn man darauf schießt (FloorDef.bangs):
//
//   gas    Gasflasche: ein Treffer, sie pfeift, dann reißt sie alles in ihrer Nähe mit – auch die Flasche daneben. Danach ist sie weg
//   trafo  Stromkasten am Rand (die Zelle selbst steht in der Karte): ein Treffer, und der Lichtbogen springt auf die Nächsten
//          über. Nach einer Weile hat er sich erholt
//
// Dem Spieler tut beides nichts – es soll sich lohnen, darauf zu schießen, statt darum herum. Geschossen wird über Rules.inWay
// (weapons/gun.ts), mitgerissen über Rules.shaken (Game.explode).
import type { BangDef } from '../arena-def';
import type { Game } from '../game';
import type { LightSet, Renderer, RGB } from '../../gfx/renderer';
import { rand } from '../../core/util';
import * as klang from '../../klang/neon';
import { INTRO_TIME, S_DYING, WHITE } from '../common';

/** Radius, in dem ein Schuss trifft; so lange pfeift eine Flasche; Reichweite und Wucht */
const GAS_R = 0.3,
  FUSE = 0.34,
  BLAST_R = 3.9,
  BLAST = 17,
  PUSH = 13;
const BOX_R = 0.74,
  ARC_R = 6.5,
  ARC = 9,
  ARC_MAX = 6,
  REST = 14;
const FIRE: RGB = [1, 0.5, 0.14],
  VOLT: RGB = [0.45, 0.85, 1],
  WARN: RGB = [1, 0.75, 0.2];
const tmpL: [number, number, number] = [1, 1, 1];

interface Bang {
  def: BangDef;
  y: number;
  /** Restzeit bis zum Knall (gas) bzw. bis er wieder geladen ist (trafo); -1 = nichts */
  t: number;
  gone: boolean;
}

/** Was in einer Schusslinie steht: wie weit weg, wie hoch, und was geschieht, wenn die Kugel dort ankommt */
export interface InWay {
  t: number;
  y: number;
  strike: () => void;
}

export class Bangs {
  private readonly list: Bang[];
  /** wie oft es geknallt hat (für die Läufe des Bots) */
  count = 0;
  private told = false;

  constructor(private readonly g: Game) {
    this.list = (g.arena.def.tower?.bangs ?? []).map((def) => ({ def, y: g.arena.groundAt(def.x, def.z), t: -1, gone: false }));
  }

  get any(): boolean {
    return this.list.length > 0;
  }

  /** Das Vorderste auf einem Strahl vom Spieler aus */
  inWay(dx: number, dz: number, maxT: number): InWay | null {
    const g = this.g;
    let best: Bang | null = null,
      bt = maxT;
    for (const b of this.list) {
      if (b.gone || b.t >= 0) continue;
      const R = b.def.kind === 'gas' ? GAS_R : BOX_R;
      const ex = b.def.x - g.x,
        ez = b.def.z - g.z;
      const along = ex * dx + ez * dz;
      if (along < 0.05 || along > bt + R) continue;
      const off2 = ex * ex + ez * ez - along * along;
      if (off2 >= R * R) continue;
      const t = Math.max(0.05, along - Math.sqrt(R * R - off2));
      if (t > bt) continue;
      best = b;
      bt = t;
    }
    if (!best) return null;
    const b = best;
    return { t: bt, y: b.y + rand(0.3, 0.7), strike: () => this.strike(b) };
  }

  private strike(b: Bang): void {
    const g = this.g;
    const { x, z } = b.def;
    const vol = g.volAt(x, z);
    if (b.def.kind === 'trafo') {
      this.spring(b);
      return;
    }
    b.t = FUSE;
    g.sfx.play(klang.clank, vol);
    g.sfx.play(klang.hiss, vol);
  }

  /** Eine Explosion in der Nähe reißt mit, was noch steht (Abstand R) */
  shaken(x: number, z: number, R: number): void {
    for (const b of this.list) {
      if (b.gone || b.t >= 0 || b.def.kind !== 'gas') continue;
      if (Math.hypot(b.def.x - x, b.def.z - z) < R + GAS_R) b.t = 0.12 + Math.random() * 0.12;
    }
  }

  update(dt: number): void {
    const g = this.g;
    for (const b of this.list) {
      const { x, z, kind } = b.def;
      if (b.gone) continue;
      // der Hinweis, wenn man zum ersten Mal eine vor sich hat
      if (!this.told && kind === 'gas' && Math.hypot(x - g.x, z - g.z) < 9 && (x - g.x) * Math.cos(g.yaw) + (z - g.z) * Math.sin(g.yaw) > 2 && g.arena.los(g.x, g.z, x, z, g.arena.shot)) {
        this.told = true;
        g.introQueue.push({ title: 'GASFLASCHEN', tip: 'EIN SCHUSS GENÜGT - AM BESTEN, WENN SIE DANEBEN STEHEN', col: WARN, time: INTRO_TIME });
      }
      if (b.t < 0) {
        if (kind === 'trafo' && Math.random() < dt * 0.5) this.spark(b, 2);
        continue;
      }
      b.t -= dt;
      if (kind === 'gas') {
        // das Ventil bläst
        if (Math.random() < dt * 60) g.parts.spawn(x, b.y + 0.95, z, rand(-1.4, 1.4), rand(1.5, 4), rand(-1.4, 1.4), rand(0.15, 0.35), 0.05, Math.random() < 0.5 ? [1, 0.9, 0.7] : FIRE, 0, 1);
        if (b.t < 0) this.burst(b);
      } else if (Math.random() < dt * 5) this.spark(b, 3);
    }
  }

  private burst(b: Bang): void {
    const g = this.g;
    const { x, z } = b.def;
    b.gone = true;
    this.count++;
    g.explode(x, b.y + 0.6, z, BLAST_R, BLAST, PUSH, FIRE, 1);
    g.flashes.push({ x, y: b.y + 1, z, radius: 13, col: FIRE, t: 0, life: 0.55, ball: 1.7 });
    g.rings.push({ x, z, radius: BLAST_R + 0.6, t: 0, life: 0.4, col: WARN, glow: 0 });
    // Fetzen und Glut
    for (let i = 0; i < 26; i++) g.parts.spawn(x, b.y + 0.5, z, rand(-5, 5), rand(1.5, 7), rand(-5, 5), rand(0.5, 1.3), rand(0.03, 0.07), i % 3 ? FIRE : [0.5, 0.1, 0.08], 10, i % 3 ? 1 : 0);
  }

  /** Der Lichtbogen springt auf die Nächsten über. */
  private spring(b: Bang): void {
    const g = this.g;
    const { x, z } = b.def;
    const y = b.y + 1.05;
    b.t = REST;
    this.count++;
    g.sfx.play(klang.arcing, Math.max(0.3, g.volAt(x, z)));
    g.flashes.push({ x, y, z, radius: 7, col: VOLT, t: 0, life: 0.4, ball: 0.22 });
    this.spark(b, 14);
    const near = g.enemies
      .filter((e) => e.state !== S_DYING && g.solidFoe(e) && Math.hypot(e.x - x, e.z - z) < ARC_R)
      .sort((a, c) => Math.hypot(a.x - x, a.z - z) - Math.hypot(c.x - x, c.z - z))
      .slice(0, ARC_MAX);
    for (const e of near) {
      const cy = e.y + e.def.h * 0.55;
      const pts: number[] = [];
      const n = 2;
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          j = i === 0 || i === n ? 0 : 0.35;
        pts.push(x + (e.x - x) * u + rand(-j, j), y + (cy - y) * u + rand(-j, j), z + (e.z - z) * u + rand(-j, j));
      }
      g.arcs.push({ pts, t: 0, life: 0.32, col: VOLT });
      const d = Math.hypot(e.x - x, e.z - z) || 1;
      g.damage(e, ARC, (e.x - x) / d, (e.z - z) / d, e.x, cy, e.z, true, true);
      if (e.state !== S_DYING) g.brood.stun(e, 1.6);
    }
  }

  private spark(b: Bang, n: number): void {
    for (let i = 0; i < n; i++) this.g.parts.spawn(b.def.x + rand(-0.4, 0.4), b.y + 1.05, b.def.z + rand(-0.4, 0.4), rand(-1.6, 1.6), rand(0.6, 3), rand(-1.6, 1.6), rand(0.2, 0.5), 0.03, i % 3 ? VOLT : [1, 1, 1], 9, 1);
  }

  lights(L: LightSet): void {
    const g = this.g;
    for (const b of this.list) {
      if (b.gone || Math.hypot(b.def.x - g.x, b.def.z - g.z) > 24) continue;
      if (b.def.kind === 'gas' ? b.t >= 0 : b.t > REST - 0.5) {
        const c = b.def.kind === 'gas' ? FIRE : VOLT;
        const w = 0.5 + Math.random() * 0.5;
        L.add(b.def.x, b.y + 1.1, b.def.z, 5, c[0] * w, c[1] * w, c[2] * w);
      }
    }
  }

  draw(r: Renderer, time: number, rx: number, rz: number): void {
    const g = this.g;
    for (const b of this.list) {
      const { x, z, kind } = b.def;
      const d = Math.hypot(x - g.x, z - g.z);
      if (b.gone || d > 44) continue;
      if (kind === 'gas') {
        const hot = b.t >= 0;
        const rect = r.rects['n_gas' + (hot && Math.floor(time * 18) & 1 ? 1 : 0)];
        const j = hot ? 0.03 * Math.sin(time * 90) : 0;
        r.lights.sample(x, b.y + 0.5, z, tmpL, 0.35);
        r.shadows.floorDisc(x, b.y + 0.012, z, 0.34, 0, 0, 0, 0.5);
        r.world.billboard(rect, rx, rz, x + j, b.y, z, 0.54, 1.02, tmpL, WHITE, 1, 0, 0.16 + (hot ? 0.4 : 0.05 * Math.sin(time * 3 + x)));
      } else if (b.t < 0) {
        // geladen: das Warnschild leuchtet, oben glimmt es
        const v = r.rects.n_volt;
        r.world.billboard(v, rx, rz, x + ((g.x - x) / (d || 1)) * 0.6, b.y + 0.36, z + ((g.z - z) / (d || 1)) * 0.6, 0.36, 0.36, WHITE, WHITE, 1, 0, 0.75 + 0.25 * Math.sin(time * 4 + x));
        r.add.disc(rx, rz, x, b.y + 1.05, z, 0.3, VOLT[0], VOLT[1], VOLT[2], 0.25 + 0.15 * Math.sin(time * 7 + z));
      }
    }
  }
}
