// Die Etagen des Corvin Tower, von unten nach oben. Gebaut wird eine erst, wenn man sie betritt, und dann bleibt sie liegen.
import type { ArenaDef } from '../../arena-def';
import { archiv } from './archiv';
import { buero } from './buero';
import { chefetage } from './chefetage';
import { dach } from './dach';
import { lobby } from './lobby';
import { rechner } from './rechner';

const BAUEN: { name: string; bau: () => ArenaDef }[] = [
  { name: 'THE LOBBY', bau: lobby },
  { name: '04 - OPEN PLAN', bau: buero },
  { name: '13 - THE ARCHIVE', bau: archiv },
  { name: '21 - DATA CENTRE', bau: rechner },
  { name: '30 - EXECUTIVES', bau: chefetage },
  { name: 'THE ROOF', bau: dach },
];
export const ETAGEN = BAUEN.length;
export const etagenName = (i: number): string => BAUEN[i].name;

const fertig: ArenaDef[] = [];
export const etage = (i: number): ArenaDef => (fertig[i] ??= BAUEN[i].bau());
