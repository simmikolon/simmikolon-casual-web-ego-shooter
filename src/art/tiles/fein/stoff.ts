// Woraus welche Kachel ist: danach richtet sich, wie verfeinern.ts sie behandelt. Was hier nicht steht, ist grober Stein – Mauern, Pflaster, Stufen.
import { T } from '../ids';
import { FELS, GLATT, HOLZ, HOLZ_HOCH, STEIN, ZIER, type Stoff } from './verfeinern';

const STOFFE = new Map<number, Stoff>();
const aus = (s: Stoff, ...ids: number[]): void => ids.forEach((i) => STOFFE.set(i, s));

// ---- Beinhaus
aus(ZIER, T.BH_RISER);
aus(GLATT, T.BH_CHOIR, T.BH_RUNE, T.BH_RUN_L, T.BH_RUN_R, T.BH_POT, T.BH_WATER);
aus(HOLZ, T.BH_TABLE);
aus(HOLZ_HOCH, T.BH_BEAMS);
// ---- Hölle
aus(FELS, T.HELL_ROCK, T.HELL_ROCK2, T.HELL_VEIN, T.HELL_CROWN, T.HELL_CLIFF, T.HELL_LEDGE, T.HELL_SPIRE, T.HELL_SPIRE2, T.HELL_SPIRE_TOP);
aus(ZIER, T.HELL_CHAINS, T.HELL_FORGE, T.HELL_TRIM, T.HELL_PILLAR, T.HELL_PILLAR_TOP, T.HELL_TIER, T.HELL_COLUMN, T.HELL_SARC, T.HELL_SARCTOP);
aus(GLATT, T.HELL_CELL);

export const stoffVon = (id: number): Stoff => STOFFE.get(id) ?? STEIN;
