// Einsatz „Neonviertel“: eine Regennacht am Kanal. Die Bande hat MIRA in den Club KRAKE verschleppt, und der steht am anderen
// Ende des Viertels – über ihm leuchtet, von überall zu sehen, ein Tintenfisch aus Neonröhren.
//
// Der Einsatz gehört zum Turmsturm (dieselbe Bande, dieselben Waffen, dieselben Regeln), aber nicht zum Turm: man wählt ihn im
// Titel, links vom Erdgeschoss, und wer ihn schafft, hat gewonnen – kein Aufzug führt weiter (FloorDef.solo).
//
//            Hafen, Boot                         Nord
//            Kai (Welle 4)
//            Hinterbühne: Garderobe | Lager | Büro mit Aquarium: MIRA | Kühlraum
//            CLUB KRAKE (Welle 3): Bar (West), Tanzfläche (0), Bühne (2), VIP (2, Ost)
//            Toiletten | Tunnel, Foyer | Mäntel
//   Spiel-   NACHTMARKT (Welle 2): sechs Stände       Terrasse (2),
//   halle    ------------- Brücke -------------       Nudelbar
//   Hinter-  Gasse |  NEONMEILE      | Parkdeck
//   hof      Konbini  (Welle 1)      Waschsalon | Pfandhaus
//            Start                                Süd
//
// Ablauf: Welle 1 → der Bauzaun auf der Brücke geht auf → Welle 2 → der Letzte hat den Schlüssel zum Club → Welle 3 auf der
// Tanzfläche → die Hinterbühne ist offen → MIRA losbinden (mechanics/rettung.ts) → Welle 4 am Kai → ins Boot.
// Das Pfandhaus öffnet nach 12 Abschüssen.
//
// Was hier steht und leuchtet, ist in neon-kulisse.ts; was sich regt (der Tintenfisch, Blaulicht, die Lichter im Club), in
// mechanics/neon.ts; Gasflaschen und Trafos, die in die Luft gehen, in mechanics/knall.ts.
import { T } from '../../art/tiles/ids';
import type { ArenaDef } from '../arena-def';
import { checkFloor, TOWER_THEME } from './common';
import { glow, lights, props, strings } from './neon-kulisse';
import { CityPlan, GATE, SEA, type House } from './stadt';

const W = 64,
  D = 118;

const KONBINI: House = { shops: [T.N_KONB, T.N_KONB2], band: T.N_BAND_G, skin: 'beton' };
const APOTHEKE: House = { shops: [T.N_BASE, T.N_PHARM, T.N_SHUT, T.N_PHARM, T.N_POSTER], band: T.N_BAND_G, skin: 'beton' };
const HOTEL: House = { shops: [T.N_SHUT3, T.N_POSTER, T.N_DOOR, T.N_SHUT], band: T.N_BAND_M, skin: 'ziegel' };
const TATTOO: House = { shops: [T.N_SHUT2, T.N_POSTER, T.N_SHUT3, T.N_BASE], band: T.N_BAND_R, skin: 'ziegel' };
const WASCH: House = { shops: [T.N_LAUND], band: T.N_BAND_C, skin: 'beton' };
const BAR: House = { shops: [T.N_ARC, T.N_SHUT, T.N_DOOR, T.N_ARC2], band: T.N_BAND_V, skin: 'ziegel' };
const PFAND: House = { shops: [T.N_PAWN, T.N_SHUT2, T.N_PAWN, T.N_POSTER], band: T.N_BAND_A, skin: 'beton' };
const HALLE: House = { shops: [T.N_ARC, T.N_ARC2], band: T.N_BAND_V, skin: 'beton' };
const NUDEL: House = { shops: [T.N_RAMEN], band: T.N_BAND_A, skin: 'ziegel' };
const KRAKE: House = { shops: [], skin: 'club' };
const SPEICHER: House = { shops: [T.N_SHUT, T.N_BASE, T.N_SHUT3, T.N_METER], skin: 'speicher' };
const HOCH: House = { shops: [T.N_SHUT], skin: 'glas' };

function plan(): CityPlan {
  const p = new CityPlan(W, D, 9);
  /** Zimmer mit Tür ins Freie, aus dem Verstärkung kommt: Ecke, Höhe */
  const den = (x: number, z: number, q: number): void => {
    p.room(x, z, x + 2, z + 2, 's', q);
    if (!q) p.raise(x, z, x + 2, z + 2, 0);
    p.roof(x, z, x + 2, z + 2, q * 0.25 + 2.25);
  };
  const door = (x0: number, z0: number, x1: number, z1: number, kind: 'hinter' | 'laden', q = 4): void => {
    p.leaf(x0, z0, x1, z1, kind, q * 0.25 + 2);
    p.raise(x0, z0, x1, z1, q);
  };
  /** Zellen unter freiem Himmel, deren Boden sonst eine Decke hätte (Stufen, Anleger) */
  const sky = (x0: number, z0: number, x1: number, z1: number): void => p.roof(x0, z0, x1, z1, 0);

  // ================================================================ Hafen und Kai
  p.box(0, 0, 63, 0, 'Σ');
  p.box(0, 0, 0, 15, 'Σ');
  p.box(63, 0, 63, 15, 'Σ');
  p.room(1, 1, 62, 8, 'თ', 1);
  p.put(1, 1, 62, 8, '水');
  p.room(3, 9, 60, 15, 'ზ', 4);
  p.pave(3, 9, 60, 10, (x) => (x % 3 ? T.N_PLANK : T.N_PLANK2));
  // der Anleger, davor das Gatter
  p.box(42, 7, 43, 8, 'l');
  p.raise(42, 7, 43, 8, 4);
  sky(42, 7, 43, 8);
  p.leaf(42, 9, 43, 9, 'kaitor', GATE);
  p.raise(42, 9, 43, 9, 4);
  p.box(41, 9, 41, 9, '門');
  p.box(44, 9, 44, 9, '門');
  p.put(37, 9, 40, 9, '柵');
  p.put(45, 9, 48, 9, '柵');
  for (const x of [6, 12, 18, 24, 30, 54, 59]) p.put(x, 9, x, 9, '杭');
  for (const [x, z] of [
    [4, 12],
    [12, 14],
    [20, 12],
    [52, 12],
    [53, 14],
  ]) p.put(x, z, x + 3, z + 1, '函');
  p.put(26, 14, 27, 15, 'B');
  p.put(38, 14, 40, 14, 'ビ');
  p.put(46, 12, 47, 13, '箱');
  p.put(31, 11, 31, 12, '箱');
  p.house(3, 16, 60, 16, SPEICHER);

  // ================================================================ Hinterbühne
  p.room(8, 22, 55, 24, 'ტ', 4);
  p.room(8, 17, 18, 20, 'ტ', 4);
  p.room(20, 17, 28, 20, 'ტ', 4);
  p.room(30, 17, 44, 20, 'უ', 4);
  p.room(46, 17, 54, 20, 'ტ', 4);
  door(12, 21, 13, 21, 'hinter');
  door(24, 21, 25, 21, 'hinter');
  door(35, 21, 36, 21, 'hinter');
  door(50, 21, 50, 21, 'hinter');
  door(19, 18, 19, 19, 'hinter');
  door(10, 16, 11, 16, 'hinter');
  door(33, 16, 34, 16, 'hinter');
  p.put(8, 17, 8, 20, '鏡');
  p.put(14, 17, 17, 17, '鏡');
  for (let z = 17; z <= 20; z++) p.field(7, z, 'e', 1, T.N_VANITY);
  for (let x = 14; x <= 17; x++) p.field(x, 16, 's', 1, T.N_VANITY);
  p.put(16, 20, 18, 20, '革');
  p.put(20, 17, 22, 17, '麦');
  p.put(27, 17, 28, 18, '麦');
  p.put(20, 20, 21, 20, '箱');
  p.put(38, 17, 44, 17, '魚');
  p.put(44, 18, 44, 20, '革');
  p.put(31, 19, 32, 19, '机');
  p.put(30, 17, 30, 18, '革');
  p.put(53, 17, 54, 18, '冷');
  p.put(46, 17, 47, 17, '箱');
  p.put(46, 20, 47, 20, '麦');
  p.put(28, 22, 31, 22, '箱');
  p.put(40, 24, 41, 24, '箱');
  p.put(8, 22, 8, 23, '箱');
  p.put(55, 24, 55, 24, '箱');
  den(3, 17, 4);
  door(4, 16, 4, 16, 'hinter');
  den(57, 17, 4);
  door(58, 16, 58, 16, 'hinter');

  // ================================================================ Tanzsaal
  p.room(12, 26, 51, 47, 'პ', 4);
  door(14, 25, 15, 25, 'hinter');
  door(48, 25, 49, 25, 'hinter');
  // die Grube und ihre Treppen
  p.box(22, 32, 41, 43, 'რ');
  p.raise(22, 32, 41, 43, 0);
  p.box(28, 44, 35, 44, 'ქ');
  p.raise(28, 44, 35, 44, 0);
  p.box(28, 45, 35, 45, 'ქ');
  p.raise(28, 45, 35, 45, 2);
  for (const [x, ch, q] of [
    [21, 'ღ', 0],
    [20, 'ღ', 2],
    [42, 'ყ', 0],
    [43, 'ყ', 2],
  ] as [number, string, number][]) {
    p.box(x, 37, x, 38, ch);
    p.raise(x, 37, x, 38, q);
  }
  for (const x of [21, 42]) {
    p.put(x, 32, x, 36, '欄');
    p.put(x, 39, x, 43, '欄');
  }
  p.put(22, 44, 27, 44, '欄');
  p.put(36, 44, 41, 44, '欄');
  // die Bühne
  p.raise(22, 26, 41, 31, 8);
  for (const [x, ch, q] of [
    [20, 'ყ', 4],
    [21, 'ყ', 6],
    [43, 'ღ', 4],
    [42, 'ღ', 6],
  ] as [number, string, number][]) {
    p.box(x, 28, x, 29, ch);
    p.raise(x, 28, x, 29, q);
  }
  p.put(30, 29, 33, 29, '皿');
  for (const x of [23, 40]) p.put(x, 29, x, 30, '響');
  p.put(25, 26, 26, 26, '箱');
  p.put(37, 26, 38, 26, '箱');
  for (const x of [13, 50]) p.put(x, 47, x, 47, '響');
  // die Bar
  p.put(16, 31, 16, 42, '酒');
  p.put(13, 31, 15, 31, '酒');
  for (let z = 31; z <= 44; z++) for (const k of [0, 1]) p.field(11, z, 'e', k, (z + k) % 2 ? T.N_BOTTLE : T.N_BOTTLE2);
  for (const [x, z] of [
    [19, 33],
    [19, 41],
    [24, 46],
    [39, 46],
  ]) p.put(x, z, x, z, '光');
  // VIP
  p.raise(46, 30, 51, 44, 8);
  p.box(44, 34, 44, 35, 'ყ');
  p.box(45, 34, 45, 35, 'ყ');
  p.raise(45, 34, 45, 35, 6);
  p.put(46, 30, 46, 33, '欄');
  p.put(46, 36, 46, 44, '欄');
  p.put(48, 30, 51, 30, '革');
  p.put(51, 31, 51, 32, '革');
  p.put(49, 32, 49, 32, '光');
  p.put(51, 36, 51, 39, '革');
  p.put(48, 39, 50, 39, '革');
  p.put(49, 37, 49, 37, '光');
  p.put(51, 41, 51, 44, '革');
  p.put(48, 44, 50, 44, '革');
  p.put(49, 42, 49, 42, '光');
  den(53, 33, 8);
  door(52, 34, 52, 34, 'hinter', 8);
  p.put(17, 26, 18, 27, 'B');
  den(8, 27, 4);
  door(11, 28, 11, 28, 'hinter');

  // ================================================================ Tunnel, Foyer, Toiletten, Mäntel
  p.room(29, 48, 34, 53, 'ჟ', 4);
  p.room(26, 54, 37, 59, 'ო', 4);
  p.put(26, 55, 27, 55, '酒');
  p.put(36, 55, 37, 55, '酒');
  p.room(18, 49, 24, 59, 'ს', 4);
  door(20, 48, 21, 48, 'hinter');
  door(25, 57, 25, 58, 'hinter');
  p.put(18, 50, 18, 56, '個');
  p.put(24, 50, 24, 53, 'β');
  p.room(39, 49, 46, 59, 'ო', 4);
  door(43, 48, 44, 48, 'hinter');
  door(38, 57, 38, 58, 'hinter');
  p.put(41, 50, 41, 54, '酒');
  p.put(43, 51, 46, 51, '衣');
  p.put(43, 53, 46, 53, '衣');
  // die Front: das Tor
  p.leaf(29, 60, 34, 60, 'krake', 3.75);
  p.raise(29, 60, 34, 60, 4);
  p.house(18, 60, 46, 60, KRAKE);
  den(14, 57, 4);
  door(14, 60, 15, 60, 'hinter');
  den(47, 57, 8);
  door(48, 60, 49, 60, 'hinter', 8);

  // ================================================================ Nachtmarkt und Terrasse
  p.room(14, 61, 44, 78, 'დ', 4);
  p.room(45, 61, 49, 78, 'დ', 8);
  p.box(43, 68, 43, 71, 'ყ');
  p.box(44, 68, 44, 71, 'ყ');
  p.raise(44, 68, 44, 71, 6);
  sky(43, 68, 44, 71);
  p.put(45, 61, 45, 67, '柵');
  p.put(45, 72, 45, 78, '柵');
  p.put(46, 78, 49, 78, '柵');
  p.put(14, 78, 26, 78, '柵');
  p.put(37, 78, 44, 78, '柵');
  p.pave(31, 61, 32, 78, (_x, z) => (z % 6 === 0 ? T.N_DRAIN : undefined));
  p.stand(16, 63, ['CCCCC', 'C....', 'CCC.C'], 0);
  p.stand(20, 68, ['CCC.C', 'C...C', 'CCCCC'], 1);
  p.stand(16, 73, ['C.CCC', 'C...C', 'CCCCC'], 2);
  p.stand(36, 63, ['CCCCC', '....C', 'C.CCC'], 2);
  p.stand(36, 68, ['C.CCC', 'C...C', 'CCCCC'], 0);
  p.stand(37, 73, ['CCC.C', 'C...C', 'CCCCC'], 1);
  p.put(31, 71, 32, 72, 'B');
  p.put(14, 62, 14, 63, '自');
  p.put(28, 65, 28, 65, '鉢');
  p.put(35, 76, 35, 76, '鉢');
  p.put(28, 76, 28, 76, '鉢');
  for (const z of [63, 65, 74, 76]) p.put(48, z, 48, z, '卓');

  // ================================================================ Spielhalle (Höhe 0)
  p.room(1, 63, 12, 78, 'ლ');
  p.box(12, 69, 12, 72, 'ყ');
  p.box(13, 69, 13, 72, 'ყ');
  p.raise(13, 69, 13, 72, 2);
  p.roof(12, 69, 13, 72, 3.25);
  p.glazed(13, 64, 13, 67, 1, 3, 'n_glas');
  p.glazed(13, 74, 13, 77, 1, 3, 'n_glas');
  p.house(13, 61, 13, 78, HALLE);
  for (const x of [3, 7]) {
    p.put(x, 65, x, 68, '機');
    p.put(x, 73, x, 76, '機');
  }
  p.put(10, 65, 10, 67, '機');
  p.put(10, 74, 10, 77, '機');
  p.put(5, 70, 6, 70, 'η');
  p.put(1, 71, 1, 72, '会');
  den(1, 59, 0);
  door(2, 62, 2, 62, 'hinter', 0);

  // ================================================================ Nudelbar (Höhe 2)
  p.room(51, 63, 62, 76, 'მ', 8);
  p.room(50, 68, 50, 71, 'მ', 8);
  p.roof(50, 68, 50, 71, 4);
  p.house(50, 61, 50, 78, NUDEL);
  p.put(55, 66, 59, 66, '食');
  p.put(55, 67, 55, 72, '食');
  p.put(55, 73, 59, 73, '食');
  p.put(62, 66, 62, 73, 'δ');
  p.put(52, 64, 53, 64, '卓');
  p.put(52, 75, 53, 75, '卓');
  p.put(60, 75, 61, 75, '麦');
  den(56, 59, 8);
  door(57, 62, 57, 62, 'hinter', 8);

  // ================================================================ Kanal und Brücke
  p.room(1, 79, 62, 84, 'თ', 1);
  p.put(1, 79, 62, 84, '水');
  p.room(27, 79, 36, 84, 'ვ', 4);
  for (const x of [27, 36]) p.put(x, 79, x, 83, '柵');
  p.box(27, 84, 28, 84, '門');
  p.box(35, 84, 36, 84, '門');
  p.leaf(29, 84, 34, 84, 'markttor', GATE);
  p.raise(29, 84, 34, 84, 4);

  // ================================================================ Uferweg und Straße
  p.room(15, 85, 48, 87, 'ბ', 4);
  p.put(15, 85, 26, 85, '柵');
  p.put(37, 85, 48, 85, '柵');
  p.put(18, 87, 19, 87, '自');
  p.put(43, 87, 43, 87, '自');
  p.put(21, 87, 21, 87, '電');
  p.room(24, 88, 39, 114, 'ა', 4);
  p.room(24, 88, 26, 114, 'ბ', 4);
  p.room(37, 88, 39, 114, 'ბ', 4);
  p.pave(31, 91, 31, 114, (_x, z) => (z % 3 ? T.N_LANE : undefined));
  p.pave(27, 88, 36, 89, T.N_ZEBRA);
  p.pave(27, 90, 36, 90, T.N_STOP);
  p.pave(26, 86, 26, 114, (_x, z) => (z < 91 ? T.N_TACT : undefined));
  p.pave(37, 86, 37, 114, (_x, z) => (z < 91 ? T.N_TACT : undefined));
  for (const x of [27, 36]) p.pave(x, 91, x, 114, (_x, z) => (z % 6 === 2 ? T.N_DRAIN : undefined));
  p.pave(30, 95, 30, 95, T.N_HOLE);
  p.pave(34, 105, 34, 105, T.N_HOLE);
  p.house(15, 88, 23, 88, TATTOO);
  p.house(40, 88, 48, 88, BAR);
  p.house(23, 88, 23, 91, TATTOO);
  p.house(23, 95, 23, 99, APOTHEKE);
  p.house(23, 100, 23, 107, KONBINI);
  p.house(23, 108, 23, 114, HOTEL);
  p.house(40, 88, 40, 96, BAR);
  p.house(40, 101, 40, 105, PFAND);
  p.house(40, 106, 40, 114, WASCH);
  p.house(24, 115, 39, 115, HOCH);
  // Autos, die niemand mehr wegfährt: Deckung, eine Sperre – und das eigene, mit offenem Kofferraum
  p.car(28, 103, 'n', T.N_CAR);
  p.car(33, 97, 's', T.N_CAB_Y);
  p.car(29, 91, 'w', T.N_COP);
  p.put(34, 106, 35, 109, 'ロ');
  p.put(24, 97, 24, 97, '電');
  p.put(39, 103, 39, 104, '自');
  p.put(24, 110, 24, 111, 'ゴ');
  p.put(32, 101, 33, 102, 'B');

  // ================================================================ Konbini, Gasse, Hinterhof
  p.room(10, 100, 22, 107, 'ი', 4);
  p.glazed(23, 101, 23, 104, 1, 3, 'n_glas');
  door(23, 105, 23, 106, 'laden');
  for (const x of [13, 16, 19]) p.put(x, 102, x, 105, '棚');
  p.put(10, 100, 21, 100, '冷');
  p.put(18, 107, 21, 107, '会');
  p.room(9, 92, 23, 94, 'გ', 4);
  p.room(3, 89, 8, 109, 'გ', 4);
  door(9, 104, 9, 104, 'hinter');
  p.put(12, 92, 13, 92, 'ゴ');
  p.put(18, 94, 19, 94, 'ビ');
  p.put(3, 95, 3, 97, 'ゴ');
  p.put(8, 97, 8, 98, 'ビ');
  p.put(6, 101, 6, 101, '電');
  p.put(3, 105, 3, 106, '自');
  p.put(4, 89, 6, 89, 'ビ');
  den(4, 111, 4);
  door(5, 110, 5, 110, 'hinter');

  // ================================================================ Parkdeck, Waschsalon, Pfandhaus
  p.room(42, 93, 60, 104, 'ნ', 4);
  p.room(40, 97, 41, 100, 'ნ', 4);
  p.roof(40, 97, 41, 100, 3.25);
  p.room(45, 88, 46, 92, 'ნ', 4);
  p.roof(45, 88, 46, 92, 3.25);
  for (const x of [48, 54]) for (const z of [97, 101]) p.box(x, z, x, z, 'Ш');
  p.car(49, 93, 'n', T.N_CAR_G);
  p.car(55, 97, 'e', T.N_CAR);
  p.car(44, 101, 'w', T.N_CAB_Y);
  p.put(42, 93, 42, 93, '電');
  p.put(60, 101, 60, 103, '麦');
  den(57, 89, 4);
  door(58, 92, 58, 92, 'hinter');
  p.room(41, 106, 52, 112, 'კ', 4);
  p.glazed(40, 107, 40, 109, 1, 3, 'n_glas');
  door(40, 110, 40, 111, 'laden');
  door(50, 105, 51, 105, 'hinter');
  p.put(42, 106, 48, 106, '洗');
  p.put(43, 109, 48, 109, '洗');
  p.put(43, 112, 49, 112, '椅');
  p.put(52, 109, 52, 111, '自');
  p.room(54, 106, 61, 112, 'ნ', 4);
  door(57, 105, 58, 105, 'hinter');
  p.put(54, 106, 54, 111, '棚');
  p.put(61, 106, 61, 111, '棚');
  p.put(56, 112, 59, 112, '棚');
  p.put(56, 109, 59, 109, '会');
  glow(p);
  return p;
}

const P = plan();

export const NEONVIERTEL: ArenaDef = checkFloor(P, {
  id: 'neon',
  name: 'RETTE MIRA',
  where: 'IM NEONVIERTEL',
  unlockWave: 0,
  cells: P.cells(),
  map: P.map,
  heights: P.heights,
  lintelTex: T.N_JAMB,
  capTex: T.N_RAILTOP,
  rimTex: T.N_CANAL,
  bankTex: T.N_CANAL,
  stacked: true,
  readable: true,
  flanks: true,
  doorSlide: true,
  doorCol: (x, z) => P.doorCol(x, z),
  doorLook: (x, z) => P.doorLook(x, z),
  lightReach: 30,
  lightBudget: 30,
  rain: true,
  mirrors: [
    { y: SEA, x0: 1, z0: 0.5, x1: 62.5, z1: 13.4, k: 0.95 },
    { y: 1, x0: 2, z0: 12.6, x1: 62, z1: 16.2, k: 0.9 },
    { y: 1, x0: 7, z0: 16.5, x1: 56, z1: 25.4, k: 0.55 },
    { y: 0, x0: 21.4, z0: 31.4, x1: 42.6, z1: 45, k: 0.95 },
    { y: 1, x0: 11, z0: 25, x1: 53, z1: 48.6, k: 0.9 },
    { y: 1, x0: 17, z0: 48, x1: 47.5, z1: 60.8, k: 0.9 },
    { y: 1, x0: 13.2, z0: 60, x1: 45, z1: 78.8, k: 0.95 },
    { y: 2, x0: 44, z0: 60, x1: 63, z1: 79, k: 0.9 },
    { y: SEA, x0: 13, z0: 77.8, x1: 50, z1: 88, k: 0.95 },
    { y: 1, x0: 2, z0: 87, x1: 62, z1: 116, k: 0.95 },
  ],
  fixed: () => P.fixed,
  start: { x: 31.4, z: 110.6, yaw: -Math.PI / 2 },
  altar: { x: 33, z: 102 },
  tip: 'SIE HABEN MIRA IN DEN CLUB AM ENDE DER STRASSE GEBRACHT',
  tipCol: [1, 0.36, 0.66],
  musicKey: -2,
  theme: {
    ...TOWER_THEME,
    fog: [0.03, 0.022, 0.055],
    fogDensity: 0.0085,
    ambient: [0.18, 0.17, 0.26],
    moonDir: [0.2, 0.93, 0.3],
    moonCol: [0.1, 0.11, 0.22],
    glow: [0, 0, 0],
    sky: { ...TOWER_THEME.sky, top: [0.012, 0.008, 0.04], horizon: [0.2, 0.06, 0.2], auroraA: [0.24, 0.06, 0.2], auroraB: [0.08, 0.06, 0.26], halo: [0.12, 0.08, 0.2], ridge: [0.02, 0.012, 0.045] },
  },
  tower: {
    no: 8,
    solo: true,
    near: 40,
    waves: [
      {
        grade: 2,
        plan: { cost: 24, rate: 0.75, room: 0.6, shape: 'steady' },
        cast: [
          { type: 'thug', weight: 6, max: 10 },
          { type: 'gunner', weight: 2, max: 3 },
          { type: 'trooper', weight: 0.5, max: 1 },
        ],
      },
      {
        grade: 3,
        plan: { cost: 38, rate: 0.85, room: 0.7, shape: 'surges' },
        cast: [
          { type: 'thug', weight: 6, max: 12 },
          { type: 'gunner', weight: 2.6, max: 4 },
          { type: 'trooper', weight: 1, max: 2 },
          { type: 'merc', weight: 0.6, max: 1 },
          { type: 'heavy', weight: 0.3, max: 1 },
        ],
        tip: 'DER NACHTMARKT GEHÖRT IHNEN - HOL IHN DIR',
        depot: { x: 32, z: 72 },
      },
      {
        grade: 3,
        plan: { cost: 52, rate: 1, room: 0.8, shape: 'rush' },
        cast: [
          { type: 'thug', weight: 6, max: 13 },
          { type: 'gunner', weight: 2.6, max: 4 },
          { type: 'trooper', weight: 1.4, max: 3 },
          { type: 'merc', weight: 1, max: 2 },
          { type: 'heavy', weight: 0.5, max: 1 },
        ],
        tip: 'DIE TANZFLÄCHE IST ERÖFFNET',
        depot: { x: 18, z: 27 },
      },
      {
        grade: 4,
        plan: { cost: 46, rate: 1, room: 0.8, shape: 'surges' },
        cast: [
          { type: 'thug', weight: 6, max: 12 },
          { type: 'gunner', weight: 2.4, max: 4 },
          { type: 'trooper', weight: 1.6, max: 3 },
          { type: 'merc', weight: 1.2, max: 2 },
          { type: 'heavy', weight: 0.8, max: 2 },
        ],
        tip: 'HALTE DEN KAI, BIS DAS BOOT DA IST',
        depot: { x: 27, z: 15 },
      },
    ],
    posts: [
      { type: 'thug', x: 28.6, z: 95.2 },
      { type: 'thug', x: 35.5, z: 94.5 },
      { type: 'thug', x: 25.4, z: 95.5 },
      { type: 'gunner', x: 34, z: 89.5 },
      { type: 'thug', x: 20.5, z: 101.6 },
      { type: 'thug', x: 14.6, z: 103.5 },
      { type: 'thug', x: 16, z: 93.4 },
      { type: 'gunner', x: 5.6, z: 99.5 },
      { type: 'thug', x: 45.5, z: 98.6 },
      { type: 'thug', x: 52, z: 99 },
      { type: 'gunner', x: 50.5, z: 110.6 },
      { type: 'thug', x: 24.5, z: 86.6 },
      { type: 'thug', x: 40.5, z: 86.6 },
    ],
    entries: [
      { x: 5.5, z: 112.5 },
      { x: 58.5, z: 90.5 },
      { x: 2.5, z: 60.5 },
      { x: 15.5, z: 58.4 },
      { x: 48.5, z: 58.4 },
      { x: 57.5, z: 60.4 },
      { x: 9.4, z: 28.5 },
      { x: 54.6, z: 34.5 },
      { x: 4.5, z: 18.5 },
      { x: 58.5, z: 18.5 },
    ],
    locks: [
      { name: 'PFANDHAUS', doors: [{ x: 58, z: 105.5 }], kills: 12, gift: { x: 57.5, z: 107.6 } },
      {
        name: 'NACHTMARKT',
        doors: [{ x: 32, z: 84.5 }],
        wave: 1,
        posts: [
          { type: 'thug', x: 30, z: 75.4 },
          { type: 'thug', x: 34, z: 66.5 },
          { type: 'gunner', x: 26.4, z: 66.4 },
          { type: 'thug', x: 24.5, z: 76.6 },
          { type: 'thug', x: 18.5, z: 70.4 },
          { type: 'gunner', x: 46.8, z: 66 },
          { type: 'thug', x: 41.6, z: 70 },
          { type: 'trooper', x: 53.4, z: 70 },
          { type: 'thug', x: 9.4, z: 71.4 },
          { type: 'thug', x: 5.4, z: 75.4 },
          { type: 'heavy', x: 32, z: 63 },
        ],
      },
      {
        name: 'CLUB KRAKE',
        doors: [{ x: 32, z: 60.5 }],
        card: 2,
        posts: [
          { type: 'thug', x: 30, z: 57.5 },
          { type: 'thug', x: 34.4, z: 51 },
          { type: 'thug', x: 27.5, z: 40.5 },
          { type: 'thug', x: 36.5, z: 38 },
          { type: 'thug', x: 32, z: 35.5 },
          { type: 'gunner', x: 32, z: 27.6 },
          { type: 'trooper', x: 47.6, z: 41 },
          { type: 'merc', x: 48, z: 34.4 },
          { type: 'thug', x: 14.5, z: 36.5 },
          { type: 'thug', x: 18, z: 38.5 },
          { type: 'gunner', x: 22, z: 55.5 },
          { type: 'thug', x: 42.4, z: 56 },
        ],
      },
      {
        name: 'HINTERBÜHNE',
        doors: [
          { x: 15, z: 25.5 },
          { x: 49, z: 25.5 },
        ],
        wave: 3,
        posts: [
          { type: 'thug', x: 22, z: 23.4 },
          { type: 'trooper', x: 33, z: 23.6 },
          { type: 'thug', x: 44, z: 22.8 },
          { type: 'gunner', x: 13.6, z: 19 },
          { type: 'heavy', x: 37.4, z: 19.6 },
        ],
      },
      {
        name: 'KAI',
        doors: [
          { x: 11, z: 16.5 },
          { x: 34, z: 16.5 },
        ],
        rescue: {
          after: 3,
          x: 40.5,
          z: 19.2,
          time: 3.2,
          raid: ['thug', 'thug', 'gunner', 'thug'],
          name: 'MIRA',
          call: 'SIE HALTEN MICH IM CLUB KRAKE FEST - BEEIL DICH!',
          hint: 'SIE SITZT IM BÜRO HINTER DER BÜHNE - BLEIB BEI IHR STEHEN',
          thanks: 'HINTEN RAUS ZUM KAI - DORT LIEGT MEIN BOOT',
          bye: 'NICHTS WIE WEG HIER',
          gift: { x: 42.6, z: 19.4 },
          boat: { x: 42.6, z: 5.5, from: { x: 58, z: 3.4 }, end: 9, krake: { x: 31, z: 15.96 } },
        },
        posts: [
          { type: 'thug', x: 24, z: 11 },
          { type: 'gunner', x: 49.5, z: 11 },
          { type: 'thug', x: 36, z: 12 },
        ],
      },
    ],
    exit: { x: 43, z: 8, r: 1 },
    view: { x: 32, z: 96 },
    // (der eigene Kofferraum)
    gift: { x: 29, z: 107.7 },
    bangs: [
      // Straße
      { kind: 'gas', x: 25.2, z: 102.2 },
      { kind: 'gas', x: 32.4, z: 100.4 },
      { kind: 'gas', x: 36.7, z: 95.6 },
      { kind: 'gas', x: 34, z: 90.4 },
      { kind: 'gas', x: 27.6, z: 89.6 },
      { kind: 'trafo', x: 24.5, z: 97.5 },
      { kind: 'trafo', x: 21.5, z: 87.5 },
      // Gasse, Hof, Parkdeck
      { kind: 'gas', x: 15.2, z: 94.5 },
      { kind: 'gas', x: 4.6, z: 97.6 },
      { kind: 'gas', x: 7.4, z: 101.6 },
      { kind: 'trafo', x: 6.5, z: 101.5 },
      { kind: 'gas', x: 47.4, z: 98.2 },
      { kind: 'gas', x: 53.4, z: 102.4 },
      { kind: 'gas', x: 59.4, z: 97.6 },
      { kind: 'trafo', x: 42.5, z: 93.5 },
      // Markt und Terrasse
      { kind: 'gas', x: 21.5, z: 64.4 },
      { kind: 'gas', x: 15.4, z: 72.2 },
      { kind: 'gas', x: 25.6, z: 70.8 },
      { kind: 'gas', x: 35.4, z: 70.4 },
      { kind: 'gas', x: 42.4, z: 72.4 },
      { kind: 'gas', x: 35.4, z: 65.4 },
      { kind: 'gas', x: 30, z: 63.4 },
      { kind: 'gas', x: 34, z: 76.6 },
      { kind: 'gas', x: 46.6, z: 69 },
      { kind: 'gas', x: 60.5, z: 68.5 },
      // Club: an der Bühne und hinter der Bar stehen Flaschen für den Nebel
      { kind: 'gas', x: 22.5, z: 31.5 },
      { kind: 'gas', x: 41.5, z: 31.5 },
      { kind: 'gas', x: 24, z: 36 },
      { kind: 'gas', x: 40, z: 40 },
      { kind: 'gas', x: 13.5, z: 44.4 },
      { kind: 'gas', x: 47.4, z: 40.6 },
      // Hinterbühne, Kai
      { kind: 'gas', x: 20, z: 24.4 },
      { kind: 'gas', x: 37, z: 22.4 },
      { kind: 'gas', x: 48.6, z: 18.5 },
      { kind: 'gas', x: 10.4, z: 12.6 },
      { kind: 'gas', x: 25, z: 13 },
      { kind: 'gas', x: 37, z: 13 },
      { kind: 'gas', x: 49.4, z: 13.4 },
      { kind: 'gas', x: 51.4, z: 10.6 },
    ],
  },
  lights,
  strings,
  props: () => props(P),
});
