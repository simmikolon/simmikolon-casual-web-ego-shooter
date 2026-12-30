// Arena 7: die Hölle.
import { UNLOCK_WAVE } from '../data/waves';
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { ArenaDef, LightDef, PropDef, StringDef } from '../arena-def';
import { type CellType, LAVA_DEPTH, type Seg, h2 } from '../arena';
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

/**
 * Die Hölle: ein Krater voller Glut unter einer schwarzen Sonne – spiegelgleich zu beiden Seiten
 * der Mittelachse und die größte aller Arenen. Im Süden das Höllentor mit seiner Torhalle; davor
 * das Knochenfeld, über dessen Weg sich die Rippen eines Titanen wölben. In der Mitte liegt der
 * Glutsee, darin die Insel mit der Stufenpyramide: auf ihrer Spitze steht der Altar. Drei Stege
 * führen hinüber – von Süden, Westen und Osten –, zwei weitere von der Insel nach Norden zu den
 * Treppen der Terrassen. Im Westen die Seelenschmiede, im Osten der Kerker: zwei Pfeilerhallen im
 * Fels, durch die je ein Glutfall stürzt. Im Norden steigen zwei Terrassen den Kraterrand hinauf:
 * oben speisen Glutfälle eine Rinne, die in den Kessel mündet – von dort stürzt die Glut über zwei
 * Wehre in den See. Hinter der Brüstung der oberen Terrasse liegt das Feuermeer.
 *
 * Unter freiem Himmel treibt Funkenflug – und immer wieder zieht der Funkensturm auf: dann regnet
 * es Glutbrocken, und wer kein Dach über sich hat, fängt Feuer. Schutz bieten die Hallen, die
 * Arkaden und die Baldachine, unter denen die Seelenlaternen brennen. Hier steht nur die
 * Westhälfte; die Osthälfte ist ihr Spiegelbild.
 *
 * Kartenzeichen:
 *   # Kraterwand     F Glutfall       f Glutfall in der Halle     G Höllentor      X Obsidiannadel
 *   Z Zinne          _ Bordstein      P Pfeiler eines Baldachins  Q Pfeiler der Hallen
 *   O Obelisk        S Sarkophag      K Knochenhaufen             M Felsbrocken    R Basaltsäulen im See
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
  '#hShhhhhhhhhh#......~~~.,,,,~~~~~~~~~...tttttttttttt',
  '#hShhhhhhhhSh#.......~..,,,,~~R~~~~~~...tttttttttt^^',
  '#hhhhhhhhhhSh#.~........P,,P~~~~~~~~~...tttttttttttt',
  '#hhhQhhhhQhhh#~~~.......,,,,~~~~~~~~~...ttYttttttt^^',
  '#hhhhhhhhhhhhh.~..SS....,,,,~~~~~~R~~...tttttttttttt',
  '#hShhhhhhhhhhh..........P,,P~~~~~~~~~...tttttttttt^^',
  '#hShhhhhhhhhhh..............~~~~~~~~~............P,,',
  '#hhhQhhhhQhhh#.M............~R~~~~~~~XX...........,,',
  '#hhhhhhhhhhhh#...P,,P.......~~~~~~~~~XX..........P,,',
  '#hhhhhSShhhhh#...,,,,.......~~~~~~~~~~~~~~~~~~~~~~==',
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

const hellBase = (x: number, z: number, dx: number, dz: number): number => {
  const r = h2(x * 3 + 1, z * 5 + 2);
  if (hellIndoor(x, z, dx, dz)) {
    // im Westen die Seelenschmiede mit ihren Essen, im Osten der Kerker mit seinen Zellen
    if (r < 0.15) return x < HELL_MAP[0].length / 2 ? T.HELL_FORGE : T.HELL_CELL;
    return r < 0.3 ? T.HELL_CHAINS : T.HELL_BRICK;
  }
  return r < 0.06 ? T.HELL_FACES : r < 0.19 ? T.HELL_VEIN : r < 0.6 ? T.HELL_ROCK : T.HELL_ROCK2;
};
const hellMid = (x: number, z: number, dx: number, dz: number): number => {
  const r = h2(x * 7 + 3, z * 3 + 5);
  if (hellIndoor(x, z, dx, dz)) return r < 0.12 ? T.HELL_RELIEF : T.HELL_BRICK;
  return r < 0.08 ? T.HELL_FACES : r < 0.2 ? T.HELL_VEIN : r < 0.6 ? T.HELL_ROCK2 : T.HELL_ROCK;
};
const hellHigh = (x: number, z: number, dx: number, dz: number): number => {
  if (hellIndoor(x, z, dx, dz)) return T.HELL_BRICK;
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
    segs: [{ y0: 0, y1: 1, tex: T.HELL_PILLAR }, { y0: 1, y1: BALD_H, tex: T.HELL_PILLAR_TOP }, ...OVER_BALD],
  },
  Q: {
    solid: true,
    height: HELL_H,
    ceil: 0,
    segs: [{ y0: 0, y1: 1, tex: T.HELL_PILLAR }, { y0: 1, y1: 2, tex: T.HELL_PILLAR }, { y0: 2, y1: PFUHL_H, tex: T.HELL_PILLAR_TOP }, ...OVER_PFUHL],
  },
  O: {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.HELL_SPIRE2 },
      { y0: 1, y1: 2, tex: T.HELL_SPIRE },
      { y0: 2, y1: 3, tex: T.HELL_SPIRE_TOP },
    ],
  },
  S: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.HELL_SARC }], topTex: T.HELL_SARCTOP },
  K: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.OSS_BONES }], topTex: T.HELL_BONES },
  M: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.HELL_ROCK2 }], topTex: T.HELL_ROCK },
  R: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.HELL_COLUMN }], topTex: T.HELL_COLUMN_TOP },
  Y: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.HELL_BRAZIER }], topTex: T.HELL_BRAZIER_TOP },
  B: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.ALTAR }], topTex: T.ALTARTOP },
  '.': { solid: false, height: 0, ceil: 0, floorTex: hellAsh },
  k: { solid: false, height: 0, ceil: 0, floorTex: hellBones },
  p: { solid: false, height: 0, ceil: 0, floorTex: hellPave, riserTex: T.HELL_CLIFF },
  t: { solid: false, height: 0, ceil: 0, floorTex: hellSlab, riserTex: T.HELL_TIER },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.HELL_RUNE, riserTex: T.HELL_TIER },
  '~': { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true },
  V: { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true, riserTex: T.LAVAFALL },
  '%': { solid: false, height: 0, ceil: PFUHL_H, floorTex: T.LAVA, ceilTex: T.VAULT, lava: true, lintel: OVER_PFUHL },
  '=': { solid: false, height: 0, ceil: 0, floorTex: T.GRATE },
  '+': { solid: false, height: 0, ceil: PFUHL_H, floorTex: T.GRATE, ceilTex: T.VAULT, lintel: OVER_PFUHL },
  ',': { solid: false, height: 0, ceil: BALD_H, floorTex: hellPave, ceilTex: T.VAULT, lintel: OVER_BALD },
  g: { solid: false, height: 0, ceil: BALD_H, floorTex: hellPave, ceilTex: T.VAULT, lintel: OVER_BALD, riserTex: T.HELL_CLIFF },
  h: { solid: false, height: 0, ceil: PFUHL_H, floorTex: hellSlab, ceilTex: T.VAULT, lintel: OVER_PFUHL },
  T: { solid: false, height: 0, ceil: PFUHL_H, floorTex: hellPave, ceilTex: T.VAULT, lintel: OVER_PFUHL },
  '^': { solid: false, height: 0, ceil: 0, floorTex: T.HELL_STEP, riserTex: T.HELL_STEP, stair: [0, -1] },
  s: { solid: false, height: 0, ceil: 0, floorTex: T.HELL_STEP, riserTex: T.HELL_STEP, stair: [0, 1] },
  '>': { solid: false, height: 0, ceil: 0, floorTex: T.HELL_STEP, riserTex: T.HELL_STEP, stair: [1, 0] },
  '<': { solid: false, height: 0, ceil: 0, floorTex: T.HELL_STEP, riserTex: T.HELL_STEP, stair: [-1, 0] },
};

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
  theme: {
    fog: [0.088, 0.024, 0.016],
    fogDensity: 0.02,
    ambient: [0.215, 0.128, 0.108],
    moonDir: [0.3, 0.8, 0.5],
    moonCol: [0.36, 0.16, 0.085],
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
      P.push({ sprite, x, y: a.baseAt(x, z) + ceil, z, w, hang: true });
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
    one('hschaedel', 35, 74.5, 3.6, { far: true, glow: 0.12 });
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

    // ---- die Seelenschmiede im Westen: Ambosse, an denen noch Klingen glühen, Ketten von der Decke
    one('hamboss', 6.5, 28.5, 1.0, { glow: 0.3 });
    one('hamboss', 7.5, 36.4, 1.0, { glow: 0.3 });
    one('hamboss', 6.5, 51.5, 1.0, { glow: 0.3 });
    one('hamboss', 10.5, 47.6, 1.0, { glow: 0.3 });
    for (const [x, z] of [
      [6.5, 31.5],
      [7.5, 39.5],
      [6.5, 48.4],
      [7.5, 55.5],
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
