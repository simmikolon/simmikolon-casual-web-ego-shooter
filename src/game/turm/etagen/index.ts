// Die Etagen des Corvin Tower, von unten nach oben. Gebaut wird eine erst, wenn man sie betritt, und dann bleibt sie liegen.
import type { Himmelsname } from '../../../art/himmel';
import type { ArenaDef } from '../../arena-def';
import { aquarium } from './aquarium';
import { archiv } from './archiv';
import { bad } from './bad';
import { buero } from './buero';
import { callcenter } from './callcenter';
import { casino } from './casino';
import { chefetage } from './chefetage';
import { dach } from './dach';
import { garten } from './garten';
import { grossrechner } from './grossrechner';
import { hotel } from './hotel';
import { kabine } from './kabine';
import { kanal } from './kanal';
import { kapelle } from './kapelle';
import { labor } from './labor';
import { lobby } from './lobby';
import { personal } from './personal';
import { post } from './post';
import { rechner } from './rechner';
import { rohbau } from './rohbau';
import { technik } from './technik';
import { tresor } from './tresor';
import { wache } from './wache';
import { winden } from './winden';

/**
 * `nr`: das Stockwerk – daran erkennt der Spielstand die Etage, auch wenn neue dazwischenkommen; `fuerst`: am Ende wartet
 * einer, und zwar so stark wie anderswo der so vielte (einer dazwischen macht die danach also nicht stärker); `hoch`: so viele
 * Meter liegt sie über der Straße; `blick`: die Stadt auf der Fahrt dorthin, und aus welcher Höhe sie gemalt ist (art/himmel/index.ts);
 * `steckt`: auf dieser Fahrt bleibt der Aufzug hängen
 */
const BAUEN: { nr: number; name: string; bau: () => ArenaDef; fuerst?: number; hoch: number; blick: [Himmelsname, number]; steckt?: boolean }[] = [
  { nr: 0, name: 'THE LOBBY', bau: lobby, hoch: 2.1, blick: ['stadt_lobby', 2.1] },
  { nr: 2, name: '02 - THE MAIL ROOM', bau: post, hoch: 8.5, blick: ['stadt_04', 15] },
  { nr: 4, name: '04 - OPEN PLAN', bau: buero, hoch: 15, blick: ['stadt_04', 15] },
  { nr: 6, name: '06 - HUMAN RESOURCES', bau: personal, hoch: 21.5, blick: ['stadt_08', 28] },
  { nr: 8, name: '08 - THE SPA', bau: bad, hoch: 28, blick: ['stadt_08', 28] },
  { nr: 9, name: '09 - CALL CENTRE', bau: callcenter, hoch: 32, blick: ['stadt_11', 37] },
  { nr: 11, name: '11 - THE HOTEL', bau: hotel, hoch: 37, blick: ['stadt_11', 37] },
  { nr: 13, name: '13 - THE ARCHIVE', bau: archiv, hoch: 43, blick: ['stadt_17', 56], fuerst: 1 },
  { nr: 15, name: '15 - BOILER HOUSE', bau: technik, hoch: 49.5, blick: ['stadt_17', 56] },
  { nr: 17, name: '17 - THE LABS', bau: labor, hoch: 56, blick: ['stadt_17', 56] },
  { nr: 19, name: '19 - THE AQUARIUM', bau: aquarium, hoch: 63, blick: ['stadt_21', 70], fuerst: 1.5 },
  { nr: 20, name: '20 - SECURITY', bau: wache, hoch: 66.5, blick: ['stadt_21', 70] },
  { nr: 21, name: '21 - DATA CENTRE', bau: rechner, hoch: 70, blick: ['stadt_21', 70] },
  { nr: 23, name: '23 - THE CASINO', bau: casino, hoch: 77, blick: ['stadt_25', 84], fuerst: 2 },
  { nr: 25, name: '25 - UNFINISHED', bau: rohbau, hoch: 84, blick: ['stadt_25', 84] },
  { nr: 27, name: '27 - THE TREASURY', bau: tresor, hoch: 91, blick: ['stadt_30', 102] },
  { nr: 28, name: '28 - THE CHAPEL', bau: kapelle, hoch: 95, blick: ['stadt_30', 102] },
  { nr: 30, name: '30 - EXECUTIVES', bau: chefetage, hoch: 102, blick: ['stadt_30', 102], fuerst: 3 },
  { nr: 31, name: '31 - THE AIR DUCTS', bau: kanal, hoch: 106, blick: ['stadt_30', 102], steckt: true },
  { nr: 32, name: '32 - THE MAINFRAME', bau: grossrechner, hoch: 110, blick: ['stadt_34', 118] },
  { nr: 34, name: '34 - SKY GARDEN', bau: garten, hoch: 118, blick: ['stadt_34', 118] },
  { nr: 36, name: '36 - MACHINE ROOM', bau: winden, hoch: 127, blick: ['stadt_dach', 136] },
  { nr: 40, name: 'THE ROOF', bau: dach, hoch: 136, blick: ['stadt_dach', 136], fuerst: 4 },
];
const RAENGE = BAUEN.flatMap((e) => e.fuerst ?? []);
export const ETAGEN = BAUEN.length;
export const etagenName = (i: number): string => BAUEN[i].name;
/** Das Stockwerk zur Etage – und zurück (-1: gibt es nicht) */
export const stockwerk = (i: number): number => BAUEN[i].nr;
export const etageZu = (nr: number): number => BAUEN.findIndex((e) => e.nr === nr);

const fertig: ArenaDef[] = [];
export function etage(i: number): ArenaDef {
  if (fertig[i]) return fertig[i];
  const def = BAUEN[i].bau();
  return (fertig[i] = { ...def, turm: { ...def.turm!, etage: i, gefallen: BAUEN.slice(0, i).filter((e) => e.fuerst).length, raenge: RAENGE } });
}

/** Die Fahrt hinauf zu dieser Etage (ab 1) */
const fahrten: ArenaDef[] = [];
export function fahrt(i: number): ArenaDef {
  if (fahrten[i]) return fahrten[i];
  const { turm } = etage(i);
  const { hoch, blick, steckt } = BAUEN[i];
  const def = kabine(i, BAUEN[i - 1].hoch, hoch, blick[1], blick[0], turm!.label, steckt);
  return (fahrten[i] = { ...def, turm: { ...def.turm!, etage: i } });
}
