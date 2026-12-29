// Kacheln der Totenuhr: ein Dom, der die Zeit in Menschenleben misst, aus mitternachtsblauem Schiefer, Messing und altem Blut.
// Jeder der vier Haupträume tut es auf seine Weise (Zifferblatt, Pendel, Planetenlauf, Schattenstab), und jeder hat sein
// Zeichen; dieselben vier stehen an der großen Uhr (art/totenuhr.ts) und sagen dort, wo der Kristall gerade liegt.
//
// Was zusammengehört:
//   TU_RING + n    das Zifferblatt im Pflaster des Hofs, 12 × 12 Zellen groß – gezeichnet sind nur die, durch die sein Ring läuft
//   TU_GOSSE + n   die Blutrinnen vom Altar dorthin; jede liegt auf der Kante zwischen zwei Zellen
//   TU_WET + n     Pfützen: jedes Bit eine Ecke, an der Wasser steht (1 = Nordwest, 2 = Nordost, 4 = Südwest, 8 = Südost)
//   TU_LICHT + n   Lanzettfenster über zwei Kacheln: 0/1 oben und unten mit Licht dahinter, 2/3 dunkel
//   TU_ALT + 5n    die vier Altäre: Seite, dann 2 × 2 Kacheln Deckplatte
import { Pix, ramp, emi, hex, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { BLUT, HAUT, LUMPEN, SCHWARZ, bleed, claw, eye, face, fingers, grasp, handprint, leib, limp, pool, rauh, run } from '../graus';
import { drawSkull } from '../schaedel';
import { BONE, IRON, WOOD, arch, bricks, cobble, inArch, mul, shine, slabs, tileNoise } from './common';
import { POLISHED, T, TILE, WET } from './ids';

/** Blauer Schiefer: Mauern, Pflaster, Stufen */
export const NACHT = ramp('#080c18', '#121a31', '#1f2b4a', '#314367', '#4c618a', '#7890b6');
/** ... derselbe im Schatten: Sockel, Grüfte, Sturzsteine */
const TIEF = ramp('#05070f', '#0b1020', '#141c33', '#202b49', '#334263', '#50658c');
/** Messing und Blattgold */
export const GOLD = ramp('#1c1006', '#40290b', '#735016', '#ab7c28', '#dcab48', '#ffe39a');
/** Bronze der Räder */
export const BRONZE = ramp('#120a08', '#291710', '#4a2c1b', '#754a2a', '#a8733d', '#d9a565');
/** Schwarzblauer Marmor */
const MARMOR = ramp('#050817', '#0a1027', '#111b3b', '#1c2c55', '#33497a', '#7f97c4');
/** Welkes Laub */
export const LAUB = ramp('#2a1408', '#58300d', '#8c5514', '#c48422', '#ecb440', '#ffe07a');
/** Ziegel des Pendelhauses, rußig */
const ZIEGEL = ramp('#0c0a12', '#1c1620', '#30232c', '#4a343a', '#6a4b4a', '#8f6a5f');
const SAND = ramp('#17120d', '#2f2519', '#4c3c27', '#6d5637', '#94784b', '#bea067');
const ELFENBEIN = ramp('#3a3326', '#7a6d50', '#b8a97f', '#e6dab2', '#fff8dc');
const FLAMME = ['#c9681a', '#ffb347', '#fff2c0'].map((c) => emi(c));
const LEER = hex('#04060c');
/** Totes Gras, Dornen */
const GRAS = ramp('#04070b', '#091016', '#111b21', '#1b2a30', '#2b3c40', '#4b5648');
const DORN = ramp('#04060b', '#0a0e17', '#141a27', '#232b3b', '#3a4354', '#67697a');
/** Schein, der hinter einer Scheibe steht: trübes Fett, kein Kaminfeuer */
const TRUEB = ['#3a1c08', '#5c300c', '#8a4f14', '#b87a24'].map((c) => emi(c));

const rows = (R: Col[], seed: number, fn: (x: number, y: number, r: number) => number): Pix => {
  const rng = mulberry32(seed);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, R[clamp(Math.round(fn(x, y, rng())), 0, R.length - 1)]);
  return p;
};
/** Waagerechte Leiste: je Zeile ein Ton */
const ledge = (p: Pix, y: number, R: Col[], tones: number[], x0 = 0, x1 = p.w): void => {
  for (let x = x0; x < x1; x++) tones.forEach((i, k) => p.set(x, y + k, R[i]));
};

// ---------------------------------------------------------------- Zahlen und Zeichen

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
/** Liegt (u, v) in der römischen Zahl n (1 … 12)? Ihre Mitte ist null, v wächst nach unten, h ist ihre Höhe */
export function inNumeral(n: number, u: number, v: number, h: number): boolean {
  if (Math.abs(v) > h / 2) return false;
  const s = ROMAN[n - 1];
  const wide = (c: string): number => (c === 'I' ? 0.36 : 0.78);
  let total = 0;
  for (const c of s) total += wide(c);
  const k = Math.min(1, 1.62 / total) * h;
  const thick = Math.max(0.95, h * 0.088),
    thin = Math.max(0.75, h * 0.05);
  // Serifen: eine durchgehende Linie oben und unten
  const serif = Math.abs(v) > h / 2 - Math.max(1, h * 0.09);
  let x = (-total * k) / 2;
  const t = v / h;
  for (const c of s) {
    const w = wide(c) * k;
    const q = u - x - w / 2;
    x += w;
    if (Math.abs(q) > w / 2) continue;
    if (serif) return Math.abs(q) < w / 2 - 0.4;
    if (c === 'I') return Math.abs(q) < thick;
    if (c === 'V') return Math.abs(q + w * 0.34 * (0.5 - t)) < thick || Math.abs(q - w * 0.34 * (0.5 - t)) < thin;
    return Math.abs(q - w * 0.62 * t) < thick || Math.abs(q + w * 0.62 * t) < thin;
  }
  return false;
}

/** Zahnrad: 0 = daneben, 1 = Rand der Zähne, 2 = Kranz, 3 = Speiche, 4 = Nabe, 5 = Loch der Achse */
export function gear(dx: number, dy: number, r: number, teeth: number, spokes: number, turn = 0): number {
  const d = Math.hypot(dx, dy);
  const a = Math.atan2(dy, dx) + turn;
  const depth = Math.max(1.6, r * 0.13);
  const f = (((a / 6.28318) * teeth) % 1 + 1) % 1;
  const edge = r - (Math.abs(f - 0.5) < 0.25 ? 0 : depth);
  if (d > edge) return 0;
  if (d > r - depth - 1.2) return 1;
  if (d > r * 0.68) return 2;
  if (d < r * 0.1) return 5;
  if (d < r * 0.27) return 4;
  const s = (((a / 6.28318) * spokes) % 1 + 1) % 1;
  return (0.5 - Math.abs(s - 0.5)) * (6.28318 / spokes) * d < Math.max(1, r * 0.09) ? 3 : 0;
}
/** ... und so liegt das Licht darauf (0..5) */
export function gearTone(k: number, dx: number, dy: number, r: number): number {
  const light = (-dx * 0.55 - dy * 0.8) / r;
  return clamp(Math.round((k === 1 ? 3.4 : k === 2 ? 2.7 : k === 3 ? 2.5 : 3.2) + light * 1.7), 1, 5);
}
export function drawGear(p: Pix, cx: number, cy: number, r: number, teeth: number, spokes: number, R: Col[], turn = 0): void {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) {
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = x + 0.5 - cx,
        dy = y + 0.5 - cy;
      const k = gear(dx, dy, r, teeth, spokes, turn);
      if (k === 5) p.set(x, y, R[0]);
      else if (k) p.set(x, y, R[gearTone(k, dx, dy, r)]);
    }
  }
}

/** Zeichen eines Hauptraums, r groß: 0 = Sonne (Uhrhof), 1 = Pendel (Pendelhaus), 2 = Stern (Sternwarte), 3 = Blatt (Garten) */
export function sign(p: Pix, cx: number, cy: number, r: number, kind: number, hi: Col, mid: Col, lo: Col): void {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) {
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = (x + 0.5 - cx) / r,
        dy = (y + 0.5 - cy) / r;
      const d = Math.hypot(dx, dy),
        a = Math.atan2(dy, dx);
      let c: Col | null = null;
      if (kind === 0) {
        const ray = Math.abs((((a / 6.28318) * 8) % 1 + 1) % 1 - 0.5) * 2;
        if (d < 0.46) c = dx + dy < -0.1 ? hi : d > 0.38 ? lo : mid;
        else if (d > 0.52 && d < 0.58 + 0.42 * ray) c = ray > 0.6 ? hi : mid;
      } else if (kind === 1) {
        if (Math.abs(dx) < 0.09 && dy < 0.35 && dy > -0.95) c = dy < -0.7 ? lo : hi;
        if (Math.hypot(dx, dy - 0.52) < 0.42) c = dx + dy < 0.35 ? hi : Math.hypot(dx, dy - 0.52) > 0.32 ? lo : mid;
        if (Math.abs(dy + 0.86) < 0.09 && Math.abs(dx) < 0.55) c = mid;
        // der Bogen, den es schlägt
        if (Math.abs(Math.hypot(dx, dy + 0.9) - 1.42) < 0.06 && Math.abs(dx) > 0.5 && dy > 0) c = lo;
      } else if (kind === 2) {
        // Windrose: vier lange Strahlen, dazwischen vier kurze, jeder zur Hälfte im Schatten. Ihre Mitte liegt auf einem Pixel
        const X = (x + 0.5 - Math.floor(cx) - 0.5) / r,
          Y = (y + 0.5 - Math.floor(cy) - 0.5) / r;
        const u = Math.max(Math.abs(X), Math.abs(Y)),
          v = Math.min(Math.abs(X), Math.abs(Y));
        const s = Math.max(Math.abs(X + Y), Math.abs(X - Y)) * 0.707,
          t = Math.min(Math.abs(X + Y), Math.abs(X - Y)) * 0.707;
        if (v <= 0.3 * (1 - u) ** 1.3 + 0.01 && u <= 1) c = r < 5 ? (u < 0.5 ? hi : mid) : v < 0.02 || (X * Y > 0) === (Math.abs(X) > Math.abs(Y)) ? hi : mid;
        else if (r > 4.5 && t <= 0.26 * (1 - s / 0.62) && s < 0.62) c = X * Y > 0 ? lo : mid;
      } else {
        // ein Blatt, schräg gehalten
        const u = dx * 0.707 - dy * 0.707,
          v = dx * 0.707 + dy * 0.707;
        const w = 0.5 * Math.sqrt(Math.max(0, 1 - ((u - 0.12) / 0.86) ** 2)) * (1 - 0.35 * u) * (0.86 + 0.14 * Math.cos(u * 16));
        if (Math.abs(v) < w) c = Math.abs(v) < 0.07 ? lo : v < 0 ? hi : mid;
        if (u < -0.6 && u > -1.05 && Math.abs(v) < 0.08) c = mid;
      }
      if (c !== null) p.set(x, y, c);
    }
  }
}

/** Text in der Schrift des Spiels wäre zu grob: winzige Kapitalen, 3 × 5 Punkte, wie eingemeißelt und vergoldet */
const GLYPH: Record<string, string> = {
  A: '010101111101101', C: '011100100100011', D: '110101101101110', E: '111100110100111', I: '111010010010111', L: '100100100100111', M: '101111111101101', N: '110101101101101',
  O: '010101101101010', P: '110101110100100', R: '110101110101101', S: '011100010001110', T: '111010010010010', V: '101101101101010', X: '101101010101101', '.': '000000010000000', ' ': '000000000000000',
};
function inscribe(p: Pix, x: number, y: number, s: string, c: Col, shade: Col): void {
  for (const pass of [1, 0]) [...s].forEach((ch, k) => {
    const g = GLYPH[ch];
    for (let i = 0; i < 15; i++) if (g[i] === '1') p.set(x + k * 4 + (i % 3) + pass, y + Math.floor(i / 3) + pass, pass ? shade : c);
  });
}

// ---------------------------------------------------------------- Pflaster des Hofs

/** Pflaster: 0/1 blank, 2 mit einer alten Lache, 3 mit der Spur von einem, den man fortgeschleift hat */
function paving(k: number): Pix {
  const p = slabs(1701 + (k & 1), 1 + (k & 1), NACHT, 2, 1, 3);
  if (k === 2) pool(p, 1704, 15, 17, 9, 7);
  else if (k === 3) {
    for (const [x, l] of [[7, 26], [10, 30], [13, 28], [17, 31], [20, 24]]) for (let y = 31 - l; y < 32; y++) if ((x * 5 + y * 3) % 7 > 1) bleed(p, x + Math.round(Math.sin(y * 0.2) * 1.2), y, 0.7);
    handprint(p, 5, 1);
    handprint(p, 16, 4, true);
  }
  return p;
}

/**
 * Blutrinne vom Altar zum Zifferblatt, roh ins Pflaster geschlagen. Sie läuft auf der Kante zwischen zwei Zellen: 0/1 West-
 * und Osthälfte (von Nord nach Süd), 2/3 Nord- und Südhälfte (von West nach Ost)
 */
function gutter(side: number): Pix {
  const p = paving(side & 1);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const e = side === 0 ? TILE - 1 - x : side === 1 ? x : side === 2 ? TILE - 1 - y : y,
        a = side < 2 ? y : x;
      const w = 3.2 + (rauh(a * 0.22, side, 11) - 0.5) * 2;
      if (e < w) {
        p.set(x, y, BLUT[e > w - 1.2 ? 0 : rauh(a * 0.3, e * 0.5 + side, 4) > 0.72 ? 3 : 1]);
        shine(p, x, y, WET);
      } else if (e < w + 1.1) p.set(x, y, NACHT[side & 1 ? 0 : 5]);
      else if (e < 11 && rauh(a * 0.35, e * 0.3, 9 + side) > 0.74) bleed(p, x, y, 0.8);
    }
  }
  return p;
}

function puddle(bits: number): Pix {
  const p = slabs(1711 + (bits % 3), 1 + (bits % 4), NACHT, 2, 1, 1);
  const rim = tileNoise(1721, 5, 5),
    fine = tileNoise(1722, 11, 11);
  const c = [bits & 1, (bits >> 1) & 1, (bits >> 2) & 1, (bits >> 3) & 1];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const w = (c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[2] * (1 - u) + c[3] * u) * v + (rim(u, v) - 0.5) * 0.62 + (fine(u, v) - 0.5) * 0.16;
      if (w < 0.36) continue;
      if (w < 0.5 && bits !== 15) p.set(x, y, mul(p, x, y, 0.62, 0.64, 0.7));
      else {
        // (der Himmel darüber ist schwarz: das Wasser behält so viel vom Stein, dass es nicht wie ein Loch aussieht)
        const m = 0.62 - 0.2 * clamp((w - 0.5) * 2.4, 0, 1);
        p.set(x, y, w < 0.55 && bits !== 15 ? NACHT[5] : mul(p, x, y, m * 0.78, m * 0.94, m * 1.2));
        shine(p, x, y, WET);
      }
    }
  }
  return p;
}

/** So viele Zellen misst das Zifferblatt im Pflaster, von so weit bis so weit (Zellen) reicht sein Ring */
export const RING_N = 12;
const RING_IN = 5,
  RING_OUT = 6;
/** Zu jeder Zelle des Zifferblatts die Nummer ihrer Kachel hinter TU_RING – oder -1, wo kein Ring läuft */
export const RING_CELLS: number[] = [];
{
  let n = 0;
  for (let z = 0; z < RING_N; z++) {
    for (let x = 0; x < RING_N; x++) {
      const C = RING_N / 2;
      const near = Math.hypot(Math.max(x - C, C - x - 1, 0), Math.max(z - C, C - z - 1, 0)),
        far = Math.hypot(Math.max(Math.abs(x - C), Math.abs(x + 1 - C)), Math.max(Math.abs(z - C), Math.abs(z + 1 - C)));
      RING_CELLS.push(far > RING_IN && near < RING_OUT ? n++ : -1);
    }
  }
}
/** Halbmesser (Zellen), auf dem die Zahlen im Pflaster stehen, und wie hoch sie sind (Pixel) */
export const RING_MID = 5.5,
  RING_H = 17;

function floorDial(list: Pix[]): void {
  const n = tileNoise(1731, 3, 3);
  RING_CELLS.forEach((at, i) => {
    if (at < 0) return;
    const X = i % RING_N,
      Z = Math.floor(i / RING_N);
    const p = paving((X * 3 + Z * 5) % 2);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const dx = X * TILE + x + 0.5 - (RING_N * TILE) / 2,
          dy = Z * TILE + y + 0.5 - (RING_N * TILE) / 2;
        const r = Math.hypot(dx, dy);
        if (r < 161 || r > 191) {
          // (ein Schatten säumt den Ring, sonst schwämme er auf dem Pflaster)
          if (r > 158.6 && r < 193) p.set(x, y, NACHT[0]);
          continue;
        }
        const a = Math.atan2(dx, -dy);
        const h = (Math.round((a / 6.28318) * 12) + 12) % 12;
        const b = a - (h / 12) * 6.28318;
        const u = Math.sin(b) * r,
          v = RING_MID * TILE - Math.cos(b) * r;
        const m = n((x + 0.5) / TILE, (y + 0.5) / TILE);
        let c: Col = MARMOR[m > 0.62 ? 2 : m > 0.4 && m < 0.44 ? 3 : 1];
        const lit = (dx * -0.55 + dy * -0.8) / r;
        if (r < 163 || r > 189) c = GOLD[clamp(Math.round(3 + lit * (r > 180 ? 1.6 : -1.6)), 1, 5)];
        else if (r < 167 || r > 185) {
          // in den beiden Rinnen am Rand steht Blut; auf der äußeren zählen Stege die Minuten
          const q = (((a / 6.28318) * 60) % 1 + 1.5) % 1;
          c = r > 185 && Math.abs(q - 0.5) * 18.8 < 1.1 ? GOLD[3] : BLUT[r < 164 || r > 188 ? 1 : rauh((dx + 200) * 0.18, (dy + 200) * 0.18, 2) > 0.6 ? 3 : 2];
        } else if (inNumeral(h === 0 ? 12 : h, u, v, RING_H)) c = GOLD[inNumeral(h === 0 ? 12 : h, u + 0.8, v + 0.8, RING_H) ? 4 : 5];
        else if (inNumeral(h === 0 ? 12 : h, u - 1, v - 1, RING_H)) c = MARMOR[0];
        p.set(x, y, c);
        shine(p, x, y, POLISHED);
      }
    }
    if ((at * 7) % 10 === 3) pool(p, 1735 + at, 12 + (at % 9), 14 + (at % 7), 8, 6);
    list[T.TU_RING + at] = p;
  });
}

// ---------------------------------------------------------------- Mauern des Doms

/** Mauer: 0 blank, 1 zerkratzt – hier wollte jemand hinaus –, 2 mit einer Schelle, in der noch die Hand hängt */
function wall(kind: number): Pix {
  const p = kind === 0 ? bricks(1741, NACHT, 32, 16, 0.09, 3) : bricks(1742 + kind, NACHT, 16, kind === 1 ? 16 : 8, 0.1, 2);
  if (kind === 1) {
    claw(p, 5, 6, 16, 3, NACHT[4], NACHT[0]);
    claw(p, 18, 11, 13, -2, NACHT[4], NACHT[0]);
    handprint(p, 19, 1, true, 5);
  } else if (kind === 2) {
    p.disc(16, 4, 3.4, 3.4, IRON[0]);
    p.disc(16, 4, 2.4, 2.4, IRON[4]);
    for (let y = 6; y < 13; y++) p.rect(y & 2 ? 15 : 14, y, y & 2 ? 2 : 4, 1, IRON[y & 1 ? 3 : 4]);
    limp(p, 11, 13);
    ledge(p, 12, IRON, [4, 3, 1], 12, 19);
    run(p, 1744, 15, 24, 6, 2);
    run(p, 1745, 12, 21, 4, 1);
  }
  return p;
}

/** Fuß der Mauern: Kellerlöcher hinter Gittern. 1 = einer hält sich daran fest, 2 = etwas sieht heraus */
function plinth(kind: number): Pix {
  const p = bricks(1751, NACHT, 32, 16, 0.08, 1);
  ledge(p, 5, NACHT, [5, 4, 2]);
  ledge(p, 8, GOLD, [3, 1]);
  ledge(p, 10, NACHT, [0]);
  for (let y = 12; y < 28; y++) for (let x = 4; x < 28; x++) {
    const e = Math.min(x - 4, 27 - x, y - 12);
    p.set(x, y, e === 0 ? NACHT[y === 12 ? 1 : x === 4 ? 0 : 4] : e === 1 ? NACHT[x === 26 ? 2 : 0] : LEER);
  }
  if (kind === 2) for (const [x, y] of [[10, 18], [14, 18], [19, 24], [22, 24]]) {
    p.rect(x, y, 2, 1, emi('#e8a030'));
    p.set(x, y + 1, emi('#7a4210'));
  }
  for (let x = 8; x < 27; x += 5) for (let y = 14; y < 28; y++) {
    p.set(x, y, IRON[4]);
    p.set(x + 1, y, IRON[y % 6 === 0 ? 1 : 2]);
  }
  ledge(p, 21, IRON, [4, 1], 5, 27);
  ledge(p, 28, NACHT, [5, 3, 1, 0]);
  if (kind === 1) {
    fingers(p, 6, 15);
    fingers(p, 16, 18, true);
    run(p, 1752, 9, 20, 9, 2);
    run(p, 1753, 21, 23, 8, 1);
  } else run(p, 1754, kind ? 24 : 13, 27, 4, 2);
  return p;
}

/** Lisene: ein Bündel aus drei Diensten, mit Eisen beschlagen; spike = darauf steckt ein Kopf */
function pilaster(spike: boolean): Pix {
  const p = bricks(1755, NACHT, 32, 16, 0.08, 1);
  const prof = [0, 2, 4, 3, 1, 3, 5, 5, 4, 2, 1, 3, 4, 2, 0];
  for (let y = 0; y < TILE; y++) prof.forEach((i, k) => p.set(8 + k, y, NACHT[clamp(i - ((y * 7 + k * 5) % 23 === 0 ? 1 : 0), 0, 5)]));
  for (const y of [6, 22]) {
    for (let k = 1; k < 14; k++) [4, 5, 2, 0].forEach((i, j) => p.set(8 + k, y + j, (j === 3 ? NACHT : GOLD)[clamp(i - (k > 9 ? 1 : 0), 0, 5)]));
    // Dornen
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) p.rect(s < 0 ? 8 - k : 22 + k, y + 1 - (k < 3 ? 1 : 0) + (k > 3 ? -1 : 0), 1, k < 3 ? 2 : 1, IRON[4 - (k >> 1)]);
  }
  if (spike) {
    p.disc(16, 13, 9, 11, NACHT[0]);
    p.rect(15, 20, 3, 12, IRON[2]);
    p.rect(15, 20, 1, 12, IRON[4]);
    // das Haar hängt ihm ins Gesicht
    for (let x = 8; x < 24; x++) for (let y = 3; y < 21 - Math.abs(((x * 7) % 5) - 2) * 2; y++) if (x < 11 || x > 20) p.set(x, y, WOOD[(x * 3 + y) % 5 === 0 ? 2 : 1]);
    face(p, 9, 4, 0);
    for (let x = 10; x < 21; x++) for (let y = 2; y < 5 + (x % 3); y++) p.set(x, y, WOOD[(x + y) % 3 === 0 ? 2 : 1]);
    run(p, 1756, 14, 20, 10, 4);
    run(p, 1757, 11, 19, 6, 2);
    run(p, 1758, 19, 19, 8, 2);
  }
  return p;
}

/** Nische in der Mauer: 0 = leere Ketten, 1 = der Eingemauerte steht noch darin, 2 = zugemauert, aber ein Arm hängt heraus */
function blind(kind: number): Pix {
  const p = bricks(1757, NACHT, 16, 8, 0.08, 1);
  arch(p, 16, 12, 15, 30, [NACHT[5], NACHT[3], NACHT[0]], (x, y) => (y > 26 ? TIEF[1] : LEER));
  const inside = (x: number, y: number): boolean => y < 30 && inArch(x + 0.5, y + 0.5, 16, 9, 15);
  const chain = (x: number, y0: number, y1: number): void => {
    for (let y = y0; y < y1; y++) p.rect(y & 2 ? x : x - 1, y, y & 2 ? 1 : 3, 1, IRON[y & 1 ? 2 : 4]);
  };
  if (kind === 0) {
    chain(11, 11, 21);
    chain(21, 10, 18);
    for (const [x, y] of [[11, 22], [21, 19]]) for (let k = 0; k < 14; k++) p.set(x + Math.cos(k * 0.449) * 2.4 + 0.5, y + Math.sin(k * 0.449) * 2 + 0.5, IRON[k > 7 ? 4 : 2]);
    pool(p, 1759, 16, 28, 7, 2.4, 0);
  } else if (kind === 1) {
    const q = leib({ w: 32, h: 72, seed: 1760, head: [17, 13], neck: [16, 19], tilt: 0.35, shoulder: [[10, 21], [22, 21]], elbow: [[7.5, 30], [24.5, 30]], hand: [[19, 27], [13, 28]], hip: [[12, 40], [20, 40]], knee: [[12, 52], [20, 52]], foot: [[12, 64], [20, 64]], wear: 'hemd', cloth: LUMPEN[2], wounds: [[16, 25, 2.4]] });
    q.outline(LEER);
    for (let y = 0; y < 30; y++) for (let x = 0; x < TILE; x++) {
      const i = (y * TILE + x) * 4;
      if (q.d[i + 3] && inside(x, y)) p.d.set(q.d.subarray(i, i + 4), i);
    }
    for (let x = 8; x < 24; x++) for (const [y0, s] of [[18, 0.5], [27, -0.4]]) {
      const y = Math.round(y0 + (x - 8) * s);
      if (inside(x, y)) p.set(x, y, IRON[x & 2 ? 4 : 2]);
    }
  } else {
    const m = bricks(1762, TIEF, 8, 4, 0.14, 0);
    for (let y = 0; y < 30; y++) for (let x = 0; x < TILE; x++) if (inside(x, y)) p.d.set(m.d.subarray((y * TILE + x) * 4, (y * TILE + x) * 4 + 4), (y * TILE + x) * 4);
    p.disc(16, 14, 5.4, 4.4, LEER);
    p.rect(13, 12, 2, 1, emi('#c98a28'));
    p.capsule(17, 14, 19, 19, 2, 1.7, HAUT);
    limp(p, 15, 18);
    run(p, 1764, 13, 17, 11, 2);
    run(p, 1765, 19, 28, 3, 2);
  }
  ledge(p, 30, NACHT, [5, 1]);
  return p;
}

/** Lanzettfenster, 32 × 64: zersprungenes Bleiglas. lit = drinnen steht trübes Licht, und davor hängt einer */
function lancet(lit: boolean): [Pix, Pix] {
  const p = new Pix(TILE, 64);
  p.blit(bricks(1761, NACHT, 32, 16, 0.08, 1), 0, 0);
  p.blit(bricks(1762, NACHT, 32, 16, 0.08, 1), 0, 32);
  const glass = tileNoise(1763, 4, 4);
  const dim = ramp('#070c1c', '#0c1530', '#152449', '#233a68');
  arch(p, 16, 11, 20, 59, [NACHT[5], NACHT[4], NACHT[1], LEER], (x, y) => {
    const g = glass(x / 32, y / 64);
    // oben ein Auge aus Glas
    const d = Math.hypot(x + 0.5 - 16, y + 0.5 - 17);
    if (d < 6.4) {
      if (d > 5.3) return IRON[1];
      if (Math.abs(x + 0.5 - 16) < 1.1 && d < 4) return LEER;
      return lit ? TRUEB[d < 3 ? 3 : 2] : dim[d < 3 ? 3 : 2];
    }
    const e = (x + y) % 6 === 0 || (x - y + 60) % 6 === 0;
    if (Math.abs(x + 0.5 - 16) < 1) return IRON[2];
    if (e) return LEER;
    // jede vierte Raute ist herausgebrochen
    const q = Math.floor((x + y) / 6) * 7 + Math.floor((x - y + 60) / 6) * 3;
    if (q % 9 === 0 || q % 13 === 5) return LEER;
    if (!lit) return dim[clamp(Math.floor(g * 4 + (y < 30 ? 0.6 : 0)), 0, 3)];
    return TRUEB[clamp(Math.floor(g * 3 + (y > 34 ? 0.8 : 0)), 0, 3)];
  });
  if (lit) {
    // der Schatten am Strick
    const S = hex('#0a0503');
    p.rect(17, 24, 1, 6, S);
    p.disc(18.6, 32, 2.9, 3.3, S);
    for (const [a, b, c, d, r] of [[17, 35, 16.5, 46, 3.4], [13.6, 37, 12.6, 47, 1.3], [20, 37, 20.6, 47, 1.3], [15.4, 46, 14.8, 56, 1.7], [18, 46, 18.4, 57, 1.7]]) p.capsule(a, b, c, d, r, r, [S]);
  } else {
    handprint(p, 11, 38, false, 9);
    run(p, 1766, 20, 57, 6, 2);
  }
  ledge(p, 59, NACHT, [5, 4, 2, 0], 3, 29);
  if (lit) run(p, 1767, 13, 59, 5, 3);
  const cut = (y0: number): Pix => {
    const h = new Pix(TILE, TILE);
    h.d.set(p.d.subarray(y0 * TILE * 4, (y0 + TILE) * TILE * 4));
    return h;
  };
  return [cut(0), cut(32)];
}


/** Abschluss der Mauern: Augen, dicht an dicht. 0 = zugenäht, 1 und 2 = es sieht nach links, nach rechts */
function frieze(kind: number): Pix {
  const p = bricks(1771, NACHT, 32, 16, 0.08, 0);
  ledge(p, 0, NACHT, [5, 4, 3, 1]);
  ledge(p, 5, GOLD, [4, 2]);
  for (let y = 7; y < 25; y++) for (let x = 0; x < TILE; x++) p.set(x, y, MARMOR[(x * 7 + y * 11) % 29 === 0 ? 1 : 0]);
  eye(p, 16, 16, 12.4, 6.6, NACHT, GOLD, kind ? 0.86 : 0, kind === 1 ? -0.9 : 0.9, kind ? emi('#d8962c') : undefined);
  if (!kind) {
    for (let x = 7; x < 26; x += 4) p.line(x, 13, x + 1, 19, x % 8 === 3 ? IRON[4] : HAUT[4]);
    run(p, 1772, 11, 18, 7, 2);
  }
  for (const x of [0, 32]) p.ball(x, 16, 2.6, 2.6, GOLD);
  ledge(p, 25, GOLD, [4, 2]);
  ledge(p, 27, NACHT, [0, 5, 4, 2, 0]);
  return p;
}

/** Stützmauer: Randstein, darunter Abflüsse hinter Gittern – was herausläuft, ist kein Wasser */
function retain(): Pix {
  const p = bricks(1775, NACHT, 16, 8, 0.1, 2);
  ledge(p, 0, NACHT, [5, 4]);
  ledge(p, 2, GOLD, [2]);
  ledge(p, 3, NACHT, [1, 0]);
  for (const cx of [8, 24]) {
    for (let y = 9; y < 22; y++) for (let x = cx - 7; x < cx + 7; x++) {
      const e = inArch(x + 0.5, y + 0.5, cx, 6, 15),
        f = inArch(x + 0.5, y + 0.5, cx, 4.6, 15);
      if (f) p.set(x, y, (x - cx + 9) % 3 === 0 ? IRON[y < 13 ? 2 : 3] : LEER);
      else if (e) p.set(x, y, NACHT[x < cx ? 5 : 3]);
    }
  }
  run(p, 1779, 6, 21, 9, 4);
  run(p, 1780, 9, 21, 6, 2);
  return p;
}

/** Brüstung (untere Hälfte): Klingen zwischen zwei Holmen */
function balustrade(): Pix {
  const p = rows(NACHT, 1777, (x, y) => (y < 19 ? [5, 4, 1][clamp(y - 16, 0, 2)] : y > 28 ? [5, 3, 0][clamp(y - 29, 0, 2)] : 0));
  for (let y = 19; y < 29; y++) for (let x = 0; x < TILE; x++) p.set(x, y, LEER);
  for (let cx = 4; cx < TILE; cx += 8) {
    for (let y = 19; y < 29; y++) {
      const w = 0.6 + Math.sin(((y - 18.5) / 10.5) * 3.14) * 2.4;
      for (let x = Math.ceil(cx - w); x < cx + w; x++) p.set(x, y, x < cx ? IRON[4] : IRON[2]);
    }
    for (let y = 19; y < 29; y++) p.set(cx + 4, y, IRON[y & 1 ? 1 : 3]);
  }
  for (const x of [4, 12, 20, 28]) p.set(x, 24, GOLD[3]);
  run(p, 1778, 12, 22, 6, 3);
  return p;
}


/**
 * Sturz über einem Durchgang, `cells` Schritte breit: Bogensteine, darin ein Band, in der Mitte der Schlussstein.
 * text: links und rechts davon, vergoldet
 */
function lintel(cells: number, key: number, text?: [string, string]): Pix[] {
  const W = cells * TILE,
    C = W / 2;
  const p = new Pix(W, TILE);
  const top = bricks(1791, NACHT, 32, 16, 0.08, 1);
  for (let x = 0; x < cells; x++) p.blit(top, x * TILE, 0);
  // Fächer aus Bogensteinen
  for (let y = 6; y < 18; y++) {
    for (let x = 0; x < W; x++) {
      const s = Math.floor((x + 0.5 - C) / 7.5 + ((y - 18) * (x - C)) / (W * 7.5) + 100);
      const s1 = Math.floor((x + 1.5 - C) / 7.5 + ((y - 18) * (x + 1 - C)) / (W * 7.5) + 100);
      p.set(x, y, NACHT[y === 6 ? 5 : y === 17 ? 0 : s !== s1 ? 0 : 3 + (s & 1)]);
    }
  }
  for (let x = 0; x < W; x++) {
    p.set(x, 18, GOLD[4]);
    p.set(x, 19, GOLD[2]);
    for (let y = 20; y < 29; y++) p.set(x, y, MARMOR[(x * 7 + y * 5) % 31 === 0 ? 2 : 1]);
    p.set(x, 29, GOLD[3]);
    p.set(x, 30, NACHT[4]);
    p.set(x, 31, NACHT[1]);
  }
  if (text) {
    const w0 = text[0].length * 4 - 1,
      w1 = text[1].length * 4 - 1;
    const room = C - 13;
    inscribe(p, Math.round((room - w0) / 2), 22, text[0], GOLD[5], MARMOR[0]);
    inscribe(p, Math.round(C + 13 + (room - w1) / 2), 22, text[1], GOLD[5], MARMOR[0]);
  } else for (let x = 8; x < W; x += 8) if (Math.abs(x - C) > 14) p.ball(x, 24.5, 2, 2, GOLD);
  // Schlussstein: eine Sanduhr mit Flügeln, oder das Zeichen, zu dem es hier geht
  p.disc(C, 18, 12, 12, NACHT[0]);
  for (let y = 7; y < 30; y++) for (let x = C - 11; x < C + 11; x++) {
    const d = Math.hypot(x + 0.5 - C, y + 0.5 - 18);
    if (d < 11) p.set(x, y, d > 9 ? GOLD[clamp(Math.round(3.4 - (x + 0.5 - C + y - 18) * 0.13), 1, 5)] : MARMOR[1]);
  }
  if (key < 0) {
    eye(p, C, 18, 9, 6.4, NACHT, GOLD, 0.95, 0, emi('#e09a2c'));
    run(p, 1796, C - 3, 24, 7, 2);
  } else sign(p, C, 18, 7.6, key, GOLD[5], GOLD[4], GOLD[2]);
  return Array.from({ length: cells }, (_, k) => {
    const h = new Pix(TILE, TILE);
    for (let y = 0; y < TILE; y++) h.d.set(p.d.subarray((y * W + k * TILE) * 4, (y * W + (k + 1) * TILE) * 4), y * TILE * 4);
    return h;
  });
}

/** Gewölbe: Rippen, dazwischen ein geschwärzter Himmel, an dem ein Haken hängt; kind 1: von oben sickert es durch */
function heaven(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const n = tileNoise(1801, 4, 4);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, MARMOR[n((x + 0.5) / TILE, (y + 0.5) / TILE) > 0.6 ? 1 : 0]);
  sign(p, 16, 16, 6.4, 2, GOLD[3], GOLD[2], GOLD[1]);
  for (const [x, y] of [[7, 8], [25, 7], [24, 25], [8, 24]]) p.set(x, y, GOLD[3]);
  if (kind) pool(p, 1803, 17, 15, 11, 9);
  // der Haken, von unten gesehen
  p.disc(16.5, 16.5, 2.6, 2.6, IRON[0]);
  for (let k = 0; k < 16; k++) {
    const a = k * 0.29;
    p.set(17 + Math.cos(a) * 4, 17 + Math.sin(a) * 4, IRON[4]);
    p.set(17 + Math.cos(a) * 3, 17 + Math.sin(a) * 3, IRON[2]);
  }
  for (let i = 0; i < TILE; i++) for (const [x, y] of [[i, 0], [0, i], [i, 31], [31, i]]) p.set(x, y, NACHT[x === 0 || y === 0 ? 3 : 1]);
  for (const [x, y] of [[0, 0], [31, 0], [0, 31], [31, 31]]) p.disc(x + 0.5, y + 0.5, 3, 3, IRON[3]);
  return p;
}

/** Bündelpfeiler: 0 = Sockel, 1 = Schaft, 2 = Kapitell */
function pier(part: number, R: Col[], band: Col[], vein = false): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(1811 + part);
  const n = tileNoise(1815, 3, 3);
  const prof = [0, 2, 4, 5, 4, 3, 2, 1];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let i = prof[x & 7] - (x > 23 ? 1 : 0) - (rng() < 0.05 ? 1 : 0);
      if (vein) {
        // glatte Säule aus Marmor, von der Seite gerundet
        const v = Math.sin((x * 0.5 + y) * 0.196 + n((x + 0.5) / TILE, (y + 0.5) / TILE) * 5);
        i = Math.round(3.4 - Math.abs(x - 11) * 0.17) + (Math.abs(v) < 0.07 ? 1 : v > 0.93 ? -1 : 0);
      }
      p.set(x, y, R[clamp(i, 0, 5)]);
    }
  }
  const ring = (y: number): void => ledge(p, y, band, [5, 3, 1]);
  if (part === 0) {
    for (let y = 14; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, NACHT[y === 14 ? 5 : y === 15 ? 4 : y === 19 ? 1 : y === 20 ? 5 : y === 31 ? 0 : (x * 5 + y * 3) % 19 === 0 ? 2 : 3]);
    ring(10);
    run(p, 1816, 7, 0, 20, 3);
    run(p, 1817, 12, 0, 27, 2);
    run(p, 1818, 23, 2, 13, 2);
  } else if (part === 1) {
    // eine Kette ist herumgeschlungen, Glied um Glied
    for (let x = 0; x < TILE; x++) {
      const y = 11 + Math.round(Math.sin((x / TILE) * 6.28318) * 3);
      const k = x % 8;
      for (let j = -1; j < 6; j++) p.set(x, y + j, R[0]);
      if (k < 5) {
        p.set(x, y, IRON[4]);
        p.set(x, y + 4, IRON[2]);
        if (k === 0 || k === 4) for (let j = 1; j < 4; j++) p.set(x, y + j, IRON[k ? 2 : 4]);
      }
      if (k > 3 || k === 0) p.rect(x, y + 2, 1, 1, IRON[4]);
    }
    if (!vein) run(p, 1819, 19, 16, 15, 3);
  } else {
    for (let y = 0; y < 17; y++) {
      for (let x = 0; x < TILE; x++) {
        // Krallen, die unter die Decke greifen
        const d = Math.abs((x % 8) - 3.5),
          h = (17 - y) / 17;
        p.set(x, y, d < 0.6 + (1 - h) * 3 ? band[clamp(Math.round(4.4 - d * 1.1 - h * 1.4), 0, 5)] : R[0]);
      }
    }
    ledge(p, 0, NACHT, [5, 4, 2, 0]);
    ring(16);
  }
  return p;
}

/** Boden der Hallen: 0/1 Schieferplatten im Wechsel, 2 eine Lache, 3 ein Abfluss */
function hallFloor(kind: number): Pix {
  const light = kind === 1 || kind === 3;
  const p = slabs(light ? 1821 : 1822, 0, light ? NACHT : TIEF, light ? 3 : 2, 0, 3);
  for (const [x, y, a, b] of [[0, 0, 1, 1], [31, 0, -1, 1], [0, 31, 1, -1], [31, 31, -1, -1]]) {
    for (let k = 0; k < 3; k++) for (let j = 0; j < 3 - k; j++) p.set(x + a * k, y + b * j, GOLD[k + j === 2 ? 1 : 3]);
  }
  if (kind === 2) pool(p, 1823, 15, 16, 11, 9);
  else if (kind === 3) {
    pool(p, 1824, 16, 16, 12, 12, 6);
    p.disc(16, 16, 7.4, 7.4, IRON[0]);
    p.disc(16, 16, 6.6, 6.6, IRON[3]);
    for (let y = 11; y < 22; y += 3) p.rect(12 - (y === 14 || y === 17 ? 1 : 0), y, y === 14 || y === 17 ? 10 : 8, 1, LEER);
    for (let x = 11; x < 22; x++) if (x % 3) bleed(p, x, 10 + (x % 4), 0.9);
  }
  return p;
}

// ---------------------------------------------------------------- Uhrwerk und Pendelhaus

/** Mauer im Turm: Quader hinter Eisenbändern; kind 1: daran laufen Seile mit Gewichten */
function works(kind: number): Pix {
  const p = bricks(1831 + kind, TIEF, 32, 16, 0.1, 2);
  for (const y of [3, 27]) {
    ledge(p, y, IRON, [4, 3, 1]);
    for (let x = 4; x < TILE; x += 8) p.set(x, y + 1, IRON[0]);
  }
  if (kind) {
    for (const [x, y1, w] of [[9, 20, 5], [21, 11, 4]]) {
      for (let y = 0; y < y1; y++) p.set(x, y, BRONZE[y & 1 ? 3 : 4]);
      for (let y = 0; y < 9; y++) for (let k = 0; k < w; k++) p.set(x - Math.floor(w / 2) + k, y1 + y, BRONZE[clamp(5 - k - (y === 8 ? 1 : 0) - (y === 3 ? 2 : 0), 0, 5)]);
      run(p, 1833 + x, x - 1, y1 + 5, 7, 2);
    }
  } else {
    run(p, 1835, 8, 0, 22, 3);
    run(p, 1836, 14, 0, 13, 2);
    run(p, 1837, 25, 5, 20, 2);
  }
  return p;
}

/** Vernietete Eisenplatten */
function plates(): Pix {
  const p = rows(IRON, 1841, (x, y, r) => (x % 16 === 0 || y % 16 === 0 ? 0 : x % 16 === 1 || y % 16 === 1 ? 3 : 2) - (r < 0.1 ? 1 : 0));
  for (const x of [3, 13, 19, 29]) for (const y of [3, 13, 19, 29]) {
    p.set(x, y, IRON[4]);
    p.set(x + 1, y + 1, IRON[0]);
  }
  for (let k = 0; k < 9; k++) p.set(20 + (k % 3), 4 + k, BRONZE[2]);
  return p;
}

/** Das Werk hinter dem Zifferblatt: Räder in Räder, und was dazwischengeriet */
function gearing(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, (x * 3 + y * 5) % 13 === 0 ? IRON[1] : LEER);
  const wheel = (x: number, y: number, r: number, t: number, s: number, R: Col[]): void => {
    p.disc(x + 1, y + 1.5, r * 0.9, r * 0.9, hex('#02030a'));
    drawGear(p, x, y, r, t, s, R, r);
  };
  if (kind === 0) {
    wheel(24, 9, 11, 16, 5, IRON);
    p.capsule(17, 14, 27, 21, 2.5, 2, HAUT);
    limp(p, 23, 18);
    wheel(12, 19, 12, 18, 6, BRONZE);
    wheel(27, 27, 6, 10, 4, GOLD);
    pool(p, 1843, 18, 14, 5, 4, 4);
    run(p, 1844, 17, 16, 14, 3);
  } else if (kind === 1) {
    wheel(20, 20, 13, 20, 6, IRON);
    wheel(20, 20, 6, 10, 0, BRONZE);
    face(p, 2, 11, 0);
    wheel(8, 6, 8, 12, 4, GOLD);
    pool(p, 1845, 11, 14, 6, 3, 5);
    run(p, 1846, 5, 25, 6, 3);
    run(p, 1847, 14, 20, 9, 2);
    for (let k = 0; k < 9; k++) bleed(p, 20 + Math.cos(2.4 + k * 0.16) * 12, 20 + Math.sin(2.4 + k * 0.16) * 12, 1);
  } else {
    wheel(16, 16, 15, 24, 8, BRONZE);
    wheel(16, 16, 6, 12, 0, GOLD);
    wheel(3, 4, 6, 10, 4, IRON);
    wheel(29, 29, 6, 10, 4, IRON);
    // Fetzen und Blut an den Zähnen
    for (let k = 0; k < 26; k++) {
      const a = 0.2 + k * 0.08;
      for (const r of [12, 13, 14]) if ((k * 7 + r) % 5) bleed(p, 16 + Math.cos(a) * r, 16 + Math.sin(a) * r, 0.95);
    }
    for (let y = 22; y < 32; y++) for (let x = 7; x < 12; x++) if ((x * 3 + y) % 7 > 1 && y < 31 - ((x * 5) % 4)) p.set(x, y, LUMPEN[2][clamp(3 - ((x + (y >> 2)) & 1) - (x === 11 ? 1 : 0), 0, 4)]);
    run(p, 1848, 18, 27, 5, 2);
  }
  // Rahmen
  for (let i = 0; i < TILE; i++) {
    p.set(i, 0, IRON[4]);
    p.set(i, 31, IRON[1]);
    p.set(0, i, IRON[3]);
    p.set(31, i, IRON[1]);
  }
  return p;
}

/** Gitterrost: darunter liegen sie; kind 1: einer greift herauf */
/** Rost: tief darunter glüht es – und dazwischen drängen sich welche; 1: einer hält sich von unten an den Stäben fest */
function grate(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const heat = tileNoise(1845, 3, 3);
  const heads = kind ? [[13, 21, 6], [28, 6, 4]] : [[6, 25, 4], [21, 13, 5], [30, 29, 4]];
  const below = (x: number, y: number): Col => {
    // Köpfe und Schultern gegen den Schein
    for (const [cx, cy, r] of heads) if (Math.hypot(x - cx, (y - cy) * 0.86) < r || (y > cy + r * 0.7 && y < cy + r * 2.4 && Math.abs(x - cx) < r * 1.7)) return LEER;
    const h = heat((x + 0.5) / TILE, (y + 0.5) / TILE);
    return h > 0.74 ? TRUEB[2] : h > 0.5 ? TRUEB[1] : h > 0.27 ? TRUEB[0] : LEER;
  };
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const a = x % 8,
        b = y % 8;
      p.set(x, y, a === 0 || b === 0 ? IRON[a === 0 && b === 0 ? 4 : 3] : a === 1 || b === 1 ? IRON[0] : below(x, y));
    }
  }
  if (kind) {
    for (const [x, y] of [[2, 10], [10, 11], [18, 10]]) for (const k of [0, 3]) {
      p.rect(x + k, y, 2, 6, HAUT[4]);
      p.rect(x + k + 1, y, 1, 6, HAUT[3]);
      p.rect(x + k, y - 3, 2, 3, HAUT[5]);
      p.rect(x + k, y - 3, 2, 1, HAUT[1]);
    }
    for (const x of [11, 14]) p.rect(x, 27, 2, 1, emi('#d8962c'));
    pool(p, 1849, 14, 8, 7, 3, 5);
  }
  for (const [x, y] of [[0, 0], [16, 16]]) p.rect(x, y, 2, 2, GOLD[2]);
  return p;
}

/** Backstein: 0 rußig, 1 mit einer Kette, 2 mit dem Werkzeug des Henkers, 3 so hoch hat es gespritzt */
function brick(kind: number): Pix {
  const p = bricks(1851 + kind, ZIEGEL, 16, 8, 0.14, 3);
  if (kind === 1) {
    for (let y = 0; y < TILE; y++) {
      const k = y % 8;
      p.rect(17, y, 7, 1, ZIEGEL[0]);
      if (k < 5) {
        p.set(18, y, IRON[4]);
        p.set(21, y, IRON[2]);
        if (k === 0 || k === 4) p.rect(19, y, 2, 1, IRON[k ? 2 : 4]);
      }
      if (k > 3 || k === 0) p.rect(19, y, 2, 1, IRON[4]);
    }
  } else if (kind === 2) {
    ledge(p, 3, WOOD, [4, 3, 1], 2, 30);
    // Säge
    for (let y = 7; y < 25; y++) {
      p.rect(5, y, 4 - Math.floor((y - 7) / 7), 1, IRON[4]);
      p.set(9 - Math.floor((y - 7) / 7), y, y & 1 ? IRON[4] : IRON[1]);
    }
    p.rect(5, 4, 3, 4, WOOD[4]);
    // Beil
    p.rect(16, 4, 2, 21, WOOD[4]);
    p.rect(17, 4, 1, 21, WOOD[2]);
    for (let y = 9; y < 19; y++) for (let x = 11 - Math.floor(Math.abs(y - 14) / 3) * -1; x < 16; x++) p.set(x, y, IRON[x < 12 ? 4 : 3]);
    // Zange
    p.line(25, 5, 23, 24, IRON[4]);
    p.line(26, 5, 28, 24, IRON[3]);
    p.disc(25.5, 9, 2.2, 2.2, IRON[4]);
    p.line(23, 24, 26, 28, IRON[4]);
    p.line(28, 24, 26, 28, IRON[2]);
    pool(p, 1857, 12, 15, 4, 5, 4);
    run(p, 1858, 12, 19, 10, 2);
    run(p, 1859, 7, 23, 8, 1);
    run(p, 1860, 26, 28, 3, 1);
  } else if (kind === 3) {
    const rng = mulberry32(1861);
    for (let k = 0; k < 60; k++) {
      const t = rng(),
        x = 1 + t * 30,
        y = 27 - Math.sin(t * 2.6) * 22 + (rng() - 0.5) * 9;
      for (let j = 0; j < 1 + rng() * 4; j++) bleed(p, x + j * 0.5, y + j, 0.95);
    }
    for (const x of [8, 15, 22]) run(p, 1862 + x, x, 9, 8 + (x % 7), 2);
  }
  return p;
}

/** Bohlen; `edge`: mit einer Eisenleiste; `soaked`: das geht nicht mehr heraus */
function planks(seed: number, edge: boolean, soaked = false): Pix {
  const p = rows(WOOD, seed, (x, y, r) => (x % 8 === 0 ? 0 : x % 8 === 1 ? 2 : 1) + (r < 0.12 ? -1 : r > 0.88 ? 1 : 0) + ((x >> 3) % 2 ? 0 : 0.5) - ((y + (x >> 3) * 11) % 32 === 0 ? 2 : 0));
  for (let k = 0; k < 4; k++) for (const y of [2, 30]) p.set(k * 8 + 4, (y + k * 11) % 32, IRON[4]);
  if (edge) {
    ledge(p, 13, IRON, [4, 3, 3, 2, 0]);
    for (let x = 3; x < TILE; x += 7) p.set(x, 15, IRON[0]);
    run(p, 1866, 9, 17, 12, 3);
  }
  if (soaked) pool(p, 1867, 16, 15, 12, 10);
  return p;
}

/** Rinne, über die das Pendel streicht: Eisen, am Rand eine Skala aus Messing, in der Mitte läuft ab, was es herausschneidet; side: -1 = westliche Hälfte */
function groove(side: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(1861 + side);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const e = side < 0 ? x : TILE - 1 - x;
      let c: Col = IRON[(rng() < 0.12 ? 1 : 2) + (e > 12 && e < 15 ? 1 : 0)];
      if (e === 0) c = IRON[4];
      else if (e < 3) c = GOLD[e === 1 ? 4 : 2];
      else if (e < 11) c = y % 16 === 8 ? GOLD[4] : y % 4 === 0 && e < 7 ? GOLD[3] : MARMOR[1];
      else if (e === 11) c = GOLD[2];
      else if (e > 21) c = BLUT[e === 22 ? 0 : rauh(x * 0.3, y * 0.2, side + 3) > 0.62 ? 2 : 1];
      else if (e === 21) c = IRON[4];
      p.set(x, y, c);
    }
  }
  // Spritzer über die Skala
  for (let k = 0; k < 26; k++) bleed(p, Math.floor(rng() * TILE), Math.floor(rng() * TILE), 0.95);
  pool(p, 1864 + side, side < 0 ? 20 : 11, 14, 7, 9, 6);
  // … und in dem, was in der Mitte steht, spiegelt sich das Beil
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) if ((side < 0 ? x : TILE - 1 - x) > 22) shine(p, x, y, WET);
  return p;
}

/** Körbe, wie sie unter einem Fallbeil stehen */
function crate(top: boolean): Pix {
  const p = rows(WOOD, top ? 1866 : 1865, (x, y, r) => ((top ? y : x) % 8 === 0 ? 0 : 1 + ((top ? y : x) % 8 === 1 ? 2 : 0) + ((x + y) % 4 < 2 ? 1 : 0)) + (r < 0.1 ? -1 : 0));
  if (!top) {
    for (const y of [16, 28]) ledge(p, y, IRON, [4, 3, 1]);
    run(p, 1868, 6, 16, 14, 4);
    run(p, 1869, 19, 16, 9, 3);
    run(p, 1870, 25, 16, 13, 2);
  } else {
    for (let y = 2; y < 30; y++) for (let x = 2; x < 30; x++) p.set(x, y, BLUT[y < 4 || x < 4 ? 0 : 1]);
    for (const [x, y, k] of [[14, 1, 1], [3, 5, 0], [16, 13, 0], [4, 17, 1]]) {
      p.disc(x + 6.5, y + 7, 8, 8.4, hex('#1a1012'));
      face(p, x, y, k);
    }
    pool(p, 1871, 14, 17, 4, 3, 8);
  }
  return p;
}

// ---------------------------------------------------------------- Sternwarte

/** Polierter Marmor; fig: 0/1 hell und dunkel im Wechsel, sonst ein Sternbild aus Messing – Schädel, Sense, Auge, Hand */
function skyFloor(fig: number): Pix {
  const p = new Pix(TILE, TILE);
  const n = tileNoise(1871 + fig, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const v = n((x + 0.5) / TILE, (y + 0.5) / TILE);
      let c: Col = MARMOR[(fig === 1 ? 2 : 1) + (v > 0.62 ? 1 : 0) + (Math.abs(v - 0.45) < 0.018 ? 1 : 0)];
      if (x === 0 || y === 0) c = MARMOR[4];
      if (x === 31 || y === 31) c = MARMOR[0];
      p.set(x, y, c);
    }
  }
  const FIG: [number, number][][][] = [
    [[[7, 12], [10, 6], [16, 4], [22, 6], [25, 12], [24, 18], [20, 21], [20, 27], [12, 27], [12, 21], [8, 18], [7, 12]], [[12, 13], [12, 14]], [[19, 13], [19, 14]]],
    [[[9, 28], [21, 5], [13, 4], [7, 7], [3, 13]], [[13, 20], [18, 22]]],
    [[[3, 16], [9, 9], [16, 7], [23, 9], [29, 16], [23, 23], [16, 25], [9, 23], [3, 16]], [[16, 12], [16, 20]]],
    [[[11, 28], [10, 20], [5, 13]], [[10, 20], [10, 7]], [[13, 19], [16, 4]], [[17, 19], [22, 6]], [[21, 28], [20, 20], [28, 12]]],
  ];
  if (fig > 1) for (const f of FIG[fig - 2]) {
    for (let k = 1; k < f.length; k++) p.line(f[k - 1][0], f[k - 1][1], f[k][0], f[k][1], GOLD[3]);
    f.forEach(([x, y], k) => {
      if (k % 4 === 0) sign(p, x + 0.5, y + 0.5, 3, 2, GOLD[5], GOLD[4], GOLD[4]);
      else p.rect(x, y, 2, 2, GOLD[5]);
    });
  } else if (fig === 1) pool(p, 1879, 9, 22, 5, 3, 4);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) shine(p, x, y, POLISHED);
  return p;
}

/** Täfelung der Sternwarte: 0 = der Aderlassmann, 1 = das Auge und die Monde, die durch es gehen, 2 = Felder mit Goldrand */
function chart(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const n = tileNoise(1881 + kind, 4, 4);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const e = Math.min(x, TILE - 1 - x, y, TILE - 1 - y);
    p.set(x, y, e === 0 ? MARMOR[0] : e === 1 ? GOLD[x === 1 || y === 1 ? 4 : 2] : e === 2 ? MARMOR[0] : MARMOR[n((x + 0.5) / TILE, (y + 0.5) / TILE) > 0.56 ? 2 : 1]);
  }
  if (kind === 0) {
    // ein Mensch, aufgeschnitten und beschriftet: zu jedem Stern das Teil, das man ihm nimmt
    p.ball(16, 7, 2.6, 3, GOLD);
    p.rect(15, 6, 1, 1, MARMOR[0]);
    p.rect(17, 6, 1, 1, MARMOR[0]);
    p.capsule(16, 11, 16, 17, 3.4, 2.4, GOLD);
    for (const s of [-1, 1]) {
      p.capsule(16 + s * 3, 11, 16 + s * 9, 9, 1.4, 1, GOLD);
      p.capsule(16 + s * 1.6, 18, 16 + s * 5, 27, 1.7, 1.1, GOLD);
    }
    p.rect(15, 11, 2, 7, BLUT[3]);
    p.set(16, 13, BLUT[5]);
    for (const [x, y, a, b] of [[5, 14, 13, 13], [27, 16, 18, 16], [5, 24, 12, 23], [27, 5, 19, 7], [26, 26, 20, 24]]) {
      p.line(x, y, a, b, GOLD[1]);
      sign(p, x + 0.5, y + 0.5, 2.4, 2, GOLD[5], GOLD[4], GOLD[3]);
      p.set(a, b, BLUT[4]);
    }
  } else if (kind === 1) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * 6.28318;
      p.disc(16 + Math.cos(a) * 11, 16 + Math.sin(a) * 11, 1.9, 1.9, GOLD[k < 4 ? 4 : 3]);
      p.disc(16 + Math.cos(a) * 11 + (k - 3.5) * 0.7, 16 + Math.sin(a) * 11, 1.6, 1.6, MARMOR[0]);
    }
    eye(p, 16, 16, 8.4, 4.6, GOLD, GOLD, 0.95, 0);
  } else {
    for (let y = 6; y < 26; y++) for (let x = 6; x < 26; x++) {
      const e = Math.min(x - 6, 25 - x, y - 6, 25 - y);
      if (e === 0) p.set(x, y, GOLD[x === 6 || y === 6 ? 2 : 4]);
      else if (e === 1) p.set(x, y, MARMOR[0]);
    }
    for (const [x, y] of [[12, 12], [19, 10], [21, 18], [14, 20]]) p.set(x, y, GOLD[5]);
    p.line(12, 12, 19, 10, GOLD[1]);
    p.line(19, 10, 21, 18, GOLD[1]);
    p.line(21, 18, 14, 20, GOLD[1]);
  }
  return p;
}

/** Kuppel: Kassette mit einem Auge – und die Stirn der Ringe, um die sie sich nach oben verjüngt: Zahnreihen. Sie ist ein Maul, der Mond steht darüber */
function coffer(ring: boolean): Pix {
  const p = new Pix(TILE, TILE);
  if (ring) {
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, y < 10 ? MARMOR[(x * 7 + y * 3) % 23 === 0 ? 1 : 0] : LEER);
    ledge(p, 0, GOLD, [5, 3, 1]);
    ledge(p, 7, GOLD, [3, 4, 2]);
    for (let y = 10; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const k = x >> 3,
          l = [21, 17, 20, 15][k],
          t = (y - 9) / l;
        const d = Math.abs((x % 8) + 0.5 - 4) / (4.1 * Math.sqrt(Math.max(0, 1 - t)));
        if (t < 1 && d < 1) p.set(x, y, ELFENBEIN[clamp(Math.round(3.3 - (x % 8) * 0.34 - (y < 13 ? 1.6 : 0) + (1 - t)), 0, 4)]);
        else if (y < 13) p.set(x, y, BLUT[2]);
      }
    }
    run(p, 1889, 12, 12, 9, 2);
    run(p, 1890, 26, 12, 6, 1);
    return p;
  }
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const e = Math.min(x, TILE - 1 - x, y, TILE - 1 - y);
    const up = x + y < TILE;
    p.set(x, y, e < 3 ? NACHT[e === 0 ? 1 : up ? 3 : 2] : e === 3 ? GOLD[up ? 2 : 4] : e < 6 ? MARMOR[up ? 0 : 3] : MARMOR[0]);
  }
  eye(p, 16, 16, 9, 5, MARMOR, GOLD, 0.9, 0);
  return p;
}

// ---------------------------------------------------------------- Stundengarten und Gassen

/** Totes Gras; 2: darin liegt, was der Boden wieder hergegeben hat */
function lawn(k: number): Pix {
  const rng = mulberry32(1901 + k);
  const p = new Pix(TILE, TILE);
  const a = tileNoise(1905, 4, 4),
    b = tileNoise(1906, 9, 9);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const u = (x + 0.5) / TILE,
      v = (y + 0.5) / TILE;
    p.set(x, y, GRAS[clamp(Math.floor(a(u, v) * 1.6 + b(v, u) * 2 + (rng() < 0.12 ? 1 : 0)), 0, 4)]);
  }
  // Halme, vom Wind umgelegt
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * TILE);
    for (let j = 0; j < 4; j++) p.set((x + j) % TILE, (y + 32 - (j >> 1)) % TILE, GRAS[j === 3 ? 5 : 4]);
  }
  if (k === 2) {
    drawSkull(p, 21, 5, { size: 13, yaw: -0.7, pitch: -0.2, base: -0.4 });
    for (const [x, y] of [[6, 14], [6, 17], [7, 20], [8, 23]]) for (let j = 0; j < 9; j++) p.set(x + j, y - Math.round(Math.sin((j / 9) * 3.14) * 2.4), BONE[j < 5 ? 4 : 3]);
    p.rect(5, 12, 2, 14, BONE[3]);
  }
  return p;
}

/** Laub, dicht an dicht und halb verfault; 2: eine Hand ragt heraus */
function litter(k: number): Pix {
  const rng = mulberry32(1921 + k);
  const p = rows([GRAS[0], GRAS[1], LAUB[0], LAUB[1]], 1923 + k, (_x, _y, r) => r * 3);
  for (let i = 0; i < 74; i++) {
    const x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * TILE),
      c = Math.floor(rng() * 4),
      flip = rng() < 0.5 ? 1 : -1;
    const put = (a: number, b: number, t: number): void => p.set((x + a * flip + 64) % TILE, (y + b + 64) % TILE, LAUB[clamp(t, 0, 5)]);
    put(0, 0, c);
    put(1, 0, c + 1);
    put(2, 0, c);
    put(1, -1, c + (rng() < 0.3 ? 2 : 1));
    put(1, 1, c - 1);
    put(0, 1, c - 1);
    put(-1, 1, 0);
  }
  if (k === 2) {
    p.disc(16, 17, 8, 7, LAUB[0]);
    grasp(p, 10, 8);
    pool(p, 1929, 17, 20, 5, 2.4, 3);
  }
  return p;
}

/** Die Wege sind mit zerstoßenen Knochen bestreut */
function gravel(k: number): Pix {
  const rng = mulberry32(1931 + k);
  const n = tileNoise(1935, 5, 5);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, NACHT[clamp(Math.round(0.7 + n((x + 0.5) / TILE, (y + 0.5) / TILE) * 1.5 + (rng() - 0.5) * 1.3), 0, 3)]);
  for (let i = 0; i < 30; i++) {
    const x = rng() * TILE,
      y = rng() * TILE,
      a = rng() * 3.14,
      l = 1 + rng() * 5 * (i < 8 ? 1 : 0.4),
      t = i < 8 ? 3 : 1 + Math.floor(rng() * 2);
    for (let j = 0; j < l; j++) {
      const X = Math.floor(x + Math.cos(a) * j) & 31,
        Y = Math.floor(y + Math.sin(a) * j) & 31;
      p.set(X, (Y + 1) & 31, NACHT[0]);
      p.set(X, Y, BONE[t]);
    }
  }
  if (k) {
    drawSkull(p, 22, 15, { size: 13, yaw: 0.8, pitch: -0.3, jaw: false, base: -0.6 });
    pool(p, 1938, 12, 11, 7, 5, 6);
  }
  return p;
}

/** Dornenhecke: daumendicke schwarze Ranken mit Stacheln, darin hängt noch, wer hindurch wollte; top = von oben gesehen */
function hedge(top: boolean): Pix {
  const rng = mulberry32(top ? 1942 : 1941);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, DORN[(x * 5 + y * 3) % 11 === 0 ? 1 : 0]);
  const at = (x: number, y: number, c: Col): void => p.set(Math.floor(x + 640) & 31, top ? Math.floor(y + 640) & 31 : clamp(Math.floor(y), 0, 31), c);
  const cane = (x: number, y: number, a: number, l: number, w: number, t: number): void => {
    for (let j = 0; j < l; j++) {
      x += Math.cos(a) * 0.8;
      y += Math.sin(a) * 0.8;
      a += Math.sin(j * 0.21 + x) * 0.09;
      const nx = -Math.sin(a),
        ny = Math.cos(a);
      const up = ny > 0 ? -1 : 1;
      for (let q = -w; q <= w; q += 0.5) at(x + nx * q, y + ny * q, DORN[clamp(Math.round(t + q * up * 0.9 * 1.4), 0, 5)]);
      if (j % 9 === 4) {
        const s = j % 18 === 4 ? 1 : -1;
        for (let e = 0; e < 5; e++) for (let q = 0; q < 2.4 - e * 0.6; q++) at(x + nx * s * (w + e) + Math.cos(a) * (e * 0.5 + q), y + ny * s * (w + e) + Math.sin(a) * (e * 0.5 + q), DORN[e > 2 ? 5 : 4]);
      }
    }
  };
  // hinten dünn und dunkel, vorn dick
  for (let k = 0; k < 9; k++) cane(rng() * 32, rng() * 32, rng() * 6.28, 34, 0.5, 1.4);
  for (let k = 0; k < 5; k++) cane(rng() * 32, top ? rng() * 32 : 33, top ? rng() * 6.28 : -1.57 + (rng() - 0.5) * 1.5, 46, 1.2, 2.6);
  if (!top) {
    // ein Arm steckt darin, daneben Fetzen
    p.capsule(24, 8, 21, 17, 1.9, 1.6, HAUT);
    limp(p, 16, 15, true);
    for (let j = 0; j < 11; j++) for (let i = 0; i < 6 - (j >> 1); i++) p.set(4 + i + (j & 1), 11 + j, LUMPEN[2][clamp(3 - (i >> 1) - (j > 6 ? 1 : 0), 0, 4)]);
    cane(12, 33, -1.1, 40, 1.2, 3);
    run(p, 1944, 20, 25, 6, 2);
    run(p, 1945, 6, 20, 7, 2);
    for (let x = 0; x < TILE; x++) p.set(x, 31, DORN[0]);
  }
  return p;
}

/** Gartenmauer, von totem Wein umklammert; ein paar Blätter hängen noch */
function gardenWall(kind: number): Pix {
  const p = bricks(1951 + kind, NACHT, 16, 8, 0.16, 3);
  const rng = mulberry32(1955 + kind);
  for (let k = 0; k < (kind ? 13 : 6); k++) {
    let x = rng() * TILE,
      a = -1.57;
    for (let y = 31; y >= 0; ) {
      a += (rng() - 0.5) * 0.9;
      a += (-1.57 - a) * 0.12;
      x += Math.cos(a) * 0.9;
      y += Math.sin(a) * 0.9;
      const X = Math.floor(x + 640) & 31;
      p.set(X, y, DORN[3]);
      p.set((X + 1) & 31, y, DORN[1]);
      if (rng() < 0.1) {
        const c = 2 + Math.floor(rng() * 3);
        p.set((X + 2) & 31, y, LAUB[c]);
        p.set((X + 3) & 31, y, LAUB[c - 1]);
        p.set((X + 2) & 31, y + 1, LAUB[c - 1]);
      }
    }
  }
  if (!kind) handprint(p, 17, 8, false, 9);
  return p;
}
function gardenTop(): Pix {
  const p = gardenWall(1);
  ledge(p, 0, NACHT, [5, 5, 4, 3, 1, 0]);
  for (let x = 15; x < TILE; x += 16) p.rect(x, 0, 1, 5, NACHT[0]);
  // Eisenspitzen, in denen Haare hängen
  for (let x = 3; x < TILE; x += 8) {
    for (let y = 6; y < 15; y++) p.set(x, y, IRON[4]);
    p.rect(x - 1, 7, 3, 1, IRON[3]);
  }
  for (let y = 9; y < 22; y++) for (const x of [11, 12, 14]) if (y < 20 - (x % 3) * 2) p.set(x + Math.round(Math.sin(y * 0.5 + x)), y, WOOD[1 + (x & 1)]);
  run(p, 1961, 19, 13, 11, 2);
  return p;
}

/** Grab: Seite (untere Hälfte) und Deckplatte – von innen aufgestemmt */
function tomb(top: boolean): Pix {
  if (top) {
    const p = slabs(1965, 0, NACHT, 3, 0, 3);
    for (let i = 3; i < 28; i++) for (const [x, y] of [[i, 3], [i, 27], [3, i], [27, i]]) p.set(x, y, NACHT[1]);
    // das Loch, aus dem eine Hand greift
    for (let y = 6; y < 27; y++) for (let x = 5; x < 27; x++) if (Math.hypot((x - 15.5) / 9, (y - 16) / 9.6) + (rauh(x * 0.4, y * 0.4, 3) - 0.5) * 0.5 < 1) p.set(x, y, LEER);
    for (const [x0, y0, x1, y1] of [[7, 8, 1, 2], [24, 9, 30, 3], [23, 24, 29, 30], [8, 24, 2, 29]]) p.line(x0, y0, x1, y1, NACHT[0]);
    p.capsule(15, 27, 15.5, 20, 2.6, 2.2, HAUT);
    grasp(p, 10, 8);
    pool(p, 1968, 21, 22, 4, 3, 4);
    return p;
  }
  const p = bricks(1966, NACHT, 32, 16, 0.1, 1);
  ledge(p, 16, NACHT, [5, 4, 1]);
  ledge(p, 29, NACHT, [4, 2, 0]);
  inscribe(p, 5, 21, 'MORIOR', NACHT[5], NACHT[0]);
  run(p, 1967, 25, 16, 12, 2);
  return p;
}

function alley(k: number): Pix {
  const p = cobble(1971 + k, NACHT, 5 + (k === 2 ? 1 : 0), 1, 3);
  if (k === 2) {
    // es ist in den Fugen gelaufen
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const i = (y * TILE + x) * 4;
      if (p.d[i] + p.d[i + 1] < 62 && rauh(x * 0.16, y * 0.16, 5) > 0.36) p.set(x, y, BLUT[2 + ((x + y) % 5 === 0 ? 1 : 0)]);
    }
    pool(p, 1977, 17, 14, 6, 5, 6);
  }
  return p;
}

/**
 * Erdgeschoss eines Hauses: 0 = vernageltes Fenster, durch das etwas späht, 1 = Tür mit dem Kreuz der Verlorenen, 2 = der Laden des
 * Schlachters, 3 = aufgebrochene Tür, 4 = Mauer, an der sich einer entlanggetastet hat
 */
function house(kind: number): Pix {
  const p = bricks(1981 + kind, NACHT, 16, 8, 0.14, 3);
  const boards = (list: [number, number, number, number][]): void => {
    for (const [x0, y0, x1, y1] of list) {
      p.capsule(x0, y0 + 0.8, x1, y1 + 0.8, 2, 2, [WOOD[0]]);
      p.capsule(x0, y0, x1, y1, 1.8, 1.8, WOOD.slice(1, 5));
      for (const [x, y] of [[x0 + 1, y0], [x1 - 1, y1]]) p.set(x, y, IRON[4]);
    }
  };
  if (kind === 0) {
    p.rect(8, 8, 16, 15, NACHT[1]);
    p.rect(9, 9, 14, 13, LEER);
    for (const x of [13, 18]) {
      p.rect(x, 14, 2, 1, emi('#d8962c'));
      p.set(x, 15, emi('#6a3a0c'));
    }
    p.rect(15, 9, 1, 4, WOOD[2]);
    boards([[7, 11, 25, 9], [6, 18, 25, 20]]);
    ledge(p, 23, NACHT, [5, 3, 0], 7, 25);
    run(p, 1986, 11, 21, 9, 3);
  } else if (kind === 1) {
    arch(p, 16, 10, 13, 32, [NACHT[5], NACHT[3], NACHT[0]], (x, y) => WOOD[x % 4 === 0 ? 0 : (x * 5 + y) % 13 === 0 ? 1 : 2]);
    for (let y = 9; y < 28; y++) for (let x = 14; x < 18; x++) if (rauh(x * 0.5, y * 0.4, 3) > 0.2) p.set(x, y, BLUT[3]);
    for (let y = 14; y < 18; y++) for (let x = 8; x < 24; x++) if (rauh(x * 0.4, y * 0.5, 4) > 0.2) p.set(x, y, BLUT[3]);
    for (const x of [9, 14, 17, 21]) run(p, 1987 + x, x, 17 + (x & 1) * 9, x & 1 ? 4 : 10, 2);
    boards([[5, 24, 27, 21]]);
  } else if (kind === 2) {
    // hinter der Scheibe hängen sie am Haken
    p.rect(2, 5, 28, 21, WOOD[0]);
    p.rect(3, 6, 26, 19, hex('#120905'));
    for (let y = 6; y < 25; y++) for (let x = 3; x < 29; x++) if (rauh(x * 0.16, y * 0.13, 8) + (y - 6) * 0.018 > 0.72) p.set(x, y, TRUEB[0]);
    p.rect(3, 8, 26, 1, IRON[3]);
    // ein Rumpf, ein Bein, ein Arm
    p.rect(8, 8, 1, 3, IRON[4]);
    p.capsule(8.5, 13, 8.5, 19, 3.6, 2.8, HAUT);
    for (const y of [13, 15, 17]) p.rect(6, y, 5, 1, BLUT[3]);
    p.disc(8.5, 11, 1.8, 1.2, BLUT[3]);
    p.rect(17, 8, 1, 3, IRON[4]);
    p.capsule(17.5, 13, 16.5, 21, 2.4, 1.4, HAUT);
    p.capsule(16.5, 21.5, 19, 23, 1.3, 1, HAUT);
    p.disc(17.5, 11.6, 2, 1.2, BLUT[4]);
    p.rect(24, 8, 1, 4, IRON[4]);
    p.capsule(24.5, 13, 24.5, 18, 1.5, 1.3, HAUT);
    p.disc(24.5, 20, 1.6, 2, HAUT[4]);
    for (const x of [15, 22]) p.rect(x, 6, 1, 19, WOOD[2]);
    ledge(p, 25, WOOD, [4, 2, 0], 1, 31);
    run(p, 1989, 8, 24, 7, 3);
    run(p, 1990, 18, 24, 5, 2);
  } else if (kind === 3) {
    arch(p, 16, 10, 13, 32, [NACHT[5], NACHT[3], NACHT[0]], () => LEER);
    // was von der Tür noch in den Angeln hängt
    for (let y = 7; y < 32; y++) for (let x = 8; x < 24; x++) if (x < 12 + Math.sin(y * 1.1) * 1.6 + (y > 24 ? 3 : 0) || (y < 11 && x > 18 + ((y * 3) % 4))) if (inArch(x + 0.5, y + 0.5, 16, 7, 13)) p.set(x, y, WOOD[x % 4 === 0 ? 0 : 2]);
    p.rect(18, 17, 2, 1, emi('#d8962c'));
    p.rect(21, 17, 1, 1, emi('#d8962c'));
    pool(p, 1992, 17, 31, 8, 3, 0);
    handprint(p, 23, 9, true, 10);
  } else {
    handprint(p, 2, 7, false, 5);
    handprint(p, 12, 10, true, 9);
    handprint(p, 22, 13, false, 14);
    claw(p, 20, 2, 9, 2, NACHT[4], NACHT[0]);
  }
  return p;
}

/** Obergeschoss: Fachwerk, von dem der Putz fällt; 0 = Streben, 1 = eingeschlagenes Fenster, 2 = ein Laden hängt noch, 3 = Licht, und einer hängt davor */
function storey(kind: number): Pix {
  const PUTZ = ramp('#090d18', '#141b2e', '#232c43', '#374259');
  const p = rows(PUTZ, 1991 + kind, (x, y, r) => 2 + (r < 0.1 ? -1 : r > 0.93 ? 1 : 0) - (y > 26 ? 0.7 : 0) - ((x * 3 + y) % 37 === 0 ? 1 : 0));
  // wo der Putz ab ist, sieht man das Geflecht
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) if (rauh(x * 0.14 + kind * 3, y * 0.14, 6) > 0.7) p.set(x, y, WOOD[(y >> 1) & 1 ? 1 : (x >> 2) & 1 ? 2 : 0]);
  const beam = (x0: number, y0: number, x1: number, y1: number, w: number): void => p.capsule(x0, y0, x1, y1, w, w, WOOD.slice(0, 4));
  for (const y of [1, 30]) ledge(p, y - 1, WOOD, [3, 2, 0]);
  for (const x of [1, 30]) for (let y = 0; y < TILE; y++) [3, 1, 0].forEach((i, k) => p.set(x - 1 + k, y, WOOD[i]));
  if (kind === 0) {
    beam(3, 28, 15, 4, 1.6);
    beam(28, 28, 16, 4, 1.6);
    beam(3, 16, 28, 16, 1.4);
    run(p, 1996, 20, 2, 18, 3);
    return p;
  }
  p.rect(8, 6, 16, 19, WOOD[0]);
  p.rect(9, 7, 14, 17, WOOD[3]);
  p.rect(10, 8, 12, 15, LEER);
  if (kind === 1) {
    // Scherben, ein Vorhang weht heraus
    for (const [x, y, l] of [[10, 8, 5], [12, 8, 3], [20, 8, 6], [21, 16, 7], [10, 19, 4]]) for (let j = 0; j < l; j++) p.set(x + (j >> 2), y + j, MARMOR[4]);
    for (let y = 9; y < 27; y++) for (let x = 14; x < 19 + (y > 18 ? 2 : 0); x++) if (rauh(x * 0.5, y * 0.2, 4) > 0.24) p.set(x, y, LUMPEN[2][clamp(1 + ((x + (y >> 3)) % 3), 0, 4)]);
    run(p, 1997, 16, 18, 9, 3);
  } else if (kind === 2) {
    for (let y = 8; y < 26; y++) for (let x = 10; x < 17; x++) p.set(x + Math.floor((y - 8) / 6), y, WOOD[y % 3 === 0 ? 0 : 2]);
    claw(p, 11, 10, 12, 3, WOOD[4], WOOD[0]);
  } else {
    for (let y = 8; y < 23; y++) for (let x = 10; x < 22; x++) p.set(x, y, TRUEB[clamp(Math.floor(0.4 + rauh(x * 0.3, y * 0.2, 5) * 2 + (y > 15 ? 0.6 : 0)), 0, 3)]);
    const S = hex('#0a0503');
    p.rect(16, 8, 1, 4, S);
    p.disc(17.3, 13.4, 1.9, 2.2, S);
    p.capsule(16.4, 16, 16, 21, 2.2, 1.9, [S]);
    p.rect(13, 16, 1, 6, S);
    p.rect(19, 16, 1, 6, S);
    p.rect(10, 14, 12, 1, WOOD[0]);
  }
  ledge(p, 25, WOOD, [4, 2, 0], 6, 26);
  return p;
}

/** Traufe: Schieferschindeln, viele fehlen */
function shingles(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(2001);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, (y >> 2) & 1 ? WOOD[0] : LEER);
  for (let r = 0; r < 4; r++) {
    for (let k = 0; k < 4; k++) {
      const t = Math.floor(rng() * 3);
      if (rng() < 0.2) continue;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        const X = (k * 8 + x + (r & 1 ? 4 : 0)) % TILE;
        const cut = y > 5 && (x < 7 - y + 1 || x > y);
        p.set(X, r * 8 + y, NACHT[cut ? 0 : clamp(t + (y > 4 ? 1 : 0) + (x === 0 ? -1 : 0) - (y === 0 ? 1 : 0), 0, 5)]);
      }
    }
  }
  ledge(p, 28, WOOD, [3, 2, 1, 0]);
  return p;
}

function well(top: boolean): Pix {
  if (!top) {
    const p = bricks(2006, NACHT, 16, 8, 0.14, 2);
    ledge(p, 8, NACHT, [5, 5, 3, 0]);
    run(p, 2007, 5, 9, 15, 4);
    run(p, 2008, 13, 9, 9, 2);
    handprint(p, 19, 11, true, 8);
    return p;
  }
  // er ist voll: Hände, Haare, ein Gesicht
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, BLUT[rauh(x * 0.2, y * 0.3, 7) > 0.66 ? 2 : 1]);
  face(p, 4, 4, 1);
  grasp(p, 18, 9);
  for (let k = 0; k < 40; k++) bleed(p, 3 + ((k * 7) % 26), 15 + ((k * 5) % 9), 0.9);
  for (const [x, y, l] of [[3, 26, 9], [17, 24, 12], [22, 4, 7]]) p.rect(x, y, l, 1, BLUT[4]);
  return p;
}

// ---------------------------------------------------------------- Kabinett

const LEDER = [ramp('#080c1a', '#151f3a', '#28395e'), ramp('#150c08', '#33211a', '#543a2a'), [HAUT[1], HAUT[2], HAUT[4]], ramp('#171006', '#43310f', '#735624')];
/** Regal: 0 = Bücher, in Haut gebunden, 1 = dazwischen, was in Gläsern schwimmt, 2 = Köpfe */
function shelf(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(2011 + kind * 5);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, WOOD[(x * 5 + y) % 9 === 0 ? 1 : 0]);
  /** Glas mit trübem Licht darin; was = 0 Hand, 1 Augen, 2 Herz */
  const jar = (x: number, y: number, was: number): void => {
    const G = was === 1 ? ramp('#0c1c38', '#16305c', '#2a4f88').map((c) => emi(c)) : TRUEB;
    for (let j = 0; j < 11; j++) for (let i = 0; i < 9; i++) p.set(x + i, y + j, j === 0 ? BRONZE[4] : j === 1 ? BRONZE[2] : i === 0 || i === 8 || j === 10 ? MARMOR[3] : G[(i + j) % 5 === 0 ? 1 : 0]);
    if (was === 0) p.stamp(x + 2, y + 3, ['d.d.d', 'dcdcd', 'dddcc', '.ddc.', '.ddb.', '.rr..'], { b: HAUT[2], c: HAUT[3], d: HAUT[5], r: BLUT[3] });
    else if (was === 1) for (const [a, b] of [[3, 4], [6, 5], [2, 7], [5, 8]]) {
      p.disc(x + a, y + b, 1.6, 1.6, ELFENBEIN[4]);
      p.set(x + a - 0.5, y + b - 0.5, SCHWARZ);
    }
    else {
      p.ball(x + 4.5, y + 6, 2.6, 3, BLUT);
      p.rect(x + 4, y + 2, 1, 2, BLUT[4]);
    }
    p.set(x + 1, y + 3, ELFENBEIN[4]);
  };
  for (const y0 of [0, 16]) {
    if (kind === 1 && y0 === 0) {
      jar(2, 2, 0);
      jar(12, 2, 1);
      jar(22, 2, 2);
    } else if (kind === 2 && y0 === 16) {
      for (const [x, k] of [[2, 1], [17, 0]]) {
        p.disc(x + 6.5, 23, 7, 7, hex('#120c0e'));
        const q = new Pix(TILE, TILE);
        face(q, x, 15, k);
        for (let y = 16; y < 29; y++) for (let i = 0; i < TILE; i++) if (q.d[(y * TILE + i) * 4 + 3]) p.d.set(q.d.subarray((y * TILE + i) * 4, (y * TILE + i) * 4 + 4), (y * TILE + i) * 4);
      }
    } else {
      for (let x = 2; x < 30; ) {
        const w = 2 + Math.floor(rng() * 3),
          h = 8 + Math.floor(rng() * 5);
        const c = LEDER[Math.floor(rng() * 4)];
        const lean = rng() < 0.14;
        for (let y = 0; y < h; y++) for (let k = 0; k < w; k++) p.set(x + k + (lean ? Math.floor((h - y) / 4) : 0), y0 + 13 - h + y, c[k === 0 ? 2 : k === w - 1 ? 0 : 1]);
        if (h > 10) p.rect(x, y0 + 10, w, 1, GOLD[2]);
        x += w + (rng() < 0.2 ? 3 : lean ? 2 : 0);
      }
    }
    ledge(p, y0 + 13, WOOD, [4, 2, 0]);
  }
  run(p, 2016 + kind, 7 + kind * 6, 14, 13, 3);
  for (const x of [0, 31]) for (let y = 0; y < TILE; y++) p.set(x, y, WOOD[x ? 0 : 3]);
  return p;
}

/** Eine Uhr an der Wand. Ihr Zifferblatt ist eine Gesichtshaut, die Zeiger sitzen in der Nase */
function clock(p: Pix, cx: number, cy: number, r: number, h: number, m: number, R = GOLD): void {
  p.disc(cx + 0.6, cy + 1, r + 1.6, r + 1.6, hex('#0a0605'));
  p.disc(cx, cy, r + 1.4, r + 1.4, R[1]);
  p.disc(cx - 0.4, cy - 0.4, r + 0.8, r + 0.8, R[3]);
  p.disc(cx, cy, r, r, HAUT[3]);
  p.disc(cx - 0.4, cy - 0.5, r - 0.9, r - 0.8, HAUT[4]);
  if (r > 3.4) {
    for (const s of [-1, 1]) p.disc(cx + s * r * 0.42, cy - r * 0.24, r * 0.2, r * 0.17, SCHWARZ);
    p.disc(cx, cy + r * 0.52, r * 0.26, r * 0.27, SCHWARZ);
  }
  for (let k = 0; k < 12; k += 1) p.set(cx + Math.sin(k * 0.5236) * (r - 0.6), cy - Math.cos(k * 0.5236) * (r - 0.6), k % 3 ? HAUT[1] : BLUT[3]);
  p.line(cx, cy, cx + Math.sin(h * 0.5236) * r * 0.5, cy - Math.cos(h * 0.5236) * r * 0.5, IRON[4]);
  p.line(cx, cy, cx + Math.sin(m * 0.1047) * r * 0.85, cy - Math.cos(m * 0.1047) * r * 0.85, IRON[4]);
  p.set(cx, cy, BLUT[4]);
}
const panelling = (seed: number): Pix => {
  const p = rows(WOOD, seed, (x, _y, r) => (x % 16 === 0 ? 0 : x % 16 === 1 ? 2.4 : 1.1) + (r < 0.1 ? -1 : r > 0.92 ? 1 : 0));
  ledge(p, 0, WOOD, [3, 1, 0]);
  return p;
};
/** Uhrenwand: 0 und 2 Gesichter in Rahmen, 1 ein Kasten, in dem ein Herz das Pendel ist */
function clocks(kind: number): Pix {
  const p = panelling(2021 + kind);
  if (kind === 0) {
    clock(p, 9, 10, 6.4, 3, 40);
    clock(p, 23, 12, 7, 10, 8, BRONZE);
    clock(p, 10, 25, 4.6, 7, 22, BRONZE);
    clock(p, 23, 26, 3.6, 1, 52);
    run(p, 2026, 8, 17, 6, 2);
    run(p, 2027, 24, 20, 10, 2);
  } else if (kind === 1) {
    p.rect(8, 1, 16, 30, WOOD[0]);
    p.rect(9, 2, 14, 28, WOOD[3]);
    p.rect(11, 3, 10, 26, LEER);
    clock(p, 16, 9, 5, 11, 58);
    p.rect(16, 15, 1, 7, IRON[4]);
    p.ball(16.5, 24, 3, 3.4, BLUT);
    p.set(15, 22, BLUT[5]);
    run(p, 2028, 16, 27, 5, 2);
    for (const [x, y] of [[4, 9], [28, 20]]) clock(p, x, y, 2.8, 5, 15, BRONZE);
  } else {
    clock(p, 16, 14, 9.4, 8, 35, BRONZE);
    // aufgespannt: die Haut ist mit Nägeln befestigt
    for (let k = 0; k < 6; k++) p.disc(16 + Math.cos(k * 1.047) * 10, 14 + Math.sin(k * 1.047) * 10, 1.1, 1.1, GOLD[4]);
    run(p, 2029, 12, 18, 12, 2);
    run(p, 2030, 19, 18, 9, 2);
    clock(p, 4, 26, 3, 2, 12);
    clock(p, 28, 27, 2.6, 9, 44);
  }
  return p;
}

/** Fischgrätparkett; kind 1: hier wurde einer fortgeschleift */
function parquet(kind: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(2031);
  const tone = Array.from({ length: 64 }, () => rng());
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const half = x % 16 < 8;
    const d = half ? y + (x % 16) : y + 15 - (x % 16);
    const b = Math.floor((d % 32) / 4);
    const e = d % 4;
    p.set(x, y, WOOD[clamp((e === 0 ? 0 : 1) + (tone[b + (x >> 3) * 8] > 0.6 ? 1 : 0) + (x % 8 === 0 ? -1 : 0) + (rng() < 0.08 ? 1 : 0), 0, 5)]);
  }
  if (kind) {
    pool(p, 2032, 14, 13, 8, 6);
    for (const x of [9, 12, 17, 20]) for (let y = 14; y < 32; y++) if ((x * 3 + y * 5) % 6 > 1) bleed(p, x + (y >> 4), y, 0.75);
  }
  return p;
}
function beams(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(2041);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const e = y % 16;
    p.set(x, y, WOOD[e < 6 ? clamp((e === 0 ? 4 : e === 5 ? 0 : 3) - (rng() < 0.2 ? 1 : 0), 0, 5) : x % 8 === 7 || rng() < 0.08 ? 0 : 1]);
  }
  return p;
}
/** Tisch des Uhrmachers: hier nimmt er sie auseinander */
function desk(top: boolean): Pix {
  if (!top) {
    const p = rows(WOOD, 2051, (x, y, r) => (y < 16 ? 0 : y < 19 ? 4 - (y - 16) : x % 16 === 0 ? 0 : x % 16 === 1 ? 3 : y > 29 ? 0 : 1) - (r < 0.1 ? 1 : 0));
    run(p, 2053, 5, 17, 13, 4);
    run(p, 2054, 14, 17, 8, 2);
    run(p, 2055, 23, 17, 11, 3);
    return p;
  }
  const p = rows(WOOD, 2052, (x, y, r) => (y % 11 === 0 ? 0 : 2 + (r < 0.12 ? 1 : r > 0.85 ? -1 : 0) + (x === 0 ? 1 : 0)));
  pool(p, 2056, 16, 16, 13, 11);
  // ein Arm, festgeschnallt; Säge und Messer
  p.capsule(3, 9, 15, 11, 3, 2.4, HAUT);
  p.capsule(15, 11, 23, 9, 2.3, 1.8, HAUT);
  p.stamp(23, 5, ['ddd.', '.ddd', 'dddd', 'cddd', '.ccc'], { c: HAUT[3], d: HAUT[5] });
  p.disc(3, 9, 2, 3, BLUT[4]);
  p.set(3, 9, HAUT[5]);
  for (const x of [10, 19]) p.rect(x, 5, 2, 10, BRONZE[2]);
  p.rect(5, 21, 15, 3, IRON[4]);
  for (let x = 5; x < 20; x += 2) p.set(x, 24, IRON[3]);
  p.rect(20, 20, 5, 4, WOOD[4]);
  p.rect(9, 28, 9, 1, IRON[4]);
  p.rect(18, 27, 4, 2, WOOD[4]);
  drawGear(p, 27, 27, 3.6, 8, 0, GOLD, 0.2);
  return p;
}

// ---------------------------------------------------------------- Kerzengang und Sandkammer

/** Nische: 0 = Kerzen auf einem Schädel, 1 = ein Haupt unter Dornen, 2 = Hände, die aus der Mauer greifen */
function niche(kind: number): Pix {
  const p = bricks(2061 + kind, TIEF, 32, 16, 0.1, 2);
  arch(p, 16, 11, 14, 28, [TIEF[5], TIEF[4], TIEF[0]], (x, y) => (kind === 0 && Math.hypot(x - 16, y - 14) < 9 ? hex('#1d1008') : LEER));
  ledge(p, 28, TIEF, [5, 4, 2, 0], 3, 29);
  if (kind === 0) {
    drawSkull(p, 16, 12, { size: 17, pitch: 0.15 });
    for (const [x, h] of [[10, 9], [15, 6], [20, 8]]) {
      for (let y = 0; y < h; y++) [3, 2, 1].forEach((i, k) => p.set(x + k, 14 - y + (x === 15 ? -1 : 1), ELFENBEIN[i]));
      const y = 13 - h + (x === 15 ? -1 : 1);
      p.set(x + 1, y + 1, FLAMME[1]);
      p.set(x + 1, y, FLAMME[2]);
      p.set(x + 1, y - 1, FLAMME[1]);
    }
    // das Wachs läuft ihm in die Augen
    for (const [x, l] of [[11, 9], [13, 5], [20, 11], [21, 6]]) p.rect(x, 15, 1, l, ELFENBEIN[2]);
  } else if (kind === 1) {
    face(p, 10, 9, 1);
    for (let k = 0; k < 26; k++) {
      const a = 3.3 + k * 0.105;
      p.set(16.5 + Math.cos(a) * 7, 15 + Math.sin(a) * 6.4, DORN[k & 1 ? 5 : 3]);
      if (k % 4 === 0) p.set(16.5 + Math.cos(a) * 8.6, 15 + Math.sin(a) * 8, DORN[5]);
    }
    for (const x of [12, 16, 20]) run(p, 2064 + x, x, 10, 7 + (x & 3), 1);
    pool(p, 2065, 16, 27, 8, 2, 0);
    run(p, 2066, 14, 28, 4, 3);
  } else {
    p.capsule(12, 28, 12, 19, 2.4, 2, HAUT);
    p.capsule(21, 28, 20, 21, 2.2, 1.8, HAUT);
    grasp(p, 6, 8);
    grasp(p, 15, 11, true);
    run(p, 2067, 11, 26, 6, 3);
  }
  return p;
}

/** Sand der Zeit – fein gemahlen, was die Uhr übrig lässt; 1: Rippen, 2: eine Hand */
function sand(k: number): Pix {
  const p = new Pix(TILE, TILE);
  const n = tileNoise(2071, 3, 3),
    f = tileNoise(2072, 9, 9);
  const rng = mulberry32(2073 + k);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const u = (x + 0.5) / TILE,
      v = (y + 0.5) / TILE;
    const w = Math.sin((y + n(u, v) * 13) * 0.7854);
    p.set(x, y, SAND[clamp(Math.round(2.1 + w * 0.9 + (f(u, v) - 0.5) * 1.6 + (rng() - 0.5) * 0.9), 0, 5)]);
  }
  if (k === 1) {
    p.rect(5, 15, 22, 2, BONE[3]);
    for (let r = 0; r < 6; r++) for (let j = 0; j < 8; j++) for (const s of [-1, 1]) p.set(8 + r * 3.4 + Math.sin(j * 0.4) * 2, 16 + s * j, BONE[j > 5 ? 2 : s < 0 ? 5 : 4]);
  } else if (k === 2) {
    p.disc(16, 17, 8, 7, SAND[1]);
    grasp(p, 10, 9);
    pool(p, 2075, 17, 21, 5, 2, 3);
  }
  return p;
}

/** Mauer der Sandkammer: am Fuß angeweht; kind 1: aus einer Fuge rieselt es rot */
function sandWall(kind: number): Pix {
  const p = bricks(2081 + kind, TIEF, 32, 16, 0.12, 3);
  const rng = mulberry32(2085 + kind);
  if (kind) {
    p.rect(15, 4, 8, 3, LEER);
    fingers(p, 14, 3, true);
  } else claw(p, 9, 3, 15, 2, TIEF[5], TIEF[0]);
  for (let x = 0; x < TILE; x++) {
    const h = 5 + Math.sin(x * 0.196 + 1) * 3 + Math.sin(x * 0.393) * 1.6 + (kind ? Math.max(0, 9 - Math.abs(x - 19) * 0.9) : 0);
    for (let y = 0; y < h; y++) p.set(x, 31 - y, SAND[clamp(Math.round((y > h - 2 ? 4 : 2.2) + (rng() - 0.5)), 0, 5)]);
  }
  if (kind) {
    for (let y = 7; y < 20; y++) for (const x of [18, 19, 20]) if (rng() < 0.75) p.set(x, y, x === 19 ? BLUT[3] : SAND[3 + Math.floor(rng() * 3)]);
    pool(p, 2087, 19, 23, 5, 4, 4);
  }
  return p;
}

// ---------------------------------------------------------------- Altäre

/** Deckplatte 64 × 64 und Seite (untere Hälfte) des Altars im Hauptraum n */
function altar(n: number): [Pix, Pix] {
  const p = new Pix(64, 64);
  const g = tileNoise(2091 + n, 5, 5);
  const field = n === 1 ? IRON : n === 3 ? NACHT : MARMOR;
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const e = Math.min(x, 63 - x, y, 63 - y);
      const up = x === e || y === e;
      const dx = x + 0.5 - 32,
        dy = y + 0.5 - 32,
        r = Math.hypot(dx, dy);
      const a = Math.atan2(dx, -dy);
      let c: Col = field[clamp((n === 3 ? 3 : 2) + (g(x / 64, y / 64) > 0.6 ? 1 : 0) - (g(y / 64, x / 64) < 0.3 ? 1 : 0), 0, field.length - 1)];
      if (e < 4) c = e === 0 ? NACHT[up ? 5 : 2] : e === 1 ? GOLD[up ? 4 : 3] : e === 2 ? GOLD[2] : NACHT[0];
      else if (n === 0 || n === 3) {
        // Zifferblatt – im Garten das einer Sonnenuhr, dessen Stunden nur auf der einen Hälfte stehen
        if (r > 25 && r < 27.4) c = GOLD[clamp(Math.round(3.2 - (dx + dy) * 0.05), 1, 5)];
        else if (r > 14.5 && r < 15.6) c = GOLD[2];
        else if (r <= 25 && r > 15.6) {
          const h = (Math.round((a / 6.28318) * 12) + 12) % 12;
          const b = a - (h / 12) * 6.28318;
          const on = n === 0 || h <= 4 || h >= 8;
          if (on && inNumeral(h || 12, Math.sin(b) * r, 20.4 - Math.cos(b) * r, 7)) c = GOLD[5];
          else c = MARMOR[1];
        } else if (n === 3 && r <= 14.5 && dy < 6) {
          const q = (((a / 6.28318) * 24) % 1 + 1.5) % 1;
          if (Math.abs(q - 0.5) * r * 0.26 < 0.6) c = GOLD[3];
        }
      }
      p.set(x, y, c);
    }
  }
  if (n === 0) sign(p, 32, 32, 12.5, 0, GOLD[5], GOLD[4], GOLD[2]);
  else if (n === 1) {
    drawGear(p, 32, 32, 26, 28, 8, BRONZE, 0.1);
    drawGear(p, 32, 32, 14, 18, 6, GOLD, 0.05);
    p.disc(32, 32, 4.5, 4.5, IRON[1]);
  } else if (n === 2) {
    for (const [r, t] of [[26, 4], [19.5, 3], [13, 4]]) for (let k = 0; k < 220; k++) {
      const a = (k / 220) * 6.28318;
      for (const o of [0, 1]) p.set(32 + Math.cos(a) * (r - o), 32 + Math.sin(a) * (r - o), GOLD[t - o]);
    }
    for (const [r, a, s] of [[26, 0.6, 3], [19.5, 2.4, 2.4], [13, 4.2, 2], [26, 3.9, 2], [19.5, 5.4, 1.8]]) p.ball(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, s, s, [MARMOR[3], MARMOR[4], MARMOR[5], ELFENBEIN[4]]);
    sign(p, 32, 32, 9, 2, GOLD[5], GOLD[4], GOLD[3]);
  } else {
    // der Schattenstab
    p.line(32, 32, 32, 12, GOLD[5]);
    p.line(33, 32, 33, 14, GOLD[2]);
    p.disc(32.5, 32.5, 2.6, 2.6, GOLD[4]);
  }
  // was darauf geschah
  pool(p, 2101 + n, 32, 32, 13, 11, 14);
  for (const [x, y, l] of [[20, 40, 23], [43, 38, 25], [31, 44, 19]]) for (let j = 0; j < l; j++) for (let k = 0; k < 3; k++) if (rauh(k + x, j * 0.3, n) > 0.2) bleed(p, x + k + Math.round(Math.sin(j * 0.3 + n)), y + j, 0.95);
  const s = bricks(2095 + n, n === 1 ? IRON : NACHT, 32, 16, 0.06, 0);
  ledge(s, 16, NACHT, [5, 3]);
  ledge(s, 18, GOLD, [4, 2]);
  for (let y = 20; y < 29; y++) for (let x = 0; x < TILE; x++) s.set(x, y, (n === 1 ? IRON : MARMOR)[(x * 5 + y * 3) % 17 === 0 ? 2 : 1]);
  for (const x of [8, 24]) sign(s, x, 24.5, 4.2, n, GOLD[5], GOLD[4], GOLD[2]);
  for (const x of [0, 16]) s.rect(x, 20, 1, 9, GOLD[2]);
  ledge(s, 29, NACHT, [4, 2, 0]);
  run(s, 2105 + n, 4, 16, 13, 4);
  run(s, 2110 + n, 13, 16, 9, 2);
  run(s, 2115 + n, 27, 16, 11, 3);
  return [s, p];
}

export function totenuhrTiles(list: Pix[]): void {
  const put = (at: number, ps: Pix[]): void => ps.forEach((p, k) => (list[at + k] = p));
  const split = (p: Pix, at: number, w: number, h: number): void => {
    for (let r = 0; r < h; r++) for (let k = 0; k < w; k++) {
      const q = new Pix(TILE, TILE);
      for (let y = 0; y < TILE; y++) q.d.set(p.d.subarray(((r * TILE + y) * p.w + k * TILE) * 4, ((r * TILE + y) * p.w + (k + 1) * TILE) * 4), y * TILE * 4);
      list[at + r * w + k] = q;
    }
  };
  put(T.TU_PFL, [0, 1, 2, 3].map(paving));
  put(T.TU_GOSSE, [0, 1, 2, 3].map(gutter));
  for (let k = 0; k < 16; k++) list[T.TU_WET + k] = puddle(k);
  floorDial(list);
  put(T.TU_WALL, [wall(0), wall(1), wall(2)]);
  put(T.TU_SOCKEL, [0, 1, 2].map(plinth));
  put(T.TU_LISENE, [pilaster(false), pilaster(true)]);
  put(T.TU_BLIND, [0, 1, 2].map(blind));
  put(T.TU_LICHT, [...lancet(true), ...lancet(false)]);
  put(T.TU_FRIES, [0, 1, 2].map(frieze));
  list[T.TU_STONE] = bricks(1773, TIEF, 32, 16, 0.1, 3);
  list[T.TU_CAP] = rows(NACHT, 1774, (x, y, r) => (x === 0 || y === 0 ? 5 : x === 31 || y === 31 ? 1 : 3 + (r < 0.1 ? 1 : r > 0.88 ? -1 : 0)));
  list[T.TU_RETAIN] = retain();
  list[T.TU_STEP] = rows(NACHT, 1776, (x, y, r) => (y % 8 === 0 ? 1 : y % 8 === 7 ? 5 : y % 8 > 1 && x % 16 === 15 ? 1 : 3) + (r < 0.1 ? 1 : r > 0.86 ? -1 : 0));
  list[T.TU_RISER] = rows(NACHT, 1778, (x, y, r) => (y % 4 === 0 ? 4 : y % 4 === 3 ? 0 : x % 16 === 15 ? 0 : 2 - (r < 0.14 ? 1 : 0)));
  // ... und dieselbe Treppe, wo es die Stufen hinabgelaufen ist
  for (const at of [T.TU_STEP, T.TU_RISER]) {
    const p = new Pix(TILE, TILE, list[at].d.slice());
    for (let y = 0; y < TILE; y++) for (let x = 2; x < 30; x++) if (rauh(x * 0.21, y * 0.05, 3) > 0.52) bleed(p, x, y, 0.85);
    list[at + 1] = p;
  }
  list[T.TU_BALU] = balustrade();
  put(T.TU_PORTAL, lintel(4, -1, ['TEMPVS', 'EDAX']));
  put(T.TU_TOR, lintel(6, 0, ['VVLNERANT OMNES', 'VLTIMA NECAT']));
  put(T.TU_ARCH, lintel(2, 2));
  put(T.TU_BOG, lintel(3, -1));
  put(T.TU_HIMMEL, [heaven(0), heaven(1)]);
  put(T.TU_PFEIL, [0, 1, 2].map((k) => pier(k, NACHT, GOLD)));
  put(T.TU_HALLE, [0, 1, 2, 3].map(hallFloor));
  put(T.TU_WERK, [works(0), works(1)]);
  list[T.TU_EISEN] = plates();
  put(T.TU_GETRIEBE, [0, 1, 2].map(gearing));
  put(T.TU_ROST, [grate(0), grate(1)]);
  put(T.TU_ZIEGEL, [0, 1, 2, 3].map(brick));
  put(T.TU_DIELE, [planks(1855, false), planks(1856, true), planks(1855, false, true)]);
  put(T.TU_RINNE, [groove(-1), groove(1)]);
  put(T.TU_KISTE, [crate(false), crate(true)]);
  put(T.TU_MARM, [0, 1, 2, 3, 4, 5].map(skyFloor));
  put(T.TU_TAFEL, [0, 1, 2].map(chart));
  put(T.TU_KUPPEL, [coffer(false), coffer(true)]);
  put(T.TU_SAEUL, [0, 1, 2].map((k) => pier(k, MARMOR, GOLD, true)));
  put(T.TU_GRAS, [0, 1, 2].map(lawn));
  put(T.TU_LAUB, [0, 1, 2].map(litter));
  put(T.TU_KIES, [gravel(0), gravel(1)]);
  put(T.TU_HECKE, [hedge(false), hedge(true)]);
  put(T.TU_GARTEN, [gardenWall(0), gardenWall(1)]);
  list[T.TU_GARTENF] = gardenTop();
  put(T.TU_STEIN, [tomb(false), tomb(true)]);
  put(T.TU_GASSE, [0, 1, 2].map(alley));
  put(T.TU_HAUS, [0, 1, 2, 3, 4].map(house));
  put(T.TU_STOCK, [0, 1, 2, 3].map(storey));
  list[T.TU_DACH] = shingles();
  put(T.TU_BRUNN, [well(false), well(true)]);
  put(T.TU_BUCH, [0, 1, 2].map(shelf));
  put(T.TU_UHREN, [0, 1, 2].map(clocks));
  list[T.TU_PANEEL] = panelling(2025);
  put(T.TU_PARKETT, [parquet(0), parquet(1)]);
  list[T.TU_BALKEN] = beams();
  put(T.TU_TISCH, [desk(false), desk(true)]);
  put(T.TU_NISCHE, [0, 1, 2].map(niche));
  put(T.TU_SAND, [0, 1, 2].map(sand));
  put(T.TU_SANDW, [sandWall(0), sandWall(1)]);
  for (let n = 0; n < 4; n++) {
    const [side, top] = altar(n);
    list[T.TU_ALT + n * 5] = side;
    split(top, T.TU_ALT + n * 5 + 1, 2, 2);
  }
}
