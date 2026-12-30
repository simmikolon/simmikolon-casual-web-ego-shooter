// Bewaffnung in Zahlen: die Stufen des Rauschs und die Kerne des Relikts (weapons/relic.ts).
import type { RGB } from '../../gfx/renderer';

/** So weit (in Zellen) muss ein Gegner in Sicht sein, damit der Rausch abkühlt: gibt es nichts zu schießen, hält er sich noch einen Augenblick */
export const HEAT_SIGHT = 20;
/** So viel heizt das ganze Leben eines Fürsten, gleich wie viel er hat: Die Stufe des Relikts hängt am Rausch, und vor ihm soll man nicht mit der kleinsten stehen */
export const HEAT_LORD = 5;

/** Eine Stufe des Rauschs: ab dieser Hitze gilt sie, so viel zählen die Punkte (`level`); ihr Ruf und ihre Farbe */
export interface Stage {
  level: number;
  at: number;
  name: string;
  col: RGB;
}
/** Es sind vier, und sie sind die Stufen I bis IV des Relikts */
export const STAGES: readonly Stage[] = [
  { level: 1, at: 0, name: 'STUFE I', col: [1, 0.85, 0.45] },
  { level: 2, at: 0.12, name: 'STUFE II', col: [1, 0.72, 0.22] },
  { level: 4, at: 0.32, name: 'STUFE III', col: [1, 0.94, 0.74] },
  { level: 6, at: 0.76, name: 'STUFE IV', col: [0.7, 0.4, 1] },
];
/** Die Stufe zu dieser Hitze */
export const stageOf = (heat: number): Stage => STAGES.reduce((a, s) => (heat >= s.at ? s : a));
/** ... und die mit diesem Level */
export const stageAt = (level: number): Stage => STAGES.find((s) => s.level === level) ?? STAGES[0];
/** So lange (s) hält sich eine Stufe noch, wenn es für sie schon zu kalt ist */
export const CLINGS = 5;

// ---------------------------------------------------------------- Kerne

export type CoreKind = 'arc' | 'blast' | 'plasma' | 'saw' | 'burn' | 'lead';
/**
 * Jeder Kern gibt dem Relikt einen anderen Kopf; er bleibt darin, bis man ihn am Altar tauscht.
 * `desc`: was die Waffe mit ihm tut, in einer Zeile. `nova`: so heißt die Entladung, solange er
 * geladen ist (siehe Discharge.nova).
 */
export const CORES: Record<CoreKind, { name: string; desc: string; col: RGB; nova: string }> = {
  arc: { name: 'BLITZ', desc: 'SPRINGT VON GEGNER ZU GEGNER', col: [0.3, 0.88, 1], nova: 'GEWITTER' },
  blast: { name: 'SPRENG', desc: 'SCHWER: JEDER SCHUSS EXPLODIERT', col: [1, 0.9, 0.3], nova: 'SPERRFEUER' },
  plasma: { name: 'PLASMA', desc: 'DAUERFEUER, DAS SCHILDE BRICHT', col: [1, 0.36, 0.9], nova: 'PLASMASTURM' },
  saw: { name: 'SÄGE', desc: 'DURCHSCHLÄGT ALLES, PRALLT AB', col: [1, 0.22, 0.26], nova: 'SÄGENKRANZ' },
  burn: { name: 'BRAND', desc: 'FÜR NAH: SETZT ALLES IN BRAND', col: [1, 0.52, 0.14], nova: 'FEUERSTURM' },
  lead: { name: 'BLEI', desc: 'MG: SCHNELL, GENAU, WEIT', col: [0.66, 1, 0.26], nova: 'KUGELHAGEL' },
};
export const CORE_KINDS = Object.keys(CORES) as CoreKind[];
