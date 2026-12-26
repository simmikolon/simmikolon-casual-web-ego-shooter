// Prozedural erzeugte 32x32-Texturen für Wände, Böden und Decken.
import { Pix } from '../../gfx/pix';
import { bahnhofTiles } from './bahnhof';
import { beinhausTiles } from './beinhaus';
import { erdgeschossTiles } from './erdgeschoss';
import { forumTiles } from './forum';
import { frostTiles } from './frost';
import { grandhotelTiles } from './grandhotel';
import { hoelleTiles } from './hoelle';
import { T, TILE } from './ids';
import { klammTiles } from './klamm';
import { klosterTiles } from './kloster';
import { kontorTiles } from './kontor';
import { kryptaTiles } from './krypta';
import { laborTiles } from './labor';
import { neonTiles } from './neon';
import { stadtTiles } from './stadt';
import { sturmTiles } from './sturm';
import { turmTiles } from './turm';
import { verwaltungTiles } from './verwaltung';
import { zugTiles } from './zug';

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
  T.E2_FOY_FLOOR, T.E2_FOY_FLOOR2, T.E2_ROSETTE, T.E2_SCALLOP, T.E2_SCALLOP2, T.E2_MOSAIC, T.E2_MOSAIC2, T.E2_WAVE, T.E2_WAVE2, T.E2_DECK, T.E2_DECK2, T.E2_GUTTER_X, T.E2_GUTTER_Z, T.E2_HAMMAM_FLOOR, T.E2_HAMMAM_FLOOR2, T.E2_TUNNEL_FLOOR,
  T.E2_CAS_LACQ, T.E2_CAS_LACQ2,
  T.E3_TERR, T.E3_TERR_DEEP, T.E3_TERR_HONEY, T.E3_TERR_CUT, T.E3_TERR_CUT + 1, T.E3_TERR_CUT + 2, T.E3_TERR_CUT + 3, T.E3_TERR_CUT + 4, T.E3_TERR_CUT + 5, T.E3_TERR_CUT + 6, T.E3_TERR_CUT + 7,
  T.E3_CON_FLOOR, T.E3_CON_FLOOR2, T.E3_BUF_FLOOR, T.E3_BUF_FLOOR2, T.E3_PLAT, T.E3_PLAT2, T.E3_EDGE_N, T.E3_EDGE_S, T.E3_LOUNGE_FLOOR, T.E3_LOUNGE_FLOOR2, T.E3_END_FLOOR, T.E3_END_FLOOR2,
  T.N_ASPH, T.N_ASPH2, T.N_LANE, T.N_ZEBRA, T.N_STOP, T.N_HOLE, T.N_WALK, T.N_WALK2, T.N_DRAIN, T.N_TACT, T.N_SETT, T.N_SETT2, T.N_PLANK, T.N_PLANK2, T.N_WATER, T.N_QUAY,
  T.N_KFLOOR, T.N_WFLOOR, T.N_NFLOOR, T.N_CFLOOR, T.N_DANCE, T.N_STAGETOP, T.N_WCFLOOR, T.N_BFLOOR,
];

/** Lichtdecken und Milchglas: große Flächen, die ruhig leuchten und nicht überstrahlen */
const SOFT = [
  T.E1_LAY, T.E1_LAY2, T.E1_LAY3, T.E1_CLERE, T.E1_CLERE_UP, T.E1_CORNICE, T.E1_COFFER_LAMP, T.E1_PLASTER_LAMP, T.E1_SKYLIGHT, T.E1_SKYLIGHT_LIT, T.E1_STEEL_LAMP, T.E1_PAD_EDGE, T.E1_COL_RING, T.E1_STAIRFRONT, T.E1_ISLAND, T.E1_TUBES, T.E1_TUBES_BASE, T.E1_BAR, T.E1_SWITCH_HEAD,
  T.E2_FOY_TOP, T.E2_COURT_TOP, T.E2_DRUM, T.E2_DOME, T.E2_DOME2, T.E2_DOME_RIB, T.E2_DOME_SUN, T.E2_COFFER_LAMP, T.E2_STAIRFRONT, T.E2_DINE_TOP, T.E2_DINE_LAMP, T.E2_DECK_TOP, T.E2_DECK_LAMP, T.E2_GLASSB, T.E2_GLASSB2, T.E2_DOMESTAR, T.E2_ENGINE_LAMP, T.E2_ENGINE2, T.E2_POOL_WALL,
  T.E3_COL_CAP, T.E3_STAIRFRONT, T.E3_HALL_SCONCE, T.E3_ARCH, T.E3_ARCH_UP, T.E3_FRIEZE, T.E3_HALL_TOP, T.E3_DOME, T.E3_DOME2, T.E3_DOME_RIB, T.E3_DOME_SUN, T.E3_COFFER_LAMP, T.E3_SKY_LIT, T.E3_FIRST_TOP, T.E3_CAKES, T.E3_CAKES_TOP, T.E3_VAULT_LAMP, T.E3_SHED_LAMP, T.E3_ROOF3_LAMP, T.E3_DINER_LAMP, T.E3_LOUNGE_LAMP, T.E3_COMP_GLASS, T.E3_END_TOP, T.E3_END_LAMP, T.E3_BARS,
  T.N_KONB, T.N_KONB2, T.N_LAUND, T.N_RAMEN, T.N_FRIDGE, T.N_FRIDGE2, T.N_PAPER, T.N_AQUA, T.N_AQUA + 1, T.N_AQUA + 2, T.N_VEND, T.N_VEND + 1, T.N_VEND + 2, T.N_UP_WARM, T.N_UP_TV, T.N_UP_PINK, T.N_BR_WARM, T.N_CEIL_ICE,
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
  grandhotelTiles(list);
  bahnhofTiles(list);
  zugTiles(list);
  neonTiles(list);

  for (let i = 0; i < T.COUNT; i++) if (!list[i]) throw new Error('Kachel ' + i + ' fehlt');
  const data = new Uint8Array(T.COUNT * TILE * TILE * 4);
  list.forEach((p, i) => data.set(p.d, i * TILE * TILE * 4));
  // was im Turm am Stromnetz hängt, trägt ein eigenes Leuchten: es erlischt, wenn der Strom ausfällt
  for (const i of MAINS) for (let k = i * TILE * TILE * 4 + 3; k < (i + 1) * TILE * TILE * 4; k += 4) if (data[k] === 128) data[k] = 144;
  for (const i of SOFT) for (let k = i * TILE * TILE * 4 + 3; k < (i + 1) * TILE * TILE * 4; k += 4) if (data[k] === 128) data[k] = 160;
  for (const i of GLOSS) for (let k = i * TILE * TILE * 4 + 3; k < (i + 1) * TILE * TILE * 4; k += 4) if (data[k] === 255) data[k] = 220;
  return { data, list };
}
