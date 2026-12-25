// Die Maschinenpistole im Bild: beide Hände, das Flackern vor der Mündung – und unten in der Mitte ihr Magazin, zweireihig wie in
// echt. Gezeichnet ist sie in art/waffen/wespe*.ts, was sie tut, steht in game/weapons/smg.ts; was allen gemeinsam ist, in hand.ts.
import { towerOf } from '../game/rules';
import { SMG } from '../game/weapons/smg';
import { type Bild, KORN } from '../art/waffen/bank';
import { MITTE, mitteIm, SCHUESSE, WESPE } from '../art/waffen/wespe-ablauf';
import type { Frame } from './face';
import { flash, grid, hang, icon, lit, smokes } from './hand';
import { WHITE } from './kit';
import { type Look, single, topOf } from './rounds';

/** Eine kleine Patrone der Anzeige: ein Punkt breit, oben das Geschoss */
const ROUND = ['o', 'B', 'b'];
const round = (full: boolean): Bild => icon(ROUND, full ? { o: '#e08a4c', B: '#ffe07a', b: '#c98a22' } : { o: '#2a2440', B: '#1b1730', b: '#2a2440' });
const LOOK: Look = { mag: SMG.mag, step: 4, wide: (SMG.mag / 2) * 4 - 2, rows: 2, art: round };

export function drawSmg(f: Frame): void {
  const { r, g } = f;
  const { smg: w } = towerOf(g)!;
  const { x, y } = hang(f);
  const n = WESPE.nummer(w.clip, w.t);
  const art = WESPE.sprite(r, w.clip, n);
  if (!art) return;
  const fires = SCHUESSE.includes(w.clip);
  // im Dauerfeuer steigt sie langsam hoch und zittert
  const up = y - (fires ? grid(w.heat * 5 + (w.shots % 3) * w.heat) : 0);
  const [mx, my] = (fires ? mitteIm(w.clip, n) : MITTE).map(grid);
  if (fires) flash(f, w.t, w.shots, x + mx, up + my, 16);
  r.hands.sprite2d(art.name, x + art.x * KORN, up + art.y * KORN, KORN, WHITE, 0, 1, lit);
  if (g.dead || w.shots === 0 || (!fires && w.clip !== 'ruhe')) return;
  smokes(f, w.shotT, x + mx, up + my, 1, 0.8);
}

/** Liefert, wo darüber Platz für die anderen Waffen ist */
export function drawSmgAmmo(f: Frame): { x: number; y: number } {
  const { smg: w } = towerOf(f.g)!;
  // (beim Laden rutschen sie eine nach der anderen nach)
  const show = w.loading ? Math.max(w.ammo, Math.floor(w.loaded * w.next)) : w.ammo;
  const s = { show, loading: w.loading, low: w.ammo <= 8, since: w.shotT };
  return { x: single(f, w, 'neun', LOOK, s, 'LETZTES MAGAZIN', 15), y: topOf(f) - 21 };
}
