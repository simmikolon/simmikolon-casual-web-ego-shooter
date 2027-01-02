// FLOOR 04: Großraumbüro. Weißes Neon, das nicht mehr überall brennt, ein Irrgarten aus kleinen Büros, dann die Kojen und die Kantine.
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau } from '../bau';
import { am, BUERO, BUERO_DUNKEL, BUERO_GLAS, BUERO_TEAL, GOLDLICHT, GROSSRAUM, innen, KABINE, KALT, KARTON, KARTON2, KONFERENZ, KUEBEL, KUECHE, SOFA, TISCH, TRESEN, WEISS } from '../stile';
import { arbeitsplatz, buero as einrichten, geisel, koffer, kojen, kopierraum, lager, lauert, lehnt, licht, liegt, monitor, pause, schaltkasten } from '../zimmer';

export function buero(): ArenaDef {
  const b = new Bau(44, 49);
  // ---- Flure: 6 × 3 Büros
  const unten = b.aufzug(KABINE, 22, 44, 'N');
  const z = b.flure({ x: 4, z: 32, cols: 6, rows: 3, rw: 5, rd: 3, seed: 41, mehr: 0.35, auf: 0.18, tueren: 0.5, glas: 0.45, stil: (i) => (i === 7 || i === 8 ? BUERO_DUNKEL : [BUERO, BUERO_TEAL, BUERO_GLAS][Math.floor(am(i, 4) * 3)]) });
  const auf1 = b.tor(11, 31, 12, 31);
  const was = [pause, einrichten, kopierraum, einrichten, lager, einrichten, einrichten, lager, einrichten, kopierraum, einrichten, pause, einrichten, einrichten, pause, einrichten, einrichten, lager];
  z.forEach((r, i) => {
    was[i](b, r);
    if (i !== 7 && i !== 8) licht(b, r, i % 5 === 2 ? KALT : WEISS, 0.25, 0.06);
  });
  b.leuchte(WEISS, 13, 37, 'zuckt');
  b.leuchte(KALT, 18, 37, 'zuckt');
  b.bild('tu_etage_4', 'N', 26.3, 40, 1.3, 0.95);
  lauert(b, z, [14, 'grunt', 2], [12, 'grunt', 2], [7, 'leaper', 2], [5, 'skull', 2], [10, 'grunt', 3], [1, 'spitter', 1], [3, 'grunt', 2]);
  liegt(b, z, [17, { kind: 'waffe', waffe: 'uzi' }], [8, { kind: 'heart' }], [5, { kind: 'mun', cal: 'schrot', zahl: 10 }], [0, { kind: 'mun', cal: 'neun', zahl: 60 }]);

  // ---- Großraum: Kojen um eine freie Mitte
  b.raum(GROSSRAUM, 4, 17, 27, 30);
  b.fenster(3, 18, 3, 29);
  for (const x of [5, 12, 19]) kojen(b, x, 19);
  kojen(b, 5, 27);
  kojen(b, 20, 27);
  const altar1 = koffer(b, 16, 24);
  b.raster(WEISS, 5, 18, 27, 30, { dx: 4, dz: 4, defekt: 0.16, aus: 0.1, seed: 3 });
  for (const n of [20, 24, 28]) b.schein(4.5, 1.8, n, 4, [0.16, 0.2, 0.6]);
  for (const [x, n] of [[4, 24], [27, 23]]) if (b.stell(KUEBEL, x, n)) b.deko('tu_palme', x + 0.5, n + 0.5, 1.4, { y: 0.45 });
  b.flach('tu_papier', 13, 22.6, 1.8, 0.7);
  b.flach('tu_papier', 20, 24.5, 1.8, 2.7);
  b.flach('tu_spur', 9, 23.6, 2.6, 0.2);
  b.deko('tu_toter_liegt', 7.6, 23.4, 1.7);
  lehnt(b, 'O', 27, 25.5, 'tu_toter_hut');
  b.haengt('tu_erhaengt', 22.5, 23, 0.85);
  b.bild('tu_hoeher', 'N', 16, 17, 1, 2.2);
  // ... mit zwei Eckbüros nebenan
  b.raum(BUERO_GLAS, 30, 17, 38, 22);
  b.raum(BUERO_TEAL, 30, 24, 38, 29);
  b.raum(GROSSRAUM, 28, 17, 28, 29);
  b.glaswand(BUERO_GLAS, 29, 17, 29, 22);
  b.glaswand(BUERO_TEAL, 29, 24, 29, 29);
  b.glaswand(BUERO_TEAL, 30, 23, 38, 23);
  b.tuer(29, 19, 29, 20);
  b.tuer(29, 26, 29, 27);
  b.panzerglas(6, 16, 11, 16);
  b.panzerglas(14, 16, 19, 16);
  b.fenster(39, 17, 39, 29);
  b.stell(KONFERENZ, 33, 19, 36, 20);
  for (const x of [33.4, 35, 36.6]) b.deko('tu_stuhl', x, 21.5, 0.66), b.deko('tu_stuhl', x, 18.5, 0.66);
  b.leuchte(GOLDLICHT, 34, 19, undefined, 0.8);
  arbeitsplatz(b, 35, 25);
  arbeitsplatz(b, 31, 28);
  b.stell(SOFA, 37, 28, 38, 28);
  b.leuchte(WEISS, 34, 26, 'defekt');
  lehnt(b, 'S', 34, 29);
  b.funde.push({ x: 37.5, z: 18.6, kind: 'mun', cal: 'neun', zahl: 60 }, { x: 32, z: 26.5, kind: 'heart' });

  // ---- Kantine und Besprechung
  const auf2 = b.tor(23, 16, 24, 16);
  b.raum(KUECHE, 4, 4, 37, 15);
  b.raum({ ...KUECHE, h: 3.5 }, 12, 4, 37, 15);
  b.fenster(12, 3, 36, 3);
  for (const x of [14, 20, 26, 32]) b.schein(x, 1.8, 4.6, 4.4, [0.18, 0.22, 0.62]);
  b.block(TRESEN, 11, 4, 11, 7);
  b.block(TRESEN, 11, 12, 11, 15);
  for (const n of [5.5, 7.5]) b.bild('tu_automat', 'W', 4, n, 0, 1.06, { frames: 2, rate: 1.1, x: 4.15 });
  b.schein(5, 1.1, 6.5, 5, [0.14, 0.5, 1]);
  b.deko('tu_spender', 4.5, 9.5, 0.52);
  b.stell(KARTON2, 4, 14, 5, 14);
  b.stell(KARTON, 6, 15);
  b.leuchte(KALT, 7, 10, 'defekt');
  const altar2 = koffer(b, 23, 10);
  for (const [x, n] of [[15, 6], [15, 12], [30, 6], [30, 12]]) {
    b.stell(TISCH, x, n, x + 1, n + 1);
    b.haengt('tu_haengelampe', x + 1, n + 1, 0.8);
    b.schein(x + 1, 2, n + 1, 4.4, [0.95, 0.6, 0.26]);
    b.deko('tu_stuhl', x - 0.6, n + 0.6, 0.66);
    b.deko(n === 6 ? 'tu_stuhl_um' : 'tu_stuhl', x + 2.6, n + 1.2, n === 6 ? 1.05 : 0.66);
  }
  b.raster(KALT, 19, 5, 36, 15, { dx: 7, dz: 8, defekt: 0.3, seed: 8, k: 0.8 });
  b.boden(T.BU_FLIESE2, 20, 7, 22, 8);
  b.deko('tu_warnschild', 20.4, 8.2, 0.5);
  b.deko('tu_toter_liegt', 27, 13.4, 1.7);
  b.flach('tu_spur', 25.6, 12.6, 2.4, 2.4);
  lehnt(b, 'S', 18, 15, 'tu_toter');
  b.bild('tu_party', 'S', 30, 15, 2.1, 2.6);
  b.strings.push({ ax: 13, ay: 3.2, az: 14, bx: 24, by: 3.2, bz: 5, bulbs: 15, sag: 0.6, cols: [[1, 0.72, 0.28], [0.3, 0.8, 1], [1, 0.35, 0.8]] }, { ax: 24, ay: 3.2, az: 14, bx: 36, by: 3.2, bz: 5, bulbs: 15, sag: 0.6, cols: [[0.5, 1, 0.5], [1, 0.72, 0.28], [0.3, 0.8, 1]] });
  b.bild('tu_exit', 'O', 37, 12.4, 2.5, 1);
  b.schein(36.6, 2.5, 12.4, 2.6, [0.1, 0.7, 0.4]);
  monitor(b, 15.9, 7, 'a', false);

  const oben = b.aufzug(KABINE, 39, 8, 'W');
  b.spiegel(12, 4, 37, 15, 0.35);
  // ---- Aufgaben und Abzweige
  b.auftrag(1, 'durchhalten');
  geisel(b, z[13], 'leben', 'a', 'grunt', 2);
  // ---- Hinterhalte
  b.hinterhalt('glas', 14, 35, [['grunt', 3]]);
  b.hinterhalt('glas', 29, 22, [['leaper', 2]], 0);
  // ---- Sprinkler (erst jetzt: Ihre Köpfe suchen sich freie Wand)
  for (const [x, n] of [[15, 30], [4, 30], [27, 30]]) schaltkasten(b, x, n);
  b.sprinkler(4, 17, 28, 30);
  return b.def({
    id: 'turm-buero',
    name: 'OPEN PLAN',
    where: 'ON FLOOR 04',
    theme: innen([0.045, 0.06, 0.07], [0.16, 0.185, 0.2], 0.016),
    musicKey: 2,
    himmel: 'stadt_04',
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor, himmel: null },
      { name: 'THE CUBICLES', waves: 0, start: { x: 24, z: 41.5, yaw: -Math.PI / 2 }, altar: unten.altar, back: unten.tor, forth: auf1, himmel: null },
      { name: 'OPEN PLAN', waves: 1, start: { x: 12, z: 29.4, yaw: -Math.PI / 2 }, altar: altar1, back: auf1, forth: auf2, himmel: null },
      { name: 'THE CAFETERIA', waves: 1, start: { x: 24, z: 14.4, yaw: -Math.PI / 2 }, altar: altar2, back: auf2, forth: oben.tor, himmel: null },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor, himmel: null },
    ],
    turm: {
      label: 'FLOOR 04',
      raum: 'buero',
      gas: 4,
      vor: 2,
      plaene: [
        { cost: 34, rate: 0.7, room: 0.5, shape: 'steady' },
        { cost: 44, rate: 0.8, room: 0.6, shape: 'swell' },
      ],
      fuersten: [],
      gepaeck: ['flinte'],
    },
  });
}
