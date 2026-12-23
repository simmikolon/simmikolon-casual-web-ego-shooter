// Turmsturm: was die Etagen teilen – die Stimmung des Turms bei Nacht und die Prüfung eines Grundrisses.
import type { Theme } from '../../gfx/renderer';
import type { ArenaDef } from '../arena-def';
import type { FloorPlan } from './kit';

/** Nacht im Hochhaus: kühles Restlicht, kaum Dunst – das meiste Licht kommt aus den Deckenleuchten. */
export const TOWER_THEME: Theme = {
  fog: [0.035, 0.045, 0.07],
  fogDensity: 0.016,
  ambient: [0.2, 0.22, 0.27],
  // das „Mondlicht“ ist hier das Restlicht der Etage: es fällt fast senkrecht von der Decke
  moonDir: [0.24, 0.9, 0.36],
  moonCol: [0.24, 0.28, 0.36],
  glow: [0, 0, 0],
  // (unter freiem Himmel steht hier niemand; die Stadt vor den Fenstern ist gemalt)
  sky: {
    top: [0.006, 0.01, 0.035],
    horizon: [0.06, 0.1, 0.2],
    auroraA: [0.1, 0.3, 0.6],
    auroraB: [0.3, 0.2, 0.5],
    moon: [0.8, 0.86, 0.95],
    moonDark: [0.4, 0.5, 0.7],
    halo: [0.14, 0.24, 0.44],
    ridge: [0.012, 0.02, 0.04],
  },
};

/** Prüft, was sich im Plan leicht vertippt: Start, Depot, Posten, Treppenhäuser und Aufzug liegen, wo sie sollen. */
export function checkFloor(plan: FloorPlan, def: ArenaDef): ArenaDef {
  const f = def.tower;
  if (!f) throw new Error(`Turm ${def.id}: keine Etage`);
  const bad = (what: string, x: number, z: number): never => {
    throw new Error(`Turm ${def.id}: ${what} bei ${x},${z} liegt nicht frei`);
  };
  if (!plan.free(def.start.x, def.start.z)) bad('Start', def.start.x, def.start.z);
  for (const p of f.posts) if (!plan.free(p.x, p.z)) bad('Posten', p.x, p.z);
  for (const p of f.entries) if (plan.floor(Math.floor(p.x), Math.floor(p.z)) !== 's') bad('Treppenhaus', p.x, p.z);
  for (const dx of [-0.5, 0.5]) for (const dz of [-0.5, 0.5]) if (plan.floor(Math.floor(f.exit.x + dx * f.exit.r), Math.floor(f.exit.z + dz * f.exit.r)) !== 'l') bad('Aufzug', f.exit.x, f.exit.z);
  for (const dx of [-0.5, 0.5]) for (const dz of [-0.5, 0.5]) if (plan.at(Math.floor(def.altar.x + dx), Math.floor(def.altar.z + dz)) !== 'B') bad('Depot', def.altar.x, def.altar.z);
  return def;
}
