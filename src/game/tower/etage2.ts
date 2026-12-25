// Turmsturm, Etage 2: das Grandhotel „Zenit“. Man tritt aus dem Aufzug in die Hotelhalle und sieht schon das Ziel: geradeaus,
// quer durch den Palmenhof mit seiner Glaskuppel, leuchtet das Tor des Badehauses – und dahinter liegt, unter Wasser, der Weg
// nach oben. Das Haus hat drei Teile, und jeder öffnet den nächsten.
//
//   Zimmer 201 | 203     | 205 = 207 | Präsidenten- | Hammam      | Höhensonne          Nord
//   -- Flur --------------+--- Flur --+   suite      +-------------+-----------
//   Friseur | Wäsche      | 206       | Umkleiden    |  Schwimmhalle (3)
//           | Juwelier    |           |              |  Becken: Stufen, flach (2),
//   Hotel-  |   Palmenhof (3)         | Bade-        |  tief (1)
//   halle   |   Hof (2), Brunnen     >| vestibül   --+
//   --------+                         +- Treppe -----+- Gang (1) | = Fenster ins Wasser
//   Gepäck  +-------------------------+              +-----------+-- Schott --+
//   Küche   | Speisesaal (3)          | Maschinenraum (1)        | Schleuse   |
//   --------+-------------------------+--------------------------+------------+
//   Vorräte | Stufen                  | Hinter- | Flüsterbar (1) | Casino (1)
//   Weinkeller (1)                   =| zimmer  |                | Grube (0)
//                                     |         | Garderobe      | Showtreppe ^ Aufzug  Süd
//
// Ablauf: Welle 1 im Hotel → das Badehaus geht auf → Welle 2 → am Ventil neben dem Becken das Wasser ablassen → auf dem
// trockenen Grund steht das Schott offen: hinunter ins Casino → Welle 3 → die Showtreppe hinauf zum Aufzug. Den Juwelier
// knackt, wer genug Abschüsse hat.
//
// Fast alles Licht ist festes Licht (bake.ts). Was sich regt, steht in mechanics/grandhotel.ts, das Becken in
// mechanics/pool.ts, sein Wasser in gfx/shaders.ts (POOL).
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { ArenaDef, LightDef, PropDef } from '../arena-def';
import { checkFloor, TOWER_THEME } from './common';
import { GrandPlan, WATERLINE } from './grandhotel';
import { onFloor } from './halle';
import { onWall, shine } from './kit';

const W = 79,
  D = 80;
/** Farben: Perlglas, Glühlampe, Bernstein; Türkis, Rosé, Rubin, das Blau des Hammams */
const PEARL: RGB = [1, 0.9, 0.76],
  LAMP: RGB = [1, 0.8, 0.52],
  AMBER: RGB = [1, 0.6, 0.24],
  AQUA: RGB = [0.3, 0.95, 0.95],
  ROSE: RGB = [1, 0.55, 0.6],
  RUBY: RGB = [1, 0.2, 0.16],
  BLUE: RGB = [0.25, 0.42, 1];
/** Mitte des Palmenhofs; Achse des Casinos */
const CX = 30,
  CZ = 32,
  AX = 68;
/** Das Hotel und der Beckenrand liegen auf 3, in Vierteln */
const H = 12;

function plan(): GrandPlan {
  const p = new GrandPlan(W, D);
  /** Tür auf der Höhe q (Viertel) */
  const door = (x0: number, z0: number, x1: number, z1: number, kind: Parameters<GrandPlan['leaf']>[4], q = H, high = 1.5): void => {
    p.leaf(x0, z0, x1, z1, kind, q * 0.25 + high);
    p.raise(x0, z0, x1, z1, q);
  };
  /** Treppenhaus */
  const stairs = (x0: number, z0: number, x1: number, z1: number, q: number): void => {
    p.room(x0, z0, x1, z1, 's', q);
    p.roof(x0, z0, x1, z1, q * 0.25 + 2);
  };
  /** mehrere Möbel einer Art */
  const many = (ch: string, list: [number, number, number, number][]): void => list.forEach(([x0, z0, x1, z1]) => p.put(x0, z0, x1, z1, ch));

  // ================================================================ Ankunft, Hotelhalle
  p.room(2, 31, 3, 32, 'l', H);
  p.roof(2, 31, 3, 32, 4.5);
  door(4, 31, 4, 32, 'gold');
  p.room(5, 25, 15, 38, 'Ḧ', H);
  p.roof(7, 28, 13, 35, 7.75, T.E1_LAY);
  p.roof(8, 30, 12, 33, 7.75, T.E1_LAY3);
  for (const x of [7, 13]) for (const z of [28, 35]) p.roof(x, z, x, z, 7, T.E2_COFFER);
  p.room(16, 30, 17, 33, 'Ḧ', H);
  p.roof(16, 30, 17, 33, 5.75);
  for (const z of [29, 34]) p.box(15, z, 15, z, 'Ш');
  // Läufer vom Aufzug bis an den Hof
  const runner = (x0: number, x1: number): void => p.pave(x0, 30, x1, 33, (_x, z) => (z === 30 ? T.E2_RUN_N : z === 33 ? T.E2_RUN_S : T.E2_RUN));
  runner(5, 17);
  p.pave(5, 25, 15, 38, (x, z) => ((x === 8 || x === 12) && (z === 27 || z === 36) ? T.E2_ROSETTE : undefined));
  stairs(1, 25, 3, 27, H);
  door(4, 26, 4, 27, 'flur');
  // Rezeption im Süden, davor Koffer; im Norden sitzt man
  p.put(9, 35, 14, 35, 'ŕ');
  p.put(9, 36, 9, 36, 'ŕ');
  many('ḧ', [
    [11, 25, 14, 25],
    [15, 26, 15, 27],
    [5, 28, 5, 29],
  ]);
  p.put(12, 27, 13, 27, 'ŧ');
  many('ṗ', [
    [15, 25, 15, 25],
    [6, 25, 6, 25],
    [5, 34, 5, 34],
    [5, 38, 5, 38],
  ]);
  p.put(5, 35, 5, 36, 'я');

  // ================================================================ Palmenhof: ein Achteck, in der Mitte der Hof (2) unter der Kuppel
  p.octagon(CX, CZ, 12, 17, (x, z, e) => {
    p.room(x, z, x, z, 'Ṗ', H);
    if (e > 4.6) p.roof(x, z, x, z, 9, e < 5.6 ? T.E2_DOME_RIB : (x + z) % 2 ? T.E2_DOME : T.E2_DOME2);
    else if (e > 2.6) p.roof(x, z, x, z, 7.5, T.E2_COFFER);
    else if (e > 1.8 && (x + z) % 3 === 0) p.roof(x, z, x, z, 6.5, T.E2_COFFER_LAMP);
  });
  p.roof(CX - 2, CZ - 2, CX + 1, CZ + 1, 9, T.E2_DOME_SUN);
  p.octagon(CX, CZ, 7, 10, (x, z) => {
    p.raise(x, z, x, z, 8);
    p.pave(x, z, x, z, (x + z) % 2 ? T.E2_MOSAIC : T.E2_MOSAIC2);
  });
  p.flight(23, 30, 24, 33, 'w', 8, 'Ṗ', 2, 9);
  p.flight(35, 30, 36, 33, 'e', 8, 'Ṗ', 2, 9);
  p.flight(28, 25, 31, 26, 'n', 8, 'Ṗ', 2, 9);
  p.flight(28, 37, 31, 38, 's', 8, 'Ṗ', 2, 9);
  for (const [x0, x1] of [
    [18, 22],
    [37, 41],
  ]) runner(x0, x1);
  for (const x of [25, 34]) for (const z of [21, 42]) p.box(x, z, x, z, 'Ш');
  for (const x of [19, 40]) for (const z of [27, 36]) p.box(x, z, x, z, 'Ш');
  // Beete am Rand des Hofs, dazwischen bleibt Platz zum Hinunterspringen
  many('ṗ', [
    [24, 25, 25, 25],
    [23, 26, 23, 27],
    [34, 25, 35, 25],
    [36, 26, 36, 27],
    [23, 36, 23, 37],
    [24, 38, 25, 38],
    [36, 36, 36, 37],
    [34, 38, 35, 38],
  ]);
  many('ḃ', [
    [22, 28, 22, 29],
    [22, 34, 22, 35],
    [37, 28, 37, 29],
    [37, 34, 37, 35],
    [26, 24, 27, 24],
    [32, 24, 33, 24],
    [26, 39, 27, 39],
    [32, 39, 33, 39],
  ]);
  p.put(CX - 2, CZ - 2, CX + 1, CZ + 1, 'ƀ');
  many('ŧ', [
    [26, 28, 26, 28],
    [33, 28, 33, 28],
    [26, 35, 26, 35],
    [33, 35, 33, 35],
    [22, 23, 22, 23],
    [21, 39, 21, 39],
  ]);
  p.put(36, 22, 37, 23, 'ṕ');
  p.put(35, 40, 36, 41, 'B');
  many('ḧ', [
    [18, 28, 18, 28],
    [18, 35, 18, 35],
    [41, 28, 41, 28],
    [41, 35, 41, 35],
    [26, 43, 27, 43],
    [32, 43, 33, 43],
    [26, 20, 27, 20],
    [32, 20, 33, 20],
  ]);

  // ================================================================ Zimmerflure
  p.room(8, 13, 9, 23, 'Ḟ', H);
  door(8, 24, 9, 24, 'nuss');
  p.room(5, 11, 22, 12, 'Ḟ', H);
  p.room(21, 8, 22, 10, 'Ḟ', H);
  p.room(23, 8, 36, 9, 'Ḟ', H);
  p.room(29, 10, 30, 18, 'Ḟ', H);
  door(29, 19, 30, 19, 'messing');
  stairs(1, 11, 3, 13, H);
  door(4, 11, 4, 12, 'flur');
  // ---- Zimmer 201: Doppelbett, Bad
  p.room(1, 2, 8, 9, 'Ẑ', H);
  door(6, 10, 7, 10, 'zimmer');
  p.box(4, 2, 4, 5, 'X');
  p.box(1, 5, 4, 5, 'X');
  p.room(1, 2, 3, 4, 'Ḃ', H);
  p.room(4, 3, 4, 3, 'Ḃ', H);
  p.roof(4, 3, 4, 3, 4.5);
  p.put(1, 2, 1, 3, 'ẃ');
  p.put(3, 4, 3, 4, 'ŵ');
  p.put(1, 7, 1, 8, 'ń');
  p.put(2, 7, 3, 8, 'ł');
  p.put(1, 6, 1, 6, 'ņ');
  p.put(1, 9, 1, 9, 'ņ');
  p.put(8, 3, 8, 5, 'ŝ');
  p.put(5, 2, 6, 2, 'ḧ');
  // ---- Zimmer 203
  p.room(10, 2, 19, 9, 'Ẓ', H);
  door(12, 10, 13, 10, 'zimmer');
  p.box(16, 2, 16, 5, 'X');
  p.box(16, 5, 19, 5, 'X');
  p.room(17, 2, 19, 4, 'Ḃ', H);
  p.room(16, 3, 16, 3, 'Ḃ', H);
  p.roof(16, 3, 16, 3, 4.5);
  p.put(19, 2, 19, 3, 'ẃ');
  p.put(17, 4, 17, 4, 'ŵ');
  p.put(19, 7, 19, 8, 'ń');
  p.put(17, 7, 18, 8, 'ł');
  p.put(19, 6, 19, 6, 'ņ');
  p.put(10, 4, 10, 6, 'ŝ');
  p.put(12, 2, 13, 2, 'ḧ');
  p.put(10, 9, 10, 9, 'ņ');
  // ---- Zimmer 205 und 207: die Wand dazwischen haben sie eingeschlagen
  p.room(21, 1, 28, 6, 'Ẑ', H);
  door(24, 7, 25, 7, 'zimmer');
  p.room(30, 1, 36, 6, 'Ẓ', H);
  door(33, 7, 34, 7, 'zimmer');
  p.room(29, 3, 29, 4, 'Ẑ', H);
  p.roof(29, 3, 29, 4, 4.5);
  p.put(21, 3, 21, 4, 'ń');
  p.put(22, 3, 23, 4, 'ł');
  p.put(21, 2, 21, 2, 'ņ');
  p.put(21, 5, 21, 5, 'ņ');
  p.put(26, 1, 27, 1, 'ŝ');
  p.put(28, 6, 28, 6, 'ḧ');
  p.put(36, 2, 36, 3, 'ń');
  p.put(34, 2, 35, 3, 'ł');
  p.put(36, 1, 36, 1, 'ņ');
  p.put(30, 6, 31, 6, 'ŝ');
  p.put(31, 1, 32, 1, 'ņ');
  // ---- Zimmer 206
  p.room(32, 11, 41, 18, 'Ẓ', H);
  door(31, 15, 31, 16, 'zimmer');
  p.box(38, 11, 38, 14, 'X');
  p.box(38, 14, 41, 14, 'X');
  p.room(39, 11, 41, 13, 'Ḃ', H);
  p.room(38, 12, 38, 12, 'Ḃ', H);
  p.roof(38, 12, 38, 12, 4.5);
  p.put(41, 11, 41, 12, 'ẃ');
  p.put(39, 13, 39, 13, 'ŵ');
  p.put(33, 11, 34, 11, 'ń');
  p.put(33, 12, 34, 13, 'ł');
  p.put(32, 11, 32, 11, 'ņ');
  p.put(35, 11, 35, 11, 'ņ');
  p.put(41, 16, 41, 18, 'ŝ');
  p.put(36, 18, 37, 18, 'ḧ');

  // ================================================================ Präsidentensuite: das Bett auf einem Podest, im Osten ihr eigener Zugang zum Hammam
  door(37, 8, 37, 9, 'suite', H, 1.75);
  p.room(38, 1, 50, 9, 'Ṡ', H);
  p.roof(40, 3, 46, 7, 7.75, T.E1_LAY);
  p.roof(42, 4, 44, 6, 7.75, T.E1_LAY3);
  p.room(41, 1, 45, 3, 'Ṡ', H + 1);
  p.roof(41, 1, 45, 2, 7);
  p.roof(41, 3, 45, 3, 7.75, T.E1_LAY);
  p.put(42, 1, 44, 1, 'ń');
  p.put(42, 2, 44, 2, 'ł');
  p.put(41, 1, 41, 1, 'ņ');
  p.put(45, 1, 45, 1, 'ņ');
  p.box(47, 1, 47, 4, 'X');
  p.box(47, 4, 50, 4, 'X');
  p.room(48, 1, 50, 3, 'Ḃ', H);
  p.room(47, 2, 47, 2, 'Ḃ', H);
  p.roof(47, 2, 47, 2, 4.75);
  p.put(50, 1, 50, 2, 'ẃ');
  p.put(48, 1, 48, 1, 'ŵ');
  many('ḧ', [
    [40, 8, 42, 8],
    [46, 6, 46, 7],
  ]);
  p.put(43, 6, 44, 6, 'ŧ');
  p.put(38, 1, 38, 4, 'ŝ');
  p.put(38, 6, 38, 6, 'ṗ');
  p.put(50, 9, 50, 9, 'ṗ');
  p.put(47, 9, 48, 9, 'ṕ');
  p.put(47, 5, 48, 5, 'ņ');

  // ================================================================ Friseur, Juwelier, Wäschekammer
  p.room(1, 16, 6, 23, 'Ƒ', H);
  door(7, 19, 7, 20, 'nuss');
  p.put(1, 17, 1, 22, 'ƒ');
  p.put(4, 16, 5, 16, 'ḧ');
  p.put(6, 23, 6, 23, 'ṗ');
  p.put(3, 23, 4, 23, 'ƒ');
  p.room(11, 20, 16, 23, 'Ĵ', H);
  door(10, 21, 10, 22, 'juwelier');
  p.put(13, 21, 14, 22, 'ĵ');
  p.put(12, 20, 15, 20, 'ĵ');
  p.put(16, 21, 16, 22, 'ĵ');
  p.room(11, 14, 19, 18, 'Ẅ', H);
  door(14, 13, 15, 13, 'nuss');
  door(10, 16, 10, 17, 'nuss');
  p.put(11, 14, 12, 14, 'ľ');
  p.put(17, 14, 19, 14, 'ľ');
  p.put(14, 18, 18, 18, 'ẘ');
  p.put(14, 16, 16, 16, 'ľ');
  p.put(12, 18, 12, 18, 'ŧ');
  p.room(21, 14, 27, 18, 'Ẅ', H);
  door(20, 16, 20, 17, 'nuss');
  door(28, 16, 28, 17, 'nuss');
  p.put(21, 14, 25, 14, 'ǩ');
  p.put(23, 18, 26, 18, 'ľ');
  p.put(27, 14, 27, 14, 'ĸ');

  // ================================================================ Gepäckraum, Küche, Vorräte
  door(6, 39, 7, 39, 'nuss');
  p.room(2, 40, 15, 44, 'Ẅ', H);
  many('я', [
    [3, 40, 4, 40],
    [9, 40, 12, 40],
    [10, 42, 11, 42],
    [15, 42, 15, 44],
    [2, 43, 2, 44],
  ]);
  p.put(13, 40, 15, 40, 'ľ');
  door(5, 45, 6, 45, 'schwing');
  p.room(2, 46, 15, 57, 'Ǩ', H);
  many('ķ', [
    [7, 49, 10, 49],
    [7, 50, 10, 50],
  ]);
  many('ǩ', [
    [7, 53, 11, 53],
    [2, 46, 2, 51],
    [9, 46, 15, 46],
    [4, 57, 8, 57],
  ]);
  p.put(2, 53, 2, 55, 'ĸ');
  p.put(13, 57, 15, 57, 'ĸ');
  p.put(13, 51, 15, 51, 'ǩ');
  door(16, 48, 16, 49, 'schwing');
  door(16, 54, 16, 55, 'schwing');
  stairs(1, 60, 3, 62, H);
  p.box(4, 59, 4, 63, 'X');
  door(4, 60, 4, 61, 'flur');
  p.room(5, 59, 15, 63, 'Ẅ', H);
  door(10, 58, 11, 58, 'nuss');
  many('ľ', [
    [7, 59, 8, 59],
    [13, 59, 15, 59],
    [13, 62, 15, 62],
  ]);
  p.put(5, 63, 6, 63, 'ƈ');
  // von hier eine schmale Treppe in den Weinkeller
  p.flight(9, 64, 10, 67, 'n', 4, 'Ẉ', 1, 5.5);

  // ================================================================ Speisesaal
  door(29, 44, 30, 44, 'messing');
  p.room(17, 45, 39, 58, 'Ṙ', H);
  p.roof(20, 47, 36, 56, 8.75, T.E2_DINE_CEIL);
  p.roof(22, 49, 34, 54, 8.75, T.E1_LAY);
  p.roof(24, 50, 32, 53, 8.75, T.E1_LAY2);
  for (const x of [22, 34]) for (const z of [48, 55]) p.box(x, z, x, z, 'Ш');
  // Logen auf einem Podest im Osten
  p.raise(36, 45, 39, 58, H + 1);
  for (const z of [47, 51, 55]) {
    p.put(39, z - 1, 39, z + 1, 'ş');
    p.put(37, z, 38, z, 'ṙ');
  }
  many('ḃ', [
    [36, 45, 36, 46],
    [36, 49, 36, 49],
    [36, 53, 36, 53],
    [36, 57, 36, 58],
  ]);
  many('ṙ', [
    [25, 47, 26, 47],
    [32, 47, 33, 47],
    [19, 50, 20, 51],
    [24, 50, 25, 51],
    [30, 51, 31, 52],
    [25, 55, 26, 55],
    [31, 55, 32, 56],
    [19, 56, 20, 57],
  ]);
  p.put(17, 51, 17, 53, 'ȓ');
  p.put(18, 45, 21, 45, 'ȓ');
  many('ṗ', [
    [17, 45, 17, 45],
    [17, 58, 17, 58],
    [35, 45, 35, 45],
    [35, 58, 35, 58],
    [28, 48, 28, 48],
  ]);
  // ================================================================ Weinkeller (1)
  p.flight(26, 60, 29, 63, 'n', 4, 'Ẉ', 1, 5.5);
  door(26, 59, 29, 59, 'nuss');
  p.room(17, 64, 36, 76, 'Ẉ', 4);
  p.roof(17, 64, 36, 76, 3.5);
  p.room(5, 68, 15, 76, 'Ẉ', 4);
  p.room(16, 71, 16, 73, 'Ẉ', 4);
  p.roof(16, 71, 16, 73, 2.75);
  for (const x of [21, 27, 33]) for (const z of [68, 73]) p.box(x, z, x, z, 'X');
  many('ƈ', [
    [17, 64, 19, 64],
    [21, 64, 23, 64],
    [17, 66, 17, 69],
    [19, 76, 24, 76],
    [5, 70, 5, 75],
    [8, 76, 12, 76],
    [32, 76, 34, 76],
  ]);
  many('ẁ', [
    [23, 67, 23, 70],
    [25, 70, 25, 73],
    [29, 67, 29, 70],
    [31, 70, 31, 73],
    [34, 64, 36, 64],
    [36, 74, 36, 75],
    [8, 71, 12, 71],
    [8, 73, 11, 73],
  ]);
  p.put(19, 71, 20, 72, 'ŧ');

  // ================================================================ Badevestibül
  door(42, 31, 42, 32, 'badetor', H, 2);
  p.room(43, 27, 51, 36, 'Ṽ', H);
  p.roof(45, 29, 49, 34, 8.25, T.E2_GLASSB);
  p.room(52, 30, 52, 33, 'Ṽ', H);
  p.roof(52, 30, 52, 33, 6);
  p.pave(43, 30, 52, 33, (_x, z) => (z === 30 || z === 33 ? T.E2_GUTTER_X : undefined));
  p.put(47, 29, 47, 29, 'ŕ');
  p.put(45, 28, 47, 28, 'ŕ');
  many('ṗ', [
    [43, 27, 43, 28],
    [43, 35, 43, 36],
    [51, 27, 51, 28],
  ]);
  p.put(49, 36, 51, 36, 'ū');
  // ---- Umkleiden: ein Irrgarten aus Kabinen
  door(48, 26, 49, 26, 'bad');
  p.room(43, 12, 51, 25, 'Ų', H);
  door(52, 22, 52, 23, 'bad');
  many('ų', [
    [45, 14, 45, 17],
    [47, 14, 47, 16],
    [49, 12, 49, 15],
    [43, 19, 45, 19],
    [47, 18, 49, 18],
    [47, 20, 47, 23],
    [45, 21, 45, 23],
    [51, 17, 51, 19],
  ]);
  many('ū', [
    [43, 21, 43, 24],
    [49, 20, 49, 21],
    [46, 12, 47, 12],
  ]);
  p.put(51, 12, 51, 14, 'ŵ');

  // ================================================================ Schwimmhalle
  p.room(53, 14, 77, 43, 'Ḋ', H);
  p.box(53, 35, 58, 43, 'X');
  // Becken: Stufen über die ganze Breite, flach (2), eine Schräge, tief (1)
  p.room(59, 20, 70, 43, 'Ḇ', 8);
  p.flight(59, 20, 70, 21, 'n', 8, 'Ḇ', 2, 9);
  p.pave(59, 20, 70, 21, (x) => (x % 2 ? T.E2_POOL : T.E2_POOL2));
  for (const [z, q] of [
    [31, 7],
    [32, 6],
    [33, 5],
  ]) p.raise(59, z, 70, z, q);
  p.raise(59, 34, 70, 43, 4);
  // Bahnen am Grund, in der Mitte des tiefen Teils ein Stern um den Abfluss
  p.pave(59, 22, 70, 43, (x, z) => ((x === 61 || x === 68) && z > 23 && z < 42 ? T.E2_POOL_LANE : undefined));
  p.pave(64, 37, 65, 38, (x, z) => T.E2_DRAIN + (x - 64) + (z - 37) * 2);
  // Decke: über dem Becken Glasbausteine, dazwischen Rippen
  for (let z = 20; z <= 43; z++) for (let x = 59; x <= 70; x++) if (z % 4 === 3 || x === 59 || x === 70) p.roof(x, z, x, z, 9, T.E2_DECK_CEIL);
  // Rinne rings ums Wasser
  p.pave(58, 19, 71, 43, (x, z) => (z === 19 ? T.E2_GUTTER_X : x === 58 || x === 71 ? T.E2_GUTTER_Z : undefined));
  for (const z of [21, 27, 33]) p.box(57, z, 57, z, 'Ш');
  for (const z of [21, 27, 33, 39]) p.box(72, z, 72, z, 'Ш');
  many('ḋ', [
    [53, 24, 54, 24],
    [53, 26, 54, 26],
    [53, 28, 54, 28],
    [75, 18, 76, 18],
    [75, 20, 76, 20],
    [75, 24, 76, 24],
    [75, 26, 76, 26],
    [75, 30, 76, 30],
    [75, 34, 76, 34],
    [75, 36, 76, 36],
  ]);
  many('ṗ', [
    [53, 14, 53, 15],
    [77, 14, 77, 15],
    [53, 33, 53, 34],
    [77, 22, 77, 22],
    [77, 32, 77, 32],
    [77, 42, 77, 43],
    [64, 14, 65, 14],
  ]);
  p.put(60, 16, 61, 17, 'B');
  p.put(67, 14, 69, 14, 'ū');
  stairs(74, 45, 76, 47, H);
  door(74, 44, 75, 44, 'flur');
  // ---- Hammam: ein Achteck, in seiner Mitte der warme Stein unter der Kuppel
  door(51, 6, 51, 7, 'bad');
  p.octagon(58, 7, 6, 9.5, (x, z, e) => {
    p.room(x, z, x, z, 'Ḥ', H);
    if (e > 1.8) p.roof(x, z, x, z, 8.25);
  });
  p.put(57, 6, 58, 7, 'ḥ');
  many('ĥ', [
    [55, 2, 55, 2],
    [54, 3, 54, 3],
    [61, 2, 61, 2],
    [62, 3, 62, 3],
    [54, 10, 54, 10],
    [55, 11, 55, 11],
    [61, 11, 61, 11],
    [62, 10, 62, 10],
    [57, 1, 58, 1],
  ]);
  door(57, 13, 58, 13, 'bad');
  door(64, 7, 64, 8, 'bad');
  // ---- Höhensonne
  p.room(65, 3, 77, 11, 'Ḻ', H);
  door(71, 12, 72, 12, 'bad');
  p.room(71, 13, 72, 13, 'Ḋ', H);
  p.roof(71, 13, 72, 13, 4.5);
  for (const x of [67, 70, 73, 76]) {
    p.put(x, 4, x, 5, 'ḋ');
    p.roof(x, 4, x, 5, 6, T.E2_SUNLAMP);
  }
  many('ḋ', [
    [67, 9, 68, 9],
    [75, 9, 76, 9],
  ]);
  p.put(69, 11, 69, 11, 'ṗ');
  p.put(77, 11, 77, 11, 'ṗ');
  p.put(65, 11, 66, 11, 'ľ');

  // ================================================================ Hinab: der Gang neben dem Becken (1), der Maschinenraum
  door(45, 37, 46, 37, 'schleuse');
  p.flight(44, 38, 47, 41, 'n', 4, 'Ṉ', 1, 5.5);
  p.room(43, 42, 51, 45, 'Ṉ', 4);
  p.room(52, 43, 52, 44, 'Ṉ', 4);
  p.roof(52, 43, 52, 44, 2.75);
  p.room(53, 36, 57, 46, 'Ṉ', 4);
  p.roof(53, 36, 57, 46, 3.5);
  p.sash(58, 36, 58, 43, 1, 2.75);
  p.put(43, 42, 43, 42, 'ṇ');
  p.put(51, 42, 51, 42, 'ṇ');
  p.put(53, 36, 57, 36, 'ṇ');
  p.put(53, 46, 53, 46, 'ṡ');
  door(48, 46, 49, 46, 'schleuse', 4);
  door(55, 47, 56, 47, 'schleuse', 4);
  p.box(41, 47, 54, 47, 'X');
  p.room(48, 47, 49, 47, 'Ṉ', 4);
  p.roof(48, 47, 49, 47, 2.75);
  p.room(41, 48, 56, 58, 'Ṃ', 4);
  // Grube für das Schwungrad
  p.room(45, 52, 52, 55, 'Ṃ', 0);
  p.flight(45, 53, 46, 54, 'w', 0, 'Ṃ', 0, 6);
  p.put(48, 53, 51, 54, 'ṁ');
  many('ḃ', [
    [44, 51, 44, 51],
    [44, 56, 44, 56],
    [53, 51, 53, 56],
    [45, 51, 52, 51],
    [45, 56, 52, 56],
    [44, 52, 44, 52],
    [44, 55, 44, 55],
  ]);
  many('ṃ', [
    [54, 57, 56, 58],
    [56, 51, 56, 54],
    [41, 48, 42, 49],
    [46, 58, 48, 58],
  ]);
  many('ṁ', [
    [51, 48, 52, 48],
    [44, 48, 45, 48],
  ]);
  many('ṇ', [
    [41, 54, 41, 57],
    [50, 58, 53, 58],
    [56, 49, 56, 49],
  ]);
  stairs(41, 60, 43, 62, 4);
  door(42, 59, 43, 59, 'flur', 4);

  // ================================================================ Schott und Schleuse
  door(64, 44, 65, 44, 'schott', 4, 2);
  p.room(62, 45, 69, 48, 'Ṉ', 4);
  p.put(62, 45, 62, 45, 'ṇ');
  p.put(69, 45, 69, 45, 'ṇ');
  door(67, 49, 68, 49, 'vorhang', 4, 1.75);

  // ================================================================ Casino: ringsum (1), die Grube (0) mit den Spieltischen, im Süden die Showtreppe
  p.room(58, 50, 77, 70, 'Č', 4);
  p.room(62, 54, 73, 65, 'Ç', 0);
  p.roof(62, 54, 73, 65, 8.75, T.E2_CAS_CEIL);
  p.roof(64, 56, 71, 63, 8.75, T.E2_CAS_GOLD);
  p.roof(66, 58, 69, 61, 8.75, T.E2_CAS_LAMP);
  p.flight(66, 54, 69, 55, 'n', 0, 'Ç', 0, 8.75);
  p.flight(66, 64, 69, 65, 's', 0, 'Ç', 0, 8.75);
  p.flight(62, 58, 63, 61, 'w', 0, 'Ç', 0, 8.75);
  p.flight(72, 58, 73, 61, 'e', 0, 'Ç', 0, 8.75);
  p.pave(66, 50, 69, 70, (_x, z) => (z < 54 || z > 65 ? T.E2_CAS_LACQ : undefined));
  for (const x of [60, 75]) for (const z of [52, 57, 62, 67]) p.box(x, z, x, z, 'Ш');
  many('ḃ', [
    [61, 53, 65, 53],
    [70, 53, 74, 53],
    [61, 54, 61, 57],
    [61, 62, 61, 65],
    [74, 54, 74, 57],
    [74, 62, 74, 65],
    [61, 66, 65, 66],
    [70, 66, 74, 66],
  ]);
  many('č', [
    [63, 56, 64, 56],
    [71, 56, 72, 56],
    [63, 63, 64, 63],
  ]);
  many('ć', [
    [71, 63, 72, 63],
    [67, 59, 68, 60],
  ]);
  many('ċ', [
    [77, 53, 77, 56],
    [77, 59, 77, 62],
    [58, 53, 58, 56],
    [61, 50, 63, 50],
    [72, 50, 74, 50],
  ]);
  many('ǫ', [
    [58, 58, 58, 60],
    [77, 64, 77, 66],
  ]);
  many('ṗ', [
    [58, 50, 58, 50],
    [77, 50, 77, 50],
    [58, 67, 58, 67],
  ]);
  // Showtreppe: vier Stufen hinauf zum goldenen Aufzug, zu beiden Seiten die Bühne
  p.flight(64, 71, 71, 74, 's', 4, 'Č', 1, 8);
  p.room(62, 75, 73, 75, 'Č', H);
  p.pave(62, 75, 73, 75, T.E2_CAS_LACQ);
  p.box(66, 76, 69, 76, 'X');
  door(67, 76, 68, 76, 'gold');
  p.room(67, 77, 68, 78, 'l', H);
  p.roof(67, 77, 68, 78, 4.5);
  for (const [a, b] of [
    [58, 63],
    [72, 77],
  ]) {
    p.room(a, 71, b, 71, 'Č', 5);
    p.room(a, 72, b, 74, 'Č', 6);
    p.pave(a, 71, b, 74, T.E2_BAR_FLOOR);
  }
  // rechts die Kasse
  p.put(74, 72, 74, 73, 'ĝ');
  p.put(74, 74, 74, 74, 'ĝ');
  p.put(77, 72, 77, 74, 'ẁ');
  // ---- Flüsterbar
  p.room(57, 62, 57, 65, 'Ǫ', 4);
  p.roof(57, 62, 57, 65, 3.25);
  p.room(45, 60, 56, 68, 'Ǫ', 4);
  p.put(46, 60, 53, 60, 'ƥ');
  p.put(46, 62, 53, 62, 'ƣ');
  p.put(53, 61, 53, 61, 'ƣ');
  many('ǫ', [
    [45, 64, 45, 65],
    [47, 68, 49, 68],
    [55, 67, 56, 68],
  ]);
  many('ŧ', [
    [48, 66, 48, 66],
    [54, 65, 54, 65],
  ]);
  // ---- Hinterzimmer: hier endet der Weinkeller
  door(44, 66, 44, 67, 'nuss', 4);
  p.room(38, 64, 43, 73, 'Ṿ', 4);
  door(37, 70, 37, 71, 'nuss', 4);
  p.put(40, 67, 41, 68, 'ć');
  p.put(38, 64, 40, 64, 'ǫ');
  p.put(43, 69, 43, 72, 'ẁ');
  p.put(38, 73, 39, 73, 'ƈ');
  // ---- Künstlergarderobe, von ihr auf die Bühne
  door(52, 69, 53, 69, 'nuss', 4);
  p.room(45, 70, 56, 77, 'Ǵ', 4);
  p.raise(56, 71, 56, 74, 5);
  door(57, 72, 57, 73, 'vorhang', 6);
  p.put(47, 77, 54, 77, 'ḿ');
  p.put(45, 70, 45, 73, 'ǵ');
  p.put(48, 73, 50, 73, 'ǵ');
  p.put(54, 74, 54, 75, 'я');
  p.put(47, 70, 48, 70, 'ḧ');
  stairs(41, 75, 43, 77, 4);
  door(44, 75, 44, 76, 'flur', 4);

  walls(p);
  light(p);
  return p;
}

/** Einzelne Wandfelder: Leuchten, Fenster zur Nacht, das Schlüsselbrett */
function walls(p: GrandPlan): void {
  const lamp = (tex: number, from: 's' | 'n' | 'e' | 'w', at: [number, number][]): void => at.forEach(([x, z]) => p.field(x, z, from, 1, tex));
  const along = (z: number, ...xs: number[]): [number, number][] => xs.map((x) => [x, z]);
  const up = (x: number, ...zs: number[]): [number, number][] => zs.map((z) => [x, z]);
  lamp(T.E2_FOY_SCONCE, 's', along(24, 6, 11, 13));
  lamp(T.E2_FOY_SCONCE, 'e', up(4, 29, 34, 37));
  lamp(T.E2_FOY_SCONCE, 'w', up(16, 26, 28, 36));
  lamp(T.E2_FOY_SCONCE, 'n', along(39, 9, 15));
  for (let x = 10; x <= 14; x++) for (const k of [0, 1]) p.field(x, 39, 'n', k, T.E2_KEYS);
  // Flure
  lamp(T.E2_HALL_SCONCE, 's', [...along(10, 9, 15, 19), ...along(7, 22, 27, 30, 36)]);
  lamp(T.E2_HALL_SCONCE, 'n', [...along(13, 6, 12, 18), ...along(10, 24, 27, 33, 36)]);
  lamp(T.E2_HALL_SCONCE, 'e', [...up(7, 14, 17, 22), ...up(28, 12, 14, 18)]);
  lamp(T.E2_HALL_SCONCE, 'w', [...up(10, 14, 19), ...up(31, 12, 14, 18)]);
  // Fenster der Zimmer und der Suite
  for (const [x, z] of [...along(1, 6, 7, 11, 13, 14), ...along(0, 23, 24, 33, 40, 46)]) {
    p.field(x, z, 's', 0, T.E2_NIGHT);
    p.field(x, z, 's', 1, T.E2_NIGHT_UP);
  }
  // Casino
  lamp(T.E2_CAS_SCONCE, 's', along(49, 60, 64, 71, 75));
  lamp(T.E2_CAS_SCONCE, 'e', up(57, 52, 57, 60, 67));
  lamp(T.E2_CAS_SCONCE, 'w', up(78, 52, 57, 63, 68));
}

/** Alles, was immer gleich brennt */
function light(p: GrandPlan): void {
  const G = (x: number, y: number, z: number, r: number, c: RGB, k = 1): void => p.glow(x, y, z, r, c, k);
  const COOL: RGB = [0.86, 0.98, 1],
    POOL: RGB = [0.7, 1, 0.95];
  /** Deckenleuchten an diesen Orten */
  const lamps = (c: RGB, r: number, k: number, at: [number, number][]): void => {
    for (const [x, z] of at) if (!'XШ'.includes(p.floor(x, z))) p.down(x, z, c, r, k);
  };

  // ---- Ankunft und Hotelhalle
  G(3, 4.1, 32, 3, LAMP, 0.6);
  G(10.5, 6.8, 32, 10, PEARL, 0.42);
  G(10.5, 5.2, 32, 6, LAMP, 0.26);
  lamps(PEARL, 5, 0.36, [
    [6, 26],
    [10, 26],
    [14, 27],
    [6, 37],
    [14, 37],
    [16, 31],
  ]);
  G(12, 4.6, 37.2, 4, LAMP, 0.42);
  for (const [x, z] of [
    [6.5, 25.6],
    [13.5, 25.6],
    [5.6, 34.5],
    [15.4, 28.5],
  ]) G(x, 4.9, z, 3.4, LAMP, 0.24);

  // ---- Palmenhof: die Kuppel strahlt bis auf den Grund des Hofs, unter der Galerie hängt warmes Licht
  G(CX, 8, CZ, 15, PEARL, 0.26);
  for (const [dx, dz] of [
    [-5, -5],
    [5, -5],
    [-5, 5],
    [5, 5],
  ]) G(CX + dx, 7.2, CZ + dz, 10, POOL, 0.13);
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * 0.7854;
    G(CX + Math.cos(a) * 10, 5.9, CZ + Math.sin(a) * 10, 6, PEARL, 0.3);
  }
  G(CX, 3, CZ, 4.6, AQUA, 0.2);
  for (const [x, z] of [
    [26.5, 28.5],
    [33.5, 28.5],
    [26.5, 35.5],
    [33.5, 35.5],
    [22.5, 23.5],
    [21.5, 39.5],
    [37, 23],
  ]) G(x, p.at(Math.floor(x), Math.floor(z)) === 'ṕ' ? 4.6 : 3.4, z, 2.8, LAMP, 0.3);

  // ---- Flure: von Wandleuchte zu Wandleuchte
  lamps(LAMP, 5, 0.42, [
    [8, 15],
    [8, 20],
    [6, 11],
    [11, 11],
    [16, 11],
    [21, 11],
    [22, 8],
    [27, 8],
    [32, 8],
    [36, 8],
    [29, 12],
    [29, 17],
  ]);
  // ---- Zimmer: Decke und Nachttisch
  lamps(PEARL, 6, 0.68, [
    [6, 6],
    [13, 5],
    [14, 8],
    [25, 3],
    [32, 4],
    [36, 14],
    [35, 17],
  ]);
  lamps(COOL, 3.6, 0.5, [
    [2, 3],
    [18, 3],
    [40, 12],
    [49, 2],
  ]);
  for (const [x, z] of [
    [1.5, 6.5],
    [1.5, 9.4],
    [19.5, 6.4],
    [21.5, 2.4],
    [21.5, 5.5],
    [36.5, 1.5],
    [32.5, 11.5],
    [35.5, 11.5],
    [41.5, 1.6],
    [45.5, 1.6],
  ]) G(x, 4.1, z, 2.8, ROSE, 0.42);
  // Suite
  G(43.5, 6.4, 5.6, 8, PEARL, 0.55);
  lamps(LAMP, 4.6, 0.4, [
    [39, 7],
    [48, 7],
  ]);
  // ---- Läden, Wäsche, Anrichte
  lamps(PEARL, 5, 0.34, [
    [3, 17],
    [4, 21],
  ]);
  for (const z of [17.5, 19.5, 21.5]) G(1.5, 4.2, z, 2.8, LAMP, 0.16);
  lamps([0.92, 0.97, 1], 6, 0.42, [[14, 22]]);
  G(14, 4.3, 22, 2.8, LAMP, 0.2);
  lamps(COOL, 5.4, 0.36, [
    [13, 16],
    [17, 16],
    [22, 16],
    [26, 16],
  ]);

  // ---- Gepäck, Küche, Vorräte
  lamps(PEARL, 5.4, 0.72, [
    [5, 42],
    [12, 42],
    [7, 61],
    [12, 61],
  ]);
  lamps(COOL, 6, 0.4, [
    [5, 48],
    [12, 48],
    [5, 52],
    [12, 54],
    [8, 56],
  ]);
  G(8.9, 4, 50, 4.4, AMBER, 0.55);
  G(10, 3.6, 66, 4, AMBER, 0.4);

  // ---- Speisesaal: drei Kronleuchter, Kerzen auf jedem Tisch
  for (const x of [23, 28.5, 34]) G(x, 6.9, 51.5, 11, PEARL, 0.24);
  for (const [x, z] of [
    [26, 47.5],
    [33, 47.5],
    [20, 51],
    [25, 51],
    [31, 52],
    [26, 55.5],
    [32, 56],
    [20, 57],
    [38, 47.5],
    [38, 51.5],
    [38, 55.5],
  ]) G(x, 4.1, z, 2.8, LAMP, 0.34);
  lamps(LAMP, 5, 0.4, [
    [18, 48],
    [18, 55],
    [30, 46],
    [28, 57],
    [37, 49],
    [37, 53],
  ]);
  G(28, 3.4, 61, 4.4, AMBER, 0.5);
  // ---- Weinkeller: Körbe mit Glühlampen
  for (const [x, z] of CELLAR) G(x, 2.7, z, 5.6, AMBER, 0.95);

  // ---- Badevestibül und Umkleiden
  G(47.5, 6.4, 31.5, 9, POOL, 0.36);
  lamps(PEARL, 5, 0.36, [
    [44, 28],
    [50, 28],
    [44, 35],
    [50, 35],
    [52, 31],
  ]);
  G(46.5, 4.2, 29.4, 3.4, LAMP, 0.2);
  lamps(COOL, 6, 0.5, [
    [44, 14],
    [48, 14],
    [44, 18],
    [50, 18],
    [46, 21],
    [50, 24],
  ]);

  // ---- Schwimmhalle: Glasbausteine über dem Becken, Bullaugen unter Wasser
  for (const z of [22, 27, 32, 37, 42]) for (const x of [62, 68]) G(x, 8, z, 12, POOL, 0.16);
  for (const z of [16, 22, 28, 34, 40]) p.down(75, z, PEARL, 6.4, 0.32);
  for (const z of [16, 22, 28]) p.down(55, z, PEARL, 6.4, 0.32);
  for (const x of [60, 65, 70]) p.down(x, 16, PEARL, 6.4, 0.32);
  for (const z of [25, 30, 35, 40]) for (const x of [59.6, 70.4]) G(x, 2.2, z + 0.5, 6, AQUA, 0.4);
  G(65, 1.8, 42.6, 5, AQUA, 0.45);
  // ---- Hammam und Höhensonne
  G(58, 7.2, 7, 8, AQUA, 0.36);
  for (const [k, [x, z]] of HAMMAM.entries()) G(x, 4.9, z, 4.4, [AQUA, LAMP, ROSE][k % 3], 0.36);
  G(58, 3.8, 7, 5, BLUE, 0.3);
  for (const x of [67.5, 70.5, 73.5, 76.5]) G(x, 5.6, 5, 4.6, AMBER, 0.62);
  lamps(LAMP, 5, 0.42, [
    [67, 8],
    [72, 9],
    [76, 8],
    [71, 13],
  ]);

  // ---- Gang neben dem Becken: das Licht fällt durchs Wasser herein
  for (const z of [37, 39.5, 42]) G(57, 1.9, z, 5.4, AQUA, 0.2);
  lamps(PEARL, 4.4, 0.4, [
    [54, 45],
    [47, 44],
    [45, 40],
    [45, 38],
  ]);
  G(53.6, 2.8, 39.5, 3, RUBY, 0.3);
  // ---- Maschinenraum
  for (const [x, z] of ENGINE) G(x, 4.9, z, 6.4, LAMP, 0.6);
  for (const [x, z] of [
    [55, 56.6],
    [55.6, 52.5],
    [42.6, 49.6],
    [47, 57.4],
  ]) G(x, 1.8, z, 3.8, AMBER, 0.62);
  G(49, 1, 54.6, 4, AQUA, 0.2);

  // ---- Schleuse
  for (const x of [63.5, 68.5]) p.down(Math.floor(x), 46, POOL, 4.4, 0.5);
  G(67.9, 2.6, 48.4, 2.6, RUBY, 0.6);

  // ---- Casino: Gold von oben, grüne Schirme über den Tischen, bunte Lichter an den Wänden
  G(AX, 7, 60, 15, LAMP, 0.5);
  for (const [x, z] of TABLES) G(x, 1.9, z, 4.2, PEARL, 0.55);
  for (const z of [53, 58, 63, 68]) for (const x of [59, 76]) G(x, 3.6, z, 5.4, LAMP, 0.42);
  for (const x of [61, 65, 71, 75]) G(x, 3.4, 51, 5, LAMP, 0.4);
  for (const z of [55, 61]) G(76.4, 2, z, 3.4, RUBY, 0.5);
  G(59.4, 2, 55, 3.4, AQUA, 0.45);
  for (const x of [62.5, 73.5]) G(x, 2, 51.4, 3, ROSE, 0.45);
  // Showtreppe und Bühne
  G(AX, 6, 73, 8, LAMP, 0.42);
  G(AX, 4.6, 75.4, 3.4, LAMP, 0.5);
  G(60.5, 4.6, 72.4, 5, ROSE, 0.6);
  G(75, 4.2, 72.4, 4.6, LAMP, 0.45);
  G(68, 4.1, 78, 3, LAMP, 0.6);
  // ---- Flüsterbar, Hinterzimmer, Garderobe
  G(50, 2.1, 61.4, 4.6, AMBER, 0.6);
  lamps(AMBER, 4.6, 0.42, [
    [47, 65],
    [52, 66],
    [55, 62],
  ]);
  G(41, 2.6, 68, 5, LAMP, 0.6);
  lamps(LAMP, 4.4, 0.34, [
    [39, 66],
    [41, 71],
  ]);
  for (const x of [48, 51, 54]) G(x, 2.9, 75.6, 4.4, LAMP, 0.24);
  lamps(ROSE, 5, 0.4, [
    [48, 71],
    [54, 72],
  ]);
}

/** Lampen, die als Requisiten hängen und zugleich leuchten */
const CELLAR: [number, number][] = [
  [28, 65.5],
  [19, 65.6],
  [35, 66],
  [27, 71.5],
  [18.5, 73],
  [33, 71.5],
  [22, 74.6],
  [35, 72.6],
  [7, 70],
  [13, 72],
  [7.5, 75],
];
const HAMMAM: [number, number][] = [
  [55, 4],
  [61, 4],
  [55, 10],
  [61, 10],
  [58, 2.6],
  [58, 11.4],
];
const ENGINE: [number, number][] = [
  [43, 51],
  [49, 50],
  [54.6, 50],
  [43, 56.5],
  [50, 57.4],
  [54.6, 55.6],
];
const TABLES: [number, number][] = [
  [64, 56.5],
  [72, 56.5],
  [64, 63.5],
  [72, 63.5],
  [68, 60],
];

const P2 = plan();

export const ETAGE2: ArenaDef = checkFloor(P2, {
  id: 'turm2',
  name: 'GRANDHOTEL',
  where: 'IM GRANDHOTEL',
  unlockWave: 0,
  cells: P2.cells(),
  map: P2.map,
  heights: P2.heights,
  lintelTex: T.E2_JAMB,
  capTex: T.E2_RAIL_TOP,
  rimTex: T.E2_ASHLAR_UP,
  bankTex: T.E2_ASHLAR_UP,
  stacked: true,
  readable: true,
  flanks: false,
  doorSlide: true,
  doorCol: (x, z) => P2.doorCol(x, z),
  doorLook: (x, z) => P2.doorLook(x, z),
  lightReach: 24,
  lightBudget: 30,
  pool: { x0: 59, z0: 20, x1: 71, z1: 44, y: WATERLINE, floor: 1 },
  mirrors: [
    { y: 3, x0: 4, z0: 24.5, x1: 18, z1: 39, k: 0.8 },
    { y: 3, x0: 17.5, z0: 19.5, x1: 42.5, z1: 44.5, k: 0.8 },
    { y: 2, x0: 22.5, z0: 24.5, x1: 37.5, z1: 39.5, k: 0.85 },
    { y: 3, x0: 42, z0: 26.5, x1: 53, z1: 37, k: 0.85 },
    { y: 3, x0: 52, z0: 13.5, x1: 78, z1: 44.5, k: 0.95, pool: true },
    { y: 3, x0: 51.5, z0: 0.5, x1: 64.5, z1: 13.5, k: 0.9 },
    { y: 1, x0: 42.5, z0: 35.5, x1: 58.5, z1: 47, k: 0.95 },
    { y: 1, x0: 61, z0: 44, x1: 70, z1: 49.5, k: 0.95 },
    { y: 1, x0: 57.5, z0: 49, x1: 78, z1: 71, k: 0.9 },
    { y: 0, x0: 61.5, z0: 53.5, x1: 74.5, z1: 66.5, k: 0.9 },
  ],
  fixed: () => P2.fixed,
  start: { x: 2.9, z: 32, yaw: 0 },
  altar: { x: 36, z: 41 },
  tip: 'GERADEAUS LIEGT DAS BADEHAUS - ERST MUSS DAS HOTEL FREI SEIN',
  tipCol: [1, 0.86, 0.7],
  musicKey: 5,
  theme: {
    ...TOWER_THEME,
    fog: [0.07, 0.066, 0.068],
    fogDensity: 0.008,
    ambient: [0.4, 0.385, 0.375],
    moonCol: [0.12, 0.14, 0.2],
    glow: [0, 0, 0],
  },
  tower: {
    no: 2,
    waves: [
      {
        grade: 3,
        plan: { cost: 26, rate: 0.6, room: 0.5, shape: 'steady' },
        cast: [
          { type: 'thug', weight: 5, max: 7 },
          { type: 'gunner', weight: 3, max: 4 },
          { type: 'merc', weight: 0.8, max: 1 },
          { type: 'trooper', weight: 0.8, max: 1 },
        ],
      },
      {
        grade: 4,
        plan: { cost: 30, rate: 0.6, room: 0.55, shape: 'surges' },
        cast: [
          { type: 'thug', weight: 5, max: 8 },
          { type: 'gunner', weight: 3, max: 4 },
          { type: 'merc', weight: 1.2, max: 2 },
          { type: 'trooper', weight: 1.1, max: 2 },
          { type: 'heavy', weight: 0.5, max: 1 },
        ],
        tip: 'DAS BADEHAUS IST OFFEN - DURCH DAS TOR AM PALMENHOF',
        depot: { x: 61, z: 17 },
      },
      {
        grade: 4,
        plan: { cost: 38, rate: 0.65, room: 0.55, shape: 'swell' },
        cast: [
          { type: 'thug', weight: 5, max: 8 },
          { type: 'gunner', weight: 3, max: 4 },
          { type: 'merc', weight: 1.4, max: 2 },
          { type: 'trooper', weight: 1.3, max: 2 },
          { type: 'heavy', weight: 0.7, max: 2 },
        ],
        tip: 'LETZTE WELLE - UNTER DEM BECKEN LIEGT EIN CASINO',
        depot: { x: 61, z: 17 },
      },
    ],
    posts: [
      { type: 'thug', x: 12.6, z: 29.6 },
      { type: 'gunner', x: 20.4, z: 31 },
      { type: 'thug', x: 26.6, z: 31 },
      { type: 'thug', x: 33.6, z: 33.8 },
      { type: 'trooper', x: 38.6, z: 33 },
      { type: 'gunner', x: 30, z: 22.2 },
      { type: 'thug', x: 8.9, z: 16 },
      { type: 'thug', x: 14, z: 7 },
      { type: 'gunner', x: 26.4, z: 4.4 },
      { type: 'merc', x: 45.5, z: 8.4 },
      { type: 'thug', x: 35.4, z: 15.6 },
      { type: 'thug', x: 22.4, z: 53.4 },
      { type: 'gunner', x: 34.4, z: 53.6 },
      { type: 'thug', x: 6, z: 52 },
    ],
    entries: [
      { x: 2.5, z: 26.5 },
      { x: 2.5, z: 12.5 },
      { x: 2.5, z: 61.5 },
      { x: 75.5, z: 46.5 },
      { x: 42.5, z: 61.5 },
      { x: 42.5, z: 76.5 },
    ],
    locks: [
      { name: 'JUWELIER', doors: [{ x: 10.5, z: 22 }], kills: 18, gift: { x: 12.2, z: 22 } },
      {
        name: 'BADEHAUS',
        doors: [
          { x: 42.5, z: 32 },
          { x: 51.5, z: 7 },
        ],
        wave: 1,
        posts: [
          { type: 'thug', x: 46, z: 32.4 },
          { type: 'gunner', x: 50.4, z: 31.4 },
          { type: 'thug', x: 46.4, z: 16.4 },
          { type: 'thug', x: 56, z: 18 },
          { type: 'gunner', x: 66, z: 17.6 },
          { type: 'thug', x: 73.6, z: 28.4 },
          { type: 'merc', x: 74.4, z: 39.4 },
          { type: 'trooper', x: 58.4, z: 10 },
          { type: 'thug', x: 72, z: 7 },
          { type: 'thug', x: 47.4, z: 43.6 },
          { type: 'gunner', x: 43.4, z: 53.4 },
        ],
      },
      {
        name: 'SCHOTT',
        doors: [
          { x: 65, z: 44.5 },
          { x: 37.5, z: 71 },
        ],
        valve: {
          after: 2,
          x: 54,
          z: 39.5,
          time: 11,
          raid: ['thug', 'gunner', 'thug', 'trooper', 'thug', 'gunner'],
          wheel: { x: 53.12, y: 1.92, z: 39.5, w: 1.1, face: [0, -1] },
          drain: { x: 65, z: 38 },
        },
        posts: [
          { type: 'heavy', x: 68, z: 57.2 },
          { type: 'gunner', x: 60.4, z: 61 },
          { type: 'thug', x: 64.4, z: 60 },
          { type: 'thug', x: 71.4, z: 60.4 },
          { type: 'merc', x: 68, z: 68.4 },
          { type: 'gunner', x: 60.5, z: 72.8 },
          { type: 'thug', x: 50, z: 65 },
          { type: 'thug', x: 41.6, z: 70.6 },
          { type: 'trooper', x: 75.6, z: 64.4 },
        ],
      },
    ],
    arrive: { x: 3, z: 32 },
    exit: { x: 68, z: 78, r: 1 },
    view: { x: 30, z: 32 },
  },
  lights: () => {
    const L: LightDef[] = [];
    shine(L, 53.8, 2.9, 41.4, 3, RUBY, 0.4, 'blink');
    return L;
  },
  props: () => scenery(),
});

/** Die Kulisse, Raum für Raum */
function scenery(): PropDef[] {
  const R: PropDef[] = P2.props.map((q) => ({ ...q }));
  type At = [number, number];
  type Side = 'n' | 's' | 'w' | 'e';
  const one = (sprite: string, x: number, y: number, z: number, w: number, o: Partial<PropDef> = {}): void => void R.push({ sprite, x, y, z, w, ...o });
  const all = (sprite: string, y: number, w: number, at: At[], o: Partial<PropDef> = {}): void => at.forEach(([x, z], i) => one(sprite, x, y, z, w, { phase: i * 1.3, ...o }));
  const wallAt = (sprite: string, x: number, y: number, z: number, w: number, from: Side, o: Partial<PropDef> = {}): void => onWall(R, sprite, x, y, z, w, from, o);
  const flat = (sprite: string, x: number, y: number, z: number, w: number, rot = 0, o: Partial<PropDef> = {}): void => onFloor(R, sprite, x, y, z, w, rot, o);
  /** Schild über einer Tür */
  const label = (id: string, x: number, y: number, z: number, w: number, from: Side): void => wallAt('e2s' + id, x, y, z, w, from, { glow: 0.35 });
  /** Dinge auf Tischen: einen halben Schritt über dem Boden `base` */
  const desk = (base: number, list: [string, number, number, number, Partial<PropDef>?][]): void => {
    for (const [s, x, z, w, o] of list) one(s, x, base + 0.5, z, w, o);
  };
  const role = (r: PropDef['role'], sprite: string, x: number, y: number, z: number, w: number, o: Partial<PropDef> = {}): void => one(sprite, x, y, z, w, { role: r, phase: x + z, ...o });
  const HANG = { hang: true, glow: 0.55 };
  const FAR = { far: true };
  const LIT = { glow: 0.7 };
  const SOFTLY = { glow: 0.12 };
  // (Silber und Porzellan nah an den Lampen: sonst überstrahlen sie)
  const PALE: Partial<PropDef> = { tint: [0.62, 0.6, 0.58] };
  const CANDLE: Partial<PropDef> = { glow: 0.1, tint: [0.6, 0.58, 0.54] };

  // ================================================================ Hotelhalle
  one('e2krone', 10.5, 7.7, 32, 2.3, { ...HANG, far: true });
  wallAt('e2nhotel', 12.4, 5.3, 39, 3.6, 'n', { glow: 0.9, far: true });
  label('rezeption', 12.4, 5.02, 38.98, 1.7, 'n');
  // (Schilder in offenen Durchgängen hängen frei: auf der Rückseite steht, wohin es zurückgeht)
  wallAt('e2spalmen', 17, 4.95, 32, 1.7, 'w', { glow: 0.35, back: 'e2srezeption' });
  label('gepaeck', 7, 4.56, 39, 1.3, 'n');
  label('zimmer', 9, 4.56, 25, 2, 's');
  desk(3, [
    ['e0glocke', 10.4, 35.4, 0.26],
    ['e0telefon', 13.6, 35.5, 0.36],
    ['e2nacht', 9.4, 35.5, 0.42, LIT],
    ['e2nacht', 14.6, 35.4, 0.42, LIT],
    ['e0schreib', 12, 35.6, 0.46],
    ['e0farn', 5.5, 34.5, 1],
    ['e0palme0', 6.4, 25.5, 1.9],
    ['e0palme1', 15.4, 25.4, 1.7],
    ['e0monstera', 5.5, 38.5, 1.1],
    ['e0vase1', 13, 27.5, 0.5],
    ['e0koffer0', 5.5, 35.4, 0.6],
    ['e0koffer1', 5.5, 36.5, 0.55],
  ]);
  one('e2wagen', 7.4, 3, 33.9, 1.05);
  one('e2wagen', 14.6, 3, 34, 1.05);
  one('e0koffer2', 6.6, 3, 34.6, 0.55);
  all('e2steh', 3, 0.6, [
    [10.4, 25.4],
    [14.6, 29.5],
    [15.4, 37.6],
  ], SOFTLY);
  one('e0kordel', 8.6, 3, 34.4, 0.4);
  one('e0kordel', 8.4, 3, 36.6, 0.4);
  wallAt('e2strahlen', 12.5, 3.62, 25, 1.15, 's');
  wallAt('e2bild0', 5, 4, 35, 0.9, 'e');
  for (const [k, z] of [29.4, 34.6].entries()) wallAt('e0zeiger', 5, 5, z, 0.8, 'e', { frames: 6, rate: 0.4, phase: k * 2, glow: 0.3 });
  wallAt('e1uhr0', 16, 4.3, 35, 0.6, 'w', { glow: 0.4 });
  wallAt('e1uhr1', 16, 4.3, 27, 0.6, 'w', { glow: 0.4 });

  // ================================================================ Palmenhof
  one('e2nixe', CX, 2.44, CZ, 1.8, { far: true, tint: [0.3, 0.29, 0.3] });
  for (const [a, b] of [
    [-1.25, -1.25],
    [1.25, -1.25],
    [-1.25, 1.25],
    [1.25, 1.25],
  ]) role('brunnen', '', CX + a, 2.5, CZ + b, 0.42, { h: 0.9 });
  all('e0seerose', 2.52, 0.4, [
    [28.6, 31.7],
    [31.5, 32.6],
    [29.4, 33.6],
  ], { flat: true });
  const palms: [string, number, number, number][] = [
    ['e0palme0', 24.5, 25.5, 2.5],
    ['e0farn', 25.5, 25.4, 1.1],
    ['e0palme1', 23.5, 26.6, 2.1],
    ['e0monstera', 23.5, 27.6, 1.2],
    ['e0palme1', 35.5, 25.5, 2.5],
    ['e0farn2', 34.5, 25.4, 1.1],
    ['e0palme0', 36.5, 26.7, 2.2],
    ['e0banane', 36.5, 27.6, 1.4],
    ['e0palme0', 23.5, 37.4, 2.4],
    ['e0monstera', 23.5, 36.4, 1.2],
    ['e0palme1', 24.6, 38.5, 2],
    ['e0farn', 25.6, 38.5, 1.1],
    ['e0palme1', 36.5, 37.4, 2.5],
    ['e0farn2', 36.5, 36.4, 1.1],
    ['e0palme0', 35.4, 38.5, 2.1],
    ['e0schilf', 34.5, 38.5, 1],
  ];
  for (const [s, x, z, w] of palms) one(s, x, 3.44, z, w, w > 1.6 ? FAR : {});
  for (const [x, z, k] of [
    [26.5, 28.5, 0],
    [33.5, 28.5, 1],
    [26.5, 35.5, 2],
    [33.5, 35.5, 3],
  ]) {
    desk(2, [
      ['e2nacht', x, z, 0.4, LIT],
      ['e0kuchen', x + (k & 1 ? 0.24 : -0.24), z + 0.2, 0.34],
    ]);
    one('e2sessel' + (k & 1), x, 2, z - 0.86, 0.72);
    one('e2sessel' + (k & 1), x + (k & 1 ? 0.95 : -0.95), 2, z + 0.1, 0.72);
  }
  for (const [x, z] of [
    [22.5, 23.5],
    [21.5, 39.5],
  ]) {
    desk(3, [['e2nacht', x, z, 0.4, LIT]]);
    one('e2sessel0', x + 0.95, 3, z - 0.1, 0.72);
    one('e2sessel1', x - 0.1, 3, z + 0.95, 0.72);
  }
  one('e2deckel', 37, 3.5, 23.4, 1.9);
  one('e2kerzen', 36.4, 3.5, 23.6, 0.36, CANDLE);
  one('e2hocker', 36.6, 3, 24.6, 0.42);
  one('e2sekt', 27.8, 2, 28.4, 0.4, PALE);
  one('e2sekt', 35.2, 3, 24.4, 0.4, PALE);
  one('e0kaefig0', 19.5, 3, 30.4, 0.8);
  one('e0kaefig1', 41.4, 3, 34.4, 0.8);
  all('e2steh', 3, 0.6, [
    [28.5, 20.6],
    [31.5, 20.6],
    [28.5, 43.4],
    [31.5, 43.4],
    [19.4, 29.4],
    [19.4, 34.4],
    [40.6, 29.4],
    [40.6, 34.7],
  ], SOFTLY);
  one('e2service', 38.4, 3, 38.2, 0.85, PALE);
  wallAt('e2nbad', 42, 5.5, 32, 3.3, 'w', { glow: 0.95, far: true });
  label('zimmer', 30, 4.6, 20, 2, 's');
  label('speise', 30, 4.6, 44, 1.8, 'n');
  for (const [x, z] of [
    [26, 25],
    [34, 25],
    [26, 39],
    [34, 39],
  ]) one('e2ampel1', x, 6.4, z, 0.5, HANG);

  // ================================================================ Flure
  label('201', 7, 4.56, 11, 0.7, 's');
  label('203', 13, 4.56, 11, 0.7, 's');
  label('205', 25, 4.56, 8, 0.7, 's');
  label('207', 34, 4.56, 8, 0.7, 's');
  label('206', 31, 4.56, 16, 0.7, 'w');
  label('suite', 37, 4.8, 9, 1, 'w');
  label('waesche', 15, 4.56, 13, 1.1, 'n');
  label('waesche', 10, 4.56, 17, 1.1, 'w');
  label('friseur', 8, 4.56, 20, 1.2, 'e');
  label('juwelier', 10, 4.56, 22, 1.3, 'w');
  label('rezeption', 9, 4.56, 24, 1.5, 'n');
  label('palmen', 30, 4.56, 19, 1.5, 'n');
  all('e2schuhe', 3, 0.36, [
    [5.6, 11.2],
    [14.4, 11.2],
    [23.6, 8.2],
    [30.8, 14.6],
    [35.6, 8.2],
  ]);
  one('e2service', 18.6, 3, 11.4, 0.85, PALE);
  one('e2service', 28.6, 3, 9.5, 0.85, PALE);
  one('e2haube', 11.5, 3, 11.2, 0.42, PALE);
  one('e2sekt', 30.6, 3, 12.6, 0.38, PALE);
  one('e2wagen', 9.4, 3, 18, 1);
  one('e0kugel', 5.4, 3, 12.6, 0.62);
  one('e0kugel', 21.5, 3, 12.6, 0.62);
  one('e0palme1', 36.5, 3, 8.2, 1.4);
  one('e1steh', 8.4, 3, 22.6, 0.42, SOFTLY);
  for (const [k, x] of [9, 18.6].entries()) wallAt('e2bild' + k, x, 3.95, 11, 0.72, 's');
  wallAt('e2bild2', 29.6, 3.95, 10, 0.72, 'n');
  wallAt('e2bild1', 8, 3.95, 16, 0.72, 'e');

  // ================================================================ Zimmer
  const bedside = (list: [number, number][]): void => list.forEach(([x, z]) => one('e2nacht', x, 3.5, z, 0.4, LIT));
  bedside([
    [1.5, 6.5],
    [1.5, 9.4],
    [19.5, 6.5],
    [21.5, 2.5],
    [21.5, 5.5],
    [36.5, 1.5],
    [32.5, 11.5],
    [35.5, 11.5],
  ]);
  all('e2nacht', 3.75, 0.4, [
    [41.5, 1.5],
    [45.5, 1.5],
  ], LIT);
  wallAt('e2bild2', 1, 4.1, 8, 0.95, 'e');
  wallAt('e2bild0', 20, 4.1, 8, 0.95, 'w');
  wallAt('e2bild1', 21, 4.1, 4, 0.95, 'e');
  wallAt('e2bild2', 37, 4.1, 3, 0.95, 'w');
  wallAt('e2strahlen', 34, 4.05, 11, 0.95, 's');
  wallAt('e2bild0', 36, 4, 19, 0.9, 'n');
  one('e0koffer0', 5.4, 3, 8.6, 0.6);
  one('e0koffer1', 5.8, 3, 9.2, 0.5);
  one('e0hut', 5.4, 3.5, 2.5, 0.34);
  one('e2sessel0', 7.4, 3, 6.4, 0.72);
  one('e2sessel1', 11, 3, 7.4, 0.72);
  one('e2sekt', 16.6, 3, 6.6, 0.38, PALE);
  one('e0koffer2', 15.4, 3, 8.8, 0.55);
  one('e1radio', 10.5, 3.5, 9.4, 0.5);
  one('e2sessel0', 24.6, 3, 2.2, 0.72);
  one('e0koffer1', 27.4, 3, 5.4, 0.55);
  one('e2wagen', 31.6, 3, 4.8, 0.95);
  one('e0telefon', 31.5, 3.5, 1.5, 0.36);
  one('e2sessel1', 34.4, 3, 5.4, 0.72);
  one('e2sessel0', 36.8, 3, 16, 0.72);
  one('e2service', 38.6, 3, 16.6, 0.85, PALE);
  one('e1mantel', 40.2, 3, 18.4, 0.7);
  wallAt('e1spiegel', 3.5, 3.92, 5, 0.6, 'n');
  wallAt('e1spiegel', 17.5, 3.92, 5, 0.6, 'n');
  wallAt('e1spiegel', 39.5, 3.92, 14, 0.6, 'n');
  // Suite
  one('e2krone', 43.5, 7.7, 5.5, 1.7, HANG);
  wallAt('e1taenzerin', 43.5, 4.1, 1, 0.8, 's');
  one('e2deckel', 48, 3.5, 9.4, 1.3);
  one('e2hocker', 47.4, 3, 8.4, 0.42);
  desk(3, [
    ['e2kerzen', 43.6, 6.5, 0.4, CANDLE],
    ['e2sekt', 44.6, 6.5, 0.36, PALE],
    ['e0palme0', 38.5, 6.5, 1.7],
    ['e0monstera', 50.5, 9.5, 1],
    ['e0telefon', 47.4, 5.5, 0.36],
    ['e2chips', 48.4, 5.4, 0.3],
  ]);
  one('e2steh', 45.6, 3, 9.4, 0.6, SOFTLY);
  one('e2service', 40, 3, 6, 0.85, PALE);
  wallAt('e2strahlen', 42, 4.4, 10, 1.1, 'n');
  wallAt('e1spiegel', 48.5, 3.92, 1, 0.6, 's');
  label('hammam', 51, 4.56, 7, 1.2, 'w');

  // ================================================================ Friseur, Juwelier, Wäsche, Anrichte
  all('e2foen', 3, 0.62, [
    [2.6, 17.6],
    [2.6, 19.5],
    [2.6, 21.4],
  ], PALE);
  all('e2sessel1', 3, 0.7, [
    [2.6, 18.2],
    [2.6, 20.2],
  ]);
  desk(3, [
    ['e2peruecke', 1.5, 18.5, 0.32],
    ['e2peruecke', 1.5, 20.5, 0.32],
    ['e2flaschen0', 1.5, 22.4, 0.4],
    ['e0farn', 6.5, 23.5, 0.9],
    ['e0bonbon', 3.6, 23.5, 0.5],
  ]);
  wallAt('e2bild1', 4.5, 4.1, 16, 0.9, 's');
  one('e0puppe', 11.7, 3, 23.5, 0.6);
  all('e2chips', 3.5, 0.3, [
    [13.5, 21.5],
    [14.6, 22.4],
  ]);
  all('e2tuecher', 4.25, 0.5, [
    [11.6, 14.5],
    [17.6, 14.5],
    [15, 16.5],
  ]);
  all('e2tuecher', 4, 0.5, [
    [14.6, 18.5],
    [17.4, 18.5],
  ]);
  one('e1korb', 13.4, 3, 17.4, 0.4);
  one('e1korb', 18.4, 3, 16.6, 0.4);
  one('', 16.5, 4, 18.5, 0.6, { emit: 'steam' });
  desk(3, [
    ['e2haube', 21.6, 14.5, 0.46, PALE],
    ['e2haube', 22.8, 14.5, 0.46, PALE],
    ['e0kanne', 24, 14.5, 0.46],
    ['e0kuchen', 25.2, 14.5, 0.5],
  ]);
  one('e2service', 26.4, 3, 16.2, 0.85, PALE);

  // ================================================================ Gepäck, Küche, Vorräte
  all('e0koffer0', 3.5, 0.62, [
    [3.4, 40.5],
    [10.4, 40.5],
    [15.4, 43.4],
  ]);
  all('e0koffer1', 3.5, 0.55, [
    [4.3, 40.5],
    [11.6, 42.4],
    [2.5, 43.5],
  ]);
  all('e0koffer2', 3.5, 0.55, [
    [9.4, 40.4],
    [12.4, 40.6],
    [10.5, 42.6],
  ]);
  one('e2wagen', 7.6, 3, 42.4, 1.05);
  label('kueche', 6, 4.56, 45, 1.1, 'n');
  label('gepaeck', 6, 4.56, 46, 1.3, 's');
  label('speise', 16, 4.56, 49, 1.5, 'w');
  label('kueche', 17, 4.56, 49, 1.1, 'e');
  label('kueche', 17, 4.56, 55, 1.1, 'e');
  label('keller', 11, 4.56, 58, 1.5, 'n');
  one('e2pfannen', 9, 5.7, 50, 1.9, { hang: true });
  one('e2pfannen', 9.4, 5.7, 53.5, 1.7, { hang: true });
  for (const [k, [x, z]] of ([
    [7.6, 49.5],
    [9.5, 49.4],
    [8.4, 50.6],
    [10.4, 50.5],
  ] as At[]).entries()) {
    one('e2topf', x, 3.5, z, 0.46);
    if (k % 2 === 0) one('', x, 4, z, 0.4, { emit: 'steam' });
  }
  desk(3, [
    ['e2hummer', 7.6, 53.5, 0.6, PALE],
    ['e2haube', 9, 53.5, 0.46, PALE],
    ['e2haube', 10.4, 53.5, 0.46, PALE],
    ['e2flaschen1', 2.5, 47.5, 0.5],
    ['e2topf', 2.5, 50.4, 0.46],
    ['e0kanne', 14, 46.5, 0.46],
    ['e2hummer', 12, 46.5, 0.6, PALE],
    ['e2haube', 14, 51.5, 0.46, PALE],
    ['e0kuchen', 6, 57.5, 0.5],
    ['e2topf', 7.6, 57.5, 0.46],
  ]);
  one('e1sack', 12.4, 3, 57.4, 0.6);
  one('e1sack', 3.4, 3, 56.6, 0.6);
  one('e1sack', 9.4, 3, 59.6, 0.6);
  one('e1sack', 6.5, 3, 62.2, 0.6);
  one('e2korb', 10, 5.4, 66, 0.4, HANG);

  // ================================================================ Speisesaal
  for (const x of [23, 28.5, 34]) one('e2krone', x, 8.7, 51.5, 2.1, { ...HANG, far: true });
  const table = (x: number, z: number, what: string): void => {
    one('e2kerzen', x, 3.5, z, 0.36, CANDLE);
    one(what, x + 0.45, 3.5, z + 0.12, what === 'e2hummer' ? 0.55 : 0.42, PALE);
  };
  for (const [k, [x, z]] of ([
    [26, 47.5],
    [33, 47.5],
    [20, 51],
    [25, 51],
    [31, 52],
    [26, 55.5],
    [32, 56],
    [20, 57],
  ] as At[]).entries()) {
    table(x, z, ['e2hummer', 'e2haube', 'e2flaschen0'][k % 3]);
    one('e2sessel' + (k & 1), x - 1.3, 3, z + 0.1, 0.72);
    one('e2sessel' + (k & 1), x + 1.35, 3, z - 0.1, 0.72);
  }
  for (const z of [47.5, 51.5, 55.5]) one('e2kerzen', 38, 3.75, z, 0.36, CANDLE);
  desk(3, [
    ['e2hummer', 17.5, 51.5, 0.62, PALE],
    ['e2haube', 17.5, 52.6, 0.46, PALE],
    ['e0kuchen', 17.5, 53.5, 0.56],
    ['e0kanne', 18.6, 45.5, 0.46],
    ['e2flaschen1', 19.8, 45.5, 0.5],
    ['e2flaschen2', 21, 45.5, 0.5],
    ['e0palme0', 17.5, 45.5, 1.9],
    ['e0palme1', 17.5, 58.5, 1.9],
    ['e0palme1', 35.5, 45.5, 1.9],
    ['e0palme0', 35.5, 58.5, 1.9],
    ['e0palme0', 28.5, 48.5, 2.2, FAR],
  ]);
  all('e2sekt', 3, 0.4, [
    [27.4, 48],
    [22.6, 50.4],
    [29.4, 52.6],
    [33.6, 55],
  ]);
  one('e2service', 34.4, 3, 50.2, 0.9, PALE);
  one('e2service', 22.4, 3, 57.2, 0.9, PALE);
  label('palmen', 30, 4.56, 45, 1.6, 's');
  label('keller', 28, 4.56, 59, 1.6, 'n');
  // ================================================================ Weinkeller
  for (const [x, z] of CELLAR) one('e2korb', x, 3.45, z, 0.34, HANG);
  desk(1, [
    ['e2kerzen', 20, 72, 0.4, CANDLE],
    ['e2flaschen0', 20.6, 71.5, 0.5],
    ['e2flaschen2', 19.5, 72.5, 0.5],
  ]);
  all('e2hocker', 1, 0.4, [
    [18.5, 72],
    [21.6, 72.4],
  ]);
  one('e1sack', 30.4, 1, 65, 0.6);
  one('e0koffer1', 35.4, 1, 69, 0.55);
  label('casino', 37, 2.56, 71, 1.2, 'w');
  wallAt('e2skeller', 16.5, 2.4, 72.5, 1.4, 'e', { glow: 0.35, back: 'e2skeller' });

  // ================================================================ Badevestibül, Umkleiden
  wallAt('e2shalle', 52.5, 5.1, 32, 2, 'w', { glow: 0.35, back: 'e2sbad' });
  label('kabinen', 49, 4.56, 27, 1.5, 's');
  label('maschine', 46, 4.56, 37, 1.9, 'n');
  label('palmen', 43, 5.2, 32, 1.6, 'e');
  desk(3, [
    ['e2tuecher', 45.5, 28.5, 0.56, PALE],
    ['e0glocke', 46.4, 28.6, 0.26],
    ['e2tuecher', 47.4, 29.4, 0.56, PALE],
    ['e0kasse', 47.4, 28.4, 0.5],
    ['e0palme0', 43.5, 27.5, 1.9],
    ['e0farn', 43.5, 28.5, 1],
    ['e0palme1', 43.5, 36.4, 1.9],
    ['e0palme1', 51.4, 27.5, 1.9],
  ]);
  one('e2waage', 43.6, 3, 34.2, 0.56, PALE);
  one('e2krone', 47.5, 8.1, 31.5, 1.5, HANG);
  wallAt('e2ring', 52, 4, 28.6, 0.7, 'w');
  wallAt('e2ring', 52, 4, 35.4, 0.7, 'w');
  for (const z of [21.5, 23]) wallAt('e2mantel', 43, 3.7, z, 0.62, 'e');
  wallAt('e2mantel', 46.6, 3.7, 12, 0.62, 's');
  all('e2tuecher', 3.5, 0.5, [
    [43.5, 22.4],
    [49.5, 20.5],
    [46.6, 12.5],
  ]);
  wallAt('e1spiegel', 52, 3.92, 13.5, 0.62, 'w');
  all('e2ball', 3, 0.36, [[44.6, 24.6]]);

  // ================================================================ Schwimmhalle
  wallAt('e2mosaik', 65, 4.05, 44, 9.4, 'n', { glow: 0.28, far: true });
  wallAt('e2uhr', 65, 5.2, 14, 1.3, 's', { glow: 0.35, far: true });
  one('e2turm', 71, 3, 35.9, 4.3, { face: [1, 0], far: true, tint: [0.7, 0.68, 0.68] });
  for (const z of [26.5, 41]) one('e2leiter', 70.94, 1.9, z, 0.72, { face: [0, 1] });
  one('e2leiter', 59.06, 1.9, 29.5, 0.72, { face: [0, 1] });
  for (const [x, z] of [
    [54.6, 25],
    [54.6, 27.6],
    [75.6, 19.2],
    [75.6, 25],
    [75.6, 31],
    [75.6, 35.2],
  ]) one('e2sonne', x, 3, z, 1.9, { tint: [0.8, 0.8, 0.8] });
  desk(3, [
    ['e0palme0', 53.5, 14.5, 2.2, FAR],
    ['e0farn', 53.5, 15.5, 1.1],
    ['e0palme1', 77.5, 14.5, 2.2, FAR],
    ['e0monstera', 77.5, 15.5, 1.2],
    ['e0palme1', 53.5, 33.5, 2.2, FAR],
    ['e0banane', 53.5, 34.4, 1.4],
    ['e0palme0', 77.5, 22.5, 2, FAR],
    ['e0palme1', 77.5, 32.5, 2, FAR],
    ['e0palme0', 77.5, 43, 2.2, FAR],
    ['e0palme1', 64.6, 14.5, 2.2, FAR],
    ['e0farn2', 65.5, 14.5, 1.1],
    ['e2tuecher', 68.4, 14.5, 0.56, PALE],
  ]);
  for (const [z, x] of [
    [25, 56],
    [31, 56],
    [19, 72.6],
  ]) one('e2sekt', x + 0.4, 3, z + 0.6, 0.38);
  for (const [x, z, s] of [
    [57.02, 27.6, 'w'],
    [73.98, 21.6, 'e'],
    [73.98, 33.6, 'e'],
  ] as [number, number, Side][]) wallAt('e2ring', x, 3.9, z, 0.64, s);
  role('treibt', 'e2schwan', 64, 3, 30, 1.25);
  role('treibt', 'e2ball', 67.4, 3, 25.6, 0.42);
  role('treibt', 'e2ring', 62.4, 3, 37.6, 0.8);
  role('treibt', 'e2ball', 68, 3, 40.4, 0.42);
  label('hammam', 58, 4.56, 14, 1.3, 's');
  label('sonne', 72, 4.56, 14, 1.7, 's');
  label('kabinen', 53, 4.56, 23, 1.5, 'e');
  // ---- Hammam
  for (const [k, [x, z]] of HAMMAM.entries()) one('e2ampel' + (k % 3), x, 6.4, z, 0.6, { hang: true, glow: 0.2, tint: [0.6, 0.6, 0.6] });
  one('', 57.4, 3.6, 6.6, 0.8, { emit: 'steam' });
  one('', 58.6, 3.6, 7.6, 0.8, { emit: 'steam' });
  one('', 58, 3.6, 2, 0.8, { emit: 'steam' });
  all('e2tuecher', 3.5, 0.5, [
    [55.5, 2.5],
    [62.4, 10.5],
    [58.4, 1.5],
  ]);
  all('e0kanne', 3.5, 0.4, [
    [57.4, 7.5],
    [54.5, 10.5],
  ]);
  label('halle', 58, 4.56, 13, 1.7, 'n');
  label('sonne', 64, 4.56, 8, 1.6, 'w');
  label('suite', 52, 4.56, 7, 1, 'e');
  // ---- Höhensonne
  desk(3, [
    ['e0palme0', 69.5, 11.5, 1.9],
    ['e0palme1', 77.5, 11.5, 1.9],
  ]);
  all('e2tuecher', 4.25, 0.5, [[65.6, 11.5]]);
  one('e2sekt', 72, 3, 6.4, 0.38, PALE);
  one('e2waage', 74.6, 3, 11.4, 0.56, PALE);
  wallAt('e2bild2', 72, 4, 3, 1, 's');
  label('hammam', 65, 4.56, 8, 1.2, 'e');

  // ================================================================ Gang, Maschinenraum
  label('ventil', 53, 2.62, 39.5, 1.1, 'e');
  for (const [k, z] of [37.9, 41.1].entries()) wallAt('e2druck', 53, 1.55 + k * 0.1, z, 0.62, 'e', { glow: 0.3 });
  label('maschine', 50, 2.56, 46, 1.6, 'n');
  label('maschine', 56, 2.56, 47, 1.6, 'n');
  label('ventil', 52, 2.7, 44, 1, 'w');
  for (const [x, z] of ENGINE) one('e2korb', x, 5.7, z, 0.46, HANG);
  one('e2schwung', 47.2, 0.02, 52.12, 2.6, { face: [1, 0], frames: 4, rate: 14, far: true });
  one('e2schwung', 50.4, 0.02, 52.12, 2.6, { face: [1, 0], frames: 4, rate: 11, phase: 1, far: true });
  for (const [x, z] of [
    [55.5, 57.4],
    [47.5, 58.4],
  ]) one('', x, 2.6, z, 0.6, { emit: 'steam' });
  for (const x of [51.4, 44.8]) wallAt('e2druck', x, 2.1, 48, 0.62, 's', { glow: 0.3 });
  one('e1sack', 43.6, 1, 57.6, 0.6);
  wallAt('e2ring', 48, 1.7, 42, 0.7, 's');

  // ================================================================ Schleuse
  wallAt('e2ncasino', 68, 2.55 - 0.02, 49, 1.5, 'n', { glow: 0.95 });
  for (const x of [63.4, 66.4]) wallAt('e2druck', x, 1.7, 49, 0.6, 'n', { glow: 0.3 });
  one('e2tuecher', 62.6, 1.5, 45.5, 0.5);
  one('e2ball', 69.4, 1.5, 45.5, 0.36);

  // ================================================================ Casino
  role('spiegelkugel', '', AX, 8.7, 60, 1.7, { far: true });
  for (const [x, z] of [
    [63.5, 56.5],
    [71.5, 56.5],
    [63.5, 63.5],
  ]) role('kreuz', '', x + (Math.floor(x) + Math.floor(z) & 1 ? 0 : 1), 0.52, z, 0.74);
  for (const [x, z] of TABLES) {
    one('e2schirm', x, 2.6, z, 1.3, HANG);
    one('e2chips', x + 0.4, 0.5, z + 0.34, 0.32);
    one('e2chips', x - 0.6, 0.5, z - 0.3, 0.32);
  }
  all('e2hocker', 0, 0.42, [
    [63.2, 57.6],
    [64.6, 57.7],
    [65.6, 56.4],
    [70.4, 56.6],
    [71.6, 57.7],
    [63.4, 62.4],
    [65.6, 63.6],
    [71.6, 62.4],
    [72.8, 62.5],
    [66.4, 60.6],
    [69.6, 59.6],
    [68, 61.6],
  ]);
  all('e2hocker', 1, 0.42, [
    [76.3, 54.4],
    [76.3, 60.5],
    [59.6, 54.6],
    [62.5, 51.6],
    [73.4, 51.6],
  ]);
  one('e2sekt', 59.3, 1, 61.5, 0.4, PALE);
  one('e2sekt', 76.4, 1, 63.4, 0.4, PALE);
  desk(1, [
    ['e0palme0', 58.5, 50.5, 1.9],
    ['e0palme1', 77.5, 50.5, 1.9],
    ['e0palme1', 58.5, 67.5, 1.8],
  ]);
  all('e2steh', 1, 0.6, [
    [65.6, 50.5],
    [70.4, 50.5],
    [77.4, 58],
    [58.6, 61.6],
  ], SOFTLY);
  label('bar', 58, 3.5, 64, 1.7, 'e');
  label('bad', 68, 3.0, 50, 1.4, 's');
  wallAt('e0nbar', 58, 3.95, 64, 1.2, 'e', { glow: 0.9 });
  // Showtreppe und Bühne
  wallAt('e2faecher', AX, 4.95, 76, 6.6, 'n', { glow: 0.6, far: true });
  label('buehne', 60.5, 4, 74.98, 1.2, 'n');
  for (const s of [-1, 1]) {
    // (Birnen die Stufen hinauf)
    role('lauf', '', AX + s * 3.95, 1.3, 71, 1, { to: [AX + s * 3.95, 3.3, 75], frames: 12, tint: [1, 0.7, 0.3], rate: 6 * s });
    one('e2drape', AX + s * 4.6, 3.05, 74.9, 1.5, { face: [-s, 0], back: 'e2drape', far: true });
  }
  one('e2trommel', 59.4, 1.5, 73.8, 1.5);
  one('e2bass', 62.4, 1.5, 73.6, 0.8);
  one('e2mikro', 61, 1.5, 72.3, 0.34);
  all('e2pult', 1.5, 0.66, [
    [59.2, 72.3],
    [62.8, 72.4],
  ]);
  desk(1.5, [
    ['e0kasse', 74.5, 73.2, 0.5],
    ['e2chips', 74.5, 72.4, 0.34],
    ['e2chips', 74.4, 74.5, 0.34],
  ]);
  wallAt('e1skasse', 75.5, 3.7, 75, 1.1, 'n', { glow: 0.35 });
  // ================================================================ Flüsterbar, Hinterzimmer, Garderobe
  for (const [k, x] of [47, 49, 51].entries()) one('e2flaschen' + k, x, 1.5, 62.5, 0.46);
  all('e2hocker', 1, 0.42, [
    [47, 63.5],
    [48.6, 63.5],
    [50.4, 63.5],
    [52, 63.6],
  ]);
  desk(1, [
    ['e2kerzen', 48.5, 66.5, 0.34, CANDLE],
    ['e2kerzen', 54.5, 65.5, 0.34, CANDLE],
    ['e0kasse', 52.6, 62.5, 0.46],
  ]);
  one('e2sessel0', 49.6, 1, 66.4, 0.7);
  one('e2sessel1', 53.6, 1, 66.3, 0.7);
  label('keller', 45, 2.6, 67, 1.4, 'e');
  wallAt('e2bild1', 50.5, 2.1, 69, 0.8, 'n');
  one('e2schirm', 41, 3.7, 68, 1.3, HANG);
  desk(1, [
    ['e2chips', 40.6, 67.5, 0.32],
    ['e2chips', 41.5, 68.4, 0.32],
    ['e2flaschen1', 41.4, 67.4, 0.42],
  ]);
  all('e2hocker', 1, 0.42, [
    [39.6, 67.6],
    [41.2, 66.4],
    [42.6, 68.4],
    [40.8, 69.6],
  ]);
  label('casino', 44, 2.56, 67, 1.1, 'w');
  desk(1, [
    ['e2peruecke', 48.5, 77.5, 0.34],
    ['e2peruecke', 51.5, 77.5, 0.34],
    ['e2flaschen0', 50, 77.5, 0.42],
    ['e2nacht', 54.5, 77.5, 0.4, LIT],
  ]);
  all('e2kostuem', 1, 0.95, [
    [46.6, 74.6],
    [52.4, 71.5],
    [55.4, 76.4],
  ]);
  all('e2sessel0', 1, 0.7, [
    [48.4, 76],
    [51.6, 76],
  ]);
  label('buehne', 57, 3.1, 73, 1, 'w');
  wallAt('e2nshow', 50.5, 2.7, 70, 2.6, 's', { glow: 0.8 });
  flat('e0stern', AX, 1.012, 68.2, 2.6);
  flat('e0rosette', 47.5, 3.012, 31.6, 2.8, 0, { tint: [0.5, 0.5, 0.5] });
  return R;
}
