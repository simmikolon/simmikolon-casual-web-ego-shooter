// Bewaffnung: die Rausch-Stufen der MG, die Sonderwaffen und die Munitionskerne.
import type { RGB } from '../../gfx/renderer';

export const LEVEL_AT = [0, 0.12, 0.28, 0.46, 0.66, 0.86];
/** So weit (in Zellen) muss ein Gegner in Sicht sein, damit der Rausch abkühlt: gibt es nichts zu schießen, hält er sich */
export const HEAT_SIGHT = 20;
/** So viel heizt ein Punkt Schaden am Fürsten: er fällt nicht so schnell, und bis dahin soll die Waffe nicht erkalten */
export const HEAT_LORD = 0.008;
/** ... und mit dem Relikt sein ganzes Leben, gleich wie viel er hat: Dessen Stufe hängt am Rausch, und vor dem Fürsten soll man nicht mit der kleinsten stehen */
export const HEAT_LORD_RELIC = 5;
export const LEVEL_NAMES = ['', '', 'WARMGELAUFEN', 'DOPPEL-UZIS!', 'RASEND!', 'ROTGLUT!', 'BLUTRAUSCH!!'];
/** Farbe von Mündungsfeuer und Leuchtspur je Rausch-Level */
export const LEVEL_COLORS: RGB[] = [
  [1, 0.85, 0.45],
  [1, 0.85, 0.45],
  [1, 0.72, 0.3],
  [1, 0.5, 0.22],
  [1, 0.35, 0.5],
  [1, 0.3, 0.9],
  [0.75, 0.5, 1],
];

/** Eine Stufe des Rauschs: ab dieser Hitze gilt sie, so viel zählen die Punkte (`level`); ihr Ruf und ihre Farbe */
export interface Stage {
  level: number;
  at: number;
  name: string;
  col: RGB;
}
export const CRYPT_STAGES: readonly Stage[] = LEVEL_AT.map((at, i) => ({ level: i + 1, at, name: LEVEL_NAMES[i + 1], col: LEVEL_COLORS[i + 1] }));
/**
 * Mit dem Relikt (weapons/relic.ts) sind es vier, und sie sind seine Stufen I bis IV. `level` überspringt dabei, was wegfällt – so gilt
 * die Entladung für beide.
 */
export const RELIC_STAGES: readonly Stage[] = [
  { level: 1, at: 0, name: 'STUFE I', col: [1, 0.85, 0.45] },
  { level: 2, at: 0.12, name: 'STUFE II', col: [1, 0.72, 0.22] },
  { level: 4, at: 0.32, name: 'STUFE III', col: [1, 0.94, 0.74] },
  { level: 6, at: 0.76, name: 'STUFE IV', col: [0.7, 0.4, 1] },
];
/** Die Stufe zu dieser Hitze */
export const stageOf = (stages: readonly Stage[], heat: number): Stage => stages.reduce((a, s) => (heat >= s.at ? s : a));
/** ... und die mit diesem Level */
export const stageAt = (stages: readonly Stage[], level: number): Stage => stages.find((s) => s.level === level) ?? stages[0];

// ---------------------------------------------------------------- Waffenformen

/** Ab diesem Rausch-Level tauscht man die MG gegen zwei Uzis, die abwechselnd feuern ... */
export const TWIN_LEVEL = 3;
/** ... und ab diesem glühen deren Läufe: die Schüsse durchschlagen ein Monster */
export const HOT_LEVEL = 5;

// ---------------------------------------------------------------- Sonderwaffen

/**
 * Sonderwaffen: alle zwei Wellen liegt irgendwo in der Arena eine bereit. Sie haben begrenzte
 * Munition und ersetzen so lange MG bzw. Uzis; ist sie leer, kommt die alte Waffe zurück. Mit den
 * Kernen haben sie nichts zu tun – der Kern ruht, solange man eine von ihnen in der Hand hat.
 * `rate` = Schüsse je Sekunde, `reach` = so weit löst das Auto-Feuer aus.
 */
export type WeaponKind = 'shotgun' | 'chainsaw' | 'launcher' | 'plasma' | 'rocket';
export const WEAPONS: Record<WeaponKind, { name: string; desc: string; col: RGB; ammo: number; rate: number; from: number; reach: number }> = {
  shotgun: { name: 'FLINTE', desc: 'ZEHN SCHROTE AUF EINMAL - JE NÄHER, DESTO BÖSER', col: [1, 0.66, 0.32], ammo: 18, rate: 1.35, from: 2, reach: 9 },
  chainsaw: { name: 'KETTENSÄGE', desc: 'FEUER HALTEN UND HINEIN - WAS SIE FÄLLT, HEILT DICH', col: [1, 0.4, 0.22], ammo: 100, rate: 11, from: 2, reach: 2.1 },
  launcher: { name: 'GRANATWERFER', desc: 'GRANATEN SPRINGEN UM DIE ECKE UND REISSEN LÜCKEN', col: [0.66, 0.95, 0.36], ammo: 12, rate: 1.7, from: 4, reach: 12 },
  plasma: { name: 'PLASMAWERFER', desc: 'DAUERFEUER AUS GLÜHENDEN BOLZEN - BRICHT SCHILDE', col: [0.24, 1, 0.82], ammo: 90, rate: 11, from: 4, reach: 16 },
  rocket: { name: 'RAKETENWERFER', desc: 'EINE RAKETE, EIN KRATER - ZIEL AUF DIE MEUTE', col: [1, 0.5, 0.3], ammo: 6, rate: 0.95, from: 6, reach: 16 },
};
export const WEAPON_KINDS = Object.keys(WEAPONS) as WeaponKind[];

// ---------------------------------------------------------------- Munitionskerne

export type CoreKind = 'split' | 'arc' | 'burn' | 'frost' | 'blast' | 'ghost' | 'saw' | 'pull' | 'plasma' | 'lead';
/**
 * Laden die Waffe für kurze Zeit mit anderer Munition – jeder Kern macht aus ihr eine andere Waffe.
 * `desc`: der Rat, der beim ersten Aufsammeln eingeblendet wird. `from`: ab dieser Welle kommt er vor.
 * `rate`: Faktor auf die Feuerrate (die schweren Kerne feuern langsamer). `nova`: so heißt die
 * Entladung, solange er geladen ist (siehe Discharge.nova).
 */
export const CORES: Record<CoreKind, { name: string; desc: string; col: RGB; from: number; rate: number; nova: string }> = {
  // Fächer aus Projektilen, kurze Reichweite
  split: { name: 'SPLITTER', desc: 'FÄCHER AUS FÜNF SPLITTERN - GEH NAH RAN', col: [1, 0.3, 0.92], from: 2, rate: 0.62, nova: 'SPLITTERKRANZ' },
  // Treffer springt auf Nachbarn über
  arc: { name: 'BLITZ', desc: 'TREFFER SPRINGEN AUF DIE NÄCHSTEN ÜBER', col: [0.3, 0.88, 1], from: 2, rate: 1, nova: 'GEWITTER' },
  // durchschlägt alles und setzt in Brand
  burn: { name: 'BRAND', desc: 'DURCHSCHLÄGT ALLES UND SETZT IN BRAND', col: [1, 0.52, 0.14], from: 2, rate: 1, nova: 'FEUERSTURM' },
  // Treffer lassen erstarren; wer erstarrt fällt, zersplittert und reißt die Umstehenden mit
  frost: { name: 'FROST', desc: 'FRIERT EIN - WER SO FÄLLT, ZERSPLITTERT', col: [0.5, 0.66, 1], from: 2, rate: 1, nova: 'FROSTNOVA' },
  // jeder Schuss explodiert: Flächenschaden und Rückstoß, zerschlägt Schilde
  blast: { name: 'SPRENG', desc: 'JEDER SCHUSS EXPLODIERT UND BRICHT SCHILDE', col: [1, 0.9, 0.3], from: 3, rate: 0.42, nova: 'SPERRFEUER' },
  // was fällt, kehrt als Geist zurück und stürzt sich auf die nächste Brut
  ghost: { name: 'GEISTER', desc: 'WAS FÄLLT, KEHRT ALS GEIST ZURÜCK UND JAGT', col: [0.45, 1, 0.55], from: 3, rate: 1, nova: 'GEISTERSTURM' },
  // Sägeblätter: durchschlagen alles und prallen von den Mauern ab
  saw: { name: 'SÄGE', desc: 'SÄGEBLÄTTER DURCHSCHLAGEN ALLES UND PRALLEN AB', col: [1, 0.22, 0.26], from: 3, rate: 0.4, nova: 'SÄGENKRANZ' },
  // reißt einen Schlund auf, der die Brut zusammenzieht und zermalmt
  pull: { name: 'SOG', desc: 'EIN SCHLUND, DER DIE BRUT ZU SICH ZIEHT', col: [0.66, 0.42, 1], from: 3, rate: 0.36, nova: 'MAHLSTROM' },
  // nur im Relikt: schnelle Bolzen (weapons/relic.ts)
  plasma: { name: 'PLASMA', desc: 'DAUERFEUER, DAS SCHILDE BRICHT', col: [1, 0.36, 0.9], from: Infinity, rate: 1, nova: 'PLASMASTURM' },
  // ... und Kugeln mit Leuchtspur (weapons/lead.ts)
  lead: { name: 'BLEI', desc: 'KUGELHAGEL MIT LEUCHTSPUR', col: [0.66, 1, 0.26], from: Infinity, rate: 1, nova: 'KUGELHAGEL' },
};
/** Kerne, die es nur im Relikt gibt */
export const relicOnly = (k: CoreKind): boolean => CORES[k].from === Infinity;
export const CORE_KINDS = Object.keys(CORES) as CoreKind[];
