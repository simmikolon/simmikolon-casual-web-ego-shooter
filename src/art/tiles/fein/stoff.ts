// Woraus welche Kachel ist: danach richtet sich, wie verfeinern.ts sie behandelt. Was hier nicht steht, ist grober Stein – Mauern, Pflaster, Stufen.
import { T } from '../ids';
import { ERDE, FELS, GLATT, HOLZ, HOLZ_HOCH, STEIN, ZIER, ZIER_ALT, type Stoff } from './verfeinern';

const STOFFE = new Map<number, Stoff>();
const aus = (s: Stoff, ...ids: number[]): void => ids.forEach((i) => STOFFE.set(i, s));
/** n Kacheln hintereinander ab id */
const ab = (id: number, n: number): number[] => Array.from({ length: n }, (_, k) => id + k);

// ---- überall
aus(ZIER, T.TOWN_PILLAR, T.TOWN_PILLAR_TOP, T.TOWN_TRIM);
aus(ZIER_ALT, T.OSS_VAULT, T.OSS_JAMB, T.OSS_SILL_H, T.OSS_SILL_V);
aus(HOLZ_HOCH, T.BRIDGE);
// ---- Beinhaus
aus(ZIER, T.OSS_BOX, T.OSS_BOXTOP, T.BH_RISER);
aus(GLATT, T.BH_CHOIR, T.BH_RUNE, T.BH_RUN_L, T.BH_RUN_R, T.BH_POT, T.BH_WATER);
aus(HOLZ, T.BH_TABLE);
aus(HOLZ_HOCH, T.BH_BEAMS);
// ---- Hölle
aus(FELS, T.HELL_ROCK, T.HELL_ROCK2, T.HELL_VEIN, T.HELL_CROWN, T.HELL_CLIFF, T.HELL_LEDGE, T.HELL_SPIRE, T.HELL_SPIRE2, T.HELL_SPIRE_TOP);
aus(ERDE, T.HELL_ASH, T.HELL_ASH2, T.HELL_ASH3);
aus(ZIER, T.HELL_CHAINS, T.HELL_FORGE, T.HELL_TRIM, T.HELL_PILLAR, T.HELL_PILLAR_TOP, T.HELL_TIER, T.HELL_COLUMN, T.HELL_SARC, T.HELL_SARCTOP);
aus(GLATT, T.HELL_CELL, T.HELL_BRAZIER, T.HELL_BRAZIER_TOP);
// ---- Nebelklamm
aus(
  FELS,
  T.KL_ROCK, T.KL_ROCK2, T.KL_ROCK_MOSS, T.KL_ROCK_WET, T.KL_ROCK_VEIN, T.KL_ROCK_VEIN_V, T.KL_ROCK_RUNE, T.KL_ROCK_RUNE2, T.KL_ROCK_FUNGUS, T.KL_ROCK_TOP,
  T.KL_GLUTROCK, T.KL_GLUTROCK2, T.KL_GLUTROCK_VEIN, T.KL_GLUTROCK_TOP, T.KL_CAVE_CEIL, T.KL_CAVE_FLOOR, T.KL_CAVE_FLOOR2, T.KL_CAVE_FLOOR3,
  T.KL_MOONSTONE, T.KL_MOONSTONE2, T.KL_MENHIR, T.KL_MENHIR2, T.KL_BOULDER,
);
aus(ERDE, T.KL_MOSS_FLOOR, T.KL_MOSS_FLOOR2, T.KL_MOSS_FLOOR3, T.KL_SHROOM_FLOOR, T.KL_SHROOM_FLOOR2, T.KL_EARTH, T.KL_EARTH2, T.KL_BOULDER_TOP);
aus(ZIER_ALT, T.KL_CREN, T.KL_CREN_G, T.KL_CREN_M, T.KL_CREN_V);
aus(ZIER, T.KL_WELL_TOP, T.KL_ARCH_PLAIN, T.KL_DOOR_ARCH, T.KL_TOMB, T.KL_TOMB_TOP);

export const stoffVon = (id: number): Stoff => STOFFE.get(id) ?? STEIN;
