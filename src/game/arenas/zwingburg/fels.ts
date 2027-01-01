// Der Fels, auf dem die Zwingburg steht: Moor, Grotte und Schlucht teilen ihn sich.
import { T } from '../../../art/tiles/ids';
import { h2 } from '../../arena';

/** Grauer Fels, Reihe k: am Fuß Moos, hier und da ein Rinnsal – das läuft die ganze Wand hinab, darum entscheidet die Spalte */
export const fels =
  (k: number, krone = false) =>
  (x: number, z: number): number => {
    if (krone) return T.KL_ROCK_TOP;
    if (h2(x * 11 + 5, z * 17 + 9) < 0.07) return T.KL_ROCK_WET;
    const q = h2(x * 7 + k * 13 + 3, z * 5 + k * 3 + 1);
    return k === 0 ? (q < 0.34 ? T.KL_ROCK_MOSS : q < 0.66 ? T.KL_ROCK : T.KL_ROCK2) : q < 0.54 ? T.KL_ROCK : T.KL_ROCK2;
  };

export const moos = (x: number, z: number): number => {
  const r = h2(x + 3, z + 17);
  return r < 0.5 ? T.KL_MOSS_FLOOR : r < 0.84 ? T.KL_MOSS_FLOOR2 : T.KL_MOSS_FLOOR3;
};
export const erde = (x: number, z: number): number => {
  const r = h2(x + 13, z + 29);
  return r < 0.5 ? T.KL_EARTH : r < 0.84 ? T.KL_EARTH2 : T.KL_EARTH_BONES;
};
export const hoehlengrund = (x: number, z: number): number => {
  const r = h2(x + 11, z + 7);
  return r < 0.5 ? T.KL_CAVE_FLOOR : r < 0.9 ? T.KL_CAVE_FLOOR2 : T.KL_CAVE_FLOOR3;
};
