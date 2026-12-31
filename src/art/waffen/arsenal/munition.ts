// Die Munition, die man wechseln kann, Patrone für Patrone: gewöhnliches Schrot, Explosionsgeschosse, Super Schrot, Dum-Dum. Die Waffen dazu sehen
// immer gleich aus; was in ihnen steckt, sagt die Anzeige (hud/arsenal.ts). Hier stehen die Stoffe der Patronen und wie sie einzeln aussehen – in der
// Hand beim Laden, als Fundstück und in ihrer Schachtel (fund.ts).
import { hex, ramp } from '../../../gfx/pix';
import type { V3 } from '../../puppe';
import type { Bank, Ort, Stoff } from '../bank';
import { MESSING } from '../faust';

/** Was in die Flinten passt, außer gewöhnlichem Schrot */
export type Patrone = 'spreng' | 'super';

/** Schrot: grüne Hülse */
export const SCHROT: Stoff = { ramp: ramp('#07120c', '#123021', '#1f5237', '#34774f', '#5fa577'), blank: 0.35, tief: 0.02 };
/** Explosionsgeschosse: schwarz, vorn schaut die orange Spitze heraus */
const SPRENG: Stoff = { ramp: ramp('#06060a', '#12131b', '#21232f', '#363a49', '#5b6176'), blank: 0.4, tief: 0.02 };
const ZUENDER: Stoff = { ramp: ramp('#3a1a04', '#8a4206', '#dd7a10', '#ffab34', '#ffdc94'), blank: 0.4, tief: 0.02 };
/** Super Schrot: beerenfarben und länger, mit hohem Messingfuß */
const SUPER: Stoff = { ramp: ramp('#190720', '#3f1149', '#742280', '#ac40b4', '#e287e0'), blank: 0.4, tief: 0.02 };
const KUPFER: Stoff = { ramp: ramp('#24100a', '#5a2c18', '#985232', '#d08858', '#f6c79c'), blank: 0.45, tief: 0.02 };
const BLEI: Stoff = { ramp: ramp('#0c0d13', '#23252f', '#454957', '#737988', '#a9b0bd'), blank: 0.3, tief: 0.02 };

/** Eine Flintenpatrone von `h` (die Mitte ihres Fußes) in Richtung `d`; `k` = so dick (cm) */
export function flintenpatrone(b: Bank, q: Ort, h: V3, d: V3, sorte: Patrone | undefined, gruppe: number, k = 1.05): void {
  const p = (t: number): V3 => [h[0] + d[0] * t, h[1] + d[1] * t, h[2] + d[2] * t];
  const u = k / 1.05;
  const fuss = sorte === 'super' ? 2.4 : 1.5;
  b.rohr(b.teil(q, sorte === 'super' ? SUPER : sorte === 'spreng' ? SPRENG : SCHROT, { group: gruppe }), p((fuss - 0.1) * u), p((sorte === 'super' ? 7.2 : sorte === 'spreng' ? 5.6 : 6.4) * u), k, k, 12);
  b.rohr(b.teil(q, MESSING, { group: gruppe }), p(0), p(fuss * u), k * 1.067, k * 1.067, 12);
  if (sorte !== 'spreng') return;
  const z = b.teil(q, ZUENDER, { group: gruppe });
  b.rohr(z, p(5.6 * u), p(6.6 * u), k * 0.92, k * 0.7, 12);
  b.rohr(z, p(6.6 * u), p(7.3 * u), k * 0.7, k * 0.24, 12);
}

/** Eine Pistolenpatrone mit eingesägter Spitze: Das Kupfer ist aufgebogen, in der Mitte sitzt das blanke Blei mit dem Kreuz. `k` = so dick (cm) */
export function dumdum(b: Bank, q: Ort, h: V3, d: V3, gruppe: number, k: number): void {
  const p = (t: number): V3 => [h[0] + d[0] * t * k, h[1] + d[1] * t * k, h[2] + d[2] * t * k];
  const m = b.teil(q, MESSING, { group: gruppe });
  b.rohr(m, p(0), p(0.3), k * 1.06, k * 1.06, 14);
  b.rohr(m, p(0.3), p(0.55), k * 0.84, k * 0.84, 14);
  b.rohr(m, p(0.55), p(3.5), k, k * 0.97, 14);
  const c = b.teil(q, KUPFER, { group: gruppe });
  b.rohr(c, p(3.5), p(4.3), k * 0.88, k * 0.82, 14);
  b.rohr(c, p(4.3), p(4.95), k * 0.82, k * 0.66, 14);
  const tief = hex('#0a0a10');
  // (das Kreuz: zwei Sägeschnitte quer über die Spitze, sie laufen ein Stück an den Seiten herab)
  const blei = b.teil(q, BLEI, { group: gruppe, tex: (s) => {
    const [u, v] = Math.abs(d[0]) > 0.8 ? [s.y - h[1], s.z - h[2]] : Math.abs(d[1]) > 0.8 ? [s.x - h[0], s.z - h[2]] : [s.x - h[0], s.y - h[1]];
    return Math.min(Math.abs(u), Math.abs(v)) < k * 0.13 ? tief : undefined;
  } });
  b.rohr(blei, p(4.95), p(5.35), k * 0.6, k * 0.42, 14);
}
