// Der Kern BLEI im Relikt (relic.ts): Kugeln statt Zauberei. Jede ist schwach, aber sie trifft sofort und genau dorthin, wohin man zielt,
// auch weit weg – und es kommen viele. Hier steht, was nur er hat:
//
//   Tempo      ein Lauf hämmert, zwei hämmern im Wechsel, und das Bündel aus dreien (erwacht aus vieren) muss erst in Fahrt kommen (spin)
//   Leuchtspur jede Kugel zieht ein Band aus Licht, jede vierte ein langes, das noch einen Augenblick in der Luft steht
//   Hornstoß   ist der Stier erwacht (Stufe IV), stößt jede lange durch die ganze Reihe und wirft zurück, wen sie trifft
//   Querschläger   was an der Mauer landet, springt oft weiter und steigt in den Himmel; das sieht und hört man nur, Schaden macht es keinen
//   Hülsen     fliegen heraus und bleiben liegen (casings.ts)
//
// Gezeichnet werden die Bänder in draw/effects.ts (Tracer.band).
import { clamp, rand } from '../../core/util';
import type { RGB } from '../../gfx/renderer';
import { ricochet, spinUp } from '../../klang/relikt';
import type { Enemy, V3 } from '../entities';
import type { Game } from '../game';
import { Casings } from './casings';
import { IMPACT } from './gun';

/** Pause zwischen zwei Kugeln (s) je Stufe, solange es kalt ist (Rausch und Blätter treiben es an: Relic.beat), und so viel vom Schaden trägt dann jede */
const PACE = [0.19, 0.135, 0.104, 0.11] as const,
  SHARE = [1, 0.84, 0.74, 0.7] as const;
/** Der Hornstoß: so viel mehr Schaden, so viel mehr Wucht */
const GORE = 1.5,
  GORE_KICK = 2.4;
/** Das Bündel: mit dieser Pause fängt es an, so lange (s) braucht es bis zur vollen Fahrt und wieder zurück */
const SLOW = 0.23,
  SPIN_UP = 0.6,
  SPIN_DOWN = 1.1;
/** Bilder je Sekunde, in denen es sich in voller Fahrt dreht */
const SPIN_RATE = 26;
/** So viele Bilder sind es von einem Lauf oben bis zum nächsten; langsamer als so (Teil der vollen Fahrt) rastet es ein */
const PICS = 4,
  SETTLE = 0.3;
/** Streuung (Bogenmaß): die erste Kugel sitzt, im Dauerfeuer wandern sie auseinander */
const SPREAD = 0.007,
  SPREAD_HOT = 0.02,
  /** so lange (s) dauert das */
  HEAT_UP = 1.4;
/** Jede wievielte zieht das lange Band */
const LONG = 4;
/** So oft springt eine von der Mauer ab, und so weit fliegt sie dann noch */
const BOUNCE = 0.45,
  BOUNCE_FAR = [5, 15] as const;
/** Pulver brennt gelb, egal welche Farbe die Spur hat */
export const POWDER: RGB = [1, 0.76, 0.4];

export class Lead {
  /** Hülsen in der Luft und am Boden */
  readonly cases: Casings;
  /** 0..1: so schnell dreht sich das Bündel, und das wievielte seiner Bilder man gerade sieht */
  spin = 0;
  turned = 0;
  /** 0..1: so lange hält er schon drauf */
  private hot = 0;
  private count = 0;
  private quiet = 0;

  constructor(private readonly g: Game) {
    this.cases = new Casings(g);
  }

  /** Pause bis zur nächsten Kugel (s) */
  pace(stufe: number): number {
    return stufe < 3 ? PACE[stufe - 1] : SLOW + (PACE[stufe - 1] - SLOW) * this.spin;
  }

  /** `on`: er schießt gerade damit */
  update(dt: number, on: boolean, stufe: number): void {
    if (on && stufe > 2 && this.spin < 0.05) this.g.sfx.play(spinUp);
    this.spin = clamp(this.spin + (on && stufe > 2 ? dt / SPIN_UP : -dt / SPIN_DOWN), 0, 1);
    const before = this.turned;
    this.turned += dt * SPIN_RATE * this.spin;
    // (läuft es aus, rastet es mit einem Lauf genau oben ein: Schief stehen geblieben sähe es verbogen aus)
    if (!on && this.spin < SETTLE) {
      const stop = Math.ceil(before / PICS) * PICS;
      this.turned = Math.min(stop, Math.max(this.turned, before + dt * SPIN_RATE * SETTLE));
    }
    this.hot = clamp(this.hot + (on ? dt / HEAT_UP : -dt * 3), 0, 1);
  }

  settle(dt: number): void {
    this.quiet = Math.max(0, this.quiet - dt);
    this.cases.update(dt);
  }

  /** Eine Kugel in Richtung a. `through`: sie durchschlägt die ganze Reihe; sonst ab der dritten Stufe noch einen dahinter */
  bullet(a: number, muzzle: V3, dmg: number, stufe: number, through: boolean, col: RGB): Enemy | null {
    const { g } = this;
    const off = rand(-1, 1) * (SPREAD + SPREAD_HOT * this.hot);
    const long = ++this.count % LONG === 0,
      gore = long && stufe > 3;
    const hit = g.gun.ray(a + off, col, null, muzzle, through || stufe > 2, dmg * SHARE[stufe - 1] * (gore ? GORE : 1), 40, gore ? GORE_KICK : 0.35, IMPACT, through || gore);
    const t = g.tracers[g.tracers.length - 1];
    t.band = long ? 2 : 1;
    t.life = (long ? 0.34 : 0.13) + Math.hypot(t.bx - t.ax, t.bz - t.az) * 0.004;
    t.w = gore ? 0.06 : through ? 0.04 : 0.03;
    if (!hit && Math.random() < BOUNCE) this.bounce(t.bx, t.by, t.bz, Math.cos(a + off), Math.sin(a + off), col);
    return hit;
  }

  /** Von der Mauer ab: an der Achse gespiegelt, an der sie steht, dazu ein wenig nach oben */
  private bounce(x: number, y: number, z: number, dx: number, dz: number, col: RGB): void {
    const { g } = this;
    const A = g.arena;
    if (Math.hypot(x - g.x, z - g.z) > 34) return;
    const alongX = A.isSolid(x + dx * 0.3, z - dz * 0.1),
      alongZ = A.isSolid(x - dx * 0.1, z + dz * 0.3);
    let vx = alongX || !alongZ ? -dx : dx,
      vz = alongZ || !alongX ? -dz : dz;
    const w = rand(-0.9, 0.9);
    [vx, vz] = [vx * Math.cos(w) - vz * Math.sin(w), vx * Math.sin(w) + vz * Math.cos(w)];
    const far = Math.min(rand(...BOUNCE_FAR), A.ray(x + vx * 0.1, z + vz * 0.1, vx, vz, BOUNCE_FAR[1], A.shot));
    if (far < 0.6) return;
    g.tracers.push({ ax: x, ay: y, az: z, bx: x + vx * far, by: y + far * rand(0.15, 0.9), bz: z + vz * far, t: -0.05, life: 0.42 + far * 0.02, col, w: 0.022, band: 2 });
    if (this.quiet > 0) return;
    this.quiet = 0.16;
    g.sfx.play(ricochet, g.volAt(x, z));
  }

  /** Eine Hülse springt heraus: rechts aus der rechten, links aus der linken. Das Bündel wirft so viele, dass man nur jede zweite sieht. */
  eject(side: 0 | 1 | -1, stufe: number): void {
    if (stufe > 2 && this.count & 1) return;
    this.cases.eject([side * 12.5 + (side < 0 ? -3 : 3), side ? -11 : -10.5, 46], 'small', side < 0 ? -1.3 : 1.3);
  }
}
