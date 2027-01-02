// FLOOR 28: die Kapelle. Der Hausherr hat sie sich selbst geweiht: schwarzer Marmor, Bein und farbiges Glas, auf dem er mit Rabenkopf über seinem
// Turm steht. Unten die Krypta, dann das Schiff mit der Glocke (sie hängt nur noch an einer Kette), die Beichtstühle und die Orgelempore.
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau, type Seite, type Zimmer } from '../bau';
import { BEICHTSTUHL, BLAU, GRABMAL, innen, KABINE, KAPELLE, KAPELLE_NEBEN, KERZENLICHT, KIRCHENBANK, KRYPTA, KRYPTA_DUNKEL, ORGEL, PFEILER, VIOLETT } from '../stile';
import { geisel, kerzen, koffer, lauert, lehnt, liegt, toter } from '../zimmer';

/** Glasfenster, zwei Zellen breit, drei Schritt hoch: (x,z) ist die erste der beiden Mauerzellen. Sein Licht fällt herein */
function glasfenster(b: Bau, seite: Seite, x: number, z: number): void {
  const quer = seite === 'W' || seite === 'O';
  // (von innen gesehen liegt links: im Norden und Osten die kleinere Zelle, im Süden und Westen die größere)
  const vorn = seite === 'N' || seite === 'O';
  b.tafel(x, z, quer ? x : x + 1, quer ? z + 1 : z, (k, X, Z) => (k > 0 && k < 4 ? T.TU_KA_GLAS0 + (3 - k) * 2 + ((quer ? Z - z : X - x) === (vorn ? 0 : 1) ? 0 : 1) : undefined));
  const [a, c] = { N: [0, 1], S: [0, -1], W: [1, 0], O: [-1, 0] }[seite];
  const mx = (quer ? x + 0.5 : x + 1) + a * 1.3,
    mz = (quer ? z + 1 : z + 0.5) + c * 1.3;
  b.schein(mx, 2.5, mz, 5, [0.24, 0.34, 1.1]);
  b.schein(mx + a * 1.6, 0.9, mz + c * 1.6, 3.6, [0.5, 0.2, 0.9]);
}
/** Ein Stück Krypta: Grab, Kerzen, einer, der betet */
function gruft(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1, i } = r;
  if (i % 3 !== 1) {
    const n = rng() < 0.5 ? z0 : z1;
    b.stell(GRABMAL, x0 + 1, n, x0 + 2, n);
  }
  if (i % 2 === 0) kerzen(b, x1 + 0.5, z0 + 0.5, i % 4 === 0);
  else b.leuchte(i % 3 === 0 ? BLAU : VIOLETT, x0 + 3, z0 + 1, i % 5 === 0 ? 'zuckt' : undefined, 0.8);
  if (i % 4 === 3) b.deko('tu_beter', x0 + 0.7, z1 + 0.5, 0.95);
  toter(b, r, 0.2);
}

export function kapelle(): ArenaDef {
  const b = new Bau(52, 60);
  const unten = b.aufzug(KABINE, 23, 55, 'N');
  // ---- Die Krypta: 5 × 3
  const z = b.flure({ x: 8, z: 43, cols: 5, rows: 3, rw: 6, rd: 3, seed: 2828, mehr: 0.45, auf: 0.15, stil: (i) => (i === 4 || i === 8 ? KRYPTA_DUNKEL : KRYPTA) });
  const auf1 = b.tor(24, 42, 25, 42);
  z.forEach((r) => gruft(b, r));
  b.bild('tu_etage_28', 'S', 22, 53, 1.3, 0.95);
  b.schein(22, 1.6, 52.6, 3, [0.7, 0.44, 0.18]);
  lauert(b, z, [11, 'wraith', 4], [13, 'rattler', 3], [14, 'flayer', 1], [10, 'ringer', 1], [8, 'skull', 8], [5, 'brute', 2], [4, 'duelist', 1], [0, 'bat', 5]);
  liegt(b, z, [10, { kind: 'heart' }], [14, { kind: 'mun', cal: 'rakete', zahl: 3 }], [4, { kind: 'mun', cal: 'zelle', zahl: 40 }], [0, { kind: 'mun', cal: 'super', zahl: 12 }], [9, { kind: 'mun', cal: 'kristall', zahl: 6 }]);

  // ---- Das Schiff
  b.raum(KAPELLE, 12, 19, 37, 41);
  for (const n of [23, 28, 33, 38]) for (const x of [16, 33]) b.block(PFEILER, x, n);
  const altar1 = koffer(b, 25, 27);
  b.schwer('glocke', 25, 31.6, 2.7);
  b.schein(25, 2.9, 34, 6, [0.62, 0.56, 0.46]);
  for (const n of [30, 32, 34, 36]) for (const x0 of [18, 28]) b.stell(KIRCHENBANK, x0, n, x0 + 3, n);
  for (const [x, n] of [[19.5, 31.5], [29.6, 33.5], [21, 35.5], [30.6, 37.4], [18.6, 37.4]]) b.deko('tu_beter', x, n, 0.95);
  // (der Hausherr, und über ihm die Rose)
  b.deko('tu_bischof', 25, 20.1, 3);
  b.bild('tu_rosette', 'N', 25, 19, 2.9, 4);
  b.schein(25, 4, 21, 9, [0.34, 0.4, 1.2]);
  b.schein(25, 1.4, 22.6, 5, [0.9, 0.5, 0.2]);
  for (const n of [25, 30, 35]) glasfenster(b, 'W', 11, n), glasfenster(b, 'O', 38, n === 30 ? 32 : n === 25 ? 23 : 37);
  for (const [x, n, l] of [[21.6, 20.6, 1], [28.4, 20.6, 1], [20.4, 25, 0], [29.6, 25, 0], [14, 20.6, 0], [36, 20.6, 0], [22.4, 38.6, 0], [27.6, 38.6, 1]]) kerzen(b, x, n, !!l);
  for (let n = 23; n < 42; n++) for (const x of [24, 25]) b.boden((n + x) % 7 === 0 ? T.TU_KA_RABE : T.TU_KA_BODEN, x, n);
  b.raster(VIOLETT, 14, 21, 36, 40, { dx: 10, dz: 9, seed: 2, k: 0.75 });
  b.haengt('tu_erhaengt', 20.4, 27.6, 0.95);
  b.haengt('tu_erhaengt', 30.4, 28.4, 0.95);
  b.deko('tu_toter_liegt', 25.6, 23.6, 1.7);
  b.flach('tu_spur', 25, 24.4, 3, 1.5);

  // ---- Die Beichte
  const auf2 = b.tor(38, 28, 38, 29);
  b.raum(KAPELLE_NEBEN, 39, 19, 49, 37);
  for (const n of [20, 23, 26, 31, 34]) b.block(BEICHTSTUHL, 49, n, 49, n + 1);
  for (const n of [21, 34]) b.stell(BEICHTSTUHL, 41, n, 42, n);
  const altar2 = koffer(b, 45, 29);
  for (const [x, n, l] of [[48.4, 22.5, 0], [48.4, 33.4, 1], [39.6, 36.4, 0], [40, 24.6, 1]]) kerzen(b, x, n, !!l);
  glasfenster(b, 'S', 44, 38);
  b.leuchte(BLAU, 45, 23), b.leuchte(VIOLETT, 45, 34), b.leuchte(KERZENLICHT, 42, 29), b.leuchte(KERZENLICHT, 47, 26, 'defekt');
  for (const [x, n] of [[47.6, 24.4], [47.4, 31.6], [42, 32]]) b.deko('tu_beter', x, n, 0.95);
  lehnt(b, 'W', 39, 32.6, 'tu_toter_hut');
  b.haengt('tu_erhaengt', 43, 25.4, 0.85);
  b.funde.push({ x: 40.4, z: 20.4, kind: 'heart' });

  // ---- Die Orgel: Sie spielt, aber es sitzt niemand davor
  const auf3 = b.tor(44, 18, 45, 18);
  b.raum({ ...KAPELLE, h: 6 }, 24, 4, 48, 17);
  b.block(ORGEL, 29, 4, 31, 4), b.block(ORGEL, 41, 4, 43, 4), b.block(ORGEL, 32, 4, 40, 5);
  b.stell(KIRCHENBANK, 35, 7, 37, 7);
  const altar3 = koffer(b, 36, 12);
  for (const [x, n] of [[28, 8], [44, 8], [28, 14], [41, 15]]) b.block(PFEILER, x, n);
  b.schein(36, 3.4, 7, 8, [0.9, 0.62, 0.3]);
  for (const [x, n, l] of [[31.4, 6, 1], [41, 6, 1], [25, 5, 0], [47.6, 5, 0], [33, 16.6, 0], [47.6, 16.4, 0]]) kerzen(b, x, n, !!l);
  glasfenster(b, 'O', 49, 7), glasfenster(b, 'O', 49, 12);
  glasfenster(b, 'S', 29, 18), glasfenster(b, 'S', 37, 18);
  b.schwer('glocke', 31, 11.4, 1.9), b.schwer('glocke', 41.4, 11.4, 1.9);
  b.raster(BLAU, 26, 6, 47, 16, { dx: 9, dz: 7, seed: 5, k: 0.9 });
  for (const [x, n] of [[34.4, 15.4], [38.6, 14.8], [27, 11.4]]) b.deko('tu_beter', x, n, 0.95);
  for (const [x, n] of [[24, 16], [46, 10]]) b.stell(GRABMAL, x, n, x + 1, n);
  b.haengt('tu_erhaengt', 38.6, 9, 0.95);
  b.deko('tu_toter', 36.4, 8.6, 0.95);
  b.funde.push({ x: 25.4, z: 14.6, kind: 'mun', cal: 'gurt', zahl: 120 }, { x: 47, z: 14.4, kind: 'mun', cal: 'granate', zahl: 5 });

  const oben = b.aufzug(KABINE, 20, 8, 'O');
  b.spiegel(12, 19, 37, 41, 0.85);
  b.spiegel(39, 19, 49, 37, 0.7);
  b.spiegel(24, 4, 48, 17, 0.85);
  b.spiegel(8, 43, 41, 53, 0.5);
  // ---- Aufgaben und Abzweige
  b.auftrag(1, 'halten', [44.4, 24.2]);
  geisel(b, z[7], 'segen', 'a', 'grunt', 4);
  // ---- Hinterhalte
  b.hinterhalt('decke', 27, 44, [['rattler', 3], ['skull', 2]]);
  b.hinterhalt('decke', 31, 13, [['brute', 1], ['leaper', 3]], 2);
  return b.def({
    id: 'turm-kapelle',
    name: 'THE CHAPEL',
    where: 'ON FLOOR 28',
    theme: innen([0.022, 0.024, 0.06], [0.2, 0.19, 0.265], 0.012, { a: [0.3, 0.3, 0.7], b: [0.6, 0.36, 0.2], k: 0.45 }),
    himmel: undefined,
    musicKey: 2,
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'THE CRYPT', waves: 0, start: { x: 25, z: 52.5, yaw: -Math.PI / 2 }, altar: unten.altar, back: unten.tor, forth: auf1, tip: 'FORMER TENANTS' },
      { name: 'THE NAVE', waves: 1, start: { x: 25, z: 40.4, yaw: -Math.PI / 2 }, altar: altar1, back: auf1, forth: auf2, tip: 'THE BELL HANGS BY ONE CHAIN' },
      { name: 'CONFESSION', waves: 1, start: { x: 40.4, z: 29, yaw: 0 }, altar: altar2, back: auf2, forth: auf3, tip: 'HE IS LISTENING' },
      { name: 'THE ORGAN LOFT', waves: 1, start: { x: 45, z: 16.4, yaw: -Math.PI / 2 }, altar: altar3, back: auf3, forth: oben.tor },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor },
    ],
    turm: {
      label: 'FLOOR 28',
      raum: 'kapelle',
      gas: 2,
      vor: 11,
      plaene: [
        { cost: 84, rate: 1.15, room: 0.8, shape: 'swell' },
        { cost: 70, rate: 1.1, room: 0.55, shape: 'steady' },
        { cost: 90, rate: 1.2, room: 0.75, shape: 'rush' },
      ],
      fuersten: [],
      gepaeck: ['flinte', 'uzi', 'uzi', 'doppelflinte', 'dumdum', 'granatwerfer', 'spreng', 'laser', 'superschrot', 'plasmagewehr'],
    },
  });
}
