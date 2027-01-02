// Überwachungskameras: Sie schwenken, und wohin sie sehen, liegt ein heller Fleck auf dem Boden. Wer zu lange darin steht, löst Alarm aus (alarm.ts).
// Ein Schuss, und sie ist hin; am Pult des Wachraums (pult.ts) gehen alle aus.
import { clamp } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { knistert, tickt } from '../../klang/turm';
import { SPARK } from '../common';
import type { Game } from '../game';
import type { Ueberwacht } from './plan';

const FLECK = 1.25;
/** So lange (s) braucht sie, um einen zu erkennen; so weit schwenkt sie nach jeder Seite, so lange dauert es hin und her */
const ERKENNT = 0.85,
  SCHWENKT = 0.85,
  RUNDE = 6.5;
const BERNSTEIN: RGB = [1, 0.72, 0.26],
  VIOLETT: RGB = [0.95, 0.4, 1];
const tmpL: [number, number, number] = [1, 1, 1];

interface Auge extends Ueberwacht {
  tot: boolean;
  aus: boolean;
  /** 0..1: erkannt */
  k: number;
  /** wohin sie gerade sieht */
  fx: number;
  fz: number;
  tick: number;
  phase: number;
}

export class Kameras {
  readonly list: Auge[];
  tote = 0;
  private t = 0;

  constructor(
    private readonly g: Game,
    def: readonly Ueberwacht[],
    private readonly alarm: () => void,
  ) {
    this.list = def.map((k, i) => ({ ...k, tot: false, aus: false, k: 0, fx: k.x, fz: k.z, tick: 0, phase: i * 1.7 }));
  }

  schuss(ax: number, az: number, bx: number, bz: number): void {
    const dx = bx - ax,
      dz = bz - az,
      l2 = dx * dx + dz * dz || 1;
    for (const c of this.list) {
      if (c.tot) continue;
      const u = clamp(((c.x - ax) * dx + (c.z - az) * dz) / l2, 0, 1);
      if (Math.hypot(ax + dx * u - c.x, az + dz * u - c.z) < 0.45) this.stirbt(c);
    }
  }
  druckwelle(x: number, z: number, R: number): void {
    for (const c of this.list) if (!c.tot && Math.hypot(c.x - x, c.z - z) < R) this.stirbt(c);
  }
  private stirbt(c: Auge): void {
    const { g } = this;
    // (jede weniger, und das Haus weiß weniger)
    if (!c.aus) g.turm!.alarm.sinkt();
    c.tot = true;
    this.tote++;
    g.sfx.play(knistert, g.volAt(c.x, c.z));
    g.parts.burst(c.x, c.y - 0.3, c.z, 28, SPARK, 4, 0.6, 0.032, 7, 1, true);
  }
  /** Am Pult gehen alle aus, mit den Anlagen nur die in ihrem Saal (`nurHier`). War bis eben noch eine an? */
  schaltetAus(nurHier = false): boolean {
    let sah = false;
    for (const c of this.list) {
      if (nurHier && !this.g.stations!.hier(c.x, c.z)) continue;
      sah ||= !c.tot && !c.aus;
      c.aus = true;
      c.k = 0;
    }
    return sah;
  }

  update(dt: number): void {
    const { g } = this;
    if (!this.list.length) return;
    this.t += dt;
    for (const c of this.list) {
      if (c.tot || c.aus) continue;
      // (hat sie einen im Bild, bleibt sie an ihm)
      if (c.k <= 0) c.phase += dt;
      const a = c.yaw + SCHWENKT * Math.sin((c.phase / RUNDE) * 6.2832);
      let w = c.weit;
      while (w > 1 && !g.arena.los(c.x, c.z, c.x + Math.cos(a) * w, c.z + Math.sin(a) * w, g.arena.shot)) w -= 0.25;
      c.fx = c.x + Math.cos(a) * w;
      c.fz = c.z + Math.sin(a) * w;
      const drin = !g.dead && !g.turm!.alarm.taub && g.dash.t <= 0 && Math.hypot(g.x - c.fx, g.z - c.fz) < FLECK;
      c.k = clamp(c.k + (drin ? dt / ERKENNT : -dt * 1.2), 0, 1);
      if (drin) {
        c.tick -= dt;
        if (c.tick <= 0) {
          c.tick = 0.2 - 0.12 * c.k;
          g.sfx.play(tickt, c.k);
        }
      }
      if (c.k >= 1) {
        c.k = 0;
        c.phase += 1;
        this.alarm();
      }
    }
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    const rx = -Math.sin(cam.yaw),
      rz = Math.cos(cam.yaw);
    for (const c of this.list) {
      const d = Math.hypot(c.x - cam.x, c.z - cam.z);
      if (d > 28) continue;
      const rect = r.prop(c.tot ? 'tu_kamera_aus' : 'tu_kamera', d, 0.62);
      if (!rect) continue;
      r.lights.sample(c.x, c.y - 0.4, c.z, tmpL, 0.34);
      const h = (0.62 * rect.h) / rect.w;
      r.world.billboard(rect, rx, rz, c.x, c.y - h, c.z, 0.62, h, tmpL);
      if (c.tot || c.aus) continue;
      const f = c.k > 0 ? (Math.floor(time * 12) & 1 ? VIOLETT : BERNSTEIN) : BERNSTEIN,
        k = c.k > 0 ? 1 : 0.62;
      const y = c.y - 0.36;
      r.add.disc(rx, rz, c.x - Math.cos(cam.yaw) * 0.1, y, c.z - Math.sin(cam.yaw) * 0.1, 0.16, f[0], f[1], f[2], 0.9);
      r.add.floorDisc(c.fx, 0.026, c.fz, FLECK, f[0], f[1], f[2], 0.34 * k);
      r.add.floorDisc(c.fx, 0.03, c.fz, FLECK * 0.94, f[0], f[1], f[2], 0.16 * k);
      r.add.beam(c.x, y, c.z, c.fx, 0.03, c.fz, cam.x, cam.y, cam.z, 0.05, f[0], f[1], f[2], 0.14 * k, FLECK * 0.9);
      r.lights.add(c.fx, 0.9, c.fz, 3.6, f[0] * 0.7 * k, f[1] * 0.7 * k, f[2] * 0.7 * k);
    }
  }
}
