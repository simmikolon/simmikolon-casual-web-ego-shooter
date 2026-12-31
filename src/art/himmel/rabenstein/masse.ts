// Maße im Himmelsbild über dem Rabenstein, für den Maler (index.ts) und den Shader (gfx/himmel/rabenstein.ts).
/** Kantenlänge der Regenbogenhaut, ihr Halbmesser – und die Höhe, auf der das Auge des Sturms steht: über dem Blutgericht */
export const IRIS = 64,
  IRIS_R = 27,
  AUGE_Y = 100;
/** Halbe Breite der Lidspalte, und so weit öffnen sich das obere und das untere Lid */
export const SPALT = 98,
  LID_OBEN = 33,
  LID_UNTEN = 25;
/** Der Wirbel liegt als Polarbild da: innerster Radius, Zeilen je Verdopplung (natürlicher Logarithmus), Stauchung in der Höhe */
export const WIRBEL_R = 26,
  WIRBEL_ZEILEN = 62,
  WIRBEL_STAUCH = 2.2;
/** Der Henker am Horizont: Breite und Höhe seines Bildes, wo er steht (im Süden, dem Auge gegenüber) und wie hoch seine Füße */
export const HENKER_W = 116,
  HENKER_H = 102,
  HENKER_X = 384,
  HENKER_Y = 25;
