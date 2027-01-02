// Schwierigkeitsgrade. Jede Stufe ist eine Zeile Zahlen, an denen Spieler, Brut und Beute
// hängen – das Spiel selbst kennt keine Sonderfälle je Stufe. Bestwerte werden je Stufe
// getrennt geführt.
import type { RGB } from '../gfx/renderer';

export interface Difficulty {
  /** Kennung für Speicher und URL (?stufe=...) */
  id: string;
  name: string;
  /** eine Zeile fürs Menü */
  desc: string;
  col: RGB;
  /** Leben zu Beginn */
  hp: number;
  /** Lebenslichter zu Beginn: so oft steht man wieder auf */
  lives: number;
  /** Schaden, den man einsteckt */
  hurt: number;
  /** Nachschub: wie viel Brut die Gruft schickt und wie viel davon zugleich im Raum steht */
  flow: number;
  /** Tempo der Brut – laufen, zaubern, Geschosse */
  speed: number;
  /** wie steil der Druck nach der Aufwärmphase anzieht */
  ramp: number;
  /** wie hart der Zorn der Gruft ausfällt (je gefallenem Fürsten) */
  wrath: number;
  /** Leben des Fürsten */
  bossHp: number;
  /** Beute: wie oft Herzen und Kraftgaben fallen */
  loot: number;
  /** so viele Seelen kostet ein Segen am Altar */
  souls: number;
  /** wie schnell der Rausch abkühlt */
  cool: number;
}

export const DIFFICULTIES: Difficulty[] = [
  {
    id: 'novize',
    name: 'NOVICE',
    desc: 'MERCIFUL CRYPT: 150 HEALTH, 2 LIFELIGHTS',
    col: [0.45, 1, 0.5],
    hp: 150,
    lives: 2,
    hurt: 0.7,
    flow: 0.85,
    speed: 0.94,
    ramp: 0.9,
    wrath: 1,
    bossHp: 0.75,
    loot: 1.3,
    souls: 1.2,
    cool: 0.75,
  },
  {
    id: 'pilger',
    name: 'PILGRIM',
    desc: 'FAIR FIGHT: 120 HEALTH, 1 LIFELIGHT',
    col: [0.55, 0.95, 1],
    hp: 120,
    lives: 1,
    hurt: 0.85,
    flow: 0.92,
    speed: 0.97,
    ramp: 1,
    wrath: 1,
    bossHp: 0.9,
    loot: 1.15,
    souls: 1.6,
    cool: 0.9,
  },
  {
    id: 'templer',
    name: 'TEMPLAR',
    desc: 'NO SAFETY NET: 100 HEALTH, NO LIFELIGHT',
    col: [1, 0.72, 0.3],
    hp: 100,
    lives: 0,
    hurt: 1,
    flow: 1,
    speed: 1,
    ramp: 1,
    wrath: 1,
    bossHp: 1,
    loot: 1,
    souls: 2.5,
    cool: 1,
  },
  {
    id: 'maertyrer',
    name: 'MARTYR',
    desc: 'MERCILESS: BIGGER HORDE, HARDER HITS',
    col: [1, 0.25, 0.3],
    hp: 100,
    lives: 0,
    hurt: 1.25,
    flow: 1.15,
    speed: 1.06,
    ramp: 1.4,
    wrath: 1.3,
    bossHp: 1.25,
    loot: 0.8,
    souls: 3.5,
    cool: 1.1,
  },
];

/** Vorgewählt, solange nichts anderes gemerkt ist: der Pilger */
export const DIFF_DEFAULT = 1;
/**
 * So hart war die Gruft, bevor es Stufen gab: Bestwerte aus dieser Zeit gehören dem Templer
 * (er behält deshalb die alten Speicher-Schlüssel).
 */
export const DIFF_LEGACY = 2;

// ---------------------------------------------------------------- Grundschwierigkeit der Arenen

/**
 * So viel härter ist die Brut einer Arena von sich aus (0 = wie sie in den Tabellen steht). Auch der Klosterhof hat einen
 * Punkt, seit er so viel Auslauf bietet – die leichteste Arena bleibt er. Das rührt nicht an den Wellen: Länge,
 * Kontingent, Höchstzahl und Pausen sind überall gleich. Die Zahlen steigen nicht der Reihe nach, weil die Arenen
 * verschieden viel Deckung und Auslauf bieten – was steigt, ist, wie schwer es sich am Ende spielt (npm run balance).
 */
export const ARENA_GRADE: Record<string, number> = { gruft: 1, krypta: 3.5, beinhaus: 5, rabenstein: 6.5, hoelle: 4.5, klamm: 6, sonnengrab: 7, abstieg: 4, zwingburg: 4.5, katakomben: 5 };
/** Je Punkt: Treffer schmerzen so viel mehr, die Brut ist so viel schneller, und gefährliche Arten kommen so viele Wellen früher */
export const GRADE = { hurt: 0.1, speed: 0.015, early: 0.5 };

/**
 * Mit den klassischen Waffen sind die Arenen ab der zweiten um so viele Punkte leichter: Die Zahlen oben sind auf das Relikt abgestimmt, das mit jedem
 * Kill wächst. Der Klosterhof bleibt, wie er ist. (Unter 0 heißt: leichter, als es in den Tabellen steht)
 */
const KLASSISCH_LEICHTER = 4.5;
export const gradeOf = (arena: string, klassisch: boolean): number => {
  const grade = ARENA_GRADE[arena] ?? 0;
  return klassisch && arena !== 'gruft' && arena in ARENA_GRADE ? grade - KLASSISCH_LEICHTER : grade;
};

/** Der Schwierigkeitsgrad, wie er in einer bestimmten Arena gilt */
export interface ArenaDifficulty extends Difficulty {
  /** um so viele Wellen früher kommen die gefährlichen Arten */
  early: number;
}
export const inArena = (diff: Difficulty, grade: number): ArenaDifficulty => ({
  ...diff,
  hurt: diff.hurt * (1 + GRADE.hurt * grade),
  speed: diff.speed * (1 + GRADE.speed * grade),
  early: Math.round(GRADE.early * grade),
});
