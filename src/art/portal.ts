// Die Maße des Tors am Altar, das sich öffnet, wenn eine Arena bezwungen ist: ein Spitzbogen aus Gold, der als Körper im Raum steht.
// Gezeichnet wird er in deko/tor.ts, zusammengesetzt in game/mechanics/portal.ts; was in ihm zu sehen ist, malt der Shader GATE_FS –
// alle drei müssen sich über seinen Umriss einig sein. 32 Pixel sind ein Schritt.

/** Größe des Tors in Pixeln */
export const GATE_W = 60,
  GATE_H = 78;
/** Lichte Breite (halb), die Höhe, in der der Bogen ansetzt, und wie dick der Rahmen ist */
export const GATE_HALF = 19,
  GATE_SPRING = 32,
  GATE_BAND = 7;
/** Radius der beiden Kreise, aus denen der Spitzbogen besteht (ihre Mitten liegen auf der Höhe des Ansatzes) */
export const GATE_R = 34;
/** Tiefe des Streifens für Laibung und Außenseite */
export const GATE_SIDE = 16;

/** Abstand (Pixel) zum Rand der Öffnung, außen positiv; u = quer ab der Mitte, v = Höhe über dem Fuß */
export function gateEdge(u: number, v: number): number {
  const a = Math.abs(u);
  if (v <= GATE_SPRING) return a - GATE_HALF;
  return Math.hypot(a + GATE_R - GATE_HALF, v - GATE_SPRING) - GATE_R;
}
