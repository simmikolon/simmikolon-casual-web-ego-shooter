// Kulisse des Neonviertels (Karte und Ablauf: neon.ts): alles, was leuchtet, und alles, was herumsteht.
//
// Regel für das Licht: jeder Ort hat EINE Hauptfarbe und höchstens eine zweite dagegen, dazwischen ist es dunkel. So weiß man
// immer, wo man ist, und die nassen Böden haben etwas zu spiegeln:
//   Straße      Rosa (Hotel) gegen Türkis (Waschsalon), dazwischen kaltes Laternenlicht, hinten Blaulicht
//   Konbini     Weißgrün       Gasse   Natriumgelb      Parkdeck   Blau
//   Nachtmarkt  Rot und Orange, viele kleine Lampions   Spielhalle Violett und Türkis   Nudelbar   Honig
//   Club        Magenta gegen Türkis, der Rest schwarz; Toiletten Grün; VIP Rot
//   Büro        nur das Aquarium     Kai   Mondblau, ein paar gelbe Lampen
import type { RGB } from '../../gfx/renderer';
import type { LightDef, PropDef, StringDef } from '../arena-def';
import { onFloor } from './halle';
import { onWall, shine } from './kit';
import type { CityPlan } from './stadt';

const ROSE: RGB = [1, 0.16, 0.5],
  TEAL: RGB = [0.08, 0.85, 0.92],
  VIOLET: RGB = [0.5, 0.24, 1],
  RED: RGB = [1, 0.17, 0.1],
  ORANGE: RGB = [1, 0.46, 0.12],
  HONEY: RGB = [1, 0.66, 0.3],
  SODIUM: RGB = [1, 0.52, 0.14],
  MINT: RGB = [0.66, 1, 0.8],
  GREEN: RGB = [0.16, 1, 0.42],
  BLUE: RGB = [0.14, 0.36, 1],
  ICE: RGB = [0.62, 0.86, 1],
  YELLOW: RGB = [1, 0.82, 0.2];
const UP: [number, number, number] = [0, 1, 0];

/** Was immer gleich brennt – beim Laden einmal ausgerechnet, mit Schatten */
export function glow(p: CityPlan): void {
  const G = (x: number, y: number, z: number, r: number, c: RGB, k = 1, dir?: [number, number, number], cone = 0.6): void => p.glow(x, y, z, r, c, k, dir, cone);

  // ================================================================ Straße
  for (const z of [92, 103.5]) G(25.4, 5, z, 8, ICE, 0.8);
  for (const z of [97.5, 112]) G(38.6, 5, z, 8, ICE, 0.75);
  // links: Hotel rosa, Konbini weißgrün, Apotheke grün, Tattoo rot
  G(25.2, 4.6, 112, 9, ROSE, 1.5);
  G(25.2, 2.4, 109.5, 5, ROSE, 0.8);
  for (const z of [101.5, 104.5]) G(24.9, 2.6, z, 6.5, MINT, 1.1);
  G(25.4, 4.2, 103, 7, GREEN, 0.7);
  G(25, 3.6, 97.4, 6, GREEN, 1.1);
  G(25.2, 4, 90, 8, RED, 1.4);
  // rechts: Waschsalon türkis, Pfandhaus bernstein, Bar blau und violett
  for (const z of [107.5, 111]) G(39, 2.7, z, 7, TEAL, 1.2);
  G(38.8, 4.6, 109, 8, TEAL, 0.9);
  G(39, 3.4, 103, 5.5, ORANGE, 1.1);
  G(38.7, 4.4, 94, 8, VIOLET, 1.3);
  G(38.8, 3.2, 90, 7, BLUE, 1.4);
  G(32, 6.5, 112.6, 11, VIOLET, 0.6);
  // der eigene Wagen und der Lieferwagen haben noch Licht
  G(29, 1.55, 101.6, 7.5, HONEY, 1.5, [0, -0.12, -0.99], 0.42);
  G(35, 1.5, 110.6, 3, RED, 0.7);
  G(33, 4.2, 106, 7, ICE, 0.5);
  G(32, 4.6, 95, 8, VIOLET, 0.6);
  // Uferweg
  G(19, 2.2, 86.2, 5, TEAL, 0.9);
  G(43.5, 2.2, 86.2, 5, ROSE, 0.9);
  G(16.5, 4.4, 86, 6, ICE, 0.6);
  G(47.5, 4.4, 86, 6, ICE, 0.6);

  // ================================================================ Konbini, Gasse, Hof
  for (const x of [12, 16, 20]) for (const z of [102, 105]) p.down(x, z, MINT, 5.4, 0.95);
  for (const x of [11.5, 15, 18.5]) G(x, 2.3, 101.4, 3.6, ICE, 0.75);
  G(20, 2.4, 106.4, 3, HONEY, 0.6);
  G(16, 4, 92.6, 8, SODIUM, 1.4);
  G(5.5, 4.2, 92, 8, SODIUM, 1.35);
  G(6, 4.2, 104, 7.5, SODIUM, 1.1);
  G(20.4, 3, 93.4, 5, TEAL, 0.8);
  G(3.9, 2.2, 106, 4, TEAL, 0.9);
  G(5.5, 3, 109, 4, RED, 0.8);

  // ================================================================ Parkdeck, Waschsalon, Pfandhaus
  for (const [x, z] of [
    [44, 95],
    [52, 95],
    [58, 96],
    [52, 102],
    [59, 103],
    [44, 99],
  ]) p.down(x, z, BLUE, 8, 1.6);
  G(41, 3.8, 98.5, 6, BLUE, 1);
  G(46, 3.4, 90, 5, ORANGE, 0.9);
  G(52.4, 2.2, 97, 6, YELLOW, 0.7);
  G(60, 2.4, 98.5, 6, ORANGE, 1.2);
  G(43, 2.4, 103.5, 5, ROSE, 1);
  for (const x of [43, 47, 51]) p.down(x, 108, TEAL, 5.4, 1);
  for (const x of [45, 50]) p.down(x, 111, ICE, 5, 0.8);
  G(51.6, 2.2, 110.5, 3.4, ROSE, 0.9);
  for (const x of [55, 60]) p.down(x, 108, ORANGE, 5.2, 0.9);
  p.down(57, 111, HONEY, 4.6, 0.9);

  // ================================================================ Kanal, Brücke
  for (const x of [28.5, 35.5]) for (const z of [80, 83.4]) G(x, 2.6, z, 4.6, x < 32 ? ROSE : TEAL, 0.9);
  G(8, 2, 81.5, 9, VIOLET, 0.8);
  G(56, 2, 81.5, 9, ORANGE, 0.8);
  G(20, 1.4, 81.5, 7, RED, 0.6);
  G(44, 1.4, 81.5, 7, TEAL, 0.6);

  // ================================================================ Nachtmarkt: unter jedem Dach eine eigene Farbe
  for (const [x, z, c] of [
    [18.5, 64.5, RED],
    [22.5, 69.5, TEAL],
    [18.5, 74.5, ORANGE],
    [38.5, 64.5, ORANGE],
    [38.5, 69.5, RED],
    [39.5, 74.5, TEAL],
  ] as [number, number, RGB][]) {
    G(x, 3, z, 6, c, 1.25);
    G(x, 2.4, z, 3.6, HONEY, 0.9);
  }
  for (const [x, z, c] of [
    [32, 76.5, RED],
    [26, 73, ORANGE],
    [32, 69, RED],
    [27, 63.5, ORANGE],
    [42, 66.5, RED],
    [30, 65.5, ROSE],
  ] as [number, number, RGB][]) G(x, 4.4, z, 6.5, c, 0.75);
  // die Front des Clubs badet im Schein der Krake
  for (const x of [22, 28, 32, 36, 42]) G(x, 5.6, 63.4, 9.5, x === 32 ? ROSE : x < 32 ? VIOLET : ROSE, 1.2);
  G(32, 2.6, 62.4, 5.6, ROSE, 1.2);
  // Spielhalle nach draußen, Terrasse
  for (const z of [65.5, 75.5]) G(14.8, 2.6, z, 5.5, VIOLET, 1.1);
  G(15, 4.4, 70.5, 7, VIOLET, 1.2);
  for (const z of [64, 75]) G(48, 4.4, z, 6.5, HONEY, 1);
  G(48.6, 4.8, 70, 7, ORANGE, 1.3);

  // ================================================================ Spielhalle
  for (const [x, z] of [
    [2, 65],
    [5, 66],
    [9, 64],
    [2, 74],
    [5, 75],
    [9, 77],
    [5, 70],
    [10, 71],
  ]) p.down(x, z, (x + z) % 3 === 0 ? VIOLET : (x + z) % 3 === 1 ? ROSE : TEAL, 5.4, 1.45);
  for (const x of [3.5, 7.5]) for (const z of [66.5, 74.5]) {
    G(x - 1.1, 1.1, z, 3.2, TEAL, 0.8);
    G(x + 1.1, 1.1, z, 3.2, ROSE, 0.8);
  }
  G(2.2, 1.6, 71.5, 3, YELLOW, 0.8);

  // ================================================================ Nudelbar
  for (const [x, z] of [
    [54, 65],
    [54, 70],
    [54, 74],
    [58, 69.5],
    [60.5, 65],
  ]) G(x, 4.6, z, 6, HONEY, 1);
  for (const z of [67, 72.5]) G(57.5, 3.6, z, 4, ORANGE, 1);
  G(51.6, 3.6, 70, 4, RED, 0.6);

  // ================================================================ Club: Foyer, Tunnel, Toiletten, Mäntel
  for (const [x, z, c] of [
    [28, 58, ROSE],
    [32, 57, ROSE],
    [35, 58, ROSE],
    [27, 56, VIOLET],
    [36, 56, VIOLET],
  ] as [number, number, RGB][]) p.down(x, z, c, 5.4, 1.05);
  for (const z of [49, 51, 53]) G(32, 3.6, z + 0.2, 4.6, z === 51 ? VIOLET : z === 49 ? BLUE : ROSE, 1.1);
  for (const [x, z] of [
    [21, 51],
    [21, 55],
    [21, 58],
  ]) p.down(x, z, GREEN, 5.4, 1);
  G(23.4, 2.4, 51.6, 3, MINT, 0.8);
  for (const [x, z] of [
    [42, 58],
    [44, 55],
    [40, 52],
  ]) p.down(x, z, VIOLET, 6, 1.7);
  G(41.6, 2, 52, 3, ORANGE, 0.9);

  // ================================================================ Tanzsaal
  // Bar: von hinten beleuchtete Flaschen
  for (const z of [32.5, 35.5, 38.5, 41.5, 44]) G(12.8, 2.7, z, 5, ORANGE, 1.15);
  for (const z of [33, 37, 41]) G(17, 3.4, z, 3.6, ROSE, 0.7);
  // Grube: Kante aus Licht
  for (const x of [24, 28, 32, 36, 40]) {
    G(x, 0.7, 42.6, 4.6, x < 32 ? TEAL : ROSE, 0.9);
    G(x, 0.7, 33.2, 4.6, x < 32 ? ROSE : TEAL, 0.9);
  }
  for (const z of [35, 40]) {
    G(22.6, 0.8, z, 4.4, TEAL, 0.9);
    G(41.4, 0.8, z, 4.4, ROSE, 0.9);
  }
  // Bühne
  for (const x of [24, 28, 32, 36, 40]) G(x, 6.8, 28.6, 7, x === 32 ? ROSE : x < 32 ? BLUE : VIOLET, 1.1);
  G(32, 3.1, 28.3, 4, TEAL, 1);
  // Wände des Saals: Strahler hinauf
  for (const [x, z, c] of [
    [13, 46.4, VIOLET],
    [22, 46.6, TEAL],
    [42, 46.6, ROSE],
    [50.6, 46.4, RED],
    [13, 29.6, BLUE],
    [17, 26.6, TEAL],
    [46.5, 26.6, ROSE],
  ] as [number, number, RGB][]) G(x, 1.5, z, 7, c, 1.7, UP, 0.7);
  // VIP: rot
  for (const z of [31.5, 37.5, 42.5]) G(49.4, 4.2, z, 6, RED, 1.2);
  G(46.6, 2.8, 35, 4, ROSE, 0.8);

  // ================================================================ Hinterbühne
  for (const [x, z, c] of [
    [10, 23, SODIUM],
    [14, 23, RED],
    [18, 23, SODIUM],
    [26, 23, SODIUM],
    [30, 23, ROSE],
    [34, 23, SODIUM],
    [42, 23, SODIUM],
    [46, 23, RED],
    [51, 23, SODIUM],
  ] as [number, number, RGB][]) p.down(x, z, c, 6.5, 1.5);
  G(9.4, 2.6, 18.6, 5.5, HONEY, 1.6);
  G(15.5, 2.6, 18.2, 5.5, ROSE, 1.7);
  p.down(24, 18, GREEN, 6.4, 1.6);
  G(21, 2.4, 18.4, 5, ORANGE, 1.1);
  G(47.4, 2.6, 21, 5.5, TEAL, 1);
  p.down(50, 18, ICE, 5.4, 1);
  G(53, 2.6, 18.8, 3.6, ICE, 0.8);
  // das Büro: nur das Aquarium
  for (const x of [38.5, 43.6]) G(x, 2.6, 18.6, 6.5, TEAL, 0.85);
  G(40.6, 3.9, 19.9, 3.6, HONEY, 1.5);
  G(33, 2.3, 18.6, 3.6, HONEY, 0.9);

  // ================================================================ Kai
  for (const [x, c] of [
    [8, SODIUM],
    [22.5, SODIUM],
    [36, ICE],
    [50, SODIUM],
    [58.6, SODIUM],
  ] as [number, RGB][]) G(x, 4.8, 11.4, 10, c, 1.35);
  G(31, 6, 12.5, 10, ROSE, 1.3);
  G(27, 6, 12.8, 8, VIOLET, 0.8);
  G(43, 2.6, 7.6, 5, TEAL, 0.4);
  for (const x of [6, 20, 34, 48, 60]) G(x, 2.2, 3.4, 9, BLUE, 0.8);
}

/** Was zuckt */
export function lights(): LightDef[] {
  const L: LightDef[] = [];
  shine(L, 25.3, 3.4, 113.4, 4.5, ROSE, 0.7, 'blink');
  shine(L, 38.7, 3.4, 96, 4.5, VIOLET, 0.7, 'blink');
  shine(L, 5.6, 1.9, 101.5, 3.4, TEAL, 0.5, 'blink');
  shine(L, 32, 3.6, 85.4, 4, RED, 0.8, 'blink');
  shine(L, 43, 2.9, 9.6, 4, RED, 0.8, 'blink');
  shine(L, 24.6, 2.1, 60.4, 1, RED, 0.3, 'blink');
  return L;
}

/** Ketten aus Lampions und Birnen: von, nach, Durchhang */
const LINES: [number, number, number, number, number, number, number][] = [
  // über die Straße
  [24, 6.4, 94.5, 40, 6.1, 95.5, 1],
  [24, 6.6, 108.6, 40, 6.6, 106.6, 1.1],
  [24, 6.2, 89.4, 40, 6.4, 89, 0.9],
  // über den Markt
  [14, 6, 77, 45, 6.4, 74, 1.5],
  [14, 6.2, 72.6, 50, 6.8, 72, 1.7],
  [14, 6.2, 68.4, 50, 6.8, 67.6, 1.7],
  [14, 6, 63.6, 45, 6.4, 65, 1.4],
  [22, 6.4, 61, 27, 5.6, 78, 1.2],
  [42, 6.4, 61, 37, 5.6, 78, 1.2],
];
const COLS: RGB[] = [
  [1, 0.42, 0.16],
  [1, 0.24, 0.14],
  [1, 0.6, 0.24],
  [1, 0.2, 0.42],
];
export const strings = (): StringDef[] => LINES.map(([ax, ay, az, bx, by, bz, sag]) => ({ ax, ay, az, bx, by, bz, sag, bulbs: Math.round(Math.hypot(bx - ax, bz - az) * 1.1), cols: COLS }));

export function props(p: CityPlan): PropDef[] {
  const R: PropDef[] = [...p.props];
  const one = (sprite: string, x: number, y: number, z: number, w: number, o: Partial<PropDef> = {}): void => {
    R.push({ sprite, x, y, z, w, ...o });
  };
  const all = (sprite: string, y: number, w: number, at: number[][], o: Partial<PropDef> = {}): void => {
    for (const [x, z, k] of at) one(sprite, x, y, z, k ?? w, o);
  };
  const flat = (sprite: string, x: number, y: number, z: number, w: number, rot = 0): void => onFloor(R, sprite, x, y, z, w, rot);
  const FAR = { far: true };
  /** Leuchtschrift an der Wand; mit n Bildern, wenn sie blinkt */
  const neon = (sprite: string, x: number, y: number, z: number, w: number, side: 'n' | 's' | 'w' | 'e', n = 0, rate = 1.3): void => onWall(R, sprite, x, y, z, w, side, { glow: 1, ...FAR, ...(n ? { frames: n, rate } : {}) });
  /** Ausleger quer zur Wand: von Süden wie von Norden zu lesen */
  const flag = (sprite: string, x: number, y: number, z: number, w = 0.75, rate = 1.1): void => {
    onWall(R, sprite, x, y, z, w, 's', { glow: 1, frames: 2, rate, phase: x + z, ...FAR });
    onWall(R, sprite, x, y, z - 0.02, w, 'n', { glow: 1, frames: 2, rate, phase: x + z, ...FAR });
  };
  const cone = (x: number, y: number, z: number, to: [number, number, number], w: number, tint: RGB, k = 1): void => {
    R.push({ sprite: '', x, y, z, w, role: 'glanz', to, tint, glow: k });
  };
  const steam = (x: number, y: number, z: number): void => {
    R.push({ sprite: '', x, y, z, w: 0, emit: 'steam' });
  };
  const role = (r: NonNullable<PropDef['role']>, x: number, y: number, z: number, w: number, o: Partial<PropDef> = {}): void => {
    R.push({ sprite: '', x, y, z, w, role: r, ...o });
  };
  /** Lampions an einer Kette (sie hängen dort, wo die Kette durchhängt) */
  const hangOn = (i: number, n: number, sprites: string[], w: number): void => {
    const [ax, ay, az, bx, by, bz, sag] = LINES[i];
    for (let k = 1; k <= n; k++) {
      const t = k / (n + 1);
      const s = sprites[k % sprites.length];
      one(s, ax + (bx - ax) * t, ay + (by - ay) * t - sag * 4 * t * (1 - t), az + (bz - az) * t, s === 'n_lampo' ? w * 0.8 : w, { hang: true, glow: 1, ...FAR });
    }
  };

  // ================================================================ Straße
  all('n_laterne', 1, 1.25, [
    [25.2, 92],
    [25.2, 103.6],
    [38.6, 97.6],
    [38.6, 112],
  ], FAR);
  for (const [x, z] of [
    [25.6, 92],
    [25.6, 103.6],
    [39, 97.6],
    [39, 112],
  ]) cone(x, 5.1, z, [x + 0.3, 1, z], 1.7, ICE, 0.75);
  // West
  neon('n_kkonbini', 24, 3.35, 103.6, 5.4, 'e');
  neon('n_kapo', 24, 3.3, 97.2, 2.6, 'e');
  neon('n_ktattoo', 24, 3.4, 90, 3.2, 'e');
  neon('n_herz', 24, 4.7, 90, 1.5, 'e', 2, 1.6);
  neon('n_dhotel', 24, 5.2, 111.4, 5.6, 'e');
  flag('n_vhotel', 24.55, 3.9, 109, 0.95);
  flag('n_vsauna', 24.5, 5.2, 100.4, 0.85, 0.9);
  flag('n_vtattoo', 24.5, 4.6, 92, 0.85, 1.7);
  one('n_kreuz', 24.5, 4.5, 96.2, 0.9, { frames: 2, rate: 1.8, glow: 1, ...FAR });
  // Ost
  neon('n_kwasch', 40, 3.35, 109.4, 5.2, 'w');
  neon('n_kpfand', 40, 3.3, 103.4, 3.9, 'w');
  neon('n_kpark', 40, 3.45, 99, 3.7, 'w');
  neon('n_kbar', 40, 3.35, 92.4, 5, 'w');
  neon('n_dcola', 40, 4.9, 93, 6.6, 'w');
  flag('n_vbar', 39.5, 4.2, 95.6, 0.85, 1.4);
  flag('n_vkaraoke', 39.45, 3.6, 89.4, 0.95, 0.8);
  flag('n_vpfand', 39.5, 4.4, 105, 0.85);
  flag('n_vspiel', 39.5, 5, 112.6, 0.85, 2.1);
  neon('n_dneo', 32, 8.4, 115, 7.4, 'n');
  one('n_uhr', 38.7, 4, 88.6, 0.9, { frames: 2, rate: 2, glow: 1, ...FAR });
  hangOn(0, 7, ['n_lampr', 'n_lampo'], 0.52);
  hangOn(1, 7, ['n_lampm', 'n_lampc'], 0.5);
  hangOn(2, 7, ['n_lampr', 'n_lampr', 'n_lampo'], 0.52);
  // was auf dem Gehweg steht
  all('n_rad', 1, 1.15, [
    [25, 98.2],
    [25.3, 99.4],
    [38.7, 106.4],
    [38.9, 95],
  ]);
  all('n_roller', 1, 1.1, [
    [24.9, 107.6],
    [38.5, 91.6],
    [38.8, 100.2],
  ]);
  all('n_sack', 1, 0.85, [
    [24.7, 112.2],
    [39.2, 98.4],
    [24.8, 93.2],
  ]);
  all('n_karton', 1, 0.8, [
    [24.7, 101],
    [39.3, 113.4],
  ]);
  all('n_strauch', 1, 0.7, [
    [24.6, 104.9],
    [24.6, 107],
    [39.5, 107.2],
  ]);
  one('n_auf3', 38.6, 1, 94, 0.72, { glow: 0.9 });
  one('n_auf2', 38.7, 1, 105.6, 0.72, { glow: 0.9 });
  one('n_auf1', 25.2, 1, 105.4, 0.72, { glow: 0.9 });
  all('n_kegel', 1, 0.36, [
    [28.2, 93.6],
    [30, 93.9],
    [32, 93.7],
    [33.6, 93.4],
    [30.9, 95.8],
    [29.7, 96.4],
  ]);
  all('n_kirsche', 1, 2.7, [
    [26.2, 87],
    [37.7, 87],
    [47.4, 86.8],
    [15.8, 86.6],
  ], FAR);
  for (const [s, x, z, w, r] of [
    ['n_pfuetze', 30, 98.6, 2.2, 0.4],
    ['n_pfuetzec', 34.4, 102.6, 1.9, 1.7],
    ['n_pfuetze', 27, 95, 1.6, 2.2],
    ['n_pfuetzec', 36, 111, 2.2, 0.9],
    ['n_pfuetze', 6, 94, 1.7, 0.4],
    ['n_pfuetzec', 15, 93.6, 1.6, 2.9],
    ['n_pfuetze', 24, 12, 2.2, 0.2],
    ['n_pfuetzec', 48, 11.4, 1.8, 1.2],
    ['n_pfuetze', 28.6, 73.6, 1.7, 1.9],
    ['n_pfuetzec', 33.6, 66, 1.5, 0.6],
  ] as [string, number, number, number, number][]) flat(s, x, 1.012, z, w, r);
  for (const [x, z] of [
    [30.5, 95.5],
    [34.5, 105.5],
    [14.4, 92.4],
    [7.4, 103],
  ]) steam(x, 1.05, z);
  role('blaulicht', 31, 2.05, 92, 0.9);
  // das eigene Auto: der Kofferraum ist nicht mehr zu
  cone(28.6, 1.4, 102.9, [28.2, 1, 97], 1.5, HONEY, 0.8);
  cone(29.4, 1.4, 102.9, [29.8, 1, 97], 1.5, HONEY, 0.8);

  // ================================================================ Konbini, Gasse, Hof
  for (const x of [13.5, 16.5, 19.5]) one('n_roehre', x, 3.97, 102.5, 1.3, { glow: 1, hang: true });
  one('n_katze', 19.5, 1.5, 107.4, 0.5, { frames: 2, rate: 2.4 });
  one('n_flaschen', 20.8, 1.5, 107.4, 0.6);
  one('n_korb', 21.6, 1, 104.5, 0.6);
  neon('n_ksb', 16, 3.3, 108, 2.4, 'n');
  flag('n_vnudel', 12, 4.2, 92.6, 0.8);
  all('n_sack', 1, 0.9, [
    [14.4, 92.5],
    [3.8, 98.4],
    [7.4, 109.4],
    [21.4, 92.6],
  ]);
  all('n_karton', 1, 0.85, [
    [17.2, 94.5],
    [7.5, 91],
    [3.8, 103.8],
  ]);
  one('n_rad', 7.5, 1, 106.4, 1.15);
  neon('n_kbuehne', 9.02 - 0.02, 3.2, 104.5, 1.6, 'w');

  // ================================================================ Parkdeck, Waschsalon, Pfandhaus
  for (const [x, z] of [
    [44.5, 95.5],
    [52.5, 95.5],
    [58.5, 96.5],
    [52.5, 102.5],
    [59.5, 103.5],
  ]) one('n_roehrev', x, 3.97, z, 1.3, { glow: 1, hang: true });
  all('n_kegel', 1, 0.36, [
    [47.4, 95],
    [47.4, 93.6],
    [53.6, 100],
  ]);
  one('n_roller', 43.4, 1, 95.6, 1.1);
  one('n_rad', 59.8, 1, 99.6, 1.15);
  one('n_karton', 60.2, 1, 94.4, 0.85);
  for (const x of [45, 49]) one('n_roehre', x, 3.97, 110.6, 1.3, { glow: 1, hang: true });
  all('n_korb', 2, 0.6, [
    [44.4, 109.5],
    [47.6, 109.5],
  ]);
  one('n_korb', 50.4, 1, 107.6, 0.62);
  one('n_katze', 57.5, 1.5, 109.5, 0.5, { frames: 2, rate: 2.4 });
  one('n_birne', 57.5, 3.97, 109.5, 0.5, { hang: true, glow: 1 });
  one('n_flaschen', 58.7, 1.5, 109.5, 0.6);

  // ================================================================ Brücke
  for (const [x, z] of [
    [27.5, 79.5],
    [36.5, 79.5],
    [27.5, 81.5],
    [36.5, 81.5],
    [27.5, 83.4],
    [36.5, 83.4],
  ]) one(x < 32 ? 'n_lampm' : 'n_lampc', x, 1.5, z, 0.5, { glow: 1, ...FAR });
  neon('n_kmarkt', 32, 3.2, 84.95, 5.4, 's');
  neon('n_kmarkt', 32, 3.2, 84.05, 5.4, 'n');

  // ================================================================ Nachtmarkt
  hangOn(3, 11, ['n_lampr', 'n_lampo', 'n_lampr'], 0.56);
  hangOn(4, 13, ['n_lampo', 'n_lampr', 'n_lampm'], 0.56);
  hangOn(5, 13, ['n_lampr', 'n_lampo', 'n_lampr'], 0.56);
  hangOn(6, 11, ['n_lampm', 'n_lampr'], 0.56);
  hangOn(7, 5, ['n_lampo'], 0.56);
  hangOn(8, 5, ['n_lampo'], 0.56);
  // unter den Dächern: Birnen, Töpfe, Körbe
  for (const [x, z] of [
    [18.5, 64.5],
    [22.5, 69.5],
    [18.5, 74.5],
    [38.5, 64.5],
    [38.5, 69.5],
    [39.5, 74.5],
  ]) {
    for (const d of [-1.2, 1.2]) one('n_birne', x + d, 3.36, z, 0.46, { hang: true, glow: 1 });
  }
  // an den Dachkanten hängen Lampions
  for (const [x0, z] of [
    [16, 66.1],
    [20, 71.1],
    [16, 72.9],
    [36, 66.1],
    [36, 71.1],
    [37, 72.9],
  ]) for (let k = 0; k < 4; k++) one(k % 2 ? 'n_lampo' : 'n_lampr', x0 + 0.7 + k * 1.2, 3.4, z, k % 2 ? 0.34 : 0.42, { hang: true, glow: 1, ...FAR });
  all('n_topf', 1.5, 0.72, [
    [16.5, 64.5],
    [40.5, 64.4],
    [38.4, 70.5],
    [18.5, 75.5],
  ]);
  all('n_dampfkorb', 1.5, 0.66, [
    [18.5, 65.5],
    [38.5, 65.5],
    [20.5, 69.4],
    [36.5, 69.6],
    [41.5, 74.5],
  ]);
  for (const [x, z] of [
    [16.5, 64.5],
    [40.5, 64.4],
    [38.4, 70.5],
    [18.5, 75.5],
    [22.5, 70.5],
  ]) steam(x, 2, z);
  all('n_schuessel', 1.5, 0.42, [
    [17.4, 63.4],
    [19.3, 63.5],
    [38, 63.5],
    [22.3, 70.6],
    [39.2, 75.5],
  ]);
  all('n_flaschen', 1.5, 0.6, [
    [20.5, 63.5],
    [24.5, 70.4],
    [40.5, 70.5],
    [37.5, 74.5],
  ]);
  one('n_fisch', 22.5, 4.1, 71.06, 1.5, { face: [1, 0], glow: 1, ...FAR });
  one('n_kschale', 38.5, 4, 66.06, 1.6, { face: [1, 0], glow: 1, frames: 2, rate: 2, ...FAR });
  one('n_kschale', 18.5, 4, 72.94, 1.6, { face: [-1, 0], glow: 1, frames: 2, rate: 2, ...FAR });
  all('n_hockerr', 1, 0.5, [
    [17.5, 66.6],
    [19.6, 62.5],
    [21.4, 71.7],
    [23.4, 71.6],
    [37.4, 71.7],
    [39.6, 71.6],
    [38, 62.5],
    [19.2, 76.7],
  ]);
  all('n_schirmr', 1, 2.1, [
    [28.6, 70],
    [34.4, 74.8],
  ], FAR);
  one('n_schirmt', 27, 1, 67.6, 2.1, FAR);
  all('n_kirsche', 1.5, 2.6, [
    [28.5, 65.5],
    [35.5, 76.5],
    [28.5, 76.5],
  ], FAR);
  all('n_karton', 1, 0.8, [
    [25.5, 68.4],
    [35.4, 63.6],
    [42, 74.6],
    [15.4, 65],
  ]);
  all('n_sack', 1, 0.8, [
    [15, 68.6],
    [42.6, 64.2],
  ]);
  one('n_auf1', 34.8, 1, 67.4, 0.72, { glow: 0.9 });
  one('n_auf2', 26, 1, 71.6, 0.72, { glow: 0.9 });
  one('n_rad', 43.7, 1, 75.4, 1.15);
  one('n_roller', 15, 1, 77.2, 1.1);
  // Spielhalle, von außen
  neon('n_kspiel', 14, 3.9, 70.9, 6.6, 'e');
  neon('n_kjoy', 14, 5.4, 66, 2.2, 'e', 2, 2.4);
  neon('n_khigh', 14, 5.8, 75.4, 3.6, 'e');
  flag('n_vspiel', 14.6, 3.9, 73.4, 0.9, 2);
  // Terrasse, Nudelbar von außen
  neon('n_knudel', 50, 5.2, 70, 5, 'w');
  neon('n_kschale', 50, 5.2, 65, 2.6, 'w', 2, 1.6);
  flag('n_vnudel', 49.4, 4.4, 73.6, 0.95);
  for (const z of [66.9, 68, 72, 73.1]) one('n_lampr', 49.7, 4.4, z, 0.6, { hang: true, glow: 1, ...FAR });
  all('n_schirmt', 2.5, 1.9, [
    [48.5, 63.5],
    [48.5, 74.5],
  ], FAR);
  all('n_hockert', 2, 0.5, [
    [47.4, 63.4],
    [47.5, 65.6],
    [47.4, 74.4],
    [47.5, 76.6],
  ]);
  all('n_schuessel', 2.5, 0.42, [
    [48.4, 65.4],
    [48.6, 76.4],
  ]);

  // ================================================================ Front des Clubs
  role('krake', 32, 7.3, 61.1, 1, { h: 1, far: true });
  neon('n_kclub', 32, 10.3, 60.98, 7.6, 's');
  for (const x of [28.1, 35.9]) neon('n_pfeil', x, 1.7, 61, 0.9, 's', 3, 4);
  for (const x of [28.4, 35.6]) R.push({ sprite: '', x, y: 1.1, z: 61.5, w: 0, role: 'lauf', to: [x, 3.9, 61.12], frames: 9, tint: x < 32 ? ROSE : TEAL, rate: 8, far: true });
  R.push({ sprite: '', x: 28.4, y: 3.95, z: 61.12, w: 0, role: 'lauf', to: [35.6, 3.95, 61.12], frames: 22, tint: ROSE, rate: 8, far: true });
  for (const [x, ph] of [
    [19, 4.3],
    [45, 5.2],
  ]) R.push({ sprite: '', x, y: 9, z: 59, w: 1.5, h: 40, role: 'sucher', phase: ph, tint: x < 32 ? [0.7, 0.3, 1] : [1, 0.3, 0.6], far: true });

  // ================================================================ Spielhalle
  neon('n_khigh', 1, 2.1, 67, 2.8, 'e');
  neon('n_kjoy', 6.5, 1.7, 63, 1.6, 's', 2, 2.4);
  one('n_katze', 1.5, 0.5, 71.4, 0.5, { frames: 2, rate: 2.4 });
  all('n_hockert', 0, 0.46, [
    [2.4, 66.4],
    [4.7, 65.5],
    [6.4, 67.4],
    [8.7, 74.6],
    [4.6, 75.4],
  ]);

  // ================================================================ Nudelbar
  for (const [x, z] of [
    [56.5, 66.5],
    [58.5, 66.5],
    [55.5, 69.4],
    [55.5, 71.4],
    [56.6, 73.5],
    [58.5, 73.5],
    [52.6, 64.5],
    [53, 75.5],
  ]) {
    one('n_lampo', x, 5.2, z, 0.42, { hang: true, glow: 1 });
    one('n_schuessel', x + 0.2, 2.5, z, 0.42);
  }
  all('n_hockerr', 2, 0.5, [
    [56.5, 65.4],
    [58.4, 65.4],
    [54.4, 68.4],
    [54.4, 70.6],
    [56.6, 74.6],
    [58.6, 74.6],
  ]);
  one('n_topf', 57.6, 2.5, 66.5, 0.8);
  one('n_topf', 57.5, 2.5, 73.4, 0.8);
  steam(57.6, 3.1, 66.5);
  steam(57.5, 3.1, 73.4);
  one('n_flaschen', 55.5, 2.5, 67.5, 0.62);
  one('n_katze', 55.5, 2.5, 72.5, 0.52, { frames: 2, rate: 2.4 });
  neon('n_fisch', 58, 4.4, 63, 2.4, 's');

  // ================================================================ Foyer, Toiletten, Garderobe
  neon('n_kclub', 32, 3.9, 54, 3.8, 's');
  neon('n_ktanz', 32, 4.1, 48, 5, 'n');
  neon('n_kwc', 26, 3.4, 58, 1, 'e');
  neon('n_kgarderobe', 38, 3.4, 58, 2, 'w');
  all('n_glasm', 1.5, 0.34, [
    [26.4, 55.5],
    [36.6, 55.4],
  ], { glow: 0.7 });
  one('n_flaschen', 27.4, 1.5, 55.5, 0.6);
  one('n_strauch', 26.6, 1, 59.4, 0.8);
  one('n_strauch', 37.4, 1, 59.4, 0.8);
  one('n_katze', 41.5, 1.5, 53.4, 0.5, { frames: 2, rate: 2.4 });
  for (const z of [51.5, 55.5]) one('n_roehre', 21.5, 3.97, z, 1.3, { glow: 1, hang: true, tint: [0.5, 1, 0.66] });

  // ================================================================ Tanzsaal
  role('tanzboden', 32, 0.03, 38, 20, { h: 12 });
  role('ledwand', 32, 2.4, 26.04, 15.6, { h: 5.2 });
  for (const x of [26, 29, 35, 38]) role('laser', x, 6.9, 27, 1, { phase: x });
  for (const [x, z, k] of [
    [25, 34, 0],
    [39, 34, 1],
    [25, 41, 2],
    [39, 41, 3],
    [32, 37.5, 4],
    [18, 36, 5],
  ]) {
    role('kopf', x, 8.4, z, 1, { phase: k });
    one('n_spot', x, 8.9, z, 0.6, { hang: true });
  }
  for (const z of [34, 41]) for (let x = 23; x <= 41; x += 2) onWall(R, 'n_traverse', x, 8.75, z, 2, 's');
  R.push({ sprite: '', x: 32, y: 7.9, z: 38, w: 1, h: 1.4, role: 'spiegelkugel' });
  neon('n_kbarklein', 12, 4.4, 38, 3, 'e');
  neon('n_kvip', 52, 4.6, 40, 2.2, 'w');
  neon('n_kaus', 32, 5.1, 48, 1.8, 'n');
  neon('n_kbuehne', 15, 3.7, 26, 1.8, 's');
  neon('n_kbuehne', 49, 3.7, 26, 1.8, 's');
  for (const x of [27.2, 36.8]) one('n_mikro', x, 2, 30.6, 0.32);
  for (const z of [31.6, 33.4, 35, 36.8, 38.6, 40.4, 42]) one(z % 1 > 0.5 ? 'n_glasm' : 'n_glasc', 16.5, 1.5, z, 0.32, { glow: 0.8 });
  all('n_flaschen', 1.5, 0.62, [
    [16.4, 34.2],
    [16.5, 39.4],
    [14.4, 31.5],
  ]);
  all('n_hockerr', 1, 0.5, [
    [17.6, 32.4],
    [17.7, 34.4],
    [17.6, 36.2],
    [17.7, 38.2],
    [17.6, 40],
    [17.7, 42],
  ]);
  for (const [x, z] of [
    [19.5, 33.5],
    [19.5, 41.5],
    [24.5, 46.5],
    [39.5, 46.5],
  ]) one('n_glasc', x, 1.5, z, 0.32, { glow: 0.8 });
  for (const z of [32.5, 37.5, 42.5]) {
    one('n_glasm', 49.4, 2.5, z, 0.32, { glow: 0.8 });
    one('n_flaschen', 49.7, 2.5, z, 0.55);
    one('n_lampr', 49.5, 6.6, z, 0.7, { hang: true, glow: 1 });
  }

  // ================================================================ Hinterbühne
  for (const x of [10.5, 18.5, 26.5, 34.5, 42.5, 51.5]) one('n_birne', x, 4.2, 23.5, 0.5, { hang: true, glow: 1 });
  one('n_flaschen', 8.6, 1.5, 19.4, 0.55);
  one('n_strauch', 11.6, 1, 17.5, 0.75);
  all('n_karton', 1, 0.85, [
    [23.6, 17.5],
    [28.4, 20.5],
    [9.4, 24.4],
    [38.4, 24.5],
  ]);
  all('n_mikro', 1, 0.32, [
    [32.6, 22.5],
    [17.4, 24.6],
  ]);
  all('n_sack', 1, 0.85, [
    [52.6, 20.4],
    [47.4, 24.5],
  ]);
  neon('n_kaus', 11, 3.5, 17, 1.4, 's');
  neon('n_kaus', 34, 3.5, 17, 1.4, 's');
  for (const x of [39, 41, 43]) for (const w of [0.4]) R.push({ sprite: '', x, y: 3.4, z: 18.05, w, role: 'glanz', to: [x - 0.3, 1, 19.8], tint: TEAL, glow: 0.5 });

  // ================================================================ Kai
  role('krake', 31, 6, 15.96, 0.62, { h: -1, far: true });
  neon('n_kkai', 40, 4, 16, 2.6, 'n');
  all('n_laterne2', 1, 1.25, [
    [7.6, 11],
    [22.1, 11],
    [49.6, 11],
    [58.2, 11],
  ], FAR);
  one('n_laterne', 35.6, 1, 11, 1.25, FAR);
  for (const x of [8, 22.5, 36, 50, 58.6]) cone(x, 5.1, 11, [x + 0.3, 1, 11], 1.8, x === 36 ? ICE : SODIUM, 0.75);
  for (const [x, z] of [
    [14, 5],
    [52, 4],
    [30, 3],
  ]) one('n_boje', x, 0.25, z, 0.55, { frames: 2, rate: 1.4, phase: x, ...FAR });
  one('n_ring', 41.5, 2.6, 9.98, 0.6, { face: [1, 0] });
  one('n_ring', 44.5, 2.6, 9.98, 0.6, { face: [1, 0] });
  all('n_karton', 1, 0.85, [
    [17, 13],
    [48.6, 14.6],
    [36.4, 15.4],
  ]);
  all('n_sack', 1, 0.85, [
    [25, 15.4],
    [44.5, 15.3],
  ]);
  one('n_kran', 16, 2.4, 1.2, 9, { far: true, face: [1, 0] });
  one('n_kran', 50, 2.4, 1.2, 7, { far: true, face: [1, 0] });
  one('n_schiff', 33, 0.3, 1.4, 11, { far: true, face: [1, 0] });
  return R;
}
