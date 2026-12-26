// Modus Turmsturm: die Etagen des Turms, von unten nach oben. Sie stehen bewusst nicht in der Liste der
// Arenen (arenas/index.ts): Freischaltung, Bestwerte und Auswahl der Arenen bleiben davon unberührt. Den Anfang macht das
// Erdgeschoss (FloorDef.no = 0): man kommt von der Straße. Hinter der obersten Etage stehen die Einsätze (FloorDef.solo):
// dieselbe Bande, dieselben Waffen, aber ein Ort für sich – kein Aufzug führt hin.
import type { ArenaDef } from '../arena-def';
import { ERDGESCHOSS } from './etage0';
import { ETAGE1 } from './etage1';
import { ETAGE2 } from './etage2';
import { ETAGE3 } from './etage3';
import { ETAGE4 } from './etage4';
import { ETAGE5 } from './etage5';
import { ETAGE6 } from './etage6';
import { ETAGE7 } from './etage7';
import { NEONVIERTEL } from './neon';

export const FLOORS: ArenaDef[] = [ERDGESCHOSS, ETAGE1, ETAGE2, ETAGE3, ETAGE4, ETAGE5, ETAGE6, ETAGE7, NEONVIERTEL];
/** So heißt eine Etage im Bild */
export const floorName = (no: number): string => (no === 0 ? 'ERDGESCHOSS' : no === NEONVIERTEL.tower!.no ? 'NEONVIERTEL' : 'ETAGE ' + no);
/** Die Etage, auf der der Aufzug nach dieser (ihrer Stelle in FLOORS) hält – -1: hier geht es nicht weiter, man hat gewonnen */
export const above = (i: number): number => (FLOORS[i].tower!.solo || !FLOORS[i + 1] || FLOORS[i + 1].tower!.solo ? -1 : i + 1);
/** Name des Modus und des Hauses */
export const TOWER_NAME = 'TURMSTURM';
export const TOWER_HOUSE = 'ZENIT-TURM';
