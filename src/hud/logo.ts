// Das Logo im Titel: gezeichnet wird es einmal (art/logo.ts), hier kommt dazu, was sich an ihm regt – die Glut in den
// Augen des Schädels und die Tropfen, die sich von Lettern und Zähnen lösen.
import { buildLogo, LOGO, LOGO_DRIPS, type LogoArt } from '../art/logo';
import type { Renderer, RGB } from '../gfx/renderer';

/** So groß steht es im Titel (1 = in seinen eigenen Maßen) */
const SIZE = 0.82;
/** Breite und Höhe im Bild; ab `foot` ragen nur noch Klingen und Tropfen hinunter */
export const LOGO_FOOT = Math.round(LOGO.foot * SIZE);
const WET: RGB = [0.72, 0.07, 0.08];
const drawn = new Map<number, LogoArt>();

/** Zeichnet es mittig, Oberkante bei y */
export function drawLogo(r: Renderer, y: number, clock: number): void {
  const { hud } = r;
  // so fein wie die Welt: bei niedriger Auflösung ein Bildpunkt je Spielpixel, sonst zwei
  const fine = r.resScale > 1 ? 2 : 1;
  const name = 'logo' + fine;
  if (!r.rects[name + 'e']) {
    let art = drawn.get(fine);
    if (!art) drawn.set(fine, (art = buildLogo(SIZE * fine)));
    if (!r.addSprite(name, art.logo) || !r.addSprite(name + 'e', art.eyes)) return;
  }
  const x = Math.round((r.W - LOGO.w * SIZE) / 2);
  // die Tropfen fallen hinter dem Logo hervor: erst sammeln sie sich, dann lösen sie sich
  LOGO_DRIPS.forEach(([dx, dy], i) => {
    const every = 3.1 + i * 1.37;
    const t = ((clock + i * 1.9) % every) - (every - 1.1);
    if (t <= 0) return;
    const fall = 260 * t * t * 0.5;
    if (fall > 70) return;
    const px = Math.round(x + dx * SIZE),
      py = Math.round(y + dy * SIZE + fall);
    hud.fill(px, py, 1, 2, WET, 0.1);
  });
  hud.sprite2d(name, x, y, 1 / fine);
  // die Augen: sie leuchten ohnehin, und darüber flackert ein Schein
  const eyes = 0.5 + 0.3 * Math.sin(clock * 2.3) + 0.2 * Math.sin(clock * 11.3 + Math.sin(clock * 3.7));
  hud.sprite2d(name + 'e', x, y, 1 / fine, [0.6 + 0.4 * eyes, 0.45 + 0.4 * eyes, 0.3 + 0.4 * eyes], 0.35 + 0.65 * eyes);
}
