// Maße im Himmelsbild der Glutkrypta, für den Maler (index.ts) und den Shader (gfx/himmel/krypta.ts).
/** Das Bild des Mondes samt seiner Trümmer; die Mondmitte liegt in der Bildmitte */
export const MOND_W = 512,
  MOND_H = 128;
/** Halbmesser des Mondes und seine Höhe: Vom Eingang aus blicken die Augenhöhlen gerade über die Krone der Totenmaske */
export const MOND_R = 48,
  MOND_Y = 86;
/** Das Gesicht eines Aschekönigs in den Wolken, und so viele gibt es */
export const GESICHT_W = 96,
  GESICHT_H = 80,
  GESICHTER = 3;

/** Was am Horizont brennt: Ort, Höhe des Feuers, halbe Breite, wie viel Rauch davon aufsteigt (0..1) */
export const FEUER: readonly (readonly [x: number, y: number, breit: number, rauch: number])[] = [
  [36, 58, 9, 0.75],
  [92, 52, 7, 0.5],
  [1500, 50, 7, 0.4],
  [226, 40, 26, 1],
  [560, 46, 7, 0.55],
  [806, 94, 4, 0.45],
  [668, 48, 7, 0.6],
];
