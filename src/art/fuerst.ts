// Der Fürst: Er war einmal einer. Er wollte über alles herrschen, was unter der Erde liegt, und er hat unterschrieben. Der andere hat Wort gehalten –
// nur steht nirgends geschrieben, wer dabei wen trägt. Seitdem geht der Teufel in seinem Mantel umher, die Fürstenkrone hängt ihm schief am Horn, und
// was vom Fürsten übrig ist, sitzt ihm auf dem Bauch: ein Gesicht, mit Klammern festgemacht, die Lider zugenäht, damit es nicht sieht, was es tut.
// Zaubern kann nämlich nur das Gesicht. Zwei Ketten hängen in seinen Mundwinkeln; daran reißt ihm der Teufel das Maul auf, und was es dann schreit, sind Flüche.
//
// Zehn Arenen, zehn Fürsten, ein Leib: LOOKS nennt je Arena Haut, Fell, Hörner, Mantel und Glut, `finery` hängt an, was nur dieser eine hat (Pose.stowed
// = der wievielte, die Reihenfolge steht in KINDS). Jede Bewegung gibt es darum zehnmal hintereinander (`tenfold`).
//
// Skelett und Posen: figur.ts, nur die Beine rechnet er selbst: Er geht auf Hufen (`shanks`). Die Felder heißen hier: slide = so weit ist das Maul am Bauch
// offen (0..1), fire = so hell steht der Fluch darin (0..3), lp = [Flamme zwischen den Hörnern (0..1,6), Lider am Bauch offen (0..1), sein eigenes Maul (0..1)],
// lr = [Mantel ausgebreitet (0..1), wie er sich bauscht (0..1), Hufeisen glühen (0..1)], gp = [Finger links, rechts gekrümmt (0..1), der Mantel liegt flach (0..1)],
// gr = [linke, rechte Hand zieht an der Kette (0..1), das Gesicht lächelt (0..1)], worn = in Raserei: ein Horn ist ab, die Nähte sind gerissen, es glüht durch die
// Haut. shells = seit so vielen Bildern, solo = was von ihm zu sehen ist (siehe dress), trail = bei solo 6 die untere Hälfte.
import { emi, ramp, type Col } from '../gfx/pix';
import { at, between, bones, eight, Figur, film, LEATHER, loop, pose, spray, TAU, toss, type Arm, type Bones, type Build, type Key, type Move, type MoveName, type Part, type Pose } from './figur';
import { add, cross, dot, joint, len, mix, mul, noise, norm, Puppet, rot, sub, times, turn, type M3, type Spot, type V3 } from './puppe';
import { low, outside, type Body } from './tuch';

/** Maßstab gegenüber dem Schützen: Er ist der Größte von allen */
const K = 2.1;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
const BUILD: Build = { k: K, hip: [6.6 * K, -1.4 * K, 0], shoulder: [14.8 * K, 14 * K, 0.4 * K], left: [0, 0, 0], right: [0, 0, 0], knee: 4 * K, hand: 1.6 * K, arm: 1.16 };
const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));
const ease = (x: number): number => ((x = clamp01(x)), x * x * (3 - 2 * x));
const si = (ph: number, o = 0): number => Math.sin((ph + o) * TAU);
const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

// ---------------------------------------------------------------- Zehn Fürsten

export const KINDS = ['gruft', 'ash', 'bone', 'tide', 'storm', 'frost', 'hell', 'tech', 'mist', 'salt'] as const;
const ASCHE = 1,
  GEBEIN = 2,
  FLUT = 3,
  STURM = 4,
  FROST = 5,
  HOELLE = 6,
  MASCHINE = 7,
  NEBEL = 8,
  SALZ = 9;

interface Look {
  hide: Col[];
  fur: Col[];
  horn: Col[];
  /** Mantel außen, sein Futter, der Kragen */
  coat: Col[];
  lining: Col[];
  pelt: Col[];
  /** das Gesicht am Bauch */
  face: Col[];
  /** die Glut: hell nach dunkel (im Spiel leuchtet jede Stufe noch einmal doppelt so hell) */
  glow: Col[];
  /** das linke Horn: Stützpunkte (Raum des Kopfs) und wie dick es ansetzt */
  horns: V3[];
  thick: number;
}
const glow = (...c: string[]): Col[] => c.map((q) => emi(q));
/** In diesem Schein steht er im Spiel: die Farbe seiner Glut, je Arena */
export const SHINE: [number, number, number][] = [[0.8, 0.36, 1], [1, 0.5, 0.14], [0.66, 0.4, 1], [0.24, 0.9, 0.95], [1, 0.86, 0.3], [0.56, 0.86, 1], [1, 0.36, 0.08], [0.35, 1, 0.55], [0.7, 0.5, 1], [0.86, 1, 0.62]];
/** Was aus dem Maschinenfürsten läuft, ist kein Blut (Farben der Lache: poolSprite) */
export const OIL: Col[] = ramp('#020303', '#05080a', '#0a1012', '#101a1c', '#1a2a2c', '#3c5a54');
/** Bullenhörner, Widderhörner, Schraube, Blitz, Geweih, Antenne, Ast: so läuft das linke */
const BULL: V3[] = [[3.4, 8.6, 1.4], [8, 11, 0], [12.4, 12.8, 0.6], [15, 17, 3], [14.4, 22.4, 6.4]];
const RAM: V3[] = [[3.4, 8.8, 0.6], [7.4, 13, -2.6], [12.4, 12.4, -5], [15, 7.4, -3], [13.6, 2.8, 2.4], [15.4, 3.4, 7.6]];
const SWEEP: V3[] = [[3.2, 8.8, 1], [7.6, 13.4, -2.4], [10.6, 18.6, -4.4], [11, 24.4, -2.4], [8.4, 28.6, 2]];
const TWIST: V3[] = [[3, 9, 0.6], [6.6, 13, -1.4], [5, 17.4, 0.6], [9, 20.6, -0.4], [7.4, 25, 1.4], [11, 28.8, 1]];
const STAG: V3[] = [[3, 9, 0.6], [6.4, 13.6, -2.2], [11, 17.6, -3.4], [13.6, 22.6, -1.6], [13, 27.6, 1.8]];
const LANCE: V3[] = [[3.6, 9, 0.6], [6.4, 14.4, -0.6], [9.2, 20, -1.2], [12, 26, -1]];
/** Walrippen: sie biegen sich über ihm zusammen, dazwischen hängt die Lampe */
const RIBS: V3[] = [[3.4, 8.4, 0.4], [9, 12.4, -1.4], [12.6, 18.4, -1.6], [11.6, 25, 0.2], [6.6, 29.4, 2.4]];
const VAST: V3[] = [[3.6, 8.4, 1.8], [9.4, 10.4, 0.4], [15, 11.8, 1.6], [18.4, 16.4, 5.4], [17.6, 22, 10.4]];

const LOOKS: Look[] = [
  // Gruft: aschviolett, ein Mantel aus Kirchenpurpur
  {
    hide: ramp('#120c18', '#241a2e', '#3b2d48', '#574566', '#776180', '#9c8399'),
    fur: ramp('#08060c', '#120e18', '#1f1928', '#2f273b', '#443951'),
    horn: ramp('#0d0a0c', '#1f1a1c', '#38302f', '#574b45', '#7f6f61', '#b0a08a'),
    coat: ramp('#12041c', '#260a38', '#401358', '#5e2078', '#7f3798', '#a45cb8'),
    lining: ramp('#0c0410', '#1c0a22', '#341338', '#50204e'),
    pelt: ramp('#322c38', '#5e5660', '#918888', '#bfb6ae', '#dcd5c8'),
    face: ramp('#2a1c26', '#523c46', '#836468', '#b08e88', '#d0b2a4', '#e2ccbc'),
    glow: glow('#e6a0f2', '#a23cc4', '#641c86', '#330c48'),
    horns: BULL,
    thick: 2.9,
  },
  // Glutkrypta: verkohlt, darunter glimmt es noch
  {
    hide: ramp('#070504', '#13100e', '#231d1a', '#37302b', '#4e463f', '#6a6158'),
    fur: ramp('#0b0908', '#191614', '#2c2826', '#45403d', '#625c58'),
    horn: ramp('#0a0605', '#1a100c', '#2e1c14', '#472c1e', '#66422c', '#8c6040'),
    coat: ramp('#120806', '#261109', '#40200f', '#5e3218', '#7e4a26', '#a06a3c'),
    lining: ramp('#0c0604', '#200e06', '#3a190a', '#582810'),
    pelt: ramp('#1c1816', '#38322e', '#5a524c', '#7e756c', '#a0968a'),
    face: ramp('#20120e', '#402620', '#684238', '#926452', '#b48670', '#cca68e'),
    glow: glow('#ffc474', '#e06c18', '#98340a', '#4c1504'),
    horns: RAM,
    thick: 3.1,
  },
  // Beinhaus: was andere innen tragen, trägt er außen
  {
    hide: ramp('#0e0f0b', '#1d2017', '#333727', '#4f543b', '#6f7454', '#929676'),
    fur: ramp('#0a0a08', '#171713', '#292a21', '#3f4031', '#5a5b45'),
    horn: ramp('#241d14', '#4a3d2a', '#776547', '#a59068', '#cbb88c', '#e4d8b2'),
    coat: ramp('#12120e', '#26261e', '#434334', '#66654e', '#8b896c', '#aeab8c'),
    lining: ramp('#0a0a08', '#1a1914', '#302e24', '#4a4637'),
    pelt: ramp('#302a1e', '#5a5038', '#8b7d58', '#b8aa7e', '#d8cda4'),
    face: ramp('#221e18', '#48402f', '#776a4c', '#a59570', '#c6b892', '#dcd2b2'),
    glow: glow('#dcb0f0', '#9448bc', '#562480', '#2a1044'),
    horns: SWEEP,
    thick: 2.8,
  },
  // Stufenstadt: ertrunken und wieder aufgetaucht
  {
    hide: ramp('#051214', '#0c2528', '#173e42', '#275a5c', '#417a78', '#6a9e98'),
    fur: ramp('#060e0a', '#0f1d13', '#1b3220', '#2d4c2e', '#466a3e'),
    horn: ramp('#260c10', '#501c1e', '#86342e', '#b85644', '#dc8264', '#f0b08c'),
    coat: ramp('#04101a', '#0a2232', '#13384e', '#1f526c', '#35728a', '#5a98a8'),
    lining: ramp('#030c12', '#081a24', '#102e3a', '#1c4652'),
    pelt: ramp('#24382e', '#44604e', '#6c8c70', '#98b492', '#c0d4b0'),
    face: ramp('#16242a', '#2f464c', '#526e72', '#7c9a98', '#a2bcb4', '#c4d6c8'),
    glow: glow('#96ece2', '#28a4ac', '#126068', '#073034'),
    horns: BULL,
    thick: 2.5,
  },
  // Sturmfeste: schieferblau, zwei Hörner wie Blitze
  {
    hide: ramp('#090c14', '#161c2a', '#283246', '#3f4c64', '#5d6b84', '#8492a6'),
    fur: ramp('#06080e', '#0f131d', '#1b2130', '#2b3346', '#404a60'),
    horn: ramp('#1c0e08', '#3e2010', '#6c3a1c', '#9c5c2e', '#c88848', '#eec07c'),
    coat: ramp('#060a1a', '#0e1634', '#1a2656', '#2a3c7a', '#425a9c', '#6884ba'),
    lining: ramp('#05070f', '#0c1120', '#171e36', '#252f50'),
    pelt: ramp('#262c3a', '#48505f', '#737d8a', '#a0a9b0', '#c8ced0'),
    face: ramp('#1e2028', '#3c424e', '#646c78', '#9098a0', '#b4babc', '#d2d4d0'),
    glow: glow('#fff2a8', '#d8b428', '#7e6810', '#3a2e06'),
    horns: TWIST,
    thick: 2.5,
  },
  // Frostwarte: weißes Fell, ein Geweih aus Eis
  {
    hide: ramp('#0a1420', '#182a3c', '#2c465e', '#476681', '#6b8ca4', '#98b4c4'),
    fur: ramp('#2c3a4a', '#526476', '#8094a2', '#acbcc4', '#d2dcdc'),
    horn: ramp('#12304a', '#245676', '#4484a4', '#74b0ca', '#a8d6e4', '#dcf4f6'),
    coat: ramp('#0a1628', '#162c48', '#264a6c', '#3e6c90', '#6492b0', '#94b8cc'),
    lining: ramp('#081018', '#12202e', '#20364a', '#335068'),
    pelt: ramp('#40505e', '#6e808c', '#9eaeb6', '#c8d4d6', '#e8eeea'),
    face: ramp('#1c2834', '#3a4c5a', '#647a88', '#92a8b2', '#b8c8cc', '#d8e2e0'),
    glow: glow('#dcf6ff', '#70c0e0', '#326e98', '#143650'),
    horns: STAG,
    thick: 2.4,
  },
  // Hölle: rot, wie man ihn malt – und statt des Mantels Schwingen
  {
    hide: ramp('#1a0405', '#38090a', '#601311', '#8c221a', '#b63c28', '#d86444'),
    fur: ramp('#0a0404', '#180908', '#2a100e', '#421b16', '#5e2a20'),
    horn: ramp('#0c0808', '#1e1614', '#382a24', '#5a463a', '#86705a', '#b8a284'),
    coat: ramp('#100204', '#260608', '#440c0e', '#681614', '#8e2820', '#b04834'),
    lining: ramp('#140304', '#32080a', '#5a120e', '#862412'),
    pelt: ramp('#140c0a', '#2a1a16', '#443026', '#624a3a', '#846a54'),
    face: ramp('#2a100e', '#54261e', '#884a38', '#b87456', '#d89c78', '#ecc0a0'),
    glow: glow('#ffb45c', '#e85210', '#982406', '#480d03'),
    horns: VAST,
    thick: 3.5,
  },
  // Tech-Labor: Man hat ihn nachgebaut
  {
    hide: ramp('#0a0d10', '#181e23', '#2b343b', '#445059', '#64727b', '#8f9da4'),
    fur: ramp('#07090a', '#111516', '#1e2525', '#2e3838', '#445050'),
    horn: ramp('#121518', '#262c31', '#434c53', '#697680', '#9aa8b0', '#d0dade'),
    coat: ramp('#0a100c', '#162018', '#263629', '#3a5240', '#54725a', '#78967a'),
    lining: ramp('#060a08', '#0f1812', '#1b2a20', '#2a4030'),
    pelt: ramp('#1a1c1e', '#34383a', '#565c5e', '#7e8686', '#a8b0ac'),
    face: ramp('#0e2418', '#1f4630', '#3b714e', '#649c72', '#92c096', '#c0dcb8'),
    glow: glow('#c0ffce', '#3ccc70', '#187a3c', '#083a1c'),
    horns: LANCE,
    thick: 1.9,
  },
  // Klamm: Der Nebel hat ihn überwachsen
  {
    hide: ramp('#0a100c', '#182118', '#2b372a', '#435240', '#61705a', '#879478'),
    fur: ramp('#070b06', '#121a0e', '#202e18', '#334626', '#4c6236'),
    horn: ramp('#100b08', '#241a12', '#3f3020', '#5e4a32', '#836b4a', '#a89068'),
    coat: ramp('#0c1010', '#1a2222', '#2f3a38', '#4a5854', '#6c7a72', '#929e92'),
    lining: ramp('#080b0a', '#141a18', '#242e2a', '#384440'),
    pelt: ramp('#1c2814', '#34481f', '#526c2e', '#769244', '#9cb464'),
    face: ramp('#1e211c', '#3e443a', '#697060', '#949a84', '#b6baa2', '#d2d4bc'),
    glow: glow('#d4bcf0', '#8658bc', '#482a74', '#221236'),
    horns: STAG,
    thick: 2.6,
  },
  // Walstatt: ertrunken, gepökelt, wieder aufgestanden – Segeltuch statt Purpur, Tang statt Fell
  {
    hide: ramp('#0a1214', '#172428', '#2a3b3f', '#435659', '#667a79', '#93a29b'),
    fur: ramp('#080807', '#15140e', '#262216', '#3b3421', '#574c30'),
    horn: ramp('#1e1a14', '#433c2e', '#6f6650', '#9e9474', '#c8be9c', '#e8e0c4'),
    coat: ramp('#0e0f0d', '#22231d', '#3c3d32', '#5d5d4b', '#828069', '#a8a58a'),
    lining: ramp('#090a09', '#151714', '#282a24', '#3f4138'),
    pelt: ramp('#5a665e', '#8a978a', '#b8c3b0', '#dbe2cb', '#f4f7e6'),
    face: ramp('#1c2826', '#3c4c46', '#687a6c', '#98a68e', '#c2caac', '#e0e4c8'),
    glow: glow('#f2ffc4', '#b4d85a', '#5e7c1e', '#28380a'),
    horns: RIBS,
    thick: 2.7,
  },
];
const HOOF = ramp('#070506', '#141012', '#26201f', '#3e3531', '#5c5048', '#82746a');
const IRON = ramp('#08090c', '#15181d', '#282d34', '#40474f', '#5f6871', '#8b949b', '#bcc3c5');
const GOLD = ramp('#2c1a06', '#5f3b0c', '#9a6714', '#d09a2a', '#f3cb58', '#fff0aa');
const RUBY = emi('#a81428');
const TOOTH = ramp('#2a2119', '#5e4c33', '#978054', '#c8b483', '#ebdfb4');
const FANG = ramp('#2c241a', '#655638', '#a3905f', '#d8c892', '#f6ecc8');
const MAW = ramp('#0a0206', '#20070f', '#41101c', '#6c2028', '#9a3c3c');
const GORE = ramp('#130204', '#2c0508', '#4c0a0d', '#741314', '#9c241e', '#c4402e');
const LIP = ramp('#1c0a14', '#381624', '#5a2838', '#7e4450', '#a26a6c');
const DEAD = ramp('#1a201f', '#36413c', '#5d695d', '#8a937f', '#b5b99f', '#dad8bf');
const SOIL = ramp('#0a0706', '#18110d', '#2a1e16', '#402f22', '#5a4532');
const RUSTY = ramp('#0c0807', '#1f1511', '#382519', '#573a26', '#7a5536', '#9c7850');
const TIMBER = ramp('#120c08', '#2a1d13', '#48331f', '#6a4e30', '#8e6e46');
const ROPE = ramp('#1a1610', '#3a3224', '#5f543c', '#8a7c58', '#b2a27a');
const THREAD: Col = 0x0a0608;
const EYEWHITE = ramp('#5a4038', '#94786a', '#c8b4a0', '#ece2d0');

// ---------------------------------------------------------------- Haut, Fell, Risse

/** Es glüht durch die Haut: ein Netz aus Rissen */
function crack(s: Spot, seed: number, G: Col[], wide: number): Col | void {
  const a = Math.abs(Math.sin(0.15 * s.x + 1.7 * Math.sin(0.12 * s.y + seed) + seed * 1.3)),
    b = Math.abs(Math.sin(0.13 * s.y + 1.5 * Math.sin(0.1 * s.x + seed * 2) + 1));
  const m = Math.min(a, b) + 0.06 * noise(Math.floor(s.x * 0.5) + 50, Math.floor(s.y * 0.5) + 50);
  if (m < 0.07 * wide) return G[1];
  if (m < 0.12 * wide) return G[2];
  if (m < 0.2 * wide) s.l -= 0.2;
}
/** Leder: fleckig, geädert, wo es sich über Knochen spannt, heller */
const hide =
  (q: Pose, seed: number, red = false) =>
  (s: Spot): Col | void => {
    const kind = q.stowed;
    const n = noise(Math.floor(s.x * 0.24 + seed * 3 + 30), Math.floor(s.y * 0.24 + seed + 30)),
      m = noise(Math.floor(s.x * 0.5 + seed + 40), Math.floor(s.y * 0.5 + seed * 2 + 40));
    if (kind === MASCHINE) {
      // Blech: Fugen, Nieten, Kratzer
      const x = (((s.x * 0.09 + 20 + seed * 0.3) % 1) + 1) % 1,
        y = (((s.y * 0.075 + 20 + seed * 0.2) % 1) + 1) % 1;
      if (x < 0.07 || y < 0.07) s.l -= 0.28;
      else if (x < 0.2 && y < 0.2 && x > 0.1 && y > 0.1) s.l += 0.24;
      else if (m > 0.93) s.l += 0.14;
      if (q.worn) return crack(s, seed, LOOKS[kind].glow, 0.8);
      return;
    }
    // (red: bis hierhin steckte er drin)
    if (red && s.t + 0.5 * m > 0.62 + 0.4 * n) {
      s.ramp = GORE;
      s.l -= 0.04;
      return;
    }
    if (n > 0.74) s.l -= 0.1;
    else if (n < 0.2) s.l += 0.05;
    if (m > 0.9) s.l += 0.1;
    else if (m < 0.09) s.l -= 0.13;
    // Adern
    if (Math.abs(Math.sin(s.x * 0.2 + Math.sin(s.y * 0.16 + seed) * 1.6 + seed)) < 0.09) s.l -= 0.13;
    if (kind === FROST && m > 0.8 && s.ny > 0.1) s.ramp = LOOKS[FROST].pelt;
    if (kind === FLUT && n > 0.8) s.ramp = LOOKS[FLUT].fur;
    // Salz: es blüht in Krusten aus der Haut, am Rand jeder Kruste liegt ein Schatten
    if (kind === SALZ && !q.off) {
      const c = n + 0.34 * Math.max(0, s.ny) + 0.16 * m;
      if (c > 0.86) return void ((s.ramp = LOOKS[SALZ].pelt), (s.l += m > 0.6 ? 0.12 : -0.04));
      if (c > 0.8) s.l -= 0.2;
    }
    if (kind === NEBEL && (n > 0.7 || (s.ny > 0.35 && m > 0.35))) s.ramp = LOOKS[NEBEL].pelt;
    if ((kind === ASCHE || q.worn) && !(q.off && kind !== ASCHE)) return crack(s, seed, LOOKS[kind].glow, q.worn ? 1.25 : 0.85);
  };
/** Fell: Strähnen, die nach unten laufen */
const shag =
  (seed: number) =>
  (s: Spot): void => {
    const a = Math.floor(Math.atan2(s.nx, s.nz) * 5 + 40 + seed);
    const n = noise(a, Math.floor(s.y * 0.13 + (a & 1) * 0.5 + 40));
    s.l += n > 0.68 ? 0.14 : n < 0.28 ? -0.2 : 0;
  };
/** Eine Strähne: von a in Richtung d, sie folgt dem Wind */
function lock(p: Puppet, q: Pose, a: V3, d: V3, l: number, r: number, R: Col[], g: number, k = 0): void {
  const u = Math.sin(q.wave * TAU + k * 1.7);
  const e1 = norm(add(d, mul(q.wind, 0.22)));
  const m = add(a, mul(e1, l * 0.52 * K)),
    e2 = norm(add(add(d, [0.14 * u, -0.5, 0.1 * u]), mul(q.wind, 0.5)));
  const b = add(m, mul(e2, l * 0.5 * K));
  p.limb(a, m, r * K, r * 0.8 * K, [0, 0, 1], R, { group: g, tex: (s) => void (s.l += (k % 3) * 0.05 - 0.06) });
  p.limb(m, b, r * 0.8 * K, r * 0.2 * K, [0, 0, 1], R, { group: g, tex: (s) => void (s.l += 0.04 + (k % 3) * 0.05) });
}

// ---------------------------------------------------------------- Beine: oben Fell, unten Huf

interface Shank {
  s: 1 | -1;
  j: V3;
  k: V3;
  hock: V3;
  a: V3;
  T: M3;
  f: V3;
}
/** Er geht auf den Zehen: Hüfte, Knie nach vorn, Ferse hoch oben nach hinten, dann erst der Huf */
function shanks(q: Pose, B: Bones): Shank[] {
  return B.legs.map((l) => {
    let hock = at(l.T, l.a, v(0, 9.4, -4.6));
    let k = joint(l.j, hock, 11.8 * K, 10.8 * K, l.front);
    if (q.solo !== 2 && q.solo !== 4) {
      hock = low(hock, 3 * K);
      k = low(k, 4.4 * K);
    }
    return { s: l.s, j: l.j, k, hock, a: l.a, T: l.T, f: l.front };
  });
}
function hoof(p: Puppet, q: Pose, T: M3, a: V3, g: number): void {
  const L = LOOKS[q.stowed],
    hot = q.off ? 0 : q.lr[2];
  const steel = q.stowed === MASCHINE;
  p.ball(T, a, v(0, 0.5, -0.3), v(2.9, 2.2, 3), L.fur, { group: g, tex: shag(g) });
  for (const x of [-1.35, 1.35]) p.ball(T, a, v(x, -1.5, 1.4), v(1.75, 2.7, 3.3), steel ? L.horn : HOOF, {
    group: g + 1 + (x > 0 ? 1 : 0),
    clip: (_x, y) => y > -2.45 * K,
    tex: (s) => {
      // (unter den Hufen glüht es: Wo er steht, bleibt etwas zurück)
      if (hot > 0.05 && s.y < (-2.45 + 0.75 * hot) * K) return s.y < (-2.45 + 0.4 * hot) * K ? L.glow[1] : L.glow[2];
      s.l += Math.sin(s.y * 1.1) > 0.5 ? 0.12 : 0;
    },
  });
}
function legs(p: Puppet, q: Pose, S: Shank[]): void {
  const L = LOOKS[q.stowed];
  const steel = q.stowed === MASCHINE;
  for (const { s, j, k, hock, a, T, f } of S) {
    const g = s > 0 ? 10 : 20;
    if (steel) {
      // zwei Kolben und eine Kniescheibe aus Stahl
      p.limb(j, k, 5.6 * K, 4.2 * K, f, L.hide, { group: g, tex: hide(q, 3 + s) });
      p.ball(T, k, [0, 0, 0], v(4, 4, 4), L.horn, { group: g + 5 });
      p.limb(k, hock, 2.6 * K, 2 * K, f, L.horn, { group: g + 6, tex: (o) => void (Math.floor(o.t * 9) % 2 ? (o.l -= 0.12) : 0) });
      p.limb(mix(k, hock, 0.05), mix(k, hock, 0.55), 3.4 * K, 3.2 * K, f, L.hide, { group: g + 1 });
      p.ball(T, hock, [0, 0, 0], v(2.8, 2.8, 2.8), L.horn, { group: g + 5 });
      p.limb(hock, a, 2.1 * K, 2.1 * K, f, L.horn, { group: g + 7 });
      hoof(p, q, T, a, g + 2);
      continue;
    }
    p.limb(j, k, 6.8 * K, 4.8 * K, f, L.fur, { group: g, tex: shag(1 + s) });
    p.limb(k, hock, 4.6 * K, 2.7 * K, f, L.fur, { group: g, tex: shag(3 + s) });
    p.limb(hock, a, 2.5 * K, 2.3 * K, f, L.fur, { group: g, tex: shag(5 + s) });
    // Zotteln: hinten am Schenkel, an der Ferse und über dem Huf
    const back = mul(f, -1);
    for (let i = 0; i < 5; i++) lock(p, q, add(mix(j, k, 0.3 + i * 0.16), mul(back, (5.4 - i * 0.4) * K * 0.8)), norm(add(back, [s * 0.3 * (i % 2 ? 1 : -1), -1.3, 0])), 5.4, 1.5, L.fur, g, i);
    for (let i = 0; i < 3; i++) lock(p, q, add(hock, mul(back, 1.4 * K)), norm(add(back, [s * (i - 1) * 0.5, -1.4, 0])), 4.8, 1.1, L.fur, g, i + 3);
    for (let i = 0; i < 6; i++) {
      const r = i * 1.047 + 0.3;
      const d = turn(T, [Math.sin(r), 0, Math.cos(r)]);
      const o = add(a, add(mul(d, 1.7 * K), turn(T, v(0, 1.6, 0))));
      const e = add(o, turn(T, v(Math.sin(r) * 1.9, -3, Math.cos(r) * 1.9)));
      p.limb(o, low(e, 0.8), 1.15 * K, 0.4 * K, f, L.fur, { group: g + 1, tex: (o3) => void (o3.l += i & 1 ? 0.08 : -0.06) });
    }
    hoof(p, q, T, a, g + 2);
  }
}

// ---------------------------------------------------------------- Das Gesicht am Bauch

/** Es ist größer als jedes Gesicht: So viel breiter wird, was hier steht */
const BIG = 1.22,
  KF = K * BIG;
const vf = (x: number, y: number, z: number): V3 => [x * KF, y * KF, z * KF];
/** Ort am Oberkörper -> im Raum der Figur; das Gesicht sitzt etwas höher, als ein Bauch sitzt */
const onFace = (C: M3, o: V3, x: number, y: number, z: number): V3 => at(C, o, add(vf(x, y, z), v(0, -0.3, -0.6)));
/** Mitte und Halbachsen des Bauchs (am Oberkörper) */
const BELLY: V3 = [0, 3.8, 1.2],
  GIRTH: V3 = [10, 8.9, 8.6];
/** So weit vorn liegt die Haut des Bauchs an dieser Stelle */
const front = (x: number, y: number): number => BELLY[2] + GIRTH[2] * Math.sqrt(Math.max(0.02, 1 - (x / GIRTH[0]) ** 2 - ((y - BELLY[1]) / GIRTH[1]) ** 2));
/** Der Mund bei dieser Öffnung: Mitte, halbe Breite, halbe Höhe */
const mouth = (open: number): { y: number; w: number; h: number } => ({ y: BELLY[1] - 3.2 - 1.7 * open, w: 4.6 + 0.5 * open, h: 0.3 + 4.7 * open });

/** Der Bauch und was darauf sitzt: der Fürst selbst. Schmerz oben, Zähne unten */
/** torn = nur noch das Gesicht, als Schale. gutted = unten abgerissen: Man sieht hinein. flayed = hinten ist nur noch Fleisch, weil es alles andere schon geschluckt hat */
function visage(p: Puppet, q: Pose, C: M3, o: V3, torn = false, gutted = false, flayed = false): void {
  const L = LOOKS[q.stowed],
    G = L.glow;
  const open = clamp01(q.slide),
    wide = clamp01(q.lp[1]),
    glad = clamp01(q.gr[2]),
    lit = q.off ? 0 : q.fire;
  const m = mouth(open);
  o = onFace(C, o, 0, 0, 0);
  const w = (x: number, y: number, z: number): V3 => at(C, o, vf(x, y, z));
  const skin = hide(q, 2),
    flesh = raw(6);
  p.ball(C, o, vf(...BELLY), vf(...GIRTH), L.hide, {
    group: 2,
    clip: open > 0.04 ? (x, y, z) => (!torn || z > (0.8 + 1.6 * noise(Math.floor(Math.atan2(y, x) * 5 + 40), 3)) * KF) && (z < 0 || (x / KF / m.w) ** 2 + ((y / KF + BELLY[1] - m.y) / m.h) ** 2 > 1) : undefined,
    tex: (s): Col | void => {
      const x = s.x / KF,
        y = s.y / KF,
        ax = Math.abs(x);
      if (gutted && y < -0.64 * GIRTH[1]) {
        const deep = Math.hypot(x / GIRTH[0], s.z / KF / GIRTH[2]) + 0.14 * noise(Math.floor(s.x * 0.4 + 30), Math.floor(s.z * 0.4 + 30));
        if (deep < 0.5) return THREAD;
        s.ramp = GORE;
        flesh(s);
        if (deep < 0.62) s.l -= 0.2;
        return;
      }
      if (flayed && s.z < (2 * noise(Math.floor(Math.atan2(y, x) * 4 + 40), 5) - 0.6) * KF) {
        s.ramp = GORE;
        return flesh(s);
      }
      const F = (x / 7) ** 2 + ((y + 0.3) / 7.9) ** 2;
      if (s.z < 0 || F > 1.22) return skin(s);
      if (F > 0.9) {
        // die Naht: rohes Fleisch, darüber alle paar Zoll eine Klammer
        const a = (Math.atan2(y, x) / TAU) * 19 + 40;
        if (a - Math.floor(a) < 0.34) return IRON[F > 1.02 ? 5 : 4];
        if (F > 1.08) return skin(s);
        s.ramp = GORE;
        s.l -= 0.12;
        return;
      }
      s.ramp = L.face;
      s.l += 0.05;
      const n = noise(Math.floor(s.x * 0.4 + 60), Math.floor(s.y * 0.4 + 60));
      if (n > 0.88) s.l -= 0.09;
      // Kummerfalten auf der Stirn, zwei tiefe Furchen von der Nase zum Mund, eingefallene Wangen
      if (y > 4.6 && Math.sin(y * 4.4 - Math.abs(x) * (0.5 - glad)) > 0.55 && ax < 4.4) s.l -= 0.2;
      if (Math.abs(ax - (1.7 + (0.4 - y) * 0.62)) < 0.4 && y < 0.6 && y > -3.6) s.l -= 0.24;
      if (Math.hypot((ax - 4.4) / 1.5, (y + 1.6) / 2.2) < 1) s.l -= 0.12;
      // er weint: erst nur nass, und wenn die Nähte reißen, kommt anderes
      if (wide > 0.2 && Math.abs(ax - 3.3 - 0.2 * Math.sin(y * 1.7)) < 0.62 && y < 2 && y > 2 - 5.4 * wide) {
        if (lit > 1) return G[2];
        s.ramp = GORE;
        s.l += 0.05;
      }
      // Lippen
      const d = (x / (m.w + 0.9)) ** 2 + ((y + BELLY[1] - m.y - glad * 0.09 * x * x) / (m.h + 0.95)) ** 2;
      if (d < 1) {
        s.ramp = LIP;
        s.l += y + BELLY[1] > m.y ? -0.08 : 0.1;
        if (open <= 0.04 && Math.abs(y + BELLY[1] - m.y - glad * 0.09 * x * x) < 0.36) return THREAD;
      }
    },
  });
  if (open > 0.04) {
    // der Schlund: hinten steht der Fluch
    p.ball(C, o, vf(0, m.y, 0.4), vf(m.w + 0.5, m.h + 0.6, 4.6), MAW, {
      group: 5,
      tex: (s): Col | void => {
        const r = Math.hypot(s.x / KF / (m.w + 0.4), s.y / KF / (m.h + 0.4)) + 0.1 * noise(Math.floor(s.x * 0.5) + 20, Math.floor(s.y * 0.5) + Math.floor(q.wave * 8));
        if (lit >= 2) return r < 0.4 ? G[0] : r < 0.68 ? G[1] : r < 0.9 ? G[2] : G[3];
        if (lit >= 1) return r < 0.45 ? G[2] : r < 0.75 ? G[3] : MAW[1];
        s.l -= 0.35 - r * 0.2;
      },
    });
    // Menschenzähne: gerade, gelb, zu viele
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * m.w * 0.275,
        c = Math.sqrt(Math.max(0, 1 - (x / m.w) ** 2));
      const y1 = m.y + m.h * c,
        y0 = m.y - m.h * c;
      const l = Math.min(1.05, 0.3 + m.h * 0.7) * (0.85 + 0.3 * noise(i, 3));
      if (y1 - y0 < 0.3) continue;
      const z0 = Math.max(front(x, y0) - 0.75, 5.8 - 0.06 * x * x);
      p.box(C, w(x, y1 - l * 0.55, front(x, y1) - 0.75), [0, 0, 0], vf(m.w * 0.125, l, 0.5), TOOTH, { group: 6 + (i & 1), tex: (s) => void (s.l += i & 1 ? 0.12 : 0.02) });
      if (i !== 5) p.box(C, w(x * 0.92, y0 + l * 0.55, z0), [0, 0, 0], vf(m.w * 0.115, l * 0.9, 0.5), TOOTH, { group: 6 + (i & 1), tex: (s) => void (s.l += i & 1 ? -0.02 : 0.08) });
    }
  }
  if (open > 0.45 && !q.off) {
    // ... und da drin ist noch jemand: Finger, die sich über die Unterlippe heraushangeln
    const out = ease((open - 0.45) / 0.4);
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) {
      const x = s * (0.75 + i * 0.82),
        y = m.y - m.h * Math.sqrt(Math.max(0, 1 - (x / m.w) ** 2)) + 0.5,
        u = 0.5 * si(q.wave, i * 0.21 + (s > 0 ? 0 : 0.4)),
        z = Math.max(front(x, y), 7.2 - 0.05 * x * x);
      const a = w(x * 0.85, y + 1.2, 3.6),
        b = w(x, y + 1.3 + 0.4 * u, z - 0.6 + 0.6 * out),
        c = w(x * 1.03, y - (1.4 + 0.6 * u) * out, z + 0.7);
      p.limb(a, b, 0.5 * KF, 0.46 * KF, C[2], DEAD, { group: 9, tex: (t) => void (t.l -= 0.1) });
      p.limb(b, c, 0.46 * KF, 0.36 * KF, C[2], DEAD, { group: 9, tex: (t) => (t.t > 0.78 ? GORE[1] : void (t.l += 0.06)) });
    }
  }
  // die Backen: Sie spannen sich zwischen Mundwinkel und Kinn, bis man hindurchsieht
  if (open > 0.3) for (const s of [1, -1]) p.limb(w(s * (m.w + 0.5), m.y + 0.6, front(m.w * 0.95, m.y) - 0.7), w(s * 3, m.y - m.h - 0.9, 5.4), 1.15 * KF, 1.25 * KF, C[2], L.face, { group: 2, tex: (t) => void (t.nx * s < -0.2 ? ((t.ramp = LIP), (t.l += 0.04)) : Math.sin(t.t * 20) > 0.6 ? (t.l -= 0.14) : 0) });
  // Kinn und Unterlippe: Sie sinken, wenn man ihm das Maul aufreißt
  const cy = m.y - m.h - 1.3;
  p.ball(C, w(0, cy, Math.max(4.6, front(0, Math.max(-3.4, cy)) - 2.2)), [0, 0, 0], vf(4.4, 1.9, 3), L.face, { group: 2, tex: (s) => void (s.y > 0.9 * KF && s.z > 0 ? ((s.ramp = LIP), (s.l += 0.06)) : (s.l += 0.02 + (Math.abs(s.x) < 0.5 * KF && s.y < 0.2 * KF ? -0.16 : 0))) });
  // Nase
  p.limb(w(0, 7, front(0, 7) - 0.4), w(0, 4.2, front(0, 4.2) + 1.1), 0.85 * KF, 1.35 * KF, C[2], L.face, { group: 3, tex: (s) => void (s.l += 0.05) });
  for (const s of [1, -1]) p.ball(C, w(s * 1.15, 3.9, front(1, 4) + 0.3), [0, 0, 0], vf(0.95, 0.85, 1), L.face, { group: 3, tex: (t) => (t.ny < -0.25 && t.nz > 0.1 ? L.face[0] : void 0) });
  for (const s of [1, -1]) {
    const ex = 3.25 * s,
      ey = 7,
      ez = front(ex, ey) - 0.9;
    // Backenknochen und Braue: innen hochgezogen. So sieht einer aus, der fleht
    p.ball(C, w(s * 4.7, 4.5, front(4.7, 4.5) - 1), [0, 0, 0], vf(1.9, 1.3, 1.6), L.face, { group: 2, tex: (t) => void (t.l += 0.07) });
    p.limb(w(s * 1, 9.6 - 0.8 * glad, front(1, 9.6) - 0.2), w(s * 5, 8.5 + 0.6 * wide + 0.5 * glad, front(5, 8.5) - 0.2), 0.85 * KF, 0.6 * KF, C[2], L.face, { group: 4, tex: (t) => void (t.l += 0.03) });
    // Augapfel: blutunterlaufen, die Pupille ein glühender Schlitz
    const gap = wide * 1.25;
    if (wide > 0.08) p.ball(C, w(ex, ey, ez), [0, 0, 0], vf(1.75, 1.6, 1.6), EYEWHITE, {
      group: 8,
      tex: (t): Col | void => {
        const x = t.x / KF + s * 0.25,
          y = t.y / KF;
        const r = Math.hypot(x, y);
        if (q.off || glad > 0.5) return r < 0.7 ? DEAD[2] : void 0;
        if (lit >= 2) return Math.abs(x) < 0.3 ? THREAD : r < 1 ? G[0] : G[1];
        if (r < 0.42) return THREAD;
        if (r < 0.85) return G[1];
        if (Math.sin(Math.atan2(y, x) * 7 + s) > 0.55) s2(t);
      },
    });
    // die Lider, und was sie zuhält
    for (const u of [1, -1]) {
      if (u < 0 && wide < 0.08) continue;
      p.ball(C, w(ex, ey, ez), [0, 0, 0], vf(2.15, 1.95, 1.95), L.face, {
        group: 4,
        clip: wide < 0.08 ? undefined : (_x, y) => u * y > gap * KF * (u > 0 ? 0.9 : 1),
        tex: (t): Col | void => {
          const y = t.y / KF,
            x = t.x / KF;
          const seam = wide < 0.08 ? Math.abs(y + 0.25) : Math.abs(Math.abs(y) - gap);
          if (seam < 0.26) return wide < 0.08 ? THREAD : GORE[3];
          const c = (((x * 1.15 + 20) % 1) + 1) % 1;
          if (seam < 1.15 && c < 0.36 && t.nz > 0.1) return THREAD;
          t.l += u > 0 ? 0 : 0.06;
          if (y > 1.1) t.l -= 0.16;
        },
      });
    }
  }
}
/** Äderchen */
const s2 = (t: Spot): void => {
  t.ramp = GORE;
  t.l += 0.2;
};

/** Die Ketten in seinen Mundwinkeln: Sie hängen am Kragen – oder der Teufel hat sie in der Hand */
function chains(p: Puppet, q: Pose, B: Bones, C: M3, o: V3): void {
  const m = mouth(clamp01(q.slide)),
    L = LOOKS[q.stowed];
  for (const A of B.arms) {
    const s = A.s,
      pull = clamp01(A.left ? q.gr[0] : q.gr[1]);
    const x = (m.w + 0.3) * s;
    const a = onFace(C, o, x, m.y + 0.2, front(x * 0.95, m.y) + 0.2);
    const rest = at(C, o, v(8.4 * s, 13, 7.2)),
      b = mix(rest, at(A.M, A.hand, v(0, 1.4, 1.8)), pull);
    const torn = q.worn && s < 0 && pull < 0.5;
    p.ball(C, a, [0, 0, 0], v(1.3, 1.3, 1), IRON, { group: 30, tex: (t) => (Math.hypot(t.x, t.y) < 0.55 * K ? MAW[0] : void (t.l += 0.1)) });
    const n = torn ? 4 : 7,
      sag = (1 - pull) * 2.2;
    const E = torn ? add(a, v(-0.8 * si(q.wave), -8, 0.6)) : b;
    let z = a;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const e = low(add(mix(a, E, t), add(turn(C, v(s * sag * 0.7 * Math.sin(t * Math.PI), 0, 0.8 * sag * Math.sin(t * Math.PI))), v(0.25 * si(q.wave, t), -sag * Math.sin(t * Math.PI), 0))), 0.8);
      p.limb(z, e, (i & 1 ? 0.95 : 0.6) * K, (i & 1 ? 0.95 : 0.6) * K, C[2], IRON, { group: 31 + (i & 1), tex: (t2) => (q.fire >= 2 && !q.off && i < 4 && t2.l > 0.55 ? L.glow[i < 3 ? 1 : 2] : void (t2.l += i & 1 ? 0.12 : 0)) });
      z = e;
    }
  }
}

// ---------------------------------------------------------------- Der Kopf darüber

/** Punkt auf einer weichen Kurve durch P (t = 0..1) */
function along2(P: V3[], t: number): V3 {
  const n = P.length - 1,
    f = Math.min(n - 1e-4, Math.max(0, t * n)),
    i = Math.floor(f),
    u = f - i;
  const g = (k: number): V3 => P[Math.max(0, Math.min(n, k))];
  const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  return [0, 1, 2].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * u + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * u * u + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * u * u * u)) as V3;
}
/** Ein Horn, von from bis to (Anteile seiner Länge). s = 1: das linke, daran hängt die Krone */
function horn(p: Puppet, q: Pose, N: M3, o: V3, s: number, from = 0, to = 1, group = 64): void {
  const kind = q.stowed,
    L = LOOKS[kind];
  const w = (t: number): V3 => {
    const a = along2(L.horns, t);
    return at(N, o, v(a[0] * s, a[1], a[2]));
  };
  const n = 11;
  const thick = (t: number): number => L.thick * (1 - t) ** 0.72 + 0.28;
  const hot = q.off ? 0 : q.fire;
  for (let i = 0; i < n; i++) {
    const t0 = from + ((to - from) * i) / n,
      t1 = from + ((to - from) * (i + 1)) / n;
    p.limb(w(t0), w(t1), thick(t0) * K, thick(t1) * K, N[2], L.horn, {
      group,
      tex: (x): Col | void => {
        const t = t0 + (t1 - t0) * x.t;
        // abgebrochen: innen glüht das Mark
        if (to < 1 && i === n - 1 && x.t > 0.9) return q.off ? L.horn[1] : L.glow[noise(Math.floor(x.x), Math.floor(x.z)) > 0.5 ? 1 : 2];
        if (kind === ASCHE && t > 0.55 && noise(Math.floor(t * 40), Math.floor(Math.atan2(x.nx, x.nz) * 3)) < (t - 0.5) * 1.3 && !q.off) return L.glow[t > 0.85 ? 1 : 2];
        if (kind === STURM && hot >= 1 && t > 0.8) return L.glow[1];
        if (kind === SALZ) {
          // Walbein: längs gemasert, an der Wurzel voll Seepocken, Harpunenkerben darin
          if (t < 0.3 && noise(Math.floor(t * 60), Math.floor(Math.atan2(x.nx, x.nz) * 2.4) + 9) > 0.62) return void ((x.ramp = L.pelt), (x.l += 0.02));
          if (Math.abs(t - 0.47) < 0.014 || Math.abs(t - 0.66) < 0.012) return THREAD;
          return void (x.l += Math.sin(Math.atan2(x.nx, x.nz) * 7) > 0.55 ? -0.13 : 0.05);
        }
        if (kind === FROST || kind === MASCHINE) return void (x.l += Math.sin(t * 60) > 0.7 ? 0.16 : 0.04);
        // Wülste ringsum, zur Spitze hin glatt
        if (t < 0.72) x.l += Math.sin(t * 74) > 0.2 ? 0.1 : -0.13;
        else x.l += 0.14;
      },
    });
  }
  const twig = (t: number, d: V3, l: number, r: number, k: number): V3 => {
    if (t < from || t > to) return w(t);
    const a = w(t),
      e = norm(turn(N, [d[0] * s, d[1], d[2]]));
    const b = add(a, mul(e, l * 0.55 * K)),
      c = add(b, mul(norm(add(e, turn(N, [0, 0.7, 0.2]))), l * 0.5 * K));
    p.limb(a, b, r * K, r * 0.75 * K, N[2], L.horn, { group: group + (k & 1), tex: (x) => void (x.l += 0.05) });
    p.limb(b, c, r * 0.75 * K, 0.22 * K, N[2], L.horn, { group: group + (k & 1), tex: (x) => void (x.l += 0.12) });
    return c;
  };
  if (kind === FROST || kind === NEBEL) {
    // ein Geweih: vier Enden, bei dem einen aus Eis, beim andern hängen Flechten daran
    const tips = [twig(0.2, [0.3, 0.5, 1], 7, 1.2, 1), twig(0.42, [0.9, 0.5, -0.5], 8, 1.1, 0), twig(0.6, [-0.5, 0.9, 0.7], 7, 1, 1), twig(0.78, [0.9, 0.6, 0.3], 6, 0.8, 0)];
    if (kind === NEBEL) for (const [i, c] of tips.entries()) if (from < 0.1 || i > 1) lock(p, q, c, [0, -1, 0], 6 + i, 0.7, L.pelt, 67, i);
  }
  if (kind === FLUT) for (let i = 0; i < 6; i++) {
    // Koralle: lauter kurze Finger
    const c = twig(0.18 + i * 0.13, [Math.sin(i * 2.1), 0.8, Math.cos(i * 2.1)], 4.6 - 0.3 * i, 0.95, i);
    p.ball(N, c, [0, 0, 0], v(0.75, 0.75, 0.75), L.horn, { group: 66, tex: (x) => void (x.l += 0.2) });
  }
  if (kind === MASCHINE && to === 1) p.ball(N, w(1), [0, 0, 0], v(1.3, 1.3, 1.3), L.horn, { group: 66, tex: (x) => (q.off ? void 0 : x.f > 0.6 ? L.glow[0] : L.glow[1]) });
}
/** Die Fürstenkrone: Sie hängt ihm schief über dem Horn, wie man einen Hut an den Nagel hängt */
function crown(p: Puppet, M: M3, c: V3, tilt = 0): void {
  const n = 10,
    r = 4.5;
  const J = times(M, rot(0, 0, tilt));
  const P = (i: number, y: number, k = 1): V3 => at(J, c, v(Math.sin((i / n) * TAU) * r * k, y, Math.cos((i / n) * TAU) * r * k));
  for (let i = 0; i < n; i++) {
    p.limb(P(i, 0), P(i + 1, 0), 0.95 * K, 0.95 * K, J[1], GOLD, { group: 70, tex: (s) => void (s.l += s.ny > 0 ? 0.08 : -0.06) });
    if (i % 2) continue;
    p.limb(P(i, 0.4), P(i, 4.8, 1.18), 0.95 * K, 0.35 * K, J[1], GOLD, { group: 71, tex: (s) => void (s.l += 0.1) });
    p.ball(J, P(i, 5.4, 1.2), [0, 0, 0], v(0.8, 0.8, 0.8), GOLD, { group: 72, tex: () => RUBY });
  }
}
/** wo die Krone hängt: über dem linken Horn, die Zacken nach außen */
function hung(N: M3, o: V3, kind: number, t = 0.3): { M: M3; c: V3 } {
  const P = LOOKS[kind].horns;
  const a = at(N, o, v(...along2(P, t))),
    b = at(N, o, v(...along2(P, t + 0.08)));
  const y = norm(sub(b, a));
  const x = norm(cross(y, N[2]));
  return { M: [x, y, cross(x, y)], c: a };
}
/** Flamme zwischen den Hörnern: das Licht, dem man folgt, bis man merkt, wem es gehört */
function torch(p: Puppet, q: Pose, N: M3, o: V3): void {
  const F = q.lp[0],
    G = LOOKS[q.stowed].glow;
  if (F < 0.06 || q.off) return;
  const base = at(N, o, v(0, 13, 2)),
    up = norm(add([0, 1, 0], mul(q.wind, 0.3)));
  p.ball(N, base, v(0, -0.6, 0), v(1.6 + F, 0.9, 1.6 + F), IRON, { group: 73 });
  for (const [k, R, H0] of [[2, 2.5, 7.6], [1, 1.8, 5.6], [0, 1, 3.2]]) for (let i = 0; i < 3; i++) {
    const u = si(q.wave, i * 0.33 + k * 0.1),
      a = i * 2.1 + q.wave * 2;
    const h = H0 * F * (0.8 + 0.3 * si(q.wave * 2, i * 0.4));
    // (die kleinere, hellere Zunge steht immer ein Stück vor der größeren)
    const o1 = add(base, add(v(Math.sin(a) * R * 0.4 * F, 0.2, Math.cos(a) * R * 0.4 * F), mul(N[2], (2 - k) * 1.3 * F * K)));
    p.limb(o1, add(o1, add(mul(up, h * K), v(u * 1.4 * F, 0, 0))), R * (0.5 + 0.5 * F) * K, 0.3 * K, N[2], G, { group: 74, tex: () => G[k] });
  }
}

/** Der Kopf ist größer als sein Maß: So wirkt er auch noch, wenn man ihn von weitem sieht */
const HEAD = 1.18,
  KH = K * HEAD;
const vh = (x: number, y: number, z: number): V3 => [x * KH, y * KH, z * KH];
/** Vorn ist die Haut ab: Der Schädel hatte es eilig */
const SKULL = ramp('#1c150f', '#41352a', '#74634c', '#a8946e', '#d2c095', '#efe4bf');

function beast(p: Puppet, q: Pose, N: M3, o: V3): void {
  const kind = q.stowed,
    L = LOOKS[kind],
    G = L.glow;
  const jaw = clamp01(q.lp[2]),
    lit = !q.off,
    hot = lit ? q.fire : 0,
    mad = q.worn > 0;
  const bone = kind === GEBEIN,
    steel = kind === MASCHINE,
    fish = kind === FLUT;
  const S = kind === FROST || kind === MASCHINE || bone ? L.horn : kind === ASCHE ? L.pelt : SKULL;
  const old = (s: Spot): void => void (noise(Math.floor(s.x * 0.3 + 30), Math.floor(s.y * 0.3 + 30)) > 0.8 ? (s.l -= 0.14) : 0);
  const R = bone ? L.horn : L.hide,
    skin = bone ? old : hide(q, 6);
  const w = (x: number, y: number, z: number): V3 => at(N, o, vh(x, y, z));
  p.ball(N, o, vh(0, 5.6, 1), vh(5.6, 5.2, 6.2), R, { group: 61, tex: skin });
  // Schnauze: hinten Haut, dann ein Rand aus rohem Fleisch, dann blanker Knochen
  p.limb(w(0, 4.8, 4.6), w(0, 3.4, 11.4), 3.8 * KH, 2.5 * KH, N[1], R, {
    group: 61,
    tex: (s): Col | void => {
      const e = s.t + 0.16 * (noise(Math.floor(Math.atan2(s.nx, s.nz) * 3) + 20, 3) - 0.5) + 0.12 * Math.abs(s.nx);
      if (e > 0.5) {
        s.ramp = S;
        s.l += 0.03;
        // eine Knochennaht, und zwei Löcher, wo eine Nase war
        const x = s.x / KH;
        if (s.nz > 0.2 && Math.abs(x) < 0.16) s.l -= 0.22;
        const z = s.z / KH;
        if (s.t > 0.86 && Math.abs(x) > 0.2 && z > -0.5 && z < 1.9 - 0.5 * Math.abs(x) && Math.abs(x) < 1.35 - 0.42 * z) return hot >= 1 ? G[hot >= 2 ? 1 : 2] : MAW[0];
        return void old(s);
      }
      if (e > 0.4) return void ((s.ramp = GORE), (s.l += 0.06));
      if (Math.sin(s.t * 40) > 0.3 && Math.abs(s.x) < 2.4 * KH) s.l -= 0.16;
      return skin(s);
    },
  });
  for (const s of [1, -1]) {
    // die Brauen: ein einziger Zorn, und darauf ein Kamm aus Dornen
    p.limb(w(s * 0.5, 5.7, 8), w(s * 5.2, 9, 4), 1.55 * KH, 1.7 * KH, N[2], R, { group: 63, tex: (t) => void (t.l += 0.08) });
    if (!steel) for (let i = 0; i < 3; i++) {
      const a = w(s * (1.9 + i * 1.5), 7.4 + i * 0.9, 7 - i * 1.2);
      p.limb(a, add(a, turn(N, vh(s * (0.5 + 0.5 * i), 2.3 - 0.2 * i, 0.4))), 0.75 * KH, 0.14 * KH, N[2], L.horn, { group: 64, tex: (t) => void (t.l += 0.1 + t.t * 0.12) });
    }
    // Backe: aufgerissen bis zum Kiefergelenk, man sieht ihm hinein
    p.limb(w(s * 3.2, 3.4, 7), w(s * 5.2, 3.4, 1.6), 1.4 * KH, 1.9 * KH, N[2], R, { group: 61, tex: (t): Col | void => {
      if (!bone && s > 0 && t.t > 0.22 && t.t < 0.8 && Math.abs(t.nz) < 0.75 && t.nx * s > 0) {
        if (Math.floor(t.t * 13) % 2 && t.t < 0.66) return SKULL[3];
        return MAW[t.t < 0.7 ? 1 : 2];
      }
      return skin(t);
    } });
    // Ohren: lang, zerrissen, mit Ringen – bei dem aus dem Wasser sind es Flossen
    if (fish) {
      const a = w(s * 4.8, 7, -0.6),
        c = w(s * 4.6, 2.4, -1);
      for (let i = 0; i < 3; i++) {
        const d = (k: number): V3 => w(s * (11.5 - Math.abs(k - 1.3) * 1.4), 11 - k * 4.2 - 1.4 * jaw, -4 - si(q.wave, 0.1 * k) * 0.8);
        p.limb(mix(a, c, i / 3), d(i), 0.6 * KH, 0.18 * KH, N[2], L.horn, { group: 65 });
        p.skin(mix(a, c, i / 3), d(i), mix(a, c, (i + 1) / 3), d(i + 1), [0, 0, 0], 0.3, L.coat, { group: 66, tex: (t) => void (t.l += 0.14 * Math.sin(t.y * 9)) });
      }
    } else if (!steel) {
      const e1 = w(s * 8.4, 6.4 - 1.4 * jaw, -1.6),
        e2 = w(s * 12.6, 4 - 2.8 * jaw + 0.6 * si(q.wave, s * 0.2), -2);
      p.limb(w(s * 4.8, 6.8, -0.6), e1, 1.4 * KH, 1.7 * KH, N[2], bone ? L.hide : R, { group: 65, tex: (t) => void (t.nz > 0.2 ? ((t.ramp = MAW), (t.l += 0.1)) : 0) });
      p.limb(e1, e2, 1.6 * KH, 0.35 * KH, N[2], bone ? L.hide : R, { group: 65, tex: (t) => void (t.nz > 0.4 && t.t < 0.5 ? ((t.ramp = MAW), (t.l += 0.1)) : 0) });
      p.ball(N, mix(e1, e2, 0.3), vh(0, -1.7, 0.4), vh(0.9, 1, 0.6), GOLD, { group: 68 });
    }
  }
  // Augen: zwei Kohlen, tief drin. Der aus dem Labor hat nur eins, der aus dem Nebel hat sechs
  const eye = (x: number, y: number, z: number, r: number): void => {
    const s = Math.sign(x);
    p.ball(N, o, vh(x, y, z), vh(r * 1.4, r * 1.12, 1.3), MAW, {
      group: 66,
      tex: (t): Col | void => {
        const X = t.x / KH / r - x * 0.03,
          Y = t.y / KH / r - 0.3 * s * (t.x / KH / r);
        const d = Math.hypot(X * 0.86, Y * 1.3);
        if (!lit) return MAW[0];
        if (steel) return d < 0.34 ? G[0] : d < 0.66 ? G[1] : d < 0.9 ? G[3] : IRON[5];
        return d < 0.46 ? G[0] : d < 0.84 ? G[1] : d < 1.06 ? G[hot >= 1 || mad ? 2 : 3] : MAW[0];
      },
    });
    // was darin brennt, zieht er hinter sich her
    if (lit && !steel && r > 1.2 && (hot >= 1 || mad)) for (let i = 0; i < 2; i++) {
      const a = w(x + s * r * (0.7 + 0.5 * i), y + 0.5 + 0.5 * i, z + 0.3 - 0.8 * i);
      const b = add(a, add(turn(N, vh(s * (1.6 + 0.6 * si(q.wave, i * 0.4)), 2 + hot * 0.7 + i, -1.4)), mul(q.wind, KH)));
      p.limb(a, b, 0.62 * KH, 0.15 * KH, N[2], G, { group: 66, tex: (t) => G[t.t < 0.35 ? 1 : 2] });
    }
  };
  if (steel) {
    p.tube(N, o, vh(0, 6.6, 6.6), 3.4 * KH, 1.4 * KH, L.horn, { group: 67 });
    eye(0, 6.6, 8, 2.1);
  } else for (const s of [1, -1]) {
    eye(s * 3.05, 5.9, 7, 1.62);
    if (kind === NEBEL) {
      eye(s * 5, 6.4, 4.4, 0.95);
      eye(s * 1.5, 8.6, 6.4, 0.85);
    }
  }
  // Rachen und Unterkiefer: Lippen hat er keine. Er zeigt die Zähne auch, wenn er das Maul zu hat
  const J = times(N, rot(0, 4 + jaw * 38, 0)),
    hinge = w(0, 2.4, 1),
    jw = (x: number, y: number, z: number): V3 => at(J, hinge, vh(x, y, z));
  p.ball(times(N, rot(0, 2 + jaw * 19, 0)), w(0, 1.6 - 1.6 * jaw, 6.2), [0, 0, 0], vh(2.8, 1.1 + 2 * jaw, 5.6), MAW, { group: 69, tex: (s) => (hot >= 2 && jaw > 0.3 ? (Math.hypot(s.x, s.y) < 1.4 * KH ? G[1] : G[2]) : void (s.l -= 0.1)) });
  p.limb(jw(0, -1.7, 1), jw(0, -2.1, fish ? 11 : 9.6), 3.6 * KH, 2.1 * KH, J[1], R, {
    group: 75,
    tex: (s): Col | void => {
      if (s.t + 0.2 * noise(Math.floor(s.x), 7) > 0.62) return void ((s.ramp = S), old(s));
      if (s.t > 0.56) return void (s.ramp = GORE);
      if (steel && Math.floor(s.t * 11) % 2 && Math.abs(s.nx) > 0.3) return MAW[0];
      return skin(s);
    },
  });
  if (jaw > 0.3) p.limb(jw(0, -0.4, 3), add(jw(0.6 * si(q.wave, 0.3), 0.6, 10), vh(0, -2.2 * jaw, 2.4 * jaw)), 1.5 * KH, 0.6 * KH, J[1], LIP, { group: 79, tex: (s) => void (Math.abs(s.x) < 0.3 * KH ? (s.l -= 0.2) : (s.l += 0.1)) });
  for (const s of [1, -1]) {
    // die Hauer: in zwei Bögen, einer länger als der andere
    const k = s > 0 ? 1 : 0.84,
      m = jw(s * 3.7, 2.1, 9.8);
    p.limb(jw(s * 2.4, -0.8, 8.8), m, 1.15 * KH, 0.9 * KH, J[2], FANG, { group: 76, tex: (t) => void (t.l += 0.04) });
    p.limb(m, jw(s * 3.4, 2.1 + 4 * k, 10.6), 0.9 * KH, 0.16 * KH, J[2], FANG, { group: 76, tex: (t) => (t.t > 0.62 ? void ((t.ramp = GORE), (t.l += 0.1)) : void (t.l += 0.1)) });
    // oben sechs, unten fünf, und sie greifen ineinander
    for (let i = 0; i < 6; i++) {
      const z = 11.9 - i * 1.55,
        x = i ? 2.05 + i * 0.22 : 1.1,
        l = ([2.5, 3.5, 2, 2.6, 1.8, 1.5][i] * (fish ? 1.45 : 1));
      p.limb(w(s * x, 2, z), w(s * (x + 0.1), 2 - l, z - 0.2), (fish ? 0.55 : 0.78) * KH, 0.14 * KH, N[2], FANG, { group: 77 + (i & 1), tex: (t) => void (t.l += 0.05) });
      if (i < 5) p.limb(jw(s * (x + 0.35), -0.9, z - 1.5), jw(s * (x + 0.5), 0.8 + (i & 1) * 0.6 + (fish ? 1.3 : 0), z - 1.3), (fish ? 0.5 : 0.66) * KH, 0.12 * KH, J[2], FANG, { group: 77 + (i & 1) });
    }
  }
  // Bart und Mähne: Fell, Eiszapfen, Fangarme – und beim Höllenfürsten Feuer
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.95,
      b = jw(x, -3, 7.8 - Math.abs(x) * 0.9);
    const l = (7.6 - Math.abs(x) * 1.3) * (0.85 + 0.3 * noise(i, 2));
    if (kind === FROST) p.limb(b, add(b, v(0, -l * 0.95, 0.6)), 0.9 * K, 0.15 * K, N[2], L.horn, { group: 78 + (i & 1), tex: (t) => void (t.l += 0.12) });
    else if (fish) {
      // sie tasten
      let a = b;
      for (let k = 0; k < 5; k++) {
        const e = add(a, v(0.9 * Math.sin(q.wave * TAU + i * 1.3 + k * 0.9) + x * 0.14, -2.3 + 0.2 * k, 0.5 + 0.8 * Math.cos(q.wave * TAU + i + k * 0.8)));
        p.limb(a, e, (1.15 - 0.2 * k) * K, (0.95 - 0.2 * k) * K, N[2], L.hide, { group: 78 + (i & 1), tex: (t) => void (t.nz > 0.3 && Math.floor(t.t * 4) % 2 ? ((t.ramp = L.face), (t.l += 0.1)) : 0) });
        a = e;
      }
    } else lock(p, q, b, norm([x * 0.06, -1, 0.24]), l, 1.05, L.fur, 78 + (i & 1), i);
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 13 - 0.5) * 3,
      r = i & 1;
    const c = w(Math.sin(a) * 4.6, 8.6 - Math.abs(a) * 1.6 - r * 1.4, -2.4 - Math.cos(a) * 2.2);
    if (kind === HOELLE && lit) {
      // (sie lodert nach oben, wo andere Haar tragen, das fällt)
      const h = (6 + 3 * hot * 0.5 + (mad ? 3 : 0)) * (0.7 + 0.5 * noise(i, 6)) * (0.85 + 0.25 * si(q.wave * 2, i * 0.31));
      const d = norm(add(turn(N, [Math.sin(a) * 0.6, 0.7, -0.7]), add([0, 0.4, 0], mul(q.wind, 0.4))));
      const m = add(c, mul(d, h * 0.5 * K)),
        e = add(m, add(mul(d, h * 0.5 * K), v(1.2 * si(q.wave, i * 0.27), 1, 0)));
      p.limb(c, m, 2 * K, 1.5 * K, N[2], G, { group: 80 + r, tex: () => G[r ? 2 : 1] });
      p.limb(m, e, 1.5 * K, 0.2 * K, N[2], G, { group: 80 + r, tex: (t) => G[t.t > 0.5 ? 3 : 2] });
    } else lock(p, q, c, norm(turn(N, [Math.sin(a) * 0.7, -0.5 - 0.3 * r, -1])), 10 - r * 2, 1.8, L.fur, 80 + r, i);
  }
  horn(p, q, N, o, -1);
  horn(p, q, N, o, 1, 0, mad ? 0.26 : 1);
  if (!mad) {
    const { M, c } = hung(N, o, kind);
    crown(p, M, c, 8);
  }
  if (fish) lure(p, q, N, o);
  else if (kind === SALZ) lamp(p, q, N, o);
  else torch(p, q, N, o);
  // zwischen den Blitzhörnern springt es über
  if (kind === STURM && hot >= 1) {
    let a = at(N, o, v(-LOOKS[STURM].horns[5][0], LOOKS[STURM].horns[5][1], 1));
    const b = mad ? w(0, 13, 1.6) : at(N, o, v(...LOOKS[STURM].horns[5]));
    for (let i = 1; i <= 7; i++) {
      const e = add(mix(a, b, 1 / (8 - i)), i === 7 ? [0, 0, 0] : v(0, (noise(i, Math.floor(q.wave * 9)) - 0.5) * 5, (noise(i, Math.floor(q.wave * 9) + 3) - 0.5) * 3));
      p.limb(a, e, 0.5 * K, 0.5 * K, N[2], G, { group: 85, tex: () => G[i & 1] });
      a = e;
    }
  }
}
/** Der aus dem Wasser trägt sein Licht an einer Angel vor sich her. Es ist hübsch. Dafür ist es da */
function lure(p: Puppet, q: Pose, N: M3, o: V3): void {
  const G = LOOKS[FLUT].glow,
    F = q.off ? 0 : q.lp[0];
  let a = at(N, o, vh(0, 10, 4));
  const P: V3[] = [[0, 15, 5.4], [0, 18.4, 9], [0.4 * si(q.wave), 18, 13.4], [0.9 * si(q.wave), 14.6 + 0.6 * si(q.wave, 0.2), 16.4]];
  P.forEach((c, i) => {
    const b = at(N, o, vh(...c));
    p.limb(a, b, (0.95 - i * 0.14) * K, (0.85 - i * 0.14) * K, N[2], LOOKS[FLUT].hide, { group: 73, tex: (s) => void (s.l += 0.1) });
    a = b;
  });
  const r = 1.3 + 1.5 * F;
  p.ball(N, a, vh(0, -0.8, 0), v(r, r, r), G, { group: 74, tex: (s) => (F < 0.06 ? DEAD[1] : G[s.f > 0.82 ? 0 : s.f > 0.5 ? 1 : 2]) });
  for (let i = 0; i < 3; i++) p.limb(add(a, vh(0, -1, 0)), add(a, vh(0.9 * Math.sin(i * 2.1 + q.wave * TAU), -3.4 - F, 0.9 * Math.cos(i * 2.1))), 0.34 * K, 0.12 * K, N[2], G, { group: 75, tex: () => (F < 0.06 ? DEAD[1] : G[2]) });
}

/** Zwischen den Walrippen hängt eine Leuchtturmlampe an ihrer Kette: ein Käfig aus Eisen, darin das Totenlicht */
function lamp(p: Puppet, q: Pose, N: M3, o: V3): void {
  const G = LOOKS[SALZ].glow,
    F = q.off ? 0 : q.lp[0];
  const sway = 0.9 * si(q.wave) + 0.6 * q.wind[0];
  const c = at(N, o, vh(sway, 16.4, 2.8)),
    J = times(N, rot(0, 0, sway * 7));
  // die Kette, von Rippe zu Rippe geschlungen (ist das linke Horn ab, hängt sie an einem Ende)
  for (const s of q.worn ? [-1] : [-1, 1]) {
    const from = at(N, o, vh(10 * s, 23, 0)),
      to = add(c, turn(J, vh(0, 5.6, 0)));
    let a = from;
    for (let i = 1; i <= 5; i++) {
      const e = add(mix(from, to, i / 5), v(0, -1.1 * Math.sin((i / 5) * Math.PI), 0));
      p.limb(a, e, (i & 1 ? 0.85 : 0.55) * K, (i & 1 ? 0.85 : 0.55) * K, N[2], IRON, { group: 73 + (i & 1), tex: (t) => void (t.l += i & 1 ? 0.05 : -0.08) });
      a = e;
    }
  }
  const w = (x: number, y: number, z: number): V3 => at(J, c, vh(x, y, z));
  p.limb(w(0, 3.5, 0), w(0, 5.6, 0), 3.5 * KH, 0.7 * KH, J[2], RUSTY, { group: 86, tex: (t) => void (t.l += Math.floor(Math.atan2(t.nx, t.nz) * 3) & 1 ? 0.06 : -0.1) });
  p.ball(J, w(0, -3.5, 0), [0, 0, 0], vh(3.4, 1, 3.4), RUSTY, { group: 86, tex: (t) => void (t.l -= 0.02) });
  // das Glas: Ringe wie in einer Leuchtturmlinse, zur Mitte hin gleißend
  p.ball(J, w(0, 0, 0), [0, 0, 0], vh(3.1, 3.5, 3.1), G, { group: 87, tex: (t) => {
    const y = t.y / KH,
      d = Math.hypot(t.x / KH, y);
    const ring = Math.floor(y * 1.1 + 20.5) & 1;
    if (F < 0.06) return DEAD[ring ? 1 : 2];
    return d < 1.1 + 0.8 * F ? G[0] : G[ring ? 1 : F > 0.8 ? 1 : 2];
  } });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.62;
    p.limb(w(Math.sin(a) * 3.3, -3.4, Math.cos(a) * 3.3), w(Math.sin(a) * 3.3, 3.5, Math.cos(a) * 3.3), 0.5 * KH, 0.5 * KH, J[2], RUSTY, { group: 88 });
  }
}

// ---------------------------------------------------------------- Rumpf, Arme

/** loins = mit den Lenden (abgerissen hat er keine mehr) */
function torso(p: Puppet, q: Pose, H: M3, hip: V3, C: M3, o: V3, loins = true): void {
  const L = LOOKS[q.stowed],
    steel = q.stowed === MASCHINE;
  if (loins) p.ball(H, hip, v(0, -0.6, 0), v(8.8, 5.6, 7), steel ? L.hide : L.fur, { group: 1, tex: steel ? hide(q, 1) : shag(9) });
  // Fell läuft den Bauch herauf, und um die Lenden hängt es in Zotteln
  if (loins && !steel) for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    lock(p, q, at(H, hip, v(Math.sin(a) * 7.6, 0.6, Math.cos(a) * 6)), norm(turn(H, [Math.sin(a) * 0.5, -1, Math.cos(a) * 0.5])), 6.4, 1.6, L.fur, 1, i);
  }
  p.ball(C, o, v(0, 12.6, -0.4), v(12.6, 7.2, 8.4), L.hide, { group: 2, tex: hide(q, 4) });
  p.ball(C, o, v(0, 15, -3.8), v(11.6, 5.8, 6.8), L.hide, { group: 2, tex: hide(q, 5) });
  for (const s of [1, -1]) {
    p.ball(C, o, v(s * 5.6, 13.4, 4.4), v(5.9, 4, 4.4), L.hide, { group: 3 + s + 6, tex: (t) => (t.y < -2.6 * K ? void (t.l -= 0.2) : hide(q, 7 + s)(t)) });
    // Rippen und Sägemuskeln an der Flanke
    for (let i = 0; i < 4; i++) p.limb(at(C, o, v(s * 10.4, 10.6 - i * 2.5, 3.4 - i * 0.3)), at(C, o, v(s * 7.4, 9.2 - i * 2.6, 6.8)), 1.35 * K, 0.7 * K, C[2], q.stowed === GEBEIN ? L.horn : L.hide, { group: 11 + (i & 1), tex: (t) => void (t.l += 0.05) });
    p.limb(at(C, o, v(s * 1.6, 16.6, 6)), at(C, o, v(s * 11, 18, 2.6)), 1.2 * K, 1.3 * K, C[2], L.hide, { group: 2, tex: (t) => void (t.l += 0.08) });
  }
  // der Vertrag: mit einem Nagel auf die Brust geschlagen. Unten klebt noch das Siegel
  const sheet = (x: number, y: number): V3 => at(C, o, v(x, y, 8.5 - 0.05 * x * x + 0.35 * si(q.wave, y * 0.1) * (17 - y) * 0.1));
  p.cloth(sheet(-2.6, 17), sheet(-2.3, 10.4), sheet(2.4, 16.6), sheet(2.7, 10.8), TOOTH, {
    group: 13,
    clip: (x, y) => x < 0.86 + 0.14 * Math.sin(y * 17),
    tex: (t): Col | void => {
      if (Math.hypot((t.x - 0.78) * 7, (t.y - 0.72) * 5) < 0.95) return q.off ? GORE[3] : GORE[4];
      t.l = 0.62 + 0.2 * (noise(Math.floor(t.x * 9), Math.floor(t.y * 7)) - 0.5);
      if (t.x < 0.7 && t.x > 0.12 && Math.floor(t.x * 15) % 2 && t.y > 0.14 && t.y < 0.55 + 0.35 * noise(Math.floor(t.x * 15), 2)) return TOOTH[0];
    },
  });
  p.ball(C, sheet(0, 16.4), [0, 0, 0], v(0.8, 0.8, 0.9), IRON, { group: 14, tex: (t) => void (t.l += 0.2) });
}

/** Eine Pranke. curl: 0 = gespreizt, 1 = Faust */
function claw(p: Puppet, q: Pose, A: { M: M3; hand: V3; s: number }, curl: number, g: number): void {
  const L = LOOKS[q.stowed],
    M = A.M;
  const R = q.stowed === GEBEIN ? L.horn : L.hide;
  const w = (x: number, y: number, z: number): V3 => at(M, A.hand, v(x, y, z));
  p.ball(M, A.hand, v(0, 1.2, 0), v(3.3, 3.3, 2.2), R, { group: g, tex: hide(q, 8) });
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.75,
      l = [5.6, 6.8, 6.6, 5.4][i];
    const a = w(x, 3.6, 0.2),
      b = low(w(x * (1.35 - 0.4 * curl), 3.6 + l * (0.55 - 0.3 * curl), 0.6 + 2.6 * curl), 1.1),
      c = low(w(x * (1.55 - 0.7 * curl), 3.6 + l * (0.98 - 0.85 * curl), 1.8 + 3.4 * curl), 0.9),
      d = low(w(x * (1.7 - 0.85 * curl), 3.6 + l * (1.72 - 1.75 * curl), 4.4 + 1.8 * curl), 0.5);
    p.limb(a, b, 1.35 * K, 1.15 * K, M[2], R, { group: g + 1 + (i & 1), tex: (t) => void (t.l += 0.05) });
    p.limb(b, c, 1.15 * K, 0.85 * K, M[2], R, { group: g + 1 + (i & 1), tex: (t) => void (t.l += 0.08) });
    p.limb(c, d, 0.95 * K, 0.14 * K, M[2], q.stowed === GEBEIN ? HOOF : L.horn, { group: g + 3, tex: (t) => (t.t > 0.6 || (i === 1 && t.t > 0.2) ? void ((t.ramp = GORE), (t.l += 0.14)) : void (t.l += t.t > 0.3 ? 0.14 : -0.1)) });
  }
  const t1 = w(-A.s * 3.6, 2.6, 1.6),
    t2 = low(w(-A.s * (3.6 - 1.6 * curl), 5, 3.2), 0.8);
  p.limb(w(-A.s * 2.2, 0.6, 0.6), t1, 1.4 * K, 1.1 * K, M[2], R, { group: g + 1 });
  p.limb(t1, t2, 1.05 * K, 0.2 * K, M[2], L.horn, { group: g + 3 });
}
function arms(p: Puppet, q: Pose, C: M3, A: Arm[]): void {
  const L = LOOKS[q.stowed],
    kind = q.stowed;
  for (const { s, left, sh, e, hand, M } of A) {
    const g = left ? 90 : 100;
    const fw = turn(C, [0, 0, 1]);
    p.ball(C, sh, [0, 0, 0], v(6.2, 5.8, 6), L.hide, { group: g, tex: hide(q, 10 + s) });
    p.limb(sh, e, 5 * K, 3.9 * K, fw, L.hide, { group: g, tex: hide(q, 12 + s) });
    // der Bizeps, und unten ein Unterarm wie ein Rammbock
    p.ball(M, mix(sh, e, 0.45), add([0, 0, 0], mul(fw, 1.6 * K)), v(3.4, 4.6, 3.4), L.hide, { group: g, tex: (t) => void (t.l += 0.05) });
    p.limb(e, mix(e, hand, 0.4), 3.9 * K, 4.4 * K, fw, L.hide, { group: g + 6, tex: hide(q, 14 + s) });
    p.limb(mix(e, hand, 0.4), hand, 4.4 * K, 2.7 * K, fw, L.hide, { group: g + 6, tex: hide(q, 15 + s, true) });
    // Stacheln am Ellbogen, Zotteln am Unterarm
    const out = norm(sub(e, mix(sh, hand, 0.5)));
    p.limb(e, add(e, mul(out, 7 * K)), 2 * K, 0.25 * K, fw, L.horn, { group: g + 7, tex: (t) => void (t.l += t.t * 0.2 - 0.08) });
    if (kind !== MASCHINE) for (let i = 0; i < 6; i++) {
      const c = mix(e, hand, 0.12 + i * 0.13);
      if (kind === FROST && i % 2) p.limb(add(c, v(0, -3, 0)), low(add(c, v(0, -9 + i, 0)), 0.6), 0.9 * K, 0.15 * K, fw, L.horn, { group: g + 8, tex: (t) => void (t.l += 0.14) });
      else lock(p, q, add(c, mul(out, 2.6 * K)), norm(add(mul(out, 0.8), [0, -1, 0])), 5.4 - 0.4 * i, 1.2, L.fur, g + 8, i);
    }
    // Schelle: Einmal hat ihn jemand an die Kette gelegt. Einmal
    const c0 = mix(e, hand, 0.74),
      c1 = mix(e, hand, 0.92);
    p.limb(c0, c1, 3.8 * K, 3.5 * K, fw, IRON, { group: g + 9, tex: (t) => {
      const a = (((Math.atan2(t.nx, t.nz) * 1.6) % 1) + 1) % 1;
      if (q.fire >= 1 && !q.off && a > 0.4 && a < 0.62 && t.t > 0.25 && t.t < 0.75) return L.glow[q.fire >= 2 ? 1 : 2];
      t.l += a < 0.14 ? 0.24 : 0.02;
    } });
    claw(p, q, { M, hand, s }, clamp01(left ? q.gp[0] : q.gp[1]), g + 2);
  }
}

/** Schweif: Er liegt nie still, auch wenn er selbst es tut. Am Ende eine Klinge, so lang wie ein Unterarm */
function tail(p: Puppet, q: Pose, H: M3, hip: V3): void {
  const L = LOOKS[q.stowed],
    kind = q.stowed;
  const alive = q.off ? 0 : 1;
  // (unter dem Mantel kommt er erst am Saum heraus; wer keinen trägt, schwingt ihn weit nach hinten)
  const P: V3[] = kind === HOELLE ? [[0, 0, -5], [-5, -7, -12], [-14, -16, -13], [-25, -19, -9], [-34, -13, -4], [-37, -3, 1]] : [[0, -2, -3], [-2, -11, -6], [-10, -20, -9], [-23, -21, -8], [-34, -14, -4], [-37, -4, 1]];
  const n = 12;
  const path = (t: number): V3 => {
    const a = along2(P, t);
    const u = alive * t * si(q.wave, -0.35 * t);
    const b = turn(H, v(a[0] + 3 * t * u, a[1] + 3.5 * u, a[2] + 9 * u));
    return low(add(add(hip, b), mul(q.wind, 13 * t * t * K)), (1.6 - t) * K);
  };
  const thick = (t: number): number => 2.7 * (1 - t) ** 0.8 + 0.75;
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1) / n;
    p.limb(path(a), path(b), thick(a) * K, thick(b) * K, [0, 1, 0], L.hide, { group: 26, tex: (s) => void (kind === MASCHINE ? (s.l += s.t > 0.5 ? 0.12 : -0.14) : (s.l += (s.t > 0.62 ? 0.12 : -0.04) + (s.nz > 0.5 ? 0.06 : 0))) });
    // Dornen den Rücken entlang
    if (i > 1 && i % 2) p.limb(path(b), add(path(b), v(0, 3 - 1.4 * b, 0)), 0.9 * (1.2 - b) * K, 0.12 * K, [0, 0, 1], L.horn, { group: 27, tex: (s) => void (s.l += 0.12) });
  }
  const e = path(1),
    d = norm(sub(e, path(0.9))),
    x = norm(cross(d, [0, 0, 1])),
    M: M3 = [x, d, cross(x, d)];
  // (flach wie ein Spatenblatt, mit zwei Widerhaken)
  p.ball(M, e, v(0, 3.2, 0), v(4.6, 7.4, 1.1), L.horn, {
    group: 28,
    clip: (x, y) => (Math.abs(x) / (3.3 * K)) ** 0.8 + Math.max(0, y + 1.6 * K) / (8.6 * K) < 1 && y > -4 * K,
    tex: (o) => (o.y + 2 * Math.sin(o.x * 1.3) > 2.6 * K && !bloodless(kind) ? void ((o.ramp = GORE), (o.l += 0.08)) : void (o.l += Math.abs(o.x) < 0.45 * K ? 0.2 : o.x < 0 ? 0.08 : -0.08)),
  });
  for (const s of [1, -1]) p.limb(at(M, e, v(s * 1.4, 1.4, 0)), at(M, e, v(s * 4.2, -2.4, 0)), 1.1 * K, 0.16 * K, M[2], L.horn, { group: 28, tex: (o) => void (o.l += 0.12) });
}
const bloodless = (kind: number): boolean => kind === MASCHINE || kind === ASCHE;

/** Am Gürtel, an ihren eigenen Haaren: die, die vor dem Spieler hier waren. Sie schaukeln bei jedem Schritt */
function trophies(p: Puppet, q: Pose, H: M3, hip: V3, S: Shank[]): void {
  const off = outside(S.map((o) => [o.j, o.k, 6.6 * K]), 2.5 * K);
  const n = 12;
  const R = (i: number): V3 => at(H, hip, v(Math.sin((i / n) * TAU) * 9.4, 0.4 + 0.5 * Math.cos((i / n) * TAU), Math.cos((i / n) * TAU) * 7.7 - 0.4));
  for (let i = 0; i < n; i++) p.limb(R(i), R(i + 1), (i & 1 ? 0.8 : 1.15) * K, (i & 1 ? 0.8 : 1.15) * K, H[1], IRON, { group: 32 + (i & 1), tex: (s) => void (s.l += i & 1 ? -0.02 : 0.14) });
  const HAIR = [LEATHER, GORE, SOIL, LEATHER];
  [[8, 5.2, 4.6], [11.6, 0.4, 3.2], [-8, 5.4, 3.4], [-11.6, 0.8, 5]].forEach(([x, z, l], i) => {
    const a = at(H, hip, v(x, 0, z)),
      s = Math.sign(x);
    const sway = q.off ? 0 : si(q.wave * (q.hurt > 0 ? 2 : 1), i * 0.23);
    const out = norm(turn(H, [s * 0.8, 0, z > 0 ? 0.7 : -0.1]));
    const d = norm(add(add([0, -1, 0], mul(out, 0.2)), add(mul(q.wind, 0.5), mul(cross(out, [0, 1, 0]), 0.3 * sway))));
    // (vorn liegen zwei auf den Schenkeln, zwei hängen außen an der Hüfte)
    const o = S[s > 0 ? 0 : 1];
    const rest = i % 2 ? add(a, mul(d, (l + 2.6) * K)) : add(add(mix(o.j, o.k, 0.52), mul(o.f, 6 * K)), add(turn(H, v(s * 4.6, 0, 0)), mul(cross(out, [0, 1, 0]), 1.4 * sway * K)));
    const c = low(off(rest), 3 * K);
    for (let k = 0; k < 3; k++) p.limb(add(a, v((k - 1) * 0.5, 0, 0)), add(c, v(0, 1.6, 0)), 0.4 * K, 0.75 * K, out, HAIR[i], { group: 34, tex: (t) => void (t.l += k * 0.08) });
    const y = norm(add([0, 1, 0], mul(d, -0.4))),
      X = norm(cross(y, out)),
      M: M3 = [X, y, cross(X, y)];
    p.ball(M, c, [0, 0, 0], v(2.35, 2.9, 2.5), i === 1 ? LOOKS[q.stowed].face : DEAD, { group: 35 + (i & 1), tex: (t): Col | void => {
      const u = t.x / K,
        w = t.y / K;
      if (w > 1.5 - 0.5 * Math.abs(u) || t.nz < -0.25) return void (t.ramp = HAIR[i]);
      if (t.nz > 0.1 && Math.hypot((Math.abs(u) - 0.95) / 0.62, (w - 0.35) / 0.5) < 1) return THREAD;
      if (t.nz > 0.1 && Math.hypot(u / 0.7, (w + 1.35) / (0.5 + 0.35 * (i & 1))) < 1) return MAW[1];
      if (w < -2) return void ((t.ramp = GORE), (t.l += 0.1));
      if (Math.abs(u) < 0.3 && w < 0.3 && w > -0.6) t.l += 0.16;
    } });
    // was unten noch dranhängt
    p.limb(add(c, mul(d, 2.4 * K)), low(add(c, mul(d, 4.6 * K)), 0.8), 0.9 * K, 0.2 * K, out, GORE, { group: 37 });
  });
}

// ---------------------------------------------------------------- Der Mantel, und wer die Schleppe trägt

/** Das Futter: lauter Gesichter. Holt er aus, sehen sie hin */
function souls(s: Spot, u: number, w: number, q: Pose): Col | void {
  const L = LOOKS[q.stowed];
  const row = Math.floor(u / 1.5),
    c = (w + (row & 1) * 0.9) / 1.8,
    col = Math.floor(c);
  const x = (c - col - 0.5) * 2.5,
    y = (u / 1.5 - row - 0.5) * 2.5;
  const h = noise(row * 7 + 3, col * 5 + 1);
  s.ramp = L.lining;
  s.l -= 0.06;
  if (h < 0.16 || Math.hypot(x, y * 0.86) > 1.05 - 0.12 * Math.max(0, y)) return;
  const ax = Math.abs(x);
  if (Math.hypot((ax - 0.42) / 0.3, (y + 0.12) / 0.28) < 1) return q.fire >= 1 && !q.off ? L.glow[q.fire >= 2 ? (h > 0.5 ? 0 : 1) : 2] : THREAD;
  if (y > 0.42 && y < 0.42 + 0.24 + 0.3 * clamp01(q.fire * 0.5) && ax < 0.36) return THREAD;
  s.ramp = DEAD;
  s.l = 0.3 + 0.34 * s.l + (h - 0.5) * 0.14 - 0.12 * y;
}

/** Der Salzfürst trägt ein Segel: Bahnen, mit grobem Faden vernäht, Flicken, ein Anker aus Teer – und bis zu den Knien hat das Meer seinen Rand aus Salz hinterlassen */
function sail(s: Spot, u: number, x: number, n: number): Col | void {
  const hx = Math.abs(x),
    hy = u - 1.7;
  const crust = n - 1.9 + 0.55 * noise(Math.floor(x * 3) + 40, 5) - 0.3 * noise(Math.floor(x * 7) + 60, 8);
  if (u > crust) return void ((s.ramp = LOOKS[SALZ].pelt), (s.l += u < crust + 0.22 ? 0.12 : noise(Math.floor(u * 9), Math.floor(x * 5) + 50) > 0.6 ? 0.02 : -0.16));
  // der Anker, kopfüber gemalt, und wie der Teer herabgelaufen ist
  const ring = Math.hypot(x, hy - 3.7);
  const drip = hx < 2.1 && noise(Math.floor(x * 4) + 30, 3) > 0.55 && hy > 0.4 && hy < 0.9 + 2.2 * noise(Math.floor(x * 4) + 30, 7) && hx > 0.9;
  const arms = Math.hypot(x, hy - 1.5);
  if ((hx < 0.27 && hy > -0.3 && hy < 3.2) || (ring > 0.3 && ring < 0.62) || (hx < 1.05 && Math.abs(hy - 2.75) < 0.17) || (arms > 1.5 && arms < 2 && hy < 1.5) || (hx > 1.35 && hx < 2.3 && Math.abs(hy - 1.5 - (hx - 1.75) * 0.7) < 0.24) || drip) return THREAD;
  // zwei Flicken aus dunklerem Tuch
  for (const [px, py, r] of [[-3.6, 3.4, 0.9], [3.2, 5, 0.75], [4.4, 1.8, 0.7]]) {
    const d = Math.max(Math.abs(x - px), Math.abs(u - py) * 0.9);
    if (d < r) return void (s.l -= d > r - 0.18 ? 0.36 : 0.16);
    if (d < r + 0.14 && Math.floor((x + u) * 5) & 1) return THREAD;
  }
  // die Nähte der Bahnen, quer darüber die Reffbändsel
  const seam = Math.abs(((x + 20) / 1.9) % 1 - 0.5);
  if (seam < 0.05) return void (s.l -= 0.3);
  if (seam < 0.11 && Math.floor(u * 4) & 1) return void (s.l += 0.16);
  if (Math.abs(u - 4.7) < 0.12) return void (s.l += 0.16);
}

/** So weit reicht er: hinten schleift er am Boden nach, an der Seite endet er überm Knie, vorn hängt nur noch ein Fetzen */
const hemline = (u: number, wide: number): number => (u < 0.4 ? 9 : 9 - 30 * ease((u - 0.4) / 0.35) + 8 * ease((u - 0.75) / 0.25) + 12 * wide * ease((u - 0.4) / 0.3));
function mantle(p: Puppet, q: Pose, C: M3, o: V3, A: Arm[], S: Body): V3[] {
  const L = LOOKS[q.stowed];
  const m = 16,
    n = 8;
  const wide = clamp01(q.lr[0]),
    full = q.lr[1];
  const off = outside(S, 1.4 * K);
  const spine = at(C, o, v(0, 11, 0));
  const lanes: V3[][] = [],
    line: V3[] = [];
  for (let j = 0; j <= m; j++) {
    const t = 1 - (2 * j) / m,
      u = Math.abs(t),
      s = t >= 0 ? 1 : -1;
    const arm = A[s > 0 ? 0 : 1];
    // die Kragenlinie: vom Nacken über die Schulter nach vorn zur Schließe – oder, ausgebreitet, den Arm entlang
    const P: V3[] = [v(0, 18.4, -8), v(7.4 * s, 19.8, -7), v(14 * s, 20.6, -2.4), v(15.6 * s, 19.4, 4), v(9.8 * s, 17.4, 8)];
    const k = u * 4,
      i0 = Math.min(3, Math.floor(k));
    const shut = at(C, o, mix(P[i0], P[i0 + 1], k - i0));
    const peak = add(arm.sh, turn(C, v(0, 5.4, -1.6)));
    const back = turn(C, v(0, 1.6, -2.6));
    const spread = u < 0.4 ? mix(at(C, o, P[0]), peak, u / 0.4) : u < 0.7 ? mix(peak, add(arm.e, back), (u - 0.4) / 0.3) : mix(add(arm.e, back), add(arm.hand, back), (u - 0.7) / 0.3);
    let a = mix(shut, spread, wide);
    line.push(shut);
    const flat = sub(a, spine);
    const out = norm([flat[0], 0, flat[2] * (1 - 0.6 * wide)]);
    // hinten schleift er am Boden nach, vorn reicht er bis zum Knie
    const own = 0.94 + 0.12 * noise(j, 4);
    const l = Math.max(2.4 * K, (a[1] + hemline(u, wide) * K) / n) * own;
    const lie = Math.max(0, 1 - u / 0.5) * (1 - 0.6 * wide);
    const Q = [a];
    let way = 0;
    for (let i = 0; i < n; i++) {
      const f = Math.sin(q.wave * TAU - i * 0.8 + j * 0.9),
        c = Math.sin(q.wave * TAU - i * 1.2 + j * 1.5 + 1);
      const bed = lie * Math.max(0, Math.min(1, (14 * K - way) / (5 * K)));
      const hang = add(add([0, -1, 0] as V3, mul(q.wind, (0.45 + 0.4 * (1 - u)) * (1 + 0.07 * i))), add(mul(out, 0.12 + 0.36 * full + 0.1 * f + (u > 0.7 ? 0.12 : 0)), mul([out[2], 0, -out[0]], (0.1 + 0.16 * full) * c)));
      const d = norm(mix(norm(hang), norm(add(mul(C[1], -1), mul(C[2], -0.26))), bed));
      a = off(add(a, mul(a[1] < 1.8 ? norm([d[0] + out[0] * 0.8, 0, d[2] + out[2] * 0.8]) : d, l)));
      way += l;
      Q.push(a);
    }
    lanes.push(Q);
  }
  const torn = q.worn > 0;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const X = lanes[j],
      Z = lanes[j + 1];
    const frayed = i >= n - 2,
      holed = torn && i > 1 && noise(i * 3 + 1, j * 5 + 2) > 0.66;
    p.cloth(X[i], X[i + 1], Z[i], Z[i + 1], L.coat, {
      group: 120,
      clip: frayed || holed
        ? (u, w) => {
            if (holed && Math.hypot(u - 0.5, w - 0.5) < 0.36 + 0.24 * noise(i, j)) return false;
            if (!frayed) return true;
            const x = (i + u - (n - 2)) / 2,
              c = 0.5 + 0.3 * (noise(j * 3, 4) - 0.5);
            return Math.abs(w - c) < 0.66 * (1 - x * x * (0.5 + (torn ? 0.55 : 0.3) * noise(j * 5, 11))) + 0.06;
          }
        : undefined,
      tex: (s): Col | void => {
        const u = i + s.x,
          w = j + s.y;
        // (die Bahnen laufen von seiner Linken nach rechts: außen ist, was vom Leib wegzeigt)
        if (s.z < 0) return souls(s, u, w, q);
        const f = Math.sin(w * 2.9 + 0.3 * u) + 0.35 * Math.sin(u * 1.2 + w);
        s.l += f > 0.72 ? 0.18 : f < -0.62 ? -0.2 : -0.02;
        if (q.stowed === SALZ) return sail(s, u, w - m / 2, n);
        // gestickt: eine Borte, und auf dem Rücken sein Wappen, das Gehörn
        const x = w - m / 2;
        if (u > n - 1.7 && u < n - 1.25) return void ((s.ramp = GOLD), (s.l -= 0.12));
        const hx = Math.abs(x),
          hy = u - 3.3;
        if (hy > -1.5 && hy < 1.7 && hx < 2.6) {
          const arc = Math.hypot(hx - 1, hy + 0.5);
          if ((hx < 0.62 && hy > -0.1 && hy < 1.5 - hx * 0.9) || (arc > 0.8 && arc < 1.24 && (hx > 1 || hy > 0) && hy < 0.7)) {
            if (hx > 0.12 && hx < 0.42 && hy > 0.3 && hy < 0.62) return THREAD;
            s.ramp = GOLD;
            s.l -= 0.08;
            return;
          }
        }
        // in Raserei brennt der Saum
        if (torn && !q.off && u > n - 2.6 && noise(Math.floor(u * 3), Math.floor(w * 3) + Math.floor(q.wave * 6)) > 0.62) return L.glow[u > n - 1.6 ? 1 : 2];
      },
    });
  }
  // der Kragen: Hermelin. Die schwarzen Tupfen sind Lider
  if (q.stowed !== MASCHINE) for (let j = 0; j < m; j++) {
    const a = line[j],
      b = line[j + 1];
    const e = q.fire >= 1 && !q.off;
    p.limb(a, b, 3.1 * K, 3.1 * K, C[2], L.pelt, {
      group: 121,
      tex: (s): Col | void => {
        const c = Math.atan2(s.nx, s.nz);
        for (const [h, t] of [[0.2, 0.3], [1.7, 0.75], [-1.3, 0.7], [2.9, 0.2]]) {
          const d = Math.hypot((c - h - 0.4 * (j & 1)) * 1.9, (s.t - t) * 3);
          if (d < 0.62) return e ? (d < 0.3 ? THREAD : L.glow[q.fire >= 2 ? 0 : 1]) : THREAD;
          if (d < 0.95) s.l -= e ? 0.3 : 0.05;
        }
        s.l += noise(Math.floor(c * 4 + 20), Math.floor(s.t * 5) + j * 3) > 0.6 ? 0.1 : -0.05;
      },
    });
    if (j % 2) lock(p, q, a, norm(add(sub(a, spine), [0, -9 * K, 0])), 3.6, 1.4, L.pelt, 121, j);
  }
  // die Schließen
  // (zwei goldene Totenköpfe, die sich ansehen)
  for (const j of [0, m]) {
    const M = times(C, rot(j ? 14 : -14, 0, j ? -16 : 16));
    p.ball(M, line[j], v(0, -0.6, 2.2), v(1.25, 1.3, 1.2), GOLD, { group: 122, tex: (s) => void (Math.abs(((s.x / K) * 1.6 + 9.5) % 1 - 0.5) < 0.16 ? (s.l -= 0.4) : (s.l -= 0.08)) });
    p.ball(M, line[j], v(0, 0.9, 2), v(1.9, 1.75, 1.5), GOLD, { group: 122, tex: (s) => (s.nz > 0.1 && Math.hypot((Math.abs(s.x) / K - 0.75) / 0.52, (s.y / K + 0.35) / 0.55) < 1 ? THREAD : void (s.l += 0.04)) });
  }
  return [3, 5, 8, 11, 13].map((j) => lanes[j][n]);
}
/** Die Schleppe trägt er nicht selbst: Unter dem Saum krabbeln Hände */
function pages(p: Puppet, q: Pose, C: M3, ends: V3[], c: V3): void {
  ends.forEach((e, i) => {
    if (e[1] > 7 * K) return;
    const out = norm([e[0] - c[0], 0, e[2] - c[2]]),
      side: V3 = [out[2], 0, -out[0]];
    const f = si(q.wave, i * 0.37);
    const o = add([e[0], 1.7 * K, e[2]], add(mul(out, (1 + 1.4 * f) * K), mul(side, 1.6 * f * K)));
    p.limb(add(o, add(mul(out, -6 * K), v(0, 1.6, 0))), o, 1.3 * K, 1.05 * K, C[2], DEAD, { group: 125 + (i & 1), tex: (s) => void (s.l -= s.t < 0.4 ? 0.2 : 0.02) });
    p.ball([side, [0, 1, 0], out], o, v(0, 0, 0.8), v(1.6, 1, 1.8), DEAD, { group: 125 + (i & 1) });
    for (let k = 0; k < 5; k++) {
      const a = (k - 2) * 0.42,
        up = Math.max(0, Math.sin(q.wave * TAU * 2 + k * 1.3 + i));
      const d = add(mul(out, Math.cos(a)), mul(side, Math.sin(a)));
      const m = add(o, add(mul(d, 2.6 * K), v(0, 0.6 + 1.4 * up, 0))),
        t = low(add(o, mul(d, (4.6 - Math.abs(k - 2) * 0.4) * K)), 0.7);
      t[1] = 0.8 + up * 1.6 * K;
      p.limb(add(o, mul(d, 1.2 * K)), m, 0.62 * K, 0.55 * K, [0, 1, 0], DEAD, { group: 127 + (k & 1), tex: (s) => void (s.l += 0.06) });
      p.limb(m, t, 0.55 * K, 0.35 * K, [0, 1, 0], DEAD, { group: 127 + (k & 1), tex: (s) => (s.t > 0.75 ? THREAD : void 0) });
    }
  });
}
/** Der Höllenfürst trägt keinen Mantel, sondern Schwingen: zusammengelegt hängen sie wie einer */
function wings(p: Puppet, q: Pose, C: M3, o: V3): void {
  const L = LOOKS[q.stowed],
    G = L.glow;
  const wide = clamp01(q.lr[0]),
    beat = 0.06 * si(q.wave) * (0.4 + q.lr[1]);
  for (const s of [1, -1]) {
    const w = (x: number, y: number, z: number): V3 => at(C, o, v(x * s, y, z));
    const root = w(5, 16, -7),
      elbow = mix(w(17, 24, -14), w(27, 27 + 14 * beat, -9), wide),
      wrist = mix(w(16, 30, -10), w(43, 35 + 40 * beat, -5), wide);
    p.limb(root, elbow, 2.6 * K, 2 * K, C[2], L.hide, { group: 130, tex: hide(q, 20) });
    p.limb(elbow, wrist, 2 * K, 1.5 * K, C[2], L.hide, { group: 130, tex: hide(q, 21) });
    p.limb(wrist, add(wrist, turn(C, v(2 * s, 6, 3))), 1.3 * K, 0.2 * K, C[2], L.horn, { group: 131, tex: (t) => void (t.l += 0.14) });
    // vier Finger, dazwischen die Haut
    const tips = [[50, 12, -6, 24, 10, -10], [42, -4, -9, 21, -7, -13], [29, -12, -12, 16, -18, -14], [15, -13, -13, 9, -24, -13]].map(([a, b, c, d, e, f], i) => {
      const t = add(mix(w(d, e, f), w(a, b + 60 * beat * (1 - i * 0.2), c), wide), mul(q.wind, 5 * K));
      return low(t, 1.2);
    });
    tips.forEach((t, i) => {
      const from = i < 3 ? wrist : mix(elbow, wrist, 0.1);
      p.limb(from, t, 1.1 * K, 0.35 * K, C[2], L.hide, { group: 132, tex: (x) => void (x.l += 0.06) });
      const a = i ? tips[i - 1] : wrist;
      if (!i) return;
      p.skin(wrist, a, from, t, mul(C[2], -4 * K), 0.22, L.coat, {
        group: 133 + (i & 1),
        clip: q.worn ? (x, y) => Math.hypot((x - 0.62) * 2.2, (y - 0.5) * 1.3) > 0.22 + 0.2 * noise(i, s + 3) : undefined,
        tex: (x): Col | void => {
          // Adern, in denen es glüht
          const d = Math.abs(Math.sin(x.y * 9 + Math.sin(x.x * 7 + i) * 1.4));
          if (d < 0.13 && x.x > 0.12 && x.x < 0.92 && !q.off) return q.fire >= 1 || q.worn ? G[2] : G[3];
          if (x.x > 0.95) return q.off ? L.coat[4] : G[2];
          x.l += 0.1 * Math.sin(x.x * 11);
        },
      });
    });
    p.skin(root, w(7, -8, -9), mix(elbow, wrist, 0.1), tips[3], mul(C[2], -3 * K), 0.2, L.coat, { group: 134, tex: (x) => void (x.l += Math.sin(x.y * 14) > 0.5 ? 0.08 : -0.05) });
  }
}

// ---------------------------------------------------------------- Was nur einer hat

/** Den Salzfürsten hat man gejagt wie einen Wal: Harpunen stecken in ihm, ihre Leinen schleifen nach. Wo sie eindrangen, blüht das Salz in Würfeln */
function salted(p: Puppet, q: Pose, C: M3, o: V3, A: Arm[]): void {
  const L = LOOKS[SALZ],
    G = L.glow,
    lit = !q.off;
  const w = (x: number, y: number, z: number): V3 => at(C, o, v(x, y, z));
  // Kristalle: auf den Schultern und den Rücken hinab
  for (let i = 0; i < 17; i++) {
    const s = i & 1 ? 1 : -1,
      back = i > 9;
    const c = back ? w(s * (1.6 + 4.6 * noise(i, 1)), 17.6 - (i - 10) * 1.9, -8.6 + 0.3 * i * 0.4) : add(A[s > 0 ? 0 : 1].sh, turn(C, v(s * (noise(i, 1) * 5.4 - 1.6), 4.7 - 1.6 * noise(i, 2), noise(i, 3) * 8 - 3.4)));
    const r = 1.2 + 1.5 * noise(i, 4);
    p.box(times(C, rot(90 * noise(i, 5), 50 * noise(i, 6) - 25, 60 * noise(i, 7) - 30)), c, [0, 0, 0], v(r, r * (1 + 0.5 * noise(i, 8)), r), L.pelt, {
      group: 156 + (i % 3),
      tex: (t) => (lit && q.fire >= 1 && noise(i, 9) > 0.45 && t.ny < 0.4 && t.nz > 0 ? G[q.fire >= 2 ? 1 : 2] : void (t.l += t.ny > 0.5 ? 0.16 : t.nx > 0.5 ? -0.16 : 0)),
    });
  }
  // drei Harpunen: zwei ragen ihm über die Schultern, eine steckt in der Flanke
  const spears: [V3, V3, number][] = [[[-8.8, 17.4, -7], [-21, 33, -15], 0], [[4.6, 14, -9], [17.4, 34, -21], 1], [[-3, 6, -11], [-9.4, 13, -26], 2]];
  for (const [a, b, i] of spears) {
    const from = w(...a),
      to = w(...b);
    p.limb(from, mix(from, to, 0.3), 0.7 * K, 0.7 * K, C[2], IRON, { group: 160, tex: (t) => void (t.l += t.t < 0.2 ? -0.1 : 0.16) });
    p.limb(mix(from, to, 0.26), to, 1.35 * K, 1.1 * K, C[2], TIMBER, { group: 161, tex: (t) => void (t.l += Math.floor(t.t * 7) === 1 || Math.floor(t.t * 7) === 2 ? 0.24 : Math.sin(t.t * 31 + i) > 0.6 ? -0.12 : 0) });
    p.ball(C, from, [0, 0, 0], v(1.7, 1.7, 1.4), GORE, { group: 162, tex: (t) => void (t.l += 0.08) });
    // die Leine: sie hängt vom Schaft und schwingt nach
    let c = mix(from, to, 0.42);
    for (let k = 0; k < 6; k++) {
      const e = low(add(c, add(v(0.8 * Math.sin(q.wave * TAU + k * 0.8 + i * 2), -2.9, 0.5 * Math.cos(q.wave * TAU + k + i)), mul(q.wind, 0.7 * k * 0.4 * K))), 0.8);
      p.limb(c, e, 0.62 * K, 0.62 * K, C[2], ROPE, { group: 163, tex: (t) => void (t.l += Math.floor(t.t * 4) & 1 ? 0.14 : -0.06) });
      c = e;
    }
  }
}

function finery(p: Puppet, q: Pose, C: M3, o: V3, N: M3, no: V3, A: Arm[]): void {
  const kind = q.stowed,
    L = LOOKS[kind],
    G = L.glow;
  const w = (x: number, y: number, z: number): V3 => at(C, o, v(x, y, z));
  const lit = !q.off;
  if (kind === GEBEIN) {
    // auf jeder Schulter ein Schädel, die Zähne in seinem Fleisch
    for (const s of [1, -1]) {
      const c = add(A[s > 0 ? 0 : 1].sh, turn(C, v(s * 2, 5.6, 2.6))),
        M = times(C, rot(26 * s, 16, -22 * s));
      p.ball(M, c, [0, 0, 0], v(4.4, 4.2, 4.8), L.horn, { group: 140, tex: (t) => {
        const x = Math.abs(t.x) / K,
          y = t.y / K;
        if (t.z > 0 && Math.hypot((x - 1.7) / 1.15, (y + 0.3) / 1.1) < 1) return lit && q.fire >= 1 ? G[1] : THREAD;
        if (t.z > 0 && x < 0.55 && y < -1.2 && y > -2.2) return THREAD;
      } });
      for (let i = 0; i < 4; i++) p.box(M, c, v((i - 1.5) * 1.05, -4, 3.4), v(0.44, 1.1, 0.5), TOOTH, { group: 141 + (i & 1) });
    }
    // Wirbel den Rücken hinab
    for (let i = 0; i < 6; i++) p.ball(C, o, v(0, 16.4 - i * 3, -10 + 0.35 * i), v(1.7, 1.2, 1.7), L.horn, { group: 142 + (i & 1) });
  } else if (kind === FLUT) {
    // Seepocken auf Schultern und Brust, Tang an den Armen, und um den Leib ein Tau
    for (let i = 0; i < 16; i++) {
      const s = i & 1 ? 1 : -1,
        A1 = A[s > 0 ? 0 : 1];
      const a = noise(i, 1) * 3 - 0.6,
        b = noise(i, 2) * TAU;
      const d = norm([Math.cos(b) * 0.8 * s, Math.sin(a), Math.sin(b)]);
      const c = add(A1.sh, turn(C, mul(d, 5.8 * K)));
      p.ball(C, c, [0, 0, 0], v(1.2 + noise(i, 3), 1.2 + noise(i, 3), 1.2 + noise(i, 3)), L.pelt, { group: 143 + (i & 1), tex: (t) => (dot([t.nx, t.ny, t.nz], d) > 0.86 ? THREAD : void 0) });
    }
    for (const A1 of A) for (let i = 0; i < 4; i++) lock(p, q, mix(A1.sh, A1.e, 0.2 + i * 0.22), [0, -1, 0.1], 9 - i, 0.9, L.fur, 145, i);
  } else if (kind === STURM) {
    // Fangstangen auf den Schultern
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) {
      const a = add(A[s > 0 ? 0 : 1].sh, turn(C, v(s * (i * 2 - 2.4), 4.4, -1.6 + i))),
        b = add(a, turn(C, v(s * (2.4 + i * 1.5), 10.5 - i * 2.4, -2)));
      p.limb(a, b, 0.8 * K, 0.5 * K, C[2], L.horn, { group: 146, tex: (t) => void (t.l += Math.floor(t.t * 9) % 2 ? 0.1 : -0.05) });
      p.ball(C, b, [0, 0, 0], v(1.05, 1.05, 1.05), L.horn, { group: 147, tex: () => (lit && q.fire >= 1 ? G[noise(i, Math.floor(q.wave * 8)) > 0.4 ? 0 : 1] : void 0) });
    }
  } else if (kind === FROST) {
    // Eis wächst ihm aus dem Rücken
    for (let i = 0; i < 9; i++) {
      const s = i % 3 - 1;
      const a = w(s * 6 + noise(i, 1) * 2, 18.6 - Math.floor(i / 3) * 3.4, -6.4),
        b = add(a, turn(C, v(s * 4.4, 7.4 - Math.floor(i / 3) * 2.2, -5.4 - 2 * noise(i, 2))));
      p.limb(a, b, 1.7 * K, 0.2 * K, C[2], L.horn, { group: 148 + (i & 1), tex: (t) => void (t.l += t.nx < 0 ? 0.18 : 0.02) });
    }
  } else if (kind === MASCHINE) {
    // das Gesicht schwimmt hinter Glas: ein stählerner Ring, ein Glanz darauf; aus dem Rücken laufen Schläuche hinein
    const n = 18;
    const R = (i: number): V3 => {
      const a = (i / n) * TAU,
        x = Math.sin(a) * 8.2,
        y = BELLY[1] - 0.3 + Math.cos(a) * 8.6;
      return onFace(C, o, x, y, Math.max(3.4, front(x * 0.96, BELLY[1] + (y - BELLY[1]) * 0.94) + 0.9));
    };
    for (let i = 0; i < n; i++) p.limb(R(i), R(i + 1), 1.35 * K, 1.35 * K, C[2], L.horn, { group: 150, tex: (t) => void (i % 3 === 0 && t.t < 0.4 ? (t.l += 0.26) : (t.l -= 0.04)) });
    for (const s of [1, -1]) {
      let a = R(s > 0 ? 3 : 15);
      for (const [x, y, z] of [[13.6, 9.4, 5], [15.4, 12, -4], [9, 12.6, -10.6], [4, 5, -10]]) {
        const b = w(x * s, y, z);
        p.limb(a, b, 1.15 * K, 1.15 * K, C[2], L.fur, { group: 151, tex: (t) => (lit && Math.abs(((t.t * 3 - q.wave * 2 + 9) % 1) - 0.5) < 0.12 ? G[q.fire >= 1 ? 1 : 2] : void (Math.floor(t.t * 8) % 2 ? (t.l += 0.14) : 0)) });
        a = b;
      }
      // ein Auspuff auf jeder Schulter
      const c = add(A[s > 0 ? 0 : 1].sh, turn(C, v(s * -1, 4, -4)));
      p.limb(c, add(c, turn(C, v(s * 1.4, 8, -2))), 2 * K, 1.7 * K, C[2], L.horn, { group: 152, tex: (t) => (t.t > 0.92 && t.ny > 0.4 ? (lit ? G[2] : MAW[0]) : void (Math.floor(t.t * 6) % 2 ? (t.l -= 0.12) : 0)) });
    }
  } else if (kind === NEBEL) {
    // Pilze auf den Schultern, Efeu quer über die Brust
    for (let i = 0; i < 8; i++) {
      const s = i & 1 ? 1 : -1;
      const a = add(A[s > 0 ? 0 : 1].sh, turn(C, v(s * (noise(i, 1) * 5 - 1), 5 - noise(i, 2) * 1.4, noise(i, 3) * 7 - 3))),
        l = 1.6 + 2.2 * noise(i, 4);
      const b = add(a, turn(C, v(s * 0.6, l, 0.3)));
      p.limb(a, b, 0.6 * K, 0.5 * K, C[2], TOOTH, { group: 153 });
      p.ball(C, b, v(0, 0.3, 0), v(1.7 + noise(i, 5), 1.1, 1.7 + noise(i, 5)), L.coat, { group: 154 + (i & 1), clip: (_x, y) => y > -0.4 * K, tex: (t) => (lit && noise(Math.floor(t.x * 0.7), Math.floor(t.z * 0.7) + i) > 0.74 ? G[q.fire >= 1 ? 1 : 2] : void (t.l += 0.12)) });
    }
  } else if (kind === SALZ) {
    salted(p, q, C, o, A);
  } else if (kind === ASCHE && lit) {
    // Glut rieselt von ihm ab
    for (let i = 0; i < 12; i++) {
      const t = (q.wave + noise(i, 1)) % 1;
      const a = w((noise(i, 2) - 0.5) * 34, 24 - t * 34, (noise(i, 3) - 0.5) * 26);
      p.ball(C, low(a, 1), [0, 0, 0], v(0.55, 0.55, 0.55), G, { group: 155, tex: () => G[t < 0.5 ? 1 : 2] });
    }
  }
  void N;
  void no;
}

// ---------------------------------------------------------------- Die Grube und die, die darin warten

/** Der Boden bricht auf: ein Ring aus Schollen, darin steht die Glut. r = so weit (Einheiten) */
function pit(p: Puppet, q: Pose, r: number, hot: number, c: V3 = [0, 0, 0]): void {
  if (r < 1) return;
  const L = LOOKS[q.stowed],
    G = L.glow;
  const I: M3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  p.ball(I, c, [0, 0, 0], [r * K, 0.9, r * 0.82 * K], SOIL, {
    group: 200,
    tex: (s): Col => {
      const d = Math.hypot(s.x / r, s.z / (r * 0.82)) / K + 0.12 * noise(Math.floor(s.x * 0.3) + 30, Math.floor(s.z * 0.3) + 30);
      return hot <= 0 ? SOIL[0] : d < 0.5 * hot ? G[1] : d < 0.8 * hot ? G[2] : d < 0.95 ? G[3] : SOIL[0];
    },
  });
  const n = 13;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.2 * noise(i, 1),
      k = 0.75 + 0.5 * noise(i, 2);
    const o = add(c, [Math.sin(a) * r * 1.03 * K, 0.6 * K * k, Math.cos(a) * r * 0.85 * K]);
    const M = rot((a / TAU) * 360, -34 - 20 * noise(i, 3), 20 * (noise(i, 4) - 0.5));
    p.box(M, o, [0, 0, 0], v(Math.min(4.2, r * 0.3) * k, 1.1, 2.4 * k), SOIL, { group: 201 + (i % 3), tex: (s) => (s.nz < -0.5 && hot > 0 ? G[3] : void (s.l += s.ny > 0.5 ? 0.1 : -0.05)) });
  }
}
/** Ein Arm aus der Erde: von root greift er nach to */
function reach(p: Puppet, root: V3, to: V3, k: number, i: number, wave: number): void {
  if (k <= 0) return;
  const full = mix(root, to, k);
  const m = add(mix(root, full, 0.5), v(1.6 * Math.sin(i * 2.3), 2 + 1.4 * Math.sin(wave * TAU + i), 1.6 * Math.cos(i * 2.3)));
  p.limb(root, m, 1.7 * K, 1.35 * K, [0, 0, 1], DEAD, { group: 210 + (i % 4), tex: (s) => void (s.l -= 0.16 * (1 - s.t) + (noise(Math.floor(s.x), Math.floor(s.y * 0.4) + i) > 0.8 ? 0.14 : 0)) });
  p.limb(m, full, 1.35 * K, 1 * K, [0, 0, 1], DEAD, { group: 210 + (i % 4) });
  const d = norm(sub(full, m)),
    x = norm(cross(d, [0.2, 0.3, 1])),
    y = cross(x, d);
  p.ball([x, d, y], full, v(0, 0.8, 0), v(1.7, 1.7, 1), DEAD, { group: 214 + (i % 4) });
  for (let j = 0; j < 4; j++) {
    const a = add(full, add(mul(x, (j - 1.5) * 0.95 * K), mul(d, 2 * K))),
      b = add(a, add(mul(d, 2.4 * K), mul(y, (0.6 + 0.9 * Math.sin(wave * TAU * 2 + j + i)) * K)));
    p.limb(a, b, 0.62 * K, 0.4 * K, y, DEAD, { group: 214 + (j & 1), tex: (s) => (s.t > 0.8 ? THREAD : void (s.l += 0.06)) });
  }
}

/** Zwei Pranken brechen aus dem Boden, erst die eine, dann die andere, und krallen sich fest */
function burst(p: Puppet, q: Pose): void {
  for (const s of [-1, 1]) {
    const t = q.shells - (s < 0 ? 0.6 : 2.2);
    if (t < 0) continue;
    const up = ease(t / 1.4),
      grab = ease((t - 1.6) / 1.4);
    const hand = v(s * 14, -9 + 17 * up - 3.5 * grab, 13);
    const y = norm([0.1 * s, 1 - 1.1 * grab, 0.75 * grab]),
      x = norm(cross(y, [0, 0.2, 1])),
      M: M3 = [x, y, cross(x, y)];
    const e = add(hand, mul(y, -11 * K));
    p.limb(e, hand, 4.4 * K, 2.7 * K, M[2], LOOKS[q.stowed].hide, { group: 96 + s, tex: hide(q, 15 + s, true) });
    p.limb(mix(e, hand, 0.66), mix(e, hand, 0.88), 3.8 * K, 3.5 * K, M[2], IRON, { group: 98 + s, tex: (o) => void (o.l += 0.06) });
    claw(p, q, { M, hand, s }, 0.75 - 0.6 * up + 0.35 * grab, 92 + 4 * s);
    if (t < 2.4) for (let i = 0; i < 7; i++) p.drops.push({ at: add(hand, v((noise(i, 1) - 0.5) * 12, 3 + 9 * t * noise(i, 2) - 2 * t * t, (noise(i, 3) - 0.5) * 10)), size: 2 });
  }
}

// ---------------------------------------------------------------- Zusammengesetzt

/** alles außer dem Gesicht am Bauch; half: 1 = nur unten, 2 = nur oben */
function body(p: Puppet, q: Pose, B: Bones, half = 0): void {
  const { H, hip, C, waist, N, neck, arms: A } = B;
  const S = shanks(q, B);
  if (half !== 2) legs(p, q, S);
  if (half === 1) {
    p.ball(H, hip, v(0, -0.6, 0), v(8.8, 5.6, 7), LOOKS[q.stowed].fur, { group: 1, tex: shag(9) });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      lock(p, q, at(H, hip, v(Math.sin(a) * 7.6, 0.6, Math.cos(a) * 6)), norm(turn(H, [Math.sin(a) * 0.5, -1, Math.cos(a) * 0.5])), 6.4, 1.6, LOOKS[q.stowed].fur, 1, i);
    }
    return;
  }
  // (wer aus der Erde kommt, von dem sieht man zuerst die Hände)
  const buried = q.solo === 2 && q.shells < 5.5;
  torso(p, q, H, hip, C, waist, !half);
  if (!half && q.solo !== 2 && q.solo !== 4) {
    tail(p, q, H, hip);
    trophies(p, q, H, hip, S);
  }
  p.limb(at(C, waist, v(0, 14.4, 0.6)), at(N, neck, v(0, 4, 1)), 7.4 * K, 5 * K, C[2], LOOKS[q.stowed].hide, { group: 2, tex: hide(q, 9) });
  beast(p, q, N, neck);
  if (buried) return burst(p, q);
  arms(p, q, C, A);
  if ((q.solo === 2 || q.solo === 4) && waist[1] < -9 * K) return;
  if (q.stowed === HOELLE) wings(p, q, C, waist);
  else {
    const block: Body = [
      [at(C, waist, v(5, 13, -1)), at(C, waist, v(-5, 13, -1)), 8.6 * K],
      [at(C, waist, v(0, 4, 0)), at(C, waist, v(0, 4, 0)), 8.4 * K],
    ];
    if (!half) for (const s of S) block.push([s.j, s.k, 6.6 * K], [s.k, s.hock, 4.4 * K]);
    const ends = mantle(p, q, C, waist, A, block);
    if (!q.off && q.solo !== 3) pages(p, q, C, ends, [hip[0], 0, hip[2]]);
  }
  finery(p, q, C, waist, N, neck, A);
}

/** Was es schreit, hat auch ein Gesicht: ein Fluch im Flug. Ein Schädel aus lauter Glut, das Maul bis zum Anschlag offen, Hörner hat er auch schon – und was hinter ihm herweht, brennt noch */
function damned(q: Pose): Puppet {
  const p = new Puppet(),
    L = LOOKS[q.stowed],
    // (Reif strahlt am hellsten: eine Stufe dunkler)
    G = KINDS[q.stowed] === 'frost' ? [L.glow[0], L.glow[2], L.glow[3], THREAD] : L.glow;
  const w = q.wave,
    M: M3 = rot(7 * si(w), -13, 6 * si(w, 0.2)),
    o: V3 = [0, 0, 0];
  // (im Spiel leuchtet es fast doppelt so hell: das Gesicht muss dunkel genug bleiben, dass man es noch sieht)
  const bone: Col[] = [THREAD, G[3], G[3], G[2], G[2], G[1]];
  const gape = 37 + 9 * si(w * 2);
  // Hirnschale und Augenhöhlen: groß, schräg vor Zorn, tief darin ein Funke
  p.ball(M, o, v(0, 1.3, -0.8), v(3.9, 3.9, 4.5), bone, {
    group: 1,
    tex: (s): Col | void => {
      const ax = Math.abs(s.x / K),
        y = s.y / K + 1.3,
        z = s.z / K - 0.8;
      const e = Math.hypot((ax - 2.3) / 1.75, (y - 0.7 - 0.5 * (ax - 2.3)) / 1.55, (z - 2.6) / 2.1);
      if (e < 1) return e < 0.44 ? G[0] : THREAD;
      s.l += (y > 1.6 ? 0.08 : -0.06) - (e < 1.35 ? 0.24 : 0);
      if (noise(Math.floor(s.x * 0.5 + 30), Math.floor(s.z * 0.5 + 30)) > 0.8) s.l -= 0.2;
    },
  });
  // Wangen, Schnauze mit dem Loch, wo die Nase war, Oberkiefer
  for (const s of [1, -1]) p.limb(at(M, o, v(s * 3.2, -0.6, 0.4)), at(M, o, v(s * 1.8, -1.7, 3.6)), 1.05 * K, 0.9 * K, M[2], bone, { group: 2, tex: (t) => void (t.l += 0.02) });
  p.ball(M, o, v(0, -0.9, 3.2), v(2.2, 1.7, 3), bone, { group: 2, tex: (s): Col | void => (Math.hypot((Math.abs(s.x / K) - 0.5) / 0.5, (s.y / K - 0.5) / 0.8, (s.z / K - 2.1) / 1.2) < 1 ? THREAD : void (s.l += 0.04)) });
  // der Unterkiefer hängt
  const J = times(M, rot(0, gape, 0)),
    j = at(M, o, v(0, -2, -0.8));
  for (const s of [1, -1]) p.limb(at(J, j, v(s * 2.7, -0.4, 0)), at(J, j, v(s * 1.2, -1.6, 5)), 0.9 * K, 0.75 * K, J[2], bone, { group: 4, tex: (t) => void (t.l -= 0.06) });
  p.ball(M, o, v(0, -3.6, 0.8), v(2.6, 2.6, 2.2), G, { group: 5, tex: (s): Col => (s.f > 0.86 ? G[2] : s.f > 0.7 ? G[3] : THREAD) });
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.86,
      z = 5.6 - 0.35 * (i - 2) ** 2,
      l = i % 4 ? 0.8 : 2;
    p.limb(at(M, o, v(x, -1.9, z)), at(M, o, v(x * 0.95, -1.9 - l, z)), 0.42 * K, 0.16 * K, M[2], bone, { group: 6, tex: () => G[0] });
    if (i % 2) p.limb(at(J, j, v(x * 0.8, -1.2, z - 0.8)), at(J, j, v(x * 0.75, 0.6, z - 0.8)), 0.4 * K, 0.16 * K, J[2], bone, { group: 6, tex: () => G[0] });
  }
  for (const s of [1, -1]) {
    const a = at(M, o, v(s * 2.7, 3.8, -0.8)),
      b = at(M, o, v(s * 5.6, 5.6, -2.4)),
      c = at(M, o, v(s * 6.6, 8.8, -0.6));
    p.limb(a, b, 1.25 * K, 0.95 * K, M[2], L.horn, { group: 8, tex: (t) => void (t.l += 0.2 - (Math.floor(t.t * 4) % 2 ? 0.2 : 0)) });
    p.limb(b, c, 0.95 * K, 0.25 * K, M[2], L.horn, { group: 8, tex: (t) => void (t.l += 0.2) });
  }
  // die Glut: Zungen, die sich nach hinten losreißen, dazwischen sieht man hindurch
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + 0.7,
      r = 2 + 1.7 * noise(i, 2),
      l = (8 + 8 * noise(i, 1)) * (0.75 + 0.25 * si(w + i * 0.31));
    const root = v(Math.cos(a) * r, 1 + Math.sin(a) * r, -3);
    const at1 = (u: number): V3 => add(root, v(Math.cos(a) * 1.8 * u + 1.7 * u * si(w + i * 0.23 - 0.6 * u), Math.sin(a) * 1.4 * u + 2.6 * u * u + 1.5 * u * si(w + i * 0.37 - 0.6 * u), -l * u));
    for (let n = 0; n < 3; n++) p.limb(at1(n / 3), at1((n + 1) / 3), (1.25 - 0.36 * n) * K, (0.89 - 0.36 * n + (n === 2 ? 0.02 : 0)) * K, [1, 0, 0], G, { group: 9 + (i & 1), tex: (t): Col => (n === 0 && t.f > 0.7 ? G[0] : n < 2 && t.f > 0.45 ? G[1] : n < 2 ? G[2] : G[3 - (t.f > 0.7 ? 1 : 0)]) });
  }
  for (let i = 0; i < 5; i++) {
    const u = (w + i * 0.2) % 1;
    p.ball(M, v(3.4 * Math.sin(i * 2.6), 2 + 3 * u + 2 * Math.cos(i * 2.1), -5 - 13 * u), [0, 0, 0], mul(v(0.7, 0.7, 0.7), 1 - 0.6 * u), G, { group: 11, tex: () => G[u < 0.5 ? 1 : 2] });
  }
  return p;
}

function dress(q: Pose): Puppet {
  if (q.solo === 8) return damned(q);
  const p = new Puppet();
  p.big = true;
  p.coarse = true;
  p.blood = GORE;
  const L = LOOKS[q.stowed],
    G = L.glow;
  const i = q.shells;
  if (q.solo === 1) return relics(p, q);
  if (q.solo === 7) return blown(p, q);
  const B = bones(q, BUILD);
  const { C, waist } = B;

  if (q.solo === 6) {
    // vom Mund aus zerrissen: Die Beine wissen es noch nicht
    const low1 = q.trail!;
    const U = bones(low1, BUILD);
    body(p, { ...low1, stowed: q.stowed, worn: q.worn, trail: null }, U, 1);
    // unten: das Becken steht offen wie eine Schüssel, darin, was nicht mit hinaufwollte
    const m = at(U.H, U.hip, v(0, 3.6, 0)),
      flesh = raw(3),
      meat = raw(6);
    p.ball(U.H, m, [0, 0, 0], v(8.6, 3.2, 7.2), GORE, { group: 220, tex: (s) => (flesh(s), void (s.ny > 0.9 ? (s.l -= 0.3) : 0)) });
    for (let k = 0; k < 13; k++) {
      // (der Rand ist gerissen, nicht geschnitten: mal Haut, mal nur das darunter, und es hängt nach außen)
      const a = k * 0.483 + 0.2,
        n = noise(k, 2),
        c = Math.sin(a),
        d = Math.cos(a);
      p.limb(at(U.H, m, v(c * 7, 0.8, d * 5.8)), at(U.H, m, v(c * (9.4 + 1.6 * n), 1.6 - 4.6 * noise(k, 3), d * (8 + 1.6 * n))), (1.3 + 0.5 * n) * K, 0.45 * K, [0, 0, 1], k % 3 ? GORE : L.hide, { group: 221 + (k & 1), tex: k % 3 ? flesh : undefined });
    }
    for (const s of [1, -1]) p.limb(at(U.H, m, v(s * 5.6, 0.4, -2)), at(U.H, m, v(s * 6.6, 4.2, 1.6)), 1.5 * K, 0.6 * K, [0, 0, 1], FANG, { group: 223, tex: (t) => void (t.t > 0.75 ? (t.l -= 0.4) : 0) });
    for (let k = 0; k < 4; k++) p.ball(U.H, at(U.H, m, v(0.3 * si(k * 0.3), 1.8 + 1.9 * k, -2.6 - 0.35 * k)), [0, 0, 0], v(1.7 - 0.12 * k, 1.05, 1.6 - 0.12 * k), FANG, { group: 224 + (k & 1), tex: (t) => void (t.l -= 0.12 * (k & 1)) });
    p.limb(at(U.H, m, v(0, 8, -3.8)), at(U.H, m, v(0.8, 10.4, -3.2)), 1 * K, 0.2 * K, [0, 0, 1], FANG, { group: 226 });
    // Gedärm: über den Rand und zwischen die Knie
    const rope = (A: V3[], r: number, g: number): void => {
      for (let k = 0; k + 1 < A.length; k++) p.limb(low(A[k], r), low(A[k + 1], r), r * K, r * K, [0, 0, 1], LIP, { group: g + (k & 1), tex: (t) => void (t.l += Math.floor(t.t * 4) % 2 ? -0.16 : 0.04) });
    };
    rope([v(-3, 1.6, 2), v(-1.6, 3, 4.4), v(1.4, 2.6, 5.4), v(2.4, -1.4, 8.4), v(1.2, -6, 8.8), v(2.6, -10, 9.6)].map((o) => at(U.H, m, o)), 1.15, 227);
    rope([v(3.4, 2, 1), v(3.8, 3, 3.4), v(-0.6, 2, 6.6), v(-2.2, -3, 8.6)].map((o) => at(U.H, m, o)), 1, 229);
    body(p, q, B, 2);
    visage(p, q, C, waist, false, true);
    // oben: von unten sieht man hinein, und es hängt noch heraus
    const O = onFace(C, waist, 0, 0, 0),
      u = (x: number, y: number, z: number): V3 => at(C, O, vf(BELLY[0] + x * GIRTH[0], BELLY[1] - 0.66 * GIRTH[1] + y, BELLY[2] + z * GIRTH[2]));
    for (let k = 0; k < 17; k++) {
      const a = k * 0.37 + 0.1,
        n = noise(k, 7),
        c = Math.sin(a) * 0.74,
        d = Math.cos(a) * 0.74;
      p.limb(u(c, 0.3, d), low(u(c * (1.02 + 0.16 * n), -1.6 - 3.4 * noise(k, 8), d * (1.02 + 0.16 * n)), 0.5), (1.3 + 0.5 * n) * K, 0.35 * K, C[2], k % 3 ? GORE : L.hide, { group: 232 + (k & 1), tex: k % 3 ? meat : undefined });
    }
    for (let k = 0; k < 8; k++) {
      const s = k % 2 ? 1 : -1,
        z = 0.5 - 0.32 * (k >> 1);
      p.limb(u(s * 0.62, -0.2, z), low(u(s * (0.3 + 0.12 * noise(k, 9)), -3.4 - 1.4 * noise(k, 10), z), 0.4), 0.85 * K, 0.35 * K, C[2], FANG, { group: 234, tex: (t) => void (t.t > 0.7 ? (t.l -= 0.35) : 0) });
    }
    rope([u(-0.2, -1, 0.1), u(-0.34, -4.5, 0.2), u(-0.2, -8, 0.4), u(-0.36, -12, 0.5)], 1.1, 236);
    rope([u(0.2, -1, 0.2), u(0.3, -5, 0.3), u(0.5, -9, 0.4)], 0.95, 238);
    if (q.spray) spray(p, C, at(C, waist, v(0, -2, 4)), q.spray, 40);
    return p;
  }

  if (q.solo === 2) {
    p.floor = true;
    pit(p, q, ease((i + 1) / 5) * 19 * (1 - ease((i - 12) / 5)), 1);
  }
  if (q.solo === 4) {
    p.floor = true;
    // abgeholt: Es steht im Vertrag
    const r = ease((i - 1) / 5) * 19 * (1 - 0.93 * ease((i - 19) / 4));
    pit(p, q, r, i > 21 ? 0 : 1);
    if (i < 21.5) {
      const grab = ease((i - 2.5) / 5);
      const T: V3[] = [
        at(B.legs[0].T, B.legs[0].a, v(3, 5, 0)), at(B.legs[1].T, B.legs[1].a, v(-3, 6, 1)), at(C, waist, v(9, 1, 5)), at(C, waist, v(-9, 3, 4)),
        at(C, waist, v(12, 15, 3)), at(C, waist, v(-12, 14, 4)), mix(B.arms[0].e, B.arms[0].hand, 0.4), mix(B.arms[1].e, B.arms[1].hand, 0.5), at(C, waist, v(3, 12, 9)), at(B.N, B.neck, v(-3, 1, 7)),
      ];
      T.forEach((t, k) => {
        const a = k * 2.4 + 0.5,
          root = v(Math.sin(a) * r * 0.75, -1.4, Math.cos(a) * r * 0.62);
        // (keiner reicht höher, als sein Arm lang ist: Die oberen kommen erst, wenn er tiefer sinkt)
        const d = sub(t, root),
          l = len(d);
        reach(p, root, add(root, mul(d, Math.min(1, (30 * K) / l))), clamp01(grab * 1.5 - 0.05 * k), k, q.wave);
      });
    }
    if (i > 19) relic(p, i - 19);
    if (B.hip[1] < -46 * K) return p;
  }
  if (q.solo === 5 && i > 17) return relicsOf(p, q, i - 17);

  body(p, q, B);
  if (q.solo === 2 && i < 5.5) return p;
  if (q.solo === 3 || q.solo === 5) {
    // das Gesicht verschluckt den, der es trägt: erst, was am nächsten ist, zuletzt die Hörner
    const e = q.solo === 3 ? i / 7 : (i - 6) / 9;
    const M = onFace(C, waist, 0, mouth(q.slide).y, 7);
    if (e > 0) p.warp((o) => {
      const d = len(sub(o, M)) / (54 * K);
      const t = ease((e / 0.78) * 1.7 - 0.7 * Math.min(1, d));
      return { at: mix(o, M, t), k: 1 - 0.97 * t };
    });
    if (e > 0.72) p.clear((o) => len(sub(o, M)) < 9 * K);
    visage(p, q, C, waist, false, false, e > 0.5);
    if (e < 0.4) chains(p, q, B, C, waist);
    if (e > 0.5) {
      // was hinten noch dranhängt, zieht es sich auch noch herein
      const O = onFace(C, waist, 0, 0, 0),
        meat = raw(8);
      for (let k = 0; k < 15; k++) {
        const a = k * 2.4,
          r = 0.35 + 0.62 * noise(k, 4),
          x = Math.sin(a) * r,
          y = Math.cos(a) * r,
          z = -Math.sqrt(Math.max(0, 1 - r * r)),
          l = 5 + 8 * noise(k, 6);
        const from = at(C, O, vf(BELLY[0] + x * GIRTH[0] * 0.94, BELLY[1] + y * GIRTH[1] * 0.94, BELLY[2] + z * GIRTH[2] * 0.94)),
          bend = add(from, turn(C, v(x * l * 0.5, y * l * 0.5 + 1, -l * 0.6))),
          tip = add(bend, turn(C, v(3 * si(q.wave * 2 + k * 0.3), -2.4, -l * 0.5)));
        const R = k % 4 === 0 ? FANG : k % 4 === 1 ? L.hide : GORE;
        p.limb(from, bend, (R === FANG ? 1.1 : 1.8) * K, (R === FANG ? 0.9 : 1.2) * K, C[2], R, { group: 240 + (k & 3), tex: R === GORE ? meat : undefined });
        p.limb(bend, tip, (R === FANG ? 0.9 : 1.2) * K, 0.3 * K, C[2], R, { group: 240 + (k & 3), tex: R === GORE ? meat : undefined });
      }
    }
    if (e > 0.76) {
      const k = 1 - ease((e - 0.76) / 0.26);
      p.warp((o) => ({ at: add(M, [(o[0] - M[0]) * Math.max(k, 0.06), (o[1] - M[1]) * k, (o[2] - M[2]) * k]), k: Math.max(0.05, k) }));
    }
    p.muzzle = M;
    return p;
  }
  visage(p, q, C, waist);
  chains(p, q, B, C, waist);
  p.muzzle = onFace(C, waist, 0, mouth(q.slide).y, 9);
  if (q.fire >= 2 && q.slide > 0.6 && !q.off) {
    // was er schreit, sieht man: Fetzen von Licht
    for (let k = 0; k < 14; k++) {
      const a = k * 2.4,
        u = (q.wave * 1.7 + noise(k, 1)) % 1;
      const d = add(p.muzzle, turn(C, v(Math.cos(a) * (2 + 9 * u), Math.sin(a) * (2 + 7 * u), 1 + 13 * u)));
      p.ball(C, d, [0, 0, 0], v(0.9 - 0.5 * u, 0.9 - 0.5 * u, 0.9 - 0.5 * u), G, { group: 230, tex: () => G[u < 0.4 ? 0 : 1] });
    }
  }
  const hit = at(C, waist, v(-5, 12, 8));
  if (q.hurt > 0) p.wounds.push({ at: hit, r: q.hurt * 1.5 }, { at: at(C, waist, v(7, 15, 6)), r: q.hurt }, { at: at(C, waist, v(-4, 12, -9)), r: q.hurt * 1.2 });
  if (q.spray > 0) spray(p, C, hit, q.spray * 1.3, 26);
  return p;
}

/** Die Krone am Boden, t Bilder nach dem Aufschlag */
function relic(p: Puppet, t: number): void {
  const f = toss(v(6, 9, 4), [2.6, 3, 3], 1.2 * K, t);
  crown(p, rot(40 + t * 24 * (1 - f.k), 8 + 60 * (1 - f.k), 10 + 40 * (1 - f.k)), f.at);
}
/** Übrig bleibt, was es nicht herunterbekommen hat: die Krone, die Ketten – und das Gebiss */
function relicsOf(p: Puppet, q: Pose, t: number): Puppet {
  relic(p, t);
  for (const s of [1, -1]) {
    let a = v(s * 3, 1, 6);
    for (let i = 0; i < 7; i++) {
      const b = v(s * (4.4 + i * 1.7), 1, 6 + 2.6 * Math.sin(i * 1.4 + s));
      p.limb(a, b, (i & 1 ? 0.6 : 0.95) * K, (i & 1 ? 0.6 : 0.95) * K, [0, 1, 0], IRON, { group: 240 + (i & 1), tex: (x) => void (x.l += i & 1 ? 0 : 0.14) });
      a = b;
    }
  }
  const J = rot(-24, -12, 0);
  for (const u of [1, -1]) for (let i = 0; i < 7; i++) {
    const a = ((i - 3) / 3) * 1.2;
    const c = at(J, v(-6, 1.4, 8), v(Math.sin(a) * 4, u > 0 ? 2.6 : 0.3, Math.cos(a) * 3.4));
    p.box(times(J, rot((a * 180) / Math.PI, 0, 0)), c, [0, 0, 0], v(0.62, 1.05, 0.5), TOOTH, { group: 242 + (i & 1), tex: (x) => void (x.l += 0.08) });
    p.ball(J, c, v(0, u * 1, -0.2), v(0.95, 0.6, 0.9), GORE, { group: 244, tex: (x) => void (x.l += 0.14) });
  }
  return p;
}
/** Horn und Krone fliegen: das Horn bohrt sich in den Boden, die Krone rollt auf dem Rand davon */
function relics(p: Puppet, q: Pose): Puppet {
  const t = q.shells;
  const h = toss(v(12, 60, 4), [6, 5, 4], 5 * K, t),
    M = rot(20 + 10 * t * (1 - h.k), 200 * h.k - 20, 150 * h.k);
  const mid = at(M, [0, 0, 0], v(...along2(LOOKS[q.stowed].horns, 0.62)));
  horn(p, { ...q, off: 0, fire: 1 }, M, sub(h.at, mid), 1, 0.27, 1);
  const c = toss(v(9, 56, 5), [3.4, 4, 6.4], 4.8 * K, t),
    roll = Math.max(0, t - 11);
  if (c.k < 1) crown(p, rot(30 * t, 70 * t, 40), c.at);
  else {
    // (sie trudelt, wie eine Münze trudelt)
    const lie = ease(roll / 7);
    crown(p, times(rot(roll * 46, 0, 0), rot(0, 88 * (1 - lie) + 6, 0)), [c.at[0], (4.8 - 3.6 * lie) * K, c.at[2] + 9 * lie]);
  }
  return p;
}
/** Rohes Fleisch: Fasern, Fett, und dazwischen ist es schwarz */
const raw = (seed: number) => (s: Spot): void => {
  const n = noise(Math.floor(s.x * 0.45 + seed + 40), Math.floor(s.y * 0.45 + seed * 2 + 40) + 9 * Math.floor(s.z * 0.4 + 20));
  s.l += n > 0.84 ? 0.22 : n > 0.5 ? -0.02 : n > 0.24 ? -0.2 : -0.4;
};
/** Abgerissen: Knochen, gesplittert, und ringsum hängt es in Fetzen. dir = dorthin zeigt der Stumpf, r = so dick (Einheiten) */
function stump(p: Puppet, o: V3, dir: V3, r: number, skin: Col[], g: number): void {
  const y = norm(dir),
    x = norm(cross(y, Math.abs(y[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])),
    M: M3 = [x, y, cross(x, y)];
  p.ball(M, o, v(0, -0.1 * r, 0), v(r * 0.8, r * 0.5, r * 0.8), GORE, { group: g, tex: raw(g) });
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + g,
      l = 0.5 + 1.1 * noise(i, g),
      c = Math.cos(a),
      d = Math.sin(a);
    p.limb(low(at(M, o, v(c * r * 0.72, -0.5 * r, d * r * 0.72)), 0.8 * K), low(at(M, o, v(c * r * (0.8 + 0.3 * noise(i, g + 2)), r * l * 0.6, d * r * (0.8 + 0.3 * noise(i, g + 2)))), 0.4 * K), 0.34 * r * K, 0.1 * r * K, M[2], i % 3 ? GORE : skin, { group: g + 1 + (i & 1), tex: i % 3 ? raw(i) : undefined });
  }
  for (const [a, l] of [[0.24, 1.35], [-0.26, 0.9]]) p.limb(at(M, o, v(a * r, 0, 0)), low(at(M, o, v(a * r * 1.6, r * l, 0.1 * r)), 0.5 * K), 0.24 * r * K, 0.14 * r * K, M[2], FANG, { group: g + 3, tex: (s) => void (s.t > 0.8 ? (s.l -= 0.5) : 0) });
}
/** Gesprengt. Der Kopf fliegt am weitesten, die Hufe bleiben stehen, und das Gesicht landet auf dem Rücken und schreit weiter */
function blown(p: Puppet, q: Pose): Puppet {
  const t = q.shells,
    L = LOOKS[q.stowed];
  const q1: Pose = { ...q, off: 1, fire: 0, solo: 0 };
  // Hufe: einer steht, einer kippt
  for (const s of [1, -1]) {
    const lean = s > 0 ? ease((t - 6) / 4) * 84 : ease((t - 1) / 4) * 88;
    const T = rot(s * 18, s > 0 ? -lean : lean, 0),
      a = add(v(s * 7.6, 4, s > 0 ? 2 : -3), [0, -1.2 * K * ease(lean / 80), 0]);
    const hock = low(at(T, a, v(0, 9.4, -3)), 2.8 * K),
      k = low(at(T, a, v(0, 14.6, -0.6)), 2.8 * K);
    p.limb(hock, a, 2.5 * K, 2.3 * K, [0, 0, 1], L.fur, { group: 10 + s, tex: shag(5) });
    p.limb(k, hock, 3.1 * K, 2.7 * K, [0, 0, 1], L.fur, { group: 10 + s, tex: shag(3) });
    stump(p, k, sub(k, hock), 3.1, L.fur, s > 0 ? 24 : 30);
    hoof(p, q1, T, a, 14 + s * 3);
  }
  const fly = (from: V3, vel: V3, r: number, spin: V3, lie: V3): { M: M3; o: V3; k: number } => {
    const f = toss(from, vel, r * K, t);
    const u = f.k < 1 ? 0 : 1;
    const e = mix(mul(spin, t), lie, u ? 1 : f.k ** 3);
    return { M: rot(e[0], e[1], e[2]), o: f.at, k: f.k };
  };
  // der Kopf mit dem Horn, auf die Wange gelegt; hinten hängt noch ein Stück Wirbelsäule
  const h = fly(v(2, 52, 3), [-5, 9, 4], 6.4, [30, -70, 34], [-34, 14, 74]);
  beast(p, { ...q1, lp: [0, 0, 0.9], worn: 1 }, h.M, sub(h.o, turn(h.M, vh(0, 5, 3))));
  const nape = low(at(h.M, h.o, v(0, -5.4, -4)), 2 * K);
  stump(p, nape, sub(nape, h.o), 3.4, L.hide, 36);
  for (let i = 0; i < 5; i++) p.ball(h.M, low(at(h.M, h.o, v(1.1 * Math.sin(i), -7 - 2 * i, -4.6 - 0.5 * i)), 1 * K), [0, 0, 0], v(1.3 - 0.1 * i, 0.9, 1.4), FANG, { group: 40 + (i & 1), tex: (x) => void (x.l -= i > 2 ? 0.3 : 0.12) });
  // das Gesicht: der Bauch, soweit es noch daran hängt – innen ist es roh
  const b = fly(v(0, 36, 6), [4.4, 5, 3.4], 6.4, [-20, -46, 20], [28, -72, 0]);
  const bo = sub(b.o, turn(b.M, vf(BELLY[0], BELLY[1], BELLY[2] + 3)));
  visage(p, { ...q1, slide: 0.75 + 0.2 * si(q.wave), lp: [0, 1, 0], off: t > 11 ? 1 : 0 }, b.M, bo, true);
  const back = onFace(b.M, bo, ...BELLY);
  p.ball(b.M, back, vf(0, 0, 0.9), vf(9.1, 8, 2.3), GORE, { group: 42, tex: raw(7) });
  for (let i = 0; i < 13; i++) {
    const a = i * 0.483,
      l = 1.5 + 3.4 * noise(i, 5);
    p.limb(at(b.M, back, vf(Math.cos(a) * 8.8, Math.sin(a) * 7.8, 1.4)), low(at(b.M, back, vf(Math.cos(a) * (9 + l), Math.sin(a) * (8 + l), -0.4 - 1.6 * noise(i, 6))), 0.5 * K), 1.5 * KF, 0.35 * KF, b.M[2], i % 3 ? L.hide : GORE, { group: 43 + (i & 1), tex: i % 3 ? hide(q1, 3) : raw(i) });
  }
  // der Brustkorb, aufgeklappt: hinten die Haut, darin leer
  const c = fly(v(-2, 42, -6), [-1.6, 4, -4], 6, [20, 60, -20], [150, 72, 0]);
  p.ball(c.M, c.o, v(0, 1.6, -2), v(11.4, 5.4, 6), L.hide, { group: 2, tex: hide(q1, 4), clip: (x, y) => y > (-1.6 + 1.6 * noise(Math.floor(x * 0.3) + 30, 4)) * K });
  p.ball(c.M, c.o, v(0, 0.4, -1), v(10.4, 4.6, 5.6), GORE, { group: 16, tex: raw(11) });
  p.limb(at(c.M, c.o, v(-9.6, -0.6, -2.4)), at(c.M, c.o, v(9.6, -0.6, -2.4)), 1.3 * K, 1.1 * K, c.M[2], FANG, { group: 19, tex: (x) => void (x.l += Math.floor(x.t * 11) % 2 ? -0.3 : 0.04) });
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 3.7,
      r = 1 - 0.1 * Math.abs(i - 2);
    const m = low(at(c.M, c.o, v(x + 0.4, -3.6, s * 6.4 * r)), 0.8 * K),
      e = low(at(c.M, c.o, v(x + 1.2, -8.6 - 2 * noise(i, s + 2), s * (3.6 + noise(i, 8)) * r)), 0.6 * K);
    p.limb(at(c.M, c.o, v(x, -0.4, s * 2.4 - 2)), m, 0.95 * K, 0.85 * K, c.M[2], FANG, { group: 20 + (i & 1), tex: (z) => void (z.l -= 0.16 - 0.12 * z.t) });
    p.limb(m, e, 0.85 * K, 0.4 * K, c.M[2], FANG, { group: 20 + (i & 1), tex: (z) => void (z.l -= z.t > 0.85 ? 0.4 : 0.02) });
  }
  for (const s of [1, -1]) {
    const a = fly(v(s * 16, 40, 0), [s * 6, 4 + s, 1 - s * 2], 3.4, [s * 40, 80, 60], [s * 60, 86, s * 20]);
    const e = a.o,
      sh = low(at(a.M, e, v(0, -8, 1)), 3 * K),
      hand = low(at(a.M, e, v(0, 11, 2.4)), 2.2 * K);
    arms(p, { ...q1, gp: [0.75, 0.7, 0] }, a.M, [{ s: s as 1 | -1, left: s > 0, sh, e: low(e, 3.6 * K), hand, M: [a.M[0], norm(sub(hand, e)), a.M[2]] }]);
    stump(p, low(at(a.M, sh, v(0, -4.4, 0)), 2.6 * K), sub(sh, e), 4.4, L.hide, s > 0 ? 50 : 56);
  }
  // was dazwischen hing, hängt noch immer dazwischen: vom Brustkorb zum Gesicht
  const G0 = at(c.M, c.o, v(3, -3, 0)),
    G1 = at(b.M, back, vf(-3, -5, -1));
  let g0 = G0;
  for (let i = 1; i <= 14; i++) {
    const u = i / 14;
    const g1 = low(add(mix(G0, G1, u), v(2.6 * Math.sin(i * 1.9), -(16 + 5 * Math.sin(i * 2.3)) * Math.sin(Math.PI * u) * (0.4 + 0.6 * ease(t / 6)), 3 * Math.cos(i * 1.4))), 1.5 * K);
    p.limb(g0, g1, 1.6 * K, 1.6 * K, [0, 0, 1], LIP, { group: 60 + (i & 1), tex: (x) => void (x.l += 0.12 + (Math.sin(x.t * 7 + i) > 0.5 ? 0.12 : -0.04)) });
    g0 = g1;
  }
  // Brocken, manche mit Knochen
  for (let i = 0; i < 11; i++) {
    const f = toss(v((noise(i, 11) - 0.5) * 16, 24 + 22 * noise(i, 12), (noise(i, 13) - 0.5) * 12), [(noise(i, 14) - 0.5) * 15, 3 + 8 * noise(i, 15), (noise(i, 16) - 0.5) * 14], 1.2 * K, t);
    const M = rot(i * 70 + 50 * t * (1 - f.k), i * 50 + 40 * t * (1 - f.k), 0),
      z = 1.2 + 1.6 * noise(i, 17);
    p.ball(M, f.at, [0, 0, 0], v(z * 1.4, z * 0.8, z), i % 3 ? GORE : L.hide, { group: 62 + (i & 1), tex: i % 3 ? raw(i * 3) : hide(q1, i) });
    if (i % 3 === 1) p.limb(at(M, f.at, v(-z * 1.2, 0, 0)), low(at(M, f.at, v(z * 2.6, 0.4, 0)), 0.5 * K), 0.6 * K, 0.36 * K, M[2], FANG, { group: 64 });
  }
  relic(p, t);
  // Fetzen vom Mantel
  for (let i = 0; i < 9; i++) {
    const f = toss(v((noise(i, 1) - 0.5) * 20, 30 + 24 * noise(i, 2), (noise(i, 3) - 0.5) * 14), [(noise(i, 4) - 0.5) * 13, 4 + 6 * noise(i, 5), (noise(i, 6) - 0.5) * 12], 0.8, t * 0.9);
    const M = rot(i * 40 + 30 * t * (1 - f.k), 90 - 60 * (1 - f.k) * Math.sin(t + i), 0),
      z = 4 + 3 * noise(i, 7);
    p.cloth(at(M, f.at, v(-z, 0, 0)), at(M, f.at, v(-z * 0.6, z * 1.4, 0)), at(M, f.at, v(z, -1, 0)), at(M, f.at, v(z * 0.8, z, 0)), L.coat, { group: 18 + (i & 1), clip: (x, y) => x < 0.8 + 0.2 * Math.sin(y * 13 + i) });
  }
  if (t < 6) spray(p, rot(0, 0, 0), v(0, 38, 4), 0.6 + t * 0.4, 70);
  return p;
}

// ---------------------------------------------------------------- Haltungen

const CALM: Part = { al: 0, ar: 0, gm: 2, fire: 0, slide: 0.13, lp: [0.4, 0, 0.12], lr: [0, 0.18, 0.4], gp: [0.42, 0.42, 0], gr: [0, 0, 0], el: [1, -0.35, -0.6], er: [-1, -0.35, -0.6], kl: [0.42, 0, 1], kr: [-0.42, 0, 1] };
/** So steht er: breit, der Rücken rund, der Kopf tief zwischen den Schultern. Er hat Zeit */
const STAND: Part = { ...CALM, hip: [0, 28.6, -2.4], hr: [0, 7, 0], cr: [0, 13, 0], nr: [0, -19, 0], fl: [8, 4, 3], fr: [-8, 4, -2.6], tl: [16, 0, 0], tr: [-16, 0, 0], hl: [21, 27, 7], hd: [-21, 26, 6] };
const st = (...p: Part[]): Pose => pose(STAND, ...p);

/** Er atmet – und mit ihm das Gesicht, nur im anderen Takt. 4: Er krault ihm die Stirn wie einem Hund. 5: Er zieht an der Kette, damit es still ist */
function waits(i: number): Pose {
  if (i === 4) return st({ hd: [-4, 38, 15], er: [-1, -0.9, 0.2], gp: [0.4, 0.5, 0], nr: [-6, 14, -8], cr: [-6, 18, 0], slide: 0.3, lp: [0.5, 0.3, 0.2], wave: 0.3 });
  if (i === 5) return st({ hl: [17, 48, 13], gr: [1, 0, 0], gp: [0.95, 0.4, 0], el: [1, -0.6, 0], nr: [12, 6, 8], cr: [8, 10, 0], slide: 0.5, lp: [0.7, 0.45, 0.35], fire: 1, wave: 0.6 });
  const b = si(i / 4);
  return st({ hip: [0.5 * b, 28.6 + 0.5 * b, -2.4], cr: [2 * b, 13 - 2.4 * b, 0], nr: [-4 * b, -19 + 3 * b, 2 * b], hl: [21 + b, 27 + 1.2 * b, 7], hd: [-21 - b, 26 + 1.2 * b, 6], slide: 0.13 - 0.09 * b, lp: [0.4 + 0.1 * b, 0, 0.12 + 0.05 * b], wave: i / 4 });
}
/** Hufe: weit vor, weit zurück, und dazwischen hoch gehoben wie ein Pferd im Schritt */
const TREAD = [
  [0, 13.5, 5.2, -20],
  [0.1, 9.6, 4, 0],
  [0.34, -1, 4, 0],
  [0.54, -10, 4.8, 16],
  [0.64, -13, 9, 52],
  [0.76, -3, 14.6, 40],
  [0.9, 9.5, 10.6, -4],
];
const CHARGE = [
  [0, 17, 6.4, -22],
  [0.12, 7, 4, 0],
  [0.3, -9, 4.6, 14],
  [0.42, -18, 11, 66],
  [0.56, -11, 20, 80],
  [0.74, 6, 20, 34],
  [0.9, 19, 12, -14],
];
/** Schwer und ohne Eile. Bei jedem Schritt sackt er in die Knie, und alles an ihm geht mit */
function treads(ph: number): Pose {
  const [z1, y1, p1] = loop(TREAD, ph),
    [z2, y2, p2] = loop(TREAD, ph + 0.5);
  const s = si(ph),
    c = Math.cos(ph * 2 * TAU);
  return st({
    hip: [-1.3 * si(ph, 0.1), 28.2 - 1.3 * c, -1], hr: [7 * s, 8, 4 * si(ph, 0.1)], cr: [-13 * s, 15 + 2 * c, -4 * si(ph, 0.1)], nr: [6 * s, -22 - 2 * c, 0],
    fl: [6.6, y1, z1], fr: [-6.6, y2, z2], tl: [10, p1, 0], tr: [-10, p2, 0],
    hl: [20, 28 + 2 * s, 5 - 11 * s], hd: [-20, 28 - 2 * s, 5 + 11 * s], gp: [0.4, 0.4, 0],
    lp: [0.45 + 0.1 * c, 0, 0.15], slide: 0.15 + 0.06 * c, wind: [0.1 * s, 0.05 * c, -0.5], wave: ph, lr: [0, 0.3, 0.5],
  });
}
/** Er kommt: tief gebückt, die Hörner voran, die Pranken schleifen fast am Boden */
function charges(ph: number): Pose {
  const [z1, y1, p1] = loop(CHARGE, ph),
    [z2, y2, p2] = loop(CHARGE, ph + 0.42);
  const s = si(ph),
    c = Math.cos(ph * TAU);
  return st({
    hip: [0, 27.4 + 2.6 * si(ph, 0.2), -1], hr: [5 * s, 24 + 5 * c, 0], cr: [-10 * s, 22 - 6 * c, 0], nr: [5 * s, -40 + 5 * c, 0],
    fl: [6.6, y1, z1], fr: [-6.6, y2, z2], tl: [8, p1, 0], tr: [-8, p2, 0],
    hl: [19, 20 + 5 * c, 14 - 13 * s], hd: [-19, 20 + 5 * c, 14 + 13 * s], gp: [0.3, 0.3, 0],
    slide: 0.4 + 0.12 * c, fire: 1, lp: [0.75, 0.5, 0.6 + 0.2 * c], wind: [0, 0.2 * c, -1.3], wave: ph, lr: [0, 0.75, 0.9],
  });
}
/** Seitwärts um ihn herum, der Leib in Laufrichtung, Brust und Kopf zu ihm gedreht. near = +1: der Spieler steht links von ihm */
function stalks(ph: number, near: number): Pose {
  const q = treads(ph);
  const s = si(ph),
    c = Math.cos(ph * 2 * TAU);
  // (die eine Pranke streckt er nach ihm aus und lockt mit den Krallen, die andere hängt tief und schwingt mit)
  const reach = [27 + 1.5 * c, 35 + 4 * s, 9 + 3 * c],
    swing = [18, 21 + 2 * c, 6 - 11 * s];
  const l: Part = near > 0 ? { hl: reach as V3, hd: [-swing[0], swing[1], swing[2]], gp: [0.32 + 0.3 * s, 0.45, 0], el: [0.5, -1, -0.3] } : { hd: [-reach[0], reach[1], reach[2]], hl: swing as V3, gp: [0.45, 0.32 + 0.3 * s, 0], er: [-0.5, -1, -0.3] };
  return pose(q, l, { cr: [near * 30 - 10 * s, 19 + 3 * c, near * 6], nr: [near * 46 + 4 * s, -20 - 3 * c, near * -7], slide: 0.3 + 0.12 * c, lp: [0.6, 0.2, 0.35 + 0.15 * c], wind: [0.1 * s, 0.05 * c, -0.55] });
}
/** Er lässt ihn stehen: der breite Rücken, das Wappen, die Schleppe – und über der Schulter ein Auge */
function leaves(ph: number, near: number): Pose {
  const q = treads(ph);
  const s = si(ph),
    c = Math.cos(ph * 2 * TAU);
  return pose(q, { cr: [near * 24 - 8 * s, 9 + 2 * c, near * 4], nr: [near * 74 + 3 * s, -4, near * -8], hl: [20, 29, 2 - 9 * s], hd: [-20, 29, 2 + 9 * s], lp: [0.5, 0, 0.35 + 0.1 * c], wind: [0.12 * s, 0.05 * c, -0.65], lr: [0.12, 0.42, 0.5] });
}

// ---- Der Schrei: Er greift nach den Ketten, holt aus und reißt dem Gesicht das Maul auf
const REACH = st({ hl: [7, 41, 14], hd: [-7, 41, 14], el: [1, -0.7, 0.2], er: [-1, -0.7, 0.2], gp: [0.5, 0.5, 0], gr: [0.35, 0.35, 0], cr: [0, 20, 0], nr: [0, 4, 0], slide: 0.12, lp: [0.55, 0.05, 0.1], wave: 0.1 });
const GRIP = st({ hip: [0, 27.4, -2], hl: [10, 42, 15], hd: [-10, 42, 15], el: [1, -0.6, 0.2], er: [-1, -0.6, 0.2], gp: [1, 1, 0], gr: [1, 1, 0], cr: [0, 23, 0], nr: [0, -8, 0], slide: 0.2, fire: 1, lp: [0.75, 0.25, 0.2], wave: 0.3 });
const YANK = st({ hip: [0, 27, 0.6], hr: [0, -4, 0], hl: [23, 49, 14], hd: [-23, 49, 14], el: [1, -0.1, -0.6], er: [-1, -0.1, -0.6], gp: [1, 1, 0], gr: [1, 1, 0], cr: [0, 3, 0], nr: [0, -8, 0], slide: 0.62, fire: 2, lp: [1.1, 0.85, 0.5], lr: [0.12, 0.6, 1], wave: 0.5 });
const YANKED = st({ hip: [0, 26.6, 1.6], hr: [0, -8, 0], hl: [26, 54, 11], hd: [-26, 54, 11], el: [1, 0.1, -0.7], er: [-1, 0.1, -0.7], gp: [1, 1, 0], gr: [1, 1, 0], cr: [0, -3, 0], nr: [0, -4, 0], slide: 0.8, fire: 2, lp: [1.35, 1, 0.75], lr: [0.2, 0.9, 1], wave: 0.7 });
const SCREAM = st({ hip: [0, 25.6, 3.4], hr: [0, -15, 0], hl: [27, 57, 8], hd: [-27, 57, 8], el: [1, 0.3, -0.7], er: [-1, 0.3, -0.7], gp: [1, 1, 0], gr: [1, 1, 0], cr: [0, -10, 0], nr: [0, 8, 0], slide: 1, fire: 3, lp: [1.6, 1, 1], lr: [0.3, 1.3, 1], wind: [0, 0.3, -1.1], wave: 0.2 });
const shaken = (q: Pose, i: number, k: number): Pose => pose(q, { hip: add(q.hip, [k * si(i * 0.37), 0.4 * k * si(i * 0.61), 0]), nr: add(q.nr, [4 * k * si(i * 0.43), 0, 5 * k * si(i * 0.29)]), wave: q.wave + i * 0.19 });
const TEAR: Pose[] = [between(st(), REACH, 0.55), REACH, between(REACH, GRIP, 0.6), GRIP, between(GRIP, YANK, 0.6), YANK, shaken(YANKED, 1, 0.7), shaken(YANKED, 2, 0.9)];
const HOWL: Pose[] = [SCREAM, shaken(SCREAM, 1, 1), shaken(SCREAM, 2, 1), pose(shaken(YANKED, 3, 0.8), { fire: 1 }), between(YANKED, GRIP, 0.5), between(GRIP, st(), 0.45), between(REACH, st(), 0.5), between(REACH, st(), 0.85)];

// ---- Der Ring: Er bäumt sich auf, beide Fäuste über dem Kopf – und schlägt sie in den Boden
const REAR = st({ hip: [0, 31, -4], hr: [0, -12, 0], cr: [0, -14, 0], nr: [0, 14, 0], hl: [9, 74, 2], hd: [-9, 74, 2], el: [1, 0.3, 0.3], er: [-1, 0.3, 0.3], gp: [1, 1, 0], fl: [8, 13, 9], tl: [10, 24, 0], fr: [-7, 4, -3], slide: 0.45, fire: 2, lp: [1.2, 0.7, 0.85], lr: [0.1, 0.8, 1], wind: [0, 0.4, 0.4], wave: 0.4 });
const COIL = st({ hip: [0, 24, -4], hr: [0, 16, 0], cr: [0, 26, 0], nr: [0, -30, 0], hl: [20, 22, 2], hd: [-20, 22, 2], gp: [0.9, 0.9, 0], fire: 1, lp: [0.7, 0.3, 0.3], lr: [0, 0.3, 0.8], wave: 0.1 });
const POUND = st({ hip: [0, 17.6, 0], hr: [0, 34, 0], cr: [0, 38, 0], nr: [0, -58, 0], hl: [9.5, 3.2, 27], hd: [-9.5, 3.2, 27], el: [1, 0.2, -0.4], er: [-1, 0.2, -0.4], gp: [1, 1, 0], fl: [10.6, 4, 6], fr: [-10.6, 4, -4], kl: [0.7, 0, 1], kr: [-0.7, 0, 1], slide: 0.9, fire: 3, lp: [1.5, 1, 1], lr: [0.1, 1.5, 1], wind: [0, 1.5, 0.3], wave: 0.7 });
const RISEUP: Pose[] = [between(st(), COIL, 0.6), COIL, between(COIL, REAR, 0.45), between(COIL, REAR, 0.8), REAR, shaken(REAR, 1, 0.6), shaken(REAR, 2, 0.8), shaken(pose(REAR, { hip: [0, 32, -4.6] }), 3, 1)];
const SMASH: Pose[] = [pose(POUND, { trail: null }), pose(shaken(POUND, 1, 0.5), { wind: [0, 0.8, 0.2] }), pose(shaken(POUND, 2, 0.4), { fire: 2, wind: [0, 0.3, 0] }), pose(POUND, { fire: 1, slide: 0.5, wind: [0, 0, 0], wave: 0.2 }), between(POUND, COIL, 0.6), pose(COIL, { fire: 0 }), between(COIL, st(), 0.5), between(COIL, st(), 0.85)];

// ---- Die Beschwörung: Er schlägt den Mantel um sich. Wenn er ihn wieder öffnet, sehen einen alle an, die darin wohnen
const SHROUD = st({ hip: [0, 25.6, -3], hr: [0, 14, 0], cr: [0, 26, 0], nr: [0, -10, 0], hl: [-8, 40, 15], hd: [8, 44, 16], el: [1, -0.4, 0.8], er: [-1, -0.4, 0.8], gp: [0.8, 0.8, 0], lr: [0.92, 0.1, 0.3], lp: [0.25, 0, 0], slide: 0.1, wave: 0.2 });
const PEEK = pose(SHROUD, { hl: [4, 42, 18], hd: [-4, 46, 18], nr: [0, -26, 0], lp: [0.8, 0.4, 0.4], fire: 1, wave: 0.5 });
const UNVEIL = st({ hip: [0, 28.6, 1], hr: [0, -8, 0], cr: [0, -8, 0], nr: [0, 0, 0], hl: [36, 47, 4], hd: [-36, 47, 4], el: [0.6, -0.6, -0.6], er: [-0.6, -0.6, -0.6], gp: [0, 0, 0], lr: [1, 1, 1], lp: [1.4, 1, 1], slide: 0.7, fire: 2, wind: [0, 0.25, -0.5], wave: 0.1 });
const VEILED: Pose[] = [between(st(), SHROUD, 0.4), between(st(), SHROUD, 0.8), SHROUD, pose(SHROUD, { hip: [0, 24.6, -3], wave: 0.4 }), between(SHROUD, PEEK, 0.6), PEEK, shaken(PEEK, 1, 0.5), shaken(PEEK, 2, 0.7)];
const OPENED: Pose[] = [between(PEEK, UNVEIL, 0.7), pose(UNVEIL, { fire: 3, lr: [1, 1.5, 1], wind: [0, 0.5, -0.8] }), pose(UNVEIL, { wave: 0.35, hl: [37, 50, 3], hd: [-37, 50, 3] }), pose(UNVEIL, { wave: 0.6 }), pose(UNVEIL, { fire: 1, wave: 0.8 }), between(UNVEIL, st(), 0.4), between(UNVEIL, st(), 0.7), between(UNVEIL, st(), 0.9)];

// ---- Der Ruf: Er zeigt zum Himmel, und der Himmel gehorcht (0–7 hebt er die Arme, 8–15 hält er sie, bis es kommt)
const POINT = st({ hip: [0, 28, -2], cr: [-14, 6, -4], nr: [6, -22, 0], hd: [-13, 72, 12], er: [-1, 0, 0.3], gp: [0.5, 0.15, 0], hl: [19, 24, 4], fire: 1, lp: [0.9, 0.3, 0.4], slide: 0.35, wave: 0.3 });
const HAIL = st({ hip: [0, 30.4, 0.6], hr: [0, -10, 0], cr: [0, -14, 0], nr: [0, -20, 0], hl: [23, 73, 4], hd: [-23, 73, 4], el: [1, 0.2, -0.3], er: [-1, 0.2, -0.3], gp: [0.05, 0.05, 0], lr: [0.45, 0.8, 1], lp: [1.6, 1, 1], slide: 0.75, fire: 2, wind: [0, 0.35, -0.4], wave: 0.6 });
const CALL: Pose[] = [between(st(), POINT, 0.5), between(st(), POINT, 0.9), POINT, shaken(POINT, 1, 0.4), between(POINT, HAIL, 0.5), between(POINT, HAIL, 0.85), HAIL, shaken(HAIL, 1, 0.8)];
const held = (i: number): Pose => pose(shaken(HAIL, i, 0.9), { lp: [1.45 + 0.15 * si(i / 4), 1, 0.85 + 0.15 * si(i / 8)], slide: 0.8 + 0.12 * si(i / 4, 0.3), fire: 2 + (i & 1), wave: i / 8, hl: [23 + 1.6 * si(i / 8), 73 + 1.4 * si(i / 4), 4], hd: [-23 - 1.6 * si(i / 8), 73 + 1.4 * si(i / 4, 0.4), 4] });

// ---- Getroffen: Er steckt es weg. Das Gesicht nicht
const JAR_R = st({ cr: [-24, 16, 8], nr: [16, -12, 10], hip: [1.6, 28, -4], hr: [-8, 4, 3], hd: [-21, 30, -4], hl: [18, 33, 13], slide: 0.55, lp: [0.3, 0.4, 0.7], hurt: 2.6, spray: 0.5, wind: [0.4, 0.1, -0.2], wave: 0.3 });
const JAR_L = st({ cr: [24, 16, -8], nr: [-16, -12, -10], hip: [-1.6, 28, -4], hr: [8, 4, -3], hl: [21, 30, -4], hd: [-18, 33, 13], slide: 0.55, lp: [0.3, 0.4, 0.7], hurt: 2.6, spray: 0.5, wind: [-0.4, 0.1, -0.2], wave: 0.6 });
const JAR_C = st({ cr: [0, 34, 0], nr: [0, -38, 0], hip: [0, 25.6, -6], hr: [0, 12, 0], hl: [11, 33, 17], hd: [-11, 32, 17], el: [1, -0.6, 0.2], er: [-1, -0.6, 0.2], slide: 0.75, lp: [0.25, 0.6, 0.9], hurt: 3, spray: 0.6, wind: [0, 0.1, 0.5], wave: 0.8 });

// ---- Raserei: Das Horn bricht, und dem Gesicht reißen die Nähte
const SNAP = st({ cr: [-20, 24, 14], nr: [18, 6, 22], hl: [13, 63, 9], hd: [-22, 28, 0], el: [1, 0, 0.3], gp: [0.7, 0.8, 0], slide: 0.5, fire: 1, lp: [0.4, 0.3, 0.8], hurt: 2, spray: 0.6, wave: 0.2 });
const CLUTCH = st({ hip: [0, 22, -4], hr: [0, 18, 0], cr: [0, 34, 0], nr: [0, 12, 6], hl: [8, 55, 17], hd: [-8, 54, 18], el: [1, -0.2, 0.4], er: [-1, -0.2, 0.4], gp: [0.7, 0.7, 0], fl: [10, 4, 5], fr: [-10, 4, -5], slide: 0.65, fire: 1, lp: [0.3, 0.6, 0.5], wave: 0.5 });
const FURY = st({ hip: [0, 28, 1], hr: [0, -10, 0], cr: [0, -16, 0], nr: [0, -12, 0], hl: [30, 40, 10], hd: [-30, 40, 10], el: [0.8, -0.6, -0.4], er: [-0.8, -0.6, -0.4], gp: [0.25, 0.25, 0], fl: [10, 4, 4], fr: [-10, 4, -4], slide: 1, fire: 3, lp: [1.6, 1, 1], lr: [0.35, 1.4, 1], wind: [0, 0.6, -1], wave: 0.8 });
const RAGE: Pose[] = [SNAP, between(SNAP, CLUTCH, 0.6), CLUTCH, shaken(CLUTCH, 1, 0.9), shaken(CLUTCH, 2, 1.2), between(CLUTCH, FURY, 0.6), FURY, shaken(FURY, 1, 1.2), shaken(FURY, 2, 1.4), shaken(FURY, 3, 1.2), between(FURY, st(), 0.5), between(FURY, st(), 0.85)];

/** Er geht: Das Gesicht macht den Mund auf und verschluckt ihn */
const gulp = (i: number): Pose => st({ hip: [0, 28, -1], cr: [0, 8 - i, 0], slide: 0.35 + 0.65 * ease(i / 3), fire: 2, lp: [0.8, 1, 0.8], lr: [0.2, 1, 1], hl: [23, 40, 9], hd: [-23, 40, 9], gp: [0, 0, 0], wind: [0, 0.3, 0.9], wave: i * 0.17, solo: 3, shells: i });

// ---- Er kommt aus der Erde
const RISE: Key[] = [
  [0, st({ hip: [0, -66, -4], fl: [8, -90, 0], fr: [-8, -90, 0], hl: [8, -44, 8], hd: [-8, -44, 8] })],
  [2, st({ hip: [0, -44, -4], fl: [8, -72, 0], fr: [-8, -72, 0], hd: [-13, 3, 13], hl: [9, -14, 10], er: [-1, 0.6, -0.2], el: [1, 0.6, -0.2], gp: [0.7, 0.35, 0], lp: [1, 0, 0] })],
  [4, st({ hip: [0, -36, -4], fl: [8, -64, 0], fr: [-8, -64, 0], hd: [-14, 3, 14], hl: [14, 3, 14], er: [-1, 0.6, -0.2], el: [1, 0.6, -0.2], gp: [0.35, 0.3, 0], lp: [1.2, 0, 0.1] })],
  [7, st({ hip: [0, -21, -5], hr: [0, 6, 0], cr: [0, 20, 0], nr: [0, -34, 0], fl: [8, -48, 0], fr: [-8, -48, 0], hd: [-15, 3, 15], hl: [15, 3, 15], er: [-1, 0.5, -0.4], el: [1, 0.5, -0.4], gp: [0.3, 0.3, 0], lp: [1.3, 0, 0.8], fire: 1 })],
  [10, st({ hip: [0, -4, -5], hr: [0, 12, 0], cr: [0, 26, 0], nr: [0, -40, 0], fl: [8, -30, 0], fr: [-8, -30, 0], hd: [-16, 3, 15], hl: [16, 3, 15], er: [-1, 0.2, -0.6], el: [1, 0.2, -0.6], gp: [0.3, 0.3, 0], lp: [1.3, 0.2, 0.9], fire: 1, slide: 0.4 })],
  [12.6, st({ hip: [-2, 12, -4], hr: [0, 22, 4], cr: [0, 30, 0], nr: [0, -44, 0], fl: [11, 4, 14], fr: [-8, -12, -6], kl: [0.6, 0.5, 1], hd: [-17, 3, 13], hl: [16, 12, 19], er: [-1, 0.2, -0.6], el: [1, 0, -0.6], gp: [0.4, 0.3, 0], lp: [1.2, 0.3, 0.6], fire: 1, slide: 0.5 })],
  [14.6, st({ hip: [0, 22, -3], hr: [0, 18, 0], cr: [0, 26, 0], nr: [0, -34, 0], fl: [10, 4, 7], fr: [-9, 4, -6], hd: [-20, 16, 12], hl: [21, 18, 12], lp: [1, 0.3, 0.4], fire: 1, slide: 0.4, wind: [0, -0.5, 0] })],
  [17, pose(FURY, { lp: [1.5, 0.6, 1], slide: 0.8, fire: 2 })],
];

// ---- Er stirbt. Erst will es keiner glauben, am wenigsten er
const REEL = st({ hip: [0, 27, -5], hr: [0, -10, 0], cr: [0, -16, 0], nr: [0, -20, 8], hl: [26, 50, 2], hd: [-24, 34, 10], gp: [0.1, 0.2, 0], slide: 0.7, fire: 1, lp: [0.6, 0.8, 1], hurt: 3.6, spray: 0.8, wave: 0.2 });
/** Rücklings: ein Baum, der fällt. Das Gesicht liegt nun oben, macht die Augen auf, sieht zum ersten Mal den Himmel – und lächelt */
const FELLED: Key[] = [
  [0, REEL],
  [2.5, pose(REEL, { hip: [0, 26, -8], hr: [6, -24, 4], cr: [0, -14, 0], hl: [30, 48, -4], hd: [-30, 46, -2], fl: [8, 5, 6], tl: [16, -14, 0], fr: [-8, 4, -9], hurt: 4, wind: [0, 0.5, 1], wave: 0.5 })],
  [5, pose(REEL, { hip: [0, 18, -16], hr: [8, -56, 3], cr: [0, -12, 0], nr: [0, -10, 6], hl: [32, 40, -24], hd: [-31, 38, -24], fl: [8, 5, 7], tl: [18, -30, 0], fr: [-8, 5, 1], tr: [-18, -26, 0], hurt: 4.4, spray: 0, wind: [0, 1.4, 0.9], wave: 0.8 })],
  [7.4, st({ hip: [0, 9, -20], hr: [8, -86, 0], cr: [0, -3, 0], nr: [14, 8, 8], hl: [33, 4, -46], hd: [-33, 4, -44], el: [1, 0, 0], er: [-1, 0, 0], gp: [0.1, 0.1, 0], fl: [10, 5, 6], tl: [30, -40, 0], fr: [-11, 4, 3], tr: [-34, -46, 0], kl: [0.6, 1, 0.3], kr: [-0.6, 1, 0.3], slide: 0.5, lp: [0.3, 0.7, 0.7], fire: 1, hurt: 4.4, wind: [0, -0.8, 0], lr: [0, 0.6, 0], wave: 0.1 })],
  [10, st({ hip: [0, 8, -20], hr: [8, -88, 0], cr: [0, 0, 0], nr: [26, 6, 10], hl: [32, 3, -40], hd: [-32, 3, -38], el: [1, 0, 0], er: [-1, 0, 0], gp: [0.3, 0.3, 0], fl: [12, 4, 8], tl: [44, -50, 0], fr: [-13, 4, 6], tr: [-46, -54, 0], kl: [0.8, 1, 0.2], kr: [-0.8, 1, 0.2], slide: 0.2, lp: [0.1, 1, 0.3], fire: 0, hurt: 4.4, off: 1, lr: [0, 0.4, 0], gr: [0, 0, 0.5], wave: 0.3 })],
  [14, st({ hip: [0, 8, -20], hr: [8, -88, 0], cr: [0, 0, 0], nr: [28, 6, 12], hl: [32, 3, -39], hd: [-32, 3, -37], el: [1, 0, 0], er: [-1, 0, 0], gp: [0.5, 0.5, 0], fl: [13, 4, 9], tl: [50, -54, 0], fr: [-14, 4, 7], tr: [-52, -58, 0], kl: [0.9, 1, 0.1], kr: [-0.9, 1, 0.1], slide: 0, lp: [0, 1, 0.25], fire: 0, hurt: 4.4, off: 1, lr: [0, 0.4, 0], gr: [0, 0, 1], wave: 0.4 })],
  [17, st({ hip: [0, 8, -20], hr: [8, -88, 0], cr: [0, 0, 0], nr: [28, 6, 12], hl: [32, 3, -39], hd: [-32, 3, -37], el: [1, 0, 0], er: [-1, 0, 0], gp: [0.5, 0.5, 0], fl: [13, 4, 9], tl: [50, -54, 0], fr: [-14, 4, 7], tr: [-52, -58, 0], kl: [0.9, 1, 0.1], kr: [-0.9, 1, 0.1], slide: 0, lp: [0, 0, 0.25], fire: 0, hurt: 4.4, off: 1, lr: [0, 0.4, 0], gr: [0, 0, 1], wave: 0.4 })],
];
/** Geholt: Die unter der Erde haben lange auf ihn gewartet */
const TAKEN: Key[] = [
  [0, REEL],
  [3, st({ hip: [0, 25, -2], hr: [0, 8, 0], cr: [10, 30, 0], nr: [-8, 10, 0], hl: [23, 30, 10], hd: [-21, 34, 12], gp: [0.2, 0.2, 0], slide: 0.5, fire: 1, lp: [0.8, 0.7, 0.6], hurt: 3.6, wave: 0.2 })],
  [6, st({ hip: [2, 18, -2], hr: [12, 6, -6], cr: [-24, 12, 8], nr: [30, -6, 0], fl: [8, -4, 3], fr: [-8, -6, -2], hl: [26, 48, 6], hd: [-24, 22, 14], gp: [0, 0.1, 0], slide: 0.8, fire: 1, lp: [1, 1, 1], hurt: 3.6, wind: [0, 0.3, 0], wave: 0.5 })],
  [9, st({ hip: [-2, 6, -2], hr: [-12, 4, 6], cr: [24, 8, -8], nr: [-28, -14, 0], fl: [8, -18, 3], fr: [-8, -20, -2], hl: [23, 26, 14], hd: [-26, 44, 6], gp: [0.1, 0, 0], slide: 0.9, fire: 1, lp: [1, 1, 1], hurt: 3.6, wind: [0, 0.5, 0], wave: 0.8 })],
  [12, st({ hip: [0, -8, -3], hr: [4, 4, 0], cr: [-10, 10, 4], nr: [12, -26, 0], fl: [8, -34, 3], fr: [-8, -36, -2], hl: [23, 4, 16], hd: [-23, 4, 14], el: [1, 0.5, -0.4], er: [-1, 0.5, -0.4], gp: [0.5, 0.5, 0], slide: 0.8, fire: 1, lp: [1.1, 1, 1], hurt: 3.6, wave: 0.2 })],
  [16, st({ hip: [0, -22, -4], hr: [0, 6, 0], cr: [8, 8, 0], nr: [-10, -40, 0], fl: [8, -50, 3], fr: [-8, -50, -2], hl: [19, 3, 17], hd: [-19, 3, 16], el: [1, 0.6, -0.4], er: [-1, 0.6, -0.4], gp: [0.7, 0.7, 0], slide: 0.9, fire: 2, lp: [1.3, 1, 1], hurt: 3.6, wave: 0.5 })],
  [19, st({ hip: [0, -42, -4], cr: [0, 4, 0], nr: [0, -40, 0], fl: [8, -70, 3], fr: [-8, -70, -2], hl: [13, 1, 14], hd: [-9, 14, 8], el: [1, 0.6, -0.4], er: [-1, 0.6, -0.4], gp: [0.8, 0.1, 0], slide: 1, fire: 2, lp: [1, 1, 1], wave: 0.8 })],
  [21, st({ hip: [0, -80, -4], fl: [8, -108, 3], fr: [-8, -108, -2], hl: [8, -40, 8], hd: [-6, -30, 6], wave: 0.8 })],
];
/** Verschluckt: Es hat lange genug gehungert */
const EATEN: Key[] = [
  [0, REEL],
  [2.4, st({ hip: [0, 21, -4], hr: [0, 16, 0], cr: [0, 32, 0], nr: [0, 16, 0], fl: [10, 4, 6], fr: [-10, 4, -6], hl: [8, 32, 18], hd: [-8, 31, 18], el: [1, -0.6, 0.2], er: [-1, -0.6, 0.2], gp: [0.3, 0.3, 0], slide: 0.4, fire: 1, lp: [0.5, 0.8, 0.6], hurt: 3.4, wave: 0.4 })],
  [5, st({ hip: [0, 17, -4], hr: [0, 6, 0], cr: [0, 14, 0], nr: [0, 24, 0], fl: [11, 4, 8], fr: [-11, 4, -6], kl: [0.8, 0, 1], kr: [-0.8, 0, 1], hl: [12, 26, 17], hd: [-12, 25, 17], el: [1, -0.2, 0.2], er: [-1, -0.2, 0.2], gp: [0.5, 0.5, 0], slide: 0.85, fire: 2, lp: [0.8, 1, 1], hurt: 3.4, wave: 0.7 })],
  [10, st({ hip: [0, 13, -3], hr: [0, -4, 0], cr: [0, 4, 0], nr: [0, 10, 0], fl: [12, 4, 8], fr: [-12, 4, -4], kl: [0.9, 0, 1], kr: [-0.9, 0, 1], hl: [18, 30, 12], hd: [-18, 29, 12], gp: [0, 0, 0], slide: 1, fire: 2, lp: [0.8, 1, 1], lr: [0.3, 1.4, 1], wind: [0, 0.4, 1], wave: 1.3 })],
  [16, st({ hip: [0, 6, -2], hr: [0, -6, 0], cr: [0, 0, 0], fl: [12, 4, 8], fr: [-12, 4, -4], hl: [18, 24, 12], hd: [-18, 24, 12], slide: 1, fire: 2, lp: [0.4, 1, 1], lr: [0.3, 1.4, 1], wave: 2 })],
  [20, st({ hip: [0, 5, -2] })],
];

const reel = (keys: Key[], n: number, solo: number, step = 1): Pose[] => film(keys, upTo(n).map((i) => i * step)).map((q, i) => ({ ...q, solo, shells: i * step }));
/** Mitten im Zauber erwischt: Der Fluch geht nach innen los, und es zerreißt ihn quer durch das Gesicht */
function riven(i: number): Pose {
  if (i < 3) return pose(shaken(YANKED, i, 2.2), { slide: 1, fire: 3, hurt: 3, spray: 0.5, lp: [1.6, 1, 1] });
  const t = i - 3;
  const f = toss(v(0, 34, 0), v(0, 5.6, -2.8), 7 * K, t);
  const o = mul(f.at, 1 / K);
  const turnBy = -112 * ease((t / 6) * (f.k < 1 ? f.k : 1));
  const sag = ease((t - 7) / 3);
  // (die Beine stehen noch eine Weile herum, dann fällt es ihnen ein)
  const legs2 = st({ hip: [0, 28 - 19 * sag, -2 - 4 * sag], hr: [4 * sag, 6 + 66 * sag, 10 * sag], fl: [8, 4, 3 - 14 * sag], fr: [-8, 4, -3 - 14 * sag], tl: [16, 70 * sag, 0], tr: [-16, 76 * sag, 0], off: 1, wind: [0, 0.2, 0] });
  return st({
    hip: [o[0], o[1] - 3, o[2]], hr: [8 * ease(t / 6), turnBy, 0], cr: [0, -8, 0], nr: [20 * ease(t / 7), 16, 0], hm: 1, hl: [24, 14 + 8 * (1 - f.k), -6], hd: [-23, 12 + 10 * (1 - f.k), -6], el: [1, 0, -0.4], er: [-1, 0, -0.4], gp: [0.2, 0.2, 0],
    slide: 0.9, fire: 0, lp: [0, 1, 0.9], off: t > 1 ? 1 : 0, wind: [0, 1.2 * (1 - f.k), 0.6 * (1 - f.k)], wave: 0.2 + 0.2 * Math.min(t, 7), spray: t < 5 ? 0.4 + 0.3 * t : 0, solo: 6, trail: legs2,
  });
}

/** Jede Bewegung mit jedem der zehn Fürsten */
const tenfold = (poses: Pose[]): Pose[] => KINDS.flatMap((_, j) => poses.map((q) => ({ ...q, stowed: j })));

function moves(): Partial<Record<MoveName, Move>> {
  const all = (poses: Pose[], dirs: 8 | 5 | 3 = 8): Move => ({ dirs, poses: tenfold(poses) });
  const still = st();
  return {
    wache: all(upTo(6).map(waits)),
    gehen: all(eight(treads)),
    rennen: all(eight(charges)),
    // (0–7: der Spieler ist links von ihm, 8–15: rechts)
    seit: all([...eight((ph) => stalks(ph, 1)), ...eight((ph) => stalks(ph, -1))]),
    flucht: all([...eight((ph) => leaves(ph, 1)), ...eight((ph) => leaves(ph, -1))]),
    bereit: all([waits(0), waits(1), waits(2), waits(3)]),
    hoch: all(TEAR, 3),
    hieb: all(HOWL, 3),
    quer: all(RISEUP, 3),
    schwung: all(SMASH, 3),
    // (0–7: er schlägt den Mantel um sich, 8–15: er öffnet ihn)
    maehen: all([...VEILED, ...OPENED], 3),
    ruf: all([...CALL, ...upTo(8).map(held)], 3),
    treffer: all([JAR_R, between(JAR_R, still, 0.5), JAR_L, between(JAR_L, still, 0.5), JAR_C, between(JAR_C, still, 0.45)]),
    toben: all(RAGE),
    zerfall: all(upTo(8).map(gulp)),
    aufstehen: all(upTo(10).map((i) => gulp((7 * (9 - i)) / 9.6))),
    haufen: all(reel(RISE, 18, 2), 3),
    todR: all(reel(FELLED, 18, 0), 5),
    todK: all(reel(EATEN, 23, 5), 5),
    todD: all(reel(TAKEN, 26, 4), 5),
    todM: all(upTo(15).map(riven), 5),
    todX: all(upTo(17).map((i) => pose({ solo: 7, off: 1, shells: i + 0.3, wave: i / 9 })), 5),
    hut: all(upTo(19).map((i) => pose({ solo: 1, off: 1, shells: i })), 5),
    ball: all(upTo(4).map((i) => pose({ solo: 8, wave: i / 4 }))),
  };
}

// (rennen, gehen: so weit trägt ihn ein Schrittpaar; dann rutscht kein Huf)
export const FUERST = new Figur('fu', { rennen: 2.3, gehen: 1.42, seit: 1.42, flucht: 1.42 }, moves, dress, undefined, KINDS.length);
