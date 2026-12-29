// Nach dem Regen: was im Klosterhof lebt und tropft, ohne mitzukämpfen. Raben, die auf Mauern, Gräbern und Standbildern
// hocken und auffliegen, wenn ihnen jemand zu nahe kommt oder neben ihnen etwas zerplatzt; Ringe im Wasser, wo Spieler
// und Brut durch eine Pfütze laufen.
//
// Die Arena nennt dafür `ravens` (Plätze, auf denen sie sitzen dürfen) und `wet` (wo Wasser steht). Nichts davon
// beeinflusst den Kampf. Scene ruft update() und draw().
import type { Game } from '../game';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { clamp, lerp, rand } from '../../core/util';
import { WHITE } from '../common';

const tmpL: [number, number, number] = [1, 1, 1];

/** So nah lassen Raben den Spieler heran (stürmt er, fliegen sie früher auf) – und so nah ein Monster */
const SCARE = 3.4,
  SCARE_RUN = 5,
  SCARE_FOE = 1.7,
  SCARE_BLAST = 7;
/** Flug: Schritte je Sekunde, wie hoch der Bogen über den höheren der beiden Plätze steigt – mindestens über die Dächer */
const SPEED = 6.2,
  RISE = 1.6,
  LOFT = 2.6;
/** weiter weg zeichnet und bewegt sich nichts */
const FAR = 40;
/** Ringe im Wasser: Schrittlänge, Lebensdauer, Weite, Höchstzahl */
const STRIDE = 0.55,
  RING_LIFE = 1.1,
  RING_R = 0.72,
  RING_MAX = 40;
const RING_COL: RGB = [0.42, 0.55, 0.85];
const FEATHER: RGB = [0.1, 0.09, 0.15];

interface Raven {
  /** Platz, auf dem er sitzt oder zu dem er fliegt */
  perch: number;
  x: number;
  y: number;
  z: number;
  /** Abflug: Ort, Zeit seither, Dauer (0 = sitzt) */
  fx: number;
  fy: number;
  fz: number;
  t: number;
  dur: number;
  /** sitzend: Bild (0 = ruht, 1 = pickt, 2 = sieht sich um) und wie lange noch */
  pose: number;
  hold: number;
  left: boolean;
  phase: number;
}
interface Ripple {
  x: number;
  z: number;
  t: number;
  size: number;
}

export class Yard {
  private ravens: Raven[] = [];
  private ripples: Ripple[] = [];
  private lastX = 0;
  private lastZ = 0;
  private wadeT = 0;
  private cawT = 6;

  constructor(private readonly g: Game) {}

  init(): void {
    const P = this.g.arena.def.ravens ?? [];
    // auf jedem zweiten Platz sitzt einer: so findet jeder, der auffliegt, einen freien
    for (let i = 0; i < P.length; i += 2) {
      const [x, y, z] = P[i];
      this.ravens.push({ perch: i, x, y, z, fx: x, fy: y, fz: z, t: 0, dur: 0, pose: i % 3, hold: 1 + (i % 5), left: i % 4 === 0, phase: i * 1.7 });
    }
  }

  update(dt: number): void {
    if (this.ravens.length) this.updateRavens(dt);
    if (this.g.arena.def.wet) this.updateRipples(dt);
  }

  private updateRavens(dt: number): void {
    const g = this.g;
    const P = g.arena.def.ravens!;
    this.cawT -= dt;
    for (const c of this.ravens) {
      if (c.dur > 0) {
        c.t += dt;
        const k = Math.min(1, c.t / c.dur);
        const [tx, ty, tz] = P[c.perch];
        // erst steil hinauf, dann fort, zum Schluss lang ausgleiten: über alles hinweg, was zwischen den Plätzen steht
        const q = k * k * (3 - 2 * k);
        c.x = lerp(c.fx, tx, q);
        c.z = lerp(c.fz, tz, q);
        const up = Math.max(c.fy, ty, LOFT) + RISE;
        c.y = k < 0.35 ? lerp(c.fy, up, Math.sin((k / 0.35) * 1.571)) : lerp(up, ty, ((k - 0.35) / 0.65) ** 1.7);
        if (k >= 1) {
          c.dur = 0;
          c.pose = 0;
          c.hold = rand(1, 3);
        }
        continue;
      }
      const d = Math.hypot(c.x - g.x, c.z - g.z);
      if (d > FAR) continue;
      let scare = !g.dead && d < (Math.hypot(g.pvx, g.pvz) > 4 ? SCARE_RUN : SCARE);
      if (!scare) for (const e of g.enemies) if (Math.abs(e.x - c.x) + Math.abs(e.z - c.z) < SCARE_FOE) scare = true;
      if (!scare) for (const f of g.flashes) if (f.t < 0.1 && f.ball > 0 && Math.hypot(f.x - c.x, f.z - c.z) < SCARE_BLAST) scare = true;
      if (scare) {
        this.fly(c, d);
        continue;
      }
      c.hold -= dt;
      if (c.hold <= 0) {
        c.pose = c.pose ? 0 : Math.random() < 0.6 ? 2 : 1;
        c.hold = c.pose === 1 ? rand(0.2, 0.5) : rand(0.8, 3.5);
        if (Math.random() < 0.15) c.left = !c.left;
      }
      // hin und wieder krächzt einer
      if (this.cawT <= 0 && d < 16) {
        this.cawT = rand(9, 20);
        g.sfx.caw(clamp(0.8 - d / 22, 0, 0.6));
      }
    }
  }

  /** Auf und davon: zu einem freien Platz, der nicht neben dem Spieler liegt */
  private fly(c: Raven, d: number): void {
    const g = this.g;
    const P = g.arena.def.ravens!;
    let best = -1,
      score = Infinity;
    for (let i = 0; i < P.length; i++) {
      if (this.ravens.some((o) => o.perch === i)) continue;
      if (Math.hypot(P[i][0] - g.x, P[i][2] - g.z) < 7) continue;
      const s = Math.hypot(P[i][0] - c.x, P[i][2] - c.z) + Math.random() * 9;
      if (s < score) {
        score = s;
        best = i;
      }
    }
    if (best < 0) return;
    const [tx, , tz] = P[best];
    c.fx = c.x;
    c.fy = c.y;
    c.fz = c.z;
    c.perch = best;
    c.t = 0;
    c.dur = Math.max(1.2, Math.hypot(tx - c.x, tz - c.z) / SPEED);
    for (let i = 0; i < 4; i++) g.parts.spawn(c.x, c.y + 0.3, c.z, rand(-0.7, 0.7), rand(0.3, 1.2), rand(-0.7, 0.7), rand(0.7, 1.3), 0.035, FEATHER, 1.4, 0);
    g.sfx.caw(clamp(1.1 - d / 15, 0, 1));
  }

  private updateRipples(dt: number): void {
    const g = this.g;
    const wet = g.arena.def.wet!;
    for (const r of this.ripples) r.t += dt;
    while (this.ripples.length && this.ripples[0].t > RING_LIFE) this.ripples.shift();
    const dx = g.x - this.lastX,
      dz = g.z - this.lastZ;
    if (dx * dx + dz * dz >= STRIDE * STRIDE) {
      this.lastX = g.x;
      this.lastZ = g.z;
      if (!g.dead && g.vy === 0 && this.ankle(g.x, g.z, g.y)) {
        this.ring(g.x, g.z, 1);
        this.wadeT -= 1;
        if (this.wadeT <= 0) {
          this.wadeT = 3;
          g.sfx.wade();
        }
      }
    }
    // auch die Brut lässt Ringe zurück – aber nur, wo man es sieht
    for (const e of g.enemies) {
      if (Math.random() > dt * 4 || Math.hypot(e.x - g.x, e.z - g.z) > 16) continue;
      if (this.ankle(e.x, e.z, e.y)) this.ring(e.x, e.z, 1.3);
    }
  }

  private ankle(x: number, z: number, y: number): boolean {
    return y - this.g.arena.groundAt(x, z) < 0.1 && this.g.arena.def.wet!(x, z);
  }

  private ring(x: number, z: number, size: number): void {
    if (this.ripples.length >= RING_MAX) this.ripples.shift();
    this.ripples.push({ x, z, t: 0, size });
  }

  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const g = this.g;
    const L = r.lights;
    for (const c of this.ravens) {
      if ((c.x - cam.x) ** 2 + (c.z - cam.z) ** 2 > FAR * FAR) continue;
      const fly = c.dur > 0;
      let name = 'kh_rabe' + c.pose,
        left = c.left;
      if (fly) {
        // zum Schluss segelt er mit ausgebreiteten Schwingen herab
        const k = c.t / c.dur;
        name = 'kh_rabe' + (k > 0.72 && k < 0.93 ? 4 : 3 + ([0, 1, 2, 1][Math.floor(time * 13 + c.phase) & 3] ?? 0));
        const [tx, , tz] = g.arena.def.ravens![c.perch];
        left = (tx - c.fx) * rx + (tz - c.fz) * rz < 0;
      }
      const rect = r.prop(name, Math.hypot(c.x - cam.x, c.z - cam.z));
      if (!rect) continue;
      const u = rect.ppu ?? 32;
      const w = rect.w / u,
        h = rect.h / u;
      L.sample(c.x, c.y + 0.3, c.z, tmpL, 0.45);
      r.world.billboard(rect, rx, rz, c.x, c.y - (fly ? 0.2 : 0), c.z, w, h, tmpL, WHITE, 1, 0, 0, left);
    }
    for (const q of this.ripples) {
      const k = q.t / RING_LIFE;
      const y = g.arena.groundAt(q.x, q.z) + 0.02;
      const a = (1 - k) * (1 - k) * 0.5;
      r.add.ring(q.x, y, q.z, (0.12 + (RING_R - 0.12) * k) * q.size, RING_COL[0], RING_COL[1], RING_COL[2], a);
      if (k > 0.25) r.add.ring(q.x, y, q.z, (0.12 + (RING_R - 0.12) * (k - 0.25)) * q.size, RING_COL[0], RING_COL[1], RING_COL[2], a * 0.6);
    }
  }
}
