// Der Schub in der Anzeige: die Leiste über dem Leben (je Ladung ein Stück), der Zähler am Fadenkreuz, solange eine Kette
// läuft, und die Striche am Bildrand, wenn man losstößt. Benutzt von hud.ts, in beiden Spielen gleich.
import type { RGB } from '../gfx/renderer';
import type { Frame, Shift } from './face';
import { CYAN, INK, LAV, OFF, WHITE, YELLOW } from './kit';

const TROUGH: RGB = [0.14, 0.09, 0.22];
const FILLING: RGB = [0.3, 0.5, 0.6];
const HOT: RGB = [1, 0.62, 0.22];

/** Symbol und Leiste: jede Ladung ein Stück, das nächste füllt sich. moved: so weit ist sie zur Waffe gerückt (im Turm mit zweien) */
export function dashBar({ g, r, ui, H }: Frame, moved: Shift | undefined): void {
  const { hud } = r;
  const D = g.dash;
  const n = D.max;
  const live = D.charges > 0;
  hud.sprite2d('dashicon', 10, H - 39, 1, INK);
  hud.sprite2d('dashicon', 9, H - 40, 1, live ? (D.fresh > 0.5 ? WHITE : CYAN) : OFF, live ? 0.7 : 0);
  hud.fill(20, H - 38, 32, 4, INK);
  const w = Math.floor((30 - (n - 1) * 2) / n);
  for (let i = 0; i < n; i++) {
    const x = 21 + i * (w + 2),
      // (das letzte Stück nimmt, was übrig bleibt)
      len = i === n - 1 ? 51 - x : w;
    hud.fill(x, H - 37, len, 2, TROUGH);
    if (i < D.charges) hud.fill(x, H - 37, len, 2, D.fresh > 0.3 && i === D.charges - 1 ? WHITE : CYAN, 0.6);
    else if (i === D.charges) {
      const k = Math.round(len * (1 - D.cool / D.wait));
      if (k > 0) hud.fill(x, H - 37, k, 2, FILLING, 0.1);
    }
  }
  // in den ersten Sekunden steht die Taste dabei
  if (g.time < 14 + g.director.lead && D.count === 0) hud.text(ui.pad ? 'A' : 'SHIFT', moved ? 21 : 56, moved ? H - 48 : H - 40, 1, Math.floor(ui.clock * 2) & 1 ? CYAN : LAV, 0, 0.3);
}

/** Neben dem Fadenkreuz: so viele hat die Kette schon erwischt (ab zweien) */
export function dashCount({ g, r, H, cx }: Frame): void {
  const { combo: n, comboT: t } = g.dash;
  if (n < 2 || t <= 0 || (t < 0.3 && Math.floor(t * 20) & 1)) return;
  const punch = t > 1;
  const col = punch ? WHITE : n >= 6 ? HOT : n >= 3 ? YELLOW : CYAN;
  r.hud.text('x' + n, cx + 13, H / 2 - (punch ? 11 : 9), punch ? 3 : 2, col, 0, 0.8);
}

/** Tempolinien: kurze Striche aus Pixeln, die vom Rand her zur Mitte zeigen und nach außen rasen. */
export function dashLines({ g, r, ui, W, H, cx }: Frame): void {
  const k = g.dash.rush;
  if (k < 0.06) return;
  const { hud } = r;
  const step = Math.floor(ui.clock * 30);
  for (let i = 0; i < 26; i++) {
    // jeder Strich an seinem Platz, alle paar Augenblicke ein anderer
    const s = Math.sin((i + 1) * 12.9898 + step * 4.137) * 43758.5453;
    const f = s - Math.floor(s);
    const a = ((i + f) / 26) * 6.283;
    const ux = Math.cos(a),
      uy = Math.sin(a);
    // von der Ellipse, die ins Bild passt, nach außen – die Mitte bleibt frei
    const from = 0.78 + 0.3 * f + 0.25 * (1 - k),
      len = Math.round(5 + 9 * f);
    const col: RGB = [0.62 * k, 0.88 * k, k];
    for (let j = 0; j < len; j++) {
      const d = from + j * 0.024;
      const x = Math.round(cx + ux * d * W * 0.5),
        y = Math.round(H / 2 + uy * d * H * 0.5);
      if (x < 0 || y < 0 || x >= W || y >= H) break;
      hud.fill(x, y, j > len * 0.5 ? 2 : 1, 1, col, 0.35 * k);
    }
  }
}
