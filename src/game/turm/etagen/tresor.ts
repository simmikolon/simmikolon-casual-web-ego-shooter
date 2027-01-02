// FLOOR 27: das Schatzamt. Erst die Büros der Bank, dann die Schalterhalle mit den Kursen, dann eine Schleuse voller Lichtschranken (strahlen.ts) –
// und hinter der runden Tür, was Mr Corvin niemandem zeigt: sein Gold, bis unter die Decke.
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau, type Zimmer } from '../bau';
import { BANK, BANK_DUNKEL, BANKSAEULE, BARREN, BARREN_HOCH, BARREN_TURM, FAECHER, GOLDLICHT, HORT, innen, KABINE, KALT, KONFERENZ, KUEBEL, SCHALTER, SCHALTERHALLE, SCHLEUSE, SPIND, SPOT, WEISS } from '../stile';
import { aktenkammer, buero, koffer, lauert, lehnt, licht, liegt, mitte, monitor, toter, wachraum } from '../zimmer';

/** Zählzimmer: ein langer Tisch, Scheine, eine Tasche, die keiner mehr trägt */
function zaehlzimmer(b: Bau, r: Zimmer): void {
  const { rng, x0, z0 } = r;
  b.stell(KONFERENZ, x0 + 1, z0 + 1, x0 + 3, z0 + 1);
  monitor(b, x0 + 1.6, z0 + 1.5, 'b');
  b.deko('tu_geldtasche', x0 + 3.2, z0 + 2.5, 0.9);
  toter(b, r, 0.4 + rng() * 0.2);
}

export function tresor(): ArenaDef {
  const b = new Bau(70, 54);
  const unten = b.aufzug(KABINE, 24, 49, 'N');
  // ---- Die Büros der Bank: 6 × 3
  const z = b.flure({ x: 6, z: 37, cols: 6, rows: 3, rw: 5, rd: 3, seed: 2727, mehr: 0.35, auf: 0.15, tueren: 0.5, glas: 0.45, stil: (i) => (i === 5 || i === 7 ? BANK_DUNKEL : BANK) });
  const auf1 = b.tor(19, 36, 20, 36);
  z.forEach((r, i) => {
    if (i === 9) wachraum(b, r);
    else [buero, zaehlzimmer, aktenkammer, buero, zaehlzimmer][i % 5](b, r);
    if (i !== 5 && i !== 7) licht(b, r, i % 3 === 1 ? GOLDLICHT : i % 3 ? KALT : WEISS, 0.2, 0.06);
  });
  b.leuchte(GOLDLICHT, 14, 42, 'zuckt');
  b.bild('tu_etage_27', 'N', 28.3, 45, 1.3, 0.95);
  lauert(b, z, [13, 'marauder', 2], [17, 'duelist', 1], [10, 'imp', 5], [7, 'wraith', 4], [5, 'rattler', 4], [3, 'brute', 2], [0, 'flayer', 1]);
  liegt(b, z, [17, { kind: 'mun', cal: 'zelle', zahl: 36 }], [7, { kind: 'heart' }], [5, { kind: 'mun', cal: 'super', zahl: 12 }], [0, { kind: 'mun', cal: 'rakete', zahl: 3 }], [12, { kind: 'mun', cal: 'neun', zahl: 120 }]);

  // ---- Die Schalterhalle
  b.raum(SCHALTERHALLE, 6, 20, 34, 35);
  b.fenster(5, 22, 5, 34);
  for (const [x, n] of [[11, 27], [11, 32], [28, 27], [28, 32]]) b.block(BANKSAEULE, x, n);
  const altar1 = koffer(b, 20, 29);
  // (der Tresen, zweimal offen; dahinter laufen die Kurse)
  for (const [x0, x1] of [[9, 15], [18, 22], [25, 31]]) b.block(SCHALTER, x0, 24, x1, 24);
  b.tafel(9, 19, 31, 19, (k, x) => (k === 2 || k === 3 ? (x > 17 && x < 23 ? (x & 1 ? T.TU_VA_KURVE1 : T.TU_VA_KURVE0) : x & 1 ? T.TU_VA_KURSE0 : T.TU_VA_KURSE1) : undefined));
  for (const x of [11, 16, 24, 29]) b.schein(x, 2.9, 21.4, 5.4, [0.72, 0.44, 0.14]);
  b.schein(20.5, 2.9, 21.4, 5.4, [0.16, 0.66, 0.8]);
  for (const x of [11, 20.5, 29]) b.deko('tu_monitor_b', x, 24.5, 0.56, { y: 1 }), b.schein(x, 1.5, 25.2, 2.4, [0.12, 0.6, 0.38]);
  b.bild('tu_schatzamt', 'N', 20, 20, 4.1, 6.4);
  b.schein(20, 4, 21.4, 6, [0.8, 0.52, 0.2]);
  for (const [x, n] of [[14.5, 31.5], [24, 32.4]]) b.deko('tu_kordel', x, n, 2.1);
  b.deko('tu_geldtasche', 23.6, 26.4, 1);
  for (const [x, n] of [[6, 20], [34, 20], [34, 35]]) if (b.stell(KUEBEL, x, n)) b.deko('tu_palme', x + 0.5, n + 0.5, 1.4, { y: 0.45 });
  b.raster(SPOT, 8, 22, 33, 35, { dx: 6, dz: 5, seed: 4, k: 1.1 });
  b.raster(KALT, 11, 25, 30, 34, { dx: 9, dz: 8, defekt: 0.2, seed: 5 });
  b.deko('tu_toter_liegt', 16, 27.6, 1.7);
  b.flach('tu_spur', 17.2, 28, 2.6, 0.4);
  b.haengt('tu_erhaengt', 25.4, 29.4, 0.85);
  lehnt(b, 'S', 31.4, 35, 'tu_toter_wache');
  lehnt(b, 'W', 6, 30.5, 'tu_toter_hut');
  b.funde.push({ x: 20.5, z: 21.6, kind: 'mun', cal: 'zelle', zahl: 30 }, { x: 7, z: 34.6, kind: 'heart' });

  // ---- Die Schleuse: drei Schranken quer, und am Ende die runde Tür: Sie rollt erst auf, wenn hier Ruhe ist
  const auf2 = b.tor(35, 28, 35, 29);
  b.raum(SCHLEUSE, 36, 24, 47, 33);
  const altar2 = koffer(b, 41, 29);
  for (const x of [39, 43.5, 46]) b.schranken.push({ ax: x, az: 24, bx: x, bz: 34 });
  b.alarm.push({ type: 'marauder', n: 2, x: 37, z: 27 }, { type: 'rattler', n: 4, x: 46.8, z: 33 });
  for (const x of [37, 45]) for (const n of [26, 31]) b.leuchte(KALT, x, n);
  b.leuchte(GOLDLICHT, 41, 28, 'atmet', 0.9);
  b.schein(45.6, 2.4, 29, 6, [0.8, 0.8, 0.78]);
  lehnt(b, 'S', 40.8, 33, 'tu_toter_wache');
  b.deko('tu_toter_liegt', 44, 26.2, 1.7);
  b.flach('tu_spur', 44.4, 27, 2.2, 1);

  // ---- Der Hort
  const auf3 = b.tor(48, 28, 48, 29);
  b.raum(HORT, 49, 18, 66, 39);
  const altar3 = koffer(b, 58, 29);
  // (an den Wänden die Türme, davor Stufe um Stufe weniger)
  for (const [m, x0, n0, x1, n1] of [
    [BARREN_TURM, 65, 18, 66, 25], [BARREN_HOCH, 63, 18, 64, 21], [BARREN, 61, 18, 62, 19],
    [BARREN_TURM, 65, 32, 66, 39], [BARREN_HOCH, 63, 36, 64, 39], [BARREN, 61, 38, 62, 39],
    [BARREN_TURM, 49, 18, 51, 19], [BARREN_HOCH, 49, 20, 50, 21], [BARREN, 52, 18, 52, 19],
    [BARREN_TURM, 49, 38, 51, 39], [BARREN_HOCH, 49, 36, 50, 37], [BARREN, 52, 38, 52, 39],
    [BARREN_HOCH, 53, 23, 54, 24], [BARREN_HOCH, 61, 33, 62, 34], [BARREN, 53, 33, 54, 34], [BARREN, 61, 23, 62, 24],
  ] as const) b.stell(m, x0, n0, x1, n1);
  for (const [x, n, w] of [[64.2, 27, 2.4], [64.2, 31, 2.4], [57.6, 36.4, 2.2]]) b.deko('tu_goldstapel', x, n, w);
  for (const [x, n] of [[55.6, 26], [60.4, 30.8], [52.4, 30.6], [56.4, 21.4], [59.6, 37], [63, 24]]) b.deko('tu_goldlose', x, n, 1.3);
  for (const [x, n] of [[51, 23], [64, 23], [51, 35], [63, 35], [57.5, 19.4], [57.5, 38.4], [63.4, 29]]) b.schein(x, 1.9, n, 6, [1, 0.66, 0.2]);
  b.raster(GOLDLICHT, 52, 21, 64, 37, { dx: 6, dz: 8, seed: 6, k: 1.25 });
  b.raster(KALT, 55, 25, 61, 33, { dx: 6, dz: 8, seed: 7, k: 1.1 });
  b.deko('tu_toter_liegt', 60, 27, 1.7);
  b.flach('tu_spur', 59.4, 27.6, 2.6, 2.4);
  b.haengt('tu_erhaengt', 54.4, 27, 0.85, { y: 6 });
  b.haengt('tu_erhaengt', 62, 27.6, 0.85, { y: 6 });
  lehnt(b, 'W', 49, 25, 'tu_toter_wache');
  b.deko('tu_geldtasche', 56, 33.4, 1);
  for (const n of [25.4, 32.6]) b.schein(50.6, 1.7, n, 7, [1.2, 0.8, 0.28]);
  // ... und daneben die Schließfächer
  b.raum(FAECHER, 53, 41, 63, 46);
  b.raum(SCHLEUSE, 57, 40, 58, 40);
  b.stell(SPIND, 53, 46, 54, 46);
  b.stell(KONFERENZ, 57, 43, 58, 44);
  b.deko('tu_bewerber', 59.8, 43.8, 0.98);
  b.raster(SPOT, 54, 42, 62, 46, { dx: 4, dz: 3, seed: 3, defekt: 0.2 });
  b.funde.push({ x: 62.4, z: 45.4, kind: 'ward' }, { x: 54, z: 42.5, kind: 'mun', cal: 'super', zahl: 12 }, { x: 62.4, z: 41.6, kind: 'heart' });
  b.bild('tu_exit', 'N', 59.8, 18, 2.6, 1);

  const oben = b.aufzug(KABINE, 56, 14, 'S');
  b.spiegel(49, 18, 66, 39, 0.8);
  b.spiegel(6, 20, 34, 35, 0.7);
  b.spiegel(36, 24, 47, 33, 0.6);
  // ---- Aufgaben und Abzweige
  b.auftrag(0, 'kurier');
  for (const i of [14, 8]) b.kamera(z[i].x0 + 2.5, z[i].z0 + 0.3, Math.PI / 2, 1.9);
  b.kamera(6.4, 28.5, 0, 5.5), b.kamera(20, 20.4, Math.PI / 2, 4.5);
  for (const i of [6, 11]) b.alarm.push({ type: 'marauder', n: 2, ...mitte(b, z[i]) });
  for (const [x, n] of [[7, 21.5], [33.5, 34]]) b.alarm.push({ type: 'grunt', n: 4, x, z: n });
  return b.def({
    id: 'turm-tresor',
    name: 'THE TREASURY',
    where: 'ON FLOOR 27',
    theme: innen([0.03, 0.045, 0.035], [0.155, 0.165, 0.15], 0.013),
    musicKey: 3,
    himmel: 'stadt_30',
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'THE BACK OFFICES', waves: 0, start: { x: 26, z: 46.5, yaw: -0.1 }, altar: unten.altar, back: unten.tor, forth: auf1 },
      { name: 'THE COUNTERS', waves: 1, start: { x: 20, z: 34.4, yaw: -Math.PI / 2 }, altar: altar1, back: auf1, forth: auf2, tip: 'YOUR ACCOUNT IS OVERDRAWN' },
      { name: 'THE AIRLOCK', waves: 1, start: { x: 37.5, z: 29, yaw: 0 }, altar: altar2, back: auf2, forth: auf3, tip: 'MIND THE BEAMS' },
      { name: 'THE VAULT', waves: 2, start: { x: 50.5, z: 29, yaw: 0 }, altar: altar3, back: auf3, forth: oben.tor, tip: 'LOOK. DO NOT TOUCH', theme: innen([0.05, 0.036, 0.014], [0.17, 0.15, 0.115], 0.012) },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor },
    ],
    turm: {
      label: 'FLOOR 27',
      raum: 'bank',
      gas: 3,
      vor: 11,
      plaene: [
        { cost: 84, rate: 1.1, room: 0.75, shape: 'surges' },
        { cost: 48, rate: 0.9, room: 0.35, shape: 'steady' },
        { cost: 78, rate: 1.1, room: 0.65, shape: 'steady' },
        { cost: 90, rate: 1.15, room: 0.7, shape: 'swell' },
      ],
      fuersten: [],
      gepaeck: ['flinte', 'uzi', 'uzi', 'doppelflinte', 'dumdum', 'granatwerfer', 'spreng', 'laser', 'superschrot', 'plasmagewehr'],
      rundtuer: [48, 28],
    },
  });
}
