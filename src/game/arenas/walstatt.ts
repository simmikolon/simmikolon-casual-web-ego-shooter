// Arena 10: die Walstatt.
import { UNLOCK_WAVE } from '../data/waves';
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { ArenaDef, FanalRod, LightDef } from '../arena-def';
import { type Arena, type CellType, type Seg, type Tex, h2 } from '../arena';
import { felsbrocken, haufen, type Form } from '../formen';
import { GROSS, kulisse } from './walstatt-kulisse';
import { TURM, WAL, dach, gerippe, kessel, kieldach, leuchtturm, leviathan, mast, mastschatten, pranger, rumpf, spant, turmschild, walschatten, type Mast, type Schiff } from './walstatt-koerper';

const W = 96,
  H = 84;

/**
 * Die Walstatt: ein Strand, von dem sich das Meer zurückgezogen hat, und was es dort ließ. Mitten darin liegt der Leviathan, vom Maul im Süden bis zur
 * Fluke im Norden: Man geht zwischen seinen Kiefern hinein, durch den Bauch und zwischen den Rippen wieder ins Freie. Im Westen haben sie ihn zerlegt –
 * das Flensdeck, die Siederei, der Speckschuppen – und irgendwann nicht mehr nur ihn. Im Osten liegen die Schiffe, die das Totenlicht auf den Strand
 * gelockt hat; im Nordwesten, auf der Düne, die Namenlosen daraus. Auf dem Fels im Nordosten steht der Leuchtturm. Seine Lampe kreist, und wen ihr
 * Strahl unter freiem Himmel trifft, der erstarrt zu Salz (mechanics/fanal.ts). Der Altar steht mitten in seiner Bahn, in einer Pfanne aus Salz.
 *
 * Der Plan entsteht hier in Code: erst Boden und Höhen, dann Bauten und Körper. Kartenzeichen:
 *   # Klippe   _ offenes Meer   M Fels   m niedriger Fels   Z Palisade
 *   H Haut des Wals (innen Fleisch)   R Rippe, Kiefer, Schädel (Körper)   V Wirbel, Fluke (niedrig)
 *   D Bordwand   Q Mast, Spant (Körper)   W Bretterwand   P Pfosten   O Tranofen   K Kisten   q großes Stück der Kulisse   b Pfähle einer Buhne   k Tanghaufen   T Leuchtturm   B Altar
 *   . Sand   , Kies   s Salz   : Rune   ~ Wasser   p Planken   = Steg   f Platten am Turm
 *   i, j, J im Wal (Rand, Mitte, unter dem Schädel)   o Loch in seiner Decke   h Laderaum   w Haus   g Grotte
 *   ^ v > < Treppen (Stein)   n u r l ... aus Holz
 */
const karte: string[][] = Array.from({ length: H }, () => Array<string>(W).fill('.'));
const hoehe = new Uint8Array(W * H);
/** Nasse Ecken des Kachelgitters: dazwischen steht Wasser in Tümpeln, im Bauch Galle */
const nass = new Uint8Array((W + 1) * (H + 1));

const zelle = (x: number, z: number): string => karte[z]?.[x] ?? '#';
const setz = (x: number, z: number, c: string, h?: number): void => {
  if (x < 0 || z < 0 || x >= W || z >= H) return;
  karte[z][x] = c;
  if (h !== undefined) hoehe[z * W + x] = h;
};
const rect = (x0: number, z0: number, x1: number, z1: number, c: string, h?: number): void => {
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) setz(x, z, c, h);
};
/** Alles, was fn trifft (Mitte der Zelle) */
const wo = (fn: (x: number, z: number) => boolean, c: string | null, h?: number): void => {
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    if (!fn(x + 0.5, z + 0.5)) continue;
    if (c !== null) karte[z][x] = c;
    if (h !== undefined) hoehe[z * W + x] = h;
  }
};
/** Ein Oval mit ausgefranstem Rand */
const oval = (cx: number, cz: number, rx: number, rz: number, saat = 0) => (x: number, z: number): boolean => {
  const a = Math.atan2((z - cz) / rz, (x - cx) / rx);
  return Math.hypot((x - cx) / rx, (z - cz) / rz) < 1 + 0.13 * Math.sin(a * 3 + saat) + 0.07 * Math.sin(a * 5 + saat * 2);
};
/** Abstand zu einem Linienzug */
const abstand = (P: [number, number][], x: number, z: number): number => {
  let m = 1e9;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1],
      [bx, bz] = P[i];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    m = Math.min(m, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
  }
  return m;
};
const pfuetze = (cx: number, cz: number, rx: number, rz: number, saat: number): void => {
  const f = oval(cx, cz, rx, rz, saat);
  for (let z = 0; z <= H; z++) for (let x = 0; x <= W; x++) if (f(x, z)) nass[z * (W + 1) + x] = 1;
};

// ---------------------------------------------------------------- Schiffe und Masten

/** Die BARMHERZIGKEIT: der Rumpf liegt quer, man geht durch ihre Lecks hinein */
const SCHIFF_A: Schiff = { heck: [80, 57], bug: [58, 57], breit: 3.7, hoch: 3.5, saat: 3, lecks: [[1, 0.2, 0.34, 2.5], [-1, 0.5, 0.64, 2.5], [1, 0.66, 0.76, 2.4]], offen: true };
/** Die GOTTVERTRAUEN, mit dem Bug nach Süden gegen die Klippe */
const SCHIFF_B: Schiff = { heck: [84.5, 62.6], bug: [84.5, 79], breit: 3.5, hoch: 3.3, saat: 11, lecks: [[1, 0.24, 0.42, 2.5], [1, 0.62, 0.72, 2.3]], offen: true };
/** Von der dritten stehen nur noch die Spanten */
const SCHIFF_C: Schiff = { heck: [73.5, 36.4], bug: [89.5, 45.2], breit: 3.3, hoch: 3.4, saat: 23, lecks: [] };

/** Von der vierten, der HEIMKEHR, blieb ein Stück Vorschiff am Spülsaum */
const SCHIFF_D: Schiff = { heck: [65.4, 62.6], bug: [55.6, 64.2], breit: 2.7, hoch: 2.9, saat: 31, lecks: [[1, 0.1, 0.36, 2.4], [-1, 0.3, 0.52, 2.4]], offen: true };

const MASTEN: Mast[] = [
  { a: [70.5, 0, 52.2], b: [66.2, 10.2, 49.4], r: 0.34, rahen: [[0.52, 2.8, 0.34], [0.78, 1.9, 0.3]], quer: [0.42, 0.9] },
  { a: [78.6, 0, 66.4], b: [75.6, 9.2, 68.6], r: 0.32, rahen: [[0.6, 2.3, -0.3]], quer: [0.6, 0.8] },
  { a: [80.6, 0, 40.4], b: [82.4, 8.4, 38.8], r: 0.3, rahen: [[0.7, 2.1, 0.25]], quer: [0.8, 0.6] },
  // am Spülsaum steckt ein ganzer Mast im Sand
  { a: [57.5, 0, 72.5], b: [58.9, 8.6, 71.7], r: 0.32, rahen: [[0.66, 2.5, 0.2]], quer: [0.95, 0.3] },
  // Fockmast der Barmherzigkeit, aus ihrem Deck
  { a: [64.5, 2.6, 57], b: [62.4, 9.4, 58.2], r: 0.28, rahen: [[0.5, 2.4, 0.3]], quer: [0.2, 0.97] },
  { a: [84.5, 2.6, 69.5], b: [86, 8.6, 68.2], r: 0.28, rahen: [[0.55, 2, -0.26]], quer: [0.95, 0.2] },
];

// ---------------------------------------------------------------- Der Plan

const rausch = (t: number, s: number): number => Math.sin(t * 0.31 + s) * 0.9 + Math.sin(t * 0.83 + s * 2.3) * 0.7 + Math.sin(t * 1.9 + s * 3.1) * 0.35;
const PRIEL: [number, number][] = [[85, -2], [84.5, 12], [81.5, 23], [75, 31], [64, 33.4], [52, 32], [46.6, 25], [46, 13], [43.5, -2]];

function plan(): void {
  // ---- Kies in Bändern, wo die Flut ausgelaufen ist
  wo((x, z) => Math.abs(z - 63.5 - rausch(x, 1) * 1.5) < 1.2 && x > 14 && x < 94, ',');
  wo((x, z) => Math.abs(z - 25.4 - rausch(x, 4) * 0.8) < 1 && x > 20 && x < 45, ',');
  wo((x, z) => abstand(PRIEL, x, z) < 3 + 0.4 * rausch(x + z, 2), ',');

  // ---- der Priel: das letzte Wasser läuft um den Turmfels ins Meer
  wo((x, z) => abstand(PRIEL, x, z) < 1.45 + 0.28 * rausch(x * 0.7 + z, 5), '~', 0);
  wo((_x, z) => z < 3.2 + 0.8 * rausch(_x, 7), '~', 0);
  wo((_x, z) => z < 1, '_', 0);

  // ---- die Düne der Namenlosen (Nordwest)
  wo((x, z) => x < 29 + rausch(z, 3) * 0.8 && z > 4 && z < 22.6 + rausch(x, 8) * 0.6, '.', 4);
  wo((x, z) => x < 29.5 && z > 3 && z <= 4, 'Z', 4);

  // die Kapelle: vier Bretterwände, darauf ein Rumpf kieloben
  rect(12, 9, 19, 14, 'W', 4);
  rect(13, 10, 18, 13, 'w', 4);
  rect(15, 14, 16, 14, 'w', 4);
  rect(19, 11, 19, 12, 'w', 4);
  // Windschutz aus Schiffsplanken: dahinter erreicht einen das Licht nicht
  for (const [x, z0, z1] of [[25, 6, 8], [24, 17, 20], [8, 17, 19], [6, 6, 8]]) rect(x, z0, x, z1, 'Z', 4);

  // ---- der Turmfels (Nordost): zwei Stufen aus Granit
  wo((x, z) => oval(63, 14, 14, 12.6, 2)(x, z) && z > 3.6, 'f', 4);
  wo((x, z) => oval(62.6, 12.6, 8.8, 7.2, 5)(x, z) && z > 4.4, 'f', 8);
  // Treppen: von Süden und Westen herauf, im Osten zur Brücke
  rect(59, 27, 65, 29, '.', 0);
  rect(60, 26, 64, 26, '^', 2);
  rect(60, 27, 64, 27, '^', 0);
  rect(60, 28, 64, 28, 'f', 0);
  rect(59, 21, 65, 25, 'f', 4);
  rect(60, 21, 64, 21, '^', 4);
  rect(60, 20, 64, 20, '^', 6);
  rect(60, 19, 64, 19, 'f', 8);
  rect(48, 13, 49, 17, '.', 0);
  rect(48, 13, 48, 16, '>', 0);
  rect(49, 13, 49, 16, '>', 2);
  rect(50, 12, 53, 17, 'f', 4);
  rect(53, 13, 53, 16, '>', 4);
  rect(54, 13, 54, 16, '>', 6);
  rect(55, 12, 57, 17, 'f', 8);
  rect(76, 14, 79, 18, '.', 0);
  rect(77, 14, 77, 17, '<', 0);
  rect(76, 14, 76, 17, '<', 2);
  rect(72, 13, 75, 18, 'f', 4);
  // das Haus des Wärters
  rect(67, 17, 73, 23, 'W', 4);
  rect(68, 18, 72, 22, 'w', 4);
  rect(66, 19, 67, 21, 'w', 4);
  setz(66, 19, 'f', 4), setz(66, 20, 'f', 4), setz(66, 21, 'f', 4);
  rect(69, 23, 70, 23, 'w', 4);
  // der Turm
  rect(60, 10, 64, 14, 'T', 8);
  for (const [x, z] of [[60, 10], [64, 10], [60, 14], [64, 14]]) setz(x, z, 'f', 8);

  // ---- Stege über den Priel
  rect(60, 29, 64, 35, '=', 0);
  rect(44, 14, 47, 15, '=', 0);
  rect(80, 15, 87, 16, '=', 0);

  // ---- Die Klippen: West, Süd, Ost
  wo((x, z) => x < 2.4 + rausch(z, 1) * 0.8 && z > 3, '#');
  wo((x, z) => x > 94 + rausch(z, 6) * 0.8 && z > 7, '#');
  wo((x, z) => z > 81.4 + rausch(x, 2) * 1.0, '#');
  wo((x, z) => (x < 2 && z < 3.5) || (x > 94.4 && z <= 7), '#');
  wo((x, z) => oval(-2, 60, 7, 4, 3)(x, z) || oval(97, 31, 9, 3.2, 1)(x, z) || oval(97, 60.5, 5, 2.6, 4)(x, z) || oval(20, 84, 7, 5.4, 2)(x, z) || oval(66, 86, 9, 6.4, 3)(x, z), '#');

  // ---- die Grotte der Ertrunkenen (Südwest)
  wo((x, z) => oval(9.5, 71, 9, 9.4, 1)(x, z), '#', 0);
  wo((x, z) => oval(9.6, 71, 6, 6.8, 1)(x, z), 'g', 0);
  rect(8, 60, 11, 65, 'g', 0);
  rect(15, 69, 19, 72, 'g', 0);
  rect(8, 60, 11, 61, '.', 0);
  setz(9, 72, 'M'), setz(12, 68, 'M'), setz(5, 68, 'M');

  // ---- der Leviathan
  WAL.rippen.forEach((z) => {
    setz(29, Math.floor(z), 'R'), setz(42, Math.floor(z), 'R');
  });
  for (const z of [6, 8, 10, 12, 14, 16]) setz(35, z, 'V'), setz(36, z, 'V');
  rect(31, 4, 40, 6, 'V');
  setz(31, 6, '.'), setz(40, 6, '.');
  const S = WAL.x;
  rect(S - 6, 37, S + 5, 51, 'H', 0);
  rect(S - 5, 37, S + 4, 48, 'i', 0);
  rect(S - 3, 37, S + 2, 49, 'j', 0);
  rect(S - 3, 49, S + 2, 58, 'J', 0);
  rect(S - 6, 38, S - 6, 41, 'i', 0);
  rect(S + 5, 43, S + 5, 46, 'i', 0);
  // zwei Löcher in der Decke
  rect(S - 2, 40, S - 1, 41, 'o', 0);
  rect(S, 46, S + 1, 47, 'o', 0);
  // im Fleisch stecken Rippen, die die Decke tragen
  for (const [x, z] of [[S - 5, 43], [S + 4, 40], [S - 5, 47], [S + 4, 48]]) setz(x, z, 'H');
  // der Schädel: seine Wangen
  rect(S - 6, 50, S - 4, 53, 'R', 0);
  rect(S + 3, 50, S + 5, 53, 'R', 0);
  rect(S - 6, 55, S - 5, 57, 'R', 0);
  rect(S + 4, 55, S + 5, 57, 'R', 0);
  rect(S - 4, 54, S - 4, 57, 'J', 0);
  rect(S + 3, 54, S + 3, 57, 'J', 0);
  // die Kiefer
  for (const [x, z0, z1] of [[31, 58, 61], [40, 58, 61], [32, 62, 68], [39, 62, 68]]) rect(x, z0, x, z1, 'V', 0);

  // ---- Westen: die Tranburg. Das Flensdeck, einen halben Schritt über dem Sand
  rect(11, 37, 24, 53, 'p', 2);
  for (const z of [44, 45, 46, 47]) setz(25, z, 'l', 0);
  for (const x of [15, 16, 17, 18]) setz(x, 54, 'n', 0), setz(x, 36, 'u', 0);
  // Siederei
  rect(4, 26, 16, 34, 'W', 0);
  rect(5, 27, 15, 33, 'w', 0);
  rect(16, 29, 16, 31, 'w', 0);
  rect(9, 34, 11, 34, 'w', 0);
  for (const [x, z] of [[6, 28], [7, 28], [10, 28], [11, 28], [14, 28]]) setz(x, z, 'O');
  setz(8, 31, 'P'), setz(13, 31, 'P');
  // Speckschuppen: zum Deck hin offen
  rect(3, 40, 9, 53, 'W', 0);
  rect(4, 41, 9, 52, 'w', 0);
  for (const z of [41, 44, 48, 52]) setz(9, z, 'P');
  rect(10, 40, 10, 53, 'p', 0);
  setz(10, 41, 'r', 0), setz(10, 42, 'r', 0), setz(10, 46, 'r', 0), setz(10, 47, 'r', 0), setz(10, 50, 'r', 0), setz(10, 51, 'r', 0);
  // zwei Dreiböcke auf dem Deck: ihre Beine stehen im Weg
  for (const [x, z] of BOECKE) setz(x - 2, z, 'Q'), setz(x + 1, z, 'Q');

  // ---- Osten: die Wracks
  for (const s of [SCHIFF_A, SCHIFF_B, SCHIFF_D]) schiff(s);
  for (const r of gerippe(SCHIFF_C)) {
    const [x, , z] = r.b;
    if (r.r > 0.15) setz(Math.floor(x), Math.floor(z), 'Q');
  }
  for (const m of MASTEN.slice(0, 4)) setz(Math.floor(m.a[0]), Math.floor(m.a[2]), 'Q');

  // ---- die Salzpfanne mit dem Altar, ringsum Pranger aus Rippen
  wo(oval(54, 45, 7.6, 6, 4), 's', 0);
  rect(52, 43, 55, 46, ':', 0);
  rect(53, 44, 54, 45, 'B', 0);
  for (const [x, z] of PRANGER) setz(Math.floor(x), Math.floor(z), 'Q');

  // ---- Buhnen: Reihen aus Pfählen, die den Sand halten sollten
  for (const [x0, x1, z, k] of [[45, 50, 60, 0.25], [48, 53, 70, -0.2], [22, 27, 69, 0.2], [81, 86, 53, 0]]) for (let x = x0; x <= x1; x++) setz(x, Math.round(z + (x - x0) * k), 'b');

  // ---- Felsen und Haufen, einzeln gesetzt
  for (const [x, z] of [[24, 60], [21, 74], [41, 72], [66, 67], [46, 36], [70, 29], [90, 22], [91, 23], [88, 34], [92, 72], [74, 62], [28, 27], [21, 33], [3, 22], [40, 19], [88, 9], [75, 44], [58, 38], [27, 72], [73, 78]]) if (zelle(x, z) !== '#') setz(x, z, 'M');
  for (const [x, z] of [[53, 57], [62, 69], [25, 41], [44, 30], [88, 26], [70, 47], [33, 72], [17, 59], [54, 71], [79, 60], [26, 34], [47, 41], [90, 66], [68, 38]]) setz(x, z, 'k');
  for (const [x, z] of [[22, 38], [23, 38], [12, 52], [6, 42], [71, 59], [66, 55], [86, 73], [82, 75], [71, 22], [5, 33], [20, 26]]) setz(x, z, 'K');

  // ---- große Stücke der Kulisse stehen im Weg
  for (const [, x, z] of GROSS) {
    if ('.,phsw'.includes(zelle(x, z))) setz(x, z, 'q');
  }

  // ---- Tümpel
  for (const [x, z, rx, rz, s] of [[46, 71.5, 6, 3.4, 1], [60, 69, 4, 2, 2], [26.5, 64, 3, 2, 3], [22, 78, 4.4, 1.8, 5], [68.5, 74.5, 4.4, 2, 6], [47, 50.5, 3, 2.2, 7], [27, 31, 3.2, 2, 8], [38, 32, 2.4, 3, 2], [72, 49.4, 3.6, 1.6, 9], [90, 49, 2.2, 3, 4], [88.5, 29, 2.6, 2.2, 3], [36, 21, 3.4, 2, 5], [59, 78.4, 3, 1.4, 4], [9.6, 73, 4, 2.6, 2], [47.4, 38, 2.4, 1.6, 6], [20, 57.4, 3, 1.3, 1], [92, 14, 1.8, 3.4, 2]]) pfuetze(x, z, rx, rz, s);
  // ... und Galle im Bauch
  pfuetze(35, 43.5, 2.6, 3, 1);
  pfuetze(39.4, 38.6, 1.6, 1.2, 3);
  pfuetze(33.6, 49.4, 1.4, 1.8, 6);
}
/** Wohin man vom Start aus nicht kommt, das gehört zur Klippe */
function taschen(): void {
  const frei = '.,s:~p=fijJohwg^v><nurl',
    da = new Uint8Array(W * H),
    Q = [79 * W + 45];
  da[Q[0]] = 1;
  for (const i of Q) for (const n of [i - 1, i + 1, i - W, i + W]) {
    if (n < 0 || n >= W * H || da[n] || !frei.includes(zelle(n % W, Math.floor(n / W)))) continue;
    da[n] = 1;
    Q.push(n);
  }
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (!da[z * W + x] && '.,'.includes(zelle(x, z))) setz(x, z, '#', 0);
}
/** Dreiböcke auf dem Flensdeck: Mitte */
const BOECKE: [number, number][] = [[18, 41], [18, 50]];
/** Pranger um den Altar: Walrippen, im Salz aufgestellt; an ihnen stehen die, die den Turm angebetet haben */
const PRANGER: [number, number][] = [[48.5, 41.5], [59.5, 41.5], [47.5, 48.5], [60.5, 48.5], [54.5, 39.5]];

/** Trägt einen Rumpf in die Karte ein: innen der Laderaum, außen die Bordwand; wo sie leckt, geht man hinein */
function schiff(s: Schiff): void {
  const dx = s.bug[0] - s.heck[0],
    dz = s.bug[1] - s.heck[1],
    L = Math.hypot(dx, dz);
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const px = x + 0.5 - s.heck[0],
      pz = z + 0.5 - s.heck[1];
    const u = (px * dx + pz * dz) / (L * L),
      q = (px * -dz + pz * dx) / L;
    if (u < 0 || u > 1) continue;
    const w = spant(s, u);
    if (Math.abs(q) > w + 0.2) continue;
    const innen = Math.abs(q) < w - 0.75 && u < 0.86;
    const leck = s.lecks.some(([k, a, b]) => k === Math.sign(q) && u > a && u < b);
    setz(x, z, innen || leck ? 'h' : 'D', 0);
  }
}

plan();
taschen();

// ---------------------------------------------------------------- Zellen

/** Tümpel: welche Ecken der Zelle im Wasser liegen */
const ecken = (x: number, z: number): number => {
  const at = (i: number, j: number): number => nass[j * (W + 1) + i];
  return at(x, z) | (at(x + 1, z) << 1) | (at(x, z + 1) << 2) | (at(x + 1, z + 1) << 3);
};
/** Weiches Rauschen über die Karte: danach liegen Tang und Gebein in Streifen statt überall */
const feld = (x: number, z: number, s: number): number => 0.5 + 0.25 * Math.sin(x * 0.33 + s) + 0.25 * Math.sin(z * 0.41 + x * 0.12 + s * 1.7);
const sand = (x: number, z: number): number => {
  const e = ecken(x, z);
  if (e) return T.WA_TIDE0 + e;
  const r = h2(x * 3 + 5, z * 7 + 1);
  if (z > 5 && feld(x, z, 1) > 0.72 && r < 0.5) return r < 0.25 ? T.WA_TANG0 : T.WA_TANG1;
  if (feld(x, z, 4) > 0.7 && r > 0.6) return r > 0.8 ? T.WA_FUND0 : T.WA_FUND1;
  return T.WA_SAND0 + Math.floor(h2(x, z) * 4);
};
/** Die Pfanne: am Rand läuft das Salz in den Sand aus */
const salzig = (x: number, z: number): number => (['s', ':', 'B', 'Q'].includes(zelle(x, z)) && ['s', ':', 'B', 'Q'].includes(zelle(x - 1, z)) && ['s', ':', 'B', 'Q'].includes(zelle(x, z - 1)) && ['s', ':', 'B', 'Q'].includes(zelle(x - 1, z - 1)) ? 1 : 0);
const pfanne = (x: number, z: number): number => {
  const e = salzig(x, z) | (salzig(x + 1, z) << 1) | (salzig(x, z + 1) << 2) | (salzig(x + 1, z + 1) << 3);
  return e === 15 ? T.WA_SALZ0 + (h2(x, z) < 0.5 ? 1 : 0) : T.WA_SALZRAND0 + e;
};
const kies = (x: number, z: number): number => (ecken(x, z) ? T.WA_TIDE0 + ecken(x, z) : T.WA_KIES0 + (h2(x, z * 3) < 0.5 ? 1 : 0));
const planken = (x: number, z: number): number => {
  const r = h2(x * 5 + 1, z * 3 + 2) * 0.5 + feld(x, z, 2) * 0.6;
  return r > 0.74 ? T.WA_DECK2 : r > 0.58 ? T.WA_DECK1 : T.WA_DECK0;
};
const schlund = (x: number, z: number): number => (ecken(x, z) ? T.WA_GALLE0 + ecken(x, z) : T.WA_SCHLUND0 + (h2(x, z) < 0.5 ? 1 : 0));

const klippe = (r: number): Tex => (x, z, dx, dz) => {
  const drin = zelle(x - dx, z - dz);
  if (r === 0) return drin === 'g' ? T.WA_KLIPPE_FUSS : h2(x * 3, z * 5 + dx) < 0.75 ? T.WA_KLIPPE_FUSS : T.WA_KLIPPE0;
  const k = h2(x * 7 + r, z * 3 + dx * 2);
  return k < 0.3 ? T.WA_KLIPPE_SALZ : k < 0.65 ? T.WA_KLIPPE0 : T.WA_KLIPPE1;
};
const KLIPPE_H = 5;
const klippen = (h: number): CellType => ({
  solid: true, height: h, ceil: 0,
  segs: Array.from({ length: h }, (_, r): Seg => ({ y0: r, y1: r + 1, tex: r === h - 1 ? T.WA_KLIPPE_KOPF : klippe(r) })),
});
/** Im Bauch ist die Wand Fleisch, draußen Haut */
const imWal = (x: number, z: number): boolean => 'ijoJ'.includes(zelle(x, z));
const walwand = (r: number): Tex => (x, z, dx, dz) => {
  const k = h2(x * 5 + r, z * 3 + dx);
  if (!imWal(x - dx, z - dz)) return k < 0.2 ? T.WA_HAUT_POCKEN : k < 0.6 ? T.WA_HAUT0 : T.WA_HAUT1;
  return k < 0.4 ? T.WA_FLEISCH_RIPPE : k < 0.7 ? T.WA_FLEISCH0 : T.WA_FLEISCH1;
};
const bord = (r: number): Tex => (x, z, dx, dz) => ('hD'.includes(zelle(x - dx, z - dz)) ? T.WA_INNEN : r === 0 ? T.WA_RUMPF_FUSS : T.WA_RUMPF0);
/** Bretterwände: ein paar Fenster, im Schuppen hängt der Speck */
const wand = (r: number): Tex => (x, z, dx, dz) => {
  const innen = zelle(x - dx, z - dz) === 'w';
  const k = h2(x * 3 + dx, z * 5 + dz * 3);
  if (innen) return r === 1 && z > 38 && z < 55 ? (k < 0.7 ? T.WA_SPECK : T.WA_WAND0) : r === 0 && z < 36 && k < 0.3 ? T.WA_OFEN : T.WA_WAND1;
  return r === 1 && k < 0.24 ? T.WA_FENSTER : k < 0.6 ? T.WA_WAND0 : T.WA_WAND1;
};
const BODEN: Form = () => undefined;
const pfosten: Form = (x, z, y, emit) => mast({ a: [x + 0.5, y, z + 0.5], b: [x + 0.5, y + 2.6, z + 0.5], r: 0.24 }, emit);
/** Buhne: vier ungleiche Pfähle je Zelle, einer lehnt */
const buhne: Form = (x, z, y, emit) => {
  for (let k = 0; k < 4; k++) {
    const a = x + 0.13 + k * 0.25,
      b = z + 0.5 + (h2(x * 5 + k, z) - 0.5) * 0.36,
      h = 1.7 + 0.9 * h2(x * 3 + k, z * 7 + 1);
    mast({ a: [a, y - 0.1, b], b: [a + (h2(k, x) - 0.5) * 0.3, y + h, b + (h2(k + 4, x) - 0.5) * 0.34], r: 0.17 }, emit);
  }
};
/** Kisten: zwei, schief aufeinander */
const RUMPF_KISTE = [{ y0: 0, y1: 1, tex: T.WA_RUMPF1 }];

const HAUS_C = 2.5,
  HOLD_C = 2.35;
const HAUS_L: Seg[] = [{ y0: HAUS_C, y1: 3, tex: T.WA_SIMS }];
const HOLD_L: Seg[] = [{ y0: HOLD_C, y1: 3.1, tex: T.WA_SIMS }];
const WAL_L = (c: number): Seg[] => [{ y0: c, y1: 3, tex: T.WA_FLEISCH0 }, { y0: 3, y1: 4, tex: T.WA_FLEISCH1 }];
const GROTTE: Seg[] = [2, 3, 4].map((r) => ({ y0: r === 2 ? 2.4 : r, y1: r + 1, tex: r === 4 ? T.WA_KLIPPE_KOPF : T.WA_KLIPPE1 }));

const CELLS: Record<string, CellType> = {
  '#': klippen(KLIPPE_H),
  _: { solid: true, height: 0.05, ceil: 0, segs: [{ y0: 0, y1: 0.05, tex: T.WATER }], topTex: T.WATER },
  Z: { solid: true, height: 1.2, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.WA_BALKEN_KOPF }, { y0: 1, y1: 1.2, tex: T.WA_BALKEN_KOPF }], topTex: T.WA_DECK0 },
  M: { solid: true, height: 1, ceil: 0, form: felsbrocken(() => T.WA_FELS) },
  k: { solid: true, height: 0.5, ceil: 0, form: haufen(T.WA_TANG0, T.WA_FUND1) },
  K: { solid: true, height: 1, ceil: 0, segs: RUMPF_KISTE, topTex: T.WA_DECK0, roofTex: T.WA_BALKEN },
  H: { solid: true, height: 3, ceil: 0, segs: [0, 1, 2].map((r) => ({ y0: r, y1: r + 1, tex: walwand(r) })) },
  R: { solid: true, height: 2.6, ceil: 0, form: BODEN },
  V: { solid: true, height: 0.75, ceil: 0, form: BODEN },
  D: { solid: true, height: 3.1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: bord(0) }, { y0: 1, y1: 2, tex: bord(1) }, { y0: 2, y1: 3.1, tex: bord(2) }] },
  Q: { solid: true, height: 2.6, ceil: 0, form: BODEN },
  q: { solid: true, height: 1, ceil: 0, form: BODEN },
  b: { solid: true, height: 2.2, ceil: 0, form: buhne },
  W: { solid: true, height: 3, ceil: 0, segs: [{ y0: 0, y1: 1, tex: wand(0) }, { y0: 1, y1: 2, tex: wand(1) }, { y0: 2, y1: 3, tex: wand(2) }] },
  P: { solid: true, height: 3, ceil: 0, form: pfosten },
  O: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: (_x, _z, _dx, dz) => (dz === 1 ? T.WA_OFENMAUL : T.WA_OFEN) }], topTex: T.WA_TRAN, roofTex: T.WA_BALKEN },
  T: { solid: true, height: 8, ceil: 0, form: BODEN },
  B: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.ALTAR }], topTex: T.ALTARTOP },
  '.': { solid: false, height: 0, ceil: 0, floorTex: sand, riserTex: (x, z) => (hoehe[z * W + x] >= 3 ? T.WA_KANTE : T.WA_SAND1) },
  ',': { solid: false, height: 0, ceil: 0, floorTex: kies, riserTex: T.WA_KIES0 },
  s: { solid: false, height: 0, ceil: 0, floorTex: pfanne, riserTex: T.WA_SALZ0 },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.WA_RUNE },
  '~': { solid: false, height: 0, ceil: 0, floorTex: T.WATER, water: true },
  p: { solid: false, height: 0, ceil: 0, floorTex: planken, riserTex: T.WA_RUMPF0 },
  '=': { solid: false, height: 0, ceil: 0, floorTex: T.WA_DECK0, riserTex: T.WA_RUMPF0 },
  f: { solid: false, height: 0, ceil: 0, floorTex: (x, z) => T.WA_PLATTE0 + (h2(x, z) < 0.5 ? 1 : 0), riserTex: T.WA_KLIPPE1 },
  i: { solid: false, height: 0, ceil: 2.4, floorTex: schlund, ceilTex: T.WA_GEWOELBE, lintel: WAL_L(2.4), over: 4 },
  j: { solid: false, height: 0, ceil: 3.2, floorTex: schlund, ceilTex: T.WA_GEWOELBE, lintel: [{ y0: 3.2, y1: 4, tex: T.WA_FLEISCH1 }], over: 4 },
  J: { solid: false, height: 0, ceil: 2.6, floorTex: schlund, ceilTex: T.WA_BEIN, lintel: [{ y0: 2.6, y1: 3, tex: T.WA_BEIN }, { y0: 3, y1: 4, tex: T.WA_BEIN }], over: 4 },
  o: { solid: false, height: 0, ceil: 0, floorTex: schlund },
  h: { solid: false, height: 0, ceil: HOLD_C, floorTex: planken, ceilTex: T.WA_BALKEN, lintel: HOLD_L, over: 3.1 },
  w: { solid: false, height: 0, ceil: HAUS_C, floorTex: planken, ceilTex: T.WA_BALKEN, lintel: HAUS_L, over: 3 },
  g: { solid: false, height: 0, ceil: 2.4, floorTex: sand, ceilTex: T.WA_KLIPPE0, lintel: GROTTE, over: KLIPPE_H },
  '^': { solid: false, height: 0, ceil: 0, floorTex: T.WA_STUFE, riserTex: T.WA_STIRN, stair: [0, -1] },
  v: { solid: false, height: 0, ceil: 0, floorTex: T.WA_STUFE, riserTex: T.WA_STIRN, stair: [0, 1] },
  '>': { solid: false, height: 0, ceil: 0, floorTex: T.WA_STUFE, riserTex: T.WA_STIRN, stair: [1, 0] },
  '<': { solid: false, height: 0, ceil: 0, floorTex: T.WA_STUFE, riserTex: T.WA_STIRN, stair: [-1, 0] },
  n: { solid: false, height: 0, ceil: 0, floorTex: T.WA_DECK0, riserTex: T.WA_RUMPF0, stair: [0, -1] },
  u: { solid: false, height: 0, ceil: 0, floorTex: T.WA_DECK0, riserTex: T.WA_RUMPF0, stair: [0, 1] },
  r: { solid: false, height: 0, ceil: 0, floorTex: T.WA_DECK0, riserTex: T.WA_RUMPF0, stair: [1, 0] },
  l: { solid: false, height: 0, ceil: 0, floorTex: T.WA_DECK0, riserTex: T.WA_RUMPF0, stair: [-1, 0] },
};
// Aufgang zur Düne
for (const [x0, z0, x1, z1, c, dx, dz] of [[14, 24, 18, 24, '^', 0, -1], [30, 11, 30, 15, '<', -1, 0]] as [number, number, number, number, string, number, number][]) {
  rect(x0, z0, x1, z1, c, 0);
  rect(x0 + dx, z0 + dz, x1 + dx, z1 + dz, c, 2);
  rect(x0 + dx * 2, z0 + dz * 2, x1 + dx * 2, z1 + dz * 2, '.', 4);
  rect(x0 - dx, z0 - dz, x1 - dx, z1 - dz, '.', 0);
}

// ---------------------------------------------------------------- Licht

/** Tranlampen, das Totenlicht, das Leuchten des Meeres, der Mond auf Bein */
const TRAN: RGB = [1.0, 0.66, 0.26];
export const TOTENLICHT: RGB = [0.86, 1.0, 0.7];
const MEER: RGB = [0.16, 0.78, 0.72];
const GALLE: RGB = [0.62, 0.8, 0.16];
const MOND: RGB = [0.5, 0.66, 0.74];
const ELMSLICHT: RGB = [0.42, 0.44, 1.0];

function lichter(a: Arena): LightDef[] {
  const L: LightDef[] = [];
  const an = (x: number, z: number, y: number, radius: number, col: RGB, k = 1, o: Partial<LightDef> = {}): void => {
    L.push({ x, y: a.baseAt(x, z) + y, z, radius, col: [col[0] * k, col[1] * k, col[2] * k], sprite: '', sx: x, sy: 0, sz: z, phase: x * 1.7 + z * 0.6, ...o });
  };
  L.push({ x: 54, y: 1.6, z: 45, radius: 9, col: [0.7, 0.95, 0.5], sprite: 'crystal', sx: 54, sy: 0.72, sz: 45, phase: 0 });
  for (const [x, z, y] of LAMPEN) an(x, z, y, 7, TRAN, 1.15);
  // die Öfen
  for (const x of [7, 11, 14.5]) an(x, 29.8, 0.7, 5.5, TRAN, 0.75);
  // Kerzen auf der Düne
  for (const [x, z] of [[10.4, 16.4], [21.6, 16.2], [9.4, 5.6], [20.4, 6.4], [17.6, 10.8]]) an(x, z, 1.7, 5, TRAN, 0.5);
  for (const [x, y, z] of ELM) an(x, z, y - a.baseAt(x, z) - 0.2, 8, ELMSLICHT, 0.75);
  // die Augen des Leviathans
  for (const s of [-1, 1]) an(WAL.x + s * 5.4, 57.8, 3.4, 5.5, TRAN, 1.1);
  // im Bauch: Galle glimmt
  an(35, 43.5, 0.5, 6, GALLE, 0.55, { mode: 'steady' });
  an(33.6, 49.6, 0.5, 4.5, GALLE, 0.4, { mode: 'steady' });
  // Meeresleuchten in Tümpeln und im Priel
  for (const [x, z, r] of LEUCHTEN) an(x, z, 0.35, r, MEER, 0.55, { mode: 'steady' });
  // fahles Licht auf dem Schädel: das Wahrzeichen sieht man vom Start
  an(37, 73, 5.4, 15, MOND, 1.25, { mode: 'steady', far: true });
  an(44, 58, 4.6, 10, MOND, 0.7, { mode: 'steady' });
  an(36, 28, 3.6, 10, MOND, 0.55, { mode: 'steady' });
  return L;
}
/** Tranlampen: Ort und Höhe über dem Boden */
const LAMPEN: [number, number, number][] = [
  [48.6, 75.8, 1.2], [52.4, 66.5, 1.2], [28.5, 58.5, 1.2], [36, 52.5, 1.9], [33, 45, 1.9], [39, 41, 1.9], [26.5, 47.8, 1.2], [22.5, 52.6, 1.2], [22.5, 37.8, 1.2], [6.4, 46, 1.9], [13, 32.5, 1.9], [59.4, 28.8, 1.2], [65.6, 35.6, 1.2],
  [70, 20, 1.9], [50.5, 17.6, 1.2], [75.5, 18.6, 1.2], [69.4, 57, 1.8], [77, 56, 1.8], [84.5, 66.5, 1.8], [84.4, 74, 1.8], [78.5, 47.5, 1.2], [16, 25.6, 1.2], [10, 67.5, 1.8], [88.4, 17.6, 1.2], [69.4, 67.6, 1.2], [19.3, 15.7, 1.2], [15.5, 11.4, 1.9], [6.6, 17.6, 1.2], [28, 24.8, 1.2],
];
/** Elmsfeuer: auf Mastspitzen, Galgen, Rippen und dem Kiel der Kapelle (y über Null) */
const ELM: [number, number, number][] = [
  ...MASTEN.map((m): [number, number, number] => m.b), [WAL.x, 7.6, 22.5], [WAL.x - 6, 4.6, 31.4], [12, 7.2, 12], [21.4, 6.8, 12], [18, 4.6, 41.5], [18, 4.6, 50.5], [10.5, 5.2, 30.5], [70.5, 6.9, 17], [89.6, 3.9, 45.4],
];
const LEUCHTEN: [number, number, number][] = [[46, 71.5, 6], [68.5, 74.5, 5], [22, 78, 5], [9.6, 73, 6], [72, 49.4, 4.5], [27, 31, 4.5], [47, 50.5, 4], [81, 24, 5], [46.5, 22, 5], [36, 21, 4.5], [89, 29, 4.5], [57, 32.8, 5], [90, 49, 4.5], [70, 32.4, 5]];

// ---------------------------------------------------------------- Kulisse (walstatt-kulisse.ts) und was davon Schatten wirft

const stangen = (): FanalRod[] => [
  ...walschatten(), ...MASTEN.flatMap(mastschatten), ...gerippe(SCHIFF_C),
  ...PRANGER.map(([x, z]): FanalRod => ({ a: [x, 0, z], b: [x, 3.4, z], r: 0.26 })),
];

/** Seenebel: dünn überm Sand, dichter am Wasser; auf dem Turmfels und unter Dächern fast keiner */
function dunst(x: number, z: number): [number, number] {
  const c = zelle(Math.floor(x), Math.floor(z));
  if ('ijJhwgo'.includes(c)) return [0.1, 0.3];
  const meer = Math.max(0, 1 - z / 9),
    priel = Math.max(0, 1 - abstand(PRIEL, x, z) / 6);
  return [Math.min(1, 0.26 + 0.2 * feld(x, z, 9) + 0.45 * meer + 0.3 * priel), 0.55];
}

/** Raben: auf Felsen, Pfählen, Palisaden und Rippen */
const RABEN: [number, number, number][] = [
  [24.5, 1.05, 60.5], [41.5, 1.05, 72.5], [66.5, 1.05, 67.5], [27.5, 2.2, 3.5], [12.5, 2.2, 3.5], [25.5, 2.2, 7.5], [24.5, 2.2, 18.5], [8.5, 2.2, 18.5], [46.5, 1.05, 36.5], [58.5, 1.05, 38.5], [75.5, 1.05, 44.5], [32.5, 0.75, 64.5], [39.5, 0.75, 66.5], [35.9, 0.9, 13.5], [90.5, 1.05, 22.5],
  [6.5, 1, 42.5],
];

export const WALSTATT: ArenaDef = {
  id: 'walstatt',
  name: 'DIE WALSTATT',
  where: 'AUF DER WALSTATT',
  fein: true,
  unlockWave: UNLOCK_WAVE,
  cells: CELLS,
  map: karte.map((r) => r.join('')),
  heights: Array.from({ length: H }, (_, z) => Array.from({ length: W }, (_, x) => hoehe[z * W + x]).join('')),
  lintelTex: T.WA_SIMS,
  rimTex: T.WA_KANTE,
  bankTex: T.WA_KIES0,
  capTex: T.WA_PLATTE0,
  glowReach: 3,
  flanks: true,
  stacked: true,
  lightReach: 24,
  lightBudget: 38,
  // am Spülsaum im Süden: links vorn der Schädel, weit hinten der Turm
  start: { x: 45, z: 79, yaw: -Math.PI / 2 },
  altar: { x: 54, z: 45 },
  tip: 'WEN DAS TOTENLICHT TRIFFT, DER ERSTARRT - AUCH DIE BRUT',
  tipCol: [0.9, 1, 0.66],
  spawnPath: 40,
  mix: { wraith: 1.2, toad: 1.3, skull: 1.15, bloater: 1.2, alb: 1.2 },
  musicKey: -3,
  boss: 'DER SALZFÜRST',
  bossKind: 'salt',
  fanal: { x: TURM.x, y: TURM.lampe, z: TURM.z, period: 16, half: 0.115, reach: 92, col: TOTENLICHT, rods: stangen, haze: dunst },
  mirrors: [{ y: 0, x0: 2, z0: 18, x1: 94, z1: 82, k: 0.9, sky: true }],
  wet: (x, z) => '.,g'.includes(zelle(Math.floor(x), Math.floor(z))) && ecken(Math.floor(x), Math.floor(z)) === 15,
  theme: {
    fog: [0.022, 0.045, 0.052],
    fogDensity: 0.015,
    ambient: [0.25, 0.29, 0.32],
    moonDir: [-0.34, 0.74, -0.42],
    moonCol: [0.44, 0.52, 0.56],
    glow: [0.1, 0.6, 0.55],
    mist: { a: [0.1, 0.17, 0.18], b: [0.2, 0.26, 0.2], k: 0.07 },
    sky: {
      top: [0.006, 0.013, 0.022],
      horizon: [0.07, 0.15, 0.16],
      auroraA: [0.07, 0.34, 0.33],
      auroraB: [0.2, 0.36, 0.22],
      moon: [0.86, 0.9, 0.78],
      moonDark: [0.5, 0.56, 0.5],
      halo: [0.26, 0.36, 0.32],
      ridge: [0.012, 0.024, 0.028],
    },
    storm: { cover: 0.3, flash: 0, dir: 0 },
  },
  lights: lichter,
  props: (a) => kulisse(a, { zelle, nass: (x, z) => !!nass[z * (W + 1) + x], masten: MASTEN, lampen: LAMPEN, elm: ELM, pranger: PRANGER }),
  ravens: RABEN,
  bodies: (_a, emit) => {
    leviathan(emit);
    for (const s of [SCHIFF_A, SCHIFF_B, SCHIFF_D]) rumpf(s, emit);
    gerippe(SCHIFF_C, emit);
    for (const m of MASTEN) mast(m, emit);
    dach(4, 26, 17, 35, 3, 5.2, 'x', emit);
    dach(3, 40, 10, 54, 3, 4.8, 'z', emit);
    dach(67, 17, 74, 24, 4, 5.9, 'z', emit);
    kieldach(12, 9, 20, 15, 4, 2.3, emit);
    leuchtturm(emit);
    turmschild(Math.PI / 2, 0.36, 2.1, 1.2, T.WA_TURM_TOR, emit);
    for (const [w, h] of [[0.4, 4.6], [2.2, 5.6], [3.7, 3.6], [1.2, 8.2], [5.2, 6.6], [2.8, 9]]) turmschild(w, h, h + 1, 0.8, T.WA_TURM_SCHARTE, emit);
    for (const x of [6.5, 7.5, 10.5, 11.5, 14.5]) kessel(x, 28.5, 1, emit);
    for (const [x, z] of BOECKE) {
      const y = 0.5;
      for (const s of [-1, 1]) for (const d of [-1, 1]) mast({ a: [x + s * 1.5, y, z + 0.5 + d * 0.6], b: [x + s * 1.3, y + 3.7, z + 0.5 - d * 0.12], r: 0.15 }, emit);
      mast({ a: [x - 2.1, y + 3.5, z + 0.5], b: [x + 2.1, y + 3.5, z + 0.5], r: 0.17 }, emit);
    }
    for (const [x, z] of PRANGER) pranger(x, z, Math.atan2(45 - z, 54 - x), emit);
  },
};
