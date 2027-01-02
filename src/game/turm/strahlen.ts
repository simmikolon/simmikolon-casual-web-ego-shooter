// Lichtschranken vor dem Tresor: drei Strahlen übereinander zwischen zwei Sendern. Sie gehen an und aus, wer wartet, kommt heil hindurch; wer sie
// berührt, verbrennt sich – und dann weiß das Haus, wo er ist: Der Alarm heult, und was zum Wachdienst gehört, kommt nachsehen. Ein Schuss auf
// einen der Sender legt die Schranke still.
//
// Wo sie stehen, sagt die Etage (TurmDef.schranken, TurmDef.alarm); Schüsse und Explosionen meldet der Turm.
import { rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { heult, knistert } from '../../klang/turm';
import { PLAYER_R } from '../common';
import type { Game } from '../game';
import type { Lauer, Schranke } from './plan';

/** So lange (s) sind sie an und aus; kurz bevor sie angehen, glimmen sie */
const AN = 1.7,
  AUS = 1.4,
  WARNT = 0.35;
const HOEHEN = [0.34, 0.85, 1.36];
const SCHADEN = 7,
  /** so bald (s) brennt dieselbe Schranke noch einmal, so bald heult der Alarm wieder */
  WIEDER = 0.8,
  RUHE = 15;
const LILA: RGB = [1, 0.3, 0.86];
const tmpL: [number, number, number] = [1, 1, 1];

export class Strahlen {
  readonly list: (Schranke & { tot: boolean; sperre: number })[];
  /** so oft ging der Alarm los */
  alarme = 0;
  /** so viele Schranken sind zerschossen */
  tote = 0;
  private ruhe = 0;
  private t = 0;

  constructor(
    private readonly g: Game,
    def: readonly Schranke[],
    private readonly wache: readonly Lauer[],
  ) {
    this.list = def.map((s) => ({ ...s, tot: false, sperre: 0 }));
  }

  /** 0: aus, 1: an, dazwischen: gleich */
  private hell(i: number): number {
    const w = (this.t + i * 0.9) % (AN + AUS);
    return w < AN ? 1 : w > AN + AUS - WARNT ? 0.16 : 0;
  }

  schuss(_ax: number, _az: number, bx: number, bz: number): void {
    this.trifft(bx, bz, 0.45);
  }
  druckwelle(x: number, z: number, R: number): void {
    this.trifft(x, z, R);
  }
  private trifft(x: number, z: number, R: number): void {
    const { g } = this;
    for (const s of this.list) {
      if (s.tot) continue;
      const ende = ([[s.ax, s.az], [s.bx, s.bz]] as const).find(([a, b]) => Math.hypot(x - a, z - b) < R);
      if (!ende) continue;
      s.tot = true;
      this.tote++;
      g.sfx.play(knistert, g.volAt(ende[0], ende[1]));
      g.parts.burst(ende[0], 0.9, ende[1], 26, LILA, 4, 0.6, 0.035, 4, 1, true);
    }
  }

  update(dt: number): void {
    const { g } = this;
    this.t += dt;
    this.ruhe -= dt;
    for (const [i, s] of this.list.entries()) {
      s.sperre -= dt;
      if (s.tot || s.sperre > 0 || this.hell(i) < 1) continue;
      const dx = s.bx - s.ax,
        dz = s.bz - s.az;
      const u = Math.max(0, Math.min(1, ((g.x - s.ax) * dx + (g.z - s.az) * dz) / (dx * dx + dz * dz)));
      const x = s.ax + dx * u,
        z = s.az + dz * u;
      if (Math.hypot(g.x - x, g.z - z) > PLAYER_R * 0.7) continue;
      s.sperre = WIEDER;
      g.hurt(SCHADEN, x, z, 'strahl');
      g.parts.burst(x, 0.9, z, 16, LILA, 3, 0.5, 0.03, 3, 1, true);
      this.alarm();
    }
  }

  /** Am Pult abgeschaltet */
  schaltetAus(): void {
    for (const s of this.list) s.tot = true;
  }

  /** Der Wachdienst kommt (nicht gleich zweimal): von dem Posten, der nahe ist, aber nicht vor der Nase steht. Auch die Kameras rufen ihn */
  alarm(): void {
    const { g } = this;
    if (this.ruhe > 0) return;
    this.ruhe = RUHE;
    this.alarme++;
    g.sfx.play(heult);
    const weit = (w: Lauer): number => Math.hypot(w.x - g.x, w.z - g.z);
    const w = this.wache.filter((p) => weit(p) > 5 && g.stations!.hier(p.x, p.z)).sort((a, b) => weit(a) - weit(b))[0];
    if (w) g.director.spawnPack(w.type, w.n, { x: w.x, z: w.z });
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    for (const [i, s] of this.list.entries()) {
      const mx = (s.ax + s.bx) / 2,
        mz = (s.az + s.bz) / 2,
        d = Math.hypot(mx - cam.x, mz - cam.z);
      if (d > 30) continue;
      const l = Math.hypot(s.bx - s.ax, s.bz - s.az),
        ux = (s.bx - s.ax) / l,
        uz = (s.bz - s.az) / l;
      const rect = r.prop(s.tot ? 'tu_sender_aus' : 'tu_sender', d, 0.32);
      if (rect) for (const [x, z, q] of [[s.ax, s.az, 1], [s.bx, s.bz, -1]]) {
        r.lights.sample(x + ux * q * 0.4, 0.9, z + uz * q * 0.4, tmpL, 0.3);
        // (die Fläche zeigt zum anderen Sender)
        const a = ux * q,
          b = uz * q;
        r.world.wallQuad(rect, x + a * 0.02 + b * 0.16, z + b * 0.02 - a * 0.16, x + a * 0.02 - b * 0.16, z + b * 0.02 + a * 0.16, 0.25, 1.47, 0, 0, rect.w, rect.h, tmpL);
      }
      const k = s.tot ? 0 : this.hell(i);
      if (!k) continue;
      const w = 0.9 + 0.1 * Math.sin(time * 40 + i);
      for (const y of HOEHEN) {
        r.add.beam(s.ax, y, s.az, s.bx, y, s.bz, cam.x, cam.y, cam.z, 0.06, LILA[0], LILA[1], LILA[2], 0.42 * k * w);
        r.add.beam(s.ax, y, s.az, s.bx, y, s.bz, cam.x, cam.y, cam.z, 0.014, 1, 0.8, 0.97, 0.85 * k);
      }
      for (let n = 0.5; n < Math.ceil(l / 3); n++) {
        const u = n / Math.ceil(l / 3);
        r.lights.add(s.ax + (s.bx - s.ax) * u, 0.8, s.az + (s.bz - s.az) * u, 3.2, 0.3 * k, 0.08 * k, 0.26 * k);
      }
      if (k === 1 && Math.random() < 0.02) this.g.parts.spawn(s.ax + ux * l * Math.random(), rand(0.3, 1.4), s.az + uz * l * Math.random(), 0, rand(0.1, 0.3), 0, 0.7, 0.016, LILA, -0.1, 1);
    }
  }
}
