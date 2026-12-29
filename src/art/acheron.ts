// Überfall: die Kulisse der Konzernzentrale ACHERON – Türen, Leuchten, Leuchtschriften, Hologramme, viel Grün, die Reste einer
// Nachtschicht, die niemand überlebt hat, und was im Labor daraus wurde. Kacheln: tiles/acheron.ts.
//
// Maßstab: 32 Punkte je Zelle, wie die Kacheln.
import { Pix, ramp, emi, hex, type Col } from '../gfx/pix';
import { mulberry32 } from '../core/util';
import { write } from './tiles/turm';

const OUT = hex('#05070a');
const WEISS = ramp('#3d454f', '#66717d', '#8f9aa5', '#b4bec7', '#d3dbe1', '#eef3f6');
const GRAPH = ramp('#0b0d12', '#171b22', '#252b34', '#363f4a', '#4b5663', '#6a7785');
const STAHL = ramp('#10141a', '#1e252e', '#303a46', '#475463', '#677686', '#93a2b1', '#c4d0da');
const MOOS = ramp('#06120a', '#0c2513', '#153b1d', '#205528', '#317537', '#4e9a49', '#80c264', '#b2e08c');
const PETROL = ramp('#06211f', '#0c3a35', '#15574c', '#237866', '#3e9d84');
const RINDE = ramp('#1c120b', '#342216', '#523722', '#735033', '#94704a');
const HAUT = ramp('#3c3530', '#61564c', '#887a6c', '#ad9d8c', '#cbbfae');
const ANZUG = ramp('#0a0c12', '#141824', '#202636', '#2f374a', '#434d63');
const KITTEL = ramp('#4d565e', '#77828a', '#a0aab0', '#c3cbd0', '#e2e8ea');
const BLUT = ramp('#1a0407', '#34080d', '#540e14', '#741a1e');
const LIME = ['#24400a', '#5f9410', '#a8ec2a', '#e6ffa8'].map((c) => emi(c));
const ICE = ['#0f2a36', '#3a869e', '#94ddf0', '#eafcff'].map((c) => emi(c));
const COOL = ['#5a6a78', '#a4b6c4', '#dbe8f1', '#ffffff'].map((c) => emi(c));
const WARM = ['#6e4216', '#cf8e40', '#ffd08e', '#fff0d6'].map((c) => emi(c));
const GROW = ['#36093a', '#86208a', '#dc4ade', '#ffbaf8'].map((c) => emi(c));
const BLUE = ['#051330', '#0d368e', '#2a74f6', '#a2ccff'].map((c) => emi(c));
const AMBR = ['#543205', '#b87010', '#ffb02c', '#ffe29a'].map((c) => emi(c));
const GRUEN = ['#0c4a22', '#2cd060', '#c8ffd8'].map((c) => emi(c));

const pick = (R: Col[], i: number): Col => R[Math.max(0, Math.min(R.length - 1, Math.round(i)))];
const draw = (w: number, h: number, paint: (p: Pix) => void, outline = true): Pix => {
  const p = new Pix(w, h);
  paint(p);
  if (outline) p.outline(OUT);
  return p;
};
const frame = (p: Pix, x: number, y: number, w: number, h: number, hi: Col, lo: Col): void => {
  p.rect(x, y, w, 1, hi);
  p.rect(x, y, 1, h, hi);
  p.rect(x, y + h - 1, w, 1, lo);
  p.rect(x + w - 1, y, 1, h, lo);
};
const wide = (t: string): number => t.length * 6 - 1;
/** Leuchtschrift: die Buchstaben hell, ein Punkt Hof darunter */
const neon = (p: Pix, t: string, x: number, y: number, L: Col[]): void => {
  write(p, t, x, y + 1, L[0]);
  write(p, t, x, y, L[2]);
};
/** Das Zeichen des Konzerns: der Nachen im Ring */
const mark = (p: Pix, cx: number, cy: number, r: number, c: Col, thick = 1): void => {
  for (let k = 0; k < thick; k++) {
    const q = r - k;
    for (let a = 0; a < q * 12; a++) {
      const t = (a / (q * 12)) * Math.PI * 2;
      if (Math.abs(Math.sin(t) - 0.35) > 0.16) p.set(cx + Math.cos(t) * q, cy + Math.sin(t) * q, c);
    }
    for (let i = -r * 0.62; i <= r * 0.62; i++) p.set(cx + i, cy + r * 0.42 + k - ((i * i) / (r * 2.2)) * 0.6, c);
  }
  p.rect(Math.round(cx - thick / 2), Math.round(cy - r * 0.58), thick, Math.round(r * 0.9), c);
};
const noise = (p: Pix, seed: number, x: number, y: number, w: number, h: number, R: Col[], base: number, k = 0.1): void => {
  const rng = mulberry32(seed);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const r = rng();
    p.set(x + i, y + j, pick(R, base + (r < k ? -1 : r > 1 - k * 0.6 ? 1 : 0)));
  }
};

// ---------------------------------------------------------------- Türen

/** Schiebetür aus Glas, in Stahl gefasst (32 × 56) */
const glassDoor = (): Pix =>
  draw(32, 56, (p) => {
    p.rect(0, 0, 32, 56, STAHL[2]);
    frame(p, 0, 0, 32, 56, STAHL[5], STAHL[0]);
    const G = ['#0c1a22', '#14303c', '#1e4654', '#5a94a4'].map((c) => emi(c));
    for (let y = 4; y < 50; y++) for (let x = 3; x < 30; x++) p.set(x, y, G[(x + y * 0.6) % 31 < 4 ? 2 : (x + y) % 23 === 0 ? 0 : 1]);
    p.rect(3, 26, 27, 2, LIME[2]);
    p.rect(3, 28, 27, 1, LIME[0]);
    p.rect(26, 18, 2, 18, STAHL[6]);
    mark(p, 14, 15, 6, G[3]);
    p.rect(0, 52, 32, 4, STAHL[1]);
  }, false);
/** Labortür: weiß, Bullauge, Streifen in Eis */
const labDoor = (): Pix =>
  draw(32, 56, (p) => {
    noise(p, 81, 0, 0, 32, 56, WEISS, 3, 0.03);
    frame(p, 0, 0, 32, 56, WEISS[5], WEISS[0]);
    p.disc(18, 16, 9, 9, STAHL[2]);
    p.disc(18, 16, 7.4, 7.4, ICE[1]);
    p.disc(16, 14, 3, 3, ICE[2]);
    p.rect(0, 32, 32, 3, ICE[1]);
    p.rect(0, 33, 32, 1, ICE[3]);
    p.rect(3, 40, 4, 8, GRAPH[1]);
    p.rect(4, 41, 2, 2, LIME[2]);
    for (let x = 0; x < 32; x++) for (let y = 50; y < 54; y++) p.set(x, y, (x + y) % 8 < 4 ? 0xb89a20 : 0x1a1c20);
  }, false);
/** Stahltür: Technik und Reaktor */
const steelDoor = (): Pix =>
  draw(32, 56, (p) => {
    noise(p, 82, 0, 0, 32, 56, STAHL, 2, 0.08);
    frame(p, 0, 0, 32, 56, STAHL[5], STAHL[0]);
    for (const y of [8, 24, 40]) {
      p.rect(3, y, 26, 11, STAHL[1]);
      frame(p, 3, y, 26, 11, STAHL[0], STAHL[4]);
    }
    p.rect(29, 0, 1, 56, LIME[1]);
    p.rect(6, 28, 12, 3, LIME[1]);
  }, false);
/** Aufzug: gebürsteter Stahl */
const liftDoor = (): Pix =>
  draw(32, 56, (p) => {
    const rng = mulberry32(83);
    for (let x = 0; x < 32; x++) {
      const c = 3.4 + rng() * 1.4 - Math.abs(x - 12) * 0.05;
      for (let y = 0; y < 56; y++) p.set(x, y, pick(STAHL, c + (rng() < 0.08 ? 0.6 : 0)));
    }
    p.rect(0, 0, 1, 56, STAHL[6]);
    p.rect(31, 0, 1, 56, STAHL[0]);
    mark(p, 31, 22, 9, STAHL[1]);
    p.rect(0, 50, 32, 1, STAHL[1]);
  }, false);
/** Das Schott zwischen den Abteilen (4 × 2,5 Zellen, zwei Hälften): Panzerstahl, das Zeichen, Warnstreifen */
const bulkhead = (): Pix =>
  draw(128, 80, (p) => {
    noise(p, 84, 0, 0, 128, 80, STAHL, 2, 0.07);
    for (const s of [0, 1]) {
      const X = s * 64;
      frame(p, X, 0, 64, 80, STAHL[5], STAHL[0]);
      for (const [x, y, w, h] of [[5, 5, 26, 20], [35, 5, 24, 20], [5, 56, 54, 12]]) {
        p.rect(X + (s ? 64 - x - w : x), y, w, h, STAHL[1]);
        frame(p, X + (s ? 64 - x - w : x), y, w, h, STAHL[0], STAHL[4]);
      }
      for (let k = 0; k < 8; k++) p.rect(X + 4 + k * 8, 28, 2, 2, STAHL[5]);
      for (let k = 0; k < 8; k++) p.rect(X + 4 + k * 8, 52, 2, 2, STAHL[5]);
    }
    for (let x = 0; x < 128; x++) for (let y = 70; y < 77; y++) p.set(x, y, (x + y) % 16 < 8 ? 0xb8921a : 0x15171b);
    // das Zeichen läuft über den Spalt; die Verriegelung sitzt in seiner Mitte
    p.disc(64, 40, 17, 17, STAHL[0]);
    p.disc(64, 40, 15, 15, GRAPH[1]);
    mark(p, 63.5, 39.5, 13, LIME[2], 2);
    p.rect(0, 33, 44, 1, LIME[1]);
    p.rect(84, 33, 44, 1, LIME[1]);
    write(p, 'ACHERON', 4, 40, STAHL[4]);
    p.rect(63, 0, 2, 22, STAHL[0]);
    p.rect(63, 58, 2, 22, STAHL[0]);
  }, false);

/** Scheibe: fast unsichtbar – zwei schräge Spiegelungen, eine Leiste, ein paar Schlieren */
const pane = (h: number): Pix =>
  draw(32, h, (p) => {
    const G = [emi(0x16323e), emi(0x2a5868), emi(0x4c8c9e)];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < 32; x++) {
        const d = (x + (h - y) * 0.8) % 61;
        if (d < 2 && (x + y) % 2 === 0) p.set(x, y, G[1]);
        else if (d > 7 && d < 9 && (x + y) % 3 === 0) p.set(x, y, G[0]);
      }
    }
    p.rect(0, 0, 32, 2, STAHL[4]);
    p.rect(0, h - 2, 32, 2, STAHL[4]);
    p.rect(0, 0, 1, h, STAHL[3]);
    p.rect(0, h - 14, 32, 1, G[2]);
  }, false);

// ---------------------------------------------------------------- Grün

/** Wedel: ein Stiel mit Fiedern */
const frond = (p: Pix, x: number, y: number, a: number, len: number, sag: number, R: Col[], leaf: number): void => {
  let px = x,
    py = y,
    d = a;
  const down = Math.cos(a) >= 0 ? 1 : -1;
  for (let i = 0; i < len; i++) {
    const t = i / len;
    px += Math.cos(d);
    py += Math.sin(d);
    d += sag * down * 0.1;
    const w = leaf * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12));
    for (const s of [-1, 1]) for (let q = 1; q <= w; q++) p.set(px + Math.cos(d + s * 1.2) * q, py + Math.sin(d + s * 1.2) * q, pick(R, (s < 0 ? 5 : 3) - q * 0.2 - t));
    p.set(px, py, pick(R, 5));
  }
};
/** Laubkrone aus Büscheln */
const crown = (p: Pix, seed: number, cx: number, cy: number, rx: number, ry: number, n: number, R: Col[]): void => {
  const rng = mulberry32(seed);
  for (let k = 0; k < n; k++) {
    const a = rng() * 6.283,
      r = Math.sqrt(rng());
    const x = cx + Math.cos(a) * r * rx,
      y = cy + Math.sin(a) * r * ry;
    const lit = 3.2 - ((y - cy) / ry) * 1.7 - ((x - cx) / rx) * 0.7 + (k / n - 0.5) * 1.6;
    p.disc(x, y, 1.6 + rng() * 1.4, 1.2 + rng(), pick(R, lit));
    if (rng() < 0.5) p.set(x - 1, y - 1, pick(R, lit + 1.6));
  }
};
/** Der Baum im Atrium: ein alter Olivenbaum, mehrfach gewunden */
const tree = (seed: number): Pix =>
  draw(112, 128, (p) => {
    const rng = mulberry32(seed);
    const limb = (x: number, y: number, a: number, len: number, w: number): void => {
      for (let i = 0; i < len; i++) {
        a += (rng() - 0.5) * 0.22;
        x += Math.cos(a);
        y += Math.sin(a);
        const r = w * (1 - (i / len) * 0.5);
        for (let q = -r; q <= r; q++) p.set(x + q, y, pick(RINDE, 2.4 - (q / r) * 1.6 + (rng() < 0.2 ? 1 : 0)));
      }
      if (w < 1.2) return;
      const m = w > 3 ? 3 : 2;
      for (let k = 0; k < m; k++) limb(x, y, a + (k - (m - 1) / 2) * 0.85 + (rng() - 0.5) * 0.3, len * 0.66, w * 0.56);
    };
    limb(56, 126, -Math.PI / 2 + 0.1, 40, 5);
    crown(p, seed + 1, 56, 42, 46, 30, 330, PETROL.concat(MOOS.slice(4)));
    crown(p, seed + 2, 30, 58, 22, 13, 90, MOOS);
    crown(p, seed + 3, 86, 56, 20, 13, 90, MOOS);
    crown(p, seed + 4, 54, 24, 32, 17, 170, MOOS);
  });
const bamboo = (seed: number): Pix =>
  draw(48, 104, (p) => {
    const rng = mulberry32(seed);
    for (let k = 0; k < 8; k++) {
      const x0 = 10 + k * 4 + rng() * 2,
        lean = (rng() - 0.5) * 0.12,
        top = 4 + rng() * 26;
      const R = k & 1 ? MOOS : PETROL.concat(MOOS.slice(4, 7));
      for (let y = 102; y > top; y--) {
        const x = x0 + (102 - y) * lean;
        p.rect(x, y, 2, 1, pick(R, y % 13 === 0 ? 1 : 4));
        p.set(x, y, pick(R, y % 13 === 0 ? 2 : 6));
        if (y < 78 && rng() < 0.16) {
          const s = rng() < 0.5 ? -1 : 1;
          for (let i = 0; i < 7; i++) p.set(x + s * i, y + i * 0.5, pick(MOOS, 5 - i * 0.3));
          for (let i = 1; i < 5; i++) p.set(x + s * i, y + 1 + i * 0.5, MOOS[3]);
        }
      }
    }
  });
const fern = (): Pix =>
  draw(48, 34, (p) => {
    for (let k = 0; k < 13; k++) frond(p, 24, 32, -Math.PI * (0.06 + (k / 12) * 0.88), 19 + ((k * 7) % 5), 0.55, MOOS, 5);
  });
/** Strelitzie: Paddel an langen Stielen */
const paddle = (): Pix =>
  draw(56, 76, (p) => {
    for (const [x, y, r, k] of [[12, 22, 8, 3], [44, 20, 8, 3], [20, 9, 8, 4], [37, 7, 8, 4], [28, 26, 9, 4]]) {
      p.line(28, 74, x, y + 10, MOOS[3]);
      p.line(29, 74, x + 1, y + 10, MOOS[5]);
      p.disc(x, y, r * 0.72, r * 1.35, MOOS[k - 1]);
      p.disc(x - 1, y - 1, r * 0.55, r * 1.15, MOOS[k + 1]);
      p.line(x, y - r * 1.2, x, y + r * 1.2, MOOS[6]);
      for (let j = -8; j < 9; j += 4) p.line(x, y + j, x + r * 0.6, y + j - 3, MOOS[k]);
    }
  });
/** Bogenhanf: harte Schwerter */
const blades = (): Pix =>
  draw(30, 42, (p) => {
    for (let k = 0; k < 9; k++) {
      const x = 5 + k * 2.4,
        top = 3 + ((k * 7) % 11),
        lean = (k - 4) * 0.13;
      for (let y = 41; y > top; y--) {
        const w = y - top < 6 ? 1 : 3;
        for (let q = 0; q < w; q++) p.set(x + (41 - y) * lean + q, y, q === 0 ? MOOS[6] : (y + k) % 5 === 0 ? MOOS[2] : MOOS[4]);
      }
    }
  });
/** Ranken, von oben herab */
const vines = (seed: number): Pix =>
  draw(40, 64, (p) => {
    const rng = mulberry32(seed);
    for (let k = 0; k < 9; k++) {
      let x = 4 + k * 4;
      const n = 24 + rng() * 38;
      for (let y = 0; y < n; y++) {
        x += (rng() - 0.5) * 0.7;
        p.set(x, y, MOOS[2]);
        if (y % 3 === 0) {
          const s = rng() < 0.5 ? -1 : 1;
          p.rect(x + (s < 0 ? -2 : 1), y, 2, 2, pick(MOOS, 3 + rng() * 3));
          p.set(x + s, y, MOOS[6]);
        }
      }
    }
  });
/** Vertrocknet */
const wither = (): Pix =>
  draw(36, 40, (p) => {
    const W = ramp('#231a10', '#3d2e1a', '#5c4726', '#7c6438');
    for (let k = 0; k < 7; k++) {
      const a = -Math.PI * (0.16 + (k / 6) * 0.68);
      frond(p, 18, 38, a, 20, 3.4, W.concat(W[3], W[2]), 2);
    }
  });
/** Leuchtende Pilze aus der Hydroponik */
const shroom = (seed: number): Pix =>
  draw(36, 26, (p) => {
    const rng = mulberry32(seed);
    for (let k = 0; k < 7; k++) {
      const x = 5 + k * 4.2,
        y = 6 + rng() * 10,
        r = 2.4 + rng() * 2.6;
      p.line(x, 25, x, y, GRAPH[4]);
      p.disc(x, y, r, r * 0.7, GROW[1]);
      p.disc(x - 0.6, y - 0.6, r * 0.6, r * 0.4, GROW[2]);
      p.set(x - 1, y - 1, GROW[3]);
      for (let i = -r + 1; i < r; i += 2) p.set(x + i, y + r * 0.6, GROW[0]);
    }
  });
/** Was aus dem Beet kam: ein Maul auf einem Stängel */
const maw = (f: number): Pix =>
  draw(44, 60, (p) => {
    const F = ramp('#2a1016', '#4a1c26', '#743440', '#a35a60', '#cc8c88');
    for (let i = 0; i < 34; i++) p.disc(22 + Math.sin(i * 0.16 + f * 0.5) * 3, 58 - i, 2.4, 1.6, pick(MOOS, 3 + (i % 5 === 0 ? 1 : 0)));
    for (const s of [-1, 1]) {
      for (let i = 0; i < 15; i++) p.disc(22 + s * i, 50 - Math.sin(i * 0.2) * 9, 2, 2.6 - i * 0.12, pick(MOOS, 4 - i * 0.1));
    }
    const o = f ? 7 : 4;
    p.ball(20, 18 - o * 0.4, 13, 9, F);
    p.ball(21, 24 + o * 0.5, 11, 6, F);
    p.disc(21, 21, 11, o * 0.7, BLUT[0]);
    for (let k = 0; k < 8; k++) {
      p.line(11 + k * 2.8, 20 - o * 0.5, 12 + k * 2.8, 22, 0xd8d0b8);
      p.line(12 + k * 2.6, 24 + o * 0.3, 12 + k * 2.6, 22, 0xb8b098);
    }
    for (const [x, y] of [[13, 11], [20, 9], [27, 12]]) {
      p.rect(x, y, 2, 2, LIME[2]);
      p.set(x, y, LIME[3]);
    }
  });

// ---------------------------------------------------------------- Licht

/** Leuchtring, von schräg unten gesehen, an drei Seilen */
const ring = (): Pix =>
  draw(96, 56, (p) => {
    for (const x of [12, 48, 84]) p.line(48, 0, x, x === 48 ? 30 : 40, STAHL[3]);
    for (let a = 0; a < 900; a++) {
      const t = (a / 900) * 6.2832;
      const x = 48 + Math.cos(t) * 45,
        y = 43 + Math.sin(t) * 10;
      p.rect(x, y - 1, 1, 1, STAHL[5]);
      p.rect(x, y, 1, 3, COOL[2]);
      p.set(x, y + 1, COOL[3]);
    }
  }, false);
const pendant = (L: Col[], w = 18): Pix =>
  draw(w, 40, (p) => {
    const c = w / 2;
    p.rect(c, 0, 1, 26, GRAPH[3]);
    for (let i = 0; i < 9; i++) p.rect(c - 1 - i * 0.8, 26 + i, 3 + i * 1.6, 1, i < 2 ? GRAPH[4] : GRAPH[2]);
    p.rect(c - 7, 35, 15, 2, L[2]);
    p.rect(c - 4, 35, 9, 3, L[3]);
  });
/** Lichtbalken an zwei Seilen */
const bar = (L: Col[]): Pix =>
  draw(80, 24, (p) => {
    p.line(10, 0, 10, 17, STAHL[2]);
    p.line(70, 0, 70, 17, STAHL[2]);
    p.rect(2, 17, 76, 2, GRAPH[3]);
    p.rect(2, 19, 76, 3, L[2]);
    p.rect(4, 20, 72, 1, L[3]);
  }, false);
/** OP-Leuchte: vier Linsen am Gelenkarm */
const surgical = (): Pix =>
  draw(64, 44, (p) => {
    p.capsule(32, 0, 32, 14, 1.6, 1.6, STAHL);
    p.capsule(32, 14, 22, 24, 1.8, 1.4, STAHL);
    p.disc(31, 31, 28, 8, STAHL[3]);
    p.disc(31, 29, 27, 6, STAHL[5]);
    for (const [x, y] of [[12, 34], [25, 36], [38, 36], [51, 34]]) {
      p.disc(x, y, 6, 3, COOL[1]);
      p.disc(x, y, 4.4, 2, COOL[3]);
    }
    p.rect(30, 38, 2, 5, STAHL[4]);
  });
const floorLamp = (): Pix =>
  draw(40, 72, (p) => {
    for (let a = 0; a < 60; a++) {
      const t = Math.PI * (1 - a / 60);
      p.disc(20 + Math.cos(t) * 14, 20 - Math.sin(t) * 14, 0.8, 0.8, STAHL[4]);
    }
    p.rect(5, 20, 2, 48, STAHL[4]);
    p.disc(7, 69, 6, 2, STAHL[2]);
    p.disc(33, 24, 6, 5, GRAPH[2]);
    p.rect(28, 27, 11, 2, WARM[2]);
    p.rect(30, 28, 7, 2, WARM[3]);
  });
const bollard = (): Pix =>
  draw(10, 30, (p) => {
    p.rect(2, 4, 6, 26, GRAPH[2]);
    p.rect(2, 4, 1, 26, GRAPH[4]);
    p.rect(2, 7, 6, 5, COOL[2]);
    p.rect(3, 8, 4, 3, COOL[3]);
    p.rect(1, 2, 8, 3, GRAPH[4]);
  });

// ---------------------------------------------------------------- Schriften und Bilder

/** Der Name des Hauses, mit seinem Zeichen: über dem Empfang und an der Fassade */
const logo = (): Pix =>
  draw(200, 48, (p) => {
    mark(p, 24, 24, 21, LIME[2], 3);
    const t = 'ACHERON';
    // jede Letter doppelt so groß wie die Schrift des Spiels
    const s = new Pix(wide(t) + 1, 10);
    write(s, t, 0, 0, 1);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.has(x, y)) {
      p.rect(56 + x * 3.4, 9 + y * 3, 3, 3, COOL[3]);
      p.rect(56 + x * 3.4, 11 + y * 3, 3, 1, COOL[1]);
    }
    p.rect(56, 36, 141, 1, LIME[1]);
  }, false);
const text = (t: string, L: Col[]): Pix => draw(wide(t) + 6, 14, (p) => neon(p, t, 3, 3, L), false);
/** Schild eines Abteils: Ziffer im Feld, Name daneben */
const plate = (no: string, name: string): Pix =>
  draw(wide(name) + 34, 24, (p) => {
    p.rect(0, 0, p.w, 24, GRAPH[1]);
    frame(p, 0, 0, p.w, 24, GRAPH[4], GRAPH[0]);
    p.rect(3, 3, 18, 18, LIME[1]);
    write(p, no, 6, 8, emi(0x061002));
    write(p, name, 27, 8, COOL[2]);
    p.rect(27, 18, wide(name), 1, LIME[1]);
  }, false);
/** Leuchtplakate: der Konzern wirbt um Kunden – und um Personal */
const poster = (k: number): Pix =>
  draw(48, 68, (p) => {
    p.rect(0, 0, 48, 68, GRAPH[0]);
    frame(p, 0, 0, 48, 68, STAHL[4], STAHL[1]);
    const bg = [0x0a2018, 0x0a1826, 0x1c1004, 0x140a1c][k];
    for (let y = 3; y < 65; y++) for (let x = 3; x < 45; x++) p.set(x, y, emi(bg + (((y >> 3) * 0x010101) & 0x0f0f0f)));
    if (k === 0) {
      // ein Lächeln mit zu vielen Zähnen
      p.disc(24, 28, 13, 17, emi(0x8c9c84));
      p.disc(24, 13, 12, 6, emi(0x20281c));
      p.rect(16, 24, 5, 2, emi(0x081008));
      p.rect(28, 24, 5, 2, emi(0x081008));
      for (let x = -9; x < 10; x++) p.rect(24 + x, 37 - (x * x) / 16, 1, 5, x % 2 ? COOL[3] : COOL[1]);
      write(p, 'BLEIB', 10, 54, LIME[2]);
    } else if (k === 1) {
      // eine Hand reicht eine andere hinüber
      p.capsule(3, 44, 22, 32, 4, 3, ramp('#8a7a6a', '#b8a896', '#dccfbe').map((c) => emi(c)));
      p.capsule(44, 22, 26, 30, 4, 2.4, ramp('#1c3a10', '#3a6a18', '#7cb828').map((c) => emi(c)));
      for (let a = 0; a < 20; a++) p.set(24 + Math.cos(a) * (10 + (a % 3) * 3), 31 + Math.sin(a) * (10 + (a % 3) * 3), ICE[2]);
      write(p, 'SPENDE', 7, 8, ICE[3]);
      write(p, 'DICH', 13, 54, ICE[2]);
    } else if (k === 2) {
      write(p, 'TAGE', 13, 7, AMBR[2]);
      write(p, 'OHNE', 13, 18, AMBR[1]);
      write(p, 'OPFER', 10, 29, AMBR[1]);
      p.rect(14, 41, 20, 21, emi(0x080402));
      p.disc(24, 51, 6, 8, AMBR[2]);
      p.disc(24, 51, 3, 5, emi(0x080402));
    } else {
      for (let i = 0; i < 5; i++) {
        const x = 9 + i * 7.5;
        p.disc(x, 22 + (i & 1) * 3, 3, 3.6, GROW[1]);
        p.rect(x - 3, 27 + (i & 1) * 3, 6, 20, GROW[0]);
        p.rect(x - 1, 21 + (i & 1) * 3, 1, 1, GROW[3]);
        p.rect(x + 1, 21 + (i & 1) * 3, 1, 1, GROW[3]);
      }
      write(p, 'WIR', 15, 7, GROW[2]);
      write(p, 'SIND 1', 7, 54, GROW[2]);
    }
  }, false);
const exitSign = (): Pix =>
  draw(32, 16, (p) => {
    p.rect(0, 0, 32, 16, GRUEN[0]);
    p.rect(1, 1, 30, 14, GRUEN[1]);
    p.disc(10, 4, 1.6, 1.6, GRUEN[2]);
    p.line(10, 6, 8, 10, GRUEN[2]);
    p.line(8, 10, 5, 13, GRUEN[2]);
    p.line(9, 9, 13, 13, GRUEN[2]);
    p.line(10, 7, 14, 8, GRUEN[2]);
    p.rect(18, 7, 7, 2, GRUEN[2]);
    p.tri(24, 4, 24, 12, 28, 8, GRUEN[2]);
  }, false);
/** Mit Blut an die Wand geschrieben */
const scrawl = (t: string, seed: number): Pix =>
  draw(wide(t) * 2 + 8, 40, (p) => {
    const rng = mulberry32(seed);
    const s = new Pix(wide(t) + 1, 10);
    write(s, t, 0, 0, 1);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.has(x, y)) {
      p.rect(3 + x * 2 + (rng() < 0.2 ? 1 : 0), 3 + y * 2, 2, 2, BLUT[1 + Math.floor(rng() * 3)]);
      if (rng() < 0.1) for (let i = 0; i < rng() * 16; i++) p.set(3 + x * 2, 5 + y * 2 + i, BLUT[2]);
    }
  }, false);
const hands = (): Pix =>
  draw(48, 48, (p) => {
    const rng = mulberry32(77);
    for (const [x, y] of [[12, 14], [31, 10], [24, 27]]) {
      p.disc(x, y, 3.4, 4, BLUT[2]);
      for (let k = 0; k < 4; k++) p.line(x - 3 + k * 2, y - 3, x - 4 + k * 2.6, y - 9 + Math.abs(k - 1.5), BLUT[2]);
      p.line(x + 3, y, x + 6, y - 3, BLUT[2]);
      for (let k = 0; k < 3; k++) for (let i = 0; i < 6 + rng() * 14; i++) p.set(x - 2 + k * 2, y + 3 + i, BLUT[1 + (i & 1)]);
    }
  }, false);

// ---------------------------------------------------------------- Hologramme

/** Das Zeichen als Hologramm, es dreht sich */
const holo = (f: number): Pix =>
  draw(72, 88, (p) => {
    const w = Math.cos((f / 8) * Math.PI);
    for (let a = 0; a < 420; a++) {
      const t = (a / 420) * 6.2832;
      if (Math.abs(Math.sin(t) - 0.35) < 0.16) continue;
      for (const r of [33, 32, 29]) p.set(36 + Math.cos(t) * r * w, 38 + Math.sin(t) * r, r === 29 ? LIME[1] : LIME[2]);
    }
    for (let i = -20; i <= 20; i++) for (let k = 0; k < 3; k++) p.set(36 + i * w, 53 + k - (i * i) / 46, k ? LIME[1] : LIME[3]);
    p.rect(36, 18, 2, 32, LIME[2]);
    for (let i = 0; i < 18; i++) p.set(36 + (18 - i) * w * 0.7, 20 + i, LIME[1]);
    // Zeilen: jede dritte fehlt
    for (let y = 0; y < 88; y += 3) for (let x = 0; x < 72; x++) p.erase(x, y + (f & 1));
    for (let y = 72; y < 88; y += 2) for (let x = 36 - (88 - y) * 0.9; x < 36 + (88 - y) * 0.9; x += 2) p.set(x, y, LIME[0]);
  }, false);
/** Ein Mensch im Scan: der Strahl läuft auf und ab */
const scan = (f: number): Pix =>
  draw(40, 76, (p) => {
    const body = (x: number, y: number, w: number, h: number, c: Col): void => p.rect(x, y, w, h, c);
    p.disc(20, 9, 5, 6.4, ICE[1]);
    body(18, 15, 4, 3, ICE[1]);
    body(12, 18, 16, 22, ICE[1]);
    body(8, 19, 3, 23, ICE[1]);
    body(29, 19, 3, 23, ICE[1]);
    body(13, 40, 6, 28, ICE[1]);
    body(21, 40, 6, 28, ICE[1]);
    for (let y = 0; y < 76; y += 2) for (let x = 0; x < 40; x++) p.erase(x, y);
    for (let k = 0; k < 5; k++) p.rect(14, 21 + k * 3, 12, 1, ICE[2]);
    p.rect(19, 18, 2, 21, ICE[2]);
    p.disc(17, 25, 2, 2, LIME[2]);
    p.rect(3, 6 + f * 15, 34, 1, LIME[3]);
    p.rect(3, 7 + f * 15, 34, 1, LIME[1]);
    p.rect(4, 73, 32, 2, ICE[2]);
  }, false);

// ---------------------------------------------------------------- Büro

const monitor = (f: number, L: Col[]): Pix =>
  draw(30, 24, (p) => {
    p.rect(1, 0, 28, 17, GRAPH[1]);
    p.rect(2, 1, 26, 14, emi(0x040a10));
    const rng = mulberry32(300 + f);
    for (let y = 3; y < 14; y += 2) p.rect(4, y, 4 + rng() * 9, 1, rng() < 0.3 ? L[2] : L[1]);
    for (let x = 17; x < 27; x += 2) p.rect(x, 13 - rng() * 8, 1, 8, L[1]);
    p.rect(16, 13, 11, 1, L[2]);
    p.rect(13, 17, 4, 4, STAHL[3]);
    p.rect(8, 21, 14, 2, STAHL[4]);
  });
const monitorDead = (): Pix =>
  draw(30, 24, (p) => {
    p.rect(1, 0, 28, 17, GRAPH[1]);
    p.rect(2, 1, 26, 14, GRAPH[0]);
    for (const [x, y] of [[4, 2], [22, 1], [27, 9], [6, 14], [16, 15], [2, 9]]) p.line(14, 7, x, y, STAHL[4]);
    for (let k = 0; k < 26; k++) p.set(12 + ((k * 7) % 12), 5 + ((k * 5) % 9), BLUT[1 + (k % 3)]);
    p.rect(13, 17, 4, 4, STAHL[3]);
    p.rect(8, 21, 14, 2, STAHL[4]);
  });
const chair = (): Pix =>
  draw(28, 42, (p) => {
    noise(p, 311, 6, 2, 16, 17, GRAPH, 2, 0.1);
    frame(p, 6, 2, 16, 17, GRAPH[4], GRAPH[0]);
    p.rect(13, 19, 2, 4, STAHL[3]);
    p.rect(3, 23, 22, 5, GRAPH[3]);
    p.rect(3, 23, 22, 1, GRAPH[5]);
    for (const x of [2, 24]) p.rect(x, 15, 2, 9, GRAPH[1]);
    p.rect(13, 28, 2, 8, STAHL[4]);
    for (const [x, y] of [[4, 40], [24, 40], [14, 41]]) {
      p.line(14, 36, x, y - 1, STAHL[4]);
      p.disc(x, y, 1.4, 1.4, GRAPH[0]);
    }
  });
const chairDown = (): Pix =>
  draw(44, 26, (p) => {
    noise(p, 312, 2, 8, 17, 15, GRAPH, 2, 0.1);
    frame(p, 2, 8, 17, 15, GRAPH[4], GRAPH[0]);
    p.rect(20, 4, 5, 20, GRAPH[3]);
    p.rect(25, 13, 9, 2, STAHL[4]);
    for (const [x, y] of [[41, 3], [42, 23], [40, 14]]) {
      p.line(34, 14, x, y, STAHL[4]);
      p.disc(x, y, 1.6, 1.6, GRAPH[1]);
    }
  });
/** Akten auf dem Boden (flach) */
const papers = (seed: number, stained: boolean): Pix =>
  draw(48, 48, (p) => {
    const rng = mulberry32(seed);
    for (let k = 0; k < 9; k++) {
      const x = 6 + rng() * 34,
        y = 6 + rng() * 34,
        a = rng() * 3.1;
      const c = Math.cos(a),
        s = Math.sin(a);
      for (let v = -5; v < 5; v += 0.5) for (let u = -3.6; u < 3.6; u += 0.5) p.set(x + u * c - v * s, y + u * s + v * c, Math.floor(v) % 2 === 0 && Math.abs(u) < 2.6 ? WEISS[2] : WEISS[4]);
      if (stained && k % 3 === 0) p.disc(x, y, 2.6, 2.2, BLUT[2]);
    }
  }, false);
const board = (): Pix =>
  draw(60, 72, (p) => {
    p.line(10, 40, 6, 71, STAHL[4]);
    p.line(50, 40, 54, 71, STAHL[4]);
    p.rect(2, 2, 56, 42, WEISS[4]);
    frame(p, 2, 2, 56, 42, STAHL[5], STAHL[2]);
    // ein Ablaufplan: vier Kästen, ein Pfeil in den Ofen
    for (let k = 0; k < 3; k++) {
      frame(p, 6 + k * 17, 8, 12, 9, GRAPH[3], GRAPH[3]);
      p.line(18 + k * 17, 12, 22 + k * 17, 12, GRAPH[3]);
      p.disc(12 + k * 17, 11, 1.4, 1.4, GRAPH[3]);
      p.rect(11 + k * 17, 12, 3, 4, GRAPH[3]);
    }
    p.line(46, 18, 46, 25, 0x3a6a10);
    p.disc(46, 32, 7, 6, 0x4a8a14);
    p.disc(46, 32, 4, 3.4, WEISS[4]);
    write(p, '+12%', 8, 24, 0x204a70);
    p.line(6, 38, 34, 34, 0x204a70);
    p.rect(20, 44, 20, 2, STAHL[3]);
  });
const cooler = (): Pix =>
  draw(18, 48, (p) => {
    p.rect(2, 20, 14, 28, WEISS[4]);
    frame(p, 2, 20, 14, 28, WEISS[5], WEISS[1]);
    p.rect(5, 25, 8, 7, GRAPH[1]);
    p.rect(6, 26, 2, 2, ICE[2]);
    for (let y = 2; y < 20; y++) p.rect(4 - (y > 5 ? 1 : 0), y, 10 + (y > 5 ? 2 : 0), 1, y < 8 ? 0x365866 : 0x4c8ea4);
    p.rect(5, 9, 1, 8, ICE[2]);
    p.disc(9, 14, 2.4, 2, 0x8a2c34);
  });
const boxes = (): Pix =>
  draw(44, 40, (p) => {
    const K = ramp('#3a2a18', '#5c4427', '#7f6039', '#a07e50');
    for (const [x, y, w, h] of [[2, 20, 22, 19], [22, 24, 20, 15], [7, 4, 20, 16]]) {
      noise(p, x * 7 + y, x, y, w, h, K, 2, 0.08);
      frame(p, x, y, w, h, K[3], K[0]);
      p.rect(x + w / 2 - 2, y, 3, h * 0.4, K[3]);
      p.rect(x + 3, y + h - 7, 6, 4, GRAPH[1]);
    }
  });
const printer = (): Pix =>
  draw(36, 44, (p) => {
    noise(p, 320, 2, 12, 32, 30, WEISS, 3, 0.04);
    frame(p, 2, 12, 32, 30, WEISS[5], WEISS[0]);
    p.rect(4, 4, 28, 9, GRAPH[2]);
    p.rect(6, 6, 10, 5, ICE[1]);
    p.rect(6, 18, 24, 4, GRAPH[0]);
    p.rect(9, 19, 18, 6, WEISS[5]);
    for (const y of [29, 35]) {
      p.rect(4, y, 28, 1, WEISS[1]);
      p.rect(14, y + 2, 8, 1, GRAPH[2]);
    }
  });

// ---------------------------------------------------------------- Die Nachtschicht

/** Sitzt da, den Kopf auf der Brust, unter ihm eine Lache */
const slumped = (R: Col[], seed: number): Pix =>
  draw(52, 40, (p) => {
    p.disc(24, 36, 22, 4, BLUT[1]);
    p.capsule(20, 16, 23, 32, 6, 6.4, R);
    p.capsule(24, 32, 44, 34, 3.6, 2.4, R);
    p.capsule(22, 33, 40, 37, 3.6, 2.6, R);
    p.rect(43, 32, 5, 4, GRAPH[0]);
    p.rect(39, 35, 5, 4, GRAPH[0]);
    p.capsule(15, 19, 9, 32, 2.6, 2, R);
    p.disc(8, 34, 2, 2, HAUT[2]);
    p.capsule(25, 19, 30, 30, 2.6, 2, R);
    p.ball(21, 9, 5, 5.6, HAUT);
    p.disc(20, 5, 5, 3, GRAPH[0]);
    p.rect(19, 15, 2, 8, seed ? LIME[1] : 0x274a6a);
    const rng = mulberry32(seed + 9);
    for (let k = 0; k < 60; k++) p.set(16 + rng() * 11, 14 + rng() * 15 + rng() * 4, BLUT[1 + Math.floor(rng() * 3)]);
    p.line(22, 11, 25, 14, BLUT[3]);
  });
/** Liegt auf dem Gesicht */
const prone = (R: Col[]): Pix =>
  draw(68, 22, (p) => {
    p.disc(28, 18, 24, 3.6, BLUT[1]);
    p.capsule(14, 14, 34, 13, 5, 5, R);
    p.capsule(34, 13, 54, 15, 3.8, 2.8, R);
    p.capsule(35, 15, 56, 18, 3.4, 2.4, R);
    p.rect(55, 12, 6, 7, GRAPH[1]);
    p.capsule(16, 16, 4, 18, 2.4, 1.8, R);
    p.disc(3, 18, 1.8, 1.8, HAUT[3]);
    p.ball(9, 11, 4.6, 4.4, HAUT);
    p.disc(8, 9, 4.6, 3.4, GRAPH[1]);
    for (let k = 0; k < 5; k++) p.disc(18 + k * 4, 11 + (k & 1), 1.3, 1.1, BLUT[2]);
  });
/** Hängt an Kabeln von der Decke */
const hung = (): Pix =>
  draw(36, 100, (p) => {
    for (const [x, y] of [[11, 30], [18, 24], [25, 31]]) {
      p.line(x + 2, 0, x, y, GRAPH[3]);
      p.line(x + 3, 0, x + 1, y, GRAPH[1]);
    }
    p.capsule(18, 36, 18, 58, 6, 5.4, KITTEL);
    p.capsule(12, 36, 10, 22, 2.4, 1.8, KITTEL);
    p.capsule(24, 36, 26, 22, 2.4, 1.8, KITTEL);
    p.disc(10, 20, 2, 2.4, HAUT[2]);
    p.disc(26, 20, 2, 2.4, HAUT[2]);
    p.capsule(15, 58, 14, 84, 3, 2.2, ANZUG);
    p.capsule(21, 58, 22, 86, 3, 2.2, ANZUG);
    p.rect(11, 85, 5, 4, GRAPH[0]);
    p.rect(20, 87, 5, 4, GRAPH[0]);
    p.ball(17, 29, 4.8, 5.2, HAUT);
    p.disc(17, 26, 5, 3.2, GRAPH[1]);
    p.rect(14, 30, 2, 2, LIME[2]);
    p.rect(19, 30, 2, 2, LIME[2]);
    for (let k = 0; k < 46; k++) p.set(13 + ((k * 7) % 11), 38 + ((k * 5) % 24), BLUT[1 + (k % 3)]);
    for (const x of [14, 22]) for (let i = 0; i < 8; i++) p.set(x, 91 + i, BLUT[2]);
  });
const bodyBag = (): Pix =>
  draw(64, 20, (p) => {
    p.capsule(9, 12, 54, 13, 6.4, 5, GRAPH);
    p.capsule(26, 11, 40, 11, 7, 6.4, GRAPH);
    p.line(5, 9, 58, 10, STAHL[5]);
    for (let x = 6; x < 58; x += 3) p.set(x, 10, STAHL[2]);
    p.rect(42, 12, 8, 4, LIME[1]);
    p.rect(43, 13, 6, 1, LIME[3]);
  });
const gurney = (): Pix =>
  draw(72, 48, (p) => {
    p.rect(4, 26, 64, 3, STAHL[4]);
    p.rect(4, 26, 64, 1, STAHL[6]);
    for (const x of [12, 58]) {
      p.line(x, 29, x === 12 ? 22 : 48, 42, STAHL[3]);
      p.line(x, 42, x, 29, STAHL[4]);
      p.disc(x, 45, 2, 2, GRAPH[0]);
    }
    p.rect(10, 41, 50, 1, STAHL[2]);
    // unter dem Laken: Kopf, Brust, Füße – ein Arm hängt heraus
    p.capsule(12, 20, 60, 22, 5.4, 4, KITTEL);
    p.ball(12, 17, 5.4, 5.4, KITTEL);
    p.ball(61, 18, 3, 4.6, KITTEL);
    p.disc(30, 19, 7, 3, BLUT[2]);
    p.disc(32, 20, 4, 2, BLUT[3]);
    p.capsule(24, 24, 26, 36, 1.8, 1.5, HAUT);
    p.disc(26, 38, 1.8, 2, HAUT[2]);
  });
const pool = (seed: number, smear: boolean): Pix =>
  draw(64, 64, (p) => {
    const rng = mulberry32(seed);
    if (smear) for (let k = 0; k < 900; k++) {
      const t = rng();
      p.set(6 + t * 52, 30 + Math.sin(t * 5) * 5 + (rng() + rng() - 1) * 10, BLUT[Math.floor(rng() * 2.6)]);
    } else {
      for (let k = 0; k < 9; k++) p.disc(32 + (rng() - 0.5) * 26, 32 + (rng() - 0.5) * 22, 6 + rng() * 8, 5 + rng() * 7, BLUT[1]);
      for (let k = 0; k < 6; k++) p.disc(32 + (rng() - 0.5) * 18, 32 + (rng() - 0.5) * 16, 4 + rng() * 5, 3 + rng() * 5, BLUT[2]);
      p.disc(27, 27, 4, 2, BLUT[3]);
    }
    for (let k = 0; k < 40; k++) {
      const a = rng() * 6.28,
        r = 16 + rng() * 15;
      p.rect(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 1 + Math.floor(rng() * 2), 1, BLUT[1]);
    }
  }, false);

// ---------------------------------------------------------------- Labor

/** Präparat im Zylinder: 0 Hirn, 1 Fötus, 2 Auge, 3 Hand */
const jar = (k: number): Pix =>
  draw(20, 36, (p) => {
    const L = [LIME, ICE, AMBR, LIME][k];
    p.rect(3, 4, 14, 26, L[0]);
    for (let y = 5; y < 30; y++) if (y % 5 === 0) p.set(5 + ((y * 7) % 10), y, L[2]);
    const F = ramp('#5a3436', '#8a5a58', '#b8867c', '#dcb4a4');
    if (k === 0) {
      p.ball(10, 15, 5, 4.4, F);
      p.line(10, 11, 10, 19, F[0]);
      p.line(10, 19, 11, 26, F[1]);
    } else if (k === 1) {
      p.ball(9, 12, 4, 4, F);
      p.capsule(11, 16, 9, 22, 3, 2, F);
      p.set(8, 12, OUT);
      p.line(12, 18, 7, 19, F[2]);
    } else if (k === 2) {
      p.ball(10, 17, 5, 5, ramp('#6a6a60', '#a8a89c', '#e0e0d4'));
      p.disc(9, 17, 2.2, 2.2, LIME[1]);
      p.disc(9, 17, 1, 1, OUT);
      p.line(13, 20, 14, 27, F[1]);
    } else {
      p.capsule(10, 28, 10, 18, 2.4, 2.6, F);
      for (let q = 0; q < 4; q++) p.capsule(7.4 + q * 1.8, 17, 6 + q * 2.8, 8 + Math.abs(q - 1.5), 0.9, 0.7, F);
    }
    p.rect(4, 5, 1, 24, L[2]);
    p.rect(2, 1, 16, 4, STAHL[4]);
    p.rect(2, 1, 16, 1, STAHL[6]);
    p.rect(1, 30, 18, 5, STAHL[2]);
    p.rect(6, 32, 8, 1, L[2]);
  });
const microscope = (): Pix =>
  draw(20, 24, (p) => {
    p.rect(3, 20, 14, 3, GRAPH[2]);
    p.capsule(14, 19, 13, 8, 1.4, 1.4, WEISS);
    p.capsule(13, 8, 7, 3, 1.6, 1.4, WEISS);
    p.rect(5, 6, 4, 8, GRAPH[3]);
    p.rect(4, 15, 9, 2, STAHL[4]);
    p.rect(6, 14, 2, 1, ICE[2]);
  });
/** Der Chirurg: ein Roboterarm unter der Decke, mit allem, was schneidet */
const robot = (): Pix =>
  draw(64, 72, (p) => {
    p.rect(24, 0, 16, 6, STAHL[2]);
    p.capsule(32, 6, 32, 16, 4, 4, WEISS);
    p.ball(32, 18, 6, 6, WEISS);
    for (const [a, b, c, d] of [[14, 30, 18, 56], [50, 28, 47, 58], [32, 36, 33, 62]]) {
      p.capsule(32, 20, a, b, 2.4, 2, WEISS);
      p.disc(a, b, 3, 3, STAHL[3]);
      p.capsule(a, b, c, d, 1.6, 1, STAHL);
    }
    p.line(18, 56, 16, 66, STAHL[6]);
    p.line(18, 56, 20, 65, STAHL[6]);
    p.disc(47, 61, 3, 3, STAHL[5]);
    p.disc(47, 61, 1, 1, OUT);
    p.line(33, 62, 33, 71, ICE[3]);
    p.disc(32, 18, 2, 2, LIME[2]);
    for (const [x, y] of [[17, 62], [46, 65], [34, 66]]) p.rect(x, y, 1, 4, BLUT[3]);
  });
const drip = (): Pix =>
  draw(18, 60, (p) => {
    p.rect(9, 4, 1, 52, STAHL[5]);
    p.rect(3, 4, 13, 1, STAHL[5]);
    p.rect(2, 6, 6, 11, LIME[1]);
    p.rect(3, 7, 2, 8, LIME[2]);
    p.rect(12, 6, 5, 10, 0x6a1a20);
    p.line(5, 17, 6, 40, LIME[0]);
    p.rect(3, 56, 13, 2, STAHL[3]);
    for (const x of [3, 14]) p.disc(x, 58, 1.2, 1.2, GRAPH[0]);
  });
const barrel = (): Pix =>
  draw(28, 38, (p) => {
    for (let x = 2; x < 26; x++) {
      const u = (x - 13.5) / 12;
      const s = Math.sqrt(Math.max(0, 1 - u * u)) * 4 - u * 1.4;
      for (let y = 4; y < 36; y++) p.set(x, y, pick(ramp('#1a2408', '#34480e', '#547414', '#7ca01c', '#a4cc34'), s + (y % 11 < 2 ? 0.8 : 0)));
    }
    p.disc(14, 4, 11, 2.6, GRAPH[3]);
    p.disc(14, 4, 7, 1.4, LIME[2]);
    p.tri(8, 26, 14, 14, 20, 26, 0x14181a);
    p.rect(13, 18, 2, 4, 0xd0c020);
    p.rect(13, 23, 2, 1, 0xd0c020);
    for (let i = 0; i < 16; i++) p.set(20, 6 + i, LIME[1]);
  });

// ---------------------------------------------------------------- Rechenzentrum, Reaktor, Vorplatz

const cables = (seed: number): Pix =>
  draw(96, 44, (p) => {
    const rng = mulberry32(seed);
    const C = [GRAPH[3], 0x1c4a9c, GRAPH[4], 0x5c7a1a, GRAPH[2], 0x9a6418];
    for (let k = 0; k < 9; k++) {
      const sag = 12 + rng() * 26,
        o = rng() * 10;
      for (let x = 0; x < 96; x++) {
        const t = x / 95;
        const y = sag * 4 * t * (1 - t) + o * t * 0.3;
        p.set(x, y, C[k % 6]);
        p.set(x, y + 1, GRAPH[0]);
      }
    }
  }, false);
const cablesFlat = (seed: number): Pix =>
  draw(64, 64, (p) => {
    const rng = mulberry32(seed);
    const C = [GRAPH[3], 0x1c4a9c, GRAPH[2], 0x5c7a1a];
    for (let k = 0; k < 6; k++) {
      let x = 0,
        y = 14 + k * 6 + rng() * 6,
        a = 0;
      for (let i = 0; i < 90 && x < 63; i++) {
        a = a * 0.94 + (rng() - 0.5) * 0.36;
        x += Math.cos(a);
        y += Math.sin(a);
        p.set(x, y, C[k % 4]);
        p.set(x, y + 1, GRAPH[0]);
      }
    }
  }, false);
const cart = (): Pix =>
  draw(36, 52, (p) => {
    for (const x of [5, 29]) p.rect(x, 16, 2, 32, STAHL[4]);
    for (const y of [20, 34, 46]) {
      p.rect(3, y, 30, 2, STAHL[5]);
      p.rect(3, y + 2, 30, 1, STAHL[2]);
    }
    p.rect(8, 6, 20, 13, GRAPH[1]);
    p.rect(9, 7, 18, 10, emi(0x04101a));
    for (let y = 8; y < 16; y += 2) p.rect(10, y, 4 + ((y * 5) % 11), 1, y === 12 ? LIME[2] : BLUE[2]);
    p.rect(8, 28, 9, 6, GRAPH[3]);
    p.rect(20, 40, 9, 6, 0x3a4c10);
    for (const x of [6, 30]) p.disc(x, 49, 2, 2, GRAPH[0]);
  });
const camera = (): Pix =>
  draw(20, 16, (p) => {
    p.rect(8, 0, 3, 4, STAHL[2]);
    p.capsule(5, 8, 15, 7, 4, 3.4, WEISS);
    p.disc(5, 9, 3, 3, GRAPH[0]);
    p.disc(5, 9, 1.4, 1.4, AMBR[2]);
  });
const drone = (): Pix =>
  draw(48, 24, (p) => {
    p.capsule(16, 14, 32, 15, 6, 5, GRAPH);
    for (const [x, y, q] of [[4, 8, 0], [43, 6, 1], [9, 20, 1], [40, 21, 0]]) {
      p.line(24, 14, x, y, STAHL[3]);
      p.disc(x, y, 4, 1.4, q ? STAHL[4] : STAHL[2]);
    }
    p.disc(17, 14, 3, 3, GRAPH[0]);
    p.disc(17, 14, 1.4, 1.4, AMBR[1]);
    p.line(26, 10, 33, 4, BLUE[3]);
    p.set(30, 5, BLUE[3]);
  });
const banner = (): Pix =>
  draw(36, 112, (p) => {
    p.rect(2, 2, 32, 104, GRAPH[1]);
    for (let y = 2; y < 106; y++) p.rect(2 + (y % 13 === 0 ? 0 : 1), y, 1, 1, GRAPH[3]);
    p.rect(0, 0, 36, 3, STAHL[4]);
    p.tri(2, 106, 34, 106, 18, 98, GRAPH[0]);
    mark(p, 18, 17, 11, LIME[2], 2);
    'ACHERON'.split('').forEach((c, i) => write(p, c, 15, 33 + i * 9, COOL[1]));
  });
/** Lichtsäule im Kern des Reaktors */
const beam = (f: number): Pix =>
  draw(64, 192, (p) => {
    const rng = mulberry32(700 + f);
    for (let y = 0; y < 192; y++) {
      const w = 15 + Math.sin(y * 0.11 + f * 1.57) * 4 + Math.sin(y * 0.041 - f * 1.57) * 4;
      for (let x = -w; x < w; x++) {
        const u = Math.abs(x) / w;
        if (u > 0.55 && rng() < (u - 0.55) * 1.7) continue;
        p.set(32 + x + Math.sin(y * 0.07 + f * 1.57) * 3, y, LIME[u < 0.24 ? 3 : u < 0.56 ? 2 : 1]);
      }
    }
    // Gesichter, die darin aufsteigen
    for (let k = 0; k < 4; k++) {
      const x = 26 + rng() * 12,
        y = 12 + ((k * 48 + 192 - f * 12) % 180);
      p.disc(x, y, 5, 7, LIME[1]);
      p.disc(x - 2, y - 1, 1.2, 1.6, LIME[0]);
      p.disc(x + 2, y - 1, 1.2, 1.6, LIME[0]);
      p.disc(x, y + 4, 1.4, 2.2, LIME[0]);
    }
  }, false);
/** Eine Seele: ein Kopf mit einem Schweif */
const soul = (f: number): Pix =>
  draw(28, 48, (p) => {
    for (let i = 0; i < 34; i++) {
      const w = 6 * (1 - i / 34);
      for (let x = -w; x < w; x++) if ((i + Math.floor(x) + f) % 3) p.set(14 + x + Math.sin(i * 0.3 + f * 1.5) * (i * 0.14), 13 + i, LIME[i < 9 ? 1 : 0]);
    }
    p.disc(14, 10, 6, 7.4, LIME[1]);
    p.disc(13, 8, 4, 5, LIME[2]);
    p.disc(11.4, 9, 1.4, 2, LIME[0]);
    p.disc(16.4, 9, 1.4, 2, LIME[0]);
    p.disc(14, 15, 1.6, 2.4 + (f & 1), LIME[0]);
  }, false);
/** Das Terminal des Abteils: hier zieht man die Daten ab */
const terminal = (f: number): Pix =>
  draw(36, 60, (p) => {
    noise(p, 740, 11, 30, 14, 28, GRAPH, 2, 0.06);
    frame(p, 11, 30, 14, 28, GRAPH[5], GRAPH[0]);
    p.rect(7, 56, 22, 4, GRAPH[3]);
    p.rect(2, 4, 32, 25, GRAPH[1]);
    frame(p, 2, 4, 32, 25, STAHL[5], STAHL[1]);
    p.rect(4, 6, 28, 20, emi(0x061204));
    mark(p, 12, 16, 6, LIME[2]);
    for (let y = 8; y < 24; y += 3) p.rect(20, y, 3 + ((y * 7 + f * 5) % 9), 1, (y + f) % 2 ? LIME[2] : LIME[1]);
    p.rect(13, 34, 10, 2, LIME[f ? 2 : 1]);
    p.rect(13, 40, 10, 7, GRAPH[0]);
    p.rect(15, 42, 6, 1, LIME[1]);
  });

export function acheronSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {
    acscheibe: pane(52),
    acscheibe2: pane(144),
    actuer: glassDoor(),
    aclabor: labDoor(),
    acstahl: steelDoor(),
    aclift: liftDoor(),
    acschott: bulkhead(),
    acbambus: bamboo(41),
    acbambus2: bamboo(57),
    acfarn: fern(),
    acpaddel: paddle(),
    achanf: blades(),
    acranke: vines(61),
    acranke2: vines(67),
    acwelk: wither(),
    acpilz: shroom(71),
    acpilz2: shroom(73),
    acring: ring(),
    acpendel: pendant(WARM),
    acpendelk: pendant(COOL),
    acbalken: bar(COOL),
    acbalkenv: bar(GROW),
    acop: surgical(),
    acbogen: floorLamp(),
    acpoller: bollard(),
    aclogo: logo(),
    acmotto: text('WIR BRINGEN SIE HINÜBER', COOL),
    acneon: text('SCHNELLER. WEITER. NIE NACH HAUS.', GROW),
    acneon2: text('NICHT KLOPFEN', AMBR),
    acneon3: text('SCHLAF IST DIEBSTAHL', ICE),
    acneon4: text('SEELENDURCHSATZ 7734/H', LIME),
    acexit: exitSign(),
    achilfe: scrawl('RAUS', 91),
    acschrift: scrawl('SIE KOCHEN UNS', 92),
    achaende: hands(),
    acmonitot: monitorDead(),
    acstuhl: chair(),
    acstuhl2: chairDown(),
    acakten: papers(331, false),
    acakten2: papers(337, true),
    actafel: board(),
    acwasser: cooler(),
    ackarton: boxes(),
    acdrucker: printer(),
    acleiche: slumped(ANZUG, 0),
    acleiche2: slumped(KITTEL, 1),
    acliegt: prone(ANZUG),
    acliegt2: prone(KITTEL),
    achaengt: hung(),
    acsack: bodyBag(),
    acbahre: gurney(),
    acblut: pool(401, false),
    acblut2: pool(409, false),
    acspur: pool(419, true),
    acmikro: microscope(),
    acchirurg: robot(),
    actropf: drip(),
    acfass: barrel(),
    ackabel: cables(501),
    ackabel2: cables(509),
    acleitung: cablesFlat(521),
    acwagen: cart(),
    accam: camera(),
    acdrohne: drone(),
    acfahne: banner(),
  };
  for (let k = 0; k < 2; k++) s['acbaum' + k] = tree(23 + k * 8);
  for (let k = 0; k < 4; k++) s['acplakat' + k] = poster(k);
  for (let k = 0; k < 4; k++) s['acglas' + k] = jar(k);
  ['EMPFANG', 'GROSSRAUM', 'BIOLABOR', 'RECHENZENTRUM', 'REAKTOR'].forEach((n, i) => (s['acschild' + (i + 1)] = plate('0' + (i + 1), n)));
  for (let f = 0; f < 2; f++) {
    s['acmoni' + f] = monitor(f, ICE);
    s['acmonib' + f] = monitor(f + 7, WARM);
    s['acmaul' + f] = maw(f);
    s['acterm' + f] = terminal(f);
  }
  for (let f = 0; f < 8; f++) s['acholo' + f] = holo(f);
  for (let f = 0; f < 4; f++) {
    s['acscan' + f] = scan(f);
    s['ackern' + f] = beam(f);
    s['acseele' + f] = soul(f);
  }
  return s;
}
