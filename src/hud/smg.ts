// Die Maschinenpistole im Bild, oder beide: Hände, das Flackern vor der Mündung – und unten in der Mitte ihr Magazin, zweireihig wie
// in echt. Gezeichnet ist sie in art/waffen/wespe*.ts, was sie tut, steht in game/weapons/smg.ts; was allen gemeinsam ist, in hand.ts.
import { towerOf } from '../game/rules';
import type { Piece } from '../game/weapons/piece';
import { SMG } from '../game/weapons/smg';
import { type Bild, KORN } from '../art/waffen/bank';
import { SCHUESSE, type Zug } from '../art/waffen/wespe-ablauf';
import { griffVon } from '../art/waffen/wespe-doppel';
import type { Frame } from './face';
import { flash, grid, hang, icon, lit, smokes } from './hand';
import { WHITE } from './kit';
import { duo, type Look, single, type State, topOf } from './rounds';

/** Eine kleine Patrone der Anzeige: ein Punkt breit, oben das Geschoss */
const ROUND = ['o', 'B', 'b'];
const round = (full: boolean): Bild => icon(ROUND, full ? { o: '#e08a4c', B: '#ffe07a', b: '#c98a22' } : { o: '#2a2440', B: '#1b1730', b: '#2a2440' });
const LOOK: Look = { mag: SMG.mag, step: 4, wide: (SMG.mag / 2) * 4 - 2, rows: 2, art: round };

export function drawSmg(f: Frame): void {
  const { guns } = towerOf(f.g)!.smg;
  // (die rechte liegt vorn – es sei denn, die linke holt zum Schlag aus)
  const front = guns.length > 1 && guns[1].clip === 'hieb' ? 1 : 0;
  guns.forEach((p, i) => i !== front && drawOne(f, p));
  drawOne(f, guns[front]);
}

function drawOne(f: Frame, p: Piece<Zug>): void {
  const { r, g } = f;
  const { smg: w } = towerOf(g)!;
  const { art, muendung, muendungIm } = griffVon(p.side, w.both);
  const { x, y } = hang(f, p.side);
  const n = art.nummer(p.clip, p.t);
  const s = art.sprite(r, p.clip, n);
  if (!s) return;
  const fires = SCHUESSE.includes(p.clip);
  // im Dauerfeuer steigt sie langsam hoch und zittert
  const up = y - (fires ? grid(w.heat * 5 + (p.ammo % 3) * w.heat) : 0);
  const [mx, my] = (fires ? muendungIm(p.clip, n) : muendung).map(grid);
  if (fires) flash(f, p.t, w.shots, x + mx, up + my, 16);
  r.hands.sprite2d(s.name, x + s.x * KORN, up + s.y * KORN, KORN, WHITE, 0, 1, lit);
  if (g.dead || w.shots === 0 || (!fires && p.clip !== 'ruhe')) return;
  smokes(f, p.since, x + mx, up + my, p.side, 0.8);
}

/** Liefert, wo darüber Platz für die anderen Waffen ist (null: dort steht gerade Wichtigeres) */
export function drawSmgAmmo(f: Frame): { x: number; y: number } | null {
  const { smg: w } = towerOf(f.g)!;
  const { guns, right, left } = w;
  const of = (p: Piece<Zug>): State => ({
    // (beim Laden rutschen sie eine nach der anderen nach)
    show: p.reloading ? Math.max(p.ammo, Math.floor(p.loaded * w.next(p))) : p.ammo,
    loading: p.reloading,
    low: p.ammo <= 8,
    since: p.since,
  });
  if (!left) return { x: single(f, w, 'neun', LOOK, of(right), 'LETZTES MAGAZIN', 15), y: topOf(f) - 21 };
  const loading = guns.every((p) => p.reloading || p.ammo === 0) && guns.some((p) => p.reloading);
  return duo(f, w, 'neun', LOOK, [of(right), of(left)], { ...of(right), loading, low: w.ammo <= 16 }, 'LETZTE MAGAZINE');
}
