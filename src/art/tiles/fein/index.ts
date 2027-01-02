// Feine Kacheln (64 × 64), von Hand gezeichnet oder gemeißelt (FEINE): Mauern und Böden, was an Gesichtern, Gebein und Kerzen darin steckt, Wasser und Glut;
// sie ersetzen die Kachel gleicher Nummer. In allen Arenen ist jede Kachel eine solche. Fehlt sie einmal, macht verfeinern.ts sie aus der
// groben, in Karten, die ganz umgestellt sind (ArenaDef.fein).
// Gezeichnet wird eine erst, wenn eine Karte sie braucht (gfx/renderer.ts, packTiles).
import type { Pix } from '../../../gfx/pix';
import { beinhausFein } from './beinhaus';
import { beinhausBoeden } from './beinhaus-boeden';
import { beinhausMauern } from './beinhaus-mauern';
import { bodenFein } from './boden';
import { bueroFein } from './buero';
import { bueroMoebel } from './buero-moebel';
import { bueroWaende } from './buero-waende';
import { turmNeuFein } from './turm-neu';
import { turmAmtFein } from './turm-amt';
import { turmDreiFein } from './turm-drei';
import { turmPostFein } from './turm-post';
import { turmLuftFein } from './turm-luft';
import { turmTechnikFein } from './turm-technik';
import { turmWacheFein } from './turm-wache';
import { chorFein } from './chor';
import { flussFein } from './fluss';
import { gebeinFein } from './gebein';
import { hoelleFein } from './hoelle';
import { hoelleBau } from './hoelle-bau';
import { hoelleFels } from './hoelle-fels';
import { hoelleObsidian } from './hoelle-obsidian';
import { hoelleOrteFein } from './hoelle-orte';
import { klammFein } from './klamm';
import { gruft } from './gruft';
import { klammBoeden } from './klamm-boeden';
import { klammFels } from './klamm-fels';
import { klammMauern } from './klamm-mauern';
import { klosterFein } from './kloster';
import { klosterBoeden } from './kloster-boeden';
import { klosterMauern } from './kloster-mauern';
import { klosterPfeiler } from './kloster-pfeiler';
import { klosterSaeulen } from './kloster-saeulen';
import { kryptaFein } from './krypta';
import { kryptaBoeden } from './krypta-boeden';
import { kryptaMauern } from './krypta-mauern';
import { kryptaPfeiler } from './krypta-pfeiler';
import { orgelFein } from './orgel';
import { siedereiFein } from './siederei';
import { maskeFein } from './totenmaske';
import { STEIN, verfeinern } from './verfeinern';
import { fern, type Fein } from './werk';
import { TILE } from '../ids';

const FEINE: Fein = { ...gebeinFein, ...beinhausFein, ...beinhausBoeden, ...beinhausMauern, ...hoelleFein, ...hoelleFels, ...hoelleBau, ...hoelleObsidian, ...hoelleOrteFein, ...klammFein, ...klammFels, ...klammBoeden, ...klammMauern, ...gruft, ...klosterFein, ...klosterBoeden, ...klosterMauern, ...klosterPfeiler, ...klosterSaeulen, ...kryptaFein, ...kryptaMauern, ...kryptaBoeden, ...kryptaPfeiler, ...maskeFein, ...orgelFein, ...bodenFein, ...chorFein, ...siedereiFein, ...flussFein, ...bueroFein, ...bueroWaende, ...bueroMoebel, ...turmNeuFein, ...turmDreiFein, ...turmAmtFein, ...turmTechnikFein, ...turmPostFein, ...turmWacheFein, ...turmLuftFein };

const drawn = new Map<number, Pix>();

/** Ist diese Kachel von Hand in fein gezeichnet? */
export const isFine = (id: number): boolean => id in FEINE;

/**
 * Die feine Fassung dieser Kachel, falls es eine gibt. Mit `grob` (alle groben Kacheln des Spiels hintereinander) bekommt auch jede andere eine:
 * dann ist die Karte ganz umgestellt (ArenaDef.fein)
 */
export function fineTile(id: number, grob?: Uint8Array): Pix | undefined {
  if (!isFine(id) && !grob) return undefined;
  let p = drawn.get(id);
  if (!p) {
    const size = TILE * TILE * 4;
    p = isFine(id) ? FEINE[id]() : verfeinern(grob!.slice(id * size, (id + 1) * size), STEIN, id);
    drawn.set(id, p);
  }
  return p;
}

/** Wie diese feine Kachel (p) in der Ferne aussieht, 32 × 32 – nichts, wenn wie die grobe: aus der ist sie dann ja hervorgegangen */
export const fernTile = (id: number, p: Pix): Uint8Array | undefined => (isFine(id) ? fern(p).d : undefined);
