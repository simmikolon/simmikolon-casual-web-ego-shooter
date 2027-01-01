// Große Anzeigen an der Wand, die etwas wissen. Der Lageplan der Sicherheitszentrale zeigt die ganze Etage, den Spieler darin – und jeden, der ihn sucht.
// Die Tafel im Callcenter zählt, wer noch in der Leitung ist und wer schon aufgelegt hat.
//
// Wo sie hängen, sagt die Etage (TurmDef.anzeigen).
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { S_DYING } from '../common';
import type { Game } from '../game';
import type { Anzeige } from './plan';

const WEISS: RGB = [1, 1, 1],
  GRUND: RGB = [0.012, 0.05, 0.062],
  RAHMEN: RGB = [0.07, 0.08, 0.1],
  RAUM: RGB = [0.03, 0.17, 0.21],
  TOR: RGB = [0.95, 0.66, 0.2],
  ICH: RGB = [0.9, 1, 1],
  BRUT: RGB = [1, 0.3, 0.86];
/** Umriss eines Streifens begehbarer Zellen im Lageplan */
type Streifen = readonly [number, number, number];

export class Anzeigen {
  private plan: Streifen[] | null = null;

  constructor(
    private readonly g: Game,
    private readonly list: readonly Anzeige[],
  ) {}

  /** Die Etage von oben, Zeile für Zeile zu Streifen zusammengefasst */
  private streifen(): Streifen[] {
    if (this.plan) return this.plan;
    const A = this.g.arena;
    const out: Streifen[] = [];
    for (let z = 0; z < A.h; z++) for (let x = 0; x < A.w; x++) {
      if (A.solid[z * A.w + x]) continue;
      const von = x;
      while (x < A.w && !A.solid[z * A.w + x]) x++;
      out.push([von, x, z]);
    }
    return (this.plan = out);
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    const A = this.g.arena;
    const { white } = r.rects;
    for (const s of this.list) {
      const [lx, lz] = s.lauf;
      const d = Math.hypot(s.x - cam.x, s.z - cam.z);
      // (nach innen zeigt die Wand nach (-lz, lx))
      if (d > 30 || (cam.x - s.x) * -lz + (cam.z - s.z) * lx < 0) continue;
      let vorn = 0;
      const feld = (u0: number, u1: number, y0: number, y1: number, c: RGB): void => {
        const o = vorn;
        r.world.wallQuad(white, s.x + lx * u0 - lz * o, s.z + lz * u0 + lx * o, s.x + lx * u1 - lz * o, s.z + lz * u1 + lx * o, y0, y1, 1, 1, 3, 3, WEISS, c, 1);
      };
      if (s.art === 'schleife') {
        this.schleife(r, s, d);
        continue;
      }
      const m = s.w / A.w,
        h = A.h * m;
      feld(-s.w / 2 - 0.1, s.w / 2 + 0.1, s.y - 0.1, s.y + h + 0.1, RAHMEN);
      vorn = 0.012;
      feld(-s.w / 2, s.w / 2, s.y, s.y + h, GRUND);
      const punkt = (x: number, z: number, q: number, c: RGB): void => {
        const u = x * m - s.w / 2,
          y = s.y + h - z * m;
        feld(u - q, u + q, y - q, y + q, c);
      };
      vorn = 0.024;
      for (const [a, b, z] of this.streifen()) feld(a * m - s.w / 2, b * m - s.w / 2, s.y + h - (z + 1) * m, s.y + h - z * m, RAUM);
      if (d < 22) {
        vorn = 0.036;
        for (const t of A.gates) punkt(t.x, t.z, 0.035, TOR);
        for (const e of this.g.enemies) if (e.state !== S_DYING) punkt(e.x, e.z, 0.04 + 0.012 * Math.sin(time * 7 + e.x), BRUT);
        vorn = 0.048;
        punkt(this.g.x, this.g.z, 0.05 + 0.02 * Math.sin(time * 5), ICH);
        // eine Zeile läuft darüber
        const y = s.y + h * (1 - ((time * 0.3) % 1));
        feld(-s.w / 2, s.w / 2, y - 0.012, y, [0.2, 0.7, 0.8]);
      }
      const nx = -lz,
        nz = lx;
      for (const u of [-0.28, 0.28]) r.lights.add(s.x + lx * u * s.w + nx * 0.9, s.y + h * 0.5, s.z + lz * u * s.w + nz * 0.9, 5, 0.12, 0.5, 0.6);
    }
  }

  /** IN DER LEITUNG: was noch lebt. AUFGELEGT: was nicht mehr lebt */
  private schleife(r: Renderer, s: Anzeige, d: number): void {
    const { g } = this;
    const [lx, lz] = s.lauf;
    const tafel = r.prop('tu_warteschleife', d, s.w),
      ziffern = r.prop('tu_ziffern', d, s.w * 0.5);
    if (!tafel || !ziffern) return;
    const h = (s.w * tafel.h) / tafel.w;
    r.world.wallQuad(tafel, s.x - (lx * s.w) / 2, s.z - (lz * s.w) / 2, s.x + (lx * s.w) / 2, s.z + (lz * s.w) / 2, s.y, s.y + h, 0, 0, tafel.w, tafel.h, WEISS);
    const zahl = (n: number, mitte: number): void => {
      const t = String(Math.min(999, n)).padStart(3, '0'),
        b = s.w * 0.085,
        zw = ziffern.w / 10;
      for (let i = 0; i < 3; i++) {
        const u = mitte * s.w + (i - 1.5) * b * 1.12,
          z = +t[i];
        const a = 0.02;
        r.world.wallQuad(ziffern, s.x + lx * u - lz * a, s.z + lz * u + lx * a, s.x + lx * (u + b) - lz * a, s.z + lz * (u + b) + lx * a, s.y + h * 0.16, s.y + h * 0.16 + (b * ziffern.h) / zw, z * zw, 0, (z + 1) * zw, ziffern.h, WEISS);
      }
    };
    let n = g.director.left;
    for (const e of g.enemies) if (e.state !== S_DYING) n++;
    zahl(Math.max(0, Math.round(n)), -0.25), zahl(g.kills, 0.25);
    r.lights.add(s.x - lz * 1, s.y + h * 0.4, s.z + lx * 1, 5, 0.34, 0.2, 0.62);
  }
}
