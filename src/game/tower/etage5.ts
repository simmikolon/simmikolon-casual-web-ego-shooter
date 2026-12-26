// Turmsturm, Etage 5: die Chefetage. Warmes Licht, Holztäfelung, Marmor und Parkett – im Norden die Galerie
// zwischen zwei Eckbüros, rund um den Kern ein Gang aus Marmor, links und rechts Büros und das Archiv, im
// Süden der Sitzungssaal mit dem langen Tisch und dem Depot.
//
// Man kommt dort an, wo der Aufzug der dritten Etage abgefahren ist: an der Nordseite des Kerns. Weiter nach
// oben geht es an seiner Südseite, im Sitzungssaal.
import { T } from '../../art/tiles/ids';
import type { ArenaDef, LightDef, PropDef } from '../arena-def';
import { FloorPlan, TW_ALERT, TW_PALE, TW_WARM, onWall, shine } from './kit';
import { TOWER_THEME, checkFloor } from './common';

const W = 48,
  D = 36;

function plan(): FloorPlan {
  const p = new FloorPlan(W, D);
  // (hier ist alles getäfelt, was nicht Fenster ist)
  p.box(1, 1, 46, 34, 'O');
  // ---- der Gang um den Kern: Marmor, im Süden geht er im Sitzungssaal auf
  p.box(15, 10, 32, 12, 'n');
  p.box(15, 13, 17, 22, 'n');
  p.box(30, 13, 32, 22, 'n');
  // ---- Süden: der Sitzungssaal, eine hohe Halle
  p.box(8, 23, 39, 34, 'h');

  // ---- der Kern: Aufzüge und Treppenhäuser wie eine Etage tiefer
  p.box(18, 13, 29, 22, 'K');
  // Ankunft: die Kabine an der Nordseite
  p.box(27, 14, 28, 15, 'l');
  p.door(27, 13, 28, 13, T.TW_LIFT_UP);
  // Aufzug nach oben: an der Südseite
  p.box(19, 20, 20, 21, 'l');
  p.door(19, 22, 20, 22, T.TW_LIFT_UP);
  p.box(19, 14, 21, 17, 's');
  p.door(18, 15, 18, 16, T.TW_STAIR_UP);
  p.box(26, 18, 28, 21, 's');
  p.door(29, 19, 29, 20, T.TW_STAIR_UP);
  p.mark(24, 22, T.TW_SIGN);
  p.mark(22, 13, T.TW_ART);

  // ---- Norden: die Galerie aus Marmor zwischen den beiden Eckbüros
  p.box(15, 1, 32, 9, 'M');
  p.box(16, 1, 31, 8, 'm');
  p.box(19, 9, 20, 9, 'm');
  p.box(27, 9, 28, 9, 'm');
  for (const x of [17, 23, 24, 30]) p.mark(x, 9, T.TW_ART);
  for (const [x, z] of [
    [19, 4],
    [28, 4],
  ]) p.box(x, z, x, z, 'P');
  p.put(23, 5, 24, 5, 'T');
  p.put(22, 1, 25, 1, 'o');
  p.plant(16, 1);
  p.plant(31, 1);
  p.plant(16, 8);
  p.plant(31, 8);
  // Eckbüro Nordwest – an seiner Südwand die Bücher
  p.box(1, 1, 14, 8, 'p');
  p.box(1, 9, 14, 9, 'S');
  p.box(15, 4, 15, 5, 'p');
  p.box(6, 9, 7, 9, 'p');
  p.desk(3, 3, 6, 3);
  p.put(10, 7, 12, 7, 'o');
  p.put(1, 1, 2, 1, 'k');
  p.plant(13, 1);
  p.plant(1, 8);
  // Eckbüro Nordost
  p.box(33, 1, 46, 8, 'p');
  p.box(33, 9, 46, 9, 'S');
  p.box(32, 4, 32, 5, 'p');
  p.box(40, 9, 41, 9, 'p');
  p.desk(41, 3, 44, 3);
  p.put(35, 7, 37, 7, 'o');
  p.put(45, 1, 46, 1, 'k');
  p.plant(34, 1);
  p.plant(46, 8);

  // ---- Westflügel: zwei Büros hintereinander
  p.box(1, 10, 13, 15, 'p');
  p.box(1, 17, 13, 21, 'p');
  p.box(14, 12, 14, 13, 'p');
  p.box(14, 19, 14, 20, 'p');
  p.box(6, 16, 7, 16, 'p');
  p.box(3, 22, 4, 22, 'p');
  p.desk(3, 11, 3, 13);
  p.put(1, 10, 1, 11, 'k');
  p.put(9, 13, 10, 13, 'T');
  p.plant(13, 10);
  p.desk(9, 18, 11, 18);
  p.put(1, 17, 1, 18, 'k');
  p.put(6, 21, 8, 21, 'o');
  p.plant(13, 17);
  // ---- Ostflügel: Besprechungszimmer und Archiv
  p.box(34, 10, 46, 15, 'p');
  p.box(34, 17, 46, 21, 'p');
  p.box(33, 12, 33, 13, 'p');
  p.box(33, 19, 33, 20, 'p');
  p.box(40, 16, 41, 16, 'p');
  p.box(43, 22, 44, 22, 'p');
  p.put(37, 12, 39, 13, 'T');
  p.put(46, 14, 46, 15, 'k');
  p.plant(46, 10);
  p.put(36, 18, 38, 18, 'k');
  p.put(36, 20, 38, 20, 'k');
  p.put(43, 19, 45, 19, 'k');

  // ---- Südwest: die Bibliothek; Südost: die Bar
  p.box(1, 23, 6, 34, 'p');
  p.box(7, 23, 7, 34, 'S');
  p.box(7, 28, 7, 29, 'p');
  p.desk(2, 26, 4, 26);
  p.put(2, 32, 4, 32, 'o');
  p.plant(1, 34);
  p.box(41, 23, 46, 34, 'p');
  p.box(40, 28, 40, 29, 'p');
  p.mark(40, 26, T.TW_SCREEN);
  p.mark(40, 31, T.TW_SCREEN);
  p.put(45, 25, 45, 29, 'r');
  p.put(42, 32, 43, 32, 'o');
  p.put(42, 26, 42, 26, 'T');
  p.plant(46, 34);

  // ---- der Sitzungssaal: der lange Tisch, Stützen, Anrichten am Fenster – und im Westen das Depot
  p.put(19, 28, 30, 30, 'T');
  for (const [x, z] of [
    [17, 26],
    [17, 33],
    [32, 26],
    [32, 33],
  ]) p.box(x, z, x, z, 'P');
  p.put(22, 34, 27, 34, 'k');
  p.plant(8, 23);
  p.plant(39, 23);
  p.plant(8, 34);
  p.plant(39, 34);
  p.put(12, 29, 13, 30, 'B');

  // ---- Licht: warm, in Strahlern
  p.grid(18, 2, 30, 8, 6, TW_WARM, 7);
  for (const [x, z] of [
    [17, 11],
    [23, 11],
    [29, 11],
    [16, 15],
    [16, 20],
    [31, 15],
    [31, 20],
  ]) p.lamp(x, z, TW_WARM, 5.4, x === 23);
  for (const [x, z] of [
    [4, 5],
    [11, 4],
    [36, 4],
    [43, 5],
    [5, 12],
    [11, 12],
    [4, 19],
    [10, 19],
    [37, 11],
    [43, 12],
    [35, 19],
    [41, 19],
    [3, 25],
    [3, 31],
    [43, 25],
    [43, 31],
  ]) p.lamp(x, z, TW_WARM, 5.2);
  p.grid(10, 25, 38, 32, 7, TW_WARM, 8, (x, z) => x === 31 && z === 32);
  p.lamp(20, 16, TW_PALE, 4.6, true);
  p.lamp(27, 19, TW_PALE, 4.6);
  p.lamp(19, 20, TW_WARM, 3.6);
  p.lamp(27, 14, TW_WARM, 3.6);
  return p;
}

const P2 = plan();

export const ETAGE5: ArenaDef = checkFloor(P2, {
  id: 'turm5',
  name: 'CHEFETAGE',
  where: 'IN DER CHEFETAGE',
  unlockWave: 0,
  cells: P2.cells(),
  map: P2.map,
  lintelTex: T.TW_LINTEL,
  capTex: T.TW_CABINET_TOP,
  stacked: true,
  readable: true,
  doorSlide: true,
  doorCol: (x, z) => P2.doorCol(x, z),
  lightReach: 19,
  lightBudget: 40,
  // in der Kabine an der Nordseite des Kerns, den Blick auf die Tür
  start: { x: 28, z: 15.2, yaw: -Math.PI / 2 },
  // das Depot: zwei mal zwei Kisten am Westende des Sitzungssaals
  altar: { x: 13, z: 30 },
  tip: 'DER BRECHER TRÄGT EINE SCHROTFLINTE - HALTE ABSTAND ODER SUCH DECKUNG',
  tipCol: [0.7, 0.85, 1],
  musicKey: 5,
  theme: { ...TOWER_THEME, ambient: [0.23, 0.21, 0.2], moonCol: [0.3, 0.27, 0.24] },
  tower: {
    no: 5,
    waves: [
      {
        grade: 5,
        plan: { cost: 24, rate: 0.7, room: 0.6, shape: 'steady' },
        cast: [
          { type: 'thug', weight: 4, max: 8 },
          { type: 'gunner', weight: 3.5, max: 4 },
          { type: 'merc', weight: 0.9, max: 1 },
          { type: 'trooper', weight: 1, max: 1 },
          { type: 'heavy', weight: 0.8, max: 1 },
        ],
      },
      {
        grade: 6,
        plan: { cost: 28, rate: 0.75, room: 0.62, shape: 'surges' },
        cast: [
          { type: 'thug', weight: 4, max: 8 },
          { type: 'gunner', weight: 3.5, max: 5 },
          { type: 'merc', weight: 1.2, max: 2 },
          { type: 'trooper', weight: 1.3, max: 2 },
          { type: 'heavy', weight: 1.6, max: 2 },
        ],
        tip: 'SIE KOMMEN AUS BEIDEN TREPPENHÄUSERN',
      },
    ],
    posts: [
      { type: 'trooper', x: 23.5, z: 3.6 },
      { type: 'thug', x: 17.5, z: 6.5 },
      { type: 'thug', x: 30.5, z: 2.6 },
      { type: 'gunner', x: 10.5, z: 5 },
      { type: 'thug', x: 39.5, z: 5.5 },
      { type: 'thug', x: 5.5, z: 13.5 },
      { type: 'gunner', x: 11.5, z: 20 },
      { type: 'thug', x: 44.5, z: 12 },
      { type: 'trooper', x: 40.5, z: 19.5 },
      { type: 'merc', x: 34.5, z: 30.5 },
      { type: 'thug', x: 27.5, z: 32.5 },
      { type: 'thug', x: 10.5, z: 26.5 },
      { type: 'gunner', x: 4.5, z: 29.5 },
      { type: 'thug', x: 43.5, z: 30.5 },
      { type: 'heavy', x: 23, z: 25.6 },
    ],
    entries: [
      { x: 20.5, z: 16 },
      { x: 27.5, z: 19.5 },
    ],
    arrive: { x: 28, z: 15 },
    exit: { x: 20, z: 21, r: 1 },
  },
  lights: () => {
    const L: LightDef[] = P2.lights();
    L.push({ x: 13, y: 1.2, z: 30, radius: 7, col: [1, 0.72, 0.3], sprite: 'depot', sx: 13, sy: 0.5, sz: 30, phase: 0 });
    shine(L, 17.4, 1.3, 16, 4.2, TW_ALERT, 0.8, 'blink');
    shine(L, 30.6, 1.3, 20, 4.2, TW_ALERT, 0.8, 'blink');
    // die Bildschirme im Saal und die Bar leuchten
    shine(L, 39.4, 0.8, 26.5, 3.6, [0.4, 0.8, 1], 0.7);
    shine(L, 39.4, 0.8, 31.5, 3.6, [0.4, 0.8, 1], 0.7);
    shine(L, 44.4, 0.8, 27.5, 3.6, [1, 0.6, 0.3], 0.7);
    return L;
  },
  props: () => {
    const R: PropDef[] = [...P2.props];
    const one = (sprite: string, x: number, y: number, z: number, w: number, o: Partial<PropDef> = {}): void => {
      R.push({ sprite, x, y, z, w, ...o });
    };
    one('twwasser', 32.6, 0, 10.4, 0.375);
    one('twwasser', 15.4, 0, 22.6, 0.375);
    onWall(R, 'twloescher', 23.5, 0.55, 13, 0.25, 'n');
    onWall(R, 'twloescher', 33, 0.55, 16.5, 0.25, 'w');
    onWall(R, 'twloescher', 15, 0.55, 17.5, 0.25, 'e');
    // Lampen und Bildschirme auf dem langen Tisch
    for (const x of [20.5, 23.5, 26.5, 29.5]) one('twlampe', x, 0.5, 29.5, 0.375, { glow: 0.7 });
    for (const x of [22, 28]) one('twmonitor', x, 0.5, 28.5, 0.5, { frames: 2, rate: 0.8, glow: 0.9, phase: x });
    for (const [x, z, rot] of [
      [21.4, 11.3, 0.4],
      [28.7, 11.6, 2.1],
      [16.6, 18.4, 1.3],
      [24.3, 6.6, 2.6],
      [12.3, 25.4, 0.7],
      [26.4, 26.3, 1.9],
      [33.5, 31.6, 0.3],
      [36.3, 14.4, 2.4],
    ]) R.push({ sprite: 'twpapier' + (Math.floor(x + z) & 1), x, y: 0.012, z, w: 0.5, flat: true, rot });
    return R;
  },
});
