// Was in den Grüften wächst: Moos in Polstern, Ranken, die kaum noch Laub tragen, bleiche Wurzeln, die durch die Gewölbe brechen. Nichts davon
// hat je die Sonne gesehen – die Farben sind kalt und stumpf, kein Gartengrün. Alles liegt flach auf Wand (kt_moos, kt_ranke, kt_wurzel) oder
// Boden (kt_polster, kt_kriech) und ist in natürlicher Größe gezeichnet, 64 Bildpunkte je Schritt.
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { ivy } from './kloster';
import { cloud, leaf, TAU, type Deko } from './werkzeug';

const OUT = hex('#070a0a');
const MOOS = ramp('#111f18', '#1e3528', '#2f4f3a', '#466b4a', '#64895c', '#87a873', '#aec28d');
const LAUB = ramp('#13211b', '#22392a', '#365239', '#50704a', '#73905d', '#a0b17e');
const WELK = ramp('#15100c', '#2a2018', '#443423', '#604a30', '#806845', '#a48c62');
const HOLZ = ramp('#14100e', '#28201b', '#40342a', '#5c4b3c', '#7a6751', '#9c8669');
const BLEICH = ramp('#14110f', '#2a2521', '#453d34', '#675c4c', '#8f816a', '#b6a88c');
/** Sporen: ein Hauch kaltes Licht */
const SPORE = [emi('#1c6f66'), emi('#4fd0b4'), emi('#c6fff0')];

type Zug = [x: number, y: number, a: number];

/** Ein Moospolster: ein buckliger Fleck, oben hell, unten im eigenen Schatten, am Rand ausgefranst */
function kissen(p: Pix, cx: number, cy: number, r: number, k: number, seed: number, wand: boolean): void {
  for (let y = Math.floor(cy - r * 1.3); y <= cy + r * 1.3; y++) for (let x = Math.floor(cx - r * 1.3); x <= cx + r * 1.3; x++) {
    const dx = (x + 0.5 - cx) / r,
      dy = ((y + 0.5 - cy) / r) * (wand ? 1.12 : 1);
    const d = Math.hypot(dx, dy) + (cloud(x / 2.6, y / 2.6, seed, 71) - 0.5) * 0.5;
    if (d > 1) continue;
    const h = Math.sqrt(1 - Math.min(1, d * d));
    const licht = wand ? -dy * 1.5 - dx * 0.5 : (-dx - dy) * 0.5;
    // feine Triebe: schräge Büschel statt einzelner Punkte
    const trieb = cloud((x + y * 0.5) / 1.5, (y - x * 0.4) / 2.6, seed, 72);
    p.set(x, y, MOOS[clamp(Math.round(k + licht + h * 1.1 + (trieb > 0.66 ? 1 : trieb < 0.3 ? -1 : 0)), 0, 6)]);
  }
}

/** Wie dicht es hier wächst (0..1): große Flecken, darin Lücken, am Rand einzelne Büschel; qx, qy = so weit ziehen sie sich */
const wuchs = (x: number, y: number, qx: number, qy: number, seed: number): number => {
  const u = x / qx + cloud(x / 9, y / 9, seed, 73) * 1.1,
    v = y / qy + cloud(x / 9 + 7, y / 9, seed, 74) * 1.1;
  return cloud(u, v, seed, 75) * 0.5 + cloud(u * 2.9, v * 2.9, seed, 76) * 0.3 + cloud(x / 1.7, y / 2, seed, 78) * 0.2;
};
/** Ein Überzug aus Moos: wo `f` über null liegt, steht es – je höher, desto dicker und heller; zwischen den Büscheln bleibt der Stein zu sehen */
function ueberzug(p: Pix, f: (x: number, y: number) => number, seed: number, wand: boolean): void {
  for (let y = 1; y < p.h - (wand ? 0 : 1); y++) for (let x = 1; x < p.w - 1; x++) {
    const d = f(x, y);
    if (d <= 0) continue;
    // das Licht kommt von oben (am Boden: von links oben): Wo es dorthin dünner wird, ist ein Rand, der es fängt
    const kante = clamp((d - (wand ? f(x - 0.6, y - 1.6) : f(x - 1.2, y - 1.2))) * 9, -1.3, 1.7);
    const trieb = cloud((x + y * 0.6) / 1.4, (y - x * 0.4) / 2.4, seed, 72);
    p.set(x, y, MOOS[clamp(Math.round(1.1 + Math.min(1.3, d * 7) + kante + (trieb > 0.64 ? 1 : trieb < 0.34 ? -1 : 0)), 0, 6)]);
  }
  // ein Hauch Schatten darunter, damit es aufliegt statt aufgemalt zu sein
  for (let y = p.h - 2; y > 0; y--) for (let x = p.w - 2; x > 0; x--) if (p.has(x, y) && !p.has(x, y + 1) && cloud(x / 2, y / 2, seed, 79) > 0.35) p.set(x, y + 1, OUT);
}

/** Moos an der Wand: es kriecht vom Fuß herauf, in Zungen dort, wo das Wasser herabläuft; `sporen` glimmen darin */
function moos(seed: number, W: number, H: number, sporen = false): Pix {
  const p = new Pix(W, H);
  const rng = mulberry32(seed * 131 + 9);
  const dichte = (x: number, y: number): number => {
    const u = Math.abs((x / W) * 2 - 1);
    // so hoch reicht es in dieser Spalte
    const zunge = 0.2 + 0.95 * cloud(x / 13, seed * 3.3, 0, 80) ** 1.5 * (1 - u ** 3);
    const t = Math.max(0, 1 - y / H) / zunge;
    return wuchs(x, y, 15, 24, seed) - 0.4 - 0.19 * t ** 1.6 - 0.3 * u ** 5;
  };
  ueberzug(p, dichte, seed, true);
  // ---- am Fuß steht es in Polstern
  for (let k = 0; k < W / 11; k++) {
    const x = W * (0.12 + 0.76 * rng()),
      r = 3 + rng() * 3.4;
    kissen(p, x, H - r * (0.3 + rng() * 0.7), r, 1.6 + rng(), seed * 100 + k, true);
  }
  if (sporen) for (let k = 0; k < 260; k++) {
    const x = Math.floor(6 + rng() * (W - 12)),
      y = Math.floor(8 + rng() * (H - 12));
    if (dichte(x, y) < 0.06 || rng() > 0.16) continue;
    // winzige Hüte auf Fäden
    const n = 3 + Math.floor(rng() * 3);
    for (let j = 1; j < n; j++) p.set(x, y - j, BLEICH[3]);
    p.set(x - 1, y - n, SPORE[0]);
    p.set(x, y - n, SPORE[rng() < 0.4 ? 2 : 1]);
    p.set(x + 1, y - n, SPORE[0]);
  }
  return p;
}

/** Ein Ast: windet sich in Richtung a voran und verzweigt sich; gibt zurück, wo Laub ansetzen kann */
function ast(p: Pix, rng: () => number, x: number, y: number, a: number, L: number, r: number, R: Col[], zieht: (x: number, y: number, a: number) => number, tiefe: number, laub: Zug[]): void {
  const ph = rng() * TAU,
    n = Math.ceil(L);
  let nah = 8 + rng() * 10;
  for (let i = 0; i < n; i++) {
    const t = i / n,
      w = Math.max(1, r * (1 - t * 0.75));
    a += Math.sin(i * 0.11 + ph) * 0.05 + (rng() - 0.5) * 0.16 + zieht(x, y, a);
    x += Math.cos(a);
    y += Math.sin(a);
    if (x < 3 || y < 3 || x > p.w - 4 || y > p.h - 1) return;
    // rund: die Seite zum Licht hell, die andere dunkel
    const qx = -Math.sin(a),
      qy = Math.cos(a),
      s = qx * -0.5 + qy * -0.62 > 0 ? 1 : -1;
    for (let j = -w / 2; j <= w / 2; j += 0.5) p.set(x + qx * j, y + qy * j, R[clamp(Math.round(2.3 + (w > 1.2 ? (j * s * 3.2) / w : 0.3) + (cloud(i / 5, ph * 9, 0, 77) - 0.5) * 1.6), 0, 5)]);
    if (--nah < 0) {
      nah = 7 + rng() * 8;
      const seite = rng() < 0.5 ? -1 : 1;
      laub.push([x, y, a + seite * (0.8 + rng() * 0.6)]);
      if (tiefe > 0 && i > 8 && rng() < 0.42) ast(p, rng, x, y, a + seite * (0.5 + rng() * 0.5), (L - i) * (0.5 + rng() * 0.3), w * 0.72, R, zieht, tiefe - 1, laub);
    }
  }
  laub.push([x, y, a]);
}
/** Laub an den Ranken: das meiste ist abgefallen, manches welk, wenige Triebe leben */
function belaubt(p: Pix, rng: () => number, laub: Zug[], dicht: number): void {
  for (const [x, y, a] of laub) {
    if (rng() > dicht) continue;
    const welk = rng() < 0.3;
    if (x < 7 || y < 7 || x > p.w - 8 || y > p.h - 8) continue;
    if (welk) leaf(p, x, y, a + 0.4, 5 + rng() * 2, 1.5, WELK, 1.6 + rng(), { curl: 1.1 });
    else ivy(p, x + Math.cos(a) * 2, y + Math.sin(a) * 2, a, 2.5 + rng() * 1.5, 1.7 + rng() * 1.2, LAUB);
  }
}

/** Ranke, die vom Boden die Wand hinaufkriecht: unten armdick und kahl, oben fein, mit wenig Laub */
function ranke(seed: number, W: number, H: number): Pix {
  const p = new Pix(W, H);
  const rng = mulberry32(seed * 977 + 3);
  const laub: Zug[] = [];
  const hinauf = (x: number, _y: number, a: number): number => Math.sin(-Math.PI / 2 - a) * 0.035 + (x < W * 0.16 ? 1 : x > W * 0.84 ? -1 : 0) * 0.06 * -Math.sin(a);
  for (const [u, L, r] of [[0.32, 0.72, 2.6], [0.7, 0.62, 2.4], [0.5, 1.12, 4]]) ast(p, rng, W * (u + (rng() - 0.5) * 0.1), H - 1, -Math.PI / 2 + (rng() - 0.5) * 0.7, H * L, r, HOLZ, hinauf, 2, laub);
  belaubt(p, rng, laub, 0.62);
  p.outline(OUT);
  return p;
}

/** Wurzeln, die durch das Gewölbe gebrochen sind und an der Wand herabhängen: bleich, behaart, am Ansatz Moos */
function wurzel(seed: number, W: number, H: number): Pix {
  const p = new Pix(W, H);
  const rng = mulberry32(seed * 719 + 5);
  const hinab = (_x: number, _y: number, a: number): number => Math.sin(Math.PI / 2 - a) * 0.05;
  const n = Math.round(W / 11);
  for (let lay = 0; lay < 2; lay++) for (let k = 0; k < n; k++) {
    const u = (k + 0.2 + rng() * 0.6) / n,
      mitte = 1 - Math.abs(u * 2 - 1) ** 1.6;
    const haar: Zug[] = [];
    ast(p, rng, 5 + u * (W - 10), 3.5, Math.PI / 2 + (rng() - 0.5) * 0.9, H * (0.26 + 0.66 * mitte * (0.3 + 0.7 * rng())), lay ? 1.3 + mitte * 2.1 : 1.2, lay ? BLEICH : HOLZ, hinab, lay ? 2 : 1, haar);
    for (const [x, y] of haar) if (rng() < 0.8) for (let i = 0, l = 3 + rng() * 9; i < l && y + i < H - 2; i++) p.set(x + Math.sin(i * 0.5 + y) * 0.8, y + i, BLEICH[i > l / 2 ? 1 : 2]);
  }
  for (let x = 6; x < W - 6; x += 3 + rng() * 5) if (cloud(x / 15, 0, seed, 81) > 0.45) kissen(p, x, 1 + rng() * 2.5, 2 + rng() * 3.4, 1.8, seed * 50 + x, true);
  p.outline(OUT);
  return p;
}

/** Moos am Boden, von oben gesehen: an der Wand (Oberkante) am dichtesten, zum Raum hin löst es sich auf */
function polster(seed: number, N: number): Pix {
  const p = new Pix(N, N);
  const dichte = (x: number, y: number): number => {
    const u = Math.abs((x / N) * 2 - 1),
      t = Math.max(0, y / N);
    return wuchs(x, y, 19, 17, seed + 20) - 0.4 - 0.22 * t ** 1.5 - 0.3 * u ** 4;
  };
  ueberzug(p, dichte, seed, false);
  return p;
}

/** Ranken am Boden: sie kommen unter der Wand hervor (Oberkante) und tasten sich ins Freie */
function kriech(seed: number, N: number): Pix {
  const p = new Pix(N, N);
  const rng = mulberry32(seed * 401 + 7);
  const laub: Zug[] = [];
  const frei = (x: number, _y: number, _a: number): number => (x < N * 0.14 ? -1 : x > N * 0.86 ? 1 : 0) * 0.05;
  for (const [u, L, r] of [[0.28, 0.66, 2.2], [0.74, 0.58, 2], [0.5, 1.02, 3]]) ast(p, rng, N * u, 3.2, Math.PI / 2 + (rng() - 0.5) * 1.1, N * L, r, HOLZ, frei, 2, laub);
  belaubt(p, rng, laub, 0.66);
  p.outline(OUT);
  return p;
}

export const gruftGruen: Deko = {
  kt_moos0: () => moos(1, 96, 96),
  kt_moos1: () => moos(2, 120, 84),
  kt_moos2: () => moos(3, 76, 116),
  kt_sporen0: () => moos(4, 96, 96, true),
  kt_sporen1: () => moos(6, 112, 80, true),
  kt_ranke0: () => ranke(1, 104, 136),
  kt_ranke1: () => ranke(2, 88, 160),
  kt_wurzel0: () => wurzel(1, 96, 124),
  kt_wurzel1: () => wurzel(2, 116, 100),
  kt_polster0: () => polster(1, 96),
  kt_polster1: () => polster(2, 112),
  kt_kriech0: () => kriech(1, 120),
  kt_kriech1: () => kriech(2, 104),
};
