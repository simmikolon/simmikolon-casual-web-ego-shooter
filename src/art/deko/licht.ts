// Kerzen und Flammen der Kulisse. Eine Kerze gehört zur Puppe (Wachs, das herunterläuft und unten einen Kragen bildet), ihre Flamme wird
// zuletzt ins Bild gesetzt – so muss alles andere für die drei Bilder des Flackerns nur einmal gezeichnet werden.
import { Pix, ramp, type Col } from '../../gfx/pix';
import { project } from '../puppe';
import { Bildwerk, cloud, plate, type V3 } from './werkzeug';

export const WACHS = ramp('#4a3a26', '#7d683f', '#b39c66', '#dccb96', '#f6eccb');

export interface Docht {
  at: V3;
  /** so hoch ist die Flamme */
  h: number;
  /** ein anderer Takt als bei der Nachbarin */
  ph: number;
}

/** Eine Flamme: unten rund, oben eine Spitze, die züngelt; F = vier Farben vom Rand zum Kern. Der Kern bleibt klein: im Spiel überstrahlt er, was daneben liegt */
export function flamme(p: Pix, x: number, y: number, h: number, f: number, F: Col[]): void {
  const sway = [0, 1, -1][((f % 3) + 3) % 3],
    H = h + (f % 3 === 1 ? 1 : 0);
  const w = Math.max(1, h * 0.27);
  for (let j = 0; j < H; j++) {
    const t = j / H;
    const half = w * Math.sin(Math.PI * Math.min(1, 0.2 + 0.8 * t ** 0.72)) ** 0.8 * (t > 0.75 ? 0.7 : 1);
    const mx = x + sway * t * t * h * 0.16;
    for (let X = Math.floor(mx - half - 1); X <= mx + half + 1; X++) {
      const d = Math.abs(X + 0.5 - mx) / Math.max(0.5, half);
      if (d > 1) continue;
      const heat = 1 - d * 0.72 - Math.abs(t - 0.3) * 1.3;
      p.set(X, Math.round(y - j), F[heat > 0.68 ? 3 : heat > 0.38 ? 2 : heat > 0.02 ? 1 : 0]);
    }
  }
}

/** Eine Kerze in der Puppe, Fuß bei c, h hoch, r dick; gibt den Docht zurück. run = so weit läuft das Wachs unten noch weiter (0 = gar nicht) */
export function kerze(p: Bildwerk, c: V3, h: number, r: number, seed: number, o: { flame?: number; run?: number } = {}): Docht {
  const g = 40000 + Math.round(c[0] * 7 + c[1] * 13 + seed);
  const wax = (t: { l: number; nx: number }, w: V3): void => {
    // Tränen: lange, senkrechte Wülste, jede mit einem Schatten daneben
    const n = cloud(w[0] / 2.2 + 20, w[1] / 16, seed);
    t.l += n > 0.62 ? 0.12 : n < 0.3 ? -0.14 : 0;
    // oben scheint die Flamme hindurch
    t.l = Math.min(0.99, t.l * 0.86 + 0.1 + Math.max(0, (w[1] - c[1]) / h - 0.55) * 0.7);
  };
  p.bar(c, [c[0], c[1] + h, c[2]], r * 1.12, r, WACHS, wax, { group: g });
  p.orb(c, [r * 1.7, r * 0.8, r * 1.5], WACHS, wax, { group: g });
  for (let i = 0; i < 3; i++) {
    const a = seed * 1.7 + i * 2.2,
      L = h * (0.3 + 0.5 * cloud(i * 3.1, seed, 1));
    const x = c[0] + Math.sin(a) * r,
      z = c[2] + Math.abs(Math.cos(a)) * r;
    p.path([[x, c[1] + h - 0.5, z], [x * 1, c[1] + h - L, z + 0.3]], [r * 0.34, r * 0.5], WACHS, wax, { group: g, step: 2 });
  }
  const run = o.run ?? 0;
  if (run > 0) for (let i = 0; i < 4; i++) {
    const x = c[0] + (i - 1.5) * r * 1.1,
      L = run * (0.4 + 0.6 * cloud(i * 2.3, seed, 4));
    p.path([[x, c[1], c[2] + r], [x + (i - 1.5) * 0.4, c[1] - L * 0.5, c[2] + r + 1.6], [x + (i - 1.5) * 0.5, c[1] - L, c[2] + r + 2.2]], [r * 0.6, r * 0.5], WACHS, wax, { group: g, step: 3 });
  }
  p.bar([c[0], c[1] + h, c[2]], [c[0], c[1] + h + 1.4, c[2]], 0.5, 0.4, [0x1a120c, 0x1a120c], undefined, { group: g });
  return { at: [c[0], c[1] + h + 1.6, c[2]], h: o.flame ?? r * 4, ph: seed };
}

/** Wie plate, für Bilder, die nur in ihren Flammen flackern: gezeichnet wird die Puppe einmal, dann je Bild die Flammen darüber */
export function lit(make: () => { p: Bildwerk; dochte: Docht[] }, w: number, h: number, F: Col[], o: Parameters<typeof plate>[3] & { after?: (p: Pix, f: number) => void } = {}): (f: number) => Pix {
  let base: { pix: Pix; dochte: Docht[] } | null = null;
  return (f) => {
    if (!base) {
      const { p, dochte } = make();
      base = { pix: plate(p, w, h, o), dochte };
    }
    const q = new Pix(w, h);
    q.blit(base.pix, 0, 0);
    for (const d of base.dochte) {
      const [x, y] = project(d.at, o.yaw ?? 0, o.s ?? 1, o.tilt ?? 0);
      flamme(q, Math.round((o.ax ?? w / 2) + x), Math.round((o.ay ?? h - 1) - y), d.h, f + d.ph, F);
    }
    o.after?.(q, f);
    return q;
  };
}
