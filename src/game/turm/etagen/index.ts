// Die Etagen des Corvin Tower, von unten nach oben. Gebaut wird eine erst, wenn man sie betritt, und dann bleibt sie liegen.
import type { ArenaDef } from '../../arena-def';
import { archiv } from './archiv';
import { bad } from './bad';
import { buero } from './buero';
import { chefetage } from './chefetage';
import { dach } from './dach';
import { garten } from './garten';
import { kabine } from './kabine';
import { labor } from './labor';
import { lobby } from './lobby';
import { rechner } from './rechner';
import { rohbau } from './rohbau';

/** `fuerst`: am Ende der Etage wartet einer; `hoch`: so viele Meter liegt sie über der Straße (art/himmel/index.ts) */
const BAUEN: { name: string; bau: () => ArenaDef; fuerst?: boolean; hoch: number }[] = [
  { name: 'THE LOBBY', bau: lobby, hoch: 2.1 },
  { name: '04 - OPEN PLAN', bau: buero, hoch: 15 },
  { name: '08 - THE SPA', bau: bad, hoch: 28 },
  { name: '13 - THE ARCHIVE', bau: archiv, hoch: 43, fuerst: true },
  { name: '17 - THE LABS', bau: labor, hoch: 56 },
  { name: '21 - DATA CENTRE', bau: rechner, hoch: 70 },
  { name: '25 - UNFINISHED', bau: rohbau, hoch: 84 },
  { name: '30 - EXECUTIVES', bau: chefetage, hoch: 102, fuerst: true },
  { name: '34 - SKY GARDEN', bau: garten, hoch: 118 },
  { name: 'THE ROOF', bau: dach, hoch: 136, fuerst: true },
];
export const ETAGEN = BAUEN.length;
export const etagenName = (i: number): string => BAUEN[i].name;

const fertig: ArenaDef[] = [];
export function etage(i: number): ArenaDef {
  if (fertig[i]) return fertig[i];
  const def = BAUEN[i].bau();
  return (fertig[i] = { ...def, turm: { ...def.turm!, etage: i, gefallen: BAUEN.slice(0, i).filter((e) => e.fuerst).length } });
}

/** Die Fahrt hinauf zu dieser Etage (ab 1). Nur die dreizehnte hat kein eigenes Bild der Stadt: dort hat sie keine Fenster */
const fahrten: ArenaDef[] = [];
export function fahrt(i: number): ArenaDef {
  if (fahrten[i]) return fahrten[i];
  const { turm } = etage(i);
  const himmel = (['stadt_lobby', 'stadt_04', 'stadt_08', 'stadt_17', 'stadt_17', 'stadt_21', 'stadt_25', 'stadt_30', 'stadt_34', 'stadt_dach'] as const)[i];
  const def = kabine(i, BAUEN[i - 1].hoch, BAUEN[i].hoch, i === 3 ? BAUEN[4].hoch : BAUEN[i].hoch, himmel, turm!.label);
  return (fahrten[i] = { ...def, turm: { ...def.turm!, etage: i } });
}
