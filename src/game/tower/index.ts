// Modus Turmsturm: die Etagen des Turms, von unten nach oben. Sie stehen bewusst nicht in der Liste der
// Arenen (arenas/index.ts): Freischaltung, Bestwerte und Auswahl der Arenen bleiben davon unberührt.
import type { ArenaDef } from '../arena-def';
import { ETAGE1 } from './etage1';
import { ETAGE2 } from './etage2';
import { ETAGE3 } from './etage3';
import { ETAGE4 } from './etage4';

export const FLOORS: ArenaDef[] = [ETAGE1, ETAGE2, ETAGE3, ETAGE4];
/** Name des Modus und des Hauses */
export const TOWER_NAME = 'TURMSTURM';
export const TOWER_HOUSE = 'ZENIT-TURM';
