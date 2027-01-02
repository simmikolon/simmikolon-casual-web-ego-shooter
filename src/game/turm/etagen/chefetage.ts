// FLOOR 30: die Chefetage. Holz, schwarzer Marmor, goldenes und rosa Licht, die Stadt hinter Glas – und am Ende der Saal, in dem der
// Vorstand tagt. Er ist beschlussfähig.
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau } from '../bau';
import { AQUARIUM, ATRIUM, BAR, CHEF, CHEF_FLUR, GOLDLICHT, HOLZSAEULE, innen, KABINE, KONFERENZ, KUEBEL, LAGERRAUM, PINK, SAAL, SAEULE, SOFA, SPOT, TISCH, TRESEN } from '../stile';
import { arbeitsplatz, koffer, lauert, lehnt, liegt, mitte, monitor, toter, wachraum } from '../zimmer';

export function chefetage(): ArenaDef {
  const b = new Bau(54, 60);
  const unten = b.aufzug(KABINE, 26, 55, 'N');
  // ---- Die Vorzimmer: 6 × 2
  const z = b.flure({ x: 4, z: 45, cols: 6, rows: 2, rw: 6, rd: 4, seed: 30, mehr: 0.5, auf: 0.15, tueren: 0.45, glas: 0.5, stil: (i) => (i % 3 === 1 ? CHEF : CHEF_FLUR) });
  const auf1 = b.tor(13, 44, 14, 44);
  z.forEach((r, i) => {
    const { x0, z0, x1, z1 } = r;
    if (i === 10) {
      wachraum(b, r);
      b.leuchte(SPOT, x0 + 2, z0 + 1);
      return;
    }
    if (i % 3 === 1) {
      arbeitsplatz(b, x0 + 2, z0 + 1);
      b.leuchte(GOLDLICHT, x0 + 3, z0 + 2, i === 7 ? 'defekt' : undefined);
    } else b.leuchte(SPOT, x0 + 2, z0 + 1, i === 5 ? 'zuckt' : undefined);
    if (!b.frei(x0 + 2, z0 - 1) && !b.frei(x0 + 3, z0 - 1)) {
      b.bild('tu_gemaelde', 'N', x0 + 3, z0, 1, 1.15);
      b.schein(x0 + 3, 1.9, z0 + 0.7, 3, [0.85, 0.55, 0.24]);
    }
    if (i % 2 && b.stell(KUEBEL, x1, z1)) b.deko('tu_ficus', x1 + 0.5, z1 + 0.5, 1.15, { y: 0.45 });
    if (i % 4 === 2) b.stell(SOFA, x0, z1, x0 + 1, z1);
    toter(b, r, 0.4);
  });
  b.bild('tu_etage_30', 'N', 29.8, 50, 1.3, 0.95);
  lauert(b, z, [8, 'marauder', 2], [11, 'duelist', 1], [7, 'brute', 2], [5, 'flayer', 1], [3, 'pyro', 2], [6, 'leaper', 5], [1, 'banshee', 1]);
  liegt(b, z, [11, { kind: 'waffe', waffe: 'chaingun' }], [6, { kind: 'heart' }], [5, { kind: 'mun', cal: 'super', zahl: 12 }], [0, { kind: 'mun', cal: 'zelle', zahl: 30 }], [3, { kind: 'mun', cal: 'gurt', zahl: 100 }]);

  // ---- Das Atrium: Säulen, Marmor, in der Mitte die Skulptur
  b.raum(ATRIUM, 4, 25, 30, 43);
  for (const x of [9, 24]) for (const n of [28, 34, 40]) b.block(SAEULE, x, n, x + 1, n);
  const altar1 = koffer(b, 17, 34);
  for (const [x, n] of [[13, 29], [20, 29], [20, 39]]) if (b.stell(KUEBEL, x, n)) b.deko('tu_palme', x + 0.5, n + 0.5, 1.7, { y: 0.45 });
  b.fenster(3, 26, 3, 42);
  for (const n of [28, 34, 40]) b.schein(4.8, 1.9, n, 5.4, [0.24, 0.26, 0.72]);
  b.haengt('tu_leuchter', 17, 34, 4);
  b.schein(17, 4.2, 34, 12, [0.7, 0.48, 0.24]);
  for (const n of [28, 40]) for (const x of [12, 22]) b.haengt('tu_leuchter', x, n, 1.9), b.schein(x, 4.4, n, 7, [0.5, 0.31, 0.15]);
  b.raster(SPOT, 5, 26, 30, 43, { dx: 6, dz: 6, seed: 1, k: 0.7 });
  for (const x of [5, 29]) b.leuchte(PINK, x, 31, undefined, 1.2), b.leuchte(PINK, x, 37, undefined, 1.2);
  b.stell(SOFA, 27, 35, 27, 38);
  b.stell(SOFA, 6, 30, 6, 32);
  for (const [x, n] of [[12.5, 32], [21.6, 36.5], [20, 27]]) b.haengt('tu_erhaengt', x, n, 0.85);
  b.deko('tu_toter_liegt', 21, 32, 1.7);
  b.flach('tu_spur', 20, 33, 2.6, 0.9);
  b.flach('tu_scherben', 6, 36, 1.8);
  lehnt(b, 'N', 12, 25, 'tu_toter_wache');
  b.bild('tu_firma', 'N', 17, 25, 2.9, 4.4);
  b.schein(17, 2, 27.4, 5, [0.5, 0.34, 0.15]);

  // ---- Die Bar: rosa Licht über dem Tresen, dahinter das Aquarium
  const auf2 = b.tor(31, 34, 31, 35);
  b.raum(BAR, 32, 27, 48, 43);
  b.panzerglas(31, 28, 31, 31);
  b.panzerglas(31, 38, 31, 41);
  b.block(TRESEN, 44, 30, 44, 39);
  b.block(AQUARIUM, 48, 30, 48, 39);
  for (const n of [32, 37]) b.schein(47.2, 1, n, 5, [0.1, 0.62, 0.9]);
  b.bild('tu_bar', 'O', 48, 35, 2.1, 2);
  for (const n of [31, 35, 39]) b.haengt('tu_haengelampe', 44.5, n, 0.8), b.schein(44, 2.1, n, 4, [1, 0.3, 0.8]);
  const altar2 = koffer(b, 39, 35);
  for (const [x, n] of [[34, 29], [34, 40], [40, 29], [40, 40]]) {
    b.stell(TISCH, x, n, x + 1, n);
    b.stell(SOFA, x, n + (n < 35 ? -1 : 1), x + 1, n + (n < 35 ? -1 : 1));
  }
  b.raster(PINK, 33, 28, 43, 43, { dx: 4, dz: 4, seed: 7, defekt: 0.15, k: 1.25 });
  b.leuchte(GOLDLICHT, 36, 34);
  b.leuchte(GOLDLICHT, 41, 34);
  lehnt(b, 'S', 37, 43, 'tu_toter_hut');
  b.deko('tu_toter_liegt', 42, 32.2, 1.7);
  b.flach('tu_scherben', 42.6, 37.4, 1.8, 1);

  // ---- Die Sammlung: Bilder, Vitrinen, Säulen aus Nussbaum
  const auf3 = b.tor(39, 26, 40, 26);
  b.raum({ ...CHEF, h: 4 }, 32, 8, 48, 25);
  b.fenster(49, 9, 49, 24);
  for (const n of [11, 16, 21]) b.schein(47.2, 1.9, n, 5, [0.24, 0.26, 0.72]);
  for (const x of [35, 44]) for (const n of [11, 21]) b.block(HOLZSAEULE, x, n);
  const altar3 = koffer(b, 40, 16);
  for (const x of [34.5, 38, 41.5, 45]) b.bild('tu_gemaelde', 'N', x, 8, 1, 1.3), b.schein(x, 2.2, 9, 3.4, [0.9, 0.58, 0.26]);
  b.raster(SPOT, 32, 8, 48, 25, { dx: 4, dz: 4, seed: 9, k: 1.3 });
  b.leuchte(GOLDLICHT, 37, 15);
  b.leuchte(GOLDLICHT, 42, 15);
  for (const [x, n] of [[33, 13], [46, 13], [33, 20], [46, 20]]) if (b.stell(KUEBEL, x, n)) b.deko('tu_ficus', x + 0.5, n + 0.5, 1.2, { y: 0.45 });
  b.haengt('tu_erhaengt', 42.6, 20, 0.85);
  lehnt(b, 'S', 35, 25);
  b.funde.push({ x: 47, z: 23.6, kind: 'waffe', waffe: 'raketenwerfer' }, { x: 33.5, z: 9.5, kind: 'mun', cal: 'rakete', zahl: 5 });

  // ---- Der Sitzungssaal
  const auf4 = b.tor(31, 15, 31, 16);
  b.raum({ ...SAAL, h: 5 }, 5, 5, 30, 23);
  b.fenster(4, 6, 4, 22);
  for (const n of [9, 14, 19]) b.schein(6, 1.9, n, 5.4, [0.24, 0.26, 0.72]);
  b.panzerglas(31, 11, 31, 13);
  for (const n of [9, 18]) {
    b.block(KONFERENZ, 11, n, 22, n + 1);
    for (let x = 11.6; x < 23; x += 2.2) {
      b.deko(x > 15 && x < 17 ? 'tu_stuhl_um' : 'tu_stuhl', x, n === 9 ? 8.4 : 20.6, x > 15 && x < 17 ? 1.05 : 0.66);
      if (Math.floor(x) % 3 === 0) b.deko('tu_toter', x + 0.6, n === 9 ? 11.5 : 17.5, 0.95);
    }
  }
  const altar4 = koffer(b, 17, 14);
  for (const [x, n] of [[8, 9], [8, 19], [26, 9], [26, 19]]) b.block(HOLZSAEULE, x, n);
  b.haengt('tu_leuchter', 17, 14, 3.4);
  b.schein(17, 3.8, 14, 14, [1.2, 0.78, 0.38]);
  for (const x of [11, 22]) for (const n of [7, 21]) b.leuchte(PINK, x, n, undefined, 1.1);
  b.raster(SPOT, 6, 6, 30, 23, { dx: 5, dz: 4, seed: 3, k: 1.1 });
  b.bild('tu_gemaelde', 'O', 30, 10, 1.2, 1.5);
  b.bild('tu_raus', 'O', 30, 20, 1.1, 2.2);
  monitor(b, 14, 10, 'c', false);
  b.haengt('tu_erhaengt', 24, 14.6, 0.85);
  b.haengt('tu_erhaengt', 10.4, 14, 0.85);

  const oben = b.aufzug(KABINE, 15, 1, 'S');
  b.boden(T.BU_LAEUFER2, 16, 5, 17, 7);
  b.spiegel(4, 25, 30, 43, 0.9);
  b.spiegel(32, 27, 48, 43, 0.75);
  b.spiegel(32, 8, 48, 25, 0.5);
  b.spiegel(5, 5, 30, 23, 0.85);
  // ---- Aufgaben und Abzweige
  b.lagerraum(3, LAGERRAUM, [34, 4, 38, 6], [34, 7, 35, 7], { kern: true }, 4);
  b.auftrag(3, 'kurier');
  for (const i of [8, 3]) b.kamera(z[i].x0 + 3, z[i].z0 + 0.3, Math.PI / 2, 2.4);
  b.kamera(17.5, 25.4, Math.PI / 2, 6), b.kamera(40.5, 8.5, Math.PI / 2, 5.5);
  for (const i of [4, 6]) b.alarm.push(mitte(b, z[i]));
  for (const [x, n] of [[5, 26.5], [29.5, 42], [33, 9.5], [48, 24]]) b.alarm.push({ x, z: n });
  // ---- Hinterhalte
  b.hinterhalt('glas', 31, 47, [['marauder', 2]]);
  return b.def({
    id: 'turm-chefetage',
    name: 'EXECUTIVE FLOOR',
    where: 'ON FLOOR 30',
    theme: innen([0.05, 0.026, 0.045], [0.17, 0.135, 0.145], 0.014),
    himmel: 'stadt_30',
    musicKey: 3,
    boss: 'THE CHAIRMAN',
    bossKind: 'ash',
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor, himmel: null },
      { name: 'THE ANTECHAMBERS', waves: 0, start: { x: 28, z: 52.5, yaw: -Math.PI / 2 }, altar: unten.altar, back: unten.tor, forth: auf1, himmel: null, tip: 'DO YOU HAVE AN APPOINTMENT?' },
      { name: 'THE ATRIUM', waves: 2, start: { x: 14, z: 42.5, yaw: -Math.PI / 2 }, altar: altar1, back: auf1, forth: auf2, himmel: null },
      { name: 'THE BAR', waves: 1, start: { x: 33.4, z: 35, yaw: 0 }, altar: altar2, back: auf2, forth: auf3, himmel: null, tip: 'HAPPY HOUR', theme: innen([0.06, 0.016, 0.06], [0.15, 0.115, 0.16], 0.02) },
      { name: 'THE COLLECTION', waves: 1, start: { x: 40, z: 24.5, yaw: -Math.PI / 2 }, altar: altar3, back: auf3, forth: auf4, himmel: null },
      { name: 'THE BOARDROOM', waves: 1, start: { x: 29.4, z: 16, yaw: Math.PI }, altar: altar4, back: auf4, forth: oben.tor, himmel: null, tip: 'THE CHAIRMAN WILL SEE YOU NOW', boss: 'THE CHAIRMAN', bossKind: 'ash' },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor, himmel: null },
    ],
    turm: {
      label: 'FLOOR 30',
      raum: 'chef',
      gas: 5,
      vor: 12,
      wachdienst: [[['leaper', 3], ['ringer', 1]], [['marauder', 2], ['imp', 6]]],
      plaene: [
        { cost: 84, rate: 1.15, room: 0.8, shape: 'steady' },
        { cost: 94, rate: 1.25, room: 0.85, shape: 'surges' },
        { cost: 100, rate: 1.3, room: 0.85, shape: 'rush' },
        { cost: 108, rate: 1.35, room: 0.9, shape: 'swell' },
        { cost: 90, rate: 1.1, room: 0.75, shape: 'steady' },
      ],
      fuersten: [4],
      gepaeck: ['flinte', 'uzi', 'uzi', 'doppelflinte', 'dumdum', 'granatwerfer', 'spreng', 'laser', 'superschrot', 'plasmagewehr'],
    },
  });
}
