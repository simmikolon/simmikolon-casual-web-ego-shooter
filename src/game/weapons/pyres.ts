// Das Drachenfeuer: Ist das Relikt mit dem Brand erwacht (Stufe IV, relic.ts), brennt der Boden weiter, über den seine Flamme ging. Was durch
// die Glut läuft, fängt Feuer; dem Spieler tut sie nichts. So legt er sich eine Wand aus Feuer zwischen sich und die Meute.
import type { LightSet, Renderer, RGB } from '../../gfx/renderer';
import { rand } from '../../core/util';
import * as klang from '../../klang/relikt';
import { BURN_TIME, FLAME, WHITE } from '../common';
import type { Game } from '../game';

interface Pyre {
  x: number;
  y: number;
  z: number;
  /** so lange (s) brennt es noch, und so lange schon */
  left: number;
  t: number;
  seed: number;
  dmg: number;
}
/** So lange (s) brennt ein Fleck, so groß ist er (m), alle so viele Sekunden brennt er zu, und mehr als so viele gibt es nie (der älteste erlischt) */
const LIFE = 3.2,
  RADIUS = 0.85,
  BEAT = 0.4,
  MOST = 12;
const GLOW: RGB = [1, 0.5, 0.12];

export class Pyres {
  private list: Pyre[] = [];
  private beat = BEAT;

  constructor(private readonly g: Game) {}

  /** Dort brennt es jetzt. Brennt es da schon, brennt es wieder so lange wie am Anfang */
  light(x: number, z: number, dmg: number): void {
    const { g } = this;
    const A = g.arena;
    if (A.inWater(x, z) || A.inLava(x, z) || !A.los(g.x, g.z, x, z, A.shot)) return;
    const old = this.list.find((p) => Math.hypot(p.x - x, p.z - z) < RADIUS * 1.15);
    if (old) {
      old.left = LIFE;
      old.dmg = dmg;
      return;
    }
    if (this.list.length >= MOST) this.list.shift();
    this.list.push({ x, y: A.groundAt(x, z), z, left: LIFE, t: 0, seed: Math.random() * 6.283, dmg });
  }

  /** Jedes Bild, auch wenn der Spieler fällt */
  update(dt: number): void {
    if (!this.list.length) return;
    const { g } = this;
    for (const p of this.list) {
      p.left -= dt;
      p.t += dt;
      if (Math.random() < dt * 9) g.parts.spawn(p.x + rand(-0.6, 0.6), p.y + 0.2, p.z + rand(-0.6, 0.6), rand(-0.2, 0.2), rand(0.9, 2.1), rand(-0.2, 0.2), rand(0.4, 0.8), 0.028, FLAME[Math.floor(Math.random() * 3)], -1, 1, true);
    }
    this.list = this.list.filter((p) => p.left > 0);
    this.beat -= dt;
    if (this.beat > 0) return;
    this.beat += BEAT;
    // (wer in zweien steht, verbrennt sich nur an einem)
    for (const e of g.enemies) {
      if (!g.solidFoe(e)) continue;
      const p = this.list.find((o) => Math.hypot(e.x - o.x, e.z - o.z) < RADIUS + e.def.radius && Math.abs(e.y + Math.min(e.def.fly, 0.9) - o.y) < 1.1);
      if (!p) continue;
      e.burn = Math.max(e.burn, BURN_TIME * 0.6);
      g.damage(e, p.dmg, 0, 0, e.x, e.y + e.def.fly + e.def.h * 0.3, e.z, true);
      e.flash = Math.min(e.flash, 0.35);
    }
    g.sfx.play(klang.embers, this.list.length / MOST);
  }

  lights(L: LightSet): void {
    for (let i = 0; i < this.list.length; i += 3) {
      const p = this.list[i],
        k = Math.min(1, p.left) * 0.6;
      L.add(p.x, p.y + 0.5, p.z, 4, GLOW[0] * k, GLOW[1] * k, GLOW[2] * k);
    }
  }

  draw(r: Renderer, time: number, rx: number, rz: number): void {
    this.list.forEach((p, i) => {
      // (sie schlagen hoch und sinken am Ende zusammen)
      const k = Math.min(1, p.t * 6, p.left / 0.9);
      r.decals.floorQuad(r.prop('brand' + (i % 3), 1.6 * Math.hypot(p.x - this.g.x, p.z - this.g.z), RADIUS * 2.3)!, p.x, p.y + 0.012, p.z, RADIUS * 2.3, p.seed, WHITE, [0.09, 0.05, 0.04], 0.6 * Math.min(1, p.left), 0);
      r.add.floorDisc(p.x, p.y + 0.02, p.z, RADIUS * 1.1, GLOW[0], GLOW[1] * 0.8, GLOW[2], 0.26 * k);
      for (let j = 0; j < 3; j++) {
        const w = p.seed + j * 2.1,
          d = 0.42 * RADIUS;
        const s = (0.62 + 0.16 * Math.sin(p.seed * 7 + j * 3)) * (0.4 + 0.6 * k);
        const rect = r.rects['hbrand' + (Math.floor(time * 10 + p.seed + j * 1.3) % 3)];
        r.world.billboard(rect, rx, rz, p.x + Math.cos(w) * d, p.y - 0.02, p.z + Math.sin(w) * d, s * 1.2, s * k, WHITE, WHITE, 1, 0, 1, j === 1);
      }
    });
  }
}
