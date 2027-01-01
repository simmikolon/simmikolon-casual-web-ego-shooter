// Was in den Katakomben wächst (gezeichnet in art/deko/gruftgruen.ts). Es liegt als eigenes Bild auf Mauer und Platten, nie in der Textur, und
// nur dort, wo Wasser herabläuft oder Licht hereinfällt: je Ort eine Handvoll Stellen, auf jeder Seite andere. Bei den Lichtlosen glimmen nur
// noch Sporen, und in der Aschekammer lebt nichts mehr.
import type { PropDef } from '../../arena-def';
import type { Werk } from '../level/werk';

/** Breite in natürlicher Größe (32 = ein Schritt) */
const BREIT = { moos0: 48, moos1: 60, moos2: 38, sporen0: 48, sporen1: 56, ranke0: 52, ranke1: 44, wurzel0: 48, wurzel1: 58, polster0: 48, polster1: 56, kriech0: 60, kriech1: 52 } as const;
type Art = keyof typeof BREIT;
type Wand = [number, number];
/** der Schritt von der Wand in den Raum */
const hinaus = (face: Wand): [number, number] => [-face[1], face[0]];

/** Wächst vom Boden die Wand hinauf: (x, z) liegt auf der Wandlinie, `face` = wohin sie schaut */
export const klettert = (w: Werk, art: Art, x: number, z: number, face: Wand, k = 1, more: Partial<PropDef> = {}): void => {
  const [dx, dz] = hinaus(face);
  // (auf einer Treppe beginnt es an der untersten Stufe)
  const fuss = [-1, 0, 1].map((s) => w.boden(x + dx * 0.5 + (s * face[0] * BREIT[art] * k) / 64, z + dz * 0.5 + (s * face[1] * BREIT[art] * k) / 64));
  w.wand('kt_' + art, x + dx * 0.03, Math.min(...fuss) - 0.02, z + dz * 0.03, BREIT[art] * k, face, more);
};
/** Hängt von einem Sims oder der Decke herab, die y über dem Boden des Ortes liegen */
export const haengt = (w: Werk, art: Art, x: number, y: number, z: number, face: Wand, k = 1, more: Partial<PropDef> = {}): void => {
  const [dx, dz] = hinaus(face);
  w.wand('kt_' + art, x + dx * 0.03, y, z + dz * 0.03, BREIT[art] * k, face, { hang: true, ...more });
};
/** Kriecht am Fuß der Wand hervor über den Boden */
export const kriecht = (w: Werk, art: Art, x: number, z: number, face: Wand, k = 1, more: Partial<PropDef> = {}): void => {
  const [dx, dz] = hinaus(face);
  const halb = (BREIT[art] * k) / 64;
  w.put('kt_' + art, x + dx * halb, z + dz * halb, BREIT[art] * k, { flat: true, rot: Math.atan2(-dx, dz), ...more }, 0.014);
};
