// Landregen (ArenaDef.rain): er fällt, wo kein Dach ist, macht Ringe in die Pfützen – und ist, anders als das Unwetter der
// Sturmfeste (storm.ts), nur Stimmung: kein Blitz, kein Wind, der etwas umwirft.
//
// Von außen: Game ruft update und draw – über der Totenuhr ihr Wetter (autumn.ts), es bestimmt auch, wie dicht er fällt;
// den Klang setzt app/ambience.ts.
import type { Game } from '../game';
import type { Camera, Renderer } from '../../gfx/renderer';
import type { RGB } from '../../gfx/renderer';
import { mulberry32, rand } from '../../core/util';

const N = 300,
  REACH = 9,
  HIGH = 9,
  FALL = 13;
const COL: RGB = [0.5, 0.6, 0.82];
const DROPS = ((): Float32Array => {
  const rng = mulberry32(6107);
  return Float32Array.from({ length: N * 4 }, () => rng());
})();
const RINGS = 26,
  RING_LIFE = 0.55;

export class Rain {
  private rings: { x: number; y: number; z: number; t: number }[] = [];
  /** 0..1: so dicht fällt er */
  force = 1;

  constructor(private readonly g: Game) {}

  update(dt: number): void {
    const g = this.g;
    const A = g.arena;
    for (const q of this.rings) q.t += dt;
    this.rings = this.rings.filter((q) => q.t < RING_LIFE);
    let n = dt * 90 * this.force;
    while (n > 0 && Math.random() < n--) {
      const a = Math.random() * 6.283,
        d = Math.sqrt(Math.random()) * 9;
      const x = g.x + Math.cos(a) * d,
        z = g.z + Math.sin(a) * d;
      if (!A.openSky(x, z)) continue;
      const y = A.groundAt(x, z) + 0.02;
      if (this.rings.length < RINGS && Math.random() < 0.5) this.rings.push({ x, y, z, t: 0 });
      g.parts.spawn(x, y, z, rand(-0.4, 0.4), rand(0.6, 1.3), rand(-0.4, 0.4), rand(0.1, 0.2), 0.025, COL, 9, 0.5);
    }
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    const A = this.g.arena;
    const box = REACH * 2;
    const top = cam.y + 6;
    for (let i = 0; i < N * this.force; i++) {
      const sp = 0.8 + 0.4 * DROPS[i * 4 + 3];
      const k = (DROPS[i * 4 + 2] + (time * sp * FALL) / HIGH) % 1;
      const y = top - k * HIGH;
      let x = DROPS[i * 4] * box + k * 0.9 - cam.x,
        z = DROPS[i * 4 + 1] * box + k * 0.4 - cam.z;
      x = cam.x + (((x % box) + box) % box) - REACH;
      z = cam.z + (((z % box) + box) % box) - REACH;
      if (!A.openSky(x, z) || y < A.groundAt(x, z)) continue;
      const len = 0.42 * sp;
      r.add.beam(x, y, z, x - 0.1 * len, y + len, z - 0.045 * len, cam.x, cam.y, cam.z, 0.011, COL[0], COL[1], COL[2], 0.15 + 0.12 * DROPS[i * 4 + 3]);
    }
    for (const q of this.rings) {
      const k = q.t / RING_LIFE;
      r.add.ring(q.x, q.y, q.z, 0.05 + 0.2 * k, COL[0], COL[1], COL[2], 0.5 * (1 - k));
    }
  }
}
