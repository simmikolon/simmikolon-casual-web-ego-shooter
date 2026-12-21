// Die Brut: alle Monsterarten mit ihren Werten, die Fürsten der einzelnen Arenen, Male, Rotten
// und die Einblendungen, mit denen neue Monster vorgestellt werden.
import type { RGB } from '../../gfx/renderer';

// ---------------------------------------------------------------- Monster

export type EType = 'grunt' | 'skull' | 'spitter' | 'bloater' | 'brute' | 'leaper' | 'wraith' | 'toad' | 'ringer' | 'slime' | 'slimeM' | 'slimeS' | 'thief' | 'lord';

export interface EnemyDef {
  hp: number;
  speed: number;
  radius: number;
  /** Trefferradius für die MG (etwas großzügig, es gibt kein Hoch/Runter) */
  hitR: number;
  w: number;
  h: number;
  /** Höhe der Sprite-Unterkante über dem Boden */
  fly: number;
  frames: [string, string];
  attack: string;
  animRate: number;
  gore: RGB;
  score: number;
  heat: number;
  cost: number;
  knock: number;
  damage: number;
  reach: number;
  windup: number;
  recover: number;
  /** Kleinvieh (Irrlicht, Gallertling): zählt im Multikill halb, trägt nie Beute und nie ein Mal */
  minor?: boolean;
  /** Gallerte hüpfen: so viele Sätze je Einheit ihrer Animation */
  hop?: number;
}

/** Farben der neuen Brut: Schemen, Galle der Unke, Bronze des Glöckners, Gold des Langfingers */
export const WISP: RGB = [0.58, 0.64, 1];
export const BILE: RGB = [0.15, 0.95, 0.75];
export const BRASS: RGB = [1, 0.66, 0.26];
export const GOLD: RGB = [1, 0.86, 0.3];
const JELLY: RGB = [0.3, 0.55, 1];

/**
 * Ersthinweise auf die neue Brut: Name, Rat und Farbe. Eingeblendet, wenn eine Art zum ersten Mal
 * in einer Partie auftaucht – und das nur die ersten paar Partien, danach kennt man sich.
 */
export const INTROS: Partial<Record<EType, readonly [string, string, RGB]>> = {
  leaper: ['HÄSCHER', 'DUCKT ER SICH: ZUR SEITE!', [1, 0.5, 0.34]],
  slime: ['GALLERT', 'ZERPLATZT IN IMMER KLEINERE', JELLY],
  wraith: ['SCHEMEN', 'GEHT DURCH MAUERN, ZEHRT AM RAUSCH', WISP],
  toad: ['UNKE', 'SPEIT GALLE IM BOGEN - RAUS AUS DEM RING!', BILE],
  ringer: ['GLÖCKNER', 'SEIN GELÄUT MACHT DIE BRUT RASEND', BRASS],
  thief: ['LANGFINGER', 'ERLEG IHN, EHE ER ENTWISCHT', GOLD],
};
export const INTRO_ORDER: EType[] = ['leaper', 'slime', 'wraith', 'toad', 'ringer', 'thief'];

/**
 * Rotten: feste Trupps, die gemeinsam aus einer Richtung einziehen, statt dass der Regisseur jede
 * Art einzeln würfelt. `from`: ab dieser Welle; `spread`: jeder kommt von einer anderen Seite.
 */
interface Squad {
  name: string;
  desc: string;
  col: RGB;
  from: number;
  /** der Erste ist der Bannerträger (außer bei `spread`), die anderen ziehen in seinem Tross */
  who: readonly EType[];
  spread?: boolean;
}
export const SQUADS: Record<string, Squad> = {
  meute: { name: 'MEUTE', desc: 'DREI HÄSCHER AUF EINMAL', col: [1, 0.5, 0.34], from: 5, who: ['leaper', 'leaper', 'leaper'] },
  wache: { name: 'LEIBWACHE', desc: 'EINE UNKE, ZWEI HÄSCHER', col: BILE, from: 6, who: ['toad', 'leaper', 'leaper'] },
  spuk: { name: 'SPUK', desc: 'DREI SCHEMEN VON DREI SEITEN', col: WISP, from: 6, who: ['wraith', 'wraith', 'wraith'], spread: true },
  gelaeut: { name: 'GELÄUT', desc: 'EIN GLÖCKNER MIT GEFOLGE', col: BRASS, from: 7, who: ['ringer', 'grunt', 'grunt', 'grunt', 'grunt'] },
  sumpf: { name: 'SUMPFBRUT', desc: 'EINE UNKE UND IHRE GALLERTE', col: JELLY, from: 8, who: ['toad', 'slime', 'slimeM', 'slimeM'] },
  zug: { name: 'PROZESSION', desc: 'EIN KOLOSS, VOM GLÖCKNER GETRIEBEN', col: BRASS, from: 10, who: ['brute', 'ringer', 'grunt', 'grunt'] },
};

export const ENEMIES: Record<EType, EnemyDef> = {
  grunt: {
    hp: 3,
    speed: 2.7,
    radius: 0.32,
    hitR: 0.4,
    w: 1,
    h: 1,
    fly: 0,
    frames: ['grunt0', 'grunt1'],
    attack: 'gruntA',
    animRate: 6,
    gore: [1.0, 0.22, 0.5],
    score: 10,
    heat: 0.05,
    cost: 1,
    knock: 3.2,
    damage: 10,
    reach: 0.95,
    windup: 0.24,
    recover: 0.4,
  },
  skull: {
    hp: 1,
    speed: 4.5,
    radius: 0.2,
    hitR: 0.3,
    w: 0.5,
    h: 0.5,
    fly: 0.42,
    frames: ['skull0', 'skull1'],
    attack: 'skull1',
    animRate: 10,
    gore: [0.3, 0.9, 1.0],
    score: 5,
    heat: 0.018,
    cost: 0.45,
    knock: 5,
    damage: 7,
    reach: 0.55,
    windup: 0,
    recover: 0,
    minor: true,
  },
  spitter: {
    hp: 4,
    speed: 2.0,
    radius: 0.34,
    hitR: 0.42,
    w: 1,
    h: 1,
    fly: 0.22,
    frames: ['spitter0', 'spitter1'],
    attack: 'spitterA',
    animRate: 4,
    gore: [0.55, 1.0, 0.25],
    score: 25,
    heat: 0.07,
    cost: 2.2,
    knock: 2.6,
    damage: 12,
    reach: 12,
    windup: 0.5,
    recover: 0.3,
  },
  bloater: {
    hp: 5,
    speed: 1.75,
    radius: 0.42,
    hitR: 0.5,
    w: 1.15,
    h: 1.15,
    fly: 0,
    frames: ['bloater0', 'bloater1'],
    attack: 'bloaterA',
    animRate: 4,
    gore: [1.0, 0.85, 0.25],
    score: 20,
    heat: 0.07,
    cost: 2.2,
    knock: 1.6,
    damage: 30,
    reach: 1.6,
    windup: 0.7,
    recover: 0,
  },
  brute: {
    hp: 30,
    speed: 1.55,
    radius: 0.55,
    hitR: 0.62,
    w: 1.6,
    h: 1.6,
    fly: 0,
    frames: ['brute0', 'brute1'],
    attack: 'bruteA',
    animRate: 3.2,
    gore: [1.0, 0.5, 0.1],
    score: 100,
    heat: 0.25,
    cost: 7,
    knock: 0.5,
    damage: 28,
    reach: 1.5,
    windup: 0.5,
    recover: 0.65,
  },
  // Häscher: umschleicht den Spieler, duckt sich – und springt ihn in gerader Linie an (reach = Sprungweite)
  leaper: {
    hp: 4,
    speed: 3.3,
    radius: 0.3,
    hitR: 0.4,
    w: 1,
    h: 1,
    fly: 0,
    frames: ['leaper0', 'leaper1'],
    attack: 'leaperA',
    animRate: 7,
    gore: [1, 0.2, 0.22],
    score: 20,
    heat: 0.06,
    cost: 2.2,
    knock: 3,
    damage: 14,
    reach: 6,
    windup: 0.45,
    recover: 0.7,
  },
  // Schemen: schwebt durch jede Mauer, huscht näher heran, und seine Berührung zehrt am Rausch
  wraith: {
    hp: 5,
    speed: 1.5,
    radius: 0.3,
    hitR: 0.4,
    w: 1,
    h: 1.25,
    fly: 0.12,
    frames: ['wraith0', 'wraith1'],
    attack: 'wraithA',
    animRate: 3,
    gore: WISP,
    score: 30,
    heat: 0.07,
    cost: 2.6,
    knock: 1.8,
    damage: 11,
    reach: 1,
    windup: 0.45,
    recover: 0.5,
  },
  // Unke: hält Abstand und speit Galle im hohen Bogen – wo sie aufschlägt, bleibt eine ätzende Pfütze
  toad: {
    hp: 7,
    speed: 1.6,
    radius: 0.4,
    hitR: 0.48,
    w: 1.25,
    h: 1,
    fly: 0,
    frames: ['toad0', 'toad1'],
    attack: 'toadA',
    animRate: 3,
    gore: BILE,
    score: 35,
    heat: 0.08,
    cost: 3.3,
    knock: 1.6,
    damage: 10,
    reach: 10.5,
    windup: 0.7,
    recover: 0.4,
  },
  // Glöckner: greift nie selbst an – sein Glockenschlag peitscht die Brut ringsum auf (reach = Hörweite)
  ringer: {
    hp: 9,
    speed: 1.9,
    radius: 0.36,
    hitR: 0.46,
    w: 1.25,
    h: 1.375,
    fly: 0,
    frames: ['ringer0', 'ringer1'],
    attack: 'ringerA',
    animRate: 3.5,
    gore: BRASS,
    score: 50,
    heat: 0.1,
    cost: 4,
    knock: 1.8,
    damage: 0,
    reach: 7,
    windup: 0.8,
    recover: 0.5,
  },
  // Gallert: träge und zäh – zerplatzt in zwei mittlere, die wieder in je zwei kleine
  slime: {
    hp: 8,
    speed: 1.5,
    radius: 0.48,
    hitR: 0.56,
    w: 1.25,
    h: 1.25,
    fly: 0,
    frames: ['slime0', 'slime1'],
    attack: 'slimeA',
    animRate: 1,
    gore: JELLY,
    score: 20,
    heat: 0.05,
    cost: 3.5,
    knock: 1.2,
    damage: 14,
    reach: 1.05,
    windup: 0.3,
    recover: 0.5,
    hop: 1.5,
  },
  slimeM: {
    hp: 3,
    speed: 2.2,
    radius: 0.34,
    hitR: 0.42,
    w: 0.875,
    h: 0.875,
    fly: 0,
    frames: ['slimeM0', 'slimeM1'],
    attack: 'slimeMA',
    animRate: 1,
    gore: JELLY,
    score: 8,
    heat: 0.025,
    cost: 1.2,
    knock: 2.4,
    damage: 9,
    reach: 0.9,
    windup: 0.26,
    recover: 0.45,
    hop: 2,
  },
  slimeS: {
    hp: 1,
    speed: 3.1,
    radius: 0.22,
    hitR: 0.3,
    w: 0.5625,
    h: 0.5625,
    fly: 0,
    frames: ['slimeS0', 'slimeS1'],
    attack: 'slimeSA',
    animRate: 1,
    gore: JELLY,
    score: 3,
    heat: 0.01,
    cost: 0.4,
    knock: 4,
    damage: 5,
    reach: 0.72,
    windup: 0.2,
    recover: 0.4,
    minor: true,
    hop: 2.6,
  },
  // Langfinger: kein Gegner, sondern eine Gelegenheit – er rennt mit seinem Sack davon (siehe thief())
  thief: {
    hp: 6,
    speed: 4.4,
    radius: 0.24,
    hitR: 0.36,
    w: 0.75,
    h: 0.75,
    fly: 0,
    frames: ['thief0', 'thief1'],
    attack: 'thief0',
    animRate: 9,
    gore: GOLD,
    score: 150,
    heat: 0.12,
    cost: 0,
    knock: 1.5,
    damage: 0,
    reach: 0,
    windup: 0,
    recover: 0,
  },
  // Der Fürst erscheint nur zum Blutmond (siehe lord()); Leben und Zauber wachsen mit jedem Auftritt
  lord: {
    hp: 130,
    speed: 2.3,
    radius: 0.6,
    hitR: 0.72,
    w: 2,
    h: 2,
    fly: 0.2,
    frames: ['lord0', 'lord1'],
    attack: 'lordA',
    animRate: 2.6,
    gore: [0.78, 0.35, 1.0],
    score: 600,
    heat: 0.3,
    cost: 0,
    knock: 0,
    damage: 10,
    reach: 14,
    windup: 0.62,
    recover: 0.45,
  },
};

/** Der Aschefürst der Glutkrypta: dieselbe Gestalt in Asche und Glut */
export const ASH: RGB = [1, 0.5, 0.14];
export const ASH_LORD: EnemyDef = { ...ENEMIES.lord, frames: ['ash0', 'ash1'], attack: 'ashA', gore: ASH };
/** Der Höllenfürst: Farbe seiner Zauber, des Funkensturms und der Glutbrocken */
export const INFERNO: RGB = [1, 0.34, 0.06];
/** ... und eine eigene Gestalt, größer als die anderen Fürsten: gehörnt, mit Schwingen aus Glut */
export const HELL_LORD: EnemyDef = { ...ENEMIES.lord, frames: ['hell0', 'hell1'], attack: 'hellA', gore: [1, 0.36, 0.08], w: 2.5, h: 2.5, hitR: 0.85 };
/** Der Maschinenfürst des Tech-Labors: Farbe seiner Plasmabolzen und des Schneidstrahls */
export const PLASM: RGB = [0.35, 1, 0.55];
/** ... und seine Gestalt, so groß wie der Höllenfürst: eine gepanzerte Kugel mit einem einzigen Auge */
export const TECH_LORD: EnemyDef = { ...ENEMIES.lord, frames: ['tech0', 'tech1'], attack: 'techA', gore: [0.4, 1, 0.6], w: 2.5, h: 2.5, hitR: 0.85 };

/**
 * Male der Gezeichneten: Monster, die der Zorn der Gruft gezeichnet hat. Jedes Mal verlangt
 * eine eigene Antwort – und entlädt sich, wenn sein Träger fällt.
 */
export type Mark = 'shield' | 'haste' | 'brood' | 'hex';
export const MARKS: Record<Mark, { name: string; col: RGB; tint: RGB }> = {
  // fängt Schüsse ab, bis er bricht – Druckwellen und Explosionen zerschlagen ihn sofort
  shield: { name: 'SCHILD', col: [0.45, 0.9, 1], tint: [0.82, 0.96, 1] },
  // rennt und schlägt schneller
  haste: { name: 'HAST', col: [1, 0.25, 0.2], tint: [1, 0.6, 0.52] },
  // zerfällt in Irrlichter
  brood: { name: 'BRUT', col: [0.5, 1, 0.4], tint: [0.72, 1, 0.68] },
  // stirbt mit einem Ring aus Flüchen
  hex: { name: 'FLUCH', col: [1, 0.3, 0.92], tint: [1, 0.68, 1] },
};
export const MARK_IDS = Object.keys(MARKS) as Mark[];
export const SOUL_OF: Record<EType, number> = { grunt: 1, skull: 0.4, spitter: 2, bloater: 2, brute: 6, leaper: 1.5, wraith: 2, toad: 3, ringer: 3, slime: 1.5, slimeM: 0.75, slimeS: 0.25, thief: 5, lord: 0 };
