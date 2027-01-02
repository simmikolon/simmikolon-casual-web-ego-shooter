// FLOOR 23: das Casino. Keine Fenster, keine Uhr: violetter Teppich, Gold auf schwarzem Lack, und die Automaten laufen noch. Ein Schuss ist der
// Einsatz (automaten.ts). Hinter dem Saal liegt der Tresor, und am großen Rad wartet der Croupier.
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau, type Zimmer } from '../bau';
import { BARREN, CASINO, CASINO_DUNKEL, CASINO_GANG, GOLDLICHT, innen, KABINE, KARTENTISCH, LACKSAEULE, PINK, ROULETTE, SOFA, SPOT, TABLEAU, TRESOR, TRESEN, VIOLETT } from '../stile';
import { automat, koffer, lauert, lehnt, liegt, mitte, toter, wachraum } from '../zimmer';

/** Ein Gang voller Automaten; davor sitzt manchmal noch einer */
function gang(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1, i } = r;
  const oben = rng() < 0.5;
  const n = i % 3 === 1 ? 0 : 1 + (i % 2);
  for (let k = 0, x = x0 + 1; k < n && x < x1; x++) if (automat(b, x, oben ? z0 : z1)) k++;
  if (i % 3 === 1) b.stell(KARTENTISCH, x0 + 2, z0 + 1, x0 + 3, z0 + 1), b.schein(x0 + 3, 1.3, z0 + 1.5, 3.6, [0.3, 0.7, 0.4]);
  b.leuchte([VIOLETT, PINK, GOLDLICHT][i % 3], x0 + 2, z0 + 2, rng() < 0.25 ? 'defekt' : undefined, 0.9);
  toter(b, r, 0.35);
}

export function casino(): ArenaDef {
  const b = new Bau(56, 56);
  const unten = b.aufzug(KABINE, 4, 44, 'O');
  // ---- Die Automaten: 5 × 3
  const z = b.flure({ x: 8, z: 40, cols: 5, rows: 3, rw: 6, rd: 4, seed: 2323, mehr: 0.5, auf: 0.2, tueren: 0.2, glas: 0.25, stil: (i) => (i === 9 ? CASINO_DUNKEL : CASINO_GANG) });
  const auf1 = b.tor(31, 39, 32, 39);
  z.forEach((r, i) => (i === 7 ? wachraum : gang)(b, r));
  b.bild('tu_etage_23', 'W', 8, 48.2, 1.3, 0.95);
  lauert(b, z, [6, 'imp', 4], [11, 'marauder', 2], [13, 'duelist', 1], [14, 'pyro', 2], [9, 'rattler', 3], [4, 'brute', 2], [2, 'imp', 5], [0, 'banshee', 1]);
  liegt(b, z, [14, { kind: 'heart' }], [0, { kind: 'mun', cal: 'zelle', zahl: 30 }], [4, { kind: 'mun', cal: 'super', zahl: 12 }], [12, { kind: 'mun', cal: 'schrot', zahl: 16 }], [9, { kind: 'ward' }]);

  // ---- Der Saal
  b.raum({ ...CASINO, h: 4 }, 14, 20, 39, 38);
  for (const [x, n] of [[18, 24], [35, 24], [18, 34], [35, 34]]) b.block(LACKSAEULE, x, n);
  const altar1 = koffer(b, 27, 30);
  b.schwer('luester', 27, 26.4, 3.4);
  for (const [x, n] of [[20.5, 29], [33.5, 29]]) b.schwer('luester', x, n, 2.4);
  // (zwei Inseln, Rücken an Rücken, und eine Reihe an der Wand)
  for (const [x, n] of [[22, 23], [30, 23], [21, 35], [26, 35]]) for (let k = 0; k < 2; k++) automat(b, x + k, n);
  for (const n of [26, 31]) automat(b, 14, n);
  for (const [x, n] of [[15, 29], [22, 32], [30, 32]]) b.stell(KARTENTISCH, x, n, x + 1, n), b.schein(x + 1, 1.4, n + 0.5, 4, [0.3, 0.72, 0.42]);
  b.bild('tu_casino', 'N', 27, 20, 2.5, 6.4);
  b.schein(27, 2.7, 21.6, 6.4, [0.6, 0.35, 0.12]);
  for (const x of [18, 36]) b.bild('tu_kredit', 'N', x, 20, 2.4, 4), b.schein(x, 2.5, 21.2, 4.6, [0.2, 0.7, 0.9]);
  b.raster(VIOLETT, 16, 21, 38, 38, { dx: 9, dz: 8, seed: 3, k: 1.1 });
  b.raster(PINK, 20, 25, 35, 35, { dx: 13, dz: 9, seed: 4, k: 0.9 });
  b.raster(SPOT, 24, 24, 31, 34, { dx: 6, dz: 5, seed: 5, k: 0.7 });
  b.deko('tu_muenzen', 24.4, 27.4, 1.3);
  lehnt(b, 'W', 14, 35.4, 'tu_toter_hut');
  b.deko('tu_toter_liegt', 31.4, 27, 1.7);
  b.flach('tu_spur', 32, 27.8, 2.6, 2);
  b.haengt('tu_erhaengt', 23.6, 29.4, 0.85);

  // ---- Der Tresor: lauter Fächer, lauter Gold, und in manchen Fächern liegt etwas anderes
  const auf2 = b.tor(40, 29, 40, 30);
  b.raum(TRESOR, 41, 20, 51, 37);
  b.panzerglas(40, 23, 40, 26);
  b.panzerglas(40, 33, 40, 35);
  const altar2 = koffer(b, 46, 29);
  for (const [x0, n0, x1, n1] of [[50, 21, 51, 24], [41, 20, 43, 21], [50, 33, 51, 36], [44, 36, 46, 37]]) b.stell(BARREN, x0, n0, x1, n1), b.schein((x0 + x1 + 1) / 2, 1.5, (n0 + n1 + 1) / 2, 4.4, [1, 0.68, 0.2]);
  for (const [x, n, w] of [[49, 27, 1.5], [43, 33, 1.3], [48.6, 31.4, 1.2], [46.6, 22.6, 1.5]]) b.deko('tu_muenzen', x, n, w), b.schein(x, 0.6, n, 2.8, [0.8, 0.52, 0.14]);
  b.bild('tu_tresortuer', 'O', 51, 29, 0.1, 3.1);
  b.schein(50, 2, 29, 4, [0.4, 0.5, 0.6]);
  b.raster(GOLDLICHT, 43, 22, 50, 36, { dx: 5, dz: 6, seed: 6, k: 1, defekt: 0.2 });
  lehnt(b, 'S', 48.4, 37, 'tu_toter_wache');
  b.funde.push({ x: 42, z: 36.4, kind: 'mun', cal: 'gurt', zahl: 120 }, { x: 47.4, z: 20.8, kind: 'heart' });

  // ---- Das große Rad
  const auf3 = b.tor(46, 19, 47, 19);
  b.raum(ROULETTE, 22, 4, 50, 18);
  const altar3 = koffer(b, 37, 12);
  for (let x = 29; x < 45; x++) for (let n = 4; n < 19; n++) {
    // (um den Koffer liegt es im Boden: Ring um Ring)
    const d = Math.hypot(x + 0.5 - 37, n + 0.5 - 12);
    if (d < 7) b.boden(d < 2.4 ? T.TU_KA_RABE : d < 4.6 ? ((x + n) & 1 ? T.TU_CA_TABLEAU : T.BU_MARMOR_D) : T.TU_CA_TEPPICH, x, n);
  }
  for (const [x, n] of [[26, 7], [26, 15], [46, 7], [43, 16]]) b.block(LACKSAEULE, x, n);
  for (const [x, n] of [[29, 5], [41, 5], [30, 16]]) {
    b.stell(TABLEAU, x, n, x + 3, n + 1);
    b.deko('tu_roulette', x + 2, n + 1, 1.7, { y: 0.56 });
    b.schein(x + 2, 1.7, n + 1, 4.6, [0.4, 0.8, 0.5]);
  }
  b.schwer('luester', 37, 9, 4.4);
  for (const [x, n] of [[27.5, 11], [46.5, 12]]) b.schwer('luester', x, n, 2.8);
  for (const n of [6, 14]) automat(b, 50, n), automat(b, 50, n + 1);
  automat(b, 24, 4), automat(b, 48, 4);
  b.stell(TRESEN, 33, 18, 39, 18);
  b.bild('tu_jackpot', 'N', 36.6, 4, 3.1, 5);
  b.schein(36.6, 3, 5.6, 7, [1, 0.34, 0.82]);
  b.raster(VIOLETT, 24, 5, 49, 17, { dx: 8, dz: 6, seed: 8, k: 1.15 });
  b.raster(SPOT, 32, 8, 42, 16, { dx: 5, dz: 4, seed: 9, k: 0.9 });
  b.stell(SOFA, 22, 15, 22, 17);
  b.haengt('tu_erhaengt', 33, 14.4, 0.85);
  b.haengt('tu_erhaengt', 41.6, 9.6, 0.85);
  b.deko('tu_toter', 32, 17.2, 0.95);
  lehnt(b, 'N', 46.6, 4);
  b.funde.push({ x: 23.4, z: 6.4, kind: 'mun', cal: 'zelle', zahl: 30 }, { x: 48.6, z: 17.4, kind: 'mun', cal: 'rakete', zahl: 3 });

  const oben = b.aufzug(KABINE, 18, 8, 'O');
  b.spiegel(41, 20, 51, 37, 0.75);
  b.spiegel(22, 4, 50, 18, 0.9);
  b.spiegel(14, 20, 39, 38, 0.28);
  // ---- Aufgaben und Abzweige
  b.auftrag(1, 'kurier');
  for (const i of [6, 3]) b.kamera(z[i].x0 + 3, z[i].z0 + 0.3, Math.PI / 2, 2.4);
  b.kamera(27, 20.4, Math.PI / 2, 4.5);
  for (const i of [8, 2]) b.alarm.push(mitte(b, z[i]));
  for (const [x, n] of [[15.5, 37], [38.5, 21.5]]) b.alarm.push({ x, z: n });
  return b.def({
    id: 'turm-casino',
    name: 'THE CASINO',
    where: 'ON FLOOR 23',
    theme: innen([0.045, 0.02, 0.07], [0.16, 0.13, 0.19], 0.014),
    himmel: undefined,
    musicKey: 3,
    boss: 'THE CROUPIER',
    bossKind: 'sun',
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'THE SLOTS', waves: 0, start: { x: 9.4, z: 46, yaw: 0 }, altar: unten.altar, back: unten.tor, forth: auf1, tip: 'ONE SHOT, ONE SPIN' },
      { name: 'THE GAMING FLOOR', waves: 1, start: { x: 32, z: 37.4, yaw: -Math.PI / 2 }, altar: altar1, back: auf1, forth: auf2, tip: 'EVERYBODY PAYS' },
      { name: 'THE VAULT', waves: 1, start: { x: 42.4, z: 30, yaw: 0 }, altar: altar2, back: auf2, forth: auf3, theme: innen([0.06, 0.045, 0.02], [0.17, 0.15, 0.12], 0.016) },
      { name: 'THE BIG WHEEL', waves: 1, start: { x: 47, z: 17.4, yaw: -Math.PI / 2 }, altar: altar3, back: auf3, forth: oben.tor, tip: 'PLACE YOUR BETS', boss: 'THE CROUPIER', bossKind: 'sun' },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor },
    ],
    turm: {
      label: 'FLOOR 23',
      raum: 'casino',
      gas: 2,
      vor: 9,
      wachdienst: [[['marauder', 1], ['imp', 8]], [['pyro', 2], ['leaper', 2]]],
      plaene: [
        { cost: 68, rate: 1.05, room: 0.7, shape: 'surges' },
        { cost: 60, rate: 1, room: 0.5, shape: 'steady' },
        { cost: 66, rate: 1, room: 0.65, shape: 'steady' },
      ],
      fuersten: [2],
      gepaeck: ['flinte', 'uzi', 'uzi', 'doppelflinte', 'dumdum', 'granatwerfer', 'spreng', 'laser'],
    },
  });
}
