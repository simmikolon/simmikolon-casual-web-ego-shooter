// Turmsturm, Etage 2: das Großraumbüro. Kühles Licht, Teppich, Stellwände – im Norden die Schreibtischreihen,
// im Süden die Empfangshalle mit dem Depot, dazwischen der Kern mit Aufzügen und Treppenhäusern, links und
// rechts davon Einzelbüros, Teeküche und Kopierraum.
//
// Man kommt mit dem Aufzug an der Südseite des Kerns an; der Aufzug nach oben liegt an seiner Nordseite.
import { T } from '../../art/tiles/ids';
import type { ArenaDef, LightDef, PropDef } from '../arena-def';
import { FloorPlan, TW_ALERT, TW_COOL, TW_PALE, TW_WARM, onWall, shine } from './kit';
import { TOWER_THEME, checkFloor } from './common';

const W = 48,
  D = 36;

function plan(): FloorPlan {
  const p = new FloorPlan(W, D);
  // ---- Norden: das Großraumbüro, eine hohe Halle über die ganze Breite
  p.box(1, 1, 46, 12, ':');
  // ---- Süden: die Empfangshalle
  p.box(1, 23, 46, 34, 'm');
  // ---- die beiden Gänge links und rechts am Kern vorbei
  p.box(15, 13, 17, 22, 'c');
  p.box(30, 13, 32, 22, 'c');

  // ---- der Kern: Aufzüge und Treppenhäuser
  p.box(18, 13, 29, 22, 'K');
  // Ankunft: die Kabine an der Südseite
  p.box(19, 20, 20, 21, 'l');
  p.door(19, 22, 20, 22, T.TW_LIFT_UP);
  // Aufzug nach oben: an der Nordseite
  p.box(27, 14, 28, 15, 'l');
  p.door(27, 13, 28, 13, T.TW_LIFT_UP);
  // Treppenhäuser: West und Ost
  p.box(19, 14, 21, 17, 's');
  p.door(18, 15, 18, 16, T.TW_STAIR_UP);
  p.box(26, 18, 28, 21, 's');
  p.door(29, 19, 29, 20, T.TW_STAIR_UP);
  // Bildschirme und Bilder an den Kernwänden
  p.mark(21, 13, T.TW_SCREEN);
  p.mark(24, 13, T.TW_SCREEN);
  p.mark(23, 22, T.TW_ART);
  p.mark(26, 22, T.TW_ART);

  // ---- Westflügel: vier Einzelbüros, zum Gang hin verglast
  for (const [x0, z0, x1, z1] of [
    [1, 14, 6, 17],
    [8, 14, 13, 17],
    [1, 19, 6, 21],
    [8, 19, 13, 21],
  ]) p.box(x0, z0, x1, z1, '.');
  p.box(14, 13, 14, 22, 'G');
  // Durchgänge: zum Gang, zur Halle, zum Empfang und untereinander
  p.box(14, 15, 14, 16, '.');
  p.box(14, 19, 14, 20, '.');
  p.box(3, 13, 4, 13, '.');
  p.box(3, 22, 4, 22, '.');
  p.box(7, 15, 7, 16, '.');
  p.box(7, 19, 7, 20, '.');
  p.desk(1, 16, 3, 16);
  p.put(6, 14, 6, 14, 'k');
  p.put(6, 17, 6, 17, 'k');
  p.plant(1, 14);
  p.desk(10, 14, 11, 14);
  p.put(8, 17, 9, 17, 'k');
  p.desk(11, 17, 12, 17);
  p.plant(13, 17);
  p.desk(1, 19, 2, 19);
  p.put(1, 21, 1, 21, 'k');
  p.put(6, 21, 6, 21, 'k');
  p.desk(10, 21, 12, 21);
  p.put(9, 19, 9, 19, 'k');
  p.plant(13, 21);

  // ---- Ostflügel: Teeküche (gefliest) und Kopierraum
  p.box(34, 14, 46, 17, 't');
  p.box(34, 19, 46, 21, '.');
  p.box(33, 15, 33, 16, 't');
  p.box(43, 13, 44, 13, 't');
  p.box(38, 18, 39, 18, '.');
  p.box(33, 19, 33, 20, '.');
  p.box(43, 22, 44, 22, '.');
  p.put(35, 14, 41, 14, 'r');
  p.put(46, 15, 46, 16, 'v');
  p.put(36, 16, 36, 16, 'T');
  p.put(41, 16, 41, 16, 'T');
  p.put(36, 21, 37, 21, 'x');
  p.put(40, 19, 42, 19, 'k');
  p.put(46, 19, 46, 21, 'k');

  // ---- das Großraumbüro: Reihen aus Schreibtischen mit einer Stellwand dazwischen, dahinter kleinere Inseln
  for (const x of [5, 13, 21, 29, 37]) {
    p.desk(x, 3, x + 3, 3);
    p.put(x, 4, x + 3, 4, 'q');
    p.desk(x, 5, x + 3, 5);
  }
  for (const x of [9, 17, 33, 41]) {
    p.put(x, 8, x + 2, 8, 'q');
    p.desk(x, 9, x + 2, 9);
  }
  // Stützen, Schränke an den Stirnseiten, Grün in den Ecken
  for (const x of [12, 24, 36]) p.box(x, 7, x, 7, 'P');
  p.put(1, 5, 1, 8, 'k');
  p.put(46, 4, 46, 5, 'x');
  p.put(46, 7, 46, 9, 'k');
  p.plant(1, 1);
  p.plant(46, 1);
  p.plant(1, 12);
  p.plant(46, 12);

  // ---- die Empfangshalle: Tresen, dahinter die Marmorwand mit dem Namen des Hauses
  p.put(22, 28, 26, 28, 'r');
  p.put(22, 29, 22, 29, 'r');
  p.put(26, 29, 26, 29, 'r');
  p.box(22, 31, 26, 31, 'M');
  p.mark(24, 31, T.TW_SIGN);
  // Sitzgruppe im Osten
  p.put(33, 27, 35, 27, 'o');
  p.put(34, 29, 34, 29, 'T');
  p.put(33, 31, 35, 31, 'o');
  p.plant(32, 27);
  p.plant(36, 31);
  // Besprechungsraum hinter Glas in der Südostecke
  p.box(38, 27, 46, 27, 'G');
  p.box(38, 28, 38, 34, 'G');
  p.box(39, 28, 46, 34, '.');
  p.box(38, 30, 38, 31, '.');
  p.box(42, 27, 43, 27, '.');
  p.put(41, 30, 44, 31, 'T');
  p.plant(46, 34);
  // Stützen der Halle, Wartebank am Westfenster, das Depot
  for (const [x, z] of [
    [7, 25],
    [16, 26],
    [31, 25],
    [7, 33],
    [16, 33],
    [30, 33],
  ]) p.box(x, z, x, z, 'P');
  p.put(1, 27, 1, 29, 'o');
  p.plant(1, 24);
  p.plant(1, 34);
  p.put(11, 29, 12, 30, 'B');

  // ---- Licht: kühles Raster in der Halle, fahles im Empfang, je eine Leuchte in Büros und Gängen
  const flicker = (x: number, z: number): boolean => (x === 22 && z === 9) || (x === 34 && z === 31);
  p.grid(4, 3, 46, 9, 6, TW_COOL, 7.5, flicker);
  p.grid(4, 25, 46, 31, 6, TW_PALE, 7.5, flicker);
  for (const [x, z] of [
    [16, 15],
    [16, 20],
    [31, 15],
    [31, 20],
  ]) p.lamp(x, z, TW_COOL, 5.5);
  for (const [x, z] of [
    [3, 15],
    [10, 16],
    [4, 20],
    [10, 20],
    [38, 16],
    [44, 16],
    [38, 20],
    [44, 20],
  ]) p.lamp(x, z, TW_COOL, 5.2);
  p.lamp(20, 16, TW_PALE, 4.6);
  p.lamp(27, 19, TW_PALE, 4.6, true);
  p.lamp(19, 20, TW_WARM, 3.6);
  p.lamp(27, 14, TW_WARM, 3.6);
  return p;
}

const P1 = plan();

export const ETAGE2: ArenaDef = checkFloor(P1, {
  id: 'turm2',
  name: 'GROSSRAUMBÜRO',
  where: 'IM GROSSRAUMBÜRO',
  unlockWave: 0,
  cells: P1.cells(),
  map: P1.map,
  lintelTex: T.TW_LINTEL,
  capTex: T.TW_CABINET_TOP,
  stacked: true,
  readable: true,
  doorSlide: true,
  doorCol: (x, z) => P1.doorCol(x, z),
  lightReach: 19,
  lightBudget: 40,
  // in der Kabine, den Blick auf die Tür: sie fährt auf, und dahinter liegt der Empfang
  start: { x: 20, z: 20.8, yaw: Math.PI / 2 },
  // das Depot: zwei mal zwei Kisten in der Empfangshalle
  altar: { x: 12, z: 30 },
  tip: 'SCHREIBTISCHE HALTEN KEINE KUGEL AUF - STELLWÄNDE UND SCHRÄNKE SCHON',
  tipCol: [1, 0.8, 0.45],
  musicKey: 2,
  theme: TOWER_THEME,
  tower: {
    no: 2,
    waves: [
      {
        grade: 3,
        plan: { cost: 30, rate: 0.55, room: 0.5, shape: 'surges' },
        cast: [
          { type: 'thug', weight: 5, max: 8 },
          { type: 'gunner', weight: 3, max: 4 },
          { type: 'merc', weight: 0.8, max: 1 },
          { type: 'trooper', weight: 0.9, max: 1 },
          { type: 'heavy', weight: 0.35, max: 1 },
        ],
      },
    ],
    posts: [
      { type: 'thug', x: 24.5, z: 33 },
      { type: 'gunner', x: 35.5, z: 29.5 },
      { type: 'thug', x: 41.5, z: 32.5 },
      { type: 'thug', x: 4.5, z: 20.5 },
      { type: 'trooper', x: 10.5, z: 16 },
      { type: 'thug', x: 38.5, z: 16.5 },
      { type: 'gunner', x: 40.5, z: 20.7 },
      { type: 'merc', x: 22.5, z: 6.8 },
      { type: 'thug', x: 10.5, z: 6.6 },
      { type: 'thug', x: 34.5, z: 6.6 },
      { type: 'gunner', x: 27, z: 11.4 },
    ],
    entries: [
      { x: 20.5, z: 16 },
      { x: 27.5, z: 19.5 },
    ],
    arrive: { x: 20, z: 21 },
    exit: { x: 28, z: 15, r: 1 },
  },
  lights: () => {
    const L: LightDef[] = P1.lights();
    // das Depot: sein Schein nimmt die Farbe des Kerns an, der dort wartet
    L.push({ x: 12, y: 1.2, z: 30, radius: 7, col: [1, 0.72, 0.3], sprite: 'depot', sx: 12, sy: 0.5, sz: 30, phase: 0 });
    // Warnlicht an den Treppenhäusern: dort rückt die Verstärkung an
    shine(L, 17.4, 1.3, 16, 4.2, TW_ALERT, 0.8, 'blink');
    shine(L, 30.6, 1.3, 20, 4.2, TW_ALERT, 0.8, 'blink');
    // der Schriftzug hinter dem Tresen und die Automaten in der Teeküche leuchten
    shine(L, 24.5, 0.9, 30.4, 4, TW_WARM, 0.8);
    shine(L, 45.4, 0.7, 16, 3.6, TW_COOL, 0.7);
    return L;
  },
  props: () => {
    const R: PropDef[] = [...P1.props];
    const one = (sprite: string, x: number, y: number, z: number, w: number, o: Partial<PropDef> = {}): void => {
      R.push({ sprite, x, y, z, w, ...o });
    };
    // Wasserspender und Feuerlöscher
    one('twwasser', 17.6, 0, 13.4, 0.375);
    one('twwasser', 30.4, 0, 22.6, 0.375);
    one('twwasser', 45.5, 0, 14.5, 0.375);
    onWall(R, 'twloescher', 15, 0.55, 18.5, 0.25, 'e');
    onWall(R, 'twloescher', 33, 0.55, 17.5, 0.25, 'w');
    onWall(R, 'twloescher', 22.5, 0.55, 23, 0.25, 's');
    // verstreutes Papier: hier ist jemand in Eile aufgebrochen
    for (const [x, z, rot] of [
      [7.4, 6.6, 0.4],
      [19.6, 6.3, 1.9],
      [26.2, 10.8, 2.7],
      [38.3, 7.2, 0.9],
      [16.4, 18.2, 1.2],
      [31.5, 14.6, 2.2],
      [21.3, 25.6, 0.2],
      [29.4, 29.3, 1.6],
      [40.4, 29.4, 2.9],
    ]) R.push({ sprite: 'twpapier' + (Math.floor(x + z) & 1), x, y: 0.012, z, w: 0.5, flat: true, rot });
    return R;
  },
});
