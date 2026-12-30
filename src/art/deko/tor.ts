// Das Tor am Altar in voller Feinheit: ein Spitzbogen aus altem Gold, der als Körper im Raum steht. Hier entstehen seine Ansichten –
// Vorder- und Rückseite, dazu die Streifen für alles, was in die Tiefe geht; seine Maße stehen in art/portal.ts, zusammengesetzt wird es in
// game/mechanics/portal.ts. Gemeißelt wird wie bei den feinen Kacheln in Höhen (tiles/fein/meissel.ts), nur ist der Stoff Metall: blank auf
// den Kanten, in den Kehlen schwarz angelaufen. Zwei Bildpunkte sind hier ein Pixel jener Maße.
import { emi, Pix, ramp, type Col } from '../../gfx/pix';
import { clamp } from '../../core/util';
import { GATE_BAND, GATE_H, GATE_HALF, GATE_R, GATE_SIDE, GATE_SPRING, GATE_W, gateEdge } from '../portal';
import { Meissel, rauschen, type Strich } from '../tiles/fein/meissel';
import { cloud, type Deko } from './werkzeug';

const F = 2;
const GOLD = ramp('#1a0e04', '#38210a', '#5f3b0c', '#855510', '#ae781b', '#d09a2a', '#f3cb58', '#fff0aa');
/** Schwarzer Stein der Stufe */
const STEIN = ramp('#08060d', '#120f19', '#1e1a28', '#2b2539', '#3a334a', '#4c4461', '#675c80');
/** Die Zeichen im Rahmen: erst sind sie nur eingeritzt, dann glühen sie auf */
const GLUT: Col[] = ['#0a3272', '#1468bc', '#2f9cec', '#7cd4ff'].map((c) => emi(c));
const EDEL: Col[] = ['#051a3c', '#0a3068', '#104c96', '#1a6cc4', '#2f92e8', '#6cc8ff', '#e4faff'].map((c) => emi(c));

const korn = rauschen(9101, 26),
  fleck = rauschen(9102, 7),
  kratz = rauschen(9103, 6, 30);

/** Alt ist es: in Flecken angelaufen, hier und da zerkratzt und zerdellt */
function alt(m: Meissel, much = 1): void {
  m.alle((x, y, i) => {
    const f = fleck(x, y);
    m.ton[i] += (f > 0.66 ? 0.5 : f < 0.34 ? -0.7 : 0) * much;
    if (korn(x, y) > 0.86) m.h[i] -= 0.7 * much;
    if (kratz(x + y * 0.5, y) > 0.87) m.h[i] -= 0.5 * much;
  });
}
const LICHT = { ref: 3, base: 3.1, k: 1.25, schatten: 1.1 };

// ---------------------------------------------------------------- Zeichen

/** Die vier Zeichen als Striche auf 3 × 5 Feldern (die Mitten der Felder sind ganze Zahlen) */
const ZEICHEN: Strich[][] = [
  [[1, 0, 1, 2.4], [0, 1, 2, 1], [1, 2.4, 0, 4], [1, 2.4, 2, 4]],
  [[0, 0, 1, 1.4], [2, 0, 1, 1.4], [1, 1.4, 1, 4], [0, 2.3, 2, 2.3]],
  [[0, 0, 0, 4], [0, 0, 2, 0], [0, 2, 1.3, 2], [0, 4, 2, 4]],
  [[0, 0, 2, 4], [2, 0, 0, 4], [0, 1.1, 2, 1.1], [0, 2.9, 2, 2.9]],
];

/** Ort jedes Zeichens (Mitte, in Bildpunkten) und welches: in einer Reihe im Rahmen, Höhe am Pfosten bzw. Winkel am Bogen */
const ORTE: { x: number; y: number; k: number }[] = (() => {
  const out: { x: number; y: number; k: number }[] = [];
  const mid = GATE_BAND / 2;
  const put = (u: number, v: number, k: number): void => {
    for (const s of [-1, 1]) out.push({ x: Math.round((GATE_W / 2 + s * u) * F), y: Math.round((GATE_H - v) * F), k });
  };
  put(GATE_HALF + mid, 16, 0);
  put(GATE_HALF + mid, 26, 1);
  for (const [i, a] of [0.24, 0.52].entries()) put(Math.cos(a) * (GATE_R + mid) - (GATE_R - GATE_HALF), GATE_SPRING + Math.sin(a) * (GATE_R + mid), 2 + i);
  return out;
})();

/** Wie weit ein Punkt vom nächsten Strich eines Zeichens weg ist (in Bildpunkten) */
function strich(x: number, y: number): number {
  let d = 99;
  for (const o of ORTE) {
    if (Math.abs(x - o.x) > 6 || Math.abs(y - o.y) > 9) continue;
    for (const [ax, ay, bx, by] of ZEICHEN[o.k]) {
      const X0 = o.x + (ax - 1) * 1.9,
        Y0 = o.y + (ay - 2) * 2.1,
        dx = (bx - ax) * 1.9,
        dy = (by - ay) * 2.1;
      const t = clamp(((x - X0) * dx + (y - Y0) * dy) / (dx * dx + dy * dy), 0, 1);
      d = Math.min(d, Math.hypot(x - X0 - dx * t, y - Y0 - dy * t));
    }
  }
  return d;
}

/** Nur die Zeichen, wie sie glühen */
function zeichen(): Pix {
  const p = new Pix(GATE_W * F, GATE_H * F);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const d = strich(x + 0.5, y + 0.5);
    if (d < 1.05) p.set(x, y, GLUT[d < 0.5 ? 3 : d < 0.8 ? 2 : 1]);
  }
  return p;
}

// ---------------------------------------------------------------- der Bogen

/** Vorder- wie Rückseite: außen eine Schnur aus Perlen, innen ein gedrehter Wulst; dazwischen liegt vertieft das Band mit den Zeichen, von einem zum anderen läuft ein Stab */
function bogen(): Pix {
  const W = GATE_W * F,
    H = GATE_H * F;
  const m = new Meissel([GOLD], W, H);
  const BAND = GATE_BAND * F;
  const drin = new Uint8Array(W * H);
  m.alle((x, y, i) => {
    const u = (x - W / 2) / F,
      v = (H - y) / F;
    const e = gateEdge(u, v) * F;
    if (e < 0 || e >= BAND) return;
    drin[i] = 1;
    // Länge entlang des Rahmens, in Bildpunkten
    const a = v <= GATE_SPRING ? 0 : Math.atan2(v - GATE_SPRING, Math.abs(u) + GATE_R - GATE_HALF);
    const L = (v <= GATE_SPRING ? v : GATE_SPRING + a * (GATE_R + GATE_BAND / 2)) * F;
    let h: number;
    if (e < 1) h = 2.4;
    else if (e < 4.4) {
      // gedrehter Wulst: eine Kerbe alle acht Punkte, sie läuft schräg
      const q = (e - 2.7) / 1.8;
      h = 3 + 1.8 * Math.sqrt(Math.max(0, 1 - q * q)) - (((((L + e * 1.2) % 8) + 8) % 8) < 1.3 ? 1.5 : 0);
    } else if (e < 9.4) {
      h = 1.5;
      // der Stab hört vor jedem Zeichen spitz auf
      const frei = Math.min(...ORTE.map((o) => Math.hypot(x - o.x, y - o.y))) - 7.4,
        q = Math.abs(e - 6.9);
      if (frei > 0 && q < Math.min(1.2, frei * 0.6)) h = 3.6 - q * 0.8;
      const d = strich(x, y);
      if (d < 1.05) h = -0.6;
      else if (d < 1.9) h = 2.1;
    } else if (e < 13) {
      // Perlen, jede vier Punkte dick, dazwischen Luft
      const q = (e - 11.2) / 1.9,
        t = ((((L % 6) + 6) % 6) - 3) / 2.2;
      h = 1.8 + 3.4 * Math.sqrt(Math.max(0, 1 - q * q - t * t));
    } else h = 2.8;
    m.h[i] = h;
  });
  alt(m, 0.7);
  const p = m.bild(LICHT);
  for (let i = 0; i < W * H; i++) if (!drin[i]) p.erase(i % W, Math.floor(i / W));
  return p;
}

// ---------------------------------------------------------------- Körper

/** Ein Quader: Kapitell oder Sockel; oben und unten Leisten, dazwischen Blattwerk (Kapitell) oder ein Feld, stud = darin ein Stein */
function quader(w0: number, h0: number, stud: boolean, seed: number): Pix {
  const w = w0 * F,
    h = h0 * F;
  const m = new Meissel([GOLD], w, h);
  m.alle((x, y, i) => {
    const r = h - y;
    let H = 3;
    if (y < 1) H = 5;
    else if (y < 3) H = 4.6 + (y < 2 ? 0.4 : 0);
    else if (y < 4) H = 2;
    else if (r < 1.2) H = 2;
    else if (r < 3) H = 4.4;
    else if (r < 4) H = 1.8;
    else if (stud) {
      // ein vertieftes Feld in einem Rahmen
      const q = Math.min(x - 1, w - 1 - x, y - 4, h - 4 - y);
      H = q < 2 ? 3.6 : q < 3 ? 1.2 : 2 + (Math.abs(Math.abs(x - w / 2) - (y - h / 2) * 0.6 - w * 0.31) < 0.8 ? 1 : 0);
    } else {
      // stehende Blätter, eines neben dem anderen
      const t = ((x + 2) % 5) - 2.5,
        s = (y - 4) / (h - 8);
      H = Math.abs(t) < 0.9 + s * 1.4 ? 4 - Math.abs(t) * 0.5 - s * 0.8 : 1;
    }
    if (x < 1 || x > w - 1) H -= 0.8;
    m.h[i] = H;
  });
  alt(m);
  m.alle((x, y, i) => void (m.ton[i] += (cloud(x / 4, y / 4, 0, seed) - 0.5) * 0.7));
  const p = m.bild(LICHT);
  if (stud) edelstein(p, w / 2, h / 2, 3.6, 3.6, true);
  return p;
}

/** Ein geschliffener blauer Stein in seiner Fassung; eckig = vierkantig, sonst eine Raute */
function edelstein(p: Pix, cx: number, cy: number, rx: number, ry: number, eckig: boolean): void {
  const ab = (x: number, y: number): number => (eckig ? Math.max(Math.abs(x) / rx, Math.abs(y) / ry) : Math.abs(x) / rx + Math.abs(y) / ry);
  for (let y = Math.floor(cy - ry - 3); y < cy + ry + 3; y++) for (let x = Math.floor(cx - rx - 3); x < cx + rx + 3; x++) {
    if (x < 0 || y < 0 || x >= p.w || y >= p.h) continue;
    const X = x + 0.5 - cx,
      Y = y + 0.5 - cy;
    const d = ab(X, Y);
    if (d > 1) {
      if (eckig && d < 1 + 1.1 / rx) p.set(x, y, GOLD[0]);
      continue;
    }
    // Tafel in der Mitte, ringsum vier schräge Flächen: links oben hell, rechts unten dunkel, dort glimmt es hindurch
    const quer = eckig ? Math.abs(X) > Math.abs(Y) : X * Y < 0;
    let l: number;
    if (d < 0.46) l = 2.8 - (X / rx + Y / ry) * 1.8;
    else if (eckig) l = quer ? (X < 0 ? 3.6 : 1.4) : Y < 0 ? 4.4 : 0.6;
    else l = X < 0 ? (Y < 0 ? 4.4 : 2) : Y < 0 ? 2.8 : 0.6;
    if (d > 0.88) l -= 1;
    p.set(x, y, EDEL[clamp(Math.round(l), 0, 6)]);
  }
  p.set(cx - rx * 0.28, cy - ry * 0.3, EDEL[6]);
  p.set(cx - rx * 0.28 + 1, cy - ry * 0.3, EDEL[6]);
}

/** Der Schlussstein: eine Raute, gestuft und gekerbt, mit einem Stein darin, den vier Krallen halten */
function schlussstein(): Pix {
  const W = 32,
    H = 40;
  const m = new Meissel([GOLD], W, H);
  const mass = (x: number, y: number): number => Math.abs(x - 16) / 16 + Math.abs(y - 20) / 20;
  m.alle((x, y, i) => {
    const d = mass(x, y);
    let h = d > 0.93 ? 2 : d > 0.86 ? 3.6 : d > 0.8 ? 2 : d > 0.58 ? 2.2 + (0.8 - d) * 11 : d > 0.52 ? 5 : 1.4;
    // Strahlen auf der schrägen Fläche, je einer für jeden Finger breit
    if (d > 0.58 && d < 0.8 && Math.abs(((Math.atan2((y - 20) / 20, (x - 16) / 16) / Math.PI) * 14 + 28) % 1) < 0.26) h -= 1.3;
    // Krallen über den vier Ecken des Steins
    if (d > 0.47 && d < 0.62 && (Math.abs(x - 16) < 1.6 || Math.abs(y - 20) < 1.6)) h = 5.6;
    m.h[i] = h;
  });
  alt(m, 0.8);
  const p = m.bild(LICHT);
  const krallen = new Pix(W, H);
  krallen.blit(p, 0, 0);
  edelstein(p, 16, 20, 8.4, 10.6, false);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = mass(x + 0.5, y + 0.5);
    if (d > 1.01) p.erase(x, y);
    else if (d > 0.47 && d < 0.53 && (Math.abs(x + 0.5 - 16) < 1.6 || Math.abs(y + 0.5 - 20) < 1.6)) {
      const k = (y * W + x) * 4;
      p.set(x, y, (krallen.d[k] << 16) | (krallen.d[k + 1] << 8) | krallen.d[k + 2]);
    }
  }
  return p;
}

/** Eine Spitze, wie sie auf den Pfosten sitzt: gedrehter Dorn über einem Knauf */
function spitze(): Pix {
  const W = 16,
    H = 36;
  const m = new Meissel([GOLD], W, H);
  const halb = (y: number): number => (y < 21 ? 0.7 + y * 0.17 : y < 23 ? 3 : y < 28 ? 3.4 + 3.4 * Math.sqrt(1 - ((y - 25.5) / 2.6) ** 2) : y < 30 ? 3 : y < 32 ? 4.6 : 5.6);
  m.alle((x, y, i) => {
    const u = Math.abs(x - 8) / halb(y);
    m.h[i] = u > 1 ? 0 : 1 + 4.4 * Math.sqrt(1 - u * u) - (y < 21 && (((y + (x - 8) * 0.9) % 5) + 5) % 5 < 1.2 ? 1.2 : 0);
  });
  alt(m, 0.5);
  const p = m.bild({ ...LICHT, schatten: 0 });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.abs(x + 0.5 - 8) > halb(y + 0.5)) p.erase(x, y);
  return p;
}

/** Was in die Tiefe geht: Platte an Platte, mit Nieten geheftet (außen) oder glatt mit einer Leiste in der Mitte (Laibung). Kachelt der Länge nach */
function seite(innen: boolean): Pix {
  const W = GATE_SIDE * F,
    H = 64 * F;
  const m = new Meissel([GOLD], W, H);
  m.alle((x, y, i) => {
    const r = Math.min(x, W - x),
      t = y % 32;
    let h = r < 2 ? 4 : r < 3.4 ? 1 : 3;
    if (r >= 3.4) {
      // Stoß zweier Platten
      if (t < 1.4) h = 0.6;
      else if (t < 2.6) h = 3.7;
      else if (t > 30.6) h = 2.4;
      if (innen) {
        // Kehle und Rundstab
        const q = Math.abs(x - W / 2);
        if (q < 3) h = Math.max(h, 2 + 2.6 * Math.sqrt(1 - (q / 3) ** 2));
        else if (q < 4.4) h = 1;
        else if (q > 7 && q < 8) h += 0.8;
      } else {
        for (const [nx, ny] of [[8, 16], [24, 16], [8, 5], [24, 5], [8, 27], [24, 27]]) {
          const d = Math.hypot(x - nx, t - ny);
          if (d < 2.1) h = 3 + 2.4 * Math.sqrt(1 - (d / 2.1) ** 2);
          else if (d < 3) h = 2.2;
        }
        // in der Mitte jeder Platte ein geritztes Kreuz
        if (Math.min(Math.abs(x - 16), Math.abs(t - 16)) < 0.7 && Math.abs(x - 16) + Math.abs(t - 16) < 7) h -= 1.4;
      }
    }
    m.h[i] = h;
  });
  alt(m);
  return m.bild({ ...LICHT, base: 2.7 });
}

/** Oben und unten auf Sockel und Kapitell */
function deckel(): Pix {
  const W = 28,
    H = 40;
  const m = new Meissel([GOLD], W, H);
  m.alle((x, y, i) => {
    const r = Math.min(x, W - x, y, H - y);
    m.h[i] = r < 2 ? 4 : r < 3.2 ? 1.4 : 3 + (Math.abs(Math.abs(x - W / 2) / 9 + Math.abs(y - H / 2) / 15 - 1) < 0.1 ? -1.4 : 0);
  });
  alt(m);
  return m.bild(LICHT);
}

// ---------------------------------------------------------------- die Stufe davor

/** Stirn: schwarzer Stein unter einer goldenen Leiste, in jedem Quader ein glühender Pfeil, der hinaufweist */
function stufeStirn(): Pix {
  const W = 64 * F,
    H = 8 * F;
  const m = new Meissel([STEIN, GOLD], W, H);
  const rau = rauschen(9110, 14),
    grob = rauschen(9111, 30);
  m.alle((x, y, i) => {
    if (y < 4) {
      m.stoff[i] = 1;
      // Rundstab, an jeder achten Stelle ein Ring darum
      m.h[i] = (y < 3 ? 2 + 2.4 * Math.sqrt(Math.max(0, 1 - ((y - 1.6) / 1.7) ** 2)) : 1) + (x % 16 < 2.4 && y < 3 ? 1.2 : 0);
      return;
    }
    const q = Math.min(x % 32, 32 - (x % 32), y - 4.4, H - 0.6 - y) + (rau(x, y) - 0.5) * 1.1;
    m.h[i] = q < 0.7 ? 0 : (q < 2 ? 2 : 3) + (rau(x, y) - 0.5) * 1.6 - (grob(x, y) > 0.86 ? 1 : 0);
    m.ton[i] = (cloud(Math.floor(x / 32) * 3.1, 2, 0, 9112) - 0.5) * 1.2;
  });
  for (const [x, y, a, L] of [[24, 5, 1.9, 9], [40, 6, 1.1, 8], [92, 5, 2.2, 9], [101, 14, -0.8, 9]]) m.riss(x, y, a, L, 9113 + x, { tief: 2 });
  for (let k = 0; k < 4; k++) {
    const cx = 15 + k * 32;
    // zwei Winkel übereinander, eingehauen
    for (let y = 5; y < 15; y++) for (let x = cx - 7; x <= cx + 7; x++) {
      const u = Math.abs(x + 0.5 - cx - 0.5);
      const d = Math.min(Math.abs(y + 0.5 - 6.6 - u * 0.7), Math.abs(y + 0.5 - 10.4 - u * 0.7) + (u > 4 ? 9 : 0));
      if (y + 0.5 > 13.6 || u > 6) continue;
      if (d < 0.95) m.male(x, y, GLUT[d < 0.4 ? 3 : d < 0.7 ? 2 : 1]);
      else if (d < 1.9) m.h[m.i(x, y)] -= 1.6;
    }
  }
  return m.bild({ ref: 3, base: 3, k: 1.2, schatten: 0.8 });
}

/** Trittfläche: vier Platten, vorn und an den Seiten in Gold gefasst */
function stufeOben(): Pix {
  const W = 64 * F,
    H = 24 * F;
  const m = new Meissel([STEIN, GOLD], W, H);
  const rau = rauschen(9120, 12),
    grob = rauschen(9121, 30);
  m.alle((x, y, i) => {
    const r = Math.min(x, W - x, H - y);
    if (r < 5) {
      m.stoff[i] = 1;
      m.h[i] = r < 1 ? 2.6 : r < 3.6 ? 4 + (((x + y) % 8) < 1.2 ? -1.2 : 0) : 1;
      return;
    }
    const q = Math.min(x % 32, 32 - (x % 32), r - 5, y + 2) + (rau(x, y) - 0.5) * 1.4;
    m.h[i] = q < 0.7 ? 0 : (q < 2 ? 2.2 : 3) + (rau(x, y) - 0.5) * 1.8 - (grob(x, y) > 0.85 ? 1 : 0);
    // in der Mitte ausgetreten und blank
    m.ton[i] = (cloud(Math.floor(x / 32) * 2.7, 5, 0, 9122) - 0.5) + Math.max(0, 1 - Math.hypot((x - W / 2) / 34, (y - 18) / 22)) * 0.9;
  });
  for (const [x, y, a, L] of [[20, 6, 1.2, 26], [58, 40, -1.1, 24], [104, 8, 1.9, 30], [84, 26, 0.4, 14]]) m.riss(x, y, a, L, 9123 + x, { tief: 2.2 });
  return m.bild({ ref: 3, base: 3, k: 1.1, schatten: 0.7 });
}

export const torDeko: Deko = {
  tor: bogen,
  torrune: zeichen,
  torsockel: () => quader(14, 9, true, 9131),
  torsockel2: () => quader(20, 9, true, 9132),
  torkapitell: () => quader(12, 6, false, 9133),
  torkapitell2: () => quader(20, 6, false, 9134),
  tordeckel: deckel,
  torstein: schlussstein,
  torspitze: spitze,
  torlaibung: () => seite(true),
  torflanke: () => seite(false),
  torstufe: stufeStirn,
  torplatte: stufeOben,
};
