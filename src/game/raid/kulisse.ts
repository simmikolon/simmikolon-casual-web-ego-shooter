// Was in der Konzernzentrale ACHERON herumsteht, hängt, wächst und liegt: Bäume im Atrium, Farne in jedem Kübel, Bildschirme, die
// noch laufen, Belegschaft, die nicht mehr aufsteht, Proben, Kabel, Seelen. Alles Kulisse – man läuft und schießt hindurch.
//
// Zuerst, was sich aus dem Grundriss ergibt (auf jedem Kübel wächst etwas, auf jedem Tisch steht etwas), dann Abteil für Abteil,
// was von Hand gesetzt ist. Bewusst mit Luft: Gruppen, dazwischen freie Fläche – wo gekämpft wird, soll man etwas sehen.
// Die Bilder stehen in art/acheron.ts, der Grundriss in plan.ts.
import type { RGB } from '../../gfx/renderer';
import type { PropDef } from '../arena-def';
import { h2 } from '../arena';
import { onFloor } from '../tower/halle';
import { onWall } from '../tower/kit';
import { M, type SitePlan } from './kit';
import { CORE, D, EIS, GIFT, LOCKS, MOND, TAG, W } from './plan';
import { F } from './zeichen';

type At = readonly [number, number];
type More = Partial<PropDef>;

/** Kittel, Laken und Papier fangen zu viel Licht, Laub ist im Kunstlicht stumpfer: so viel davon werfen sie zurück */
const DULL: Record<string, number> = {
  acleiche2: 0.62, acliegt2: 0.58, acbahre: 0.55, acsack: 0.7, acakten: 0.6, acakten2: 0.6, acchirurg: 0.7, acop: 0.7, achaengt: 0.72, actafel: 0.6, acwagen: 0.7, acstuhl: 0.8,
  acbaum0: 0.62, acbaum1: 0.62, acranke: 0.72, acranke2: 0.72, acfarn: 0.75, acpaddel: 0.68, acbambus: 0.75, acbambus2: 0.75,
};

export function kulisse(p: SitePlan): PropDef[] {
  const R: PropDef[] = [...p.props];
  const one = (sprite: string, x: number, y: number, z: number, w: number, o: More = {}): void => void R.push({ sprite, x, y, z, w, ...o });
  const all = (sprite: string, y: number, w: number, at: readonly At[], o: More = {}): void => {
    for (const [x, z] of at) one(sprite, x, y, z, w, o);
  };
  /** mehrere Bilder, der Reihe nach verteilt */
  const mixed = (sprites: readonly string[], y: number, w: number, at: readonly At[], o: More = {}): void => at.forEach(([x, z], i) => one(sprites[i % sprites.length], x, y, z, w, o));
  const flat = (sprite: string, x: number, z: number, w: number, rot = 0, y = 0, o: More = {}): void => onFloor(R, sprite, x, y, z, w, rot, o);
  /** Lichtkegel eines Strahlers von a nach b, dort so breit wie w */
  const cone = (a: [number, number, number], b: [number, number, number], w: number, tint: RGB, glow = 1): void => void R.push({ sprite: '', x: a[0], y: a[1], z: a[2], w, role: 'glanz', to: b, tint, glow });
  /** Lauflicht mit n Birnen */
  const run = (a: [number, number, number], b: [number, number, number], n: number, tint: RGB, rate = 5): void => void R.push({ sprite: '', x: a[0], y: a[1], z: a[2], w: 1, role: 'lauf', to: b, tint, frames: n, rate });
  /** es dampft, nebelt oder tropft */
  const emit = (kind: PropDef['emit'], y: number, at: readonly At[]): void => {
    for (const [x, z] of at) R.push({ sprite: '', x, y, z, w: 0, emit: kind });
  };
  const screen = (sprite: string, k: number): More => ({ frames: 2, rate: 0.5 + k, phase: k * 9, glow: 0.92, sprite });

  // ================================================================ Was der Grundriss vorgibt
  for (let z = 0; z < D; z++) {
    for (let x = 0; x < W; x++) {
      const ch = p.at(x, z);
      const f = p.floor(x, z);
      const a = h2(x * 7 + 3, z * 5 + 1),
        b = h2(x * 3 + 11, z * 13 + 7);
      const cx = x + 0.5 + (b - 0.5) * 0.3,
        cz = z + 0.5 + (a - 0.5) * 0.3;
      if (ch === M.kuebel) {
        // (auf dem Vorplatz und im Atrium: Bambus und Farn; im Büro gießt schon lange keiner mehr)
        const dry = f === F.buero && a < 0.45;
        if (f === F.atrium || (x + z) & 1) continue;
        if (dry) one('acwelk', cx, 0.46, cz, 0.95);
        else if (a < 0.42) one(b < 0.5 ? 'acbambus' : 'acbambus2', cx, 0.46, cz, 1.15);
        else if (a < 0.74) one('acfarn', cx, 0.46, cz, 1.3);
        else one('acpaddel', cx, 0.46, cz, 1.25);
      } else if (ch === M.beet) {
        if ((x + z) & 1) continue;
        const k = Math.floor(a * 8);
        if (k < 3) one('achanf', cx, 0.48, cz, 0.85);
        else if (k < 5) one('acpilz', cx, 0.48, cz, 0.95, { glow: 0.75 });
        else if (k < 6) one('acpilz2', cx, 0.48, cz, 0.95, { glow: 0.75 });
        else if (k === 6) one('acmaul', cx, 0.46, cz, 1.05, { frames: 2, rate: 0.7 + b, phase: b * 7 });
        else one('acfarn', cx, 0.46, cz, 1.05);
      } else if (ch === M.hecke) {
        if (a < 0.18) one('acfarn', cx, 0.92, cz, 1);
      } else if (ch === M.tisch) {
        if (a < 0.42) one('', cx, 0.5, cz, 0.72, screen(b < 0.35 ? 'acmonib' : 'acmoni', b));
        else if (a < 0.52) one('acmonitot', cx, 0.5, cz, 0.72);
        else if (a < 0.58) one('acglas3', cx, 0.5, cz, 0.36);
      } else if (ch === M.werkbank) {
        const k = Math.floor(a * 6);
        if (k < 3) one('acglas' + ((x + z) % 4), cx, 0.5, cz, 0.42, { glow: 0.55 });
        else if (k === 3) one('acmikro', cx, 0.5, cz, 0.5);
        else if (k === 4) one('', cx, 0.5, cz, 0.66, screen('acmonib', b));
      } else if (ch === M.pult) {
        if (a < 0.7) one('', cx, 0.5 + p.ground(x, z), cz, 0.72, screen(b < 0.5 ? 'acmonib' : 'acmoni', b));
      }
    }
  }

  // ================================================================ Vorplatz
  onWall(R, 'aclogo', 21.5, 2.48, 86, 4.3, 's', { glow: 1, far: true });
  onWall(R, 'acmotto', 21.5, 2.12, 86, 3.1, 's', { glow: 0.9, far: true });
  run([4.4, 4.86, 86.08], [40.6, 4.86, 86.08], 46, GIFT, 6);
  all('acpoller', 0, 0.34, [
    [6.5, 88.4], [15.5, 88.4], [18.5, 88.4], [24.5, 88.4], [27.5, 88.4], [35.5, 88.4], [38.5, 88.4],
  ], { glow: 0.5 });
  for (const x of [9, 16.4, 26.6, 34]) cone([x, 0.3, 86.6], [x, 7.4, 86.2], 1.5, x > 12 && x < 30 ? GIFT : TAG, 0.55);
  for (const [x, z, ph] of [[7, 70, 0.4], [36, 66, 2.2]]) R.push({ sprite: '', x, y: 10, z, w: 2.6, h: 40, role: 'sucher', tint: [0.6, 0.9, 0.5], phase: ph, far: true });
  // jemand war schneller als der Wagen
  one('acliegt', 13.6, 0, 88.6, 1.9);
  flat('acblut', 13.4, 88.4, 2.4, 0.6);
  flat('acspur', 16, 87.9, 2.2, 1.4);
  one('acsack', 32.6, 0, 88.6, 1.8);
  one('acbahre', 36.8, 0, 88.2, 2);
  emit('steam', 0, [[5.4, 87.2], [27, 90.6], [39.4, 91.2]]);
  mixed(['acranke', 'acranke2'], 5, 1.5, [[12.6, 86.2], [30.2, 86.2]], { hang: true });

  // ================================================================ Empfang
  // ---- der Baum: er steht seit der Grundsteinlegung hier, und er trägt etwas
  one('acbaum0', 21.5, 0.46, 75.6, 5, { far: true });
  one('acbaum1', 19.6, 0.46, 77.2, 2.6);
  one('acbaum1', 23.8, 0.46, 73.8, 2.4);
  one('achaengt', 20.5, 4.1, 76.1, 0.95, { hang: true });
  one('achaengt', 22.8, 3.9, 75, 0.9, { hang: true });
  one('achaengt', 21.7, 4.4, 74.3, 0.85, { hang: true });
  mixed(['acfarn', 'acpaddel', 'acfarn', 'acbambus', 'acfarn', 'acpaddel'], 0.46, 1.25, [
    [19.5, 73.5], [21.4, 73.4], [23.6, 75.8], [19.4, 75.6], [21.4, 77.6], [23.4, 77.5],
  ]);
  for (const [x, z] of [[18.6, 72.6], [24.4, 72.6], [18.6, 78.4], [24.4, 78.4]]) R.push({ sprite: '', x, y: 0.5, z, w: 0.5, h: 1.5, role: 'brunnen', tint: EIS });
  R.push({ sprite: '', x: 21.5, y: 0.6, z: 75.4, w: 3, h: 5.8, role: 'shaft', tint: [0.7, 0.86, 1], glow: 0.9 });
  // ---- lebende Wand, Schriftzug, Tresen
  onWall(R, 'aclogo', 21.5, 2.3, 65, 5.6, 's', { glow: 0.9, far: true });
  onWall(R, 'acmotto', 21.5, 1.84, 65, 3.9, 's', { glow: 0.85 });
  onWall(R, 'achaende', 24.4, 0.5, 65, 1.1, 's');
  for (const x of [18.4, 20, 23.4]) one('', x, 0.5, 67.5, 0.7, screen('acmoni', h2(Math.floor(x), 3)));
  one('acleiche', 19.6, 0, 66.2, 1.35);
  one('acleiche2', 23.6, 0, 66.3, 1.35);
  flat('acblut', 22.4, 65.9, 1.9, 1.2);
  flat('acspur', 22.6, 68.6, 2.2, 0.2);
  all('acholo', 0.1, 1.9, [[14, 67.4], [29, 67.4]], { frames: 8, rate: 7, glow: 0.95 });
  // ---- Leuchtringe unter der Decke, Fahnen, Ranken
  all('acring', 6.4, 3.4, [[13.5, 66], [29.5, 66], [13.5, 75.5], [29.5, 75.5], [21.5, 83.4]], { hang: true, glow: 0.95, far: true });
  for (const z of [66, 73.5, 81]) {
    onWall(R, 'acfahne', 11, 2.9, z, 1.08, 'e', { far: true });
    onWall(R, 'acfahne', 32, 2.9, z, 1.08, 'w', { far: true });
  }
  mixed(['acranke', 'acranke2'], 2.75, 1.3, [
    [11.2, 68], [11.2, 77.6], [11.2, 83.2], [31.8, 64.2], [31.8, 70.6], [31.8, 79],
  ], { hang: true });
  mixed(['acranke2', 'acranke'], 6.5, 1.8, [[15.6, 70], [16.4, 80.4], [27.4, 80.8]], { hang: true, far: true });
  all('accam', 2.6, 0.5, [[10.6, 72.6], [31.6, 81.6]], { hang: true });
  one('acdrohne', 26.8, 2.9, 78.4, 1.2, { glow: 0.5 });
  // ---- wer an der Sperre stand
  one('acliegt2', 19.6, 0, 80.6, 1.9);
  one('acliegt', 25.6, 0, 83.4, 1.9);
  flat('acblut2', 19.4, 80.4, 2.2, 2);
  flat('acblut', 25.4, 83.2, 2, 0.4);
  one('acsack', 29.6, 0, 82.6, 1.8);
  one('acbahre', 28.4, 0, 72.6, 2);
  one('actropf', 29.6, 0, 73, 0.55);
  // ---- Café
  all('acpendelk', 2.75, 0.56, [[7.6, 65.8], [7.6, 73.8], [8.6, 79], [8.6, 81.4]], { hang: true, glow: 0.8 });
  all('acbogen', 0, 1.2, [[6.6, 68.6], [6.6, 76.6]], { glow: 0.55 });
  one('acleiche2', 6.2, 0.1, 74.2, 1.3);
  flat('acblut2', 6.8, 74.8, 1.5, 0.7);
  all('acglas3', 0.5, 0.34, [[7.4, 65.6], [8.4, 79.4]]);
  one('acwasser', 5.4, 0, 77.6, 0.56);
  mixed(['acpaddel', 'acfarn'], 0, 1.2, [[5.5, 62.6], [5.6, 71]]);
  onWall(R, 'acplakat0', 5, 0.55, 70.2, 1, 'e');
  onWall(R, 'acexit', 5, 1.72, 64, 0.72, 'e', { glow: 0.9 });
  // ---- Aufzüge
  onWall(R, 'acplakat1', 38, 0.55, 72.8, 1, 'w');
  onWall(R, 'achaende', 38, 0.4, 83.6, 1.1, 'w');
  onWall(R, 'acexit', 38, 1.72, 82, 0.72, 'w', { glow: 0.9 });
  one('acsack', 36.2, 0, 83.4, 1.8);
  one('acliegt', 35.2, 0, 77, 1.8);
  flat('acspur', 36, 80, 2.2, 0.1);
  one('acstuhl2', 33.6, 0, 69.4, 1);

  // ================================================================ Großraum
  // ---- an den Plätzen: sie sitzen noch da. Ein paar hat man an den Tropf gehängt, damit sie weiterarbeiten
  const rows: At[] = [[56, 71], [56, 76], [56, 81], [56, 86], [65, 71], [65, 76]];
  rows.forEach(([x, z], i) => {
    for (let k = 0; k < 4; k++) {
      for (const s of [0, 1]) {
        const q = h2(x + k * 5 + i, z * 3 + s * 7);
        const px = x + k + 0.5,
          pz = s ? z + 3.35 : z - 0.35;
        if (q < 0.2) one(q < 0.1 ? 'acleiche' : 'acleiche2', px, 0, pz, 1.3);
        else if (q < 0.4) one('acstuhl', px, 0, pz + (s ? 0.2 : -0.2), 0.82);
        else if (q < 0.46) one('acstuhl2', px, 0, pz + (s ? 0.3 : -0.3), 1.1);
        if (q < 0.1) one('actropf', px + 0.55, 0, pz + (s ? 0.25 : -0.25), 0.55);
      }
    }
    if (i % 2) flat('acakten', x + 4.5, z + 0.8, 1.2, i);
    if (i % 2 === 0) flat('acblut', x + 1.2, z + 4, 1.6, i * 1.3);
    all('acbalken' + (i % 3 === 1 ? 'v' : ''), 2.5, 2.2, [[x + 2, z + 1.5]], { hang: true, glow: i % 3 === 1 ? 0.95 : 0.35 });
  });
  onWall(R, 'acneon', 56.5, 1.55, 62, 5.6, 's', { glow: 1 });
  onWall(R, 'acneon3', 73, 1.5, 91, 3.9, 'n', { glow: 1 });
  onWall(R, 'acneon2', 53, 1.62, 87.6, 2.1, 'e', { glow: 1 });
  onWall(R, 'acplakat0', 51, 0.5, 62, 1, 's');
  onWall(R, 'acplakat3', 44, 0.5, 72, 1, 'e');
  onWall(R, 'achilfe', 44, 0.45, 75, 1.5, 'e');
  onWall(R, 'acexit', 49, 1.72, 62, 0.72, 's', { glow: 0.9 });
  onWall(R, 'acexit', 44, 1.72, 78, 0.72, 'e', { glow: 0.9 });
  // ---- Glaszimmer: die letzte Sitzung dauert noch an
  one('actafel', 47.7, 0, 72.7, 1.4);
  all('acpendel', 2, 0.5, [[50, 73.4], [50, 75.6]], { hang: true, glow: 0.9 });
  one('acholo', 50, 0.5, 74.5, 0.95, { frames: 8, rate: 7, glow: 0.9 });
  mixed(['acleiche', 'acleiche2', 'acstuhl', 'acleiche'], 0, 1.2, [[48.4, 73.6], [48.4, 75.4], [51.6, 73.4], [51.6, 75.6]]);
  flat('acblut2', 51.8, 74.8, 1.6, 0.8);
  // ---- Eckbüro: er hat seinen Vertrag selbst gelesen
  one('achaengt', 46.6, 2.25, 84.4, 0.78, { hang: true });
  one('acstuhl2', 46.8, 0, 85, 1.1);
  one('', 46.6, 0.5, 86.4, 0.72, screen('acmonib', 0.3));
  one('acbogen', 49.4, 0, 89.2, 1.2, { glow: 0.6 });
  one('acpaddel', 51.4, 0, 90, 1.3);
  onWall(R, 'aclogo', 44, 1.35, 88, 2.6, 'e', { glow: 0.7 });
  flat('acakten', 48.4, 84.4, 1.3, 0.4);
  flat('acblut', 46.7, 84.6, 1.3, 2);
  all('acpendelk', 2.25, 0.5, [[47.4, 86.5]], { hang: true, glow: 0.8 });
  // ---- Loge, Teeküche
  one('acleiche', 74.4, 0.1, 72.9, 1.3);
  mixed(['acranke', 'acranke2'], 2.5, 1.1, [[71.5, 70.4], [58.5, 66.4], [71.6, 81.4], [76.4, 81.4]], { hang: true });
  all('acpendelk', 2.25, 0.54, [[71.6, 85.4], [74.4, 85.4], [74, 88.5]], { hang: true, glow: 0.8 });
  all('acglas3', 0.5, 0.34, [[71.6, 85.6], [75.3, 88.6]]);
  one('acliegt2', 71.4, 0, 87.2, 1.7);
  flat('acblut', 71.6, 87.3, 1.7, 0.4);
  emit('steam', 1, [[69.5, 87.4]]);
  // ---- Nordseite, Drucker, Kram
  one('acdrucker', 46.6, 0, 63, 1.05);
  mixed(['ackarton', 'acakten2'], 0, 1, [[68.8, 63.8], [54.6, 64.4], [45.2, 80.2]]);
  one('acwasser', 45.4, 0, 70.4, 0.56);
  one('acbahre', 63.8, 0, 81.6, 2);
  one('acsack', 66.4, 0, 86.4, 1.8);
  one('acliegt', 47.4, 0, 65.4, 1.8);
  flat('acblut2', 47.2, 65.6, 2, 1);
  flat('acspur', 61.9, 66, 2.4, 0.1);
  flat('acspur', 61.9, 82.6, 2.4, 0.1);
  mixed(['acfarn', 'acwelk'], 0, 1.1, [[54.4, 78.4], [70.5, 66.4]]);
  all('accam', 2.4, 0.5, [[53.5, 78.4], [70.4, 80.6]], { hang: true });
  one('ackabel2', 60.4, 2.5, 68.6, 2.6, { hang: true });

  // ================================================================ Biolabor
  one('acscan', 61.5, 0.5, 44.5, 1.5, { frames: 4, rate: 3, glow: 0.9 });
  for (const [x, z] of [[60.5, 44.5], [62.5, 44.5]]) one('acglas0', x, 0.5, z, 0.44, { glow: 0.6 });
  cone([61.5, 4.3, 44.5], [61.5, 0.6, 44.5], 1.5, EIS, 0.9);
  for (const [x, z] of [[57.5, 40.5], [65.5, 40.5], [57.5, 48.5], [65.5, 48.5]]) cone([x, 4.3, z], [x, 0.8, z], 0.9, TAG, 0.5);
  onWall(R, 'acschrift', 56.4, 0.8, 32, 3.8, 's');
  onWall(R, 'achaende', 52, 0.6, 37.6, 1.1, 'e');
  onWall(R, 'acplakat1', 67.4, 0.55, 32, 1, 's');
  onWall(R, 'acexit', 60, 1.72, 32, 0.72, 's', { glow: 0.9 });
  onWall(R, 'acexit', 54, 1.72, 57, 0.72, 'n', { glow: 0.9 });
  one('acbahre', 58.8, 0, 36.6, 2);
  one('acbahre', 53.4, 0, 47, 2);
  all('actropf', 0, 0.56, [[59.8, 37], [53, 45.8]]);
  one('acliegt', 63.4, 0, 50.4, 1.9);
  one('acliegt2', 56.2, 0, 42.4, 1.9);
  one('acsack', 58.4, 0, 55.6, 1.8);
  flat('acblut', 63.2, 50.6, 2.4, 0.4);
  flat('acblut2', 56, 42.6, 2.2, 1.4);
  flat('acspur', 64.6, 52.4, 2.2, 0.5);
  one('acstuhl2', 66.4, 0, 37.6, 1.1);
  one('acstuhl', 66, 0, 51.4, 0.82);
  one('acleiche2', 55.5, 0, 51.4, 1.3);
  one('actafel', 69, 0, 34, 1.4);
  all('acfass', 0, 0.82, [[52.6, 55.8], [53.4, 56.2], [69.3, 49.2]]);
  mixed(['acfarn', 'acpaddel'], 0, 1.1, [[52.6, 41.6], [52.6, 52]]);
  all('accam', 2.9, 0.5, [[53, 33], [69, 55]], { hang: true });
  emit('mist', 0, [[57.5, 41.6], [65.5, 41.6], [61.5, 46]]);
  // ---- Gang
  one('acwagen', 45, 0, 34.6, 1.1);
  one('acbahre', 48.6, 0, 32.7, 1.9);
  flat('acspur', 47, 33.6, 2.4, 1.5);
  onWall(R, 'achilfe', 49.5, 0.6, 36, 1.5, 'n');
  // ---- Hydroponik: was hier wächst, wird mit Resten gedüngt
  one('acmaul', 47.6, 0, 47.4, 1.5, { frames: 2, rate: 0.8 });
  one('acmaul', 50.2, 0, 55.4, 1.3, { frames: 2, rate: 0.6, phase: 2 });
  one('achaengt', 47.5, 2.5, 44, 0.82, { hang: true });
  one('acliegt', 47.4, 0, 55, 1.8);
  mixed(['acranke', 'acranke2'], 2.5, 1.2, [[44.5, 39], [44.4, 47], [44.5, 55], [50.6, 42.6], [50.5, 51.6], [47.4, 49.4]], { hang: true });
  mixed(['acpilz', 'acfarn', 'acpilz2', 'achanf'], 0, 0.95, [[44.4, 38.6], [47.5, 41.4], [50.4, 48], [44.5, 55.6]]);
  all('acbalkenv', 2.5, 2.2, [[46, 42.5], [49, 44], [46, 51], [49, 51.4]], { hang: true, glow: 0.95 });
  emit('mist', 0, [[46, 47], [48.5, 48], [48, 54]]);
  emit('drip', 2.4, [[47.5, 46], [44.6, 41], [50, 53]]);
  flat('acblut', 47.4, 44.6, 1.6, 1);
  // ---- Sektion
  one('acchirurg', 73.5, 2.25, 35, 1.5, { hang: true });
  one('acchirurg', 74.3, 2.25, 39.6, 1.5, { hang: true });
  one('acop', 72.6, 2.25, 34.2, 1.5, { hang: true, glow: 0.8 });
  one('acop', 73, 2.25, 40, 1.5, { hang: true, glow: 0.8 });
  one('acliegt', 73.5, 0.5, 34.8, 1.6);
  one('acliegt2', 74, 0.5, 39.5, 1.6);
  one('achaengt', 76, 2.2, 33.4, 0.78, { hang: true });
  all('actropf', 0, 0.56, [[74.8, 35.6], [72.4, 39]]);
  flat('acblut2', 73.4, 36.4, 2.6, 0.4);
  flat('acblut', 74.4, 38.4, 2.4, 1.8);
  onWall(R, 'achaende', 77, 0.4, 35.8, 1.1, 'w');
  onWall(R, 'acexit', 77, 1.72, 34, 0.72, 'w', { glow: 0.9 });
  // ---- Kältekammer
  all('achaengt', 2.25, 0.78, [[71.6, 46], [73.2, 46.2], [74.8, 47]], { hang: true });
  one('acliegt2', 73.9, 0.5, 53.4, 1.6);
  all('acsack', 0, 1.7, [[75, 51.4], [75.2, 55.6]]);
  one('acwagen', 71.6, 0, 52.2, 1);
  onWall(R, 'acexit', 77, 1.72, 51, 0.72, 'w', { glow: 0.9 });
  emit('mist', 0, [[73, 47], [75, 50], [72, 54], [75.4, 53], [73.6, 44]]);

  // ================================================================ Rechenzentrum
  // ---- in den Gängen: Kabel, Wagen – und die, die man angeschlossen hat
  mixed(['ackabel', 'ackabel2'], 2.75, 2.8, [[20, 36.4], [32, 36.6], [22, 46.4], [33.6, 46.6], [31, 51.6], [26.5, 40.4]], { hang: true });
  for (const [x, z, r] of [[20.4, 41.4, 0.2], [30.4, 41.6, 0.9], [33.4, 51.4, 2.1], [18.6, 51.6, 0.5], [27, 54.8, 0.8]]) flat('acleitung', x, z, 1.9, r);
  one('acleiche', 23.6, 0, 41.8, 1.3);
  one('acleiche', 18.8, 0, 46.8, 1.3);
  one('acleiche2', 33.6, 0, 51.3, 1.3);
  one('achaengt', 21.5, 2.7, 43.9, 0.95, { hang: true });
  one('achaengt', 31.5, 2.7, 48.9, 0.95, { hang: true });
  one('achaengt', 19.5, 2.7, 53.9, 0.95, { hang: true });
  all('actropf', 0, 0.56, [[24.2, 41.4], [18.2, 47.2], [34.2, 51.8]]);
  all('acwagen', 0, 1.1, [[36.6, 41.4], [28.4, 56.2]]);
  one('acliegt', 26.4, 0, 52.6, 1.8);
  flat('acblut', 26.2, 52.8, 2.2, 0.6);
  flat('acblut', 21.5, 44, 1.5, 0.4);
  flat('acspur', 26.4, 45, 2.4, 0.05);
  one('acdrohne', 26.5, 2.1, 40.4, 1.2, { glow: 0.6 });
  one('acdrohne', 19, 2.1, 51.5, 1.2, { glow: 0.6 });
  all('accam', 2.7, 0.5, [[37, 37.4], [16.4, 41.5]], { hang: true });
  onWall(R, 'acneon4', 27.6, 1.7, 57, 4.4, 'n', { glow: 1 });
  onWall(R, 'acplakat0', 38, 0.55, 40, 1, 'w');
  onWall(R, 'achaende', 38, 0.6, 44.6, 1.1, 'w');
  onWall(R, 'achilfe', 38, 0.6, 49, 1.5, 'w');
  onWall(R, 'acexit', 36, 1.72, 57, 0.72, 'n', { glow: 0.9 });
  onWall(R, 'acexit', 17, 1.72, 57, 0.72, 'n', { glow: 0.9 });
  one('ackarton', 36.6, 0, 55.6, 1);
  mixed(['acpilz', 'acpilz2', 'acpilz'], 0, 0.8, [[16.5, 38], [37.4, 53.6], [25, 32.6], [16.4, 55.6]], { glow: 0.75 });
  emit('steam', 0, [[26.5, 37], [26.5, 50], [17, 43], [36, 44]]);
  emit('drip', 2.6, [[29, 41.4], [22, 36], [35.6, 53]]);
  // ---- Batterien
  one('ackabel2', 7, 2.25, 34, 2.4, { hang: true });
  one('ackabel', 11, 2.25, 36.6, 2.4, { hang: true });
  all('acfass', 0, 0.82, [[4.6, 32.7], [5.4, 32.6], [13.6, 41.6]]);
  one('acliegt', 7.2, 0, 39.6, 1.7);
  flat('acblut', 7, 39.8, 1.6, 0.8);
  for (const [x, z, r] of [[9.6, 37.4, 0.4], [6.6, 35, 1.2]]) flat('acleitung', x, z, 1.7, r);
  onWall(R, 'acexit', 4, 1.72, 35, 0.72, 'e', { glow: 0.9 });
  emit('fume', 0.1, [[13.4, 39.6]]);
  // ---- Leitwarte (Boden 0,5)
  all('acstuhl', 0.5, 0.82, [[7.6, 46.6], [11.7, 53.4], [11.7, 55.4]]);
  one('acleiche', 7.6, 0.5, 54.2, 1.3);
  one('acleiche2', 11.6, 0.5, 47.4, 1.3);
  one('acholo', 9, 0.6, 51, 1.3, { frames: 8, rate: 7, glow: 0.95 });
  all('acpendel', 3.5, 0.6, [[8.4, 47.6], [8.4, 54.4], [12.4, 51]], { hang: true, glow: 0.8 });
  onWall(R, 'acneon4', 4, 2.75, 50.5, 5, 'e', { glow: 1 });
  flat('acblut2', 8, 54.6, 1.6, 1.2, 0.5);
  flat('acakten', 12.6, 49, 1.2, 0.4, 0.5);
  mixed(['acwelk', 'acpaddel'], 0.5, 1.1, [[4.7, 45.6], [4.7, 56]]);

  // ================================================================ Reaktor
  // ---- rund um den Kern: was sie verheizen, steigt auf
  for (const [dx, dz] of [[2.55, 2.55], [-2.55, 2.55], [2.55, -2.55], [-2.55, -2.55]]) one('ackern', CORE.x + dx, 0, CORE.z + dz, 1.7, { h: 7.9, frames: 4, rate: 9, phase: dx + dz * 2, glow: 1, far: true });
  for (let i = 0; i < 12; i++) {
    const a = i * 0.5236 + 0.26,
      d = 5.1 + (i % 3) * 0.5;
    one('acseele', CORE.x + Math.cos(a) * d, 0.25 + (i % 4) * 0.75, CORE.z + Math.sin(a) * d, 0.8, { frames: 4, rate: 3 + (i % 3), phase: i * 1.7, glow: 0.85, far: true });
  }
  emit('mist', 0, [[36, 11], [46, 11], [36, 21], [46, 21], [35, 16.5], [47, 15.5]]);
  R.push({ sprite: '', x: CORE.x, y: 0, z: CORE.z, w: 5.4, h: 8, role: 'shaft', tint: GIFT, glow: 1.1 });
  for (const s of [-1, 1]) {
    run([CORE.x + s * 1.05, 0.06, CORE.z + 3.9], [CORE.x + s * 1.05, 0.06, CORE.z + 7.4], 10, GIFT, 8);
    run([CORE.x + s * 1.05, 0.06, CORE.z - 3.9], [CORE.x + s * 1.05, 0.06, CORE.z - 7.4], 10, GIFT, 8);
    run([CORE.x + 3.9, 0.06, CORE.z + s * 1.05], [CORE.x + 7.4, 0.06, CORE.z + s * 1.05], 10, GIFT, 8);
    run([CORE.x - 3.9, 0.06, CORE.z + s * 1.05], [CORE.x - 7.4, 0.06, CORE.z + s * 1.05], 10, GIFT, 8);
  }
  // ---- Nischen voller Kapseln: in jeder dämmert jemand
  for (const [x, z] of [[24.6, 4.2], [28.6, 4.2], [52.6, 4.2], [56.6, 4.2], [18.6, 8.6], [18.6, 18], [18.6, 21], [63.6, 8], [63.6, 18.4], [63.6, 21]]) one('acseele', x, 0.2, z, 0.85, { frames: 4, rate: 2.4, phase: x + z, glow: 0.8 });
  for (const [x, z] of [[26.6, 4.6], [63.4, 10.4], [18.2, 16.6]]) one('acliegt' + (Math.floor(x) & 1 ? '2' : ''), x, 0, z, 1.7);
  mixed(['ackabel', 'ackabel2'], 3, 2.8, [[25, 5.2], [57, 5.2]], { hang: true });
  // ---- Halle: Fässer, Leitungen, Bahren in der Schlange
  all('acfass', 0, 0.86, [[21.4, 6], [22.2, 6.6], [49.4, 25.2], [60.4, 23.6], [60.6, 15.6]]);
  all('acbahre', 0, 2, [[28.4, 23.4], [25, 21.6], [54.4, 22.8], [56.6, 20.4]]);
  all('actropf', 0, 0.56, [[29.4, 23], [55.4, 22.4]]);
  all('acsack', 0, 1.8, [[21.4, 23.4], [21.6, 25], [58.4, 25.6]]);
  all('acwagen', 0, 1.1, [[22.4, 9], [59.4, 21.4]]);
  one('acliegt', 35.4, 0, 22.8, 1.9);
  one('acliegt2', 50.4, 0, 12.4, 1.9);
  for (const [x, z, w, r] of [[35.2, 23, 2.4, 0.5], [50.2, 12.6, 2.4, 1.6], [27, 22.8, 2.6, 0.9], [55.6, 21.8, 2.4, 2.2], [40.6, 25.2, 2.2, 0.3]]) flat('acblut' + (Math.floor(x) & 1 ? '2' : ''), x, z, w, r);
  for (const [x, z, r] of [[32.6, 20.4, 0.9], [34.6, 19, 0.8], [48, 21, 2.4], [24.2, 23, 0]]) flat('acspur', x, z, 2.4, r);
  for (const [x, z, r] of [[30, 17, 0.4], [51.6, 17.6, 0.6], [43.6, 24.4, 1.4], [37.6, 8.4, 0.3]]) flat('acleitung', x, z, 2, r);
  mixed(['achaengt'], 8, 1.15, [[31.2, 12.4], [31.8, 20], [50.6, 11.6], [50.2, 20.6], [36.8, 24], [45.6, 23.6]], { hang: true, h: 4.4, far: true });
  mixed(['ackabel2', 'ackabel'], 8, 4.6, [[28, 10], [28, 22], [54, 10], [54, 22], [41, 25]], { hang: true, far: true });
  for (const x of [26.6, 55.4]) cone([x, 7.6, 16], [x, 0.1, 16], 2.6, MOND, 0.5);
  for (const [x, z] of [[31.5, 23.5], [50.5, 23.5], [31.5, 9.5], [50.5, 9.5]]) cone([x, 7.6, z], [x, 0.1, z], 1.8, GIFT, 0.35);
  one('acdrohne', 33.6, 3.4, 10, 1.3, { glow: 0.6 });
  one('acdrohne', 49.4, 3, 18.4, 1.3, { glow: 0.6 });
  // ---- Leitstand
  one('acleiche2', 36.6, 0.5, 6.2, 1.3);
  one('acleiche', 45, 0.5, 6.2, 1.3);
  all('acstuhl', 0.5, 0.82, [[38.2, 6.3], [43.4, 6.2]]);
  onWall(R, 'acneon4', 41, 3.3, 5, 6, 's', { glow: 1, far: true });
  onWall(R, 'aclogo', 41, 4.3, 5, 7, 's', { glow: 0.9, far: true });
  onWall(R, 'acexit', 41, 2.6, 5, 0.72, 's', { glow: 0.9 });
  onWall(R, 'acschrift', 36.4, 0.9, 27, 4, 'n');
  onWall(R, 'acexit', 46, 1.72, 27, 0.72, 'n', { glow: 0.9 });
  mixed(['acpilz', 'acpilz2'], 0, 0.9, [[20.6, 12.4], [49.6, 6.4]], { glow: 0.75 });

  // ================================================================ Schleusen
  LOCKS.forEach(({ from: a, to: b }, i) => {
    const x = (a.x + b.x) / 2,
      z = (a.z + b.z) / 2;
    const across = a.x === b.x;
    // der Name des nächsten Abteils neben dem Schott, von beiden Seiten
    const s = 'acschild' + (i + 2),
      w = [1.9, 1.8, 2.4, 1.7][i];
    if (across) {
      const n = Math.sign(b.z - a.z);
      onWall(R, s, a.x + 3.3, 1.1, n < 0 ? a.z + 0.5 : a.z - 0.5, w, n < 0 ? 's' : 'n', { glow: 0.75 });
    } else {
      const n = Math.sign(b.x - a.x);
      onWall(R, s, n < 0 ? a.x + 0.5 : a.x - 0.5, 1.1, a.z + 3.4, w, n < 0 ? 'e' : 'w', { glow: 0.75 });
    }
    one('acbalken', x, 2.75, z, 2, { hang: true, glow: 0.9 });
    emit('steam', 0, [[across ? x - 1.5 : x, across ? z : z - 1.5], [across ? x + 1.5 : x, across ? z : z + 1.5]]);
    flat('acspur', x, z, 2.4, across ? 0 : 1.57);
  });
  for (const q of R) {
    const k = DULL[q.sprite];
    if (k) q.tint = [k, k, k * 1.02];
  }
  return R;
}
