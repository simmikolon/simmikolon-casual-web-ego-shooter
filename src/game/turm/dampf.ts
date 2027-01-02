// Ventile an der Wand des Technikraums. Trifft man eines, schießt der Dampf heraus, quer durch den Raum, ein paar Sekunden lang: Was im Strahl
// steht, wird gebrüht und weggedrückt – der Spieler auch. Danach muss der Kessel erst wieder Druck aufbauen; solange ist das Auge im Ventil dunkel.
//
// Wo sie sitzen, sagt die Etage (TurmDef.ventile); Schüsse und Explosionen meldet der Turm.
import { rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { faucht } from '../../klang/turm';
import type { Game } from '../game';
import type { Ventil } from './plan';

/** So lange (s) bläst es, so lange dauert es, bis wieder Druck da ist */
const BLAEST = 3.4,
  LAEDT = 9;
/** Der Strahl: so weit, so breit an der Düse, so viel breiter je Schritt */
const WEIT = 6.4,
  BREIT = 0.45,
  AUF = 0.16;
/** in diesem Takt (s) so viel Schaden an Brut und Spieler, und so stark drückt er */
const TAKT = 0.25,
  BRUT = 2,
  SELBST = 3,
  DRUCK = 3.2;
const HOCH = 1.25;
const DAMPF: RGB = [0.72, 0.86, 0.92],
  HEISS: RGB = [0.9, 1, 1];
const tmpL: [number, number, number] = [1, 1, 1];

interface Ding extends Ventil {
  /** Zeit seit dem Treffer (unter 0: Druck ist da) */
  t: number;
  takt: number;
  /** so viele Schwaden sind noch offen */
  rest: number;
}

export class Dampf {
  readonly list: Ding[];
  /** so oft hat es schon geblasen (Funk, Auswertung) */
  geblasen = 0;

  constructor(
    private readonly g: Game,
    def: readonly Ventil[],
  ) {
    this.list = def.map((v) => ({ ...v, t: -1, takt: 0, rest: 0 }));
  }

  schuss(_ax: number, _az: number, bx: number, bz: number): void {
    for (const v of this.list) if (v.t < 0 && Math.hypot(bx - v.x, bz - v.z) < 0.6) this.auf(v);
  }
  druckwelle(x: number, z: number, R: number): void {
    for (const v of this.list) if (v.t < 0 && Math.hypot(x - v.x, z - v.z) < R) this.auf(v);
  }
  /** Alle hier blasen auf einmal (alarm.ts) */
  platzt(): void {
    for (const v of this.list) if (v.t < 0 && this.g.stations!.hier(v.x, v.z)) this.auf(v);
  }
  private auf(v: Ding): void {
    v.t = v.takt = 0;
    this.geblasen++;
    this.g.sfx.play(faucht, this.g.volAt(v.x, v.z), BLAEST);
  }

  /** Wie tief (0..1) steht (x,z) im Strahl? 0: gar nicht */
  private drin(v: Ding, x: number, z: number, r: number): number {
    const dx = x - v.x,
      dz = z - v.z,
      l = dx * v.a + dz * v.b,
      q = Math.abs(dx * v.b - dz * v.a);
    if (l < 0 || l > WEIT || q > BREIT + l * AUF + r) return 0;
    return this.g.arena.los(v.x + v.a * 0.3, v.z + v.b * 0.3, x, z, this.g.arena.shot) ? 1 - 0.6 * (l / WEIT) : 0;
  }

  update(dt: number): void {
    const { g } = this;
    for (const v of this.list) {
      if (v.t < 0) continue;
      v.t += dt;
      if (v.t > BLAEST + LAEDT) v.t = -1;
      if (v.t < 0 || v.t > BLAEST) continue;
      for (v.rest += dt * 130; v.rest > 1; v.rest--) {
        const s = rand(5, 9),
          q = rand(-1, 1);
        g.parts.spawn(v.x + v.a * 0.1, HOCH + rand(-0.1, 0.1), v.z + v.b * 0.1, v.a * s - v.b * q, rand(-0.9, 0.9), v.b * s + v.a * q, rand(0.5, 0.95), rand(0.08, 0.22), Math.random() < 0.3 ? HEISS : DAMPF, -0.9, 0.5);
      }
      v.takt -= dt;
      if (v.takt > 0) continue;
      v.takt = TAKT;
      for (const e of [...g.enemies]) {
        const k = g.solidFoe(e) ? this.drin(v, e.x, e.z, e.def.radius) : 0;
        if (!k) continue;
        if (e.type !== 'lord') (e.kx += v.a * DRUCK * k), (e.kz += v.b * DRUCK * k);
        g.damage(e, BRUT, 0, 0, e.x, e.y + e.def.h * 0.6, e.z, true);
      }
      if (this.drin(v, g.x, g.z, 0.2)) g.hurt(SELBST, v.x, v.z, 'dampf');
    }
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    for (const v of this.list) {
      const d = Math.hypot(v.x - cam.x, v.z - cam.z);
      if (d > 32 || (cam.x - v.x) * v.a + (cam.z - v.z) * v.b < 0) continue;
      const rect = r.prop('tu_ventil', d, 1);
      if (!rect) continue;
      r.lights.sample(v.x + v.a * 0.5, HOCH, v.z + v.b * 0.5, tmpL, 0.3);
      const X = v.x + v.a * 0.02,
        Z = v.z + v.b * 0.02;
      // (von links nach rechts gesehen läuft die Wand nach (b, -a) – von innen)
      r.world.wallQuad(rect, X + v.b * 0.5, Z - v.a * 0.5, X - v.b * 0.5, Z + v.a * 0.5, HOCH - 0.5, HOCH + 0.5, 0, 0, rect.w, rect.h, tmpL);
      const k = v.t < 0 ? 0.3 + 0.08 * Math.sin(time * 2.4 + v.x) : v.t < BLAEST ? 1 : 0;
      if (k) r.lights.add(v.x + v.a * 0.4, HOCH, v.z + v.b * 0.4, v.t < 0 ? 2.4 : 5.5, 0.34 * k, 0.72 * k, 0.9 * k);
    }
  }
}
