// Arena 7: die Hölle.
import { UNLOCK_WAVE } from '../data/waves';
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { ArenaDef, LightDef, PropDef, StringDef } from '../arena-def';
import { type CellType, LAVA_DEPTH, type Seg, h2 } from '../arena';
import { basalt, body, type Form, felsbrocken, feuerschale, haufen, splitter, titanenhand } from '../formen';
import { VIOLET, mirror, torch } from './common';

// ---------------------------------------------------------------- Arena 7: Die Hölle

/** Die Kraterwand ragt fünf Einheiten auf; Baldachine sind zwei hoch (samt Dachstein 3,5), Hallen drei */
const HELL_H = 5;
const BALD_H = 2;
const BALD_TOP = 3.5;
const PFUHL_H = 3;
/** Obsidiannadeln: Landmarken, die man von überall sieht */
const NADEL_H = 11;
/** Höllenfeuer: Schalen, Glutfälle, Fackeln */
export const HELLFIRE: RGB = [1.0, 0.38, 0.08];
/** Seelenlicht: unter jedem Dach hängt eine Laterne – kaltes Licht heißt Schutz vor dem Funkensturm */
const SOUL_LIGHT: RGB = [0.46, 0.9, 1.0];

/** Fahles Licht wie von altem Knochen; Schwefel; Stahl kurz vor dem Schmelzen */
const KNOCHENLICHT: RGB = [0.8, 0.74, 0.62];
const SCHWEFELLICHT: RGB = [1.0, 0.74, 0.32];
const STAHLLICHT: RGB = [1.0, 0.76, 0.42];
/** An diesen Kratern und Gruben ist Schwefel ausgeblüht (Westhälfte; im Osten gespiegelt) */
const SCHWEFEL: [number, number][] = [[16.2, 37.8], [22.9, 30.3], [22.9, 49.4], [16.7, 52.4], [40.1, 72.6], [20.9, 75.4], [26.5, 67.4], [10.9, 83.5], [6.7, 63.9], [42.5, 83.6]];
/** Schmiede: Ambosse, und die halb geschmiedeten Seelen, die an Ketten darüber hängen */
const AMBOSSE: [number, number][] = [[6.5, 28.5], [7.5, 36.4], [6.5, 51.5], [10.5, 47.6]];
const GEHAENGTE: [number, number][] = [[7.6, 29.3], [2.6, 35.4], [7.4, 47.9], [10.9, 55.4]];

/**
 * Die Hölle: ein Krater voller Glut unter einer schwarzen Sonne – spiegelgleich zu beiden Seiten
 * der Mittelachse und die größte aller Arenen. Im Süden das Höllentor mit seiner Torhalle; davor
 * das Knochenfeld, über dessen Weg sich die Rippen eines Titanen wölben. In der Mitte liegt der
 * Glutsee, darin die Insel mit der Stufenpyramide: auf ihrer Spitze steht der Altar. Drei Stege
 * führen hinüber – von Süden, Westen und Osten –, zwei weitere von der Insel nach Norden zu den
 * Treppen der Terrassen. Im Westen die Seelenschmiede, im Osten der Kerker: zwei Pfeilerhallen im
 * Fels, durch die je ein Glutfall stürzt. Im Norden steigen zwei Terrassen den Kraterrand hinauf:
 * oben speisen Glutfälle eine Rinne, die in den Kessel mündet – von dort stürzt die Glut über zwei
 * Wehre in den See. Hinter der Brüstung der oberen Terrasse liegt das Feuermeer – und daraus krallen
 * sich die Hände eines zweiten Titanen herauf: das Wahrzeichen, zu beiden Seiten der schwarzen Sonne.
 *
 * Jeder Ort hat sein eigenes Gesicht: die Terrassen sind die Richtstätte (Galgen, Räder, Kreuze;
 * Pfeiler aus Wirbeln), die Schmiede Eisen und Schlacke, der Kerker kalter Stein mit Foltergerät, um
 * die Pyramide stehen Schädelgerüste, im Knochenfeld liegt, was vom toten Titanen blieb. Farbe tragen
 * Knochen, Schwarz, Schwefel und Seelenblau; rot ist nur, was brennt.
 *
 * Unter freiem Himmel treibt Funkenflug – und immer wieder zieht der Funkensturm auf: dann regnet
 * es Glutbrocken, und wer kein Dach über sich hat, fängt Feuer. Schutz bieten die Hallen, die
 * Arkaden und die Baldachine, unter denen die Seelenlaternen brennen. Hier steht nur die
 * Westhälfte; die Osthälfte ist ihr Spiegelbild.
 *
 * Kartenzeichen:
 *   # Kraterwand     F Glutfall       f Glutfall in der Halle     G Höllentor      X Obsidiannadel
 *   Z Zinne          _ Bordstein      P Pfeiler eines Baldachins  Q Pfeiler der Hallen
 *   O Obelisk        S Sarkophag (C in den Hallen)    K Knochenhaufen             M Felsbrocken    R Basaltsäulen im See
 *   Y Feuerschale    B Altar
 *   . Asche          k Knochenfeld    p Pflaster der Terrassen    t Stufen der Pyramide   : Runenring
 *   ~ Glut           V Glutwehr       % Glut in der Halle         = Steg           + Steg in der Halle
 *   , Baldachin, Arkade (im Tal)      g dasselbe auf den Terrassen     h Halle     T Torhalle
 *   ^ Treppe, steigt nach Norden      s ... nach Süden            > ... nach Osten (gespiegelt: <)
 */
const HELL_MAP = mirror([
  '############Z__Z__Z__Z__Z__Z__Z__Z__Z__Z__Z__Z__Z__Z',
  '#pppppppppppppppppPggPppppppppppppPggPpppppppppppppp',
  '#pppppOppppppppMppggggppOpppppppppggggpppYpppppppppp',
  '#pppppppYpppYpppppPggPppppppYpppYpPggPpMpp~~~~~~~~~~',
  'F~~~~~~~~===~~~~~~~~~~~~~~~~~===~~~~~~~~~~~~~~~~~~~~',
  'F~~~~~~~~===~~~~~~~~~~~~~~~~~===~~~~~~~~~~~~~~~~~~~~',
  'F~~~~~~~~===~~~~~~~~~~~~~~~~~===~~~~~~~~~~~~~~~~~~~~',
  'F~~~~~~~~===~~~~~~~~~~~~~~~~~===~~~~~~~~~~~~~~~~~~~~',
  '#MppppppYpppYpppppppppppppppYpppYppppppppp~~~~~~~~~~',
  '#pPggPppppppppPggPggPggPpppppppppppppPggPp~~~~~~~~~~',
  '#pggggpSppppppggggggggggppOppppppppppggggp~~~~~~~~~~',
  '#pggggpSppOpppggggggggggppppppMppppppggggpppppVVVVVV',
  '#pPggPppppppppPggPggPggPpppSSppppppppPggPpppXX~~~~~~',
  '#ppppppp^^^^pppppppppppppppppp^^^^^^ppppppppXX~~~~~~',
  '#ppppppp^^^^ppgggggggggggggppp^^^^^^MpppppppYp~~~~~~',
  '#KppppppppppppgggggggggggggppMpppppppppppppppp======',
  '#ppppppOppppppPggPggPggPggPpppppppppppPggPpppp======',
  '#pPggPppppMpppppppppppppppppppppppppppggggppYp~~~~~~',
  '#pggggppppppppppppppppppppppYpppppppppggggppppVVVVVV',
  '#pggggppppppYpppppppppppKppppppppOppppPggPpppp~~~~~~',
  '#pPggPpppppppppppppppppppppppppppppppppppppppp~~~~~~',
  '#ppppppppppppppp^^^^^^pppppppppppppppppp^^^^pp~~~~~~',
  '##############..^^^^^^......~~~~~~~~~~~~^^^^~~~~~~~~',
  '#hhhhhhhhhhhh#..............~~~~~~~~~~~~====~~~R~~~~',
  '#KhhhhhhhhhMh#...........K..~~R~~~~~~~~~====~~~~~~~~',
  '#hMhhhhhhhhhh#M.............~~~~~~~~~~~~====~R~~~~~~',
  '#hhhQhhhhQhhh#...P,,P.......~~~~~R~~~~~~====~~~~~~~~',
  '#hhhhhhhhhhhh#...,,,,.......~~~~~~~~R~~~====~~~~~~~~',
  '#hhhhhhhhhhhhh...,,,,.......~~~~~~~~~~~~====~~~~~~~~',
  '#hhhhhhhhhhhhh...P,,P.....M.~~~~~~~~~XXP,,,,P.......',
  '#hhhQhhhhQhhhh.......~......~R~~~~~~~XX.,,,,........',
  '#hhhhhhhhhhhh#.O....~~~.....~~~~~~~~~..P,,,,P.......',
  '#hhhhhhhhhhhh#.......~..P,,P~~~~~~~~~...ttttttttttss',
  '#hhhhhMMhhhhh#..........,,,,~~~R~~~~~...tttttttttttt',
  '#hhhQhhhhQhhh#..........,,,,~~~~~~~~~...ttYtttttttss',
  '#hhhhhhhhhhhh#...~......P,,P~~~~~~~~~...tttttttttttt',
  '#hhhhhhhhhhhK#..~~~.....,,,,~~~~~~R~~...ttttttttttss',
  '#Khhhhhhhhhhh#...~......,,,,~~~~~~~~~...tttttttttttt',
  '#hhhQhhhhQhhh#........O.P,,P~~~~~~~~~...ttttttYtttss',
  '#hhhhhhhhhhhh#....SS....,,,,~~R~~~~~~...tttttttttttt',
  '#hhhhhhhhhhhh#K.........,,,,~~~~~~~~~...tttttttttttt',
  '#hhhhhhhhhhYh#..Y....Y..P,,P~~~~~~~~~P.Pttttttttt:::',
  'f%%%++%%hhhhhh..............=========,,,>t>t>t>tt:tt',
  'f%%%++%%hhhhhh..............=========,,,>t>t>t>tt:tB',
  'f%%%++%%hhhhhh..............=========,,,>t>t>t>tt:tB',
  'f%%%++%%hhhhhh..............=========,,,>t>t>t>tt:tt',
  '#hhhhhhhhhhYh#..Y....Y..P,,P~~~~~~~~~P.Pttttttttt:::',
  '#hhhhhhhhhhhh#........O.,,,,~~~~~~~~~...tttttttttttt',
  '#hhhhhhhhhhhh#K.........,,,,~~~~~R~~~...tttttttttttt',
  '#hhhQhhhhQhhh#.......~..P,,P~~~~~~~~~...ttttttYttt^^',
  '#hChhhhhhhhhh#......~~~.,,,,~~~~~~~~~...tttttttttttt',
  '#hChhhhhhhhCh#.......~..,,,,~~R~~~~~~...tttttttttt^^',
  '#hhhhhhhhhhCh#.~........P,,P~~~~~~~~~...tttttttttttt',
  '#hhhQhhhhQhhh#~~~.......,,,,~~~~~~~~~...ttYttttttt^^',
  '#hhhhhhhhhhhhh.~..SS....,,,,~~~~~~R~~...tttttttttttt',
  '#hChhhhhhhhhhh..........P,,P~~~~~~~~~...tttttttttt^^',
  '#hChhhhhhhhhhh..............~~~~~~~~~............P,,',
  '#hhhQhhhhQhhh#.M............~R~~~~~~~XX...........,,',
  '#hhhhhhhhhhhh#...P,,P.......~~~~~~~~~XX..........P,,',
  '#hhhhhCChhhhh#...,,,,.......~~~~~~~~~~~~~~~~~~~~~~==',
  '#hhhhhhhhhhhh#...,,,,.....K.~~~~~~~~~~~~~~~~~~~~~~==',
  '######hh######...P,,P.......~~~R~~~~~~R~~~~~~~~~~~==',
  '###............O............~~~~~~~~~~~~~~R~~~~~~~==',
  '#...........................~~~~~~R~~~~~~~~~~~R~~~==',
  '#....~...............M.K....~~~~~~~~~~~~~~~~~~~~~~==',
  '#...~~~.....................~~~~~~~~~~~~~~~~~~~~~~==',
  '#....~........kkkkkkkkkkkkYkkkkkkkkkYkkkkkkkkkkYkkkk',
  '#...........O.kkkkMkkkkk~kkkkkkkkMkkkkkkkkkkkkkkkkkk',
  '#......M......kkkkkkkkk~~~kkkkkkkkkk~~~kkkkkkkkKkkkk',
  '#.............kkkkkkkkkk~kkkkkkkkkk~~~~~kkkkKkkkkkkk',
  '#.......P,,P..kSkkkkkkkkkkkkkkkkkkk~~~~~kkkkkkkkkkkk',
  '#..K....,,,,..kSkkkkkkkkkkkkP,,Pkkk~~~~~kkkkkkkkkkkk',
  '#.......,,,,..kkkkkkkkOkkkkk,,,,kkkk~~~kkkkkkkkKkkkk',
  '##......P,,P..kkkkkkkkkkkkkk,,,,kkkkkkkkkkkkkkkkkkkk',
  '##............kkkkkkkkkkkkkkP,,PkkKKkkkkkkkkkkkkkkkk',
  '#.M...........kkk~~~kkkkkkkkkkkkkkkkkkkkOkkkkkkkkkkk',
  '#.........K...kk~~~~~kkkkkkkkkkkkkkkkkkkkkkkkkkKkkkk',
  '#...~.........kk~~~~~kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  '#..~~~........kk~~~~~kkkkkkkkkSSkkkkkkkkkkSSkkkkkkkk',
  '#...~.........kkk~~~kkkkMkkkkkkkk~kkkkkkkkkkkkkkkkkk',
  '##...........Okkkkkkkkkkkkkkkkkk~~~kkkkkkkkkkkkKkkkk',
  '##............kkkkkkKkkkkkkkkkkkk~kkkkMkkkkkkkkkkkkk',
  '#...........................................Y.......',
  '#.K......~..........P,,P.................~..........',
  '#.......~~~.........,,,,.....K..........~~~...QTTQTT',
  '#........~..........,,,,.................~....TTTTTT',
  '#...............K...P,,P..........O...........TTTTTT',
  '#.....SS......................................QTTTTT',
  '####........M.............SS...##......K...XX.TTTTTT',
  '######.......####.....##......####....##...XX.QTTTTT',
  '################################################GGGG',
  '####################################################',
]);

const HELL_HEIGHTS = mirror([
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888888888',
  '8888888888888888888888888888888888888888888888444444',
  '8888888866668888888888888888886666668888888888444444',
  '4444444444444444444444444444444444444444444444444444',
  '4444444444444444444444444444444444444444444444444444',
  '4444444444444444444444444444444444444444444444444444',
  '4444444444444444444444444444444444444444444444444444',
  '4444444444444444444444444444444444444444444444444444',
  '4444444444444444444444444444444444444444444444000000',
  '4444444444444444444444444444444444444444444444000000',
  '4444444444444444222222444444444444444444222244000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000222222222200',
  '0000000000000000000000000000000000000000222222222222',
  '0000000000000000000000000000000000000000224444444422',
  '0000000000000000000000000000000000000000224444444444',
  '0000000000000000000000000000000000000000224466666644',
  '0000000000000000000000000000000000000000224466666666',
  '0000000000000000000000000000000000000000224466888866',
  '0000000000000000000000000000000000000000224466888888',
  '0000000000000000000000000000000000000000224466888888',
  '0000000000000000000000000000000000000000224466888888',
  '0000000000000000000000000000000000000000022446688888',
  '0000000000000000000000000000000000000000022446688888',
  '0000000000000000000000000000000000000000022446688888',
  '0000000000000000000000000000000000000000022446688888',
  '0000000000000000000000000000000000000000224466888888',
  '0000000000000000000000000000000000000000224466888888',
  '0000000000000000000000000000000000000000224466888888',
  '0000000000000000000000000000000000000000224466888866',
  '0000000000000000000000000000000000000000224466666666',
  '0000000000000000000000000000000000000000224466666644',
  '0000000000000000000000000000000000000000224444444444',
  '0000000000000000000000000000000000000000224444444422',
  '0000000000000000000000000000000000000000222222222222',
  '0000000000000000000000000000000000000000222222222200',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000',
]);

const hellAt = (x: number, z: number): string => HELL_MAP[z]?.[x] ?? '#';
/** Von drinnen gesehen (Halle, Torhalle) ist die Wand gemauert – sonst ist sie der rohe Fels des Kraters */
const hellIndoor = (x: number, z: number, dx: number, dz: number): boolean => 'h%+T'.includes(hellAt(x - dx, z - dz));

/** Im Westen die Seelenschmiede, im Osten der Kerker, im Süden die Torhalle – jede aus ihrem eigenen Stein */
type Halle = 'schmiede' | 'kerker' | 'tor';
const halle = (x: number, z: number): Halle => (z > 80 ? 'tor' : x < HELL_MAP[0].length / 2 ? 'schmiede' : 'kerker');

/** Auf den Terrassen sind Schädel in den Fels gemauert – so hoch, dass man ihnen ins Gesicht sieht */
const schaedelfels = (x: number, z: number): boolean => z < 22 && h2(x * 5 + 7, z * 3 + 1) < 0.24;

const hellBase = (x: number, z: number, dx: number, dz: number): number => {
  const r = h2(x * 3 + 1, z * 5 + 2);
  if (hellIndoor(x, z, dx, dz)) {
    const k = halle(x, z);
    if (k === 'schmiede') return r < 0.17 ? T.HELL_FORGE : T.SM_WAND;
    if (k === 'kerker') return r < 0.2 ? T.KE_ZELLE : r < 0.34 ? T.KE_KETTEN : r < 0.5 ? T.KE_WAND2 : T.KE_WAND;
    return r < 0.3 ? T.HELL_CHAINS : T.HELL_BRICK;
  }
  if (schaedelfels(x, z)) return T.TE_SCHAEDEL;
  return r < 0.06 ? T.HELL_FACES : r < 0.19 ? T.HELL_VEIN : r < 0.6 ? T.HELL_ROCK : T.HELL_ROCK2;
};
const hellMid = (x: number, z: number, dx: number, dz: number): number => {
  const r = h2(x * 7 + 3, z * 3 + 5);
  if (hellIndoor(x, z, dx, dz)) {
    const k = halle(x, z);
    // (die Windleitung der Blasebälge läuft in Kopfhöhe um die ganze Schmiede)
    if (k === 'schmiede') return h2(x + z * 3, 5) < 0.86 ? T.SM_ROHR : T.SM_WAND;
    if (k === 'kerker') return r < 0.1 ? T.HELL_RELIEF : r < 0.24 ? T.KE_WAND2 : T.KE_WAND;
    return r < 0.2 ? T.HELL_RELIEF : T.HELL_BRICK;
  }
  if (schaedelfels(x, z)) return T.TE_SCHAEDEL;
  return r < 0.08 ? T.HELL_FACES : r < 0.2 ? T.HELL_VEIN : r < 0.6 ? T.HELL_ROCK2 : T.HELL_ROCK;
};
const hellHigh = (x: number, z: number, dx: number, dz: number): number => {
  if (hellIndoor(x, z, dx, dz)) return { schmiede: T.SM_WAND, kerker: T.KE_WAND, tor: T.HELL_BRICK }[halle(x, z)];
  const r = h2(x * 5 + 9, z * 11 + 1);
  return r < 0.13 ? T.HELL_VEIN : r < 0.56 ? T.HELL_ROCK : T.HELL_ROCK2;
};
const hellHigher = (x: number, z: number): number => {
  const r = h2(x * 11 + 2, z * 7 + 13);
  return r < 0.1 ? T.HELL_VEIN : r < 0.55 ? T.HELL_ROCK2 : T.HELL_ROCK;
};
/** Schaft einer Obsidiannadel: hier und da glimmt ein Spalt */
const nadel =
  (k: number) =>
  (x: number, z: number, dx: number, dz: number): number =>
    h2(x * 3 + k * 7 + dx, z * 5 + k + dz * 2) < 0.26 ? T.HELL_SPIRE2 : T.HELL_SPIRE;

export const hellAsh = (x: number, z: number): number => {
  const r = h2(x + 11, z + 7);
  return r < 0.55 ? T.HELL_ASH2 : r < 0.88 ? T.HELL_ASH : T.HELL_ASH3;
};
export const hellBones = (x: number, z: number): number => {
  const r = h2(x + 5, z + 13);
  return r < 0.36 ? T.HELL_BONES : r < 0.58 ? T.HELL_BONES2 : r < 0.9 ? T.HELL_ASH2 : T.HELL_ASH;
};
const hellSlab = (x: number, z: number): number => (h2(x + 2, z + 19) < 0.8 ? T.HELL_SLAB : T.HELL_SLAB2);
const hellPave = (x: number, z: number): number => (h2(x + 23, z + 3) < 0.66 ? T.HELL_PAVE : T.HELL_PAVE2);

/** Böden und Decken der Hallen; unter den Dächern hängt hier und da ein Schädel, im Kerker läuft ein Rückgrat von Pfeiler zu Pfeiler */
const hallenboden = (x: number, z: number): number => (halle(x, z) === 'schmiede' ? T.SM_BODEN : T.KE_BODEN);
const dachdecke = (x: number, z: number): number => (h2(x * 7 + 1, z * 3 + 8) < 0.16 ? T.HELL_DECKE2 : T.HELL_DECKE);
const hallendecke = (x: number, z: number): number => {
  const k = halle(x, z);
  if (k === 'tor') return dachdecke(x, z);
  if (k === 'schmiede') return T.SM_DECKE;
  const w = HELL_MAP[0].length - 1 - x;
  return w === 4 || w === 9 ? T.KE_GRAT : T.KE_DECKE;
};
/** Pfeiler: auf den Terrassen Wirbel des Titanen, auf der Insel Obsidian mit Gold, im Tal der alte glühende Stein – in den Hallen, was dort zu Hause ist */
const pfeiler =
  (oben: boolean) =>
  (x: number, z: number): number => {
    if (z < 22) return oben ? T.TE_PFEILER_TOP : T.TE_PFEILER;
    const insel = x > 35 && x < HELL_MAP[0].length - 36 && z < 60;
    if (insel) return oben ? T.PY_PFEILER_TOP : T.PY_PFEILER;
    return oben ? T.HELL_PILLAR_TOP : T.HELL_PILLAR;
  };
const hallenpfeiler =
  (oben: boolean) =>
  (x: number, z: number): number => {
    const k = halle(x, z);
    if (k === 'schmiede') return oben ? T.SM_PFEILER_TOP : T.SM_PFEILER;
    if (k === 'kerker') return oben ? T.KE_PFEILER_TOP : T.KE_PFEILER;
    return oben ? T.HELL_PILLAR_TOP : T.HELL_PILLAR;
  };
/** Stirn der Pyramidenstufen: die unteren glühen in Ringen, um die oberen läuft ein Fries aus Schädeln */
const stufenstirn = (x: number, z: number): number => (Number(HELL_HEIGHTS[z]?.[x] ?? 0) >= 6 ? T.PY_FRIES : T.HELL_TIER);

/** Dachstein eines Baldachins: ein Block Obsidian mit glühendem Band, darauf das Gesims */
const OVER_BALD: Seg[] = [
  { y0: BALD_H, y1: BALD_H + 1, tex: T.HELL_ROOF },
  { y0: BALD_H + 1, y1: BALD_TOP, tex: T.HELL_TRIM },
];
/** Über den Türen der Hallen starren die Verdammten aus dem Fels, darüber die Fangzähne der Krone */
const OVER_PFUHL: Seg[] = [
  { y0: PFUHL_H, y1: PFUHL_H + 1, tex: T.HELL_FACES },
  { y0: PFUHL_H + 1, y1: HELL_H, tex: T.HELL_CROWN },
];

/** Der Schädel des Titanen steckt in einer Verwehung aus Asche, flach und breiter als die beiden Blöcke, auf denen er liegt */
const TITAN = { x: 34, z: 74 };
const huegel: Form = (x, z, y, emit) =>
  body({
    x: x + 1, y, z: z + 0.5, n: 18, seed: 77, rough: 0.09, slip: 0.02, sx: 2.5, sz: 1.35,
    rings: [
      { y: -0.03, r: 1, tex: T.HELL_ASH2, top: true },
      { y: 0.12, r: 0.8, tex: T.HELL_BONES, top: true },
      { y: 0.3, r: 0.56, tex: T.HELL_ASH2, top: true },
      { y: 0.42, r: 0.3, tex: T.HELL_ASH2, top: true },
      { y: 0.46, r: 0, tex: T.HELL_ASH2 },
    ],
  }, emit);
const gebein = haufen(T.OSS_BONES, T.HELL_BONES);
const knochenhaufen: Form = (x, z, y, emit) => {
  if (z === TITAN.z && x === TITAN.x) huegel(x, z, y, emit);
  else if (z !== TITAN.z || x !== TITAN.x + 1) gebein(x, z, y, emit);
};

const HELL_CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: HELL_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: hellBase },
      { y0: 1, y1: 2, tex: hellMid },
      { y0: 2, y1: 3, tex: hellHigh },
      { y0: 3, y1: 4, tex: hellHigher },
      { y0: 4, y1: HELL_H, tex: T.HELL_CROWN },
    ],
  },
  F: {
    solid: true,
    height: HELL_H,
    ceil: 0,
    footTex: T.LAVAFALL,
    segs: [
      { y0: 0, y1: 4, tex: T.LAVAFALL },
      { y0: 4, y1: HELL_H, tex: T.FALLMOUTH },
    ],
  },
  f: {
    solid: true,
    height: HELL_H,
    ceil: 0,
    footTex: T.LAVAFALL,
    segs: [
      { y0: 0, y1: 2, tex: T.LAVAFALL },
      { y0: 2, y1: PFUHL_H, tex: T.FALLMOUTH },
      { y0: PFUHL_H, y1: 4, tex: T.HELL_BRICK },
      { y0: 4, y1: HELL_H, tex: T.HELL_CROWN },
    ],
  },
  G: {
    solid: true,
    height: HELL_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.HELL_GATE },
      { y0: 1, y1: 2, tex: T.HELL_GATE2 },
      { y0: 2, y1: 3, tex: T.HELL_GATE_TOP },
      { y0: 3, y1: 4, tex: T.HELL_BRICK },
      { y0: 4, y1: HELL_H, tex: T.HELL_CROWN },
    ],
  },
  X: {
    solid: true,
    height: NADEL_H,
    ceil: 0,
    segs: [...Array.from({ length: NADEL_H - 1 }, (_, k): Seg => ({ y0: k, y1: k + 1, tex: nadel(k) })), { y0: NADEL_H - 1, y1: NADEL_H, tex: T.HELL_SPIRE_TOP }],
  },
  Z: {
    solid: true,
    height: 1.5,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.HELL_BRICK },
      { y0: 1, y1: 1.5, tex: T.HELL_TRIM },
    ],
  },
  _: { solid: true, height: 0.25, ceil: 0, segs: [{ y0: 0, y1: 0.25, tex: T.HELL_LOW }] },
  P: {
    solid: true,
    height: BALD_TOP,
    ceil: 0,
    segs: [{ y0: 0, y1: 1, tex: pfeiler(false) }, { y0: 1, y1: BALD_H, tex: pfeiler(true) }, ...OVER_BALD],
  },
  Q: {
    solid: true,
    height: HELL_H,
    ceil: 0,
    segs: [{ y0: 0, y1: 1, tex: hallenpfeiler(false) }, { y0: 1, y1: 2, tex: hallenpfeiler(false) }, { y0: 2, y1: PFUHL_H, tex: hallenpfeiler(true) }, ...OVER_PFUHL],
  },
  // ... in den Hallen: über ihnen läuft die Decke weiter
  C: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.HELL_SARC }], topTex: T.HELL_SARCTOP, roofTex: hallendecke },
  // was kein Würfel ist, bekommt einen eigenen Körper (formen.ts); Höhe und Deckung bleiben die des Blocks
  O: { solid: true, height: 3, ceil: 0, form: splitter(3, (x, z, k) => (k === 1 && h2(x * 3 + 1, z * 5) < 0.5 ? T.HELL_SPIRE2 : T.HELL_SPIRE)) },
  S: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.HELL_SARC }], topTex: T.HELL_SARCTOP },
  K: { solid: true, height: 0.5, ceil: 0, form: knochenhaufen },
  M: { solid: true, height: 1, ceil: 0, form: felsbrocken((x, z) => (h2(x, z * 3) < 0.5 ? T.HELL_ROCK : T.HELL_ROCK2)) },
  R: { solid: true, height: 1, ceil: 0, form: basalt(1, T.HELL_COLUMN, T.HELL_COLUMN_TOP) },
  Y: { solid: true, height: 1, ceil: 0, form: feuerschale(T.HELL_SPIRE, T.HELL_EISEN, T.HELL_KOHLE) },
  B: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.ALTAR }], topTex: T.ALTARTOP },
  '.': { solid: false, height: 0, ceil: 0, floorTex: hellAsh },
  k: { solid: false, height: 0, ceil: 0, floorTex: hellBones },
  p: { solid: false, height: 0, ceil: 0, floorTex: hellPave, riserTex: T.HELL_CLIFF },
  t: { solid: false, height: 0, ceil: 0, floorTex: hellSlab, riserTex: stufenstirn },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.HELL_RUNE, riserTex: stufenstirn },
  '~': { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true },
  V: { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true, riserTex: T.LAVAFALL },
  '%': { solid: false, height: 0, ceil: PFUHL_H, floorTex: T.LAVA, ceilTex: hallendecke, lava: true, lintel: OVER_PFUHL },
  '=': { solid: false, height: 0, ceil: 0, floorTex: T.GRATE },
  '+': { solid: false, height: 0, ceil: PFUHL_H, floorTex: T.GRATE, ceilTex: hallendecke, lintel: OVER_PFUHL },
  ',': { solid: false, height: 0, ceil: BALD_H, floorTex: hellPave, ceilTex: dachdecke, lintel: OVER_BALD },
  g: { solid: false, height: 0, ceil: BALD_H, floorTex: hellPave, ceilTex: dachdecke, lintel: OVER_BALD, riserTex: T.HELL_CLIFF },
  h: { solid: false, height: 0, ceil: PFUHL_H, floorTex: hallenboden, ceilTex: hallendecke, lintel: OVER_PFUHL },
  T: { solid: false, height: 0, ceil: PFUHL_H, floorTex: hellPave, ceilTex: hallendecke, lintel: OVER_PFUHL },
  '^': { solid: false, height: 0, ceil: 0, floorTex: T.HELL_STEP, riserTex: T.HELL_STEP, stair: [0, -1] },
  s: { solid: false, height: 0, ceil: 0, floorTex: T.HELL_STEP, riserTex: T.HELL_STEP, stair: [0, 1] },
  '>': { solid: false, height: 0, ceil: 0, floorTex: T.HELL_STEP, riserTex: T.HELL_STEP, stair: [1, 0] },
  '<': { solid: false, height: 0, ceil: 0, floorTex: T.HELL_STEP, riserTex: T.HELL_STEP, stair: [-1, 0] },
};

/** Breite der Requisiten in Schritten (64 Bildpunkte je Schritt; was vom Titanen ist, ist größer): ganze Familien, darunter die Ausnahmen */
const BREIT: Record<string, number> = {
  hgalgen: 1.75, hrad: 1.5, hkreuz: 1.31, hblock: 1.69, hopfer: 0.94, hbalg: 1.56, hform: 1.56, hbottich: 1.03, hbank: 2.47, hjungfer: 0.81, hstuhl: 0.94, hgeruest: 1.9, hrest: 1.38,
  htot: 2.34, hwirbel: 2.56, htitanhand: 4.2, hleiche: 1.5, hwaffen: 1.06, hschwefel: 1.31,
  hjungfer1: 1.19, hgeruest1: 1.38, hleiche1: 1.06, hleiche2: 1.5,
};
/** Eisen, das dicht an Fackeln hängt, bliebe sonst nicht dunkel */
const KALT: RGB = [0.62, 0.62, 0.68];
const familie = (sprite: string): string => sprite.replace(/\d$/, '');
const breit = (sprite: string): number => BREIT[sprite] ?? BREIT[familie(sprite)];
/** Was über die Köpfe ragt, sieht man auch von weitem */
const FERN = new Set(['hgalgen', 'hrad', 'hgeruest', 'htot', 'htitanhand']);

/** Glutechsen: Stellen am Ufer des Sees und der Insel (Westhälfte; im Osten gespiegelt) */
const NEWTS: [number, number][] = [
  [27.4, 23.6], [27.3, 28.4], [27.4, 31.4], [27.3, 57.6], [27.4, 60.6], [30.5, 66.5], [35.4, 66.6], [41.6, 66.5], [37.5, 33.6], [37.4, 38.6], [37.5, 49.5], [37.4, 54.6], [46.4, 29.5], [50.6, 29.6], [44.6, 57.6],
];

export const HOELLE: ArenaDef = {
  id: 'hoelle',
  name: 'DIE HÖLLE',
  where: 'IN DER HÖLLE',
  fein: true,
  unlockWave: UNLOCK_WAVE,
  cells: HELL_CELLS,
  map: HELL_MAP,
  heights: HELL_HEIGHTS,
  lintelTex: T.HELL_TRIM,
  rimTex: T.HELL_LEDGE,
  capTex: T.HELL_SLAB,
  glowReach: 4.2,
  embers: true,
  flanks: true,
  lightReach: 19,
  // in der Torhalle vor dem Höllentor: der Blick geht über das Knochenfeld und den Südsteg zur Pyramide
  start: { x: 52, z: 87, yaw: -Math.PI / 2 },
  altar: { x: 52, z: 44 },
  tip: 'IM FUNKENSTURM BRENNT, WER KEIN DACH FINDET - GLUT VERBRENNT',
  tipCol: [1, 0.62, 0.22],
  spawnPath: 44,
  mix: { skull: 1.3, bloater: 1.2, brute: 1.12, spitter: 1.1, toad: 1.1, basilisk: 1.15, flayer: 1.25, imp: 1.3, pyro: 1.5, bat: 1.6, maw: 1.5 },
  musicKey: -5,
  boss: 'DER HÖLLENFÜRST',
  bossKind: 'hell',
  newts: NEWTS.flatMap(([x, z]): [number, number][] => [[x, z], [HELL_MAP[0].length - x, z]]),
  theme: {
    fog: [0.088, 0.024, 0.016],
    fogDensity: 0.02,
    // (Grundlicht und Himmelslicht sind Asche, nicht Glut: so bleibt Knochen hell und Eisen kalt, und rot ist nur, was brennt)
    ambient: [0.228, 0.168, 0.152],
    moonDir: [0.3, 0.8, 0.5],
    moonCol: [0.4, 0.27, 0.19],
    glow: [1.3, 0.42, 0.07],
    // Höllenhimmel: Aschewolken, von unten rot beleuchtet (auroraA ihr Dunkel, auroraB das Feuer, das
    // in ihnen aufleuchtet); `moon` ist die schwarze Sonne, `halo` ihr brennender Kranz, `ridge` der
    // Fels der Vulkane am Horizont
    sky: {
      top: [0.022, 0.004, 0.006],
      horizon: [0.5, 0.11, 0.024],
      auroraA: [0.055, 0.017, 0.013],
      auroraB: [1.0, 0.42, 0.1],
      moon: [0.012, 0.004, 0.006],
      moonDark: [0.035, 0.008, 0.006],
      halo: [1.0, 0.4, 0.09],
      ridge: [0.036, 0.011, 0.011],
      hell: 1,
    },
    storm: { cover: 0.6, flash: 0, dir: 0 },
  },
  lights: (a) => {
    const L: LightDef[] = [];
    const W = a.w;
    const C = W / 2;
    /** Fackel samt Spiegelbild; die Höhe zählt ab dem Boden davor. Im Osten brennt, wo es sein soll, anderes Feuer */
    const pair = (x: number, z: number, dx: number, dz: number, kind: 'o' | 'g' | 'm', y = 0.82, east: 'o' | 'g' | 'm' = kind): void => {
      const g = a.baseAt(x + dx * 0.5, z + dz * 0.5);
      L.push(torch(x, z, dx, dz, kind, g + y));
      L.push(torch(W - x, z, -dx, dz, east, g + y));
    };
    /** Seelenlaterne unter einem Dach, samt Spiegelbild */
    const soul = (x: number, z: number, ceil = BALD_H): void => {
      const g = a.baseAt(x, z);
      for (const lx of x === C ? [x] : [x, W - x]) {
        L.push({ x: lx, y: g + ceil - 0.62, z, radius: 5.8, col: SOUL_LIGHT, sprite: 'hseele', sx: lx, sy: g + ceil - 18 / 32, sz: z, phase: lx * 1.3 + z });
      }
    };
    /** unsichtbare Lichtquelle samt Spiegelbild: der Schein eines Glutfalls */
    const shine = (x: number, y: number, z: number, radius: number, k: number): void => {
      for (const lx of x === C ? [x] : [x, W - x]) {
        L.push({ x: lx, y, z, radius, col: [HELLFIRE[0] * k, HELLFIRE[1] * k, HELLFIRE[2] * k], sprite: '', sx: lx, sy: 0, sz: z, phase: lx * 0.7 + z });
      }
    };

    /** ruhiges Licht ohne Flamme, nur an dieser Stelle; k = Stärke */
    const schein = (x: number, y: number, z: number, radius: number, col: RGB, k = 1, o: Partial<LightDef> = {}): void => {
      L.push({ x, y: a.baseAt(x, z) + y, z, radius, col: [col[0] * k, col[1] * k, col[2] * k], sprite: '', sx: x, sy: 0, sz: z, phase: x * 0.7 + z, ...o });
    };

    // Kristall über dem Altar auf der Spitze der Pyramide
    L.push({ x: C, y: 3.5, z: 44, radius: 11, col: VIOLET, sprite: 'crystal', sx: C, sy: 2.72, sz: 44, phase: 0 });
    // Feuerschalen: in jeder brennt Höllenfeuer
    for (let z = 0; z < a.h; z++) {
      for (let x = 0; x < a.w; x++) {
        if (HELL_MAP[z][x] !== 'Y') continue;
        const g = a.baseAt(x + 0.5, z + 0.5);
        L.push({ x: x + 0.5, y: g + 1.65, z: z + 0.5, radius: 7, col: [HELLFIRE[0] * 1.3, HELLFIRE[1] * 1.3, HELLFIRE[2] * 1.3], sprite: 'hfire', sx: x + 0.5, sy: g + 0.98, sz: z + 0.5, phase: x * 1.9 + z * 0.7 });
      }
    }

    // ---- bleiches Licht auf den Händen des Titanen: man soll sie von der Pyramide und vom Knochenfeld aus sehen
    for (const x of [45, W - 45]) schein(x, 7, 5, 15, KNOCHENLICHT, 1.5, { mode: 'steady', far: true });

    // ---- Schwefel brennt gelb: an den Kratern, wo er in Kristallen steht
    for (const [x, z] of SCHWEFEL) for (const lx of [x, W - x]) schein(lx, 0.8, z, 4.6, SCHWEFELLICHT, 0.7);

    // ---- in der Schmiede glüht der Stahl weißgelb, und die Seelen, die dort hängen, leuchten; im Kerker fällt fahles Licht auf die Geräte
    for (const [x, z] of AMBOSSE) schein(x, 1.3, z, 5.5, STAHLLICHT, 0.8);
    for (const [x, z] of GEHAENGTE) schein(x, 1.9, z, 5, SOUL_LIGHT, 0.55);
    for (const [x, z] of [[97.4, 28.6], [97.4, 51.8], [101.4, 47.8]]) schein(x, 2.5, z, 5.5, KNOCHENLICHT, 0.28);

    // ---- Glutfälle: am Kraterrand, über den beiden Wehren, in den Hallen
    shine(1.9, 3.3, 6, 9.5, 1.5);
    shine(C, 2.5, 12.5, 9, 1.4);
    shine(C, 1.3, 19.5, 9, 1.4);
    shine(2, 1.3, 44, 9, 1.5);

    // ---- obere Terrasse: Laternen unter Baldachinen und Tempel, Fackeln am Tempel und an der Kraterwand
    soul(36, 2.5);
    soul(20, 2.5);
    soul(4, 11);
    soul(39, 11);
    soul(16, 11);
    soul(22, 11);
    pair(17.5, 13, 0, 1, 'o', 1.0);
    pair(20.5, 13, 0, 1, 'o', 1.0);
    pair(1, 1.5, 1, 0, 'o');
    pair(1, 10.5, 1, 0, 'o');

    // ---- mittlere Terrasse: Arkade unter der Klippe, zwei Baldachine
    soul(16, 15);
    soul(24.5, 15);
    soul(40, 18);
    soul(4, 19);
    pair(17.5, 17, 0, 1, 'o', 1.0);
    pair(23.5, 17, 0, 1, 'o', 1.0);
    pair(1, 16.5, 1, 0, 'o');

    // ---- Westufer (und Ostufer): Baldachine, die Kolonnade am See, die Türen der Halle
    soul(19, 28);
    soul(19, 60);
    soul(26, 34);
    soul(26, 39.5);
    soul(26, 48);
    soul(26, 53.5);
    pair(14, 41.5, 1, 0, 'o', 1.0, 'g');
    pair(14, 46.5, 1, 0, 'o', 1.0, 'g');
    pair(14, 31.5, 1, 0, 'o', 0.82, 'g');
    pair(14, 53.5, 1, 0, 'o', 0.82, 'g');

    // ---- die Hallen: im Westen (Schmiede) brennt Glut an den Pfeilern, im Osten (Kerker) Geisterfeuer
    for (const z of [26, 34, 49, 57]) {
      pair(5, z + 0.5, 1, 0, 'o', 1.0, 'g');
      pair(9, z + 0.5, -1, 0, 'o', 1.0, 'g');
    }
    pair(1, 30.5, 1, 0, 'o', 1.0, 'g');
    pair(1, 53.5, 1, 0, 'o', 1.0, 'g');

    // ---- die Insel: Torbögen an den Brückenköpfen
    soul(38.5, 44);
    soul(42, 30.5);
    soul(C, 57.5);
    // (die Fackeln brennen auf der Inselseite der Bögen – außen hängen die Banner)
    pair(40, 41.5, 1, 0, 'o', 1.0);
    pair(40, 46.5, 1, 0, 'o', 1.0);
    pair(39.5, 32, 0, 1, 'o', 1.0);
    pair(44.5, 32, 0, 1, 'o', 1.0);
    pair(49.5, 56, 0, -1, 'o', 1.0);

    // ---- Süden: Baldachine auf dem Knochenfeld, die Torhalle, Fackeln an der Kraterwand
    soul(30, 73);
    soul(10, 72);
    soul(22, 85);
    pair(47.5, 90, 0, -1, 'o', 1.1);
    pair(49.5, 85, 0, 1, 'o', 1.1);
    pair(9.5, 90, 0, -1, 'o');
    pair(19.5, 90, 0, -1, 'o');
    pair(27.5, 90, 0, -1, 'o');
    pair(36.5, 90, 0, -1, 'o');
    pair(1, 68.5, 1, 0, 'o');
    pair(1, 77.5, 1, 0, 'o');
    pair(1, 85.5, 1, 0, 'o');
    return L;
  },
  props: (a) => {
    const P: PropDef[] = [];
    const W = a.w;
    const C = W / 2;
    /** Boden – oder die Oberkante des Blocks, der hier steht */
    const top = (x: number, z: number): number => {
      const c = HELL_CELLS[hellAt(Math.floor(x), Math.floor(z))];
      return a.baseAt(x, z) + (c?.solid ? c.height : c?.lava ? -LAVA_DEPTH : 0);
    };
    /** steht frei – nur hier, ohne Spiegelbild */
    const one = (sprite: string, x: number, z: number, w: number, o: Partial<PropDef> = {}): void => {
      P.push({ sprite, x, y: top(x, z), z, w, ...o });
    };
    /** steht frei, samt Spiegelbild in der Osthälfte */
    const put = (sprite: string, x: number, z: number, w: number, o: Partial<PropDef> = {}): void => {
      one(sprite, x, z, w, o);
      if (x !== C) one(sprite, W - x, z, w, { ...o, phase: (o.phase ?? 0) + 1.7 });
    };
    /**
     * An einer Wand: (x, z) ist die Mitte auf der Wandfläche, y die Unterkante (bei `hang` die
     * Oberkante), `from` die Himmelsrichtung, aus der man draufschaut.
     */
    const on = (sprite: string, x: number, y: number, z: number, w: number, from: 'n' | 's' | 'w' | 'e', o: Partial<PropDef> = {}): void => {
      // ein Haar vor der Wand, damit nichts flimmert
      const e = 0.03;
      if (from === 's') P.push({ sprite, x, y, z: z + e, w, face: [1, 0], ...o });
      else if (from === 'n') P.push({ sprite, x, y, z: z - e, w, face: [-1, 0], ...o });
      else if (from === 'w') P.push({ sprite, x: x - e, y, z, w, face: [0, 1], ...o });
      else P.push({ sprite, x: x + e, y, z, w, face: [0, -1], ...o });
    };
    /** dasselbe samt Spiegelbild */
    const on2 = (sprite: string, x: number, y: number, z: number, w: number, from: 'n' | 's' | 'w' | 'e', o: Partial<PropDef> = {}): void => {
      on(sprite, x, y, z, w, from, o);
      on(sprite, W - x, y, z, w, from === 'w' ? 'e' : from === 'e' ? 'w' : from, { ...o, phase: (o.phase ?? 0) + 1.3 });
    };
    /** hängt von der Decke (nur hier, ohne Spiegelbild) */
    const hang = (sprite: string, x: number, z: number, w: number, ceil: number): void => {
      P.push({ sprite, x, y: a.baseAt(x, z) + ceil, z, w, hang: true, tint: KALT });
    };
    /** Banner an einer Wand, das im heißen Wind weht */
    const banner = (x: number, y: number, z: number, from: 'n' | 's' | 'w' | 'e', w = 0.7): void => on2('hfahne', x, y, z, w, from, { hang: true, frames: 3, rate: 4, wind: true, phase: x * 1.7 + z });
    /** Schädel auf dem Pfahl */
    const stake = (x: number, z: number, kind = 0): void => put('hpfahl' + kind, x, z, 0.44);
    /** Knochenhand, die aus Asche oder Glut greift */
    const grasp = (x: number, z: number): void => put('hhand', x, z, 0.5, { frames: 2, rate: 0.9, phase: x * 0.9 + z * 0.4 });
    /** Schwefeldampf über einem Krater */
    const fume = (x: number, z: number): void => {
      for (const fx of [x, W - x]) P.push({ sprite: '', x: fx, y: a.baseAt(fx, z) - 0.1, z, w: 0, emit: 'fume' });
    };

    // ---- die Rippen des Titanen wölben sich über den Weg vom Tor zum Südsteg; sein Schädel liegt im Feld
    for (const z of [68, 72, 76, 80]) {
      P.push({ sprite: 'hrippe', x: 49.07, y: top(47.5, z + 0.5), z: z + 0.5, w: 4.2, face: [1, 0], far: true });
      P.push({ sprite: 'hrippe', x: W - 49.07, y: top(47.5, z + 0.5), z: z + 0.5, w: 4.2, face: [-1, 0], far: true });
    }
    one('hschaedel', 35, 74.5, 4, { y: 0.16, far: true, glow: 0.12 });
    // im Osten stecken an seiner Stelle Pfähle im Knochenhaufen
    one('hpfahl1', 68.6, 74.5, 0.5);
    one('hpfahl0', 69.4, 74.4, 0.5);

    // ---- Pfähle mit Schädeln säumen die Wege
    stake(45.4, 70.5);
    stake(45.4, 74.5, 1);
    stake(45.4, 78.5);
    stake(48.4, 82.6, 1);
    stake(23.4, 41.6);
    stake(23.4, 46.4, 1);
    stake(15.5, 23.6);
    stake(22.4, 22.6, 1);
    stake(39.4, 66.6, 1);
    stake(16.5, 74.4);
    stake(27.5, 82.5);
    stake(6.5, 80.5, 1);
    stake(44.5, 20.5);
    stake(29.4, 20.5, 1);
    stake(46.5, 1.5);
    stake(13.4, 1.5, 1);

    // ---- Hände greifen aus der Glut am Ufer und aus der Asche des Knochenfelds
    grasp(30.5, 41.4);
    grasp(33.6, 46.5);
    grasp(28.5, 36.5);
    grasp(29.6, 53.5);
    grasp(38.5, 60.4);
    grasp(45.5, 27.5);
    grasp(47.5, 61.5);
    grasp(25.5, 69.5);
    grasp(37.5, 76.5);
    grasp(21.5, 73.6);
    grasp(42.5, 71.5);
    grasp(18.5, 79.4);

    // ---- Banner der Hölle: an der Torhalle, an den Torbögen der Insel, am Tempel
    banner(49.5, 2.7, 84, 'n', 0.8);
    banner(46.5, 2.7, 84, 'n', 0.8);
    banner(37, 1.95, 41.5, 'w');
    banner(37, 1.95, 46.5, 'w');
    banner(39.5, 1.95, 29, 'n');
    banner(44.5, 1.95, 29, 'n');
    banner(49.5, 1.95, 59, 's');
    banner(14.5, 3.95, 13, 's');
    banner(23.5, 3.95, 13, 's');
    banner(14, 3.6, 41.5, 'e', 0.8);
    banner(14, 3.6, 46.5, 'e', 0.8);

    // ---- Knochenhaufen: Aus den meisten ragt, was obenauf liegt
    for (let z = 0; z < a.h; z++) for (let x = 0; x < W; x++) {
      if (HELL_MAP[z][x] !== 'K' || z === TITAN.z) continue;
      const r = h2(x * 3 + 5, z * 7 + 2);
      if (r < 0.7) one('hkrone' + (Math.floor(r * 97) % 3), x + 0.5, z + 0.5, 1.2, { y: a.baseAt(x + 0.5, z + 0.5) + 0.24 });
    }
    /** `teile` im Westen, `dort` an den gespiegelten Stellen im Osten: Beide Hälften sind gleich gebaut, aber nicht gleich eingerichtet */
    type Teil = [sprite: string, x: number, z: number];
    const orte = (teile: Teil[], dort: Teil[] = teile): void => {
      for (const [sprite, x, z] of teile) one(sprite, x, z, breit(sprite), { far: FERN.has(familie(sprite)) });
      for (const [sprite, x, z] of dort) one(sprite, W - x, z, breit(sprite), { far: FERN.has(familie(sprite)) });
    };

    // ---- obere Terrasse: die Richtstätte. Im Westen wird gehängt, im Osten gerädert; vor dem Tempel stehen die Opferschalen
    orte(
      [['hgalgen', 25.4, 9], ['hgalgen', 30.2, 1.5], ['hgalgen', 12.9, 10.4], ['hrad', 3, 2.1], ['hrad', 34.7, 9.3], ['hkreuz', 26.5, 1.4], ['hblock', 27.7, 10.6], ['hrest0', 25, 11.6]],
      [['hrad', 25.4, 9], ['hrad', 30.2, 1.5], ['hrad', 34.7, 10.6], ['hgalgen', 3, 2.1], ['hkreuz', 26.5, 1.4], ['hkreuz', 12.9, 10.4], ['hrest1', 27.7, 10.6], ['hblock', 10.5, 1.6]],
    );
    orte([['hopfer0', 14.6, 13.4], ['hopfer1', 23.4, 13.4], ['hrest0', 42.6, 2.3], ['hleiche2', 47.6, 2.2]]);

    // ---- mittlere Terrasse: wer nach oben will, geht zwischen ihnen hindurch
    orte([['hopfer1', 15.4, 20.5], ['hopfer0', 22.6, 20.5], ['hleiche0', 6.4, 19.7]]);
    orte(
      [['hrad', 9.4, 20.2], ['hkreuz', 31.5, 17.3], ['hgalgen', 36.7, 17.4], ['hleiche1', 13.6, 17.7], ['hrest1', 34.5, 20.4]],
      [['hkreuz', 9.4, 20.2], ['hrad', 31.5, 17.3], ['hgalgen', 26.4, 19.7], ['hleiche1', 36.4, 19.4], ['hblock', 34.5, 20.4]],
    );

    // ---- die Insel: Schädelgerüste zu beiden Seiten der Treppen; auf den Stufen liegt, wer nicht oben ankam
    orte([
      ['hgeruest0', 47.4, 31.1], ['hgeruest1', 46.6, 56.4], ['hgeruest1', 38.5, 36.4], ['hgeruest1', 38.5, 51.6],
      ['hopfer1', 49.3, 46.7], ['hleiche1', 41.4, 47.6],
    ]);
    orte([['hrest1', 48.5, 36.5], ['hrest0', 43.5, 37.4], ['hrest0', 48.4, 51.5]], [['hrest0', 48.5, 36.5], ['hrest1', 43.5, 50.5], ['hleiche2', 48.4, 51.5]]);

    // ---- die Ufer: verkohlte Bäume, Schwefel an den Gruben, und was von denen blieb, die vor dir hier standen
    for (const [k, [x, z]] of SCHWEFEL.entries()) put('hschwefel' + (k & 1), x, z, 0.95);
    orte([['hschwefel0', 18.9, 35.3], ['hwaffen0', 15.5, 49], ['hwaffen1', 23.4, 28.4], ['hleiche1', 15.5, 25.4]]);
    orte(
      [['htot0', 16.5, 31.8], ['htot1', 20.7, 57], ['hleiche2', 22.6, 58.8], ['hkreuz', 22.5, 35.2]],
      [['htot1', 16.5, 31.8], ['htot0', 20.7, 57], ['hleiche0', 22.5, 35.2], ['hrad', 22.6, 53.6]],
    );

    // ---- das Knochenfeld: Wirbel und Hände des toten Titanen liegen, wo er fiel; am Weg die, die bis hierher kamen
    orte(
      [['hwirbel0', 38.9, 74.1], ['hwirbel1', 42.4, 73.2], ['hwirbel0', 27.4, 77.6], ['htitanhand', 25.4, 74.4], ['hleiche1', 46.2, 73.6], ['hleiche2', 43.4, 67.6], ['hwaffen0', 45.3, 80.4], ['hwaffen1', 32.4, 68.4]],
      [['htitanhand', 38.9, 77.6], ['hwirbel1', 31.4, 75.4], ['hwirbel0', 25.4, 73.6], ['hleiche0', 43.6, 70.8], ['hleiche1', 44.6, 76.8], ['hwaffen1', 45.6, 82.2], ['hwaffen0', 28.4, 68.7]],
    );
    orte([['htot1', 23.6, 72.6], ['htot0', 41.6, 76.4], ['htot0', 16.6, 68.4]], [['htot0', 23.6, 71.4], ['htot1', 41.6, 74.6], ['htot1', 16.6, 72.4]]);

    // ---- der Süden vor dem Tor: hier fing es für sie an
    orte(
      [['hgalgen', 36.4, 86.4], ['hkreuz', 30.4, 87.4], ['hrad', 41.4, 86.6], ['hleiche1', 13.4, 87.4], ['hleiche0', 26.4, 85.6], ['hwaffen0', 17.4, 83.6], ['htot0', 4.6, 73.6], ['htot1', 9.6, 80.4], ['hwirbel0', 9.6, 66.2]],
      [['hrad', 36.4, 86.4], ['hgalgen', 30.4, 87.4], ['hkreuz', 41.4, 86.6], ['hleiche2', 13.4, 86.4], ['hwaffen1', 26.4, 85.6], ['hleiche1', 17.4, 88.4], ['htot1', 4.6, 73.6], ['htot0', 9.6, 80.4], ['hrest1', 9.6, 66.2]],
    );

    // ---- die Seelenschmiede im Westen: Hier werden aus Seelen Waffen. Blasebälge am Glutfall, Gussformen, Löschbottiche – und die, an denen
    // gerade gearbeitet wird, hängen über den Ambossen
    for (const [x, z] of AMBOSSE) one('hamboss', x, z, 1.06, { tint: KALT });
    for (const [x, z] of GEHAENGTE) P.push({ sprite: 'hhalb', x, y: a.baseAt(x, z) + PFUHL_H, z, w: 0.875, hang: true, frames: 3, rate: 5, phase: x + z, tint: KALT });
    for (const [sprite, x, z] of [
      ['hbalg', 2.5, 40.5], ['hbalg', 2.5, 47.2], ['hform', 9.4, 40.6], ['hform', 9, 51.5], ['hbottich', 8.6, 27.7], ['hbottich', 9.7, 36.8], ['hbottich', 5.3, 52.3],
      ['hwaffen0', 11.8, 28.7], ['hrest1', 11.7, 33.6], ['hwaffen1', 3.4, 58.8],
    ] as Teil[]) one(sprite, x, z, breit(sprite));
    for (const z of [28.4, 33.4, 48.4]) on('hrechen', 1, 1.05, z, 1.7, 'e');
    on('hrechen', 13, 1.05, 34.5, 1.7, 'w');
    for (const [x, z] of [
      [6.5, 31.5],
      [7.5, 39.5],
      [2.5, 28.5],
      [10.5, 32.5],
      [2.5, 58.5],
    ]) hang('hkette', x, z, 0.25, PFUHL_H);
    // ---- der Kerker im Osten: Käfige unter der Decke, Gerippe in Ketten an den Wänden
    for (const [x, z] of [
      [97.5, 28.5],
      [96.5, 36.5],
      [97.5, 51.5],
      [96.5, 55.5],
      [101.5, 31.5],
      [93.5, 47.6],
    ]) hang('hkaefig', x, z, 0.72, PFUHL_H);
    for (const z of [27.5, 32.5, 36.5, 51.5, 55.5]) on('hgerippe', 103, 0.5, z, 0.8, 'w');
    on('hgerippe', 91, 0.5, 33.5, 0.8, 'e');
    on('hgerippe', 91, 0.5, 49.5, 0.8, 'e');
    // ... und was sie zum Reden brachte
    for (const [sprite, x, z] of [
      ['hbank', 97.4, 28.4], ['hbank', 97.4, 51.6], ['hjungfer0', 102.3, 34.6], ['hjungfer1', 102.3, 29.6], ['hjungfer1', 102.2, 48.5], ['hstuhl', 95.6, 37.2], ['hstuhl', 93, 54.6],
      ['hleiche2', 100.4, 40.4], ['hleiche1', 91.9, 25.4],
    ] as Teil[]) one(sprite, x, z, breit(sprite));
    on('hrechen', 91, 1.05, 37.4, 1.7, 'e');

    // ---- Schwefeldampf über Kratern und Gruben
    fume(17.5, 36.5);
    fume(21.5, 50.5);
    fume(15.5, 53.5);
    fume(21.5, 31.5);
    fume(37.5, 70.5);
    fume(18.5, 77.5);
    fume(5.5, 65.5);
    fume(4.5, 78.5);
    fume(9.5, 84.5);
    fume(33.5, 80.5);
    fume(24.5, 68.5);
    fume(41.5, 84.5);

    // ---- über dem Altar steigt eine Säule aus Licht in die schwarze Sonne
    P.push({ sprite: '', x: C, y: 2.5, z: 44, w: 0.8, h: 16, role: 'shaft', tint: [1.0, 0.3, 0.1], glow: 2, far: true });
    return P;
  },
  // Einer der Titanen liegt im Süden im Feld. Der andere lebt: Im Norden krallen sich seine Hände über die Brüstung, höher als jedes Dach.
  bodies: (a, emit) => {
    const bein = { bein: T.TITAN_BEIN, russ: T.TITAN_RUSS, horn: T.TITAN_HORN };
    const y = a.baseAt(44, 1.5);
    titanenhand(45.4, y, 0, 1, bein, emit);
    titanenhand(a.w - 45.4, y, 0, -1, bein, emit);
  },
  strings: (a) => {
    // Glutketten: von den Nadeln an den Ecken der Insel hinab zu den Feuerschalen der Pyramide
    const W = a.w;
    const coal: RGB[] = [
      [1.0, 0.45, 0.1],
      [1.0, 0.24, 0.06],
      [1.0, 0.62, 0.2],
    ];
    const S: StringDef[] = [];
    for (const [nx, nz, bx, bz] of [
      [38.6, 30.6, 42.5, 34.5],
      [38.6, 57.4, 42.5, 53.5],
    ]) {
      S.push({ ax: nx, ay: 8.5, az: nz, bx, by: 2.3, bz, bulbs: 7, sag: 1.1, cols: coal });
      S.push({ ax: W - nx, ay: 8.5, az: nz, bx: W - bx, by: 2.3, bz, bulbs: 7, sag: 1.1, cols: coal });
    }
    return S;
  },
};
