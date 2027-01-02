// FLOOR 36: der Maschinenraum der Aufzüge, gleich unter dem Dach. Ziegel, Fett, Messing. Die Schächte stehen offen (schacht.ts) – wer hineinfällt,
// fällt tief, und das gilt auch für die Brut. Die Winden halten nicht mehr alles, was an ihnen hängt (gewicht.ts).
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau } from '../bau';
import { GELBLICHT, GOLDLICHT, innen, KABINE, KALT, PFOSTEN, RELAIS, WINDE, WINDEN, WINDEN_DUNKEL, WINDEN_DUNST, WINDENHALLE } from '../stile';
import { bewacht, geisel, koffer, lager, lauert, lehnt, licht, liegt, mitte, schaltkasten, triebwerk } from '../zimmer';

export function winden(): ArenaDef {
  const b = new Bau(48, 54);
  const unten = b.aufzug(KABINE, 19, 49, 'N');
  // ---- Die Triebwerkskammern: 5 × 3
  const z = b.flure({ x: 4, z: 37, cols: 5, rows: 3, rw: 6, rd: 3, seed: 3636, mehr: 0.4, auf: 0.24, tueren: 0.1, stil: (i) => (i === 4 || i === 11 ? WINDEN_DUNKEL : i % 4 === 2 ? WINDEN_DUNST : WINDEN) });
  const auf1 = b.tor(26, 36, 27, 36);
  z.forEach((r, i) => {
    (i % 6 === 5 ? lager : triebwerk)(b, r);
    if (i !== 4 && i !== 11) licht(b, r, [GOLDLICHT, GELBLICHT, KALT][i % 3], 0.26, 0.08);
  });
  b.leuchte(GOLDLICHT, 35, 38, 'zuckt');
  b.bild('tu_etage_36', 'N', 23.4, 45, 1.3, 0.95);
  lauert(b, z, [13, 'rattler', 3], [10, 'brute', 2], [11, 'wraith', 3], [7, 'maw', 1], [4, 'leaper', 6], [9, 'pyro', 2], [1, 'marauder', 2]);
  liegt(b, z, [13, { kind: 'mun', cal: 'schrot', zahl: 20 }], [11, { kind: 'heart' }], [4, { kind: 'mun', cal: 'gurt', zahl: 120 }], [10, { kind: 'mun', cal: 'granate', zahl: 6 }], [0, { kind: 'ward' }]);

  const grube = (x0: number, n0: number, x1: number, n1: number): void => {
    b.boden(T.TU_AM_KANTE, x0 - 1, n0 - 1, x1 + 1, n1 + 1);
    b.schacht(x0, n0, x1, n1);
  };
  // ---- Die Schächte: vier Löcher im Boden, und vierzig Stockwerke Luft
  b.raum(WINDENHALLE, 18, 20, 42, 35);
  b.fenster(43, 22, 43, 33);
  const altar1 = koffer(b, 30, 28);
  for (const [x, n] of [[21, 23], [36, 23], [21, 30], [36, 30]]) grube(x, n, x + 2, n + 2), b.haengt('tu_rad', x + 1.5, n + 1.5, 2.6);
  for (const [x, n] of [[25, 22], [34, 22], [25, 33], [34, 33]]) b.block(PFOSTEN, x, n);
  for (const x of [28, 30]) b.stell(WINDE, x, 20, x + 1, 20);
  b.stell(RELAIS, 18, 20, 19, 20), b.stell(RELAIS, 41, 35, 42, 35);
  b.bild('tu_maschinenraum', 'N', 30, 20, 3, 4.6);
  b.schein(30, 2, 22, 5, [0.5, 0.34, 0.14]);
  for (const [x, n] of [[19.6, 28], [26.5, 27.6], [33.6, 27.6], [40.4, 28], [30, 24], [30, 33]]) b.haengt('tu_korblampe', x, n, 0.6), b.schein(x, 4, n, 7, [1.05, 0.7, 0.31]);
  b.deko('tu_monteur', 26, 26, 1.15);
  b.haengt('tu_haken', 33.4, 30.4, 0.95);
  b.deko('tu_toter_liegt', 28.6, 31, 1.7), b.flach('tu_spur', 27.2, 31.2, 2.6, 0.1);
  for (const n of [24, 29, 33]) b.schein(41.6, 2, n, 4.6, [0.2, 0.28, 0.75]);
  b.raster(KALT, 19, 21, 42, 35, { dx: 8, dz: 6, seed: 5, k: 1.5 });
  b.funde.push({ x: 42, z: 20.8, kind: 'mun', cal: 'rakete', zahl: 4 }, { x: 18.7, z: 34.4, kind: 'heart' });

  // ---- Die Gegengewichte
  const auf2 = b.tor(17, 27, 17, 28);
  b.raum({ ...WINDENHALLE, h: 5 }, 4, 18, 16, 35);
  const altar2 = koffer(b, 10, 27);
  b.gewicht(10, 22, 2, 8.4, 1), b.gewicht(6, 27.5, 2, 9.6, 4), b.gewicht(10, 32, 2, 8.9, 6.4);
  for (const [x, n] of [[4, 20], [15, 20], [4, 32], [15, 32]]) b.stell(WINDE, x, n, x + 1, n + 1);
  b.stell(RELAIS, 12, 35, 14, 35);
  b.bild('tu_gewichtswarnung', 'O', 16, 24.5, 1.5, 1.6), b.schein(15, 2, 24.5, 3.6, [0.7, 0.5, 0.2]);
  lehnt(b, 'S', 7.6, 35, 'tu_toter_wache');
  b.deko('tu_monteur', 13.6, 24.6, 1.15);
  b.raster(GOLDLICHT, 5, 19, 16, 35, { dx: 6, dz: 6, defekt: 0.2, seed: 4, k: 1.3 });
  b.raster(KALT, 7, 21, 15, 33, { dx: 7, dz: 6, defekt: 0.3, seed: 9 });
  b.funde.push({ x: 4.7, z: 34.5, kind: 'mun', cal: 'gurt', zahl: 120 }, { x: 15.4, z: 18.6, kind: 'heart' });

  // ---- Das große Rad
  const auf3 = b.tor(8, 17, 9, 17);
  b.raum(WINDENHALLE, 4, 4, 34, 16);
  b.fenster(12, 3, 27, 3);
  const altar3 = koffer(b, 19, 11);
  for (const x of [13, 23]) grube(x, 6, x + 2, 8), b.haengt('tu_rad', x + 1.5, 7.5, 3.1);
  b.gewicht(7, 8, 2, 9, 2), b.gewicht(19.5, 7, 2, 8, 5), b.gewicht(28, 12.5, 2, 9.4, 3.4);
  for (const [x, n] of [[11, 4], [27, 4], [31, 9]]) b.block(PFOSTEN, x, n);
  for (const [x, n] of [[14, 16], [22, 16], [30, 4]]) b.stell(WINDE, x, n, x + 1, n);
  b.stell(RELAIS, 4, 4, 6, 4), b.stell(RELAIS, 31, 16, 34, 16);
  b.haengt('tu_haken', 23.4, 13.4, 0.95), b.haengt('tu_haken', 9.6, 14, 0.95);
  b.deko('tu_monteur', 31.6, 13.4, 1.15);
  b.deko('tu_toter_liegt', 15, 14, 1.7), b.flach('tu_spur', 16.2, 13.8, 2.6, 2.8);
  b.bild('tu_gewichtswarnung', 'W', 4, 11, 1.5, 1.6), b.schein(5.2, 2, 11, 3.6, [0.7, 0.5, 0.2]);
  for (const [x, n] of [[8, 11], [19, 13.4], [29, 9.6]]) b.haengt('tu_korblampe', x, n, 0.6), b.schein(x, 4, n, 7.5, [1.1, 0.74, 0.33]);
  for (const x of [14, 19.5, 25]) b.schein(x, 2, 5, 4.6, [0.2, 0.28, 0.75]);
  b.raster(KALT, 5, 5, 34, 16, { dx: 7, dz: 6, seed: 7, k: 1.5 });
  b.bild('tu_exit', 'O', 34, 10, 2.5, 1);
  b.funde.push({ x: 33.4, z: 4.7, kind: 'mun', cal: 'rakete', zahl: 5 }, { x: 4.7, z: 15.4, kind: 'mun', cal: 'gurt', zahl: 120 });

  const oben = b.aufzug(KABINE, 36, 8, 'W');
  b.spiegel(18, 20, 42, 35, 0.5, { sky: true });
  b.spiegel(4, 18, 16, 35, 0.5);
  b.spiegel(4, 4, 34, 16, 0.5, { sky: true });
  // ---- Aufgaben und Abzweige
  b.auftrag(2, 'durchhalten');
  geisel(b, z[8], 'segen', 'b', 'imp', 4);
  bewacht(b, z[8]), bewacht(b, z[3]);
  for (const i of [6, 2]) b.alarm.push(mitte(b, z[i]));
  // ---- Hinterhalte
  b.hinterhalt('decke', 22, 13, [['leaper', 6]], 2);
  // ---- Der Jäger: Er sieht nicht, wohin er rennt
  b.jaeger({ type: 'brute', name: 'THE FOREMAN', tip: 'HE CANNOT STOP - LET HIM RUN INTO THE SHAFT', x: 6.5, z: 42.5, hp: 300, lohn: 'kern' });
  // ---- Sprinkler (erst jetzt: Ihre Köpfe suchen sich freie Wand)
  for (const [x, n] of [[4, 23], [16, 29], [9, 35]]) schaltkasten(b, x, n);
  b.sprinkler(4, 18, 16, 35);
  return b.def({
    id: 'turm-winden',
    name: 'THE MACHINE ROOM',
    where: 'ON FLOOR 36',
    theme: innen([0.05, 0.04, 0.034], [0.19, 0.172, 0.16], 0.011, { a: [0.34, 0.26, 0.16], b: [0.2, 0.3, 0.42], k: 0.5 }),
    musicKey: 2,
    himmel: 'stadt_dach',
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'THE DRIVE ROOMS', waves: 0, start: { x: 21, z: 46.1, yaw: -0.2 }, altar: unten.altar, back: unten.tor, forth: auf1, tip: 'OUT OF ORDER' },
      { name: 'THE OPEN SHAFTS', waves: 1, start: { x: 27, z: 34.2, yaw: -Math.PI / 2 + 0.14 }, altar: altar1, back: auf1, forth: auf2, tip: 'PUSH THEM IN' },
      { name: 'THE COUNTERWEIGHTS', waves: 1, start: { x: 15.2, z: 28, yaw: Math.PI }, altar: altar2, back: auf2, forth: auf3, tip: 'LOOK UP WHEN THE CHAIN RATTLES' },
      { name: 'THE GREAT WHEELS', waves: 1, start: { x: 9, z: 15.3, yaw: -Math.PI / 2 + 0.7 }, altar: altar3, back: auf3, forth: oben.tor },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor },
    ],
    turm: {
      label: 'FLOOR 36',
      raum: 'winden',
      gas: 4,
      vor: 15,
      wachdienst: [[['rattler', 2], ['imp', 5]], [['leaper', 3]], [['brute', 1]]],
      plaene: [
        { cost: 106, rate: 1.3, room: 0.8, shape: 'steady' },
        { cost: 100, rate: 1.3, room: 0.7, shape: 'surges' },
        { cost: 118, rate: 1.35, room: 0.9, shape: 'swell' },
      ],
      fuersten: [],
      gepaeck: ['flinte', 'uzi', 'uzi', 'doppelflinte', 'dumdum', 'granatwerfer', 'spreng', 'laser', 'superschrot', 'plasmagewehr', 'chaingun', 'raketenwerfer'],
    },
  });
}
