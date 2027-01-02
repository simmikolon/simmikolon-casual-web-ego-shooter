// FLOOR 25: hier wird noch gebaut. Rauer Beton, Schalholz, Planen, Baustrahler – und wo die Fassade hinsollte, ist nichts: Der Schnee weht
// herein, und dahinter geht es fünfundzwanzig Stockwerke hinab.
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau, type Zimmer } from '../bau';
import { am, BRETTER, innen, KABINE, KARTON, LAGERRAUM, PLANE, ROHBAU, SACK, STAHLTRAEGER, VERSCHLAG } from '../stile';
import { koffer, lauert, lehnt, liegt, mitte, toter } from '../zimmer';

/** Baustrahler: das Gerät, und sein Licht ein Stück davor */
function strahler(b: Bau, x: number, z: number, dx: number, dz: number, defekt = false): void {
  b.deko('tu_strahler', x, z, 0.85);
  if (defekt) b.glimmt(x + dx, 1.9, z + dz, 8.5, [1.35, 0.72, 0.24], 'defekt', am(x, z));
  else {
    b.schein(x + dx, 1.9, z + dz, 8.6, [1.4, 0.76, 0.28]);
    b.schein(x, 1.5, z, 2.6, [0.7, 0.42, 0.16]);
  }
}
/** Nackte Birne in der Decke */
function birne(b: Bau, x: number, z: number, defekt: boolean): void {
  b.haengt('tu_birne', x, z, 0.28);
  if (defekt) b.glimmt(x, 2.1, z, 5.4, [1.1, 0.66, 0.26], 'defekt', am(x, z));
  else b.schein(x, 2.1, z, 5, [0.74, 0.44, 0.17]);
}
/** Lagerraum der Baustelle */
function verschlag(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1 } = r;
  if (rng() < 0.6) b.stell(SACK, rng() < 0.5 ? x0 : x1, rng() < 0.5 ? z0 : z1);
  if (rng() < 0.5) b.stell(BRETTER, x0 + 1, rng() < 0.5 ? z0 : z1);
  if (rng() < 0.4) b.stell(PLANE, x0 + 2, z0 + 1, x0 + 3, z0 + 1);
  if (rng() < 0.5) b.deko('tu_kegel', x0 + 0.8 + rng() * (x1 - x0), z0 + 0.8 + rng() * (z1 - z0), 0.5);
  toter(b, r, 0.28);
}

export function rohbau(): ArenaDef {
  const b = new Bau(52, 58);
  const unten = b.aufzug(KABINE, 22, 53, 'N');
  // ---- Verschläge aus Schalholz und Planen: 5 × 3
  const z = b.flure({ x: 6, z: 38, cols: 5, rows: 3, rw: 6, rd: 4, seed: 2525, mehr: 0.35, auf: 0.35, stil: (i) => (i === 6 || i === 12 ? { ...VERSCHLAG, dark: true } : VERSCHLAG) });
  const auf1 = b.tor(15, 37, 16, 37);
  z.forEach((r, i) => {
    verschlag(b, r);
    const m = mitte(b, r);
    if (i !== 6 && i !== 12) birne(b, m.x + 0.6, m.z, i % 4 === 1);
  });
  b.bild('tu_etage_25', 'N', 21.6, 48, 1.3, 0.95);
  lauert(b, z, [11, 'marauder', 1], [13, 'imp', 4], [10, 'brute', 1], [7, 'leaper', 4], [6, 'alb', 1], [3, 'pyro', 1], [4, 'rattler', 3], [0, 'imp', 4]);
  liegt(b, z, [14, { kind: 'waffe', waffe: 'superschrot' }], [10, { kind: 'mun', cal: 'zelle', zahl: 24 }], [6, { kind: 'heart' }], [0, { kind: 'waffe', waffe: 'plasmagewehr' }], [4, { kind: 'mun', cal: 'neun', zahl: 120 }]);

  // ---- Das offene Geschoss: Stützen, Säcke, kein Rand
  b.raum(ROHBAU, 5, 19, 30, 36);
  b.kante(4, 20, 4, 35);
  b.boden(T.TU_ESTRICH_SCHNEE, 5, 19, 6, 36);
  for (const n of [21.8, 25.2, 30.6, 34]) b.deko('tu_schranke', 5.35, n, 1.9, { face: [0, 1] });
  for (const x of [11, 24]) for (const n of [22, 28, 33]) b.block(STAHLTRAEGER, x, n);
  const altar1 = koffer(b, 18, 28);
  for (const [x0, n0, x1, n1] of [[14, 22, 15, 22], [21, 24, 21, 25], [14, 32, 14, 33], [27, 30, 28, 30], [8, 25, 8, 26]]) b.stell(SACK, x0, n0, x1, n1);
  b.stell(BRETTER, 20, 33, 23, 33);
  b.stell(PLANE, 27, 22, 27, 25);
  b.deko('tu_geruest', 18, 19.6, 3, { far: true });
  b.deko('tu_geruest', 23.4, 19.6, 3, { far: true });
  b.deko('tu_mischer', 9.4, 21, 1.6);
  strahler(b, 12.8, 20.6, 1, 2.4);
  strahler(b, 28.8, 34.6, -2, -2);
  strahler(b, 9, 34.4, 1.6, -2.4, true);
  strahler(b, 29, 21, -2, 1.6);
  birne(b, 18, 24.4, false), birne(b, 18, 31.6, true);
  for (const n of [23, 28, 33]) b.schein(5.6, 1.6, n, 6, [0.24, 0.34, 0.86]);
  b.haengt('tu_haken', 15, 26, 0.95);
  for (const [x, n] of [[7.4, 23.2], [7.2, 28.6], [7.6, 32.4], [20.4, 21.6]]) b.deko('tu_kegel', x, n, 0.5);
  b.deko('tu_toter_liegt', 22.6, 30.6, 1.7);
  b.flach('tu_spur', 21, 30.8, 2.6, 1.4);
  lehnt(b, 'O', 30, 26.6);

  // ---- Der Kran: Ecke ohne Wände, zwei Seiten offen
  const auf2 = b.tor(31, 28, 31, 29);
  b.raum({ ...ROHBAU, h: 5 }, 32, 20, 46, 36);
  b.kante(47, 21, 47, 35);
  b.kante(36, 37, 45, 37);
  b.boden(T.TU_ESTRICH_SCHNEE, 45, 20, 46, 36);
  b.boden(T.TU_ESTRICH_SCHNEE, 35, 35, 46, 36);
  for (const n of [22.6, 27.4, 32.6]) b.deko('tu_schranke', 46.65, n, 1.9, { face: [0, 1] });
  for (const x of [38, 43]) b.deko('tu_schranke', x, 36.65, 1.9, { face: [1, 0] });
  const altar2 = koffer(b, 39, 28);
  for (const [x, n] of [[35, 23], [43, 23], [35, 33], [43, 33]]) b.block(STAHLTRAEGER, x, n);
  b.haengt('tu_haken', 42, 27, 0.95);
  b.haengt('tu_haken', 36.6, 30.6, 0.95);
  b.stell(SACK, 38, 23, 40, 23), b.stell(SACK, 38, 32, 39, 32);
  b.stell(PLANE, 33, 25, 33, 25);
  strahler(b, 33, 21, 2, 2);
  strahler(b, 33, 35.4, 2, -2, true);
  strahler(b, 44.6, 21.4, -1.8, 1.8);
  for (const [x, n] of [[46, 25], [46, 31], [40, 36]]) b.schein(x, 1.6, n, 6.4, [0.24, 0.34, 0.9]);
  b.deko('tu_mischer', 36, 21, 1.6);
  b.deko('tu_kegel', 44.6, 29.6, 0.5), b.deko('tu_kegel', 41.4, 34.8, 0.5);
  b.deko('tu_toter', 42, 31.6, 0.95);

  // ---- Hinter den Planen: ein Irrgarten aus Tuch, hindurch fällt das Licht der Strahler
  const auf3 = b.tor(39, 19, 40, 19);
  b.raum(ROHBAU, 14, 5, 46, 18);
  b.kante(15, 4, 45, 4);
  b.boden(T.TU_ESTRICH_SCHNEE, 14, 5, 46, 5);
  for (let x = 17; x < 46; x += 4.5) b.deko('tu_schranke', x, 5.35, 1.9, { face: [1, 0] });
  const altar3 = koffer(b, 29, 11);
  for (const [x0, n0, x1, n1] of [[20, 8, 20, 11], [23, 14, 26, 14], [33, 14, 36, 14], [37, 7, 37, 10], [42, 9, 42, 12], [24, 7, 25, 7], [17, 14, 17, 15]]) b.stell(PLANE, x0, n0, x1, n1);
  for (const x of [23, 34, 40]) b.block(STAHLTRAEGER, x, 9);
  b.stell(SACK, 31, 16, 32, 16), b.stell(SACK, 44, 7, 44, 8), b.stell(KARTON, 14, 18);
  strahler(b, 21.6, 16.6, 1, -2);
  strahler(b, 35, 6.6, -2, 2);
  strahler(b, 44.6, 16.6, -2, -2, true);
  strahler(b, 16, 7.4, 2, 1.6);
  birne(b, 29, 8.4, false), birne(b, 29, 14.4, false), birne(b, 39.4, 14.6, true);
  for (const x of [19, 27, 35, 43]) b.schein(x, 1.6, 5.8, 6, [0.24, 0.34, 0.86]);
  b.haengt('tu_haken', 32, 8.4, 0.95);
  b.haengt('tu_erhaengt', 25.4, 11, 0.85);
  b.deko('tu_geruest', 30, 18.4, 3, { far: true });
  b.deko('tu_toter_liegt', 35.4, 12, 1.7);
  lehnt(b, 'S', 26.4, 18, 'tu_toter_hut');
  b.funde.push({ x: 45.4, z: 13.6, kind: 'heart' }, { x: 15.5, z: 16.6, kind: 'mun', cal: 'zelle', zahl: 24 });
  b.bild('tu_exit', 'W', 14, 13.6, 2.5, 1);
  b.schein(14.8, 2.6, 13.6, 2.6, [0.1, 0.7, 0.4]);

  const oben = b.aufzug(KABINE, 10, 9, 'O');
  b.spiegel(5, 19, 30, 36, 0.55);
  b.spiegel(32, 20, 46, 36, 0.55);
  b.spiegel(14, 5, 46, 18, 0.55);
  // ---- Aufgaben und Abzweige
  b.lagerraum(2, LAGERRAUM, [8, 3, 12, 6], [13, 5, 13, 6], { segen: true, waffe: 'gravitation' }, 3.5);
  b.auftrag(2, 'durchhalten');
  // ---- Hinterhalte
  b.hinterhalt('decke', 20, 40, [['rattler', 3], ['imp', 3]]);
  b.hinterhalt('decke', 36, 16, [['leaper', 5]], 2);
  return b.def({
    id: 'turm-rohbau',
    name: 'UNFINISHED',
    where: 'ON FLOOR 25',
    theme: innen([0.032, 0.036, 0.07], [0.125, 0.135, 0.19], 0.014),
    himmel: 'stadt_25',
    musicKey: 2,
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'THE SCAFFOLDING', waves: 0, start: { x: 24, z: 50.5, yaw: -Math.PI / 2 }, altar: unten.altar, back: unten.tor, forth: auf1, tip: 'HARD HATS MUST BE WORN' },
      { name: 'THE OPEN FLOOR', waves: 1, start: { x: 16, z: 35.4, yaw: -Math.PI / 2 }, altar: altar1, back: auf1, forth: auf2, tip: 'THERE IS NO WALL OVER THERE' },
      { name: 'THE CRANE', waves: 1, start: { x: 33.4, z: 29, yaw: 0 }, altar: altar2, back: auf2, forth: auf3 },
      { name: 'BEHIND THE TARPS', waves: 1, start: { x: 40, z: 17.4, yaw: -Math.PI / 2 }, altar: altar3, back: auf3, forth: oben.tor },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor },
    ],
    turm: {
      label: 'FLOOR 25',
      raum: 'baustelle',
      gas: 8,
      vor: 10,
      plaene: [
        { cost: 76, rate: 1.05, room: 0.75, shape: 'rush' },
        { cost: 80, rate: 1.1, room: 0.75, shape: 'steady' },
        { cost: 90, rate: 1.15, room: 0.8, shape: 'swell' },
      ],
      fuersten: [],
      gepaeck: ['flinte', 'uzi', 'uzi', 'doppelflinte', 'dumdum', 'granatwerfer', 'spreng', 'laser'],
    },
  });
}
