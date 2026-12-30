// Der Kugelblitz: Ist das Relikt mit dem Blitz erwacht (Stufe IV, relic.ts), steht er zwischen den Stangen des Geweihs und fliegt mit einem
// der nächsten Schüsse los. Er steigt über die Köpfe, wird dort langsamer, wo jemand steht, und zuckt nach ihnen; an einer Mauer oder am Ende
// seiner Zeit zerplatzt er. Danach wächst im Geweih ein neuer nach (charge).
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { rand } from '../../core/util';
import { GEIST } from '../../art/deko/geister';
import { EYE, WHITE } from '../common';
import { drawBolt, type Node } from '../draw/effects';
import type { Enemy, V3 } from '../entities';
import type { Game } from '../game';

interface Orb {
  x: number;
  y: number;
  z: number;
  /** Richtung und Tempo */
  dx: number;
  dz: number;
  v: number;
  t: number;
  /** Zeit bis zum nächsten Zucken (s) */
  next: number;
  dmg: number;
  col: RGB;
}
/** So lange (s) wächst ein neuer nach; so schnell fliegt er, so schnell noch, wo jemand steht, und so lange lebt er */
const REGROW = 2,
  SPEED = 7.5,
  SLOW = 1.8,
  LIFE = 1.9;
/** So hoch über dem Auge schwebt er (sonst sähe man ihn hinter den Vordersten nicht), und so hoch mindestens über dem Boden */
const ABOVE = 0.36,
  OVER = 1.05;
/** Alle paar Augenblicke (s) zuckt er nach den nächsten so vielen in diesem Umkreis */
const BEAT = 0.24,
  REACH = 3.4,
  TARGETS = 2;

export class Orbs {
  private list: Orb[] = [];
  /** 0..1: so weit ist der nächste nachgewachsen */
  charge = 1;

  constructor(private readonly g: Game) {}

  /** Los, in Richtung a. `dmg` macht er mit jedem Zucken */
  launch(a: number, [mx, my, mz]: V3, dmg: number, col: RGB): void {
    const { g } = this;
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    this.charge = 0;
    this.list.push({ x: g.x + fx * mz - fz * mx, y: g.eyeY + EYE + my + 0.05, z: g.z + fz * mz + fx * mx, dx: Math.cos(a), dz: Math.sin(a), v: SPEED, t: 0, next: 0.1, dmg, col });
  }

  /** Jedes Bild, auch wenn der Spieler fällt */
  update(dt: number): void {
    const { g } = this;
    this.charge = Math.min(1, this.charge + dt / REGROW);
    if (!this.list.length) return;
    const A = g.arena;
    this.list = this.list.filter((o) => {
      o.t += dt;
      const step = o.v * dt;
      if (o.t > LIFE || A.ray(o.x, o.z, o.dx, o.dz, step + 0.3, A.shot) < step + 0.2) {
        this.pop(o);
        return false;
      }
      o.x += o.dx * step;
      o.z += o.dz * step;
      const ease = 1 - Math.exp(-dt * 6);
      o.y += (Math.max(g.eyeY + EYE + ABOVE, A.groundAt(o.x, o.z) + OVER) - o.y) * ease;
      o.v += ((this.near(o, 1.8).length ? SLOW : SPEED) - o.v) * ease;
      o.next -= dt;
      if (o.next <= 0) {
        o.next += BEAT;
        this.zap(o);
      }
      return true;
    });
  }

  /** Wer in diesem Umkreis steht, die nächsten zuerst */
  private near(o: Orb, reach: number): { e: Enemy; d: number }[] {
    const { g } = this;
    return g.enemies
      .filter((e) => g.solidFoe(e))
      .map((e) => ({ e, d: Math.hypot(e.x - o.x, e.z - o.z) }))
      .filter(({ e, d }) => d < reach + e.def.radius && g.arena.los(o.x, o.z, e.x, e.z, g.arena.shot))
      .sort((p, q) => p.d - q.d);
  }

  private zap(o: Orb): void {
    const { g } = this;
    const near = this.near(o, REACH).slice(0, TARGETS);
    for (const { e, d } of near) {
      const y = e.y + e.def.fly + e.def.h * 0.55,
        l = d || 1;
      g.damage(e, o.dmg, ((e.x - o.x) / l) * 0.3, ((e.z - o.z) / l) * 0.3, e.x, y, e.z, true);
      e.flash = Math.min(e.flash, 0.55);
      g.arcs.push({ pts: [o.x, o.y, o.z, e.x, y, e.z], t: 0, life: 0.14, col: o.col });
    }
    if (near.length) g.sfx.zap();
  }

  private pop(o: Orb): void {
    const { g } = this;
    this.zap(o);
    g.flashes.push({ x: o.x, y: o.y, z: o.z, radius: 6, col: o.col, t: 0, life: 0.22, ball: 0.6 });
    g.parts.burst(o.x, o.y, o.z, 14, o.col, 4, 0.4, 0.026, 1, 1, true);
    g.fumes.spark(o.x, o.y, o.z, o.col, 1.3, 0.28);
  }

  lights(L: LightSet): void {
    for (const o of this.list) L.add(o.x, o.y, o.z, 5, o.col[0], o.col[1], o.col[2]);
  }

  draw(r: Renderer, cam: Camera, rx: number, rz: number): void {
    for (const o of this.list) {
      // (klein kommt er aus dem Geweih; erst ein Stück weiter ist er ganz da – sonst blendet er)
      const k = Math.min(1, 0.25 + o.t / 0.5),
        puls = 1 + 0.05 * Math.sin(o.t * 40);
      // der Schädel eines Hirschs in einer Hülle aus Entladungen (art/deko/geister.ts)
      const w = 0.86 * k * puls,
        d = Math.hypot(o.x - cam.x, o.z - cam.z);
      r.world.billboard(r.prop('g_blitz' + (Math.floor(o.t * 15) % GEIST), d, w)!, rx, rz, o.x, o.y - w / 2, o.z, w, w, WHITE);
      r.add.disc(rx, rz, o.x, o.y, o.z, 0.5 * k, ...o.col, 0.1);
      // (Funken, die um ihn herum zucken)
      for (let i = 0; i < 3; i++) {
        const a = rand(0, 6.283),
          h = rand(0.18, 0.36) * k;
        const at = (l: number, size: number): Node => [o.x + rx * Math.cos(a) * l, o.y + Math.sin(a) * l, o.z + rz * Math.cos(a) * l, size * k];
        drawBolt(r, cam, [at(0.34 * k, 0.8), at(0.34 * k + h, 0.3)], o.col, 0.8, a * 9, 0.07, 0.5);
      }
    }
  }
}
