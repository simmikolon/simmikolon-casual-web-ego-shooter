// Kacheln des Beinhauses, wie es heute ist: Mauern aus Schädeln und Schienbeinen, die Nischen der Mönche, die Regale des
// Archivs, die Siederei, der Chor mit der Knochenorgel, Totenwasser und Gartenerde. Die alten Kacheln (beinhaus.ts)
// benutzen Höllenschlund und Nebelklamm weiter; Schwellen und Türpfosten der Fallgitter kommen auch hier von dort.
//
// Was ein Gesicht hat – Schädelmauern, Wandgräber, Mönche, Regale, Stürze –, ist doppelt so fein gezeichnet und steht in fein/beinhaus.ts.
//
// Was zusammengehört:
//   BH_WET0..15    Pfützen: jedes Bit eine Ecke, an der Wasser steht (1 = Nordwest, 2 = Nordost, 4 = Südwest, 8 = Südost)
//   BH_ORGEL + n   der Prospekt der Knochenorgel: ORGEL_W × ORGEL_H Kacheln, zeilenweise von oben links
//   BH_HERD + n    die Feuerstelle der Siederei: 4 × 2 Kacheln
//   BH_INSCR0..3   der Sturz über dem Tor zum Altarhof mit der Inschrift
//   BH_MOENCH0..5  Nischen mit Mumien: je zwei Kacheln, erst die obere
import { Pix, ramp, emi, hex, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { GREEN_EYES, drawSkull } from '../schaedel';
import { BONE, CRYPT, HEAT, IRON, MOSS, TURF, arch, bricks, inArch, mul, shine, slabs, soot, tileNoise } from './common';
import { ORGEL_H, ORGEL_W, POLISHED, T, TILE, WET } from './ids';

/** Kalkstein der Kirche: heller als die Mauern der Grüfte, damit sich die Schauseite vom Nachthimmel löst */
export const CHALK = ramp('#10161a', '#20292d', '#354145', '#526063', '#7b8a87', '#acb8ae');
const FLAG = ramp('#0b1113', '#141e21', '#1f2d31', '#2e4045', '#41585c', '#5a7478');
const JET = ramp('#05080a', '#090e11', '#10181c', '#1a262b', '#2a3b41', '#48606a');
const OLD = ramp('#15110c', '#2e251a', '#4f412c', '#746345', '#9c8a63', '#c4b48a');
const SOIL = ramp('#0a0908', '#141110', '#201b17', '#2e2720', '#40372c');
/** Altes, von Kerzenrauch geschwärztes Eichenholz */
export const WOOD = ramp('#0f0b09', '#1f1611', '#33251b', '#4b3828', '#6a5139', '#8d7050');
const WAX = ramp('#5c4a30', '#8f7a50', '#c4b07c', '#ece0b4');
const FLAME = ['#c9601a', '#ffa63c', '#fff0b8'].map((c) => emi(c));
const BREW = ['#0f6a3c', '#1fc070', '#6dffb0', '#dcffe9'].map((c) => emi(c));
const PITCH = hex('#070908');

// ---------------------------------------------------------------- Knochen im Verband

/** Liegender Langknochen von x0 nach x1 */
function shaft(p: Pix, x0: number, x1: number, y: number, o: number, R = BONE): void {
  for (let x = x0; x <= x1; x++) {
    const end = x < x0 + 3 || x > x1 - 3;
    const X = ((x % TILE) + TILE) % TILE;
    if (end) p.set(X, y - 1, R[5 - o]);
    p.set(X, y, R[(end ? 4 : 5) - o]);
    p.set(X, y + 1, R[(end ? 3 : 3) - o]);
    p.set(X, y + 2, R[end ? 2 : 1]);
    if (end && x !== x0 + 2 && x !== x1 - 2) p.set(X, y + 3, R[1]);
  }
}

// ---------------------------------------------------------------- Siederei

/** Rußige Mauer mit Haken: Sägen, Zangen, Bündel von Knochen, die trocknen */
function hooks(): Pix {
  const p = bricks(1341, CRYPT, 16, 8, 0.12, 2);
  soot(p, 1342, 0.7);
  for (let x = 0; x < TILE; x++) {
    p.set(x, 5, WOOD[4]);
    p.set(x, 6, WOOD[3]);
    p.set(x, 7, WOOD[1]);
  }
  // Säge
  p.rect(3, 8, 1, 3, IRON[4]);
  p.rect(2, 11, 3, 5, WOOD[4]);
  for (let y = 16; y < 28; y++) {
    p.rect(2, y, 3, 1, IRON[4]);
    p.set(5, y, y & 1 ? IRON[3] : PITCH);
  }
  // Bündel
  for (const x of [11, 13, 15]) {
    p.capsule(x, 12, x + (x - 13) * 0.6, 26 - Math.abs(x - 13), 1.1, 1.1, BONE);
    p.ball(x + (x - 13) * 0.6, 27 - Math.abs(x - 13), 1.8, 1.6, BONE);
  }
  p.rect(9, 14, 9, 2, WAX[1]);
  p.rect(13, 8, 1, 5, WAX[1]);
  // Zange
  p.line(22, 9, 24, 18, IRON[4]);
  p.line(26, 9, 24, 18, IRON[3]);
  p.line(24, 18, 22, 25, IRON[4]);
  p.line(24, 18, 26, 25, IRON[2]);
  p.rect(24, 18, 1, 1, IRON[4]);
  // Kelle
  p.rect(29, 9, 1, 13, IRON[3]);
  p.ball(29, 24, 2.6, 2.2, IRON);
  return p;
}

/** Die Feuerstelle: ein breiter Bogen, darin brennen Scheite; auf dem Sims stehen Schädel und Kerzen */
function hearth(): Pix {
  const W = 128,
    H = 64;
  const p = new Pix(W, H);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) p.blit(bricks(1351 + x + y * 4, CRYPT, 16, 16, 0.12, 2), x * TILE, y * TILE);
  const n = tileNoise(1361, 8, 8);
  for (let y = 14; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = Math.abs(x + 0.5 - 64);
      const top = 22 + (u / 50) ** 2 * 16;
      if (u > 50) continue;
      if (y < top) {
        if (y > top - 7) p.set(x, y, CRYPT[(Math.floor(Math.atan2(y - 60, x - 64) * 16) & 1 ? 4 : 5) - (y > top - 2 ? 3 : 0)]);
        continue;
      }
      // hinten Glut, davor Flammenzungen
      const t = (H - 5 - y) / 30;
      const tongue = 1.05 - t - 0.35 * Math.abs(Math.sin(x * 0.21)) - 0.22 * Math.abs(Math.sin(x * 0.47 + 1)) - (u / 62) ** 2 * 0.5 + (n(x / 128, y / 64) - 0.5) * 0.3;
      p.set(x, y, tongue > 0.05 ? HEAT[clamp(Math.floor(tongue * 7.4), 0, 6)] : (x + y) % 7 === 0 ? hex('#1c0f0a') : hex('#0e0806'));
    }
  }
  // Scheite – es sind keine aus Holz
  for (const [a, b, c, d] of [[30, 58, 70, 54], [56, 53, 98, 58], [44, 60, 84, 60]]) {
    p.capsule(a, b, c, d, 2.4, 2.4, OLD);
    for (const [x, y] of [[a, b], [c, d]]) p.ball(x, y, 3.6, 3.2, OLD);
  }
  for (let x = 14; x < 114; x++) for (let y = 61; y < 64; y++) p.set(x, y, HEAT[(x * 7 + y * 5) % 6 < 2 ? 2 : (x + y) % 3 ? 0 : 1]);
  // Sims
  for (let x = 6; x < 122; x++) [5, 4, 3, 0].forEach((i, k) => p.set(x, 12 + k, CRYPT[i]));
  for (const [x, s] of [[16, 0.4], [32, -0.3], [97, 0.2], [112, -0.5]]) drawSkull(p, x, -1, { size: 14, yaw: s, pitch: 0.1, glow: x === 97 ? GREEN_EYES : undefined });
  for (const [x, h] of [[45, 7], [50, 5], [56, 9], [72, 6], [78, 8], [84, 4]]) {
    p.rect(x, 12 - h, 2, h, WAX[2]);
    p.rect(x + 1, 12 - h, 1, h, WAX[1]);
    p.set(x, 11 - h, FLAME[1]);
    p.set(x, 10 - h, FLAME[2]);
  }
  return p;
}

// ---------------------------------------------------------------- Die Knochenorgel

/** Ein Schienbein als Orgelpfeife: Fuß, Labium, Schaft, oben der Gelenkkopf */
function pipe(p: Pix, x: number, top: number, bottom: number, w: number): void {
  const mouth = bottom - Math.round(w * 1.6) - 5;
  for (let y = top; y < bottom; y++) {
    const foot = y > mouth ? 1 - ((y - mouth) / (bottom - mouth)) * 0.55 : 1;
    const t = (y - top) / (bottom - top);
    const waist = 1 - 0.16 * Math.sin(clamp(t * 1.3, 0, 1) * 3.1);
    const r = (w / 2) * foot * waist;
    for (let k = Math.floor(-r); k < r; k++) {
      const s = (k + 0.5) / r;
      if (Math.abs(s) > 1) continue;
      const lum = 0.86 - Math.abs(s + 0.3) * 0.75;
      p.set(x + k, y, BONE[clamp(Math.round(lum * 5.4 + ((x + y) & 1 ? 0.2 : -0.2)), 1, 5)]);
    }
  }
  // der Kopf: zwei Rollen
  p.ball(x - w * 0.28, top, w * 0.42, w * 0.4, BONE.slice(1));
  p.ball(x + w * 0.28, top + 0.5, w * 0.42, w * 0.4, BONE.slice(1));
  // das Labium: ein schmales Maul, in dem es grün steht
  const m = Math.max(1, Math.round(w * 0.3));
  for (let k = -m; k < m; k++) {
    p.set(x + k, mouth - 2, BONE[1]);
    p.set(x + k, mouth - 1, GREEN_EYES[Math.abs(k + 0.5) < m * 0.5 ? 1 : 0]);
    p.set(x + k, mouth, GREEN_EYES[0]);
    p.set(x + k, mouth + 1, BONE[1]);
  }
  p.set(x - m - 1, mouth, BONE[5]);
  p.set(x + m, mouth, BONE[2]);
}

function organ(): Pix {
  const W = ORGEL_W * TILE,
    H = ORGEL_H * TILE,
    C = W / 2;
  const p = new Pix(W, H);
  for (let y = 0; y < ORGEL_H; y++) for (let x = 0; x < ORGEL_W; x++) p.blit(bricks(1371 + ((x * 3 + y * 5) % 7), CRYPT, 16, 16, 0.1, 1), x * TILE, y * TILE);
  const CASE = ramp('#0a0808', '#17110f', '#271c17', '#3a2a20', '#54402e', '#75593c');
  // Umriss des Prospekts: in der Mitte ein Turm, außen zwei, dazwischen geschwungene Felder
  const crown = (x: number): number => {
    const u = Math.abs(x - C);
    if (u < 25) return 13;
    if (u > 112 && u < 146) return 34;
    return 38 + Math.abs(Math.sin(((u - 25) / 87) * Math.PI)) * 20;
  };
  for (let y = 0; y < H; y++) {
    for (let x = 10; x < W - 10; x++) {
      const top = crown(x + 0.5) - 6;
      if (y < top) continue;
      p.set(x, y, CASE[y < top + 2 ? 5 : y < top + 4 ? 3 : (x * 3 + y) % 13 === 0 ? 2 : 1]);
    }
  }
  // Pfeifen
  const BASE = H - 56;
  for (let k = -2; k <= 2; k++) pipe(p, C + k * 9.4, 20 + Math.abs(k) * 7, BASE + 4, 9);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 13; k++) {
      const u = 31 + k * 6.4;
      pipe(p, C + s * u, Math.round(crown(C + u) + 6 + (k % 2) * 2), BASE, 5.6);
    }
    for (let k = -1; k <= 1; k++) pipe(p, C + s * (129 + k * 10), 42 + Math.abs(k) * 6, BASE + 4, 9.4);
  }
  // Pfeiler zwischen den Feldern, Gesims
  for (const s of [-1, 1]) for (const u of [26.5, 113, 146]) {
    for (let y = Math.round(crown(C + u - 2)) - 2; y < H - 6; y++) for (let k = -2; k < 2; k++) p.set(C + s * u + k, y, CASE[k === -2 ? 5 : k === 1 ? 1 : 3]);
  }
  const ledge = (y: number, x0: number, x1: number): void => {
    for (let x = x0; x < x1; x++) [5, 4, 3, 1, 0].forEach((i, k) => p.set(x, y + k, CASE[i]));
  };
  ledge(BASE + 2, 8, W - 8);
  ledge(H - 6, 6, W - 6);
  // Unterbau: Füllungen aus Rippen, mittig der Spieltisch
  for (let y = BASE + 8; y < H - 6; y++) for (let x = 12; x < W - 12; x++) p.set(x, y, CASE[(x * 3 + y) % 17 === 0 ? 1 : 2]);
  for (const s of [-1, 1]) {
    for (const u of [54, 92, 129]) {
      const cx = C + s * u;
      const w = u === 129 ? 13 : 16;
      for (let y = BASE + 11; y < H - 9; y++) for (let x = Math.round(cx - w); x < cx + w; x++) {
        const e = Math.min(x - cx + w, cx + w - x, y - BASE - 11, H - 9 - y);
        p.set(x, y, e < 1 ? CASE[5] : e < 2 ? CASE[0] : PITCH);
      }
      // Brustkorb, darüber ein Schädel
      for (let r = 0; r < 4; r++) for (const q of [-1, 1]) for (let i = 0; i <= 10; i++) {
        const a = i / 10;
        p.set(cx + q * Math.sin(a * 2.4) * (w - 5 - r), BASE + 27 + r * 4 + a * a * 5, BONE[4 - (i > 6 ? 2 : 0)]);
      }
      p.rect(Math.round(cx), BASE + 25, 1, 18, BONE[4]);
      drawSkull(p, cx, BASE + 11, { size: 16, pitch: 0.1, yaw: -s * 0.4, glow: u === 92 ? GREEN_EYES : undefined });
    }
  }
  // Manuale aus Zähnen
  for (let y = BASE + 10; y < H - 9; y++) for (let x = C - 26; x < C + 26; x++) p.set(x, y, CASE[y < BASE + 12 ? 5 : 0]);
  for (let r = 0; r < 3; r++) {
    const y = BASE + 17 + r * 6;
    for (let x = C - 22 - r; x < C + 22 + r; x++) {
      p.set(x, y, BONE[5]);
      p.set(x, y + 1, (x + r) % 3 === 0 ? BONE[1] : BONE[4]);
      p.set(x, y + 2, (x + r) % 3 === 0 ? BONE[0] : BONE[4]);
      p.set(x, y + 3, BONE[2]);
      if ((x + r * 2) % 7 < 4 && x % 3 === 0) p.rect(x, y, 2, 2, JET[1]);
    }
    for (const s of [-1, 1]) p.ball(C + s * (24 + r), y + 2, 1.6, 1.6, BONE);
  }
  // Bekrönung: Schädel auf den Türmen, ein Kranz aus Rippen um den mittleren
  for (let k = -5; k <= 5; k++) {
    if (!k) continue;
    const a = -Math.PI / 2 + k * 0.23;
    p.capsule(C + Math.cos(a) * 11, 15 + Math.sin(a) * 9, C + Math.cos(a) * (25 - Math.abs(k)), 17 + Math.sin(a) * (17 - Math.abs(k) * 0.3), 1.3, 0.7, BONE);
  }
  drawSkull(p, C, 1, { size: 25, pitch: 0.12, glow: GREEN_EYES });
  for (const s of [-1, 1]) {
    drawSkull(p, C + s * 129, 14, { size: 21, yaw: -s * 0.45, pitch: 0.14, glow: GREEN_EYES });
    for (const u of [60, 82]) drawSkull(p, C + s * u, 37 + (u === 60 ? 3 : 2), { size: 14, yaw: -s * 0.5, pitch: 0.16 });
  }
  return p;
}

// ---------------------------------------------------------------- Pfeiler, Stürze, Gewölbe

/** Winzige Buchstaben für die Inschrift: 3 × 5 Punkte */
const GLYPH: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', G: '011100101101011', H: '101101111101101', I: '111010010010111',
  L: '100100100100111', N: '110101101101101', O: '010101101101010', R: '110101110101101', S: '011100010001110', T: '111010010010010', '!': '010010010000010', ' ': '000000000000000',
};
function inscribe(p: Pix, x: number, y: number, s: string, c: Col, shade: Col): void {
  [...s].forEach((ch, k) => {
    const g = GLYPH[ch];
    for (let i = 0; i < 15; i++) if (g[i] === '1') {
      p.set(x + k * 4 + (i % 3), y + Math.floor(i / 3) + 1, shade);
    }
    for (let i = 0; i < 15; i++) if (g[i] === '1') p.set(x + k * 4 + (i % 3), y + Math.floor(i / 3), c);
  });
}

/**
 * Der Stein des Sturzes über einem Fallgitter, `cells` Schritte breit: oben Quader, unten das Band. Mit `text` steht links und rechts des
 * Schädels die Inschrift. Girlande, Knochen und Schädel setzt fein/beinhaus.ts davor.
 */
export function sturzStein(cells: number, text: boolean, R = CRYPT): Pix {
  const W = cells * TILE,
    C = W / 2;
  const p = new Pix(W, TILE);
  const top = bricks(1401, R, 32, 16, 0.08, 1);
  for (let x = 0; x < cells; x++) p.blit(top, x * TILE, 0);
  for (let x = 0; x < W; x++) {
    p.set(x, 15, R[0]);
    p.set(x, 16, R[5]);
    p.set(x, 17, R[3]);
    p.set(x, 18, R[0]);
    for (let y = 19; y < 28; y++) p.set(x, y, R[(x + y) % 9 === 0 ? 1 : 2]);
    p.set(x, 28, R[0]);
    p.set(x, 29, R[5]);
    p.set(x, 30, R[3]);
    p.set(x, 31, R[0]);
  }
  if (text) {
    // HALT! HIER BEGINNT DAS REICH DES TODES – links und rechts des Schädels, je zwei Zeilen. Vom Gewölbe aus sieht man
    // nur die untere Hälfte des Sturzes, darum sitzen sie so tief
    for (let y = 16; y < 32; y++) for (const x0 of [1, C + 14]) for (let x = 0; x < C - 15; x++) p.set(x0 + x, y, R[y === 16 || x === 0 ? 1 : y === 31 || x === C - 16 ? 5 : 2]);
    const ink = BONE[5];
    inscribe(p, 16, 18, 'HALT!', ink, R[0]);
    inscribe(p, 2, 25, 'HIER BEGINNT', ink, R[0]);
    inscribe(p, C + 20, 18, 'DAS REICH', ink, R[0]);
    inscribe(p, C + 20, 25, 'DES TODES', ink, R[0]);
  }
  return p;
}

/** Gewölbe: Stein zwischen Gurten aus Rippen, im Scheitel ein Kranz mit Schädel */
function vaulting(): Pix {
  const p = bricks(1411, CRYPT, 16, 8, 0.12, 1);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, mul(p, x, y, 0.75, 0.75, 0.75));
  for (let i = -2; i < TILE + 2; i++) {
    for (const [x, y] of [[i, i], [i, TILE - 1 - i]]) {
      p.set(x - 1, y, BONE[2]);
      p.set(x, y, BONE[(i >> 1) & 1 ? 4 : 3]);
      p.set(x + 1, y, BONE[1]);
    }
  }
  p.disc(16, 16, 6.5, 6.5, BONE[1]);
  for (let k = 0; k < 10; k++) p.ball(16 + Math.cos(k * 0.628) * 5.4, 16 + Math.sin(k * 0.628) * 5.4, 1.6, 1.6, BONE);
  p.disc(16, 16, 3.6, 3.6, CRYPT[0]);
  drawSkull(p, 16, 11, { size: 10, jaw: false, pitch: -0.2 });
  return p;
}

/** Balkendecke über Archiv und Siederei */
function beams(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(1421);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const e = y % 16;
      p.set(x, y, e < 6 ? WOOD[clamp((e === 0 ? 4 : e === 5 ? 0 : 3) - (rng() < 0.2 ? 1 : 0), 0, 5)] : WOOD[x % 8 === 7 || rng() < 0.08 ? 0 : 1]);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Böden

function puddle(bits: number): Pix {
  const p = slabs(1431 + (bits % 3), 1 + (bits % 4), FLAG, 2, 2, 1);
  const rim = tileNoise(1441, 5, 5),
    fine = tileNoise(1442, 11, 11);
  const c = [bits & 1, (bits >> 1) & 1, (bits >> 2) & 1, (bits >> 3) & 1];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const w = (c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[2] * (1 - u) + c[3] * u) * v + (rim(u, v) - 0.5) * 0.62 + (fine(u, v) - 0.5) * 0.16;
      if (w < 0.36) continue;
      if (w < 0.5 && bits !== 15) p.set(x, y, mul(p, x, y, 0.6, 0.66, 0.68));
      else {
        const m = 0.44 - 0.24 * clamp((w - 0.5) * 2.4, 0, 1);
        p.set(x, y, w < 0.55 && bits !== 15 ? FLAG[3] : mul(p, x, y, m * 0.8, m, m * 1.1));
        shine(p, x, y, WET);
      }
    }
  }
  return p;
}

/** Bodenplatte mit Knochensplittern */
function flag(seed: number, layout: number): Pix {
  const p = slabs(seed, layout, FLAG, 2, 3, 2);
  const rng = mulberry32(seed + 5);
  for (let k = 0; k < 4; k++) {
    const x = Math.floor(rng() * 28),
      y = Math.floor(rng() * 28);
    p.set(x, y, BONE[4]);
    p.set(x + 1, y + (rng() < 0.5 ? 0 : 1), BONE[3]);
    if (rng() < 0.4) p.set(x + 2, y, BONE[2]);
  }
  return p;
}

/** Grabplatte im Boden: Kreuz, Schädel mit Gebein oder Stundenglas, vom Laufen glatt getreten */
function grave(kind: number): Pix {
  const p = slabs(1451 + kind, 0, CHALK, 2, 0, 3);
  const cut = (x: number, y: number): void => {
    p.set(x, y, CHALK[0]);
    p.set(x + 1, y + 1, CHALK[4]);
  };
  const row = (x0: number, y: number, n: number): void => {
    for (let x = 0; x < n; x++) if ((x * 7 + y * 3) % 5) cut(x0 + x, y);
  };
  for (let i = 3; i < 28; i++) for (const [x, y] of [[i, 3], [i, 27], [3, i], [27, i]]) p.set(x, y, CHALK[1]);
  if (kind === 0) {
    for (let y = 6; y < 20; y++) for (const x of [15, 16]) cut(x, y);
    for (let x = 10; x < 22; x++) for (const y of [10, 11]) cut(x, y);
    row(8, 22, 15);
    row(10, 24, 11);
  } else if (kind === 1) {
    drawSkull(p, 16, 5, { size: 14, R: CHALK, pitch: 0.05 });
    for (let k = 0; k < 14; k++) {
      cut(9 + k, 19 + Math.round(k * 0.28));
      cut(9 + k, 23 - Math.round(k * 0.28));
    }
  } else {
    for (let k = 0; k < 7; k++) for (const s of [-1, 1]) for (const q of [6 + k, 20 - k]) cut(16 + s * (6 - k), q);
    for (let x = 9; x < 23; x++) {
      cut(x, 5);
      cut(x, 21);
    }
    row(8, 24, 16);
  }
  return p;
}

/** Boden des Chors: schwarzer Schiefer und Elfenbein, poliert; bei `inlay` ein Stern aus Schenkelknochen */
function choir(seed: number, inlay: boolean): Pix {
  const p = new Pix(TILE, TILE);
  const n = tileNoise(seed, 4, 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const v = n((x + 0.5) / TILE, (y + 0.5) / TILE);
      let c: Col = JET[1 + (v > 0.6 ? 1 : 0) + (Math.abs(v - 0.45) < 0.02 ? 2 : 0)];
      if (x === 0 || y === 0) c = JET[4];
      if (x === 31 || y === 31) c = JET[0];
      if (inlay) {
        const dx = x - 15.5,
          dy = y - 15.5;
        const r = Math.hypot(dx, dy),
          a = ((Math.atan2(dy, dx) / Math.PI) * 4 + 8) % 1;
        if (r < 12.5 && r > 4 && (0.5 - Math.abs(a - 0.5)) * r * 0.78 < (r > 10 ? 1.7 : 0.8)) c = OLD[r > 10 ? 4 : 3];
        if (r < 3.4) c = OLD[r < 2 ? 1 : 4];
        if (r > 13.6 && r < 14.6) c = OLD[2];
      }
      p.set(x, y, c);
      shine(p, x, y, POLISHED);
    }
  }
  return p;
}

/** Läufer im Chor: ein Band aus Wirbeln zwischen Elfenbeinleisten; side: -1 = linke Hälfte, 1 = rechte */
function runner(side: number): Pix {
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const e = side < 0 ? x : TILE - 1 - x;
      let c: Col = JET[(x * 5 + y * 3) % 11 === 0 ? 2 : 1];
      if (e === 3 || e === 11) c = OLD[4];
      else if (e === 4 || e === 12) c = OLD[1];
      else if (e > 5 && e < 10) c = y % 8 < 5 ? OLD[y % 8 === 0 ? 5 : e === 6 || e === 9 ? 3 : 4] : JET[0];
      // in der Mitte Rauten, von beiden Hälften zusammen gebildet
      const d = TILE - 1 - e + Math.abs((y % 32) - 15.5);
      if (e > 13 && d > 14 && d < 16) c = OLD[3];
      if (e > 13 && d < 4) c = OLD[4];
      p.set(x, y, c);
      shine(p, x, y, POLISHED);
    }
  }
  return p;
}

/** Graberde mit Moos und dem, was sie wieder hergibt */
function earth(seed: number, moss: number): Pix {
  const rng = mulberry32(seed);
  const p = new Pix(TILE, TILE);
  const n = tileNoise(1471, 4, 4),
    m = tileNoise(1472, 9, 9);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE,
        v = (y + 0.5) / TILE;
      const g = n(u, v) * 0.6 + m(u, v) * 0.4 + moss;
      const i = 1 + Math.floor(m(v, u) * 2.6) + (rng() < 0.15 ? 1 : 0);
      p.set(x, y, (g > 0.56 ? TURF : SOIL)[clamp(i, 0, 4)]);
    }
  }
  for (let k = 0; k < 8 + moss * 60; k++) {
    const x = Math.floor(rng() * TILE),
      y = Math.floor(rng() * TILE);
    p.set(x, y, TURF[1]);
    p.set(x, (y + TILE - 1) % TILE, rng() < 0.3 ? MOSS[1] : TURF[3]);
  }
  for (let k = 0; k < 3; k++) {
    const x = 4 + rng() * 22,
      y = 4 + rng() * 22,
      a = rng() * 3.1;
    p.line(x, y, x + Math.cos(a) * 5, y + Math.sin(a) * 5, BONE[3]);
    p.set(x, y, BONE[5]);
    p.set(x + Math.cos(a) * 5, y + Math.sin(a) * 5, BONE[4]);
  }
  if (seed % 3 === 0) drawSkull(p, 9 + rng() * 14, 8 + rng() * 10, { size: 10, jaw: false, yaw: rng() - 0.5, base: -0.6 });
  return p;
}

/** Totenwasser: handbreit über schwarzem Grund, in dem Gesichter liegen */
function deadWater(seed: number, face: boolean): Pix {
  const R = ramp('#020506', '#050a0c', '#081114', '#0d1a1e', '#142a2e');
  const p = new Pix(TILE, TILE);
  const n = tileNoise(1481, 5, 5);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, R[1 + Math.floor(n((x + 0.5) / TILE, (y + 0.5) / TILE) * 2.4)]);
  if (face) {
    const rng = mulberry32(seed);
    drawSkull(p, 10 + rng() * 12, 6 + rng() * 6, { size: 17, yaw: rng() - 0.5, R: ramp('#020506', '#050b0c', '#0a1614', '#10231f', '#18322b', '#22443a'), pitch: -0.3 });
  }
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) shine(p, x, y, WET);
  return p;
}

/** Runen im Altarhof: der alte Kreis, in Schiefer eingelegt */
function rune(): Pix {
  const p = choir(1491, false);
  const V = [emi('#6d2fb8'), emi('#b56bff'), emi('#e6c8ff')];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.abs(x - 15.5) + Math.abs(y - 15.5);
      if (d > 11.5 && d < 13.2) p.set(x, y, V[(x + y) & 3 ? 1 : 0]);
      if (d < 3.2) p.set(x, y, V[d < 1.6 ? 2 : 1]);
      if (d > 5.5 && d < 7 && (x < 13 || x > 18) && (y < 13 || y > 18)) p.set(x, y, V[0]);
    }
  }
  return p;
}

const rows = (R: Col[], seed: number, fn: (x: number, y: number, r: number) => number): Pix => {
  const rng = mulberry32(seed);
  const p = new Pix(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, R[clamp(Math.round(fn(x, y, rng())), 0, R.length - 1)]);
  return p;
};

// ---------------------------------------------------------------- Steinmetzarbeiten

/** Schauseite der Kirche: große Quader; `rib` mit einer Lisene aus Wirbeln */
function face(rib: boolean): Pix {
  const p = bricks(1501, CHALK, 32, 16, 0.1, 2);
  if (rib) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 9; x < 23; x++) p.set(x, y, CHALK[x === 9 ? 5 : x === 22 ? 0 : x < 12 ? 4 : 2]);
      const e = y % 8;
      const half = e < 5 ? 4.6 - Math.abs(e - 2) * 0.7 : 2;
      for (let x = 11; x < 21; x++) if (Math.abs(x + 0.5 - 16) < half) p.set(x, y, BONE[clamp((e < 5 ? 5 : 2) - Math.floor((x - 11) / 4) - (e === 4 ? 1 : 0), 0, 5)]);
      if (e === 1 || e === 2) for (const x of [10, 21]) p.set(x, y, BONE[4]);
    }
  }
  return p;
}

/** Blendbogen in der Schauseite, darin gestapelte Schädel */
function blindArch(): Pix {
  const p = bricks(1511, CHALK, 16, 8, 0.1, 1);
  arch(p, 16, 11, 14, 31, [CHALK[5], CHALK[3], CHALK[0]], () => BONE[0]);
  for (const [x, y] of [[16, 5], [11, 14], [21, 14], [8.5, 23], [16, 23], [23.5, 23]]) {
    const s = new Pix(TILE, TILE);
    drawSkull(s, x, y, { size: 12, jaw: false, yaw: (x - 16) * 0.06, pitch: 0.15, glow: y === 5 ? GREEN_EYES : undefined });
    for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) if (s.has(i, j) && inArch(i + 0.5, j + 0.5, 16, 9.4, 14)) {
      const q = (j * TILE + i) * 4;
      p.set(i, j, (s.d[q] << 16) | (s.d[q + 1] << 8) | s.d[q + 2] | (s.d[q + 3] === 128 ? 0x1000000 : 0));
    }
  }
  return p;
}

/** Brüstung der Terrasse: Schenkelknochen statt Säulchen (untere Hälfte) */
function balusters(): Pix {
  const p = rows(CHALK, 1521, (x, y) => (y < 19 ? [5, 4, 1][clamp(y - 16, 0, 2)] : y > 28 ? [5, 3, 0][clamp(y - 29, 0, 2)] : (x + y) % 7 === 0 ? 1 : 0));
  for (let k = 0; k < 4; k++) {
    const x = k * 8 + 4;
    p.capsule(x, 20, x, 27, 1.3, 1.3, BONE);
    for (const y of [20, 27.5]) for (const s of [-1.4, 1.4]) p.ball(x + s, y, 1.7, 1.5, BONE);
  }
  return p;
}

/** Bordwand des Nachens (untere Hälfte) und der Blick hinein */
function boatSide(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(1541);
  for (let y = 16; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const e = (y - 16) % 5;
    p.set(x, y, y < 18 ? WOOD[5 - (y - 16)] : y > 28 ? MOSS[rng() < 0.4 ? 1 : 0] : WOOD[e === 4 ? 0 : e === 0 ? 4 : rng() < 0.2 ? 2 : 3]);
    if (x % 16 === 3 && e === 2) p.set(x, y, IRON[4]);
  }
  for (const x of [8, 24]) p.capsule(x, 19, x, 27, 1.4, 1.1, BONE);
  return p;
}
function boatTop(): Pix {
  const p = new Pix(TILE, TILE);
  const rng = mulberry32(1542);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, y < 4 || y > 27 ? WOOD[y === 0 || y === 28 ? 5 : y === 3 || y === 31 ? 1 : 4] : WOOD[y % 6 === 0 ? 0 : 1]);
  for (let k = 0; k < 9; k++) shaft(p, Math.floor(rng() * 32), Math.floor(rng() * 32) + 9, 6 + Math.floor(rng() * 18), Math.floor(rng() * 2));
  for (const [x, y, w] of [[7, 5, 0.6], [19, 13, -0.4], [28, 6, 0.1], [11, 17, -0.8]]) drawSkull(p, x, y, { size: 11, yaw: w, pitch: -0.5, jaw: false });
  return p;
}

export function ossuarTiles(list: Pix[]): void {
  const split = (p: Pix, at: number, w: number, h: number): void => {
    for (let r = 0; r < h; r++) for (let k = 0; k < w; k++) {
      const q = new Pix(TILE, TILE);
      for (let y = 0; y < TILE; y++) q.d.set(p.d.subarray(((r * TILE + y) * p.w + k * TILE) * 4, ((r * TILE + y) * p.w + (k + 1) * TILE) * 4), y * TILE * 4);
      list[at + r * w + k] = q;
    }
  };
  for (let k = 0; k < 4; k++) list[T.BH_FLAG0 + k] = flag(1551 + k, 1 + k);
  for (let k = 0; k < 16; k++) list[T.BH_WET0 + k] = puddle(k);
  for (let k = 0; k < 3; k++) list[T.BH_GRAVE0 + k] = grave(k);
  list[T.BH_RUNE] = rune();
  list[T.BH_CHOIR] = choir(1561, false);
  list[T.BH_CHOIR2] = choir(1562, true);
  list[T.BH_RUN_L] = runner(-1);
  list[T.BH_RUN_R] = runner(1);
  for (let k = 0; k < 3; k++) list[T.BH_EARTH0 + k] = earth(1569 + k, k * 0.07);
  list[T.BH_WATER] = deadWater(1571, false);
  list[T.BH_WATER2] = deadWater(1572, true);
  list[T.BH_WATER3] = deadWater(1575, true);
  list[T.BH_STEP] = rows(CHALK, 1581, (x, y, r) => (y % 8 === 0 ? 1 : y % 8 === 7 ? 5 : y % 8 > 1 && x % 16 === 15 ? 1 : 3) + (r < 0.1 ? 1 : r > 0.86 ? -1 : 0));
  list[T.BH_RISER] = rows(CHALK, 1582, (x, y, r) => (y % 4 === 0 ? 4 : y % 4 === 3 ? 0 : x % 16 === 15 ? 0 : 2 - (r < 0.14 ? 1 : 0)));
  list[T.BH_CAP] = rows(CHALK, 1583, (x, y, r) => (x === 0 || y === 0 ? 5 : x === 31 || y === 31 ? 1 : 3 + (r < 0.1 ? 1 : r > 0.88 ? -1 : 0)));
  list[T.BH_STONE] = bricks(1615, CRYPT, 32, 16, 0.1, 3);
  list[T.BH_HAKEN] = hooks();
  split(hearth(), T.BH_HERD, 4, 2);
  split(organ(), T.BH_ORGEL, ORGEL_W, ORGEL_H);
  list[T.BH_VAULT] = vaulting();
  list[T.BH_BEAMS] = beams();
  list[T.BH_FACE] = face(false);
  list[T.BH_LISENE] = face(true);
  list[T.BH_BLIND] = blindArch();
  list[T.BH_BALU] = balusters();
  list[T.BH_BOAT] = boatSide();
  list[T.BH_BOATTOP] = boatTop();
  list[T.BH_TABLE] = rows(WOOD, 1631, (x, y, r) => (y < 16 ? 0 : y < 19 ? 5 - (y - 16) : x % 28 < 4 ? 3 : y > 29 ? 2 : 0) - (r < 0.1 ? 1 : 0));
  const top = rows(WOOD, 1632, (x, y, r) => (y % 11 === 0 ? 1 : 3 + (r < 0.12 ? 1 : r > 0.85 ? -1 : 0) + (x === 0 ? 1 : 0)));
  for (const [x, y, w] of [[8, 5, 0.5], [22, 14, -0.6]]) drawSkull(top, x, y, { size: 12, yaw: w, pitch: -0.4, jaw: false });
  shaft(top, 12, 27, 7, 0);
  shaft(top, 3, 14, 24, 1);
  list[T.BH_TABLETOP] = top;
  // Kessel: genietetes Eisen, am Rand läuft es über
  const pot = rows(IRON, 1633, (x, y, r) => 4 - Math.abs((x % 32) - 11) * 0.16 - (y % 12 === 0 ? 1.4 : 0) - (y > 26 ? 1 : 0) - (r < 0.1 ? 1 : 0));
  for (let k = 0; k < 4; k++) for (const y of [10, 22]) pot.set(k * 8 + 4, y, IRON[4]);
  for (const [x, n] of [[5, 9], [13, 5], [22, 12], [28, 6]]) for (let y = 8; y < 8 + n; y++) pot.set(x, y, BREW[y < 10 ? 2 : 1]);
  list[T.BH_POT] = pot;
  const brew = new Pix(TILE, TILE);
  const bn = tileNoise(1634, 4, 4);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) brew.set(x, y, BREW[clamp(Math.floor(bn((x + 0.5) / TILE, (y + 0.5) / TILE) * 3), 0, 2)]);
  list[T.BH_BREW] = brew;
}
