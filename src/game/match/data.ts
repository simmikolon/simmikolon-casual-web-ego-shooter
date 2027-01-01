// Deathmatch in Zahlen: wer antritt, wie gut er ist, wann Schluss ist und was wo liegt. Wie sie denken, steht in rivale.ts, womit sie schießen, in
// waffen.ts und geschosse.ts, und wer gerade vorn liegt, weiß match.ts.
import type { RGB } from '../../gfx/renderer';
import type { Difficulty } from '../difficulty';
import type { WaffenId } from '../data/arsenal';

/** So viel Leben (wie der Spieler es zählt) ist ein Punkt Waffenschaden: 25 davon hält der Spieler aus, ein Söldner 26 (data/enemies.ts) – beide gleich viel */
export const PUNKT = 4;

// ---------------------------------------------------------------- Gegner

/** Mehr als so viele treten nicht an: So viele Farben hält man noch auseinander */
export const BOTS_MOST = 7;
/** Name und Farbe, in dieser Reihenfolge (Rot ist keiner: davon ist schon genug im Spiel) */
export const GEGNER: readonly { name: string; col: RGB }[] = [
  { name: 'COFFIN NAIL', col: [0.1, 0.95, 0.86] },
  { name: 'RUSTROT', col: [1, 0.4, 0.05] },
  { name: 'PLAGUE BOIL', col: [0.42, 1, 0.16] },
  { name: 'GALLOWS JACK', col: [0.68, 0.32, 1] },
  { name: 'GRISTLE', col: [0.9, 0.9, 0.84] },
  { name: 'HERETIC', col: [0.2, 0.46, 1] },
  { name: 'BRIMSTONE', col: [1, 0.88, 0.14] },
];

/**
 * Wie gut sie sind. Das rührt nur an dem, was ein Mensch auch besser oder schlechter kann: sehen, zielen, ausweichen, sich etwas holen. Schaden, Leben
 * und Tempo sind auf jeder Stufe gleich – und gleich denen des Spielers.
 */
export interface Koennen {
  id: string;
  name: string;
  desc: string;
  col: RGB;
  /** so lange (s) sieht er einen schon, ehe er schießt */
  merkt: number;
  /** so weit (Bogenmaß) zielt er anfangs daneben, und so schnell (je Sekunde) findet er hin */
  fehler: number;
  findet: number;
  /** ... aber nie ganz: So weit (Bogenmaß, im Mittel) irrt seine Hand weiter um das Ziel. Auf acht Schritt ist man knapp 0,05 breit */
  wackelt: number;
  /** so lange (s) braucht sein Auge: Er zielt dorthin, wo einer eben noch war. Wer Haken schlägt, ist schon woanders */
  hinkt: number;
  /** so schnell dreht er sich (Bogenmaß je Sekunde) */
  dreht: number;
  /** so gut (0..1) rechnet er ein, wohin sein Ziel läuft – beim Vorhalten und für das, was sein Auge nachhinkt */
  haeltVor: number;
  /** so oft (0..1) weicht er mit dem Schub aus, wenn man auf ihn schießt */
  weicht: number;
  /** so oft (0..1) schlägt er im Kampf Haken, statt stehen zu bleiben */
  haken: number;
  /** so gern (0..1) holt er sich erst Waffen und Herzen */
  sammelt: number;
  /** so leicht (1 = gewöhnlich) bekommt er es mit der Angst zu tun; wird sie zu groß, flieht er */
  angst: number;
  /** so gut (0..1) versteckt er sich dann: Der Schlechte rennt nur weg */
  versteckt: number;
  /** so lange (s) sucht er einen, den er aus den Augen verloren hat */
  sucht: number;
  /** zwischen zwei Schüssen wartet er so viel länger als nötig (Anteil), zwischen zwei Feuerstößen ebenso */
  zoegert: number;
  /** so gut (0..1) lenken sich die Bolzen seines Plasmagewehrs selbst ins Ziel */
  lenkt: number;
  /** so viel von ihrem Schaden richten seine Waffen an – gegen jeden, nicht nur gegen den Spieler */
  wucht: number;
  /** so viele von ihnen schießen zugleich auf denselben. Ist einer schon bedrängt, suchen sich die übrigen einen anderen oder halten sich zurück, bis er sie selbst trifft */
  zusammen: number;
}
export const STUFEN: readonly Koennen[] = [
  { id: 'futter', name: 'CANNON FODDER', desc: 'THEY AIM BADLY AND FLEE QUICKLY', col: [0.45, 1, 0.5], merkt: 0.85, fehler: 0.3, findet: 1.5, wackelt: 0.175, hinkt: 0.3, dreht: 2.8, haeltVor: 0.2, weicht: 0.06, haken: 0.35, sammelt: 0.35, angst: 1.35, versteckt: 0.3, sucht: 4, zoegert: 1.45, lenkt: 0.15, wucht: 0.65, zusammen: 1 },
  { id: 'soeldner', name: 'MERCENARY', desc: 'THEY FIGHT UNTIL IT HURTS', col: [0.55, 0.95, 1], merkt: 0.75, fehler: 0.26, findet: 1.8, wackelt: 0.135, hinkt: 0.28, dreht: 3.6, haeltVor: 0.35, weicht: 0.15, haken: 0.5, sammelt: 0.45, angst: 1.05, versteckt: 0.65, sucht: 7, zoegert: 1.25, lenkt: 0.22, wucht: 0.7, zusammen: 1 },
  { id: 'veteran', name: 'VETERAN', desc: 'THEY DODGE, AND THEY LIE IN WAIT', col: [1, 0.72, 0.3], merkt: 0.5, fehler: 0.2, findet: 2.3, wackelt: 0.115, hinkt: 0.26, dreht: 5, haeltVor: 0.5, weicht: 0.32, haken: 0.75, sammelt: 0.75, angst: 0.95, versteckt: 0.9, sucht: 11, zoegert: 0.95, lenkt: 0.28, wucht: 0.75, zusammen: 2 },
  { id: 'henker', name: 'EXECUTIONER', desc: 'THEY HIT HARD AND HUNT YOU DOWN', col: [1, 0.34, 0.72], merkt: 0.35, fehler: 0.13, findet: 3.2, wackelt: 0.08, hinkt: 0.2, dreht: 7.5, haeltVor: 0.75, weicht: 0.55, haken: 0.95, sammelt: 0.95, angst: 0.85, versteckt: 1, sucht: 15, zoegert: 0.6, lenkt: 0.4, wucht: 0.85, zusammen: 2 },
];
export const STUFE_DEFAULT = 1;

// ---------------------------------------------------------------- Ende

export type Ende = 'kills' | 'zeit';
export const ENDEN: readonly Ende[] = ['kills', 'zeit'];
/** So viele Kills – oder so viele Minuten */
export const ZIELE: Record<Ende, readonly number[]> = { kills: [5, 10, 15, 20, 30, 50, 100], zeit: [3, 5, 10, 15, 20, 30] };
export const ZIEL_DEFAULT: Record<Ende, number> = { kills: 2, zeit: 1 };
/** So lange (s) wird in den letzten Sekunden heruntergezählt */
export const COUNTDOWN = 10;

/** Was vor dem Anfang gewählt wird */
export interface Aufstellung {
  bots: number;
  stufe: number;
  ende: Ende;
  /** so viele Kills bzw. Minuten */
  ziel: number;
}

// ---------------------------------------------------------------- Sterben und Wiederkommen

/** So lange (s) liegt der Spieler, so lange ein Bot – und so lange ist, wer wiederkommt, unverwundbar (schießt er, ist es vorbei) */
export const LIEGT = 2.6,
  BOT_LIEGT = 3,
  SCHUTZ = 1.8;
/** So lange (s) zählt ein Treffer noch: Wer danach in die Glut läuft, geht auf das Konto dessen, der ihn getroffen hat */
export const ANGERECHNET = 6;
/** So lange (s) steht nach dem letzten Kill noch das Bild, ehe die Tafel kommt */
export const AUSKLANG = 2.4;

// ---------------------------------------------------------------- Was wo liegt

export type Gabe = { kind: 'waffe'; waffe: WaffenId } | { kind: 'mun' } | { kind: 'heart' } | { kind: 'over' };
/** Die Waffen, in der Reihenfolge, in der sie ihre Plätze bekommen: Was in kleinen Arenen keinen mehr findet, fehlt dort */
export const WAFFEN_LIEGEN: readonly WaffenId[] = ['flinte', 'uzi', 'raketenwerfer', 'plasmagewehr', 'doppelflinte', 'chaingun', 'plasma', 'granatwerfer', 'laser'];
/** So lange (s) dauert es, bis wieder etwas daliegt; auf den Rausch in der Mitte wartet man auch zu Beginn so lange */
export const KEHRT_WIEDER = { waffe: 15, schwer: 28, mun: 12, heart: 14, over: 50 } as const;
export const RAUSCH_ERST = 30;
/** Auf diese wartet man länger: Sonst gäbe es nichts anderes mehr */
export const SCHWER: readonly WaffenId[] = ['raketenwerfer', 'chaingun', 'laser', 'doppelflinte'];
/** So lange (s) dauert der Rausch eines Söldners: wie beim Spieler (Game.overdrive) */
export const RAUSCH = 8;
/** So lange (s) liegt, was einer fallen ließ */
export const FALLEN = 12;
/** Ein Herz heilt einen Bot um so viele Punkte */
export const HERZ = 6;

/**
 * Was ein Bot von einer Waffe weiß. `wert`: so gern hat er sie. `nah`, `fern`: in diesem Abstand will er damit kämpfen. `weit`: weiter schießt er nicht.
 * `vorrat`: so viel gibt ihm ein Fund. `laedt`: so lange (s) lädt er das ganze Magazin nach. `je`: so viel kostet ein Schuss.
 */
export interface Griff {
  wert: number;
  nah: number;
  fern: number;
  weit: number;
  vorrat: number;
  laedt: number;
  je: number;
}
export const GRIFF: Partial<Record<WaffenId, Griff>> = {
  machete: { wert: 0.5, nah: 0, fern: 1.2, weit: 2, vorrat: 0, laedt: 0, je: 0 },
  pistole: { wert: 1, nah: 4, fern: 9, weit: 26, vorrat: 0, laedt: 1.2, je: 1 },
  flinte: { wert: 3, nah: 1.5, fern: 4.5, weit: 10, vorrat: 16, laedt: 2.2, je: 1 },
  uzi: { wert: 3, nah: 3, fern: 8, weit: 20, vorrat: 96, laedt: 1.3, je: 1 },
  doppelflinte: { wert: 4, nah: 1, fern: 3.2, weit: 7, vorrat: 16, laedt: 1.3, je: 2 },
  plasma: { wert: 4, nah: 4, fern: 10, weit: 24, vorrat: 20, laedt: 1.7, je: 1 },
  plasmagewehr: { wert: 4.4, nah: 4, fern: 10, weit: 22, vorrat: 80, laedt: 1.5, je: 1 },
  granatwerfer: { wert: 3.4, nah: 4.5, fern: 9, weit: 13, vorrat: 12, laedt: 2.4, je: 1 },
  raketenwerfer: { wert: 4.6, nah: 5, fern: 12, weit: 28, vorrat: 5, laedt: 2.6, je: 1 },
  laser: { wert: 4.6, nah: 4, fern: 10, weit: 24, vorrat: 110, laedt: 1.9, je: 1 },
  chaingun: { wert: 5, nah: 4, fern: 11, weit: 24, vorrat: 110, laedt: 2.5, je: 1 },
};

// ---------------------------------------------------------------- Regeln

/** Es gilt keine Stufe: Der Spieler kämpft unter denselben Bedingungen wie alle anderen */
export const GLEICH: Difficulty = { id: 'match', name: 'DEATHMATCH', desc: '', col: [0.55, 0.95, 1], hp: 100, lives: 0, hurt: 1, flow: 1, speed: 1, ramp: 1, wrath: 0, bossHp: 1, loot: 1, souls: 1, cool: 1 };
