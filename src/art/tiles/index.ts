// Prozedural erzeugte 32x32-Texturen für Wände, Böden und Decken.
import { Pix } from '../../gfx/pix';
import { beinhausTiles } from './beinhaus';
import { forumTiles } from './forum';
import { frostTiles } from './frost';
import { hoelleTiles } from './hoelle';
import { T, TILE } from './ids';
import { klammTiles } from './klamm';
import { klosterTiles } from './kloster';
import { kryptaTiles } from './krypta';
import { laborTiles } from './labor';
import { stadtTiles } from './stadt';
import { sturmTiles } from './sturm';
import { turmTiles } from './turm';
import { verwaltungTiles } from './verwaltung';

/** Leuchten, Röhren, Geräte: sie hängen am Netz */
const MAINS = [
  T.TW_CEIL_LAMP, T.TW_CEIL_SPOT, T.W8_CEIL_LAMP, T.W8_SLAT_SPOT, T.W8_LUMI, T.TW_VENDING,
  T.F4_CEIL_LAMP, T.F4_COFFER_LAMP, T.F4_HALL_SPOT, T.F4_MIRROR, T.F4_LINE, T.F4_STOVE_TOP, T.F4_ARCADE, T.F4_ARCADE2, T.F4_AQUA, T.F4_AQUA2, T.F4_MIX_TOP, T.F4_VITRINE, T.F4_BAR, T.F4_STEP,
];

export function buildTiles(): { data: Uint8Array; list: Pix[] } {
  const list: Pix[] = new Array(T.COUNT);
  klosterTiles(list);
  kryptaTiles(list);
  beinhausTiles(list);
  stadtTiles(list);
  sturmTiles(list);
  frostTiles(list);
  hoelleTiles(list);
  laborTiles(list);
  klammTiles(list);
  turmTiles(list);
  verwaltungTiles(list);
  forumTiles(list);

  for (let i = 0; i < T.COUNT; i++) if (!list[i]) throw new Error('Kachel ' + i + ' fehlt');
  const data = new Uint8Array(T.COUNT * TILE * TILE * 4);
  list.forEach((p, i) => data.set(p.d, i * TILE * TILE * 4));
  // was im Turm am Stromnetz hängt, trägt ein eigenes Leuchten: es erlischt, wenn der Strom ausfällt
  for (const i of MAINS) for (let k = i * TILE * TILE * 4 + 3; k < (i + 1) * TILE * TILE * 4; k += 4) if (data[k] === 128) data[k] = 144;
  return { data, list };
}
