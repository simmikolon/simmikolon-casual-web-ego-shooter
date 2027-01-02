// FLOOR 15: die Haustechnik. Pumpen, Schaltkästen und drei Kessel, die den ganzen Turm heizen – womit, liegt daneben. An den Wänden sitzen
// Ventile: Ein Treffer, und der Dampf räumt den Raum auf (dampf.ts).
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau } from '../bau';
import { GELBLICHT, GOLDLICHT, HEIZUNG, HEIZUNG_DAMPF, HEIZUNG_DUNKEL, innen, KABINE, KALT, KESSELHAUS, KLIMA, PUMPE, PUMPENHALLE, ROSTGANG, SPIND, TRAFO } from '../stile';
import { arbeitsplatz, kessel, koffer, lager, lauert, lehnt, licht, liegt, mitte, pumpraum, schaltkasten, toter, wachraum } from '../zimmer';

export function technik(): ArenaDef {
  const b = new Bau(44, 54);
  const unten = b.aufzug(KABINE, 18, 49, 'N');
  // ---- Die Wartungsgänge: 5 × 3
  const z = b.flure({ x: 4, z: 37, cols: 5, rows: 3, rw: 6, rd: 3, seed: 1515, mehr: 0.4, auf: 0.2, tueren: 0.15, stil: (i) => (i === 5 || i === 13 ? HEIZUNG_DUNKEL : i % 4 === 1 ? HEIZUNG_DAMPF : i % 4 === 3 ? ROSTGANG : HEIZUNG) });
  const auf1 = b.tor(27, 36, 28, 36);
  z.forEach((r, i) => {
    if (i === 8) wachraum(b, r);
    else (i === 12 || i % 5 === 0 ? toter : i % 5 === 2 ? lager : pumpraum)(b, r, 0.6);
    if (i === 5 || i === 13) return;
    licht(b, r, [GOLDLICHT, KALT, GELBLICHT][i % 3], 0.24, 0.08);
  });
  b.ventil('W', 4, 46.5), b.ventil('N', 21, 41), b.ventil('O', 37, 42.5);
  b.leuchte(GOLDLICHT, 7, 42, 'zuckt');
  b.bild('tu_etage_15', 'N', 22.4, 45, 1.3, 0.95);
  lauert(b, z, [11, 'imp', 3], [14, 'rattler', 2], [13, 'wraith', 3], [7, 'pyro', 1], [5, 'leaper', 4], [9, 'brute', 1], [2, 'imp', 3]);
  liegt(b, z, [14, { kind: 'mun', cal: 'schrot', zahl: 16 }], [13, { kind: 'heart' }], [5, { kind: 'mun', cal: 'dumdum', zahl: 30 }], [10, { kind: 'mun', cal: 'neun', zahl: 90 }], [0, { kind: 'ward' }]);

  // ---- Die Pumpenhalle
  b.raum(PUMPENHALLE, 17, 21, 38, 35);
  for (const [x, n] of [[20, 24], [20, 31], [34, 24], [34, 31]]) b.stell(PUMPE, x, n, x + 1, n + 1), b.schein(x + 1, 1.4, n + 1, 3, [0.14, 0.5, 0.34]);
  // (der Gang aus Gitterrost quer durch die Halle, mit gelben Kanten)
  b.boden(T.TU_TE_ROST, 17, 27, 38, 29);
  b.boden(T.TU_TE_KANTE, 24, 22, 24, 26), b.boden(T.TU_TE_KANTE, 31, 30, 31, 34);
  const altar1 = koffer(b, 28, 28);
  for (const [s, x, n] of [['N', 23.5, 21], ['N', 32.5, 21], ['O', 38, 28.5], ['S', 24.5, 35]] as const) b.ventil(s, x, n);
  for (const n of [23, 30]) for (const x of [22, 28, 34]) b.haengt('tu_rohrbuendel', x, n, 3.4);
  b.raster(KALT, 18, 22, 38, 35, { dx: 6, dz: 6, defekt: 0.2, seed: 5, k: 0.9 });
  b.raster(GOLDLICHT, 21, 25, 36, 33, { dx: 7, dz: 7, defekt: 0.1, seed: 7, k: 0.9 });
  b.bild('tu_druck', 'N', 28, 21, 2.5, 3);
  b.schein(28, 2.6, 22.2, 4.4, [0.3, 0.7, 0.9]);
  b.deko('tu_heizer', 36.6, 34.2, 1.15);
  lehnt(b, 'N', 25.5, 21);
  b.deko('tu_toter_liegt', 31.6, 26, 1.7);
  b.flach('tu_spur', 30.6, 26.6, 2.4, 2);
  for (const [x, n] of [[22.5, 27], [33, 29.6]]) b.deko('', x, n, 1, { emit: 'mist', y: 0.1 });

  // ---- Der Schaltraum
  const auf2 = b.tor(16, 28, 16, 29);
  b.raum({ ...HEIZUNG, h: 3.5 }, 4, 20, 15, 35);
  const altar2 = koffer(b, 10, 28);
  for (const [x, n] of [[6, 23], [13, 23], [6, 32], [13, 32]]) schaltkasten(b, x, n);
  for (const n of [25, 30]) b.stell(TRAFO, 4, n, 4, n + 1);
  b.stell(TRAFO, 9, 20, 10, 20);
  for (const x of [5, 14]) b.leuchte(KALT, x, 28);
  b.raster(KALT, 5, 21, 15, 35, { dx: 5, dz: 6, defekt: 0.34, seed: 3 });
  b.leuchte(GOLDLICHT, 10, 25);
  b.haengt('tu_kabel', 8.4, 26.4, 0.62), b.haengt('tu_kabel', 12, 31, 0.62);
  lehnt(b, 'S', 9.5, 35, 'tu_toter_wache');
  b.stell(SPIND, 13, 35, 14, 35);
  b.funde.push({ x: 4.6, z: 34.4, kind: 'mun', cal: 'schrot', zahl: 16 }, { x: 14.5, z: 20.6, kind: 'heart' });

  // ---- Das Kesselhaus
  const auf3 = b.tor(8, 19, 9, 19);
  b.raum(KESSELHAUS, 4, 4, 30, 18);
  for (const x of [6, 14, 22]) kessel(b, x, 4);
  const altar3 = koffer(b, 16, 12);
  b.boden(T.TU_TE_KANTE, 12, 7, 12, 10), b.boden(T.TU_TE_KANTE, 20, 7, 20, 10);
  b.boden(T.TU_TE_ROST, 4, 11, 30, 13);
  for (const x of [11.6, 20]) b.deko('tu_koks', x, 8.2, 2.1), b.schein(x, 0.9, 8.6, 2.6, [0.6, 0.3, 0.1]);
  b.deko('tu_koks', 27, 7.4, 2.1);
  b.deko('tu_heizer', 24.4, 16.6, 1.15);
  for (const [s, x, n] of [['W', 4, 9.5], ['S', 13.5, 18], ['S', 20.5, 18], ['N', 12.5, 4], ['N', 20.5, 4]] as const) b.ventil(s, x, n);
  for (const [x, n] of [[9, 12], [23, 12], [16, 15.6], [28, 9]]) {
    b.haengt('tu_korblampe', x, n, 0.6);
    b.schein(x, 3.8, n, 6, [0.95, 0.66, 0.3]);
  }
  b.raster(KALT, 5, 9, 30, 18, { dx: 9, dz: 7, seed: 11, k: 1.1 });
  for (const [x, n] of [[4, 14], [25, 14]]) b.stell(PUMPE, x, n, x + 1, n);
  b.stell(KLIMA, 29, 17, 30, 17);
  arbeitsplatz(b, 28, 15);
  b.haengt('tu_erhaengt', 11.4, 14.6, 0.85);
  b.haengt('tu_erhaengt', 21, 10.4, 0.85);
  b.deko('tu_toter_liegt', 12, 16.8, 1.7);
  b.flach('tu_spur', 13.2, 16.4, 2.6, 2.6);
  b.bild('tu_exit', 'O', 30, 9.8, 2.5, 1);
  b.funde.push({ x: 4.7, z: 17.4, kind: 'mun', cal: 'granate', zahl: 5 });

  const oben = b.aufzug(KABINE, 32, 10, 'W');
  b.spiegel(4, 4, 30, 18, 0.5);
  b.spiegel(17, 21, 38, 35, 0.5);
  b.spiegel(4, 20, 15, 35, 0.4);
  // ---- Aufgaben und Abzweige
  b.auftrag(0, 'abschalten', [18, 22], [37.6, 22.2], [18.2, 34.4]);
  for (const i of [7, 3]) b.kamera(z[i].x0 + 3.6, z[i].z0 + 0.3, Math.PI / 2, 1.9);
  b.kamera(28, 21.4, Math.PI / 2, 5), b.kamera(20, 18.5, -Math.PI / 2, 5);
  for (const i of [6, 4]) b.alarm.push(mitte(b, z[i]));
  for (const [x, n] of [[18, 28], [37.5, 34], [28.5, 7.5]]) b.alarm.push({ x, z: n });
  // ---- Sprinkler (erst jetzt: Ihre Köpfe suchen sich freie Wand)
  for (const [x, n] of [[28, 21], [31, 35], [17, 28]]) schaltkasten(b, x, n);
  b.sprinkler(4, 20, 15, 35);
  b.sprinkler(17, 21, 38, 35);
  return b.def({
    id: 'turm-technik',
    name: 'THE BOILER HOUSE',
    where: 'ON FLOOR 15',
    theme: innen([0.05, 0.042, 0.034], [0.165, 0.16, 0.15], 0.012, { a: [0.4, 0.3, 0.16], b: [0.3, 0.42, 0.44], k: 0.6 }),
    musicKey: 1,
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'THE CRAWLWAYS', waves: 0, start: { x: 20, z: 46.5, yaw: -0.1 }, altar: unten.altar, back: unten.tor, forth: auf1, tip: 'THE VALVES ARE HOT' },
      { name: 'THE PUMP HALL', waves: 1, start: { x: 28, z: 34.4, yaw: -Math.PI / 2 }, altar: altar1, back: auf1, forth: auf2, tip: 'SHOOT A VALVE' },
      { name: 'THE SWITCH ROOM', waves: 1, start: { x: 14.5, z: 29, yaw: Math.PI }, altar: altar2, back: auf2, forth: auf3, tip: 'HIGH VOLTAGE' },
      { name: 'THE BOILERS', waves: 1, start: { x: 9, z: 17.4, yaw: -Math.PI / 2 + 0.5 }, altar: altar3, back: auf3, forth: oben.tor, tip: 'DO NOT ASK WHAT BURNS' },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor },
    ],
    turm: {
      label: 'FLOOR 15',
      raum: 'heizung',
      gas: 4,
      vor: 7,
      wachdienst: [[['pyro', 2], ['imp', 6]], [['rattler', 1], ['imp', 5]]],
      plaene: [
        { cost: 54, rate: 0.95, room: 0.65, shape: 'surges' },
        { cost: 46, rate: 0.9, room: 0.5, shape: 'steady' },
        { cost: 62, rate: 1, room: 0.65, shape: 'swell' },
      ],
      fuersten: [],
      gepaeck: ['flinte', 'uzi', 'uzi', 'doppelflinte', 'dumdum'],
    },
  });
}
