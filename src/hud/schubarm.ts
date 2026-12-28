// Der Arm beim Schub nach vorn (gezeichnet in art/waffen/schubarm.ts): Er schießt von links unten ins Bild, der Ellbogen voran, die Waffe
// weicht ihm aus, und was er rammt, spürt man an ihm. Danach fällt er wieder weg. Zur Seite und nach hinten rammt man mit der Schulter:
// Da sieht man ihn nicht.
import { type Arm, armBilder, armName, siegel } from '../art/waffen/schubarm';
import { armBild } from '../art/waffen/relikt-vorrat';
import { clamp } from '../core/util';
import { PERKS } from '../game/data/perks';
import type { Dash } from '../game/dash';
import type { Game } from '../game/game';
import { emi } from '../gfx/pix';
import type { Frame } from './face';
import { grid, hang, lit, place, sprite } from './hand';
import { WHITE } from './kit';

/** Der Schub muss mindestens so weit nach vorn gehen (1 = genau dorthin, wohin er blickt) */
const AHEAD = 0.5;
/** Hochreißen, nach dem Schub noch stehen, wegsinken (s) */
const IN = 0.055,
  REST = 0.1,
  OUT = 0.17;

const which = (g: Game): Arm => ({ ram: g.perks.ram, glut: g.perks.ember > 0 });

/** 0..1: so weit ist er gerade oben */
export function raised({ since, span, ahead }: Dash): number {
  if (ahead < AHEAD || since > span + REST + OUT) return 0;
  const fall = clamp((since - span - REST) / OUT, 0, 1);
  return clamp(since / IN, 0, 1) * (1 - fall * fall);
}

/** Er wird gezeichnet, ehe man ihn braucht */
export function foreseeArm(g: Game): void {
  armBild(which(g));
}

export function drawArm(f: Frame): void {
  const { g, r, ui } = f;
  const { dash } = g;
  const up = raised(dash);
  if (up <= 0) return;
  const a = which(g);
  const bilder = armBild(a);
  if (!bilder) return;
  const out = r.hands;
  const { x: hx, y: hy } = hang(f, -1);
  // Er kommt von unten links und schießt einen Hauch über sein Ziel hinaus; der Aufprall wirft ihn zurück und lässt ihn zittern
  const k = 1 - up;
  const over = Math.max(0, 1 - Math.abs(dash.since - IN * 1.6) / IN) * 7;
  const { bump } = dash;
  const x = hx + grid(-70 * k + over - bump * 9 + Math.sin(ui.clock * 110) * bump * 3),
    y = hy + grid(120 * k * k + 26 * k - over + bump * 12 + Math.cos(ui.clock * 95) * bump * 3);
  const n = Math.floor(ui.clock * 16) % armBilder(a);
  const b = bilder[n];
  // ---- Schutzsiegel: ein Schild aus Licht, den er vor sich her stößt (also hinter ihm gezeichnet), solange noch eines hält
  if (g.wards > 0) {
    const w = sprite(place(r), 'schubschild', () => siegel(emi('#5f8fe0'), emi('#d8e8ff')));
    if (w) out.sprite2d(w.name, x + w.x - 22, y + w.y + 12, 1, PERKS.ward.col, 0.35 + bump * 0.5, up * (0.75 + bump * 0.25), WHITE);
  }
  const s = sprite(place(r), armName(a) + '_' + n, () => b);
  // (beim Aufprall blitzt das Eisen kurz auf)
  const hell = 1 + 0.35 * bump;
  if (s) out.sprite2d(s.name, x + s.x, y + s.y, 1, WHITE, a.glut ? 0.12 + bump * 0.1 : bump * 0.06, 1, [lit[0] * hell, lit[1] * hell, lit[2] * hell]);
}
