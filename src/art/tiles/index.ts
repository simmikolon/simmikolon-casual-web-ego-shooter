// Prozedural erzeugte 32x32-Texturen für Wände, Böden und Decken.
import { Pix } from '../../gfx/pix';
import { beinhausTiles } from './beinhaus';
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

  for (let i = 0; i < T.COUNT; i++) if (!list[i]) throw new Error('Kachel ' + i + ' fehlt');
  const data = new Uint8Array(T.COUNT * TILE * TILE * 4);
  list.forEach((p, i) => data.set(p.d, i * TILE * TILE * 4));
  return { data, list };
}
