// Das Tor am Altar, das sich öffnet, wenn eine Arena bezwungen ist (mechanics/portal.ts): ein Spitzbogen aus Gold, der als
// Körper im Raum steht. Hier entstehen seine Ansichten – Vorder- und Rückseite, dazu die Streifen für alles, was in die
// Tiefe geht. Zusammengesetzt wird er in mechanics/portal.ts; was in ihm zu sehen ist, malt der Shader GATE_FS.
// 32 Pixel sind ein Schritt, wie überall.
import { Pix, emi, ramp, type Col } from '../gfx/pix';
import { clamp, mulberry32 } from '../core/util';

/** Größe des Tors in Pixeln */
export const GATE_W = 60,
  GATE_H = 78;
/** Lichte Breite (halb), die Höhe, in der der Bogen ansetzt, und wie dick der Rahmen ist */
export const GATE_HALF = 19,
  GATE_SPRING = 32,
  GATE_BAND = 7;
/** Radius der beiden Kreise, aus denen der Spitzbogen besteht (ihre Mitten liegen auf der Höhe des Ansatzes) */
export const GATE_R = 34;
/** Tiefe des Streifens für Laibung und Außenseite */
export const GATE_SIDE = 16;

const GOLD = ramp('#2c1a06', '#5f3b0c', '#9a6714', '#d09a2a', '#f3cb58', '#fff0aa');
const DARK = ramp('#0a0711', '#17131f', '#2b2539', '#433b57', '#5f5577', '#81769b');
/** Die Zeichen im Rahmen: erst sind sie nur eingeritzt, dann glühen sie auf */
const GEM: Col[] = ['#0d3f86', '#1f86e0', '#6fd0ff', '#e4faff'].map((c) => emi(c));

/** Abstand (Pixel) zum Rand der Öffnung, außen positiv; u = quer ab der Mitte, v = Höhe über dem Fuß */
export function gateEdge(u: number, v: number): number {
  const a = Math.abs(u);
  if (v <= GATE_SPRING) return a - GATE_HALF;
  return Math.hypot(a + GATE_R - GATE_HALF, v - GATE_SPRING) - GATE_R;
}

/** Die Zeichen sitzen in einer Reihe im Rahmen: Höhe am Pfosten bzw. Winkel am Bogen; jedes drei Pixel breit, fünf hoch */
const RUNES = [
  ['.X.', 'XXX', '.X.', 'X.X', 'X.X'],
  ['X.X', '.X.', 'XXX', '.X.', '.X.'],
  ['XXX', 'X..', 'XX.', 'X..', 'XXX'],
  ['X.X', 'XXX', '.X.', 'XXX', 'X.X'],
];

/** Ort und Zeichen jeder Rune (Pixel im Bild, linke obere Ecke) */
function runeSpots(): { x: number; y: number; k: number }[] {
  const out: { x: number; y: number; k: number }[] = [];
  const cx = GATE_W / 2;
  const mid = GATE_BAND / 2;
  const put = (u: number, v: number, k: number): void => {
    for (const s of [-1, 1]) out.push({ x: Math.round(cx + s * u - 1.5), y: Math.round(GATE_H - v - 2.5), k });
  };
  put(GATE_HALF + mid, 16, 0);
  put(GATE_HALF + mid, 26, 1);
  for (const [i, a] of [0.24, 0.52].entries()) put(Math.cos(a) * (GATE_R + mid) - (GATE_R - GATE_HALF), GATE_SPRING + Math.sin(a) * (GATE_R + mid), 2 + i);
  return out;
}

/** Vorder- wie Rückseite: der Bogen mit Wulst und Kehle, von links oben beleuchtet */
function arch(): Pix {
  const p = new Pix(GATE_W, GATE_H);
  const cx = GATE_W / 2;
  const rnd = mulberry32(77);
  for (let y = 0; y < GATE_H; y++) {
    for (let x = 0; x < GATE_W; x++) {
      const u = x + 0.5 - cx,
        v = GATE_H - y - 0.5;
      const e = gateEdge(u, v);
      if (e < 0 || e >= GATE_BAND) continue;
      // wohin die Fläche quer zum Rahmen zeigt: am Pfosten zur Seite, am Bogen nach außen
      const a = v <= GATE_SPRING ? 0 : Math.atan2(v - GATE_SPRING, Math.abs(u) + GATE_R - GATE_HALF);
      const lit = (Math.sign(u) * Math.cos(a) * -0.75 + Math.sin(a) * 0.65) * (e < GATE_BAND / 2 ? -1 : 1);
      const i = Math.floor(e);
      // Kante, Wulst, vertieftes Band, Wulst, Kante
      const rim = i === 0 || i === GATE_BAND - 1,
        roll = i === 1 || i === GATE_BAND - 2;
      let k = rim ? 1.5 + lit * 0.9 : roll ? 3.6 + lit * 1.3 : 1.5 - lit * 0.5;
      if (!rim && !roll && rnd() < 0.12) k += rnd() < 0.5 ? -0.7 : 0.7;
      // Perlen auf dem äußeren Wulst
      if (i === GATE_BAND - 2 && ((v <= GATE_SPRING ? Math.floor(v) : Math.floor(a * (GATE_R + GATE_BAND))) & 3) === 0) k -= 1.6;
      k += (x + y) & 1 ? 0.22 : -0.22;
      p.set(x, y, GOLD[clamp(Math.round(k), 0, 5)]);
    }
  }
  for (const s of runeSpots()) p.stamp(s.x, s.y, RUNES[s.k], { X: GOLD[0] });
  return p;
}

/** Nur die Zeichen, wie sie glühen */
function runes(): Pix {
  const p = new Pix(GATE_W, GATE_H);
  for (const s of runeSpots()) RUNES[s.k].forEach((row, j) => [...row].forEach((c, i) => c === 'X' && p.set(s.x + i, s.y + j, GEM[j === 2 ? 2 : 1])));
  return p;
}

/** Ein Quader: Kapitell oder Sockel, w mal h Pixel, oben und unten eine Leiste */
function block(w: number, h: number, stud: boolean): Pix {
  const p = new Pix(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let k = y === 0 ? 5 : y === 1 ? 3.6 : y === h - 1 ? 0 : y === h - 2 ? 2.4 : 2.2;
      if (x === 0) k += 0.8;
      if (x === w - 1) k -= 1;
      if (y > 1 && y < h - 2) k += (x + y) & 1 ? 0.3 : -0.3;
      p.set(x, y, GOLD[clamp(Math.round(k), 0, 5)]);
    }
  }
  if (stud) {
    const cx = w >> 1,
      cy = h >> 1;
    p.rect(cx - 2, cy - 2, 4, 4, GOLD[0]);
    p.rect(cx - 1, cy - 1, 2, 2, GEM[1]);
  }
  return p;
}

/** Der Schlussstein: eine Raute mit einem Stein darin */
function keystone(): Pix {
  const p = new Pix(16, 20);
  for (let y = 0; y < 20; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = Math.abs(x - 7.5) / 8,
        dy = Math.abs(y - 9.5) / 10;
      const d = dx + dy;
      if (d > 1.02) continue;
      const lit = (7.5 - x) / 16 + (9.5 - y) / 20;
      p.set(x, y, d > 0.86 ? GOLD[lit > 0 ? 3 : 0] : d > 0.55 ? GOLD[clamp(Math.round(3 + lit * 4), 1, 5)] : d > 0.46 ? GOLD[0] : GEM[clamp(Math.floor(1.6 + lit * 4), 0, 3)]);
    }
  }
  return p;
}

/** Eine Spitze, wie sie auf den Pfosten sitzt */
function spike(): Pix {
  const p = new Pix(8, 18);
  for (let y = 0; y < 18; y++) {
    const half = y < 11 ? 0.6 + y * 0.2 : y < 13 ? 3.6 : 2.4;
    for (let x = 0; x < 8; x++) if (Math.abs(x - 3.5) <= half) p.set(x, y, GOLD[clamp(Math.round(3.4 - (x - 3.5) * 0.7 + (y >= 11 && y < 13 ? 0.8 : 0)), 0, 5)]);
  }
  return p;
}

/** Was in die Tiefe geht: der Länge nach geriffeltes Gold mit Nieten (in = Laibung, sie ist glatter und trägt eine Leiste) */
function side(inner: boolean): Pix {
  const p = new Pix(GATE_SIDE, 64);
  const rnd = mulberry32(inner ? 5 : 9);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < GATE_SIDE; x++) {
      const m = Math.min(x, GATE_SIDE - 1 - x);
      let k = m === 0 ? 4 : m === 1 ? 1 : inner ? (m === 5 ? 3.8 : m === 6 ? 1.2 : 2.4) : 2.6;
      if (m > 1 && (y & 15) === 0) k = 0.6;
      if (m > 1 && (y & 15) === 1) k += 1;
      if (m > 1 && rnd() < 0.14) k -= 0.8;
      if (!inner && m > 4 && ((y & 15) === 8 || (y & 15) === 9)) k = (y & 15) === 8 ? 5 : 1.4;
      p.set(x, y, GOLD[clamp(Math.round(k + ((x + y) & 1 ? 0.2 : -0.2)), 0, 5)]);
    }
  }
  return p;
}

/** Die Stufe: vorn dunkler Stein mit glühender Ritzung zwischen zwei goldenen Leisten, oben eine Platte mit goldenem Rand */
function stepFront(): Pix {
  const p = new Pix(64, 8);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 64; x++) {
      let c: Col = DARK[clamp(2 + (((x >> 1) + y) % 5 === 0 ? 1 : 0), 0, 5)];
      if (y === 0) c = GOLD[(x & 7) === 0 ? 3 : 4];
      else if (y === 1) c = GOLD[2];
      else if (y === 2) c = DARK[0];
      else if (y === 7) c = DARK[0];
      else if ((x & 15) === 15) c = DARK[0];
      p.set(x, y, c);
    }
  }
  // Pfeile, die hinauf weisen
  for (let k = 0; k < 4; k++) {
    const x = 7 + k * 16;
    p.set(x, 3, GEM[2]);
    p.rect(x - 1, 4, 3, 1, GEM[1]);
    p.rect(x - 2, 5, 5, 1, GEM[1]);
    p.erase(x, 5);
    p.set(x, 5, DARK[0]);
  }
  return p;
}

function stepTop(): Pix {
  const p = new Pix(64, 24);
  const rnd = mulberry32(21);
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 64; x++) {
      const m = Math.min(x, 63 - x, 23 - y);
      let c = DARK[rnd() < 0.14 ? 3 : 2];
      if ((x & 15) === 15) c = DARK[1];
      if (m < 2) c = GOLD[m === 0 ? 4 : 3];
      else if (m === 2) c = DARK[0];
      p.set(x, y, c);
    }
  }
  return p;
}

export function portalSprites(): Record<string, Pix> {
  return {
    tor: arch(),
    torrune: runes(),
    torsockel: block(14, 9, true),
    torsockel2: block(20, 9, true),
    torkapitell: block(12, 6, false),
    torkapitell2: block(20, 6, false),
    tordeckel: block(14, 20, false),
    torstein: keystone(),
    torspitze: spike(),
    torlaibung: side(true),
    torflanke: side(false),
    torstufe: stepFront(),
    torplatte: stepTop(),
  };
}
