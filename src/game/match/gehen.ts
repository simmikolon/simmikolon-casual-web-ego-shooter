// Wohin ein Söldner die Füße setzt, damit er nicht gegen Wände läuft: Ehe er losgeht, tastet er ab, wie viel Platz er in jeder Richtung hat. Ist dort,
// wo er hinwill, eine Mauer, nimmt er die Richtung, die dem am nächsten kommt und ins Freie führt – auch aus einer Ecke heraus, am Gegner vorbei.
import type { Arena } from '../arena';
import type { Enemy } from '../entities';

/** So weit (Schritt) tastet er, in so kleinen Schritten, in so viele Richtungen */
const WEIT = 2.6,
  TRITT = 0.4,
  RUND = 16;
/** Weniger Platz als das ist keiner; so viel zählt Platz gegen die Richtung, in die er will, und so gern bleibt er bei der, die er schon hat */
const ENG = 0.6,
  PLATZ = 0.7,
  TREU = 0.35;
/** So oft (s) überlegt er neu */
const DENKT = 0.14;

export class Fuesse {
  private x = 0;
  private z = 0;
  private t = 0;

  /** Kann er dort stehen? */
  frei(A: Arena, x: number, z: number, e: Enemy): boolean {
    return !A.collides(x, z, 0.3) && !A.inPit(x, z) && A.groundAt(x, z) > e.y - 1.4;
  }

  /** So weit (bis WEIT) kommt er in dieser Richtung (Einheitsvektor) */
  platz(A: Arena, e: Enemy, dx: number, dz: number): number {
    let s = 0;
    for (let k = TRITT; k <= WEIT; k += TRITT) {
      const x = e.x + dx * k,
        z = e.z + dz * k;
      // (eine Stufe, die zu hoch ist, hält ihn so gut auf wie eine Mauer)
      if (!this.frei(A, x, z, e) || !A.losWalk(e.x, e.z, x, z)) break;
      s = k;
    }
    return s;
  }

  /** Er will nach (wx, wz). Schreibt nach `out`, wohin er geht; 0: Hier ist rundum zu, er bleibt stehen */
  waehlt(A: Arena, e: Enemy, wx: number, wz: number, dt: number, out: { x: number; z: number }): void {
    const l = Math.hypot(wx, wz);
    if (l < 0.05) {
      this.t = 0;
      out.x = out.z = 0;
      return;
    }
    wx /= l;
    wz /= l;
    if ((this.t -= dt) <= 0 || !this.frei(A, e.x + this.x * TRITT, e.z + this.z * TRITT, e)) {
      this.t = DENKT;
      const ax = this.x,
        az = this.z;
      let bw = -Infinity;
      this.x = this.z = 0;
      const a0 = Math.atan2(wz, wx);
      for (let i = 0; i < RUND; i++) {
        const a = a0 + (i * 2 * Math.PI) / RUND,
          dx = Math.cos(a),
          dz = Math.sin(a),
          s = this.platz(A, e, dx, dz);
        if (s < ENG) continue;
        const w = dx * wx + dz * wz + (PLATZ * s) / WEIT + TREU * (dx * ax + dz * az);
        if (w > bw) {
          bw = w;
          this.x = dx;
          this.z = dz;
        }
      }
    }
    out.x = this.x;
    out.z = this.z;
  }

  /** Er hängt fest: eine zufällige Richtung, in der es weitergeht (Bogenmaß) */
  irgendwohin(A: Arena, e: Enemy): number {
    let best = Math.random() * 2 * Math.PI,
      bw = -1;
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * 2 * Math.PI,
        w = this.platz(A, e, Math.cos(a), Math.sin(a)) + Math.random() * 0.8;
      if (w > bw) {
        bw = w;
        best = a;
      }
    }
    return best;
  }
}

/** Kommt er geradeaus dorthin, ohne mit der Schulter hängen zu bleiben? (ein Blick allein ginge auch durch einen Spalt) */
export function gerade(A: Arena, x: number, z: number, bx: number, bz: number): boolean {
  if (!A.losWalk(x, z, bx, bz)) return false;
  const dx = bx - x,
    dz = bz - z,
    d = Math.hypot(dx, dz);
  if (d < 1.2) return true;
  // (das letzte Stück nicht: Was er holt, darf dicht an der Wand liegen)
  const k = (d - 0.5) / d,
    qx = (-dz / d) * 0.27,
    qz = (dx / d) * 0.27;
  return A.losWalk(x + qx, z + qz, x + dx * k + qx, z + dz * k + qz) && A.losWalk(x - qx, z - qz, x + dx * k - qx, z + dz * k - qz);
}
