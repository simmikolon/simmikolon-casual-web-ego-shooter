// Turm, Erdgeschoss: die Große Halle. Man kommt im Regen von der Straße, unter dem Vordach hindurch und durch die Drehtüren
// auf eine Empore – und unter einem liegt die Halle, zwei Stockwerke tief: Säulen aus schwarzem Marmor, Lichtbrunnen in
// wandernden Farben, zwei Kioske, in der Mitte die Auskunft mit der Uhr und darüber die Planetenuhr. Am anderen Ende, die
// Stufen hinauf, versperrt das Sonnentor den Weg zu den Aufzügen.
//
//            Aufzughalle (Höhe 1)                Nord
//   ------------- Sonnentor ------------
//   Garderobe  |                 | Automat
//   Wintergarten |  Große Halle   | Wartesaal        (Ostflügel: Automat, Wartesaal, Wache)
//   -------------- Freitreppe -----------
//   FLORA      |     Empore (2)   | Wache
//            Vorhalle, Drehtüren, Vordach
//            Straße (2)                          Süd
//
// Ablauf: Welle 1 → der Ostflügel geht auf → Welle 2 → drei Lichtschalter (Wintergarten, Automat, Wache) lassen die Sonne
// über dem Tor leuchten → das Tor geht auf → Welle 3 in der Aufzughalle → hinauf. Der Blumenladen öffnet nach 14 Abschüssen.
//
// Fast alles Licht hier ist festes Licht (bake.ts): es brennt immer gleich, wirft Schatten und kostet nichts. Was sich regt –
// Brunnen, Aufzüge, Planeten, die Sonne –, kommt in jedem Bild dazu (mechanics/foyer.ts, mechanics/tower.ts).
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { ArenaDef, LightDef, PropDef } from '../arena-def';
import { h2 } from '../arena';
import { checkFloor, TOWER_THEME } from './common';
import { HallPlan, onFloor } from './halle';
import { onWall, shine } from './kit';

const W = 64,
  D = 79;
/** Farben: Glühlampe, Gold, Bernstein; Mond, Türkis, Rosa, Lila, Grün, Rot; Natriumdampf, Bildröhre */
const LAMP: RGB = [1, 0.8, 0.5],
  GOLDEN: RGB = [1, 0.68, 0.3],
  AMBER: RGB = [1, 0.56, 0.18],
  MOON: RGB = [0.4, 0.56, 1],
  TEAL: RGB = [0.14, 0.92, 0.86],
  PINK: RGB = [1, 0.26, 0.56],
  LILAC: RGB = [0.66, 0.34, 1],
  GREEN: RGB = [0.3, 1, 0.42],
  RED: RGB = [1, 0.16, 0.1],
  SODIUM: RGB = [1, 0.6, 0.24],
  CRT: RGB = [0.28, 0.72, 1];
/** Mitte der Halle; alles hier ist an ihr gespiegelt */
const AX = 32;
const both = (fn: (mx: (x: number) => number, s: 1 | -1) => void): void => {
  fn((x) => x, 1);
  fn((x) => 2 * AX - x, -1);
};

function plan(): HallPlan {
  const p = new HallPlan(W, D);
  /** Rechteck auf beiden Seiten der Mittelachse (x0..x1 = Westseite) */
  const twin = (x0: number, z0: number, x1: number, z1: number, fn: (a: number, b: number) => void): void => {
    fn(x0, x1);
    fn(63 - x1, 63 - x0);
    void z0;
    void z1;
  };
  const put2 = (x0: number, z0: number, x1: number, z1: number, ch: string): void => twin(x0, z0, x1, z1, (a, b) => p.put(a, z0, b, z1, ch));

  // ================================================================ Straße
  p.box(3, 65, 3, 78, 'о');
  p.box(60, 65, 60, 78, 'о');
  p.box(3, 77, 60, 78, 'О');
  p.box(16, 77, 26, 78, 'о');
  p.box(44, 77, 52, 78, 'о');
  p.room(4, 70, 59, 76, 'У', 8);
  p.room(4, 65, 59, 69, 'Т', 8);
  p.box(4, 64, 59, 64, 'Ф');
  p.pave(4, 69, 59, 69, (x) => (x % 9 === 5 ? T.E0_GRATE : undefined));
  p.pave(4, 73, 59, 73, (x) => (x % 3 !== 0 ? T.E0_ASPHALT_LINE : undefined));
  p.pave(29, 70, 34, 76, (x) => (x % 2 ? T.E0_CROSSWALK : undefined));
  p.pave(21, 74, 21, 74, T.E0_MANHOLE);
  p.pave(41, 71, 41, 71, T.E0_MANHOLE);
  // Vordach, zwei Pylone, Taxi und Lieferwagen
  p.room(24, 65, 39, 67, 'Я', 8);
  p.pave(30, 65, 33, 67, (x) => (x === 30 ? T.E0_CARPET_L : x === 33 ? T.E0_CARPET_R : T.E0_CARPET));
  p.box(22, 67, 22, 67, 'Щ');
  p.box(41, 67, 41, 67, 'Щ');
  put2(20, 65, 21, 65, 'б');
  put2(10, 66, 13, 66, 'б');
  for (const x of [6, 10, 14, 18]) put2(x, 69, x, 69, 'х');
  p.put(13, 71, 13, 72, 'ж');
  p.put(14, 71, 15, 72, 'ҝ');
  p.put(16, 71, 16, 72, 'ж');
  p.put(46, 71, 49, 72, 'ч');
  p.put(51, 74, 51, 74, 'B');

  // ================================================================ Vorhalle und Empore (Höhe 2)
  p.room(24, 63, 39, 63, 'Э', 8);
  p.roof(24, 63, 39, 63, 3.5);
  p.glazed(24, 64, 39, 64, 2, 3.5);
  for (const x of [26, 36]) {
    p.room(x, 63, x + 1, 64, 'Э', 8);
    p.roof(x, 63, x + 1, 64, 3.5);
  }
  p.leaf(31, 64, 32, 64, 'messing', 3.5);
  p.raise(31, 64, 32, 64, 8);
  p.room(22, 59, 41, 62, 'Э', 8);
  p.roof(22, 59, 41, 62, 4.5);
  p.room(24, 58, 39, 58, 'Э', 8);
  p.roof(24, 58, 39, 58, 4.5);
  for (const x of [28, 35]) p.box(x, 58, x, 58, 'Ш');
  p.room(18, 54, 45, 57, 'Э', 8);
  p.pave(30, 54, 33, 63, (x) => (x === 30 ? T.E0_CARPET_L : x === 33 ? T.E0_CARPET_R : T.E0_CARPET));
  put2(18, 54, 26, 54, 'р');
  put2(22, 59, 22, 60, 'б');
  put2(22, 62, 23, 62, 'с');
  put2(18, 57, 18, 57, 'й');
  // Treppenhäuser neben der Vorhalle
  twin(18, 59, 20, 61, (a, b) => {
    p.room(a, 59, b, 61, 's', 8);
    p.roof(a, 59, b, 61, 4);
  });
  twin(19, 58, 20, 58, (a, b) => {
    p.leaf(a, 58, b, 58, 'fluegel', 3.5);
    p.raise(a, 58, b, 58, 8);
  });

  // ================================================================ Große Halle
  p.room(18, 18, 45, 53, 'Г');
  twin(18, 18, 21, 49, (a, b) => p.box(a, 18, b, 49, 'С'));
  // Freitreppe, ihre Wangen, die Beete daneben in Stufen
  for (let z = 50; z <= 53; z++) {
    p.room(27, z, 36, z, 'П', (z - 50) * 2);
    p.pave(30, z, 33, z, (x) => (x === 30 ? T.E0_CARPET_L : x === 33 ? T.E0_CARPET_R : T.E0_CARPET));
    put2(26, z, 26, z, 'р');
    twin(26, z, 26, z, (a, b) => p.raise(a, z, b, z, (z - 50) * 2 + 1));
  }
  for (const [z, q] of [
    [51, 0],
    [52, 2],
    [53, 4],
  ]) {
    put2(18, z, 25, z, 'б');
    if (q) twin(18, z, 25, z, (a, b) => p.raise(a, z, b, z, q));
  }
  // Säulen, zwischen ihnen Beete und Kioske
  for (const z of [22, 29, 36, 43]) twin(22, z, 23, z + 1, (a, b) => p.box(a, z, b, z + 1, 'Ш'));
  put2(22, 25, 23, 27, 'б');
  put2(22, 39, 23, 41, 'б');
  put2(22, 46, 23, 47, 'б');
  put2(21, 32, 21, 34, 'в');
  put2(22, 32, 23, 34, 'к');
  // Lichtbrunnen, Auskunft, Warteinseln
  put2(26, 23, 27, 28, 'ф');
  for (const [a, b, c, d] of [
    [30, 33, 33, 33],
    [30, 38, 33, 38],
    [29, 34, 29, 34],
    [29, 37, 29, 37],
    [34, 34, 34, 34],
    [34, 37, 34, 37],
  ]) p.put(a, b, c, d, 'и');
  p.put(31, 35, 32, 36, 'й');
  twin(25, 40, 28, 45, (a, b) => {
    p.put(a, 40, b, 40, 'с');
    p.put(a, 45, b, 45, 'с');
    p.put(a + 1, 42, a + 2, 43, 'т');
  });
  put2(26, 48, 26, 48, 'й');
  p.put(31, 25, 32, 26, 'B');
  // Boden: Läufer in der Mitte, Mäander an den Säulen, Rauten im Rhythmus der Joche
  p.pave(30, 20, 33, 49, (x, z) => (z >= 32 && z <= 39 ? undefined : x === 30 ? T.E0_CARPET_L : x === 33 ? T.E0_CARPET_R : T.E0_CARPET));
  for (const x of [24, 39]) p.pave(x, 20, x, 49, T.E0_HALL_EDGE_Z);
  for (const x of [21, 42]) p.pave(x, 18, x, 50, T.E0_HALL_EDGE_Z);
  p.pave(22, 20, 41, 49, (x, z) => (x > 24 && x < 39 && (x < 30 || x > 33) && (x - 25) % 3 === 0 && z % 7 === 3 ? T.E0_HALL_DIA : undefined));
  p.pave(18, 18, 20, 49, (x, z) => (x === 19 && z % 4 === 1 ? T.E0_HALL_DIA : undefined));
  p.pave(43, 18, 45, 49, (x, z) => (x === 44 && z % 4 === 1 ? T.E0_HALL_DIA : undefined));
  // Seitenschiffe: Beete, Koffer, Bänke an der Wand
  for (const [z0, z1] of [
    [20, 21],
    [28, 30],
    [33, 34],
  ]) put2(18, z0, 18, z1, 'б');
  p.put(18, 49, 18, 49, 'я');
  p.put(45, 48, 45, 49, 'я');
  p.put(45, 38, 45, 38, 'я');
  p.put(18, 39, 18, 40, 'з');
  p.put(18, 43, 18, 44, 'з');
  p.put(45, 40, 45, 43, 'з');
  // Treppenhäuser an der Nordwand
  twin(18, 14, 20, 16, (a, b) => {
    p.room(a, 14, b, 16, 's');
    p.roof(a, 14, b, 16, 2.5);
  });
  twin(19, 17, 20, 17, (a, b) => p.leaf(a, 17, b, 17, 'fluegel', 1.5));
  // Stufen zum Tor, daneben die gläsernen Schächte
  p.room(28, 19, 35, 19, 'Н');
  p.room(28, 18, 35, 18, 'Н', 2);
  p.pave(30, 18, 33, 19, (x) => (x === 30 ? T.E0_CARPET_L : x === 33 ? T.E0_CARPET_R : T.E0_CARPET));
  p.leaf(29, 17, 34, 17, 'sonnentor', 3.5);
  p.raise(29, 17, 34, 17, 4);
  twin(27, 18, 27, 19, (a) => p.box(a, 18, a, 19, 'X'));
  twin(24, 18, 26, 18, (a, b) => p.box(a, 18, b, 18, 'Ы'));
  put2(24, 19, 26, 19, 'р');
  put2(22, 18, 23, 19, 'б');

  // ================================================================ Aufzughalle (Höhe 1)
  p.room(22, 5, 41, 16, 'Ж', 4);
  for (const x of [27, 36]) for (const z of [8, 13]) p.box(x, z, x, z, 'Ш');
  p.leaf(31, 4, 32, 4, 'gold', 2.5);
  p.raise(31, 4, 32, 4, 4);
  p.room(31, 2, 32, 3, 'l', 4);
  p.roof(31, 2, 32, 3, 2.5);
  twin(18, 7, 20, 9, (a, b) => {
    p.room(a, 7, b, 9, 's', 4);
    p.roof(a, 7, b, 9, 3);
  });
  twin(21, 8, 21, 9, (a) => {
    p.leaf(a, 8, a, 9, 'fluegel', 2.5);
    p.raise(a, 8, a, 9, 4);
  });
  // die übrigen Aufzüge: ziselierte Türen in der Wand
  const lift = (x: number, z: number, from: 's' | 'e' | 'w'): void => {
    // (von links nach rechts, wie man sie sieht)
    const dx = from === 's' ? 1 : 0,
      dz = from === 's' ? 0 : from === 'e' ? -1 : 1;
    for (const k of [0, 1]) {
      p.field(x + (k ? dx : 0), z + (k ? dz : 0), from, 0, k ? T.E0_LDOOR_R : T.E0_LDOOR_L);
      p.field(x + (k ? dx : 0), z + (k ? dz : 0), from, 1, k ? T.E0_LDOOR_UR : T.E0_LDOOR_UL);
    }
  };
  for (const x of [23, 26, 36, 39]) lift(x, 4, 's');
  for (const z of [6, 12, 15]) lift(21, z, 'e');
  for (const z of [5, 14]) lift(42, z, 'w');
  // einer steht offen: kein Aufzug, nur der Schacht
  p.room(42, 11, 42, 12, 'Ы');
  p.roof(42, 11, 42, 12, 3);
  p.put(41, 11, 41, 12, 'р');
  for (const x of [25, 28, 35, 38]) p.field(x, 4, 's', 1, T.E0_LIFT_SCONCE);
  put2(22, 16, 23, 16, 'б');
  put2(26, 16, 27, 16, 'с');
  p.pave(31, 5, 32, 16, (x) => (x === 31 ? T.E0_CARPET_L : T.E0_CARPET_R));
  p.put(24, 10, 25, 11, 'B');

  // ================================================================ Garderobe und Fernsprecher
  p.room(1, 19, 16, 30, 'К');
  p.leaf(17, 24, 17, 25, 'messing', 1.5);
  p.put(10, 20, 10, 23, 'г');
  p.put(10, 26, 10, 29, 'г');
  for (const z of [21, 24, 28]) p.put(3, z, 7, z, 'ю');
  p.put(12, 19, 15, 19, 'п');
  p.put(16, 29, 16, 30, 'э');
  p.put(13, 28, 14, 28, 'с');
  p.put(1, 30, 2, 30, 'я');
  for (let z = 20; z <= 29; z++) p.field(0, z, 'e', 0, T.E0_PIGEON);
  for (let x = 2; x <= 9; x++) p.field(x, 18, 's', 0, T.E0_PIGEON);
  p.leaf(8, 31, 9, 31, 'messing', 1.5);

  // ================================================================ Wintergarten
  p.room(1, 32, 16, 50, 'И');
  p.leaf(17, 36, 17, 37, 'messing', 1.5);
  p.leaf(17, 46, 17, 47, 'messing', 1.5);
  p.glazed(17, 39, 17, 44, 0, 2.5);
  // das Becken: ein Achteck, in der Mitte die Fontäne
  p.put(7, 38, 10, 38, 'ф');
  p.put(6, 39, 11, 42, 'ф');
  p.put(7, 43, 10, 43, 'ф');
  p.put(1, 32, 5, 33, 'б');
  p.put(1, 34, 2, 37, 'б');
  p.put(1, 44, 2, 50, 'б');
  p.put(3, 49, 6, 50, 'б');
  p.put(9, 49, 13, 50, 'б');
  p.put(11, 32, 16, 33, 'б');
  p.put(15, 34, 16, 34, 'б');
  p.put(16, 49, 16, 50, 'б');
  p.put(4, 45, 5, 46, 'б');
  p.put(13, 45, 13, 47, 'б');
  p.put(13, 35, 13, 36, 'б');
  p.put(14, 40, 14, 42, 'з');
  p.put(7, 47, 9, 47, 'з');

  // ================================================================ Automatenrestaurant
  p.room(47, 19, 62, 32, 'А');
  p.leaf(46, 25, 46, 26, 'fluegel', 1.5);
  p.put(48, 19, 60, 19, 'а');
  p.put(62, 21, 62, 27, 'а');
  p.put(48, 30, 48, 32, 'ё');
  p.put(49, 32, 55, 32, 'ё');
  for (const [x, z] of [
    [50, 22],
    [54, 22],
    [58, 22],
    [52, 26],
    [56, 26],
    [59, 30],
  ]) p.put(x, z, x, z, 'н');
  // ---- der Gang zum Wartesaal, daneben das Treppenhaus
  p.room(49, 34, 56, 36, 'В');
  p.roof(49, 34, 56, 36, 2.5);
  p.room(57, 33, 57, 33, 'X');
  for (const z of [33, 37]) {
    p.room(51, z, 52, z, 'В');
    p.roof(51, z, 52, z, 2);
  }
  p.room(58, 34, 60, 36, 's');
  p.roof(58, 34, 60, 36, 2.5);
  p.leaf(57, 34, 57, 35, 'fluegel', 1.5);

  // ================================================================ Wartesaal
  p.room(47, 38, 62, 50, 'В');
  p.leaf(46, 46, 46, 47, 'fluegel', 1.5);
  p.glazed(46, 39, 46, 44, 0, 2.5);
  for (const z of [41, 44, 48]) {
    p.put(49, z, 51, z, 'з');
    p.put(56, z, 58, z, 'з');
  }
  p.put(53, 44, 54, 45, 'B');
  p.put(61, 40, 61, 46, 'г');
  p.put(47, 49, 47, 50, 'б');
  p.put(61, 49, 62, 50, 'б');
  p.put(47, 38, 48, 38, 'б');
  p.put(59, 50, 60, 50, 'я');
  p.put(53, 50, 53, 50, 'я');

  // ================================================================ Blumenladen (Höhe 2)
  p.room(4, 54, 16, 62, 'Л', 8);
  p.leaf(17, 55, 17, 56, 'fluegel', 3.5);
  p.raise(17, 55, 17, 56, 8);
  p.glazed(6, 63, 14, 63, 2, 3.5);
  p.room(6, 64, 14, 64, 'Й', 8);
  p.put(4, 54, 11, 54, 'л');
  p.put(4, 55, 4, 60, 'л');
  p.put(7, 57, 9, 57, 'л');
  p.put(7, 60, 12, 60, 'л');
  p.put(13, 57, 13, 58, 'у');
  p.put(16, 59, 16, 61, 'у');

  // ================================================================ Wache (Höhe 2)
  p.room(47, 54, 59, 62, 'Ц', 8);
  p.leaf(46, 55, 46, 56, 'fluegel', 3.5);
  p.raise(46, 55, 46, 56, 8);
  p.put(49, 62, 57, 62, 'ы');
  p.put(50, 60, 53, 60, 'ц');
  p.put(55, 60, 56, 60, 'ц');
  p.put(50, 57, 51, 57, 'ц');
  p.put(49, 54, 53, 54, 'ш');
  p.put(47, 61, 47, 62, 'ш');

  // ================================================================ Wände, die etwas zeigen
  for (const z of [22, 31, 41]) {
    p.field(17, z, 'e', 1, T.E0_SCONCE);
    p.field(46, z - (z === 41 ? 4 : 0), 'w', 1, T.E0_SCONCE);
  }
  for (const z of [19, 29, 34, 48]) p.field(46, z, 'w', 1, T.E0_SCONCE);
  for (const z of [27, 34, 48]) p.field(17, z, 'e', 1, T.E0_SCONCE);
  for (const x of [21, 42]) p.field(x, 58, 'n', 1, T.E0_SCONCE);
  for (const x of [23, 40]) p.field(x, 58, 'n', 0, T.E0_GALLERY);
  light(p);
  return p;
}

/** Alles, was immer gleich brennt */
function light(p: HallPlan): void {
  const G = (x: number, y: number, z: number, r: number, c: RGB, k = 1, dir?: [number, number, number], cone = 0.6): void => p.glow(x, y, z, r, c, k, dir, cone);
  const UP: [number, number, number] = [0, 1, 0],
    DOWN: [number, number, number] = [0, -1, 0];

  // ---- Straße: Laternen, die Leuchtschriften gegenüber, der goldene Schein des Vordachs
  for (const x of [8, 20, 44, 56]) G(x, 4.6, 68.6, 7.5, SODIUM, 0.95);
  for (const [x, y, c, k] of [
    [9, 4, PINK, 1],
    [19, 4.2, AMBER, 0.6],
    [29, 5, RED, 0.9],
    [37, 4, TEAL, 0.9],
    [52, 4.4, RED, 1],
  ] as [number, number, RGB, number][]) G(x, y, 75.8, 8, c, k);
  for (const x of [26, 30, 34, 38]) p.down(x - (x > 31 ? 1 : 0), 66, GOLDEN, 6, 0.95);
  for (const x of [24, 40]) G(x, 5.6, 69.6, 9, GOLDEN, 0.6);
  G(AX, 6.2, 70.2, 9, LAMP, 0.6);
  for (const x of [22.5, 41.5]) G(x, 4.5, 68.4, 4, AMBER, 0.8);
  // die Front wird von unten angestrahlt
  for (const x of [26, 32, 38]) G(x, 5.2, 69.6, 14, AMBER, 1.1, [0, 0.97, -0.24], 0.5);
  G(10, 3.4, 65.4, 5, GREEN, 0.6);
  G(8, 3.4, 65.2, 4, PINK, 0.5);

  // ---- Vorhalle und Empore
  for (const x of [25, 29, 34, 38]) p.down(x, 60, LAMP, 5, 0.75);
  for (const x of [24.5, 39.5]) G(x, 3.2, 61.6, 4, AMBER, 0.7);
  for (const x of [20, 25, 38.9, 43.9]) G(x, 3.4, 56.6, 4.6, GOLDEN, 0.75);
  G(AX, 5.6, 56.4, 7, PINK, 0.35);
  G(27, 5.4, 56.6, 5, TEAL, 0.4);
  G(37, 5.4, 56.6, 5, TEAL, 0.4);
  // unter jeder Stufe der Freitreppe ein Streifen Licht, auf ihren Pfosten die Kugeln
  for (const x of [28.5, 35.5]) for (const z of [50.4, 52.4]) G(x, (z - 49.5) * 0.5 + 0.3, z - 0.6, 3.4, AMBER, 0.55);
  for (const x of [26.5, 37.5]) G(x, 2.7, 48.5, 6.5, LAMP, 1.15);

  // ---- Halle: Strahler an den Säulen (hinauf ins Gold, hinab auf den Marmor), Mond durch den Obergaden
  for (const z of [23, 30, 37, 44]) {
    both((mx, s) => {
      G(mx(24.3), 2.9, z, 5.4, AMBER, 1.5, UP, 0.7);
      G(mx(24.4), 3.2, z, 4.6, GOLDEN, 0.85, DOWN, 0.75);
      G(mx(21.4), 2.4, z, 3, AMBER, 0.45);
      void s;
    });
  }
  for (const [z, w, e] of [
    [26.5, TEAL, LILAC],
    [33.5, LILAC, TEAL],
    [40.5, TEAL, PINK],
    [47.5, MOON, MOON],
  ] as [number, RGB, RGB][]) {
    G(19.6, 5.4, z, 9.5, w, 0.6, [0.86, -0.5, 0], 0.62);
    G(44.4, 5.4, z, 9.5, e, 0.6, [-0.86, -0.5, 0], 0.62);
    G(22.6, 5, z, 4.5, MOON, 0.7);
    G(41.4, 5, z, 4.5, MOON, 0.7);
  }
  // Beete: Strahler in den Blättern
  for (const [z, w, e] of [
    [26.4, GREEN, PINK],
    [40.4, LILAC, GREEN],
    [47, GREEN, LILAC],
  ] as [number, RGB, RGB][]) {
    G(23, 0.7, z, 3.6, w, 0.7);
    G(41, 0.7, z, 3.6, e, 0.7);
  }
  // Kioske, Warteinseln
  G(24.7, 1.95, 33.5, 4, PINK, 0.7);
  G(39.3, 1.95, 33.5, 4, TEAL, 0.6);
  G(22.6, 1.1, 33.5, 3, LAMP, 0.45);
  G(41.4, 1.1, 33.5, 3, LAMP, 0.45);
  for (const x of [27, 37]) G(x, 1.3, 43, 4.2, LAMP, 0.9);
  for (const x of [25.2, 38.8]) G(x, 2, 47, 4, GOLDEN, 0.7);
  // Seitenschiffe: Ampeln aus Alabaster
  for (let z = 20; z <= 48; z += 4) both((mx) => G(mx(20), 2.55, z + 0.5, 4.2, GOLDEN, 0.62));
  for (const x of [19, 44]) for (let z = 20; z <= 48; z += 4) p.lampCells.add(z * W + x);
  for (const x of [25, 29, 34, 38]) for (const z of [21, 27, 41, 47]) p.lampCells.add(z * W + x);
  for (const z of [22, 46]) for (const x of [27, 37]) G(x, 6, z, 7, GOLDEN, 0.55);
  // die gestuften Beete neben der Treppe
  for (const [x, c] of [
    [19, LILAC],
    [23, PINK],
    [40.5, GREEN],
    [44.5, TEAL],
  ] as [number, RGB][]) G(x, 1.9, 51.6, 4.4, c, 0.75);
  // Nordwand: unter den Schächten und neben dem Tor
  for (const x of [25.5, 38.5]) {
    G(x, 0.9, 20.3, 4, TEAL, 0.65);
    G(x, 4.6, 18.5, 4, CRT, 0.6);
  }
  for (const x of [28.4, 35.6]) G(x, 2.4, 19.8, 4.4, AMBER, 1);
  for (const x of [22.5, 41.5]) G(x, 1, 20.2, 3.6, GREEN, 0.5);

  // ---- Aufzughalle: Gold, und aus dem offenen Schacht Rot
  for (const x of [24, 29, 34, 39]) for (const z of [6, 10, 14]) p.down(x, z, x === 39 ? AMBER : GOLDEN, 5, 0.62);
  G(41.4, 1.6, 12, 5.5, RED, 1.2);
  G(AX, 2.4, 5.8, 4, LAMP, 0.7);
  G(AX, 2.2, 3, 2.6, LAMP, 0.9);
  for (const x of [23, 40]) G(x, 1.9, 15.4, 3.4, GREEN, 0.45);
  for (const x of [22.3, 41.7]) G(x, 2.6, 7, 4, LILAC, 0.35);

  // ---- Garderobe
  for (const [x, z] of [
    [13, 22],
    [13, 26],
    [5, 22],
    [5, 26],
    [9, 24],
  ]) p.down(x, z, LAMP, 5, x < 9 ? 0.55 : 0.8);
  G(14, 1.1, 20.6, 3.4, AMBER, 1);
  G(10.5, 1, 22, 2.6, GREEN, 0.6);
  G(10.5, 1, 28, 2.6, GREEN, 0.6);

  // ---- Wintergarten: der Mond durch das Glasdach, Türkis aus dem Becken, bunte Strahler im Laub
  for (const [x, z] of [
    [5, 36],
    [12, 38],
    [5, 45],
    [12, 46],
  ]) G(x, 4.7, z, 6.5, MOON, 0.85, [0.2, -0.98, 0.1], 0.9);
  G(8.9, 0.8, 41, 5.5, TEAL, 1);
  for (const [x, z, c] of [
    [2, 34, GREEN],
    [3, 48, LILAC],
    [11, 49, GREEN],
    [14, 33.4, PINK],
    [4.8, 45.6, PINK],
    [13.6, 46.4, GREEN],
    [15.6, 49.6, TEAL],
    [1.8, 45, GREEN],
  ] as [number, number, RGB][]) G(x, 0.8, z, 4.4, c, 0.8);
  for (const z of [38.5, 45.5]) G(15.6, 1.9, z, 3.6, LAMP, 0.7);

  // ---- Automat: Creme und Jade, darüber Neon in Rosa
  for (const [x, z] of [
    [50, 22],
    [54, 22],
    [58, 22],
    [52, 26],
    [56, 26],
    [60, 29],
    [51, 29],
  ]) p.down(x, z, [1, 0.88, 0.76], 4.8, 0.72);
  for (let x = 49; x <= 60; x += 3.5) G(x, 1.5, 20.5, 3.4, PINK, 0.7);
  G(61.2, 1.5, 24.5, 3.8, PINK, 0.6);
  for (const x of [50, 54]) G(x, 0.6, 31.2, 3, TEAL, 0.75);
  G(52, 2, 35, 5, LAMP, 0.7);

  // ---- Wartesaal: warm und müde
  for (const [x, z] of [
    [50, 40],
    [54, 40],
    [58, 40],
    [50, 46],
    [55, 47],
    [59, 46],
  ]) p.down(x, z, AMBER, 6, 0.75);
  G(54.5, 2.2, 39.2, 4.6, [1, 0.5, 0.36], 0.9);
  G(60.6, 1.2, 43, 3.6, GREEN, 0.5);
  for (const [x, z, c] of [
    [48, 49, LILAC],
    [61.4, 48.8, GREEN],
  ] as [number, number, RGB][]) G(x, 0.9, z, 3.6, c, 0.7);

  // ---- FLORA und die Wache
  for (const [x, z] of [
    [6, 56],
    [11, 56],
    [6, 59],
    [11, 59],
    [15, 58],
  ]) p.down(x, z, [1, 0.86, 0.72], 4.8, 0.6);
  G(8, 2.9, 57.4, 4, PINK, 0.6);
  G(10, 2.9, 61.6, 4, GREEN, 0.6);
  G(5, 3, 58, 3.6, LILAC, 0.6);
  for (const x of [50.5, 53.5, 56.5]) G(x, 3, 61, 4.4, CRT, 0.95);
  p.down(52, 56, [0.62, 0.8, 1], 5, 0.45);
  p.down(57, 57, [0.62, 0.8, 1], 5, 0.45);
  G(48, 3.2, 57.4, 3, RED, 0.5);
  // ---- Treppenhäuser
  for (const [x, y, z] of [
    [19.5, 1.9, 15.5],
    [44.5, 1.9, 15.5],
    [19.5, 2.5, 8.5],
    [44.5, 2.5, 8.5],
    [19.5, 3.5, 60.5],
    [44.5, 3.5, 60.5],
    [59.5, 2, 35.5],
  ]) G(x, y, z, 3.8, [0.8, 0.9, 0.74], 0.8);
}

const P0 = plan();

export const ERDGESCHOSS: ArenaDef = checkFloor(P0, {
  id: 'turm0',
  name: 'GROSSE HALLE',
  where: 'IN DER GROSSEN HALLE',
  unlockWave: 0,
  cells: P0.cells(),
  map: P0.map,
  heights: P0.heights,
  lintelTex: T.E0_RISER,
  capTex: T.E0_RAIL,
  rimTex: T.E0_ASHLAR,
  bankTex: T.E0_ASHLAR,
  stacked: true,
  readable: true,
  flanks: false,
  doorSlide: true,
  doorCol: (x, z) => P0.doorCol(x, z),
  doorLook: (x, z) => P0.doorLook(x, z),
  lightReach: 24,
  lightBudget: 30,
  rain: true,
  mirrors: [
    { y: 2, x0: 2, z0: 59.5, x1: 62, z1: 79, k: 0.95 },
    { y: 0, x0: 17, z0: 18, x1: 47, z1: 58.6, k: 0.85 },
    { y: 1, x0: 21, z0: 3.5, x1: 43, z1: 18, k: 0.95 },
  ],
  fixed: () => P0.fixed,
  // mitten auf der Straße, das Haus vor sich
  start: { x: 32, z: 75.2, yaw: -Math.PI / 2 },
  altar: { x: 32, z: 26 },
  tip: 'DURCH DIE DREHTÜREN - DIE BANDE HAT DIE HALLE BESETZT',
  tipCol: [1, 0.78, 0.4],
  musicKey: 0,
  theme: {
    ...TOWER_THEME,
    fog: [0.028, 0.03, 0.05],
    fogDensity: 0.011,
    ambient: [0.165, 0.165, 0.215],
    moonCol: [0.1, 0.12, 0.2],
    glow: [0.05, 0.3, 0.32],
    sky: { ...TOWER_THEME.sky, top: [0.012, 0.012, 0.04], horizon: [0.13, 0.07, 0.14], auroraA: [0.2, 0.08, 0.16], auroraB: [0.1, 0.06, 0.2], halo: [0.1, 0.09, 0.18], ridge: [0.016, 0.014, 0.03] },
  },
  tower: {
    no: 0,
    waves: [
      {
        grade: 2,
        plan: { cost: 16, rate: 0.55, room: 0.45, shape: 'steady' },
        cast: [
          { type: 'thug', weight: 5, max: 7 },
          { type: 'gunner', weight: 2.4, max: 3 },
        ],
      },
      {
        grade: 3,
        plan: { cost: 24, rate: 0.6, room: 0.5, shape: 'surges' },
        cast: [
          { type: 'thug', weight: 5, max: 8 },
          { type: 'gunner', weight: 3, max: 4 },
          { type: 'merc', weight: 0.8, max: 1 },
          { type: 'trooper', weight: 0.9, max: 1 },
          { type: 'heavy', weight: 0.3, max: 1 },
        ],
        tip: 'DER OSTFLÜGEL IST OFFEN - AUTOMAT, WARTESAAL, WACHE',
        depot: { x: 54, z: 45 },
      },
      {
        grade: 3,
        plan: { cost: 36, rate: 0.65, room: 0.55, shape: 'swell' },
        cast: [
          { type: 'thug', weight: 5, max: 8 },
          { type: 'gunner', weight: 3, max: 4 },
          { type: 'merc', weight: 1.1, max: 2 },
          { type: 'trooper', weight: 1.2, max: 2 },
          { type: 'heavy', weight: 0.6, max: 2 },
        ],
        tip: 'LETZTE WELLE - DAS SONNENTOR IST OFFEN',
        depot: { x: 25, z: 11 },
      },
    ],
    posts: [
      { type: 'thug', x: 28.5, z: 60.5 },
      { type: 'thug', x: 36.5, z: 56 },
      { type: 'gunner', x: 24.5, z: 56 },
      { type: 'thug', x: 29, z: 47.5 },
      { type: 'thug', x: 37, z: 41.5 },
      { type: 'trooper', x: 35.5, z: 35.8 },
      { type: 'thug', x: 28, z: 30.5 },
      { type: 'merc', x: 32, z: 21.5 },
      { type: 'thug', x: 43.5, z: 27.5 },
      { type: 'thug', x: 19.8, z: 41 },
      { type: 'thug', x: 12.5, z: 44 },
      { type: 'gunner', x: 13.5, z: 24.5 },
    ],
    entries: [
      { x: 19.5, z: 15.4 },
      { x: 44.5, z: 15.4 },
      { x: 19.5, z: 60.4 },
      { x: 44.5, z: 60.4 },
      { x: 59.5, z: 35.4 },
      { x: 19.5, z: 8.4 },
      { x: 44.5, z: 8.4 },
    ],
    locks: [
      { name: 'BLUMENLADEN', doors: [{ x: 17.5, z: 56 }], kills: 14, gift: { x: 10.5, z: 58.6 } },
      {
        name: 'OSTFLÜGEL',
        doors: [
          { x: 46.5, z: 26 },
          { x: 46.5, z: 47 },
          { x: 46.5, z: 56 },
        ],
        wave: 1,
        posts: [
          { type: 'thug', x: 52.5, z: 24 },
          { type: 'gunner', x: 58.5, z: 25 },
          { type: 'thug', x: 57, z: 29 },
          { type: 'thug', x: 53.5, z: 35 },
          { type: 'thug', x: 50, z: 42.6 },
          { type: 'merc', x: 58.5, z: 46 },
          { type: 'trooper', x: 54, z: 58.6 },
          { type: 'thug', x: 49.4, z: 58.6 },
        ],
      },
      {
        name: 'SONNENTOR',
        doors: [{ x: 32, z: 17.5 }],
        levers: {
          after: 2,
          time: 2.6,
          at: [
            { name: 'WINTERGARTEN', x: 4, z: 41, col: [0.35, 1, 0.45], box: [2.6, 0, 41] },
            { name: 'AUTOMAT', x: 60.6, z: 25.4, col: [1, 0.3, 0.72], box: [61.5, 0, 28.6] },
            { name: 'WACHE', x: 57.6, z: 58.6, col: [0.35, 0.62, 1], box: [58.7, 2, 58.6] },
          ],
          raid: ['thug', 'merc', 'thug'],
          sun: { x: 32, y: 3.55, z: 18.06, w: 5.8 },
        },
        posts: [
          { type: 'thug', x: 25, z: 8 },
          { type: 'gunner', x: 38.5, z: 8 },
          { type: 'thug', x: 33.5, z: 12 },
          { type: 'heavy', x: 32, z: 7.5 },
        ],
      },
    ],
    exit: { x: 32, z: 3, r: 1 },
    view: { x: 32, z: 40 },
  },

  lights: () => {
    const L: LightDef[] = [];
    // was blinkt: Blaulicht spart sich die Stadt, aber Neon, Baulampen und der offene Schacht zucken
    shine(L, 29, 5.4, 75.6, 6, RED, 0.5, 'blink');
    shine(L, 6.6, 2.7, 72, 4, AMBER, 0.7, 'blink');
    shine(L, 57.4, 2.7, 72, 4, AMBER, 0.7, 'blink');
    shine(L, 41.4, 2, 12, 4.4, RED, 0.7, 'blink');
    shine(L, 58.6, 3, 61, 3.4, RED, 0.4, 'blink');
    return L;
  },

  props: () => {
    const R: PropDef[] = [...P0.props];
    const one = (sprite: string, x: number, y: number, z: number, w: number, o: Partial<PropDef> = {}): void => {
      R.push({ sprite, x, y, z, w, ...o });
    };
    const all = (sprite: string, y: number, w: number, at: number[][], o: Partial<PropDef> = {}): void => {
      for (const [x, z, k] of at) one(sprite, x, y, z, k ?? w, o);
    };
    const flat = (sprite: string, x: number, y: number, z: number, w: number, rot = 0, o: Partial<PropDef> = {}): void => onFloor(R, sprite, x, y, z, w, rot, o);
    const beam = (x: number, y: number, z: number, to: [number, number, number], w: number, tint: RGB, glow = 1): void => {
      R.push({ sprite: '', x, y, z, w, role: 'glanz', to, tint, glow });
    };
    const chain = (x: number, y: number, z: number, to: [number, number, number], n: number, tint: RGB, rate = 7, phase = 0): void => {
      R.push({ sprite: '', x, y, z, w: 0, role: 'lauf', to, frames: n, tint, rate, phase, far: true });
    };
    const FAR = { far: true };

    // ================================================================ Straße
    onWall(R, 'e0name', AX, 4.92, 68, 9, 's', { glow: 0.5, tint: [0.86, 0.86, 0.86], ...FAR });
    chain(24.1, 4.8, 68.08, [39.9, 4.8, 68.08], 34, GOLDEN);
    chain(24.1, 6.96, 68.08, [39.9, 6.96, 68.08], 34, GOLDEN, 7, 2);
    for (const x of [23.92, 40.08]) chain(x, 4.8, 65.2, [x, 4.8, 67.9], 7, GOLDEN);
    for (const [k, x] of [8, 20, 44, 56].entries()) {
      one('e0laterne', x, 2, 68.6, 0.82, FAR);
      void k;
    }
    for (const [x, ph] of [
      [21, 4.1],
      [43, 5.3],
    ]) R.push({ sprite: '', x, y: 2.2, z: 66, w: 1.5, h: 40, role: 'sucher', phase: ph, tint: [0.62, 0.72, 1], far: true });
    for (const [s, x, y, w, n, r] of [
      ['e0nbar', 8, 4.2, 1.9, 0, 0],
      ['e0npfand', 19, 4.1, 2.9, 0, 0],
      ['e0nkino', 29, 4.5, 2.6, 0, 0],
      ['e0nimbiss', 37, 4.1, 2.2, 0, 0],
      ['e0hotel', 52, 4.3, 0.95, 2, 1.3],
      ['e0cocktail', 11, 4.05, 1, 2, 1.7],
    ] as [string, number, number, number, number, number][]) onWall(R, s, x, y, 77, w, 'n', { glow: 0.9, ...FAR, ...(n ? { frames: n, rate: r } : {}) });
    one('e0taxi', 15, 3, 72, 0.56, { glow: 0.6, ...FAR });
    all('e0sperre', 2, 1.2, [
      [6, 70.6],
      [6, 72],
      [6, 73.6],
      [6, 75.2],
      [58, 70.6],
      [58, 72],
      [58, 73.6],
      [58, 75.2],
    ], { frames: 2, rate: 1.6 });
    all('e0kegel', 2, 0.36, [
      [44.6, 70.4],
      [45.2, 73.6],
      [50.6, 70.6],
      [20.2, 73],
    ]);
    one('e0hydrant', 17.4, 2, 68.8, 0.42);
    one('e0post', 47.6, 2, 66, 0.6);
    one('e0zeitung', 49, 2, 65.6, 0.58);
    one('e0ampel', 28, 2, 69.4, 0.46, { frames: 3, rate: 0.24 });
    one('e0ampel', 36, 2, 69.4, 0.46, { frames: 3, rate: 0.24, phase: 1 });
    one('e0schirm', 25.6, 2, 70.6, 0.6);
    for (const [x, z, w, r] of [
      [11, 74.6, 2.4, 0.3],
      [24.5, 72.4, 2, 1.4],
      [38.6, 74.8, 2.6, 2.2],
      [53, 72, 1.8, 0.9],
      [18, 67.2, 1.6, 2.6],
      [46, 67.6, 1.7, 0.4],
    ]) flat('e0pfuetze', x, 2, z, w, r);
    for (const [x, z] of [
      [21.5, 74.5],
      [41.5, 71.5],
      [5.5, 69.5],
    ]) R.push({ sprite: '', x, y: 2, z, w: 1, emit: 'steam' });
    for (const [x, z] of [
      [20.5, 65.5],
      [42.5, 65.5],
    ]) one('e0kugel', x, 2.46, z, 0.8);
    for (const x of [12.5, 13.6, 50.4, 51.5]) one('e0kugel', x, 2.46, 66.5, 0.8);
    for (const x of [22.5, 41.5]) one('e0statue', x, 6, 67.5, 1.1, { glow: 0.3, ...FAR });
    all('e0kordel', 2, 1.1, [
      [28.6, 68.4],
      [35.4, 68.4],
    ]);
    for (const x of [7, 8.4, 9.8, 11.2, 12.6]) one('e0eimer' + (Math.floor(x) % 6), x, 2, 64.5, 0.55);
    onWall(R, 'e0nflora', 10, 3.6, 65, 2.2, 's', { glow: 0.9, ...FAR });

    // ================================================================ Vorhalle und Empore
    for (const x of [27, 37]) R.push({ sprite: '', x, y: 2, z: 64, w: 0.94, h: 1.45, role: 'dreh', phase: x });
    onWall(R, 'e0rosette', AX, 4.6, 58, 4, 'n', { glow: 0.85, tint: [0.9, 0.9, 0.9], ...FAR });
    all('e0luester', 4.5, 1.5, [
      [27, 61],
      [37, 61],
    ], { hang: true, glow: 0.5 });
    all('e0vase0', 2.46, 0.8, [
      [22.5, 59.6],
      [41.5, 60.4],
    ]);
    all('e0vase1', 2.46, 0.8, [
      [22.5, 60.4],
      [41.5, 59.6],
    ]);
    all('e0statue', 3, 0.9, [
      [18.5, 57.5],
      [45.5, 57.5],
    ], { glow: 0.3 });
    all('e0steh', 2, 0.46, [
      [24.4, 62.6],
      [39.6, 62.6],
      [23.6, 57.6],
      [40.4, 57.6],
    ], { glow: 0.4 });
    one('e0wagen', 38.4, 2, 59.6, 0.95);
    one('e0koffer0', 29.2, 2, 62.4, 0.5);
    one('e0koffer2', 29.8, 2, 62.6, 0.46);
    onWall(R, 'e0streppe', 20, 3.66, 58, 0.9, 'n', { glow: 0.35 });
    onWall(R, 'e0streppe', 44, 3.66, 58, 0.9, 'n', { glow: 0.35 });
    onWall(R, 'e0swache', 46, 3.7, 56, 0.75, 'w', { glow: 0.35 });
    onWall(R, 'e0nflora', 18, 3.6, 56, 1.5, 'e', { glow: 0.8 });
    onWall(R, 'e0sausgang', AX, 3.58, 63, 1.1, 'n', { glow: 0.35 });
    // Grün auf der Brüstung, das zur Halle hin herabhängt
    for (const [x, k] of [
      [19, 0],
      [21, 1],
      [23.2, 2],
      [25.2, 0],
      [38.8, 1],
      [40.8, 0],
      [42.8, 2],
      [44.8, 1],
    ]) onWall(R, 'e0ranke' + k, x, 1.3, 53.98, 1.7, 'n', { h: 1.2, ...FAR });
    all('e0farn', 2.46, 0.8, [
      [19.5, 54.5],
      [24.5, 54.5],
      [39.5, 54.5],
      [44.5, 54.5],
    ]);
    all('e0vase3', 2.46, 0.66, [
      [22, 54.5],
      [42, 54.5],
    ]);

    // ================================================================ Große Halle
    R.push({ sprite: '', x: AX, y: 4.7, z: 36, w: 4.3, h: 1.8, role: 'planeten', far: true });
    one('e0uhr', AX, 1, 36, 1.25, { frames: 2, rate: 1, glow: 0.25, tint: [0.86, 0.86, 0.86], ...FAR });
    flat('e0stern', AX, 0, 47.2, 5.4, Math.PI, FAR);
    for (const [k, x] of [27, 37].entries()) for (const [i, z] of [24.5, 26, 27.5].entries()) R.push({ sprite: '', x, y: 0.5, z, w: 0.62, h: i === 1 ? 1.9 : 1.2, role: 'brunnen', phase: k * 3 + i * 0.9, far: true });
    for (const x of [25.5, 38.5]) R.push({ sprite: '', x, y: 0, z: 18.92, w: 2.36, h: 6.5, role: 'kabine', phase: x > 32 ? 5.4 : 0, far: true });
    for (const x of [24.5, 25.5, 26.5, 37.5, 38.5, 39.5]) for (let y = 0.5; y < 6.4; y += 1.5) onWall(R, 'e0glas', x, y, 19.02, 1, 's', { h: 1.5, ...FAR });
    // Strahler: Kegel, die man im Dunst sieht
    for (const z of [23, 30, 37, 44]) {
      both((mx) => {
        beam(mx(24.12), 2.85, z, [mx(24.7), 6.3, z], 0.7, AMBER, 1.1);
        beam(mx(24.12), 2.75, z, [mx(24.8), 0.1, z], 0.6, GOLDEN, 0.6);
      });
    }
    for (const [z, w, e] of [
      [26.5, TEAL, LILAC],
      [33.5, LILAC, TEAL],
      [40.5, TEAL, PINK],
    ] as [number, RGB, RGB][]) {
      beam(22.1, 5.6, z, [29, 0.2, z], 1.2, w, 0.75);
      beam(41.9, 5.6, z, [35, 0.2, z], 1.2, e, 0.75);
    }
    for (const x of [22.5, 41.5]) for (const z of [26, 40, 46.6]) {
      const k = Math.floor(x + z);
      one(k % 2 ? 'e0banane' : 'e0palme' + (z > 30 ? 1 : 0), x < 32 ? x + 0.4 : x + 0.1, 0.46, z + 0.5, k % 2 ? 1.7 : 2.1, FAR);
    }
    for (const [x, z, s, w] of [
      [22.4, 25.4, 'e0farn', 0.95],
      [23.5, 27.6, 'e0vase4', 0.8],
      [23.4, 25.4, 'e0monstera', 0.95],
      [22.4, 27.6, 'e0vase0', 0.76],
      [41.5, 25.4, 'e0farn2', 0.95],
      [40.4, 27.6, 'e0vase2', 0.8],
      [40.5, 25.3, 'e0vase1', 0.8],
      [41.6, 27.6, 'e0monstera', 0.95],
      [22.5, 39.4, 'e0vase2', 0.8],
      [23.5, 41.5, 'e0farn', 0.95],
      [22.5, 41.6, 'e0monstera', 0.95],
      [23.5, 39.4, 'e0farn2', 0.9],
      [40.4, 39.5, 'e0vase3', 0.8],
      [41.5, 41.6, 'e0farn', 0.95],
      [40.5, 41.5, 'e0vase0', 0.8],
      [41.6, 39.4, 'e0farn2', 0.9],
      [23.5, 47.5, 'e0vase1', 0.8],
      [22.4, 46.4, 'e0farn', 0.9],
      [40.4, 47.5, 'e0vase4', 0.8],
      [41.6, 46.4, 'e0monstera', 0.9],
    ] as [number, number, string, number][]) one(s, x, 0.46, z, w);
    // Beete neben der Treppe, in drei Stufen
    for (const [z, y] of [
      [51.5, 0.46],
      [52.5, 0.96],
      [53.5, 1.46],
    ]) {
      for (let x = 18.6; x < 26; x += 1.25) {
        both((mx) => {
          const r = h2(Math.floor(x * 7), Math.floor(z * 5) + (mx(1) === 1 ? 0 : 3));
          const s = r < 0.2 ? 'e0farn' : r < 0.34 ? 'e0farn2' : r < 0.46 ? 'e0monstera' : r < 0.56 ? 'e0vase0' : r < 0.66 ? 'e0vase2' : r < 0.76 ? 'e0vase3' : r < 0.88 ? 'e0vase1' : 'e0vase4';
          one(s, mx(x), y - (s.startsWith('e0vase') ? 0.3 : 0), z, s.startsWith('e0farn') ? 1 : 0.86, FAR);
        });
      }
    }
    all('e0statue', 1, 1.05, [
      [26.5, 48.5],
      [37.5, 48.5],
    ], { glow: 0.3, ...FAR });
    // Kioske: Markise, Blende, Leuchtschrift – und was darin liegt
    for (const [x, k, name, inner] of [
      [22.5, 0, 'e0npresse', 1],
      [41.5, 1, 'e0ntabak', -1],
    ] as [number, number, string, number][]) {
      for (const dx of [-1.55, 1.55]) for (const dz of [-1.55, 1.55]) one('e0pfosten', x + dx, 0, 33.5 + dz, 0.16, { h: 1.72, ...FAR });
      flat('e0markise' + k, x, 1.7, 33.5, 3.4, 0, { tint: [0.6, 0.6, 0.6], ...FAR });
      for (const s of [-1, 1]) {
        onWall(R, 'e0blende' + k, x, 1.4, 33.5 + s * 1.68, 3.36, s > 0 ? 's' : 'n', FAR);
        onWall(R, 'e0blende' + k, x + s * 1.68, 1.4, 33.5, 3.36, s > 0 ? 'e' : 'w', FAR);
      }
      onWall(R, name, x + inner * 1.72, 1.34, 33.5, 1.9, inner > 0 ? 'e' : 'w', { glow: 0.9, ...FAR });
      onWall(R, name, x, 1.34, 33.5 + 1.72, 1.7, 's', { glow: 0.9, ...FAR });
      one('e0kasse', x + inner * 0.9, 0.5, 32.6, 0.46);
      one('e0bonbon', x + inner * 0.9, 0.5, 34.4, 0.6);
      one('e0lampe', x + inner * 0.1, 0.5, 33.5, 0.42, { glow: 0.6 });
    }
    one('e0globus', 41.4, 0.5, 34.5, 0.5);
    one('e0zeitung', 24.6, 0, 31.4, 0.52);
    one('e0zeitung', 39.4, 0, 35.6, 0.52);
    one('e0papagei', 25.3, 0, 35.4, 0.6, { frames: 2, rate: 0.6 });
    // Auskunft
    all('e0lampe', 0.5, 0.42, [
      [30.5, 33.5],
      [33.5, 38.5],
    ], { glow: 0.6 });
    one('e0telefon', 32.4, 0.5, 33.5, 0.36);
    one('e0glocke', 31.6, 0.5, 33.7, 0.28);
    one('e0schreib', 31.4, 0.5, 38.4, 0.5);
    one('e0vase1', 33.4, 0.5, 33.5, 0.6);
    one('e0vase3', 30.4, 0.5, 38.5, 0.6);
    onWall(R, 'e0sauskunft', AX, 0.16, 33, 1.3, 'n', { glow: 0.35 });
    onWall(R, 'e0sauskunft', AX, 0.16, 39, 1.3, 's', { glow: 0.35 });
    // Warteinseln
    for (const x of [27, 37]) {
      one('e0lampe', x - 0.4, 0.5, 42.6, 0.46, { glow: 0.6 });
      one('e0vase4', x + 0.45, 0.5, 43.4, 0.62);
      one('e0steh', x < 32 ? 24.6 : 39.4, 0, 44.6, 0.46, { glow: 0.4 });
    }
    one('e0koffer1', 28.6, 0, 41.4, 0.5);
    one('e0koffer0', 35.5, 0, 44.4, 0.52);
    one('e0koffer2', 36.1, 0, 44.6, 0.44);
    one('e0wagen', 29.2, 0, 21.6, 0.95);
    one('e0schirm', 38.4, 0, 44.4, 0.5);
    all('e0kordel', 0, 1.1, [
      [28.4, 20.6],
      [35.6, 20.6],
    ]);
    // Seitenschiffe
    for (let z = 20.5; z < 49; z += 4) both((mx) => one('e0pendel', mx(20.5), 3, z, 0.42, { hang: true, glow: 0.45 }));
    for (const [x, z, s] of [
      [18.5, 20.5, 'e0monstera'],
      [18.5, 21.5, 'e0farn'],
      [18.5, 28.5, 'e0farn2'],
      [18.5, 29.5, 'e0vase2'],
      [18.5, 30.5, 'e0farn'],
      [18.5, 33.5, 'e0vase0'],
      [18.5, 34.5, 'e0monstera'],
      [45.5, 20.5, 'e0farn'],
      [45.5, 21.5, 'e0vase3'],
      [45.5, 28.5, 'e0monstera'],
      [45.5, 29.5, 'e0farn2'],
      [45.5, 30.5, 'e0vase1'],
      [45.5, 33.5, 'e0farn'],
      [45.5, 34.5, 'e0vase4'],
    ] as [number, number, string][]) one(s, x, 0.46, z, 0.88);
    for (const [k, z] of [20.6, 29.5].entries()) {
      onWall(R, 'e0plakat' + k, 18, 0.95, z, 0.8, 'e');
      onWall(R, 'e0plakat' + (2 - k), 46, 0.95, z + 0.6, 0.8, 'w');
    }
    onWall(R, 'e0plakat2', 18, 0.9, 32.6, 0.8, 'e');
    onWall(R, 'e0sgarderobe', 18, 1.58, 25, 1.25, 'e', { glow: 0.35 });
    onWall(R, 'e0sgarten', 18, 1.58, 37, 1.5, 'e', { glow: 0.35 });
    onWall(R, 'e0sgarten', 18, 1.58, 47, 1.5, 'e', { glow: 0.35 });
    onWall(R, 'e0nautomat', 46, 1.62, 26, 1.9, 'w', { glow: 0.85 });
    onWall(R, 'e0swarte', 46, 1.58, 47, 1.3, 'w', { glow: 0.35 });
    for (const x of [20, 44]) onWall(R, 'e0streppe', x, 1.62, 18, 0.9, 's', { glow: 0.35 });
    all('e0zypresse', 0, 0.66, [
      [21.4, 19.6],
      [42.6, 19.6],
      [25.4, 49.4],
      [38.6, 49.4],
      [18.6, 24.4 - 1],
      [45.4, 23.4],
    ]);
    one('e0koffer1', 45.2, 0.5, 38.5, 0.5);
    one('e0koffer0', 18.5, 0.5, 49.5, 0.5);
    one('e0koffer2', 45.4, 0.5, 48.6, 0.5);
    all('e0palme0', 0.46, 2, [
      [22.6, 18.7],
      [41.4, 18.7],
    ], FAR);
    all('e0girlande', 0, 0, []);
    for (const z of [26.5, 33.5, 40.5]) for (const [x, from] of [
      [22, 'e'],
      [42, 'w'],
    ] as [number, 'e' | 'w'][]) onWall(R, 'e0girlande', x, 2.55, z, 4.8, from, { h: 1.3, glow: 0.12, ...FAR });

    // ================================================================ Aufzughalle
    for (const [k, x] of [24, 27, 32, 37, 40].entries()) onWall(R, 'e0zeiger', x, 2.86, 5, 0.9, 's', { frames: 6, rate: 0.35 + k * 0.07, phase: k * 1.7, glow: 0.3 });
    all('e0luester', 4, 1.7, [
      [32, 8.5],
      [32, 13],
    ], { hang: true, glow: 0.45 });
    all('e0vase1', 1.46, 0.85, [
      [22.6, 16.5],
      [41.4, 16.5],
    ]);
    all('e0farn', 1.46, 0.9, [
      [23.5, 16.5],
      [40.5, 16.5],
    ]);
    all('e0steh', 1, 0.46, [
      [28.4, 16.4],
      [35.6, 16.4],
    ], { glow: 0.4 });
    all('e0kugel', 1, 0.74, [
      [29.4, 5.6],
      [34.6, 5.6],
    ]);
    one('e0seile', 42.5, 3, 12, 1.4, { hang: true });
    one('e0sperre', 40.4, 1, 12, 1.1, { frames: 2, rate: 1.6 });
    R.push({ sprite: '', x: 42.5, y: 1, z: 12, w: 1, emit: 'steam' });
    flat('twpapier0', 36, 1, 10.4, 0.5, 0.4, { tint: [0.6, 0.6, 0.6] });
    onWall(R, 'e0saufzug', 32, 3.7, 18, 1.5, 's', { glow: 0.35 });

    // ================================================================ Garderobe
    all('twbanker', 0.5, 0.42, [
      [10.5, 21.4],
      [10.5, 28.4],
    ], { glow: 0.7 });
    one('e0glocke', 10.6, 0.5, 23, 0.26);
    one('e0vase4', 10.5, 0.5, 26.6, 0.6);
    one('e0kasse', 10.5, 0.5, 20.6, 0.44);
    all('e0hut', 0.5, 0.42, [[10.5, 29.4]]);
    one('e0hut', 5, 1.25, 24.5, 0.42);
    one('e0koffer2', 6.4, 1.25, 28.5, 0.5);
    one('e0koffer0', 3.8, 1.25, 21.5, 0.5);
    one('e0puppe', 15.4, 0, 22.4, 0.66);
    one('e0koffer1', 1.6, 0.5, 30.5, 0.5);
    one('e0farn', 11.6, 0, 30.4, 0.8);
    onWall(R, 'e0sfern', 14, 1.62, 20.02, 1.5, 's', { glow: 0.35 });
    onWall(R, 'e0plakat0', 17, 0.6, 28, 0.7, 'w');
    onWall(R, 'e0plakat1', 14, 0.6, 31, 0.7, 'n');

    // ================================================================ Wintergarten
    R.push({ sprite: '', x: 9, y: 0.5, z: 41, w: 1.1, h: 2.1, role: 'brunnen', phase: 0.4 });
    for (const [x, z, w, r] of [
      [7.2, 39.4, 1.3, 0.4],
      [10.9, 42.3, 1.2, 2],
      [7, 42.6, 1, 4],
      [10.8, 39.4, 1, 1],
    ]) flat('e0seerose', x, 0.5, z, w, r);
    for (const [x, z, ph] of [
      [8.4, 39.2, 0],
      [9.8, 42.9, 1],
    ]) R.push({ sprite: 'e0koi', x, y: 0.506, z, w: 1.1, flat: true, rot: ph * 2, frames: 2, rate: 2.4, phase: ph });
    all('e0schilf', 0.44, 0.9, [
      [6.6, 38.6],
      [11.3, 38.7],
      [6.5, 43.4],
      [11.4, 43.3],
    ]);
    for (const [x, z, s, w] of [
      [2.4, 33, 'e0palme0', 2.6],
      [1.9, 47, 'e0banane', 2.2],
      [11, 50, 'e0palme1', 2.5],
      [13.8, 33, 'e0banane', 2.1],
      [4.8, 46, 'e0palme1', 2.2],
      [15.9, 50.2, 'e0palme0', 2],
    ] as [number, number, string, number][]) one(s, x, 0.44, z, w, FAR);
    for (const [x, z, s] of [
      [1.7, 34.6, 'e0monstera'],
      [1.8, 35.8, 'e0farn'],
      [1.7, 36.8, 'e0vase0'],
      [3.9, 33.2, 'e0farn2'],
      [4.8, 32.6, 'e0vase2'],
      [1.6, 32.8, 'e0monstera'],
      [1.7, 44.6, 'e0farn'],
      [1.8, 45.8, 'e0monstera'],
      [1.6, 48.6, 'e0farn2'],
      [2.4, 49.8, 'e0monstera'],
      [3.8, 49.6, 'e0vase1'],
      [5.4, 49.8, 'e0farn'],
      [9.5, 49.6, 'e0monstera'],
      [12.4, 49.7, 'e0farn2'],
      [13.4, 49.9, 'e0vase3'],
      [11.6, 32.7, 'e0farn'],
      [12.6, 33.3, 'e0vase4'],
      [15.4, 33.2, 'e0monstera'],
      [16.2, 34.4, 'e0farn'],
      [15.4, 34.6, 'e0vase1'],
      [13.5, 35.4, 'e0monstera'],
      [13.5, 36.4, 'e0farn'],
      [13.5, 45.4, 'e0farn2'],
      [13.5, 46.6, 'e0vase2'],
      [13.5, 47.5, 'e0farn'],
      [4.4, 45.4, 'e0farn'],
      [5.6, 45.6, 'e0vase4'],
      [16.4, 49.4, 'e0farn2'],
    ] as [number, number, string][]) one(s, x, s.startsWith('e0vase') ? 0.3 : 0.44, z, s.startsWith('e0farn') ? 1.15 : 1);
    for (const [x, z, k] of [
      [4, 36, 0],
      [8.5, 34, 1],
      [12, 40, 2],
      [5, 43, 1],
      [9, 47, 0],
      [15, 44, 1],
      [14, 37, 0],
      [3, 40, 2],
    ]) one('e0ranke' + k, x, 5, z, 1.8, { hang: true, h: 1.6 + (k & 1) * 0.6 });
    one('e0kaefig', 8.5, 3.4, 45.2, 0.66, { hang: true, frames: 2, rate: 0.9 });
    one('e0papagei', 12.4, 0, 37.4, 0.62, { frames: 2, rate: 0.5, phase: 1 });
    one('e0kaktus', 14.6, 0, 43.4, 0.6);
    all('e0steh', 0, 0.42, [
      [15.6, 38.4],
      [15.6, 45.4],
    ], { glow: 0.4 });
    for (const [x, z, c] of [
      [5, 36, MOON],
      [12, 38, MOON],
      [5, 45, MOON],
      [12, 46, MOON],
    ] as [number, number, RGB][]) beam(x, 4.9, z, [x + 0.9, 0.1, z + 0.4], 1.5, c, 0.7);

    // ================================================================ Automat
    onWall(R, 'e0nautomat', 54.5, 1.78, 20.03, 3.2, 's', { glow: 0.9 });
    onWall(R, 'e0nkaffee', 61.97, 1.66, 24.5, 1.7, 'w', { glow: 0.85 });
    one('e0kanne', 49.6, 0.5, 32.4, 0.5);
    one('e0kanne', 50.4, 0.5, 32.4, 0.5);
    one('e0kuchen', 52, 0.5, 32.4, 0.52);
    one('e0kuchen', 53.2, 0.5, 32.5, 0.52);
    one('e0kasse', 54.6, 0.5, 32.4, 0.46);
    one('e0bonbon', 48.4, 0.5, 30.8, 0.6);
    all('tw4hocker', 0, 0.42, [
      [50, 31.3],
      [51.4, 31.4],
      [52.8, 31.3],
      [54.2, 31.4],
      [49.5, 23],
      [51.2, 22.4],
      [53.4, 23],
      [55.2, 22.3],
      [57.4, 22.9],
      [59.2, 22.4],
      [51.4, 26.8],
      [53.2, 26.4],
      [55.4, 26.9],
      [57.2, 26.4],
    ]);
    all('e0vase1', 0.5, 0.42, [
      [50.5, 22.5],
      [56.5, 26.5],
    ]);
    all('e0vase3', 0.5, 0.42, [
      [58.5, 22.5],
      [59.5, 30.5],
    ]);
    one('e0monstera', 47.6, 0, 20, 1);
    one('e0farn2', 47.7, 0, 28.6, 1);
    one('e0palme1', 61.8, 0, 31.6, 1.7);
    onWall(R, 'e0plakat1', 47, 0.5, 23, 0.8, 'e');

    // ================================================================ Wartesaal
    onWall(R, 'e0tafel', 55, 1.65, 38, 4.4, 's', { frames: 3, rate: 0.4, glow: 0.4 });
    one('e0globus', 53.5, 0.5, 50.5, 0.6);
    all('twbanker', 0.5, 0.42, [
      [61.5, 41.4],
      [61.5, 44.6],
    ], { glow: 0.7 });
    one('e0telefon', 61.5, 0.5, 43, 0.36);
    one('e0schreib', 61.5, 0.5, 45.6, 0.46);
    onWall(R, 'e0plakat0', 63, 0.8, 41.4, 0.8, 'w');
    onWall(R, 'e0plakat2', 63, 0.8, 45, 0.8, 'w');
    onWall(R, 'e0plakat1', 57, 0.8, 51, 0.8, 'n');
    onWall(R, 'e0plakat0', 51, 0.8, 51, 0.8, 'n');
    onWall(R, 'twuhr', 63, 2.2, 43, 0.6, 'w');
    one('e0koffer0', 52.4, 0, 41.6, 0.5);
    one('e0koffer1', 55.5, 0, 44.6, 0.5);
    one('e0koffer2', 59.6, 0.5, 50.5, 0.5);
    one('e0wagen', 48.6, 0, 46.6, 0.95);
    one('e0zeitung', 47.6, 0, 40.4, 0.5);
    all('e0luester', 3.5, 1.4, [
      [51, 43],
      [58, 43],
    ], { hang: true, glow: 0.4 });
    one('e0palme1', 47.6, 0.46, 50, 1.7);
    one('e0banane', 62, 0.46, 49.8, 1.6);
    one('e0farn', 48.2, 0.46, 38.6, 0.9);
    one('e0vase0', 47.5, 0.4, 38.5, 0.76);
    one('e0farn2', 61.4, 0.46, 50.4, 0.9);

    // ================================================================ Blumenladen
    for (const [x, z, k] of [
      [4.6, 54.5, 0],
      [5.6, 54.5, 1],
      [6.6, 54.5, 2],
      [7.6, 54.5, 3],
      [8.6, 54.5, 4],
      [9.6, 54.5, 5],
      [10.6, 54.5, 0],
      [4.5, 55.6, 3],
      [4.5, 56.6, 4],
      [4.5, 57.6, 5],
      [4.5, 58.6, 1],
      [4.5, 59.6, 2],
      [4.5, 60.6, 0],
      [7.5, 57.5, 0],
      [8.5, 57.5, 2],
      [9.5, 57.5, 3],
      [7.5, 60.5, 5],
      [8.5, 60.5, 1],
      [9.5, 60.5, 4],
      [10.5, 60.5, 2],
      [11.5, 60.5, 3],
      [12.5, 60.5, 0],
    ]) one('e0eimer' + k, x, 2.46, z, 0.62);
    for (const [x, z, k] of [
      [12.6, 54.6, 1],
      [15.4, 54.6, 4],
      [6, 61.6, 2],
      [13.6, 62.4, 5],
      [14.6, 61.4, 0],
    ]) one('e0eimer' + k, x, 2, z, 0.6);
    one('e0binder', 13.5, 2.5, 57.6, 0.56, { tint: [0.55, 0.55, 0.55] });
    one('e0kasse', 16.4, 2.5, 60, 0.46);
    one('e0vase4', 16.5, 2.5, 61.4, 0.7);
    one('e0kugel', 14, 2, 55.4, 0.7);
    all('e0ranke1', 4, 1.5, [
      [7, 56],
      [12, 58.6],
    ], { hang: true, h: 1 });
    all('e0ranke2', 4, 1.5, [
      [10, 61.4],
      [5.6, 59],
    ], { hang: true, h: 1 });

    // ================================================================ Wache
    all('twstuhl', 2, 0.48, [
      [51.4, 59],
      [53.4, 59.1],
      [55.6, 58.9],
      [50.6, 58.3],
    ]);
    one('e0telefon', 50.6, 2.5, 60.4, 0.36);
    one('twbanker', 51.5, 2.5, 57.4, 0.42, { glow: 0.7 });
    onWall(R, 'twuhr', 53, 3.3, 54, 0.5, 's');
    onWall(R, 'twplan', 57, 2.8, 54, 1.4, 's');
    one('e0farn', 58.4, 2, 55, 0.8);
    flat('twpapier1', 53, 2, 57, 0.5, 1.1, { tint: [0.6, 0.6, 0.6] });
    return R.filter((q) => q.w > 0 || q.role);
  },
});
