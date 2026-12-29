// Arena 10: der Weltenriss – ein Kloster im Schnee, unter dem die Hölle aufgebrochen ist.
import type { ArenaDef, FixedLight, LightDef, PropDef } from '../arena-def';
import { type CellType, type Seg, h2 } from '../arena';
import { SEAL_N, T } from '../../art/tiles/ids';
import { UNLOCK_WAVE } from '../data/waves';
import type { RGB } from '../../gfx/renderer';
import { AMBER, CYAN, GHOST, VIOLET, torch } from './common';

/**
 * Zwei Welten übereinander. Oben (Höhe 3) liegt ein Bergkloster in einem Winterabend, der nicht zu Ende geht: im Norden die
 * Ruine der Kirche, links und rechts Höfe, im Westen der Friedhof, im Osten ein toter Wald mit gefrorenem Teich. Dann ist
 * der Boden aufgerissen – und die Kirche mit ihm: durch ihre beiden Hälften steht die Sonne, und zwischen ihnen stürzt die
 * Glut hinab in den See. Unten (Höhe 0) ist die Hölle. Ihre beiden Hallen liegen unter dem Schnee der Höfe: im Westen das,
 * was unter dem Friedhof ist, im Osten die Schmelze, wo das Eis der Oberwelt hinabreicht. Genau dazwischen (Höhe 1,5) liegt
 * die Insel mit dem Siegel und dem Altar.
 *
 * Wege: von der Insel führt im Süden die große Treppe hinauf in den Schnee, im Norden steigen zwei Stege beiderseits des
 * Glutfalls zur Kirche, nach Westen und Osten geht es hinab ans Ufer. Aus jeder Halle führt vorn und hinten ein Graben
 * wieder nach oben. Wer in den See fällt, kommt an jedem Ufer heraus.
 *
 * Kartenzeichen:
 *   # w Klostermauer, hoch und niedrig   T t Türme, der zweite geborsten   J K G k Giebel, zum Riss hin abgebrochen
 *   H h l s Kirchenwand, immer weiter verfallen   e d Türen in der Schauseite   E Türen zu den Höfen
 *   . Schnee   m Kirchenboden   C c Säule, Stumpf   p Bank   A Hochaltar   v Glutspalte   = Bohlen darüber
 *   f Brüstung   q Grab   S Sockel   n Wurzelstock   i Eis des Teichs
 *   ^ V > < Treppen (steigen nach Norden, Süden, Osten, Westen)   x Steg   a Insel   B Altar   I Stele
 *   ~ Glutsee   O Ufer   P Pfeiler   , Halle unter dem Friedhof   u Glutloch darin   z Sarkophag   ; Schmelze   Y Eissäule
 */
const MAP = [
  '#wwwwwwwwwwwwwwwwwwwwwwwHHHHHHhhhllssssssssssllhhhHHHHHHwwwwwwwwwwwwwwwwwwwwwww#',
  '#.......................HmmmAAAmmmmmmvvvvvvmmmmmmAAAmmmH.......................#',
  '#.....n.................HmmmmmmmmmmmmvvvvvvmmmmmmmmmmmmH................n......#',
  '#.......................HmmmmCmmmmmmmvvvvvvmmmmmmmCmmmmH....................n..#',
  '#..n....................HmmmmmmmmmmmmvvvvvvmmmmmmmmmmmmH.......................#',
  '#..................S....Emmmmmmmmmmmm======mmmmmmmmmmmmE....S..................#',
  '#.......................EmmmmmmmmCmmm======mmmcmmmmmmmmE..................n....#',
  '#.......................HmppmmmmmmmmmvvvvvvmmmmmmmmmppmH.......................#',
  '#.......................hmmmmmmppmmmmvvvvvvmmmmmmmmmmmmh.......................#',
  'w.......................HmmmmCmmmmmmmvvvvvvmmmmmmmCmmmmH.......................w',
  'w.......................HmmmmmmmmmmmmvvvvvvmmmmmmmmmmmmH.......................w',
  'w.......................HmmmmmmmmmmmmvvvvvvmmmmmmmmmmmmH.......................w',
  'w.......................TTTTTeeeJJKK.vvvvvv.kkGGdddttttt.......................w',
  'w.......................TTTTTeeeJJKK.vvvvvv.kkGGdddttttt.......................w',
  'w....................................vvvvvv....................................w',
  'w..............f^^^^f................vvvvvv................f^^^^f..............w',
  '#..............f^^^^f................======................f^^^^f..............#',
  '#..............f^^^^f................======................f^^^^f..............#',
  '#..............f^^^^f................vvvvvv................f^^^^f..............#',
  '#..............f^^^^f................vvvvvv................f^^^^f..............#',
  '#............fff^^^^ff...............vvvvvv...............ff^^^^fff............#',
  '#............f,,,,,,,POOOOO...~^^^^~~~~~~~~~~^^^^~...OOOOOP;;;;;;;f............#',
  '#............f,,,,,,,,OOOOO~~~~^^^^~~~~~~~~~~^^^^~~~~OOOOO;;;;;;;;f.........n..#',
  '#............f,,,,,,,,OOOO~~~~~^^^^~~~~~~~~~~^^^^~~~~~OOOO;;;;;;;;f............#',
  'w............f,uu,,,,,OOO~~~~~~xxxx~~~~~~~~~~xxxx~~~~~~OOO;;;;;;;;f.....n......w',
  'w...q...q....f,uu,,,,,OOO~~~~~~xxxx~~~~~~~~~~xxxx~~~~~~OOO;;;;;;;;f............w',
  'w...q...q....f,,,,,,,POOOO~~~~~xxxx~~~~~~~~~~xxxx~~~~~OOOOP;;;;;;;f............w',
  'w............f,,,,,,,,OOOOO~~~~xxxx~~~~~~~~~~xxxx~~~~OOOOO;;;;;;;;f..........n.w',
  'w............f,,,P,,,,OOOOO~~~~xxxx~~~~~~~~~~xxxx~~~~OOOOO;;;;Y;;;f............w',
  'w............f,,,,,,,,OOOO~~~~~aaaaaaaaaaaaaaaaaa~~~~~OOOO;;;;;;;;f............w',
  'w............f,,,,,,,,OOO~~~~~~aaaaaaaaaaaaaaaaaa~~~~~~OOO;;;;;;;;f............w',
  'w...q...q....f,,,,,,,POOO~~~~~aaaIaaaaaaaaaaaaIaaa~~~~~OOOP;;;;;zzf....iiiiii..w',
  '#...q...q....f,,,,,,,,OOOO~~~~aaaaaaaaaaaaaaaaaaaa~~~~OOOO;;;;;;;;f....iiiiii..#',
  '#............fzz,,,,,,OOOO~~~~aaaaaaaaaaaaaaaaaaaa~~~~OOOO;;;;;;;;f....iiiiii..#',
  '#............f,,,,,,,,OOOOO>>>aaaaaaaaaaaaaaaaaaaa<<<OOOOO;;;;;;;;f....iiiiii..#',
  '#............f,,,,,,,,OOOOO>>>aaaaaaaaaBBaaaaaaaaa<<<OOOOO;;;;;;;;f....iiiiii..#',
  '#............f,,,,,,,,OOOOO>>>aaaaaaaaaBBaaaaaaaaa<<<OOOOO;;;;;;;;f....iiiiii..#',
  '#...q........fzz,,,,,,OOOOO>>>aaaaaaaaaaaaaaaaaaaa<<<OOOOO;;;;;;;;f....iiiiii..#',
  '#...q........f,,,,,,,,OOOO~~~~aaaaaaaaaaaaaaaaaaaa~~~~OOOO;;;;;;;;f....iiiiii..#',
  '#............f,,,,,,,POOOO~~~~aaaaaaaaaaaaaaaaaaaa~~~~OOOOP;;;;;;;f............#',
  '#............f,,,,,,,,OOOO~~~~aaaIaaaaaaaaaaaaIaaa~~~~OOOO;;;;;;zzf............#',
  '#............f,,,,,,,,OOO~~~~~~aaaaaaaaaaaaaaaaaa~~~~~~OOO;;;;;;;;f............#',
  'w.n..........f,,,P,,,,OOOO~~~~~~~aaaaaaaaaaaaaa~~~~~~~OOOO;;;;Y;;;f............w',
  'w........S...f,,,,,,,,OOOOO~~~~~~~~~~xxxxxx~~~~~~~~~~OOOOO;;;;;;;;f..........n.w',
  'w............f,,,,,,,POOOOO~~~~~~~~~~xxxxxx~~~~~~~~~~OOOOOP;;;;;;;f............w',
  'w............f,,,,uu,,OOOO~~~~~~~~~~~xxxxxx~~~~~~~~~~~OOOO;;;;;;;;f.....n......w',
  'w............f,,,,uu,,OOO~~~~~~~~~~~~xxxxxx~~~~~~~~~~~~OOO;;;;;;;;f............w',
  'w............f,,,,,,,,OOOO~~~~~~~~~~~VVVVVV~~~~~~~~~~~OOOO;;;;;;;;f........n...w',
  'w............f,,,,,,,,OOOOO~~~...~~~~VVVVVV~~~~~~~~~~OOOOO;;;;;;;;f............w',
  '#............f,,,,,,,POOOOO~~.....~~~VVVVVV~~~~....~~OOOOOP;;;;;;;f............#',
  '#............fffVVVVff....................................ffVVVVfff............#',
  '#..............fVVVVf.............S..........S.............fVVVVf..............#',
  '#..............fVVVVf......................................fVVVVf..............#',
  '#..............fVVVVf......................................fVVVVf..............#',
  '#..............fVVVVf...s..................................fVVVVf..............#',
  '#..............fVVVVf...l..................................fVVVVf..............#',
  '#..........S............l......................................................#',
  '#.......................clllls.................................................#',
  '#.............................................................q...q............#',
  '#.............................................................q...q............#',
  '#.................................................sllllc.......................#',
  '#......................................................l.......................#',
  '#...n..................................................l.......................#',
  '#......................................................s.................n.....#',
  '#........n.....................................................................#',
  '#...................................................................n..........#',
  '#..............................................................................#',
  '################################################################################',
];
const HEIGHTS = [
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<::::<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<::::<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<8888<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<8888<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<6666<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<6666<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<4444<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<4444<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<2222<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<2222<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<0000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<0000<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000<<<0::::0000000000::::0<<<0000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000088880000000000888800000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000066660000000000666600000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000066660000000000666600000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000066660000000000666600000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000066660000000000666600000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000066660000000000666600000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000066660000000000666600000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000066666666666666666600000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000066666666666666666600000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000666666666666666666660000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000666666666666666666660000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000666666666666666666660000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000024666666666666666666664200000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000024666666666666666666664200000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000024666666666666666666664200000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000024666666666666666666664200000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000666666666666666666660000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000666666666666666666660000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000666666666666666666660000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000066666666666666666600000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000000666666666666660000000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000000000066666600000000000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000000000066666600000000000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000000000066666600000000000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000000000066666600000000000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000000000066666600000000000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<0000000000000000<<<000088888800000000000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<000000000000000<<<<<000::::::0000<<<<000000000000000<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<0000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<0000<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<2222<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<2222<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<4444<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<4444<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<6666<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<6666<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<8888<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<8888<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<::::<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<::::<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
  '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
];
/** Mittelachse, Altar, Vorderkante der Kirche, Kanten des Abgrunds im Norden und Süden */
const C = 40,
  ALTAR = 36,
  FRONT = 14,
  NORD = 21,
  SUED = 50;
/** Die beiden Welten und die Insel dazwischen */
const UP = 3,
  MID = 1.5;

const at = (x: number, z: number): string => MAP[z]?.[x] ?? '#';
const high = (x: number, z: number): number => ((HEIGHTS[z]?.charCodeAt(x) ?? 60) - 48) * 0.25;

// ---------------------------------------------------------------- Böden

/** Wo oben Eis im Schnee liegt: Mitte und Halbmesser. Vor den Füßen, wo man beginnt – darin stehen Kirche und Sonne kopf –, auf der Terrasse, und der Teich im Wald */
const PONDS: [number, number, number, number][] = [
  [39.8, 54.7, 6.6, 2.3],
  [49.4, 57.6, 2.4, 1.2],
  [30.6, 17.6, 3.2, 1.6],
  [50.6, 17.2, 3.4, 1.5],
  [73.9, 35, 3.6, 4.6],
  [9, 9.4, 2.6, 1.7],
  [66.4, 9.8, 2.4, 1.6],
];
/** Schmelzwasser in der Osthalle und an ihrem Ufer */
const MELTS: [number, number, number, number][] = [
  [62.6, 25.4, 3, 2.2],
  [61, 36, 2.4, 3.4],
  [63.4, 45.6, 2.6, 1.7],
  [55.6, 33, 1.5, 3],
];
const inside = (list: [number, number, number, number][], x: number, z: number): boolean => list.some(([px, pz, rx, rz]) => ((x - px) / rx) ** 2 + ((z - pz) / rz) ** 2 < 1);
/** Welche Ecken einer Zelle erfüllen es? (ein Bit je Ecke: die Übergangskacheln sind so nummeriert) */
const corner = (test: (x: number, z: number) => boolean, x: number, z: number): number => (test(x, z) ? 1 : 0) | (test(x + 1, z) ? 2 : 0) | (test(x, z + 1) ? 4 : 0) | (test(x + 1, z + 1) ? 8 : 0);

/** Wo Blut im Schnee liegt: 0 = Spritzer, 1 = Lache, 2 = eine Schleifspur (läuft nach Süden) */
const BLOOD: Record<string, number> = {};
for (const [x, z, k] of [
  // jemand ist vom Friedhof zum Baum geschleift worden
  [6, 34, 1], [6, 35, 2], [6, 36, 2], [6, 37, 2], [6, 38, 2], [6, 39, 2], [6, 40, 0],
  // unter dem Galgen, am Richtrad, vor den Pfählen
  [10, 7, 1], [9, 8, 0], [66, 7, 1], [67, 8, 0], [27, 16, 1], [28, 17, 0],
  [73, 41, 1], [33, 54, 0], [46, 62, 1], [47, 62, 0], [55, 53, 1], [57, 55, 0],
]) BLOOD[x + ',' + z] = k;

/** Ausgetretene Wege durch den Schnee: von Punkt zu Punkt */
const WAYS: [number, number][][] = [
  [[C, 67], [C, 57.4]],
  [[8, 60], [20, 63], [31, 62.4], [C, 60.6], [48, 58.4], [58, 58.8], [70, 60.4]],
  [[11, 61.6], [10.4, 45], [11.2, 26], [10.6, 12], [23, 17.6], [36, 18]],
  [[69, 60], [69, 44], [68.4, 26], [69.2, 14], [57, 18.2], [43, 17.4]],
];
/** Liegt diese Ecke im Weg? */
const onWay = (x: number, z: number): boolean =>
  WAYS.some((w) =>
    w.slice(1).some(([bx, bz], i) => {
      const [ax, az] = w[i];
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
      return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) < 0.75 + h2(x, z) * 0.9;
    }),
  );
/** Gähnt an dieser Ecke der Abgrund? Dort taut es */
const abyss = (x: number, z: number): boolean => '~Ov'.includes(at(x, z)) || (high(x, z) < 2 && !',;PY'.includes(at(x, z)));
const brink = (x: number, z: number): boolean => abyss(x, z) || abyss(x - 1, z) || abyss(x, z - 1) || abyss(x - 1, z - 1);
const drift = (x: number, z: number): number => T.RS_SNOW0 + Math.floor(h2(x + 5, z + 11) * 8);
const snow = (x: number, z: number): number => {
  const ice = corner((X, Z) => inside(PONDS, X, Z), x, z);
  if (ice) return T.RS_POND0 + ice;
  const blood = BLOOD[x + ',' + z];
  if (blood !== undefined) return T.RS_BLOOD0 + blood;
  const thaw = corner(brink, x, z);
  if (thaw) return T.RS_THAW0 + thaw;
  const way = corner(onWay, x, z);
  if (way === 15) return T.RS_PATH0 + 15 + Math.floor(h2(x + 9, z + 4) * 3);
  return way ? T.RS_PATH0 + way : drift(x, z);
};
const marble = (x: number, z: number): number => (x === 36 || x === 43 ? T.RS_GRIME0 + ((x + z) % 3) : (h2(x, z) < 0.45 ? T.RS_MARBLE0 : T.KH_MARBLE) + ((x + z) & 1));
/** Die Insel: in der Mitte das Siegel, ringsum Platten – im Westen bereift, im Osten durchglüht */
const isle = (x: number, z: number): number => {
  const i = x - C + SEAL_N / 2,
    j = z - ALTAR + SEAL_N / 2;
  if (i >= 0 && j >= 0 && i < SEAL_N && j < SEAL_N) return T.RS_SEAL + j * SEAL_N + i;
  return (x < C ? T.RS_ISLE0 : T.RS_ISLE2) + (h2(x, z) < 0.5 ? 0 : 1);
};
const bones = (x: number, z: number): number => T.RS_FLOOR0 + Math.floor(h2(x + 7, z + 3) ** 1.6 * 3);
const slush = (x: number, z: number): number => T.RS_MELT0 + corner((X, Z) => inside(MELTS, X, Z), x, z);
/** Ringe zieht, wer unten im Schmelzwasser steht */
const wet = (x: number, z: number): boolean => x > 53 && z > NORD && z < SUED && inside(MELTS, x, z);

// ---------------------------------------------------------------- Mauern

const pick = (n: number, k: number) => (x: number, z: number): number => n + Math.floor(h2(x * 3 + k, z * 5 + k) * 4);
/** Die Klippe: unten Fels, durch den es glüht, darüber die Gräber, oben Erde und Schnee – im Osten steckt Eis darin */
const icy = (x: number, z: number): boolean => x > 52 && z > NORD - 2 && z < SUED + 1;
const CLIFF: Seg[] = [
  { y0: -1, y1: 1, tex: pick(T.RS_HELL0, 1) },
  { y0: 1, y1: 2, tex: (x, z) => (icy(x, z) ? (h2(x * 3, z * 7) < 0.4 ? T.ICE_BROOD : h2(x, z * 3) < 0.4 ? T.ICE_BROOD2 : T.ICE_STRATA) : pick(T.RS_DEAD0, 2)(x, z)) },
  { y0: 2, y1: UP, tex: (x, z) => (icy(x, z) ? T.RS_GLAC0 + ((x + z) & 1) : pick(T.RS_EARTH0, 3)(x, z)) },
];
/** Kante der Dächer über den Hallen: die Schneewechte des oberen Bodens */
const EAVES: Seg[] = [{ y0: 2.5, y1: UP, tex: CLIFF[2].tex }];

const low = (x: number, z: number): number => {
  const r = h2(x * 3 + 1, z * 5 + 2);
  return T.RS_WALL0 + (r < 0.5 ? 0 : r < 0.7 ? 1 : r < 0.88 ? 2 : 3);
};
/** Kirchenmauer von der Höhe h: außen Quader, oben der Bogenfries – innen das Schiff. `torn` = hier ist sie abgebrochen */
const church = (h: number, from = 0, torn = false): Seg[] => {
  const segs: Seg[] = [];
  for (let y = Math.floor(from); y < h; y++) {
    segs.push({
      y0: Math.max(y, from),
      y1: Math.min(h, y + 1),
      tex: (x, z, dx, dz) => {
        const nave = z === 0 || (x === 24 && dx === -1 && z < 12) || (x === 55 && dx === 1 && z < 12) || (z === 12 && dz === 1);
        if (nave && y < 3) return y === 0 ? T.RS_NAVE0 : T.RS_NAVE1;
        if (torn && (y === h - 1 || dx !== 0 || nave)) return y === h - 1 ? T.RS_TORN_TOP : T.RS_TORN;
        if (nave) return T.RS_NAVE2;
        return y === h - 1 ? T.RS_FRIES : dz !== 0 && (x === 24 || x === 28 || x === 51) ? T.RS_LISENE : y & 1 ? T.RS_FACE2 : T.RS_FACE;
      },
    });
  }
  return segs;
};
const tower = (h: number, torn = false): CellType => ({ solid: true, height: h, ceil: 0, segs: church(h, 0, torn), topTex: T.RS_CAP });
const block = (h: number, side: number, top?: CellType['topTex'], more: Partial<CellType> = {}): CellType => ({ solid: true, height: h, ceil: 0, segs: [{ y0: 0, y1: h, tex: side }], topTex: top, ...more });
const stairs = (dx: number, dz: number, more: Partial<CellType> = {}): CellType => ({ solid: false, height: 0, ceil: 0, floorTex: T.RS_STEP, riserTex: T.RS_RISER, stair: [dx, dz], ...more });
/** Halle unter dem Schnee: ihr Dach ist oben ein Stück vom Feld */
const hollow = (floorTex: CellType['floorTex'], ceilTex: CellType['ceilTex'], more: Partial<CellType> = {}): CellType => ({ solid: false, height: 0, ceil: 2.5, floorTex, ceilTex, over: UP, overTex: drift, lintel: EAVES, shade: -0.35, ...more });
const roots = (x: number, z: number): number => T.RS_UNDER0 + (h2(x * 5, z * 3) < 0.4 ? 0 : 1);
const door = (h: number): CellType => ({ solid: false, height: 0, ceil: 2, floorTex: T.RS_MARBLE0, ceilTex: T.KH_VAULT, over: h, overTex: T.RS_CAP, lintel: church(h, 2) });

const CELLS: Record<string, CellType> = {
  '#': { solid: true, height: 2, ceil: 0, segs: [{ y0: 0, y1: 1, tex: low }, { y0: 1, y1: 2, tex: T.RS_WALLTOP }], topTex: T.RS_CAP },
  w: block(1, T.RS_WALLTOP, T.RS_CAP),
  // ---- die Kirche
  T: tower(11),
  t: tower(7, true),
  J: tower(9),
  K: tower(7, true),
  G: tower(7),
  k: tower(5, true),
  H: tower(5),
  h: tower(3, true),
  l: tower(1, true),
  s: block(0.5, T.RS_SOCKEL, T.RS_CAP),
  e: door(8),
  d: door(6),
  E: door(5),
  C: { solid: true, height: 4, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.RS_COL }, { y0: 1, y1: 3, tex: T.RS_SHAFT }, { y0: 3, y1: 4, tex: T.RS_CAPITAL }], topTex: T.RS_CAP },
  c: { solid: true, height: 2, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.RS_COL }, { y0: 1, y1: 2, tex: T.RS_SHAFT }], topTex: T.RS_CAP },
  p: block(0.5, T.RS_PEW, T.RS_PEWTOP),
  A: block(0.5, T.RS_SHRINE, T.RS_SHRINETOP),
  m: { solid: false, height: 0, ceil: 0, floorTex: marble },
  v: { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true, riserTex: T.LAVAFALL },
  '=': { solid: false, height: 0, ceil: 0, floorTex: T.RS_PLANKS },
  // ---- im Schnee
  '.': { solid: false, height: 0, ceil: 0, floorTex: snow },
  i: { solid: false, height: 0, ceil: 0, floorTex: snow, ice: true },
  f: block(0.5, T.RS_BALU, T.RS_CAP),
  q: block(0.5, T.RS_GRAVE, (x, z) => (at(x, z - 1) === 'q' ? T.RS_EFFIGY2 : T.RS_EFFIGY)),
  S: block(0.5, T.RS_SOCKEL, T.RS_CAP),
  n: block(0.25, T.RS_CAP, T.RS_CAP),
  '^': stairs(0, -1),
  V: stairs(0, 1),
  // ---- dazwischen
  '>': stairs(1, 0),
  '<': stairs(-1, 0),
  x: { solid: false, height: 0, ceil: 0, floorTex: (x, z) => (h2(x + 2, z + 9) < 0.5 ? T.RS_ISLE0 : T.RS_ISLE2) + ((x + z) & 1) },
  a: { solid: false, height: 0, ceil: 0, floorTex: isle },
  I: block(1, T.RS_PIER0 + 1, T.KR_OBS),
  // ---- die Hölle
  '~': { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true },
  O: { solid: false, height: 0, ceil: 0, floorTex: (x, z) => (x < C ? bones(x, z) : slush(x, z)), shade: 0.55 },
  P: { solid: true, height: UP, ceil: 0, segs: [0, 1, 2].map((k) => ({ y0: k, y1: k + 1, tex: T.RS_PIER0 + k })), topTex: drift },
  Y: { solid: true, height: UP, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.ICE_BROOD }, { y0: 1, y1: 2, tex: T.ICE_WALL2 }, { y0: 2, y1: UP, tex: T.RS_GLAC1 }], topTex: drift },
  ',': hollow(bones, roots),
  u: hollow(T.LAVA, roots, { lava: true }),
  ';': hollow(slush, T.ICE_CEIL),
  z: block(0.5, T.SARC, T.SARCTOP, { roofTex: (x, z) => (x < C ? roots(x, z) : T.ICE_CEIL), roofY: 2.5, over: UP, overTex: drift, lintel: EAVES }),
};

// ---------------------------------------------------------------- Licht

const dim = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
/** Schein ohne eigenes Bild: Glut, Kerzen, Seelenlichter, die als Requisite dastehen */
const shine = (x: number, y: number, z: number, radius: number, col: RGB, k: number): LightDef => ({ x, y, z, radius, col: dim(col, k), sprite: '', sx: x, sy: 0, sz: z, phase: x * 1.7 + z });
const GLUT: RGB = [1, 0.4, 0.1];
const FROST: RGB = [0.3, 0.62, 1];

function lights(): LightDef[] {
  const L: LightDef[] = [];
  // Kristall über dem Altar
  L.push({ x: C, y: MID + 1.5, z: ALTAR, radius: 11, col: VIOLET, sprite: 'crystal', sx: C, sy: MID + 0.72, sz: ALTAR, phase: 0 });
  // Feuerschalen an den Ecken der Insel: im Westen brennen sie kalt
  for (const z of [30.4, 41.6]) L.push(shine(32.4, MID + 1.6, z, 7.5, CYAN, 0.95), shine(47.6, MID + 1.6, z, 7.5, GLUT, 1.15));
  // Titan: was ihm aus den Augen rinnt, scheint auf die Insel
  L.push(shine(C, 2.6, 27.6, 9, GLUT, 1));
  // Schauseite der Kirche: Glutfackeln am linken Portal, kalte am rechten
  L.push(torch(28.5, FRONT, 0, 1, 'o', UP + 1.2), torch(32.6, FRONT, 0, 1, 'o', UP + 1.2), torch(47.4, FRONT, 0, 1, 'c', UP + 1.2), torch(51.5, FRONT, 0, 1, 'c', UP + 1.2));
  // Kirche: Kerzen auf den Altären, Fackeln an den Seitenwänden
  L.push(shine(29.5, UP + 1.4, 2.6, 6.5, AMBER, 0.8), shine(50.5, UP + 1.4, 2.6, 6.5, GHOST, 0.85));
  L.push(torch(25, 8.5, 1, 0, 'o', UP + 1), torch(55, 8.5, -1, 0, 'c', UP + 1));
  // Südfeld: Feuerbecken an der großen Treppe, der Scheiterhaufen, Laternen am Weg
  L.push(shine(34.5, UP + 1.5, 51.5, 7.5, GLUT, 1.2), shine(45.5, UP + 1.5, 51.5, 7.5, GLUT, 1.2));
  L.push(shine(20.6, UP + 1.5, 60.4, 8, GLUT, 0.45), shine(59.4, UP + 1.5, 62.6, 6, CYAN, 0.8), shine(8.2, UP + 1.5, 59.4, 6, AMBER, 0.85), shine(72.2, UP + 1.5, 57.6, 6, CYAN, 0.8));
  // Friedhof: Seelenlichter
  L.push(shine(2.6, UP + 1.5, 29.4, 6, CYAN, 0.8), shine(11, UP + 1.5, 40.6, 6, CYAN, 0.8), shine(8.5, UP + 0.8, 26.9, 4, GHOST, 0.7));
  // toter Wald: ein Seelenlicht am Teich, das Eis selbst
  L.push(shine(69.4, UP + 1.5, 29.2, 6, CYAN, 0.8), shine(76.4, UP + 1.5, 41.4, 6, AMBER, 0.8), shine(73.8, UP + 0.4, 35, 6, FROST, 0.9));
  // die beiden Höfe: Galgen und Richtrad, je ein Feuer
  L.push(shine(14.4, UP + 1.5, 10.4, 8, GLUT, 0.42), shine(63.6, UP + 1.5, 13.4, 6, CYAN, 0.8), torch(24, 9.5, -1, 0, 'o', UP + 1.2), torch(56, 9.5, 1, 0, 'c', UP + 1.2));
  // Westhalle, unter dem Friedhof: Glut, Totenlichter und Pech
  L.push(torch(14, 28.5, 1, 0, 'g', 0.9), torch(14, 35.5, 1, 0, 'o', 0.9), torch(14, 43.5, 1, 0, 'g', 0.9));
  L.push(shine(16, 0.9, 25, 6, GLUT, 1), shine(19, 0.9, 46, 6, GLUT, 1), shine(18, 1.6, 35, 6, AMBER, 0.8));
  for (const z of [23.5, 35.5, 47]) L.push(shine(24.4, 1.2, z, 6, GLUT, 0.8));
  // Osthalle: das Eis leuchtet von innen
  L.push(torch(66, 24.5, -1, 0, 'c', 0.9), torch(66, 35.5, -1, 0, 'v', 0.9), torch(66, 45.5, -1, 0, 'c', 0.9));
  L.push(shine(64.6, 1, 28.6, 6, FROST, 1.15), shine(64.6, 1, 43.4, 6, FROST, 1.1), shine(60.6, 1.2, 36, 6.5, CYAN, 0.8));
  for (const z of [23.5, 35.5, 47]) L.push(shine(55.6, 1.2, z, 6, FROST, 0.8));
  // in den Gräben zwischen den Welten
  for (const [x, z] of [[18, 17], [62, 17], [18, 53.6], [62, 53.6]]) L.push(shine(x, 2.6, z, 6, x < C ? GLUT : FROST, 0.8));
  return L;
}

/** Festes Licht, beim Laden mit Schatten ausgerechnet: der Schein aus dem Riss auf allem, was über ihm steht */
function fixed(): FixedLight[] {
  const L: FixedLight[] = [];
  const spot = (x: number, y: number, z: number, dx: number, dy: number, dz: number, cone: number, radius: number, col: RGB, k: number): void => {
    const l = Math.hypot(dx, dy, dz);
    L.push({ x, y, z, radius, col: dim(col, k), dir: [dx / l, dy / l, dz / l], cone });
  };
  // die Schauseite glüht von unten, außen ist sie schon kalt – sonst wäre die Kirche nur ein Schattenriss vor der Sonne
  spot(33.4, UP + 0.2, 18.6, 0, 1, -0.75, 1.1, 14, GLUT, 1.9);
  spot(46.6, UP + 0.2, 18.6, 0, 1, -0.75, 1.1, 12, GLUT, 1.8);
  spot(26.4, UP + 0.2, 18.4, 0, 1, -0.7, 1.1, 17, [0.5, 0.3, 0.95], 0.95);
  spot(53.4, UP + 0.2, 18.2, 0, 1, -0.7, 1.1, 13, [0.24, 0.42, 1], 1.1);
  // die Glut im Spalt leuchtet die Wände des Schiffs hinauf
  for (const z of [4, 10]) spot(37.5, UP + 0.3, z, -1, 0.7, 0, 0.9, 14, GLUT, 0.8), spot(42.5, UP + 0.3, z, 1, 0.7, 0, 0.9, 14, GLUT, 0.8);
  // was von der Rosette blieb, wirft sein Bild auf die Terrasse
  spot(35, UP + 5, 14.8, -0.2, -1, 0.7, 0.7, 10, [0.8, 0.3, 1], 1.4);
  spot(45, UP + 4, 14.8, 0.2, -1, 0.7, 0.7, 10, [0.3, 0.7, 1], 1.4);
  // unter der Insel hervor glüht es die Klippen hinauf
  for (const x of [28, 34, 46, 52]) spot(x, 0.4, 46.6, 0, 0.7, 1, 1.1, 9, GLUT, 1.2);
  for (const x of [28.6, 51.4]) spot(x, 0.4, 24.4, 0, 0.7, -1, 1.1, 9, GLUT, 1.2);
  return L;
}

// ---------------------------------------------------------------- Kulisse

/** Richtungen für Bilder an der Wand (PropDef.face): wohin sie schauen */
const SOUTH: [number, number] = [1, 0],
  NORTH: [number, number] = [-1, 0],
  EAST: [number, number] = [0, -1],
  WEST: [number, number] = [0, 1];
/** Größe eines Sprites in Schritten: 32 Pixel sind einer */
const px = (n: number): number => n / 32;

function props(): PropDef[] {
  const P: PropDef[] = [];
  /** steht frei und dreht sich zur Kamera */
  const put = (sprite: string, x: number, y: number, z: number, w: number, more: Partial<PropDef> = {}): void => void P.push({ sprite, x, y, z, w: px(w), ...more });
  /** steht fest im Raum, an einer Wand */
  const wall = (sprite: string, x: number, y: number, z: number, w: number, face: [number, number], more: Partial<PropDef> = {}): void => void P.push({ sprite, x, y, z, w: px(w), face, ...more });
  const far = { far: true };
  const hang = { hang: true };
  /** Totenschädel mit Kerzen: hier brennt nur, was brennt */
  const candle = (phase: number): Partial<PropDef> => ({ frames: 3, rate: 8, phase, glow: 0.05, tint: [0.8, 0.8, 0.8] });
  const burn = (phase: number, frames = 4): Partial<PropDef> => ({ frames, rate: 8, phase, glow: 0.35 });
  /** Schwaden, Dampf, Tropfen: nur was aufsteigt oder fällt */
  const emit = (kind: PropDef['emit'], x: number, y: number, z: number, rate?: number): void => void P.push({ sprite: '', x, y, z, w: 1, emit: kind, rate, phase: x + z });

  // Weniger ist mehr: was hier steht, steht in Gruppen, und dazwischen liegt nur Schnee. In den Laufwegen steht nichts.

  // ---- die Kirche von außen: Turmhelm, Fenster, die beiden Hälften der Rosette – die rechte ist mit ihrer Mauer abgesackt
  put('rs_helm', 26.5, UP + 10.9, 13, 168, far);
  wall('rs_rosel', 34.6, UP + 3.3, FRONT + 0.04, 74, SOUTH, { ...far, glow: 0.3 });
  wall('rs_roser', 45.4, UP + 1.9, FRONT + 0.04, 74, SOUTH, { ...far, glow: 0.3 });
  wall('rs_lanz0', 25.6, UP + 4.4, FRONT + 0.03, 40, SOUTH, { ...far, glow: 0.2 });
  wall('rs_lanz2', 27.6, UP + 4.4, FRONT + 0.03, 40, SOUTH, { ...far, glow: 0.2 });
  wall('kh_glocke', 26.5, UP + 7.4, FRONT + 0.03, 84, SOUTH, { ...far, glow: 0.12 });
  wall('rs_lanz1', 53.6, UP + 3.4, FRONT + 0.03, 40, SOUTH, { ...far, glow: 0.2 });
  put('rs_fiale', 24.4, UP + 10.9, 13.7, 26, far);
  put('rs_fiale', 28.6, UP + 10.9, 13.7, 26, far);
  put('rs_fiale', 33, UP + 8.9, 13, 26, far);
  put('rs_opfer1', 52.4, UP + 6.9, 13, 56, far);
  put('rs_opfer0', 54.4, UP + 6.9, 13, 56, far);
  put('rs_kaefig', 32.6, UP + 6, 14.7, 34, { ...hang, ...far });
  wall('kr_banner', 28.9, UP + 4.4, FRONT + 0.04, 40, SOUTH, { ...hang, ...far, frames: 4, rate: 3, wind: true });
  wall('kr_banner', 51.1, UP + 4.4, FRONT + 0.04, 40, SOUTH, { ...hang, ...far, frames: 4, rate: 3, phase: 2, wind: true });

  // ---- Terrasse: die Glocke, wo sie aufschlug, und einer, der nicht weiterkam
  put('rs_glocke', 54.6, UP, 16.4, 88);
  put('rs_opfer0', 26.4, UP, 15.6, 48);
  put('rs_leiche1', 28.2, UP, 17.2, 70);

  // ---- im Schiff: erfroren im Gebet, der Schädel auf dem einen Altar, der König auf dem andern
  put('rs_riese', 29.5, UP + 0.5, 1.5, 84, far);
  put('bh_lichtb', 28.3, UP + 0.5, 1.7, 44, candle(0));
  put('rs_koenig0', 50.5, UP + 0.5, 1.5, 80, far);
  put('kr_lichter', 51.6, UP + 0.5, 1.7, 28, burn(1));
  put('rs_beter0', 29.6, UP, 5.2, 42);
  put('rs_beter2', 31.4, UP, 4.4, 42);
  put('rs_beter1', 49.4, UP, 5, 42);
  put('rs_leiche0', 34.4, UP, 9.6, 70);
  for (const [z, k] of [[2.6, 0], [10.4, 1]]) {
    wall('rs_lanz' + k, 25.03, UP + 1.4, z, 36, EAST, { glow: 0.2 });
    wall('rs_lanz' + (k + 1), 54.97, UP + 1.4, z, 36, WEST, { glow: 0.2 });
  }

  // ---- Nordwesthof: der Galgen und sein Feuer
  put('rs_galgen', 9.4, UP, 6.6, 132, { frames: 4, rate: 2.2, ...far });
  put('rs_scheiter', 14.4, UP, 10.2, 70, { ...burn(0, 3), ...far });
  put('rs_engel', 19.5, UP + 0.5, 5.5, 66, far);
  put('rs_beter1', 11.8, UP, 8.4, 42);
  put('rs_fichte2', 3.5, UP + 0.1, 4.5, 116, far);
  put('rs_fichte0', 6.5, UP + 0.1, 2.5, 104, far);

  // ---- Nordosthof: das Richtrad und das Gerippe eines großen Tiers
  put('rs_rad', 66.4, UP, 6.2, 100, far);
  put('rs_koenig0', 60.5, UP + 0.5, 5.5, 68, far);
  put('rs_rippe', 70.2, UP, 12.4, 84, far);
  put('rs_rippe', 71.5, UP, 11.6, 68, far);
  put('rs_seele', 63.6, UP, 13.4, 30, burn(0, 3));
  put('rs_fichte1', 76.5, UP + 0.1, 3.5, 116, far);
  put('rs_fichte2', 72.5, UP + 0.1, 2.5, 104, far);
  put('rs_fichte0', 74.5, UP + 0.1, 6.5, 110, far);

  // ---- der Friedhof: zwei Reihen Gräber, dahinter der Baum
  for (let z = NORD; z < 62; z++) for (let x = 1; x < 78; x++) if (at(x, z) === 'q' && at(x, z - 1) !== 'q') put('rs_grab' + ((x * 3 + z) % 5), x + 0.5, UP, z - 0.1, [30, 26, 28, 26, 24][(x * 3 + z) % 5]);
  put('rs_baum0', 2.5, UP + 0.1, 42.5, 140, far);
  put('rs_engel', 9.5, UP + 0.5, 43.5, 66, far);
  put('rs_haende0', 8.6, UP, 28.4, 40);
  put('rs_haende1', 4.4, UP, 35, 40);
  put('rs_leiche0', 6.4, UP, 41.2, 66);
  put('rs_seele', 2.6, UP, 29.4, 30, burn(1, 3));
  put('rs_seele', 11, UP, 40.6, 30, burn(2, 3));
  put('bh_lichtc', 8.5, UP + 0.5, 26.6, 40, candle(2));

  // ---- der tote Wald: ein paar Fichten um den Teich, aus dem etwas Großes nicht herauskam
  for (let z = NORD; z < 67; z++) for (let x = 1; x < 79; x++) if (at(x, z) === 'n' && x !== 2) put('rs_fichte' + ((x + z) % 3), x + 0.5, UP + 0.1, z + 0.5, 106 + ((x * 7 + z) % 4) * 7, far);
  put('rippen', 74, UP, 34.6, 84, far);
  put('rs_haende0', 72.2, UP, 36.8, 42);
  put('stalag1', 71.4, UP, 32.2, 26);
  put('stalag0', 76.6, UP, 38.2, 24);
  put('rs_seele', 69.4, UP, 29.2, 30, burn(0, 3));
  put('rs_laterne', 76.4, UP, 41.4, 30, burn(2, 3));
  put('rs_leiche1', 73.6, UP, 41.4, 70);
  emit('mist', 73.6, UP, 33.4);
  emit('mist', 74.4, UP, 37);

  // ---- Südfeld: der Pilgerzug, der bis an den Rand kam und dort auf die Knie fiel
  for (const [x, z, k] of [[33.9, 53.3, 0], [45.2, 54, 1], [31.8, 55.8, 2], [47.8, 56, 0]]) put('rs_beter' + k, x, UP, z, 42);
  put('kr_becken', 34.5, UP + 0.5, 51.5, 56, burn(0));
  put('kr_becken', 45.5, UP + 0.5, 51.5, 56, burn(2));
  put('rs_scheiter', 20.6, UP, 60.2, 74, { ...burn(1, 3), ...far });
  put('rs_kreuz0', 11.5, UP + 0.5, 56.5, 62, far);
  put('rs_laterne', 8.2, UP, 59.4, 30, burn(1, 3));
  put('rs_seele', 59.4, UP, 62.6, 30, burn(2, 3));
  put('rs_seele', 72.2, UP, 57.6, 30, burn(0, 3));
  put('rs_kreuz1', 64.4, UP, 57, 60, far);
  // drei Pfähle am Ostrand des Feldes, weithin zu sehen
  for (const [x, z, k] of [[55.4, 52.4, 0], [57.4, 54.2, 1], [55.8, 56.4, 1]]) put('rs_opfer' + k, x, UP, z, 48, far);
  put('rs_leiche1', 46.4, UP, 62.6, 70);

  // ---- hinter der Mauer geht der Wald weiter
  for (let i = 0; i < 24; i++) {
    const z = 1 + i * 2.8;
    put('rs_fichte' + (i % 3), -0.8 - h2(i * 3 + 1, i * 7 + 2) * 3, UP - 0.6, z, 122 + h2(i, 7) * 50, far);
    put('rs_fichte' + ((i + 1) % 3), 80.8 + h2(i, 5) * 3, UP - 0.6, z + 0.9, 122 + h2(i, 9) * 50, far);
    put('rs_fichte' + ((i * 2) % 3), 2 + i * 3.3, UP - 0.6, 69 + h2(i, 3) * 2, 122 + h2(i, 4) * 44, far);
  }

  // ---- der Titan: er steigt unter dem Glutfall aus dem See und hat die Insel schon gepackt
  put('rs_haupt', C, -0.75, 25.6, 256, { frames: 2, rate: 1.6, glow: 0.1, ...far });
  put('rs_pranke', 36, MID - 1.7, 28.8, 82, far);
  P.push({ sprite: 'rs_pranke', x: 44, y: MID - 1.7, z: 28.8, w: -px(82), h: px(82) * (110 / 132), far: true });
  for (let k = 0; k < 4; k++) put('kr_gischt', 37.9 + k * 1.4, -0.2, 21.6, 60, burn(k));

  // ---- die Insel: Wächter auf den Stelen, Feuer und Frost an den Ecken, sonst freier Boden
  for (const z of [31.5, 40.5]) {
    put('rs_waechter', 33.5, MID + 1, z, 48, far);
    put('kr_waechter', 46.5, MID + 1, z, 48, far);
  }
  for (const z of [30.4, 41.6]) {
    put('kr_kalt', 32.4, MID, z, 38, burn(z));
    put('kr_schale', 47.6, MID, z, 38, burn(z + 1));
  }
  put('bh_lichtc', 38.5, MID, 34.2, 38, candle(0));
  put('rs_leiche0', 34.6, MID, 38.6, 62);

  // ---- der Glutsee: was darin steckt und wieder herauswill
  for (const [x, z, w] of [[28, 44.6, 92], [52.4, 25.6, 84], [50.8, 46.4, 76]]) put('hrippe', x, -0.4, z, w, far);
  for (const [x, z] of [[27.6, 25.8], [35.8, 23.4], [51.4, 32], [33.6, 45.8], [45.6, 45.2], [28.4, 39.6]]) put('hhand', x, -0.22, z, 24, { frames: 2, rate: 1.6, phase: x * z });
  put('hschaedel', 53, -0.8, 40.6, 96, { ...far, glow: 0.1 });
  for (const [x, z] of [[27.6, 23.6], [52.2, 23.8], [28.4, 32.6], [51.6, 38.8], [34.8, 46.6], [46.8, 46.8], [C, 27.8]]) emit('fume', x, 0, z);

  // ---- die Klippen: Särge, die herausgebrochen sind, Wurzeln, Eis
  for (const [x, k] of [[24.4, 0], [28, 1], [35.2, 0], [52, 1], [54.6, 0]]) wall('rs_sarg' + k, x, 0.8 + (x % 1) * 0.4, SUED - 0.03, 54, NORTH);
  for (const x of [25.8, 34.6, 45, 53.2]) wall(x > C ? 'rs_zapfen' + (Math.floor(x) & 1) : 'rs_wurzel' + (Math.floor(x) & 1), x, UP + 0.03, SUED - 0.05, 60, NORTH, hang);
  for (const [x, k] of [[24.6, 1], [55, 0]]) wall('rs_sarg' + k, x, 0.9, NORD + 0.03, 54, SOUTH);
  for (const x of [23.6, 36, 44, 53.4]) wall(x > C ? 'rs_zapfen' + (Math.floor(x) & 1) : 'rs_wurzel' + (Math.floor(x) & 1), x, UP + 0.03, NORD + 0.05, 58, SOUTH, hang);
  // über die Dächer der Hallen hinab: im Westen Wurzeln und Eis, das schon schmilzt, im Osten nur Eis
  for (let k = 0; k < 7; k++) {
    const z = 23.5 + k * 4;
    wall(k & 1 ? 'rs_zapfen2' : 'rs_wurzel' + ((k >> 1) & 1), 22.03, UP + 0.02, z, 62, EAST, hang);
    wall('rs_zapfen' + (k & 1), 57.97, UP + 0.02, z, 66, WEST, hang);
  }

  // ---- unter dem Friedhof: Särge in der Wand, Gehenkte an Haken, ein Kessel
  for (const [z, k] of [[26.5, 1], [31, 0], [40.5, 0], [47.6, 1]]) wall('rs_sarg' + k, 14.03, 0.95, z, 54, EAST);
  for (const [x, z, k] of [[19.4, 23.6, 0], [15.6, 30.4, 1], [19.6, 38.4, 0], [16, 47, 1]]) put('rs_wurzel' + k, x, 2.5, z, 60, hang);
  for (const [x, z, k] of [[18.6, 31, 0], [16.4, 40.6, 1]]) put('bh_haken' + k, x, 2.48, z, 36, hang);
  put('kr_ampel', 18, 2.5, 35, 26, { ...hang, ...burn(0) });
  put('bh_kessel', 19, -0.1, 46, 78, { frames: 4, rate: 8 });
  put('hhand', 16, -0.2, 25, 22, { frames: 2, rate: 1.5 });
  put('bh_pyramide', 20.2, 0, 41.2, 66, candle(1));
  put('bh_haufen0', 14.9, 0, 22.4, 48);
  // am Westufer
  put('bh_haufen1', 23, 0, 28.6, 48);
  put('hgerippe', 23.4, 0, 43, 26);
  emit('fume', 16, 0, 25);
  emit('fume', 19, 0, 46.2);

  // ---- die Schmelze: im Eis steht, was die Kälte vor den Mönchen geholt hat
  for (const [x, z, k] of [[65.3, 28.4, 0], [65.3, 43.4, 1], [59, 41, 0]]) put('rs_block' + k, x, 0, z, 54, { glow: 0.12 });
  for (const [x, z, k] of [[60.4, 23.6, 1], [63.8, 30.4, 0], [60, 38.6, 0]]) put('rs_zapfen' + k, x, 2.52, z, 58, hang);
  for (const [x, z, k] of [[64.8, 22.4, 0], [59, 29.4, 1], [65, 36.6, 0]]) put('stalag' + k, x, 0, z, 28);
  put('rs_beter0', 61.4, 0, 33.4, 40);
  put('rs_kaefig', 64.6, 2.48, 46.4, 28, hang);
  put('kr_kalt', 60.6, 0, 36, 36, burn(0));
  // am Ostufer
  put('stalag1', 56.4, 0, 27.4, 28);
  put('rs_leiche1', 56, 0, 41.4, 64);
  for (const [x, z] of [[62.4, 25], [61, 35.4], [63.4, 45.2], [60.4, 37.6]]) emit('drip', x, 2.4, z, 0.6);
  for (const [x, z] of [[62, 31], [55.6, 34]]) emit('mist', x, 0, z);

  // ---- Liegefiguren auf den Sarkophagen
  for (let z = NORD; z < SUED; z++) for (let x = 14; x < 66; x++) if (at(x, z) === 'z' && at(x - 1, z) !== 'z') wall('kr_liegend', x + 1, 0.5, z + 0.5, 62, SOUTH);

  // ---- in den Gräben, die hinaufführen: Wurzeln im Westen, Eis im Osten
  for (const z of [18, 52.6]) {
    wall('rs_wurzel0', 16.03, UP + 0.02, z, 58, EAST, hang);
    wall('rs_zapfen1', 63.97, UP + 0.02, z, 58, WEST, hang);
  }
  return P;
}

/** Wo Raben sitzen: auf dem Galgen, am Richtrad, auf Gräbern, Brüstungen, Mauern */
const RAVENS: [number, number, number][] = [
  [8.4, UP + 5.4, 6.6], [66.4, UP + 4.75, 6.2], [13.5, UP + 0.5, 28.5], [13.5, UP + 0.5, 43.5], [66.5, UP + 0.5, 26.5], [66.5, UP + 0.5, 42.5],
  [37.5, UP + 0.5, 0.5], [41.5, UP + 0.5, 0.5], [4.5, UP + 0.5, 31.6], [15.5, UP + 0.5, 50.5], [64.5, UP + 0.5, 50.5], [28.5, UP + 1, 57.5], [53.5, UP + 1, 60.5], [0.6, UP + 1, 12.5], [79.4, UP + 1, 28.5], [62.5, UP + 0.5, 59.2],
];
/** Glutechsen am Ufer */
const NEWTS: [number, number][] = [[23.5, 24.5], [23.5, 36.5], [24.5, 47.5], [56.5, 30.5], [55.5, 45.5], [31.5, 35.4], [48.5, 37.6], [18.5, 27.5]];

/** Zur Sonne: sie steht tief im Norden, ein wenig nach Osten versetzt */
const SUN = ((): RGB => {
  const l = Math.hypot(0.1, 0.44, 1);
  return [0.1 / l, 0.44 / l, -1 / l];
})();

export const RISS: ArenaDef = {
  id: 'riss',
  name: 'DER WELTENRISS',
  where: 'IM WELTENRISS',
  unlockWave: UNLOCK_WAVE,
  cells: CELLS,
  map: MAP,
  heights: HEIGHTS,
  cliff: CLIFF,
  // (rimTex heißt hier: an dieser Kante zeigt sich die Klippe)
  rimTex: T.RS_HELL0,
  capTex: T.RS_CAP,
  flanks: true,
  stacked: true,
  // am Südrand des Feldes: über Eis und Treppe hinweg geht der Blick zur Insel, zum Glutfall und zur Sonne zwischen den Kirchenhälften
  start: { x: C, z: 59.6, yaw: -Math.PI / 2 },
  altar: { x: C, z: ALTAR },
  spawnPath: 38,
  lightBudget: 40,
  lightReach: 32,
  glowReach: 4.2,
  flare: 0.75,
  musicKey: -2,
  boss: 'DER FIRNFÜRST',
  bossKind: 'frost',
  rival: { name: 'DER GLUTFÜRST', kind: 'ash' },
  snow: true,
  snowline: 1.4,
  scenery: 'riss',
  magma: true,
  sun: { dir: SUN, col: [1.12, 0.65, 0.235], top: 13 },
  wet,
  ravens: RAVENS,
  newts: NEWTS,
  mirrors: [
    { y: UP, x0: 0, z0: SUED, x1: 80, z1: 68, k: 0.95, sky: true, deep: true },
    { y: UP, x0: 0, z0: 0, x1: 80, z1: NORD, k: 0.95, sky: true, deep: true },
    { y: UP, x0: 66, z0: NORD - 2, x1: 80, z1: SUED + 2, k: 0.95, sky: true, deep: true },
    { y: 0, x0: 52, z0: NORD - 1, x1: 66, z1: SUED + 1, k: 0.95, sky: true },
  ],
  theme: {
    fog: [0.15, 0.085, 0.115],
    fogDensity: 0.0155,
    ambient: [0.115, 0.1, 0.165],
    // kaltes Himmelslicht von Süden: sonst stünde alles, was man von vorn sieht, schwarz im Gegenlicht
    moonDir: [0.22, 0.72, 0.66],
    moonCol: [0.085, 0.1, 0.2],
    glow: [0.8, 0.28, 0.065],
    sky: {
      top: [0.05, 0.04, 0.13],
      horizon: [0.42, 0.2, 0.3],
      auroraA: [1.0, 0.5, 0.16],
      auroraB: [1.0, 0.5, 0.26],
      moon: [1.0, 0.93, 0.7],
      moonDark: [1.0, 0.5, 0.16],
      halo: [0.5, 0.26, 0.08],
      ridge: [0.72, 0.5, 0.56],
      peaks: 1,
      dusk: 1,
    },
  },
  lights,
  fixed,
  props,
};
