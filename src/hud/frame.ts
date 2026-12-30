import type { Game } from '../game/game';
import type { Renderer } from '../gfx/renderer';
import type { Ui } from '../hud';

/** Ein Bild der Anzeige: W, H, cx sind schon um den Rahmen des Helms verkleinert */
export interface Frame {
  r: Renderer;
  g: Game;
  ui: Ui;
  W: number;
  H: number;
  cx: number;
}
