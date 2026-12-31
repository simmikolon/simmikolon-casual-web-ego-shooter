// Was die Plasmakanone verschießt: schwere Kugeln, langsam genug, dass man ihnen nachsieht. Jede trägt eine Ladung und gibt jedem, den sie
// trifft, so viel davon, wie er zum Sterben braucht – was stirbt, hält sie nicht auf. Erst an dem, der stehen bleibt, oder an der Mauer
// zerplatzt sie, und der Rest fährt in alles, was dicht daneben steht. Schilde bricht sie.
//
// Von außen: das Arsenal feuert sie ab (fire) und rückt sie weiter (update), Rules ruft lights und draw. Zielhöhe und Mauern fragt sie bei den
// Bolzen des Relikts ab (bolts.ts), die im selben Raum fliegen.
import { FLUG_BILDER, ladung } from '../../art/deko/geschosse';
import { rand } from '../../core/util';
import type { LightSet, Renderer, RGB } from '../../gfx/renderer';
import * as klang from '../../klang/arsenal';
import { away, EYE, WHITE } from '../common';
import type { Enemy, V3 } from '../entities';
import type { Game } from '../game';

/** Schritt je Sekunde; so lange (s) hält sie höchstens zusammen; so dick ist sie */
const SPEED = 20,
  LIFE = 1.8,
  DICK = 0.34;
/** Zerplatzt sie: so weit reicht es, so viel ihrer vollen Ladung trifft die Umstehenden */
const WEITE = 1.9,
  SPRITZER = 0.3;
/** Mit weniger als so viel fliegt sie nicht weiter */
const REST = 0.8;

interface Kugel {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  t: number;
  /** sie zieht auf die Höhe dessen, worauf gezielt wurde: von y0 auf ty über die Strecke td; s = zurückgelegt */
  y0: number;
  ty: number;
  td: number;
  s: number;
  /** was sie beim Abschuss trug, und was sie noch trägt */
  voll: number;
  kraft: number;
  col: RGB;
  seed: number;
  aus: boolean;
}

export class Plasma {
  list: Kugel[] = [];

  constructor(private readonly g: Game) {}

  /** Eine Kugel in Richtung a, aus der Mündung (im Kameraraum) */
  fire(a: number, mz: V3, dmg: number, col: RGB): void {
    const { g } = this;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    let x = g.x + dx * mz[2] - dz * mz[0],
      z = g.z + dz * mz[2] + dx * mz[0];
    const y = g.eyeY + EYE + mz[1];
    // wer mit der Nase an der Mauer steht, feuert von dort, wo er steht
    if (g.bolts.solidAt(x, z, y)) {
      x = g.x;
      z = g.z;
    }
    // (sie verlässt den Lauf rechts der Mitte und zieht genau dorthin, wo das Fadenkreuz steht)
    const aim = g.bolts.aimAt(dx, dz);
    const td = Math.max(1.5, aim ? aim.t : g.arena.ray(g.x, g.z, dx, dz, 24, g.arena.shot));
    const zx = g.x + dx * td - x,
      zz = g.z + dz * td - z;
    const n = Math.hypot(zx, zz) || 1;
    this.list.push({ x, y, z, vx: (zx / n) * SPEED, vz: (zz / n) * SPEED, t: 0, y0: y, ty: aim ? aim.y : y, td, s: 0, voll: dmg, kraft: dmg, col, seed: rand(0, 6.283), aus: false });
  }

  /** Einmal je Bild */
  update(dt: number): void {
    if (!this.list.length) return;
    const { g } = this;
    for (const m of this.list) {
      for (let left = dt; left > 0 && !m.aus; ) {
        const h = Math.min(left, 0.2 / SPEED);
        left -= h;
        m.t += h;
        m.s += SPEED * h;
        m.y = m.y0 + (m.ty - m.y0) * Math.min(1, m.s / m.td);
        const nx = m.x + m.vx * h,
          nz = m.z + m.vz * h;
        if (m.t >= LIFE || g.bolts.solidAt(nx, nz, m.y)) {
          this.platzt(m, null);
          break;
        }
        m.x = nx;
        m.z = nz;
        for (const e of g.enemies) {
          if (!g.solidFoe(e)) continue;
          const ex = e.x - m.x,
            ez = e.z - m.z,
            rr = e.def.hitR + DICK;
          if (ex * ex + ez * ez > rr * rr || Math.abs(e.y + e.def.fly + e.def.h * 0.5 - m.y) > e.def.h * 0.5 + 0.6) continue;
          if (this.trifft(m, e)) break;
        }
      }
      // sie verliert Funken
      if (!m.aus && Math.random() < dt * 48) g.parts.spawn(m.x + rand(-0.12, 0.12), m.y + rand(-0.12, 0.12), m.z + rand(-0.12, 0.12), rand(-0.5, 0.5), rand(-0.4, 0.7), rand(-0.5, 0.5), rand(0.2, 0.42), 0.03, Math.random() < 0.3 ? WHITE : m.col, 0, 1, true);
    }
    this.list = this.list.filter((m) => !m.aus);
  }

  /** Sie fährt in ihn hinein. true: Hier ist für sie Schluss */
  private trifft(m: Kugel, e: Enemy): boolean {
    const { g } = this;
    const hp = e.hp,
      schild = e.ward > 0;
    g.damage(e, m.kraft, (m.vx / SPEED) * 0.4, (m.vz / SPEED) * 0.4, m.x, m.y, m.z, true, true);
    m.kraft -= hp;
    // (wer noch steht, wer einen Schild trug, und ein Fürst: daran zerplatzt sie)
    if (e.hp > 0 || schild || m.kraft < REST) {
      this.platzt(m, e);
      return true;
    }
    // hindurchgebrannt
    g.parts.burst(m.x, m.y, m.z, 7, m.col, 3.4, 0.35, 0.03, 1.4, 1, true);
    g.fumes.spark(m.x, m.y, m.z, m.col, 0.9);
    g.sfx.plasmaHit(this.vol(m));
    return false;
  }

  private vol(m: Kugel): number {
    return 1 / (1 + Math.hypot(this.g.x - m.x, this.g.z - m.z) * 0.1);
  }

  /** Sie zerplatzt. `an`: der, an dem sie es tut (er hat seinen Teil schon) */
  private platzt(m: Kugel, an: Enemy | null): void {
    const { g } = this;
    const { x, y, z, col } = m;
    const A = g.arena;
    m.aus = true;
    for (const e of g.enemies) {
      if (e === an || !g.solidFoe(e)) continue;
      const dx = e.x - x,
        dz = e.z - z,
        d = Math.hypot(dx, dz);
      const cy = e.y + e.def.fly + e.def.h * 0.5;
      if (d > WEITE + e.def.radius || Math.abs(cy - y) > 1.7 || !A.los(x, z, e.x, e.z, A.shot)) continue;
      const n = d || 1;
      g.damage(e, m.voll * SPRITZER, (dx / n) * 0.8, (dz / n) * 0.8, e.x, cy, e.z, true, true);
    }
    if (g.shots.list.length) g.gun.quell(x, z, WEITE);
    const dp = Math.hypot(g.x - x, g.z - z);
    g.parts.burst(x, y, z, 18, col, 5.5, 0.5, 0.032, 2.2, 1, true);
    g.parts.burst(x, y, z, 6, WHITE, 3, 0.35, 0.03, 1.5, 1, true);
    g.fumes.spark(x, y, z, col, 1.7, 0.26);
    // (dicht vor dem Auge würde der Ball blenden)
    g.flashes.push({ x, y, z, radius: 5.5, col, t: 0, life: 0.26, ball: Math.min(0.36, 0.08 + dp * 0.05), far: 1.5 });
    g.rings.push({ x, z, radius: WEITE, col: [col[0] * 0.5, col[1] * 0.5, col[2] * 0.5], t: 0, life: 0.3, glow: 0 });
    g.sootMark(x, z, 0.8, [0.05, 0.12, 0.16]);
    g.shake = Math.min(1.6, g.shake + 0.22 / (1 + dp * 0.3));
    g.feel.blast(x, z, 0.24);
    g.sfx.play(klang.zerplatzt, this.vol(m));
  }

  lights(L: LightSet): void {
    // (dicht vor dem Lauf übernimmt das Mündungslicht: beides zusammen würde den Boden vor den Füßen ausbleichen)
    for (const { x, y, z, col, s } of this.list) {
      const k = 1.3 * Math.min(1, s / 3);
      L.add(x, y, z, 5.5, col[0] * k, col[1] * k, col[2] * k);
    }
  }

  draw(r: Renderer, rx: number, rz: number): void {
    for (const m of this.list) {
      const f = Math.floor(m.t * 18 + m.seed) % FLUG_BILDER,
        name = 'plasma' + f,
        k = away(Math.hypot(m.x - this.g.x, m.z - this.g.z));
      // (was sie schon abgegeben hat, fehlt ihr – und aus dem Lauf kommt sie klein)
      const w = (0.42 + 0.2 * (m.kraft / m.voll)) * Math.min(1, 0.25 + m.t * 5);
      if (r.rects[name] || r.addSprite(name, ladung(f))) r.world.billboard(r.rects[name], rx, rz, m.x, m.y - w / 2, m.z, w, w, WHITE, WHITE, 1, 0, 0.12 + 0.6 * k);
      r.add.disc(rx, rz, m.x, m.y, m.z, w * 1.3, m.col[0], m.col[1], m.col[2], 0.07 + 0.26 * k);
      // ein Schweif, der schnell verlischt
      for (let i = 1; i < 4; i++) {
        const s = Math.min(m.s, i * 0.26);
        r.add.disc(rx, rz, m.x - (m.vx / SPEED) * s, m.y, m.z - (m.vz / SPEED) * s, w * (0.95 - i * 0.2), m.col[0], m.col[1], m.col[2], (0.15 - i * 0.04) * (0.3 + 0.7 * k));
      }
    }
  }
}
