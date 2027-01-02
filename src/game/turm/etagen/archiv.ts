// FLOOR 13: eine Etage, die in keinem Plan steht. Gelbe Tapete, gelber Teppich, ein Zimmer wie das andere, und das Licht summt. Dahinter
// das Archiv, in dem es ganz ausgeht – und wer es führt.
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau, type Moebel } from '../bau';
import { am, ARCHIV, ARCHIV_DUNKEL, BUECHER, GELB, GELB_DUNKEL, GELB_DUNST, GELBLICHT, innen, KABINE, KALT, KARTON, KARTON2, REGAL, TISCH, WEISS } from '../stile';
import { buero, geisel, koffer, kopierraum, lager, lauert, lehnt, licht, liegt, monitor, toter } from '../zimmer';

const PFEILER: Moebel = { h: 8, seite: T.BU_TAPETE1, hoch: (k) => (k === 0 ? T.BU_TAPETE0 : T.BU_TAPETE1) };

export function archiv(): ArenaDef {
  const b = new Bau(49, 58);
  const unten = b.aufzug(KABINE, 22, 53, 'N');
  // ---- Der Irrgarten: 7 × 3 gelbe Zimmer, die meisten leer
  const z = b.flure({ x: 4, z: 38, cols: 7, rows: 3, rw: 5, rd: 4, seed: 1313, mehr: 0.4, auf: 0.3, stil: (i) => (i === 1 || i === 8 || i === 12 ? GELB_DUNKEL : i % 4 === 3 ? GELB_DUNST : GELB) });
  const auf1 = b.tor(11, 37, 12, 37);
  z.forEach((r, i) => {
    if (i === 1 || i === 8 || i === 12) return toter(b, r, 0.9);
    licht(b, r, GELBLICHT, 0.3, 0.1);
    // (leer ist hier schlimmer als voll)
    if (i % 5 === 0) lager(b, r);
    else if (i % 7 === 2) buero(b, r);
    else if (i === 20) kopierraum(b, r);
    else toter(b, r, 0.3);
  });
  for (const i of [6, 10, 15]) b.stell(PFEILER, z[i].x0 + 2, z[i].z0 + 1);
  b.bild('tu_etage_13', 'N', 26.2, 48, 1.2, 0.95);
  b.bild('tu_raus', 'S', 31, 46, 1, 2.1);
  lauert(b, z, [16, 'grunt', 3], [19, 'leaper', 2], [12, 'wraith', 2], [9, 'skull', 3], [13, 'brute', 1], [8, 'leaper', 3], [3, 'grunt', 4], [1, 'wraith', 2], [4, 'spitter', 2]);
  liegt(b, z, [13, { kind: 'mun', cal: 'schrot', zahl: 12 }], [20, { kind: 'mun', cal: 'neun', zahl: 80 }], [14, { kind: 'heart' }], [5, { kind: 'waffe', waffe: 'dumdum' }], [8, { kind: 'mun', cal: 'schrot', zahl: 14 }]);

  // ---- Die gelbe Halle
  b.raum({ ...GELB, h: 3.5 }, 4, 23, 23, 36);
  for (const x of [7, 12, 17, 21]) for (const n of [25, 33]) b.block(PFEILER, x, n);
  const altar1 = koffer(b, 14, 30);
  b.raster(GELBLICHT, 5, 23, 23, 36, { dx: 4, dz: 4, defekt: 0.25, aus: 0.12, seed: 5 });
  b.deko('tu_stuhl', 5.6, 24.6, 0.66);
  b.haengt('tu_erhaengt', 9.6, 28.4, 0.85);
  b.haengt('tu_erhaengt', 19.4, 31.6, 0.85);
  b.deko('tu_toter_liegt', 18.6, 27.4, 1.7);
  b.flach('tu_spur', 17.4, 28, 2.4, 0.4);
  b.flach('tu_papier', 8, 31.6, 1.8, 1.4);
  lehnt(b, 'W', 4, 30.5);
  b.bild('tu_hoho', 'W', 4, 27.6, 1.1, 2.4);

  // ---- Das Archiv: Regalreihen im Dunkeln
  const auf2 = b.tor(24, 29, 24, 30);
  b.raum(ARCHIV_DUNKEL, 25, 21, 43, 36);
  b.raum(ARCHIV, 25, 27, 28, 32);
  for (const x of [27, 30, 38, 41]) for (const [n0, n1] of [[22, 25], [33, 35]]) for (let n = n0; n <= n1; n++) b.block(REGAL, x, n);
  for (const x of [30, 31, 37, 38]) b.stell(am(x, 1) < 0.5 ? KARTON : KARTON2, x, 27);
  const altar2 = koffer(b, 35, 30);
  b.leuchte(WEISS, 26, 29);
  b.leuchte(GELBLICHT, 34, 23, 'zuckt');
  b.leuchte(WEISS, 40, 31, 'zuckt');
  b.leuchte(GELBLICHT, 32, 33, 'defekt', 0.8);
  b.bild('tu_archiv', 'O', 43, 29, 2.4, 2.4);
  b.glimmt(42.6, 2.4, 29, 4, [0.9, 0.68, 0.2], 'defekt', 0.4);
  b.haengt('tu_kabel', 36.5, 25, 0.62);
  b.deko('tu_toter_liegt', 33.4, 26, 1.7);
  lehnt(b, 'O', 43, 33.5, 'tu_toter_hut');
  b.flach('tu_papier', 29.5, 31, 1.8, 2);

  // ---- Tiefer: 4 × 2 Kammern, kein Licht mehr bis auf eines
  const auf3 = b.tor(40, 20, 41, 20);
  const k = b.flure({ x: 25, z: 11, cols: 4, rows: 2, rw: 4, rd: 4, seed: 77, mehr: 0.3, auf: 0.15, tueren: 0.3, stil: (i) => (i === 0 || i === 7 ? GELB : i % 3 === 0 ? ARCHIV_DUNKEL : GELB_DUNKEL) });
  k.forEach((r, i) => (i % 3 === 0 ? lager(b, r) : toter(b, r, 0.6)));
  licht(b, k[0], GELBLICHT, 1, 0);
  licht(b, k[7], GELBLICHT, 1, 0);
  b.leuchte(WEISS, 36, 13, 'zuckt');
  lauert(b, k, [6, 'wraith', 2], [5, 'leaper', 3], [2, 'ringer', 1], [1, 'skull', 4]);
  liegt(b, k, [3, { kind: 'waffe', waffe: 'doppelflinte' }], [4, { kind: 'heart' }], [2, { kind: 'mun', cal: 'schrot', zahl: 16 }]);

  // ---- Der Lesesaal: hier sitzt der Archivar
  const auf4 = b.tor(24, 12, 24, 13);
  b.raum({ ...ARCHIV, h: 5, boden: (x, n) => (am(x, n) < 0.4 ? T.BU_BETON_NASS : T.BU_GRANIT) }, 4, 5, 23, 20);
  for (const x of [5, 9, 17, 21]) for (const n of [5, 20]) b.stell(BUECHER, x, n, x + 1, n);
  for (const [x, n] of [[7, 8], [19, 8], [7, 16], [19, 16]]) {
    b.stell(TISCH, x, n, x, n + 1);
    b.haengt('tu_haengelampe', x + 0.5, n + 1, 0.8);
    b.schein(x + 0.5, 2, n + 1, 5, [0.3, 0.9, 0.55]);
  }
  monitor(b, 7.5, 9, 'b', false);
  const altar3 = koffer(b, 14, 13);
  b.haengt('tu_leuchter', 14, 13, 3);
  b.schein(14, 3.6, 13, 12, [1, 0.78, 0.42]);
  for (const [x, n] of [[9, 12], [19, 14]]) b.leuchte(GELBLICHT, x, n, 'defekt');
  for (const x of [5, 22]) b.leuchte(KALT, x, 13, 'defekt', 0.7);
  b.haengt('tu_erhaengt', 10.5, 7.4, 0.85);
  b.haengt('tu_erhaengt', 17.6, 18.2, 0.85);
  lehnt(b, 'W', 4, 11);
  b.flach('tu_papier', 11, 16, 1.9, 1);
  b.flach('tu_papier', 17, 9.4, 1.9, 4);
  b.bild('tu_exit', 'N', 17.5, 5, 2.3, 1);
  b.schein(17.5, 2.4, 5.6, 2.6, [0.1, 0.7, 0.4]);

  const oben = b.aufzug(KABINE, 12, 1, 'S');
  b.spiegel(4, 5, 23, 20, 0.55);
  const dunkel = innen([0.03, 0.03, 0.022], [0.12, 0.115, 0.09], 0.03);
  // ---- Aufgaben und Abzweige
  b.auftrag(0, 'halten', [9.5, 28.5]);
  geisel(b, z[10], 'leben', 'a', 'grunt', 3);
  // ---- Hinterhalte
  b.hinterhalt('decke', 18, 40, [['leaper', 4]]);
  b.falscherAufzug(KABINE, 'N', 33, 10, [['grunt', 3], ['spitter', 1]]);
  return b.def({
    id: 'turm-archiv',
    name: 'THE ARCHIVE',
    where: 'ON FLOOR 13',
    theme: innen([0.085, 0.072, 0.025], [0.2, 0.18, 0.11], 0.026, { a: [0.34, 0.28, 0.1], b: [0.2, 0.3, 0.3], k: 0.7 }),
    musicKey: 4,
    boss: 'THE ARCHIVIST',
    bossKind: 'bone',
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor, himmel: null },
      { name: 'THIS FLOOR IS NOT ON THE PLAN', waves: 0, start: { x: 24, z: 50.5, yaw: -Math.PI / 2 }, altar: unten.altar, back: unten.tor, forth: auf1, himmel: null, tip: 'FIND THE WAY THROUGH' },
      { name: 'THE YELLOW HALL', waves: 1, start: { x: 12, z: 35.4, yaw: -Math.PI / 2 }, altar: altar1, back: auf1, forth: auf2, himmel: null },
      { name: 'THE STACKS', waves: 1, start: { x: 26.6, z: 30, yaw: 0 }, altar: altar2, back: auf2, forth: auf3, himmel: null, theme: dunkel },
      { name: 'DEEPER', waves: 0, start: { x: 41, z: 18, yaw: -Math.PI / 2 }, altar: unten.altar, back: auf3, forth: auf4, himmel: null, theme: dunkel, tip: 'NO LIGHT FROM HERE' },
      { name: 'THE READING ROOM', waves: 1, start: { x: 22, z: 13, yaw: Math.PI }, altar: altar3, back: auf4, forth: oben.tor, himmel: null, tip: 'THE ARCHIVIST IS EXPECTING YOU', boss: 'THE ARCHIVIST', bossKind: 'bone' },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor, himmel: null },
    ],
    turm: {
      label: 'FLOOR 13',
      raum: 'archiv',
      gas: 4,
      vor: 6,
      plaene: [
        { cost: 48, rate: 0.85, room: 0.6, shape: 'swell' },
        { cost: 56, rate: 0.9, room: 0.65, shape: 'surges' },
        { cost: 46, rate: 0.7, room: 0.55, shape: 'steady' },
      ],
      fuersten: [2],
      gepaeck: ['flinte', 'uzi', 'uzi'],
    },
  });
}
