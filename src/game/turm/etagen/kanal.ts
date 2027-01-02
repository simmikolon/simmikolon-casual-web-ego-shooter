// FLOOR 31: die Lüftung. Der Aufzug bleibt stecken, und weiter geht es nur durch die Schächte: ein Labyrinth aus Blech, so groß, dass man aufrecht
// hindurchläuft. Kein Kampfplatz, keine Welle – es kommen immer neue nach, und geschafft ist es, wenn man durch ist (lueftung.ts). Die Luft zeigt den Weg.
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau, type Seite } from '../bau';
import { FILTERKAMMER, FILTERWAND, GOLDLICHT, innen, KABINE, KALT, LUFTKAMMER, LUFTSCHACHT, LUFTSCHACHT_DUNKEL, SAMMLER, WAESCHER } from '../stile';
import { geisel, lauert, lehnt, schaltkasten } from '../zimmer';
import type { Fund, Trupp } from '../plan';

const SPALTEN = 14,
  ZEILEN = 12;
/** Die Kammern im Labyrinth (beide Ecken): Filter, Luftwäscher, Steigschacht, ein Seitenraum */
const FILTER = [7, 41, 14, 45] as const,
  WASCH = [28, 38, 35, 45] as const,
  STEIG = [16, 29, 23, 36] as const,
  NISCHE = [40, 29, 45, 33] as const;
/** Wer kommt: vorn die leichten, hinten die schweren. Alle passen durch einen Schacht */
const TRUPPS: readonly Trupp[] = [
  [['imp', 5]],
  [['leaper', 3]],
  [['grunt', 2], ['imp', 3]],
  [['skull', 4]],
  [['imp', 7]],
  [['bloater', 2], ['imp', 3]],
  [['leaper', 4]],
  [['wraith', 2], ['imp', 3]],
  [['pyro', 2], ['imp', 4]],
  [['revenant', 2], ['leaper', 2]],
  [['rattler', 2], ['imp', 4]],
  [['leaper', 5], ['skull', 2]],
  [['maw', 1], ['imp', 5]],
];
/** Was in den Sackgassen liegt: Wer hineinschaut, soll etwas davon haben */
const BEUTE: Omit<Fund, 'x' | 'z'>[] = [
  { kind: 'mun', cal: 'schrot', zahl: 14 },
  { kind: 'heart' },
  { kind: 'mun', cal: 'neun', zahl: 60 },
  { kind: 'mun', cal: 'granate', zahl: 4 },
  { kind: 'mun', cal: 'dumdum', zahl: 24 },
  { kind: 'ward' },
  { kind: 'mun', cal: 'gurt', zahl: 70 },
  { kind: 'heart' },
  { kind: 'mun', cal: 'rakete', zahl: 3 },
];

export function kanal(): ArenaDef {
  const b = new Bau(50, 62);
  const unten = b.aufzug(KABINE, 5, 58, 'N');
  // ---- Die Schächte: 14 × 12 Stücke, jedes zwei breit und zwei lang
  const z = b.flure({ x: 4, z: 20, cols: SPALTEN, rows: ZEILEN, rw: 2, rd: 2, seed: 262, mehr: 0.14, auf: 1, stil: (i) => ((i * 7) % 11 === 3 ? LUFTSCHACHT_DUNKEL : LUFTSCHACHT) });
  b.raum(LUFTSCHACHT, 6, 55, 7, 56);
  b.raum(FILTERKAMMER, ...FILTER), b.raum(WAESCHER, ...WASCH), b.raum(LUFTKAMMER, ...STEIG), b.raum(LUFTKAMMER, ...NISCHE);
  const kammern = [FILTER, WASCH, STEIG, NISCHE];
  const frei = z.filter((r) => !kammern.some(([x0, n0, x1, n1]) => r.x0 >= x0 && r.x0 <= x1 && r.z0 >= n0 && r.z0 <= n1));
  /** Zu welchen Seiten ist dieses Stück zu? */
  const zu = (r: { x0: number; z0: number }): Seite[] => (['N', 'S', 'W', 'O'] as const).filter((s) => !b.frei(s === 'W' ? r.x0 - 1 : s === 'O' ? r.x0 + 2 : r.x0, s === 'N' ? r.z0 - 1 : s === 'S' ? r.z0 + 2 : r.z0));

  // ---- Der Sammler: Hier kommt alle Luft zusammen, und dahinter steht der große Ventilator
  b.raum(SAMMLER, 33, 12, 42, 18);
  for (const x of [34, 40]) b.raum(LUFTSCHACHT, x, 19, x + 1, 19);
  b.raum(SAMMLER, 36, 9, 39, 10);
  b.lueftung(SAMMLER, [36, 11, 39, 11], [38, 13], TRUPPS, 36);
  b.bild('tu_hauptventilator', 'N', 34.5, 12, 1.5, 1.7), b.schein(34.6, 2, 13, 3, [0.7, 0.5, 0.2]);
  b.bild('tu_hauptventilator', 'N', 41.5, 12, 1.5, 1.7), b.schein(41.4, 2, 13, 3, [0.7, 0.5, 0.2]);
  lehnt(b, 'W', 33, 15.4, 'tu_toter_wache'), lehnt(b, 'O', 42, 16.6);
  b.flach('tu_spur', 37, 14.6, 2.6, 1.5), b.flach('tu_spur', 38.6, 12.9, 2, 1.7);
  for (const [x, n] of [[34, 15], [41, 15]]) b.leuchte(KALT, x, n);
  const oben = b.aufzug(KABINE, 36, 5, 'S');

  // ---- Die Filterkammer: Matten in Reihen, dazwischen schmale Gänge
  for (const x of [9, 12]) b.stell(FILTERWAND, x, 42, x, 44);
  b.leuchte(KALT, 7, 43, 'defekt'), b.leuchte(KALT, 14, 43), b.leuchte(GOLDLICHT, 10, 43, 'atmet');
  b.deko('tu_toter_liegt', 11, 45.5, 1.6);
  // ---- Der Luftwäscher: Hier wurde die Luft gewaschen. Jetzt steht das Wasser, und im Kasten ist noch Strom
  for (const [x, n] of [[31, 41], [32, 42]]) schaltkasten(b, x, n);
  for (const [x, n] of [[29, 39], [34, 44]]) b.leuchte(KALT, x, n, x === 34 ? 'defekt' : undefined);
  b.schein(32, 1.4, 42, 5, [0.14, 0.5, 0.6]);
  b.spiegel(...WASCH, 0.6);
  b.haengt('tu_erhaengt', 29.6, 43.4, 0.85);
  // ---- Der Steigschacht: ein Loch durch alle Stockwerke. Stoß sie hinein
  b.boden(T.TU_TE_KANTE, 18, 31, 21, 34);
  b.schacht(19, 32, 20, 33);
  for (const [x, n] of [[17, 30], [22, 35]]) b.leuchte(GOLDLICHT, x, n, x === 17 ? undefined : 'defekt');
  b.leuchte(KALT, 22, 30), b.leuchte(KALT, 17, 35);
  b.deko('tu_monteur', 22.5, 33, 1.1);
  // ---- Der Seitenraum: Jemand hat es bis hierher geschafft
  b.leuchte(GOLDLICHT, 42, 31, 'atmet');
  geisel(b, { x0: 40, z0: 29, x1: 45, z1: 33, i: 0, rng: () => 0.5 }, 'leben', 'a', 'imp', 4);

  // ---- Ventilatoren quer im Schacht
  b.propeller(13, 49, 14, 49), b.propeller(24, 50, 24, 51), b.propeller(43, 43, 44, 43), b.propeller(37, 34, 38, 34), b.propeller(40, 22, 41, 22), b.propeller(21, 20, 21, 21), b.propeller(21, 47, 21, 48);
  // ---- Ventile am Ende der langen Strecken: Ein Schuss, und der Schacht ist leer
  b.ventil('W', 16, 51), b.ventil('S', 38, 42), b.ventil('N', 41, 20), b.ventil('O', 32, 21), b.ventil('S', 5, 54), b.ventil('O', 44, 54);

  // ---- Gitter in der Decke, Klappen in der Wand: gleichmäßig verteilt, damit überall jemand kommen kann
  const weg = (x: number, n: number): number => Math.hypot(x - 7, n - 56);
  frei.forEach((r) => {
    const c = r.i % SPALTEN,
      q = Math.floor(r.i / SPALTEN);
    if (weg(r.x0, r.z0) < 7) return;
    if ((c * 5 + q * 3) % 6 === 0) b.gitter(r.x0 + (q & 1), r.z0 + (c & 1));
    else if ((c * 3 + q * 5) % 7 === 2) {
      const s = zu(r)[0];
      if (s) b.klappe(s, r.x0 + (s === 'O' ? 1 : s === 'W' ? 0 : q & 1), r.z0 + (s === 'S' ? 1 : s === 'N' ? 0 : c & 1));
    }
  });
  for (const [x, n] of [[8, 42], [34, 40], [17, 33], [22, 31], [35, 17], [40, 14]]) b.gitter(x, n);

  // ---- Licht, und was im Blech liegt
  frei.forEach((r) => {
    const c = r.i % SPALTEN,
      q = Math.floor(r.i / SPALTEN);
    const sack = zu(r).length === 3,
      w = (r.i * 13 + q * 5) % 9;
    if (sack) b.leuchte(GOLDLICHT, r.x0 + (c & 1), r.z0, 'atmet', 0.8);
    else if (w < 3) b.leuchte(KALT, r.x0 + (q & 1), r.z0 + (c & 1), w === 1 ? 'defekt' : undefined, 0.9);
    // (Gitter im Boden: Unter ihnen brennt noch Licht)
    else if (w === 4) {
      b.flach(c & 1 ? 'tu_blick_a' : 'tu_blick_b', r.x0 + 1, r.z0 + 1, 1.5, (q % 4) * (Math.PI / 2));
      b.schein(r.x0 + 1, 0.5, r.z0 + 1, 3.6, [0.62, 0.46, 0.2]);
    } else if (w === 6) b.deko(c % 3 === 0 ? 'tu_toter' : c % 3 === 1 ? 'tu_toter_hut' : 'tu_toter_liegt', r.x0 + 0.6, r.z0 + 0.5, c % 3 === 2 ? 1.5 : 0.9), b.flach('tu_spur', r.x0 + 1, r.z0 + 1.2, 1.8, r.i);
  });
  frei.filter((r) => zu(r).length === 3 && weg(r.x0, r.z0) > 4).forEach((r, n) => b.funde.push({ ...BEUTE[n % BEUTE.length], x: r.x0 + 1, z: r.z0 + 1 }));
  lauert(b, z, [11 * SPALTEN + 6, 'imp', 4]);
  b.bild('tu_etage_31', 'N', 7, 55, 1.1, 0.9);
  for (const [x0, n0, x1, n1] of [[16, 50, 35, 51], [33, 12, 42, 18], [37, 26, 38, 42]] as const) b.spiegel(x0, n0, x1, n1, 0.35);
  b.sprinkler(...WASCH);
  return b.def({
    id: 'turm-lueftung',
    name: 'THE AIR DUCTS',
    where: 'ABOVE FLOOR 31',
    theme: innen([0.022, 0.032, 0.04], [0.13, 0.145, 0.16], 0.02, { a: [0.24, 0.34, 0.38], b: [0.34, 0.3, 0.2], k: 0.5 }),
    musicKey: 2,
    stations: [
      { name: 'ELEVATOR', waves: 0, start: unten.start, altar: unten.altar, forth: unten.tor },
      { name: 'THE AIR DUCTS', waves: 0, start: { x: 7, z: 55.2, yaw: -Math.PI / 2 }, altar: unten.altar, back: unten.tor, forth: oben.tor, tip: 'FOLLOW THE DRAFT' },
      { name: 'ELEVATOR', waves: 0, start: oben.start, altar: oben.altar, back: oben.tor },
    ],
    turm: {
      label: 'FLOOR 31',
      raum: 'luft',
      vor: 13,
      // (hier läuft keine Welle)
      plaene: [{ cost: 1, rate: 1, room: 1, shape: 'steady' }],
      fuersten: [],
      gepaeck: ['flinte', 'uzi', 'uzi', 'doppelflinte', 'dumdum', 'granatwerfer', 'spreng', 'laser', 'superschrot', 'plasmagewehr', 'chaingun', 'raketenwerfer'],
    },
  });
}
