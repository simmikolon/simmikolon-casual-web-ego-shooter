// Arena 1: die Gruft – der Klosterhof.
import type { ArenaDef, LightDef } from '../arena-def';
import { CEIL_H } from '../arena';
import { LIME, VIOLET, torch } from './common';

export const GRUFT: ArenaDef = {
  id: 'gruft',
  name: 'DER KLOSTERHOF',
  where: 'IM KLOSTERHOF',
  unlockMinutes: 0,
  map: [
    '############################',
    '#,,,,,,,,,,,,,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,,,,,,,,,,,,,#',
    '#,,P,,P,,P,,P,,P,,P,,P,,P,,#',
    '#,,,....................,,,#',
    '#,,,....................,,,#',
    '#,,P.........WW.........P,,#',
    '#,,,....................,,,#',
    '#,,,....OO........OO....,,,#',
    '#,,P....OO........OO....P,,#',
    '#,,,....................,,,#',
    '#,,,.......::::::.......,,,#',
    '#,,P.......:....:.......P,,#',
    '#,,,..W....:.BB.:....W..,,,#',
    '#,,,..W....:.BB.:....W..,,,#',
    '#,,P.......:....:.......P,,#',
    '#,,,.......::::::.......,,,#',
    '#,,,....................,,,#',
    '#,,P....OO........OO....P,,#',
    '#,,,....OO........OO....,,,#',
    '#,,,....................,,,#',
    '#,,P.........WW.........P,,#',
    '#,,,....................,,,#',
    '#,,,....................,,,#',
    '#,,P,,P,,P,,P,,P,,P,,P,,P,,#',
    '#,,,,,,,,,,,,,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,,,,,,,,,,,,,#',
    '############################',
  ],
  start: { x: 14, z: 19.5, yaw: -Math.PI / 2 },
  altar: { x: 14, z: 14 },
  theme: {
    fog: [0.045, 0.022, 0.085],
    fogDensity: 0.058,
    ambient: [0.1, 0.085, 0.16],
    moonDir: [0.42, 0.78, 0.46],
    moonCol: [0.1, 0.14, 0.26],
    glow: [0, 0, 0],
    // fast schwarzer Zenit, violett glimmender Horizont, Polarlicht in Türkis -> Magenta
    sky: {
      top: [0.012, 0.008, 0.04],
      horizon: [0.2, 0.05, 0.26],
      auroraA: [0.1, 0.95, 0.65],
      auroraB: [0.85, 0.2, 0.95],
      moon: [0.56, 0.66, 0.86],
      moonDark: [0.36, 0.44, 0.7],
      halo: [0.2, 0.28, 0.55],
      ridge: [0.022, 0.012, 0.045],
    },
  },
  lights: () => {
    const L: LightDef[] = [];
    // Fackeln an den Arkadenpfeilern, dem Hof zugewandt
    const cols: ('m' | 'c')[] = ['m', 'c', 'c', 'm'];
    [6, 12, 15, 21].forEach((p, i) => {
      L.push(torch(p + 0.5, 4, 0, 1, cols[i]));
      L.push(torch(p + 0.5, 24, 0, -1, cols[3 - i] === 'm' ? 'c' : 'm'));
      L.push(torch(4, p + 0.5, 1, 0, cols[i] === 'm' ? 'c' : 'm'));
      L.push(torch(24, p + 0.5, -1, 0, cols[i]));
    });
    // Glutfackeln an den vier großen Pfeilern
    L.push(torch(10, 9, 1, 0, 'o', 1.0));
    L.push(torch(18, 9, -1, 0, 'o', 1.0));
    L.push(torch(10, 19, 1, 0, 'o', 1.0));
    L.push(torch(18, 19, -1, 0, 'o', 1.0));
    // Kristall über dem Altar
    L.push({ x: 14, y: 1.5, z: 14, radius: 9, col: VIOLET, sprite: 'crystal', sx: 14, sy: 0.72, sz: 14, phase: 0 });
    // Laternen im Kreuzgang
    for (const [x, z] of [
      [2, 2],
      [26, 2],
      [2, 26],
      [26, 26],
      [14, 1.6],
      [14, 26.4],
      [1.6, 14],
      [26.4, 14],
    ]) {
      L.push({
        x,
        y: 1.0,
        z,
        radius: 5.2,
        col: [LIME[0] * 0.8, LIME[1] * 0.8, LIME[2] * 0.8],
        sprite: 'lamp',
        sx: x,
        sy: CEIL_H - 14 / 32,
        sz: z,
        phase: x + z,
      });
    }
    return L;
  },
};
