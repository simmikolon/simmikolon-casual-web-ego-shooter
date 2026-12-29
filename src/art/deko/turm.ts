// Kulisse des Turms in voller Feinheit: die Bäume und Palmen des Lichthofs, die Botanik der Großen Halle, Vasen und Blumeneimer, die Statue
// mit der Lichtkugel, die Garderobenpuppe, Papagei und Kois – und was im Kühlraum der Restaurants am Haken hängt. Möbel, Türen und Leuchten
// stehen in art/turm.ts, verwaltung.ts, forum.ts und erdgeschoss.ts.
import { emi, hex, Pix, ramp, type Col } from '../../gfx/pix';
import { clamp, mulberry32 } from '../../core/util';
import { busch, seeblatt, seebluete, wedel } from './gewaechs';
import { rose } from './kloster';
import { add, bark, Bildwerk, cloud, folds, leaf, plate, rot, stalk, TAU, turn, zig, type Deko, type Skin, type V3 } from './werkzeug';

const OUT = hex('#06070b');
const LEAF = ramp('#081a0f', '#10301a', '#1a4c26', '#286c33', '#429046', '#70b65c', '#a6da82');
const PALM = ramp('#0f240f', '#1c3e17', '#2f5e20', '#49822e', '#70a646', '#a2cc6a');
const TEAL = ramp('#06231f', '#0c3d36', '#145c4f', '#22806b', '#3fa888', '#74cba8');
const BARK = ramp('#150c07', '#2b1a0f', '#46301e', '#654a30', '#866747', '#a88862');
const TERRA = ramp('#3e180c', '#6c2e19', '#974828', '#bf6840', '#dd9064');
const NERO = ramp('#0b0d12', '#151821', '#222734', '#343b4c', '#4d566b', '#747f98');
const GOLD = ramp('#3a2408', '#6b4512', '#9c6c1f', '#c99a3a', '#ecc86a', '#fff0b4');
const OX = ramp('#24070d', '#470f19', '#6e1a26', '#962b36', '#bd4448');
const NAVY = ramp('#080d1e', '#111a36', '#1d2a54', '#2f4176', '#4d66a4');
const JADE = ramp('#10302c', '#1f524b', '#37796e', '#5aa093', '#9ad0c0');
const TURQ = ramp('#0b2f33', '#155055', '#24777a', '#3fa09d', '#86cfc7');
const CHROME = ramp('#1c2127', '#3d464f', '#68737e', '#98a4ae', '#cbd4da', '#f6fafb');
const IVORY = ramp('#5b5240', '#8a7f64', '#b8ad8c', '#dcd2b2', '#f3ecd4');
const PELZ = ramp('#1c0f07', '#3a2010', '#5e381b', '#855529', '#ac7740', '#cf9f66');
const WARM = ['#a8651c', '#e8a640', '#ffd98a', '#fff6d8'].map((c) => emi(c));
const BLOOM: Record<string, Col[]> = {
  rosa: ramp('#7a1840', '#c4336a', '#f76a9a', '#ffbcd2'),
  lila: ramp('#4c1c70', '#8040ac', '#b46cde', '#e6bcff'),
  gelb: ramp('#8a4a08', '#d48414', '#fdbb3a', '#ffe89a'),
  weiss: ramp('#867e70', '#c6beaa', '#ece6d6', '#ffffff'),
  rot: ramp('#6a0c12', '#ac1c20', '#e2433a', '#ff9880'),
  blau: ramp('#1a2a78', '#3750b8', '#6688ea', '#b8ccff'),
};
const PEACH = ramp('#7c4430', '#cb7d61', '#f0ac8c', '#ffdcc8');
const pair = [1, -1] as const;

/** Ein Topf oder eine Vase von der Drehbank: Glanz, ein Rand, wenn gewünscht ein Zierband */
function topf(p: Bildwerk, prof: [number, number][], R: Col[], o: { band?: number; seed?: number; rau?: boolean; fill?: Col[] } = {}): void {
  const top = prof[prof.length - 1];
  p.lathe(rot(0, 0, 0), [0, 0, 0], [0, 0, 0], prof, R, {
    group: 900,
    tex: (t) => {
      const a = Math.atan2(t.x, t.z);
      if (o.band !== undefined) {
        const d = t.y - o.band;
        if (Math.abs(d) > 3 && Math.abs(d) < 4.2) return GOLD[t.l > 0.6 ? 4 : t.l > 0.3 ? 3 : 1];
        if (Math.abs(d) < 2 && Math.abs((((a / TAU) * 18 + 40) % 1) - 0.5) < 0.34 - Math.abs(d) * 0.16) return GOLD[t.l > 0.5 ? 4 : 2];
      }
      if (o.rau) {
        const n = cloud(a * 4 + 9, t.y / 5, 0, o.seed ?? 1);
        t.l += n > 0.7 ? 0.1 : n < 0.28 ? -0.12 : 0;
        if (cloud(a * 5 + 9, t.y / 9, 3, o.seed ?? 1) > 0.74) t.l += 0.12;
      } else if (a > -0.95 && a < -0.7) t.l += 0.26;
    },
  });
  p.orb([0, top[0] - 1.4, 0], [top[1] - 0.8, 0.8, top[1] - 0.8], o.fill ?? BARK, (t, w) => void (t.l = 0.1 + 0.3 * cloud(w[0] / 2, w[2] / 2, 0, 5)), { group: 901 });
}
/** Malt q mit eigenem dunklem Rand: So liegt ein Blatt sichtbar über dem anderen */
function lage(p: Pix, rim: Col, paint: (q: Pix) => void): void {
  const q = new Pix(p.w, p.h);
  paint(q);
  q.outline(rim);
  p.blit(q, 0, 0);
}

/** Wie lage, nur bleiben Lücken offen: Statt eines Rands wirft q einen Schatten auf das, was schon da ist */
function schleier(p: Pix, rim: Col, paint: (q: Pix) => void): void {
  const q = new Pix(p.w, p.h);
  paint(q);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (!q.has(x, y) && p.has(x, y) && (q.has(x - 1, y) || q.has(x, y - 1) || q.has(x - 1, y - 2) || q.has(x + 1, y))) p.set(x, y, rim);
  p.blit(q, 0, 0);
}

// ---------------------------------------------------------------- Bäume und Palmen

/** Großer Ficus im Lichthof: gegabelter Stamm, eine lockere Krone in mehreren Etagen, Blatt für Blatt */
function ficus(seed: number): Pix {
  const W = 144,
    H = 176;
  const rng = mulberry32(seed);
  const o = new Pix(W, H);
  const wob = (k: number): number => (rng() - 0.5) * k;
  // ---- hinten: dunkles Laub
  for (const [x, y, r] of [[72, 60, 34], [36, 68, 23], [108, 66, 23], [72, 28, 24]]) busch(o, x + wob(6), y, r, LEAF, Math.floor(rng() * 1e6), { L: 7, W: 2, k: 0.5, dens: 0.09 });
  // ---- Stamm und Äste
  const p = new Bildwerk();
  const at = (x: number, y: number, z = 0): V3 => [2 * x - 72, 176 - 2 * y, z];
  const limb = (pts: V3[], r0: number, r1: number, g: number): void => void p.path(pts, [r0, r1], BARK, bark(seed + g, r0), { group: g, step: 5 });
  for (const [x, z] of [[-13, 3], [12, 5], [-5, 9], [6, -5]]) limb([[x * 0.3, 14, z * 0.3], [x * 0.7, 4, z * 0.8], [x, -1, z]], 5.4, 2.2, 1);
  limb([at(36, 88), at(35.4, 74, 1), at(35, 57)], 7, 5.6, 2);
  limb([at(35, 60), at(29, 47, 3), at(22, 36)], 4.8, 2.4, 3);
  limb([at(35, 59), at(42, 46, -2), at(50, 34)], 4.8, 2.4, 4);
  limb([at(35, 60), at(36.6, 42, 4), at(37, 24)], 4.4, 2, 5);
  limb([at(27, 44, 2), at(20, 42, 4), at(13, 38)], 2.6, 1.4, 6);
  limb([at(45, 43), at(52, 43, 2), at(60, 40)], 2.6, 1.4, 7);
  limb([at(32, 51, 3), at(26, 50, 8), at(24, 45, 8)], 2, 1, 8);
  o.blit(plate(p, W, H), 0, 0);
  // ---- vorn: helle Büschel, jedes mit eigenem Schatten
  for (const [x, y, r] of [[24, 75, 17], [120, 76, 17], [58, 82, 15], [90, 82, 15], [48, 49, 20], [96, 47, 20], [72, 55, 18], [72, 21, 17]]) {
    lage(o, LEAF[0], (q) => busch(q, x + wob(6), y + wob(4), r, LEAF, Math.floor(rng() * 1e6), { L: 7.4, W: 2.5, k: 2.7, dens: 0.12 }));
  }
  o.outline(OUT);
  return o;
}

/** Ringe am Palmenstamm: jeder ist eine alte Blattnarbe */
const ringel =
  (seed: number, step: number): Skin =>
  (t, w) => {
    const a = Math.atan2(t.nx, t.nz);
    const v = (((w[1] + 1.4 * Math.cos(a * 1.4) + 1.2 * cloud(a * 2 + 9, w[1] / 9, 0, seed)) / step) % 1 + 1) % 1;
    if (v < 0.16) t.l -= 0.34;
    else if (v > 0.8) t.l += 0.16;
    if (cloud(a * 5 + 20, w[1] / 7, 0, seed + 1) > 0.66) t.l -= 0.12;
  };

/** Kentiapalme: schlanker geringelter Stamm, überhängende Wedel */
function kentia(seed: number): Pix {
  const W = 112,
    H = 160;
  const o = new Pix(W, H);
  const fronds: [number, number, number][] = [[-2.72, 56, 0.4], [-0.42, 58, 0.4], [-2.98, 50, 0.6], [-0.16, 50, 0.6], [-2.36, 60, 1.2], [-0.8, 60, 1.2], [-1.98, 56, 1.9], [-1.18, 56, 1.9], [-1.66, 50, 2.4], [-1.42, 47, 2.6]];
  const rng = mulberry32(seed);
  const fan = (from: number, to: number): void => {
    for (const [a, L, k] of fronds.slice(from, to)) schleier(o, PALM[0], (q) => wedel(q, 56, 52, a + (rng() - 0.5) * 0.08, L, Math.cos(a) * 1.7 + Math.sign(Math.cos(a)) * 0.45, { n: 15, leaf: 17, w: 1.15, R: PALM, k, fold: 0.8, bare: 0.16, hang: 0.5 }));
  };
  fan(0, 4);
  const p = new Bildwerk();
  p.path([[2, -1, 0], [1.4, 30, 0], [-1, 70, 0], [0, 104, 0]], (t) => 6.4 - 2.6 * t + (t < 0.06 ? 2 : 0), BARK, ringel(seed, 6.6), { group: 1, step: 8 });
  p.path([[0, 100, 0], [0, 112, 0]], [4.6, 2.4], PALM, (t) => void (t.l += zig(t.nx * 3) * 0.12), { group: 2, step: 2 });
  o.blit(plate(p, W, H, { ax: 56 }), 0, 0);
  fan(4, 10);
  o.outline(PALM[0]);
  return o;
}

/** Kokospalme der Großen Halle: geneigter Stamm, dreizehn Wedel in Grün und Türkis, Nüsse */
function palme(seed: number): Pix {
  const W = 160,
    H = 224;
  const o = new Pix(W, H);
  const rng = mulberry32(seed);
  const bow = (seed & 7) - 3;
  const top: [number, number] = [80 + bow, 80];
  const list = Array.from({ length: 13 }, (_, k) => ({ a: -Math.PI * (0.03 + (k / 12) * 0.94), L: 62 + rng() * 14, teal: k % 3 === 0 && k !== 6 }));
  // erst die seitlichen und unteren, die mittleren liegen vorn
  list.sort((a, b) => Math.sin(b.a) - Math.sin(a.a));
  const p = new Bildwerk();
  p.path([[-bow, -1, 0], [-bow * 1.6, 40, 0], [bow * 0.2, 96, 0], [bow, 143, 0]], (t) => 7.4 - 2.4 * t + (t < 0.07 ? 2.6 : 0), BARK, ringel(seed, 7.4), { group: 1, step: 9 });
  for (let i = 0; i < 7; i++) p.bar([bow, 138, 0], [bow + (i - 3) * 4.4, 150 + 3 * (i & 1), 3], 3, 1.2, BARK, (t) => void (t.l += 0.06), { group: 2 + i });
  for (const [x, y, z] of [[-7, 134, 5], [0, 131, 8], [7, 134, 5], [-3.6, 138, 8], [4, 138.4, 8]]) p.orb([bow + x, y, z], [4.4, 4.8, 4.4], TERRA, (t, w) => {
    t.l -= 0.1;
    if (Math.abs(cloud(w[0] / 1.4, w[1] / 6, 0, 4) - 0.5) < 0.09) t.l -= 0.14;
  }, { group: 20 + x });
  const stem = plate(p, W, H, { ax: 80 });
  list.forEach((f, i) => {
    if (i === 5) o.blit(stem, 0, 0);
    const R = f.teal ? TEAL : LEAF;
    schleier(o, R[0], (q) => wedel(q, top[0], top[1], f.a, f.L, Math.cos(f.a) * 1.9 + Math.sign(Math.cos(f.a)) * 0.5, { n: 19, leaf: 21, w: 1.15, R, k: 1 + (i / 12) * 1.7, fold: 0.8, bare: 0.1, hang: 0.55 }));
  });
  o.outline(LEAF[0]);
  return o;
}

/** Bananenblatt: breite Fahne mit heller Rippe, der Wind hat sie quer eingerissen */
function fahne(p: Pix, x: number, y: number, a: number, L: number, sag: number, W: number, R: Col[], k: number, seed: number): void {
  const n = L * 2;
  const rng = mulberry32(seed);
  const rips: [number, number, number][] = Array.from({ length: 9 }, (_, i) => [0.16 + ((i + rng() * 0.8) / 9) * 0.8, rng() < 0.5 ? 1 : -1, 0.15 + rng() * 0.4]);
  const rib: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      b = a + sag * t * t;
    x += Math.cos(b) * 0.5;
    y += Math.sin(b) * 0.5;
    rib.push([x, y]);
    const w = W * Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94)) ** 0.55;
    for (const s of pair) {
      const lit = -Math.cos(b) * s * -0.8 + Math.sin(b) * s * 0.4 < 0;
      for (let d = 0; d < w; d += 0.5) {
        const v = d / w;
        // die Adern laufen schräg nach vorn; ein Riss folgt ihnen
        const u = t - v * 0.05;
        if (rips.some(([at, side, deep]) => side === s && v > deep && Math.abs(u - at) < 0.006 + (v - deep) * 0.016)) continue;
        const vein = (((u * L) / 3.4) % 1 + 1) % 1;
        let q = k + (lit ? 0.9 : -0.5) + (vein < 0.3 ? -0.6 : vein > 0.8 ? 0.4 : 0) - v * 0.5;
        // die Fläche hängt zu beiden Seiten der Rippe durch
        const X = x - Math.sin(b) * d * s,
          Y = y + Math.cos(b) * d * s + v * v * w * 0.35;
        if (v > 0.86) q -= 0.8;
        p.set(X, Y, R[clamp(Math.round(q), 0, R.length - 1)]);
      }
    }
  }
  for (const [X, Y] of rib) p.set(X, Y, R[Math.min(R.length - 1, Math.round(k + 2.6))]);
}

/** Bananenstaude: ein Scheinstamm aus alten Blattscheiden, sechs Blätter, ein Büschel Früchte */
function banane(): Pix {
  const W = 128,
    H = 176;
  const o = new Pix(W, H);
  const blatt = (a: number, L: number, k: number, seed: number): void => lage(o, LEAF[0], (q) => fahne(q, 64, 92, a, L, Math.cos(a) * 1.2 + Math.sign(Math.cos(a)) * 0.35, 10.5, LEAF, k, seed));
  blatt(-2.86, 60, 1.6, 1);
  blatt(-0.28, 60, 1.6, 2);
  blatt(-2.36, 74, 2.2, 3);
  blatt(-0.78, 74, 2.2, 4);
  const p = new Bildwerk();
  p.path([[0, -1, 0], [1, 40, 0], [0, 90, 0]], (t) => 7 - 2 * t + (t < 0.08 ? 1.6 : 0), PALM, (t, w) => {
    // Scheiden überlappen sich, ihre Ränder sind braun
    const a = Math.atan2(t.nx, t.nz);
    const v = (((w[1] / 26 + a * 0.34 + 9) % 1) + 1) % 1;
    if (v < 0.06) return BARK[2];
    if (v > 0.9) t.l += 0.16;
    t.l += cloud(a * 5 + 9, w[1] / 20, 0, 3) > 0.62 ? -0.14 : 0;
    if (w[1] < 40 && cloud(a * 3 + 9, w[1] / 12, 5, 3) > 0.64) t.ramp = BARK;
  }, { group: 1, step: 7 });
  // ---- der Fruchtstand hängt an einem Bogen, unten die Blüte
  p.path([[2, 88, 3], [14, 86, 6], [22, 72, 7], [23, 54, 7]], [2, 1.6], PALM, undefined, { group: 2, step: 5 });
  for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) {
    const a = (i / 4 - 0.5) * 2.6;
    const c: V3 = [22 + Math.sin(a) * 2, 74 - j * 6.4, 7 + Math.cos(a) * 2];
    p.path([c, add(c, [Math.sin(a) * 6, 0.6, Math.cos(a) * 4]), add(c, [Math.sin(a) * 7.4, 5.4, Math.cos(a) * 5])], [1.8, 1], BLOOM.gelb, (t) => void (t.t > 0.86 ? (t.l -= 0.4) : 0), { group: 10 + j * 5 + i, step: 3 });
  }
  p.orb([23, 50, 7], [3, 5, 3], OX, (t) => void (t.l += zig(t.x * 0.8) * 0.12), { group: 40 });
  o.blit(plate(p, W, H), 0, 0);
  blatt(-1.96, 80, 3, 5);
  blatt(-1.14, 80, 3.1, 6);
  o.outline(OUT);
  return o;
}

/** Farnbusch: Wedel um Wedel, hinten dunkel, vorn hell */
function farn(W: number, H: number, R: Col[], seed: number, L: number, leafL: number, n: number): Pix {
  const p = new Pix(W, H);
  const rng = mulberry32(seed);
  for (const [u, l, k] of [[0, 1, 0.4], [1, 1, 0.4], [0.12, 1, 0.8], [0.88, 1, 0.8], [0.4, 0.96, 1], [0.62, 0.96, 1], [0.24, 1, 1.6], [0.77, 1, 1.6], [0.52, 0.92, 2], [0.06, 0.8, 2.3], [0.94, 0.8, 2.3], [0.36, 0.76, 2.9], [0.67, 0.78, 2.9]]) {
    const a = -Math.PI * (0.06 + u * 0.88) + (rng() - 0.5) * 0.08;
    lage(p, R[0], (q) => wedel(q, W / 2 + Math.cos(a) * 2, H - 2, a, L * l, Math.cos(a) * 1.15, { n, leaf: leafL * l, w: 0.6, R, k: k + 0.5, fold: 1.1 }));
  }
  p.outline(OUT);
  return p;
}

/** Fensterblatt: herzförmig, zwischen den Adern bis fast zur Rippe geschlitzt. (cx, cy) = Mitte, a = wohin die Spitze zeigt */
function fensterblatt(p: Pix, cx: number, cy: number, r: number, a: number, k: number, seed: number): void {
  const c = Math.cos(a),
    s = Math.sin(a);
  for (let y = Math.floor(cy - r * 1.3); y <= cy + r * 1.3; y++) for (let x = Math.floor(cx - r * 1.3); x <= cx + r * 1.3; x++) {
    const dx = x + 0.5 - cx,
      dy = y + 0.5 - cy;
    const u = (dx * c + dy * s) / r,
      v = (dy * c - dx * s) / r;
    // Herz: hinten zwei Lappen, vorn eine Spitze
    const w = u < -0.95 || u > 1.1 ? 0 : (0.96 * Math.sqrt(Math.max(0, 1 - ((u + 0.12) / 1.12) ** 2))) * (u > 0.3 ? 1 - ((u - 0.3) / 0.8) ** 2 * 0.3 : 1);
    const d = Math.abs(v);
    if (d > w || (u < -0.5 && d < (-0.5 - u) * 0.9)) continue;
    // Seitenadern biegen nach vorn; dazwischen die Schlitze
    const q = (((u - d * 0.42 + 0.02 * seed) * 2.5) % 1 + 1) % 1;
    if (d > 0.42 * w && q > 0.36 && q < 0.46 + 0.3 * ((d / w - 0.42) / 0.58) && u < 0.75) continue;
    if (d > 0.16 && d < 0.3 && q > 0.36 && q < 0.6 && u < 0.6 && r > 15) continue;
    const lit = -s * v * -1 + (v * c < 0 ? 1 : -1) * 0.3;
    let t = k + (lit > 0 ? 0.7 : -0.5) - u * 0.3;
    if (d < 0.05) t = k + 2;
    else if (q < 0.1 || q > 0.95) t += 0.9;
    else if (d > w - 0.1) t -= 0.7;
    p.set(x, y, LEAF[clamp(Math.round(t), 0, 6)]);
  }
}
/** Große gelochte Blätter an Stielen */
function monstera(): Pix {
  const W = 96,
    H = 112;
  const p = new Pix(W, H);
  ([[16, 62, 14, 2.5, 1.6], [81, 58, 14, 0.7, 1.6], [24, 27, 18, -2.4, 2.2], [71, 21, 20, -0.9, 2.2], [35, 72, 12, 2, 2.6], [63, 76, 13, 1.1, 2.6], [48, 48, 20, 1.45, 3]] as const).forEach(([x, y, r, a, k], i) => schleier(p, LEAF[0], (q) => {
    const bx = x - Math.cos(a) * r * 0.5,
      by = y - Math.sin(a) * r * 0.5;
    stalk(q, 48 + (x - 48) * 0.1, 111, bx - 48 - (x - 48) * 0.1, by - 111, (x < 48 ? -1 : 1) * 6, 2.8, 1.8, LEAF, 1.6, 3.6);
    fensterblatt(q, x, y, r, a, k, i);
  }));
  p.outline(OUT);
  return p;
}

/** Bogenhanf im Foyer: harte Schwerter, quer gebändert, mit hellem Rand */
function schwerter(): Pix {
  const p = new Pix(48, 56);
  const list: [number, number, number][] = [[-20, 30, 0.6], [20, 31, 0.6], [-17, 40, 1], [18, 41, 1], [-11, 48, 1.4], [12, 47, 1.4], [-5, 53, 1.8], [7, 53, 1.8], [-8, 34, 2.4], [9, 36, 2.4], [1, 50, 2.7]];
  for (const [dx, h, k] of list) lage(p, LEAF[0], (q) => {
    const L = Math.hypot(dx, h);
    leaf(q, 24 + dx * 0.14, 55, Math.atan2(-h, dx * 0.55), L, 3.1, LEAF, k, { curl: dx * 0.024, shape: (t) => (1 - t ** 3) * (0.62 + 0.5 * Math.sin(Math.PI * t)), rib: k + 1.4, veins: 11 });
  });
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Beschnitten und im Topf

/** Ficus im Terrakottatopf: steht in jedem zweiten Büro und bekommt zu viel Wasser */
function topfFicus(): Pix {
  const W = 64,
    H = 96;
  const o = new Pix(W, H);
  busch(o, 32, 34, 19, LEAF, 11, { L: 6, W: 1.8, k: 0.5, dens: 0.1 });
  const p = new Bildwerk();
  topf(p, [[0, 10], [2, 11], [14, 13], [15, 15], [19, 15.4]], TERRA, { rau: true, seed: 4 });
  // zwei Stämmchen, umeinander geflochten
  for (const s of pair) p.path(Array.from({ length: 7 }, (_, i): V3 => [Math.sin(i * 1.25) * 2.4 * s, 17 + i * 5, Math.cos(i * 1.25) * 2.4 * s]), [1.8, 1.4], BARK, bark(7 + s, 1.8), { group: 10 + s, step: 4 });
  p.path([[1, 46, 0], [7, 54, 1], [11, 60, 0]], [1.4, 0.9], BARK, bark(9, 1.4), { group: 13, step: 3 });
  p.path([[-1, 46, 0], [-7, 53, 1], [-12, 57, 0]], [1.4, 0.9], BARK, bark(9, 1.4), { group: 14, step: 3 });
  o.blit(plate(p, W, H, { tilt: 5, ay: H - 3 }), 0, 0);
  for (const [x, y, r, k] of [[17, 40, 11, 2.1], [47, 38, 12, 2.1], [24, 26, 11, 2.5], [42, 22, 11, 2.5], [32, 14, 12, 2.8], [32, 34, 12, 2.9]]) lage(o, LEAF[0], (q) => busch(q, x, y, r, LEAF, x * 7 + y, { L: 6, W: 2.1, k: k + 0.2 }));
  // ein paar gelbe liegen auf der Erde
  for (const [x, y] of [[25, 76], [37, 77], [44, 94]]) leaf(o, x, y, 0.5, 5, 1.6, BLOOM.gelb, 1);
  o.outline(OUT);
  return o;
}

/** Kugelbaum: drei Kugeln aus Buchs auf einem Stamm, mit weißen Blüten */
function kugelbaum(): Pix {
  const W = 56,
    H = 120;
  const p = new Bildwerk();
  topf(p, [[0, 12], [2, 13.4], [17, 15], [18, 17], [22, 17.4]], OX, { band: 11 });
  p.path([[0, 20, 0], [0.6, 60, 0], [0, 100, 0]], [1.9, 1.6], BARK, bark(5, 2), { group: 1, step: 5 });
  const o = plate(p, W, H, { tilt: 5, ay: H - 3 });
  const rng = mulberry32(8971);
  for (const [y, r] of [[84, 12.4], [52, 18], [18, 14.4]]) {
    lage(o, LEAF[0], (q) => busch(q, 28, y, r, LEAF, y, { L: 3, W: 1, k: 2.5, dens: 0.5, flat: 1, hang: 0.3 }));
    for (let i = 0; i < 5; i++) {
      const a = rng() * TAU,
        d = Math.sqrt(rng()) * r * 0.8;
      blume(o, 28 + Math.cos(a) * d, y + Math.sin(a) * d, 1.7, BLOOM.weiss, BLOOM.gelb[2]);
    }
  }
  o.outline(OUT);
  return o;
}

/** Zypresse im Kübel: eine Flamme aus lauter aufrechten Schuppen */
function zypresse(): Pix {
  const W = 52,
    H = 128;
  const p = new Bildwerk();
  topf(p, [[0, 12], [2, 13.4], [15, 15], [16, 16.8], [20, 17.2]], NERO, { band: 10 });
  p.bar([0, 18, 0], [0, 34, 0], 2.6, 2.2, BARK, bark(6, 2.6), { group: 1 });
  const o = plate(p, W, H, { tilt: 5, ay: H - 3 });
  const rng = mulberry32(8951);
  const half = (y: number): number => Math.min(17.6, 1 + (y - 2) * 0.42) * (y > 84 ? 1 - ((y - 84) / 18) ** 2 * 0.5 : 1);
  lage(o, LEAF[0], (q) => {
    for (let y = 4; y < 101; y++) for (let x = -half(y); x <= half(y); x++) if (Math.abs(x) < half(y) - 1) q.set(26 + x, y, LEAF[x > 0 ? 0 : 1]);
    // von unten nach oben: jede Schuppe deckt den Ansatz der oberen nicht, sondern wird von ihr überlappt
    for (let i = 520; i > 0; i--) {
      const y = 101 - ((520 - i) / 520) * 95,
        w = half(y);
      const u = (rng() * 2 - 1) * 0.96,
        x = 26 + u * w;
      const twig = cloud(x / 4.4, y / 13, 0, 3);
      leaf(q, x, y + 3, -Math.PI / 2 + u * 0.42 + (rng() - 0.5) * 0.3, 6 + rng() * 3, 1.3, LEAF, 2.4 - u * 1.3 + (twig - 0.5) * 3 + (rng() - 0.5) * 0.6, {});
    }
  });
  o.outline(OUT);
  return o;
}

/** Säulenkaktus im Tontopf: Rippen, Stacheln in Büscheln, eine Blüte */
function kaktus(): Pix {
  const p = new Bildwerk();
  topf(p, [[0, 12], [2, 13], [14, 14.6], [15, 16.4], [19, 16.8]], TERRA, { rau: true, seed: 8, fill: IVORY });
  const R = LEAF.slice(1, 6);
  const spine: V3[] = [];
  const saeule = (pts: V3[], r: number, n: number, g: number): void => {
    const line = p.path(pts, (t) => r * Math.min(1, 1.25 - Math.max(0, t - 0.8) * 2.2), R, (t) => {
      const v = zig((Math.atan2(t.nx, t.nz) / TAU) * n * 2);
      t.l += v > 0.55 ? 0.16 : v < -0.5 ? -0.3 : 0;
    }, { group: g, step: 5 });
    line.forEach((c, i) => {
      if (i % (r > 6 ? 2 : 3) === 1 && i > 1) for (const a of r > 6 ? [-0.9, 0, 0.9] : [0.1]) spine.push([c[0] + Math.sin(a) * r, c[1], c[2] + Math.cos(a) * r]);
    });
  };
  saeule([[0, 17, 0], [0, 36, 0], [0, 54, 0], [0, 68, 0]], 9, 9, 1);
  saeule([[-7, 34, 2], [-13, 36, 3], [-15, 44, 3], [-15, 53, 2]], 4.4, 7, 2);
  saeule([[7, 38, 2], [13, 40, 3], [15, 49, 3], [15, 60, 2]], 4.4, 7, 3);
  for (const [x, y, z] of spine) for (const [i, j] of [[-2, 1.4], [2, 1.2], [0, -2.2], [0.4, 2.4]]) p.bar([x, y, z], [x + i, y + j, z + 1.4], 0.4, 0.3, IVORY, (t) => void (t.l = 0.94), { group: 50 });
  const o = plate(p, 52, 80, { tilt: 5, ay: 77 });
  for (let i = 0; i < 9; i++) leaf(o, 26, 9, -Math.PI * (0.02 + (i / 8) * 0.96), 7, 1.9, BLOOM.rosa, i & 1 ? 1.4 : 2.3);
  o.disc(26, 8, 1.6, 1.4, BLOOM.gelb[2]);
  o.outline(OUT);
  return o;
}

/** Schilf im Becken der Halle: Halme, geknickte Blätter, Kolben */
function schilf(): Pix {
  const W = 72,
    H = 96;
  const p = new Pix(W, H);
  const rng = mulberry32(8961);
  for (let lay = 0; lay < 3; lay++) for (let k = 0; k < 9; k++) {
    const x = 10 + ((k + rng()) / 9) * (W - 20),
      h = (46 + rng() * 40) * (1 - lay * 0.15);
    const out = (x - W / 2) * 0.34 + (rng() - 0.5) * 10;
    leaf(p, W / 2 + (x - W / 2) * 0.8, H - 1, -Math.PI / 2 + out / h, h, 1.8 + rng() * 0.6, LEAF, 0.9 + lay * 1.1, { curl: (out / h) * 1.6 + (rng() - 0.5) * 0.5, shape: (t) => (1 - t) ** 0.5 * (0.7 + 0.5 * Math.sin(Math.PI * t)), rib: 2.4 + lay });
  }
  for (const [x, h, d] of [[18, 74, -4], [30, 86, -1], [44, 80, 2], [56, 66, 5]]) {
    stalk(p, x, H - 1, d, -h, -d * 0.4, 2, 1.4, LEAF, 1.6, 4);
    const X = Math.round(x + d),
      Y = H - 1 - h;
    for (let j = 0; j < 17; j++) for (let i = -2; i < 3; i++) if ((j > 0 && j < 16) || Math.abs(i) < 2) p.set(X + i, Y + 4 + j, BARK[clamp((i < 0 ? 4 : i > 1 ? 1 : 3) - (cloud(i, j / 2, x) > 0.6 ? 1 : 0), 0, 5)]);
    p.rect(X, Y - 2, 1, 6, PALM[4]);
  }
  p.outline(OUT);
  return p;
}

/** Hängepflanzen: Ranken voller Blätter, auf Wunsch mit Blüten */
function ranken(W: number, H: number, seed: number, flower: Col[] | null, strands: number, ledge: boolean): Pix {
  const p = new Pix(W, H);
  const rng = mulberry32(seed);
  for (let lay = 0; lay < 2; lay++) for (let k = 0; k < strands; k++) {
    let x = 5 + ((k + 0.15 + rng() * 0.7) / strands) * (W - 10);
    const L = (lay ? 0.22 : 0.4) * H + rng() * (lay ? 0.36 : 0.56) * H,
      ph = rng() * TAU;
    const nodes: [number, number, number][] = [];
    for (let y = 0; y < L && y < H - 5; y++) {
      x = clamp(x + Math.sin(y * 0.11 + ph) * 0.26, 4, W - 5);
      p.set(x, y, PALM[1 + (y & 1)]);
      if (y % 5 === lay) nodes.push([x, y, (Math.floor(y / 5) & 1 ? 1 : -1) * (0.7 + rng() * 0.5)]);
    }
    for (const [X, Y, side] of nodes.reverse()) {
      leaf(p, X, Y, Math.PI / 2 - side, (6.6 - (Y / L) * 2.4) * (0.85 + rng() * 0.3), 1.9, LEAF, 1.5 + lay * 1.4 + (rng() - 0.5) * 0.8, { curl: side * 0.5 });
      if (flower && rng() < 0.2) blume(p, X + side * 2, Y + 1, 2.2, flower, BLOOM.gelb[3]);
    }
    leaf(p, x, Math.min(H - 6, L), Math.PI / 2, 5, 1.5, LEAF, 2.4 + lay);
  }
  if (ledge) for (let x = 6; x < W - 6; x++) for (let y = 0; y < 3 + 4 * cloud(x / 4, seed, 0, 3); y++) p.set(x, y, LEAF[clamp(Math.round(3.4 - y * 0.6 + (cloud(x / 2, y / 1.6, seed) - 0.5) * 3), 0, 6)]);
  p.outline(OUT);
  return p;
}

// ---------------------------------------------------------------- Blüten

/** kleine Blüte: fünf Blätter um ein Auge */
function blume(p: Pix, x: number, y: number, r: number, R: Col[], eye: Col): void {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + x;
    p.disc(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, r * 0.62, r * 0.62, R[Math.sin(a) + Math.cos(a) * 0.5 > 0.3 ? 1 : Math.sin(a) < -0.4 ? 3 : 2]);
  }
  p.set(x, y, eye);
}
/** Strahlenblüte: Blätter im Kranz um ein gelbes Auge */
function strahl(p: Pix, x: number, y: number, r: number, R: Col[], n: number): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + x;
    leaf(p, x, y, a, r, r * (n > 8 ? 0.24 : 0.36), R, 1.9 - Math.sin(a) * 0.7 - Math.cos(a) * 0.4, { rib: 1 });
  }
  p.disc(x, y, r * 0.3, r * 0.3, BLOOM.gelb[1]);
  p.set(x - 0.6, y - 0.6, BLOOM.gelb[3]);
}
/** Orchidee: drei schmale Blätter hinten, zwei runde Flügel, unten die Lippe */
function orchidee(p: Pix, x: number, y: number, s: number, R: Col[], k: number): void {
  for (const a of [-Math.PI / 2, 0.75, Math.PI - 0.75]) leaf(p, x, y, a, 6.4 * s, 2 * s, R, k - 0.5);
  for (const q of pair) leaf(p, x - q * 0.6, y, q > 0 ? -0.24 : Math.PI + 0.24, 7.4 * s, 3.4 * s, R, k + 0.5, { shape: (t) => Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.9)) ** 0.5 });
  leaf(p, x, y + 0.6, Math.PI / 2, 4 * s, 1.6 * s, BLOOM.rosa, 1);
  p.set(x, y, BLOOM.gelb[3]);
  p.set(x, y + 1, BLOOM.gelb[2]);
}
/** Lilie: sechs spitze Blätter, die sich zurückbiegen, dazwischen Staubfäden */
function lilie(p: Pix, x: number, y: number, s: number, R: Col[], a0: number): void {
  for (const [i, k] of [[0, 1], [2, 1.2], [4, 1], [1, 2], [3, 2.2], [5, 2]]) {
    const a = a0 + (i / 6) * TAU;
    leaf(p, x, y, a, 9.6 * s, 2.5 * s, R, k, { curl: Math.cos(a) * 0.5, rib: Math.max(0, k - 0.6) });
  }
  for (let i = 0; i < 5; i++) {
    const a = a0 + 0.3 + (i / 5) * TAU;
    p.line(x, y, x + Math.cos(a) * 3.4 * s, y + Math.sin(a) * 3.4 * s, PALM[5]);
    p.set(x + Math.cos(a) * 4 * s, y + Math.sin(a) * 4 * s, TERRA[2]);
  }
}
/** Hortensie: eine Kugel aus lauter vierblättrigen Blüten */
function hortensie(p: Pix, cx: number, cy: number, r: number, R: Col[], seed: number): void {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < r - 0.6) p.set(x, y, R[0]);
  const n = Math.round(r * r * 0.12);
  for (let i = n; i > 0; i--) {
    const u = Math.sqrt(i / n) * 0.9,
      a = i * 2.39996 + seed;
    const nx = Math.cos(a) * u,
      ny = Math.sin(a) * u;
    const l = 1.5 - nx * 0.7 - ny * 1.2 + 0.4 * Math.sqrt(1 - u * u) + (cloud(i * 1.7, seed) - 0.5) * 0.7;
    const X = Math.round(cx + nx * r),
      Y = Math.round(cy + ny * r);
    const c = (d: number): Col => R[clamp(Math.round(l + d), 0, 3)];
    // vier Blätter, jedes zwei Punkte breit, ringsum ein dunkler Saum
    p.rect(X - 3, Y - 2, 6, 4, c(-1.6));
    p.rect(X - 2, Y - 3, 4, 6, c(-1.6));
    p.rect(X - 2, Y - 2, 2, 2, c(0.5));
    p.rect(X, Y - 2, 2, 2, c(0.1));
    p.rect(X - 2, Y, 2, 2, c(0));
    p.rect(X, Y, 2, 2, c(-0.5));
    p.set(X - 1, Y - 1, c(1.3));
  }
}
/** Paradiesvogelblume: ein Schnabel, daraus ein Kamm aus Orange und Blau */
function strelitzie(p: Pix, x: number, y: number, s: number): void {
  leaf(p, x - s * 2, y + 1, s > 0 ? -0.12 : Math.PI + 0.12, 19, 2.3, PALM, 2, { rib: 4, shape: (t) => (1 - t) ** 0.6 });
  for (const [a, L, k, C] of [[0.5, 14, 1.4, 1], [0.75, 13, 1.6, 0], [0.98, 16, 1.8, 1], [1.24, 17, 2.2, 1], [1.5, 15, 2, 1]]) leaf(p, x, y - 1, s > 0 ? -a : Math.PI + a, L, C ? 2 : 1.4, C ? BLOOM.gelb : BLOOM.blau, C ? k : 1.4, { curl: -s * 0.2, shape: (t) => Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)) ** 0.7 });
  p.line(x, y, x + s * 13, y - 4, OX[3]);
}

/** Blüten an Stielen in einer Vase. kind: Orchideen, Lilien, Hortensien, Rosen, Paradiesvögel */
function vase(kind: number): Pix {
  const W = 80,
    H = 120;
  const o = new Pix(W, H);
  const rng = mulberry32(8800 + kind);
  const fx = 40,
    fy = 86;
  const stiel = (x: number, y: number, bow: number, k = 2): void => stalk(o, fx, fy, x - fx, y - fy, bow, 2, 1.4, LEAF, k, k + 1.6);
  if (kind === 0) {
    for (const s of pair) for (const [L, a, k] of [[27, 0.3, 1.8], [22, 0.75, 2.8]]) lage(o, LEAF[0], (q) => leaf(q, fx, fy, s > 0 ? -a : Math.PI + a, L, 4.2, LEAF, k, { curl: s * 0.7, rib: k - 1 }));
    for (const [x1, y1, b, y0] of [[14, 16, -1, 60], [62, 8, 1, 54], [46, 30, 1, 66]]) {
      stiel(x1 + b * -7, y1 + 14, b * -3);
      stalk(o, x1 + b * -7, y1 + 14, b * 9, -10, b * 2, 1.4, 1, LEAF, 3.6, 4);
      for (let k = 4; k >= 0; k--) {
        const t = k / 4;
        const x = x1 + b * -1 * t * 11 + (k & 1 ? 3 : -2),
          y = y1 + t * (y0 - y1 - 14);
        lage(o, BLOOM.lila[0], (q) => orchidee(q, x, y, 0.92 - 0.1 * (1 - t), BLOOM.lila, 1.9));
      }
    }
  } else if (kind === 1) {
    const list: [number, number, number][] = [[18, 30, -0.4], [40, 15, 0.1], [62, 28, 0.5], [28, 50, -0.2], [54, 51, 0.3]];
    list.forEach(([x, y], i) => stiel(x, y, (x - fx) * 0.1, 1.6 + (i & 1)));
    for (let i = 0; i < 12; i++) {
      const [x, y] = list[i % 5],
        t = 0.3 + 0.4 * rng(),
        s = i & 1 ? 1 : -1;
      leaf(o, fx + (x - fx) * t, fy + (y - fy) * t, -Math.PI / 2 + s * 0.8, 13, 1.7, LEAF, 2.4 + rng(), { curl: s * 0.6 });
    }
    for (const [x, y, a] of list) lage(o, BLOOM.weiss[0], (q) => lilie(q, x, y, 1.12, BLOOM.weiss, a));
    for (const [x, y] of [[29, 8], [52, 12]]) {
      stiel(x, y + 6, 0, 2);
      leaf(o, x, y + 9, -Math.PI / 2, 10, 2, BLOOM.weiss, 1.4);
    }
  } else if (kind === 2) {
    for (const [x, y] of [[22, 32], [54, 26], [40, 50]]) stiel(x, y, (x - fx) * 0.12, 1.6);
    for (const [a, L, k] of [[-0.12, 27, 1.8], [Math.PI + 0.12, 27, 1.8], [-0.62, 24, 2.6], [Math.PI + 0.62, 24, 2.6]]) lage(o, LEAF[0], (q) => leaf(q, fx, fy - 8, a, L, 7, LEAF, k, { veins: 6, rib: k + 1.4, curl: Math.cos(a) * 0.5 }));
    hortensie(o, 22, 32, 18, BLOOM.blau, 1);
    lage(o, BLOOM.lila[0], (q) => hortensie(q, 55, 26, 18, BLOOM.lila, 2));
    lage(o, BLOOM.rosa[0], (q) => hortensie(q, 40, 52, 17, BLOOM.rosa, 3));
  } else if (kind === 3) {
    const list = Array.from({ length: 13 }, (_, k): [number, number] => [14 + ((k * 22) % 54), 16 + ((k * 14) % 50)]).sort((a, b) => a[1] - b[1]);
    for (const [x, y] of list) stiel(x, y, (x - fx) * 0.08, 1);
    for (let i = 0; i < 44; i++) {
      const [x, y] = list[i % 13],
        t = 0.45 + 0.5 * rng(),
        a = rng() * TAU;
      leaf(o, fx + (x - fx) * t + Math.cos(a) * 3, fy + (y - fy) * t + Math.sin(a) * 3, a, 8, 2.6, LEAF, 1.6 + rng() * 1.8, { rib: 1 });
    }
    list.forEach(([x, y], i) => lage(o, BLOOM.rot[0], (q) => rose(q, x, y, 6.8, BLOOM.rot, i * 1.3)));
  } else {
    for (let k = 0; k < 7; k++) {
      const a = -Math.PI * (0.16 + (k / 6) * 0.68);
      lage(o, LEAF[0], (q) => leaf(q, fx, fy, a, 40 + (k & 1) * 12, 4.4, LEAF, 1.4 + (k & 1) * 1.1, { curl: Math.cos(a) * 0.5, veins: 9, rib: 4 }));
    }
    for (const [x, y, s] of [[17, 30, -1], [62, 27, 1], [39, 17, 1]]) {
      stiel(x, y, (x - fx) * 0.08, 2.4);
      lage(o, OUT, (q) => strelitzie(q, x, y, s));
    }
  }
  // ---- die Vase steht vor den Stielen
  const p = new Bildwerk();
  topf(p, [
    [[0, 10], [2, 11.4], [16, 14], [28, 13.4], [33, 14.6], [35, 15]],
    [[0, 9], [2, 10], [12, 14.6], [24, 13], [31, 11.6], [35, 14]],
    [[0, 10], [2, 11], [12, 16], [24, 16.4], [31, 13], [35, 14.4]],
    [[0, 9.4], [2, 10.4], [14, 13.6], [27, 14.4], [35, 15]],
    [[0, 11], [3, 11], [4, 12.6], [30, 13.6], [31, 15], [35, 15]],
  ][kind] as [number, number][], [NAVY, OX, JADE, GOLD, NERO][kind], { band: kind === 3 ? 17 : 19, fill: LEAF });
  o.blit(plate(p, W, H, { tilt: 5, ay: H - 3 }), 0, 0);
  // was über den Rand hängt
  for (const [x, a] of [[33, 2.2], [47, 0.9], [40, 1.5]]) leaf(o, x, 82, a, 8, 2.2, LEAF, 3, { rib: 2 });
  o.outline(OUT);
  return o;
}

/** Eimer aus Zink voller Schnittblumen */
function eimer(kind: number): Pix {
  const W = 48,
    H = 68;
  const o = new Pix(W, H);
  const R = BLOOM[['rosa', 'lila', 'gelb', 'weiss', 'rot', 'blau'][kind]];
  const rng = mulberry32(8900 + kind);
  const list: [number, number][] = Array.from({ length: 15 }, (_, i) => {
    const u = Math.sqrt((i + 0.6) / 15) * 18.5,
      a = i * 2.39996 + kind;
    return [24 + Math.cos(a) * u, 20 + Math.sin(a) * u * 0.86] as [number, number];
  }).sort((a, b) => a[1] - b[1]);
  for (const [x, y] of list) stalk(o, 24 + (x - 24) * 0.4, 46, (x - 24) * 0.6, y - 46, 0, 1.6, 1.2, LEAF, 1, 2.4);
  for (let i = 0; i < 46; i++) {
    const x = 7 + rng() * 34,
      y = 12 + rng() * 30;
    leaf(o, 24 + (x - 24) * 0.8, y, rng() * TAU, 8, 2, LEAF, 1 + rng() * 2.4, { rib: 1 });
  }
  list.forEach(([x, y], i) => lage(o, R[0], (q) => (kind === 3 || kind === 5 ? strahl(q, x, y, 6, R, kind === 3 ? 11 : 7) : rose(q, x, y, 5.4, R, i * 1.7))));
  const p = new Bildwerk();
  const ring: Skin = (t, w) => void (Math.abs(w[1] - 8) < 0.8 || Math.abs(w[1] - 15) < 0.8 ? (t.l -= 0.3) : cloud(t.nx * 4 + 9, w[1] / 6, 0, kind) > 0.62 ? (t.l -= 0.14) : 0);
  p.lathe(rot(0, 0, 0), [0, 0, 0], [0, 0, 0], [[0, 11], [1, 12], [22, 15.4], [23, 16.4], [24.4, 16.4]], CHROME, { group: 1, tex: (t) => ring(t, [t.x, t.y, t.z], 0) });
  p.orb([0, 23, 0], [15, 0.8, 15], LEAF, (t) => void (t.l = 0.1), { group: 2 });
  // der Henkel ist nach vorn geklappt
  p.path([[-15.6, 19, 5], [-9, 9, 13], [0, 6, 16], [9, 9, 13], [15.6, 19, 5]], [0.8, 0.8], CHROME, (t) => void (t.l += 0.1), { group: 3, step: 5 });
  o.blit(plate(p, W, H, { tilt: 6, ay: H - 3 }), 0, 0);
  for (const [x, a] of [[14, 2.4], [33, 0.7]]) leaf(o, x, 43, a, 8, 2, LEAF, 3, { rib: 2 });
  o.outline(OUT);
  return o;
}

/** Hoher Strauß in einer Vase aus türkisem Glas */
function strauss(): Pix {
  const W = 52,
    H = 68;
  const o = new Pix(W, H);
  const rng = mulberry32(8301);
  for (let i = 0; i < 30; i++) {
    const a = -Math.PI * (0.12 + rng() * 0.76),
      L = 24 + rng() * 16;
    stalk(o, 26, 45, Math.cos(a) * L, Math.sin(a) * L, 0, 1.4, 1, LEAF, 1, 2.6);
    leaf(o, 26 + Math.cos(a) * L * 0.8, 45 + Math.sin(a) * L * 0.8, a + (rng() - 0.5), 9, 1.9, LEAF, 1.6 + rng() * 2);
  }
  [[9, 25, 0], [42, 27, 1], [15, 10, 2], [37, 9, 3], [26, 6, 1], [20, 22, 3], [33, 21, 0], [27, 33, 2]].forEach(([x, y, c], i) => lage(o, OUT, (q) => {
    if (c === 0) lilie(q, x, y, 0.8, BLOOM.weiss, i);
    else if (c === 1) rose(q, x, y, 5.6, PEACH, i);
    else if (c === 2) rose(q, x, y, 6, ramp('#430f1a', '#7c2234', '#b04258', '#e08a94'), i);
    else {
      strahl(q, x, y, 7, BLOOM.gelb, 11);
      q.disc(x, y, 2, 2, BARK[2]);
    }
  }));
  const p = new Bildwerk();
  topf(p, [[0, 7.4], [1, 8.2], [10, 8.8], [21, 8], [23, 9]], TURQ, { fill: LEAF });
  o.blit(plate(p, W, H, { tilt: 5, ay: H - 3 }), 0, 0);
  o.outline(OUT);
  return o;
}

/** Seerosen: Blätter flach auf dem Wasser, eine Blüte */
function seerosen(W: number, pads: [number, number, number, number][], at: number, s: number): Pix {
  const p = new Pix(W, W);
  pads.forEach(([x, y, r, cut], i) => {
    // unter dem Rand steht das Wasser dunkel
    p.disc(x + 1, y + 1.4, r * 0.95, r * 0.95, LEAF[0]);
    seeblatt(p, x, y, r, cut, 2.6, i + 3, LEAF);
  });
  seebluete(p, pads[at][0], pads[at][1], s, ramp('#a83a64', '#e0729c', '#fba6c2', '#ffd4e0', '#fff4f7'), BLOOM.gelb[1], BLOOM.gelb[3]);
  return p;
}

// ---------------------------------------------------------------- Gestalten

/** Statue auf dem Treppenpfosten: eine Gestalt aus Bronze, die eine Kugel aus Licht hebt; das Gewand weht */
function statue(): Pix {
  const W = 64,
    H = 128;
  const p = new Bildwerk();
  /** Bronze: harter Glanz, in den Vertiefungen dunkel angelaufen */
  const B: Skin = (t, w) => {
    const n = cloud(w[0] / 4, w[1] / 5, w[2] / 4, 21);
    t.l = t.l * 0.92 + (n < 0.3 ? -0.12 : 0) + (t.l > 0.78 ? 0.14 : 0);
  };
  const tuch = folds(5, 2, 0.2, B);
  // ---- Sockel aus schwarzem Marmor
  p.slab([0, 5, 0], [16, 5, 10], NERO, (t, w) => (Math.abs(cloud(w[0] / 6 + w[1] / 9, w[1] / 7, w[2] / 6, 5) - 0.5) < 0.025 ? NERO[5] : undefined), { group: 1 });
  p.slab([0, 10.6, 0], [15, 1, 9.4], GOLD, undefined, { group: 2 });
  // ---- Beine: das Tuch liegt an, ein Knie ist vor
  p.path([[-3, 62, 0], [-5, 38, 3], [-6, 12, 0]], [7, 4.4], GOLD, tuch, { group: 10, step: 4 });
  p.path([[3, 62, 0], [6, 40, 6], [9, 12, 1]], [7, 4], GOLD, tuch, { group: 10, step: 4 });
  for (const [x, z] of [[-6, 0], [9, 1]]) p.path([[x, 13, z], [x + 1, 12, z + 6]], [2.6, 1.4], GOLD, B, { group: 11 });
  // ---- Hüfte, Taille, Brust
  p.path([[0, 58, 0], [0, 68, 0], [0.4, 76, 1]], (t) => 8 - 2.4 * Math.sin(Math.PI * Math.min(1, t * 0.9)), GOLD, tuch, { group: 12, step: 4 });
  p.path([[0.4, 72, 0.6], [0.4, 82, 1]], [6, 7.4], GOLD, tuch, { group: 12 });
  for (const s of pair) p.orb([0.4 + s * 3.4, 79.6, 5.6], [3.2, 3, 2.8], GOLD, tuch, { group: 12 });
  p.path([[-6.4, 68, 3], [0, 66, 7], [6.6, 68.6, 3]], [1.5, 1.5], GOLD, (t) => void (t.l += zig(t.y * 0.9) * 0.16 + 0.1), { group: 13, step: 4 });
  p.path([[-5, 86, 3], [0, 76, 8], [5, 70, 6]], [1.4, 1.2], GOLD, (t) => void (t.l += 0.12), { group: 14, step: 3 });
  // ---- Hals und Kopf, in den Nacken gelegt; Haar im Knoten
  p.bar([0.4, 86, 1], [0.4, 92, 1], 2.6, 2.3, GOLD, B, { group: 15 });
  const M = rot(0, -20, 0);
  p.orb([0.4, 96, 2], [4.4, 5.6, 4.8], GOLD, B, { m: M, group: 16 });
  p.path([[0.4, 98, 6.6], [0.4, 96.4, 7.8]], [0.8, 0.9], GOLD, (t) => void (t.l += 0.14), { group: 16 });
  for (const s of pair) p.orb([0.4 + s * 1.8, 97.4, 6.4], [1.2, 0.6, 0.8], [GOLD[0], GOLD[0]], undefined, { group: 17 });
  p.bar([-0.8, 93.6, 6.4], [1.6, 93.6, 6.4], 0.5, 0.5, [GOLD[1], GOLD[1]], undefined, { group: 17 });
  p.orb([0.4, 98.6, 0], [5.2, 4.8, 5], GOLD, (t) => void (t.l += zig(t.x * 0.9 + t.y * 0.4) * 0.14 - 0.06), { group: 18, clip: (_x, y, z) => z < 2.4 || y > 2.6 });
  p.orb([0.4, 97, -5.4], [3.4, 3.2, 3], GOLD, undefined, { group: 19 });
  // ---- Arme: sie hebt die Kugel, die Finger liegen an
  for (const s of pair) {
    p.path([[0.4 + s * 7, 84, 0], [s * 12.6, 93, 2], [s * 15.6, 101, 3]], [3, 2.3], GOLD, B, { group: 20 + s, step: 4 });
    p.path([[s * 15.6, 101, 3], [s * 13, 107, 4], [s * 9.6, 110, 5]], [2.4, 1.7], GOLD, B, { group: 20 + s, step: 4 });
    for (let i = 0; i < 3; i++) p.path([[s * 10, 109.6, 5 + i * 1.4], [s * (9.4 - i * 0.6), 113, 6 + i * 1.6], [s * (8.6 - i), 116, 6.4 + i * 1.6]], [1, 0.7], GOLD, (t) => void (t.l += 0.12), { group: 24 + i + s * 4, step: 2 });
  }
  // ---- der Umhang weht zur Seite
  for (let i = 0; i < 7; i++) p.path([[5, 82 - i * 2.4, -4], [13 + i * 0.6, 66 - i * 3, -5 + (i & 1) * 2], [20 + 3 * Math.sin(i), 48 - i * 3.6, -4 + (i & 1) * 2], [25 - i * 1.7, 30 - i * 2.6, -3]], (t) => 1.6 + 1.9 * t, GOLD, (t, w, up) => ((t.l += i & 1 ? -0.16 : 0.06), B(t, w, up)), { group: 40 + i, step: 5 });
  // ---- die Kugel: innen heller, ein Reif aus Bronze
  p.orb([0, 115.6, 1], [11, 11, 9], WARM, (t) => WARM[Math.hypot(t.x + 2.4, t.y - 2.4) < 5 ? 3 : Math.hypot(t.x + 1, t.y - 1) < 8.6 ? 2 : 1], { group: 60 });
  p.path(Array.from({ length: 13 }, (_, i): V3 => [Math.cos((i / 12) * Math.PI) * -11.4, 112.4 - Math.sin((i / 12) * Math.PI) * 3, Math.sin((i / 12) * Math.PI) * 9.6 + 1]), [0.8, 0.8], GOLD, (t) => void (t.l += 0.1), { group: 61, step: 1 });
  return plate(p, W, H);
}

/** Garderobenpuppe im Pelz: ein Kopf ohne Gesicht, Hut, Mantel mit Kragen, auf einem Messingfuß */
function puppe(): Pix {
  const W = 56,
    H = 120;
  const p = new Bildwerk();
  /** Fell: kurze Strähnen in Lagen, die nach unten fallen */
  const fell: Skin = (t, w) => {
    const a = Math.atan2(t.nx, t.nz);
    const row = (((w[1] + 2.4 * cloud(a * 5 + 9, w[1] / 4, 0, 7)) / 6.4) % 1 + 1) % 1;
    const hair = cloud(a * 9 + 20 + w[0] / 3, w[1] / 5, 0, 8);
    t.l = t.l * 0.86 + (hair - 0.5) * 0.42 + (row < 0.2 ? -0.2 : row > 0.75 ? 0.08 : 0);
  };
  // ---- Fuß und Stange
  p.lathe(rot(0, 0, 0), [0, 0, 0], [0, 0, 0], [[0, 15], [2, 15], [4, 11], [6, 4], [8, 2.4]], GOLD, { group: 1 });
  p.bar([0, 6, 0], [0, 40, 0], 2, 2, GOLD, (t) => void (t.l += zig(t.y * 0.24) > 0.8 ? 0.2 : 0), { group: 2 });
  // ---- unter dem Mantel schaut das Kleid hervor
  for (let i = 0; i < 7; i++) p.bar([(i - 3) * 3, 44, 5 - Math.abs(i - 3)], [(i - 3) * 3.6, 25, 6 - Math.abs(i - 3)], 3, 3, OX, folds(3, i, 0.2), { group: 3 + (i & 1) });
  // ---- Mantel, Ärmel, Stulpen
  for (let i = 0; i < 9; i++) {
    // Bahnen, die zum Saum hin weiter werden; unten ist er gerade geschnitten
    const a = (i / 8 - 0.5) * 3;
    p.path([[Math.sin(a) * 6, 95, Math.cos(a) * 4], [Math.sin(a) * 9, 72, Math.cos(a) * 8], [Math.sin(a) * 14.6, 38, Math.cos(a) * 11]], [5, 6.4], PELZ, (t, w, up) => {
      if (Math.abs(w[0] - 1.4) < 0.9 && w[1] < 84 && w[2] > 0) return PELZ[0];
      if (w[1] < 43) t.l += 0.14;
      return fell(t, w, up);
    }, { group: 10 + (i & 1) * 0.5, step: 4 });
  }
  for (const s of pair) {
    p.path([[s * 9, 92, 0], [s * 16, 80, 2], [s * 18.6, 66, 5], [s * 18, 54, 8]], [6, 4.6], PELZ, fell, { group: 11 + s, step: 4 });
    p.path([[s * 18.4, 56, 7.6], [s * 17.8, 51.6, 8.6]], [5.8, 5.6], PELZ, (t, w, up) => ((t.l += 0.12), fell(t, w, up)), { group: 14 + s });
    p.orb([s * 17.4, 45.6, 9], [2.6, 3.6, 2.4], IVORY, undefined, { group: 17 + s });
  }
  for (let i = 0; i < 4; i++) p.orb([4.4, 80 - i * 9, 13 + i], [1.5, 1.5, 1.2], GOLD, undefined, { group: 20 });
  // ---- Schalkragen
  for (const s of pair) p.path([[s * 6, 101, -3], [s * 9.4, 96, 4], [s * 6, 87, 11], [s * 1.6, 80, 13]], [4.6, 3.4], PELZ, (t, w, up) => ((t.l += 0.1), fell(t, w, up)), { group: 22 + s, step: 4 });
  // ---- Hals und Kopf: glatt, mit angedeuteter Nase, sonst nichts
  p.bar([0, 92, 1], [0, 100, 1], 3.4, 3, IVORY, undefined, { group: 30 });
  p.orb([0, 106, 1.6], [6.4, 8, 7], IVORY, (t) => void (t.l -= t.y < -5 ? 0.1 : 0), { group: 31 });
  p.path([[0, 108, 8], [0, 104.6, 9.6]], [0.9, 1.3], IVORY, (t) => void (t.l += 0.06), { group: 31 });
  for (const s of pair) p.orb([s * 2.8, 107.6, 6.8], [1.9, 1.3, 1.2], IVORY, (t) => void (t.l -= 0.3), { group: 32 });
  p.path(cracks(), [0.4, 0.3], [IVORY[0], IVORY[0]], undefined, { group: 33, step: 2 });
  // ---- Hut mit Band
  p.orb([0, 111.4, 0.6], [11.4, 1.6, 10.6], NERO, undefined, { group: 40, m: rot(0, 6, 4) });
  p.lathe(rot(0, 0, 4), [0, 111, 0], [0, 0, 0], [[0, 7.4], [6, 7], [7.2, 5.4], [7.4, 0.6]], NERO, { group: 41, tex: (t) => (t.y < 2.8 ? OX[t.l > 0.5 ? 3 : 2] : undefined) });
  return plate(p, W, H, { tilt: 3, ay: H - 3 });
}
/** ein Sprung im Gesicht der Puppe */
const cracks = (): V3[] => [[3.4, 111, 7.4], [2.6, 108.6, 8.6], [4, 106, 8], [3.2, 103, 7.6]];

/** Papagei auf der Stange: er dreht den Kopf */
function papagei(k: number): Pix {
  const p = new Bildwerk();
  const ROT = ramp('#4a0a10', '#841418', '#bc2622', '#e8483a', '#ff8a6c');
  const BLAU = ramp('#141f5c', '#25398e', '#4260c8', '#7094ee', '#b4ccff');
  const feder: Skin = (t, w) => {
    const v = (((w[1] / 2.6 + (Math.floor(Math.atan2(t.nx, t.nz) * 3) & 1) * 0.5) % 1) + 1) % 1;
    t.l += v < 0.24 ? -0.16 : v > 0.7 ? 0.08 : 0;
  };
  // ---- Ständer
  p.lathe(rot(0, 0, 0), [0, 0, 0], [0, 0, 0], [[0, 12], [2, 12], [4, 9], [5.4, 3], [7, 2]], GOLD, { group: 1 });
  p.bar([0, 5, 0], [0, 74, 0], 1.6, 1.6, GOLD, (t) => void (t.l += zig(t.y * 0.12) > 0.86 ? 0.24 : 0), { group: 2 });
  p.bar([-19, 74, 0], [19, 74, 0], 1.5, 1.5, BARK, (t) => void (t.l += 0.16 + (cloud(t.y / 3, 1, 0, 3) - 0.5) * 0.3), { group: 3 });
  for (const s of pair) p.lathe(rot(0, 0, 0), [s * 19, 73, 0], [0, 0, 0], [[0, 2.6], [1, 4], [7, 4.4]], CHROME, { group: 4 + s });
  // ---- Schwanz: lange Federn in vier Farben
  [ROT, BLAU, BLOOM.gelb, ROT, BLAU].forEach((R, i) => p.path([[4 + (i - 2) * 1, 76, -3 - (i & 1)], [6 + (i - 2) * 1.3, 62, -4 - (i & 1)], [8 + (i - 2) * 1.2, 50 - (i & 1 ? 0 : 5) + Math.abs(i - 2) * 2, -4]], [1.7, 0.7], R, (t) => void (t.l += t.nx < 0 ? 0.08 : -0.06), { group: 10 + i, step: 4 }));
  // ---- Leib, Flügel in drei Lagen
  p.path([[0, 101, 0], [0.4, 92, 1], [3, 80, 0]], (t) => 7 + 1.4 * Math.sin(Math.PI * t) - 3 * t, ROT, feder, { group: 20, step: 5 });
  p.path([[6, 99, 2], [8.6, 90, 2.4], [8, 78, 0], [7, 70, -2]], (t) => 4.6 - 3 * t, ROT, (t, w, up) => {
    t.ramp = t.t < 0.34 && w[1] > 92 ? ROT : w[1] > 86 ? BLOOM.gelb : BLAU;
    return feder(t, w, up);
  }, { group: 21, step: 5 });
  for (let i = 0; i < 3; i++) p.path([[7 + i, 84 - i, 4 - i], [8 + i * 0.4, 74, 1 - i], [7 + i * 0.4, 64 + i * 2, -2]], [1.6, 0.6], BLAU, (t) => void (t.l += 0.06 - i * 0.06), { group: 22 + i, step: 4 });
  // ---- Füße um die Stange
  for (const x of [-2, 3]) for (let i = 0; i < 2; i++) p.path([[x + i * 1.6, 77, 2], [x + i * 1.7, 75.4, 3], [x + i * 1.6, 73, 2]], [0.9, 0.7], NERO, (t) => void (t.l += 0.2), { group: 30 + x + i, step: 2 });
  // ---- Kopf: weiße Wange mit feinen Strichen, schwerer Schnabel
  const m = rot(k ? 62 : -62, 0, 0);
  const hc: V3 = [0, 109, 1];
  const at = (x: number, y: number, z: number): V3 => add(hc, turn(m, [x, y, z]));
  p.orb(hc, [6.6, 7.4, 7.4], ROT, (t, w, up) => {
    if (Math.abs(t.x) > 3 && t.z > -0.6 && Math.hypot(t.z - 3, (t.y + 0.6) * 0.9) < 3.9) return IVORY[Math.abs(zig(t.y * 0.9 + t.z * 0.3)) < 0.2 && t.y < 0 ? 2 : t.l > 0.4 ? 4 : 3];
    return feder(t, w, up);
  }, { m, group: 40 });
  for (const s of pair) p.orb(at(s * 5.6, 1, 3), [1.3, 1.4, 1.4], [OUT, OUT], (t) => (t.y > 0.3 && t.z < 0 ? IVORY[4] : OUT), { m, group: 41 });
  p.path([at(0, 1.6, 6), at(0, 0.4, 11), at(0, -4.4, 12)], [3.4, 0.9], IVORY, (t) => void (t.t > 0.55 ? (t.ramp = NERO) : 0), { group: 42, step: 5 });
  p.path([at(0, -2.4, 6), at(0, -4.4, 9)], [2.3, 1.2], NERO, undefined, { group: 43, step: 3 });
  return plate(p, 52, 128, { tilt: 3, ax: 26, ay: 125 });
}

/** Kois, von oben: gefleckt, mit Flossen wie Schleier */
function koi(k: number): Pix {
  const p = new Pix(80, 56);
  const w = k ? 1 : -1;
  for (const [x0, y0, s, A, B, seed] of [[21, 16, 1, ramp('#9a8f7c', '#cfc6b0', '#efe8d6', '#ffffff'), BLOOM.rot, 1], [52, 37, -1, BLOOM.gelb, ramp('#7a2c06', '#b8500e', '#e07a1c', '#ffa844'), 4]] as [number, number, number, Col[], Col[], number][]) {
    // Leib: t = 0 Maul, 1 Schwanzwurzel; er schlängelt sich
    const mid = (t: number): [number, number] => [x0 + s * (12 - 24 * t), y0 + w * 2.4 * Math.sin(t * 3.4 - 0.4) * t];
    // ---- Schwanz und Flossen, durchscheinend geädert
    const [tx, ty] = mid(0.96);
    for (const q of pair) leaf(p, tx, ty, (s > 0 ? Math.PI : 0) + q * s * 0.42 + w * s * -0.25, 12, 3.2, A, 1.2, { veins: 5, rib: 0, shape: (t) => 0.3 + 0.8 * Math.sin(Math.PI * Math.min(1, t * 0.86)) });
    for (const q of pair) {
      const [fx, fy] = mid(0.3);
      leaf(p, fx, fy + q * 3, (s > 0 ? Math.PI : 0) - q * s * (1.05 + 0.2 * w * q), 8.4, 2.8, A, 1.3, { veins: 4, rib: 0 });
      const [gx, gy] = mid(0.66);
      leaf(p, gx, gy + q * 2, (s > 0 ? Math.PI : 0) - q * s * 0.8, 5, 1.6, A, 1);
    }
    for (let i = 0; i <= 60; i++) {
      const t = i / 60,
        [cx, cy] = mid(t);
      const h = 5.2 * Math.sin(Math.PI * Math.min(1, 0.14 + t * 0.8)) ** 0.75;
      for (let d = -h; d <= h; d += 0.5) {
        const e = d / h;
        let q = 2.6 - Math.abs(e + 0.2) * 1.7;
        // Schuppen, ein Grat auf dem Rücken
        if (t > 0.26 && zig(t * 26 + Math.abs(d) * 0.6) > 0.5) q -= 0.6;
        const fleck = cloud(t * 5, e * 1.4 + 5, 0, seed) > 0.52 || (t < 0.2 && Math.abs(e) < 0.5);
        p.set(cx, cy + d, (fleck ? B : A)[clamp(Math.round(q), 0, 3)]);
      }
      if (t > 0.3 && t < 0.72) p.set(cx, cy - 0.4, A[1]);
    }
    const [ex, ey] = mid(0.12);
    for (const q of pair) p.set(ex, ey + q * 3.2, OUT);
    // Barteln
    for (const q of pair) p.line(mid(0)[0], mid(0)[1] + q, mid(0)[0] + s * 2, mid(0)[1] + q * 3, A[1]);
  }
  return p;
}

/** Was am Haken hängt: eine Hälfte mit offenen Rippen – oder Würste */
function fleisch(kind: number): Pix {
  const W = 40,
    H = 96;
  const p = new Bildwerk();
  const FL = ramp('#3c0f10', '#6e2320', '#a04436', '#c46e5a', '#e2a08a', '#f6d0bc');
  const FETT = ramp('#8a6a52', '#bc9a7c', '#e2ccb0', '#fbf0dc');
  p.path([[0, 98, 0], [0, 84, 0], [0.6, 80, 1], [4.4, 77.6, 3], [3.4, 81, 5]], [1.1, 0.8], CHROME, undefined, { group: 1, step: 4 });
  if (kind) {
    const DARM = ramp('#3a100d', '#641f18', '#8e3626', '#b4583e', '#d88a68');
    for (const [x, top, n, z, lean] of [[-10, 76, 3, 0, -1], [0.6, 78, 4, 4, 0.4], [11, 76, 2, 0, 1]]) {
      p.path([[3, 79, 3], [x * 0.7, 78, z], [x, top, z]], [0.7, 0.7], FETT, undefined, { group: 9 + x, step: 3 });
      for (let i = 0; i < n; i++) {
        const y = top - i * 17;
        p.path([[x + lean * i * 0.4, y - 1, z], [x + lean * (i * 0.4 + 1.6), y - 8, z + 0.6], [x + lean * i * 0.4, y - 15, z]], (t) => 3.7 * Math.sin(Math.PI * Math.min(0.94, 0.12 + t * 0.8)) ** 0.45, DARM, (t, w) => {
          const c = cloud(w[0] / 1.6, w[1] / 1.8, w[2] / 1.6, 5 + i);
          if (c > 0.76) return FETT[t.l > 0.5 ? 2 : 1];
          t.l += c < 0.3 ? -0.14 : 0;
        }, { group: 20 + i + x * 5, step: 5 });
        p.bar([x + lean * i * 0.4, y + 0.6, z], [x + lean * i * 0.4, y - 0.8, z], 1.3, 1.3, FETT, undefined, { group: 60 });
      }
    }
    return plate(p, W, H, { ay: H - 1 });
  }
  // ---- Schwarte und Fett außen, Fleisch und Rippen innen
  p.path([[2, 80, 0], [1, 66, 0], [0, 46, 0], [-1, 24, 0], [0, 7, 0]], (t) => (t < 0.16 ? 3.4 + t * 14 : t < 0.42 ? 5.6 + 5.4 * Math.sin(((t - 0.16) / 0.26) * Math.PI * 0.62) : 10.7 + 3.6 * Math.sin(((t - 0.42) / 0.58) * Math.PI) - Math.max(0, t - 0.86) * 34), FL, (t, w) => {
    const n = cloud(w[0] / 5, w[1] / 8, w[2] / 5, 3);
    // Marmorierung läuft längs
    if (Math.abs(cloud(w[0] / 2.4 + w[1] / 11, w[1] / 9, 0, 4) - 0.5) < 0.035) return FETT[1];
    t.l += n > 0.64 ? 0.1 : n < 0.3 ? -0.14 : 0;
    if (t.nx < -0.62) t.ramp = FETT;
  }, { group: 2, step: 6 });
  // der Leib ist offen: eine dunkle Höhle mit Rippen
  p.orb([3, 32, 9], [7.6, 21, 6], FL, (t, w) => void (t.l = 0.1 + 0.3 * cloud(w[0] / 3, w[1] / 3, 0, 6)), { group: 3 });
  for (let i = 0; i < 8; i++) p.path([[-4.6, 48 - i * 4.6, 13], [2.6, 49.4 - i * 4.7, 15.6], [9.6, 46 - i * 4.5, 12.6]], [1.2, 0.9], FETT, (t) => void (t.l += 0.06), { group: 4 + i, step: 3 });
  p.path([[-5.4, 52, 12.6], [-6.6, 32, 13.4], [-4.6, 12, 11]], [2.1, 1.6], FETT, (t) => void (t.l += zig(t.y * 0.5) * 0.2), { group: 13, step: 4 });
  // das Gelenk oben, die Haxe
  p.orb([2, 80, 1], [3.2, 3.4, 3], FETT, undefined, { group: 14 });
  const o = plate(p, W, H, { ay: H - 1 });
  // ein Stempel vom Schlachthof
  o.rect(16, 34, 6, 1, NAVY[4]);
  o.rect(17, 36, 1, 2, NAVY[4]);
  o.rect(20, 36, 1, 2, NAVY[4]);
  o.rect(16, 39, 6, 1, NAVY[4]);
  return o;
}

export const turmDeko: Deko = {
  twbaum: () => ficus(6201),
  twbaum2: () => ficus(6207),
  twpalme: () => kentia(6211),
  twficus: topfFicus,
  twfarn: () => farn(56, 36, PALM, 6241, 26, 6, 11),
  twplant: schwerter,
  tw4ranke0: () => ranken(80, 88, 8311, null, 7, false),
  tw4ranke1: () => ranken(80, 88, 8312, null, 7, false),
  tw4strauss: strauss,
  tw4seerose: () => seerosen(64, [[44, 15, 10, 0.1], [13, 48, 8, 0.4], [36, 45, 14, -0.1], [18, 19, 12.4, 0.2]], 3, 0.62),
  tw4fleisch0: () => fleisch(0),
  tw4fleisch1: () => fleisch(1),
  e0statue: statue,
  e0puppe: puppe,
  e0palme0: () => palme(8921),
  e0palme1: () => palme(8928),
  e0banane: banane,
  e0monstera: monstera,
  e0farn: () => farn(96, 68, LEAF, 7, 44, 11, 15),
  e0farn2: () => farn(96, 68, TEAL, 8, 44, 11, 15),
  e0kugel: kugelbaum,
  e0zypresse: zypresse,
  e0kaktus: kaktus,
  e0schilf: schilf,
  e0ranke0: () => ranken(80, 104, 8941, null, 7, true),
  e0ranke1: () => ranken(80, 104, 8942, BLOOM.lila, 7, true),
  e0ranke2: () => ranken(80, 104, 8943, BLOOM.rosa, 7, true),
  ...Object.fromEntries([0, 1, 2, 3, 4].map((k) => ['e0vase' + k, () => vase(k)])),
  ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((k) => ['e0eimer' + k, () => eimer(k)])),
  e0seerose: () => seerosen(80, [[24, 26, 17.4, 0], [22, 62, 11.6, 0.3], [56, 48, 19, -0.1]], 2, 0.86),
  e0papagei0: () => papagei(0),
  e0papagei1: () => papagei(1),
  e0koi0: () => koi(0),
  e0koi1: () => koi(1),
};
