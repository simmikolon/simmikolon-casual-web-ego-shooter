// Der Rammstoß: Ist das Relikt mit dem Spreng erwacht (Stufe IV, relic.ts), steckt im mittleren Schuss der Widder. Wo der einschlägt, rennt
// er weiter, geradeaus, ein Geist aus Glut, und mit jedem Tritt geht eine Ladung hoch, die alles vor ihm herschleudert. An einer Mauer
// oder nach so vielen Tritten ist er weg.
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { GEIST } from '../../art/deko/geister';
import * as klang from '../../klang/relikt';
import { WHITE } from '../common';
import type { Game } from '../game';

interface Ram {
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
  t: number;
  /** Weg bis zum nächsten Tritt (m), und so viele hat er noch */
  next: number;
  left: number;
  dmg: number;
  col: RGB;
}
/** So schnell rennt er, so weit ist ein Tritt, so viele macht er; so groß ist jede Ladung, so weit wirft sie */
const SPEED = 13,
  STRIDE = 1.5,
  STEPS = 4,
  RADIUS = 1.25,
  PUSH = 7;
/** So hoch über dem Boden trägt er den Kopf */
const LOW = 0.6;

export class Rams {
  private list: Ram[] = [];

  constructor(private readonly g: Game) {}

  /** Los, von dort, wo der Schuss einschlug, in Richtung a. `dmg` macht er mit jedem Tritt */
  charge(x: number, y: number, z: number, a: number, dmg: number, col: RGB): void {
    // (er rennt am Boden, wie hoch der Schuss auch traf)
    this.list.push({ x, y: Math.min(y, this.g.arena.groundAt(x, z) + LOW), z, dx: Math.cos(a), dz: Math.sin(a), t: 0, next: STRIDE * 0.8, left: STEPS, dmg, col });
    this.g.sfx.play(klang.gallop);
  }

  /** Jedes Bild, auch wenn der Spieler fällt */
  update(dt: number): void {
    if (!this.list.length) return;
    const { g } = this;
    const A = g.arena;
    this.list = this.list.filter((o) => {
      o.t += dt;
      const step = SPEED * dt;
      const wall = A.ray(o.x, o.z, o.dx, o.dz, step + 0.4, A.shot) < step + 0.3;
      if (!wall) {
        o.x += o.dx * step;
        o.z += o.dz * step;
        o.y += (A.groundAt(o.x, o.z) + LOW - o.y) * (1 - Math.exp(-dt * 10));
      }
      o.next -= step;
      if (o.next > 0 && !wall) return true;
      o.next += STRIDE;
      o.left--;
      // (vor ihm her geschleudert, nicht zur Seite: Die Ladung zündet ein Stück hinter seinen Hörnern)
      g.explode(o.x - o.dx * 0.5, o.y, o.z - o.dz * 0.5, RADIUS, o.dmg, PUSH, true);
      return o.left > 0 && !wall;
    });
  }

  lights(L: LightSet): void {
    for (const o of this.list) L.add(o.x, o.y, o.z, 4.5, ...o.col);
  }

  /** Der Widder selbst, von hinten gesehen, denn er rennt fort (art/deko/geister.ts) */
  draw(r: Renderer, rx: number, rz: number, cam: Camera): void {
    for (const o of this.list) {
      // (dicht vor dem Gesicht sähe man nur ihn: Erst ein paar Schritte weiter ist er ganz da)
      const far = Math.hypot(o.x - cam.x, o.z - cam.z),
        k = Math.min(1, 0.4 + o.t / 0.12, far / 4.5),
        a = Math.min(1, Math.max(0, (far - 1.2) / 2.4));
      // (ein Stück näher gezeichnet, als er ist, und entsprechend kleiner: So steht er im Bild an derselben Stelle, aber vor dem Feuer, aus dem er kommt)
      const q = Math.max(0.4, 1 - 1.6 / Math.max(0.1, far)),
        at = (from: number, to: number): number => from + (to - from) * q;
      const w = 1.5 * k * q,
        h = (w * 72) / 84,
        x = at(cam.x, o.x),
        z = at(cam.z, o.z);
      r.world.billboard(r.prop('g_widder' + (Math.floor(o.t * 18) % GEIST), far * q, w)!, rx, rz, x, at(cam.y, o.y - LOW - 0.02), z, w, h, WHITE, WHITE, a);
      r.add.disc(rx, rz, x, at(cam.y, o.y + 0.1), z, 0.7 * k * q, ...o.col, 0.06 * a);
    }
  }
}
