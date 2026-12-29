// Granaten, Plasmabolzen und Raketen: was die Sonderwaffen verschießen, vom Lauf bis zum Einschlag.
//
// Von außen: arms.ts feuert sie ab (fire), Game.draw() ruft lights und draw an ihrer Stelle. Gesprengt wird
// mit explode() in Game.
import type { Enemy, Missile, V3 } from '../entities';
import type { Game } from '../game';
import type { LightSet, Renderer, RGB } from '../../gfx/renderer';
import { rand } from '../../core/util';
import { EYE, FLAME, SPARK, WHITE } from '../common';
import { WEAPONS } from '../data/arms';
import { TANK_Y1 } from '../mechanics/lab';
import { ARM_MUZZLE } from './gun';

/** Welche Art unterwegs ist (Missile.kind) */
export const M_NADE = 0,
  M_PLASMA = 1,
  M_ROCKET = 2;
// Granaten: fliegen im Bogen, springen auf und gehen nach kurzer Zeit oder am ersten Monster hoch
const NADE_SPEED = 13.5,
  NADE_UP = 3.4,
  NADE_GRAV = 15,
  NADE_FUSE = 1.25,
  NADE_R = 2.7,
  NADE_DMG = 7,
  NADE_PUSH = 7;
// Plasma: schnelle Bolzen, die Schilde brechen
const PL_SPEED = 28,
  PL_DMG = 2.4,
  PL_LIFE = 1.3;
/** ... und ihr Licht */
const TEAL: RGB = [0.2 / 0.9, 1, 0.8];
// Rakete: beschleunigt, großer Krater, Volltreffer zählt extra
const RK_SPEED0 = 10,
  RK_SPEED = 27,
  RK_ACC = 42,
  RK_LIFE = 3,
  RK_R = 3.5,
  RK_DMG = 14,
  RK_HIT = 8,
  RK_PUSH = 10;

export class Missiles {
  list: Missile[] = [];

  constructor(private readonly g: Game) {}

  /** Granate, Plasmabolzen oder Rakete: fliegt aus der Mündung der Waffe los. */
  fire(kind: number): void {
    const g = this.g;
    const arm = kind === M_NADE ? 'launcher' : kind === M_PLASMA ? 'plasma' : 'rocket';
    const mz = ARM_MUZZLE[arm];
    const spread = kind === M_PLASMA ? (Math.random() - 0.5) * 0.035 : 0;
    this.launch(kind, g.yaw + spread, mz);
    g.gun.muzzle = kind === M_PLASMA ? 0.7 : 1;
    g.gun.muzzleLat = mz[0];
    g.gun.flashIdx = (g.gun.flashIdx + 1 + Math.floor(Math.random() * 2)) % 3;
    if (kind === M_NADE) {
      g.shake = Math.min(1.6, g.shake + 0.3);
      g.feel.fire(2.8);
      g.flare.fire('launcher', mz[0]);
      g.sfx.grenade();
    } else if (kind === M_PLASMA) {
      g.shake = Math.min(1.2, g.shake + 0.06);
      g.feel.fire(0.5);
      g.flare.fire('plasma', mz[0]);
      g.sfx.plasma();
    } else {
      g.shake = Math.min(1.8, g.shake + 0.5);
      g.feel.fire(5);
      g.flare.fire('rocket', mz[0]);
      g.sfx.rocket();
      // Rückstrahl
      g.parts.burst(g.x - Math.cos(g.yaw) * 0.5, g.eyeY + EYE + mz[1], g.z - Math.sin(g.yaw) * 0.5, 8, [0.3, 0.28, 0.32], 2, 0.7, 0.09, 1.2, 0);
    }
  }

  /** Ein Plasmabolzen aus einer anderen Waffe (dem Relikt): in Richtung a, mit seinem eigenen Schaden und seiner Farbe */
  bolt(a: number, mz: V3, dmg: number, col: RGB): void {
    this.launch(M_PLASMA, a, mz, { dmg, col });
  }

  private launch(kind: number, a: number, mz: V3, spec?: Pick<Missile, 'dmg' | 'col'>): void {
    const g = this.g;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    let x = g.x + fx * mz[2] - fz * mz[0],
      z = g.z + fz * mz[2] + fx * mz[0];
    const y = g.eyeY + EYE + mz[1];
    // wer mit der Nase an der Mauer steht, feuert von dort, wo er steht
    if (this.solidAt(x, z, y)) {
      x = g.x;
      z = g.z;
    }
    const aim = kind === M_NADE ? null : this.aimAt(dx, dz);
    const sp = kind === M_NADE ? NADE_SPEED : kind === M_PLASMA ? PL_SPEED : RK_SPEED0;
    this.list.push({
      kind,
      x,
      y,
      z,
      vx: dx * sp + (kind === M_NADE ? g.pvx * 0.5 : 0),
      vy: kind === M_NADE ? NADE_UP : 0,
      vz: dz * sp + (kind === M_NADE ? g.pvz * 0.5 : 0),
      t: 0,
      life: kind === M_NADE ? NADE_FUSE : kind === M_PLASMA ? PL_LIFE : RK_LIFE,
      y0: y,
      ty: aim ? aim.y : y,
      td: aim ? Math.max(0.5, aim.t) : 1,
      s: 0,
      hit: null,
      seed: Math.random() * 6.283,
      ...spec,
    });
  }

  /** Einmal je Bild. */
  update(dt: number): void {
    if (!this.list.length) return;
    const g = this.g;
    const A = g.arena;
    for (const m of this.list) {
      let left = dt;
      while (left > 0 && m.t < m.life) {
        let sp = Math.hypot(m.vx, m.vz);
        const h = Math.min(left, 0.2 / Math.max(5, sp));
        left -= h;
        m.t += h;
        if (m.kind === M_NADE) {
          m.vy -= NADE_GRAV * h;
          const nx = m.x + m.vx * h,
            nz = m.z + m.vz * h;
          let hit = false;
          if (this.solidAt(nx, m.z, m.y)) {
            m.vx = -m.vx * 0.5;
            hit = true;
          } else m.x = nx;
          if (this.solidAt(m.x, nz, m.y)) {
            m.vz = -m.vz * 0.5;
            hit = true;
          } else m.z = nz;
          m.y += m.vy * h;
          const gy = Math.max(A.groundAt(m.x, m.z), g.flood.level) + 0.1;
          if (m.y < gy) {
            m.y = gy;
            if (m.vy < -2) hit = true;
            m.vy = m.vy < -2 ? -m.vy * 0.42 : 0;
            m.vx *= 0.75;
            m.vz *= 0.75;
          }
          if (hit) {
            g.parts.burst(m.x, m.y, m.z, 3, SPARK, 2.4, 0.25, 0.035, 1.5);
            g.sfx.tink(1 / (1 + Math.hypot(g.x - m.x, g.z - m.z) * 0.12));
          }
        } else {
          if (m.kind === M_ROCKET && sp < RK_SPEED) {
            const k = Math.min(RK_SPEED, sp + RK_ACC * h) / sp;
            m.vx *= k;
            m.vz *= k;
            sp *= k;
          }
          m.s += sp * h;
          m.y = m.y0 + (m.ty - m.y0) * Math.min(1, m.s / m.td);
          const nx = m.x + m.vx * h,
            nz = m.z + m.vz * h;
          if (this.solidAt(nx, nz, m.y)) {
            m.life = m.t;
            break;
          }
          m.x = nx;
          m.z = nz;
        }
        for (const e of g.enemies) {
          if (!g.solidFoe(e)) continue;
          const ex = e.x - m.x,
            ez = e.z - m.z;
          const rr = e.def.hitR + 0.22;
          if (ex * ex + ez * ez > rr * rr) continue;
          if (Math.abs(e.y + e.def.fly + e.def.h * 0.5 - m.y) > e.def.h * 0.5 + 0.55) continue;
          m.hit = e;
          m.life = m.t;
          break;
        }
        // ein Versuchstank im Weg: was nicht über ihn hinwegfliegt, schlägt ins Glas
        if (m.t < m.life && g.lab.tanks.length && m.y < TANK_Y1) {
          const tk = g.lab.tankAt(m.x, m.z, 0.12);
          if (tk) {
            m.life = m.t;
            // der Plasmabolzen sprengt nichts: er ritzt nur das Glas
            if (m.kind === M_PLASMA) g.lab.hitTank(tk, m.dmg ?? PL_DMG * g.arms.dmg);
          }
        }
      }
      if (m.t >= m.life) this.ends(m);
      else if (m.kind === M_ROCKET) {
        // Rauchfahne und Funken aus dem Triebwerk
        if (Math.random() < dt * 60) g.parts.spawn(m.x, m.y, m.z, rand(-0.4, 0.4), rand(0.1, 0.7), rand(-0.4, 0.4), rand(0.5, 0.9), 0.09, [0.2, 0.18, 0.22], -0.6, 0);
        if (Math.random() < dt * 50) g.parts.spawn(m.x, m.y, m.z, -m.vx * 0.15 + rand(-1, 1), rand(-0.5, 1), -m.vz * 0.15 + rand(-1, 1), rand(0.12, 0.25), 0.04, FLAME[1], 4, 1);
      } else if (m.kind === M_PLASMA && Math.random() < dt * 22) {
        g.parts.spawn(m.x, m.y, m.z, rand(-0.5, 0.5), rand(-0.3, 0.6), rand(-0.5, 0.5), rand(0.12, 0.22), 0.035, m.col ?? WEAPONS.plasma.col, 0, 1);
      }
    }
    this.list = this.list.filter((m) => m.t < m.life);
  }

  /** Einschlag oder Ende der Zündschnur. */
  private ends(m: Missile): void {
    const g = this.g;
    const k = g.arms.dmg;
    if (m.kind === M_NADE) {
      g.explode(m.x, m.y + 0.25, m.z, NADE_R, NADE_DMG * k, NADE_PUSH, WEAPONS.launcher.col, 1);
    } else if (m.kind === M_ROCKET) {
      // Volltreffer: erst die Rakete selbst, dann der Krater
      if (m.hit) g.damage(m.hit, RK_HIT * k, 0, 0, m.x, m.y, m.z, true, true);
      g.explode(m.x, m.y, m.z, RK_R, RK_DMG * k, RK_PUSH, WEAPONS.rocket.col, 2);
    } else {
      const col = m.col ?? WEAPONS.plasma.col;
      const l = Math.hypot(m.vx, m.vz) || 1;
      if (m.hit) g.damage(m.hit, m.dmg ?? PL_DMG * k, (m.vx / l) * 0.3, (m.vz / l) * 0.3, m.x, m.y, m.z, true, true);
      g.parts.burst(m.x, m.y, m.z, 6, col, 3.2, 0.3, 0.045, 1.2);
      g.flashes.push({ x: m.x, y: m.y, z: m.z, radius: 2.6, col, t: 0, life: 0.12, ball: 0.22 });
      g.sfx.plasmaHit(1 / (1 + Math.hypot(g.x - m.x, g.z - m.z) * 0.1));
    }
  }

  /** Wohin zielt das Fadenkreuz? Höhe und Abstand des vordersten Monsters – oder null, wenn dort keins steht. */
  private aimAt(dx: number, dz: number): { y: number; t: number } | null {
    const g = this.g;
    const A = g.arena;
    const maxT = A.ray(g.x, g.z, dx, dz, 40, A.shot);
    let best: Enemy | null = null,
      bt = maxT;
    for (const e of g.enemies) {
      const t = g.rayHit(e, dx, dz, bt);
      if (t >= 0) {
        best = e;
        bt = t;
      }
    }
    return best ? { y: best.y + best.def.fly + best.def.h * 0.5, t: bt } : null;
  }

  /** Steckt an dieser Stelle auf Höhe y eine Mauer oder das Gelände? */
  private solidAt(x: number, z: number, y: number): boolean {
    const g = this.g;
    const A = g.arena;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= A.w || cz >= A.h || A.shot[cz * A.w + cx] === 1) return true;
    return A.hasHeights && A.groundAt(x, z) > y + 0.05;
  }

  /** Raketen leuchten alle, von den Plasmabolzen nur jeder dritte. */
  lights(L: LightSet): void {
    let bolts = 0;
    for (const m of this.list) {
      if (m.kind === M_ROCKET) L.add(m.x, m.y, m.z, 4.2, 1.2, 0.6, 0.2);
      else if (m.kind === M_PLASMA && bolts++ % 3 === 0) {
        const [r, g, b] = m.col ?? TEAL;
        L.add(m.x, m.y, m.z, 3, r * 0.9, g * 0.9, b * 0.9);
      }
    }
  }

  /** Granate mit blinkendem Zünder, Plasmabolzen, Rakete mit ihrem Feuerschweif. */
  draw(r: Renderer, rx: number, rz: number): void {
    const A = this.g.arena;
    for (const m of this.list) {
      const f = Math.floor(m.t * 16 + m.seed) & 1;
      if (m.kind === M_NADE) {
        r.world.billboard(r.rects['nade' + f], rx, rz, m.x, m.y - 0.12, m.z, 0.24, 0.24, WHITE);
        if (f) r.add.disc(rx, rz, m.x, m.y, m.z, 0.2, 1, 0.25, 0.15, 0.5);
        r.shadows.floorDisc(m.x, A.groundAt(m.x, m.z) + 0.01, m.z, 0.14, 0, 0, 0, 0.4);
      } else if (m.kind === M_PLASMA) {
        const c = m.col ?? WEAPONS.plasma.col;
        r.world.billboard(r.rects[(m.col ? 'boltp' : 'bolt') + f], rx, rz, m.x, m.y - 0.16, m.z, 0.32, 0.32, WHITE);
        r.add.disc(rx, rz, m.x, m.y, m.z, 0.42, c[0], c[1], c[2], 0.3);
      } else {
        r.world.billboard(r.rects['rkt' + f], rx, rz, m.x, m.y - 0.2, m.z, 0.4, 0.4, WHITE);
        r.add.disc(rx, rz, m.x, m.y, m.z, 0.5 + 0.12 * f, 1, 0.55, 0.15, 0.4);
        r.shadows.floorDisc(m.x, A.groundAt(m.x, m.z) + 0.01, m.z, 0.2, 0, 0, 0, 0.4);
      }
    }
  }
}
