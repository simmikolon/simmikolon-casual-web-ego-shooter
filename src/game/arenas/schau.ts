// Der Raum der Brut (schau.ts): schwarzer Himmel, schwarze Ferne, und unter den Füßen der blanke Obsidian der Glutkrypta, in dem sich
// alles spiegelt. Er steht nicht in ARENAS – man wählt ihn nicht, man kommt über den Titel hinein. Vier Lichter hängen darin; wohin,
// bestimmt schau.ts: Sie bleiben bei dem, der gerade zu sehen ist.
import type { ArenaDef, LightDef } from '../arena-def';
import type { RGB } from '../../gfx/renderer';
import { T } from '../../art/tiles/ids';

/** So viele Schritte ist er lang und breit – die Mauer ringsum liegt weit im Dunkeln */
const SIZE = 61;
/** Hier steht, wen man sich ansieht */
export const SPOT = { x: 30.5, z: 27.4 };

const BLACK: RGB = [0, 0, 0];
const lamp = (radius: number, col: RGB): LightDef => ({ x: SPOT.x, y: 2, z: SPOT.z, radius, col, sprite: '', sx: SPOT.x, sy: 2, sz: SPOT.z, phase: 0, mode: 'steady', far: true });
/** Hauptlicht, Gegenlicht, Seitenlicht – und eines dicht über dem Boden: Man soll das Blut glänzen sehen */
export const LAMPS: readonly RGB[] = [
  [3.4, 2.5, 1.75],
  [0.95, 0.72, 2.1],
  [0.5, 0.9, 1.9],
  [1.1, 0.95, 0.95],
];
const lights = (): LightDef[] => LAMPS.map((col) => lamp(5, col));

const map = Array.from({ length: SIZE }, (_, z) => Array.from({ length: SIZE }, (_, x) => (x === 0 || z === 0 || x === SIZE - 1 || z === SIZE - 1 ? '#' : 'o')).join(''));

/** Der Raum, frisch gebaut: Wer darin herrscht, wechselt mit dem Fürsten, den man sich ansieht (ArenaDef.bossKind). Im Kampf ist die Schwärze dünner: Man muss sehen, was kommt */
export const schauDef = (bossKind?: ArenaDef['bossKind'], boss?: string, fogDensity = 0.13): ArenaDef => ({
  id: 'schau',
  name: 'THE HORDE',
  where: 'IN THE HORDE ROOM',
  unlockWave: 0,
  map,
  cells: {
    '#': { solid: true, height: 4, ceil: 0, segs: [] },
    o: { solid: false, height: 0, ceil: 0, floorTex: T.KR_OBS },
  },
  fein: true,
  mirrors: [{ y: 0, x0: 0, z0: 0, x1: SIZE, z1: SIZE, k: 1 }],
  start: { x: SPOT.x, z: SPOT.z + 3, yaw: -Math.PI / 2 },
  altar: { x: SPOT.x, z: SIZE - 4.5 },
  bossKind,
  boss,
  lights,
  theme: {
    fog: BLACK,
    fogDensity,
    ambient: [0.03, 0.028, 0.04],
    moonDir: [0.3, 0.8, 0.5],
    moonCol: [0.03, 0.03, 0.05],
    glow: BLACK,
    // (eine geschlossene Wolkendecke, schwarz wie alles andere: ohne sie stünden Sterne am Himmel)
    clouds: 1,
    sky: { top: BLACK, horizon: BLACK, auroraA: BLACK, auroraB: BLACK, moon: BLACK, moonDark: BLACK, halo: BLACK, ridge: BLACK },
  },
});
