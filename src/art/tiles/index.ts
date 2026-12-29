// Prozedural erzeugte 32x32-Texturen für Wände, Böden und Decken.
import { Pix } from '../../gfx/pix';
import { abteiTiles } from './abtei';
import { acheronTiles } from './acheron';
import { beinhausTiles } from './beinhaus';
import { erdgeschossTiles } from './erdgeschoss';
import { forumTiles } from './forum';
import { frostTiles } from './frost';
import { hoelleTiles } from './hoelle';
import { POLISHED, T, TILE } from './ids';
import { klammTiles } from './klamm';
import { klosterTiles } from './kloster';
import { koenigeTiles } from './koenige';
import { kryptaTiles } from './krypta';
import { laborTiles } from './labor';
import { ossuarTiles } from './ossuar';
import { stadtTiles } from './stadt';
import { sturmTiles } from './sturm';
import { turmTiles } from './turm';
import { verwaltungTiles } from './verwaltung';

/** Leuchten, Röhren, Geräte: sie hängen am Netz */
const MAINS = [
  T.TW_CEIL_LAMP, T.TW_CEIL_SPOT, T.W8_CEIL_LAMP, T.W8_SLAT_SPOT, T.W8_LUMI, T.TW_VENDING,
  T.F4_CEIL_LAMP, T.F4_COFFER_LAMP, T.F4_HALL_SPOT, T.F4_MIRROR, T.F4_LINE, T.F4_STOVE_TOP, T.F4_ARCADE, T.F4_ARCADE2, T.F4_AQUA, T.F4_AQUA2, T.F4_MIX_TOP, T.F4_VITRINE, T.F4_BAR, T.F4_STEP,
];

/** Polierte Böden und nasser Asphalt: in ihnen spiegelt sich auf ganzer Fläche, was darüber steht (ArenaDef.mirrors) */
const GLOSS = [
  T.E0_HALL, T.E0_HALL2, T.E0_HALL_DIA, T.E0_HALL_EDGE_Z, T.E0_HALL_EDGE_X, T.E0_ONYX_FLOOR, T.E0_ONYX_FLOOR2, T.E0_LIFT_FLOOR, T.E0_LIFT_FLOOR2,
  T.E0_ASPHALT, T.E0_ASPHALT2, T.E0_ASPHALT_LINE, T.E0_CROSSWALK, T.E0_MANHOLE, T.E0_PAVING, T.E0_PAVING2, T.E0_GRATE,
  T.AC_TERRA, T.AC_TERRA2, T.AC_INLAY_X, T.AC_INLAY_Z, T.AC_PLAZA, T.AC_PLAZA2, T.AC_PLAZA_LED, T.AC_LABF, T.AC_LABF2, T.AC_DECK2,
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
  erdgeschossTiles(list);
  abteiTiles(list);
  koenigeTiles(list);
  ossuarTiles(list);
  acheronTiles(list);

  for (let i = 0; i < T.COUNT; i++) if (!list[i]) throw new Error('Kachel ' + i + ' fehlt');
  const data = new Uint8Array(T.COUNT * TILE * TILE * 4);
  list.forEach((p, i) => data.set(p.d, i * TILE * TILE * 4));
  // was im Turm am Stromnetz hängt, trägt ein eigenes Leuchten: es erlischt, wenn der Strom ausfällt
  for (const i of MAINS) for (let k = i * TILE * TILE * 4 + 3; k < (i + 1) * TILE * TILE * 4; k += 4) if (data[k] === 128) data[k] = 144;
  for (const i of GLOSS) for (let k = i * TILE * TILE * 4 + 3; k < (i + 1) * TILE * TILE * 4; k += 4) if (data[k] === 255) data[k] = POLISHED;
  return { data, list };
}
