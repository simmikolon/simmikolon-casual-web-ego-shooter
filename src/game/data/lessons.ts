import type { RGB } from '../../gfx/renderer';
import { BILE, BLAZE, BRASS, GAZE, SPIRIT } from './enemies';

/**
 * Was man über das Zusammenspiel der Brut wissen sollte – eingeblendet, wenn es zum ersten Mal vor
 * den Augen des Spielers geschieht (wie die Ersthinweise: einmal je Partie, die ersten paar Male).
 */
export const LESSONS = {
  rotte: ['', 'KILL THE BANNER BEARER FIRST, AND THE REST WILL REEL', [1, 1, 1]],
  galle: ['BILE EATS THE HORDE TOO', 'LURE THEM THROUGH IT', BILE],
  satz: ['THE HELLHOUND MOWS DOWN WHATEVER STANDS IN ITS WAY', 'DODGE - AND IT HITS ITS OWN', [1, 0.5, 0.34]],
  pulver: ['HIS POWDER IS BURNING!', 'FIRE BLOWS THE MARAUDER APART - AND EVERYTHING AROUND HIM', BLAZE],
  bann: ['THE SPELL BREAKS', 'WITHOUT THE BELLRINGER, HIS FLOCK REELS', BRASS],
  brocken: ['THE MOLTEN ROCKS CRUSH THE HORDE TOO', 'LURE THEM INTO THE OPEN', [1, 0.34, 0.06]],
  lampe: ['YOUR LAMP', 'IN THE DARK IT TURNS ON BY ITSELF', [1, 0.93, 0.7]],
  tuer: ['STONE DOORS', 'THEY OPEN BY THEMSELVES - FOR THE HORDE TOO', [1, 0.72, 0.3]],
  nebel: ['MIST TIDE', 'IT CREEPS OUT OF THE CRYPTS - ONLY LAVA KEEPS IT AWAY', [0.62, 0.95, 0.86]],
  faehrte: ['SHAKEN OFF', 'OUT OF SIGHT, THE HORDE LOSES YOUR TRAIL', [0.72, 0.3, 1]],
  blick: ['THE GAZE HITS WHATEVER STANDS IN ITS WAY', 'PUT SOMETHING FAT BETWEEN YOU AND THE BASILISK', GAZE],
  feuer: ['THE FIREBALL BURNS THE HORDE TOO', 'LET THEM RUN INTO ITS PATH', BLAZE],
  kugel: ["THE DEVIL'S BULLET HITS WHOEVER STANDS IN ITS WAY", 'PUT ONE OF THEM BETWEEN YOU AND THE MARAUDER', SPIRIT],
  ramme: ['RAMMED!', 'THE FIRST THREE TAKE IT FULL ON, THE REST GET BOWLED OVER', [0.55, 0.95, 1]],
  gnade: ["IT'S REELING!", 'DASH INTO IT WHILE IT GLOWS BLUE - THAT GIVES YOU HEALTH', [0.34, 0.54, 1]],
  leere: ['THE VOID SPITS YOU BACK OUT', 'BUT IT KEEPS THE HORDE - KNOCK THEM IN', [0.72, 0.5, 1]],
  wurf: ['A LAUNCH CIRCLE', 'IT HURLS YOU TO THE NEXT ISLAND - SHOOT IN MID-AIR', [0.4, 0.9, 1]],
  sog: ['THE BLACK HOLE DRAWS BREATH', 'A WALL TO THE NORTH SHIELDS YOU - STAND AT THE EDGE AND IT TAKES YOU', [1, 0.8, 0.42]],
  blitz: ['A WHEEL IS CHARGING UP', 'GET OUT OF THE WATER - AND LEAVE THE HORDE IN IT', [0.5, 0.74, 1]],
} as const satisfies Record<string, readonly [string, string, RGB]>;
export type Lesson = keyof typeof LESSONS;
export const LESSON_ORDER = Object.keys(LESSONS) as Lesson[];

/**
 * Wie oft welcher Hinweis schon gezeigt wurde (zwei Bit je Art bzw. Lektion; was in `seen` keinen
 * Platz mehr hat, steht in `more`). app/lore.ts merkt es sich über die Sitzung hinaus.
 */
export const LORE = { seen: 0, more: 0, cores: 0, dread: 0 };
