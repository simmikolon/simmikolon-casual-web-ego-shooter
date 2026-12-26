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

/** Prüft, was sich im Plan leicht vertippt: Start, Depots, Posten, Treppenhäuser, Schlösser und Aufzüge liegen, wo sie sollen. */
export function checkFloor(plan: FloorPlan, def: ArenaDef): ArenaDef {
  const f = def.tower;
  if (!f) throw new Error(`Turm ${def.id}: keine Etage`);
  // (ein Depot muss auch zugänglich sein: das Wegfeld beginnt in seiner südöstlichen Kiste)
  const bad = (what: string, x: number, z: number): never => {
    throw new Error(`Turm ${def.id}: ${what} bei ${x},${z} liegt nicht frei`);
  };
  /** das Feld aus vier Zellen um (x, z) trägt überall dieses Zeichen (r = halbe Kantenlänge) */
  const square = (x: number, z: number, r: number, ch: string): boolean => [-0.5, 0.5].every((dx) => [-0.5, 0.5].every((dz) => plan.at(Math.floor(x + dx * r), Math.floor(z + dz * r)) === ch));
  if (!plan.free(def.start.x, def.start.z)) bad('Start', def.start.x, def.start.z);
  if (f.arrive && !square(f.arrive.x, f.arrive.z, 1, 'l')) bad('Ankunft', f.arrive.x, f.arrive.z);
  if (!square(f.exit.x, f.exit.z, f.exit.r, 'l')) bad('Aufzug', f.exit.x, f.exit.z);
  for (const p of f.entries) if (plan.floor(Math.floor(p.x), Math.floor(p.z)) !== 's') bad('Treppenhaus', p.x, p.z);
  for (const d of [def.altar, ...f.waves.flatMap((w) => w.depot ?? [])]) if (!square(d.x, d.z, 1, 'B') || !(plan.free(d.x + 1, d.z) || plan.free(d.x, d.z + 1))) bad('Depot', d.x, d.z);
  for (const p of [...f.posts, ...(f.locks ?? []).flatMap((l) => l.posts ?? [])]) if (!plan.free(p.x, p.z)) bad('Posten', p.x, p.z);
  for (const l of f.locks ?? []) {
    if (l.fuse && !plan.free(l.fuse.x, l.fuse.z)) bad('Sicherungskasten', l.fuse.x, l.fuse.z);
    if (l.valve && !(def.pool && plan.free(l.valve.x, l.valve.z))) bad('Ventil', l.valve.x, l.valve.z);
    if (l.train) {
      const t = l.train;
      if (!plan.free(t.x, t.z)) bad('Hebel', t.x, t.z);
      if (!plan.free(t.seat.x, t.seat.z)) bad('Einstieg', t.seat.x, t.seat.z);
      if (plan.at(Math.floor(t.out.x), Math.floor(t.out.z)) !== 'D') bad('Ausstieg', t.out.x, t.out.z);
    }
    if (l.rescue) {
      const { gift } = l.rescue;
      if (!plan.free(l.rescue.x, l.rescue.z)) bad('Geisel', l.rescue.x, l.rescue.z);
      if (!plan.free(gift.x, gift.z)) bad('Fund bei der Geisel', gift.x, gift.z);
    }
    for (const p of l.levers?.at ?? []) if (!plan.free(p.x, p.z)) bad('Lichtschalter ' + p.name, p.x, p.z);
    for (const d of l.doors) if (plan.at(Math.floor(d.x), Math.floor(d.z)) !== 'D') bad('Schloss ' + l.name, d.x, d.z);
    if (l.gift && !plan.free(l.gift.x, l.gift.z)) bad('Fund', l.gift.x, l.gift.z);
  }
  if (f.gift && !plan.free(f.gift.x, f.gift.z)) bad('Fund am Start', f.gift.x, f.gift.z);
  for (const b of f.bangs ?? []) if (b.kind === 'gas' && !plan.free(b.x, b.z)) bad('Gasflasche', b.x, b.z);
  return def;
}
