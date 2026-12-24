// Turmsturm, Etage 4: das Forum – das Geschoss, das Besucher zu sehen bekommen. Rosa Granit, Messing und ein Wasserfall
// unter Glas; ringsum alles, was man für einen Tag voller Vorträge braucht:
//
//   Welle 1  die Lobby (vier Einheiten hoch, mit Becken, Insel und Bäumen), der Westgang, die Waschräume für Damen und
//            Herren und der Umkleideraum
//   Welle 2  die Cafeteria mit Ausgabe und Küche – und dahinter der Technikraum (öffnet nach Welle 1)
//   Welle 3  der Tagungsflügel: Foyer, zwei Sitzungszimmer, Aufenthaltsraum, Seminarraum. Nach Welle 2 fällt der Strom
//            aus; erst wer am Sicherungskasten im Technikraum die Stellung hält, bekommt Licht und Türen zurück
//   Welle 4  der Präsentationssaal: ansteigende Reihen, eine echte Bühne, Regie und Hinterbühne (die Schlüsselkarte hat
//            der Letzte aus Welle 3 bei sich) – hinter der Bühne fährt der Aufzug ab
//
// Dazu der Kühlraum neben der Küche: er geht nach genug Abschüssen auf.
//
// Aus dem Aufzug tritt man in einen niedrigen Vorraum (1,5) und sieht hinaus unter das Glasdach (4) – dieser Schritt ist
// der Grund für die ganze Etage. Der Saal macht dasselbe noch einmal: Seitengänge 2,5, über der Bühne 4.
import { T } from '../../art/tiles/ids';
import type { ArenaDef, LightDef, PropDef } from '../arena-def';
import { FloorPlan, TW_ALERT, TW_DAY, TW_HIGH, TW_LOBBY, TW_LOW, TW_PALE, TW_WARM, onWall, shine } from './kit';
import { TOWER_THEME, checkFloor } from './common';

type Col = [number, number, number];
const W = 58,
  D = 48;
/** Weiße Kacheln, kaltes Licht: hier gibt es keine einzige warme Lampe */
const STERIL: Col = [0.62, 0.68, 0.71];
const KUECHE: Col = [0.62, 0.66, 0.64];
const GANG: Col = [0.72, 0.62, 0.46];
const TAGUNG: Col = [0.94, 0.92, 0.8];
const GLAS: Col = [TW_DAY[0] * 0.8, TW_DAY[1] * 0.8, TW_DAY[2] * 0.8];
const LOUNGE: Col = [0.95, 0.64, 0.34];
const SAAL: Col = [1.05, 0.8, 0.55];
/** Decken über Seitengang und Bühne */
const SEITE = 2.5;

/** Die Ränge im Saal: Rang t beginnt bei z = 5 + 2t und liegt t Viertel hoch; nach hinten werden die Reihen breiter */
const RANG: [number, number][] = [
  [31, 43],
  [30, 44],
  [29, 45],
  [29, 45],
  [29, 45],
];

function plan(): FloorPlan {
  const p = new FloorPlan(W, D, TW_LOBBY);

  // ================================================================ der Kern
  p.box(23, 21, 34, 28, 'K');
  p.box(28, 26, 29, 27, 'l');
  p.door(28, 28, 29, 28, T.TW_LIFT_UP);
  p.box(24, 23, 26, 25, 's');
  p.door(23, 23, 23, 24, T.TW_STAIR_UP);
  p.box(31, 22, 33, 24, 's');
  p.door(34, 23, 34, 24, T.TW_STAIR_UP);
  p.mark(26, 28, T.TW_SIGN, 's');

  // ================================================================ die Lobby
  p.box(18, 30, 39, 46, '1');
  p.box(23, 29, 34, 29, '1');
  p.roof(23, 29, 34, 31, TW_LOW);
  // das Achteck unterm Glasdach
  for (const [z0, z1, x0, x1] of [
    [32, 32, 24, 33],
    [33, 33, 23, 34],
    [34, 41, 22, 35],
    [42, 42, 23, 34],
    [43, 43, 24, 33],
  ]) p.roof(x0, z0, x1, z1, TW_LOBBY, T.W8_SKYLIGHT);
  for (const [x, z] of [
    [23, 32],
    [34, 32],
    [21, 34],
    [36, 34],
    [21, 41],
    [36, 41],
    [23, 43],
    [34, 43],
  ]) p.box(x, z, x, z, '#');
  // das Becken: über die Granitscheibe im Süden läuft das Wasser, in der Mitte steht eine Insel
  p.box(26, 35, 31, 35, '~');
  p.box(25, 36, 32, 39, '~');
  p.roof(26, 35, 31, 35, TW_LOBBY, T.W8_SKYLIGHT);
  p.roof(25, 36, 32, 39, TW_LOBBY, T.W8_SKYLIGHT);
  p.bed(28, 37, 29, 38, [
    ['twpalme', 28.7, 37.6, 2.2],
    ['twpalme', 29.4, 38.3, 1.7],
    ['twfarn', 28.4, 37.3, 0.9],
    ['twfarn', 29.6, 37.4, 1],
    ['twfarn', 28.4, 38.6, 1],
    ['twfarn', 29.5, 38.8, 0.9],
  ]);
  p.put(27, 40, 30, 40, 'σ');
  p.bed(25, 40, 26, 41, [
    ['twbaum', 26, 41, 2.1],
    ['twfarn', 25.4, 40.4, 0.9],
    ['twfarn', 26.6, 40.5, 0.8],
    ['twfarn', 25.4, 41.6, 0.9],
  ]);
  p.bed(31, 40, 32, 41, [
    ['twbaum2', 32, 41, 2.1],
    ['twfarn', 31.4, 40.5, 0.8],
    ['twfarn', 32.6, 40.4, 0.9],
    ['twfarn', 32.6, 41.6, 0.9],
  ]);
  // der Empfang vor dem Schriftzug
  p.put(37, 36, 37, 40, 'Ω');
  // Bänke, Vitrine, Pflanzen
  p.put(18, 36, 18, 38, 'υ');
  p.put(24, 46, 26, 46, 'υ');
  p.put(29, 46, 31, 46, 'υ');
  p.put(37, 46, 38, 46, 'υ');
  p.put(29, 43, 29, 43, 'τ');
  for (const [x, z] of [
    [27, 46],
    [32, 46],
    [39, 46],
    [18, 35],
    [18, 39],
    [35, 30],
    [39, 42],
  ]) p.plant(x, z);
  // Depot der ersten Welle
  p.put(33, 44, 34, 45, 'B');
  // die Feuertreppe in der Ecke
  p.box(18, 43, 21, 46, 'K');
  p.box(18, 44, 20, 46, 's');
  p.door(21, 44, 21, 45, T.TW_STAIR_UP);

  // ================================================================ Westgang
  p.box(18, 12, 22, 29, '1');
  p.roof(18, 12, 22, 29, TW_LOW);
  p.roof(18, 14, 22, 18, TW_HIGH);
  p.bed(20, 15, 20, 17, [
    ['twficus', 20.5, 15.5, 0.9],
    ['twfarn', 20.5, 16.3, 0.9],
    ['twficus', 20.5, 17.5, 0.8],
  ]);
  p.plant(22, 12);
  p.plant(18, 28);
  p.put(18, 20, 18, 21, 'υ');

  // ================================================================ die Waschräume
  // ---- Damen: vorn die Waschtische, dahinter die Kabinen
  p.box(9, 28, 16, 35, '0');
  p.box(1, 28, 7, 35, '0');
  p.box(8, 31, 8, 32, '0');
  p.leaf(17, 30, 17, 30, 'weiss');
  p.put(10, 35, 15, 35, 'β');
  p.stallRow(1, 28, 'αOαOααOα');
  p.stallRow(4, 29, 'αOααOα');
  p.stallRow(5, 29, 'OααOαα');
  // ---- Herren: spiegelverkehrt an derselben Wand
  p.box(9, 37, 16, 42, '0');
  p.box(9, 43, 11, 46, '0');
  p.box(1, 37, 7, 46, '0');
  p.box(8, 41, 8, 42, '0');
  p.leaf(17, 41, 17, 41, 'weiss');
  p.put(10, 37, 15, 37, 'β');
  p.stallRow(1, 38, 'αOααOαOα');
  p.stallRow(4, 43, 'αOαα');
  p.stallRow(5, 43, 'αααO');
  for (let x = 10; x <= 15; x++) p.mark(x, 36, T.F4_MIRROR);
  // (außen Mauer statt Fenster: Kacheln, Spülkästen, oben Glasbausteine)
  p.box(0, 28, 0, 46, '#');
  p.box(1, 47, 11, 47, '#');
  p.box(2, 47, 3, 47, 'L');
  p.box(9, 47, 11, 47, 'L');
  for (let z = 28; z <= 45; z++) p.mark(0, z, T.F4_STALL_BACK, 'e');
  // ---- Besenkammer
  p.box(13, 44, 16, 46, '0');
  p.leaf(14, 43, 14, 43, 'weiss');
  p.put(15, 46, 16, 46, 'X');
  p.put(13, 46, 13, 46, 'J');
  // ---- Umkleide mit Duschen
  p.box(10, 21, 16, 26, '0');
  p.leaf(17, 23, 17, 23, 'weiss');
  p.stamp(10, 21, ['ξξ..ξξξ', '.......', '.......', '..ξξξ..', '..υυυ..', '.......']);
  for (const x of [10, 11, 12, 14, 15, 16]) p.mark(x, 27, T.F4_SHOWER, 'n');

  // ================================================================ die Cafeteria
  p.box(1, 1, 16, 12, '2');
  p.box(17, 1, 17, 10, '2');
  p.box(18, 5, 21, 10, '2');
  p.roof(1, 11, 16, 12, TW_LOW);
  p.roof(4, 3, 15, 8, SEITE);
  p.roof(6, 4, 13, 7, SEITE, T.W8_LUMI);
  p.box(19, 1, 21, 3, 's');
  p.door(18, 1, 18, 2, T.TW_STAIR_UP);
  p.leaf(19, 11, 20, 11, 'pforte');
  p.put(3, 11, 14, 11, 'γ');
  // Tische, in der Mitte das Depot der zweiten Welle
  for (const [x0, z0, x1, z1] of [
    [3, 2, 4, 2],
    [8, 2, 9, 2],
    [13, 2, 14, 2],
    [2, 5, 2, 6],
    [6, 5, 6, 6],
    [14, 5, 14, 6],
    [3, 9, 4, 9],
    [8, 9, 9, 9],
    [13, 9, 14, 9],
    [18, 7, 18, 8],
  ]) p.put(x0, z0, x1, z1, 'ζ');
  p.put(10, 5, 11, 6, 'B');
  p.put(21, 5, 21, 6, 'v');
  for (const [x, z] of [
    [1, 1],
    [6, 1],
    [11, 1],
    [17, 5],
    [21, 9],
    [1, 8],
  ]) p.plant(x, z);
  // ---- Küche
  p.box(6, 14, 16, 19, '3');
  p.roof(6, 14, 16, 19, TW_HIGH);
  p.leaf(15, 13, 15, 13, 'schwing');
  p.leaf(17, 16, 17, 16, 'schwing');
  p.leaf(13, 20, 13, 20, 'dienst');
  p.hatch(7, 13, 10, 13);
  p.put(9, 16, 12, 16, 'δ');
  p.put(9, 17, 12, 17, 'π');
  p.put(12, 14, 13, 14, 'ε');
  p.put(9, 19, 11, 19, 'π');
  p.put(15, 19, 16, 19, 'J');
  p.put(6, 18, 6, 19, 'ε');
  // ---- Kühlraum
  p.box(1, 14, 4, 19, '8');
  p.leaf(5, 16, 5, 16, 'sperr');
  p.box(0, 13, 0, 27, '#');
  // ---- Technikraum: an der Südwand der Schaltschrank
  p.box(1, 21, 8, 26, '9');
  p.leaf(7, 20, 7, 20, 'weiss');
  p.put(1, 23, 2, 24, 'ρ');
  p.put(8, 24, 8, 25, 'ρ');
  p.mark(5, 27, T.F4_FUSE, 'n');
  p.mark(4, 27, T.F4_FUSE2, 'n');

  // ================================================================ der Tagungsflügel
  // ---- Foyer: Teppich und Lamellen wie im Saal, damit man ihn schon ahnt
  p.box(24, 18, 56, 20, '6');
  p.roof(24, 18, 56, 20, TW_HIGH);
  p.roof(29, 19, 45, 19, SEITE);
  p.leaf(23, 18, 23, 19, 'pforte');
  p.put(31, 20, 33, 20, 'υ');
  p.put(38, 18, 39, 18, 'τ');
  p.plant(30, 20);
  p.plant(34, 20);
  p.plant(56, 18);
  p.plant(41, 18);
  // ---- Ostgang
  p.box(35, 21, 38, 28, '5');
  p.leaf(36, 29, 37, 29, 'pforte');
  p.plant(35, 28);
  // ---- Sitzungszimmer 1: vom Gang aus sieht man durch die Scheiben
  p.box(40, 22, 46, 27, '5');
  p.roof(41, 23, 45, 26, TW_HIGH);
  p.pane(39, 23, 39, 24, 'tw4scheibe');
  p.pane(39, 26, 39, 26, 'tw4scheibe');
  p.leaf(43, 21, 43, 21, 'alu');
  p.leaf(44, 28, 44, 28, 'alu');
  p.put(42, 24, 44, 25, 'λ');
  p.mark(41, 28, T.F4_WHITEB, 'n');
  p.mark(42, 28, T.F4_WHITEB, 'n');
  p.plant(46, 22);
  // ---- Sitzungszimmer 2: die lange Tafel
  p.box(48, 22, 56, 27, '5');
  p.roof(49, 23, 55, 26, TW_HIGH);
  p.leaf(52, 21, 52, 21, 'alu');
  p.leaf(54, 28, 54, 28, 'alu');
  p.pane(54, 21, 55, 21, 'tw4scheibe');
  p.put(50, 24, 54, 25, 'λ');
  p.mark(50, 28, T.F4_WHITEB, 'n');
  p.mark(51, 28, T.F4_WHITEB, 'n');
  p.plant(48, 27);
  p.plant(56, 22);
  // ---- Aufenthaltsraum: Bar, Billard, Automaten, Aquarium, Fernsehecke
  p.box(41, 29, 56, 38, '4');
  p.roof(44, 31, 53, 36, TW_HIGH);
  p.leaf(40, 33, 40, 34, 'pforte');
  p.leaf(48, 39, 48, 39, 'alu');
  p.box(57, 29, 57, 38, '#');
  p.put(54, 31, 54, 35, 'ω');
  p.put(56, 31, 56, 35, 'ω');
  p.put(46, 33, 47, 33, 'η');
  p.put(50, 33, 51, 34, 'B');
  p.put(47, 29, 49, 29, 'ι');
  p.put(51, 38, 53, 38, 'θ');
  p.put(41, 36, 41, 37, 'κ');
  p.put(44, 36, 45, 36, 'κ');
  p.plant(41, 30);
  p.plant(56, 38);
  // ---- Seminarraum
  p.box(41, 40, 56, 46, '5');
  p.roof(43, 41, 54, 45, TW_HIGH);
  p.leaf(40, 43, 40, 43, 'pforte');
  for (const x of [44, 47, 50]) {
    p.put(x, 41, x, 42, 'λ');
    p.put(x, 44, x, 45, 'λ');
  }
  p.put(53, 43, 53, 43, 'λ');
  p.box(57, 41, 57, 45, '#');
  for (const z of [42, 43, 44]) p.mark(57, z, T.F4_WHITEB, 'w');
  p.plant(56, 40);
  p.plant(41, 46);

  // ================================================================ der Präsentationssaal
  p.box(24, 0, 56, 0, '#');
  p.box(57, 1, 57, 17, '#');
  p.box(24, 1, 48, 16, '6');
  p.roof(24, 1, 28, 16, SEITE);
  p.roof(46, 1, 48, 16, SEITE);
  p.box(24, 1, 27, 4, '#');
  p.box(24, 1, 26, 3, 's');
  p.door(27, 1, 27, 2, T.TW_STAIR_UP);
  p.leaf(27, 17, 28, 17, 'saal');
  p.leaf(46, 17, 47, 17, 'saal');
  // ---- die Bühne: ein halber Schritt hoch, zwei Treppen, Vorhänge
  p.box(30, 1, 44, 4, '7');
  p.raise(30, 1, 44, 4, 2);
  for (const x of [32, 40]) {
    p.box(x, 5, x + 2, 5, '7');
    p.raise(x, 5, x + 2, 5, 1);
  }
  p.roof(29, 1, 45, 6, TW_LOBBY);
  p.box(29, 1, 29, 2, '#');
  p.box(45, 1, 45, 2, '#');
  p.put(29, 4, 29, 4, 'ψ');
  p.put(45, 4, 45, 4, 'ψ');
  // Depot der vierten Welle, vor der Bühne
  p.put(36, 5, 37, 6, 'B');
  // ---- die Ränge: vorn der Laufweg, dahinter die Reihe; durch die Mitte die Treppe
  RANG.forEach(([x0, x1], i) => {
    const z = 7 + i * 2;
    p.raise(x0, z, x1, z + 1, i + 1);
    if (i === 4) return;
    p.put(x0 + (i === 0 ? 0 : 1), z + 1, 35, z + 1, 'μ');
    p.put(38, z + 1, x1 - (i === 0 ? 0 : 1), z + 1, 'μ');
  });
  // die Technik in der letzten Reihe
  p.put(36, 16, 37, 16, 'ν');
  p.put(33, 16, 33, 16, 'φ');
  p.put(40, 16, 41, 16, 'φ');
  // ---- Regie: hinter der Scheibe zum Saal
  p.box(50, 10, 56, 16, 'w');
  p.roof(50, 10, 56, 16, TW_LOW);
  p.leaf(53, 17, 53, 17, 'sperr');
  p.leaf(52, 9, 52, 9, 'weiss');
  p.pane(49, 12, 49, 14, 'tw4scheibe');
  p.put(50, 12, 50, 14, 'ν');
  p.put(55, 10, 56, 10, 'N');
  p.put(56, 11, 56, 13, 'E');
  p.put(56, 16, 56, 16, 'φ');
  // ---- Hinterbühne: Garderobe, Kisten – und der Aufzug nach oben
  p.box(50, 1, 52, 8, '9');
  p.box(53, 5, 56, 8, '9');
  p.roof(50, 1, 52, 8, TW_HIGH);
  p.roof(53, 5, 56, 8, TW_HIGH);
  p.box(53, 1, 56, 4, 'K');
  p.box(54, 2, 55, 3, 'l');
  p.door(53, 2, 53, 3, T.TW_LIFT_UP);
  p.leaf(49, 5, 49, 6, 'saal');
  p.put(50, 1, 51, 1, 'φ');
  p.put(56, 8, 56, 8, 'φ');
  p.put(50, 8, 50, 8, 'φ');

  // ================================================================ Licht
  // ---- Lobby: Tageslichtröhren unterm Glasdach, in den Rändern warme Kassetten
  for (const [x, z] of [
    [24, 34],
    [33, 34],
    [24, 39],
    [33, 39],
  ]) p.lamp(x, z, GLAS, 8);
  for (const [x, z] of [
    [19, 32],
    [19, 37],
    [19, 41],
    [38, 32],
    [38, 38],
    [38, 43],
    [26, 45],
    [31, 45],
    [23, 45],
  ]) p.lamp(x, z, TW_WARM, 5.6);
  // (im Vorraum hängen sie tief: gedämpft, damit das Glasdach dahinter leuchtet)
  for (const x of [25, 28, 32]) p.lamp(x, 30, GANG, 4.8);
  // ---- Westgang
  for (const [x, z, broken] of [
    [20, 13, 0],
    [19, 16, 0],
    [21, 18, 0],
    [20, 21, 0],
    [20, 24, 1],
    [20, 27, 0],
  ]) p.lamp(x, z, GANG, 5, broken > 0);
  // ---- Waschräume, Umkleide
  for (const [x, z, broken] of [
    [11, 33, 0],
    [14, 33, 0],
    [12, 29, 0],
    [3, 29, 0],
    [3, 33, 1],
    [6, 31, 0],
    [11, 39, 0],
    [14, 39, 0],
    [10, 44, 0],
    [3, 39, 0],
    [6, 41, 1],
    [3, 44, 0],
    [14, 45, 0],
    [12, 22, 0],
    [15, 23, 0],
    [11, 25, 1],
    [14, 26, 0],
  ]) p.lamp(x, z, STERIL, 6.2, broken > 0);
  // ---- Cafeteria, Küche, Kühlraum, Technik
  for (const [x, z] of [
    [6, 4],
    [10, 7],
    [13, 4],
    [2, 3],
    [2, 7],
    [16, 3],
    [16, 7],
    [20, 6],
    [19, 9],
  ]) p.lamp(x, z, [0.7, 0.68, 0.58], 5.6);
  for (const x of [4, 8, 13]) p.lamp(x, 12, TW_WARM, 4.6);
  for (const [x, z, broken] of [
    [8, 15, 0],
    [11, 18, 0],
    [15, 15, 0],
    [14, 18, 1],
  ]) p.lamp(x, z, KUECHE, 5, broken > 0);
  p.lamp(2, 15, [0.4, 0.56, 0.7], 4.4);
  p.lamp(3, 18, [0.4, 0.56, 0.7], 4.4, true);
  p.lamp(3, 22, TW_PALE, 4.6, true);
  p.lamp(6, 25, TW_PALE, 4.6);
  // ---- Tagungsflügel
  for (const x of [26, 31, 36, 41, 46, 51, 55]) p.lamp(x, 19, SAAL, 5.4, x === 46);
  for (const [x, z, broken] of [
    [36, 22, 0],
    [37, 25, 1],
    [36, 28, 0],
    [42, 23, 0],
    [44, 26, 0],
    [50, 23, 0],
    [54, 23, 0],
    [52, 26, 0],
    [44, 43, 0],
    [48, 43, 0],
    [52, 42, 0],
    [54, 45, 0],
    [42, 41, 1],
  ]) p.lamp(x, z, TAGUNG, 5, broken > 0);
  for (const [x, z] of [
    [43, 31],
    [43, 37],
    [49, 31],
    [49, 36],
    [53, 30],
    [55, 33],
    [54, 37],
  ]) p.lamp(x, z, LOUNGE, 5);
  // ---- Saal: Strahler über Bühne und Gängen, die Ränge liegen im Halbdunkel
  for (const x of [32, 37, 42]) p.lamp(x, 3, [0.78, 0.62, 0.42], 9);
  for (const [x, z] of [
    [26, 7],
    [26, 12],
    [27, 15],
    [47, 3],
    [47, 9],
    [47, 14],
    [33, 9],
    [41, 9],
    [31, 15],
    [43, 15],
    [37, 12],
  ]) p.lamp(x, z, SAAL, 8);
  p.lamp(52, 13, [0.42, 0.5, 0.6], 4.6);
  p.lamp(55, 15, [0.42, 0.5, 0.6], 4.6);
  p.lamp(51, 3, TW_PALE, 5);
  p.lamp(54, 6, TW_PALE, 5);
  for (const [x, z] of [
    [25, 24],
    [32, 23],
    [25, 2],
    [19, 45],
    [20, 2],
  ]) p.lamp(x, z, TW_PALE, 4.4, x === 32);
  p.lamp(28, 26, TW_WARM, 3.6);
  p.lamp(54, 3, TW_WARM, 3.6);
  return p;
}

const P4 = plan();

export const ETAGE4: ArenaDef = checkFloor(P4, {
  id: 'turm4',
  name: 'FORUM',
  where: 'IM FORUM',
  unlockWave: 0,
  cells: P4.cells(),
  map: P4.map,
  heights: P4.heights,
  lintelTex: T.F4_TRIM,
  capTex: T.W8_PART_TOP,
  rimTex: T.F4_POOL,
  bankTex: T.F4_POOL,
  stacked: true,
  readable: true,
  doorSlide: true,
  doorCol: (x, z) => P4.doorCol(x, z),
  doorLook: (x, z) => P4.doorLook(x, z),
  lightReach: 19,
  lightBudget: 40,
  // in der Kabine an der Südseite des Kerns, den Blick auf die Tür – dahinter liegt die Lobby
  start: { x: 29, z: 26.8, yaw: Math.PI / 2 },
  altar: { x: 34, z: 45 },
  tip: 'VIER WELLEN - WENN DAS LICHT AUSGEHT, MUSST DU ES WIEDER ANMACHEN',
  tipCol: [1, 0.82, 0.66],
  musicKey: 5,
  falls: [{ x: 29, z: 40, y: -0.2, dx: 0, dz: -1, w: 4 }],
  theme: { ...TOWER_THEME, ambient: [0.24, 0.23, 0.225], moonCol: [0.3, 0.29, 0.27], glow: [0.1, 0.22, 0.24], stream: -0.35 },
  tower: {
    no: 4,
    waves: [
      {
        grade: 6,
        plan: { cost: 16, rate: 0.65, room: 0.5, shape: 'steady' },
        cast: [
          { type: 'thug', weight: 4, max: 7 },
          { type: 'gunner', weight: 3, max: 4 },
          { type: 'merc', weight: 0.8, max: 1 },
          { type: 'trooper', weight: 0.9, max: 1 },
          { type: 'heavy', weight: 0.5, max: 1 },
        ],
      },
      {
        grade: 6,
        plan: { cost: 20, rate: 0.7, room: 0.56, shape: 'surges' },
        cast: [
          { type: 'thug', weight: 4, max: 8 },
          { type: 'gunner', weight: 3.2, max: 5 },
          { type: 'merc', weight: 1, max: 2 },
          { type: 'trooper', weight: 1.1, max: 2 },
          { type: 'heavy', weight: 0.8, max: 2 },
        ],
        tip: 'DIE CAFETERIA IST OFFEN - AM NORDENDE DES GANGS',
        depot: { x: 11, z: 6 },
      },
      {
        grade: 7,
        plan: { cost: 25, rate: 0.75, room: 0.62, shape: 'swell' },
        cast: [
          { type: 'thug', weight: 4, max: 8 },
          { type: 'gunner', weight: 3.5, max: 6 },
          { type: 'merc', weight: 1.2, max: 2 },
          { type: 'trooper', weight: 1.3, max: 2 },
          { type: 'heavy', weight: 1.2, max: 2 },
        ],
        tip: 'DAS LICHT IST WIEDER DA - DER TAGUNGSFLÜGEL STEHT OFFEN',
        depot: { x: 51, z: 34 },
      },
      {
        grade: 8,
        plan: { cost: 34, rate: 0.85, room: 0.7, shape: 'swell' },
        cast: [
          { type: 'thug', weight: 4, max: 9 },
          { type: 'gunner', weight: 3.6, max: 6 },
          { type: 'merc', weight: 1.5, max: 3 },
          { type: 'trooper', weight: 1.6, max: 3 },
          { type: 'heavy', weight: 1.7, max: 3 },
        ],
        tip: 'LETZTE WELLE - VORHANG AUF IM SAAL',
        depot: { x: 37, z: 6 },
      },
    ],
    posts: [
      { type: 'thug', x: 24.5, z: 33.5 },
      { type: 'thug', x: 33.8, z: 37.5 },
      { type: 'gunner', x: 38.6, z: 38.5 },
      { type: 'thug', x: 28, z: 44.5 },
      { type: 'trooper', x: 21, z: 20.5 },
      { type: 'thug', x: 12.5, z: 32.5 },
      { type: 'thug', x: 3, z: 30.5 },
      { type: 'gunner', x: 12.5, z: 40.5 },
      { type: 'thug', x: 6.8, z: 39 },
      { type: 'thug', x: 14, z: 22.6 },
    ],
    entries: [
      { x: 25.5, z: 24.5 },
      { x: 19.5, z: 45.5 },
      { x: 20.5, z: 2.5 },
      { x: 32.5, z: 23.5 },
      { x: 25.5, z: 2.5 },
    ],
    locks: [
      {
        name: 'CAFETERIA',
        doors: [
          { x: 20, z: 11.5 },
          { x: 17.5, z: 16.5 },
          { x: 13.5, z: 20.5 },
        ],
        wave: 1,
        posts: [
          { type: 'trooper', x: 16, z: 5.5 },
          { type: 'thug', x: 4.5, z: 5.5 },
          { type: 'thug', x: 11, z: 9.5 },
          { type: 'merc', x: 6.5, z: 12.5 },
          { type: 'thug', x: 14.5, z: 15.5 },
          { type: 'gunner', x: 7.5, z: 17.5 },
          { type: 'thug', x: 5, z: 23 },
          { type: 'heavy', x: 1.8, z: 10 },
        ],
      },
      { name: 'KÜHLRAUM', doors: [{ x: 5.5, z: 16.5 }], kills: 22, gift: { x: 2.5, z: 15.4 } },
      {
        name: 'TAGUNGSFLÜGEL',
        doors: [
          { x: 23.5, z: 19 },
          { x: 37, z: 29.5 },
          { x: 40.5, z: 34 },
          { x: 40.5, z: 43.5 },
        ],
        fuse: { after: 2, x: 5, z: 26, time: 9, raid: ['thug', 'thug', 'gunner', 'thug', 'trooper', 'merc'] },
        posts: [
          { type: 'gunner', x: 30, z: 19 },
          { type: 'thug', x: 36.5, z: 24.5 },
          { type: 'merc', x: 41, z: 22.6 },
          { type: 'thug', x: 45.6, z: 26.5 },
          { type: 'thug', x: 50.5, z: 19.5 },
          { type: 'gunner', x: 55.5, z: 26.5 },
          { type: 'thug', x: 49.5, z: 22.6 },
          { type: 'thug', x: 43, z: 33.5 },
          { type: 'heavy', x: 52.5, z: 36 },
          { type: 'trooper', x: 55.5, z: 33.5 },
          { type: 'thug', x: 46.5, z: 37.6 },
          { type: 'gunner', x: 54.8, z: 42 },
          { type: 'thug', x: 42.5, z: 45.4 },
        ],
      },
      {
        name: 'SAAL',
        doors: [
          { x: 28, z: 17.5 },
          { x: 47, z: 17.5 },
          { x: 53.5, z: 17.5 },
        ],
        card: 3,
        posts: [
          { type: 'gunner', x: 34.5, z: 3.5 },
          { type: 'trooper', x: 41.5, z: 2.5 },
          { type: 'heavy', x: 37, z: 9.5 },
          { type: 'thug', x: 26.5, z: 10.5 },
          { type: 'thug', x: 47.5, z: 11.5 },
          { type: 'thug', x: 32.5, z: 11.5 },
          { type: 'thug', x: 42.5, z: 9.5 },
          { type: 'gunner', x: 34.5, z: 15.5 },
          { type: 'merc', x: 42.5, z: 15.5 },
          { type: 'gunner', x: 52.5, z: 12.5 },
          { type: 'heavy', x: 51.5, z: 6 },
        ],
      },
    ],
    arrive: { x: 29, z: 27 },
    exit: { x: 55, z: 3, r: 1 },
    view: { x: 29, z: 33 },
  },
  lights: () => {
    const L: LightDef[] = P4.lights();
    for (const [x, z] of [
      [34, 45],
      [11, 6],
      [51, 34],
      [37, 6],
    ]) L.push({ x, y: 1.2, z, radius: 7, col: [1, 0.72, 0.3], sprite: 'depot', sx: x, sy: 0.5, sz: z, phase: x });
    // Warnlichter an den Treppenhäusern
    for (const [x, z] of [
      [22.4, 25.4],
      [22.5, 44.5],
      [17.4, 3.6],
      [35.6, 24.6],
      [28.4, 3.4],
    ]) shine(L, x, 1.3, z, 4, TW_ALERT, 0.75, 'blink');
    // der Leuchter, das Becken, der Schriftzug
    shine(L, 29, 2.6, 34.5, 7, [1, 0.8, 0.5], 0.8);
    shine(L, 27, 0.4, 37.5, 4.4, [0.3, 0.8, 0.85], 0.6);
    shine(L, 31, 0.4, 37.5, 4.4, [0.3, 0.8, 0.85], 0.6);
    shine(L, 38.8, 1.4, 38, 3.8, [1, 0.74, 0.36], 0.6);
    // Ausgabe, Automaten, Herd
    shine(L, 5.5, 1.1, 10.4, 4, [1, 0.62, 0.3], 0.55);
    shine(L, 11.5, 1.1, 10.4, 4, [1, 0.62, 0.3], 0.55);
    shine(L, 20.4, 0.8, 6, 3.6, [0.7, 0.85, 1], 0.7);
    shine(L, 20.4, 1.4, 7.8, 3.8, [1, 0.35, 0.3], 0.6);
    shine(L, 11, 1, 15.6, 3.4, [1, 0.55, 0.25], 0.5);
    // Aufenthaltsraum: Billardlampe, Aquarium, Automaten, Jukebox, Bar
    shine(L, 47, 1.2, 33.5, 4.2, [1, 0.92, 0.66], 0.9);
    shine(L, 48.5, 0.7, 30.6, 4, [0.3, 0.85, 1], 0.8);
    shine(L, 52.5, 0.8, 37.2, 3.6, [0.8, 0.45, 1], 0.7);
    shine(L, 51.5, 0.8, 30, 3.4, [1, 0.5, 0.7], 0.7);
    shine(L, 55.6, 1.1, 33, 3.6, [1, 0.6, 0.3], 0.4);
    shine(L, 43, 0.8, 37.4, 3.2, [0.5, 0.85, 0.7], 0.6);
    // die Leinwand
    shine(L, 34, 2.2, 3, 7, [0.55, 0.66, 1], 0.7);
    shine(L, 40, 2.2, 3, 7, [0.55, 0.66, 1], 0.7);
    shine(L, 51, 0.9, 13, 3.6, [0.4, 0.95, 0.75], 0.6);
    shine(L, 56, 1, 6.5, 3.4, [1, 0.8, 0.5], 0.7);
    return L;
  },
  props: () => {
    const R: PropDef[] = [...P4.props];
    const one = (sprite: string, x: number, y: number, z: number, w: number, o: Partial<PropDef> = {}): void => {
      R.push({ sprite, x, y, z, w, ...o });
    };
    const all = (sprite: string, y: number, w: number, at: number[][], o: Partial<PropDef> = {}): void => {
      for (const [x, z] of at) one(sprite, x, y, z, w, o);
    };
    const flat = (sprite: string, x: number, z: number, w: number, rot: number, y = 0.012): void => {
      R.push({ sprite, x, y, z, w, flat: true, rot });
    };
    const term = (x: number, y: number, z: number, amber = false): void => one(amber ? 'twbern' : 'twterm', x, y, z, 0.56, { frames: 2, rate: 1.1 + ((x * 7 + z * 3) % 5) * 0.12, phase: x + z, glow: 0.15 });
    const EW = { face: [0, 1] as [number, number] },
      NS = { face: [1, 0] as [number, number] };

    // ================================================================ Lobby
    one('tw4luester', 29, TW_LOBBY, 34.4, 2.4, { hang: true, glow: 0.5 });
    for (const [x, k] of [
      [23.1, 0],
      [34.9, 1],
    ]) for (const z of [35.6, 40.4]) one('tw4banner' + ((k + (z > 38 ? 1 : 0)) & 1), x, TW_LOBBY, z, 0.8, { hang: true, ...EW });
    for (const z of [35.6, 37.2, 38.8, 40.3]) {
      one('tw4ranke' + (Math.floor(z) & 1), 22.08, 2.75, z, 1.3, { hang: true, ...EW });
      one('tw4ranke' + ((Math.floor(z) + 1) & 1), 35.92, 2.75, z, 1.3, { hang: true, ...EW });
    }
    for (const x of [27, 29, 31]) one('tw4ranke' + (((x - 27) >> 1) & 1), x, 2.75, 43.92, 1.3, { hang: true, ...NS });
    flat('tw4seerose', 26.4, 38.5, 1.1, 0.4, -0.185);
    flat('tw4seerose', 31.4, 37, 1.1, 2.1, -0.185);
    flat('tw4seerose', 27.2, 35.8, 0.9, 1.2, -0.185);
    onWall(R, 'twlogo', 40, 1.12, 38.5, 3.1, 'w');
    onWall(R, 'twlogo', 29, 1.5, 41, 3.1, 's');
    term(37.4, 0.5, 37.4);
    term(37.4, 0.5, 39.6);
    one('twtelefon', 37.5, 0.5, 38.5, 0.36);
    one('tw4strauss', 37.5, 0.5, 36.5, 0.66);
    all('twstuhl', 0, 0.48, [
      [38.4, 37.4],
      [38.5, 39.7],
    ]);
    for (const z of [36.9, 38.1, 39.3]) one('tw4kordel', 35.4, 0, z, 1.1, EW);
    one('tw4fahne0', 39.5, 0, 35.5, 0.7);
    one('tw4fahne1', 39.5, 0, 36, 0.7);
    one('tw4fahne2', 39.5, 0, 41.4, 0.7);
    for (const z of [32.6, 33.3, 34]) onWall(R, 'tw4muenz', 18, 0.42, z, 0.5, 'e', { glow: 0.2 });
    onWall(R, 'tw4weg', 32.6, 0.42, 29, 1.3, 's');
    onWall(R, 'tw4weg', 23, 0.5, 21.9, 1.1, 'w');
    one('tw4staffelei', 25, 0, 31.6, 0.72);
    one('tw4modell', 29.5, 0.5, 43.5, 0.8, { glow: 0.2 });
    onWall(R, 'twuhr', 30.6, 1, 29, 0.32, 's');
    all('twficus', 0, 0.8, [
      [24.4, 29.5],
      [33.6, 29.5],
      [22.5, 42.6],
      [39.4, 44.6],
      [35.5, 43.6],
      [19, 30.6],
      [39.4, 31.4],
    ]);
    all('tw4muell', 0, 0.42, [
      [18.4, 40.4],
      [36, 46.4],
      [22.5, 28.4],
      [1.5, 11.4],
      [17.4, 10.4],
      [56.4, 29.5],
    ]);

    // ================================================================ Waschräume
    for (const [x, z] of [
      [1.3, 29.5],
      [1.3, 31.5],
      [1.3, 34.5],
      [4.7, 30.5],
      [4.7, 33.5],
      [5.3, 29.5],
      [5.3, 32.5],
      [1.3, 39.5],
      [1.3, 42.5],
      [1.3, 44.5],
      [4.7, 44.5],
      [5.3, 46.5],
    ]) one('tw4klo', x, 0, z, 0.5);
    for (const z of [37.6, 38.4, 39.2, 40, 43.6, 44.4, 45.2]) onWall(R, 'tw4urinal', 8, 0.2, z, 0.42, 'w');
    for (const [x, z, from] of [
      [17, 32.2, 'w'],
      [17, 33.2, 'w'],
      [17, 38.6, 'w'],
      [17, 39.6, 'w'],
      [9, 30, 'e'],
      [9, 40, 'e'],
    ] as [number, number, 'w' | 'e'][]) onWall(R, 'tw4foen', x, 0.52, z, 0.36, from);
    for (const [x, z, from] of [
      [17, 34.2, 'w'],
      [17, 37.6, 'w'],
      [9, 34.4, 'e'],
      [9, 38, 'e'],
    ] as [number, number, 'w' | 'e'][]) onWall(R, 'tw4papier', x, 0.42, z, 0.32, from);
    onWall(R, 'tw4damen', 18, 0.6, 31.5, 0.42, 'e');
    onWall(R, 'tw4herren', 18, 0.6, 42.4, 0.42, 'e');
    onWall(R, 'tw4damen', 9, 0.7, 33, 0.36, 'e');
    onWall(R, 'tw4herren', 9, 0.7, 43.4, 0.36, 'e');
    flat('tw4pfuetze', 13, 31.4, 1.2, 0.3);
    flat('tw4pfuetze', 6.4, 34.5, 0.9, 1.7);
    flat('tw4pfuetze', 10.5, 40.6, 1, 2.4);
    flat('tw4pfuetze', 12.4, 26.4, 1.2, 0.2);
    flat('tw4pfuetze', 15.2, 26.3, 1, 1.1);
    one('tw4nass', 13.6, 0, 30.7, 0.42);
    one('tw4nass', 10.6, 0, 41.6, 0.42);
    one('tw4eimer', 15.4, 0, 29, 0.6);
    all('tw4eimer', 0, 0.6, [
      [16.4, 44.5],
      [15.6, 45.3],
    ]);
    all('twkorb', 0, 0.34, [
      [9.5, 35.4],
      [16.5, 35.5],
      [9.5, 37.4],
      [16.5, 37.5],
    ]);
    one('tw4leiter', 13.4, 0, 44.6, 0.62);
    all('twfarn', 0.5, 0.5, [
      [12.5, 35.7],
      [13.5, 37.3],
    ]);
    // heiße Duschen: jemand hat sie laufen lassen
    for (const [x, z] of [
      [11.5, 26.6],
      [15.5, 26.6],
    ]) R.push({ sprite: '', x, y: 0.1, z, w: 0, emit: 'steam' });

    // ================================================================ Cafeteria und Küche
    const TISCHE: [number, number, number, number][] = [
      [3, 2, 4, 2],
      [8, 2, 9, 2],
      [13, 2, 14, 2],
      [2, 5, 2, 6],
      [6, 5, 6, 6],
      [14, 5, 14, 6],
      [3, 9, 4, 9],
      [8, 9, 9, 9],
      [13, 9, 14, 9],
      [18, 7, 18, 8],
    ];
    TISCHE.forEach(([x0, z0, x1, z1], i) => {
      // an den langen Seiten je zwei Stühle, ein wenig verrückt – hier und da liegt einer nicht mehr am Platz
      const S = 'tw4schale' + (i & 1);
      const j = (k: number): number => Math.sin(i * 5.1 + k * 2.7) * 0.1;
      if (x1 > x0) {
        for (const [k, x] of [x0 + 0.5, x1 + 0.5].entries()) {
          one(S, x + j(k), 0, z0 - 0.28 + j(k + 3), 0.46);
          one(S, x + j(k + 5), 0, z1 + 1.28 + j(k + 1), 0.46);
        }
      } else {
        for (const [k, z] of [z0 + 0.5, z1 + 0.5].entries()) {
          one(S, x0 - 0.28 + j(k + 3), 0, z + j(k), 0.46);
          one(S, x1 + 1.28 + j(k + 1), 0, z + j(k + 5), 0.46);
        }
      }
      if (i % 3 !== 1) one('tw4sosse', x0 + 0.3, 0.5, z0 + 0.3, 0.32);
      else one('tw4tablett', x0 + 0.55, 0.5, z0 + 0.6, 0.5);
    });
    for (let x = 4; x <= 12; x += 2) one('tw4schutz', x + 0.5, 0.5, 11.2, 2, NS);
    one('tw4kasse', 14.5, 0.5, 11.5, 0.52);
    one('tw4saft', 3.5, 0.5, 11.6, 0.6, { frames: 2, rate: 3, glow: 0.3 });
    one('tw4tablett', 13.4, 0.5, 11.6, 0.52);
    for (const x of [5.4, 11.6]) one('tw4karte', x, 1.22, 10.95, 3, { face: [-1, 0], glow: 0.25 });
    onWall(R, 'tw4neon', 22, 1.12, 7.9, 2.1, 'w', { glow: 0.5 });
    onWall(R, 'tw4schkantine', 21.7, 0.72, 12, 0.72, 's', { glow: 0.2 });
    onWall(R, 'twuhr', 17, 1.1, 11, 0.36, 'n');
    onWall(R, 'tw4plakat0', 22, 0.4, 10.3, 0.5, 'w');
    all('twpendel', TW_HIGH, 0.5, [
      [4, 2.5],
      [14, 2.5],
      [18.5, 8],
      [4, 9.5],
    ], { hang: true, glow: 0.35 });
    all('twfarn', 0.5, 0.6, [[21.4, 5.5]]);
    one('tw4haube', 11, TW_HIGH, 16.6, 3.2, { hang: true, ...NS, tint: [0.62, 0.62, 0.64] });
    all('tw4topf0', 0.5, 0.5, [
      [9.4, 16.4],
      [12.3, 16.5],
      [10.4, 19.5],
    ]);
    all('tw4topf1', 0.5, 0.46, [
      [10.6, 16.5],
      [9.6, 19.4],
    ]);
    for (const x of [9.5, 12.4]) R.push({ sprite: '', x, y: 0.85, z: 16.5, w: 0, emit: 'steam' });
    onWall(R, 'tw4messer', 10.5, 0.72, 20, 0.7, 'n');
    all('tw4kisten', 0, 0.8, [
      [16.4, 14.5],
      [7.6, 19.3],
      [1.5, 14.5],
      [3.5, 19.4],
      [1.4, 19.3],
    ]);
    all('tw4tablett', 0.5, 0.5, [
      [8, 13.5],
      [10.4, 13.5],
    ]);
    [
      [2.6, 16.6],
      [1.5, 17.4],
      [3.5, 17.6],
      [1.6, 16],
      [2.6, 18.6],
    ].forEach(([x, z], i) => one('tw4fleisch' + (i & 1), x, TW_LOW, z, 0.5, { hang: true }));
    for (const [x, z] of [
      [1.6, 15.5],
      [3.4, 16.4],
      [2.4, 18.4],
    ]) R.push({ sprite: '', x, y: 0, z, w: 0, emit: 'mist' });

    // ---- Technikraum
    onWall(R, 'tw4volt', 3.4, 0.62, 27, 0.4, 'n');
    onWall(R, 'tw4volt', 7.5, 0.62, 27, 0.4, 'n');
    onWall(R, 'tw4schtechnik', 6.4, 0.72, 20, 0.7, 'n', { glow: 0.2 });
    flat('tw4kabel', 2.4, 25.6, 0.8, 0.4);
    one('tw4leiter', 1.4, 0, 21.5, 0.62);

    // ================================================================ Tagungsflügel
    // ---- Foyer
    one('tw4strauss', 38.5, 0.5, 18.5, 0.66);
    one('tw4modell', 39.5, 0.5, 18.5, 0.72, { glow: 0.2 });
    onWall(R, 'tw4schsaal', 29.6, 0.72, 18, 0.62, 's', { glow: 0.2 });
    onWall(R, 'tw4schsaal', 48.6, 0.72, 18, 0.62, 's', { glow: 0.2 });
    onWall(R, 'tw4schbuehne', 54.7, 0.72, 18, 0.9, 's', { glow: 0.2 });
    onWall(R, 'tw4schtagung', 23, 0.72, 17.4, 0.72, 'w', { glow: 0.2 });
    for (const [x, k] of [
      [33.5, 0],
      [35.4, 1],
      [43.5, 0],
      [51.4, 1],
    ]) onWall(R, 'tw4plakat' + k, x, 0.36, 18, 0.62, 's');
    one('tw4staffelei', 26, 0, 20.4, 0.7);
    one('tw4kordel', 30.4, 0, 18.5, 1.1, EW);
    one('tw4kordel', 45.4, 0, 18.5, 1.1, EW);
    all('twfarn', 0.5, 0.6, [[33.5, 20.6]]);
    // ---- Ostgang
    one('twwasser', 35.4, 0, 21.5, 0.375);
    onWall(R, 'twuhr', 39, 0.86, 22.4, 0.32, 'w');
    onWall(R, 'tw4schlounge', 39, 0.6, 27.7, 0.62, 'w', { glow: 0.2 });
    onWall(R, 'tw4schlounge', 40, 0.72, 32.4, 0.66, 'w', { glow: 0.2 });
    onWall(R, 'tw4schtagung', 35.4, 0.72, 30, 0.72, 's', { glow: 0.2 });
    onWall(R, 'tw4schtagung', 40, 0.72, 42.4, 0.72, 'w', { glow: 0.2 });
    // ---- Sitzungszimmer
    all('twstuhl', 0, 0.48, [
      [41.5, 24.6],
      [42.6, 23.6],
      [43.8, 23.5],
      [42.5, 26.4],
      [43.7, 26.5],
      [45.4, 25.2],
      [49.5, 24.9],
      [50.6, 23.6],
      [51.8, 23.5],
      [53, 23.6],
      [54.2, 23.4],
      [50.5, 26.4],
      [51.7, 26.5],
      [53.1, 26.4],
      [54.3, 26.6],
      [55.4, 25],
      // Seminar: hinter jedem Tisch zwei
      ...[44, 47, 50].flatMap((x) => [41.5, 42.4, 44.5, 45.5].map((z, i) => [x - 0.35 + (i & 1) * 0.08, z])),
    ]);
    all('tw4konf', 0.5, 0.42, [
      [43.5, 25],
      [52.5, 25],
    ]);
    all('tw4karaffe', 0.5, 0.42, [
      [42.6, 25.3],
      [51, 25.2],
      [54, 24.8],
      [47.5, 42.3],
    ]);
    one('tw4folien', 44.5, 0.5, 24.6, 0.56, { glow: 0.02, tint: [0.62, 0.62, 0.62] });
    one('tw4folien', 53.5, 0.5, 43.5, 0.6, { glow: 0.02, tint: [0.62, 0.62, 0.62] });
    one('tw4flip', 40.6, 0, 27.4, 0.66);
    one('tw4flip', 48.6, 0, 22.5, 0.66);
    one('tw4flip', 56.2, 0, 41.5, 0.7);
    onWall(R, 'tw4welt', 48, 0.7, 25, 1.7, 'e');
    onWall(R, 'tw4plakat1', 47, 0.34, 24.6, 0.6, 'w');
    all('twkorb', 0, 0.36, [
      [45.6, 22.4],
      [55.4, 27.5],
      [42.4, 40.5],
    ]);
    // ---- Aufenthaltsraum
    one('tw4billard', 47, TW_HIGH, 33.5, 1.8, { hang: true, ...NS, glow: 0.5 });
    onWall(R, 'tw4queue', 45.6, 0.32, 39, 0.8, 'n');
    onWall(R, 'tw4dart', 50.1, 0.56, 39, 0.5, 'n');
    one('tw4tv', 43, 0, 38.4, 0.92, { frames: 2, rate: 1.7, glow: 0.4 });
    one('tw4juke', 51.5, 0, 29.4, 0.9, { frames: 2, rate: 1.4, glow: 0.4 });
    all('tw4steh', 0, 0.55, [
      [41.5, 35.4],
      [45.6, 37.5],
      [41.5, 31.6],
      [56.4, 30.4],
    ], { glow: 0.4 });
    all('tw4sack', 0, 0.76, [
      [42.6, 35.4],
      [45.4, 30.4],
      [43.4, 30.2],
    ]);
    for (const z of [31.5, 33, 34.5]) one('tw4flaschen', 56.5, 0.5, z, 0.9, { glow: 0.3 });
    onWall(R, 'tw4glas', 57, 1.02, 33.4, 0.62, 'w', { frames: 2, rate: 1.1, glow: 0.6 });
    all('tw4hocker', 0, 0.42, [
      [53.5, 31.5],
      [53.6, 32.6],
      [53.5, 33.7],
      [53.7, 34.8],
    ]);
    one('tw4karaffe', 54.5, 0.5, 32.4, 0.4);
    one('twbanker', 54.5, 0.5, 34.5, 0.42, { glow: 0.8 });
    onWall(R, 'tw4plakat0', 41, 0.36, 32.2, 0.56, 'e');
    onWall(R, 'tw4plakat1', 46, 0.36, 29, 0.56, 's');
    onWall(R, 'tw4plakat0', 56.2, 0.4, 39, 0.56, 'n');
    one('twfarn', 48.5, 1, 29.5, 0.7);

    // ================================================================ der Saal
    // ---- Leinwand, Projektor und sein Lichtkegel
    onWall(R, 'tw4dia', 37, 1.15, 1, 7.6, 's', { frames: 4, rate: 0.16, glow: 0.75 });
    one('tw4projektor', 37, 1.75, 16.4, 0.7, { glow: 0.3 });
    R.push({ sprite: '', x: 37, y: 2.02, z: 16.1, w: 1.5, role: 'beam', to: [37, 2.4, 1.2], tint: [0.7, 0.8, 1] });
    one('tw4pult', 33.4, 0.5, 3.4, 0.8);
    one('tw4mikro', 39.4, 0.5, 3.8, 0.36);
    one('tw4strauss', 43.6, 0.5, 1.6, 0.7);
    one('twfarn', 30.6, 0.5, 1.6, 0.9);
    all('twstuhl', 0.5, 0.48, [
      [40.6, 2.4],
      [41.6, 2.2],
      [42.6, 2.4],
    ]);
    for (const x of [31.5, 34.5, 39.5, 42.5]) one('tw4spot', x, TW_LOBBY, 5.4, 0.56, { hang: true, glow: 0.4 });
    flat('tw4kabel', 31.2, 3.6, 0.8, 0.9, 0.512);
    all('twficus', 0, 0.8, [
      [28.4, 5.6],
      [48.4, 1.6],
      [24.5, 5.6],
      [24.5, 16.4],
    ]);
    for (const [x, z] of [
      [34.4, 7.5],
      [41.4, 11.4],
      [32.4, 13.5],
      [43.5, 15.4],
    ]) flat('twpapier' + (Math.floor(x) & 1), x, z, 0.5, x, Math.floor((z - 5) / 2) * 0.25 + 0.012);
    onWall(R, 'twuhr', 37, 2.3, 17, 0.4, 'n');
    // ---- Regie und Hinterbühne
    term(50.5, 0.5, 12.5, true);
    term(50.5, 0.5, 14.4);
    all('twstuhl', 0, 0.48, [
      [51.5, 12.6],
      [51.6, 14.3],
    ]);
    onWall(R, 'tw4schmink', 57, 0.42, 6.6, 1.1, 'w', { glow: 0.35 });
    one('tw4kleider', 53.7, 0, 7.5, 1.15);
    one('tw4leiter', 50.5, 0, 3.6, 0.7);
    one('tw4hocker', 55.6, 0, 6.6, 0.42);
    flat('tw4kabel', 51.6, 7.4, 0.9, 1.4);
    onWall(R, 'tw4plakat1', 50, 0.4, 7.4, 0.6, 'e');

    // ================================================================ überall: Feuerlöscher, Papier
    for (const [x, z, from] of [
      [18, 25.5, 'e'],
      [40, 31.4, 'w'],
      [17, 34.9, 'w'],
      [35, 22.4, 'e'],
      [47, 23.6, 'w'],
      [49, 10.6, 'w'],
    ] as [number, number, 'w' | 'e'][]) onWall(R, 'twloescher', x, 0.5, z, 0.25, from);
    for (const [x, z, rot] of [
      [24.6, 31.4, 0.4],
      [35.6, 32.4, 1.8],
      [20.4, 22.6, 2.3],
      [21.4, 14.4, 0.9],
      [28.4, 19.6, 1.2],
      [44.4, 19.4, 0.3],
      [37.4, 23.5, 2],
      [45.4, 23.4, 1.1],
      [49.6, 27.4, 0.2],
      [52.4, 44.4, 1.6],
      [42.6, 43.4, 2.6],
    ]) flat('twpapier' + (Math.floor(x + z) & 1), x, z, 0.5, rot);
    return R;
  },
});
