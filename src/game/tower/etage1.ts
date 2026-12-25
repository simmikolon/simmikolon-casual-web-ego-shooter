// Turmsturm, Etage 1: das Kontor – die Hauptverwaltung der Zenit-Werke, eingerichtet um 1935 und heller als alles unter ihr.
// Man tritt oben auf einer Empore aus dem Aufzug, neben sich den Paternoster, und unter einem liegt der Große Schreibsaal:
// Säulen, die sich zu Seerosenblättern öffnen, eine Decke aus Licht, Reihen von Schreibtischen und in der Mitte die Aufsicht
// mit ihrem Rohrturm. Ringsum liegen, was ein solches Haus am Laufen hält, auf drei Höhen und durch viele Türen verbunden.
//
//   Raucher- | Wasch- |  Ankunft (2)  |      | Licht-  | Dunkel-        Nord
//   zimmer   | raum   |  Paternoster  |      | pausen  | kammer
//   ---------+--------+---- Kanzel ---+------+---------+--------
//   Registratur (2)   |               | vier |  Zeichensaal (2)
//   Irrgarten mit     |    Großer     | Büros|  unter dem Sägedach
//   Lesegrube (1)     |  Schreibsaal  |      |---- Stufen ----
//   ------------------+     (0)       |      |  Fernamt (1)
//   Rohrpostzentrale  |               | Gang |---- Stufen ----
//   (0)      | Boten  +--- Portal ----+------|  Kassenhalle (0)
//   ---------+--------+ Vorzimmer | Buchhalt.|---- Tresor ----
//   Sitzungssaal (2)  |  Foyer (2) | Bibliothek (2) |
//                     | Direktion  |
//   ----------------- Dachterrasse (2) ----------------             Süd
//
// Ablauf: Welle 1 im Schreibsaal und im Westen → der Ostflügel geht auf (Zeichensaal, Fernamt, Kassenhalle, Buchhaltung) →
// Welle 2 → der Letzte lässt die Schlüsselkarte der Direktion fallen → Welle 3 dort oben → Aufzug. Den Tresor hinter der
// Kassenhalle knackt, wer genug Abschüsse hat.
//
// Fast alles Licht ist festes Licht (bake.ts). Was sich regt – Paternoster, Rohrpost, Ventilatoren, das Luftschiff vor der
// Terrasse –, steht in mechanics/kontor.ts.
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { ArenaDef, LightDef, PropDef } from '../arena-def';
import { checkFloor, TOWER_THEME } from './common';
import { onFloor } from './halle';
import { onWall, shine } from './kit';
import { KontorPlan } from './kontor';

const W = 72,
  D = 77;
/** Farben: Milchglas, Glühlampe, Bernstein; Mond, Türkis, Koralle, Grün, Rot, das Blau der Lichtpausen */
const OPAL: RGB = [1, 0.9, 0.72],
  LAMP: RGB = [1, 0.8, 0.52],
  AMBER: RGB = [1, 0.62, 0.26],
  MOON: RGB = [0.42, 0.56, 0.95],
  TEAL: RGB = [0.24, 0.92, 0.84],
  CORAL: RGB = [1, 0.46, 0.34],
  GREEN: RGB = [0.4, 1, 0.55],
  RED: RGB = [1, 0.14, 0.08],
  BLUE: RGB = [0.24, 0.5, 1];
/** Mitte des Hauses; Schreibsaal und Direktion sind an ihr gespiegelt */
const AX = 36;

function plan(): KontorPlan {
  const p = new KontorPlan(W, D);
  /** Rechteck auf beiden Seiten der Mittelachse (x0..x1 = Westseite) */
  const twin = (x0: number, x1: number, fn: (a: number, b: number) => void): void => {
    fn(x0, x1);
    fn(W - 1 - x1, W - 1 - x0);
  };
  const put2 = (x0: number, z0: number, x1: number, z1: number, ch: string): void => twin(x0, x1, (a, b) => p.put(a, z0, b, z1, ch));
  /** Tür auf Höhe 2 (Viertel: 8) bzw. auf einer anderen */
  const door = (x0: number, z0: number, x1: number, z1: number, kind: Parameters<KontorPlan['leaf']>[4], q = 8, high = 1.5): void => {
    p.leaf(x0, z0, x1, z1, kind, q * 0.25 + high);
    p.raise(x0, z0, x1, z1, q);
  };
  /** Treppenhaus */
  const stairs = (x0: number, z0: number, x1: number, z1: number, q: number): void => {
    p.room(x0, z0, x1, z1, 's', q);
    p.roof(x0, z0, x1, z1, q * 0.25 + 2);
  };

  // ================================================================ Ankunft (Höhe 2)
  p.room(35, 2, 36, 3, 'l', 8);
  p.roof(35, 2, 36, 3, 3.5);
  door(35, 4, 36, 4, 'gold');
  p.room(29, 5, 42, 10, 'Ğ', 8);
  p.roof(29, 5, 42, 10, 5);
  // in der Mitte ein flaches Oval aus Milchglas
  p.roof(32, 6, 39, 9, 5.75, T.E1_LAY);
  p.roof(33, 7, 38, 8, 5.75, T.E1_LAY3);
  for (const x of [32, 39]) for (const z of [6, 9]) p.roof(x, z, x, z, 5, T.E1_COFFER);
  p.pave(34, 5, 37, 10, (x) => (x === 34 ? T.E1_RUN_L : x === 37 ? T.E1_RUN_R : T.E1_RUN));
  // Paternoster: zwei Schächte in der Westwand
  for (const z of [7, 8]) {
    p.room(28, z, 28, z, 'Ğ', 8);
    p.roof(28, z, 28, z, 4);
    p.put(28, z, 28, z, 'ā');
  }
  // Pförtner und Sitzgruppe
  p.put(41, 6, 41, 9, 'ĭ');
  p.put(29, 5, 30, 5, 'ĝ');
  p.put(41, 5, 42, 5, 'ĝ');
  p.put(29, 10, 30, 10, 'š');
  // Treppenhäuser rechts und links
  stairs(24, 6, 26, 9, 8);
  stairs(45, 6, 47, 9, 8);
  door(25, 10, 26, 10, 'flur');
  door(45, 10, 46, 10, 'flur');

  // ================================================================ Empore: Norden, Kanzel, Westen
  p.room(21, 11, 50, 13, 'Ğ', 8);
  p.pave(21, 12, 50, 12, (x) => (x >= 34 && x <= 37 ? undefined : T.E1_BORDER_X));
  p.pave(34, 11, 37, 13, (x) => (x === 34 ? T.E1_RUN_L : x === 37 ? T.E1_RUN_R : T.E1_RUN));

  // ================================================================ Großer Schreibsaal
  p.room(25, 15, 46, 41, 'Ĥ');
  p.room(31, 14, 40, 18, 'Ğ', 8);
  p.roof(31, 14, 40, 18, 6.75, T.E1_COFFER);
  p.roof(33, 15, 38, 17, 6.75, T.E1_LAY3);
  p.pave(34, 14, 37, 17, (x) => (x === 34 ? T.E1_RUN_L : x === 37 ? T.E1_RUN_R : T.E1_RUN));
  p.pave(32, 14, 39, 17, (x, z) => ((x === 32 || x === 39) && z === 17 ? T.E1_STAR : undefined));
  p.put(31, 18, 40, 18, 'ř');
  put2(31, 15, 31, 17, 'ř');
  // Treppen zu beiden Seiten der Kanzel, daneben gestufte Beete
  twin(27, 30, (a, b) => {
    p.flight(a, b, 14, 17, 'Ń', 0, 'Ĥ', 0);
    p.pave(a, 14, b, 17, (x) => (x === a ? T.E1_RUN_L : x === b ? T.E1_RUN_R : T.E1_RUN));
  });
  twin(25, 26, (a, b) => {
    p.room(a, 14, b, 14, 'Ğ', 8);
    p.roof(a, 14, b, 14, 6.75, T.E1_COFFER);
    p.put(a, 14, b, 14, 'ř');
  });
  for (const [z, q] of [
    [15, 5],
    [16, 3],
    [17, 1],
  ]) {
    put2(25, z, 26, z, 'ĝ');
    twin(25, 26, (a, b) => p.raise(a, z, b, z, q));
  }
  // Empore im Westen: Balustrade, am Ende die Stufen hinunter
  p.room(21, 14, 24, 33, 'Ğ', 8);
  p.pave(22, 13, 22, 33, (_x, z) => (z === 13 ? undefined : T.E1_BORDER_Z));
  p.put(24, 14, 24, 33, 'ř');
  p.flight(21, 23, 34, 37, 'Ń', 0, 'Ğ', 0, 4.5);
  for (let z = 34; z <= 37; z++) {
    p.room(24, z, 24, z, 'Ĥ', 2 * (37 - z) + 1);
    p.roof(24, z, 24, z, 4.5, T.E1_COFFER);
    p.put(24, z, 24, z, 'ř');
  }
  p.room(20, 38, 24, 41, 'Ĥ');
  p.roof(20, 38, 24, 41, 4.5, T.E1_COFFER);
  // Säulen
  for (const z of [22, 28, 34]) for (const x of [29, 41]) p.lily(x, z, 5, 5.75);
  // Lichtdecke: über der Mitte Sonnen, an den Rändern Kassetten
  for (let z = 19; z <= 41; z++) {
    for (let x = 25; x <= 46; x++) {
      if (p.ceilAt(x, z) !== 6.75) continue;
      const rib = x === 33 || x === 38 || z === 19 || z === 38 || z === 41 || x === 25 || x === 46;
      p.roof(x, z, x, z, 6.75, rib ? T.E1_COFFER : (x === 35 || x === 36) && z % 3 === 0 ? T.E1_LAY3 : (x + z) % 2 ? T.E1_LAY : T.E1_LAY2);
    }
  }
  // Boden: Läufer in der Achse, Sterne zwischen den Säulen, ein Saum an den Seiten
  p.pave(34, 19, 37, 41, (x) => (x === 34 ? T.E1_RUN_L : x === 37 ? T.E1_RUN_R : T.E1_RUN));
  for (const x of [26, 45]) p.pave(x, 18, x, 41, T.E1_BORDER_Z);
  p.pave(27, 18, 44, 41, (x, z) => (x > 33 && x < 38 ? undefined : (x === 29 || x === 42) && [20, 26, 32, 38].includes(z) ? T.E1_STAR : z % 6 === 2 ? T.E1_TERR2 : undefined));
  p.pave(20, 38, 24, 41, (x, z) => ((x + z) % 2 ? T.E1_TERR2 : undefined));
  // Insel der Aufsicht, in ihrer Mitte der Rohrturm
  p.room(33, 27, 38, 32, 'Ĥ', 1);
  p.roof(33, 27, 38, 32, 6.75, T.E1_LAY);
  p.pave(33, 27, 38, 32, (x, z) => ((x + z) % 2 ? T.E1_LACQUER : T.E1_LACQUER2));
  p.box(35, 29, 36, 30, 'Ŧ');
  p.put(33, 28, 33, 31, 'ĭ');
  p.put(38, 28, 38, 31, 'ĭ');
  put2(34, 27, 34, 27, 'ĭ');
  put2(34, 32, 34, 32, 'ĭ');
  put2(33, 27, 33, 27, 'ĝ');
  put2(33, 32, 33, 32, 'ĝ');
  // Schreibtische in Reihen, zwischen den Säulen und davor
  for (const z of [20, 26, 32]) {
    put2(28, z, 28, z, 'ď');
    put2(30, z, 31, z, 'ď');
  }
  for (const z of [24, 30]) put2(32, z, 32, z + 1, 'ď');
  for (const z of [38, 40]) {
    put2(27, z, 28, z, 'ď');
    put2(30, z, 31, z, 'ď');
  }
  p.put(35, 37, 36, 38, 'B');
  // an den Seiten: Beete, Sofas, Karteikästen
  p.put(25, 19, 25, 20, 'ĝ');
  p.put(25, 24, 25, 26, 'š');
  p.put(25, 29, 25, 30, 'ĺ');
  p.put(46, 20, 46, 20, 'ĝ');
  p.put(46, 26, 46, 26, 'ĝ');
  p.put(46, 32, 46, 32, 'ĝ');
  p.put(46, 38, 46, 38, 'ĝ');
  p.put(20, 38, 20, 38, 'ĝ');
  p.put(24, 41, 24, 41, 'ĝ');

  // ================================================================ Registratur (Höhe 2), in ihrer Mitte die Lesegrube (1)
  p.room(1, 12, 19, 33, 'Ŕ', 8);
  door(20, 15, 20, 16, 'nuss');
  door(20, 29, 20, 30, 'nuss');
  p.roof(1, 12, 19, 13, 4);
  p.roof(1, 32, 19, 33, 4);
  p.roof(1, 14, 3, 31, 4);
  p.roof(17, 14, 19, 31, 4);
  p.room(6, 21, 14, 27, 'Ŕ', 4);
  p.roof(5, 20, 15, 28, 6);
  p.roof(7, 22, 13, 26, 6.75, T.E1_LAY);
  p.roof(9, 23, 11, 25, 6.75, T.E1_LAY3);
  p.pave(6, 21, 14, 27, (x, z) => (x === 6 || x === 14 || z === 21 || z === 27 ? undefined : T.E1_SMOKE_FLOOR));
  p.flight(9, 11, 19, 20, 'Ń', 4, 'Ŕ', 1, 6);
  p.flight(9, 11, 28, 29, 'Ș', 4, 'Ŕ', 1, 6);
  for (const [x0, z0, x1, z1] of [
    [5, 20, 8, 20],
    [12, 20, 15, 20],
    [5, 28, 8, 28],
    [12, 28, 15, 28],
    [5, 21, 5, 27],
    [15, 21, 15, 27],
    [8, 19, 8, 19],
    [12, 19, 12, 19],
    [8, 29, 8, 29],
    [12, 29, 12, 29],
  ]) p.put(x0, z0, x1, z1, 'ř');
  // Karteischränke, versetzt wie in einem Irrgarten
  for (const [x0, z0, x1, z1] of [
    [3, 14, 3, 18],
    [5, 14, 8, 14],
    [5, 17, 6, 17],
    [10, 13, 10, 16],
    [12, 15, 15, 15],
    [17, 13, 17, 14],
    [14, 17, 17, 17],
    [3, 21, 3, 23],
    [3, 26, 3, 29],
    [17, 20, 17, 23],
    [17, 26, 17, 27],
    [5, 31, 8, 31],
    [10, 31, 10, 32],
    [12, 31, 15, 31],
    [17, 31, 17, 33],
    [6, 33, 6, 33],
  ]) p.put(x0, z0, x1, z1, 'ķ');
  p.put(1, 24, 1, 25, 'ĺ');
  p.put(1, 12, 1, 12, 'ĺ');
  p.put(19, 19, 19, 25, 'ĺ');
  p.put(14, 33, 14, 33, 'ĺ');
  // Lesetische in der Grube
  p.put(8, 23, 8, 25, 'ď');
  p.put(12, 23, 12, 25, 'ď');
  p.put(10, 24, 10, 24, 'й');

  // ================================================================ Raucherzimmer, Waschraum
  p.room(3, 2, 14, 10, 'Ř', 8);
  p.roof(5, 4, 12, 8, 4.75, T.E1_COFFER);
  door(8, 11, 9, 11, 'nuss');
  p.put(3, 2, 10, 2, 'ł');
  p.put(13, 2, 14, 3, 'ĝ');
  p.put(3, 5, 3, 8, 'ĕ');
  p.put(5, 5, 5, 8, 'г');
  p.put(7, 5, 7, 5, 'с');
  p.put(9, 4, 9, 4, 'с');
  p.put(8, 7, 8, 7, 'с');
  p.put(8, 5, 8, 5, 'ţ');
  p.put(11, 7, 12, 7, 'с');
  p.put(11, 5, 12, 5, 'ţ');
  p.put(3, 10, 5, 10, 'с');
  p.put(13, 10, 14, 10, 'ĝ');
  door(15, 6, 15, 7, 'nuss');
  p.room(16, 3, 22, 9, 'Ŵ', 8);
  door(21, 10, 22, 10, 'nuss');
  p.put(16, 3, 16, 4, 'ẃ');
  p.put(18, 3, 18, 4, 'ẃ');
  p.put(20, 3, 20, 4, 'ẃ');
  p.put(22, 3, 22, 4, 'ẃ');
  p.put(16, 9, 19, 9, 'ŵ');
  p.put(22, 6, 22, 7, 'ĝ');

  // ================================================================ Vier Büros an der Ostseite des Saals
  for (const [k, z] of [15, 21, 27, 33].entries()) {
    p.room(48, z, 52, z + 4, 'Ć');
    p.sash(47, z, 47, z + 4, 0, 2.5);
    const at = z + [3, 2, 1, 2][k];
    p.leaf(47, at, 47, at + 1, 'nuss', 1.5);
  }
  for (const [x, z] of [
    [51, 20],
    [48, 32],
  ]) {
    p.room(x, z, x + 1, z, 'Ć');
    p.roof(x, z, x + 1, z, 1.5);
  }
  p.put(50, 16, 50, 17, 'ē');
  p.put(52, 15, 52, 18, 'ĺ');
  p.put(48, 19, 49, 19, 'š');
  p.put(49, 23, 50, 23, 'ď');
  p.put(52, 25, 52, 25, 'ĝ');
  p.put(48, 25, 50, 25, 'ķ');
  p.put(50, 28, 50, 29, 'ď');
  p.put(52, 27, 52, 30, 'ķ');
  p.put(50, 34, 50, 35, 'ē');
  p.put(52, 33, 52, 35, 'ł');
  p.put(48, 37, 49, 37, 'ĝ');
  p.put(51, 37, 52, 37, 'š');
  // Gang nach Osten
  p.room(47, 39, 52, 41, 'Ĥ');
  p.roof(47, 39, 52, 41, 3, T.E1_COFFER);
  p.pave(47, 40, 52, 40, T.E1_BORDER_X);

  // ================================================================ Rohrpostzentrale, Botenzimmer
  p.room(1, 35, 18, 51, 'Ṕ');
  door(19, 39, 19, 40, 'nuss', 0);
  p.box(4, 47, 4, 51, 'X');
  p.box(1, 47, 4, 47, 'X');
  stairs(1, 48, 3, 50, 0);
  p.box(1, 51, 4, 51, 'X');
  door(4, 48, 4, 49, 'flur', 0);
  p.roof(5, 40, 14, 45, 5, T.E1_SKYLIGHT);
  p.roof(7, 42, 12, 43, 5, T.E1_SKYLIGHT_LIT);
  p.put(3, 35, 9, 35, 'ṕ');
  p.put(1, 37, 1, 42, 'ṕ');
  p.put(7, 42, 8, 43, 'ṕ');
  p.put(11, 42, 12, 43, 'ṕ');
  p.put(9, 42, 10, 43, 'й');
  p.put(4, 38, 7, 38, 'ő');
  p.put(12, 38, 15, 38, 'ő');
  p.put(4, 45, 4, 45, 'ṡ');
  p.put(1, 44, 2, 46, 'ṡ');
  p.put(12, 35, 17, 35, 'ń');
  p.put(17, 42, 17, 45, 'ń');
  p.put(7, 48, 7, 51, 'ń');
  p.put(10, 47, 13, 47, 'ő');
  p.put(10, 50, 11, 51, 'ṡ');
  p.put(15, 50, 18, 51, 'ṡ');
  p.put(18, 36, 18, 37, 'я');
  p.room(20, 43, 27, 51, 'Ć');
  door(22, 42, 23, 42, 'nuss', 0);
  door(19, 47, 19, 48, 'nuss', 0);
  p.put(20, 43, 20, 45, 'ń');
  p.put(26, 43, 27, 46, 'ю');
  p.put(22, 47, 24, 47, 'т');
  p.put(20, 51, 23, 51, 'š');
  p.put(27, 49, 27, 51, 'ĺ');

  // ================================================================ Ostflügel: Zeichensaal (Höhe 2) unter dem Sägedach
  door(51, 12, 51, 13, 'flur');
  p.room(52, 12, 53, 13, 'Ż', 8);
  p.roof(52, 12, 53, 13, 3.75);
  p.room(54, 12, 70, 24, 'Ż', 8);
  for (let z = 12; z <= 24; z++) {
    const s = z % 4;
    p.roof(54, z, 70, z, [6, 5.5, 5, 4.5][s], s === 0 ? T.E1_SKYLIGHT_LIT : T.E1_PLASTER);
  }
  for (const x of [58, 66]) for (const z of [15, 20]) p.box(x, z, x, z, 'Ш');
  for (const z of [14, 18, 22]) {
    p.put(55, z, 56, z, 'ž');
    p.put(68, z, 69, z, 'ž');
  }
  p.put(60, 13, 61, 13, 'ž');
  p.put(63, 13, 64, 13, 'ž');
  p.put(60, 22, 61, 22, 'ž');
  p.put(63, 22, 64, 22, 'ž');
  // das Modell der Stadt, wie die Zenit-Werke sie bauen wollen
  p.put(60, 16, 64, 19, 'ṁ');
  p.put(54, 12, 54, 13, 'ĺ');
  p.put(70, 12, 70, 14, 'ź');
  p.put(70, 18, 70, 21, 'ź');
  p.put(54, 24, 57, 24, 'ź');
  // ---- Lichtpauserei und Dunkelkammer
  p.room(54, 3, 61, 10, 'Ĺ', 8);
  door(57, 11, 58, 11, 'nuss');
  p.put(54, 5, 54, 8, 'ļ');
  p.put(57, 5, 59, 6, 'ļ');
  p.put(54, 3, 58, 3, 'ź');
  p.put(61, 3, 61, 4, 'ķ');
  p.put(54, 10, 55, 10, 'ĺ');
  door(62, 7, 62, 8, 'nuss');
  p.room(63, 3, 70, 10, 'Ĺ', 8);
  p.roof(63, 3, 70, 10, 3.5);
  door(66, 11, 67, 11, 'nuss');
  p.put(65, 3, 69, 3, 'ź');
  p.put(65, 6, 68, 6, 'ź');
  p.put(70, 5, 70, 9, 'ĺ');
  p.put(63, 3, 63, 4, 'ķ');

  // ================================================================ Fernamt (Höhe 1)
  p.flight(60, 63, 25, 26, 'Ń', 4, 'Ż', 1, 4.25);
  p.room(54, 27, 70, 37, 'Ť', 4);
  p.roof(57, 29, 66, 34, 3.75, T.E1_COFFER);
  p.roof(60, 31, 63, 32, 3.75, T.E1_LAY3);
  p.box(67, 27, 67, 30, 'X');
  p.box(67, 30, 70, 30, 'X');
  stairs(68, 27, 70, 29, 4);
  door(67, 28, 67, 29, 'flur', 4);
  p.put(54, 28, 54, 35, 'ĥ');
  p.put(57, 29, 57, 31, 'ĥ');
  p.put(57, 33, 57, 35, 'ĥ');
  p.put(66, 32, 66, 35, 'ĥ');
  p.put(70, 32, 70, 36, 'ĥ');
  p.put(60, 30, 60, 33, 'ĭ');
  p.put(63, 30, 63, 33, 'ĭ');
  p.put(61, 33, 62, 33, 'ĭ');
  p.put(54, 37, 56, 37, 'ĺ');
  p.put(65, 27, 66, 27, 'ĝ');
  p.put(54, 27, 55, 27, 'ĝ');

  // ================================================================ Kassenhalle
  p.room(54, 39, 70, 51, 'Ķ');
  p.flight(60, 63, 38, 39, 'Ń', 0, 'Ť', 1, 3);
  p.roof(60, 39, 63, 39, 5, T.E1_COFFER);
  p.roof(58, 42, 66, 47, 5.75, T.E1_LAY);
  p.roof(60, 43, 64, 46, 6.5, T.E1_LAY2);
  door(53, 39, 53, 40, 'flur', 0);
  door(53, 47, 53, 48, 'flur', 0);
  for (const x of [57, 67]) for (const z of [42, 47]) p.box(x, z, x, z, 'Ш');
  // der Schalter: ein Hufeisen, dahinter die Kassierer
  p.put(59, 49, 61, 49, 'ć');
  p.put(66, 49, 69, 49, 'ć');
  p.put(69, 41, 69, 48, 'ć');
  p.put(60, 43, 61, 43, 'ć');
  p.put(63, 43, 64, 43, 'ć');
  p.put(60, 45, 61, 45, 'ć');
  p.put(63, 45, 64, 45, 'ć');
  p.put(54, 43, 54, 45, 'š');
  p.put(54, 51, 56, 51, 'ĝ');
  p.put(65, 39, 68, 39, 'ĝ');
  p.put(56, 39, 58, 39, 'ĝ');
  // ---- Tresor
  door(63, 52, 64, 52, 'tresor', 0, 2);
  p.room(62, 53, 65, 53, 'Ţ');
  p.room(60, 54, 70, 62, 'Ţ');
  p.roof(63, 56, 67, 60, 3, T.E1_STEEL_CEIL);
  p.put(62, 57, 62, 59, 'ģ');
  p.put(68, 57, 68, 59, 'ģ');
  p.put(60, 55, 60, 58, 'ƃ');
  p.put(60, 61, 62, 62, 'ƃ');
  p.put(67, 62, 70, 62, 'ƃ');
  p.put(70, 54, 70, 56, 'ƃ');
  p.put(65, 61, 65, 62, 'ģ');

  // ================================================================ Buchhaltung
  p.room(44, 43, 52, 51, 'Ć');
  door(48, 42, 49, 42, 'nuss', 0);
  p.put(46, 45, 47, 45, 'ď');
  p.put(50, 45, 51, 45, 'ď');
  p.put(46, 48, 47, 48, 'ď');
  p.put(50, 49, 51, 49, 'ď');
  p.put(44, 43, 44, 47, 'ķ');
  p.put(52, 43, 52, 44, 'ķ');
  p.put(45, 51, 49, 51, 'ĺ');

  // ================================================================ Direktion: Vorzimmer, Stufen zu beiden Seiten des Aufzugs
  door(35, 42, 36, 42, 'portal', 0, 2);
  p.room(29, 43, 42, 48, 'Á');
  p.roof(33, 44, 38, 47, 3.5, T.E1_LAY2);
  p.pave(34, 43, 37, 48, (x) => (x === 34 ? T.E1_RUN_L : x === 37 ? T.E1_RUN_R : T.E1_RUN));
  p.put(32, 45, 32, 46, 'ē');
  p.put(39, 45, 39, 46, 'ē');
  p.put(29, 44, 29, 46, 'š');
  p.put(42, 44, 42, 46, 'š');
  put2(33, 48, 33, 48, 'ĝ');
  twin(29, 32, (a, b) => {
    p.flight(a, b, 49, 52, 'Ș', 0, 'Á', 0, 4.5);
    p.pave(a, 49, b, 52, (x) => (x === a ? T.E1_RUN_L : x === b ? T.E1_RUN_R : T.E1_RUN));
  });
  p.room(35, 50, 36, 51, 'l', 8);
  p.roof(35, 50, 36, 51, 3.5);
  door(35, 52, 36, 52, 'gold');
  // ---- Foyer (Höhe 2)
  p.room(27, 53, 44, 57, 'Đ', 8);
  p.roof(32, 54, 39, 56, 6, T.E1_SKYLIGHT_LIT);
  p.roof(34, 55, 37, 55, 6, T.E1_LAY3);
  for (const x of [31, 40]) p.box(x, 55, x, 55, 'Ш');
  put2(27, 53, 28, 53, 'ĝ');
  put2(28, 57, 30, 57, 'š');
  p.put(38, 57, 39, 57, 'й');
  p.put(32, 57, 33, 57, 'й');

  // ================================================================ Direktorzimmer
  door(35, 58, 36, 58, 'portal', 8, 2);
  p.room(28, 59, 43, 66, 'Ő', 8);
  p.roof(31, 61, 40, 64, 5.75, T.E1_COFFER);
  p.roof(33, 62, 38, 63, 6.5, T.E1_LAY3);
  p.put(34, 64, 37, 64, 'ē');
  p.put(28, 59, 30, 59, 'ł');
  p.put(41, 59, 43, 59, 'ł');
  p.put(28, 63, 28, 65, 'ĕ');
  p.put(30, 62, 30, 62, 'с');
  p.put(30, 64, 30, 64, 'с');
  p.put(41, 62, 41, 64, 'š');
  p.put(39, 63, 39, 63, 'ţ');
  p.put(43, 66, 43, 66, 'ĝ');
  p.put(28, 66, 28, 66, 'ĝ');
  p.put(34, 61, 35, 62, 'B');

  // ================================================================ Sitzungssaal
  door(26, 55, 26, 56, 'nuss');
  p.room(8, 54, 25, 66, 'Ś', 8);
  p.roof(10, 56, 23, 64, 5.25, T.E1_COFFER);
  p.roof(12, 58, 21, 62, 6, T.E1_COFFER);
  p.roof(13, 59, 20, 61, 6, T.E1_LAY);
  p.put(12, 60, 21, 61, 'ċ');
  p.put(13, 59, 20, 59, 'ċ');
  p.put(13, 62, 20, 62, 'ċ');
  p.put(8, 59, 8, 62, 'ĕ');
  p.put(24, 54, 25, 54, 'ĝ');
  p.put(24, 66, 25, 66, 'ĝ');
  p.put(8, 66, 9, 66, 'ĝ');
  p.put(12, 54, 14, 54, 'š');
  p.put(18, 54, 20, 54, 'š');
  stairs(4, 55, 6, 57, 8);
  door(7, 55, 7, 56, 'flur');

  // ================================================================ Bibliothek
  door(45, 55, 45, 56, 'nuss');
  p.room(46, 54, 57, 66, 'Ł', 8);
  p.roof(49, 57, 54, 63, 5.75, T.E1_COFFER);
  p.put(46, 59, 48, 59, 'ł');
  p.put(46, 63, 47, 63, 'ł');
  p.put(54, 57, 57, 57, 'ł');
  p.put(51, 59, 52, 60, 'ď');
  p.put(54, 61, 54, 61, 'с');
  p.put(54, 63, 54, 63, 'с');
  p.put(55, 65, 56, 65, 'ţ');
  p.put(46, 66, 46, 66, 'ĝ');
  p.put(57, 54, 57, 54, 'ĝ');
  p.pave(49, 60, 56, 64, T.E1_SMOKE_FLOOR);

  // ================================================================ Dachterrasse, dahinter die Stadt
  p.box(5, 67, 61, 67, 'Ф');
  p.room(6, 68, 60, 70, 'Ö', 8);
  p.room(6, 71, 60, 71, 'Ö', 8);
  p.put(6, 71, 60, 71, 'ẕ');
  p.room(1, 72, 70, 74, 'Ü');
  p.put(1, 72, 70, 74, 'ü');
  p.box(1, 75, 70, 76, 'О');
  for (const [a, b] of [
    [1, 6],
    [14, 18],
    [27, 30],
    [43, 48],
    [60, 70],
  ]) p.box(a, 75, b, 76, 'о');
  for (const [a, b] of [
    [10, 15],
    [18, 23],
    [32, 40],
    [47, 50],
  ]) p.sash(a, 67, b, 67, 2, 4);
  door(16, 67, 17, 67, 'messing');
  door(30, 67, 31, 67, 'messing');
  door(51, 67, 52, 67, 'messing');
  p.put(6, 68, 7, 68, 'ĝ');
  p.put(12, 68, 13, 68, 'ĝ');
  p.put(24, 68, 27, 68, 'ĝ');
  p.put(35, 68, 36, 68, 'ĝ');
  p.put(43, 68, 45, 68, 'ĝ');
  p.put(57, 68, 60, 68, 'ĝ');
  p.put(20, 70, 21, 70, 'з');
  p.put(40, 70, 41, 70, 'з');

  walls(p);
  light(p);
  return p;
}

/** Wandfelder, die eigens gesetzt sind: Leuchten, Tafeln, Einlegearbeiten, der Kamin */
function walls(p: KontorPlan): void {
  // Leuchten: Ankunft, Empore, Saal
  for (const z of [6, 9]) p.field(43, z, 'w', 1, T.E1_SCONCE);
  for (const x of [31, 33, 38, 40]) p.field(x, 4, 's', 1, T.E1_SCONCE);
  for (const x of [23, 28, 43, 48]) p.field(x, 10, 's', 1, T.E1_SCONCE);
  for (const z of [18, 21, 24, 27]) p.field(20, z, 'e', 1, T.E1_SCONCE);
  for (const x of [26, 29, 32, 39, 42, 45]) p.field(x, 42, 'n', 1, T.E1_SCONCE);
  p.field(34, 42, 'n', 0, T.E1_PLAQUE);
  p.field(37, 42, 'n', 0, T.E1_PLAQUE);
  p.field(34, 4, 's', 0, T.E1_PLAQUE);
  p.field(37, 4, 's', 0, T.E1_PLAQUE);
  // Einlegearbeit: über der Bar im Sitzungssaal, hinter dem Schreibtisch und im Vorzimmer
  const picture = (x: number, z: number, dx: number, dz: number, from: 's' | 'n' | 'e' | 'w', k: number): void => {
    for (let i = 0; i < 4; i++) p.field(x + dx * i, z + dz * i, from, k, T.E1_MARQ + i);
  };
  picture(7, 62, 0, -1, 'e', 1);
  picture(28, 47, 0, -1, 'e', 1);
  picture(43, 44, 0, 1, 'w', 1);
  picture(29, 58, 1, 0, 's', 1);
  picture(39, 58, 1, 0, 's', 1);
  // Kamin der Bibliothek, in der Ostwand
  p.field(58, 61, 'w', 0, T.E1_HEARTH_L);
  p.field(58, 62, 'w', 0, T.E1_HEARTH_R);
  for (const z of [60, 63]) p.field(58, z, 'w', 0, T.E1_ZEB);
  for (const z of [60, 61, 62, 63]) p.field(58, z, 'w', 1, T.E1_ZEB_UP);
}

/** Alles, was immer gleich brennt */
function light(p: KontorPlan): void {
  const G = (x: number, y: number, z: number, r: number, c: RGB, k = 1, dir?: [number, number, number], cone = 0.6): void => p.glow(x, y, z, r, c, k, dir, cone);
  const UP: [number, number, number] = [0, 1, 0];
  /** Leuchten im Raster: von (x0, z0) bis (x1, z1), alle sx bzw. sz Zellen */
  const grid = (x0: number, z0: number, x1: number, z1: number, sx: number, sz: number, c: RGB, r: number, k: number): void => {
    for (let z = z0; z <= z1; z += sz) for (let x = x0; x <= x1; x += sx) if (!'XШŦ'.includes(p.floor(x, z))) p.down(x, z, c, r, k);
  };

  // ---- Ankunft und Empore
  G(AX, 5.2, 7.5, 10, OPAL, 0.5);
  for (const x of [31, 41]) G(x, 3.6, 7.5, 5, LAMP, 0.26);
  G(AX, 3.3, 3, 2.6, LAMP, 0.8);
  G(29.3, 3, 8, 3.4, LAMP, 0.26);
  for (const x of [22, 27, 32, 39, 44, 49]) p.down(x, 12, OPAL, 5, 0.42);
  for (const z of [16, 20, 24, 28, 32]) p.down(22, z, OPAL, 4.6, 0.42);

  // ---- Schreibsaal: die Decke strahlt bis auf den Boden, unter den Blättern hängt warmes Licht
  for (const z of [18, 25, 32, 39]) {
    G(AX, 6.2, z, 15, OPAL, 0.19);
    for (const x of [26.2, 45.8]) G(x, 6, z, 13, OPAL, 0.19);
  }
  for (const z of [26, 32, 38.5]) for (const x of [30, 42]) G(x, 3.4, z, 7, OPAL, 0.24);
  for (const z of [23, 29, 35]) {
    for (const x of [30, 42]) {
      for (const a of [-1.5, 1.5]) G(x + a, 2.9, z, 3.6, LAMP, 0.22, UP, 0.7);
      for (const a of [-2, 2]) G(x + a, 2.2, z, 4.4, LAMP, 0.16);
    }
  }
  for (const x of [28.9, 43.1]) {
    G(x, 1.6, 18.8, 5, OPAL, 0.32);
    G(x, 3.4, 16, 4.6, OPAL, 0.25);
  }
  G(AX, 1.5, 26, 5, LAMP, 0.28);
  G(AX, 1.5, 34, 5, LAMP, 0.28);
  G(34, 2.4, 29.8, 4, TEAL, 0.4);
  G(38, 2.4, 29.8, 4, TEAL, 0.4);
  G(AX, 4.2, 38.8, 7, CORAL, 0.36);
  for (const x of [26.5, 29.5, 32.5, 39.5, 42.5, 45.5]) G(x, 1.9, 41.3, 4, LAMP, 0.32);
  p.down(22, 40, OPAL, 6, 0.6);

  // ---- Registratur: Oberlicht über der Grube, sonst dämmrig warm zwischen den Schränken
  G(10.5, 6, 24.5, 8.5, OPAL, 0.8);
  for (const [x, z] of [
    [2, 14],
    [7, 12],
    [12, 13],
    [18, 16],
    [2, 20],
    [2, 28],
    [18, 23],
    [18, 29],
    [4, 32],
    [9, 33],
    [14, 32],
    [7, 16],
    [14, 19],
    [6, 30],
    [15, 30],
  ]) p.down(x, z, LAMP, 5, 0.55);
  G(8.5, 1.9, 24.5, 2.6, GREEN, 0.4);
  G(12.5, 1.9, 24.5, 2.6, GREEN, 0.4);

  // ---- Raucherzimmer und Waschraum
  G(9, 4.2, 6.4, 6, LAMP, 0.7);
  for (const [x, z] of [
    [4, 4],
    [13, 5],
    [13, 9],
    [7, 9],
  ]) p.down(x, z, AMBER, 4.4, 0.5);
  G(4.4, 2.8, 7, 3, LAMP, 0.6);
  grid(17, 5, 21, 8, 4, 3, OPAL, 4.6, 0.26);
  G(18, 3, 8.8, 3, OPAL, 0.3);

  // ---- Büros und Gang
  for (const [k, z] of [17, 23, 29, 35].entries()) p.down(50, z, k === 2 ? AMBER : OPAL, 5, k === 2 ? 0.5 : 0.75);
  for (const x of [48, 51]) p.down(x, 40, OPAL, 4.6, 0.55);

  // ---- Rohrpost, Botenzimmer, Buchhaltung
  G(10, 4.4, 43, 8, OPAL, 0.7);
  for (const [x, z] of [
    [4, 36],
    [10, 36],
    [16, 37],
    [2, 43],
    [16, 44],
    [8, 47],
    [15, 48],
    [6, 50],
  ]) p.down(x, z, OPAL, 5, 0.5);
  G(5.6, 1, 36.3, 3, TEAL, 0.4);
  G(2.4, 1, 40, 3, TEAL, 0.4);
  grid(22, 45, 26, 50, 3, 4, LAMP, 5, 0.6);
  grid(46, 44, 50, 50, 4, 3, OPAL, 5, 0.6);

  // ---- Zeichensaal: Tag aus Milchglas im Sägedach
  for (const z of [12.4, 16.4, 20.4, 24.2]) for (const x of [56, 60, 64, 68]) G(x, 5.2, z, 6.4, [0.96, 0.98, 0.9], 0.4);
  p.down(52, 12, OPAL, 4, 0.6);
  G(62.5, 3.9, 18, 4.4, LAMP, 0.25);
  // ---- Lichtpauserei blau, Dunkelkammer rot
  G(55.4, 3, 6.6, 5, BLUE, 0.85);
  G(58.5, 3.1, 7.4, 5, BLUE, 0.7);
  p.down(58, 9, OPAL, 4.4, 0.4);
  p.down(60, 4, OPAL, 4.4, 0.35);
  for (const [x, z] of [
    [65, 5],
    [68, 8],
    [65, 8],
  ]) G(x, 3.2, z, 5, RED, 0.75);

  // ---- Fernamt und Kassenhalle
  G(62, 3.4, 32, 7, OPAL, 0.7);
  for (const [x, z] of [
    [56, 28],
    [56, 32],
    [56, 36],
    [65, 29],
    [68, 34],
    [65, 36],
    [60, 36],
  ]) p.down(x, z, LAMP, 4.6, 0.55);
  G(55.2, 1.8, 32, 3.4, AMBER, 0.5);
  G(69.2, 1.8, 34, 3.4, AMBER, 0.5);
  G(62.5, 5.6, 45, 12, OPAL, 0.8);
  for (const x of [56, 69]) for (const z of [43, 47]) G(x, 3.4, z, 6, OPAL, 0.35);
  for (const [x, z] of [
    [55, 41],
    [55, 49],
    [69, 40],
    [69, 50],
    [62, 51],
  ]) p.down(x, z, OPAL, 5.4, 0.5);
  // ---- Tresor: das Gold wirft das Licht zurück
  for (const [x, z] of [
    [62, 55],
    [68, 55],
    [62, 60],
    [68, 61],
  ]) p.down(x, z, [0.86, 0.94, 1], 4.6, 0.5);
  G(65.3, 2.3, 58, 6, LAMP, 1.1);
  G(64, 1.4, 53.3, 2.6, LAMP, 0.5);

  // ---- Direktion
  G(AX, 3, 45.9, 6, OPAL, 0.94);
  for (const x of [30, 41]) for (const z of [44, 47]) p.down(x, z, LAMP, 4.6, 0.68);
  for (const x of [31, 41]) G(x, 3.6, 51, 4.6, LAMP, 0.74);
  G(AX, 5.4, 55.5, 7.5, OPAL, 0.8);
  for (const x of [29, 42]) p.down(x, 55, LAMP, 5, 0.42);
  G(AX, 3.3, 51, 2.6, LAMP, 0.6);
  G(AX, 5.6, 63, 8, OPAL, 1.08);
  for (const [x, z] of [
    [29, 60],
    [42, 60],
    [29, 65],
    [42, 65],
  ]) p.down(x, z, LAMP, 5, 0.74);
  G(16.5, 5.4, 60.5, 8, OPAL, 1.08);
  for (const [x, z] of [
    [9, 55],
    [16, 55],
    [23, 56],
    [9, 64],
    [16, 65],
    [23, 64],
  ]) p.down(x, z, LAMP, 5, 0.81);
  G(9.4, 2.8, 60.9, 3.4, LAMP, 0.81);
  for (const [x, z] of [
    [47, 55],
    [52, 55],
    [47, 61],
    [51, 65],
    [56, 59],
  ]) p.down(x, z, LAMP, 5, 0.81);
  G(51.5, 4.6, 61.5, 9, OPAL, 0.68);

  // ---- Terrasse: Mond und Laternen, von unten die Straße
  for (const x of [9, 20, 34, 48, 58]) G(x, 3.9, 69.2, 6, LAMP, 0.42);
  for (const x of [12, 28, 44, 60]) G(x, 6, 70, 9, MOON, 0.3);
  for (const [x, c] of [
    [14, CORAL],
    [30, TEAL],
    [46, AMBER],
    [60, RED],
  ] as [number, RGB][]) G(x, 4.4, 74, 8, c, 0.9);

  // ---- Treppenhäuser
  for (const [x, y, z] of [
    [25.5, 3.7, 7.5],
    [46.5, 3.7, 7.5],
    [2.5, 1.7, 49.5],
    [69.5, 2.7, 28.5],
    [5.5, 3.7, 56.5],
  ]) G(x, y, z, 3.8, [0.86, 0.94, 0.8], 0.8);
}

const P1 = plan();

export const ETAGE1: ArenaDef = checkFloor(P1, {
  id: 'turm1',
  name: 'KONTOR',
  where: 'IM KONTOR',
  unlockWave: 0,
  cells: P1.cells(),
  map: P1.map,
  heights: P1.heights,
  lintelTex: T.E1_JAMB,
  capTex: T.E1_RAIL_TOP,
  rimTex: T.E1_ASHLAR_UP,
  bankTex: T.E1_ASHLAR_UP,
  stacked: true,
  readable: true,
  flanks: false,
  doorSlide: true,
  doorCol: (x, z) => P1.doorCol(x, z),
  doorLook: (x, z) => P1.doorLook(x, z),
  lightReach: 24,
  lightBudget: 30,
  rain: true,
  mirrors: [
    { y: 2, x0: 20, z0: 4.5, x1: 51, z1: 14, k: 0.8 },
    { y: 0, x0: 20, z0: 14, x1: 53, z1: 42, k: 0.8 },
    { y: 0, x0: 53, z0: 38, x1: 71, z1: 52, k: 0.85 },
    { y: 2, x0: 26.5, z0: 52.5, x1: 45, z1: 58, k: 0.95 },
    { y: 2, x0: 5, z0: 67.5, x1: 61, z1: 77, k: 0.95 },
  ],
  fixed: () => P1.fixed,
  start: { x: 36, z: 2.9, yaw: Math.PI / 2 },
  altar: { x: 36, z: 38 },
  tip: 'HINUNTER IN DEN SCHREIBSAAL - DIE BANDE SITZT AN DEN TISCHEN',
  tipCol: [1, 0.86, 0.6],
  musicKey: 2,
  theme: {
    ...TOWER_THEME,
    fog: [0.075, 0.068, 0.062],
    fogDensity: 0.008,
    ambient: [0.43, 0.41, 0.375],
    moonCol: [0.12, 0.14, 0.2],
    glow: [0, 0, 0],
    sky: { ...TOWER_THEME.sky, top: [0.01, 0.014, 0.045], horizon: [0.14, 0.09, 0.15], auroraA: [0.2, 0.1, 0.16], auroraB: [0.1, 0.08, 0.2], halo: [0.1, 0.1, 0.18], ridge: [0.016, 0.016, 0.034] },
  },
  tower: {
    no: 1,
    waves: [
      {
        grade: 3,
        plan: { cost: 24, rate: 0.6, room: 0.5, shape: 'steady' },
        cast: [
          { type: 'thug', weight: 5, max: 7 },
          { type: 'gunner', weight: 3, max: 4 },
          { type: 'merc', weight: 0.7, max: 1 },
          { type: 'trooper', weight: 0.7, max: 1 },
        ],
      },
      {
        grade: 3,
        plan: { cost: 30, rate: 0.6, room: 0.55, shape: 'surges' },
        cast: [
          { type: 'thug', weight: 5, max: 8 },
          { type: 'gunner', weight: 3, max: 4 },
          { type: 'merc', weight: 1.1, max: 2 },
          { type: 'trooper', weight: 1, max: 2 },
          { type: 'heavy', weight: 0.4, max: 1 },
        ],
        tip: 'DER OSTFLÜGEL IST OFFEN - ZEICHENSAAL, FERNAMT, KASSENHALLE',
        depot: { x: 36, z: 38 },
      },
      {
        grade: 4,
        plan: { cost: 38, rate: 0.65, room: 0.55, shape: 'swell' },
        cast: [
          { type: 'thug', weight: 5, max: 8 },
          { type: 'gunner', weight: 3, max: 4 },
          { type: 'merc', weight: 1.3, max: 2 },
          { type: 'trooper', weight: 1.2, max: 2 },
          { type: 'heavy', weight: 0.6, max: 2 },
        ],
        tip: 'LETZTE WELLE - DIE DIREKTION IST OFFEN',
        depot: { x: 35, z: 62 },
      },
    ],
    posts: [
      { type: 'thug', x: 31, z: 12.4 },
      { type: 'gunner', x: 36, z: 16.2 },
      { type: 'thug', x: 22.6, z: 25.5 },
      { type: 'thug', x: 27.2, z: 24.6 },
      { type: 'thug', x: 44.4, z: 30.5 },
      { type: 'trooper', x: 36, z: 40.3 },
      { type: 'thug', x: 22.4, z: 39.6 },
      { type: 'gunner', x: 10.5, z: 22.6 },
      { type: 'thug', x: 4.6, z: 24.6 },
      { type: 'merc', x: 10.4, z: 6.6 },
      { type: 'thug', x: 9.5, z: 40.6 },
      { type: 'gunner', x: 8.6, z: 46.4 },
      { type: 'thug', x: 49.4, z: 36 },
      { type: 'thug', x: 48.6, z: 46.9 },
    ],
    entries: [
      { x: 25.5, z: 7.5 },
      { x: 46.5, z: 7.5 },
      { x: 2.5, z: 49.5 },
      { x: 69.5, z: 28.5 },
      { x: 5.5, z: 56.5 },
    ],
    locks: [
      { name: 'TRESOR', doors: [{ x: 64, z: 52.5 }], kills: 18, gift: { x: 65.5, z: 58.5 } },
      {
        name: 'OSTFLÜGEL',
        doors: [
          { x: 51.5, z: 13 },
          { x: 53.5, z: 40 },
          { x: 53.5, z: 48 },
        ],
        wave: 1,
        posts: [
          { type: 'thug', x: 57.4, z: 17.6 },
          { type: 'gunner', x: 62.4, z: 20.8 },
          { type: 'thug', x: 67.4, z: 22.4 },
          { type: 'thug', x: 60.2, z: 8.4 },
          { type: 'merc', x: 66.6, z: 8.4 },
          { type: 'thug', x: 58.8, z: 32 },
          { type: 'gunner', x: 64.8, z: 31.4 },
          { type: 'thug', x: 56, z: 46 },
          { type: 'trooper', x: 65.4, z: 47.6 },
        ],
      },
      {
        name: 'DIREKTION',
        doors: [{ x: 36, z: 42.5 }],
        card: 2,
        posts: [
          { type: 'gunner', x: 36, z: 46.5 },
          { type: 'heavy', x: 36, z: 55.2 },
          { type: 'thug', x: 38.6, z: 60.4 },
          { type: 'merc', x: 36, z: 65.6 },
          { type: 'thug', x: 16.6, z: 57.2 },
          { type: 'gunner', x: 50, z: 62 },
          { type: 'thug', x: 22.5, z: 69.2 },
        ],
      },
    ],
    arrive: { x: 36, z: 3 },
    exit: { x: 36, z: 51, r: 1 },
    view: { x: 36, z: 12.5 },
  },
  lights: () => {
    const L: LightDef[] = [];
    shine(L, 66, 3.2, 4, 3, RED, 0.4, 'blink');
    return L;
  },
  props: () => scenery(),
});

/** Die Kulisse, Raum für Raum */
function scenery(): PropDef[] {
  const R: PropDef[] = P1.props.map((q) => ({ ...q }));
  type At = [number, number];
  const one = (sprite: string, x: number, y: number, z: number, w: number, o: Partial<PropDef> = {}): void => void R.push({ sprite, x, y, z, w, ...o });
  const all = (sprite: string, y: number, w: number, at: At[], o: Partial<PropDef> = {}): void => at.forEach(([x, z], i) => one(sprite, x, y, z, w, { phase: i * 1.3, ...o }));
  const wallAt = (sprite: string, x: number, y: number, z: number, w: number, from: 'n' | 's' | 'w' | 'e', o: Partial<PropDef> = {}): void => onWall(R, sprite, x, y, z, w, from, o);
  const flat = (sprite: string, x: number, y: number, z: number, w: number, rot = 0, o: Partial<PropDef> = {}): void => onFloor(R, sprite, x, y, z, w, rot, o);
  /** Schild über einer Tür */
  const label = (id: string, x: number, y: number, z: number, w: number, from: 'n' | 's' | 'w' | 'e'): void => wallAt('e1s' + id, x, y, z, w, from, { glow: 0.35 });
  /** Rohrpostleitung über diese Punkte; an ihrem Ende ein Trichter */
  let line = 0;
  const pipe = (pts: [number, number, number][], end = false): void => {
    const len = (a: [number, number, number], b: [number, number, number]): number => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += len(pts[i - 1], pts[i]);
    let done = 0;
    line++;
    for (let i = 1; i < pts.length; i++) {
      const [x, y, z] = pts[i - 1];
      R.push({ sprite: '', x, y, z, w: 0.085, to: pts[i], role: 'rohrpost', phase: done, h: total, rate: line * 0.37 });
      done += len(pts[i - 1], pts[i]);
    }
    const q = pts[pts.length - 1];
    if (end) one('e1trichter', q[0], q[1] - 0.12, q[2], 0.36, { hang: true });
  };
  const spin = (x: number, y: number, z: number, w = 1.7, rate = 3): void => void R.push({ sprite: '', x, y, z, w, role: 'ventilator', rate, phase: x });
  /** Sprite mit eigener Höhe: Blumen, Lampen, Telefone auf Tischen (halber Schritt über dem Boden) */
  const desk = (base: number, list: [string, number, number, number, Partial<PropDef>?][]): void => {
    for (const [s, x, z, w, o] of list) one(s, x, base + 0.5, z, w, o);
  };
  const FAR = { far: true };
  const LIT = { glow: 0.7 };

  // ================================================================ Ankunft
  for (const [z, rate] of [
    [7.5, 0.44],
    [8.5, -0.44],
  ]) R.push({ sprite: '', x: 28.2, y: 2, z, w: 0.96, h: 2, face: [0, -1], role: 'paternoster', rate, phase: z });
  // (es hängt frei: von hinten weist es zurück)
  wallAt('e1ssaal', 36, 3.56, 10.96, 1.9, 'n', { glow: 0.35, back: 'e1saufzug' });
  one('e1krone', 34, 5.75, 7.9, 1.5, { hang: true, glow: 0.5 });
  one('e1krone', 38, 5.75, 7.9, 1.5, { hang: true, glow: 0.5 });
  desk(2, [
    ['e0telefon', 41.5, 7.2, 0.36],
    ['twbanker', 41.4, 8.4, 0.42, LIT],
    ['e0glocke', 41.3, 6.6, 0.26],
    ['e1akten0', 41.6, 9.4, 0.4],
  ]);
  one('e1stuhl0', 42.5, 2, 7.6, 0.6);
  all('e0palme0', 2.44, 1.7, [
    [29.6, 5.5],
    [42.4, 5.5],
  ]);
  all('e0farn', 2.44, 1, [
    [30.5, 5.5],
    [41.5, 5.6],
  ]);
  one('e1steh', 31.4, 2, 10.5, 0.44, { glow: 0.12 });
  one('e1mantel', 42.4, 2, 10.4, 0.7);
  wallAt('e1uhr0', 43, 3.1, 7.5, 0.62, 'w', { glow: 0.4 });
  for (const [k, x] of [30, 42].entries()) wallAt('e1bild' + k * 2, x, 2.9, 5, 0.66, 's');
  for (const [k, x] of [32, 40].entries()) wallAt('e0zeiger', x, 3.56, 5, 0.9, 's', { frames: 6, rate: 0.4 + k * 0.1, phase: k * 2, glow: 0.3 });

  // ================================================================ Empore
  label('raucher', 21.98, 3.56, 11, 1.6, 's');
  label('wasch', 21.98, 3.8, 11, 1.4, 's');
  label('registratur', 21, 3.56, 16, 1.9, 'e');
  label('registratur', 21, 3.56, 30, 1.9, 'e');
  label('zeichen', 51, 3.56, 13, 1.9, 'w');
  for (const [x, k] of [
    [24, 0],
    [29.4, 1],
    [42.6, 2],
    [49.4, 0],
  ]) wallAt('e1bild' + k, x, 2.95, 11, 0.62, 's');
  all('e1bueste', 2, 0.56, [
    [21.5, 13.5],
    [21.6, 19.5],
  ]);
  all('e1steh', 2, 0.44, [
    [21.4, 11.5],
    [50.5, 11.5],
    [21.4, 23.5],
    [21.4, 32.5],
  ], { glow: 0.12 });
  one('e0kugel', 27.6, 2, 11.5, 0.7);
  one('e0kugel', 44.4, 2, 11.5, 0.7);
  one('e1karren', 21.6, 2, 26.4, 0.95);
  one('e0monstera', 21.4, 2, 21.6, 0.9);
  all('e1pendel', 4, 0.8, [
    [22.5, 15.5],
    [22.5, 21.5],
    [22.5, 27.5],
    [28.5, 12.5],
    [43.5, 12.5],
    [49, 12.5],
  ], { hang: true, glow: 0.5 });

  // ================================================================ Schreibsaal
  // das Relief mit der Uhr über dem Portal, Fahnen zu beiden Seiten; gegenüber der Name des Hauses
  wallAt('e1relief', 36, 2.35, 42, 8.6, 'n', { glow: 0.12, far: true });
  for (const x of [29.5, 42.5]) wallAt('e1fahne', x, 2.6, 42, 1.1, 'n', { far: true });
  for (const z of [22, 30, 36]) wallAt('e1fahne', 47, 2.9, z, 1, 'w', { far: true });
  label('direktion', 36, 2.06, 42, 1.9, 'n');
  label('boten', 23, 1.6, 42, 1.5, 'n');
  label('buch', 49, 1.6, 42, 1.5, 'n');
  label('post', 20, 1.6, 40, 1.4, 'e');
  label('kasse', 53, 1.6, 40, 1, 'w');
  wallAt('e0name', 36, 4.55, 14, 5.2, 's', { glow: 0.5, far: true });
  // auf den Tischen: Schreibmaschinen, Lampen, Akten; davor die Stühle
  const seat = (x: number, z: number, k: number): void => one('e1stuhl' + (k & 1), x, 0, z, 0.58);
  for (const z of [20, 26, 32]) {
    for (const m of [0, 1]) {
      const mx = (x: number): number => (m ? 72 - x : x);
      desk(0, [
        ['e0schreib', mx(28.5), z + 0.55, 0.48],
        ['e0schreib', mx(30.6), z + 0.5, 0.48],
        ['twbanker', mx(31.6), z + 0.45, 0.42, LIT],
        [(z + m) % 4 ? 'e1akten0' : 'e1akten1', mx(28.2), z + 0.25, 0.36],
      ]);
      seat(mx(28.5), z - 0.4, z + m);
      seat(mx(30.6), z - 0.45, z + m + 1);
    }
  }
  for (const z of [24, 30]) for (const x of [32.5, 39.5]) {
    desk(0, [
      ['e0schreib', x, z + 0.5, 0.48],
      ['e0telefon', x, z + 1.4, 0.34],
      ['twbanker', x + 0.2, z + 1, 0.4, LIT],
    ]);
    seat(x > 36 ? x + 0.8 : x - 0.8, z + 0.7, z + 1);
  }
  for (const z of [38, 40]) for (const m of [0, 1]) {
    const mx = (x: number): number => (m ? 72 - x : x);
    desk(0, [
      ['e0schreib', mx(27.6), z + 0.5, 0.48],
      ['twbanker', mx(28.6), z + 0.5, 0.42, LIT],
      ['e0schreib', mx(30.6), z + 0.5, 0.48],
      ['e1akten1', mx(31.6), z + 0.4, 0.38],
    ]);
    seat(mx(27.6), z - 0.35, z >> 1);
    seat(mx(30.6), z - 0.35, (z >> 1) + m);
  }
  all('e1korb', 0, 0.34, [
    [29.5, 20.4],
    [42.4, 26.6],
    [29.5, 32.5],
    [29.4, 38.5],
    [42.6, 40.5],
    [31.5, 25.2],
  ]);
  // die Insel der Aufsicht
  desk(0.25, [
    ['e0telefon', 33.5, 28.6, 0.36],
    ['e1ticker', 33.5, 30.4, 0.44],
    ['twbanker', 38.5, 29, 0.42, LIT],
    ['e1akten0', 38.5, 30.8, 0.4],
    ['e0glocke', 34.6, 32.5, 0.26],
    ['e0telefon', 37.5, 27.5, 0.36],
  ]);
  all('e0kugel', 0.69, 0.62, [
    [33.5, 27.5],
    [38.5, 27.5],
    [33.5, 32.5],
    [38.5, 32.5],
  ]);
  // Grün an den Seiten, Stehleuchten
  for (const [s, x, z, w] of [
    ['e0palme0', 25.5, 19.6, 2.2],
    ['e0farn', 25.5, 20.6, 1],
    ['e0palme1', 46.5, 20.5, 2],
    ['e0monstera', 46.5, 26.5, 1.1],
    ['e0palme0', 46.5, 32.5, 2],
    ['e0farn2', 46.5, 38.5, 1.1],
    ['e0palme1', 20.5, 38.5, 1.7],
    ['e0monstera', 24.5, 41.5, 1.1],
  ] as [string, number, number, number][]) one(s, x, 0.44, z, w, w > 1.5 ? FAR : {});
  for (const [z, y] of [
    [15.5, 1.7],
    [16.5, 1.2],
    [17.5, 0.7],
  ]) for (const [k, x] of [25.5, 26.4, 45.6, 46.5].entries()) one(['e0farn', 'e0vase1', 'e0farn2', 'e0monstera', 'e0vase3'][(k + Math.floor(z)) % 5], x, y, z, (k + Math.floor(z)) % 5 === 1 || (k + Math.floor(z)) % 5 === 4 ? 0.7 : 0.95);
  all('e1steh', 0, 0.44, [
    [25.4, 23.5],
    [25.4, 27.5],
    [46.6, 24],
    [46.6, 35.4],
    [33.4, 41.5],
    [38.6, 41.5],
  ], { glow: 0.12 });
  one('e1wasser', 25.4, 0, 31.5, 0.5);
  one('e1karren', 32.6, 0, 36.2, 0.95);
  one('e1karren', 44.4, 0, 37.2, 0.95);
  all('e1taenzerin', 1, 0.5, [
    [25.5, 29.6],
    [25.5, 30.5],
  ]);
  all('e1adler', 2.5, 0.9, [
    [31.5, 18.5],
    [40.5, 18.5],
  ], FAR);
  for (const [x, z, r] of [
    [27.5, 23.6, 0.4],
    [43.6, 31.6, 2],
    [34.2, 21, 1.1],
    [39.6, 36.6, 0.2],
    [30.4, 37, 2.4],
  ]) flat('twpapier' + (Math.floor(x) & 1), x, 0, z, 0.6, r);
  // Leitungen unter der Lichtdecke
  pipe([
    [35.1, 6.4, 29.3],
    [34.2, 6.4, 29.3],
    [34.2, 6.4, 19.7],
    [25.4, 6.4, 19.7],
    [25.4, 1.1, 19.7],
  ], true);
  pipe([
    [46.4, 1.1, 21.4],
    [46.4, 6.4, 21.4],
    [46.4, 6.4, 19.7],
    [37.8, 6.4, 19.7],
    [37.8, 6.4, 29.3],
    [36.9, 6.4, 29.3],
  ]);
  pipe([
    [36.9, 6.4, 30.7],
    [37.8, 6.4, 30.7],
    [37.8, 6.4, 38.5],
    [46.4, 6.4, 38.5],
    [46.4, 1.1, 38.5],
  ], true);
  pipe([
    [35.1, 6.4, 30.7],
    [34.2, 6.4, 30.7],
    [34.2, 6.4, 38.5],
    [25.6, 6.4, 38.5],
    [25.6, 3.1, 38.5],
    [14.5, 3.1, 38.5],
    [14.5, 0.9, 38.5],
  ], true);

  // ================================================================ Registratur
  for (const [x, y, z, f] of [
    [4.05, 2, 16, [0, 1]],
    [12.5, 2, 14.95, [1, 0]],
    [17.95, 2, 21.6, [0, 1]],
    [6.4, 2, 30.95, [1, 0]],
  ] as [number, number, number, [number, number]][]) one('e1leiter', x, y, z, 0.52, { face: f });
  desk(1, [
    ['twbanker', 8.5, 23.5, 0.44, LIT],
    ['twbanker', 8.5, 25.4, 0.44, LIT],
    ['twbanker', 12.5, 23.5, 0.44, LIT],
    ['twbanker', 12.5, 25.4, 0.44, LIT],
    ['e1akten0', 8.4, 24.5, 0.42],
    ['e1akten1', 12.6, 24.5, 0.42],
  ]);
  one('e0globus', 10.5, 2, 24.5, 0.8);
  all('e1stuhl1', 1, 0.58, [
    [7.5, 23.7],
    [7.5, 25.3],
    [13.5, 24],
    [13.6, 25.5],
  ]);
  one('e1krone', 10.5, 6.75, 24.5, 2.2, { hang: true, glow: 0.5, far: true });
  for (const [x, z, k] of [
    [3.5, 14.6, 0],
    [3.4, 17.4, 1],
    [6.6, 14.5, 1],
    [10.5, 14.2, 0],
    [13.4, 15.5, 1],
    [15.4, 17.5, 0],
    [3.5, 22, 0],
    [3.5, 27.6, 1],
    [17.5, 22.4, 1],
    [6.6, 31.5, 0],
    [13.6, 31.5, 1],
    [17.5, 32, 0],
  ]) one('e1akten' + k, x, 3.5, z, 0.5);
  one('e1akten1', 19.4, 3, 20.5, 0.5);
  one('e0schreib', 19.5, 3, 22.6, 0.5);
  one('e1karren', 7.6, 2, 15.8, 0.95);
  one('e1karren', 4.6, 2, 30.4, 0.95);
  one('e1karren', 15.5, 2, 13.4, 0.95);
  wallAt('e1nstil', 1, 3.55, 24.5, 1.7, 'e', { glow: 0.8 });
  label('raucher', 9, 3.55, 12, 1.6, 's');
  for (const [x, z, r] of [
    [2.2, 19.6, 0.4],
    [8.6, 15.7, 1.8],
    [16.4, 19, 0.8],
    [11.8, 31.4, 2],
  ]) flat('twpapier' + (Math.floor(x) & 1), x, 2, z, 0.6, r);
  all('e0farn', 2, 0.8, [
    [19.4, 13.5],
    [1.5, 32.5],
  ]);

  // ================================================================ Raucherzimmer
  spin(8.8, 4.75, 6.2, 2.1, 2.2);
  one('e1barwagen', 13.4, 2, 5, 0.9);
  one('e1radio', 5.5, 2.5, 5.6, 0.62, { glow: 0.3 });
  desk(2, [
    ['e0kanne', 5.5, 7.6, 0.42],
    ['twbanker', 5.5, 6.7, 0.42, LIT],
    ['twbanker', 11.6, 5.4, 0.42, LIT],
    ['e0vase1', 8.5, 5.5, 0.46],
    ['e1taenzerin', 12.5, 5.4, 0.44],
  ]);
  for (const [k, z] of [4, 9].entries()) wallAt('e1bild' + (k + 1), 15, 2.95, z, 0.66, 'w');
  wallAt('e1wanduhr', 11.5, 3, 11, 0.9, 'n', { glow: 0.3 });
  wallAt('e0plakat0', 5, 2.5, 11, 0.8, 'n');
  one('e0palme0', 13.6, 2.44, 2.8, 1.6);
  one('e0farn', 14.4, 2.44, 3.6, 0.9);
  one('e0monstera', 13.7, 2.44, 10.4, 1);
  one('e0vase2', 14.5, 2.4, 10.4, 0.7);
  one('e1mantel', 10.8, 2, 10.4, 0.7);
  all('e1akten1', 3.5, 0.46, [
    [4.4, 2.5],
    [8.6, 2.5],
  ]);
  flat('e1teppich', 8.6, 2, 6.2, 3.6, 0.3);

  // ================================================================ Waschraum
  for (let x = 16.5; x < 20; x++) wallAt('e1spiegel', x, 2.85, 10, 0.9, 'n', { glow: 0.12 });
  one('e0monstera', 22.5, 2.44, 6.5, 1);
  one('e0vase3', 22.5, 2.4, 7.5, 0.7);
  one('e1korb', 20.5, 2, 9.4, 0.36);
  one('e1pendel', 19, 3.75, 6.5, 0.7, { hang: true, glow: 0.5 });

  // ================================================================ Büros am Saal, Gang
  desk(0, [
    ['e0telefon', 50.5, 16.4, 0.34],
    ['twbanker', 50.5, 17.4, 0.42, LIT],
    ['e0schreib', 49.6, 23.5, 0.48],
    ['twbanker', 50.6, 23.5, 0.42, LIT],
    ['e0schreib', 50.5, 28.5, 0.48],
    ['e1akten1', 50.5, 29.5, 0.42],
    ['twbanker', 50.5, 34.4, 0.42, LIT],
    ['e0telefon', 50.5, 35.5, 0.34],
  ]);
  all('e1stuhl0', 0, 0.58, [
    [51.4, 17],
    [50, 22.4],
    [51.4, 35],
  ]);
  one('e1stuhl1', 49.4, 0, 29, 0.58);
  wallAt('e1bild0', 53, 1.4, 17.5, 0.6, 'w');
  wallAt('e1plan0', 51, 1.1, 21, 0.9, 's');
  wallAt('e1wanduhr', 53, 1.5, 23, 0.7, 'w', { glow: 0.3 });
  wallAt('e0plakat1', 49, 0.9, 27, 0.66, 's');
  wallAt('e1bild1', 49.5, 0.95, 33, 0.6, 's');
  one('e0palme1', 52.5, 0.44, 25.5, 1.4);
  one('e0farn', 48.5, 0.44, 37.5, 0.9);
  one('e0vase0', 49.5, 0.4, 37.5, 0.7);
  spin(50.5, 2.5, 29.4, 1.5);
  flat('twpapier1', 51.4, 0, 28.4, 0.6, 1);
  flat('twpapier0', 49.2, 0, 30.6, 0.6, 2.2);
  one('e1steh', 52.5, 0, 41.4, 0.44, { glow: 0.12 });
  label('kasseost', 50, 1.7, 39, 1.1, 's');

  // ================================================================ Rohrpostzentrale
  for (let k = 0; k < 4; k++) {
    const x = 3.6 + k * 1.7,
      to = [7.6, 8.5, 11.5, 12.4][k];
    pipe([
      [x, 0.6, 35.5],
      [x, 3.1 - k * 0.12, 35.5],
      [x, 3.1 - k * 0.12, 37.6 + k * 0.5],
      [to, 3.1 - k * 0.12, 37.6 + k * 0.5],
      [to, 4.5, 41.4],
      [to, 4.5, 42.5],
      [to, 0.9, 42.5],
    ], true);
  }
  for (const z of [37.6, 39.4, 41.2]) pipe([
    [1.5, 0.6, z],
    [1.5, 3.2, z],
    [1.5, 3.2, 43],
    [7.6, 4.6, 43.4],
    [7.6, 0.95, 43.4],
  ]);
  one('e1adler', 10, 1, 43, 0.9);
  one('e1krone', 10, 5, 43, 1.8, { hang: true, glow: 0.5 });
  desk(0, [
    ['twbanker', 4.6, 38.5, 0.42, LIT],
    ['e1akten0', 6.4, 38.5, 0.42],
    ['twbanker', 12.6, 38.5, 0.42, LIT],
    ['e1akten1', 14.6, 38.4, 0.42],
    ['twbanker', 11, 47.5, 0.42, LIT],
    ['e0telefon', 13.4, 47.5, 0.34],
  ]);
  all('e1stuhl1', 0, 0.58, [
    [5, 39.5],
    [13, 39.5],
    [11.6, 46.5],
    [4.6, 36.6],
    [7.6, 36.6],
  ]);
  for (const [x, z] of [
    [3.4, 45.4],
    [5.4, 46.2],
    [12.6, 50.6],
    [14.4, 51.3],
    [9.4, 51],
  ]) one('e1sack', x, 0, z, 0.66);
  all('e1sack', 0.5, 0.62, [
    [1.6, 44.8],
    [16.6, 50.7],
    [10.6, 50.6],
  ]);
  all('e1karren', 0, 0.95, [
    [16, 40.6],
    [15.4, 46.4],
    [9, 45.4],
  ]);
  wallAt('e1wanduhr', 10, 2.4, 35, 1.1, 's', { glow: 0.3 });
  label('boten', 19, 1.6, 48, 1.4, 'w');
  wallAt('e0plakat2', 19, 0.9, 43.4, 0.8, 'w');
  flat('twpapier1', 8.4, 0, 40.4, 0.7, 0.5);
  flat('twpapier0', 13.4, 0, 44.6, 0.7, 2);
  flat('twpapier1', 15.6, 0, 42.4, 0.7, 1.2);
  R.push({ sprite: '', x: 3, y: 0.6, z: 42.6, w: 1, emit: 'steam' });

  // ================================================================ Botenzimmer, Buchhaltung
  one('e1radio', 23.5, 0.5, 47.5, 0.6, { glow: 0.3, sound: 'radio' });
  one('e0kanne', 22.6, 0.5, 47.6, 0.42);
  all('tw4hocker', 0, 0.42, [
    [22.4, 46.4],
    [24.3, 46.5],
    [23.4, 48.6],
  ]);
  wallAt('e1uhr0', 24, 1.4, 52, 0.6, 'n', { glow: 0.4 });
  wallAt('e0plakat1', 21.6, 0.9, 52, 0.8, 'n');
  all('e1sack', 0, 0.62, [
    [25.4, 50.8],
    [21.4, 44.4],
  ]);
  one('e1mantel', 26.4, 0, 47.9, 0.7);
  spin(24, 2.5, 47.6, 1.6);
  desk(0, [
    ['e0schreib', 46.6, 45.5, 0.48],
    ['twbanker', 47.6, 45.4, 0.42, LIT],
    ['e0schreib', 50.6, 45.5, 0.48],
    ['e1ticker', 51.5, 45.5, 0.42],
    ['twbanker', 46.5, 48.4, 0.42, LIT],
    ['e1akten0', 47.5, 48.5, 0.42],
    ['e0schreib', 50.5, 49.5, 0.48],
    ['twbanker', 51.6, 49.4, 0.42, LIT],
  ]);
  all('e1stuhl0', 0, 0.58, [
    [46.6, 46.5],
    [50.6, 46.6],
    [46.8, 47.4],
    [50.6, 48.4],
  ]);
  all('e1akten1', 1, 0.46, [
    [45.6, 51.5],
    [47.4, 51.5],
    [48.8, 51.5],
  ]);
  wallAt('e1wanduhr', 46, 1.5, 43, 0.8, 's', { glow: 0.3 });
  one('e0farn2', 52.4, 0, 51.4, 0.9);
  spin(48.6, 2.5, 47.4, 1.7);
  label('kasse', 53, 1.6, 48, 0.9, 'w');
  flat('twpapier0', 49.4, 0, 46.8, 0.6, 1);

  // ================================================================ Zeichensaal
  label('pausen', 58, 3.56, 12, 1.6, 's');
  label('dunkel', 67, 3.56, 12, 1.6, 's');
  label('fern', 62, 3.85, 24.96, 1.3, 'n');
  // das Modell der Stadt: in der Mitte der Turm, um ihn herum, was noch gebaut werden soll
  one('e1modell0', 62.5, 2.5, 18, 0.72, { tint: [0.5, 0.48, 0.44] });
  for (const [k, x, z, w] of [
    [1, 60.8, 16.6, 0.42],
    [2, 62, 16.5, 0.6],
    [1, 63.6, 16.8, 0.44],
    [2, 64.4, 17.8, 0.62],
    [1, 60.5, 18.2, 0.4],
    [2, 61.4, 19.3, 0.58],
    [1, 63.5, 19.4, 0.46],
    [1, 64.6, 19.3, 0.36],
    [2, 61.4, 17.6, 0.5],
    [1, 63.7, 18.3, 0.34],
  ]) one('e1modell' + k, x, 2.5, z, w, { tint: [0.5, 0.48, 0.44] });
  for (const z of [14, 18, 22]) for (const x of [55, 68]) {
    one('e1gelenk', x + 0.4, 2.5, z + 0.3, 0.52, { glow: 0.5 });
    one('e1stuhl1', x + 1.2, 2, z + 1.5, 0.58);
  }
  for (const [x, z] of [
    [60.4, 13.4],
    [63.4, 13.4],
    [60.4, 22.5],
    [63.6, 22.5],
  ]) one('e1gelenk', x, 2.5, z, 0.52, { glow: 0.5 });
  all('e1rollen', 2, 0.5, [
    [54.5, 16.5],
    [70.4, 16.4],
    [57.6, 13],
    [59.3, 23.4],
    [70.4, 23.4],
    [65.6, 24.4],
  ]);
  all('e1rollen', 2.5, 0.42, [
    [70.5, 13.5],
    [55.5, 24.5],
  ]);
  for (const [k, z] of [15.5, 18, 20.5].entries()) wallAt('e1plan' + k, 54, 3.05, z, 1.3, 'e');
  for (const [k, z] of [14.5, 17, 22.5].entries()) wallAt('e1plan' + ((k + 1) % 3), 71, 3.05, z, 1.3, 'w');
  for (const [k, x] of [55.5, 69].entries()) wallAt('e1plan' + (2 - k), x, 3.05, 25, 1.3, 'n');
  one('e1wasser', 54.5, 2, 21.6, 0.5);
  one('e0globus', 57.4, 2.5, 24.5, 0.56);
  for (const x of [57, 62.5, 68]) for (const z of [14.5, 18.5, 22.5]) one('e1pendel', x, P1.ceilAt(Math.floor(x), Math.floor(z)), z, 0.7, { hang: true, glow: 0.5 });
  for (const [x, z, r] of [
    [58.4, 17.4, 0.4],
    [66.4, 21.4, 1.8],
    [57.2, 20.6, 2.5],
  ]) flat('twpapier' + (Math.floor(x) & 1), x, 2, z, 0.7, r);

  // ================================================================ Lichtpauserei, Dunkelkammer
  for (const [k, x] of [56, 59.6].entries()) wallAt('e1plan' + k, x, 3, 3, 1.3, 's');
  wallAt('e1plan2', 61, 3, 11, 1.2, 'n');
  // Pausen hängen zum Trocknen an der Leine
  for (const [k, x] of [55.6, 57, 58.4, 59.8].entries()) one('e1plan' + (k % 3), x, 3.9, 9.4, 0.9, { hang: true, face: [1, 0] });
  for (const [k, z] of [4.4, 5.8, 8.6].entries()) one('e1plan' + ((k + 1) % 3), 66.6 + k * 0.5, 3.45, z, 0.85, { hang: true, face: [1, 0] });
  one('e1rollen', 60.5, 2, 9.6, 0.5);
  one('e1rollen', 56.6, 2, 9.8, 0.5);
  one('e1gelenk', 55.4, 2.5, 3.5, 0.5, { glow: 0.5 });
  wallAt('e1nbelicht', 67, 3.6, 11, 1.8, 'n', { glow: 0.8 });
  wallAt('e1nbelicht', 71, 3.4, 7.5, 1.6, 'w', { glow: 0.8 });
  one('e1stuhl0', 66.6, 2, 7.5, 0.58);
  one('e1korb', 69.4, 2, 10.4, 0.36);

  // ================================================================ Fernamt
  for (const [k, x] of [57.5, 58.9, 65.4, 66.6].entries()) wallAt('e1uhr' + k, x, 1.95, 27, 0.62, 's', { glow: 0.4 });
  for (const [k, z] of [30, 32, 34].entries()) wallAt('e1uhr' + ((k + 1) % 4), 71, 2.35, z, 0.56, 'w', { glow: 0.4 });
  spin(58.6, 3, 36, 1.7);
  spin(65.6, 3, 31, 1.7);
  one('e1krone', 62, 3.75, 32, 1.5, { hang: true, glow: 0.5 });
  all('e1stuhl0', 1, 0.56, [
    [55.5, 28.7],
    [55.4, 30.4],
    [55.5, 32.2],
    [55.4, 34],
    [58.5, 30],
    [58.5, 34],
    [65.4, 33],
    [65.4, 34.6],
    [69.4, 33],
    [69.4, 35.2],
  ]);
  desk(1, [
    ['e0telefon', 60.5, 30.6, 0.34],
    ['e1ticker', 60.5, 32, 0.42],
    ['e0telefon', 63.5, 31, 0.34],
    ['twbanker', 63.5, 32.4, 0.42, LIT],
    ['twbanker', 61.5, 33.5, 0.42, LIT],
    ['e1akten0', 62.6, 33.5, 0.4],
  ]);
  one('e0farn', 65.5, 1.44, 27.5, 0.9);
  one('e0vase2', 66.5, 1.4, 27.5, 0.7);
  one('e0monstera', 54.5, 1.44, 27.5, 1);
  one('e0farn2', 55.5, 1.44, 27.4, 0.9);
  one('e1wasser', 57.6, 1, 37.5, 0.5);
  all('e1akten1', 2, 0.44, [
    [54.5, 37.5],
    [56.4, 37.5],
  ]);
  label('kasse', 62, 2.62, 37.96, 1, 'n');
  label('zeichen', 62, 2.62, 27, 1.7, 's');

  // ================================================================ Kassenhalle
  one('e1krone', 62.5, 6.5, 45, 2.9, { hang: true, glow: 0.5, far: true });
  for (const [k, x] of [60.5, 61.5, 63.5, 64.5].entries()) for (const [z, f] of [
    [43.1, -1],
    [45.9, 1],
  ]) one('e1gitter' + k, x, 0.5, z, 0.98, { face: [f, 0] });
  for (const [k, z] of [41.5, 42.5, 44.5, 45.5, 47.5].entries()) one('e1gitter' + (k % 4), 69.1, 0.5, z, 0.98, { face: [0, 1] });
  for (const [k, x] of [59.5, 60.5, 66.5, 67.5, 68.5].entries()) one('e1gitter' + (k % 4), x, 0.5, 49.1, 0.98, { face: [-1, 0] });
  desk(0, [
    ['e0kasse', 60.6, 43.6, 0.44],
    ['e0kasse', 64.4, 45.4, 0.44],
    ['twbanker', 61.5, 45.5, 0.42, LIT],
    ['twbanker', 63.5, 43.5, 0.42, LIT],
    ['e0kasse', 60, 49.6, 0.44],
    ['e0kasse', 67.4, 49.6, 0.44],
    ['e1gold', 69.6, 44.4, 0.5],
    ['twbanker', 69.6, 46.4, 0.42, LIT],
  ]);
  all('e0kordel', 0, 0.42, [
    [58.4, 41.4],
    [58.4, 43],
    [58.4, 45],
    [58.4, 46.6],
    [66.6, 41],
    [66.6, 44],
    [66.6, 46],
  ]);
  wallAt('e1karte', 71, 2.1, 45, 3.6, 'w', { glow: 0.2 });
  label('tresor', 64, 2.15, 52, 1.2, 'n');
  label('fern', 62, 3.2, 39, 1.3, 's');
  for (const [k, x] of [56, 57.4, 68.4, 69.8].entries()) wallAt('e1uhr' + k, x, 2.2, 52, 0.7, 'n', { glow: 0.4 });
  for (const [s, x, z, w] of [
    ['e0palme0', 54.6, 51.4, 2],
    ['e0farn', 55.6, 51.4, 1],
    ['e0monstera', 56.5, 51.5, 1],
    ['e0palme1', 57.5, 39.5, 1.9],
    ['e0farn2', 56.4, 39.5, 1],
    ['e0palme0', 66.6, 39.5, 1.9],
    ['e0monstera', 67.6, 39.5, 1],
    ['e0vase1', 65.5, 39.5, 0.7],
  ] as [string, number, number, number][]) one(s, x, 0.44, z, w);
  wallAt('e1bild1', 54, 1.3, 44.5, 0.8, 'e');
  flat('twpapier1', 60, 0, 47.6, 0.7, 0.6);
  flat('twpapier0', 65.4, 0, 47.8, 0.7, 2.1);

  // ================================================================ Tresor
  all('e1gold', 0.5, 0.72, [
    [62.5, 57.6],
    [62.5, 59.3],
    [68.5, 57.6],
    [68.5, 59.4],
    [65.5, 61.6],
  ]);
  all('e1gold', 0, 0.66, [
    [63.6, 60.9],
    [67, 61],
    [61.4, 60.2],
  ]);
  all('e1sack', 0, 0.6, [
    [69.5, 57.6],
    [69.3, 58.6],
    [61.6, 54.6],
  ]);
  flat('twpapier0', 66, 0, 55.6, 0.6, 1);

  // ================================================================ Vorzimmer, Foyer der Direktion
  label('direktion', 36, 2.06, 52.97, 1.7, 's');
  desk(0, [
    ['e0telefon', 32.5, 45.4, 0.36],
    ['twbanker', 32.5, 46.5, 0.42, LIT],
    ['e0schreib', 39.5, 45.5, 0.48],
    ['twbanker', 39.5, 46.5, 0.42, LIT],
  ]);
  one('e1stuhl1', 31.4, 0, 46, 0.6);
  one('e1stuhl1', 40.6, 0, 46, 0.6);
  all('e0kugel', 0.44, 0.7, [
    [33.5, 48.5],
    [38.5, 48.5],
  ]);
  all('e1steh', 0, 0.44, [
    [29.5, 43.5],
    [42.5, 43.5],
    [29.5, 47.5],
    [42.5, 47.5],
  ], { glow: 0.12 });
  one('e1krone', 36, 3.5, 46, 1.2, { hang: true, glow: 0.5 });
  wallAt('e1uhr0', 36, 1.6, 49, 0.66, 'n', { glow: 0.4 });
  for (const x of [35, 37]) wallAt('e1bild' + (x - 35), x, 0.7, 49, 0.62, 'n');
  all('e1bueste', 3, 0.62, [
    [32.6, 57.5],
    [39.4, 57.5],
  ]);
  all('e1taenzerin', 3, 0.5, [
    [33.6, 57.5],
    [38.5, 57.5],
  ]);
  one('e1krone', 36, 6, 55.5, 2.2, { hang: true, glow: 0.5 });
  for (const [s, x, z, w] of [
    ['e0palme0', 27.6, 53.6, 1.9],
    ['e0farn', 28.6, 53.5, 1],
    ['e0palme1', 44.4, 53.6, 1.9],
    ['e0farn2', 43.4, 53.5, 1],
  ] as [string, number, number, number][]) one(s, x, 2.44, z, w);
  label('sitzung', 27, 3.56, 56, 1.8, 'e');
  label('bibliothek', 45, 3.56, 56, 1.6, 'w');
  for (const [k, x] of [34, 38].entries()) wallAt('e0zeiger', x, 3.4, 53, 0.9, 's', { frames: 6, rate: 0.4 + k * 0.1, phase: k * 2, glow: 0.3 });

  // ================================================================ Direktorzimmer
  flat('e1teppich', 36, 2, 61.6, 4.2, 0.1);
  one('e1lehne', 36, 2, 65.6, 0.72);
  desk(2, [
    ['e0telefon', 34.6, 64.5, 0.36],
    ['twbanker', 37.4, 64.4, 0.46, LIT],
    ['e1adler', 35.4, 64.6, 0.5],
    ['e1akten0', 36.7, 64.5, 0.4],
    ['e0vase1', 39.5, 63.5, 0.46],
  ]);
  one('e0globus', 32.6, 2, 65.4, 0.8);
  one('e1barwagen', 29.6, 2, 61, 0.9);
  one('e1radio', 42.4, 2, 61.2, 0.7, { glow: 0.3, sound: 'radio' });
  one('e1fernrohr', 38.6, 2, 66, 0.8);
  one('e1krone', 36, 6.5, 63, 2.4, { hang: true, glow: 0.5 });
  wallAt('e1karte', 44, 3, 63.4, 3.4, 'w', { glow: 0.2 });
  wallAt('e1bild0', 28, 3.05, 61.4, 0.9, 'e');
  one('e0palme1', 43.4, 2.44, 66.4, 1.8);
  one('e0palme0', 28.6, 2.44, 66.4, 1.8);
  label('terrasse', 31, 3.56, 67, 1.4, 'n');
  all('e1akten1', 3.5, 0.46, [
    [29.4, 59.5],
    [42.6, 59.5],
  ]);
  one('e1taenzerin', 41.6, 3.5, 59.5, 0.5);
  one('e1bueste', 28.6, 3.5, 59.5, 0.46);

  // ================================================================ Sitzungssaal
  for (let x = 13.5; x < 21; x += 1.4) {
    one('e1lehne', x, 2, 58.5, 0.62);
    one('e1lehne', x, 2, 63.6, 0.62);
  }
  one('e1lehne', 11.4, 2, 61, 0.7);
  one('e1lehne', 22.6, 2, 61, 0.7);
  desk(2, [
    ['twbanker', 13.4, 61, 0.42, LIT],
    ['e0vase1', 16.8, 61, 0.5],
    ['twbanker', 20.4, 61, 0.42, LIT],
    ['e0telefon', 12.4, 60.6, 0.34],
    ['e1akten0', 18.4, 60.2, 0.4],
    ['e0kanne', 15, 61.4, 0.4],
    ['e1akten1', 19.6, 61.7, 0.4],
  ]);
  one('e1krone', 15, 6, 60.5, 2.1, { hang: true, glow: 0.5 });
  one('e1krone', 19, 6, 60.5, 2.1, { hang: true, glow: 0.5 });
  for (const [k, x] of [11, 16, 22].entries()) wallAt('e1bild' + k, x, 3, 54, 0.86, 's');
  for (const [s, x, z, w] of [
    ['e0palme0', 24.6, 54.6, 1.8],
    ['e0palme1', 25.4, 66.4, 1.8],
    ['e0monstera', 8.6, 66.4, 1.1],
    ['e0farn', 9.5, 66.5, 1],
  ] as [string, number, number, number][]) one(s, x, 2.44, z, w);
  one('e1barwagen', 9.4, 2, 57.4, 0.9);
  all('e1taenzerin', 3, 0.5, [
    [8.5, 59.5],
    [8.5, 62.5],
  ]);
  label('terrasse', 17, 3.56, 67, 1.4, 'n');
  one('e1steh', 25.4, 2, 58.6, 0.44, { glow: 0.12 });
  one('e1steh', 25.4, 2, 62.4, 0.44, { glow: 0.12 });

  // ================================================================ Bibliothek
  one('e1feuer', 57.9, 2.02, 62, 1.3, { frames: 4, rate: 9, glow: 1, face: [0, 1] });
  one('e1leiter', 50, 2, 66.9, 0.52, { face: [1, 0] });
  one('e1leiter', 46.1, 2, 57.4, 0.52, { face: [0, 1] });
  desk(2, [
    ['twbanker', 51.6, 59.6, 0.44, LIT],
    ['twbanker', 52.5, 60.6, 0.44, LIT],
    ['e1akten0', 51.5, 60.5, 0.42],
    ['twbanker', 55.5, 65.5, 0.42, LIT],
  ]);
  one('e0globus', 48.6, 2, 64.6, 0.8);
  one('e0kaefig0', 56.6, 2.5, 65.6, 0.5);
  all('e1stuhl1', 2, 0.58, [
    [50.4, 59.6],
    [53.5, 60.4],
  ]);
  one('e1bueste', 47, 3.5, 59.5, 0.5);
  one('e1taenzerin', 55.4, 3.5, 57.5, 0.5);
  one('e1krone', 51.5, 5.75, 60.4, 1.7, { hang: true, glow: 0.5 });
  spin(49, 5, 65, 1.6, 2.4);
  one('e0palme0', 57.4, 2.44, 54.6, 1.7);
  one('e0monstera', 46.6, 2.44, 66.4, 1.1);
  wallAt('e1wanduhr', 58, 3.7, 62, 1.1, 'w', { glow: 0.3 });
  label('terrasse', 52, 3.56, 67, 1.4, 'n');
  one('e1radio', 53, 2, 55, 0.7, { glow: 0.3 });

  // ================================================================ Dachterrasse
  R.push({ sprite: '', x: 36, y: 8.4, z: 86, w: 17, h: 92, role: 'luftschiff', rate: 1.1, phase: 40, far: true });
  for (const x of [6, 36, 66]) one('e1stadt', x, 0.4, 82, 30, { face: [1, 0], far: true, glow: 0.5 });
  for (const [id, x, y, z, w] of [
    ['e0nbar', 12, 2.6, 74.96, 2.6],
    ['e0npresse', 23, 2.2, 74.96, 3],
    ['e0nkino', 45.5, 3.4, 74.96, 3.4],
    ['e0ntabak', 53, 2.4, 74.96, 2.8],
    ['e0nkaffee', 34, 2.7, 74.96, 3],
  ] as [string, number, number, number, number][]) wallAt(id, x, y, z, w, 'n', { glow: 0.9, far: true });
  one('e0hotel', 63, 1.6, 74.9, 0.95, { frames: 2, rate: 1.2, face: [-1, 0], glow: 0.9, far: true });
  one('e0cocktail', 14.8, 3.2, 74.9, 1.1, { frames: 2, rate: 1, face: [-1, 0], glow: 0.9, far: true });
  one('e1fernrohr', 33.6, 2, 70.4, 0.8);
  one('e1fernrohr', 10.4, 2, 70.4, 0.8);
  one('e1fernrohr', 56, 2, 70.4, 0.8);
  for (const x of [9, 20, 34, 48, 58]) one('e0laterne', x, 2, x === 58 ? 69.4 : 68.4, 0.7, { glow: 0.6 });
  for (const [s, x, z, w] of [
    ['e0zypresse', 6.6, 68.5, 0.9],
    ['e0zypresse', 12.5, 68.5, 0.9],
    ['e0kugel', 13.5, 68.5, 0.7],
    ['e0zypresse', 24.6, 68.5, 0.9],
    ['e0farn', 25.6, 68.5, 1],
    ['e0zypresse', 27.4, 68.5, 0.9],
    ['e0kugel', 35.5, 68.5, 0.7],
    ['e0kugel', 36.5, 68.5, 0.7],
    ['e0zypresse', 43.5, 68.5, 0.9],
    ['e0zypresse', 45.5, 68.5, 0.9],
    ['e0farn2', 44.5, 68.5, 1],
    ['e0zypresse', 57.5, 68.5, 0.9],
    ['e0kugel', 58.6, 68.5, 0.7],
    ['e0zypresse', 60.4, 68.5, 0.9],
  ] as [string, number, number, number][]) one(s, x, 2.44, z, w);
  for (const [x, z] of [
    [15, 69.6],
    [29, 69.8],
    [39, 69.2],
    [50, 69.8],
  ]) flat('e0pfuetze', x, 2, z, 0.9, x);
  return R;
}
