// Der Rammstoß: Ist das Relikt mit dem Spreng erwacht (Stufe IV, relic.ts), steckt im mittleren Schuss der Widder. Wo der einschlägt, rennt
// er weiter, geradeaus, zwei Hörner aus Licht, und mit jedem Tritt geht eine Ladung hoch, die alles vor ihm herschleudert. An einer Mauer
// oder nach so vielen Tritten ist er weg.
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import * as klang from '../../klang/relikt';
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
      g.explode(o.x - o.dx * 0.5, o.y, o.z - o.dz * 0.5, RADIUS, o.dmg, PUSH);
      return o.left > 0 && !wall;
    });
  }

  lights(L: LightSet): void {
    for (const o of this.list) L.add(o.x, o.y, o.z, 4.5, ...o.col);
  }

  /** Zwei gerollte Hörner, von hinten gesehen; sie wippen im Galopp */
  draw(r: Renderer, cam: Camera, rx: number, rz: number): void {
    for (const o of this.list) {
      // (dicht vor dem Gesicht sähe man nur Licht: Erst ein paar Schritte weiter ist er ganz da)
      const far = Math.hypot(o.x - cam.x, o.z - cam.z),
        k = Math.min(1, 0.4 + o.t / 0.12, far / 4.5),
        a = Math.min(1, Math.max(0, (far - 1.2) / 2.4)),
        hub = 0.12 * Math.abs(Math.sin(o.t * 26));
      for (const s of [-1, 1]) {
        let p: [number, number] | null = null;
        const n = 13;
        for (let i = 0; i <= n; i++) {
          const t = i / n,
            w = (128 - 430 * t) * (Math.PI / 180),
            R = 0.36 * (1 - 0.66 * t) * k;
          const q: [number, number] = [s * (0.42 * k + R * Math.cos(w)), 0.35 + hub + R * Math.sin(w)];
          if (p) {
            const b = 0.13 * (1 - 0.75 * t) * k;
            const at = ([u, v]: [number, number]): [number, number, number] => [o.x + rx * u, o.y + v, o.z + rz * u];
            r.add.beam(...at(p), ...at(q), cam.x, cam.y, cam.z, b, ...o.col, 0.6 * a);
            r.add.beam(...at(p), ...at(q), cam.x, cam.y, cam.z, b * 0.3, 1, 0.92, 0.6, 0.6 * a);
          }
          p = q;
        }
      }
      r.add.disc(rx, rz, o.x, o.y + 0.2, o.z, 0.55 * k, ...o.col, 0.14 * a);
    }
  }
}
