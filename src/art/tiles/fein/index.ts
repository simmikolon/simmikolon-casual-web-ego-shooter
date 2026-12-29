// Feine Kacheln (64 × 64): Gesichter, Gebein und Kerzen, die in Wänden und Böden stecken. Sie ersetzen die Kachel gleicher Nummer;
// gezeichnet werden sie erst, wenn eine Karte sie braucht (gfx/renderer.ts, packTiles).
import type { Pix } from '../../../gfx/pix';
import { beinhausFein } from './beinhaus';
import { bodenFein } from './boden';
import { chorFein } from './chor';
import { gebeinFein } from './gebein';
import { hoelleFein } from './hoelle';
import { klammFein } from './klamm';
import { klosterFein } from './kloster';
import { kryptaFein } from './krypta';
import { orgelFein } from './orgel';
import { siedereiFein } from './siederei';
import { maskeFein } from './totenmaske';
import type { Fein } from './werk';

const FEINE: Fein = { ...gebeinFein, ...beinhausFein, ...hoelleFein, ...klammFein, ...klosterFein, ...kryptaFein, ...maskeFein, ...orgelFein, ...bodenFein, ...chorFein, ...siedereiFein };

const drawn = new Map<number, Pix>();

/** Gibt es diese Kachel in fein? */
export const isFine = (id: number): boolean => id in FEINE;

/** Die feine Fassung dieser Kachel, falls es eine gibt */
export function fineTile(id: number): Pix | undefined {
  let p = drawn.get(id);
  if (!p && isFine(id)) drawn.set(id, (p = FEINE[id]()));
  return p;
}
