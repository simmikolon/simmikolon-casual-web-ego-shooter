// Turmsturm, Etage 3: der Hochbahnhof „Zenit“. Durch den Turm fährt eine Bahn: ein Ring auf einem Sims, der sich um das Haus
// windet. Man kommt über der Schalterhalle an und sieht am anderen Ende schon den Zug stehen – mit ihm geht es weiter.
//
//   Buffet    |  Aufzug (3)   | Reisebüro (3) | Telegrafenamt (3) | Betriebsdirektion (3)      Nord
//   Küche     |  Vorhalle (3) | --------------+-------------------+  mit der Modellbahn
//   ----------+-- Treppe -----+ Kassenraum    | Wartesaal         +------------------
//   Wartesaal |               |               | erster Klasse     | Werkstatt
//   dritter   | Schalterhalle |= Schalter     |                   |  mit der alten Lok
//   Klasse    |      (2)      |---------------+-------------------|  über der Grube
//   ----------+--- Sperre ----+-- Gang -------------------------- #
//   Gepäck    |               | Umformerwerk  | Fundbüro          |
//   Fächer    | Querhalle (2) |               +-------------------+------------------
//   ----------+---------------+---------------+ Treppe  | Stellwerk (3) | Endstation
//   Treppe    |  Gleis 2 (0)                  |         |               |     (1)
//      Bahnsteig (1) ------------------------------------------------- |  ^ Aufzug (2)
//   [ Packwagen | 3. Klasse | Abteile | Speisewagen | Salon ] (1)      >
//   ~~~~~~~~~~~~~~~~~~ Sims und Brüstung, dahinter die Stadt ~~~~~~~~~~~~~~~~~~~~~~~~  Süd
//
// Ablauf: Welle 1 im Empfang → die Sperre geht auf → Welle 2 in der Bahnsteighalle → im Stellwerk das Signal auf Fahrt
// stellen → einsteigen → Welle 3 im fahrenden Zug, einmal um den Turm → Endstation, hinauf zum Aufzug. Das Fundbüro knackt,
// wer genug Abschüsse hat.
//
// Der Zug bewegt sich nie: es ist die Welt vor seinen Fenstern, die läuft (mechanics/zug.ts). Was sich im Bahnhof sonst
// noch regt, steht in mechanics/bahnhof.ts. Fast alles Licht ist festes Licht (bake.ts).
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { ArenaDef, LightDef, PropDef } from '../arena-def';
import { CAR_PANE, RailPlan } from './bahnhof';
import { checkFloor, TOWER_THEME } from './common';
import { onWall, shine } from './kit';

const W = 92,
  D = 71;
/** Farben: Perlglas, Glühlampe, Bernstein; Kuppelglas, Signalrot und -grün, Quecksilberdampf, Mondlicht */
const PEARL: RGB = [1, 0.92, 0.78],
  LAMP: RGB = [1, 0.8, 0.5],
  AMBER: RGB = [1, 0.6, 0.24],
  JADE: RGB = [0.6, 1, 0.86],
  RED: RGB = [1, 0.2, 0.14],
  GREEN: RGB = [0.3, 1, 0.5],
  MERC: RGB = [0.36, 0.5, 1],
  COOL: RGB = [0.82, 0.94, 1];
/** Mitte der Schalterhalle */
const CX = 38,
  CZ = 20;
/** Höhen in Vierteln: Bahnsteig und Zug, Bahnhof, Vorhalle und Stellwerk */
const P1 = 4,
  H = 8,
  U = 12;

function plan(): RailPlan {
  const p = new RailPlan(W, D);
  /** Tür auf der Höhe q (Viertel) */
  const door = (x0: number, z0: number, x1: number, z1: number, kind: Parameters<RailPlan['leaf']>[4], q = H, high = 1.5): void => {
    p.leaf(x0, z0, x1, z1, kind, q * 0.25 + high);
    p.raise(x0, z0, x1, z1, q);
  };
  /** offener Durchgang: Boden wie der Raum daneben, niedriger Sturz */
  const gap = (x0: number, z0: number, x1: number, z1: number, ch: string, q = H, high = 1.75): void => {
    p.room(x0, z0, x1, z1, ch, q);
    p.roof(x0, z0, x1, z1, q * 0.25 + high);
  };
  /** Treppenhaus */
  const stairs = (x0: number, z0: number, x1: number, z1: number, q: number): void => {
    p.room(x0, z0, x1, z1, 's', q);
    p.roof(x0, z0, x1, z1, q * 0.25 + 2);
  };
  /** mehrere Möbel einer Art */
  const many = (ch: string, list: [number, number, number, number][]): void => list.forEach(([x0, z0, x1, z1]) => p.put(x0, z0, x1, z1, ch));
  const column = (at: [number, number][], ch = 'Ш'): void => at.forEach(([x, z]) => p.box(x, z, x, z, ch));

  // ================================================================ Ankunft: die Vorhalle, eine Treppe über der Schalterhalle
  p.room(37, 1, 38, 2, 'l', U);
  p.roof(37, 1, 38, 2, 4.5);
  door(37, 3, 38, 3, 'gold', U);
  p.room(32, 4, 43, 7, 'Բ', U);
  stairs(33, 1, 35, 2, U);
  door(33, 3, 34, 3, 'halle', U);
  // ---- Schalterhalle: ein Achteck unter der Kuppel, der Boden ein Stern aus Rauten
  p.octagon(CX, CZ, 12, 17, (x, z, e) => {
    p.room(x, z, x, z, 'Ա', H);
    if (e > 4.6) p.roof(x, z, x, z, 9, e < 5.6 ? T.E3_DOME_RIB : (x + z) % 2 ? T.E3_DOME : T.E3_DOME2);
    else if (e > 2.6) p.roof(x, z, x, z, 8, T.E3_COFFER);
    else p.roof(x, z, x, z, 7.5, T.E3_COFFER);
    const dx = x + 0.5 - CX,
      dz = z + 0.5 - CZ;
    const s = Math.abs(dx) + Math.abs(dz);
    // Ringe: Honig, Grün, hell, Grün, hell – auf ihren Grenzen schräg geteilte Platten
    const edges = [4, 7, 10, 13];
    const ring = edges.filter((r) => s > r).length;
    if (edges.includes(s)) {
      const inner = dx < 0 ? (dz < 0 ? 2 : 1) : dz < 0 ? 3 : 0;
      const k = edges.indexOf(s);
      p.pave(x, z, x, z, T.E3_TERR_CUT + (k === 0 ? 4 : 0) + (k % 2 === 0 ? inner : (inner + 2) % 4));
    } else p.pave(x, z, x, z, ring === 0 ? T.E3_TERR_HONEY : ring % 2 ? T.E3_TERR_DEEP : T.E3_TERR);
  });
  p.roof(CX - 2, CZ - 2, CX + 1, CZ + 1, 9, T.E3_DOME_SUN);
  p.flight(36, 8, 39, 9, 'n', H, 'Ա', 2, 7.5);
  many('ի', [
    [32, 7, 34, 7],
    [41, 7, 43, 7],
  ]);
  column([
    [35, 7],
    [40, 7],
    [33, 9],
    [42, 9],
    [27, 15],
    [27, 24],
    [48, 15],
    [48, 24],
    [33, 30],
    [42, 30],
  ]);
  // Auskunft: ein runder Stand, in seiner Mitte trägt ein Pfeiler die Uhr
  many('ա', [
    [37, 18, 38, 18],
    [37, 21, 38, 21],
    [36, 19, 36, 20],
    [39, 19, 39, 20],
  ]);
  p.put(37, 19, 38, 20, 'й');
  many('բ', [
    [30, 13, 31, 13],
    [44, 13, 45, 13],
    [30, 26, 31, 26],
    [27, 18, 27, 18],
    [27, 21, 27, 21],
  ]);
  many('ճ', [
    [29, 13, 29, 13],
    [46, 13, 46, 13],
    [34, 13, 34, 13],
    [41, 13, 41, 13],
    [34, 26, 34, 26],
    [41, 26, 41, 26],
  ]);
  p.put(45, 25, 46, 26, 'B');
  many('я', [
    [32, 24, 32, 24],
    [43, 16, 43, 16],
  ]);
  // ---- Kassenraum: hinter Glas, mit den Schaltern zur Halle
  for (const z of [15, 18, 21]) p.sash(50, z, 50, z + 1, 2, 3.75, 'e3schalter');
  p.box(50, 24, 50, 24, 'X');
  p.room(51, 12, 57, 26, 'Ժ', H);
  many('թ', [
    [51, 15, 51, 16],
    [51, 18, 51, 19],
    [51, 21, 51, 22],
    [55, 20, 56, 21],
  ]);
  many('ը', [
    [57, 12, 57, 14],
    [51, 25, 52, 25],
  ]);
  p.put(57, 17, 57, 18, 'թ');
  door(54, 27, 55, 27, 'eiche');

  // ================================================================ Reisebüro, Telegrafenamt, Direktion (3)
  door(44, 5, 44, 6, 'halle', U);
  p.room(45, 2, 56, 8, 'Ի', U);
  many('թ', [
    [47, 5, 49, 5],
    [52, 5, 53, 5],
  ]);
  many('գ', [
    [45, 2, 46, 2],
    [56, 7, 56, 8],
  ]);
  p.put(50, 2, 51, 2, 'й');
  p.put(45, 8, 45, 8, 'ճ');
  p.put(55, 2, 56, 2, 'ը');
  p.flight(53, 9, 54, 10, 'n', H, 'Ժ', 2, 5);
  door(53, 11, 54, 11, 'eiche');
  door(57, 4, 57, 5, 'eiche', U);
  p.room(58, 1, 74, 8, 'Լ', U);
  many('դ', [[60, 5, 67, 5]]);
  many('կ', [
    [59, 1, 65, 1],
    [68, 1, 73, 1],
  ]);
  many('թ', [
    [61, 3, 62, 3],
    [65, 3, 66, 3],
    [71, 5, 72, 5],
  ]);
  p.put(58, 8, 59, 8, 'բ');
  p.flight(62, 9, 65, 10, 'n', H, 'Ե', 2, 5);
  stairs(76, 16, 78, 17, U);
  door(77, 15, 78, 15, 'halle', U);
  door(75, 4, 75, 5, 'eiche', U);
  p.room(76, 1, 90, 14, 'Խ', U);
  p.roof(79, 3, 87, 11, 7.5, T.E3_COFFER);
  p.roof(81, 5, 85, 9, 7.5, T.E3_DOME_SUN);
  // die Modellbahn: der ganze Bahnhof noch einmal, mit einer Bucht für den Fahrdienstleiter
  p.put(80, 4, 86, 9, 'ղ');
  p.box(82, 6, 84, 9, 'Խ');
  p.raise(82, 6, 84, 9, U);
  many('գ', [
    [76, 11, 76, 12],
    [90, 6, 90, 7],
  ]);
  many('թ', [
    [81, 12, 83, 12],
    [89, 1, 90, 1],
  ]);
  many('ճ', [
    [76, 1, 76, 1],
    [90, 14, 90, 14],
    [76, 14, 76, 14],
  ]);
  for (const x of [81, 82, 84, 85]) p.sash(x, 15, x, 15, 3, 4.75, 'e3glas');
  door(88, 15, 89, 15, 'halle', U);
  p.flight(88, 16, 89, 17, 'n', H, 'Հ', 2, 6);

  // ================================================================ Wartesaal erster Klasse, Gang, Fundbüro
  p.room(59, 11, 70, 25, 'Ե', H);
  p.roof(61, 13, 68, 23, 7.5, T.E3_COFFER);
  p.roof(63, 15, 66, 21, 7.5, T.E3_DOME_SUN);
  many('գ', [
    [59, 13, 59, 15],
    [59, 19, 59, 21],
    [70, 13, 70, 15],
    [70, 19, 70, 21],
    [63, 17, 66, 17],
    [63, 19, 66, 19],
    [60, 25, 61, 25],
    [68, 25, 69, 25],
  ]);
  p.put(63, 18, 66, 18, 'ճ');
  many('т', [
    [61, 14, 61, 14],
    [61, 20, 61, 20],
    [68, 14, 68, 14],
    [68, 20, 68, 20],
  ]);
  many('ճ', [
    [59, 11, 59, 11],
    [70, 11, 70, 11],
    [70, 25, 70, 25],
  ]);
  door(64, 26, 65, 26, 'halle');
  p.box(47, 27, 53, 27, 'X');
  p.box(56, 27, 70, 27, 'X');
  gap(64, 27, 65, 27, 'Գ', H, 1.75);
  p.room(47, 28, 70, 29, 'Գ', H);
  p.roof(47, 28, 70, 29, 5);
  p.put(59, 29, 60, 29, 'բ');
  p.put(49, 29, 49, 29, 'ճ');
  door(62, 30, 63, 30, 'eiche');
  p.room(57, 31, 70, 34, 'Ժ', H);
  many('զ', [
    [57, 31, 57, 33],
    [59, 33, 60, 33],
    [66, 31, 66, 32],
    [68, 33, 69, 33],
  ]);
  p.put(70, 31, 70, 31, 'я');

  // ================================================================ Buffet und Küche
  door(31, 5, 31, 6, 'halle', U);
  p.room(23, 2, 30, 10, 'Զ', U);
  p.room(12, 2, 20, 10, 'Զ', H);
  p.flight(21, 4, 22, 7, 'e', H, 'Զ', 2, 5.5);
  p.box(21, 2, 22, 3, 'X');
  p.box(21, 8, 22, 10, 'X');
  many('դ', [
    [14, 4, 19, 4],
    [14, 5, 14, 5],
  ]);
  p.put(17, 4, 18, 4, 'ե');
  many('т', [
    [13, 8, 13, 8],
    [17, 7, 17, 7],
    [19, 9, 19, 9],
    [25, 3, 25, 3],
    [28, 3, 28, 3],
    [25, 8, 25, 8],
    [28, 9, 28, 9],
  ]);
  many('գ', [
    [23, 10, 24, 10],
    [30, 9, 30, 10],
    [12, 10, 13, 10],
    [30, 2, 30, 3],
  ]);
  many('ճ', [
    [23, 2, 23, 2],
    [12, 7, 12, 7],
  ]);
  door(11, 5, 11, 6, 'schwing');
  p.room(2, 2, 10, 10, 'Ը', H);
  many('ķ', [
    [5, 4, 7, 4],
    [5, 5, 7, 5],
  ]);
  many('ǩ', [
    [2, 2, 4, 2],
    [4, 8, 7, 8],
    [2, 5, 2, 7],
  ]);
  many('ĸ', [
    [9, 2, 10, 2],
    [9, 10, 10, 10],
  ]);
  stairs(2, 12, 4, 13, H);
  door(3, 11, 4, 11, 'halle');
  // ================================================================ Wartesaal dritter Klasse, Waschraum
  door(15, 11, 16, 11, 'halle');
  gap(15, 12, 16, 12, 'Դ');
  p.room(7, 13, 24, 26, 'Դ', H);
  p.roof(10, 15, 21, 24, 6.25, T.E1_LAY);
  door(25, 19, 25, 20, 'halle');
  many('բ', [
    [10, 15, 13, 15],
    [18, 15, 21, 15],
    [10, 18, 13, 18],
    [18, 18, 21, 18],
    [10, 21, 13, 21],
    [18, 21, 21, 21],
    [10, 24, 13, 24],
    [18, 24, 21, 24],
    [7, 14, 7, 16],
    [7, 22, 7, 25],
  ]);
  many('я', [
    [14, 15, 14, 15],
    [21, 19, 21, 19],
    [10, 22, 10, 22],
  ]);
  p.put(24, 23, 24, 25, 'ը');
  p.put(24, 14, 24, 15, 'ճ');
  door(6, 18, 6, 19, 'eiche');
  p.room(2, 15, 5, 24, 'Զ', H);
  p.roof(2, 15, 5, 24, 4.75);
  many('ŵ', [
    [2, 15, 2, 17],
  ]);
  many('ų', [
    [2, 21, 2, 24],
    [4, 23, 4, 24],
  ]);
  // ================================================================ Gang nach Westen, Gepäckausgabe
  p.box(20, 27, 28, 27, 'X');
  p.room(8, 28, 28, 29, 'Գ', H);
  p.roof(8, 28, 28, 29, 5);
  door(13, 27, 14, 27, 'halle');
  p.put(23, 28, 24, 28, 'բ');
  p.put(20, 29, 20, 29, 'ճ');
  // im Westen ein Treppenhaus
  p.box(2, 27, 7, 30, 'X');
  stairs(3, 28, 6, 29, H);
  door(7, 28, 7, 29, 'halle');
  door(9, 30, 10, 30, 'schuppen');
  p.room(2, 31, 20, 38, 'Ը', H);
  many('զ', [
    [5, 32, 5, 36],
    [8, 33, 8, 38],
    [11, 31, 11, 35],
    [14, 33, 14, 38],
    [17, 31, 17, 35],
    [20, 31, 20, 33],
  ]);
  many('я', [
    [12, 31, 13, 31],
    [15, 38, 16, 38],
    [3, 38, 4, 38],
    [9, 38, 9, 38],
  ]);
  p.put(2, 32, 2, 36, 'է');
  p.put(18, 33, 19, 33, 'է');

  // ================================================================ Die Sperre: drei Gitter zwischen Säulen – dahinter Querhalle und Treppen
  for (const x of [34, 37, 40]) door(x, 32, x + 1, 32, 'sperre', H, 1.75);
  p.room(22, 33, 54, 45, 'Գ', H);
  p.roof(25, 35, 51, 43, 9, T.E3_COFFER);
  p.roof(27, 36, 49, 42, 9, T.E3_SKY);
  column([
    [27, 35],
    [33, 35],
    [43, 35],
    [49, 35],
    [27, 43],
    [33, 43],
    [43, 43],
    [49, 43],
  ]);
  // Brüstung über Gleis 2: hier sieht man den Zug
  p.room(22, 46, 54, 46, 'Գ', H);
  p.put(22, 46, 54, 46, 'ի');
  many('ա', [
    [29, 38, 31, 38],
    [29, 40, 31, 40],
    [29, 39, 29, 39],
    [45, 38, 47, 38],
    [45, 40, 47, 40],
    [47, 39, 47, 39],
  ]);
  many('բ', [
    [23, 33, 25, 33],
    [51, 33, 53, 33],
    [35, 44, 36, 44],
    [39, 44, 40, 44],
  ]);
  many('ճ', [
    [22, 33, 22, 33],
    [54, 33, 54, 33],
    [22, 45, 22, 45],
    [54, 45, 54, 45],
    [30, 39, 30, 39],
  ]);
  p.put(51, 43, 52, 44, 'B');
  p.put(24, 43, 24, 44, 'я');
  // ---- Schließfächer
  gap(21, 41, 21, 43, 'Գ');
  p.room(14, 40, 20, 45, 'Թ', H);
  many('ը', [
    [14, 40, 20, 40],
    [16, 42, 16, 43],
    [18, 43, 18, 45],
    [14, 45, 15, 45],
  ]);
  // ---- Treppe West
  gap(12, 41, 13, 43, 'Գ');
  p.room(2, 41, 11, 50, 'Գ', H);
  p.roof(4, 43, 9, 50, 7.5, T.E3_SKY_LIT);
  door(6, 39, 7, 39, 'sperre');
  p.box(2, 40, 11, 40, 'X');
  gap(6, 40, 7, 40, 'Գ');
  many('ճ', [
    [2, 41, 2, 41],
    [11, 46, 11, 46],
  ]);
  p.box(2, 47, 5, 51, 'X');
  stairs(2, 48, 4, 50, H);
  door(5, 48, 5, 49, 'halle');
  // ================================================================ Bahnsteighalle: Gleis 2, der Bahnsteig, der Zug
  p.room(14, 47, 60, 50, 'Տ', 0);
  p.box(14, 47, 60, 50, 'Ծ');
  p.raise(14, 47, 60, 50, 0);
  p.put(14, 47, 60, 50, 'ժ');
  p.roof(14, 47, 60, 48, 8, T.E3_VAULT);
  p.room(2, 53, 82, 59, 'Ծ', P1);
  p.room(14, 51, 60, 52, 'Ծ', P1);
  p.flight(6, 51, 11, 52, 'n', P1, 'Ծ', 1, 7);
  p.roof(2, 53, 12, 59, 7, T.E3_SHED_CEIL);
  p.roof(62, 53, 82, 59, 7, T.E3_SHED_CEIL);
  for (const x of [16, 22, 28, 34, 40, 46, 52, 58]) p.box(x, 54, x, 54, 'Ս');
  p.pave(14, 51, 60, 51, T.E3_EDGE_N);
  p.pave(2, 59, 82, 59, T.E3_EDGE_S);
  many('բ', [
    [18, 54, 20, 54],
    [30, 54, 32, 54],
    [42, 54, 44, 54],
    [54, 54, 56, 54],
    [65, 53, 67, 53],
  ]);
  many('ա', [
    [24, 53, 26, 53],
    [24, 55, 26, 55],
    [24, 54, 24, 54],
    [26, 54, 26, 54],
  ]);
  many('я', [
    [37, 54, 37, 54],
    [49, 55, 50, 55],
    [12, 54, 12, 54],
    [70, 55, 70, 55],
  ]);
  p.put(2, 53, 2, 54, 'մ');
  p.put(4, 53, 5, 53, 'մ');
  p.box(1, 56, 3, 59, 'X');
  stairs(1, 57, 2, 58, P1);
  door(3, 57, 3, 58, 'schuppen', P1);
  // ---- Umformerwerk, Treppe Ost
  door(55, 39, 55, 40, 'schuppen');
  p.room(56, 36, 70, 44, 'Ղ', H);
  many('հ', [
    [58, 37, 58, 38],
    [61, 37, 61, 38],
    [64, 37, 64, 38],
    [58, 42, 58, 43],
    [61, 42, 61, 43],
  ]);
  many('կ', [
    [66, 36, 69, 36],
    [70, 42, 70, 44],
  ]);
  p.put(56, 44, 57, 44, 'ṡ');
  p.put(67, 40, 68, 41, 'ṁ');
  door(65, 45, 66, 45, 'schuppen');
  p.room(62, 46, 70, 50, 'Գ', H);
  p.roof(62, 46, 70, 50, 5.5);
  p.flight(63, 51, 69, 52, 'n', P1, 'Ծ', 1, 5.5);
  p.put(62, 46, 63, 46, 'ը');
  p.put(70, 48, 70, 49, 'ճ');
  // ---- Werkstatt: die alte Lok, daneben die Grube
  door(71, 28, 71, 29, 'sperre');
  door(71, 38, 71, 39, 'schuppen');
  p.room(72, 18, 90, 44, 'Հ', H);
  p.room(72, 16, 75, 17, 'Հ', H);
  p.room(90, 16, 90, 17, 'Հ', H);
  p.box(75, 16, 79, 18, 'X');
  stairs(76, 16, 78, 17, U);
  p.box(87, 16, 87, 17, 'X');
  p.box(80, 16, 86, 17, 'X');
  p.room(80, 16, 86, 17, 'Հ', H);
  p.put(80, 16, 86, 16, 'լ');
  p.put(75, 22, 77, 23, 'ծ');
  p.put(75, 24, 77, 32, 'խ');
  // Grube: von beiden Enden steigt man hinein
  p.room(82, 24, 84, 35, 'Ձ', P1);
  p.flight(82, 22, 84, 23, 'n', P1, 'Ձ', 1, 8);
  p.flight(82, 36, 84, 37, 's', P1, 'Ձ', 1, 8);
  many('ծ', [
    [86, 27, 87, 28],
    [86, 31, 87, 32],
  ]);
  many('լ', [
    [90, 20, 90, 25],
    [72, 34, 72, 36],
    [76, 44, 80, 44],
  ]);
  many('մ', [[88, 43, 89, 43]]);
  many('զ', [
    [79, 38, 81, 38],
    [86, 39, 88, 39],
    [72, 20, 72, 24],
  ]);
  p.put(74, 40, 75, 41, 'ṃ');
  stairs(88, 46, 90, 47, H);
  door(88, 45, 89, 45, 'schuppen');
  // ---- Stellwerk (3), hoch über dem Ende des Bahnsteigs
  p.room(72, 47, 82, 51, 'Ճ', U);
  for (let x = 73; x <= 78; x++) p.sash(x, 52, x, 52, 3, 4.75, 'e3glas');
  p.sash(71, 48, 71, 49, 3, 4.75, 'e3glas');
  p.flight(80, 52, 82, 55, 'n', P1, 'Ծ', 1, 7);
  p.box(79, 52, 79, 55, 'X');
  p.put(73, 51, 78, 51, 'ձ');
  p.put(72, 47, 73, 47, 'թ');
  p.put(76, 47, 77, 47, 'ը');
  p.put(82, 47, 82, 47, 'գ');

  // ================================================================ Der Zug (1): von Westen Packwagen, dritte Klasse, Abteile, Speisewagen, Salon
  p.box(1, 60, 83, 66, 'Վ');
  const car = (x0: number, x1: number, ch: string): void => p.room(x0, 61, x1, 65, ch, P1);
  car(3, 15, 'Յ');
  car(17, 18, 'Ն');
  car(20, 32, 'Շ');
  car(34, 35, 'Ն');
  p.room(37, 61, 50, 62, 'Ո', P1);
  car(52, 53, 'Ն');
  car(55, 67, 'Պ');
  car(69, 70, 'Ն');
  car(72, 82, 'Ջ');
  // zwischen den Wagen: eine Pendeltür, dahinter der Übergang; in der Wand gegenüber dem Einstieg die Leiter aufs Dach
  for (const x of [16, 33, 54, 71]) door(x, 62, x, 63, 'abteil', P1);
  for (const x of [19, 68]) gap(x, 62, x, 63, 'Ն', P1, 1.5);
  gap(36, 61, 36, 62, 'Ն', P1, 1.5);
  gap(51, 61, 51, 62, 'Ն', P1, 1.5);
  for (const x of [17, 34, 52, 69]) {
    p.room(x, 65, x + 1, 65, 's', P1);
    p.roof(x, 65, x + 1, 65, 3);
  }
  p.room(3, 61, 3, 65, 's', P1);
  p.roof(3, 61, 3, 65, 3.5);
  // Einstiege
  for (const x of [13, 34, 52, 69]) door(x, 60, x + 1, 60, 'wagen', P1, CAR_PANE - 1);
  // ---- Packwagen
  many('մ', [
    [5, 61, 6, 61],
    [5, 65, 7, 65],
    [11, 65, 12, 65],
  ]);
  many('զ', [
    [8, 61, 10, 61],
    [9, 64, 9, 65],
  ]);
  p.put(15, 65, 15, 65, 'я');
  // ---- dritte Klasse: Bänke Rücken an Rücken, der Gang in der Mitte
  for (const x of [21, 24, 28, 31]) {
    p.put(x, 61, x, 61, 'յ');
    p.put(x, 64, x, 65, 'յ');
  }
  p.put(26, 61, 26, 61, 'ն');
  p.put(26, 64, 26, 65, 'ն');
  // ---- Abteile: Türen auf den Gang, gegenüber je zwei Bänke
  for (const [a, b, m] of [
    [37, 39, 38],
    [41, 43, 42],
    [45, 47, 46],
    [49, 50, 49],
  ]) {
    p.room(a, 64, b, 65, 'Չ', P1);
    gap(m, 63, m, 63, 'Չ', P1, 1.5);
    if (b - a === 2) many('շ', [
      [a, 64, a, 65],
      [b, 64, b, 65],
    ]);
  }
  p.put(50, 65, 50, 65, 'ŵ');
  // ---- Speisewagen, in seinem Osten die Bordküche
  for (const x of [56, 59, 62]) {
    p.put(x, 61, x, 61, 'ո');
    p.put(x, 64, x, 65, 'ո');
  }
  p.put(64, 65, 67, 65, 'չ');
  p.put(65, 61, 65, 61, 'չ');
  p.put(66, 61, 67, 62, 'B');
  // ---- Salon
  many('պ', [
    [73, 65, 75, 65],
    [78, 65, 80, 65],
    [73, 61, 74, 61],
  ]);
  p.put(77, 61, 81, 61, 'ջ');
  p.put(76, 65, 76, 65, 'т');
  p.put(82, 65, 82, 65, 'ճ');
  // ---- Fenster: der Packwagen und der Salon haben zum Bahnsteig keine
  for (const z of [60, 66]) {
    p.pane3(21, 25, z);
    p.pane3(27, 31, z);
    p.pane3(56, 57, z);
    p.pane3(59, 60, z);
    p.pane3(62, 63, z);
  }
  p.pane3(38, 41, 60);
  p.pane3(44, 48, 60);
  for (const [a, b] of [
    [37, 39],
    [41, 43],
    [45, 47],
    [73, 75],
    [77, 81],
  ]) p.pane3(a, b, 66);
  // ================================================================ Endstation: Marmor, Gold, und oben der Aufzug
  // (die Wand zum Zug reicht hinauf bis an die Decke: über das Dach hinweg soll niemand hineinsehen)
  p.box(83, 60, 83, 66, 'X');
  door(83, 62, 83, 63, 'abteil', P1);
  p.room(84, 53, 90, 66, 'Ռ', P1);
  p.roof(85, 55, 89, 65, 8.75, T.E3_END_CEIL);
  p.flight(85, 54, 89, 55, 'n', P1, 'Ռ', 1, 8);
  p.room(84, 51, 90, 53, 'Ռ', H);
  p.box(84, 54, 84, 55, 'X');
  p.box(90, 54, 90, 55, 'X');
  door(86, 50, 87, 50, 'gold');
  p.room(86, 48, 87, 49, 'l', H);
  p.roof(86, 48, 87, 49, 3.5);
  // ---- Sims und Brüstung
  p.box(0, 67, W - 1, 69, 'ռ');
  p.box(0, 70, W - 1, 70, 'ս');

  walls(p);
  light(p);
  return p;
}

/** Einzelne Wandfelder: Leuchten, die Tunnel an beiden Enden der Halle */
function walls(p: RailPlan): void {
  const lamp = (k: number, from: 's' | 'n' | 'e' | 'w', at: [number, number][]): void => at.forEach(([x, z]) => p.field(x, z, from, k, T.E3_HALL_SCONCE));
  const along = (z: number, ...xs: number[]): [number, number][] => xs.map((x) => [x, z]);
  const up = (x: number, ...zs: number[]): [number, number][] => zs.map((z) => [x, z]);
  lamp(1, 'e', up(25, 17, 22));
  lamp(1, 's', [...along(3, 32, 36, 39, 43), ...along(27, 18, 26, 50, 58, 68), ...along(32, 26, 30, 46, 50)]);
  lamp(1, 'n', along(30, 15, 24, 52, 67));
  lamp(1, 'e', up(21, 36));
  lamp(1, 'w', up(55, 36, 43));
  lamp(1, 'e', up(1, 43, 45));
  for (const [x, from] of [
    [13, 'e'],
    [61, 'w'],
  ] as const) {
    for (let z = 47; z <= 50; z++) {
      for (let k = 0; k < 4; k++) p.field(x, z, from, k, T.E3_TUNNEL);
      p.field(x, z, from, 4, T.E3_PORTAL_UP);
      p.field(x, z, from, 5, T.E3_PORTAL);
    }
  }
}

/** Alles, was immer gleich brennt */
function light(p: RailPlan): void {
  const G = (x: number, y: number, z: number, r: number, c: RGB, k = 1): void => p.glow(x, y, z, r, c, k);
  /** Deckenleuchten an diesen Orten */
  const lamps = (c: RGB, r: number, k: number, at: [number, number][]): void => {
    for (const [x, z] of at) if (!'XШՍՎ'.includes(p.floor(x, z))) p.down(x, z, c, r, k);
  };
  const row = (z: number, ...xs: number[]): [number, number][] => xs.map((x) => [x, z]);

  // ---- Ankunft
  G(38, 4.1, 2, 3, LAMP, 0.6);
  lamps(PEARL, 6, 0.42, row(5, 34, 38, 42));
  // ---- Schalterhalle: die Kuppel strahlt hinab, ringsum warmes Licht
  G(CX, 8, CZ, 15, PEARL, 0.34);
  for (const [dx, dz] of [
    [-5, -5],
    [5, -5],
    [-5, 5],
    [5, 5],
  ]) G(CX + dx, 7.4, CZ + dz, 10, JADE, 0.15);
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * 0.7854;
    G(CX + Math.cos(a) * 9.8, 5.2, CZ + Math.sin(a) * 9.8, 6.4, PEARL, 0.32);
  }
  G(CX, 4.6, CZ + 1.6, 4, LAMP, 0.3);
  G(CX, 4.6, CZ - 1.6, 4, LAMP, 0.3);
  // ---- Kassenraum, Reisebüro, Telegrafenamt, Direktion
  lamps(PEARL, 6, 0.5, [
    [53, 14],
    [53, 18],
    [53, 23],
    [54, 25],
  ]);
  for (const z of [15.5, 18.5, 21.5]) G(51.4, 2.9, z, 2.8, LAMP, 0.4);
  lamps(PEARL, 6.4, 0.52, [...row(3, 47, 52, 55), ...row(7, 48, 53)]);
  G(53.9, 4.4, 9.8, 4, LAMP, 0.4);
  lamps(COOL, 6.4, 0.46, [...row(3, 60, 65, 70, 73), ...row(7, 61, 66, 71)]);
  for (const x of [61.5, 65.5, 71.5]) G(x, 3.9, x > 70 ? 5.4 : 3.4, 2.6, JADE, 0.4);
  G(83.5, 6.9, 7.5, 9, PEARL, 0.6);
  lamps(LAMP, 5.4, 0.46, [
    [78, 3],
    [89, 4],
    [78, 11],
    [89, 11],
    [83, 13],
  ]);
  // ---- Wartesaal erster Klasse, Gang, Fundbüro
  G(65, 6.9, 14.5, 8, PEARL, 0.4);
  G(65, 6.9, 21.5, 8, PEARL, 0.4);
  for (const [x, z] of [
    [61.5, 14.5],
    [61.5, 20.5],
    [68.5, 14.5],
    [68.5, 20.5],
  ]) G(x, 3.1, z, 3.4, LAMP, 0.42);
  G(64, 4.6, 10, 4.4, LAMP, 0.45);
  lamps(PEARL, 5.6, 0.44, [...row(28, 48, 53, 58, 64, 69), ...row(28, 10, 15, 21, 26)]);
  lamps(LAMP, 5.6, 0.46, [
    [61, 32],
    [65, 33],
    [69, 32],
  ]);
  // ---- Buffet, Küche, Wartesaal dritter Klasse, Waschraum
  lamps(PEARL, 6.2, 0.5, [...row(3, 25, 28), ...row(8, 25, 29), ...row(3, 14, 18), ...row(8, 14, 18)]);
  G(18, 3.1, 4.5, 3, AMBER, 0.6);
  G(16.5, 3.6, 3.4, 4, LAMP, 0.35);
  lamps(COOL, 6, 0.46, [
    [4, 4],
    [8, 4],
    [4, 8],
    [8, 8],
  ]);
  lamps(PEARL, 7.4, 0.46, [
    [9, 14],
    [15, 14],
    [22, 14],
    [9, 20],
    [22, 20],
    [9, 25],
    [15, 25],
    [22, 25],
  ]);
  G(15.5, 5.8, 19.5, 9, JADE, 0.3);
  lamps(COOL, 4.6, 0.5, [
    [3, 16],
    [4, 20],
  ]);
  // ---- Gepäck, Schließfächer
  lamps(LAMP, 6.4, 0.6, [
    [3, 33],
    [7, 32],
    [9, 36],
    [13, 33],
    [12, 37],
    [16, 34],
    [19, 32],
    [19, 36],
  ]);
  lamps(PEARL, 5, 0.6, [
    [15, 42],
    [19, 42],
    [16, 44],
    [20, 44],
  ]);
  // ---- Querhalle
  for (const x of [28, 38, 48]) G(x, 8, 39, 11, JADE, 0.26);
  lamps(PEARL, 8, 0.42, [...row(34, 24, 30, 38, 46, 52), ...row(44, 24, 30, 38, 46, 52), ...row(39, 23, 53)]);
  G(30.4, 3.7, 39.4, 4, LAMP, 0.5);
  G(46.6, 3.7, 39.4, 4, LAMP, 0.5);
  // ---- Treppen West und Ost
  for (const z of [44, 49]) G(7.5, 6.6, z, 8, JADE, 0.42);
  lamps(PEARL, 6.4, 0.55, row(48, 64, 68));
  // ---- Bahnsteighalle: Lampen in den Bindern, Laternen auf dem Bahnsteig
  for (const x of [20, 32, 44, 56]) lamps(PEARL, 11, 0.42, [
    [x, 53],
  ]);
  for (const x of [26, 38, 50]) lamps(COOL, 11, 0.24, [[x, 49]]);
  for (const x of [16.5, 28.5, 40.5, 52.5]) G(x, 4.2, 55.6, 6, LAMP, 0.42);
  lamps(PEARL, 7, 0.5, [...row(56, 5, 9, 65, 71, 77)]);
  // (auf Höhe der Wagen etwas mehr: Blech und Messing sollen glänzen)
  for (const x of [18, 30, 43, 58, 72]) G(x, 3.4, 58.2, 5.4, PEARL, 0.24);
  // ---- Umformerwerk: Quecksilberdampf; Werkstatt; Stellwerk
  lamps(COOL, 6.4, 0.36, [
    [60, 40],
    [66, 38],
    [68, 43],
  ]);
  for (const [x, z] of [
    [58.5, 38],
    [61.5, 38],
    [64.5, 38],
    [58.5, 43],
    [61.5, 43],
  ]) G(x, 3.6, z, 4.2, MERC, 0.4);
  lamps(PEARL, 9.6, 0.52, [
    [74, 20],
    [80, 20],
    [88, 21],
    [80, 27],
    [88, 30],
    [74, 35],
    [80, 34],
    [88, 37],
    [77, 42],
    [84, 41],
  ]);
  for (const z of [25.5, 30, 34.5]) G(83.5, 1.9, z, 3.4, AMBER, 0.45);
  G(83, 3.4, 16.8, 4.4, LAMP, 0.5);
  lamps(PEARL, 6, 0.36, [
    [74, 49],
    [79, 49],
  ]);
  G(75.5, 4.1, 50.6, 3.6, GREEN, 0.2);
  G(81.4, 4.6, 53, 4.6, PEARL, 0.36);
  // ---- Der Zug
  lamps(LAMP, 5, 0.62, row(63, 5, 9, 13));
  for (const x of [18, 35, 53, 70]) G(x, 2.8, 62.6, 3.6, LAMP, 0.6);
  lamps(PEARL, 5, 0.5, row(63, 22, 26, 30));
  lamps(LAMP, 4.6, 0.58, row(61, 38, 42, 46, 50));
  lamps(LAMP, 3.4, 0.62, row(64, 38, 42, 46, 49));
  lamps(PEARL, 5.2, 0.34, row(63, 57, 61, 65));
  for (const x of [56.5, 59.5, 62.5]) {
    G(x, 2, 61.4, 2.2, LAMP, 0.24);
    G(x, 2, 65.2, 2.2, LAMP, 0.24);
  }
  lamps(PEARL, 5.4, 0.38, row(63, 74, 77, 80));
  // ---- Endstation
  G(87, 7.6, 60, 12, PEARL, 0.5);
  for (const [x, z] of [
    [85, 65],
    [89, 65],
    [85, 58],
    [89, 58],
  ]) G(x, 3.6, z, 5, LAMP, 0.4);
  G(87, 5.4, 52.6, 6, LAMP, 0.6);
  G(87, 3.1, 49, 3, LAMP, 0.6);
  // ---- Treppenhäuser
  for (const [x, y, z] of [
    [34.5, 4.5, 2],
    [3.5, 3.5, 13],
    [5, 3.5, 29],
    [77.5, 4.5, 17],
    [3.5, 3.5, 49.5],
    [2, 2.5, 58],
    [89.5, 3.5, 47],
  ]) G(x, y, z, 4, AMBER, 0.6);
}

const P3 = plan();

export const ETAGE3: ArenaDef = checkFloor(P3, {
  id: 'turm3',
  name: 'HOCHBAHNHOF',
  where: 'IM HOCHBAHNHOF',
  unlockWave: 0,
  cells: P3.cells(),
  map: P3.map,
  heights: P3.heights,
  lintelTex: T.E3_JAMB,
  capTex: T.E3_RAIL_TOP,
  rimTex: T.E3_ASHLAR_UP,
  bankTex: T.E3_ASHLAR_UP,
  stacked: true,
  readable: true,
  flanks: false,
  doorSlide: true,
  doorCol: (x, z) => P3.doorCol(x, z),
  doorLook: (x, z) => P3.doorLook(x, z),
  lightReach: 24,
  lightBudget: 30,
  mirrors: [
    { y: 3, x0: 31.5, z0: 3.5, x1: 44.5, z1: 8, k: 0.8 },
    { y: 2, x0: 25.5, z0: 8, x1: 50.5, z1: 32.5, k: 0.85 },
    { y: 2, x0: 21.5, z0: 32.5, x1: 55.5, z1: 46.9, k: 0.85 },
    { y: 1, x0: 1.5, z0: 51, x1: 83, z1: 60, k: 0.7 },
    { y: 1, x0: 71.5, z0: 60.5, x1: 83.4, z1: 66, k: 0.8 },
    { y: 1, x0: 83.4, z0: 55, x1: 91, z1: 67, k: 0.9 },
    { y: 2, x0: 83.4, z0: 50, x1: 91, z1: 54.4, k: 0.9 },
  ],
  fixed: () => P3.fixed,
  start: { x: 38, z: 1.9, yaw: Math.PI / 2 },
  altar: { x: 46, z: 26 },
  tip: 'HINTER DER SPERRE WARTET DER ZUG - ERST MUSS DER EMPFANG FREI SEIN',
  tipCol: [1, 0.84, 0.5],
  musicKey: 3,
  theme: {
    ...TOWER_THEME,
    fog: [0.055, 0.06, 0.062],
    fogDensity: 0.007,
    ambient: [0.4, 0.39, 0.37],
    moonCol: [0.12, 0.14, 0.2],
    glow: [0, 0, 0],
  },
  tower: {
    no: 3,
    waves: [
      {
        grade: 3,
        plan: { cost: 26, rate: 0.58, room: 0.5, shape: 'steady' },
        cast: [
          { type: 'thug', weight: 5, max: 7 },
          { type: 'gunner', weight: 3, max: 4 },
          { type: 'merc', weight: 0.8, max: 1 },
          { type: 'trooper', weight: 0.8, max: 1 },
        ],
      },
      {
        grade: 4,
        plan: { cost: 32, rate: 0.62, room: 0.55, shape: 'surges' },
        cast: [
          { type: 'thug', weight: 5, max: 8 },
          { type: 'gunner', weight: 3, max: 4 },
          { type: 'merc', weight: 1.3, max: 2 },
          { type: 'trooper', weight: 1.2, max: 2 },
          { type: 'heavy', weight: 0.6, max: 1 },
        ],
        tip: 'DIE SPERRE IST OFFEN - HINUNTER ZU DEN GLEISEN',
        depot: { x: 52, z: 44 },
      },
      {
        grade: 4,
        plan: { cost: 26, rate: 0.6, room: 0.4, shape: 'swell' },
        cast: [
          { type: 'thug', weight: 5, max: 6 },
          { type: 'gunner', weight: 2.4, max: 3 },
          { type: 'merc', weight: 1.2, max: 1 },
          { type: 'trooper', weight: 1.2, max: 2 },
          { type: 'heavy', weight: 0.6, max: 1 },
        ],
        tip: 'LETZTE WELLE - SIE SIND MIT AN BORD',
        depot: { x: 67, z: 62 },
      },
    ],
    posts: [
      { type: 'thug', x: 34, z: 14.4 },
      { type: 'gunner', x: 42.4, z: 23.4 },
      { type: 'thug', x: 29, z: 27.6 },
      { type: 'trooper', x: 46.6, z: 28.6 },
      { type: 'thug', x: 27, z: 6 },
      { type: 'gunner', x: 16, z: 8.4 },
      { type: 'thug', x: 8.4, z: 6.4 },
      { type: 'thug', x: 15.4, z: 20 },
      { type: 'gunner', x: 22.4, z: 22.4 },
      { type: 'thug', x: 50.4, z: 7 },
      { type: 'gunner', x: 69, z: 3.6 },
      { type: 'merc', x: 78.4, z: 8 },
      { type: 'thug', x: 65, z: 23 },
      { type: 'thug', x: 54, z: 28.8 },
      { type: 'thug', x: 53.6, z: 17 },
    ],
    entries: [
      { x: 34.5, z: 2 },
      { x: 3.5, z: 13 },
      { x: 5, z: 29 },
      { x: 77.5, z: 17 },
      { x: 3.5, z: 49.5 },
      { x: 2, z: 58 },
      { x: 89.5, z: 47 },
      { x: 3.5, z: 63.5 },
      { x: 18, z: 65.5 },
      { x: 35, z: 65.5 },
      { x: 53, z: 65.5 },
      { x: 70, z: 65.5 },
    ],
    locks: [
      { name: 'FUNDBÜRO', doors: [{ x: 63, z: 30.5 }], kills: 18, gift: { x: 64, z: 32.6 } },
      {
        name: 'SPERRE',
        doors: [
          { x: 35, z: 32.5 },
          { x: 38, z: 32.5 },
          { x: 41, z: 32.5 },
          { x: 7, z: 39.5 },
          { x: 71.5, z: 29 },
          { x: 89, z: 15.5 },
        ],
        wave: 1,
        posts: [
          { type: 'thug', x: 38.4, z: 40 },
          { type: 'gunner', x: 27, z: 41 },
          { type: 'thug', x: 50, z: 37 },
          { type: 'thug', x: 7, z: 46 },
          { type: 'gunner', x: 22, z: 56.6 },
          { type: 'thug', x: 34, z: 57 },
          { type: 'merc', x: 47, z: 56.8 },
          { type: 'trooper', x: 66, z: 40 },
          { type: 'thug', x: 80, z: 24 },
          { type: 'gunner', x: 78, z: 36 },
          { type: 'thug', x: 74, z: 57 },
          { type: 'trooper', x: 77, z: 49.4 },
        ],
      },
      {
        name: 'ZUG',
        doors: [
          { x: 14, z: 60.5 },
          { x: 35, z: 60.5 },
          { x: 53, z: 60.5 },
          { x: 70, z: 60.5 },
        ],
        train: {
          after: 2,
          x: 75.5,
          z: 50,
          time: 5,
          raid: ['thug', 'gunner', 'thug', 'trooper'],
          lever: { x: 75.5, y: 3.5, z: 51.4 },
          car: { x0: 3, z0: 61, x1: 82, z1: 65 },
          seat: { x: 60.5, z: 63 },
          out: { x: 83.5, z: 63 },
          blinds: { z: 60.94, y0: 1.5, y1: CAR_PANE, x: P3.windows },
        },
        posts: [
          { type: 'thug', x: 26, z: 63 },
          { type: 'gunner', x: 44, z: 62 },
          { type: 'thug', x: 12, z: 63 },
          { type: 'merc', x: 78, z: 63.4 },
        ],
      },
    ],
    arrive: { x: 38, z: 2 },
    exit: { x: 87, z: 49, r: 1 },
    view: { x: CX, z: CZ },
  },
  lights: () => {
    const L: LightDef[] = [];
    shine(L, 68.5, 3, 37.2, 3, RED, 0.35, 'blink');
    return L;
  },
  props: () => scenery(),
});

/** Die Kulisse, Raum für Raum */
function scenery(): PropDef[] {
  const R: PropDef[] = P3.props.map((q) => ({ ...q }));
  type At = [number, number];
  type Side = 'n' | 's' | 'w' | 'e';
  const one = (sprite: string, x: number, y: number, z: number, w: number, o: Partial<PropDef> = {}): void => void R.push({ sprite, x, y, z, w, ...o });
  const all = (sprite: string, y: number, w: number, at: At[], o: Partial<PropDef> = {}): void => at.forEach(([x, z], i) => one(sprite, x, y, z, w, { phase: i * 1.3, ...o }));
  const wallAt = (sprite: string, x: number, y: number, z: number, w: number, from: Side, o: Partial<PropDef> = {}): void => onWall(R, sprite, x, y, z, w, from, o);
  /** Schild über einer Tür; von hinten steht darauf `back` – sonst dasselbe, damit es nicht in Spiegelschrift hängt */
  const label = (id: string, x: number, y: number, z: number, w: number, from: Side, back = id): void => wallAt('e3s' + id, x, y, z, w, from, { glow: 0.35, back: 'e3s' + back });
  /** Dinge auf Tischen: einen halben Schritt über dem Boden `base` */
  const desk = (base: number, list: [string, number, number, number, Partial<PropDef>?][]): void => {
    for (const [s, x, z, w, o] of list) one(s, x, base + 0.5, z, w, o);
  };
  const role = (r: PropDef['role'], sprite: string, x: number, y: number, z: number, w: number, o: Partial<PropDef> = {}): void => one(sprite, x, y, z, w, { role: r, phase: x + z, ...o });
  const HANG = { hang: true, glow: 0.55 };
  const FAR = { far: true };
  const LIT = { glow: 0.7 };
  const SOFTLY = { glow: 0.12 };
  const PALE: Partial<PropDef> = { tint: [0.62, 0.6, 0.58] };
  const CLOCK = { frames: 8, rate: 1 };
  /** Poster in einer Reihe */
  const ads = (from: Side, y: number, w: number, at: At[]): void => at.forEach(([x, z], i) => wallAt('e3reklame' + ((i * 3 + Math.floor(x)) & 3), x, y, z, w, from));

  // ================================================================ Ankunft
  all('e3kugel', 5.5, 0.6, [
    [34, 5.5],
    [42, 5.5],
  ], HANG);
  label('halle', 38, 4.95, 7.5, 2.2, 'n', 'aufzug');
  desk(3, [
    ['e0farn', 32.6, 7.5, 0.9],
    ['e0farn2', 43.4, 7.5, 0.9],
  ]);
  one('e3prospekte', 32.4, 3, 4.5, 0.7);
  one('e0palme1', 43.5, 3, 4.5, 1.7);
  one('e1steh', 40, 3, 4.4, 0.6, SOFTLY);
  ads('s', 3.35, 0.8, [
    [40.6, 4],
    [42.4, 4],
  ]);
  wallAt('e3plan', 35.6, 3.4, 4, 0.76, 's');
  label('buffet', 32, 4.62, 6, 1.1, 'e');
  label('reise', 44, 4.62, 6, 1.4, 'w');

  // ================================================================ Schalterhalle
  one('e3krone', CX, 8.9, 14, 3, { ...HANG, ...FAR });
  one('e3krone', CX, 8.9, 26, 3, { ...HANG, ...FAR });
  one('e3uhr', CX, 3, CZ, 1.75, { ...CLOCK, glow: 0.3, ...FAR });
  wallAt('e3nauskunft', CX, 2.62, 21.98, 1.4, 's', { glow: 0.9, back: 'e3nauskunft' });
  desk(2, [
    ['e3lampe', 36.5, 19.5, 0.45, LIT],
    ['e0telefon', 39.5, 19.4, 0.36],
    ['e0glocke', 37.4, 21.5, 0.26],
    ['e0schreib', 38.6, 18.4, 0.46],
    ['e0palme0', 29.5, 13.5, 1.9],
    ['e0palme1', 46.5, 13.5, 1.9],
    ['e0monstera', 34.5, 13.5, 1],
    ['e0farn', 41.5, 13.5, 1],
    ['e0palme0', 34.5, 26.5, 1.7],
    ['e0monstera', 41.5, 26.5, 1],
    ['e0koffer0', 32.5, 24.5, 0.6],
    ['e0koffer1', 43.5, 16.5, 0.55],
  ]);
  one('e0koffer2', 30.5, 2, 21.6, 0.55);
  one('e3karre', 45.8, 2, 22.4, 1.5);
  one('e3automat', 47.4, 2, 26.4, 0.8, SOFTLY);
  one('e3automat', 48.4, 2, 25.4, 0.8, SOFTLY);
  one('e2wagen', 29.6, 2, 24.4, 1.05);
  // über der Sperre: die Abfahrtstafel, darüber der Name
  wallAt('e3tafel', CX, 4.35, 32, 6.4, 'n', FAR);
  role('klapptafel', '', CX, 4.35, 31.9, 6.4);
  wallAt('e3nbahn', CX, 6.8, 32, 5, 'n', { glow: 0.95, ...FAR });
  label('sperre', CX, 3.86, 32, 2, 'n');
  // Schalter
  for (const z of [16, 19, 22]) label('kasse', 50, 3.8, z, 1.3, 'w');
  for (const z of [15.5, 16.5, 18.5, 19.5, 21.5, 22.5]) one(z % 2 < 1 ? 'e3lampe' : 'e0kasse', 51.5, 2.5, z, 0.42, z % 2 < 1 ? LIT : {});
  all('e0kordel', 2, 0.4, [
    [48.2, 17.6],
    [47, 17.6],
    [48.2, 20.6],
    [47, 20.6],
  ]);
  wallAt('e3bild', 26, 3.6, 20, 3.4, 'e', FAR);
  label('warte3', 26, 3.56, 20, 1.9, 'e');
  // ---- Kassenraum
  all('e1stuhl0', 2, 0.6, [
    [52.6, 16],
    [52.6, 19],
    [52.6, 22],
    [54.4, 21],
  ]);
  desk(2, [
    ['e0schreib', 55.6, 20.5, 0.5],
    ['e1akten0', 56.5, 21.4, 0.5],
    ['e3lampe', 56.5, 20.4, 0.42, LIT],
    ['e0kasse', 57.5, 17.5, 0.5],
    ['e1akten1', 57.5, 18.5, 0.5],
  ]);
  wallAt('e3wanduhr', 54, 3.6, 27, 0.8, 'n', CLOCK);

  // ================================================================ Reisebüro, Telegrafenamt, Direktion
  one('e0globus', 50.9, 4, 2.5, 0.95);
  wallAt('e3bild', 52.8, 3.9, 2, 2.6, 's');
  desk(3, [
    ['e3lampe', 47.5, 5.5, 0.42, LIT],
    ['e0telefon', 49.5, 5.4, 0.36],
    ['e0schreib', 48.5, 5.6, 0.46],
    ['e3lampe', 52.5, 5.5, 0.42, LIT],
    ['e1akten1', 53.5, 5.5, 0.46],
    ['e0monstera', 45.5, 8.5, 1.1],
  ]);
  all('e1stuhl1', 3, 0.6, [
    [47.6, 6.6],
    [49.2, 6.7],
    [52.8, 6.6],
    [48.4, 4.2],
    [53, 4.2],
  ]);
  one('e3prospekte', 53.6, 3, 2.4, 0.7);
  one('e3prospekte', 54.4, 3, 2.4, 0.7);
  one('e0koffer0', 47.4, 3, 2.6, 0.6);
  label('telegraf', 57, 4.62, 5, 1.7, 'w');
  desk(3, [
    ['e3morse', 60.6, 5.5, 0.6],
    ['e3lampe', 61.6, 5.4, 0.42, LIT],
    ['e3morse', 63.5, 5.5, 0.6],
    ['e1ticker', 65.4, 5.5, 0.6],
    ['e3morse', 67.4, 5.5, 0.6],
    ['e3lampe', 61.5, 3.5, 0.42, LIT],
    ['e0schreib', 62.5, 3.5, 0.46],
    ['e3lampe', 65.5, 3.5, 0.42, LIT],
    ['e1ticker', 66.5, 3.5, 0.6],
    ['e3lampe', 71.5, 5.5, 0.42, LIT],
    ['e1akten0', 72.5, 5.5, 0.46],
  ]);
  all('e1stuhl0', 3, 0.6, [
    [61.6, 2.6],
    [65.6, 2.6],
    [71.6, 6.7],
    [72.6, 4.2],
  ]);
  wallAt('e3wanduhr', 67, 4.4, 1, 0.8, 's', CLOCK);
  label('direktion', 75, 4.62, 5, 2, 'w');
  label('warte1', 64, 4.9, 9.1, 2.2, 'n');
  role('modellbahn', '', 83.5, 3.52, 7, 3.05);
  role('modellbahn', '', 83.5, 3.52, 7, 3.05, { phase: 90.5 + 3.1, rate: -1 });
  one('e3krone', 83.5, 7.4, 7.5, 2.4, { ...HANG, ...FAR });
  desk(3, [
    ['e3lampe', 81.5, 12.5, 0.42, LIT],
    ['e0telefon', 82.6, 12.4, 0.36],
    ['e1akten0', 83.5, 12.5, 0.5],
    ['e0palme1', 76.5, 1.5, 1.8],
    ['e0palme0', 90.5, 14.5, 1.8],
    ['e0monstera', 76.5, 14.5, 1.1],
    ['e1bueste', 90.5, 1.5, 0.6],
  ]);
  one('e1lehne', 82.6, 3, 13.6, 0.8);
  wallAt('e3bild', 83.5, 3.9, 1, 3.6, 's', FAR);
  wallAt('e3wanduhr', 88, 4.6, 1, 0.9, 's', CLOCK);
  label('werk', 89, 4.62, 15, 1.4, 'n');

  // ================================================================ Wartesaal erster Klasse, Gang, Fundbüro
  all('e3krone', 7.4, 2.4, [
    [65, 14.5],
    [65, 21.5],
  ], { ...HANG, ...FAR });
  desk(2, [
    ['e3tischlampe', 61.5, 14.5, 0.5, LIT],
    ['e3tischlampe', 61.5, 20.5, 0.5, LIT],
    ['e3tischlampe', 68.5, 14.5, 0.5, LIT],
    ['e3tischlampe', 68.5, 20.5, 0.5, LIT],
    ['e0farn', 63.5, 18.5, 0.9],
    ['e0monstera', 65, 18.5, 1],
    ['e0farn2', 66.5, 18.5, 0.9],
    ['e0palme0', 59.5, 11.5, 1.9],
    ['e0palme1', 70.5, 11.5, 1.9],
    ['e0palme0', 70.5, 25.5, 1.8],
  ]);
  wallAt('e3bild', 71, 3.2, 17.5, 3.2, 'w', FAR);
  wallAt('e1spiegel', 59, 3, 17.5, 1.6, 'e');
  wallAt('e3wanduhr', 65, 4, 26, 0.9, 'n', CLOCK);
  one('e0zeitung', 60.6, 2, 16.4, 0.5);
  label('warte1', 65, 3.8, 27.98, 2.2, 's');
  ads('n', 2.35, 0.8, [
    [50, 30],
    [54, 30],
    [58, 30],
    [68.4, 30],
  ]);
  ads('s', 2.35, 0.8, [
    [51.4, 28],
    [61.6, 28],
    [18.4, 28],
    [25, 28],
  ]);
  label('fund', 63, 3.62, 30, 1.3, 'n');
  label('werk', 71, 3.86, 29, 1.4, 'w');
  all('e3kugel', 5, 0.55, [
    [56, 29],
    [12, 29],
    [18, 29],
  ], HANG);
  desk(2, [
    ['e0farn', 49.5, 29.5, 0.9],
    ['e0farn2', 20.5, 29.5, 0.9],
    ['e0koffer1', 70.5, 31.5, 0.6],
  ]);
  all('e0schirm', 2, 0.5, [
    [61.6, 34.4],
    [65.2, 34.5],
  ]);
  one('e0koffer0', 58.6, 2, 32.4, 0.6);
  one('e0koffer2', 60.6, 2, 31.6, 0.5);
  one('e0globus', 67.6, 2, 31.6, 0.6);
  one('e0kaefig', 68.6, 2, 34.4, 0.6, { frames: 2, rate: 0.6 });
  one('e1trichter', 70.4, 2, 34, 0.8);

  // ================================================================ Buffet, Küche
  wallAt('e3nbuffet', 17, 4.2, 2, 2.6, 's', { glow: 0.9 });
  desk(2, [
    ['e3samowar', 15.5, 4.4, 0.6],
    ['e0kuchen', 16.6, 4.5, 0.5],
    ['e0kasse', 19.4, 4.5, 0.5],
    ['e0kanne', 14.5, 5.4, 0.36],
    ['e3tischlampe', 13.5, 8.5, 0.44, LIT],
    ['e3tischlampe', 17.5, 7.5, 0.44, LIT],
    ['e3tischlampe', 19.5, 9.5, 0.44, LIT],
    ['e0palme0', 12.5, 7.5, 1.7],
  ]);
  desk(3, [
    ['e3tischlampe', 25.5, 3.5, 0.44, LIT],
    ['e3gedeck', 28.5, 3.5, 0.5],
    ['e3gedeck', 25.5, 8.5, 0.5],
    ['e3tischlampe', 28.5, 9.5, 0.44, LIT],
    ['e0palme1', 23.5, 2.5, 1.8],
  ]);
  all('e2hocker', 2, 0.42, [
    [15.5, 5.6],
    [16.6, 5.6],
    [17.7, 5.6],
    [18.8, 5.6],
  ]);
  all('e1stuhl1', 2, 0.55, [
    [12.6, 9.4],
    [14.5, 8.8],
    [16.4, 7.8],
    [18.5, 7.2],
    [18.6, 9.9],
  ]);
  all('e1stuhl1', 3, 0.55, [
    [24.5, 3.9],
    [26.6, 3.3],
    [27.5, 3.8],
    [24.6, 8.9],
    [26.5, 8.3],
    [27.6, 9.7],
  ]);
  label('buffet', 22.9, 5, 6, 1.1, 'e');
  ads('s', 2.4, 0.8, [
    [13.4, 2],
    [20, 2],
  ]);
  all('e2pfannen', 4.6, 1.5, [[6.5, 4.9]], { hang: true, ...PALE });
  desk(2, [
    ['e2topf', 5.5, 4.5, 0.5, { emit: 'steam' }],
    ['e2topf', 7.4, 5.4, 0.5],
    ['e0kuchen', 5, 8.5, 0.5],
    ['e2deckel', 6.6, 8.5, 0.5, PALE],
    ['e0kanne', 3.4, 2.5, 0.36],
  ]);
  // ================================================================ Wartesaal dritter Klasse, Waschraum
  all('e3kugel', 6.2, 0.7, [
    [15.5, 16.6],
    [15.5, 22.6],
  ], { ...HANG, ...FAR });
  one('e3uhr', 15.5, 2, 19.5, 1.5, { ...CLOCK, glow: 0.25, ...FAR });
  ads('s', 2.4, 0.84, [
    [9, 13],
    [11, 13],
    [13, 13],
    [19, 13],
    [21, 13],
  ]);
  ads('n', 2.4, 0.84, [
    [10, 27],
    [12, 27],
    [17, 27],
    [21, 27],
  ]);
  wallAt('e3plan', 25, 2.4, 17, 0.76, 'w');
  wallAt('e3plan', 25, 2.4, 18, 0.76, 'w');
  label('halle', 25, 3.62, 20, 1.6, 'w');
  label('gepaeck', 14, 3.62, 27, 1.1, 'n');
  label('buffet', 16, 3.62, 13, 1.1, 's');
  label('wc', 7, 3.62, 19, 1.2, 'e');
  desk(2, [
    ['e0koffer0', 14.5, 15.5, 0.6],
    ['e0koffer1', 21.5, 19.5, 0.6],
    ['e0koffer2', 10.5, 22.5, 0.55],
    ['e0palme0', 24.5, 14.5, 1.8],
    ['e0monstera', 24.5, 15.5, 1],
  ]);
  one('e0zeitung', 12, 2, 19.6, 0.5);
  one('e3karre', 22.6, 2, 16.6, 1.4);
  one('e3samowar', 8.6, 2, 13.6, 0.7);

  // ================================================================ Gepäck, Schließfächer
  label('gepaeck', 10, 3.62, 30, 1.1, 'n');
  one('e2waage', 13.4, 2, 36.4, 0.9);
  one('e3karre', 6.6, 2, 33.6, 1.4);
  one('e3karre', 16, 2, 32, 1.4);
  desk(2, [
    ['e0koffer0', 2.5, 32.6, 0.6],
    ['e0koffer1', 2.5, 33.7, 0.55],
    ['e0koffer2', 2.5, 34.8, 0.6],
    ['e0koffer1', 2.5, 36, 0.6],
    ['e0koffer0', 18.6, 33.5, 0.6],
  ]);
  one('e0kaefig', 12.5, 2.5, 31.5, 0.6, { frames: 2, rate: 0.7 });
  one('e1leiter', 13.4, 2, 34.6, 0.7);
  one('e0puppe', 19.4, 2, 37.4, 0.7);
  label('faecher', 22, 3.86, 42.5, 1.9, 'e');
  label('zugw', 13, 3.86, 42.5, 1.1, 'w');
  one('e0koffer2', 17.4, 2, 42.4, 0.5);

  // ================================================================ Querhalle
  desk(2, [
    ['e0zeitung', 29.5, 38.5, 0.5],
    ['e0bonbon', 31.4, 40.5, 0.4],
    ['e0monstera', 30.5, 39.5, 1.2],
    ['e0kasse', 31.4, 38.5, 0.42],
    ['e0vase1', 45.5, 38.5, 0.6],
    ['e0vase1', 46.5, 40.5, 0.6],
    ['e0kasse', 47.5, 39.6, 0.42],
    ['e0palme0', 22.5, 33.5, 2],
    ['e0palme1', 54.5, 33.5, 2],
    ['e0palme1', 22.5, 45.5, 1.8],
    ['e0palme0', 54.5, 45.5, 1.8],
    ['e0koffer0', 24.5, 43.5, 0.6],
    ['e0koffer1', 24.5, 44.6, 0.6],
  ]);
  wallAt('e0npresse', 30.5, 2.9, 41.02, 1.6, 's', { glow: 0.9 });
  wallAt('e0nflora', 46.5, 2.9, 41.02, 1.6, 's', { glow: 0.9 });
  one('e3uhr', 38, 7.4, 43.6, 1.9, { hang: true, ...CLOCK, glow: 0.3, ...FAR });
  all('e3kugel', 7.5, 0.7, [
    [25, 45],
    [33, 45],
    [43, 45],
    [51, 45],
  ], { ...HANG, ...FAR });
  one('e3automat', 52.5, 2, 34.4, 0.8, SOFTLY);
  one('e3automat', 23.5, 2, 34.4, 0.8, SOFTLY);
  one('e3karre', 40.6, 2, 37.4, 1.5);
  ads('e', 2.4, 0.9, [
    [22, 35],
    [22, 38.6],
  ]);
  ads('w', 2.4, 0.9, [
    [55, 35],
    [55, 42.6],
  ]);
  label('umformer', 55, 3.62, 40, 1.7, 'w');
  label('halle', CX, 3.86, 33, 1.9, 's');
  // ---- Treppe West
  label('gleis1', 9, 3.6, 50.4, 1.2, 'n');
  desk(2, [
    ['e0palme1', 2.5, 41.5, 1.8],
    ['e0monstera', 11.5, 46.5, 1.2],
  ]);
  ads('w', 2.4, 0.9, [
    [12, 47.6],
    [12, 49.4],
  ]);

  // ================================================================ Bahnsteighalle
  role('gegenzug', '', 37.5, 0.16, 48.5, 47);
  for (const x of [18, 30, 42, 54]) one('e3laterne', x + 4, 1, 55.4, 1.7, { glow: 0.5, ...FAR });
  one('e3uhr', 37, 8.4, 55, 1.9, { hang: true, ...CLOCK, glow: 0.3, ...FAR });
  for (const x of [21, 33, 49]) wallAt('e3sgleis2', x, 4.4, 52, 1.3, 'n', { back: 'e3sgleis1', glow: 0.4, ...FAR });
  role('signal', 'e3signal', 60, 1, 56.4, 1.5);
  role('signal', 'e3signal', 15, 1, 53.4, 1.5);
  desk(1, [
    ['e0zeitung', 24.5, 53.5, 0.5],
    ['e0kasse', 26.4, 53.6, 0.42],
    ['e0bonbon', 25.5, 55.5, 0.4],
    ['e3samowar', 24.5, 54.5, 0.55],
    ['e0koffer0', 37.5, 54.5, 0.6],
    ['e0koffer1', 49.5, 55.5, 0.6],
    ['e0koffer2', 50.5, 55.5, 0.55],
    ['e0koffer0', 12.5, 54.5, 0.6],
    ['e0koffer1', 70.5, 55.5, 0.6],
  ]);
  one('e3karre', 34.6, 1, 53, 1.5);
  one('e3karre', 9.6, 1, 54.6, 1.5);
  one('e3karre', 63.6, 1, 54.6, 1.5);
  ads('e', 1.4, 0.9, [
    [62, 51.5],
  ]);
  label('stellwerk', 79, 3.4, 56, 1.4, 's');
  // ================================================================ Umformerwerk, Treppe Ost
  for (const [x, z] of [
    [58.5, 37.5],
    [58.5, 38.5],
    [61.5, 37.5],
    [61.5, 38.5],
    [64.5, 37.5],
    [64.5, 38.5],
    [58.5, 42.5],
    [58.5, 43.5],
    [61.5, 42.5],
    [61.5, 43.5],
  ]) role('quecksilber', 'e3kolben', x, 3, z, 0.9);
  label('werk', 71, 3.62, 39, 1.4, 'w');
  label('umformer', 71.98, 3.62, 39, 1.7, 'e');
  label('zugo', 66, 3.62, 45, 1.1, 'n');
  one('e0monstera', 70.5, 2.5, 48.5, 1.2);
  ads('e', 2.4, 0.9, [
    [62, 48.4],
  ]);
  // ================================================================ Werkstatt
  R.push({ sprite: 'e3front', x: 76.5, y: 2, z: 33.04, w: 3, h: 2.2, face: [1, 0], far: true });
  R.push({ sprite: 'e3fuehrer', x: 76.5, y: 3, z: 23.98, w: 3, h: 3.2, face: [-1, 0], far: true });
  one('e3schlot', 76.5, 4, 31.6, 1.1, FAR);
  one('e3dom', 76.5, 4, 28.8, 1.15, FAR);
  one('e3dom', 76.5, 4, 26.4, 0.95, FAR);
  one('e3haken', 80, 8, 30, 0.8, { hang: true, ...FAR });
  one('e3haken', 86, 8, 24.6, 0.8, { hang: true, ...FAR });
  wallAt('e3werkzeug', 83, 3, 16, 2.6, 's');
  wallAt('e3werkzeug', 91, 2.9, 22.5, 2.6, 'w');
  wallAt('e3werkzeug', 78.5, 2.9, 45, 2.6, 'n');
  one('e1leiter', 78.6, 2, 27, 1);
  one('e0gewicht', 81.4, 2.5, 16.5, 0.4);
  one('e3lampe', 85.4, 2.5, 16.5, 0.42, LIT);
  one('e0kanne', 90.5, 2.5, 23.5, 0.4);
  wallAt('e3wanduhr', 72, 4.4, 33.4, 0.9, 'e', CLOCK);
  // ================================================================ Stellwerk
  wallAt('e3plan', 80, 3.5, 47, 0.76, 's');
  wallAt('e3bild', 74.8, 4, 47, 2, 's');
  one('e1stuhl0', 78.4, 3, 49, 0.6);
  desk(3, [
    ['e0telefon', 72.5, 47.5, 0.36],
    ['e3lampe', 73.5, 47.5, 0.42, LIT],
  ]);

  // ================================================================ Der Zug
  // ---- Packwagen
  one('e1leiter', 14.6, 1, 64.5, 0.7);
  one('e0kaefig', 11.5, 1.5, 65.4, 0.5, { frames: 2, rate: 0.7 });
  desk(1, [['e0koffer1', 15.5, 65.4, 0.6]]);
  one('e3karre', 7.6, 1, 64.2, 1.1);
  // ---- Vorhänge an den Fenstern
  const drapes = (k: number, z: number, xs: number[]): void => {
    for (const x of xs) wallAt('e3gardine' + k, x, 1.5, z === 60 ? 61 : 66, 0.34, z === 60 ? 's' : 'n', { h: 1.12 });
  };
  drapes(1, 60, [38.2, 41.8, 44.2, 48.8]);
  drapes(1, 66, [37.2, 39.8, 41.2, 43.8, 45.2, 47.8]);
  drapes(2, 60, [56.2, 57.8, 59.2, 60.8, 62.2, 63.8]);
  drapes(2, 66, [56.2, 57.8, 59.2, 60.8, 62.2, 63.8]);
  drapes(0, 66, [73.2, 75.8, 77.2, 81.8]);
  // ---- Speisewagen, Salon
  for (const x of [56.5, 59.5, 62.5]) {
    one('e3tischlampe', x, 1.5, 61.4, 0.36, LIT);
    one('e3tischlampe', x, 1.5, 65.5, 0.36, LIT);
    one('e3gedeck', x, 1.5, 64.5, 0.42);
  }
  desk(1, [
    ['e0kuchen', 65.5, 61.5, 0.42],
    ['e2deckel', 66.6, 65.5, 0.42, PALE],
    ['e3samowar', 67.5, 65.4, 0.5],
    ['e2topf', 64.5, 65.4, 0.42, { emit: 'steam' }],
    ['e0kanne', 65.5, 65.5, 0.32],
    ['e2sekt', 78.4, 61.4, 0.4],
    ['e0cocktail0', 79.6, 61.5, 0.22],
    ['e0cocktail1', 80.4, 61.5, 0.22],
    ['e3tischlampe', 76.5, 65.5, 0.42, LIT],
    ['e0farn', 82.5, 65.5, 0.7],
  ]);
  all('e2hocker', 1, 0.42, [
    [77.6, 62.5],
    [78.8, 62.5],
    [80, 62.5],
  ], PALE);

  // ================================================================ Endstation
  wallAt('e3sonne', 91, 2.6, 61, 5, 'w', FAR);
  wallAt('e3nende', 87, 5.6, 51, 3.6, 's', { glow: 0.95, ...FAR });
  one('e3krone', 87, 8.7, 60, 2.8, { ...HANG, ...FAR });
  all('e0palme0', 1, 1.9, [
    [84.6, 65.6],
    [90.4, 56.6],
  ]);
  all('e0palme1', 1, 1.9, [
    [90.4, 65.6],
    [84.6, 56.6],
  ]);
  one('e0statue', 90.2, 2, 52.6, 1);
  one('e0statue', 84.8, 2, 52.6, 1);
  return R;
}
