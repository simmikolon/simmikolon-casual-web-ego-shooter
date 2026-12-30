// Was auf der Walstatt herumsteht, liegt und hängt. Wenige große Stücke von Hand, dazwischen viel leerer Strand; Dünengras, Tang und Anemonen
// streut feste Zufallszahl dorthin, wo sie wachsen. Bilder: art/deko/walstatt.ts.
import type { PropDef } from '../arena-def';
import { type Arena, h2 } from '../arena';
import type { Mast, P3 } from './walstatt-koerper';

/** Breite in Schritten: 64 Bildpunkte sind einer */
const BREIT: Record<string, number> = {
  wgalgen0: 1.5, wgalgen1: 1.31, wleiche0: 1.6, wleiche1: 0.88, wleiche2: 1.53, wleiche3: 1.44, wsalz: 1.13, wanker: 1.94, wharpune0: 1.16, wharpune1: 0.84, wfass0: 1.56, wfass1: 1.13, wgalion: 1.13,
  wboot0: 2.1, wboot1: 1.94, wsteuer: 1.19, wtruhe: 1.16, whaken0: 0.88, whaken1: 0.72, whaken2: 0.88, wmesser: 1.56, wtisch: 1.56, wfeuer: 0.81, wlaterne: 0.44, wpfahl: 0.97, wkreuz: 1.03, wglocke: 1.9,
  wgras: 0.81, wbaum0: 2.3, wbaum1: 2.6, wbaum2: 1.7, wtang: 1.06, wanemone: 0.84, wkrabbe: 1.31, wnetz: 1.91, wsegel: 1.5, wwirbel: 1.44, wspeck: 1.38, wpranger: 0.72, welm: 0.38, wkreuz1: 0.84,
};
const familie = (s: string): string => s.replace(/\d$/, '');
const breit = (s: string): number => BREIT[s] ?? BREIT[familie(s)];
/** Was über die Köpfe ragt, sieht man auch von weitem */
const FERN = new Set(['welm', 'wgalgen', 'wbaum', 'wglocke', 'wanker', 'wgalion', 'wnetz', 'wpfahl', 'wsalz', 'wkreuz', 'wsegel', 'wpranger']);

/** Große Stücke: sie stehen im Weg (ihre Zelle ist zu, siehe `q` in walstatt.ts) */
export const GROSS: [string, number, number][] = [
  ['wgalgen0', 51, 75], ['wgalgen1', 29, 71], ['wgalgen0', 27, 37], ['wgalgen1', 57, 36], ['wgalgen0', 90, 55], ['wgalgen1', 77, 48],
  ['wanker', 43, 65], ['wanker', 72, 42], ['wanker', 87, 12],
  ['wbaum0', 8, 7], ['wbaum1', 22, 12], ['wbaum2', 26, 14], ['wbaum2', 10, 19], ['wbaum1', 6, 14], ['wbaum0', 24, 74], ['wbaum1', 91, 37], ['wbaum0', 41, 9], ['wbaum2', 90, 71],
  ['wglocke', 18, 19],
  ['wgalion', 50, 58], ['wgalion', 81, 61],
  ['wnetz', 25, 58], ['wnetz', 46, 34], ['wnetz', 77, 71],
  ['wboot0', 30, 77], ['wboot1', 64, 71], ['wboot1', 88, 20], ['wboot0', 44, 27], ['wboot1', 23, 9], ['wboot1', 45, 54],
  ['wsteuer', 75, 51], ['wsteuer', 84, 65],
  ['wtisch', 21, 46], ['wtisch', 5, 47],
];

type Ort = [sprite: string, x: number, z: number];
/** Kleineres: man läuft daran vorbei oder darüber hinweg */
const KLEIN: Ort[] = [
  // Spülsaum: was die letzte Flut ließ
  ['wleiche0', 41.4, 77.4], ['wleiche1', 52.6, 73.4], ['wleiche2', 37.4, 74.6], ['wfass0', 54.6, 79.4], ['wkrabbe', 34.3, 79.2], ['wtruhe', 57.6, 74.4], ['wharpune0', 39.3, 70.8], ['wleiche3', 27.4, 66.6], ['wleiche1', 23.6, 63.6],
  ['wharpune1', 31.5, 74.4], ['wsalz0', 46.4, 64.5], ['wsalz2', 56.6, 60.4], ['wleiche2', 67.4, 71.4], ['wleiche1', 70.5, 77.6], ['wkrabbe', 62.6, 77.4], ['wsalz2', 72.5, 69.4], ['wfass1', 74.6, 76.6], ['wleiche0', 76.4, 78.6],
  // Maul und Bauch
  ['wharpune0', 29.6, 60.4], ['wharpune0', 41.6, 56.4], ['wleiche2', 36.6, 65.6], ['wharpune1', 34.4, 57.4], ['wleiche3', 37.6, 53.6], ['wleiche1', 34.6, 48.6], ['wleiche0', 38.6, 45.4], ['wwirbel', 32.7, 40.2], ['wkrabbe', 38.9, 38.7], ['wleiche1', 35.6, 43.3],
  ['wtruhe', 39.4, 47.6], ['wfass1', 32.4, 46.4],
  // zwischen den Rippen, auf dem Weg zur Fluke
  ['wharpune1', 33.4, 33.4], ['wkrabbe', 38.5, 28.6], ['wleiche2', 34.5, 25.4], ['wwirbel', 38.8, 23.4], ['wharpune0', 31.4, 21.4], ['wsalz0', 38.4, 17.4], ['wwirbel', 33.4, 14.5], ['wleiche0', 39.4, 12.4], ['wleiche1', 31.5, 9.4],
  // Tranburg: Deck
  ['wspeck', 13.5, 39.4], ['wspeck', 22.6, 49.6], ['wfass0', 12.6, 43.4], ['wfass0', 15.6, 52.4], ['wleiche2', 17.5, 45.5], ['wharpune0', 23.4, 41.5], ['wleiche3', 13.6, 48.6], ['wfass1', 20.4, 39.5],
  // Siederei
  ['wfass0', 14.6, 32.4], ['wfass0', 6.4, 32.6], ['wspeck', 9.6, 32.4], ['wleiche2', 12.4, 30.5],
  // Speckschuppen
  ['wspeck', 5.6, 43.6], ['wfass1', 8.4, 51.4], ['wleiche0', 6.4, 51.6], ['wspeck', 7.6, 47.6],
  // hinter den Häusern
  ['wkrabbe', 14.4, 57.4], ['wleiche3', 19.6, 34.5], ['wfass0', 19.4, 29.5], ['wleiche0', 23.6, 32.5],
  // Grotte der Ertrunkenen
  ['wleiche0', 7.5, 69.6], ['wleiche2', 11.6, 74.6], ['wleiche1', 9.4, 71.4], ['wleiche1', 11.6, 71.8], ['wkrabbe', 14.6, 71.6], ['wtruhe', 6.4, 74.6], ['wfass1', 11.6, 67.0], ['wsteuer', 9.4, 66.5], ['wleiche3', 6.4, 66.4],
  // Salzpfanne: sie sahen hin
  ['wsalz0', 50.4, 42.6], ['wsalz1', 52.4, 48.6], ['wsalz1', 56.6, 48.2], ['wsalz2', 58.4, 45.4], ['wsalz1', 50.4, 46.5], ['wsalz0', 57.4, 41.4], ['wsalz1', 54.4, 50.4], ['wsalz2', 49.4, 50.6], ['wwirbel', 51.5, 40.6],
  // der Strand dahinter
  ['wsalz2', 64.6, 42.4], ['wsalz0', 45.4, 44.4], ['wleiche0', 65.4, 47.6], ['wleiche2', 48.4, 55.4], ['wharpune1', 69.4, 45.6], ['wkrabbe', 62.4, 52.4], ['wfass0', 68.6, 49.6], ['wleiche1', 72.4, 50.8], ['wsalz2', 53.6, 34.4], ['wleiche3', 66.6, 36.4],
  // zwischen den Spanten
  ['wfass1', 80.4, 42.6], ['wleiche3', 77.6, 39.4], ['wtruhe', 84.4, 42.6], ['wfass0', 86.4, 47.4], ['wleiche0', 81.4, 48.4], ['wharpune1', 74.6, 46.4], ['wsalz0', 88.4, 51.6], ['wkrabbe', 91.6, 45.4],
  // in der Barmherzigkeit
  ['wfass0', 62.6, 56.4], ['wtruhe', 65.4, 59.4], ['wleiche3', 72.6, 57.6], ['wleiche2', 76.6, 58.4], ['wfass1', 78.5, 55.6], ['wleiche0', 67.4, 55.4], ['wspeck', 74.4, 55.4],
  // in der Gottvertrauen, in der Heimkehr
  ['wfass0', 86.4, 64.4], ['wleiche2', 84.4, 71.4], ['wleiche3', 83.4, 75.4], ['wtruhe', 86.4, 76.4], ['wleiche0', 83.6, 68.4], ['wfass1', 59.4, 63.4], ['wleiche3', 62.6, 63.6],
  ['wharpune0', 89.4, 62.5], ['wleiche1', 91.4, 64.6], ['wleiche2', 92.4, 77.4], ['wsalz2', 78.6, 74.4], ['wkrabbe', 87.4, 80.4],
  // Turmfels: hier betete man ihn an
  ['wsalz1', 59.4, 17.6], ['wsalz1', 65.6, 17.4], ['wsalz1', 58.4, 15.4], ['wsalz0', 66.6, 14.6], ['wsalz1', 57.4, 11.4], ['wwirbel', 62.5, 15.7], ['wsalz2', 56.6, 21.4], ['wfass0', 53.4, 19.5], ['wleiche2', 58.4, 23.4], ['wharpune0', 67.6, 9.4],
  ['wleiche3', 70.4, 12.6], ['wtruhe', 72.6, 15.4], ['wkreuz2', 55.4, 8.6], ['wkreuz2', 69.6, 6.6], ['wsalz2', 74.4, 11.4],
  // beim Wärter: er kniet noch vor dem Fenster
  ['wsalz1', 70.6, 19.3], ['wtruhe', 71.5, 21.4], ['wfass1', 68.6, 18.5], ['wwirbel', 69.4, 20.6],
  // am Priel und im Osten
  ['wsalz0', 78.6, 25.4], ['wleiche0', 73.4, 27.6], ['wfass0', 85.6, 28.6], ['wleiche2', 90.4, 25.4], ['wharpune1', 88.4, 14.6], ['wkrabbe', 91.4, 17.6], ['wtruhe', 90.6, 9.4], ['wleiche3', 86.4, 32.4], ['wleiche1', 82.4, 33.4], ['wfass1', 47.6, 21.5],
  ['wleiche2', 50.4, 24.4], ['wleiche0', 50.6, 6.4], ['wharpune0', 45.2, 11.4],
  // Kerzen für die Namenlosen
  ['wwirbel', 10.4, 16.4], ['wwirbel', 21.6, 16.2], ['wwirbel', 9.4, 5.6], ['wwirbel', 20.4, 6.4],
  // Aufgang zur Düne und die Kapelle
  ['wkreuz1', 12.4, 25.6], ['wkreuz1', 20.6, 25.4], ['wleiche2', 26.4, 26.6], ['wsalz1', 14.4, 11.4], ['wsalz1', 14.4, 12.8], ['wwirbel', 17.6, 10.8], ['wleiche3', 18.4, 13.2], ['wleiche1', 21.4, 14.6],
];

/** An der Wand: Unterkante y; from = von wo man draufschaut */
type Wand = [sprite: string, x: number, y: number, z: number, from: 'n' | 's' | 'w' | 'e'];
const WAND: Wand[] = [
  ['wmesser', 5, 0.9, 31.4, 'e'], ['wmesser', 13, 0.95, 33.98, 'n'], ['wmesser', 4, 0.9, 50.6, 'e'], ['wmesser', 6.4, 0.95, 41, 's'], ['wmesser', 10, 0.9, 53.98, 's'], ['wmesser', 70.6, 0.95, 18, 's'],
];
/** Hängt von Balken und Decken: Oberkante über dem Boden */
const HAENGT: [string, number, number, number][] = [
  ...[42.4, 44.4, 46.2, 48.4, 50.2].map((z, i): [string, number, number, number] => [['whaken0', 'whaken1', 'whaken0', 'whaken2', 'whaken1'][i], i % 2 ? 7.4 : 4.7, z, 2.5]),
  ['whaken0', 9.4, 27.7, 2.5], ['whaken2', 13.2, 29.8, 2.5],
  ['whaken1', 17.2, 41.5, 3.5], ['whaken0', 18.7, 41.5, 3.5], ['whaken0', 17.3, 50.5, 3.5], ['whaken1', 18.8, 50.5, 3.5],
  ['whaken2', 34.5, 41.2, 3.2], ['whaken1', 37.4, 40.4, 3.2], ['whaken2', 65.2, 57.4, 2.35], ['whaken2', 84.6, 72.6, 2.35],
];

export interface Lage {
  zelle: (x: number, z: number) => string;
  /** liegt diese Ecke des Kachelgitters im Wasser? */
  nass: (x: number, z: number) => boolean;
  masten: Mast[];
  lampen: [number, number, number][];
  /** Elmsfeuer: Ort und Höhe über Null */
  elm: P3[];
  pranger: [number, number][];
}

export function kulisse(a: Arena, L: Lage): PropDef[] {
  const P: PropDef[] = [];
  const setz = (sprite: string, x: number, z: number, o: Partial<PropDef> = {}): void => {
    P.push({ sprite, x, y: a.baseAt(x, z), z, w: breit(sprite), far: FERN.has(familie(sprite)), ...o });
  };
  const krabbelt = (s: string, x: number, z: number): void => setz(s, x, z, { frames: 2, rate: 2.4, phase: x * 1.3 + z });
  for (const [s, x, z] of GROSS) setz(s, x + 0.5, z + 0.5);
  for (const [s, x, z] of KLEIN) (s === 'wkrabbe' ? krabbelt : setz)(s, x, z);
  for (const [sprite, x, y, z, from] of WAND) {
    const e = 0.03;
    const face: [number, number] = from === 's' ? [1, 0] : from === 'n' ? [-1, 0] : from === 'w' ? [0, 1] : [0, -1];
    P.push({ sprite, x: x + (from === 'e' ? e : from === 'w' ? -e : 0), y: a.baseAt(x + (from === 'e' ? 0.4 : from === 'w' ? -0.4 : 0), z + (from === 's' ? 0.4 : from === 'n' ? -0.4 : 0)) + y, z: z + (from === 's' ? e : from === 'n' ? -e : 0), w: breit(sprite), face });
  }
  for (const [s, x, z, y] of HAENGT) setz(s, x, z, { y: a.baseAt(x, z) + y, hang: true });

  // ---- Lampen: draußen auf Pfählen aus Wirbeln, unter Dächern an der Kette
  for (const [x, z, y] of L.lampen) {
    const innen = y > 1.5;
    const o = { frames: 3, rate: 7, phase: x * 1.7 + z * 0.6, glow: 0.55 };
    if (innen) setz('wlaterne', x, z, { ...o, y: a.baseAt(x, z) + y + 0.52, hang: true });
    else setz('wpfahl', x, z, { ...o, glow: 0.12 });
  }
  for (const [x, y, z] of L.elm) setz('welm', x, z, { y: y - 0.04, frames: 3, rate: 11, phase: x * 2.1 + z, glow: 1 });
  // in den Augenhöhlen des Leviathans hat jemand Tran entzündet
  for (const s of [-1, 1]) setz('wfeuer', 36 + s * 4.72, 57.6, { y: 2.98, w: 0.95, frames: 3, rate: 9, phase: s, glow: 1, far: true });
  // unter den Kesseln
  for (const x of [6.5, 7.5, 10.5, 11.5, 14.5]) P.push({ sprite: 'wfeuer', x, y: 0.12, z: 29.03, w: 0.5, h: 0.5, frames: 3, rate: 10, phase: x, glow: 1, face: [1, 0] }, { sprite: '', x, y: 1.5, z: 28.5, w: 0, emit: 'steam' });

  // ---- an den Prangern
  for (const [i, [x, z]] of L.pranger.entries()) {
    const d = Math.hypot(54 - x, 45 - z);
    setz('wpranger' + (i % 3), x + ((54 - x) / d) * 0.32, z + ((45 - z) / d) * 0.32);
  }

  // ---- Segel an den Rahen
  for (const [k, m] of L.masten.entries()) for (const [i, [t, l]] of (m.rahen ?? []).entries()) {
    const at = (j: 0 | 1 | 2): number => m.a[j] + (m.b[j] - m.a[j]) * t;
    const c: P3 = [at(0), at(1), at(2)];
    const w = Math.min(l * 1.7, 3.6);
    P.push({ sprite: 'wsegel', x: c[0], y: c[1] + 0.1, z: c[2], w, h: w * (i ? 0.8 : 1.06), hang: true, face: m.quer ?? [1, 0], frames: 3, rate: 2.6, wind: true, phase: k * 1.9 + i, far: true });
  }

  // ---- die Namenlosen: Kreuze in krummen Reihen, dazwischen Dünengras
  const frei = (x: number, z: number, was = '.'): boolean => [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].every(([dx, dz]) => was.includes(L.zelle(Math.floor(x + dx), Math.floor(z + dz))));
  const fern = (x: number, z: number, r: number): boolean => P.every((p) => Math.hypot(p.x - x, p.z - z) > r);
  for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) {
    const k = h2(i * 7 + 3, r * 11 + 5);
    const x = 4.4 + i * 2.75 + (r % 2) * 1.1 + (k - 0.5) * 1.1,
      z = 5.5 + r * 2.9 + Math.sin(i * 1.3 + r) * 0.5;
    if (k < 0.3 || !frei(x, z) || a.baseAt(x, z) < 0.9 || !fern(x, z, 1.25)) continue;
    setz('wkreuz' + (k > 0.86 ? 2 : k > 0.62 ? 1 : 0), x, z);
  }
  // was wächst: Gras auf der Düne und unter den Klippen, Tang und Anemonen am Wasser
  for (let z = 4; z < a.h - 2; z++) for (let x = 3; x < a.w - 2; x++) {
    const k = h2(x * 13 + 1, z * 17 + 3),
      px = x + 0.2 + 0.6 * h2(x, z * 3 + 1),
      pz = z + 0.2 + 0.6 * h2(z, x * 3 + 2);
    if (!frei(px, pz, '.,')) continue;
    const ufer = L.nass(x, z) || L.nass(x + 1, z) || L.nass(x, z + 1) || L.nass(x + 1, z + 1);
    const tief = L.nass(x, z) && L.nass(x + 1, z) && L.nass(x, z + 1) && L.nass(x + 1, z + 1);
    const klippe = '#MZ'.includes(L.zelle(x - 1, z)) || '#MZ'.includes(L.zelle(x + 1, z)) || '#MZ'.includes(L.zelle(x, z - 1)) || '#MZ'.includes(L.zelle(x, z + 1));
    const duene = a.baseAt(px, pz) > 0.9 && x < 31;
    if (duene ? k < 0.13 : klippe && k < 0.17) {
      if (fern(px, pz, 0.7)) setz('wgras' + (Math.floor(k * 1000) % 3), px, pz);
    } else if (ufer && !tief && k < 0.17) {
      if (fern(px, pz, 0.8)) setz('wtang' + (Math.floor(k * 1000) % 2), px, pz);
    } else if (ufer && k > 0.965) {
      if (fern(px, pz, 0.9)) setz('wanemone', px, pz, { frames: 3, rate: 1.6, phase: x + z, glow: 0.35 });
    }
  }
  // in der Grotte leuchten nur sie
  for (const [x, z] of [[6.6, 72.6], [12.6, 73.4], [10.4, 69.4], [8.3, 75.6], [13.5, 69.6]]) setz('wanemone', x, z, { frames: 3, rate: 1.6, phase: x, glow: 0.45 });

  // ---- Wasser tropft, Nebel steht, Mondlicht fällt durch die Haut
  for (const [x, z, y] of [[33.5, 42.5, 3.1], [37.6, 44.5, 3.1], [35.5, 51.5, 2.5], [38.2, 39.2, 3.1], [8.6, 70.5, 2.4], [11.4, 73.5, 2.4], [9.5, 64.5, 2.4], [70.5, 56.5, 2.3], [85, 70.5, 2.3]]) P.push({ sprite: '', x, y: a.baseAt(x, z) + y, z, w: 0, emit: 'drip', rate: 0.9 + (x % 1) * 0.6, phase: x * 1.37 });
  for (const [x, z] of [[46, 71.5], [22, 78], [68.5, 74.5], [27, 31], [82, 26], [47, 22]]) P.push({ sprite: '', x, y: 0, z, w: 0, emit: 'mist' });
  for (const [x, z] of [[35, 41], [37, 47]]) P.push({ sprite: '', x, y: 0, z, w: 0.9, h: 5.4, role: 'shaft', tint: [0.42, 0.62, 0.66], glow: 0.7 });
  return P;
}
