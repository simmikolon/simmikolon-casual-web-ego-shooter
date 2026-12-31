// Maße im Himmelsbild über dem Sonnengrab, für die Maler (index.ts) und den Shader (gfx/himmel/sonnengrab.ts).
/** So viele Zeilen des Panoramas liegen unter dem Horizont: zwischen den Inseln sieht man in die Tiefe */
export const UNTEN = 60;
/** Das Schwarze Loch: Breite und Höhe seines Bildes, die Höhe seiner Mitte über dem Horizont, sein Halbmesser (Schwarzschildradius) in Himmelspunkten */
export const LOCH_W = 340,
  LOCH_H = 168,
  LOCH_Y = 80,
  RS = 12;
/** Seine Scheibe: Innen- und Außenrand in Schwarzschildradien, wie flach man auf sie blickt und wie schief sie hängt (Bogenmaß) */
export const INNEN = 2.9,
  AUSSEN = 12.6,
  FLACH = 0.155,
  SCHIEF = 0.21;
/** Der Schatten: innerhalb dieses Halbmessers (Himmelspunkte) kommt kein Licht zurück */
export const SCHATTEN = 2.598 * RS;
/** Die Glut der Scheibe als Polarbild: Punkte rundum, Zeilen von innen nach außen */
export const GLUT_W = 512,
  GLUT_H = 64;
/** Kantenlänge des Gesichts, das im Blutmond im Schatten erscheint */
export const FRATZE = 64;
/** Der Stern, den es gerade frisst: Ort (Abstand zur Mitte des Lochs, Höhe) und Halbmesser */
export const OPFER_X = -258,
  OPFER_Y = 66,
  OPFER_R = 15;
