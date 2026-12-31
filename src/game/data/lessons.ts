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
  brocken: ['DER GLUTBROCKEN TRIFFT AUCH DIE BRUT', 'LOCK SIE INS FREIE', [1, 0.34, 0.06]],
  lampe: ['TASCHENLAMPE', 'IM FINSTERN GEHT SIE VON SELBST AN', [1, 0.93, 0.7]],
  tuer: ['STEINTÜREN', 'SIE ÖFFNEN SICH VON SELBST - AUCH DER BRUT', [1, 0.72, 0.3]],
  nebel: ['NEBELFLUT', 'ER KRIECHT AUS DEN GRÜFTEN - NUR DIE GLUT HÄLT IHN FERN', [0.62, 0.95, 0.86]],
  faehrte: ['ABGEHÄNGT', 'OHNE SICHT VERLIERT DIE BRUT DEINE FÄHRTE', [0.72, 0.3, 1]],
  blick: ['DER BLICK TRIFFT, WAS IM WEG STEHT', 'BRING ETWAS DICKES ZWISCHEN DICH UND DEN BASILISKEN', GAZE],
  feuer: ['DER FEUERBALL VERBRENNT AUCH DIE BRUT', 'LASS SIE IHM IN DIE BAHN LAUFEN', BLAZE],
  kugel: ['DIE FREIKUGEL TRIFFT, WER IM WEG STEHT', 'STELL EINEN VON IHNEN ZWISCHEN DICH UND DEN MARODEUR', SPIRIT],
  ramme: ['GERAMMT!', 'DIE ERSTEN DREI TRIFFT ES VOLL, DEN REST WIRFST DU UM', [0.55, 0.95, 1]],
  gnade: ['ER TAUMELT!', 'RAMM IHN MIT DEM SCHUB, SOLANGE ER BLAU LEUCHTET - DAS GIBT LEBEN', [0.34, 0.54, 1]],
  leere: ['DIE LEERE GIBT DICH WIEDER HER', 'ABER DIE BRUT BEHÄLT SIE - STOSS SIE HINAB', [0.72, 0.5, 1]],
  wurf: ['EIN WURFKREIS', 'ER SCHLEUDERT DICH AUF DIE NÄCHSTE INSEL - SCHIESS IM FLUG', [0.4, 0.9, 1]],
  sog: ['DAS SCHWARZE LOCH HOLT ATEM', 'EINE MAUER IM NORDEN SCHÜTZT - WER AM RAND STEHT, DEN HOLT ES', [1, 0.8, 0.42]],
  blitz: ['EIN RAD LÄDT SICH AUF', 'RAUS AUS DEM WASSER - UND LASS DIE BRUT DARIN', [0.5, 0.74, 1]],
  glocke: ['DIE GLOCKE SCHLÄGT', 'IHR SCHALL BETÄUBT DIE BRUT - DANN MUSS SIE RUHEN', [0.24, 1, 0.86]],
  gelaeut: ['DER ABT GREIFT NACH DEN SEILEN', 'SCHIESS EINE GLOCKE AN, EHE SIE SCHLÄGT - UND SIE GEHÖRT DIR', [0.92, 0.36, 1]],
} as const satisfies Record<string, readonly [string, string, RGB]>;
export type Lesson = keyof typeof LESSONS;
export const LESSON_ORDER = Object.keys(LESSONS) as Lesson[];

/**
 * Wie oft welcher Hinweis schon gezeigt wurde (zwei Bit je Art bzw. Lektion; was in `seen` keinen
 * Platz mehr hat, steht in `more`). app/lore.ts merkt es sich über die Sitzung hinaus.
 */
export const LORE = { seen: 0, more: 0, cores: 0, dread: 0 };
