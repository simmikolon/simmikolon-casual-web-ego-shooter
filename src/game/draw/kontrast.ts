// Hebt die Monster vom Hintergrund ab, ohne dass ein einziges Bild neu gezeichnet wird: Das Licht, das auf sie fällt, hat
// eine Untergrenze, und um den Umriss liegt ein Saum – im Dunkeln hell wie Gegenlicht, im Hellen dunkel (den zeichnet
// SPRITE_FS, die Farbe des hellen steht in rimColor(), gfx/renderer.ts).
//
// Gemessen (Farbabstand der Figur zu dem, was um sie herum steht): das Licht hilft vor allem denen, die vorher
// untergingen. Das Licht der Arena auf ihnen zu entfärben schadet dagegen, das war der erste Versuch.
//
// Von außen: drawBrood() fragt je Monster einmal, gleich bevor es das Bild aufstellt.
import { clamp, lerp } from '../../core/util';

interface Level {
  /** dunkler als das (Helligkeit des Lichts) steht von weitem keiner da */
  floor: number;
  /** der Saum: so viel bleibt von ihm aus der Nähe, so stark ist er im Dunkeln (hell) und im Hellen (dunkel) */
  near: number;
  light: number;
  dark: number;
}
/** Die Stufen der Einstellung „Gegnerkontrast“: aus, normal, stark */
const LEVELS: readonly (Level | null)[] = [null, { floor: 0.65, near: 0.25, light: 0.65, dark: -0.6 }, { floor: 0.95, near: 0.5, light: 1, dark: -1 }];
/** Aus der Nähe tut die Lampe des Spielers genug: bis NEAR bleibt es beim Licht der Arena, ab FAR gilt alles ganz */
const NEAR = 1.2,
  FAR = 4.5;
/** Zwischen diesen Helligkeiten geht der helle Saum in den dunklen über */
const DUSK = 0.7,
  DAY = 1.2;
/** Glutlicht zählt nicht als Tag: ist es so rot (Anteil, um den Blau hinter Rot zurückbleibt), bleibt der Saum hell – Orange auf Orange trennt sonst nichts */
const EMBER = 0.45,
  BLAZE = 0.75;

/**
 * Hebt das Licht l auf einem Monster an (an Ort und Stelle) und sagt, wie stark sein Saum ist (> 0 hell, < 0 dunkel).
 * dist = so weit ist die Kamera weg; level = Stufe der Einstellung; show = so sehr soll man es überhaupt sehen (0..1: Verborgene, Sterbende, Finsternis).
 */
export function standOut(l: [number, number, number], dist: number, level: number, show: number): number {
  const S = LEVELS[level];
  if (!S || show <= 0) return 0;
  const far = clamp((dist - NEAR) / (FAR - NEAR), 0, 1);
  const y = 0.3 * l[0] + 0.59 * l[1] + 0.11 * l[2];
  const hot = clamp(((l[0] - l[2]) / Math.max(l[0], 1e-3) - EMBER) / (BLAZE - EMBER), 0, 1);
  const up = Math.max(0, S.floor - y) * far * show;
  for (let i = 0; i < 3; i++) l[i] += up;
  return lerp(S.light, S.dark, clamp((y - DUSK) / (DAY - DUSK), 0, 1) * (1 - hot)) * lerp(S.near, 1, far) * show;
}
