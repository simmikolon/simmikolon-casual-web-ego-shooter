// Der Turm (ArenaDef.turm): was eine Etage über die Arena hinaus mitbringt – ihre Wellen, was in den Fluren lauert, was herumliegt und
// welche Leuchten flackern. Die Etagen selbst stehen in etagen/, ihren Ablauf führt turm.ts.
import type { RGB } from '../../gfx/renderer';
import type { Kaliber, WaffenId } from '../data/arsenal';
import type { EType } from '../data/enemies';
import type { MutId } from '../data/perks';
import type { WavePlan } from '../data/waves';

/** So brennt eine Leuchte: ruhige Röhre, defekte, Alarmleuchte, langsames Atmen, fast aus (nur ab und zu ein Zucken) */
export type Lichtart = 'roehre' | 'defekt' | 'alarm' | 'atmet' | 'zuckt';

/** Wer in den Fluren wartet, bis man nahe genug ist */
export interface Lauer {
  type: EType;
  n: number;
  x: number;
  z: number;
}

/** Ein Trupp des Wachdienstes (alarm.ts): wer, und wie viele */
export type Trupp = readonly (readonly [EType, number])[];

/** Was auf der Etage zu finden ist */
export interface Fund {
  x: number;
  z: number;
  kind: 'waffe' | 'mun' | 'heart' | 'ward' | 'life';
  waffe?: WaffenId;
  cal?: Kaliber;
  zahl?: number;
}

/** Leuchtfeld in der Decke, das nicht ruhig brennt: Bild und Licht flackern zusammen (das Licht steht in ArenaDef.lights) */
export interface Tafel {
  x: number;
  y: number;
  z: number;
  col: RGB;
  mode: Lichtart;
  phase: number;
}

/** Was man besser nicht trifft (sprengt.ts): Giftfass, Gasflasche, Schaltkasten – oder ein Tank oder Schaubecken, in dem etwas schwimmt (x, z: Mitte) */
export interface Sprengstoff {
  art: 'fass' | 'gas' | 'tank' | 'becken' | 'kasten';
  x: number;
  z: number;
}

/** Was über einem hängt, bis man es herunterschießt (faellt.ts): `y` ist die Decke, `w` seine Breite */
export interface Haengt {
  art: 'luester' | 'glocke';
  x: number;
  y: number;
  z: number;
  w: number;
}

/** Ein Ventil an der Wand (dampf.ts): Es sitzt bei (x,z) und bläst nach (a,b) */
export interface Ventil {
  x: number;
  z: number;
  a: number;
  b: number;
}

/** Eine Lichtschranke zwischen zwei Sendern (strahlen.ts) */
export interface Schranke {
  ax: number;
  az: number;
  bx: number;
  bz: number;
}

/** Ein Förderband (band.ts): diese Zellen laufen nach (a,b), so schnell (Schritte je Sekunde) */
export interface Foerderband {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  a: number;
  b: number;
  v: number;
}

/** Ein Selbstschussgeschütz unter der Decke `y` (geschuetz.ts) */
export interface Selbstschuss {
  x: number;
  y: number;
  z: number;
}

/** Ein Gegengewicht (gewicht.ts): Es stürzt auf (x,z), so breit wie `w`, alle `takt` Sekunden */
export interface Gewicht {
  x: number;
  y: number;
  z: number;
  w: number;
  takt: number;
  phase: number;
}

/** Eine Anzeige an der Wand (schirm.ts), Mitte unten bei (x,y,z), sie läuft nach `lauf`: der Lageplan der Etage oder die Warteschleife */
export interface Anzeige {
  art: 'lage' | 'schleife';
  x: number;
  y: number;
  z: number;
  w: number;
  lauf: [number, number];
}

export type AuftragArt = 'halten' | 'abschalten' | 'kurier' | 'durchhalten';
/** Die `welle`-te Welle dieser Etage (ab 0) hat eine Aufgabe (auftrag.ts); `orte`: die Mitte der Zone oder wo die Anlagen stehen */
export interface Auftrag {
  welle: number;
  art: AuftragArt;
  orte: { x: number; z: number }[];
}

/** Ein verschlossenes Lager neben dem Kampfplatz der `welle`-ten Welle (lager.ts): Die Karte trägt einer von denen, die dort kommen. `tor`: seine erste
 * Zelle; die Ecken des Raums (eingeschlossen) und was darin liegt */
export interface Lager {
  welle: number;
  tor: [number, number];
  raum: [number, number, number, number];
  kern?: boolean;
  segen?: boolean;
  waffe?: WaffenId;
}

/** Jemand, der noch lebt (geisel.ts) – und was man davon hat, ihn zu befreien */
export interface Geisel {
  x: number;
  z: number;
  lohn: 'segen' | 'leben' | 'kern';
  wer: 'a' | 'b';
}

/** Eine Kamera unter der Decke (kamera.ts): Sie schwenkt um `yaw` und leuchtet bis `weit` Schritte vor sich auf den Boden */
export interface Ueberwacht {
  x: number;
  y: number;
  z: number;
  yaw: number;
  weit: number;
}

/**
 * Ein Hinterhalt (hinterhalt.ts): Sie fallen bei (x,z) aus der Decke `y`, brechen dort durch eine Scheibe oder stürmen aus einer Kabine, deren Mitte das
 * ist (`tor`: die erste Zelle ihrer Tür, `raum`: ihre Ecken, eingeschlossen). Ohne `welle` wartet er im Flur, bis man nahe genug ist, sonst kommt er
 * mitten in der `welle`-ten Welle der Etage (ab 0)
 */
export interface Hinterhalt {
  art: 'decke' | 'glas' | 'aufzug';
  x: number;
  y: number;
  z: number;
  wer: Trupp;
  welle?: number;
  tor?: [number, number];
  raum?: [number, number, number, number];
  /** Ein Gitter in einem Lüftungsschacht: Wer hier kommt und wann, sagt lueftung.ts, und das mehr als einmal */
  blech?: boolean;
}

/** Ein Ventilator quer im Schacht (propeller.ts), Mitte bei (x,z), `w0` breit, so hoch wie der Schacht; `laengs`: Er steht von Norden nach Süden */
export interface Propellerort {
  x: number;
  z: number;
  w0: number;
  h: number;
  laengs: boolean;
}
/** Eine Klappe in der Wand: Sie sitzt bei (x,z) und öffnet sich nach (a,b) */
export type Klappe = Ventil;
/** Eine Etage, durch die man nur hindurch muss (lueftung.ts) */
export interface Luftweg {
  /** der große Ventilator, hinter dem der Aufzug wartet, und die Stelle davor: Dorthin zieht die Luft */
  ausgang: Propellerort;
  vorn: { x: number; z: number };
  propeller: Propellerort[];
  klappen: Klappe[];
  /** Wer kommt: vorn die leichten, hinten die schweren. So viele Trupps sind es höchstens */
  trupps: readonly Trupp[];
  vorrat: number;
}

/** Wer den Spieler auf dieser Etage jagt (jaeger.ts), womit er beginnt, und was es dafür gibt, ihn zu erlegen */
export interface Jagd {
  type: 'brute' | 'flayer';
  name: string;
  tip: string;
  x: number;
  z: number;
  hp: number;
  lohn: 'segen' | 'kern';
}

/**
 * Hier wartet der Fürst der Etage hinter Glas (auftritt.ts): ein Becken über diesen Zellen (beide Ecken eingeschlossen) bis unter die Decke `h`; `titel`
 * steht im Bild, wenn es nachgibt
 */
export interface Grossbecken {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  h: number;
  titel: string;
}

/** Ein Kopf der Sprinkleranlage: Er sitzt bei (x,z) an der Wand und zeigt nach (a,b) */
export interface Sprinklerkopf {
  x: number;
  z: number;
  a: number;
  b: number;
}
/** Eine Sprinkleranlage (sprinkler.ts): Sie beregnet diese Zellen (beide Ecken eingeschlossen) unter der Decke `y` */
export interface Sprinkleranlage {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  y: number;
  koepfe: Sprinklerkopf[];
}

/** So klingt es hier, wenn sonst nichts klingt (klang/raum.ts) */
export type Raumart = 'halle' | 'buero' | 'bad' | 'archiv' | 'labor' | 'server' | 'baustelle' | 'chef' | 'garten' | 'dach' | 'kabine' | 'hotel' | 'tiefsee' | 'casino' | 'kapelle' | 'heizung' | 'bank' | 'rechenwerk' | 'post' | 'telefone' | 'wache' | 'winden' | 'luft';

export interface TurmDef {
  /** die wievielte Etage (ab 0; setzt etagen/index.ts), und wie sie heißt: 'LOBBY', 'FLOOR 04' */
  etage?: number;
  label: string;
  /** Ihre erste Welle zählt als die danach: so stark ist die Brut hier schon */
  vor: number;
  /** je Welle ihr Umfang; an welchen (ab 0) ein Fürst wartet; welche unter einem Vorzeichen stehen */
  plaene: WavePlan[];
  fuersten: number[];
  vorzeichen?: Record<number, MutId>;
  lauer: Lauer[];
  funde: Fund[];
  tafeln: Tafel[];
  sprengt: Sprengstoff[];
  haengt: Haengt[];
  /** Spielautomaten (automaten.ts) */
  automaten: { x: number; z: number }[];
  ventile: Ventil[];
  schranken: Schranke[];
  /** Löst jemand Alarm aus (alarm.ts): von diesen Posten kommen sie ... */
  alarm: { x: number; z: number }[];
  /** ... und das sind sie, abwechselnd */
  wachdienst?: readonly Trupp[];
  baender: Foerderband[];
  geschuetze: Selbstschuss[];
  /** Hier schaltet man sie um, und Kameras und Schranken aus (pult.ts) */
  pulte: { x: number; z: number }[];
  auftraege: Auftrag[];
  lager: Lager[];
  geiseln: Geisel[];
  kameras: Ueberwacht[];
  hinterhalte: Hinterhalt[];
  sprinkler: Sprinkleranlage[];
  jaeger?: Jagd;
  auftritt?: Grossbecken;
  lueftung?: Luftweg;
  gewichte: Gewicht[];
  anzeigen: Anzeige[];
  /** Offene Aufzugsschächte (beide Ecken eingeschlossen; schacht.ts zeichnet, was man sieht, wenn man hinabschaut) */
  schaechte: [number, number, number, number][];
  /** Dieses Rolltor (seine erste Zelle) ist die runde Tür des Haupttresors */
  rundtuer?: [number, number];
  /** So viele Gasflaschen stehen auf den Kampfplätzen (bau.ts sucht ihnen Ecken) */
  gas?: number;
  raum: Raumart;
  /** Keine Etage, sondern die Fahrt dorthin: von dieser Höhe (Meter) auf diese; draußen hängt das Bild der Stadt aus der dritten */
  fahrt?: [number, number, number];
  /** ... und kurz vor dem Ziel bleibt er stecken */
  steckt?: boolean;
  /** Womit man sie betritt, wenn man nicht von unten kommt (Waffen: zweimal genannt = ein Paar) */
  gepaeck: WaffenId[];
  /** Glasdächer (im Freien): hier liegen Sparren in der Höhe y */
  glasdach?: { x0: number; z0: number; x1: number; z1: number; y: number }[];
  /** So viele Fürsten warten auf den Etagen darunter (rechnet etagen/index.ts aus) */
  gefallen?: number;
  /** So stark ist der erste, zweite, ... Fürst des Turms: 2 heißt, wie anderswo der zweite (setzt etagen/index.ts) */
  raenge?: readonly number[];
  /** Die letzte: kein Aufzug mehr, am Ende öffnet sich das Tor */
  dach?: boolean;
}

/** So hell brennt eine Leuchte dieser Art gerade (0..1) */
export function helligkeit(art: Lichtart, phase: number, t: number): number {
  const w = t + phase * 7.3;
  if (art === 'roehre') return 0.97 + 0.03 * Math.sin(w * 90);
  if (art === 'atmet') return 0.72 + 0.28 * Math.sin(w * 1.3);
  if (art === 'alarm') {
    const k = (w * 0.8) % 1;
    return k < 0.5 ? Math.sin(k * 2 * Math.PI) ** 0.7 : 0.04;
  }
  // Startversuche einer kaputten Röhre: Salven aus An und Aus, dazwischen brennt sie (oder bleibt dunkel)
  const takt = Math.floor(w * 0.9),
    wuerfel = Math.abs(Math.sin(takt * 127.1 + phase * 311.7)) % 1;
  const zittert = Math.sin(w * 61) * Math.sin(w * 37 + phase) > 0.05 ? 1 : 0.12;
  if (art === 'zuckt') return wuerfel > 0.72 ? zittert * 0.9 : 0.02;
  return wuerfel > 0.45 ? 0.94 + 0.06 * Math.sin(w * 80) : zittert;
}
