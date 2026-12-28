// Zum Ansehen, noch ohne Spielregeln: ?entwurf=eins legt dem Spieler die neue Basiswaffe (art/waffen/relikt.ts) in die Hand, statt
// der, die er trägt. Ohne Namen zeigt ?entwurf alle reihum. Geschossen wird dabei weiter mit der alten.
import type { Bild } from '../art/waffen/bank';
import { koerne } from '../art/waffen/bank';
import { LEVEL_COLORS } from '../game/data/arms';
import { params } from '../params';
import type { Frame } from './face';
import { hang, light, lit, place, sprite } from './hand';
import { WHITE } from './kit';

/** So lange liegt jeder Entwurf in der Hand (s) */
const EACH = 5;
const wish = params.get('entwurf');
let all: Record<string, { bild: () => Bild; muendung: [number, number][] }> | null = null;
if (wish !== null) void import('../art/waffen/relikt').then((m) => (all = m.ENTWUERFE));

/** true: ein Entwurf liegt in der Hand, die alte Waffe bleibt weg */
export function drawEntwurf(f: Frame): boolean {
  if (wish === null) return false;
  if (!all) return true;
  const { r, g } = f;
  const names = Object.keys(all);
  const name = wish in all ? wish : names[Math.floor(g.time / EACH) % names.length];
  koerne(1);
  light(f);
  const { bild, muendung } = all[name];
  const s = sprite(place(r), 'entwurf_' + name, bild);
  if (!s) return true;
  const { x, y } = hang(f);
  const kick = Math.round(Math.max(g.gun.kicks[0], g.gun.kicks[1]) * 6);
  // (wechselt der Entwurf, kommt der nächste von unten hoch)
  const up = wish in all ? 0 : Math.round(110 * Math.max(0, 1 - (g.time % EACH) / 0.25) ** 2);
  if (g.gun.muzzle > 0.3) {
    const [mx, my] = muendung[g.gun.side % muendung.length];
    const at = g.core && !g.dead ? `flash_${g.core}${g.gun.flashIdx & 1}` : 'flash' + g.gun.flashIdx;
    r.hands.sprite2d(at, x + mx - 38, y + my + kick - 38, 1, g.core ? WHITE : LEVEL_COLORS[g.level], 1);
  }
  r.hands.sprite2d(s.name, x + s.x, y + s.y + kick + up, 1, WHITE, 0, 1, lit);
  return true;
}
