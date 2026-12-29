// Die Schlange: Ist das Relikt mit dem Plasma erwacht (Stufe IV, relic.ts), löst sich alle paar Augenblicke eine aus dem Lauf. Sie sucht
// sich ihre Beute selbst, windet sich von einem zum nächsten und beißt jeden einmal; dann ist sie satt. Schilde bricht sie wie das Plasma.
// Sie gleitet über den Köpfen dahin und stößt nur zum Biss hinab.
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { angDiff, clamp } from '../../core/util';
import * as klang from '../../klang/relikt';
import { EYE } from '../common';
import type { Enemy, V3 } from '../entities';
import type { Game } from '../game';
import { atMuzzle, closer } from './bonds';

interface Serpent {
  x: number;
  y: number;
  z: number;
  a: number;
  t: number;
  /** ihr Leib: wo der Kopf eben war, das Neueste zuerst */
  body: V3[];
  bitten: Set<Enemy>;
  /** Pause nach einem Biss (s): so lange schießt sie darüber hinaus */
  rest: number;
  dmg: number;
  col: RGB;
}
/** Alle so viele Sekunden eine; so schnell ist sie, so eng kann sie sich drehen (rad/s), so lange lebt sie, so oft beißt sie, so weit wittert sie */
const REGROW = 1.9,
  SPEED = 8.5,
  BEND = 8,
  LIFE = 2.8,
  BITES = 4,
  SMELL = 9;
/** Ihr Leib: so viele Glieder, jedes so lang */
const LINKS = 17,
  LINK = 0.13;

export class Serpents {
  private list: Serpent[] = [];
  /** 0..1: so weit ist die nächste */
  charge = 1;

  constructor(private readonly g: Game) {}

  /** Los, in Richtung a. `dmg` macht jeder Biss */
  launch(a: number, m: V3, dmg: number, col: RGB): void {
    const [x, y, z] = atMuzzle(this.g, m);
    this.charge = 0;
    this.list.push({ x, y, z, a, t: 0, body: [[x, y, z]], bitten: new Set(), rest: 0.1, dmg, col });
    this.g.sfx.play(klang.hiss);
  }

  /** Jedes Bild, auch wenn der Spieler fällt */
  update(dt: number): void {
    const { g } = this;
    this.charge = Math.min(1, this.charge + dt / REGROW);
    if (!this.list.length) return;
    const A = g.arena;
    this.list = this.list.filter((s) => {
      s.t += dt;
      s.rest -= dt;
      const to = s.t < LIFE && s.bitten.size < BITES ? this.prey(s) : null;
      let high = g.eyeY + EYE + 0.3;
      if (to) {
        const dx = to.x - s.x,
          dz = to.z - s.z,
          d = Math.hypot(dx, dz);
        s.a += clamp(angDiff(Math.atan2(dz, dx), s.a), -BEND * dt, BEND * dt);
        const mid = to.y + to.def.fly + to.def.h * 0.8;
        high = d < 1.1 ? mid : Math.max(high, mid + 0.3);
        if (s.rest <= 0 && d < to.def.hitR + 0.4) this.bite(s, to, mid);
      }
      const step = SPEED * dt,
        dx = Math.cos(s.a),
        dz = Math.sin(s.a);
      // (an der Mauer gleitet sie zur Seite weg)
      if (A.ray(s.x, s.z, dx, dz, step + 0.4, A.shot) < step + 0.3) s.a += (Math.sin(s.t * 3) > 0 ? 1 : -1) * 14 * dt;
      else {
        s.x += dx * step;
        s.z += dz * step;
      }
      s.y += (Math.max(high, A.groundAt(s.x, s.z) + 0.4) - s.y) * (1 - Math.exp(-dt * 7));
      const [hx, hy, hz] = s.body[0];
      if (Math.hypot(s.x - hx, s.y - hy, s.z - hz) > LINK) {
        s.body.unshift([s.x, s.y, s.z]);
        if (s.body.length > LINKS) s.body.pop();
      }
      // (satt, müde oder allein: Sie vergeht vom Schwanz her)
      const done = s.t > LIFE || s.bitten.size >= BITES;
      if (done) for (let i = 0; i < 1 + Math.floor(dt * 45); i++) s.body.pop();
      return s.body.length > 1 || (!done && s.t < 0.2);
    });
  }

  /** Die nächste Beute, die sie noch nicht gebissen hat; was vor ihr liegt, zuerst */
  private prey(s: Serpent): Enemy | null {
    const { g } = this;
    let best: Enemy | null = null,
      least = SMELL;
    for (const e of g.enemies) {
      if (!g.solidFoe(e) || s.bitten.has(e)) continue;
      const d = Math.hypot(e.x - s.x, e.z - s.z);
      const cost = d * (1 + 0.35 * Math.abs(angDiff(Math.atan2(e.z - s.z, e.x - s.x), s.a)));
      if (cost >= least || !g.arena.los(s.x, s.z, e.x, e.z, g.arena.shot)) continue;
      least = cost;
      best = e;
    }
    return best;
  }

  private bite(s: Serpent, e: Enemy, y: number): void {
    const { g } = this;
    s.bitten.add(e);
    s.rest = 0.12;
    g.damage(e, s.dmg, Math.cos(s.a) * 0.5, Math.sin(s.a) * 0.5, s.x, y, s.z, true, true);
    e.flash = Math.min(e.flash, 0.6);
    g.parts.burst(s.x, y, s.z, 9, s.col, 3, 0.35, 0.045, 1);
    g.flashes.push({ x: s.x, y, z: s.z, radius: 3.5, col: s.col, t: 0, life: 0.16, ball: 0.25 });
    g.sfx.play(klang.bite);
  }

  lights(L: LightSet): void {
    for (const s of this.list) L.add(s.x, s.y, s.z, 3.4, s.col[0] * 0.7, s.col[1] * 0.7, s.col[2] * 0.7);
  }

  /** Näher gezeichnet, als sie ist (closer): So verdeckt sie keiner, um den sie sich windet. Nur hinter einer Mauer bleibt sie dahinter */
  draw(r: Renderer, cam: Camera, rx: number, rz: number): void {
    const { g } = this;
    for (const s of this.list) {
      const seen = g.arena.los(g.x, g.z, s.x, s.z, g.arena.shot);
      // (der Leib schlängelt: Jedes Glied steht etwas neben der Spur, der Kopf nicht)
      const p = s.body.map(([x, y, z], i) => {
        const [ax, , az] = s.body[Math.max(0, i - 1)],
          [bx, , bz] = s.body[Math.min(s.body.length - 1, i + 1)];
        const l = Math.hypot(ax - bx, az - bz) || 1,
          u = i * 0.8 - s.t * 13,
          w = Math.sin(u) * 0.2 * Math.min(1, i / 4);
        const q: V3 = [x - ((az - bz) / l) * w, y + Math.cos(u) * 0.05 * Math.min(1, i / 4), z + ((ax - bx) / l) * w];
        const c = closer(cam, ...q);
        // (dicht vor dem Gesicht dünner, sonst wird das Bild weiß)
        return seen ? { at: [c.x, c.y, c.z] as V3, k: c.k * Math.min(1, c.d / 3.5) } : { at: q, k: Math.min(1, c.d / 3.5) };
      });
      const n = p.length;
      for (let i = 0; i + 1 < n; i++) {
        const dick = 0.085 * Math.sin(Math.PI * (0.35 + 0.65 * Math.min(1, (i + 1) / LINKS))) * p[i].k;
        // (fliegt sie genau von ihm weg, lägen alle Glieder übereinander und würden weiß: Je kürzer eines im Bild ist, desto matter)
        const [x, y, z] = p[i].at,
          [u, v, w] = p[i + 1].at;
        const l = Math.hypot(u - x, v - y, w - z) || 1,
          c = Math.hypot(x - cam.x, y - cam.y, z - cam.z) || 1;
        const quer = Math.sqrt(Math.max(0, 1 - (((u - x) * (x - cam.x) + (v - y) * (y - cam.y) + (w - z) * (z - cam.z)) / (l * c)) ** 2));
        r.add.beam(x, y, z, u, v, w, cam.x, cam.y, cam.z, dick, ...s.col, 0.12 + 0.34 * quer);
        // (die Schuppen: jedes zweite Glied hell)
        if (i & 1) r.add.beam(x, y, z, u, v, w, cam.x, cam.y, cam.z, dick * 0.4, 1, 0.85, 1, 0.5 * quer);
      }
      // der Kopf, dahinter der gespreizte Schild
      const { at, k } = p[0];
      r.add.disc(rx, rz, ...at, 0.1 * k, ...s.col, 0.55);
      r.add.disc(rx, rz, ...at, 0.045 * k, 1, 0.9, 1, 0.9);
      if (n > 3) r.add.beam(...p[1].at, ...p[4 < n ? 4 : 3].at, cam.x, cam.y, cam.z, 0.2 * k, ...s.col, 0.18, 0.05 * k);
    }
  }
}
