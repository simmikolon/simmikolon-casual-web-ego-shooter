// Turmsturm, Etage 5: die Verwaltung der Firma Orbanex – ein amerikanisches Büro der späten Achtziger, das seither
// niemand mehr angefasst hat. Rund um den Kern liegen drei Flügel, die man nacheinander aufschließt:
//
//   Welle 1  Empfang mit dem Baum unter der Lichtdecke, Westflur, Großraumbüro (Irrgarten aus Stellwänden),
//            Personalbüro, Pausenraum und Poststelle
//   Welle 2  die Buchhaltung im Osten: Sekretariat, Rechenzentrum, Kopierraum, zwei Büros, Sitzungszimmer, Archiv
//            (öffnet, sobald Welle 1 überstanden ist)
//   Welle 3  der Lichthof im Norden, drei Einheiten hoch, mit Bäumen, Palmen und dem Büro der Direktion
//            (die Schlüsselkarte hat der Letzte aus Welle 2 bei sich) – dort fährt auch der Aufzug ab
//
// Dazu der Sicherheitsraum hinter dem Personalbüro: er geht nach genug Abschüssen auf.
//
// Die Decke wechselt mit jedem Raum: 1,25 im Flur, 1,5 im Büro, 2 im Großraum und am Empfang, 3 im Lichthof. Wo man
// aus dem niedrigen Flur in eine Halle tritt, soll es sich öffnen; an Türen mit Statuslicht hängt sie nie unter 1,5.
import { T } from '../../art/tiles/ids';
import type { ArenaDef, LightDef, PropDef } from '../arena-def';
import { FloorPlan, TW_ALERT, TW_ATRIUM, TW_DAY, TW_HIGH, TW_LOW, TW_PALE, TW_TUBE, TW_WARM, onWall, shine } from './kit';
import { TOWER_THEME, checkFloor } from './common';

const W = 52,
  D = 42;
/** Unterm Glasdach: Pflanzenleuchten, gedämpft – das Laub und die hellen Brüstungen werfen genug zurück */
const HOF: [number, number, number] = [TW_DAY[0] * 0.62, TW_DAY[1] * 0.62, TW_DAY[2] * 0.62];
/** Im Flur hängen die Röhren dicht an den Wänden: sie brennen schwächer als in den Büros */
const FLUR: [number, number, number] = [TW_TUBE[0] * 0.66, TW_TUBE[1] * 0.66, TW_TUBE[2] * 0.66];

function plan(): FloorPlan {
  const p = new FloorPlan(W, D, TW_ATRIUM);

  // ================================================================ der Kern
  p.box(19, 19, 32, 28, 'K');
  // Ankunft: die Kabine an der Südseite
  p.box(21, 26, 22, 27, 'l');
  p.door(21, 28, 22, 28, T.TW_LIFT_UP);
  // Aufzug nach oben: an der Nordseite, im Lichthof
  p.box(29, 20, 30, 21, 'l');
  p.door(29, 19, 30, 19, T.TW_LIFT_UP);
  p.box(20, 21, 22, 23, 's');
  p.door(19, 21, 19, 22, T.TW_STAIR_UP);
  p.box(29, 24, 31, 26, 's');
  p.door(32, 24, 32, 25, T.TW_STAIR_UP);
  p.mark(25, 28, T.TW_SIGN);

  // ================================================================ Süden: Aufzugvorraum und Empfang
  p.box(16, 29, 31, 31, 'e');
  p.box(16, 32, 35, 40, 'e');
  p.roof(16, 32, 35, 40, TW_HIGH);
  // die Lichtdecke über dem Baum
  p.roof(22, 34, 29, 38, TW_ATRIUM, T.W8_LUMI);
  p.bed(24, 35, 27, 37, [
    ['twbaum', 25.6, 36.2, 2],
    ['twfarn', 24.5, 35.5, 0.8],
    ['twfarn', 27.4, 35.6, 0.9],
    ['twfarn', 24.6, 37.5, 0.9],
    ['twfarn', 26.8, 37.4, 0.8],
  ]);
  for (const [x, z] of [
    [21, 33],
    [30, 33],
    [21, 39],
    [30, 39],
  ]) p.box(x, z, x, z, 'Q');
  // der Tresen vor dem Schriftzug
  p.put(18, 34, 18, 38, 'R');
  p.put(17, 34, 17, 34, 'R');
  for (let z = 34; z <= 38; z++) p.mark(15, z, T.W8_OAK);
  // Sitzgruppen am Fenster, Glasbausteine zum Ostflur
  p.put(23, 40, 24, 40, 'F');
  p.put(27, 40, 28, 40, 'F');
  p.plant(26, 40);
  p.plant(16, 40);
  p.plant(35, 32);
  p.plant(33, 40);
  p.box(33, 31, 35, 31, 'L');
  p.box(36, 36, 36, 36, 'L');
  // Depot der ersten Welle
  p.put(32, 35, 33, 36, 'B');
  // die Feuertreppe neben dem Empfang
  p.box(37, 38, 39, 40, 's');
  p.door(36, 38, 36, 39, T.TW_STAIR_UP);

  // ================================================================ Westen: Flur und Großraumbüro
  p.box(16, 19, 18, 28, 'i');
  p.roof(16, 19, 18, 23, TW_LOW);
  p.box(1, 14, 14, 30, 'b');
  p.leaf(15, 21, 15, 22, 'glas');
  p.leaf(15, 29, 15, 30, 'glas');
  // Gang vor den Türen niedriger, Unterzüge zwischen den Stützen
  p.roof(13, 14, 14, 30, TW_LOW);
  p.roof(1, 17, 12, 17, TW_LOW);
  p.roof(1, 26, 12, 26, TW_LOW);
  p.stamp(1, 14, [
    '..............',
    'Y..jY..j..Yj..',
    'YY.jY.....Yj..',
    'jj.Qjj.jjjjQ..',
    'YY.jY.yj.YYj..',
    'Y..jY..j..Yj..',
    '...j...j......',
    '..............',
    '..............',
    '...j...j......',
    'Y..jY..jY..j..',
    'YY...Y.jYY.j..',
    'jjjQjj.jjjjQ..',
    'YY.jY..j.yYj..',
    'Y..jY..j..Yj..',
    '..............',
    '..............',
  ]);
  p.mark(15, 25, T.W8_BOARD);
  p.mark(15, 17, T.W8_CHART);
  p.mark(9, 31, T.W8_BOARD);
  p.mark(12, 31, T.W8_CHART);
  // ---- Personalbüro
  p.box(1, 32, 7, 40, 'a');
  p.leaf(4, 31, 4, 31, 'holz');
  p.pane(6, 31, 7, 31);
  p.stamp(1, 32, [
    '.......',
    '.......',
    'jjj..yy',
    'YY.....',
    '.Y.....',
    '.......',
    'jjj..YY',
    'YY...Y.',
    '.Y..yyy',
  ]);
  p.plant(1, 32);
  // ---- Sicherheitsraum: Bildschirme, Schränke – und was dort im Schrank steht
  p.box(9, 33, 14, 40, 'w');
  p.roof(9, 33, 14, 40, TW_LOW);
  p.leaf(8, 36, 8, 36, 'sperr');
  for (const x of [10, 11, 12, 13]) p.mark(x, 32, T.W8_CCTV);
  p.put(10, 33, 13, 33, 'Y');
  p.put(14, 35, 14, 37, 'N');
  p.put(9, 39, 9, 40, 'y');
  p.put(13, 40, 14, 40, 'y');
  // ---- der Nordflur: Pausenraum, Poststelle
  p.box(1, 11, 14, 12, 'i');
  p.roof(12, 11, 14, 12, TW_LOW);
  p.roof(1, 11, 2, 12, TW_LOW);
  p.leaf(4, 13, 5, 13, 'glas');
  p.leaf(12, 13, 12, 13, 'holz');
  p.box(1, 1, 9, 9, 'f');
  p.leaf(6, 10, 6, 10, 'glas');
  p.pane(2, 10, 4, 10);
  p.put(1, 2, 1, 6, 'J');
  p.put(9, 1, 9, 2, 'v');
  p.put(9, 4, 9, 4, 'v');
  for (const [x, z] of [
    [4, 4],
    [4, 7],
    [7, 6],
  ]) p.put(x, z, x, z, 'R');
  p.plant(6, 1);
  p.box(11, 5, 14, 9, 'z');
  p.roof(11, 5, 14, 9, TW_LOW);
  p.leaf(12, 10, 12, 10, 'holz');
  p.put(11, 5, 14, 5, 'X');
  p.put(14, 7, 14, 9, 'R');
  p.mark(11, 10, T.W8_BOARD);

  // ================================================================ Osten: die Buchhaltung
  // Sekretariat; vom Empfang und vom Aufzugvorraum führt je eine Sicherheitstür herein
  p.box(37, 31, 42, 36, 'a');
  p.leaf(36, 33, 36, 34, 'sperr');
  p.leaf(32, 29, 32, 29, 'sperr');
  p.leaf(39, 30, 40, 30, 'holz');
  p.put(39, 34, 40, 35, 'B');
  p.put(37, 36, 38, 36, 'Y');
  p.put(38, 35, 38, 35, 'Y');
  p.put(41, 31, 42, 31, 'y');
  p.plant(37, 31);
  // der Ostflur: an der Kreuzung hängt die Decke höher
  p.box(33, 28, 43, 29, 'i');
  p.box(33, 19, 34, 27, 'i');
  p.box(42, 17, 43, 27, 'i');
  p.roof(33, 28, 34, 29, TW_LOW);
  p.roof(33, 23, 34, 26, TW_LOW);
  p.roof(33, 19, 34, 20, TW_LOW);
  p.roof(42, 28, 43, 29, TW_LOW);
  p.mark(37, 27, T.W8_CHART);
  p.mark(38, 30, T.W8_BOARD);
  // Rechenzentrum: vom Flur aus sieht man durch die Scheibe
  p.box(36, 21, 40, 26, 'w');
  p.leaf(35, 23, 35, 23, 'glas');
  p.leaf(41, 25, 41, 25, 'glas');
  p.pane(41, 22, 41, 23);
  p.stamp(36, 21, ['EEEEE', '.....', '..NE.', '..EN.', '.....', 'NNEE.']);
  // Kopierraum
  p.box(37, 17, 40, 19, 'z');
  p.box(36, 18, 36, 19, 'z');
  p.leaf(41, 18, 41, 18, 'holz');
  p.leaf(35, 19, 35, 19, 'holz');
  p.put(37, 17, 38, 17, 'x');
  p.put(39, 17, 40, 17, 'X');
  // zwei Büros, durch eine Tür verbunden
  p.box(45, 18, 50, 23, 'a');
  p.leaf(44, 20, 44, 20, 'holz');
  p.leaf(48, 24, 48, 24, 'holz');
  p.pane(44, 22, 44, 22);
  p.stamp(45, 18, ['y.....', '..YYY.', '....Y.', '......', 'y....F', 'y....F']);
  p.plant(50, 18);
  p.box(45, 25, 50, 29, 'a');
  p.leaf(44, 27, 44, 27, 'holz');
  p.pane(44, 29, 44, 29);
  p.stamp(45, 25, ['.....y', '.YY..y', '..Y...', '......', 'yy...F']);
  p.plant(45, 25);
  // Sitzungszimmer: Lichtdecke über dem Tisch
  p.box(44, 31, 50, 40, 'a');
  p.box(41, 38, 43, 40, 'a');
  p.roof(45, 33, 49, 38, TW_HIGH, T.W8_LUMI);
  p.leaf(43, 33, 43, 33, 'holz');
  p.leaf(48, 30, 48, 30, 'holz');
  p.pane(43, 35, 43, 36);
  p.put(46, 34, 48, 37, 'T');
  p.put(41, 40, 42, 40, 'F');
  p.put(46, 40, 48, 40, 'R');
  p.plant(50, 31);
  p.plant(50, 40);
  p.mark(45, 30, T.W8_CHART);
  p.mark(46, 30, T.W8_BOARD);
  // Archiv: enge Gänge zwischen Regalen
  p.box(37, 11, 50, 15, 'z');
  p.roof(37, 11, 38, 15, TW_LOW);
  p.leaf(42, 16, 43, 16, 'holz');
  p.stamp(37, 11, ['XXXX..XXXXX..X', '......X....X..', '..XXX.X.XX....', '....X....X.XX.', 'XX..X...XX....']);

  // ================================================================ Norden: der Lichthof
  p.box(16, 1, 35, 17, 'e');
  p.roof(19, 4, 32, 14, TW_ATRIUM, T.W8_SKYLIGHT);
  p.box(28, 18, 31, 18, 'e');
  for (const [x, z] of [
    [18, 3],
    [23, 3],
    [28, 3],
    [33, 3],
    [18, 9],
    [33, 9],
    [18, 15],
    [23, 15],
    [28, 15],
    [33, 15],
  ]) p.box(x, z, x, z, 'Q');
  p.bed(24, 7, 27, 10, [
    ['twbaum2', 26, 8.6, 2.06],
    ['twfarn', 24.5, 7.6, 0.9],
    ['twfarn', 27.4, 7.7, 0.9],
    ['twfarn', 24.6, 10.4, 0.95],
    ['twfarn', 27.3, 10.4, 0.85],
    ['twficus', 24.6, 9, 0.8],
  ]);
  for (const [x, z] of [
    [20, 5],
    [30, 5],
    [20, 12],
    [30, 12],
  ]) p.bed(x, z, x + 1, z + 1, [
    ['twpalme', x + 1, z + 1, 1.62],
    ['twfarn', x + 0.5, z + 1.5, 0.7],
    ['twfarn', x + 1.5, z + 0.5, 0.7],
  ]);
  p.put(25, 12, 26, 13, 'B');
  p.put(21, 9, 21, 10, 'F');
  p.put(30, 9, 30, 10, 'F');
  p.put(25, 5, 26, 5, 'F');
  for (const [x, z] of [
    [19, 17],
    [35, 17],
    [35, 1],
    [20, 1],
    [31, 1],
  ]) p.plant(x, z);
  p.mark(21, 18, T.W8_LOGO_R);
  p.mark(22, 18, T.W8_LOGO_L);
  for (const z of [6, 7]) p.box(15, z, 15, z, 'L');
  for (const z of [8, 9]) p.box(36, z, 36, z, 'L');
  // das Treppenhaus in der Ecke; vier Sicherheitstüren sperren den Lichthof ab
  p.box(12, 1, 14, 3, 's');
  p.door(15, 1, 15, 2, T.TW_STAIR_UP);
  p.leaf(16, 18, 17, 18, 'sperr');
  p.leaf(33, 18, 34, 18, 'sperr');
  p.leaf(15, 11, 15, 12, 'sperr');
  p.leaf(36, 13, 36, 13, 'sperr');
  // ---- Direktion: Vorzimmer und Eckbüro
  p.box(37, 1, 50, 9, 'A');
  p.box(42, 1, 42, 9, '#');
  p.box(42, 0, 42, 0, '#');
  p.leaf(36, 4, 36, 5, 'holz');
  p.leaf(42, 6, 42, 6, 'holz');
  p.stamp(37, 1, ['yy...', '.....', '..YY.', '...Y.', '.....', '.....', '.....', 'F....', 'FF.yy']);
  p.plant(41, 1);
  p.roof(44, 3, 49, 7, TW_HIGH);
  p.stamp(43, 1, ['R.......', 'R.......', '....Y...', '....Y...', '....Y...', '....YY..', '........', 'F.......', 'FF....yy']);
  p.plant(50, 1);
  p.plant(46, 9);

  // ================================================================ Licht
  // (Leuchtstoffröhren in den Büros – hier und da sterben sie –, Strahler in Hallen und Direktion)
  for (const [x, z] of [
    [18, 30],
    [23, 30],
    [28, 30],
    [19, 36],
    [32, 34],
    [33, 38],
    [20, 40],
  ]) p.lamp(x, z, TW_WARM, 6);
  p.lamp(25, 34, TW_DAY, 7.5);
  p.lamp(26, 38, TW_DAY, 7.5);
  for (const [x, z, broken] of [
    [17, 20, 0],
    [17, 23, 0],
    [17, 27, 1],
    [3, 11, 0],
    [8, 12, 1],
    [13, 11, 0],
    [34, 20, 0],
    [33, 25, 0],
    [34, 28, 0],
    [38, 29, 1],
    [42, 28, 0],
    [43, 23, 0],
    [42, 19, 0],
  ]) p.lamp(x, z, FLUR, 4.8, broken > 0);
  for (const [x, z, broken] of [
    [2, 15, 0],
    [6, 15, 0],
    [10, 15, 1],
    [13, 16, 0],
    [3, 20, 0],
    [7, 20, 0],
    [11, 21, 0],
    [14, 22, 0],
    [2, 23, 1],
    [6, 23, 0],
    [10, 24, 0],
    [3, 28, 0],
    [7, 28, 0],
    [12, 29, 0],
    [14, 26, 0],
    [3, 33, 0],
    [5, 37, 0],
    [2, 39, 1],
  ]) p.lamp(x, z, TW_TUBE, 5.4, broken > 0);
  for (const [x, z] of [
    [11, 35],
    [12, 38],
  ]) p.lamp(x, z, [0.42, 0.5, 0.6], 5);
  for (const [x, z] of [
    [3, 3],
    [7, 4],
    [5, 8],
    [12, 7],
  ]) p.lamp(x, z, TW_TUBE, 5.2);
  for (const [x, z, broken] of [
    [39, 32, 0],
    [40, 34, 0],
    [38, 18, 0],
    [47, 21, 0],
    [49, 20, 1],
    [47, 27, 0],
    [49, 28, 0],
    [42, 39, 0],
    [45, 32, 0],
    [38, 13, 0],
    [42, 13, 0],
    [46, 12, 1],
    [49, 14, 0],
  ]) p.lamp(x, z, TW_TUBE, 5, broken > 0);
  p.lamp(47, 33, TW_DAY, 6);
  p.lamp(47, 38, TW_DAY, 6);
  for (const [x, z] of [
    [36, 22],
    [39, 22],
    [37, 25],
  ]) p.lamp(x, z, [0.36, 0.42, 0.5], 4.4);
  // der Lichthof: Tageslichtröhren unterm Glasdach, warme Strahler in den Arkaden
  for (const [x, z] of [
    [22, 7],
    [29, 7],
    [22, 11],
    [29, 11],
  ]) p.lamp(x, z, HOF, 8);
  for (const [x, z] of [
    [17, 2],
    [25, 2],
    [34, 2],
    [17, 9],
    [34, 9],
    [17, 16],
    [25, 16],
    [34, 16],
    [29, 17],
  ]) p.lamp(x, z, TW_WARM, 5.6);
  for (const [x, z] of [
    [39, 2],
    [39, 7],
    [45, 4],
    [48, 6],
    [44, 8],
    [49, 2],
  ]) p.lamp(x, z, TW_WARM, 5.6);
  p.lamp(21, 21, TW_PALE, 4.6, true);
  p.lamp(30, 25, TW_PALE, 4.6);
  p.lamp(38, 39, TW_PALE, 4.6);
  p.lamp(13, 2, TW_PALE, 4.6);
  p.lamp(21, 26, TW_WARM, 3.6);
  p.lamp(29, 21, TW_WARM, 3.6);
  return p;
}

const P3 = plan();

export const ETAGE5: ArenaDef = checkFloor(P3, {
  id: 'turm5',
  name: 'VERWALTUNG',
  where: 'IN DER VERWALTUNG',
  unlockWave: 0,
  cells: P3.cells(),
  map: P3.map,
  lintelTex: T.W8_TRIM,
  capTex: T.W8_PART_TOP,
  stacked: true,
  readable: true,
  doorSlide: true,
  doorCol: (x, z) => P3.doorCol(x, z),
  doorLook: (x, z) => P3.doorLook(x, z),
  lightReach: 19,
  lightBudget: 40,
  // in der Kabine an der Südseite des Kerns, den Blick auf die Tür
  start: { x: 22, z: 26.8, yaw: Math.PI / 2 },
  altar: { x: 33, z: 36 },
  tip: 'ÜBERSTEHE DREI WELLEN - JEDE ÖFFNET EIN STÜCK MEHR VON DER ETAGE',
  tipCol: [1, 0.86, 0.6],
  musicKey: 3,
  theme: { ...TOWER_THEME, ambient: [0.25, 0.235, 0.215], moonCol: [0.31, 0.29, 0.25] },
  tower: {
    no: 5,
    waves: [
      {
        grade: 5,
        plan: { cost: 16, rate: 0.6, room: 0.5, shape: 'steady' },
        cast: [
          { type: 'thug', weight: 4, max: 7 },
          { type: 'gunner', weight: 3, max: 4 },
          { type: 'merc', weight: 0.7, max: 1 },
          { type: 'trooper', weight: 0.9, max: 1 },
          { type: 'heavy', weight: 0.4, max: 1 },
        ],
      },
      {
        grade: 6,
        plan: { cost: 22, rate: 0.7, room: 0.58, shape: 'surges' },
        cast: [
          { type: 'thug', weight: 4, max: 8 },
          { type: 'gunner', weight: 3.5, max: 5 },
          { type: 'merc', weight: 1, max: 2 },
          { type: 'trooper', weight: 1.1, max: 2 },
          { type: 'heavy', weight: 1, max: 2 },
        ],
        tip: 'DIE BUCHHALTUNG IST OFFEN - IM OSTEN',
        depot: { x: 40, z: 35 },
      },
      {
        grade: 7,
        plan: { cost: 34, rate: 0.8, room: 0.68, shape: 'swell' },
        cast: [
          { type: 'thug', weight: 4, max: 9 },
          { type: 'gunner', weight: 3.5, max: 6 },
          { type: 'merc', weight: 1.4, max: 2 },
          { type: 'trooper', weight: 1.4, max: 2 },
          { type: 'heavy', weight: 1.5, max: 3 },
        ],
        tip: 'LETZTE WELLE - SIE KOMMEN VON ALLEN SEITEN',
        depot: { x: 26, z: 13 },
      },
    ],
    posts: [
      { type: 'thug', x: 28.5, z: 33.5 },
      { type: 'gunner', x: 33.5, z: 38.5 },
      { type: 'thug', x: 17.5, z: 24.5 },
      { type: 'trooper', x: 13.5, z: 18.5 },
      { type: 'thug', x: 6.5, z: 21.5 },
      { type: 'thug', x: 3.5, z: 27.5 },
      { type: 'gunner', x: 9.5, z: 29.5 },
      { type: 'thug', x: 5.5, z: 36.5 },
      { type: 'thug', x: 5.5, z: 5.5 },
      { type: 'gunner', x: 10.5, z: 11.5 },
    ],
    entries: [
      { x: 21, z: 22 },
      { x: 38, z: 39 },
      { x: 30.5, z: 25 },
      { x: 13.5, z: 2 },
    ],
    locks: [
      {
        name: 'BUCHHALTUNG',
        doors: [
          { x: 36.5, z: 34 },
          { x: 32.5, z: 29.5 },
        ],
        wave: 1,
        posts: [
          { type: 'gunner', x: 40.5, z: 33 },
          { type: 'thug', x: 36.5, z: 28.8 },
          { type: 'thug', x: 43, z: 24.5 },
          { type: 'trooper', x: 42.8, z: 18.5 },
          { type: 'merc', x: 37.5, z: 25.5 },
          { type: 'thug', x: 48.5, z: 21.5 },
          { type: 'gunner', x: 48.5, z: 28 },
          { type: 'thug', x: 45, z: 36 },
          { type: 'thug', x: 49.5, z: 34.5 },
          { type: 'heavy', x: 48.5, z: 13.5 },
        ],
      },
      { name: 'SICHERHEITSRAUM', doors: [{ x: 8.5, z: 36.5 }], kills: 14, gift: { x: 11.5, z: 36.5 } },
      {
        name: 'LICHTHOF',
        doors: [
          { x: 17, z: 18.5 },
          { x: 34, z: 18.5 },
          { x: 15.5, z: 12 },
          { x: 36.5, z: 13.5 },
        ],
        card: 2,
        posts: [
          { type: 'trooper', x: 25.5, z: 14.5 },
          { type: 'thug', x: 22.5, z: 7.5 },
          { type: 'thug', x: 29, z: 7.5 },
          { type: 'heavy', x: 29.5, z: 16.5 },
          { type: 'gunner', x: 17.5, z: 6.5 },
          { type: 'merc', x: 34.5, z: 7 },
          { type: 'thug', x: 26, z: 2.5 },
          { type: 'gunner', x: 39.5, z: 6.5 },
          { type: 'heavy', x: 49, z: 5 },
        ],
      },
    ],
    arrive: { x: 22, z: 27 },
    exit: { x: 30, z: 21, r: 1 },
    view: { x: 26, z: 9 },
  },
  lights: () => {
    const L: LightDef[] = P3.lights();
    for (const [x, z] of [
      [33, 36],
      [40, 35],
      [26, 13],
    ]) L.push({ x, y: 1.2, z, radius: 7, col: [1, 0.72, 0.3], sprite: 'depot', sx: x, sy: 0.5, sz: z, phase: x });
    for (const [x, z] of [
      [18.3, 22],
      [33.6, 25],
      [35.4, 39],
      [16.6, 2],
    ]) shine(L, x, 1.3, z, 4, TW_ALERT, 0.75, 'blink');
    // der Schriftzug, die Automaten, die Überwachung, die Glasbausteine
    shine(L, 17, 1.4, 36.5, 3.6, [1, 0.74, 0.36], 0.55);
    shine(L, 8.3, 0.8, 2.5, 3.6, [0.7, 0.85, 1], 0.7);
    shine(L, 12, 0.9, 34.4, 4, [0.4, 0.95, 0.75], 0.7);
    shine(L, 34.5, 0.9, 32.6, 3.4, [0.5, 1, 0.95], 0.55);
    shine(L, 16.6, 0.9, 7, 3.6, [0.5, 1, 0.95], 0.6);
    shine(L, 35.4, 0.9, 9, 3.6, [0.5, 1, 0.95], 0.6);
    shine(L, 38.5, 0.8, 22.6, 3.6, [1, 0.6, 0.3], 0.5);
    return L;
  },
  props: () => {
    const R: PropDef[] = [...P3.props];
    const one = (sprite: string, x: number, y: number, z: number, w: number, o: Partial<PropDef> = {}): void => {
      R.push({ sprite, x, y, z, w, ...o });
    };
    const term = (x: number, z: number, amber = false): void => one(amber ? 'twbern' : 'twterm', x, 0.5, z, 0.56, { frames: 2, rate: 1.1 + ((x * 7 + z * 3) % 5) * 0.12, phase: x + z, glow: 0.15 });
    // ---- Terminals, Telefone und Lampen auf den Tischen
    for (const [x, z] of [
      [1.5, 15.5],
      [5.5, 15.5],
      [11.5, 16.4],
      [1.5, 18.5],
      [5.5, 19.4],
      [11.4, 18.5],
      [1.5, 24.6],
      [6.5, 25.5],
      [9.5, 24.6],
      [2.4, 27.5],
      [5.5, 27.6],
      [11.5, 28.4],
      [1.5, 35.5],
      [6.5, 38.5],
      [1.6, 39.5],
      [18.4, 35.5],
      [38.4, 35.5],
      [47.5, 19.5],
      [47.5, 26.5],
      [39.5, 3.5],
    ]) term(x, z);
    for (const [x, z] of [
      [11.5, 33.4],
      [12.6, 33.4],
      [49.5, 20.5],
      [18.4, 37.4],
    ]) term(x, z, true);
    for (const [x, z] of [
      [2.5, 16.5],
      [5.5, 18.5],
      [10.5, 18.5],
      [2.5, 25.5],
      [10.5, 25.5],
      [11.5, 27.5],
      [2.5, 36.5],
      [18.5, 34.5],
      [37.5, 36.5],
      [48.5, 19.5],
      [47.5, 27.5],
      [40.6, 4.5],
      [10.5, 33.5],
    ]) one('twtelefon', x, 0.5, z, 0.36);
    for (const [x, z] of [
      [47.5, 4.5],
      [46.5, 26.5],
      [2.5, 39.5],
      [40.5, 3.5],
    ]) one('twbanker', x, 0.5, z, 0.42, { glow: 0.8 });
    term(47.5, 6.5, true);
    // ---- Drehstühle
    for (const [x, z] of [
      [2.6, 15.6],
      [6.6, 15.8],
      [9.6, 16.6],
      [2.5, 19.4],
      [6.4, 19.6],
      [9.7, 19.4],
      [2.6, 24.5],
      [6.5, 24.4],
      [10.7, 24.5],
      [3.4, 28.3],
      [6.5, 27.7],
      [9.6, 28.4],
      [2.6, 35.4],
      [6.5, 37.4],
      [2.6, 40.4],
      [17.2, 35.6],
      [17.3, 37.3],
      [37.5, 35.4],
      [11.5, 34.4],
      [12.8, 34.5],
      [48.4, 20.6],
      [46.4, 27.5],
      [39.5, 4.6],
      [48.6, 4.6],
      // rund um den Sitzungstisch, die Stühle im Pausenraum
      [45.5, 34.6],
      [45.5, 36.4],
      [49.4, 35.6],
      [49.5, 37.3],
      [47.4, 33.4],
      [46.8, 38.4],
      [3.4, 4.7],
      [5.4, 4.3],
      [4.5, 8.4],
      [6.4, 6.7],
      [8.4, 6.3],
    ]) one('twstuhl', x, 0, z, 0.48);
    // ---- Pflanzen: Töpfe in den Ecken, Farne auf Tresen und Schränken
    for (const [x, z] of [
      [16.5, 28.5],
      [14.5, 14.5],
      [1.4, 21.5],
      [7.5, 32.5],
      [41.5, 32.6],
      [33.4, 27.6],
      [43.6, 17.4],
      [44.5, 40.4],
      [37.5, 8.4],
      [19.4, 31.5],
      [31.5, 29.6],
      [8.5, 8.5],
    ]) one('twficus', x, 0, z, 0.72);
    for (const [x, z, y] of [
      [18.5, 38.5, 0.5],
      [17.5, 34.5, 0.5],
      [7.5, 34.4, 1],
      [45.5, 22.5, 1],
      [47.5, 40.5, 0.5],
      [7.5, 18.4, 1],
      [43.5, 1.5, 0.5],
    ]) one('twfarn', x, y, z, 0.62);
    // ---- Kaffee, Wasser, Papierkörbe
    one('twkaffee', 1.6, 0.5, 3.5, 0.4, { glow: 0.2 });
    one('twkaffee', 46.5, 0.5, 40.5, 0.4, { glow: 0.2 });
    one('twkaffee', 43.5, 0.5, 2.5, 0.4, { glow: 0.2 });
    for (const [x, z] of [
      [18.6, 28.6],
      [33.4, 22.4],
      [14.6, 25.5],
      [9.5, 9.4],
      [42.5, 35.4],
    ]) one('twwasser', x, 0, z, 0.375);
    for (const [x, z] of [
      [3.4, 18.4],
      [12.6, 23.4],
      [3.5, 25.4],
      [7.5, 15.4],
      [36.5, 18.4],
      [46.4, 18.6],
      [45.4, 28.4],
      [41.5, 5.4],
      [32.5, 32.5],
    ]) one('twkorb', x, 0, z, 0.36);
    // ---- an den Wänden: Uhren, Plakate, Feuerlöscher
    onWall(R, 'twuhr', 24.5, 0.86, 29, 0.32, 's');
    onWall(R, 'twuhr', 15, 0.78, 27.5, 0.3, 'w');
    onWall(R, 'twuhr', 44, 0.78, 25.5, 0.3, 'w');
    onWall(R, 'twuhr', 10, 0.8, 7.5, 0.32, 'w');
    onWall(R, 'twlogo', 16, 1.12, 36.5, 3.1, 'e');
    onWall(R, 'twposter', 16, 0.42, 27.5, 0.5, 'e');
    onWall(R, 'twposter', 8.5, 0.42, 13, 0.5, 'n');
    onWall(R, 'twposter', 9.5, 0.42, 14, 0.5, 's');
    onWall(R, 'twposter', 42, 0.42, 21, 0.5, 'e');
    onWall(R, 'twposter', 40.5, 0.42, 28, 0.5, 's');
    onWall(R, 'twposter', 8, 0.42, 34.5, 0.5, 'w');
    onWall(R, 'twposter', 51, 0.42, 20.5, 0.5, 'w');
    for (const [x, z, from] of [
      [19, 19.6, 'w'],
      [32, 31.6, 's'],
      [44, 18.6, 'w'],
      [36, 16.4, 'w'],
      [16, 4.5, 'e'],
    ] as [number, number, 'w' | 's' | 'e'][]) if (from !== 's') onWall(R, 'twloescher', x, 0.55, z, 0.25, from);
    // ---- Pendelleuchten über Tresen und Pausentischen
    for (const [x, y, z] of [
      [18.5, 2, 35],
      [18.5, 2, 36.5],
      [18.5, 2, 38],
      [4.5, 1.5, 4.5],
      [4.5, 1.5, 7.5],
      [7.5, 1.5, 6.5],
    ]) one('twpendel', x, y, z, y > 1.6 ? 0.62 : 0.4, { hang: true, glow: 0.35 });
    // ---- Papier am Boden: hier ist jemand in Eile gegangen
    for (const [x, z, rot] of [
      [17.4, 26.4, 0.4],
      [8.6, 21.6, 1.1],
      [5.5, 22.4, 2.3],
      [13.5, 27.4, 0.9],
      [3.4, 34.5, 1.8],
      [38.4, 28.7, 0.3],
      [42.6, 21.5, 1.6],
      [39.5, 18.5, 2.2],
      [42.4, 12.5, 0.8],
      [47.4, 13.5, 1.9],
      [24.6, 30.6, 0.5],
      [46.6, 21.6, 2.7],
      [40.4, 7.4, 1.4],
      [12.6, 8.4, 0.2],
    ]) R.push({ sprite: 'twpapier' + (Math.floor(x + z) & 1), x, y: 0.012, z, w: 0.5, flat: true, rot });
    return R;
  },
});
