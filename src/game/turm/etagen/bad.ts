// FLOOR 08: das Bad. Türkises Mosaik, rosa Neon, warmes Wasser, in dem noch jemand treibt. Umkleiden, das Becken, die Sauna hinter Glas
// und der Ruheraum über der Stadt.
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau, type Zimmer } from '../bau';
import { BAD, BAD_DUNST, BECKEN, GOLDLICHT, innen, KABINE, KUEBEL, OFEN, PINK, SAEULE, SAUNA, SAUNABANK, SCHWIMMBAD, SPIND, SPOT, TUERKIS } from '../stile';
import { geisel, koffer, lauert, lehnt, licht, liegt, toter } from '../zimmer';

/** Umkleide: Spinde Rücken an Rücken, davor eine Bank */
function umkleide(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1 } = r;
  for (const z of [z0, z1]) for (let x = x0; x <= x1; x++) if (rng() < 0.72) b.stell(SPIND, x, z);
  toter(b, r, 0.35);
}
/** Duschen: Brausen in der Decke, es steht Dampf */
function duschen(b: Bau, r: Zimmer): void {
  const { x0, z0, x1 } = r;
  for (let x = x0 + 0.8; x <= x1; x += 1.8) b.haengt('tu_dusche', x, z0 + 0.7, 0.7);
  b.deko('', (x0 + x1 + 1) / 2, z0 + 2, 1, { emit: 'steam', y: 0.1 });
  toter(b, r, 0.5);
}

export function bad(): ArenaDef {
  const b = new Bau(48, 52);
  const unten = b.aufzug(KABINE, 21, 47, 'N');
  // ---- Umkleiden: 5 × 2
  const z = b.flure({ x: 5, z: 37, cols: 5, rows: 2, rw: 6, rd: 4, seed: 808, mehr: 0.5, auf: 0.15, tueren: 0.4, glas: 0.3, stil: (i) => (i % 3 === 1 ? BAD_DUNST : BAD) });
  const auf1 = b.tor(15, 36, 16, 36);
  z.forEach((r, i) => {
    (i % 3 === 1 ? duschen : umkleide)(b, r);
    licht(b, r, i % 4 === 2 ? PINK : TUERKIS, 0.25, 0.06);
  });
  b.bild('tu_etage_8', 'N', 20.6, 42, 1.3, 0.95);
  lauert(b, z, [6, 'toad', 1], [5, 'leaper', 2], [9, 'grunt', 3], [3, 'spitter', 2], [1, 'skull', 4], [4, 'grunt', 3]);
  liegt(b, z, [9, { kind: 'waffe', waffe: 'uzi' }], [5, { kind: 'heart' }], [0, { kind: 'mun', cal: 'schrot', zahl: 14 }], [4, { kind: 'mun', cal: 'neun', zahl: 80 }]);

  // ---- Das Becken: ein Kreuz aus Stegen, in der Mitte der Koffer
  b.raum(SCHWIMMBAD, 4, 17, 28, 35);
  b.raum(BECKEN, 8, 21, 23, 31);
  b.raum(SCHWIMMBAD, 15, 21, 16, 31);
  b.raum(SCHWIMMBAD, 12, 23, 19, 29);
  const altar1 = koffer(b, 16, 26);
  b.fenster(3, 18, 3, 34);
  for (const [x, n] of [[10, 23], [21, 23], [10, 29], [21, 29]]) b.schein(x, 0.15, n, 5.6, [0.1, 0.74, 0.78]);
  for (const [x, n] of [[6, 19], [25, 19], [6, 33], [25, 33]]) b.block(SAEULE, x, n);
  b.deko('tu_treibt', 9.9, 24.4, 2, { flat: true, y: -0.17, rot: 0.6 });
  b.deko('tu_treibt', 21.3, 29.6, 2, { flat: true, y: -0.17, rot: 3.4 });
  for (const n of [22.6, 26.5, 30.2]) b.deko('tu_liege', 5.4, n, 1.9);
  for (const n of [22.6, 30.6]) b.deko('tu_liege', 26.2, n, 1.9);
  for (const [x, n] of [[4, 24], [4, 28], [28, 20], [28, 33]]) if (b.stell(KUEBEL, x, n)) b.deko('tu_palme', x + 0.5, n + 0.5, 1.6, { y: 0.45 });
  b.bild('tu_spa', 'N', 16, 17, 2.7, 3.4);
  b.schein(16, 3, 18.4, 7, [1, 0.26, 0.82]);
  for (const x of [8, 23]) b.leuchte(PINK, x, 19, undefined, 1.15), b.leuchte(PINK, x, 33, undefined, 1.15);
  b.leuchte(TUERKIS, 12, 33), b.leuchte(TUERKIS, 19, 33, 'defekt');
  b.raster(SPOT, 11, 22, 20, 30, { dx: 4, dz: 4, seed: 3, k: 0.55 });
  for (const [x, n] of [[7, 26], [25, 26]]) b.leuchte(TUERKIS, x, n);
  b.haengt('tu_erhaengt', 12.6, 20, 0.85);
  lehnt(b, 'N', 21.4, 17);
  b.deko('tu_warnschild', 13.4, 32.8, 0.5);
  b.deko('tu_toter_liegt', 20, 20.2, 1.7);
  b.flach('tu_spur', 18.6, 20.4, 2.4, 1.6);

  // ---- Die Sauna: Zedernholz, zwei Kabinen aus Glas, in der Mitte glühen die Steine
  const auf2 = b.tor(29, 25, 29, 26);
  b.raum(SAUNA, 30, 18, 43, 34);
  b.raum(SAUNA, 39, 17, 40, 17);
  b.panzerglas(29, 19, 29, 22);
  b.panzerglas(29, 29, 29, 33);
  for (const [z0, z1, t] of [[18, 21, 22], [31, 34, 30]]) {
    b.glaswand(SAUNA, 32, t, 42, t);
    b.block(SAUNABANK, 33, z0 === 18 ? z0 : z1, z0 === 18 ? 37 : 41, z0 === 18 ? z0 : z1);
    b.tuer(37, t, 38, t);
    b.block(OFEN, 43, z0 + 1, 43, z0 + 2);
    b.deko('', 42.6, z0 + 2, 1, { emit: 'steam', y: 0.9 });
    b.glimmt(42.4, 1.1, z0 + 2, 5, [1, 0.46, 0.12], 'atmet', t / 50);
    b.leuchte(GOLDLICHT, 35, z0 + 1, undefined, 0.8);
  }
  for (const n of [22, 30]) b.block(SAEULE, 31, n), b.block(SAEULE, 43, n);
  const altar2 = koffer(b, 37, 26);
  for (const [x, n] of [[33, 24], [41, 24], [33, 28], [41, 28]]) b.leuchte(GOLDLICHT, x, n, x + n === 65 ? 'defekt' : undefined);
  for (const x of [34, 40]) b.stell(SAUNABANK, x, 24, x, 24), b.stell(SAUNABANK, x, 28, x, 28);
  lehnt(b, 'O', 43, 25.4, 'tu_toter');
  b.deko('tu_toter', 35.4, 19.4, 0.95);
  b.deko('tu_toter_liegt', 39.4, 32.6, 1.7);

  // ---- Der Ruheraum: Mosaik, rosa und türkises Licht, die Stadt über die ganze Länge
  const auf3 = b.tor(39, 16, 40, 16);
  b.raum({ ...BAD, h: 4 }, 14, 4, 42, 15);
  b.panzerglas(30, 16, 35, 16);
  b.fenster(14, 3, 42, 3);
  b.fenster(43, 5, 43, 14);
  const altar3 = koffer(b, 27, 10);
  for (const [x0, x1] of [[17, 20], [33, 36]]) {
    b.block(SAUNABANK, x0, 7, x1, 7);
    b.raum({ ...BECKEN, h: 4 }, x0, 11, x1, 13);
    b.schein((x0 + x1 + 1) / 2, 0.2, 12.5, 5, [0.1, 0.74, 0.78]);
    b.deko('', (x0 + x1 + 1) / 2, 12.4, 1, { emit: 'steam', y: -0.1 });
  }
  b.deko('tu_treibt', 35, 12.5, 1.9, { flat: true, y: -0.17, rot: 1.6 });
  for (const x of [23.4, 31, 39]) b.deko('tu_liege', x, 5.5, 1.9);
  for (const [x, n] of [[22, 4], [29, 4], [41, 4], [41, 9], [14, 15]]) if (b.stell(KUEBEL, x, n)) b.deko(x % 2 ? 'tu_palme' : 'tu_ficus', x + 0.5, n + 0.5, 1.5, { y: 0.45 });
  b.bild('tu_relax', 'S', 23.6, 15, 2, 3);
  b.schein(23.6, 2.3, 14.4, 5.6, [0.2, 0.84, 1]);
  b.raster(PINK, 16, 5, 41, 14, { dx: 8, dz: 7, seed: 5, defekt: 0.12 });
  b.raster(SPOT, 19, 9, 40, 10, { dx: 5, dz: 3, seed: 6, k: 0.8 });
  b.haengt('tu_erhaengt', 31.4, 9, 0.85);
  lehnt(b, 'S', 37.5, 15, 'tu_toter_hut');
  b.flach('tu_spur', 25, 13, 2.4, 0.4);
  b.funde.push({ x: 41.5, z: 13.6, kind: 'heart' }, { x: 16, z: 5.4, kind: 'mun', cal: 'schrot', zahl: 14 });
  b.bild('tu_exit', 'W', 14, 11.6, 2.7, 1);
  b.schein(14.8, 2.8, 11.6, 2.6, [0.1, 0.7, 0.4]);

  const oben = b.aufzug(KABINE, 10, 7, 'O');
  b.boden(T.TU_MOSAIK_BLUT, 26, 12, 28, 13);
  b.spiegel(4, 17, 28, 35, 0.6);
  b.spiegel(8, 21, 23, 31, 0.9, { y: -0.2, sky: true });
  b.spiegel(14, 4, 42, 15, 0.8);
  const warm = innen([0.1, 0.055, 0.03], [0.19, 0.14, 0.1], 0.024, { a: [0.62, 0.36, 0.17], b: [0.24, 0.5, 0.52], k: 0.5 });
  // ---- Aufgaben und Abzweige
  b.auftrag(2, 'kurier');
  geisel(b, z[2], 'segen', 'b', 'leaper', 2);
  // ---- Hinterhalte
  b.hinterhalt('decke', 15, 40, [['grunt', 3]]);
  b.hinterhalt('glas', 33, 22, [['leaper', 3]], 1);
  return b.def({
    id: 'turm-bad',
    name: 'THE SPA',
    where: 'ON FLOOR 08',
    theme: { ...innen([0.03, 0.06, 0.075], [0.165, 0.195, 0.21], 0.012, { a: [0.62, 0.36, 0.17], b: [0.24, 0.5, 0.52], k: 0.5 }), glow: [0.05, 0.36, 0.38] },
    himmel: 'stadt_08',
    bankTex: T.TU_MOSAIK,
    musicKey: 3,
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'THE LOCKER ROOMS', waves: 0, start: { x: 23, z: 44.5, yaw: -Math.PI / 2 }, altar: unten.altar, back: unten.tor, forth: auf1, tip: 'PLEASE SHOWER BEFORE ENTERING' },
      { name: 'THE POOL', waves: 1, start: { x: 16, z: 34.5, yaw: -Math.PI / 2 }, altar: altar1, back: auf1, forth: auf2, tip: 'NO LIFEGUARD ON DUTY' },
      { name: 'THE SAUNA', waves: 1, start: { x: 31.4, z: 26, yaw: 0 }, altar: altar2, back: auf2, forth: auf3, theme: warm },
      { name: 'THE QUIET ROOM', waves: 1, start: { x: 40, z: 14.5, yaw: -Math.PI / 2 }, altar: altar3, back: auf3, forth: oben.tor },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor },
    ],
    turm: {
      label: 'FLOOR 08',
      raum: 'bad',
      gas: 5,
      vor: 4,
      plaene: [
        { cost: 40, rate: 0.75, room: 0.55, shape: 'steady' },
        { cost: 42, rate: 0.75, room: 0.5, shape: 'surges' },
        { cost: 50, rate: 0.85, room: 0.6, shape: 'swell' },
      ],
      fuersten: [],
      gepaeck: ['flinte', 'uzi'],
    },
  });
}
