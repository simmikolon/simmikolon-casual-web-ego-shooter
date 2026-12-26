// Modus Turmsturm: die Etagen des Turms, von unten nach oben. Sie stehen bewusst nicht in der Liste der
// Arenen (arenas/index.ts): Freischaltung, Bestwerte und Auswahl der Arenen bleiben davon unberührt. Den Anfang macht das
// Erdgeschoss (FloorDef.no = 0): man kommt von der Straße.
import type { ArenaDef } from '../arena-def';
import { ERDGESCHOSS } from './etage0';
import { ETAGE1 } from './etage1';
import { ETAGE2 } from './etage2';
import { ETAGE3 } from './etage3';
import { ETAGE4 } from './etage4';
import { ETAGE5 } from './etage5';
import { ETAGE6 } from './etage6';
import { ETAGE7 } from './etage7';

export const FLOORS: ArenaDef[] = [ERDGESCHOSS, ETAGE1, ETAGE2, ETAGE3, ETAGE4, ETAGE5, ETAGE6, ETAGE7];
/** So heißt eine Etage im Bild */
export const floorName = (no: number): string => (no === 0 ? 'ERDGESCHOSS' : 'ETAGE ' + no);
/** Name des Modus und des Hauses */
export const TOWER_NAME = 'TURMSTURM';
export const TOWER_HOUSE = 'ZENIT-TURM';
