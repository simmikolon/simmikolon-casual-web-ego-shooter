// Irrsterne (ArenaDef.stars): was von der Sonne übrig ist – glühende Brocken, die langsam um den Altar kreisen. Jeder leuchtet in seiner Farbe
// und zieht einen Schweif; im blanken Boden wandert sein Spiegelbild mit. Im Sog (mechanics/sog.ts) lodern sie auf und hängen nach Norden.
// Reine Kulisse. Von außen: Game.init, update, lights und draw.
import type { Game } from '../game';
import type { StarDef } from '../arena-def';
import type { Camera, Renderer } from '../../gfx/renderer';
import { rand } from '../../core/util';

/** So weit reicht das Licht eines Irrsterns; ab hier lohnt es nicht mehr */
const REACH = 8.5,
  FAR = 34;
/** Glieder des Schweifs, so weit liegen sie auseinander (Bogenmaß auf der Bahn mal Halbmesser = Schritte) */
const TAIL = 9,
  GAP = 0.3;

export class Irrsterne {
  private list: StarDef[] = [];

  constructor(private readonly g: Game) {}

  init(): void {
    this.list = this.g.arena.def.stars ?? [];
  }

  /** Ort des Sterns, `back` Schritte hinter seinem Kopf */
  private at(s: StarDef, back = 0): [number, number, number] {
    const t = this.g.time;
    const a = s.phase + s.turn * t - (Math.sign(s.turn) * back) / s.r;
    const pull = this.g.sog.k;
    return [s.x + Math.cos(a) * s.r, s.y + Math.sin(t * 0.7 + s.phase * 2.3 - back * 0.5) * s.bob + 0.5 * pull, s.z + Math.sin(a) * s.r - 1.6 * pull * (1 + 0.3 * back)];
  }

  update(dt: number): void {
    const { g } = this;
    for (const s of this.list) {
      const [x, y, z] = this.at(s);
      if (Math.random() > dt * 7 || Math.hypot(x - g.x, z - g.z) > 20) continue;
      g.parts.spawn(x + rand(-0.1, 0.1), y, z + rand(-0.1, 0.1), rand(-0.3, 0.3), rand(-0.2, 0.3), rand(-0.3, 0.3), rand(0.6, 1.4), 0.03, s.col, 0.5, 1);
    }
  }

  lights(r: Renderer, cam: Camera): void {
    const t = this.g.time;
    for (const s of this.list) {
      const [x, y, z] = this.at(s);
      if (Math.hypot(x - cam.x, z - cam.z) > FAR) continue;
      const k = 1.25 + 0.18 * Math.sin(t * 3.1 + s.phase * 5) + 0.7 * this.g.sog.k;
      r.lights.add(x, y, z, REACH, s.col[0] * k, s.col[1] * k, s.col[2] * k);
    }
  }

  draw(r: Renderer, rx: number, rz: number): void {
    const t = this.g.time;
    for (const s of this.list) {
      const [cr, cg, cb] = s.col;
      const [x, y, z] = this.at(s);
      const p = 1 + 0.12 * Math.sin(t * 9 + s.phase * 7);
      r.add.disc(rx, rz, x, y, z, 0.62 * p, cr, cg, cb, 0.34);
      r.add.disc(rx, rz, x, y, z, 0.24 * p, cr, cg, cb, 0.95);
      r.add.disc(rx, rz, x, y, z, 0.12, 1, 0.97, 0.9, 1, 0.4);
      for (let i = 1; i <= TAIL; i++) {
        const [a, b, c] = this.at(s, i * GAP);
        const u = 1 - i / (TAIL + 1);
        r.add.disc(rx, rz, a, b, c, 0.05 + 0.15 * u, cr, cg, cb, 0.42 * u * u);
      }
    }
  }
}
