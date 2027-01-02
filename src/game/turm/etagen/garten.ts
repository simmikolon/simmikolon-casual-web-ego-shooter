// FLOOR 34: der Dachgarten, unter Glas. Seit keiner mehr gießt, wächst er von selbst – über die Hecken, die Statue des Gründers und alle, die hier
// nur kurz Luft schnappen wollten. Mondlicht, leuchtende Pilze, ein alter Baum mit einem Strick.
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau, type Zimmer } from '../bau';
import { am, BEET, GARTEN, HECKE, HECKEN, innen, KABINE, TEICH, TREIBHAUS } from '../stile';
import { koffer, lauert, lehnt, liegt, toter } from '../zimmer';

const PILZLICHT: [number, number, number] = [0.14, 0.72, 0.86];
const pilze = (b: Bau, x: number, z: number, w = 0.8): void => {
  b.deko('tu_pilze', x, z, w);
  b.schein(x, 0.5, z, 3.4, PILZLICHT);
};
const laterne = (b: Bau, x: number, z: number, defekt = false): void => {
  b.deko('tu_gartenlicht', x, z, 0.44);
  if (defekt) b.glimmt(x, 1.1, z, 5, [1.2, 0.72, 0.3], 'defekt', am(x, z));
  else b.schein(x, 1.1, z, 5, [0.9, 0.54, 0.22]);
};
/** Gang zwischen Hecken: Pilze, eine Laterne oder einer, den die Ranken haben */
function gang(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1, i } = r;
  const w = x1 - x0,
    t = z1 - z0;
  if (i % 3 === 0) laterne(b, x0 + 0.6, z0 + 0.6, i % 2 === 1);
  else for (let k = 0; k < 2; k++) pilze(b, x0 + 0.5 + rng() * w, rng() < 0.5 ? z0 + 0.4 : z1 + 0.6, 0.6 + rng() * 0.4);
  for (let k = 0; k < 2; k++) b.deko('tu_farn', x0 + 0.5 + rng() * w, rng() < 0.5 ? z0 + 0.35 : z1 + 0.65, 1 + rng() * 0.5);
  if (rng() < 0.3) b.stell(HECKE, x0 + 1 + Math.floor(rng() * (w - 1)), z0 + Math.floor(t / 2));
  toter(b, r, 0.35);
}

export function garten(): ArenaDef {
  const b = new Bau(52, 58, 5);
  const unten = b.aufzug(KABINE, 26, 53, 'N');
  // ---- Der Heckengarten: 6 × 3
  const z = b.flure({ x: 5, z: 38, cols: 6, rows: 3, rw: 6, rd: 4, seed: 3434, mehr: 0.35, auf: 0.12, stil: () => HECKEN });
  const auf1 = b.tor(16, 37, 17, 37);
  z.forEach((r) => gang(b, r));
  b.glasdach(5, 38, 45, 51, 5);
  b.bild('tu_etage_34', 'N', 30.4, 48, 1.3, 0.95);
  b.schein(30.4, 1.6, 48.8, 3, [0.7, 0.44, 0.18]);
  lauert(b, z, [14, 'flayer', 1], [16, 'imp', 5], [12, 'toad', 2], [9, 'wraith', 4], [7, 'brute', 2], [5, 'duelist', 1], [3, 'banshee', 1], [1, 'bat', 6]);
  liegt(b, z, [17, { kind: 'mun', cal: 'rakete', zahl: 5 }], [12, { kind: 'heart' }], [6, { kind: 'ward' }], [5, { kind: 'mun', cal: 'gurt', zahl: 120 }], [0, { kind: 'mun', cal: 'zelle', zahl: 40 }]);

  // ---- Der alte Baum
  b.raum(GARTEN, 5, 20, 30, 36);
  b.fenster(4, 21, 4, 35);
  b.glasdach(5, 20, 30, 36, 5);
  const altar1 = koffer(b, 18, 29);
  for (const [x0, n0, x1, n1] of [[16, 29, 19, 32], [17, 33, 18, 36], [6, 28, 15, 29], [20, 28, 30, 29], [17, 25, 18, 27]]) for (let x = x0; x <= x1; x++) for (let n = n0; n <= n1; n++) b.boden(am(x, n) < 0.35 ? T.TU_PFAD2 : T.TU_PFAD, x, n);
  b.block(BEET, 16, 21, 19, 24);
  b.deko('tu_baumalt', 18, 23, 6.6, { y: 0.5, far: true });
  for (const [x, n] of [[15.4, 23.6], [20.7, 22.4], [18.4, 25.4]]) pilze(b, x, n, 0.95);
  b.schein(18, 2.8, 24.5, 8, [0.2, 0.5, 0.42]);
  for (const [x0, n0, x1, n1] of [[8, 21, 11, 21], [24, 21, 27, 21], [8, 33, 11, 33], [24, 33, 27, 33]]) b.stell(HECKE, x0, n0, x1, n1);
  b.raum(TEICH, 7, 24, 11, 26);
  b.raum(TEICH, 24, 24, 28, 26);
  for (const [x, n, r] of [[8.4, 24.8, 1], [10.4, 26, 3], [25.4, 25.6, 2], [27.4, 24.7, 5]]) b.deko('klseerose' + (r & 1), x, n, 0.7, { flat: true, y: -0.17, rot: r });
  b.deko('tu_treibt', 26.4, 25.4, 1.9, { flat: true, y: -0.175, rot: 2 });
  for (const [x, n] of [[14.4, 27.4], [21.6, 27.4], [14.4, 31.6], [21.6, 31.6]]) laterne(b, x, n, x + n === 53.2);
  for (const [x, n] of [[6, 20.6], [13, 20.6], [22.6, 20.6], [29.6, 20.6], [29.4, 31], [6.4, 30.8], [13, 34.6], [22.8, 35]]) b.deko('tu_farn', x, n, 1.5);
  for (const x of [8.5, 27]) b.deko('tu_ranken', x, 20.8, 2, { y: 5, hang: true }), b.deko('tu_ranken', x + 1, 31, 1.8, { y: 5, hang: true });
  for (const n of [21, 27, 33]) b.schein(5.4, 2, n, 6, [0.24, 0.34, 0.84]);
  b.haengt('tu_erhaengt', 23.4, 23.4, 0.85, { y: 5 });
  b.deko('tu_toter_liegt', 12.6, 30.6, 1.7);
  b.flach('tu_spur', 13.8, 30.6, 2.4, 1.5);
  lehnt(b, 'O', 30, 23.4);
  b.bild('tu_efeu', 'N', 11, 20, 0, 3);
  b.bild('tu_efeu', 'N', 25, 20, 0, 3.2);

  // ---- Das Treibhaus: eng, feucht, es leuchtet
  const auf2 = b.tor(31, 28, 31, 29);
  b.raum(TREIBHAUS, 32, 20, 46, 36);
  b.fenster(47, 21, 47, 35);
  b.glasdach(32, 20, 46, 36, 5);
  const altar2 = koffer(b, 39, 28);
  for (const [x0, n0, x1, n1] of [[34, 22, 36, 23], [42, 22, 44, 23], [34, 33, 36, 34], [42, 33, 44, 34]]) {
    b.stell(BEET, x0, n0, x1, n1);
    b.deko('tu_pilze', x0 + 0.8, n0 + 0.8, 1, { y: 0.6 });
    b.deko('tu_farn', x0 + 2.2, n0 + 1, 1.5, { y: 0.55 });
    b.schein(x0 + 1.2, 1.3, n0 + 1, 5, PILZLICHT);
    b.deko('tu_ranken', x0 + 1.6, n0 + 1, 2, { y: 5, hang: true });
  }
  b.glaswand(TREIBHAUS, 38, 23, 40, 23);
  b.glaswand(TREIBHAUS, 38, 33, 40, 33);
  b.glaswand(TREIBHAUS, 34, 26, 34, 29);
  b.glaswand(TREIBHAUS, 44, 26, 44, 29);
  b.glimmt(39, 2.4, 28, 8, [0.7, 0.2, 0.9], 'atmet', 0.4);
  for (const [x, n] of [[33, 25], [45.6, 31], [37.4, 21], [41, 35.4]]) pilze(b, x, n, 0.9);
  for (const [x, n] of [[36.4, 26], [42, 30.4]]) b.deko('', x, n, 1, { emit: 'mist', y: 0.1 });
  for (const n of [23, 28, 33]) b.schein(46, 2, n, 5.6, [0.24, 0.34, 0.84]);
  b.haengt('tu_erhaengt', 41.6, 25, 0.85, { y: 5 });
  b.deko('tu_toter', 37, 31.4, 0.95);

  // ---- Der Hof des Gründers
  const auf3 = b.tor(39, 19, 40, 19);
  b.raum(GARTEN, 14, 5, 46, 18);
  b.fenster(14, 4, 46, 4);
  b.fenster(47, 6, 47, 17);
  b.glasdach(14, 5, 46, 18, 5);
  for (let x = 14; x <= 46; x++) for (let n = 9; n <= 13; n++) b.boden(am(x, n) < 0.3 ? T.TU_PFAD2 : T.TU_PFAD, x, n);
  for (const x of [39, 40]) for (let n = 14; n < 19; n++) b.boden(T.TU_PFAD, x, n);
  const altar3 = koffer(b, 30, 12);
  b.block(BEET, 29, 6, 30, 7);
  b.deko('tu_statue', 30, 7.4, 2.3, { y: 0.55, far: true });
  for (const x of [26.6, 33.4]) laterne(b, x, 8.2);
  for (const [x0, n0, x1, n1] of [[20, 7, 23, 7], [37, 7, 40, 7], [20, 15, 23, 15], [33, 16, 36, 16], [17, 10, 17, 12], [43, 10, 43, 12]]) b.stell(HECKE, x0, n0, x1, n1);
  b.raum(TEICH, 24, 15, 29, 17);
  b.deko('klseerose0', 25.4, 16, 0.7, { flat: true, y: -0.17, rot: 1 });
  b.deko('klseerose1', 28.2, 17, 0.7, { flat: true, y: -0.17, rot: 4 });
  for (const [x, n] of [[19, 13.6], [41, 13.8], [23.6, 10.4], [36.6, 10.2]]) laterne(b, x, n, x === 41);
  for (const [x, n] of [[24, 14.4], [30.6, 15], [44.6, 7], [15.6, 16.8], [34.8, 6]]) pilze(b, x, n, 0.95);
  for (const [x, n] of [[18, 6], [25, 6.2], [35.6, 6], [45, 15.8], [16, 7.6], [31.4, 17.6]]) b.deko('tu_farn', x, n, 1.5);
  for (const x of [18, 27, 36, 44]) b.schein(x, 2, 6, 6, [0.24, 0.34, 0.84]);
  for (const x of [21, 34, 42]) b.deko('tu_ranken', x, 16.6, 2, { y: 5, hang: true });
  b.haengt('tu_erhaengt', 22, 12.6, 0.85, { y: 5 }), b.haengt('tu_erhaengt', 38, 12.8, 0.85, { y: 5 });
  b.deko('tu_toter_liegt', 33.4, 14.2, 1.7);
  lehnt(b, 'S', 37.4, 18, 'tu_toter_hut');
  b.bild('tu_efeu', 'S', 24, 18, 0, 3.2);
  b.funde.push({ x: 45.4, z: 9, kind: 'heart' }, { x: 15.5, z: 6.6, kind: 'waffe', waffe: 'gravitation' });
  b.bild('tu_exit', 'W', 14, 13.6, 2.7, 1);
  b.schein(14.8, 2.8, 13.6, 2.6, [0.1, 0.7, 0.4]);

  const oben = b.aufzug(KABINE, 10, 9, 'O');
  b.spiegel(7, 24, 11, 26, 0.9, { y: -0.2, sky: true });
  b.spiegel(24, 24, 28, 26, 0.9, { y: -0.2, sky: true });
  b.spiegel(24, 15, 29, 17, 0.9, { y: -0.2, sky: true });
  // ---- Aufgaben und Abzweige
  b.auftrag(1, 'halten', [39.5, 24.8]);
  // (wer den Kreis hält, lässt sie allein)
  b.geisel(44, 21.5, 'leben', 'a', 'grunt', 2);
  // ---- Hinterhalte
  b.falscherAufzug(KABINE, 'S', 12, 52, [['duelist', 1], ['imp', 5]]);
  return b.def({
    id: 'turm-garten',
    name: 'SKY GARDEN',
    where: 'ON FLOOR 34',
    theme: {
      ...innen([0.03, 0.055, 0.075], [0.115, 0.15, 0.17], 0.013, { a: [0.16, 0.42, 0.4], b: [0.2, 0.3, 0.5], k: 0.5 }),
      moonCol: [0.26, 0.33, 0.48],
      moonDir: [0.15, 0.6, -0.8],
      glow: [0.03, 0.2, 0.24],
    },
    himmel: 'stadt_34',
    bankTex: T.TU_BEET,
    musicKey: 0,
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'THE HEDGE MAZE', waves: 0, start: { x: 28, z: 50.5, yaw: -Math.PI / 2 }, altar: unten.altar, back: unten.tor, forth: auf1, tip: 'IT HAS NOT BEEN TRIMMED FOR A WHILE' },
      { name: 'THE OLD TREE', waves: 1, start: { x: 18, z: 35.4, yaw: -Math.PI / 2 }, altar: altar1, back: auf1, forth: auf2 },
      { name: 'THE GREENHOUSE', waves: 1, start: { x: 33.4, z: 30.4, yaw: 0 }, altar: altar2, back: auf2, forth: auf3, tip: 'DO NOT FEED THE PLANTS' },
      { name: "THE FOUNDER'S COURT", waves: 1, start: { x: 40, z: 17.4, yaw: -Math.PI / 2 }, altar: altar3, back: auf3, forth: oben.tor },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor },
    ],
    turm: {
      label: 'FLOOR 34',
      raum: 'garten',
      gas: 5,
      vor: 14,
      plaene: [
        { cost: 104, rate: 1.3, room: 0.85, shape: 'surges' },
        { cost: 104, rate: 1.3, room: 0.8, shape: 'steady' },
        { cost: 116, rate: 1.35, room: 0.9, shape: 'swell' },
      ],
      fuersten: [],
      gepaeck: ['flinte', 'uzi', 'uzi', 'doppelflinte', 'dumdum', 'granatwerfer', 'spreng', 'laser', 'superschrot', 'plasmagewehr', 'chaingun', 'raketenwerfer'],
    },
  });
}
