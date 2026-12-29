// Kulisse und Licht der Totenuhr (Grundriss und Kacheln stehen in totenuhr.ts).
//
// Jeder Raum hat eine Todesart, an der man ihn wiedererkennt: im Uhrhof wird gehängt, im Pendelhaus geteilt, im Uhrwerk
// zermahlen, in der Glockenhalle eingeschmolzen, im Kabinett gehäutet, im Garten verscharrt, in der Sandkammer verschüttet – und
// in der Sternwarte sieht einer dabei zu. Was leuchtet, steht in LAMPS: Bild und Licht gehören zusammen.
import type { RGB } from '../../gfx/renderer';
import type { Arena } from '../arena';
import type { AltarDef, FixedLight, GearDef, LightDef, PropDef, StringDef, WatchDef } from '../arena-def';
import { VIOLET } from './common';

/** Mitte des Hofs */
const C = 33;

/** Die vier Altäre in der Reihenfolge ihrer Zeichen (Sonne, Pendel, Stern, Blatt): Mitte, Höhe ihres Bodens, und wie man dorthin gerufen wird */
export const ALTARS: AltarDef[] = [
  { x: C, y: 0, z: C, to: 'IN DEN UHRHOF' },
  { x: 5, y: 1, z: 35, to: 'INS PENDELHAUS' },
  { x: 56, y: 1, z: 34, to: 'IN DIE STERNWARTE' },
  { x: 11, y: 2, z: 12, to: 'IN DEN GARTEN' },
];

/** Bäume im Garten (Mitte ihrer Zelle) … */
export const TREES: [number, number][] = [
  [3.5, 3.5],
  [19.5, 3.5],
  [3.5, 20.5],
  [13.5, 13.5],
  [16.5, 17.5],
  [5.5, 6.5],
];
/** … und die drei, die sich durch das Pflaster gebrochen haben: zwei im Hof, einer in den Gassen */
export const WILD: [number, number][] = [
  [23.5, 26.5],
  [42.5, 26.5],
  [14.5, 52.5],
];

// ---------------------------------------------------------------- Licht

const dim = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
/** Talg und Feuer, flüssiges Gold, Mond, Sternenglanz, Totenlichter */
const TALG: RGB = [1, 0.62, 0.26],
  GOLD: RGB = [1, 0.66, 0.22],
  MOON: RGB = [0.92, 0.84, 0.66],
  STAR: RGB = [0.42, 0.6, 1],
  GHOST: RGB = [0.2, 0.42, 1];

type Kind = 'korb' | 'leuchter' | 'kerzen' | 'kopf' | 'fratze' | 'ampel' | 'irrlicht' | 'blume' | 'treibt';
/** Bild, Breite in Pixeln, Bilder und Tempo, Höhe der Flamme (über dem Fuß bzw. unter der Decke), Reichweite, Farbe, Stärke */
const LAMP: Record<Kind, { sprite: string; w: number; frames: number; rate: number; y: number; reach: number; col: RGB; k: number; hang?: boolean; glow?: number }> = {
  korb: { sprite: 'tu_korb', w: 40, frames: 3, rate: 9, y: 2, reach: 8, col: TALG, k: 1.2 },
  leuchter: { sprite: 'tg_leuchter', w: 50, frames: 3, rate: 8, y: 2.5, reach: 8, col: TALG, k: 1.15 },
  kerzen: { sprite: 'tg_kerzen', w: 48, frames: 3, rate: 8, y: 1, reach: 5.6, col: TALG, k: 0.9 },
  kopf: { sprite: 'tg_kopf0_', w: 23, frames: 3, rate: 7, y: 2.1, reach: 6.8, col: TALG, k: 1 },
  fratze: { sprite: 'tg_kopf1_', w: 23, frames: 3, rate: 7, y: 2.1, reach: 6.8, col: TALG, k: 1 },
  ampel: { sprite: 'tg_ampel', w: 24, frames: 3, rate: 7, y: -1.1, reach: 8, col: TALG, k: 1.2, hang: true },
  irrlicht: { sprite: 'tg_irrlicht', w: 22, frames: 3, rate: 5, y: 0.5, reach: 5.4, col: GHOST, k: 1, glow: 0.4 },
  blume: { sprite: 'tg_blume', w: 40, frames: 0, rate: 0, y: 0.8, reach: 4.4, col: GHOST, k: 0.75 },
  treibt: { sprite: 'tg_treiblicht', w: 20, frames: 3, rate: 7, y: 0.7, reach: 5.2, col: TALG, k: 0.9 },
};
/** Art, x, z – und wie hoch, wenn nicht auf dem Boden (bzw. bei hängenden: wo die Decke ist); zuletzt, wie groß */
type Lamp = [Kind, number, number, (number | null)?, number?];
const LAMPS: Lamp[] = [
  // ---- Uhrhof: Feuerkörbe an den Säulen, zwei Köpfe am Fuß der Treppe
  ['korb', 25.5, 29.5],
  ['korb', 40.5, 29.5],
  ['korb', 25.5, 36.5],
  ['korb', 40.5, 36.5],
  ['kopf', 30.1, 38.7],
  ['fratze', 35.9, 38.7],
  ['kerzen', 31.5, 31.5, null, 34],
  ['kerzen', 34.5, 31.5, null, 34],
  // Altan
  ['korb', 29.2, 44.4],
  ['korb', 36.8, 44.4],
  ['kopf', 24.6, 41.5, 2.5],
  ['fratze', 41.4, 41.5, 2.5],
  // ---- Uhrwerk
  ['korb', 29.3, 16.6],
  ['korb', 36.7, 16.6],
  ['korb', 28.4, 4.2],
  ['korb', 37.6, 4.2],
  ['ampel', 25, 6.5, 5],
  ['ampel', 41, 6.5, 5],
  ['ampel', 25, 15.5, 5],
  ['ampel', 41, 15.5, 5],
  // ---- Glockenhalle
  ['korb', 25.8, 48],
  ['korb', 40.2, 48],
  ['kerzen', 25, 57.6],
  ['kerzen', 41, 57.6],
  // ---- Pendelhaus
  ['leuchter', 3.2, 33.1],
  ['leuchter', 3.2, 37],
  ['korb', 17.2, 30.9],
  ['korb', 17.2, 36],
  ['korb', 12.6, 42.9],
  ['kerzen', 5.6, 24.7],
  ['ampel', 14, 28.6, 5.6],
  ['ampel', 5.2, 40.4, 5.6],
  // ---- Sternwarte
  ['leuchter', 51.6, 28.6],
  ['leuchter', 60.4, 28.6],
  ['leuchter', 51.6, 39.4],
  ['leuchter', 60.4, 39.4],
  // ---- Garten: Totenlichter, sonst nur der Mond
  ['kerzen', 10, 9.4, null, 34],
  ['kerzen', 12.4, 14.4, null, 34],
  ['kopf', 20.4, 9.4],
  ['fratze', 20.4, 12.6],
  ['irrlicht', 5.6, 5.4, 2.5],
  ['irrlicht', 17.2, 7.4, 2.5],
  ['irrlicht', 5.4, 17.2, 2.7],
  ['treibt', 14.6, 18.6, 1.78],
  ['treibt', 18.2, 16.4, 1.78],
  ['blume', 3.5, 9, null, 40],
  ['blume', 18.3, 14.4, null, 40],
  // ---- Gang
  ['kopf', 20.6, 25.6],
  ['fratze', 19.4, 41.2],
  // ---- Gassen
  ['ampel', 10, 47.6, 5.3],
  ['korb', 7.6, 51],
  ['ampel', 19.4, 54, 5.3],
  ['ampel', 3, 57.5, 5.1],
  ['kopf', 18.4, 59.2],
  // ---- Kerzengang
  ['ampel', 46, 24, 5],
  ['kerzen', 45.5, 30.8, null, 34],
  ['ampel', 46, 42, 5],
  // ---- Uhrenkabinett
  ['leuchter', 46, 2.7],
  ['ampel', 49, 7.2, 5],
  ['ampel', 59, 7.4, 5],
  ['leuchter', 63.2, 2.7],
  ['ampel', 49.5, 14.6, 5],
  ['ampel', 51.4, 19.4, 5],
  ['ampel', 59, 14.4, 5],
  ['ampel', 60, 19.4, 5],
  // ---- Sandkammer
  ['ampel', 46, 53.6, 5],
  ['korb', 53.6, 49.2],
  ['korb', 61.4, 49.4],
  ['ampel', 61.4, 56.4, 5],
  ['kopf', 55, 60.2],
];

export function lights(a: Arena): LightDef[] {
  const L: LightDef[] = [];
  const shine = (x: number, y: number, z: number, radius: number, col: RGB, k: number, more: Partial<LightDef> = {}): void =>
    void L.push({ x, y, z, radius, col: dim(col, k), sprite: '', sx: x, sy: 0, sz: z, phase: x * 1.7 + z, ...more });
  for (const p of ALTARS) L.push({ x: p.x, y: p.y + 1.5, z: p.z, radius: 9, col: VIOLET, sprite: 'crystal', sx: p.x, sy: p.y + 0.72, sz: p.z, phase: p.x });
  for (const [kind, x, z, at] of LAMPS) {
    const d = LAMP[kind];
    shine(x, (at ?? a.groundAt(x, z)) + d.y, z, d.reach, d.col, d.k);
  }
  // das flüssige Gold: es atmet
  shine(C, 2.6, 58.6, 11, GOLD, 1.5);
  shine(C, 5, 59.6, 8, GOLD, 1.2);
  shine(C, 2.7, 51.6, 5.5, GOLD, 0.9);
  // unter dem Werk glüht es herauf
  shine(29, 2.3, 9.5, 5.5, GOLD, 0.8);
  shine(37, 2.3, 9.5, 5.5, GOLD, 0.8);
  shine(C, 2.3, 13, 5.5, GOLD, 0.8);
  // das Zifferblatt, von innen und von außen
  shine(C, 6.2, 24.8, 12, TALG, 0.8, { mode: 'steady' });
  shine(C, 5.6, 19, 9, TALG, 0.6, { mode: 'steady' });
  return L;
}

/** Festes Licht: der Mond, wo der Himmel offen ist */
export function fixed(): FixedLight[] {
  const L: FixedLight[] = [];
  const spot = (x: number, y: number, z: number, dx: number, dy: number, dz: number, cone: number, radius: number, col: RGB, k: number): void => {
    const l = Math.hypot(dx, dy, dz);
    L.push({ x, y, z, radius, col: dim(col, k), dir: [dx / l, dy / l, dz / l], cone });
  };
  // er steht hinter dem Turm: der Hof liegt in dessen Schatten, nur die Schultern der Mauern bekommen etwas ab
  spot(33, 12, 42, 0, -0.5, -1, 0.7, 24, MOON, 0.75);
  spot(43, 12, 38, -0.6, -0.5, -0.7, 0.6, 22, STAR, 0.6);
  spot(23, 12, 38, 0.6, -0.5, -0.7, 0.6, 22, STAR, 0.6);
  // durch das Auge der Kuppel fällt er auf den Altar
  spot(56, 12, 34, 0, -1, 0, 0.42, 13, MOON, 1.9);
  // Garten, Gassen, Gang
  spot(16, 12, 17, 0, -1, 0, 0.6, 14, MOON, 0.8);
  spot(7, 12, 6, 0.2, -1, 0.2, 0.7, 14, STAR, 0.7);
  spot(11, 12, 54, 0, -1, 0, 0.8, 14, STAR, 0.7);
  spot(19.5, 12, 33, 0, -1, 0, 0.7, 14, STAR, 0.7);
  return L;
}

// ---------------------------------------------------------------- Kulisse

/** Richtungen für Bilder an der Wand (PropDef.face): wohin sie schauen */
const SOUTH: [number, number] = [1, 0],
  NORTH: [number, number] = [-1, 0],
  EAST: [number, number] = [0, -1],
  WEST: [number, number] = [0, 1];
/** Größe eines Sprites in Schritten: 32 Pixel sind einer */
const px = (n: number): number => n / 32;
type More = Partial<PropDef>;

/**
 * Je Raum wenige große Stücke in Gruppen an den Rändern, die Mitte bleibt frei: gekämpft wird auf der Fläche, nicht im Gedränge.
 * So dicht wie im Klosterhof darf es werden, nicht dichter (alles zusammen höchstens 14 auf hundert begehbare Felder).
 */
export function props(a: Arena): PropDef[] {
  const P: PropDef[] = [];
  const ground = (x: number, z: number): number => a.surfaceAt(x, z);
  /** steht frei auf dem Boden und dreht sich zur Kamera; `y` nur, wo es auf etwas steht */
  const put = (sprite: string, x: number, z: number, w: number, more: More = {}): void => void P.push({ sprite, x, y: ground(x, z), z, w: px(w), ...more });
  /** hängt mit der oberen Mitte auf Höhe y */
  const hang = (sprite: string, x: number, y: number, z: number, w: number, more: More = {}): void => void P.push({ sprite, x, y, z, w: px(w), hang: true, ...more });
  /** ... und das an einer Kette bis hinauf zur Decke */
  const chained = (sprite: string, x: number, y: number, z: number, w: number, roof: number): void => {
    const n = Math.ceil(roof - y);
    hang('tg_kette' + n, x, y + n, z, 14);
    hang(sprite, x, y, z, w);
  };
  /** flach an einer Wand: untere Mitte */
  const wall = (sprite: string, x: number, y: number, z: number, w: number, face: [number, number], more: More = {}): void => void P.push({ sprite, x, y, z, w: px(w), face, ...more });
  /** flach auf dem Boden: Breite und Länge */
  const flat = (sprite: string, x: number, z: number, w: number, rot = 0, h = w, more: More = {}): void =>
    void P.push({ sprite, x, y: ground(x, z) + 0.014 + (P.length % 7) * 0.0012, z, w: px(w), h: px(h), flat: true, rot, ...more });
  const banner = (x: number, y: number, z: number, face: [number, number], w = 42): void => wall('tu_fahne', x, y, z, w, face, { hang: true, frames: 3, rate: 3, wind: true, phase: x + z });
  const drip = (x: number, y: number, z: number, rate = 0.5): void => void P.push({ sprite: '', x, y, z, w: 0, emit: 'drip', rate, phase: x * 1.3 + z });
  const haze = (kind: 'mist' | 'steam' | 'fume', x: number, z: number, y = ground(x, z)): void => void P.push({ sprite: '', x, y, z, w: 0, emit: kind });
  const far = { far: true };

  // ---- was leuchtet
  let n = 0;
  for (const [kind, x, z, at, w] of LAMPS) {
    const d = LAMP[kind];
    const sprite = kind === 'blume' ? d.sprite + n++ : d.sprite;
    P.push({ sprite, x, y: at ?? ground(x, z), z, w: px(w ?? d.w), ...(d.frames ? { frames: d.frames, rate: d.rate, phase: x * 1.9 + z } : {}), ...(d.hang ? { hang: true } : {}), ...(d.glow ? { glow: d.glow } : {}) });
  }

  // ---- Galgenbäume; wo kein Rasen ist, liegt ihr Laub auf dem Pflaster und auf dem Teich
  TREES.concat(WILD).forEach(([x, z], k) => {
    put('tg_baum' + (k === 1 || k === 4 || k > 5 ? 0 : 1), x, z, k === 5 ? 96 : k === 4 ? 150 : k > 5 ? 136 : 128, { y: ground(x, z) + (k > 5 ? 0.1 : 0.2), ...far });
    if (k > 2 && k !== 5) flat('tg_laub', x + 1.1, z + 0.7, 52, k);
  });

  // ---- Uhrhof: links der Galgen und was er hergab, rechts der Karren, der sie abholt
  put('tu_chronos', 28.5, 24.5, 88, { y: 0.5, ...far });
  put('tu_nacht', 37.5, 24.5, 70, { y: 0.5, ...far });
  for (const s of [-1, 1]) {
    put('tu_fiale', C + s * 5.4, 22.5, 48, { y: 9, ...far });
    put('tu_fiale', C + s * 9.5, 25.5, 40, { y: 7, ...far });
    put('tu_fiale', C + s * 11.5, 36.5, 40, { y: 7, ...far });
    const [x, face] = s < 0 ? [22.05, EAST] : [43.95, WEST];
    banner(x, 5.9, 28.5, face);
    banner(x, 5.9, 36.5, face);
    banner(C + s * 6, 6.7, 44.95, NORTH);
  }
  put('tg_galgen', 25.4, 39.2, 108);
  put('tg_haufen0', 23.9, 35.8, 112);
  put('tg_karren', 39.8, 39.1, 116);
  put('tg_pfahl0', 22.9, 30, 48);
  put('tg_pfahl1', 43.1, 30, 48);
  put('tg_dorn0', 41.1, 25.7, 44);
  put('tg_gras0', 22.4, 27.6, 28);
  put('tg_gras1', 43.5, 28, 28);
  // Altan
  put('tg_haufen1', 24, 43.7, 112);
  put('tg_stumpf', 39.6, 42.8, 52);
  put('tg_pfahl0', 42.4, 43.6, 48);
  // es ist von den Seilen auf das Pflaster gelaufen, und vom Altar hat man sie fortgeschleift
  flat('tg_blut0', 29.4, 24.1, 52, 1);
  flat('tg_blut1', 36.8, 24.1, 52, 2);
  flat('tg_blut2', 33.4, 29.4, 34, 0.06, 104);
  flat('tg_blut2', 32.5, 26.2, 34, -0.05, 104);
  flat('tg_blut0', 31, 33.9, 60, 1);
  flat('tg_blut1', 24.6, 39.2, 60, 0.4);
  flat('tg_blut0', 40.2, 39.6, 72, 2.2);
  for (const [x, z] of [
    [30.6, 26.6],
    [39.4, 32],
    [34.8, 40.4],
  ])
    flat('tg_laub', x, z, 48, x * 2);
  haze('mist', 24.6, 32.6);
  haze('mist', 41.4, 33.6);
  drip(31.6, 3.9, 23.7, 0.6);
  drip(22.3, 6.5, 31.2, 0.45);
  drip(43.7, 6.5, 31.8, 0.6);

  // ---- Uhrwerk: Särge, in denen es schlägt; was in die Räder kommt, hängt schon bereit
  put('tg_sarg', 30.8, 3.5, 44, { frames: 2, rate: 1.4 });
  put('tg_sarg', 35.2, 3.5, 44, { frames: 2, rate: 1.4, phase: 0.5 });
  for (const z of [5.5, 13.5]) {
    banner(27.05, 7, z, EAST);
    banner(38.95, 7, z, WEST);
  }
  chained('tg_haken0', 30.2, 5.4, 7.2, 34, 8);
  chained('tg_haken1', 37.1, 5.2, 12.4, 34, 8);
  chained('tg_kaefig1', 31, 6, 15.4, 46, 8);
  put('tg_haufen0', 29.4, 14.8, 112);
  put('tg_muskel1', 41.4, 13, 48);
  wall('tg_haut', 24.04, 2.3, 13, 60, EAST);
  flat('tg_blut0', 30.6, 13.2, 72, 1);
  flat('tg_blut1', 36, 6.4, 72, 2);
  flat('tg_blut2', 28.6, 11.4, 34, 0.1, 104);
  haze('steam', 31, 13.6);
  haze('steam', 36.8, 8);
  haze('steam', 28.8, 10.6);
  drip(30.2, 3.1, 7.2, 0.8);
  drip(37.1, 2.9, 12.4, 0.6);

  // ---- Glockenhalle: das Gesicht speit, was aus ihnen geworden ist
  wall('tu_ofen', C, 3, 60.95, 160, NORTH, { glow: 0.12, ...far });
  put('tu_glocke1', C, 54.3, 118, { y: 2.22 });
  hang('tu_glocke0', 27.6, 7, 53, 84);
  hang('tu_glocke0', 38.4, 7, 53, 84);
  put('tu_laeuter', 26.2, 54.2, 50, { frames: 3, rate: 1.7 });
  put('tu_laeuter', 39.8, 54.2, 50, { frames: 3, rate: 1.7, phase: 1.4 });
  chained('tg_haken2', 31.2, 5, 57.2, 34, 7);
  chained('tg_haken1', 34.8, 5, 57.2, 34, 7);
  const molten = { tint: [1.5, 1.02, 0.42] as RGB, glow: 0.5 };
  put('tg_sand0', 32, 58.7, 30, molten);
  put('tg_sand1', 34.4, 59.5, 30, molten);
  put('tg_haufen1', 28, 59.4, 112);
  put('tg_karren', 38.6, 56, 116);
  banner(24.05, 6, 52, EAST);
  banner(41.95, 6, 52, WEST);
  flat('tg_blut2', 29.4, 56.8, 34, 1.4, 104);
  flat('tg_blut2', 36.6, 57.6, 34, -1.3, 104);
  flat('tg_blut0', 30.4, 53.8, 72, 1);
  haze('fume', 32, 59);
  haze('fume', 33, 56.4);
  haze('fume', 34.6, 54.6);

  // ---- Pendelhaus: Fleisch an Ketten, hinten links und vorn rechts; auf der Bühne steht noch einer
  for (const [x, z, k] of [
    [3.4, 27.8, 0],
    [5.9, 26.2, 2],
    [15.6, 38.4, 1],
    [14.8, 40.6, 0],
  ]) {
    chained('tg_haken' + k, x, 5.9 - ((x * 7) % 1) * 0.5, z, 34, 8);
    flat('tg_blut' + (k & 1), x, z, 52, x + z);
  }
  drip(3.4, 3.2, 27.8, 0.8);
  drip(15.6, 3.2, 38.4, 0.6);
  chained('tg_kaefig0', 5, 6.4, 42.4, 46, 8);
  put('tg_haufen0', 4.2, 43, 112);
  put('tg_stumpf', 7, 32.2, 52);
  put('tg_muskel0', 15.4, 25.2, 48);
  wall('tg_haut', 2.04, 2.1, 31, 64, EAST);
  wall('tg_haut', 2.04, 2.1, 38.4, 64, EAST);
  banner(2.05, 7, 34.9, EAST, 52);
  flat('tg_blut2', 8.3, 30.4, 34, 0.1, 104);
  flat('tg_blut2', 11.9, 36.4, 34, -0.1, 104);
  flat('tg_blut2', 6.6, 34.4, 34, 1.5, 104);
  haze('mist', 10, 29);
  haze('mist', 10, 40);

  // ---- Sternwarte: der Astronom hat sich zu Tode gesehen
  put('tu_fernrohr', 62.2, 33.6, 128);
  put('tu_globus', 60.4, 30.8, 56);
  put('tu_sphaere', 53, 38, 52, { frames: 3, rate: 3, phase: 1 });
  put('tg_pult', 59.4, 37.2, 48);
  put('tg_haufen1', 56.6, 41.8, 100);
  put('tg_pfahl1', 57.6, 26, 48);
  P.push({ sprite: '', x: 56, y: 1.5, z: 34, w: 1.5, h: 10, role: 'shaft', tint: [0.75, 0.66, 0.4], glow: 0.8, far: true });
  hang('tg_haken2', 62.4, 5, 37.4, 34);
  hang('tg_kaefig0', 54.2, 5, 42, 46);
  flat('tg_blut2', 57.7, 33.8, 34, 1.5, 104);
  flat('tg_blut2', 60, 33.4, 34, 1.65, 104);
  flat('tg_blut0', 54, 32, 60, 1);
  wall('tg_haut', 48.05, 1.9, 38.4, 60, EAST);

  // ---- Stundengarten: am Weg Galgen und Rad, drumherum liegt, wer hier verscharrt ist
  put('tg_galgen', 5.6, 11, 108);
  put('tg_rad', 14.6, 11.4, 92);
  put('tg_pfahl0', 9.2, 3, 48);
  put('tg_pfahl1', 12.6, 3, 48);
  put('tg_haufen0', 6.4, 20.5, 112);
  for (const [k, x, z] of [
    [0, 4.4, 9.2],
    [1, 2.8, 13.4],
    [2, 7.2, 13.8],
    [2, 14.4, 8.8],
    [0, 17.4, 9.2],
    [1, 19.8, 19.4],
  ])
    put('bh_grab' + k, x, z, 34);
  // der Teich: sie treiben, wo sie hineingegangen sind
  put('tg_treibt0', 15.6, 16.5, 72);
  put('tg_treibt1', 17.6, 18.4, 72);
  put('tg_schilf', 13.3, 18.6, 38);
  put('tg_schilf', 18.9, 17.4, 38);
  put('tg_schilf', 15, 20.9, 38);
  put('tg_dorn1', 3, 5.4, 48);
  put('tg_dorn1', 19.4, 7.8, 48);
  put('tg_dorn0', 12.6, 16.2, 48);
  for (const [x, z] of [
    [3.6, 9.9],
    [2.4, 17.6],
    [6.6, 14.4],
    [19.6, 5.2],
    [18.2, 9.9],
    [12.6, 13.2],
  ])
    put('tg_gras' + (Math.round(x) & 1), x, z, 32);
  flat('tg_laub', 10.4, 8, 48, 1);
  flat('tg_laub', 10, 15.6, 48, 2);
  flat('tg_blut0', 9.4, 12.6, 60, 1);
  flat('tg_blut1', 5.6, 11.6, 60, 2);
  haze('mist', 16, 16.4);
  haze('mist', 6, 5);
  haze('mist', 10.6, 11.8);

  // ---- Gang
  put('tg_gras0', 20.7, 32.6, 28);
  flat('tg_blut2', 20, 33.8, 34, 0.05, 104);
  haze('mist', 20, 33);
  drip(20.8, 6.6, 36, 0.5);

  // ---- Gassen: jedes Haus ist aufgebrochen, am Brunnen steht der Karren
  for (const [k, x, y, z, w, face] of [
    [0, 5, 6, 52.05, 112, SOUTH],
    [1, 13.5, 6, 49.95, 112, SOUTH],
    [1, 18.4, 6, 52.05, 112, NORTH],
    [0, 13.8, 6, 57.05, 100, NORTH],
    [1, 6.4, 6, 57.05, 112, NORTH],
    [0, 7.4, 6, 61.05, 112, NORTH],
  ] as [number, number, number, number, number, [number, number]][])
    wall('tg_giebel' + k, x, y, z, w, face, far);
  wall('tg_fenster', 13.5, 4.1, 50.04, 40, SOUTH);
  wall('tg_fenster', 13, 4, 56.96, 40, NORTH);
  wall('tg_leine', 17.6, 3.7, 50.3, 116, SOUTH);
  put('tg_karren', 4.4, 53, 104);
  put('tg_haufen0', 13.4, 55.7, 96);
  put('tg_stumpf', 17.4, 50.6, 52);
  put('tg_sand0', 11.4, 53.5, 30, { y: 2.72 });
  put('tg_sand1', 12.6, 53.3, 30, { y: 2.72 });
  put('tg_gras1', 15.4, 51.3, 28);
  put('tg_gras0', 2.4, 53.6, 28);
  flat('tg_blut0', 11.6, 55.6, 72, 1);
  flat('tg_blut2', 17.4, 51.4, 34, 1.6, 104);
  flat('tg_blut1', 4.6, 53.6, 60, 2);
  haze('mist', 8.4, 52.4);
  haze('mist', 14.6, 54.4);
  drip(9.4, 5.6, 50.2, 0.6);

  // ---- Kerzengang
  flat('tg_blut2', 46, 33, 34, 0.04, 104);

  // ---- Uhrenkabinett: hier wird aus Haut Pergament und aus Herzen ein Werk
  for (const [x, z] of [
    [53.5, 3],
    [63.4, 13.5],
    [45.5, 20.5],
  ])
    put('tg_kopfuhr', x, z, 30, { y: 2.5 });
  for (const [x, z, k] of [
    [45.8, 7.6, 0],
    [63.4, 9, 0],
    [55.7, 20.9, 1],
    [53.4, 14, 1],
  ])
    put('tg_sarg', x, z, 42, { frames: 2, rate: 1.4, phase: k * 0.5 + x });
  put('tg_muskel1', 58.6, 4.6, 48);
  put('tg_muskel0', 48.6, 17.3, 48);
  put('tg_muskel0', 56, 13.7, 48);
  put('tg_pult', 49.4, 3.6, 48);
  put('tg_haufen0', 61, 20.4, 90);
  wall('tg_haut', 48.5, 2.2, 2.04, 64, SOUTH);
  wall('tg_haut', 63.96, 2.2, 6, 64, WEST);
  wall('tg_leine', 47.5, 2.3, 13.06, 116, SOUTH);
  hang('tg_haken0', 50, 5, 9.4, 34);
  hang('tg_kaefig1', 61.6, 5, 8.4, 44);
  flat('tg_blut0', 50, 13.6, 60, 1);
  flat('tg_blut1', 59.4, 10.4, 72, 2);
  flat('tg_blut0', 50, 9.4, 52, 0.3);

  // ---- Sandkammer: das Stundenglas, in dem einer ertrinkt
  put('tu_sanduhr', 57, 55, 62, { y: 2 });
  for (const [x, z, w] of [
    [54.2, 51.4, 7],
    [60.6, 52.4, 6],
    [59, 58.2, 7],
    [46.4, 50.6, 5],
  ]) {
    // Sand rieselt aus den Fugen der Decke
    const f = ground(x, z);
    P.push({ sprite: 'tu_riesel', x, y: f, z, w: px(w), h: 5 - f, frames: 3, rate: 10, phase: x, tint: [0.62, 0.58, 0.52] });
  }
  put('tg_rippen', 57.4, 60, 104);
  put('tg_sand1', 58.8, 53, 30);
  put('tg_sand0', 55.2, 57.4, 30);
  put('tg_sand0', 61.8, 54.6, 30);
  put('tg_sand1', 46.6, 58, 30);
  put('tg_pfahl1', 62.6, 57.8, 44);
  hang('tg_kaefig0', 60, 5, 56, 46);
  return P;
}

/** Wo die Raben hocken: auf den Mauern um den Hof, auf Galgen und Rad, im Garten auf den Steinen */
export const RAVENS: [number, number, number][] = [
  [23.6, 7, 28.5],
  [42.4, 7, 28.5],
  [21.8, 7, 34.4],
  [44.2, 7, 35],
  [25.5, 4, 28.5],
  [40.5, 4, 28.5],
  [40.5, 4, 37.5],
  [24, 3.85, 38.6],
  [27.6, 2.5, 41.5],
  [8.5, 2.5, 3.5],
  [2.5, 2.5, 8.5],
  [19.5, 2.5, 14.5],
  [13.5, 2.5, 3.5],
  [14.6, 5.5, 11.4],
  [11.5, 2.75, 53.5],
  [6.5, 5, 21.9],
  [15.5, 5, 21.9],
];

/** Seile quer über die Gassen, an denen die Ampeln hängen */
export const ROPES: StringDef[] = (
  [
    [9, 47.6, 11, 47.6, 5.6],
    [19.4, 53, 19.4, 55, 5.6],
    [2, 57.5, 4, 57.5, 5.4],
  ] as [number, number, number, number, number][]
).map(([ax, az, bx, bz, y]) => ({ ax, ay: y, az, bx, by: y, bz, bulbs: 1, sag: 0.3, cols: [dim(TALG, 0.2)] }));

// ---------------------------------------------------------------- Was geht und schlägt (mechanics/watch.ts)

export const WATCH: WatchDef = {
  altars: ALTARS,
  dial: { x: C, y: 6.2, z: 23, r: 3.1 },
  death: { x: C, y: 7.6, z: 22.3, ledge: 9 },
  // unter dem Zifferblatt hängen sie, sechs links und sechs rechts: mit jeder Welle fällt einer
  ropes: [27.6, 28.2, 28.8, 29.4, 30, 30.6, 35.4, 36, 36.6, 37.2, 37.8, 38.4].map((x, i) => ({ x, y: 4.7, z: 23.6 + (i % 2) * 0.16, len: 0.42 + ((i * 7) % 5) * 0.1 })),
  gears: [
    // am Werk: vorn und hinten greifen drei ineinander, an den Schmalseiten zwei
    ...[12.08, 7.92].flatMap((z, i): GearDef[] => [
      { x: 32.6, y: 4.5, z, kind: 0, plane: 'z', step: 1, rack: i === 0 },
      { x: 29.1, y: 6.1, z, kind: 1, plane: 'z', step: -1, phase: 0.1 },
      { x: 35.3, y: 6.24, z, kind: 2, plane: 'z', step: -1, phase: 0.16 },
      { x: 35.2, y: 3.1, z: z + (i ? -0.04 : 0.04), kind: 2, plane: 'z', step: -1 },
    ]),
    ...[29.92, 36.08].flatMap((x): GearDef[] => [
      { x, y: 3.9, z: 10.6, kind: 1, plane: 'x', step: 1 },
      { x, y: 4.6, z: 8.25, kind: 2, plane: 'x', step: -1, phase: 0.1 },
    ]),
    // hinter dem Zifferblatt: auf das große ist einer gebunden, er dreht sich mit der Zeit
    { x: C, y: 5.6, z: 20.9, kind: 0, plane: 'z', step: 1, rack: true },
    { x: 29.4, y: 6.75, z: 20.86, kind: 1, plane: 'z', step: -1, phase: 0.05 },
    { x: 36.7, y: 4.8, z: 20.86, kind: 1, plane: 'z', step: -1 },
    { x: 35.6, y: 7.5, z: 20.84, kind: 2, plane: 'z', step: -1, phase: 0.1 },
    { x: 30.4, y: 3.7, z: 20.82, kind: 2, plane: 'z', step: -1 },
    // an der Achse des Pendels
    { x: 10.6, y: 7.3, z: 34.5, kind: 1, plane: 'x', step: 1 },
    { x: 10.6, y: 7, z: 36.9, kind: 2, plane: 'x', step: -1, phase: 0.1 },
    { x: 9.4, y: 7.3, z: 34.5, kind: 1, plane: 'x', step: -1 },
  ],
  signs: [
    // Hof und seine Tore
    { x: 22.03, y: 3.1, z: 33.5, face: EAST, to: 1 },
    { x: 43.97, y: 3.1, z: 33.5, face: WEST, to: 2 },
    // Gang und Kerzengang
    { x: 20.97, y: 3.1, z: 33.5, face: WEST, to: 0 },
    { x: 19.03, y: 3.1, z: 33.5, face: EAST, to: 1 },
    { x: 20, y: 4.7, z: 23.03, face: SOUTH, to: 3 },
    { x: 45.03, y: 3.1, z: 33.5, face: EAST, to: 0 },
    { x: 46.97, y: 3.1, z: 33.5, face: WEST, to: 2 },
    // aus den Räumen
    { x: 17.97, y: 3.6, z: 33.5, face: WEST, to: 0 },
    { x: 10, y: 4.7, z: 24.03, face: SOUTH, to: 3 },
    { x: 48.03, y: 3.6, z: 33.5, face: EAST, to: 0 },
    { x: 20, y: 5, z: 21.97, face: NORTH, to: 0 },
    { x: 10, y: 5, z: 21.97, face: NORTH, to: 1 },
    { x: 20.97, y: 5, z: 11, face: WEST, to: 2 },
    { x: 24.03, y: 4.2, z: 11, face: EAST, to: 3 },
    { x: 41.97, y: 4.2, z: 11, face: WEST, to: 2 },
    { x: 45.03, y: 4, z: 11, face: EAST, to: 3 },
    { x: 56, y: 4, z: 21.97, face: NORTH, to: 2 },
    { x: 46, y: 4, z: 21.97, face: NORTH, to: 0 },
    { x: 56, y: 4, z: 47.03, face: SOUTH, to: 2 },
    { x: C, y: 5.1, z: 47.03, face: SOUTH, to: 0 },
    { x: 10, y: 4.9, z: 47.03, face: SOUTH, to: 1 },
  ],
  pendulum: { x: 10, y: 7.9, z: 34.5, len: 6.9, swing: 0.62, time: 5.2 },
  orrery: { x: 56, y: 3.6, z: 34, r: 3.1 },
};
