// Arena 2: die Glutkrypta – die Grablege der Aschekönige.
import { UNLOCK_WAVE } from '../data/waves';
import { MASK_W, T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { ArenaDef, FixedLight, LightDef, PropDef } from '../arena-def';
import { type CellType, type Seg, h2 } from '../arena';
import { AMBER, CYAN, VIOLET, torch } from './common';

export const EMBER: RGB = [1.0, 0.42, 0.1];
export const VAULT_H = 2.5;

export const basaltBase = (x: number, z: number): number => {
  const r = h2(x * 3 + 1, z * 5 + 2);
  return r < 0.1 ? T.EMBER_RUNE : r < 0.26 ? T.BASALT_CRACK : T.BASALT;
};
export const basaltMid = (x: number, z: number): number => (h2(x * 7 + 3, z * 3 + 5) < 0.14 ? T.BASALT_CRACK : T.BASALT2);
export const ashMix = (x: number, z: number): number => {
  const r = h2(x + 11, z + 7);
  return r < 0.5 ? T.ASH : r < 0.82 ? T.ASH2 : T.ASH3;
};

/**
 * Drei Ebenen um einen Krater. Unten kocht der Glutsee, darin die Insel aus Obsidian mit dem Altar. Eine Ebene höher
 * laufen Gewölbe um den See: die Südhalle, zwei Galerien – von je einer Glutrinne geteilt – und im Norden der offene
 * Wandelgang. Von dort steigt die Freitreppe zum Vorhof, wo die Totenmaske des ersten Aschekönigs in die Wand gehauen
 * ist: aus ihren Augen stürzt die Glut, ihr Mund ist das Tor zur Halle der Könige. In die Halle führen auch zwei
 * Seitentüren, von der Urnenhalle im Westen und der Zisterne im Osten – so schließt sich auf jeder Seite ein Rundweg.
 * Zur Insel hinab gehen vier Stege: zwei breite aus Stein in der Achse, zwei schmale Roste, gegeneinander versetzt.
 *
 * Kartenzeichen:
 *   # Mauer              N Q A M Schauseite (immer höher)     Y Glutfall aus den Augen   G Tor
 *   , Galerie, Südhalle  P Pfeiler     b Brüstung darin       S Sarkophag                a Grabnische
 *   . unter freiem Himmel              q Brüstung im Freien   D Sockel an der Freitreppe  ^ Freitreppe
 *   ~ Glutsee            v Glutrinne im Freien   w ... unter dem Gewölbe    F Glutfall (Wand)
 *   g Rost   + Rost unter dem Gewölbe   = Steinsteg   n x [ ] Treppen vom Ufer zu den Stegen – vier schmale führen in den
 *   See: dort kommt heraus, wer hineinfällt
 *   o Obsidian  : Runenring   B Altar   I Stele   R r Säulenstümpfe im See
 *   ; Urnenhalle   u Urnenregal    z Zisterne   % ihr Becken   C Säule darin    > ) < ( Treppen zur Halle   d Seitentür
 *   m Königshalle  p Prunkweg   c Thronstufe   K Säule   s Sockel der Könige   h Thron   L Glutbecken   f Glutvorhang   H Mauer
 */
const MAP = [
  '##############HHHHHHHHffffHHHHHHHH##############',
  '##############HsmmmmccLLLLccmmmmsH##############',
  '##############HsmmmmccchhcccmmmmsH##############',
  '##############HsmmmmccccccccmmmmsH##############',
  '##############HmmmmKmmppppmmKmmmmH##############',
  '##############HsmmmmmmppppmmmmmmsH##############',
  '###;;;;;;;;;;#HsmmmmmmppppmmmmmmsH#zzzzzzzzzz###',
  '###;;;;;;;;;;#HsmmmmmmppppmmmmmmsH#zzzzzzzzzz###',
  '###;;;;;;;;>)ddmmmmKmmppppmmKmmmmdd(<zzzzzzzz###',
  '###;;u;;u;;>)ddmmmmmmmppppmmmmmmmdd(<zzzzzzzz###',
  '###;;u;;u;;;;#HmmsssmmppppmmsssmmH#zzz%%%%%%z###',
  '###;;u;;u;;;;NQQAAMMMMGGGGMMMMAAQQNzzz%C%%C%z###',
  '###;;;;;;;;;;NQQAAMMMYGGGGYMMMAAQQNzzz%%%%%%z###',
  '###;;;;;;;;;;##......v....v......##zzz%%%%%%z###',
  '###;;u;;;u;;;##......g....g......##zzz%%%%%%z###',
  '###;;u;;;u;;;##......g....g......##zzz%C%%C%z###',
  '###;;u;;;u;;;##qq....v....v....qq##zzz%%%%%%z###',
  '###;;;;;;;;;;##DD^^^^v^^^^v^^^^DD##zzzzzzzzzz###',
  '###;;;;;;;;;;##DD^^^^v^^^^v^^^^DD##zzzzzzzzzz###',
  '#####,,,,,,,,P.......v....v.......P,,,,,,,,#####',
  '#####,,,,,,,,,.......g....g.......,,,,,,,,,#####',
  '#####,,,,,,,,,.......g....g.......,,,,,,,,,#####',
  '#####,,,P,,,,,.qq.qq.v....v.qq.qq.,,,,,P,,,#####',
  '#####,,,,,,,,P~~~~~~~~nnnn~~~~~~~~P,,,,,,,,#####',
  '###Sa,,,,,S,,b~~~R~~~~nnnn~~R~~~~~b,,S,,,,,aS###',
  '###Sa,,,,,S,,b~~~~~~~~====~~~~r~~~b,,S,,,,,aS###',
  '###Sa,,,,,,,,,[[~~~~~~====~~~~~~]],,,,,,,,,aS###',
  '#####,,,P,,,,P~~~~~~~~====~~~~~~~~P,,,,P,,,#####',
  '#####,,,,,,,,,~~~~~~~oooooo~gggg]],,,,,,,,,#####',
  '#####,,,,,,,,b~~~~~~oooooooogggg]],,,,,,,,,#####',
  '#####,,,,,,,,b~~~~~ooI::::Ioo~~~~~b,,,,,,,,#####',
  '#####,,,,,,,,P~~~r~oo:oooo:oo~~~~~P,,,,,,,,#####',
  '####Fwwww+++ww~~~~~oo:oBBo:oo~~~~~ww+++wwwwF####',
  '####Fwwww+++ww~~~~~oo:oBBo:oo~~~~~ww+++wwwwF####',
  '#####,,,,,,,,P~~~~~oo:oooo:oo~~r~~P,,,,,,,,#####',
  '#####,,,,,,,,b~~~~~ooI::::Ioo~~~~~b,,,,,,,,#####',
  '#####,,,,,,,,,[[ggggoooooooo~~~~~~b,,,,,,,,#####',
  '###Sa,,,,,,,,,[[gggg~oooooo~~~~~~~,,,,,,,,,aS###',
  '###Sa,,,P,,,,P~~~~~~~~====~~~~~~~~P,,,,P,,,aS###',
  '###Sa,,,,,,,,b~~~~r~~~====~~~R~~~~b,,,,,,,,aS###',
  '#####,,,,,S,,,[[~~~~~~====~~~~~~]],,,S,,,,,#####',
  '#####,,,,,S,,b~~~~~~~~xxxx~~~~~~~~b,,S,,,,,#####',
  '#####,,,,,,,,P~~~~~~~~xxxx~~~~~~~~P,,,,,,,,#####',
  '#####,,,P,,,,,b,bPb,bP,,,,Pb,bPb,b,,,,,P,,,#####',
  '#####,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#####',
  '#####,,,,,SS,,,,,,,,,,,,,,,,,,,,,,,,SS,,,,,#####',
  '#####,,,,S,,,P,,,,P,,,,,,,,,,P,,,,P,,,S,,,,#####',
  '#####,,,,,,,,,,SS,,,,,,,,,,,,,,SS,,,,,,,,,,#####',
  '#####,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#####',
  '#########aaa###aaa############aaa###aaa#########',
  '#########SSS###SSS############SSS###SSS#########',
  '################################################',
  '################################################',
];
/** Mittelachse */
const C = 24;
/** Höhen dazu, in Viertelschritten: der See 0, die Gewölbe 4, Vorhof und Königshalle 8, der Thron eine Stufe darüber */
const HEIGHTS = [
  '444444444444448888888888888888888844444444444444',
  '444444444444448888889999999988888844444444444444',
  '444444444444448888889999999988888844444444444444',
  '444444444444448888889999999988888844444444444444',
  '444444444444448888888888888888888844444444444444',
  '444444444444448888888888888888888844444444444444',
  '444444444444448888888888888888888844444444444444',
  '444444444444448888888888888888888844444444444444',
  '444444444444688888888888888888888886444444444444',
  '444444444444688888888888888888888886444444444444',
  '444444444444448888888888888888888844444444444444',
  '444444444444448888888888888888888844444444444444',
  '444444444444448888888888888888888844444444444444',
  '444444444444444888888888888888888444444444444444',
  '444444444444444888888888888888888444444444444444',
  '444444444444444888888888888888888444444444444444',
  '444444444444444888888888888888888444444444444444',
  '444444444444444446666666666666644444444444444444',
  '444444444444444444444444444444444444444444444444',
  '444444444444444444444444444444444444444444444444',
  '444444444444444444444444444444444444444444444444',
  '444444444444444444444444444444444444444444444444',
  '444444444444444444444444444444444444444444444444',
  '444444444444440000000022220000000044444444444444',
  '444444444444440000000000000000000044444444444444',
  '444444444444440000000000000000000044444444444444',
  '444444444444442000000000000000000244444444444444',
  '444444444444440000000000000000000044444444444444',
  '444444444444440000000000000000000244444444444444',
  '444444444444440000000000000000000244444444444444',
  '444444444444440000000000000000000044444444444444',
  '444444444444440000000000000000000044444444444444',
  '444444444444440000000000000000000044444444444444',
  '444444444444440000000000000000000044444444444444',
  '444444444444440000000000000000000044444444444444',
  '444444444444440000000000000000000044444444444444',
  '444444444444442000000000000000000044444444444444',
  '444444444444442000000000000000000044444444444444',
  '444444444444440000000000000000000044444444444444',
  '444444444444440000000000000000000044444444444444',
  '444444444444442000000000000000000244444444444444',
  '444444444444440000000000000000000044444444444444',
  '444444444444440000000022220000000044444444444444',
  '444444444444444444444444444444444444444444444444',
  '444444444444444444444444444444444444444444444444',
  '444444444444444444444444444444444444444444444444',
  '444444444444444444444444444444444444444444444444',
  '444444444444444444444444444444444444444444444444',
  '444444444444444444444444444444444444444444444444',
  '444444444444444444444444444444444444444444444444',
  '444444444444444444444444444444444444444444444444',
  '444444444444444444444444444444444444444444444444',
  '444444444444444444444444444444444444444444444444',
];
/** Galerien und Wandelgang; Vorhof und Königshalle */
const MID = 1,
  TOP = 2;

const at = (x: number, z: number): string => MAP[z]?.[x] ?? '#';

// ---------------------------------------------------------------- Böden

const pave = (x: number, z: number): number => {
  const r = h2(x + 5, z + 11);
  // glimmende Fugen nur dort, wo die Glut nahe ist
  return T.KR_PAVE0 + (r < 0.32 ? 0 : r < 0.62 ? 2 : r < 0.8 ? 4 : r < 0.9 ? 1 : 3);
};
/** unter freiem Himmel: oben der helle Stein der Könige, auf dem Wandelgang Aschepflaster */
const open = (x: number, z: number): number => (z < 17 ? (h2(x + 1, z + 7) < 0.6 ? T.KR_FORE : T.KR_FORE2) : pave(x, z));
const glass = (x: number, z: number): number => (h2(x + 3, z + 17) < 0.24 ? T.KR_OBS2 : T.KR_OBS);
/** Seiten der Zelle, an denen das Becken endet: dort sitzt der Randstein */
const pool = (x: number, z: number): number => {
  const w = (c: string): boolean => c === '%' || c === 'C';
  return T.KR_POOL0 + ((w(at(x, z - 1)) ? 0 : 1) | (w(at(x + 1, z)) ? 0 : 2) | (w(at(x, z + 1)) ? 0 : 4) | (w(at(x - 1, z)) ? 0 : 8));
};
/** Im Becken steht das Wasser knöcheltief – auf dem Randstein nicht */
const wet = (x: number, z: number): boolean => x > 38.25 && x < 43.75 && z > 10.25 && z < 16.75;
const hall = (x: number, z: number): number => ((x + z) & 1 ? T.KR_HALL : T.KR_HALL2);
const path = (x: number): number => (x === C - 2 ? T.KR_PATH_L : x === C + 1 ? T.KR_PATH_R : T.KR_PATH);

// ---------------------------------------------------------------- Mauern

/** So hoch stehen Mauern und Arkaden rings um den See: oben schließt der Fries mit den Königsmasken ab */
const RING_H = 4;
/** In welchem Raum steht, wer die Mauer (x,z) aus der Richtung (dx,dz) ansieht? */
const room = (x: number, z: number, dx: number, dz: number): string => at(x - dx, z - dz);
const wall = (level: number) => (x: number, z: number, dx: number, dz: number): number => {
  const c = room(x, z, dx, dz);
  const r = h2(x * 7 + 3 + level * 13, z * 3 + 5);
  if (';)>'.includes(c)) return level > 1 ? T.BASALT2 : r < 0.42 ? T.KR_URNS : r < 0.7 ? T.KR_URNS2 : T.KR_URNS3;
  if ('z%<('.includes(c)) return level === 0 ? basaltBase(x, z) : level === 1 ? T.KR_BLIND : T.BASALT2;
  if (c === '.') return z < 19 ? (level === 3 ? T.KR_FRIES : T.KR_FACE) : basaltMid(x, z);
  if (c === 'a') return level === 0 ? T.KR_URNS2 : T.BASALT2;
  if (level === 0) return r < 0.2 ? T.KR_FLAME : r < 0.42 ? T.KR_URNS2 : basaltBase(x, z);
  return level === 1 ? (r < 0.3 ? T.KR_BLIND_LIT : T.KR_BLIND) : basaltMid(x, z);
};
const attic = (x: number, z: number): number => ((x + z) % 3 === 0 ? T.KR_ATTIC : T.KR_ATTIC_LIT);
const UPPER: Seg[] = [
  { y0: VAULT_H, y1: 3, tex: T.EMBER_TRIM },
  { y0: 3, y1: RING_H, tex: attic },
];
/** derselbe Sturz, gezählt vom Nullpunkt statt vom Boden der Galerie: so will ihn der Block unter dem Dach */
const UPPER_ABS: Seg[] = UPPER.map((s) => ({ ...s, y0: s.y0 + MID, y1: s.y1 + MID }));

const HALL_H = 4.5;
/** Wand der Königshalle in der Höhe y (nach innen) */
const inner = (y: number): number => (y === 0 ? T.KR_HALLW : y < 4 ? T.KR_HALLW2 : T.KR_HALLW3);
/** Schauseite von der Höhe h: `mask` = hier ist die Totenmaske eingesetzt; nach innen die Wand der Halle */
const front = (h: number, from = 0, mask = false): Seg[] => {
  const segs: Seg[] = [];
  for (let y = Math.floor(from); y < h; y++) {
    segs.push({
      y0: Math.max(y, from),
      y1: y + 1,
      tex: (x, _z, dx, dz) => {
        if (dz === 1) return inner(y);
        if (mask && dz === -1) return T.KR_MASK + (h - 1 - y) * MASK_W + (x - C + MASK_W / 2);
        return y === h - 1 ? T.KR_FRIES : dx === 0 && (x === 14 || x === 17 || x === 30 || x === 33) ? T.KR_LISENE : T.KR_FACE;
      },
    });
  }
  return segs;
};
const MASK_TOP = 10;

const block = (h: number, side: number, top: number, more: Partial<CellType> = {}): CellType => ({ solid: true, height: h, ceil: 0, segs: [{ y0: 0, y1: h, tex: side }], topTex: top, ...more });
const stump = (h: number): CellType =>
  block(h, 0, T.KR_STUMPTOP, {
    footTex: T.LAVARIM,
    segs: [
      { y0: 0, y1: 1, tex: T.KR_STUMP },
      { y0: 1, y1: h, tex: T.KR_STUMP2 },
    ],
  });
const stairs = (dx: number, dz: number, more: Partial<CellType> = {}): CellType => ({ solid: false, height: 0, ceil: 0, floorTex: T.KR_STEP, riserTex: T.KR_RISER, stair: [dx, dz], ...more });
const vaulted = (floorTex: CellType['floorTex'], ceil = VAULT_H, more: Partial<CellType> = {}): CellType => ({
  solid: false,
  height: 0,
  ceil,
  floorTex,
  ceilTex: T.VAULT,
  over: RING_H,
  lintel: ceil > VAULT_H ? [UPPER[1]] : UPPER,
  ...more,
});

const CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: RING_H,
    ceil: 0,
    segs: [0, 1, 2, 3].map((k) => ({ y0: k, y1: k + 1, tex: wall(k) })),
  },
  P: {
    solid: true,
    height: RING_H,
    ceil: 0,
    segs: [{ y0: 0, y1: 1, tex: T.KR_PIER }, { y0: 1, y1: 2, tex: T.KR_PIER2 }, { y0: 2, y1: VAULT_H, tex: T.KR_PIER3 }, ...UPPER],
  },
  F: {
    solid: true,
    height: RING_H,
    ceil: 0,
    footTex: T.LAVAFALL,
    segs: [
      // (die Lippe ist eine ganze Kachel: sie muss auf einer ganzen Höhe beginnen)
      { y0: 0, y1: 2, tex: T.LAVAFALL },
      { y0: 2, y1: 3, tex: T.FALLMOUTH },
      { y0: 3, y1: RING_H, tex: T.BASALT2 },
    ],
  },
  // ---- Schauseite
  N: { solid: true, height: 5, ceil: 0, segs: front(5) },
  Q: { solid: true, height: 6, ceil: 0, segs: front(6) },
  A: { solid: true, height: 8, ceil: 0, segs: front(8) },
  M: { solid: true, height: MASK_TOP, ceil: 0, segs: front(MASK_TOP, 0, true) },
  Y: { solid: true, height: MASK_TOP, ceil: 0, footTex: T.LAVAFALL, segs: [{ y0: 0, y1: 6, tex: T.LAVAFALL }, ...front(MASK_TOP, 6, true)] },
  G: { solid: false, height: 0, ceil: VAULT_H, floorTex: path, ceilTex: T.KR_COFFER, over: MASK_TOP, lintel: front(MASK_TOP, VAULT_H, true) },
  // ---- niedrige Blöcke
  b: block(0.5, T.KR_BALU, T.KR_CAP, { roofTex: T.VAULT, roofY: MID + VAULT_H, over: RING_H, lintel: UPPER_ABS }),
  q: block(0.5, T.KR_BALU, T.KR_CAP),
  D: block(1.5, 0, T.KR_CAP, {
    segs: [
      { y0: 0, y1: 1, tex: T.KR_RETAIN },
      { y0: 1, y1: 1.5, tex: T.KR_SOCKEL },
    ],
  }),
  S: block(0.5, T.SARC, T.SARCTOP, { roofTex: T.VAULT, over: RING_H, lintel: UPPER }),
  u: block(2, T.KR_URNS, T.KR_CAP, {
    roofTex: T.VAULT,
    segs: [
      { y0: 0, y1: 1, tex: (x, z) => (z & 1 ? T.KR_URNS2 : x & 1 ? T.KR_URNS3 : T.KR_URNS) },
      { y0: 1, y1: 2, tex: (x, z) => (z & 1 ? T.KR_URNS : T.KR_URNS2) },
    ],
  }),
  s: block(0.5, T.KR_SOCKEL, T.KR_CAP, { roofTex: T.KR_COFFER }),
  h: block(0.5, T.KR_SOCKEL, T.KR_CAP, { roofTex: T.KR_COFFER }),
  I: block(1.5, T.OBSIDIAN, T.KR_OBS),
  R: stump(1.25),
  r: stump(2),
  // ---- Königshalle
  H: {
    solid: true,
    height: 5.5,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.KR_HALLW },
      { y0: 1, y1: 4, tex: T.KR_HALLW2 },
      { y0: 4, y1: HALL_H, tex: T.KR_HALLW3 },
      { y0: HALL_H, y1: 5.5, tex: T.KR_FACE },
    ],
  },
  f: { solid: true, height: 5.5, ceil: 0, footTex: T.LAVAFALL, segs: [{ y0: 0, y1: 4, tex: T.LAVAFALL }, { y0: 4, y1: HALL_H, tex: T.KR_HALLW3 }, { y0: HALL_H, y1: 5.5, tex: T.KR_FACE }] },
  K: {
    solid: true,
    height: HALL_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.KR_COL },
      { y0: 1, y1: 4, tex: T.KR_SHAFT },
      { y0: 4, y1: HALL_H, tex: T.KR_CAPITAL },
    ],
  },
  m: { solid: false, height: 0, ceil: HALL_H, floorTex: hall, ceilTex: T.KR_COFFER },
  p: { solid: false, height: 0, ceil: HALL_H, floorTex: path, ceilTex: T.KR_COFFER },
  c: { solid: false, height: 0, ceil: HALL_H - 0.25, floorTex: T.KR_DAIS, ceilTex: T.KR_COFFER, riserTex: T.KR_RISER },
  L: { solid: false, height: 0, ceil: HALL_H - 0.25, floorTex: T.LAVA, ceilTex: T.KR_COFFER, lava: true },
  d: {
    solid: false,
    height: 0,
    ceil: VAULT_H,
    floorTex: T.KR_DAIS,
    ceilTex: T.VAULT,
    over: 5.5,
    lintel: [
      { y0: VAULT_H, y1: 3, tex: T.EMBER_TRIM },
      { y0: 3, y1: 4, tex: T.KR_HALLW2 },
      { y0: 4, y1: HALL_H, tex: T.KR_HALLW3 },
      { y0: HALL_H, y1: 5.5, tex: T.KR_FACE },
    ],
  },
  // ---- im Freien
  '.': { solid: false, height: 0, ceil: 0, floorTex: open },
  '^': stairs(0, -1),
  n: stairs(0, -1),
  x: stairs(0, 1),
  '[': stairs(-1, 0),
  ']': stairs(1, 0),
  '~': { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true },
  v: { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true, riserTex: T.LAVAFALL },
  g: { solid: false, height: 0, ceil: 0, floorTex: T.GRATE },
  '=': { solid: false, height: 0, ceil: 0, floorTex: T.KR_BRIDGE },
  o: { solid: false, height: 0, ceil: 0, floorTex: glass },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.KR_OBS_RUNE },
  // ---- unter dem Gewölbe
  ',': vaulted(pave),
  a: vaulted(T.KR_DAIS, 2, { lintel: [{ y0: 2, y1: VAULT_H, tex: T.BASALT2 }, ...UPPER] }),
  w: vaulted(T.LAVA, VAULT_H, { lava: true, riserTex: T.LAVAFALL }),
  '+': vaulted(T.GRATE),
  ';': vaulted(pave, 3),
  z: vaulted((x, z) => (h2(x + 1, z + 7) < 0.5 ? T.KR_FORE : T.KR_FORE2), 3),
  '%': vaulted(pool, 3),
  C: {
    solid: true,
    height: RING_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.OBSIDIAN },
      { y0: 1, y1: 3, tex: T.OBSIDIAN2 },
      { y0: 3, y1: RING_H, tex: T.BASALT },
    ],
  },
  '>': stairs(1, 0, { ceil: 3, ceilTex: T.VAULT, over: RING_H, lintel: [UPPER[1]] }),
  ')': stairs(1, 0, { ceil: 2.5, ceilTex: T.VAULT, over: RING_H - 0.5, lintel: [{ y0: 2.5, y1: 3.5, tex: attic }] }),
  '<': stairs(-1, 0, { ceil: 3, ceilTex: T.VAULT, over: RING_H, lintel: [UPPER[1]] }),
  '(': stairs(-1, 0, { ceil: 2.5, ceilTex: T.VAULT, over: RING_H - 0.5, lintel: [{ y0: 2.5, y1: 3.5, tex: attic }] }),
};

// ---------------------------------------------------------------- Licht

const dim = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
/** Licht aus Flammen, die als Requisite dastehen, und aus der Glut (sprite '' = hier nur der Schein) */
const shine = (x: number, y: number, z: number, radius: number, col: RGB, k: number): LightDef => ({ x, y, z, radius, col: dim(col, k), sprite: '', sx: x, sy: 0, sz: z, phase: x * 1.7 + z });

/** Ampeln unter dem Gewölbe der Galerien und der Südhalle (Westhälfte; im Osten hängen sie spiegelbildlich) */
const LAMPS: [number, number][] = [
  [9.5, 20.7],
  [9.5, 29.5],
  [9.5, 36],
  [6.6, 44.6],
  [15.5, 45.2],
  [20.4, 45.6],
];
/** Feuerschalen: Ort und Farbe (h = heiß, k = kalt) */
const BOWLS: [number, number, number, 'h' | 'k'][] = [
  // Königshalle: beiderseits des Throns, vor den Säulen und am Tor
  [21.4, TOP + 0.25, 3.4, 'h'],
  [18.9, TOP, 5.8, 'h'],
  [21, TOP, 10.4, 'h'],
  // Urnenhalle
  [7, MID, 12.6, 'h'],
];

function lights(): LightDef[] {
  const L: LightDef[] = [];
  /** Fackel samt Gegenstück auf der anderen Seite */
  const pair = (x: number, z: number, dx: number, dz: number, kind: 'c' | 'o', y: number): void => void L.push(torch(x, z, dx, dz, kind, y), torch(2 * C - x, z, -dx, dz, kind, y));
  const both = (x: number, y: number, z: number, radius: number, col: RGB, k: number): void => void L.push(shine(x, y, z, radius, col, k), shine(2 * C - x, y, z, radius, col, k));
  // Kristall über dem Altar
  L.push({ x: C, y: 1.5, z: 33, radius: 9, col: VIOLET, sprite: 'crystal', sx: C, sy: 0.72, sz: 33, phase: 0 });
  // Glutfälle: in den Galerien, aus den Augen der Maske, hinter dem Thron
  both(5.9, MID + 1.2, 33, 8.5, EMBER, 1.4);
  both(21.5, TOP + 3.4, 14.2, 8, EMBER, 0.7);
  L.push(shine(C, TOP + 2.2, 1.9, 9, EMBER, 1.5));
  // die Becken an der Freitreppe
  both(16, TOP + 1.7, 18.4, 9, AMBER, 1.3);
  // kalte Flammen an den Säulen der Galerien, dem Raum zugewandt – und an den Außenwänden
  pair(13, 23.5, -1, 0, 'c', MID + 1);
  pair(13, 31.5, -1, 0, 'c', MID + 1);
  pair(13, 38.5, -1, 0, 'c', MID + 1);
  pair(5, 22.5, 1, 0, 'c', MID + 0.82);
  pair(5, 41.5, 1, 0, 'c', MID + 0.82);
  pair(12.5, 49, 0, -1, 'c', MID + 0.82);
  for (const [x, z] of LAMPS) both(x, MID + 1.5, z, 5.6, AMBER, 0.85);
  for (const [x, y, z, k] of BOWLS) {
    if (z === 12.6) L.push(shine(x, y + 1.3, z, 6.5, AMBER, 1.1));
    else both(x, y + 1.3, z, 6, k === 'h' ? AMBER : CYAN, 0.95);
  }
  // Urnenhalle: Glut in den Fächern; Zisterne: kaltes Feuer am Becken
  L.push(shine(4.4, MID + 1.3, 8.4, 6.5, AMBER, 0.95), shine(11.2, MID + 1.3, 16.6, 6.5, AMBER, 0.95), shine(10.2, MID + 1.6, 8.6, 6.5, EMBER, 1.1));
  L.push(shine(41, MID + 1.5, 13.5, 7.5, CYAN, 1.5), shine(37.2, MID + 1.3, 17.4, 6.5, CYAN, 1.15), shine(43.6, MID + 1.3, 7.4, 6.5, CYAN, 1.15));
  return L;
}

/** Festes Licht: der Feuerschein, der die Totenmaske von unten herausholt, und kaltes Mondlicht auf ihrer Krone */
function fixed(): FixedLight[] {
  const L: FixedLight[] = [];
  const spot = (x: number, y: number, z: number, dx: number, dy: number, dz: number, cone: number, radius: number, col: RGB, k: number): void => {
    const l = Math.hypot(dx, dy, dz);
    L.push({ x, y, z, radius, col: dim(col, k), dir: [dx / l, dy / l, dz / l], cone });
  };
  for (const s of [-1, 1]) {
    spot(C + s * 2.5, TOP + 1.3, 16.2, s * 0.1, 1, -0.6, 0.95, 14, EMBER, 2.0);
    spot(C + s * 7, TOP + 1, 16.4, 0, 1, -0.65, 1.0, 12, EMBER, 1.6);
    // die Augen leuchten auf Vorhof, Treppe und Wandelgang hinaus
    spot(C + s * 2.5, TOP + 6.6, 13.6, s * 0.12, -1, 1, 0.6, 14, [1, 0.5, 0.14], 0.9);
    // Mondlicht streift Stirn und Wangen
    spot(C + s * 6, TOP + 9.5, 19, -s * 0.2, -0.3, -1, 0.95, 14, [0.42, 0.46, 0.8], 1.9);
    // in der Halle fällt der Schein des Vorhangs an den Säulen vorbei den Prunkweg hinab
    spot(C + s * 1.4, TOP + 3.6, 1.2, s * 0.2, -0.6, 1, 0.8, 11, EMBER, 1.2);
    // jeder König bekommt sein eigenes Licht von unten
    for (const z of [2.5, 6.5]) spot(C + s * 6.6, TOP + 0.4, z, s, 0.9, 0, 0.8, 5.5, [1, 0.5, 0.16], 1.0);
    spot(C + s * 5.5, TOP + 0.4, 8.2, 0, 0.9, 1, 0.8, 5.5, [1, 0.5, 0.16], 1.0);
  }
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
  /** steht oder hängt flach an einer Wand */
  const panel = (sprite: string, x: number, y: number, z: number, w: number, face: [number, number], more: Partial<PropDef> = {}): void => void P.push({ sprite, x, y, z, w: px(w), face, ...more });
  const far = { far: true };
  const wax: Partial<PropDef> = { frames: 3, rate: 8, tint: [0.62, 0.56, 0.5] };
  const fire = (phase: number): Partial<PropDef> => ({ frames: 4, rate: 9, phase });

  // ---- Schauseite: der Zackenkranz über der Maske, Banner an den Flanken
  panel('kr_krone', C, TOP + MASK_TOP, 13.02, 384, SOUTH, far);
  for (const s of [-1, 1]) {
    const m = (x: number): number => C + s * (C - x);
    const E = s < 0 ? EAST : WEST,
      W = s < 0 ? WEST : EAST;
    panel('kr_banner', m(16.9), TOP + 5.4, 13.05, 36, SOUTH, { ...far, hang: true, frames: 4, rate: 3, phase: s, wind: true });
    panel('kr_banner', m(15.5), TOP + 4, 13.05, 36, SOUTH, { ...far, hang: true, frames: 4, rate: 3, phase: s + 2, wind: true });
    // Wächter und Feuerbecken zu beiden Seiten der Freitreppe
    put('kr_waechter', m(16), TOP + 0.5, 16.5, 64, far);
    put('kr_becken', m(16), TOP + 0.5, 18.1, 84, { ...far, ...fire(s) });
    // wo die Glut aus den Augen aufschlägt und wo sie in den See stürzt
    put('kr_gischt', m(21.5), TOP - 0.25, 13.2, 48, fire(s));
    put('kr_gischt', m(21.5), -0.25, 23.3, 48, fire(s + 1));
    put('kr_gischt', m(5.35), MID - 0.25, 33, 48, fire(s + 2));
    put('kr_gischt', m(14.4), -0.25, 33, 48, fire(s + 3));
    P.push({ sprite: '', x: m(21.5), y: TOP, z: 13.4, w: 0, emit: 'fume' }, { sprite: '', x: m(6), y: MID, z: 33, w: 0, emit: 'fume' });

    // ---- Maßwerk in den Arkaden, dem See zugewandt
    for (const z of [21.5, 25.5, 29.5, 36.5, 40.5]) panel('kr_bogen3', m(13.97), MID + VAULT_H, z, 96, E, { hang: true });
    for (const x of [15.5, 19.5]) panel('kr_bogen3', m(x), MID + VAULT_H, 43.03, 96, NORTH, { hang: true });

    // ---- Galerien und Südhalle
    for (const [x, z] of LAMPS) put('kr_ampel', m(x), MID + VAULT_H, z, 26, { hang: true, ...fire(x + z) });
    // Könige auf ihren Sarkophagen: in den Nischen ...
    for (const z of [25.5, 38.5]) {
      panel('kr_liegend', m(3.5), MID + 0.5, z, 62, E);
      put('kh_kerzen', m(4.4), MID, z - 1.1, 38, { ...wax, phase: z });
      panel('kr_maske', m(3.04), MID + 1.15, z, 30, E, { glow: 0.12 });
    }
    for (const x of [10.5, 16.5]) {
      panel('kr_liegend', m(x), MID + 0.5, 50.5, 62, NORTH);
      put('kh_kerzen', m(x + 1.1), MID, 49.6, 38, { ...wax, phase: x });
      panel('kr_maske', m(x), MID + 1.15, 50.96, 30, NORTH, { glow: 0.12 });
    }
    // ... und frei im Raum
    panel('kr_liegend', m(11), MID + 0.5, 45.5, 62, NORTH);
    panel('kr_liegend', m(16), MID + 0.5, 47.5, 62, NORTH);
    panel('kr_liegend', m(10.5), MID + 0.5, 25, 62, E);
    panel('kr_liegend', m(10.5), MID + 0.5, 41, 62, W);
    for (const [k, x, z] of [
      [0, 5.5, 27.6],
      [1, 5.6, 30.6],
      [2, 6.3, 28.2],
      [0, 12.5, 48.4],
      [1, 13.2, 48.5],
      [2, 7.6, 48.4],
      [1, 5.5, 19.5],
      [0, 6.2, 19.5],
      [2, 5.5, 34.6],
    ]) {
      put('kr_urne' + k, m(x), MID, z, 26);
    }
    put('kr_asche0', m(12.2), MID, 44, 46);
    put('kr_asche1', m(6.2), MID, 47.4, 46);
    put('kr_asche0', m(6.4), MID, 40.4, 46);
    put('kr_asche1', m(14.8), MID, 20.2, 46);

    // ---- Königshalle: sechs Aschekönige, Banner zwischen den Säulen, Feuerschalen
    panel('kr_koenig' + (s < 0 ? 0 : 1), m(15.35), TOP + 0.5, 2.5, 92, E);
    panel('kr_koenig' + (s < 0 ? 1 : 2), m(15.35), TOP + 0.5, 6.5, 92, E);
    panel('kr_koenig0', m(18.5), TOP + 0.5, 10.65, 92, NORTH);
    panel('kr_banner', m(19.5), TOP + 4.2, 5.05, 36, SOUTH, { hang: true, frames: 4, rate: 1.4, phase: s });
    panel('kr_banner', m(19.5), TOP + 4.2, 9.05, 36, SOUTH, { hang: true, frames: 4, rate: 1.4, phase: s + 1 });
    panel('kr_banner', m(17.4), TOP + 4.3, 1.04, 36, SOUTH, { hang: true, frames: 4, rate: 1.4, phase: s + 2 });
    put('kr_ampelh', m(21.4), TOP + HALL_H, 7, 26, { hang: true, ...fire(s) });
  }
  // die Schale in den Händen zweier Könige brennt
  for (const [x, z] of [
    [32.55, 2.5],
    [15.45, 6.5],
  ]) {
    put('kr_flamme', x, TOP + 0.5 + 1.68, z, 28, fire(x));
  }
  for (const [x, y, z, k] of BOWLS) {
    put(k === 'h' ? 'kr_schale' : 'kr_kalt', x, y, z, 40, fire(x));
    if (z !== 12.6) put(k === 'h' ? 'kr_schale' : 'kr_kalt', 2 * C - x, y, z, 40, fire(x + 1));
  }
  panel('kr_bogen4', C, MID + VAULT_H, 43.03, 128, NORTH, { hang: true });
  panel('kr_thron', C, TOP + 0.25, 3.03, 112, SOUTH);
  put('kr_gischt', 23, TOP, 1.15, 48, fire(0));
  put('kr_gischt', 25, TOP, 1.15, 48, fire(1));
  // Opfergaben vor dem Thron
  put('kr_urne1', 22.6, TOP + 0.25, 3.7, 26);
  put('kr_urne0', 25.5, TOP + 0.25, 3.6, 26);
  // verschlossene Südwand: drei Masken über Kerzen
  for (const k of [-1, 0, 1]) panel('kr_maske', C + k * 1.7, MID + 1.3, 48.96, 30, NORTH, { glow: 0.12 });
  for (const k of [-1, 0, 1]) put('kh_kerzen', C + k * 1.7, MID, 48.6, 38, { ...wax, phase: k });

  // ---- Insel: Asche und Schwerter um die Stelen
  put('kr_asche1', 20.9, 0, 36.2, 46);
  put('kr_asche0', 27.3, 0, 36.4, 46);
  put('kr_asche0', 27.6, 0, 29.6, 46);

  // ---- Urnenhalle: Regale voller Urnen, Kerzen, Asche
  for (const [k, x, z] of [
    [0, 3.5, 6.6],
    [1, 4.2, 6.5],
    [2, 9.8, 6.5],
    [0, 10.6, 6.6],
    [1, 3.5, 12.6],
    [2, 12.5, 13.5],
    [0, 12.4, 14.3],
    [1, 12.5, 17.5],
    [0, 3.5, 17.4],
  ]) {
    put('kr_urne' + k, x, MID, z, 26);
  }
  put('kr_ampel', 10.2, MID + 3, 8.6, 26, { hang: true, ...fire(2) });
  put('kr_asche0', 6.8, MID, 7.2, 46);
  put('kr_asche1', 8, MID, 17.4, 46);
  put('kh_kerzen', 4.4, MID, 8.2, 38, wax);
  put('kh_kerzen', 11.2, MID, 16.9, 38, { ...wax, phase: 1 });
  for (const [x, z] of [
    [5.5, 8.98],
    [8.5, 8.98],
  ]) {
    panel('kr_maske', x, MID + 0.9, z, 30, NORTH, { glow: 0.12 });
  }

  // ---- Zisterne: kaltes Feuer, das Becken, Tropfen von der Decke
  put('kr_kalt', 37.2, MID, 17.4, 40, fire(0));
  put('kr_kalt', 43.9, MID, 7.2, 40, fire(1));
  for (const [x, z] of [
    [41, 9.6],
    [38.6, 17.3],
    [44.4, 12],
    [44.4, 15.4],
    [37.6, 12.6],
  ]) {
    put('kr_lichter', x, MID, z, 38, { ...fire(x + z), glow: 0.05 });
  }
  for (const [x, z, rate] of [
    [40.4, 12.6, 0.5],
    [41.6, 14.6, 0.37],
    [38.8, 14.2, 0.29],
    [43.2, 11.2, 0.33],
  ]) {
    P.push({ sprite: '', x, y: MID + 2.9, z, w: 0, emit: 'drip', rate, phase: x * 1.37 });
  }
  P.push({ sprite: '', x: 41, y: MID, z: 12.5, w: 0, emit: 'mist' }, { sprite: '', x: 40, y: MID, z: 15.5, w: 0, emit: 'mist' });
  return P;
}

/** Wo Glutechsen am Ufer sitzen: jede Stelle liegt einen Sprung von der Glut entfernt */
const NEWTS: [number, number][] = [
  [19.6, 30.6],
  [28.4, 31.4],
  [19.5, 34.5],
  [28.4, 35.4],
  [21.4, 28.5],
  [26.6, 37.5],
  [25.6, 26.4],
  [22.4, 39.4],
  [13.5, 26.5],
  [13.5, 28.5],
  [13.5, 40.5],
  [34.5, 26.5],
  [34.5, 37.5],
  [34.5, 40.5],
  [8.4, 31.6],
  [7.4, 34.4],
  [39.6, 31.6],
  [40.6, 34.4],
  [20.5, 19.6],
  [27.5, 21.6],
  [20.5, 13.6],
  [27.5, 16.4],
];

export const KRYPTA: ArenaDef = {
  id: 'krypta',
  name: 'DIE GLUTKRYPTA',
  where: 'IN DER GLUTKRYPTA',
  fein: true,
  unlockWave: UNLOCK_WAVE,
  cells: CELLS,
  map: MAP,
  heights: HEIGHTS,
  lintelTex: T.EMBER_TRIM,
  rimTex: T.KR_RETAIN,
  capTex: T.KR_CAP,
  flanks: true,
  stacked: true,
  // in der Südhalle: durch den Bogen geht der Blick über See, Insel und Freitreppe zur Totenmaske, über ihrer Krone steht der Mond
  start: { x: C, z: 46.6, yaw: -Math.PI / 2 },
  altar: { x: C, z: 33 },
  tip: 'GLUT VERBRENNT - BODENMONSTER MÜSSEN AUSSEN HERUM',
  tipCol: [1, 0.6, 0.2],
  spawnPath: 36,
  lightBudget: 40,
  wet,
  newts: NEWTS,
  // Spiegel, mit Bedacht: das schwarze Wasser der Zisterne, der Boden der Königshalle – und sonst überall der Obsidian der Insel
  mirrors: [
    { y: MID, x0: 35, z0: 6, x1: 45, z1: 19, k: 0.95 },
    { y: TOP, x0: 13, z0: 0, x1: 35, z1: 13, k: 0.95 },
    { y: 0, x0: 0, z0: 0, x1: 48, z1: 53, k: 0.95, sky: true },
  ],
  mix: { skull: 1.35, spitter: 1.2, toad: 1.25, pyro: 1.3 },
  musicKey: -3,
  boss: 'DER ASCHEFÜRST',
  bossKind: 'ash',
  theme: {
    fog: [0.06, 0.02, 0.026],
    fogDensity: 0.034,
    ambient: [0.125, 0.085, 0.1],
    moonDir: [0.42, 0.78, 0.46],
    moonCol: [0.14, 0.15, 0.24],
    glow: [1.0, 0.32, 0.06],
    // Glutnacht: dunkelroter Himmel, Feuerschein statt Polarlicht, ein bleicher Mond
    sky: {
      top: [0.03, 0.006, 0.012],
      horizon: [0.34, 0.075, 0.03],
      auroraA: [1.0, 0.5, 0.1],
      auroraB: [0.95, 0.12, 0.2],
      moon: [0.9, 0.86, 0.74],
      moonDark: [0.62, 0.5, 0.42],
      halo: [0.5, 0.22, 0.12],
      ridge: [0.04, 0.012, 0.016],
    },
  },
  lights,
  fixed,
  props,
};
