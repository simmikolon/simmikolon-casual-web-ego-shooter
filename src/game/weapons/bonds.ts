// Stehende Blitze: Ist das Relikt mit dem Blitz erwacht (Stufe IV, relic.ts), verlischt ein Blitz nicht gleich, sondern bleibt an jedem
// hängen, den er trifft. Vom Geweih zum Ersten, von ihm zum Nächsten: Das Netz geht mit ihnen mit, und solange es steht, tut es weh. Fällt
// einer, springt sein Blitz auf den Nächsten über; steht da keiner, wartet er an der Stelle, bis jemand hineinläuft.
//
// An jedem hängt höchstens einer: Wer noch einmal schießt, macht ihn nicht stärker, sondern hält ihn. (Sonst hinge der Schaden daran, wie
// oft man abdrückt, und nach drei Schüssen sähe man vor lauter Blitzen nichts.)
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { angDiff } from '../../core/util';
import { EYE } from '../common';
import type { Enemy, V3 } from '../entities';
import type { Game } from '../game';
import * as klang from '../../klang/relikt';

/** Ein Ende: wer daran hängt (null: niemand, dann steht er an der Stelle), und wo er herkommt (null: aus der Waffe, an dieser Mündung) */
export interface Bond {
  e: Enemy | null;
  from: Bond | null;
  mz: V3;
  x: number;
  y: number;
  z: number;
  /** so lange (s) steht er noch; Zeit bis zum nächsten Biss */
  left: number;
  next: number;
  dmg: number;
}
/** So lange (s) steht einer, wenn man nicht nachlegt, so oft (s) beißt er, und mit so viel vom Schaden eines Schusses */
const HOLD = 2.4,
  BEAT = 0.3,
  BITE = 0.08;
/** Höchstens so viele auf einmal */
const MOST = 8;
/** So weit springt er, wenn einer fällt; so nah muss einer kommen, um an einem leeren hängenzubleiben */
const LEAP = 3.4,
  SNARE = 1.5;
/** Weiter weg, oder weiter aus dem Blick (Bogenmaß), reißt er von der Waffe ab */
const REACH = 16,
  ASIDE = 1.05;
/** So lange (s) verlischt er */
const FADE = 0.3;

export class Bonds {
  list: Bond[] = [];
  private hum = 0;

  constructor(private readonly g: Game) {}

  /** Er bleibt an diesem hängen – oder an der Stelle, wo er einschlug */
  tie(from: Bond | null, mz: V3, at: Enemy | V3, dmg: number): Bond {
    const e = Array.isArray(at) ? null : (at as Enemy);
    const [x, y, z] = e ? middle(e) : (at as V3);
    const old = this.list.find((b) => (e ? b.e === e : !b.e && !b.from && Math.hypot(b.x - x, b.z - z) < SNARE));
    if (old) {
      if (from !== old) old.from = from;
      old.mz = mz;
      old.left = HOLD;
      old.dmg = dmg;
      if (!e) [old.x, old.y, old.z] = [x, y, z];
      return old;
    }
    if (this.list.length >= MOST) this.list.splice(this.list.reduce((m, b, i, l) => (b.left < l[m].left ? i : m), 0), 1);
    const b: Bond = { e, from, mz, x, y, z, left: HOLD, next: BEAT, dmg };
    this.list.push(b);
    return b;
  }

  update(dt: number): void {
    if (!this.list.length) return;
    const { g } = this;
    for (const b of this.list) {
      b.left -= dt;
      if (b.e && !(g.solidFoe(b.e) && g.enemies.includes(b.e))) {
        b.e = this.nearest(b, LEAP);
        // (auch der Nächste soll etwas davon haben)
        if (b.e) b.left = Math.max(b.left, HOLD * 0.6);
      }
      if (b.e) {
        const [x, y, z] = middle(b.e);
        const k = 1 - Math.exp(-dt * 22);
        b.x += (x - b.x) * k;
        b.y += (y - b.y) * k;
        b.z += (z - b.z) * k;
      }
      if (!b.from && !this.holds(b)) b.left = Math.min(b.left, FADE * 0.5);
      b.next -= dt;
      if (b.next > 0) continue;
      b.next += BEAT;
      const { e } = b;
      if (e) {
        g.damage(e, b.dmg * BITE, 0, 0, b.x, b.y, b.z, true);
        e.flash = Math.min(e.flash, 0.3);
      } else b.e = this.nearest(b, SNARE);
    }
    this.list = this.list.filter((b) => b.left > 0);
    this.hum -= dt;
    if (this.hum <= 0 && this.list.length) {
      this.hum = 0.16;
      g.sfx.play(klang.crackle, this.list.length / MOST);
    }
  }

  /** Reicht er noch von der Waffe bis dorthin? */
  private holds(b: Bond): boolean {
    const { g } = this;
    const dx = b.x - g.x,
      dz = b.z - g.z;
    return Math.hypot(dx, dz) < REACH && Math.abs(angDiff(Math.atan2(dz, dx), g.yaw)) < ASIDE && g.arena.los(g.x, g.z, b.x, b.z, g.arena.shot);
  }

  private nearest(b: Bond, reach: number): Enemy | null {
    const { g } = this;
    let best: Enemy | null = null,
      bd = reach;
    for (const e of g.enemies) {
      if (!g.solidFoe(e) || this.list.some((o) => o.e === e)) continue;
      const d = Math.hypot(e.x - b.x, e.z - b.z) - e.def.radius;
      if (d >= bd || !g.arena.los(b.x, b.z, e.x, e.z, g.arena.shot)) continue;
      bd = d;
      best = e;
    }
    return best;
  }

  lights(L: LightSet, col: RGB): void {
    for (const b of this.list.slice(0, 4)) L.add(b.x, b.y, b.z, 2.6, col[0] * 0.35, col[1] * 0.35, col[2] * 0.35);
  }

  /**
   * Ruhiger als ein Blitz, der einschlägt: Er steht, und nur ein paarmal in der Sekunde springt er um. Er wird näher gezeichnet, als er
   * ist, jeder Punkt auf seinem Sehstrahl: So liegt er im Bild an derselben Stelle, aber kein Gegner verdeckt ihn.
   */
  draw(r: Renderer, cam: Camera, rx: number, rz: number, time: number, col: RGB): void {
    this.list.forEach((b, i) => {
      const fade = Math.min(1, b.left / FADE);
      const [ax, ay, az] = b.from ? [b.from.x, b.from.y, b.from.z] : atMuzzle(this.g, b.mz);
      const len = Math.hypot(b.x - ax, b.y - ay, b.z - az);
      const n = Math.max(6, Math.min(22, Math.ceil(len / 0.26))),
        amp = Math.min(0.24, 0.07 + len * 0.035);
      const beat = Math.floor(time * 12 + i * 0.37);
      let p = closer(cam, ax, ay, az);
      for (let k = 1; k <= n; k++) {
        // (große Bögen, darauf kleine Zacken; an beiden Enden sitzt er fest)
        const s = k / n,
          w = amp * Math.min(1, 4 * s * (1 - s) + 0.2) * (k < n ? 1 : 0),
          j = k / 4,
          m = Math.floor(j);
        const off = (d: number): number => (jig(beat, i, m, d) + (jig(beat, i, m + 1, d) - jig(beat, i, m, d)) * (j - m) + 0.8 * jig(beat, i, k, d + 3)) * w;
        const q = closer(cam, ax + (b.x - ax) * s + off(0), ay + (b.y - ay) * s + off(1), az + (b.z - az) * s + off(2));
        // (dicht vor dem Gesicht dünner und etwas matter, sonst wird das Bild weiß)
        const near = Math.min(1, (p.d + q.d) / 6.4),
          size = ((p.k + q.k) / 2) * near,
          a = fade * (0.6 + 0.4 * near);
        r.add.beam(p.x, p.y, p.z, q.x, q.y, q.z, cam.x, cam.y, cam.z, 0.03 * size, ...col, 0.7 * a);
        r.add.beam(p.x, p.y, p.z, q.x, q.y, q.z, cam.x, cam.y, cam.z, 0.011 * size, 1, 1, 1, 0.85 * a);
        p = q;
      }
      const near = Math.min(1, p.d / 5);
      r.add.disc(rx, rz, p.x, p.y, p.z, 0.22 * near * p.k, ...col, 0.5 * fade * near);
    });
  }
}

/** Derselbe Punkt im Bild, nur näher: `k` ist, um wie viel, `d`, wie weit er wirklich weg ist */
export function closer(cam: Camera, x: number, y: number, z: number): { x: number; y: number; z: number; k: number; d: number } {
  const dx = x - cam.x,
    dy = y - cam.y,
    dz = z - cam.z;
  const d = Math.hypot(dx, dy, dz) || 1,
    k = Math.min(1, (0.3 + d * 0.08) / d);
  return { x: cam.x + dx * k, y: cam.y + dy * k, z: cam.z + dz * k, k, d };
}

const middle = (e: Enemy): V3 => [e.x, e.y + e.def.fly + e.def.h * 0.55, e.z];

/** Wo ein Blitz aus dieser Mündung beginnt: ein Stück vor ihr, denn Blitze werden näher gezeichnet, als sie sind */
export function atMuzzle(g: Game, m: V3): V3 {
  const fx = Math.cos(g.yaw),
    fz = Math.sin(g.yaw),
    k = 2.4;
  return [g.x + (fx * m[2] - fz * m[0]) * k, g.eyeY + EYE + m[1] * k, g.z + (fz * m[2] + fx * m[0]) * k];
}

/** -1..1, immer gleich für dieselben Zahlen */
function jig(a: number, b: number, c: number, d: number): number {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719 + d * 9.131) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
}
