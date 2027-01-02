// FLOOR 20: die Sicherheitszentrale. Zellen, ein Leitstand mit dem Lageplan der ganzen Etage, die Waffenkammer. Unter der Decke hängen Geschütze, die
// auf alles halten, was keinen Ausweis trägt – bis man im Leitstand ans Pult tritt (geschuetz.ts).
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau } from '../bau';
import { BLAU, GOLDLICHT, innen, KABINE, KALT, LAGERRAUM, LEITPULT, LEITSTAND, TUERKIS, WACHE, WACHE_DUNKEL, WAFFENKAMMER, WAFFENSCHRANK, WEISS, ZELLE, ZELLENTRAKT } from '../stile';
import { koffer, lauert, lehnt, licht, liegt, mitte, schaltkasten, verhoer, wachraum, wachstube } from '../zimmer';

export function wache(): ArenaDef {
  const b = new Bau(50, 54);
  const unten = b.aufzug(KABINE, 22, 49, 'N');
  // ---- Die Verhörzimmer: 6 × 3
  const z = b.flure({ x: 4, z: 37, cols: 6, rows: 3, rw: 5, rd: 3, seed: 2020, mehr: 0.36, auf: 0.2, tueren: 0.35, glas: 0.16, stil: (i) => (i === 5 || i === 12 ? WACHE_DUNKEL : WACHE) });
  const auf1 = b.tor(11, 36, 12, 36);
  const reden = [2, 7, 10, 17];
  z.forEach((r, i) => {
    // (wo man ankommt, steht nichts im Weg)
    if (i === 13) wachraum(b, r);
    else if (i !== 15) (reden.includes(i) ? verhoer : wachstube)(b, r);
    if (i === 5 || i === 12) return;
    licht(b, r, reden.includes(i) ? GOLDLICHT : i % 2 ? KALT : WEISS, 0.2, 0.06);
  });
  b.leuchte(GOLDLICHT, 36, 38, 'zuckt');
  b.bild('tu_etage_20', 'N', 26.3, 45, 1.3, 0.95);
  for (const i of [8, 4]) b.geschuetz((z[i].x0 + z[i].x1 + 1) / 2, (z[i].z0 + z[i].z1 + 1) / 2);
  lauert(b, z, [14, 'grunt', 4], [17, 'marauder', 1], [12, 'wraith', 2], [7, 'rattler', 2], [5, 'leaper', 4], [3, 'imp', 5], [0, 'grunt', 4]);
  liegt(b, z, [17, { kind: 'mun', cal: 'schrot', zahl: 18 }], [12, { kind: 'heart' }], [5, { kind: 'mun', cal: 'dumdum', zahl: 30 }], [4, { kind: 'mun', cal: 'neun', zahl: 90 }], [6, { kind: 'mun', cal: 'granate', zahl: 5 }]);

  // ---- Der Zellentrakt
  b.raum(ZELLENTRAKT, 4, 21, 30, 35);
  const altar1 = koffer(b, 17, 28);
  for (const [x, n] of [[8, 24], [22, 24], [8, 31], [22, 31]]) b.block(ZELLE, x, n, x + 3, n + 1);
  b.boden(T.TU_SI_LINIE, 7, 23, 12, 23), b.boden(T.TU_SI_LINIE, 21, 23, 26, 23), b.boden(T.TU_SI_LINIE, 7, 33, 12, 33), b.boden(T.TU_SI_LINIE, 21, 33, 26, 33);
  b.geschuetz(17, 23.6), b.geschuetz(28, 28);
  b.haengt('tu_gekettet', 14.4, 24.6, 0.85), b.haengt('tu_gekettet', 19.8, 32, 0.85), b.haengt('tu_gekettet', 6, 28, 0.85);
  b.deko('tu_toter_liegt', 12.6, 29.6, 1.7), b.flach('tu_spur', 13.8, 29.4, 2.6, 0.2);
  lehnt(b, 'O', 30, 32.5, 'tu_toter_wache');
  b.raster(KALT, 5, 22, 30, 35, { dx: 6, dz: 5, defekt: 0.22, aus: 0.1, seed: 5, k: 0.95 });
  b.raster(GOLDLICHT, 9, 25, 27, 33, { dx: 8, dz: 7, seed: 8, k: 0.75 });
  b.funde.push({ x: 29.4, z: 21.7, kind: 'mun', cal: 'schrot', zahl: 18 }, { x: 4.7, z: 21.7, kind: 'heart' });

  // ---- Der Leitstand: Wände voller Schirme, der Lageplan, das Pult
  const auf2 = b.tor(31, 28, 31, 29);
  b.raum(LEITSTAND, 32, 18, 46, 35);
  const schirmwand = (k: number, x: number, n: number): number | undefined => (k === 1 || k === 2 ? T.TU_SI_SCHIRM0 + ((x + n + k) & 1) : undefined);
  b.tafel(47, 20, 47, 33, schirmwand), b.tafel(35, 17, 36, 17, schirmwand), b.tafel(43, 17, 46, 17, schirmwand);
  for (const n of [22, 26.5, 31]) b.schein(45.4, 1.8, n, 5, [0.14, 0.6, 0.68]);
  b.anzeige('lage', 'N', 40, 18, 0.95, 3.5);
  b.block(LEITPULT, 38, 21, 41, 21), b.block(LEITPULT, 37, 21, 37, 22), b.block(LEITPULT, 42, 21, 42, 22);
  b.pult(40, 23.2);
  b.deko('tu_wachmann', 38.7, 22.6, 1);
  b.bild('tu_umschalten', 'O', 46, 25, 3.3, 2.6);
  b.schein(45, 3.3, 25, 4.6, [0.2, 0.7, 0.85]);
  const altar2 = koffer(b, 40, 29);
  for (const n of [26, 32]) b.stell(LEITPULT, 34, n, 35, n), b.stell(LEITPULT, 44, n, 45, n);
  b.geschuetz(35.5, 24), b.geschuetz(44, 33);
  b.haengt('tu_kabel', 36.4, 31.6, 0.62), b.haengt('tu_erhaengt', 44.4, 28.6, 0.85);
  lehnt(b, 'S', 37.6, 35, 'tu_toter_wache');
  b.raster(TUERKIS, 33, 19, 46, 35, { dx: 6, dz: 6, defekt: 0.2, seed: 2, k: 0.75 });
  b.raster(GOLDLICHT, 36, 25, 44, 33, { dx: 7, dz: 7, seed: 3, k: 0.8 });
  b.funde.push({ x: 46.3, z: 34.6, kind: 'mun', cal: 'dumdum', zahl: 30 }, { x: 32.7, z: 34.5, kind: 'heart' });

  // ---- Die Waffenkammer
  const auf3 = b.tor(33, 17, 34, 17);
  b.raum(WAFFENKAMMER, 10, 4, 42, 16);
  const altar3 = koffer(b, 25, 10);
  for (const x of [13, 19, 28, 36]) b.stell(WAFFENSCHRANK, x, 4, x + 2, 4);
  for (const [x, n] of [[16, 8], [16, 11], [31, 8], [31, 11]]) b.stell(WAFFENSCHRANK, x, n, x, n + 1);
  for (const [x, n] of [[21, 16], [28, 16], [38, 9]]) b.stell(LEITPULT, x, n, x + 1, n);
  b.boden(T.TU_SI_LINIE, 20, 7, 29, 7), b.boden(T.TU_SI_LINIE, 20, 12, 29, 12);
  for (const [x, n] of [[12.4, 14.4], [13.5, 14.2], [35, 13.6], [41.4, 8.4]]) b.deko('tu_munkiste', x, n, 0.95);
  b.geschuetz(20, 10), b.geschuetz(37, 7), b.geschuetz(29.5, 13);
  b.bild('tu_waffenkammer', 'N', 25, 4, 2.3, 3.4);
  b.schein(25, 2.4, 5.4, 5.4, [0.2, 0.62, 0.8]);
  b.bild('tu_sicherheit', 'S', 24.5, 16, 2.2, 4.4);
  b.schein(24.5, 2.3, 14.2, 5, [0.8, 0.52, 0.16]);
  b.deko('tu_toter_wache', 33.4, 10, 0.95), b.flach('tu_spur', 32.6, 10.6, 2.4, 2);
  b.deko('tu_toter_liegt', 18, 13.4, 1.7);
  b.haengt('tu_gekettet', 39.6, 12.6, 0.85);
  b.raster(KALT, 11, 5, 42, 15, { dx: 6, dz: 5, defekt: 0.2, seed: 6, k: 0.9 });
  b.raster(BLAU, 14, 7, 40, 13, { dx: 9, dz: 6, seed: 9, k: 0.9 });
  b.bild('tu_exit', 'W', 10, 10, 2.5, 1);
  b.funde.push({ x: 41.5, z: 14.5, kind: 'waffe', waffe: 'doppelflinte' }, { x: 27, z: 5.6, kind: 'mun', cal: 'granate', zahl: 6 }, { x: 18.5, z: 5.6, kind: 'mun', cal: 'dumdum', zahl: 30 });

  const oben = b.aufzug(KABINE, 6, 8, 'O');
  b.spiegel(4, 21, 30, 35, 0.42);
  b.spiegel(32, 18, 46, 35, 0.46);
  b.spiegel(10, 4, 42, 16, 0.42);
  // ---- Aufgaben und Abzweige
  b.auftrag(0, 'kurier');
  b.lagerraum(2, LAGERRAUM, [44, 4, 47, 7], [43, 5, 43, 6], { kern: true }, 3.5);
  for (const i of [9, 2]) b.kamera(z[i].x0 + 2.5, z[i].z0 + 0.3, Math.PI / 2, 1.9);
  b.kamera(17.5, 21.3, Math.PI / 2, 5), b.kamera(25, 16.7, -Math.PI / 2, 4);
  for (const i of [6, 11]) b.alarm.push(mitte(b, z[i]));
  for (const [x, n] of [[5.5, 34], [29.5, 22], [11.5, 5.5], [41.5, 14]]) b.alarm.push({ x, z: n });
  // ---- Der Jäger: der Wärter, mit Beil und Haken
  b.jaeger({ type: 'flayer', name: 'THE WARDEN', tip: 'OUTRUN HIM - OR INTRODUCE HIM TO THE GUNS', x: 37.5, z: 46.5, hp: 240, lohn: 'segen' });
  // ---- Sprinkler (erst jetzt: Ihre Köpfe suchen sich freie Wand)
  for (const [x, n] of [[43, 18], [46, 22], [46, 31], [38, 35]]) schaltkasten(b, x, n);
  b.sprinkler(32, 18, 46, 35);
  return b.def({
    id: 'turm-wache',
    name: 'SECURITY',
    where: 'ON FLOOR 20',
    theme: innen([0.032, 0.042, 0.052], [0.13, 0.15, 0.17], 0.015),
    musicKey: 1,
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'INTERROGATION', waves: 0, start: { x: 24, z: 46.3, yaw: -2.4 }, altar: unten.altar, back: unten.tor, forth: auf1, tip: 'THE CEILING IS ARMED' },
      { name: 'THE CELL BLOCK', waves: 1, start: { x: 12, z: 34.3, yaw: -Math.PI / 2 + 0.5 }, altar: altar1, back: auf1, forth: auf2, tip: 'NOT ALL OF THEM ARE LOCKED' },
      { name: 'THE CONTROL ROOM', waves: 1, start: { x: 33.5, z: 29, yaw: -0.3 }, altar: altar2, back: auf2, forth: auf3, tip: 'STAND AT THE CONSOLE - THE GUNS WILL BE YOURS' },
      { name: 'THE ARMORY', waves: 1, start: { x: 34, z: 15.3, yaw: -Math.PI / 2 - 0.5 }, altar: altar3, back: auf3, forth: oben.tor },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor },
    ],
    turm: {
      label: 'FLOOR 20',
      raum: 'wache',
      gas: 4,
      vor: 8,
      wachdienst: [[['leaper', 3]], [['marauder', 1], ['leaper', 1]]],
      plaene: [
        { cost: 60, rate: 1, room: 0.65, shape: 'steady' },
        { cost: 58, rate: 1, room: 0.6, shape: 'surges' },
        { cost: 72, rate: 1.05, room: 0.75, shape: 'swell' },
      ],
      fuersten: [],
      gepaeck: ['flinte', 'uzi', 'uzi', 'doppelflinte', 'dumdum', 'granatwerfer', 'spreng'],
    },
  });
}
