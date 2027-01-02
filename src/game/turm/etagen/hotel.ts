// FLOOR 11: das Hotel. Flure, die sich gleichen, hinter jeder dritten Tür steht jemand; ein Ballsaal, in dem an Drähten getanzt wird; eine Suite und
// ein Speisesaal, in dem noch gedeckt ist. Die Kronleuchter hängen nicht so fest, wie sie aussehen (faellt.ts).
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau, type Zimmer } from '../bau';
import { BALLSAAL, BETT, GOLDLICHT, HOTEL, HOTEL_DUNKEL, innen, KABINE, KOPFKISSEN, KUEBEL, LAGERRAUM, PINK, SAALSAEULE, SALON, SOFA, SPOT, TAFEL, TUERKIS } from '../stile';
import { koffer, lauert, lehnt, liegt, toter } from '../zimmer';

/** Ein Stück Flur: ein Licht, und was die Gäste stehen ließen */
function flur(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, i } = r;
  const w = rng();
  b.leuchte(i % 7 === 3 ? TUERKIS : GOLDLICHT, x0 + 2 + (i % 2), z0, w < 0.16 ? 'defekt' : w < 0.24 ? 'zuckt' : undefined, 0.72);
  if (i % 5 === 1) b.deko('tu_gepaeck', x1 + 0.3, z0 + 0.6, 1.25);
  if (i % 6 === 4) b.flach('tu_spur', x0 + 2 + rng() * 2, z0 + 1, 2.2, rng() * 0.5);
  toter(b, r, 0.22);
}
/** Doppelbett, das Kopfende im Norden; daneben brennt noch eine Lampe */
function bett(b: Bau, x: number, z: number): void {
  b.block(KOPFKISSEN, x, z, x + 1, z);
  b.block(BETT, x, z + 1, x + 1, z + 2);
  b.deko('tu_nachtlicht', x + 2.4, z + 0.4, 0.62);
  b.schein(x + 2.4, 1, z + 0.6, 3.6, [0.95, 0.56, 0.22]);
}

export function hotel(): ArenaDef {
  const b = new Bau(50, 56);
  const unten = b.aufzug(KABINE, 22, 51, 'N');
  // ---- Die Flure: 6 × 5, jeder nur zwei Schritt breit
  const z = b.flure({ x: 4, z: 36, cols: 6, rows: 5, rw: 6, rd: 2, seed: 1111, mehr: 0.34, auf: 0.1, stil: (i) => (i === 7 || i === 16 ? HOTEL_DUNKEL : HOTEL) });
  const auf1 = b.tor(25, 35, 26, 35);
  z.forEach((r) => flur(b, r));
  b.bild('tu_etage_11', 'S', 21.4, 49, 1.3, 0.95);
  lauert(b, z, [26, 'grunt', 3], [22, 'marauder', 1], [29, 'leaper', 3], [19, 'skull', 5], [14, 'rattler', 2], [12, 'spitter', 2], [6, 'brute', 1], [10, 'wraith', 2], [0, 'grunt', 4], [3, 'imp', 3]);
  liegt(b, z, [24, { kind: 'mun', cal: 'schrot', zahl: 14 }], [17, { kind: 'heart' }], [12, { kind: 'mun', cal: 'neun', zahl: 90 }], [0, { kind: 'ward' }], [5, { kind: 'mun', cal: 'schrot', zahl: 14 }]);

  // ---- Der Ballsaal: fünf Kronleuchter, und darunter tanzen sie
  b.raum(BALLSAAL, 20, 16, 45, 34);
  b.fenster(46, 17, 46, 33);
  for (const n of [20, 25, 30]) b.schein(44.2, 1.9, n, 5.4, [0.2, 0.26, 0.66]);
  for (const [x, n] of [[24, 19], [40, 19], [22, 31], [41, 31]]) b.block(SAALSAEULE, x, n, x + 1, n);
  const altar1 = koffer(b, 33, 26);
  b.schwer('luester', 33, 23.4, 4.6);
  for (const [x, n] of [[27.5, 21.5], [38.5, 21.5], [27.5, 30], [38.5, 30]]) b.schwer('luester', x, n, 3);
  b.deko('tu_fluegel', 33, 17.3, 3.3);
  b.schein(33, 2.2, 18.6, 5.4, [0.84, 0.56, 0.26]);
  for (const [x, n, w] of [[29.4, 26.6, 2], [36.8, 27.6, 2], [35.6, 20.4, 1.9], [30, 19.6, 1.9], [26.4, 25.4, 2]]) b.haengt('tu_tanzpaar', x, n, w);
  for (const [x, n] of [[21, 24], [21, 27], [43, 23], [43, 27]]) {
    if (!b.stell(TAFEL, x, n, x + 1, n + 1)) continue;
    b.schein(x + 1, 1.1, n + 1, 3, [0.9, 0.5, 0.2]);
  }
  b.raster(PINK, 22, 17, 44, 34, { dx: 11, dz: 8, seed: 2, k: 0.8 });
  b.bild('tu_gemaelde', 'N', 28, 16, 1.2, 1.5);
  b.bild('tu_gemaelde', 'N', 38, 16, 1.2, 1.5);
  lehnt(b, 'S', 29, 34, 'tu_toter_hut');
  b.deko('tu_toter_liegt', 36.4, 32.4, 1.7);
  b.flach('tu_spur', 35, 32, 2.8, 0.3);
  b.flach('tu_scherben', 30.4, 23.4, 1.8);

  // ---- Die Suite: Betten, aus denen keiner mehr aufsteht, hinter Glas das Bad
  const auf2 = b.tor(19, 25, 19, 26);
  b.raum(SALON, 4, 17, 18, 33);
  b.panzerglas(19, 19, 19, 22);
  b.panzerglas(19, 29, 19, 32);
  b.glaswand(SALON, 4, 28, 9, 28);
  b.glaswand(SALON, 10, 29, 10, 33);
  b.block(SAALSAEULE, 10, 28);
  b.tuer(7, 28, 8, 28);
  for (let x = 4; x < 10; x++) for (let n = 29; n < 34; n++) b.boden(T.TU_MOSAIK, x, n);
  b.deko('tu_wanne', 6, 31.4, 2.1);
  b.deko('', 6, 31.6, 1, { emit: 'steam', y: 0.8 });
  b.leuchte(TUERKIS, 6, 31, undefined, 1.2);
  b.leuchte(TUERKIS, 8, 30, 'defekt');
  bett(b, 5, 17), bett(b, 11, 17);
  bett(b, 14, 29);
  const altar2 = koffer(b, 12, 24);
  b.stell(SOFA, 4, 23, 4, 25);
  for (const [x, n] of [[17, 17], [4, 27]]) if (b.stell(KUEBEL, x, n)) b.deko('tu_palme', x + 0.5, n + 0.5, 1.6, { y: 0.45 });
  b.bild('tu_gemaelde', 'N', 9.5, 17, 1.3, 1.1);
  b.leuchte(GOLDLICHT, 9, 22), b.leuchte(GOLDLICHT, 14, 26, 'defekt'), b.leuchte(PINK, 15, 21);
  b.haengt('tu_erhaengt', 9.4, 21.4, 0.85);
  lehnt(b, 'S', 12.5, 33);
  b.funde.push({ x: 5, z: 29.6, kind: 'heart' });

  // ---- Der Speisesaal: lange Tafeln, gedeckt für alle, die nie abgereist sind
  const auf3 = b.tor(8, 16, 9, 16);
  b.raum({ ...SALON, h: 4 }, 4, 4, 35, 15);
  b.fenster(5, 3, 35, 3);
  for (const x of [8, 15, 22, 29]) b.schein(x, 1.9, 4.9, 5, [0.2, 0.26, 0.66]);
  const altar3 = koffer(b, 20, 10);
  for (const [x0, x1] of [[10, 15], [25, 30]]) for (const n of [6, 12]) {
    b.stell(TAFEL, x0, n, x1, n + 1);
    b.schein((x0 + x1 + 1) / 2, 1.1, n + 1, 4, [0.95, 0.52, 0.2]);
    b.deko('tu_toter', x0 + 1.4, n + (n < 8 ? 2.5 : -0.5), 0.95);
    b.deko('tu_stuhl_um', x1 - 1, n + (n < 8 ? 2.6 : -0.6), 1.05);
  }
  for (const x of [12.9, 20, 27.9]) b.schwer('luester', x, 9.6, x === 20 ? 2.8 : 2.4);
  b.bild('tu_keinzimmer', 'S', 22, 15, 2.1, 3);
  b.schein(22, 2.4, 14.4, 5, [0.9, 0.56, 0.18]);
  b.raster(SPOT, 5, 5, 34, 15, { dx: 7, dz: 4, seed: 8, k: 0.6, defekt: 0.15 });
  for (const [x, n] of [[4, 4], [35, 4], [35, 15], [17, 15]]) if (b.stell(KUEBEL, x, n)) b.deko('tu_ficus', x + 0.5, n + 0.5, 1.3, { y: 0.45 });
  b.haengt('tu_erhaengt', 23.4, 7, 0.85);
  b.funde.push({ x: 5.4, z: 7.6, kind: 'mun', cal: 'neun', zahl: 80 }, { x: 33.6, z: 13.6, kind: 'heart' });

  const oben = b.aufzug(KABINE, 37, 7, 'W');
  b.spiegel(20, 16, 45, 34, 0.9);
  b.spiegel(4, 29, 9, 33, 0.7);
  // ---- Aufgaben und Abzweige
  b.lagerraum(0, LAGERRAUM, [41, 11, 45, 14], [41, 15, 42, 15], { segen: true, waffe: 'spreng' }, 6);
  b.auftrag(2, 'durchhalten');
  b.kamera(5.4, 43, 0, 4.5), b.kamera(40.6, 37, Math.PI, 4.5), b.kamera(11, 17.4, Math.PI / 2, 3.5);
  for (const [x, n] of [[36, 39.5], [10, 46.5], [15, 32]]) b.alarm.push({ x, z: n });
  return b.def({
    id: 'turm-hotel',
    name: 'THE HOTEL',
    where: 'ON FLOOR 11',
    theme: innen([0.035, 0.045, 0.03], [0.17, 0.155, 0.13], 0.016),
    himmel: 'stadt_11',
    musicKey: 2,
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'THE CORRIDORS', waves: 0, start: { x: 21, z: 49, yaw: 0 }, altar: unten.altar, back: unten.tor, forth: auf1, tip: 'DO NOT DISTURB' },
      { name: 'THE BALLROOM', waves: 1, start: { x: 26, z: 33.5, yaw: -1 }, altar: altar1, back: auf1, forth: auf2, tip: 'SHOOT THE CHANDELIERS - NOT FROM BELOW' },
      { name: 'THE HONEYMOON SUITE', waves: 1, start: { x: 17.6, z: 26, yaw: Math.PI }, altar: altar2, back: auf2, forth: auf3 },
      { name: 'THE DINING ROOM', waves: 1, start: { x: 9, z: 14.5, yaw: -Math.PI / 2 }, altar: altar3, back: auf3, forth: oben.tor, tip: 'DINNER IS SERVED. YOU ARE DINNER' },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor },
    ],
    turm: {
      label: 'FLOOR 11',
      raum: 'hotel',
      gas: 2,
      vor: 5,
      wachdienst: [[['wraith', 1], ['grunt', 2]], [['leaper', 1], ['skull', 4]]],
      plaene: [
        { cost: 48, rate: 0.85, room: 0.6, shape: 'surges' },
        { cost: 44, rate: 0.8, room: 0.5, shape: 'steady' },
        { cost: 54, rate: 0.9, room: 0.6, shape: 'swell' },
      ],
      fuersten: [],
      gepaeck: ['flinte', 'uzi', 'uzi'],
    },
  });
}
