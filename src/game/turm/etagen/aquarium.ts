// FLOOR 19: das Aquarium. Mr Corvin hat sich das Meer in den Turm holen lassen. Hinter den Scheiben liegt keine Stadt mehr, sondern Tiefsee
// (gfx/himmel/tiefsee.ts), und darin schwimmt etwas um das Stockwerk herum. Die Schaubecken platzen, und das Wasser reißt mit, was davorsteht.
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau, type Zimmer } from '../bau';
import { am, BLAU, innen, KABINE, KALT, RIFF, RIFF_HOCH, SAEULE, TIEFE, TIEFE_BECKEN, TIEFE_DUNKEL, TIEFE_DUNST, TIEFE_HALLE, TIEFE_PFOSTEN, TUERKIS, VIOLETT } from '../stile';
import { becken, bewacht, geisel, koffer, lauert, lehnt, liegt, mitte, toter } from '../zimmer';

/** Ein Stück Tunnel: Riff, ein Becken, oder es steht einer in seinem Anzug da */
function tunnel(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1, i } = r;
  if (i % 4 === 1) becken(b, x0 + 2 + Math.floor(rng() * 3), rng() < 0.5 ? z0 : z1);
  else if (i % 4 === 2) b.deko('tu_taucher', x1 + 0.3, z0 + 0.6, 1.15), b.schein(x1, 1.3, z0 + 1, 3, [0.5, 0.34, 0.12]);
  else b.stell(RIFF, rng() < 0.5 ? x0 : x1, z1);
  b.leuchte(i % 3 ? TUERKIS : BLAU, x0 + 3, z0 + 1, rng() < 0.25 ? 'defekt' : undefined, 0.85);
  toter(b, r, 0.25);
}
/** Eine Qualle. Sie schwimmt, aber nicht im Wasser */
function qualle(b: Bau, x: number, z: number, y: number, w = 1.2): void {
  b.deko('tu_qualle', x, z, w, { y, frames: 4, rate: 2.2 });
  b.glimmt(x, y + 1.1, z, 4.6, am(x, z) < 0.5 ? [0.5, 0.36, 1.3] : [0.2, 0.7, 1.2], 'atmet', am(z, x));
}

export function aquarium(): ArenaDef {
  const b = new Bau(54, 58);
  // (außen ist der Turm hier ein Riff)
  b.fassade = (k, x, n) => (am(x, n, k) < 0.45 ? T.TU_AQ_RIFF : T.TU_AQ_WAND1);
  const unten = b.aufzug(KABINE, 24, 53, 'N');
  // ---- Die Tunnel: 5 × 3
  const z = b.flure({ x: 7, z: 41, cols: 5, rows: 3, rw: 7, rd: 3, seed: 1905, mehr: 0.4, auf: 0.16, tueren: 0.3, glas: 0.45, stil: (i) => (i === 3 ? TIEFE_DUNKEL : TIEFE) });
  const auf1 = b.tor(24, 40, 25, 40);
  z.forEach((r) => tunnel(b, r));
  b.fenster(6, 41, 6, 51);
  b.fenster(46, 41, 46, 51);
  b.fenster(7, 52, 20, 52);
  b.fenster(31, 52, 45, 52);
  b.bild('tu_etage_19', 'S', 23, 51, 1.3, 0.95);
  lauert(b, z, [11, 'leaper', 3], [13, 'toad', 2], [14, 'spitter', 3], [10, 'bloater', 2], [5, 'toad', 2], [3, 'wraith', 3], [0, 'leaper', 5], [9, 'flayer', 1]);
  liegt(b, z, [14, { kind: 'mun', cal: 'granate', zahl: 5 }], [10, { kind: 'heart' }], [0, { kind: 'mun', cal: 'schrot', zahl: 16 }], [4, { kind: 'mun', cal: 'dumdum', zahl: 16 }], [3, { kind: 'ward' }]);

  // ---- Die Halle: der Wal
  b.raum(TIEFE_HALLE, 12, 22, 40, 39);
  b.fenster(11, 23, 11, 38);
  b.fenster(41, 23, 41, 38);
  for (const [x0, x1] of [[16, 19], [33, 36]]) {
    b.raum(TIEFE_BECKEN, x0, 27, x1, 34);
    for (const n of [28.6, 32.4]) b.schein((x0 + x1 + 1) / 2, 0.2, n, 5.4, [0.06, 0.62, 0.8]);
    b.deko('tu_treibt', x0 + 2, 31.4, 1.9, { flat: true, y: -0.17, rot: x0 });
  }
  const altar1 = koffer(b, 26, 31);
  b.haengt('tu_wal', 26, 28.6, 12);
  for (const x of [21, 26, 31]) b.schein(x, 3.2, 28.6, 6.4, [0.16, 0.42, 0.5]);
  for (const [x, n] of [[14, 24], [38, 24], [14, 37], [38, 37]]) becken(b, x, n, 1.2);
  for (const [x, n] of [[22, 25], [29, 36]]) b.stell(RIFF, x, n, x + 1, n);
  b.raster(TUERKIS, 14, 23, 39, 38, { dx: 8, dz: 7, seed: 4, defekt: 0.15, k: 0.9 });
  b.raster(KALT, 22, 25, 31, 37, { dx: 4, dz: 6, seed: 5, k: 0.7 });
  b.bild('tu_tiefe', 'N', 17, 22, 3.1, 4.4);
  b.schein(17, 3, 23.4, 6, [0.16, 0.66, 0.9]);
  b.deko('tu_taucher', 20.4, 22.6, 1.3);
  lehnt(b, 'N', 35, 22, 'tu_toter_wache');
  b.deko('tu_toter_liegt', 27.6, 35, 1.7);
  b.flach('tu_spur', 26, 35.4, 2.6, 0.4);

  // ---- Die Quallen: Es ist kein Wasser mehr im Saal. Es stört sie nicht
  const auf2 = b.tor(16, 21, 17, 21);
  b.raum({ ...TIEFE, h: 4, dark: false }, 7, 6, 22, 20);
  b.fenster(6, 7, 6, 19);
  b.fenster(8, 5, 21, 5);
  const altar2 = koffer(b, 15, 13);
  for (const [x, n] of [[10, 9], [19, 9], [10, 17], [19, 17]]) becken(b, x, n);
  for (const [x, n, y, w] of [[12.4, 10.6, 1.5, 1.3], [17.6, 15.8, 1.2, 1.1], [18.4, 11.6, 1.7, 1.4], [11.2, 14.8, 1.1, 1], [15, 8.2, 1.4, 1.2], [8.4, 12, 1.5, 1.1]]) qualle(b, x, n, y, w);
  for (const [x, n] of [[8, 7], [21, 19], [8, 19]]) b.leuchte(VIOLETT, x, n, undefined, 1.1);
  b.leuchte(BLAU, 15, 11), b.leuchte(BLAU, 14, 16);
  lehnt(b, 'O', 22, 15.4, 'tu_toter_hut');
  b.funde.push({ x: 8, z: 15.6, kind: 'mun', cal: 'neun', zahl: 110 });

  // ---- Die Fütterung: das größte Fenster, und am Ende des Saals das große Becken. Der Wärter ist hineingefallen und nicht ertrunken
  const auf3 = b.tor(23, 12, 23, 13);
  b.raum(TIEFE_HALLE, 24, 5, 47, 20);
  b.raum(TIEFE_DUNST, 40, 10, 45, 15);
  b.grossbecken(TIEFE_HALLE, TIEFE_PFOSTEN, 41, 11, 44, 14, 'FEEDING TIME IS OVER');
  b.fenster(25, 4, 47, 4);
  b.fenster(48, 6, 48, 19);
  const altar3 = koffer(b, 36, 13);
  for (const [x, n] of [[27, 7], [27, 17], [44, 8], [32, 18]]) b.stell(RIFF_HOCH, x, n, x + 1, n);
  for (const [x, n] of [[31, 9], [40, 8], [30, 16], [40, 17]]) b.stell(RIFF, x, n, x + 1, n);
  for (const [x, n] of [[25, 20], [37, 20], [47, 14]]) becken(b, x, n, 1.2);
  for (const x of [34, 39]) b.block(SAEULE, x, 6);
  for (const [x, n] of [[33, 5.6], [38.4, 19.4], [28.4, 9]]) b.deko('tu_taucher', x, n, 1.3);
  b.raster(TUERKIS, 26, 6, 46, 19, { dx: 5, dz: 5, seed: 6, k: 1.05, defekt: 0.15 });
  b.leuchte(VIOLETT, 30, 13), b.leuchte(VIOLETT, 38, 13);
  qualle(b, 45.6, 11.4, 2.6, 1.5), qualle(b, 29.6, 10.4, 2.8, 1.3);
  for (const [x, n] of [[35.4, 9.4], [39.6, 15.6]]) b.haengt('tu_haken', x, n, 0.7);
  b.haengt('tu_erhaengt', 32.4, 13, 0.85);
  b.deko('tu_toter_liegt', 38.8, 8, 1.7);
  b.flach('tu_spur', 38, 7, 2.8, 1.5);
  b.funde.push({ x: 26, z: 18.6, kind: 'heart' }, { x: 46.4, z: 6.6, kind: 'mun', cal: 'super', zahl: 10 });

  const oben = b.aufzug(KABINE, 43, 22, 'N');
  b.spiegel(12, 22, 40, 39, 0.7, { sky: true });
  b.spiegel(16, 27, 19, 34, 0.9, { y: -0.2, sky: true });
  b.spiegel(33, 27, 36, 34, 0.9, { y: -0.2, sky: true });
  b.spiegel(7, 6, 22, 20, 0.8, { sky: true });
  b.spiegel(24, 5, 47, 20, 0.75, { sky: true });
  // ---- Aufgaben und Abzweige
  b.auftrag(0, 'halten', [33, 33.5]);
  geisel(b, z[7], 'kern', 'b', 'spitter', 2);
  bewacht(b, z[7]), bewacht(b, z[2]);
  for (const i of [6, 8]) b.alarm.push(mitte(b, z[i]));
  return b.def({
    id: 'turm-aquarium',
    name: 'THE AQUARIUM',
    where: 'ON FLOOR 19',
    theme: innen([0.012, 0.045, 0.07], [0.14, 0.21, 0.26], 0.016, { a: [0.1, 0.42, 0.55], b: [0.3, 0.24, 0.7], k: 0.26 }),
    himmel: 'tiefsee',
    durchblick: true,
    musicKey: 1,
    boss: 'THE KEEPER',
    bossKind: 'mist',
    // (mit dem Wärter kommt die Flut)
    flut: { name: 'THE TIDE COMES IN', weit: 26, pause: 42 },
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'THE TUNNELS', waves: 0, start: { x: 26, z: 50.5, yaw: -Math.PI / 2 }, altar: unten.altar, back: unten.tor, forth: auf1, tip: 'THAT IS NOT THE CITY OUT THERE' },
      { name: 'THE WHALE HALL', waves: 1, start: { x: 25, z: 38.4, yaw: -Math.PI / 2 }, altar: altar1, back: auf1, forth: auf2, tip: 'THE TANKS WILL NOT HOLD' },
      { name: 'THE JELLYFISH', waves: 1, start: { x: 17, z: 19.4, yaw: -Math.PI / 2 }, altar: altar2, back: auf2, forth: auf3, tip: 'THEY DO NOT NEED THE WATER' },
      { name: 'FEEDING TIME', waves: 1, start: { x: 25.4, z: 13, yaw: 0 }, altar: altar3, back: auf3, forth: oben.tor, tip: 'DO NOT WAVE AT THE BIG TANK', boss: 'THE KEEPER', bossKind: 'mist' },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor },
    ],
    turm: {
      label: 'FLOOR 19',
      raum: 'tiefsee',
      gas: 3,
      vor: 8,
      wachdienst: [[['toad', 1], ['leaper', 1]], [['bloater', 2], ['skull', 3]]],
      plaene: [
        { cost: 62, rate: 1, room: 0.7, shape: 'steady' },
        { cost: 54, rate: 0.95, room: 0.55, shape: 'surges' },
        { cost: 54, rate: 1, room: 0.6, shape: 'steady' },
      ],
      fuersten: [2],
      gepaeck: ['flinte', 'uzi', 'uzi', 'doppelflinte', 'dumdum', 'granatwerfer', 'spreng'],
    },
  });
}
