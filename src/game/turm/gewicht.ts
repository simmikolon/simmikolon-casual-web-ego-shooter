// Die Gegengewichte im Maschinenraum. Die Winden halten sie nicht mehr: Alle paar Sekunden rutscht eines durch, kracht auf seine Platte, und dann zieht
// der Motor es wieder hoch. Vorher rasselt die Kette, und die Platte blinkt bernsteinfarben – wer dann noch darauf steht, ist selbst schuld. Die Brut
// zählt nicht mit.
//
// Wo sie hängen und in welchem Takt, sagt die Etage (TurmDef.gewichte).
import { rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { rasselt, wummert } from '../../klang/turm';
import { PLAYER_R } from '../common';
import type { Game } from '../game';
import type { Gewicht } from './plan';

/** So lange (s) warnt es, so lange fällt es, liegt es, fährt es hinauf */
const WARNT = 1.35,
  FAELLT = 0.28,
  LIEGT = 1.1,
  HEBT = 3.2;
const HOCH = 1.7,
  BRUT = 30,
  SELBST = 18;
const WARN: RGB = [1, 0.62, 0.14],
  STAUB: RGB = [0.34, 0.31, 0.28];
const tmpL: [number, number, number] = [1, 1, 1];

interface Ding extends Gewicht {
  t: number;
  /** Höhe seiner Unterkante */
  tief: number;
  geklirrt: boolean;
  liegt: boolean;
}

export class Gewichte {
  readonly list: Ding[];
  /** so viele von der Brut hat es erwischt (Funk, Auswertung) */
  getroffen = 0;

  constructor(
    private readonly g: Game,
    def: readonly Gewicht[],
  ) {
    this.list = def.map((w) => ({ ...w, t: -w.phase, tief: w.y - HOCH, geklirrt: false, liegt: false }));
  }

  private drin(w: Ding, x: number, z: number, r: number): boolean {
    return Math.abs(x - w.x) < w.w / 2 + r && Math.abs(z - w.z) < w.w / 2 + r;
  }

  private schlaegtAuf(w: Ding): void {
    const { g } = this;
    const v = g.volAt(w.x, w.z);
    w.liegt = true;
    for (const e of [...g.enemies]) {
      if (!g.solidFoe(e) || e.def.fly > 1.2 || !this.drin(w, e.x, e.z, e.def.radius * 0.5)) continue;
      const hp = e.hp;
      g.damage(e, BRUT * g.turm!.jaeger.mal(e, 'gewicht'), 0, 0, e.x, e.y + e.def.h * 0.8, e.z, true, true);
      if (hp > 0 && e.hp <= 0) this.getroffen++;
    }
    if (this.drin(w, g.x, g.z, PLAYER_R * 0.3)) g.hurt(SELBST, w.x, w.z, 'gewicht');
    const d = Math.hypot(g.x - w.x, g.z - w.z);
    g.shake = Math.max(g.shake, 0.9 * Math.max(0, 1 - d / 16));
    for (let i = 0; i < 34; i++) {
      const a = rand(0, 6.283),
        s = rand(1, 4.5);
      g.parts.spawn(w.x + Math.cos(a) * w.w * 0.55, rand(0.05, 0.3), w.z + Math.sin(a) * w.w * 0.55, Math.cos(a) * s, rand(0.2, 1.6), Math.sin(a) * s, rand(0.5, 1.1), i % 3 ? 0.07 : 0.03, i % 3 ? STAUB : WARN, i % 3 ? 0.4 : 8, i % 3 ? 0.1 : 1);
    }
    g.sfx.play(wummert, v);
  }

  /** Solange es unten liegt, steht es im Weg */
  private schiebt(w: Ding): void {
    const { g } = this;
    const hinaus = (o: { x: number; y: number; z: number }, r: number): void => {
      if (!this.drin(w, o.x, o.z, r)) return;
      const dx = o.x - w.x,
        dz = o.z - w.z,
        h = w.w / 2 + r;
      if (Math.abs(dx) > Math.abs(dz)) g.arena.moveStep(o, Math.sign(dx || 1) * Math.min(0.12, h - Math.abs(dx)), 0, r);
      else g.arena.moveStep(o, 0, Math.sign(dz || 1) * Math.min(0.12, h - Math.abs(dz)), r);
    };
    if (!g.dead) hinaus(g, PLAYER_R);
    for (const e of g.enemies) if (g.solidFoe(e) && e.type !== 'wraith' && e.def.fly < 1) hinaus(e, e.def.radius * 0.8);
  }

  update(dt: number): void {
    const { g } = this;
    for (const w of this.list) {
      const oben = w.y - HOCH;
      w.t += dt;
      if (w.t < 0) continue;
      const rest = w.takt - WARNT - FAELLT - LIEGT - HEBT;
      const s = w.t - rest;
      if (s < 0) w.tief = oben;
      else if (s < WARNT) {
        // (es zittert schon)
        w.tief = oben - 0.12 * (s / WARNT) + 0.03 * Math.sin(s * 70);
        if (!w.geklirrt) {
          w.geklirrt = true;
          g.sfx.play(rasselt, g.volAt(w.x, w.z));
        }
      } else if (s < WARNT + FAELLT) w.tief = oben * (1 - ((s - WARNT) / FAELLT) ** 2);
      else {
        if (!w.liegt) this.schlaegtAuf(w);
        const u = Math.max(0, s - WARNT - FAELLT - LIEGT) / HEBT;
        w.tief = oben * u * u * (3 - 2 * u);
        if (u >= 1) (w.t = 0), (w.geklirrt = w.liegt = false);
      }
      if (w.tief < 1.3 && w.liegt) this.schiebt(w);
    }
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    const { white } = r.rects;
    for (const w of this.list) {
      const d = Math.hypot(w.x - cam.x, w.z - cam.z);
      if (d > 34) continue;
      const s = w.t - (w.takt - WARNT - FAELLT - LIEGT - HEBT),
        h = w.w / 2;
      const warnt = s > 0 && s < WARNT + FAELLT;
      // die Platte: ein Rahmen aus Licht, schwach, solange nichts droht
      const k = warnt ? 0.55 + 0.45 * Math.sin(time * 26) : 0.12;
      const c: RGB = [WARN[0] * k, WARN[1] * k, WARN[2] * k];
      for (const [x0, z0, x1, z1] of [[-h, -h, h, -h + 0.09], [-h, h - 0.09, h, h], [-h, -h, -h + 0.09, h], [h - 0.09, -h, h, h]]) r.world.quad(white, [w.x + x0, 0.025, w.z + z0], [w.x + x1, 0.025, w.z + z0], [w.x + x1, 0.025, w.z + z1], [w.x + x0, 0.025, w.z + z1], 1, 1, 3, 3, WHITE3, c, 1);
      if (warnt) {
        r.add.floorDisc(w.x, 0.03, w.z, h * 1.25, WARN[0], WARN[1], WARN[2], 0.3 * k);
        r.lights.add(w.x, 0.5, w.z, 4, 0.9 * k, 0.56 * k, 0.14 * k);
      }
      const nah = Math.max(0, 1 - w.tief / (w.y - HOCH));
      r.shadows.floorDisc(w.x, 0.016, w.z, h * (1.5 - 0.3 * nah), 0, 0, 0, 0.3 + 0.5 * nah);
      const rect = r.prop('tu_gewicht', d, w.w);
      if (!rect) continue;
      r.lights.sample(w.x, w.tief + 0.8, w.z, tmpL, 0.3);
      const y0 = w.tief,
        y1 = w.tief + HOCH;
      const seite = (ax: number, az: number, bx: number, bz: number, q: number): void => r.world.wallQuad(rect, w.x + ax, w.z + az, w.x + bx, w.z + bz, y0, y1, 0, 0, rect.w, rect.h, [tmpL[0] * q, tmpL[1] * q, tmpL[2] * q]);
      seite(h, -h, -h, -h, 0.8), seite(-h, h, h, h, 1), seite(-h, -h, -h, h, 0.9), seite(h, h, h, -h, 0.7);
      for (const y of [y0, y1]) r.world.quad(white, [w.x - h, y, w.z - h], [w.x + h, y, w.z - h], [w.x + h, y, w.z + h], [w.x - h, y, w.z + h], 1, 1, 3, 3, tmpL, [0.07, 0.065, 0.065]);
      for (const o of [-0.2, 0.2]) r.world.wallQuad(white, w.x + o - 0.03, w.z, w.x + o + 0.03, w.z, y1, w.y, 1, 1, 3, 3, tmpL, [0.24, 0.24, 0.26]), r.world.wallQuad(white, w.x, w.z + o - 0.03, w.x, w.z + o + 0.03, y1, w.y, 1, 1, 3, 3, tmpL, [0.24, 0.24, 0.26]);
    }
  }
}
const WHITE3: RGB = [1, 1, 1];
