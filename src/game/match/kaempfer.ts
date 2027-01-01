// Wer im Deathmatch mitspielt: der Spieler (match.ts) und jeder Söldner (rivale.ts). Die Regeln, die KI und die Geschosse kennen nur das hier – für sie
// ist der Spieler einer wie alle anderen.
import type { RGB } from '../../gfx/renderer';
import type { Enemy } from '../entities';

export interface Kaempfer {
  readonly name: string;
  readonly col: RGB;
  kills: number;
  tode: number;
  /** so viele, seit er das letzte Mal fiel */
  serie: number;
  /** wer ihn zuletzt traf, womit, und wann (match.zeit) */
  von: Kaempfer | null;
  womit: string;
  vonT: number;
  /** wann er zuletzt schoss (match.zeit): Das hört man */
  laut: number;
  readonly lebt: boolean;
  /** eben erst wieder aufgestanden: Ihm geschieht noch nichts */
  readonly gefeit: boolean;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly vx: number;
  readonly vz: number;
  /** sein Leib – der Spieler hat keinen */
  readonly leib: Enemy | null;
}
