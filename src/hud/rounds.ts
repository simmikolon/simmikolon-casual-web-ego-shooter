// Unten in der Mitte, auf einer Höhe mit dem Leben: was in der Waffe steckt (Zahl und Patronen), dahinter der Vorrat, darüber ihr
// Name – oder was gerade wichtiger ist. Dort liegt weder eine Waffe noch eine Hand, auch nicht beim Rückstoß. So sieht es für
// jede Waffe aus (single); mit einer in jeder Hand liegen links und rechts ihre Patronen, dazwischen der Vorrat (duo).
//
// In der Gruft stehen darüber noch Leben, Schub und Rausch (hud/rage.ts): Was zu tun ist, rückt dort über sie hinauf (lift).
import type { Sorte } from '../art/waffen/munition';
import { type Bild, KORN } from '../art/waffen/bank';
import { BRASS } from '../game/weapons/ammo';
import type { Weapon } from '../game/weapons/belt';
import type { RGB } from '../gfx/renderer';
import type { Frame, Shift } from './face';
import { HOT, icon, nose, sprite } from './hand';
import { DIM, INK, LAV, OFF, WHITE } from './kit';

/** Wie die Patronen einer Waffe aussehen, voll und leer, wie breit jede steht – und in wie vielen Reihen (sonst eine) */
export interface Look {
  mag: number;
  step: number;
  wide: number;
  rows?: number;
  art(full: boolean): Bild;
}
/** ... und wie es gerade um sie steht */
export interface State {
  show: number;
  /** wird geladen: die Zahl tritt zurück */
  loading: boolean;
  low: boolean;
  /** Zeit seit ihrem letzten Schuss (s) – und seit die letzte Patrone hineinkam */
  since: number;
  filled?: number;
}

const blinks = (f: Frame): boolean => (Math.floor(f.ui.clock * 6) & 1) === 1;
export const topOf = ({ H, ui }: Frame): number => H - 24 - nose(ui);
/** So viel höher steht mit dem Rausch, was sonst gleich über den Patronen steht */
export const lift = (f: Frame): number => (f.g.rules.rage ? 36 : 0);

/** Ein Vorrat, der nie ausgeht */
const ENDLESS = ['.www...www.', 'w...w.w...w', 'w....w....w', 'w...w.w...w', '.www...www.'];
export function endless(f: Frame, x: number, y: number, col: RGB, size = 1): void {
  const s = sprite(f.r, 'endlos', () => icon(ENDLESS, { w: '#ffffff' }));
  if (!s) return;
  f.r.hud.sprite2d(s.name, x + 1, y + 1, size, INK);
  f.r.hud.sprite2d(s.name, x, y, size, col);
}

/** Die Patronen, von x aus nach rechts (dir 1) oder links (−1): die letzte ist die, die zuerst fehlt */
export function rounds(f: Frame, name: string, { mag, step, rows = 1, art }: Look, s: State, x: number, dir: 1 | -1 = 1): void {
  const { hud } = f.r;
  const top = topOf(f);
  for (let i = 0; i < mag; i++) {
    const full = i < s.show;
    const p = sprite(f.r, name + +full, () => art(full));
    if (!p) continue;
    // die eben verschossene springt noch kurz hoch, die eben geladene fällt hinein
    const jump = (!full && i === s.show && s.since < 0.09) || (full && i === s.show - 1 && (s.filled ?? 9) < 0.08) ? -2 : 0;
    // (mehrere Reihen füllen sich im Zickzack, wie das Magazin selbst)
    const col = Math.floor(i / rows) * step;
    const at = dir > 0 ? x + col : x - col - (step - 2);
    const y = top + (i % rows) * 8;
    hud.sprite2d(p.name, at + 1, y + 1, KORN, INK);
    hud.sprite2d(p.name, at, y + jump, KORN, full && s.loading ? [0.75, 0.75, 0.75] : WHITE, full && s.low && blinks(f) ? 0.4 : 0);
  }
}

/** Der Vorrat: leuchtet auf, wenn etwas dazukommt – und was es war, steigt darüber auf */
export function stock(f: Frame, sort: Sorte, rest: number, few: number, x: number, center = false): void {
  const { hud } = f.r;
  const top = topOf(f);
  if (rest === Infinity) return endless(f, center ? x - 6 : x, top + 4, LAV);
  const { got } = f.g.rules.arsenal!.ammo;
  const t = got.sort === sort ? got.t : 9;
  const fresh = Math.max(0, 1 - t / 0.5);
  hud.text('' + rest, x, top, 2, rest === 0 ? (blinks(f) ? HOT : OFF) : fresh > 0 ? BRASS : rest <= few ? [1, 0.62, 0.3] : LAV, center ? 0.5 : 0, fresh * 0.8);
  if (t < 1.1) hud.text('+' + got.n, center ? x + 13 : x, top - 11 - Math.round(Math.min(1, t * 4) * 4), 1, BRASS, 0, 0.6 * (1 - t / 1.1));
}

/** Eine Zeile darüber: was gerade zu tun ist – sonst der Name. true: es war etwas zu sagen. */
export function say(f: Frame, w: Weapon, s: State, last: string, x: number, y: number, name: string | null): boolean {
  const { r, g, ui } = f;
  const blink = blinks(f);
  const { ammo } = g.rules.arsenal!;
  const line = (text: string, col: RGB, glow = 0): true => {
    r.hud.text(text, x, y, 1, col, 0.5, glow);
    return true;
  };
  if (w.ammo + w.rest === 0) return line(ammo.lying.length ? 'HOL MUNITION' : 'LEER - SCHLAG ZU', blink ? HOT : BRASS, 0.4);
  // (auf dem Handy sagt vom Laden der Knopf)
  if (ui.touch) return false;
  if (s.loading) return line('LÄDT ...', blink ? BRASS : DIM, 0.3);
  if (s.low && w.ammo > 0 && w.canReload) return line(ui.pad ? 'B: LADEN' : 'R: LADEN', blink ? BRASS : LAV, 0.2);
  if (w.rest === 0) return line(last, blink ? HOT : LAV, 0.2);
  if (name) line(name, LAV);
  return false;
}

/** Alles zusammen, für eine Waffe mit einem Magazin; `left`: so weit rückt es nach links. Liefert die Mitte der Patronen. */
export function single(f: Frame, w: Weapon, key: string, look: Look, s: State, last: string, left = 0): number {
  const { r, W, cx } = f;
  // (in einem schmalen Bild rückt sie von Leben, Siegeln und Kerzen ab – wenn dort keine Hand im Weg ist)
  const x0 = Math.round(cx - look.wide / 2 - 4 - (left || -Math.max(0, Math.min(14, (400 - W) / 4))));
  const top = topOf(f);
  rounds(f, key, look, s, x0);
  if (s.loading) r.hud.text('' + s.show, x0 - 5, top, 2, DIM, 1);
  else r.hud.text('' + w.ammo, x0 - 5, top, 2, w.ammo === 0 ? (blinks(f) ? HOT : OFF) : s.low ? HOT : WHITE, 1, s.low ? 0.4 : 0.1);
  stock(f, w.sort, w.rest, look.mag, x0 + look.wide + 6);
  const mid = x0 + look.wide / 2;
  // (in der Gruft sagt das Bild, wie sie heißt)
  say(f, w, s, last, mid, top - 11 - lift(f), lift(f) ? null : w.name);
  return mid;
}

/** Mit zwei Waffen: so weit ist es von der Mitte bis zu den Patronen, und so breit liegen sie bei jeder Waffe, die es für beide Hände gibt */
const REST = 20,
  WIDE = 62;

/** Alles zusammen, für eine in jeder Hand: `each` je Waffe, `all` für beide. Liefert, wo darüber Platz für die anderen ist (null: dort steht gerade Wichtigeres). */
export function duo(f: Frame, w: Weapon, key: string, look: Look, each: readonly [right: State, left: State], all: State, last: string): { x: number; y: number } | null {
  const mid = Math.round(f.cx);
  rounds(f, key, look, each[0], mid + REST);
  rounds(f, key, look, each[1], mid - REST, -1);
  stock(f, w.sort, w.rest, look.mag * 2, mid + 1, true);
  const y = lift(f) ? topOf(f) - 11 - lift(f) : topOf(f) - (f.ui.touch ? 47 : 33);
  // (wie sie heißen, sagt das Bild)
  return say(f, w, all, last, f.cx, y, null) ? null : { x: f.cx - 4, y: y - 3 };
}

/** ... und das Leben steht dann zwischen ihnen, über den Patronen: links das Herz, rechts der Sprung */
export const between = ({ ui }: Frame): { life: Shift; dash: Shift } => ({ life: { fromMid: -REST - WIDE - 8, y: -20 - nose(ui) }, dash: { fromMid: REST + WIDE - 53, y: -1 - nose(ui) } });
