// Alle Arenen in der Reihenfolge, in der sie freigeschaltet werden.
import type { ArenaDef } from '../arena-def';
import { BEINHAUS } from './beinhaus';
import { GRUFT } from './gruft';
import { HOELLE } from './hoelle';
import { NEBELKLAMM } from './klamm';
import { KRYPTA } from './krypta';
import { MAHLSTROM } from './mahlstrom';
import { RABENSTEIN } from './rabenstein';
import { SONNENGRAB } from './sonnengrab';

export const ARENAS: ArenaDef[] = [GRUFT, MAHLSTROM, KRYPTA, BEINHAUS, RABENSTEIN, HOELLE, NEBELKLAMM, SONNENGRAB];
