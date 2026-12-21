// Segen des Altars und Mutatoren der Wellen.
import type { RGB } from '../../gfx/renderer';

export const FROST: RGB = [0.62, 0.9, 1];

// ---------------------------------------------------------------- Segen

export type PerkId = 'vamp' | 'heart' | 'calm' | 'core' | 'swift' | 'echo' | 'thorn' | 'heavy' | 'ward' | 'greed' | 'phoenix' | 'magnet' | 'ember' | 'skin' | 'rob' | 'chill';
/**
 * Wer den Fürsten besiegt oder die Seelenschale füllt, wählt einen von drei Segen; sie gelten
 * bis zum Ende der Partie. max: so oft lässt sich ein Segen stapeln (jede Stufe wirkt noch einmal).
 */
export const PERKS: Record<PerkId, { name: string; desc: string; col: RGB; max: number }> = {
  vamp: { name: 'BLUTDURST', desc: 'KILLS HEILEN (MAX. 1 LEBEN/SEK.)', col: [1, 0.25, 0.35], max: 2 },
  heart: { name: 'EISENHERZ', desc: '+30 MAX. LEBEN UND VOLL GEHEILT', col: [1, 0.55, 0.65], max: 3 },
  calm: { name: 'LANGER ATEM', desc: 'DER RAUSCH KÜHLT LANGSAMER AB', col: [1, 0.72, 0.3], max: 2 },
  core: { name: 'KERNSCHMIED', desc: 'KERNE HALTEN 50% LÄNGER', col: [0.3, 0.88, 1], max: 2 },
  swift: { name: 'WINDLÄUFER', desc: 'SCHNELLER LAUFEN, ÖFTER SPRINGEN', col: [0.55, 1, 0.75], max: 2 },
  echo: { name: 'NACHHALL', desc: 'ENTLADUNG LÄSST DEN HALBEN RAUSCH', col: [0.75, 0.5, 1], max: 1 },
  thorn: { name: 'VERGELTUNG', desc: 'TREFFER LÖSEN EINE DRUCKWELLE AUS', col: [1, 0.4, 0.2], max: 2 },
  heavy: { name: 'SCHWERES KALIBER', desc: '+1 SCHADEN, ETWAS LANGSAMER', col: [1, 0.85, 0.4], max: 1 },
  ward: { name: 'SCHUTZSIEGEL', desc: 'JEDE WELLE BLOCKT 1 TREFFER', col: [0.5, 0.75, 1], max: 2 },
  greed: { name: 'GIER', desc: 'PUNKTE x1.5, DAFÜR -20 MAX. LEBEN', col: [1, 0.92, 0.35], max: 2 },
  phoenix: { name: 'PHÖNIX', desc: 'EINMAL DEM TOD ENTKOMMEN', col: [1, 0.6, 0.15], max: 1 },
  magnet: { name: 'SEELENSOG', desc: 'BEUTE FLIEGT DIR ZU, HERZEN +10', col: [1, 0.3, 0.92], max: 1 },
  ember: { name: 'GLUTSPRUNG', desc: 'SPRUNG ENTZÜNDET, WAS ER STREIFT', col: [1, 0.52, 0.14], max: 1 },
  skin: { name: 'STEINHAUT', desc: 'TREFFER SCHMERZEN 15% WENIGER', col: [0.72, 0.78, 0.9], max: 2 },
  rob: { name: 'GRABRÄUBER', desc: 'DIE BRUT LÄSST MEHR BEUTE FALLEN', col: [0.95, 0.75, 0.4], max: 2 },
  chill: { name: 'FROSTHAUCH', desc: 'ENTLADUNG FRIERT DIE BRUT EIN', col: FROST, max: 1 },
};
export const PERK_IDS = Object.keys(PERKS) as PerkId[];

// ---------------------------------------------------------------- Vorzeichen (Wellen-Mutatoren)

/**
 * Jede dritte Welle steht unter einem Vorzeichen (3, 6, 9, ...), das ihr eine Eigenheit gibt.
 * Auf Welle 9, 21, ... trifft es mit dem Blutmond zusammen. `from` = früheste Welle, in der
 * es vorkommt.
 */
export type MutId = 'gold' | 'swarm' | 'dark' | 'brittle' | 'fever' | 'hunt' | 'powder' | 'cores' | 'marked';
export const MUTATORS: Record<MutId, { name: string; desc: string; col: RGB; from: number }> = {
  gold: { name: 'GOLDRAUSCH', desc: 'ALLE PUNKTE ZÄHLEN DOPPELT', col: [1, 0.86, 0.3], from: 3 },
  swarm: { name: 'SCHWARM', desc: 'NUR IRRLICHTER - DAFÜR IN SCHAREN', col: [0.35, 0.9, 1], from: 3 },
  dark: { name: 'FINSTERNIS', desc: 'DIE LICHTER ERLÖSCHEN', col: [0.62, 0.56, 1], from: 3 },
  brittle: { name: 'MORSCH', desc: 'EIN TREFFER GENÜGT - DAFÜR KOMMEN MEHR', col: [0.92, 0.86, 0.7], from: 3 },
  fever: { name: 'FIEBER', desc: 'DER RAUSCH KÜHLT NICHT AB - ES KOMMEN MEHR', col: [1, 0.4, 0.62], from: 6 },
  hunt: { name: 'HETZJAGD', desc: 'DIE BRUT RENNT - KILLS HEIZEN DOPPELT', col: [1, 0.42, 0.3], from: 6 },
  powder: { name: 'PULVERFASS', desc: 'EIN BLÄHLING ZÜNDET DEN NÄCHSTEN', col: [1, 0.72, 0.2], from: 6 },
  cores: { name: 'KERNREGEN', desc: 'DIE BRUT LÄSST KERNE FALLEN', col: [0.5, 1, 0.8], from: 6 },
  marked: { name: 'GEZEICHNETE', desc: 'JEDES DRITTE MONSTER TRÄGT EIN MAL', col: [1, 0.3, 0.92], from: 6 },
};
export const MUT_IDS = Object.keys(MUTATORS) as MutId[];
