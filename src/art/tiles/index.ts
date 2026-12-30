// Prozedural erzeugte 32x32-Texturen für Wände, Böden und Decken. Kacheln mit Gesichtern, Gebein und Kerzen sind 64x64 und stehen in fein/.
import { Pix } from '../../gfx/pix';
import { abteiTiles } from './abtei';
import { beinhausTiles } from './beinhaus';
import { isFine } from './fein';
import { hoelleTiles } from './hoelle';
import { T, TILE } from './ids';
import { klammTiles } from './klamm';
import { klosterTiles } from './kloster';
import { koenigeTiles } from './koenige';
import { kryptaTiles } from './krypta';
import { ossuarTiles } from './ossuar';
import { stadtTiles } from './stadt';

export function buildTiles(): { data: Uint8Array; list: Pix[] } {
  const list: Pix[] = new Array(T.COUNT);
  klosterTiles(list);
  kryptaTiles(list);
  beinhausTiles(list);
  stadtTiles(list);
  hoelleTiles(list);
  klammTiles(list);
  abteiTiles(list);
  koenigeTiles(list);
  ossuarTiles(list);

  for (const [name, i] of Object.entries(T)) if (i < T.COUNT && !list[i] && !isFine(i)) throw new Error('Kachel ' + name + ' fehlt');
  const data = new Uint8Array(T.COUNT * TILE * TILE * 4);
  list.forEach((p, i) => p && data.set(p.d, i * TILE * TILE * 4));
  return { data, list };
}
