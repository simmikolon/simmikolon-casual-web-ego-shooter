import type { RGB } from '../../gfx/renderer';
import { BILE, BLAZE, BRASS, GAZE, SPIRIT } from './enemies';

/**
 * Was man über das Zusammenspiel der Brut wissen sollte – eingeblendet, wenn es zum ersten Mal vor
 * den Augen des Spielers geschieht (wie die Ersthinweise: einmal je Partie, die ersten paar Male).
 */
export const LESSONS = {
  rotte: ['', 'FÄLLT DER BANNERTRÄGER ZUERST, TAUMELT DER REST', [1, 1, 1]],
  galle: ['GALLE ÄTZT AUCH DIE BRUT', 'LOCK SIE HINDURCH', BILE],
  satz: ['DER HÄSCHER REISST UM, WAS IM WEG STEHT', 'WEICH AUS - UND ER TRIFFT DIE SEINEN', [1, 0.5, 0.34]],
  pulver: ['SEIN PULVER BRENNT!', 'FEUER SPRENGT DEN MARODEUR - UND ALLES UM IHN HER', BLAZE],
  bann: ['DER BANN BRICHT', 'OHNE GLÖCKNER TAUMELT, WEN ER TRIEB', BRASS],
  blitz: ['DER BLITZ TRIFFT AUCH DIE BRUT', 'LOCK SIE INS FREIE', [1, 0.88, 0.3]],
  ableiter: ['BLITZABLEITER', 'IN SEINEM KREIS BIST DU SICHER - DIE BRUT NICHT', [1, 0.88, 0.3]],
  lache: ['WASSER LEITET', 'SCHLÄGT ES IN EINE LACHE EIN, TRIFFT ES ALLE DARIN', [0.5, 0.92, 1]],
  brocken: ['DER GLUTBROCKEN TRIFFT AUCH DIE BRUT', 'LOCK SIE INS FREIE', [1, 0.34, 0.06]],
  laser: ['LASERSCHRANKE', 'IM SCHUB KOMMST DU UNVERSEHRT HINDURCH', [1, 0.32, 0.22]],
  schranke: ['DER LASER SCHNEIDET AUCH DIE BRUT', 'LOCK SIE DURCH DIE SCHRANKEN', [1, 0.32, 0.22]],
  tank: ['VERSUCHSTANK GEBORSTEN', 'FROST, BLITZ, FEUER, SOG - JE NACH FARBE', [0.45, 0.95, 1]],
  lampe: ['TASCHENLAMPE', 'IM FINSTERN GEHT SIE VON SELBST AN', [1, 0.93, 0.7]],
  tuer: ['STEINTÜREN', 'SIE ÖFFNEN SICH VON SELBST - AUCH DER BRUT', [1, 0.72, 0.3]],
  nebel: ['NEBELFLUT', 'ER KRIECHT AUS DEN GRÜFTEN - NUR DIE GLUT HÄLT IHN FERN', [0.62, 0.95, 0.86]],
  faehrte: ['ABGEHÄNGT', 'OHNE SICHT VERLIERT DIE BRUT DEINE FÄHRTE', [0.72, 0.3, 1]],
  blick: ['DER BLICK TRIFFT, WAS IM WEG STEHT', 'BRING ETWAS DICKES ZWISCHEN DICH UND DEN BASILISKEN', GAZE],
  feuer: ['DER FEUERBALL VERBRENNT AUCH DIE BRUT', 'LASS SIE IHM IN DIE BAHN LAUFEN', BLAZE],
  kugel: ['DIE FREIKUGEL TRIFFT, WER IM WEG STEHT', 'STELL EINEN VON IHNEN ZWISCHEN DICH UND DEN MARODEUR', SPIRIT],
  ramme: ['GERAMMT!', 'DIE ERSTEN DREI TRIFFT ES VOLL, DEN REST WIRFST DU UM', [0.55, 0.95, 1]],
  gnade: ['ER TAUMELT!', 'RAMM IHN MIT DEM SCHUB, SOLANGE ER BLAU LEUCHTET - DAS GIBT LEBEN', [0.34, 0.54, 1]],
  finsternis: ['MONDFINSTERNIS', 'DER KRISTALL ZIEHT WEITER - FOLGE DEM STRAHL UND BRING DAS LICHT ZURÜCK', [1, 0.8, 0.4]],
  beil: ['DAS BEIL SCHNEIDET AUCH DIE BRUT', 'LOCK SIE DURCH DIE RINNE, WENN ES KOMMT', [1, 0.8, 0.4]],
} as const satisfies Record<string, readonly [string, string, RGB]>;
export type Lesson = keyof typeof LESSONS;
export const LESSON_ORDER = Object.keys(LESSONS) as Lesson[];

/**
 * Wie oft welcher Hinweis schon gezeigt wurde (zwei Bit je Art bzw. Lektion; was in `seen` keinen
 * Platz mehr hat, steht in `more`). app/lore.ts merkt es sich über die Sitzung hinaus.
 */
export const LORE = { seen: 0, more: 0, cores: 0, arms: 0, dread: 0 };
