// Segen des Altars und Mutatoren der Wellen.
import type { RGB } from '../../gfx/renderer';
import { FROST } from '../common';

// ---------------------------------------------------------------- Segen

export type PerkId = 'vamp' | 'heart' | 'calm' | 'swift' | 'echo' | 'thorn' | 'heavy' | 'ward' | 'greed' | 'phoenix' | 'magnet' | 'ember' | 'skin' | 'rob' | 'chill' | 'double' | 'ram' | 'boom' | 'domino' | 'flow' | 'axe' | 'feast' | 'twin';
/**
 * Wer den Fürsten besiegt oder die Seelenschale füllt, wählt einen von drei Segen; sie gelten
 * bis zum Ende der Partie. max: so oft lässt sich ein Segen stapeln (jede Stufe wirkt noch einmal).
 * dash: er gehört zum Schub – einer davon ist bei jeder Wahl dabei (Game.offer).
 */
export const PERKS: Record<PerkId, { name: string; desc: string; col: RGB; max: number; dash?: boolean }> = {
  vamp: { name: 'BLOODTHIRST', desc: 'KILLS HEAL (MAX 1 HEALTH/SEC)', col: [1, 0.25, 0.35], max: 2 },
  heart: { name: 'IRON HEART', desc: '+30 MAX HEALTH AND FULLY HEALED', col: [1, 0.55, 0.65], max: 3 },
  calm: { name: 'SLOW BURN', desc: 'YOUR RELIC COOLS MORE SLOWLY', col: [1, 0.72, 0.3], max: 2 },
  swift: { name: 'WIND RUNNER', desc: 'RUN FASTER, DASH RECHARGES SOONER', col: [0.55, 1, 0.75], max: 2 },
  echo: { name: 'FEEDBACK', desc: 'NOVA LEAVES YOU HALF THE HEAT', col: [0.75, 0.5, 1], max: 1 },
  thorn: { name: 'VENGEANCE', desc: 'HITS YOU TAKE SET OFF A SHOCKWAVE', col: [1, 0.4, 0.2], max: 2 },
  heavy: { name: 'HEAVY METAL', desc: '+35% DAMAGE, SLIGHTLY SLOWER', col: [1, 0.85, 0.4], max: 1 },
  ward: { name: 'WARDING SEAL', desc: 'BLOCKS 1 HIT SEVERAL TIMES A WAVE', col: [0.5, 0.75, 1], max: 2 },
  greed: { name: 'GREED', desc: 'POINTS x1.5, BUT -20 MAX HEALTH', col: [1, 0.92, 0.35], max: 2 },
  phoenix: { name: 'PHOENIX', desc: 'CHEAT DEATH ONCE', col: [1, 0.6, 0.15], max: 1 },
  magnet: { name: 'SOUL MAGNET', desc: 'LOOT FLIES TO YOU, HEARTS +10', col: [1, 0.3, 0.92], max: 1 },
  ember: { name: 'SCORCHED EARTH', desc: 'DASH IGNITES WHATEVER IT GRAZES', col: [1, 0.52, 0.14], max: 1, dash: true },
  skin: { name: 'STONESKIN', desc: 'HITS HURT 15% LESS', col: [0.72, 0.78, 0.9], max: 2 },
  rob: { name: 'GRAVE ROBBER', desc: 'THE HORDE DROPS MORE LOOT', col: [0.95, 0.75, 0.4], max: 2 },
  chill: { name: 'FROSTBITE', desc: 'NOVA FREEZES THE HORDE', col: FROST, max: 1 },
  double: { name: 'DOUBLE DASH', desc: 'ONE MORE DASH RIGHT AFTER', col: [0.4, 0.95, 1], max: 2, dash: true },
  ram: { name: 'BATTERING RAM', desc: 'DASH HITS THEM ALL, MUCH HARDER', col: [1, 0.78, 0.5], max: 2, dash: true },
  boom: { name: 'IMPACT', desc: 'RAM 3 OR MORE FOR A FINAL BLAST', col: [1, 0.66, 0.22], max: 1, dash: true },
  domino: { name: 'DOMINO', desc: 'WHOEVER FLIES KNOCKS OTHERS DOWN', col: [0.82, 0.7, 1], max: 1, dash: true },
  flow: { name: 'MOMENTUM', desc: 'KILLS DURING A DASH RECHARGE IT', col: [0.6, 1, 0.45], max: 2, dash: true },
  axe: { name: 'EXECUTIONER', desc: 'ENEMIES REEL LONGER, MORE OFTEN', col: [0.34, 0.54, 1], max: 2, dash: true },
  feast: { name: 'BLOOD FEAST', desc: 'MERCY KILLS MAKE OTHERS REEL', col: [0.5, 0.42, 1], max: 1, dash: true },
  twin: { name: 'EVIL TWIN', desc: 'A SECOND ONE IN YOUR LEFT HAND', col: [0.72, 0.82, 1], max: 1 },
};
export const PERK_IDS = Object.keys(PERKS) as PerkId[];

// ---------------------------------------------------------------- Vorzeichen (Wellen-Mutatoren)

/**
 * Jede dritte Welle steht unter einem Vorzeichen (3, 6, 9, ...), das ihr eine Eigenheit gibt.
 * Auf Welle 12, 24, ... trifft es mit einem Fürsten zusammen. `from` = früheste Welle, in der
 * es vorkommt.
 */
export type MutId = 'gold' | 'swarm' | 'dark' | 'brittle' | 'fever' | 'hunt' | 'powder' | 'marked';
export const MUTATORS: Record<MutId, { name: string; desc: string; col: RGB; from: number }> = {
  gold: { name: 'BLOOD MONEY', desc: 'ALL POINTS COUNT DOUBLE', col: [1, 0.86, 0.3], from: 3 },
  swarm: { name: 'SWARM', desc: 'ONLY CORPSE CANDLES - BUT IN DROVES', col: [0.35, 0.9, 1], from: 3 },
  dark: { name: 'PITCH BLACK', desc: 'THE LIGHTS GO OUT', col: [0.62, 0.56, 1], from: 3 },
  brittle: { name: 'BRITTLE BONES', desc: 'ONE HIT KILLS - BUT MORE OF THEM COME', col: [0.92, 0.86, 0.7], from: 3 },
  fever: { name: 'FEVER', desc: 'YOUR FRENZY NEVER COOLS - BUT MORE OF THEM COME', col: [1, 0.4, 0.62], from: 6 },
  hunt: { name: 'WILD HUNT', desc: 'THE HORDE RUNS - KILLS HEAT TWICE AS MUCH', col: [1, 0.42, 0.3], from: 6 },
  powder: { name: 'POWDER KEG', desc: 'ONE BLOATER SETS OFF THE NEXT', col: [1, 0.72, 0.2], from: 6 },
  marked: { name: 'THE MARKED', desc: 'EVERY THIRD MONSTER BEARS A MARK', col: [1, 0.3, 0.92], from: 6 },
};
export const MUT_IDS = Object.keys(MUTATORS) as MutId[];
