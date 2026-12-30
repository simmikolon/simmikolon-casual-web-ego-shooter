// Die Lichter der Arena (Arena.lights): Fackeln, Laternen, Lampen, Kristalle, Feuerschalen – ihr Licht und ihr
// Bild. Der Kristall am Altar nimmt die Farbe dessen an, was dort wartet (loot.ts), und glüht mit dem Rausch auf;
// im Alarm kippt das Arbeitslicht des Labors ins Rot; in der Finsternis (dk) sind alle so gut wie aus.
//
// Von außen: Game.draw() fragt reach und ruft lights und draw an ihrer Stelle; auch die Eissiegel (seals.lights)
// leuchten nur bis reach.
import type { Pickup } from '../entities';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer } from '../../gfx/renderer';
import { clamp, lerp } from '../../core/util';
import { mix3, SOUL, WHITE } from '../common';
import { CORES } from '../data/arms';
import { ALARM_LAMP } from '../mechanics/lab';
import { brokenK } from '../mechanics/scene';

const tmpL: [number, number, number] = [1, 1, 1];

export class Lamps {
  /** Abstand jedes Arenalichts zur Kamera, sortiert (siehe ArenaDef.lightBudget) */
  private rank = new Float32Array(0);

  constructor(private readonly g: Game) {}

  /** So weit von der Kamera brennen die Lichter weitläufiger Arenen. */
  reach(cam: Camera): number {
    const A = this.g.arena;
    let reach = A.def.lightReach ?? 25;
    const budget = A.def.lightBudget ?? 0;
    if (budget > 0 && A.lights.length > budget) {
      // sehr viele Lichter: nur die nächsten brennen – die Reichweite schrumpft so weit, dass das Limit hält,
      // und weil sie das stetig tut, blendet dabei nichts schlagartig weg
      let rank = this.rank;
      if (rank.length !== A.lights.length) rank = this.rank = new Float32Array(A.lights.length);
      for (let i = 0; i < rank.length; i++) {
        const l = A.lights[i];
        rank[i] = Math.hypot(l.x - cam.x, l.z - cam.z) - l.radius;
      }
      rank.sort();
      reach = Math.min(reach, rank[budget]);
    }
    return reach;
  }

  /** Ihr Licht. altar, boon: was am Altar wartet. */
  lights(L: LightSet, cam: Camera, time: number, dk: number, reach: number, altar: Pickup | null, boon: Pickup | null): void {
    const g = this.g;
    const A = g.arena;
    // in weitläufigen Arenen brennen ferne Lichter nicht mit: sie blenden mit dem Abstand aus
    const far = A.lights.length > 32;
    const alarm = g.lab.alarm;
    for (const l of A.lights) {
      let k: number;
      let c = l.col;
      let near = 1;
      if (far && !l.far) {
        near = clamp((reach + l.radius - Math.hypot(l.x - cam.x, l.z - cam.z)) / 6, 0, 1);
        if (near <= 0) continue;
      }
      if (l.sprite === 'crystal' || l.sprite === 'depot') {
        if (g.rules.won) continue;
        if (l.sprite === 'depot' && (l.x !== g.altar.x || l.z !== g.altar.z)) {
          // (im Turm: ein Depot, an dem in dieser Welle nichts liegt)
          k = 0.4;
        } else if (altar || boon) {
          k = 1.7 + 0.5 * Math.sin(time * 6);
          c = altar ? CORES[altar.core].col : SOUL;
        } else {
          // der Kristall pulsiert und glüht mit dem Rausch auf
          k = 1.15 + 0.2 * Math.sin(time * 1.7) + g.heat * 0.9;
          c = [lerp(l.col[0], 1.0, g.heat), lerp(l.col[1], 0.25, g.heat), lerp(l.col[2], 0.7, g.heat)];
        }
        k *= 1 - 0.45 * dk;
      } else if (l.mode === 'blink') {
        // Warnlicht: schwillt träge an und ab
        const s = 0.5 + 0.5 * Math.sin(time * 2.1 + l.phase);
        k = (0.1 + 0.9 * s * s * s) * (1 - 0.6 * dk);
      } else if (l.mode === 'broken') k = brokenK(time, l.phase) * (1 - 0.92 * dk);
      else if (l.mode === 'steady') {
        k = 1 - 0.92 * dk;
        if (alarm > 0.004) {
          // Alarm: das Arbeitslicht kippt ins Rot und pulsiert mit der Sirene
          c = mix3(l.col, ALARM_LAMP, 0.86 * alarm);
          k *= 1 - 0.5 * alarm * (0.5 - 0.5 * Math.sin(g.time * 5.2));
        }
      } else {
        // Fackeln und Laternen flackern – in der Finsternis sind sie so gut wie aus
        k = (0.88 + 0.12 * Math.sin(time * 11 + l.phase) * Math.sin(time * 7.3 + l.phase * 2.1)) * (1 - 0.92 * dk);
      }
      k *= near;
      L.add(l.x, l.y, l.z, l.radius, c[0] * k, c[1] * k, c[2] * k);
    }
  }

  /** Dekoration: Fackeln, Laternen, Kristall. */
  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number, dk: number, reach: number): void {
    const g = this.g;
    const A = g.arena;
    const L = r.lights;
    const far = A.lights.length > 32;
    for (const l of A.lights) {
      if (l.sprite === 'crystal') {
        // (ist die Arena bezwungen, steht an seiner Stelle das Tor)
        if (g.rules.won) continue;
        const rect = r.rects['crystal' + (Math.floor(time * 3) & 1)];
        r.world.billboard(rect, rx, rz, l.sx, l.sy + Math.sin(time * 1.4) * 0.07, l.sz, 0.5, 1.125, WHITE);
      } else if (l.sprite === 'depot') {
        // das Depot im Turm: kein Kristall – nur der Schein über den Kisten
      } else if (l.sprite === 'lamp' || l.sprite === 'lantern') {
        // erloschene Lichter zerfallen ins Raster, bis nur noch ein Glimmen bleibt
        const rect = r.rects[l.sprite + (Math.floor(time * 4 + l.phase) & 1)];
        const on = l.mode === 'broken' ? 0.3 + 0.7 * brokenK(time, l.phase) : 1;
        r.world.billboard(rect, rx, rz, l.sx, l.sy, l.sz, 10 / 32, 14 / 32, WHITE, on < 1 ? [on, on, on] : WHITE, 1 - 0.8 * dk);
      } else if (l.sprite === 'shard') {
        // Eiskristalle leuchten von innen und pulsieren träge
        if (far && Math.hypot(l.sx - cam.x, l.sz - cam.z) > reach + 14) continue;
        const rect = r.rects['shard' + (Math.floor(time * 2.4 + l.phase) & 1)];
        const k = (0.8 + 0.12 * Math.sin(time * 1.9 + l.phase)) * (1 - 0.7 * dk);
        r.world.billboard(rect, rx, rz, l.sx, l.sy, l.sz, 20 / 32, 28 / 32, [k, k, k]);
      } else if (l.sprite === 'rod') {
        // Fangstange auf dem Blitzableiter: an ihrer Spitze zuckt das Elmsfeuer
        const rect = r.rects['rod' + (Math.floor(time * 7 + l.phase) & 1)];
        L.sample(l.sx, l.sy + 0.4, l.sz, tmpL, 0.3);
        r.world.billboard(rect, rx, rz, l.sx, l.sy, l.sz, 12 / 32, 30 / 32, tmpL, WHITE, 1);
      } else if (l.sprite === 'hfire') {
        // Höllenfeuer in den Feuerschalen: es leuchtet aus sich heraus und ist von weitem zu sehen;
        // im Funkensturm lodert es höher
        const rect = r.prop('hfire' + (Math.floor(time * 9 + l.phase) % 3), Math.hypot(l.sx - cam.x, l.sz - cam.z))!;
        const k = 1 - 0.75 * dk;
        const up = 1 + 0.4 * g.hell.fury + 0.06 * Math.sin(time * 7 + l.phase);
        r.world.billboard(rect, rx, rz, l.sx, l.sy, l.sz, 22 / 32, (30 / 32) * up, WHITE, k < 1 ? [k, k, k] : WHITE, 1, 0, 1);
        if (Math.hypot(l.sx - cam.x, l.sz - cam.z) < 40) r.add.disc(rx, rz, l.sx, l.sy + 0.45, l.sz, 0.85, 1, 0.36, 0.07, 0.15 * k);
      } else if (l.sprite === 'hseele') {
        // Seelenlaternen: fahles Licht, das leise atmet
        const rect = r.prop('hseele' + (Math.floor(time * 5 + l.phase) % 3), Math.hypot(l.sx - cam.x, l.sz - cam.z))!;
        const k = (0.86 + 0.14 * Math.sin(time * 2.3 + l.phase)) * (1 - 0.7 * dk);
        r.world.billboard(rect, rx, rz, l.sx, l.sy, l.sz, 12 / 32, 18 / 32, WHITE, [k, k, k], 1, 0, 1);
      } else if (l.sprite) {
        // (in den feinen Karten ist auch die Fackel fein: deko/feuer.ts)
        const name = l.sprite + (Math.floor(time * 9 + l.phase) % 3);
        const rect = r.prop('f' + name, Math.hypot(l.sx - cam.x, l.sz - cam.z)) ?? r.rects[name];
        L.sample(l.sx, l.sy, l.sz, tmpL, 0.3);
        r.world.billboard(rect, rx, rz, l.sx, l.sy, l.sz, 12 / 32, 18 / 32, tmpL, WHITE, 1 - 0.8 * dk);
      }
    }
  }
}
