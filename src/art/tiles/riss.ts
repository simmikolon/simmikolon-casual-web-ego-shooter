// Kacheln des Weltenrisses: oben ein Kloster im Schnee, unten die Hölle – und dazwischen die Klippe, in der man sieht, was
// alles unter dem Friedhof liegt. Die Kirche trägt den Stein des Klosterhofs (abtei.ts), nur verschneit; darum muss
// rissTiles() nach allen anderen laufen: sie nimmt fertige Kacheln aus der Liste und lässt es auf sie schneien.
//
// Was zusammengehört:
//   RS_POND0..15   Eis im Schnee: jedes Bit eine Ecke, an der es liegt (1 = Nordwest, 2 = Nordost, 4 = Südwest, 8 = Südost)
//   RS_MELT0..15   Schmelzwasser auf dem Boden der Hölle, ebenso
//   RS_EARTH, RS_DEAD, RS_HELL   die drei Schichten der Klippe von oben nach unten (je vier Bilder)
//   RS_SEAL + n    das Siegel der Insel: SEAL_N × SEAL_N Kacheln, zeilenweise von Nordwest
import { Pix, ramp, emi, hex, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { drawSkull } from '../schaedel';
import { BASALT, BONE, HEAT, RUNES, WOOD, bricks, lava, mul, shine, slabs, tileNoise } from './common';
import { KING, KING_WARM } from './koenige';
import { POLISHED, SEAL_N, T, TILE, WET } from './ids';

/** Schnee im Abendlicht: violett im Schatten, auf dem Kamm nicht ganz weiß – das besorgen Sonne und Feuer */
export const SNOW = ramp('#212240', '#393b60', '#5a5d86', '#7f82a6', '#a7a8c4', '#d3d2e1');
const ICE = ramp('#0b1026', '#141d3c', '#22305a', '#3a4d80', '#6a80b4', '#b4c4e8');
const EARTH = ramp('#0d0809', '#1b1112', '#2c1c1a', '#412a24', '#5b3c30', '#7a5540');
const GORE = ramp('#1f0508', '#3c080d', '#631016', '#8c1c1f', '#b23330');
const FLESH = ramp('#2a1a22', '#4c343c', '#745559', '#9c7c78', '#c2a79c');
const EMBER = HEAT.slice(0, 5);
const RIME = emi('#8fd8ff');
const PITCH = hex('#080509');

const put = (p: Pix, x: number, y: number, c: Col): void => p.set(((x % TILE) + TILE) % TILE, ((y % TILE) + TILE) % TILE, c);
const lum = (p: Pix, x: number, y: number): number => {
  const i = (y * TILE + (((x % TILE) + TILE) % TILE)) * 4;
  return p.d[i] * 0.3 + p.d[i + 1] * 0.55 + p.d[i + 2] * 0.15;
};
const copy = (src: Pix): Pix => new Pix(src.w, src.h, src.d.slice());

// ---------------------------------------------------------------- Schnee

/** Schneefeld: vom Wind in flache Wellen gelegt, deren Luvseite das Licht fängt */
function field(seed: number, base = 4): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  // (dieselbe Welle in allen Feldern: so laufen die Verwehungen über die Kachelgrenzen)
  const a = tileNoise(1301, 3, 3),
    b = tileNoise(1302, 7, 7),
    c = tileNoise(seed, 5, 5);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const h = (U: number, V: number): number => a(U, V) * 1.6 + b(U, V) * 0.7 + Math.sin((V * 2 + a(U, V) * 0.9) * 6.283) * 0.3;
      const slope = h(u, v + 0.035) - h(u, v - 0.035);
      const edge = Math.min(x, y, TILE - 1 - x, TILE - 1 - y) / 6;
      let i = base + slope * 2.6 + (c(u, v) - 0.5) * 1.3 * Math.min(1, edge);
      if (rng() < 0.03) i += 1;
      if (rng() < 0.03) i -= 0.8;
      p.set(x, y, SNOW[clamp(Math.round(i + ((x + y) & 1 ? 0.12 : -0.12)), 1, 5)]);
    }
  }
  return p;
}

/** Getretener Weg: Eis und Schmutz in den Spuren, da und dort liegt noch das Pflaster frei */
function trodden(seed: number, stones: Pix): Pix {
  const p = field(seed, 3.3);
  const rng = mulberry32(seed + 1);
  const bare = tileNoise(seed + 2, 4, 4),
    f = tileNoise(seed + 3, 9, 9);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const k = bare(u, v) * 0.75 + f(u, v) * 0.25;
      if (k > 0.64) p.set(x, y, mul(stones, x, y, 1.15, 1.12, 1.2));
      else if (k > 0.6) p.set(x, y, SNOW[1]);
      else if (rng() < 0.05) p.set(x, y, SNOW[1]);
    }
  }
  // Tritte: dunkle Ovale mit hellem Rand
  for (let k = 0; k < 5; k++) {
    const x = rng() * TILE,
      y = rng() * TILE;
    for (let j = -3; j <= 3; j++) {
      for (let i = -2; i <= 2; i++) {
        const d = (i / 2) ** 2 + (j / 3.2) ** 2;
        if (d <= 1) put(p, x + i, y + j, SNOW[d > 0.6 && j < 0 ? 1 : 2]);
        else if (d < 1.7 && j > 0 && rng() < 0.6) put(p, x + i, y + j, SNOW[5]);
      }
    }
  }
  return p;
}

/** Blut im Schnee: 0 = Spritzer, 1 = eine Lache, die sich eingeschmolzen hat, 2 = hier wurde jemand geschleift */
function bloody(seed: number, kind: number): Pix {
  const p = field(seed);
  const rng = mulberry32(seed + 1);
  const n = tileNoise(seed + 2, 6, 6);
  if (kind === 1) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const d = Math.hypot(x - 15.5, (y - 16) * 1.15) / 14 + (n(x / TILE, y / TILE) - 0.5) * 0.75;
        if (d < 0.48) p.set(x, y, GORE[d < 0.2 ? 0 : d < 0.36 ? 1 : 2]);
        else if (d < 0.6) p.set(x, y, rng() < 0.7 ? GORE[3] : SNOW[2]);
        else if (d < 0.78 && rng() < 0.35) p.set(x, y, hex('#c08a94'));
      }
    }
  } else if (kind === 2) {
    for (let y = 0; y < TILE; y++) {
      for (const c of [11, 20]) {
        const x = c + Math.sin((y / TILE) * 6.283) * 1.6 + (n(0.3, y / TILE) - 0.5) * 3;
        for (let k = -3; k <= 3; k++) {
          const q = Math.abs(k) + rng() * 1.6;
          if (q < 2.6) put(p, x + k, y, GORE[q < 1.2 ? 2 : 3]);
          else if (q < 3.6 && rng() < 0.6) put(p, x + k, y, SNOW[2]);
        }
      }
    }
  }
  for (let k = 0; k < (kind === 0 ? 26 : 10); k++) {
    const a = rng() * 6.28,
      r = (kind === 0 ? 2 : 9) + rng() * 11;
    const x = 16 + Math.cos(a) * r,
      y = 16 + Math.sin(a) * r;
    const s = rng() < 0.3 ? 2 : 1;
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) p.set(x + i, y + j, GORE[2 + Math.floor(rng() * 3)]);
  }
  return p;
}

/** Am Rand des Risses: der Schnee ist rußig und zerlaufen, in den Löchern sieht man die heiße Erde */
function grimy(seed: number): Pix {
  const p = field(seed, 3);
  const rng = mulberry32(seed + 1);
  const a = tileNoise(1311, 4, 4),
    b = tileNoise(seed + 3, 9, 9);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const k = a((x + 0.5) / TILE, (y + 0.5) / TILE) * 0.7 + b((x + 0.5) / TILE, (y + 0.5) / TILE) * 0.3;
      if (k > 0.66) p.set(x, y, EARTH[rng() < 0.2 ? 3 : rng() < 0.5 ? 2 : 1]);
      else if (k > 0.6) p.set(x, y, SNOW[0]);
      else if (rng() < 0.17) p.set(x, y, SNOW[rng() < 0.5 ? 1 : 2]);
      else if (rng() < 0.04) p.set(x, y, BASALT[1]);
      if (k > 0.72 && rng() < 0.08) p.set(x, y, EMBER[1]);
    }
  }
  return p;
}

/** Geht vom Schnee in etwas anderes über. `bits` = welche Ecken der Kachel schon darin liegen */
function drifted(bits: number, ground: Pix): Pix {
  if (bits === 15) return ground;
  const p = field(1331 + (bits % 3));
  const rim = tileNoise(1332, 5, 5),
    fine = tileNoise(1333, 11, 11);
  const c = [bits & 1, (bits >> 1) & 1, (bits >> 2) & 1, (bits >> 3) & 1];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const w = (c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[2] * (1 - u) + c[3] * u) * v + (rim(u, v) - 0.5) * 0.6 + (fine(u, v) - 0.5) * 0.3;
      if (w < 0.42) continue;
      if (w < 0.56) p.set(x, y, SNOW[w < 0.48 ? 3 : 2]);
      else {
        const i = (y * TILE + x) * 4;
        p.d.set(ground.d.subarray(i, i + 4), i);
      }
    }
  }
  return p;
}

/** Vereiste Pfütze: das Eis spiegelt, im Schnee drumherum nicht */
function pond(bits: number): Pix {
  const p = field(1321 + (bits % 3));
  const rim = tileNoise(1322, 5, 5),
    fine = tileNoise(1323, 11, 11),
    crack = tileNoise(1324, 3, 3);
  const c = [bits & 1, (bits >> 1) & 1, (bits >> 2) & 1, (bits >> 3) & 1];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const w = (c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[2] * (1 - u) + c[3] * u) * v + (rim(u, v) - 0.5) * 0.62 + (fine(u, v) - 0.5) * 0.16;
      if (bits === 0 || w < 0.36) continue;
      if (w < 0.44 && bits !== 15) p.set(x, y, SNOW[w < 0.4 ? 5 : 2]);
      else {
        const vein = Math.abs(crack(u * 1.0, v) - 0.5);
        const i = w < 0.56 && bits !== 15 ? 3 : vein < 0.018 ? 5 : vein < 0.05 ? 3 : fine(u, v) > 0.7 ? 2 : 1;
        p.set(x, y, ICE[i]);
        if (i < 3) shine(p, x, y, WET);
        else if (i === 3) shine(p, x, y, POLISHED);
      }
    }
  }
  return p;
}

// ---------------------------------------------------------------- Es hat darauf geschneit

/**
 * Lässt es auf eine fertige Kachel schneien: Schnee bleibt überall liegen, wo unter einer dunklen Fuge eine helle Kante
 * beginnt. `much` = wie oft; `lip` = so dick liegt er obenauf (hängt über, mit Eiszapfen); `cold` kühlt den Stein ab.
 */
function snowed(src: Pix, seed: number, much: number, lip = 0, cold = 0.12): Pix {
  const p = copy(src);
  const rng = mulberry32(seed);
  const patch = tileNoise(seed + 1, 5, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const i = (y * TILE + x) * 4;
      if (p.d[i + 3] !== 255) continue;
      p.d[i] = Math.round(p.d[i] * (1 - cold));
      p.d[i + 2] = Math.min(255, Math.round(p.d[i + 2] * (1 + cold * 0.5) + 6 * cold));
    }
  }
  for (let y = 1; y < TILE - 1; y++) {
    for (let x = 0; x < TILE; x++) {
      if (src.d[(y * TILE + x) * 4 + 3] !== 255) continue;
      if (lum(src, x, y) - lum(src, x, y - 1) < 17) continue;
      const k = patch(x / TILE, y / TILE);
      if (k > much + (rng() - 0.5) * 0.2) continue;
      p.set(x, y - 1, SNOW[rng() < 0.7 ? 5 : 4]);
      p.set(x, y, SNOW[rng() < 0.6 ? 4 : 3]);
      if (k < much * 0.6 && y > 1) p.set(x, y - 2, SNOW[5]);
      if (rng() < 0.1) for (let j = 1; j < 3 + rng() * 4; j++) p.set(x, y + j, SNOW[3]);
    }
  }
  // Reif im Mauerwerk
  for (let k = 0; k < 26 * much; k++) p.set(Math.floor(rng() * TILE), Math.floor(rng() * TILE), SNOW[2 + Math.floor(rng() * 2)]);
  if (lip > 0) cornice(p, seed + 5, lip);
  return p;
}

/** Schneewechte an der Oberkante: hängt über, darunter Eiszapfen. Seitlich kachelbar. */
function cornice(p: Pix, seed: number, depth: number, ice = 0.3, long = 8): Pix {
  const rng = mulberry32(seed);
  let left = 0,
    len = 0;
  for (let x = 0; x < TILE; x++) {
    const t = (x / TILE) * 6.283;
    const edge = Math.max(2, depth + Math.round(Math.sin(t * 2 + 1.3) * 1.4 + Math.sin(t * 5 + 0.4) * 1.1));
    for (let y = 0; y < edge; y++) p.set(x, y, SNOW[y === 0 ? 5 : y >= edge - 1 ? 1 : y >= edge - 2 ? 2 : y >= edge - 3 ? 3 : rng() < 0.2 ? 5 : 4]);
    p.set(x, edge, mul(p, x, edge, 0.4, 0.4, 0.5));
    if (left <= 0 && rng() < ice) {
      left = 3;
      len = 3 + Math.floor(rng() * long);
    }
    if (left > 0) {
      const l = left === 2 ? len : len >> 1;
      for (let y = edge; y < edge + l; y++) p.set(x, y, y === edge + l - 1 ? SNOW[5] : left === 2 ? ICE[5] : ICE[4]);
      left--;
    }
  }
  return p;
}

// ---------------------------------------------------------------- Die Klippe

/** Gewachsenes Erdreich mit eingeschlossenen Steinen; `hot` 0..1: so weit ist es schon durchglüht (unten mehr als oben) */
function soil(seed: number, R: Col[], stones: number): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(seed);
  const a = tileNoise(seed + 1, 4, 5),
    b = tileNoise(seed + 2, 10, 10),
    w = tileNoise(seed + 3, 3, 2);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const band = (((v * 3 + (w(u, v) - 0.5) * 1.1) % 1) + 1) % 1;
      let k = 1 + a(u, v) * 2.2 + b(u, v) * 1.6;
      if (band < 0.12) k -= 1.3;
      else if (band < 0.24) k += 0.7;
      if (rng() < 0.06) k += rng() < 0.5 ? -1 : 1;
      p.set(x, y, R[clamp(Math.floor(k), 0, 5)]);
    }
  }
  for (let k = 0; k < stones; k++) {
    const x = rng() * TILE,
      y = 4 + rng() * 24,
      r = 1.6 + rng() * 2.6;
    for (let j = -4; j <= 4; j++) {
      for (let i = -5; i <= 5; i++) {
        const d = Math.hypot(i / 1.3, j) / r;
        if (d < 1) put(p, x + i, y + j, BASALT[clamp(Math.round(3.6 - i * 0.25 - j * 0.7), 1, 5)]);
        else if (d < 1.35 && j > 0) put(p, x + i, y + j, R[0]);
      }
    }
  }
  return p;
}

/** Wurzel, die aus dem Boden hängt */
function root(p: Pix, x: number, y: number, n: number, rng: () => number, thick = 2): void {
  let dir = (rng() - 0.5) * 0.8;
  for (let k = 0; k < n; k++) {
    const t = thick * (1 - k / n);
    put(p, x, y, WOOD[3]);
    if (t > 0.8) put(p, x + 1, y, WOOD[2]);
    if (t > 1.4) put(p, x - 1, y, WOOD[4]);
    put(p, x + 1 + Math.round(t), y + 1, EARTH[0]);
    if (k > 3 && rng() < 0.09 && thick > 1) root(p, x, y, Math.floor((n - k) * 0.7), rng, thick - 1);
    dir = clamp(dir + (rng() - 0.5) * 0.7, -0.9, 0.9);
    x += dir;
    y += 0.95;
    if (y > 30) return;
  }
}

/** Ein Arm, der aus der Erde greift: Elle und Speiche, die Finger gespreizt */
function arm(p: Pix, x: number, y: number, a: number, len: number, R: Col[]): void {
  const ex = x + Math.cos(a) * len,
    ey = y + Math.sin(a) * len;
  p.capsule(x, y, ex, ey, 1.6, 1.2, R);
  for (let k = -2; k <= 2; k++) {
    const b = a + k * 0.38;
    p.line(ex, ey, ex + Math.cos(b) * (4 - Math.abs(k) * 0.4), ey + Math.sin(b) * (4 - Math.abs(k) * 0.4), R[k & 1 ? 3 : 4]);
  }
}

/** Oberste Schicht: Schneewechte, gefrorene Erde, Wurzeln */
function earth(k: number): Pix {
  const p = soil(1331 + k, EARTH, 2 + (k % 3));
  const rng = mulberry32(1341 + k);
  for (let i = 0; i < 3 + (k & 1); i++) root(p, 3 + rng() * 26, 6 + rng() * 3, 12 + rng() * 14, rng, i === 0 ? 3 : 2);
  if (k === 1) arm(p, 20, 12, 1.9, 8, BONE);
  if (k === 3) drawSkull(p, 11, 15, { size: 12, yaw: 0.5, pitch: 0.2 });
  // der Frost sitzt in der Erde
  for (let i = 0; i < 40; i++) p.set(rng() * TILE, 8 + rng() * rng() * 22, ICE[4]);
  return cornice(p, 1351 + k, 7, 0.34, 11);
}

/** Mittlere Schicht: die Gräber von unten – geborstene Särge, Schädel, Rippen, Arme */
function dead(k: number): Pix {
  const p = soil(1361 + k, EARTH, 1);
  const rng = mulberry32(1371 + k);
  if (k === 0 || k === 2) {
    // Stirnseite eines Sargs, eingedrückt; darin liegt noch einer
    const x0 = k === 0 ? 5 : 11,
      y0 = k === 0 ? 7 : 10;
    p.rect(x0 - 1, y0 - 1, 19, 15, EARTH[0]);
    p.rect(x0, y0, 17, 13, WOOD[2]);
    for (let y = 0; y < 13; y++) for (let x = 0; x < 17; x++) p.set(x0 + x, y0 + y, WOOD[y === 0 ? 5 : y % 4 === 3 ? 0 : x === 0 || x === 16 ? 1 : 2 + ((x * 7 + y * 3) % 5 === 0 ? 1 : 0)]);
    p.disc(x0 + 9, y0 + 6.5, 5.6, 4.6, PITCH);
    drawSkull(p, x0 + 8, y0 + 2, { size: 10, yaw: k === 0 ? 0.4 : -0.5, pitch: 0.3 });
    arm(p, x0 + 13, y0 + 10, 1.2, 6, BONE);
  } else if (k === 1) {
    // Rippen im Lehm
    for (let i = 0; i < 5; i++) {
      for (let t = 0; t < 9; t++) p.set(6 + t * 1.1, 8 + i * 4 + Math.sin(t / 3) * 2.4, BONE[t < 2 ? 5 : t < 6 ? 4 : 2]);
      for (let t = 0; t < 9; t++) p.set(26 - t * 1.1, 8 + i * 4 + Math.sin(t / 3) * 2.4, BONE[t < 2 ? 4 : t < 6 ? 3 : 1]);
    }
    p.rect(15, 6, 2, 22, BONE[3]);
    for (let y = 6; y < 28; y += 3) p.set(15, y, BONE[1]);
    drawSkull(p, 16, -3, { size: 11, yaw: 0.2, pitch: 0.4 });
  } else {
    // ein Massengrab: Schädel an Schädel
    for (let i = 0; i < 7; i++) drawSkull(p, 3 + (i % 4) * 8.6 + (i > 3 ? 4 : 0), 5 + (i > 3 ? 11 : 0) + rng() * 3, { size: 10 + Math.floor(rng() * 3), yaw: (rng() - 0.5) * 1.6, pitch: rng() * 0.4, base: -0.4 });
    for (let i = 0; i < 6; i++) {
      const x = rng() * 26,
        y = 24 + rng() * 5;
      p.line(x, y, x + 7, y + rng() * 3, BONE[3]);
      p.line(x, y + 1, x + 7, y + 1 + rng() * 3, BONE[1]);
    }
  }
  for (let i = 0; i < 2; i++) root(p, rng() * TILE, 0, 8 + rng() * 12, rng, 2);
  // unten wird der Lehm schon rot gebrannt
  for (let y = 18; y < TILE; y++) for (let x = 0; x < TILE; x++) if (rng() < (y - 18) / 40) p.set(x, y, mul(p, x, y, 1.25, 0.85, 0.75));
  return p;
}

/** Unterste Schicht: verbrannter Fels, durch dessen Klüfte die Glut scheint; ganz unten tropft sie heraus */
function scorched(k: number): Pix {
  const p = soil(1381 + k, KING, 0);
  const rng = mulberry32(1391 + k);
  const n = tileNoise(1395 + k, 3, 3),
    f = tileNoise(1399, 7, 7);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const d = Math.abs(n(u, v) * 0.7 + f(u, v) * 0.3 - 0.5);
      const heat = (y / TILE) * 0.034 + 0.006;
      if (d < heat * 0.45) p.set(x, y, HEAT[y > 20 ? 4 : 3]);
      else if (d < heat) p.set(x, y, HEAT[y > 16 ? 2 : 1]);
      else if (d < heat * 2.1) p.set(x, y, KING_WARM[y > 14 ? 2 : 1]);
      else if (y > 20 && rng() < (y - 20) / 40) p.set(x, y, KING_WARM[1]);
    }
  }
  if (k === 2) {
    // eine Fratze, die der Fels freigegeben hat
    drawSkull(p, 16, 4, { size: 20, pitch: 0.05, R: KING, glow: [HEAT[2], HEAT[5]], base: 0.6 });
    p.tri(6, 9, 9, 6, 1, 0, KING[4]);
    p.tri(26, 9, 23, 6, 31, 0, KING[3]);
  }
  return p;
}

/** Was von unten durch die Decke der Hallen kommt: Sargböden, Wurzeln, Rippen */
function under(k: number): Pix {
  const p = soil(1401 + k, EARTH, 2);
  const rng = mulberry32(1411 + k);
  if (k === 0) {
    p.rect(8, 2, 15, 28, EARTH[0]);
    for (let y = 0; y < 26; y++) for (let x = 0; x < 13; x++) p.set(9 + x, 3 + y, WOOD[x % 5 === 4 ? 0 : 1 + ((x + y * 3) % 7 === 0 ? 2 : 1)]);
    p.disc(15, 13, 4.4, 6, PITCH);
    arm(p, 15, 10, 1.4, 8, BONE);
  } else for (let i = 0; i < 4; i++) root(p, rng() * TILE, rng() * 8, 20, rng, 3);
  return p;
}

// ---------------------------------------------------------------- Pfeiler und Mauern

/** Pfeiler der Arkade: unten Höllenfels mit einem Gesicht, das schreit, oben reicht er in den Frost hinauf */
function pier(level: number): Pix {
  const p = bricks(1421 + level, KING, 16, 16, 0.12, 2);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const e = Math.min(x, TILE - 1 - x);
      if (e < 3) p.set(x, y, KING[e === 0 ? 1 : e === 1 ? 4 : 0]);
    }
  }
  const rng = mulberry32(1431 + level);
  if (level === 0) {
    drawSkull(p, 16, 2, { size: 24, R: KING, glow: [HEAT[2], HEAT[5]], base: 0.9, pitch: -0.05 });
    // der Schlund steht offen
    p.disc(16, 24, 4.2, 5, HEAT[1]);
    p.disc(16, 25, 3, 3.6, HEAT[3]);
    for (let k = -1; k <= 1; k++) p.tri(16 + k * 3 - 1, 19, 16 + k * 3 + 2, 19, 16 + k * 3 + 0.5, 22, BONE[4]);
  } else if (level === 1) {
    // mit Eisenbändern an den Stein geschlagen: ein Gerippe
    for (const y of [5, 26]) for (let x = 0; x < TILE; x++) for (let j = 0; j < 3; j++) p.set(x, y + j, hex(j === 0 ? '#59586e' : j === 1 ? '#3c3b49' : '#17161e'));
    drawSkull(p, 15, 6, { size: 12, yaw: -0.4, pitch: 0.4 });
    for (let i = 0; i < 4; i++) for (let t = -5; t <= 5; t++) p.set(16 + t, 18 + i * 2.6 + Math.abs(t) * 0.25, BONE[Math.abs(t) < 2 ? 4 : 2]);
    p.rect(15, 17, 2, 10, BONE[3]);
  } else {
    for (let i = 0; i < 90; i++) p.set(rng() * TILE, rng() * rng() * 26, SNOW[1 + Math.floor(rng() * 3)]);
    cornice(p, 1439, 6, 0.4, 16);
  }
  return p;
}

/** Klostermauer: 0 = nackter Stein, 1 = einer ist an Ketten erfroren, 2 = Schädel in der Fuge, 3 = Bannzeichen, kaltblau */
function wall(k: number, src: Pix): Pix {
  const p = snowed(src, 1441 + k, 0.5);
  if (k === 1) {
    // erst der Ring und die Ketten, dann der Leib, den der Frost blau gemacht hat
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) p.set(16 + s * (11 - i * 0.7), 2 + i, i & 1 ? hex('#59586e') : hex('#272631'));
    p.capsule(16, 12, 16, 23, 5, 4, FLESH);
    p.capsule(11, 12, 6, 5, 1.8, 1.4, FLESH);
    p.capsule(21, 12, 26, 5, 1.8, 1.4, FLESH);
    p.capsule(14, 23, 13, 31, 2, 1.6, FLESH);
    p.capsule(18, 23, 19, 31, 2, 1.6, FLESH);
    p.ball(15, 8.5, 3.6, 3.8, FLESH);
    p.set(13, 9, PITCH);
    p.set(16, 9, PITCH);
    p.rect(14, 11, 2, 1, PITCH);
    for (let i = 0; i < 4; i++) for (let x = -3; x <= 3; x++) if (x) p.set(16 + x, 13 + i * 2, FLESH[1]);
    p.rect(12, 21, 9, 3, EARTH[3]);
    // aufgebrochen, und das Blut ist im Laufen gefroren
    p.disc(16, 18, 2.2, 2.6, GORE[1]);
    for (let y = 19; y < 31; y++) p.set(15 + (y % 5 === 0 ? 1 : 0), y, GORE[2]);
    for (let x = 11; x < 22; x++) if (x % 2) p.set(x, 12 - (x === 15 ? 6 : 0), SNOW[5]);
    p.rect(12, 5, 6, 1, SNOW[5]);
    p.rect(5, 4, 3, 1, SNOW[4]);
    p.rect(25, 4, 3, 1, SNOW[4]);
  } else if (k === 2) {
    p.rect(3, 10, 26, 11, PITCH);
    for (let i = 0; i < 3; i++) drawSkull(p, 7.5 + i * 8.6, 9, { size: 12, yaw: (i - 1) * 0.5, pitch: 0.15 });
    for (let x = 2; x < 30; x++) p.set(x, 21, SNOW[x % 5 ? 5 : 4]);
  } else if (k === 3) {
    p.rect(11, 7, 11, 17, KING[0]);
    p.stamp(13, 11, RUNES[1], { X: RIME });
  }
  return p;
}

/** Bruchkante: hier ist die Mauer abgerissen, die Steine liegen offen und der Schnee fängt sich darauf */
function torn(src: Pix, seed: number): Pix {
  const p = snowed(src, seed, 0.7);
  const rng = mulberry32(seed + 1);
  for (let k = 0; k < 7; k++) {
    const x = Math.floor(rng() * 28),
      y = Math.floor(rng() * 7) * 4,
      w = 5 + Math.floor(rng() * 6);
    p.rect(x, y, w, 5, PITCH);
    p.rect(x, y + 4, w, 1, SNOW[4]);
    p.rect(x, y + 5, w, 1, SNOW[5]);
  }
  return p;
}

/** Bohlen über der Glut: verkohlt an den Rändern, verschneit, blutig */
function planks(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(1451);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const b = Math.floor(y / 8);
      const q = y % 8;
      let i = q === 7 ? 0 : q === 0 ? 4 : 2 + ((x + b * 13) % 11 < 2 ? 1 : 0);
      if (rng() < 0.12) i += rng() < 0.5 ? -1 : 1;
      if ((x + b * 17) % 32 === 9) i = 0;
      p.set(x, y, WOOD[clamp(i, 0, 5)]);
      if (q === 1 && rng() < 0.4) p.set(x, y, SNOW[3]);
      if (q === 0 && rng() < 0.5) p.set(x, y, SNOW[4]);
      if (q === 7 && rng() < 0.16) p.set(x, y, HEAT[1]);
    }
  }
  for (let k = 0; k < 16; k++) p.set(18 + (rng() - 0.5) * 15, 14 + (rng() - 0.5) * 13, GORE[1 + Math.floor(rng() * 3)]);
  return p;
}

// ---------------------------------------------------------------- Boden der Hölle

/** Halle unter dem Friedhof: gebrannte Erde voller Knochen, zwischen denen es glimmt */
function bonefloor(k: number): Pix {
  const p = soil(1461 + k, [...KING.slice(0, 4), KING[3], KING[4]], 1);
  const rng = mulberry32(1471 + k);
  for (let i = 0; i < 9 + k * 3; i++) {
    const x = rng() * TILE,
      y = rng() * TILE,
      a = rng() * 6.28,
      l = 3 + rng() * 5;
    for (let t = 0; t < l; t++) {
      put(p, x + Math.cos(a) * t, y + Math.sin(a) * t, BONE[t < 1 || t > l - 1.4 ? 5 : 3]);
      put(p, x + Math.cos(a) * t, y + Math.sin(a) * t + 1, BONE[1]);
    }
  }
  if (k > 0) drawSkull(p, 9 + k * 6, 8 + k * 3, { size: 11, yaw: 0.7 - k * 0.5, pitch: -0.5 });
  for (let i = 0; i < 22; i++) p.set(rng() * TILE, rng() * TILE, HEAT[rng() < 0.6 ? 0 : 1]);
  return p;
}

/** Halle unter dem Eis: Schmelzwasser steht auf schwarzem Stein */
function melt(bits: number): Pix {
  const p = slabs(1481 + (bits % 4), 1 + (bits % 4), KING, 2, 0, 2);
  const rng = mulberry32(1485 + bits);
  for (let k = 0; k < 30; k++) p.set(rng() * TILE, rng() * TILE, ICE[3 + Math.floor(rng() * 2)]);
  const rim = tileNoise(1322, 5, 5),
    fine = tileNoise(1323, 11, 11);
  const c = [bits & 1, (bits >> 1) & 1, (bits >> 2) & 1, (bits >> 3) & 1];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const w = (c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[2] * (1 - u) + c[3] * u) * v + (rim(u, v) - 0.5) * 0.62 + (fine(u, v) - 0.5) * 0.16;
      if (bits === 0 || w < 0.36) continue;
      if (w < 0.48 && bits !== 15) p.set(x, y, mul(p, x, y, 0.6, 0.62, 0.72));
      else {
        p.set(x, y, mul(p, x, y, 0.3, 0.36, 0.52));
        shine(p, x, y, WET);
      }
    }
  }
  return p;
}

/** Insel: schwarze Platten, die eine Hälfte bereift, durch die andere ziehen sich Glutfugen */
function isle(kind: number, seed: number): Pix {
  const p = slabs(seed, 1 + (seed % 4), KING, 2, 0, 1);
  const rng = mulberry32(seed + 1);
  const n = tileNoise(seed + 2, 5, 5);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const joint = p.d[(y * TILE + x) * 4] < 30;
      const k = n((x + 0.5) / TILE, (y + 0.5) / TILE);
      if (kind === 0) {
        if (k > 0.6) p.set(x, y, SNOW[k > 0.72 ? 5 : k > 0.66 ? 4 : 2]);
        else if (rng() < 0.12) p.set(x, y, SNOW[2]);
        if (joint && rng() < 0.6) p.set(x, y, SNOW[3]);
      } else {
        if (joint && k > 0.42) p.set(x, y, HEAT[k > 0.62 ? 3 : k > 0.52 ? 2 : 0]);
        else if (k > 0.66) p.set(x, y, mul(p, x, y, 0.6, 0.5, 0.5));
      }
    }
  }
  return p;
}

/**
 * Das Siegel der zwei Welten: ein Ring aus Runen, den ein Riss von Nord nach Süd spaltet. Links ist es vereist und schimmert
 * blau, rechts ist es gesprungen und glüht. In der Mitte steht der Altar.
 */
function seal(): Pix {
  const S = SEAL_N * TILE,
    C = S / 2;
  const p = new Pix(S, S);
  const base = [slabs(1491, 1, KING, 2, 0, 1), slabs(1492, 4, KING, 2, 0, 1), slabs(1493, 3, KING, 2, 0, 2)];
  for (let j = 0; j < SEAL_N; j++) for (let i = 0; i < SEAL_N; i++) p.blit(base[(i * 5 + j * 3) % 3], i * TILE, j * TILE);
  const rng = mulberry32(1494);
  const n = tileNoise(1495, 9, 9),
    m = tileNoise(1496, 23, 23);
  const cold = (k: number): Col => [ICE[1], ICE[3], emi('#3f8fd0'), RIME, emi('#e6f7ff')][clamp(k, 0, 4)];
  const hot = (k: number): Col => HEAT[clamp(k + 1, 0, 6)];
  // der Riss: eine Zackenlinie um die Mitte
  const rift: number[] = [];
  let r = 0;
  for (let y = 0; y < S; y++) {
    r = clamp(r + (rng() - 0.5) * 3.2 - r * 0.03, -13, 13);
    rift.push(C + r + Math.sin(y * 0.09) * 4);
  }
  const dark = (x: number, y: number): void => {
    const i = (y * S + x) * 4;
    p.set(x, y, (Math.round(p.d[i] * 0.42) << 16) | (Math.round(p.d[i + 1] * 0.4) << 8) | Math.round(p.d[i + 2] * 0.46));
  };
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = x + 0.5 - C,
        dy = y + 0.5 - C;
      const d = Math.hypot(dx, dy);
      const off = x - rift[y];
      const u = x / S,
        v = y / S;
      const wear = m(u, v);
      const tone = off < 0 ? cold : hot;
      if (d < C - 3) dark(x, y);
      // Ringe
      const ring = (R: number, w: number): boolean => Math.abs(d - R) < w;
      if (ring(C - 5, 1.6) || ring(C - 33, 1.4) || ring(58, 1.4) || ring(43, 1)) {
        if (wear > 0.2) p.set(x, y, tone(wear > 0.75 ? 1 : 2 + (wear > 0.5 ? 1 : 0)));
      } else if (d < C - 34 && d > 59) {
        // siebenzackiger Stern zwischen den Ringen
        let near = 99;
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * 6.2832 - 1.5708,
            b = ((k + 3) / 7) * 6.2832 - 1.5708;
          const R = C - 34;
          const ax = Math.cos(a) * R,
            ay = Math.sin(a) * R,
            bx = Math.cos(b) * R,
            by = Math.sin(b) * R;
          const l = Math.hypot(bx - ax, by - ay);
          near = Math.min(near, Math.abs((bx - ax) * (dy - ay) - (by - ay) * (dx - ax)) / l);
        }
        if (near < 1.1 && wear > 0.24) p.set(x, y, tone(wear > 0.6 ? 2 : 1));
      }
      // Reif auf der kalten Hälfte
      if (off < -3 && d > 72 && n(u, v) > 0.7 && wear > 0.4) p.set(x, y, SNOW[n(u, v) > 0.84 ? 4 : n(u, v) > 0.77 ? 3 : 2]);
    }
  }
  // Runen im äußeren Ring
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * 6.2832 + 0.13;
    const x = Math.round(C + Math.cos(a) * (C - 19) - 3),
      y = Math.round(C + Math.sin(a) * (C - 19) - 4);
    const off = x + 3 - rift[clamp(y, 0, S - 1)];
    p.stamp(x, y, RUNES[k % 3], { X: (off < 0 ? cold : hot)(k % 5 === 0 ? 1 : 3) });
  }
  // der Riss selbst, mit Seitenästen
  for (let y = 4; y < S - 4; y++) {
    const w = 1.2 + 2.2 * n(0.4, y / S) + (Math.abs(y - C) < 50 ? 1 : 0);
    for (let k = -5; k <= 5; k++) {
      const x = rift[y] + k;
      const q = Math.abs(k) / w;
      if (q < 0.45) p.set(x, y, HEAT[5]);
      else if (q < 0.8) p.set(x, y, HEAT[3]);
      else if (q < 1.15) p.set(x, y, HEAT[1]);
      else if (q < 1.7) p.set(x, y, PITCH);
    }
    if (rng() < 0.05) {
      let bx = rift[y],
        by = y;
      const s = rng() < 0.5 ? -1 : 1;
      for (let t = 0; t < 10 + rng() * 26; t++) {
        bx += s * (0.6 + rng() * 0.6);
        by += (rng() - 0.5) * 2;
        p.set(bx, by, HEAT[t < 8 ? 3 : 1]);
        p.set(bx, by + 1, PITCH);
      }
    }
  }
  return p;
}

/** Glutflut: die Kruste ist aufgerissen, es ist mehr Feuer als Stein */
function surge(): Pix {
  const p = lava();
  const n = tileNoise(1501, 6, 6);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const k = n((x + 0.5) / TILE, (y + 0.5) / TILE);
      if (k > 0.52) p.set(x, y, HEAT[clamp(Math.floor((k - 0.42) * 14), 1, 5)]);
      else if (p.d[(y * TILE + x) * 4 + 3] === 255) p.set(x, y, HEAT[0]);
    }
  }
  return p;
}

export function rissTiles(list: Pix[]): void {
  for (let k = 0; k < 8; k++) list[T.RS_SNOW0 + k] = field(1511 + k);
  for (let k = 0; k < 3; k++) {
    list[T.RS_BLOOD0 + k] = bloody(1541 + k * 5, k);
    list[T.RS_GRIME0 + k] = grimy(1561 + k * 5);
    list[T.RS_FLOOR0 + k] = bonefloor(k);
  }
  const way = [0, 1, 2].map((k) => trodden(1521 + k * 5, list[T.KH_PAVE0 + k]));
  list[T.RS_PATH0 + 16] = way[1];
  list[T.RS_PATH0 + 17] = way[2];
  const thaw = grimy(1561);
  for (let k = 0; k < 16; k++) {
    list[T.RS_PATH0 + k] = drifted(k, way[0]);
    list[T.RS_THAW0 + k] = drifted(k, thaw);
    list[T.RS_POND0 + k] = pond(k);
    list[T.RS_MELT0 + k] = melt(k);
  }
  for (let k = 0; k < 4; k++) {
    list[T.RS_EARTH0 + k] = earth(k);
    list[T.RS_DEAD0 + k] = dead(k);
    list[T.RS_HELL0 + k] = scorched(k);
    list[T.RS_WALL0 + k] = wall(k, list[T.BRICK]);
  }
  // im Osten reicht das Eis der Oberwelt bis in die Hölle hinab
  list[T.RS_GLAC0] = cornice(copy(list[T.ICE_STRATA]), 1571, 7, 0.4, 12);
  list[T.RS_GLAC1] = cornice(copy(list[T.ICE_WALL2]), 1572, 7, 0.4, 12);
  list[T.RS_UNDER0] = under(0);
  list[T.RS_UNDER1] = under(1);
  for (let k = 0; k < 3; k++) list[T.RS_PIER0 + k] = pier(k);
  // die Kirche
  list[T.RS_FACE] = snowed(list[T.KH_FACE], 1581, 0.52);
  list[T.RS_FACE2] = snowed(list[T.KH_FACE2], 1582, 0.52);
  list[T.RS_FRIES] = snowed(list[T.KH_FRIES], 1583, 0.6, 6);
  list[T.RS_LISENE] = snowed(list[T.KH_LISENE], 1584, 0.4);
  list[T.RS_TORN] = torn(list[T.KH_FACE2], 1585);
  list[T.RS_TORN_TOP] = cornice(torn(list[T.KH_FACE2], 1586), 1587, 5, 0.3, 6);
  list[T.RS_NAVE0] = snowed(list[T.KH_NAVE], 1588, 0.5);
  list[T.RS_NAVE1] = snowed(list[T.KH_NAVE2], 1589, 0.42);
  list[T.RS_NAVE2] = snowed(list[T.KH_NAVE3], 1590, 0.5, 5);
  list[T.RS_COL] = snowed(list[T.KH_COL], 1591, 0.5);
  list[T.RS_SHAFT] = snowed(list[T.KH_SHAFT], 1592, 0.3);
  list[T.RS_CAPITAL] = snowed(list[T.KH_CAPITAL], 1593, 0.6, 5);
  for (let k = 0; k < 2; k++) {
    // Marmor, über den der Schnee hereingeweht ist
    const m = copy(list[k ? T.KH_MARBLE2 : T.KH_MARBLE]);
    const drift = tileNoise(1594, 4, 4),
      f = tileNoise(1595 + k, 9, 9);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const q = drift((x + 0.5) / TILE, (y + 0.5) / TILE) * 0.7 + f((x + 0.5) / TILE, (y + 0.5) / TILE) * 0.3;
        if (q > 0.5) m.set(x, y, SNOW[q > 0.64 ? 5 : q > 0.58 ? 4 : q > 0.54 ? 3 : 1]);
      }
    }
    list[T.RS_MARBLE0 + k] = m;
  }
  // Mauern, Brüstungen, Stufen, Gräber
  list[T.RS_WALLTOP] = snowed(list[T.BRICK2], 1601, 0.55, 7);
  list[T.RS_BLIND] = snowed(list[T.KH_BLIND], 1602, 0.55);
  list[T.RS_BALU] = snowed(list[T.KH_BALU], 1603, 0.7, 0);
  list[T.RS_SOCKEL] = snowed(list[T.KH_SOCKEL], 1604, 0.7);
  list[T.RS_GRAVE] = snowed(list[T.KH_GRAVE], 1605, 0.6);
  list[T.RS_EFFIGY] = snowed(list[T.KH_EFFIGY], 1606, 0.75);
  list[T.RS_EFFIGY2] = snowed(list[T.KH_EFFIGY2], 1607, 0.75);
  list[T.RS_PEW] = snowed(list[T.KH_PEW], 1608, 0.6);
  list[T.RS_PEWTOP] = snowed(list[T.KH_PEWTOP], 1609, 0.95);
  list[T.RS_SHRINE] = snowed(list[T.KH_SHRINE], 1610, 0.6);
  list[T.RS_SHRINETOP] = snowed(list[T.KH_SHRINETOP], 1611, 0.8);
  list[T.RS_STEP] = snowed(list[T.KH_STEP], 1612, 0.7);
  list[T.RS_RISER] = snowed(list[T.KH_RISER], 1613, 0.7);
  list[T.RS_CAP] = field(1614, 5);
  list[T.RS_PLANKS] = planks();
  list[T.RS_ISLE0] = isle(0, 1621);
  list[T.RS_ISLE1] = isle(0, 1626);
  list[T.RS_ISLE2] = isle(1, 1632);
  list[T.RS_ISLE3] = isle(1, 1637);
  list[T.RS_SURGE] = surge();
  const big = seal();
  for (let j = 0; j < SEAL_N; j++) {
    for (let i = 0; i < SEAL_N; i++) {
      const t = new Pix(TILE, TILE);
      t.blit(big, -i * TILE, -j * TILE);
      list[T.RS_SEAL + j * SEAL_N + i] = t;
    }
  }
}
