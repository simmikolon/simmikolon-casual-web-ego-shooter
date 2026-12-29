// Gaffer: Schädel im Beinhaus, die sich nach einem umdrehen. Sie liegen herum wie alle anderen; geht man an ihnen vorbei,
// drehen sie sich ruckweise nach, und in ihren Höhlen glimmt es auf. Sieht man wieder weg und geht, sinken sie langsam in ihre alte
// Lage zurück. Der Riese tut es auch – bei ihm dauert es länger, und man hört es.
//
// Die Arena nennt sie in `gazers`. Nichts davon beeinflusst den Kampf. Scene ruft init(), update() und draw().
import type { Game } from '../game';
import type { Camera, Renderer } from '../../gfx/renderer';
import { WHITE } from '../common';

const tmpL: [number, number, number] = [1, 1, 1];
const TAU = Math.PI * 2;

/** So nah muss man sein, damit sie einen bemerken – und so weit, damit sie einen vergessen */
const NOTICE = 6.5,
  LOSE = 9,
  NOTICE_GIANT = 13,
  LOSE_GIANT = 17;
/** Drehung je Ruck (Bogenmaß) und Pause dazwischen (s) */
const STEP = TAU / 16,
  BEAT = 0.13,
  BEAT_GIANT = 0.42;
const FAR = 30;
/** Bilder je Umdrehung (siehe TURNS in art/beinhaus.ts) */
const VIEWS = 8;

interface Gazer {
  x: number;
  y: number;
  z: number;
  h: number;
  giant: boolean;
  /** Blickrichtung in Ruhe und jetzt */
  home: number;
  yaw: number;
  awake: boolean;
  wait: number;
}

/** Winkel auf -π..π gebracht */
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);

export class Gaffer {
  private list: Gazer[] = [];

  constructor(private readonly g: Game) {}

  init(): void {
    this.list = (this.g.arena.def.gazers ?? []).map((d, i) => ({ x: d.x, y: d.y, z: d.z, h: d.h ?? 0.62, giant: d.giant === true, home: d.yaw, yaw: d.yaw, awake: false, wait: (i % 7) * 0.05 }));
  }

  update(dt: number): void {
    const g = this.g;
    for (const s of this.list) {
      const dx = g.x - s.x,
        dz = g.z - s.z;
      const d = Math.hypot(dx, dz);
      const was = s.awake;
      s.awake = !g.dead && d < (s.giant ? (was ? LOSE_GIANT : NOTICE_GIANT) : was ? LOSE : NOTICE);
      s.wait -= dt;
      if (s.wait > 0) continue;
      const turn = wrap((s.awake ? Math.atan2(dz, dx) : s.home) - s.yaw);
      if (Math.abs(turn) < STEP * 0.75) continue;
      s.yaw = wrap(s.yaw + Math.sign(turn) * STEP);
      // geweckt drehen sie sich zügig, zurück lassen sie sich Zeit
      s.wait = (s.giant ? BEAT_GIANT : BEAT) * (s.awake ? 1 : 4);
      if (s.awake && d < (s.giant ? NOTICE_GIANT : NOTICE)) g.sfx.boneTurn(Math.max(0.15, 1 - d / (s.giant ? 16 : 8)), s.giant);
    }
  }

  draw(r: Renderer, cam: Camera, rx: number, rz: number): void {
    for (const s of this.list) {
      const dx = cam.x - s.x,
        dz = cam.z - s.z;
      if (dx * dx + dz * dz > FAR * FAR) continue;
      // welche Seite zeigt er der Kamera? 0 = er schaut her, positiv = er schaut (vom Betrachter aus) nach rechts
      const side = wrap(Math.atan2(dz, dx) - s.yaw);
      const view = ((Math.round((side / TAU) * VIEWS) % VIEWS) + VIEWS) % VIEWS;
      const rect = r.prop((s.giant ? 'bh_riese' : 'bh_gaffer') + (s.awake ? 1 : 0) + view, Math.hypot(dx, dz));
      if (!rect) continue;
      r.lights.sample(s.x, s.y + s.h * 0.5, s.z, tmpL, 0.4);
      r.world.billboard(rect, rx, rz, s.x, s.y - s.h * 0.07, s.z, (s.h * rect.w) / rect.h, s.h, tmpL, WHITE);
    }
  }
}
