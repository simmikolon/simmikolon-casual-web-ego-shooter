// Die offenen Aufzugsschächte des Maschinenraums: was man sieht, wenn man hinabschaut. Vier Wände, die im Dunkel verschwinden, die Seile, ganz unten
// ein Licht. Hinein fällt man wie in die Leere (mechanics/leere.ts, CellType.abyss) – die Brut übrigens auch, wenn man nachhilft.
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import type { TurmDef } from './plan';

/** So tief (Schritte) reicht, was man sieht, in so vielen Stücken; jedes dunkler als das darüber */
const TIEF = 13.5,
  STUECKE = [0, 2, 4.5, 8, TIEF],
  HELL = [1.25, 0.72, 0.36, 0.14];
const SCHWARZ: RGB = [0.004, 0.005, 0.008],
  SEIL: RGB = [0.2, 0.2, 0.22];
const tmpL: [number, number, number] = [1, 1, 1];

export const zeichneSchaechte = (r: Renderer, cam: Camera, time: number, list: TurmDef['schaechte']): void => {
  for (const [nr, [x0, z0, a, b]] of list.entries()) {
    const x1 = a + 1,
      z1 = b + 1,
      mx = (x0 + x1) / 2,
      mz = (z0 + z1) / 2,
      d = Math.hypot(mx - cam.x, mz - cam.z);
    if (d > 34) continue;
    const { white } = r.rects;
    const rect = r.prop('tu_schacht', d, 1);
    if (!rect) continue;
    r.lights.sample(mx, 0.2, mz, tmpL, 0.3);
    const e = 0.012;
    // (jede Wand so gezeichnet, dass sie in den Schacht zeigt)
    for (const [ax, az, bx, bz] of [[x0, z0 + e, x1, z0 + e], [x1 - e, z0, x1 - e, z1], [x1, z1 - e, x0, z1 - e], [x0 + e, z1, x0 + e, z0]]) {
      const l = Math.abs(bx - ax) + Math.abs(bz - az);
      for (let i = 0; i < l; i++) {
        const p = (u: number): [number, number] => [ax + ((bx - ax) * u) / l, az + ((bz - az) * u) / l];
        const [ux, uz] = p(i),
          [vx, vz] = p(i + 1);
        for (let k = 0; k < HELL.length; k++) {
          const c: RGB = [tmpL[0] * HELL[k], tmpL[1] * HELL[k], tmpL[2] * HELL[k]];
          r.world.wallQuad(rect, ux, uz, vx, vz, -STUECKE[k + 1], -STUECKE[k], 0, 0, rect.w, Math.min(rect.h, (STUECKE[k + 1] - STUECKE[k]) * rect.w), c);
        }
      }
    }
    r.world.quad(white, [x0, -TIEF, z0], [x1, -TIEF, z0], [x1, -TIEF, z1], [x0, -TIEF, z1], 1, 1, 3, 3, SCHWARZ, SCHWARZ);
    // die Seile laufen, die Lampe der Kabine steht weit unten
    for (const o of [-0.36, -0.12, 0.12, 0.36]) r.world.wallQuad(white, mx + o - 0.025, mz, mx + o + 0.025, mz, -TIEF, 7, 1, 1, 3, 3, tmpL, SEIL);
    const y = -9.5 + Math.sin(time * 0.24 + nr * 2) * 2.6,
      k = 0.8 + 0.2 * Math.sin(time * 3 + nr);
    r.world.quad(white, [x0 + 0.3, y, z0 + 0.3], [x1 - 0.3, y, z0 + 0.3], [x1 - 0.3, y, z1 - 0.3], [x0 + 0.3, y, z1 - 0.3], 1, 1, 3, 3, [0.09, 0.09, 0.1], [0.5, 0.5, 0.55]);
    r.add.floorDisc(mx, y + 0.05, mz, 1.1, 0.35 * k, 0.8 * k, 0.9 * k, 0.8);
    r.lights.add(mx, 0.4, mz, 4.6, 0.12, 0.36, 0.44);
  }
};
