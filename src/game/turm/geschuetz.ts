// Die Selbstschussanlage der Sicherheitszentrale: Geschütze unter der Decke, die auf alles halten, was keinen Ausweis trägt. Erst sucht ihr Strahl, dann
// kommt ein kurzer Feuerstoß – man kann ihm ausweichen, sich hinter etwas stellen oder das Ding herunterschießen. Oder man stellt sich im Kontrollraum
// ans Pult: Nach ein paar Sekunden gehört die Anlage einem selbst, und sie hält auf die Brut.
//
// Wo sie hängen, sagt die Etage (TurmDef.geschuetze, TurmDef.pult); Schüsse und Explosionen meldet der Turm.
import { rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { knattert, knistert, schaltet, zielt } from '../../klang/turm';
import { SALVO } from '../ai/rattler';
import { SPARK } from '../common';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Selbstschuss } from './plan';

const WEIT = 10.5;
/** So lange (s) sucht der Strahl, ehe es feuert; so viele Schuss, in diesem Abstand; so lange muss es dann laden */
const ZIELT = 0.95,
  SCHUSS = 4,
  TAKT = 0.13,
  LAEDT = 2.4,
  /** ... auf eigener Seite (da soll es helfen, nicht die Arbeit machen) */
  LAEDT_FREUND = 1.5;
const TEMPO = 11,
  SCHADEN = 5,
  BRUT = 1.2;
const HAELT = 4;
/** So nah ans Pult, so lange (s) */
const PULT = 2.1,
  SCHALTET = 1.8;
const FEIND: RGB = [1, 0.66, 0.16],
  FREUND: RGB = [0.24, 0.9, 1];
const tmpL: [number, number, number] = [1, 1, 1];

interface Ding extends Selbstschuss {
  haelt: number;
  sperre: number;
  t: number;
  /** ab hier feuert es, so viele Schuss sind schon heraus */
  feuer: number;
  ziel: Enemy | null;
}

export class Geschuetze {
  readonly list: Ding[];
  /** sie gehören dem Spieler */
  unser = false;
  /** 0..1: so weit ist das Pult */
  pultK = 0;
  tote = 0;
  private spuren: { ax: number; ay: number; az: number; bx: number; by: number; bz: number; t: number }[] = [];

  constructor(
    private readonly g: Game,
    def: readonly Selbstschuss[],
    private readonly pult: { x: number; z: number } | undefined,
  ) {
    this.list = def.map((d, i) => ({ ...d, haelt: HAELT, sperre: 0, t: -0.4 * (i % 3), feuer: 0, ziel: null }));
  }

  schuss(ax: number, az: number, bx: number, bz: number): void {
    if (this.unser) return;
    const dx = bx - ax,
      dz = bz - az,
      l2 = dx * dx + dz * dz || 1;
    for (const d of this.list) {
      if (d.haelt <= 0 || d.sperre > 0) continue;
      const u = Math.max(0, Math.min(1, ((d.x - ax) * dx + (d.z - az) * dz) / l2));
      if (Math.hypot(ax + dx * u - d.x, az + dz * u - d.z) < 0.5) this.trifft(d, 1);
    }
  }
  druckwelle(x: number, z: number, R: number): void {
    if (!this.unser) for (const d of this.list) if (d.haelt > 0 && Math.hypot(d.x - x, d.z - z) < R) this.trifft(d, HAELT);
  }
  private trifft(d: Ding, n: number): void {
    const { g } = this;
    d.haelt -= n;
    d.sperre = 0.07;
    g.parts.burst(d.x, d.y - 0.4, d.z, d.haelt > 0 ? 7 : 40, SPARK, d.haelt > 0 ? 2.6 : 4.5, 0.6, 0.032, 7, 1, true);
    if (d.haelt > 0) return;
    this.tote++;
    g.flashes.push({ x: d.x, y: d.y - 0.5, z: d.z, radius: 5, col: FEIND, t: 0, life: 0.3, ball: 0.3 });
    g.sfx.play(knistert, g.volAt(d.x, d.z));
  }

  update(dt: number): void {
    const { g } = this;
    if (!this.list.length) return;
    for (const s of this.spuren) s.t -= dt;
    this.spuren = this.spuren.filter((s) => s.t > 0);
    if (this.pult && !this.unser) {
      const nah = !g.dead && Math.hypot(g.x - this.pult.x, g.z - this.pult.z) < PULT;
      this.pultK = Math.max(0, this.pultK + (nah ? dt / SCHALTET : -dt * 0.7));
      if (this.pultK >= 1) this.schaltet();
    }
    for (const d of this.list) {
      d.sperre -= dt;
      if (d.haelt <= 0) {
        if (Math.random() < dt * 1.2) for (let i = 0; i < 5; i++) g.parts.spawn(d.x, d.y - 0.3, d.z, rand(-0.8, 0.8), rand(-0.4, 0.4), rand(-0.8, 0.8), 0.6, 0.026, SPARK, 7, 1);
        continue;
      }
      d.t += dt;
      if (d.t < 0) continue;
      // wen sieht es?
      if (d.feuer === 0) {
        d.ziel = this.unser ? this.naechster(d) : null;
        const da = this.unser ? d.ziel !== null : !g.dead && Math.hypot(g.x - d.x, g.z - d.z) < WEIT && g.arena.los(d.x, d.z, g.x, g.z, g.arena.shot);
        if (!da) {
          d.t = Math.min(d.t, 0);
          continue;
        }
        if (d.t - dt <= 0 && !this.unser) g.sfx.play(zielt, g.volAt(d.x, d.z));
        if (d.t < (this.unser ? 0.25 : ZIELT)) continue;
        d.t = 0;
        d.feuer = 1;
      }
      if (d.t < TAKT) continue;
      d.t = 0;
      if (this.unser) this.hilft(d);
      else this.feuert(d);
      if (++d.feuer > SCHUSS) {
        d.feuer = 0;
        d.t = -(this.unser ? LAEDT_FREUND : LAEDT) - rand(0, 0.5);
      }
    }
  }

  private naechster(d: Ding): Enemy | null {
    const { g } = this;
    let best: Enemy | null = null,
      b = WEIT;
    for (const e of g.enemies) {
      const w = Math.hypot(e.x - d.x, e.z - d.z);
      if (w < b && g.solidFoe(e) && g.arena.los(d.x, d.z, e.x, e.z, g.arena.shot)) (b = w), (best = e);
    }
    return best;
  }

  private feuert(d: Ding): void {
    const { g } = this;
    const y = d.y - 0.45,
      s = rand(-0.05, 0.05),
      a = Math.atan2(g.z - d.z, g.x - d.x) + s,
      l = Math.max(0.6, Math.hypot(g.x - d.x, g.z - d.z));
    g.shots.list.push({ x: d.x + Math.cos(a) * 0.35, y, z: d.z + Math.sin(a) * 0.35, vx: Math.cos(a) * TEMPO, vy: ((g.y + 0.75 - y) / l) * TEMPO || 0.001, vz: Math.sin(a) * TEMPO, life: Math.min(2, (l + 1.2) / TEMPO), kind: SALVO, dmg: SCHADEN });
    g.sfx.play(knattert, g.volAt(d.x, d.z));
  }
  private hilft(d: Ding): void {
    const { g } = this;
    const e = d.ziel;
    if (!e || !g.solidFoe(e)) return;
    const y = e.y + e.def.fly + e.def.h * 0.55;
    this.spuren.push({ ax: d.x, ay: d.y - 0.45, az: d.z, bx: e.x, by: y, bz: e.z, t: 0.09 });
    g.damage(e, BRUT, 0, 0, e.x, y, e.z, true);
    g.sfx.play(knattert, g.volAt(d.x, d.z) * 0.6);
  }

  /** Das Pult ist durch: Ab jetzt schießen sie für ihn */
  private schaltet(): void {
    const { g } = this;
    this.unser = true;
    for (const d of this.list) (d.feuer = 0), (d.t = -0.6);
    g.sfx.play(schaltet);
    g.rings.push({ x: this.pult!.x, z: this.pult!.z, radius: 5, col: FREUND, t: 0, life: 0.6, glow: 1 });
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    const { g } = this;
    const rx = -Math.sin(cam.yaw),
      rz = Math.cos(cam.yaw);
    const c = this.unser ? FREUND : FEIND;
    for (const s of this.spuren) r.add.beam(s.ax, s.ay, s.az, s.bx, s.by, s.bz, cam.x, cam.y, cam.z, 0.028, FREUND[0], FREUND[1], FREUND[2], 0.9);
    for (const d of this.list) {
      const w = Math.hypot(d.x - cam.x, d.z - cam.z);
      if (w > 30) continue;
      const lebt = d.haelt > 0;
      const rect = r.prop(lebt ? 'tu_geschuetz' : 'tu_geschuetz_aus', w, 0.9);
      if (!rect) continue;
      r.lights.sample(d.x, d.y - 0.5, d.z, tmpL, 0.34);
      const h = (0.9 * rect.h) / rect.w;
      r.world.billboard(rect, rx, rz, d.x, d.y - h, d.z, 0.9, h, tmpL);
      if (!lebt) continue;
      const k = 0.7 + 0.3 * Math.sin(time * 5 + d.x);
      r.add.disc(rx, rz, d.x - Math.cos(cam.yaw) * 0.12, d.y - 0.47, d.z - Math.sin(cam.yaw) * 0.12, 0.2, c[0], c[1], c[2], k);
      r.lights.add(d.x, d.y - 0.7, d.z, 3, c[0] * 0.4 * k, c[1] * 0.4 * k, c[2] * 0.4 * k);
      // der Strahl, der sucht
      if (this.unser || g.dead || (d.feuer === 0 && d.t <= 0)) continue;
      const q = d.feuer ? 1 : Math.min(1, d.t / ZIELT);
      r.add.beam(d.x, d.y - 0.47, d.z, g.x, g.y + 0.62, g.z, cam.x, cam.y, cam.z, 0.012 + 0.02 * q, c[0], c[1], c[2], 0.16 + 0.5 * q * (0.6 + 0.4 * Math.sin(time * 40)));
    }
    if (!this.pult) return;
    const { x, z } = this.pult;
    if (Math.hypot(x - cam.x, z - cam.z) > 26) return;
    const k = this.unser ? 1 : 0.5 + 0.5 * Math.sin(time * 3);
    r.add.floorDisc(x, 0.03, z, PULT * 0.9, c[0], c[1], c[2], this.unser ? 0.08 : 0.1 + 0.08 * k);
    if (this.pultK > 0 && !this.unser) r.add.floorDisc(x, 0.035, z, PULT * 0.9 * Math.min(1, this.pultK), FREUND[0], FREUND[1], FREUND[2], 0.2);
    r.lights.add(x, 1.2, z, 4.4, c[0] * 0.6 * k, c[1] * 0.6 * k, c[2] * 0.6 * k);
  }
}
