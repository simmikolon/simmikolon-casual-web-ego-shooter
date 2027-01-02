// Die Fahrt im gläsernen Aufzug (etagen/kabine.ts): wie hoch man ist, und was draußen nach unten vorbeizieht – die Ringe des Schachts mit ihren
// Lampen, dahinter die Stadt, die unter einem wegsinkt (Renderer.sinkt, gfx/himmel/stadt.ts).
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { rasselt, wummert } from '../../klang/turm';
import type { Game } from '../game';

/** So lange (s) fährt er; am Anfang und am Ende sanft */
export const DAUER = 9;
/** Abstand der Ringe (Schritt), und so viele davon kommen vorbei */
const RING = 3.4,
  RINGE = 17;
/** Auf halbem Weg fährt er am schnellsten. Dort bleibt er, solange der Laden offen ist (laden.ts): Die Ringe ziehen weiter vorbei, so lange man will */
const MITTE = 0.4 + (DAUER - 1) / 2,
  VOLL = (1.875 / (DAUER - 1)) * RING * RINGE;
/** Bleibt er stecken, dann nach so langer Zeit (s) */
const STECKT = 6.1;
const BERNSTEIN: RGB = [1, 0.72, 0.26];
/** Der Schacht, außen um die Kabine */
const X0 = 4.1,
  X1 = 12.9,
  Z0 = 4.1,
  Z1 = 10;
const EISEN: RGB = [0.07, 0.075, 0.1],
  EISEN_HELL: RGB = [0.15, 0.16, 0.2],
  LAMPE: RGB = [1, 0.7, 0.3];
const LICHT: RGB = [1, 1, 1];

export class Fahrt {
  t = 0;
  /** So viel Schacht (Schritt) zog vorbei, während er auf halbem Weg blieb */
  private mehr = 0;
  constructor(
    private readonly g: Game,
    private readonly von: number,
    private readonly nach: number,
    private readonly bild: number,
    private readonly steckt = false,
  ) {}

  /** 0 = unten, 1 = oben */
  get weg(): number {
    return this.steckt ? this.bahn(Math.min(this.t, STECKT)) / this.bahn(STECKT) : this.bahn(this.t);
  }
  private bahn(t: number): number {
    const u = Math.max(0, Math.min(1, (t - 0.4) / (DAUER - 1)));
    return u * u * u * (u * (6 * u - 15) + 10);
  }
  /** Meter über der Straße */
  get hoehe(): number {
    return this.von + (this.nach - this.von) * this.weg;
  }
  get oben(): boolean {
    return this.t >= DAUER;
  }

  /** Der Laden ist offen */
  gleitet(dt: number): void {
    if (this.t < MITTE) this.t = Math.min(MITTE, this.t + dt);
    else this.mehr += (dt * VOLL) / (this.steckt ? this.bahn(STECKT) : 1);
  }

  update(dt: number): void {
    const { g } = this;
    const vorher = this.t;
    this.t += dt;
    if (this.steckt && this.t >= STECKT) {
      if (vorher >= STECKT) return;
      g.shake = 1.6;
      g.sfx.play(wummert, 1);
      g.sfx.play(rasselt, 0.8);
      g.notes.stage('STUCK', 2.6, { look: 'glow', col: BERNSTEIN, sub: 'THE ONLY WAY ON IS THE AIR DUCT', subCol: BERNSTEIN, instead: true });
      return;
    }
    // (er rüttelt, solange er schnell ist)
    const u = (this.t - 0.4) / (DAUER - 1);
    if (u > 0 && u < 1) g.shake = Math.max(g.shake, 0.05 + 0.07 * Math.sin(u * Math.PI));
  }

  draw(r: Renderer, cam: Camera): void {
    const { white } = r.rects;
    r.sinkt = Math.min(5, this.bild / Math.max(1, this.hoehe));
    const balken = (ax: number, az: number, bx: number, bz: number, y0: number, y1: number, c: RGB): void => r.world.wallQuad(white, ax, az, bx, bz, y0, y1, 1, 1, 3, 3, LICHT, c);
    // die vier Schienen an den Ecken, und je eine in der Mitte
    for (const [x, z] of [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1], [8.5, Z0]]) {
      balken(x - 0.09, z, x + 0.09, z, -14, 16, EISEN);
      balken(x, z - 0.09, x, z + 0.09, -14, 16, EISEN_HELL);
    }
    const lauf = this.weg * RING * RINGE + this.mehr;
    for (let k = -3; k < 5; k++) {
      const y = k * RING + RING - (lauf % RING);
      for (const [ax, az, bx, bz] of [[X0, Z0, X1, Z0], [X0, Z0, X0, Z1], [X1, Z0, X1, Z1]]) {
        balken(ax, az, bx, bz, y, y + 0.16, EISEN_HELL);
        balken(ax, az, bx, bz, y - 0.07, y, EISEN);
        // die Strebe zwischen zwei Ringen, mal so herum, mal so
        const [u, o] = (k + Math.floor(lauf / RING)) & 1 ? [y + 0.16, y + RING] : [y + RING, y + 0.16];
        r.world.quad(white, [ax, u, az], [bx, o, bz], [bx, o + 0.1, bz], [ax, u + 0.1, az], 1, 1, 3, 3, LICHT, EISEN);
      }
      // die Lampen an den Ecken: ihr Licht wandert durch die Kabine
      const nr = k + Math.floor(lauf / RING);
      const [lx, lz] = nr & 1 ? [X0 + 0.15, Z0 + 0.15] : [X1 - 0.15, Z0 + 0.15];
      r.add.disc(-Math.sin(cam.yaw), Math.cos(cam.yaw), lx, y + 0.1, lz, 0.5, LAMPE[0], LAMPE[1], LAMPE[2], 0.8);
      if (y > -2 && y < 5) r.lights.add(lx + (nr & 1 ? 0.8 : -0.8), y, lz + 0.8, 6, LAMPE[0] * 0.95, LAMPE[1] * 0.95, LAMPE[2] * 0.95);
    }
  }
}
