// Grundriss der Konzernzentrale ACHERON. Man kommt im Regen über den Vorplatz und arbeitet sich in einem Bogen durch das Erdgeschoss:
//
//                                Norden
//              ┌──────────────── REAKTOR (5) ───────────────┐
//              │      Leitstand    Kern     Kapseln         │
//   ┌──────────┴───┬─────────────┬────────────┬─────────────┴──┐
//   │ Batterien     Serverhalle  │ Hydroponik   Labor   Sektion│
//   │ Leitwarte   RECHENZENTRUM(4)│         BIOLABOR (3)  Kälte │
//   ├──────────────────────────┬─┴─────────────────────────────┤
//   │ Café   Atrium   Aufzüge  │ Glaszimmer  Plätze   Loge     │
//   │        EMPFANG (1)       │ Eckbüro  GROSSRAUM (2)  Küche │
//   └──── Vorplatz ────────────┴───────────────────────────────┘
//
// Zwischen zwei Abteilen liegt eine Schleuse mit einem Schott an jedem Ende. Hinter den Aufzügen und Treppenhäusern (F.schacht)
// rückt Verstärkung an – jedes Abteil hat seine eigenen, sonst wären die Schotten nichts wert.
//
// Hell und dunkel wechseln: weißes Atrium, dämmriger Großraum, gleißendes Labor (und nebenan violette Nacht), dunkles
// Rechenzentrum, und am Ende nur noch das Licht des Kerns.
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import { h2 } from '../arena';
import { M, SitePlan } from './kit';
import { F } from './zeichen';

export const W = 82,
  D = 94;
/** Mitte des Reaktors */
export const CORE = { x: 41, z: 16 };

/** Farben des Lichts: kühles Weiß, Glühlampe, Eis, die Hausfarbe, Pflanzenlicht, Diodenblau, Bernstein, Mond, Notausgang */
export const TAG: RGB = [0.84, 0.94, 1],
  WARM: RGB = [1, 0.74, 0.44],
  EIS: RGB = [0.34, 0.84, 1],
  GIFT: RGB = [0.62, 1, 0.16],
  LILA: RGB = [1, 0.26, 0.94],
  BLAU: RGB = [0.16, 0.42, 1],
  BERN: RGB = [1, 0.6, 0.18],
  MOND: RGB = [0.34, 0.5, 0.95],
  FLUCHT: RGB = [0.24, 1, 0.5];

/** Säulen der Reihe nach */
const rows = (from: number, to: number, step: number): number[] => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

// ---------------------------------------------------------------- 1 Empfang

function empfang(p: SitePlan): void {
  // ---- Vorplatz: schwarzer Granit im Regen, rundum die Nachbarn
  p.box(3, 86, 41, 93, M.gegenueber);
  p.room(4, 86, 40, 92, F.platz);
  p.box(3, 85, 41, 85, M.fassade);
  // (hinter dem Schriftzug brennt niemandes Licht)
  p.field(17, 85, 26, 85, 's', 2, T.AC_FAC_DARK);
  p.glazed(12, 85, 17, 85, 5, 'acscheibe2');
  p.glazed(25, 85, 30, 85, 5, 'acscheibe2');
  p.gate(19, 85, 20, 85, 'acglas', 2);
  p.gate(22, 85, 23, 85, 'acglas', 2);
  // zwei schwarze Wagen: vorn und hinten flach, in der Mitte die Kabine
  for (const [x, z] of [[8, 90], [30, 91]]) {
    p.put(x, z, x, z, M.auto);
    p.put(x + 1, z, x + 2, z, M.kabine);
    p.put(x + 3, z, x + 3, z, M.auto);
  }
  p.put(10, 87, 14, 87, M.kuebel);
  p.put(28, 87, 32, 87, M.kuebel);

  // ---- Atrium, links das Café, rechts die Aufzüge
  p.room(11, 62, 31, 84, F.atrium);
  p.room(5, 62, 10, 84, F.lounge);
  p.room(32, 62, 37, 84, F.seite);
  for (const z of rows(63, 83, 5)) {
    p.box(10, z, 10, z, M.saeule);
    p.box(32, z, 32, z, M.saeule);
  }
  // die lebende Wand mit dem Namen, davor der Empfang
  p.box(16, 64, 26, 64, M.moos);
  p.put(17, 67, 25, 67, M.tresen);
  p.put(17, 66, 17, 66, M.tresen);
  p.put(25, 66, 25, 66, M.tresen);
  // der Baum auf seiner Insel
  p.put(18, 72, 24, 78, M.becken);
  p.put(19, 73, 23, 77, M.kuebel);
  // Hecken geben Deckung
  for (const z of [70, 80]) {
    p.put(13, z, 15, z, M.hecke);
    p.put(27, z, 29, z, M.hecke);
  }
  p.put(13, 74, 13, 76, M.hecke);
  p.put(29, 74, 29, 76, M.hecke);
  for (const [x, z] of [[16, 82], [26, 82], [12, 66], [30, 66]]) p.put(x, z, x, z, M.stele);
  for (const x of [18, 21, 24]) p.put(x, 81, x, 82, M.sperre);
  // Lichtfugen im Boden führen vom Eingang um die Insel zum Empfang
  p.pave(16, 69, 16, 80, T.AC_INLAY_Z);
  p.pave(26, 69, 26, 80, T.AC_INLAY_Z);
  p.pave(17, 79, 25, 79, T.AC_INLAY_X);
  p.pave(17, 69, 25, 69, T.AC_INLAY_X);
  // Oberlicht
  p.roof(15, 69, 27, 81, 6.5);
  for (let z = 69; z <= 81; z++) for (let x = 15; x <= 27; x++) p.roof(x, z, x, z, 6.5, h2(x, z) < 0.5 ? T.AC_SKY : T.AC_SKY2);
  // Café
  p.put(5, 65, 5, 67, M.sofa);
  p.put(7, 65, 7, 66, M.holztisch);
  p.put(5, 72, 5, 75, M.sofa);
  p.put(7, 73, 7, 74, M.holztisch);
  p.put(8, 78, 8, 82, M.insel);
  p.put(5, 79, 5, 81, M.kaffee);
  p.put(5, 84, 7, 84, M.kuebel);
  p.put(9, 69, 9, 71, M.kuebel);
  // Aufzüge
  p.put(37, 74, 37, 79, M.kuebel);
  p.put(34, 74, 34, 75, M.sofa);
  p.put(34, 78, 34, 79, M.sofa);
  p.put(34, 62, 35, 63, M.kiste);
  for (const [z, k] of [[70, 0], [81, 1]]) {
    p.room(39, z, 40, z + 2, F.schacht);
    p.gate(38, z, 38, z + 1, 'aclift', 1.5);
    void k;
  }
  p.room(1, 68, 3, 71, F.schacht);
  p.gate(4, 69, 4, 70, 'acstahl');
  p.room(1, 62, 3, 64, F.schacht);
  p.gate(4, 62, 4, 63, 'acstahl');
}

// ---------------------------------------------------------------- 2 Großraum

function grossraum(p: SitePlan): void {
  p.room(44, 62, 76, 90, F.buero);
  p.room(61, 62, 62, 90, F.gang);
  // Glasfront nach Osten und Süden: die Stadt
  for (let k = 0; k < 3; k++) {
    p.field(77, 62, 77, 90, 'w', k, (i) => (i % 5 === 4 ? (k ? T.AC_BETON_UP : T.AC_BETON) : k ? T.AC_CITY_UP : i % 2 ? T.AC_CITY : T.AC_CITY2));
    p.field(44, 91, 76, 91, 'n', k, (i) => (i % 5 === 4 ? (k ? T.AC_BETON_UP : T.AC_BETON) : k ? T.AC_CITY_UP : i % 2 ? T.AC_CITY : T.AC_CITY2));
  }
  // ---- Glaszimmer
  p.box(46, 71, 53, 77, M.wand);
  p.room(47, 72, 52, 76, F.konferenz);
  p.glazed(47, 71, 52, 71, 2);
  p.glazed(47, 77, 52, 77, 2);
  p.glazed(46, 72, 46, 76, 2);
  p.glazed(53, 75, 53, 76, 2);
  p.gate(53, 73, 53, 74, 'acglas');
  p.put(49, 73, 50, 75, M.holztisch);
  // ---- Eckbüro der Leitung
  p.box(44, 81, 52, 81, M.wand);
  p.box(52, 81, 52, 90, M.wand);
  p.room(44, 82, 51, 90, F.chef);
  p.glazed(45, 81, 50, 81, 2);
  p.gate(52, 84, 52, 85, 'acglas');
  p.put(46, 86, 48, 86, M.tisch);
  p.put(44, 82, 44, 83, M.kuebel);
  p.put(44, 90, 45, 90, M.kuebel);
  p.put(50, 88, 51, 88, M.sofa);
  p.put(51, 82, 51, 82, M.spind);
  // ---- Plätze: je acht, dazwischen Filz
  for (const [x, z] of [[56, 71], [56, 76], [56, 81], [56, 86], [65, 71], [65, 76]]) {
    p.put(x, z, x + 3, z, M.tisch);
    p.put(x, z + 1, x + 3, z + 1, M.stellwand);
    p.put(x, z + 2, x + 3, z + 2, M.tisch);
  }
  // ---- Loge an der Fensterfront
  p.put(71, 70, 71, 73, M.hecke);
  p.put(73, 72, 75, 72, M.sofa);
  p.put(73, 74, 74, 74, M.holztisch);
  p.put(76, 76, 76, 78, M.kuebel);
  p.put(71, 77, 73, 77, M.hecke);
  // ---- Teeküche
  p.room(69, 82, 76, 90, F.kueche);
  p.box(68, 85, 68, 90, M.wand);
  p.put(71, 81, 76, 81, M.hecke);
  p.put(71, 85, 74, 85, M.insel);
  p.put(69, 86, 69, 89, M.kaffee);
  p.put(72, 88, 72, 88, M.holztisch);
  p.put(75, 88, 75, 88, M.holztisch);
  // ---- Nordseite: Schränke, Drucker
  p.put(52, 62, 56, 62, M.spind);
  p.put(44, 62, 45, 62, M.kuebel);
  p.put(58, 65, 58, 67, M.hecke);
  p.put(70, 62, 71, 63, M.kiste);
  p.put(47, 79, 50, 79, M.spind);
  // ---- Treppenhäuser
  p.room(47, 58, 50, 60, F.schacht);
  p.gate(48, 61, 49, 61, 'acstahl');
  p.room(73, 58, 75, 60, F.schacht);
  p.gate(73, 61, 74, 61, 'aclift');
  p.room(41, 76, 42, 79, F.schacht);
  p.gate(43, 77, 43, 78, 'acstahl');
}

// ---------------------------------------------------------------- 3 Biolabor

function biolabor(p: SitePlan): void {
  p.room(52, 32, 69, 56, F.labor);
  p.roof(57, 40, 65, 48, 4.5, T.AC_CEIL_LAB_LAMP);
  for (let z = 40; z <= 48; z++) for (let x = 57; x <= 65; x++) p.roof(x, z, x, z, 4.5, (x + z) % 4 === 0 || (x - z + 80) % 4 === 0 ? T.AC_CEIL_LAB_LAMP : T.AC_CEIL_LAB);
  p.room(43, 32, 51, 35, F.labor, 0, 2.75);
  // ---- Hydroponik
  p.room(44, 38, 50, 56, F.hydro);
  p.glazed(51, 42, 51, 50, 2);
  p.room(51, 39, 51, 40, F.hydro, 0, 1.75);
  p.room(51, 53, 51, 54, F.hydro, 0, 1.75);
  p.room(46, 36, 47, 37, F.hydro, 0, 1.75);
  p.put(45, 40, 46, 45, M.beet);
  p.put(48, 41, 49, 46, M.beet);
  p.put(45, 48, 46, 54, M.beet);
  p.put(48, 49, 49, 53, M.beet);
  // ---- Sektion und Kältekammer
  p.room(71, 32, 76, 42, F.sektion);
  p.glazed(70, 33, 70, 38, 2);
  p.room(70, 40, 70, 41, F.sektion, 0, 1.75);
  p.put(73, 34, 73, 35, M.liege);
  p.put(73, 39, 74, 39, M.liege);
  p.put(76, 37, 76, 41, M.werkbank);
  p.pave(74, 36, 74, 36, T.AC_OPF_DRAIN);
  p.pave(72, 38, 72, 38, T.AC_OPF_DRAIN);
  p.room(71, 45, 76, 56, F.kalt);
  p.room(73, 43, 74, 44, F.kalt, 0, 1.75);
  p.glazed(70, 46, 70, 50, 2);
  p.room(70, 53, 70, 54, F.kalt, 0, 1.75);
  p.put(76, 45, 76, 48, M.kuehlschrank);
  p.put(73, 48, 74, 48, M.kuehlschrank);
  p.put(73, 53, 74, 53, M.liege);
  p.put(76, 54, 76, 56, M.kuehlschrank);
  // ---- Labor: vier Tanks um den Scanner, Werkbänke, Kühlschränke als Deckung
  for (const [x, z] of [[57, 40], [65, 40], [57, 48], [65, 48]]) p.put(x, z, x, z, M.sockel);
  p.put(60, 44, 62, 44, M.sockel);
  p.put(54, 36, 56, 36, M.werkbank);
  p.put(65, 36, 67, 36, M.werkbank);
  p.put(54, 52, 56, 52, M.werkbank);
  p.put(65, 52, 67, 52, M.werkbank);
  p.put(60, 36, 62, 36, M.kuehlschrank);
  p.put(60, 52, 62, 52, M.kuehlschrank);
  p.put(54, 43, 54, 45, M.kuehlschrank);
  p.put(68, 43, 68, 45, M.kuehlschrank);
  p.put(52, 48, 52, 50, M.kuebel);
  p.put(68, 55, 69, 56, M.kiste);
  p.pave(56, 39, 66, 39, T.AC_LABF_MARK);
  p.pave(56, 49, 66, 49, T.AC_LABF_MARK);
  // ---- Zugänge
  p.room(53, 58, 55, 60, F.schacht);
  p.gate(53, 57, 54, 57, 'acstahl');
  p.room(58, 28, 61, 30, F.schacht);
  p.gate(59, 31, 60, 31, 'aclift');
  p.room(78, 49, 80, 52, F.schacht);
  p.gate(77, 50, 77, 51, 'acstahl');
  p.room(78, 33, 80, 36, F.schacht);
  p.gate(77, 33, 77, 34, 'aclabor');
}

// ---------------------------------------------------------------- 4 Rechenzentrum

function rechenzentrum(p: SitePlan): void {
  p.room(16, 32, 37, 56, F.server);
  for (const z of [38, 39, 43, 44, 48, 49, 53, 54]) {
    p.put(18, z, 24, z, M.rack);
    p.put(28, z, 34, z, M.rack);
  }
  // hier ist einer durchgebrochen – und dort steht seit Wochen ein Schrank offen
  for (const [x, z] of [[21, 43], [31, 48], [19, 53]]) p.room(x, z, x, z + 1, F.server);
  p.pave(16, 41, 37, 41, T.AC_RAISED_LED);
  p.pave(16, 46, 37, 46, T.AC_RAISED_LED);
  p.pave(16, 51, 37, 51, T.AC_RAISED_LED);
  p.pave(25, 32, 27, 56, (x, z) => (x === 26 ? T.AC_DECK_GLOW : z % 5 === 1 ? undefined : T.AC_RAISED2));
  p.put(30, 34, 33, 34, M.usv);
  p.put(16, 32, 17, 33, M.kiste);
  // ---- Batterieraum
  p.room(4, 32, 14, 42, F.strom);
  p.room(15, 36, 15, 37, F.strom, 0, 1.75);
  p.glazed(15, 39, 15, 41, 2);
  p.put(5, 38, 5, 41, M.usv);
  p.put(8, 38, 8, 41, M.usv);
  p.put(11, 38, 11, 41, M.usv);
  p.put(11, 33, 12, 34, M.rohre);
  p.put(6, 36, 9, 36, M.rohre);
  // ---- Leitwarte, zwei Stufen höher
  p.room(4, 45, 14, 56, F.warte, 2);
  p.room(15, 49, 15, 52, F.warte, 1, 2.5);
  p.glazed(15, 45, 15, 47, 2.5);
  p.glazed(15, 54, 15, 56, 2.5);
  p.room(8, 43, 9, 43, F.strom, 0, 1.75);
  p.room(8, 44, 9, 44, F.strom, 1, 1.75);
  for (let k = 0; k < 4; k++) p.field(3, 45, 3, 56, 'e', k, (i) => (k > 1 ? T.AC_DARKW_UP : k ? T.AC_VIDEO_UP : i % 2 ? T.AC_VIDEO : T.AC_VIDEO2));
  for (const x of [6, 10]) {
    p.put(x, 46, x, 48, M.pult);
    p.put(x, 53, x, 55, M.pult);
  }
  // ---- Zugänge
  p.room(1, 33, 2, 36, F.schacht);
  p.gate(3, 34, 3, 35, 'acstahl');
  p.room(8, 28, 10, 30, F.schacht);
  p.gate(8, 31, 9, 31, 'acstahl');
  p.room(16, 58, 18, 60, F.schacht);
  p.gate(16, 57, 17, 57, 'acstahl');
  p.room(34, 58, 36, 60, F.schacht);
  p.gate(35, 57, 36, 57, 'acstahl');
}

// ---------------------------------------------------------------- 5 Reaktor

function reaktor(p: SitePlan): void {
  p.room(20, 5, 61, 26, F.kern);
  // ---- der Kern, rundum Kühlwasser, darüber vier Stege
  for (let z = 5; z <= 26; z++) {
    for (let x = 20; x <= 61; x++) {
      const dx = x + 0.5 - CORE.x,
        dz = z + 0.5 - CORE.z;
      const r = Math.hypot(dx, dz);
      if (r < 2.7) p.box(x, z, x, z, M.mantel);
      else if (Math.min(Math.abs(dx), Math.abs(dz)) < 1 && r < 7.6) p.room(x, z, x, z, F.steg);
      else if (r > 3.8 && r < 6.6) p.room(x, z, x, z, F.kuehl);
      else if (r < 7.6) p.pave(x, z, x, z, r < 3.8 ? T.AC_DECK_GLOW : T.AC_HAZARD);
    }
  }
  for (const s of [-1, 1]) {
    for (const [dx, dz] of [[9.5, 7.5], [14.5, 3.5], [14.5, -4.5], [9.5, -6.5]]) {
      const x = Math.floor(CORE.x + s * dx),
        z = Math.floor(CORE.z + dz);
      p.box(x, z, x, z, M.stahlsaeule);
    }
  }
  // ---- Nischen voller Kapseln
  for (const [x0, z0, x1, z1] of [[23, 3, 30, 4], [51, 3, 58, 4], [17, 6, 19, 11], [17, 16, 19, 22], [62, 6, 64, 11], [62, 16, 64, 22]]) p.room(x0, z0, x1, z1, F.nische);
  // ---- Leitstand: zwei Stufen über dem Boden
  p.raise(33, 7, 48, 7, 1);
  p.raise(33, 5, 48, 6, 2);
  p.put(35, 5, 38, 5, M.pult);
  p.put(43, 5, 46, 5, M.pult);
  // ---- Deckung
  p.put(27, 13, 27, 14, M.usv);
  p.put(27, 19, 27, 20, M.usv);
  p.put(54, 13, 54, 14, M.usv);
  p.put(54, 19, 54, 20, M.usv);
  p.put(33, 24, 35, 24, M.usv);
  p.put(46, 24, 48, 24, M.usv);
  p.put(22, 13, 23, 14, M.rohre);
  p.put(58, 13, 59, 14, M.rohre);
  p.put(30, 26, 32, 26, M.rohre);
  p.put(50, 26, 53, 26, M.rohre);
  p.put(59, 25, 60, 26, M.kiste);
  for (const [x, z] of [[24, 9], [57, 9], [57, 23]]) p.put(x, z, x, z, M.sockel);
  // ---- Zugänge
  p.room(13, 7, 15, 10, F.schacht);
  p.gate(16, 8, 16, 9, 'acstahl');
  p.room(66, 18, 68, 21, F.schacht);
  p.gate(65, 19, 65, 20, 'acstahl');
  p.room(66, 7, 68, 10, F.schacht);
  p.gate(65, 8, 65, 9, 'acstahl');
  p.room(39, 1, 42, 3, F.schacht, 2, 3);
  p.gate(40, 4, 41, 4, 'aclift', 2);
  p.raise(40, 4, 41, 4, 2);
  p.room(45, 28, 47, 30, F.schacht);
  p.gate(45, 27, 46, 27, 'acstahl');
}

/** Schleusen: an jedem Ende ein Schott */
export const LOCKS = [
  { from: { x: 38.5, z: 67 }, to: { x: 43.5, z: 67 } },
  { from: { x: 66, z: 61.5 }, to: { x: 66, z: 57.5 } },
  { from: { x: 42.5, z: 34 }, to: { x: 38.5, z: 34 } },
  { from: { x: 24, z: 31.5 }, to: { x: 24, z: 27.5 } },
];
function schleusen(p: SitePlan): void {
  for (const { from: a, to: b } of LOCKS) {
    const across = a.x === b.x;
    const x0 = Math.floor(Math.min(a.x, b.x)) - (across ? 2 : 0),
      x1 = Math.floor(Math.max(a.x, b.x)) + (across ? 1 : 0),
      z0 = Math.floor(Math.min(a.z, b.z)) - (across ? 0 : 2),
      z1 = Math.floor(Math.max(a.z, b.z)) + (across ? 0 : 1);
    p.room(x0, z0, x1, z1, F.schleuse);
    if (across) {
      p.gate(x0, z0, x1, z0, 'acschott', 2.5);
      p.gate(x0, z1, x1, z1, 'acschott', 2.5);
    } else {
      p.gate(x0, z0, x0, z1, 'acschott', 2.5);
      p.gate(x1, z0, x1, z1, 'acschott', 2.5);
    }
  }
}

// ---------------------------------------------------------------- Licht, das immer gleich brennt

function licht(p: SitePlan): void {
  const G = (x: number, y: number, z: number, r: number, c: RGB, k = 1, dir?: [number, number, number], cone = 0.6): void => p.glow(x, y, z, r, c, k, dir, cone);
  const UP: [number, number, number] = [0, 1, 0],
    DOWN: [number, number, number] = [0, -1, 0];

  // ================ Vorplatz: Mond, Pollerlicht, der Schein aus der Halle
  for (const x of [8, 16, 26, 35]) G(x, 1, 88.2, 4.2, TAG, 0.55);
  for (const x of [15, 21, 27]) G(x, 3, 86.6, 6, TAG, 0.6);
  G(21.5, 6.4, 86.4, 7, GIFT, 0.7);
  for (const x of [6, 21, 38]) G(x, 9, 90, 11, MOND, 0.5);
  G(11.9, 0.7, 90.5, 3.4, BERN, 0.5);

  // ================ Atrium: hell, von oben und aus den Ringen
  for (const x of [13.5, 21.5, 29.5]) for (const z of [65.5, 74, 82.5]) G(x, x === 21.5 && z === 74 ? 6.2 : 4.6, z, 9, TAG, x === 21.5 && z === 74 ? 0.7 : 0.78);
  p.downs(12, 63, 30, 63, 3, 1, TAG, 5, 0.35);
  // die Moosfelder und der Schriftzug darüber
  for (const x of [17.5, 21.5, 25.5]) G(x, 4.6, 66, 5, [0.9, 1, 0.8], 0.7, [0, -0.5, -0.87], 0.8);
  G(21.5, 1, 66.3, 4.4, GIFT, 0.65);
  // unter Wasser und in den Blättern
  for (const [x, z] of [[18.5, 72.5], [24.5, 72.5], [18.5, 78.5], [24.5, 78.5]]) G(x, 0.9, z, 3.6, EIS, 0.7);
  G(21.5, 0.9, 75.5, 6, [0.8, 1, 0.7], 0.6, UP, 0.9);
  // ---- Café: dämmrig und warm
  for (const [x, z] of [[7, 66], [7, 74], [8, 80], [8, 83], [7, 71]]) p.down(x, z, WARM, 4.6, x === 8 ? 0.45 : 0.75);
  G(6, 1, 62.6, 3.4, BERN, 0.5);
  // ---- Aufzüge: eine Linie, zwei Röhren sind aus
  for (const z of [63, 67, 71, 79, 83]) p.down(35, z, TAG, 4.4, 0.62);
  for (const z of [71, 82]) G(37.6, 1.8, z, 2.6, FLUCHT, 0.5);

  // ================ Großraum: das Deckenlicht ist aus. Was brennt: Bildschirme, Stehlampen, die Stadt
  for (const z of [64, 70, 76, 82, 88]) G(75.6, 1.6, z, 8, MOND, 0.85);
  for (const x of [47, 54, 60, 66]) G(x, 1.6, 89.6, 7, MOND, 0.8);
  // (ein Rest, damit man sieht, wer da kommt)
  for (const x of [48, 56, 64, 72]) for (const z of [66, 74, 82]) G(x, 2, z, 8, [0.42, 0.6, 0.9], 0.55);
  // (über dem Gang tut es noch jede zweite)
  for (const [x, z] of [[46, 66], [52, 66], [66, 66], [74, 66], [61, 70], [61, 84]]) p.down(x, z, TAG, 6, 0.8);
  for (const [x, z] of [[56, 71], [56, 76], [56, 81], [56, 86], [65, 71], [65, 76]]) {
    G(x + 1, 1, z - 0.4, 2.8, EIS, 0.75);
    G(x + 3, 1, z + 3.4, 2.8, EIS, 0.75);
  }
  G(49.9, 1.6, 74, 4.6, TAG, 0.85);
  G(48, 1.4, 85, 4, WARM, 0.8);
  G(45, 1.2, 89, 3.6, BERN, 0.6);
  for (const x of [71.5, 73, 74.5]) G(x, 1.5, 85.2, 3.4, WARM, 0.75);
  G(72.6, 1.6, 89.9, 4.4, LILA, 0.85);
  G(73, 1.4, 73, 4, WARM, 0.62);
  G(58.4, 1.7, 63, 4.4, LILA, 0.6);
  G(70.8, 1.7, 62.8, 3, GIFT, 0.5);

  // ================ Labor: gleißend
  p.downs(54, 34, 68, 34, 7, 1, TAG, 7.5, 0.78);
  p.downs(54, 38, 68, 38, 14, 1, TAG, 7, 0.75);
  p.downs(54, 46, 68, 46, 14, 1, TAG, 7, 0.75);
  p.downs(54, 54, 68, 54, 7, 1, TAG, 7.5, 0.78);
  // (die Decke bekommt ihr Licht von unten zurück)
  for (const x of [55, 61.5, 68]) for (const z of [34.5, 39, 50, 54]) G(x, 0.6, z, 5, TAG, 0.4, UP, 1.2);
  for (const [x, z] of [[59, 42], [63.9, 42], [59, 47], [63.9, 47]]) G(x, 4.1, z, 7, TAG, 0.8);
  G(61.5, 1.6, 45.4, 4.6, EIS, 0.7);
  p.downs(45, 33, 49, 33, 4, 1, TAG, 6, 0.5);
  // ---- Hydroponik: nur Pflanzenlicht
  for (const z of [40, 44, 48, 52, 55]) for (const x of [45, 49]) p.down(x, z, LILA, 4.2, 0.72);
  // ---- Sektion: zwei grelle Kegel, dazwischen Schatten
  G(73.5, 1.9, 35, 4.4, TAG, 1, DOWN, 0.95);
  G(74, 1.9, 39.5, 4.4, TAG, 1, DOWN, 0.95);
  G(73.6, 1.8, 33.4, 3.6, [0.6, 1, 0.86], 0.45);
  G(75.4, 1.2, 39, 3.4, EIS, 0.5);
  // ---- Kältekammer: blau
  for (const [x, z] of [[72, 47], [75, 50], [72, 55]]) p.down(x, z, EIS, 4.6, 0.72);

  // ================ Rechenzentrum: dunkel. Streifen im Boden, Dioden, die Leitwarte
  for (const z of [41.5, 46.5, 51.5]) for (const x of [18.5, 22.5, 30.5, 34.5]) G(x, 0.35, z, 3.2, BLAU, 0.95);
  for (const z of [35, 41, 46, 51, 55]) G(26.5, 0.4, z, 3, GIFT, 0.5);
  p.downs(20, 34, 36, 34, 8, 1, BLAU, 6, 1);
  for (const x of [18, 26.5, 35]) for (const z of [35, 41.5, 46.5, 51.5, 55.5]) G(x, 2, z, 6, [0.24, 0.5, 1], 0.42);
  for (const z of [38, 47, 55]) G(36.6, 1.8, z, 3.6, z === 47 ? BERN : EIS, 0.55);
  G(16.6, 1.8, 44, 3.4, EIS, 0.5);
  for (const z of [46.5, 50.5, 54.5]) G(4.8, 1.9, z, 7, EIS, 1.05);
  G(10, 3, 50.5, 7, EIS, 0.55);
  for (const x of [7.2, 11.2]) for (const z of [47.5, 54.5]) G(x, 1.5, z, 2.6, EIS, 0.55);
  for (const [x, z] of [[6, 34], [10, 39], [13, 41]]) p.down(x, z, BERN, 6, 0.95);

  // ================ Reaktor: das Licht kommt aus der Mitte
  for (const y of [1, 3.2, 5.6]) {
    for (const [dx, dz] of [[3.4, 0], [-3.4, 0], [0, 3.4], [0, -3.4]]) G(CORE.x + dx, y, CORE.z + dz, y < 2 ? 8 : 10, GIFT, y < 2 ? 0.75 : 0.55);
  }
  for (const [x, z] of [[26.5, 4], [54.5, 4]]) G(x, 1.6, z, 4.2, GIFT, 0.8);
  for (const [x, z] of [[18.4, 8.5], [18.4, 19], [63.4, 8.5], [63.4, 19]]) G(x, 1.6, z, 4.2, GIFT, 0.8);
  for (const x of [36, 41, 46]) G(x, 2.6, 5.5, 4.6, EIS, 0.85);
  for (const [x, z, c] of [[23, 24, BERN], [58.6, 24.4, BERN], [23, 13, LILA], [58.6, 13, LILA], [34.6, 25.6, EIS], [47.4, 25.6, EIS]] as [number, number, RGB][]) G(x, 1.6, z, 5, c, 0.75);
  for (const [dx, dz] of [[4.4, 4.4], [-4.4, 4.4], [4.4, -4.4], [-4.4, -4.4]]) G(CORE.x + dx, 3, CORE.z + dz, 17, GIFT, 0.42);
  for (const x of [24, 32, 50, 58]) for (const z of [9, 16, 23]) G(x, 6.4, z, 10, MOND, 0.75);

  // ================ Schleusen und Schächte
  for (const [x, z] of [[41, 67], [66, 59.5], [40.5, 34], [24, 29.5]]) G(x, 2.2, z, 4.4, EIS, 0.8);
  for (const [x, z] of [[39.9, 71.5], [39.9, 82.5], [2.4, 69.9], [2.4, 63.4], [48.5, 59.5], [74.5, 59.5], [41.9, 78], [54.5, 59.5], [59.9, 29.5], [79.5, 51], [79.5, 34.9], [1.9, 35], [9.5, 29.5], [17.5, 59.5], [35.5, 59.5], [14.5, 8.9], [67.4, 20], [67.4, 9], [41, 2.4], [46.4, 29.4]]) G(x, 1.9, z, 3.4, [0.8, 0.88, 0.8], 0.75);
}

export function bauplan(): SitePlan {
  const p = new SitePlan(W, D);
  empfang(p);
  grossraum(p);
  biolabor(p);
  rechenzentrum(p);
  reaktor(p);
  schleusen(p);
  licht(p);
  return p;
}
