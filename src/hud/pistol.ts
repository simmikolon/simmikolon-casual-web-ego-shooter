// Die Pistole im Bild, oder beide: Hand und Waffe, Feuer und Rauch – und unten in der Mitte, was in den Magazinen steckt.
// Gezeichnet ist sie in art/waffen/, was sie tut, steht in game/weapons/pistol.ts; was allen Waffen gemeinsam ist, in hand.ts.
import { towerOf } from '../game/rules';
import { type Gun, PISTOL } from '../game/weapons/pistol';
import { HAND } from '../art/waffen/adler-doppel';
import { type Bild, KORN } from '../art/waffen/bank';
import type { Frame } from './face';
import { flash, grid, hang, icon, lit, smokes } from './hand';
import { WHITE } from './kit';
import { duo, type Look, single, type State, topOf } from './rounds';

/** Patrone der Anzeige: Messing und Geschoss – oder nur noch ihr Umriss */
const ROUND = ['.o.', 'Ooo', 'Bbb', 'Bbb', 'Bbb', 'ddd', 'Bbb'];
const round = (full: boolean): Bild =>
  icon(ROUND, full ? { o: '#a8562c', O: '#f0a468', b: '#c98a22', B: '#ffe07a', d: '#6e4410' } : { o: '#2a2440', O: '#1b1730', b: '#2a2440', B: '#1b1730', d: '#2a2440' });

export function drawPistol(f: Frame): void {
  const { guns } = towerOf(f.g)!.pistol;
  // (die rechte liegt vorn – es sei denn, die linke holt zum Schlag aus)
  const front = guns.length > 1 && guns[1].clip === 'hieb' ? 1 : 0;
  guns.forEach((p, i) => i !== front && drawGun(f, p));
  drawGun(f, guns[front]);
}

/** Eine von ihnen, mit Feuer und Rauch */
function drawGun(f: Frame, p: Gun): void {
  const { r, g } = f;
  const { art: gun, muendung, muendungIm } = HAND[p.side];
  const { x, y } = hang(f, p.side);
  const { shots } = towerOf(g)!.pistol;
  const n = gun.nummer(p.clip, p.t);
  const art = gun.sprite(r, p.clip, n);
  if (!art) return;
  if (p.clip === 'schuss' || p.clip === 'letzter') {
    const [mx, my] = muendungIm(p.clip, n).map(grid);
    flash(f, p.t, shots, x + mx, y + my);
  }
  r.hands.sprite2d(art.name, x + art.x * KORN, y + art.y * KORN, KORN, WHITE, 0, 1, lit);
  if (g.dead || p.busy || shots === 0) return;
  const [rx, ry] = muendung.map(grid);
  smokes(f, p.since, x + rx, y + ry, p.side);
}

const LOOK: Look = { mag: PISTOL.mag, step: 8, wide: PISTOL.mag * 8 - 2, art: round };
const state = (p: Gun, next: number, low: boolean): State => ({
  // beim Laden rutschen sie eine nach der anderen nach
  show: p.reloading ? Math.max(p.ammo, Math.floor(p.loaded * next)) : p.ammo,
  loading: p.reloading,
  low,
  since: p.since,
});

/** Was in den Magazinen steckt. Liefert, wo darüber Platz für die anderen Waffen ist (null: dort steht gerade Wichtigeres). */
export function drawPistolAmmo(f: Frame): { x: number; y: number } | null {
  const { pistol } = towerOf(f.g)!;
  const { guns, right, left } = pistol;
  const low = pistol.ammo <= 2 * guns.length;
  const of = (p: Gun): State => state(p, pistol.next(p), low);
  if (!left) return { x: single(f, pistol, 'patrone', LOOK, of(right), 'LETZTES MAGAZIN'), y: topOf(f) - 21 };
  const loading = guns.every((p) => p.reloading || p.ammo === 0) && guns.some((p) => p.reloading);
  return duo(f, pistol, 'patrone', LOOK, [of(right), of(left)], { ...of(right), loading }, 'LETZTE MAGAZINE');
}
