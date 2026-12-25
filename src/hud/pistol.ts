// Die Pistole im Bild, oder beide: Hand und Waffe, Feuer und Rauch – und unten in der Mitte, was in den Magazinen steckt.
// Gezeichnet ist sie in art/waffen/, was sie tut, steht in game/weapons/pistol.ts; was allen Waffen gemeinsam ist, in hand.ts.
import { towerOf } from '../game/rules';
import { PISTOL, type Piece } from '../game/weapons/pistol';
import { HAND } from '../art/waffen/adler-doppel';
import { type Bild, KORN } from '../art/waffen/bank';
import type { Frame, Shift } from './face';
import { flash, grid, hang, icon, lit, nose, smokes } from './hand';
import { WHITE } from './kit';
import { type Look, rounds, say, single, type State, stock, topOf } from './rounds';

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
function drawGun(f: Frame, p: Piece): void {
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
const WIDE = LOOK.wide;
const state = (p: Piece, next: number, low: boolean): State => ({
  // beim Laden rutschen sie eine nach der anderen nach
  show: p.reloading ? Math.max(p.ammo, Math.floor(p.loaded * next)) : p.ammo,
  loading: p.reloading,
  low,
  since: p.since,
});

/** Mit zwei Waffen steht das Leben zwischen ihnen, über den Patronen: links das Herz, rechts der Sprung */
const REST = 20;
export const between = ({ ui }: Frame): { life: Shift; dash: Shift } => ({ life: { fromMid: -REST - WIDE - 8, y: -20 - nose(ui) }, dash: { fromMid: REST + WIDE - 53, y: -1 - nose(ui) } });

/**
 * Was in den Magazinen steckt. Mit zweien liegen links und rechts die Patronen der einen und der anderen, dazwischen der Vorrat.
 * Liefert, wo darüber Platz für die andere Waffe ist (null: dort steht gerade Wichtigeres).
 */
export function drawPistolAmmo(f: Frame): { x: number; y: number } | null {
  const { ui, cx } = f;
  const { pistol } = towerOf(f.g)!;
  const { guns, right } = pistol;
  const top = topOf(f);
  const low = pistol.ammo <= 2 * guns.length;
  if (guns.length < 2) return { x: single(f, pistol, 'patrone', LOOK, state(right, pistol.next(right), low), 'LETZTES MAGAZIN'), y: top - 21 };
  const mid = Math.round(cx);
  for (const p of guns) rounds(f, 'patrone', LOOK, state(p, pistol.next(p), low), mid + REST * p.side, p.side);
  stock(f, pistol.sort, pistol.rest, LOOK.mag * 2, mid + 1, true);
  const loading = guns.every((p) => p.reloading || p.ammo === 0) && guns.some((p) => p.reloading);
  const y = top - (ui.touch ? 47 : 33);
  // (wie sie heißen, sagt das Bild)
  return say(f, pistol, { ...state(right, 0, low), loading }, 'LETZTE MAGAZINE', cx, y, null) ? null : { x: cx - 4, y: y - 3 };
}
