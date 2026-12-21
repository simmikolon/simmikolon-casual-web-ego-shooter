// Arenen: was mehrere Karten teilen – Lichtfarben, Fackeln.
import type { RGB } from '../../gfx/renderer';
import type { LightDef } from '../arena-def';

// ---------------------------------------------------------------- Arena 1

export const MAGENTA: RGB = [1.0, 0.16, 0.85];
export const CYAN: RGB = [0.12, 0.8, 1.0];
export const ORANGE: RGB = [1.0, 0.5, 0.12];
export const LIME: RGB = [0.5, 0.95, 0.2];
export const VIOLET: RGB = [0.66, 0.36, 1.0];
export const GHOST: RGB = [0.2, 1.0, 0.62];
/** Elmsfeuer der Sturmfeste: fahles Violett */
const ELMS: RGB = [0.56, 0.46, 1.0];

/** Fackel an einer Wandfläche; (dx,dz) zeigt von der Wand weg in den Raum. */
export function torch(x: number, z: number, dx: number, dz: number, kind: 'm' | 'c' | 'o' | 'g' | 'v', y = 0.82): LightDef {
  const col = kind === 'm' ? MAGENTA : kind === 'c' ? CYAN : kind === 'g' ? GHOST : kind === 'v' ? ELMS : ORANGE;
  return {
    x: x + dx * 0.4,
    y: y + 0.45,
    z: z + dz * 0.4,
    radius: 5.6,
    col: [col[0] * 1.25, col[1] * 1.25, col[2] * 1.25],
    sprite: 'torch_' + kind,
    sx: x + dx * 0.09,
    sy: y,
    sz: z + dz * 0.09,
    phase: (x * 3.7 + z * 1.3) % 6.28,
  };
}

/**
 * Für drehsymmetrische Arenen: stellt eine Fackel viermal auf, jeweils um 90° um die Mitte
 * (c,c) gedreht.
 */
export function torch4(L: LightDef[], c: number, x: number, z: number, dx: number, dz: number, kind: 'm' | 'c' | 'o' | 'g', y?: number): void {
  for (let k = 0; k < 4; k++) {
    L.push(torch(x, z, dx, dz, kind, y));
    [x, z] = [2 * c - z, x];
    [dx, dz] = [-dz, dx];
  }
}
export const AMBER: RGB = [1.0, 0.62, 0.22];
export const AQUA: RGB = [0.4, 0.88, 1.0];

/** Spiegelt die Westhälfte einer Karte nach Osten; Treppen, die nach West oder Ost steigen, drehen sich mit. */
const FLIP: Record<string, string> = { '<': '>', '>': '<', w: 'e', e: 'w' };
export const mirror = (rows: string[]): string[] => rows.map((r) => r + [...r].reverse().map((c) => FLIP[c] ?? c).join(''));
