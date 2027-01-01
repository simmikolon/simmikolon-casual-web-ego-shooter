// Alle Arenen in der Reihenfolge, in der sie freigeschaltet werden.
import type { ArenaDef } from '../arena-def';
import { ABSTIEG } from './abstieg';
import { BEINHAUS } from './beinhaus';
import { GRUFT } from './gruft';
import { HOELLE } from './hoelle';
import { KATAKOMBEN } from './katakomben';
import { NEBELKLAMM } from './klamm';
import { KRYPTA } from './krypta';
import { RABENSTEIN } from './rabenstein';
import { SONNENGRAB } from './sonnengrab';
import { ZWINGBURG } from './zwingburg';

export const ARENAS: ArenaDef[] = [GRUFT, KRYPTA, BEINHAUS, RABENSTEIN, HOELLE, NEBELKLAMM, SONNENGRAB, ABSTIEG, ZWINGBURG, KATAKOMBEN];
