// Die Etagen des Corvin Tower, von unten nach oben. Gebaut wird eine erst, wenn man sie betritt, und dann bleibt sie liegen.
import type { ArenaDef } from '../../arena-def';
import { archiv } from './archiv';
import { bad } from './bad';
import { buero } from './buero';
import { chefetage } from './chefetage';
import { dach } from './dach';
import { garten } from './garten';
import { labor } from './labor';
import { lobby } from './lobby';
import { rechner } from './rechner';
import { rohbau } from './rohbau';

/** `fuerst`: am Ende der Etage wartet einer */
const BAUEN: { name: string; bau: () => ArenaDef; fuerst?: boolean }[] = [
  { name: 'THE LOBBY', bau: lobby },
  { name: '04 - OPEN PLAN', bau: buero },
  { name: '08 - THE SPA', bau: bad },
  { name: '13 - THE ARCHIVE', bau: archiv, fuerst: true },
  { name: '17 - THE LABS', bau: labor },
  { name: '21 - DATA CENTRE', bau: rechner },
  { name: '25 - UNFINISHED', bau: rohbau },
  { name: '30 - EXECUTIVES', bau: chefetage, fuerst: true },
  { name: '34 - SKY GARDEN', bau: garten },
  { name: 'THE ROOF', bau: dach, fuerst: true },
];
export const ETAGEN = BAUEN.length;
export const etagenName = (i: number): string => BAUEN[i].name;

const fertig: ArenaDef[] = [];
export function etage(i: number): ArenaDef {
  if (fertig[i]) return fertig[i];
  const def = BAUEN[i].bau();
  return (fertig[i] = { ...def, turm: { ...def.turm!, etage: i, gefallen: BAUEN.slice(0, i).filter((e) => e.fuerst).length } });
}
