// Corvin Tower, die Lüftung: verzinktes Blech, genietet und gefalzt, von innen verbeult – und was im Luftstrom hängen blieb.
import { hex, Pix, ramp } from '../../../gfx/pix';
import { mulberry32 } from '../../../core/util';
import { T, WET } from '../ids';
import { fahnen, flaeche, schwall, ton } from './buero-werk';
import { rauschen } from './meissel';
import type { Fein } from './werk';

const ZINK = ramp('#0e1114', '#1b2126', '#2b333a', '#3f4a52', '#586670', '#768692', '#9fb0bb');
const FILZ = ramp('#14130f', '#25231b', '#3b372a', '#56503c', '#726a50', '#8e8568');
const SCHWARZ = hex('#050608');

/** Eine Blechtafel: Flitter im Zink, Schlieren in Richtung des Luftzugs, ein Falz und Nieten am Rand. `kante`: dort sitzt er */
function blech(seed: number, hell: number, kante: 'rand' | 'quer' | 'keine'): Pix {
  const gross = rauschen(seed, 5),
    fein = rauschen(seed + 1, 15),
    korn = rauschen(seed + 2, 30);
  const p = flaeche(ZINK, (x, y) => {
    const falz = kante === 'quer' ? (y % 32 < 2 ? 0.26 : y % 32 < 4 ? -0.3 : 0) : kante === 'rand' ? (x < 2 || y < 2 ? 0.22 : x > 61 || y > 61 ? -0.26 : 0) : 0;
    return hell + (gross(x, y) - 0.5) * 0.24 + (Math.round(fein(x, y) * 5) / 5 - 0.5) * 0.1 + (korn(x, y) - 0.5) * 0.07 + falz;
  });
  if (kante === 'rand') for (let k = 7; k < 64; k += 12.5) for (const [x, y] of [[k, 5], [k, 58], [5, k], [58, k]]) p.disc(x, y, 1.5, 1.5, ZINK[5]), p.set(x + 1, y + 1, ZINK[0]);
  return p;
}
const nass = (): Pix => {
  const p = blech(7003, 0.34, 'rand'),
    a = rauschen(7010, 4);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (a(x, y) > 0.4) {
    const i = (y * 64 + x) * 4;
    for (let c = 0; c < 3; c++) p.d[i + c] = Math.round(p.d[i + c] * (c === 2 ? 0.66 : 0.46));
    p.d[i + 3] = WET;
  }
  return p;
};
/** Eine Beule nach innen: Jemand war schneller als die Klappe */
const beule = (): Pix => {
  const p = blech(7021, 0.46, 'rand');
  const rng = mulberry32(7022);
  for (const [cx, cy, r] of [[24, 27, 15], [43, 43, 10]]) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = Math.hypot(x, y * 1.15) / r;
    if (d > 1) continue;
    p.set(cx + x, cy + y, ton(ZINK, 0.46 + (x + y) / r * 0.34 * d + (d > 0.86 ? 0.14 : 0) + (rng() - 0.5) * 0.05, cx + x, cy + y));
  }
  for (let k = 0; k < 4; k++) p.line(33 + k * 4, 12, 27 + k * 4, 30, ZINK[0]), p.line(34 + k * 4, 12, 28 + k * 4, 30, ZINK[5]);
  return p;
};
/** Deckengitter: Lamellen vor einem schwarzen Loch */
const gitter = (): Pix => {
  const p = blech(7031, 0.42, 'rand');
  p.rect(6, 6, 52, 52, SCHWARZ);
  for (let y = 9; y < 57; y += 7) p.rect(6, y, 52, 3, ZINK[3]), p.rect(6, y, 52, 1, ZINK[5]);
  p.rect(30, 6, 4, 52, ZINK[2]);
  for (const [x, y] of [[4, 4], [59, 4], [4, 59], [59, 59]]) p.disc(x, y, 2, 2, ZINK[6]);
  return p;
};
/** Filtermatte: Falten, grau von dem, was die Luft mitbringt */
const filter = (): Pix => {
  const a = rauschen(7041, 4),
    b = rauschen(7042, 20);
  const p = flaeche(FILZ, (x, y) => 0.5 + Math.sin((x / 64) * Math.PI * 16) * 0.22 + (a(x, y) - 0.5) * 0.5 + (b(x, y) - 0.5) * 0.2);
  for (const k of [0, 60]) p.rect(0, k, 64, 4, ZINK[3]), p.rect(k, 0, 4, 64, ZINK[3]), p.rect(0, k, 64, 1, ZINK[5]);
  const rng = mulberry32(7043);
  for (let i = 0; i < 16; i++) {
    const x = 8 + rng() * 44,
      y = 10 + rng() * 30;
    p.line(x, y, x + rng() * 10 - 5, y + 8 + rng() * 12, FILZ[0]);
  }
  return p;
};
const mitBlut = (p: Pix, wand: boolean): Pix => {
  if (wand) fahnen(p, 7051, 0.3);
  schwall(p, 32, wand ? 26 : 32, wand ? 12 : 17, 7052);
  return p;
};

export const turmLuftFein: Fein = {
  [T.TU_LU_BODEN]: () => blech(7001, 0.38, 'rand'),
  [T.TU_LU_RIPPE]: () => blech(7002, 0.36, 'quer'),
  [T.TU_LU_NASS]: nass,
  [T.TU_LU_BLUT]: () => mitBlut(blech(7004, 0.36, 'rand'), false),
  [T.TU_LU_WAND]: () => blech(7011, 0.48, 'rand'),
  [T.TU_LU_BEULE]: beule,
  [T.TU_LU_WAND_BLUT]: () => mitBlut(blech(7012, 0.44, 'rand'), true),
  [T.TU_LU_DECKE]: () => blech(7013, 0.3, 'quer'),
  [T.TU_LU_GITTER]: gitter,
  [T.TU_LU_FILTER]: filter,
};
