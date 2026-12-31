// Explosionsgeschosse der Flinte: statt neun Kugeln ein einziges, das so weit genau trifft, wie man sieht. Es schlägt ein, bleibt stecken und wirft den,
// in dem es steckt, zurück; einen Augenblick später geht es hoch – mitten unter denen, die hinter ihm standen. Steckt es in der Mauer, dann eben dort.
//
// Schwächer als eine Granate (granaten.ts) oder gar eine Rakete (raketen.ts), dafür ohne Bogen und ohne Flug: abdrücken, stecken, knallen.
// Von außen: das Arsenal feuert (fire) und rückt sie weiter (update), Rules ruft lights und draw.
import { clamp } from '../../core/util';
import type { LightSet, Renderer, RGB } from '../../gfx/renderer';
import * as klang from '../../klang/arsenal';
import { away } from '../common';
import type { Enemy, V3 } from '../entities';
import type { Game } from '../game';
import { rundum } from './flug';

/** So lange (s) steckt es; so viel der Ladung richtet schon der Einschlag an, und so hart ist er */
const ZUENDET = 0.2,
  EINSCHLAG = 0.3,
  WUCHT = 1.8;
/** So weit reicht der Knall. Wer daneben steht, bekommt höchstens DRUCK der Ladung, bis KERN ganz, am Rand noch RAND davon; so stark wirft es sie zurück */
const WEITE = 1.9,
  DRUCK = 0.5,
  KERN = 0.7,
  RAND = 0.35,
  WURF = 4.6;
const GLUT: RGB = [1, 0.62, 0.16];

interface Satz {
  /** in wem es steckt (null: in der Mauer), und wo */
  an: Enemy | null;
  x: number;
  y: number;
  z: number;
  ox: number;
  oy: number;
  oz: number;
  dx: number;
  dz: number;
  t: number;
  dmg: number;
}

export class Sprengsaetze {
  list: Satz[] = [];

  constructor(private readonly g: Game) {}

  /** Eines in Richtung a, aus der Mündung (im Kameraraum) */
  fire(a: number, mz: V3, dmg: number): void {
    const { g } = this;
    const an = g.gun.ray(a, GLUT, null, mz, false, dmg * EINSCHLAG, 40, WUCHT);
    const t = g.tracers[g.tracers.length - 1];
    t.band = 1;
    t.w = 0.032;
    t.life += 0.06;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    // (in der Mauer steckt nur die Spitze, sonst reichte der Knall nicht heraus)
    const vor = an ? 0 : 0.18;
    const x = t.bx - dx * vor,
      z = t.bz - dz * vor;
    this.list.push({ an, x, y: t.by, z, ox: an ? x - an.x : 0, oy: an ? t.by - an.y : 0, oz: an ? z - an.z : 0, dx, dz, t: 0, dmg });
    g.sfx.play(klang.steckt, g.volAt(x, z));
  }

  /** Einmal je Bild */
  update(dt: number): void {
    if (!this.list.length) return;
    for (const s of this.list) {
      s.t += dt;
      // (es fliegt mit ihm mit; ist er schon fort, bleibt es, wo er zuletzt war)
      if (s.an && !s.an.gone) {
        s.x = s.an.x + s.ox;
        s.y = s.an.y + s.oy;
        s.z = s.an.z + s.oz;
      }
      if (s.t >= ZUENDET) this.knallt(s);
    }
    this.list = this.list.filter((s) => s.t < ZUENDET);
  }

  private knallt({ an, x, y, z, dx, dz, dmg }: Satz): void {
    const { g } = this;
    if (an && !an.gone) this.trifft(an, dmg, dx, dz, x, y, z);
    rundum(g, x, y, z, WEITE, 2.2, (e, ex, ez, d, cy) => {
      if (e === an) return;
      const k = 1 - (1 - RAND) * clamp((d - e.def.radius - KERN) / (WEITE - KERN), 0, 1);
      this.trifft(e, dmg * DRUCK * k, ex, ez, e.x, cy, e.z);
    });
    if (g.shots.list.length) g.gun.quell(x, z, WEITE);
    g.rules.arsenal?.granaten.steckAn(x, z, WEITE);

    const dp = Math.hypot(g.x - x, g.z - z);
    const gross = clamp(0.4 + dp * 0.16, 0.5, 1);
    g.fumes.blast(x, y, z, WEITE * 0.95 * gross, false);
    g.parts.burst(x, y, z, 22, GLUT, 6.5, 0.5, 0.028, 3, 1, true);
    g.parts.burst(x, y, z, 8, [1, 0.95, 0.75], 4, 0.35, 0.026, 2.5, 1, true);
    g.flashes.push({ x, y: y + 0.1, z, radius: 6, col: [1, 0.68, 0.26], t: 0, life: 0.28, ball: 0.24 * gross, far: 1.4 });
    g.rings.push({ x, z, radius: WEITE, col: [0.36, 0.2, 0.07], t: 0, life: 0.26, glow: 0 });
    g.sootMark(x, z, 1.1, [0.2, 0.1, 0.05]);
    g.shake = Math.min(1.8, g.shake + 0.55 / (1 + dp * 0.25));
    g.feel.blast(x, z, 0.5);
    g.sfx.play(klang.platzt, 1 / (1 + dp * 0.06));
  }

  private trifft(e: Enemy, dmg: number, dx: number, dz: number, x: number, y: number, z: number): void {
    const { g } = this;
    if (e.type !== 'lord') {
      const p = WURF * (0.3 + 0.7 * Math.min(1, e.def.knock / 3.2));
      e.kx += dx * p;
      e.kz += dz * p;
    }
    g.marauder.spark(e);
    g.damage(e, dmg, 0, 0, x, y, z, true, true);
  }

  lights(L: LightSet): void {
    for (const { x, y, z, t } of this.list) {
      const k = 0.5 + 1.2 * (t / ZUENDET);
      L.add(x, y, z, 2.6, GLUT[0] * k, GLUT[1] * k, GLUT[2] * k);
    }
  }

  /** Es glimmt und zischt, immer heller */
  draw(r: Renderer, rx: number, rz: number): void {
    const { g } = this;
    for (const { x, y, z, dx, dz, t } of this.list) {
      const k = t / ZUENDET,
        nah = 0.4 + 0.6 * away(Math.hypot(x - g.x, z - g.z));
      // (ein Stück vor ihm, sonst steckte das Licht in seinem Bild)
      const px = x - dx * 0.3,
        pz = z - dz * 0.3;
      r.add.disc(rx, rz, px, y, pz, 0.12 + 0.2 * k, GLUT[0], GLUT[1], GLUT[2], (0.5 + 0.4 * k) * nah);
      r.add.disc(rx, rz, px, y, pz, 0.05 + 0.05 * k, 1, 0.95, 0.8, 0.9);
      if (Math.random() < 0.6) g.parts.spawn(px, y, pz, -dx * 1.6 + (Math.random() - 0.5) * 2, 0.6 + Math.random() * 1.6, -dz * 1.6 + (Math.random() - 0.5) * 2, 0.2, 0.018, GLUT, 6, 1, true);
    }
  }
}
