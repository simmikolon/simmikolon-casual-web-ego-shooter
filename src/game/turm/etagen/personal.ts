// FLOOR 06: die Personalabteilung. Creme, Petrol und Senf, Schubladen bis unter die Decke – und in jedem gläsernen Zimmer sitzt noch ein Bewerber.
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau } from '../bau';
import { AKTENBOCK, AKTENSAAL, AKTENSCHRANK, GELBLICHT, GOLDLICHT, innen, KABINE, KALT, KONFERENZ, KUEBEL, LAGERRAUM, PERSONAL, PERSONAL_DUNKEL, PERSONAL_SAAL, PULT, SOFA, STELLWAND, WEISS } from '../stile';
import { aktenkammer, arbeitsplatz, buero, gespraech, koffer, kopierraum, lauert, lehnt, licht, liegt, monitor, pause } from '../zimmer';

export function personal(): ArenaDef {
  const b = new Bau(48, 52);
  const unten = b.aufzug(KABINE, 22, 47, 'N');
  // ---- Die Gänge: 6 × 3
  const z = b.flure({ x: 4, z: 35, cols: 6, rows: 3, rw: 5, rd: 3, seed: 606, mehr: 0.35, auf: 0.16, tueren: 0.5, glas: 0.5, stil: (i) => (i === 4 || i === 12 ? PERSONAL_DUNKEL : PERSONAL) });
  const auf1 = b.tor(11, 34, 12, 34);
  const was = [aktenkammer, buero, gespraech, kopierraum, aktenkammer, gespraech, gespraech, buero, aktenkammer, buero, gespraech, pause, aktenkammer, gespraech, buero, buero, kopierraum, gespraech];
  z.forEach((r, i) => {
    was[i](b, r);
    if (i !== 4 && i !== 12) licht(b, r, [WEISS, GELBLICHT, KALT][i % 3], 0.2, 0.05);
  });
  b.leuchte(KALT, 31, 37, 'zuckt');
  b.bild('tu_etage_6', 'N', 26.3, 43, 1.3, 0.95);
  lauert(b, z, [13, 'grunt', 3], [17, 'leaper', 2], [12, 'skull', 3], [8, 'grunt', 2], [4, 'spitter', 2], [6, 'leaper', 2], [2, 'grunt', 3]);
  liegt(b, z, [17, { kind: 'mun', cal: 'schrot', zahl: 12 }], [12, { kind: 'heart' }], [4, { kind: 'mun', cal: 'neun', zahl: 80 }], [0, { kind: 'mun', cal: 'schrot', zahl: 10 }]);

  // ---- Der Wartesaal: Bitte eine Nummer ziehen. An der Seite drei gläserne Zimmer
  b.raum(PERSONAL_SAAL, 4, 20, 28, 33);
  b.fenster(3, 21, 3, 32);
  const altar1 = koffer(b, 15, 27);
  b.block(PULT, 10, 22, 13, 22), b.block(PULT, 17, 22, 20, 22);
  for (const x of [11, 18.6]) monitor(b, x, 22.5, 'b');
  for (const x of [12.6, 20]) b.deko('tu_stuhl', x, 21.4, 0.66);
  b.bild('tu_aufruf', 'N', 15, 20, 2.1, 2.5);
  b.schein(15, 2.2, 21.2, 5, [0.66, 0.6, 0.36]);
  b.deko('tu_nummern', 15, 23.6, 0.72);
  for (const [x, n] of [[7, 24], [21, 25], [7, 30], [20, 30]]) {
    b.stell(SOFA, x, n, x + 2, n);
    if (n === 30) b.deko(x === 7 ? 'tu_toter' : 'tu_toter_wache', x + 1.6, n + 0.5, 0.95, { y: 0.4 });
  }
  for (const [x, n] of [[4, 20], [4, 33], [28, 20]]) if (b.stell(KUEBEL, x, n)) b.deko('tu_ficus', x + 0.5, n + 0.5, 1.15, { y: 0.45 });
  b.deko('tu_garderobe', 24.6, 21, 1.2);
  b.deko('tu_toter_liegt', 23.4, 28.4, 1.7);
  b.flach('tu_spur', 22.2, 28.8, 2.4, 0.3);
  b.flach('tu_papier', 11.6, 25, 1.7, 0.6);
  b.raster(WEISS, 5, 21, 28, 33, { dx: 5, dz: 5, defekt: 0.16, aus: 0.08, seed: 6 });
  for (const n of [22, 26, 30]) b.schein(4.6, 1.8, n, 4, [0.16, 0.2, 0.6]);
  for (const [i, n] of [20, 25, 30].entries()) {
    const t = Math.min(33, n + 3);
    b.raum(PERSONAL, 30, n, 38, t);
    b.glaswand(PERSONAL, 29, n, 29, t);
    b.tuer(29, n + 1, 29, n + 2);
    b.stell(KONFERENZ, 33, n + 1, 35, n + 2);
    b.deko('tu_bewerber', 36.5, n + 1.8, 0.98);
    b.deko('tu_stuhl', 32.3, n + 2, 0.66);
    b.leuchte([GOLDLICHT, KALT, GOLDLICHT][i], 34, n + 1, i === 1 ? 'defekt' : undefined, 0.8);
  }
  b.glaswand(PERSONAL, 30, 24, 38, 24);
  b.glaswand(PERSONAL, 30, 29, 38, 29);
  b.fenster(39, 21, 39, 32);
  b.funde.push({ x: 37.6, z: 20.6, kind: 'mun', cal: 'neun', zahl: 60 }, { x: 31, z: 27.5, kind: 'heart' });

  // ---- Die Personalakten: Von jedem, der je hier gearbeitet hat, ist etwas da
  const auf2 = b.tor(8, 19, 9, 19);
  b.raum(AKTENSAAL, 4, 4, 18, 18);
  const altar2 = koffer(b, 11, 11);
  for (const n of [7, 15]) for (const [x0, x1] of [[5, n === 15 ? 6 : 8], [13, 17]]) b.stell(AKTENSCHRANK, x0, n, x1, n);
  for (const [x, n] of [[6, 10], [6, 11], [6, 12]]) b.stell(AKTENBOCK, x, n);
  b.deko('tu_aktenberg', 14.4, 13, 1.3);
  b.deko('tu_aktenberg', 8.4, 5.4, 1.3);
  b.haengt('tu_erhaengt', 14.6, 8.8, 0.85);
  b.flach('tu_papier', 9, 13.4, 1.8, 2.2);
  b.flach('tu_papier', 13, 9, 1.8, 0.4);
  lehnt(b, 'W', 4, 9.5, 'tu_toter_hut');
  b.raster(GELBLICHT, 5, 5, 18, 18, { dx: 5, dz: 5, defekt: 0.3, seed: 2 });
  b.leuchte(KALT, 11, 8, 'zuckt');

  // ---- Der Schulungsraum: Reihen von Stühlen vor dem Organigramm des Hauses
  const auf3 = b.tor(19, 11, 19, 12);
  b.raum(PERSONAL_SAAL, 20, 4, 40, 18);
  b.tafel(27, 3, 33, 3, (k) => (k === 1 ? T.TU_HR_TAFEL1 : k === 2 ? T.TU_HR_TAFEL0 : undefined));
  b.schein(30.5, 2.4, 5.8, 6, [0.5, 0.5, 0.42]), b.schein(23, 2.6, 5.2, 4.4, [0.66, 0.44, 0.16]);
  b.bild('tu_willkommen', 'N', 23, 4, 2.6, 4.2);
  b.fenster(35, 3, 40, 3);
  b.block(PULT, 30, 6);
  b.deko('tu_erhaengt', 30.5, 7.6, 0.85, { y: 3.5, hang: true });
  const altar3 = koffer(b, 31, 11);
  for (const n of [14.5, 16.5]) for (let x = 24.5; x < 37; x += 1.5) {
    if (Math.abs(x - 30.5) < 1) continue;
    const r = (x * 7 + n * 3) % 5;
    b.deko(r < 1 ? 'tu_bewerber' : r < 2 ? 'tu_stuhl_um' : 'tu_stuhl', x, n, r < 1 ? 0.98 : r < 2 ? 0.95 : 0.66);
  }
  for (const n of [7, 14]) b.stell(STELLWAND, 22, n, 22, n + 2);
  arbeitsplatz(b, 38, 8, true);
  b.deko('tu_garderobe', 39.4, 17.4, 1.2);
  b.raster(WEISS, 21, 6, 40, 18, { dx: 5, dz: 5, defekt: 0.2, aus: 0.1, seed: 8, k: 0.9 });
  b.raster(GOLDLICHT, 27, 8, 34, 16, { dx: 7, dz: 7, seed: 9, k: 0.7 });
  b.deko('tu_toter_liegt', 25.6, 10.6, 1.7);
  b.flach('tu_spur', 27, 10.8, 2.6, 0);
  b.bild('tu_exit', 'O', 40, 9.8, 2.5, 1);
  b.funde.push({ x: 39.5, z: 5.4, kind: 'mun', cal: 'schrot', zahl: 12 });

  const oben = b.aufzug(KABINE, 42, 10, 'W');
  b.spiegel(20, 4, 40, 18, 0.16);
  b.spiegel(4, 20, 28, 33, 0.14);
  // ---- Aufgaben und Abzweige
  b.auftrag(0, 'halten', [10, 27.5]);
  b.lagerraum(2, LAGERRAUM, [42, 4, 45, 6], [41, 5, 41, 6], { kern: true }, 3.5);
  // ---- Hinterhalte
  b.falscherAufzug(KABINE, 'S', 13, 46, [['grunt', 2], ['spitter', 1]]);
  b.hinterhalt('decke', 15, 13, [['leaper', 3]], 1);
  return b.def({
    id: 'turm-personal',
    name: 'HUMAN RESOURCES',
    where: 'ON FLOOR 06',
    theme: innen([0.05, 0.055, 0.05], [0.165, 0.17, 0.155], 0.016),
    musicKey: 4,
    himmel: 'stadt_08',
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'THE INTERVIEWS', waves: 0, start: { x: 24, z: 44.5, yaw: -0.25 }, altar: unten.altar, back: unten.tor, forth: auf1 },
      { name: 'THE WAITING ROOM', waves: 1, start: { x: 12, z: 32.4, yaw: -Math.PI / 2 }, altar: altar1, back: auf1, forth: auf2, tip: 'PLEASE TAKE A NUMBER' },
      { name: 'PERSONNEL FILES', waves: 1, start: { x: 9, z: 17.4, yaw: -Math.PI / 2 }, altar: altar2, back: auf2, forth: auf3 },
      { name: 'ORIENTATION', waves: 1, start: { x: 21.5, z: 12, yaw: 0 }, altar: altar3, back: auf3, forth: oben.tor, tip: 'WELCOME ABOARD' },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor },
    ],
    turm: {
      label: 'FLOOR 06',
      raum: 'buero',
      gas: 3,
      vor: 3,
      plaene: [
        { cost: 40, rate: 0.75, room: 0.55, shape: 'steady' },
        { cost: 36, rate: 0.7, room: 0.45, shape: 'surges' },
        { cost: 46, rate: 0.8, room: 0.6, shape: 'swell' },
      ],
      fuersten: [],
      gepaeck: ['flinte', 'uzi'],
    },
  });
}
