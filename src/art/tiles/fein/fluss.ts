// Was fließt, doppelt so fein: Wasser, seine Fälle und Ränder, und der Saum der Glut. Bewegt wird es im Shader (gfx/shaders.ts), darum kacheln
// Flächen in beide Richtungen und Fälle nach oben und unten. Adern und Wellenkämme liegen dort, wo sie auf den groben Kacheln lagen (common.ts,
// stadt.ts, krypta.ts). Die Fläche der Glut und ihre Fälle malt im Spiel der Shader allein (gfx/glut.ts); lava() und glutfall() stehen hier noch
// für die Kohlen in Schalen und Essen und für die Lippe über einem Fall (nachtrag.ts, klamm.ts).
import { Pix, ramp, type Col } from '../../../gfx/pix';
import { clamp } from '../../../core/util';
import { AQUA, BASALT, CRUST, FOAM, FOAM_HI, HEAT, MOSS, TOWN, tileNoise } from '../common';
import { T } from '../ids';
import { FEIN, type Fein } from './werk';

type Feld = (u: number, v: number) => number;
const jeder = (fn: (x: number, y: number, u: number, v: number) => Col): Pix => {
  const p = new Pix(FEIN, FEIN);
  for (let y = 0; y < FEIN; y++) for (let x = 0; x < FEIN; x++) p.set(x, y, fn(x, y, (x + 0.5) / FEIN, (y + 0.5) / FEIN));
  return p;
};
/** Neigung eines Felds nach links oben: > 0 liegt im Licht */
const hang = (n: Feld, u: number, v: number, s = 1.5 / FEIN): number => n(u, v) - n(u - s, v - s);

/** Glut: Schollen aus schwarzer Kruste mit Licht auf dem Rücken und Haarrissen, dazwischen Adern mit weißem Kern */
export function lava(): Pix {
  const n1 = tileNoise(301, 4, 4),
    n2 = tileNoise(302, 8, 8),
    n3 = tileNoise(306, 16, 16),
    w1 = tileNoise(303, 3, 3),
    w2 = tileNoise(304, 3, 3),
    grain = tileNoise(305, 32, 32),
    riss = tileNoise(307, 7, 7),
    s1 = tileNoise(308, 12, 12);
  const ruecken: Feld = (u, v) => s1(u, v) * 0.6 + grain(u, v) * 0.4;
  return jeder((_x, _y, u, v) => {
    const wu = u + (w1(u, v) - 0.5) * 0.4,
      wv = v + (w2(u, v) - 0.5) * 0.4;
    const n = n1(wu, wv) * 0.62 + n2(wu, wv) * 0.31 + n3(wu, wv) * 0.07;
    const ader = 1 - Math.abs(n - 0.5) * 8.6 + (grain(u, v) - 0.5) * 0.12;
    if (ader > -0.06) return HEAT[ader > 0.9 ? 6 : ader > 0.76 ? 5 : ader > 0.58 ? 4 : ader > 0.4 ? 3 : ader > 0.22 ? 2 : ader > 0.06 ? 1 : 0];
    if (ader > -0.9 && Math.abs(riss(u + (grain(u, v) - 0.5) * 0.03, v) - 0.5) < 0.018) return HEAT[ader > -0.35 ? 1 : 0];
    return CRUST[clamp(Math.round(1 - hang(ruecken, u, v) * 6 + (ader > -0.25 ? 0.6 : 0)), 0, CRUST.length - 1)];
  });
}

/** Was fällt: Strähnen, die von oben nach unten durchlaufen, sich winden und teilen; 0..1 */
function straehnen(seed: number): Feld {
  const lang = tileNoise(seed, 7, 1),
    schmal = tileNoise(seed + 1, 15, 2),
    faden = tileNoise(seed + 2, 32, 3),
    blob = tileNoise(seed + 3, 3, 2),
    wind = tileNoise(seed + 4, 3, 3);
  return (u, v) => {
    const w = u + (wind(u, v) - 0.5) * 0.13;
    return clamp(lang(w, v) * 0.46 + schmal(w, v) * 0.3 + faden(w, v) * 0.16 + blob(u, v) * 0.22 - 0.07, 0, 1);
  };
}

/** Glutfall: Strähnen, die sich teilen, darin Schlieren aus Kruste */
export function glutfall(): Pix {
  const n = straehnen(311);
  const kruste = tileNoise(316, 22, 3);
  return jeder((_x, _y, u, v) => {
    const h = n(u, v);
    // auf den dunklen Strähnen treibt erkaltete Haut, in Fetzen
    if (h < 0.4 && kruste(u, v) > 0.6) return kruste(u, v) > 0.72 ? CRUST[2] : HEAT[0];
    return HEAT[h > 0.78 ? 5 : h > 0.62 ? 4 : h > 0.44 ? 3 : h > 0.29 ? 2 : 1];
  });
}

/** Der Rand eines Glutbeckens: oben die Kante des Bodens, angesengt, darunter glüht die Wand, an der die Glut leckt */
function glutrand(): Pix {
  const kante = tileNoise(321, 9, 2),
    zunge = tileNoise(322, 14, 3),
    korn = tileNoise(323, 30, 30),
    schliere = tileNoise(324, 10, 5);
  return jeder((x, y, u, v) => {
    const k = kante(u, 0.25),
      g = korn(u, v);
    const fuge = x % 32 > 29;
    if (y < 2) return BASALT[fuge ? 1 : k > 0.8 && y === 1 ? 3 : 5];
    if (y < 7) return BASALT[clamp((fuge ? 0 : y < 4 ? 3 : 2) + (g > 0.72 ? 1 : g < 0.26 ? -1 : 0), 0, 5)];
    // Zungen aus Ruß hängen in den Schein hinein
    const t = y - 7 - zunge(u, 0.2) * 7;
    if (t < 0) return g > 0.7 ? HEAT[0] : BASALT[t < -2.4 ? 1 : 0];
    if (t < 1.5) return HEAT[0];
    if (t < 3.4) return HEAT[1];
    if (t < 5.6) return HEAT[2];
    const s = schliere(u, v) * 0.7 + g * 0.3;
    return HEAT[s > 0.68 ? 5 : s > 0.5 ? 4 : s < 0.27 ? 2 : 3];
  });
}

/** Wasser: Wellenkämme mit Glanzpunkten, dazwischen geht es in die Tiefe */
function wasser(): Pix {
  const n1 = tileNoise(591, 4, 8),
    n2 = tileNoise(592, 8, 16),
    n3 = tileNoise(596, 16, 32),
    wob = tileNoise(593, 4, 4),
    grain = tileNoise(594, 32, 32);
  return jeder((_x, _y, u, v) => {
    const wv = v + (wob(u, v) - 0.5) * 0.22;
    const n = n1(u, wv) * 0.58 + n2(u, wv) * 0.34 + n3(u, wv) * 0.08;
    const k = 1 - Math.abs(n - 0.5) * 9.5 + (grain(u, v) - 0.5) * 0.12;
    if (k > 0.8) return k > 0.95 ? FOAM_HI : FOAM;
    // die Seite, die sich vom Licht wegneigt, fällt schneller ins Dunkle
    const q = k - (n > 0.5 ? 0.16 : 0);
    return AQUA[q > 0.5 ? 5 : q > 0.12 ? 4 : q > -0.5 ? 3 : q > -1.1 ? 2 : 1];
  });
}

/** Wasserfall: dünne Strähnen, an denen Gischt hängt */
export function wasserfall(): Pix {
  const n = straehnen(601);
  const gischt = tileNoise(606, 32, 14);
  return jeder((_x, _y, u, v) => {
    const h = n(u, v),
      g = gischt(u, v);
    if (h > 0.74) return g > 0.3 ? FOAM_HI : FOAM;
    if (h > 0.6) return g > 0.76 ? FOAM_HI : g < 0.24 ? AQUA[5] : FOAM;
    return AQUA[h > 0.5 ? 5 : h > 0.38 ? 4 : h > 0.27 ? 3 : 2];
  });
}

/** Der Rand eines Wasserbeckens: oben die Steinkante, darunter Algen, an der Linie des Wassers Schaum */
function wasserrand(): Pix {
  const NASS = ramp('#0a0c12', '#141822', '#1f2531', '#2c3442', '#3d4757', '#536072');
  const algen = tileNoise(581, 13, 2),
    korn = tileNoise(582, 30, 30),
    tief = tileNoise(583, 9, 12),
    linie = tileNoise(584, 11, 2);
  return jeder((x, y, u, v) => {
    const g = korn(u, v),
      fuge = x % 32 > 29;
    if (y < 2) return TOWN[fuge ? 1 : g > 0.8 && y === 1 ? 3 : 5];
    if (y < 5) return TOWN[clamp((fuge ? 0 : y < 4 ? 3 : 2) + (g > 0.74 ? 1 : g < 0.24 ? -1 : 0), 0, 5)];
    const bart = 5 + algen(u, 0.3) * 6;
    if (y < bart && y < 11) return MOSS[g > 0.7 && y < bart - 2 ? 1 : 0];
    if (y < 10) return NASS[g > 0.6 ? 2 : 1];
    const s = 10 + Math.round(linie(u, 0.4) * 2.4);
    if (y <= s) return y === s ? (g > 0.45 ? FOAM : AQUA[4]) : AQUA[3];
    if (y === s + 1) return AQUA[g > 0.6 ? 5 : 3];
    const t = tief(u, v) * 0.7 + g * 0.3;
    return AQUA[t > 0.66 ? 3 : t > 0.46 ? 2 : 1];
  });
}

/** Der Sud im Kessel der Siederei: dick, mit Blasen und Schlieren */
function sud(): Pix {
  const n1 = tileNoise(1634, 4, 4),
    n2 = tileNoise(1635, 9, 9);
  const o = jeder((_x, _y, u, v) => {
    const n = n1(u, v) * 0.8 + n2(u, v) * 0.2,
      s = n * 3 - Math.floor(n * 3);
    return SUD[clamp(Math.floor(n * 3), 0, 2) + (s > 0.86 ? 1 : 0)];
  });
  for (const [x, y, r] of [[14, 18, 4.4], [43, 12, 3.2], [50, 44, 5.2], [24, 47, 3], [33, 31, 2.4], [8, 40, 2.2]]) {
    for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) {
      const d = Math.hypot(i, j);
      if (d > r) continue;
      o.set(x + i, y + j, d > r - 1.2 ? SUD[i + j < -r * 0.5 ? 3 : 0] : SUD[i < 0 && j < 0 && d > r - 2.6 && d < r - 1.4 ? 3 : 1]);
    }
  }
  return o;
}
const SUD: Col[] = ['#0f6a3c', '#1fc070', '#6dffb0', '#dcffe9'].map((c) => parseInt(c.slice(1), 16) | 0x1000000);

export const flussFein: Fein = {
  [T.LAVA]: lava,
  [T.LAVAFALL]: glutfall,
  [T.LAVARIM]: glutrand,
  [T.WATER]: wasser,
  [T.WATERFALL]: wasserfall,
  [T.WATERRIM]: wasserrand,
  [T.BH_BREW]: sud,
};
