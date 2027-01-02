// FLOOR 17: die Labore. Weiß, steril und voller Glas: Man sieht durch drei Zellen hindurch, was in der vierten steht. In den Tanks schwimmt,
// was hier gezüchtet wurde, und es leuchtet giftgrün.
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau, type Zimmer } from '../bau';
import { GIFTGRUEN, innen, KABINE, KALT, KARTON, LABOR, LABOR_DUNKEL, LABORHALLE, LABORWEISS, LABTISCH, LAGERRAUM, QUARANTAENE, RACK, TANK } from '../stile';
import { koffer, lauert, lehnt, licht, liegt, schaltkasten, toter } from '../zimmer';

const TANKLICHT: [number, number, number] = [0.2, 0.86, 0.24];

/** Labortisch mit Gerät (Länge n) */
function tisch(b: Bau, x: number, z: number, n: number): boolean {
  if (!b.stell(LABTISCH, x, z, x + n - 1, z)) return false;
  b.deko('tu_mikroskop', x + 0.6, z + 0.5, 0.5, { y: 0.75 });
  b.deko('tu_kolben', x + n - 0.7, z + 0.5, 0.78, { y: 0.75 });
  b.schein(x + n - 0.7, 1.3, z + 0.5, 2.8, [0.18, 0.7, 0.2]);
  return true;
}
function tank(b: Bau, x: number, z: number): void {
  if (!b.stell(TANK, x, z)) return;
  b.schein(x + 0.5, 1.4, z + 0.5, 4.4, TANKLICHT);
  b.sprengt.push({ art: 'tank', x: x + 0.5, z: z + 0.5 });
}
/** Zelle: Tisch, Bahre, Tank oder Fässer */
function zelle(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1, i } = r;
  const art = (i * 5 + 2) % 4;
  if (art === 0) tisch(b, x0 + 1, z0, 3);
  else if (art === 1) b.deko('tu_bahre', x0 + 2.4, z0 + 1.2, 2), b.haengt('tu_oplampe', x0 + 2.4, z0 + 1.6, 1.2), b.schein(x0 + 2.4, 1.9, z0 + 1.6, 3.4, [0.3, 0.36, 0.4]), b.flach('tu_spur', x0 + 2, z0 + 2.4, 2, rng() * 6);
  else if (art === 2) tank(b, rng() < 0.5 ? x0 : x1, z0), tank(b, rng() < 0.5 ? x0 : x1, z1);
  else for (const [a, c] of [[0.5, 0.5], [1.3, 0.7], [0.7, 1.3]]) b.sprengt.push({ art: 'fass', x: x1 + 1 - a, z: z1 + 1 - c });
  toter(b, r, 0.3);
}

export function labor(): ArenaDef {
  const b = new Bau(50, 56);
  const unten = b.aufzug(KABINE, 22, 51, 'N');
  // ---- Die Zellen: 6 × 3, fast alle Wände aus Glas
  const z = b.flure({ x: 5, z: 36, cols: 6, rows: 3, rw: 5, rd: 4, seed: 1717, mehr: 0.3, auf: 0.06, tueren: 0.75, glas: 0.8, stil: (i) => (i === 8 || i === 9 ? LABOR_DUNKEL : LABOR) });
  const auf1 = b.tor(18, 35, 19, 35);
  z.forEach((r, i) => {
    zelle(b, r);
    if (i === 8 || i === 9) b.leuchte(GIFTGRUEN, r.x0 + 2, r.z0 + 2, 'zuckt');
    else licht(b, r, i % 5 === 1 ? GIFTGRUEN : LABORWEISS, 0.2, 0.06);
  });
  b.bild('tu_etage_17', 'S', 21.6, 49, 1.3, 0.95);
  lauert(b, z, [14, 'imp', 3], [16, 'bloater', 2], [12, 'spitter', 3], [9, 'rattler', 2], [7, 'brute', 1], [4, 'imp', 4], [1, 'toad', 1], [5, 'bloater', 2]);
  liegt(b, z, [12, { kind: 'waffe', waffe: 'granatwerfer' }], [17, { kind: 'mun', cal: 'schrot', zahl: 16 }], [9, { kind: 'heart' }], [0, { kind: 'mun', cal: 'neun', zahl: 100 }], [5, { kind: 'waffe', waffe: 'spreng' }]);

  // ---- Die Halle der Tanks
  b.raum(LABORHALLE, 5, 18, 29, 34);
  for (const x of [7, 12, 21, 26]) for (const n of [20, 31]) tank(b, x, n), tank(b, x + 1, n);
  for (const x of [7, 27]) for (const n of [25, 26]) tank(b, x, n);
  for (const x of [12, 20]) tisch(b, x, 23, 3), tisch(b, x, 28, 3);
  const altar1 = koffer(b, 17, 26);
  b.fenster(4, 19, 4, 33);
  b.raster(LABORWEISS, 8, 19, 28, 34, { dx: 6, dz: 5, defekt: 0.2, aus: 0.1, seed: 5, k: 1.5 });
  for (const x of [10, 24]) b.leuchte(GIFTGRUEN, x, 26, undefined, 0.9);
  b.boden(T.TU_LAB_GIFT, 15, 21, 15, 21);
  b.boden(T.TU_LAB_GIFT, 19, 31, 19, 31);
  b.bild('tu_bio', 'N', 17, 18, 2, 1.5);
  b.schein(17, 2.5, 19, 4, [0.9, 0.66, 0.12]);
  b.haengt('tu_kabel', 14.6, 29.6, 0.62);
  b.haengt('tu_kabel', 23.4, 21.6, 0.62);
  b.deko('tu_toter_liegt', 19.6, 21.4, 1.7);
  b.flach('tu_scherben', 10.4, 21.4, 1.8);
  lehnt(b, 'O', 29, 29.4, 'tu_toter_wache');

  // ---- Der Operationssaal: in der Mitte das Licht, ringsum Glas, dahinter sehen sie zu
  const auf2 = b.tor(30, 25, 30, 26);
  b.raum({ ...LABOR, h: 4 }, 31, 18, 45, 33);
  b.panzerglas(30, 20, 30, 23);
  b.panzerglas(30, 28, 30, 31);
  const altar2 = koffer(b, 38, 26);
  b.haengt('tu_oplampe', 38, 26, 2.6);
  b.schein(38, 2.6, 26, 7, [0.5, 0.58, 0.62]);
  for (const [x0, z0, x1, z1, t] of [[31, 18, 34, 21, 32], [42, 18, 45, 21, 43], [31, 30, 34, 33, 32], [42, 30, 45, 33, 43]]) {
    const links = x0 === 31,
      hoch = z0 === 18;
    b.glaswand(LABOR, links ? 35 : 41, z0, links ? 35 : 41, z1);
    b.glaswand(LABOR, x0, hoch ? 22 : 29, x1, hoch ? 22 : 29);
    b.block(RACK, links ? 35 : 41, hoch ? 22 : 29);
    b.tuer(t, hoch ? 22 : 29, t + 1, hoch ? 22 : 29);
    tank(b, links ? 31 : 45, hoch ? 18 : 33);
    b.leuchte(hoch === links ? GIFTGRUEN : KALT, t, hoch ? 19 : 31, hoch ? undefined : 'defekt');
  }
  b.deko('tu_bahre', 36, 21, 2);
  b.deko('tu_bahre', 41, 30.8, 2);
  b.deko('tu_bahre', 43.6, 25, 2);
  for (const [x, n] of [[36.4, 22.6], [40, 30], [43, 26.4]]) b.flach('tu_spur', x, n, 2.2, x);
  b.raster(LABORWEISS, 36, 19, 41, 33, { dx: 4, dz: 6, seed: 2, k: 0.9 });
  lehnt(b, 'O', 45, 27.4);
  b.haengt('tu_erhaengt', 34.4, 24.4, 0.85);

  // ---- Die Quarantäne: grüner Dunst, Fässer, der Boden frisst sich durch
  const auf3 = b.tor(40, 17, 41, 17);
  b.raum(QUARANTAENE, 15, 4, 44, 16);
  b.fenster(16, 3, 43, 3);
  const altar3 = koffer(b, 29, 10);
  for (const [x, n] of [[18, 6], [25, 14], [34, 6], [40, 12], [20, 13], [31, 4]]) b.boden(T.TU_LAB_GIFT, x, n), b.schein(x + 0.5, 0.3, n + 0.5, 3.6, TANKLICHT);
  for (const [x, n] of [[18, 9], [22, 4], [36, 4], [39, 9], [23, 15], [34, 15]]) tank(b, x, n);
  for (const [x, n] of [[16, 15.4], [16.9, 15.8], [16, 14.5], [43.4, 4.8], [44.2, 5.5], [26.6, 5], [33, 12.6]]) b.sprengt.push({ art: 'fass', x: x + 0.2, z: n });
  for (const [x, n] of [[24, 8], [34, 10.4], [20, 11.4], [39, 6.4]]) b.deko('', x, n, 1, { emit: 'mist', y: 0.2 });
  b.stell(KARTON, 44, 16), b.stell(KARTON, 15, 4);
  tisch(b, 25, 5, 3), tisch(b, 35, 13, 3);
  b.raster(GIFTGRUEN, 17, 5, 43, 15, { dx: 7, dz: 5, seed: 4, defekt: 0.25, k: 0.7 });
  b.raster(LABORWEISS, 20, 7, 42, 14, { dx: 7, dz: 6, seed: 9, defekt: 0.2, k: 1.5 });
  b.leuchte(KALT, 29, 8), b.leuchte(KALT, 29, 12);
  for (let x = 38; x < 44; x++) b.boden(T.TU_LAB_KANTE, x, 16);
  b.bild('tu_bio', 'S', 29, 16, 1.5, 1.7);
  b.schein(29, 2, 15.6, 4.4, [0.9, 0.66, 0.12]);
  lehnt(b, 'S', 21, 16, 'tu_toter_hut');
  b.funde.push({ x: 43.4, z: 14.6, kind: 'heart' }, { x: 16.5, z: 6.6, kind: 'mun', cal: 'granate', zahl: 5 });
  b.bild('tu_exit', 'W', 15, 11.6, 2.5, 1);
  b.schein(15.8, 2.6, 11.6, 2.6, [0.1, 0.7, 0.4]);

  const oben = b.aufzug(KABINE, 11, 7, 'O');
  b.spiegel(5, 18, 29, 34, 0.6);
  b.spiegel(31, 18, 45, 33, 0.7);
  b.spiegel(15, 4, 44, 16, 0.5);
  b.spiegel(5, 36, 39, 49, 0.45);
  // ---- Aufgaben und Abzweige
  b.lagerraum(2, LAGERRAUM, [46, 10, 48, 14], [45, 12, 45, 13], { kern: true }, 3.5);
  b.auftrag(2, 'durchhalten');
  // ---- Hinterhalte
  b.hinterhalt('glas', 16, 41, [['rattler', 3]]);
  b.hinterhalt('decke', 16, 23, [['imp', 6]], 0);
  // ---- Sprinkler (erst jetzt: Ihre Köpfe suchen sich freie Wand)
  for (const [x, n] of [[20, 18], [10, 34], [24, 34]]) schaltkasten(b, x, n);
  b.sprinkler(5, 18, 28, 34);
  return b.def({
    id: 'turm-labor',
    name: 'THE LABS',
    where: 'ON FLOOR 17',
    theme: innen([0.045, 0.075, 0.06], [0.145, 0.18, 0.165], 0.014, { a: [0.16, 0.5, 0.2], b: [0.3, 0.6, 0.3], k: 0.6 }),
    himmel: 'stadt_17',
    musicKey: 1,
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'CONTAINMENT', waves: 0, start: { x: 24, z: 48.5, yaw: -Math.PI / 2 }, altar: unten.altar, back: unten.tor, forth: auf1, tip: 'GLASS BREAKS - FOR BOTH SIDES' },
      { name: 'THE SPECIMENS', waves: 1, start: { x: 19, z: 33.4, yaw: -Math.PI / 2 }, altar: altar1, back: auf1, forth: auf2, tip: 'DO NOT TAP THE GLASS' },
      { name: 'THE THEATRE', waves: 1, start: { x: 32.4, z: 26, yaw: 0 }, altar: altar2, back: auf2, forth: auf3 },
      { name: 'QUARANTINE', waves: 1, start: { x: 41, z: 15.4, yaw: -Math.PI / 2 }, altar: altar3, back: auf3, forth: oben.tor },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor },
    ],
    turm: {
      label: 'FLOOR 17',
      raum: 'labor',
      gas: 2,
      vor: 7,
      plaene: [
        { cost: 54, rate: 0.95, room: 0.65, shape: 'surges' },
        { cost: 56, rate: 0.95, room: 0.65, shape: 'steady' },
        { cost: 66, rate: 1, room: 0.7, shape: 'swell' },
      ],
      fuersten: [],
      gepaeck: ['flinte', 'uzi', 'uzi', 'doppelflinte', 'dumdum'],
    },
  });
}
