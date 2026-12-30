// Alle Arenen in der Reihenfolge, in der sie freigeschaltet werden.
import type { ArenaDef } from '../arena-def';
import { BEINHAUS } from './beinhaus';
import { FROSTWARTE } from './frostwarte';
import { GRUFT } from './gruft';
import { HOELLE } from './hoelle';
import { NEBELKLAMM } from './klamm';
import { KRYPTA } from './krypta';
import { LABOR } from './labor';
import { STUFENSTADT } from './stufenstadt';
import { STURMFESTE } from './sturmfeste';
import { WALSTATT } from './walstatt';

export const ARENAS: ArenaDef[] = [GRUFT, KRYPTA, BEINHAUS, STUFENSTADT, STURMFESTE, FROSTWARTE, HOELLE, LABOR, NEBELKLAMM, WALSTATT];
