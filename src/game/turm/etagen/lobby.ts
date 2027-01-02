// LOBBY: die Halle des Corvin Tower am Weihnachtsabend. Blanker Marmor, Säulen, warmes Licht, in der Mitte der Baum der Feier – auf seiner
// Spitze steckt kein Stern. Hinter dem Empfang die Aufzüge. Eine Welle, damit man hineinfindet.
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau } from '../bau';
import { GOLDLICHT, innen, KABINE, KARTON, KARTON2, KUEBEL, LOBBY, LOBBY_NEBEN, SAEULE, SOFA, SPOT, TISCH, TRESEN, WEISS } from '../stile';
import { koffer, lehnt, monitor } from '../zimmer';

export function lobby(): ArenaDef {
  const b = new Bau(34, 38);
  // ---- Räume
  b.raum(LOBBY, 4, 9, 29, 30);
  b.raum(LOBBY_NEBEN, 2, 3, 8, 7); // Überwachung
  b.raum(LOBBY_NEBEN, 25, 3, 31, 7); // Poststelle
  b.raum(LOBBY_NEBEN, 5, 8, 6, 8);
  b.raum(LOBBY_NEBEN, 27, 8, 28, 8);
  // (Scheiben zwischen ihnen und der Halle)
  b.glaswand(LOBBY_NEBEN, 4, 8, 4, 8);
  b.glaswand(LOBBY_NEBEN, 7, 8, 8, 8);
  b.glaswand(LOBBY_NEBEN, 26, 8, 26, 8);
  b.glaswand(LOBBY_NEBEN, 29, 8, 29, 8);
  const unten = b.aufzug(KABINE, 15, 32, 'N');
  const oben = b.aufzug(KABINE, 15, 4, 'S');
  // der Aufzug oben liegt in einer Nische hinter dem Empfang
  b.raum(LOBBY, 14, 8, 19, 8);

  // ---- der Empfang, davor der Baum, davor der Koffer
  b.block(TRESEN, 12, 12, 21, 12);
  b.block(TRESEN, 12, 11, 12, 11);
  b.block(TRESEN, 21, 11, 21, 11);
  monitor(b, 14.5, 12.5, 'a');
  monitor(b, 19, 12.5, 'c');
  const altar = koffer(b, 17, 24);
  b.block(KUEBEL, 16, 16, 17, 17);
  b.deko('tu_baum', 17, 17, 2.7, { y: 0.35, frames: 3, rate: 2.2, far: true });
  b.deko('tu_geschenke', 15, 18.5, 1.3);
  b.deko('tu_geschenke', 19.3, 17.2, 1.1);
  b.glimmt(17, 2.4, 18.4, 7, [0.9, 0.62, 0.3], 'atmet', 0.3);
  b.schein(17, 1, 15.2, 5, [0.2, 0.5, 0.75]);
  for (const x of [10, 23]) for (const z of [14, 21, 27]) b.block(SAEULE, x, z);

  // ---- Wartezonen an den Fenstern
  b.fenster(3, 11, 3, 29);
  b.fenster(30, 11, 30, 29);
  for (const [x, d] of [[5, 1], [28, -1]] as const) {
    b.stell(SOFA, x, 17, x, 19);
    b.stell(SOFA, x, 24, x, 26);
    for (const z of [15, 22, 28]) if (b.stell(KUEBEL, x, z)) b.deko('tu_palme', x + 0.5, z + 0.5, 1.5, { y: 0.45 });
    b.deko('tu_stehlampe', x + 0.5 + d * 0.1, 20.6, 0.6);
    b.schein(x + 0.5 + d * 0.4, 1.7, 20.6, 4.6, [1, 0.62, 0.26]);
    b.deko('tu_stehlampe', x + 0.5 + d * 0.1, 27.4, 0.6);
    b.schein(x + 0.5 + d * 0.4, 1.7, 27.4, 4.6, [1, 0.62, 0.26]);
    for (const z of [13, 19, 25]) b.schein(x - d * 0.5, 1.9, z, 4.4, [0.2, 0.24, 0.62]);
  }

  // ---- Licht: Leuchter, Strahler über den Gängen, kaltes Licht an den Aufzügen
  b.haengt('tu_leuchter', 17, 21, 3.6);
  b.schein(17, 3.5, 21, 10, [1, 0.72, 0.38]);
  b.haengt('tu_leuchter', 8, 23, 2.3);
  b.schein(8, 3.6, 23, 6.5, [0.8, 0.55, 0.26]);
  b.haengt('tu_leuchter', 26, 23, 2.3);
  b.schein(26, 3.6, 23, 6.5, [0.8, 0.55, 0.26]);
  for (const x of [7, 12, 21, 26]) for (const z of [11, 16, 28]) b.leuchte(SPOT, x, z, undefined, 0.8);
  for (const x of [15, 18]) b.leuchte(WEISS, x, 9, x === 18 ? 'defekt' : undefined, 0.8);

  // ---- Schilder
  b.bild('tu_firma', 'N', 11.2, 9, 3.05, 3.9);
  b.schein(11.2, 2.2, 11.4, 4, [0.55, 0.36, 0.16]);
  b.bild('tu_etage_l', 'N', 20.9, 9, 1.35, 0.95);
  b.bild('tu_exit', 'S', 17, 30, 2.95, 1.1);
  b.schein(17, 3, 29.4, 2.6, [0.1, 0.7, 0.4]);
  b.bild('tu_party', 'N', 24, 9, 2.7, 3.1);
  b.schein(24, 2, 11, 4, [0.1, 0.36, 0.5]);
  b.bild('tu_hoho', 'N', 24, 9, 1.05, 2.4);
  for (const [x0, x1] of [[4, 11], [22, 30]]) for (const z of [13, 20, 26]) b.strings.push({ ax: x0, ay: 4.2, az: z, bx: x1, by: 4, bz: z, bulbs: 15, sag: 0.9, cols: [[1, 0.72, 0.28], [0.3, 0.8, 1], [1, 0.35, 0.8], [0.5, 1, 0.5]] });
  b.strings.push({ ax: 11, ay: 4.4, az: 21.5, bx: 23, by: 4.4, bz: 21.5, bulbs: 22, sag: 1, cols: [[1, 0.8, 0.4], [1, 0.95, 0.8]] });

  // ---- was von den Gästen blieb
  lehnt(b, 'N', 10, 9, 'tu_toter_wache');
  b.deko('tu_toter_hut', 13.4, 13.6, 0.95);
  b.deko('tu_toter_liegt', 22.5, 19.2, 1.7);
  b.flach('tu_spur', 21.4, 20, 2.4, 1.3);
  b.deko('tu_toter', 27.2, 21.4, 0.95);
  b.haengt('tu_erhaengt', 20.5, 14.2, 0.85);
  b.flach('tu_papier', 14, 14.2, 1.6, 0.6);
  b.flach('tu_scherben', 7, 26, 1.7, 2);
  b.deko('tu_warnschild', 20, 27.3, 0.5);

  // ---- Überwachung: eine Wand voller Bildschirme
  b.tafel(2, 2, 8, 2, (k, x) => (k < 2 && x > 2 && x < 8 ? T.BU_VIDEO + (1 - k) * 2 + (x & 1) : undefined));
  b.schein(5, 1.4, 3.8, 5, [0.12, 0.72, 0.58]);
  b.stell(TISCH, 3, 5, 4, 5);
  monitor(b, 4, 5.5, 'b');
  lehnt(b, 'O', 8, 5.4, 'tu_toter_wache');
  b.leuchte(WEISS, 6, 6, 'zuckt');
  // ---- Poststelle
  for (const [x, z] of [[25, 3], [26, 3], [30, 3], [31, 3], [31, 4], [31, 7]]) b.stell(am2(x, z) ? KARTON2 : KARTON, x, z);
  b.leuchte(GOLDLICHT, 28, 5, 'defekt', 0.7);
  lehnt(b, 'W', 25, 6.5);

  b.funde.push({ x: 6.5, z: 6.5, kind: 'waffe', waffe: 'flinte' }, { x: 28.6, z: 5.4, kind: 'mun', cal: 'schrot', zahl: 12 }, { x: 29.5, z: 6.5, kind: 'heart' });

  b.spiegel(4, 9, 29, 30, 0.85);
  // ---- Aufgaben und Abzweige
  b.geisel(5.5, 6.6, 'leben', 'a', 'grunt', 1);
  return b.def({
    id: 'turm-lobby',
    name: 'CORVIN TOWER',
    where: 'IN THE LOBBY',
    theme: innen([0.05, 0.035, 0.03], [0.17, 0.145, 0.13], 0.014),
    himmel: 'stadt_lobby',
    musicKey: 0,
    stations: [
      { name: 'THE ENTRANCE', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor, himmel: null },
      { name: 'THE LOBBY', waves: 1, start: { x: 17, z: 28.5, yaw: -Math.PI / 2 }, altar, back: unten.tor, forth: oben.tor, himmel: null, tip: 'CLEAR THE HALL - THE ELEVATORS ARE BEHIND THE DESK' },
      { name: 'THE ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor, himmel: null },
    ],
    turm: {
      label: 'LOBBY',
      raum: 'halle',
      gas: 3,
      vor: 1,
      plaene: [{ cost: 22, rate: 0.55, room: 0.45, shape: 'steady' }],
      fuersten: [],
      gepaeck: [],
    },
  });
}
const am2 = (x: number, z: number): boolean => (x + z) % 2 === 0;
