// Die Brut: alle Monsterarten mit ihren Werten, die Fürsten der einzelnen Arenen, Male, Rotten
// und die Einblendungen, mit denen neue Monster vorgestellt werden.
import type { RGB } from '../../gfx/renderer';

// ---------------------------------------------------------------- Monster

export type EType =
  | 'grunt'
  | 'skull'
  | 'spitter'
  | 'bloater'
  | 'brute'
  | 'leaper'
  | 'wraith'
  | 'toad'
  | 'ringer'
  | 'marauder'
  | 'familiar'
  | 'thief'
  | 'revenant'
  | 'alb'
  | 'basilisk'
  | 'banshee'
  | 'flayer'
  | 'imp'
  | 'pyro'
  | 'bat'
  | 'maw'
  | 'rattler'
  | 'thug'
  | 'gunner'
  | 'merc'
  | 'trooper'
  | 'heavy'
  | 'lord';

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
  /** Kleinvieh (Irrlicht, Wicht, Blutschwinge): zählt im Multikill halb, trägt nie ein Mal und – bis auf die Blutschwinge (BAT_HEART) – nie Beute */
  minor?: boolean;
  /**
   * Turmsturm: ein Mensch, kein Monster – er tritt nicht aus dem Licht, er kommt zur Tür herein; er trägt kein Mal,
   * und fällt er, sackt er zusammen, statt zu zerfallen
   */
  human?: boolean;
  /**
   * Eine gezeichnete Figur (art/figur.ts, draw/bande.ts) statt fester Bilder: von allen Seiten zu sehen, und wer fällt,
   * bleibt eine Weile liegen. Alle Menschen sind das – und aus der Brut alle bis auf den Langfinger.
   */
  drawn?: boolean;
}

/** Farben der neuen Brut: Schemen, Galle der Unke, Bronze des Glöckners, Gold des Langfingers */
export const WISP: RGB = [0.58, 0.64, 1];
export const BILE: RGB = [0.15, 0.95, 0.75];
export const BRASS: RGB = [1, 0.66, 0.26];
export const GOLD: RGB = [1, 0.86, 0.3];
/** Der Spiritus in der Flasche des Marodeurs – grün leuchten auch seine Freikugeln */
export const SPIRIT: RGB = [0.6, 1, 0.24];
/** Sein rostiges Eisen (für die Hinweiszeile) */
const MUSTER: RGB = [1, 0.62, 0.24];
/** Farben des Grauens: Leichenlicht des Wiedergängers, Nacht des Albs, Blick des Basilisken, Klage, Blut des Schinders */
export const GRAVE: RGB = [0.45, 1, 0.6];
export const NIGHT: RGB = [0.62, 0.36, 1];
export const GAZE: RGB = [1, 0.2, 0.12];
export const KEEN: RGB = [0.62, 0.78, 1];
/** Die Flüche des Fürsten */
export const CURSE: RGB = [1, 0.3, 0.92];
export const GORY: RGB = [0.85, 0.1, 0.12];
/** Farben der Wichte: Lehm des Wichts, Lohe des Feuerteufels */
const CLAY: RGB = [0.95, 0.6, 0.3];
export const BLAZE: RGB = [1, 0.5, 0.1];
/** Farbe des Schwarms: das geronnene Blut der Blutschwingen */
export const WINE: RGB = [0.95, 0.14, 0.36];
/** Schwefel: was dem Rippenmaul in der Brust glüht */
export const SULFUR: RGB = [1, 0.8, 0.2];
/** Die Augen des Gerippes */
export const GLARE: RGB = [1, 0.12, 0.05];

/**
 * Ersthinweise auf die neue Brut: Name, Rat und Farbe. Eingeblendet, wenn eine Art zum ersten Mal
 * in einer Partie auftaucht – und das nur die ersten paar Partien, danach kennt man sich.
 */
export const INTROS: Partial<Record<EType, readonly [string, string, RGB]>> = {
  leaper: ['HÄSCHER', 'DUCKT ER SICH: ZUR SEITE!', [1, 0.5, 0.34]],
  marauder: ['MARODEUR', 'ZISCHT SEIN PULVER, SCHLAG EINEN HAKEN!', MUSTER],
  wraith: ['SCHEMEN', 'GEHT DURCH MAUERN, ZEHRT AM RAUSCH', WISP],
  toad: ['UNKE', 'SPEIT GALLE IM BOGEN - RAUS AUS DEM RING!', BILE],
  ringer: ['GLÖCKNER', 'SEIN GELÄUT MACHT DIE BRUT RASEND', BRASS],
  thief: ['LANGFINGER', 'ERLEG IHN, EHE ER ENTWISCHT', GOLD],
  revenant: ['WIEDERGÄNGER', 'ZERSCHLAG SEIN GEBEIN - SONST STEHT ER WIEDER AUF', GRAVE],
  alb: ['ALB', 'FAST UNSICHTBAR - NUR SEINE AUGEN GLIMMEN IM DUNKEL', NIGHT],
  basilisk: ['BASILISK', 'SEIN BLICK BRENNT - BRICH DIE SICHT ODER SPRING!', GAZE],
  banshee: ['KLAGEWEIB', 'IHR SCHREI FOLGT DIR - SCHIESS IHN AB', KEEN],
  flayer: ['SCHINDER', 'SEIN HAKEN ZIEHT DICH HERAN - SPRING DICH FREI!', GORY],
  imp: ['WICHT', 'KANONENFUTTER - ABER SIE KOMMEN IM RUDEL', CLAY],
  pyro: ['FEUERTEUFEL', 'WEICH AUS - SEIN FEUERBALL VERBRENNT AUCH DIE BRUT', BLAZE],
  bat: ['BLUTSCHWINGE', 'STÖSST VON OBEN HERAB - FANG SIE IM STURZ AB', WINE],
  maw: ['RIPPENMAUL', 'KLAPPT SEINE BRUST AUF, SCHIESS HINEIN!', SULFUR],
  rattler: ['GERIPPE', 'SPANNT ES DURCH, LAUF - UND KEHR NICHT UM!', GLARE],
};
export const INTRO_ORDER: EType[] = ['leaper', 'marauder', 'wraith', 'toad', 'ringer', 'thief'];
/**
 * Das Grauen kam später dazu (und nach ihm die Wichte und der Schwarm): ihre Hinweise zählt ein
 * eigenes Wort (`LORE.dread`), damit die alten Plätze bleiben.
 */
export const DREAD_ORDER: EType[] = ['revenant', 'alb', 'basilisk', 'banshee', 'flayer', 'imp', 'pyro', 'bat', 'maw', 'rattler'];

/**
 * Rotten: feste Trupps, die gemeinsam aus einer Richtung einziehen, statt dass der Regisseur jede
 * Art einzeln würfelt. `from`: ab dieser Welle; `spread`: jeder kommt von einer anderen Seite
 * (mit `clump` in Grüppchen).
 */
interface Squad {
  name: string;
  desc: string;
  col: RGB;
  from: number;
  /** der Erste ist der Bannerträger (außer bei `spread`), die anderen ziehen in seinem Tross */
  who: readonly EType[];
  spread?: boolean;
  /** mit `spread`: so viele kommen jeweils gemeinsam von einer Seite (sonst jeder von seiner eigenen) */
  clump?: number;
}
export const SQUADS: Record<string, Squad> = {
  meute: { name: 'MEUTE', desc: 'DREI HÄSCHER AUF EINMAL', col: [1, 0.5, 0.34], from: 5, who: ['leaper', 'leaper', 'leaper'] },
  wache: { name: 'LEIBWACHE', desc: 'EINE UNKE, ZWEI HÄSCHER', col: BILE, from: 6, who: ['toad', 'leaper', 'leaper'] },
  spuk: { name: 'SPUK', desc: 'DREI SCHEMEN VON DREI SEITEN', col: WISP, from: 6, who: ['wraith', 'wraith', 'wraith'], spread: true },
  gelaeut: { name: 'GELÄUT', desc: 'EIN GLÖCKNER MIT GEFOLGE', col: BRASS, from: 7, who: ['ringer', 'grunt', 'grunt', 'grunt', 'grunt'] },
  haufen: { name: 'VERLORENER HAUFEN', desc: 'ZWEI MARODEURE UND EIN GHUL', col: MUSTER, from: 8, who: ['marauder', 'marauder', 'grunt'] },
  zug: { name: 'PROZESSION', desc: 'EIN KOLOSS, VOM GLÖCKNER GETRIEBEN', col: BRASS, from: 10, who: ['brute', 'ringer', 'grunt', 'grunt'] },
  // das Grauen
  grab: { name: 'GRABWACHE', desc: 'VIER WIEDERGÄNGER - ZERSCHLAG IHR GEBEIN', col: GRAVE, from: 6, who: ['revenant', 'revenant', 'revenant', 'revenant'] },
  albdruck: { name: 'ALBDRUCK', desc: 'DREI ALBE - HÖRST DU SIE ATMEN?', col: NIGHT, from: 9, who: ['alb', 'alb', 'alb'], spread: true },
  tanz: { name: 'TOTENTANZ', desc: 'EIN KLAGEWEIB FÜHRT DIE GEFALLENEN', col: KEEN, from: 10, who: ['banshee', 'revenant', 'revenant', 'revenant'] },
  gericht: { name: 'HOCHGERICHT', desc: 'EIN SCHINDER UND ZWEI BASILISKEN', col: GORY, from: 13, who: ['flayer', 'basilisk', 'basilisk'] },
  // die Wichte
  gewimmel: { name: 'GEWIMMEL', desc: 'ACHT WICHTE VON ALLEN SEITEN', col: CLAY, from: 5, who: ['imp', 'imp', 'imp', 'imp', 'imp', 'imp', 'imp', 'imp'], spread: true },
  brand: { name: 'BRANDSTIFTER', desc: 'ZWEI FEUERTEUFEL UND IHRE WICHTE', col: BLAZE, from: 7, who: ['pyro', 'pyro', 'imp', 'imp', 'imp', 'imp'] },
  // der Schwarm
  schwarm: { name: 'HÖLLENSCHWARM', desc: 'NEUN BLUTSCHWINGEN - SIE KOMMEN VON OBEN', col: WINE, from: 6, who: ['bat', 'bat', 'bat', 'bat', 'bat', 'bat', 'bat', 'bat', 'bat'], spread: true, clump: 3 },
  // die Rippenmäuler
  schlachtbank: { name: 'SCHLACHTBANK', desc: 'ZWEI RIPPENMÄULER UND IHRE WICHTE', col: SULFUR, from: 9, who: ['maw', 'maw', 'imp', 'imp', 'imp', 'imp'] },
  // die Gerippe
  trommel: { name: 'TROMMELFEUER', desc: 'DREI GERIPPE - LAUF WEITER!', col: GLARE, from: 9, who: ['rattler', 'rattler', 'rattler'] },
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
    drawn: true,
    frames: ['', ''],
    attack: '',
    animRate: 6,
    gore: [0.86, 0.1, 0.12],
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
    drawn: true,
    frames: ['', ''],
    attack: '',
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
    drawn: true,
    frames: ['', ''],
    attack: '',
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
    drawn: true,
    frames: ['', ''],
    attack: '',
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
    drawn: true,
    frames: ['', ''],
    attack: '',
    animRate: 3.2,
    gore: [0.8, 0.68, 0.32],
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
    drawn: true,
    frames: ['', ''],
    attack: '',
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
    // (gezeichnet in art/schemen.ts)
    drawn: true,
    frames: ['', ''],
    attack: '',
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
    drawn: true,
    frames: ['', ''],
    attack: '',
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
    frames: ['', ''],
    attack: '',
    drawn: true,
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
  // Marodeur: zielt, schießt – und muss dann laden, mit der Hand und in aller Ruhe (reach = so weit schießt er, windup = so
  // lange zielt er, damage = seine Freikugel; Kolben und Huf: ai/marauder.ts). Fällt er, kommen seine beiden Teufel frei
  marauder: {
    hp: 10,
    speed: 2.1,
    radius: 0.34,
    hitR: 0.44,
    w: 1.1,
    h: 1.5,
    fly: 0,
    drawn: true,
    frames: ['', ''],
    attack: '',
    animRate: 5,
    gore: [0.78, 0.1, 0.07],
    score: 25,
    heat: 0.06,
    cost: 3.5,
    knock: 1.8,
    damage: 16,
    reach: 11,
    windup: 1.05,
    recover: 0.95,
  },
  // Flaschenteufel: klein, schnell und tropfnass – kommt nur aus der Flasche eines Marodeurs (reach = aus so weit setzt er zum Stich an)
  familiar: {
    hp: 4,
    speed: 3.2,
    radius: 0.25,
    hitR: 0.36,
    w: 0.8,
    h: 0.9,
    fly: 0,
    drawn: true,
    frames: ['', ''],
    attack: '',
    animRate: 8,
    gore: SPIRIT,
    score: 8,
    heat: 0.025,
    cost: 1.2,
    knock: 3.6,
    damage: 8,
    reach: 2.1,
    windup: 0.28,
    recover: 0.5,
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
  // ---- das Grauen
  // Wiedergänger: fällt er unter Kugeln, sackt er nur zusammen – und steht wieder auf, wenn niemand sein Gebein zerschlägt
  revenant: {
    hp: 4,
    speed: 2.4,
    radius: 0.32,
    hitR: 0.42,
    w: 1,
    h: 1.25,
    fly: 0,
    drawn: true,
    frames: ['', ''],
    attack: '',
    animRate: 5,
    gore: [0.86, 0.82, 0.66],
    score: 20,
    heat: 0.05,
    cost: 2,
    knock: 2.6,
    damage: 12,
    reach: 1,
    windup: 0.3,
    recover: 0.45,
  },
  // Alb: so gut wie unsichtbar, bis er zuschlägt (oder getroffen wird) – und er kommt gern von hinten
  alb: {
    hp: 4,
    speed: 3.1,
    radius: 0.3,
    hitR: 0.4,
    w: 1,
    h: 1.25,
    fly: 0,
    // (gezeichnet in art/alb.ts)
    drawn: true,
    frames: ['', ''],
    attack: '',
    animRate: 7,
    gore: [0.5, 0.28, 0.85],
    score: 30,
    heat: 0.07,
    cost: 2.5,
    knock: 3,
    damage: 16,
    reach: 1.15,
    windup: 0.5,
    recover: 0.7,
  },
  // Basilisk: hält Abstand und starrt – hält sein Blick lange genug, brennt er (reach = so weit reicht er)
  basilisk: {
    hp: 8,
    speed: 1.75,
    radius: 0.38,
    hitR: 0.46,
    w: 1.25,
    h: 1.375,
    fly: 0,
    frames: ['', ''],
    attack: '',
    drawn: true,
    animRate: 4,
    gore: [0.95, 0.16, 0.2],
    score: 45,
    heat: 0.09,
    cost: 4.2,
    knock: 1.6,
    damage: 18,
    reach: 13,
    windup: 1.4,
    recover: 0.6,
  },
  // Klageweib: schwebt auf Abstand und schickt einen Schrei, der dem Spieler folgt (reach = so weit trägt er)
  banshee: {
    hp: 7,
    speed: 1.6,
    radius: 0.32,
    hitR: 0.42,
    w: 1,
    h: 1.375,
    fly: 0.14,
    frames: ['', ''],
    attack: '',
    drawn: true,
    animRate: 3,
    gore: [0.86, 0.9, 1],
    score: 45,
    heat: 0.09,
    cost: 3.4,
    knock: 2,
    damage: 12,
    reach: 12,
    windup: 0.8,
    recover: 0.5,
  },
  // Schinder: ein Schlächter mit Beil – und einem Haken an der Kette, der den Spieler zu ihm heranzieht
  flayer: {
    hp: 16,
    speed: 1.9,
    radius: 0.44,
    hitR: 0.52,
    w: 1.375,
    h: 1.5,
    fly: 0,
    frames: ['', ''],
    attack: '',
    drawn: true,
    animRate: 3.4,
    gore: [0.8, 0.12, 0.12],
    score: 80,
    heat: 0.14,
    cost: 5.5,
    knock: 0.9,
    damage: 22,
    reach: 1.5,
    windup: 0.45,
    recover: 0.6,
  },
  // ---- die Wichte
  // Wicht: Kanonenfutter – ein Treffer genügt, dafür kommen sie zu fünft und huschen im Zickzack heran
  imp: {
    hp: 1,
    speed: 3.4,
    radius: 0.24,
    hitR: 0.34,
    w: 0.75,
    h: 0.75,
    fly: 0,
    drawn: true,
    frames: ['', ''],
    attack: '',
    animRate: 9,
    gore: [0.9, 0.26, 0.18],
    score: 4,
    heat: 0.01,
    cost: 0.2,
    knock: 4,
    damage: 6,
    reach: 0.8,
    windup: 0.18,
    recover: 0.45,
    minor: true,
  },
  // Feuerteufel: hält Abstand und wirft Feuerbälle – langsam genug zum Ausweichen, und sie
  // verbrennen auch die Brut, die ihnen in die Bahn läuft (reach = so weit wirft er)
  pyro: {
    hp: 3,
    speed: 2.3,
    radius: 0.3,
    hitR: 0.4,
    w: 1,
    h: 1.25,
    fly: 0,
    drawn: true,
    frames: ['', ''],
    attack: '',
    animRate: 5,
    gore: [1, 0.45, 0.1],
    score: 15,
    heat: 0.05,
    cost: 1,
    knock: 2.8,
    damage: 10,
    reach: 11,
    windup: 0.55,
    recover: 0.4,
  },
  // Blutschwinge: kreist im Schwarm hoch über dem Spieler, kündigt sich mit einem Schrei an – und
  // stößt in gerader Linie auf ihn herab (reach = aus welchem Abstand, windup = so lange schreit sie
  // vorher, recover = so lange flattert sie benommen in Kopfhöhe, wenn sie ihn verfehlt hat)
  bat: {
    hp: 1,
    speed: 4.2,
    radius: 0.2,
    hitR: 0.38,
    w: 1,
    h: 0.75,
    fly: 0.3,
    // (art/blutschwinge.ts)
    frames: ['', ''],
    attack: '',
    drawn: true,
    animRate: 13,
    gore: WINE,
    score: 6,
    heat: 0.02,
    cost: 0.5,
    knock: 4,
    damage: 8,
    reach: 8.5,
    windup: 0.55,
    recover: 1.1,
    minor: true,
  },
  // Rippenmaul: ein gehörnter Dämon, dessen Maul in der Brust sitzt. Es klappt sie auf und speit einen Fächer Schlacke
  // (reach = so weit) – solange sie klafft, trifft man es doppelt. Aus der Nähe schlägt es mit den Krallen zu (windup,
  // damage, recover = der Hieb; alles Übrige: ai/maw.ts)
  maw: {
    hp: 20,
    speed: 2.5,
    radius: 0.38,
    hitR: 0.48,
    w: 1.35,
    h: 1.2,
    fly: 0,
    // (art/rippenmaul.ts)
    frames: ['', ''],
    attack: '',
    animRate: 6,
    gore: [0.75, 0.05, 0.05],
    score: 60,
    heat: 0.12,
    cost: 4.5,
    knock: 1.1,
    damage: 16,
    reach: 9.5,
    windup: 0.36,
    recover: 0.55,
    drawn: true,
  },
  // Gerippe: rennt, bleibt stehen, schießt einen Feuerstoß, rollt sich zur Seite und rennt weiter (reach = aus so weit legt es an, windup = so
  // lange, damage = eine Kugel, recover = so lange steht es danach still, wenn es nicht rollen kann; alles Übrige: ai/rattler.ts)
  rattler: {
    hp: 6,
    speed: 3.3,
    radius: 0.3,
    hitR: 0.42,
    w: 1,
    h: 1.15,
    fly: 0,
    drawn: true,
    frames: ['', ''],
    attack: '',
    animRate: 7,
    gore: [0.82, 0.74, 0.54],
    score: 25,
    heat: 0.06,
    cost: 3,
    knock: 2.4,
    damage: 7,
    reach: 9,
    windup: 0.64,
    recover: 0.95,
  },
  // ---- Turmsturm: die Bande, die den Turm besetzt hält (ai/gang.ts)
  // Schläger: rennt heran und schlägt mit dem Brecheisen zu
  thug: {
    hp: 4,
    speed: 3.0,
    radius: 0.3,
    hitR: 0.4,
    w: 1,
    h: 1,
    fly: 0,
    // (wie alle fünf eine gezeichnete Figur mit eigenen Bildern: art/schlaeger.ts, draw/bande.ts)
    frames: ['', ''],
    attack: '',
    animRate: 7,
    gore: [0.5, 0.03, 0.03],
    score: 12,
    heat: 0.05,
    cost: 1,
    knock: 3,
    damage: 9,
    reach: 0.95,
    windup: 0.3,
    recover: 0.42,
    human: true,
    drawn: true,
  },
  // Schütze: hält Abstand, legt an (windup) und feuert dann eine kurze Salve (reach = so weit schießt er,
  // damage = je Kugel, recover = so lange steht er nach der Salve)
  gunner: {
    hp: 5,
    speed: 2.3,
    radius: 0.3,
    hitR: 0.4,
    w: 1,
    h: 1,
    fly: 0,
    // (art/schuetze.ts)
    frames: ['', ''],
    attack: '',
    animRate: 6,
    gore: [0.5, 0.03, 0.03],
    score: 22,
    heat: 0.07,
    cost: 2.2,
    knock: 2.6,
    damage: 8,
    reach: 11,
    windup: 0.6,
    recover: 0.45,
    human: true,
    drawn: true,
  },
  // Söldner: ein alter Hase im Staubmantel, unter dem eine Weste steckt. Er geht stur auf einen zu, legt lange an
  // (windup) und feuert beide Läufe der Doppelflinte auf einmal; danach muss er nachladen (recover) und steht still.
  // Wer ihm dazwischen zu nahe kommt, bekommt den Stiefel (reach, damage; alles Übrige: ai/gang.ts)
  merc: {
    hp: 14,
    speed: 2,
    radius: 0.33,
    hitR: 0.44,
    w: 1.1,
    h: 1.1,
    fly: 0,
    // (art/soeldner.ts)
    frames: ['', ''],
    attack: '',
    animRate: 5,
    gore: [0.5, 0.03, 0.03],
    score: 45,
    heat: 0.12,
    cost: 3.6,
    knock: 1.3,
    damage: 10,
    reach: 1.3,
    windup: 0.9,
    recover: 2.25,
    human: true,
    drawn: true,
  },
  // Gardist: ein Möchtegern-Soldat in Paradeuniform mit zwei Uzis. Er bleibt in Bewegung, feuert im Seitwärtsgehen
  // eine lange Garbe, die dem Spieler nachwandert, und rollt sich ab, wenn man auf ihn schießt; danach lädt er nach
  // (recover). damage = je Kugel; alles Übrige: ai/gang.ts
  trooper: {
    hp: 7,
    speed: 2.7,
    radius: 0.3,
    hitR: 0.4,
    w: 1.05,
    h: 1.05,
    fly: 0,
    // (art/gardist.ts)
    frames: ['', ''],
    attack: '',
    animRate: 6,
    gore: [0.5, 0.03, 0.03],
    score: 32,
    heat: 0.09,
    cost: 3,
    knock: 2.4,
    damage: 7,
    reach: 9.5,
    windup: 0.55,
    recover: 1.5,
    human: true,
    drawn: true,
  },
  // Brecher: gepanzert und langsam. Aus kurzer Entfernung feuert er die Flinte ab; wer ihm zu nahe kommt, bekommt
  // den Kolben (reach, windup, damage = der Kolben; die Flinte: ai/gang.ts)
  heavy: {
    hp: 30,
    speed: 1.5,
    radius: 0.42,
    hitR: 0.52,
    w: 1.3,
    h: 1.3,
    fly: 0,
    // (art/brecher.ts)
    frames: ['', ''],
    attack: '',
    animRate: 4,
    // von den Platten springen Funken
    gore: [0.85, 0.5, 0.2],
    score: 90,
    heat: 0.2,
    cost: 6,
    knock: 0.6,
    damage: 16,
    reach: 1.25,
    windup: 0.5,
    recover: 0.6,
    human: true,
    drawn: true,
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
    frames: ['', ''],
    attack: '',
    animRate: 2.6,
    // (er blutet wie alles andere – nur der aus Asche, der aus Glut und der aus Drähten haben etwas anderes in sich)
    gore: [0.5, 0.03, 0.03],
    score: 600,
    heat: 0.3,
    cost: 0,
    knock: 0,
    damage: 10,
    reach: 14,
    windup: 0.62,
    recover: 0.45,
    drawn: true,
  },
};

/** Der Aschefürst der Glutkrypta: Was aus ihm herausfällt, glüht. Wie die Fürsten aussehen, steht in art/fuerst.ts. */
export const ASH: RGB = [1, 0.5, 0.14];
export const ASH_LORD: EnemyDef = { ...ENEMIES.lord, gore: ASH };
/** Der Höllenfürst: Farbe seiner Zauber, des Funkensturms und der Glutbrocken */
export const INFERNO: RGB = [1, 0.34, 0.06];
/** ... und er ist größer als die anderen Fürsten */
export const HELL_LORD: EnemyDef = { ...ENEMIES.lord, gore: [1, 0.36, 0.08], w: 2.5, h: 2.5, hitR: 0.85 };
/** Der Maschinenfürst des Tech-Labors: Farbe seiner Plasmabolzen und des Schneidstrahls */
export const PLASM: RGB = [0.35, 1, 0.55];
/** ... und er ist so groß wie der Höllenfürst */
export const TECH_LORD: EnemyDef = { ...ENEMIES.lord, gore: [0.4, 1, 0.6], w: 2.5, h: 2.5, hitR: 0.85 };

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
export const SOUL_OF: Record<EType, number> = {
  grunt: 1,
  skull: 0.4,
  spitter: 2,
  bloater: 2,
  brute: 6,
  leaper: 1.5,
  wraith: 2,
  toad: 3,
  ringer: 3,
  marauder: 2,
  familiar: 1,
  thief: 5,
  revenant: 1.5,
  alb: 2,
  basilisk: 3,
  banshee: 3,
  flayer: 5,
  imp: 0.2,
  pyro: 1,
  bat: 0.3,
  maw: 3,
  rattler: 1.5,
  thug: 1,
  gunner: 2,
  merc: 3.5,
  trooper: 3,
  heavy: 6,
  lord: 0,
};
