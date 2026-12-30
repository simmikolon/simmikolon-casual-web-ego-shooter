// Woraus welche Kachel ist: danach richtet sich, wie verfeinern.ts sie behandelt. Was hier nicht steht, ist grober Stein – Mauern, Pflaster, Stufen.
import { T } from '../ids';
import { FELS, GLATT, STEIN, ZIER, type Stoff } from './verfeinern';

const STOFFE = new Map<number, Stoff>();
const aus = (s: Stoff, ...ids: number[]): void => ids.forEach((i) => STOFFE.set(i, s));

// ---- Hölle
aus(FELS, T.HELL_ROCK, T.HELL_ROCK2, T.HELL_VEIN, T.HELL_CROWN, T.HELL_CLIFF, T.HELL_LEDGE, T.HELL_SPIRE, T.HELL_SPIRE2, T.HELL_SPIRE_TOP);
aus(ZIER, T.HELL_CHAINS, T.HELL_FORGE, T.HELL_TRIM, T.HELL_PILLAR, T.HELL_PILLAR_TOP, T.HELL_TIER, T.HELL_COLUMN, T.HELL_SARC, T.HELL_SARCTOP);
aus(GLATT, T.HELL_CELL);

export const stoffVon = (id: number): Stoff => STOFFE.get(id) ?? STEIN;
