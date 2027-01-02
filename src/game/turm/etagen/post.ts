// FLOOR 02: die Poststelle. Packpapier, Postblau und gelbe Linien. Die Förderbänder laufen noch, seit Wochen und für niemanden – und sie tragen
// alles, was darauf steht (band.ts): Pakete, Säcke mit Reißverschluss, die Brut und den Spieler.
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau } from '../bau';
import { BLAU, FAECHERSAAL, FRANKIER, GOLDLICHT, innen, KABINE, KALT, PAKETE, PAKETTURM, POST, POST_DUNKEL, SORTIERHALLE, SORTIERREGAL, TRESEN, WEISS } from '../stile';
import { buero, koffer, lauert, lehnt, licht, liegt, monitor, pause, poststube } from '../zimmer';

export function post(): ArenaDef {
  const b = new Bau(44, 46);
  const unten = b.aufzug(KABINE, 18, 42, 'N');
  // ---- Die Stuben: 5 × 2
  const z = b.flure({ x: 4, z: 32, cols: 5, rows: 2, rw: 6, rd: 4, seed: 202, mehr: 0.4, auf: 0.2, tueren: 0.4, glas: 0.3, stil: (i) => (i === 0 ? POST_DUNKEL : POST) });
  const auf1 = b.tor(26, 31, 27, 31);
  z.forEach((r, i) => {
    (i === 6 ? buero : i === 9 ? pause : poststube)(b, r);
    if (i) licht(b, r, [WEISS, GOLDLICHT, KALT][i % 3], 0.2, 0.05);
  });
  b.leuchte(KALT, 7, 34, 'zuckt');
  b.bild('tu_etage_2', 'N', 22.4, 37, 1.3, 0.95);
  lauert(b, z, [6, 'grunt', 2], [4, 'imp', 3], [0, 'skull', 2], [2, 'grunt', 2]);
  liegt(b, z, [4, { kind: 'mun', cal: 'neun', zahl: 50 }], [0, { kind: 'waffe', waffe: 'uzi' }], [5, { kind: 'mun', cal: 'schrot', zahl: 10 }]);

  // ---- Die Sortierhalle: zwei Bänder, gegeneinander, dazwischen der Koffer
  b.raum(SORTIERHALLE, 10, 17, 39, 30);
  const altar1 = koffer(b, 25, 23);
  b.band(T.TU_PO_BAND, 'O', 10, 19, 39, 20);
  b.band(T.TU_PO_BAND, 'W', 10, 26, 39, 27);
  for (const n of [18, 21, 25, 28]) b.boden(T.TU_PO_KANTE, 13, n, 16, n), b.boden(T.TU_PO_KANTE, 33, n, 36, n);
  for (const n of [20, 27]) b.bild('tu_klappe', 'W', 10, n, 0, 2.1), b.bild('tu_klappe', 'O', 39, n, 0, 2.1);
  for (const [x, n] of [[17, 23], [32, 23]]) b.stell(SORTIERREGAL, x, n, x + 1, n);
  for (const [x, n] of [[13, 22], [36, 24], [20, 29], [34, 30]]) b.stell(PAKETTURM, x, n), b.stell(PAKETE, x + 1, n);
  for (const [x, n] of [[10, 17], [11, 17], [39, 30], [39, 29], [30, 17], [31, 17]]) b.stell(PAKETE, x, n);
  b.bild('tu_poststelle', 'N', 25, 17, 2.5, 4.8);
  b.schein(25, 1.6, 19.6, 5.5, [0.4, 0.27, 0.1]);
  b.deko('tu_postwagen', 21, 17.8, 1.35);
  b.deko('tu_bote', 29.4, 24.3, 1.1);
  b.deko('tu_postsack', 11, 24, 0.95);
  b.deko('tu_postsack', 38.2, 22.6, 0.95);
  b.flach('tu_briefe', 22.4, 24, 1.8, 0.5), b.flach('tu_briefe', 30, 22.2, 1.8, 2.4), b.flach('tu_briefe', 17, 29, 1.8, 4);
  for (const [x, n] of [[15, 23], [35, 22]]) b.haengt('tu_rohrpost', x + 0.5, n, 0.66);
  lehnt(b, 'S', 15, 30, 'tu_toter_hut');
  b.haengt('tu_erhaengt', 33.4, 28.6, 0.85);
  b.raster(WEISS, 11, 18, 39, 30, { dx: 6, dz: 5, defekt: 0.2, aus: 0.06, seed: 4 });
  b.raster(BLAU, 14, 19, 36, 28, { dx: 11, dz: 7, seed: 5, k: 0.8 });
  for (const x of [11, 38.6]) for (const n of [20, 27]) b.schein(x, 1, n, 3.6, [0.7, 0.44, 0.14]);
  b.funde.push({ x: 38.6, z: 18, kind: 'mun', cal: 'schrot', zahl: 12 }, { x: 10.7, z: 29.4, kind: 'heart' });

  // ---- Die Zustellung: Wände aus Fächern, eine Maschine, die alles stempelt
  const auf2 = b.tor(14, 16, 15, 16);
  b.raum(FAECHERSAAL, 4, 4, 30, 15);
  const altar2 = koffer(b, 17, 11);
  b.band(T.TU_PO_BAND, 'W', 4, 6, 30, 7);
  b.boden(T.TU_PO_KANTE, 9, 8, 12, 8), b.boden(T.TU_PO_KANTE, 21, 8, 24, 8);
  b.bild('tu_klappe', 'W', 4, 7, 0, 2.1), b.bild('tu_klappe', 'O', 30, 7, 0, 2.1);
  for (const x of [8, 16, 24]) b.block(FRANKIER, x, 4, x + 1, 4), b.glimmt(x + 1, 1.5, 5.6, 4, [0.95, 0.62, 0.2], 'atmet', x / 9);
  for (const [x, n] of [[8, 11], [25, 11]]) b.stell(SORTIERREGAL, x, n, x, n + 2);
  b.stell(TRESEN, 20, 14, 23, 14);
  monitor(b, 21, 14.5, 'b');
  for (const [x, n] of [[4, 14], [4, 15], [5, 15], [29, 15], [30, 15]]) b.stell((x + n) % 2 ? PAKETE : PAKETTURM, x, n);
  b.bild('tu_zurueck', 'N', 12.6, 4, 2.4, 3.6);
  b.schein(12.6, 1.5, 6.6, 4.6, [0.14, 0.3, 0.55]);
  b.deko('tu_postwagen', 12, 13.6, 1.35);
  b.deko('tu_bote', 22, 9.8, 1.1);
  b.deko('tu_toter_liegt', 11, 9.8, 1.7);
  b.flach('tu_spur', 12.2, 9.6, 2.4, 0.2);
  b.flach('tu_briefe', 19.6, 12.6, 1.8, 1), b.flach('tu_briefe', 6.6, 10, 1.8, 3);
  b.haengt('tu_rohrpost', 19.5, 8.6, 0.66);
  b.haengt('tu_erhaengt', 27.6, 9, 0.85);
  b.raster(WEISS, 5, 5, 30, 15, { dx: 6, dz: 5, defekt: 0.24, seed: 9, k: 0.9 });
  b.raster(GOLDLICHT, 9, 9, 27, 14, { dx: 8, dz: 5, seed: 2, k: 0.7 });
  b.bild('tu_exit', 'O', 30, 11, 2.5, 1);
  b.funde.push({ x: 29.5, z: 4.6, kind: 'mun', cal: 'neun', zahl: 50 }, { x: 6.6, z: 14.4, kind: 'heart' });

  const oben = b.aufzug(KABINE, 32, 9, 'W');
  b.spiegel(10, 17, 39, 30, 0.34);
  b.spiegel(4, 4, 30, 15, 0.34);
  // ---- Aufgaben und Abzweige
  b.auftrag(1, 'kurier');
  // ---- Hinterhalte
  b.falscherAufzug(KABINE, 'S', 14, 41, [['grunt', 2]]);
  b.hinterhalt('decke', 30, 24, [['imp', 4]], 0);
  return b.def({
    id: 'turm-post',
    name: 'THE MAIL ROOM',
    where: 'ON FLOOR 02',
    theme: innen([0.045, 0.045, 0.05], [0.165, 0.16, 0.16], 0.014),
    musicKey: 3,
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'GOODS IN', waves: 0, start: { x: 20, z: 39, yaw: -0.3 }, altar: unten.altar, back: unten.tor, forth: auf1 },
      { name: 'THE SORTING HALL', waves: 1, start: { x: 27, z: 29.4, yaw: -Math.PI / 2 }, altar: altar1, back: auf1, forth: auf2, tip: 'THE BELTS CARRY EVERYTHING' },
      { name: 'DELIVERIES', waves: 1, start: { x: 15, z: 14.2, yaw: -Math.PI / 2 }, altar: altar2, back: auf2, forth: oben.tor, tip: 'RETURN THEM TO SENDER' },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor },
    ],
    turm: {
      label: 'FLOOR 02',
      raum: 'post',
      gas: 3,
      vor: 2,
      plaene: [
        { cost: 28, rate: 0.65, room: 0.5, shape: 'steady' },
        { cost: 34, rate: 0.7, room: 0.5, shape: 'swell' },
      ],
      fuersten: [],
      gepaeck: ['flinte'],
    },
  });
}
