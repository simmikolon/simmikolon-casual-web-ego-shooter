// Das Helm-Visier: der Rahmen, durch den man hinaussieht, und was das Glas an Spuren trägt.
// Wie alle Grafiken entsteht beides aus Code – hier aber erst, wenn die Bildbreite feststeht,
// denn der Rahmen folgt dem Bildrand. Die Form ist die einer Schutzbrille, von innen gesehen:
// ein einziges Glas, das ums Gesicht läuft, mit einem Ausschnitt für die Nase.
import { Pix, hex, emi, type Col } from '../gfx/pix';
import { mulberry32 } from '../core/util';

export interface VisorArt {
  w: number;
  h: number;
  /** der Rahmen: Farbe und Deckung wie bei den Sprites (0 = Glas, 128 = leuchtet, 255 = Helm) */
  frame: Uint8Array;
  /**
   * das Glas, vier Bytes je Pixel: Abstand zur Kante zwischen Glas und Rahmen in Pixeln (um LENS_EDGE
   * versetzt: darüber Glas, darunter Rahmen), Kratzer, Schmutz und Sprünge – ein Sprung zeigt sich,
   * sobald der Schaden (0..255) seinen Wert erreicht.
   */
  lens: Uint8Array;
}

/** Wert des ersten Kanals von `VisorArt.lens` genau auf der Kante: alles darüber ist Glas */
export const LENS_EDGE = 128;

/**
 * So weit rücken die Anzeigen vom Bildrand ab, wenn das Visier sie trägt: hinter den Rahmen passt
 * nichts. In der Höhe ist das der Abstand in der Bildmitte – zu den Seiten hin wandern sie wieder
 * um VISOR_BEND hinaus.
 */
export function visorInset(W: number): { x: number; y: number } {
  return { x: Math.round(W * 0.07), y: 15 };
}

/**
 * Das Glas läuft ums Gesicht: an den Seiten ist es dem Auge näher als in der Mitte. Was im Glas
 * steht, wirkt dort größer – um so viele Pixel rücken die Anzeigen am Bildrand von der Mitte weg
 * (siehe VISOR_FS). Der Rahmen folgt derselben Linie: über der Nasenwurzel zieht er herunter.
 */
export const VISOR_BEND = 8;
/** Sitzt der Helm, hängt unter dem Rahmen noch so viel Schale (Pixel) – sie zieht beim Aufsetzen durchs Bild */
export const HELM_SHELL = 64;

// Stärke des Rahmens über und unter den Augen, wo die Öffnung am höchsten ist – und an den Seiten
// (Anteil der Bildbreite)
const TOP = 5,
  BOTTOM = 5,
  SIDE = 0.03;
/**
 * Zur Bildmitte hin wird die Öffnung niedriger (dort ist das Glas am weitesten weg): über der
 * Nasenwurzel zieht der Rahmen herunter, darunter herauf. Höhe in Pixeln, Breite als Anteil der Bildbreite.
 */
const BROW_H = 9,
  BROW_W = 0.2,
  CHIN_H = 6,
  CHIN_W = 0.22;
/** ... und unten in der Mitte sitzt der Ausschnitt für die Nase */
const NOSE_H = 22,
  NOSE_W = 0.08;
/** Rundung der Ecken, als Anteil der Bildhöhe: außen läuft die Brille weich aus */
const R_TOP = 0.24,
  R_BOTTOM = 0.25;

/** Liegt (x, y) im Glas? */
function glassAt(x: number, y: number, W: number, H: number): boolean {
  const a = W / 2 - Math.round(W * SIDE);
  const dx = x + 0.5 - W / 2;
  const ax = Math.abs(dx);
  const bell = (w: number): number => Math.exp(-((dx / (W * w)) ** 2));
  const top = TOP + BROW_H * bell(BROW_W);
  const bottom = H - BOTTOM - CHIN_H * bell(CHIN_W) - NOSE_H * bell(NOSE_W);
  const yy = y + 0.5;
  if (yy < top || yy > bottom || ax > a) return false;
  const upper = yy < H / 2;
  const r = H * (upper ? R_TOP : R_BOTTOM);
  const qx = ax - (a - r),
    qy = upper ? top + r - yy : yy - (bottom - r);
  return qx <= 0 || qy <= 0 || qx * qx + qy * qy <= r * r;
}

/** Abstand jedes Pixels zur nächsten Stelle, an der `inside` den anderen Wert hat (Fase 3-4, in Pixeln). */
function distance(inside: Uint8Array, want: number, W: number, H: number): Float32Array {
  const d = new Float32Array(W * H);
  const BIG = 1e6;
  for (let i = 0; i < W * H; i++) d[i] = inside[i] === want ? BIG : 0;
  const pass = (x: number, y: number, ox: number, oy: number, c: number): void => {
    const X = x + ox,
      Y = y + oy;
    // jenseits des Bildrands ist Helm: dort endet das Glas, aber nicht der Rahmen
    const v = X < 0 || Y < 0 || X >= W || Y >= H ? (want === 1 ? 0 : BIG) : d[Y * W + X];
    if (v + c < d[y * W + x]) d[y * W + x] = v + c;
  };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      pass(x, y, -1, 0, 3);
      pass(x, y, 0, -1, 3);
      pass(x, y, -1, -1, 4);
      pass(x, y, 1, -1, 4);
    }
  for (let y = H - 1; y >= 0; y--)
    for (let x = W - 1; x >= 0; x--) {
      pass(x, y, 1, 0, 3);
      pass(x, y, 0, 1, 3);
      pass(x, y, 1, 1, 4);
      pass(x, y, -1, 1, 4);
    }
  for (let i = 0; i < W * H; i++) d[i] = Math.min(d[i], BIG) / 3;
  return d;
}

// Farben des Helms: dunkles, kühles Violettgrau – er steht im Schatten, Licht kommt nur durchs Glas
const LIP = [hex('#191624'), hex('#3a3650'), hex('#6c6890'), hex('#a4a0c8')];
const SEAL = hex('#060409');
const PAD = [hex('#15121e'), hex('#201c2c'), hex('#2c283c')];
const SHELL = [hex('#14111c'), hex('#0f0c16'), hex('#0a0810'), hex('#060509')];
const SEAM = hex('#050408');
const SEAM_LIT = hex('#221e30');
const RIVET = hex('#35314a'),
  RIVET_LIT = hex('#7a76a0'),
  RIVET_DARK = hex('#040307');
const SLOT = hex('#030205'),
  SLOT_LIT = hex('#2a2639');

/**
 * Baut Rahmen und Glas für ein Bild von W x H Pixeln. Das Licht kommt von oben links: die Kante
 * der Öffnung ist unten und rechts hell (dort schaut sie ihm entgegen), oben und links dunkel.
 */
export function buildVisor(W: number, H: number): VisorArt {
  const glass = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) glass[y * W + x] = glassAt(x, y, W, H) ? 1 : 0;
  // Abstand vom Rahmen zum Glas (für seine Schichten) und vom Glas zum Rahmen (für alles, was am Rand geschieht)
  const out = distance(glass, 0, W, H);
  const into = distance(glass, 1, W, H);
  const at = (f: Float32Array, x: number, y: number): number => f[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))];

  const p = new Pix(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (glass[y * W + x]) continue;
      const d = out[y * W + x];
      // Richtung zur Öffnung hin: dorthin fällt der Abstand
      const gx = at(out, x + 1, y) - at(out, x - 1, y),
        gy = at(out, x, y + 1) - at(out, x, y - 1);
      const gl = Math.hypot(gx, gy) || 1;
      const lit = (gx * 0.55 + gy * 0.8) / gl;
      const chk = (x + y) & 1;
      let c: Col;
      if (d <= 1.4) c = LIP[lit > 0.55 ? 3 : lit > 0.1 ? 2 : lit > -0.45 ? 1 : 0];
      else if (d <= 3) c = SEAL;
      else if (d <= 5) c = PAD[lit > 0.3 ? 2 : lit > -0.3 ? 1 : 0];
      else if (d <= 6) c = SEAM;
      else if (d <= 7) c = lit > 0 ? SEAM_LIT : SHELL[0];
      else {
        // die Schale verliert sich zum Bildrand hin im Dunkeln, gerastert statt weich
        const k = (d - 7) / 9 + (chk ? 0.25 : -0.25);
        c = SHELL[Math.max(0, Math.min(3, Math.floor(k + 0.5)))];
      }
      p.set(x, y, c);
    }
  }

  // Nieten: rings um die Öffnung, wo der Rahmen dick genug ist
  const cx = W / 2,
    cy = H / 2;
  for (let k = 0; k < 44; k++) {
    const a = ((k + 0.5) / 44) * Math.PI * 2;
    const ux = Math.cos(a),
      uy = Math.sin(a);
    for (let t = 20; t < W; t += 0.5) {
      const x = Math.round(cx + ux * t),
        y = Math.round(cy + uy * t);
      if (x < 2 || y < 2 || x >= W - 3 || y >= H - 3) break;
      if (glass[y * W + x] || out[y * W + x] < 10.5) continue;
      p.rect(x, y, 2, 2, RIVET);
      p.set(x, y, RIVET_LIT);
      p.set(x + 1, y + 2, RIVET_DARK);
      p.set(x + 2, y + 1, RIVET_DARK);
      break;
    }
  }
  // Lüftungsschlitze in den Wangenstücken, darüber je ein Lämpchen
  const slot = (x: number, y: number, w: number): void => {
    for (let i = 0; i < w; i++) {
      if (glass[y * W + x + i] || out[y * W + x + i] <= 8.5) continue;
      p.set(x + i, y, SLOT);
      p.set(x + i, y + 1, SLOT_LIT);
    }
  };
  for (let i = 0; i < 3; i++) {
    slot(4 + i, H - 6 - i * 3, 9 - i);
    slot(W - 13, H - 6 - i * 3, 9 - i);
  }
  // der Sensor in der Stirn: ein rotes Auge, das im Shader langsam pulst
  p.rect(cx - 1, 3, 2, 2, emi('#ff3a4e'));
  p.set(cx - 2, 3, hex('#3a0a12'));
  p.set(cx + 1, 4, hex('#3a0a12'));
  // Kennung oben links: ein Strichcode aus fünf Strichen, wie eingeprägt
  const rnd = mulberry32(W * 31 + 7);
  for (let i = 0, x = 6; i < 6; i++) {
    const w = rnd() < 0.4 ? 2 : 1;
    if (!glass[4 * W + x] && out[4 * W + x] > 8.5) p.rect(x, 3, w, 4, SEAM_LIT);
    x += w + 1;
  }
  // ... und oben rechts zwei Lämpchen: Funk und Strom
  if (out[4 * W + W - 8] > 8.5) {
    p.rect(W - 9, 4, 2, 2, emi('#5ff2ff'));
    p.rect(W - 13, 4, 2, 2, hex('#1d3a44'));
  }

  // ---- das Glas
  const lens = new Uint8Array(W * H * 4);
  // Abstand zur Kante, mit Vorzeichen: im Glas über LENS_EDGE, im Rahmen darunter
  for (let i = 0; i < W * H; i++) {
    lens[i * 4] = glass[i] ? LENS_EDGE + Math.max(1, Math.min(127, Math.round(into[i]))) : LENS_EDGE - Math.max(1, Math.min(127, Math.round(out[i])));
  }
  const mark = (x: number, y: number, ch: number, v: number, keep = false): void => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= H || !glass[y * W + x]) return;
    const i = (y * W + x) * 4 + ch;
    // bei den Sprüngen gilt der frühere: was einmal gerissen ist, bleibt es
    lens[i] = keep && lens[i] > 0 ? Math.min(lens[i], v) : Math.max(lens[i], v);
  };
  // Kratzer: feine, unterbrochene Striche, meist schräg – man sieht sie erst im Gegenlicht
  for (let k = 0; k < 16; k++) {
    let x = rnd() * W,
      y = rnd() * H;
    const a = (rnd() < 0.7 ? 0.7 : -0.5) + (rnd() - 0.5) * 0.7;
    const len = 5 + rnd() * 26,
      v = 90 + rnd() * 165;
    for (let t = 0; t < len; t++) {
      if (rnd() > 0.22) mark(x, y, 1, v * (0.5 + 0.5 * Math.sin((t / len) * Math.PI)));
      x += Math.cos(a);
      y += Math.sin(a);
    }
  }
  for (let k = 0; k < 46; k++) mark(rnd() * W, rnd() * H, 1, 60 + rnd() * 140);
  // Schmutz: Schlieren, die sich am Rand sammeln, wo der Handschuh nicht hinkommt
  const grid = 17;
  const gw = Math.ceil(W / grid) + 2,
    gh = Math.ceil(H / grid) + 2;
  const noise = new Float32Array(gw * gh);
  for (let i = 0; i < gw * gh; i++) noise[i] = rnd();
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!glass[y * W + x]) continue;
      const fx = x / grid,
        fy = y / grid;
      const ix = Math.floor(fx),
        iy = Math.floor(fy);
      const tx = fx - ix,
        ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx),
        sy = ty * ty * (3 - 2 * ty);
      const n = (noise[iy * gw + ix] * (1 - sx) + noise[iy * gw + ix + 1] * sx) * (1 - sy) + (noise[(iy + 1) * gw + ix] * (1 - sx) + noise[(iy + 1) * gw + ix + 1] * sx) * sy;
      const edge = Math.max(0, 1 - into[y * W + x] / 34);
      lens[(y * W + x) * 4 + 2] = Math.round(255 * Math.max(0, Math.min(1, (n - 0.42) * 2.4)) * edge);
    }
  }
  // Sprünge: drei Einschläge, von denen Risse ausstrahlen. Je weiter ein Stück vom Einschlag liegt,
  // desto mehr Schaden braucht es – so wachsen die Risse, statt auf einmal dazustehen.
  const crack = (x: number, y: number, a: number, len: number, v0: number, v1: number, depth: number): void => {
    let t = 0;
    while (t < len) {
      const seg = 3 + rnd() * 6;
      a += (rnd() - 0.5) * 0.9;
      for (let s = 0; s < seg && t < len; s++, t++) {
        mark(x, y, 3, Math.max(1, Math.round(v0 + (v1 - v0) * (t / len))), true);
        x += Math.cos(a);
        y += Math.sin(a);
      }
      // Seitenrisse zweigen ab und kommen etwas später
      if (depth > 0 && rnd() < 0.4) crack(x, y, a + (rnd() < 0.5 ? 1 : -1) * (0.5 + rnd() * 0.7), (len - t) * (0.35 + rnd() * 0.4), v0 + (v1 - v0) * (t / len) + 10, v1 + 14, depth - 1);
    }
  };
  const hits: [number, number, number, number, number][] = [
    [0.8, 0.3, 26, 96, 6],
    [0.17, 0.6, 92, 168, 6],
    [0.57, 0.82, 150, 236, 7],
  ];
  for (const [fx, fy, v0, v1, n] of hits) {
    const x = W * fx,
      y = H * fy;
    const turn = rnd() * 6.283;
    for (let k = 0; k < n; k++) crack(x, y, turn + (k / n) * 6.283 + (rnd() - 0.5) * 0.6, 14 + rnd() * 44, v0, Math.min(255, v1), 2);
  }
  return { w: W, h: H, frame: p.d, lens };
}
