// THE ROOF: über allem. Landeplatz, das Wrack des Hubschraubers, der niemanden mehr abholt, Nachbartürme, der Mond. Drei Wellen, dann der Hausherr.
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau, type Moebel, type Stil } from '../bau';
import { am, innen, KABINE, KARTON, KLIMA } from '../stile';
import { koffer, lehnt } from '../zimmer';

const DACH: Stil = { h: 8, boden: (x, z) => (am(x, z) < 0.18 ? T.BU_BETON_NASS : am(x, z, 2) < 0.3 ? T.BU_KIES : T.BU_BETON), decke: T.BU_DECKE_D, wand: (k) => (k === 0 ? T.BU_METALL0 : k === 1 ? T.BU_METALL2 : T.BU_BETONW), offen: true };
const BRUESTUNG: Moebel = { h: 0.9, seite: T.BU_BRUESTUNG, oben: T.BU_KOJEO };
/** Was unter dem Rand liegt, sieht man nie; es hält nur den Blick offen */
const TIEFE: Moebel = { h: 0.1, seite: T.BU_DECKE_D, oben: T.BU_DECKE_D };
const nachbar = (h: number): Moebel => ({ h, seite: (x, z, dx) => T.BU_FASSADE + ((dx !== 0 ? z : x) & 1) + 2 * (Math.floor(am(x, z, h) * 2) & 1), oben: T.BU_DACHP, hoch: (k, x, z) => T.BU_FASSADE + Math.floor(am(x, z, k) * 4) });

export function dach(): ArenaDef {
  const W = 50,
    H = 50;
  const b = new Bau(W, H);
  // ---- ringsum nichts, und darin die Nachbarn
  b.aussen(DACH, TIEFE, 0, 0, W - 1, H - 1);
  for (const [x0, z0, x1, z1, h] of [[1, 1, 6, 5, 6], [13, 0, 17, 2, 4], [32, 0, 38, 3, 7.5], [44, 4, 48, 10, 4.5], [45, 20, 49, 25, 7], [43, 33, 47, 38, 3.5], [0, 14, 3, 19, 4], [0, 27, 4, 33, 7], [3, 43, 9, 48, 5], [36, 45, 41, 49, 6]]) b.aussen(DACH, nachbar(h), x0, z0, x1, z1);
  b.aussen(DACH, BRUESTUNG, 9, 9, 39, 38);
  b.mauer(21, 38, 28, 43);
  b.raumAuf(DACH, 10, 10, 38, 37);
  // ---- das Aufzughaus
  b.mauer(21, 35, 28, 43);
  const unten = b.aufzug(KABINE, 23, 39, 'N');
  b.raum(DACH, 24, 35, 25, 37);

  // ---- der Landeplatz
  const altar = koffer(b, 25, 23);
  b.flach('tu_landeplatz', 25, 23, 13);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    b.glimmt(25 + Math.cos(a) * 6.9, 0.35, 23 + Math.sin(a) * 6.9, 3.2, i % 2 ? [0.15, 0.75, 1] : [1, 0.62, 0.2], 'atmet', i / 12);
  }
  b.deko('tu_wrack', 15.5, 14.5, 6.4, { far: true });
  b.glimmt(15.5, 1, 15.6, 7, [1, 0.5, 0.14], 'defekt', 0.2);
  b.deko('', 15, 14.6, 1, { emit: 'steam', y: 1.2 });
  b.block(KLIMA, 14, 14, 16, 14);
  // ---- Aufbauten
  for (const [x, z] of [[33, 13], [35, 13], [33, 16], [35, 16], [12, 30], [12, 33], [15, 33]]) {
    b.stell(KLIMA, x, z, x + 1, z + 1);
    b.deko('', x + 1, z + 1, 1, { emit: 'steam', y: 1.1 });
  }
  for (const [x, z] of [[36, 31], [37, 31], [37, 32]]) b.stell(KARTON, x, z);
  b.deko('tu_antenne', 36.5, 27, 1.7, { far: true });
  b.glimmt(36.5, 4, 27, 8, [1, 0.25, 0.8], 'alarm');
  b.deko('tu_antenne', 11.5, 22, 1.4, { far: true });
  b.deko('tu_schuessel', 33, 34.5, 1.6);
  b.deko('tu_schuessel', 20, 11.4, 1.5);
  b.bild('tu_hoeher', 'S', 26.9, 34, 1, 2);
  for (const x of [23, 27]) b.schein(x, 2.4, 33.6, 6, [0.95, 0.62, 0.28]);
  for (const [x, z] of [[11, 11], [37, 11], [11, 36], [37, 36]]) b.schein(x, 1.6, z, 6.5, [0.2, 0.4, 0.95]);
  b.deko('tu_toter_liegt', 30, 27, 1.7);
  b.flach('tu_spur', 29, 26, 2.6, 0.7);
  lehnt(b, 'S', 22, 34, 'tu_toter_wache');
  lehnt(b, 'W', 10, 26);
  b.flach('tu_scherben', 17, 17, 1.8);
  b.strings.push({ ax: 22, ay: 3.4, az: 34.6, bx: 36.5, by: 3.6, bz: 27, bulbs: 18, sag: 1, cols: [[1, 0.72, 0.28], [0.3, 0.8, 1], [1, 0.35, 0.8]] });
  b.funde.push({ x: 35.5, z: 34.5, kind: 'waffe', waffe: 'gravitation' }, { x: 12, z: 17.5, kind: 'waffe', waffe: 'plasma' }, { x: 19.5, z: 33.4, kind: 'mun', cal: 'rakete', zahl: 6 }, { x: 31, z: 12, kind: 'mun', cal: 'gurt', zahl: 120 }, { x: 37, z: 21, kind: 'heart' });

  b.spiegel(10, 10, 38, 37, 0.5);
  return b.def({
    id: 'turm-dach',
    name: 'THE ROOF',
    where: 'ON THE ROOF',
    theme: {
      ...innen([0.05, 0.05, 0.13], [0.15, 0.16, 0.25], 0.008),
      moonCol: [0.3, 0.33, 0.48],
      moonDir: [0, 0.55, -0.83],
    },
    musicKey: 5,
    himmel: 'stadt',
    boss: 'THE LANDLORD',
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'THE ROOF', waves: 3, start: { x: 25, z: 33.5, yaw: -Math.PI / 2 }, altar, back: unten.tor, tip: 'NOTHING ABOVE YOU BUT HIM', boss: 'THE LANDLORD' },
    ],
    turm: {
      etage: 5,
      label: 'THE ROOF',
      vor: 15,
      plaene: [
        { cost: 120, rate: 1.4, room: 0.9, shape: 'steady' },
        { cost: 135, rate: 1.5, room: 0.95, shape: 'surges' },
        { cost: 110, rate: 1.2, room: 0.8, shape: 'swell' },
      ],
      fuersten: [2],
      gepaeck: ['flinte', 'uzi', 'uzi', 'doppelflinte', 'dumdum', 'superschrot', 'granatwerfer', 'plasmagewehr', 'laser', 'chaingun', 'raketenwerfer'],
      dach: true,
    },
  });
}
