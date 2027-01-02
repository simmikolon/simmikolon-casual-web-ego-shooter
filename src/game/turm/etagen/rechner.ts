// FLOOR 21: das Rechenzentrum. Alles blau, Schränke in Reihen, kalter Dunst aus dem Doppelboden – und in der zweiten Welle fällt der Strom aus.
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau } from '../bau';
import { BLAU, innen, KABINE, KALT, KLIMA, KONTROLLE, PINK, RACK, SERVER, SERVER_DUNST, TECHNIK, TECHNIK_DUNKEL, TECHNIK_DUNST, TISCH, TRESEN } from '../stile';
import { bewacht, geisel, koffer, lager, lauert, lehnt, licht, liegt, mitte, monitor, schaltkasten, serverkammer, toter, wachraum } from '../zimmer';

export function rechner(): ArenaDef {
  const b = new Bau(52, 60);
  const unten = b.aufzug(KABINE, 26, 55, 'N');
  // ---- Technikflure: 6 × 3
  const z = b.flure({ x: 4, z: 40, cols: 6, rows: 3, rw: 6, rd: 4, seed: 2121, mehr: 0.35, auf: 0.2, tueren: 0.35, stil: (i) => (i === 7 || i === 10 ? TECHNIK_DUNKEL : i % 3 === 1 ? TECHNIK_DUNST : TECHNIK) });
  const auf1 = b.tor(13, 39, 14, 39);
  z.forEach((r, i) => {
    // (wo man aussteigt, steht nichts im Weg)
    if (i === 13) wachraum(b, r);
    else (i === 15 || i % 4 === 1 ? toter : i % 4 === 3 ? lager : serverkammer)(b, r, 0.6);
    if (i === 7 || i === 10) return;
    if (i % 5 === 4) b.leuchte(PINK, r.x0 + 2, r.z0 + 1, 'alarm');
    licht(b, r, i % 3 === 0 ? BLAU : KALT, 0.25, 0.08);
  });
  b.leuchte(KALT, 13, 46, 'zuckt');
  b.bild('tu_etage_21', 'N', 29.8, 50, 1.3, 0.95);
  lauert(b, z, [14, 'skull', 4], [16, 'brute', 1], [12, 'rattler', 2], [9, 'imp', 2], [7, 'wraith', 3], [10, 'leaper', 4], [3, 'marauder', 1], [1, 'imp', 2], [5, 'spitter', 3]);
  liegt(b, z, [17, { kind: 'mun', cal: 'granate', zahl: 6 }], [12, { kind: 'mun', cal: 'schrot', zahl: 16 }], [10, { kind: 'heart' }], [5, { kind: 'mun', cal: 'dumdum', zahl: 30 }], [0, { kind: 'mun', cal: 'neun', zahl: 100 }], [7, { kind: 'mun', cal: 'zelle', zahl: 20 }]);

  // ---- Der Kaltgang: Schränke in Reihen
  b.raum(SERVER, 4, 22, 29, 38);
  for (const n of [24, 27, 33, 36]) {
    for (const [x0, x1] of [[6, 11], [14, 19], [22, 27]]) for (let x = x0; x <= x1; x++) if (x !== 13) b.block(RACK, x, n);
  }
  const altar1 = koffer(b, 17, 31);
  b.raster(BLAU, 4, 22, 29, 38, { dx: 5, dz: 4, defekt: 0.14, aus: 0.08, seed: 4, k: 1.1 });
  for (const x of [9, 17, 25]) b.leuchte(KALT, x, 29);
  for (const x of [5, 28]) b.leuchte(PINK, x, 31, 'alarm', 0.8);
  b.bild('tu_server', 'N', 17, 22, 2.45, 2.2);
  b.haengt('tu_kabel', 12.6, 30.4, 0.62);
  b.haengt('tu_kabel', 21.5, 34.6, 0.62);
  b.deko('tu_toter_liegt', 23, 30.4, 1.7);
  b.flach('tu_spur', 21.6, 31, 2.4, 1);
  lehnt(b, 'W', 4, 29.5);
  lehnt(b, 'O', 29, 35.5, 'tu_toter_wache');

  // (hinter dem Panzerglas der Leitstand)
  b.panzerglas(7, 21, 11, 21);
  b.panzerglas(21, 21, 26, 21);

  // ---- Die Kühlung: Dunst bis an die Brust
  const auf2 = b.tor(30, 29, 30, 30);
  b.raum(SERVER_DUNST, 31, 21, 47, 37);
  for (const [x, n] of [[33, 23], [37, 23], [41, 23], [45, 23], [33, 34], [37, 34], [41, 34], [45, 34]]) b.stell(KLIMA, x, n, x, n + 1);
  const altar2 = koffer(b, 40, 29);
  b.raster(KALT, 31, 21, 47, 37, { dx: 5, dz: 5, defekt: 0.2, seed: 6 });
  for (const n of [25, 33]) b.leuchte(BLAU, 32, n);
  b.leuchte(PINK, 46, 29, 'alarm');
  for (const [x, n] of [[35.5, 25.5], [43.5, 25], [36, 32.4], [44.4, 32]]) b.deko('', x, n, 1, { emit: 'mist', y: 0.2 });
  b.haengt('tu_erhaengt', 36, 27, 0.85);
  b.haengt('tu_kabel', 43, 30.5, 0.62);
  lehnt(b, 'O', 47, 31.5);

  // ---- Kabelschächte: 3 × 2
  const auf3 = b.tor(44, 20, 45, 20);
  const k = b.flure({ x: 31, z: 11, cols: 3, rows: 2, rw: 5, rd: 4, seed: 9, mehr: 0.4, auf: 0.1, tueren: 0.5, stil: (i) => (i % 2 ? TECHNIK_DUNKEL : TECHNIK) });
  k.forEach((r, i) => {
    (i % 2 ? toter : serverkammer)(b, r, 0.8);
    if (!(i % 2)) licht(b, r, BLAU, 0.6, 0);
  });
  b.leuchte(PINK, 39, 13, 'zuckt');
  lauert(b, k, [4, 'imp', 3], [1, 'flayer', 1], [3, 'rattler', 3], [2, 'leaper', 3]);
  liegt(b, k, [2, { kind: 'waffe', waffe: 'laser' }], [3, { kind: 'heart' }], [1, { kind: 'mun', cal: 'zelle', zahl: 24 }]);

  // ---- Der Leitstand
  const auf4 = b.tor(30, 12, 30, 13);
  b.raum(KONTROLLE, 5, 5, 29, 20);
  b.tafel(5, 4, 15, 4, (n, x) => (n < 2 && x > 5 && x < 14 ? T.BU_VIDEO + (1 - n) * 2 + (x & 1) : undefined));
  b.tafel(20, 4, 29, 4, (n, x) => (n < 2 && x > 20 && x < 29 ? T.BU_VIDEO + (1 - n) * 2 + (x & 1) : undefined));
  for (const x of [8, 12, 22, 26]) b.schein(x, 1.3, 6, 5, [0.1, 0.62, 0.56]);
  for (const x of [8, 22]) {
    b.stell(TRESEN, x, 8, x + 4, 8);
    for (const d of [0.8, 2.5, 4.2]) b.deko('tu_monitor_' + (d === 2.5 ? 'b' : 'a'), x + d, 8.5, 0.56, { y: 0.75 });
    for (const d of [1, 4]) b.deko('tu_stuhl', x + d, 9.7, 0.66);
    b.stell(TISCH, x, 16, x + 1, 16);
    monitor(b, x + 1, 16.5, 'a');
    b.stell(RACK, x + 3, 17, x + 4, 17);
  }
  const altar3 = koffer(b, 17, 13);
  b.raster(BLAU, 5, 5, 29, 20, { dx: 6, dz: 5, defekt: 0.12, seed: 2 });
  for (const x of [6, 28]) b.leuchte(PINK, x, 13, 'alarm');
  b.leuchte(KALT, 17, 15);
  b.deko('tu_toter_liegt', 12, 12.6, 1.7);
  b.flach('tu_spur', 13.4, 13.4, 2.4, 1.6);
  lehnt(b, 'S', 19, 20, 'tu_toter_wache');
  b.bild('tu_hoeher', 'S', 16, 20, 1, 2.3);
  b.haengt('tu_kabel', 22, 12, 0.62);
  b.bild('tu_exit', 'N', 19.2, 5, 2.55, 1);

  const oben = b.aufzug(KABINE, 15, 1, 'S');
  b.spiegel(5, 5, 29, 20, 0.7);
  b.spiegel(4, 22, 29, 38, 0.35);
  // ---- Aufgaben und Abzweige
  b.auftrag(2, 'abschalten', [32, 22], [46.6, 22], [46.4, 36.6]);
  b.auftrag(3, 'halten', [17, 8.6]);
  geisel(b, z[8], 'leben', 'b', 'grunt', 3);
  for (const i of [14]) b.kamera(z[i].x0 + 3, z[i].z0 + 0.3, Math.PI / 2, 2.4);
  // (eine sieht der Geisel zu, eine dem Kreis im Leitstand)
  bewacht(b, z[8]), b.kamera(17, 5.3, Math.PI / 2, 4.6), b.kamera(39.5, 21.4, Math.PI / 2, 5);
  b.kamera(4.4, 25.8, 0, 5.5), b.kamera(29.6, 34.9, Math.PI, 5.5);
  for (const i of [3, 12]) b.alarm.push(mitte(b, z[i]));
  for (const [x, n] of [[5, 31], [28.5, 23], [28.5, 17.5], [47, 30]]) b.alarm.push({ x, z: n });
  // ---- Hinterhalte
  b.hinterhalt('decke', 17, 41, [['marauder', 1], ['imp', 4]]);
  // ---- Sprinkler (erst jetzt: Ihre Köpfe suchen sich freie Wand)
  for (const [x, n] of [[8, 22], [20, 22], [8, 38], [22, 38]]) schaltkasten(b, x, n);
  b.sprinkler(4, 22, 29, 38);
  return b.def({
    id: 'turm-rechner',
    name: 'DATA CENTRE',
    where: 'ON FLOOR 21',
    theme: innen([0.014, 0.03, 0.075], [0.105, 0.145, 0.22], 0.022, { a: [0.1, 0.3, 0.5], b: [0.16, 0.42, 0.56], k: 0.5 }),
    musicKey: 1,
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor, himmel: null },
      { name: 'MAINTENANCE', waves: 0, start: { x: 28, z: 52.5, yaw: -Math.PI / 2 }, altar: unten.altar, back: unten.tor, forth: auf1, himmel: null },
      { name: 'THE COLD AISLE', waves: 2, start: { x: 14, z: 37.6, yaw: -Math.PI / 2 }, altar: altar1, back: auf1, forth: auf2, himmel: null },
      { name: 'THE COOLING PLANT', waves: 1, start: { x: 32.4, z: 30, yaw: 0 }, altar: altar2, back: auf2, forth: auf3, himmel: null, tip: 'THE FOG HIDES THEM' },
      { name: 'THE CABLE SHAFTS', waves: 0, start: { x: 45, z: 18, yaw: -Math.PI / 2 }, altar: unten.altar, back: auf3, forth: auf4, himmel: null },
      { name: 'THE CONTROL ROOM', waves: 1, start: { x: 28.4, z: 13, yaw: Math.PI }, altar: altar3, back: auf4, forth: oben.tor, himmel: null },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor, himmel: null },
    ],
    turm: {
      label: 'FLOOR 21',
      raum: 'server',
      gas: 6,
      vor: 8,
      wachdienst: [[['rattler', 1], ['skull', 6]], [['alb', 1], ['grunt', 4]]],
      plaene: [
        { cost: 62, rate: 1, room: 0.7, shape: 'steady' },
        { cost: 62, rate: 1, room: 0.7, shape: 'surges' },
        { cost: 74, rate: 1.1, room: 0.75, shape: 'swell' },
        { cost: 84, rate: 1.15, room: 0.8, shape: 'rush' },
      ],
      fuersten: [],
      vorzeichen: { 1: 'dark' },
      gepaeck: ['flinte', 'uzi', 'uzi', 'doppelflinte', 'dumdum', 'granatwerfer', 'spreng'],
    },
  });
}
