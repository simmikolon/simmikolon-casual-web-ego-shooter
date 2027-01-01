// Was sich die Orte der Level (Abstieg, Zwingburg, Katakomben) an Steinen teilen: Blöcke, der Altar und die Durchgänge mit Fallgitter. Alle Kacheln gibt es schon in
// den anderen Arenen; das Gitter mit dem Schädel im Sturz sieht überall gleich aus, damit man es an jedem Ort als Ausgang erkennt.
import { T } from '../../../art/tiles/ids';
import { type CellType, type Seg, type Tex, h2 } from '../../arena';

export const block = (h: number, side: Tex, top: Tex, more: Partial<CellType> = {}): CellType => ({ solid: true, height: h, ceil: 0, segs: [{ y0: 0, y1: h, tex: side }], topTex: top, ...more });

export const treppe = (dx: number, dz: number, stufe: number, stirn: number, more: Partial<CellType> = {}): CellType => ({ solid: false, height: 0, ceil: 0, floorTex: stufe, riserTex: stirn, stair: [dx, dz], ...more });

export const ALTAR: CellType = block(0.5, T.ALTAR, T.ALTARTOP);

/** So hoch sind die Durchgänge mit Fallgitter */
export const TOR_H = 2;

/**
 * Durchgang, zwei Zellen breit: die linke steht auf geradem x (führt er nach Osten: die nördliche auf geradem z), darüber sitzt der Schädel.
 * `stein` ist das Mauerwerk darüber (bis `top`), `boden` der Boden. Als Gitter (`gate`) läuft seine Schiene quer zum Weg, `quer`: dem nach Osten.
 */
export const durchgang = (top: number, stein: Tex, boden: Tex, gate = false, quer = false): CellType => ({
  solid: false,
  height: 0,
  ceil: TOR_H,
  floorTex: gate ? (quer ? T.OSS_SILL_V : T.OSS_SILL_H) : boden,
  ceilTex: gate ? (quer ? T.OSS_SILL_V : T.OSS_SILL_H) : T.BH_STONE,
  over: top,
  lintel: [
    { y0: TOR_H, y1: 3, tex: (x, z) => T.BH_ARCH0 + ((quer ? z : x) & 1) },
    ...Array.from({ length: Math.ceil(top) - 3 }, (_, k): Seg => ({ y0: 3 + k, y1: Math.min(top, 4 + k), tex: stein })),
  ],
  ...(gate ? { gate: true } : {}),
});

/** Wählt nach Ort eine von mehreren Kacheln, jede mit ihrem Anteil (die letzte bekommt den Rest) */
export const wahl =
  (seed: number, ...teile: [number, number][]) =>
  (x: number, z: number): number => {
    let r = h2(x * 7 + seed, z * 5 + seed * 3);
    for (const [tex, share] of teile) if ((r -= share) < 0) return tex;
    return teile[teile.length - 1][0];
  };

/** Seiten der Zelle, an denen etwas anderes liegt (1 N, 2 O, 4 S, 8 W): dort sitzt bei Beeten und Becken der Randstein */
export const seiten = (map: string[], x: number, z: number, gleich: string): number => {
  const at = (a: number, b: number): boolean => gleich.includes(map[b]?.[a] ?? '#');
  return (at(x, z - 1) ? 0 : 1) | (at(x + 1, z) ? 0 : 2) | (at(x, z + 1) ? 0 : 4) | (at(x - 1, z) ? 0 : 8);
};

/** Pfützen: Mitte und Halbachsen. `nass` sagt, ob Wasser steht; `bits` welche Ecken der Zelle nass sind (für KH_WET0 und BH_WET0) */
export const pfuetzen = (list: [number, number, number, number][]): { nass: (x: number, z: number) => boolean; bits: (x: number, z: number) => number } => {
  const nass = (x: number, z: number): boolean => list.some(([px, pz, rx, rz]) => ((x - px) / rx) ** 2 + ((z - pz) / rz) ** 2 < 1);
  const e = (x: number, z: number): number => (nass(x, z) ? 1 : 0);
  return { nass, bits: (x, z) => e(x, z) | (e(x + 1, z) << 1) | (e(x, z + 1) << 2) | (e(x + 1, z + 1) << 3) };
};

/** Mauer der Höhe h, Reihe für Reihe: k = 0 ist der Fuß */
export const reihen = (h: number, tex: (k: number) => Tex, von = 0): Seg[] =>
  Array.from({ length: Math.ceil(h) - Math.floor(von) }, (_, i) => {
    const k = Math.floor(von) + i;
    return { y0: Math.max(k, von), y1: Math.min(h, k + 1), tex: tex(k) };
  });
export const mauer = (h: number, tex: (k: number) => Tex, more: Partial<CellType> = {}): CellType => ({ solid: true, height: h, ceil: 0, segs: reihen(h, tex), ...more });
export const offen = (floorTex: Tex, more: Partial<CellType> = {}): CellType => ({ solid: false, height: 0, ceil: 0, floorTex, ...more });

/** Ein Streuwert je Ort und Reihe: danach wählt eine Mauer ihre Kacheln */
export const streu = (x: number, z: number, k = 0): number => h2(x * 7 + 3 + k * 13, z * 3 + 5);
