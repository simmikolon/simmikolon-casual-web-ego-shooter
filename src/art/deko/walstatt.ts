// Die Walstatt (Arena 10): was das Meer zurückließ und was die Tranleute daraus machten. Gehenkte an Masten, Ertrunkene im Netz, zu Salz Erstarrte
// mit dem Arm vor den Augen, Harpunen, Anker, Boote, das Gestühl der Tranburg, Treibholzbäume und Tang. Farben: Teer, nasses Tuch, Bein, Salz –
// gelb ist nur, was mit Tran brennt, grün, was das Totenlicht berührt hat.
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { Gebein, lumpen } from './gebein';
import { geaest } from './gewaechs';
import { ALTBEIN, chain } from './hoelle';
import { add, bark, Bildwerk, cloud, crack, folds, iron, mix, mul, plate, rot, stalk, sub, TAU, turn, zig, type Deko, type Skin, type V3 } from './werkzeug';

const VOID: Col = hex('#050608');
const DARK: Col[] = [VOID, VOID];
const black: Skin = () => VOID;
const IRON = ramp('#08090b', '#15181b', '#272c2f', '#3f474a', '#606b6d', '#8f9b99');
const RUST = ramp('#120a07', '#28140c', '#472413', '#6c3a1d', '#925529');
const HOLZ = ramp('#0b0907', '#1a1510', '#30271d', '#493c2d', '#66563f', '#877457');
/** Treibholz: von Salz und Sonne silbern */
const TREIB = ramp('#10110f', '#262823', '#43453c', '#666658', '#8b8a77', '#b0ae98');
const HANF = ramp('#17130d', '#332a1c', '#564831', '#7d6b4a', '#a08c66');
const TEER = ramp('#060708', '#101316', '#1d2226', '#2e353a', '#434c51');
/** Ölzeug, einmal gelb gewesen */
const OEL = ramp('#141008', '#2c240f', '#4a3d18', '#6b5a25', '#8d7a38');
const TUCH = ramp('#0a0d10', '#171d21', '#283135', '#3e494b', '#586462');
const SEGEL = ramp('#15140f', '#2f2d23', '#4f4c3b', '#747057', '#989478', '#b8b496');
const HAUT = ramp('#0e1513', '#22302b', '#3d5048', '#5d7467', '#829888', '#a9baa4');
const SALZ = ramp('#27302e', '#4b5753', '#75827a', '#a3afa1', '#ccd5c3', '#eef2e2');
const TANG = ramp('#0a0d08', '#13180d', '#1f2513', '#30341c', '#484a28');
const FETT = ramp('#1d1712', '#3a2f22', '#5c4d37', '#7d6d4e', '#9c8b67', '#b9aa83');
const SPECK = ramp('#090d10', '#141b20', '#222c32', '#354248');
const WUND = ramp('#12080a', '#28110f', '#441f1a', '#663229');
const SAND = ramp('#0b0f11', '#151b1e', '#222b2e', '#323d40', '#475455');
const FEUER = [emi('#8a3c08'), emi('#d0761a'), emi('#f5ab3c'), emi('#ffdc86'), emi('#fff4cc')];
const LICHT = [emi('#08383a'), emi('#126a66'), emi('#2aa898'), emi('#7fe8d0')];
/** Elmsfeuer: blauviolett, wo Spitzen in den Himmel ragen */
const ELM = [emi('#241a5e'), emi('#4636b0'), emi('#7c78ee'), emi('#c3ccff'), emi('#f2f6ff')];
const pair = [1, -1] as const;

const strick = (p: Bildwerk, a: V3, b: V3, r: number, g: number, sag = 0): void => void p.path([a, add(mix(a, b, 0.5), [0, -sag, 0]), b], [r, r], HANF, (t, w) => void (t.l += zig((w[1] + w[0]) * 0.8) * 0.2 + 0.1), { group: g, step: 6 });
const holz = (p: Bildwerk, a: V3, b: V3, r: number, seed: number, R = HOLZ, r1 = r): void => p.bar(a, b, r, r1, R, bark(seed, r * 0.9), { group: seed });
/** Sand und Kies am Fuß, damit nichts wie abgeschnitten dasteht */
function fuss(p: Bildwerk, w: number, n: number, R = SAND, z = 5): void {
  for (let i = 0; i < n; i++) p.orb([((i + 0.5) / n - 0.5) * w * 2, 0.2, z + (i & 1) * 2], [w / n + 2.4, 1.7 + (i % 3) * 0.7, 3], R, (t, q) => void (t.l += cloud(q[0] / 2.4, q[1] / 2, 0, i) > 0.6 ? 0.14 : -0.02), { group: 9000 + i });
}
/** Seepocken auf einer Fläche: kleine helle Krater */
const pocken = (seed: number, viel: number, mehr?: Skin): Skin => (s, w, up) => {
  const n = cloud(w[0] / 9, w[1] / 9, w[2] / 9, seed);
  if (n > 1 - viel) {
    const c = cloud(w[0] / 1.6, w[1] / 1.6, w[2] / 1.6, seed + 1);
    if (c > 0.44) {
      s.ramp = SALZ;
      s.l = c > 0.62 ? 0.3 : clamp(s.l * 0.7 + 0.2, 0.2, 0.8);
      return;
    }
    s.l -= 0.16;
  }
  return mehr?.(s, w, up);
};
/** Salz, das von oben her alles überzieht */
const verkrustet = (seed: number, viel: number, mehr?: Skin): Skin => (s, w, up) => {
  const n = cloud(w[0] / 4, w[1] / 5, w[2] / 4, seed) + up * 0.22;
  if (n > 1 - viel) {
    s.ramp = SALZ;
    s.l = clamp(s.l * 0.8 + 0.16 + (cloud(w[0] / 1.5, w[1] / 1.5, 0, seed + 2) - 0.5) * 0.3, 0.1, 0.98);
    return;
  }
  if (n > 0.95 - viel) s.l -= 0.2;
  return mehr?.(s, w, up);
};

// ---------------------------------------------------------------- Menschen

interface Haltung {
  hip: V3;
  brust: V3;
  kopf: V3;
  /** Ellbogen, Hände, Knie, Füße: links (von ihm aus: im Bild rechts), rechts */
  el: V3[];
  ha: V3[];
  kn: V3[];
  fu: V3[];
  /** Drehung und Neigung des Kopfs */
  blick?: [number, number, number];
}
interface Kleid {
  haut: Col[];
  jacke: Col[];
  hose: Col[];
  /** Stoff über allem (Salz, Schlamm) */
  stoff?: (seed: number, mehr?: Skin) => Skin;
  dick?: number;
  mund?: number;
  hut?: boolean;
  haar?: Col[];
  /** aufgedunsener Bauch */
  bauch?: number;
  /** aufgerissen: durch das Zeug sieht man Rippen (-1, 1 = welche Seite) */
  riss?: number;
}
/** Stehend misst ein Mensch hier 88 Einheiten; so groß kommen die, die für sich stehen oder liegen, ins Bild (ein guter Schritt) */
const MANN = 0.77;
/** Ein Mensch, wie das Meer ihn zurückgibt: aufgequollen, in nassem Zeug */
function mensch(p: Bildwerk, q: Haltung, k: Kleid, seed: number): void {
  const d = k.dick ?? 1,
    st = k.stoff ?? ((_s: number, m?: Skin): Skin => m ?? (() => undefined));
  const zeug = st(seed, folds(3, seed, 0.16, (s, w) => void (cloud(w[0] / 5, w[1] / 5, w[2] / 5, seed + 3) > 0.68 ? (s.l -= 0.14) : 0)));
  const fleisch = st(seed + 1, (s, w) => {
    const n = cloud(w[0] / 4, w[1] / 4, w[2] / 4, seed + 5);
    s.l += n > 0.66 ? 0.08 : n < 0.3 ? -0.14 : 0;
    if (Math.abs(cloud(w[0] / 7, w[1] / 7, w[2] / 7, seed + 6) - 0.5) < 0.02) s.l -= 0.24;
  });
  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    p.path([add(q.hip, [s * 4.4 * d, -1, 0]), q.kn[i], q.fu[i]], (t) => (5.4 - 2.4 * t) * d, k.hose, zeug, { group: 10 + i, step: 5 });
    p.orb(add(q.fu[i], [s * 0.8, 0, 2.6]), [3.4 * d, 2.8, 5.2], k.stoff ? k.hose : TEER, st(seed + 7), { group: 14 + i });
  }
  p.path([q.hip, mix(q.hip, q.brust, 0.5), q.brust], (t) => (8 + 1.8 * Math.sin(t * 2.4)) * d, k.jacke, zeug, { group: 20, step: 4 });
  if (k.bauch) p.orb(add(mix(q.hip, q.brust, 0.36), [0, 0, 4]), [10 * k.bauch, 9.4 * k.bauch, 8 * k.bauch], k.haut, fleisch, { group: 21 });
  p.orb(q.brust, [11 * d, 8 * d, 7.4 * d], k.jacke, zeug, { group: 20 });
  // Gürtel, Knopfleiste und Kragen liegen vorn auf dem Leib, gleich wie er hängt oder liegt
  const ax = sub(q.brust, q.hip),
    la = Math.hypot(...ax) || 1,
    A: V3 = mul(ax, 1 / la);
  const lie = Math.abs(A[0]) > 0.75;
  const vorn: V3 = lie ? [0, 0.72, 0.7] : [-A[0] * A[2], -A[1] * A[2], 1 - A[2] * A[2]],
    quer: V3 = [A[1] * vorn[2] - A[2] * vorn[1], A[2] * vorn[0] - A[0] * vorn[2], A[0] * vorn[1] - A[1] * vorn[0]];
  const auf = (t: number, seit = 0, r = 9.2): V3 => add(add(mix(q.hip, q.brust, t), mul(vorn, r * d * Math.sqrt(Math.max(0, 1 - (seit / 11) ** 2)))), mul(quer, seit * d));
  if (!k.bauch) {
    for (let i = 0; i < 6; i++) p.bar(auf(0.1, -9 + i * 3, 8.4), auf(0.1, -6 + i * 3, 8.4), 1.7, 1.7, TEER, st(seed + 8), { group: 22 });
    p.orb(auf(0.1, 0, 9.4), [2.2, 2, 1.4], IRON, (t) => void (t.l += 0.3), { group: 23 });
    p.path([auf(0.2, 0.6, 8.6), auf(0.6, 0.8), auf(1.1, 0.4, 8.2)], [0.8, 0.8], k.jacke, st(seed + 9, (t) => void (t.l -= 0.34)), { group: 24, step: 3 });
    for (const t of [0.34, 0.62, 0.9]) p.orb(auf(t, 2.6, 9.6), [1.2, 1.2, 1], ALTBEIN, st(seed + 10), { group: 25 });
  }
  for (const s of pair) p.path([auf(1.36, s * 2, 5), auf(1.12, s * 4.4, 7.6), auf(0.98, s * 1.6, 8.8)], [2, 1.2], k.jacke, st(seed + 11, (t) => void (t.l += 0.16)), { group: 26 + s, step: 3 });
  if (k.riss) {
    const c = auf(0.52, k.riss * 5.4, 7);
    p.orb(c, [4.6, 6.4, 3.6], DARK, (t) => (Math.hypot(t.nx, t.ny) > 0.8 ? WUND[2] : VOID), { group: 28 });
    for (let i = 0; i < 3; i++) p.bar(add(c, add(mul(A, -4 + i * 3.6), add(mul(quer, -4), mul(vorn, 2)))), add(c, add(mul(A, -2.6 + i * 3.6), add(mul(quer, 4), mul(vorn, 2.6)))), 1.1, 1, ALTBEIN, (t) => void (t.l += 0.06), { group: 29 });
  }
  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    const sh = add(q.brust, [s * 10 * d, 3.4, 0]);
    p.path([sh, q.el[i]], [4.6 * d, 3.8 * d], k.jacke, zeug, { group: 30 + i, step: 4 });
    p.path([q.el[i], q.ha[i]], [3.6 * d, 3 * d], k.jacke, zeug, { group: 30 + i, step: 4 });
    // Hand mit Fingern
    const dir = sub(q.ha[i], q.el[i]),
      L = Math.hypot(...dir) || 1,
      e = mul(dir, 1 / L);
    p.orb(add(q.ha[i], mul(e, 1.4)), [2.6, 2.6, 2.2], k.haut, fleisch, { group: 34 + i });
    for (const f of [-1, 0, 1]) p.bar(add(q.ha[i], mul(e, 2)), add(q.ha[i], add(mul(e, 7), [f * 1.7 * Math.abs(e[1]) + 0.2 * f, f * 1.7 * Math.abs(e[0]), 1])), 1.1, 0.8, k.haut, fleisch, { group: 34 + i });
  }
  const M = rot(...(q.blick ?? [0, 0, 0]));
  const h = (x: number, y: number, z: number): V3 => add(q.kopf, turn(M, [x, y, z]));
  p.bar(q.brust, q.kopf, 3.4, 3.2, k.haut, fleisch, { group: 40 });
  p.orb(h(0, 1, 0), [6.2, 7, 6.6], k.haut, fleisch, { group: 41, m: M });
  p.orb(h(0, -3.6, 1.6), [4.2, 3.8, 4.4], k.haut, fleisch, { group: 41, m: M });
  for (const s of pair) p.orb(h(s * 2.6, 1, 5.2), [1.8, 1.6, 1.8], DARK, black, { group: 42, m: M });
  p.orb(h(0, -1, 6.4), [1.2, 1.7, 1.4], k.haut, (s) => void (s.l += 0.12), { group: 43, m: M });
  if (k.mund) p.orb(h(0, -4.6, 4.8), [2.1, 1 + 2 * k.mund, 1.8], DARK, black, { group: 44, m: M });
  if (k.haar) for (let i = 0; i < 9; i++) {
    const a = (i / 8 - 0.5) * 3.6;
    p.path([h(Math.sin(a) * 5, 5.6, Math.cos(a) * 3 - 1), add(h(Math.sin(a) * 7.4, 0, Math.cos(a) * 4 - 1), [0, -1, 0]), add(h(Math.sin(a) * 7, -6, Math.cos(a) * 3), [Math.sin(i * 2) * 2, -3 - (i % 3) * 3, 0])], [1.7, 0.7], k.haar, (s) => void (s.l += (i % 2) * 0.14), { group: 45 + i, step: 4 });
  }
  if (k.hut) {
    p.orb(h(0, 5.4, -0.6), [6.8, 4.6, 7], k.jacke, zeug, { group: 60, m: M });
    p.orb(h(0, 4, -1), [9.4, 1.4, 10.4], k.jacke, zeug, { group: 61, m: M });
  }
}
const NASSES: Kleid = { haut: HAUT, jacke: OEL, hose: TUCH, mund: 0.8 };

/** Am Mast gehenkt: zwei an der Rah, einer davon am Fuß; darüber schaukelt eine Laterne nicht mehr */
function galgen(kind: number): Pix {
  const p = new Bildwerk();
  if (kind === 0) {
    holz(p, [0, 0, -4], [-3, 176, -4], 5.6, 11, HOLZ, 4);
    holz(p, [-52, 146, -1], [50, 158, -1], 3.6, 12, HOLZ, 2.8);
    strick(p, [-3, 174, -3], [-46, 148, 0], 0.9, 13);
    strick(p, [-3, 174, -3], [44, 157, 0], 0.9, 14);
    const A: V3 = [-31, 98, 4];
    strick(p, [-32, 148, 2], [-31, 104, 1], 1.2, 15);
    mensch(p, { hip: [-31, 58, 2], brust: [-31, 84, 3], kopf: A, el: [[-19, 72, 3], [-43, 73, 3]], ha: [[-18, 56, 5], [-44, 57, 5]], kn: [[-26, 38, 4], [-35, 37, 3]], fu: [[-24, 16, 2], [-37, 15, 1]], blick: [14, 22, 24] }, { ...NASSES, haar: TANG, riss: -1 }, 21);
    for (let i = 0; i < 3; i++) p.path([[-35, 93 + i, 2], [-31, 91 + i, 9], [-27, 94 + i, 2]], [1.2, 1.2], HANF, undefined, { group: 16 + i, step: 2 });
    // der andere hängt am Fuß
    strick(p, [29, 154, 2], [29, 128, 2], 1.2, 17);
    mensch(p, { hip: [28, 92, 2], brust: [27, 66, 3], kopf: [26, 50, 4], el: [[37, 54, 4], [14, 55, 4]], ha: [[39, 36, 5], [15, 36, 6]], kn: [[30, 110, 3], [16, 104, 8]], fu: [[29, 127, 2], [23, 88, 9]], blick: [-10, 8, 184] }, { ...NASSES, jacke: TUCH, hose: TEER, mund: 1, riss: 1 }, 31);
    fuss(p, 13, 5);
    return plate(p, 96, 148, { ax: 49, tilt: 3, s: 0.81 });
  }
  // schiefer Pfosten, darüber ein Balken: einer allein, die Krabben waren schon da
  holz(p, [-22, 0, -3], [-9, 142, -3], 5, 41, HOLZ, 4);
  holz(p, [-20, 136, 0], [36, 143, 0], 3.4, 42);
  holz(p, [-14, 104, -1], [10, 139, -1], 2.6, 43);
  strick(p, [22, 141, 1], [23, 84, 0], 1.2, 44);
  for (let i = 0; i < 3; i++) p.path([[19, 79 + i, 1], [22.6, 77 + i, 5], [26, 80 + i, 1]], [1.2, 1.2], HANF, undefined, { group: 48 + i, step: 2 });
  const G = new Gebein(p, ALTBEIN, 0.98, 45, { much: 0.5, dirt: 0.8 });
  G.ganz({ hip: [22.6, 48, 0], hr: [-8, 0, 0], cr: [2, 6, 2], nr: [16, 20, -20], fl: [27, 22, 1], fr: [19, 24, 2.6], tl: [24, 58, 0], tr: [-10, 62, 0], hl: [33, 40, 3], hd: [12, 41, 2], el: [1, -0.3, -0.4], er: [-1, -0.3, -0.4] }, { head: 1.4, jaw: 0.7, curl: 0.9, gaps: [2], gone: [4, 9] });
  lumpen(p, [13, 68, 5], [31, 67, 5], 40, OEL, 46, { flare: 1.4, belly: 4 });
  lumpen(p, [12, 74, 4], [32, 74, 4], 20, TUCH, 47, { flare: 1.1, belly: 3 });
  for (let i = 0; i < 5; i++) p.path([[16 + i * 3, 69, 6], [15 + i * 3.4, 54 - (i % 2) * 6, 9], [16 + i * 3.6, 40 - (i % 3) * 7, 7]], [1.5, 0.6], TANG, (s) => void (s.l += (i % 2) * 0.16), { group: 55 + i, step: 4 });
  fuss(p, 14, 5, SAND, 3);
  return plate(p, 84, 152, { ax: 40, tilt: 3 });
}

/** Die Ertrunkenen, wie sie liegen */
function leiche(kind: number): Pix {
  const p = new Bildwerk();
  if (kind === 0) {
    // auf dem Rücken, im Netz, der Bauch aufgetrieben
    mensch(p, { hip: [14, 6, 0], brust: [-12, 7, 0], kopf: [-31, 7, 3], el: [[-20, 6, 17], [-16, 14, -10]], ha: [[-36, 4, 22], [-2, 20, -4]], kn: [[34, 11, 7], [34, 7, -6]], fu: [[53, 3, 10], [54, 4, -7]], blick: [-40, -56, 70] }, { ...NASSES, bauch: 1.12, haar: TANG, mund: 1 }, 61);
    for (let i = 0; i < 9; i++) p.path([[-26 + i * 8, 1, 21], [-24 + i * 8, 17 + 3 * Math.sin(i), 9], [-20 + i * 8, 13, -12]], [0.75, 0.75], HANF, undefined, { group: 70 + i, step: 5 });
    for (let j = 0; j < 4; j++) p.path([[-28, 5 + j * 4, 19 - j * 7], [8, 13 + j * 4.4, 17 - j * 7], [44, 6 + j * 3, 17 - j * 7]], [0.75, 0.75], HANF, undefined, { group: 80 + j, step: 7 });
    for (const x of [-20, 4, 30]) p.orb([x, 3, 23], [3, 2.8, 2.8], HOLZ, undefined, { group: 90 });
    fuss(p, 54, 11, SAND, 14);
    return plate(p, 102, 36, { tilt: 22, ay: 28, s: MANN });
  }
  if (kind === 1) {
    // bis zur Brust im Sand; er wollte noch heraus
    mensch(p, { hip: [0, -12, -8], brust: [0, 11, 0], kopf: [2, 29, 7], el: [[17, 18, 9], [-16, 8, 11]], ha: [[23, 35, 13], [-22, -1, 25]], kn: [[4, -20, 0], [-4, -20, 0]], fu: [[4, -26, 0], [-4, -26, 0]], blick: [-12, -20, -10] }, { ...NASSES, jacke: TUCH, mund: 1, haar: TANG }, 101);
    fuss(p, 30, 9, SAND, 10);
    return plate(p, 56, 46, { tilt: 12, ay: 37, s: MANN });
  }
  if (kind === 2) {
    // bäuchlings, eine Harpune zwischen den Schultern
    mensch(p, { hip: [16, 6, 0], brust: [-10, 6, 0], kopf: [-27, 5, 6], el: [[-22, 4, 14], [-14, 5, -14]], ha: [[-40, 2, 16], [-30, 3, -18]], kn: [[36, 5, 8], [34, 6, -8]], fu: [[54, 3, 13], [55, 3, -10]], blick: [-60, 40, 40] }, { ...NASSES, jacke: TEER, hose: OEL, hut: true }, 121);
    p.bar([-9, 10, 1], [2, 74, -10], 1.6, 1.4, HOLZ, bark(122, 2), { group: 130 });
    p.bar([-10, 6, 2], [-7, 22, -1], 1.4, 1.2, IRON, iron(123, RUST), { group: 131 });
    p.path([[1, 66, -8], [10, 40, 4], [22, 16, 14], [40, 2, 20]], [0.9, 0.9], HANF, (t, w) => void (t.l += zig((w[1] + w[0]) * 0.8) * 0.2), { group: 132, step: 8 });
    p.orb([-10, 12, 5], [5, 1.8, 4], WUND, undefined, { group: 133 });
    fuss(p, 52, 10, SAND, 14);
    return plate(p, 98, 70, { tilt: 20, ay: 61, s: MANN });
  }
  // nur noch Bein im Ölzeug, das Salz hat ihn festgebacken
  const G = new Gebein(p, ALTBEIN, 1, 141, { much: 0.6, dirt: 0.6 });
  G.ganz({ hip: [4, 9, 0], hr: [20, -14, 40], cr: [6, 10, 20], nr: [30, 34, 10], fl: [32, 3, 16], fr: [36, 4, 2], tl: [-60, -20, 0], tr: [-60, -20, 0], kl: [0.2, 1, 0.6], kr: [0.2, 1, 0], hl: [2, 5, 24], hd: [-36, 6, 12], el: [0.4, 0.2, 1], er: [-0.6, 0.4, 0.4] }, { head: 1.42, jaw: 0.9, curl: 0.6, gone: [2, 7] });
  lumpen(p, [-10, 24, 7], [10, 16, 9], 17, OEL, 142, { flare: 1.3, belly: 4 });
  const rng = mulberry32(143);
  for (let i = 0; i < 26; i++) {
    // Salz in Splittern, dicht an dicht
    const x = -30 + rng() * 66,
      z = 6 + rng() * 14,
      h = 2 + rng() * 5;
    p.bar([x, -1, z], [x + (rng() - 0.3) * 5, h, z + (rng() - 0.5) * 3], 2.4, 0.5, SALZ, (t) => void (t.l = t.l * 0.8 - 0.06 + (t.nx < -0.1 ? 0.14 : t.nx > 0.4 ? -0.2 : 0)), { group: 150 + i });
  }
  return plate(p, 92, 56, { tilt: 18, ay: 46 });
}

/** Wen das Totenlicht getroffen hat: 0 = Arm vor den Augen, 1 = betend auf den Knien, 2 = er lief noch. Zeug und Haut stecken unter der Kruste, auf der
 *  Seite zum Turm wächst sie in Spießen, und was dünn war, ist abgebrochen */
function saeule(kind: number): Pix {
  const p = new Bildwerk();
  const S = (seed: number, mehr?: Skin): Skin => (s, w, up) => {
    const c = mehr?.(s, w, up);
    const n = cloud(w[0] / 6, w[1] / 8, w[2] / 6, seed + 60) + up * 0.2 + s.nx * 0.16;
    if (n < 0.4) return c ?? void (s.l *= 0.8);
    if (n < 0.45) return SALZ[1];
    s.ramp = SALZ;
    const korn = cloud(w[0] / 2.2, w[1] / 3.4, w[2] / 2.2, seed + 61);
    s.l = clamp(s.l * 0.86 - 0.04 + (korn > 0.62 ? 0.2 : korn < 0.34 ? -0.22 : 0), 0.06, 0.98);
    if (crack(w, seed + 62, 13, 1.2) > 0) return SALZ[0];
  };
  const k: Kleid = { haut: HAUT, jacke: TUCH, hose: TEER, stoff: S, mund: 1, dick: 1.06 };
  const H: Haltung[] = [
    { hip: [0, 42, 0], brust: [-3, 66, 2], kopf: [-7, 82, 4], el: [[13, 74, 12], [-18, 54, 6]], ha: [[-1, 88, 17], [-26, 42, 10]], kn: [[8, 23, 6], [-6, 22, -2]], fu: [[10, 2, 2], [-10, 2, -6]], blick: [-14, 10, 10] },
    { hip: [-6, 20, 0], brust: [2, 42, 3], kopf: [8, 57, 7], el: [[15, 34, 13], [-2, 32, 15]], ha: [[13, 48, 20], [9, 48, 21]], kn: [[7, 5, 14], [-10, 4, 14]], fu: [[2, 3, -14], [-16, 3, -12]], blick: [16, -24, -8] },
    { hip: [2, 40, 0], brust: [12, 62, 3], kopf: [22, 76, 5], el: [[27, 54, -5], [-2, 56, 9]], ha: [[34, 68, -6], [-14, 66, 12]], kn: [[17, 26, 8], [-6, 21, -4]], fu: [[12, 5, 5], [-26, 13, -9]], blick: [40, -10, -10] },
  ];
  const q = H[kind];
  mensch(p, q, k, 201 + kind * 10);
  const rng = mulberry32(230 + kind);
  const spiess = (a: V3, L: number, r: number, g: number): void => {
    const d: V3 = [0.72 + rng() * 0.5, 0.5 + rng() * 0.7, (rng() - 0.3) * 0.8];
    p.bar(a, add(a, mul(d, L)), r, 0.5, SALZ, (t) => void (t.l += t.nx < -0.1 ? 0.22 : t.nx > 0.45 ? -0.2 : 0), { group: g });
  };
  // Spieße vom Rücken weg: auf Scheitel, Schulter, Arm und Schenkel
  const wo: [V3, number][] = [[add(q.kopf, [4, 5, -1]), 10], [add(q.kopf, [1, 7, -1]), 8], [add(q.brust, [10, 6, -2]), 15], [add(q.brust, [8, 0, -3]), 12], [add(q.brust, [3, 9, -4]), 10], [q.el[0], 10], [add(q.hip, [6, 2, -3]), 11], [q.kn[0], 8]];
  wo.forEach(([c, L], i) => {
    for (let j = 0; j < 3; j++) spiess(add(c, [rng() * 4 - 2, rng() * 5 - 2, rng() * 3]), L * (0.55 + rng() * 0.6), 1.7 + rng() * 1.2, 300 + i * 4 + j);
  });
  // am Fuß eine Kruste und was abgebröckelt ist
  for (let i = 0; i < 12; i++) p.orb([((i + 0.5) / 12 - 0.5) * 52, 0.6, 4 + (i % 3) * 3], [5, 1.8 + (i % 4) * 0.8, 4], SALZ, (t, w) => void (t.l += (cloud(w[0] / 2, w[1] / 2, w[2] / 2, 236) - 0.6) * 0.6), { group: 400 + i });
  for (let i = 0; i < 9; i++) spiess([(rng() - 0.5) * 40, 0, 5 + rng() * 5], 5 + rng() * 9, 1.8 + rng() * 1.6, 420 + i);
  return plate(p, 72, 84, { tilt: 6, ay: 77, ax: 33, s: 0.8 });
}

/** An die Rippe gebunden: die Arme über dem Kopf, 0 = frisch, 1 = seit Wochen, 2 = ihn hat das Licht geholt */
function pranger(kind: number): Pix {
  const p = new Bildwerk();
  const q: Haltung = { hip: [1, 44, 0], brust: [-1, 68, 2], kopf: [[-6, 80, 8], [5, 79, 8], [0, 86, 5]][kind] as V3, el: [[10, 90, 2], [-11, 90, 2]], ha: [[3, 108, -1], [-4, 108, -1]], kn: [[7, 24, 7], [-5, 22, 4]], fu: [[5, 4, 1], [-6, 3, 0]], blick: [[-24, 34, 18], [20, 36, -14], [4, -26, 0]][kind] as [number, number, number] };
  const salzen = (seed: number, m?: Skin): Skin => verkrustet(seed + 40, 0.66, m);
  mensch(p, q, [{ ...NASSES, haar: TANG }, { ...NASSES, jacke: TUCH, hose: OEL, mund: 1, riss: 1 }, { ...NASSES, jacke: TEER, hose: TEER, mund: 1, stoff: salzen }][kind], 251 + kind * 10);
  for (let i = 0; i < 4; i++) p.path([[-7, 100 + i * 2, 1], [0, 101 + i * 2, 5], [6, 100 + i * 2, 1]], [1.4, 1.4], HANF, undefined, { group: 270 + i, step: 2 });
  for (let i = 0; i < 3; i++) p.path([[-11, 54 + i * 2.4, 4], [0, 52 + i * 2.4, 11], [11, 55 + i * 2.4, 4]], [1.4, 1.4], HANF, undefined, { group: 280 + i, step: 3 });
  if (kind === 0) for (const [x, L] of [[-3, 16], [2, 22], [5, 12]] as const) p.path([[x, 62, 9], [x + 1, 62 - L * 0.5, 10], [x, 62 - L, 9]], [2, 0.8], WUND, undefined, { group: 290 + x, step: 3 });
  fuss(p, 13, 5);
  return plate(p, 46, 100, { tilt: 4, ay: 94, s: 0.8 });
}

// ---------------------------------------------------------------- Vom Schiff

/** Der Anker, höher als ein Mann, schief im Sand; an der Kette hängt noch, wer ihn lichten sollte */
function anker(): Pix {
  const p = new Bildwerk();
  const fe = pocken(301, 0.3, iron(302, RUST, 0.55));
  const M = rot(0, 0, -14);
  const q = (x: number, y: number, z = 0): V3 => add([4, 10, 0], turn(M, [x, y, z]));
  p.bar(q(0, 0), q(0, 96), 5, 4, IRON, fe, { group: 1 });
  for (const s of pair) {
    p.path([q(0, 2), q(s * 18, 5), q(s * 33, 18), q(s * 39, 33)], [5.4, 3.4], IRON, fe, { group: 2 + s, step: 5 });
    p.slab(q(s * 35, 31, 2), [8.6, 10, 1.6], IRON, fe, { group: 5 + s, m: rot(0, 0, -14 - s * 38), clip: (x, y) => Math.abs(x) < 8.6 * (1 - (y + 10) / 21) + 0.6 });
  }
  p.bar(q(-27, 80, 2), q(27, 80, 2), 4.2, 4.2, HOLZ, bark(303, 4), { group: 8 });
  for (const x of [-20, -8, 8, 20]) p.bar(q(x - 1.4, 80, 2), q(x + 1.4, 80, 2), 4.8, 4.8, IRON, fe, { group: 9 });
  const N = 12;
  p.path(Array.from({ length: N + 1 }, (_, i) => q(Math.cos((i / N) * TAU) * 7, 103 + Math.sin((i / N) * TAU) * 7)), [1.9, 1.9], IRON, fe, { group: 10, step: 2 });
  chain(p, q(5, 99, 3), [48, 52, 8], 2.6, IRON, fe);
  chain(p, [48, 52, 8], [52, 4, 8], 2.6, IRON, fe);
  chain(p, [52, 4, 8], [40, 1, 16], 2.6, IRON, fe);
  // Arm in der Kette
  const G = new Gebein(p, ALTBEIN, 1.1, 304, { much: 0.4, dirt: 0.8 });
  G.shaft([49, 50, 11], [54, 30, 12], 1);
  G.shaft([51, 50, 11], [56, 30, 12], 0.9);
  G.hand(rot(0, 0, 176), [49, 53, 11], 1, 0.8, 1.1);
  for (let i = 0; i < 6; i++) p.path([q(-24 + i * 9, 78, 5), add(q(-25 + i * 9.4, 62, 6), [0, 0, 1]), add(q(-23 + i * 9, 48 - (i % 3) * 7, 5), [0, 0, 0])], [1.8, 0.7], TANG, (s) => void (s.l += (i % 2) * 0.16), { group: 20 + i, step: 4 });
  fuss(p, 44, 9, SAND, 8);
  return plate(p, 124, 128, { ax: 58, tilt: 4 });
}

/** Harpunen: 0 = drei im Sand, 1 = eine ging durch jemanden hindurch und steht noch */
function harpune(kind: number): Pix {
  const p = new Bildwerk();
  const fe = iron(311, RUST, 0.4);
  const spiess = (a: V3, b: V3, g: number): void => {
    p.bar(mix(a, b, 0.24), b, 1.9, 1.6, HOLZ, bark(g, 2), { group: g });
    p.bar(a, mix(a, b, 0.3), 1.2, 1.4, IRON, fe, { group: g + 1 });
    p.bar(mix(a, b, 0.24), mix(a, b, 0.32), 2.4, 2.2, HANF, (t, w) => void (t.l += zig(w[1] * 1.3) * 0.24), { group: g + 2 });
  };
  if (kind === 0) {
    spiess([-10, 0, 0], [-26, 92, -6], 320);
    spiess([2, 0, 3], [8, 104, 0], 330);
    spiess([12, 0, 0], [34, 80, 4], 340);
    p.path([[7, 82, 1], [16, 50, 6], [4, 22, 9], [18, 3, 10], [32, 2, 9]], [1, 1], HANF, (t, w) => void (t.l += zig((w[1] + w[0]) * 0.8) * 0.2), { group: 350, step: 8 });
    fuss(p, 22, 6);
    return plate(p, 74, 108, { tilt: 4 });
  }
  spiess([-20, 0, -14], [16, 96, 22], 360);
  mensch(p, { hip: [-7, 34, 0], brust: [-1, 56, 2], kopf: [6, 66, 14], el: [[15, 48, 10], [-12, 44, 9]], ha: [[18, 30, 15], [-14, 28, 14]], kn: [[4, 18, 12], [-13, 16, 9]], fu: [[6, 2, 5], [-16, 2, 0]], blick: [6, 62, 12] }, { ...NASSES, jacke: TUCH, hose: OEL, haar: TANG }, 371);
  p.orb([3, 58, 11], [4.4, 5, 2], WUND, undefined, { group: 380 });
  p.path([[3, 54, 12], [4, 42, 12], [2, 32, 12]], [1.6, 0.8], WUND, undefined, { group: 381, step: 4 });
  p.bar([1, 56, 7], [16, 96, 22], 1.9, 1.6, HOLZ, bark(361, 2), { group: 382 });
  fuss(p, 22, 6);
  return plate(p, 54, 82, { tilt: 6, ay: 76, s: MANN });
}

/** Fässer: 0 = heil, Tran läuft über den Rand; 1 = geborsten, einer sitzt darin */
function fass(kind: number): Pix {
  const p = new Bildwerk();
  const wood = bark(401, 9),
    fe = iron(402, RUST, 0.6);
  const daube: Skin = (t, w, up) => {
    if (zig(Math.atan2(t.nx, t.nz) * 4.6) > 0.84) t.l -= 0.4;
    return wood(t, w, up);
  };
  const profil: [number, number][] = [[0, 13], [9, 16.6], [19, 17.8], [29, 16.6], [38, 13]];
  const tonne = (c: V3, m = rot(0, 0, 0), g = 1): void => {
    p.lathe(m, c, [0, 0, 0], profil, HOLZ, { group: g, tex: (t) => daube(t, [t.x + c[0], t.y, t.z], t.ny) });
    for (const [y, r] of [[4, 15.4], [12, 17.8], [27, 17.8], [35, 15]]) p.lathe(m, c, [0, 0, 0], [[y - 1.4, r], [y + 1.4, r]], IRON, { group: g + 1, tex: (t) => fe(t, [t.x * 2, y + c[0], t.z], 0) });
  };
  if (kind === 0) {
    tonne([-13, 0, 0]);
    p.orb([-13, 38, 0], [12.6, 1.6, 12.6], FETT, (t) => void (t.l = 0.4 + (cloud(t.x / 4, t.z / 3, 0, 403) > 0.6 ? 0.4 : 0)), { group: 5 });
    for (const [x, L] of [[-19, 26], [-10, 34], [-4, 18]]) p.path([[x, 38, 11], [x * 1.02, 24, 17.6], [x, 38 - L, 15]], [2.2, 1.4], FETT, (t) => void (t.l += 0.06), { group: 6, step: 4 });
    // das zweite liegt, daraus schaut ein Arm
    tonne([34, 14, -18], rot(0, 90, 0), 20);
    p.orb([34, 15, 21], [12.4, 12.4, 1.6], DARK, black, { group: 25 });
    const G = new Gebein(p, ALTBEIN, 1.1, 404, { much: 0.4, dirt: 0.8 });
    G.shaft([34, 11, 22], [30, 3, 31], 1);
    G.hand(rot(-20, 100, 20), [30, 2, 32], 1, 0.5, 1.1);
    G.schaedel(rot(18, 6, -14), [38, 8, 20], 1.3, { jaw: 0.6 });
    fuss(p, 44, 8, SAND, 14);
    return plate(p, 100, 58, { ax: 42, tilt: 12, ay: 50 });
  }
  // zerborsten: Dauben wie Blütenblätter, die Reifen hängen
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU,
      o = 1.15 + 0.7 * cloud(i, 1, 0, 405);
    p.path([[Math.sin(a) * 12, 0, Math.cos(a) * 12], [Math.sin(a) * 16 * o, 18, Math.cos(a) * 14], [Math.sin(a) * 18 * o * 1.1, 34 - (i % 4) * 6, Math.cos(a) * 15]], [2.8, 2.2], HOLZ, wood, { group: 30 + i, step: 3 });
  }
  p.lathe(rot(0, 0, 12), [0, 6, 0], [0, 0, 0], [[-1.4, 16.6], [1.4, 16.6]], IRON, { group: 50, tex: (t) => fe(t, [t.x * 2, 3, t.z], 0) });
  const G = new Gebein(p, ALTBEIN, 0.94, 406, { much: 0.5, dirt: 0.8 });
  G.ganz({ hip: [0, 10, -2], hr: [10, -10, 4], cr: [0, 14, -4], nr: [-14, 24, 10], fl: [9, 3, 14], fr: [-10, 4, 13], kl: [0.4, 1, 0.6], kr: [-0.4, 1, 0.6], hl: [12, 12, 14], hd: [-14, 14, 10], el: [1, -0.2, 0.4], er: [-1, -0.2, 0.4] }, { head: 1.42, jaw: 0.7, curl: 0.7, gaps: [1, 2] });
  fuss(p, 28, 7, SAND, 13);
  return plate(p, 72, 62, { tilt: 10, ay: 54 });
}

/** Die Galionsfigur: eine Frau mit erhobenem Arm; das Gesicht ist abgesprungen, darunter ist es hohl */
function galion(): Pix {
  const p = new Bildwerk();
  const S = pocken(411, 0.2, (s, w, up) => {
    if (crack(w, 412, 15, 1.5, 0.03) > 0) return TREIB[0];
    return bark(413, 5)(s, w, up);
  });
  const kleid = folds(5, 414, 0.22, S);
  p.path([[0, 0, -8], [2, 30, -2], [0, 58, 4]], (t) => 17 - 7 * t, TREIB, kleid, { group: 1, step: 5 });
  p.orb([0, 70, 6], [12, 11, 8], TREIB, S, { group: 2 });
  for (const s of pair) p.orb([s * 5.4, 72, 12], [5, 5, 4], TREIB, S, { group: 3 });
  p.path([[10, 77, 5], [23, 84, 10], [27, 104, 13]], [4.8, 3.2], TREIB, S, { group: 5, step: 5 });
  const G = new Gebein(p, TREIB, 1.2, 415, { much: 0.2 });
  G.hand(rot(0, 0, -10), [27, 105, 13], 1, 0.3, 1.2);
  p.path([[-10, 76, 5], [-17, 60, 9], [-8, 50, 15]], [4.6, 3], TREIB, S, { group: 6, step: 5 });
  p.bar([0, 76, 6], [1, 88, 8], 4, 4, TREIB, S, { group: 7 });
  p.orb([1, 97, 8], [8, 10, 8.4], TREIB, (s, w, up) => {
    const x = s.x + 0.6,
      y = s.y;
    const r = 5.6 + 0.9 * zig(Math.atan2(y, x) * 2.2);
    if (s.nz > 0.1 && Math.hypot(x, y * 0.8 + 0.6) < r) return Math.hypot(x, y * 0.8 + 0.6) < r - 1.4 ? VOID : TREIB[5];
    return S(s, w, up);
  }, { group: 8 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 8 - 0.5) * 4;
    p.path([[Math.sin(a) * 5, 106, 7 - Math.abs(a)], [Math.sin(a) * 12, 97, 4], [Math.sin(a) * 13 - 3, 82, 1], [Math.sin(a) * 15 - 6, 70, -2]], [3.4, 1.4], TREIB, bark(416 + i, 3), { group: 20 + i, step: 4 });
  }
  fuss(p, 26, 7);
  return plate(p, 72, 128, { tilt: 5, ay: 122 });
}

/** Beiboote: 0 = aufgeschlagen, zwei sitzen noch auf den Bänken und rudern; 1 = kieloben */
function boot(kind: number): Pix {
  const p = new Bildwerk();
  const wood = pocken(421, 0.2, bark(422, 6));
  const n = 13;
  if (kind === 0) {
    const w = (t: number): number => 17 * Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.5) ** 0.7 * (t > 0.86 ? 1 - (t - 0.86) * 2.6 : 1);
    for (let i = 0; i < n; i++) {
      const t = 0.03 + (i / (n - 1)) * 0.95,
        x = -56 + t * 112;
      for (const s of pair) p.path([[x, 3, 0], [x, 6, s * w(t) * 0.8], [x + 1, 24 + 9 * Math.abs(t - 0.5) ** 1.6 * 4, s * w(t)]], [2, 1.6], HOLZ, wood, { group: 10 + i * 2 + (s > 0 ? 1 : 0), step: 3 });
    }
    for (const s of pair) for (let j = 0; j < 4; j++) {
      if (s > 0 && j === 2) continue;
      p.path(Array.from({ length: 9 }, (_, i): V3 => {
        const t = i / 8;
        return [-58 + t * 116, 6 + j * 5.8 + 9 * Math.abs(t - 0.5) ** 1.6 * 4 * (j / 3), s * w(clamp(t, 0.04, 0.98)) * (0.78 + 0.08 * j)];
      }), [3.2, 3.2], HOLZ, wood, { group: 50 + j + (s > 0 ? 10 : 0), step: 2 });
    }
    for (const x of [-20, 16]) p.slab([x, 17, 0], [4, 1.4, 16], HOLZ, wood, { group: 70 });
    const G = new Gebein(p, ALTBEIN, 0.92, 423, { much: 0.5, dirt: 0.8 });
    for (const [x, m] of [[-20, 0], [16, 1]] as const) {
      G.ganz({ hip: [x / 0.92, 23, 0], hr: [70, 0, 0], cr: [m ? -10 : 8, m ? 30 : 16, 0], nr: [m ? 30 : 10, m ? 40 : 10, 8], fl: [(x + 18) / 0.92, 8, 5], fr: [(x + 18) / 0.92, 8, -4], hl: [(x + 23) / 0.92, 30 - m * 6, 13], hd: [(x + 23) / 0.92, 31 - m * 6, 3], kl: [0.6, 1, 0.3], kr: [0.6, 1, 0], el: [0, -1, 0.5], er: [0, -1, 0] }, { head: 1.42, jaw: 0.6, curl: 1, gaps: [m] });
      lumpen(p, [x - 6, 44, 6], [x + 8, 43, 8], 20, m ? OEL : TUCH, 424 + m, { flare: 1.3, belly: 4 });
      p.bar([x + 22, 30, 14], [x + 34, 2, 44], 1.4, 1.3, TREIB, bark(426, 2), { group: 80 + m });
    }
    fuss(p, 58, 12, SAND, 20);
    return plate(p, 134, 78, { tilt: 14, ay: 66 });
  }
  // kieloben: ein Leck, aus dem eine Hand greift
  p.orb([0, 0, 0], [54, 26, 20], HOLZ, (t, w, up) => {
    const a = Math.atan2(t.ny, t.nz) * 4.4;
    if (zig(a) > 0.84) t.l -= 0.4;
    if (Math.hypot((t.x - 14) / 9, (t.y - 11) / 6.4) < 1 + 0.2 * zig(Math.atan2(t.y - 11, t.x - 14) * 2.4)) return VOID;
    return wood(t, w, up);
  }, { group: 1, clip: (x, y) => y > -1 && Math.abs(x) < 54 });
  p.path([[-56, 8, 0], [-30, 24, 0], [0, 28, 0], [30, 24, 0], [56, 10, 0]], [2.6, 2.6], HOLZ, wood, { group: 2, step: 5 });
  const G = new Gebein(p, ALTBEIN, 1.1, 427, { much: 0.4, dirt: 0.8 });
  G.shaft([14, 10, 15], [19, 17, 24], 1);
  G.hand(rot(20, -30, -20), [19, 18, 25], 1, 0.6, 1.2);
  for (let i = 0; i < 7; i++) p.path([[-40 + i * 11, 22, 8], [-41 + i * 11, 11, 18], [-40 + i * 11, 2, 21]], [2, 0.8], TANG, (s) => void (s.l += (i % 2) * 0.16), { group: 30 + i, step: 4 });
  fuss(p, 54, 11, SAND, 18);
  return plate(p, 124, 48, { tilt: 12, ay: 38 });
}

/** Das Ruder, und der, der sich daran festgebunden hat */
function steuer(): Pix {
  const p = new Bildwerk();
  const wood = bark(431, 3);
  holz(p, [0, 0, -4], [0, 44, -4], 6, 432);
  const c: V3 = [0, 44, 6];
  const q = (r: number, a: number, z = 0): V3 => add(c, [Math.cos(a) * r, Math.sin(a) * r, z]);
  const N = 16;
  p.path(Array.from({ length: N + 1 }, (_, i) => q(21, (i / N) * TAU)), [2.6, 2.6], HOLZ, wood, { group: 2, step: 2 });
  for (let i = 0; i < 8; i++) p.bar(q(3, (i / 8) * TAU + 0.2), q(30, (i / 8) * TAU + 0.2), 1.7, 1.4, HOLZ, wood, { group: 3 + i });
  p.orb(add(c, [0, 0, 1]), [5, 5, 3], IRON, iron(433, RUST), { group: 12 });
  const G = new Gebein(p, ALTBEIN, 1.02, 434, { much: 0.5, dirt: 0.8 });
  G.ganz({ hip: [2, 32, 14], hr: [0, 10, 6], cr: [0, 34, -6], nr: [14, 50, 10], fl: [9, 3, 16], fr: [-6, 3, 12], kl: [0.4, 0, 1], kr: [-0.4, 0, 1], hl: [20, 50, 11], hd: [-19, 47, 11], el: [1, 0.4, 0.4], er: [-1, 0.4, 0.4] }, { head: 1.42, jaw: 0.5, curl: 1, gaps: [3] });
  lumpen(p, [-9, 56, 20], [12, 56, 20], 34, OEL, 435, { flare: 1.3, belly: 4 });
  for (const s of pair) for (let i = 0; i < 3; i++) p.path([[s * 17, 47 + i * 2, 8], [s * 20, 48 + i * 2, 14], [s * 23, 47 + i * 2, 8]], [1.1, 1.1], HANF, undefined, { group: 60 + i + (s > 0 ? 4 : 0), step: 2 });
  fuss(p, 22, 6);
  return plate(p, 76, 84, { tilt: 6, ay: 78 });
}

/** Seekiste: aufgebrochen; darin nur, was er nicht hergeben wollte */
function truhe(): Pix {
  const p = new Bildwerk();
  const wood = bark(441, 6),
    fe = iron(442, RUST, 0.5);
  p.slab([0, 12, 0], [26, 12, 14], HOLZ, (t, w, up) => {
    if (t.ny > 0.5) return Math.abs(t.x) < 23 && Math.abs(t.z) < 11 ? VOID : void (t.l += 0.1);
    if (zig(w[1] * 0.24) > 0.86) t.l -= 0.36;
    return wood(t, w, up);
  }, { group: 1 });
  for (const x of [-19, 0, 19]) p.slab([x, 12, 0], [2, 12.6, 14.7], IRON, fe, { group: 2, clip: (_x, y) => y < 12 });
  p.slab([0, 36, -17], [26, 13, 2.4], HOLZ, wood, { group: 3, m: rot(0, -18, 3) });
  const G = new Gebein(p, ALTBEIN, 1.2, 443, { much: 0.5, dirt: 0.8 });
  G.schaedel(rot(-16, 10, 6), [-10, 21, 3], 1.4, { lose: true, gaps: [2] });
  G.schaedel(rot(24, 4, -8), [9, 20, 4], 1.4, { lose: true, hole: [0, 9.6, 3, 1.6] });
  G.shaft([-18, 25, 8], [18, 27, 10], 1.1);
  G.hand(rot(10, 0, 160), [22, 26, 12], 1, 0.7, 1.1);
  fuss(p, 28, 7, SAND, 14);
  return plate(p, 74, 72, { tilt: 14, ay: 62 });
}

// ---------------------------------------------------------------- Tranburg

/** Am Haken: 0 = eine Speckseite, 1 = einer von der Mannschaft, 2 = Kette und Haken, leer (hängt von oben) */
function haken(kind: number): Pix {
  const p = new Bildwerk();
  const fe = iron(501, RUST, 0.45);
  const H = 128;
  chain(p, [0, H, 0], [0, H - 42, 0], 2.2, IRON, fe);
  p.path([[0, H - 42, 0], [1, H - 50, 0], [-4, H - 58, 0], [-9, H - 53, 0], [-8, H - 47, 0]], (t) => 2.2 - 1.6 * t ** 3, IRON, fe, { group: 2, step: 5 });
  if (kind === 0) {
    p.path([[-3, H - 54, 0], [1, 48, 1], [-2, 20, 0], [2, 5, 1]], (t) => 6 + 9 * Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.62) - 5 * t * t, FETT, (s, w) => {
      if (s.nx < -0.35) {
        s.ramp = SPECK;
        s.l += cloud(w[0] / 3, w[1] / 7, w[2] / 3, 502) > 0.6 ? 0.2 : 0;
        return;
      }
      s.l += (cloud(w[0] / 3, w[1] / 9, w[2] / 3, 503) - 0.5) * 0.5;
      if (Math.abs(s.nx + 0.35) < 0.1) s.l -= 0.3;
    }, { group: 3, step: 6 });
    for (let i = 0; i < 4; i++) p.path([[-6 + i * 4, 14, 4], [-6 + i * 4.4, 4 - (i % 2) * 4, 4]], [1.6, 0.6], FETT, undefined, { group: 5 + i, step: 3 });
  } else if (kind === 1) {
    // an den Schultern aufgehängt, unten fehlt die Hälfte
    const y = H - 72;
    mensch(p, { hip: [2, y - 32, 0], brust: [0, y - 8, 2], kopf: [3, y + 8, 9], el: [[14, y - 22, 3], [-15, y - 20, 3]], ha: [[16, y - 40, 5], [-17, y - 38, 6]], kn: [[4, y - 34, 0], [-1, y - 34, 0]], fu: [[4, y - 37, 0], [-1, y - 37, 0]], blick: [-10, 42, 16] }, { ...NASSES, jacke: TUCH, hose: WUND, haar: TANG, riss: 1 }, 511);
    p.orb([1, y - 36, 1], [9, 5, 6], WUND, (s, w) => void (s.l += (cloud(w[0] / 2, w[1] / 2, w[2] / 2, 512) - 0.5) * 0.6), { group: 520 });
    const G = new Gebein(p, ALTBEIN, 1.1, 513, { much: 0.3, dirt: 0.7 });
    for (let i = 0; i < 4; i++) G.knob([1 + Math.sin(i) * 0.6, y - 41 - i * 4.4, 1], [2.6, 1.8, 2.4]);
    for (let i = 0; i < 5; i++) p.path([[-6 + i * 3.4, y - 38, 3], [-7 + i * 3.8, y - 50, 4], [-6 + i * 3.6, y - 56 - (i % 3) * 5, 3]], [1.4, 0.5], WUND, (s) => void (s.l += 0.1), { group: 530 + i, step: 4 });
  }
  return kind === 1 ? plate(p, 46, 102, { ay: 101, tilt: 0, s: 0.8 }) : plate(p, 56, H, { ay: H - 1, tilt: 0 });
}

/** Messer an der Wand: Speckspaten, Haken, Abhäuter */
function messer(): Pix {
  const p = new Bildwerk();
  const fe = iron(541, RUST, 0.34);
  p.slab([0, 62, 0], [46, 3, 1.6], HOLZ, bark(542, 3), { group: 1 });
  for (let i = 0; i < 5; i++) p.bar([-36 + i * 18, 62, 1], [-36 + i * 18, 62, 6], 1.3, 1.1, IRON, fe, { group: 2 });
  p.bar([-36, 58, 4], [-36, 20, 4], 1.6, 1.6, HOLZ, bark(543, 2), { group: 3 });
  p.slab([-36, 12, 4], [6, 9, 0.9], IRON, (t, w, up) => ((t.l += t.y < -6 ? 0.36 : 0), fe(t, w, up)), { group: 4, clip: (x, y) => Math.abs(x) < 3.4 + (9 - y) * 0.16 });
  p.path([[-18, 58, 4], [-18, 34, 4], [-17, 22, 4], [-24, 12, 4], [-29, 19, 4]], (t) => 1.7 - 1.1 * t ** 4, IRON, fe, { group: 5, step: 5 });
  p.path([[2, 56, 4], [0, 40, 4], [6, 22, 4], [16, 12, 4]], (t) => 2.6 - 2 * t, IRON, (t, w, up) => ((t.l += t.nx > 0.2 ? 0.2 : 0), fe(t, w, up)), { group: 6, step: 5 });
  p.bar([18, 58, 4], [18, 44, 4], 2, 2, HOLZ, bark(544, 2), { group: 7 });
  p.slab([18, 27, 4], [4.4, 17, 0.8], IRON, (t, w, up) => ((t.l += t.x < -2.6 ? 0.34 : 0), cloud(w[0] / 3, w[1] / 5, 0, 545) > 0.6 ? void (t.ramp = WUND) : fe(t, w, up)), { group: 8, clip: (x, y) => x < 4.4 - Math.max(0, -y - 8) * 0.9 });
  // an den letzten Nagel hat jemand ein Gesicht gehängt
  p.orb([36, 44, 4], [7, 11, 2.6], HAUT, (t, w) => {
    for (const s of pair) if (Math.hypot((t.x - s * 2.7) / 1.9, (t.y - 2) / 1.5) < 1) return VOID;
    if (Math.hypot(t.x / 2.2, (t.y + 5) / 2.8) < 1) return VOID;
    t.l += (cloud(w[0] / 2, w[1] / 4, 0, 546) - 0.5) * 0.4;
  }, { group: 9 });
  p.path([[30, 55, 4], [36, 61, 5], [42, 55, 4]], [0.9, 0.9], HAUT, undefined, { group: 10, step: 4 });
  return plate(p, 100, 70, { ay: 69, tilt: 0 });
}

/** Der Tisch des Abdeckers: halb ausgezogen liegt er da, daneben steht der Eimer */
function tisch(): Pix {
  const p = new Bildwerk();
  for (const x of [-46, 46]) for (const z of [-12, 12]) holz(p, [x, 0, z], [x, 27, z], 3.2, 551 + x + z);
  p.slab([0, 29, 0], [54, 2.6, 16], HOLZ, (t, w, up) => {
    if (cloud(w[0] / 9, w[2] / 6, 0, 552) > 0.56) t.ramp = WUND;
    if (zig(w[2] * 0.24) > 0.84) t.l -= 0.3;
    return bark(553, 5)(t, w, up);
  }, { group: 1 });
  mensch(p, { hip: [12, 38, 0], brust: [-14, 38, 0], kopf: [-32, 38, 2], el: [[-20, 34, 14], [-18, 38, -12]], ha: [[-6, 18, 20], [0, 34, -13]], kn: [[32, 42, 5], [32, 38, -6]], fu: [[50, 33, 9], [51, 34, -7]], blick: [-70, -50, 70] }, { ...NASSES, jacke: WUND, hose: TUCH, mund: 1 }, 561);
  const G = new Gebein(p, ALTBEIN, 1, 554, { much: 0.2, dirt: 0.6 });
  for (let i = 0; i < 5; i++) p.path([[-20 + i * 5.4, 39, 9], [-19 + i * 5.4, 47, 4], [-18 + i * 5.4, 46, -6]], [1.3, 1.1], ALTBEIN, G.B, { group: 570 + i, step: 3 });
  // die Haut hängt über die Kante
  lumpen(p, [-22, 33, 17], [14, 32, 17], 24, HAUT, 555, { flare: 0.9, belly: 2 });
  p.lathe(rot(0, 0, 0), [36, 0, 20], [0, 0, 0], [[0, 7], [15, 9.4]], HOLZ, { group: 5, tex: (t) => void (t.l += zig(Math.atan2(t.x, t.z) * 6) > 0.7 ? -0.3 : 0) });
  p.orb([36, 15, 20], [8.8, 2.6, 8.8], WUND, (s, w) => void (s.l += (cloud(w[0] / 2, w[2] / 2, 0, 556) - 0.3) * 0.7), { group: 6 });
  return plate(p, 100, 58, { tilt: 16, ay: 47, s: 0.8 });
}

/** Feuer unter und über den Kesseln: Tran, der verspritzt und brennt (leuchtet) */
function feuer(f: number): Pix {
  const p = new Pix(52, 60);
  for (let y = 0; y < 60; y++) for (let x = 0; x < 52; x++) {
    const X = (x - 25.5) / 20,
      h = (59 - y) / 58;
    const n = cloud(x / 6, y / 9 + f * 3.3, f * 1.7, 571) * 0.7 + cloud(x / 2.6, y / 4 + f * 5.1, f * 2.3, 572) * 0.35;
    const k = 1.12 - h * 1.15 - Math.abs(X) ** 1.7 * (0.55 + h * 1.5) + (n - 0.5) * 0.9;
    if (k > 0.32) p.set(x, y, FEUER[k > 0.95 ? 4 : k > 0.78 ? 3 : k > 0.6 ? 2 : k > 0.44 ? 1 : 0]);
  }
  return p;
}

// ---------------------------------------------------------------- Licht

/** Schiffslaterne, hängend: Eisenkäfig, Glas, Tranflamme */
function laterne(f: number): Pix {
  const p = new Bildwerk();
  const fe = iron(601, RUST, 0.5);
  chain(p, [0, 52, 0], [0, 36, 0], 1.3, IRON, fe);
  kaefig(p, [0, 10, 0], f, fe);
  return plate(p, 28, 52, { ay: 51, tilt: 2 });
}
function kaefig(p: Bildwerk, c: V3, f: number, fe: Skin): void {
  const q = (x: number, y: number, z = 0): V3 => add(c, [x, y, z]);
  p.lathe(rot(0, 0, 0), c, [0, 0, 0], [[17, 9.6], [22, 4], [25, 1.6]], IRON, { group: 602, tex: (t) => fe(t, [t.x, t.y, t.z], t.ny) });
  p.lathe(rot(0, 0, 0), c, [0, 0, 0], [[-3, 8.6], [0, 9.4]], IRON, { group: 603, tex: (t) => fe(t, [t.x, t.y, t.z], t.ny) });
  p.orb(q(0, 8.6), [7, 9, 7], FEUER, (t) => {
    const u = t.x + (f - 1) * 0.7,
      v = t.y + 3;
    const d = Math.hypot(u / 2.7, (v - 1) / (5.4 + f * 0.6));
    return FEUER[d < 0.55 ? 4 : d < 1 ? 3 : d < 1.6 ? 2 : 1];
  }, { group: 604 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3;
    p.bar(q(Math.sin(a) * 8.8, 0, Math.cos(a) * 8.8), q(Math.sin(a) * 8.8, 17, Math.cos(a) * 8.8), 0.95, 0.95, IRON, fe, { group: 605 });
  }
}
/** Elmsfeuer: ein Büschel kalter Flammen, das zischelt und nichts verbrennt */
function elm(f: number): Pix {
  const p = new Pix(24, 34);
  for (let i = 0; i < 7; i++) {
    const a = (i / 6 - 0.5) * 1.9 + Math.sin(f * 2.1 + i * 2.7) * 0.16,
      L = 16 + 13 * cloud(i * 3.1, f * 1.7, 0, 621);
    for (let s = 0; s < L * 1.6; s++) {
      const t = s / (L * 1.6),
        x = 12 + Math.sin(a) * L * t * 0.62 + Math.sin(t * 7 + i + f * 2) * 1.1 * t,
        y = 32 - Math.cos(a * 0.7) * L * t;
      const r = 1.7 * (1 - t) ** 0.7;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const d = Math.hypot(dx, dy);
        if (d > r + 0.5) continue;
        const k = clamp(Math.floor((1 - t) * 3.4 + (d < r * 0.5 ? 1.4 : 0)), 0, 4);
        const X = Math.round(x + dx),
          Y = Math.round(y + dy);
        if (X < 0 || Y < 0 || X > 23 || Y > 33) continue;
        // (heller deckt dunkler)
        const alt = p.has(X, Y) ? ELM.findIndex((c) => (c & 0xff) === p.d[(Y * p.w + X) * 4 + 2]) : -1;
        if (k > alt) p.set(X, Y, ELM[k]);
      }
    }
  }
  return p;
}
/** Laternenpfahl: Rückenwirbel auf eine Stange gesteckt, daran die Laterne, obenauf ein Schädel */
function pfahl(f: number): Pix {
  const p = new Bildwerk();
  const fe = iron(611, RUST, 0.5);
  holz(p, [0, 0, -3], [-3, 104, -3], 3.4, 612, HOLZ, 2.8);
  const G = new Gebein(p, ALTBEIN, 1.2, 613, { much: 0.5, dirt: 0.8 });
  for (let i = 0; i < 5; i++) {
    G.knob([-0.6 - i * 0.3, 40 + i * 9, -2], [6.2, 3, 5]);
    for (const s of pair) p.bar([-0.6, 40 + i * 9, -2], [s * 11 - 0.6, 42 + i * 9, -1], 1.6, 0.8, ALTBEIN, G.B, { group: 620 + i });
  }
  G.schaedel(rot(-12, 6, -6), [-3, 101, 1], 1.5, { jaw: 0.4, gaps: [2, 5] });
  p.path([[-2, 92, 0], [8, 98, 3], [18, 94, 4]], [1.7, 1.3], IRON, fe, { group: 614, step: 4 });
  chain(p, [18, 93, 4], [18, 84, 4], 1.2, IRON, fe);
  kaefig(p, [18, 59, 4], f, fe);
  fuss(p, 11, 4);
  return plate(p, 62, 130, { ax: 24, tilt: 3 });
}

// ---------------------------------------------------------------- Auf der Düne

/** Kreuze der Namenlosen: 0 = zwei Planken mit Ölzeug daran, 1 = zwei Ruder, 2 = Rippen, der Kopf obenauf */
function kreuz(kind: number): Pix {
  const p = new Bildwerk();
  if (kind === 0) {
    holz(p, [0, 0, 0], [3, 76, 0], 4, 701, TREIB, 3.4);
    holz(p, [-24, 50, 3], [28, 57, 3], 3.2, 702, TREIB, 2.8);
    for (let i = 0; i < 3; i++) p.path([[-3, 50 + i * 3, 5], [2, 54 + i * 2, 8], [7, 56 + i * 2, 4]], [1.2, 1.2], HANF, undefined, { group: 703 + i, step: 2 });
    lumpen(p, [-22, 50, 6], [26, 56, 6], 32, OEL, 706, { flare: 0.7, belly: 3 });
    // sein Südwester
    p.orb([3, 79, 1], [8, 6, 8], OEL, folds(3, 707, 0.2), { group: 708 });
    p.orb([2, 76, -1], [11, 1.8, 12], OEL, undefined, { group: 709 });
  } else if (kind === 1) {
    for (const s of pair) {
      p.bar([s * -17, 0, s], [s * 15, 70, s * 2], 2, 1.9, TREIB, bark(711 + s, 2), { group: 712 + s });
      p.slab([s * 19, 80, s * 2], [5, 14, 1.4], TREIB, bark(713 + s, 4), { group: 714 + s, m: rot(0, 0, s * -24), clip: (x, y) => Math.abs(x) < 5 - Math.max(0, -y - 6) * 0.4 });
    }
    for (let i = 0; i < 4; i++) p.path([[-5, 33 + i * 2, 3], [0, 35 + i * 2, 7], [5, 33 + i * 2, 3]], [1.2, 1.2], HANF, undefined, { group: 720 + i, step: 2 });
    p.orb([0, 24, 5], [8, 8, 3], TREIB, (t) => {
      // ein Brett mit Kerben: so viele Tage hat er gebraucht
      if (Math.abs(t.y) < 4 && zig(t.x * 1.1) > 0.4) return TREIB[0];
    }, { group: 725 });
  } else {
    const G = new Gebein(p, ALTBEIN, 1.3, 731, { much: 0.6, dirt: 0.8 });
    p.path([[-2, 0, 0], [1, 34, 0], [-1, 66, 0]], [4, 3], ALTBEIN, G.B, { group: 732, step: 5 });
    p.path([[-26, 40, 3], [0, 50, 5], [26, 41, 3]], [2.6, 2.6], ALTBEIN, G.B, { group: 733, step: 5 });
    for (let i = 0; i < 3; i++) p.path([[-4, 46 + i * 2, 5], [0, 48 + i * 2, 9], [4, 46 + i * 2, 5]], [1.2, 1.2], HANF, undefined, { group: 734 + i, step: 2 });
    G.schaedel(rot(10, 8, 8), [-1, 64, 0], 1.6, { jaw: 0.5, gaps: [1, 4] });
    strick(p, [20, 43, 4], [22, 22, 6], 0.9, 737);
    G.schaedel(rot(-20, 0, 170), [22, 22, 6], 1.1, { lose: true });
  }
  p.orb([0, 0, 6], [17, 5, 9], SAND, (t, w) => void (t.l += (cloud(w[0] / 3, w[1] / 2, w[2] / 3, 740) - 0.5) * 0.4), { group: 741, clip: (_x, y) => y > -1 });
  return plate(p, 66, kind === 1 ? 108 : 98, { tilt: 5, ay: kind === 1 ? 101 : 91 });
}

/** Die Totenglocke in ihrem Gestell aus Kieferknochen: der Klöppel ist ein Mann */
function glocke(): Pix {
  const p = new Bildwerk();
  const G = new Gebein(p, ALTBEIN, 1.4, 751, { much: 0.6, dirt: 0.7 });
  for (const s of pair) p.path([[s * 46, 0, 0], [s * 50, 50, 0], [s * 36, 108, 0], [s * 4, 134, 0]], [7.4, 4.4], ALTBEIN, G.B, { group: 1 + s, step: 7 });
  holz(p, [-36, 112, 3], [36, 112, 3], 4, 752);
  const cu = ramp('#07100e', '#122420', '#214038', '#356154', '#548877', '#82b09c');
  p.lathe(rot(0, 0, 5), [0, 60, 4], [0, 0, 0], [[0, 26], [5, 23.4], [16, 18], [30, 15], [40, 11], [45, 5]], cu, { group: 5, tex: (t) => {
    const y = t.y;
    if (y > 6 && y < 9) t.l += 0.2;
    if (y > 27 && y < 30) t.l += 0.2;
    if (y > 13 && y < 24 && zig(Math.atan2(t.x, t.z) * 5) > 0.3 && zig(y * 0.7) > -0.3) t.l -= 0.24;
    t.l += (cloud(t.x / 5, t.y / 7, t.z / 5, 753) - 0.5) * 0.5;
  } });
  for (const x of [-8, 8]) p.bar([x, 104, 4], [x, 114, 4], 2.2, 2.2, IRON, iron(754, RUST), { group: 6 });
  // er hängt kopfüber heraus
  mensch(p, { hip: [-2, 62, 4], brust: [-3, 40, 5], kopf: [-4, 24, 7], el: [[8, 28, 7], [-16, 29, 7]], ha: [[10, 11, 9], [-15, 10, 9]], kn: [[1, 72, 4], [-5, 72, 4]], fu: [[0, 80, 4], [-4, 80, 4]], blick: [10, 6, 178] }, { ...NASSES, jacke: TUCH, haar: TANG }, 761);
  fuss(p, 52, 11, SAND, 4);
  return plate(p, 110, 124, { tilt: 3, s: 0.86 });
}

/** Dünengras: hart, grau, vom Wind gelegt */
function gras(kind: number): Pix {
  const p = new Pix(52, 40);
  const R = ramp('#0e120e', '#1f261c', '#353d2b', '#52573c', '#767552');
  const rng = mulberry32(801 + kind);
  const n = [30, 22, 14][kind];
  for (let i = 0; i < n; i++) {
    const x = 26 + (rng() - 0.5) * (22 - kind * 4),
      h = 14 + rng() * (22 - kind * 5);
    stalk(p, x, 39, 7 + (x - 26) * 0.7 + (rng() - 0.3) * 13, -h, 4 + rng() * 4, 2, 1, R, 1 + rng(), 2.4 + rng() * 1.6);
  }
  return p;
}

/** Treibholzbäume: die Wurzeln mit an Land gespült, die Äste silbern. 1 = daran hängen Seile und Schädel, 2 = klein, vom Wind gebeugt */
function baum(kind: number): Pix {
  const p = new Bildwerk();
  const o = [
    { seed: 811, R: TREIB, wide: 58, high: 158, trunk: 46, r: 9.4, lean: 0.24, depth: 5, gnarl: 1.1, fork: 3, root: 1.5, hole: { y: 34, r: 5, dark: VOID } },
    { seed: 823, R: TREIB, wide: 66, high: 140, trunk: 40, r: 10.4, lean: -0.2, depth: 5, gnarl: 1.2, fork: 3, root: 1.4 },
    { seed: 837, R: TREIB, wide: 44, high: 92, trunk: 24, r: 6, lean: 0.5, depth: 4, gnarl: 1.2, fork: 3, root: 1.7 },
  ][kind];
  const T = geaest(p, o);
  if (kind === 1) {
    const G = new Gebein(p, ALTBEIN, 1, 824, { much: 0.4, dirt: 0.8 });
    const tief = T.filter((t) => t[1] > 62 && t[1] < 122 && Math.abs(t[0]) > 14).slice(0, 5);
    tief.forEach((t, i) => {
      const y = t[1] - 22 - (i % 3) * 9;
      strick(p, t, [t[0], y, t[2]], 0.9, 830 + i);
      if (i % 2) G.schaedel(rot(i * 40, 0, 10), [t[0], y - 15, t[2]], 1.2, { lose: true, gaps: [i] });
      else for (const k of [0, 1, 2]) G.shaft([t[0] - 3 + k * 3, y, t[2]], [t[0] - 5 + k * 5, y - 15, t[2] + 2], 0.7);
    });
  }
  fuss(p, 26 * (o.r / 9) , 8);
  return plate(p, o.wide * 2 + 12, o.high + 16, { tilt: 4, ay: o.high + 9 });
}

// ---------------------------------------------------------------- Aus dem Wasser

/** Tang: ein Busch aus Bändern über einem Stein, die Blasen glänzen */
function tang(kind: number): Pix {
  const p = new Bildwerk();
  const rng = mulberry32(851 + kind);
  p.orb([0, 6, -2], [15, 11, 11], SAND, pocken(852, 0.5), { group: 1 });
  for (let i = 0; i < 24; i++) {
    const a = rng() * TAU,
      r = 16 + rng() * 14;
    const top: V3 = [Math.sin(a) * 6, 15 + rng() * 3, Math.cos(a) * 6];
    const end: V3 = [Math.sin(a) * r, 1, Math.cos(a) * r * 0.7 + 4];
    p.path([top, add(mix(top, end, 0.5), [rng() * 6 - 3, 6 + (kind ? 6 : 0), 0]), end], [2, 1.2], TANG, (s, w) => void (s.l += (i % 3) * 0.09 + (zig((w[0] + w[1]) * 0.4) > 0.7 ? 0.2 : 0)), { group: 10 + i, step: 5 });
    if (i % 3 === 0) p.orb(add(mix(top, end, 0.6), [0, 6, 2]), [2, 2.4, 2], TANG, (s) => void (s.l += 0.24), { group: 50 + i });
  }
  return plate(p, 68, 36, { tilt: 14, ay: 28 });
}

/** Seeanemonen um einen Schädel: ihr Schein ist das Einzige, was in den Tümpeln lebt (leuchtet) */
function anemone(f: number): Pix {
  const p = new Bildwerk();
  const G = new Gebein(p, ALTBEIN, 1, 861, { much: 0.4, dirt: 1 });
  G.schaedel(rot(24, 14, 14), [2, 2, 0], 1.7, { lose: true, gaps: [2], hole: [-1, 9.4, 3, 2] });
  for (const [x, z, h, n, s] of [[-15, 4, 9, 9, 1], [16, 6, 12, 10, 2], [6, 12, 6, 8, 3], [-6, 13, 5, 7, 4], [-2, -3, 23, 8, 5]]) {
    p.bar([x, 0, z], [x, h, z], 3.4, 4.2, TANG, folds(4, s, 0.2), { group: s * 100 });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + s,
        w = Math.sin(f * 2.1 + i * 1.3 + s) * 1.6;
      p.path([[x + Math.sin(a) * 2.4, h, z + Math.cos(a) * 2.4], [x + Math.sin(a) * 5 + w * 0.5, h + 5, z + Math.cos(a) * 4], [x + Math.sin(a) * 7.4 + w, h + 7, z + Math.cos(a) * 6]], [1.3, 1], LICHT, (t) => LICHT[t.t > 0.6 || i % 3 === 0 ? 2 : 1], { group: s * 100 + 1 + i, step: 3 });
    }
    p.orb([x, h + 1, z], [2.6, 1.6, 2.6], LICHT, () => LICHT[3], { group: s * 100 + 50 });
  }
  return plate(p, 54, 46, { tilt: 14, ay: 38 });
}

/** Krabben auf dem, was von einem übrig ist */
function krabben(f: number): Pix {
  const p = new Bildwerk();
  const G = new Gebein(p, ALTBEIN, 1.1, 871, { much: 0.4, dirt: 0.8 });
  p.orb([0, 3, 0], [24, 8, 13], TUCH, folds(4, 872, 0.2), { group: 1 });
  for (let i = 0; i < 5; i++) p.path([[-12 + i * 5.6, 4, 12], [-13 + i * 5.8, 14, 6], [-10 + i * 5.4, 12, -4]], [1.5, 1.2], ALTBEIN, G.B, { group: 10 + i, step: 4 });
  G.schaedel(rot(-50, -10, 50), [-25, 4, 6], 1.4, { jaw: 0.8, gaps: [3] });
  const S = ramp('#0f1210', '#28332d', '#4a5f50', '#7b947a', '#b7c7a2');
  for (const [x, y, z, s] of [[-5, 17, 7, 0], [15, 14, 8, 1], [27, 4, 14, 2]]) {
    const d = Math.sin(f * 3.1 + s * 2) * 1;
    p.orb([x + d, y, z], [6.4, 3.8, 4.8], S, (t, w) => void (t.l += (cloud(w[0] / 2, w[1], w[2] / 2, 873 + s) - 0.5) * 0.3), { group: 20 + s });
    for (const q of pair) {
      for (let i = 0; i < 3; i++) p.path([[x + d + q * 4, y, z - 2 + i * 2], [x + q * 8, y + 2 + (f + i) % 2, z - 2 + i * 2.4], [x + q * 10.4, y - 3, z - 2 + i * 3]], [1.3, 1], S, undefined, { group: 30 + s * 10 + i, step: 2 });
      p.path([[x + d + q * 3, y, z + 3], [x + q * 6, y + 2, z + 6], [x + q * 4, y + 3 + d, z + 8]], [1.5, 2.3], S, (t) => void (t.l += 0.16), { group: 38 + s * 10 + (q > 0 ? 500 : 0), step: 2 });
      p.orb([x + d + q * 1.6, y + 3, z + 3], [0.8, 1.2, 0.8], DARK, black, { group: 39 + s * 10 });
    }
  }
  fuss(p, 34, 8, SAND, 14);
  return plate(p, 84, 42, { tilt: 16, ay: 32 });
}

/** Das Netz, zwischen Pfählen zum Trocknen aufgehängt. Es war kein guter Fang */
function netz(): Pix {
  const p = new Bildwerk();
  for (const [x, h] of [[-62, 96], [0, 104], [62, 92]]) holz(p, [x, 0, -4], [x + 3, h, -4], 3.6, 881 + x, HOLZ, 3);
  const top = (x: number): number => 90 - 9 * Math.sin((Math.abs(x) / 62) * Math.PI) + (x === 0 ? 4 : 0);
  mensch(p, { hip: [-32, 34, 0], brust: [-30, 58, 1], kopf: [-25, 73, 5], el: [[-14, 64, 5], [-46, 56, 4]], ha: [[-6, 78, 6], [-52, 72, 6]], kn: [[-24, 18, 6], [-40, 20, 5]], fu: [[-18, 6, 4], [-46, 4, 4]], blick: [-20, 14, -20] }, { ...NASSES, mund: 1, haar: TANG }, 891);
  const G = new Gebein(p, ALTBEIN, 0.94, 892, { much: 0.5, dirt: 0.8 });
  G.ganz({ hip: [36, 30, 1], hr: [10, 0, 20], cr: [8, 0, 20], nr: [20, 20, 30], fl: [48, 8, 5], fr: [24, 14, 5], tl: [30, 60, 0], tr: [-20, 60, 0], hl: [50, 60, 4], hd: [14, 50, 5], el: [1, 0.4, 0.4], er: [-1, 0.2, 0.4] }, { head: 1.4, jaw: 0.8, curl: 0.8, gone: [3] });
  const back = plate(p, 122, 98, { tilt: 3, s: 0.86 });
  // die Maschen, davor
  const o = new Bildwerk();
  const at = (u: number, v: number): V3 => {
    const x = -62 + u * 124;
    return [x + 2, top(x) * (1 - v) + 3 * v, 7 + 8 * Math.sin(v * Math.PI) + 3 * Math.sin(u * 9)];
  };
  const N = 10,
    M = 6;
  for (let i = 0; i <= N + M; i++) for (const s of [1, -1]) {
    const pts: V3[] = [];
    for (let j = 0; j <= M; j++) {
      const u = s > 0 ? (i - j) / N : (i - M + j) / N;
      if (u >= 0 && u <= 1) pts.push(at(u, j / M));
    }
    for (let j = 1; j < pts.length; j++) if (cloud(i * 0.9, j * 0.9, s, 893) < 0.72) o.bar(pts[j - 1], pts[j], 0.9, 0.9, HANF, undefined, { group: 1 });
  }
  o.path(Array.from({ length: 9 }, (_, i) => at(i / 8, 0)), [1.3, 1.3], HANF, (t, w) => void (t.l += zig(w[0] * 0.8) * 0.2), { group: 2, step: 4 });
  for (let i = 0; i < 8; i++) o.orb(at((i + 0.5) / 8, 0), [2.6, 2.4, 2.4], TREIB, undefined, { group: 3 });
  back.blit(plate(o, 122, 98, { tilt: 3, s: 0.86 }), 0, 0);
  return back;
}

/** Ein Fetzen Segel an seiner Rah: drei Bilder, in denen der Wind ihn dreht (hängt von oben) */
function segel(f: number): Pix {
  const p = new Bildwerk();
  const H = 116;
  p.bar([-42, H - 4, 0], [42, H - 2, 0], 2.6, 2.2, HOLZ, bark(901, 3), { group: 1 });
  const n = 8,
    m = 9;
  const at = (i: number, j: number): V3 => {
    const u = i / m,
      v = j / n;
    const b = Math.sin(v * 2.4 + u * 1.4 + f * 1.1) * 9 * v + Math.sin(u * 6 + f * 2.1) * 3 * v;
    return [-38 + u * 76 + Math.sin(v * 3 + f) * 4 * v, H - 5 - v * 92 + Math.sin(u * Math.PI) * -6, b];
  };
  const ab = (u: number, v: number): boolean => {
    const saum = 0.98 - 0.36 * cloud(u * 5, 3, 0, 902) - 0.2 * Math.max(0, zig(u * 4.4 + 0.4));
    if (v > saum) return true;
    return Math.hypot((u - 0.3) * 1.3, v - 0.42) < 0.1 + 0.03 * zig(Math.atan2(v - 0.42, u - 0.3) * 3) || Math.hypot((u - 0.72) * 1.3, v - 0.6) < 0.075;
  };
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) p.cloth(at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1), SEGEL, {
    group: 10,
    clip: (x, y) => !ab((i + y) / m, (j + x) / n),
    tex: (t) => {
      const u = (i + t.y) / m,
        v = (j + t.x) / n;
      t.l = 0.5 + 0.26 * Math.sin(u * 14 + v * 3 + f * 0.7) - v * 0.1 + (cloud(u * 9, v * 7, 0, 903) - 0.5) * 0.3;
      if (Math.abs(((u * 4) % 1) - 0.5) < 0.03) t.l -= 0.24;
      if (cloud(u * 5, v * 5, 0, 904) > 0.7) t.l -= 0.2;
    },
  });
  for (let i = 0; i < 6; i++) p.path([[-34 + i * 14, H, 1], [-34 + i * 14, H - 5, 4], [-34 + i * 14, H - 8, 1]], [1.2, 1.2], HANF, undefined, { group: 30 + i, step: 2 });
  return plate(p, 96, H + 2, { ay: H + 1, tilt: 0 });
}

/** Walwirbel als Hocker, Schemel, Altar: darauf ein Schädel mit einer Trankerze */
function wirbel(): Pix {
  const p = new Bildwerk();
  const G = new Gebein(p, ALTBEIN, 1, 911, { much: 0.7, dirt: 0.7 });
  p.lathe(rot(0, 0, 0), [0, 0, 0], [0, 0, 0], [[0, 21], [4, 19], [12, 16], [20, 19], [25, 21]], ALTBEIN, { group: 1, tex: (t) => G.B(t, [t.x, t.y, t.z], t.ny) });
  p.orb([0, 25, 0], [20.6, 1.8, 18], ALTBEIN, (t, w) => (cloud(w[0] / 1.7, w[2] / 1.7, 0, 912) > 0.68 ? ALTBEIN[0] : void (t.l += 0.06)), { group: 2 });
  for (const s of pair) p.path([[s * 17, 13, -2], [s * 30, 15, -3], [s * 41, 11, -1]], [4.6, 2.4], ALTBEIN, G.B, { group: 3 + s, step: 5 });
  G.schaedel(rot(-14, 6, 4), [1, 24, 3], 1.7, { lose: true, gaps: [3] });
  p.orb([1, 45, 1], [4.2, 3, 4.2], FETT, undefined, { group: 5 });
  for (const [x, L] of [[-2, 9], [3, 13], [5, 6]]) p.path([[x, 45, 4], [x * 1.3, 40, 8], [x * 1.4, 45 - L, 9]], [1.5, 1], FETT, undefined, { group: 6, step: 3 });
  fuss(p, 30, 7);
  return plate(p, 92, 56, { tilt: 12, ay: 48 });
}

/** Ein Haufen Speck auf den Planken, der Spaten steckt noch */
function speck(): Pix {
  const p = new Bildwerk();
  const rng = mulberry32(921);
  for (let i = 0; i < 13; i++) {
    const x = (rng() - 0.5) * 56 * (1 - i / 22),
      y = 3 + (i > 7 ? 8 : 0) + (i > 11 ? 6 : 0),
      z = (rng() - 0.5) * 18;
    p.slab([x, y, z], [8 + rng() * 6, 4, 6 + rng() * 3], FETT, (s, w) => {
      if (s.ny > 0.5 && i % 3) {
        s.ramp = SPECK;
        s.l += (cloud(w[0] / 4, w[2] / 4, 0, 922) - 0.5) * 0.3;
        return;
      }
      s.l += (cloud(w[0] / 5, w[1] / 1.6, w[2] / 5, 923) - 0.5) * 0.4;
    }, { group: 10 + i, m: rot(rng() * 80 - 40, rng() * 16 - 8, rng() * 20 - 10) });
  }
  p.bar([12, 12, 3], [32, 82, -6], 1.8, 1.7, HOLZ, bark(924, 2), { group: 40 });
  p.slab([10, 9, 4], [5.4, 7, 0.9], IRON, iron(925, RUST), { group: 41, m: rot(0, 0, -16) });
  // eine Hand schaut heraus: nicht alles hier war Wal
  const G = new Gebein(p, HAUT, 1.2, 926, { much: 0 });
  G.shaft([-22, 8, 8], [-31, 16, 14], 1.7);
  G.hand(rot(-20, -20, 40), [-32, 17, 15], 1, 0.4, 1.2);
  return plate(p, 88, 96, { ax: 42, tilt: 14, ay: 84 });
}

const reihe = (name: string, n: number, make: (k: number) => Pix): Deko => Object.fromEntries(Array.from({ length: n }, (_, k) => [name + k, () => make(k)]));

export const walstattDeko: Deko = {
  ...reihe('wgalgen', 2, galgen),
  ...reihe('wleiche', 4, leiche),
  ...reihe('wsalz', 3, saeule),
  ...reihe('wpranger', 3, pranger),
  wanker: anker,
  ...reihe('wharpune', 2, harpune),
  ...reihe('wfass', 2, fass),
  wgalion: galion,
  ...reihe('wboot', 2, boot),
  wsteuer: steuer,
  wtruhe: truhe,
  ...reihe('whaken', 3, haken),
  wmesser: messer,
  wtisch: tisch,
  ...reihe('wfeuer', 3, feuer),
  ...reihe('wlaterne', 3, laterne),
  ...reihe('welm', 3, elm),
  ...reihe('wpfahl', 3, pfahl),
  ...reihe('wkreuz', 3, kreuz),
  wglocke: glocke,
  ...reihe('wgras', 3, gras),
  ...reihe('wbaum', 3, baum),
  ...reihe('wtang', 2, tang),
  ...reihe('wanemone', 3, anemone),
  ...reihe('wkrabbe', 2, krabben),
  wnetz: netz,
  ...reihe('wsegel', 3, segel),
  wwirbel: wirbel,
  wspeck: speck,
};
