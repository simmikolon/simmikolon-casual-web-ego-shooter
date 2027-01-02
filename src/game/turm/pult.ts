// Die Pulte der Wachräume: Zwei Sekunden davor, und die Sicherheit gehört einem selbst – Kameras und Lichtschranken gehen aus, und die Geschütze unter der
// Decke halten auf die Brut. Eines genügt für die ganze Etage. Wer durchrennt, kämpft gegen mehr; wer abbiegt, hat es danach leichter.
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { schaltet } from '../../klang/turm';
import type { Game } from '../game';

/** So nah ans Pult, so lange (s) */
const NAH = 2.1,
  SCHALTET = 1.6;
const FEIND: RGB = [1, 0.66, 0.16],
  FREUND: RGB = [0.24, 0.9, 1];

export class Pulte {
  readonly list: { x: number; z: number; k: number }[];
  /** Das Haus hört auf ihn */
  unser = false;

  constructor(
    private readonly g: Game,
    def: readonly { x: number; z: number }[],
    private readonly geschafft: () => void,
  ) {
    this.list = def.map((p) => ({ ...p, k: 0 }));
  }

  update(dt: number): void {
    const { g } = this;
    if (this.unser) return;
    for (const p of this.list) {
      const nah = !g.dead && Math.hypot(g.x - p.x, g.z - p.z) < NAH;
      p.k = Math.max(0, p.k + (nah ? dt / SCHALTET : -dt * 0.7));
      if (p.k < 1) continue;
      this.unser = true;
      g.sfx.play(schaltet);
      g.rings.push({ x: p.x, z: p.z, radius: 5, col: FREUND, t: 0, life: 0.6, glow: 1 });
      g.notes.stage('OVERRIDE', 2.4, { look: 'glow', col: FREUND, sub: 'THE HOUSE WORKS FOR YOU NOW', subCol: FREUND, slight: true });
      this.geschafft();
      return;
    }
  }

  get zeile(): { text: string; col: RGB; k: number } | null {
    const p = this.unser ? undefined : this.list.find((q) => q.k > 0);
    return p ? { text: 'TAKING OVER', col: FREUND, k: p.k } : null;
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    const c = this.unser ? FREUND : FEIND;
    const k = this.unser ? 1 : 0.5 + 0.5 * Math.sin(time * 3);
    for (const { x, z, k: weit } of this.list) {
      if (Math.hypot(x - cam.x, z - cam.z) > 26) continue;
      r.add.floorDisc(x, 0.03, z, NAH * 0.9, c[0], c[1], c[2], this.unser ? 0.08 : 0.1 + 0.08 * k);
      if (weit > 0 && !this.unser) r.add.floorDisc(x, 0.035, z, NAH * 0.9 * Math.min(1, weit), FREUND[0], FREUND[1], FREUND[2], 0.2);
      r.lights.add(x, 1.2, z, 4.4, c[0] * 0.6 * k, c[1] * 0.6 * k, c[2] * 0.6 * k);
    }
  }
}
