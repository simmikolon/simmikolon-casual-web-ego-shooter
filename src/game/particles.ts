// Pixel-Partikel: Blutspritzer, Funken, Hülsen. Flaches Struct-of-Arrays, kein GC.
// Ein Funke (streak) zieht einen Strich hinter sich her, so lang, wie er schnell ist; alles andere ist ein Quadrat.
import type { RGB, SpriteBatch } from '../gfx/renderer';

const MAX = 1400;

export class Particles {
  n = 0;
  private x = new Float32Array(MAX);
  private y = new Float32Array(MAX);
  private z = new Float32Array(MAX);
  private vx = new Float32Array(MAX);
  private vy = new Float32Array(MAX);
  private vz = new Float32Array(MAX);
  private life = new Float32Array(MAX);
  private max = new Float32Array(MAX);
  private size = new Float32Array(MAX);
  private r = new Float32Array(MAX);
  private g = new Float32Array(MAX);
  private b = new Float32Array(MAX);
  private grav = new Float32Array(MAX);
  private glow = new Float32Array(MAX);
  private streak = new Uint8Array(MAX);
  /** Höhe des Bodens je Ort, auf dem Partikel liegen bleiben (null = überall null) */
  ground: ((x: number, z: number) => number) | null = null;

  clear(): void {
    this.n = 0;
  }

  spawn(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    size: number,
    col: RGB,
    grav = 9,
    glow = 1,
    streak = false,
  ): void {
    // voll? dann das älteste überschreiben
    const i = this.n < MAX ? this.n++ : Math.floor(Math.random() * MAX);
    this.x[i] = x;
    this.y[i] = y;
    this.z[i] = z;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.vz[i] = vz;
    this.life[i] = life;
    this.max[i] = life;
    this.size[i] = size;
    this.r[i] = col[0];
    this.g[i] = col[1];
    this.b[i] = col[2];
    this.grav[i] = grav;
    this.glow[i] = glow;
    this.streak[i] = streak ? 1 : 0;
  }

  /** Kugelförmiger Schwall. */
  burst(x: number, y: number, z: number, count: number, col: RGB, speed: number, life: number, size: number, up = 2, glow = 1, streak = false): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * 6.283;
      const s = speed * (0.25 + Math.random() * 0.75);
      const v = 0.6 + Math.random() * 0.8;
      // leichte Farbvariation, damit es nicht flach wirkt
      const k = 0.7 + Math.random() * 0.5;
      this.spawn(
        x,
        y,
        z,
        Math.cos(a) * s,
        (Math.random() - 0.25) * speed * 0.8 + up,
        Math.sin(a) * s,
        life * v,
        size * (0.6 + Math.random() * 0.8),
        [col[0] * k, col[1] * k, col[2] * k],
        9,
        glow,
        streak,
      );
    }
  }

  update(dt: number): void {
    let i = 0;
    while (i < this.n) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        // mit dem letzten tauschen
        const l = --this.n;
        this.x[i] = this.x[l];
        this.y[i] = this.y[l];
        this.z[i] = this.z[l];
        this.vx[i] = this.vx[l];
        this.vy[i] = this.vy[l];
        this.vz[i] = this.vz[l];
        this.life[i] = this.life[l];
        this.max[i] = this.max[l];
        this.size[i] = this.size[l];
        this.r[i] = this.r[l];
        this.g[i] = this.g[l];
        this.b[i] = this.b[l];
        this.grav[i] = this.grav[l];
        this.glow[i] = this.glow[l];
        this.streak[i] = this.streak[l];
        continue;
      }
      this.vy[i] -= this.grav[i] * dt;
      this.x[i] += this.vx[i] * dt;
      this.y[i] += this.vy[i] * dt;
      this.z[i] += this.vz[i] * dt;
      const floor = this.size[i] * 0.5 + (this.ground && this.grav[i] > 0 ? this.ground(this.x[i], this.z[i]) : 0);
      if (this.y[i] < floor && this.grav[i] > 0) {
        this.y[i] = floor;
        if (this.vy[i] < -1.2) this.vy[i] = -this.vy[i] * 0.35;
        else this.vy[i] = 0;
        this.vx[i] *= 0.55;
        this.vz[i] *= 0.55;
      }
      i++;
    }
  }

  /** Alles, was in R Schritt Umkreis fliegt oder liegt, stürzt auf (x,y,z) zu und kreist dabei (`dreh`: so herum); was ankommt, ist fort */
  zieh(x: number, y: number, z: number, R: number, stark: number, dt: number, dreh: number): void {
    for (let i = 0; i < this.n; i++) {
      const dx = x - this.x[i],
        dy = y - this.y[i],
        dz = z - this.z[i];
      const d = Math.hypot(dx, dy, dz);
      if (d > R) continue;
      if (d < 0.3) {
        this.life[i] = Math.min(this.life[i], 0.02);
        continue;
      }
      const a = (stark * (1.15 - d / R) * dt) / d;
      this.vx[i] += (dx - dz * 0.4 * dreh) * a;
      this.vy[i] += dy * a + this.grav[i] * dt * 0.8;
      this.vz[i] += (dz + dx * 0.4 * dreh) * a;
    }
  }

  draw(batch: SpriteBatch, rx: number, rz: number, camX: number, camZ: number): void {
    const white = batch.rects.white;
    const tint: [number, number, number] = [0, 0, 0];
    const L: RGB = [1, 1, 1];
    for (let i = 0; i < this.n; i++) {
      const f = this.life[i] / this.max[i];
      // am Ende verglühen
      const k = f < 0.3 ? f / 0.3 : 1;
      tint[0] = this.r[i] * k;
      tint[1] = this.g[i] * k;
      tint[2] = this.b[i] * k;
      // direkt vor der Linse würden Partikel zu riesigen Klötzen – dort schrumpfen
      const near = Math.hypot(this.x[i] - camX, this.z[i] - camZ);
      const s = this.size[i] * (near < 2.2 ? Math.max(0.12, near / 2.2) : 1);
      if (this.streak[i]) {
        // in der Bildebene: vorn der helle Kopf, dahinter der Schweif, halb so breit und dunkler
        const u = this.vx[i] * rx + this.vz[i] * rz,
          v = this.vy[i],
          l = Math.hypot(u, v);
        if (l > 0.7) {
          const w = (s * 0.5) / l,
            long = Math.min(0.24, l * 0.034) * Math.min(1, near / 2.2);
          const x = this.x[i],
            y = this.y[i],
            z = this.z[i];
          const strip = (from: number, to: number, k0: number): void => {
            const at = (d: number, e: number): [number, number, number] => {
              const q = (-u / l) * d - v * w * e,
                h = (-v / l) * d + u * w * e;
              return [x + rx * q, y + h, z + rz * q];
            };
            const e = k0 < 1 ? 0.6 : 0.85;
            batch.quad(white, at(from, e), at(to, e), at(to, -e), at(from, -e), 1, 1, 3, 3, L, [tint[0] * k0, tint[1] * k0, tint[2] * k0], this.glow[i] * k);
          };
          strip(long * 0.35, long, 0.55);
          strip(0, long * 0.35 + s * 0.2, 1);
          continue;
        }
      }
      batch.billboard(white, rx, rz, this.x[i], this.y[i] - s * 0.5, this.z[i], s, s, L, tint, 1, 0, this.glow[i] * k);
    }
  }
}
