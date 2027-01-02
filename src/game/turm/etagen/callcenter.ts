// FLOOR 09: das Callcenter. Ein einziger großer Saal voller Kojen, Aubergine und Flieder; in jeder zweiten sitzt noch jemand, das Kabel um den Hals,
// und jedes Telefon blinkt. An der Stirnwand zählt eine Tafel, wer noch in der Leitung ist (schirm.ts).
import type { ArenaDef } from '../../arena-def';
import { Bau } from '../bau';
import { BLAU, CALL, CALL_DUNKEL, CALLKOJE, CALLSAAL, innen, KABINE, KALT, KUEBEL, PULT, SOFA, TISCH, VIOLETT, WEISS } from '../stile';
import { callkojen, callzimmer, koffer, kopierraum, lauert, lehnt, licht, liegt, mitte, monitor, pause, schaltkasten, telefonplatz, wachraum } from '../zimmer';

export function callcenter(): ArenaDef {
  const b = new Bau(50, 54);
  const unten = b.aufzug(KABINE, 18, 49, 'N');
  // ---- Die Schulungsräume: 6 × 2
  const z = b.flure({ x: 4, z: 39, cols: 6, rows: 2, rw: 6, rd: 4, seed: 909, mehr: 0.34, auf: 0.2, tueren: 0.4, glas: 0.45, stil: (i) => (i === 5 || i === 6 ? CALL_DUNKEL : CALL) });
  const auf1 = b.tor(34, 38, 35, 38);
  z.forEach((r, i) => {
    (i === 10 ? wachraum : i === 9 ? pause : i === 3 ? kopierraum : callzimmer)(b, r);
    if (i !== 5 && i !== 6) licht(b, r, [WEISS, VIOLETT, KALT][i % 3], 0.22, 0.05);
  });
  b.leuchte(KALT, 41, 41, 'zuckt');
  b.bild('tu_etage_9', 'N', 22.4, 44, 1.3, 0.95);
  lauert(b, z, [9, 'grunt', 3], [6, 'skull', 3], [11, 'leaper', 2], [5, 'spitter', 2], [1, 'imp', 4], [3, 'grunt', 3]);
  liegt(b, z, [11, { kind: 'mun', cal: 'neun', zahl: 70 }], [6, { kind: 'mun', cal: 'schrot', zahl: 14 }], [5, { kind: 'heart' }], [0, { kind: 'mun', cal: 'neun', zahl: 60 }]);

  // ---- Der Saal
  b.raum(CALLSAAL, 6, 19, 44, 37);
  b.fenster(5, 21, 5, 35);
  b.fenster(45, 21, 45, 35);
  const altar1 = koffer(b, 25, 28);
  for (const [x, n] of [[9, 22], [17, 22], [28, 22], [9, 28], [36, 28], [9, 34], [17, 34], [27, 34], [37, 34]]) callkojen(b, x, n);
  b.stell(CALLKOJE, 18, 27, 18, 29), b.stell(CALLKOJE, 31, 27, 31, 29);
  b.anzeige('schleife', 'N', 25, 19, 1.55, 5);
  // der Glaskasten des Teamleiters: Er sah jeden, und jeder sah ihn
  b.glasraum(CALLSAAL, PULT, 36, 20, 43, 25, [[39, 25]]);
  b.stell(TISCH, 39, 22, 40, 22);
  monitor(b, 40, 22.5, 'a');
  b.deko('tu_leiter', 41.8, 23.4, 1.2);
  b.flach('tu_spur', 41, 23.8, 2, 2);
  b.glimmt(39.5, 2.6, 22.6, 5.5, [0.95, 0.3, 0.85], 'atmet');
  for (const [x, n] of [[6, 19], [44, 37], [6, 37]]) if (b.stell(KUEBEL, x, n)) b.deko('tu_ficus', x + 0.5, n + 0.5, 1.15, { y: 0.45 });
  b.deko('tu_toter_liegt', 21.6, 30.6, 1.7);
  b.flach('tu_spur', 22.8, 30.4, 2.6, 0.1);
  b.flach('tu_papier', 15.6, 25.6, 1.8, 1), b.flach('tu_papier', 33.6, 31.2, 1.8, 3);
  b.haengt('tu_erhaengt', 15.2, 30.6, 0.85), b.haengt('tu_erhaengt', 34.4, 23.4, 0.85);
  lehnt(b, 'N', 15, 19, 'tu_toter_hut');
  b.raster(WEISS, 8, 20, 43, 37, { dx: 6, dz: 6, defekt: 0.16, aus: 0.08, seed: 6, k: 1.25 });
  b.raster(VIOLETT, 11, 23, 41, 35, { dx: 10, dz: 6, defekt: 0.1, seed: 7, k: 0.9 });
  for (const n of [23, 28, 33]) b.schein(6.6, 1.8, n, 4.4, [0.18, 0.22, 0.62]), b.schein(43.4, 1.8, n, 4.4, [0.18, 0.22, 0.62]);
  b.funde.push({ x: 42.5, z: 21.6, kind: 'waffe', waffe: 'flinte' }, { x: 6.6, z: 25.4, kind: 'mun', cal: 'schrot', zahl: 14 }, { x: 43.6, z: 31, kind: 'heart' }, { x: 24.5, z: 36.4, kind: 'mun', cal: 'neun', zahl: 60 });

  // ---- Die Qualitätssicherung: Hier hörte jemand mit
  const auf2 = b.tor(14, 18, 15, 18);
  b.raum(CALLSAAL, 6, 4, 30, 17);
  b.fenster(5, 6, 5, 15);
  const altar2 = koffer(b, 18, 11);
  b.bild('tu_cares', 'N', 18, 4, 2.3, 5.4);
  b.schein(18, 1.6, 7.4, 6, [0.36, 0.22, 0.6]);
  b.bild('tu_bitte', 'S', 24, 17, 2.2, 2.9);
  b.schein(24, 2.3, 16, 4.4, [0.2, 0.6, 0.8]);
  for (const x of [8, 12, 22, 26]) telefonplatz(b, x, 6, 1);
  for (const [x, n] of [[10, 9], [25, 9]]) b.stell(CALLKOJE, x, n, x, n + 3);
  for (const [x, n] of [[11, 10], [23, 10]]) b.deko(x < 20 ? 'tu_anruf' : 'tu_aufgelegt', x + 0.6, n + 0.5, 1);
  b.stell(SOFA, 7, 16, 9, 16), b.stell(SOFA, 20, 16, 22, 16);
  b.deko('tu_leiter', 27.4, 13, 1.2);
  b.flach('tu_spur', 26.4, 13.4, 2.4, 1.4);
  b.deko('tu_toter_wache', 8.6, 16.4, 0.95, { y: 0.4 });
  b.haengt('tu_erhaengt', 13.4, 7.6, 0.85), b.haengt('tu_erhaengt', 21.6, 13.6, 0.85);
  b.flach('tu_papier', 14.6, 13.8, 1.8, 2);
  b.raster(WEISS, 7, 5, 30, 17, { dx: 6, dz: 5, defekt: 0.22, aus: 0.1, seed: 3, k: 1.1 });
  b.raster(KALT, 10, 8, 27, 15, { dx: 8, dz: 6, seed: 4, k: 0.55 });
  b.leuchte(BLAU, 29, 15);
  b.bild('tu_exit', 'O', 30, 10, 2.5, 1);
  b.funde.push({ x: 29.4, z: 4.7, kind: 'mun', cal: 'schrot', zahl: 12 }, { x: 6.7, z: 4.7, kind: 'ward' });

  const oben = b.aufzug(KABINE, 32, 8, 'W');
  b.spiegel(6, 19, 44, 37, 0.14);
  b.spiegel(6, 4, 30, 17, 0.16);
  // ---- Aufgaben und Abzweige
  b.auftrag(2, 'abschalten', [7.5, 4.7], [29, 4.8], [28.5, 16.6]);
  for (const i of [3, 4]) b.kamera(z[i].x0 + 3, z[i].z0 + 0.3, Math.PI / 2, 2.4);
  b.kamera(25, 19.4, Math.PI / 2, 5), b.kamera(18.5, 4.4, Math.PI / 2, 4);
  for (const i of [7, 2]) b.alarm.push(mitte(b, z[i]));
  for (const [x, n] of [[7.5, 31], [43, 26.5], [7.5, 15.5]]) b.alarm.push({ x, z: n });
  // ---- Sprinkler (erst jetzt: Ihre Köpfe suchen sich freie Wand)
  for (const [x, n] of [[12, 19], [31, 19], [12, 37], [36, 37]]) schaltkasten(b, x, n);
  b.sprinkler(6, 19, 43, 37);
  return b.def({
    id: 'turm-callcenter',
    name: 'THE CALL CENTRE',
    where: 'ON FLOOR 09',
    theme: innen([0.05, 0.04, 0.066], [0.16, 0.148, 0.185], 0.014),
    musicKey: 4,
    himmel: 'stadt_11',
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'TELEPHONE TRAINING', waves: 0, start: { x: 20, z: 46, yaw: -0.2 }, altar: unten.altar, back: unten.tor, forth: auf1 },
      { name: 'THE CALL FLOOR', waves: 2, start: { x: 35, z: 36.3, yaw: -Math.PI / 2 - 0.5 }, altar: altar1, back: auf1, forth: auf2, tip: 'ALL LINES ARE BUSY' },
      { name: 'QUALITY CONTROL', waves: 1, start: { x: 15, z: 16.3, yaw: -Math.PI / 2 }, altar: altar2, back: auf2, forth: oben.tor, tip: 'THIS CALL IS BEING RECORDED' },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor },
    ],
    turm: {
      label: 'FLOOR 09',
      raum: 'telefone',
      gas: 4,
      vor: 5,
      wachdienst: [[['skull', 4], ['grunt', 2]], [['leaper', 2]]],
      plaene: [
        { cost: 46, rate: 0.85, room: 0.6, shape: 'steady' },
        { cost: 50, rate: 0.9, room: 0.65, shape: 'surges' },
        { cost: 46, rate: 0.85, room: 0.55, shape: 'swell' },
      ],
      fuersten: [],
      gepaeck: ['flinte', 'uzi'],
    },
  });
}
