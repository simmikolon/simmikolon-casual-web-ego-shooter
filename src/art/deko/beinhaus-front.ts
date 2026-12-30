// Schauseite und Chor des Beinhauses in voller Feinheit: die Rose (art/rose.ts) mit ihrem Glas, der Giebel mit dem geflügelten Schädel, die
// Fialen aus Wirbeln, und die Gurtbögen, die von der eingestürzten Decke übrig sind. Kalkstein ist gemeißelt, Gebein ist echtes Gebein.
import { hex, type Pix } from '../../gfx/pix';
import { PETALS, roseFrame, rosePetal } from '../rose';
import { GREEN_EYES } from '../schaedel';
import { BONE } from '../tiles/common';
import { CHALK } from '../tiles/ossuar';
import { bruch, Meissel, rauschen } from '../tiles/fein/meissel';
import { Gebein } from './gebein';
import { ausschneiden } from './masswerk';
import { Bildwerk, cell, cloud, plate, rot, type Deko, type V3 } from './werkzeug';

const OUT = hex('#080a09');
const pair = [-1, 1] as const;

/** Giebel über der Rose: auf den Schrägen ein Kamm aus Rippen, in der Mitte das Kreuz aus Schenkelknochen; rechts ist er eingestürzt */
function giebel(): Pix {
  const W = 768,
    H = 208,
    C = W / 2;
  const m = new Meissel([CHALK], W, H);
  const drin = new Uint8Array(W * H);
  const korn = rauschen(1821, 26),
    flach = bruch(1822, 8);
  // wo die rechte Ecke abgebrochen ist: in Stufen, so wie die Quader herausgefallen sind
  const kante = (x: number): number => (x < C + 262 ? 0 : 162 + Math.floor((x - C - 262) / 17) * 9.4 + cell(Math.floor((x - C - 262) / 17), 1, 0, 1823) * 9 + 5 * cloud(x / 3, 0, 0, 1824));
  m.alle((x, y, i) => {
    const X = Math.abs(x - C);
    // Schräge: so weit liegt die Stelle darunter (senkrecht dazu gemessen)
    const n = (y - 64 - X * 0.5) * 0.894;
    const fuss = y - (H - 32);
    if (y < kante(x) || (n < 0 && fuss < 0)) return;
    drin[i] = 1;
    let h: number,
      t = 0;
    if (fuss >= 0) {
      // Sockel: Platte, Kehle, Quader
      h = [4.4, 5.8, 6, 5.4, 3.6, 2.2, 3.4, 4.2, 3.2][Math.floor(fuss)] ?? 3.4 + flach(x, y) * 0.26;
      if (fuss > 9) {
        const u = (x + 12) % 72,
          s = Math.floor((x + 12) / 72);
        t = (cell(s, 1, 0, 1825) - 0.5) * 1.4;
        if (u < 1.4 || fuss > 30.4) h = 0.6;
        else if (u < 3 || u > 70.6 || fuss < 11) h = 2.4;
      }
    } else if (n < 15) {
      h = n < 2 ? 3 + n : n < 7 ? 4 + Math.sin(((n - 2) / 5) * Math.PI) * 2.4 : n < 9 ? 1.8 : n < 13 ? 3 + Math.sin(((n - 9) / 4) * Math.PI) * 1.8 : 1.2;
      if ((x + (x < C ? 0 : 30)) % 61 < 1.3) h -= 2.2;
      t = 0.4;
    } else {
      h = 2.6 + flach(x, y) * 0.26;
      const row = Math.floor((y - 80) / 24),
        u = (x + (row & 1 ? 28 : 0)) % 56;
      if ((y - 80) % 24 < 1.2 || u < 1.2) h = 0.8;
      t = (cell(Math.floor((x + (row & 1 ? 28 : 0)) / 56), row, 0, 1826) - 0.5) * 1.4 - 0.5;
    }
    // die Nische des Schädels, mit einem Wulst gefasst
    const r = Math.hypot(x - C, y - 154);
    if (r < 33) h = r < 27 ? -2 : 3 + Math.sin(((r - 27) / 6) * Math.PI) * 3;
    if (r < 27) t = -2;
    if (korn(x, y) > 0.86) h -= 1.1;
    // Bruchkante: roh und dunkel
    if (y < kante(x) + 5) t -= 1;
    m.h[i] = h;
    m.ton[i] = t + (cloud(x / 12, y / 12, 0, 1827) > 0.64 ? -0.6 : 0);
  });
  m.riss(C + 190, 176, 1.9, 40, 1828, { tief: 3, ast: 0.16 });
  m.riss(C - 150, 150, 0.7, 46, 1829, { tief: 2.6, ast: 0.14 });
  const p = ausschneiden(m.bild({ ref: 3.4, base: 2.5 }), (i) => !drin[i]);
  // ---- Gebein davor
  const w = new Bildwerk();
  const G = new Gebein(w, BONE, 1, 1830, { dirt: 0.8 });
  const at = (x: number, y: number, z = 0): V3 => [x - C, H - y, z];
  // Flügel: aufgefächerte Rippen, unten die längsten
  for (const q of pair) for (let k = 0; k < 6; k++) {
    const L = 92 - k * 9;
    w.path([at(C + q * 22, 162 + k * 1.2, 2), at(C + q * (26 + L * 0.42), 166 - k * 7.4, 6), at(C + q * (24 + L), 166 - k * 9 + k * k * 1.1, 1)], (t) => 4.2 - 2.6 * t, BONE, (t, o, up) => (void (t.l += Math.abs(t.nx) < 0.3 ? 0.1 : 0), G.B(t, o, up)), { group: 10 + k + (q > 0 ? 8 : 0), step: 7 });
  }
  G.schaedel(rot(0, 8, 0), at(C, 168, 14), 3.4, { jaw: 0.4, gaps: [1, 6], glow: GREEN_EYES });
  // Krabben: Rippen, die aus der Schräge wachsen und sich einrollen
  for (let k = 1; k < 9; k++) for (const q of pair) {
    const x = C + q * k * 23.2,
      y = 64 + k * 11.6;
    if (y < kante(x)) continue;
    const L = 0.86 + 0.3 * cell(k, q, 0, 1831);
    w.path([at(x, y + 4), at(x + q * 9 * L, y - 8 * L), at(x + q * 7 * L, y - 20 * L), at(x - q * 1 * L, y - 23 * L)], (t) => 3.8 - 2.6 * t, BONE, G.B, { group: 60 + k * 2 + (q > 0 ? 1 : 0), step: 5 });
  }
  // auf dem Sockel eine Reihe Schädel, jeder schaut woandershin
  for (const q of pair) for (let k = 0; k < 6; k++) {
    const x = C + q * (236 + k * 26);
    if (kante(x) > 170) continue;
    G.schaedel(rot(-q * 24 + (cell(k, q + 2, 0, 1832) - 0.5) * 50, 4 + cell(k, q + 2, 1, 1832) * 10, (cell(k, q + 2, 2, 1832) - 0.5) * 22), at(x, 177.6, 6), 2.05, { lose: true, gaps: [k, (k * 3) % 8], hole: k === 2 ? [2.4, 9, 1, 1.4] : undefined });
  }
  // das Kreuz: zwei Schenkelknochen, mit Sehnen verschnürt
  G.shaft(at(C, 72, 4), at(C, 9, 4), 5.4, [0, 0, 1]);
  G.shaft(at(C - 25, 32, 11), at(C + 25, 32, 11), 4.6, [0, 0, 1]);
  for (const s of pair) w.path([at(C - 8 * s, 24, 13), at(C, 32, 17), at(C + 8 * s, 40, 13)], [1.5, 1.5], [0x2a1f16, 0x4c3a28, 0x6e573c], undefined, { group: 200 + s, step: 4 });
  p.blit(plate(w, W, H, { ay: H }), 0, 0);
  p.outline(OUT);
  return p;
}

/** Fiale auf den niedrigen Flanken: ein Turm aus Wirbeln, obenauf ein Schädel */
function fiale(): Pix {
  const W = 72,
    H = 156;
  const m = new Meissel([CHALK], W, H);
  m.alle((x, y, i) => {
    m.h[i] = -9;
    if (y < H - 24 || Math.abs(x - 36) > 26) return;
    const k = Math.floor(y - H + 24);
    m.h[i] = [3.4, 5.4, 6, 5.6, 4, 2, 2.8][k] ?? (k > 18 ? [2.4, 4.6, 5.4, 4.6, 1][k - 19] : 3.4 + (cloud(x / 4, y / 4, 0, 1841) > 0.62 ? -0.9 : 0));
    m.ton[i] = (cloud(x / 7, y / 6, 0, 1842) - 0.5) * 1.6 + (Math.abs(x - 36) > 24.6 ? (x < 36 ? 1 : -1) : 0);
  });
  m.riss(46, H - 20, 1.8, 16, 1843, { tief: 2.6 });
  const p = ausschneiden(m.bild({ ref: 3.6, base: 2.9 }), (i) => m.h[i] < -7);
  const w = new Bildwerk();
  const G = new Gebein(w, BONE, 1, 1844, { dirt: 0.9 });
  // durch alle läuft der vertrocknete Strang, an dem sie hängen
  w.bar([0, 26, -2], [0, 122, -2], 6, 3.4, [0x14100b, 0x2a2118, 0x40332a], undefined, { group: 5 });
  for (let k = 0; k < 9; k++) {
    const r = 6.1 - k * 0.42;
    G.wirbel(rot((cell(k, 1, 0, 1845) - 0.5) * 34, 0, (cell(k, 2, 0, 1845) - 0.5) * 11), [(cell(k, 3, 0, 1845) - 0.5) * 2.4, 31 + k * 11, 0], r, 1.5 - k * 0.02);
  }
  G.schaedel(rot(-14, 8, 4), [0, 121, 4], 2.2, { jaw: 0.36, gaps: [3] });
  p.blit(plate(w, W, H, { ay: H }), 0, 0);
  p.outline(OUT);
  return p;
}

/** Gurtbogen von Säule zu Säule: Keilsteine mit tiefem Profil; darunter hängen Wirbel wie Zapfen. broken = ein Stück ist herabgestürzt */
function gurt(broken: boolean): Pix {
  const W = 640,
    H = 184,
    C = W / 2;
  // flacher Spitzbogen: außen und innen je eine Kurve über dem Kämpfer
  const up = (u: number, half: number, rise: number): number => (u >= half ? -1 : rise * Math.sqrt(1 - (u / half) ** 2) + 18 * Math.max(0, 1 - u / 116));
  /** wo er gebrochen ist, klaffen die Enden im Zickzack */
  const luecke = (x: number, y: number): boolean => broken && x > C + 52 + 9 * (cloud(y / 7, 1, 0, 1851) - 0.5) * 2 && x < C + 150 + 14 * (cloud(y / 6, 5, 0, 1852) - 0.5) * 2;
  const m = new Meissel([CHALK], W, H);
  const drin = new Uint8Array(W * H);
  const korn = rauschen(1853, 26),
    flach = bruch(1854, 8);
  m.alle((x, y, i) => {
    const u = Math.abs(x - C),
      v = H - y;
    const out = up(u, 304, 160),
      inn = up(u, 272, 128);
    if (v > out || v < inn || luecke(x, y)) return;
    drin[i] = 1;
    const t = u > 240 ? Math.min((304 - u) / 32, (out - v) / Math.max(1, out - inn)) : (out - v) / Math.max(1, out - inn);
    // außen eine Leiste, dann Kehle, Rundstab, Kehle, innen der tiefe Grat
    let h = t < 0.12 ? 4.2 : t < 0.26 ? 1.8 : t < 0.52 ? 3 + Math.sin(((t - 0.26) / 0.26) * Math.PI) * 3 : t < 0.64 ? 1.8 : t < 0.94 ? 3.4 + Math.sin(((t - 0.64) / 0.3) * Math.PI) * 2.2 : 1.4;
    // Keilsteine: die Fugen laufen auf den Mittelpunkt zu
    const w = (Math.atan2(v + 80, x - C) + 4) * 13,
      n = Math.floor(w),
      f = Math.min(w - n, n + 1 - w);
    if (f < 0.045) h -= 2.4;
    m.ton[i] = (cell(n, 1, 0, 1855) - 0.5) * 1.5 + (cloud(x / 9, y / 14, 0, 1856) > 0.66 ? -0.8 : 0);
    if (cloud(x / 5, y / 5, 0, 1857) > 0.76) h -= 1.8;
    if (broken && (luecke(x - 5, y) || luecke(x + 5, y))) {
      h = 1.5 + flach(x, y) * 0.4;
      m.ton[i] -= 1;
    }
    m.h[i] = h + flach(x, y) * 0.12 - (korn(x, y) > 0.86 ? 1 : 0);
  });
  for (const [x, y, a, L] of broken ? [[C + 46, 40, 2.6, 30], [C + 160, 60, 0.4, 34], [C - 120, 44, 1.2, 20]] : [[C - 60, 28, 1.7, 24], [C + 170, 70, 2, 26]]) m.riss(x, y, a, L, 1858 + Math.round(x), { tief: 3, ast: 0.16 });
  const p = ausschneiden(m.bild({ ref: 3.2, base: 2.8 }), (i) => !drin[i]);
  // ---- Zapfen: je zwei, drei Wirbel an einer Sehne, der letzte nur noch ein Knorren
  const w = new Bildwerk();
  const G = new Gebein(w, BONE, 1, 1859, { dirt: 0.9 });
  for (let k = -9; k <= 9; k++) {
    if (broken && k > 1 && k < 6) continue;
    const y = up(Math.abs(k) * 31, 272, 128);
    if (y < 16) continue;
    const c: V3 = [k * 31, y - 4, 4];
    const n = 1 + Math.round(cell(k + 20, 1, 0, 1860) * 1.4);
    for (let j = 0; j < n; j++) G.wirbel(rot((cell(k + 20, j, 2, 1860) - 0.5) * 60, 0, (cell(k + 20, j, 3, 1860) - 0.5) * 20), [c[0], c[1] - j * 6.6, c[2]], 2.9 - j * 0.5, 1.2);
    G.knob([c[0], c[1] - n * 6.4, c[2]], [2.4, 3, 2.4]);
  }
  p.blit(plate(w, W, H, { ay: H }), 0, 0);
  p.outline(OUT);
  return p;
}

export const beinhausFront: Deko = {
  bh_rose: roseFrame,
  ...Object.fromEntries(Array.from({ length: PETALS }, (_, k) => ['bh_blatt' + k, () => rosePetal(k).pix])),
  bh_giebel: giebel,
  bh_fiale: fiale,
  bh_gurt0: () => gurt(false),
  bh_gurt1: () => gurt(true),
};
