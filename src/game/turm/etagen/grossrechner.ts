// FLOOR 32: CORVAC, der Großrechner des Hauses. Schwarze Paneele, Elfenbein, grüner Phosphor; die Bänder laufen noch. In der Stromversorgung
// stehen Schaltkästen, die drei Treffer vertragen (sprengt.ts) – und in der letzten Halle steht das, was hier seit 1974 denkt.
import type { ArenaDef } from '../../arena-def';
import { Bau } from '../bau';
import { BANDMASCHINE, BANDSAAL, GIFTGRUEN, GOLDLICHT, innen, KABINE, KALT, KERN, KERN_HIRN, KONSOLE, RECHENKERN, RECHENWERK, RECHENWERK_DUNKEL, RECHENWERK_DUNST, TRAFO, WEISS } from '../stile';
import { bewacht, buero, geisel, koffer, lauert, lehnt, licht, liegt, mitte, rechenzimmer, schaltkasten, toter } from '../zimmer';

export function grossrechner(): ArenaDef {
  const b = new Bau(46, 60);
  const unten = b.aufzug(KABINE, 18, 55, 'N');
  // ---- Die Rechenzimmer: 5 × 3
  const z = b.flure({ x: 4, z: 43, cols: 5, rows: 3, rw: 6, rd: 3, seed: 3232, mehr: 0.4, auf: 0.16, tueren: 0.4, glas: 0.3, stil: (i) => (i === 6 || i === 9 ? RECHENWERK_DUNKEL : i % 5 === 3 ? RECHENWERK_DUNST : RECHENWERK) });
  const auf1 = b.tor(13, 42, 14, 42);
  z.forEach((r, i) => {
    (i === 12 ? toter : i % 4 === 2 ? buero : rechenzimmer)(b, r, 0.5);
    if (i !== 6 && i !== 9) licht(b, r, i % 3 === 0 ? GIFTGRUEN : i % 3 === 1 ? WEISS : GOLDLICHT, 0.22, 0.06);
  });
  b.leuchte(GIFTGRUEN, 13, 48, 'zuckt');
  b.bild('tu_etage_32', 'N', 22.4, 51, 1.3, 0.95);
  lauert(b, z, [11, 'imp', 6], [14, 'flayer', 1], [13, 'rattler', 5], [9, 'wraith', 5], [6, 'leaper', 6], [7, 'brute', 2], [4, 'duelist', 1], [0, 'marauder', 2]);
  liegt(b, z, [14, { kind: 'mun', cal: 'zelle', zahl: 40 }], [9, { kind: 'heart' }], [6, { kind: 'mun', cal: 'gurt', zahl: 120 }], [4, { kind: 'mun', cal: 'rakete', zahl: 4 }], [10, { kind: 'mun', cal: 'super', zahl: 12 }]);

  // ---- Der Saal der Bänder
  b.raum(BANDSAAL, 4, 26, 24, 41);
  for (const n of [28, 38]) for (const [x0, x1] of [[6, 10], [17, 22]]) b.stell(BANDMASCHINE, x0, n, x1, n), b.schein((x0 + x1 + 1) / 2, 1.4, n + 1.6, 4, [0.3, 0.46, 0.22]), b.schein((x0 + x1 + 1) / 2, 1.4, n - 0.6, 4, [0.3, 0.46, 0.22]);
  for (const [x, n] of [[7, 32], [7, 34], [21, 32], [21, 34]]) b.stell(BANDMASCHINE, x, n, x, n + 1);
  const altar1 = koffer(b, 14, 33);
  b.stell(KONSOLE, 12, 27, 15, 27);
  b.deko('tu_operator', 14, 28.9, 1.15);
  b.bild('tu_denkt', 'N', 14, 26, 2.3, 3);
  b.schein(14, 2.4, 26.8, 5, [0.8, 0.5, 0.16]);
  b.deko('tu_drucker', 23, 30.5, 1.2);
  b.flach('tu_lochkarten', 11, 36, 1.9, 0.5), b.flach('tu_lochkarten', 18, 31, 1.9, 2.1);
  b.raster(GIFTGRUEN, 5, 26, 24, 41, { dx: 6, dz: 5, defekt: 0.14, seed: 4, k: 0.95 });
  b.raster(WEISS, 9, 30, 20, 37, { dx: 9, dz: 6, defekt: 0.2, seed: 6, k: 0.8 });
  b.haengt('tu_verkabelt', 10.6, 30.6, 0.95);
  lehnt(b, 'W', 4, 33.5);
  b.deko('tu_toter_liegt', 17.6, 36, 1.7);
  b.flach('tu_spur', 16.6, 36.4, 2.4, 0.2);

  // ---- Die Stromversorgung
  const auf2 = b.tor(25, 32, 25, 33);
  b.raum({ ...BANDSAAL, h: 4 }, 26, 26, 39, 40);
  const altar2 = koffer(b, 33, 33);
  for (const [x, n] of [[29, 29], [36, 29], [29, 37], [36, 37], [32, 27]]) schaltkasten(b, x, n);
  for (const n of [30, 35]) b.stell(TRAFO, 39, n, 39, n + 1);
  b.stell(TRAFO, 27, 40, 28, 40);
  b.raster(KALT, 27, 27, 39, 40, { dx: 6, dz: 6, defekt: 0.3, seed: 8 });
  b.raster(GOLDLICHT, 30, 30, 37, 38, { dx: 6, dz: 6, seed: 9, k: 0.9 });
  b.haengt('tu_kabel', 30.6, 34.4, 0.62), b.haengt('tu_kabel', 35, 31.4, 0.62);
  b.haengt('tu_verkabelt', 36.4, 34.6, 0.95);
  lehnt(b, 'S', 33.5, 40, 'tu_toter_wache');
  b.funde.push({ x: 38.4, z: 39.4, kind: 'heart' }, { x: 26.7, z: 27, kind: 'mun', cal: 'zelle', zahl: 40 });

  // ---- CORVAC
  const auf3 = b.tor(34, 25, 35, 25);
  b.raum(RECHENKERN, 15, 7, 39, 24);
  b.block(KERN, 26, 10, 28, 12);
  for (const [x, n] of [[27, 10], [27, 12], [26, 11], [28, 11]]) b.block(KERN_HIRN, x, n);
  for (const [x, n] of [[27.5, 14.2], [24.8, 11.5], [30.2, 11.5], [27.5, 8.8]]) b.glimmt(x, 1.9, n, 6.4, [0.9, 1.5, 1], 'atmet', (x + n) % 1);
  for (const [x, n] of [[24.6, 13.6], [30.4, 13.6]]) b.haengt('tu_kabel', x, n, 1.1);
  const altar3 = koffer(b, 27, 18);
  for (const [x0, x1] of [[19, 22], [32, 35]]) b.stell(KONSOLE, x0, 14, x1, 14), b.schein((x0 + x1 + 1) / 2, 1.3, 15, 3.6, [0.12, 0.6, 0.34]);
  b.deko('tu_operator', 21, 15.8, 1.15), b.deko('tu_operator', 34, 15.8, 1.15);
  for (const n of [9, 20]) b.stell(BANDMASCHINE, 15, n, 15, n + 2), b.stell(BANDMASCHINE, 39, n, 39, n + 2);
  for (const [x0, x1] of [[18, 21], [34, 37]]) b.stell(BANDMASCHINE, x0, 7, x1, 7);
  for (const x of [20.4, 34.4]) b.bild('tu_corvac', 'N', x, 7, 3.1, 5.6), b.schein(x, 3.4, 8.4, 6, [0.16, 0.7, 0.4]);
  b.haengt('tu_verkabelt', 19.6, 18.4, 0.95, { y: 6 }), b.haengt('tu_verkabelt', 35.4, 11, 0.95, { y: 6 });
  b.raster(GIFTGRUEN, 17, 9, 38, 23, { dx: 7, dz: 6, seed: 3, k: 1.15 });
  b.raster(GOLDLICHT, 20, 12, 35, 22, { dx: 13, dz: 8, seed: 5, k: 1.2 });
  b.raster(WEISS, 24, 17, 31, 22, { dx: 6, dz: 5, seed: 7, k: 0.9 });
  b.flach('tu_lochkarten', 23, 20, 1.9, 1.2), b.flach('tu_lochkarten', 31.4, 17, 1.9, 2.8);
  b.deko('tu_drucker', 17, 23, 1.2);
  b.deko('tu_toter_liegt', 30, 21.4, 1.7);
  b.flach('tu_spur', 29, 21, 2.4, 2);
  b.bild('tu_exit', 'W', 15, 12.5, 3, 1);
  b.funde.push({ x: 38.4, z: 7.8, kind: 'mun', cal: 'rakete', zahl: 4 });

  const oben = b.aufzug(KABINE, 11, 14, 'O');
  b.spiegel(15, 7, 39, 24, 0.72);
  b.spiegel(4, 26, 24, 41, 0.5);
  b.spiegel(26, 26, 39, 40, 0.5);
  // ---- Aufgaben und Abzweige
  b.auftrag(2, 'abschalten', [16.2, 7.8], [39, 8], [16.4, 24.2]);
  geisel(b, z[2], 'kern', 'b', 'imp', 5);
  bewacht(b, z[2]), bewacht(b, z[13]);
  b.kamera(30, 7.4, Math.PI / 2, 4), b.kamera(20, 23.6, -Math.PI / 2, 4.5);
  for (const i of [1, 8]) b.alarm.push(mitte(b, z[i]));
  for (const [x, n] of [[16.5, 19.5], [38.5, 13.5]]) b.alarm.push({ x, z: n });
  // ---- Hinterhalte
  b.falscherAufzug(KABINE, 'W', 3, 44, [['rattler', 4], ['brute', 1]]);
  // ---- Sprinkler (erst jetzt: Ihre Köpfe suchen sich freie Wand)
  b.sprinkler(26, 26, 39, 40);
  return b.def({
    id: 'turm-grossrechner',
    name: 'THE MAINFRAME',
    where: 'ON FLOOR 32',
    theme: innen([0.018, 0.045, 0.034], [0.13, 0.165, 0.15], 0.015, { a: [0.1, 0.5, 0.3], b: [0.4, 0.34, 0.14], k: 0.5 }),
    musicKey: 1,
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'DATA ENTRY', waves: 0, start: { x: 20, z: 52.5, yaw: -0.1 }, altar: unten.altar, back: unten.tor, forth: auf1 },
      { name: 'THE TAPE HALL', waves: 1, start: { x: 14, z: 40.4, yaw: -Math.PI / 2 }, altar: altar1, back: auf1, forth: auf2, tip: 'IT IS READING YOU' },
      { name: 'POWER SUPPLY', waves: 1, start: { x: 27.5, z: 33, yaw: 0 }, altar: altar2, back: auf2, forth: auf3, tip: 'HIGH VOLTAGE' },
      { name: 'CORVAC', waves: 1, start: { x: 35, z: 23.4, yaw: -Math.PI / 2 - 0.55 }, altar: altar3, back: auf3, forth: oben.tor, tip: 'IT HAS AN ANSWER' },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor },
    ],
    turm: {
      label: 'FLOOR 32',
      raum: 'rechenwerk',
      gas: 2,
      vor: 13,
      wachdienst: [[['rattler', 2], ['imp', 9]], [['flayer', 1], ['skull', 5]]],
      plaene: [
        { cost: 96, rate: 1.25, room: 0.8, shape: 'steady' },
        { cost: 88, rate: 1.2, room: 0.65, shape: 'surges' },
        { cost: 108, rate: 1.3, room: 0.85, shape: 'swell' },
      ],
      fuersten: [],
      gepaeck: ['flinte', 'uzi', 'uzi', 'doppelflinte', 'dumdum', 'granatwerfer', 'spreng', 'laser', 'superschrot', 'plasmagewehr', 'chaingun', 'raketenwerfer'],
    },
  });
}
