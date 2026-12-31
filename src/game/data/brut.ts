// Die Brut: alle, denen man begegnet, in der Reihenfolge, in der man ihnen begegnet – und zuletzt die acht Fürsten. Was über sie im Raum
// der Brut steht (hud/brut.ts); gezeigt und erlegt werden sie in schau.ts.
import type { ArenaDef } from '../arena-def';
import { ENEMIES, type EType } from './enemies';
import { LORD } from './waves';

export interface Kin {
  type: EType;
  /** Unter diesem Namen wird gezählt, wie viele man erlegt hat (Game.bag) */
  key: string;
  /** Fürst: welcher (ArenaDef.bossKind; beim Gruftfürsten fehlt er) */
  lord?: ArenaDef['bossKind'];
  name: string;
  /** wer er ist ... */
  alias: string;
  /** ... wo man ihn trifft ... */
  from: string;
  /** ... und wie man ihn übersteht (zwei Zeilen zu 29 Zeichen) */
  tip: string;
  /** So viele Schüsse hält er im Raum der Brut aus */
  shots: number;
  /** So weit steht die Kamera weg (Schritt); fehlt es, richtet es sich nach seiner Größe */
  far?: number;
}

const kin = (type: EType, name: string, alias: string, from: number | string, shots: number, tip: string, far?: number): Kin => ({
  type,
  key: type,
  name,
  alias,
  from: typeof from === 'number' ? 'AB WELLE ' + from : from,
  tip,
  shots,
  far,
});
const lord = (kind: ArenaDef['bossKind'], name: string, alias: string, from: string, tip: string): Kin => ({
  ...kin('lord', name, alias, from, 7, tip),
  key: 'lord.' + (kind ?? 'gruft'),
  lord: kind,
});

export const BROOD: readonly Kin[] = [
  kin('grunt', 'GHUL', 'LEICHENFRESSER OHNE BAUCH', 1, 3, 'REISST ER DIE KLAUEN HOCH, GEH EINEN SCHRITT ZURÜCK.'),
  kin('skull', 'IRRLICHT', 'DIE KERZE BRENNT NOCH', 2, 1, 'EIN TREFFER GENÜGT. WARTE NICHT, BIS ES BEISST.'),
  kin('imp', 'WICHT', 'HALB RÜBE, HALB MAUL', 2, 1, 'EINER IST KEINER. NUR KOMMT ER NIE ALLEIN.'),
  kin('spitter', 'SPEIER', 'VOM KREUZGANG ABGEBROCHEN', 3, 3, 'LEUCHTET SEINE BRUST AUF, WEICH DER GALLE AUS.'),
  kin('leaper', 'HÄSCHER', 'VON DER KETTE GELASSEN', 3, 3, 'DUCKT ER SICH, TRITT ZUR SEITE: ER FLIEGT VORBEI.'),
  kin('bat', 'BLUTSCHWINGE', 'AUSGEHUNGERT, SEIT SIE STARB', 3, 2, 'NACH DEM SCHREI STÖSST SIE HERAB. FANG SIE AB.'),
  kin('bloater', 'BLÄHLING', 'KELLERMEISTER VOLLER GLUT', 4, 3, 'ERSCHIESS IHN, SOLANGE ER ZWISCHEN DEN ANDEREN STEHT.'),
  kin('marauder', 'MARODEUR', 'LANDSKNECHT MIT HORN UND HUF', 4, 4, 'ZISCHT DAS PULVER AUF DER PFANNE, SCHLAG EINEN HAKEN.'),
  kin('familiar', 'FLASCHENTEUFEL', 'FRISCH AUS DER FLASCHE', 'AUS DEM MARODEUR', 2, 'ER STICHT IM SPRUNG. BLEIB NICHT STEHEN.'),
  kin('pyro', 'FEUERTEUFEL', 'VOM SCHEITERHAUFEN GESTIEGEN', 4, 3, 'SEIN FEUER VERBRENNT AUCH DIE BRUT. STELL SIE DAZWISCHEN.'),
  kin('thief', 'LANGFINGER', 'EIN SACK VOLL BEUTE', 4, 2, 'ERLEG IHN, EHE ER IM BODEN VERSCHWINDET.'),
  kin('wraith', 'SCHEMEN', 'EIN LEERES KOSTÜM TANZT', 5, 3, 'KEINE MAUER HÄLT IHN AUF. ERLEDIG IHN ZUERST.'),
  kin('revenant', 'WIEDERGÄNGER', 'VERLOR SEINE LETZTE SCHLACHT', 5, 3, 'ZERSCHLAG SEIN GEBEIN, SONST STEHT ER WIEDER AUF.'),
  kin('maw', 'RIPPENMAUL', 'SEINE RIPPEN SIND DIE ZÄHNE', 5, 5, 'KLAPPT SEINE BRUST AUF, SCHIESS HINEIN.'),
  kin('brute', 'KOLOSS', 'DER SCHLECHT BEGRABENE', 6, 6, 'IST DER GRABSTEIN OBEN, BLEIB AUSSER REICHWEITE.'),
  kin('toad', 'UNKE', 'IHRE KRONE IST ANGEWACHSEN', 6, 4, 'LAUF AUS DEM RING UND BLEIB AUS DER PFÜTZE.'),
  kin('rattler', 'GERIPPE', 'KNOCHEN MIT MASCHINENGEWEHR', 6, 3, 'SPANNT ES DURCH, LAUF WEITER UND KEHR NICHT UM.'),
  kin('ringer', 'GLÖCKNER', 'DEN TURM AUF DEM BUCKEL', 7, 4, 'SEIN GELÄUT MACHT ALLE RASEND. ERLEDIG IHN ZUERST.'),
  kin('alb', 'ALB', 'DER WECKER TICKT SCHON', 7, 3, 'DU SIEHST IHN KAUM. HÖRST DU IHN FAUCHEN, SPRING WEG.'),
  kin('basilisk', 'BASILISK', 'SIEH IHM NICHT IN DIE AUGEN', 8, 4, 'STARRT ER, STELL DICH HINTER EINE MAUER, EHE ES BRENNT.'),
  kin('banshee', 'KLAGEWEIB', 'SIE WEINT NICHT UM DICH', 9, 4, 'IHR SCHREI FOLGT DIR. SCHIESS IHN AB.'),
  kin('flayer', 'SCHINDER', 'KEIN STÜCK HAUT IST SEINS', 10, 6, 'KREIST DER HAKEN, WEICH ZUR SEITE, SONST HAT ER DICH.'),
  lord(undefined, 'GRUFTFÜRST', 'ZAUBERN KANN NUR DAS GESICHT', 'IM KLOSTERHOF', 'SCHLÜPF DURCH DIE LÜCKEN IN SEINEM FLUCHRING.'),
  lord('bell', 'ERTRUNKENER ABT', 'ER LÄUTET NOCH IMMER ZUR MESSE', 'IM MAHLSTROM', 'LÄUTET ER, SCHIESS AUF DIE GLOCKEN, EHE SIE SCHLAGEN.'),
  lord('ash', 'ASCHEFÜRST', 'VERKOHLT, NICHT ERLOSCHEN', 'IN DER GLUTKRYPTA', 'STEH NIE STILL: UNTER DIR BRICHT DIE GLUT HERVOR.'),
  lord('bone', 'GEBEINFÜRST', 'TRÄGT DIE KNOCHEN AUSSEN', 'IM BEINHAUS', 'RUFT ER SEINE IRRLICHTER, WECHSELN DIE FALLGITTER.'),
  lord('storm', 'RABENFÜRST', 'GERÄDERT, NICHT GESTORBEN', 'AM RABENSTEIN', 'RUFT ER DEN BLITZ, RAUS AUS DEM WASSER.'),
  lord('hell', 'HÖLLENFÜRST', 'DER MASSIGSTE VON ALLEN', 'IN DER HÖLLE', 'TOBT DER FUNKENSTURM, SUCH DIR EIN DACH.'),
  lord('mist', 'NEBELFÜRST', 'AUS IHM WÄCHST DER WALD', 'IN DER NEBELKLAMM', 'KOMMT DIE NEBELFLUT, LAUF ZUR GLUT: DORT BLEIBT ES KLAR.'),
  lord('sun', 'SONNENFRESSER', 'SATT IST ER NOCH LANGE NICHT', 'IM SONNENGRAB', 'RUFT ER DEN SOG, STELL DICH HINTER EINE MAUER.'),
];

/** Wie viele der Grenzen v überschreitet – und eins dazu: 1 bis 5 */
const rate = (v: number, steps: readonly number[]): number => 1 + steps.filter((s) => v > s).length;

/** Leben, Tempo und Schaden in Fünfteln, abgelesen an den Werten, mit denen gekämpft wird (0: Er tut einem selbst nichts) */
export function traits(k: Kin): { life: number; pace: number; harm: number } {
  const d = ENEMIES[k.type];
  return {
    life: rate(k.type === 'lord' ? LORD.hp : d.hp, [2, 4, 9, 25]),
    pace: rate(d.speed, [1.8, 2.4, 3.1, 4]),
    harm: d.damage > 0 ? rate(d.damage, [8, 10, 14, 20]) : 0,
  };
}
