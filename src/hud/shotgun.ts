// Die Flinte im Bild: beide Hände, Feuer und Rauch – und unten in der Mitte, was im Rohr steckt. Gezeichnet ist sie in
// art/waffen/keiler*.ts, was sie tut, steht in game/weapons/shotgun.ts; was allen Waffen gemeinsam ist, in hand.ts.
import { towerOf } from '../game/rules';
import { SHOTGUN } from '../game/weapons/shotgun';
import { KEILER, KEILER_BLANK, MITTE, mitteIm } from '../art/waffen/keiler-ablauf';
import { type Bild, KORN } from '../art/waffen/bank';
import type { Frame } from './face';
import { flash, grid, hang, icon, lit, smokes } from './hand';
import { WHITE } from './kit';
import { type Look, single, topOf } from './rounds';

/** Eine Schrotpatrone der Anzeige, oder nur noch ihr Umriss */
const SHELL = ['.rr.', 'rRRd', 'rRRd', 'rRRd', 'rRRd', 'bBBo', 'bBBo'];
const shell = (full: boolean): Bild => icon(SHELL, full ? { r: '#ff8a5c', R: '#dc3a22', d: '#8c1814', b: '#ffe487', B: '#d69a2c', o: '#7c4a10' } : { r: '#2a2440', R: '#1b1730', d: '#2a2440', b: '#2a2440', B: '#1b1730', o: '#2a2440' });
const LOOK: Look = { mag: SHOTGUN.mag, step: 10, wide: SHOTGUN.mag * 10 - 2, art: shell };

export function drawShotgun(f: Frame): void {
  const { r, g } = f;
  const { shotgun: w } = towerOf(g)!;
  // (ist der Vorrat zu Ende, steckt auch im Halter am Kasten nichts mehr)
  const gun = w.rest > 0 ? KEILER : KEILER_BLANK;
  const { x, y } = hang(f);
  const n = gun.nummer(w.clip, w.t);
  const art = gun.sprite(r, w.clip, n);
  if (!art) return;
  if (w.clip === 'schuss') {
    const [mx, my] = mitteIm(w.clip, n).map(grid);
    flash(f, w.t, w.shots, x + mx, y + my, 31);
  }
  r.hands.sprite2d(art.name, x + art.x * KORN, y + art.y * KORN, KORN, WHITE, 0, 1, lit);
  if (g.dead || w.shots === 0 || (w.clip !== 'schuss' && w.clip !== 'ruhe')) return;
  const [rx, ry] = (w.clip === 'schuss' ? mitteIm(w.clip, n) : MITTE).map(grid);
  smokes(f, w.shotT, x + rx, y + ry, 1, 1.4);
}

/** Liefert, wo darüber Platz für die andere Waffe ist */
export function drawShells(f: Frame): { x: number; y: number } {
  const { shotgun: w } = towerOf(f.g)!;
  const s = { show: w.ammo, loading: w.loading, low: w.ammo <= 2, since: w.shotT, filled: w.fillT };
  // (rechts davon steht die linke Hand)
  return { x: single(f, w, 'schrot', LOOK, s, 'LETZTE PATRONEN', 15), y: topOf(f) - 21 };
}
