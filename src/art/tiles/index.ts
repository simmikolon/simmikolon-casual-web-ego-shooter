// Prozedural erzeugte 32x32-Texturen für Wände, Böden und Decken.
import { Pix } from '../../gfx/pix';
import { beinhausTiles } from './beinhaus';
import { erdgeschossTiles } from './erdgeschoss';
import { forumTiles } from './forum';
import { frostTiles } from './frost';
import { hoelleTiles } from './hoelle';
import { T, TILE } from './ids';
import { klammTiles } from './klamm';
import { klosterTiles } from './kloster';
import { kontorTiles } from './kontor';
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

/** Polierte Böden und nasser Asphalt: in ihnen spiegelt sich, was darüber steht (ArenaDef.mirrors) */
const GLOSS = [
  T.E0_HALL, T.E0_HALL2, T.E0_HALL_DIA, T.E0_HALL_EDGE_Z, T.E0_HALL_EDGE_X, T.E0_ONYX_FLOOR, T.E0_ONYX_FLOOR2, T.E0_LIFT_FLOOR, T.E0_LIFT_FLOOR2,
  T.E0_ASPHALT, T.E0_ASPHALT2, T.E0_ASPHALT_LINE, T.E0_CROSSWALK, T.E0_MANHOLE, T.E0_PAVING, T.E0_PAVING2, T.E0_GRATE,
  T.E1_TERR, T.E1_TERR2, T.E1_STAR, T.E1_BORDER_Z, T.E1_BORDER_X, T.E1_GALLERY, T.E1_GALLERY2, T.E1_BANK_FLOOR, T.E1_BANK_FLOOR2, T.E1_LACQUER, T.E1_LACQUER2, T.E1_TERRACE, T.E1_TERRACE2, T.E1_BATH_FLOOR,
];

/** Lichtdecken und Milchglas: große Flächen, die ruhig leuchten und nicht überstrahlen */
const SOFT = [
  T.E1_LAY, T.E1_LAY2, T.E1_LAY3, T.E1_CLERE, T.E1_CLERE_UP, T.E1_CORNICE, T.E1_COFFER_LAMP, T.E1_PLASTER_LAMP, T.E1_SKYLIGHT, T.E1_SKYLIGHT_LIT, T.E1_STEEL_LAMP, T.E1_PAD_EDGE, T.E1_COL_RING, T.E1_STAIRFRONT, T.E1_ISLAND, T.E1_TUBES, T.E1_TUBES_BASE, T.E1_BAR, T.E1_SWITCH_HEAD,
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
  kontorTiles(list);

  for (let i = 0; i < T.COUNT; i++) if (!list[i]) throw new Error('Kachel ' + i + ' fehlt');
  const data = new Uint8Array(T.COUNT * TILE * TILE * 4);
  list.forEach((p, i) => data.set(p.d, i * TILE * TILE * 4));
  // was im Turm am Stromnetz hängt, trägt ein eigenes Leuchten: es erlischt, wenn der Strom ausfällt
  for (const i of MAINS) for (let k = i * TILE * TILE * 4 + 3; k < (i + 1) * TILE * TILE * 4; k += 4) if (data[k] === 128) data[k] = 144;
  for (const i of SOFT) for (let k = i * TILE * TILE * 4 + 3; k < (i + 1) * TILE * TILE * 4; k += 4) if (data[k] === 128) data[k] = 160;
  for (const i of GLOSS) for (let k = i * TILE * TILE * 4 + 3; k < (i + 1) * TILE * TILE * 4; k += 4) if (data[k] === 255) data[k] = 220;
  return { data, list };
}
